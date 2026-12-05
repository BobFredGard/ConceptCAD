// FAO — V1.5.32 : ligne de balayage robuste (Fred, 04/12, MERLIN-45-001 : « il y a un manque sur l'opération 5,
// dans un virage »). Cause : deux bords d'une section qui se rejoignent à un rien près (1e-7 mm), une rangée de la
// grille qui passe entre leurs deux bouts → un seul bord compté, toute la rangée basculée (ligne de matière
// fantôme en travers du canal, virage non vidé ; selon le calage de la grille).
// Carré 0..10 dont les côtés gauche et droit sont coupés en deux à y = 5 avec ce petit écart :
//  1. faoPiPrimsMask : la rangée y = 5 est pleine de 0 à 10 et vide dehors, comme ses voisines ;
//  2. faoScanIntervals : un seul intervalle [0, 10] à y = 5 ;
//  3. faoSliceHit : (5, 5) dedans, (-3, 5) et (13, 5) dehors ;
//  4. faoPiPolyMask : même résultat sur un contour fermé dont un sommet est sur la rangée.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
const r=vm.runInContext(`(function(){
  const ATT=[];const att=(ok,m)=>{if(!ok)ATT.push(m);};
  const e1=5+0.5e-7,e2=5+1.5e-7;
  const segs=[[0,0,10,0],[10,0,10,e1],[10,e2,10,10],[10,10,0,10],[0,10,0,e2],[0,e1,0,0]];
  const prims=segs.map(function(s){return {k:'s',ax:s[0],ay:s[1],bx:s[2],by:s[3]};});
  for(const dec of [0,1e-7,-1e-7,0.5e-7]){
    const G={g:0.1,X0:-5,Y0:-0.05+dec,nx:200,ny:120};
    const M=faoPiPrimsMask(prims,G);
    const j=Math.round((5-G.Y0)/G.g-0.5);
    let dedans=0,dehors=0;for(let i=0;i<G.nx;i++){const x=G.X0+(i+0.5)*G.g;if(M[j*G.nx+i]){if(x>0&&x<10)dedans++;else dehors++;}}
    att(dedans===100&&dehors===0,'1 : rangée y = 5 (décalage '+dec+') : '+dedans+' mailles dedans, '+dehors+' dehors');
  }
  for(const y of [5,e1,e2,5+1e-7,5-1e-7]){
    const I=faoScanIntervals(segs,y);
    att(I.length===1&&Math.abs(I[0][0])<1e-6&&Math.abs(I[0][1]-10)<1e-6,'2 : intervalles à y = '+y+' : '+JSON.stringify(I));
    att(faoSliceHit(segs,5,y,0.1)===true&&faoSliceHit(segs,-3,y,0.1)===false&&faoSliceHit(segs,13,y,0.1)===false,'3 : dedans / dehors à y = '+y);
  }
  const loop=[[0,0],[10,0],[10,5],[12,7],[10,10],[0,10]];
  const G={g:0.1,X0:-5,Y0:-0.05,nx:220,ny:120};
  const P=faoPiPolyMask(loop,G),j=Math.round((5-G.Y0)/G.g-0.5);
  let n=0;for(let i=0;i<G.nx;i++)if(P[j*G.nx+i])n++;
  att(n===100,'4 : contour fermé, sommet sur la rangée : '+n+' mailles');
  return ATT;
})()`,ctx);
if(r.length){console.log('KO :\n - '+r.join('\n - '));process.exit(1);}
console.log('OK balayage robuste (masque, intervalles, dedans/dehors)');
