// V1.8.22 : PERÇAGE sur le BRUT RESTANT. Demande de Fred (17/12) : « usiner des trous en
// fonction du brut restant et non de la pièce finie […] commencer l'entrée de l'usinage sur
// le brut restant et la pièce finie » ; choix : départ sur le brut restant, fond sur la pièce
// finie, pour toute la gamme.
// Pièce (noyau OCCT réel) : bloc 100×60×30 ; Ø8 débouchant en (20,20) ; Ø6,8 borgne de 30 à 15
// en (50,30). Brut jusqu'à Z35 (5 mm au-dessus de la pièce).
//  1. case vide : départ sur la pièce finie (Z30) ; cochée, sans opération avant : Z35 ;
//  2. surfaçage Z30 avant : départ revenu à Z30 ; fond toujours celui de la pièce finie ;
//  3. poche jusqu'à Z25 autour du Ø6,8 : ce trou part de Z25, le Ø8 de Z35 ;
//  4. poche plus profonde que le trou : trou retiré (plus rien à percer) ;
//  5. pointage avant : ignoré (le foret part quand même du dessus) ;
//  6. clé : modifier la poche d'avant met le perçage à régénérer ; case vide : clé indépendante ;
//  7. gamme : la case passe à toutes les opérations ; la case d'une opération suit sur la gamme ;
//     réglage « Départ des trous : Brut restant » de la gamme ;
//  8. programme : plan R du cycle = départ sur le brut restant ; fiche : case et bilan.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  const R=[
    "const out={fails:[],log:[]};const A=(c,m)=>{if(!c)out.fails.push(m);else out.log.push(m);};",
    "const P=(x,y,z)=>new occt.gp_Pnt_3(x,y,z),Dz=new occt.gp_Dir_4(0,0,1);",
    "const cyl=(x,y,z,r,h)=>new occt.BRepPrimAPI_MakeCylinder_3(new occt.gp_Ax2_3(P(x,y,z),Dz),r,h).Shape();",
    "let sh=new occt.BRepPrimAPI_MakeBox_2(P(0,0,0),100,60,30).Shape();",
    "sh=occCut(sh,cyl(20,20,-1,4,40));sh=occCut(sh,cyl(50,30,15,3.4,20));",
    "occLive={shape:sh};",
    "const S=faoSetup();S.name='PERC-REST';S.stock={x0:0,y0:0,z0:0,x1:100,y1:60,z1:35};",
    "S.tools.push({id:'TF',num:50,name:'Surfaçage D50',kind:'flat',d:50,cornerR:0,flutes:5,vc:250,fz:0.1});",
    "S.tools.push({id:'TP',num:51,name:'D10',kind:'flat',d:10,cornerR:0,flutes:3,vc:250,fz:0.06});",
    "const dr=faoOpDefaults('drill');dr.id='dr';dr.cycle='drill';S.ops=[dr];",
    "faoHoleToggle(S,dr,6.8,30);faoHoleToggle(S,dr,8,30);",
    "const drs=S.ops.filter(o=>o.type==='drill');",
    "const d68=drs.find(o=>o.holes.some(h=>Math.abs(h.d-6.8)<0.01)),d8=drs.find(o=>o.holes.some(h=>Math.abs(h.d-8)<0.01));",
    "A(d68&&d8&&d68!==d8,'0 : deux perçages (Ø6,8 et Ø8)');",
    "const reset=()=>{try{faoMovesReset();}catch(e){}};",
    "const plan=(o)=>{reset();return faoDrillPlan(o,S);};",
    "const fc={id:'fc',on:true,toolId:'TF',type:'facing',z:30,ae:30,np:0,npz:0};",
    "const pk=(zb)=>({id:'pk',on:true,toolId:'TP',type:'pocket',x0:40,y0:20,x1:60,y1:40,ztop:35,zbot:zb,ap:5,ae:5,radial:0,axial:0});",
    // ── 1
    "let p=plan(d68);const zTip0=p[0].zTip;",
    "A(Math.abs(p[0].rfp-30)<1e-6,'1a : case vide : départ sur la pièce finie Z30 ('+p[0].rfp+')');",
    "d68.brut='restant';p=plan(d68);",
    "A(faoRestOn(d68)&&faoDrillRestOn(d68)&&Math.abs(p[0].rfp-35)<0.01,'1b : brut restant, rien avant : départ sur le dessus du brut Z35 ('+p[0].rfp+')');",
    "A(Math.abs(p[0].zTip-zTip0)<1e-9,'1c : fond inchangé (pièce finie) Z'+p[0].zTip.toFixed(3));",
    // ── 2
    "S.ops=[fc,d68,d8];faoSanitiseOps(S);p=plan(d68);",
    "A(Math.abs(p[0].rfp-30)<0.05&&Math.abs(p[0].zTip-zTip0)<1e-9,'2a : surfaçage Z30 avant : départ Z'+p[0].rfp+', fond inchangé');",
    "A(d68.restDiag&&d68.restDiag.n===1&&d68.restDiag.nb===1,'2b : bilan : 1 opération rejouée, 1 trou');",
    // ── 3
    "S.ops=[pk(25),d68,d8];d8.brut='restant';faoSanitiseOps(S);",
    "p=plan(d68);const q=plan(d8);",
    "A(Math.abs(p[0].rfp-25)<0.05,'3a : poche jusqu’à Z25 : le Ø6,8 part de Z'+p[0].rfp);",
    "A(d68.restDiag&&d68.restDiag.down===1&&d68.restDiag.up===0,'3b : bilan : 1 trou plus bas');",
    "A(Math.abs(q[0].rfp-35)<0.05&&d8.restDiag.up===1,'3c : le Ø8 hors de la poche part du dessus du brut Z'+q[0].rfp);",
    // ── 4
    "S.ops=[pk(10),d68];faoSanitiseOps(S);p=plan(d68);",
    "A(p.length===0&&d68.restDiag.skip===1,'4 : poche plus profonde que le trou : plus rien à percer, trou retiré');",
    // ── 5
    "const sp=Object.assign(faoOpDefaults('drill'),{id:'sp',cycle:'spot',gRole:'pointage',holeSel:[{d:6.8,z:30}]});",
    "S.ops=[fc,sp,d68];faoSanitiseOps(S);faoDrillResolve(sp);faoDrillAutoTool(S,sp,6.8);",
    "A(faoRestPrevMat(S,d68).length===1&&faoRestPrev(S,d68).length===2,'5a : le pointage d’avant n’est pas rejoué pour un perçage');",
    "p=plan(d68);A(Math.abs(p[0].rfp-30)<0.05,'5b : départ toujours sur le dessus du trou Z'+p[0].rfp);",
    // ── 6
    "S.ops=[pk(25),d68];faoSanitiseOps(S);reset();",
    "const k1=faoOpMovesKey(d68,S);S.ops[0].zbot=20;const k2=faoOpMovesKey(d68,S);",
    "A(k1&&k2&&k1!==k2,'6a : modifier la poche d’avant met le perçage à régénérer');",
    "delete d68.brut;const k3=faoOpMovesKey(d68,S);S.ops[0].zbot=25;const k4=faoOpMovesKey(d68,S);",
    "A(k3===k4,'6b : case vide : clé indépendante des opérations d’avant');",
    // ── 7 gamme
    "const g=faoOpDefaults('drill');g.id='g';g.brut='restant';S.ops=[fc,g];faoHoleToggle(S,g,6.8,30);g.holeSel=[{d:6.8,z:30}];",
    "const made=faoDrillGamme(S,g,true,true)||[];",
    "A(made.length>=2&&made.every(o=>o.brut==='restant'),'7a : gamme : toutes les opérations en brut restant ('+made.length+')');",
    "faoDrillRestSet(S,made[0],false);",
    "A(made.every(o=>!o.brut),'7b : décocher sur une opération : toute la gamme suit');",
    "faoDrillRestSet(S,made[1],true);",
    "A(made.every(o=>o.brut==='restant'),'7c : cocher : toute la gamme suit');",
    "S.drillCfg={rest:'restant'};const g2=faoOpDefaults('drill');g2.id='g2';S.ops=[g2];faoHoleToggle(S,g2,8,30);g2.holeSel=[{d:8,z:30}];",
    "const made2=faoDrillGamme(S,g2,true,true)||[];",
    "A(faoDrillCfg(S).rest==='restant'&&made2.length&&made2.every(o=>o.brut==='restant'),'7d : réglage « Départ des trous : Brut restant » de la gamme');",
    "delete S.drillCfg;",
    // ── 8 programme et fiche
    "S.ops=[pk(25),d68];d68.brut='restant';d68.on=true;faoSanitiseOps(S);reset();",
    "const cy=faoDrillCycle(d68,S,0);",
    "A(cy&&Math.abs(cy.holes[0].RFP-25)<0.05&&cy.RTP>=27-1e-6,'8a : cycle : plan R Z'+(cy&&cy.holes[0].RFP)+', retrait Z'+(cy&&cy.RTP));",
    "const mv=faoOpMoves(d68,S)||[];const z0=mv.filter(m=>!m.r).map(m=>m.z);",
    "A(mv.length&&Math.min.apply(null,z0)<16&&mv.some(m=>m.r&&Math.abs(m.z-(25+2))<0.06),'8b : parcours : approche à 2 mm au-dessus de la matière restante');",
    "const d=document.createElement('div');faoRenderProps(d,{kind:'faoOp',setupId:S.id,id:d68.id});",
    "const txt=(function w(n){return (n.textContent||'')+' '+(n.title||'')+' '+(n.children||[]).map(w).join(' ');})(d);",
    "A(txt.indexOf('Brut restant (opérations précédentes)')>=0&&txt.indexOf('fond sur la pièce finie')>=0,'8c : fiche : case « Brut restant » et bilan');",
    "A(txt.indexOf('Départ des trous')>=0,'8d : fiche : réglage de la gamme « Départ des trous »');",
    "return out;"
  ].join('\n');
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log('=== V1.8.22 : perçage sur le brut restant ===');
  (o.log||[]).forEach(m=>console.log('  ✓ '+m));
  if(o.fails&&o.fails.length){o.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1200));process.exit(1);});
