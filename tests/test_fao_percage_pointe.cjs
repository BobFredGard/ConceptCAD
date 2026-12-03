// V1.3.17 — Perçage borgne : vraie profondeur (Fred, 02/12 : « pour un perçage non débouchant, je
// voudrais pouvoir aller à la vraie profondeur des perçages. Mes perçages ne sont pas calculés à la
// pointe, mais au dernier cercle avant la pointe et il faut prendre en compte l'angle du foret aussi »).
// Cause : ses trous taraudés sont dessinés avec une pointe à 140°, mais la gamme créait un foret à
// 118° → plein Ø bien au fond, pointe 0,8 mm sous le dessin. Le foret prend l'angle de la pointe.
// Pièce (noyau OCCT réel, fonctions Perçage) : bloc 100×60×30 ; M8 borgne Ø6,75 plein Ø à 20 mm,
// pointe 140° en (20,30) ; Ø6 borgne plein Ø à 15 mm, pointe 118° en (60,30).
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(m){};',ctx);
  const R=[
    "const out={fails:[],log:[]};const A=(c,m)=>{if(!c)out.fails.push(m);else out.log.push(m);};",
    "occt=__realOcct;occtReady=true;",
    "const box={id:'skA',name:'Bloc',plane:'XY',origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:{a:{x:0,y:0},b:{x:100,y:0},c:{x:100,y:60},d:{x:0,y:60}},",
    "  entities:[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'c'},{id:'l3',t:'line',p1:'c',p2:'d'},{id:'l4',t:'line',p1:'d',p2:'a'}],constraints:[],dims:[],seq:20,visible:false};",
    "const mk=(id,pts)=>{const P={},E=[];pts.forEach((q,i)=>{P['h'+i]={x:q[0],y:q[1]};E.push({id:'e'+i,t:'cpoint',p:'h'+i,hole:true});});",
    "  return {id:id,name:id,plane:'XY',origin:[0,0,30],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:P,entities:E,constraints:[],dims:[],seq:30,visible:false};};",
    "doc.sketches=[box,mk('sM',[[20,30]]),mk('sP',[[60,30]])];",
    "doc.features=[{id:'F1',type:'extrude',name:'Bloc',sketchId:'skA',distance:30,op:'add',visible:true}];",
    "doc.bodies=[];delete doc.activeBody;markDirty();rebuild();",
    "askHole('sM');const fM=doc.features[doc.features.length-1];fM.thread={size:'M8',p:1.25,len:16,model:false,clear:0.2};fM.d=6.75;fM.depth=20;fM.tip=140;fM.end='blind';",
    "askHole('sP');const fP=doc.features[doc.features.length-1];fP.d=6;fP.depth=15;fP.tip=118;fP.end='blind';",
    "markDirty();rebuild();",
    "const H=faoHolesDetect();",
    "const hM=H.find(h=>Math.abs(h.d-6.75)<0.01),hP=H.find(h=>Math.abs(h.d-6)<0.01);",
    "A(hM&&Math.abs(hM.zbot-10)<1e-3&&Math.abs(hM.tipAng-140)<0.6,'1a : M8 : dernier cercle plein Ø à Z10, pointe 140° ('+(hM&&hM.zbot)+', '+(hM&&hM.tipAng)+'°)');",
    "A(hP&&Math.abs(hP.zbot-15)<1e-3&&Math.abs(hP.tipAng-118)<0.6,'1b : Ø6 : plein Ø à Z15, pointe 118°');",
    // gamme automatique sur chaque trou
    "const S=faoSetup();S.ops=[];",
    "[[6.75,30],[6,30]].forEach(g=>{const op=faoOpDefaults('drill');S.ops.push(op);faoHoleToggle(S,op,g[0],g[1]);faoDrillGamme(S,op,true,true);});",
    "const dr=S.ops.filter(o=>o.type==='drill'&&(o.cycle==='drill'||o.cycle==='peck'));",
    "const oM=dr.find(o=>(o.holes||[]).some(h=>Math.abs(h.d-6.75)<0.01)),oP=dr.find(o=>(o.holes||[]).some(h=>Math.abs(h.d-6)<0.01));",
    "const tM=faoToolById(S,oM.toolId),tP=faoToolById(S,oP.toolId);",
    "A(tM.kind==='drill'&&Math.abs(tM.d-6.75)<1e-6&&tM.ang===140,'2a : foret du M8 créé à l’angle de la pointe dessinée : '+tM.name+' ('+tM.ang+'°)');",
    "A(tP.ang===118&&tP.name==='Foret D6 118°','2b : trou dessiné à 118° (fonction Perçage) : foret 118°, angle dans le nom ('+tP.name+')');",
    // pointe du foret = pointe du dessin ; plein Ø au dernier cercle
    "const apex=(d,a,zb)=>zb-(d/2)/Math.tan(a*Math.PI/360);",
    "const zM=faoDrillPlan(oM,S)[0].zTip,zP=faoDrillPlan(oP,S)[0].zTip;",
    "A(Math.abs(zM-apex(6.75,140,10))<1e-6,'3a : M8 : pointe du foret à Z '+zM.toFixed(3)+' = pointe dessinée '+apex(6.75,140,10).toFixed(3)+' (avant : 7,972, 0,8 mm trop bas)');",
    "A(Math.abs(zP-apex(6,118,15))<1e-6,'3b : Ø6 : pointe à Z '+zP.toFixed(3)+' (inchangé)');",
    // un foret 118° du même Ø déjà dans la bibliothèque n'est pas pris pour une pointe 140°
    "const S2=faoSetup();S2.ops=[];const n0=S2.tools.reduce((m,x)=>Math.max(m,+x.num||0),0)+1;",
    "S2.tools.push({id:'Tx',num:n0,name:'Foret D6.75',kind:'drill',d:6.75,cornerR:0,flutes:2,vc:80,fz:0.05,ang:118});",
    "const o2=faoOpDefaults('drill');S2.ops.push(o2);faoHoleToggle(S2,o2,6.75,30);const t2=faoToolById(S2,o2.toolId);",
    "A(t2.id!=='Tx'&&t2.ang===140,'4a : foret 118° du même Ø en bibliothèque : un foret 140° est pris ou créé ('+t2.name+')');",
    "S2.tools.push({id:'Ty',num:n0+5,name:'Foret carbure 6,75',kind:'drill',d:6.75,cornerR:0,flutes:2,vc:80,fz:0.05,ang:140});",
    "S2.tools=S2.tools.filter(x=>x!==t2);o2.toolId='Tx';delete o2.cut;faoDrillAutoTool(S2,o2,6.75);",
    "A(o2.toolId==='Ty','4b : foret 140° du même Ø en bibliothèque : réutilisé, pas recréé');",
    // V1.3.34 : automatique = pointe du foret sur la pointe dessinée, quel que soit l'angle du foret ;
    // fiche en profondeur depuis le dessus (M8 : 30 − 8,772 = 21,228 mm)
    "o2.toolId='Tx';A(Math.abs(faoDrillPlan(o2,S2)[0].zTip-apex(6.75,140,10))<1e-6,'5a : foret 118° sur pointe 140° : pointes qui coïncident (Z '+faoDrillPlan(o2,S2)[0].zTip.toFixed(3)+')');",
    "let nt=faoDrillDepthNote(o2,faoToolById(S2,'Tx'));",
    "A(nt.indexOf('pointe à 21,228 mm (modèle CAO : 21,228 mm)')>=0&&/⚠ foret à 118°, pointe dessinée à 140° : le plein Ø s’arrête 0,8 mm plus haut/.test(nt),'5b : fiche, angle différent : « '+nt+' »');",
    "o2.toolId='Ty';nt=faoDrillDepthNote(o2,faoToolById(S2,'Ty'));",
    "A(/pointe à 21,228 mm/.test(nt)&&nt.indexOf('⚠')<0,'5c : fiche, bon angle : « '+nt+' »');",
    // profondeur imposée, toujours à la pointe (Fred : « je veux 20 mm contre 15 sur le modèle CAO »)
    "o2.depthVal=25;nt=faoDrillDepthNote(o2,faoToolById(S2,'Ty'));",
    "A(Math.abs(faoDrillPlan(o2,S2)[0].zTip-5)<1e-6&&nt.indexOf('pointe à 25 mm (modèle CAO : 21,228 mm) · ⚠ 3,772 mm plus profond')>=0,'5d : 25 mm imposés : pointe à Z5, fiche « '+nt+' »');",
    "oP.depthVal=12;",
    "A(Math.abs(faoDrillPlan(oP,S)[0].zTip-18)<1e-6,'6a : 12 mm imposés à la pointe : Z18');",
    "delete oP.depthVal;",
    "A(Math.abs(faoDrillPlan(oP,S)[0].zTip-apex(6,118,15))<1e-6,'6b : vide : automatique');",
    "oP.depthMode='manual';oP.zbot=20;",
    "A(Math.abs(faoDrillPlan(oP,S)[0].zTip-20)<1e-6,'6c : ancien fichier en « Cote manuelle » : Z gardé');",
    "oP.depthVal=12;A(Math.abs(faoDrillPlan(oP,S)[0].zTip-18)<1e-6,'6d : valeur tapée prioritaire sur l’ancienne cote');delete oP.depthMode;",
    "const oX=faoOpDefaults('drill');oX.src='xy';oX.pts=[[60,30]];oX.ztop=30;oX.zbot=0;oX.toolId=tP.id;oX.depthVal=8;S.ops.push(oX);",
    "A(Math.abs(faoDrillPlan(oX,S)[0].zTip-22)<1e-6,'6e : points saisis, 8 mm depuis le Haut Z30 : Z22');",
    "oP.depthVal=9;const nO=faoHoleToggle(S,oP,6.75,30);",
    "A(nO&&nO.depthVal===9,'6f : autre Ø ajouté : la nouvelle opération garde la profondeur');",
    // V1.3.39 (Fred, 03/12 : « chez nous le défaut est un foret à pointe à 140° […] ce sera le défaut pour les
    // fichiers STEP, même si les pentes des trous sont autres »)
    "askHole('sP');const fN=doc.features[doc.features.length-1];A(fN.tip===140,'7a : nouvelle fonction Perçage : pointe 140° par défaut ('+fN.tip+')');doc.features.pop();",
    "const S3=faoSetup();const o3=faoOpDefaults('drill');o3.holes=[{x:0,y:0,d:7.3,ztop:30,zbot:10,zSurf:30,through:false,tipAng:118,chD:0,step:true}];",
    "faoDrillAutoTool(S3,o3,7.3);const t3=faoToolById(S3,o3.toolId);",
    "A(t3.ang===140&&t3.name==='Foret D7.3','7b : trou d’un STEP dessiné à 118° : foret 140° ('+t3.name+', '+t3.ang+'°)');",
    "A(Math.abs(faoDrillDepthOf(o3,t3,o3.holes[0])-faoHoleTipZ(o3.holes[0]))<1e-9,'7c : pointe du foret 140° sur la pointe dessinée du STEP');",
    "const o4=faoOpDefaults('drill');o4.holes=[{x:0,y:0,d:7.7,ztop:30,zbot:0,zSurf:30,through:true,tipAng:0,chD:0}];faoDrillAutoTool(S3,o4,7.7);",
    "A(faoToolById(S3,o4.toolId).ang===140,'7d : trou traversant : foret 140° créé');",
    "out;"
  ].join('\n');
  let res;
  try{ res=vm.runInContext(R,ctx); }catch(e){ console.log('ERREUR',e.stack);process.exit(1); }
  res.log.forEach(function(m){console.log('  ok  '+m);});
  res.fails.forEach(function(m){console.log('  KO  '+m);});
  console.log(res.fails.length?('\n'+res.fails.length+' échec(s)'):'\ntest_fao_percage_pointe : tout passe ('+res.log.length+')');
  process.exit(res.fails.length?1:0);
})();
