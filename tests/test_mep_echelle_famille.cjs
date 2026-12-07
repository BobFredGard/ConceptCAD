// V1.6.29 — Fred, 07/12 : « Mise en Plan : Echelle -> les vues filles suivent l'échelle de la vue mère ! ».
// Vue de face 40 × 20 à (100,100), échelle 1 ; vue de dessus projetée, vue de côté projetée depuis
// le dessus (petite-fille), un détail ×4 et une seconde vue de base sans lien.
// Échelle changée sur la mère : toute la famille suit, chaque fille garde son écart bord à bord ;
// changée sur une fille : la mère et les autres suivent ; le détail et la vue sans lien ne bougent pas.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
let ko=0;
const {ctx}=loadApp();
vm.runInContext('window.confirm=function(){return true;};window.alert=function(){};rebuild=function(){};showAll=function(){};applyView=function(){};refreshParts=function(){};',ctx);
const out=vm.runInContext(`(function(){
  const r={fails:[],log:[]};const A=(c,m)=>{if(!c)r.fails.push(m);else r.log.push(m);};
  const near=(a,b,e)=>Math.abs(a-b)<(e||1e-6);
  mepSetActive(true);
  const T=window.__mepTest,sh=T.sheet();
  sh.views.length=0;sh.dims.length=0;
  const geo=()=>({src:'dxf',els:[
    {t:'L',x1:0,y1:0,x2:40,y2:0,k:'sharp'},{t:'L',x1:40,y1:0,x2:40,y2:20,k:'sharp'},
    {t:'L',x1:40,y1:20,x2:0,y2:20,k:'sharp'},{t:'L',x1:0,y1:20,x2:0,y2:0,k:'sharp'}]});
  const v=mepAddViewStd('front');v.x=100;v.y=100;v.scale=1;v.axes=[];T.setViewGeo(v,geo());
  const seule=mepAddViewStd('front');seule.x=300;seule.y=100;seule.scale=1;seule.axes=[];T.setViewGeo(seule,geo());
  const top=mepProjectView('top',v);T.setViewGeo(top,geo());
  top.x=v.x;top.y=v.y+110; // 40 + 40 de demi-encombrement + 30 d'écart
  const cote=mepProjectView('left',top);T.setViewGeo(cote,geo());
  cote.x=top.x+110;cote.y=top.y;
  const det=T.detailFromPicks(v,{x:10,y:5},5,{at:{x:200,y:40},scale:4});
  A(top.scale===1&&cote.scale===1&&det&&det.scale===4,'départ : famille à 1:1, détail à 4:1');
  const d0={x:det.x,y:det.y};
  // 1. échelle changée sur la mère
  const n=T.setScale(v,2);
  A(n===3,'mère → 2:1 : 3 vues dans la famille (mère, fille, petite-fille) : '+n);
  A(v.scale===2&&top.scale===2&&cote.scale===2,'mère → 2:1 : la fille et la petite-fille passent à 2:1 ('+[v.scale,top.scale,cote.scale]+')');
  A(near(v.x,100)&&near(v.y,100),'mère → 2:1 : la mère ne bouge pas');
  A(near(top.x,100)&&near(top.y,290),'mère → 2:1 : la fille reste alignée, écart de 30 gardé (y = 290) : '+[top.x,top.y]);
  A(near(cote.y,top.y)&&near(cote.x,top.x+190),'mère → 2:1 : la petite-fille suit sa mère, écart de 30 gardé : '+[cote.x,cote.y]);
  A(det.scale===4&&near(det.x,d0.x)&&near(det.y,d0.y),'mère → 2:1 : le détail garde son agrandissement et sa place');
  A(seule.scale===1&&near(seule.x,300)&&near(seule.y,100),'mère → 2:1 : une vue sans lien ne change pas');
  // 2. le rejeu garde tout
  T.reproject(v.id);
  A(v.scale===2&&top.scale===2&&cote.scale===2,'rejeu : échelles gardées');
  // 3. échelle changée sur une fille : la mère d'origine et toute la famille suivent
  T.setScale(cote,0.5);
  A(v.scale===0.5&&top.scale===0.5&&cote.scale===0.5,'petite-fille → 1:2 : toute la famille à 1:2 ('+[v.scale,top.scale,cote.scale]+')');
  A(near(top.x,100)&&near(top.y,170),'petite-fille → 1:2 : fille à 20 + 20 + 30 de la mère (y = 170) : '+[top.x,top.y]);
  A(near(cote.x,top.x+70)&&near(cote.y,top.y),'petite-fille → 1:2 : petite-fille à 70 de sa mère : '+[cote.x,cote.y]);
  // 4. retour à 1:1 : places de départ
  T.setScale(v,1);
  A(near(top.y,210)&&near(cote.x,210)&&near(cote.y,210),'retour à 1:1 : places de départ retrouvées : '+[top.y,cote.x,cote.y]);
  // 5. vue sans fille : seule son échelle change
  T.setScale(seule,5);
  A(seule.scale===5&&v.scale===1&&top.scale===1,'vue sans lien → 5:1 : les autres vues restent à 1:1');
  // 6. valeur refusée
  A(T.setScale(v,0)===0&&v.scale===1,'échelle nulle refusée');
  return r;
})()`,ctx);
console.log('=== PLAN : les vues filles suivent l’échelle de la mère ===');
out.log.filter(Boolean).forEach(m=>console.log('  ✓ '+m));
out.fails.forEach(m=>{ko++;console.log('  ✗ '+m);});
console.log(ko?'\n*** '+ko+' PROBLEME(S) ***':'\n*** TOUT PASSE ***');
process.exit(ko?1:0);
