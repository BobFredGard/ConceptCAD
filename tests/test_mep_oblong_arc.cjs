// 2026-11-09 : PLAN — « il faut pouvoir créer des axes sur une rainure circulaire » : l'oblong en arc vu de
// face est reconnu à sa forme ; l'outil Axes pose d'un clic l'arc d'axe, les traits vers les centres des
// bouts et la croix du centre ; tout suit le modèle ; les cotes s'accrochent aux centres des bouts.
// Vue à (100,100), échelle 1. Rainure de référence : centre (0,0), R30, demi-largeur 4, de 0° à 90°.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
let ko=0;
const {ctx}=loadApp();
vm.runInContext('window.confirm=function(){return true;};window.alert=function(){};rebuild=function(){};showAll=function(){};applyView=function(){};refreshParts=function(){};',ctx);
const out=vm.runInContext(`(function(){
  const r={fails:[],log:[]};const A=(c,m)=>{if(!c)r.fails.push(m);else r.log.push(m);};
  const near=(a,b,t)=>Math.abs(a-b)<(t||1e-6);
  mepSetActive(true);
  const T=window.__mepTest,sh=T.sheet();
  sh.views.length=0;sh.dims.length=0;
  const v=mepAddViewStd('front');v.x=100;v.y=100;v.scale=1;v.axes=[];
  T.st().zoom=1;
  // oblong en arc : centre (cx,cy), rayon d'axe R, demi-largeur w, de a0 à a0+sw
  const rainure=(cx,cy,R,w,a0,sw)=>{
    const a1=a0+sw,P=a=>[cx+R*Math.cos(a),cy+R*Math.sin(a)];
    const S=P(a0),E=P(a1);
    return [
      {t:'A',cx,cy,r:R+w,a0,a1},
      {t:'A',cx,cy,r:R-w,a0,a1},
      {t:'A',cx:S[0],cy:S[1],r:w,a0:a0+Math.PI,a1:a0+2*Math.PI},
      {t:'A',cx:E[0],cy:E[1],r:w,a0:a1,a1:a1+Math.PI}];
  };
  const bord={t:'L',x1:-20,y1:-50,x2:-20,y2:50};
  const geo=els=>T.setViewGeo(v,{src:'dxf',els});
  // 1. reconnaissance
  geo(rainure(0,0,30,4,0,Math.PI/2).concat([bord]));
  let S=T.aslotsOf(v);
  A(S.length===1&&near(S[0].R,30)&&near(S[0].w,4)&&near(S[0].a0,0)&&near(S[0].sw,Math.PI/2),'rainure reconnue : R30, largeur 8, de 0° à 90°');
  A(T.slotsOf(v).length===0,'pas prise pour un oblong droit');
  geo(rainure(5,-3,25,3,2.5,4));
  S=T.aslotsOf(v);
  A(S.length===1&&near(S[0].sw,4,1e-9)&&near(S[0].a0,2.5,1e-9),'rainure de plus d’un demi-tour (229°) : le bon côté');
  const ext=rainure(0,0,30,4,0,Math.PI/2);
  ext[0]={t:'A',cx:0,cy:0,r:34,a0:0,a1:Math.PI/4};ext.push({t:'A',cx:0,cy:0,r:34,a0:Math.PI/4,a1:Math.PI/2});
  geo(ext);
  A(T.aslotsOf(v).length===1,'arc extérieur coupé en 2 : reconnu');
  geo(rainure(0,0,30,4,0,Math.PI/2).slice(0,3));
  A(T.aslotsOf(v).length===0,'un seul bout : pas une rainure');
  // 2. outil Axes : un clic sur l'arc extérieur
  geo(rainure(0,0,30,4,0,Math.PI/2).concat([bord]));
  mepSetTool('axis');
  const k=34*Math.SQRT1_2;
  T.axisClick({x:100+k,y:100+k});
  const ann=v.axes[v.axes.length-1];
  A(v.axes.length===1&&ann.kind==='aslot','Axes : clic sur l’arc extérieur → axe de rainure');
  let P=T.axisManual(v,ann);
  A(P.length===5&&P[0].t==='A'&&near(P[0].r,30)&&P[0].a0<0&&P[0].a1>Math.PI/2,'arc d’axe R30 prolongé au-delà des bouts');
  A(near(P[1].x1,0)&&near(P[1].y1,0)&&near(P[1].y2,0)&&P[1].x2>34,'trait du centre à travers le 1er bout');
  A(near(P[2].x2,0)&&P[2].y2>34,'trait du centre à travers le 2e bout');
  A(P.slice(3).every(p=>p.cls==='mepAxisCross'),'croix au centre de l’arc');
  T.axisClick({x:100+30,y:100-2});
  A(v.axes.length===1,'2e clic sur la même rainure : pas de doublon');
  // 3. l'axe suit le modèle : rainure ouverte jusqu'à 120°
  geo(rainure(0,0,30,4,0,2*Math.PI/3).concat([bord]));
  P=T.axisManual(v,ann);
  A(near(ann.s.sw,2*Math.PI/3,1e-9)&&near(Math.atan2(P[2].y2,P[2].x2),2*Math.PI/3,1e-9),'ouverture changée : l’axe suit (120°)');
  // 4. cote : bout ↔ bord accrochée au centre du bout
  mepSetTool('dim');
  A(T.dimSelect(T.hitEnt(100+30,100-4.3)),'bout de la rainure sélectionné');
  A(T.dimAdd(T.hitEnt(80,110)),'bord ajouté');
  T.dimCommit({x:110,y:60});
  const dP=sh.dims[sh.dims.length-1];
  A(dP&&dP.kind==='dist'&&near(T.dimMeasure(dP),50,1e-6),'centre du bout à 50 du bord ('+(dP&&T.dimMeasure(dP))+')');
  A(dP&&(dP.a.hint&&dP.a.hint.t==='aslot'||dP.b.hint&&dP.b.hint.t==='aslot'),'point accroché au centre du bout de la rainure');
  geo(rainure(0,0,40,4,0,2*Math.PI/3).concat([bord]));
  A(near(T.dimMeasure(dP),60,1e-6),'rayon passé à 40 : la cote suit (60) — '+T.dimMeasure(dP));
  // 5. axes automatiques
  sh.dims.length=0;v.axes.length=0;
  geo(rainure(0,0,30,4,0,Math.PI/2).concat([bord]));
  v.autoAxes=true;
  const au=T.axisAuto(v);
  A(au.filter(p=>p.t==='A').length===1&&au.filter(p=>p.cls==='mepAxisCross').length===2,'axes automatiques : arc d’axe et croix du centre');
  v.axes.push({id:'axA',kind:'aslot',s:{cx:0,cy:0,R:30,w:4,a0:0,sw:Math.PI/2}});
  A(T.axisAuto(v).filter(p=>p.t==='A').length===0,'axe manuel déjà posé : pas de doublon automatique');
  v.autoAxes=false;
  // 6. dessin : l'arc d'axe est un chemin SVG
  let dd=null;
  T.drawAxisPrim((tag,at)=>{if(tag==='path')dd=at.d;return{};},T.axisManual(v,{id:'axB',kind:'aslot',s:{cx:0,cy:0,R:30,w:4,a0:0,sw:Math.PI/2}})[0],v);
  A(!!dd&&/ A 30 30 0 0 1 /.test(dd),'arc d’axe dessiné en chemin SVG ('+dd+')');
  // 7. (V0.73.1) Ø sur un bout de rainure : demi-cercle → une seule flèche, trait droit qui dépasse le centre
  sh.dims.length=0;v.axes.length=0;
  geo(rainure(0,0,30,4,0,Math.PI/2).concat([bord]));
  mepSetTool('dim');
  T.dimSelect(T.hitEnt(130,95.7));
  T.dimCommit({x:115,y:85});
  const dD=sh.dims[sh.dims.length-1];
  A(dD&&(dD.kind==='rad'||dD.kind==='dia'),'cote posée sur le bout ('+(dD&&dD.kind)+')');
  dD.kind='dia';dD.b={x:15,y:-20};         // texte en haut à gauche, du côté du demi-cercle (centre papier 130,100)
  const traits=()=>{const o=[];T.drawDim((tag,a)=>{if(tag==='line')o.push(a);return{appendChild(){},setAttribute(){},textContent:''};},dD);return o;};
  let Ls=traits();
  const fl=Ls.filter(l=>l['marker-end']||l['marker-start']);
  A(fl.length===1,'demi-cercle : une seule flèche ('+fl.length+')');
  const lead=fl[0],dia=Ls.find(l=>l!==lead&&!near(+l.y1,+l.y2,1e-9)&&Math.hypot(l.x2-130,l.y2-100)<4);
  A(!!dia,'trait de diamètre qui s’arrête juste après le centre');
  if(dia){const cr=(dia.x1-130)*(lead.y2-100)-(dia.y1-100)*(lead.x2-130),
    cr2=(dia.x2-130)*(lead.y2-100)-(dia.y2-100)*(lead.x2-130);
    A(Math.abs(cr)<1e-6&&Math.abs(cr2)<1e-6,'trait de diamètre aligné sur le point fléché et le centre (pas de travers)');
    A((dia.x2-130)*(lead.x2-130)+(dia.y2-100)*(lead.y2-100)<0,'il dépasse le centre');}
  // texte hors du demi-cercle : la flèche va au bout de l'arc, le trait reste aligné sur elle
  dD.b={x:10,y:15};Ls=traits();
  {// le leader (1er trait) finit sur l'arc ; le trait de diamètre (2e) passe par ce point et le centre
   const ld=Ls[0],dg=Ls[1],cr=(x,y)=>(x-130)*(ld.y2-100)-(y-100)*(ld.x2-130);
   A(!!dg&&Math.abs(cr(dg.x1,dg.y1))<1e-6&&Math.abs(cr(dg.x2,dg.y2))<1e-6,'texte hors de l’arc : trait de diamètre toujours aligné sur la flèche');}
  // cercle complet : toujours deux flèches
  geo([{t:'C',cx:30,cy:0,r:4},bord]);
  dD.a.hint={t:'ent',i:0};
  Ls=traits();
  A(Ls.filter(l=>l['marker-end']||l['marker-start']).length===2,'cercle complet : deux flèches');
  // V0.99.31 : départ du leader (sous le texte), flèche, centre et flèche opposée sur UNE droite (Ø244 coudé)
  [{x:6,y:-12},{x:-9,y:-6},{x:5,y:7},{x:40,y:-30}].forEach(b=>{dD.b=b;const T2=traits(),ld=T2[0],dg=T2[1];
    const cr=(x,y)=>(x-130)*(ld.y2-100)-(y-100)*(ld.x2-130);
    A(!!dg&&Math.abs(cr(ld.x1,ld.y1))<1e-6&&Math.abs(cr(dg.x1,dg.y1))<1e-6&&Math.abs(cr(dg.x2,dg.y2))<1e-6,
      'Ø texte en '+b.x+','+b.y+' : leader et trait de diamètre sur une seule droite');});
  // V0.99.31 : Ø à une flèche (clic droit), dessiné comme un rayon : leader fléché seul, pas de trait au travers
  dD.dia1=true;Ls=traits();
  A(Ls.filter(l=>l['marker-end']||l['marker-start']).length===1&&!Ls.some(l=>Math.hypot((+l.x1+ +l.x2)/2-130,(+l.y1+ +l.y2)/2-100)<1),'Ø à une flèche : une flèche, aucun trait au travers du cercle');
  delete dD.dia1;
  // 8. V1.7.62 (MERLIN-44-003) : un bout entamé par une rainure qui le traverse (114° restants, côté intérieur
  // raccourci) — la rainure est quand même reconnue, et l'axe va jusqu'au centre du bout entamé
  sh.dims.length=0;v.axes.length=0;
  {const g=rainure(0,0,30,4,0,Math.PI/2);
   g[3]={t:'A',cx:0,cy:30,r:4,a0:Math.PI/2+0.58,a1:Math.PI/2+2.56};  // 2e bout entamé
   g[1]={t:'A',cx:0,cy:0,r:26,a0:0,a1:Math.PI/2-0.15};               // côté intérieur coupé avant le bout
   geo(g.concat([bord]));}
  S=T.aslotsOf(v);
  A(S.length===1&&near(S[0].R,30)&&near(S[0].w,4)&&near(S[0].a0,0)&&near(S[0].sw,Math.PI/2),'bout entamé : rainure reconnue, de 0° à 90°');
  {const g=rainure(0,0,30,4,0,Math.PI/2);g[3]={t:'A',cx:0,cy:30,r:4,a0:Math.PI/2+1.2,a1:Math.PI/2+1.7};geo(g);}
  A(T.aslotsOf(v).length===0,'bout réduit à un petit arc (30°) : pas une rainure');
  // 9. V1.7.62 (Fred, 12/12) : rayon d'un arc, texte au-delà du bout de l'arc — la flèche reste sur le rayon
  // passant par le texte (perpendiculaire à l'arc), l'arc est prolongé en trait fin jusqu'à elle
  geo(rainure(0,0,30,4,0,Math.PI/2).concat([bord]));
  const dR={kind:'rad',vid:v.id,a:{x:0,y:0,hint:{t:'ent',i:0}},b:{x:0,y:0},off:10};sh.dims.push(dR);
  const dessin=()=>{const o=[];T.drawDim((tag,a)=>{if(tag==='line'||tag==='path')o.push(Object.assign({tag},a));return{appendChild(){},setAttribute(){},textContent:''};},dR);return o;};
  let prol=0;
  [{x:60,y:-30},{x:-20,y:30},{x:20,y:20},{x:-30,y:-20}].forEach(b=>{dR.b=b;const o=dessin(),ld=o.find(l=>l.tag==='line'&&l['marker-end']);
    if(!ld){A(false,'rayon texte en '+b.x+','+b.y+' : pas de flèche');return;}
    const ex=+ld.x2-100,ey=+ld.y2-100,cr=(+ld.x1-100)*ey-(+ld.y1-100)*ex;
    A(near(Math.hypot(ex,ey),34,1e-6)&&Math.abs(cr)<1e-6*Math.hypot(ex,ey)*Math.hypot(+ld.x1-100,+ld.y1-100)+1e-9,
      'rayon texte en '+b.x+','+b.y+' : flèche sur le cercle, dans l’axe du centre (perpendiculaire)');
    if(o.some(l=>l.tag==='path'&&/mepDimX/.test(l.class||'')))prol++;});
  A(prol>=2,'texte au-delà de l’arc : prolongement de l’arc tracé ('+prol+')');
  return r;
})();`,ctx);
out.log.forEach(m=>console.log('  ok  '+m));
out.fails.forEach(m=>{console.log('  KO  '+m);ko++;});
console.log(ko?('test_mep_oblong_arc : '+ko+' échec(s)'):'test_mep_oblong_arc : OK ('+out.log.length+')');
process.exit(ko?1:0);
