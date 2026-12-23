/* ================================================================
   FAO : POCHE À ÎLOTS (V1.3.21)
   ----------------------------------------------------------------
   Demande de Fred (02/12, Cavité 4S-25, import STEP) : « usiner toute la poche qui
   correspond à l'Ébauche 3D […] privilégier les parcours droits puis autour des îlots et
   finir ce qui reste à finir avec une fraise de 8 […] une passe dédiée à ce type de poche.
   Je veux pouvoir entrer le nombre de passe en Z et surtout, que les trous Ø8 ne soient pas
   pris en compte » ; « il faut que ça fonctionne aussi bien sur une pièce native que STEP ».
   Opération 'pocketisl' : la poche est lue sur la FORME de la pièce (maillage et section
   exacte du solide), jamais sur l'historique — pièce dessinée ou STEP importé, même calcul.
   Niveau par niveau (nombre de passes en Z, + les fonds plats trouvés en chemin) :
   1. PASSES DROITES : la zone où le centre de l'outil peut aller (à « rayon + surépaisseur
      + reste pour le contour » des parois) est découpée en bandes droites selon X et selon Y ;
      les plus longues d'abord, une bande n'est prise que si elle enlève de la matière neuve.
      Dans un canal à peine plus large que la fraise : une seule passe au milieu, tout droit.
      Plusieurs lignes dans une bande large : va-et-vient (ou toujours dans le même sens).
   2. TOUR DES ÎLOTS ET DES PAROIS : contours à « rayon + surépaisseur » de la matière
      (et des passes intermédiaires si demandé), sens avalant (matière à droite) ; points
      recalés sur la section EXACTE du solide (droites et arcs du noyau, sinon du maillage
      fin), coins rentrants recalculés, arcs passés en G2 / G3.
   3. REPRISE : ce qui reste (coins entre passes droites et contours, zones larges en
      courbe) est repris par des contours intérieurs limités aux endroits utiles.
   Ce que la fraise ne peut pas atteindre (coins plus serrés que son rayon) est mesuré et
   signalé dans la fiche.
   TROUS : la poche ne voit jamais les trous qui s'ouvrent sous son fond (aucun détour) ; un
   trou qui s'ouvrirait plus haut dans la zone (sur un îlot, un palier) est « bouché » jusqu'au
   Ø réglé (défaut 25) : ni usiné, ni contourné.
   Entrées : dans l'air déjà usiné quand c'est possible, sinon rampe en zigzag sur la passe
   elle-même (descente par tour, comme le contour) ; jamais de plongée dans la matière.
   Liaisons : à plat dans ce qui est déjà vidé, sinon remontée au plan de retrait (les
   liaisons courtes « Retrait minimum » les abaissent ensuite, src/88-fao-55-liaisons.js).
   ================================================================ */
function faoPocketIsl(op){ return !!(op&&op.type==='pocketisl'); }
// Réglages vus par la fiche et le calcul (mêmes défauts des deux côtés)
function faoPiCfg(op,D){
  const d=isFinite(+D)&&+D>0?+D:10;
  const num=function(v,def,lo,hi){ v=+v; return isFinite(v)?Math.max(lo,Math.min(hi,v)):def; };
  return {
    nZ:Math.round(num(op&&op.nZ,2,1,200)),
    floors:!(op&&op.paliers===false),
    ae:num(op&&op.ae,+(d*0.5).toFixed(2),0.05,d*0.95),
    dir:(op&&(op.piDir==='X'||op.piDir==='Y'))?op.piDir:'auto',
    zig:!(op&&op.piZig==='uni'),
    nC:Math.round(num(op&&op.nC,1,1,20)),
    aeC:num(op&&op.aeC,+(d*0.25).toFixed(2),0.02,d*0.95),
    fin:num(op&&op.piFin,0.2,0,d*0.45),
    rest:!(op&&op.piReste===false),
    trous:num(op&&op.trousMax,25,0,1000),
    ouv:!(op&&op.piOuvertures===false), // V1.5.29 : ouvertures traversantes ignorées
    tour:(op&&isFinite(+op.penteTour)&&+op.penteTour>0)?Math.max(0.01,Math.min(100,+op.penteTour)):faoPasTourAuto(d),
    sens:(op&&op.sens==='opp')?'opp':'avalant',
    virages:!!(op&&op.piVirages),
    mode:(op&&op.piMode==='droites')?'droites':'parois'
  };
}
// V1.5.29 (Fred, 04/12, MERLIN-45-001, opération 5 : « rainure seulement » ; « il faut que ces réparations de
// cas particuliers deviennent la généralité ») — OUVERTURES TRAVERSANTES. Comme un trou : une ouverture
// qui traverse toute la pièce (rien de la pièce dessous, vu d'en haut) et qu'elle entoure n'est pas une
// poche : ni vidée, ni contournée, la poche s'arrête à son bord. Le dehors de la pièce (relié au bord de
// sa boîte) reste usinable. Carte de toute la pièce au pas ~0,1 mm, remplissage depuis le bord.
function faoPiOuvertures(mesh,G,H){
  const V=mesh.v;let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;
  for(let i=0;i<V.length;i++){const v=V[i];if(v[0]<x0)x0=v[0];if(v[0]>x1)x1=v[0];if(v[1]<y0)y0=v[1];if(v[1]>y1)y1=v[1];}
  if(!(x1>x0&&y1>y0))return null;
  let c=Math.max(0.05,Math.min(G.g,0.1));while(((x1-x0)/c+4)*((y1-y0)/c+4)>8e6)c*=1.2;
  const B={g:c,X0:x0-2*c,Y0:y0-2*c,nx:Math.ceil((x1-x0)/c)+5,ny:Math.ceil((y1-y0)/c)+5};
  const Hb=faoPiHeights(mesh,B),nb=B.nx*B.ny,dehors=new Uint8Array(nb),pile=[];
  const vide=function(k){return Hb[k]<-1e8;};
  for(let i=0;i<B.nx;i++){pile.push(i,(B.ny-1)*B.nx+i);}
  for(let j=0;j<B.ny;j++){pile.push(j*B.nx,j*B.nx+B.nx-1);}
  while(pile.length){const k=pile.pop();if(dehors[k]||!vide(k))continue;dehors[k]=1;
    const i=k%B.nx,j=(k-i)/B.nx;if(i>0)pile.push(k-1);if(i<B.nx-1)pile.push(k+1);if(j>0)pile.push(k-B.nx);if(j<B.ny-1)pile.push(k+B.nx);}
  const O=new Uint8Array(G.nx*G.ny);let n=0;
  for(let j=0;j<G.ny;j++)for(let i=0;i<G.nx;i++){const k=j*G.nx+i;if(H[k]>-1e8)continue;
    const x=G.X0+(i+0.5)*G.g,y=G.Y0+(j+0.5)*G.g,bi=Math.floor((x-B.X0)/c),bj=Math.floor((y-B.Y0)/c);
    if(bi<0||bj<0||bi>=B.nx||bj>=B.ny)continue;const kb=bj*B.nx+bi;
    if(vide(kb)&&!dehors[kb]){O[k]=1;n++;}}
  return n?O:null;
}
/* ---------- distance euclidienne exacte sur grille (Felzenszwalb) ---------- */
function faoPiEdt(mask,nx,ny,want){
  // -> Float32Array : distance (en mailles, centre à centre) à la plus proche maille où
  //    mask[k]===want ; 1e9 s'il n'y en a aucune
  const N=nx*ny,INF=1e20,out=new Float32Array(N),buf=new Float64Array(N);
  for(let k=0;k<N;k++)buf[k]=(mask[k]===want)?0:INF;
  const m=Math.max(nx,ny),f=new Float64Array(m),d=new Float64Array(m),v=new Int32Array(m),z=new Float64Array(m+1);
  const dt=function(n){
    let k=0;v[0]=0;z[0]=-INF;z[1]=INF;
    for(let q=1;q<n;q++){
      let s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k]);
      while(s<=z[k]){k--;s=((f[q]+q*q)-(f[v[k]]+v[k]*v[k]))/(2*q-2*v[k]);}
      k++;v[k]=q;z[k]=s;z[k+1]=INF;
    }
    k=0;
    for(let q=0;q<n;q++){while(z[k+1]<q)k++;const t=q-v[k];d[q]=t*t+f[v[k]];}
  };
  for(let i=0;i<nx;i++){ // colonnes
    for(let j=0;j<ny;j++)f[j]=buf[j*nx+i];
    dt(ny);
    for(let j=0;j<ny;j++)buf[j*nx+i]=d[j];
  }
  for(let j=0;j<ny;j++){ // lignes
    const o=j*nx;
    for(let i=0;i<nx;i++)f[i]=buf[o+i];
    dt(nx);
    for(let i=0;i<nx;i++){const q=d[i];out[o+i]=q>=1e19?1e9:Math.sqrt(q);}
  }
  return out;
}
/* ---------- carte des hauteurs de la pièce (dessus vu de haut) ---------- */
function faoPiHeights(mesh,G){
  const H=new Float32Array(G.nx*G.ny).fill(-1e9),V=mesh.v,T=mesh.t,g=G.g,X0=G.X0,Y0=G.Y0,nx=G.nx,ny=G.ny;
  for(let i=0;i<T.length;i++){
    const t=T[i],A=V[t[0]],B=V[t[1]],C=V[t[2]];
    const den=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);
    if(Math.abs(den)<1e-14)continue; // facette verticale : vue de dessus, elle n'a pas d'aire
    const i0=Math.max(0,Math.ceil((Math.min(A[0],B[0],C[0])-X0)/g-0.5)),i1=Math.min(nx-1,Math.floor((Math.max(A[0],B[0],C[0])-X0)/g-0.5));
    const j0=Math.max(0,Math.ceil((Math.min(A[1],B[1],C[1])-Y0)/g-0.5)),j1=Math.min(ny-1,Math.floor((Math.max(A[1],B[1],C[1])-Y0)/g-0.5));
    for(let j=j0;j<=j1;j++){
      const y=Y0+(j+0.5)*g;
      for(let k=i0;k<=i1;k++){
        const x=X0+(k+0.5)*g;
        const l1=((B[1]-C[1])*(x-C[0])+(C[0]-B[0])*(y-C[1]))/den,l2=((C[1]-A[1])*(x-C[0])+(A[0]-C[0])*(y-C[1]))/den,l3=1-l1-l2;
        if(l1<-1e-9||l2<-1e-9||l3<-1e-9)continue;
        const zz=l1*A[2]+l2*B[2]+l3*C[2],q=j*nx+k;
        if(zz>H[q])H[q]=zz;
      }
    }
  }
  return H;
}
// Intérieur d'un polygone sur la grille (pair-impair, lignes de balayage)
function faoPiPolyMask(loop,G){
  const M=new Uint8Array(G.nx*G.ny);
  if(!Array.isArray(loop)||loop.length<3)return null;
  const P=loop.map(function(p){return [+p[0],+p[1]];});
  for(let j=0;j<G.ny;j++){
    const y=G.Y0+(j+0.5)*G.g,Y=faoScanY(y),xs=[]; // V1.5.32 : balayage robuste
    for(let i=0;i<P.length;i++){
      const a=P[i],b=P[(i+1)%P.length];
      if(faoScanCut(a[1],b[1],Y))xs.push(faoScanX(a[0],a[1],b[0],b[1],y));
    }
    xs.sort(function(a,b){return a-b;});
    for(let k=0;k+1<xs.length;k+=2){
      const i0=Math.max(0,Math.ceil((xs[k]-G.X0)/G.g-0.5)),i1=Math.min(G.nx-1,Math.floor((xs[k+1]-G.X0)/G.g-0.5));
      for(let i=i0;i<=i1;i++)M[j*G.nx+i]=1;
    }
  }
  return M;
}
// Intérieur de la section (pair-impair sur toutes ses courbes, arcs en cordes de 2 µm de flèche)
function faoPiPrimsMask(prims,G){
  const M=new Uint8Array(G.nx*G.ny),E=[];
  (prims||[]).forEach(function(p){
    if(p.k==='s'){E.push([p.ax,p.ay,p.bx,p.by]);return;}
    const sw=p.k==='c'?2*Math.PI:p.sw,a0=p.k==='c'?0:p.a0;
    const st=2*Math.acos(Math.max(-1,Math.min(1,1-0.002/Math.max(p.r,0.003))));
    const n=Math.max(4,Math.min(20000,Math.ceil(Math.abs(sw)/Math.max(st,1e-4))));
    let qx=p.cx+p.r*Math.cos(a0),qy=p.cy+p.r*Math.sin(a0);
    for(let k=1;k<=n;k++){const a=a0+sw*k/n,x=p.cx+p.r*Math.cos(a),y=p.cy+p.r*Math.sin(a);E.push([qx,qy,x,y]);qx=x;qy=y;}
  });
  if(!E.length)return M;
  // seaux par ligne de la grille
  const rows=new Array(G.ny);
  E.forEach(function(e,id){
    const y0=Math.min(e[1],e[3]),y1=Math.max(e[1],e[3]);
    // V1.5.32 : une rangée de plus de chaque côté — le croisement se décide sur les ordonnées recollées
    const j0=Math.max(0,Math.ceil((y0-G.Y0)/G.g-0.5)-1),j1=Math.min(G.ny-1,Math.floor((y1-G.Y0)/G.g-0.5)+1);
    for(let j=j0;j<=j1;j++){(rows[j]||(rows[j]=[])).push(id);}
  });
  // V1.5.32 : balayage robuste (faoScanCut) ; rangée encore impaire (contour mal fermé) : reprise de la
  // rangée voisine la plus proche qui ne l'est pas — jamais une rangée entière basculée
  const odd=new Uint8Array(G.ny);
  for(let j=0;j<G.ny;j++){
    const L=rows[j];if(!L)continue;
    const y=G.Y0+(j+0.5)*G.g,Y=faoScanY(y),xs=[];
    L.forEach(function(id){const e=E[id];if(faoScanCut(e[1],e[3],Y))xs.push(faoScanX(e[0],e[1],e[2],e[3],y));});
    if(xs.length%2){odd[j]=1;continue;}
    xs.sort(function(a,b){return a-b;});
    for(let k=0;k+1<xs.length;k+=2){
      const i0=Math.max(0,Math.ceil((xs[k]-G.X0)/G.g-0.5)),i1=Math.min(G.nx-1,Math.floor((xs[k+1]-G.X0)/G.g-0.5));
      for(let i=i0;i<=i1;i++)M[j*G.nx+i]=1;
    }
  }
  for(let j=0;j<G.ny;j++){if(!odd[j])continue;
    let s=-1;for(let d=1;d<G.ny&&s<0;d++){if(j-d>=0&&!odd[j-d])s=j-d;else if(j+d<G.ny&&!odd[j+d])s=j+d;}
    if(s>=0)for(let i=0;i<G.nx;i++)M[j*G.nx+i]=M[s*G.nx+i];}
  return M;
}
/* ---------- géométrie exacte d'un niveau : droites, arcs, cercles ---------- */
// prim : {k:'s',ax,ay,bx,by} | {k:'a',cx,cy,r,a0,sw} (sw signé, rad) | {k:'c',cx,cy,r}
function faoPiPrimsFromLoops(loops){
  const out=[];
  loops.forEach(function(L){
    const pts=L.pts||L;
    if(!pts||pts.length<3)return;
    let R=null;
    try{ R=(typeof faoLoopArcs==='function')?faoLoopArcs(pts):null; }catch(e){ R=null; }
    const P=R?R.P:pts.map(function(p){return [+p[0],+p[1]];});
    const n=P.length,at=function(k){return P[((k%n)+n)%n];};
    const inArc=new Uint8Array(n);
    if(R&&R.arcs){
      R.arcs.forEach(function(A){
        if(A.b-A.a>=n){out.push({k:'c',cx:A.x,cy:A.y,r:A.r});for(let q=0;q<n;q++)inArc[q]=1;return;}
        const s=at(A.a),e=at(A.b);
        const a0=Math.atan2(s[1]-A.y,s[0]-A.x);
        let sw=Math.atan2(e[1]-A.y,e[0]-A.x)-a0;
        if(A.ccw){while(sw<=0)sw+=2*Math.PI;}else{while(sw>=0)sw-=2*Math.PI;}
        out.push({k:'a',cx:A.x,cy:A.y,r:A.r,a0:a0,sw:sw});
        for(let q=A.a;q<A.b;q++)inArc[((q%n)+n)%n]=1;
      });
    }
    for(let q=0;q<n;q++){
      if(inArc[q])continue;
      const a=at(q),b=at(q+1);
      if(Math.hypot(b[0]-a[0],b[1]-a[1])>1e-9)out.push({k:'s',ax:a[0],ay:a[1],bx:b[0],by:b[1]});
    }
  });
  return out;
}
function faoPiPrimsOcct(shapes,F,z){
  // Section EXACTE des solides du posage au plan Z (repère du posage) -> primitives, ou null
  if(!(typeof occHas==='function'&&occHas())||typeof occIsectSection!=='function'||!shapes||!shapes.length)return null;
  try{
    const w=function(q){return (typeof faoToW==='function'&&F&&!F.id)?faoToW(F,q):q;};
    const r=function(q){return (typeof faoRotW==='function'&&F&&!F.id)?faoRotW(F,q):q;};
    const O=w([0,0,z]),U=r([1,0,0]),Vv=r([0,1,0]),Nn=r([0,0,1]);
    const B={o:{x:O[0],y:O[1],z:O[2]},u:{x:U[0],y:U[1],z:U[2]},v:{x:Vv[0],y:Vv[1],z:Vv[2]},n:{x:Nn[0],y:Nn[1],z:Nn[2]}};
    const out=[];
    shapes.forEach(function(sh){
      (occIsectSection(sh,B,false)||[]).forEach(function(c){
        if(c.type==='line')out.push({k:'s',ax:c.x1,ay:c.y1,bx:c.x2,by:c.y2});
        else if(c.type==='circle')out.push({k:'c',cx:c.cx,cy:c.cy,r:c.r});
        else if(c.type==='arc'){
          // arcs d'esquisse : sens trigonométrique de (x1,y1) vers (x2,y2)
          const a0=Math.atan2(c.y1-c.cy,c.x1-c.cx);let sw=Math.atan2(c.y2-c.cy,c.x2-c.cx)-a0;while(sw<=0)sw+=2*Math.PI;
          out.push({k:'a',cx:c.cx,cy:c.cy,r:c.r,a0:a0,sw:sw});
        }else if(c.type==='curve'&&Array.isArray(c.dense)){
          for(let i=0;i+1<c.dense.length;i++){const a=c.dense[i],b=c.dense[i+1];
            if(Math.hypot(b[0]-a[0],b[1]-a[1])>1e-9)out.push({k:'s',ax:a[0],ay:a[1],bx:b[0],by:b[1]});}
        }
      });
    });
    return out.length?out:null;
  }catch(e){ return null; }
}
function faoPiIndex(prims,cell){
  // Grille de seaux : chaque primitive rangée dans les seaux que couvre sa boîte (arc : son
  // ouverture seulement — un arc de grand rayon ne remplit pas toute la grille)
  const S=new Map(),c=cell;
  const put=function(id,x0,y0,x1,y1){
    for(let j=Math.floor(y0/c);j<=Math.floor(y1/c);j++)for(let i=Math.floor(x0/c);i<=Math.floor(x1/c);i++){
      const k=(i+32768)*65536+(j+32768);let a=S.get(k);if(!a){a=[];S.set(k,a);}a.push(id);}
  };
  prims.forEach(function(p,id){
    if(p.k==='s')put(id,Math.min(p.ax,p.bx),Math.min(p.ay,p.by),Math.max(p.ax,p.bx),Math.max(p.ay,p.by));
    else if(p.k==='c')put(id,p.cx-p.r,p.cy-p.r,p.cx+p.r,p.cy+p.r);
    else{
      let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;
      const n=Math.max(2,Math.ceil(Math.abs(p.sw)/0.05));
      for(let q=0;q<=n;q++){const a=p.a0+p.sw*q/n,x=p.cx+p.r*Math.cos(a),y=p.cy+p.r*Math.sin(a);
        if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
      const s=p.r*(1-Math.cos(Math.abs(p.sw)/n/2))+1e-6; // flèche des cordes de l'échantillon
      put(id,x0-s,y0-s,x1+s,y1+s);
    }
  });
  return {S:S,c:c,P:prims,seen:new Int32Array(prims.length),q:0};
}
function faoPiPrimNear(p,x,y){
  // -> [distance, qx, qy, bout] (bout = 1 si le point le plus proche est une extrémité)
  if(p.k==='s'){
    const dx=p.bx-p.ax,dy=p.by-p.ay,l2=dx*dx+dy*dy;
    let u=l2>0?((x-p.ax)*dx+(y-p.ay)*dy)/l2:0,e=0;
    if(u<=0){u=0;e=1;}else if(u>=1){u=1;e=1;}
    const qx=p.ax+dx*u,qy=p.ay+dy*u;
    return [Math.hypot(x-qx,y-qy),qx,qy,e];
  }
  const vx=x-p.cx,vy=y-p.cy,L=Math.hypot(vx,vy);
  if(p.k==='c'||(()=>{ // dans l'ouverture angulaire de l'arc ?
    let t=Math.atan2(vy,vx)-p.a0;
    if(p.sw>0){while(t<0)t+=2*Math.PI;while(t>=2*Math.PI)t-=2*Math.PI;return t<=p.sw;}
    while(t>0)t-=2*Math.PI;while(t<=-2*Math.PI)t+=2*Math.PI;return t>=p.sw;})()){
    if(L<1e-12)return [p.r,p.cx+p.r,p.cy,0];
    return [Math.abs(L-p.r),p.cx+vx/L*p.r,p.cy+vy/L*p.r,0];
  }
  const ax=p.cx+p.r*Math.cos(p.a0),ay=p.cy+p.r*Math.sin(p.a0),bx=p.cx+p.r*Math.cos(p.a0+p.sw),by=p.cy+p.r*Math.sin(p.a0+p.sw);
  const da=Math.hypot(x-ax,y-ay),db=Math.hypot(x-bx,y-by);
  return da<=db?[da,ax,ay,1]:[db,bx,by,1];
}
// V1.5.29 (Fred, 04/12, MERLIN-45-001 : « l'opération 5 usine le rayon et dans le rayon, ce n'est pas ce qui
// est attendu » ; « il faut que ces réparations de cas particuliers deviennent la généralité ») — BORDS VUS
// D'EN HAUT. La section du solide à la cote donne aussi les bords cachés : un trou Ø6 qui monte par-dessous
// sous un toit de matière, l'arc de ce trou qui traverse un canal ouvert. La fraise s'y recalait (elle suivait
// le rayon du trou et entamait la paroi). Seuls les morceaux de bord avec la matière d'un côté et le vide de
// l'autre (carte M, matière vue d'en haut comprise) sont gardés : sous-segments, sous-arcs.
function faoPiPrimsVus(prims,M,G){
  // E : un morceau gardé déborde de 4 pas de chaque côté — couper trop court un bord vu (au coin d'un
  // îlot, la grille arrondit) ferait croire la paroi plus loin qu'elle n'est : entaille
  const g=G.g,nx=G.nx,ny=G.ny,d=1.5*g,E=4,out=[];
  const mat=function(x,y){const i=Math.floor((x-G.X0)/g),j=Math.floor((y-G.Y0)/g);
    if(i<0||j<0||i>=nx||j>=ny)return 1;return M[j*nx+i]?1:0;};
  const vu=function(x,y,tx,ty){const L=Math.hypot(tx,ty)||1,nx2=-ty/L*d,ny2=tx/L*d;
    return mat(x+nx2,y+ny2)!==mat(x-nx2,y-ny2);};
  (prims||[]).forEach(function(p){
    if(p.k==='s'){
      const L=Math.hypot(p.bx-p.ax,p.by-p.ay);if(L<1e-9)return;
      const n=Math.max(1,Math.ceil(L/g)),tx=p.bx-p.ax,ty=p.by-p.ay;let a=-1;
      for(let q=0;q<=n+1;q++){const ok=q<=n&&vu(p.ax+tx*q/n,p.ay+ty*q/n,tx,ty);
        if(ok&&a<0)a=q;
        if(!ok&&a>=0){const u0=Math.max(0,(a-E)/n),u1=Math.min(1,(q-1+E)/n);
          if(u0===0&&u1===1)out.push(p);
          else if(u1>u0)out.push({k:'s',ax:p.ax+tx*u0,ay:p.ay+ty*u0,bx:p.ax+tx*u1,by:p.ay+ty*u1});a=-1;}}
      return;}
    const a0=p.k==='c'?0:p.a0,sw=p.k==='c'?2*Math.PI:p.sw;
    const n=Math.max(2,Math.ceil(Math.abs(sw)*p.r/g));let a=-1;const seg=[];
    for(let q=0;q<=n+1;q++){let ok=false;
      if(q<=n){const t=a0+sw*q/n,c=Math.cos(t),sn=Math.sin(t);ok=vu(p.cx+p.r*c,p.cy+p.r*sn,-sn,c);}
      if(ok&&a<0)a=q;
      if(!ok&&a>=0){seg.push([Math.max(0,(a-E)/n),Math.min(1,(q-1+E)/n)]);a=-1;}}
    if(seg.length===1&&seg[0][0]===0&&seg[0][1]===1){out.push(p);return;}
    // cercle : un morceau qui fait le tour par 0 est recollé
    if(p.k==='c'&&seg.length>1&&seg[0][0]===0&&seg[seg.length-1][1]===1){const f=seg.pop();seg[0]=[f[0]-1,seg[0][1]];}
    seg.forEach(function(u){if(u[1]>u[0])out.push({k:'a',cx:p.cx,cy:p.cy,r:p.r,a0:a0+sw*u[0],sw:sw*(u[1]-u[0])});});
  });
  return out;
}
function faoPiNear(I,x,y,maxd,skip){
  // Primitive la plus proche dans un rayon maxd : {d,qx,qy,id,e} (d = 1e9 si rien)
  const c=I.c,n=Math.ceil(maxd/c),ci=Math.floor(x/c),cj=Math.floor(y/c),seen=I.seen,qn=++I.q;
  let best={d:1e9,qx:0,qy:0,id:-1,e:0};
  for(let j=cj-n;j<=cj+n;j++)for(let i=ci-n;i<=ci+n;i++){
    const a=I.S.get((i+32768)*65536+(j+32768));if(!a)continue;
    for(let q=0;q<a.length;q++){
      const id=a[q];if(seen[id]===qn||id===skip)continue;seen[id]=qn;
      const r=faoPiPrimNear(I.P[id],x,y);
      if(r[0]<best.d)best={d:r[0],qx:r[1],qy:r[2],id:id,e:r[3]};
    }
  }
  return best;
}
/* ---------- lignes de niveau d'un champ (carrés marchants orientés) ---------- */
// Segments orientés : en les suivant, la matière (f plus petit) est à GAUCHE (vérifié V1.3.23 : tour d'îlot
// en sens trigonométrique). Avalant d'une fraise M3 = matière à DROITE : les boucles sont retournées.
function faoPiIso(f,nx,ny,t,X0,Y0,g){
  const next=new Map(),pt=new Map();
  const key=function(i,j,h){return ((j*nx+i)*2)+(h?0:1);}; // h : arête horizontale (i,j)-(i+1,j)
  const val=function(i,j){return (i<=0||j<=0||i>=nx-1||j>=ny-1)?-1e9:f[j*nx+i];};
  const cross=function(i,j,h){
    const k=key(i,j,h);if(pt.has(k))return k;
    const a=val(i,j),b=h?val(i+1,j):val(i,j+1);
    let u=(t-a)/(b-a);if(!isFinite(u))u=0.5;u=Math.max(0,Math.min(1,u));
    pt.set(k,h?[X0+(i+0.5+u)*g,Y0+(j+0.5)*g]:[X0+(i+0.5)*g,Y0+(j+0.5+u)*g]);
    return k;
  };
  for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const v0=val(i,j)>=t,v1=val(i+1,j)>=t,v2=val(i+1,j+1)>=t,v3=val(i,j+1)>=t;
    const c=(v0?1:0)|(v1?2:0)|(v2?4:0)|(v3?8:0);
    if(c===0||c===15)continue;
    // arêtes : B bas (i,j)-(i+1,j), R droite (i+1,j)-(i+1,j+1), T haut (i,j+1)-(i+1,j+1), L gauche
    const B=function(){return cross(i,j,true);},R=function(){return cross(i+1,j,false);},
      T=function(){return cross(i,j+1,true);},L=function(){return cross(i,j,false);};
    const seg=function(a,b){next.set(a,b);};
    // un coin seul « dedans » : on tourne autour en le gardant à gauche (sens trigo)
    switch(c){
      case 1:seg(L(),B());break;       // v0
      case 2:seg(B(),R());break;       // v1
      case 4:seg(R(),T());break;       // v2
      case 8:seg(T(),L());break;       // v3
      case 3:seg(L(),R());break;       // v0 v1 (bas)
      case 6:seg(B(),T());break;       // v1 v2 (droite)
      case 12:seg(R(),L());break;      // v2 v3 (haut)
      case 9:seg(T(),B());break;       // v3 v0 (gauche)
      case 14:seg(B(),L());break;      // tout sauf v0
      case 13:seg(R(),B());break;      // tout sauf v1
      case 11:seg(T(),R());break;      // tout sauf v2
      case 7:seg(L(),T());break;       // tout sauf v3
      case 5:{ // v0 et v2 dedans : selles — centre pour décider
        const m=(val(i,j)+val(i+1,j)+val(i+1,j+1)+val(i,j+1))/4;
        if(m>=t){seg(L(),T());seg(R(),B());}else{seg(L(),B());seg(R(),T());}
        break;}
      case 10:{ // v1 et v3
        const m=(val(i,j)+val(i+1,j)+val(i+1,j+1)+val(i,j+1))/4;
        if(m>=t){seg(B(),L());seg(T(),R());}else{seg(B(),R());seg(T(),L());}
        break;}
    }
  }
  const loops=[],done=new Set();
  next.forEach(function(_b,a0){
    if(done.has(a0))return;
    const L=[];let a=a0,n=0;
    while(a!==undefined&&!done.has(a)&&n<4e6){done.add(a);L.push(pt.get(a));a=next.get(a);n++;}
    if(L.length>=3)loops.push(L);
  });
  return loops;
}
/* ---------- petits outils ---------- */
function faoPiDP(P,tol,closed){
  // Douglas-Peucker (polyligne ; boucle : découpée en deux à son point le plus éloigné)
  if(P.length<3)return P.slice();
  const t2=tol*tol;
  const rec=function(a,b,keep){
    const A=P[a],B=P[b],dx=B[0]-A[0],dy=B[1]-A[1],l2=dx*dx+dy*dy;
    let m=-1,md=t2;
    for(let k=a+1;k<b;k++){
      const Q=P[k];let d2;
      if(l2<1e-18)d2=(Q[0]-A[0])*(Q[0]-A[0])+(Q[1]-A[1])*(Q[1]-A[1]);
      else{const cr=(Q[0]-A[0])*dy-(Q[1]-A[1])*dx;d2=cr*cr/l2;
        const u=((Q[0]-A[0])*dx+(Q[1]-A[1])*dy)/l2;if(u<0)d2=(Q[0]-A[0])*(Q[0]-A[0])+(Q[1]-A[1])*(Q[1]-A[1]);
        else if(u>1)d2=(Q[0]-B[0])*(Q[0]-B[0])+(Q[1]-B[1])*(Q[1]-B[1]);}
      if(d2>md){md=d2;m=k;}
    }
    if(m>=0){rec(a,m,keep);rec(m,b,keep);}else keep[a]=1;
  };
  const keep=new Uint8Array(P.length);
  if(closed){
    let far=0,fd=-1;for(let k=1;k<P.length;k++){const d=Math.hypot(P[k][0]-P[0][0],P[k][1]-P[0][1]);if(d>fd){fd=d;far=k;}}
    const Q=P.concat([P[0]]);P=Q;
    rec(0,far,keep);rec(far,P.length-1,keep);
    const out=[];for(let k=0;k<P.length-1;k++)if(keep[k])out.push(P[k]);
    return out;
  }
  rec(0,P.length-1,keep);
  const out=[];for(let k=0;k<P.length;k++)if(keep[k])out.push(P[k]);
  out.push(P[P.length-1]);
  return out;
}
function faoPiLen(P,closed){ let L=0;for(let k=1;k<P.length;k++)L+=Math.hypot(P[k][0]-P[k-1][0],P[k][1]-P[k-1][1]);
  if(closed&&P.length>1)L+=Math.hypot(P[0][0]-P[P.length-1][0],P[0][1]-P[P.length-1][1]);return L; }
/* ---------- le calcul ---------- */
function faoGenPocketIsl(mesh,o){ const it=faoGenPocketIslIt(mesh,o);let r=it.next();while(!r.done)r=it.next();return r.value; }
function* faoGenPocketIslIt(mesh,o){
  // o : toolD, secu (plan de retrait, absolu), ztop, zbot, radial, axial, loop (zone, repère
  //     du posage), side ('in'|'center'|'out'), extra, cfg (faoPiCfg), shapes + frame
  //     (section exacte), brutTop (dessus du brut, s'il dépasse le haut de l'opération)
  o=o||{};
  const moves=[];
  const t0=Date.now();
  const diag={pi:1,walls:0,late:0,levels:0,zs:[],strips:0,lines:0,contours:0,rest:0,ramps:0,airIn:0,lifts:0,
    unreach:0,unreachN:0,holes:0,exact:0,stay:0,hops:0,side:0,hors:0,helix:0,turns:0,skip:0,noZone:0,noRoom:0,grid:0,ms:0};
  try{moves.diag=diag;}catch(e){}
  if(!mesh||!mesh.v||!mesh.v.length)return moves;
  const D=isFinite(+o.toolD)&&+o.toolD>0?+o.toolD:10,r=D/2;
  const C=o.cfg||faoPiCfg({},D);
  /* V1.39.0 — passes de FINITION (onglet Finition, faoPocketIslMoves) : le même calcul, rejoué sur ce que le vidage a laissé.
     o.deja {mur, fond} : épaisseur que l'étape d'avant a laissée sur les parois / sur les fonds — tout le reste est déjà
       vidé (la fraise y passe et y descend comme dans du vidé) ; fond : les entrées partent juste au-dessus de cette matière ;
     o.tours : seulement les tours des îlots et des parois (ni entrée, ni vidage, ni reprise) ;
     o.tag {fi, ctl, ctz} : marques des mouvements (arrêt M1 avant la finition, mesure : 88-fao-60-postprocesseurs.js). */
  const TOURS=!!o.tours,DEJA=o.deja||null,TAG=o.tag||null;
  let horsParoi=1; // mouvement qui ne suit pas une paroi (approche, liaison, dégagement) : m.ctn
  const radial=Math.max(0,isFinite(+o.radial)?+o.radial:0),axial=Math.max(0,isFinite(+o.axial)?+o.axial:0);
  const R=r+radial;
  const ztop=+o.ztop,zbot0=+o.zbot;
  if(!isFinite(ztop)||!isFinite(zbot0)||ztop<=zbot0+1e-6)return moves;
  const zbot=zbot0+axial;
  const secu=isFinite(+o.secu)?+o.secu:ztop+5;
  const loop=Array.isArray(o.loop)&&o.loop.length>=3?o.loop:null;
  if(!loop){diag.noZone=1;return moves;}
  const side=o.side==='center'||o.side==='out'?o.side:'in';
  const extra=isFinite(+o.extra)?+o.extra:0;
  const Rz=side==='in'?r+extra:(side==='center'?extra:extra-r);
  const rnd=function(v){return Math.round(v*10000)/10000;};
  // --- grille : la zone + la marge de l'outil
  let lx0=1/0,ly0=1/0,lx1=-1/0,ly1=-1/0;
  loop.forEach(function(p){if(p[0]<lx0)lx0=+p[0];if(p[0]>lx1)lx1=+p[0];if(p[1]<ly0)ly0=+p[1];if(p[1]>ly1)ly1=+p[1];});
  const mg=Math.max(0,-Rz)+2*r+2; // V1.5.31 : place pour une entrée par l'extérieur (fraise posée hors de la zone)
  lx0-=mg;ly0-=mg;lx1+=mg;ly1+=mg;
  let g=Math.max(0.04,Math.min(0.25,D/80));
  while(((lx1-lx0)/g)*((ly1-ly0)/g)>6e6)g*=1.15;
  const G={g:g,X0:lx0,Y0:ly0,nx:Math.ceil((lx1-lx0)/g)+1,ny:Math.ceil((ly1-ly0)/g)+1};
  const nx=G.nx,ny=G.ny,N=nx*ny;
  diag.grid=+g.toFixed(3);
  const H=faoPiHeights(mesh,G);
  const Zin=faoPiPolyMask(loop,G);
  const OUV=C.ouv?faoPiOuvertures(mesh,G,H):null;
  if(OUV){let n=0;for(let k=0;k<N;k++)if(OUV[k])n++;diag.ouv=Math.round(n*g*g*10)/10;}
  // zone : distance signée au bord (positive dedans)
  const dZ=new Float32Array(N);
  {const a=faoPiEdt(Zin,nx,ny,0),b=faoPiEdt(Zin,nx,ny,1);
    for(let k=0;k<N;k++)dZ[k]=Zin[k]?(a[k]-0.5)*g:-(b[k]-0.5)*g;}
  let zcx=0,zcy=0;{let A2=0;for(let i=0;i<loop.length;i++){const p=loop[i],q=loop[(i+1)%loop.length],c=p[0]*q[1]-q[0]*p[1];A2+=c;zcx+=(p[0]+q[0])*c;zcy+=(p[1]+q[1])*c;}
    if(Math.abs(A2)>1e-9){zcx/=3*A2;zcy/=3*A2;}else{zcx=loop[0][0];zcy=loop[0][1];}}
  // V1.3.35 : départ choisi (fraise glissée dans la vue) — l'hélice et le vidage partent de là
  if(o.depart&&isFinite(+o.depart.x)&&isFinite(+o.depart.y)){zcx=+o.depart.x;zcy=+o.depart.y;}
  const zoneI=faoPiIndex(loop.map(function(p,i){const q=loop[(i+1)%loop.length];return {k:'s',ax:+p[0],ay:+p[1],bx:+q[0],by:+q[1]};}),4);
  // --- niveaux : nombre de passes en Z, + fonds plats de la zone (paliers)
  const levels=[];
  for(let i=1;i<=C.nZ;i++)levels.push(ztop-(ztop-zbot)*i/C.nZ);
  if(C.floors){
    const hs={};
    for(let k=0;k<N;k++){if(!Zin[k])continue;const h=H[k];if(h>zbot+0.02&&h<ztop-0.02){const q=Math.round(h*1000)/1000;hs[q]=(hs[q]||0)+1;}}
    Object.keys(hs).forEach(function(s){const h=+s;if(hs[s]*g*g<Math.max(1,D*D*0.25))return; // fond assez grand pour compter
      if(!levels.some(function(z){return Math.abs(z-(h+axial))<0.05;}))levels.push(h+axial);});
  }
  levels.sort(function(a,b){return b-a;});
  diag.levels=levels.length;diag.zs=levels.map(function(z){return Math.round(z*1000)/1000;});
  // --- solides pour la section exacte
  const shapes=Array.isArray(o.shapes)?o.shapes:null;
  // --- îlot à protéger (zone intérieure) : une boucle de plus dans la section
  const islP=(o.isl&&Array.isArray(o.isl.loop)&&o.isl.loop.length>=3)?o.isl.loop.map(function(p,i){
    const q=o.isl.loop[(i+1)%o.isl.loop.length];return {k:'s',ax:+p[0],ay:+p[1],bx:+q[0],by:+q[1]};}).filter(function(s){
    return Math.hypot(s.bx-s.ax,s.by-s.ay)>1e-9;}):null;
  // --- couverture : niveau (1..) où la maille a été vidée en dernier
  const cov=new Int16Array(N);
  let cur=null;
  const push=function(m){m.x=rnd(m.x);m.y=rnd(m.y);m.z=Math.round(m.z*10000)/10000;
    if(cur&&cur.r===m.r&&!!cur.ent===!!m.ent&&cur.x===m.x&&cur.y===m.y&&cur.z===m.z)return;
    if(TAG){if(!m.r){if(TAG.fi)m.fi=1;if(TAG.ctl){m.ctl=TAG.ctl;if(horsParoi)m.ctn=1;}}if(TAG.ctz&&m.z<ztop-1e-6)m.ctz=TAG.ctz;}
    moves.push(m);cur=m;};
  const centers=[],cKey=new Set();
  const addCenter=function(x,y,ex){const k=Math.round(x*1e4)+','+Math.round(y*1e4);if(cKey.has(k))return;cKey.add(k);centers.push(ex?{x:x,y:y,ex:1}:{x:x,y:y});};
  let lvPrev=ztop,horsPrev=null;
  const finLoops=[],ctxs=[];let ctxB=null;
  function finIslands(){
    // Tours des îlots et des parois à la fin : regroupés par zone (même îlot à tous les niveaux), zones
    // prises de proche en proche, chaque zone du haut vers le bas. Déplacements au fond (contexte du
    // dernier niveau : un centre admis en bas l'est plus haut, une colonne vidée en bas l'est en entier).
    ctxs.forEach(function(X){if(X)X.setLv(X.LV);});
    if(!cur)push({r:1,x:zcx,y:zcy,z:secu}); // tours seuls : rien n'a précédé
    const n=finLoops.length;
    finLoops.forEach(function(F){let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;F.Q.forEach(function(p){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1];});F.bb=[x0,y0,x1,y1];});
    const par=finLoops.map(function(F,i){return i;});
    const root=function(i){while(par[i]!==i){par[i]=par[par[i]];i=par[i];}return i;};
    const area=function(b){return Math.max(0,b[2]-b[0])*Math.max(0,b[3]-b[1]);};
    for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
      const a=finLoops[i].bb,b=finLoops[j].bb;
      const ix=Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0])),iy=Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
      const u=area(a)+area(b)-ix*iy;if(u>0&&ix*iy/u>0.5)par[root(i)]=root(j);
    }
    const zones=new Map();
    finLoops.forEach(function(F,i){const k=root(i);if(!zones.has(k))zones.set(k,[]);zones.get(k).push(F);});
    const todo=Array.from(zones.values());
    todo.forEach(function(Z){Z.sort(function(a,b){return (b.z-a.z)||(b.k-a.k);});});
    const inward=function(Q,i,d){ // point à d du tour, du côté vidé (gauche du sens de parcours en avalant)
      const p=Q[(i-1+Q.length)%Q.length],q=Q[(i+1)%Q.length];let tx=q[0]-p[0],ty=q[1]-p[1];const L=Math.hypot(tx,ty)||1;tx/=L;ty/=L;
      const sg=C.sens==='opp'?-1:1;return [Q[i][0]-ty*d*sg,Q[i][1]+tx*d*sg];
    };
    const dIn=C.fin+0.4;
    while(todo.length){
      // zone la plus proche (premier tour, au plus près)
      let bi=0,bv=1/0;const px=cur?cur.x:0,py=cur?cur.y:0;
      todo.forEach(function(Z,zi){const Q=Z[0].Q,st=Math.max(1,Math.floor(Q.length/200));
        for(let k=0;k<Q.length;k+=st){const v=Math.hypot(Q[k][0]-px,Q[k][1]-py);if(v<bv){bv=v;bi=zi;}}});
      const Z=todo.splice(bi,1)[0];
      Z.forEach(function(F){
        const Q=F.Q,zl=F.z,B=ctxs[F.li]||ctxB;
        // départ : le point du tour le plus proche dont le voisin côté vidé est libre jusqu'en bas
        let best=-1,bd=1/0,ba=null;const st=Math.max(1,Math.floor(Q.length/300));
        for(let k=0;k<Q.length;k+=st)for(let d=dIn;d<=dIn+C.ae+1e-6;d+=0.5){const a=inward(Q,k,d);
          const v=Math.hypot(a[0]-cur.x,a[1]-cur.y)+d*2;if(v>=bd)continue;
          if(!B.airAt(a[0],a[1])||B.exactF(a[0],a[1])<0)continue;
          bd=v;best=k;ba=a;break;}
        if(best<0){best=0;ba=Q[0];}
        const S=Q.slice(best).concat(Q.slice(0,best));
        horsParoi=1;let direct=false;
        if(TOURS&&cur.r&&cur.z>=secu-1e-9){direct=true; // depuis le plan de retrait : rapide au-dessus du point d'entrée, puis descente dans le vidé
          push({r:1,x:ba[0],y:ba[1],z:secu});
          push({r:1,x:ba[0],y:ba[1],z:Math.min(secu,(best>=0?zl:ztop)+1)});
        }
        const zt=Math.max(cur.z,zl);
        if(cur.z<zt-1e-9)push({r:1,x:cur.x,y:cur.y,z:zt}); // monter sur place : colonne déjà vidée
        // trajet à la hauteur zt : contexte du niveau de zt (plus haut = moins de matière), sinon celui du tour
        let via=null;const T=ctxs.find(function(X){return X&&Math.abs(X.z-zt)<1e-4;})||B;
        if(direct)via=[]; // déjà au-dessus du point d'entrée
        else if(Math.hypot(cur.x-ba[0],cur.y-ba[1])<1e-6||T.linkOK(cur.x,cur.y,ba[0],ba[1]))via=[ba];
        else via=T.travel(cur.x,cur.y,ba[0],ba[1]);
        if(!via&&T!==B)via=B.travel(cur.x,cur.y,ba[0],ba[1]);
        if(via){via.forEach(function(q){push({r:0,x:q[0],y:q[1],z:zt});});diag.stay++;}
        else{push({r:1,x:cur.x,y:cur.y,z:secu});diag.lifts++;push({r:1,x:ba[0],y:ba[1],z:secu});push({r:1,x:ba[0],y:ba[1],z:Math.min(secu,zt+1)});}
        if(cur.z>zl+1e-9)push({r:0,ent:1,x:ba[0],y:ba[1],z:zl}); // descente dans le vidé
        push({r:0,x:S[0][0],y:S[0][1],z:zl});
        horsParoi=0;
        for(let k=1;k<S.length;k++){push({r:0,x:S[k][0],y:S[k][1],z:zl});B.stamp(S[k-1][0],S[k-1][1],S[k][0],S[k][1],cov,F.LV);}
        push({r:0,x:S[0][0],y:S[0][1],z:zl});B.stamp(S[S.length-1][0],S[S.length-1][1],S[0][0],S[0][1],cov,F.LV);
        let left=Math.min(1,0.1*D),k=1,ax=S[0][0],ay=S[0][1];
        while(left>1e-6&&k<S.length){const bx=S[k][0],by=S[k][1],l=Math.hypot(bx-ax,by-ay);
          if(l<=left){push({r:0,x:bx,y:by,z:zl});left-=l;ax=bx;ay=by;k++;}
          else{const u=left/l;ax+=(bx-ax)*u;ay+=(by-ay)*u;push({r:0,x:ax,y:ay,z:zl});left=0;}}
        // revenir côté vidé avant de repartir (ne pas glisser le long de la paroi)
        // (là où la fraise s'est arrêtée, perpendiculairement au segment en cours)
        const kq=Math.min(k,S.length-1),pq=S[kq-1]||S[S.length-1],qq=S[kq];
        let ux=qq[0]-pq[0],uy=qq[1]-pq[1];{const L=Math.hypot(ux,uy)||1;ux/=L;uy/=L;}
        horsParoi=1;
        const sgE=C.sens==='opp'?-1:1,eb=[ax-uy*dIn*sgE,ay+ux*dIn*sgE];
        if(B.exactF(eb[0],eb[1])>=0&&B.airAt(eb[0],eb[1]))push({r:0,x:eb[0],y:eb[1],z:zl});
        diag.contours++;
      });
    }
  }
  const brutTop=isFinite(+o.brutTop)?+o.brutTop:ztop;
  const rest=(o.rest&&typeof o.rest.raw==='function')?o.rest:null;
  if(rest){diag.rest1=1;diag.restAir=0;diag.restSkip=0;}
  for(let li=0;li<levels.length;li++){
    const z=levels[li],LV=li+1;
    // --- matière au niveau : tout ce qui dépasse z (carte des hauteurs), trous bouchés
    const zs=z+0.005;
    let prims=null,exact=false;
    if(shapes){prims=faoPiPrimsOcct(shapes,o.frame,zs);exact=!!prims;}
    if(!prims){let segs=[];try{segs=(typeof faoSliceZCached==='function'?faoSliceZCached:faoSliceZ)(mesh,zs)||[];}catch(e){segs=[];}
      let loops=[];try{loops=faoChainsClosed(segs);}catch(e){loops=[];}
      prims=faoPiPrimsFromLoops(loops);}
    if(exact)diag.exact++;
    // îlot à protéger (zone intérieure de la fiche) : matière de plus
    if(islP)prims=prims.concat(islP);
    // matière = ce qui dépasse z sur la carte des hauteurs OU l'intérieur de la section (la
    // section exacte corrige les cordes du maillage : grand rayon, îlot bombé)
    const M=faoPiPrimsMask(prims,G);
    for(let k=0;k<N;k++)if(H[k]>z+1e-4||(OUV&&OUV[k]))M[k]=1;
    // trous qui s'ouvrent dans la zone au-dessus du fond : bouchés (cercles, vide dedans)
    // V1.5.11 : trou qui débouche aussi dans une poche voisine (Fred, 04/12 : Ø6 sous le
    // fond d'une rainure, ouvert sur le canal d'à côté) : sa section n'est plus un cercle mais un grand arc
    // (plus d'un demi-cercle) ; la poche y descendait et suivait le bord de la zone. Bouché jusqu'à la
    // corde de l'arc : le canal voisin reste libre. Un bout de rainure (demi-cercle) n'est jamais bouché.
    if(C.trous>0){
      const holeMask=[];
      prims.forEach(function(p){
        const arc=p.k==='a'&&Math.abs(p.sw)>Math.PI*1.1;
        if(!(p.k==='c'||arc)||2*p.r>C.trous+1e-6)return;
        const ci=Math.floor((p.cx-G.X0)/g),cj=Math.floor((p.cy-G.Y0)/g);
        if(ci<0||cj<0||ci>=nx||cj>=ny||M[cj*nx+ci]||!Zin[cj*nx+ci])return; // pas un trou (bossage) ou hors zone
        // arc : côté de la corde où se trouve le centre
        let side=null;
        if(arc){const ax=p.cx+p.r*Math.cos(p.a0),ay=p.cy+p.r*Math.sin(p.a0),bx=p.cx+p.r*Math.cos(p.a0+p.sw),by=p.cy+p.r*Math.sin(p.a0+p.sw);
          const s0=(bx-ax)*(p.cy-ay)-(by-ay)*(p.cx-ax);side=function(x,y){return ((bx-ax)*(y-ay)-(by-ay)*(x-ax))*s0>=0;};}
        p.fill=1;diag.holes++;
        holeMask.push({p:p,ci:ci,cj:cj,side:side});
      });
      holeMask.forEach(function(h){
        const p=h.p,n=Math.ceil(p.r/g)+1;
        for(let j=h.cj-n;j<=h.cj+n;j++)for(let i=h.ci-n;i<=h.ci+n;i++){
          if(i<0||j<0||i>=nx||j>=ny)continue;
          const x=G.X0+(i+0.5)*g,y=G.Y0+(j+0.5)*g;
          if(Math.hypot(x-p.cx,y-p.cy)<=p.r+0.5*g&&(!h.side||h.side(x,y)))M[j*nx+i]=1;
        }
      });
    }
    // V1.5.29 : recalage seulement sur les bords VUS D'EN HAUT (matière d'un côté, vide de l'autre) — un
    // trou qui arrive par-dessous sous un toit, un bord qui traverse un canal ouvert ne sont pas des parois
    const I=faoPiIndex(faoPiPrimsVus(prims,M,G),Math.max(1,R));
    // --- champs : distance à la matière, centres admis (f ≥ 0), mailles atteintes
    const eM=faoPiEdt(M,nx,ny,1);
    const f=new Float32Array(N);
    for(let k=0;k<N;k++){
      const dm=M[k]?-1:(eM[k]-0.5)*g;
      f[k]=Math.min(dm-R,dZ[k]-Rz);
    }
    const Cm=new Uint8Array(N);let nC=0;
    for(let k=0;k<N;k++)if(f[k]>=0){Cm[k]=1;nC++;}
    if(!nC){diag.noRoom++;continue;}
    const eC=faoPiEdt(Cm,nx,ny,1);
    const P=new Uint8Array(N); // à vider à ce niveau (atteint par la fraise)
    let unr=0;
    for(let k=0;k<N;k++){
      if(M[k])continue;
      if(eC[k]*g<=r+0.5*g)P[k]=1;
      else if(Zin[k]&&dZ[k]>0.5*g)unr++;
    }
    if(li===levels.length-1){diag.unreach=Math.round(unr*g*g*10)/10;}
    // V1.5.13 : BRUT RESTANT (Fred, 04/12) — matière laissée par les opérations précédentes, hors
    // pièce : Rm. Une maille sans matière restante au-dessus du niveau est déjà vidée (rien à
    // usiner, la fraise y passe et y descend comme dans du vidé) ; restE = distance à la matière restante.
    let restE=null;
    if(rest){
      const Rm=new Uint8Array(N);let nR=0;
      for(let j=0;j<ny;j++){const y=G.Y0+(j+0.5)*g;for(let i=0;i<nx;i++){const k=j*nx+i;if(M[k])continue;
        if(rest.raw(G.X0+(i+0.5)*g,y)>z+rest.ign){Rm[k]=1;nR++;}}}
      let nE=0;for(let k=0;k<N;k++)if(P[k]&&!Rm[k]){P[k]=0;nE++;}
      diag.restAir=Math.round(nE*g*g);
      restE=nR?faoPiEdt(Rm,nx,ny,1):null;
    }else if(DEJA){ // V1.39.0 : finition — il ne reste que ce que l'étape d'avant a laissé, sur les parois et / ou sur les fonds
      const eW=isFinite(+DEJA.mur)?+DEJA.mur+g:-1,aF=isFinite(+DEJA.fond)?+DEJA.fond:null;
      for(let k=0;k<N;k++){if(!P[k])continue;
        const mur=eW>0&&(eM[k]-0.5)*g<eW,fd=aF!==null&&H[k]+aF>z+1e-4;
        if(!mur&&!fd)P[k]=0;}
    }
    // la fraise posée en (x, y) touche-t-elle de la matière restante (plus que la tolérance latérale) ?
    const restHit=function(x,y){
      if(!rest)return true;if(!restE)return false; // (finition, o.deja : pas de brut restant — tous les tours sont faits)
      const i=Math.floor((x-G.X0)/g),j=Math.floor((y-G.Y0)/g);
      if(i<0||j<0||i>=nx||j>=ny)return false;
      return (restE[j*nx+i]-0.5)*g<r-rest.lat;
    };
    // --- outils du niveau
    const fAt=function(x,y){ // interpolation bilinéaire du champ
      const u=(x-G.X0)/g-0.5,v=(y-G.Y0)/g-0.5,i=Math.floor(u),j=Math.floor(v);
      if(i<0||j<0||i>=nx-1||j>=ny-1)return -1e9;
      const a=u-i,b=v-j,k=j*nx+i;
      return f[k]*(1-a)*(1-b)+f[k+1]*a*(1-b)+f[k+nx]*(1-a)*b+f[k+nx+1]*a*b;
    };
    // disque : mailles (pas de 2) à moins de r — pour savoir si l'outil est dans l'air vidé
    const dOff=[];{const n=Math.ceil(r/g);for(let j=-n;j<=n;j+=2)for(let i=-n;i<=n;i+=2)if(Math.hypot(i,j)*g<=r-g)dOff.push([i,j]);}
    const airAt=function(x,y){ // tout ce que le disque toucherait est déjà vidé à ce niveau
      const ci=Math.round((x-G.X0)/g-0.5),cj=Math.round((y-G.Y0)/g-0.5);
      for(let q=0;q<dOff.length;q++){const i=ci+dOff[q][0],j=cj+dOff[q][1];
        if(i<0||j<0||i>=nx||j>=ny)continue;const k=j*nx+i;if(P[k]&&cov[k]<lvAir)return false;}
      return true;
    };
    let covStamp=0,lvAir=LV; // lvAir : niveau dont on regarde le vidé (LV − 1 : celui du dessus)
    const plan=new Uint8Array(N); // mailles que les tours des îlots (faits à la fin) enlèveront
    const stamp=function(ax,ay,bx,by,into,sv){ // capsule de rayon r : mailles vidées à ce niveau
      if(!into){into=cov;sv=LV;}
      const dx=bx-ax,dy=by-ay,L=Math.hypot(dx,dy),ux=L>1e-12?dx/L:1,uy=L>1e-12?dy/L:0;
      const j0=Math.max(0,Math.floor((Math.min(ay,by)-r-G.Y0)/g)),j1=Math.min(ny-1,Math.ceil((Math.max(ay,by)+r-G.Y0)/g));
      for(let j=j0;j<=j1;j++){
        const y=G.Y0+(j+0.5)*g;let lo=1/0,hi=-1/0;
        const disc=function(cx,cy){const h=r*r-(y-cy)*(y-cy);if(h<0)return;const s=Math.sqrt(h);if(cx-s<lo)lo=cx-s;if(cx+s>hi)hi=cx+s;};
        disc(ax,ay);disc(bx,by);
        if(L>1e-12){ // bande du segment : |(p−A)×u| ≤ r et 0 ≤ (p−A)·u ≤ L, sur la ligne y
          let x0=-1/0,x1=1/0;
          const slab=function(c0,c1,cx){ // c0 ≤ c1 + cx·x  (contrainte linéaire en x)
            if(Math.abs(cx)<1e-12){if(c0>c1+1e-12){x0=1/0;x1=-1/0;}return;}
            const xb=(c0-c1)/cx;if(cx>0){if(xb>x0)x0=xb;}else{if(xb<x1)x1=xb;}};
          // s(x) = (x−ax)·uy − (y−ay)·ux ∈ [−r, r] ; t(x) = (x−ax)·ux + (y−ay)·uy ∈ [0, L]
          const sy=-(y-ay)*ux,ty=(y-ay)*uy;
          slab(-r,sy-ax*uy,uy);slab(sy-ax*uy,r,-uy); // −r ≤ s ; s ≤ r
          slab(0,ty-ax*ux,ux);slab(ty-ax*ux,L,-ux);  // 0 ≤ t ; t ≤ L
          if(x0<=x1){if(x0<lo)lo=x0;if(x1>hi)hi=x1;}
        }
        if(!(hi>=lo))continue;
        const i0=Math.max(0,Math.ceil((lo-G.X0)/g-0.5)),i1=Math.min(nx-1,Math.floor((hi-G.X0)/g-0.5));
        const o2=j*nx;for(let i=i0;i<=i1;i++)if(into[o2+i]<sv)into[o2+i]=sv;
      }
      if(into===cov)covStamp++;
    };
    const linkOK=function(ax,ay,bx,by){ // liaison à plat : centres admis et outil dans l'air vidé
      const L=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(L/0.5));
      for(let s=0;s<=n;s++){const x=ax+(bx-ax)*s/n,y=ay+(by-ay)*s/n;if(fAt(x,y)<-0.01&&exactF(x,y)<-0.001)return false;if(!airAt(x,y))return false;}
      return exactSeg(ax,ay,bx,by);
    };
    const exactSeg=function(ax,ay,bx,by){ // aucun point du trajet plus près de la pièce que le rayon (section exacte)
      const L=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(L/0.1));
      for(let s=0;s<=n;s++){if(exactF(ax+(bx-ax)*s/n,ay+(by-ay)*s/n)<-0.001)return false;}
      return true;
    };
    const stepOK=function(ax,ay,bx,by){ // pas latéral court (va-et-vient) : centres admis
      const L=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(L/0.2));
      for(let s=0;s<=n;s++){const x=ax+(bx-ax)*s/n,y=ay+(by-ay)*s/n;if(fAt(x,y)<-0.01&&exactF(x,y)<-0.001)return false;}
      return exactSeg(ax,ay,bx,by);
    };
    // marge EXACTE d'un centre d'outil (section du solide, bord de zone) : ≥ 0 = admis
    const exactF=function(x,y){
      const i=Math.floor((x-G.X0)/g),j=Math.floor((y-G.Y0)/g);
      if(i<0||j<0||i>=nx||j>=ny)return -1e9;
      if(M[j*nx+i]&&f[j*nx+i]<0)return -1;
      const m=faoPiNear(I,x,y,R+2);
      const zn=faoPiNear(zoneI,x,y,Math.abs(Rz)+R+2);
      const fz=zn.id<0?(dZ[j*nx+i]-Rz):((faoPointInPoly(x,y,loop)?1:-1)*zn.d-Rz);
      // V1.5.29 : jamais plus permissif que la carte de la matière (toit au-dessus d'un trou, bord
      // sans section exacte) — à trois quarts de maille près, la section exacte décide
      const fm=(eM[j*nx+i]-0.5)*g-R+0.75*g;
      return Math.min(m.d-R,fz,fm);
    };
    // ---- TRAJET À PLAT DANS LE DÉJÀ VIDÉ (V1.3.22, Fred : « une fois que l'on est dedans, pourquoi
    // remonter et re-rentrer en zigzag ? ») : chemin le plus court par la matière déjà enlevée à ce
    // niveau (grille de ~0,2 mm), raccourci en droites vérifiées (linkOK : centres admis, outil dans
    // l'air vidé, marge exacte) ; null s'il n'y en a pas.
    const s2=Math.max(1,Math.round(0.2/g)),nx2=Math.ceil(nx/s2),ny2=Math.ceil(ny/s2),N2=nx2*ny2,g2=g*s2;
    // trajets déjà coupés à ce niveau (tours de canal) : leurs points servent de passage même là où la
    // grille grossière les croit trop serrés (canal à peine plus large que la fraise)
    const repX=new Float64Array(nx2*ny2).fill(NaN),repY=new Float64Array(nx2*ny2),trailP=[];
    const cx2=function(k){const v=repX[k];return v===v?v:G.X0+((k%nx2)*s2+s2/2)*g;},cy2=function(k){return repX[k]===repX[k]?repY[k]:G.Y0+(((k/nx2)|0)*s2+s2/2)*g;};
    const cell2=function(x,y){const i=Math.floor((x-G.X0)/g2),j=Math.floor((y-G.Y0)/g2);return (i<0||j<0||i>=nx2||j>=ny2)?-1:j*nx2+i;};
    let okC2=null,free2=null,freeAt=-1;const vis2=new Int32Array(N2),prv2=new Int32Array(N2),q2=new Int32Array(N2);let visN=0;
    const buildFree=function(){
      if(!okC2){okC2=new Uint8Array(N2);for(let k=0;k<N2;k++)if(fAt(cx2(k),cy2(k))>=0.01)okC2[k]=1;}
      const U=new Uint8Array(N2);
      for(let j=0;j<ny;j++){const o=j*nx,o2=((j/s2)|0)*nx2;for(let i=0;i<nx;i++){const k=o+i;if(P[k]&&cov[k]<lvAir)U[o2+((i/s2)|0)]=1;}}
      const e=faoPiEdt(U,nx2,ny2,1),lim=(r-g)/g2; // un peu optimiste : chaque droite est revérifiée (linkOK)
      free2=new Uint8Array(N2);for(let k=0;k<N2;k++)if(okC2[k]&&e[k]>lim)free2[k]=1;
      trailP.forEach(function(p){const k=cell2(p[0],p[1]);if(k<0||free2[k])return;free2[k]=1;repX[k]=p[0];repY[k]=p[1];});
      freeAt=covStamp*64+lvAir;
    };
    const near2=function(x,y){const k0=cell2(x,y);if(k0<0)return [];const i0=k0%nx2,j0=(k0/nx2)|0,out=[],W=Math.ceil(2/g2);
      for(let dj=-W;dj<=W;dj++)for(let di=-W;di<=W;di++){const i=i0+di,j=j0+dj;if(i<0||j<0||i>=nx2||j>=ny2)continue;const k=j*nx2+i;if(free2[k])out.push(k);}
      return out.sort(function(a,b){return Math.hypot(cx2(a)-x,cy2(a)-y)-Math.hypot(cx2(b)-x,cy2(b)-y);});};
    const travel=function(ax,ay,bx,by){
      if(freeAt!==covStamp*64+lvAir)buildFree();
      const seeds=[];{const c=near2(ax,ay);for(let q=0;q<c.length&&q<40&&seeds.length<2;q++)if(linkOK(ax,ay,cx2(c[q]),cy2(c[q])))seeds.push(c[q]);}
      if(!seeds.length)return null;
      const tg=new Set(near2(bx,by));if(!tg.size)return null;
      const shut=[]; // mailles écartées (grille un peu optimiste) : rendues à la fin
      try{
        for(let essai=0;essai<8;essai++){
          visN++;let h=0,t=0,end=-1;
          seeds.forEach(function(k){if(free2[k]){vis2[k]=visN;prv2[k]=-1;q2[t++]=k;}});
          while(h<t){const k=q2[h++];
            if(tg.has(k)&&linkOK(cx2(k),cy2(k),bx,by)){end=k;break;}
            const i=k%nx2,j=(k/nx2)|0;
            for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ii=i+di,jj=j+dj;
              if(ii<0||jj<0||ii>=nx2||jj>=ny2)continue;const kk=jj*nx2+ii;if(vis2[kk]===visN||!free2[kk])continue;
              vis2[kk]=visN;prv2[kk]=k;q2[t++]=kk;}
          }
          if(end<0)return null;
          const cells=[];for(let k=end;k>=0;k=prv2[k])cells.push(k);cells.reverse();
          const pts=[[ax,ay]].concat(cells.map(function(k){return [cx2(k),cy2(k)];}),[[bx,by]]);
          const out=[];let i=0,bad=-1;
          while(i<pts.length-1){
            let j=pts.length-1;
            while(j>i+1&&!linkOK(pts[i][0],pts[i][1],pts[j][0],pts[j][1]))j=i+1+((j-i-1)>>1);
            if(j===i+1&&!linkOK(pts[i][0],pts[i][1],pts[j][0],pts[j][1])){bad=j<=cells.length?cells[j-1]:cells[cells.length-1];break;}
            out.push(pts[j]);i=j;
          }
          if(bad<0)return out;
          free2[bad]=0;shut.push(bad); // maille fautive : on cherche un autre chemin
        }
        return null;
      }finally{shut.forEach(function(k){free2[k]=1;});}
    };
    // petit saut : au-dessus de la matière de ce niveau (+1 mm), tout droit, si la fraise n'y touche
    // rien (centres admis à ce niveau = admis plus haut, et le dessus est déjà vidé)
    const hopOK=function(ax,ay,bx,by){
      const L=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(L/0.5));
      for(let q=0;q<=n;q++){const x=ax+(bx-ax)*q/n,y=ay+(by-ay)*q/n;if(fAt(x,y)<0&&exactF(x,y)<-0.001)return false;}
      return exactSeg(ax,ay,bx,by);
    };
    // premier point d'une passe droite (depuis A) où la fraise est dans l'air vidé : on y entre et
    // l'on coupe de côté vers A, plutôt qu'une rampe en A
    const airOnLine=function(A,B){
      const L=Math.hypot(B[0]-A[0],B[1]-A[1]),n=Math.max(1,Math.ceil(L/0.5));
      for(let q=1;q<=n;q++){const x=A[0]+(B[0]-A[0])*q/n,y=A[1]+(B[1]-A[1])*q/n;if(airAt(x,y))return [x,y];}
      return null;
    };
    function trimLine(Lr){ // passe droite gardée là où la marge exacte tient (bouts et coupures)
      const A=Lr[0],B=Lr[1],L=Math.hypot(B[0]-A[0],B[1]-A[1]),n=Math.max(1,Math.ceil(L/0.1)),need=dl*0.5-1e-6,out=[];
      let s0=-1;
      for(let k=0;k<=n+1;k++){
        const ok=k<=n&&exactF(A[0]+(B[0]-A[0])*k/n,A[1]+(B[1]-A[1])*k/n)>=need;
        if(ok&&s0<0)s0=k;
        else if(!ok&&s0>=0){const e=k-1;if((e-s0)*L/n>=Math.min(Lmin,1))out.push([[A[0]+(B[0]-A[0])*s0/n,A[1]+(B[1]-A[1])*s0/n],[A[0]+(B[0]-A[0])*e/n,A[1]+(B[1]-A[1])*e/n]]);s0=-1;}
      }
      return out;
    }
    const zFd=(DEJA&&!TOURS&&isFinite(+DEJA.fond))?Math.min(z+ +DEJA.fond+1,ztop):null; // finition du fond : il ne reste que cette épaisseur (rapide jusqu'à 1 mm au-dessus)
    const zMat=zFd!==null?zFd:Math.min(Math.max(lvPrev,z),ztop); // dessus de la matière là où l'on entre
    const zMatFirst=zFd!==null?zFd:(li===0?Math.max(brutTop,ztop):zMat);
    // --- hélice d'entrée centrée en (hx,hy) : rayon admis (≤ 0,4 Ø, ≥ 0,15 Ø) ou null ; descente depuis le point
    // (hx+rh, hy) à la hauteur courante, pas = Descente par tour, un tour à plat au fond
    const helixFit=function(hx,hy){
      const v=exactF(hx,hy),rh=Math.min(0.4*D,v-0.05);if(!(rh>=0.15*D))return null;
      for(let a=0;a<32;a++){const t=a*Math.PI/16;if(exactF(hx+rh*Math.cos(t),hy+rh*Math.sin(t))<0)return null;}
      return rh;
    };
    const helixDown=function(hx,hy,rh,z0){
      const depth=Math.max(0,z0-z),turns=Math.max(1,Math.ceil(depth/C.tour-1e-9)),per=24;
      let px=hx+rh,py=hy;
      for(let i=1;i<=turns*per+per;i++){const a=i/per*Math.PI*2,x=hx+rh*Math.cos(a),y=hy+rh*Math.sin(a);
        const zz=i<=turns*per?z0-depth*i/(turns*per):z;push({r:0,ent:1,x:x,y:y,z:zz});stamp(px,py,x,y);px=x;py=y;}
      addCenter(hx,hy);diag.helix++;
    };
    const helixNear=function(x,y){
      const h0=helixFit(x,y);if(h0)return [x,y,h0];
      for(let d=0.5;d<=D+C.ae+0.01;d+=0.5)for(let a=0;a<16;a++){const t=a*Math.PI/8,cx=x+d*Math.cos(t),cy=y+d*Math.sin(t);
        const rh=helixFit(cx,cy);if(rh&&stepOK(cx,cy,x,y))return [cx,cy,rh];}
      return null;
    };
    // --- entrée tangente (V1.3.26, Fred : « l'entrée en arc de cercle depuis une zone usinée … on part de 0,5 mm pour
    // arriver à 0 ») : quart de cercle qui arrive tangent au départ du trajet, commencé dans le vidé, côté vidé ;
    // le plus petit rayon (0,5 mm, puis par 0,5) dont le départ est dans le vidé. -> points (départ … pts[0]) ou null
    const leadIn=function(pts){
      if(!pts||pts.length<2)return null;
      const s0=pts[0];let k=1;while(k<pts.length&&Math.hypot(pts[k][0]-s0[0],pts[k][1]-s0[1])<1e-4)k++;if(k>=pts.length)return null;
      let tx=pts[k][0]-s0[0],ty=pts[k][1]-s0[1];{const L=Math.hypot(tx,ty);tx/=L;ty/=L;}
      const sg=C.sens==='opp'?-1:1,nx_=-ty*sg,ny_=tx*sg;
      for(let rho=0.5;rho<=D+C.ae+0.01;rho+=0.5){
        const q0=[s0[0]+rho*(nx_-tx),s0[1]+rho*(ny_-ty)];if(!airAt(q0[0],q0[1]))continue;
        const arc=[];let ok=true;
        for(let i=0;i<=8&&ok;i++){const th=Math.PI/2*(1-i/8),q=[s0[0]+rho*nx_*(1-Math.cos(th))-rho*tx*Math.sin(th),s0[1]+rho*ny_*(1-Math.cos(th))-rho*ty*Math.sin(th)];
          if(arc.length&&!stepOK(arc[arc.length-1][0],arc[arc.length-1][1],q[0],q[1]))ok=false;arc.push(q);}
        if(ok){arc[arc.length-1]=[s0[0],s0[1]];return arc;}
      }
      return null;
    };
    // quart d'hélice (Fred : « 0,5 en Z ») : du départ de l'entrée tangente, 0,5 mm au-dessus du fond, jusqu'au trajet
    const quartHelice=function(ld){
      const n=ld.length-1;push({r:0,ent:1,x:ld[0][0],y:ld[0][1],z:z+0.5});
      for(let i=1;i<=n;i++)push({r:0,ent:1,x:ld[i][0],y:ld[i][1],z:z+0.5*(1-i/n)});
    };
    // --- entrer sur un trajet (pts[0]) puis le couper
    const cut=function(pts,closed,kind){
      if(!pts||pts.length<1)return;
      const s=pts[0];
      const down=cur&&Math.abs(cur.z-z)<1e-4&&!cur.r;
      if(down&&(Math.hypot(cur.x-s[0],cur.y-s[1])<1e-6||
        ((kind==='step')?stepOK(cur.x,cur.y,s[0],s[1]):linkOK(cur.x,cur.y,s[0],s[1])))){
        push({r:0,x:s[0],y:s[1],z:z});
      }else{
        const zm=li===0?zMatFirst:zMat;
        let via=(down&&airAt(s[0],s[1]))?travel(cur.x,cur.y,s[0],s[1]):null,lead=null;
        if(!via&&down&&!airAt(s[0],s[1])){
          // départ dans le plein : rejoindre un point vidé tout proche (au plus le pas latéral) et
          // entrer de côté, comme un pas latéral, plutôt qu'une rampe
          const ld=leadIn(pts);
          if(ld){const p=ld[0];const w=(Math.hypot(cur.x-p[0],cur.y-p[1])<1e-6||linkOK(cur.x,cur.y,p[0],p[1]))?[[p[0],p[1]]]:travel(cur.x,cur.y,p[0],p[1]);
            if(w){via=w;lead=ld;diag.side++;}}
          const cand=[];
          if(!via)for(let d=0.5;d<=C.ae+0.51;d+=0.5)for(let a=0;a<16;a++){const t=a*Math.PI/8;cand.push([s[0]+d*Math.cos(t),s[1]+d*Math.sin(t),d]);}
          for(let q=0;q<cand.length&&!via;q++){const p=cand[q];
            if(!airAt(p[0],p[1])||!stepOK(p[0],p[1],s[0],s[1]))continue;
            const w=(Math.hypot(cur.x-p[0],cur.y-p[1])<1e-6||linkOK(cur.x,cur.y,p[0],p[1]))?[[p[0],p[1]]]:travel(cur.x,cur.y,p[0],p[1]);
            if(w){via=w.concat([[s[0],s[1]]]);diag.side++;}
          }
        }
        if(via){via.forEach(function(q){push({r:0,x:q[0],y:q[1],z:z});});diag.stay++;if(lead)quartHelice(lead);}
        else{
        const zHop=Math.min(secu,zm+1);
        // entrée dans le plein : hélice au départ, sinon tout près (V1.3.26, Fred : « pourquoi il me reste 1 zigzag
        // dans un rayon ? ») puis coupe de côté jusqu'au départ ; rampe seulement si aucune hélice n'entre
        // V1.3.26 (Fred : « ou tout simplement l'entrée depuis une zone usinée ») : d'abord descendre dans le vidé
        // tout à côté et entrer de côté ; sinon hélice ; sinon rampe
        const ldA=airAt(s[0],s[1])?null:leadIn(pts);
        let pa=ldA?ldA[0]:null;
        if(!airAt(s[0],s[1])&&!pa)for(let d=0.5;d<=D+C.ae+0.01&&!pa;d+=0.5)for(let a=0;a<16&&!pa;a++){const t=a*Math.PI/8,x=s[0]+d*Math.cos(t),y=s[1]+d*Math.sin(t);
          if(airAt(x,y)&&stepOK(x,y,s[0],s[1]))pa=[x,y];}
        // V1.5.31 : départ dans le plein joignable en droite depuis une entrée extérieure → par l'extérieur
        if(!airAt(s[0],s[1])&&!pa){const c=horsPick(s[0],s[1]);
          if(c&&Math.hypot(c.T[0]-s[0],c.T[1]-s[1])<=Math.max(4*D,5)&&hopOK(c.T[0],c.T[1],s[0],s[1])){
            horsDown(c);push({r:0,x:s[0],y:s[1],z:z});stamp(c.T[0],c.T[1],s[0],s[1]);
            for(let k=1;k<pts.length;k++){push({r:0,x:pts[k][0],y:pts[k][1],z:z});stamp(pts[k-1][0],pts[k-1][1],pts[k][0],pts[k][1]);}
            if(closed&&pts.length>2){push({r:0,x:s[0],y:s[1],z:z});stamp(pts[pts.length-1][0],pts[pts.length-1][1],s[0],s[1]);}
            return;}}
        const hx=(airAt(s[0],s[1])||pa)?null:helixNear(s[0],s[1]);
        const T=pa?pa:hx?[hx[0]+hx[2],hx[1]]:s;
        if(cur&&cur.z<=zHop+1e-6&&hopOK(cur.x,cur.y,T[0],T[1])){
          if(cur.z<zHop-1e-9)push({r:1,x:cur.x,y:cur.y,z:zHop});
          push({r:1,x:T[0],y:T[1],z:zHop});diag.hops++;
        }else{
        if(cur&&cur.z<secu-1e-9){push({r:1,x:cur.x,y:cur.y,z:secu});diag.lifts++;}
        push({r:1,x:T[0],y:T[1],z:secu});
        }
        if(airAt(s[0],s[1])){ // dans l'air déjà vidé à ce niveau : descente droite
          push({r:1,x:s[0],y:s[1],z:Math.min(secu,zm+1)});
          push({r:0,ent:1,x:s[0],y:s[1],z:z});diag.airIn++;
        }else if(pa){ // descente droite dans le vidé voisin, puis coupe de côté jusqu'au départ
          push({r:1,x:pa[0],y:pa[1],z:Math.min(secu,zm+1)});
          if(ldA){push({r:0,ent:1,x:pa[0],y:pa[1],z:z+0.5});diag.airIn++;diag.side++;quartHelice(ldA);}
          else{push({r:0,ent:1,x:pa[0],y:pa[1],z:z});diag.airIn++;diag.side++;push({r:0,x:s[0],y:s[1],z:z});}
        }else if(hx){ // V1.3.24 : hélice plutôt que rampe dès qu'elle tient ; V1.3.26 : à côté, puis entrée de côté
          const rh=hx[2];
          push({r:1,x:hx[0]+rh,y:hx[1],z:Math.min(secu,zm+1)});
          push({r:0,ent:1,x:hx[0]+rh,y:hx[1],z:zm});
          helixDown(hx[0],hx[1],rh,zm);
          push({r:0,x:hx[0],y:hx[1],z:z});
          if(Math.hypot(hx[0]-s[0],hx[1]-s[1])>1e-6)push({r:0,x:s[0],y:s[1],z:z});
        }else{
          push({r:1,x:s[0],y:s[1],z:Math.min(secu,zm+1)});
          push({r:0,ent:1,x:s[0],y:s[1],z:zm});
          let path=pts;
          if(closed)path=pts.concat(pts).slice(0,pts.length*2);
          if(path.length<2)path=[s,[s[0]+0.01,s[1]]];
          const Lp=faoPiLen(path,false);
          const zz=(zm-z>1e-6)?faoZigzag(path,zm,z,C.tour,Math.min(Lp,Math.max(2*D,10)),rnd):null;
          if(zz){zz.forEach(function(m){push(m);});diag.ramps++;
            // la rampe a vidé ce qu'elle a parcouru (au niveau final, au plus)
          }else push({r:0,ent:1,x:s[0],y:s[1],z:z});
        }
        }
      }
      for(let k=1;k<pts.length;k++){push({r:0,x:pts[k][0],y:pts[k][1],z:z});stamp(pts[k-1][0],pts[k-1][1],pts[k][0],pts[k][1]);}
      if(pts.length===1)stamp(s[0],s[1],s[0],s[1]);
      if(closed&&pts.length>2){ // fermeture + recouvrement (pas de trace au point de départ)
        push({r:0,x:s[0],y:s[1],z:z});stamp(pts[pts.length-1][0],pts[pts.length-1][1],s[0],s[1]);
        let left=Math.min(1,0.1*D),k=1,ax=s[0],ay=s[1];
        while(left>1e-6&&k<pts.length){const bx=pts[k][0],by=pts[k][1],l=Math.hypot(bx-ax,by-ay);
          if(l<=left){push({r:0,x:bx,y:by,z:z});left-=l;ax=bx;ay=by;k++;}
          else{const u=left/l;push({r:0,x:ax+(bx-ax)*u,y:ay+(by-ay)*u,z:z});left=0;}}
      }
    };
    // ================= 0. ENTRÉE PAR L'EXTÉRIEUR (V1.5.31) =================
    // Fred, 04/12, MERLIN-45-001 : « ne pas rentrer en spirale … quand on peut rentrer par l'extérieur ! C'est
    // une demande récurrente maintenant ». Au bord de la zone, là où dehors il n'y a ni pièce ni brut (brut
    // restant, sinon boîte du brut) jusqu'au niveau : la fraise y descend dans l'air, posée hors de la zone,
    // puis entre de côté. La spirale ne sert plus que si aucune entrée extérieure n'existe.
    const libreHors=function(x,y){ // rien au-dessus du niveau en (x, y) : ni pièce, ni brut
      const i=Math.floor((x-G.X0)/g),j=Math.floor((y-G.Y0)/g);
      if(i<0||j<0||i>=nx||j>=ny)return false;
      const k=j*nx+i;if(M[k]||H[k]>z+1e-4)return false;
      if(rest)return !(rest.raw(x,y)>z+rest.ign);
      const sb=o.stockBox;if(sb)return x<+sb.x0+g||x>+sb.x1-g||y<+sb.y0+g||y>+sb.y1-g; // maille sur le bord : dehors
      return false;
    };
    const dHors=[];{const n=Math.ceil((r+0.1)/g);for(let j=-n;j<=n;j++)for(let i=-n;i<=n;i++)if(Math.hypot(i,j)*g<=r+0.1)dHors.push([i*g,j*g]);}
    const matOK=function(x,y){ // la fraise en (x, y) ne touche pas la pièce (zone non comptée)
      const i=Math.floor((x-G.X0)/g),j=Math.floor((y-G.Y0)/g);
      if(i<0||j<0||i>=nx||j>=ny||M[j*nx+i])return false;
      if((eM[j*nx+i]-0.5)*g-R+0.75*g<-1e-3)return false;
      return faoPiNear(I,x,y,R+2).d-R>=-1e-3;
    };
    // fraise en (x, y) : ce qu'elle touche hors de la zone est libre (elle ne coupe rien hors zone)
    const horsOK=function(x,y){for(let q=0;q<dHors.length;q++){const px=x+dHors[q][0],py=y+dHors[q][1];
      const i=Math.floor((px-G.X0)/g),j=Math.floor((py-G.Y0)/g);if(i<0||j<0||i>=nx||j>=ny)return false;
      if(!Zin[j*nx+i]&&!libreHors(px,py))return false;}return true;};
    const horsCand=[];
    (function(){
      const L=loop.length,pas=Math.max(2*g,0.25);
      for(let e=0;e<L;e++){const a=loop[e],b=loop[(e+1)%L],ex=b[0]-a[0],ey=b[1]-a[1],le=Math.hypot(ex,ey);if(le<1e-9)continue;
        let nxo=ey/le,nyo=-ex/le; // normale ; tournée vers l'extérieur de la zone
        const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;if(faoPointInPoly(mx+nxo*1e-3,my+nyo*1e-3,loop)){nxo=-nxo;nyo=-nyo;}
        const n=Math.max(1,Math.floor(le/pas));
        for(let q=0;q<n;q++){const u=(q+0.5)/n,bx=a[0]+ex*u,by=a[1]+ey*u;
          const Q=[bx+nxo*(R+0.2),by+nyo*(R+0.2)];
          let ok=true;for(let t=0;t<dHors.length&&ok;t++)if(!libreHors(Q[0]+dHors[t][0],Q[1]+dHors[t][1]))ok=false;
          if(!ok)continue;
          // vers l'intérieur jusqu'au premier centre admis (au plus 2 Ø + la surépaisseur de zone)
          let T=null;const lim=R+0.2+Math.max(0,Rz)+2*D,st=Math.max(g,0.05);
          for(let d=st;d<=lim;d+=st){const x=Q[0]-nxo*d,y=Q[1]-nyo*d;
            if(!matOK(x,y)||!horsOK(x,y)){T=null;break;}
            if(fAt(x,y)>=0&&exactF(x,y)>=-1e-3){T=[x,y];break;}}
          if(T)horsCand.push({Q:Q,T:T});
        }}
    })();
    diag.horsCand=(diag.horsCand||0)+horsCand.length;
    const horsPick=function(x,y){let best=null,bd=1/0;
      horsCand.forEach(function(c){const d=Math.hypot(c.T[0]-x,c.T[1]-y);if(d<bd){bd=d;best=c;}});return best;};
    // descente par l'extérieur : rejoindre Q (au plan de sécurité, ou à plat par le vidé du niveau d'avant),
    // descendre dans l'air, entrer de côté jusqu'à T
    const horsDown=function(c){
      const zm=li===0?zMatFirst:zMat;
      let fait=false;
      if(cur&&!cur.r&&horsPrev&&Math.hypot(horsPrev.Q[0]-c.Q[0],horsPrev.Q[1]-c.Q[1])<1e-6){
        // même entrée qu'au niveau d'avant : par son vidé jusqu'à T, puis dehors jusqu'à Q
        lvAir=LV-1;
        const via=(Math.hypot(cur.x-c.T[0],cur.y-c.T[1])<1e-6||linkOK(cur.x,cur.y,c.T[0],c.T[1]))?[[c.T[0],c.T[1]]]:travel(cur.x,cur.y,c.T[0],c.T[1]);
        lvAir=LV;
        if(via){const zc=cur.z;via.forEach(function(q){push({r:0,x:q[0],y:q[1],z:zc});});push({r:0,x:c.Q[0],y:c.Q[1],z:zc});diag.stay++;fait=true;}
      }
      if(!fait){
        if(cur&&cur.z<secu-1e-9){push({r:1,x:cur.x,y:cur.y,z:secu});diag.lifts++;}
        push({r:1,x:c.Q[0],y:c.Q[1],z:secu});
        push({r:1,x:c.Q[0],y:c.Q[1],z:Math.min(secu,Math.max(z,zm)+1)});
      }
      push({r:0,ent:1,x:c.Q[0],y:c.Q[1],z:z});
      push({r:0,x:c.T[0],y:c.T[1],z:z});stamp(c.Q[0],c.Q[1],c.T[0],c.T[1]);
      addCenter(c.T[0],c.T[1]);diag.hors++;horsPrev=c;
    };
    // ================= 0. ENTRÉE EN HÉLICE AU CENTRE =================
    // V1.3.23 (Fred : « il faut privilégier l'hélice à la rampe et surtout à la rampe zigzag … une hélice au centre
    // et tous les usinages partent de là ») : la place libre la plus proche du centre de la zone ; rampe seulement
    // si aucune hélice n'entre nulle part
    if(!TOURS)(function helixIn(){
      {const c=horsPick(zcx,zcy);if(c){horsDown(c);return;}}
      const rW=0.4*D,rMin=0.15*D,c0=[],c1=[];
      for(let k=0;k<N;k++){const v=f[k];if(!(v>=rMin+0.05))continue;
        const x=G.X0+(k%nx+0.5)*g,y=G.Y0+(Math.floor(k/nx)+0.5)*g,d=Math.hypot(x-zcx,y-zcy);
        (v>=rW+0.05?c0:c1).push([d,x,y,v]);}
      const pick=function(L){L.sort(function(a,b){return a[0]-b[0];});
        for(let q=0;q<L.length&&q<300;q++){const c=L[q],rh=Math.min(rW,c[3]-0.05);let ok=exactF(c[1],c[2])>=rh-1e-3;
          for(let a=0;a<32&&ok;a++){const t=a*Math.PI/16;if(exactF(c[1]+rh*Math.cos(t),c[2]+rh*Math.sin(t))<0)ok=false;}
          if(ok)return [c[1],c[2],rh];}
        return null;};
      const h=pick(c0)||pick(c1);if(!h)return;
      const hx=h[0],hy=h[1],rh=h[2],sx=hx+rh,sy=hy;
      const zm=li===0?zMatFirst:zMat;
      if(!cur){push({r:1,x:sx,y:sy,z:secu});push({r:1,x:sx,y:sy,z:Math.min(secu,zm+1)});}
      else{ // depuis le fond du niveau précédent : par le vidé de ce niveau-là
        lvAir=LV-1;
        let via=(Math.hypot(cur.x-sx,cur.y-sy)<1e-6||linkOK(cur.x,cur.y,sx,sy))?[[sx,sy]]:travel(cur.x,cur.y,sx,sy);
        lvAir=LV;
        if(via){const zc=cur.z;via.forEach(function(q){push({r:0,x:q[0],y:q[1],z:zc});});diag.stay++;}
        else{const zHop=Math.min(secu,zm+1);
          if(cur.z<=zHop+1e-6&&hopOK(cur.x,cur.y,sx,sy)){push({r:1,x:cur.x,y:cur.y,z:zHop});push({r:1,x:sx,y:sy,z:zHop});diag.hops++;}
          else{push({r:1,x:cur.x,y:cur.y,z:secu});diag.lifts++;push({r:1,x:sx,y:sy,z:secu});push({r:1,x:sx,y:sy,z:zHop});}}
      }
      const z0=Math.min(cur.z,zm);
      if(cur.z>z0+1e-9)push({r:1,x:sx,y:sy,z:z0});
      helixDown(hx,hy,rh,z0);
    })();
    // ================= 1. PASSES DROITES =================
    const dl=C.fin;
    // V1.3.23 (Fred : « si au bout d'une ligne droite il y a un rayon, tu finis le tour complet ») : au bout d'une
    // passe, la fraise suit le milieu du canal (crête exacte, à égale distance des deux parois) tant qu'il est
    // étroit, plein et sans virage brusque. Case « Finir les virages » (op.piVirages), non cochée par défaut :
    // sur la Cavité 4S-25 les deux tours de paroi vident déjà les virages (canaux de moins de 2 Ø), le
    // virage fait en plus coûte 1,2 min (17,6 contre 16,4)
    const ridge=function(x,y,nx_,ny_,t0){ // maximum exact de la marge le long de la normale, autour de t0
      let a=t0-0.25,b=t0+0.25;
      for(let it=0;it<18;it++){const m1=a+(b-a)/3,m2=b-(b-a)/3;
        if(exactF(x+nx_*m1,y+ny_*m1)<exactF(x+nx_*m2,y+ny_*m2))a=m1;else b=m2;}
      const t=(a+b)/2;return [x+nx_*t,y+ny_*t];
    };
    const walk=function(ux,uy){
      if(!cur||!C.virages)return;
      let x=cur.x,y=cur.y;const pts=[[x,y]];
      for(let it=0;it<20000;it++){
        const px=x+ux*0.5,py=y+uy*0.5,nx_=-uy,ny_=ux;
        let best=-1e9,bt=0;
        for(let t=-1.5;t<=1.5001;t+=0.1){const v=fAt(px+nx_*t,py+ny_*t);if(v>best){best=v;bt=t;}}
        if(best<dl||best>C.ae*0.5+0.6||Math.abs(bt)>1.39)break; // bout du canal, zone large, pas de crête
        const q=ridge(px,py,nx_,ny_,bt);
        if(exactF(q[0],q[1])<dl*0.5-1e-6||airAt(q[0],q[1]))break; // trop près ou déjà vidé
        const L=Math.hypot(q[0]-x,q[1]-y);if(L<1e-6)break;
        const vx=(q[0]-x)/L,vy=(q[1]-y)/L;if(vx*ux+vy*uy<0.8)break; // virage brusque : carrefour
        if(!exactSeg(x,y,q[0],q[1]))break;
        ux=vx;uy=vy;x=q[0];y=q[1];pts.push([x,y]);
      }
      if(pts.length<3)return;
      const Q=faoPiDP(pts,0.002,false);
      for(let k=1;k<Q.length;k++){push({r:0,x:Q[k][0],y:Q[k][1],z:z});stamp(Q[k-1][0],Q[k-1][1],Q[k][0],Q[k][1]);
        const L=Math.hypot(Q[k][0]-Q[k-1][0],Q[k][1]-Q[k-1][1]),n=Math.max(1,Math.ceil(L/(g2*0.5)));
        for(let q=0;q<=n;q++)trailP.push([Q[k-1][0]+(Q[k][0]-Q[k-1][0])*q/n,Q[k-1][1]+(Q[k][1]-Q[k-1][1])*q/n]);}
      diag.turns++;
    };
    const allAir=function(A,B){const L=Math.hypot(B[0]-A[0],B[1]-A[1]),n=Math.max(1,Math.ceil(L/1));
      for(let k=0;k<=n;k++)if(!airAt(A[0]+(B[0]-A[0])*k/n,A[1]+(B[1]-A[1])*k/n))return false;return true;};
    const C1=new Uint8Array(N);
    for(let k=0;k<N;k++)if(f[k]>=dl)C1[k]=1;
    const Lmin=Math.max(2.5*D,8);
    const strips=[];
    const dirs=C.dir==='auto'?['X','Y']:[C.dir];
    dirs.forEach(function(dir){
      const nL=dir==='X'?ny:nx,nA=dir==='X'?nx:ny;
      const at=dir==='X'?function(l,a){return C1[l*nx+a];}:function(l,a){return C1[a*nx+l];};
      let open=[];
      for(let l=0;l<nL;l++){
        const runs=[];let a=-1;
        for(let q=0;q<=nA;q++){
          const v=q<nA&&at(l,q);
          if(v&&a<0)a=q;else if(!v&&a>=0){if((q-1-a)*g>=Lmin)runs.push([a,q-1]);a=-1;}
        }
        const nxt=[],used=new Set();
        runs.forEach(function(ru){
          let best=null,bo=0;
          open.forEach(function(S,si){
            if(used.has(si))return;const pr=S.runs[S.runs.length-1];
            const ov=Math.min(pr[1],ru[1])-Math.max(pr[0],ru[0]);
            if(ov>=0.8*Math.max(pr[1]-pr[0],ru[1]-ru[0])&&ov>bo){bo=ov;best=si;}
          });
          if(best!==null){used.add(best);const S=open[best];S.runs.push(ru);S.l1=l;nxt.push(S);}
          else{const S={dir:dir,l0:l,l1:l,runs:[ru]};strips.push(S);nxt.push(S);}
        });
        open=nxt;
      }
    });
    // lignes de chaque bande ; tri : les bandes aux lignes les plus longues d'abord
    strips.forEach(function(S){
      const h=(S.l1-S.l0)*g,n=h<=g*1.5?1:Math.ceil(h/C.ae-1e-9)+1;
      S.lines=[];
      for(let q=0;q<n;q++){
        const l=n===1?Math.round((S.l0+S.l1)/2):Math.round(S.l0+(S.l1-S.l0)*q/(n-1));
        const ru=S.runs[Math.max(0,Math.min(S.runs.length-1,l-S.l0))];
        const c=(l+0.5)*g,a=(ru[0]+0.5)*g,b=(ru[1]+0.5)*g;
        const Lr=S.dir==='X'?[[G.X0+a,G.Y0+c],[G.X0+b,G.Y0+c]]:[[G.X0+c,G.Y0+a],[G.X0+c,G.Y0+b]];
        trimLine(Lr).forEach(function(P){S.lines.push(P);});
      }
      if(!S.lines.length){S.len=0;return;}
      S.len=S.lines.reduce(function(s,L){return s+Math.hypot(L[1][0]-L[0][0],L[1][1]-L[0][1]);},0)/S.lines.length;
    });
    for(let q=strips.length-1;q>=0;q--)if(!strips[q].lines.length)strips.splice(q,1);
    if(C.mode==='parois'||TOURS)strips.length=0; // V1.3.24 : vidage en suivant les parois (plus bas) ; V1.39.0 : tours seuls
    strips.sort(function(a,b){return b.len-a.len;});
    // choix : une bande n'est gardée que si elle enlève surtout de la matière neuve
    {const sel=new Uint8Array(N);
      const swept=function(S,write){
        let tot=0,neu=0;const seen=write?null:new Set();
        S.lines.forEach(function(L){
          const ax=L[0][0],ay=L[0][1],bx=L[1][0],by=L[1][1];
          const i0=Math.max(0,Math.floor((Math.min(ax,bx)-r-G.X0)/g)),i1=Math.min(nx-1,Math.ceil((Math.max(ax,bx)+r-G.X0)/g));
          const j0=Math.max(0,Math.floor((Math.min(ay,by)-r-G.Y0)/g)),j1=Math.min(ny-1,Math.ceil((Math.max(ay,by)+r-G.Y0)/g));
          const dx=bx-ax,dy=by-ay,l2=dx*dx+dy*dy;
          for(let j=j0;j<=j1;j+=2)for(let i=i0;i<=i1;i+=2){
            const x=G.X0+(i+0.5)*g,y=G.Y0+(j+0.5)*g;let u=l2>0?((x-ax)*dx+(y-ay)*dy)/l2:0;u=Math.max(0,Math.min(1,u));
            if(Math.hypot(x-ax-dx*u,y-ay-dy*u)>r)continue;const k=j*nx+i;if(!P[k])continue;
            if(write){sel[k]=1;continue;}
            if(seen.has(k))continue;seen.add(k);tot++;if(!sel[k])neu++;
          }
        });
        return [tot,neu];
      };
      const keep=[];
      strips.forEach(function(S){const tn=swept(S,false);
        if(tn[0]>0&&tn[1]>=0.4*tn[0]&&tn[1]*4*g*g>=D*D*0.5){keep.push(S);swept(S,true);}});
      strips.length=0;keep.forEach(function(S){strips.push(S);});
    }
    diag.strips+=strips.length;
    // ordre : la plus proche (bout le plus proche, ligne de bord la plus proche)
    {const todo=strips.slice();let px=cur?cur.x:G.X0,py=cur?cur.y:G.Y0;
      while(todo.length){
        let bi=0,bv=1/0,bo=null;
        todo.forEach(function(S){S.air=S.lines.some(function(L){return airAt(L[0][0],L[0][1])||airAt(L[1][0],L[1][1])||!!airOnLine(L[0],L[1]);});});
        todo.forEach(function(S,si){
          const n=S.lines.length;
          [[0,0],[0,1],[n-1,0],[n-1,1]].forEach(function(c){
            const L=S.lines[c[0]],p=L[c[1]];let v=Math.hypot(p[0]-px,p[1]-py)+(airAt(p[0],p[1])?0:30)+(S.air?0:1e5);
            if(v<bv){bv=v;bi=si;bo=c;}
          });
        });
        const S=todo.splice(bi,1)[0];
        let lines=S.lines.slice();if(bo[0]!==0)lines.reverse();
        let rev=bo[1]===1;
        lines.forEach(function(L,q){
          let A=L[0],B=L[1];if(rev){A=L[1];B=L[0];}
          if(C.zig)rev=!rev;
          if(allAir(A,B)){diag.skip++;return;}
          const kind=q>0&&C.zig?'step':'line';
          const down=cur&&Math.abs(cur.z-z)<1e-4&&!cur.r;
          const direct=down&&(kind==='step'?stepOK(cur.x,cur.y,A[0],A[1]):linkOK(cur.x,cur.y,A[0],A[1]));
          let qa=(!direct&&!airAt(A[0],A[1]))?airOnLine(A,B):null;
          if(!direct&&!qa&&down){ // passe décalée (coin d'îlot) : pas latéral là où elle est juste à côté
            const Ll=Math.hypot(B[0]-A[0],B[1]-A[1]),n=Math.max(1,Math.ceil(Ll/0.5)),lim=C.ae*1.25+0.5;
            for(let k=1;k<=n&&!qa;k++){const x=A[0]+(B[0]-A[0])*k/n,y=A[1]+(B[1]-A[1])*k/n;
              if(Math.hypot(x-cur.x,y-cur.y)<=lim&&stepOK(cur.x,cur.y,x,y))qa=[x,y];}
          }
          if(qa){ // entrée dans le vidé, coupe de côté vers A, puis le reste de la passe
            cut([qa,A],false,'line');diag.side++;
            if(Math.hypot(B[0]-qa[0],B[1]-qa[1])>1e-3)cut([qa,B],false,'line');
          }else cut([A,B],false,kind);
          diag.lines++;
          {const L2=Math.hypot(B[0]-A[0],B[1]-A[1]);if(L2>1e-6&&Math.hypot(cur.x-B[0],cur.y-B[1])<1e-3)walk((B[0]-A[0])/L2,(B[1]-A[1])/L2);}
        });
        px=cur.x;py=cur.y;
      }
    }
    yield moves;
    // ================= 2. TOUR DES ÎLOTS ET DES PAROIS =================
    const refine=function(L){ // points recalés à la distance exacte de la section ; coins rentrants
      const out=[];let prevId=-2;
      const rho=function(t){return R+t;};
      // V1.5.29 : distance à la matière vue d'en haut (carte) — un bord de la section plus loin que la
      // matière de la carte n'est pas le bon (paroi au-dessus de la cote, absente de la section) : pas de recalage
      const gridD=function(x,y){const i=Math.floor((x-G.X0)/g),j=Math.floor((y-G.Y0)/g);
        if(i<0||j<0||i>=nx||j>=ny)return 1e9;const k=j*nx+i;return M[k]?-g:(eM[k]-0.5)*g;};
      const one=function(p,t){
        let x=p[0],y=p[1],id=-1,e=0;
        for(let it=0;it<3;it++){
          let m=faoPiNear(I,x,y,rho(t)+2*g+1);
          if(m.id>=0&&m.d>gridD(x,y)+1.5*g)m={d:1e9,qx:0,qy:0,id:-1,e:0};
          const zn=faoPiNear(zoneI,x,y,Math.abs(Rz)+rho(t)+2*g+1);
          const fm=m.d-rho(t),fz=(dZ.length?(function(){ // zone : distance signée au bord
            const s=faoPointInPoly(x,y,loop)?1:-1;return s*zn.d-(Rz+t);})():1e9);
          if(m.id<0&&zn.id<0)break;
          const gm=gridD(x,y)-rho(t); // marge à la matière de la carte
          if(fm<=fz&&m.id>=0){
            const L2=Math.hypot(x-m.qx,y-m.qy);if(L2<1e-9)break;
            x=m.qx+(x-m.qx)/L2*rho(t);y=m.qy+(y-m.qy)/L2*rho(t);id=m.id;e=m.e;
            if(m.e)addCenter(m.qx,m.qy);
            if(Math.abs(fm)<1e-7)break;
          }else if(zn.id>=0&&fz<=gm+1.5*g){ // V1.5.29 : bord de zone seulement s'il est la limite la plus proche
            const L2=Math.hypot(x-zn.qx,y-zn.qy);if(L2<1e-9)break;
            const s=faoPointInPoly(x,y,loop)?1:-1,want=Rz+t;
            // point à « want » du bord, du bon côté
            const ux=(x-zn.qx)/L2*s,uy=(y-zn.qy)/L2*s;
            x=zn.qx+ux*want;y=zn.qy+uy*want;id=10000000+zn.id;e=zn.e;
            if(Math.abs(fz)<1e-7)break;
          }else break;
        }
        return [x,y,id,e];
      };
      return function(t){
        for(let k=0;k<L.length;k++){
          const q=one(L[k],t);
          if(out.length&&q[2]!==prevId&&prevId>=0&&q[2]>=0&&q[2]<10000000&&prevId<10000000){
            // coin : point à rho des deux primitives (Newton 2 × 2), s'il tombe entre les deux
            const a=out[out.length-1];let x=(a[0]+q[0])/2,y=(a[1]+q[1])/2,ok=false;
            const pA=I.P[prevId],pB=I.P[q[2]];
            for(let it=0;it<12;it++){
              const nA=faoPiPrimNear(pA,x,y),nB=faoPiPrimNear(pB,x,y);
              const ga=[(x-nA[1])/(nA[0]||1),(y-nA[2])/(nA[0]||1)],gb=[(x-nB[1])/(nB[0]||1),(y-nB[2])/(nB[0]||1)];
              const fa=nA[0]-rho(t),fb=nB[0]-rho(t),det=ga[0]*gb[1]-ga[1]*gb[0];
              if(Math.abs(det)<1e-6)break;
              const dx=(fa*gb[1]-fb*ga[1])/det,dy=(ga[0]*fb-gb[0]*fa)/det;
              x-=dx;y-=dy;if(Math.hypot(dx,dy)<1e-9){ok=true;break;}
            }
            if(ok){const dd=Math.hypot(x-a[0],y-a[1])+Math.hypot(x-q[0],y-q[1]),ab=Math.hypot(q[0]-a[0],q[1]-a[1]);
              const m=faoPiNear(I,x,y,rho(t)+1);
              if(dd<=ab*1.6+0.5*g&&dd>ab+1e-7&&m.d>=rho(t)-1e-5&&gridD(x,y)>=rho(t)-0.75*g)out.push([x,y,-1,0]);}
          }
          out.push(q);prevId=q[2];
        }
        return out;
      };
    };
    const contour=function(t){
      const loops=faoPiIso(f,nx,ny,t,G.X0,G.Y0,g);
      const res=[];
      loops.forEach(function(L){
        if(L.length<3)return;
        let Q=refine(L)(t).map(function(q){return [q[0],q[1]];});
        Q=Q.filter(function(p,k){return !k||Math.hypot(p[0]-Q[k-1][0],p[1]-Q[k-1][1])>1e-5;});
        if(Q.length<3)return;
        Q=faoPiDP(Q,0.0005,true);
        if(Q.length<2)return;
        if(C.sens!=='opp')Q.reverse(); // V1.3.23 : avalant = matière à droite (les lignes de niveau l'ont à gauche)
        res.push(Q);
      });
      return res;
    };
    // V1.3.23 (Fred : « pour la toute fin, quand tu finis les îlots, tu peux les faire par zone ») : les tours sont
    // calculés à chaque niveau mais usinés à la fin, îlot par îlot, du haut vers le bas ; la reprise les laisse
    // V1.3.26 (Fred : « pourquoi les îlots repassent tous à la fin ? si je ne mets pas de décalage de parois, pas la
    // peine ») : en Suivre les parois sans « Laissé aux contours », le dernier tour du vidage est à la cote
    if(TOURS||!(C.mode==='parois'&&dl<=1e-9))for(let k=C.nC-1;k>=0;k--){
      contour(k*C.aeC+(k?dl:0)).forEach(function(Q){
        if(rest){let hit=false;const st=Math.max(1,Math.floor(Q.length/2000));
          for(let q=0;q<Q.length&&!hit;q+=st)hit=restHit(Q[q][0],Q[q][1]);
          if(!hit){diag.restSkip++;return;}}
        for(let q=0;q<Q.length;q++){const a=Q[q],b=Q[(q+1)%Q.length];stamp(a[0],a[1],b[0],b[1],plan,1);}
        finLoops.push({li:li,z:z,LV:LV,k:k,Q:Q});
      });
    }
    yield moves;
    // ================= 1 bis. VIDAGE EN SUIVANT LES PAROIS =================
    // V1.3.24 (Fred : « mon idée est de suivre les parois et de les finir ; si parois tangentes entre elles, on
    // continue ») : tours parallèles aux parois (lignes de niveau de la marge, recalées sur la section exacte),
    // espacés du pas latéral, du milieu du canal vers la paroi ; regroupés par îlot (zones de proche en proche),
    // chaque tour commencé au plus près de la fraise ; on passe d'un tour au suivant par un pas latéral.
    // Le dernier laisse « Laissé aux contours » ; les tours à la cote se font à la fin (4).
    let runLater=null;
    if(C.mode==='parois'&&!TOURS){
      let fmax=0;for(let k=0;k<N;k++)if(P[k]&&cov[k]<LV&&!plan[k]&&f[k]>fmax)fmax=f[k];
      const ts=[];for(let t=dl;t<=fmax+1e-9;t+=C.ae)ts.push(t);
      if(!ts.length&&fmax>0)ts.push(Math.min(dl,fmax));
      const PL=[];
      ts.forEach(function(t){contour(t).forEach(function(Q){let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;
        Q.forEach(function(p){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1];});
        PL.push({t:t,Q:Q,bb:[x0,y0,x1,y1]});});});
      const n=PL.length,par=PL.map(function(F,i){return i;});
      const root=function(i){while(par[i]!==i){par[i]=par[par[i]];i=par[i];}return i;};
      const area=function(b){return Math.max(0,b[2]-b[0])*Math.max(0,b[3]-b[1]);};
      for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=PL[i].bb,b=PL[j].bb;
        const ix=Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0])),iy=Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
        const u=area(a)+area(b)-ix*iy;if(u>0&&ix*iy/u>0.5)par[root(i)]=root(j);}
      const zm=new Map();PL.forEach(function(F,i){const k=root(i);if(!zm.has(k))zm.set(k,[]);zm.get(k).push(F);});
      const todo=Array.from(zm.values());
      todo.forEach(function(Z){Z.sort(function(a,b){return b.t-a.t;});});
      const nearest=function(Q,px,py){let bk=0,bv=1/0;for(let k=0;k<Q.length;k++){const v=Math.hypot(Q[k][0]-px,Q[k][1]-py);if(v<bv){bv=v;bk=k;}}return [bk,bv];};
      // départ d'un tour : au plus près, sinon au point le plus proche qui touche déjà le vidé ; null si tout est vidé
      const prep=function(F){
        const Q=F.Q;
        let some=false;for(let k=0;k<Q.length&&!some;k+=Math.max(1,Math.floor(Q.length/400)))if(!airAt(Q[k][0],Q[k][1]))some=true;
        if(!some)return null;
        let nb=nearest(Q,cur?cur.x:zcx,cur?cur.y:zcy);
        if(cur&&nb[1]>C.ae*1.5+0.5){
          const px=cur.x,py=cur.y,st=Math.max(1,Math.floor(Q.length/300)),ord=[];
          for(let k=0;k<Q.length;k+=st)ord.push([Math.hypot(Q[k][0]-px,Q[k][1]-py),k]);
          ord.sort(function(a,b){return a[0]-b[0];});
          const touche=function(x,y){if(airAt(x,y))return true;
            for(let d=0.5;d<=C.ae+0.01;d+=0.5)for(let a=0;a<8;a++){const t=a*Math.PI/4;if(airAt(x+d*Math.cos(t),y+d*Math.sin(t)))return true;}return false;};
          for(let q=0;q<ord.length;q++){const k=ord[q][1];if(touche(Q[k][0],Q[k][1])){nb=[k,ord[q][0]];break;}}
        }
        return {S:Q.slice(nb[0]).concat(Q.slice(0,nb[0])),kind:(cur&&nb[1]<=C.ae*1.5+0.5)?'step':'line'};
      };
      // V1.3.25 (Fred : « lever 3/4 fois, c'est à la fin pour enlever ce qui reste, pas en plein milieu ») : un tour
      // n'est pris que si la fraise le rejoint à plat (comme cut le ferait sans remonter) ; sinon il attend la fin
      const reach=function(pl){
        const s0=pl.S[0];
        if(!cur||cur.r||Math.abs(cur.z-z)>1e-4)return false;
        if(Math.hypot(cur.x-s0[0],cur.y-s0[1])<1e-6)return true;
        if(pl.kind==='step'?stepOK(cur.x,cur.y,s0[0],s0[1]):linkOK(cur.x,cur.y,s0[0],s0[1]))return true;
        if(airAt(s0[0],s0[1]))return !!travel(cur.x,cur.y,s0[0],s0[1]);
        for(let d=0.5;d<=C.ae+0.51;d+=0.5)for(let a=0;a<16;a++){const t=a*Math.PI/8,x=s0[0]+d*Math.cos(t),y=s0[1]+d*Math.sin(t);
          if(!airAt(x,y)||!stepOK(x,y,s0[0],s0[1]))continue;
          if(linkOK(cur.x,cur.y,x,y)||travel(cur.x,cur.y,x,y))return true;}
        return false;
      };
      const later=[];
      const defer=function(F){later.push(F);for(let q=0;q<F.Q.length;q++){const a=F.Q[q],b=F.Q[(q+1)%F.Q.length];stamp(a[0],a[1],b[0],b[1],plan,1);}};
      while(todo.length){
        const px=cur?cur.x:zcx,py=cur?cur.y:zcy;
        const ord=todo.map(function(Z,zi){return [nearest(Z[0].Q,px,py)[1],zi];}).sort(function(a,b){return a[0]-b[0];});
        let pick=-1;
        for(let q=0;q<ord.length&&pick<0;q++){const Z=todo[ord[q][1]];
          let pl=null;for(let i=0;i<Z.length&&!pl;i++)pl=prep(Z[i]);
          if(!pl||reach(pl))pick=ord[q][1];}
        if(pick<0){todo.forEach(function(Z){Z.forEach(defer);});todo.length=0;break;}
        const Z=todo.splice(pick,1)[0];
        Z.forEach(function(F){
          const pl=prep(F);if(!pl){diag.skip++;return;}
          if(!reach(pl)){defer(F);return;}
          cut(pl.S,true,pl.kind);diag.walls++;
        });
      }
      // ce qui est devenu joignable à plat entre-temps (voisins vidés) : tout de suite, avant la reprise
      for(let pass=0;pass<4&&later.length;pass++){let prog=false;
        for(let q=0;q<later.length;q++){const pl=prep(later[q]);if(!pl){later.splice(q--,1);continue;}
          if(reach(pl)){cut(pl.S,true,pl.kind);diag.walls++;later.splice(q--,1);prog=true;}}
        if(!prog)break;}
      runLater=function(){ // à la fin : ce qui restait hors d'atteinte à plat (entrée en hélice ou rampe)
        lvAir=LV;
        later.forEach(function(F){const pl=prep(F);if(!pl)return;cut(pl.S,true,pl.kind);diag.walls++;diag.late++;});
      };
    }
    // ================= 3. REPRISE DE CE QUI RESTE =================
    if(C.rest&&!TOURS){
      let t=C.ae*0.9,guard=0;
      while(guard++<200){
        const U=new Uint8Array(N);let nU=0;
        for(let k=0;k<N;k++)if(P[k]&&cov[k]<LV&&!plan[k]&&eC[k]*g<=r-g){U[k]=1;nU++;}
        if(nU*g*g<Math.max(0.05,g*g*4))break;
        let fmax=-1;for(let k=0;k<N;k++)if(f[k]>fmax)fmax=f[k];
        if(t>fmax+C.ae){ // plus de contour intérieur : visite directe des derniers restes
          const eU=faoPiEdt(U,nx,ny,1);
          // centre admis le plus proche de chaque reste : ligne courte vers lui
          let best=-1,bv=-1;
          for(let k=0;k<N;k++){if(!Cm[k])continue;const v=eU[k]*g;if(v<=r-g&&f[k]>bv){bv=f[k];best=k;}}
          if(best<0)break;
          const x=G.X0+(best%nx+0.5)*g,y=G.Y0+(Math.floor(best/nx)+0.5)*g;
          cut([[x,y]],false,'rest');diag.rest++;
          continue;
        }
        const eU=faoPiEdt(U,nx,ny,1);
        const useful=function(x,y){const i=Math.round((x-G.X0)/g-0.5),j=Math.round((y-G.Y0)/g-0.5);
          if(i<0||j<0||i>=nx||j>=ny)return false;return eU[j*nx+i]*g<=r-g;};
        const lst=[];
        faoPiIso(f,nx,ny,t,G.X0,G.Y0,g).forEach(function(L){
          // morceaux utiles (prolongés de 2 points de chaque côté)
          const n=L.length,ok=L.map(function(p){return useful(p[0],p[1]);});
          if(!ok.some(Boolean))return;
          if(ok.every(Boolean)){let Q=faoPiDP(L,0.002,true);if(C.sens!=='opp')Q.reverse();lst.push({Q:Q,c:true});return;}
          let s0=ok.indexOf(false);
          let run=[];
          for(let q=1;q<=n;q++){
            const k=(s0+q)%n;
            if(ok[k]){if(!run.length){run.push(L[(k-2+n)%n]);run.push(L[(k-1+n)%n]);}run.push(L[k]);}
            else if(run.length){run.push(L[k]);run.push(L[(k+1)%n]);lst.push({Q:faoPiDP(run,0.002,false),c:false});run=[];}
          }
          if(run.length)lst.push({Q:faoPiDP(run,0.002,false),c:false});
        });
        if(!lst.length){t+=C.ae*0.9;continue;}
        lst.forEach(function(E){if(C.sens!=='opp'&&!E.c)E.Q.reverse();});
        // ordre : le plus proche
        const todo=lst.slice();
        while(todo.length){
          let bi=0,bv=1/0;const px=cur?cur.x:0,py=cur?cur.y:0;
          todo.forEach(function(E,qi){const p=E.Q[0];const v=Math.hypot(p[0]-px,p[1]-py)+(airAt(p[0],p[1])?0:1e4);if(v<bv){bv=v;bi=qi;}});
          const E=todo.splice(bi,1)[0];cut(E.Q,E.c,'rest');diag.rest++;
        }
        t+=C.ae*0.9;
      }
    }
    lvPrev=z;
    ctxB=ctxs[li]={LV:LV,z:z,runLater:runLater,travel:travel,linkOK:linkOK,airAt:airAt,fAt:fAt,exactF:exactF,stamp:stamp,setLv:function(v){lvAir=v;}};
    yield moves;
  }
  // ================= 4. TOURS DES ÎLOTS ET DES PAROIS, ZONE PAR ZONE =================
  ctxs.forEach(function(X){if(X&&X.runLater)X.runLater();});
  if(finLoops.length&&ctxB){finIslands();yield moves;}
  if(cur)push({r:1,x:cur.x,y:cur.y,z:secu});
  // arcs G2 / G3 : centres connus (coins vifs de la section, arcs et cercles de la section)
  try{
    if(typeof faoFitArcsMoves==='function'&&moves.length>2){
      // les centres des arcs de section (tous niveaux) : recalculés sur la dernière section
      const mv2=faoFitArcsMoves(moves,centers.concat(faoPiArcCenters(o,mesh,levels)));
      if(mv2&&mv2!==moves){moves.length=0;mv2.forEach(function(m){moves.push(m);});}
    }
  }catch(e){}
  diag.ms=Date.now()-t0;
  try{moves.diag=diag;}catch(e){}
  return moves;
}
function faoPiArcCenters(o,mesh,levels){
  // centres des arcs et cercles des sections des niveaux (les contours décalés y sont concentriques)
  const out=[],seen=new Set();
  (levels||[]).forEach(function(z){
    let prims=null;
    if(Array.isArray(o.shapes))prims=faoPiPrimsOcct(o.shapes,o.frame,z+0.005);
    if(!prims){let segs=[];try{segs=faoSliceZCached(mesh,z+0.005)||[];}catch(e){segs=[];}
      let loops=[];try{loops=faoChainsClosed(segs);}catch(e){loops=[];}prims=faoPiPrimsFromLoops(loops);}
    prims.forEach(function(p){if(p.k==='s'||!(p.r<=200))return; // grands rayons : des droites à peine courbes, jamais des centres d'arcs
    const k=Math.round(p.cx*1e4)+','+Math.round(p.cy*1e4);if(seen.has(k))return;seen.add(k);out.push({x:p.cx,y:p.cy});});
  });
  return out;
}
/* ---------- branchement dans la FAO ---------- */
function faoPiLoops(op){
  // Zone (boucle, côté, marge) et îlot à protéger (zone intérieure), repère du posage
  const rectLoop=function(L){return [[+L.x0,+L.y0],[+L.x1,+L.y0],[+L.x1,+L.y1],[+L.x0,+L.y1]];};
  const L=op&&op.limit;let loop=null,side='in',extra=0;
  if(L&&(L.mode==='chain'||L.mode==='sketch')&&Array.isArray(L.loop)&&L.loop.length>=3){loop=L.loop;side=L.side||'center';extra=+L.extra||0;}
  else if(L&&L.mode==='rect'&&[L.x0,L.y0,L.x1,L.y1].every(function(v){return isFinite(+v);})){loop=rectLoop(L);side=L.side||'center';extra=+L.extra||0;}
  const L2=op&&op.limit2;let isl=null;
  if(L2&&(L2.mode==='chain'||L2.mode==='sketch')&&Array.isArray(L2.loop)&&L2.loop.length>=3)isl={loop:L2.loop,extra:+L2.extra||0};
  else if(L2&&L2.mode==='rect'&&[L2.x0,L2.y0,L2.x1,L2.y1].every(function(v){return isFinite(+v);}))isl={loop:rectLoop(L2),extra:+L2.extra||0};
  return {loop:loop,side:side,extra:extra,isl:isl};
}
function faoPiShapes(job){
  // Solides exacts du posage (pièce native ou STEP importé) pour la section du noyau
  const out=[];
  try{
    if(typeof bodies==='undefined'||!bodies)return null;
    const only=(job&&Array.isArray(job.bodies))?job.bodies:null;
    // V1.5.10 : corps FAO « Matière de la pièce » — fusionnés au premier corps (src/89-fao-murs.js)
    let fill=(typeof faoFillList==='function')&&faoFillList(job).length>0;
    bodies.forEach(function(b){
      if(!b||b.ghost||b.visible===false)return;
      if(only&&only.indexOf(b.id)<0)return;
      b=faoCorpsFao(job,b); // V1.5.33 : sans perçages ni chanfreins
      if(fill){ const E=faoFillEntry(job,b); if(E&&E.shape){ fill=false; out.push(E.shape); return; } }
      // pièce native : solide exact du corps ; import STEP seul : son BRep (importGeom), même repère
      let sh=b.shape;
      if(!sh&&b.kind==='import'&&typeof importGeom!=='undefined'){const e=importGeom.get(b.ref||b.id);sh=e&&e.brep;}
      if(sh)out.push(sh);
    });
  }catch(e){ return null; }
  return out.length?out:null;
}
function faoPocketIslMoves(op,job,base){
  // Aiguillage (src/88-fao-50-caches-dispatch.js)
  const D=base.toolD;
  let am=null;try{ am=faoActiveMesh(job,true); }catch(e){ am=null; }
  if(!am){ try{ am=faoActiveMesh(job,'mid'); }catch(e){ am=null; } }
  const Z=faoPiLoops(op);
  const RA=faoRA(op);
  const CC=(typeof faoOpCoteCor==='function')?faoOpCoteCor(op,faoToolById(job,op.toolId))/2:0;
  // dessus du brut : s'il dépasse le haut de l'opération et qu'aucun surfaçage ne passe avant,
  // la première entrée part du brut (jamais de rapide dans la matière)
  const brutTop=faoBrutDessus(op,job); // V1.35.0 : même règle que la clé du parcours (src/88-fao-57-brut-restant.js)
  let F=null;try{ F=faoFrame(job); }catch(e){ F=null; }
  // V1.5.13 : brut restant — carte de la matière laissée par les opérations précédentes
  let rest=null;
  if(typeof faoRestOn==='function'&&faoRestOn(op)){
    let RM=null;try{ RM=faoRestMap(op,job,D,0); }catch(e){ RM=null; }
    try{ op.restDiag=RM?{n:RM.n,tilt:RM.tilt,ms:RM.ms,pas:+RM.pas.toFixed(3)}:{err:1}; }catch(e){}
    if(RM){const ign=faoRestIgnore(op);rest={raw:RM.raw,ign:ign,lat:Math.max(ign,0.75*RM.pas)};}
  }
  /* V1.39.0 — ONGLET FINITION (Fred, 22/12 : « Les poches à îlots mériteraient bien leur onglet Finition ») :
     1. le vidage laisse le total des parois et du fond ; 2. le fond est repris à la cote, en N passes, sur le fond et sur
     chaque palier ; 3. les parois et les îlots sont finis par des tours, en N passes et en autant de paliers en Z.
     Sans finition réglée : le calcul d'avant, au mouvement près. Opération liée (op.finDe) : les étapes 2 et 3 seules. */
  const FC=faoFinCfg(op),su=faoSeul(op),lie=!!op.finDe,autre=faoPocketIslFinAutre(op);
  const Mt=FC.murs.on?FC.murs.tot:0,Ft=FC.fond.on?FC.fond.tot:0;
  const faireEb=!lie&&!(su==='fin'&&!autre),faireFin=(Mt>0||Ft>0)&&(lie||(!autre&&su!=='eb'));
  const cfg=faoPiCfg(op,D),shapes=faoPiShapes(job);
  const sbox=(job&&job.stock&&faoStockValid(job.stock)&&faoStockShape(job)==='box'&&!op.frame)?job.stock:null;
  const gen=function(x){ return faoGenPocketIsl(am&&am.mesh,Object.assign({toolD:D,secu:base.secu,ztop:+op.ztop,zbot:+op.zbot,
    radial:RA.radial-CC,axial:RA.axial,loop:Z.loop,side:Z.side,extra:Z.extra,isl:Z.isl,
    cfg:cfg,shapes:shapes,frame:F,brutTop:brutTop,depart:faoOpDepart(op),rest:null,stockBox:sbox},x)); };
  let mv=faireEb?gen({radial:RA.radial-CC+Mt,axial:RA.axial+Ft,rest:rest}):[];
  let diag=(mv&&mv.diag)||null;
  if(faireFin){
    const tout=(mv||[]).slice(),fi=faireEb?1:0,nF=Ft>0?FC.fond.n:0,nM=Mt>0?FC.murs.n:0,sg=cfg.sens==='opp'?-1:1;
    const ajoute=function(q){ if(!q)return; if(!diag&&q.diag)diag=q.diag; for(let i=0;i<q.length;i++)tout.push(q[i]); };
    // fond : toute la poche reprise au fond et à chaque palier, les parois gardent leur épaisseur
    for(let k=1;k<=nF;k++)ajoute(gen({radial:RA.radial-CC+Mt,axial:RA.axial+Ft*(nF-k)/nF,deja:{fond:Ft*(nF-k+1)/nF},
      cfg:Object.assign({},cfg,{nZ:1,nC:1,fin:0}),tag:{fi:fi,ctz:faoCtrlFOn(op)?(k===1?1:2):0}}));
    // parois : tours des îlots et des parois, du plus loin au plus près de la cote
    for(let j=1;j<=nM;j++){ const e=Mt*(nM-j)/nM,av=Mt*(nM-j+1)/nM;
      ajoute(gen({radial:RA.radial-CC+e,axial:RA.axial,tours:true,deja:{mur:av},
        cfg:Object.assign({},cfg,{nZ:Math.max(1,FC.pal),nC:1,fin:av-e}),tag:{fi:fi,ctl:faoCtrlOn(op)?sg*(j===1?1:2):0}})); }
    mv=tout;
    if(diag){ diag.finFond=nF; diag.finMurs=nM; }
  }
  try{ if(diag){ mv.diag=diag; op.geoDiag=diag; } }catch(e){}
  return mv;
}
function faoPocketIslLabel(op){
  const L=op.limit,f=function(z){return +(+z).toFixed(3);};
  const z=(L&&(L.loop||[]).length>=3)?((L.nEdges?L.nEdges+' arêtes':'zone')):(L&&L.mode==='rect'?'rectangle':'(bord à sélectionner)');
  if(op.finDe)return 'Finition de la poche à îlots '+f(op.ztop)+' -> '+f(op.zbot); // V1.39.0
  return 'Poche à îlots '+z+' '+f(op.ztop)+' -> '+f(op.zbot)+' · '+faoPiCfg(op,10).nZ+' passe(s) en Z';
}
// Fiche de l'opération (src/88-fao-80-interface.js) : la zone se choisit dans l'onglet Géométrie
function faoPocketIslRows(d,setup,op){
  const t=faoToolById(setup,op.toolId),D=(t&&+t.d>0)?+t.d:10,C=faoPiCfg(op,D);
  const chk=function(row,on,label,tip,set){
    const cb=document.createElement('input');cb.type='checkbox';cb.checked=!!on;cb.title=tip;
    cb.onchange=function(){faoSnapshot(label);set(cb.checked);faoChanged();};
    const lb=document.createElement('label');lb.className='fao-check';lb.title=tip;lb.appendChild(cb);lb.appendChild(document.createTextNode(label));
    row.appendChild(lb);
  };
  d.appendChild(faoH('Passes en Z'));
  const rz=faoRow();
  rz.appendChild(faoLab('Nombre'));
  rz.appendChild(faoNumFx(op,'nZ',C.nZ,function(v){op.nZ=Math.max(1,Math.min(200,Math.round(v)));},40,1,
    'Nombre de passes en Z entre le Haut et le Bas (onglet Hauteurs) : la profondeur est partagée en parts égales.'));
  const H=+op.ztop-+op.zbot;
  if(isFinite(H)&&H>0){const m=document.createElement('span');m.className='fao-meta';m.textContent='soit '+(+(H/C.nZ).toFixed(3))+' mm par passe';rz.appendChild(m);}
  chk(rz,C.floors,'Paliers aux fonds plats','Ajoute une passe exactement à la hauteur de chaque fond plat trouvé dans la zone (marche, palier) : il est usiné à sa cote, sans reste.',
    function(v){if(v)delete op.paliers;else op.paliers=false;});
  d.appendChild(rz);
  d.appendChild(faoH('1 · Vidage'));
  const r0=faoRow();
  r0.appendChild(faoLab('Stratégie'));
  r0.appendChild(faoSel([
    ['parois','Suivre les parois','Tours parallèles aux parois, du milieu des canaux vers les parois, autour de chaque îlot (les parois qui se raccordent en tangence sont suivies d’un seul trait) ; pas latéral entre deux tours.'],
    ['droites','Passes droites','Passes droites selon X et Y dans les parties droites, puis tours des îlots.']],
    C.mode,function(v){if(v==='droites')op.piMode='droites';else delete op.piMode;},'Façon de vider la poche.'));
  r0.appendChild(faoLab('Pas latéral'));
  r0.appendChild(faoNumFx(op,'ae',C.ae,function(v){op.ae=Math.max(0.05,v);},44,0.5,
    'Écart entre deux passes voisines (mm) : dans un canal à peine plus large que la fraise, une seule passe au milieu.'));
  d.appendChild(r0);
  const r1=faoRow();
  if(C.mode==='droites'){
  r1.appendChild(faoLab('Direction'));
  r1.appendChild(faoSel([
    ['auto','Auto (X et Y)','Chaque partie droite de la poche est usinée dans son sens long : canaux selon X tirés selon X, canaux selon Y tirés selon Y.'],
    ['X','Selon X','Toutes les passes droites selon X.'],
    ['Y','Selon Y','Toutes les passes droites selon Y.']],C.dir,function(v){if(v==='X'||v==='Y')op.piDir=v;else delete op.piDir;},'Sens des passes droites.'));
  r1.appendChild(faoSel([
    ['zig','Va-et-vient','Les passes droites voisines s’enchaînent dans un sens puis dans l’autre, sans remonter.'],
    ['uni','Même sens','Chaque passe droite dans le même sens : remontée et retour entre deux passes.']],
    C.zig?'zig':'uni',function(v){if(v==='uni')op.piZig='uni';else delete op.piZig;},'Enchaînement des passes droites.'));
  chk(r1,C.virages,'Finir les virages','Au bout d’une passe droite qui arrive sur un rayon, la fraise suit le milieu du canal dans le virage au lieu de s’arrêter. Inutile quand le canal fait moins de 2 Ø : les deux tours de paroi vident déjà le virage (sur la Cavité 4S-25 : 1,2 min de plus).',
    function(v){if(v)op.piVirages=true;else delete op.piVirages;});
  d.appendChild(r1);
  }
  d.appendChild(faoH('2 · Tour des îlots et des parois'));
  const r2=faoRow();
  r2.appendChild(faoLab('Contours'));
  r2.appendChild(faoNumFx(op,'nC',C.nC,function(v){op.nC=Math.max(1,Math.min(20,Math.round(v)));},36,1,
    'Nombre de passes autour de chaque îlot et le long des parois ; la dernière est à la cote.'));
  if(C.nC>1){r2.appendChild(faoLab('écart'));
    r2.appendChild(faoNumFx(op,'aeC',C.aeC,function(v){op.aeC=Math.max(0.02,v);},44,0.1,'Écart entre deux contours (mm).'));}
  r2.appendChild(faoLab('Laissé aux contours'));
  r2.appendChild(faoNumFx(op,'piFin',C.fin,function(v){op.piFin=Math.max(0,v);},44,0.05,
    'Épaisseur que les passes droites laissent le long des parois et des îlots (mm) : le contour l’enlève, à vitesse de coupe régulière.'));
  d.appendChild(r2);
  faoFinitionRows(d,setup,op); // V1.39.0 : onglet commun, src/89-fao-finition-onglet.js
  d.appendChild(faoH('3 · Reprise et trous'));
  const r3=faoRow();
  chk(r3,C.rest,'Reprendre ce qui reste','Après les passes droites et les contours, reprend avec la même fraise tout ce qu’elle peut encore atteindre (coins, parties larges en courbe).',
    function(v){if(v)delete op.piReste;else op.piReste=false;});
  r3.appendChild(faoLab('Trous ignorés jusqu’à Ø'));
  r3.appendChild(faoNumFx(op,'trousMax',C.trous,function(v){op.trousMax=Math.max(0,v);},44,1,
    'Les trous ne sont jamais usinés ni contournés par la poche : ceux qui s’ouvrent sous le fond n’existent pas pour elle, ceux qui s’ouvrent plus haut dans la zone sont bouchés jusqu’à ce Ø (0 = aucun).'));
  d.appendChild(r3);
  const r3b=faoRow();
  chk(r3b,C.ouv,'Ouvertures traversantes ignorées','Comme un trou : une ouverture qui traverse toute la pièce n’est ni vidée ni contournée, la poche s’arrête à son bord. Décochée : elle est vidée comme le reste de la zone.',
    function(v){if(v)delete op.piOuvertures;else op.piOuvertures=false;});
  d.appendChild(r3b);
  const r4=faoRow();
  r4.appendChild(faoLab('Descente par tour'));
  r4.appendChild(faoNumFx(op,'penteTour',C.tour,function(v){if(isFinite(v)&&v>0)op.penteTour=Math.max(0.01,Math.min(100,v));else delete op.penteTour;},44,0.1,
    'Pas de l’hélice d’entrée, au plus près du centre de la zone (mm par tour) ; si aucune hélice n’entre, rampe en va-et-vient sur la passe (mm par aller-retour). Là où la matière est déjà vidée, l’outil descend droit.'));
  r4.appendChild(faoLab('Parois'));r4.appendChild(faoNumFx(op,'radial',faoRA(op).radial,function(v){op.radial=Math.max(0,v);},44,0.1,'Surépaisseur laissée sur les parois et les îlots (mm).'));
  r4.appendChild(faoLab('Fond'));r4.appendChild(faoNumFx(op,'axial',faoRA(op).axial,function(v){op.axial=Math.max(0,v);},44,0.1,'Surépaisseur laissée au fond (mm).'));
  r4.appendChild(faoSel([['avalant','Avalant','Matière à droite de l’avance (fraise qui tourne à droite).'],['opp','Opposition','Sens inverse.']],
    C.sens,function(v){if(v==='opp')op.sens='opp';else op.sens='avalant';},'Sens des contours.'));
  d.appendChild(r4);
  const gd=op.geoDiag||{};
  const L=op.limit,hasZone=!!(L&&((L.loop||[]).length>=3||L.mode==='rect'));
  const warn=function(x){const a=document.createElement('div');a.className='fao-alert';a.textContent='⚠ '+x;d.appendChild(a);};
  if(!hasZone)warn('Choisissez la zone de la poche dans l’onglet Géométrie (Zone : chaîne d’arêtes du bord de la poche, esquisse ou rectangle).');
  if(gd.pi&&!op.stale){
    const inf=document.createElement('div');inf.className='fao-meta';
    inf.textContent=(gd.zs||[]).length+' niveau(x) : Z '+(gd.zs||[]).join(' · ')+' — '+(gd.walls?gd.walls+' tour(s) le long des parois, ':gd.lines+' passe(s) droite(s) en '+gd.strips+' bande(s), ')+
      gd.contours+' contour(s), '+gd.rest+' reprise(s) ; '+(gd.helix?gd.helix+' hélice(s), ':'')+gd.ramps+' rampe(s), '+gd.airIn+' descente(s) dans l’air vidé'+
      (gd.exact?' · section exacte du solide':' · section du maillage')+(gd.holes?' · '+gd.holes+' trou(s) bouché(s)':'')+
      (gd.rest1?' · brut restant : '+(gd.restAir||0)+' mm² déjà vidés'+(gd.restSkip?', '+gd.restSkip+' tour(s) de paroi sans matière sautés':''):'');
    d.appendChild(inf);
    if(gd.noZone)warn('Aucune zone : rien à usiner.');
    if(gd.noRoom)warn(gd.noRoom+' niveau(x) où la fraise Ø'+D+' n’entre nulle part : poche trop étroite pour elle.');
    if(gd.unreach>0.5)warn('Matière que la fraise Ø'+D+' ne peut pas atteindre au fond (coins plus serrés que son rayon, passages trop étroits) : '+gd.unreach+' mm² — prendre une fraise plus petite en reprise.');
  }
}
