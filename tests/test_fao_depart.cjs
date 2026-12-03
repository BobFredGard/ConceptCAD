// FAO — POINT DE DÉPART CHOISI (V1.3.35). Fred, 03/12 : « positionner la fraise à l'endroit d'où
// l'on veut qu'elle commence son usinage, pour toutes les fonctions avec des fraises ou perçage » ;
// « si on voit la fraise ou le foret et que l'on peut les faire glisser vers la position de notre
// choix et qu'elle y reste, ça me va ». op.depart = {x,y} (repère de l'opération).
// Pour chaque générateur : départ posé à un coin, puis au coin opposé — le parcours commence
// au plus près du coin choisi. Plus : clé du parcours, ordre des trous, ligne de la fiche.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=[
    "const P=[];const p=s=>P.push(String(s));",
    "const ATT=[];const att=(ok,msg)=>{if(!ok)ATT.push(msg);};",
    "const mkBox=function(x0,x1,y0,y1,z0,z1){return {v:[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],t:[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[2,3,7],[2,7,6],[0,4,7],[0,7,3],[1,2,6],[1,6,5]]};};",
    "const merge=function(){const o={v:[],t:[]};for(let a=0;a<arguments.length;a++){const B=arguments[a],off=o.v.length;o.v=o.v.concat(B.v);o.t=o.t.concat(B.t.map(function(t){return [t[0]+off,t[1]+off,t[2]+off];}));}return o;};",
    // poche 60×30 (x 20..80, y 15..45, fond z 10) dans une dalle, îlot central
    "const PK=merge(mkBox(0,100,0,60,0,10),mkBox(0,20,0,60,10,20),mkBox(80,100,0,60,10,20),mkBox(20,80,0,15,10,20),mkBox(20,80,45,60,10,20),mkBox(45,55,25,35,10,18));",
    "const BX={x0:-5,y0:-5,x1:105,y1:65};",
    "const loop=[[20,15],[80,15],[80,45],[20,45],[20,15]];",
    "const keepAM=faoActiveMesh;faoActiveMesh=function(){return {mesh:PK,box:BX};};",
    "const job=faoDefaultJob();",
    "job.stock={x0:-5,y0:-5,z0:0,x1:105,y1:65,z1:20};",
    "job.tools=[{id:'TP',d:6,kind:'flat'},{id:'TB',d:6,kind:'ball'},{id:'TD',d:5,kind:'drill'}];",
    "const first=function(mv){return faoMovesFirstCut(mv);};",
    "const dist=function(a,b){return Math.hypot(a.x-b.x,a.y-b.y);};",
    "const fmt=function(q){return q?('('+q.x.toFixed(1)+','+q.y.toFixed(1)+')'):'∅';};",
    // essai : départ en A puis en B ; le début du parcours doit être plus près de A dans le 1er cas,
    // plus près de B dans le 2e (et changer d'un cas à l'autre)
    "const pair=function(name,mk,A,B){",
    "  const run=function(dp){const op=mk();if(dp)op.depart=dp;job.ops=[op];let mv=[];",
    "    try{ mv=faoOpMoves(op,job); }catch(e){ att(false,name+' : exception '+e.message); }return mv;};",
    "  const m0=run(null),mA=run(A),mB=run(B);",
    "  const s0=first(m0),sA=first(mA),sB=first(mB);",
    "  p(name+' : auto '+fmt(s0)+' · A'+fmt(A)+' → '+fmt(sA)+' · B'+fmt(B)+' → '+fmt(sB)+' · '+mA.length+'/'+mB.length+' moves');",
    "  att(mA.length>0&&mB.length>0,name+' : parcours générés');",
    "  att(sA&&sB&&dist(sA,A)<dist(sA,B),name+' : départ A → début près de A '+fmt(sA));",
    "  att(sA&&sB&&dist(sB,B)<dist(sB,A),name+' : départ B → début près de B '+fmt(sB));",
    "  return {m0:m0,mA:mA,mB:mB};",
    "};",
    // --- clé du parcours : le départ en fait partie
    "{const op=faoOpDefaults('pocket');op.toolId='TP';const k0=faoOpSig(op);op.depart={x:1,y:2};",
    " att(faoOpSig(op)!==k0,'clé : le départ change la signature (recalcul)');",
    " att(faoOpDepart(op).x===1&&faoOpDepart({depart:{x:'a'}})===null&&faoOpDepart({})===null,'faoOpDepart : valeurs valides seulement');}",
    // --- surfaçage (4 coins)
    "pair('surfaçage',function(){const o=faoOpDefaults('facing');o.id='f1';o.toolId='TP';o.z=19;return o;},{x:110,y:70},{x:-10,y:-10});",
    "pair('surfaçage (coin X+ Y-)',function(){const o=faoOpDefaults('facing');o.id='f1';o.toolId='TP';o.z=19;return o;},{x:110,y:-10},{x:-10,y:70});",
    // --- poche et contour rectangulaires (demi-tour : sens de coupe gardé)
    "const pr=pair('poche rectangle',function(){const o=faoOpDefaults('pocket');o.id='p1';o.toolId='TP';o.strat='rect';o.limit=null;o.x0=20;o.y0=15;o.x1=80;o.y1=45;o.ztop=20;o.zbot=12;o.ap=4;return o;},{x:80,y:45},{x:20,y:15});",
    "{const area=function(mv){let a=0;for(let i=1;i<mv.length;i++){const u=mv[i-1],v=mv[i];if(v.r||u.r||Math.abs(u.z-v.z)>1e-9)continue;a+=u.x*v.y-v.x*u.y;}return a;};",
    " att(Math.sign(area(pr.mA))===Math.sign(area(pr.mB)),'poche rectangle : sens de rotation gardé');}",
    "pair('contour rectangle',function(){const o=faoOpDefaults('contour');o.id='c1';o.toolId='TP';o.strat='rect';o.limit=null;o.x0=20;o.y0=15;o.x1=80;o.y1=45;o.ztop=20;o.zbot=12;o.ap=4;return o;},{x:90,y:55},{x:10,y:5});",
    // --- contour sur profil (chaîne d'arêtes)
    "pair('contour profil',function(){const o=faoOpDefaults('contour');o.id='c2';o.toolId='TP';o.strat='profil';o.limit={mode:'chain',loop:loop,closed:true,nEdges:4,side:'in',extra:0};o.cside='int';o.ztop=20;o.zbot=12;return o;},{x:80,y:45},{x:20,y:15});",
    // --- perçage : ordre saisi, plus court chemin, zigzag
    "const holes=[[10,10],[30,10],[50,10],[10,40],[30,40],[50,40]];",
    "['sel','auto','zigzag'].forEach(function(ord){",
    "  pair('perçage '+ord,function(){const o=faoOpDefaults('drill');o.id='d1';o.toolId='TD';o.src='xy';o.order=ord;o.limit={mode:'pts',pts:holes};o.pts=holes;o.ztop=20;o.zbot=10;return o;},{x:52,y:42},{x:8,y:8});",
    "});",
    "{const L=[{x:0,y:0},{x:10,y:0},{x:20,y:0}];const o=faoDrillOrder(L,'sel',{x:21,y:0});",
    " att(o.map(function(q){return q.x;}).join(',')==='20,0,10','perçage sel : la liste tourne, ordre saisi gardé ('+o.map(function(q){return q.x;}).join(',')+')');}",
    // --- ébauche 3D (poche adaptative) et poche à îlots
    "pair('poche adaptative',function(){const o=faoOpDefaults('pocket');o.id='p2';o.toolId='TP';o.limit={mode:'chain',loop:loop,closed:true,nEdges:4,tangent:true,side:'in',extra:0};o.ztop=20;o.zbot=10;return o;},{x:76,y:41},{x:24,y:19});",
    "pair('ébauche 3D',function(){const o=faoOpDefaults('rough3d');o.id='r1';o.toolId='TP';o.limit={mode:'chain',loop:loop,closed:true,nEdges:4,tangent:true,side:'in',extra:0};o.ztop=20;o.zbot=10;return o;},{x:76,y:41},{x:24,y:19});",
    // --- finitions : parallèle, crêtes constantes
    "pair('finition parallèle',function(){const o=faoOpDefaults('geofinish');o.id='g1';o.toolId='TB';o.traj='parallel';o.sens='bidir';o.pdir='x';o.limit={mode:'rect',x0:22,y0:17,x1:78,y1:43,side:'center',extra:0};o.ztop=20;o.zbot=10;o.step=3;return o;},{x:78,y:43},{x:22,y:17});",
    "pair('crêtes constantes',function(){const o=faoOpDefaults('geofinish');o.id='g2';o.toolId='TB';o.traj='scallop';o.limit={mode:'chain',loop:loop,closed:true,nEdges:4,tangent:true,side:'in',extra:0};o.ztop=20;o.zbot=10;o.step=3;return o;},{x:78,y:43},{x:22,y:17});",
    "faoActiveMesh=keepAM;",
    // --- fiche : ligne « Départ » et bouton « Automatique »
    "const txt=function(n){return (n.textContent||'')+' '+Array.prototype.map.call(n.children||n.childNodes||[],txt).join(' ');};",
    "{const op=faoOpDefaults('pocket');op.id='p9';op.toolId='TP';const d=document.createElement('div');faoDepartRows(d,job,op);",
    " att(/automatique/.test(txt(d)),'fiche : départ automatique affiché');",
    " op.depart={x:12.5,y:30};const d2=document.createElement('div');faoDepartRows(d2,job,op);",
    " att(/X 12,5/.test(txt(d2))&&/Y 30/.test(txt(d2)),'fiche : départ choisi affiché ('+txt(d2).slice(0,80)+')');",
    " att(faoTabOf('Entrée : point de départ')==='Entrées','fiche : section dans l’onglet Entrées');",
    " const tour={type:'tour_ebauche'};const d3=document.createElement('div');faoDepartRows(d3,job,tour);att(!txt(d3).trim(),'fiche : rien pour le tour');}",
    // V1.3.37 : plan de la fraise = fin de la 1re descente en rapide (pas la suite « dans le vide »)
    "{const mv=[{r:1,x:5,y:5,z:25},{r:1,x:5,y:5,z:22},{r:1,x:5,y:5,z:16},{r:0,x:5,y:5,z:15}];",
    " att(faoMovesRapidPlane(mv)===22,'plan de la fraise : 1re descente rapide (22), vu '+faoMovesRapidPlane(mv));",
    " att(faoMovesRapidPlane([{r:1,x:0,y:0,z:5},{r:0,x:1,y:0,z:5}])===5,'plan de la fraise : sans descente, 1er point de travail');}",
    "globalThis.__R={P:P,ATT:ATT};",
  ];
  try{ await vm.runInContext('(async()=>{'+R.join('\n')+'})()',ctx); }
  catch(e){ console.log('EXCEPTION',e&&e.stack||e); process.exit(1); }
  const r=ctx.__R||vm.runInContext('globalThis.__R',ctx);
  r.P.forEach(s=>console.log('  '+s));
  if(r.ATT.length){ r.ATT.forEach(s=>console.log('✗ '+s)); console.log('KO ('+r.ATT.length+')'); process.exit(1); }
  console.log('OK test_fao_depart');
  process.exit(0);
})();
