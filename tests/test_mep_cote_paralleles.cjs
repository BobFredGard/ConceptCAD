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
  // ── V1.35.1 : glisser un bout de cote puis le lâcher dans le vide ne change RIEN. Pendant le glisser, l'aperçu
  //    pose le bout sur la vraie cote et la redessine : au-dessus d'un axe parallèle à celui de l'autre bout, le
  //    dessin en fait une cote entre deux parallèles (orient, par, décalage écrits, ou l'AUTRE bout déplacé) —
  //    et la cote le restait, valeur changée, sans étape d'annulation. ──
  const grip=(d,e)=>{T.selDim(d.id);const g=T.dimGrips(d).find(x=>x.end===e);return g?{x:g.x,y:g.y,px:0,py:0}:null;};
  const S=(x,y,k)=>({x:v.x+x*v.scale,y:v.y+y*v.scale,px:k,py:k});
  const essai=(nom,d,survol,attendu)=>{
    const m0=T.dimMeasure(d),g=grip(d,'b'),h0=JSON.stringify(d);
    A(!!g,nom+' : pastille sur le 2e bout');if(!g)return;
    T.gripStart(g);T.gripMove(survol);
    A(d.b.hint&&d.b.hint.t==='axp'&&!!d.par,nom+' : aperçu au-dessus de l’axe parallèle — le bout s’y pose, la cote devient une cote entre parallèles');
    T.gripMove(S(20,-150,80)); // dans le vide
    T.gripUp();
    const h1=JSON.stringify(d);
    A(h1===h0,nom+' : lâché dans le vide, la cote est exactement comme avant'+(h1===h0?'':' — '+h1+' au lieu de '+h0));
    A(Math.abs(T.dimMeasure(d)-m0)<1e-6,nom+' : lâché dans le vide, même valeur ('+T.dimMeasure(d).toFixed(3)+', avant '+m0.toFixed(3)+')');
    // déposé sur l'axe parallèle : la cote s'y raccroche et mesure l'écart des deux axes, comme avant
    if(attendu==null)return;
    T.gripStart(grip(d,'b'));T.gripMove(survol);T.gripUp();
    A(d.b.hint.t==='axp'&&!!d.par&&Math.abs(T.dimMeasure(d)-attendu)<1e-6,nom+' : déposé sur l’axe parallèle, écart '+attendu+' ('+T.dimMeasure(d).toFixed(3)+')');
  };
  // a) deux axes verticaux (x = 10 et x = 30) sur un rectangle 40 × 20 ; cote oblique : un bout sur le 1er axe, l'autre à un coin
  v.autoAxes=false;v.autoPitch=false;
  v.axes=[{id:'x1',kind:'free',a:{x:10,y:-5},b:{x:10,y:25}},{id:'x2',kind:'free',a:{x:30,y:-5},b:{x:30,y:25}}];
  T.axisLines(v,[]);
  T.setViewGeo(v,{src:'dxf',els:[{t:'L',x1:0,y1:0,x2:40,y2:0,k:'sharp'},{t:'L',x1:40,y1:0,x2:40,y2:20,k:'sharp'},{t:'L',x1:40,y1:20,x2:0,y2:20,k:'sharp'},{t:'L',x1:0,y1:20,x2:0,y2:0,k:'sharp'}]});
  sh.dims.length=0;
  const dv={id:'dV',kind:'dist',vid:v.id,vid2:null,orient:'a',off:6,tol:null,a:{x:10,y:12,hint:{t:'axp',ak:'mx1.0',f:17/30}},b:{x:40,y:0,hint:{t:'seg',i:0}}};
  sh.dims.push(dv);
  A(Math.abs(T.dimMeasure(dv)-Math.hypot(30,12))<1e-6&&dv.orient==='a'&&!dv.par,'axes verticaux : cote oblique axe → coin ('+T.dimMeasure(dv).toFixed(3)+')');
  essai('axes verticaux',dv,S(30,8,40),20);
  // b) deux axes penchés de 10°, le 2e décalé de 10 mm le long de lui-même ; le bout « a » est à 3 mm du début du 1er,
  //    hors de leur partie commune : l'aperçu le déplace pour mettre les deux bouts face à face (bout désigné par
  //    l'axe lui-même, comme une cote posée entre deux traits choisis)
  v.axes=[{id:'x1',kind:'free',a:{x:0,y:0},b:{x:40*ux,y:40*uy}},{id:'x2',kind:'free',a:{x:E*nx+10*ux,y:E*ny+10*uy},b:{x:E*nx+50*ux,y:E*ny+50*uy}}];
  T.axisLines(v,[]);
  T.setViewGeo(v,{src:'dxf',els:[{t:'L',x1:60,y1:-20,x2:60,y2:40,k:'sharp'}]});
  sh.dims.length=0;
  const dp={id:'dP',kind:'dist',vid:v.id,vid2:null,orient:'a',off:6,tol:null,a:{x:3*ux,y:3*uy,hint:{t:'seg',i:'ax:mx1.0'}},b:{x:60,y:-20,hint:{t:'seg',i:0}}};
  sh.dims.push(dp);
  A(Math.abs(T.dimMeasure(dp)-Math.hypot(60-3*ux,-20-3*uy))<1e-6&&!dp.par,'axes penchés : cote oblique axe → bout d’arête ('+T.dimMeasure(dp).toFixed(3)+')');
  essai('axes penchés',dp,S(E*nx+35*ux,E*ny+35*uy,40),null);
  return r;
})()`,ctx);
out.log.forEach(m=>console.log('  ok  '+m));
out.fails.forEach(m=>console.log('  KO  '+m));
console.log(out.fails.length?'ÉCHEC':'OK');
process.exit(out.fails.length?1:0);
