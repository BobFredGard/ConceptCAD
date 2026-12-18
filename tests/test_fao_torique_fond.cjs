// V1.8.42 (Fred : « Pourquoi ce hachage sur ce rayon? », SIRAP-14-002) : passe de bord d'une
// fraise à rayon de coin POSÉE SUR UN FOND, dans un coin arrondi. La pointe n'est alors qu'à
// 1 µm sous la cote cherchée : la recherche du contact n'avançait pas et le contour suivait la
// grille de 0,5 mm (escalier). Ici : poche ronde R30,2 à fond plat, outil D20 r2, laisse 0,5 —
// le contour exact est un cercle de rayon 30,2 − 10 − 0,5 = 19,7.
const vm = require('vm');
const { loadApp } = require('./appvm.cjs');
let ko = 0; const A = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) ko++; };
const { ctx } = loadApp();
const r = JSON.parse(vm.runInContext(`(function(){
  const N=720,R=30.2,zf=-3.31485,v=[[0,0,zf]],t=[];
  for(let i=0;i<N;i++){const a=2*Math.PI*i/N,c=Math.cos(a),s=Math.sin(a);v.push([R*c,R*s,zf],[R*c,R*s,5],[45*c,45*s,5]);}
  for(let i=0;i<N;i++){const p=1+3*i,q=1+3*((i+1)%N);
    t.push([0,p,q],[p,p+1,q],[q,p+1,q+1],[p+1,p+2,q+1],[q+1,p+2,q+2]);}
  const C=faoBullRingSetup({v:v,t:t},{x0:-45,y0:-45,z0:zf,x1:45,y1:45,z1:5},20,2,0.5,null);
  const mesure=function(z){let mn=1/0,mx=0,n=0;
    faoBullRingRuns0(C,z,true,true).forEach(function(q){q.pts.forEach(function(p){const d=Math.hypot(p[0],p[1]);if(d>40)return;n++;if(d<mn)mn=d;if(d>mx)mx=d;});});
    return {mn:mn,mx:mx,n:n};};
  const zL=Math.round((zf+0.00085)*1e6)/1e6;
  const js=mesure(zL);
  // même chemin que la carte graphique : questions groupées, réponses du calcul exact
  const g0=faoGpuMaybe;faoGpuMaybe=function(){return true;};
  const it=faoBullRingPrefetch(C,[zL]);let st=it.next();
  while(!st.done){const X=st.value.faoGpu.pts;
    const Z=new Float64Array(X.length/2);for(let i=0;i<Z.length;i++)Z[i]=C.tipB(X[2*i],X[2*i+1]);st=it.next({faoGpuRes:1,value:Z});}
  faoGpuMaybe=g0;
  const pre=C.pre&&C.pre.get(zL);
  return JSON.stringify({js:js,pre:pre?pre.size:0,fini:!!st.done,gpu:mesure(zL),haut:mesure(zf+2)});
})()`, ctx));
console.log('  ', JSON.stringify(r));
A(r.js.n > 20, 'contour trouvé au niveau du fond (' + r.js.n + ' points)');
A(r.js.mx - r.js.mn < 0.02, 'contour rond, sans escalier : écart ' + (r.js.mx - r.js.mn).toFixed(4) + ' mm');
A(Math.abs(r.js.mx - 19.7) < 0.02, 'au contact de la paroi, laisse comprise : R ' + r.js.mx.toFixed(3));
A(r.pre > 0 && r.fini, 'chemin de la carte graphique parcouru (' + r.pre + ' points)');
A(r.gpu.mn === r.js.mn && r.gpu.mx === r.js.mx && r.gpu.n === r.js.n, 'même contour par la carte graphique');
A(r.haut.mx - r.haut.mn < 0.03, 'au-dessus du fond : contour rond aussi');
console.log(ko ? '\nÉCHEC : ' + ko : '\nTOUT VERT'); process.exit(ko ? 1 : 0);
