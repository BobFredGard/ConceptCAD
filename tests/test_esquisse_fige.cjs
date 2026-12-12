// V1.7.59 (Fred, 12/12 : esquisse toute blanche, mais en tirant à la souris sur un arc ou sur les deux droites de
// l'angle, les cercles tangents « bougent très légèrement ») : ce qui est entièrement contraint ne se glisse pas.
const vm=require('vm'),fs=require('fs'),path=require('path');const {loadApp}=require('./appvm.cjs');
let ko=0;const ok=(c,m)=>{if(!c)ko++;console.log((c?'ok   ':'ÉCHEC ')+m);};
const {ctx}=loadApp();
const r=JSON.parse(vm.runInContext(`(()=>{
  const sk={id:'s1',points:{O:{x:0,y:0},c1:{x:0,y:0},c2:{x:20,y:0},a:{x:3,y:0},b:{x:0,y:3}},
    entities:[{id:'k1',t:'circle',pc:'c1',r:5},{id:'k2',t:'circle',pc:'c2',r:4},{id:'l1',t:'line',p1:'a',p2:'b'}],
    constraints:[{id:'f1',type:'fix',p:'c1'}],dims:[{id:'d1',type:'radius',ent:'k1',value:5,chk:1}]};
  const fige=e=>skDragFige(sk,skEntPids(e).filter(p=>p&&sk.points[p]),e);
  return JSON.stringify({k1:fige(sk.entities[0]),k2:fige(sk.entities[1]),l1:fige(sk.entities[2]),pt:skDragFige(sk,['c1']),pt2:skDragFige(sk,['c2'])});})()`,ctx));
console.log('     '+JSON.stringify(r));
ok(r.k1&&r.pt,'cercle blanc (centre fixe, rayon coté) : pas de glisser');
ok(!r.k2&&!r.l1&&!r.pt2,'cercle et droite libres : glisser comme avant');
const src=fs.readFileSync(path.join(__dirname,'..','src','60-trim-et-souris.js'),'utf8');
ok(/if\(skDragFige\(sk,\[pid\]\)\)\{skDragRefus\(sk,\[pid\]\);[^\n]*\n\s*if\(\(nShared>1\|\|coin\)/.test(src),'point saisi : contrôle avant tout glisser');
ok(/const fige0=\(ent\.t==='spline'[^\n]*\n\s*if\(skDragFige\(sk,fige0,ent\)\)\{skDragRefus\(sk,fige0\);[^\n]*\n\s*const comp0=skDragComp/.test(src),'entité saisie (arc, droite…) : contrôle avant tout glisser');
console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');process.exit(ko?1:0);
