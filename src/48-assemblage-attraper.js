/* ---------- assemblage : attraper une pièce au clic gauche (V1.7.44) ----------
   Demande de Fred (10/12/2026) : « En mode assemblage, j'aimerais pouvoir attraper les pièces au
   clic gauche et les faire se déplacer en fonction des degrés de libertés laissés. »
   Mode Placer : clic gauche glissé sur une pièce = la déplacer, le point saisi suit la souris
   autant que ses relations, sa liaison et les limites de celle-ci le permettent ; clic court =
   sélection, comme avant. La vue ne tourne plus au clic gauche (molette enfoncée) ; au doigt, rien
   ne change (10-scene-3d, orbitWire).
   Le calcul : un MÉCANISME (asmGrabMech) — la pièce saisie, ce qui la porte et qui peut bouger, et
   les pièces qui referment une boucle (une bielle tenue aux deux bouts) — dont les variables sont
   les degrés de liberté des liaisons, et la position des pièces tenues par des relations. À chaque
   mouvement, moindres carrés : relations tenues (poids fort), point saisi sous la souris (poids 1).
   Puis asmResolveIn (46) replace tout exactement ; si une relation casse, la position d'avant revient.
   Une pièce libre ne tourne pas : elle glisse dans le plan de l'écran. Une pièce libre qui en porte
   d'autres sert de bâti : elle ne suit que si la pièce saisie n'a aucun jeu (une vis posée dans une
   plaque libre emmène la plaque). */
let asmGrab=null; // geste : {id, x0, y0, on, occ, …}
const ASM_GRAB_PX=6,ASM_GRAB_W=100,ASM_GRAB_MAX=24;
function asmGrabArm(e){
  // Appui gauche dans la vue (orbitWire, 10) → true : le clic gauche ne tourne pas la vue
  if(asmMode!=='asm'||!asm||e.pointerType==='touch')return false;
  if(asmGrab)asmGrabEnd(false);
  const cmd=asmRel||asmAlign||asmPatEd||stdHolePick||(typeof pgPick!=='undefined'&&pgPick)||(typeof lgPick!=='undefined'&&lgPick);
  asmGrab={id:e.pointerId,x0:e.clientX,y0:e.clientY,on:false,off:!!(cmd||e.ctrlKey||e.metaKey)};
  window.addEventListener('pointermove',asmGrabMove,true);
  window.addEventListener('pointerup',asmGrabUp,true);
  window.addEventListener('pointercancel',asmGrabUp,true);
  window.addEventListener('keydown',asmGrabKey,true);
  return true;
}
function asmGrabSay(t){try{faceEl.textContent=t;}catch(e){}}
function asmGrabHit(cx,cy){
  // Pièce sous le point (cx, cy) : {occ, P} (P dans le repère du composant actif) | null
  const G=asmSceneGet().getObjectByName('asmOcc');if(!G)return null;
  rayc.ray.copy(asmRay({clientX:cx,clientY:cy}));
  const ms=[];G.traverse(m=>{if(m.isMesh&&m.userData.occ)ms.push(m);});
  const h=rayc.intersectObjects(ms,false)[0];
  return h?{occ:h.object.userData.occ,P:[h.point.x,h.point.y,h.point.z]}:null;
}
/* ── mécanisme ── */
function asmGrabKind(q){
  if(q.fixed||q.pat)return 'fix';
  if(q.align)return asmDofs(q.align).length?'joint':'rigid';
  return asmConsOn(q)?'cons':'free';
}
function asmGrabDeps(q){
  // Occurrences dont dépend q ; '' = le porteur lui-même
  const L=q.align?[(q.align.dst&&q.align.dst.path&&q.align.dst.path[0])||'']:asmConsOn(q)?q.cons.map(k=>(k.b.path&&k.b.path[0])||''):[];
  return Array.from(new Set(L.filter(d=>d!==q.id)));
}
function asmGrabMech(owner,o,libres){
  // → {owner, occ, nodes, vars, st} ; libres : les pièces libres qui portent o bougent aussi
  const by=new Map(owner.occ.map(q=>[q.id,q])),nodes=[],seen=new Set();
  const add=q=>{
    if(seen.has(q.id))return;
    const k=asmGrabKind(q);
    if(k==='fix'||(k==='free'&&q!==o&&!libres))return;
    seen.add(q.id);
    asmGrabDeps(q).forEach(d=>{const p=by.get(d);if(p)add(p);}); // les porteurs d'abord
    const n=asmGrabNode(owner,q,k,by);if(n)nodes.push(n);
  };
  add(o);
  if(!nodes.some(n=>n.id===o.id))return null;
  // boucles : pièce tenue par des relations à plusieurs autres, dont une du mécanisme
  for(let again=true;again;){
    again=false;
    const dyn=new Map();
    const bouge=q=>{if(!q||asmGrabKind(q)==='fix')return false;if(nodes.some(n=>n.id===q.id))return true;
      if(dyn.has(q.id))return dyn.get(q.id);dyn.set(q.id,false);
      const r=asmGrabDeps(q).some(d=>bouge(by.get(d)));dyn.set(q.id,r);return r;};
    for(const q of owner.occ){
      if(seen.has(q.id)||asmGrabKind(q)!=='cons'||asmGrabDeps(q).length<2||!bouge(q))continue;
      if(nodes.length>=ASM_GRAB_MAX)break;
      add(q);again=true;
    }
  }
  const M={owner,occ:o.id,nodes,vars:[],st:{fr:{},q:{}}};
  nodes.forEach(n=>{
    if(n.k==='joint'){M.st.q[n.id]={};n.dofs.forEach(k=>{M.st.q[n.id][k]=asmDofClamp(n.a,k,n.a.q&&n.a.q[k]);M.vars.push({id:n.id,t:'q',k,rot:asmDofIsRot(k)});});}
    M.st.fr[n.id]=by.get(n.id).fr;
    if(n.k==='cons')for(let j=0;j<6;j++)M.vars.push({id:n.id,t:'x',j,rot:j<3});
    if(n.k==='free')for(let j=3;j<6;j++)M.vars.push({id:n.id,t:'x',j,rot:false});
  });
  return M;
}
function asmGrabNode(owner,q,k,by){
  const n={id:q.id,k,c:q.fr.o};
  if(k==='free')return n;
  const inv=d=>{const p=by.get(d);return p?asmInverse(p.fr):null;};
  if(k==='cons'){
    const pr=asmConsPrep(q,owner);if(pr.miss)return null;
    n.list=pr.list.map(r=>{const d=(r.k.b.path&&r.k.b.path[0])||'',I=inv(d);
      return {k:r.k,a:r.a,dep:I?d:'',b:I?asmConsXf(I,r.b):r.b};});
    const ps=n.list.map(r=>r.a.c);
    n.cL=asmV.mul(ps.reduce((s,p)=>asmV.add(s,p),[0,0,0]),1/ps.length); // centre de rotation : milieu de ses relations
    return n;
  }
  const a=q.align,T=asmJointTarget(owner.id,a),S=a.sfr||asmRelFrame(q.comp,a.src);if(!T||!S)return null;
  const d=(a.dst&&a.dst.path&&a.dst.path[0])||'',I=inv(d);
  n.a=a;n.dofs=asmDofs(a);n.dep=I?d:'';n.T=I?asmCompose(I,T):T;n.Si=asmInverse(S);
  return n;
}
function asmGrabFr(M,st,id){
  if(!id)return null;
  if(st.fr[id])return st.fr[id];
  const p=M.owner.occ.find(q=>q.id===id);return p?p.fr:null;
}
function asmGrabFwd(M,st){
  // Pièces posées par une liaison : position d'après celle de leur porteur
  M.nodes.forEach(n=>{
    if(n.k!=='joint'&&n.k!=='rigid')return;
    const D=asmGrabFr(M,st,n.dep),T=D?asmCompose(D,n.T):n.T;
    const J=asmJointFrame(Object.assign({},n.a,{q:st.q[n.id]||{}}));
    st.fr[n.id]=asmCompose(T,asmCompose(J,n.Si));
  });
  return st;
}
function asmGrabStep(M,st,x,Lr){
  // État après le pas x (une valeur par variable, en mm ; rotations : mm à la distance Lr)
  const out={fr:Object.assign({},st.fr),q:{}},mv={};
  Object.keys(st.q).forEach(id=>{out.q[id]=Object.assign({},st.q[id]);});
  M.vars.forEach((v,i)=>{
    if(v.t==='q'){const n=M.nodes.find(q=>q.id===v.id);
      out.q[v.id][v.k]=asmDofClamp(n.a,v.k,st.q[v.id][v.k]+(v.rot?x[i]/Lr*180/Math.PI:x[i]));}
    else{const m=mv[v.id]||(mv[v.id]=[0,0,0,0,0,0]);m[v.j]=v.rot?x[i]/Lr:x[i];}
  });
  M.nodes.forEach(n=>{if(!mv[n.id])return;
    const F=st.fr[n.id];out.fr[n.id]=asmConsMove(F,n.cL?asmApply(F,n.cL):F.o,mv[n.id]);});
  return asmGrabFwd(M,out);
}
function asmGrabRes(M,st,drag){
  const r=[];
  M.nodes.forEach(n=>{if(n.k!=='cons')return;
    n.list.forEach(l=>{const q=[],D=asmGrabFr(M,st,l.dep);
      asmConsRes(l.k,asmConsXf(st.fr[n.id],l.a),D?asmConsXf(D,l.b):l.b,q);q.forEach(v=>r.push(ASM_GRAB_W*v));});});
  if(drag){const d=asmV.sub(asmApply(st.fr[M.occ],drag.gL),drag.T);
    r.push(asmV.dot(d,drag.e1),asmV.dot(d,drag.e2),0.02*asmV.dot(d,drag.d));} // profondeur : presque libre
  return r;
}
function asmGrabJac(M,st,drag,Lr,r0){
  const n=M.vars.length,h=1e-5,J=r0.map(()=>new Array(n).fill(0));
  for(let j=0;j<n;j++){
    const x=new Array(n).fill(0);x[j]=h;
    let s=1,r=asmGrabRes(M,asmGrabStep(M,st,x,Lr),drag);
    if(M.vars[j].t==='q'&&!r.some((v,i)=>v!==r0[i])){x[j]=-h;s=-1;r=asmGrabRes(M,asmGrabStep(M,st,x,Lr),drag);} // en butée haute : pente vers le bas
    r.forEach((v,i)=>{J[i][j]=s*(v-r0[i])/h;});
  }
  return J;
}
function asmGrabRank(J,n){
  const m=J.map(r=>r.slice()),big=Math.max(1e-12,...m.map(r=>Math.max(...r.map(Math.abs))));
  const ur=new Set(),uc=new Set();
  for(;;){
    let bi=-1,bj=-1,bv=1e-5*big;
    for(let i=0;i<m.length;i++)if(!ur.has(i))for(let j=0;j<n;j++)if(!uc.has(j)&&Math.abs(m[i][j])>bv){bv=Math.abs(m[i][j]);bi=i;bj=j;}
    if(bi<0)return ur.size;
    ur.add(bi);uc.add(bj);
    for(let i=0;i<m.length;i++)if(!ur.has(i)){const f=m[i][bj]/m[bi][bj];if(f)for(let j=0;j<n;j++)m[i][j]-=f*m[bi][j];}
  }
}
function asmGrabDof(M,Lr){
  // Degrés de liberté du mécanisme autour de sa position (0 : rien ne peut bouger)
  if(!M||!M.vars.length)return 0;
  const r0=asmGrabRes(M,M.st,null);
  return r0.length?M.vars.length-asmGrabRank(asmGrabJac(M,M.st,null,Lr,r0),M.vars.length):M.vars.length;
}
function asmGrabLin(A,g){
  // A·x = g, pivot partiel → x | null
  const n=g.length,m=A.map((r,i)=>r.concat([g[i]]));
  for(let c=0;c<n;c++){
    let p=c;for(let r=c+1;r<n;r++)if(Math.abs(m[r][c])>Math.abs(m[p][c]))p=r;
    if(Math.abs(m[p][c])<1e-300)return null;
    [m[c],m[p]]=[m[p],m[c]];
    for(let r=c+1;r<n;r++){const f=m[r][c]/m[c][c];if(f)for(let k=c;k<=n;k++)m[r][k]-=f*m[c][k];}
  }
  const x=new Array(n).fill(0);
  for(let r=n-1;r>=0;r--){let s=m[r][n];for(let k=r+1;k<n;k++)s-=m[r][k]*x[k];x[r]=s/m[r][r];}
  return x.every(isFinite)?x:null;
}
function asmGrabSolve(M,drag,Lr){
  // Glisser sans tourner si cela suffit à mettre le point sous la souris ; sinon, tout
  if(M.vars.some(v=>v.rot)&&M.vars.some(v=>!v.rot)){
    const st=asmGrabLM(M,drag,Lr,true),r=asmGrabRes(M,st,drag);
    if(r.slice(0,-1).every(v=>Math.abs(v)<1e-3))return st;
  }
  return asmGrabLM(M,drag,Lr,false);
}
function asmGrabLM(M,drag,Lr,droit){
  // Levenberg-Marquardt ; droit : rotations bloquées
  const n=M.vars.length,cost=r=>r.reduce((s,v)=>s+v*v,0);
  let st=asmGrabFwd(M,{fr:Object.assign({},M.st.fr),q:M.st.q}),r=asmGrabRes(M,st,drag),c=cost(r),lam=1e-6;
  for(let it=0;it<40&&c>1e-12;it++){
    const J=asmGrabJac(M,st,drag,Lr,r);
    const A=[],g=[];
    for(let i=0;i<n;i++){A.push(new Array(n).fill(0));let s=0;for(let k=0;k<J.length;k++)s-=J[k][i]*r[k];g.push(s);}
    for(let i=0;i<n;i++)for(let j=i;j<n;j++){let s=0;for(let k=0;k<J.length;k++)s+=J[k][i]*J[k][j];A[i][j]=A[j][i]=s;}
    let best=null;
    for(let t=0;t<20&&!best;t++){
      const x=asmGrabLin(A.map((row,i)=>row.map((v,j)=>i===j?v+lam+(M.vars[i].rot?(droit?1e15:1e-3):1e-6):v)),g);
      if(x){const s2=asmGrabStep(M,st,x,Lr),r2=asmGrabRes(M,s2,drag),c2=cost(r2);if(c2<c)best={st:s2,r:r2,c:c2};}
      if(!best)lam=Math.max(lam*8,1e-6);
    }
    if(!best)break;
    const fini=c-best.c<1e-9*c;
    st=best.st;r=best.r;c=best.c;lam=Math.max(lam/8,1e-9);
    if(fini)break;
  }
  return st;
}
/* ── état des pièces du porteur : photo, retour ── */
function asmGrabPhoto(owner){
  return owner.occ.map(o=>({o,fr:o.fr,q:o.align?JSON.stringify(o.align.q||null):null,st:o.st,msg:o.msg}));
}
function asmGrabRetour(L){
  L.forEach(s=>{s.o.fr=s.fr;s.o.st=s.st;s.o.msg=s.msg;
    if(s.o.align&&s.q!==null){const q=JSON.parse(s.q);if(q)s.o.align.q=q;else delete s.o.align.q;}});
}
function asmGrabDiffere(L){
  return L.some(s=>['o','x','y','z'].some(k=>s.fr[k].some((v,j)=>Math.abs(v-s.o.fr[k][j])>1e-7))
    ||(s.o.align&&s.q!==JSON.stringify(s.o.align.q||null)));
}
function asmGrabTo(D,drag){
  // Amène le point saisi au plus près de la cible ; une relation cassée = position d'avant
  const M=D.M,ph=asmGrabPhoto(M.owner);
  const st=asmGrabSolve(M,Object.assign({gL:D.gL},drag),D.Lr);
  M.nodes.forEach(n=>{const o=M.owner.occ.find(q=>q.id===n.id);
    if(n.k==='joint')o.align.q=Object.assign({},o.align.q||{},st.q[n.id]);
    else if(n.k!=='rigid')o.fr=asmRound(st.fr[n.id]);});
  asmResolveIn(M.owner);
  if(ph.some(s=>s.st!=='warn'&&s.o.st==='warn')){asmGrabRetour(ph);return false;}
  M.nodes.forEach(n=>{const o=M.owner.occ.find(q=>q.id===n.id);M.st.fr[n.id]=o.fr;
    if(n.k==='joint')M.st.q[n.id]=Object.assign({},st.q[n.id]);});
  return true;
}
function asmGrabOpen(occId,P){
  // Mécanisme de la pièce saisie au point P (repère du porteur) → {M, gL, Lr} ou {non: raison}
  const owner=asmActiveComp(),o=owner&&owner.occ.find(q=>q.id===occId);if(!o)return {non:''};
  if(o.fixed)return {non:'« '+o.name+' » est fixée : libérez-la (📌 Libérer) pour la déplacer.'};
  if(o.pat)return {non:'« '+o.name+' » est une instance de répétition : déplacez la pièce d’origine.'};
  const Lr=Math.max(10,asmV.len(asmV.sub(P,o.fr.o)));
  let M=asmGrabMech(owner,o,false);
  if(!asmGrabDof(M,Lr))M=asmGrabMech(owner,o,true);
  if(!asmGrabDof(M,Lr))return {non:'« '+o.name+' » est entièrement tenue par ses liaisons : elle n’a plus aucun degré de liberté.'};
  return {M,o,gL:asmApply(asmInverse(o.fr),P),Lr};
}
/* ── geste ── */
function asmGrabStart(D){
  const h=asmGrabHit(D.x0,D.y0);
  if(!h){asmGrabSay('Clic gauche : attraper une pièce. Pour tourner la vue : molette enfoncée.');return false;}
  let S=asmGrabOpen(h.occ,h.P);
  if(S.non!==undefined){if(S.non)asmGrabSay(S.non);return false;}
  if(asmAnim)asmAnimStop();
  D.redo=asmGestePush('déplacer « '+S.o.name+' »'); // V1.35.1 : ce qu'on pouvait rétablir revient si le geste est abandonné ou sans effet
  S=asmGrabOpen(h.occ,h.P); // asmPush a pu remettre l'état réel (marqueur de l'historique, 48-assemblage-historique)
  if(S.non!==undefined){asmGesteRendu(D.redo);asmGrabSay(S.non);return false;}
  D.occ=h.occ;D.M=S.M;D.gL=S.gL;D.Lr=S.Lr;D.P=h.P;D.ph=asmGrabPhoto(S.M.owner);
  D.fr0=S.o.fr;D.libre=asmGrabKind(S.o)==='free';
  if(D.libre)asmMoveRefOf(S.o); // champs Distance du panneau
  const cam=camera.getWorldDirection(new THREE.Vector3());D.n=[cam.x,cam.y,cam.z];
  try{asmMeasStop(true);}catch(e){}
  if(asmSelId!==h.occ){asmSelId=h.occ;asmAnchor=h.occ;asmLot=[];asmPivot=null;asmDraw();}
  if(asmGz)asmGz.visible=false; // redessiné au bon endroit à la fin
  D.ctl=controls.enabled;
  try{controls.enabled=false;renderer.domElement.style.cursor='grabbing';}catch(e){}
  return true;
}
function asmGrabCible(D,cx,cy){
  // Point visé sous la souris (plan de l'écran passant par le point saisi), et directions de l'écart
  const ray=asmRay({clientX:cx,clientY:cy}),o=[ray.origin.x,ray.origin.y,ray.origin.z],d=[ray.direction.x,ray.direction.y,ray.direction.z];
  const den=asmV.dot(d,D.n);if(den<1e-6)return null;
  const t=asmV.dot(asmV.sub(D.P,o),D.n)/den;
  const e1=asmV.unit(asmV.cross(d,Math.abs(d[0])<0.9?[1,0,0]:[0,1,0]));
  return {T:asmV.add(o,asmV.mul(d,t)),d,e1,e2:asmV.cross(d,e1)};
}
function asmGrabDraw(){
  // Les pièces dessinées suivent, sans redessiner l'assemblage (asmDraw : à la fin du geste)
  const G=asmSceneGet().getObjectByName('asmOcc');if(!G)return;
  const V=asmInverse(asmWorld(asm.path)||asmFr0());
  G.children.forEach(g=>{const p=g.userData&&g.userData.path,W=p&&asmWorld(p);if(W){g.matrix.copy(asmMat4(asmCompose(V,W)));}});
  G.updateMatrixWorld(true);
}
function asmGrabMove(e){
  const D=asmGrab;if(!D||e.pointerId!==D.id)return;
  if(e.buttons!==undefined&&!(e.buttons&1)){asmGrabEnd(false);return;} // bouton lâché hors de la fenêtre
  if(D.off)return;
  if(asmMode!=='asm'){asmGrabEnd(false);return;}
  if(!D.on){
    if(Math.hypot(e.clientX-D.x0,e.clientY-D.y0)<=ASM_GRAB_PX)return;
    try{if(choixMenuOuvert()){D.off=true;return;}}catch(err){}
    if(!asmGrabStart(D)){D.off=true;return;}
    D.on=true;
  }
  const C=asmGrabCible(D,e.clientX,e.clientY);if(!C)return;
  let ok=false;
  try{ok=asmGrabTo(D,C);}catch(err){console.warn('attraper',err);}
  const o=asmOcc(D.occ);
  if(D.libre&&o){const f=i=>'XYZ'[i]+' '+(o.fr.o[i]-D.fr0.o[i]).toFixed(2).replace('.',',');
    asmGrabSay(o.name+' : '+[0,1,2].map(f).join(' · ')+' mm (Échap = annuler)');}
  else if(o)asmGrabSay(o.name+(ok?' : déplacée selon ses degrés de liberté (Échap = annuler)':' : arrêtée par les relations'));
  asmGrabDraw();
}
function asmGrabUp(e){if(asmGrab&&e.pointerId===asmGrab.id)asmGrabEnd(false);}
function asmGrabKey(e){
  if(e.key!=='Escape'||!asmGrab||!asmGrab.on)return;
  e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();
  asmGrabEnd(true);
}
function asmGrabEnd(annuler){
  const D=asmGrab;asmGrab=null;
  window.removeEventListener('pointermove',asmGrabMove,true);
  window.removeEventListener('pointerup',asmGrabUp,true);
  window.removeEventListener('pointercancel',asmGrabUp,true);
  window.removeEventListener('keydown',asmGrabKey,true);
  if(!D||!D.on)return;
  try{controls.enabled=D.ctl!==false;renderer.domElement.style.cursor='';}catch(e){}
  if(annuler)asmGrabRetour(D.ph);
  if(annuler||!asmGrabDiffere(D.ph)){ // rien n'a bougé : pas d'étape d'annulation
    asmGesteRendu(D.redo);
    try{asmDraw();renderTree();renderProps();docUndoUI();}catch(e){}
    if(annuler)asmGrabSay('Déplacement annulé.');
    return;
  }
  const o=asmOcc(D.occ);
  if(D.libre&&o){const R=asmMoveRefOf(o);for(let i=0;i<3;i++)R.v[i]=+(R.v[i]+o.fr.o[i]-D.fr0.o[i]).toFixed(9);}
  asmResolve();
  asmNotify();
  try{docUndoUI();}catch(e){}
}
