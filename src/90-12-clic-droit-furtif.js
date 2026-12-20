/* ---------- clic droit furtif dans la vue 3D (V1.8.2, demande de Fred) ----------
   Un clic droit COURT (relâché en moins de 0,35 s, sans bouger la souris) :
     · une fonction ouverte attend sa validation (panneau avec ✔ Appliquer / ✔ Créer /
       ✔ Enregistrer / ✔ Valider / OK) → elle est validée, comme par un clic sur ce bouton ;
     · hors fonction → la dernière fonction utilisée est relancée (Extrusion, Congé, Perçage,
       plan de construction…), comme par un clic sur son bouton.
   Le clic droit TENU garde le menu contextuel, de même que le clic droit furtif quand il n'y a
   rien à valider ni de fonction déjà utilisée. Le clic droit glissé reste le déplacement de la
   vue ; les menus synthétisés au doigt (99-mobile) ne sont pas concernés. L'esquisse garde ses
   propres usages du clic droit (fin de polyligne, de spline, menu des cotes). */
const RC_FURTIF_MS=350;
const RC_OK_RE=/^(?:[✔✓]\s*)?(?:OK|Appliquer|Créer|Enregistrer|Valider|Combiner)(?:\s|$)/;
// boutons de la barre qui lancent une fonction (les thèmes et les raccourcis passent par eux : b.click())
const RC_FONCTIONS=['btnSketch','btnSketch3d','btnExtrude','btnRevolve','btnSweep','btnLoft','btnMaille','btnHole','btnHoleNorm','btnKeyway','btnOring',
  'btnBody','btnBodyCopy','btnFillet','btnChamfer','btnMoveFace','btnDraft','btnCoque','btnTole','btnThread','btnSplit',
  'btnRepeat','btnCombine','btnBodyMove','btnBodyScale','btnBodyMirror'];
let rcDerniere=null; // {id} bouton de fonction, ou {cg:kind} géométrie de construction (cgStart, 79)
const rcEtat={bas:false,t0:0,t1:0,attente:null};
function rcNoter(x){rcDerniere=x;}
document.addEventListener('click',e=>{
  try{const b=e.target&&e.target.closest&&e.target.closest('button');
    if(b&&b.id&&RC_FONCTIONS.indexOf(b.id)>=0)rcNoter({id:b.id});}catch(err){}
},true);
/* bouton de validation de la fonction ouverte (panneau #props), sinon null */
function rcBoutonValider(){
  const P=$('props');if(!P)return null;
  // le panneau peut être caché (écran étroit, panneau replié) : son contenu reste celui de la fonction ouverte
  const bs=Array.from(P.querySelectorAll('button.primary')).filter(b=>!b.disabled&&b.style.display!=='none'&&RC_OK_RE.test((b.textContent||'').trim()));
  return bs.find(b=>b.closest('.pnl-btns'))||bs[0]||null;
}
/* une fonction ou une saisie dans la vue est en cours : rien à relancer */
function rcEnFonction(){
  try{if(typeof docUndoBusy==='function'&&docUndoBusy())return true;}catch(e){}
  try{
    return !!(e3Mode||(typeof holeFacePick!=='undefined'&&holeFacePick)||(typeof threadPick!=='undefined'&&threadPick)||
      (typeof hnPick!=='undefined'&&hnPick)||(typeof bmPick!=='undefined'&&bmPick)||(typeof c3Tool!=='undefined'&&c3Tool)||
      (typeof parMesPick!=='undefined'&&parMesPick)||(typeof pgPick!=='undefined'&&pgPick)||(typeof lgPick!=='undefined'&&lgPick)||
      (typeof extPickFace!=='undefined'&&extPickFace)||(typeof faoPlanePick!=='undefined'&&faoPlanePick)||
      (typeof faoZPlanePick!=='undefined'&&faoZPlanePick)||(typeof faoFramePick!=='undefined'&&faoFramePick)||
      (typeof faoFacingDirPick!=='undefined'&&faoFacingDirPick)||(typeof faoFacePick!=='undefined'&&faoFacePick)||
      (typeof faoHolePick!=='undefined'&&faoHolePick));
  }catch(e){return false;}
}
function rcNom(){
  if(!rcDerniere)return '';
  try{if(rcDerniere.cg)return CG_KINDS[rcDerniere.cg].lab;}catch(e){}
  const b=$(rcDerniere.id);const t=b&&(b.title||b.textContent)||rcDerniere.id;
  return String(t).split(/\s[—(:]|\s*\(/)[0].trim();
}
/* relance la dernière fonction utilisée ; false si rien à relancer ici */
function rcRelancer(){
  if(!rcDerniere||rcEnFonction())return false;
  try{if(asmMode==='asm')return false;}catch(e){}
  try{if(typeof viewFaoActive==='function'&&viewFaoActive())return false;}catch(e){}
  if(rcDerniere.cg){
    if(typeof cgStart!=='function')return false;
    cgStart(rcDerniere.cg);return true;
  }
  const b=$(rcDerniere.id);if(!b||b.disabled)return false;
  b.click();
  try{const t=faceEl.textContent;faceEl.textContent='↻ '+rcNom()+' (clic droit)'+(t?' — '+t:'');}catch(e){}
  return true;
}
function rcAgir(){
  const ok=rcBoutonValider();
  if(ok){ok.click();return true;}
  return rcRelancer();
}
/* appelé par le menu contextuel de la vue (90-10) : true = clic furtif traité, pas de menu */
function rcClicDroit(e,menu){
  if(e.isTrusted===false)return false; // appui long au doigt (99-mobile) : le menu, toujours
  if(rcEtat.bas){ // bouton encore enfoncé (Mac : le menu arrive à l'appui) → on décide au relâcher
    e.preventDefault();rcEtat.attente={e,menu};return true;
  }
  const dt=rcEtat.t1-rcEtat.t0;
  if(!(rcEtat.t0&&rcEtat.t1&&dt>=0&&dt<RC_FURTIF_MS))return false;
  rcEtat.t0=rcEtat.t1=0;
  if(!rcAgir())return false;
  e.preventDefault();try{hideCtx();}catch(err){}
  return true;
}
function rcBrancher(el){
  el.addEventListener('pointerdown',e=>{
    if(e.button!==2||e.pointerType==='touch')return;
    rcEtat.bas=true;rcEtat.t0=performance.now();rcEtat.t1=0;rcEtat.attente=null;rcEtat.x=e.clientX;rcEtat.y=e.clientY;
  });
  const fin=e=>{
    if(!rcEtat.bas||(e.type==='pointerup'&&e.button!==2))return;
    rcEtat.bas=false;rcEtat.t1=performance.now();
    const A=rcEtat.attente;rcEtat.attente=null;if(!A)return;
    if(e.type!=='pointerup'||Math.hypot(e.clientX-rcEtat.x,e.clientY-rcEtat.y)>6)return; // glissé = déplacement de la vue
    const furtif=rcEtat.t1-rcEtat.t0<RC_FURTIF_MS;
    rcEtat.t0=rcEtat.t1=0;
    setTimeout(()=>{if(!(furtif&&rcAgir()))A.menu(A.e);},0);
  };
  window.addEventListener('pointerup',fin,true);
  window.addEventListener('pointercancel',fin,true);
}
