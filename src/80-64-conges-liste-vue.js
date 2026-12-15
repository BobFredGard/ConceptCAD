/* ---------- congé / chanfrein à plusieurs arêtes : la liste et la vue se répondent (V1.8.1) ----------
   Fred, 15/12 : « quand on édite un congé multiple, on ne sait pas qui est qui ? J'aimerais que le congé
   sélectionné éclaire la valeur du tableau et ainsi de suite » ; « au survol de la liste, illuminer en
   rouge le congé » ; « cliquer dans la liste d'édition efface l'arête » (ne plus le faire).
   • Survol d'une ligne → le congé (fonction ouverte) ou l'arête (édition) s'allume en ROUGE dans la vue.
   • Clic sur une ligne (ou dans sa valeur) → la ligne reste allumée, le rouge reste dans la vue ; reclic = éteint.
     Seul ✕ retire une arête.
   • Dans la vue : survoler le congé (ou l'arête retenue en édition) allume sa ligne ; cliquer le congé
     allume sa ligne, la fait défiler et met le curseur dans sa valeur (fonction ouverte, hors édition).
   Repère d'une ligne = la position de son arête (s.pos, milieu) : les entrées sont refaites par xSelSync
   et par l'annulation, la position reste. Fonction ouverte : la face du congé = la face de la pièce la plus
   proche de ce milieu (≈ 0,41 R pour un congé à 90°, 0,71 D pour un chanfrein ; les faces voisines sont à R). */
const X_LIT_ROUGE=0xff2d2d;
let xLitSel=null,xLitHov=null,xLitCtx='',xLitGrp=null,xLitSig='';
const xLitBoxes=new WeakMap(); // géométrie → boîtes de ses faces (occGroups)
function xLitEst(s,P){return !!(s&&P&&s.pos&&Math.hypot(s.pos[0]-P[0],s.pos[1]-P[1],s.pos[2]-P[2])<0.75);}
function xLitFeat(){
  // congé / chanfrein exact ouvert dans le panneau (hors édition des arêtes)
  if((typeof filModeX!=='undefined'&&filModeX)||!sel||sel.kind!=='feature')return null;
  const f=(doc.features||[]).find(x=>x.id===sel.id);
  return f&&f.type==='xfillet'&&!f.mode3f&&f.visible!==false?f:null;
}
function xLitEntrees(){
  if(typeof filModeX!=='undefined'&&filModeX)return filModeX.sel||[];
  const f=xLitFeat();return f?(f.edges||[]):[];
}
function xLitCss(){
  if(xLitCss._ok)return;xLitCss._ok=1;
  try{const st=document.createElement('style');
    st.textContent='.mf-pick.mf-pick-lit{background:rgba(255,45,45,.16)!important;box-shadow:inset 3px 0 0 #ff2d2d!important;border-radius:4px!important}'+
      '.mf-pick.mf-pick-lit>.mf-pick-t{color:#ff6b6b!important;font-weight:600!important}'+
      '.mf-pick.mf-pick-lit>input{border-color:#ff2d2d!important}'+
      '.mf-pick[data-xli]{cursor:pointer}';
    document.head.appendChild(st);}catch(e){}
}
function xLitRow(r,s){
  // ligne d'une arête (fonction ouverte ou édition) : survol, clic, valeur
  xLitCss();
  r._xs=s;r.dataset.xli='1';
  r.addEventListener('mouseenter',()=>xLitSurvol(s.pos));
  r.addEventListener('mouseleave',()=>{if(xLitEst(s,xLitHov))xLitSurvol(null);});
  r.addEventListener('click',()=>xLitChoisir(s.pos,false));
  r.querySelectorAll('input').forEach(i=>i.addEventListener('focus',()=>{if(!xLitEst(s,xLitSel))xLitChoisir(s.pos,false,true);}));
  if(xLitEst(s,xLitSel)||xLitEst(s,xLitHov))r.classList.add('mf-pick-lit');
}
function xLitLignes(){
  try{document.querySelectorAll('#props .mf-pick[data-xli]').forEach(r=>{
    r.classList.toggle('mf-pick-lit',xLitEst(r._xs,xLitSel)||xLitEst(r._xs,xLitHov));});}catch(e){}
}
function xLitLigneDe(P){
  let o=null;try{document.querySelectorAll('#props .mf-pick[data-xli]').forEach(r=>{if(!o&&xLitEst(r._xs,P))o=r;});}catch(e){}
  return o;
}
function xLitVue(){
  if(typeof filModeX!=='undefined'&&filModeX){try{paintExact();}catch(e){}}
  else xLitFaces(true);
  try{viewWake();}catch(e){}
}
function xLitSurvol(P){
  if((P&&xLitEst({pos:P},xLitHov))||(!P&&!xLitHov))return;
  xLitHov=P?P.slice():null;xLitLignes();xLitVue();
}
function xLitChoisir(P,depuisVue,garder){
  // reclic sur la ligne allumée = éteinte ; depuis la vue ou le champ : toujours allumée
  xLitSel=(!depuisVue&&!garder&&xLitEst({pos:P},xLitSel))?null:(P?P.slice():null);
  xLitLignes();xLitVue();
  if(depuisVue&&xLitSel){
    const r=xLitLigneDe(xLitSel);
    if(r){try{r.scrollIntoView({block:'nearest'});}catch(e){}
      const i=r.querySelector('input');if(i){try{i.focus();i.select();}catch(e){}}}
  }
}
/* ── édition des arêtes (filModeX) : arête retenue survolée / choisie en rouge, plus épaisse ── */
function xLitEdition(rg){
  if(!filModeX)return;
  const P=[];[xLitSel,xLitHov].forEach(q=>{if(q&&!P.some(u=>xLitEst({pos:u},q)))P.push(q);});
  const pts=[];
  P.forEach(q=>{
    const e=(filModeX.edges||[]).find(e=>e&&e.mid&&xLitEst({pos:e.mid},q));
    if(e&&e.pts&&e.pts.length>1){
      edgeHoverDraw(e.pts,rg,X_LIT_ROUGE,{w:5.5});edgeHoverDraw(e.pts,rg,X_LIT_ROUGE,{w:3,xray:true,op:0.75});
    }else pts.push(q[0],q[1],q[2]); // arête perdue : un point rouge à sa place
  });
  if(pts.length)rg.add(xLitPoints(pts));
}
function xLitDepuisArete(i){
  // survol 3D d'une arête en édition : sa ligne s'allume si elle est retenue
  const e=i!=null&&filModeX&&filModeX.edges[i];
  const s=e?(filModeX.sel||[]).find(s=>xLitEst(s,e.mid)):null;
  const P=s?s.pos:null;
  if((P&&xLitEst({pos:P},xLitHov))||(!P&&!xLitHov))return;
  xLitHov=P?P.slice():null;xLitLignes();
}
function xLitSurArete(i){
  const e=filModeX&&filModeX.edges[i];if(!e)return;
  const s=(filModeX.sel||[]).find(s=>xLitEst(s,e.mid));
  if(s)xLitSel=s.pos.slice();
}
function xLitMontrerLigne(){const r=xLitSel&&xLitLigneDe(xLitSel);if(r)try{r.scrollIntoView({block:'nearest'});}catch(e){}}
function xLitPoints(arr){
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({color:X_LIT_ROUGE,size:12,sizeAttenuation:false,depthTest:false,transparent:true}));
  p.renderOrder=1001;p.raycast=()=>{};return p;
}
/* ── fonction ouverte : la face du congé dans la pièce ── */
function xLitMeshes(){
  return (bodies||[]).filter(b=>b&&b.mesh&&!b.ghost&&b.visible!==false&&b.mesh.visible!==false&&b.mesh.geometry&&
    b.mesh.geometry.userData&&(b.mesh.geometry.userData.occGroups||[]).length).map(b=>b.mesh);
}
function xLitGroupBoxes(mesh){
  const g=mesh.geometry;let B=xLitBoxes.get(g);if(B)return B;
  const pos=g.attributes.position,idx=g.index,v=new THREE.Vector3();
  B=(g.userData.occGroups||[]).map(q=>{
    const mn=[1e30,1e30,1e30],mx=[-1e30,-1e30,-1e30];
    for(let t=q.start;t<q.start+q.count;t++)for(let k=0;k<3;k++){
      const vi=idx?idx.getX(3*t+k):3*t+k;if(vi<0||vi>=pos.count)continue;
      v.fromBufferAttribute(pos,vi);
      if(v.x<mn[0])mn[0]=v.x;if(v.y<mn[1])mn[1]=v.y;if(v.z<mn[2])mn[2]=v.z;
      if(v.x>mx[0])mx[0]=v.x;if(v.y>mx[1])mx[1]=v.y;if(v.z>mx[2])mx[2]=v.z;
    }
    return {q,mn,mx};
  });
  xLitBoxes.set(g,B);return B;
}
function xLitFaceDe(P,tol){
  // face (groupe occGroups) la plus proche du point P (monde), à tol près : {mesh,q,d} ou null
  let best=null;
  const T=new THREE.Triangle(),Q=new THREE.Vector3(),W=new THREE.Vector3(),inv=new THREE.Matrix4();
  xLitMeshes().forEach(m=>{
    try{m.updateMatrixWorld(true);}catch(e){}
    inv.copy(m.matrixWorld).invert();W.set(P[0],P[1],P[2]).applyMatrix4(inv);
    const pos=m.geometry.attributes.position,idx=m.geometry.index;
    xLitGroupBoxes(m).forEach(b=>{
      const dx=Math.max(b.mn[0]-W.x,0,W.x-b.mx[0]),dy=Math.max(b.mn[1]-W.y,0,W.y-b.mx[1]),dz=Math.max(b.mn[2]-W.z,0,W.z-b.mx[2]);
      const bd=Math.hypot(dx,dy,dz);
      if(bd>tol||(best&&bd>=best.d))return;
      const q=b.q;
      for(let t=q.start;t<q.start+q.count;t++){
        const a=idx?idx.getX(3*t):3*t,c=idx?idx.getX(3*t+1):3*t+1,e=idx?idx.getX(3*t+2):3*t+2;
        T.a.fromBufferAttribute(pos,a);T.b.fromBufferAttribute(pos,c);T.c.fromBufferAttribute(pos,e);
        T.closestPointToPoint(W,Q);const d=Q.distanceTo(W);
        if(d<=tol&&(!best||d<best.d))best={mesh:m,q,d};
      }
    });
  });
  return best;
}
function xLitTol(s){const r=Math.max(+(s&&s.r)||0,+(s&&s.rv&&s.rv.a)||0,+(s&&s.rv&&s.rv.b)||0)||1;return 1.5*r+0.2;}
function xLitClear(){
  if(xLitGrp){xLitGrp.removeFromParent();xLitGrp.traverse(o=>{try{o.geometry&&o.geometry.dispose();o.material&&o.material.dispose();}catch(e){}});xLitGrp=null;}
  xLitSig='';
}
function xLitFaces(force){
  const f=xLitFeat();
  if(!f||(!xLitSel&&!xLitHov)){if(xLitGrp){xLitClear();try{viewWake();}catch(e){}}return;}
  const ms=xLitMeshes();
  const sig=JSON.stringify([xLitSel,xLitHov,f.id])+ms.map(m=>m.geometry.uuid+m.matrixWorld.elements.join(',')).join('|');
  if(!force&&sig===xLitSig)return;
  xLitClear();xLitSig=sig;
  xLitGrp=new THREE.Group();xLitGrp.name='xLitFaces';
  const pts=[];
  [[xLitSel,0.62],[xLitHov,0.5]].forEach(([P,op],k)=>{
    if(!P||(k===1&&xLitEst({pos:P},xLitSel)))return;
    const s=(f.edges||[]).find(s=>xLitEst(s,P));
    const F=xLitFaceDe(P,xLitTol(s));
    if(F){const tris=[];for(let t=F.q.start;t<F.q.start+F.q.count;t++)tris.push(t);highlightTris(F.mesh,tris,X_LIT_ROUGE,op,xLitGrp);}
    else pts.push(P[0],P[1],P[2]);
  });
  if(pts.length)xLitGrp.add(xLitPoints(pts));
  scene.add(xLitGrp);
}
function xLitEntreeDeFace(mesh,fi){
  // ligne dont le congé est la face sous le curseur (fonction ouverte), ou null
  const f=xLitFeat();if(!f||!mesh||fi==null)return null;
  const q=(mesh.geometry.userData.occGroups||[]).find(g=>fi>=g.start&&fi<g.start+g.count);if(!q)return null;
  const memo=xLitEntreeDeFace._m;
  const key=f.id+'|'+mesh.geometry.uuid+'|'+JSON.stringify((f.edges||[]).map(s=>[s.pos,s.r]));
  let M=memo&&memo.key===key?memo.M:null;
  if(!M){M=new Map();(f.edges||[]).forEach(s=>{if(!s||!s.pos)return;const F=xLitFaceDe(s.pos,xLitTol(s));if(F&&F.mesh===mesh&&!M.has(F.q))M.set(F.q,s);});
    xLitEntreeDeFace._m={key,M};}
  return M.get(q)||null;
}
function xLitClick(e){
  // fonction ouverte : clic sur un de ses congés = sa ligne allumée, curseur dans sa valeur (la fonction reste ouverte)
  if(!xLitFeat())return false;
  const h=pick(e);if(!h)return false;
  const s=xLitEntreeDeFace(h.object,h.faceIndex);if(!s)return false;
  xLitChoisir(s.pos,true);
  try{faceEl.textContent=(s.name||'Arête')+' : '+(xLitFeat().chamfer?'distance':'rayon')+' '+s.r+' mm — tapez la nouvelle valeur.';}catch(err){}
  return true;
}
function xLitHover3D(e){
  if(!xLitFeat()||e.buttons)return;
  const now=performance.now();if(now-(xLitHover3D._t||0)<65)return;xLitHover3D._t=now;
  let s=null;try{const h=pick(e);if(h)s=xLitEntreeDeFace(h.object,h.faceIndex);}catch(err){}
  const P=s?s.pos:null;
  if((P&&xLitEst({pos:P},xLitHov))||(!P&&!xLitHov))return;
  xLitHov=P?P.slice():null;xLitLignes(); // la face survolée est déjà allumée en bleu par le survol ordinaire
}
function xLitTick(){
  // chaque image : nouvelle fonction ouverte → rien d'allumé ; pièce refaite → face recalculée
  const f=xLitFeat();
  const ctx=(typeof filModeX!=='undefined'&&filModeX)?('e:'+(filModeX.editing||'neuf')):(f?'e:'+f.id:'');
  if(ctx!==xLitCtx){xLitCtx=ctx;xLitSel=null;xLitHov=null;xLitClear();}
  if(f&&(xLitSel||xLitHov))xLitFaces(false);
  else if(xLitGrp&&!f)xLitClear();
}
