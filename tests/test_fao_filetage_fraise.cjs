// V1.3.34 : FAO — filetage à la fraise des trous taraudés (fraise à fileter mono / multi-dents).
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};',ctx);
  const R=[
    "const out={fails:[],log:[]};const A=(c,m)=>{if(!c)out.fails.push(m);else out.log.push(m);};",
    "const box={id:'skA',name:'Bloc',plane:'XY',origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:{a:{x:0,y:0},b:{x:80,y:0},c:{x:80,y:60},d:{x:0,y:60}},",
    "  entities:[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'c'},{id:'l3',t:'line',p1:'c',p2:'d'},{id:'l4',t:'line',p1:'d',p2:'a'}],constraints:[],dims:[],seq:20,visible:false};",
    "const mk=(id,pts)=>{const P={},E=[];pts.forEach((q,i)=>{P['h'+i]={x:q[0],y:q[1]};E.push({id:'e'+i,t:'cpoint',p:'h'+i,hole:true});});",
    "  return {id:id,name:id,plane:'XY',origin:[0,0,40],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:P,entities:E,constraints:[],dims:[],seq:30,visible:false};};",
    "doc.sketches=[box,mk('sM',[[15,15],[15,45]]),mk('sL',[[50,30]])];",
    "doc.features=[{id:'F1',type:'extrude',name:'Bloc',sketchId:'skA',distance:40,op:'add',visible:true}];",
    "doc.bodies=[];delete doc.activeBody;markDirty();rebuild();",
    "askHole('sM');const fM=doc.features[doc.features.length-1];fM.thread={size:'M8',p:1.25,len:12};fM.d=6.8;fM.depth=16;",
    "askHole('sL');const fL=doc.features[doc.features.length-1];fL.thread={size:'M10',p:1.5,lh:true,len:10};fL.d=8.5;fL.depth=14;",
    "markDirty();rebuild();faoHoleCache={shape:null,list:null};",
    "A(builtEngine==='exact'&&!doc.features.some(f=>f._err),'0 : pièce exacte (2 × M8, 1 × M10-LH)');",
    "const S=faoSetup();S.ops=[];S.name='FIL';S.stock={x0:0,y0:0,z0:0,x1:80,y1:60,z1:40};S.drillCfg={tap:'mill'};",
    "const op=faoOpDefaults('drill');S.ops.push(op);",
    "faoHoleGroups(faoHolesDetect()).forEach(g=>op.holeSel.push({d:g.d,z:g.z}));faoDrillResolve(op);",
    // ── gamme : la fraise à fileter remplace le taraud
    "faoDrillGamme(S,op);",
    "out.log.push('gamme : '+S.ops.map(o=>o.cycle+'('+(o.holes||[]).length+') '+faoToolById(S,o.toolId).name).join(' → '));",
    "const th=S.ops.filter(o=>o.cycle==='thmill');",
    "A(th.length===2&&!S.ops.some(o=>o.cycle==='tap'),'1a : réglage « Fraise à fileter » : 2 opérations de filetage à la fraise (M8, M10-LH), aucun taraud');",
    "const o8=th.find(o=>o.holes[0].thread.size==='M8'),o10=th.find(o=>o.holes[0].thread.size==='M10');",
    "const t8=faoToolById(S,o8.toolId),t10=faoToolById(S,o10.toolId);",
    "A(t8.kind==='thmill'&&t8.p===1.25&&t8.nr>=2&&t8.d<8-1.082532*1.25&&t8.d>=0.45*8,'1b : fraise à fileter M8 créée : Ø'+t8.d+', '+t8.nr+' dents de pas 1,25, entre dans le Ø mineur');",
    "A(t10.kind==='thmill'&&t10.p===1.5&&t10!==t8,'1c : une autre fraise pour le pas 1,5 du M10 (Ø'+t10.d+')');",
    // ── trajectoire M8 (filet à droite, en avalant, de bas en haut)
    "const H=o8.holes.find(h=>Math.abs(h.y-15)<1e-6),R8=(8-t8.d)/2;",
    "const one=function(o,h){return faoOpMoves(o,S).filter(m=>Math.hypot(m.x-h.x,m.y-h.y)<12);};",
    "const mv8=one(o8,H),hel=mv8.filter(m=>m.arc&&Math.abs(Math.hypot(m.arc.i,m.arc.j)-R8)<1e-6);",
    "A(hel.length>=4&&hel.every(m=>!m.arc.cw)&&hel.every(m=>Math.abs(Math.hypot(m.x-H.x,m.y-H.y)-R8)<1e-6),'2a : hélice en G3 (avalant) au rayon '+R8.toFixed(3)+' = (Ø8 − Ø'+t8.d+')/2 ('+hel.length+' quarts)');",
    "let up=true;for(let i=1;i<hel.length;i++)if(hel[i].z<hel[i-1].z-1e-9&&Math.abs(hel[i].z-hel[i-1].z)<1)up=false;",
    "const dz=hel.slice(1).map((m,i)=>m.z-hel[i].z).filter(v=>Math.abs(v)<1);",
    "A(up&&dz.every(v=>Math.abs(v-1.25/4)<1e-6),'2b : filet à droite : monte de 1,25/4 par quart de tour');",
    "const zc=mv8.filter(m=>!m.r).map(m=>m.z),zmin=Math.min.apply(null,zc),zmax=Math.max.apply(null,zc);",
    "A(Math.abs(zmin-28)<1e-6,'2c : pointe de la fraise au bout de la longueur filetée (Z28 = 40 − 12)');",
    "A(zmax+t8.nr*1.25>=40,'2d : la rangée du haut sort par le dessus (Z max '+zmax.toFixed(3)+' + '+t8.nr+' × 1,25 ≥ 40)');",
    "const nSeg=mv8.filter(m=>m.arc&&Math.abs(Math.hypot(m.arc.i,m.arc.j)-R8/2)<1e-6).length/2;",
    "A(nSeg===faoThMillSegs(28,40,1.25,t8.nr,false).length,'2e : entrée et sortie en quart d’arc tangent à chaque tronçon ('+nSeg+')');",
    // ── filet à gauche : de haut en bas
    "const HL=o10.holes[0],R10=(10-t10.d)/2,mvL=one(o10,HL),helL=mvL.filter(m=>m.arc&&Math.abs(Math.hypot(m.arc.i,m.arc.j)-R10)<1e-6);",
    "const dzL=helL.slice(1).map((m,i)=>m.z-helL[i].z).filter(v=>Math.abs(v)<1);",
    "A(helL.length>=4&&helL.every(m=>!m.arc.cw)&&dzL.every(v=>Math.abs(v+1.5/4)<1e-6),'3a : M10-LH : G3 en descendant de 1,5/4 par quart (filet à gauche en avalant)');",
    "A(Math.abs(Math.min.apply(null,mvL.filter(m=>!m.r).map(m=>m.z))-30)<1e-6,'3b : M10-LH : fin du filet à Z30 (longueur 10)');",
    // ── passes radiales, correction de cote, mono-dent
    "o8.thPasses=3;o8.coteCor=0.04;const mvP=one(o8,H),Rs=[...new Set(mvP.filter(m=>m.arc&&Math.abs(Math.hypot(m.arc.i,m.arc.j)-Math.hypot(m.x-H.x,m.y-H.y))<1e-6).map(m=>Math.hypot(m.x-H.x,m.y-H.y)).map(r=>+r.toFixed(4)))].sort((a,b)=>a-b);",
    "const Rmin=(8-1.082532*1.25-t8.d)/2;",
    "A(Rs.length===3&&Math.abs(Rs[2]-(R8+0.02))<1e-4&&Math.abs(Rs[0]-(Rmin+(R8-Rmin)/3))<1e-4,'4a : 3 passes radiales ('+Rs.join(' / ')+'), la dernière + 0,02 au rayon (correction de cote +0,04)');",
    "delete o8.thPasses;delete o8.coteCor;",
    "t8.nr=1;const mvM=one(o8,H),helM=mvM.filter(m=>m.arc&&Math.abs(Math.hypot(m.arc.i,m.arc.j)-R8)<1e-6);",
    "A(helM.length===Math.ceil((40-(28+1.25/8))/1.25*4)&&helM.every((m,i)=>!i||m.z>helM[i-1].z),'4b : mono-dent : une hélice continue de '+helM.length+' quarts jusqu’au dessus');",
    "t8.nr=Math.ceil(12/1.25);",
    // ── avance au centre de la fraise
    "const C=faoOpCutting(o8,S),F0=faoToolSF(t8,S).f;",
    "A(Math.abs(C.f-Math.round(F0*(8-t8.d)/8))<=1,'5a : avance au centre de la fraise = '+F0+' × (8 − '+t8.d+')/8 = '+C.f);",
    // ── G-code
    "const g=faoPost(S,'siemens630').code,fg=faoPost(S,'fagor8065').code;",
    "A(!/CYCLE84/.test(g)&&!/G84/.test(fg),'6a : aucun cycle de taraudage (CYCLE84 / G84)');",
    "A(/\\nG3 X[-\\d.]+ Y[-\\d.]+ Z[-\\d.]+ I[-\\d.]+ J[-\\d.]+/.test(g)&&/G3 X[-\\d.]+ Y[-\\d.]+ Z[-\\d.]+ I/.test(fg),'6b : hélices en G3 avec Z (Siemens et Fagor)');",
    "o8.helixComp='control';const gc=faoPost(S,'siemens630').code;",
    "A((gc.match(/G41 G1/g)||[]).length===2*faoThMillSegs(28,40,1.25,t8.nr,false).length&&(gc.match(/G40 G1/g)||[]).length===(gc.match(/G41 G1/g)||[]).length,'6c : correcteur Machine : G41 à l’entrée et G40 à la sortie de chaque tronçon');",
    "const ij=(gc.match(/G3 [^\\n]*I(-?[\\d.]+) J(-?[\\d.]+)/g)||[]).map(l=>{const m=l.match(/I(-?[\\d.]+) J(-?[\\d.]+)/);return Math.hypot(+m[1],+m[2]);});",
    "A(ij.some(r=>Math.abs(r-4)<2e-3),'6d : correcteur Machine : hélice programmée au Ø nominal (rayon 4)');",
    "delete o8.helixComp;",
    // ── fraise trop grosse
    "const tb=Object.assign({},t8,{id:'TB',num:99,d:7});S.tools.push(tb);o8.toolId='TB';",
    "A(faoOpMoves(o8,S).filter(m=>!m.r).length===0,'7a : fraise Ø7 dans un M8 (Ø mineur 6,65) : aucun parcours');",
    "o8.toolId=t8.id;S.tools.pop();",
    // ── outil : fichier, clé de cache
    "A(faoKindLabel('thmill')==='Fraise à fileter'&&FAO_TOOL_KINDS.indexOf('thmill')>=0,'8a : type d’outil « Fraise à fileter » (fiche, fichier d’outils)');",
    "const k1=JSON.stringify(faoToolKeyObj(t8));t8.nr=3;A(JSON.stringify(faoToolKeyObj(t8))!==k1,'8b : changer les rangées de dents refait le parcours (clé de cache)');",
    // ── V1.3.38 : vraie forme (dents en V) et correction de Ø
    "t8.nr=Math.ceil(12/1.25);const tpT=faoToolThTp(t8),P8=tpT.th.pts,R0=t8.d/2,Ht=0.6134*1.25;",
    "A(tpT.th.nr===t8.nr&&P8.filter(q=>Math.abs(q[0]-R0)<1e-9).length===2*t8.nr&&P8.every(q=>q[0]<=R0+1e-9)&&Math.abs(Math.min.apply(null,P8.slice(1).map(q=>q[0]))-Math.min(R0-Ht,faoToolDims(t8).dDeg.v/2))<1e-9,'9a : fraise à fileter en vraie forme : '+t8.nr+' dents en V (crête Ø'+t8.d+', pied à '+Ht.toFixed(3)+' sous la crête)');",
    "const fl=P8.filter((q,i)=>i>0&&P8[i-1][0]<q[0]-1e-9&&P8[i-1][1]<q[1]).map((q,i)=>{const a=P8[P8.indexOf(q)-1];return Math.atan2(q[1]-a[1],q[0]-a[0])*180/Math.PI;});",
    "A(fl.length===t8.nr&&fl.every(v=>Math.abs(v-30)<1e-6),'9b : flancs à 60° (30° de chaque côté de la normale à l’axe)');",
    "A(faoTipSig(tpT)!==faoTipSig([[0,0],[R0,0]]),'9c : signature d’outil propre (le moteur et l’affichage refont la forme)');",
    "const st={x0:7,y0:7,z0:24,x1:23,y1:23,z1:40},E=faoSdfCreate(st,0.12);",
    "const mvS=faoOpMoves(o8,S);let pv=null;mvS.forEach(m=>{if(pv&&!m.r&&Math.hypot(m.x-H.x,m.y-H.y)<6&&Math.hypot(pv.x-H.x,pv.y-H.y)<6){",
    "  const seg=m.arc?faoArcSegs(pv,m).map(q=>({x:q[0],y:q[1],z:q[2]})):[{x:m.x,y:m.y,z:m.z}];let a=pv;seg.forEach(b=>{faoEngCarve(E,a,b,t8.d/2,0,tpT,null);a=b;});}pv=m;});",
    "const smp=(x,y,z)=>{const i=Math.round((x-E.lo[0])/E.p),j=Math.round((y-E.lo[1])/E.p),k=Math.round((z-E.lo[2])/E.p);return E.F[(k*E.n[1]+j)*E.n[0]+i];};",
    "const rm=(8+8-1.082532*1.25)/4;let ch=0,prev=null;for(let z=29.5;z<=38.5;z+=0.03){const v=smp(H.x+rm,H.y,z)<0;if(prev!==null&&v!==prev)ch++;prev=v;}",
    "const zc0=smp(H.x+2.5,H.y,33)>0&&smp(H.x+4.6,H.y,33)<0;",
    "A(ch>=12&&zc0,'9d : moteur « Lisse » : un VRAI filet dans la matière — au rayon '+rm.toFixed(2)+', '+ch+' passages matière / vide sur 9 mm (≈ 2 par pas de 1,25)');",
    "o8.dCor=-0.1;const hc=one(o8,H).filter(m=>m.arc&&Math.abs(Math.hypot(m.arc.i,m.arc.j)-(R8+0.05))<1e-6);",
    "A(faoToolDCorOk(t8)&&hc.length>=4,'9e : Correction Ø −0,1 (comme l’alésage fraisé) : hélice au rayon '+(R8+0.05).toFixed(3)+' (fraise vue Ø'+(t8.d-0.1).toFixed(2)+')');",
    "delete o8.dCor;",
    "return out;"
  ].join('\n');
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log('=== V1.3.34 : filetage à la fraise ===');
  (o.log||[]).filter(Boolean).forEach(m=>console.log('  ✓ '+m));
  if(o.fails&&o.fails.length){o.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1200));process.exit(1);});
