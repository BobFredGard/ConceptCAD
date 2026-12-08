// V1.7.9 (Fred, 08/12 : « Pouvoir mettre les flèches des angles à l'extérieur sans toucher à la valeur ») :
// cote d'angle de 10°, flèches extérieures — l'arc entre les rappels reste, deux petits bouts d'arc dehors
// portent les flèches pointées vers les rappels, le texte ne bouge pas. Double-clic sur une flèche,
// clic droit et panneau basculent. Vue à (100,100), échelle 1, sommet (0,0).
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
  const a=10*Math.PI/180;
  T.setViewGeo(v,{src:'dxf',els:[{t:'L',x1:0,y1:0,x2:0,y2:-30},{t:'L',x1:0,y1:0,x2:30*Math.sin(a),y2:-30*Math.cos(a)}]});
  T.st().zoom=1;
  const d={id:'aa',kind:'ang',vid:v.id,vid2:v.id,a:{x:0,y:0,hint:{t:'seg',i:0}},b:{x:0,y:0,hint:{t:'seg',i:1}},off:20,tol:null};
  sh.dims.push(d);
  const val0=T.dimMeasure(d),tp0=T.angTextPos(d);
  A(Math.abs(val0-10)<1e-6,'angle 10° ('+val0+')');
  const paths=()=>{const L=[];T.drawDim((tag,at)=>{if(tag==='path')L.push(at);return {};},d);return L;};
  const pin=paths();
  A(pin.length===1&&pin[0]['marker-start']&&pin[0]['marker-end'],'flèches intérieures : un arc, flèche à chaque bout');
  // double-clic sur une flèche → extérieures
  const g=T.angGeom(d),R=20,P={x:g.O.x+R*Math.cos(g.a1),y:g.O.y+R*Math.sin(g.a1)};
  A(T.dimArrowAt(P.x,P.y)===d,'la flèche de l’angle se trouve sous la souris');
  T.dimToggleArrows(d);
  A(d.arr==='out','flèches extérieures');
  const po=paths(),fl=po.filter(p=>p['marker-start']||p['marker-end']);
  A(po.length===3&&fl.length===2,'flèches extérieures : arc + 2 bouts fléchés ('+po.length+')');
  // les bouts fléchés sont hors du secteur : leur point libre est au-delà des rappels
  const ang=s=>{const m=s.match(/M([-0-9.e]+),([-0-9.e]+)/);return Math.atan2(+m[2]-g.O.y,+m[1]-g.O.x);};
  const lo=Math.min(g.a1,g.a1+g.dd),hi=Math.max(g.a1,g.a1+g.dd);
  const t1=ang(fl[0].d),e2=fl[1].d.split(' ').pop().split(','),t2=Math.atan2(+e2[1]-g.O.y,+e2[0]-g.O.x);
  A((t1<lo-1e-3||t1>hi+1e-3)&&(t2<lo-1e-3||t2>hi+1e-3),'les deux bouts sont dehors ('+(t1*180/Math.PI).toFixed(1)+'°, '+(t2*180/Math.PI).toFixed(1)+'° ; secteur '+(lo*180/Math.PI).toFixed(1)+'…'+(hi*180/Math.PI).toFixed(1)+')');
  const tp1=T.angTextPos(d);
  A(Math.abs(T.dimMeasure(d)-10)<1e-6&&Math.hypot(tp1.x-tp0.x,tp1.y-tp0.y)<1e-9,'valeur et texte inchangés');
  // clic droit sur la cote
  const items=T.ctxAt({P});
  A(items.some(s=>s.includes('Flèches intérieures'))&&items.some(s=>s.includes('Flèches extérieures')),'clic droit : choix des flèches ('+items.join(' | ')+')');
  T.ctxPick('Flèches intérieures');
  A(d.arr!=='out','clic droit → intérieures');
  return r;
})()`,ctx);
out.log.forEach(m=>console.log('  ok  '+m));
out.fails.forEach(m=>console.log('  KO  '+m));
console.log(out.fails.length?'ÉCHEC':'OK');
process.exit(out.fails.length?1:0);
