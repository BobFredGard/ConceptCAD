// V1.3.47 — Perçage sélectionné : volume de l'outil en rouge transparent (Fred, 03/12 : « FAO : Perçage ->
// montrer la résultante de l'outil en rouge transparent quand on sélectionne une opération de perçage »).
// Pièce (noyau OCCT réel) : bloc 100×60×30 ; Ø6 borgne plein Ø à 15 mm, pointe 118° en (60,30) ;
// Ø6,75 borgne à 20 mm en (20,30).
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(m){};',ctx);
  const R=[
    "const out={fails:[],log:[]};const A=(c,m)=>{if(!c)out.fails.push(m);else out.log.push(m);};",
    "const box={id:'skA',name:'Bloc',plane:'XY',origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:{a:{x:0,y:0},b:{x:100,y:0},c:{x:100,y:60},d:{x:0,y:60}},",
    "  entities:[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'c'},{id:'l3',t:'line',p1:'c',p2:'d'},{id:'l4',t:'line',p1:'d',p2:'a'}],constraints:[],dims:[],seq:20,visible:false};",
    "const mk=(id,pts)=>{const P={},E=[];pts.forEach((q,i)=>{P['h'+i]={x:q[0],y:q[1]};E.push({id:'e'+i,t:'cpoint',p:'h'+i,hole:true});});",
    "  return {id:id,name:id,plane:'XY',origin:[0,0,30],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:P,entities:E,constraints:[],dims:[],seq:30,visible:false};};",
    "doc.sketches=[box,mk('sP',[[60,30]]),mk('sM',[[20,30]])];",
    "doc.features=[{id:'F1',type:'extrude',name:'Bloc',sketchId:'skA',distance:30,op:'add',visible:true}];",
    "doc.bodies=[];delete doc.activeBody;markDirty();rebuild();",
    "askHole('sP');const fP=doc.features[doc.features.length-1];fP.d=6;fP.depth=15;fP.tip=118;fP.end='blind';",
    "askHole('sM');const fM=doc.features[doc.features.length-1];fM.d=6.75;fM.depth=20;fM.tip=140;fM.end='blind';",
    "markDirty();rebuild();",
    "const S=faoSetup();S.ops=[];",
    "const op=faoOpDefaults('drill');S.ops.push(op);faoHoleToggle(S,op,6,30);",
    "const t=faoToolById(S,op.toolId);",
    "sel={kind:'faoOp',id:op.id,setup:S.id};",
    "let so=faoDrillVolOp();A(so&&so.op===op,'1a : perçage sélectionné : volume demandé');",
    "let it=faoDrillVolItems(S,op);",
    "A(it.length===1,'1b : un volume par trou ('+it.length+')');",
    "const zTip=faoDrillPlan(op,S)[0].zTip,v=it[0];",
    "A(Math.abs(v.x-60)<1e-6&&Math.abs(v.y-30)<1e-6&&Math.abs(v.z-zTip)<1e-6,'1c : posé sur le trou, pointe à Z '+zTip.toFixed(3));",
    "A(Math.abs(v.H-(30-zTip))<1e-6&&v.pts[v.pts.length-1][1]===v.H,'1d : de la pointe jusqu’au dessus du trou (hauteur '+v.H.toFixed(3)+')');",
    "const rMax=Math.max.apply(null,v.pts.map(q=>q[0]));",
    "A(Math.abs(rMax-t.d/2)<1e-6,'1e : Ø de l’outil ('+(2*rMax)+' / '+t.d+')');",
    "A(v.pts[0][0]===0&&v.pts[0][1]===0&&Math.abs(v.pts[1][1]-(t.d/2)/Math.tan(t.ang*Math.PI/360))<1e-6,'1f : pointe du foret ('+t.ang+'°) au bas');",
    "A(FAO_DRILL_VOL_COL===0xff3b30&&FAO_DRILL_VOL_A>0&&FAO_DRILL_VOL_A<1,'1g : rouge transparent');",
    // profondeur changée → volume plus court
    "op.depthVal=10;it=faoDrillVolItems(S,op);",
    "A(Math.abs(it[0].z-20)<1e-6&&Math.abs(it[0].H-10)<1e-6,'2a : profondeur 10 mm : pointe à Z20, hauteur 10');",
    // pointage peu profond : cône tronqué au Ø de pointage
    "op.cycle='spot';delete op.depthVal;S.tools.push({id:'Tsp',num:98,name:'Foret à pointer D10',kind:'spot',d:10,ang:90,cornerR:0,flutes:2,vc:60,fz:0.03});op.toolId='Tsp';",
    "it=faoDrillVolItems(S,op);const vs=it[0],rs=Math.max.apply(null,vs.pts.map(q=>q[0]));",
    "A(vs&&Math.abs(rs-vs.H)<1e-6&&rs<5,'2b : pointage 90° : cône coupé au dessus du trou (Ø '+(2*rs).toFixed(2)+', hauteur '+vs.H.toFixed(2)+')');",
    // autre sélection : rien
    "sel={kind:'faoSetup',id:S.id};A(!faoDrillVolOp(),'3a : posage sélectionné : rien');",
    "const oF=faoOpDefaults('facing');S.ops.push(oF);sel={kind:'faoOp',id:oF.id,setup:S.id};",
    "A(!faoDrillVolOp(),'3b : autre opération : rien');",
    // fraisage en hélice : Ø du trou, fond plat
    "const oH=faoOpDefaults('drill');S.ops.push(oH);faoHoleToggle(S,oH,6.75,30);oH.cycle='helix';",
    "S.tools.push({id:'Th',num:99,name:'Fraise D4',kind:'flat',d:4,cornerR:0,flutes:3,vc:100,fz:0.03});oH.toolId='Th';",
    "it=faoDrillVolItems(S,oH);const vh=it[0];",
    "A(vh&&Math.abs(Math.max.apply(null,vh.pts.map(q=>q[0]))-6.75/2)<1e-6&&vh.pts[1][1]===0,'4a : hélice : Ø du trou, fond plat');",
    "oH.toolId=op.toolId;S.tools.push({id:'Tg',num:97,name:'Fraise D8',kind:'flat',d:8,cornerR:0,flutes:3,vc:100,fz:0.03});oH.toolId='Tg';",
    "A(faoDrillVolItems(S,oH).length===0,'4b : fraise plus grosse que le trou (rien d’usiné) : pas de volume');",
    // taraud : cylindre du Ø du taraud
    "oH.cycle='tap';S.tools.push({id:'Tt',num:96,name:'Taraud M8',kind:'tap',d:8,p:1.25,cornerR:0,flutes:3,vc:10,fz:0.1});oH.toolId='Tt';",
    "it=faoDrillVolItems(S,oH);",
    "A(it[0]&&Math.abs(Math.max.apply(null,it[0].pts.map(q=>q[0]))-4)<1e-6,'4c : taraud : Ø du taraud');",
    "out;"
  ].join('\n');
  let res;
  try{ res=vm.runInContext(R,ctx); }catch(e){ console.log('ERREUR',e.stack);process.exit(1); }
  res.log.forEach(function(m){console.log('  ok  '+m);});
  res.fails.forEach(function(m){console.log('  KO  '+m);});
  console.log(res.fails.length?('\n'+res.fails.length+' échec(s)'):'\ntest_fao_percage_volume : tout passe ('+res.log.length+')');
  process.exit(res.fails.length?1:0);
})();
