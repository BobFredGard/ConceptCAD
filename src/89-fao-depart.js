/* =====================================================================
   FAO — POINT DE DÉPART CHOISI (V1.3.35)
   Fred, 03/12 : « positionner la fraise à l'endroit d'où l'on veut qu'elle
   commence son usinage, pour toutes les fonctions avec des fraises ou perçage » ;
   « si on voit la fraise ou le foret et que l'on peut les faire glisser vers la
   position de notre choix et qu'elle y reste, ça me va » ; « on ne verra que la
   fraise, pas le corps ».
   op.depart = {x,y} dans le repère de l'opération (celui du posage, ou son repère
   propre 3+2). Il fait partie de la clé du parcours (faoOpSig) : le déplacer
   recalcule l'opération. Chaque générateur part du point le plus proche.
   ===================================================================== */
function faoOpDepart(op){
  const d=op&&op.depart;
  if(!d||!isFinite(+d.x)||!isFinite(+d.y))return null;
  return {x:+d.x,y:+d.y};
}
// Zone de l'opération (pour juger « le plus proche » sur ce qui sera vraiment usiné quand le
// générateur ne connaît pas la limite, recoupée après) : fonction (x,y) → bool, ou null
function faoDepartIn(op,D){
  const L=op&&op.limit;
  if(!L)return null;
  try{
    if(L.mode==='rect'){const R=faoEffLimit(op,D);return R?function(x,y){return x>=R.x0&&x<=R.x1&&y>=R.y0&&y<=R.y1;}:null;}
    if((L.mode==='chain'||L.mode==='sketch')&&(L.loop||[]).length>=3)return function(x,y){return faoLimInside(x,y,L,0);};
  }catch(e){}
  return null;
}
// Symétrie d'un parcours (copie) autour de (cx,cy) : sx/sy = -1 retourne l'axe. Les arcs suivent
// (centre relatif retourné ; un seul axe retourné inverse le sens de rotation).
function faoMovesFlip(mv,cx,cy,sx,sy){
  if(!mv||(sx>0&&sy>0))return mv;
  const R=function(q){return (Math.round(q*1e6)/1e6)||0;};
  const out=mv.map(function(m){
    const n=Object.assign({},m);
    if(sx<0)n.x=R(2*cx-m.x);
    if(sy<0)n.y=R(2*cy-m.y);
    if(m.arc){n.arc=Object.assign({},m.arc);if(sx<0)n.arc.i=-m.arc.i;if(sy<0)n.arc.j=-m.arc.j;if(sx*sy<0)n.arc.cw=!m.arc.cw;}
    return n;
  });
  for(const k in mv)if(!/^\d+$/.test(k)&&!(k in out))out[k]=mv[k];
  return out;
}
// 1re avance (point où l'outil commence à travailler) d'un parcours
function faoMovesFirstCut(mv){
  if(!mv)return null;
  for(let i=0;i<mv.length;i++)if(mv[i]&&!mv[i].r&&isFinite(+mv[i].x)){
    const p=(i>0&&mv[i-1])?mv[i-1]:mv[i];return {x:+p.x,y:+p.y,z:+p.z};}
  return mv.length?{x:+mv[0].x,y:+mv[0].y,z:+mv[0].z}:null;
}
// V1.3.37 (Fred : « je ne dois bouger ma fraise que dans le plan juste après la descente en rapide ») :
// cote où s'arrête la 1re descente en rapide (rapides verticaux au départ), sinon celle du 1er point de travail
function faoMovesRapidPlane(mv){
  if(!mv||!mv.length)return null;
  let z=null;
  for(let i=1;i<mv.length;i++){
    const a=mv[i-1],b=mv[i];
    if(!b||!b.r)break;
    // la 1re descente seulement (la suite, « rapide dans le vide », descend parfois au ras de la coupe)
    if(Math.abs(b.x-a.x)<1e-6&&Math.abs(b.y-a.y)<1e-6&&b.z<a.z-1e-9){z=+b.z;break;}
  }
  if(z!==null)return z;
  const f=faoMovesFirstCut(mv);return f?f.z:null;
}
// Parcours d'un rectangle (surfaçage, poche, contour) : la symétrie qui amène son départ au plus
// près du point choisi. rot = false : les 4 coins (sens de coupe indifférent, surfaçage) ;
// true : demi-tour seulement (le sens de rotation, donc avalant/opposition, est gardé).
function faoMovesRectDepart(mv,dep,cx,cy,rot){
  if(!dep||!mv||!mv.length)return mv;
  const s=faoMovesFirstCut(mv);if(!s)return mv;
  const cand=rot?[[1,1],[-1,-1]]:[[1,1],[-1,1],[1,-1],[-1,-1]];
  let best=cand[0],bd=1/0;
  cand.forEach(function(c){
    const x=c[0]<0?2*cx-s.x:s.x,y=c[1]<0?2*cy-s.y:s.y,d=Math.hypot(x-dep.x,y-dep.y);
    if(d<bd-1e-9){bd=d;best=c;}
  });
  return faoMovesFlip(mv,cx,cy,best[0],best[1]);
}

/* ----- fiche de l'opération : ligne « Départ » (onglet Entrées) ----- */
function faoDepFmt(v){ return String(+(+v).toFixed(2)).replace('.',','); }
function faoDepartRows(d,setup,op){
  if(!op||/^tour_/.test(String(op.type||''))||(setup&&setup.proc==='tour'))return;
  d.appendChild(faoH('Entrée : point de départ'));
  const r=faoRow();
  r.appendChild(faoLab('Départ'));
  const dp=faoOpDepart(op);
  const s=document.createElement('span');
  s.className='fao-dep-val';
  s.textContent=dp?('X '+faoDepFmt(dp.x)+'  Y '+faoDepFmt(dp.y)):'automatique';
  s.title=dp?'Point choisi en faisant glisser la fraise dans la vue (repère de l’opération).':'Le parcours choisit lui-même son départ.';
  r.appendChild(s);
  if(dp)r.appendChild(faoMini('Automatique',function(){
    delete op.depart;
    faoDepRegenLater(setup,op);
  },'départ automatique'));
  d.appendChild(r);
  d.appendChild(faoHelp('Faites glisser la fraise (ou le foret) affichée dans la vue jusqu’à l’endroit où l’usinage doit commencer : elle y reste, et le parcours part du point le plus proche.'));
}
function faoDepRegenLater(setup,op){
  // après faoChanged (clé changée → ⚠) : régénère cette opération, comme un clic sur ⚠
  setTimeout(function(){
    try{ if(typeof faoRegenOpStream==='function')faoRegenOpStream(setup&&setup.id,op.id);
         else if(typeof faoRegenOp==='function')faoRegenOp(setup&&setup.id,op.id); }catch(e){}
  },0);
}

/* ----- la fraise dans la vue, au départ de l'opération sélectionnée ----- */
let faoDepG=null,faoDepTool=null,faoDepSig='',faoDepSt=null,faoDepDrag=null,faoDepWired=false,faoDepHover=false;
function faoDepOpSel(){
  // {setup, op} si une opération de fraisage / perçage est sélectionnée dans l'espace FAO, hors simulation
  try{
    if(typeof sel==='undefined'||!sel||sel.kind!=='faoOp')return null;
    const ws=document.body.getAttribute('data-ws');
    if(ws==='cao'||ws==='plan')return null;
    if(typeof skEdit!=='undefined'&&skEdit)return null;
    if(typeof faoVw!=='undefined'&&faoVw)return null; // simulation : sa propre fraise
    const r=faoRoot(),setup=(r.setups||[]).filter(function(s){return s.id===(sel.setup||r.activeSetupId);})[0];
    if(!setup||setup.proc==='tour')return null;
    const op=(setup.ops||[]).filter(function(o){return o.id===sel.id;})[0];
    if(!op||/^tour_/.test(String(op.type||''))||op.hidden===true)return null;
    const tool=faoToolById(setup,op.toolId);
    if(!tool)return null;
    return {setup:setup,op:op,tool:tool};
  }catch(e){ return null; }
}
function faoDepPos(S){
  // position de la pointe (repère de l'opération) : XY = départ choisi, sinon début du parcours
  // en mémoire ; Z = début du parcours (sinon haut de l'opération / dessus du brut)
  const op=S.op;
  let mv=null;try{ const h=faoOpMovesHit(op);mv=h&&h.mv; }catch(e){}
  const fc=faoMovesFirstCut(mv),zr=faoMovesRapidPlane(mv);
  const dp=faoOpDepart(op);
  let z=zr!==null?zr:fc?fc.z:(isFinite(+op.ztop)?+op.ztop:(isFinite(+op.z)?+op.z:(S.setup.stock&&isFinite(+S.setup.stock.z1)?+S.setup.stock.z1:0)));
  // jamais sous le dessus du brut : glissée au-dessus de la pièce, la fraise ne s'y enfonce pas
  try{ const V=faoOpView(S.setup,op),st=V&&V.stock;if(st&&isFinite(+st.z1))z=Math.max(z,Math.max(+st.z1,isFinite(+st.z0)?+st.z0:-1/0)); }catch(e){}
  if(dp||fc)return {x:dp?dp.x:fc.x,y:dp?dp.y:fc.y,z:z};
  // pas encore de parcours : début de la zone (boucle, rectangle, 1er trou), sinon centre du brut
  try{
    const L=op.limit,st=S.setup.stock;
    if(L&&(L.loop||[]).length)return {x:+L.loop[0][0],y:+L.loop[0][1],z:z};
    if(L&&L.mode==='rect'&&isFinite(+L.x0))return {x:+L.x0,y:+L.y0,z:z};
    if(Array.isArray(op.holes)&&op.holes.length&&isFinite(+op.holes[0].x))return {x:+op.holes[0].x,y:+op.holes[0].y,z:z};
    if(isFinite(+op.x0)&&isFinite(+op.y0))return {x:+op.x0,y:+op.y0,z:z};
    if(st&&isFinite(+st.x0))return {x:(+st.x0+ +st.x1)/2,y:(+st.y0+ +st.y1)/2,z:z};
  }catch(e){}
  return null;
}
function faoDepClear(){
  if(faoDepG){ faoDel3D(faoDepG); try{ faoViewerToolDispose(faoDepG); }catch(e){} }
  faoDepG=null;faoDepTool=null;faoDepSig='';faoDepSt=null;
}
function faoDepSync(){
  faoDepWire();
  if(faoDepDrag)return; // glisser en cours : la position suit la souris
  const S=faoDepOpSel();
  if(!S){ if(faoDepG)faoDepClear(); return; }
  const P=faoDepPos(S);
  if(!P){ if(faoDepG)faoDepClear(); return; }
  const t=S.tool,M=faoOpMatrix(S.setup,S.op);
  const kind=t.kind||'flat',cr=faoToolEffCr(t),d=faoToolBodyD(t),tp=faoToolTipProfile(t)||faoToolSlotTp(t);
  let lcS=0;try{ lcS=+faoToolDims(t).lc.v; }catch(e){ lcS=0; }
  const sig=[S.setup.id,S.op.id,kind,cr,d,lcS,JSON.stringify(tp||null),M?M.elements.map(function(v){return v.toFixed(5);}).join(','):'',P.x,P.y,P.z,faoDepHover?1:0].join('|');
  if(sig===faoDepSig&&faoDepG&&faoDepG.parent)return;
  faoDepClear();
  const g=new THREE.Group();g.name='faoDepart';g.matrixAutoUpdate=false;
  if(M)g.matrix.copy(M);
  // V1.6.31 : la fraise glissée a la HAUTEUR de sa fiche (longueur de coupe), comme son Ø — elle faisait
  // toujours 30 mm (Fred, 07/12 : « le diamètre est bon, mais pas la hauteur », torique Ø25 Lc 62,5, forets)
  const T=faoViewerToolCreate(true,kind,cr,d,tp,lcS);
  T.group.name='faoDepTool';
  if(T.hold)T.hold.visible=false; // Fred : « on ne verra que la fraise, pas le corps »
  // un peu de transparence + couleur vive au survol : on voit qu'elle s'attrape
  T.group.traverse(function(o){ if(o.material){ o.material=o.material.clone();o.material.transparent=true;o.material.opacity=faoDepHover?0.95:0.8;
    if(faoDepHover&&o.material.emissive)o.material.emissive.setHex(0x2a5a10); } });
  T.group.position.set(P.x,P.y,P.z);
  g.add(T.group);
  faoAdd3D(g);
  // V1.3.37 : la fraise ne quitte pas les abords du brut (vue rasante : le plan file à l'horizon)
  let box=null;
  try{ const V=faoOpView(S.setup,S.op),st=V&&V.stock,m=(d>0?d:10)+10;
    if(st&&[st.x0,st.y0,st.x1,st.y1].every(function(v){return isFinite(+v);}))
      box={x0:Math.min(+st.x0,+st.x1)-m,x1:Math.max(+st.x0,+st.x1)+m,y0:Math.min(+st.y0,+st.y1)-m,y1:Math.max(+st.y0,+st.y1)+m}; }catch(e){ box=null; }
  faoDepG=g;faoDepTool=T;faoDepSig=sig;faoDepSt={setup:S.setup,op:S.op,z:P.z,d:d>0?d:10,H:T.H||30,x:P.x,y:P.y,box:box};
}
function faoDepLocalRay(e){
  // rayon souris dans le repère de l'opération (celui du groupe faoDepart)
  const r=renderer.domElement.getBoundingClientRect();
  const nd=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
  const rc=new THREE.Raycaster();rc.setFromCamera(nd,camera);
  faoDepG.updateMatrixWorld(true);
  const inv=new THREE.Matrix4().copy(faoDepG.matrixWorld).invert();
  return rc.ray.clone().applyMatrix4(inv);
}
function faoDepNear(e){
  // la souris est-elle sur la fraise ? (distance écran à son axe ≤ son rayon, au moins 9 px)
  if(!faoDepG||!faoDepSt||typeof camera==='undefined')return false;
  try{
    const r=renderer.domElement.getBoundingClientRect();
    const mx=e.clientX-r.left,my=e.clientY-r.top;
    faoDepG.updateMatrixWorld(true);
    const W=faoDepG.matrixWorld,St=faoDepSt;
    const pr=function(x,y,z){const v=new THREE.Vector3(x,y,z).applyMatrix4(W).project(camera);return v.z>1?null:[(v.x+1)/2*r.width,(1-v.y)/2*r.height];};
    const a=pr(St.x,St.y,St.z),b=pr(St.x,St.y,St.z+St.H);
    if(!a||!b)return false;
    const ex=pr(St.x+St.d/2,St.y,St.z),ey=pr(St.x,St.y+St.d/2,St.z);
    let rp=9;if(ex)rp=Math.max(rp,Math.hypot(ex[0]-a[0],ex[1]-a[1]));if(ey)rp=Math.max(rp,Math.hypot(ey[0]-a[0],ey[1]-a[1]));
    const dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy;
    let u=L2>0?((mx-a[0])*dx+(my-a[1])*dy)/L2:0;u=Math.max(0,Math.min(1,u));
    return Math.hypot(a[0]+dx*u-mx,a[1]+dy*u-my)<=rp+2;
  }catch(err){ return false; }
}
function faoDepPlaneHit(e){
  const ray=faoDepLocalRay(e),z=faoDepSt.z;
  if(Math.abs(ray.direction.z)<1e-6)return null;
  const t=(z-ray.origin.z)/ray.direction.z;
  if(!(t>0))return null;
  return {x:ray.origin.x+ray.direction.x*t,y:ray.origin.y+ray.direction.y*t};
}
function faoDepWire(){
  if(faoDepWired||typeof renderer==='undefined'||!renderer||!renderer.domElement)return;
  faoDepWired=true;
  const el=renderer.domElement;
  document.addEventListener('pointerdown',function(e){
    if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.target!==el)return;
    if(!faoDepG||!faoDepOpSel()||!faoDepNear(e))return;
    const h=faoDepPlaneHit(e);if(!h)return;
    e.preventDefault();e.stopPropagation();
    try{ if(typeof controls!=='undefined'&&controls)controls.enabled=false; }catch(err){}
    faoDepDrag={x0:e.clientX,y0:e.clientY,ox:faoDepSt.x-h.x,oy:faoDepSt.y-h.y,moved:false,x:faoDepSt.x,y:faoDepSt.y};
    el.style.cursor='grabbing';
    const mv=function(ev){
      if(!faoDepDrag)return;
      ev.preventDefault();ev.stopPropagation();
      if(!faoDepDrag.moved&&Math.hypot(ev.clientX-faoDepDrag.x0,ev.clientY-faoDepDrag.y0)<4)return;
      faoDepDrag.moved=true;
      const q=faoDepPlaneHit(ev);if(!q||!faoDepTool)return;
      let nx=q.x+faoDepDrag.ox,ny=q.y+faoDepDrag.oy;const B=faoDepSt&&faoDepSt.box;
      if(B){nx=Math.max(B.x0,Math.min(B.x1,nx));ny=Math.max(B.y0,Math.min(B.y1,ny));}
      faoDepDrag.x=nx;faoDepDrag.y=ny;
      faoDepTool.group.position.x=faoDepDrag.x;faoDepTool.group.position.y=faoDepDrag.y;
      try{ if(typeof viewWake==='function')viewWake(); }catch(err){}
    };
    const end=function(ev,ok){
      window.removeEventListener('pointermove',mv,true);
      window.removeEventListener('pointerup',up,true);
      window.removeEventListener('keydown',esc,true);
      try{ if(typeof controls!=='undefined'&&controls)controls.enabled=true; }catch(err){}
      el.style.cursor='';
      const D=faoDepDrag;faoDepDrag=null;
      if(ev){ev.preventDefault();ev.stopPropagation();}
      if(!ok||!D||!D.moved){ faoDepSig=''; return; }
      const St=faoDepSt;if(!St)return;
      const R=function(v){return Math.round(v*100)/100;};
      faoSnapshot('départ de l’opération');
      St.op.depart={x:R(D.x),y:R(D.y)};
      faoDepSig='';
      faoChanged();
      faoDepRegenLater(St.setup,St.op);
    };
    const up=function(ev){end(ev,true);};
    const esc=function(ev){if(ev.key==='Escape'){end(null,false);ev.preventDefault();ev.stopPropagation();}};
    window.addEventListener('pointermove',mv,true);
    window.addEventListener('pointerup',up,true);
    window.addEventListener('keydown',esc,true);
  },true);
  el.addEventListener('pointermove',function(e){
    if(faoDepDrag||e.buttons)return;
    const h=!!(faoDepG&&faoDepNear(e));
    if(h!==faoDepHover){ faoDepHover=h; el.style.cursor=h?'grab':''; }
  });
}
