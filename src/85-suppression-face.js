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

let delEnCoursFaces=[]; // leurs faces sur la pièce affichée (le rouge)
let delEnCours=[]; // suppressions lancées, pas encore visibles à l'écran
function delEnCoursMontre(S){
  // V1.7.53 : faces en cours de suppression allumées en rouge jusqu'au résultat. La pièce reste affichée sans la
  // suppression pendant le calcul (V1.7.50) : rien ne le disait, les faces semblaient oubliées et étaient reprises.
  delEnCoursCache();
  const g=new THREE.Group();g.name='delEnCours';scene.add(g);
  S.forEach(s=>{try{highlightTris(s.mesh,faceTrisFor(s.mesh,s.faceIndex),0xff453a,0.7,g);}catch(e){}});
}
function delEnCoursCache(fin){
  if(fin)delEnCoursFaces=[];
  const g=scene.getObjectByName('delEnCours');if(!g)return;
  g.traverse(o=>{try{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();}catch(e){}});
  scene.remove(g);
}
// Faces sélectionnées pendant qu'un calcul de fond tourne : reprises sur la pièce redessinée (avant : perdues)
function delSelCles(mesh){
  const G=mesh&&mesh.geometry&&mesh.geometry.userData&&mesh.geometry.userData.occGroups,P=mesh&&mesh.geometry&&mesh.geometry.attributes&&mesh.geometry.attributes.position;
  if(!G||!P||!P.array)return null;
  return G.map(g=>{
    const lo=[1e18,1e18,1e18],hi=[-1e18,-1e18,-1e18];
    for(let i=g.start*9;i<(g.start+g.count)*9;i++){const v=P.array[i],k=i%3;if(v<lo[k])lo[k]=v;if(v>hi[k])hi[k]=v;}
    return{g,b:lo.concat(hi)};
  });
}
function delSelPhoto(){
  try{
    if(!selFaces||!selFaces.length)return null;
    const memo=new Map(),R=[];
    selFaces.forEach(s=>{
      const bd=bodies.find(b=>b.mesh===s.mesh);if(!bd||bd.kind!=='body')return;
      if(!memo.has(s.mesh))memo.set(s.mesh,delSelCles(s.mesh));
      const c=(memo.get(s.mesh)||[]).find(x=>s.faceIndex>=x.g.start&&s.faceIndex<x.g.start+x.g.count);
      if(c)R.push({id:bd.id,b:c.b,s});
    });
    return R.length?R:null;
  }catch(e){return null;}
}
function delSelRemettre(R){
  if(!R||(selFaces&&selFaces.length))return;
  try{
    const memo=new Map(),S=[];
    R.forEach(r=>{
      const bd=bodies.find(b=>b.id===r.id&&b.kind==='body'&&b.mesh);if(!bd)return;
      if(!memo.has(bd))memo.set(bd,delSelCles(bd.mesh)||[]);
      const c=memo.get(bd).find(x=>x.b.every((v,k)=>Math.abs(v-r.b[k])<0.05));
      if(c&&!S.some(s=>s.mesh===bd.mesh&&s.faceIndex===c.g.start))S.push(Object.assign({},r.s,{mesh:bd.mesh,faceIndex:c.g.start}));
    });
    if(S.length){selFaces=S;faceSelRedessine(false);}
  }catch(e){}
}
function delFaceRejeu(L,dire){
  // V1.7.50 (Fred, 11/12 : « lags de l'écran à la validation ») : la pièce n'est redessinée qu'UNE fois, quand le
  // résultat est là. Avant : redessinée tout de suite sans la suppression (1 à 2 s figées pour la même image), puis à
  // la réponse. Le recalcul de fond (31) attend le worker ; sans lui (petit calcul, bancs) : immédiat, comme avant.
  // L : fonctions concernées ; dire() : message final
  delEnCours.push(...L);
  const d=()=>{delEnCours=delEnCours.filter(f=>!L.includes(f));if(!delEnCours.length)delEnCoursCache(true);if(L.some(f=>doc.features.includes(f)))try{dire();}catch(e){}};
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
  let lost=0,enCours=0;
  const prises=[];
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
    // déjà en cours de suppression (pièce pas encore redessinée) : pas une deuxième fois
    if(delEnCours.some(f=>doc.features.includes(f)&&f.body===hit.bd.bodyId&&(f.faces||[]).some(r=>delRefMeme(r,ref)))){enCours++;continue;}
    prises.push({mesh:s.mesh,faceIndex:s.faceIndex});
    if(!byBody.has(hit.bd.bodyId))byBody.set(hit.bd.bodyId,[]);
    byBody.get(hit.bd.bodyId).push(ref);
  }
  if(!byBody.size&&enCours){faceEl.textContent=enCours+' face(s) déjà en cours de suppression : la pièce sera redessinée à la fin du calcul.';return;}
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
  delEnCoursMontre(prises.concat(delEnCoursFaces));delEnCoursFaces.push(...prises);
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
