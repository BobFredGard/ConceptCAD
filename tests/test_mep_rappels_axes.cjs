// 2026-12-06 : PLAN — deux remarques de Fred.
// 1. « Cotes projetées -> les traits vont trop loin dans la pièce. Il faut qu'ils soient légèrement en
//    dehors. Remarque valable pour tous types de cotes, quand on cote les arêtes extérieures » : un point
//    pris au milieu d'une arête qui longe le rappel — le rappel part du bout de l'arête (+ vide), pas du point.
// 2. « coter l'intersection des 2 axes rouges du détail C, impossible […] même avec la fonction dédiée au
//    clic droit » : le point d'intersection de 2 traits d'axe restait-il sur les axes après recalcul ?
//    Avant : chaque axe était recherché parmi les arêtes (arête parallèle d'un lobe) et le point sautait.
// Vue à (100,100), échelle 1. Valeurs calculées à la main.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
let ko=0;
const {ctx}=loadApp();
vm.runInContext('window.confirm=function(){return true;};window.alert=function(){};rebuild=function(){};showAll=function(){};applyView=function(){};refreshParts=function(){};',ctx);
const out=vm.runInContext(`(function(){
  const r={fails:[],log:[]};const A=(c,m)=>{if(!c)r.fails.push(m);else r.log.push(m);};
  const near=(p,x,y,t)=>!!p&&Math.abs(p.x-x)<(t||1e-6)&&Math.abs(p.y-y)<(t||1e-6);
  try{
  mepSetActive(true);
  const T=window.__mepTest,sh=T.sheet();
  sh.views.length=0;sh.dims.length=0;
  const v=mepAddViewStd('front');v.x=100;v.y=100;v.scale=1;v.axes=[];v.autoAxes=false;v.autoPitch=false;
  T.st().zoom=1;
  // ── 1. rappels : rectangle 0..20 × 0..10 ──
  const R=[{t:'L',x1:0,y1:0,x2:20,y2:0},{t:'L',x1:20,y1:0,x2:20,y2:10},{t:'L',x1:20,y1:10,x2:0,y2:10},{t:'L',x1:0,y1:10,x2:0,y2:0}];
  T.setViewGeo(v,{src:'dxf',els:R});
  const gap=MEP_DIM_STYLE.gap;
  // cote verticale à droite (x = 130) entre (12,0) et (5,10), points pris au milieu des arêtes haute et basse
  const d={id:'dv',kind:'dist',vid:v.id,a:{x:12,y:0},b:{x:5,y:10},orient:'v',off:21.5};
  sh.dims.push(d);
  const g=T.dimLineOf(d);
  A(g&&Math.abs(g.a1.x-130)<1e-9,'ligne de cote à x = 130');
  A(g&&near(g.sa,120+gap,100),'rappel haut : part du coin (120,100) + vide, plus du point coté (112,100) — '+(g&&g.sa.x.toFixed(2)));
  A(g&&near(g.sb,120+gap,110),'rappel bas : part du coin (120,110) + vide, plus de (105,110) — '+(g&&g.sb.x.toFixed(2)));
  A(g&&near(g.ea,130+MEP_DIM_STYLE.overrun,100),'dépassement après la ligne de cote inchangé');
  // point coté sous un tenon (cote 3D prise au milieu d'une face, Fred « 5 e7 ») : le rappel rejoint
  // l'arête plus loin sur la même ligne — épaulement (12,0)-(20,0), point en (5,0) hors arête
  T.setViewGeo(v,{src:'dxf',els:[{t:'L',x1:12,y1:0,x2:20,y2:0},{t:'L',x1:20,y1:0,x2:20,y2:10},{t:'L',x1:20,y1:10,x2:0,y2:10},{t:'L',x1:0,y1:10,x2:0,y2:-3},{t:'L',x1:0,y1:-3,x2:12,y2:-3},{t:'L',x1:12,y1:-3,x2:12,y2:0}]});
  const dT={id:'dT',kind:'dist',vid:v.id,a:{x:5,y:0},b:{x:5,y:10},orient:'v',off:21.5+3.5,ref:false,tol:null};
  const gT=T.dimLineOf(dT);
  A(gT&&near(gT.sa,120+gap,100),'point sous le tenon : le rappel part du bout de l’épaulement (120,100) — '+(gT&&gT.sa.x.toFixed(2)));
  dT.off=3.5+5;const gT2=T.dimLineOf(dT); // ligne de cote x = 110, entre deux : l'épaulement la traverse, pas de saut
  A(gT2&&gT2.sa.x<=110+1e-9,'arête plus loin qui traverse la ligne de cote : pas rejointe');
  T.setViewGeo(v,{src:'dxf',els:R});
  // ligne de cote posée DANS la pièce (x = 115) : rien à reporter au-delà, le rappel reste borné
  d.off=6.5;const g2=T.dimLineOf(d);
  A(g2&&g2.sa.x<=115+1e-9,'ligne de cote dans la pièce : le départ ne dépasse jamais la ligne de cote');
  sh.dims.length=0;
  // ordonnées X, valeurs au-dessus (y = 85) : origine en (0,10) sur l'arête gauche, rappel vertical vers le haut
  const o={id:'do',kind:'ord',axis:'x',vid:v.id,vid2:null,o:{x:0,y:10},a:{x:0,y:10},b:{x:0,y:10},pts:[{x:20,y:10}],off:-25,ref:false,tol:null};
  sh.dims.push(o);
  const lines=[];T.drawDim((tag,a)=>{if(tag==='line')lines.push(a);return{appendChild(){},setAttribute(){},textContent:''};},o);
  const gO=Math.max(0.8,gap||1);
  A(lines.some(p=>Math.abs(p.x1-100)<1e-9&&Math.abs(p.y1-(100-gO))<1e-6&&Math.abs(p.y2-85)<1e-9),'ordonnée « 0 » : rappel depuis le haut de l’arête gauche (y = 100) + vide');
  A(lines.some(p=>Math.abs(p.x1-120)<1e-9&&Math.abs(p.y1-(100-gO))<1e-6),'ordonnée 20 : même chose sur l’arête droite');
  A(!lines.some(p=>Math.abs(p.x1-100)<1e-9&&p.y1>100+1e-6),'plus aucun rappel le long de l’arête gauche');
  sh.dims.length=0;
  // ── 2. intersection de 2 axes en biais (45°), avec des arêtes parallèles tout près (lobes) ──
  v.axes=[{id:'x1',kind:'free',a:{x:-20,y:-20},b:{x:20,y:20}},{id:'x2',kind:'free',a:{x:-20,y:20},b:{x:20,y:-20}}];
  const lobes=[{t:'L',x1:-6,y1:-2,x2:2,y2:6},{t:'L',x1:2,y1:-6,x2:6,y2:-2},{t:'L',x1:-6,y1:2,x2:-2,y2:6},{t:'L',x1:30,y1:-40,x2:30,y2:40}];
  T.setViewGeo(v,{src:'dxf',els:lobes});
  mepSetTool('ordx');
  T.ctxAt({});
  A(T.ctxPick('Intersection (même prolongée)')&&T.snapMode()==='int','Ordonnées : choix « Intersection »');
  T.ordClick({x:115,y:115},'x');
  A(T.st().intPick&&String(T.st().intPick.i).indexOf('ax:')===0,'1ᵉʳ clic : un trait d’axe retenu');
  T.ordClick({x:85,y:115},'x');
  const dd=sh.dims[sh.dims.length-1];
  A(dd&&dd.kind==='ord'&&near(dd.o,0,0,1e-9),'origine « 0 » au croisement des axes (0,0)');
  A(dd&&dd.o.hint&&dd.o.hint.e.every(e=>!!e.ak),'l’intersection garde ses 2 traits d’axe');
  T.dimPts(dd);
  A(dd&&near(dd.o,0,0,1e-9),'après recalcul, l’origine reste sur les axes (avant : sautait sur un bord de lobe) — '+(dd&&dd.o.x.toFixed(3)+','+dd.o.y.toFixed(3)));
  // l'axe déplacé : le point le suit
  v.axes[0].a={x:-20,y:-16};v.axes[0].b={x:20,y:24};
  window.__mepTest.axisLines(v,[]);
  T.setViewGeo(v,{src:'dxf',els:lobes});
  T.dimPts(dd);
  A(dd&&near(dd.o,-2,2,1e-6),'axe 1 décalé : l’origine suit le nouveau croisement (−2,2) — '+(dd&&dd.o.x.toFixed(3)+','+dd.o.y.toFixed(3)));
  // automatique (mode « int » sans 2 clics : mepSnapModePt) : les axes candidats gardent leur clé
  v.axes[0].a={x:-20,y:-20};v.axes[0].b={x:20,y:20};window.__mepTest.axisLines(v,[]);T.setViewGeo(v,{src:'dxf',els:lobes});
  const S=T.snapModePt(100.3,100.2,'int');
  A(S&&S.q.hint&&S.q.hint.e.every(e=>!!e.ak),'point d’intersection survolé : traits d’axe repérés par leur clé ('+(S&&JSON.stringify(S.q))+')');
  // ── 3. « La fonction Point […] des points ronds blancs qui disparaissent en sortant de la fonction » ──
  mepSetTool('point');
  const pid=T.skAddPt({x:150,y:60});
  mepSetTool('select');T.st().skSel=new Set();
  const drawn=[];T.skDraw((tag,a)=>{drawn.push(Object.assign({tag},a));return{appendChild(){},setAttribute(){},textContent:''};});
  A(drawn.some(o=>o.tag==='path'&&/mepEnt/.test(o.class||'')&&/M149 60H151M150 59V61/.test(o.d||'')),'hors de la fonction Point : le point reste dessiné (croix de 2 mm, trait du plan)');
  const hk=T.skHit({x:150.3,y:60.2});
  A(hk&&hk.key==='p:'+pid,'outil Sélection : un clic sur la croix désigne le point (glisser, Suppr)');
  const sp=T.snapPt(150.8,60.5);
  A(sp&&sp.hit&&sp.hit.t==='skPt'&&Math.abs(sp.x-150)<1e-9,'les cotes s’accrochent au point');
  // ── 4. Fred 07/12, MERLIN-45-007 : « juste la hauteur de la 1ère extrusion » — la tête de la goupille
  //    monte de 10 mm : les cotes accrochées aux arêtes suivent (12,5 → 22,5 ; 3 reste 3), rappels droits ──
  sh.dims.length=0;v.axes=[];window.__mepTest.axisLines(v,[]);
  const pin=h=>[{t:'L',x1:-2,y1:0,x2:2,y2:0,k:'sharp'},{t:'L',x1:2,y1:0,x2:2,y2:-h,k:'sharp'},{t:'L',x1:-3,y1:-h,x2:3,y2:-h,k:'sharp'},
    {t:'L',x1:3,y1:-h,x2:3,y2:-h-3,k:'sharp'},{t:'L',x1:-3,y1:-h-3,x2:3,y2:-h-3,k:'sharp'},{t:'L',x1:-2,y1:0,x2:-2,y2:-h,k:'sharp'}];
  T.setViewGeo(v,{src:'OCCT HLR',els:pin(12.5)});
  const sg=(i,G)=>({t:'seg',i,s:Object.assign({},G[i])});
  let G0=pin(12.5);
  const d12={id:'d12',kind:'dist',vid:v.id,orient:'v',off:30,a:{x:1,y:0,hint:sg(0,G0)},b:{x:1,y:-12.5,hint:sg(2,G0)}};
  const d3={id:'d3',kind:'dist',vid:v.id,orient:'v',off:20,a:{x:1,y:-12.5,hint:sg(2,G0)},b:{x:1,y:-15.5,hint:sg(4,G0)}};
  sh.dims.push(d12,d3);
  T.dimLineOf(d12);T.dimLineOf(d3);
  T.setViewGeo(v,{src:'OCCT HLR',els:pin(22.5)});
  const m12=T.dimMeasure(d12),m3=T.dimMeasure(d3);
  A(Math.abs(m12-22.5)<1e-6,'cote 12,5 : suit la tête montée de 10 mm → 22,5 ('+m12+')');
  A(Math.abs(m3-3)<1e-6,'cote 3 : reste 3, posée sur la tête à sa nouvelle place ('+m3+')');
  [d12,d3].forEach(dd=>{const g=T.dimLineOf(dd);
    A(g&&Math.abs(g.sa.y-g.ea.y)<1e-6&&Math.abs(g.sb.y-g.eb.y)<1e-6,dd.id+' : rappels horizontaux (avant : en biais vers l’arête déplacée)');});
  // arête vraiment introuvable (point resté à sa dernière place) : les rappels ne partent pas d'une autre arête
  d3.b.hint.s={t:'L',x1:-9,y1:-40,x2:9,y2:-40,k:'sharp'};d3.b.hint.i=99;d3.b.y=-40;
  const gL=T.dimLineOf(d3);
  A(gL&&Math.abs(gL.sb.y-gL.eb.y)<1e-6,'point perdu : rappel toujours horizontal');
  }catch(e){r.fails.push('erreur : '+(e&&e.stack||e));}
  return r;
})()`,ctx);
console.log('=== PLAN : rappels hors de la pièce, intersection de traits d’axe ===');
out.log.forEach(m=>console.log('  ✓ '+m));
out.fails.forEach(m=>{ko++;console.log('  ✗ '+m);});
console.log(ko?'\n*** '+ko+' PROBLEME(S) ***':'\n*** TOUT PASSE ***');
process.exit(ko?1:0);
