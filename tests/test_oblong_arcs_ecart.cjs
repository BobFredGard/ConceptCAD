// V1.7.59 (Fred, 12/12 : « impossible de faire une extrusion de la zone oblong circulaire ») : quatre arcs bout à
// bout dont les contraintes se contredisent de 0,0002 mm (bouts arrondis R2,0002 entre des arcs R6 et R10 centrés
// à 8 mm). Chaque arc posait le point commun sur son propre cercle : contour refusé par le noyau. Dernier essai :
// arcs par les points de l'esquisse — contour fermé, solide valide, volume juste.
const vm=require('vm');const {loadApp}=require('./appvm.cjs');
let ko=0;const ok=(c,m)=>{if(!c)ko++;console.log((c?'ok   ':'ÉCHEC ')+m);};
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  const r=JSON.parse(vm.runInContext(`(()=>{
    const o={};
    const sk={id:'s1',name:'Esquisse',plane:'XY',visible:true,points:{O:{x:0,y:0},c:{x:0,y:0},a0:{x:10,y:0},b0:{x:6,y:0},a1:{x:0,y:10},b1:{x:0,y:6},m0:{x:8,y:0},m1:{x:0,y:8}},
      entities:[{id:'g',t:'arc',pc:'c',r:10,pa:'a0',pb:'a1'},{id:'p',t:'arc',pc:'c',r:6,pa:'b0',pb:'b1'},
        {id:'k0',t:'arc',pc:'m0',r:2.0002,pa:'b0',pb:'a0'},{id:'k1',t:'arc',pc:'m1',r:2.0002,pa:'a1',pb:'b1'}],constraints:[],dims:[]};
    doc.sketches=[sk];doc.features=[];
    const f={id:'f1',type:'extrude',sketchId:'s1',distance:5,dir:1,mode:'new',visible:true};
    try{const x=occShapeOfExtrude(f),sh=x.shape||x;const g=new occt.GProp_GProps_1();occt.BRepGProp.VolumeProperties_1(sh,g,false,false,false);
      o.vol=g.Mass();o.valide=occSolideValide(sh);}catch(e){o.err=e.message;}
    return JSON.stringify(o);})()`,ctx));
  console.log('     '+JSON.stringify(r));
  const att=(Math.PI/4*(100-36)+Math.PI*4)*5;
  ok(!r.err,'contour accepté (arcs qui ne se rejoignent pas tout à fait)');
  ok(r.valide&&Math.abs(r.vol-att)<0.05,'solide valide, volume '+(r.vol||0).toFixed(3)+' (attendu '+att.toFixed(3)+')');
  console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
