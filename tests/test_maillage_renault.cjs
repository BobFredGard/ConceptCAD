// V1.35.1 : garde-fou de la coque d'un Maillage sur un vrai modèle — la caisse de l'exemple « Renault 4L 1979 » (544 points,
// 356 plis, paroi de 26 mm, détails plus fins que la paroi), creusée puis découpée par ses 11 fonctions. L'épaisseur exacte
// (src/75-maillage.js, mlDecale) ne doit ni la laisser pleine, ni la casser : solide valide, six pièces (caisse et ouvrants).
// Lancé seul : node tests/test_maillage_renault.cjs   (une à deux minutes)
const fs=require('fs'),vm=require('vm'),path=require('path');
const {loadApp}=require('./appvm.cjs'),lire=require('./lire-projet.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const txt=lire(path.join(__dirname,'..','Exemples','Renault 4L 1979.conceptcad'));
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;sandbox.__txt=txt;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};showAll=function(){};applyView=function(){};',ctx);
  const R=String.raw`
  await bundleRestore(__txt,{name:'banc'});occt=__realOcct;occtReady=true;
  const out={fails:[],log:[]},A=(c,m)=>{(c?out.log:out.fails).push(m);};
  const b=(doc.bodies||[]).find(b=>b.name==='Caisse'),list=b?doc.features.filter(f=>f.visible!==false&&(f.body===b.id||occSplitNewBody(f)===b.id||occCutExtraBodies(f).indexOf(b.id)>=0)):[];
  const ml=list[0];
  A(b&&list.length===12&&ml&&ml.type==='maille'&&+ml.ep===26,'exemple lu : corps « Caisse », '+list.length+' fonctions, Maillage à paroi de '+(ml&&ml.ep)+' mm');
  if(!out.fails.length){
    const r=occReplayBodyIn(b.id,list);
    if(r&&r.shape){
      const an=new occt.BRepCheck_Analyzer(r.shape,true);let ok=false;try{ok=an.IsValid_2();}finally{an.delete();}
      const S=occSubShapes(r.shape,'TopAbs_SOLID'),n=S.length,v=Math.abs(occShapeVolume(r.shape));occDispose(S);
      const pleine=(r.msgs||[]).filter(m=>/laissée pleine/.test(m));
      A(!pleine.length,'la caisse est creusée'+(pleine.length?' — '+pleine.join(' | '):''));
      A(ok,'caisse creusée puis découpée : solide valide');
      A(n===6,'caisse et ouvrants : '+n+' pièces (6 attendues)');
      A(v>2.4e8&&v<2.7e8,'matière : '+(v/1e6).toFixed(1)+' dm³ (paroi de 26 mm : entre 240 et 270)');
    }else A(false,'la caisse n’a pas de solide — '+((r&&r.msgs)||[]).slice(0,3).join(' | '));
    try{occCleanup(r,null);}catch(e){}
  }
  return out;`;
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log('=== Maillage : coque de la Renault 4L ===');
  o.log.forEach(m=>console.log('  ✓ '+m));
  o.fails.forEach(m=>console.log('  ✗ '+m));
  console.log(o.fails.length?'ÉCHEC : '+o.fails.length:'*** TOUT PASSE ***');
  process.exit(o.fails.length?1:0);
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
