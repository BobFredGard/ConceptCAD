/* ---------- esquisse 3D du mode CAO : ce qui l'entoure — s'y accrocher, le choisir (V1.27.0) ----------
   Fred, 20/12 : « elle ne reconnait pas les points ou extrémités d'entités d'autres esquisses. Reconnait-elle au moins
   les arêtes du 3D ? Il faut que je puisse les sélectionner et m'accrocher à elles ! »
   Dehors = les autres esquisses visibles (à plat et 3D), les arêtes de la pièce, celles des autres pièces de l'assemblage.
   · tracé : bout, centre, milieu, puis n'importe où sur le trait (e3Target, 54, par o.dehors) ;
   · Sélection, Cote, contrainte, Projeter : un clic reprend l'élément dans l'esquisse, fixe ; hors « Projeter » il est
     repris en construction, comme à plat (skPlSelect, 50-esquisse-7). Une arête de la pièce et un trait d'esquisse sont
     suivis à la réouverture (e3cProjMaj) ; une arête d'une autre pièce reste où elle est.
   Trait : {L (polyligne), nom, kind, D() (description, e3cFixe), occ (caché par les solides), src}. Point : {p, q, nom, occ, src}. */
let e3cDehMem=null;const e3cDehListe=new WeakMap();
const e3cDehVide=()=>{e3cDehMem=null;};
function e3cCourbeDe(D){ // description → {sk,e,c} dans une esquisse à part, null si elle ne donne rien
  const sk={cao:true,pts:{},lines:[],ents:[],rels:[],seq:1},e=e3cFixe(sk,D),c=e&&e.t!=='pt'?e3cCurve(sk,e):null;return c?{sk,e,c}:null;
}
function e3cPassage(at,closed){ // courbe at(0…1) → points de passage d'une spline qui la suit à 0,002 mm
  let pts=[];for(const N of [4,6,9,13,19,27,40,60]){
    pts=[];for(let i=0;i<(closed?N:N+1);i++)pts.push(at(i/N));
    const q=e3cCourbeDe({k:'pts',pts,closed});if(!q)continue;
    let m=0;for(let i=0;i<2*N&&m<=.002;i++){const P=at((i+.5)/(2*N));m=Math.max(m,e3Len(e3Sub(q.c.at(e3cClosest(q.c,P)),P)));}if(m<=.002)break;}
  return {k:'pts',pts,closed:!!closed};
}
function e3cDescPts(L){ // polyligne relevée sur une arête → droite, arc, cercle, sinon courbe par ses points
  const n=L.length-1,A=L[0],B=L[n],d=e3Sub(B,A),l=e3Len(d);
  if(n<2)return {k:'line',a:A,b:B};
  if(l>1e-6){const u=e3Mul(d,1/l);if(L.every(P=>{const w=e3Sub(P,A);return e3Len(e3Sub(w,e3Mul(u,e3Dot(w,u))))<1e-4;}))return {k:'line',a:A,b:B};}
  const f=l<=1e-6,k=n>3?e3cPar3(A,L[Math.round(n/3)],L[Math.round(2*n/3)]):null;
  if(k&&k.r<1e5){const w=e3Unit(k.n);if(L.every(P=>{const q=e3Sub(P,k.c);return Math.abs(e3Len(q)-k.r)<1e-3&&Math.abs(e3Dot(q,w))<1e-3;}))return f?{k:'circle',c:k.c,n:k.n,a:A}:{k:'arc',a:A,m:L[Math.round(n/2)],b:B};}
  const m=Math.min(f?n-1:n,40),P=[];for(let i=0;i<=m;i++)P.push(L[Math.round(i*(f?n-1:n)/m)]);return {k:'pts',pts:P,closed:f};
}
function e3cDehAretes(A,nom,desc,src){ // arêtes {pts,nom…} → {T,P} ; gardé avec la liste
  const M=e3cDehListe.get(A);if(M)return M;
  const T=[],P=[],vu=new Map(),pt=(p,q,n)=>{const k=p.map(v=>v.toFixed(3)).join();if(vu.has(k))return;vu.set(k,1);P.push({p:e3Rp(p),q,nom:n,occ:true});};
  A.forEach(a=>{
    if(!a||!a.pts||a.pts.length<2)return;const D=e3cDescPts(a.pts),rond=D.k==='circle'||D.k==='arc',q=rond?e3cCourbeDe(D):null;
    T.push({L:q?e3cPoly(q.sk,q.e):a.pts,nom:'arête de '+nom,kind:rond?'rond':D.k==='line'?'line':'spline',D:()=>desc&&desc(a)||D,occ:true,src:src?src(a):null});
    if(D.k!=='circle'&&!D.closed){pt(a.pts[0],'pt','sommet de '+nom);pt(a.pts[a.pts.length-1],'pt','sommet de '+nom);}
    if(q)pt(q.sk.pts[q.e.c],'centre','centre d’une arête ronde');
    if(D.k==='line')pt(e3cMid(D.a,D.b),'mid','milieu d’une arête');else if(D.k==='arc'&&q)pt(q.sk.pts[q.e.m],'mid','milieu d’une arête');
  });
  const R={T,P};e3cDehListe.set(A,R);return R;
}
function e3cDeh2D(sk){ // esquisse à plat → {T,P}
  const B=sketchBasis(sk),V=v=>[v.x,v.y,v.z],o=V(B.o),u=V(B.u),v=V(B.v),n=V(B.n),W=(x,y)=>e3Mad(e3Mad(o,u,x),v,y),Q=sk.points||{},nom='« '+(sk.name||'Esquisse')+' »',T=[],P=[];
  const pt=id=>{const q=Q[id];return q&&isFinite(q.x)&&isFinite(q.y)?W(q.x,q.y):null;};
  (sk.entities||[]).forEach(e=>{
    if(!e)return;const S={sk:sk.id,e:e.id},put=(kind,L,D)=>T.push({L,nom:'trait de '+nom,kind,D:()=>D,src:S}),mid=p=>P.push({p:e3Rp(p),q:'mid',nom:'milieu, '+nom});
    if(e.t==='line'){const a=pt(e.p1),b=pt(e.p2);if(!a||!b||e.handle||e3Len(e3Sub(a,b))<1e-3)return;put('line',[a,b],{k:'line',a,b});mid(e3cMid(a,b));}
    else if(e.t==='circle'||e.t==='arc'){
      const c=pt(e.pc),q=Q[e.pc];if(!c||!(e.r>0))return;const an=e.t==='arc'?arcAngles(sk,e):{a1:0,a2:2*Math.PI};if(!an)return;
      const at=a=>W(q.x+Math.cos(a)*e.r,q.y+Math.sin(a)*e.r),t=an.a2-an.a1,D=t>2*Math.PI-1e-6?{k:'circle',c,n,a:at(an.a1)}:{k:'arc',a:at(an.a1),m:at(an.a1+t/2),b:at(an.a2)},k=e3cCourbeDe(D);
      if(!k)return;put('rond',e3cPoly(k.sk,k.e),D);if(D.k==='arc')mid(D.m);}
    else if(e.t==='spline'){const f=skSplineFit(sk,e);if(!f)return;const L=bsSample(f,f.a,f.b,16).map(q=>W(q[0],q[1]));let D=null;
      T.push({L,nom:'trait de '+nom,kind:'spline',src:S,D:()=>D||(D=e3cPassage(t=>{const q=bsEval(f,f.a+(f.b-f.a)*t,0)[0];return W(q[0],q[1]);},!!e.closed))});}
  });
  skpPoints(sk).forEach(id=>{const p=pt(id);if(p)P.push({p:e3Rp(p),q:'pt',nom:'point de '+nom,src:{sk:sk.id,p:id}});});
  return {T,P};
}
function e3cDeh3D(s){ // autre esquisse 3D → {T,P}
  const nom='« '+s.name+' »',T=[],P=[],h=e3cCaches(s);
  s.lines.concat(e3cEnts(s)).forEach(e=>{
    if(e.hd||e.t==='pt'||e.t==='text')return;const c=e3cCurve(s,e);if(!c)return;const p=s.pts;let D=null;
    T.push({L:e3cPoly(s,e),nom:'trait de '+nom,kind:e.t==null?'line':e3cRond(e)?'rond':'spline',src:{s3:s.id,e:e.id},
      D:()=>D||(D=e.t==null?{k:'line',a:p[e.a],b:p[e.b]}:e.t==='circle'?{k:'circle',c:p[e.c],n:e3cNor(e,p),a:p[e.a]}:e.t==='arc'?{k:'arc',a:p[e.a],m:p[e.m],b:p[e.b]}:e3cPassage(c.at,c.closed))});
    if(!c.closed&&e.t!=='spline')P.push({p:e3Rp(c.at(.5)),q:'mid',nom:'milieu, '+nom});});
  Object.keys(s.pts).forEach(k=>{if(!h.has(k))P.push({p:s.pts[k].slice(),q:'pt',nom:'point de '+nom,src:{s3:s.id,p:k}});});
  return {T,P};
}
/* ── pièce ── */
let e3cPieceMem={cle:[],A:[],vue:''};
function e3cAretes(){ // arêtes de ce qui est affiché : solide de travail, STEP laissés tels quels ; chacune avec son solide (a.sh)
  let S=[];
  if(!(occLive&&occLive.autre)){try{S=asmSkLiveShapes();}catch(e){}if(!S.length){try{const r=occRefShape();if(r)S=[r];}catch(e){}}}
  let vue='';try{vue=bodyVisSig();}catch(e){}
  const M=e3cPieceMem;if(S.length===M.cle.length&&S.every((s,i)=>s===M.cle[i])&&vue===M.vue)return M;
  const cle=m=>m.map(v=>v.toFixed(2)).join(),lire=sh=>{try{return nomsSurAretes(sh,occListEdges(sh))||[];}catch(e){return [];}};
  const cache=new Set(),montre=new Set();
  try{const K=bodies.filter(b=>b&&b.kind==='body'&&!b.ghost&&b.shape);if(K.some(b=>!bodyShown(b)))K.forEach(b=>occListEdges(b.shape).forEach(a=>(bodyShown(b)?montre:cache).add(cle(a.mid))));}catch(e){}
  const A=[];S.forEach(sh=>lire(sh).forEach(a=>{const k=cle(a.mid);if(cache.has(k)&&!montre.has(k))return;a.sh=sh;A.push(a);}));
  return e3cPieceMem={cle:S,A,vue};
}
function e3cDehors(){ // tout ce qui entoure l'esquisse ouverte ; refait quand la pièce, une esquisse ou la vue des corps change
  const E=e3cAretes().A,cur=e3Mode&&e3Mode.id,vis=(doc.sketches||[]).map(s=>s.visible===false?'-':s.id).join()+'|'+e3List().map(s=>s.visible===false?'-':s.id).join();
  if(e3cDehMem&&e3cDehMem.E===E&&e3cDehMem.vis===vis&&e3cDehMem.doc===doc)return e3cDehMem;
  const T=[],P=[],add=f=>{try{const r=f();for(const t of r.T)T.push(t);for(const p of r.P)P.push(p);}catch(e){}};
  (doc.sketches||[]).forEach(s=>{if(s&&s.visible!==false&&!repCloneSkName(s))add(()=>e3cDeh2D(s));});
  e3List().forEach(s=>{if(s.id!==cur&&s.visible!==false)add(()=>e3cDeh3D(s));});
  add(()=>e3cDehAretes(E,'la pièce',a=>e3cAreteDesc(a.sh,a.src),a=>a.nom?{n:a.nom}:null));
  try{asmSkExtLists().forEach(l=>add(()=>e3cDehAretes(l.edges,'« '+(l.inst||l.name)+' »')));}catch(e){}
  const plus=[];for(const p of P){if(p.q==='pt')plus.push(p.p);if(plus.length>=4000)break;}
  return e3cDehMem={E,vis,doc,T,P,plus};
}
/* ── viser ── */
function e3cDevant(R){ // P est-il vu, ou derrière un solide ? un seul lancer par visée, seulement s'il sert
  let t0=null;return P=>{
    if(t0===null){t0=Infinity;try{
      const X=new THREE.Raycaster(new THREE.Vector3(...R.o),new THREE.Vector3(...R.d)),M=bodies.filter(b=>bodyShown(b)&&!(b.mesh.material&&b.mesh.material.transparent&&b.mesh.material.opacity<.9)).map(b=>b.mesh),h=X.intersectObjects(M,false)[0];if(h)t0=h.distance;}catch(e){}}
    return e3Dot(e3Sub(P,R.o),R.d)<=t0+30*R.mmpx;};
}
function e3cDehVise(R){ // → f(quoi, tolérance en pixels, same) : le plus proche de la souris, vu ; quoi : 'pt' (bouts, centres), 'mid', 'line'
  const X=e3cDehors(),vu=e3cDevant(R);
  return (quoi,tol,same)=>{
    const C=[];
    if(quoi!=='line')X.P.forEach(q=>{if((q.q==='mid')!==(quoi==='mid')||(same&&same(q.p)))return;const s=R.proj(q.p);if(!s)return;const d=Math.hypot(s[0]-R.m[0],s[1]-R.m[1]);if(d<tol)C.push({d,q,P:q.p});});
    else X.T.forEach(t=>{
      if(!t.s){const c=[0,1,2].map(i=>{let a=1/0,b=-1/0;t.L.forEach(p=>{a=Math.min(a,p[i]);b=Math.max(b,p[i]);});return [a,b];});t.s={c:c.map(q=>(q[0]+q[1])/2),r:Math.hypot(...c.map(q=>q[1]-q[0]))/2};}
      const w=e3Sub(t.s.c,R.o),k=e3Dot(w,R.d),h=e3Len(e3Sub(w,e3Mul(R.d,k)));if(h>t.s.r+3*tol*triadWpp(e3V(t.s.c)))return; // loin de la souris : pas la peine de le parcourir
      const n=e3cPres(R,t.L);if(n&&n.d<tol)C.push({d:n.d,t,P:e3Mad(t.L[n.i-1],e3Sub(t.L[n.i],t.L[n.i-1]),n.t)});});
    C.forEach(c=>{c.z=e3Dot(e3Sub(c.P,R.o),R.d);});
    C.sort((a,b)=>(Math.abs(a.d-b.d)>1.5?a.d-b.d:a.z-b.z)); // à égalité : le plus près de l'œil
    for(const c of C){
      if((c.q||c.t).occ&&!vu(c.P))continue;
      if(c.q)return {p:c.q.p.slice(),kind:quoi==='mid'?'mid':'pt',nom:c.q.nom,pt:c.q};
      if(!c.t.c)c.t.c=e3cCourbeDe(c.t.D())||{};const k=c.t.c.c,p=k?e3Rp(k.at(e3cClosest(k,c.P))):e3Rp(c.P);if(same&&same(p))continue;
      return {p,kind:'line',nom:c.t.nom,tr:c.t};}
    return null;};
}
function e3cDehOpt(R){ // options d'accroche données à e3Target ; rien pour l'outil de l'assemblage
  return e3cOn()?{dehors:e3cDehVise(R),plus:e3cDehors().plus}:{};
}
function e3cDehHit(e,o){ // élément du dehors sous la souris, pour le choisir : point d'abord, puis trait ; o.pt===false : traits seuls
  const R=e3Ray(e,null),k=R.tol,f=e3cDehVise(R);return (!(o&&o.pt===false)&&(f('pt',10*k)||f('mid',8*k)))||f('line',8*k);
}
function e3cReprendre(h,aux){ // élément visé → repris dans l'esquisse, fixe → son identifiant (celui du point, pour un point), ou null
  const s=e3Cur();if(!s||!h)return null;let id=null;
  if(h.pt){id=e3PtAt(s,h.p);if(id)return id;
    e3Edit('point repris',c=>{const e=e3cFixe(c,{k:'pt',p:h.p},true,h.pt.src||undefined);id=e&&e.a;return e;});return id;}
  const D=h.tr.D();if(!D)return null;
  e3Edit('arête projetée',c=>{const e=e3cFixe(c,D,aux,h.tr.src||{});id=e&&e.id;return e;});return id;
}
function e3cSrcDesc(x){ // source d'un trait repris → sa description du moment ; null si elle n'existe plus
  if(x.n){const k=JSON.stringify(x.n),a=e3cAretes().A.filter(q=>JSON.stringify(q.nom)===k);return a.length===1?e3cAreteDesc(a[0].sh,a[0].src):null;}
  const S=x.sk?(doc.sketches||[]).find(s=>s.id===x.sk):x.s3?e3Get(x.s3):null;if(!S)return null;
  const R=x.sk?e3cDeh2D(S):e3cDeh3D(S);
  if(x.p){const q=R.P.find(p=>p.src&&p.src.p===x.p);return q?{k:'pt',p:q.p}:null;}
  const t=R.T.find(q=>q.src.e===x.e);return t?t.D():null;
}
const e3cSuivi=e=>!!(e.src&&(e.src.n||e.src.sk||e.src.s3));
/* ── glisser : dans quel plan ── */
function e3cPlanGlisse(e,s,id){
  /* Le plan choisi par l'utilisateur ; sinon celui où la forme est dessinée ; jamais un plan vu par la tranche, où le trait
     filerait en profondeur sans bouger à l'écran. */
  const m=e3Mode,R=e3Ray(e,null),V=camera.getWorldDirection(new THREE.Vector3()).toArray(),K=Object.keys(E3_PL);
  const f=k=>{const N=e3Pl(k).n;return Math.min(Math.abs(e3Dot(R.d,N)),Math.abs(e3Dot(V,N)));}; // l'axe de la vue aussi : au bord de l'écran, la perspective incline le rayon
  if(m.plMis&&f(m.pl)>.2)return m.pl;
  const L=s.lines.concat(e3cEnts(s)),pts=new Set(e3cGet(s,id)?e3cEntPtsL(e3cGet(s,id)):[id]);let n=0;
  while(n!==pts.size){n=pts.size;L.forEach(q=>{const P=e3cEntPtsL(q);if(P.some(p=>pts.has(p)))P.forEach(p=>pts.add(p));});}
  const P=[...pts].map(p=>s.pts[p]).filter(Boolean),plat=K.filter(k=>{const N=e3Pl(k).n;return P.every(p=>Math.abs(e3Dot(e3Sub(p,P[0]),N))<1e-3);});
  if(plat.length===1&&f(plat[0])>.2)return plat[0];
  return f(m.pl)>.2?m.pl:K.sort((a,b)=>f(b)-f(a))[0];
}
