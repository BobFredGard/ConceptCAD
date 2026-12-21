/* ---------- composants : affichage, navigation, arbre, panneau (V0.6.0 → V0.6.1) ----------
   Le modèle est dans 46-assemblage-modele.js. Deux modes pour le composant actif (celui de
   l'instance éditée, asm.path) :
     · MODÉLISER (asmMode 'part') : la scène de la pièce, inchangée ; le reste de l'arbre est
       dessiné autour (groupe asmCtx) : descendants du composant actif FIGÉS (pleins, non
       sélectionnables), le reste en fantômes ;
     · PLACER (asmMode 'asm') : scène SÉPARÉE asmScene (celle de la pièce n'est jamais touchée) ;
       la géométrie propre du composant actif est pleine, ses ENFANTS DIRECTS sont sélectionnables
       (un clic n'importe où dans le sous-arbre d'un enfant sélectionne cet enfant), le reste en
       fantômes. Manipulateur et Aligner (48) s'appliquent à ces enfants.
   Dans les deux modes, tout est dessiné dans le repère de l'instance éditée : la caméra ne
   saute pas d'un mode à l'autre. Instantanés : maillages de chaque composant (ses corps
   propres, géométries clonées en fin de rejeu), refaits seulement repli maillage → exact. */
let asmScene=null,asmTri=null;
let asmSelId=null;      // occurrence sélectionnée (mode Placer) : enfant direct du composant actif
let asmLot=[];          // V0.21.8 : lot Ctrl/Shift+clic (ids d'enfants directs) — valable tant qu'il contient asmSelId
let asmAnchor=null;     // ancre du Shift+clic
let asmPivot=null;      // V0.7.4 : repère choisi dans l'arbre comme centre de rotation {cg|null, name}
let asmBuilding=false;  // instantanés en cours : pas de dessin intermédiaire
let asmTreeOpen=true;   // section « Composants » de l'arbre dépliée
const ASM_SEL_COL=0x0a84ff;
function asmOn(){return !!asm&&asm.comps.some(c=>c.occ.length>0);}
function asmSceneGet(){
  if(asmScene)return asmScene;
  asmScene=new THREE.Scene();
  asmScene.add(new THREE.HemisphereLight(0xffffff,0x444444,0.75*Math.PI)); // ×π : comme r147 (10-scene-3d)
  const key=new THREE.DirectionalLight(0xffffff,Math.PI);key.position.set(60,-40,120);asmScene.add(key);
  try{asmTri=triadMake({name:'asmTri',px:90,planes:false});asmScene.add(asmTri);}catch(e){}
  const g=new THREE.Group();g.name='asmOcc';asmScene.add(g);
  return asmScene;
}
function asmRenderScene(){
  // Scène à rendre (animate) : mode Placer → asmScene, sinon la pièce
  if(asmMode==='asm'&&asmScene){asmScene.background=scene.background;return asmScene;}
  return scene;
}
function asmMat4(F){
  const m=new THREE.Matrix4();
  m.makeBasis(new THREE.Vector3(F.x[0],F.x[1],F.x[2]),new THREE.Vector3(F.y[0],F.y[1],F.y[2]),new THREE.Vector3(F.z[0],F.z[1],F.z[2]));
  m.setPosition(F.o[0],F.o[1],F.o[2]);
  return m;
}
const asmEsc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
/* ── instantanés d'affichage ── */
// V1.3.40 : {c} pendant une retouche d'AFFICHAGE seul d'un STEP (pièces masquées, supprimées, couleurs —
// importFeatEdit, 90) : arêtes et faces exactes inchangées, reprises de l'image précédente (3,1 s sur
// le STEP de Fred du 03/12, pour chaque clic sur un 👁)
let asmCaptureKeep=null;
function asmImpSig(){
  // V1.3.43 : composant fait seulement de STEP / STL restés tels quels → signature de ses solides exacts
  // (sources, corps, visibilité) ; null pour tout autre composant. Même signature = mêmes arêtes et
  // faces exactes : reprises de son image (y compris celle relue du fichier ou du poste)
  try{
    const F=doc.features||[];
    if(!F.length||!F.every(f=>f&&f.type==='import')||(doc.sketches||[]).length||(doc.cgeo||[]).length)return null;
    return 'i1|'+F.map(f=>f.id+':'+((f.src&&f.src.key)||'')+':'+(f.body||'')+':'+(f.visible!==false?1:0)+(f.delOcc&&f.delOcc.length?':x'+f.delOcc.join('.'):'')).join('|')+'|'+JSON.stringify(doc.bodyVis||{})+'|'+FORMES_VER;
  }catch(e){return null;}
}
function asmImageMeme(c){
  // V1.7.57 (Fred, MERLIN-44-000) : entrer dans une pièce sans rien y changer refaisait toute son image d'assemblage
  // (arêtes, faces exactes, accroches : 8 s). Même clé que l'image déjà là (celle qui la sert à l'ouverture) → elle.
  try{
    const s=c&&c._snap;
    if(!s||!s.exact||!s.pedges||!s.cle||c._stale||builtEngine!=='exact'||asmSnapProvisoire()||!asmCacheImpReady(doc))return null;
    const k=asmCacheKey(doc);
    return k&&(s.cle===k||s.cle===c._rawKey)?s:null;
  }catch(e){return null;}
}
function asmCaptureActive(){
  // Fin de rejeu (buildDone) : maillages du composant actif, clonés (le rejeu suivant libère
  // les originaux). Seulement avec des composants — une pièce seule ne paie rien.
  if(!asm||(!asmOn()&&!asm._force))return;
  const c=asmActiveComp();if(!c)return;
  // V1.7.55 : STEP du composant pas encore relu (relecture différée, 90-30) : l'image déjà là reste la bonne
  try{if(c._impDiff&&c._snap&&c._snap.exact&&projImportsEnAttente())return;}catch(e){}
  const items=[];
  const isig=asmImpSig();
  const meme=asmImageMeme(c); // V1.7.57 : pièce ouverte sans rien y changer
  let keep=meme||((asmCaptureKeep&&asmCaptureKeep.c===c&&c._snap)?c._snap:
    ((isig&&c._snap&&c._snap.isig===isig&&c._snap.exact&&c._snap.pedges&&builtEngine==='exact')?c._snap:null)); // V1.3.43
  (bodies||[]).forEach(b=>{
    if(!b||b.ghost||!b.mesh||!b.mesh.geometry||b.visible===false)return;
    try{
      b.mesh.updateMatrixWorld(true);
      const g=b.mesh.geometry.clone();g.applyMatrix4(b.mesh.matrixWorld);
      const m=b.mesh.material||{};
      // intensité et transparence du CORPS (fiche doc.bodies), pas l'opacité calculée de sa matière
      const bid=bodyIdOfRuntime(b);
      // V0.29.0 : faces exactes (plan / cylindre) de chaque groupe du maillage — mesures entre pièces (48-assemblage-mesure)
      const grp=asmGrpNorm((b.mesh.geometry.userData||{}).occGroups);g.userData.occGroups=grp||undefined;
      const k0=keep&&keep.items[items.length];
      const fg=grp?(k0&&k0.fg&&k0.bid===(bid||null)&&k0.geo&&k0.geo.attributes.position&&k0.geo.attributes.position.count===g.attributes.position.count?k0.fg:asmFaceTable(b)):null;
      const vc=!!(m.vertexColors&&g.getAttribute('color')); // V0.99.40 : STEP multicolore (couleur par pièce) gardé en assemblage
      // V1.3.40 : pièces d'un STEP rendues transparentes une à une (f.occGl) — retirées de ce maillage,
      // ajoutées plus bas en maillages à part, chacun avec sa transparence (verre, comme un corps)
      let glx=[];try{if((b.kind==='import'||(b.mesh.geometry.userData&&(b.mesh.geometry.userData.occRigide||b.mesh.geometry.userData.impBody)))&&typeof importGlassSplit==='function')glx=importGlassSplit(b,g);}catch(e){glx=[];}
      const it0={vc,grp:grp||null,fg:fg||null,geo:g,color:(m.color&&m.color.getHex)?m.color.getHex():0x9a9aa0,bid:bid||null,op:bid?bodyOpOf(bid):1,gl:bid?bodyGlassEff(bid):1,rl:bid?renderLookOf(bid):null,cm:bid?bodyMatOf(bid):null}; // rl : apparence de RENDU (atelier) ; cm : matériau CAO (vue) — 12-materiaux, V0.10.0
      items.push(it0);
      // V1.8.32 : de quoi repeindre cette image sans rejeu (47-assemblage-repeindre)
      const im=asmImpMeta(b),ik=im?++asmImpK:0;
      if(im)it0.imp=Object.assign(im,{k:ik});
      glx.forEach(x=>{
        const T=asmGlassFaces(x,grp,fg); // V1.6.19 : les pièces en transparence gardent leurs faces exactes (mesures)
        if(T)x.geo.userData.occGroups=T.grp;
        items.push(Object.assign({},it0,{geo:x.geo,gl:x.gl,grp:T?T.grp:null,fg:T?T.fg:null,vc:vc&&!!x.geo.getAttribute('color'),imp:im?{fid:im.fid,of:ik,L0:asmImpPairs(x.L)}:undefined}));
      });
      // V1.8.31 : pièces d'un STEP à MATÉRIAU (f.occMat) — à part elles aussi, chacune avec son matériau (vue réaliste, RENDU)
      let mtx=[];try{if((b.kind==='import'||(b.mesh.geometry.userData&&(b.mesh.geometry.userData.occRigide||b.mesh.geometry.userData.impBody)))&&typeof importMatSplit==='function')mtx=importMatSplit(b,g);}catch(e){mtx=[];}
      mtx.forEach(x=>{
        const T=asmGlassFaces(x,grp,fg),d=matDef(x.mk);
        if(T)x.geo.userData.occGroups=T.grp;
        items.push(Object.assign({},it0,{geo:x.geo,grp:T?T.grp:null,fg:T?T.fg:null,vc:false,color:x.col, // une couleur : celle de la pièce (sommets inutiles, la vue réaliste les multiplierait)
          
          gl:Math.min(it0.gl,d&&d.gv?d.gv:1),cm:x.mk,rl:{mat:x.mk,color:x.col,rel:null},imp:im?{fid:im.fid,of:ik,L0:asmImpPairs(x.L)}:undefined}));
      });
    }catch(e){}
  });
  const garde=!!meme&&meme.items.length===items.length&&items.every((x,i)=>{const p=q=>q&&q.geo&&q.geo.attributes.position?q.geo.attributes.position.count:-1;return p(x)===p(meme.items[i])&&x.bid===meme.items[i].bid;});
  if(meme&&!garde)keep=null; // affichage différent de l'image : tout est relu
  const pedges=keep?keep.pedges:asmSkCaptureEdges(); // V0.8.1 : arêtes exactes, projetables dans les esquisses des autres (46)
  const pfaces=keep?keep.pfaces:asmSkCaptureFaces(); // faces planes / cylindriques : références de construction des autres (46)
  const hAv=c._snap?c._snap.hash:null;
  if(c._snap)asmSnapFree(c._snap);
  const edges=asmEdgeCapture(); // arêtes pour le mode Placer (48-assemblage-apparence)
  // V0.35.0 : spirales des filets cosmétiques (taraudages, filetages — 76) des corps affichés :
  // dessinées avec chaque occurrence, donc cachées avec elle
  let thr=null;
  try{const memo=new Map();
    thr=(typeof holeThreadPaths==='function'?holeThreadPaths():[]).filter(T=>holeThreadBodyShown(T.bodyId,memo)).map(T=>({helix:T.helix,ring:T.ring}));
    if(!thr.length)thr=null;}catch(e){thr=null;}
  c._snap={items,edges,pedges,pfaces,thr,isig:isig||undefined,exact:builtEngine==='exact',hash:(()=>{try{return docHash();}catch(e){return '';}})()};
  try{c._snap.cle=asmCacheKey(doc);}catch(e){}
  if(garde){
    if(meme.cached&&c._snap.cle===meme.cle)c._snap.cached=true; // déjà rangée sous cette clé
    if(c._snapG&&c._snapG.h===hAv)c._snapG.h=c._snap.hash;
    if(c._exactB&&c._exactB.h===hAv)c._exactB.h=c._snap.hash;
  }
  delete c._stale;
  // V0.99.16 : composant visé par des points d'accroche (48) — faces relevées sur le solide affiché ;
  // asmSnapGeomOf les reprend au lieu de son rejeu silencieux (composant servi par son image : pas de
  // points de contrôle). Pas dans _snapG : asmSnapSync doit encore voir le changement et réaligner.
  try{
    if(c._snap.exact&&!asmSnapFresh(c)&&!asmSnapProvisoire()&&typeof asmSnapUses==='function'&&asmSnapUses().some(u=>u.comp===c.id)){
      const vis=id=>!(doc.bodyVis&&doc.bodyVis[id]===false);
      const sh=(bodies||[]).filter(b=>b&&b.kind==='body'&&b.shape&&vis(b.bodyId)).map(b=>b.shape);
      const masq=(bodies||[]).some(b=>b&&b.kind==='import')||(doc.bodies||[]).some(b=>!vis(b.id)); // corps masqué ou importé : lecture complète par asmSnapGeomOf
      if(sh.length&&!masq){const g=asmSnapExtract(sh);if(g&&g.faces&&g.faces.length)c._snapGpre={h:c._snap.hash,g};}
    }
  }catch(e){}
  try{asmCacheSoon(c);}catch(e){} // gardé pour les prochaines ouvertures (47-assemblage-cache)
  // le composant vient d'être rejoué : ses repères ont pu bouger → les alignements suivent
  try{if(asmResolve()){dirty=true;autosave();}}catch(e){}
  asmExtSyncSoon(); // ce composant a pu bouger des éléments visés par d'autres (46)
  asmSnapSyncSoon(); // … ou des faces visées par des points d'accroche (48)
  if(!asmBuilding){try{asmCtxDraw();}catch(e){}if(asmMode==='asm'){try{asmDraw();}catch(e){}}}
}
function asmOwnRefresh(){
  // V1.6.13 : corps du composant actif caché ou montré par son œil (vue seule, aucun rejeu) — son
  // image d'assemblage suit ; arêtes et faces exactes reprises (rien n'a changé dans le solide)
  if(!asm||!asmOn())return;
  const c=asmActiveComp();if(!c||!c._snap||c.doc!==doc)return;
  asmCaptureKeep={c};
  try{asmCaptureActive();}finally{asmCaptureKeep=null;}
}
function asmSnapFree(s){(s&&s.items||[]).forEach(it=>{try{it.geo.dispose();}catch(e){}});try{if(s&&s.edges)s.edges.dispose();}catch(e){}
  try{if(s&&s._thrG){s._thrG.h.dispose();s._thrG.r.dispose();}}catch(e){}}
function asmThrLines(s){
  // Spirales (traits pleins) et cercles (pointillés) des filets cosmétiques de l'instantané —
  // géométries partagées par toutes les occurrences, mêmes couleurs que dans la pièce (76)
  if(!s||!s.thr||!s.thr.length)return null;
  if(!s._thrG){
    const seg=(arr,pts)=>{for(let i=1;i<pts.length;i++){const p=pts[i-1],q=pts[i];arr.push(p[0],p[1],p[2],q[0],q[1],q[2]);}};
    const h=[],r=[];s.thr.forEach(T=>{seg(h,T.helix||[]);seg(r,T.ring||[]);});
    const mk=a=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));return g;};
    s._thrG={h:mk(h),r:mk(r)};
  }
  const G=new THREE.Group();
  const hl=new THREE.LineSegments(s._thrG.h,new THREE.LineBasicMaterial({color:0xffb340,transparent:true,opacity:0.9}));
  const rl=new THREE.LineSegments(s._thrG.r,new THREE.LineDashedMaterial({color:0xffb340,dashSize:0.8,gapSize:0.6,transparent:true,opacity:0.95}));
  try{if(rl.computeLineDistances)rl.computeLineDistances();}catch(e){}
  [hl,rl].forEach(l=>{l.renderOrder=5;l.raycast=()=>{};G.add(l);});
  return G;
}
function asmBuildSnapshots(){
  // Rejoue chaque composant sans instantané (ou en repli maillage alors que le noyau exact est
  // prêt), puis revient au composant actif. Synchrone : rebuild() construit et capture
  // (buildDone) avant de rendre la main.
  if(!asm)return;
  try{if(typeof importSrcCoherent==='function')importSrcCoherent();}catch(e){} // V1.8.10 : STEP réécrit puis Ctrl+Z
  const back=asm.active,backPath=asm.path.slice(),exact=typeof occHas==='function'&&occHas();
  const need=c=>!c._snap||c._stale||(exact&&!c._snap.exact); // _stale : document changé de l'extérieur (48)
  let n=0;
  asmBuilding=true;
  try{
    for(const c of asm.comps.slice()){if(c.id!==back&&need(c)){asmActivate(c.id);n++;}}
    if(n)asmActivate(back,backPath);
    else{const a=asmActiveComp();if(a&&need(a)){builtVersion=-1;try{rebuild();}catch(e){}}}
  }finally{asmBuilding=false;}
  try{asmCtxDraw();}catch(e){}
  if(asmMode==='asm'){try{asmDraw();}catch(e){}}
}
/* ── dessin : l'arbre entier, dans le repère de l'instance éditée ── */
function asmClear(G){for(const o of [...G.children]){G.remove(o);o.traverse(m=>{try{if(m.material)m.material.dispose();}catch(e){}});}}
function asmFill(G,placer){
  // placer : mode Placer (enfants directs sélectionnables) ; sinon contexte du mode Modéliser
  if(!asm)return;
  const P=asm.path,n=P.length;
  const V=asmInverse(asmWorld(P)||asmFr0());
  const magI=[]; // aimants dessinés (48-aimants-interface)
  const hidden=path=>{let c=asmRoot();for(const id of path){const o=c&&c.occ.find(q=>q.id===id);if(!o||o.visible===false)return true;c=asmComp(o.comp);}return false;};
  asmInstances(asm.root).forEach(inst=>{
    const c=asmComp(inst.comp);if(!c||!c._snap||!c._snap.items.length||hidden(inst.path))return;
    const mine=inst.path.length>=n&&P.every((id,i)=>inst.path[i]===id); // dans le sous-arbre actif
    const self=mine&&inst.path.length===n;
    if(self&&!placer)return; // le composant actif EST la scène de la pièce
    const key=mine&&!self?inst.path[n]:null; // enfant direct auquel appartient l'instance
    // V0.7.5 : en mode Modéliser, le reste de l'assemblage est dessiné comme en mode Placer (arêtes,
    // apparence de l'occurrence), non sélectionnable ; en Placer, hors du sous-arbre actif : fantôme
    const kind=!mine&&placer?'ghost':(self||!placer)?'solid':'pick';
    const g=new THREE.Group();g.matrixAutoUpdate=false;g.matrix.copy(asmMat4(asmCompose(V,inst.F)));
    g.userData.path=inst.path; // chemin absolu : points d'accroche (48-assemblage-accroches)
    g.userData.kind=kind;      // centre de rotation : les fantômes ne comptent pas (asmOrbitPivot)
    g.userData.sub=mine&&!self; // Modéliser : sous-composants du composant actif = pivot de rotation, comme en Placer (10-scene-3d)
    if(kind==='pick'){g.userData.occ=key;g.name='occ_'+key;}
    const on=kind==='pick'&&asmLotHas(key);
    // apparence de l'occurrence (intensité, transparence, arêtes — 48-assemblage-apparence),
    // la même en mode Placer et en mode Modéliser (V0.7.5)
    const look=asmLookOf(inst.path);
    c._snap.items.forEach(it=>{
      let mat;
      if(kind==='ghost')mat=new THREE.MeshStandardMaterial({color:it.color,transparent:true,opacity:0.18,depthWrite:false,metalness:.2,roughness:.6});
      else mat=asmLookMat(it,look,on); // couleur des corps, intensité, transparence (48-assemblage-apparence)
      const m=new THREE.Mesh(it.geo,mat);const ro=it.bid?asmOccRenduOf(inst.path,it.bid):null; // apparence de rendu choisie dans le rendu d'assemblage (occurrence)
      m.userData.rd={mat:ro?ro.mat:(it.rl?it.rl.mat:null),color:ro?ro.col:(it.rl?it.rl.color:it.color),rel:ro?ro.rel:(it.rl?it.rl.rel:null),cmat:it.cm||null,ccol:it.color,ghost:kind==='ghost',
        bid:it.bid||null,comp:inst.comp,occ:inst.path.length?inst.path[inst.path.length-1]:null}; // apparence de rendu (98-rendu, 98-rendu-vue)
      if(on)m.userData.selOn=true;
      m.userData.fg=it.fg||null;m.userData.ipath=inst.path; // mesures entre pièces (48-assemblage-mesure)
      if(kind==='pick')m.userData.occ=key;else{m.raycast=()=>{};if(kind==='ghost')m.renderOrder=-1;}
      g.add(m);
      if(kind!=='ghost'){try{glassDepthMask({mesh:m});}catch(e){}} // passes de verre, comme une pièce
    });
    if(kind!=='ghost'){const tl=asmThrLines(c._snap);if(tl)g.add(tl);} // filets cosmétiques (V0.35.0)
    if(kind!=='ghost'){const ml=magLinesFor(c,inst.path);if(ml)g.add(ml);magNote(magI,c,inst,ml);} // lignes de champ d'un aimant (48-aimants-interface)
    if(kind!=='ghost'&&c._snap.edges&&asmEdgesShown(look))
      g.add(asmEdgeLines(c._snap.edges,c._snap.items.some(it=>(look.gl!=null?look.gl:(it.gl||1))<0.999)));
    G.add(g);
  });
  magMultiDraw(G,magI,V); // V0.70.1 : plusieurs aimants → champ additionné (48-aimants-interface)
  G.updateMatrixWorld(true);
}
function asmDraw(){
  asmMeasStop(true); // les pièces sont redessinées, peut-être déplacées : la mesure ne resterait pas sur elles
  const S=asmSceneGet(),G=S.getObjectByName('asmOcc');
  asmClear(G);
  if(!asm)return;
  asmFill(G,true);
  try{asmGizmoDraw();}catch(e){} // manipulateur de l'occurrence sélectionnée (48)
}
function asmCtxDraw(){
  // Mode Modéliser : le reste de l'arbre autour de la pièce, dessiné comme en mode Placer (V0.7.5)
  if(typeof scene==='undefined'||!scene)return;
  let G=scene.getObjectByName('asmCtx');
  if(G)asmClear(G);
  if(!asmOn()||asmMode==='asm')return;
  if(!G){G=new THREE.Group();G.name='asmCtx';scene.add(G);}
  asmFill(G,false);
  try{refreshMirror();}catch(e){} // V0.7.5 : le sol passe sous les composants affichés autour de la pièce
}
function asmOrbitPivot(){
  // V0.7.4 — centre de rotation en mode Placer, comme en Modéliser (face choisie, sinon les pièces) :
  // repère choisi dans l'arbre (origine ou repère de construction du composant actif), sinon
  // l'occurrence sélectionnée, sinon le centre de ce qui est placé (fantômes exclus)
  if(asmMode!=='asm'||!asm)return null;
  if(asmPivot){const F=asmPivot.cg?asmCompFrame(asm.active,asmPivot.cg):asmFr0();if(F)return new THREE.Vector3(F.o[0],F.o[1],F.o[2]);}
  const G=asmSceneGet().getObjectByName('asmOcc');if(!G)return null;
  const box=new THREE.Box3();
  const take=g=>g.traverse(m=>{if(m.isMesh&&m.geometry)box.expandByObject(m);});
  if(asmSelId){const g=G.children.find(x=>x.userData&&x.userData.occ===asmSelId);if(g)take(g);}
  if(box.isEmpty())G.children.forEach(g=>{if(g.userData&&g.userData.kind!=='ghost')take(g);});
  return box.isEmpty()?null:box.getCenter(new THREE.Vector3());
}
function asmPivotPick(cg,name){
  // Clic sur un repère de l'arbre : il devient (ou cesse d'être) le centre de rotation
  const same=asmPivot&&(asmPivot.cg||null)===(cg||null);
  asmPivot=same?null:{cg:cg||null,name};
  if(asmPivot)asmSelId=null;
  try{faceEl.textContent=asmPivot?'Rotation de la vue autour de « '+name+' » (clic à nouveau ou Échap : autour des pièces).':'Rotation de la vue autour des pièces.';}catch(e){}
  try{asmDraw();renderTree();renderProps();}catch(e){}
}
function asmFit(){
  try{viewFlatOff();}catch(e){} // recul ordinaire : la vue en face sans perspective s'arrête d'abord
  if(viewSavedTake())return; // V1.0.7 : vue enregistrée dans le fichier ouvert (10-scene-3d)
  const S=asmSceneGet(),box=new THREE.Box3();
  S.getObjectByName('asmOcc').traverse(m=>{if(m.isMesh)box.expandByObject(m);});
  try{viewUpReset();}catch(e){}
  if(box.isEmpty()){camera.position.set(90,-90,90);controls.target.set(0,0,0);}
  else{const c=box.getCenter(new THREE.Vector3()),r=box.getSize(new THREE.Vector3()).length()||50;
    controls.target.copy(c);camera.position.copy(c).add(new THREE.Vector3(r*.7,-r*.6,r*.7));}
  controls.update();
}
/* ── navigation ── */
function asmShow(path,mode,selId){
  // Va à l'instance (chemin absolu), en mode 'part' (Modéliser) ou 'asm' (Placer)
  if(typeof skEdit!=='undefined'&&skEdit){try{faceEl.textContent='Fermez d’abord l’esquisse.';}catch(e){}return false;}
  asmEnsure();
  try{asmInspectClear();}catch(e){} // résultats d'inspection : propres à une vue (48)
  try{asmMeasStop(true);if(asmPatEd)asmPatOk();}catch(e){} // mesure, répétition ouverte : propres à une vue (48)
  asmPivot=null; // repère choisi comme centre de rotation : propre au composant quitté
  const p=asmPathOK(path)?path.slice():[];
  const moved=p.join('/')!==asm.path.join('/');
  if(mode==='asm'){
    asmLeavePart();
    if(asmPathComp(p)!==asm.active||moved)asmActivatePath(p);
    if(!asmActiveComp()._snap){
      // composant jamais capturé (pièce seule jusqu'ici) : on force la capture
      asm._force=true;builtVersion=-1;try{rebuild();}catch(e){}asm._force=false;
    }
    asmBuildSnapshots();
    asmResolve();
    const first=asmMode!=='asm';
    asmMode='asm';
    try{document.body.setAttribute('data-asm','1');}catch(e){}
    const kids=asmActiveComp().occ;
    asmSelId=selId&&kids.some(o=>o.id===selId)?selId:(asmSelId&&kids.some(o=>o.id===asmSelId)?asmSelId:null);
    asmDraw();asmCtxDraw();
    if(first||moved)asmFit();
    try{renderTree();renderProps();docUndoUI();}catch(e){}
    const c=asmActiveComp();
    try{faceEl.textContent='Placer les composants de « '+c.name+' » : clic = sélectionner · double-clic = modéliser'+(asm.path.length?' · Échap = remonter':'')+'.';}catch(e){}
  }else{
    asmMode='part';
    try{document.body.removeAttribute('data-asm');}catch(e){}
    asmActivatePath(p);
    asmCtxDraw();
    try{renderTree();renderProps();docUndoUI();if(moved)showAll();}catch(e){}
    const c=asmActiveComp(),o=asmOcc(asm.path[asm.path.length-1]);
    try{faceEl.textContent='Modéliser « '+c.name+' »'+(o?' ('+o.name+')':'')+(asmOn()?' · le reste de l’assemblage est autour. « Placer » pour déplacer ses composants.':'');}catch(e){}
  }
  return true;
}
/* ── V1.7.57 (Fred, MERLIN-44-000 : 25 s d'écran figé en entrant dans la pièce du STEP) : la pièce est préparée
   AVANT d'y entrer, par tranches (le recalcul de fond, 31) ; l'assemblage reste affiché et la vue tourne. Une petite
   pièce est prête dans le budget : on entre tout de suite, comme avant. Un autre geste (autre pièce, modification)
   pendant la préparation l'abandonne. suite() : une fois dans la pièce. */
let asmOuvreEn=null; // {c, path} : pièce en cours de préparation
function asmDansComp(c,path,fn){
  // fn comme si la pièce c était ouverte, sans toucher à celle qui est affichée (tout est remis ensuite)
  const s=[doc,asm.active,asm.path,tlMark,occLive,occSkipFeat,_docVersion,dirty,markDirty,autosave,_projEdgeCache,_hashMemo,_hashVer,sel],A=asm;
  doc=c.doc;A.active=c.id;A.path=path;tlMark=(c._rt&&c._rt.tl)||null;occLive={autre:true};occSkipFeat=null;
  markDirty=function(){};autosave=function(){};_projEdgeCache=null;_hashMemo=null;sel={kind:null,id:null};
  try{return fn();}
  finally{doc=s[0];A.active=s[1];A.path=s[2];[,,,tlMark,occLive,occSkipFeat,_docVersion,dirty,markDirty,autosave,_projEdgeCache,_hashMemo,_hashVer,sel]=s;}
}
function asmOuvreUtile(c){
  // la préparation peut-elle servir ? (sinon : entrée directe)
  try{
    if(!c||!c.doc||c.doc===doc||fondOff||rebuildDepth||regenRun||(fondEnCours()&&!asmOuvreEn)||skEdit||!regenWarmUseful(c.doc))return false;
    const k=pcCleDe(c.doc); // image du composant (20-75) : servie sans calcul
    return !(c._pfin||(k&&(pcCompMem.has(k)||pcFichier.has(k))));
  }catch(e){return false;}
}
function asmOuvrir(path,suite){
  const p=asm&&asmPathOK(path)?path.slice():null,c=p&&asmComp(asmPathComp(p)),A=asm;
  const entrer=()=>{const r=asmShow(path,'part');if(r!==false&&suite)try{suite();}catch(e){}return r;};
  if(asmOuvreEn&&asmOuvreEn.c===c&&asmOuvreEn.path.join('/')===(p||[]).join('/'))return; // double clic répété
  if(!p||!asmOuvreUtile(c))return entrer();
  let T=null,fini=false;const t0=performance.now();
  const attend=()=>c._impDiff&&A.comps.includes(c)&&performance.now()-t0<120000; // STEP encore lu en fond (90-30)
  const pas=()=>asmDansComp(c,p,()=>{
    if(!T){
      try{parApplyAll();}catch(e){}try{importHydrate();}catch(e){}try{ensureBodies();}catch(e){}
      try{(doc.sketches||[]).forEach(migrateSketch);}catch(e){}
      T=fondTache(tlReplayCount());
    }
    return T.next();
  });
  fondT0=t0;
  const budget=typeof window!=='undefined'&&window.__fondBudget!=null?+window.__fondBudget:FOND_BUDGET_MS;
  try{
    while(!attend()&&performance.now()-t0<budget){const r=pas();if(r.done){fini=true;break;}if(r.value&&r.value.attente)break;}
  }catch(e){fini=true;}
  if(fini)return entrer();
  const n=++fondN,moi=asmOuvreEn={c,path:p},d0=doc,v0=_docVersion,m0=asmMode,a0=A.path.join('/');
  const stale=()=>n!==fondN||asm!==A||doc!==d0||_docVersion!==v0||asmMode!==m0||A.path.join('/')!==a0||asmOuvreEn!==moi||!A.comps.includes(c)||!!skEdit||!occHas();
  fondActif++;
  (async()=>{
    let ok=false;
    try{
      regenUiShow('Préparation de « '+c.name+' »',true);
      const tot=(c.doc.features||[]).filter(f=>f.visible!==false).length;let vus=0;
      regenUiSet(0,tot,attend()?'lecture du STEP':'','');
      while(!ok){
        const tf=performance.now();
        await regenFrame();
        if(stale())return;
        if(attend()){await new Promise(k=>setTimeout(k,150));continue;}
        const t=performance.now(),tranche=Math.max(pcCalme()?250:FOND_TRANCHE_MS,Math.min(400,t-tf));let att=false;
        while(performance.now()-t<tranche){
          const r=pas();
          if(r.done){ok=true;break;}
          const v=r.value||{};
          if(v.attente){att=true;break;}
          if(v.proj){vus=0;regenUiSet(0,tot,'esquisses projetées','');break;}
          if(v.maillage){regenUiSet(tot,tot,'Affichage du modèle…','');break;}
          const f=(v.fs||[])[0];if(f){vus++;regenUiSet(Math.min(vus,tot),tot,f.name||f.type||'','');}
        }
        if(att)await new Promise(k=>setTimeout(k,150));
      }
    }catch(e){ok=true;} // erreur : l'entrée fait le calcul, comme avant
    finally{
      try{if(T)asmDansComp(c,p,()=>T.return());}catch(e){}
      fondActif--;if(asmOuvreEn===moi)asmOuvreEn=null;
      if((n===fondN||!fondActif)&&regenUi&&regenUi.libre)regenUiHide();
      if(n===fondN&&!ok){const L=fondApres.splice(0);L.forEach(fn=>{try{fn();}catch(e){}});}
    }
    asmOuvreEn=moi;const perdu=stale();asmOuvreEn=null;
    if(ok&&!perdu)entrer();
  })();
}
function asmEnter(){
  // Mode Placer. Un composant sans enfants n'a rien à placer : on remonte à son porteur,
  // l'occurrence d'où l'on vient sélectionnée (le « retour à l'assemblage » de V0.6.0).
  asmEnsure();
  const c=asmActiveComp();
  if(c&&!c.occ.length&&asm.path.length)return asmShow(asm.path.slice(0,-1),'asm',asm.path[asm.path.length-1]);
  return asmShow(asm.path,'asm');
}
function asmExit(occId){
  // Mode Modéliser : un enfant direct (occId), sinon le composant actif
  if(!asm)return;
  const c=asmActiveComp(),o=occId&&c&&c.occ.find(q=>q.id===occId);
  asmShow(o?asm.path.concat(o.id):asm.path,'part');
}
function asmUp(){
  // Remonte au porteur, en mode Placer, l'occurrence d'où l'on vient sélectionnée
  if(!asm||!asm.path.length)return false;
  return asmShow(asm.path.slice(0,-1),'asm',asm.path[asm.path.length-1]);
}
function asmToggle(){if(asmMode==='asm')asmOuvrir(asm.path);else asmEnter();}
function asmOnChange(viewOnly){
  // Appelé par le modèle (46) après toute modification de l'assemblage (viewOnly : bascule)
  if(!viewOnly){try{dirty=true;autosave();}catch(e){}asmExtSyncSoon();} // références externes (46)
  if(asmBuilding)return;
  // chaque étape protégée à part : un dessin raté ne doit pas laisser l'arbre périmé
  if(asmMode==='asm'){try{asmDraw();}catch(e){}try{renderTree();}catch(e){}try{renderProps();}catch(e){}}
  else{try{asmCtxDraw();}catch(e){}}
}
/* ── 🎯 Isoler un composant (clic droit, sous le matériau — Fred, 30/11) ──
   path : chemin absolu de l'instance. Le long du chemin, seule l'occurrence choisie reste
   visible à chaque niveau (ses ancêtres compris) ; ce qu'elle contient n'est pas touché.
   Comme l'œil de l'arbre : enregistré avec l'assemblage, Ctrl+Z revient en arrière. */
function asmIsolate(path){
  if(!asm||!Array.isArray(path)||!path.length||!asmPathOK(path))return false;
  asmPush('isoler');
  let c=asmRoot();
  for(const id of path){
    if(!c)break;
    c.occ.forEach(o=>{o.visible=o.id===id;});
    const o=c.occ.find(q=>q.id===id);c=o?asmComp(o.comp):null;
  }
  asmNotify();try{renderTree();}catch(e){}
  try{faceEl.textContent='Composant isolé — clic droit › 👁 Tout afficher (ou Ctrl+Z) pour revenir.';}catch(e){}
  return true;
}
function asmHiddenCount(){let n=0;if(asm)asm.comps.forEach(c=>(c.occ||[]).forEach(o=>{if(o.visible===false)n++;}));return n;}
function asmShowAllOcc(){
  if(!asmHiddenCount())return false;
  asmPush('tout afficher');
  asm.comps.forEach(c=>(c.occ||[]).forEach(o=>{o.visible=true;}));
  asmNotify();try{renderTree();}catch(e){}
  return true;
}
/* ── sélection en mode Placer ── */
function asmPickAt(e){
  const S=asmSceneGet();
  const r=renderer.domElement.getBoundingClientRect();
  const ndc=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
  rayc.setFromCamera(ndc,camera);
  const ms=[];S.getObjectByName('asmOcc').traverse(m=>{if(m.isMesh&&m.userData.occ)ms.push(m);});
  const h=rayc.intersectObjects(ms,false)[0];
  return h?h.object.userData.occ:null;
}
function asmClick(e){
  // Ctrl+clic = mesure (wirePick, 90) ; un clic simple efface la mesure affichée
  asmMeasStop(true);
  if(asmAlignPickAt(e))return; // commande Aligner : clic = repère (48)
  if(asmRelPickAt(e))return; // commande Relations : clic = face ou plan (48-assemblage-relations)
  if(batOuvClic(e))return; // commande Portes : ouverture du bâti (48-composants-rexroth-bati-ouvertures)
  if(stdHolePickAt(e))return; // composants normalisés : pose sur des trous (48)
  const id=asmPickAt(e);
  if(id&&asmSelClick(id,e))return;
  asmSelId=id;asmAnchor=id;if(id)asmPivot=null; // une pièce cliquée redevient le centre de rotation
  asmDraw();renderTree();renderProps();
  const o=asmOcc(id);
  try{faceEl.textContent=o?(o.name+' — composant « '+((asmComp(o.comp)||{}).name||'')+' »'+(o.fixed?' · fixée':'')+(o.align?' · alignée':'')+'\nDouble-clic = modéliser ce composant.'):'Aucun composant ici.';}catch(err){}
}
/* ── lot (V0.21.8) : comme l'arbre de la pièce (treeSelClick, 40) ──
   Ctrl+clic = ajouter / retirer, Shift+clic = plage (ordre des occurrences du porteur),
   Ctrl+Shift = ajouter la plage. asmSelId suit le dernier clic (panneau, manipulateur) ;
   un clic simple ailleurs change asmSelId et rend le lot caduc (asmLotIds). */
function asmLotIds(){
  const c=asm&&asmActiveComp();if(!c||!asmSelId)return [];
  const ok=id=>c.occ.some(o=>o.id===id);
  if(asmLot.indexOf(asmSelId)>=0){const L=asmLot.filter(ok);if(L.length)return L;}
  return ok(asmSelId)?[asmSelId]:[];
}
function asmLotHas(id){return !!id&&asmLotIds().indexOf(id)>=0;}
function asmLotSet(L,last){
  asmLot=L.slice();asmSelId=L.length?(L.indexOf(last)>=0?last:L[L.length-1]):null;
  if(asmSelId)asmPivot=null;
  asmDraw();renderTree();renderProps();
  try{faceEl.textContent=L.length>1?(L.length+' composants sélectionnés — Suppr pour supprimer, Échap pour désélectionner.'):(L.length?'':'Sélection vidée.');}catch(e){}
}
// → true si le clic est un geste de lot (Ctrl / Shift) et a été traité
function asmSelClick(id,ev){
  if(!ev||asmMode!=='asm')return false;
  const c=asmActiveComp();if(!c||!c.occ.some(o=>o.id===id))return false;
  if(asmPatEd&&typeof asmPatToggleSrc==='function'){asmPatToggleSrc(id);return true;} // répétition ouverte : clic = ajouter / retirer une source (48)
  const ctrl=!!(ev.ctrlKey||ev.metaKey);
  if(ev.shiftKey){
    const ord=c.occ.map(o=>o.id);
    let a=asmAnchor&&ord.indexOf(asmAnchor)>=0?ord.indexOf(asmAnchor):(asmSelId?ord.indexOf(asmSelId):-1);
    const b=ord.indexOf(id);if(a<0)a=b;
    const plage=ord.slice(Math.min(a,b),Math.max(a,b)+1);
    const cur=asmLotIds();
    asmLotSet(ctrl?cur.concat(plage.filter(x=>cur.indexOf(x)<0)):plage,id); // l'ancre ne bouge pas
    return true;
  }
  if(ctrl){
    const L=asmLotIds(),i=L.indexOf(id);
    if(i>=0)L.splice(i,1);else L.push(id);
    asmAnchor=id;asmLotSet(L,i>=0?null:id);
    return true;
  }
  asmAnchor=id;asmLot=[];
  return false;
}
function asmDblClick(e){
  const id=asmPickAt(e);if(id)asmOuvrir(asm.path.concat(id));
}
function asmKey(e){
  // Clavier en mode Placer → true si consommé
  if(asmMode!=='asm')return false;
  const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable))return false;
  const ctrl=e.ctrlKey||e.metaKey,k=String(e.key||'').toLowerCase();
  if(ctrl&&(k==='z'||k==='y'))return false; // routage unique en capture (undoDispatch, 45)
  if((e.key==='Delete'||e.key==='Backspace')&&typeof asmHistKey==='function'&&asmHistKey(e))return true; // étape choisie dans l'historique (48)
  if((e.key==='Delete'||e.key==='Backspace')&&asmSelId){e.preventDefault();asmAskDeleteLot(asmLotIds());return true;}
  if(e.key==='Escape'&&mesEnCours()){asmMeasStop();return true;}
  if(e.key==='Escape'&&asmPatEd){asmPatCancel();return true;}
  if(e.key==='Escape'&&asmAlign){asmAlignCancel();return true;}
  if(e.key==='Escape'&&asmRel){asmRelCancel();return true;}
  if(e.key==='Enter'&&asmRel){e.preventDefault();asmRelCommit();return true;}
  if(e.key==='Escape'&&stdHolePick){stdHoleCancel();return true;}
  if(e.key==='Escape'&&batOuv){batOuvDlg();return true;} // commande Portes : fermer
  if(e.key==='Escape'&&asmAnim){asmAnimStop();return true;} // animation d'une liaison (48)
  if(e.key==='Escape'){
    if(asmSelId){asmSelId=null;asmDraw();renderTree();renderProps();}
    else if(asmPivot){asmPivotPick(asmPivot.cg,asmPivot.name);}
    else asmUp();
    return true;
  }
  return false;
}
/* ── commandes ── */
function asmCmdNewComp(){
  // Nouveau composant, enfant du composant actif ; on entre aussitôt dedans
  if(typeof skEdit!=='undefined'&&skEdit){try{faceEl.textContent='Fermez d’abord l’esquisse.';}catch(e){}return;}
  asmEnsure();asmLeavePart();
  const r=asmNewComp();if(!r)return;
  asmShow(asm.path.concat(r.occ.id),'part');
  try{faceEl.textContent='Nouveau composant « '+r.comp.name+' » dans « '+r.owner.name+' » : créez une esquisse. « Placer » pour le positionner.';}catch(e){}
}
function asmCmdNewOcc(){
  const src=asmOcc(asmSelId);
  if(!src){try{faceEl.textContent='Nouvelle occurrence : sélectionnez d’abord le composant à répéter (mode Placer).';}catch(e){}return;}
  const fr=JSON.parse(JSON.stringify(src.fr));
  const c=asmComp(src.comp),b=c&&c._snap?asmSnapBox(c._snap):null;
  fr.o[0]+=b?Math.max(10,1.2*(b.max.x-b.min.x)):50; // décalée le long de X pour qu'on la voie
  const o=asmAddOcc(src.comp,fr);if(!o)return;
  asmSelId=o.id;asmNotify();
  try{faceEl.textContent='Occurrence '+o.name+' ajoutée (décalée en X). Placez-la, ou alignez un repère.';}catch(e){}
}
function asmSnapBox(s){const b=new THREE.Box3();s.items.forEach(it=>{try{it.geo.computeBoundingBox();b.union(it.geo.boundingBox);}catch(e){}});return b;}
function asmToggleFixed(id){
  const o=asmOcc(id);if(!o)return;
  asmPush(o.fixed?'libérer':'fixer');o.fixed=!o.fixed;asmNotify();
}
function asmAskDelete(id){
  const o=asmOcc(id);if(!o)return;
  if(batSupprimer(id))return; // porte ou vitre d'un bâti : son ouverture redevient libre
  const c=asmComp(o.comp),seule=asmCompOccs(o.comp).length===1;
  if(!confirm('Supprimer l’occurrence « '+o.name+' » ?'+(seule?'\nC’est la dernière du composant « '+((c||{}).name||'')+' » : il sera supprimé avec ses sous-composants (Ctrl+Z pour annuler).':'')))return;
  asmDeleteOcc(id);if(asmSelId===id)asmSelId=null;asmNotify();
}
function asmAskDeleteLot(ids){
  // Suppr sur un lot : une confirmation, une seule étape d'annulation
  ids=(ids||[]).filter(id=>asmOcc(id));
  if(ids.length<2){if(ids.length)asmAskDelete(ids[0]);return;}
  const nm=ids.map(id=>asmOcc(id).name);
  // composants dont toutes les occurrences partent : supprimés avec elles
  const gone=[...new Set(ids.map(id=>asmOcc(id).comp))].filter(cid=>asmCompOccs(cid).every(q=>ids.indexOf(q.id)>=0)).map(cid=>(asmComp(cid)||{}).name||'');
  if(!confirm('Supprimer '+ids.length+' occurrences ?\n\n· '+nm.join('\n· ')+(gone.length?'\n\nDernières occurrences de : '+gone.join(', ')+' — ces composants seront supprimés avec leurs sous-composants (Ctrl+Z pour annuler).':'')))return;
  asmPush('suppression de '+ids.length+' occurrences');
  ids.forEach(id=>asmDeleteOcc(id,true));
  asmSelId=null;asmLot=[];asmNotify();
  try{faceEl.textContent='🗑 Supprimé : '+nm.join(', ')+'  —  Ctrl+Z pour annuler.';}catch(e){}
}
function asmLotEach(label,fn){
  // Même changement sur tout le lot : une étape d'annulation
  const L=asmLotIds().map(asmOcc).filter(Boolean);if(!L.length)return;
  asmPush(label);L.forEach(fn);asmNotify();
}
function asmRename(id){
  const o=asmOcc(id);if(!o)return;
  const c=asmComp(o.comp);
  const n=prompt('Nom du composant (toutes ses occurrences) :',c?c.name:'');if(!n||!c)return;
  asmPush('renommer');const old=c.name;c.name=n;
  asmCompOccs(c.id).forEach(q=>{q.name=q.name.replace(new RegExp('^'+old.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')),n);});
  if(c.doc)c.doc.name=n;
  asmNotify();
}
/* ── arbre ── */
function asmNamesSync(){
  // V0.7.5 : un composant porte le nom de son document. Celui-ci change sans passer par
  // « Renommer » (ouverture, « Enregistrer sous », champ « Nom du document ») : la racine restait
  // « Sans titre » dans un fichier « Test Assemblage ». Les occurrences suivent, comme asmRename.
  if(!asm)return;
  asm.comps.forEach(c=>{
    const n=c&&c.doc&&typeof c.doc.name==='string'?c.doc.name.trim():'';
    if(!n||n===c.name)return;
    const old=c.name;c.name=n;
    if(old)asmCompOccs(c.id).forEach(q=>{q.name=q.name.replace(new RegExp('^'+old.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')),n);});
  });
}
function asmBreadcrumb(t){
  // En tête de l'arbre (les deux modes) : fil d'Ariane et boutons Modéliser / Placer ; la
  // hiérarchie des composants est dessinée par l'arbre (42 : treeComps)
  if(!asmOn())return;
  asmNamesSync();
  const d=document.createElement('div');d.className='tnode asmCrumb';d.style.cssText='font-weight:600;flex-wrap:wrap;gap:2px';
  const seg=(txt,path,next,on)=>{const s=document.createElement('span');s.className='nm';s.textContent=txt;
    // V0.7.5 : un clic remonte à ce composant DANS LE MODE EN COURS (on sort de l'édition de la
    // pièce sans basculer en mode Placer) ; les boutons Modéliser / Placer changent de mode
    s.style.cssText='cursor:pointer;flex:none'+(on?';color:var(--primary)':'');
    s.title=on?'Composant actif':(asmMode==='asm'?'Placer les composants de « '+txt+' »':'Modéliser « '+txt+' » (sortir de l’édition de la pièce)');
    s.onclick=ev=>{ev.stopPropagation();if(!on){if(asmMode==='asm')asmShow(path,'asm',next);else asmOuvrir(path);}};return s;};
  const ic=document.createElement('span');ic.textContent='🧩';d.appendChild(ic);
  let c=asmRoot();
  d.appendChild(seg(c.name,[],asm.path[0],!asm.path.length));
  asm.path.forEach((id,i)=>{
    const o=c.occ.find(q=>q.id===id);if(!o)return;c=asmComp(o.comp);
    const sp=document.createElement('span');sp.textContent='›';sp.style.color='var(--muted)';d.appendChild(sp);
    d.appendChild(seg(c.name,asm.path.slice(0,i+1),asm.path[i+1],i===asm.path.length-1));
  });
  // V0.7.5 : les deux modes du composant actif, en boutons (était un simple libellé)
  const sw=document.createElement('span');sw.className='asmModeSw';sw.style.cssText='margin-left:auto;display:flex;gap:2px;font-weight:400';
  [['part','✏️ Modéliser','Modéliser la pièce : esquisses, fonctions, corps (en mode Placer : la pièce sélectionnée)'],['asm','🧩 Assembler','Placer les pièces dans l’assemblage : déplacer, aligner, liaisons (depuis une pièce sans sous-composants : l’assemblage qui la contient, elle sélectionnée)']].forEach(([k,lab,tip])=>{
    const b=document.createElement('button');b.className='mini asmModeBtn';b.dataset.mode=k;b.textContent=lab;b.title=tip;
    b.style.cssText='padding:0 6px;height:18px;min-height:0;line-height:16px;font-size:11px;border-radius:5px'; // fins : ils tiennent dans la ligne du fil d'Ariane
    const on=asmMode===k;if(on){b.style.outline='2px solid var(--accent, #0a84ff)';b.style.color='var(--primary)';}
    // aller-retour sans quitter la pièce : Placer depuis une pièce sans sous-composants → l'assemblage
    // qui la contient, elle sélectionnée ; Modéliser depuis Placer → la pièce sélectionnée
    b.onclick=ev=>{ev.stopPropagation();if(on)return;
      const P=asm.path.slice();
      if(k==='asm'){if(!asmActiveComp().occ.length&&P.length)asmShow(P.slice(0,-1),'asm',P[P.length-1]);else asmShow(P,'asm');}
      else asmOuvrir(asmSelId?P.concat(asmSelId):P);};
    sw.appendChild(b);});
  d.appendChild(sw);
  t.appendChild(d);
}
function asmTreeRender(t){
  // Mode Placer d'un assemblage encore SANS occurrence (sinon : 42, treePlacer sous le composant actif)
  asmBreadcrumb(t);
  const c=asmActiveComp();
  const row=(html,cls,title)=>{const d=document.createElement('div');d.className=cls;d.innerHTML=html;if(title)d.title=title;t.appendChild(d);return d;};
  row('<span>🧩 '+asmEsc(c.name)+' · placer ses composants</span>','tgroup');
  // V0.7.4 : un clic sur un repère en fait le centre de rotation de la vue
  const piv=(cg,name,r)=>{r.style.cursor='pointer';if(asmPivot&&(asmPivot.cg||null)===(cg||null))r.className+=' sel';r.onclick=()=>asmPivotPick(cg,name);};
  const on='Origine de « '+c.name+' »';
  piv(null,on,row('<span class="pdot" style="background:#fff;box-shadow:0 0 0 2px #1c1c1e inset"></span><span class="nm">'+asmEsc(on)+'</span>','tnode','Repère du composant : cible d’un alignement · clic = la vue tourne autour'));
  (c.doc.cgeo||[]).forEach(k=>{if(k&&k.kind==='frame')piv(k.id,k.name,row('<span>⌖</span><span class="nm">'+asmEsc(k.name)+'</span>','tnode','Repère de construction du composant : cible d’un alignement · clic = la vue tourne autour'));});
  if(!c.occ.length)row('<span class="nm" style="color:var(--muted)">Aucun composant : « Nouveau composant » ou « Insérer ».</span>','tnode');
}
/* ── panneau ── */
function asmRenderProps(p){
  const mk=(tag,cls,txt)=>{const d=document.createElement(tag);if(cls)d.className=cls;if(txt!=null)d.textContent=txt;return d;};
  const H=t=>p.appendChild(mk('div','pnl-h',t));
  const Note=t=>p.appendChild(mk('div','pnl-note',t));
  const Btns=list=>{const d=mk('div','pnl-btns');list.forEach(([t,fn,cls])=>{const b=mk('button',cls||null,t);b.onclick=fn;d.appendChild(b);});p.appendChild(d);return d;};
  if(typeof asmAlign!=='undefined'&&asmAlign){asmAlignProps(p);return;} // commande Aligner (48)
  if(typeof asmRel!=='undefined'&&asmRel){asmRelProps(p);return;} // commande Relations (48-assemblage-relations)
  if(asmPatEd&&asmPatProps(p))return;               // répétition ouverte (48-assemblage-repetitions)
  const c=asmActiveComp();
  const o=asmOcc(asmSelId);
  if(!o||!c.occ.includes(o)){
    H('🧩 '+c.name);
    Note(c.occ.length+' composant(s) placé(s) ici, '+asm.comps.length+' composant(s) dans le fichier. Cliquez un composant (vue ou arbre) ; double-clic = le modéliser.');
    const l=[['➕ Nouveau composant',asmCmdNewComp,'primary'],['📥 Insérer…',asmCmdInsert],['🧲 Relations…',()=>asmRelStart(null)],['🔩 Normalisés…',()=>stdDlg()],['✏️ Modéliser « '+c.name+' »',()=>asmExit()]];
    if(asm.path.length)l.push(['↑ Remonter',asmUp]);
    Btns(l);
    // répétitions de ce composant (48-assemblage-repetitions) : une ligne chacune, clic = la modifier
    if((c.pats||[]).length){
      H('🔁 Répétitions');
      Btns(c.pats.map(q=>['🔁 '+(q.name||'Répétition')+' · '+asmPatName(q)+' ('+c.occ.filter(o=>o.pat&&o.pat.id===q.id).length+')',()=>asmPatEdit(c.id,q.id)]));
    }
    if(!asm.path.length){
      // V0.28.1 : images des pièces dans le fichier (47-assemblage-cache)
      const lab=mk('label','pnl-note'),cb=document.createElement('input');
      cb.type='checkbox';cb.checked=asm.img!==false; // V0.99.16 : cochée d'office
      cb.onchange=()=>{if(cb.checked)delete asm.img;else asm.img=false;dirty=true;try{autosave();}catch(e){}};
      lab.appendChild(cb);lab.appendChild(document.createTextNode(' Enregistrer les images des pièces dans le fichier (ouverture rapide sur un autre poste, fichier plus lourd)'));
      p.appendChild(lab);
    }
    asmJointsProps(p); // piloter les liaisons (48)
    return;
  }
  const lot=asmLotIds();
  if(lot.length>1){
    // lot (Ctrl+clic dans l'arbre, Shift+clic) : ce qui s'applique à toutes les occurrences
    const L=lot.map(asmOcc).filter(Boolean),nf=L.filter(q=>q.fixed).length,nh=L.filter(q=>q.visible===false).length;
    H('📦 '+L.length+' composants sélectionnés');
    Note(L.map(q=>q.name).join(', '));
    Note('Ctrl+clic dans l’arbre = ajouter / retirer · Shift+clic = plage · Suppr = supprimer le lot · Échap = désélectionner.');
    Btns([[nf===L.length?'📌 Libérer':'📌 Fixer',()=>{const v=nf!==L.length;asmLotEach(v?'fixer':'libérer',q=>{q.fixed=v;});}],
      [nh===L.length?'👁 Afficher':'🙈 Masquer',()=>{const v=nh===L.length;asmLotEach('visibilité',q=>{q.visible=v;});}],
      ['🔁 Répéter le lot…',()=>asmPatStart(lot)],
      ['🗑 Supprimer',()=>asmAskDeleteLot(lot),'danger']]);
    return;
  }
  const cc=asmComp(o.comp)||{};
  H(' '+o.name).insertAdjacentHTML('afterbegin',asmCompIcon(cc)); // V1.0.6 : dessin de la pièce normalisée (48-composants-icones)
  Note('Composant « '+cc.name+' » · '+asmCompOccs(o.comp).length+' occurrence(s)'+(cc.occ&&cc.occ.length?' · '+cc.occ.length+' sous-composant(s)':''));
  if(cc.link)Note('🔗 Lié à '+(cc.link.rel||cc.link.name)+(asmLinkDirty(cc)?' · ✎ modifié ici (écrit à l’enregistrement)':'')+(cc.link.st==='warn'?' · ⚠ '+cc.link.msg:''));
  else if(cc.of)Note('🔗 Fait partie d’un composant lié.');
  if(o.st==='warn')Note('⚠ '+o.msg);
  const bat=batPanneau(p,o,cc,Note,Btns); // porte ou vitre d'un bâti : ses options d'abord (48-composants-rexroth-bati-options)
  const f=v=>v.map(x=>(+x).toFixed(2).replace('.',',')).join(' ; ');
  if(!bat)Note('Position : '+f(o.fr.o)+' · Z : '+f(o.fr.z));
  {const g=globalThis.asmPlacementProps;if(typeof g==='function')g(p,o);} // placement (48)
  if(bat)return;
  const l=[['✏️ Modéliser',()=>asmOuvrir(asm.path.concat(o.id)),'primary']];
  if(cc.occ&&cc.occ.length)l.push(['🧩 Placer ses composants',()=>asmShow(asm.path.concat(o.id),'asm')]);
  if(cc.doc&&cc.doc.std)l.push(['🔩 Modifier…',()=>stdDlg({occ:o.id})]); // pièce normalisée (48)
  l.push(['➕ Occurrence',asmCmdNewOcc]);
  if(!o.pat)l.push(['🔁 Répétition…',()=>asmPatStart([o.id])],[o.fixed?'📌 Libérer':'📌 Fixer',()=>asmToggleFixed(o.id)]); // 48-assemblage-repetitions
  l.push(['🗑 Supprimer',()=>asmAskDelete(o.id),'danger']);
  Btns(l);
  {const lm=asmLinkMenu(cc);if(lm.length)Btns(lm.map(x=>[x.html,x.fn]));}
}
let asmRestoreHold=false; // asmAfterLoad attend les imports : leur restauration ne relance pas les rejeux
function asmAfterLoad(){
  // Fin d'ouverture (deserialise) : instantanés des composants, puis mode Placer si le
  // fichier a été enregistré dedans ; sinon le reste de l'arbre autour du composant actif
  try{document.body.removeAttribute('data-asm');}catch(e){}
  asmSelId=null;
  if(!asmOn()){try{asmCtxDraw();}catch(e){}return;}
  const want=!!asm._wantAsm;asm._wantAsm=false;
  const A=asm;
  asmRestoreHold=true; // dès maintenant : la restauration lancée par deserialise est déjà partie
  setTimeout(async()=>{
    // V0.87.0 : formes importées des composants (corps dérivés) posées AVANT leurs rejeux
    try{await importRestorePending();}catch(e){}finally{asmRestoreHold=false;}
    if(asm!==A)return;
    // instantanés gardés d'une ouverture précédente : seuls les composants changés sont rejoués
    let n=0;try{n=await asmCacheFill();}catch(e){}
    if(!n)n=A.comps.filter(c=>c&&c._snap&&c._snap.cached).length; // V1.7.55 : déjà servies (importRestorePending)
    if(asm!==A)return; // autre fichier ouvert pendant la lecture du cache
    // V0.99.16 : images complètes des composants encore à rejouer (fichiers, poste) — servies au rejeu
    try{if(typeof pcComposantsPrecharger==='function')await pcComposantsPrecharger();}catch(e){}
    if(asm!==A)return;
    try{asmBuildSnapshots();}catch(e){}
    try{if(typeof pcCompMem!=='undefined')pcCompMem.clear();}catch(e){}
    if(n){try{asmResolve();asmExtSyncSoon();}catch(e){}} // références entre composants : relues sans rejeu
    // asmEnter : un composant sans enfants (fichier V0.6.0 : la pièce active) → son porteur
    if(want){try{asmEnter();}catch(e){}}else{try{asmCtxDraw();renderTree();}catch(e){}}
    // composants liés : sources vérifiées sans rien demander (l'autorisation demande un clic)
    if(asmLinked().length){try{asmLinkRebase();asmLinksCheck(false);}catch(e){}}
    try{asmSnapSyncSoon();}catch(e){} // points d'accroche : faces relues sur la forme exacte
    // V1.7.55 : STEP des pièces servies par leur image, relus une fois l'assemblage affiché
    setTimeout(()=>{if(asm===A)importRestorePending({tout:true,sansRejeu:true}).catch(()=>{});},2500);
  },0);
}
/* ── insérer un fichier .conceptcad ou .miniFusion (copie : il devient un composant du composant actif) ── */
async function asmCmdInsert(){
  if(asmMode!=='asm')asmEnter();
  if(MFF_FS)return asmCmdLinkInsert(); // Chrome / Edge : Lier ou Copier (47-composants-lies)
  let txt=null,name='';
  try{
    if(MFF_FS){
      const o={types:MFF_TYPES,multiple:false};if(mffFolder)o.startIn=mffFolder;
      const [h]=await window.showOpenFilePicker(o);if(!h)return;
      const f=await h.getFile();txt=await mffFileText(f);name=f.name;
    }else{
      const f=await new Promise(res=>{const i=document.createElement('input');i.type='file';i.accept='.conceptcad,.gz,.miniFusion,.json';i.onchange=()=>res(i.files&&i.files[0]);i.click();});
      if(!f)return;txt=await mffFileText(f);name=f.name;
    }
  }catch(e){if(!(e&&e.name==='AbortError'))alert('Lecture impossible : '+(e&&e.message||e));return;}
  if(txt!=null)await asmInsertText(txt,name);
}
function asmTreeOfFile(top){
  // Arbre de composants d'un fichier (pièce seule, V0.6.0 ou V0.6.1), sans toucher à l'état
  const topDoc=docFromSerial(top);
  const t=top.asm?asmTreeFromSerial(top.asm,topDoc):null;
  return t||{name:top.name,root:'_r',comps:[{id:'_r',kind:'comp',name:String(top.name||'Composant'),doc:topDoc,occ:[],link:null}],active:'_r'};
}
async function asmInsertText(txt,name){
  // Copie un projet (pièce seule ou assemblage) : sa racine devient un composant enfant du
  // composant actif, avec sa géométrie ; ses sous-composants restent imbriqués, ses
  // alignements internes suivent (identifiants renouvelés).
  let b;try{b=JSON.parse(txt);}catch(e){alert('Fichier illisible.');return false;}
  const top=(b&&b.bundle===1&&b.doc)?b.doc:b; // ancien .minifusion.json : document nu
  if(!top||!Array.isArray(top.features)){alert('Ce n’est pas un projet ConceptCAD.');return false;}
  const t=asmTreeOfFile(top);
  // Déjà inséré ? Mêmes identifiants de fonctions qu'un composant présent : les caches FAO
  // (clés par posage / opération) seraient partagés entre deux composants indépendants.
  const ids=new Set();t.comps.forEach(c=>(c.doc.features||[]).forEach(f=>{if(f&&f.id)ids.add(f.id);}));
  asmEnsure();
  const dup=ids.size&&asm.comps.some(c=>(c.doc.features||[]).some(f=>ids.has(f.id)));
  if(dup&&!confirm('Ce fichier semble déjà présent dans l’assemblage (mêmes fonctions).\nLe réinsérer crée un composant INDÉPENDANT, dont les parcours FAO partagent leur cache avec l’autre.\nPour répéter le même composant, utilisez plutôt « Occurrence ».\n\nInsérer quand même ?'))return false;
  if(b&&b.bundle===1){try{await bundleStoreCaches(b);}catch(e){}}
  const owner=asmActiveComp();
  asmPush('insérer « '+(name||top.name||'fichier')+' »');
  const base=String(name||top.name||'Composant').replace(/\.(conceptcad|miniFusion|minifusion|json)$/i,'').replace(/\.minifusion$/i,'');
  // identifiants neufs : composants, occurrences, chemins des alignements
  const cm={},om={};
  t.comps.forEach(c=>{cm[c.id]=uid('cp');c.occ.forEach(o=>{om[o.id]=uid('oc');});});
  const neufs=t.comps.map(c=>{
    const nm=c.id===t.root?base:c.name;c.doc.name=nm;
    const M=id=>om[id]||id;
    batOccRemap(c.doc,M); // V1.35.0 : le bâti et ses portes suivent leurs pièces (48-composants-rexroth-bati)
    return {id:cm[c.id],kind:'comp',name:nm,doc:c.doc,link:null,occ:c.occ.map(o=>Object.assign({},o,{id:om[o.id],comp:cm[o.comp],
      align:asmAlignRemap(o.align,M),
      pat:asmPatOccRemap(o.pat,M),cons:asmConsRemap(o.cons,M)})),pats:asmPatRemap(c.pats,M)}; // répétitions (48) : sources et instances renommées
  });
  {const L=asmLinkOwner(owner);if(L)neufs.forEach(c=>{c.of=L.id;});} // inséré dans un composant lié : il en fait partie
  neufs.forEach(c=>asm.comps.push(c));
  // à droite de ce qui est déjà affiché
  let dx=0;try{const box=new THREE.Box3();asmSceneGet().getObjectByName('asmOcc').traverse(m=>{if(m.isMesh)box.expandByObject(m);});if(!box.isEmpty())dx=box.max.x+20;}catch(e){}
  const o=asmNewOccObj(cm[t.root],base+':1',{o:[dx,0,0],x:[1,0,0],y:[0,1,0],z:[0,0,1]});
  owner.occ.push(o);
  try{asmBuildSnapshots();}catch(e){}
  asmResolve();
  asmSelId=o.id;
  asmNotify();
  try{faceEl.textContent='Inséré : « '+base+' » ('+neufs.length+' composant(s)) dans « '+owner.name+' ». Placez-le ou alignez un repère.';}catch(e){}
  return true;
}
// V1.3.32 (Fred, 03/12 : « Ajoute le raccourci A dans CAO/Assemblage pour revenir au mode Assemblage ») :
// A = bouton « 🧩 Assembler » du fil d'Ariane, depuis Modéliser (pièce d'un assemblage), hors saisie et hors esquisse.
function asmVersAssembler(){
  if(!asm||!asmOn()||asmMode==='asm')return false;
  const P=asm.path.slice(),c=asmActiveComp();if(!c)return false;
  if(!c.occ.length&&P.length)asmShow(P.slice(0,-1),'asm',P[P.length-1]);else asmShow(P,'asm');
  return true;
}
window.addEventListener('keydown',e=>{
  if((e.key!=='a'&&e.key!=='A')||e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||e.repeat)return;
  const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT'||t.isContentEditable))return;
  if(typeof skEdit!=='undefined'&&skEdit)return;
  if(typeof viewFaoActive==='function'&&viewFaoActive())return; // FAO : pas de navigation d'assemblage
  try{const ov=$('sketchOverlay');if(ov&&ov.classList.contains('open'))return;}catch(err){}
  if(asmVersAssembler())e.preventDefault();
});
