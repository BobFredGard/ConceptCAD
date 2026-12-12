// V1.7.61 (Fred, 12/12 : « problème sur la dernière esquisse, cela ne devrait plus arriver ») : une cote de rayon de
// RÉFÉRENCE (grise, posée en sur-contrainte) bloquait quand même le rayon de son arc. Le Ø du cercle de construction
// changé, le bout de l'arc posé dessus ne pouvait plus suivre : esquisse en erreur, contour ouvert, découpe perdue.
const vm=require('vm');const {loadApp}=require('./appvm.cjs');
let ko=0;const ok=(c,m)=>{if(!c)ko++;console.log((c?'ok   ':'ÉCHEC ')+m);};
const {ctx}=loadApp();
const r=JSON.parse(vm.runInContext(`(()=>{
  const sk={id:'s1',points:{O:{x:0,y:0},c:{x:0,y:0},a:{x:10,y:0},b:{x:0,y:10}},
    entities:[{id:'k',t:'circle',pc:'c',r:10,construction:true},{id:'g',t:'arc',pc:'c',pa:'a',pb:'b',r:10,construction:true}],
    constraints:[{id:'f',type:'fix',p:'c'},{id:'o1',type:'oncircle',p:'a',ent:'k'},{id:'o2',type:'oncircle',p:'b',ent:'k'}],
    dims:[{id:'d',type:'diameter',ent:'k',value:20,chk:1},{id:'r',type:'radius',ent:'g',value:10,chk:1,ref:true,refV:2}]};
  const o={libre:!rLocked(sk,sk.entities[1]),pilote:rLocked(sk,sk.entities[0])};
  sk.dims[0].value=25;solveSketch(sk,200);
  o.res=skResid(sk);o.r=sk.entities[1].r;o.ref=skDimMeasure(sk,sk.dims[1]);
  return JSON.stringify(o);})()`,ctx));
console.log('     '+JSON.stringify(r));
ok(r.libre&&r.pilote,'rayon coté en référence : libre ; coté pour de bon : bloqué');
ok(r.res<1e-6&&Math.abs(r.r-12.5)<1e-6,'Ø 20 → 25 : l’arc suit (R '+r.r+'), esquisse résolue');
ok(Math.abs(r.ref-12.5)<1e-6,'la cote de référence mesure le nouveau rayon');
console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');process.exit(ko?1:0);
