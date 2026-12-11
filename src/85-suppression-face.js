/* ---------- suppression de faces (touche Suppr) ----------
   Le calcul est dans 20-noyau (occDeleteFacesOnce / occApplyDeleteFaces). Ici : la touche
   Suppr sur les faces sélectionnées dans la vue 3D (clic, Ctrl+clic pour en ajouter) crée
   une fonction « Suppression de face » : les faces partent et leurs voisines se prolongent
   jusqu'à se rejoindre, comme Suppr dans Fusion (congé → arête vive, trou → rebouché).
   Les faces sont mémorisées par référence durable (occFaceRefAny), pas par leur numéro. */

// Suppr vise les faces seulement si le DERNIER clic a eu lieu dans la vue 3D : une face
// restée en surbrillance ne doit pas voler Suppr à une fonction cliquée ensuite dans l'arbre.
let delLastPtr3D=false;
document.addEventListener('pointerdown',e=>{
  try{delLastPtr3D=!!(renderer&&renderer.domElement&&e.target===renderer.domElement);}catch(err){delLastPtr3D=false;}
},true);

function delFaceRejeu(L,dire){
  // V1.7.50 (Fred, 11/12 : « lags de l'écran à la validation ») : la pièce n'est redessinée qu'UNE fois, quand le
  // résultat est là. Avant : redessinée tout de suite sans la suppression (1 à 2 s figées pour la même image), puis à
  // la réponse. Le recalcul de fond (31) attend le worker ; sans lui (petit calcul, bancs) : immédiat, comme avant.
  // L : fonctions concernées ; dire() : message final
  const d=()=>{if(L.some(f=>doc.features.includes(f)))try{dire();}catch(e){}};
  rebuildEdit(d);
  renderTree();renderProps();
  if(fondEnCours()){const n=L.reduce((a,f)=>a+(f.faces||[]).length,0);faceEl.textContent='Suppression de '+n+' face(s) : calcul en cours… La pièce reste affichée sans la suppression, abandon au bout de '+Math.round(DEL_WK_DELAI/1000)+' s.';}
  else d();
}
function delFaceName(n){return n>1?`Suppression de ${n} faces`:'Suppression de face';}
function delFacesWanted(){
  if(!delLastPtr3D||!selFaces||!selFaces.length)return false;
  try{if(mvMode||draftMode||coqueMode||filModeX||filMode||splitMode)return false;}catch(e){}
  return true;
}
function deleteSelectedFaces(){
  // occLive est vide quand le seul volume est un import STEP (hors chaîne exacte tant qu'il
  // est seul) : ses faces se résolvent sur son BRep (occFaceOfHit), la fonction l'y fait entrer.
  const stepSeul=bodies.some(b=>b.kind==='import'&&typeof importGeom!=='undefined'&&(importGeom.get(b.ref||b.id)||{}).brep);
  if(!occHas()||(!(occLive&&occLive.shape)&&!stepSeul)){
    faceEl.textContent='Suppression de face : solide exact indisponible (OCCT non chargé ou aucun volume).';
    return;
  }
  // Faces regroupées par corps : une fonction par corps touché (multi-corps).
  const byBody=new Map(),seen=new Set();
  let lost=0;
  for(const s of selFaces){
    let hit=null;
    try{hit=occFaceOfHit(s.mesh,s.faceIndex);}catch(e){}
    if(!hit||!hit.face){lost++;continue;}
    const key=hit.bd.bodyId+'#'+hit.ord;
    let ref=null;
    if(!seen.has(key)){seen.add(key);try{ref=occFaceRefAny(hit.face);}catch(e){}}
    else ref='dup';
    try{hit.face.delete();}catch(e){}
    if(ref==='dup')continue;
    if(!ref){lost++;continue;}
    if(!byBody.has(hit.bd.bodyId))byBody.set(hit.bd.bodyId,[]);
    byBody.get(hit.bd.bodyId).push(ref);
  }
  if(!byBody.size){
    faceEl.textContent='Suppression de face : sélectionnez une face d\'un solide exact (les maillages STL ne se modifient pas).';
    return;
  }
  occSkipFeat=null;
  const ids=[];
  byBody.forEach((faces,body)=>{
    const f={id:uid('df'),type:'xdelface',name:delFaceName(faces.length),faces,body,visible:true};
    addFeature(f); // instantané d'annulation + insertion au marqueur temps
    ids.push(f.id);
  });
  try{clearMeasure();}catch(e){}
  const made=ids.map(id=>doc.features.find(x=>x.id===id)).filter(Boolean);
  markDirty();
  delFaceRejeu(made,()=>{
  const bad=made.filter(f=>f._err||(f._m&&f._m.m<f._m.t));
  const n=made.reduce((a,f)=>a+(f.faces||[]).length,0);
  // Calcul parti au worker (21-suppression-face-calcul) : la réponse relance le rejeu.
  if(made.some(f=>f._calc))faceEl.textContent=`Suppression de ${n} face(s) : calcul en cours… La pièce reste affichée sans la suppression, abandon au bout de ${Math.round(DEL_WK_DELAI/1000)} s. Ctrl+Z pour annuler.`;
  else faceEl.textContent=bad.length
    ?'Suppression de face : le noyau n\'a pas pu refermer le solide pour '+bad.length+' fonction(s) — voir ⚠ dans l\'arbre (Ctrl+Z pour annuler).'
    :`${n} face(s) supprimée(s) — les faces voisines ont été prolongées.${lost?` (${lost} face(s) ignorée(s) : hors solide exact)`:''} Ctrl+Z pour annuler.`;
  });
  delNeuf=made.length===1?made[0].id:null;
  if(made.length===1)try{sel={kind:'feature',id:made[0].id};renderProps();}catch(e){}
}
/* V1.7.39 (Fred, 09/12 : « il faut que je puisse valider en sortant de la fonction ») : Valider / Annuler au bas du
   panneau, comme les autres fonctions. Entrée valide ; sortir autrement (autre outil, autre élément) garde la
   suppression ; Annuler ne paraît que sur une suppression qui vient d'être faite. */
let delNeuf=null; // identifiant de la suppression qui vient d'être créée
function delFacePied(p,f){
  const b=document.createElement('div');b.className='pnl-btns';b.style.cssText='justify-content:flex-end;gap:6px;margin-top:8px';
  if(delNeuf===f.id){
    const no=document.createElement('button');no.textContent='✖ Annuler';no.className='delFaceAnnule';no.title='Retirer cette suppression de face';no.onclick=delFaceAnnule;b.appendChild(no);
  }
  const ok=document.createElement('button');ok.className='primary delFaceOk';ok.textContent='✔ Valider';ok.title='Garder cette suppression et fermer (Entrée)';ok.onclick=delFaceValide;b.appendChild(ok);
  p.appendChild(b);
}
function delFaceSelection(){
  return sel&&sel.kind==='feature'?doc.features.find(x=>x&&x.id===sel.id&&x.type==='xdelface')||null:null;
}
function delFaceValide(){
  const f=delFaceSelection();delNeuf=null;sel={kind:null,id:null};
  try{renderTree();renderProps();}catch(e){}
  faceEl.textContent=(f?f.name:'Suppression de face')+(f&&(f._calc||fondEnCours())?' : validée, calcul en cours…':' : validée.');
}
function delFaceAnnule(){
  const id=delNeuf,i=doc.features.findIndex(x=>x&&x.id===id);delNeuf=null;
  sel={kind:null,id:null};
  if(i>=0){docPushUndo('annulation de « '+doc.features[i].name+' »');if(tlMark===id)tlMark=null;doc.features.splice(i,1);markDirty();rebuild();}
  try{renderTree();renderProps();}catch(e){}
  faceEl.textContent='Suppression de face annulée.';
}
window.addEventListener('keydown',e=>{
  if(e.key!=='Enter'||e.defaultPrevented||!delFaceSelection())return;
  const t=e.target;if(t&&(/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(t.tagName)||t.isContentEditable))return;
  try{if(skEdit||mvMode||draftMode||coqueMode||filModeX||filMode||splitMode)return;}catch(err){return;}
  if(typeof asmMode!=='undefined'&&asmMode==='asm')return;
  e.preventDefault();delFaceValide();
});
