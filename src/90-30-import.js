/* ---------- import / export ---------- */
// ── Géométrie vivante des imports (STEP / STL) ───────────────────────────────
// Un import n'a AUCUNE forme paramétrique : sa géométrie EST le mesh `f._mesh`,
// réutilisé tel quel à chaque rejeu. Trois pièges, tous corrigés ici :
//   1) `commitPrev()` / `clearBodies()` retiraient ce mesh de la scène à chaque rejeu
//      → le STEP disparaissait dès la création d'une esquisse (bodies le contient
//      toujours, l'objet n'est plus dans la scène). → importMeshesOfDoc().
//   2) `docSnap()` strippe `_mesh` (JSON) → annuler/rétablir rendait le corps fantôme
//      (entrée présente, rien d'affiché). → importHydrate() le re-broche.
//   3) le shape OCCT était détruit en fin d'import → classification des arêtes
//      tangentes impossible ensuite. → calculée tant qu'il vit, stockée ICI.
//   4) il n'était plus conservé DU TOUT → la voie exacte n'avait rien à unir ni à
//      soustraire (« découpe dans le vide » sur un STEP). → `entry.brep`, libéré
//      par la purge de la table comme le mesh.
// Table délibérément hors `doc` : jamais sérialisée, jamais dans `docHash`,
// jamais par instantané d'annulation — elle survit à tout rechargement d'état.
// Propriété : le mesh est LA TABLE qui en décide — il est libéré exactement quand
// son entrée est retirée (id absent de doc.features ET de toutes les piles
// d'annulation), donc jamais pendant un aller-retour annuler/rétablir.
const importGeom=new Map(); // id fonction -> {mesh, edges, faoGeo, brep}
function importMeshesOfDoc(){
  // Meshes des imports ENCORE DANS LE DOCUMENT : à afficher, donc à préserver.
  const s=new Set();
  try{
    (doc.features||[]).forEach(f=>{
      if(!f||f.type!=='import')return;
      if(f._mesh)s.add(f._mesh);
      const e=importGeom.get(f.id);if(e&&e.mesh)s.add(e.mesh);
    });
  }catch(e){}
  return s;
}
function importOwnedMeshes(){
  // Tous les meshes entretenus par la table (dont ceux d'une fonction momentanément
  // annulée : ni affichés, mais RÉUTILISABLES au retour → jamais libérés ici).
  const s=new Set();
  try{for(const e of importGeom.values())if(e&&e.mesh)s.add(e.mesh);}catch(e){}
  return s;
}
function importIdStillReachable(id){
  // Annuler retire la fonction du document mais son instantané (JSON) la remettra
  // peut-être : tant que l'id existe dans une pile, la géométrie doit rester.
  try{
    const piles=[docUndoStack,docRedoStack];
    for(const p of piles){
      if(!p)continue;
      for(let i=0;i<p.length;i++){const e=p[i];if(e&&typeof e.snap==='string'&&e.snap.indexOf(id)>=0)return true;}
    }
  }catch(e){}
  // V1.8.17 : annuler une opération d'ASSEMBLAGE retire aussi des composants entiers (sous-composant créé depuis un
  // STEP) ; leur import n'est plus nulle part ailleurs que dans ces piles-là : Ctrl+Y rendait une pièce vide
  try{
    for(const p of [asmUndoStack,asmRedoStack])for(const e of p){
      const s=e&&e.snap;if(!s)continue;
      if((s.comps||[]).some(c=>c&&c.doc&&(c.doc.features||[]).some(f=>f&&f.id===id)))return true;
      for(const k in (s.docs||{}))if(String(s.docs[k]).indexOf(id)>=0)return true;
    }
  }catch(e){}
  return false;
}
function importHydrate(){
  // Re-broche `_mesh` (un instantané d'annulation l'a stripé) et libère les entrées
  // dont la fonction n'existe plus nulle part.
  const vivant=new Set();
  try{
    (doc.features||[]).forEach(f=>{
      if(!f||f.type!=='import')return;
      vivant.add(f.id);
      if(f._mesh){if(!importGeom.has(f.id))importGeom.set(f.id,{mesh:f._mesh});}
      else{const e=importGeom.get(f.id);if(e&&e.mesh)f._mesh=e.mesh;}
    });
  }catch(e){}
  // Les imports des AUTRES composants de l'assemblage vivent aussi (la table est commune à tous)
  try{if(asm)asm.comps.forEach(c=>((c.doc&&c.doc.features)||[]).forEach(f=>{if(f&&f.type==='import')vivant.add(f.id);}));}catch(e){}
  for(const id of Array.from(importGeom.keys())){
    if(vivant.has(id)||importIdStillReachable(id))continue;
    const e=importGeom.get(id);importGeom.delete(id);
    try{if(e&&e.mesh&&e.mesh.geometry)e.mesh.geometry.dispose();}catch(_){}
    try{if(e&&e.faoGeo&&e.faoGeo.dispose)e.faoGeo.dispose();}catch(_){}
    try{if(e&&e._faoGeoFine&&e._faoGeoFine.dispose)e._faoGeoFine.dispose();}catch(_){}
    try{if(e&&e.brep)e.brep.delete();}catch(_){} // solide exact : même vie que le mesh
  }
  try{importSrcMenage(vivant);}catch(_){} // V1.35.1 : tables gardées et octets des sources que plus rien ne cite
}
// V1.34.0 : sur le site GitHub, Importer propose d'abord les STEP du dossier Exemples (97-fichiers-site-exemples)
$('btnImport').onclick=()=>{try{if(exSiteActif()){exFenetre('import');return;}}catch(e){}$('fileImport').click();};
$('fileImport').addEventListener('change',async e=>{
  const f=e.target.files[0];if(!f)return;
  e.target.value='';
  await importFichier(f);
});
async function importFichier(f){
  // V1.8.7 : très gros STEP → choisir d'abord les sous-ensembles à garder (90-32-step-tri-fenetre.js)
  if(/\.ste?p$/i.test(f.name)&&f.size>=STTRI_SEUIL){f=await stTriFenetre(f);if(!f)return;}
  if(/\.(x_[tb]|xmt_txt|xmt_bin)$/i.test(f.name)){alert('Fichier Parasolid (X_T) : format fermé de Siemens, illisible par le noyau libre.\nRéexportez la pièce en STEP (ou IGES) depuis le logiciel d’origine — SolidWorks, NX, Solid Edge… savent tous le faire.');return;}
  // V0.99.33 : corps de la pièce ou pièce à assembler (demande de Fred)
  const ou=await importAskWhere(f.name);
  if(ou==='cancel')return;
  if(ou==='asm'){await importAsComponent(f);return;}
  if(/\.stou?l$/i.test(f.name)){await importSTL(f);}
  else{await importSTEP(f);}
}
/* ---- V0.99.33 : à l'import, nouveau corps de la pièce ou pièce à assembler ----
   Fred : « lors de l'import, on pourrait demander si l'on veut un nouveau corps de pièce ou
   une pièce à assembler ». Pièce à assembler = un composant neuf, enfant du composant actif,
   qui contient la fonction import (même chemin que d'habitude : importSTEP / importSTL
   dans le document du composant), puis retour en mode Placer, l'occurrence sélectionnée,
   posée à droite de ce qui est déjà là. Défaut : « pièce à assembler » si l'on est déjà en
   mode Placer, sinon « nouveau corps ». */
function importAskWhere(name){
  const enAsm=typeof asmMode!=='undefined'&&asmMode==='asm';
  return mffAsk('Importer « '+name+' » :',[
    ['body','Nouveau corps dans la pièce',!enAsm],
    ['asm','Pièce à assembler (nouveau composant)',enAsm],
    ['cancel','Annuler']]);
}
async function importAsComponent(file){
  if(typeof skEdit!=='undefined'&&skEdit){try{faceEl.textContent='Fermez d’abord l’esquisse.';}catch(e){}return false;}
  const stl=/\.stou?l$/i.test(file.name);
  if(!stl&&!occHas()){alert('Moteur STEP (OCCT) pas encore chargé — réessayez dans quelques secondes.');return false;}
  const base=file.name.replace(/\.[^.]+$/,'');
  // à droite de ce qui est déjà affiché (comme « Insérer »), mesuré avant de quitter la vue
  let dx=0;
  try{if(asmMode==='asm'){const box=new THREE.Box3();asmSceneGet().getObjectByName('asmOcc').traverse(m=>{if(m.isMesh)box.expandByObject(m);});if(!box.isEmpty())dx=box.max.x+20;}}catch(e){}
  if(!dx)try{const box=new THREE.Box3();(bodies||[]).forEach(b=>{if(b&&b.mesh&&b.visible!==false)box.expandByObject(b.mesh);});if(!box.isEmpty())dx=box.max.x+20;}catch(e){}
  asmEnsure();asmLeavePart();
  const back=asm.path.slice();
  const r=asmNewComp(base);if(!r)return false;
  r.occ.fr.o[0]=dx;
  asmShow(back.concat(r.occ.id),'part');
  const n0=(doc.features||[]).length;
  if(stl)await importSTL(file);else await importSTEP(file);
  if((doc.features||[]).length===n0){
    // import refusé (fichier illisible…) : le composant vide part, rien ne reste
    asmShow(back,'asm');
    try{asmDeleteOcc(r.occ.id,true);asmNotify();}catch(e){}
    return false;
  }
  asmShow(back,'asm',r.occ.id);
  try{asmNotify();}catch(e){}
  try{faceEl.textContent='Importé comme pièce à assembler : « '+base+' » dans « '+r.owner.name+' ». Placez-la ou alignez un repère · double-clic = modéliser.';}catch(e){}
  return true;
}
/* ---------- 2026-10-15-004 : la SOURCE d'un import est persistée ----------
   Retour : « quand on sauvegarde la pièce avec le STEP et des usinages, le fichier
   n'est pas rechargé car manquant. Pourtant le .miniFusion fait 30 Mo ! » — les
   30 Mo étaient les trajectoires ; la géométrie importée n'était JAMAIS écrite
   (deserialise la jetait, avec l'alerte « réimportez le STEP/STL »).
   Désormais : les octets du fichier d'origine sont gardés (mémoire + IndexedDB,
   clé = empreinte du contenu) ; la fonction import ne porte que la référence
   f.src={fmt,key,size,file} — le JSON du document, l'autosave et les instantanés
   d'annulation restent légers. Le .miniFusion EMBARQUE ces octets (base64) : à
   l'ouverture, le STEP est rejoué avec le MÊME id de fonction, donc le corps, les
   enlèvements et les opérations FAO qui le visent retrouvent leur cible.
   Anciens fichiers (sans source) : la fonction est conservée « à réimporter » ;
   importer un fichier du même nom la rebranche (même id, usinages conservés). */
const importSrc=new Map(); // 'impsrc:<empreinte>' -> Uint8Array (fichier d'origine)
function importSrcKey(u8){
  let h=2166136261;for(let i=0;i<u8.length;i++){h^=u8[i];h=Math.imul(h,16777619);}
  return 'impsrc:'+(h>>>0).toString(36)+'_'+u8.length;
}
function importU8ToB64(u8){
  let out='';const CH=0x8000;
  for(let i=0;i<u8.length;i+=CH)out+=String.fromCharCode.apply(null,u8.subarray(i,i+CH));
  return btoa(out);
}
function importB64ToU8(b64){
  const t=atob(b64);const u=new Uint8Array(t.length);
  for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);
  return u;
}
async function importSrcPut(key,u8){
  importSrc.set(key,u8);importSrcVues.delete(key); // V1.35.1 : posée (de nouveau) : gardée tant qu'un document ne l'a pas citée
  try{await idbSet(key,u8);importSrcSures.add(key);}catch(e){} // F5 / autosave : relu depuis l'IndexedDB
}
async function importSrcGet(key){
  if(importSrc.has(key))return importSrc.get(key);
  try{
    const v=await idbGet(key);
    if(v){const u=(v instanceof Uint8Array)?v:new Uint8Array(v.buffer||v);importSrc.set(key,u);importSrcSures.add(key);return u;}
  }catch(e){}
  return null;
}
/* V1.35.1 : MÉMOIRE RENDUE. importSrc n'était vidée nulle part, ni les tables gardées pour Ctrl+Z / Ctrl+Y d'une
   suppression définitive ou d'un sous-composant (importDefPile, 90-34) : chaque STEP importé ou réécrit, son solide
   du noyau et ses maillages restaient jusqu'au rechargement de la page (STEP de 55 à 300 Mo : plusieurs fois sa taille).
   À chaque rejeu (importHydrate), ce que plus rien ne cite — ni un document ouvert, ni un composant, ni une pile
   d'annulation — est rendu : tables libérées (forme du noyau, maillages), octets retirés de la mémoire. Prudences :
   - seulement une source déjà VUE citée par un document (importSrcVues) : posée mais pas encore citée (ouverture
     en cours, pièce dérivée, lien), elle reste ;
   - seulement si sa copie du poste est sûre (importSrcSures : IndexedDB écrite ou relue) : importSrcGet la rend
     encore. La copie du poste, elle, n'est pas effacée (brouillon du redémarrage, autre onglet). */
const importSrcVues=new Set(),importSrcSures=new Set(),importSrcPileCles=new WeakMap();
function importSrcCitees(piles){
  // Clés de source citées par les documents ouverts ; piles : + tout ce qu'Annuler / Rétablir peut rendre
  // (piles du document, de chaque composant — c._rt —, de l'assemblage et ses composants retirés)
  const S=new Set(),RE=/impsrc:[0-9a-z]+_[0-9]+/g;
  const deDoc=d=>(d&&d.features||[]).forEach(f=>{if(f&&f.src&&typeof f.src.key==='string')S.add(f.src.key);});
  const texte=(e,t)=>{let K=importSrcPileCles.get(e);if(!K){K=[];t.forEach(s=>{if(typeof s==='string')K.push(...(s.match(RE)||[]));});importSrcPileCles.set(e,K);}K.forEach(k=>S.add(k));}; // lu une fois par étape
  const pile=p=>(Array.isArray(p)?p:[]).forEach(e=>{if(e&&typeof e==='object')texte(e,[e.snap]);});
  const vus=new Set(),comp=c=>{if(!c||vus.has(c))return;vus.add(c);deDoc(c.doc);if(piles&&c._rt){pile(c._rt.undo);pile(c._rt.redo);}};
  try{deDoc(doc);}catch(e){}
  try{if(typeof asm!=='undefined'&&asm)asm.comps.forEach(comp);}catch(e){}
  if(!piles)return S;
  try{pile(docUndoStack);pile(docRedoStack);}catch(e){}
  try{[asmUndoStack,asmRedoStack].forEach(p=>p.forEach(e=>{const s=e&&e.snap;if(!s||typeof s!=='object')return;
    (s.comps||[]).forEach(comp);texte(e,Object.keys(s.docs||{}).map(k=>s.docs[k]));}));}catch(e){}
  return S;
}
function importSrcMenage(vivant){
  // vivant : identifiants des fonctions import des documents ouverts (importHydrate). → nombre de tables et de sources rendues
  const C=importSrcCitees(false);let aVoir=false;
  importSrcVues.forEach(k=>{if(!C.has(k))aVoir=true;});
  importDefPile.forEach((m,id)=>{if(vivant&&!vivant.has(id))aVoir=true;m.forEach((e,k)=>{if(!C.has(k))aVoir=true;});});
  C.forEach(k=>importSrcVues.add(k));
  if(!aVoir)return 0; // cas courant : rien à chercher dans les piles
  const A=importSrcCitees(true),tenues=new Set(importGeom.values());let n=0;
  importDefPile.forEach((m,id)=>{
    const partie=!!vivant&&!vivant.has(id)&&!importIdStillReachable(id); // sa fonction n'existe plus nulle part
    m.forEach((e,k)=>{if(!partie&&A.has(k))return;
      // encore en place (même fichier rouvert sur une autre source : importSrcCoherent la remplace au rejeu) : au passage suivant
      if(e&&tenues.has(e))return;
      m.delete(k);n++;if(!e)return;
      try{if(e.mesh&&e.mesh.geometry)e.mesh.geometry.dispose();}catch(_){}
      try{if(e.faoGeo&&e.faoGeo.dispose)e.faoGeo.dispose();}catch(_){}
      try{if(e._faoGeoFine&&e._faoGeoFine.dispose)e._faoGeoFine.dispose();}catch(_){}
      try{if(e.brep&&!e.brep.isDeleted())e.brep.delete();}catch(_){} // déjà libérée avec sa fonction par importHydrate : rien
    });
    if(!m.size)importDefPile.delete(id);});
  importSrcVues.forEach(k=>{if(A.has(k)||!importSrcSures.has(k))return;importSrcVues.delete(k);if(importSrc.delete(k))n++;});
  return n;
}
function importPlaceholder(name){
  // Fonction import d'un ancien fichier, restée sans géométrie : même nom → on s'y
  // rebranche ; sinon, s'il n'en reste qu'UNE, on propose (le nom du fichier sur le
  // disque diffère souvent : « Cavité(Symétrie miroir) » ↔ « Cavité.step »).
  const att=(doc.features||[]).filter(f=>f&&f.type==='import'&&!f._mesh&&!importGeom.has(f.id));
  const m=att.find(f=>f.name===name);
  if(m)return m;
  if(att.length===1&&confirm('Rebrancher « '+name+' » sur l\'import manquant « '+att[0].name+' » ?\n(usinages et opérations qui le visent conservés)\n\nAnnuler = l\'ajouter comme nouvel import.'))return att[0];
  return null;
}
function importAttach(name,fmt,u8,entry,fileName){
  // Fonction import : nouvelle, ou rebranchement d'une fonction « à réimporter ».
  const key=importSrcKey(u8);
  importSrcPut(key,u8); // mémoire immédiate ; écriture IndexedDB en tâche de fond (l'import n'attend pas)
  const src={fmt,key,size:u8.length,file:fileName};
  const ph=importPlaceholder(name);
  if(ph){
    docPushUndo('réimport '+name);
    entry.srcKey=key;if(entry._edgesARanger){delete entry._edgesARanger;importEdgesSave(entry);}ph.src=src;ph._mesh=entry.mesh;importGeom.set(ph.id,entry);importSkRanger(entry);
    sel={kind:'feature',id:ph.id};
    viewSaved=null; // V1.0.7 : nouvel import → recadrage
    markDirty();builtVersion=-1;builtHash=null;rebuild();showAll();
    return ph.id;
  }
  const id=uid('im');
  entry.srcKey=key; // V1.3.43 : arêtes classées gardées sur le poste
  if(entry._edgesARanger){delete entry._edgesARanger;importEdgesSave(entry);} // V1.8.8 : classées par le worker
  importGeom.set(id,entry);
  importSkRanger(entry);
  const nf={id,type:'import',name,visible:true,_mesh:entry.mesh,src};
  const ud=entry.mesh.geometry&&entry.mesh.geometry.userData; // absent hors THREE réel (tests)
  if(ud&&ud.impOcc){
    // V0.99.40 : les couleurs du fichier d'abord ; sans elles, une couleur par pièce (palette)
    // V1.8.8 : couleurs déjà lues par le worker (importStepMesures) → pas de seconde lecture du fichier
    const pret=entry.stepCol;delete entry.stepCol;
    const sc=fmt!=='step'?null:pret!==undefined?(Array.isArray(pret)&&pret.length===ud.impOcc.nOcc?pret:null):importStepColors(u8,ud.impOcc.nOcc);
    if(sc){nf.stepCol=sc;nf.colMode='file';}else nf.colMode='piece'; // STEP à plusieurs solides : multicolore d'emblée
  }
  addFeature(nf);
  return id;
}
function importStlBuild(u8){
  const geo=parseSTL(u8.buffer.slice(u8.byteOffset,u8.byteOffset+u8.byteLength));
  if(!geo)throw new Error('STL illisible');
  // centre la pièce
  geo.computeBoundingBox();const c=geo.boundingBox.getCenter(new THREE.Vector3());geo.translate(-c.x,-c.y,-c.z);
  return {mesh:new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:0x0a84ff}))};
}
async function importSTL(file){
  const u8=new Uint8Array(await file.arrayBuffer());
  let entry;try{entry=importStlBuild(u8);}catch(e){alert('STL illisible.');return;}
  const id=importAttach(file.name.replace(/\.[^.]+$/,''),'stl',u8,entry,file.name);
  sel={kind:'feature',id};viewSaved=null;markDirty();rebuild();showAll(); // V1.0.7 : nouvel import → recadrage
}
let _importRestoring=null; // restauration en cours (promesse), sinon null
let _importRestoringDe=null; // V1.7.55 : assemblage d'une relecture de fond (tout) ; un autre fichier ouvert ne l'attend pas
function importDiffere(c){
  // V1.7.55 (Fred, MERLIN-44-000 : STEP de 75 Mo) : pièce dont l'image gardée est complète → son STEP n'est pas
  // nécessaire pour afficher l'assemblage ; il est relu après, en fond. Jamais une dérivée, ni une pièce visée par
  // un point d'accroche dont les faces ne sont pas gardées.
  try{
    if(!c||!c.doc||c.doc===doc||!c._snap||!c._snap.cached||!c._snap.exact||c._stale)return false;
    if((c.doc.derive||[]).length||(c.doc.features||[]).some(f=>f&&f.derive))return false;
    return asmSnapFresh(c)||!asmSnapUses().some(u=>u.comp===c.id);
  }catch(e){return false;}
}
function importPoserTout(d){
  // Besoin immédiat (PLAN, faces exactes) des STEP d'une pièce dont la relecture est différée : sur la page
  let n=0;
  (d&&d.features||[]).forEach(f=>{
    if(!f||f.type!=='import'||f.visible===false||f._mesh||importGeom.has(f.id)||!f.src||!f.src.key||f.src.fmt==='stl')return;
    const u8=importSrc.get(f.src.key);if(!u8)return;
    let e=null;try{e=importStepBuild(u8);}catch(err){return;}
    e.srcKey=f.src.key;importGeom.set(f.id,e);f._mesh=e.mesh;n++;
  });
  return n;
}
async function importRestorePending(opts){
  // opts.sansRejeu (V0.94.6) : l'appelant (ouverture) calcule la pièce lui-même juste après
  // Rejoue les imports du document à partir de leur source persistée. Appelée à
  // l'ouverture (deserialise, qui l'ATTEND) et quand le noyau OCCT devient prêt (F5).
  // Restauration déjà en cours (noyau prêt pendant une ouverture) : on l'attend puis on
  // relance — elle visait peut-être l'ANCIEN document, dont elle saute les fonctions
  // (« document remplacé ») ; avant, l'appel rendait 0 et le nouveau document restait sans STEP.
  // V0.87.0 : aussi les imports des AUTRES composants d'un assemblage (corps dérivé d'une pièce
  // insérée : sans lui, sa soustraction manquait à l'ouverture, puis la vérification des dérivées
  // rejouait toute la source, ≈ 1 min, pour la retrouver). Leur image est refaite ensuite.
  while(_importRestoring&&!(_importRestoringDe&&_importRestoringDe!==asm)){try{await _importRestoring;}catch(e){}}
  const fond=!!(opts&&opts.tout);
  const want=f=>f&&f.type==='import'&&!f._mesh&&!importGeom.has(f.id)&&f.src&&f.src.key;
  // V1.7.55 : images des pièces lues d'abord ; celles qui en ont une complète n'attendent pas leur STEP
  if(!fond)try{if(asm&&asm.comps.length>1&&asm.comps.some(c=>c&&c.doc&&c.doc!==doc&&(c.doc.features||[]).some(want)))await asmCacheFill();}catch(e){}
  const todo=(doc.features||[]).filter(want).map(f=>({f,d:doc,c:null}));
  try{if(typeof asm!=='undefined'&&asm)asm.comps.forEach(c=>{if(c&&c.doc&&c.doc!==doc&&(fond||!importDiffere(c)||!(c._impDiff=(c.doc.features||[]).some(want))))(c.doc.features||[]).filter(want).forEach(f=>todo.push({f,d:c.doc,c}));});}catch(e){}
  if(!todo.length)return 0;
  if(todo.some(t=>t.f.src.fmt!=='stl')&&!occHas())return 0; // occtFinishBoot relancera
  let fin;const moi=_importRestoring=new Promise(r=>{fin=r;});_importRestoringDe=fond?asm:null;const doc0=doc;let n=0;const miss=[],others=new Set(),lus=new Map(); // src.key -> table déjà lue (V1.3.44)
  try{
    for(const {f,d,c} of todo){
      const u8=lus.has(f.src.key)?true:await importSrcGet(f.src.key); // déjà lue : octets inutiles
      if(!u8){miss.push(f.name);continue;}
      if(!(d.features||[]).includes(f))continue; // document remplacé entre-temps
      if(c&&!(asm&&asm.comps.includes(c)))continue;
      if(importGeom.has(f.id))continue; // même identifiant dans un autre composant : déjà posé
      try{
        let e=null;
        if(f.src.fmt!=='stl'&&lus.has(f.src.key))try{e=importEntryDup(lus.get(f.src.key));}catch(err){e=null;} // même STEP : lu une fois
        if(!e){const b=u8===true?await importSrcGet(f.src.key):u8;if(!b)throw new Error('source');e=(f.src.fmt==='stl')?importStlBuild(b):(await importGeoLire(f.src.key)||await importStepAPart(b,f.src.key,fond));if(!e){const t0=performance.now();e=importStepBuild(b);importGeoGarder(f.src.key,e,performance.now()-t0);}}
        if(!(d.features||[]).includes(f)||importGeom.has(f.id)){try{e.brep&&e.brep.delete();}catch(err){}continue;} // document remplacé pendant la lecture
        if(f.src.fmt!=='stl'){e.srcKey=f.src.key;await importEdgesLoad(e);await importSkLoad(e);if(!lus.has(f.src.key))lus.set(f.src.key,e);} // V1.3.43 : arêtes déjà classées sur ce poste
        importGeom.set(f.id,e);f._mesh=e.mesh;
        if(c)others.add(c);else n++;
      }catch(err){miss.push(f.name);}
    }
  }finally{if(fond&&asm)asm.comps.forEach(c=>{delete c._impDiff;});if(_importRestoring===moi){_importRestoring=null;_importRestoringDe=null;}fin();}
  // V1.8.32 : pièces retouchées (couleur, matériau…) pendant la lecture de fond de leur STEP : image refaite maintenant
  if(fond&&asm){const L=asm.comps.filter(c=>c&&c._apresLecture);
    if(L.length){L.forEach(c=>{delete c._apresLecture;c._stale=true;});setTimeout(()=>{try{asmBuildSnapshots();asmNotify();renderTree();}catch(e){}},0);}}
  // pièce ouverte pendant que son STEP était relu en fond : redessinée avec lui
  if(fond&&(n||(doc!==doc0&&[...others].some(c=>c.doc===doc)))){builtVersion=-1;builtHash=null;builtEngine=null;try{rebuild();}catch(e){}}
  if(others.size){
    // image prise sans la forme importée : à refaire (asmAfterLoad attend cette restauration)
    others.forEach(c=>{if(c._snap&&!c._snap.cached)c._stale=true;});
    // V0.99.16 : pas pendant l'ouverture (sansRejeu : deserialise, noyau prêt) — les images des composants
    // (fichier, poste) ne sont pas encore lues ; asmAfterLoad / la fin du chargement refont les instantanés
    // après elles (assemblage enregistré avec ses images : 2 pièces rejouées en entier, 30 s figées)
    try{if(!asmRestoreHold&&!(opts&&opts.sansRejeu))asmBuildSnapshots();}catch(e){}
    // V1.8.17 : lus en fond après l'ouverture, leurs pièces manquaient dans l'arbre jusqu'au prochain clic
    if(fond)try{renderTree();}catch(e){}
  }
  if(n&&opts&&opts.sansRejeu){builtVersion=-1;builtHash=null;builtEngine=null;}
  else if(n){
    builtVersion=-1;builtHash=null;builtEngine=null;rebuild();if(!viewUserMoved)showAll();
    try{const t=faceEl.textContent.replace(/\n?[^\n]*STEP en cours de restauration/g,'');faceEl.textContent=(t?t+'\n':'')+n+' import(s) restauré(s).';}catch(e){}
  }
  if(miss.length)try{faceEl.textContent='Import(s) sans source : '+miss.join(', ')+' — réimportez le fichier (même nom : il se rebranche sur la fonction existante).';}catch(e){}
  return n;
}
function parseSTL(buf){
  try{
    const dv=new DataView(buf);let off=0;
    const txt=new TextDecoder().decode(buf.slice(0,80));
    if(txt.trim().startsWith('solid')){
      const s=new TextDecoder().decode(buf);const vs=[];
      const re=/vertex\s+([-\d.e+]+)\s+([-\d.e+]+)\s+([-\d.e+]+)/gi;let m;
      while((m=re.exec(s))){vs.push(parseFloat(m[1]),parseFloat(m[2]),parseFloat(m[3]));}
      if(vs.length>=9){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vs,3));g.computeVertexNormals();return g;}
    }
    const n=dv.getUint32(80,true);const pos=new Float32Array(n*9);
    for(let i=0;i<n;i++){const b=84+i*50;
      pos[i*9]=dv.getFloat32(b,true);pos[i*9+1]=dv.getFloat32(b+4,true);pos[i*9+2]=dv.getFloat32(b+8,true);
      pos[i*9+3]=dv.getFloat32(b+12,true);pos[i*9+4]=dv.getFloat32(b+16,true);pos[i*9+5]=dv.getFloat32(b+20,true);
      pos[i*9+6]=dv.getFloat32(b+24,true);pos[i*9+7]=dv.getFloat32(b+28,true);pos[i*9+8]=dv.getFloat32(b+32,true);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.computeVertexNormals();return g;
  }catch(e){return null;}
}
async function importSTEP(file){
  if(!occHas()){alert('Moteur STEP (OCCT) pas encore chargé — réessayez dans quelques secondes (page servie en http:// de préférence).\nEn attendant : import STL OK, extrusions OK.');return;}
  let nom=/\.ig(e)?s$/i.test(file.name)?'IGES':'STEP';
  try{
    const u8=new Uint8Array(await file.arrayBuffer());
    const iges=importIsIges(u8);if(iges)nom='IGES';
    if(!iges&&/\.ig(e)?s$/i.test(file.name))throw new Error('ce fichier .igs ne ressemble pas à un IGES (lignes de 80 caractères)');
    // V1.7.54 : gros fichier lu à part, la page garde la main (bandeau affiché, clics retenus)
    let entry=null;
    const d0=doc;
    if(u8.length>=IMPORT_WK_OCTETS){
      try{regenUiShow('Lecture du fichier '+nom+'…');await regenFrame();entry=await importStepAPart(u8);}finally{try{regenUiHide();}catch(e){}}
      if(doc!==d0){try{entry&&entry.brep&&entry.brep.delete();}catch(e){}faceEl.textContent=nom+' : import abandonné, la pièce a changé pendant la lecture.';return;}
    }
    if(!entry)entry=importStepBuild(u8);
    importAttach(file.name.replace(/\.[^.]+$/,''),iges?'iges':'step',u8,entry,file.name);
    viewSaved=null; // V1.0.7 : nouvel import → recadrage
    markDirty();rebuild();showAll();
    let msg=nom+' importé : '+file.name;
    const L=iges&&importIgesSolidify.last;
    if(L&&L.nAutre)msg+=' — '+(L.nSol?L.nSol+' solide(s) et ':'')+L.nAutre+' surface(s) non fermée(s), gardée(s) en surfaces';
    else if(L&&L.nSol)msg+=' — faces cousues en '+L.nSol+' solide(s)';
    faceEl.textContent=msg;
  }catch(e){alert('Import '+nom+' impossible : '+((e&&e.message)||'erreur interne du noyau OCCT (mémoire insuffisante ?) — rechargez la page (F5) puis réessayez'));} // exception C++ : pas de message
}
/* ---- V0.99.32 : import IGES (.igs / .iges) ----
   Même chemin que le STEP (importStepBuild) : seul le lecteur du noyau change. Le format
   est reconnu au CONTENU (colonne 73 = « S » sur la 1re ligne de 80 caractères), donc le
   rejeu, la restauration à l'ouverture et les corps dérivés (52) n'ont rien à savoir.
   Un IGES arrive presque toujours en faces libres (surfaces « 144 » sans topologie de
   solide) : on les COUD ; chaque coque fermée devient un solide (volume positif), le reste
   est gardé en surfaces — affichable, usinable, mais ni uni ni soustrait. */
function importIsIges(u8){
  if(!u8||u8.length<80)return false;
  let t='';for(let i=0;i<Math.min(u8.length,400);i++)t+=String.fromCharCode(u8[i]);
  if(/ISO-10303-21/.test(t))return false;
  const l=t.split(/\r?\n/)[0];
  return l.length>=73&&l[72]==='S';
}
const IMPORT_IGES_SEW_TOL=0.01; // mm : écarts usuels d'un IGES entre faces voisines
function importIgesSolidify(shape){
  // Faces libres d'un IGES → solide(s) cousu(s). Rend un NOUVEAU shape (l'appelant libère
  // l'entrée) ou null si rien à faire (déjà des solides, ou couture inutile).
  const E=occt.TopAbs_ShapeEnum,bin=[];
  const count=(s,t)=>{const ex=new occt.TopExp_Explorer_2(s,t,E.TopAbs_SHAPE);let n=0;try{for(;ex.More();ex.Next())n++;}finally{try{ex.delete();}catch(e){}}return n;};
  try{
    if(count(shape,E.TopAbs_SOLID)>0)return null;
    if(count(shape,E.TopAbs_FACE)<2)return null;
    const sew=occBinPush(bin,new occt.BRepBuilderAPI_Sewing(IMPORT_IGES_SEW_TOL,true,true,true,false));
    sew.Add(shape);
    sew.Perform(occBinPush(bin,new occt.Handle_Message_ProgressIndicator_1()));
    const sewn=sew.SewedShape();
    if(!sewn||sewn.IsNull())return null;
    // coques fermées → solides ; coques ouvertes et faces seules gardées telles quelles
    const bb=occBinPush(bin,new occt.BRep_Builder());
    const comp=new occt.TopoDS_Compound();bb.MakeCompound(comp);
    let nSol=0,nAutre=0;
    const ex=occBinPush(bin,new occt.TopExp_Explorer_2(sewn,E.TopAbs_SHELL,E.TopAbs_SHAPE));
    for(;ex.More();ex.Next()){
      const sh=occBinPush(bin,occShellCur(ex));
      let ferme=false;try{ferme=occt.BRep_Tool.IsClosed_1(sh);}catch(e){}
      if(ferme){
        try{
          const ms=occBinPush(bin,new occt.BRepBuilderAPI_MakeSolid_1());ms.Add(sh);
          let so=occBinPush(bin,ms.Solid());
          const gp=occBinPush(bin,new occt.GProp_GProps_1());occt.BRepGProp.VolumeProperties_1(so,gp,false,false,false);
          if(gp.Mass()<0)so=occBinPush(bin,so.Reversed());
          bb.Add(comp,so);nSol++;continue;
        }catch(e){}
      }
      bb.Add(comp,sh);nAutre++;
    }
    const fx=occBinPush(bin,new occt.TopExp_Explorer_2(sewn,E.TopAbs_FACE,E.TopAbs_SHELL)); // faces hors coque
    for(;fx.More();fx.Next()){bb.Add(comp,occBinPush(bin,occFaceCur(fx)));nAutre++;}
    try{sewn.delete();}catch(e){}
    if(!nSol&&!nAutre){try{comp.delete();}catch(e){}return null;}
    importIgesSolidify.last={nSol,nAutre};
    return comp;
  }finally{occDispose(bin);}
}
const IMPORT_IGES_PLAN_TOL=1e-3;
function importIgesAnalytic(shape){
  // V0.99.37 : SolidWorks (et d'autres) écrivent l'IGES sans plan ni cylindre : cylindres et
  // congés en « surfaces de révolution » (entité 120), faces planes en B-splines (128). La
  // suppression de face (Defeaturing) ne sait pas prolonger ces surfaces-là : tout était
  // refusé. On les remet en surfaces vraies AVANT la couture : révolutions → cylindres,
  // cônes, sphères, tores (ShapeCustom.SweptToElementary) ; B-splines planes (écart
  // < IMPORT_IGES_PLAN_TOL) → faces planes refaites sur leurs contours, même normale.
  // Rend un NOUVEAU shape (l'appelant libère l'entrée) ou null si rien n'a changé.
  const E=occt.TopAbs_ShapeEnum,bin=[];
  const ANA={Plane:1,Cylinder:1,Cone:1,Sphere:1,Torus:1};
  let s1=null,nRev=0,nPlan=0;
  try{
    const fe0=occBinPush(bin,new occt.TopExp_Explorer_2(shape,E.TopAbs_FACE,E.TopAbs_SHAPE));
    for(;fe0.More();fe0.Next()){const f=occFaceCur(fe0);if(occSurfKind(f)==='SurfaceOfRevolution')nRev++;try{f.delete();}catch(e){}}
    if(nRev&&occt.ShapeCustom&&occt.ShapeCustom.SweptToElementary){
      try{const r=occt.ShapeCustom.SweptToElementary(shape);if(r&&!r.IsNull())s1=r;}catch(e){}
    }
    const base=s1||shape;
    const rs=occBinPush(bin,new occt.BRepTools_ReShape());
    const fe=occBinPush(bin,new occt.TopExp_Explorer_2(base,E.TopAbs_FACE,E.TopAbs_SHAPE));
    for(;fe.More();fe.Next()){
      const f=occBinPush(bin,occFaceCur(fe));
      if(ANA[occSurfKind(f)])continue;
      try{
        const cr=occBinPush(bin,new occt.ShapeAnalysis_CanonicalRecognition(f));
        const pl=occBinPush(bin,new occt.gp_Pln());
        if(!cr.IsPlane(IMPORT_IGES_PLAN_TOL,pl))continue;
        const ow=occBinPush(bin,occt.BRepTools.OuterWire(f));
        if(!ow||ow.IsNull())continue;
        const mf=occBinPush(bin,new occt.BRepBuilderAPI_MakeFace(pl,ow,true));
        const wx=occBinPush(bin,new occt.TopExp_Explorer_2(f,E.TopAbs_WIRE,E.TopAbs_SHAPE));
        for(;wx.More();wx.Next()){const w=occBinPush(bin,occt.TopoDS.Wire_1(wx.Current()));if(!w.IsSame(ow))mf.Add(w);}
        if(!mf.IsDone())continue;
        const fx=occBinPush(bin,new occt.ShapeFix_Face(occBinPush(bin,mf.Face())));fx.FixOrientation_1();
        // orientation : la couture remet les faces d'accord, et importReadShape compare le
        // solide obtenu à celui des surfaces d'origine (validité, volume) avant de le garder
        rs.Replace(f,occBinPush(bin,fx.Face()));nPlan++;
      }catch(e){(importIgesAnalytic.err=importIgesAnalytic.err||[]).push(String(e&&e.message||e));}
    }
    importIgesAnalytic.last={nRev:s1?nRev:0,nPlan};
    if(!nPlan)return s1;
    const r=rs.Apply(base,E.TopAbs_SHAPE);
    if(s1)try{s1.delete();}catch(e){}
    return r&&!r.IsNull()?r:null;
  }catch(e){if(s1)try{s1.delete();}catch(e2){}return null;}
  finally{occDispose(bin);}
}
function importMemeSolides(a,b){
  // Deux formes : même nombre de solides, tous valides dans b, même volume total (1e-4).
  const E=occt.TopAbs_ShapeEnum;
  const mes=s=>{let n=0,v=0,ok=true;const ex=new occt.TopExp_Explorer_2(s,E.TopAbs_SOLID,E.TopAbs_SHAPE);
    try{for(;ex.More();ex.Next()){const so=occSolidCur(ex);try{n++;if(!occCoqueValide(so))ok=false;
      const gp=new occt.GProp_GProps_1();occt.BRepGProp.VolumeProperties_1(so,gp,false,false,false);v+=gp.Mass();gp.delete();}finally{try{so.delete();}catch(e){}}}}
    finally{try{ex.delete();}catch(e){}}return{n,v,ok};};
  try{
    const A=mes(a),B=mes(b);
    return B.ok&&A.n===B.n&&Math.abs(A.v-B.v)<=1e-4*Math.max(1,Math.abs(A.v));
  }catch(e){return false;}
}
function importReadShape(u8){
  // Octets STEP ou IGES → shape du noyau (propriété de l'appelant).
  const iges=importIsIges(u8);
  const path=iges?'/i.igs':'/i.stp'; // chemin court fixe (cf. export)
  try{occt.FS.unlink(path);}catch(e){}
  occt.FS.writeFile(path,u8);
  const reader=iges?new occt.IGESControl_Reader_1():new occt.STEPControl_Reader_1();
  try{
    reader.ReadFile(path); // statut passé en revue via NbRootsForTransfer
    if(reader.NbRootsForTransfer()<1)throw new Error('aucun solide transférable');
    reader.TransferRoots();let shape=reader.OneShape();
    if(!shape||shape.IsNull())throw new Error('fichier vide');
    if(iges){
      importIgesSolidify.last=null;importIgesAnalytic.last=null;
      const s0=importIgesSolidify(shape),info0=importIgesSolidify.last;
      const a=importIgesAnalytic(shape);
      let s=s0;
      if(a){
        // surfaces vraies gardées seulement si le résultat est aussi bon : autant de solides,
        // valides, même volume (1e-4 près) — sinon l'import d'avant V0.99.37, tel quel
        const sa=importIgesSolidify(a),infoA=importIgesSolidify.last;
        const ref=s0||shape,cand=sa||a;
        const ok=importMemeSolides(ref,cand);
        if(ok){if(s0)try{s0.delete();}catch(e){}s=sa;try{shape.delete();}catch(e){}shape=a;importIgesSolidify.last=infoA;}
        else{if(sa)try{sa.delete();}catch(e){}try{a.delete();}catch(e){}importIgesSolidify.last=info0;importIgesAnalytic.last=Object.assign({},importIgesAnalytic.last,{refus:true});}
      }
      if(s){try{shape.delete();}catch(e){}shape=s;}
    }
    return shape;
  }finally{
    try{reader.delete();}catch(e){}
    try{occt.FS.unlink(path);}catch(e){}
  }
}
function importStepBuild(u8){
  // Octets STEP (ou IGES) -> {mesh, faoGeo, edges, brep}. Synchrone, déterministe : le
  // rejeu d'un document redonne EXACTEMENT les mêmes triangles qu'à l'import.
  {
    const shape=importReadShape(u8);
    // FAO : la définition HISTORIQUE de l'import (0,5 mm / 0,5 rad), posée AVANT la
    // finesse d'affichage. Le noyau ne retesselle JAMAIS vers plus grossier : si l'on
    // commençait par le maillage fin, la demande grossière réutiliserait le fin et
    // l'outillage verrait d'autres triangles qu'aujourd'hui.
    let faoGeo=null;
    try{faoGeo=occTessellate(shape,0.5,0.5);}catch(e){faoGeo=null;}
    // MÊME déflection d'affichage que le natif (occDisplayDefl) : finesse commune,
    // ombrage identique, budget de triangles borné. Avant : 0,5 mm fixe + 0,5 rad,
    // donc un STEP toujours plus grossier qu'une pièce native.
    // Gros STEP (V0.22.4) : le maillage FAO dépasse DÉJÀ le budget d'affichage → l'affichage
    // en prend une copie. Remailler plus fin le multipliait (planches 1 à 32 : 2,2 → 5,7 M
    // triangles, ~65 s) et le budget ne peut pas le réduire : le noyau ne regrossit jamais.
    let nFao=0;try{nFao=faoGeo?Number(faoGeo.attributes.position.count)/3:0;}catch(e){} // harnais Node : compteur non numérique
    let g=null;
    if(nFao>OCC_DISPLAY_TRIS){g=faoGeo.clone();g.userData={occGroups:faoGeo.userData.occGroups};}
    else{
      const D=occDisplayDefl(shape);
      // V1.7.48 : sans occTessellateBudget — au-delà du budget il redemandait plus grossier, mais le noyau ne regrossit
      // jamais : mêmes triangles relus deux fois de plus (Carter Droit : 8 s des 25 s d'import)
      g=occTessellate(shape,D.lin,D.ang);
    }
    if(!g||!g.attributes.position.count)throw new Error('tessellation vide');
    const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x0a84ff}));
    mesh.raycast=importRaycast; // V0.23.0 : clic et zoom rapides sur les gros imports
    const entry={mesh};
    if(faoGeo)entry.faoGeo=faoGeo; // géométrie réservée à l'outillage (voir la fin du fichier)
    // Arêtes tangentes : besoin des FACES et de leur continuité (C0/G1). Le shape est
    // détruit juste en dessous (shape.delete()) — on les classe DONC ICI, une fois pour
    // toutes, et on les range dans la table. Sans ça, l'overlay « Arêtes » ne couvrait
    // jamais un STEP : le repli ne dessinait que des vives > 30°, tout en noir.
    // V0.22.4 : classées au PREMIER BESOIN (overlay « Arêtes », sélection FAO…) — le solide
    // exact reste dans la table (entry.brep). Planches 1 à 32 : ~30 s épargnées à l'import
    // quand les arêtes sont masquées (réglage par défaut).
    importEdgesProp(entry);
    try{const O=importStepOcc(shape);if(O){O.tree=importStepTree(u8,O.oc,O.nOcc);delete O.oc;g.userData.impOcc=O;}}catch(e){} // couleurs par pièce / occurrence, arborescence

    // SOLIDE EXACT CONSERVÉ : sans lui, la voie exacte n'avait RIEN à unir ni à
    // soustraire (le mesh n'est pas un solide) — « Uni » restait deux pièces et
    // « Soustraction » tombait dans le vide. Le BRep reste la PROPRIÉTÉ de la table :
    // occReplayBody en prend une COPIE, jamais l'original (libéré ici, à la purge).
    entry.brep=shape;
    return entry; // {mesh, edges, faoGeo, brep}
  }
}
/* ---- V1.7.50 : GROS STEP LU GARDÉ SUR LE POSTE (Fred, 11/12 : redémarrage avec Carter Droit, 17 s d'écran figé) ----
   À chaque démarrage le fichier STEP était relu et remaillé. Le solide (BRep binaire : nombres exacts, mailles
   comprises) et ses maillages sont rangés au premier calcul et relus ensuite : mêmes solide, faces et triangles.
   Clé = empreinte des octets du STEP + FORMES_VER. Seulement les lectures de plus de IMPORT_GEO_MS ; les
   IMPORT_GEO_MAX derniers (les autres effacés). Tout écart ou erreur : le STEP est relu. */
const IMPORT_GEO_MS=3000,IMPORT_GEO_MAX=2,IMPORT_GEO_OCTETS=400e6;
function importGeoVers(g){
  const at={};for(const n in g.attributes){if(n==='color')continue;const a=g.attributes[n];at[n]={a:a.array.slice(),n:a.itemSize};}
  const u=g.userData||{},ud={};if(u.occGroups)ud.occGroups=u.occGroups;if(u.impOcc)ud.impOcc=u.impOcc;
  return {at,ud};
}
function importGeoDe(o){
  const g=new THREE.BufferGeometry();
  for(const n in o.at)g.setAttribute(n,new THREE.BufferAttribute(o.at[n].a,o.at[n].n));
  Object.assign(g.userData,o.ud||{});
  return g;
}
function importGeoGarder(key,e,ms){
  // capture tout de suite (avant toute retouche de l'affichage), écriture en tâche de fond
  try{
    if(!(ms>=IMPORT_GEO_MS)||typeof indexedDB==='undefined'||!e.brep||!(occt.BinTools&&occt.BinTools.Write))return false;
    const v={v:1,bin:occBinWrite(e.brep),nf:occNbSous(e.brep),g:importGeoVers(e.mesh.geometry),f:e.faoGeo?importGeoVers(e.faoGeo):null};
    return importGeoRanger(key,v);
  }catch(err){return false;}
}
function importGeoRanger(key,v){
  try{
    if(typeof indexedDB==='undefined')return false;
    let n=v.bin.length;[v.g,v.f].forEach(x=>{if(x)for(const k in x.at)n+=x.at[k].a.byteLength;});
    if(n>IMPORT_GEO_OCTETS)return false;
    const k='impgeo:'+key+':'+FORMES_VER;
    (async()=>{
      await idbSet(k,v);
      const idx=(await idbGet('impgeo-index'))||{};idx[k]=Date.now();
      const L=Object.keys(idx).sort((a,b)=>idx[b]-idx[a]);
      for(const x of L.slice(IMPORT_GEO_MAX)){delete idx[x];await idbDel(x);}
      await idbSet('impgeo-index',idx);
    })().catch(()=>{});
    return true;
  }catch(err){return false;}
}
async function importGeoLire(key){
  try{return importGeoEntree(await idbGet('impgeo:'+key+':'+FORMES_VER));}catch(err){return null;}
}
function importGeoEntree(v){
  let sh=null;
  try{
    if(!v||v.v!==1||!v.bin||!v.g||!v.g.at||!v.g.at.position)return null;
    sh=occBinRead(v.bin);
    if(occNbSous(sh)!==v.nf){sh.delete();return null;}
    const mesh=new THREE.Mesh(importGeoDe(v.g),new THREE.MeshStandardMaterial({color:0x0a84ff}));
    mesh.raycast=importRaycast;
    const entry={mesh};
    if(v.f)entry.faoGeo=importGeoDe(v.f);
    importEdgesProp(entry);entry.brep=sh;
    if(Array.isArray(v.edges)&&v.edges.length){entry.edges=v.edges;entry._edgesARanger=true;} // V1.8.8 : classées par le worker
    if('cols' in v)entry.stepCol=v.cols; // V1.8.8 : couleurs lues par le worker (null = aucune)
    // V1.8.8 : arêtes et faces de référence d'assemblage relevées par le worker (comme importSkLoad)
    if(v.sk&&typeof asmSkMemo!=='undefined'){
      const m={};
      if(Array.isArray(v.sk.E)&&v.sk.E.length){const E=v.sk.E;if(v.sk.alias)E.alias=v.sk.alias;m.e={k:0,E};}
      if(Array.isArray(v.sk.L))m.f={n0:0,L:v.sk.L};
      if(m.e||m.f){asmSkMemo.set(sh,m);entry._skARanger=m;}
    }
    return entry;
  }catch(err){try{sh&&sh.delete();}catch(e){}return null;}
}
/* ---- V1.7.54 : GROS STEP LU PAR UN WORKER (Fred, Carter Droit : 17 s d'écran figé à la première lecture) ----
   Le fichier est lu et maillé par le worker des congés (21, son propre noyau) ; il rend ce que V1.7.50 range sur
   le poste (solide en BRep binaire, maillages), repris par le même chemin. Petit fichier, IGES, pas de worker,
   échec : lecture sur la page. */
const IMPORT_WK_OCTETS=100000; // V1.7.55 : 1,5 Mo → 0,1 Mo (un filetage STEP de 0,17 Mo figeait 2,9 s)
function importStepMesures(u8){
  // (exécuté dans le worker) les calculs d'importStepBuild → enregistrement d'importGeoEntree
  // V1.8.34 : STEP coloré lu UNE fois (forme + couleurs, importLireStepCouleurs) ; sinon lecture simple
  let L=null;try{L=importLireStepCouleurs(u8);}catch(e){L=null;}
  try{return importStepMesuresDe(u8,L?L.shape:importReadShape(u8),L);}
  finally{if(L)L.fin(false);}
}
function importStepMesuresDe(u8,shape,L){
  const geo=(lin,ang)=>{const T=occTriPos(shape,lin,ang,true);
    return {at:{position:{a:Float32Array.from(T.pos),n:3},normal:{a:Float32Array.from(occTriNormals(T)),n:3}},ud:{occGroups:T.groups}};};
  const f=geo(0.5,0.5);
  let g;
  if(f.at.position.a.length/9>OCC_DISPLAY_TRIS)g={at:{position:{a:f.at.position.a.slice(),n:3},normal:{a:f.at.normal.a.slice(),n:3}},ud:{occGroups:f.ud.occGroups}};
  else{const D=occDisplayDefl(shape);g=geo(D.lin,D.ang);}
  if(!g.at.position.a.length)throw new Error('tessellation vide');
  let O=null;try{O=importStepOcc(shape);}catch(e){O=null;}
  if(O)g.ud.impOcc=O;
  // V1.8.8 : couleurs du fichier et arêtes classées ici aussi (Fred : extrait de 691 pièces, 14,7 s d'écran
  // figé à l'import, dont 3,9 s de relecture XCAF des couleurs et 6,9 s de classement des arêtes)
  // En plus : un piège du worker (fonction absente) n'abandonne que ce calcul, pas la lecture
  const W=typeof self!=='undefined'&&self&&('__wkPiege' in self)?self:null,p0=W?W.__wkPiege:null;
  const essai=fn=>{let r=null;try{r=fn();}catch(e){r=null;}if(W&&W.__wkPiege!==p0){W.__wkPiege=p0;r=null;}return r;};
  const cols=essai(()=>O&&L?L.col(O.nOcc):null); // sans L : pas de couleur dans le fichier, ou lecture CAF en échec
  const edges=essai(()=>{const E=occSharpEdgesPlein(shape);return Array.isArray(E)&&E.length?E:null;}); // import neuf : jamais « seulement déplacé » (occRigidEdges)
  // arêtes et faces de référence pour l'assemblage (asmSkMemo, 46) : 4,2 s de plus sur la page sinon
  const sk=essai(()=>{const E=asmSkAretesDe(shape,undefined,0),L=asmSkFacesDe(shape,[],4000);
    return (E&&E.length)||L.length?{E:E||null,alias:(E&&E.alias)||null,L}:null;});
  const bin=occBinWrite(shape),nf=occNbSous(shape);
  try{shape.delete();}catch(e){}
  return {v:1,bin,nf,g,f,cols,edges,sk};
}
function importStepAPart(u8,key,petit){ // petit : même un petit fichier (relecture de fond, V1.7.55)
  // → promesse d'une entrée (comme importStepBuild) ou null : à lire sur la page
  let url=null;
  try{
    if(!u8||(u8.length<IMPORT_WK_OCTETS&&!petit)||importIsIges(u8)||apWkOff||!(occt.BinTools&&occt.BinTools.Read)||!delWkUsable()||!(url=apWkUrl()))return Promise.resolve(null);
  }catch(e){return Promise.resolve(null);}
  return new Promise(fin=>{
    let w=null,t=null;
    const bout=x=>{clearTimeout(t);try{w&&w.terminate();}catch(e){}w=null;fin(x);};
    try{
      w=new Worker(url);
      t=setTimeout(()=>bout(null),600000);
      w.onerror=ev=>{try{ev.preventDefault();}catch(e){}bout(null);};
      w.onmessage=ev=>{
        const m=ev.data||{};
        if(m.t==='pret'){const c=u8.slice();try{w.postMessage({t:'step',n:1,u8:c},[c.buffer]);}catch(e){bout(null);}return;}
        if(m.t!=='step'){if(m.t==='ko'||m.t==='non'){try{console.warn('[STEP] lecture reprise sur la page : '+m.err);}catch(e){}bout(null);}return;}
        let e=null;
        try{
          const O=m.v.g.ud.impOcc;
          if(O)try{O.tree=importStepTree(u8,O.oc,O.nOcc);delete O.oc;}catch(err){delete m.v.g.ud.impOcc;} // comme importStepBuild
          e=importGeoEntree(m.v);
          if(e&&key){const cop=x=>{const at={};for(const k in x.at)at[k]={a:x.at[k].a.slice(),n:x.at[k].n};return {at,ud:x.ud};};importGeoRanger(key,Object.assign({},m.v,{g:cop(m.v.g),f:cop(m.v.f),edges:null,sk:null}));} // arêtes et références : rangées à part (importEdgesSave, importSkRanger)
        }catch(err){e=null;}
        bout(e);
      };
      const msg=apWkBoot();
      try{w.postMessage(msg);}catch(e){msg.mod=null;w.postMessage(msg);}
    }catch(e){bout(null);}
  });
}
function importEdgesProp(entry){
  // arêtes classées au premier besoin (voir importStepBuild), puis gardées sur le poste
  let edges;
  Object.defineProperty(entry,'edges',{enumerable:true,configurable:true,
    get(){
      if(edges===undefined){edges=null;try{const E=entry.brep&&occSharpEdges(entry.brep);if(E&&E.length){edges=E;importEdgesSave(entry);}}catch(e){}}
      return edges||undefined;
    },
    set(v){edges=v;}});
  // V1.8.11 : déjà classées ? (sans déclencher le classement)
  Object.defineProperty(entry,'_edgesLues',{enumerable:false,configurable:true,get(){return Array.isArray(edges);}});
}
/* ---- V1.3.44 : MÊME STEP DANS PLUSIEURS COMPOSANTS (Fred, 03/12 : « très long à ouvrir après
   sauvegarde et fermeture ») — à l'ouverture, chaque import relisait son fichier (nha5289602_asm :
   14 s par lecture, 4 lectures pour 3 composants faits du même STEP). Les octets sont les mêmes
   (même empreinte src.key) : lu une fois, les suivants en reçoivent une copie (solide copié 0,5 s,
   maillages dupliqués). Chaque fonction garde SA table (solide et maillage à elle, libérés à part). ---- */
function importEntryDup(e0){
  if(!e0||!e0.brep||!e0.mesh||!e0.mesh.geometry)return null;
  const brep=occShapeCopy(e0.brep);if(!brep)return null;
  const geo=s=>{
    const g=new THREE.BufferGeometry();
    for(const k in s.attributes)if(k!=='color')g.setAttribute(k,s.attributes[k].clone());
    const U=s.userData||{};
    if(U.impPos0&&g.attributes.position)g.attributes.position.array.set(U.impPos0); // pièces masquées de l'autre : rendues
    g.userData=Object.assign({},U);['impPos0','impHidKey','impGlKey','impGrid','impColKey'].forEach(k=>{delete g.userData[k];});
    return g;
  };
  const mesh=new THREE.Mesh(geo(e0.mesh.geometry),new THREE.MeshStandardMaterial({color:0x0a84ff}));
  mesh.raycast=importRaycast;
  const entry={mesh};
  if(e0.faoGeo)entry.faoGeo=geo(e0.faoGeo);
  importEdgesProp(entry);
  entry.brep=brep;
  return entry;
}
/* ---- V1.3.43 : arêtes classées d'un import GARDÉES sur le poste (Fred, 03/12 : STEP ouvert dans
   l'assemblage « bloqué longtemps ») — classer vives / tangentes les 56 000 arêtes de nha5289602_asm
   prend 11 s, refaites à chaque ouverture du fichier (première image d'assemblage, overlay
   « Arêtes »). Même source (empreinte des octets) + même version des formes = mêmes arêtes : rangées
   dans l'IndexedDB au premier calcul, relues à la restauration suivante avant tout besoin. ---- */
function importSkRanger(entry){
  // V1.8.8 : références d'assemblage relevées par le worker → rangées sur le poste comme celles de la page
  const m=entry&&entry._skARanger;if(!m)return;delete entry._skARanger;
  try{if(typeof asmSkMemoSave!=='function'||!entry.brep)return;
    if(m.e)asmSkMemoSave(entry.brep,'e',{k:0,E:m.e.E,alias:m.e.E.alias||null});
    if(m.f)asmSkMemoSave(entry.brep,'f',m.f);}catch(e){}
}
function importEdgesKey(entry){return entry&&entry.srcKey?'impedges:'+entry.srcKey+':'+FORMES_VER:null;}
function importEdgesSave(entry){
  const k=importEdgesKey(entry);if(!k||typeof idbSet!=='function')return;
  const E=entry.edges;if(!Array.isArray(E)||!E.length)return;
  try{Promise.resolve(idbSet(k,{v:1,n:E.length,E})).catch(()=>{});}catch(e){}
}
async function importEdgesLoad(entry){
  // → true si les arêtes ont été reprises du poste
  const k=importEdgesKey(entry);if(!k||typeof idbGet!=='function')return false;
  try{
    const v=await idbGet(k);
    if(!v||v.v!==1||!Array.isArray(v.E)||v.E.length!==v.n||!v.n)return false;
    if(!v.E.every((e,i)=>i>3||(e&&Array.isArray(e.pts)&&e.pts.length>1)))return false;
    // V1.8.15 : faces voisines hors du solide (arêtes rangées par la V1.8.13 après une suppression définitive) → reclassées
    {const O=entry.mesh&&entry.mesh.geometry&&entry.mesh.geometry.userData&&entry.mesh.geometry.userData.impOcc;
      if(O&&O.faceOcc){const n=O.faceOcc.length;if(v.E.some(e=>e&&Array.isArray(e.fs)&&e.fs.some(i=>!(i>=0&&i<n))))return false;}}
    entry.edges=v.E; // le calcul ne se fera pas
    return true;
  }catch(e){return false;}
}
async function importSkLoad(entry){
  // arêtes et faces exactes (références pour les autres pièces d'un assemblage, 46) déjà relevées sur ce poste
  if(!entry||!entry.srcKey||!entry.brep||typeof asmSkMemo==='undefined'||typeof idbGet!=='function')return false;
  try{ // V1.3.44 : centre de gravité (Déplacer, 20-72) aussi
    const vc=await idbGet('impcom:'+entry.srcKey+':'+FORMES_VER);
    if(vc&&vc.v===1&&Array.isArray(vc.c)&&vc.c.length===3&&typeof occRigidCom!=='undefined')occRigidCom.set(entry.brep,vc.c);
  }catch(e){}
  try{
    const ve=await idbGet('impske:'+entry.srcKey+':'+FORMES_VER),vf=await idbGet('impskf:'+entry.srcKey+':'+FORMES_VER);
    const de=ve&&ve.v===1&&ve.d,df=vf&&vf.v===1&&vf.d,m={};
    if(de&&de.k===0&&Array.isArray(de.E)&&de.E.length){const E=de.E;if(de.alias)E.alias=de.alias;m.e={k:0,E};}
    if(df&&df.n0===0&&Array.isArray(df.L))m.f={n0:0,L:df.L};
    if(!m.e&&!m.f)return false;
    asmSkMemo.set(entry.brep,m);return true;
  }catch(e){return false;}
}
/* ---- STEP à corps multiples : une couleur par PIÈCE ou par OCCURRENCE ----
   Chaque solide du STEP est une occurrence ; deux occurrences de la même pièce
   partagent leur géométrie (même TShape, placement différent : IsPartner).
   Le maillage d'affichage porte alors une couleur par sommet, choisie dans la
   palette auto ; f.colMode : 'piece' | 'occ' | absent (= couleur du corps).
   Seul l'affichage change : FAO (faoGeo) et solide exact (brep) intacts. */
function importStepOcc(shape,un){ // un (V1.8.17) : rendu aussi pour un seul solide
  // {faceOcc, occPart, nOcc, nPart} : ordinal de face (même ordre que occTriPos) →
  // occurrence → pièce. Occurrence = un solide, ou une coque / face LIBRE (hors solide :
  // MERLIN-37-000 en a 4 pour 25 solides — l'ancien test « tout est dans un solide »
  // renonçait alors et l'import restait d'une seule couleur). null si moins de 2.
  // Parcours récursif par TopoDS_Iterator : même ordre en profondeur que
  // l'explorateur de faces d'occTriPos, donc mêmes ordinaux.
  // V0.22.5 : + oc = arbre des composés du noyau ({k:[…]} composé, {o:i} occurrence),
  // calé ensuite sur l'arbre d'assemblage du texte STEP (importStepTree).
  const E=occt.TopAbs_ShapeEnum;
  const owners=[],faceOcc=[];let oc=null;
  const typ=s=>{const t=s.ShapeType();return t===E.TopAbs_SOLID?'so':t===E.TopAbs_SHELL?'sh':t===E.TopAbs_FACE?'f':t===E.TopAbs_COMPOUND||t===E.TopAbs_COMPSOLID?'c':'';};
  const visit=(s,own,par)=>{
    const t=typ(s);
    if(t==='so'||((t==='sh'||t==='f')&&own<0)){
      own=owners.length;
      // poignée neuve (Value() est une référence interne de l'itérateur)
      owners.push(t==='so'?occt.TopoDS.Solid_1(s):t==='sh'?occt.TopoDS.Shell_1(s):occt.TopoDS.Face_1(s));
      if(par)par.k.push({o:own});
      par=null;
    }else if(t==='c'&&own<0){const n={k:[]};if(par)par.k.push(n);else if(!oc)oc=n;par=n;}
    if(t==='f'){faceOcc.push(own);return;}
    if(!t)return;
    const it=new occt.TopoDS_Iterator_2(s,true,true);
    try{while(it.More()){visit(it.Value(),own,par);it.Next();}}finally{try{it.delete();}catch(e){}}
  };
  try{
    visit(shape,-1,null);
    if(owners.length<(un?1:2))return null;
    const occPart=new Int32Array(owners.length),rep=[];
    owners.forEach((s,i)=>{
      let p=rep.findIndex(j=>{try{return s.IsPartner(owners[j]);}catch(e){return false;}});
      if(p<0){p=rep.length;rep.push(i);}
      occPart[i]=p;
    });
    return {faceOcc:Int32Array.from(faceOcc),occPart,nOcc:owners.length,nPart:rep.length,oc};
  }finally{owners.forEach(s=>{try{s.delete();}catch(e){}});}
}
/* ---- V0.22.5 : arborescence d'un STEP multi-corps ----
   Les noms ne sont pas lisibles par le noyau (chaînes XCAF non liées dans opencascade.js) :
   on lit l'arbre d'assemblage dans le TEXTE du fichier — PRODUCT ← PRODUCT_DEFINITION_FORMATION
   ← PRODUCT_DEFINITION, et NEXT_ASSEMBLY_USAGE_OCCURRENCE (instance nommée parent → enfant).
   Le noyau range une définition en composé : ses instances dans l'ordre des NAUO du fichier,
   puis ses propres solides (vérifié sur « planches 1 à 32 » : vis, vis, puis la plaquette).
   On cale les deux arbres nœud par nœud ; au moindre écart de structure, noms génériques.
   Nœud : {n:nom, k:[enfants], o:[occurrences du sous-arbre]}. */
function importStepStr(s){
  // Chaîne STEP (Part 21) → texte : '' → ', \X\hh (Latin-1), \S\c (moitié haute), \X2\…\X0\ (UTF-16).
  if(!s||s[0]!=="'")return '';
  s=s.slice(1,-1).replace(/''/g,"'");
  s=s.replace(/\\X2\\([0-9A-Fa-f]+)\\X0\\/g,(_,h)=>{let o='';for(let i=0;i+3<h.length;i+=4)o+=String.fromCharCode(parseInt(h.substr(i,4),16));return o;});
  s=s.replace(/\\X\\([0-9A-Fa-f]{2})/g,(_,h)=>String.fromCharCode(parseInt(h,16)));
  s=s.replace(/\\S\\(.)/g,(_,c)=>String.fromCharCode(c.charCodeAt(0)+128));
  s=s.replace(/\\\\/g,'\\');
  if(/[Â-ô][\u0080-¿]/.test(s)){try{s=decodeURIComponent(escape(s));}catch(e){}} // UTF-8 brut écrit tel quel
  return s.trim();
}
function importStepTree(u8,oc,nOcc,cles){
  // cles (V1.8.10, facultatif) : rempli de la place de chaque occurrence dans le fichier — « r0/#12/#40 » (NAUO),
  // « …/p0 » pour un solide propre d’une définition ; cles.echec si l’arbre n’a pas pu être calé
  if(!oc||!u8)return null;
  let txt='';
  try{txt=new TextDecoder('latin1').decode(u8);}
  catch(e){const C=0x8000,A=[];for(let i=0;i<u8.length;i+=C)A.push(String.fromCharCode.apply(null,u8.subarray(i,i+C)));txt=A.join('');} // harnais Node
  const WANT={PRODUCT:1,PRODUCT_DEFINITION_FORMATION:1,PRODUCT_DEFINITION_FORMATION_WITH_SPECIFIED_SOURCE:1,PRODUCT_DEFINITION:1,NEXT_ASSEMBLY_USAGE_OCCURRENCE:1};
  const args=i=>{ // arguments de premier niveau à partir de i (juste après « ( »)
    const out=[];let d=0,cur='',inS=false;
    for(;i<txt.length;i++){const c=txt[i];
      if(c==='\r'||c==='\n')continue; // fins de ligne ignorées partout (Part 21)
      if(inS){cur+=c;if(c==="'"){if(txt[i+1]==="'"){cur+="'";i++;}else inS=false;}continue;}
      if(c==="'"){inS=true;cur+=c;continue;}
      if(c==='('){d++;cur+=c;continue;}
      if(c===')'){if(!d){out.push(cur.trim());return out;}d--;cur+=c;continue;}
      if(c===','&&!d){out.push(cur.trim());cur='';continue;}
      cur+=c;}
    return out;
  };
  const ent=new Map(),re=/#(\d+)\s*=\s*([A-Z_0-9]+)\s*\(/g;let m;
  while((m=re.exec(txt)))if(WANT[m[2]])ent.set(+m[1],{t:m[2],a:args(re.lastIndex)});
  const ref=s=>+String(s||'').replace('#','');
  const pdName=pd=>{const P=ent.get(pd),F=P&&ent.get(ref(P.a[2])),R=F&&ent.get(ref(F.a[2]));return R?importStepStr(R.a[1])||importStepStr(R.a[0]):'';};
  const kids=new Map(),isKid=new Set();
  [...ent.keys()].sort((a,b)=>a-b).forEach(n=>{const e=ent.get(n);if(e.t!=='NEXT_ASSEMBLY_USAGE_OCCURRENCE')return;
    const p=ref(e.a[3]),c=ref(e.a[4]);if(!kids.has(p))kids.set(p,[]);
    kids.get(p).push({name:importStepStr(e.a[1])||importStepStr(e.a[0])||pdName(c),pd:c,na:n});isKid.add(c);});
  const roots=[...ent.keys()].filter(n=>ent.get(n).t==='PRODUCT_DEFINITION'&&!isKid.has(n)).sort((a,b)=>a-b);
  let nSub=0;
  const gen=(c,name,cle)=>{ // sans définition : noms génériques
    cle=cle||'';
    if(c.o!==undefined){if(cles)cles[c.o]=cle;return {n:name||('Solide '+(c.o+1)),k:[],o:[c.o]};}
    const nd={n:name||('Sous-ensemble '+(++nSub)),k:[],o:[]};
    c.k.forEach((x,i)=>{const ch=gen(x,null,cle+'/'+i);nd.k.push(ch);nd.o.push(...ch.o);});
    return nd;
  };
  const build=(c,name,pd,cle)=>{
    const nau=kids.get(pd)||[];
    if(c.o!==undefined){if(nau.length)throw 0;if(cles)cles[c.o]=cle;return {n:name,k:[],o:[c.o]};}
    if(c.k.length<nau.length)throw 0;
    const nd={n:name,k:[],o:[]},own=c.k.length-nau.length,pn=pdName(pd)||name;
    c.k.forEach((x,i)=>{
      const ch=i<nau.length?build(x,nau[i].name,nau[i].pd,cle+'/#'+nau[i].na):gen(x,own>1?pn+' ('+(i-nau.length+1)+')':pn,cle+'/p'+(i-nau.length));
      nd.k.push(ch);nd.o.push(...ch.o);
    });
    return nd;
  };
  let T=null;
  try{
    if(roots.length===1)T=build(oc,pdName(roots[0]),roots[0],'r0');
    else if(roots.length>1&&oc.k.length===roots.length){
      T={n:'',k:[],o:[]};oc.k.forEach((x,i)=>{const ch=build(x,pdName(roots[i]),roots[i],'r'+i);T.k.push(ch);T.o.push(...ch.o);});
    }
  }catch(e){T=null;}
  if(!T){nSub=0;if(cles)cles.echec=true;T=gen(oc,'');}
  if(T.o.length!==nOcc)return null; // garde-fou : chaque occurrence exactement une fois
  return T;
}
function importRaycast(raycaster,intersects){
  // V0.23.0 : lancer de rayon d'un gros import — boîte de chaque face BRep (occGroups) testée
  // d'abord, triangles seulement dans les faces traversées (drawRange : même code three.js,
  // mêmes résultats, faceIndex global). Moule 73-40 : 2,1 M triangles, 73 000 faces.
  const g=this.geometry,G=g&&g.userData&&g.userData.occGroups,M=THREE.Mesh.prototype.raycast;
  if(!G||G.length<64||g.index||!g.attributes.position)return M.call(this,raycaster,intersects);
  let B=g.userData.grpBox;
  if(!B){
    const P=g.attributes.position.array;B=new Float32Array(G.length*6);
    G.forEach((gr,i)=>{
      let a=Infinity,b=Infinity,c=Infinity,d=-Infinity,e=-Infinity,f=-Infinity;
      for(let k=gr.start*9,z=(gr.start+gr.count)*9;k<z;k+=3){const x=P[k],y=P[k+1],w=P[k+2];
        if(x<a)a=x;if(x>d)d=x;if(y<b)b=y;if(y>e)e=y;if(w<c)c=w;if(w>f)f=w;}
      B.set([a,b,c,d,e,f],i*6);
    });
    g.userData.grpBox=B; // positions d'origine ; masquer ne fait que rétrécir les faces : boîtes toujours englobantes
  }
  if(g.boundingSphere===null)g.computeBoundingSphere();
  const S=new THREE.Sphere().copy(g.boundingSphere).applyMatrix4(this.matrixWorld);
  if(!raycaster.ray.intersectsSphere(S))return;
  const ray=raycaster.ray.clone().applyMatrix4(new THREE.Matrix4().copy(this.matrixWorld).invert());
  const box=new THREE.Box3(),s0=g.drawRange.start,c0=g.drawRange.count;
  try{
    for(let i=0;i<G.length;i++){
      const o=i*6;box.min.set(B[o],B[o+1],B[o+2]);box.max.set(B[o+3],B[o+4],B[o+5]);
      if(!ray.intersectsBox(box))continue;
      g.drawRange.start=G[i].start*3;g.drawRange.count=G[i].count*3;
      M.call(this,raycaster,intersects);
    }
  }finally{g.drawRange.start=s0;g.drawRange.count=c0;}
}
let impTreeOpen=new Set(); // nœuds dépliés (« idFonction » ou « idFonction/chemin ») : état de vue
function importTreeOf(f){
  // V1.3.40 : aussi pour l'import d'un AUTRE composant de l'assemblage (maillage gardé dans la table)
  const m=f&&(f._mesh||((importGeom.get(f.id)||{}).mesh)),g=m&&m.geometry,O=g&&g.userData&&g.userData.impOcc;
  return O&&O.tree&&O.tree.k&&O.tree.k.length?O.tree:null;
}
/* ---- V1.3.40 : modifier un STEP inséré dans un assemblage SANS entrer dans sa pièce ----
   Fred, 03/12 : « un gros STEP avec des sous-ensembles […] pouvoir cacher / montrer les sous-composants
   ou pièces et changer leur couleur » ; « supprimer des composants inutiles » ; « l'insertion en tant
   qu'ensemble existe déjà, je veux juste pouvoir l'éditer et la modifier ». La fonction import peut
   donc vivre dans le document d'un autre composant que la pièce active : on la retrouve là
   (importFeatFind), on la modifie avec l'annulation de l'assemblage, et l'image du composant est
   refaite. Supprimer = f.delOcc : pièces retirées de la vue, de l'arborescence, de l'image
   d'assemblage et des exports STEP ; « Rétablir » les rend (Ctrl+Z aussi). Le solide exact et la
   FAO du STEP restent entiers. */
function importFeatFind(fid){
  // {f, d, c} : la fonction import, son document, et son composant s'il n'est pas la pièce active
  let f=(doc.features||[]).find(x=>x&&x.id===fid);if(f)return {f,d:doc,c:null};
  try{if(typeof asm!=='undefined'&&asm)for(const c of asm.comps){
    if(!c||!c.doc||c.doc===doc)continue;
    f=(c.doc.features||[]).find(x=>x&&x.id===fid);if(f)return {f,d:c.doc,c};
  }}catch(e){}
  return null;
}
function importFeatEdit(fid,label,fn,vue,docs){
  // Modifie la fonction import fid (fn(f)), là où elle est, avec la bonne annulation
  // V1.35.1 — docs : composants dont fn modifie AUSSI le document (noms de faces traduits, 90-34) : une seule étape,
  // celle de l'assemblage (46, documents nommés), que Ctrl+Z en mode pièce prend quand elle est la plus récente.
  const R=importFeatFind(fid);if(!R)return false;
  const A=docs&&docs.length&&typeof asm!=='undefined'&&asm?docs:null;
  if(A)try{docCheckpoint();}catch(e){} // une modification en attente reste SA propre étape, avant celle-ci
  if(!R.c){
    const moi=A?asmActiveComp():null; // le composant dont `doc` est le document
    if(moi)asmPush(label,[moi.id].concat(A));else docPushUndo(label);
    fn(R.f);
    // vue (V1.6.14) : retouche d'affichage seul d'un STEP seulement déplacé — sur place, sans rejeu
    if(vue&&((typeof occRigidRefresh==='function'&&occRigidRefresh(R.f))||importGrosRefresh(R.f))){builtHash=null;importVueDirty();try{asmOwnRefresh();}catch(e){}}
    else{markDirty();builtVersion=-1;builtHash=null;rebuild();}
    if(moi)try{docBaseSync();docUndoUI();}catch(e){} // étape déjà prise : le filet (45) n'en ajoute pas une seconde
  }else{
    asmPush(label,A?[R.c.id].concat(A):[R.c.id]);fn(R.f);
    if(A)try{docBaseSync();}catch(e){} // le document actif peut être de ceux-là
    // V1.8.32 : couleur, matériau, transparence → l'image est repeinte, sans rejeu (47-assemblage-repeindre)
    if(vue&&typeof asmSnapRepeindre==='function'&&asmSnapRepeindre(R.c,fid)){try{asmNotify();}catch(e){}try{renderTree();renderProps();}catch(e){}return true;}
    R.c._stale=true; // image du composant à refaire (47) — arêtes et faces exactes reprises (affichage seul)
    // V1.8.32 : STEP encore relu en fond (pièce servie par son image à l'ouverture) : le rejeu se ferait sans lui et
    // l'image ne bougeait pas (1er clic après l'ouverture « sans effet ») — refaite dès qu'il est lu (importRestorePending)
    if(R.c._impDiff&&!R.f._mesh&&!importGeom.has(R.f.id)){R.c._apresLecture=true;
      try{faceEl.textContent='« '+R.f.name+' » est encore lu en fond : la retouche s’affichera dès qu’il est prêt.';}catch(e){}
      try{asmNotify();renderTree();renderProps();}catch(e){}return true;}
    asmCaptureKeep={c:R.c};
    try{asmBuildSnapshots();}catch(e){}finally{asmCaptureKeep=null;}
    try{asmNotify();}catch(e){}
  }
  try{renderTree();renderProps();}catch(e){}
  return true;
}
function importVueDirty(){
  // V1.35.1 : œil, couleur, matière ou transparence d'une pièce retouchés SUR PLACE, sans rejeu. Le document change
  // (●, annulation, enregistrement) mais pas la pièce : les fonctions import sont hors de l'empreinte. markDirty seul
  // laissait buildKeyUpToDate() faux jusqu'au prochain vrai rejeu : l'enregistrement partait sans l'image de la pièce
  // (20-75, pcVersFichier) et « la pièce qui propose » se taisait (93). Même remède que les cotes 3D : c3Dirty (92)
  // garde la pièce « à jour » si elle l'était et si son empreinte n'a pas bougé.
  if(typeof c3Dirty==='function')c3Dirty();else markDirty();
}
function importDelOf(f){return new Set(f&&Array.isArray(f.delOcc)?f.delOcc:[]);}
function importDelSet(fid,occ,del){
  // del : supprimer ces pièces ; sinon les rétablir (occ null : toutes)
  const R=importFeatFind(fid);if(!R)return false;
  return importFeatEdit(fid,(del?'suppression':'retour')+' de pièces de « '+R.f.name+' »',f=>{
    const D=importDelOf(f);
    if(del)(occ||[]).forEach(o=>D.add(o));else if(occ==null)D.clear();else occ.forEach(o=>D.delete(o));
    if(D.size)f.delOcc=[...D].sort((a,b)=>a-b);else delete f.delOcc;
    if(Array.isArray(f.hidOcc)){f.hidOcc=f.hidOcc.filter(o=>!D.has(o));if(!f.hidOcc.length)delete f.hidOcc;}
  });
}
function importHideSet(f,occ,hide){
  // 👁 d'un nœud : masque / affiche toutes ses occurrences (vue seule, annulable, enregistré).
  const lab=(hide?'masquer':'afficher')+' des pièces de « '+f.name+' »';
  const upd=g=>{const H=new Set(g.hidOcc||[]);occ.forEach(o=>{if(hide)H.add(o);else H.delete(o);});
    if(H.size)g.hidOcc=[...H].sort((a,b)=>a-b);else delete g.hidOcc;};
  const R=importFeatFind(f.id);
  if(R&&R.c){importFeatEdit(f.id,lab,upd);return;} // STEP d'un autre composant (V1.3.40)
  docPushUndo(lab);upd(f);
  // V1.6.14 : STEP qui n'est pas affiché par son propre maillage (seulement déplacé : le corps affiché
  // est une copie déplacée, 20-72) — la vue ne suit qu'au rejeu (Fred, 07/12 : « rien ne se cache »)
  if(!(typeof bodies!=='undefined'&&bodies||[]).some(b=>b&&b.kind==='import'&&b.ref===f.id&&b.mesh===f._mesh)){
    if((typeof occRigidRefresh==='function'&&occRigidRefresh(f))||importGrosRefresh(f)){ // V1.6.21 : + gros STEP suivi de fonctions
      try{buildEdgeOverlay();}catch(e){}
      try{asmOwnRefresh();}catch(e){}
      builtHash=null; // vue retouchée sans rejeu : le prochain rejeu (Ctrl+Z…) ne doit pas se croire à jour
      importVueDirty();renderTree();return;}
    markDirty();builtVersion=-1;builtHash=null;rebuild();renderTree();return;}
  try{importHideApply(f);importGlassKids(f,f._mesh&&f._mesh.material);}catch(e){} // V1.6.13 : + pièces en transparence
  try{if(bodyVisSig()!==edgeOverlayVisSig)buildEdgeOverlay();}catch(e){} // V0.23.8 : leurs arêtes suivent
  importVueDirty();renderTree();
}
function importTreeRows(L,f,T,lvl,opt){
  // Lignes de l'arborescence d'un STEP sous sa fonction (42, featNode) — ou, opt.asm (V1.3.40),
  // sous l'occurrence de son composant dans l'arbre de l'assemblage (treeCompContent).
  const H=new Set(f.hidOcc||[]),D=importDelOf(f),q=typeof treeQuery!=='undefined'&&!!treeQuery;
  const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
  const rows=(n,path,lv)=>n.k.forEach((c,i)=>{
    const vo=D.size?c.o.filter(o=>!D.has(o)):c.o;
    if(!vo.length)return; // supprimé
    const kids=c.k.filter(x=>x.o.some(o=>!D.has(o)));
    const key=f.id+'/'+path+i,open=!!kids.length&&(impTreeOpen.has(key)||q);
    const nh=vo.reduce((s,o)=>s+(H.has(o)?1:0),0),all=nh===vo.length,some=nh>0&&!all;
    L.push({lvl:lv,cls:'tnode'+(all?' hidden':''),
      title:(kids.length?'Sous-ensemble · '+vo.length+' pièce(s)':'Pièce')+' du STEP « '+f.name+' » · 👁 = afficher / masquer · clic droit = couleur, supprimer, exporter',
      html:'<span class="tri">'+(kids.length?(open?'▼':'▶'):'')+'</span><span>'+(kids.length?'📦':'🧊')+'</span><span class="nm">'+esc(c.n)+
        (kids.length?' <span style="color:var(--muted)">· '+vo.length+(nh?' · '+nh+' masquée(s)':'')+'</span>':'')+'</span>'+
        '<span class="eye" title="Afficher / masquer"'+(some?' style="opacity:.45"':'')+'>'+(all?EYE_OFF:'👁')+'</span>',
      on:{
        tri:()=>{if(!kids.length)return;if(impTreeOpen.has(key))impTreeOpen.delete(key);else impTreeOpen.add(key);renderTree();},
        eye:()=>importHideSet(f,vo,!all),
        ctx:e=>importPieceMenu(e.clientX,e.clientY,f.id,vo,c.n,opt&&opt.path),
        click:()=>{if(kids.length){if(impTreeOpen.has(key))impTreeOpen.delete(key);else impTreeOpen.add(key);}
          if(opt&&opt.asm){renderTree();return;}
          treeSel=[f.id];sel={kind:'feature',id:f.id};renderTree();renderProps();}}});
    if(open)rows(c,path+i+'/',lv+1);
  });
  rows(T,'',lvl);
  if(D.size)L.push({lvl,cls:'tnode',style:{opacity:'0.6'},
    title:'Pièces supprimées de ce STEP · clic = les rétablir toutes (Ctrl+Z aussi)',
    html:'<span class="tri"></span><span>♻</span><span class="nm">'+D.size+' pièce(s) supprimée(s) · rétablir</span>',
    on:{click:()=>importDelSet(f.id,null,false)}});
  // V1.8.10 : les retirer pour de bon du fichier STEP rangé (90-34)
  if(D.size&&f.src&&f.src.fmt==='step')L.push({lvl,cls:'tnode',style:{opacity:'0.6'},
    title:'Retirer ces pièces du fichier STEP rangé dans la pièce : plus léger, plus rapide (Ctrl+Z possible tant que la pièce est ouverte)',
    html:'<span class="tri"></span><span>✂</span><span class="nm">les supprimer définitivement</span>',
    on:{click:()=>importSupprimerDefinitif(f.id,null)}});
}
function importHideApply(f,gb){
  // Pièces masquées d'un import (f.hidOcc : n° d'occurrence) : leurs triangles sont aplatis
  // en un point dans le maillage d'AFFICHAGE (ni dessinés ni cliquables ; numéros de
  // triangle et de face intacts). La FAO (faoGeo) et le solide exact (brep) n'y voient rien.
  // gb (V1.6.21) : maillage d'un gros corps bâti sur ce STEP (importGrosVue) au lieu de celui de l'import
  const g=gb||(f&&f._mesh&&f._mesh.geometry),O=g&&g.userData&&g.userData.impOcc;
  if(!g||!O||!g.attributes||!g.attributes.position)return;
  const H=[...new Set([].concat(Array.isArray(f.hidOcc)?f.hidOcc:[],Array.isArray(f.delOcc)?f.delOcc:[]))].filter(i=>i>=0&&i<O.nOcc); // V1.3.40 : + supprimées
  const key=H.slice().sort((a,b)=>a-b).join(',');
  // V1.6.13 : pièces en TRANSPARENCE (f.occGl) — redessinées à part, en verre, par importGlassKids.
  // V1.6.15 (Fred, 07/12 : « je veux sélectionner une face […] et impossible ») : elles ne sont plus
  // aplaties (une pièce aplatie ne se clique pas) ; leurs sommets sont marqués (attribut impGl) et la
  // matière opaque ne les dessine pas (impGlDiscard) : faces, arêtes et mesures restent cliquables.
  const G=importOccGlOf(f,O)||{},GL=Object.keys(G).map(Number).filter(o=>H.indexOf(o)<0).sort((a,b)=>a-b);
  const gkey=GL.map(o=>o+':'+G[o]).join(',');
  if((g.userData.impHidKey||'')===key&&(g.userData.impGlKey||'')===gkey)return;
  const pa=g.attributes.position,P=pa.array;
  if(!g.userData.impPos0)g.userData.impPos0=P.slice();
  P.set(g.userData.impPos0);
  importFlatten(P,g,O,H);
  importGlMark(g,O,GL);
  pa.needsUpdate=true;g.userData.impHidKey=key;g.userData.impGlKey=gkey;delete g.userData.impGrid;
}
function importFlatten(P,g,O,L){
  // Aplatis en un point les triangles des occurrences L dans le tableau de positions P
  if(!L||!L.length)return;
  const hid=new Uint8Array(O.nOcc);L.forEach(i=>{hid[i]=1;});
  (g.userData.occGroups||[]).forEach(gr=>{
    const o=O.faceOcc[gr.f];if(o===undefined||!hid[o])return;
    for(let t=gr.start,z=gr.start+gr.count;t<z;t++){const b=t*9;P[b+3]=P[b+6]=P[b];P[b+4]=P[b+7]=P[b+1];P[b+5]=P[b+8]=P[b+2];}
  });
}
function importGlMark(g,O,GL){
  // Attribut impGl : 1 sur les sommets des pièces en transparence GL (non dessinés par la matière opaque)
  if(typeof g.getAttribute!=='function'||typeof g.setAttribute!=='function')return;
  if(!GL||!GL.length){if(g.getAttribute('impGl'))g.deleteAttribute('impGl');return;}
  const n=(g.attributes.position.array.length/3)|0,A=new Float32Array(n),on=new Uint8Array(O.nOcc);GL.forEach(i=>{on[i]=1;});
  (g.userData.occGroups||[]).forEach(gr=>{
    const o=O.faceOcc[gr.f];if(o===undefined||!on[o])return;
    A.fill(1,gr.start*3,Math.min(n,(gr.start+gr.count)*3));
  });
  g.setAttribute('impGl',new THREE.Float32BufferAttribute(A,1));
}
function impGlDiscard(mat){
  // La matière ne dessine pas les sommets marqués impGl (sans l'attribut : 0, rien ne change)
  if(!mat||typeof mat!=='object')return;
  mat.userData=mat.userData||{};if(mat.userData.impGlD)return;mat.userData.impGlD=true;
  const ob=mat.onBeforeCompile,ck=mat.customProgramCacheKey;
  mat.onBeforeCompile=function(sh,r){
    if(typeof ob==='function')ob.call(this,sh,r);
    sh.vertexShader='attribute float impGl;\nvarying float vImpGl;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvImpGl=impGl;');
    sh.fragmentShader='varying float vImpGl;\n'+sh.fragmentShader.replace('#include <clipping_planes_fragment>','if(vImpGl>0.5)discard;\n#include <clipping_planes_fragment>');
  };
  mat.customProgramCacheKey=function(){return (typeof ck==='function'?ck.call(this):'')+'|impGl';};
  mat.needsUpdate=true;
}
function importGlassGeos(g,GR,O,G,skip,P){
  // Triangles des pièces en transparence, regroupés par valeur de verre : [{gl, geo, L}] (L : leurs
  // groupes de faces). P : positions d'origine ; normales et couleurs : celles du maillage g.
  if(!G||!GR||g.index||!P)return [];
  const N=g.getAttribute('normal'),C=g.getAttribute('color'),nt=(P.length/9)|0;
  const by=new Map();
  GR.forEach(gr=>{const o=O.faceOcc[gr.f];const v=G[o];if(v==null||(skip&&skip.has(o)))return;if(!by.has(v))by.set(v,[]);by.get(v).push(gr);});
  const out=[];
  by.forEach((L,v)=>{
    let n=0;L.forEach(gr=>{n+=Math.max(0,Math.min(gr.count,nt-gr.start));});
    if(!n)return;
    const pos=new Float32Array(n*9),nor=N&&N.itemSize===3?new Float32Array(n*9):null,col=C&&C.itemSize===3?new Float32Array(n*9):null;let k=0;
    L.forEach(gr=>{
      const t1=Math.min(nt,gr.start+gr.count);if(t1<=gr.start)return;
      const a=gr.start*9,z=t1*9;
      pos.set(P.subarray(a,z),k);if(nor)nor.set(N.array.subarray(a,z),k);if(col)col.set(C.array.subarray(a,z),k);k+=z-a;
    });
    const ng=new THREE.BufferGeometry();
    ng.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    if(nor)ng.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));else ng.computeVertexNormals();
    if(col)ng.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    out.push({gl:v,geo:ng,L});
  });
  return out;
}
function importGlassKids(f,mat,host,M,gs){
  /* V1.6.13 (Fred, 07/12 : « quand je l'édite, je veux pouvoir cacher ou rendre transparent les
     composants qui le composent ») : les pièces d'un STEP mises en transparence (f.occGl) le sont
     aussi dans la vue de la pièce, plus seulement dans l'image d'assemblage. Maillages enfants de
     f._mesh, en verre (mêmes passes qu'un corps transparent). Le clic passe par le maillage du corps,
     qui garde leurs triangles sans les dessiner (V1.6.15, impGl) : elles restent cliquables. */
  // host, M (V1.6.14) : STEP seulement déplacé — enfants du corps affiché (maillage déplacé), posés par M
  // gs (V1.6.21) : maillage source = celui du corps affiché lui-même (gros STEP suivi de fonctions)
  const src=f&&f._mesh,g=gs||(src&&src.geometry),O=g&&g.userData&&g.userData.impOcc,me=host||src;
  if(!me||!g)return;
  me.userData=me.userData||{};
  const old=me.userData.impGlass||null;
  const op=(()=>{try{return bodyOpOf(f.body);}catch(e){return 1;}})(),bc=(()=>{try{return bodyColorOfImport(f);}catch(e){return 0x0a84ff;}})();
  const vc=!!(mat&&mat.vertexColors&&g.getAttribute('color'));
  const key=O&&g.userData.impGlKey?[g.userData.impGlKey,g.userData.impHidKey||'',vc?g.userData.impColKey||'':'c'+bc,op].join('|'):'';
  if(key){ // V1.6.15 : la matière opaque (et ses passes de verre) saute les pièces dessinées en verre
    try{impGlDiscard(mat);impGlDiscard(me.material);const U=me.userData;if(U.glassMask)impGlDiscard(U.glassMask.material);if(U.glassIn)impGlDiscard(U.glassIn.material);}catch(e){}
  }
  if(old&&old.key===key){old.kids.forEach(k=>{try{k.material.clippingPlanes=(mat&&mat.clippingPlanes)||null;}catch(e){}});return;}
  if(old)old.kids.forEach(k=>{me.remove(k);k.traverse(m=>{try{if(m.material)m.material.dispose();}catch(e){}});try{k.geometry.dispose();}catch(e){}});
  me.userData.impGlass=null;
  if(host){ // corps refait à chaque rejeu : les enfants du corps précédent sont libérés ici
    const prev=src.userData&&src.userData.impGlassRig;
    if(prev&&!(old&&old.kids===prev))prev.forEach(k=>{try{if(k.parent)k.parent.remove(k);k.traverse(m=>{try{if(m.material)m.material.dispose();}catch(e){}});k.geometry.dispose();}catch(e){}});
    if(src.userData)src.userData.impGlassRig=null;
  }
  if(!key)return;
  const D=importDelOf(f),H=new Set(f.hidOcc||[]);D.forEach(o=>H.add(o));
  const kids=importGlassGeos(g,g.userData.occGroups,O,importOccGlOf(f,O),H,g.userData.impPos0).map(x=>{
    const m=new THREE.MeshStandardMaterial({color:vc?0xffffff:bc,metalness:.35,roughness:.4,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1,clippingPlanes:(mat&&mat.clippingPlanes)||null});
    if(vc&&x.geo.getAttribute('color'))m.vertexColors=true;
    setMatAlpha(m,op,x.gl);
    if(M)try{x.geo.applyMatrix4(M);}catch(e){}
    const k=new THREE.Mesh(x.geo,m);k.name='impGlass';k.raycast=()=>{};k.userData.impGlass=true;
    me.add(k);
    try{glassDepthMask({mesh:k});}catch(e){}
    return k;
  });
  if(kids.length)me.userData.impGlass={key,kids};
  if(host&&kids.length){src.userData=src.userData||{};src.userData.impGlassRig=kids;}
}
/* V1.6.21 (Fred, 07/12, nha5289602_asm : pièces cachées qui réapparaissent) : dès qu'une fonction (perçage)
   suit un gros STEP, le corps affiché n'est plus le maillage de l'import ni sa copie déplacée : c'est le
   solide exact remaillé (occImportGros, 20-72) — et il ne connaissait ni les pièces cachées (f.hidOcc), ni
   les supprimées, ni celles en transparence (f.occGl) : tout revenait plein.
   Le solide du corps est relu comme l'import (importStepOcc : même parcours, mêmes n° de pièce — la découpe
   locale garde l'ordre des pièces, 20-10) ; même nombre de pièces → le maillage du corps reçoit la table
   face → pièce, puis exactement le traitement de l'import (aplatir, marquer, verre). Nombre différent
   (pièce coupée en deux, fusion) : rien, comme avant. */
const impGrosOccMemo=new Map(); // id du corps → {sig, n, faceOcc}
function importGrosOcc(bid,shape,sig,n){
  const m=impGrosOccMemo.get(bid);
  if(m&&sig&&m.sig===sig&&m.n===n)return m.faceOcc;
  let R=null;try{R=importStepOcc(shape);}catch(e){R=null;}
  const fo=R&&R.nOcc===n?R.faceOcc:null;
  if(sig)impGrosOccMemo.set(bid,{sig,n,faceOcc:fo});else impGrosOccMemo.delete(bid);
  return fo;
}
function importGrosVue(p,mesh,mat){
  // p : {bodyId, shape, sig} du rejeu ; mesh, mat : le corps qui vient d'être affiché
  const f=typeof occImportGrosF==='function'?occImportGrosF(p.bodyId):null;
  const g0=f&&f._mesh&&f._mesh.geometry,O0=g0&&g0.userData&&g0.userData.impOcc,g=mesh&&mesh.geometry;
  if(!O0||!g||!g.userData||!g.userData.occGroups)return false;
  const fo=importGrosOcc(p.bodyId,p.shape,p.sig,O0.nOcc);
  if(!fo)return false;
  // userData est partagé avec la copie gardée d'un rejeu à l'autre (occMeshMemo) : ce maillage a le sien
  g.userData=Object.assign({},g.userData,{impOcc:{faceOcc:fo,occPart:O0.occPart,nOcc:O0.nOcc,nPart:O0.nPart,tree:O0.tree},impBody:{fid:f.id}});
  delete g.userData.impPos0;delete g.userData.impHidKey;delete g.userData.impGlKey;
  // V1.8.34 (Fred : « on le voit bien en mode assemblage, mais pas dans le mode édition du composant ») : couleurs des
  // pièces d'après cette table exacte — la recherche par proximité (importBodyColors) ratait tout dès que le corps
  // était déplacé (le maillage de l'import reste à l'origine) : pièce ouverte toute de la couleur du corps
  try{importGrosColors(f,g,mat);}catch(e){}
  importHideApply(f,g);
  importGlassKids(f,mat,mesh,null,g);
  return true;
}
function importGrosColors(f,g,mat){
  // Couleurs par sommet du corps d'un gros STEP suivi de fonctions, d'après sa table face → pièce (importGrosVue) :
  // même règle que l'import seul (importDefCoul) ; faces nouvelles (perçage…) : couleur du corps
  const O=g&&g.userData&&g.userData.impOcc,GR=g&&g.userData&&g.userData.occGroups,P=g&&g.attributes&&g.attributes.position;
  if(!O||!GR||!P||typeof importDefCoul!=='function')return;
  const base=bodyColorOfImport(f),uni=!importOccColOf(f,O)&&f.colMode!=='piece'&&f.colMode!=='occ'&&!(f.colMode==='file'&&importFileColOf(f,O));
  if(uni){if(g.getAttribute('color'))g.deleteAttribute('color');if(mat){mat.vertexColors=false;mat.color&&mat.color.setHex(base);mat.needsUpdate=true;}return;}
  const n=P.count,col=new Float32Array(n*3),c=new THREE.Color(),memo=new Map();
  GR.forEach(gr=>{const o=O.faceOcc[gr.f];
    let h=memo.get(o);if(h==null){h=o!=null&&o>=0?importDefCoul(f,O,o,base):base;memo.set(o,h);}c.setHex(h);
    for(let t=gr.start*3,z=(gr.start+gr.count)*3;t<z&&t<n;t++){col[t*3]=c.r;col[t*3+1]=c.g;col[t*3+2]=c.b;}});
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  if(mat){mat.vertexColors=true;mat.color&&mat.color.setHex(0xffffff);mat.needsUpdate=true;}
}
function importGrosRefresh(f){
  // Pièces cachées ou en transparence changées : le corps affiché est retouché sur place, sans rejeu
  try{
    const b=(typeof bodies!=='undefined'&&bodies||[]).find(x=>x&&x.kind==='body'&&x.mesh&&x.mesh.geometry&&x.mesh.geometry.userData&&x.mesh.geometry.userData.impBody&&x.mesh.geometry.userData.impBody.fid===f.id);
    if(!b)return false;
    importGrosColors(f,b.mesh.geometry,b.mesh.material); // V1.8.31 : couleurs et matériaux des pièces suivis sans rejeu
    importHideApply(f,b.mesh.geometry);
    importGlassKids(f,b.mesh.material,b.mesh,null,b.mesh.geometry);
    return true;
  }catch(e){return false;}
}
function importCol(c,i){
  // Couleur n° i : la palette vive, puis des teintes à l'angle d'or (22 pièces dans
  // MERLIN-37-000 : les 8 couleurs de la palette se répétaient d'une pièce voisine à l'autre).
  // V0.22.2 : le bleu VIVID[0] (couleur des corps par défaut) est sauté — la plus grosse
  // pièce de MERLIN le prenait et l'import semblait rester d'une seule couleur.
  if(i<VIVID.length-1)c.setHex(VIVID[i+1]);
  else{i-=VIVID.length-1;c.setHSL((i*0.381966+0.07)%1,0.62+0.2*(i%2),0.42+0.16*((i>>1)%2));}
  return c;
}
function importColorMat(f,mat){
  // Pose (ou retire) les couleurs par sommet d'un import selon f.colMode ; rend mat.
  // applyBodyStyle laisse alors la matière BLANCHE (sinon la couleur du corps teinterait tout).
  const g=f&&f._mesh&&f._mesh.geometry,O=g&&g.userData&&g.userData.impOcc;
  const own=O?importOccColOf(f,O):null; // V0.99.40 : couleurs choisies pièce par pièce
  const fc=O?importFileColOf(f,O):null; // couleurs du fichier STEP (V0.99.40)
  const mode=(O&&(f.colMode==='piece'||f.colMode==='occ'||(f.colMode==='file'&&fc)))?f.colMode:(own?'body':null);
  if(!g||!mat)return mat;
  try{importHideApply(f);}catch(e){} // pièces masquées dans l'arborescence
  if(!mode){
    if(g.userData&&g.userData.impColKey){g.deleteAttribute('color');g.userData.impColKey=null;} // seulement si posées ici
    mat.vertexColors=false;
    try{importGlassKids(f,mat);}catch(e){}
    return mat;
  }
  const base=mode==='body'||mode==='file'?bodyColorOfImport(f):0;
  const key=mode+'2'+(own?JSON.stringify(own):'')+(mode==='body'?':'+base:'');
  if(g.userData.impColKey!==key||!g.getAttribute('color')){
    const n=g.attributes.position.count,col=new Float32Array(n*3),c=new THREE.Color();
    (g.userData.occGroups||[]).forEach(gr=>{
      const o=O.faceOcc[gr.f];if(o===undefined)return;
      if(own&&own[o]!=null)c.setHex(own[o]);else if(mode==='file')c.setHex(fc[o]>=0?fc[o]:base);else if(mode==='body')c.setHex(base);else importCol(c,mode==='occ'?o:O.occPart[o]);
      for(let t=gr.start*3,z=(gr.start+gr.count)*3;t<z&&t<n;t++){col[t*3]=c.r;col[t*3+1]=c.g;col[t*3+2]=c.b;}
    });
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    g.userData.impColKey=key;
  }
  mat.vertexColors=true;mat.needsUpdate=true;
  try{importGlassKids(f,mat);}catch(e){}
  return mat;
}
/* V0.22.2 : STEP DANS LA CHAÎNE EXACTE (corps avec d'autres fonctions, outil de face) —
   le corps est retessellé depuis le solide calculé : l'import n'est plus affiché et ses
   couleurs étaient perdues. Chaque face du corps reprend la couleur de la pièce du STEP
   sur laquelle elle est posée (triangles du maillage d'import à moins de tol) ; une face
   nouvelle (paroi d'un perçage, matière extrudée) garde la couleur du corps. */
function importTriGrid(g){
  // Grille des triangles du maillage d'import (rang de face par triangle), mémorisée sur g.
  if(g.userData.impGrid)return g.userData.impGrid;
  const P=g.attributes.position.array,nt=(P.length/9)|0,tf=new Int32Array(nt).fill(-1);
  (g.userData.occGroups||[]).forEach(gr=>{for(let t=gr.start,z=Math.min(nt,gr.start+gr.count);t<z;t++)tf[t]=gr.f;});
  g.computeBoundingBox();const bb=g.boundingBox,sz=bb.getSize(new THREE.Vector3());
  const h=Math.max(sz.x,sz.y,sz.z,1e-6)/Math.min(256,Math.max(48,Math.round(4*Math.cbrt(nt)))),cells=new Map(); // ~1 case par triangle sur la plus grande dimension
  const ix=v=>Math.floor((v-bb.min.x)/h),iy=v=>Math.floor((v-bb.min.y)/h),iz=v=>Math.floor((v-bb.min.z)/h);
  for(let t=0;t<nt;t++){
    if(tf[t]<0)continue;const o=t*9;
    const x0=ix(Math.min(P[o],P[o+3],P[o+6])),x1=ix(Math.max(P[o],P[o+3],P[o+6]));
    const y0=iy(Math.min(P[o+1],P[o+4],P[o+7])),y1=iy(Math.max(P[o+1],P[o+4],P[o+7]));
    const z0=iz(Math.min(P[o+2],P[o+5],P[o+8])),z1=iz(Math.max(P[o+2],P[o+5],P[o+8]));
    for(let a=x0;a<=x1;a++)for(let b=y0;b<=y1;b++)for(let c=z0;c<=z1;c++){
      const k=(a*1024+b)*1024+c;let L=cells.get(k);if(!L){L=[];cells.set(k,L);}L.push(t);}
  }
  return(g.userData.impGrid={P,tf,cells,h,min:bb.min.clone(),ix,iy,iz});
}
function importTriNear(G,p,tol){
  // Rang de face d'import du triangle le plus proche de p (à moins de tol), sinon -1.
  const tri=new THREE.Triangle(),q=new THREE.Vector3(),P=G.P;
  let best=-1,bd=tol;const seen=new Set();
  for(let a=G.ix(p.x-tol);a<=G.ix(p.x+tol);a++)for(let b=G.iy(p.y-tol);b<=G.iy(p.y+tol);b++)for(let c=G.iz(p.z-tol);c<=G.iz(p.z+tol);c++){
    const L=G.cells.get((a*1024+b)*1024+c);if(!L)continue;
    for(const t of L){
      if(seen.has(t))continue;seen.add(t);const o=t*9;
      tri.a.set(P[o],P[o+1],P[o+2]);tri.b.set(P[o+3],P[o+4],P[o+5]);tri.c.set(P[o+6],P[o+7],P[o+8]);
      const d=tri.closestPointToPoint(p,q).distanceTo(p);if(d<=bd){bd=d;best=G.tf[t];}
    }
  }
  return best;
}
function importBodyMoveInv(f,bodyId){
  // V1.8.34 : Déplacer du corps qui suivent l'import f → point du corps affiché ↦ point du maillage de l'import
  // (resté à l'origine), sinon null. Rigide : le repère composé s'inverse par sa transposée.
  try{
    if(typeof bmFrame!=='function'||typeof occRigidFrames!=='function')return null;
    const feats=doc.features.filter(x=>x&&x.visible!==false),n=tlReplayCount(),L=n==null?feats:feats.slice(0,n);
    const i0=L.indexOf(f);if(i0<0)return null;
    let F=null;
    L.slice(i0+1).forEach(x=>{if(x.type==='bmove'&&x.body===bodyId){const B=bmFrame(x);F=F?occRigidFrames(F,B):B;}});
    if(!F)return null;
    const q=new THREE.Vector3();
    return p=>{const d=[p.x-F.o[0],p.y-F.o[1],p.z-F.o[2]];
      return q.set(F.x[0]*d[0]+F.x[1]*d[1]+F.x[2]*d[2],F.y[0]*d[0]+F.y[1]*d[1]+F.y[2]*d[2],F.z[0]*d[0]+F.z[1]*d[1]+F.z[2]*d[2]);};
  }catch(e){return null;}
}
function importBodyColors(g,bodyId,lin){
  // Couleurs par sommet du maillage d'un corps exact qui contient un import multicolore
  // (f.colMode). Rend true si posées (la matière doit alors passer en vertexColors).
  if(!g||!g.userData||!g.userData.occGroups||typeof doc==='undefined')return false;
  const b0=(doc.bodies&&doc.bodies[0]&&doc.bodies[0].id)||'';
  const ims=(doc.features||[]).filter(f=>f&&f.type==='import'&&f.visible!==false&&(f.body||b0)===bodyId&&
    f._mesh&&f._mesh.geometry&&f._mesh.geometry.userData&&f._mesh.geometry.userData.impOcc&&
    (f.colMode==='piece'||f.colMode==='occ'||(f.colMode==='file'&&importFileColOf(f,f._mesh.geometry.userData.impOcc))||importOccColOf(f,f._mesh.geometry.userData.impOcc)));
  if(!ims.length)return false;
  const tol=Math.max(0.05,2.5*(+lin||0.1)); // deux maillages de la même surface, chacun à lin près
  // V1.7.58 : mêmes triangles que la fois d'avant (facettes reprises en bloc, 20-25) et mêmes réglages de couleur :
  // couleurs reprises (MERLIN-44-000 : 0,17 s à chaque entrée dans la pièce)
  const T0=g.userData.occFacesTout;let cle=null;
  if(T0){try{cle=JSON.stringify(['mv',(doc.features||[]).filter(x=>x&&x.type==='bmove'&&x.body===bodyId&&x.visible!==false).map(x=>x.steps),bodyColorOf(bodyId),tol,ims.map(f=>{const O=f._mesh.geometry.userData.impOcc;return [f.id,f.colMode||'',f._mesh.geometry.uuid,importOccColOf(f,O),f.colMode==='file'?importFileColOf(f,O):null];})]);}catch(e){cle=null;}
    if(cle&&T0.colCle===cle){if(T0.col)g.setAttribute('color',new THREE.Float32BufferAttribute(T0.col.slice(),3));return !!T0.col;}}
  const P=g.attributes.position.array,n=(P.length/3)|0,col=new Float32Array(n*3);
  const base=new THREE.Color(bodyColorOf(bodyId)),c=new THREE.Color(),p=new THREE.Vector3();
  const G=ims.map(f=>importTriGrid(f._mesh.geometry));
  const MV=ims.map(f=>importBodyMoveInv(f,bodyId)); // V1.8.34 : corps déplacé après l'import (Déplacer)
  let hit=0;
  g.userData.occGroups.forEach(gr=>{
    // jusqu'à 5 triangles de la face (centroïdes) : le premier posé sur une pièce l'emporte
    let cc=null;const st=Math.max(1,Math.floor(gr.count/5));
    for(let k=0;k<gr.count&&!cc;k+=st){
      const o=(gr.start+k)*9;
      p.set((P[o]+P[o+3]+P[o+6])/3,(P[o+1]+P[o+4]+P[o+7])/3,(P[o+2]+P[o+5]+P[o+8])/3);
      for(let i=0;i<ims.length&&!cc;i++){
        const fo=importTriNear(G[i],MV[i]?MV[i](p):p,tol);if(fo<0)continue;
        const O=ims[i]._mesh.geometry.userData.impOcc,oc=O.faceOcc[fo];if(oc===undefined)continue;
        const own=importOccColOf(ims[i],O),md=ims[i].colMode;
        const fc=md==='file'?importFileColOf(ims[i],O):null;
        cc=own&&own[oc]!=null?c.setHex(own[oc]):fc?(fc[oc]>=0?c.setHex(fc[oc]):base):(md==='occ'||md==='piece')?importCol(c,md==='occ'?oc:O.occPart[oc]):base;
      }
    }
    if(cc)hit++;const C=cc||base;
    for(let t=gr.start*3,z=(gr.start+gr.count)*3;t<z&&t<n;t++){col[t*3]=C.r;col[t*3+1]=C.g;col[t*3+2]=C.b;}
  });
  if(T0&&cle){T0.colCle=cle;T0.col=hit?col.slice():null;}
  if(!hit)return false;
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  return true;
}
/* ---- V0.99.40 : couleurs DU FICHIER STEP (« la couleur peut être héritée de la pièce importée ») ----
   Second passage par le lecteur CAF du noyau (STEPCAFControl_Reader, couleurs seules) : même
   parcours que importStepOcc, donc mêmes n° d'occurrence ; couleur d'instance, sinon de la pièce
   (surface puis générale), sinon de sa 1re face. Rend [0xRRGGBB | -1] par occurrence, ou null
   (pas de couleur dans le fichier, IGES, nombre d'occurrences différent). Seulement si le texte
   cite COLOUR_RGB : un STEP sans couleur ne paie rien. */
function importStepColors(u8,nOcc){
  if(!nOcc)return null;
  const L=importLireStepCouleurs(u8);if(!L)return null;
  try{return L.col(nOcc);}finally{L.fin(true);}
}
function importStepACouleurs(u8){
  // le texte cite COLOUR_RGB : un STEP sans couleur ne paie rien
  if(!u8||importIsIges(u8)||typeof occt==='undefined'||!occt||!occt.STEPCAFControl_Reader)return false;
  const n=u8.length;
  for(let j=0;j<n;j+=65536){let t='';const e=Math.min(n,j+65536+16);for(let k=j;k<e;k+=8192)t+=String.fromCharCode.apply(null,u8.subarray(k,Math.min(e,k+8192)));if(t.indexOf('COLOUR_RGB')>=0)return true;}
  return false;
}
/* V1.8.34 : LECTURE UNIQUE d'un STEP coloré (Fred, 17/12 : « Gros STEP » ; le fichier était lu deux fois, forme puis
   couleurs — nha5289602 : 2 × 10 s). Le lecteur CAF rend la même forme que le lecteur simple, au bit près (BinTools,
   vérifié sur les STEP du poste : essai D:\EssaiStepNatif\identite_tous.cjs) ; elle sert de solide de l'import.
   → {shape (propriété de l'appelant, sauf fin(true)), col(nOcc), fin(avecForme)} ou null : sans couleur, IGES, échec
   (lecture simple, importReadShape). */
function importLireStepCouleurs(u8){
  if(!importStepACouleurs(u8))return null;
  const path='/c.stp',bin=[];
  let sh=null,CT=null;
  const fin=avecForme=>{bin.reverse().forEach(h=>{try{h.delete();}catch(e){}});bin.length=0;
    if(avecForme&&sh)try{sh.delete();}catch(e){}try{occt.FS.unlink(path);}catch(e){}};
  try{
    try{occt.FS.unlink(path);}catch(e){}
    occt.FS.writeFile(path,u8);
    const D=new occt.TDocStd_Document(new occt.TCollection_ExtendedString('XmlXCAF')); // propriété de la poignée H, jamais libéré seul
    const H=occBinPush(bin,new occt.Handle_TDocStd_Document(D));
    occt.XCAFApp_Application.GetApplication().get().InitDocument(H);
    const r=occBinPush(bin,new occt.STEPCAFControl_Reader());
    r.SetColorMode(true);r.SetNameMode(false);r.SetLayerMode(false);r.SetPropsMode(false);
    r.ReadFile(path);
    if(!r.Transfer(H,occBinPush(bin,new occt.Message_ProgressRange()))){fin(false);return null;}
    sh=r.Reader().OneShape();if(!sh||sh.IsNull()){fin(true);return null;}
    try{occt.FS.unlink(path);}catch(e){}
    CT=occt.XCAFDoc_DocumentTool.ColorTool(D.Main()).get();
  }catch(e){fin(true);return null;}
  return {shape:sh,fin,col:nOcc=>importStepColorsDe(sh,CT,nOcc)};
}
function importStepColorsDe(sh,CT,nOcc){
  const bin=[],E=occt.TopAbs_ShapeEnum,T=occt.XCAFDoc_ColorType;
  try{
    // le noyau rend du RVB linéaire ; le fichier (et nos couleurs) sont en sRGB : 176/255 = 0,69 → 0,43
    const s8=v=>{v=Math.max(0,Math.min(1,+v||0));const s=v<=0.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-0.055;return Math.round(Math.max(0,Math.min(1,s))*255);};
    const hexOf=c=>(s8(c.Red())<<16)|(s8(c.Green())<<8)|s8(c.Blue());
    const colOf=s=>{
      const c=occBinPush(bin,new occt.Quantity_Color());
      try{if(CT.GetInstanceColor(s,T.XCAFDoc_ColorSurf,c)||CT.GetInstanceColor(s,T.XCAFDoc_ColorGen,c))return hexOf(c);}catch(e){}
      try{if(CT.GetColor(s,T.XCAFDoc_ColorSurf,c)||CT.GetColor(s,T.XCAFDoc_ColorGen,c))return hexOf(c);}catch(e){}
      try{const fx=occBinPush(bin,new occt.TopExp_Explorer_2(s,E.TopAbs_FACE,E.TopAbs_SHAPE));
        if(fx.More()&&CT.GetColor(fx.Current(),T.XCAFDoc_ColorSurf,c))return hexOf(c);}catch(e){}
      return -1;
    };
    // même parcours qu'importStepOcc (solides, puis coques et faces libres)
    const typ=s=>{const t=s.ShapeType();return t===E.TopAbs_SOLID?'so':t===E.TopAbs_SHELL?'sh':t===E.TopAbs_FACE?'f':t===E.TopAbs_COMPOUND||t===E.TopAbs_COMPSOLID?'c':'';};
    const out=[];
    const visit=(s,own)=>{
      const t=typ(s);
      if(t==='so'||((t==='sh'||t==='f')&&!own)){out.push(colOf(s));own=true;}
      if(t==='f'||!t)return;
      const it=new occt.TopoDS_Iterator_2(s,true,true);
      try{while(it.More()){visit(it.Value(),own);it.Next();}}finally{try{it.delete();}catch(e){}}
    };
    visit(sh,false);
    if(out.length!==nOcc||!out.some(v=>v>=0))return null;
    return out;
  }catch(e){return null;}
  finally{bin.reverse().forEach(h=>{try{h.delete();}catch(e){}});}
}
/* ---- V0.99.40 : couleur choisie PIÈCE PAR PIÈCE (f.occCol = {n° d'occurrence: 0xRRGGBB}) ----
   « Pour un STEP ou IGES importé en assemblage qui comporte plusieurs corps, il faut changer leur
   couleur unitairement » : clic droit sur la pièce (arborescence du STEP ou vue 3D) → 🎨 Couleur.
   Elle l'emporte sur le coloriage automatique (f.colMode) ; sans coloriage automatique, les autres
   pièces gardent la couleur du corps. Affichage seul : FAO et solide exact intacts ; l'assemblage
   la reprend (couleurs par sommet de l'instantané, 47). */
function importFileColOf(f,O){
  const L=f&&f.stepCol;
  return Array.isArray(L)&&O&&L.length===O.nOcc&&L.every(v=>Number.isInteger(v)&&v>=-1&&v<=0xffffff)?L:null;
}
async function importReadFileColors(f){
  // ancien import (avant V0.99.40) : couleurs relues dans la source gardée du STEP
  const g=f&&f._mesh&&f._mesh.geometry,O=g&&g.userData&&g.userData.impOcc;
  if(!O||!f.src||f.src.fmt!=='step')return null;
  const u8=importSrc.get(f.src.key)||await importSrcGet(f.src.key);
  return u8?importStepColors(u8,O.nOcc):null;
}
function importOccColOf(f,O){
  // V1.8.31 : une pièce à MATÉRIAU sans couleur choisie prend celle du matériau (comme un corps, setBodyMat)
  const C=f&&f.occCol,M=importOccMatOf(f,O);if((!C||typeof C!=='object')&&!M)return null;
  const n=O&&O.nOcc,out={};let k=0;
  if(M)Object.keys(M).forEach(o=>{out[o]=matDef(M[o]).col;k++;});
  if(C&&typeof C==='object')Object.keys(C).forEach(i=>{const o=+i,v=+C[i];if(Number.isInteger(o)&&o>=0&&(!n||o<n)&&isFinite(v)&&v>=0&&v<=0xffffff){if(out[o]==null)k++;out[o]=v;}});
  return k?out:null;
}
/* ---- V1.8.31 : MATÉRIAU pièce par pièce (Fred, 17/12 : « pouvoir choisir une couleur par pièce […] qu'elle soit
   de type CAO ou rendu ») : f.occMat = {n° d'occurrence: clé de MAT_LIB (12-materiaux)}. Comme pour un corps :
   choisir un matériau donne sa couleur à la pièce (la couleur reste modifiable : le matériau garde son FINI).
   L'image d'assemblage dessine ces pièces à part (importMatSplit), chacune avec son matériau : aspect réaliste de
   la vue (Matériaux réalistes) et atelier RENDU, comme un corps. */
function importOccMatOf(f,O){
  const C=f&&f.occMat;if(!C||typeof C!=='object')return null;
  const n=O&&O.nOcc,out={};let k=0;
  Object.keys(C).forEach(i=>{const o=+i;if(Number.isInteger(o)&&o>=0&&(!n||o<n)&&matDef(C[i])){out[o]=matDef(C[i]).k;k++;}});
  return k?out:null;
}
/* ---- V1.3.40 : TRANSPARENCE pièce par pièce (Fred, 03/12 : « et transparence aussi ») ----
   f.occGl = {n° d'occurrence: verre 0,1…0,99 (1 = opaque, comme la fiche d'un corps)}. Rendue dans
   l'image d'assemblage (mode Placer, et autour de la pièce en mode Modéliser) : asmCaptureActive (47)
   retire ces triangles du maillage opaque et les dessine à part, avec la transparence du corps. */
function importOccGlOf(f,O){
  const C=f&&f.occGl;if(!C||typeof C!=='object')return null;
  const out={};let k=0;
  Object.keys(C).forEach(i=>{const o=+i,v=+C[i];if(Number.isInteger(o)&&o>=0&&(!O||o<O.nOcc)&&v>=0.1&&v<0.999){out[o]=Math.round(v*1000)/1000;k++;}});
  return k?out:null;
}
function importGlassSplit(b,g){
  // b : corps « import » affiché ; g : son maillage cloné (image). → [{gl, geo}] ; les triangles
  // repris sont aplatis dans g (mêmes numéros de triangle : faces exactes et mesures inchangées)
  // V1.6.14 : corps d'un STEP seulement déplacé (occRigidGeo) — table des pièces et positions d'origine
  // lues sur l'import, déplacement RG.m en plus
  const sg0=b&&b.mesh&&b.mesh.geometry,RG=sg0&&sg0.userData&&sg0.userData.occRigide&&sg0.userData.occRigide.fid?sg0.userData.occRigide:null;
  // V1.6.21 : gros STEP suivi de fonctions (importGrosVue) — table et positions d'origine sur le corps lui-même
  const IB=!RG&&sg0&&sg0.userData&&sg0.userData.impBody&&sg0.userData.impOcc?sg0.userData.impBody:null;
  const fid=RG?RG.fid:IB?IB.fid:(b&&(b.ref||b.id)),f=fid&&(doc.features||[]).find(x=>x&&x.id===fid);
  const sg=RG?(f&&f._mesh&&f._mesh.geometry):sg0,O=sg&&sg.userData&&sg.userData.impOcc,GR=sg&&sg.userData&&sg.userData.occGroups;
  const G=importOccGlOf(f,O);
  if(!G||!GR||g.index||!g.attributes.position)return [];
  const H=new Set(f.hidOcc||[]);importDelOf(f).forEach(o=>H.add(o));
  const P=g.attributes.position.array,P0=sg.userData.impPos0;
  // V1.6.13 : ces triangles sont déjà aplatis dans le maillage de la pièce (importHideApply) —
  // repris de l'origine, posés comme g
  if(P0&&sg.userData.impGlKey&&P0.length===P.length){
    b.mesh.updateMatrixWorld(true);const M=b.mesh.matrixWorld.elements;
    GR.forEach(gr=>{const o=O.faceOcc[gr.f];if(G[o]==null||H.has(o))return;
      for(let q=gr.start*9,z=Math.min(P.length,(gr.start+gr.count)*9);q<z;q+=3){let x=P0[q],y=P0[q+1],w=P0[q+2];
        if(RG&&RG.m){const m=RG.m,X=x,Y=y,W=w;x=m[0]*X+m[4]*Y+m[8]*W+m[12];y=m[1]*X+m[5]*Y+m[9]*W+m[13];w=m[2]*X+m[6]*Y+m[10]*W+m[14];}
        P[q]=M[0]*x+M[4]*y+M[8]*w+M[12];P[q+1]=M[1]*x+M[5]*y+M[9]*w+M[13];P[q+2]=M[2]*x+M[6]*y+M[10]*w+M[14];}});
  }
  const out=importGlassGeos(g,GR,O,G,H,P);
  const nt=(P.length/9)|0;
  out.forEach(x=>x.L.forEach(gr=>{for(let q=gr.start*9,z=Math.min(nt,gr.start+gr.count)*9;q<z;q+=9){P[q+3]=P[q+6]=P[q];P[q+4]=P[q+7]=P[q+1];P[q+5]=P[q+8]=P[q+2];}}));
  if(out.length)g.attributes.position.needsUpdate=true;
  return out.map(x=>({gl:x.gl,geo:x.geo,L:x.L,nt})); // L, nt : groupes de faces repris (asmGlassFaces, 48)
}
function importMatSplit(b,g){
  // V1.8.31 : pièces à MATÉRIAU (f.occMat) de l'image d'assemblage — b : corps affiché ; g : son maillage cloné, posé
  // (après importGlassSplit). → [{mk clé du matériau, col couleur, geo, L, nt}] ; leurs triangles sont aplatis dans g
  // (mêmes numéros de triangle : faces exactes et mesures inchangées). Une par matériau et couleur : chaque maillage
  // a UNE apparence (vue réaliste, atelier RENDU), comme un corps.
  const sg0=b&&b.mesh&&b.mesh.geometry,RG=sg0&&sg0.userData&&sg0.userData.occRigide&&sg0.userData.occRigide.fid?sg0.userData.occRigide:null;
  const IB=!RG&&sg0&&sg0.userData&&sg0.userData.impBody&&sg0.userData.impOcc?sg0.userData.impBody:null;
  const fid=RG?RG.fid:IB?IB.fid:(b&&(b.ref||b.id)),f=fid&&(doc.features||[]).find(x=>x&&x.id===fid);
  const sg=RG?(f&&f._mesh&&f._mesh.geometry):sg0,O=sg&&sg.userData&&sg.userData.impOcc,GR=sg&&sg.userData&&sg.userData.occGroups;
  const M=importOccMatOf(f,O);
  if(!M||!GR||g.index||!g.attributes.position)return [];
  const H=new Set(f.hidOcc||[]);importDelOf(f).forEach(o=>H.add(o));
  const G=importOccGlOf(f,O);if(G)Object.keys(G).forEach(o=>H.add(+o)); // en verre : déjà à part
  const C=importOccColOf(f,O)||{},K={};
  Object.keys(M).forEach(o=>{K[o]=M[o]+'#'+(C[o]!=null?C[o]:matDef(M[o]).col);});
  const P=g.attributes.position.array,nt=(P.length/9)|0;
  const out=importGlassGeos(g,GR,O,K,H,P);
  out.forEach(x=>x.L.forEach(gr=>{for(let q=gr.start*9,z=Math.min(nt,gr.start+gr.count)*9;q<z;q+=9){P[q+3]=P[q+6]=P[q];P[q+4]=P[q+7]=P[q+1];P[q+5]=P[q+8]=P[q+2];}}));
  if(out.length)g.attributes.position.needsUpdate=true;
  return out.map(x=>{const i=String(x.gl).lastIndexOf('#');return {mk:String(x.gl).slice(0,i),col:+String(x.gl).slice(i+1),geo:x.geo,L:x.L,nt};});
}
function importSetOccGl(fid,occ,gl){
  // gl : verre 0,1…0,99 ; null ou ≥ 1 = opaque
  const R=importFeatFind(fid);if(!R||!Array.isArray(occ)||!occ.length)return false;
  return importFeatEdit(fid,'transparence de pièces de « '+R.f.name+' »',f=>{
    const C=Object.assign({},f.occGl||{});
    occ.forEach(o=>{if(gl==null||!(gl<0.999))delete C[o];else C[o]=Math.max(0.1,Math.round(gl*1000)/1000);});
    if(Object.keys(C).length)f.occGl=C;else delete f.occGl;
  },true);
}
function bodyColorOfImport(f){
  try{const b0=(doc.bodies&&doc.bodies[0]&&doc.bodies[0].id)||'';return new THREE.Color(bodyColorOf(f.body||b0)).getHex();}catch(e){return 0x0a84ff;}
}
function importSetOccCol(fid,occ,hex){
  // hex null = couleur automatique (celle du coloriage choisi, ou du corps)
  const R=importFeatFind(fid);if(!R||!Array.isArray(occ)||!occ.length)return false; // V1.3.40 : aussi dans un autre composant
  return importFeatEdit(fid,'couleur de pièce de « '+R.f.name+' »',f=>{
    const C=Object.assign({},f.occCol||{});
    occ.forEach(o=>{if(hex==null)delete C[o];else C[o]=hex&0xffffff;});
    if(Object.keys(C).length)f.occCol=C;else delete f.occCol;
  },true);
}
function importSetOccMat(fid,occ,k){
  // k : clé de MAT_LIB, null = sans matériau (la couleur choisie reste)
  const R=importFeatFind(fid);if(!R||!Array.isArray(occ)||!occ.length)return false;
  const m=k?matDef(k):null;if(k&&!m)return false;
  return importFeatEdit(fid,'matériau de pièce de « '+R.f.name+' »',f=>{
    const M=Object.assign({},f.occMat||{}),C=Object.assign({},f.occCol||{});
    occ.forEach(o=>{if(m){M[o]=m.k;delete C[o];}else{if(M[o]&&C[o]==null)C[o]=matDef(M[o]).col;delete M[o];}}); // matériau : sa couleur ; retiré : la couleur reste
    if(Object.keys(M).length)f.occMat=M;else delete f.occMat;
    if(Object.keys(C).length)f.occCol=C;else delete f.occCol;
  },true);
}
function importPieceColorPick(fid,occ,name){
  // sélecteur de couleur du système, ouvert tout de suite
  const R=importFeatFind(fid);if(!R)return;const f=R.f;
  const b0=R.c&&R.d.bodies&&R.d.bodies[0];
  const cur=f.occCol&&f.occCol[occ[0]]!=null?f.occCol[occ[0]]:R.c?((b0&&b0.color>0)?b0.color:0x0a84ff):bodyColorOfImport(f);
  const inp=document.createElement('input');inp.type='color';inp.value='#'+(cur>>>0).toString(16).padStart(6,'0');
  inp.style.cssText='position:fixed;left:-50px;top:-50px;opacity:0;width:1px;height:1px';
  document.body.appendChild(inp);
  inp.addEventListener('change',()=>{importSetOccCol(fid,occ,parseInt(inp.value.slice(1),16));try{faceEl.textContent='Couleur de « '+name+' » changée (Ctrl+Z pour annuler).';}catch(e){}inp.remove();});
  inp.addEventListener('blur',()=>setTimeout(()=>{try{inp.remove();}catch(e){}},500));
  try{inp.click();}catch(e){}
}
function importColorsPanel(p,f,pRow,pSel,pNote){
  // Panneau d'un import STEP à plusieurs solides : choix du coloriage.
  const g=f&&f._mesh&&f._mesh.geometry,O=g&&g.userData&&g.userData.impOcc;
  if(!O)return;
  const s=pSel([
    ['file','Couleurs du fichier','Les couleurs enregistrées dans le STEP (pièces sans couleur : celle du corps)'],
    ['','Couleur du corps','Une seule couleur : celle du corps qui contient l’import'],
    ['piece','Une couleur par pièce ('+O.nPart+')','Les occurrences d’une même pièce partagent leur couleur'],
    ['occ','Une couleur par occurrence ('+O.nOcc+')','Chaque solide du fichier a sa propre couleur']],
    f.colMode||'',async v=>{
      if(v==='file'&&!importFileColOf(f,O)){
        const sc=await importReadFileColors(f);
        if(!sc){try{alert('Ce fichier ne contient pas de couleurs lisibles (ou sa source n’est plus disponible).');}catch(e){}renderProps();return;}
        docPushUndo('couleurs de « '+f.name+' »');f.stepCol=sc;f.colMode='file';
      }else{docPushUndo('couleurs de « '+f.name+' »');if(v)f.colMode=v;else delete f.colMode;}
      markDirty();builtVersion=-1;builtHash=null;rebuild();renderProps();});
  pRow('Couleurs',s);
  const own=importOccColOf(f,O);
  pNote(O.nOcc+' occurrences · '+O.nPart+' pièce(s) distincte(s).'+(O.nPart<O.nOcc?' Une pièce répétée = plusieurs occurrences.':'')+
    ' Couleur d’une seule pièce : clic droit sur elle (vue 3D ou arborescence) → 🎨 Couleur.'+(own?' '+Object.keys(own).length+' couleur(s) choisie(s) à la main.':''));
}
/* ============ FAO : « corps blindés » (phase 4) ==============================
   L'affichage est désormais plus fin (occDisplayDefl + budget de triangles, phase 3)
   et 88-fao fabrique son maillage plan de posage en lisant les positions du mesh
   AFFICHÉ : sans intervention, un corps exact ou un import STEP donnerait d'autres
   triangles → autre G-code, et au-delà de 120 000 triangles le corps serait
   silencieusement EXCLU du posage (faoMeshFromBody renvoie null).
   On intercèpe donc faoMeshFromBody (déclaré en 88, appelé par faoActiveMesh) :
   la FAO reçoit la géométrie aux paramètres D'AUJOURD'HUI — occXDefl() pour un
   corps exact (le paramètre d'outillage n'a pas bougé), 0,5 mm/0,5 rad pour un
   import STEP (entry.faoGeo). Les autres corps (repli maillage, aperçus, fantômes)
   passent par l'ancienne fonction, strictement inchangée.
   Libération : b._faoGeo par clearBodies()/commitPrev(), entry.faoGeo par
   importHydrate() (entrées purgées). */
const _faoMeshFromBodyOrig=(typeof faoMeshFromBody==='function')?faoMeshFromBody:null;
function faoLegacyGeo(b){
  // Geometry d'OUTILLAGE d'un corps exact, en cache sur le corps.
  if(!b||b.kind!=='body'||!b.shape)return null;
  if(b._faoGeo)return b._faoGeo;
  let g=null;
  try{
    // Le shape est déjà maillé en AFFICHAGE (plus fin) : BRepMesh réutilise un
    // maillage existant s'il est au moins aussi fin → on l'efface, sinon la FAO
    // récupérerait la finesse d'affichage au lieu de sa définition historique.
    // V0.21.19 : corps SANS filets modélisés s'il y en a (le taraud fait le filet) —
    // mailler les centaines de faces du filet coûtait 1,5 s à chaque rejeu sur « Perçages »
    const S=b.shapeFao||b.shape;
    try{occt.BRepTools.Clean(S);}catch(e){}
    const D=occXDefl();
    // V0.96.2 : facettes gardées face par face (20-25) — ce maillage d'outillage était refait en entier à
    // chaque reconstruction dès qu'une opération FAO lit le solide ; le solide vient d'être nettoyé, chaque
    // face est donc maillée à neuf à cette finesse : mêmes triangles, seules les faces modifiées sont refaites
    g=occTessellateFaces(S,D,0)||occTessellate(S,D.lin,D.ang);
  }catch(e){g=null;}
  if(!g)return null;
  b._faoGeo=g;
  return g;
}
faoMeshFromBody=function(b){
  // Seule la lecture du mesh change : on redonne l'ANCIENNE géométrie à la
  // fonction d'origine via un corps factice {mesh:{geometry,matrixWorld}}.
  try{
    if(b&&b.kind==='import'&&_faoMeshFromBodyOrig){
      const e=importGeom.get(b.id);
      if(e&&e.faoGeo)return _faoMeshFromBodyOrig({mesh:{geometry:e.faoGeo,matrixWorld:b.mesh&&b.mesh.matrixWorld}});
    }else if(b&&b.kind==='body'&&b.shape&&_faoMeshFromBodyOrig){
      const g=faoLegacyGeo(b);
      if(g)return _faoMeshFromBodyOrig({mesh:{geometry:g,matrixWorld:b.mesh&&b.mesh.matrixWorld}});
    }
  }catch(e){}
  return _faoMeshFromBodyOrig?_faoMeshFromBodyOrig(b):null;
};
