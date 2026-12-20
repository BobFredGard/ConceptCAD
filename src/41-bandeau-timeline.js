/* ---------- bandeau de timeline façon Fusion 360 (bas de la vue 3D, espace CAO) ----------
   Une icône par étape, dans l'ordre du fil : fonctions (doc.features, instances de répétition
   repliées dans leur répétition), esquisses (juste avant leur fonction consommatrice, sinon
   à leur place de création sk.at), géométrie de construction (après sa fonction d'ancrage `at`, cf. cgPos).
   Survol = nom · clic = sélection (même `sel` que l'arbre) · double-clic = édition ·
   ⏱ marqueur glissable entre deux étapes (tlSetPtr : au-delà = grisé, comme tlLocked) ·
   glisser une fonction = la réordonner dans son corps (crans featMoveRaw : mêmes règles que ▲▼) ;
   glisser une esquisse consommée = glisser sa fonction (elles bougent ensemble, V0.99.39).
   Remplace l'ancien panneau #timeline (puces) : renderTimeline() est appelé en fin de
   renderTree, donc à chaque rejeu et à chaque changement de sélection. Visibilité par CSS :
   interface moderne, espace CAO, hors édition d'esquisse (body.mf-sk). */
let tlbEl=null,tlbDrag=null,tlbNoClick=false;
let tlbMoveBout=false; // dernier tlbMoveTo : aucun cran possible (seule de son corps dans ce sens)
(function(){
  try{
    const st=document.createElement('style');st.id='tlbCss';
    st.textContent=
      '#mfTl{display:none;position:absolute;left:12px;right:12px;bottom:10px;z-index:22;align-items:center;gap:6px;padding:4px 6px;'+
        'background:var(--surface);border:1px solid var(--border);border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.28);'+
        'backdrop-filter:blur(8px);user-select:none;-webkit-user-select:none;color:var(--text);font-size:.8rem}'+
      'body.ui-modern[data-ws="cao"]:not(.mf-sk) #mfTl{display:flex}'+
      'body.ui-modern[data-ws="cao"]:not(.mf-sk) #treeOverlay{max-height:calc(100% - 108px)}'+ // l'arbre s'arrête au-dessus du bandeau
      '#mfTl .tlbC{display:flex;gap:1px;flex:none}'+
      '#mfTl .tlbC button{padding:2px 5px;min-width:22px;font-size:.72rem;line-height:1.2;background:none;border:1px solid transparent;border-radius:6px;color:var(--text)}'+
      '#mfTl .tlbC button:hover{border-color:var(--border);color:var(--primary)}'+
      '#mfTl .tlbK{flex:none;display:flex;align-items:center;gap:3px;font-size:.72rem;color:var(--muted);white-space:nowrap}'+
      '#mfTl .tlbK select{max-width:150px;font-size:.72rem;padding:1px 2px;background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:6px}'+
      '#mfTl .tlbR{display:flex;align-items:center;gap:3px;flex:1;min-width:0;overflow-x:auto;overflow-y:hidden;padding:5px 4px 3px;scrollbar-width:none}'+
      '#mfTl .tlbR::-webkit-scrollbar{display:none}'+
      // V0.23.26 : barre de défilement fondue sur le bandeau (fine, translucide, au survol), posée
      // dans la marge sous les icônes : elle ne couvre aucune étape, les clics passent
      '#mfTl .tlbB{position:absolute;bottom:2px;height:4px;border-radius:2px;background:var(--muted);opacity:0;transition:opacity .2s;cursor:ew-resize;display:none}'+
      '#mfTl .tlbB.on{display:block}#mfTl:hover .tlbB.on{opacity:.35}#mfTl .tlbB.on:hover,#mfTl .tlbB.drag{opacity:.75!important}'+
      '#mfTl .tlbS{flex:none;position:relative;display:flex;align-items:center;justify-content:center;min-width:34px;height:32px;padding:0 4px;box-sizing:border-box;'+
        'border-radius:7px;border:1px solid var(--border);background:rgba(127,127,127,.1);cursor:pointer;font-size:.95rem;line-height:1;white-space:nowrap}'+
      '#mfTl .tlbS.sk{background:rgba(255,159,10,.13)}'+
      '#mfTl .tlbS.cg{background:rgba(255,214,10,.1);border-style:dashed}'+
      '#mfTl .tlbS:hover{border-color:var(--primary)}'+
      '#mfTl .tlbS.sel{background:var(--primary);border-color:var(--primary);color:#fff}'+
      '#mfTl .tlbS.hid{opacity:.6}'+
      '#mfTl .tlbS.off{opacity:.32;filter:grayscale(1)}'+
      '#mfTl .tlbS.warn{border-color:#ff453a;box-shadow:inset 0 0 0 1px #ff453a}'+
      '#mfTl .tlbS .w{position:absolute;top:-5px;right:-5px;line-height:1;font-size:.74rem;color:#ff453a;text-shadow:0 0 2px var(--bg)}'+
      '#mfTl .tlbS.drag{opacity:.35}'+
      // V0.99.39 : fonctions d'une répétition entourées de vert ; pendant le choix, les candidates en pointillé
      // V0.99.64 : choisies = fond vert plein + coche ✓ (le pointillé des candidates ne les écrase plus) ;
      // pendant le choix, ce qui ne peut pas être répété est estompé
      '#mfTl .tlbS.rcand{border:1px dashed rgba(48,209,88,.85);background:transparent;cursor:copy}'+
      '#mfTl .tlbS.rsrc,#mfTl .tlbS.rsrc.rcand{border:2px solid #30d158;background:rgba(48,209,88,.28);box-shadow:0 0 0 2px rgba(48,209,88,.35)}'+
      '#mfTl .tlbS.rsrc.rcand{cursor:alias}'+
      '#mfTl .tlbS.rsrc::after{content:"✓";position:absolute;bottom:-6px;right:-5px;width:13px;height:13px;border-radius:50%;background:#30d158;color:#fff;font-size:.62rem;font-weight:700;line-height:13px;text-align:center}'+
      '#mfTl .tlbS.rsrc.sel{background:var(--primary)}'+
      '#mfTl .tlbS.rno{opacity:.35}'+
      '#mfTl .tlbM{flex:none;position:relative;width:5px;height:30px;margin:0 2px;border-radius:3px;background:var(--warn);cursor:ew-resize}'+
      '#mfTl .tlbM::before{content:"";position:absolute;left:-4px;top:-4px;border:6.5px solid transparent;border-top-color:var(--warn);border-bottom:none}'+
      '#mfTl .tlbM.on{box-shadow:0 0 0 3px var(--glow)}'+
      '#mfTl .tlbD{flex:none;width:3px;height:30px;border-radius:2px;background:var(--primary)}'+
      '#mfTl .tlbE{color:var(--muted);font-size:.72rem;padding:0 6px;white-space:nowrap}'+
      '#mfTl .tlbN{flex:none;color:var(--muted);font-size:.68rem;white-space:nowrap;padding:0 2px}';
    (document.head||document.body||document.documentElement).appendChild(st);
  }catch(e){}
})();
function tlbSteps(){
  // Étapes du fil, triées par clé : 4·i+2 pour la fonction i, 4·i+1 pour l'esquisse qu'elle
  // consomme, 4·p+3 pour ce qui vient après la fonction p (construction ancrée, esquisse non
  // consommée ; p = -1 : en tête), 4·n pour une esquisse libre de fichier ancien (fin du fil). Marqueur avant la
  // fonction m = clé 4·m : tout ce qui est au-delà est hors rejeu (off).
  const F=doc.features||[],S=[],m=tlIdx();
  const at=id=>F.findIndex(f=>f.id===id);
  const warnF=f=>!!((f._m&&f._m.m<f._m.t)||f._err||f._thin||f._adj||(f._perdues&&f._perdues.length));
  F.forEach((f,i)=>{if(!f.repeatId)S.push({kind:'feature',id:f.id,o:f,key:4*i+2,sub:0,warn:warnF(f)});});
  const cgKey={};
  (doc.cgeo||[]).filter(cgValid).forEach((c,k)=>{
    const key=4*cgPos(c)+3;cgKey[c.id]=key;
    S.push({kind:'cg',id:c.id,o:c,key,sub:k,warn:c.st==='warn'});
  });
  (doc.sketches||[]).forEach((sk,k)=>{
    if(skIsRepCopy(sk))return; // copie d'une répétition : comme ses fonctions d'instance, hors du fil
    const h=tlHostFeatureOfSketch(sk);let key;
    if(h&&skUsedBy(h,sk.id))key=4*at(h.id)+1;                                  // consommée : juste avant sa fonction
    else{
      // pas encore consommée : à sa place de création (sk.at), jamais avant ce qui la porte
      const support=sk.plane==='CG'&&sk.cg&&cgKey[sk.cg.id]!=null?cgKey[sk.cg.id]:(h?4*at(h.id)+3:null);
      if(sk.at!==undefined)key=Math.max(support==null?-1:support,4*cgPos(sk)+3);
      else key=support==null?4*F.length:support;                                 // fichier ancien : place inconnue
    }
    S.push({kind:'sketch',id:sk.id,o:sk,key,sub:1e6+k,warn:!!lpResume(sk)}); // face ou arête perdue : double-clic = fenêtre des liens perdus (50-esquisse-97)
  });
  e3Vues().forEach((s,k)=>S.push({kind:'sketch3d',id:s.id,o:s,key:swE3User(s.id)?4*at(swE3User(s.id).id)+1:4*cgPos(s)+3,sub:2e6+k,warn:false})); // esquisses 3D (54)
  S.sort((a,b)=>(a.key-b.key)||(a.sub-b.sub));
  S.forEach(s=>{s.off=m>=0&&s.key>4*m;});
  return S;
}
function tlbMarkGap(S){
  // Interstice du marqueur : avant la première étape hors rejeu (S.length = fin, pas de marqueur)
  const i=S.findIndex(s=>s.off);return i<0?S.length:i;
}
function tlbGapFeature(S,g,skip){
  // Fonction qui suit l'interstice g (avant laquelle se pose le marqueur), null = fin du fil
  for(let i=g;i<S.length;i++)if(S[i].kind==='feature'&&S[i].id!==skip)return S[i].o;
  return null;
}
function tlbGapBefore(S,g,skip){
  // Fonction qui précède l'interstice g, null = tête du fil
  for(let i=Math.min(g,S.length)-1;i>=0;i--)if(S[i].kind==='feature'&&S[i].id!==skip)return S[i].o;
  return null;
}
function tlbSetMark(f){
  // Pose le marqueur avant la fonction f (null = rejouer tout) puis rejoue
  const id=f?f.id:null;
  if(id===(tlIdx()<0?null:tlMark))return false;
  tlSetPtr(f);markDirty();rebuildEdit();renderTree();renderProps();
  return true;
}
function tlbStep(dir){
  // ⏮ ◀ ▶ ⏭ : le marqueur saute d'une fonction de premier niveau (jamais dans un bloc de répétition)
  const F=doc.features||[],T=F.filter(f=>!f.repeatId);
  if(!T.length)return false;
  if(dir===-2)return tlbSetMark(T[0]);
  if(dir===2)return tlbSetMark(null);
  const m=tlIdx(),cur=m<0?T.length:T.findIndex(f=>F.indexOf(f)>=m);
  const k=Math.max(0,Math.min(T.length,(cur<0?T.length:cur)+dir));
  return tlbSetMark(k>=T.length?null:T[k]);
}
function tlbMoveTo(id,g,S){
  // Glisser-déposer : la fonction (ou le bloc de répétition) va dans l'interstice g, par crans
  // featMoveRaw sur une copie — même corps, blocs entiers. On s'arrête au dernier cran qui ne
  // dépasse pas la cible (fonction qui suit l'interstice en descendant, celle qui le précède en
  // montant). Une seule étape d'annulation, un seul rejeu. Retourne true si l'ordre a changé.
  S=S||tlbSteps();
  featMoveWhy=null;
  const f=(doc.features||[]).find(x=>x.id===id);
  const si=S.findIndex(s=>s.kind==='feature'&&s.id===id);
  if(!f||f.repeatId||si<0)return false;
  let A=doc.features.slice(),refus=null;
  // V0.99.39 : le cran est d'abord fait SANS contrôle d'antériorité pour savoir s'il dépasse la
  // cible ; seul un cran gardé est contrôlé. Avant, le cran « de trop » (au-delà de la dépose)
  // était contrôlé en premier : si la fonction suivante dépendait de celle glissée (répétition,
  // congé, face portant une esquisse), tout le déplacement était refusé, même vers une place permise.
  tlbMoveBout=false;
  const cran=(dir,over)=>{
    for(let n=0;n<A.length;n++){
      const B=A.slice();
      if(!featMoveStep(B,id,dir)){if(!n)tlbMoveBout=true;break;} // bout du corps
      if(over(B))break;                          // dépasserait la dépose : on s'arrête ici
      const C=A.slice();
      if(!featMoveRaw(C,id,dir)){refus=featMoveWhy;break;}
      A=C;
    }
  };
  if(g>si){ // vers la droite : avant T (null = fin du fil)
    const T=tlbGapFeature(S,g,id);
    cran(1,B=>!!T&&B.indexOf(f)>B.indexOf(T));
  }else if(g<si){ // vers la gauche : après P (null = tête du fil)
    const P=tlbGapBefore(S,g,id);
    cran(-1,B=>!!P&&B.indexOf(f)<B.indexOf(P));
  }
  // un cran refusé (antériorité, 43) annule tout le déplacement : pas d'arrêt à mi-chemin
  if(refus){try{faceEl.textContent='⛔ Déplacement refusé : '+refus;}catch(e){}return false;}
  if(A.every((x,i)=>x===doc.features[i]))return false;
  featMoveApply(A,'déplacement de « '+f.name+' »',id);
  return true;
}
// V0.7.6 : les icônes du RUBAN (SVG, 97-interface-moderne) au lieu de caractères — la même image
// que la commande qui a créé l'étape ; vert = ajout de matière, rouge + « − » = enlèvement
const TLB_COL={add:'#30d158',cut:'#ff453a',sk:'#ff9f0a',mod:'#64d2ff',rep:'#bf5af2',cg:'#ffd60a'};
function tlbSvgKey(s){
  const f=s.o;
  if(s.kind==='sketch')return ['sketch','sk'];
  if(s.kind==='sketch3d')return ['sketch3d','sk'];
  if(s.kind==='cg')return [{plane:'cgPlane',axis:'cgAxis',point:'cgPoint',frame:'cgFrame'}[f.kind]||'cgPlane','cg'];
  const cut=(f.op||'add')==='cut';
  switch(f.type){
    case 'extrude':return ['extrude',cut?'cut':'add',cut];
    case 'revolve':return ['revolve',cut?'cut':'add',cut];
    case 'loft':return ['loft',cut?'cut':'add',cut];
    case 'maille':return ['maille',cut?'cut':'add',cut];
    case 'sweep':return ['sweep',cut?'cut':'add',cut];
    case 'hole':return ['hole','cut'];
    case 'xthread':return ['thread','mod'];
    case 'gear':return ['gear','add'];
    case 'xfillet':{let k='';try{k=xKindOf(f);}catch(e){}return [/cham/i.test(k)?'chamfer':'fillet','mod'];}
    case 'fillet':return ['fillet','mod'];
    case 'repeat':return ['pattern','rep'];
    case 'combine':return ['combine',f.mode==='cut'?'cut':'mod',f.mode==='cut'];
    case 'xmove':case 'xdelface':return ['face','mod'];
    case 'xdraft':return ['draft','mod'];
    case 'xshell':return f.kind==='tole'?['tole','mod']:['shell','cut'];
    case 'xsplit':return ['split','mod'];
    case 'bmove':return ['move','mod'];
    case 'bremove':return ['body','cut',true];
    case 'bscale':return ['scale','mod'];
    case 'bcopy':return [s.o&&(s.o.mode==='mirror1'||s.o.mode==='mirror2')?'mirror':'copy','add'];
    case 'bmirror':return ['mirror','mod'];
    case 'import':return ['import','mod'];
  }
  return null;
}
function tlbIcon(s){
  let k=null;try{k=tlbSvgKey(s);}catch(e){k=null;}
  const svg=k&&typeof mfI==='function'?mfI(k[0],22):null;
  if(svg){
    const col=tlbIsSel(s)?'':'color:'+TLB_COL[k[1]]+';';
    return '<span class="tlbI" style="'+col+'display:inline-flex;position:relative">'+svg+
      (k[2]?'<b style="position:absolute;right:-4px;bottom:-5px;font-size:12px;line-height:1;font-weight:900">−</b>':'')+'</span>';
  }
  if(s.kind==='feature')return featIconOf(s.o);
  if(s.kind==='sketch'||s.kind==='sketch3d')return '✏️';
  return (CG_KINDS[s.o.kind]||{ic:'◇'}).ic;
}
function tlbName(s){
  if(s.kind==='feature')return s.o.name+(s.o.type==='repeat'?' · '+(doc.features||[]).filter(k=>k.repeatId===s.o.id).length+' instance(s)':'');
  if(s.kind==='sketch')return s.o.name+' · esquisse';
  if(s.kind==='sketch3d')return s.o.name+' · '+e3Txt(s.o);
  try{return cgLabel(s.o);}catch(e){return s.o.name||'Construction';}
}
function tlbIsSel(s){
  if(s.kind==='feature')return (sel.kind==='feature'&&sel.id===s.id)||treeSel.indexOf(s.id)>=0;
  return (sel.kind===s.kind&&sel.id===s.id)||treeSel.indexOf(s.id)>=0;
}
function tlbClick(s,ev){
  if(tlbNoClick){tlbNoClick=false;return;}
  // V0.99.39 : choix des fonctions d'une répétition (40-20) — clic = ajouter / retirer ;
  // une esquisse vaut sa fonction. Clic sur la répétition éditée : fin du choix, sélection normale.
  if(s.kind!=='cg'&&repPickActive()){
    const P=repPickActive(),f=tlbDragFeatOf(s);
    if(P.rp&&f&&f.id===P.rp.id){P.on=false;renderTree();renderProps();return;}
    if(f&&repPickToggle(f.id))return;
    if(!f){try{faceEl.textContent='Cette esquisse n’est utilisée par aucune fonction : rien à répéter.';}catch(e){}return;}
  }
  if(s.kind==='cg'){
    if(cgTreePick({k:'cg',id:s.id}))return; // saisie de construction en cours : référence
    sel={kind:'cg',id:s.id};treeSel=[];renderTree();renderProps();try{cgDraw();}catch(e){}
    return;
  }
  if(s.kind==='feature'&&treeSelClick('feature',s.id,ev))return;
  if(s.kind==='feature'&&ghostHide===s.id)ghostHide=null;
  treeSel=s.kind==='feature'?[s.id]:[];
  sel={kind:s.kind,id:s.id};
  renderTree();renderProps();refreshParts();
}
function tlbDbl(s){
  // Double-clic = édition : esquisse, congé/chanfrein exact, dépouille, coque, construction
  if(s.kind==='sketch'){if(lpResume(s.o))lpOuvrir(s.id);else openSketch(s.id);return;} // V0.99.82 : liens perdus → leur fenêtre (50-esquisse-97)
  if(s.kind==='cg'){if(!cgMode)cgEdit(s.id);return;}
  if(s.kind==='sketch3d'){e3Open(s.id);return;}
  const f=s.o;
  sel={kind:'feature',id:f.id};treeSel=[];
  if(f.type==='xfillet')enterExactFilletMode(f);
  else if(f.type==='xdraft')enterDraftMode(f);
  else if(f.type==='xshell'||f.type==='xdelface')enterCoqueMode(f);
  else if(f.type==='xmove')enterMoveFaceMode(f); // faces perdues : « 🎯 Remplacer » prêt (85)
  else if(f.type==='xsplit')enterSplitMode(f);
  else{renderTree();renderProps();}
}
function tlbBodyChoices(){
  // Sélecteur « Corps actif » : les corps du document, avec ce qui empêche ou fausse le choix
  const i=tlIdx();
  return (doc.bodies||[]).map(e=>{
    let ne=true,retire=false;
    try{ne=bodyBornAt(e.id,i);retire=bodyRemovedAt(e.id,i);}catch(err){}
    const masque=!!(doc.bodyVis&&doc.bodyVis[e.id]===false);
    return {id:e.id,off:!ne||retire,label:(e.name||e.id)+(!ne?' (pas encore créé)':(retire?' (retiré)':(masque?' (masqué)':'')))};
  });
}
function tlbBodyPick(id){
  // Mêmes règles que le clic sur un corps dans l'arbre (tlActivateBody) ; refus : son message reste
  if(!tlActivateBody(id)){renderTimeline();return false;}
  const e=(doc.bodies||[]).find(x=>x.id===id);
  renderTree();renderProps();refreshParts();
  try{faceEl.textContent='« '+((e&&e.name)||id)+' » ACTIF : les nouvelles fonctions naîtront dedans.';}catch(err){}
  return true;
}
function tlbBodySync(h){
  // Visible dès qu'il y a un vrai choix ; la liste n'est refaite que si elle a changé (menu ouvert)
  const L=tlbBodyChoices(),key=JSON.stringify(L),s=h._body;
  h._bodyWrap.style.display=L.length>1?'':'none';
  if(key!==h._bodyKey){
    h._bodyKey=key;s.innerHTML='';
    L.forEach(c=>{const o=document.createElement('option');o.value=c.id;o.textContent=c.label;o.disabled=c.off;s.appendChild(o);});
  }
  s.value=doc.activeBody||'';
}
function tlbHost(){
  if(tlbEl)return tlbEl;
  const vp=$('vpwrap');if(!vp)return null;
  const d=document.createElement('div');d.id='mfTl';
  const C=document.createElement('div');C.className='tlbC';
  [['⏮',-2,'Marqueur au début du fil'],['◀',-1,'Marqueur une fonction plus tôt'],['▶',1,'Marqueur une fonction plus tard'],['⏭',2,'Marqueur en fin de fil (tout rejouer)']].forEach(([t,k,h])=>{
    const b=document.createElement('button');b.textContent=t;b.title=h;b.onclick=()=>tlbStep(k);C.appendChild(b);
  });
  {const b=document.createElement('button');b.textContent='🎬';b.title='Film de construction : rejouer l’historique en plein écran, une fonction à la fois (98-film)';b.onclick=()=>{try{filmPlay();}catch(e){}};C.appendChild(b);}
  const K=document.createElement('label');K.className='tlbK';K.title='Corps actif : les nouvelles fonctions naîtront dedans';
  K.appendChild(document.createTextNode('🧱 Corps actif'));
  const KS=document.createElement('select');KS.onchange=()=>tlbBodyPick(KS.value);K.appendChild(KS);
  const R=document.createElement('div');R.className='tlbR';
  const N=document.createElement('span');N.className='tlbN';
  const B=document.createElement('div');B.className='tlbB';
  d._body=KS;d._bodyWrap=K;d._bodyKey='';
  d.appendChild(C);d.appendChild(K);d.appendChild(R);d.appendChild(N);d.appendChild(B);
  d._row=R;d._cnt=N;d._steps=[];d._bar=B;
  R.addEventListener('scroll',tlbBarSync);
  window.addEventListener('resize',tlbBarSync);
  B.onpointerdown=e=>{
    if(e.button)return;const x0=e.clientX,s0=R.scrollLeft;B.classList.add('drag');
    try{B.setPointerCapture(e.pointerId);}catch(_){}
    B.onpointermove=ev=>{R.scrollLeft=s0+(ev.clientX-x0)*R.scrollWidth/Math.max(1,R.clientWidth);};
    B.onpointerup=B.onpointercancel=()=>{B.onpointermove=null;B.classList.remove('drag');};
    try{e.preventDefault();}catch(_){}
  };
  // la vue 3D ne doit ni tourner ni zoomer sous le bandeau ; molette = défilement horizontal
  ['pointerdown','mousedown','dblclick'].forEach(t=>d.addEventListener(t,e=>{try{e.stopPropagation();}catch(_){}}));
  d.addEventListener('wheel',e=>{try{e.stopPropagation();if(!tlbVert()&&Math.abs(e.deltaY)>Math.abs(e.deltaX)){R.scrollLeft+=e.deltaY;e.preventDefault();}}catch(_){}},{passive:false}); // tige verticale : défilement ordinaire
  d.addEventListener('contextmenu',e=>{try{e.stopPropagation();}catch(_){}});
  window.addEventListener('pointermove',tlbDragMove);
  window.addEventListener('pointerup',tlbDragEnd);
  vp.appendChild(d);tlbEl=d;
  return d;
}
// V1.1.8 : rangée verticale (la tige de la Goutte, 97-interface-themes-goutte-disposition) — 0 : en ligne,
// 1 : de haut en bas, -1 : de bas en haut (la plus ancienne en bas, la tige pousse vers le haut)
function tlbVert(){
  try{const R=tlbEl&&tlbEl._row;if(!R)return 0;const f=getComputedStyle(R).flexDirection;return f==='column-reverse'?-1:f==='column'?1:0;}catch(e){return 0;}
}
function tlbGapAt(x,y){
  // Interstice sous le pointeur : nombre d'étapes déjà passées (à gauche, ou dessus / dessous en vertical)
  const L=tlbEl?tlbEl._steps:[];let g=0;const V=tlbVert();
  for(const el of L){const r=el.getBoundingClientRect();
    const passe=V===0?x>r.left+r.width/2:V<0?y<r.top+r.height/2:y>r.top+r.height/2;
    if(passe)g++;else break;}
  return g;
}
function tlbPlaceAt(node,g){
  // Glisse le marqueur / l'indicateur de dépose dans l'interstice g (aperçu en direct)
  const R=tlbEl._row,L=tlbEl._steps;
  try{R.insertBefore(node,g<L.length?L[g]:null);}catch(e){}
}
function tlbDragMove(e){
  const D=tlbDrag;if(!D||!tlbEl)return;
  if(!D.on){if((tlbVert()?Math.abs(e.clientY-(D.y0||0)):Math.abs(e.clientX-D.x0))<5)return;D.on=true;
    if(D.t==='feat'){D.node=document.createElement('div');D.node.className='tlbD';(D.els||[]).forEach(el=>{if(el)el.className+=' drag';});}
    else D.node.className='tlbM on';
  }
  D.gap=tlbGapAt(e.clientX,e.clientY);
  tlbPlaceAt(D.node,D.gap);
}
function tlbDragEnd(){
  const D=tlbDrag;tlbDrag=null;
  if(!D||!D.on)return;
  tlbNoClick=D.t==='feat'; // le relâcher d'un glisser n'est pas un clic de sélection
  setTimeout(()=>{tlbNoClick=false;},0);
  const S=tlbSteps();
  if(D.t==='mark'){if(!tlbSetMark(tlbGapFeature(S,D.gap)))renderTimeline();}
  else if(!tlbMoveTo(D.id,D.gap,S)){
    // refus d'antériorité : son message est déjà affiché ; dépose sur place : rien à dire
    if(!featMoveWhy&&tlbMoveBout)try{faceEl.textContent='Déplacement impossible ici : une fonction reste dans son corps, une répétition se déplace en bloc.';}catch(e){}
    renderTimeline();
  }
}
function tlbDragFeatOf(s){
  // Étape attrapée → fonction glissée : la fonction elle-même, ou celle qui consomme l'esquisse
  // (l'esquisse est toujours dessinée juste avant elle et la suit) ; null = rien à glisser
  if(s.kind==='feature')return s.o.repeatId?null:s.o;
  if(s.kind!=='sketch')return null;
  let h=null;try{h=tlHostFeatureOfSketch(s.o);}catch(e){}
  return h&&!h.repeatId&&skUsedBy(h,s.id)?h:null;
}
function tlbDragStart(S,i,e){
  if(e.button)return;
  const f=tlbDragFeatOf(S[i]);if(!f)return;
  const fi=S.findIndex(s=>s.kind==='feature'&&s.id===f.id);if(fi<0)return;
  // le groupe glissé : la fonction et les esquisses qu'elle consomme (estompées ensemble)
  const els=[];
  S.forEach((s,k)=>{if(k===fi||(s.kind==='sketch'&&tlbDragFeatOf(s)===f))els.push(tlbEl._steps[k]);});
  tlbDrag={t:'feat',id:f.id,x0:e.clientX,y0:e.clientY,on:false,gap:fi,els};
}
function renderTimeline(){
  try{if(typeof asmTlRender==='function')asmTlRender();}catch(e){} // bandeau de l'assemblage (48-assemblage-historique)
  const h=tlbHost();if(!h)return;
  if(tlbDrag)return; // pas de re-rendu sous un glisser en cours
  tlbBodySync(h);
  const R=h._row;R.innerHTML='';h._steps=[];
  const S=tlbSteps(),mg=tlbMarkGap(S),mOn=tlIdx()>=0;
  let RS=null;try{RS=repTlSources();}catch(e){RS=null;}
  const repCls=s=>{
    // sources de la répétition en jeu (vert) ; une esquisse consommée suit sa fonction
    if(!RS)return '';
    const f=s.kind==='cg'?null:tlbDragFeatOf(s);
    if(!f)return RS.pick?' rno':'';
    const ch=RS.ids.has(f.id),can=RS.pick&&(ch||repPickCan(f.id,RS.rp));
    return (ch?' rsrc':'')+(can?' rcand':'')+(RS.pick&&!can?' rno':'');
  };
  const repWhy=s=>{
    // bulle : dit l'état de l'étape pour la répétition en jeu
    if(!RS||s.kind==='cg')return '';
    const f=tlbDragFeatOf(s);if(!f)return '';
    if(RS.ids.has(f.id))return '\n✓ Répétée'+(RS.pick?' — clic = la retirer':'');
    return RS.pick?(repPickCan(f.id,RS.rp)?'\n◌ Peut être répétée — clic = l’ajouter':'\n✗ Ne peut pas être répétée ici'):'';
  };
  const mk=()=>{
    const M=document.createElement('div');M.className='tlbM';
    M.title=mOn?'⏱ Marqueur temps — glisser pour rejouer jusqu’à une autre étape (au-delà : grisé, hors rejeu)':'⏱ Marqueur temps (fin du fil) — glisser vers la gauche pour revenir en arrière dans l’historique';
    M.onpointerdown=e=>{if(e.button)return;tlbDrag={t:'mark',x0:e.clientX,y0:e.clientY,on:false,gap:mg,node:M};try{e.preventDefault();}catch(_){}};
    M.ondblclick=()=>tlbSetMark(null);
    return M;
  };
  S.forEach((s,i)=>{
    if(i===mg)R.appendChild(mk());
    const d=document.createElement('div');
    const vis=s.o.visible!==false;
    d.className='tlbS '+(s.kind==='feature'?'ft':(s.kind==='cg'?'cg':'sk'))+(tlbIsSel(s)?' sel':'')+(vis?'':' hid')+(s.off?' off':'')+(s.warn?' warn':'')+repCls(s);
    d.innerHTML='<span>'+tlbIcon(s)+'</span>'+(s.warn?'<span class="w">⚠</span>':'');
    d.dataset.id=s.id; // V1.1.8 : la tige de la Goutte repère l'étape qui vient de naître (97-interface-themes-goutte)
    const perdu=s.warn&&(s.kind==='sketch'||(s.o&&((s.o._perdues&&s.o._perdues.length)||(s.o._m&&s.o._m.m<s.o._m.t))));
    const why=s.warn&&s.kind==='cg'&&s.o.msg?' — ⚠ '+s.o.msg:(s.warn&&s.o&&s.o._adj&&!s.o._err?' — ⚠ '+s.o._adj:
      (perdu?' — ⚠ '+(s.kind==='sketch'?lpResume(s.o)+' : double-clic pour les réparer':'face ou arête perdue : double-clic pour la resélectionner'):(s.warn?' — ⚠ à vérifier (résultat incomplet)':'')));
    d.title=tlbName(s)+why+(s.off?' — hors rejeu (au-delà du marqueur)':'')+(vis?'':' — masqué')+
      '\nClic = sélectionner · double-clic = '+(s.kind==='sketch'||s.kind==='sketch3d'?'modifier l’esquisse':(s.kind==='cg'?'modifier':'éditer'))+(s.kind==='feature'?' · glisser = réordonner dans le corps (avec son esquisse)':(tlbDragFeatOf(s)?' · glisser = déplacer avec sa fonction':''))+repWhy(s);
    d.onclick=ev=>tlbClick(s,ev);
    d.ondblclick=()=>tlbDbl(s);
    d.oncontextmenu=e=>{e.preventDefault();showCtx(e.clientX,e.clientY,{kind:s.kind,id:s.id});};
    R.appendChild(d);h._steps.push(d);
    d.onpointerdown=e=>tlbDragStart(S,i,e);
  });
  if(mg>=S.length&&S.length)R.appendChild(mk());
  if(!S.length){const e=document.createElement('span');e.className='tlbE';e.textContent='Fil vide — créez une esquisse puis une extrusion.';R.appendChild(e);}
  const nF=S.filter(s=>s.kind==='feature').length,nA=S.filter(s=>s.kind==='feature'&&!s.off).length;
  h._cnt.textContent=nF?(mOn?nA+' / '+nF:nF)+' fonction(s)':'';
  try{if(typeof gtTigeSync==='function')gtTigeSync(R,S);}catch(e){} // V1.1.8 : un bourgeon qui pousse (thème Goutte)
  // V0.23.26 : sélection changée → l'étape choisie, hors de vue, vient au centre du bandeau (42)
  const k=selRevealKey();
  tlbBarSync();
  if(k!==tlbRevealLast){const el=R.querySelector('.tlbS.sel');if(!el||el.offsetParent){tlbRevealLast=k;if(el)try{selRevealIn(R,el,!tlbVert());}catch(e){}}}
}
let tlbRevealLast='';
function tlbBarSync(){
  // Curseur de la barre fondue : position et longueur proportionnelles au défilement de la rangée
  const h=tlbEl;if(!h||!h._bar)return;
  const R=h._row,B=h._bar,sw=R.scrollWidth,cw=R.clientWidth;
  if(!(sw>cw+1)||tlbVert()){B.classList.remove('on');return;}
  const w=Math.max(24,cw*cw/sw),x=R.offsetLeft+(cw-w)*R.scrollLeft/Math.max(1,sw-cw);
  B.style.left=x+'px';B.style.width=w+'px';B.classList.add('on');
}
