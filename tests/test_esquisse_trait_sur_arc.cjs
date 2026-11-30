// V1.3.10 : un trait qui s'arrête SUR un arc (projeté ou non) n'est pas tangent à cet arc.
// Fred, 30/11, MERLIN-39-001, Esquisse 12 : « les éléments partaient de travers […] presque à chaque fois
// qu'il y a des entités projetées ». Le trait vertical posé sur l'arc projeté R4,2 recevait ⦾ (l'inférence
// mesurait la distance du centre au SEGMENT, toujours égale à R quand le bout est sur le cercle) : la
// résolution le poussait sur la tangente (1,9 mm), le trait précédent s'étirait, les cotes suivantes partaient.
// Souris simulée, DOM / THREE stubbés, sans OCCT. Contrôles :
//  A. polyligne (2,9 ; 31) → (5,5 ; 31) → bout sur l'arc projeté : pas de ⦾, rien ne bouge, bout posé sur l'arc ;
//  B. cotes sur le contour encore ouvert (entraxe 2 avec la projetée, distance 14) : seuls les points concernés bougent ;
//  C. un trait qui frôle vraiment le cercle (pied du centre dans le trait) reste tangent (⦾ inféré).
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
function inVm(){
  const out={fails:[],log:[]};const A=(c,m)=>{if(!c)out.fails.push(m);else out.log.push(m);};
  const sec=(nm,fn)=>{try{fn();}catch(e){out.fails.push(nm+' : exception '+(e&&e.message)+' @ '+String(e&&e.stack).split('\n')[1]);}};
  confirm=function(){return true;};alert=function(){};prompt=function(){return null;};
  const C=(wx,wy)=>{const r=svg.getBoundingClientRect();const p=w2s(wx,wy);return [r.left+p[0],r.top+p[1]];};
  const ev=(t,x,y,ex)=>{const r=Object.assign({type:t,button:0,buttons:0,shiftKey:false,ctrlKey:false,altKey:false,metaKey:false,detail:1,pointerId:1,preventDefault(){},stopPropagation(){}},ex||{});r.clientX=x;r.clientY=y;return r;};
  const pmove=(x,y)=>{const p=C(x,y);svg.dispatchEvent(ev('pointermove',p[0],p[1]));};
  const pdown=(x,y)=>{const p=C(x,y);svg.dispatchEvent(ev('pointerdown',p[0],p[1],{button:0,buttons:1}));};
  const pup=(x,y)=>{const p=C(x,y);svg.dispatchEvent(ev('pointerup',p[0],p[1]));};
  const click=(x,y)=>{pmove(x,y);pdown(x,y);pup(x,y);};
  const f=n=>(+n).toFixed(3);
  // projetées de l'Esquisse 12 : bas (e3), arc R4,2 (e12, construction), flanc vertical x=2,9 (e16) — toutes fixes
  const mk=()=>{const sk={id:'s12',name:'Esquisse 12',plane:'XY',origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],seq:100,visible:true,
    points:{p1:{x:3.225,y:16.15},p2:{x:2.9,y:16.15},p6:{x:3.225,y:11.95},p7:{x:7.425,y:11.95},p8:{x:3.225,y:16.15},p14:{x:2.9,y:16.15},p15:{x:2.9,y:32.05}},
    entities:[{id:'e3',t:'line',p1:'p1',p2:'p2',proj:true},{id:'e12',t:'arc',pc:'p6',pa:'p7',pb:'p8',r:4.2,proj:true,construction:true},{id:'e16',t:'line',p1:'p14',p2:'p15',proj:true,construction:true}],
    constraints:['p1','p2','p6','p7','p8','p14','p15'].map((p,i)=>({id:'f'+i,type:'fix',p})).concat([{id:'fe',type:'fix',ent:'e12'}]),dims:[]};
    doc.sketches=[sk];doc.features=[];openSketch('s12');try{$('skSnap').checked=false;}catch(e){}skTool='line';return skEdit;};
  const snap=sk=>{const o={};for(const k in sk.points)o[k]=[sk.points[k].x,sk.points[k].y];return o;};
  const moved=(sk,a)=>{const m={};for(const k in sk.points){const q=a[k];if(q){const d=Math.hypot(sk.points[k].x-q[0],sk.points[k].y-q[1]);if(d>1e-4)m[k]=d;}}return m;};
  const userLines=sk=>sk.entities.filter(e=>e.t==='line'&&!e.proj);
  sec('A',()=>{
    const sk=mk();
    click(2.9,31);pmove(4,31);click(5.5,31);
    const yArc=11.95+Math.sqrt(4.2*4.2-(5.5-3.225)**2);
    pmove(5.5,22);pmove(5.5,yArc);
    A(!(skInfer&&skInfer.tan),'A. bout du trait vertical sur l’arc : pas de ⦾ inféré ('+JSON.stringify(skInfer)+')');
    const a=snap(sk);pdown(5.5,yArc);pup(5.5,yArc);skCancelDraft();
    const L=userLines(sk);A(L.length===2,'A. deux traits tracés ('+L.length+')');
    const V=L[1];
    A(!sk.constraints.some(c=>c.type==='tangent'),'A. aucune contrainte de tangence posée');
    const mv=moved(sk,a);A(!Object.keys(mv).length,'A. rien ne bouge à la pose du bout ('+JSON.stringify(mv)+')');
    const Q=sk.points[V.p2];A(Math.abs(Q.x-5.5)<1e-6&&Math.abs(Math.hypot(Q.x-3.225,Q.y-11.95)-4.2)<1e-6,'A. bout posé sur l’arc en x=5,5 ('+f(Q.x)+','+f(Q.y)+')');
    A(sk.constraints.some(c=>c.type==='oncircle'&&c.p===V.p2&&c.ent==='e12'),'A. bout épinglé sur l’arc (point sur cercle)');
    // B. cotes sur le contour ouvert
    const H=L[0];
    let b=snap(sk);sk.dims.push({id:skNewEid(sk),type:'gap',a:V.id,b:'e16',value:+lineGap(sk,V,entById(sk,'e16')).toFixed(2),ox:0,oy:0});afterEdit();
    A(!Object.keys(moved(sk,b)).length,'B. entraxe posé à sa mesure : rien ne bouge');
    const d1=sk.dims[sk.dims.length-1];A(!d1.ref,'B. entraxe pilotant (la ligne n’est pas tenue par une fausse tangence)');
    b=snap(sk);skPushUndo();d1.value=2;skSolveOrRevert(sk,'Cote');
    let mv2=moved(sk,b);A(Object.keys(mv2).every(k=>k===V.p1||k===V.p2)&&Math.abs(sk.points[V.p1].x-4.9)<1e-6,'B. entraxe 2 : seul le trait vertical se décale, à x=4,9 ('+JSON.stringify(mv2)+')');
    b=snap(sk);sk.dims.push({id:skNewEid(sk),type:'distline',line:H.id,p:'p14',value:14.85,orient:'h',ox:0,oy:0});afterEdit();
    const d2=sk.dims[sk.dims.length-1];skPushUndo();d2.value=14;skSolveOrRevert(sk,'Cote');
    mv2=moved(sk,b);A(Object.keys(mv2).every(k=>k===H.p1||k===H.p2)&&Math.abs(sk.points[H.p1].y-30.15)<1e-6,'B. distance 14 : seul le trait du haut descend, à y=30,15 ('+JSON.stringify(mv2)+')');
    A(skResid(sk)<1e-4,'B. esquisse résolue (résidu '+f(skResid(sk))+')');
  });
  sec('C',()=>{
    const sk=mk();
    click(7.425,25);pmove(7.425,18);pmove(7.425,10);
    A(!!(skInfer&&skInfer.tan==='e12'),'C. trait qui frôle l’arc (pied du centre dans le trait) : ⦾ inféré ('+JSON.stringify(skInfer)+')');
    pdown(7.425,10);pup(7.425,10);skCancelDraft();
    A(sk.constraints.some(c=>c.type==='tangent'&&c.ent==='e12'),'C. tangence posée');
  });
  closeSketch(false);
  return out;
}
const {ctx}=loadApp();
const out=vm.runInContext('('+inVm.toString()+')()',ctx,{filename:'test_esquisse_trait_sur_arc.js'});
console.log('=== Esquisse : trait posé sur un arc projeté, sans fausse tangence ===');
out.log.forEach(m=>console.log('  ✓ '+m));
out.fails.forEach(m=>console.log('  ✗ '+m));
console.log(out.fails.length?'\n*** '+out.fails.length+' PROBLEME(S) ***':'\n*** TOUT PASSE ***');
process.exit(out.fails.length?1:0);
