// V1.6.22 (Fred, 07/12/2026, MERLIN-45-000 : « des mises au ralenti pas cool », « après modifications, entrée
// sortie d'un composant », « ce fichier lague avec un bandeau vert qui se déplace tout en haut »).
// Une extrusion « jusqu'à une face » de la MÊME pièce relit sa profondeur sur les corps affichés
// (resolveExtrudeUpto). Au retour dans un composant, les corps encore affichés sont ceux du composant
// qu'on quitte, avec les mêmes id (« b1 ») : la profondeur était relue sur la pièce voisine — fausse,
// différente à chaque passage (−1,05 / −8,35 / −3,4 sur MERLIN-45-001). La pièce paraissait modifiée,
// les composants appuyés dessus étaient rejoués, puis elle de nouveau : 24 s figées par modification.
// Ici : les corps d'un autre document ne sont plus lus ; ceux du document courant le sont toujours.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
const R=String.raw`
  const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
  docResetEmpty();
  const sk={id:'sk1',name:'Esquisse 1',plane:'XY',visible:true,origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:{},entities:[],constraints:[],dims:[],seq:1};
  doc.sketches.push(sk);
  doc.features.push({id:'ex1',type:'extrude',name:'Socle',sketchId:'sk1',distance:5,op:'add',visible:true,body:'b1'});
  const f={id:'ex2',type:'extrude',name:'Découpe',sketchId:'sk1',distance:-1.05,op:'cut',visible:true,body:'b1',
    upto:{ex:'ex1',side:-1,faceId:{fi:0,bid:'b1'}}};
  doc.features.push(f);
  // remplaçants des lectures de maillage (le THREE du banc est factice) : normale et point du triangle 0
  const sFN=faceNormalWorld;
  const corps=(z)=>({id:'b1',kind:'body',mesh:{geometry:{index:null,attributes:{position:{count:3,getX(){return 0;},getY(){return 0;},getZ(){return z;}}}},updateMatrixWorld(){}}});
  faceNormalWorld=function(){return {x:0,y:0,z:1};};
  try{
    // 1. corps du document courant : la profondeur est relue (face à Z = −1,05)
    bodies=[corps(-1.05)];bodiesDoc=doc;f.distance=-9;
    resolveExtrudeUpto(f);
    att(Math.abs(f.distance+1.05)<1e-9,'corps de la pièce courante : profondeur relue sur sa face ('+f.distance+')');
    // 2. corps d'un AUTRE document (composant qu'on quitte, même id « b1 », face à Z = −8,35)
    bodies=[corps(-8.35)];bodiesDoc={autre:1};
    const r=resolveExtrudeUpto(f);
    att(r===false&&Math.abs(f.distance+1.05)<1e-9&&!f.upto.err,'corps d’un autre composant : pas lus, profondeur gardée ('+f.distance+')');
    // 3. plusieurs passages : toujours la même valeur (avant : une valeur par pièce voisine)
    const vues=new Set();[-8.35,-3.4,-8.35].forEach(z=>{bodies=[corps(z)];bodiesDoc={autre:z};resolveExtrudeUpto(f);vues.add(f.distance);});
    att(vues.size===1&&vues.has(-1.05),'trois retours depuis trois pièces voisines : une seule profondeur');
    // 4. même empreinte du document d'un passage à l'autre → les composants appuyés dessus ne sont pas relancés
    const h1=docHashOf(doc);bodies=[corps(-8.35)];bodiesDoc={autre:2};rebuildHotes();
    att(docHashOf(doc)===h1,'retour dans le composant : le document garde la même empreinte');
    // 5. corps de nouveau ceux du document (fin de rejeu) : la lecture reprend
    bodies=[corps(-2.5)];bodiesDoc=doc;resolveExtrudeUpto(f);
    att(Math.abs(f.distance+2.5)<1e-9,'après le rejeu de la pièce : la profondeur suit de nouveau sa face ('+f.distance+')');
    // 6. aucun rejeu encore (bodiesDoc nul, ouverture) : comportement d'avant
    bodies=[corps(-4)];bodiesDoc=null;resolveExtrudeUpto(f);
    att(Math.abs(f.distance+4)<1e-9,'pas encore de rejeu : lecture comme avant');
  }finally{faceNormalWorld=sFN;bodies=[];bodiesDoc=null;}
  att(/bodiesDoc=doc;/.test(String(buildDone)),'fin de rejeu : les corps affichés sont rattachés au document');
  return {ATT,OK};
`;
const o=vm.runInContext('(function(){'+R+'})()',ctx);
console.log('=== V1.6.22 : « jusqu’à une face » — pas lue sur le composant voisin ===');
o.OK.forEach(m=>console.log('  ✓ '+m));
o.ATT.forEach(m=>console.log('  ✗ '+m));
console.log(o.ATT.length?'ÉCHEC : '+o.ATT.length:'OK');
process.exit(o.ATT.length?1:0);
