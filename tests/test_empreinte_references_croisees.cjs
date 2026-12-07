// V1.6.24 (Fred, 07/12/2026, MERLIN-44-000 : « l'écran lague toujours », « tu vois la lumière verte là haut »,
// « dès que j'enlève la 003, tout redevient normal »).
// Une arête projetée d'un autre composant garde sa « dernière lecture » (e.ext.sig : repère de l'instance
// visée + empreinte de son composant). Cette lecture entrait dans l'empreinte du document : deux pièces qui
// se regardent l'une l'autre (001 projette une arête de 002, 002 une arête de 001) changeaient chacune
// d'empreinte en notant celle de l'autre → asmExtStale ne se vidait jamais, un rejeu toutes les 2 s, sans fin.
// Ici : la dernière lecture (sig d'une référence portant un chemin d'instance) n'entre plus dans l'empreinte ;
// tout le reste (chemin visé, cotes, signature d'un STEP dérivé) y entre toujours.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
const R=String.raw`
  const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
  const piece=(autre)=>({name:'P',sketches:[{id:'sk1',name:'Esquisse 1',plane:'XY',visible:true,origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],
      points:{p1:{x:0,y:0},p2:{x:10,y:0}},
      entities:[{id:'e1',t:'line',p1:'p1',p2:'p2',proj:true,srcMid:[5,0,0],ext:{ctx:['ocA'],path:[autre],sig:'0,0,0|1,0,0|0,1,0|0,0,1|aaa_10'}}],
      constraints:[],dims:[],seq:3}],
    features:[{id:'ex1',type:'extrude',name:'Bloc',sketchId:'sk1',distance:5,op:'add',visible:true,body:'b1',
      upto:{refs:[{k:'xf',ctx:['ocA'],path:[autre],ref:{i:1},name:'Face',sig:'s0'}]}}],
    cgeo:[{id:'cg1',type:'plane',how:'ref',name:'Plan 1',refs:[{k:'xe',ctx:['ocA'],path:[autre],sub:'edge',pos:[0,0,0],len:10,sig:'s0'}]}],tint:0});
  // 1. la dernière lecture change : même empreinte
  const d=piece('ocB'),h0=docHashOf(d);
  d.sketches[0].entities[0].ext.sig='0,0,0|1,0,0|0,1,0|0,0,1|bbb_12';
  att(docHashOf(d)===h0,'arête projetée d’un autre composant : sa dernière lecture ne change pas l’empreinte');
  d.features[0].upto.refs[0].sig='s1';d.cgeo[0].refs[0].sig='s1';
  att(docHashOf(d)===h0,'référence « jusqu’à » et élément de construction : idem');
  att(docHashSrc(d).indexOf('bbb_12')<0&&docHashSrc(d).indexOf('"s1"')<0,'le texte dont on prend l’empreinte ne contient plus ces lectures');
  // 2. ce qui compte y entre toujours
  d.sketches[0].entities[0].ext.path=['ocC'];
  const h1=docHashOf(d);att(h1!==h0,'autre instance visée : empreinte différente');
  d.features[0].distance=6;att(docHashOf(d)!==h1,'cote modifiée : empreinte différente');
  const s={name:'S',sketches:[],features:[{id:'im1',type:'import',derive:{lk:'dv1'},src:{fmt:'step',key:'k',size:3,file:'a.step',sig:'abc'}}],tint:0};
  const hs=docHashOf(s);s.features[0].src.sig='abd';
  att(docHashOf(s)!==hs,'signature d’un STEP dérivé (pas une référence d’instance) : toujours dans l’empreinte');
  // 3. deux pièces qui se regardent : la ronde s'arrête (chacune note l'empreinte de l'autre)
  const A=piece('ocB'),B=piece('ocA');let tours=0,hA=docHashOf(A),hB=docHashOf(B);
  for(;tours<20;tours++){
    const sA='F|'+hB,sB='F|'+hA;
    if(A.sketches[0].entities[0].ext.sig===sA&&B.sketches[0].entities[0].ext.sig===sB)break;
    A.sketches[0].entities[0].ext.sig=sA;hA=docHashOf(A);
    B.sketches[0].entities[0].ext.sig='F|'+hA;hB=docHashOf(B);
  }
  att(tours<=2,'deux pièces qui se projettent l’une l’autre : stables après '+tours+' tour(s)');
  return {ATT,OK};
`;
const o=vm.runInContext('(function(){'+R+'})()',ctx);
console.log('=== V1.6.24 : empreinte d’une pièce — sans la dernière lecture des références à d’autres composants ===');
o.OK.forEach(m=>console.log('  ✓ '+m));
o.ATT.forEach(m=>console.log('  ✗ '+m));
console.log(o.ATT.length?'ÉCHEC : '+o.ATT.length:'OK');
process.exit(o.ATT.length?1:0);
