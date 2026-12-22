// FAO — V1.35.2 (Fred, 22/12/2026 : « oui ») : GÉODÉSIQUE, descente en rapide avant une passe.
// Elle s'arrêtait 0,5 mm au-dessus de la pièce FINIE, sans compter la matière laissée par l'ébauche :
// le flanc de la boule entrait dans cette matière en rapide (« Malaxeur Retard » : ≈ 1 mm).
// faoPlongeesSurBrut arrête le rapide 0,5 mm au-dessus de la matière restante sous la fraise ;
// la suite de la descente se fait à l'avance d'entrée. Là où il ne reste rien, rien ne change.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
const out=vm.runInContext(`(function(){
  const P=[];const A=function(ok,m){P.push((ok?'OK   ':'ECHEC')+' : '+m);};
  if(typeof faoPlongeesSurBrut!=='function'){A(false,'faoPlongeesSurBrut existe');return P;}
  // carte de matière restante : 100 × 100, maille 0,5 ; matière à z = 10 pour x > 10 (pièce finie à z = 8), rien ailleurs (z = 8)
  const p=0.5,nx=200,ny=200,h=new Float32Array(nx*ny);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)h[j*nx+i]=(i+0.5)*p>10?10:8;
  const M={grid:{h:h,nx:nx,ny:ny,x0:0,y0:0,p:p},pas:p};
  const boule={kind:'ball',d:30},D=30;
  const sim=function(mv){ // plus forte entrée d'un RAPIDE dans la matière (boule), au pas de 0,1 mm
    const env=faoRestEnvFn(boule,D);let pire=0;
    for(let k=1;k<mv.length;k++){const a=mv[k-1],b=mv[k];if(!b.r||b.z>a.z)continue; // les descentes seulement (la remontée part du fond de la passe)
      const L=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z),n=Math.max(1,Math.ceil(L/0.1));
      for(let s=0;s<=n;s++){const x=a.x+(b.x-a.x)*s/n,y=a.y+(b.y-a.y)*s/n,z=a.z+(b.z-a.z)*s/n;
        for(let j=0;j<ny;j++){const cy=(j+0.5)*p-y;if(Math.abs(cy)>15)continue;for(let i=0;i<nx;i++){const cx=(i+0.5)*p-x,d=Math.hypot(cx,cy);if(d>15)continue;
          const e=h[j*nx+i]-(z+env(d));if(e>pire)pire=e;}}}}
    return pire;};
  const passe=function(x){return [{r:1,x:x,y:50,z:60},{r:1,x:x,y:50,z:8.5},{r:0,ent:1,x:x,y:50,z:8},{r:0,x:x,y:60,z:8},{r:1,x:x,y:60,z:60}];};
  // 1. au-dessus de la matière laissée (x = 50) : le rapide s'arrête au-dessus, la descente finit à l'avance
  const a0=passe(50),a=faoPlongeesSurBrut(a0.map(function(m){return Object.assign({},m);}),M,boule,D);
  A(sim(a0)>1.4,'avant : le rapide entre dans la matière laissée ('+sim(a0).toFixed(2)+' mm)');
  A(sim(a)<=0.05,'après : plus aucun rapide dans la matière ('+sim(a).toFixed(2)+' mm)');
  A(a[1].r===1&&a[1].z>=10.5-1e-9&&a[1].z<=11.3,'le rapide s’arrête 0,5 mm au-dessus de la matière (z = '+a[1].z+')');
  A(a.length===a0.length&&a[2].z===8&&a[2].ent===1&&!a[2].r,'la suite de la descente se fait à l’avance d’entrée, même parcours');
  // 2. là où il ne reste rien (x = 2, fraise entièrement... non : la boule déborde) — flanc au-dessus de la matière voisine
  const b0=passe(-10),b=faoPlongeesSurBrut(b0.map(function(m){return Object.assign({},m);}),M,boule,D);
  A(JSON.stringify(b)===JSON.stringify(b0),'rien dessous ni sur le flanc : descente inchangée');
  // 3. flanc seul dans la matière (x = 6 : l’axe est dans le vide, le flanc de la boule au-dessus de la matière)
  const c0=passe(6),c=faoPlongeesSurBrut(c0.map(function(m){return Object.assign({},m);}),M,boule,D);
  A(sim(c0)>0.2&&sim(c)<=0.05&&c[1].z<a[1].z,'flanc seul : rapide relevé juste ce qu’il faut ('+sim(c0).toFixed(2)+' → '+sim(c).toFixed(2)+' mm, z = '+c[1].z+')');
  // 4. sans carte : rien ne change
  A(JSON.stringify(faoPlongeesSurBrut(a0.map(function(m){return Object.assign({},m);}),null,boule,D))===JSON.stringify(a0),'sans carte de matière : inchangé');
  return P;})()`,ctx);
out.forEach(l=>console.log(l));
const ko=out.filter(l=>/^ECHEC/.test(l)).length;
console.log(ko?'*** '+ko+' PROBLEME(S) ***':'*** TOUT PASSE ***');
process.exit(ko?1:0);
