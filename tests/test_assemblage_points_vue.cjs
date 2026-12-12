// V1.7.60 (Fred : « quand on assemble des pièces entre elles, pas la peine de faire apparaître toutes les faces dans
// le bandeau de droite car on sélectionne le point souhaité dans la fenêtre 3D. Grossis légèrement ces points ») :
// panneau Aligner sans un bouton par point d'accroche ; points de 5 px (3 avant), cliquables à 12 px (9 avant).
const vm=require('vm');const {loadApp}=require('./appvm.cjs');
let ko=0;const ok=(c,m)=>{if(!c)ko++;console.log((c?'ok   ':'ÉCHEC ')+m);};
const {ctx}=loadApp();
const r=JSON.parse(vm.runInContext(`(()=>{
  asmOcc=()=>({id:'o1',name:'Vis:1',comp:'c1'});asmFramesUnder=()=>[{name:'Origine de Vis',rel:{path:[],cg:null}}];asmSnapFaceName=()=>'Face 3';
  asmAlign={occ:'o1',face:{side:'src',F:{},items:[{name:'centre'},{name:'nord'},{name:'sud'}]},off:[0,0,0]};
  const p=document.createElement('div');asmAlignProps(p);
  const tout=(n,o)=>{(n.children||n.childNodes||[]).forEach(c=>{o.push(c);tout(c,o);});return o;};
  const L=tout(p,[]),txt=L.map(n=>n.textContent||'');
  return JSON.stringify({boutons:L.filter(n=>/centre|nord|sud/.test(n.textContent||'')&&String(n.tagName||'').toUpperCase()==='BUTTON').length,
    note:txt.some(t=>/3 points, cliquez-en un dans la vue/.test(t)),repere:L.some(n=>/Origine de Vis/.test(n.textContent||'')),px:ASM_SNAP_PX,pick:ASM_SNAP_PICK_PX});})()`,ctx));
console.log('     '+JSON.stringify(r));
ok(r.boutons===0&&r.note,'plus de bouton par point d’accroche, une ligne qui renvoie à la vue');
ok(r.repere,'repères (origine…) toujours proposés dans le panneau');
ok(r.px===5&&r.pick===12,'points de 5 px, cliquables à 12 px');
console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');process.exit(ko?1:0);
