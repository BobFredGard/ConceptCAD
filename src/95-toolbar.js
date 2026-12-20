/* ---------- toolbar ---------- */
// Bouton « Révolution » : la coque HTML (boutons, CSS) vit dans le livrable GÉNÉRÉ, qu'on
// n'édite jamais à la main — le bouton est donc créé ici, dans les sources, juste avant
// l'Extrusion. Idempotent : rien n'est ajouté s'il existe déjà.
(function(){
  if(!document.getElementById('btnRevolve')){
    const b=document.getElementById('btnExtrude');
    if(b&&b.parentNode){
      const n=document.createElement('button');
      n.id='btnRevolve';
      n.textContent='🔄 Révolution';
      n.title='Révolution 360° : le profil de l\'esquisse pivote autour d\'un axe (ligne de construction de l\'esquisse ou axe système X/Y/Z).';
      b.parentNode.insertBefore(n,b);
    }
  }
})();
// Bouton « Balayage » (75-balayage), juste après la Révolution.
(function(){
  if(!document.getElementById('btnSweep')){
    const b=document.getElementById('btnRevolve')||document.getElementById('btnExtrude');
    if(b&&b.parentNode){
      const n=document.createElement('button');
      n.id='btnSweep';
      n.textContent='〰 Balayage';
      n.title='Balayage : le profil fermé d’une esquisse suit le chemin (lignes, arcs et splines bout à bout) d’une autre esquisse — tube, main courante, rainure.';
      b.parentNode.insertBefore(n,b.nextSibling);
    }
  }
})();
// V1.19.0 : bouton « Lissage » (75-lissage), juste après le Balayage.
(function(){
  if(!document.getElementById('btnLoft')){
    const b=document.getElementById('btnSweep');
    if(b&&b.parentNode){
      const n=document.createElement('button');
      n.id='btnLoft';
      n.textContent='⧗ Lissage';
      n.title='Lissage : une forme tendue entre plusieurs contours fermés (les sections) dessinés sur des plans différents — capot, coque, trémie carré → rond.';
      b.parentNode.insertBefore(n,b.nextSibling);
    }
  }
})();
// 2026-10-15-012 : bouton « Perçage » (fonction 3D, src/76-percage.js), après l'Extrusion.
(function(){
  if(!document.getElementById('btnHole')){
    const b=document.getElementById('btnExtrude');
    if(b&&b.parentNode){
      const n=document.createElement('button');
      n.id='btnHole';
      n.textContent='⊚ Perçage';
      n.title='Perçage : trous sur les CENTRES DE PERÇAGE (⊕) de l\'esquisse sélectionnée — simple, lamage, fraisure, taraudé ISO, borgne ou débouchant. Reconnu par l\'opération FAO Perçage.';
      b.parentNode.insertBefore(n,b.nextSibling);
    }
  }
})();
// Bouton « Clavette » (rainure automatique, src/76-clavette.js), après le Perçage.
(function(){
  if(document.getElementById('btnKeyway'))return;
  const a=document.getElementById('btnHole');
  if(!a||!a.parentNode)return;
  const n=document.createElement('button');
  n.id='btnKeyway';
  n.textContent='🔑 Clavette';
  n.title='Rainure de clavette automatique : cliquez un arbre ou un alésage, le Ø donne les cotes ISO 773, et la clavette se pose comme un corps séparé. Le tout suit le Ø si la pièce change.';
  a.parentNode.insertBefore(n,a.nextSibling);
})();
// Bouton « Joint torique » (gorge automatique, src/76-joint-torique.js), après la Clavette.
(function(){
  if(document.getElementById('btnOring'))return;
  const a=document.getElementById('btnKeyway')||document.getElementById('btnHole');
  if(!a||!a.parentNode)return;
  const n=document.createElement('button');
  n.id='btnOring';
  n.textContent='⭕ Joint torique';
  n.title='Gorge de joint torique automatique : cliquez un arbre, un alésage ou une face plane ronde ; le Ø donne la gorge ISO 3601-2 et le joint ISO 3601-1 (AS568), posé comme un corps séparé. Le tout suit le Ø.';
  a.parentNode.insertBefore(n,a.nextSibling);
})();
// V0.83.0 : bouton « Perçage normal » (src/76-percage-normal.js), après le Perçage.
(function(){
  if(document.getElementById('btnHoleNorm'))return;
  const a=document.getElementById('btnHole');
  if(!a||!a.parentNode)return;
  const n=document.createElement('button');
  n.id='btnHoleNorm';
  n.textContent='⟂ Perçage normal';
  n.title='Perçage normal à une face : cliquez une face (un congé…) ; chaque trou borgne dont le fond est dessous reçoit un trou perpendiculaire à la face, qui vise le centre de son fond. Tous les trous identiques sont trouvés d’office.';
  a.parentNode.insertBefore(n,a.nextSibling);
})();
// V0.35.0 : bouton « Filetage » (fonction 3D, src/76-filetage.js), après la Coque.
(function(){
  if(document.getElementById('btnThread'))return;
  const a=document.getElementById('btnCoque')||document.getElementById('btnDraft')||document.getElementById('btnHole');
  if(!a||!a.parentNode)return;
  const n=document.createElement('button');
  n.id='btnThread';
  n.textContent='🔩 Filetage';
  n.title='Filetage d’un axe : cliquez la face cylindrique — métrique ISO, UNC/UNF, gaz G ; filet cosmétique ou modélisé.';
  a.parentNode.insertBefore(n,a.nextSibling);
})();
if($('btnThread'))$('btnThread').onclick=()=>askThread();
if($('btnHole'))$('btnHole').onclick=()=>holeStart();
if($('btnHoleNorm'))$('btnHoleNorm').onclick=()=>hnStart();
if($('btnKeyway'))$('btnKeyway').onclick=()=>kwStart();
if($('btnOring'))$('btnOring').onclick=()=>orjStart();
const btnRevolve=$('btnRevolve');
if(btnRevolve)btnRevolve.onclick=()=>askRevolve(sel.kind==='sketch'?sel.id:null);
if($('btnLoft'))$('btnLoft').onclick=()=>askLoft(sel.kind==='sketch'?sel.id:null);
// V1.22.0 : bouton « Maillage » (75-maillage), juste après le Lissage.
(function(){
  if(!document.getElementById('btnMaille')){
    const b=document.getElementById('btnLoft');
    if(b&&b.parentNode){
      const n=document.createElement('button');
      n.id='btnMaille';
      n.textContent='⬡ Maillage';
      n.title='Maillage : une forme libre tendue sur une cage de points, que l’on déplace dans la vue — carrosserie, coque, poignée, galet.';
      b.parentNode.insertBefore(n,b.nextSibling);
    }
  }
})();
if($('btnMaille'))$('btnMaille').onclick=()=>askMaille();
if($('btnSweep'))$('btnSweep').onclick=()=>askSweep(sel.kind==='sketch'?sel.id:null);
$('btnSketch').onclick=()=>{
  if(skEdit||e3Mode)return;
  if(selFaces&&selFaces.length){newSketchOnFace();return;}
  if(sel.kind==='plane'&&typeof sel.id==='string'&&PLANES[sel.id]){newSketch(sel.id);return;}
  if(sel.kind==='cg'&&cgGet(sel.id)){newSketchOnCg(sel.id,sel.sub||null);return;} // construction (78/79)
  newSketch('XY');
};
// V1.13.0 (Fred : « Il faudrait un icone Esquisse et un Esquisse 3D », « et pas de menu de choix »)
$('btnSketch3d').onclick=()=>{if(!e3Mode)e3Open(null,true);}; // 55, 56 (V1.21.0 : tous les outils ; l'assemblage garde le sien)
$('btnExtrude').onclick=()=>askExtrude(sel.kind==='sketch'?sel.id:null);
$('btnFillet').onclick=()=>{if(filMode||filModeX)exitFilletMode();else enterFilletMode();};
$('btnChamfer').onclick=()=>{if(filModeX&&filModeX.kind==='chamfer'){exitFilletMode();return;}if(filMode||filModeX)exitFilletMode(true);enterExactFilletMode(null,'chamfer');};
$('btnRepeat').onclick=()=>{if(repMode)exitRepMode();else enterRepMode();};
if($('btnMoveFace'))$('btnMoveFace').onclick=()=>{if(mvMode)exitMoveFaceMode();else{if(filMode||filModeX)exitFilletMode(true);}enterMoveFaceMode();};
if($('btnDraft'))$('btnDraft').onclick=()=>{if(draftMode)exitDraftMode();else{if(filMode||filModeX)exitFilletMode(true);if(coqueMode)coqueSortie();}enterDraftMode();};
if($('btnTole'))$('btnTole').onclick=()=>{const la=coqueMode&&coqueMode.kind==='tole'&&!coqueMode.editing;if(la){exitCoqueMode();return;}if(coqueMode)coqueSortie();if(filMode||filModeX)exitFilletMode(true);if(draftMode)exitDraftMode(true);enterCoqueMode(null,'tole');}; // tôlerie (87-tolerie-panneau)
if($('btnCoque'))$('btnCoque').onclick=()=>{if(coqueMode&&!coqueMode.del)exitCoqueMode();else{if(coqueMode)coqueSortie();if(filMode||filModeX)exitFilletMode(true);if(draftMode)exitDraftMode(true);}enterCoqueMode();};
$('btnFit').onclick=()=>viewFitAll(); // V1.0.7 : la vue enregistrée du fichier est oubliée
$('btnSelfTest').onclick=runSelfTests;
// 2026-10-15-009 : UN SEUL bouton « ⟳ Régénérer » (remplace Recalculer, ✓ Valider et
// ⟳⟳ Hard, redondants) : réparation du document, instances de répétition réalignées,
// caches jetés, rejeu complet jusqu'à convergence, diagnostic esquisses / fonctions /
// corps. Rapport détaillé dans « Auto-tests », résumé dans « Mesure ».
function regenTout(){
  try{faceEl.textContent='⟳ Régénération du modèle…';}catch(e){}
  const ko=e=>{try{faceEl.textContent+='\n[Régénérer] '+String((e&&e.message)||e);}catch(_){}};
  // V0.43.1 : noyau exact présent → barre de progression (31) ; sinon rejeu synchrone, comme avant
  if(regenWarmUseful()){if(regenRun)return regenRun;return runValidateProgress().catch(ko);}
  try{return runValidate();}catch(e){ko(e);}
}
if($('btnRebuild')){
  $('btnRebuild').textContent='⟳ Régénérer';
  $('btnRebuild').title='Régénérer tout le modèle : répare le document, réaligne les symétries/répétitions, jette les caches et rejoue jusqu’à stabilisation (projections, faces porteuses), puis contrôle esquisses, fonctions et corps. Raccourci : Ctrl+Maj+R';
  $('btnRebuild').onclick=()=>regenTout();
}

// ---------- rafraîchissement DUR ----------
function hardRefresh(opt){
  // On jette TOUT ce qui pourrait être périmé, puis on rejoue le modèle entier :
  //   · les INSTANCES de répétition régénérées depuis leurs sources (balayage de réparation)
  //   · points de contrôle du rejeu (solides accumulés mémorisés entre deux reconstructions)
  //   · empreinte du document (mémoïsée) et état du dernier affichage valide
  //   · tous les corps affichés (géométries et matériaux) et le solide exact vivant
  // Le noyau OCCT, lui, n'est PAS rechargé : le recompiler coûterait 10 à 60 s. S'il est
  // lui-même bloqué, c'est le rechargement de la page (navigateur) qui redemarre.
  const ph={rep:0,purge:0,rejeu:0,aff:0,hotes:0,replay:0,mesh:0,maillage:0,proj:0};
  hardPh=ph; // les sous-chronomètres (src/20/30) ne tournent que pendant ce appel
  const t0=performance.now();
  try{const a=performance.now();repGenAll();ph.rep=performance.now()-a;}catch(e){}
  // keepCk (⟳ Régénérer, V0.43.1) : points de contrôle jetés puis refaits juste avant par la préchauffe
  let nCk=0;try{nCk=(typeof occCk!=='undefined'&&occCk.length)||0;const a=performance.now();if(!(opt&&opt.keepCk))occCkClear();ph.purge=performance.now()-a;}catch(e){}
  _hashMemo=null;_hashVer=-1;
  builtHash=null;builtEngine=null;builtVersion=-1;
  try{for(const b of bodies){try{scene.remove(b.mesh);}catch(e){}try{if(b.mesh&&b.mesh.geometry)b.mesh.geometry.dispose();}catch(e){}}}catch(e){}
  bodies=[];occLive=null;selFaces=[];
  try{occMeshMemoClear();edgeAllMemo=null;if(typeof faoHoleMemo!=='undefined')faoHoleMemo.clear();}catch(e){} // V0.89.2 : facettes et arêtes gardées, jetées aussi
  try{clearMeasure();}catch(e){}
  try{sk3dPurge();}catch(e){}
  let tris=0;try{scene.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.attributes&&o.geometry.attributes.position)tris+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;});}catch(e){}
  faceEl.textContent='Rafraîchissement dur : caches jetés ('+nCk+' point(s) de contrôle), rejeu complet…';
  let err=null;
  const _tr=performance.now();
  try{rebuild();}catch(e){err=e;}
  ph.rejeu=performance.now()-_tr;
  hardPh=null;
  const ms=Math.round(performance.now()-t0);
  let nb=0,t2=0;
  try{nb=bodies.length;scene.traverse(o=>{if(o.isMesh&&o.geometry&&o.geometry.attributes&&o.geometry.attributes.position)t2+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;});}catch(e){}
  const lignes=[];
  lignes.push('Code '+APP_VER+' — rafraîchissement dur terminé en '+ms+' ms');
  lignes.push('· caches jetés : '+nCk+' point(s) de contrôle du rejeu, empreinte, affichage');
  lignes.push('· moteur : '+(occEngineMsg||'?'));
  lignes.push('· modèle : '+doc.features.length+' fonction(s), '+(doc.sketches.length+e3List().length)+' esquisse(s)');
  lignes.push('· affichage : '+nb+' corps, ≈'+Math.round(t2).toLocaleString('fr')+' triangles (avant : ≈'+Math.round(tris).toLocaleString('fr')+')');
  if(err)lignes.push('ERREUR : '+String((err&&err.message)||err));
  else if(!nb)lignes.push('⚠ aucun corps affiché — le modèle est vide ou toutes les fonctions sont masquées.');
  faceEl.textContent=lignes.join('\n');
  const _ta=performance.now();
  try{refreshParts();renderTree();renderProps();}catch(e){}
  ph.aff=performance.now()-_ta;
  const RR=x=>Math.round(x||0);
  const autres=Math.max(0,ph.rejeu-(ph.hotes+ph.replay+ph.mesh+ph.maillage+ph.proj));
  faceEl.textContent+='\n'+'· phases : repGen '+RR(ph.rep)+' ms · purge '+RR(ph.purge)+' · hôtes/solveur '+RR(ph.hotes)+' · rejeu exact '+RR(ph.replay)+' · tessellation/scène '+RR(ph.mesh)+' · repli maillage '+RR(ph.maillage)+' · projections '+RR(ph.proj)+' · divers '+RR(autres)+' · affichage '+RR(ph.aff);
  return {ms:ms,nCk:nCk,bodies:nb,tris:Math.round(t2),engine:occEngineMsg,err:err?String(err.message||err):null,
    phases:{rep:RR(ph.rep),purge:RR(ph.purge),rejeu:RR(ph.rejeu),aff:RR(ph.aff),hotes:RR(ph.hotes),replay:RR(ph.replay),mesh:RR(ph.mesh),maillage:RR(ph.maillage),proj:RR(ph.proj),autres:RR(autres)}};
}
if($('btnHard'))$('btnHard').onclick=()=>{try{hardRefresh();}catch(e){faceEl.textContent+='\n[Hard] '+String((e&&e.message)||e);}};
// Raccourci : Ctrl+Maj+R (F5 est déjà pris par la vue isométrique)
addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.shiftKey&&(e.key==='R'||e.key==='r')){
    const t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable))return;
    e.preventDefault();try{regenTout();}catch(err){}
  }
});
try{if($('optFloor')){$('optFloor').checked=floorOn;$('optFloor').onchange=()=>{floorOn=$('optFloor').checked;try{localStorage.setItem('minifusion_sol',floorOn?'on':'off');}catch(e){}refreshMirror();vEnvTouched();};}}catch(e){}
try{if($('optMirror')){$('optMirror').checked=mirrorOn;$('optMirror').onchange=()=>{mirrorOn=$('optMirror').checked;try{localStorage.setItem('minifusion_mirror',mirrorOn?'on':'off');}catch(e){}refreshMirror();vEnvTouched();};}}catch(e){}
try{if($('optAxes')){$('optAxes').checked=axHelper?axHelper.visible:true;$('optAxes').onchange=()=>{if(axHelper)axHelper.visible=$('optAxes').checked;markDirty();try{renderTree();}catch(e){}};}}catch(e){}
try{if($('optZoomInv')){$('optZoomInv').checked=zoomInv;$('optZoomInv').onchange=()=>{zoomInv=$('optZoomInv').checked;if(controls)controls.zoomSpeed=zoomInv?-1:1;try{localStorage.setItem('minifusion_zoominv',zoomInv?'on':'off');}catch(e){}markDirty();};}}catch(e){}
try{if($('optCpuLibres')){const s=$('optCpuLibres');s.value=String(cpuLibres);s.onchange=()=>{cpuSetLibres(s.value);try{if($('optCpuInfo'))$('optCpuInfo').textContent=cpuWkMax()+' calculs en parallèle au plus sur '+cpuCoeurs()+' processeurs'+(cpuLibres?' (noyau : à la prochaine ouverture)':'');}catch(e){}};
  if($('optCpuInfo'))$('optCpuInfo').textContent=cpuWkMax()+' calculs en parallèle au plus sur '+cpuCoeurs()+' processeurs';}}catch(e){}
try{if($('optOrbit')){$('optOrbit').value=orbitFree?'libre':'contrainte';$('optOrbit').onchange=()=>orbitSetMode($('optOrbit').value==='libre');}}catch(e){}
try{if($('optFov')){const r=$('optFov'),o=$('optFovVal'),sh=()=>{if(o)o.textContent=Math.round(viewFov)+'°';};r.value=String(viewFov);sh();
  r.oninput=()=>{camSetFov(parseFloat(r.value),true);sh();};
  r.onchange=()=>{try{localStorage.setItem('minifusion_fov',String(viewFov));}catch(e){}};
  r.ondblclick=()=>{r.value='50';camSetFov(50,true);sh();try{localStorage.setItem('minifusion_fov','50');}catch(e){}};}}catch(e){}
function docResetEmpty(){
  // V0.2.3 : remise à zéro COMPLÈTE de l'espace (modes, esquisse, FAO, sélection, caches) —
  // utilisée par « Nouveau » et avant chaque ouverture de fichier (src/97-fichiers-projets.js)
  try{exitFilletMode(true);}catch(e){}
  viewSaved=null; // V1.0.7 : vue du fichier précédent oubliée
  if(skEdit)closeSketch(false);
  doc={name:'Sans titre',tint:0,sketches:[],features:[],cgeo:[],bodyVis:{},bodies:[],bodySeq:1,activeBody:null,mep:null};
  try{ if(typeof faoReset==='function')faoReset(); }catch(e){} // FAO : traces, posages et mode lecture à zéro
  try{ if(typeof mepReset==='function')mepReset(); }catch(e){} // PLAN : planches vidées (98-mep-*.js)
  sel={kind:null,id:null};selFaces=[];fileHandle=null;uidN=0;builtHash=null;builtEngine=null;builtVersion=-1;
  asm=null;asmMode='part';asmUndoStack=[];asmRedoStack=[]; // assemblage (46)
  try{document.body.removeAttribute('data-asm');asmCtxDraw();}catch(e){}
  try{occCkClear();}catch(e){}
  try{NOMS_PERTES_ESQ.clear();lpFermer();}catch(e){} // V0.99.82 : avertissements et fenêtre des liens perdus du document d'avant
}
if($('btnNew'))$('btnNew').onclick=()=>{
  if(!confirm('Nouveau modèle ? Le document courant non sauvé sera perdu.'))return;
  docResetEmpty();
  markDirty();rebuild();renderProps();showAll();
  faceEl.textContent='Nouveau modèle. Créez une esquisse.';
};
try{if($('optEdges')){$('optEdges').value=edgeMode;$('optEdges').onchange=()=>{edgeMode=$('optEdges').value;try{localStorage.setItem('minifusion_edges',edgeMode);}catch(e){}buildEdgeOverlay();try{if(typeof asmMode!=='undefined'){if(asmMode==='asm')asmDraw();else asmCtxDraw();}}catch(e){}};}}catch(e){}
$('clipOn').onchange=applyClip;$('clipPos').oninput=applyClip;$('clipFlip').onchange=applyClip;
$('clipAxis').onchange=()=>{clipRecenter=true;applyClip();};$('clipCap').onchange=applyClip;$('clipHelper').onchange=applyClip;
$('clipPosN').onchange=clipFromNum;$('clipPosN').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();clipFromNum();}e.stopPropagation();};
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
// --- arborescence dans la vue 3D : onglet de repli + menu réglages ---
// État de l'arborescence : source de vérité partagée (openSketch/closeSketch la
// rabattent en mode esquisse puis la re rendent visible à la sortie).
let treeFolded=false;
function treeFoldSet(f){ // replier/déplier SANS toucher à localStorage (clic manuel = persistance)
  treeFolded=!!f;
  const wrap=$('treeWrap'),tog=$('treeToggle');
  if(!wrap||!tog)return;
  if(treeFolded)wrap.classList.add('folded');else wrap.classList.remove('folded');
  tog.textContent=treeFolded?'❮':'❯';
  tog.title=treeFolded?'Déplier l’arborescence':'Replier l’arborescence';
  try{viewCenterShift();}catch(e){} // V0.2.5 : le pivot suit la zone visible
}
// V0.99.34 : panneau Paramètres par-dessus la vue 3D, onglet de repli contre le bord droit.
let propsFolded=false;
function propsFoldSet(f){
  propsFolded=!!f;
  const wrap=$('propsWrap'),tog=$('propsToggle');
  if(!wrap||!tog)return;
  wrap.classList.toggle('folded',propsFolded);
  tog.textContent=propsFolded?'❮':'❯';
  tog.title=propsFolded?'Déplier les paramètres':'Replier les paramètres';
  propsCubeSync();
  try{viewCenterShift();}catch(e){} // la pièce reste au milieu de la zone libre
}
// V0.99.34 : le panneau de droite s'ouvre et se replie seul (demandes de Fred) :
//  · CAO : il s'ouvre dès qu'il a quelque chose à montrer (fonction, esquisse, corps, formulaire…) et
//    se replie quand on clique ailleurs — SAUF si la fonction montrée n'a pas été validée (bouton OK,
//    Valider ou Appliquer jamais cliqué) : il reste alors ouvert.
//  · FAO : il s'ouvre quand on choisit un posage ou une opération, et ne se replie jamais seul.
//  · Esquisse et PLAN : rien d'automatique. L'onglet garde la main jusqu'au changement suivant.
function propsAutoMode(){
  try{
    const b=document.body;
    if(b.classList.contains('mf-sk'))return null;
    if(typeof mepIsOpen==='function'&&mepIsOpen())return null;
    const ws=b.getAttribute('data-ws');
    return ws==='cao'||ws==='fao'?ws:null;
  }catch(e){return null;}
}
const PROPS_VALIDE_RE=/^[\s\u2714\u2713]*(OK|Valider|Appliquer)(?![a-z\u00e0-\u00ff])/i;
let propsAutoLast=null,propsAttente=false,propsValide=false,propsSelKey=null;
function propsAuto(){
  const m=propsAutoMode();
  if(!m){propsAutoLast=null;return;}
  const p=$('props');if(!p)return;
  if(m==='fao'){ // posage / opération choisi : ouvrir (une fois par choix), jamais refermer
    const k=(sel&&(sel.kind==='faoSetup'||sel.kind==='faoOp'))?sel.kind+':'+sel.id:'';
    if(k===propsAutoLast)return;
    propsAutoLast=k;
    if(k&&propsFolded)propsFoldSet(false);
    return;
  }
  const kids=[...p.children];
  const vide=!kids.length||kids.every(k=>k.dataset&&k.dataset.pnlHome==='1');
  const valide=propsValide;propsValide=false;
  if(!vide){ // fonction montrée : en attente tant qu'un bouton de validation n'a pas été cliqué
    // (évalué à chaque nouvel élément montré ; une fois validé, il le reste tant qu'on ne change pas)
    const k=sel?(sel.kind+':'+sel.id):'';
    if(valide)propsSelKey=k; // validée : plus d'attente pour cet élément
    else if(k!==propsSelKey)propsAttente=[...p.querySelectorAll('button')].some(b=>PROPS_VALIDE_RE.test(b.textContent||''));
  }
  if(propsAutoLast===vide)return; // rien n'a changé : le choix manuel reste
  propsAutoLast=vide;
  if(!vide){if(propsFolded)propsFoldSet(false);return;}
  if(propsAttente&&!valide)return; // pas validée : le panneau reste ouvert
  propsAttente=false;propsSelKey=null;
  if(!propsFolded)propsFoldSet(true);
}
// Le cube et ses icônes se rangent à gauche du panneau de droite (ouvert ou replié) :
// --mfPropsW = place prise depuis le bord droit de la vue (0 si le panneau est caché).
function propsCubeSync(){
  try{
    const vp=$('vpwrap'),pw=$('propsWrap'),tog=$('propsToggle');if(!vp||!pw)return;
    let w=0;
    if(pw.offsetWidth>0&&getComputedStyle(pw).display!=='none'){
      const side=pw.querySelector('aside.right');
      const sr=(!propsFolded&&side)?side.getBoundingClientRect():null;
      const el=(sr&&sr.width>1&&sr.height>1)?sr:(tog?tog.getBoundingClientRect():null);
      if(el&&el.width>0)w=Math.max(0,Math.round(vp.getBoundingClientRect().right-el.left+2));
    }
    const v=w+'px';
    if(document.body.style.getPropertyValue('--mfPropsW')!==v)document.body.style.setProperty('--mfPropsW',v);
  }catch(e){}
}
(function(){
  const tog=$('propsToggle');
  if(!tog)return;
  propsFoldSet(false);
  try{if(localStorage.getItem('minifusion_propsFolded')==='1')propsFoldSet(true);}catch(e){}
  tog.onclick=()=>{propsFoldSet(!propsFolded);
    try{localStorage.setItem('minifusion_propsFolded',propsFolded?'1':'0');}catch(e){}};
  addEventListener('resize',propsCubeSync);
  try{const p=$('props');if(p&&typeof MutationObserver==='function')new MutationObserver(()=>propsAuto()).observe(p,{childList:true});}catch(e){}
  // clic sur OK / Valider / Appliquer (avant son action) : la fonction est validée
  try{const p=$('props');if(p)p.addEventListener('click',e=>{const b=e.target&&e.target.closest?e.target.closest('button'):null;if(b&&PROPS_VALIDE_RE.test(b.textContent||'')){propsValide=true;propsAttente=false;}},true);}catch(e){}
  // changement d'espace (CAO/FAO/PLAN) ou sortie d'esquisse : réévaluer
  try{let k0='';new MutationObserver(()=>{const b=document.body,k=(b.getAttribute('data-ws')||'')+(b.classList.contains('mf-sk')?'/sk':'');if(k===k0)return;k0=k;propsAutoLast=null;propsAuto();}).observe(document.body,{attributes:true,attributeFilter:['data-ws','class']});}catch(e){}setTimeout(propsCubeSync,600);setTimeout(propsCubeSync,2500);
  // le panneau change de contenu (vide en esquisse, plan, FAO…) : recentrer si sa largeur change
  try{const side=document.querySelector('aside.right');let w=-1;
    if(side&&typeof ResizeObserver==='function')new ResizeObserver(()=>{const n=side.offsetWidth;if(n!==w){w=n;propsCubeSync();try{viewCenterShift();}catch(e){}}}).observe(side);}catch(e){}
})();
(function(){
  const tog=$('treeToggle');
  if(tog){
    treeFoldSet(false); // état par défaut : déplié
    try{if(localStorage.getItem('minifusion_treeFolded')==='1')treeFoldSet(true);}catch(e){}
    tog.onclick=()=>{treeFoldSet(!treeFolded);
      try{localStorage.setItem('minifusion_treeFolded',treeFolded?'1':'0');}catch(e){}};
  }
  const btn=$('btnSettings'),menu=$('setMenu');
  if(btn&&menu){
    const close=()=>{menu.classList.remove('open');const sk=$('skSetMenu');if(sk)sk.classList.remove('open');};
    // 2026-10-16-016 : le menu s'ouvre à DROITE de l'arborescence (ou de sa flèche si elle est
    // repliée) au lieu de la recouvrir.
    const place=()=>{
      try{
        const par=menu.offsetParent||menu.parentNode,pr=par.getBoundingClientRect();
        let x=4;
        for(const id of ['treeOverlay','treeToggle']){
          const el=$(id);if(!el)continue;const r=el.getBoundingClientRect();
          if(r.width>0&&r.height>0){x=Math.round(r.right-pr.left+6);break;}
        }
        menu.style.left=x+'px';
      }catch(e){}
    };
    btn.onclick=ev=>{ev.stopPropagation();
      // 2026-10-29 : esquisse ouverte (moderne) → menu propre à l'esquisse (97-interface-moderne)
      const sk=document.body.classList.contains('mf-sk')&&$('skSetMenu');
      if(sk){menu.classList.remove('open');sk.classList.toggle('open');return;}
      menu.classList.toggle('open');if(menu.classList.contains('open'))place();};
    menu.onclick=ev=>ev.stopPropagation();
    addEventListener('click',close);
    addEventListener('keydown',e=>{if(e.key==='Escape')close();});
    if($('setFit'))$('setFit').onclick=()=>{viewFitAll();close();}; // V1.0.7 : recadrer pour de bon
  }
})();
$('skOk').onclick=()=>closeSketch(true);$('skCancel').onclick=()=>closeSketch(false);
$('skUndo').onclick=()=>skUndoTrans();$('skRedo').onclick=()=>skRedoTrans();$('skClear').onclick=()=>skClearAll();
window.addEventListener('pointerdown',e=>{if(!$('ctxMenu').contains(e.target))hideCtx();if(!$('ctxMenu3D').contains(e.target))hideCtx3D();});
