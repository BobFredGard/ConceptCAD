/* ============ FAO : BRUT = RÉSULTAT D'UN POSAGE (V1.6.1) ============
   Demande de Fred (05/12) : « Brut de Posage -> peut être la résultante d'un posage de son choix ».
   Forme du brut « Résultat d'un posage » (setup.stockShape='posage', setup.stockFrom = id du posage
   source) : la matière laissée par TOUTES les opérations actives du posage source (répétitions
   développées, dans l'ordre d'usinage), dans la position de ce posage — pièce retournée comprise.

   MÉTHODE
   · Repère du posage SOURCE : colonnes au pas p sur la boîte de son brut, de bas[c] à haut[c] —
     la forme de départ de son brut (boîte, cylindre, corps, ou lui-même résultat d'un posage :
     maillage lu par le dessus ET le dessous, une face déjà usinée de l'autre côté est gardée).
   · Parcours des opérations rejoués comme le brut restant (src/88-fao-57-brut-restant.js) :
     faoMatterCarveSeg dans l'axe du posage, une carte par autre orientation (3+2) puis
     intersection colonne par colonne. Les parcours sont ceux EN MÉMOIRE (même périmés) : rien
     n'est recalculé en cachette, sauf une opération qui n'en a jamais eu.
   · Maillage FERMÉ (dessus, dessous, flancs du bord) dans le repère monde, puis dans le repère
     du posage qui l'utilise : ce maillage est le brut, exactement comme un corps choisi comme
     brut (faoStockMeshOf : dessus du brut des parcours, simulation, contrôle des rapides).
   · Empreinte (sig) = brut du source + repère + clés des parcours lus : elle entre dans le brut
     du posage (job.stock.sig), donc dans la clé de ses parcours — régénérer le posage source
     met ce posage « à régénérer ».
   Limite : une matière en contre-dépouille vue du posage source (sous une poche latérale 3+2)
   est gardée — plus de matière que la réalité, jamais moins : la fraise coupe dans le vide, sans
   jamais entrer en rapide dans de la matière oubliée. */
const FAO_BP_NODES=160000; // nœuds au plus par carte (pas élargi au-delà)
let faoBpMemo=new Map();   // id du posage source -> {sig, mesh monde, n, ms}
let faoBpBusy=new Set();   // posages en cours de calcul (garde contre les boucles)

function faoBpSrc(setup){
  // posage source du brut, ou null
  if(!setup||setup.stockShape!=='posage'||setup.stockFrom==null)return null;
  try{
    const L=(faoRoot().setups||[]);
    for(let i=0;i<L.length;i++){const s=L[i];if(s&&s!==setup&&s.id===setup.stockFrom&&s.proc!=='tour')return s;}
  }catch(e){}
  return null;
}
function faoBpDependsOn(setup,id){
  // vrai si le brut de `setup` dépend (directement ou en chaîne) du posage `id`
  const vus=new Set();let s=setup;
  while(s&&!vus.has(s.id)){vus.add(s.id);if(s.id===id)return true;s=faoBpSrc(s);}
  return false;
}
function faoBpCandidates(setup){
  // posages qui peuvent servir de brut à `setup` : fraisage, pas lui, sans boucle
  try{
    return (faoRoot().setups||[]).filter(function(s){
      return s&&s!==setup&&s.proc!=='tour'&&!faoBpDependsOn(s,setup.id);
    });
  }catch(e){ return []; }
}
function faoBpOrder(list){
  // sources avant les posages qui en dépendent (ordre de la liste gardé sinon)
  const out=[],vus=new Set();
  const put=function(s,n){
    if(!s||vus.has(s)||n>32)return;
    const src=faoBpSrc(s);
    if(src&&list.indexOf(src)>=0)put(src,n+1);
    if(!vus.has(s)){vus.add(s);out.push(s);}
  };
  list.forEach(function(s){put(s,0);});
  return out;
}
function faoBpHash(s){
  let h=2166136261;
  for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619);}
  return (h>>>0).toString(36)+'_'+s.length;
}
function faoBpMoves(q,A){
  // parcours en mémoire de l'opération (même périmé) ; calculé s'il n'y en a jamais eu et qu'il
  // est court (2.5D) — une opération longue (sur le maillage) attend « Tout régénérer » : sans
  // parcours, sa matière est gardée (plus de matière que la réalité, jamais moins)
  let h=faoOpMovesHit(q);
  if(!(h&&Array.isArray(h.mv))&&!faoMeshOp(q)){
    try{ faoRegenOn(A,function(){ faoOpMoves(q,A); }); }catch(e){}
    h=faoOpMovesHit(q);
  }
  return (h&&Array.isArray(h.mv))?{mv:h.mv,key:String(h.key)}:{mv:null,key:'x'};
}
function faoBpRaster(m,X0,Y0,p,nx,ny,top,bot,xs,ys){
  // dessus (max) et dessous (min) d'un maillage aux nœuds (xs(i), ys(j)) — pas p, dernier rang
  // posé sur le bord : indices élargis d'un cran
  const V=m.v;
  for(const t of m.t){
    const A=V[t[0]],B=V[t[1]],C=V[t[2]];
    const d=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);if(Math.abs(d)<1e-12)continue;
    const i0=Math.max(0,Math.ceil((Math.min(A[0],B[0],C[0])-X0)/p-1e-6)-1),i1=Math.min(nx-1,Math.floor((Math.max(A[0],B[0],C[0])-X0)/p+1e-6)+1);
    const j0=Math.max(0,Math.ceil((Math.min(A[1],B[1],C[1])-Y0)/p-1e-6)-1),j1=Math.min(ny-1,Math.floor((Math.max(A[1],B[1],C[1])-Y0)/p+1e-6)+1);
    for(let j=j0;j<=j1;j++){const y=ys(j);for(let i=i0;i<=i1;i++){const x=xs(i);
      const l1=((B[1]-C[1])*(x-C[0])+(C[0]-B[0])*(y-C[1]))/d,l2=((C[1]-A[1])*(x-C[0])+(A[0]-C[0])*(y-C[1]))/d,l3=1-l1-l2;
      if(l1<-1e-7||l2<-1e-7||l3<-1e-7)continue;
      const z=l1*A[2]+l2*B[2]+l3*C[2],k=j*nx+i;if(z>top[k])top[k]=z;if(z<bot[k])bot[k]=z;}}
  }
}
function faoBpResult(A){
  // Matière laissée par le posage A : {mesh (repère monde), sig, n, ms} ou null
  if(!A||faoBpBusy.has(A.id))return null;
  faoBpBusy.add(A.id);
  try{
    const t0=Date.now();
    let s=null;
    try{ s=faoRegenOn(A,function(){ return faoStock(); }); }catch(e){ s=null; }
    if(!faoStockValid(s))return null;
    const FA=faoFrame(A);
    const L=(A.proc==='tour')?[]:faoOpsSeq(A);
    const ML=L.map(function(E){ return faoBpMoves(E.op,A); });
    // brut du source = corps ou résultat d'un posage : génération des corps maillés / empreinte
    // (le maillage n'est lu qu'en cas de recalcul)
    // empreinte du CONTENU du corps-brut (faoMeshFp), pas le compteur de séance faoBodyGen : celui-ci monte à
    // chaque corps maillé et repart de 0 à l'ouverture — tous les parcours du posage dépendant passaient
    // « à régénérer » sans que rien n'ait changé. Résultat d'un posage : son empreinte (s.sig) suffit.
    let srcSig='';
    if(s.solid!=null){
      let fp='';
      if(!/^posage:/.test(String(s.solid))){
        try{ const bs=(typeof bodies!=='undefined'&&bodies||[]).find(function(x){return x&&x.id===s.solid;}); fp=bs?faoMeshFp(faoMeshFromBodyCached(bs)):'nb'; }catch(e){ fp='x'; }
      }
      srcSig=String(s.solid)+'|'+(s.sig||'')+'|'+fp;
    }
    const parts=[JSON.stringify(s),faoFrameSig(A),srcSig];
    L.forEach(function(E,i){ parts.push(faoBpHash(ML[i].key)+(E.xf?'@'+JSON.stringify(E.xf):'')); });
    const sig=faoBpHash(parts.join('#'));
    const memo=faoBpMemo.get(A.id);
    if(memo&&memo.sig===sig)return memo;
    // grille : nœuds sur la boîte du brut, bords compris
    const W=+s.x1-+s.x0,H=+s.y1-+s.y0,z0=+s.z0,z1=+s.z1;
    const p=Math.max(0.5,Math.sqrt(W*H/FAO_BP_NODES));
    const nx=Math.max(2,Math.ceil(W/p-1e-6)+1),ny=Math.max(2,Math.ceil(H/p-1e-6)+1);
    const X0=+s.x0,Y0=+s.y0,X1=+s.x1,Y1=+s.y1,nc=nx*ny;
    // nœuds au pas p, le dernier rang posé sur le bord du brut
    const xs=function(i){return Math.min(X0+i*p,X1);},ys=function(j){return Math.min(Y0+j*p,Y1);};
    const top=new Float32Array(nc),bot=new Float32Array(nc);
    // forme de départ
    let srcMesh=null;
    if(s.solid!=null){ try{ srcMesh=faoStockMeshOf(A); }catch(e){ srcMesh=null; } }
    if(srcMesh){
      top.fill(-1/0);bot.fill(1/0);
      faoBpRaster(srcMesh,X0,Y0,p,nx,ny,top,bot,xs,ys);
    }else if(s.cyl&&s.cyl.r>0&&Array.isArray(s.cyl.c)){
      const C=s.cyl,c=C.c.map(Number),r=+C.r;
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=xs(i),y=ys(j),k=j*nx+i;
        if(C.axis==='z'){ const inn=Math.hypot(x-c[0],y-c[1])<=r+1e-9; top[k]=inn?z1:-1/0; bot[k]=inn?z0:1/0; }
        else{ const u=C.axis==='x'?y-c[1]:x-c[0],q=r*r-u*u;
          if(q<0){top[k]=-1/0;bot[k]=1/0;}else{const e=Math.sqrt(q);top[k]=Math.min(z1,c[2]+e);bot[k]=Math.max(z0,c[2]-e);} }}
    }else{ top.fill(z1);bot.fill(z0); }
    // parcours rejoués (repère du posage A) — grille de calcul : centres de maille = nœuds
    const h=new Float32Array(nc);for(let k=0;k<nc;k++)h[k]=top[k]>-1/0?top[k]:z0;
    // centre de la maille (i, j) = X0 + i·p (le dernier rang, posé sur le bord, en est à moins d'un pas)
    const g={pas:p,pz:Math.max(1e-3,z1-z0),nx:nx,ny:ny,nz:1,n:nc,ox:X0-p/2,oy:Y0-p/2,oz:z0,alive:new Uint8Array(nc).fill(1),
      h:h,nrm:null,wn:null,sx1:X0-p/2+nx*p,sy1:Y0-p/2+ny*p,sz1:z1,full:z1};
    const tilted={},corners=[];
    [+s.x0,+s.x1].forEach(function(x){[+s.y0,+s.y1].forEach(function(y){[z0,z1].forEach(function(z){corners.push([x,y,z]);});});});
    const mapFor=function(Ax){
      const k=Ax.map(function(v){return Math.round(v*1e4)/1e4;}).join(',');
      if(tilted[k])return tilted[k];
      const F=faoMapFrame(Ax);
      let u0=1/0,u1=-1/0,v0=1/0,v1=-1/0,w1=-1/0,w0=1/0;
      corners.forEach(function(c){const u=c[0]*F.U[0]+c[1]*F.U[1]+c[2]*F.U[2],v=c[0]*F.V[0]+c[1]*F.V[1]+c[2]*F.V[2],w=c[0]*F.A[0]+c[1]*F.A[1]+c[2]*F.A[2];
        if(u<u0)u0=u;if(u>u1)u1=u;if(v<v0)v0=v;if(v>v1)v1=v;if(w>w1)w1=w;if(w<w0)w0=w;});
      let pq=p,mx=Math.ceil((u1-u0)/pq)+1,my=Math.ceil((v1-v0)/pq)+1;
      while(mx*my>2e6){pq*=1.15;mx=Math.ceil((u1-u0)/pq)+1;my=Math.ceil((v1-v0)/pq)+1;}
      tilted[k]={F:F,g:{pas:pq,pz:Math.max(1e-3,w1-w0),nx:mx,ny:my,nz:1,n:mx*my,ox:u0-pq/2,oy:v0-pq/2,oz:w0,alive:new Uint8Array(mx*my).fill(1),
        h:new Float32Array(mx*my).fill(w1),nrm:null,wn:null,sx1:u0-pq/2+mx*pq,sy1:v0-pq/2+my*pq,sz1:w1,full:w1}};
      return tilted[k];
    };
    let nOps=0;
    L.forEach(function(E,i){
      const q=E.op;
      const t=faoToolById(A,q.toolId);if(!t)return;
      if(faoToolIsSlot(t))return; // rainure de 3 tailles sous la matière : le dessus ne change pas
      const r=faoToolBodyD(t)/2;if(!(r>0))return;
      const cr=faoToolEffCr(t),tp=faoToolTipProfile(t);
      let mv=null;
      // repère propre (3+2) : le parcours en mémoire est dans le repère de l'OPÉRATION (faoOpMovesTry) —
      // ramené dans celui du posage avant d'être rejoué, sinon la matière est creusée au mauvais endroit
      let fq=null;
      try{ fq=faoOpFrame(A,q); }catch(e){ fq=null; }
      try{ mv=ML[i].mv?faoXfMoves(fq?faoMovesOpToPos(ML[i].mv,fq):ML[i].mv,E.xf):null; }catch(e){ mv=null; }
      if(!mv||!mv.length)return;
      let Ax=[0,0,1];
      if(fq)Ax=fq.rel.Z.slice();
      const la=Math.hypot(Ax[0],Ax[1],Ax[2])||1;Ax=[Ax[0]/la,Ax[1]/la,Ax[2]/la];
      const same=Ax[2]>1-1e-6;
      nOps++;
      const T=same?null:mapFor(Ax);
      const cut=function(a,b){
        if(same){ faoMatterCarveSeg(g,a[0],a[1],a[2],b[0],b[1],b[2],r,null,cr,tp); return; }
        const F=T.F,to=function(c){return [c[0]*F.U[0]+c[1]*F.U[1]+c[2]*F.U[2],c[0]*F.V[0]+c[1]*F.V[1]+c[2]*F.V[2],c[0]*F.A[0]+c[1]*F.A[1]+c[2]*F.A[2]];};
        const pa=to(a),pb=to(b);
        faoMatterCarveSeg(T.g,pa[0],pa[1],pa[2],pb[0],pb[1],pb[2],r,null,cr,tp);
      };
      let pv=null;
      for(let k=0;k<mv.length;k++){
        const m=mv[k];if(!m||!isFinite(+m.x))continue;
        const b=[+m.x,+m.y,+m.z];
        if(pv&&!m.r){
          let last=pv;
          if(m.arc){ try{ (faoArcSegs({x:pv[0],y:pv[1],z:pv[2]},m)||[]).forEach(function(c){ cut(last,c); last=c; }); }catch(e){} }
          cut(last,b);
        }
        pv=b;
      }
    });
    // cartes 3+2 : dessus = plus haut point de la colonne encore dans la matière de chaque carte
    const TL=Object.keys(tilted).map(function(k){return tilted[k];});
    if(TL.length){
      const inside=function(x,y,z){
        for(let n=0;n<TL.length;n++){const F=TL[n].F,G=TL[n].g;
          const u=x*F.U[0]+y*F.U[1]+z*F.U[2],v=x*F.V[0]+y*F.V[1]+z*F.V[2],w=x*F.A[0]+y*F.A[1]+z*F.A[2];
          const i=Math.floor((u-G.ox)/G.pas),j=Math.floor((v-G.oy)/G.pas);
          if(i<0||j<0||i>=G.nx||j>=G.ny)continue;
          if(w>G.h[j*G.nx+i]+1e-6)return false;}
        return true;};
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
        const c=j*nx+i;let z=h[c];const zb=bot[c];if(!(z>zb+1e-6))continue;
        const x=xs(i),y=ys(j);
        if(inside(x,y,z))continue;
        let hi=z;z-=p;
        while(z>zb&&!inside(x,y,z)){hi=z;z-=p;}
        if(!(z>zb)){h[c]=zb;continue;}
        let lo=z;for(let k=0;k<8;k++){const m=(lo+hi)/2;if(inside(x,y,m))lo=m;else hi=m;}
        h[c]=lo;
      }
    }
    // colonnes : [bot, min(top, h)] ; vide si épaisseur < 1 µm
    const zt=new Float32Array(nc),al=new Uint8Array(nc);
    for(let k=0;k<nc;k++){const a=Math.min(top[k],h[k]);zt[k]=a;al[k]=(a>bot[k]+1e-3)?1:0;}
    const mesh=faoBpMesh(nx,ny,xs,ys,zt,bot,al,FA);
    const out={sig:sig,mesh:mesh,n:nOps,ms:Date.now()-t0,pas:+p.toFixed(3),from:A.id};
    faoBpMemo.set(A.id,out);
    return out;
  }finally{ faoBpBusy.delete(A.id); }
}
function faoBpMesh(nx,ny,xs,ys,zt,zb,al,FA){
  // maillage fermé des colonnes : dessus et dessous sur les cases dont les 4 nœuds sont pleins,
  // flancs sur les côtés de case qui bordent une case vide (ou le bord de la grille)
  const V=[],T=[],idT=new Int32Array(nx*ny).fill(-1),idB=new Int32Array(nx*ny).fill(-1);
  const W=function(p){return FA.id?p:faoToW(FA,p);};
  const vT=function(k){if(idT[k]<0){idT[k]=V.length;V.push(W([xs(k%nx),ys((k/nx)|0),zt[k]]));}return idT[k];};
  const vB=function(k){if(idB[k]<0){idB[k]=V.length;V.push(W([xs(k%nx),ys((k/nx)|0),zb[k]]));}return idB[k];};
  const cx=nx-1,cy=ny-1,cell=new Uint8Array(cx*cy);
  for(let j=0;j<cy;j++)for(let i=0;i<cx;i++){const k=j*nx+i;
    if(al[k]&&al[k+1]&&al[k+nx]&&al[k+nx+1])cell[j*cx+i]=1;}
  const on=function(i,j){return i>=0&&j>=0&&i<cx&&j<cy&&cell[j*cx+i]===1;};
  for(let j=0;j<cy;j++)for(let i=0;i<cx;i++){
    if(!cell[j*cx+i])continue;
    const a=j*nx+i,b=a+1,c=a+nx+1,d=a+nx; // a(i,j) b(i+1,j) c(i+1,j+1) d(i,j+1)
    T.push([vT(a),vT(b),vT(c)],[vT(a),vT(c),vT(d)]);   // dessus (normale +Z)
    T.push([vB(a),vB(c),vB(b)],[vB(a),vB(d),vB(c)]);   // dessous (normale −Z)
    // flancs (normale vers la case vide)
    const wall=function(p,q){T.push([vB(p),vB(q),vT(q)],[vB(p),vT(q),vT(p)]);};
    if(!on(i,j-1))wall(a,b);
    if(!on(i+1,j))wall(b,c);
    if(!on(i,j+1))wall(c,d);
    if(!on(i-1,j))wall(d,a);
  }
  return T.length?{v:V,t:T}:null;
}
function faoBpMeshIn(setup,R){
  // maillage du résultat dans le repère du posage qui s'en sert (mémorisé sur son brut)
  if(!R||!R.mesh)return null;
  const s=setup.stock;
  if(s&&s._bpm&&s._bpm.sig===R.sig&&s._bpm.fr===faoFrameSig(setup))return s._bpm.m;
  const F=faoFrame(setup);
  const m={v:R.mesh.v.map(function(p){return F.id?p.slice():faoToF(F,p);}),t:R.mesh.t};
  if(s){ try{ Object.defineProperty(s,'_bpm',{value:{sig:R.sig,fr:faoFrameSig(setup),m:m},enumerable:false,configurable:true,writable:true}); }catch(e){} }
  return m;
}
function faoBpStock(job){
  // Brut du posage `job` = résultat de son posage source. Renvoie job.stock (boîte englobante,
  // solid='posage:<id>', sig) ou null si le source manque (repli du brut mémorisé).
  const A=faoBpSrc(job);
  if(!A)return null;
  const R=faoBpResult(A);
  if(!R||!R.mesh)return null;
  const old=job.stock;
  if(old&&old.sig===R.sig&&old.posage===A.id&&old._bpm&&old._bpm.fr===faoFrameSig(job)&&faoStockValid(old))return old;
  const F=faoFrame(job);
  let x0=1/0,y0=1/0,z0=1/0,x1=-1/0,y1=-1/0,z1=-1/0;
  R.mesh.v.forEach(function(w){const q=F.id?w:faoToF(F,w);
    if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1];if(q[2]<z0)z0=q[2];if(q[2]>z1)z1=q[2];});
  const r6=function(v){return Math.round(v*1e6)/1e6;};
  const st={x0:r6(x0),y0:r6(y0),z0:r6(z0),x1:r6(x1),y1:r6(y1),z1:r6(z1),solid:'posage:'+A.id,posage:A.id,sig:R.sig};
  if(!faoStockValid(st))return null;
  job.stock=st;
  faoBpMeshIn(job,R);
  return st;
}
function faoStockMeshOf(setup){
  // Maillage du brut (repère du posage) : corps choisi comme brut, ou résultat d'un posage
  if(!setup)return null;
  if(faoStockShape(setup)==='posage'){
    const A=faoBpSrc(setup);if(!A)return null;
    const R=faoBpResult(A);
    return R?faoBpMeshIn(setup,R):null;
  }
  const id=faoStockBodyId(setup);
  return id!=null?faoFaceMesh(setup,[{b:id,all:1}]):null;
}
function faoBpSyncAll(){
  // Bruts « résultat d'un posage » remis à jour (sources d'abord) — instantané quand rien
  // n'a changé dans les parcours en mémoire du posage source
  try{
    const L=faoBpOrder((faoRoot().setups||[]).filter(function(s){return s&&s.stockShape==='posage';}));
    L.forEach(function(s){ try{ faoRegenOn(s,function(){ return faoStock(); }); }catch(e){} });
  }catch(e){}
}
function faoBpInfo(setup){
  // ligne de la fiche du posage
  const A=faoBpSrc(setup);
  if(!A)return {err:'Posage source introuvable : choisissez-en un.'};
  const R=faoBpMemo.get(A.id);
  let manque=0;
  try{ faoOpsSeq(A).forEach(function(E){ const h=faoOpMovesHit(E.op); if(!(h&&Array.isArray(h.mv))||E.op.stale===true)manque++; }); }catch(e){}
  return {nom:A.name||A.id,n:R?R.n:0,ms:R?R.ms:0,pas:R?R.pas:0,manque:manque,vide:!(R&&R.mesh)};
}
function faoBpPreviewMesh(setup){
  // brut transparent de la vue du posage (src/89-fao-posage-repere.js)
  const m=faoStockMeshOf(setup);if(!m||typeof THREE==='undefined')return null;
  const pos=new Float32Array(m.t.length*9);let o=0;
  m.t.forEach(function(t){for(let a=0;a<3;a++){const p=m.v[t[a]];pos[o++]=p[0];pos[o++]=p[1];pos[o++]=p[2];}});
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  try{geo.computeVertexNormals();}catch(e){}
  const mat=new THREE.MeshBasicMaterial({color:0xffb340,transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide});
  const me=new THREE.Mesh(geo,mat);me.raycast=function(){};me.renderOrder=5;me.userData.faoStock=true;
  return me;
}
async function faoBpSourcesFirst(cur){
  // « Tout régénérer » : les posages dont dépend le brut du posage affiché sont calculés avant
  // lui (le plus lointain d'abord), puis son brut est remis à jour
  const chain=[],vus=new Set();let s=faoBpSrc(cur);
  while(s&&!vus.has(s.id)){vus.add(s.id);chain.unshift(s);s=faoBpSrc(s);}
  for(let c=0;c<chain.length;c++){
    const A=chain[c],ops=faoRegenOpsOf(A);
    if(A.stockShape==='posage')faoRegenOn(A,function(){ return faoStock(); });
    for(let i=0;i<ops.length;i++){
      try{ if(typeof faceEl!=='undefined'&&faceEl)faceEl.textContent='FAO : posage « '+(A.name||A.id)+' » (brut du posage affiché), génération '+(i+1)+'/'+ops.length+'…'; }catch(e){}
      faoRegenOn(A,function(){ faoOpMoves(ops[i],A); });
      try{ faoRegenTick(); }catch(e){}
      await faoYieldUI();
    }
  }
  if(chain.length)faoRegenOn(cur,function(){ return faoStock(); });
}
