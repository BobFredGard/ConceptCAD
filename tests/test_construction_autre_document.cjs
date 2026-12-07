// V1.6.26 (Fred, 07/12/2026, MERLIN-44-000 : « après avoir enlevé la pièce 003 son repère persiste »,
// « il a fallu fermer puis réouvrir l'assemblage pour qu'il disparaisse »).
// La construction affichée (repères, plans) est celle du document dessiné par cgDraw. Quand on passe à un
// autre document SANS construction (composant quitté ou retiré, retour à l'assemblage), rien ne la
// redessinait : cgPaintIfNeeded, appelé à chaque image, s'arrêtait à « pas de construction ».
// Ici : un autre document que celui dessiné → redessin (qui vide l'affichage), une seule fois.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
const R=String.raw`
  const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
  const sDraw=cgDraw,sDoc=doc,sGrp=cgGroup,sPD=cgPaintDoc;
  let n=0;
  try{
    cgDraw=function(){n++;cgGroup.children.length=0;};
    const piece={cgeo:[{id:'cg1',kind:'frame'}]},assemblage={cgeo:[]},autre={};
    // la pièce 003 est dessinée avec son repère
    doc=piece;cgGroup={children:[{name:'repère de 003'}]};cgPaintDoc=piece;cgPaintSig=cgSelSig();
    cgPaintIfNeeded();att(n===0,'même document, rien n’a changé : pas de redessin');
    // on la retire : le document courant devient l'assemblage, sans construction
    doc=assemblage;cgPaintIfNeeded();
    att(n===1&&cgGroup.children.length===0,'autre document sans construction : l’affichage est vidé');
    cgPaintIfNeeded();cgPaintIfNeeded();att(n===1,'… une seule fois (pas à chaque image)');
    // autre document sans rien à l'écran ni construction : rien à faire
    doc=autre;cgPaintIfNeeded();att(n===1,'rien d’affiché, rien à dessiner : pas de redessin');
    // retour dans une pièce qui a une construction : dessinée
    doc=piece;cgPaintIfNeeded();att(n===2,'autre document avec construction : dessinée');
    att(/cgPaintDoc=doc/.test(String(sDraw)),'cgDraw note le document dessiné');
  }finally{cgDraw=sDraw;doc=sDoc;cgGroup=sGrp;cgPaintDoc=sPD;}
  return {ATT,OK};
`;
const o=vm.runInContext('(function(){'+R+'})()',ctx);
console.log('=== V1.6.26 : construction d’un composant quitté ou retiré — plus affichée ===');
o.OK.forEach(m=>console.log('  ✓ '+m));
o.ATT.forEach(m=>console.log('  ✗ '+m));
console.log(o.ATT.length?'ÉCHEC : '+o.ATT.length:'OK');
process.exit(o.ATT.length?1:0);
