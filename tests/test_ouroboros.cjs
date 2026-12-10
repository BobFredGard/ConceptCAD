// V1.7.28 : assemblage ⇄ pièces liées ⇄ dérivées sans boucle (Fred, 09/12, SIRAP-14-000 : « comme l'ouroboros,
// l'assemblage met à jour les pièces qui mettent à jour l'assemblage qui est resauvegardé… »).
// 1. L'empreinte d'une source de dérivée ne voit que son contenu : date, image, vue, sélection, contexte
//    d'assemblage, états passagers (_calc) n'y entrent pas ; une vraie modification, si.
// 2. L'empreinte d'une pièce liée (asmSubtreeSig) ignore les états passagers et l'ordre des propriétés :
//    l'assemblage ne la réécrit plus à chaque enregistrement.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
const {ctx}=loadApp();
const R=vm.runInContext(`(()=>{
  const P=[],KO=[];const att=(ok,m)=>{P.push((ok?'  ✓ ':'  ✗ ')+m);if(!ok)KO.push(m);};
  const base=()=>({features:[{id:'f1',type:'extrude',name:'E1',sketchId:'s1',distance:10,op:'add',visible:true}],
    sketches:[{id:'s1',name:'S1',plane:'XY',points:{},entities:[],constraints:[],dims:[]}],name:'Pièce'});
  const paquet=(d,extra)=>JSON.stringify(Object.assign({app:'ConceptCAD',bundle:1,v:'V1.7.27',at:1,doc:d},extra||{}));
  const d0=base(),s0=derSigDe(paquet(d0));
  att(/^c/.test(s0),'empreinte de contenu');
  // même contenu, enveloppe différente
  const d1=base();d1.view={edges:'on'};d1.sel={kind:null};d1.originVis={XY:true};d1.asmCtx={name:'A'};d1.features[0]._calc=true;
  att(derSigDe(paquet(d1,{at:999,pfin:{x:1},mepg:{ver:'z'}}))===s0,'date, image, vues, sélection, contexte, _calc : même empreinte');
  // ordre des propriétés
  const d2=base();d2.features[0]={visible:true,op:'add',distance:10,sketchId:'s1',name:'E1',type:'extrude',id:'f1'};
  att(derSigDe(paquet(d2))===s0,'ordre des propriétés : même empreinte');
  // vraie modification
  const d3=base();d3.features[0].distance=11;
  att(derSigDe(paquet(d3))!==s0,'distance changée : autre empreinte');
  // ancienne empreinte (texte entier) reconnue
  const t=paquet(d0);
  att(derSigMeme({sig:asmHash(t)},t)&&derSigMeme({sig:s0},paquet(d1)),'ancienne et nouvelle empreintes reconnues');
  att(!derSigMeme({sig:s0},paquet(d3)),'source modifiée : pas la même');
  // pièce liée d'un assemblage
  const L={id:'c1',name:'P',doc:base(),link:{},occ:[]};
  asm={comps:[L],root:'r'};
  const a=asmSubtreeSig(L);
  L.doc.features[0]._calc=true;L.doc.features[0]._rate=1;
  att(asmSubtreeSig(L)===a,'état passager (_calc) : pièce liée pas modifiée');
  L.doc.features[0]=Object.assign({},{visible:true},L.doc.features[0]);
  att(asmSubtreeSig(L)===a,'ordre des propriétés : pièce liée pas modifiée');
  L.doc.features[0].distance=12;
  att(asmSubtreeSig(L)!==a,'vraie modification : pièce liée modifiée');
  asm=null;
  return P.join('\\n')+(KO.length?'\\n*** ÉCHECS : '+KO.length+' ***':'\\n*** TOUT PASSE ***');
})()`,ctx);
console.log(R);
if(/ÉCHECS/.test(R))process.exit(1);
