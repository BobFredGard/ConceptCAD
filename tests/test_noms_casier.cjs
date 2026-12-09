// V1.7.38 : nommage des faces après une opération (nomsCompleter) — les faces de l'entrée sont rangées par
// surface (nomsCasier) au lieu d'être toutes comparées à chaque face neuve. Contrôle : pour des plans et des
// cylindres tirés au hasard (dont des quasi-égaux, à la tolérance près, et des cases voisines), les candidats
// trouvés par le casier sont EXACTEMENT ceux de l'ancienne recherche complète, dans le même ordre.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
const {ctx}=loadApp();
const R=vm.runInContext(`(()=>{
  let graine=7;const alea=()=>{graine=(graine*16807)%2147483647;return graine/2147483647;};
  const norm=v=>{const l=Math.hypot(v[0],v[1],v[2]);return v.map(x=>x/l);};
  const dirs=[[0,0,1],[0,0,-1],[1,0,0],[0.7071067811865476,0.7071067811865475,0],norm([1,2,3])];
  const surf=()=>{
    const k=alea()<0.55?'pl':(alea()<0.85?'cy':'co');
    const n=dirs[Math.floor(alea()*dirs.length)];
    const base=[Math.round(alea()*4)*2.5,Math.round(alea()*4)*2.5,Math.round(alea()*4)*0.0005];
    const p=base.map(x=>x+(alea()<0.5?(alea()-0.5)*2e-5:0)); // décalages sous la tolérance (1e-4)
    if(k==='pl')return {k,n,p};
    if(k==='cy')return {k,a:n,p,r:[2.5,2.5004,2.50005,3,0.0005][Math.floor(alea()*5)]};
    return {k,a:n,apex:p,semi:0.5};
  };
  const L=[];for(let i=0;i<400;i++)L.push({nom:'F'+i,d:surf(),c:[alea(),alea(),alea()],i});
  const M=nomsCasier(L);
  let ok=0,ko=0,trouves=0;const err=[];
  for(let j=0;j<600;j++){
    const d=surf();
    const ancien=L.filter(q=>occSameSurf(q.d,d)).map(q=>q.nom).join(',');
    const neuf=nomsCasierVoisins(M,d).filter(q=>occSameSurf(q.d,d)).map(q=>q.nom).join(',');
    if(ancien===neuf){ok++;if(ancien)trouves++;}else{ko++;if(err.length<3)err.push(JSON.stringify(d)+' : '+ancien+' ≠ '+neuf);}
  }
  const P=['  '+(ko?'✗':'✓')+' même liste de candidats : '+ok+'/'+(ok+ko)+' ('+trouves+' avec au moins un candidat)'];
  if(trouves<50)P.push('  ✗ trop peu de cas avec candidats : '+trouves);
  err.forEach(e=>P.push('    '+e));
  return P.join('\\n')+((ko||trouves<50)?'\\n*** ÉCHECS ***':'\\n*** TOUT PASSE ***');
})()`,ctx);
console.log(R);
if(/ÉCHECS/.test(R))process.exit(1);
