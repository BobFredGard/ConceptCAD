// FAO — V1.8.37 : surépaisseur NÉGATIVE des passes de finition (Fred : « Surépaisseurs négatives
// sont-elles possibles ? » « pour les passes de finition »).
// (1) bornes : faoLaisseFin (outil réduit d'au plus son rayon de bout − 0,01), faoLaisseMinOp
//     (limite affichée par la case selon la fraise) ;
// (2) descente d'outil : boule et torique descendent de |L| sur un plan, fraise droite jamais ;
// (3) Finition 3D parallèle et crêtes constantes : le fond est fini |L| sous la cote ;
// (4) Finition parois : la case « Surépaisseur » arrive enfin au calcul (positive et négative) ;
// (5) faces intouchables : la marge reste entière avec une laisse négative.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const out=vm.runInContext(`(function(){
    const P=[]; const A=(ok,m)=>P.push((ok?'OK   ':'ECHEC')+' : '+m);
    const near=(a,b,e)=>Math.abs(a-b)<=(e||1e-3);
    // --- 1. bornes
    A(faoLaisseFin(0.2,3)===0.2&&faoLaisseFin(-0.2,3)===-0.2,'faoLaisseFin : ±0,2 gardés avec un rayon de 3');
    A(near(faoLaisseFin(-5,3),-2.99),'faoLaisseFin : -5 borné à -(3-0,01) = '+faoLaisseFin(-5,3));
    A(faoLaisseFin(-0.2,0)===0,'faoLaisseFin : rayon 0 (fraise droite en 3D) → 0');
    A(faoLaisseFin('x',3)===0,'faoLaisseFin : valeur illisible → 0');
    const job={tools:[{id:'B',kind:'ball',d:6},{id:'T',kind:'bull',d:10,cornerR:2},{id:'F',kind:'flat',d:8}]};
    const mo=function(id,m){return faoLaisseMinOp(job,{toolId:id},m);};
    A(mo('B','3d')===-2.99&&mo('T','3d')===-1.99&&mo('F','3d')===0,'limite 3D : boule -2,99, torique -1,99, droite 0 ('+[mo('B','3d'),mo('T','3d'),mo('F','3d')]+')');
    A(mo('F','parois')===-3.99&&mo('T','parois')===-2.99&&mo('F','2d')===-3.99,'limite parois / contour : droite -3,99, torique -2,99 ('+[mo('F','parois'),mo('T','parois'),mo('F','2d')]+')');
    // --- 2. descente d'outil sur un plan z=0
    const pl={v:[[-50,-50,0],[50,-50,0],[50,50,0],[-50,50,0]],t:[[0,1,2],[0,2,3]]};
    const tb=function(k,cr,l){return faoScDropper(pl,k,6,cr,l).tip(0,0);};
    A(near(tb('ball',3,-0.2),-0.2)&&near(tb('ball',3,0.2),0.2)&&near(tb('ball',3,0),0),'boule : pointe à -0,2 / +0,2 / 0 ('+[tb('ball',3,-0.2),tb('ball',3,0.2),tb('ball',3,0)].map(v=>v.toFixed(4))+')');
    A(near(tb('bull',1,-0.2),-0.2)&&near(tb('bull',1,0.2),0.2),'torique : pointe à -0,2 / +0,2 ('+[tb('bull',1,-0.2),tb('bull',1,0.2)].map(v=>v.toFixed(4))+')');
    A(near(tb('flat',0,-0.2),0),'fraise droite : fond inchangé ('+tb('flat',0,-0.2)+')');
    // --- 3. finitions 3D sur une cuvette (fond z=0, paroi à 45°)
    const hf=function(x,y){const ax=Math.max(0,Math.abs(x)-25),ay=Math.max(0,Math.abs(y)-5);return Math.max(0,Math.min(10,Math.hypot(ax,ay)-10));};
    const v=[],t=[];const X=60,Y=40,h=1,nx=2*X/h,ny=2*Y/h;
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){const x=-X+i*h,y=-Y+j*h;v.push([x,y,hf(x,y)]);}
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,b=a+1,c=a+nx+1,d=c+1;t.push([a,b,d]);t.push([a,d,c]);}
    const cuv={v:v,t:t};
    const zone=function(x,y){return Math.abs(x)<=50&&Math.abs(y)<=30;};
    const fond=function(mv){let lo=1/0,hi=-1/0,n=0;mv.forEach(function(m){if(m.r||m.ent||m.tr)return;if(Math.abs(m.x)<20&&Math.abs(m.y)<3){n++;if(m.z<lo)lo=m.z;if(m.z>hi)hi=m.z;}});return {lo:lo,hi:hi,n:n};};
    [['parallèle',faoGenGeoFinish],['crêtes constantes',faoGenScallop]].forEach(function(G){
      const f0=fond(G[1](cuv,{step:1,toolD:6,kind:'ball',laisse:0,secu:30,zoneAt:zone}));
      const fn=fond(G[1](cuv,{step:1,toolD:6,kind:'ball',laisse:-0.15,secu:30,zoneAt:zone}));
      const fp=fond(G[1](cuv,{step:1,toolD:6,kind:'ball',laisse:0.15,secu:30,zoneAt:zone}));
      A(f0.n>20&&near(f0.lo,0,0.002)&&near(f0.hi,0,0.002),G[0]+' : fond à la cote ('+f0.n+' points, '+f0.lo.toFixed(4)+' … '+f0.hi.toFixed(4)+')');
      A(fn.n>20&&near(fn.lo,-0.15,0.002)&&near(fn.hi,-0.15,0.002),G[0]+' : laisse -0,15 → fond à -0,15 ('+fn.lo.toFixed(4)+' … '+fn.hi.toFixed(4)+')');
      A(fp.n>20&&near(fp.lo,0.15,0.002),G[0]+' : laisse +0,15 → fond à +0,15 ('+fp.lo.toFixed(4)+')');
    });
    // --- 4. Finition parois : poche 60×40 à z=5 dans un bloc 100×80×10
    const V=[[0,0,0],[100,0,0],[100,80,0],[0,80,0],[0,0,10],[100,0,10],[100,80,10],[0,80,10],
             [20,20,5],[80,20,5],[80,60,5],[20,60,5],[20,20,10],[80,20,10],[80,60,10],[20,60,10],
             [0,20,10],[100,20,10],[100,60,10],[0,60,10]];
    const T=[[0,2,1],[0,3,2],[0,1,5],[0,5,4],[2,3,7],[2,7,6],[0,4,16],[0,16,19],[0,19,7],[0,7,3],
             [1,2,6],[1,6,18],[1,18,17],[1,17,5],[4,5,17],[4,17,13],[4,13,12],[4,12,16],
             [6,7,19],[6,19,15],[6,15,14],[6,14,18],[16,12,15],[16,15,19],[13,17,18],[13,18,14],
             [8,9,10],[8,10,11],[8,13,9],[8,12,13],[10,15,11],[10,14,15],[8,11,15],[8,15,12],[9,13,14],[9,14,10]];
    const arr=[];T.forEach(function(tt){tt.forEach(function(k){arr.push(V[k][0],V[k][1],V[k][2]);});});
    bodies.length=0;
    bodies.push({id:'b1',kind:'import',visible:true,mesh:{visible:true,matrixWorld:null,geometry:{attributes:{position:{array:Float32Array.from(arr),count:arr.length/3}},index:null}}});
    const s=faoDefaultSetup(); s.name='LN';
    s.stock={x0:0,y0:0,z0:0,x1:100,y1:80,z1:10};
    s.tools=[{id:'T2',num:2,name:'D6',kind:'flat',d:6,cornerR:0,flutes:3,vc:250,fz:0.04}];
    const lim={mode:'rect',x0:20,y0:20,x1:80,y1:60};
    const G={id:'g',on:true,toolId:'T2',type:'geofinish',traj:'parois',ztop:10,zbot:5,laisse:0,radial:0,axial:0,sens:'avalant',entry:'circ',limit:lim};
    s.ops=[G];
    doc.fao={setups:[s],activeSetupId:s.id};
    faoRoot();
    const inP=function(m){return m.x>19&&m.x<81&&m.y>19&&m.y<61;};
    const ext=function(){faoRoot();const c=faoOpMoves(G,s).filter(function(m){return !m.r&&!m.ent&&inP(m);});
      let mn=1/0,mx=-1/0;c.forEach(function(m){if(m.x<mn)mn=m.x;if(m.x>mx)mx=m.x;});return {n:c.length,mn:mn,mx:mx};};
    const e0=ext();
    G.laisse=-0.2;
    const en=ext();
    G.laisse=0.3;
    const ep=ext();
    A(e0.n>0&&near(e0.mn,23,0.01)&&near(e0.mx,77,0.01),'parois, laisse 0 : x '+e0.mn.toFixed(3)+' … '+e0.mx.toFixed(3)+' (23 … 77)');
    A(en.n>0&&near(en.mn,22.8,0.01)&&near(en.mx,77.2,0.01),'parois, laisse -0,2 : x '+en.mn.toFixed(3)+' … '+en.mx.toFixed(3)+' (22,8 … 77,2)');
    A(ep.n>0&&near(ep.mn,23.3,0.01)&&near(ep.mx,76.7,0.01),'parois, laisse +0,3 (ignorée avant V1.8.37) : x '+ep.mn.toFixed(3)+' … '+ep.mx.toFixed(3)+' (23,3 … 76,7)');
    // --- 5. intouchables : la marge ne diminue pas avec une laisse négative (même descente qu'à 0)
    const src=String(faoProtectFn);
    A(src.indexOf('Math.max(0,+laisse||0)+m')>=0,'intouchables : marge comptée sans la laisse négative');
    return P.join('\\n');
  })()`,ctx,{filename:'fao_laisse_negative.js'});
  console.log(out);
  process.exit(/ECHEC/.test(out)?1:0);
})().catch(e=>{console.log('FATAL',e&&e.stack||e);process.exit(1);});
