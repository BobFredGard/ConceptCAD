// V1.8.26 : couleur par outil sur la matière simulée (src/88-fao-74-couleurs-outils.js).
// Partie logique (sans carte graphique) : numéro de l'outil de chaque point, ordre d'entrée en jeu,
// numéro transmis avec chaque coupe (faoEngSegments), case et légende. La taille et le rendu sur la
// carte graphique sont vérifiés par tests/browser/gpu.spec.cjs (npm run test:gpu).
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=[
    "const out={fails:[],log:[]};const A=(c,m)=>{if(!c)out.fails.push(m);else out.log.push(m);};",
    "const S=faoSetup();const job=faoDefaultJob();",
    "S.stock={x0:0,y0:0,z0:0,x1:100,y1:80,z1:40};S.tools=job.tools;S.holders=[];",
    "const T2=S.tools.find(t=>t.id!=='T1');",
    "const poche=(id,tool,zbot)=>({id:id,type:'pocket',toolId:tool,x0:10,y0:10,x1:90,y1:70,ztop:40,zbot:zbot,ap:5,ae:5});",
    // 2e outil d'abord : les numéros suivent l'ordre d'usinage, pas celui de la bibliothèque
    "S.ops=[poche('oA',T2.id,30),poche('oB','T1',20),poche('oC',T2.id,15)];faoSanitiseOps(S);",
    "A(faoTcOn===true,'1a : couleur par outil cochée par défaut');",
    "A(faoViewerOpen()===true&&!!faoVw,'1b : simulation ouverte');",
    "const vw=faoVw,L=vw.tcList||[];",
    "A(vw.tc&&vw.tc.length===vw.pts.length,'2a : un numéro par point ('+(vw.tc&&vw.tc.length)+')');",
    "A(L.length===2&&L[0].tool.id===T2.id&&L[1].tool.id==='T1','2b : deux outils, numérotés dans l’ordre d’usinage : '+L.map(e=>e.id+'='+e.label).join(', '));",
    "A(L[0].color===FAO_TC_PALETTE[0]&&L[1].color===FAO_TC_PALETTE[1],'2c : couleurs de la palette dans l’ordre');",
    "let bon=true;for(let i=0;i<vw.pts.length;i++){const t=vw.tl[i];const att=t?(t.id===T2.id?1:2):0;if(vw.tc[i]!==att)bon=false;}",
    "A(bon,'2d : chaque point porte le numéro de son outil (la 3e poche reprend le n° 1)');",
    "A(/^T\\d/.test(L[1].label)&&L[1].label.indexOf('T1')===0,'2e : libellé de la légende : « '+L[1].label+' »');",
    // numéro transmis avec chaque coupe, tout le parcours joué
    "vw.t=vw.T;const vus=new Set();let n=0,faux=0;",
    "faoEngSegments(vw,null,(a,b,r,cr,tp,ax,ti)=>{n++;vus.add(ti);if(!(ti===1||ti===2))faux++;});",
    "A(n>10&&faux===0&&vus.has(1)&&vus.has(2),'3a : '+n+' coupes, chacune avec le numéro de son outil (1 et 2)');",
    "const n1=[];faoEngSegments(Object.assign({},vw,{tc:null}),null,(a,b,r,cr,tp,ax,ti)=>n1.push(ti));",
    "A(n1.length===n&&n1.every(v=>v===0),'3b : sans numéros (autre appelant) : 0 = couleur de la matière');",
    // case et légende
    "A(!!faoVwTcChk&&faoVwTcChk.checked===true,'4a : case « couleur par outil » dans la barre de lecture');",
    "A(!!faoVwTcLeg&&faoVwTcLeg.style.display==='block'&&faoVwTcLeg.innerHTML.indexOf(L[0].label)>=0,'4b : légende affichée avec les outils');",
    "faoTcSet(false);",
    "A(faoTcOn===false&&faoVwTcLeg.style.display==='none'&&faoVwTcChk.checked===false,'4c : décochée : légende cachée, case décochée (choix gardé dans le navigateur : localStorage, absent du banc)');",
    "A(faoTcUniforms().fsTcOn.value===0,'4d : décochée : les shaders gardent l’aspect de la matière');",
    "faoTcSet(true);A(faoTcUniforms().fsTcOn.value===1&&faoVwTcLeg.style.display==='block','4e : recochée');",
    "faoViewerClose();A(faoVwTcLeg.style.display==='none','4f : légende retirée en quittant la simulation');",
    // palette : au-delà de 12 outils, les couleurs tournent
    "A(faoTcColor(13)===faoTcColor(1)&&faoTcColor(12)!==faoTcColor(1),'5a : 12 couleurs qui tournent');",
    "A(faoTcLabel({num:4,name:'Boule D8',d:8})==='T4 Boule D8 Ø8'&&faoTcLabel({num:2,name:'Ø6',d:6})==='T2 Ø6','5b : libellés T + nom + Ø (Ø pas répété)');",
    "return out;"
  ].join('\n');
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx,{filename:'fao_couleur_outil.js'});
  console.log('=== V1.8.26 : couleur par outil dans la simulation ===');
  (o.log||[]).forEach(m=>console.log('  ✓ '+m));
  if(o.fails&&o.fails.length){o.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,900));process.exit(1);});
