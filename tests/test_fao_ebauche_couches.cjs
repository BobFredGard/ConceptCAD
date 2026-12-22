// V1.8.41 : ébauche 3D répartie par couches — l'assemblage relit les contours toriques, les grilles
// et les fonds déjà calculés par les couches, au lieu de tout redemander à la carte graphique.
// Carte SIMULÉE (réponses du calcul JavaScript) : on compte ses demandes et on compare les parcours.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx,sandbox}=loadApp();
try{ sandbox.navigator.gpu={}; }catch(e){}
const out=vm.runInContext(`(function(){
  const KO=[];let n=0;const att=(ok,m)=>{n++;if(!ok)KO.push(m);};
  const v=[[-30,-30,0],[30,-30,0],[30,30,0],[-30,30,0],[-10,-10,20],[10,-10,20],[10,10,20],[-10,10,20]];
  const t=[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
  const FR={v:v,t:t},B={x0:-50,y0:-50,x1:50,y1:50};
  let demandes=0,carte=true;
  const sert=function(q){
    demandes++;if(!carte)return null;
    const D=q.kind==='torus'?faoTorusDropper(q.mesh,q.D,q.rc,q.L):faoScDropper(q.mesh,q.tool,q.D,q.r,q.L);
    if(q.pts){const Z=new Float64Array(q.pts.length/2);for(let i=0;i<Z.length;i++)Z[i]=D.tip(q.pts[2*i],q.pts[2*i+1]);return Z;}
    const Z=new Float64Array(q.nx*q.ny);
    for(let k=0;k<Z.length;k++){const i=k%q.nx;Z[k]=D.tip(q.x0+i*q.g,q.y0+((k-i)/q.nx)*q.g);}
    return Z;
  };
  const lance=function(o,part,memo){
    faoNivPart=part;faoGeoMemo=(part||memo)?new Map(memo||[]):null;demandes=0;
    try{
      const it=faoGenRough3DIt(FR,B,22,0,o);let r=it.next();
      while(!r.done)r=it.next(faoGpuIsAsk(r.value)?{faoGpuRes:1,value:sert(r.value.faoGpu)}:undefined);
      return {mv:JSON.stringify(r.value),d:demandes,memo:faoGeoMemo?Array.from(faoGeoMemo):null};
    }finally{faoNivPart=null;faoGeoMemo=null;}
  };
  const base={ap:7,ae:5,toolD:10,kind:'bull',cornerR:2,radial:0.3,axial:0.1,secu:30,sens:'avalant',minipasses:2};
  const zone=function(x,y){return x<12;};
  const cas=[['conventionnel',base],['anneaux',Object.assign({},base,{mode:'anneaux'})],['opposition',Object.assign({},base,{mode:'anneaux',sens:'opposition'})],
    ['zone',Object.assign({},base,{mode:'anneaux',zoneAt:zone})],
    // V1.38.2 / V1.38.7 : Escargot à fraise torique = niveaux indépendants, chaque couche rend son morceau de parcours
    ['escargot',Object.assign({},base,{mode:'escargot'})],['escargot zone',Object.assign({},base,{mode:'escargot',zoneAt:zone})]];
  const L=[];
  cas.forEach(function(c){
    const seul=lance(c[1],null,null);
    let memo=[];for(let i=0;i<3;i++)memo=memo.concat(lance(c[1],{n:3,i:i},null).memo);
    const fin=lance(c[1],null,memo);
    att(JSON.parse(seul.mv).length>50,c[0]+' : parcours vide');
    att(fin.mv===seul.mv,c[0]+' : parcours différent avec la mémoire des couches');
    const esc=/^escargot/.test(c[0]),morceaux=memo.filter(function(e){return e[0][0]==='N';}).length;
    att(esc?morceaux>=2:morceaux===0,c[0]+' : morceaux de niveau rendus par les couches ('+morceaux+')');
    if(esc){FAO_NIV_INDEP=false;const avant=lance(c[1],null,null).mv;FAO_NIV_INDEP=true;att(avant===seul.mv,c[0]+' : parcours différent des niveaux enchaînés');}
    att(seul.d>0&&fin.d===0,c[0]+' : la carte est encore sollicitée à l\\'assemblage ('+seul.d+' → '+fin.d+')');
    // grilles perdues (première couche en échec) : redemandées, même parcours
    const sans=lance(c[1],null,memo.filter(function(e){return e[0][0]!=='G';}));
    att(sans.mv===seul.mv&&(esc||sans.d>0),c[0]+' : grilles perdues');
    // une seule couche rendue : le reste est recalculé
    const une=lance(c[1],null,lance(c[1],{n:3,i:1},null).memo);
    att(une.mv===seul.mv,c[0]+' : une seule couche rendue');
    // carte absente : JavaScript partout, même parcours
    carte=false;let mj=[];for(let i=0;i<3;i++)mj=mj.concat(lance(c[1],{n:3,i:i},null).memo);
    att(!mj.some(function(e){return e[0][0]==='G';}),c[0]+' : grilles incomplètes transmises sans carte');
    att(lance(c[1],null,mj).mv===seul.mv,c[0]+' : sans carte');carte=true;
    // surépaisseur différente : rien de la mémoire ne doit servir à tort
    const autre=Object.assign({},c[1],{radial:0.5});
    att(lance(autre,null,memo).mv===lance(autre,null,null).mv,c[0]+' : mémoire d\\'une autre surépaisseur reprise');
    L.push(c[0]+' '+JSON.parse(seul.mv).length+' mouvements, demandes '+seul.d+' → '+fin.d);
  });
  // V1.38.7 : fraise plate et finition seule ne passent jamais par les morceaux de niveau (trouvé par la relecture du 22/12)
  [['plate',Object.assign({},base,{mode:'escargot',kind:'flat',cornerR:0})],['finition seule',Object.assign({},base,{mode:'escargot',finSeul:true})]].forEach(function(c){
    let m=[];try{m=lance(c[1],{n:3,i:1},null).memo||[];}catch(e){att(false,c[0]+' : '+e.message);}
    att(!m.some(function(e){return e[0][0]==='N';}),c[0]+' : morceau de niveau rendu à tort');
  });
  return L.join('\\n')+'\\n'+(n-KO.length)+'/'+n+(KO.length?'\\n  KO '+KO.join('\\n  KO '):'');
})()`,ctx);
console.log(out);const ok=!/KO/.test(out);console.log(ok?'OK':'ÉCHEC');process.exit(ok?0:1);
