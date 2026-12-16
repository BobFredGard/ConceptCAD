/* ---------- V1.8.17 : un COMPOSANT depuis une pièce d'un STEP importé ----------
   Fred, 16/12 (un vérin importé, deux pièces dans le même STEP) : « j'aimerais pouvoir prendre un STEP d'un import
   et créer un sous-composant pour pouvoir y mettre des contraintes ». Clic droit sur une pièce ou un sous-ensemble du
   STEP → « 🧩 Créer un sous-composant » : elle quitte l'import et devient un composant, enfant de celui qui porte le
   STEP, posé à la même place (rien ne bouge) ; on arrive en mode Assembler, la pièce choisie, prête pour 🧲 Relations.
   - Le fichier STEP est partagé en deux (90-34 : importDefPreparer, sans relecture le plus souvent) : la pièce dans
     le composant neuf, le reste dans l'import. Un côté qu'on ne sait pas séparer dans le fichier (solides d'une même
     pièce, sous-ensemble posé ailleurs en entier, structure non reconnue) garde le fichier entier, pièces de l'autre
     côté supprimées « temporairement » (f.delOcc, V1.3.40).
   - Les déplacements et échelles du corps (bmove, bscale) sont recopiés : mêmes coordonnées des deux côtés.
   - Ce qui visait la pièce à travers le composant (relations, liaisons, arêtes projetées, « jusqu'à »… des autres
     pièces) la vise désormais dans son sous-composant : chaque référence est cherchée sur les deux moitiés, et n'est
     renvoyée que si la face (l'arête, le sommet) n'existe à l'identique que sur la pièce sortie.
   - Les faces d'un STEP sont nommées par leur rang (« im_3/~12 », 20-05) : retirer une pièce décale les rangs. Les
     noms cités sont traduits (importDefNoms), sinon une référence serait partie sur une autre face.
   Une seule étape d'annulation (46 : asmPush, documents compris). */
const IMPORT_COMP_AIDE='La sort du STEP et en fait un composant, enfant de celui-ci, à la même place : elle peut alors recevoir des relations et des liaisons (Ctrl+Z pour annuler)';
function importPieceComposable(fid){
  const R=importFeatFind(fid),f=R&&R.f;
  return !!(f&&f.src&&f.src.fmt==='step'&&!f.derive&&!f.repeatId);
}

/* ── V1.8.19 : la DERNIÈRE pièce d'un STEP ──
   Fred, 16/12 (vérin, piston sorti en sous-composant) : « où est passé le corps du vérin ? […] dans l'arbre ? Il
   est où ? » — un STEP réduit à une pièce n'a plus d'arborescence (impOcc absent) : le corps restait sous le seul nom
   du fichier, introuvable, et absent du mode Assembler. Il a maintenant sa ligne 🧊, sous son nom (f.piece1, noté au
   partage ; à défaut le nom de la fonction), en Modéliser comme en Assembler ; clic droit → « 🧩 Créer un
   sous-composant » : « pour que je puisse le transformer en composant aussi ». Il n'y a plus rien à partager : le
   corps qui porte l'import devient un composant (48 : asmCmdFromBodies), nommé comme la pièce. */
function importPieceSeule(f){
  // nom de l'unique pièce d'un STEP sans arborescence, ou null (montrée dans un assemblage, ou après un partage)
  if(!f||f.type!=='import'||!importPieceComposable(f.id)||f.visible===false)return null;
  if(typeof importTreeOf==='function'&&importTreeOf(f))return null;
  const e=importGeom.get(f.id),m=f._mesh||(e&&e.mesh);if(!m||importDefOcc({mesh:m}))return null; // lu, d'une seule pièce
  if(!f.piece1&&!(typeof asm!=='undefined'&&asm&&asm.comps.length>1))return null;
  if(!f.piece1&&f._piece1===undefined){ // partagé avant V1.8.19 : le nom du produit, lu dans le fichier rangé
    const u8=f.src&&importSrc.get(f.src.key);f._piece1=u8?importStepNomPiece(u8):undefined;}
  return String(f.piece1||f._piece1||f.name);
}
function importStepNomPiece(u8){
  // nom de l'unique pièce (produit qui n'en contient pas d'autre) d'un STEP, ou null
  if(!u8||u8.length>3e7)return null;
  let t='';try{t=new TextDecoder('latin1').decode(u8);}catch(e){return null;}
  const P={},F={},D={},rel=new Set(),usage={},re=/#(\d+)\s*=\s*([A-Z_0-9]+)\s*\(([\s\S]*?)\)\s*;/g,ref=s=>(s.match(/#\d+/g)||[]).map(x=>x.slice(1));
  for(let m;(m=re.exec(t));){
    const ty=m[2],a=m[3];
    if(ty==='PRODUCT'){const q=/'((?:[^']|'')*)'/.exec(a);if(q)P[m[1]]=q[1].replace(/''/g,"'");}
    else if(ty.indexOf('PRODUCT_DEFINITION_FORMATION')===0){const r=ref(a);if(r[0])F[m[1]]=r[0];}
    else if(ty==='PRODUCT_DEFINITION'){const r=ref(a);if(r[0])D[m[1]]=r[0];}
    else if(ty==='NEXT_ASSEMBLY_USAGE_OCCURRENCE'){const r=ref(a);if(r[0])rel.add(r[0]);
      // le nom de l'occurrence d'abord, comme l'arborescence (importStepTree)
      const q=a.match(/'((?:[^']|'')*)'/g)||[],n=q[1]&&q[1].slice(1,-1).replace(/''/g,"'");if(r[1]&&n)usage[r[1]]=n;}
  }
  const N=[...new Set(Object.keys(D).filter(d=>!rel.has(d)).map(d=>usage[d]||P[F[D[d]]]).filter(Boolean))];
  return N.length===1?N[0]:null;
}
function importPieceSeuleRow(L,f,lvl,path){
  // la ligne 🧊 de la dernière pièce ; path : instance du composant qui porte le STEP
  const nm=importPieceSeule(f);if(!nm)return false;
  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  // déjà un composant à elle seule (le piston sorti) : rien à en faire de plus
  const C=asm&&asm.comps.find(c=>c&&c.doc&&(c.doc.features||[]).includes(f)),D=C&&C.doc;
  const seul=!!(C&&C.id!==asm.root&&!(C.occ||[]).length&&(D.features||[]).every(g=>g===f||(g&&g.type!=='import'&&g.body===f.body))&&!(D.sketches||[]).length);
  L.push({lvl,cls:'tnode',title:'Pièce du STEP « '+f.name+' »'+(seul?' · c’est déjà un composant à elle seule':' · clic droit = en faire un composant'),
    html:'<span class="tri"></span><span>🧊</span><span class="nm">'+esc(nm)+'</span>',
    on:{ctx:e=>{if(seul)return;try{mfPop({getBoundingClientRect:()=>({left:e.clientX,right:e.clientX+200,top:e.clientY-6,bottom:e.clientY-6,width:200,height:0})},
      [{html:'🧩 Créer un sous-composant',fn:()=>importStepEnComposant(f.id,path)}]);}catch(err){}}}});
  return true;
}
function importStepEnComposant(fid,path){
  // le corps qui porte le STEP (une seule pièce) devient un composant, nommé comme la pièce
  const R0=importFeatFind(fid);if(!R0)return null;
  const P=Array.isArray(path)?path.slice():asm?asm.path.slice():[];
  const faire=()=>{
    const R=importFeatFind(fid);if(!R||R.c){try{faceEl.textContent='Modélisez d’abord le composant qui porte le STEP.';}catch(e){}return null;}
    const f=R.f,B=doc.bodies||[],bid=B.some(b=>b.id===f.body)?f.body:(B[0]&&B[0].id);if(!bid)return null;
    const nm=importCompNom(importPieceSeule(f)||f.piece1||f.name);
    let col=null;try{col=bodyColorOf(bid);}catch(e){}
    const r=asmCmdFromBodies([bid]),m=r&&r.made&&r.made[0];if(!m)return null;
    m.comp.name=nm;m.comp.doc.name=nm;m.occ.name=nm+':1';
    // comme le piston sorti (importPieceComposant) : le corps prend le nom de la pièce et garde sa couleur
    {const b=(m.comp.doc.bodies||[])[0];if(b){b.name=nm;if(col>0&&!(b.color>0))b.color=col;}}
    try{asmBuildSnapshots();asmNotify();renderTree();}catch(e){}
    try{asmShow(asm.path.slice(),'asm',m.occ.id);asmNotify();}catch(e){}
    try{faceEl.textContent='🧩 « '+nm+' » est un composant, à la même place : 🧲 Relations… ou 🔗 pour le contraindre  —  Ctrl+Z pour annuler.';}catch(e){}
    return m;
  };
  if(R0.c||asmMode==='asm'){asmOuvrir(P,faire);return null;}
  return faire();
}

/* ── noms de faces d'un import : rang → nouveau nom ── */
function importDefNoms(fid,brep,cotes){
  // cotes : [{fid, nouv, ici}] — nouv[occurrence] ≥ 0 : la pièce est dans le fichier de ce côté ; ici (Set, facultatif) :
  // pièces qu'on y voit (les autres y sont supprimées temporairement). → fonction (texte → texte traduit).
  const Q=importFacesRangs(brep),O=importStepOcc(brep,true);if(!Q||!O)return null;
  const occ=new Array(Q.ordre.length).fill(-1),E=occt.TopAbs_ShapeEnum;let m=null,ex=null;
  try{
    m=nomsCarteFaces(brep);ex=new occt.TopExp_Explorer_2(brep,E.TopAbs_FACE,E.TopAbs_SHAPE);
    for(let k=0;ex.More();ex.Next(),k++){const j=occAvec(ex.Current(),x=>m.FindIndex(x));if(j>0)occ[j-1]=O.faceOcc[k];}
  }finally{try{if(ex)ex.delete();}catch(e){}try{if(m)m.delete();}catch(e){}}
  const n=cotes.map(()=>0),nom=Q.ordre.map(i=>{let r=null;
    cotes.forEach((q,k)=>{if(!(q.nouv[occ[i]]>=0))return;const x=q.fid+'/~'+(++n[k]);if(!r&&(!q.ici||q.ici.has(occ[i])))r=x;});
    return r||fid+'/~0';}); // face partie : un nom que rien ne porte
  const re=new RegExp(fid.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'/~(\\d+)','g');
  return t=>t.replace(re,(x,k)=>nom[+k-1]||x);
}
function importDefNomsDans(o,fid,tr){
  // Traduit en place les noms cités par o (sans les transitoires « _… ») ; vrai si quelque chose a changé
  const cle=fid+'/~';let n=0;
  const va=v=>{
    if(typeof v==='string'){if(v.indexOf(cle)<0)return v;const w=tr?tr(v):v;n++;return w;}
    if(!v||typeof v!=='object'||ArrayBuffer.isView(v))return v;
    if(Array.isArray(v)){if(typeof v[0]!=='number')for(let i=0;i<v.length;i++){const w=va(v[i]);if(tr)v[i]=w;}return v;}
    Object.keys(v).forEach(k=>{if(k[0]==='_')return;const w=va(v[k]);if(tr){if(w!==v[k])v[k]=w;if(k.indexOf(cle)>=0){const k2=tr(k);if(k2!==k){v[k2]=v[k];delete v[k];}}}else if(k.indexOf(cle)>=0)n++;});
    return v;
  };
  va(o);return n>0;
}

/* ── références des autres pièces vers le composant C : [{comp (document qui la porte, ou null), x, t, v}] ── */
function importCompRefs(C){
  const out=[];if(!asm)return out;
  const rel=(base,x)=>{const r=x&&Array.isArray(x.path)?asmPathFrame(base,x.path):null;return !!r&&r.comp===C.id;};
  asm.comps.forEach(W=>(W.occ||[]).forEach(o=>{
    const a=o.align;
    if(a){if(a.src&&a.src.sn&&rel(o.comp,a.src))out.push({comp:null,x:a.src,t:'f',v:[a.src.sn.f]});
      if(a.dst&&a.dst.sn&&rel(W.id,a.dst))out.push({comp:null,x:a.dst,t:'f',v:[a.dst.sn.f]});}
    (Array.isArray(o.cons)?o.cons:[]).forEach(k=>[[o.comp,k.a],[W.id,k.b]].forEach(([base,x])=>{
      if(!x||!rel(base,x))return;
      if(x.f)out.push({comp:null,x,t:'f',v:x.f2?[x.f,x.f2]:[x.f]});else if(x.e)out.push({comp:null,x,t:'e',v:x.e});else if(x.v)out.push({comp:null,x,t:'v',v:x.v});}));
  }));
  const abs=x=>x&&Array.isArray(x.path)&&x.path.length&&asmPathComp(x.path)===C.id;
  asm.comps.forEach(W=>{const d=W.doc;if(!d||W===C)return;
    (d.cgeo||[]).forEach(el=>(el&&el.refs||[]).forEach(r=>{if(r&&(r.k==='xf'||r.k==='xe')&&abs(r))out.push({comp:W,x:r,t:r.k,v:r});}));
    (d.features||[]).forEach(f=>asmUptoRefs(f).forEach(r=>{if(abs(r))out.push({comp:W,x:r,t:r.k,v:r});}));
    (d.sketches||[]).forEach(s=>(s.entities||[]).forEach(e=>{if(!e||!abs(e.ext))return;
      // milieu de l'arête projetée, ramené dans le composant visé
      let p=null;try{const F=e.srcMid&&asmSkXf(asmSkExtCtx(e.ext,W.id),e.ext.path);if(F)p=asmApply(asmInverse(F),e.srcMid);}catch(err){}
      if(p)out.push({comp:W,x:e.ext,t:'m',v:p});}));
  });
  return out;
}
function importCompGeo(brep,V,moves){
  // Ce qu'on peut viser sur les pièces V du STEP (coordonnées du composant), lu à la demande. libere() à la fin.
  let sh=null,S=null,F=null,A=null;
  const forme=()=>{if(sh)return sh;sh=importOccShape(brep,i=>V.has(i));
    moves.forEach(f=>{if(f.visible===false)return;sh=(f.type==='bscale'?occApplyBodyScale(sh,f):occApplyBodyMove(sh,f)).shape;});return sh;};
  const pres=(a,b,t)=>!!a&&!!b&&Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<(t||0.01),snap=()=>S||(S=asmSnapExtract([forme()]));
  const faces=()=>F||(F=asmSkFacesDe(forme(),[],40000)),aretes=()=>A||(A=asmSkAretesDe(forme(),undefined,0)||[]);
  const par=(a,b)=>!!a&&!!b&&Math.abs(asmV.dot(a,b))>0.999;
  return {
    a:r=>{ // la cible de la référence est-elle là, à l'identique ?
      const v=r.v;
      if(r.t==='f')return v.every(f=>f&&snap().faces.some(x=>{const q=asmSnapRang(x,f,null);return !!q&&q.g===0;}));
      if(r.t==='v')return snap().verts.some(p=>pres(p,v));
      if(r.t==='e')return snap().edges.some(x=>x.k===v.k&&(v.k==='line'?pres(x.m,v.m)&&par(x.d,v.d):pres(x.c,v.c)&&par(x.n,v.n)&&Math.abs(x.r-v.r)<1e-3));
      if(r.t==='xf'){const L=v.loc||{};return faces().some(x=>L.plane&&x.plane?pres(x.plane.o,L.plane.o)&&par(x.plane.n,L.plane.n):!!(L.axis&&x.axis)&&pres(x.axis.o,L.axis.o)&&par(x.axis.d,L.axis.d));}
      const p=r.t==='m'?v:v.pos;
      return aretes().some(x=>pres(x.mid||x.pts[Math.floor(x.pts.length/2)],p,0.02));
    },
    libere:()=>{try{if(sh)sh.delete();}catch(e){}sh=null;}
  };
}

/* ── les deux côtés ── */
async function importCompCote(u8,e,cles,P,ix){
  // Table de l'import sans les pièces P : fichier réduit, sinon le même fichier (P supprimées temporairement)
  let N=null;
  if(cles)try{
    N=await importDefPreparer(u8,e,cles,P,ix);
    if(N&&([...P].every(i=>N.C.nouv[i]>=0)||!importCompPareil(e,N))){try{N.e.brep.delete();}catch(err){}N=null;}
  }catch(err){try{console.warn('[STEP] fichier non partagé : '+((err&&err.message)||err));}catch(x){}N=null;}
  return N;
}
function importCompPareil(e,N){
  // Fichier relu : chaque pièce gardée a les mêmes faces, à la même place (sans relecture : mêmes formes, rien à voir)
  if(N.rapide)return true;
  const O=importDefOcc(e),O2=importDefOcc(N.e);if(!O)return false;
  const B=(x,f)=>{const g=x.faoGeo||x.mesh.geometry,p=(g.userData&&g.userData.impPos0)||g.attributes.position.array,R=[];
    ((g.userData&&g.userData.occGroups)||[]).forEach(r=>{const o=f(r.f),b=R[o]||(R[o]=[0,1e9,1e9,1e9,-1e9,-1e9,-1e9]);b[0]++;
      for(let k=r.start*9,z=(r.start+r.count)*9;k<z;k++){const j=k%3;if(p[k]<b[1+j])b[1+j]=p[k];if(p[k]>b[4+j])b[4+j]=p[k];}});return R;};
  const A=B(e,f=>O.faceOcc[f]),Z=B(N.e,f=>O2?O2.faceOcc[f]:0);
  return Array.from(N.C.anc).every((i,j)=>i<0||!!(A[i]&&Z[j]&&A[i][0]===Z[j][0]&&A[i].every((v,k)=>!k||Math.abs(v-Z[j][k])<0.02)));
}
function importCompNom(name){
  // « Tige:1 » → « Tige » ; « Tige (2) » s'il y a déjà un composant de ce nom
  const b=String(name||'').replace(/:\d+$/,'').trim()||'Pièce de STEP',pris=new Set(asm?asm.comps.map(c=>c.name):[]);
  if(!pris.has(b))return b;
  for(let k=2;;k++)if(!pris.has(b+' ('+k+')'))return b+' ('+k+')';
}

/* ── commande ── occ : pièces choisies ; path : instance du composant qui porte le STEP (défaut : l'instance éditée) */
async function importPieceComposant(fid,occ,name,path){
  const dire=t=>{try{faceEl.textContent=t;}catch(e){}};
  if(typeof skEdit!=='undefined'&&skEdit){dire('Fermez d’abord l’esquisse.');return null;}
  const R=importFeatFind(fid);if(!R||!importPieceComposable(fid))return null;
  const f=R.f,d=R.d,e=importGeom.get(fid),O=importDefOcc(e);
  if(e&&e.brep&&!O)return importStepEnComposant(fid,path); // V1.8.19 : une seule pièce, rien à partager
  if(!e||!e.brep||!O){alert('Le STEP « '+f.name+' » n’est pas encore lu : réessayez dans un instant.');return null;}
  const del=importDelOf(f),V=new Set((occ||[]).filter(i=>i>=0&&i<O.nOcc&&!del.has(i)));if(!V.size)return null;
  const tous=[...Array(O.nOcc).keys()],reste=tous.filter(i=>!V.has(i)&&!del.has(i));
  if(!reste.length)return importStepEnComposant(fid,path); // V1.8.19 : tout le STEP (pièces supprimées mises à part)
  // fonctions qui travaillent sur ce corps : déplacements et échelles suivent, les autres restent à l'import
  const B=d.bodies||[],bid=B.some(b=>b.id===f.body)?f.body:(B[0]&&B[0].id),sur=g=>(B.some(b=>b.id===g.body)?g.body:B[0]&&B[0].id)===bid;
  const apres=(d.features||[]).slice(d.features.indexOf(f)+1),moves=apres.filter(g=>g&&sur(g)&&!g.repeatId&&(g.type==='bmove'||(g.type==='bscale'&&!g.copy)));
  const autres=apres.filter(g=>g&&!g.repeatId&&g.type!=='import'&&moves.indexOf(g)<0&&(sur(g)||(g.tools||[]).indexOf(bid)>=0));
  if(autres.length&&!confirm('Ce corps porte aussi : '+autres.slice(0,6).map(g=>'« '+g.name+' »').join(', ')+(autres.length>6?'…':'')
    +'.\nCes fonctions restent sur « '+f.name+' » : la pièce sortie du STEP n’en gardera pas la trace.\nContinuer ?'))return null;
  try{regenUiShow('Sous-composant : partage du STEP…');await regenFrame();}catch(err){}
  const Pc=new Set(tous.filter(i=>!V.has(i))),G=[];let N=null,M=null,pose=false,fini=false;
  try{
    /* 1. tout ce qui est long ou peut échouer, avant de toucher au document */
    const u8=await importSrcGet(f.src.key);if(!u8)throw new Error('source du STEP introuvable');
    const cles=importDefCles(u8,e.brep),ix=cles?await importDefIndex(u8):null;
    N=await importCompCote(u8,e,cles,V,ix);   // l'import, sans la pièce
    M=await importCompCote(u8,e,cles,Pc,ix);  // la pièce seule
    const entier=()=>({u8,key:f.src.key,e:null,C:{nouv:Int32Array.from(tous),anc:Int32Array.from(tous)}});
    if(!N)N=Object.assign(entier(),{e});
    if(!M){M=entier();M.e=importEntryDup(e);if(!M.e)throw new Error('copie du solide impossible');M.e.srcKey=f.src.key;}
    const vu=importFeatFind(fid);
    if(!vu||vu.f!==f||importGeom.get(fid)!==e)throw new Error('la pièce a changé pendant le calcul');
    if(N.e!==e)await importSrcPut(N.key,N.u8);
    if(M.key!==f.src.key)await importSrcPut(M.key,M.u8);
    asmEnsure();asmSync();
    const C=asm.comps.find(c=>c.doc===d);if(!C)throw new Error('composant introuvable');
    const ou=Array.isArray(path)&&asmPathComp(path)===C.id?path.slice():asmPathComp(asm.path)===C.id?asm.path.slice():asmFirstPath(C.id)||[];
    const gid=uid('im'),nm=importCompNom(name);
    // références des autres vers la pièce sortie, noms de faces cités
    G.push(importCompGeo(e.brep,V,moves),importCompGeo(e.brep,new Set(reste),moves));
    const suivent=importCompRefs(C).filter(r=>G[0].a(r)&&!G[1].a(r));
    const cites=asm.comps.filter(c=>importDefNomsDans(c.doc,fid,null)||importDefNomsDans(c.occ,fid,null));
    const tr=cites.length?importDefNoms(fid,e.brep,[{fid,nouv:N.C.nouv,ici:new Set(tous.filter(i=>!V.has(i)))},{fid:gid,nouv:M.C.nouv,ici:V}]):null;
    /* 2. une seule étape d'annulation, documents touchés compris */
    const docs=new Set([C.id]);suivent.forEach(r=>{if(r.comp)docs.add(r.comp.id);});if(tr)cites.forEach(c=>docs.add(c.id));
    asmPush('sous-composant « '+nm+' » depuis un STEP',[...docs]);pose=true;
    // le composant neuf : la pièce, son corps (mêmes réglages), les mêmes déplacements
    const cl=o=>JSON.parse(JSON.stringify(o,(k,v)=>k&&k[0]==='_'?undefined:v)),be=B.find(b=>b.id===bid)||{};
    const c={id:uid('cp'),kind:'comp',name:nm,doc:asmEmptyDoc(nm),occ:[],link:null};
    {const L=asmLinkOwner(C);if(L)c.of=L.id;} // dans un composant lié : il en fait partie
    const cd=c.doc,o=asmNewOccObj(c.id,nm+':1');
    cd.bodies=[Object.assign(cl(be),{id:'b1',name:nm,color:importDefCoulBase(d,f)})];cd.bodySeq=2;cd.activeBody='b1';
    const g=Object.assign(cl(f),{id:gid,name:nm,body:'b1',src:{fmt:'step',key:M.key,size:M.u8.length,file:nm+'.step'}});delete g.srcV;
    if([...V].every(i=>(f.hidOcc||[]).includes(i))){o.visible=false;delete g.hidOcc;} // pièce masquée : composant masqué
    if(d.bodyVis&&d.bodyVis[bid]===false)o.visible=false;
    importDefRenumCoul(cd,g,e,M.e,M.C,Pc);
    cd.features=[g].concat(moves.map(m=>Object.assign(cl(m),{id:uid('bm'),body:'b1'})));
    importDefTable(g,M.e);
    // l'import, sans elle
    if(N.e!==e){importDefEmpiler(fid,f.src.key,e);importDefEmpiler(fid,N.key,N.e);importDefPoser(d,f,e,N,V);}
    else importDefRenumCoul(d,f,e,e,N.C,V);
    // V1.8.19 : un côté réduit à une pièce perd son arborescence : son nom est gardé pour la ligne 🧊 de l'arbre
    {const feuille=i=>{const q=[O.tree];while(q.length){const n=q.shift();if(!n)continue;if(!(n.k||[]).length&&(n.o||[]).length===1&&n.o[0]===i)return n.n;q.push(...(n.k||[]));}return null;};
      if(reste.length===1&&!importDefOcc(N.e)){const n=feuille(reste[0]);if(n)f.piece1=n;}
      if(V.size===1&&!importDefOcc(M.e)){const n=feuille([...V][0]);if(n)g.piece1=n;}}
    if(tr)cites.forEach(x=>{importDefNomsDans(x.doc,fid,tr);importDefNomsDans(x.occ,fid,tr);});
    asm.comps.push(c);C.occ.push(o);
    suivent.forEach(r=>{r.x.path=r.x.path.concat(o.id);});
    fini=true;
    /* 3. affichage : mode Assembler de C, la pièce choisie */
    try{
    if(C.doc===doc){sel={kind:null,id:null};treeSel=[];markDirty();builtVersion=-1;builtHash=null;try{rebuild();}catch(err){}}
    else C._stale=true;
    // rien n'a bougé : la vue non plus (chaque composant s'affiche dans son repère : caméra ramenée de l'ancien au nouveau)
    let vue=null;try{vue=camSnap();}catch(err){}const W0=asmWorld(asm.path)||asmFr0();
    asmShow(ou,'asm',o.id);
    if(vue)try{const W=asmCompose(asmInverse(asmWorld(asm.path)||asmFr0()),W0),pt=v=>new THREE.Vector3(...asmApply(W,[v.x,v.y,v.z])),z=pt(new THREE.Vector3());
      camera.position.copy(pt(vue.P));controls.target.copy(pt(vue.T));camera.up.copy(pt(vue.U).sub(z));controls.update();}catch(err){}
    asmNotify();
    }catch(err){console.error('[sous-composant] affichage',err);}
    dire('🧩 « '+nm+' » est un composant de « '+C.name+' », à la même place : 🧲 Relations… ou 🔗 pour le contraindre  —  Ctrl+Z pour annuler.');
    return {comp:c,occ:o,owner:C};
  }catch(err){
    if(pose&&!fini)try{asmUndo();}catch(x){} // arrêté en route : tout revient
    alert('Sous-composant impossible : '+((err&&err.message)||err)+'.\nRien n’a été modifié.');
    return null;
  }finally{
    G.forEach(x=>x.libere());
    try{regenUiHide();}catch(err){}
    if(!fini)[N,M].forEach(x=>{if(x&&x.e&&x.e!==e&&x.e.brep)try{x.e.brep.delete();}catch(err){}});
  }
}
