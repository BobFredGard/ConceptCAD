// V1.8.25 : FAO — fraisure à la fraise boule (Fred, 17/12 : « en m'appuyant sur les surfaces, et en
// partant d'en bas ») : hélice continue qui remonte le cône, pas réglé par la hauteur de crête.
// Contrôles : gamme (cycle, outil boule), boule TANGENTE au cône sur toute l'hélice et jamais dans la
// matière (cône, trou), montée du bas vers le haut, montée par tour donnée par la crête, G-code en G1/G3.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};',ctx);
  const R=[
    "const out={fails:[],log:[]};const A=(c,m)=>{if(!c)out.fails.push(m);else out.log.push(m);};",
    "occt=__realOcct;occtReady=true;",
    "const box={id:'skA',name:'Bloc',plane:'XY',origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:{a:{x:0,y:0},b:{x:80,y:0},c:{x:80,y:40},d:{x:0,y:40}},",
    "  entities:[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'c'},{id:'l3',t:'line',p1:'c',p2:'d'},{id:'l4',t:'line',p1:'d',p2:'a'}],constraints:[],dims:[],seq:20,visible:false};",
    "const mk=(id,pts)=>{const P={},E=[];pts.forEach((q,i)=>{P['h'+i]={x:q[0],y:q[1]};E.push({id:'e'+i,t:'cpoint',p:'h'+i,hole:true});});",
    "  return {id:id,name:id,plane:'XY',origin:[0,0,30],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:P,entities:E,constraints:[],dims:[],seq:30,visible:false};};",
    "doc.sketches=[box,mk('sK',[[20,20],[50,20]])];",
    "doc.features=[{id:'F1',type:'extrude',name:'Bloc',sketchId:'skA',distance:30,op:'add',visible:true}];",
    "doc.bodies=[];delete doc.activeBody;markDirty();rebuild();",
    "askHole('sK');Object.assign(doc.features[doc.features.length-1],{kind:'csink',d:6.6,csD:13.4,csA:90,end:'through'});",
    "markDirty();rebuild();faoHoleCache={shape:null,list:null};",
    "A(builtEngine==='exact'&&!doc.features.some(f=>f._err),'0 : pièce exacte, 2 trous fraisés Ø6,6 / Ø13,4 × 90°');",
    "const S=faoSetup();S.ops=[];S.tools=[];S.name='FB';S.stock={x0:0,y0:0,z0:0,x1:80,y1:40,z1:30};",
    "const G=faoHoleGroups(faoHolesDetect()).map(g=>({d:+g.d.toFixed(3),z:+g.z.toFixed(3)}));",
    "const gamme=cfg=>{S.ops=[];S.drillCfg=cfg;const op=faoOpDefaults('drill');op.src='model';op.holeSel=G.slice();S.ops.push(op);return faoDrillGamme(S,op,true)||[];};",
    "const T=o=>faoToolById(S,o.toolId);",
    // ── 1. gamme
    "gamme({csk:'ball'});",
    "out.log.push('gamme : '+S.ops.map(o=>faoOpShortLabel(o)+' T'+T(o).num+' '+T(o).name).join(' → '));",
    "const fb=S.ops.find(o=>o.gRole==='fraisure');",
    "A(fb&&fb.cycle==='cskball'&&T(fb).kind==='ball'&&+T(fb).d<=0.85*6.6&&+T(fb).d>=2,'1a : réglage « Fraise boule » → fraisure au cycle boule, fraise boule Ø'+(fb&&T(fb).d));",
    "A(fb&&S.ops.indexOf(fb)>S.ops.findIndex(o=>(o.cycle==='drill'||o.cycle==='peck')&&o.holes.some(h=>Math.abs(h.d-6.6)<0.02)),'1b : fraisure après le perçage');",
    "A(fb&&/Fraisure boule \\(2\\)/.test(faoOpShortLabel(fb)),'1c : libellé « Fraisure boule (2) »');",
    "A(faoDrillCycle(fb,S)===null,'1d : pas de cycle de perçage : parcours en G1 / G3');",
    // ── 2. parcours : tangence, aucune entaille, du bas vers le haut
    "const rho=T(fb).d/2,a=Math.PI/4,r=3.3,Rt=6.7,zTop=30,zb=zTop-(Rt-r);",
    "const mv=faoOpMoves(fb,S),cut=mv.filter(m=>!m.r);",
    // distance du centre de la boule (ρc, zc) à la matière (profil : cylindre r sous zb, cône jusqu'à zTop, dessus)
    "const dMat=(pc,zc)=>{const segs=[[r,-5,r,zb],[r,zb,Rt,zTop],[Rt,zTop,60,zTop]];let m=1e9;",
    "  segs.forEach(s=>{const vx=s[2]-s[0],vz=s[3]-s[1],L2=vx*vx+vz*vz,t=Math.max(0,Math.min(1,((pc-s[0])*vx+(zc-s[1])*vz)/L2));",
    "    m=Math.min(m,Math.hypot(pc-s[0]-t*vx,zc-s[1]-t*vz));});return m;};",
    "let worst=1e9,maxTan=0,nTan=0,nRecul=0;const H0=fb.holes[0];",
    "cut.filter(m=>Math.hypot(m.x-H0.x,m.y-H0.y)<8).forEach(m=>{const pc=Math.hypot(m.x-H0.x,m.y-H0.y),zc=m.z+rho,dd=dMat(pc,zc);",
    "  worst=Math.min(worst,dd-rho);if(Math.abs(dd-rho-0.5)<1e-3){nRecul++;return;}if(pc>0.5){maxTan=Math.max(maxTan,Math.abs(dd-rho));nTan++;}});",
    "A(worst>-0.003,'2a : la boule n’entre jamais dans la matière (écart mini '+worst.toFixed(4)+' mm)');",
    "A(nRecul===1&&nTan>100&&maxTan<0.003,'2b : boule tangente au cône sur tout le tour et l’hélice ('+nTan+' points, écart maxi '+maxTan.toFixed(4)+' mm)');",
    "const hel=cut.filter(m=>!m.arc&&Math.hypot(m.x-H0.x,m.y-H0.y)<8&&Math.hypot(m.x-H0.x,m.y-H0.y)>0.5&&Math.abs(Math.hypot(m.x-H0.x,m.y-H0.y)-(r-rho*Math.cos(a)))>1e-6);",
    "let mono=hel.length>100;for(let i=1;i<hel.length;i++)if(hel[i].z<hel[i-1].z-1e-9)mono=false;",
    "const arcs=cut.filter(m=>m.arc&&Math.hypot(m.x-H0.x,m.y-H0.y)<8);",
    "A(arcs.length>=8&&arcs[0].z<arcs[arcs.length-1].z,'2c : un tour en bas, un tour en haut (bas Z'+(arcs[0]&&arcs[0].z.toFixed(3))+' → haut Z'+(arcs[arcs.length-1]&&arcs[arcs.length-1].z.toFixed(3))+')');",
    "A(mono,'2d : l’hélice ne fait que monter');",
    "const G1=faoCskBallGeom(H0,rho,faoCskBallCrete(fb)),sAtt=2*Math.sqrt(0.005*(2*rho-0.005));",
    "A(G1&&!G1.err&&G1.step<=sAtt+1e-9&&G1.step>sAtt*0.7,'2e : crête 0,005 → pas '+(G1&&G1.step.toFixed(4))+' mm le long du cône ('+(G1&&G1.turns)+' tours, montée '+(G1&&G1.rise.toFixed(4))+' mm/tour)');",
    "fb.crete=0.02;const G2=faoCskBallGeom(H0,rho,faoCskBallCrete(fb));",
    "A(G2.turns<G1.turns,'2f : crête 0,02 → moins de tours ('+G2.turns+' au lieu de '+G1.turns+')');delete fb.crete;",
    "A(!cut.some(m=>m.z<zb-rho-0.01),'2g : rien sous le bas de la fraisure hors du trou percé');",
    // ── 3. G-code
    "const g8=faoPost(S,'siemens630').code,fg=faoPost(S,'fagor8065').code;",
    "A(/G3 /.test(g8)&&/G3 /.test(fg),'3a : Siemens et Fagor : tours en G3 (en avalant)');",
    "A(faoCskBallGeom({d:6.6,chD:13.4,csk:90,zSurf:30,through:true},5,0.005).err,'3b : boule trop grosse pour le trou refusée');",
    // ── 4. réglage par défaut inchangé
    "gamme({});const fs=S.ops.find(o=>o.gRole==='fraisure');",
    "A(fs&&fs.cycle==='spot'&&T(fs).kind==='spot','4a : sans réglage : foret à pointer, comme avant');",
    "return out;"
  ].join('\n');
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log('=== V1.8.25 : fraisure à la fraise boule ===');
  (o.log||[]).forEach(m=>console.log('  ✓ '+m));
  if(o.fails&&o.fails.length){o.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1200));process.exit(1);});
