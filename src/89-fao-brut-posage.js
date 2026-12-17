/* ============ FAO : BRUT = RÉSULTAT D'UN POSAGE (V1.6.1) ============
   Demande de Fred (05/12) : « Brut de Posage -> peut être la résultante d'un posage de son choix ».
   Forme du brut « Résultat d'un posage » (setup.stockShape='posage', setup.stockFrom = id du posage
   source) : la matière laissée par TOUTES les opérations actives du posage source (répétitions
   développées, dans l'ordre d'usinage), dans la position de ce posage — pièce retournée comprise.

   MÉTHODE
   · Repère du posage SOURCE, sur la boîte de son brut —
     la forme de départ de son brut (boîte, cylindre, corps, ou lui-même résultat d'un posage :
     maillage lu par le dessus ET le dessous, une face déjà usinée de l'autre côté est gardée).
   · V1.8.28 : parcours des opérations rejoués par le moteur « Lisse » de la simulation (champ de
     distance 3D, src/88-fao-78-moteurs-volume.js) — taille sur la carte graphique (même calcul que la
     simulation, champ relu ensuite), repli sur le processeur. Forme réelle des outils (pointes, 3 tailles,
     fraises à fileter), 3+2 et contre-dépouilles exacts. Les parcours sont ceux EN MÉMOIRE (même
     périmés) : rien n'est recalculé en cachette, sauf une opération qui n'en a jamais eu.
   · Maillage FERMÉ lissé (« surface nets » sur tout le champ, sommets partagés) dans le repère monde,
     puis dans le repère du posage qui l'utilise : ce maillage est le brut, exactement comme un corps
     choisi comme brut (faoStockMeshOf : dessus du brut des parcours, simulation, contrôle des rapides).
     Avant (V1.6.1) : grille de colonnes vue du dessus, pas ≥ 0,5 mm — parois en pente d'une maille,
     contours en escalier, matière gardée sous une poche 3+2.
   · Empreinte (sig) = brut du source + repère + clés des parcours lus : elle entre dans le brut
     du posage (job.stock.sig), donc dans la clé de ses parcours — régénérer le posage source
     met ce posage « à régénérer ». */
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
    const parts=['lisse1',JSON.stringify(s),faoFrameSig(A),srcSig]; // V1.8.28 : moteur « Lisse »
    L.forEach(function(E,i){ parts.push(faoBpHash(ML[i].key)+(E.xf?'@'+JSON.stringify(E.xf):'')); });
    const sig=faoBpHash(parts.join('#'));
    const memo=faoBpMemo.get(A.id);
    if(memo&&memo.sig===sig)return memo;
    // V1.8.28 : matière taillée par le moteur « Lisse » de la simulation (champ de distance 3D),
    // sur la carte graphique quand elle le permet — la même forme que la fin de la simulation
    // brut du source lui-même « résultat d'un posage » : son champ, relu dans ce repère (rapide, sans écart)
    let srcMesh=null,srcField=null;
    if(s.solid!=null&&faoStockShape(A)==='posage'){ try{ srcField=faoBpFieldFor(A); }catch(e){ srcField=null; } }
    if(s.solid!=null&&!srcField){ try{ srcMesh=faoStockMeshOf(A); }catch(e){ srcMesh=null; } }
    const R=faoBpSdfCarve(s,srcMesh,srcField,L,ML,A);
    const mesh=R.mesh?faoBpMeshW(R.mesh,FA):null,p=R.p,nOps=R.n;
    const out={sig:sig,mesh:mesh,n:nOps,ms:Date.now()-t0,pas:+p.toFixed(3),from:A.id,gpu:!!R.gpu,
      field:R.S?{F:R.S.F,lo:R.S.lo,n:R.S.n,p:R.S.p,TR:R.S.TR,FA:FA}:null};
    faoBpMemo.set(A.id,out);
    return out;
  }finally{ faoBpBusy.delete(A.id); }
}
// V1.8.28 (Fred : « le rendu du brut restant est dégradé […] proche du brut restant de l'usinage, lisse
// et de qualité », puis « via la carte ») : la grille de colonnes (pas ≥ 0,5 mm, parois en pente d'une
// maille, contours en escalier, matière gardée sous les poches 3+2) est remplacée par le moteur « Lisse ».
const FAO_BP_SDF_GPU=8e6;  // échantillons du champ taillé sur la carte graphique
const FAO_BP_SDF_CPU=2e6;  // … sur le processeur (pas de WebGL2 : tests, poste sans carte adaptée)
let faoBpNoGpu=false;      // essais : forcer le processeur
function faoBpGpuOk(){
  if(faoBpNoGpu)return false;
  try{ return typeof THREE!=='undefined'&&typeof renderer!=='undefined'&&!!renderer&&faoSdfCSupported(); }catch(e){ return false; }
}
function faoBpPas(s,gpu){
  const X=+s.x1-+s.x0,Y=+s.y1-+s.y0,Z=+s.z1-+s.z0;
  return Math.max(0.05,Math.cbrt((X+0.8)*(Y+0.8)*(Z+0.8)/(gpu?FAO_BP_SDF_GPU:FAO_BP_SDF_CPU)));
}
function faoBpSdfCarve(s,srcMesh,srcField,L,ML,A){
  // Brut du posage A (repère de A) taillé par toutes ses opérations → {mesh (repère de A), p, n, gpu}
  let gpu=faoBpGpuOk();
  const p=faoBpPas(s,gpu);
  // brut de départ : boîte, cylindre, ou maillage (corps ou résultat d'un posage, lu dessus ET dessous)
  const st=Object.assign({},s);
  if(srcField)st._field=srcField;else if(srcMesh)st._mesh=srcMesh;else st.solid=null;
  const S=faoSdfCreate(st,p),E={kind:'sdf',D:S,p:p,stock:st};
  if(gpu){ try{ faoSdfCInit(E); }catch(e){ gpu=false; faoSdfCFree(E); } }
  const NQ=FAO_SDFC_N*150000; // instances en attente avant un passage sur la carte
  const cut=gpu
    ?function(a,b,r,cr,tp,ax){ faoSdfCQueue(E,a,b,r,cr,tp,ax,0); if(E.sc.q.length>NQ)faoSdfCFlush(E); }
    :function(a,b,r,cr,tp,ax){ faoEngCarve(S,a,b,r,cr,tp,ax); };
  let nOps=0;
  try{
    L.forEach(function(E2,i){
      const q=E2.op;
      const t=faoToolById(A,q.toolId);if(!t)return;
      const r=faoToolBodyD(t)/2;if(!(r>0))return;
      // forme réelle de l'outil, comme la simulation : pointe de foret, disque d'une 3 tailles, dents d'une fraise à fileter
      const cr=faoToolEffCr(t),tp=faoToolTipProfile(t)||faoToolSlotTp(t)||faoToolThTp(t);
      let mv=null;
      // repère propre (3+2) : le parcours en mémoire est dans le repère de l'OPÉRATION (faoOpMovesTry) —
      // ramené dans celui du posage avant d'être rejoué, sinon la matière est creusée au mauvais endroit
      let fq=null;
      try{ fq=faoOpFrame(A,q); }catch(e){ fq=null; }
      try{ mv=ML[i].mv?faoXfMoves(fq?faoMovesOpToPos(ML[i].mv,fq):ML[i].mv,E2.xf):null; }catch(e){ mv=null; }
      if(!mv||!mv.length)return;
      let Ax=[0,0,1];
      if(fq)Ax=fq.rel.Z.slice();
      const la=Math.hypot(Ax[0],Ax[1],Ax[2])||1;Ax=[Ax[0]/la,Ax[1]/la,Ax[2]/la];
      nOps++;
      const P=function(c){return {x:c[0],y:c[1],z:c[2]};};
      let pv=null;
      for(let k=0;k<mv.length;k++){
        const m=mv[k];if(!m||!isFinite(+m.x))continue;
        const b=[+m.x,+m.y,+m.z];
        if(pv&&!m.r){
          let last=pv;
          if(m.arc){ try{ (faoArcSegs({x:pv[0],y:pv[1],z:pv[2]},m)||[]).forEach(function(c){ cut(P(last),P(c),r,cr,tp,Ax); last=c; }); }catch(e){} }
          cut(P(last),P(b),r,cr,tp,Ax);
        }
        pv=b;
      }
    });
    if(gpu){ faoSdfCFlush(E); S.F=faoSdfCRead(E); }
  }finally{ if(gpu)faoSdfCFree(E); }
  return {mesh:faoBpSdfMesh(S),p:p,n:nOps,gpu:gpu,S:S};
}
function faoBpFieldFor(setup){
  // champ du brut « résultat d'un posage » de `setup` (distance signée, < 0 dans la matière), lu dans le
  // repère de `setup` : (x, y, z) → valeur ; hors du champ → vide. Repères rigides : une seule application affine.
  const A=faoBpSrc(setup);if(!A)return null;
  const R=faoBpResult(A);const G=R&&R.field;if(!G||!G.F)return null;
  const FB=faoFrame(setup),FA=G.FA;
  const f=function(P){const w=FB.id?P:faoToW(FB,P);return FA.id?w:faoToF(FA,w);};
  const o=f([0,0,0]),ex=f([1,0,0]),ey=f([0,1,0]),ez=f([0,0,1]);
  const m=[ex[0]-o[0],ey[0]-o[0],ez[0]-o[0],ex[1]-o[1],ey[1]-o[1],ez[1]-o[1],ex[2]-o[2],ey[2]-o[2],ez[2]-o[2]];
  const F=G.F,lo=G.lo,n=G.n,p=G.p,TR=G.TR,n0=n[0],n01=n[0]*n[1];
  return function(x,y,z){
    const u=(o[0]+m[0]*x+m[1]*y+m[2]*z-lo[0])/p,v=(o[1]+m[3]*x+m[4]*y+m[5]*z-lo[1])/p,w=(o[2]+m[6]*x+m[7]*y+m[8]*z-lo[2])/p;
    if(!(u>=0&&v>=0&&w>=0&&u<=n[0]-1&&v<=n[1]-1&&w<=n[2]-1))return TR;
    const i=Math.min(n[0]-2,u|0),j=Math.min(n[1]-2,v|0),k=Math.min(n[2]-2,w|0),a=u-i,b=v-j,c=w-k,q=k*n01+j*n0+i;
    const c00=F[q]+(F[q+1]-F[q])*a,c10=F[q+n0]+(F[q+n0+1]-F[q+n0])*a,c01=F[q+n01]+(F[q+n01+1]-F[q+n01])*a,c11=F[q+n01+n0]+(F[q+n01+n0+1]-F[q+n01+n0])*a;
    const c0=c00+(c10-c00)*b,c1=c01+(c11-c01)*b;
    return c0+(c1-c0)*c;
  };
}
function faoBpSdfMesh(S){
  // « surface nets » sur tout le champ, blocs cousus : maillage fermé {v, t} (sommets partagés)
  const acc={vmap:new Map(),pos:[],nrm:[],idx:[]};
  for(let c=0;c<S.nch[2];c++)for(let b=0;b<S.nch[1];b++)for(let a=0;a<S.nch[0];a++)faoSdfChunk(S,a,b,c,acc);
  if(!acc.idx.length)return null;
  const P=acc.pos,I=acc.idx,v=new Array(P.length/3),t=new Array(I.length/3);
  for(let i=0;i<v.length;i++)v[i]=[P[i*3],P[i*3+1],P[i*3+2]];
  for(let i=0;i<t.length;i++)t[i]=[I[i*3],I[i*3+1],I[i*3+2]];
  return {v:v,t:t};
}
function faoBpMeshW(m,FA){
  // repère du posage source → repère monde
  return FA.id?m:{v:m.v.map(function(p){return faoToW(FA,p);}),t:m.t};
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
  return {nom:A.name||A.id,n:R?R.n:0,ms:R?R.ms:0,pas:R?R.pas:0,gpu:!!(R&&R.gpu),manque:manque,vide:!(R&&R.mesh)};
}
function faoBpPreviewMesh(setup){
  // brut transparent de la vue du posage (src/89-fao-posage-repere.js)
  const m=faoStockMeshOf(setup);if(!m||typeof THREE==='undefined')return null;
  // V1.8.28 : sommets partagés (maillage du moteur « Lisse ») ; voile repoussé derrière une surface
  // confondue (matière de la simulation) : plus de rayures où les deux se disputaient la profondeur
  const pos=new Float32Array(m.v.length*3);
  m.v.forEach(function(p,i){pos[i*3]=p[0];pos[i*3+1]=p[1];pos[i*3+2]=p[2];});
  const idx=(m.v.length>65535?new Uint32Array(m.t.length*3):new Uint16Array(m.t.length*3));
  m.t.forEach(function(t,i){idx[i*3]=t[0];idx[i*3+1]=t[1];idx[i*3+2]=t[2];});
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setIndex(new THREE.BufferAttribute(idx,1));
  const mat=new THREE.MeshBasicMaterial({color:0xffb340,transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:4});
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
