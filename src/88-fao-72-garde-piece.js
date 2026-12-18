/* ============ FAO : contrôle de la pièce — aucune coupe dans la pièce (V1.5.29) ============
   Demande (Fred, 04/12, MERLIN-45-001) : « l'opération 5 usine le rayon et dans le rayon » ;
   « Il faut que ces réparations de cas particuliers deviennent la généralité. Il faut vraiment
   que les calculs soient le plus sûrs possible ».
   PRINCIPE — garde-fou posé en tout dernier sur le parcours de chaque opération de fraisage
   3 axes, quel que soit le générateur : chaque déplacement (coupe ET rapide) est confronté aux
   triangles de la pièce (maillage fin du posage), avec la vraie forme de la fraise :
     · fraise plate : disque de rayon R à la pointe ;
     · torique / boule : tranches horizontales du bout arrondi (rayon qui grandit avec la
       hauteur), puis le cylindre R au-dessus du rayon de coin.
   Une partie de la pièce plus haute que la tranche (+ tolérance) et plus près de l'axe que son
   rayon (− tolérance) = la fraise entre dans la pièce. Calcul exact sur les triangles (pas de
   grille) : triangle coupé au plan de la tranche, distance du trajet (segment, arcs découpés)
   au polygone restant.
   RÉPARATION (opérations calculées sur la forme de la pièce : Poches-îlots, ébauche 3D, finitions,
   géodésique, poche adaptative, contour sur arêtes) — une suite de coupes en défaut est remplacée par remontée au plan de retrait,
   rapide, redescente au point suivant (qui, lui, est sûr) ; un rapide en défaut passe par le
   plan de retrait. La pièce n'est jamais entamée ; ce qui n'est pas coupé se voit au brut
   restant. Le nombre de passages retirés et l'écart le plus grand sont dans op.garde (fiche).
   SIGNALEMENT seul (surfaçage, poche et contour rectangle, contour sur esquisse) : réglées par des
   cotes, elles peuvent tailler une forme absente du modèle — parcours gardé, fiche en alerte.
   Hors contrôle (ils entrent volontairement dans la forme du modèle, ou ne sont pas 3 axes) :
   perçages et filetages, chanfreins, fraises 3 tailles, tournage, opérations inclinées. */
const FAO_GARDE_TOL=0.03; // mm — écart toléré (facettes du maillage fin, arrondis des générateurs)
function faoGardeOn(op,job,tool){
  if(!op||!op.type||op.on===false)return false;
  if((job&&job.proc==='tour')||/^tour_/.test(String(op.type)))return false;
  if(op.frame)return false;
  if(op.type==='drill'||op.type==='chamfer'||op.type==='slotcut')return false;
  if(typeof faoToolIsSlot==='function'&&faoToolIsSlot(tool))return false;
  // calculées sur la forme de la pièce : passages en défaut retirés
  if(op.type==='pocketisl'||op.type==='troch'||op.type==='rough3d'||op.type==='geofinish'||op.type==='geodesic'||
     (op.type==='pocket'&&typeof faoPocketAdapt==='function'&&faoPocketAdapt(op)))return 'retire';
  if(op.type==='contour'&&typeof faoContourProfil==='function'&&faoContourProfil(op)&&op.limit&&op.limit.mode==='chain')return 'retire';
  // réglées par des cotes (surfaçage, poche et contour rectangle, contour sur esquisse) : la forme
  // qu'elles taillent peut manquer au modèle — signalées dans la fiche, parcours gardé
  if(op.type==='facing'||op.type==='pocket'||op.type==='contour')return 'signale';
  return false;
}
// Index des triangles par cases (boîte de chaque triangle) ; zmax pour écarter vite
function faoGardeIndex(mesh,c){
  const V=mesh.v,T=mesh.t,n=T.length,S=new Map();
  const bx=new Float64Array(n*5);
  for(let i=0;i<n;i++){const a=V[T[i][0]],b=V[T[i][1]],d=V[T[i][2]];
    const x0=Math.min(a[0],b[0],d[0]),x1=Math.max(a[0],b[0],d[0]),y0=Math.min(a[1],b[1],d[1]),y1=Math.max(a[1],b[1],d[1]),z1=Math.max(a[2],b[2],d[2]);
    bx[i*5]=x0;bx[i*5+1]=y0;bx[i*5+2]=x1;bx[i*5+3]=y1;bx[i*5+4]=z1;
    for(let j=Math.floor(y0/c);j<=Math.floor(y1/c);j++)for(let k=Math.floor(x0/c);k<=Math.floor(x1/c);k++){
      const key=(k+32768)*65536+(j+32768);let A=S.get(key);if(!A){A=[];S.set(key,A);}A.push(i);}}
  return {S:S,c:c,bx:bx,V:V,T:T,seen:new Int32Array(n),q:0};
}
// distance 2D du point au segment
function faoGardePS(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;
  let t=l2>1e-18?((px-ax)*dx+(py-ay)*dy)/l2:0;t=t<0?0:(t>1?1:t);return Math.hypot(px-ax-dx*t,py-ay-dy*t);}
function faoGardeSS(a,b,c,d){ // distance 2D segment-segment (0 si ils se croisent)
  const o=function(p,q,r){return (q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);};
  const d1=o(a,b,c),d2=o(a,b,d),d3=o(c,d,a),d4=o(c,d,b);
  if(((d1>0&&d2<0)||(d1<0&&d2>0))&&((d3>0&&d4<0)||(d3<0&&d4>0)))return 0;
  return Math.min(faoGardePS(a[0],a[1],c[0],c[1],d[0],d[1]),faoGardePS(b[0],b[1],c[0],c[1],d[0],d[1]),
    faoGardePS(c[0],c[1],a[0],a[1],b[0],b[1]),faoGardePS(d[0],d[1],a[0],a[1],b[0],b[1]));
}
// partie du triangle au-dessus de zc (polygone 2D) ou null
function faoGardeClip(A,B,C,zc){
  const P=[A,B,C],out=[];
  for(let i=0;i<3;i++){const p=P[i],q=P[(i+1)%3],ip=p[2]>=zc,iq=q[2]>=zc;
    if(ip)out.push([p[0],p[1]]);
    if(ip!==iq){const t=(zc-p[2])/(q[2]-p[2]);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}}
  return out.length?out:null;
}
// distance 2D du segment a→b au polygone (0 si dedans ou s'ils se croisent)
function faoGardeSP(a,b,P){
  if(P.length===1)return faoGardePS(P[0][0],P[0][1],a[0],a[1],b[0],b[1]);
  let ar=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];ar+=p[0]*q[1]-q[0]*p[1];}
  if(P.length>=3&&Math.abs(ar)>1e-8){ // a dans le polygone (convexe : triangle coupé) ; aire nulle = paroi verticale vue de dessus
    let s=0,ok=true;
    for(let i=0;i<P.length&&ok;i++){const p=P[i],q=P[(i+1)%P.length],cr=(q[0]-p[0])*(a[1]-p[1])-(q[1]-p[1])*(a[0]-p[0]);
      if(Math.abs(cr)<1e-12)continue;const sg=cr>0?1:-1;if(!s)s=sg;else if(sg!==s)ok=false;}
    if(ok&&s)return 0;} // s = 0 : polygone à plat (paroi verticale vue de dessus) — pas d'intérieur
  let m=1/0;
  for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];const d=faoGardeSS(a,b,p,q);if(d<m)m=d;if(m<=0)return 0;}
  return m;
}
// tranches de la fraise : [hauteur depuis la pointe, rayon]
// V1.6.0 : distance d'un POINT au polygone (0 dedans) — sert de borne basse : distance(trajet, P) ≥ distance(milieu, P) − ½ longueur
function faoGardePT(px,py,P){
  if(P.length>=3){let ar=0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];ar+=p[0]*q[1]-q[0]*p[1];}
    if(Math.abs(ar)>1e-8){let s=0,ok=true;
      for(let i=0;i<P.length&&ok;i++){const p=P[i],q=P[(i+1)%P.length],cr=(q[0]-p[0])*(py-p[1])-(q[1]-p[1])*(px-p[0]);
        if(Math.abs(cr)<1e-12)continue;const sg=cr>0?1:-1;if(!s)s=sg;else if(sg!==s)ok=false;}
      if(ok&&s)return 0;}}
  if(P.length===1)return Math.hypot(px-P[0][0],py-P[0][1]);
  let m=1/0;for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];const d=faoGardePS(px,py,p[0],p[1],q[0],q[1]);if(d<m)m=d;}
  return m;
}
function faoGardeTranches(R,kind,rc){
  rc=kind==='ball'?R:(kind==='bull'?Math.max(0,Math.min(R,+rc||0)):0);
  if(rc<=1e-6)return [[0,R]];
  const K=Math.max(4,Math.min(24,Math.ceil(rc/0.08))),out=[];
  for(let k=1;k<=K;k++){const rho=rc*k/K,h=rc-Math.sqrt(Math.max(0,rc*rc-rho*rho));out.push([h,R-rc+rho]);}
  // cœur plat d'une torique
  if(R-rc>1e-6)out.unshift([0,R-rc]);
  return out;
}
// écart (mm) le plus grand de la fraise dans la pièce le long de a→b à la cote zc (pointe), 0 = sûr
// Triangles candidats d'une zone : boîte (x0,y0)-(x1,y1), assez hauts (z ≥ zLow) — sans doublon
function faoGardeCand(I,x0,y0,x1,y1,zLow){
  const c=I.c,qn=++I.q,bx=I.bx,out=[];
  for(let j=Math.floor(y0/c);j<=Math.floor(y1/c);j++)for(let k=Math.floor(x0/c);k<=Math.floor(x1/c);k++){
    const L=I.S.get((k+32768)*65536+(j+32768));if(!L)continue;
    for(let q=0;q<L.length;q++){const t=L[q];if(I.seen[t]===qn)continue;I.seen[t]=qn;
      if(bx[t*5+4]<zLow)continue;
      if(bx[t*5]>x1||bx[t*5+2]<x0||bx[t*5+1]>y1||bx[t*5+3]<y0)continue;
      out.push(t);}}
  return out;
}
// Lc (V1.6.0) : candidats déjà réunis pour tout le déplacement (faoGardeMove) — la grille n'était relue pour
// chaque tronçon de 0,02 mm en Z (géodésique Ø30 : 470 000 tronçons × 1 400 triangles)
function faoGardeSeg(I,a,b,zc,tr,tol,Lc){
  const Rm=tr[tr.length-1][1];
  const x0=Math.min(a[0],b[0])-Rm,x1=Math.max(a[0],b[0])+Rm,y0=Math.min(a[1],b[1])-Rm,y1=Math.max(a[1],b[1])+Rm;
  const V=I.V,T=I.T,bx=I.bx;let pire=0;
  const zLow=zc+tr[0][0]+tol;
  const sx0=Math.min(a[0],b[0]),sx1=Math.max(a[0],b[0]),sy0=Math.min(a[1],b[1]),sy1=Math.max(a[1],b[1]);
  const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,h2=Math.hypot(b[0]-a[0],b[1]-a[1])/2;
  const C0=Lc||faoGardeCand(I,x0,y0,x1,y1,zLow);
  for(let q=0;q<C0.length;q++){const t=C0[q];
      if(bx[t*5+4]<zLow){if(Lc)break;continue;} // Lc trié du plus haut au plus bas
      if(bx[t*5]>x1||bx[t*5+2]<x0||bx[t*5+1]>y1||bx[t*5+3]<y0)continue;
      // V1.6.0 : tri rapide sur les boîtes — à la distance horizontale minimale possible (boîte du trajet ↔ boîte du
      // triangle), la fraise n'est pas plus basse que sa première tranche plus large : triangle plus bas = rien à toucher
      {const gx=Math.max(0,bx[t*5]-sx1,sx0-bx[t*5+2]),gy=Math.max(0,bx[t*5+1]-sy1,sy0-bx[t*5+3]),g=Math.sqrt(gx*gx+gy*gy);
       let s0=0;while(s0<tr.length&&tr[s0][1]-tol<=g)s0++;
       if(s0>=tr.length||bx[t*5+4]<zc+tr[s0][0]+tol)continue;}
      const A=V[T[t][0]],B=V[T[t][1]],C=V[T[t][2]];
      // V1.6.0 : distance du trajet au triangle entier vu de dessus — chaque tranche ne garde qu'une partie du
      // triangle (plus loin ou à égale distance) : les tranches de rayon ≤ d0 ne peuvent rien toucher. Le
      // contrôle refaisait jusqu'à 24 tranches par triangle (géodésique Ø30 : plus de 20 minutes)
      const d0=Math.max(0,faoGardePT(mx,my,[[A[0],A[1]],[B[0],B[1]],[C[0],C[1]]])-h2); // borne basse
      if(d0>=Rm-tol)continue;
      for(let s=0;s<tr.length;s++){const r=tr[s][1]-tol;if(r<=0||r<=d0)continue;
        const zs=zc+tr[s][0]+tol;if(bx[t*5+4]<zs)break;
        const P=faoGardeClip(A,B,C,zs);if(!P)break;
        if(faoGardePT(mx,my,P)-h2>=r)continue; // borne basse : pas de contact, sans le calcul exact
        const d=faoGardeSP(a,b,P);
        if(d<r&&r-d>pire)pire=r-d;}}
  return pire;
}
function faoGardePts(p,m){
  const out=[];
  if(m.arc&&!m.r){const cx=p.x+m.arc.i,cy=p.y+m.arc.j,r=Math.hypot(m.arc.i,m.arc.j);
    let a0=Math.atan2(p.y-cy,p.x-cx),sw=Math.atan2(m.y-cy,m.x-cx)-a0;
    if(m.arc.cw){while(sw>=-1e-12)sw-=2*Math.PI;}else{while(sw<=1e-12)sw+=2*Math.PI;}
    if(Math.hypot(m.x-p.x,m.y-p.y)<1e-9&&Math.abs(Math.abs(sw)-2*Math.PI)>1e-6)sw=m.arc.cw?-2*Math.PI:2*Math.PI;
    const da=r>0.005?2*Math.acos(Math.max(-1,1-0.005/r)):0.5;
    const n=Math.max(1,Math.ceil(Math.abs(sw)/Math.max(0.01,da)),Math.ceil(Math.abs(m.z-p.z)/0.02));
    for(let s=0;s<=n;s++){const t=a0+sw*s/n;out.push([cx+r*Math.cos(t),cy+r*Math.sin(t),p.z+(m.z-p.z)*s/n]);}
    return out;}
  const n=Math.max(1,Math.ceil(Math.abs(m.z-p.z)/0.02));
  for(let s=0;s<=n;s++)out.push([p.x+(m.x-p.x)*s/n,p.y+(m.y-p.y)*s/n,p.z+(m.z-p.z)*s/n]);
  return out;
}
// écart le plus grand le long du déplacement p→m
function faoGardeMove(I,p,m,tr,tol){
  const P=faoGardePts(p,m);let pire=0,Lc=null;
  if(P.length>2){ // plusieurs tronçons : candidats réunis une fois pour tout le déplacement
    const Rm=tr[tr.length-1][1];let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0,z0=1/0;
    for(let i=0;i<P.length;i++){const q=P[i];if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1];if(q[2]<z0)z0=q[2];}
    Lc=faoGardeCand(I,x0-Rm,y0-Rm,x1+Rm,y1+Rm,z0+tr[0][0]+tol);
    const bx=I.bx;Lc.sort(function(u,v){return bx[v*5+4]-bx[u*5+4];});}
  for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];
    const e=faoGardeSeg(I,a,b,Math.min(a[2],b[2]),tr,tol,Lc);if(e>pire)pire=e;}
  return pire;
}
// Contrôle + réparation : rend {mv, n (passages retirés), d (écart maxi, mm), at:[x,y,z], ms}
function faoGardePiece(mv,mesh,o){
  // version synchrone (tests, pilotes synchrones, contrôle du programme) : processeur seul
  const it=faoGardePieceIt(mv,mesh,o);
  let r;while(!(r=it.next()).done){}
  return r.value;
}
function* faoGardePieceIt(mv,mesh,o){
  const t0=Date.now(),res={mv:mv,n:0,d:0,at:null,nr:0,ms:0};
  if(!mv||mv.length<2||!mesh||!mesh.v||!mesh.t||!mesh.t.length)return res;
  const R=+o.D/2;if(!(R>0))return res;
  const tol=Math.max(FAO_GARDE_TOL,+o.tol||0),secu=+o.secu;
  const tr=faoGardeTranches(R,o.kind,o.cornerR);
  const skip=function(k){const p=mv[k-1],m=mv[k];
    return (o.rapOnly&&!m.r)||(Math.abs(m.x-p.x)<1e-12&&Math.abs(m.y-p.y)<1e-12&&Math.abs(m.z-p.z)<1e-12);};
  // essai WebGPU (src/88-fao-73) : la carte écarte les déplacements nettement hors de la pièce ;
  // sur[k] = 1 : sûr (le calcul exact y trouverait 0), sinon refait ci-dessous
  let sur=null;
  if(typeof faoGpuMaybe==='function'&&faoGpuMaybe()){
    const SG=[],own=[];
    for(let k=1;k<mv.length;k++){if(skip(k))continue;
      const P=faoGardePts(mv[k-1],mv[k]);
      for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i];SG.push(a[0],a[1],b[0],b[1],Math.min(a[2],b[2]));own.push(k);}}
    const J=own.length?(yield* faoGpuAsk({kind:'garde',mesh:mesh,segs:Float64Array.from(SG),tr:tr,tol:tol,c:Math.max(1,R)})):null;
    if(J&&J.length===own.length){
      sur=new Uint8Array(mv.length).fill(1);
      for(let q=0;q<own.length;q++)if(!(J[q]>FAO_GARDE_GPU_JEU))sur[own[q]]=0;
      let nr=0;for(let k=1;k<mv.length;k++)if(!sur[k]&&!skip(k))nr++;
      if(typeof faoGpuStat!=='undefined'){faoGpuStat.gardeSeg=(faoGpuStat.gardeSeg||0)+own.length;faoGpuStat.gardeRefait=(faoGpuStat.gardeRefait||0)+nr;}
    }
  }
  const I=faoGardeIndex(mesh,Math.max(1,R));
  const bad=new Uint8Array(mv.length);let nb=0;
  for(let k=1;k<mv.length;k++){const p=mv[k-1],m=mv[k];
    if(skip(k)||(sur&&sur[k]))continue;
    const e=faoGardeMove(I,p,m,tr,tol);
    if(e>0){bad[k]=1;nb++;if(e>res.d){res.d=e;res.at=[m.x,m.y,m.z];}}}
  res.ms=Date.now()-t0;
  if(!nb)return res;
  const H=isFinite(secu)?secu:Math.max.apply(null,mv.map(function(m){return m.z;}));
  const out=[mv[0]];
  for(let k=1;k<mv.length;){
    if(!bad[k]){out.push(mv[k]);k++;continue;}
    let j=k;while(j<mv.length&&bad[j])j++;
    const A=out[out.length-1],B=mv[j-1];
    let cuts=0;for(let q=k;q<j;q++)if(!mv[q].r)cuts++;
    if(cuts)res.n++;else res.nr++;
    const hz=Math.max(H,A.z,B.z);
    if(hz>A.z+1e-9)out.push({r:1,x:A.x,y:A.y,z:hz});
    out.push({r:1,x:B.x,y:B.y,z:hz});
    if(B.r){if(hz>B.z+1e-9)out.push({r:1,x:B.x,y:B.y,z:B.z});}
    else{const zr=Math.min(hz,B.z+1);if(hz>zr+1e-9)out.push({r:1,x:B.x,y:B.y,z:zr});out.push({r:0,x:B.x,y:B.y,z:B.z});}
    k=j;}
  try{if(mv.diag)out.diag=mv.diag;}catch(e){}
  res.mv=out;res.ms=Date.now()-t0;
  return res;
}
function faoGardeTol(op,tool){
  // tolérance d'une opération : 0,03 mm + surépaisseurs négatives + correction de cote
  const RA=faoRA(op);
  let tol=FAO_GARDE_TOL+Math.max(0,-(+RA.radial||0),-(+RA.axial||0),-(+op.laisse||0));
  try{const cc=(typeof faoOpCoteCor==='function')?faoOpCoteCor(op,tool)/2:0;tol+=Math.abs(cc)||0;}catch(e){}
  return tol;
}
/* CONTRÔLE FINAL DU PROGRAMME (V1.5.31, Fred 04/12 : « trouver toutes les erreurs possibles de manière à
   ne plus les retrouver ») — le contrôle d'une opération porte sur SON parcours ; ce qui part à la
   machine est refait ensuite par faoSeqSafe : liaisons et rapides entre passes (retrait minimum sur la
   matière restante), passages d'une opération à la suivante, copies des répétitions déplacées sur la
   pièce. faoGardeSeq relit cette séquence finale : rapides et liaisons de toutes les opérations
   contrôlées, copies déplacées en entier, chacun avec sa fraise. Lecture seule : rien n'est modifié,
   le programme porte un ATTENTION et l'export le dit. Renvoie [{op, idx, n, nr, d, at}]. */
function faoGardeSeq(job,SEQ){
  const out=[];
  let am=null;try{am=faoReel(function(){return faoActiveMesh(job,true);});}catch(e){am=null;} // V1.5.33 : toujours la vraie pièce
  if(!am||!am.mesh||!SEQ||!SEQ.length)return out;
  const ops=job.ops||[];let prev=null;
  SEQ.forEach(function(E){
    const op=E.op;let mv=(E.moves||[]).concat(E.tail||[]);
    if(E.absent||!op||!mv.length)return;
    const tool=faoToolById(job,op.toolId);
    if(!faoGardeOn(op,job,tool)){prev=mv[mv.length-1];return;}
    const copie=!!(E.xf&&typeof faoXfGeo==='function'&&faoXfGeo(E.xf));
    if(prev)mv=[{r:1,x:prev.x,y:prev.y,z:prev.z}].concat(mv.map(function(m,i){return i?m:Object.assign({},m,{r:1});}));
    prev=mv[mv.length-1];
    let D=0;try{D=faoOpToolD(op,tool);}catch(e){D=tool&&+tool.d;}
    const r=faoGardePiece(mv,am.mesh,{D:D,kind:tool&&tool.kind,cornerR:tool&&tool.cornerR,tol:faoGardeTol(op,tool),rapOnly:!copie});
    if(r.n||r.nr)out.push({op:op,idx:ops.indexOf(op),copie:copie,n:r.n,nr:r.nr,d:Math.round(r.d*100)/100,
      at:r.at?r.at.map(function(v){return Math.round(v*100)/100;}):null});
  });
  return out;
}
function faoGardeSeqText(L){
  return L.map(function(h){return 'n° '+(h.idx+1)+' « '+faoOpShortLabel(h.op)+' » : '+(h.copie?'copie de répétition, ':'')+
    (h.n?h.n+' passage(s) de coupe':'')+(h.n&&h.nr?' et ':'')+(h.nr?h.nr+' rapide(s) ou liaison(s)':'')+' dans la pièce (jusqu’à '+
    String(h.d).replace('.',',')+' mm'+(h.at?' en X'+h.at[0]+' Y'+h.at[1]+' Z'+h.at[2]:'')+')';}).join(' ; ');
}
// Dispatch : contrôle d'une opération (op.garde pour la fiche)
function faoGardeOp(mv,op,job,D,tool,secu){
  const it=faoGardeOpIt(mv,op,job,D,tool,secu);
  let r;while(!(r=it.next()).done){}
  return r.value;
}
function* faoGardeOpIt(mv,op,job,D,tool,secu){
  try{delete op.garde;}catch(e){}
  const mode=(mv&&mv.length)?faoGardeOn(op,job,tool):false;
  if(!mode)return mv;
  let am=null;try{am=faoReel(function(){return faoActiveMesh(job,true);});}catch(e){am=null;} // V1.5.33 : toujours la vraie pièce
  if(!am||!am.mesh)return mv;
  const r=yield* faoGardePieceIt(mv,am.mesh,{D:D,kind:tool&&tool.kind,cornerR:tool&&tool.cornerR,tol:faoGardeTol(op,tool),secu:secu});
  try{op.garde={n:r.n,nr:r.nr,d:Math.round(r.d*1000)/1000,at:r.at?r.at.map(function(v){return Math.round(v*100)/100;}):null,ms:r.ms,
    signale:mode==='signale'?1:0};}catch(e){}
  return mode==='retire'?r.mv:mv;
}
