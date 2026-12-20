/* ---------- esquisse 3D au doigt (V1.12.0) ----------
   Interface téléphone seulement (99-mobile) ; tracé, cotes et calcul : 54 et 55, les mêmes que sur PC.
   Fred, 19/12 : « Cette idée du téléphone sera pour la version smartphone » (boutons de plan, de direction, longueur).
   Toucher : poser un point, choisir une ligne ou une valeur. Tirer depuis le bout de la ligne : tracer, le point
   est posé au lever. Glisser un point (aucune ligne en cours) : le déplacer. Glisser ailleurs : tourner la vue ;
   deux doigts : zoom et déplacement. Toucher le bout, « Fin », ou appui long : fin de la suite de lignes. */
function e3m(){try{return mfmOn===true;}catch(e){return false;}}
function e3mTxt(t){ // messages du PC, dits pour le doigt
  return !e3m()?t:String(t)
    .replace(/ ; ou tapez une longueur, Tab, un angle, Entrée\. X, Y, Z : le long d’un axe\./,', tirez depuis ce point, ou choisissez une direction et une longueur en bas.')
    .replace(/ Clic droit ou Échap : fin de cette suite de lignes\./,' « Fin » termine cette suite de lignes.')
    .replace(/, ou tapez une longueur\./,', ou donnez une longueur en bas.')
    .replace(/ Puis un clic, ou une longueur, Tab, un angle, Entrée\./,' Puis touchez le point suivant, ou donnez une direction et une longueur en bas.')
    .replace(/, Suppr l’efface, D pose une cote\./,', 🗑 l’efface.').replace(/ Suppr l’efface\./,' 🗑 l’efface.')
    .replace(/ {2}— {2}Ctrl\+Z pour annuler\./,' La flèche du haut annule.').replace(/ D : poser une cote\./,' « Cote » pose une cote.')
    .replace(/, ou Échap\./,', ou retouchez le bouton.').replace(/ \(Échap\)/,'')
    .replace(/Un clic sur une ligne la choisit/,'Toucher une ligne la choisit').replace(/Recliquez dessus/,'Retouchez-la').replace(/Cliquez/g,'Touchez').replace(/cliquez/g,'touchez');
}
function e3mCss(){
  if(document.getElementById('e3mCss'))return;
  const st=document.createElement('style');st.id='e3mCss';
  st.textContent=[
  'body.mf-mobile.mf-e3 #mfmNav{display:none}',
  'body.mf-mobile.mf-e3 #mfmSheet{bottom:0;z-index:62;background:rgba(18,20,25,.96)}','body.mf-mobile.mf-e3[data-theme="clair"] #mfmSheet{background:rgba(255,255,255,.97)}',
  'body.mf-mobile #e3Bar{left:0;right:0;bottom:0;top:auto;max-width:none;border-radius:14px 14px 0 0;border-width:1px 0 0;padding:6px 8px calc(6px + env(safe-area-inset-bottom));gap:6px;flex-direction:column;align-items:stretch;background:rgba(20,22,27,.92);color:#eceef2}',
  'body.mf-mobile[data-theme="clair"] #e3Bar{background:rgba(255,255,255,.95);color:#1c1c1e}',
  'body.mf-mobile #e3Bar .r{display:flex;gap:6px;align-items:center}',
  'body.mf-mobile #e3Bar .r>button{flex:1 1 0;min-width:0;min-height:42px;padding:2px 4px;font-size:.84rem;white-space:nowrap}',
  'body.mf-mobile #e3Bar .r>button:disabled{opacity:.35}',
  'body.mf-mobile #e3Bar label{flex:1 1 0;min-width:0;font-size:.74rem}',
  'body.mf-mobile #e3Bar input{flex:1;min-width:0;width:40px;min-height:40px;font-size:16px}', // 16 px : pas de zoom automatique sur iPhone
  'body.mf-mobile #e3DimInp{left:50%;top:calc(88px + env(safe-area-inset-top));transform:translateX(-50%);width:200px;min-height:44px;font-size:18px;visibility:visible}',
  'body.mf-mobile #e3Dims .e3Dim{font-size:.82rem;padding:3px 8px}',
  '.mfmE3Only{display:none!important}body.mf-mobile.mf-e3 .mfmE3Only{display:flex!important}body.mf-mobile.mf-e3 .mfmSkHide{display:none!important}',
  '#mfmE3Ok{color:#fff!important;background:var(--primary)!important;padding:4px 12px!important;font-weight:600}',
  '@media (orientation:landscape){body.mf-mobile #e3Bar{flex-direction:row;flex-wrap:wrap}body.mf-mobile #e3Bar .r{flex:1 1 300px}body.mf-mobile #e3Bar .r>button{min-height:38px}body.mf-mobile.mf-e3 .layout{left:0}body.mf-mobile.mf-e3 #mfmTop{left:0}}'
  ].join('\n');
  document.head.appendChild(st);
}
function e3mBar(b){
  e3mCss();
  const B=(a,k,t,tip)=>'<button type="button" data-a="'+a+'" data-k="'+k+'" title="'+tip+'">'+t+'</button>';
  b.innerHTML='<div class="r">'+['x','y','z'].map(k=>B('dir','+'+k,'+'+k.toUpperCase(),'Dans le sens de '+k.toUpperCase())+B('dir','-'+k,'−'+k.toUpperCase(),'Dans le sens opposé à '+k.toUpperCase())).join('')+'</div>'+
    '<div class="r"><label>Long. <input data-v="len" inputmode="decimal" enterkeyhint="done" autocomplete="off"></label><label>Angle <input data-v="ang" inputmode="decimal" enterkeyhint="done" autocomplete="off"></label><button type="button" class="primary" data-a="put" style="flex:0 0 84px">Poser</button></div>'+
    '<div class="r">'+Object.keys(E3_PL).map(k=>B('pl',k,E3_PL[k],'Plan des points suivants')).join('')+B('aux','','Constr.','Trait de construction : sans profilé')+B('hinge','','Charn.','Charnière d’une porte : une droite entre les deux montants')+'</div>'+
    '<div class="r">'+B('tool','dim','Cote','Deux points, une ligne ou deux lignes')+B('tool','par','∥','Parallèle')+B('tool','perp','⊥','Perpendiculaire')+B('tool','eq','=','Même longueur')+B('stop','','Fin','Fin de cette suite de lignes')+B('del','','🗑','Effacer la ligne ou la cote choisie')+'</div>';
}
function e3mAct(a,k){ // boutons propres au téléphone
  const m=e3Mode;if(!m)return;
  if(a==='dir'){
    if(!m.from){e3Say('Cliquez d’abord le point de départ.');return;}
    const ax=k[1],sg=k[0]==='-'?-1:1,off=m.ax===ax&&m.sg===sg;
    m.ax=off?null:ax;m.sg=off?0:sg;m.ang='';m.ev=null;m.tool=null;m.pick=[];e3Refresh();
    if(!off&&!m.len)e3Bar.querySelector('[data-v=len]').focus();
  }else if(a==='put'){
    if(!m.from)e3Say('Cliquez d’abord le point de départ.');
    else if(!m.len&&!m.ang)e3Say('Donnez une longueur, ou touchez le point suivant dans la vue.');
    else{m.ev=null;if(e3Put(e3Aim()))e3Blur();}
  }else if(a==='stop')e3Stop();
  else if(a==='del')e3DelSel();
}
function e3mSync(){
  const m=e3Mode,b=e3Bar;
  b.querySelectorAll('[data-a=dir]').forEach(q=>q.setAttribute('aria-pressed',m.ax===q.dataset.k[1]&&(m.sg||1)===(q.dataset.k[0]==='-'?-1:1)?'true':'false'));
  b.querySelector('[data-a=stop]').disabled=!(m.from||m.tool||(m.cao&&(m.clics.length||m.con||m.pick.length)));b.querySelector('[data-a=del]').disabled=!(m.selL||m.selD||(m.cao&&m.pick.length));
  // clavier ouvert : la barre reste juste au-dessus
  const v=window.visualViewport;b.style.bottom=(v?Math.max(0,Math.round(window.innerHeight-v.height-v.offsetTop)):0)+'px';
}
function e3mOpen(){
  document.body.classList.add('mf-e3');mfmSheetClose();
  if(!document.getElementById('mfmE3Ok')){ // barre du haut : liste, terminer
    const top=document.getElementById('mfmTop'),add=b=>{b.classList.add('mfmE3Only');return b;};
    const sp=document.createElement('span');sp.style.flex='1';add(sp);top.insertBefore(sp,document.getElementById('mfmName'));
    add(mfmBtn(top,'fit','',()=>mfmFit())).title='Cadrer';add(mfmBtn(top,'views','',b=>mfmViewsMenu(b))).title='Vues';
    add(mfmBtn(top,'props','',()=>mfmSheetToggle('props'),'mfmE3List')).title='Ligne ou cote choisie';
    const ok=document.createElement('button');ok.id='mfmE3Ok';ok.textContent='✔ Terminer';ok.onclick=()=>e3Close();top.appendChild(add(ok));
    if(window.visualViewport)['resize','scroll'].forEach(k=>window.visualViewport.addEventListener(k,()=>{if(e3Mode)e3mSync();}));
  }
}
function e3mQuit(){document.body.classList.remove('mf-e3');}
function e3mVoir(P){ // nouveau bout hors de la partie visible : la vue se recadre
  const r=renderer.domElement.getBoundingClientRect(),v=e3V(P).project(camera),x=r.left+(v.x+1)/2*r.width,y=r.top+(1-v.y)/2*r.height;
  if(Math.abs(v.z)>=1||x<r.left+16||x>r.right-16||y<r.top+56||y>e3Bar.getBoundingClientRect().top-16)mfmFit();
}
/* ── doigt (appelé par mfmTouchWire, 99-mobile) ── */
function e3mDown(e){ // true : ce doigt ne tourne pas la vue
  const m=e3Mode,s=e3Cur();if(!s)return false;
  m.pull=null;
  if(m.from&&!m.tool&&pointEcranProche(e,[e3V(m.from)],30)===0){m.pull={id:e.pointerId,on:false};return true;}
  return e3DragArm(e);
}
function e3mMove(e,moved){
  const m=e3Mode;if(!m)return;
  if(m.pull&&m.pull.id===e.pointerId){if(moved){m.pull.on=true;e3Hover({clientX:e.clientX,clientY:e.clientY,buttons:0});}}
  else e3DragMove(e);
}
function e3mUp(e){ // true : geste fini ici, ce n'est pas un toucher
  const m=e3Mode;if(!m)return false;
  const g=m.pull,d=m.drag;m.pull=null;
  if(g&&g.id===e.pointerId){
    if(g.on){m.still=false;m.ev={clientX:e.clientX,clientY:e.clientY};const T=e3Aim();m.ev=null;if(e.type==='pointerup')e3Put(T);e3HoverPaint();return true;}
    if(e.type==='pointerup'){e3Stop();return true;} // toucher le bout : fin de la suite
  }
  const on=!!(d&&d.on&&d.pid===e.pointerId);e3DragEnd(e);m.ev=null;m.still=true;return on;
}
function e3mCancel(e){ // second doigt, appui long : le geste commencé s'arrête là
  const m=e3Mode;if(!m)return;m.pull=null;m.ev=null;m.still=true;
  if(m.drag){if(m.drag.on)e3DragEnd({pointerId:m.drag.pid});else m.drag=null;}
  e3HoverPaint();
}
function e3mTapEnd(){if(e3Mode){e3Mode.ev=null;e3HoverPaint();}} // plus de doigt : plus d'aperçu sous lui
