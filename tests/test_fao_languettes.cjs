// V1.41.0 (Fred, 23/12 : « manque usinages sur une arête ! ») : brut restant — une ébauche laisse 0,5 mm contre une
// paroi verticale ; la carte du brut est lue au centre de mailles de 0,75 mm, la languette pouvait tomber entre deux.
// Pièce : dessus à z 0, marche verticale de 2,3 mm à y = P, fond plat devant. Fraise D25 R1 le long de la paroi.
//  1. languette vue quel que soit le calage de la paroi sur la carte (et l'ancienne lecture en manquait) ;
//  2. paroi déjà à la cote : aucune reprise ; 3. clé : seules les finitions en brut restant changent ;
//  4. arcs, pentes et 3+2 : mêmes cotes dans les carreaux fins que dans la carte.
const vm = require('vm');
const { loadApp } = require('./appvm.cjs');
let ko = 0; const A = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) ko++; };
const { ctx } = loadApp();
const r = JSON.parse(vm.runInContext(`(function(){
  const s=faoDefaultSetup();s.name='LANG';s.stock={x0:0,y0:0,z0:-20,x1:80,y1:60,z1:0};
  s.tools=[{id:'T1',num:1,name:'D25R1',kind:'bull',d:25,cornerR:1,flutes:3,vc:250,fz:0.1},{id:'T2',num:2,name:'B6',kind:'ball',d:6,cornerR:3,flutes:2,vc:200,fz:0.1}];
  const eb={id:'e',on:true,type:'rough3d',toolId:'T1',ap:5,ae:5,ztop:0,zbot:-2.3},fi={id:'f',on:true,type:'geofinish',traj:'scallop',step:0.35,toolId:'T2',ztop:0,zbot:-2.3,brut:'restant'};
  s.ops=[eb,fi];doc.fao={setups:[s],activeSetupId:s.id};
  let mv=[];const garde=faoRestMovesOf;faoRestMovesOf=function(){return mv;};
  const T=faoToolById(s,'T2');
  const essai=function(P,L,arc){ // paroi à y = P, laisse L ; la boule est posée au fond, puis remonte la paroi
    const z=-2.3,y=P-L-12.5;mv=[{r:1,x:-20,y:y,z:5},{r:1,x:-20,y:y,z:z}];
    if(arc){mv.push({r:0,x:40,y:y,z:z,arc:{i:30,j:-4000,cw:true}});mv.push({r:0,x:100,y:y,z:z});}else mv.push({r:0,x:100,y:y,z:z});
    for(let q=y-10;q>-15;q-=10){mv.push({r:1,x:100,y:q,z:5});mv.push({r:1,x:100,y:q,z:z});mv.push({r:0,x:-20,y:q,z:z});}
    faoRestMemo=null;const M=faoRestMap(fi,s,6,0),ign=0.1875;
    const vu=function(eng){let n=0;for(let x=20;x<=60;x+=5){let v=false;for(let d=2.9;d>0.2&&!v;d-=0.1){const zz=Math.max(z,-(3-Math.sqrt(9-d*d)));if(eng(x,P-d,zz))v=true;}if(v)n++;}return n;};
    return {fin:vu(faoRestEngFn(M,T,6,ign,true)),av:vu(faoRestEngFn(M,T,6,ign)),n:M.fins().n,M:M};
  };
  const o={lang:[],fini:[],carr:0};
  for(let k=0;k<15;k++){const a=essai(40+k*0.05,0.5),b=essai(40+k*0.05,0);o.lang.push([a.fin,a.av]);o.fini.push([b.fin,b.av]);o.carr=Math.max(o.carr,a.n);}
  o.mince=[];for(let k=0;k<15;k++)o.mince.push(essai(40+k*0.05,0.3).fin);
  // carreaux et carte : même cote au même point
  const ec=function(M){const F=M.fins();let e=0,n=0;F.tuiles.forEach(function(t){if(!t)return;const g=t.g,m=(g.nx-1)/2;if(m%1)return;const v=g.h[m*g.nx+m],w=M.raw(g.ox+(m+0.5)*g.pas,g.oy+(m+0.5)*g.pas);n++;const d=(v===w)?0:Math.abs(v-w);if(!(d<=e))e=d;});return [n,e];};
  o.ecD=ec(essai(40.2,0.5).M);
  mv=[{r:1,x:0,y:20,z:5},{r:1,x:0,y:20,z:-1},{r:0,x:30,y:20,z:-3},{r:0,x:50,y:20,z:-3,arc:{i:10,j:0,cw:true}},{r:0,x:80,y:25,z:-1}];faoRestMemo=null;
  o.ecA=ec(faoRestMap(fi,s,6,0));
  faoRestMovesOf=garde;
  // clé
  const src=String(faoOpMovesKey);o.cle=/faoRestFin\\(op\\)\\|\\|faoRestPost\\(op\\)\\)dep=\\['languettes'/.test(src);
  return JSON.stringify(o);
})()`, ctx));
console.log('  languette 0,5 [avec, avant] : ' + JSON.stringify(r.lang)); console.log('  paroi finie : ' + JSON.stringify(r.fini)); console.log('  languette 0,3 : ' + JSON.stringify(r.mince), 'écarts', r.ecD, r.ecA);
A(r.lang.every(v => v[0] === 9), 'languette de 0,5 mm vue sur toute la paroi, pour 15 calages');
A(r.lang.some(v => v[1] === 0), 'l’ancienne lecture la manquait pour certains calages (témoin)');
A(r.mince.every(v => v === 9), 'languette de 0,3 mm vue pour 15 calages');
A(r.fini.every(v => v[0] === 0), 'paroi déjà à la cote : aucune reprise');
A(r.carr > 0 && r.carr < 600, 'seul le bord du plat est affiné (' + r.carr + ' mailles)');
A(r.ecD[0] > 50 && r.ecD[1] < 1e-3, 'droites : mêmes cotes que la carte');
A(r.ecA[0] > 50 && r.ecA[1] < 1e-3, 'pentes et arcs : mêmes cotes que la carte');
A(r.cle, 'marque de clé posée sur les finitions en brut restant');
console.log(ko ? '\nÉCHEC : ' + ko : '\nTOUT VERT'); process.exit(ko ? 1 : 0);
