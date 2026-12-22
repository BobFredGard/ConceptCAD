/* ---------- esquisse 3D : tracé dans la vue (V1.10.0) ----------
   Modèle et calcul du point visé : 54. Ici la souris, le clavier, le repère à trois plans au bout de la
   ligne (Fred, 19/12 : « un petit repère au bout de chaque point de ligne créé avec ses 3 plans »), la
   barre de saisie, le panneau et l'arbre. La pièce n'est jamais rejouée pour une esquisse 3D (c3Dirty). */
let e3Mode=null; // {doc,id,fresh,pl,from,ax,len,ang,aux,T,selL,trail,ev,drag}
const E3_PL={XY:'Dessus',XZ:'Face',YZ:'Droite'},E3_COL={x:0xff453a,y:0x30d158,z:0x0a84ff};
let e3Stat=null,e3Hov=null,e3Tri=null,e3Bar=null,e3Lab=null,e3Raf=0;
const e3F=v=>String(+(+v).toFixed(2)).replace('.',',');
const e3Say=t=>{try{faceEl.textContent=e3mTxt(t);}catch(e){}};
const e3V=P=>new THREE.Vector3(P[0],P[1],P[2]);
function e3Ic(){const s=typeof mfI==='function'?mfI('sketch3d',14):null;return s||'✏️';}
function e3Txt(s){if(s.cao)return 'esquisse 3D · '+e3cCompte(s);const n=s.lines.length;return 'esquisse 3D · '+n+' ligne'+(n>1?'s':'');}
function e3Cur(){ // esquisse ouverte ; document remplacé ou esquisse disparue (annulation) : le tracé se ferme
  if(!e3Mode)return null;
  const s=e3Mode.doc===doc?e3Get(e3Mode.id):null;
  if(!s){e3Quit();if(sel&&sel.kind==='sketch3d'&&!e3Get(sel.id))sel={kind:null,id:null};setTimeout(()=>{try{renderTree();renderProps();}catch(e){}},0);}
  return s;
}
/* ── ouvrir, fermer ── */
function e3Open(id,cao){
  // id : esquisse 3D à rouvrir ; null : nouvelle ; cao : nouvelle avec tous les outils du mode CAO (56)
  if(e3Mode){if(id&&e3Mode.id===id)return true;e3Close();}
  if(skEdit){e3Say('Fermez d’abord l’esquisse.');return false;}
  if(asmMode==='asm'){e3Say('Passez d’abord en « Modéliser » pour tracer.');return false;}
  if(asmPartBusy()){e3Say('Terminez d’abord la fonction en cours.');return false;}
  let s=id?e3Get(id):null;if(id&&!s)return false;
  const fresh=!s;
  if(fresh){docPushUndo('esquisse 3D');s=e3New(doc);s.at=cgAtNow();if(cao){s.cao=true;s.ents=[];s.rels=[];s.dims=[];}doc.esq3d=e3List().concat([s]);c3Dirty();}
  else if(s.visible===false){s.visible=true;c3Dirty();}
  e3Mode={doc,id:s.id,fresh,pl:'XY',from:null,ax:null,len:'',ang:'',aux:false,tool:null,pick:[],selD:null,T:null,selL:null,trail:[],ev:null,drag:null,sig0:batSkSig(s)};
  if(s.cao){e3cInit(e3Mode,fresh);e3sNote(s);}e3Mode.sig3=swE3Sig(s);
  sel={kind:'sketch3d',id:s.id};treeSel=[];
  try{clearHover();}catch(e){}
  e3BarMake();if(e3m())e3mOpen();renderTree();renderProps();e3Refresh();
  if(s.cao){e3Say(fresh?'Esquisse 3D : cliquez l’origine pour commencer, ou choisissez un outil.':'« '+s.name+' » : '+e3cAide());if(!fresh)e3cRouvre();return true;}
  e3Say(fresh?'Esquisse 3D : cliquez l’origine pour commencer. La vue tourne comme d’habitude.':'« '+s.name+' » : cliquez un point pour en faire partir une ligne, ou une ligne pour la modifier.');
  return true;
}
function e3Quit(){ // retire tout ce que le tracé affiche, sans toucher au document
  e3Mode=null;e3DimsQuit();e3mQuit();e3cQuit();
  [e3Stat,e3Hov].forEach(e3Wipe);e3Stat=e3Hov=null;
  if(e3Tri){e3Wipe(e3Tri.userData.planeGroup);e3Wipe(e3Tri);e3Tri=null;}
  if(e3Bar)e3Bar.remove();if(e3Lab)e3Lab.remove();e3Bar=e3Lab=null;
  try{renderer.domElement.style.cursor='default';}catch(e){}
  try{viewWake();}catch(e){}
}
function e3Close(quitte){ // quitte : on change de composant (asmLeavePart), le bâti suit juste après
  if(!e3Mode)return;
  const m=e3Mode,s=m.doc===doc?e3Get(m.id):null;
  e3Quit();
  if(s&&!s.lines.length&&!e3cEnts(s).length){ // rien de tracé : rien de gardé, et pas d'étape d'annulation pour rien
    e3Remove([s.id]);sel={kind:null,id:null};
    const top=docUndoStack[docUndoStack.length-1];
    if(m.fresh&&top&&top.label==='esquisse 3D'){docUndoStack.pop();docBaseSync();docUndoUI();}
    c3Dirty();e3Say('Esquisse 3D vide : rien n’est gardé.');
  }else if(s&&s.cao){sel={kind:'sketch3d',id:s.id};e3Say('« '+s.name+' » : '+e3cCompte(s)+'.');if(m.sig3!==swE3Sig(s))swE3Suit(s.id);
  }else if(s){sel={kind:'sketch3d',id:s.id};e3Say('« '+s.name+' » : '+s.lines.length+' ligne'+(s.lines.length>1?'s':'')+'. « Bâti en profilés » pose un profilé sur chacune.');
    const C=asmActiveComp(),A=asm,ch=m.sig0!==batSkSig(s),suit=()=>{if(asm!==A)return;const t=batSuivre(C,s.id,ch,m.fresh);if(t)e3Say(t);};
    if(quitte===true)setTimeout(suit,0);else suit();
  }
  sk3dRedessine();renderTree();renderProps();
  if(e3m()&&s&&s.lines.length){document.getElementById('mfmSheet').dataset.h='peek';mfmSheetOpen('props');} // « Bâti en profilés » sous le doigt
}
function e3Remove(ids){doc.esq3d=e3List().filter(s=>ids.indexOf(s.id)<0);if(!doc.esq3d.length)delete doc.esq3d;}
function e3Delete(ids){
  const n=ids.map(id=>(e3Get(id)||{}).name);
  const sert=ids.map(swE3User).filter(Boolean);
  if(!confirm('Supprimer '+n.map(x=>'« '+x+' »').join(', ')+' ?'+(sert.length?'\n\n« '+sert[0].name+' » s’en sert comme chemin et ne pourra plus se faire.':'')))return;
  if(e3Mode&&ids.indexOf(e3Mode.id)>=0)e3Quit();
  docPushUndo('suppression de '+n.join(', '));e3Remove(ids);c3Dirty();if(sert.length){markDirty();rebuild();}
  treeSel=[];treeAnchor=null;sel={kind:null,id:null};
  sk3dRedessine();renderTree();renderProps();e3Say('🗑 Supprimé : '+n.join(', ')+'  —  Ctrl+Z pour annuler.');
}
function e3Eye(id){const s=e3Get(id);if(!s||(e3Mode&&e3Mode.id===id))return;s.visible=s.visible===false;c3Dirty();sk3dRedessine();renderTree();renderProps();}
function e3CtxAct(act,id){
  const s=e3Get(id);if(!s)return;
  if(act==='rename'){const n=prompt('Nouveau nom :',s.name);if(!n)return;docPushUndo('renommage');s.name=n;c3Dirty();renderTree();renderProps();}
  if(act==='toggle')e3Eye(id);
  if(act==='edit')e3Open(id);
  if(act==='del')e3Delete([id]);
}
/* ── modifier : sur une copie, rangée d'un coup avec une étape d'annulation ; fn rend false = rien ── */
function e3Edit(label,fn){
  const s=e3Cur();if(!s)return null;
  const c=JSON.parse(JSON.stringify(s)),r=fn(c);if(!r)return null;
  if(!e3rSuit(c))return null; // copies des répétitions (54-esquisse-3d-repetition)
  e3Weld(c);e3RefVals(c);e3Ordre(c);
  docPushUndo(label);['seq','pts','lines','ents','rels','dims','reps'].forEach(k=>{if(c[k]!==undefined)s[k]=c[k];else delete s[k];});
  c3Dirty();sk3dRedessine();renderTree();renderProps();return r;
}
function e3Put(T){
  const m=e3Mode,s=e3Cur();if(!s||!m.from)return false;
  if(!T||!T.p){e3Say(T&&T.err||'Longueur ou angle illisible.');return false;}
  const n=s.lines.length,A=m.from,ecrit=m.len&&e3Val(m.len)!=null?String(m.len).trim():'';
  const l=e3Edit('ligne 3D',c=>{
    e3RelsOwn(c);const q=e3AddLine(c,A,T.p,m.aux);if(!q)return null;
    e3Attach(c,q,T.kind==='mid');if(c.cao)e3cColle(c,[q.a,q.b]);if(ecrit)e3DimAuto(c,q.id);e3DimTidy(c);return q;});
  if(l&&ecrit&&!parIsNumber(ecrit)&&e3Val(ecrit)>0){const d=s.dims.find(q=>q.t==='len'&&q.a===l.id);if(d&&!parFxSet(d,'v',ecrit).ok)delete d.expr;e3Refresh();} // formule tapée : elle reste
  if(!l){
    if(e3Len(e3Sub(A,T.p))<=1e-3){e3Say('Longueur nulle : pas de ligne.');return false;}
    e3Say('Cette ligne existe déjà : le tracé repart de son autre bout.');
  }else{m.trail.push({n,from:A});e3Say(e3F(e3LineLen(s,l))+' mm. Cliquez le point suivant, ou tapez une longueur. Clic droit ou Échap : fin de cette suite de lignes.');}
  m.still=true;m.from=T.p.slice();m.ax=null;m.sg=0;m.len=m.ang='';m.T=null;m.selL=null;
  if(l&&m.aux==='h'){m.aux=false;e3Say('Charnière posée. Tracez le contour de la porte à partir de ce point, ou arrêtez-vous là : la porte remplira l’ouverture.');} // une droite à la fois
  if(e3m()){m.ev=null;e3mVoir(m.from);}
  e3Refresh();return true;
}
function e3AfterUndo(){ // Ctrl+Z / Ctrl+Y pendant le tracé : on repart du bout d'où venait la ligne
  if(sel&&sel.kind==='sketch3d'&&!e3Get(sel.id))sel={kind:null,id:null};
  const s=e3Cur();
  if(s){
    const m=e3Mode;let f=m.from;
    while(m.trail.length&&m.trail[m.trail.length-1].n>=s.lines.length)f=m.trail.pop().from;
    if(f&&!e3PtAt(s,f)&&e3Len(f)>E3_TOL)f=null;
    m.from=f;m.T=null;m.drag=null;if(!s.lines.some(l=>l.id===m.selL))m.selL=null;
    e3Refresh();
  }
  sk3dRedessine();renderTree();renderProps();
}
/* ── viser ── */
function e3Ray(e,base){
  const r=renderer.domElement.getBoundingClientRect(),v=new THREE.Vector3(),X=new THREE.Raycaster();
  camera.updateMatrixWorld();
  X.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);
  const o=X.ray.origin,d=X.ray.direction;
  return {o:[o.x,o.y,o.z],d:[d.x,d.y,d.z],m:[e.clientX,e.clientY],mmpx:triadWpp(base?e3V(base):controls.target),tol:e3m()?2.2:1,
    proj:P=>{v.set(P[0],P[1],P[2]).project(camera);return Math.abs(v.z)>=1?null:[r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];}};
}
function e3Val(t){ // champ : null si vide, NaN si illisible
  if(!String(t).trim())return null;
  try{const v=parEval(t,parValueNow);return isFinite(v)?v:NaN;}catch(e){return NaN;}
}
function e3Mid(){const r=renderer.domElement.getBoundingClientRect();return {clientX:r.left+r.width/2,clientY:r.top+r.height/2};}
function e3Aim(e){
  const m=e3Mode,s=e3Cur();if(!s)return {err:''};
  const len=m.from?e3Val(m.len):null,ang=m.from?e3Val(m.ang):null;
  if(Number.isNaN(len)||Number.isNaN(ang))return {err:'Longueur ou angle illisible.'};
  const R=e3Ray(e||m.ev||e3Mid(),m.from);return e3Target(s,R,Object.assign({from:m.from,pl:m.pl,ax:m.ax,sg:m.sg,len,ang,still:m.still},e3cDehOpt(R)));
}
function e3PlaneAt(e){ // petit plan du repère sous la souris
  if(!e3Tri||!e3Tri.visible)return null;
  const r=renderer.domElement.getBoundingClientRect(),X=new THREE.Raycaster();
  X.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);
  e3Tri.userData.planeGroup.updateMatrixWorld(true);
  const P=e3Tri.userData.planes,h=X.intersectObjects(Object.keys(P).map(k=>P[k]),false)[0];
  return h?h.object.userData.plane:null;
}
function e3LineAt(s,p){ // ligne qui passe par p
  return s.lines.find(l=>{const A=s.pts[l.a],u=e3Sub(s.pts[l.b],A),L=e3Len(u),t=Math.max(0,Math.min(L,e3Dot(e3Sub(p,A),u)/L));return e3Len(e3Sub(p,e3Mad(A,u,t/L)))<1e-3;})||null;
}
function e3SetPl(pl){const m=e3Mode;if(!m)return;m.tool=null;m.pick=[];m.pl=pl;m.plMis=true;m.ax=null;m.T=null;e3Refresh();e3Say('Plan « '+E3_PL[pl]+' » pour les points suivants.');}
function e3SetAx(k){const m=e3Mode;if(!m)return;if(!m.from&&!(m.cao&&m.clics.length)){e3Say('Cliquez d’abord le point de départ.');return;}m.ax=m.ax===k?null:k;m.ang='';e3Refresh();}
/* ── souris ── */
function e3Click(e){
  const m=e3Mode,s=e3Cur();if(!s||(m.drag&&m.drag.on))return;
  m.ev={clientX:e.clientX,clientY:e.clientY};
  const dh=e3DimHit(e);if(dh){m.pick=[];e3DimAsk(dh.dataset.id);return;}
  if(m.cao&&e3cClick(e))return;
  if(m.tool){e3ToolClick(e);return;}
  m.selD=null;
  const T=e3Aim(e),pl=e3PlaneAt(e);
  if(pl&&T.kind!=='pt'){e3SetPl(pl);return;}
  if(m.from){e3Put(T);return;}
  if(!m.cao&&(T.kind==='line'||T.kind==='mid')){ // 1er clic : choisir la ligne ; 2e : en faire partir une autre
    const l=e3LineAt(s,T.p);
    if(l&&l.id!==m.selL){m.selL=l.id;e3Refresh();renderProps();e3Say('Ligne de '+e3F(e3LineLen(s,l))+' mm : sa longueur se change dans le panneau, Suppr l’efface, D pose une cote. Recliquez dessus pour en faire partir une autre.');return;}
  }else if(m.selL&&T.kind!=='pt'){m.selL=null;e3Refresh();renderProps();return;}
  if(!T.p){e3Say(T.err);return;}
  m.still=true;m.from=T.p.slice();m.selL=null;m.T=null;e3Refresh();renderProps();
  e3Say('Départ posé. Choisissez un plan sur le petit repère, puis cliquez le point suivant ; ou tapez une longueur, Tab, un angle, Entrée. X, Y, Z : le long d’un axe.');
}
function e3Hover(e){
  if(!e3Mode||e.buttons!==0||(e3Mode.drag&&e3Mode.drag.on))return;
  const m=e3Mode,o=m.ev;if(!o||Math.hypot(e.clientX-o.clientX,e.clientY-o.clientY)>0)m.still=false;
  m.ev={clientX:e.clientX,clientY:e.clientY};
  if(!e3Raf)e3Raf=requestAnimationFrame(()=>{e3Raf=0;e3HoverPaint();});
}
function e3DragArm(e){ // appui sur un point : le glisser le déplace dans le plan choisi ; un simple clic reste un clic
  const m=e3Mode,s=e3Cur();if(!s)return false;
  const dh=e3DimHit(e);if(dh){e3DimGrab(e,dh.dataset.id);return true;}
  if(m.cao)return e3cDragArm(e);
  if(m.tool)return false;
  const ids=Object.keys(s.pts),i=pointEcranProche(e,ids.map(k=>e3V(s.pts[k])),e3m()?24:10);if(i<0)return false;
  m.drag={id:ids[i],pid:e.pointerId,x:e.clientX,y:e.clientY,P0:s.pts[ids[i]].slice(),on:false};
  return true;
}
function e3DragMove(e){
  const m=e3Mode,g=m&&m.drag;if(!g||e.pointerId!==g.pid)return;
  const s=e3Cur();if(!s||!s.pts[g.id])return;
  if(!g.on){
    if(Math.hypot(e.clientX-g.x,e.clientY-g.y)<=6)return;
    g.on=true;g.fr=!!m.from&&e3Len(e3Sub(m.from,g.P0))<=E3_TOL;docPushUndo('déplacement d’un point 3D');
    e3StateOf(s);g.own=!!s.rels;e3RelsOwn(s);g.pts=JSON.stringify(s.pts);if(s.reps)g.all=e3rTout(s);
    if(g.cur){g.sans={pts:{},lines:[]};g.ns=true;}else g.sans={pts:{},lines:s.lines.filter(l=>l.a!==g.id&&l.b!==g.id&&!l.rep)};g.sans.lines.forEach(l=>{g.sans.pts[l.a]=s.pts[l.a];g.sans.pts[l.b]=s.pts[l.b];});
    s.lines.forEach(l=>{if(!l.rep)[l.a,l.b].forEach(k=>{if(k!==g.id&&!g.cur)g.sans.pts[k]=s.pts[k];});}); // une copie suit le trait glissé : pas d'accroche dessus
    e3Wipe(e3Hov);e3Hov=null;
    if(m.cao){g.pl=e3cPlanGlisse(e,s,g.cur||g.id);e3Say('Déplacement dans le plan « '+(E3_PL[g.pl]||'de la face')+' ».');}
  }
  const R=e3Ray(e,g.P0),T=e3Target(g.sans,R,Object.assign({from:g.P0,pl:g.pl||m.pl,ax:m.ax,noSnap:g.ns,libre:g.ns},g.ns?{}:e3cDehOpt(R)));if(!T.p)return;
  g.p=T.p;
  if(!e3Raf)e3Raf=requestAnimationFrame(()=>{e3Raf=0;if(m.drag===g)e3DragTo(s,g);sk3dRedessine();e3Refresh();});
}
function e3DragTo(s,g){ // le point va au plus près de la souris, les cotes et relations restent justes
  if(!g.p)return;const av=g.all&&e3rTout(s);s.pts=JSON.parse(g.pts);if(g.all)e3rRemet(s,g.all);
  if(g.cur)e3cDragCourbe(s,g.cur,g.P0,g.p);else e3DragPt(s,g.id,g.p);g.p=null;if(g.all&&!e3rSuit(s))e3rRemet(s,av);e3RefVals(s);
  if(g.fr)e3Mode.from=s.pts[g.id].slice();
}
function e3DragEnd(e){
  const m=e3Mode,g=m&&m.drag;if(!g||e.pointerId!==g.pid)return;
  if(!g.on){m.drag=null;return;}
  const s=e3Cur();if(!s||!s.pts[g.id]){m.drag=null;return;}
  e3DragTo(s,g);m.drag=null;
  const p0=JSON.parse(g.pts);
  if(Object.keys(p0).every(k=>s.pts[k]&&e3Len(e3Sub(p0[k],s.pts[k]))<1e-2)){ // rien n'a bougé : pas d'étape d'annulation
    s.pts=p0;if(g.all)e3rRemet(s,g.all);
    if(!g.own)delete s.rels;
    const top=docUndoStack[docUndoStack.length-1];if(top&&top.label==='déplacement d’un point 3D'){docUndoStack.pop();docBaseSync();docUndoUI();}
    e3Say(e3Len(s.pts[g.id])<=E3_TOL?'Ce point est sur l’origine : il ne bouge pas.':'Ce point est tenu par les cotes et relations : changez une cote, ou libérez la ligne dans le panneau.');
  }
  e3Weld(s);e3rSuit(s);e3RefVals(s);c3Dirty();sk3dRedessine();e3Refresh();renderTree();renderProps();
}
/* ── clavier ── */
function e3Stop(){ // clic droit, Échap : fin de la suite de lignes en cours ; false si rien n'était en cours
  const m=e3Mode;if(!m)return false;
  if(m.cao)return e3cStop();
  if(m.tool){if(m.pick.length){m.pick=[];e3Refresh();}else e3Tool(m.tool);return true;}
  if(m.selD){m.selD=null;e3Refresh();renderProps();return true;}
  if(m.len||m.ang||m.ax){m.len=m.ang='';m.ax=null;m.sg=0;e3Blur();e3Refresh();return true;}
  if(m.from||m.selL){m.from=m.selL=m.T=null;e3Blur();e3Refresh();renderProps();e3Say('Cliquez un autre point de départ, ou « Terminer » (Échap).');return true;}
  return false;
}
function e3Blur(){try{const a=document.activeElement;if(a&&e3Bar&&e3Bar.contains(a))a.blur();}catch(e){}}
function e3DelSel(){const m=e3Mode;if(m&&m.selD){e3DimDel(m.selD);return true;}if(m&&m.cao)return e3cDelSel();if(!m||!m.selL)return false;const id=m.selL;m.selL=null;e3Edit('suppression d’une ligne 3D',c=>{e3DelLine(c,id);return true;});
  const s=e3Cur();if(s&&m.from&&!e3PtAt(s,m.from)&&e3Len(m.from)>E3_TOL)m.from=null;e3Refresh();e3Say('🗑 Ligne effacée  —  Ctrl+Z pour annuler.');return true;}
function e3Key(e){
  const m=e3Mode;if(!m)return;
  if(e.ctrlKey||e.metaKey||e.altKey||document.querySelector('.mffDlgBg'))return;
  const t=e.target,mine=!!(e3Bar&&t&&e3Bar.contains(t)),inp=mine&&t.tagName==='INPUT';
  if(!mine&&t&&(/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)||t.isContentEditable))return;
  if(m.drag&&m.drag.on){e.preventDefault();e.stopPropagation();return;}
  const k=e.key,eat=()=>{e.preventDefault();e.stopImmediatePropagation();}; // D ouvrirait aussi la cote 3D de la pièce (92)
  if(k==='Escape'){eat();if(!e3Stop())e3Close();return;}
  if(m.cao&&!(mine&&!inp&&k==='Enter')&&e3cKey(e,inp,eat))return;
  if(k==='Enter'){if(mine&&!inp)return;eat();if(m.from&&(m.len||m.ang)){if(e3Put(e3Aim()))e3Blur();}return;}
  if(/^[xyz]$/i.test(k)&&!(inp&&/[a-z_]/i.test(t.value))){eat();e3SetAx(k.toLowerCase());return;}
  if(k==='Tab'&&m.from){eat();const L=e3Bar.querySelector('[data-v=len]'),A=e3Bar.querySelector('[data-v=ang]');(document.activeElement===L?A:L).focus();return;}
  if(inp)return;
  if(/^d$/i.test(k)){eat();e3Tool('dim');return;}
  if(k==='Delete'||k==='Backspace'){eat();e3DelSel();return;}
  if(m.from&&/^[0-9.,(+-]$/.test(k)){e3Bar.querySelector('[data-v=len]').focus();e.stopPropagation();} // le chiffre tapé entre dans le champ
}
(function(){
  if(typeof window==='undefined'||!window.addEventListener)return;
  window.addEventListener('keydown',e3Key,true);
  window.addEventListener('resize',()=>{if(e3Mode)e3BarSync();});
  window.addEventListener('pointermove',e3DragMove);
  window.addEventListener('pointerup',e3DragEnd);window.addEventListener('pointercancel',e3DragEnd);
  // une autre commande (fonction, bâti, espace FAO ou Plan) : le tracé se ferme d'abord, ses lignes sont gardées
  document.addEventListener('click',e=>{
    if(!e3Mode)return;
    const b=e.target&&e.target.closest&&e.target.closest('button,[data-ws]:not(body)');if(!b||(e3Bar&&e3Bar.contains(b))||(e3cRub&&e3cRub.contains(b)))return;
    if((b.id&&b.id!=='btnSketch3d'&&RC_FONCTIONS.indexOf(b.id)>=0)||(b.dataset&&b.dataset.ws))e3Close();
  },true);
})();
/* ── dessin ── */
function e3Wipe(g){
  if(!g)return;
  g.traverse(c=>{const i=TRIADS.indexOf(c);if(i>=0)TRIADS.splice(i,1);if(c.geometry)c.geometry.dispose();if(c.material)c.material.dispose();});
  if(g.parent)g.parent.remove(g);
}
function e3DrawAll(){ // appelé avec les esquisses à plat (30-marqueur-temps) : à chaque rejeu, et après une retouche
  const cur=e3Cur();
  e3List().forEach(s=>{
    if(s.visible===false&&s!==cur)return;
    const g=new THREE.Group();g.name='sk_'+s.id;
    const pl=f=>s.lines.filter(f).map(l=>[e3V(s.pts[l.a]),e3V(s.pts[l.b])]);
    let ext=0;Object.keys(s.pts).forEach(k=>{ext=Math.max(ext,...s.pts[k].map(Math.abs));});
    const t=Math.max(2,Math.min(20,ext/60));
    const st=s===cur?e3StateOf(s):null,libre=l=>!!st&&(st.free.has(l.a)||st.free.has(l.b)); // bleu : encore libre, comme à plat
    sk3dTraits(g,pl(l=>!l.aux&&!l.hinge&&!libre(l)),{col:skStrong3D(),larg:SK3D_FORT,fort:true});
    sk3dTraits(g,pl(l=>!l.aux&&!l.hinge&&libre(l)),{col:0x64d2ff,larg:SK3D_FORT,fort:true});
    sk3dTraits(g,pl(l=>l.hinge),{col:0xbf5af2,larg:SK3D_FORT,fort:true,tiret:t*2,vide:t*0.8});
    sk3dTraits(g,pl(l=>l.aux),{col:0xffd60a,larg:SK3D_AIDE,tiret:t,vide:t*0.8});
    if(s.cao)e3cDraw(g,s,st,t);
    scene.add(g);
  });
}
function e3Refresh(){ // points, ligne choisie, repère, barre : après chaque changement d'état
  const m=e3Mode,s=e3Cur();if(!s)return;if(!(m.drag&&m.drag.on))e3cDehVide();
  e3Wipe(e3Stat);e3Stat=new THREE.Group();e3Stat.name='e3Stat';
  const dot=(P,col,r)=>{const q=pointEcran(col,r,985);q.position.copy(e3V(P));e3Stat.add(q);};
  if(!e3PtAt(s,[0,0,0]))dot([0,0,0],0xff9f0a,5);
  const hid=s.cao?e3cCaches(s):null;Object.keys(s.pts).forEach(k=>{if(!hid||!hid.has(k))dot(s.pts[k],0x64d2ff,4);});
  m.pick=m.pick.filter(id=>s.pts[id]||e3cGet(s,id));if(m.selD&&!(s.dims||[]).some(d=>d.id===m.selD))m.selD=null;
  if(m.cao)e3cMontre(e3Stat,s,dot);else [m.selL].concat(m.pick).forEach(id=>{const l=id&&e3LineById(s,id);
    if(l)sk3dTraits(e3Stat,[[e3V(s.pts[l.a]),e3V(s.pts[l.b])]],{col:0xff9f0a,larg:{vu:5,cache:4}});else if(id&&s.pts[id])dot(s.pts[id],0xff9f0a,7);});
  e3DimsDraw(e3Stat,s);
  scene.add(e3Stat);
  if(!e3Tri){e3Tri=triadMake({name:'e3Triad',px:(axHelper&&axHelper.userData.px)||100,renderOrder:992});scene.add(e3Tri);scene.add(e3Tri.userData.planeGroup);}
  const bout=m.from||(m.cao&&m.clics[m.clics.length-1])||null;e3Tri.visible=e3Tri.userData.planeGroup.visible=!!bout;
  if(bout){e3Tri.position.copy(e3V(bout));e3Tri.userData.planeGroup.position.copy(e3Tri.position);}
  e3BarSync();e3HoverPaint();
}
function e3HoverPaint(){ // ligne en cours, accroche, étiquette près de la souris
  const m=e3Mode,s=e3Cur();if(!s)return;
  if(m.cao&&(m.outil!=='line'||m.con||m.face)){e3cHover();return;}
  e3Wipe(e3Hov);e3Hov=null;
  if(m.drag&&m.drag.on){if(e3Lab)e3Lab.style.display='none';return;}
  const typed=!!(m.len||m.ang),pl=m.ev?e3PlaneAt(m.ev):null;
  const dh=m.ev?e3DimHit(m.ev):null;let T=!dh&&(m.ev||typed)?e3Aim():null;
  const onPl=pl&&!(T&&T.kind==='pt');if(onPl&&!typed)T=null;
  if(m.tool&&T&&!/^(pt|mid|line)$/.test(T.kind))T=null; // outil Cote ou relation : seuls les points et les lignes comptent
  if(T&&T.p&&m.from&&e3Len(e3Sub(T.p,m.from))<=1e-3)T=null; // souris encore sur le départ
  m.T=T;
  Object.keys(e3Tri.userData.planes).forEach(p=>{e3Tri.userData.planes[p].material.opacity=p===m.pl&&!m.ax?0.75:onPl&&p===pl?0.55:0.2;});
  let txt='';
  if(T&&T.p){
    e3Hov=new THREE.Group();e3Hov.name='e3Hov';
    const snap=T.nom||{pt:'point',mid:'milieu',line:'sur la ligne',align:'aligné'}[T.kind]||'';
    if(T.tr)sk3dTraits(e3Hov,[T.tr.L.map(e3V)],{col:0x30d158,larg:{vu:3,cache:2.5}});
    const q=pointEcran(snap&&T.kind!=='align'?0x30d158:0xffffff,snap?6:4,988);q.position.copy(e3V(T.p));e3Hov.add(q);
    if(m.from){
      sk3dTraits(e3Hov,[[e3V(m.from),e3V(T.p)]],{col:T.ax?E3_COL[T.ax]:0xff9f0a,larg:{vu:3,cache:3}});
      const D=e3Dir(m.pl,m.from,T.p);
      txt=e3F(D.len)+' mm'+(T.ax?' · axe '+T.ax.toUpperCase():' · '+e3F(D.ang)+'°');
      e3Bar.querySelector('[data-v=len]').placeholder=e3F(D.len);e3Bar.querySelector('[data-v=ang]').placeholder=e3F(D.ang);
    }
    if(T.kind==='align'&&T.ref)sk3dTraits(e3Hov,[[e3V(T.ref),e3V(T.p)]],{col:0x8e8e93,larg:{vu:1.5,cache:1.5},tiret:8,vide:6});
    if(snap)txt+=(txt?' · ':'')+snap;
    scene.add(e3Hov);
  }else if(onPl)txt='Plan « '+E3_PL[pl]+' »';
  else if(T&&T.err)txt=T.err;
  if(dh)txt=dh._tip;
  if(e3Lab){e3Lab.textContent=txt;e3Lab.style.display=txt&&m.ev?'block':'none';if(m.ev){e3Lab.style.left=m.ev.clientX+16+'px';e3Lab.style.top=m.ev.clientY+(e3m()?-64:18)+'px';}}
  try{renderer.domElement.style.cursor=dh||onPl||(!m.from&&T&&T.kind&&T.kind!=='free')?'pointer':'crosshair';}catch(e){}
  viewWake();
}
/* ── barre de saisie, panneau ── */
function e3Css(){
  if(document.getElementById('e3Css'))return;
  const st=document.createElement('style');st.id='e3Css';
  st.textContent='#e3Bar{position:fixed;z-index:60;background:var(--panel,#1e1e1e);color:var(--text,#eee);border:1px solid var(--border,#444);border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.35);font-size:.8rem}'+
    '#e3Bar{display:flex;flex-wrap:wrap;gap:5px;align-items:center;padding:6px 10px}#e3Bar .sep{width:1px;height:18px;background:var(--border,#444);margin:0 3px}'+
    '#e3Bar button{padding:3px 9px;font-size:.78rem}#e3Bar button[aria-pressed=true]{background:var(--accent,#0a84ff);color:#fff}'+
    '#e3Bar label{display:flex;align-items:center;gap:5px}#e3Bar input{background:var(--bg,#111);color:inherit;border:1px solid var(--border,#444);border-radius:6px;width:74px;padding:3px 6px;font-size:.8rem;text-align:right}'+
    '#e3Lab{position:fixed;z-index:61;pointer-events:none;background:rgba(20,20,22,.88);color:#fff;border-radius:6px;padding:3px 7px;font-size:.76rem;max-width:280px}'+
    '#e3Dims{position:fixed;left:0;top:0;z-index:6;pointer-events:none}#e3Dims .e3Dim{position:fixed;left:0;top:0;white-space:nowrap;background:rgba(20,20,22,.88);color:#fff;border-radius:5px;padding:1px 6px;font-size:.76rem;user-select:none;touch-action:none}'+
    '#e3Dims.off .e3Dim{opacity:.55}#e3Dims .ref{color:#b0b0b6}#e3Dims .on{outline:2px solid #ff9f0a}#e3Dims .err{outline:2px solid #ff453a}'+
    '#e3DimInp{position:fixed;left:0;top:0;z-index:62;width:120px;text-align:center;background:#1e1e1e;color:#fff;border:1.5px solid #0a84ff;border-radius:5px;padding:3px 6px;font-size:.82rem}';
  document.head.appendChild(st);
}
function e3BarMake(){
  e3Css();
  const b=e3Bar=document.createElement('div');b.id='e3Bar';
  const cao=e3cOn();if(e3m())e3mBar(b);if(cao)e3cBarMake(b);
  const btn=(a,v,t,tip)=>'<button type="button" data-a="'+a+'" data-k="'+v+'" title="'+tip+'">'+t+'</button>';
  if(!e3m()&&!cao)b.innerHTML='<b>Esquisse 3D</b><span class="sep"></span>'+
    Object.keys(E3_PL).map(k=>btn('pl',k,E3_PL[k],'Plan des points suivants (aussi sur le petit repère)')).join('')+'<span class="sep"></span>'+
    ['x','y','z'].map(k=>btn('ax',k,k.toUpperCase(),'Le long de l’axe '+k.toUpperCase()+' (touche '+k.toUpperCase()+')')).join('')+'<span class="sep"></span>'+
    '<label>Longueur <input data-v="len" inputmode="decimal" autocomplete="off" title="Longueur en mm, puis Entrée"></label><label>Angle <input data-v="ang" inputmode="decimal" autocomplete="off" title="Angle dans le plan choisi, en degrés"></label><span class="sep"></span>'+
    btn('aux','','Construction','Trait de construction : repère de tracé, sans profilé')+btn('hinge','','Charnière','Charnière d’une porte : une droite entre le montant fixe et celui de la porte')+'<span class="sep"></span>'+
    btn('tool','dim','Cote','Cote : deux points, une ligne ou deux lignes (touche D)')+btn('tool','par','∥','Parallèle : la seconde ligne suit la première')+btn('tool','perp','⊥','Perpendiculaire : la seconde ligne suit la première')+btn('tool','eq','=','Même longueur : la seconde ligne suit la première')+'<span class="sep"></span>'+'<button type="button" class="primary" data-a="fin" title="Fermer l’esquisse 3D (Échap)">✔ Terminer</button>';
  b.addEventListener('click',e=>{
    const q=e.target.closest('button'),m=e3Mode;if(!q||!m)return;
    const a=q.dataset.a;if(!a)return;q.blur();
    if(m.cao&&e3cAct(a,q.dataset.k))return;
    if(a==='pl')e3SetPl(q.dataset.k);else if(a==='ax')e3SetAx(q.dataset.k);else if(a==='aux'||a==='hinge')e3Kind(a==='aux'?true:'h');else if(a==='tool')e3Tool(q.dataset.k);else if(a==='fin')e3Close();else e3mAct(a,q.dataset.k);
  });
  b.querySelectorAll('input').forEach(i=>{i._parFx=1;i.oninput=()=>{const m=e3Mode;if(!m)return;m[i.dataset.v]=i.value;if(i.dataset.v==='ang'&&i.value)m.ax=null;if(!m.from&&!m.cao&&i.value)e3Say('Cliquez d’abord le point de départ.');e3BarSync();e3HoverPaint();};});
  document.body.appendChild(b);
  e3Lab=document.createElement('div');e3Lab.id='e3Lab';e3Lab.style.display='none';document.body.appendChild(e3Lab);
}
function e3Kind(k){ // nature des lignes suivantes : profilé, construction (true), charnière ('h')
  const m=e3Mode;m.aux=m.aux===k?false:k;e3BarSync();
  if(m.aux==='h')e3Say('Charnière : tracez une droite le long du montant fixe, du côté de la porte. Sa distance exacte n’a pas d’importance : le bâti la calcule d’après la charnière.');
}
function e3BarSync(){
  const m=e3Mode,b=e3Bar;if(!m||!b)return;
  if(m.cao)e3cBarSync();
  b.querySelectorAll('button[data-a]').forEach(q=>{const a=q.dataset.a,on=a==='pl'?q.dataset.k===m.pl&&!m.ax:a==='ax'?q.dataset.k===m.ax:a==='tool'?q.dataset.k===m.tool:a==='aux'?m.aux===true:a==='hinge'&&m.aux==='h';q.setAttribute('aria-pressed',on?'true':'false');});
  b.querySelectorAll('input').forEach(i=>{if(!i.dataset.v)return;if(i.value!==m[i.dataset.v])i.value=m[i.dataset.v];if(!m.from)i.placeholder='';});
  if(e3m()){e3mSync();return;}
  // sous les boutons de vue, entre l'arbre et le panneau ; sur deux rangées si la place manque
  const r=renderer.domElement.getBoundingClientRect(),q=id=>{const e=document.getElementById(id),c=e&&e.getBoundingClientRect();return c&&c.width>40&&c.height>40?c:null;};
  let g=r.left+10,d=r.right-10;const A=q('treeOverlay'),P=q('propsWrap');
  if(A&&A.right<r.left+r.width*0.45)g=Math.max(g,A.right+10);
  if(P&&P.left>r.left+r.width*0.55)d=Math.min(d,P.left-10);
  if(d-g<320){g=r.left+10;d=r.right-10;}
  b.style.left=g+'px';b.style.maxWidth=d-g+'px';b.style.left=g+Math.max(0,(d-g-b.offsetWidth)/2)+'px';b.style.top=r.top+(e3cOn()&&b.getBoundingClientRect().right>r.right-420?100:56)+'px'; // barre large du mode CAO : sous le cube de vue
}
function e3RenderProps(p){
  const id=e3Mode?e3Mode.id:sel.id,s=e3Get(id);if(!s)return;
  const mk=(tag,cls,txt)=>{const d=document.createElement(tag);if(cls)d.className=cls;if(txt!=null)d.textContent=txt;return d;};
  const note=t=>p.appendChild(mk('div','pnl-note',e3mTxt(t)));
  const row=(lab,c)=>{const r=mk('div','pnl-row');r.appendChild(mk('label',null,lab));r.appendChild(c);p.appendChild(r);};
  const btns=list=>{const d=mk('div','pnl-btns');list.forEach(([t,fn,cls])=>{const b=mk('button',cls||null,t);b.onclick=fn;d.appendChild(b);});p.appendChild(d);};
  const chk=(v,fn)=>{const c=document.createElement('input');c.type='checkbox';c.checked=v;c.onchange=()=>fn(c.checked);return c;};
  const n=s.lines.filter(l=>!l.aux&&!l.hinge).length,nh=s.lines.filter(l=>l.hinge).length,tot=s.lines.reduce((t,l)=>t+(l.aux||l.hinge?0:e3LineLen(s,l)),0);
  p.appendChild(mk('div','pnl-h','✏️ '+s.name));
  if(s.cao){
    note(e3cCompte(s)+' · '+e3F(e3cTraits(s).reduce((t,e)=>t+(e.t==='text'?0:e3cLen(s,e)),0))+' mm');
    if(e3Mode){e3cPanel(p,s,mk,note,btns,row);return;}
    btns([['✏️ Modifier',()=>e3Open(id)],['▦ Bâti en profilés',()=>batDlg()],['🗑 Supprimer',()=>e3Delete([id]),'danger']]);row('Visible',chk(s.visible!==false,()=>e3Eye(id)));return;
  }
  note(n+' ligne'+(n>1?'s':'')+' · '+e3F(tot/1000)+' m'+(nh?' · '+nh+' charnière'+(nh>1?'s':''):'')+(s.lines.length>n+nh?' · '+(s.lines.length-n-nh)+' de construction':''));
  if(!e3Mode){
    btns([['✏️ Modifier',()=>e3Open(id)],['▦ Bâti en profilés',()=>batDlg()],...(batList(batOwner()).length?[['🚪 Portes et vitres',()=>batOuvDlg()],['▬ Plateau',()=>batPlaDlg()]]:[]),['🗑 Supprimer',()=>e3Delete([id]),'danger']]);
    row('Visible',chk(s.visible!==false,()=>e3Eye(id)));
    return;
  }
  if(e3PanelTools(p,s,mk,note,btns))return;
  const l=s.lines.find(q=>q.id===e3Mode.selL);
  if(!l){note('Départ : l’origine ou un point déjà tracé. Puis un clic, ou une longueur, Tab, un angle, Entrée.');note('Un point se glisse dans le plan choisi. Un clic sur une ligne la choisit. D : poser une cote.');return;}
  p.appendChild(mk('div','pnl-h','Ligne choisie'));
  const i=document.createElement('input');i.type='text';i.inputMode='decimal';i.value=e3F(e3LineLen(s,l));
  i.onchange=()=>{const v=e3Val(i.value);
    if(v===null||Number.isNaN(v)||!e3Edit('longueur d’une ligne 3D',c=>e3SetLen(c,l.id,v))){e3Say('Longueur refusée : '+i.value);renderProps();return;}
    e3Refresh();e3Say('Ligne : '+e3F(v)+' mm.');};
  row('Longueur (mm)',i);
  row('Construction',chk(!!l.aux,v=>{e3Edit('trait de construction',c=>{const q=c.lines.find(x=>x.id===l.id);if(v){q.aux=true;delete q.hinge;}else delete q.aux;return true;});e3Refresh();}));
  row('Charnière de porte',chk(!!l.hinge,v=>{e3Edit('droite charnière',c=>{const q=c.lines.find(x=>x.id===l.id);if(v){q.hinge=true;delete q.aux;}else delete q.hinge;return true;});e3Refresh();}));
  e3PanelRels(p,s,l,mk);
  btns([['🗑 Effacer la ligne',()=>e3DelSel(),'danger']]);
}
