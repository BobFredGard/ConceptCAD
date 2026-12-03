// ESQUISSE SUR UN FOND DE DÉCOUPE TRÈS PEU PROFOND : retour de Fred (MERLIN-45-001, 03/12/2026),
// « quand je choisis cette face comme plan d'esquisse, que je l'extrude, le solide est décalé de 0.05 ».
// Le dessus de la plaque (z 7,9) est abaissé de 0,05 par une découpe qui ne passe pas sous l'origine de
// la pièce. L'esquisse cherchait sa face porteuse à l'origine projetée, avec 1 mm de tolérance : le dessus
// d'origine, 0,05 plus haut, était retenu et l'esquisse replacée à 7,9 au rejeu suivant.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
let ko=0;
const A=(c,m)=>{if(!c){ko++;console.log('  ✗ '+m);}else console.log('  ✓ '+m);};
(async()=>{
  const {ctx}=loadApp();
  const body=String.raw`
    const out={};
    const rect=(id,o,x0,y0,x1,y1,extra)=>Object.assign({id,name:id,plane:'FACE',origin:o,axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],visible:false,constraints:[],dims:[],
      points:{a:{x:x0,y:y0},b:{x:x1,y:y0},c:{x:x1,y:y1},d:{x:x0,y:y1}},
      entities:[{id:'e1',t:'line',p1:'a',p2:'b'},{id:'e2',t:'line',p1:'b',p2:'c'},{id:'e3',t:'line',p1:'c',p2:'d'},{id:'e4',t:'line',p1:'d',p2:'a'}]},extra||{});
    const plaque=rect('sk_p',[0,0,0],-30,-15,30,15);
    // découpe de 0,05 sur le coin avant droit : (0,0) n'est pas dessous
    const coin=rect('sk_c',[0,0,7.9],5,-15,30,-2,{at:'ex_p',host:{feat:'ex_p',tag:'TOP',x:0,y:0,name:'Face 1'}});
    doc.sketches=[plaque,coin];doc.cgeo=[];doc.bodies=[];tlMark=null;
    doc.features=[
      {id:'ex_p',type:'extrude',name:'Plaque',sketchId:'sk_p',distance:7.9,op:'add',visible:true},
      {id:'ex_c',type:'extrude',name:'Découpe 0,05',sketchId:'sk_c',distance:-0.05,op:'cut',visible:true}];
    const n=new THREE.Vector3(0,0,1),clic=new THREE.Vector3(20,-8,7.85);
    // origine = repère de la pièce projeté sur le plan cliqué (skFacePlacement)
    const origine=n.clone().multiplyScalar(n.dot(clic));
    const h=findHostOnPlane(origine,n,[clic],2);
    out.hote=h&&{feat:h.feat.id,tag:h.tag,x:h.x,y:h.y};
    const esq={id:'sk_n',name:'Nouvelle',plane:'FACE',origin:[0,0,7.85],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],visible:true,constraints:[],dims:[],points:{},entities:[],at:'ex_c',
      host:h?hostFields(h,'Face 9'):null};
    doc.sketches.push(esq);
    resolveAllSketchHosts();out.z=esq.origin[2];out.xy=[esq.origin[0],esq.origin[1]];
    // la découpe passe à 0,2 : l'esquisse suit le fond
    doc.features[1].distance=-0.2;resolveAllSketchHosts();out.z2=esq.origin[2];
    doc.features[1].distance=-0.05;resolveAllSketchHosts();
    // un clic sur le dessus resté à 7,9 garde le dessus de la plaque
    const h2=findHostOnPlane(new THREE.Vector3(0,0,7.9),n,[new THREE.Vector3(-20,5,7.9)],2);
    out.dessus=h2&&{feat:h2.feat.id,tag:h2.tag};
    // plan sans face exacte (à 0,3 du dessus) : la tolérance d'avant reste le repli
    const h3=findHostOnPlane(new THREE.Vector3(0,0,7.6),n,[new THREE.Vector3(-20,5,7.6)],2);
    out.repli=h3&&{feat:h3.feat.id,tag:h3.tag};
    // ancienne esquisse sans hôte posée à 7,85 (migration) : accrochée au fond, pas au dessus
    const vieille={id:'sk_v',name:'Vieille',plane:'FACE',origin:[0,0,7.85],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],visible:true,constraints:[],dims:[],at:'ex_c',
      points:{a:{x:15,y:-10},b:{x:20,y:-10}},entities:[{id:'e1',t:'line',p1:'a',p2:'b'}]};
    doc.sketches.push(vieille);resolveAllSketchHosts();
    out.vieille={feat:vieille.host&&vieille.host.feat,z:vieille.origin[2]};
    return out;`;
  const o=await vm.runInContext('(async()=>{'+body+'})()',ctx);
  const z=(a,b)=>Math.abs(a-b)<1e-6;
  console.log('=== Esquisse sur le fond d’une découpe de 0,05 ===');
  A(o.hote&&o.hote.feat==='ex_c'&&o.hote.tag==='BOTTOM','porteuse = fond de la découpe, pas le dessus d’origine : '+JSON.stringify(o.hote));
  A(z(o.z,7.85),'au rejeu l’esquisse reste à 7,85 (avant : 7,9) : z='+o.z);
  A(z(o.xy[0],0)&&z(o.xy[1],0),'origine = repère de la pièce projeté : '+JSON.stringify(o.xy));
  A(z(o.z2,7.7),'découpe portée à 0,2 : l’esquisse suit le fond, z='+o.z2);
  A(o.dessus&&o.dessus.feat==='ex_p'&&o.dessus.tag==='TOP','clic sur le dessus resté à 7,9 : la plaque porte : '+JSON.stringify(o.dessus));
  A(o.repli&&o.repli.feat==='ex_p','sans face exacte, la tolérance de 1 mm reste le repli : '+JSON.stringify(o.repli));
  A(o.vieille.feat==='ex_c'&&z(o.vieille.z,7.85),'esquisse ancienne sans hôte : accrochée au fond, sans bouger : '+JSON.stringify(o.vieille));
  console.log(ko?'ÉCHEC : '+ko:'OK');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
