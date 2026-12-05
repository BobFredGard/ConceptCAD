// V1.5.6 — Vue de détail (Fred, 04/12) : « Il faut pouvoir modifier le Ø du cercle et positionner
// sa lettre où l'on veut » ; « Les cercles deviennent des successions de lignes dans le détail, pas
// cool pour les coter ! ». Vérifie : Ø changé (panneau / bord tiré), lettre déplacée (et qui tourne
// avec la vue), cercles et arcs rognés restés des arcs (cotables).
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
vm.runInContext('window.confirm=function(){return true;};window.alert=function(){};rebuild=function(){};showAll=function(){};applyView=function(){};refreshParts=function(){};',ctx);
const out=vm.runInContext(`(function(){
  const r={fails:[],log:[]};const A=(c,m)=>{if(!c)r.fails.push(m);else r.log.push(m);};
  const near=(a,b,e)=>Math.abs(a-b)<(e||1e-6);
  mepSetActive(true);
  const T=window.__mepTest,sh=T.sheet();
  sh.views.length=0;sh.dims.length=0;
  const v=mepAddViewStd('front');v.x=100;v.y=100;v.scale=1;v.axes=[];
  T.setViewGeo(v,{src:'dxf',els:[{t:'L',x1:0,y1:0,x2:40,y2:0,k:'sharp'},{t:'C',cx:10,cy:5,r:3,k:'sharp'}]});
  const d=T.detailFromPicks(v,{x:10,y:5},5);
  A(d&&d.kind==='detail'&&near(d.detail.r,5),'détail créé, Ø 10');
  // lettre par défaut : en haut à droite du cercle (comme avant)
  let D=T.detailMark(sh,d);
  A(D&&D.L&&D.L.x>D.C.x+D.rr*0.75&&D.L.y<D.C.y-D.rr*0.75&&!D.lead,'lettre par défaut en haut à droite, sans trait de rappel');
  // touchée : lettre puis bord du cercle
  let h=T.detailMarkAt(sh,D.L.x,D.L.y);A(h&&h.part==='lbl'&&h.v===d,'clic sur la lettre trouvé');
  h=T.detailMarkAt(sh,D.C.x+D.rr,D.C.y);A(h&&h.part==='ring','clic sur le bord du cercle trouvé');
  A(!T.detailMarkAt(sh,D.C.x,D.C.y),'le centre du cercle ne prend rien');
  // lettre déplacée loin : trait de rappel jusqu'au cercle
  d.detail.lbl=[-20,15];D=T.detailMark(sh,d);
  A(near(D.L.x,D.C.x-20)&&near(D.L.y,D.C.y+15),'lettre posée où l’on veut');
  A(D.lead&&near(Math.hypot(D.lead[0].x-D.C.x,D.lead[0].y-D.C.y),D.rr),'trait de rappel qui part du cercle');
  // Ø changé (panneau ou bord tiré)
  A(T.detailSetDia(d,14)&&near(d.detail.r,7),'Ø 14 posé');
  D=T.detailMark(sh,d);A(near(D.rr,7*v.scale),'cercle redessiné au nouveau Ø');
  // rotation de la vue mère : la lettre tourne avec
  T.rotateView(v,1);
  A(near(d.detail.lbl[0],15)&&near(d.detail.lbl[1],20),'↺ : la lettre suit la rotation ('+d.detail.lbl+')');
  // rognage : cercle coupé → arc ; arc coupé → arc ; cercle dedans → cercle
  const els=T.clipDetail([
    {t:'C',cx:0,cy:0,r:3,k:'sharp'},           // entier dedans
    {t:'C',cx:10,cy:0,r:4,k:'sharp'},          // coupé par le bord
    {t:'A',cx:0,cy:0,r:8,a0:0,a1:Math.PI,k:'sharp'}, // demi-cercle qui traverse
    {t:'A',cx:0,cy:0,r:2,a0:0,a1:Math.PI/2,k:'sharp'}],{cx:0,cy:0,r:10});
  A(!els.some(e=>e.t==='L'),'plus aucun segment fabriqué ('+els.map(e=>e.t).join('')+')');
  A(els.filter(e=>e.t==='C').length===1,'cercle intérieur gardé entier');
  const a=els.find(e=>e.t==='A'&&near(e.cx,10)&&near(e.r,4));
  A(a&&[a.a0,a.a1].every(t=>near(Math.hypot(10+4*Math.cos(t),4*Math.sin(t)),10,1e-6)),'cercle coupé = arc qui finit sur le bord du détail');
  A(a&&near(Math.hypot(10+4*Math.cos((a.a0+a.a1)/2),4*Math.sin((a.a0+a.a1)/2)),6,1e-6),'…du côté intérieur');
  A(els.some(e=>e.t==='A'&&near(e.r,8)&&near(e.a0,0)&&near(e.a1,Math.PI)),'arc entièrement dedans gardé');
  const cut=T.clipDetail([{t:'A',cx:0,cy:0,r:12,a0:-Math.PI/2,a1:Math.PI/2,k:'sharp'}],{cx:12,cy:0,r:5});
  A(cut.length===1&&cut[0].t==='A'&&cut[0].a0<0&&cut[0].a1>0,'arc qui sort des deux côtés : un seul arc au milieu');
  // arc de même rayon que le détail et concentrique (Ø du détail = Ø d'un congé) : gardé, il est sur le bord
  const bord=T.clipDetail([{t:'A',cx:0,cy:0,r:10,a0:0,a1:Math.PI/2,k:'sharp'},{t:'A',cx:0.004,cy:0,r:9.99,a0:0,a1:Math.PI,k:'sharp'}],{cx:0,cy:0,r:10});
  A(bord.length===2&&bord.every(e=>e.t==='A'),'arc au ras du bord du détail gardé ('+bord.length+' sur 2)');
  // détail tout entier à l'intérieur du cercle d'un grand arc : l'arc n'y passe pas
  A(T.clipDetail([{t:'A',cx:0,cy:0,r:50,a0:0,a1:Math.PI,k:'sharp'}],{cx:5,cy:5,r:10}).length===0,'grand arc qui entoure le détail : rien');
  return r;
})()`,ctx);
out.log.forEach(m=>console.log('  ok  '+m));
out.fails.forEach(m=>console.log('  KO  '+m));
console.log(out.fails.length?'ÉCHEC test_mep_detail_cercle ('+out.fails.length+')':'OK test_mep_detail_cercle');
process.exit(out.fails.length?1:0);
