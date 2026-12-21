/* ---------- esquisse 3D du mode CAO : barre d'outils, souris, panneau (V1.21.0) ----------
   Fred, 20/12 : « garder l'outil Esquisse 3D du mode Assemblage tel quel […] calquer l'Esquisse 3D du mode CAO sur
   l'esquisse 2D actuelle ». Le tracé reste dans la vue (55) ; une esquisse cao:true passe par les fonctions e3c… d'ici :
   même barre d'icônes qu'à plat, à la place du ruban, et une petite barre pour le plan, l'axe et les valeurs.
   Calcul : 54-esquisse-3d-courbes (contraintes, cotes) et 54-esquisse-3d-formes (formes, ajuster, décalage).
   État dans e3Mode : outil, modes {outil:variante}, clics [points], con (contrainte armée), pick (choisis), face (choix d'un plan). */
let e3cRub=null;
const E3C_RUBAN=[
  [['select','select','Sélection','Choisir des points et des traits, les glisser (Échap)']],
  [['line','line','Ligne','Lignes à la suite, dans l’espace'],['rect','rect','Rectangle','Rectangle dans le plan choisi'],['slot','slot','Oblong','Oblong dans le plan choisi'],['circle','circle','Cercle','Cercle'],['polygon','polygon','Polygone','Polygone régulier'],['arc','arc','Arc','Arc de cercle'],['spline','spline','Spline','Courbe libre dans l’espace : points de passage ou de contrôle'],['text','text','Texte','Texte posé sur le plan choisi'],['cpoint','cpoint','Point','Point de construction']],
  [['project','project','Projeter','Reprendre une arête de la pièce, ou un trait ou un point d’une autre esquisse, là où il est'],['isect','isect','Intersection','Coupe d’une face ou de la pièce par le plan choisi']],
  [['dim','dim','Cote','Cote : un trait, deux points, un point et une ligne, deux lignes (touche D)']],
  [['trim','trim','Ajuster','Enlever le morceau cliqué, jusqu’aux traits qui le coupent'],['offset','offset','Décalage','Copie parallèle de traits dans un même plan'],['rep','rep','Répétition','Recopier des formes : en ligne, en grille, autour d’un axe ou de l’autre côté d’un plan (touche M)'],['chamfer','chamfer','Chanfrein','Chanfrein entre deux lignes'],['fillet','fillet','Congé','Arc tangent entre deux lignes']],
  [['coinc','coincident','Coïncident','Deux points, ou un point sur un trait'],['x','','Suivant X','Ligne, ou axe d’un cercle, le long de X'],['y','','Suivant Y','Ligne, ou axe d’un cercle, le long de Y'],['z','','Suivant Z','Ligne, ou axe d’un cercle, le long de Z'],['par','parallel','Parallèle','Deux lignes parallèles'],['perp','perpendicular','Perpend.','Deux lignes perpendiculaires'],['col','collinear','Colinéaire','Deux lignes dans le prolongement l’une de l’autre'],['eq','equal','Égal','Même longueur, ou même rayon'],['sym','symmetric','Symétrie','Deux éléments, puis la ligne d’axe'],['fix','fix','Fixe','Bloque des points ou des traits'],['tan','tangent','Tangence','Deux traits qui se suivent sans cassure, ou une ligne et un cercle'],['curv','curvature','Courbure','Spline qui continue un trait avec la même courbure (G2)'],['coax','coaxial','Coaxial','Deux cercles ou arcs sur le même axe'],['mid','midpoint','Milieu','Point au milieu d’une ligne ou d’un arc']],
  [['aux','construction','Constr.','Trait de construction']]];
const E3C_CAPT={dim:1,trim:1,offset:1,fillet:1,chamfer:1,project:1,isect:1,select:1,rep:1};
function e3cInit(m,fresh){m.cao=true;m.outil=fresh?'line':'select';m.modes={arc:'3pts',circle:'centre',rect:'coins',slot:'centres',polygon:'sommet',spline:'fit'};m.clics=[];m.con=null;m.face=false;m.cotes=6;m.rayon=5;m.ecart=5;m.th=10;m.coupe='face';e3PlFace=null;}
const e3cOn=()=>!!(e3Mode&&e3Mode.cao);
function e3cPlan(){const F=e3Pl(e3Mode.pl);return F;}
function e3cCaches(s){ // points de service, jamais montrés : tour d'un cercle, milieu d'un arc, repère d'un texte
  const u=new Set(),h=new Set();s.lines.forEach(l=>{u.add(l.a);u.add(l.b);});(s.rels||[]).concat(s.dims||[]).forEach(r=>{['a','b','p'].forEach(k=>{if(r.t!=='fix'&&r[k])u.add(r[k]);});});
  e3cEnts(s).forEach(e=>{if(e.t==='spline')e.pts.forEach((p,i)=>{if(!e.knots||!i||i===e.pts.length-1)u.add(p);else h.add(p);});else if(e.t==='arc'){[e.c,e.a,e.b].forEach(p=>u.add(p));h.add(e.m);}else if(e.t==='circle'){u.add(e.c);h.add(e.a);h.add(e.b);}else if(e.t==='text'){u.add(e.o);h.add(e.x);h.add(e.y);}else u.add(e.a);});
  u.forEach(p=>h.delete(p));return h;
}
/* ── viser : point ou trait sous la souris, à l'écran ── */
function e3cPres(R,L){ // polyligne L (monde) → {d (pixels), i, t} du plus proche de la souris
  let b=null;const q=L.map(R.proj);
  for(let i=1;i<L.length;i++){const A=q[i-1],B=q[i];if(!A||!B)continue;const u=[B[0]-A[0],B[1]-A[1]],l=u[0]*u[0]+u[1]*u[1],t=l?Math.max(0,Math.min(1,((R.m[0]-A[0])*u[0]+(R.m[1]-A[1])*u[1])/l)):0,d=Math.hypot(A[0]+u[0]*t-R.m[0],A[1]+u[1]*t-R.m[1]);if(!b||d<b.d)b={d,i,t};}
  return b;
}
function e3cSnap(sk,R,same,tol){ // accroche d'un tracé sur une courbe (appelée par e3Target, 54)
  let b=null,bd=tol;e3cEnts(sk).forEach(e=>{if(e.t==='pt'||e.t==='text')return;const L=e3cPoly(sk,e),k=e3cPres(R,L);if(!k||k.d>=bd)return;
    const c=e3cCurve(sk,e),Q=e3Mad(L[k.i-1],e3Sub(L[k.i],L[k.i-1]),k.t),P=c.at(e3cClosest(c,Q));if(same(P))return;bd=k.d;b={p:e3Rp(P),kind:'line'};});
  return b;
}
function e3cHit(e,o){ // o : {pt:false (traits seulement), tr:false (points seulement)} → {id,kind:'pt'|'line'|'rond'|'spline'|'text',P} ou null
  const s=e3Cur();if(!s)return null;o=o||{};const tk=e3m()?2.2:1,R=e3Ray(e,null);
  if(o.pt!==false){const h=e3cCaches(s),K=Object.keys(s.pts).filter(k=>!h.has(k)),i=pointEcranProche(e,K.map(k=>e3V(s.pts[k])),10*tk);if(i>=0)return {id:K[i],kind:'pt',P:s.pts[K[i]]};}
  if(o.tr===false)return null;
  let b=null,bd=8*tk;
  s.lines.concat(e3cEnts(s)).forEach(q=>{if(q.t==='pt')return;const LL=q.t==='text'?e3cTxtPoly(s,q):[e3cPoly(s,q)];
    LL.forEach(L=>{const k=e3cPres(R,L);if(k&&k.d<bd-(q.aux?1:0)){bd=k.d;b={id:q.id,kind:e3cNature(s,q.id),P:e3Mad(L[k.i-1],e3Sub(L[k.i],L[k.i-1]),k.t)};}});});
  return b;
}
const e3cTraitsSeuls=()=>/^([xyz]|par|perp|col|eq|coax|tan|curv)$/.test(e3Mode.con||'')?{pt:false}:null; // contrainte entre traits : un bout ou un milieu visé vaut pour son trait
function e3cHitTout(e){ // trait de l'esquisse, sinon du dehors : repris en construction, comme à plat → même forme que e3cHit, avec nom
  const t=e3cTraitsSeuls(),h=e3cHit(e,t);if(h)return h;const x=e3cDehHit(e,t),id=x&&e3cReprendre(x,true);if(!id)return null;const s=e3Cur();return {id,kind:e3cNature(s,id),P:x.p,nom:x.nom};
}
function e3cVise(e){ // point suivant d'une forme
  const m=e3Mode,s=e3Cur();if(!s)return {err:''};
  const n=m.clics.length,from=n?m.clics[n-1]:null,mo=m.modes[m.outil],L=e3Val(m.len),H=e3Val(m.ang),R=e3Ray(e||m.ev||e3Mid(),from),F=e3cPlan(),spl=m.outil==='spline';
  if(Number.isNaN(L)||Number.isNaN(H))return {err:'Valeur illisible.'};
  const k=m.outil==='circle'&&mo==='centre'||m.outil==='polygon'?.5:1,typ=n&&(spl||(n===1&&/^(circle|arc|slot|polygon)$/.test(m.outil))||(m.outil==='rect'&&mo==='3pts'));
  const T=e3Target(s,R,Object.assign({from,pl:m.pl,ax:m.ax,sg:m.sg,len:typ&&L!=null?L*k:null,ang:spl&&n?H:null,still:m.still},e3cDehOpt(R)));
  if(!T.p||!n)return T;
  if(m.outil==='rect'&&mo!=='3pts'&&(L!=null||H!=null)){
    const d=e3Sub(T.p,from),c=mo==='centre'?.5:1,u=e3Dot(d,F.u),v=e3Dot(d,F.v);return {p:e3Rp(e3Mad(e3Mad(from,F.u,L!=null?L*c*(u<0?-1:1):u),F.v,H!=null?H*c*(v<0?-1:1):v)),kind:'typed'};}
  if(m.outil==='slot'&&n===2&&L!=null){const A=m.clics[0],w=e3Unit(e3Cross(F.n,e3Sub(from,A)));return {p:e3Rp(e3Mad(from,w,L/2)),kind:'typed'};}
  return T;
}
/* ── pièce : arêtes à reprendre (sommets, autres esquisses : 56-esquisse-3d-dehors) ── */
function e3cAreteDesc(shape,src){ // arête de rang src → {k,…} (54-esquisse-3d-formes, e3cFixe)
  const bin=[];
  try{
    const ex=occBinPush(bin,new occt.TopExp_Explorer_2(shape,occt.TopAbs_ShapeEnum.TopAbs_EDGE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE));
    for(let i=0;i<src&&ex.More();i++)ex.Next();if(!ex.More())return null;
    const ad=occBinPush(bin,new occt.BRepAdaptor_Curve_2(occBinPush(bin,occEdgeCur(ex)))),u0=ad.FirstParameter(),u1=ad.LastParameter(),T=occt.GeomAbs_CurveType,ty=ad.GetType();
    const at=t=>occAvec(ad.Value(u0+(u1-u0)*t),p=>[p.X(),p.Y(),p.Z()]),a=at(0),b=at(1),ferme=e3Len(e3Sub(a,b))<1e-6;
    if(ty===T.GeomAbs_Line)return {k:'line',a,b};
    if(ty===T.GeomAbs_Circle){if(!ferme)return {k:'arc',a,m:at(.5),b};const k=e3cPar3(a,at(1/3),at(2/3));return k&&{k:'circle',c:k.c,n:k.n,a};}
    return e3cPassage(at,ferme);
  }catch(e){return null;}finally{occDispose(bin);}
}
function e3cProjeter(e){
  const h=e3cDehHit(e);if(!h){e3Say(e3cDehors().T.length?'Cliquez une arête, ou un trait ou un point d’une autre esquisse.':'Rien à reprendre ici : ni pièce, ni autre esquisse affichée.');return;}
  const s=e3Cur(),n=s.lines.length+e3cEnts(s).length;e3cReprendre(h,e3Mode.aux===true);const ok=s.lines.length+e3cEnts(s).length>n;
  e3Refresh();e3Say(ok?'Repris : '+h.nom+'. Il est fixe. « Projeter » de nouveau pour un autre, ou Échap.':'Déjà dans l’esquisse.');
}
function e3cProjMaj(s,quoi){ // à la réouverture : les arêtes reprises suivent la pièce → nombre d'arêtes qui ont bougé ; quoi(source) : celles-là seulement
  const L=s.lines.concat(e3cEnts(s)).filter(e=>e3cSuivi(e)&&(!quoi||quoi(e.src)));if(!L.length)return 0;
  let n=0;const P0=JSON.stringify(s),but=new Map(),B=[];
  L.forEach(e=>{const D=e3cSrcDesc(e.src);if(!D)return;
    const t={pts:{},lines:[],ents:[],rels:[],seq:1},q=e3cFixe(t,D);if(!q||q.t!==e.t||(q.pts&&q.pts.length!==e.pts.length))return;
    let K=e3cEntPtsL(e),Q=e3cEntPtsL(q).map(k=>t.pts[k]);if(e.t==null&&e3Len(e3Sub(Q[0],s.pts[K[0]]))>e3Len(e3Sub(Q[1],s.pts[K[0]])))Q=[Q[1],Q[0]];
    let m=0;K.forEach((k,i)=>{m=Math.max(m,e3Len(e3Sub(Q[i],s.pts[k])));});if(m>=1e-4)n++;B.push([e,K,Q]);});
  if(!n)return 0;
  B.forEach(([e,K,Q])=>K.forEach((k,i)=>{ // point partagé avec un trait repris qui, lui, ne bouge pas pareil : chacun le sien
    const v=but.get(k),autre=s.lines.concat(e3cEnts(s)).some(x=>x!==e&&x.src&&!B.some(b=>b[0]===x)&&e3cEntPtsL(x).indexOf(k)>=0);
    if(e3Len(e3Sub(Q[i],s.pts[k]))<1e-4&&!v){but.set(k,s.pts[k].slice());return;}
    if((v&&e3Len(e3Sub(v,Q[i]))>1e-4)||autre){const q='p'+s.seq++;s.pts[q]=e3Rp(Q[i]);['a','b','c','m'].forEach(f=>{if(e[f]===k)e[f]=q;});if(e.pts)e.pts=e.pts.map(x=>x===k?q:x);s.rels.push({id:'r'+s.seq++,t:'fix',a:q});}
    else but.set(k,e3Rp(Q[i]));}));
  const ref=Object.assign({},s.pts);but.forEach((v,k)=>{s.pts[k]=v;});
  if(!e3Solve(s,{ref})){Object.assign(s,JSON.parse(P0));return -n;}return n;
}
function e3cRouvre(){ // réouverture : les arêtes reprises se recalent si la pièce a changé
  const s=e3Cur();if(!s||!s.lines.concat(e3cEnts(s)).some(e3cSuivi))return;let n=0;
  e3Edit('arêtes mises à jour',c=>{n=e3cProjMaj(c);return n>0;});if(n>0)e3Say(n+' arête'+(n>1?'s':'')+' reprise'+(n>1?'s':'')+' recalée'+(n>1?'s':'')+' sur la pièce ou sur son esquisse.');else if(n<0)e3Say('⚠ La pièce a changé, mais les cotes empêchent de recaler les arêtes reprises.');
}
/* ── coupe de la pièce par le plan choisi ── */
function e3cCouper(e){
  const m=e3Mode,s=e3Cur();let sh=null,face=null;const f=pickFace(e);
  if(!f){const h=e3cHit(e,{tr:false});if(h){m.iso=h.P.slice();e3Refresh();e3Say('Le plan de coupe passe par ce point. Cliquez maintenant '+(m.coupe==='face'?'une face.':'la pièce.'));}else e3Say('Cliquez '+(m.coupe==='face'?'une face':'la pièce')+' ; ou d’abord un point du tracé, par où passera le plan.');return;}
  const b=bodies.find(q=>q.mesh===f.mesh);sh=selShapeDe(b);if(!sh){e3Say('Cette pièce n’a pas de forme exacte : pas d’intersection.');return;}
  const F=e3cPlan(),o=m.iso||F.o||[0,0,0],V=a=>({x:a[0],y:a[1],z:a[2]}),B={o:V(o),u:V(F.u),v:V(F.v),n:V(F.n)};let L=[];
  try{
    if(m.coupe==='face'){const g=(f.mesh.geometry.userData.occGroups||[]).find(q=>f.fi>=q.start&&f.fi<q.start+q.count);face=g&&occFaceAt(sh,g.f);if(!face)throw 0;L=occIsectSection(face,B,false);}else L=occIsectSection(sh,B,false);
  }catch(x){L=[];}finally{if(face)try{face.delete();}catch(x){}}
  if(!L.length){e3Say('Le plan « '+(E3_PL[m.pl]||'de la face')+' » ne coupe pas '+(m.coupe==='face'?'cette face':'la pièce')+' ici. Cliquez un point du tracé pour le déplacer, ou choisissez un autre plan.');return;}
  const W=(x,y)=>e3Mad(e3Mad(o,F.u,x),F.v,y);let n=0;
  e3Edit('intersection',c=>{L.forEach(q=>{
    let D=null;if(q.type==='line')D={k:'line',a:W(q.x1,q.y1),b:W(q.x2,q.y2)};
    else if(q.type==='circle')D={k:'circle',c:W(q.cx,q.cy),n:F.n,a:W(q.cx+q.r,q.cy)};
    else if(q.type==='arc'){const a=Math.atan2(q.y1-q.cy,q.x1-q.cx);let d=Math.atan2(q.y2-q.cy,q.x2-q.cx)-a;while(d<=0)d+=2*Math.PI;D={k:'arc',a:W(q.x1,q.y1),m:W(q.cx+q.r*Math.cos(a+d/2),q.cy+q.r*Math.sin(a+d/2)),b:W(q.x2,q.y2)};}
    else{const K=Math.min(40,Math.max(6,q.n)),Z=q.dense,P=[];for(let i=0;i<(q.closed?K:K+1);i++)P.push(W(...Z[Math.round(i*(Z.length-1)/K)]));D={k:'pts',pts:P,closed:q.closed};}
    if(e3cFixe(c,D,m.aux===true,{}))n++;});return n;});
  e3Refresh();e3Say(n?n+' trait'+(n>1?'s':'')+' d’intersection posé'+(n>1?'s':'')+', fixe'+(n>1?'s':'')+'.':'Cette intersection est déjà dans l’esquisse.');
}
/* ── texte : contours calculés par l'esquisse à plat (50-esquisse-96), gardés en mémoire ── */
const e3cTxtMem=new Map();let e3cTxtEn=false;
function e3cTxtPoly(s,e){
  const F=SK_TXT_FONTS.parsed.get(e.font||skTxt.ps);
  if(!F){if(!e3cTxtEn){e3cTxtEn=true;skTxtEnsureFonts().then(()=>skTxtFont(SK_TXT_FONTS.byPs.has(e.font)?e.font:skTxt.ps)).then(q=>{if(q){if(e.font&&!SK_TXT_FONTS.parsed.has(e.font))SK_TXT_FONTS.parsed.set(e.font,q);sk3dRedessine();}}).catch(()=>{});}
    const P=s.pts;return [[P[e.o],P[e.x],P[e.y],P[e.o]]];}
  const k=(e.font||'')+'|'+e.h+'|'+e.str;let C=e3cTxtMem.get(k);
  if(!C){C=skTxtLayout(F,{str:e.str,h:e.h}).contours.map(c=>{const o=[c.s];let cur=c.s;c.seg.forEach(g=>{const B=skTxtBz(g,cur),n=g.k==='L'?1:8;for(let i=1;i<=n;i++){const t=i/n;let Q=B;while(Q.length>1)Q=Q.slice(1).map((q,j)=>[Q[j][0]+(q[0]-Q[j][0])*t,Q[j][1]+(q[1]-Q[j][1])*t]);o.push(Q[0]);}cur=g.p;});return o;});if(e3cTxtMem.size>50)e3cTxtMem.clear();e3cTxtMem.set(k,C);}
  const O=s.pts[e.o],u=e3Unit(e3Sub(s.pts[e.x],O)),v=e3Unit(e3Sub(s.pts[e.y],O));
  return C.map(c=>c.map(q=>e3Mad(e3Mad(O,u,q[0]),v,q[1])));
}
/* ── dessin (appelé par e3DrawAll et e3Refresh, 55) ── */
function e3cDraw(g,s,st,t){
  const A=[],B=[],C=[];
  e3cEnts(s).forEach(e=>{
    if(e.t==='pt'){const P=s.pts[e.a];E3_PL&&['x','y','z'].forEach(k=>C.push([e3V(e3Mad(P,E3_AX[k],-t/2)),e3V(e3Mad(P,E3_AX[k],t/2))]));return;}
    (e.t==='text'?e3cTxtPoly(s,e):[e3cPoly(s,e)]).forEach(L=>{if(L.length>1)(e.aux?C:st&&e3cEntPts(e).some(p=>st.free.has(p))?B:A).push(L.map(e3V));});});
  if(A.length)sk3dTraits(g,A,{col:skStrong3D(),larg:SK3D_FORT,fort:true});
  if(B.length)sk3dTraits(g,B,{col:0x64d2ff,larg:SK3D_FORT,fort:true});
  if(C.length)sk3dTraits(g,C,{col:0xffd60a,larg:SK3D_AIDE,tiret:t,vide:t*0.8});
}
function e3cTraitPolys(s,id){const e=e3cGet(s,id);return !e||e.t==='pt'?[]:(e.t==='text'?e3cTxtPoly(s,e):[e3cPoly(s,e)]).map(L=>L.map(e3V));}
function e3cMontre(g,s,dot){ // choix, points déjà cliqués, plan pris sur une face
  const m=e3Mode,L=[];m.pick.forEach(id=>{if(s.pts[id])dot(s.pts[id],0xff9f0a,7);else L.push(...e3cTraitPolys(s,id));});
  if(L.length)sk3dTraits(g,L,{col:0xff9f0a,larg:{vu:5,cache:4}});
  m.clics.forEach(P=>dot(P,0xff9f0a,5));if(e3rOn())e3rMontre(g,s,dot);
  if(m.pl==='FACE'&&e3PlFace){const F=e3PlFace,r=40*triadWpp(e3V(F.o)),q=(a,b)=>e3V(e3Mad(e3Mad(F.o,F.u,a*r),F.v,b*r));sk3dTraits(g,[[q(-1,-1),q(1,-1),q(1,1),q(-1,1),q(-1,-1)]],{col:0x30d158,larg:{vu:1.6,cache:1.2}});}
}
/* ── aperçu sous la souris ── */
function e3cHover(){
  const m=e3Mode,s=e3Cur();e3Wipe(e3Hov);e3Hov=null;if(!s)return;
  let txt='',main=false;const g=new THREE.Group();g.name='e3Hov';const tr=(L,col,o)=>{if(L.length)sk3dTraits(g,L,Object.assign({col,larg:{vu:3,cache:2.5}},o||{}));};
  const dot=(P,col,r)=>{const q=pointEcran(col,r,988);q.position.copy(e3V(P));g.add(q);},ev=m.ev,dh=ev?e3DimHit(ev):null;
  const pl=ev&&m.clics.length?e3PlaneAt(ev):null;
  Object.keys(e3Tri.userData.planes).forEach(p=>{e3Tri.userData.planes[p].material.opacity=p===m.pl&&!m.ax?0.75:p===pl?0.55:0.2;});
  if(m.drag&&m.drag.on){if(e3Lab)e3Lab.style.display='none';return;}
  if(dh){txt=dh._tip;main=true;}
  else if(m.face){txt='Cliquez une face : elle donne le plan';main=true;}
  else if(m.con||E3C_CAPT[m.outil]){
    if(ev&&m.outil==='project'&&!m.con){const h=e3cDehHit(ev);if(h){if(h.tr)tr([h.tr.L.map(e3V)],0x30d158);else dot(h.p,0x30d158,7);txt=h.nom;main=true;}}
    else if(ev&&e3rOn()&&!m.con){txt=e3rHover(ev,tr,dot);main=true;}
    else if(ev&&m.outil==='offset'&&m.pick.length){const o=e3cEcartAt(ev);if(o&&o.d>1e-3){const c=JSON.parse(JSON.stringify(s)),r=e3cOffset(c,m.pick[0],o.d,o.Q,e3cPlan().n);if(r.ids)tr([].concat(...r.ids.map(i=>e3cTraitPolys(c,i))),0x30d158);txt=r.err||e3F(o.d)+' mm';}main=true;}
    else if(ev){const h=e3cHit(ev,{pt:m.con?!e3cTraitsSeuls():!/^(trim|offset|project)$/.test(m.outil)});
      if(h){main=true;if(h.kind==='pt')dot(h.P,0x30d158,7);else if(m.outil==='trim'&&!m.con){const e=e3cGet(s,h.id),c=e3cCurve(s,e);if(c){const k=e3cMorceau(s,e,e3cClosest(c,h.P)),hi=k.hi<=k.lo?k.hi+1:k.hi,L=[];for(let i=0;i<=40;i++)L.push(e3V(c.at((k.lo+(hi-k.lo)*i/40)%1.0000001)));tr([L],0xff453a,{larg:{vu:5,cache:4}});txt='à enlever';}}else tr(e3cTraitPolys(s,h.id),0x30d158);}
      else{const x=m.con||m.outil==='select'||m.outil==='dim'?e3cDehHit(ev,e3cTraitsSeuls()):null;if(x){main=true;txt=x.nom;if(x.tr)tr([x.tr.L.map(e3V)],0x30d158);else dot(x.p,0x30d158,7);}}}
    if(!txt&&m.con)txt=E3C_CON[m.con]+' : '+e3cManque();
  }else{ // forme en cours
    const T=ev||m.len||m.ang?e3cVise():null;
    if(pl&&!(T&&T.kind==='pt')){txt='Plan « '+E3_PL[pl]+' »';main=true;}
    else if(T&&T.p){
      const mo=e3cMode(m.outil,m.modes[m.outil]),n=m.clics.length,Q=m.clics.concat([T.p]),snap=T.nom||{pt:'point',mid:'milieu',line:'sur le trait',align:'aligné'}[T.kind]||'';
      if(T.tr)tr([T.tr.L.map(e3V)],0x30d158);dot(T.p,snap&&T.kind!=='align'?0x30d158:0xffffff,snap?6:4);if(T.kind==='align'&&T.ref)tr([[e3V(T.ref),e3V(T.p)]],0x8e8e93,{larg:{vu:1.5,cache:1.5},tiret:8,vide:6});
      let ok=false;
      if(n&&(E3C_FORMES[m.outil].suite||n===mo[2].length-1)&&e3Len(e3Sub(T.p,m.clics[n-1]))>1e-3){
        const c=/tangent/.test(mo[0])||m.outil==='spline'?JSON.parse(JSON.stringify(s)):{cao:true,pts:{},lines:[],ents:[],rels:[],dims:[],seq:1};let r=null;try{r=e3cForme(c,m.outil,mo[0],Q,e3cPlan(),{aux:m.aux===true,cotes:m.cotes});}catch(e){}
        if(r&&r.ids){ok=true;const L=r.ids.map(i=>e3cGet(c,i)).filter(e=>e&&!e.hd);tr([].concat(...L.filter(e=>!e.aux||m.aux).map(e=>e3cTraitPolys(c,e.id))),0xff9f0a);tr([].concat(...L.filter(e=>e.aux&&!m.aux).map(e=>e3cTraitPolys(c,e.id))),0xffd60a,{larg:SK3D_AIDE,tiret:8*e3Ray(ev||e3Mid(),T.p).mmpx,vide:6*e3Ray(ev||e3Mid(),T.p).mmpx});
          const p=e3cGet(c,r.m);if(p&&m.outil==='rect')txt=e3F(e3cLen(c,p))+' × '+e3F(e3cLen(c,e3cGet(c,r.m2)));else if(p&&e3cRond(p))txt=(p.t==='circle'?'Ø '+e3F(2*e3cRay(p,c.pts)):'R '+e3F(e3cRay(p,c.pts)))+' mm';}
        else if(r&&r.err)txt=r.err;
      }
      if(n&&!ok)tr([Q.slice(-2).map(e3V)],0xff9f0a,{larg:{vu:2,cache:2}});
      if(!txt&&n)txt=e3F(e3Len(e3Sub(T.p,m.clics[n-1])))+' mm';if(snap)txt+=(txt?' · ':'')+snap;main=T.kind==='pt';
    }else if(T&&T.err)txt=T.err;
  }
  e3Hov=g;scene.add(g);
  if(e3Lab){e3Lab.textContent=txt;e3Lab.style.display=txt&&ev?'block':'none';if(ev){e3Lab.style.left=ev.clientX+16+'px';e3Lab.style.top=ev.clientY+(e3m()?-64:18)+'px';}}
  try{renderer.domElement.style.cursor=main?'pointer':E3C_CAPT[m.outil]&&!m.con?'default':'crosshair';}catch(e){}
  viewWake();
}
/* ── outils ── */
function e3cAide(){
  const m=e3Mode;if(m.con)return E3C_CON[m.con]+' : '+e3cManque();if(e3rOn())return e3rAide();
  const F=E3C_FORMES[m.outil];
  if(F){const mo=e3cMode(m.outil,m.modes[m.outil]),n=m.clics.length,s=m.outil==='spline';
    return F.nom+' : cliquez '+(s&&n?'le point suivant'+(n>1?'. Clic droit ou Entrée : fin ; clic sur le 1er point : courbe fermée. Le plan peut changer d’un point à l’autre':''):mo[2][Math.min(n,mo[2].length-1)])+'.';}
  return {select:'Cliquez des points ou des traits, puis une contrainte. Les arêtes et les autres esquisses se choisissent aussi. Glissez un point ou un trait pour le déplacer.',line:'Ligne : cliquez le départ, puis les points suivants. Clic droit : fin.',dim:'Cote : cliquez un trait puis à côté, deux points, deux lignes, ou un point et une ligne.',
    trim:'Ajuster : cliquez le morceau à enlever.',offset:m.pick.length?'Décalage : cliquez le côté et la distance, ou tapez-la puis Entrée.':'Décalage : cliquez un trait ; ceux qui le suivent viennent avec lui.',fillet:'Congé : cliquez un coin, ou deux lignes.',chamfer:'Chanfrein : cliquez un coin, ou deux lignes.',
    project:'Projeter : cliquez une arête, ou un trait ou un point d’une autre esquisse.',isect:'Intersection : cliquez '+(m.coupe==='face'?'une face':'la pièce')+' ; un point du tracé déplace le plan de coupe.'}[m.outil]||'';
}
function e3cManque(){const m=e3Mode,s=e3Cur(),n=m.pick.length;if(m.con==='sym')return n<2?'choisissez '+(n?'le second élément':'deux points, deux lignes ou deux cercles')+', puis la ligne d’axe':'cliquez la ligne d’axe';
  if(E3_AX[m.con]||m.con==='fix')return 'cliquez '+(m.con==='fix'?'les points ou les traits à bloquer':'une ligne, un cercle ou un arc');return n?'cliquez le second élément':'cliquez deux éléments ; '+(/^(tan|curv|coinc|mid)$/.test(m.con)?'le premier sert de modèle':'le premier sert de modèle');}
function e3cOutil(t){
  const m=e3Mode;if(!m)return;if(e3DimInp)e3DimInp.blur();
  if(t==='aux'){const s=e3Cur(),K=m.pick.filter(id=>!s.pts[id]);
    if(!K.length){m.aux=m.aux?false:true;e3BarSync();return;}
    e3Edit('trait de construction',c=>{const L=K.map(i=>e3rSource(c,e3cGet(c,i))).filter(e=>e&&!e.hd&&e.t!=='pt'),on=L.some(e=>!e.aux);L.forEach(e=>{if(on)e.aux=true;else delete e.aux;});return L.length;});e3Refresh();return;}
  if(t==='perp'||E3C_CON[t]){e3cCon2(t);return;}
  if(m.clics.length>1&&m.outil==='spline')e3cFin();
  const meme=m.outil===t&&!m.con,choix=m.pick.slice();if(m.rep&&m.rep.r)m.rep0=m.rep.r;m.rep=null;m.con=null;m.outil=meme&&t!=='line'?'select':t;
  m.face=false;m.tool=null;m.clics=[];m.from=m.ax=m.T=m.selL=m.selD=null;m.pick=[];m.len=m.ang='';m.iso=null;if(t==='text')skTxtEnsureFonts().catch(()=>{});
  if(t==='fillet'||t==='chamfer')m.len=e3F(m.rayon);
  if(m.outil==='rep'){e3rStart(choix);return;}
  e3Refresh();renderProps();e3Say(e3cAide());
}
function e3cCon2(t){ // bouton d'une contrainte : sur le choix s'il suffit, sinon elle attend les clics
  const m=e3Mode,s=e3Cur(),b=e3cConBesoin(t,m.pick.map(i=>e3cNature(s,i)));m.clics=[];m.from=null;m.face=false;
  if(b==='ok'){e3cPoser(t);return;}
  if(m.con===t){m.con=null;e3Refresh();e3Say(e3cAide());return;}
  m.con=t;m.selD=null;if(b!=='suite')m.pick=[];e3Refresh();renderProps();e3Say(b!=='suite'&&b?b:e3cAide());
}
function e3cPoser(t){
  const m=e3Mode,ids=m.pick.slice();let r=null;
  const ok=e3Edit('contrainte 3D',c=>{r=e3cCon(c,t,ids);return r===true;});
  m.pick=[];e3Refresh();renderProps();e3Say(ok?E3C_CON[t]+' : c’est tenu.':'⚠ '+(r&&r.err||'Impossible ici.'));return ok;
}
function e3cFin(){ // spline terminée ; false s'il n'y a rien à terminer
  const m=e3Mode;if(m.outil!=='spline'||m.clics.length<2)return false;return e3cCreer(m.clics,{});
}
function e3cCreer(Q,o){
  const m=e3Mode,mo=e3cMode(m.outil,m.modes[m.outil])[0],L=e3Val(m.len),H=e3Val(m.ang),tl=String(m.len).trim(),th=String(m.ang).trim(),pl=e3cPlan();let r=null;
  const opt=Object.assign({aux:m.aux===true,cotes:m.cotes,sens:m.sens},o||{}),cote=[];
  const ok=e3Edit((E3C_FORMES[m.outil].nom).toLowerCase()+' 3D',c=>{
    r=e3cForme(c,m.outil,mo,Q,pl,opt);if(r.err)return false;
    const cot=(id,b)=>{const d=id&&e3DimNew(c,id,b||null);if(d&&d.d&&!d.old){if(d.d.ref)c.dims=c.dims.filter(x=>x!==d.d);else return d.d.id;}return null;};
    if(L!=null&&m.outil!=='spline'&&r.m&&!(m.outil==='slot'&&Q.length<3))cote.push([cot(r.m),tl]);
    if(H!=null&&m.outil==='rect'&&r.m2)cote.push([cot(r.m2),th]);return true;});
  m.clics=[];m.len=m.ang='';m.ax=null;m.ev=e3m()?null:m.ev;
  if(ok){const s=e3Cur();cote.forEach(([id,t])=>{const d=id&&s.dims.find(q=>q.id===id);if(d&&!parIsNumber(t)){const v=d.v;if(!parFxSet(d,'v',t).ok||Math.abs(d.v-v)>1e-6){delete d.expr;d.v=v;}}});} // formule tapée gardée quand elle donne la même valeur
  e3Refresh();e3Say(ok?e3cAide():'⚠ '+(r&&r.err||'Impossible ici.'));return !!ok;
}
/* ── clics ── */
function e3cClick(e){ // true : traité ici ; false : la ligne (55)
  const m=e3Mode,s=e3Cur();
  if(m.face){e3cPrendFace(e);return true;}
  if(m.con){const h=e3cHitTout(e);if(!h){e3Say(e3cAide());return true;}
    const K=m.pick.concat(m.pick.indexOf(h.id)<0?[h.id]:[]),b=e3cConBesoin(m.con,K.map(i=>e3cNature(s,i)));
    if(b==='ok'){m.pick=K;e3cPoser(m.con);}else if(b==='suite'){m.pick=K;e3Refresh();e3Say(e3cAide());}else e3Say(b);return true;}
  switch(m.outil){
    case 'line':return false;
    case 'rep':e3rClick(e);return true;
    case 'select':{const h=e3cHitTout(e);if(e3rDbl(e,h&&h.id))return true;m.selD=null;if(!h)m.pick=[];else{const i=m.pick.indexOf(h.id);if(i<0)m.pick.push(h.id);else m.pick.splice(i,1);}e3Refresh();renderProps();if(h&&h.nom)e3Say('Repris comme repère, en construction : '+h.nom+'. Ajoutez un autre élément, puis une contrainte ou une cote ; Suppr l’efface.');return true;}
    case 'dim':e3cCoter(e);return true;
    case 'project':e3cProjeter(e);return true;
    case 'isect':e3cCouper(e);return true;
    case 'trim':{const h=e3cHit(e,{pt:false});if(!h||h.kind==='text'){e3Say('Cliquez le morceau à enlever.');return true;}if(e3cGet(s,h.id).rep){e3Say(E3R_COPIE);return true;}let r=null;const ok=e3Edit('ajuster',c=>{const av=e3rIds(c);r=e3cTrim(c,h.id,h.P);if(!r.err)e3rAdopte(c,[h.id],av);return !r.err;});e3Refresh();e3Say(ok?(r.tout?'Trait effacé : rien ne le coupait.':'Ajusté.')+' Cliquez un autre morceau, ou Échap.':'⚠ '+r.err);return true;}
    case 'offset':{
      if(!m.pick.length){const h=e3cHit(e,{pt:false});if(!h||!e3cGet(s,h.id)||h.kind==='autre'){e3Say('Cliquez un trait.');return true;}m.pick=[h.id];e3Refresh();e3Say(e3cAide());return true;}
      e3cDecaler(e);return true;}
    case 'fillet':case 'chamfer':{
      const h=e3cHit(e);let K=null;
      if(h&&h.kind==='pt'){const L=s.lines.filter(l=>!l.aux&&(l.a===h.id||l.b===h.id));if(L.length!==2){e3Say('Cliquez un coin où deux lignes se rejoignent.');return true;}K=L.map(l=>l.id);}
      else if(h&&h.kind==='line'){if(m.pick.indexOf(h.id)<0)m.pick.push(h.id);if(m.pick.length<2){e3Refresh();e3Say('Cliquez la seconde ligne.');return true;}K=m.pick;}
      else{e3Say(e3cAide());return true;}
      if(K.some(i=>e3cGet(s,i).rep)){m.pick=[];e3Refresh();e3Say(E3R_COPIE);return true;}
      const v=e3Val(m.len);let r=null;const ok=e3Edit(m.outil==='fillet'?'congé 3D':'chanfrein 3D',c=>{const av=e3rIds(c);r=(m.outil==='fillet'?e3cFillet:e3cChamfer)(c,K[0],K[1],v);if(!r.err)e3rAdopte(c,K,av);return !r.err;});
      m.pick=[];if(ok)m.rayon=v;e3Refresh();e3Say(ok?(m.outil==='fillet'?'Congé R '+e3F(v):'Chanfrein '+e3F(v)+' mm')+' posé.':'⚠ '+r.err);return true;}
  }
  // formes
  const T=e3cVise(e),pl=m.clics.length?e3PlaneAt(e):null;if(pl&&T.kind!=='pt'){e3SetPl(pl);return true;}
  e3cPoint(T);return true;
}
function e3cPoint(T){
  const m=e3Mode;if(!T||!T.p){e3Say(T&&T.err||'Point illisible.');return false;}
  const mo=e3cMode(m.outil,m.modes[m.outil]),n=m.clics.length,P=T.p.slice(),eq=Q=>e3Len(e3Sub(P,Q))<=1e-3;
  if(m.outil==='text'){const t=prompt('Texte :',m.txt||'');if(!t)return false;const h=e3Val(m.len);m.txt=t;if(h>0)m.th=h;m.len='';return e3cCreer([P],{str:t,h:m.th,font:skTxt.ps||undefined});}
  if(m.outil==='spline'){
    if(n&&eq(m.clics[n-1]))return e3cFin(); // double-clic : fin
    if(n>2&&eq(m.clics[0]))return e3cCreer(m.clics,{closed:true});
  }else if(n&&m.clics.some(eq)){e3Say('Cliquez un autre endroit.');return false;}
  const av=m.clics.slice();m.clics.push(P);m.still=true;
  if(m.outil!=='spline'&&m.clics.length>=mo[2].length){
    if(!e3cCreer(m.clics,{})){m.clics=av;e3Refresh();return false;}return true;} // refusée : les points d'avant restent
  m.ax=null;m.sg=0;if(m.outil==='spline'||m.outil!=='slot')m.len=m.ang='';if(m.outil==='slot')m.len='';
  e3Refresh();e3Say(e3cAide());return true;
}
function e3cCoter(e){
  const m=e3Mode,s=e3Cur(),h=e3cHitTout(e),un=m.pick[0]||null;
  if(!un){if(!h){e3Say(e3cAide());return;}if(h.kind==='spline'||h.kind==='autre'){e3Say('Une spline se cote par ses points ou ses poignées.');return;}
    m.pick=[h.id];e3Refresh();e3Say(h.kind==='pt'?'Cliquez un second point, ou une ligne.':h.kind==='rond'?'Cliquez à côté pour son '+(e3cEnt(s,h.id).t==='arc'?'rayon':'diamètre')+', ou un autre élément pour la distance.':'Cliquez à côté pour sa longueur, ou un autre élément.');return;}
  if(!h&&s.pts[un]){e3Say('Cliquez un second point, ou une ligne.');return;}
  let r=null;e3Edit('cote 3D',c=>{r=e3DimNew(c,un,h&&h.id!==un?h.id:null);if(r.err||r.old)return false;if(!h){const w=e3OffAt(e,c,r.d);if(w)r.d.off=w;}return true;});
  m.pick=[];e3Refresh();if(r.err){e3Say(r.err);return;}e3DimAsk(r.d.id);
}
function e3cEcartAt(e){ // distance et côté d'un décalage sous la souris
  const m=e3Mode,s=e3Cur(),id=m.pick[0];if(!s||!id)return null;const S=e3cSuiteDe(s,id),n=e3cPlanDe(s,S.chain,e3cPlan().n);if(!n)return {d:1,Q:[0,0,0]};
  const O=s.pts[e3cEntPtsL(e3cGet(s,id))[0]],R=e3Ray(e,O),k=e3Dot(R.d,n);if(Math.abs(k)<.03)return null;
  const Q=e3Mad(R.o,R.d,e3Dot(e3Sub(O,R.o),n)/k);let d=1e99;S.chain.forEach(q=>{const c=e3cCurve(s,q.e);d=Math.min(d,e3Len(e3Sub(c.at(e3cClosest(c,Q)),Q)));});
  const v=e3Val(m.len),st=e3Step(R.mmpx);return {d:v>0?v:Math.max(st,Math.round(d/st)*st),Q};
}
function e3cDecaler(e){
  const m=e3Mode,o=e3cEcartAt(e);if(!o){e3Say('Ce plan est vu par la tranche : tournez la vue.');return;}
  let r=null;const tl=String(m.len).trim(),ok=e3Edit('décalage 3D',c=>{r=e3cOffset(c,m.pick[0],o.d,o.Q,e3cPlan().n);return !r.err;});
  m.pick=[];m.len='';e3Refresh();if(!ok){e3Say('⚠ '+r.err);return;}e3Say('Décalage de '+e3F(o.d)+' mm.');if(r.d&&!tl)e3DimAsk(r.d.id);
}
function e3cPrendFace(e){
  const m=e3Mode,f=pickFace(e),n=f&&faceNormalWorld(f.mesh,f.fi);if(!n){e3Say('Cliquez une face de la pièce.');return;}
  const N=e3Unit([n.x,n.y,n.z]).map(v=>Math.abs(v)<1e-7?0:Math.abs(Math.abs(v)-1)<1e-7?Math.sign(v):v);
  const r=renderer.domElement.getBoundingClientRect();rayc.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);const h=rayc.intersectObject(f.mesh,false)[0];if(!h)return;
  let u=[1,0,0];if(Math.abs(N[0])>.9)u=[0,1,0];u=e3Unit(e3Sub(u,e3Mul(N,e3Dot(u,N))));const v=e3Cross(N,u),O=[h.point.x,h.point.y,h.point.z],z=N.findIndex(q=>Math.abs(q)===1);
  const o=z>=0?[0,1,2].map(i=>i===z?O[i]:Math.round(O[i])):O;
  e3PlFace={o:e3Rp(o),u,v,n:N};m.pl='FACE';m.plMis=true;m.face=false;m.ax=null;e3Refresh();e3Say('Le plan est celui de cette face. '+e3cAide());
}
/* ── fin, clavier, effacer ── */
function e3cStop(){ // clic droit, Échap ; false : plus rien en cours
  const m=e3Mode;if(e3rOn()&&!m.con&&e3rEchap())return true;
  if(m.face){m.face=false;e3Refresh();return true;}
  if(m.clics.length){if(!e3cFin()){m.clics=[];m.len=m.ang='';e3Blur();e3Refresh();e3Say(e3cAide());}return true;}
  if(m.con){m.con=null;m.pick=[];e3Refresh();e3Say(e3cAide());return true;}
  if(m.selD||m.pick.length){m.selD=null;m.pick=[];e3Refresh();renderProps();return true;}
  if(m.from||m.ax||(m.outil==='line'&&(m.len||m.ang))){m.from=m.T=m.ax=null;m.sg=0;m.len=m.ang='';e3Blur();e3Refresh();e3Say(e3cAide());return true;}
  if(m.outil!=='select'){e3Blur();e3cOutil('select');return true;}
  return false;
}
function e3cDelSel(){
  const m=e3Mode,s=e3Cur();if(!m.pick.length)return false;const K=m.pick.slice();m.pick=[];
  e3Edit('suppression 3D',c=>{const h=K.filter(i=>(e3LineById(c,i)||{}).hd),r=e3rSuppr(c,K.filter(i=>h.indexOf(i)<0));h.forEach(i=>{const l=e3LineById(c,i);if(l)e3cPoigneeOter(c,e3cEnt(c,l.hd),l.a);});if(r.length)e3cDel(c,r);return true;});
  if(m.from&&!e3PtAt(s,m.from)&&e3Len(m.from)>E3_TOL)m.from=null;e3Refresh();e3Say('🗑 Effacé  —  Ctrl+Z pour annuler.');return true;
}
function e3cKey(e,inp,eat){ // true : touche traitée
  const m=e3Mode,k=e.key;if(e3rOn()&&!m.con&&e3rKey(e,inp,eat))return true;
  if(k==='Enter'){
    if(m.outil==='line')return false;eat();
    if(m.outil==='spline'&&!m.len&&!m.ang){e3cFin();e3Blur();return true;}
    if(m.outil==='offset'&&m.pick.length&&m.len){e3cDecaler(m.ev||e3Mid());e3Blur();return true;}
    if(E3C_FORMES[m.outil]&&m.clics.length&&(m.len||m.ang)){if(e3cPoint(e3cVise()))e3Blur();}else if(inp)e3Blur();return true;}
  if(k==='Tab'&&e3Bar){const L=[...e3Bar.querySelectorAll('input')].filter(i=>i.offsetParent);if(!L.length)return false;eat();L[(L.indexOf(document.activeElement)+1)%L.length].focus();return true;}
  if(/^[xyz]$/i.test(k)&&!inp){eat();const a=k.toLowerCase();if(m.from||m.clics.length)e3SetAx(a);else if(m.pick.length)e3cCon2(a);return true;}
  const L={a:'arc',l:'line',c:'circle',g:'polygon',r:'rect',b:'slot',s:'spline',p:'project',i:'isect',t:'trim',d:'dim',f:'fillet',o:'offset',m:'rep'}[k.length===1?k.toLowerCase():'']; // mêmes touches qu'à plat (99-raccourcis-esquisse)
  if(L&&!inp&&!e.repeat){eat();if(m.outil!==L||m.con)e3cOutil(L);return true;}
  if(!inp&&/^[0-9.,(+-]$/.test(k)&&(m.clics.length||m.pick.length)){const i=[...e3Bar.querySelectorAll('input')].find(q=>q.offsetParent);if(i){i.focus();i.select();e.stopPropagation();return true;}}
  return false;
}
/* ── glisser (outil Sélection) ── */
function e3cDragArm(e){
  const m=e3Mode,s=e3Cur();if(!(m.outil==='select'||((m.outil==='line'||E3C_FORMES[m.outil])&&!m.from&&!m.clics.length))||m.con||m.face)return false; // aussi avec un outil de tracé, tant que rien n'est commencé
  const h=e3cHit(e);if(!h)return false;const q=h.kind==='pt'?null:e3cGet(s,h.id);if(e3rDe(s,h.id)){if(m.outil==='select')e3Say('Copie d’une répétition : elle suit l’original. Double-clic pour la régler, Suppr pour enlever cet exemplaire.');return false;}
  if(!q&&e3PtFixe(s,h.id)){if(m.outil==='select')e3Say('Point fixé 🔒 — retirez « Fixe » pour le déplacer');return false;} // V1.35.0 : plus d'étape d'annulation pour rien
  if(!q)m.drag={id:h.id,pid:e.pointerId,x:e.clientX,y:e.clientY,P0:s.pts[h.id].slice(),on:false};
  else m.drag={id:e3cEntPtsL(q)[0],cur:q.id,pid:e.pointerId,x:e.clientX,y:e.clientY,P0:h.P.slice(),on:false};
  return true;
}
function e3cDragCourbe(s,id,P0,P){ // trait tiré de P0 à P : il se déplace en entier, comme à plat ; cercle ou arc au centre tenu : son rayon change
  const e=e3cGet(s,id);if(!e)return;const ref=s.pts;
  if(e3cRond(e)&&e3FixedPts({pts:ref,rels:s.rels},{libre:1}).has(e.c)){const r=e3Len(e3Sub(P,s.pts[e.c]));if(r<.1)return;const d={id:'?',t:'rad',a:id,v:r};e3SolveHold(s,d,{cons:[d],ref:JSON.parse(JSON.stringify(ref))});return;}
  const K=new Set(e3cEntPtsL(e));if(e.t==='spline')Object.values(e3cHandles(s,e)).forEach(p=>K.add(p));
  const d=e3Sub(P,P0);s.pts=Object.assign({},ref);K.forEach(p=>{s.pts[p]=e3Rp(e3cAdd(ref[p],d));});
  const f=e3FixedPts({pts:ref,rels:s.rels},{libre:1});if([...K].some(p=>f.has(p)))[...K].forEach(p=>{if(f.has(p))s.pts[p]=ref[p];});
  if(!e3Solve(s,{ref,libre:!f.size,lourds:K}))s.pts=ref; // lourds : le trait reste sous la souris, ce qui lui est lié suit
}
/* ── barre d'outils, petite barre, panneau ── */
function e3cCss(){
  if(document.getElementById('e3cCss'))return;const st=document.createElement('style');st.id='e3cCss';
  st.textContent='body.mf-e3c #mfRibbon{display:none!important}#e3cRuban{display:flex;flex-wrap:wrap;gap:2px;align-items:stretch;margin-bottom:8px;padding:6px 10px;background:var(--surface,var(--panel,#1e1e1e));border:1px solid var(--border,#444);border-radius:var(--radius,10px);color:var(--text,#eee)}'+
    '#e3cRuban button{display:inline-flex;flex-direction:column;align-items:center;gap:3px;min-width:38px;padding:4px 2px 3px;line-height:1;border:1px solid transparent;border-radius:7px;background:none;color:inherit;flex:none;cursor:pointer}'+
    '#e3cRuban button:hover{background:rgba(127,127,127,.14)}#e3cRuban button[aria-pressed=true]{background:var(--primary,#0a84ff);color:#fff}#e3cRuban button[data-g=con][aria-pressed=true]{background:#30d158}'+
    '#e3cRuban button span{font-size:.58rem;font-weight:500;white-space:nowrap;opacity:.9}#e3cRuban .sep{width:1px;align-self:stretch;margin:0 3px;background:var(--border,#444)}#e3cRuban .ax{font:700 15px/20px system-ui;height:20px}'+
    '#e3cRuban .fin{margin-left:auto;align-self:center;padding:7px 12px;background:var(--primary,#0a84ff);color:#fff;font-size:.78rem;flex-direction:row}'+
    '@media (max-width:1500px){#e3cRuban button span{display:none}#e3cRuban button{min-width:33px}}#e3Bar.rep>:not([data-z=rep]):not([data-z=nom]):not(#e3cRuban){display:none!important}#e3Bar [hidden]{display:none!important}'+
    'body.mf-mobile #e3Bar{flex-wrap:nowrap}@media (orientation:landscape){body.mf-mobile #e3Bar{flex-wrap:wrap}body.mf-mobile #e3Bar #e3cRuban{flex:1 1 100%}}body.mf-mobile #e3Bar #e3cRuban{min-width:0;max-width:100%;flex-wrap:nowrap;overflow-x:auto;margin:0;padding:0 0 4px;border:none;background:none;-webkit-overflow-scrolling:touch}body.mf-mobile #e3cRuban button{min-width:52px;min-height:46px}body.mf-mobile #e3cRuban button span{display:block}body.mf-mobile #e3cRuban .fin{display:none}';
  document.head.appendChild(st);
}
function e3cBarMake(b){ // b : la petite barre (55) ; ici son contenu, et la grande à la place du ruban
  e3cCss();const r=e3cRub=document.createElement('div');r.id='e3cRuban';
  r.innerHTML=E3C_RUBAN.map(g=>g.map(([k,ic,lab,tip])=>'<button type="button" data-k="'+k+'" data-g="'+(E3C_CON[k]?'con':'outil')+'" title="'+tip+'">'+(ic?skIcon(ic,20):'<b class="ax" style="color:#'+E3_COL[k].toString(16).padStart(6,'0')+'">'+k.toUpperCase()+'</b>')+'<span>'+lab+'</span></button>').join('')).join('<i class="sep"></i>')+'<button type="button" class="fin" data-k="fin">✔ Terminer</button>';
  r.onclick=e=>{const q=e.target.closest('button');if(!q||!e3Mode)return;q.blur();if(q.dataset.k==='fin')e3Close();else e3cOutil(q.dataset.k);};
  const B=(a,k,t,tip)=>'<button type="button" data-a="'+a+'" data-k="'+k+'" title="'+tip+'">'+t+'</button>',cotes=()=>{b.querySelector('[data-n=cotes]').oninput=e=>{const v=Math.round(+e.target.value);if(e3Mode&&v>=3&&v<=60){e3Mode.cotes=v;e3HoverPaint();}};};
  if(e3m()){ // téléphone : une rangée d'outils qui défile, puis seulement ce qui sert à l'outil choisi
    b.innerHTML='<div class="r" data-l="modes"><span data-z="modes" style="display:contents"></span>'+B('cfin','','Finir','Terminer la courbe')+B('cfer','','Fermer','Refermer la courbe sur son premier point')+'</div>'+
      '<div class="r" data-l="dir">'+['x','y','z'].map(k=>B('dir','+'+k,'+'+k.toUpperCase(),'Dans le sens de '+k.toUpperCase())+B('dir','-'+k,'−'+k.toUpperCase(),'Dans le sens opposé à '+k.toUpperCase())).join('')+'</div>'+
      '<div class="r" data-l="val"><label data-c="len"><span></span> <input data-v="len" inputmode="decimal" enterkeyhint="done" autocomplete="off"></label><label data-c="ang"><span></span> <input data-v="ang" inputmode="decimal" enterkeyhint="done" autocomplete="off"></label><label data-c="cotes">Côtés <input type="number" min="3" max="60" data-n="cotes"></label><button type="button" class="primary" data-a="put" style="flex:0 0 84px">Poser</button></div>'+
      '<div class="r">'+Object.keys(E3_PL).map(k=>B('pl',k,E3_PL[k],'Plan des points suivants')).join('')+B('face','','Sur face','Prendre le plan d’une face de la pièce')+B('stop','','Fin','Fin du tracé, ou rien de choisi')+B('del','','🗑','Effacer ce qui est choisi')+'</div>';
    b.insertBefore(r,b.firstChild);cotes();return;}
  b.innerHTML='<b data-z="nom"></b><span class="sep"></span>'+Object.keys(E3_PL).map(k=>B('pl',k,E3_PL[k],'Plan des points suivants (aussi sur le petit repère)')).join('')+B('face','','Sur une face','Prendre le plan d’une face de la pièce')+'<span class="sep"></span>'+['x','y','z'].map(k=>B('ax',k,k.toUpperCase(),'Point suivant le long de l’axe '+k.toUpperCase()+' (touche '+k.toUpperCase()+')')).join('')+
    '<span class="sep"></span><span data-z="modes" style="display:contents"></span><label data-c="len"><span></span><input data-v="len" inputmode="decimal" autocomplete="off"></label><label data-c="ang"><span></span><input data-v="ang" inputmode="decimal" autocomplete="off"></label><label data-c="cotes">Côtés <input type="number" min="3" max="60" data-n="cotes" style="width:52px"></label>'+B('cfin','','Finir','Terminer la courbe (Entrée ou clic droit)')+B('cfer','','Fermer','Refermer la courbe sur son premier point');
  cotes();
  const rb=document.getElementById('mfRibbon');if(rb&&document.body.classList.contains('ui-modern')&&rb.parentNode){rb.parentNode.insertBefore(r,rb.nextSibling);document.body.classList.add('mf-e3c');try{window.dispatchEvent(new Event('resize'));}catch(e){}}
  else{const c=renderer.domElement.parentNode;c.parentNode.insertBefore(r,c);}
}
function e3cQuit(){if(!e3cRub)return;e3cRub.remove();e3cRub=null;e3PlFace=null;e3cPieceMem={cle:[],A:[],vue:''};e3cDehVide();document.body.classList.remove('mf-e3c');try{window.dispatchEvent(new Event('resize'));}catch(e){}}
function e3cAct(a,k){ // boutons de la petite barre propres au mode CAO
  const m=e3Mode;
  if(a==='face'){m.face=!m.face;e3Refresh();if(m.face)e3Say('Cliquez une face de la pièce : elle donne le plan des points suivants.');return true;}
  if(a==='mode'){if(m.outil==='isect')m.coupe=k;else m.modes[m.outil]=k;m.clics=[];m.len=m.ang='';e3Refresh();e3Say(e3cAide());return true;}
  if(a==='cfin'){e3cFin();return true;}
  if(a==='cfer'){if(m.clics.length>2)e3cCreer(m.clics,{closed:true});else e3Say('Il faut au moins trois points pour fermer la courbe.');return true;}
  if(a==='stop'){e3cStop();return true;}
  if(a==='dir'&&m.clics.length){const ax=k[1],sg=k[0]==='-'?-1:1,off=m.ax===ax&&m.sg===sg;m.ax=off?null:ax;m.sg=off?0:sg;m.ang='';m.ev=null;e3Refresh();if(!off&&!m.len)e3Bar.querySelector('[data-v=len]').focus();return true;}
  if(a==='put'&&m.outil!=='line'){
    if(m.outil==='offset'){if(m.pick.length&&m.len)e3cDecaler(m.ev||e3Mid());else e3Say(e3cAide());}
    else if(!E3C_FORMES[m.outil]||!m.clics.length)e3Say(e3cAide());
    else if(!m.len&&!m.ang)e3Say('Donnez une valeur, ou touchez le point suivant dans la vue.');
    else{m.ev=null;if(e3cPoint(e3cVise()))e3Blur();}
    return true;}
  return false;
}
function e3cChamps(){ // [libellé du 1er champ, du 2e], null : champ caché
  const m=e3Mode,n=m.clics.length,mo=m.modes[m.outil];if(m.con||m.face)return [null,null];
  switch(m.outil){case 'line':return ['Longueur','Angle'];case 'spline':return ['Longueur','Angle'];case 'circle':return mo==='centre'?['Diamètre',null]:mo==='2pts'?['Diamètre',null]:[null,null];
    case 'arc':return mo==='centre'&&n<2?['Rayon',null]:[null,null];case 'rect':return mo==='3pts'?['Longueur',null]:['Largeur','Hauteur'];case 'slot':return [n<2?'Entraxe':'Largeur',null];case 'polygon':return ['Diamètre',null];
    case 'text':return ['Hauteur',null];case 'fillet':return ['Rayon',null];case 'chamfer':return ['Distance',null];case 'offset':return ['Distance',null];}
  return [null,null];
}
function e3cBarSync(){
  const m=e3Mode,b=e3Bar;if(!e3cRub)return;
  e3cRub.querySelectorAll('button').forEach(q=>{const k=q.dataset.k;q.setAttribute('aria-pressed',(k==='aux'?m.aux===true:q.dataset.g==='con'?m.con===k:!m.con&&m.outil===k)?'true':'false');});
  const F=E3C_FORMES[m.outil],tel=e3m(),nom=b.querySelector('[data-z=nom]'),Z=b.querySelector('[data-z=modes]'),L=m.outil==='isect'?[['face','Une face'],['corps','Toute la pièce']]:F&&F.modes.length>1?F.modes:[],cle=m.con?'':m.outil+'|'+L.length;
  if(nom)nom.textContent=m.con?E3C_CON[m.con]:F?F.nom:(E3C_RUBAN.flat().find(q=>q[0]===m.outil)||['','','Esquisse 3D'])[2];
  if(Z.dataset.cle!==cle){Z.dataset.cle=cle;Z.innerHTML=(m.con?[]:L).map(q=>'<button type="button" data-a="mode" data-k="'+q[0]+'">'+q[1]+'</button>').join('')+(L.length&&!m.con&&!tel?'<span class="sep"></span>':'');}
  const cur=m.outil==='isect'?m.coupe:m.modes[m.outil];Z.querySelectorAll('button').forEach(q=>q.setAttribute('aria-pressed',q.dataset.k===cur?'true':'false'));
  const C=e3cChamps();['len','ang'].forEach((k,i)=>{const l=b.querySelector('[data-c='+k+']');l.hidden=!C[i];l.firstChild.textContent=C[i]||'';});
  if(m.outil==='text')b.querySelector('[data-v=len]').placeholder=e3F(m.th);
  const n=b.querySelector('[data-c=cotes]');n.hidden=m.outil!=='polygon'||!!m.con;const i=n.querySelector('input');if(document.activeElement!==i)i.value=m.cotes;
  b.querySelector('[data-a=cfin]').hidden=b.querySelector('[data-a=cfer]').hidden=!(m.outil==='spline'&&m.clics.length>1);
  if(tel){const c=(k,v)=>{b.querySelector('[data-l='+k+']').hidden=!v;};c('modes',L.length&&!m.con);c('dir',!m.con&&(m.outil==='line'||m.outil==='spline'));c('val',C[0]||C[1]);}
  const T=b.querySelector('[data-a=face]');T.setAttribute('aria-pressed',m.face||m.pl==='FACE'?'true':'false');
  e3rBar();
}
const E3C_NOM={line:'Ligne',circle:'Cercle',arc:'Arc',spline:'Spline',pt:'Point de construction',text:'Texte'};
function e3cCompte(s){const L=e3cTraits(s),n=L.length;return n+' trait'+(n>1?'s':'');}
function e3cRelTxt(s,r,ids){
  const N={on:'Point sur une ligne',mid:'Milieu',par:'Parallèle',perp:'Perpendiculaire',eq:'Même longueur',tan:'Tangence',curv:'Courbure (G2)',coax:'Coaxial',eqr:'Même rayon',col:'Colinéaire',onc:'Point sur un cercle',ons:'Point sur une spline',sym:'Symétrie',fix:'Fixe',off:'Décalage'};return N[r.t]||r.t;
}
function e3cPanel(p,s,mk,note,btns,row){ // panneau pendant le tracé
  const m=e3Mode,n=e3StateOf(s).dof;
  if(s.lines.length||e3cEnts(s).length)note(n?'En bleu : encore libre ('+n+' mouvement'+(n>1?'s':'')+'). En blanc : tenu.':'✓ Tout est tenu par les cotes et contraintes.');
  const d=m.selD&&(s.dims||[]).find(q=>q.id===m.selD);
  if(d){
    p.appendChild(mk('div','pnl-h','Cote choisie'));
    note(({len:'Longueur',dist:'Distance entre deux points',gap:'Écart entre deux lignes',ang:'Angle',rad:'Rayon',dia:'Diamètre',pl:'Distance d’un point à une ligne',dx:'Distance le long de X',dy:'Distance le long de Y',dz:'Distance le long de Z',off:'Décalage'}[d.t]||'Cote')+' : '+e3DimTxt(d)+(d.expr&&d.expr.v?' = '+d.expr.v:''));
    if(d.exprErr&&d.exprErr.v)note('⚠ '+d.exprErr.v);
    btns((d.ref?[]:[['✏️ Changer',()=>e3DimAsk(d.id)]]).concat([['🗑 Effacer la cote',()=>e3DimDel(d.id),'danger']]));
    if(/^(len|dist|dx|dy|dz)$/.test(d.t)){note('Mesurée :');btns([['Directe','dist'],['Le long de X','dx'],['de Y','dy'],['de Z','dz']].filter(q=>q[1]!==d.t&&!(d.t==='len'&&q[1]==='dist')).map(([t,k])=>[t,()=>{const ok=e3Edit('sens d’une cote 3D',c=>e3cDimVers(c,d.id,k));e3Refresh();if(!ok)e3Say('Les deux points sont à la même hauteur dans cette direction : rien à coter.');}]));}
    return;
  }
  if(!m.pick.length){note(m.outil==='rep'?'Répétition : cliquez les formes, réglez dans la petite barre, puis Entrée. Une copie suit toujours son original.':e3cAide());if(m.outil!=='rep')e3rPanel(s,null,p,mk,note,btns);if(s.lines.concat(e3cEnts(s)).some(e3cSuivi))btns([['↻ Mettre à jour les arêtes reprises',()=>{const N=e3Edit('arêtes mises à jour',c=>e3cProjMaj(c)>0);e3Refresh();e3Say(N?'Arêtes reprises mises à jour.':'Rien à mettre à jour.');}]]);return;}
  const un=m.pick.length===1?m.pick[0]:null,e=un&&e3cGet(s,un);
  p.appendChild(mk('div','pnl-h',un?(s.pts[un]?'Point':e.hd?'Poignée de tangence':E3C_NOM[e.t||'line']):m.pick.length+' éléments choisis'));
  if(e&&e.rep){if(e.t!=='pt'&&e.t!=='text')note((e.t==='circle'?'Ø '+e3F(2*e3cRay(e,s.pts)):e.t==='arc'?'R '+e3F(e3cRay(e,s.pts)):'Longueur '+e3F(e3cLen(s,e)))+' mm');e3rPanel(s,e,p,mk,note,btns);btns([['🗑 Enlever cet exemplaire',()=>e3DelSel(),'danger']]);return;}
  const champ=(lab,v,fn)=>{const i=document.createElement('input');i.type='text';i.inputMode='decimal';i.value=e3F(v);i.onchange=()=>{const x=e3Val(i.value);if(!(x>0)||!fn(x)){e3Say('Valeur refusée : '+i.value);renderProps();return;}e3Refresh();};row(lab,i);};
  if(un&&s.pts[un]){
    note(s.pts[un].map((v,i)=>'XYZ'[i]+' '+e3F(v)).join('  ·  '));
    e3cEnts(s).filter(q=>q.t==='spline'&&q.mode!=='ctrl'&&q.pts.indexOf(un)>=0).forEach(q=>{const on=s.lines.some(l=>l.hd===q.id&&l.a===un);
      btns([[on?'Retirer la poignée de tangence':'⤢ Ajouter une poignée de tangence',()=>{e3Edit('poignée de spline',c=>{const x=e3cEnt(c,q.id);if(on)e3cPoigneeOter(c,x,un);else e3cPoignee(c,x,un);return true;});e3Refresh();if(!on)e3Say('Glissez le bout de la poignée pour orienter la courbe ; elle se cote et reçoit des contraintes.');}]]);});
  }else if(un&&e.t==null)champ('Longueur (mm)',e3LineLen(s,e),v=>e3Edit('longueur d’une ligne 3D',c=>e3SetLen(c,un,v)));
  else if(un&&e3cRond(e))champ(e.t==='circle'?'Diamètre (mm)':'Rayon (mm)',(e.t==='circle'?2:1)*e3cRay(e,s.pts),v=>e3Edit('rayon 3D',c=>{const q=c.dims&&c.dims.find(x=>(x.t==='rad'||x.t==='dia')&&x.a===un&&!x.ref),r=e.t==='circle'?v/2:v;if(q)return e3DimSet(c,q.id,q.t==='dia'?2*r:r);const D={id:'?',t:'rad',a:un,v:r};return e3SolveHold(c,D,{cons:[D],ref:JSON.parse(JSON.stringify(c.pts))});}));
  else if(un&&e.t==='spline'){note('Longueur '+e3F(e3cLen(s,e))+' mm · '+(e.mode==='ctrl'?'points de contrôle':e.pts.length+' points de passage'));
    if(!e.knots&&e.pts.length>2)btns([[e.closed?'Rouvrir la courbe':'Fermer la courbe',()=>{e3Edit('spline fermée',c=>{const q=e3cEnt(c,un);if(q.closed)delete q.closed;else q.closed=true;return true;});e3Refresh();}]]);
    if(e.mode!=='ctrl')note('Choisissez un de ses points pour lui donner une poignée de tangence.');}
  else if(un&&e.t==='text'){const i=document.createElement('input');i.type='text';i.value=e.str;i.onchange=()=>{if(i.value.trim())e3Edit('texte 3D',c=>{e3cEnt(c,un).str=i.value;return true;});e3Refresh();};row('Texte',i);
    champ('Hauteur (mm)',e.h,v=>e3Edit('texte 3D',c=>{const q=e3cEnt(c,un);q.h=v;return e3Solve(c,{fix:[q.o]});}));}
  const L=[];m.pick.forEach(id=>{const q=e3cGet(s,id),K=q?[id]:[id];if(q&&q.ax)L.push(['Suivant '+q.ax.toUpperCase(),c=>{delete e3LineById(c,id).ax;}]);if(q&&q.nx)L.push(['Plan perpendiculaire à '+q.nx.toUpperCase(),c=>{delete e3cEnt(c,id).nx;}]);
    const P=q?e3cEntPtsL(q):[];(s.rels||[]).forEach(r=>{if(L.some(x=>x[2]===r.id))return;if(r.t==='fix'?K.indexOf(r.a)<0&&P.indexOf(r.a)<0:[r.a,r.b,r.m,r.p].every(x=>K.indexOf(x)<0)&&!(/^(on|mid|onc|ons|sym)$/.test(r.t)&&(P.indexOf(r.a)>=0||(r.t==='sym'&&P.indexOf(r.b)>=0))))return;L.push([e3cRelTxt(s,r),c=>{c.rels=c.rels.filter(x=>x.id!==r.id);},r.id]);});});
  const fx=L.filter(x=>x[0]==='Fixe');if(fx.length>1){L.splice(0,L.length,...L.filter(x=>x[0]!=='Fixe'),['Fixe',c=>fx.forEach(x=>x[1](c)),'fix']);}
  if(L.length){p.appendChild(mk('div','pnl-h','Contraintes'));L.forEach(([t,fn])=>{const r=mk('div','pnl-row');r.appendChild(mk('label',null,t));const b=mk('button',null,'✕');b.title='Libérer : '+t.toLowerCase();b.onclick=()=>{e3Edit('contrainte 3D libérée',c=>{e3RelsOwn(c);fn(c);return true;});e3Refresh();renderProps();};r.appendChild(b);p.appendChild(r);});}
  btns([['🗑 Effacer',()=>e3DelSel(),'danger']]);
}
/* ── place des nouvelles cotes (appelée par e3DimGeo, 55-cotes) ── */
function e3cDimGeo(s,d,off,ext){
  const P=s.pts,L=[],un=e3Unit;
  if(d.t==='rad'||d.t==='dia'){
    const e=e3cEnt(s,d.a),C=P[e.c],r=e3cRay(e,P),n=un(e3cNor(e,P)),w=off?e3Sub(off,e3Mul(n,e3Dot(off,n))):null,u=w&&e3Len(w)>1e-6?un(w):un(e3Sub(e.t==='arc'?P[e.m]:e3cAdd(P[e.a],e3Sub(P[e.b],C)),C)),t=w&&e3Len(w)>1e-6?e3Len(w):r*1.15;
    L.push([d.t==='dia'?e3Mad(C,u,-r):C,e3Mad(C,u,Math.max(t,r))]);return {L,at:e3Mad(C,u,t)};
  }
  if(d.t==='off'){const a=e3cGet(s,d.a),c=e3cCurve(s,a),o=e3cCurve(s,e3cGet(s,d.b)),A=c.at(.5),B=o.at(e3cClosest(o,A));L.push([A,B]);return {L,at:e3cMid(A,B)};}
  if(d.t==='pl'){const l=e3LineById(s,d.b),u=un(e3Sub(P[l.b],P[l.a])),A=P[d.a],t=e3Dot(e3Sub(A,P[l.a]),u),B=e3Mad(P[l.a],u,t),T=e3LineLen(s,l);if(t<0)L.push([P[l.a],B]);else if(t>T)L.push([P[l.b],B]);L.push([A,B]);return {L,at:e3cMid(A,B)};}
  const k='xyz'.indexOf(d.t[1]),A=P[d.a],B=P[d.b],u=E3_AX[d.t[1]],w=off?e3Sub(off,e3Mul(u,off[k])):e3Mul(e3Perp(u)[0],ext*.07),M=e3cAdd(e3cMid(A,B),w),a=M.slice(),b=M.slice();a[k]=A[k];b[k]=B[k];
  L.push([A,a],[B,b],[a,b]);return {L,at:e3cMid(a,b)};
}
function e3cOffAt(e,s,d){ // valeur glissée : écart à garder, dans le plan du cercle ou face à l'écran
  if(/^(rad|dia)$/.test(d.t)){const q=e3cEnt(s,d.a),C=s.pts[q.c],n=e3Unit(e3cNor(q,s.pts)),R=e3Ray(e,C),k=e3Dot(R.d,n);if(Math.abs(k)<.05)return null;const w=e3Sub(e3Mad(R.o,R.d,e3Dot(e3Sub(C,R.o),n)/k),C);return e3Len(w)>R.mmpx*8?e3Rp(w):null;}
  if(!/^d[xyz]$/.test(d.t))return null;
  const M=e3cMid(s.pts[d.a],s.pts[d.b]),R=e3Ray(e,M),c=new THREE.Vector3();camera.getWorldDirection(c);const n=[c.x,c.y,c.z],k=e3Dot(R.d,n);if(Math.abs(k)<1e-6)return null;
  const w=e3Sub(e3Mad(R.o,R.d,e3Dot(e3Sub(M,R.o),n)/k),M);w['xyz'.indexOf(d.t[1])]=0;return e3Len(w)>R.mmpx*8?e3Rp(w):null;
}
