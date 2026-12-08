// V1.7.8 (Fred, 08/12, MERLIN-39-002, vue auxiliaire : « Mise en plan : impossible de mettre la cote // aux
// 2 droites ») : entre deux arêtes parallèles penchées de 10°, la cote passait toujours en verticale
// (27,57 = projection) — le choix au curseur cède 12° à X/Y. Deux droites parallèles donnent maintenant
// d'office leur écart, perpendiculaire à elles, où que soit la souris ; X / Y restent au clic droit.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
vm.runInContext('window.confirm=function(){return true;};window.alert=function(){};rebuild=function(){};showAll=function(){};applyView=function(){};refreshParts=function(){};',ctx);
const out=vm.runInContext(`(function(){
  const r={fails:[],log:[]};const A=(c,m)=>{if(!c)r.fails.push(m);else r.log.push(m);};
  mepSetActive(true);
  const T=window.__mepTest,sh=T.sheet();
  sh.views.length=0;sh.dims.length=0;
  const v=mepAddViewStd('front');v.x=100;v.y=100;v.scale=1;v.axes=[];
  // deux arêtes de 40 mm penchées de 10°, écartées de 27 mm (perpendiculairement)
  const a=10*Math.PI/180,ux=Math.cos(a),uy=Math.sin(a),nx=-uy,ny=ux,E=27;
  const L=(ox,oy)=>({t:'L',x1:ox,y1:oy,x2:ox+40*ux,y2:oy+40*uy,k:'sharp'});
  T.setViewGeo(v,{src:'dxf',els:[L(0,0),L(E*nx,E*ny)]});
  T.st().zoom=1;
  const g=T.geo(v),sig=i=>T.entSig(g.els[i]);
  T.setEntSel([{vid:v.id,i:0,t:'L',sig:sig(0),lx:20*ux,ly:20*uy},{vid:v.id,i:1,t:'L',sig:sig(1),lx:E*nx+20*ux,ly:E*ny+20*uy}]);
  const d=T.dimDraftFromSel();
  A(d&&d.kind==='dist','2 droites parallèles : cote de distance');
  A(d&&d.orient==='a','cote alignée (perpendiculaire aux droites) d’office : '+(d&&d.orient));
  A(Math.abs(T.dimMeasure(d)-E)<1e-6,'valeur = écart réel 27 : '+T.dimMeasure(d));
  // la souris à gauche, à droite, en dessous : la cote reste perpendiculaire aux droites
  let ok=true;[{x:60,y:110},{x:160,y:115},{x:120,y:150},{x:95,y:105}].forEach(P=>{T.dimMoveTo(d,P);if(d.orient!=='a'||Math.abs(T.dimMeasure(d)-E)>1e-6)ok=false;});
  A(ok,'souris déplacée tout autour : toujours alignée, 27');
  // clic droit : Verticale (Y) reste possible
  T.setOrient(d,'v',true);
  A(d.orient==='v'&&Math.abs(T.dimMeasure(d)-E*Math.cos(a))<1e-6,'clic droit Verticale : projection '+T.dimMeasure(d).toFixed(3));
  // droites horizontales : inchangé (l'alignée y est la verticale)
  T.setViewGeo(v,{src:'dxf',els:[{t:'L',x1:0,y1:0,x2:40,y2:0,k:'sharp'},{t:'L',x1:0,y1:12,x2:40,y2:12,k:'sharp'}]});
  const g2=T.geo(v);
  T.setEntSel([{vid:v.id,i:0,t:'L',sig:T.entSig(g2.els[0]),lx:20,ly:0},{vid:v.id,i:1,t:'L',sig:T.entSig(g2.els[1]),lx:20,ly:12}]);
  const d2=T.dimDraftFromSel();T.dimMoveTo(d2,{x:170,y:106});
  A(Math.abs(T.dimMeasure(d2)-12)<1e-6,'droites horizontales : écart 12 : '+T.dimMeasure(d2));
  return r;
})()`,ctx);
out.log.forEach(m=>console.log('  ok  '+m));
out.fails.forEach(m=>console.log('  KO  '+m));
console.log(out.fails.length?'ÉCHEC':'OK');
process.exit(out.fails.length?1:0);
