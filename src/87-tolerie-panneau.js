/* ---------- tôlerie : choix des faces et des arêtes, panneau (V1.20.0) ----------
   Mode partagé avec la coque (coqueMode, kind 'tole') : Échap, Entrée, édition et sorties sont les siens.
   M.base = face qui reste à plat · M.faces = faces ouvertes · M.plies / M.fendues = paires de faces imposées au clic.
   M._aff = dernier calcul {liens,nAlt,deja,ep,d} ou {err,faces} : surbrillance, clic sur une arête et panneau en viennent. */
(function(){
  if(document.getElementById('btnTole'))return;
  const after=document.getElementById('btnCoque');if(!after||!after.parentNode)return;
  const b=document.createElement('button');b.id='btnTole';b.textContent='📐 Tôlerie';
  b.title='Transformer la forme 3D en tôle pliée, et obtenir son déplié.';
  after.parentNode.insertBefore(b,after.nextSibling);
})();
const TOL_COUL={base:0x2f80ed,ouverte:0xff453a,pli:0x2f80ed,fente:0xff9f0a};
const tolRefs=M=>[M.base].concat(M.faces,...(M.plies||[]),...(M.fendues||[])).filter(Boolean);
function tolBodyDe(M){ // corps dont la tôle est faite : celui de la face à plat
  const L=bodies.filter(b=>b.kind==='body'&&b.shape&&b.mesh),id=M.base&&M.base._bid;
  return L.find(b=>b.id===id||b.bodyId===id)||null;
}
function tolRang(shape,h){ // rang de la face dans son solide (surbrillance)
  const ex=new occt.TopExp_Explorer_2(shape,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
  try{for(let o=0;ex.More();o++,ex.Next())if(occAvec(ex.Current(),c=>c.IsSame(h)))return o;return -1;}finally{ex.delete();}
}
function tolMarquer(){
  // faces mémorisées retrouvées sur la pièce courante (même recherche que le rejeu : nom, puis place)
  const M=coqueMode,st={ok:0,ko:0},fe=M.editing&&doc.features.find(x=>x.id===M.editing),L=bodies.filter(b=>b.kind==='body'&&b.shape&&b.mesh);
  const bc=fe&&occBodyOfFeat(fe),mien=b=>b.id===bc||b.bodyId===bc?0:1;L.sort((a,b)=>mien(a)-mien(b));
  tolRefs(M).forEach(r=>{
    r._ord=-1;
    for(const b of L){
      if(fe&&mien(b)&&L.some(x=>!mien(x)))continue;
      let h=null;try{h=occFindFace(b.shape,r);if(!h)continue;r._ord=tolRang(b.shape,h);r._bid=b.id;const c=occFaceRef(h);if(c){r.pos=c.pos;r.n=c.n;r.dim=c.dim;}break;}catch(e){}finally{if(h)occFree(h);}
    }
    if(r._ord>=0)st.ok++;else st.ko++;
  });
  M._prevSig=null;
  return st;
}
const tolCopie=r=>{const o=JSON.parse(JSON.stringify(r,(k,v)=>k[0]==='_'&&k!=='_bid'?undefined:v));return o;};
function tolEntrer(M,f){
  // réglages du mode : ceux de la fonction, ou les derniers employés
  const d=Object.assign({},TOL_DEF,tolEntrer.der||{});
  Object.assign(M,{kind:'tole',base:null,plies:[],fendues:[],alt:0,deja:null,dents:d.dents,detache:0,morceaux:1,dentR:null});TOL_NB.forEach(k=>{M[k]=d[k];});
  if(!f)return;
  TOL_NB.forEach(k=>{M[k]=tolNb(f[k],TOL_DEF[k]);});M.dents=+f.dents||0;M.detache=+!!f.detache;M.morceaux=+f.morceaux||1;M.dentR=f.dentR==null?null:+f.dentR;
  parFxFrom(f,M,TOL_NB);
  M.base=f.base?tolCopie(f.base):null;M.faces=(f.faces||[]).map(tolCopie);
  M.plies=(f.plies||[]).map(q=>q.map(tolCopie));M.fendues=(f.fendues||[]).map(q=>q.map(tolCopie));
  M.alt=f.alt||0;M.deja=f.deja==null?null:!!f.deja;
}
const tolAide=()=>coqueMode.base
  ?'<b>📐 Tôlerie</b><br><span class="note">Cliquez les <b>faces à laisser ouvertes</b> (re-clic = gardée). Un clic sur une <b>arête</b> la plie (bleu) ou la fend (orange). <b>Entrée</b> applique, <b>Échap</b> annule.</span>'
  :'<b>📐 Tôlerie</b><br><span class="note">Cliquez la <b>face qui reste à plat</b> (le fond). <b>Échap</b> annule.</span>';
/* ── calcul et aperçu ── */
function tolApercu(){
  const M=coqueMode,b=tolBodyDe(M);
  if(!M.base||!b){M._aff=null;M._prevSig=null;coquePreviewRemove();return;}
  const cle=r=>coqueKey(r),sig=[cle(M.base),M.faces.map(cle).join(';'),M.plies.concat([['/']],M.fendues).map(q=>q.map(r=>r.pos?cle(r):r).join('~')).join(';'),M.alt,M.thick,M.ray,M.jeu,M.kf,M.deja,M.dents,M.dentL,M.dentE,M.dentR,M.detache,M.morceaux].join('|');
  if(M._prevSig===sig&&M._sh===b.shape)return;
  M._prevSig=sig;M._sh=b.shape;
  const hs=[];let m=null,s=null;
  try{
    m=tolModele(b.shape,tolOptions(b.shape,M,hs));
    const ref=i=>Object.assign(occFaceRef(m.T.F[i].f),{_bid:b.id}),aff=M._aff={nAlt:m.nAlt,nDents:m.tel?0:m.nDents,nPieces:m.racines.length,deja:m.deja,ep:m.ep,mince:m.mince,
      liens:m.G.liens.filter(l=>l.th>1e-4).map(l=>({pli:m.arbre.includes(l),fond:l.a===m.base||l.b===m.base,a:ref(l.a),b:ref(l.b),L:l.ea.concat(l.cy>=0?l.eb:[]).map(e=>m.T.A[e].pts)}))};
    if(m.tel)s=occShapeCopy(b.shape);else s=tolSolide(m);
    aff.n=m.arbre.filter(l=>l.th>1e-4).length;
    try{aff.d=tolDeplier(s,Object.assign({},M,{deja:m.deja,thick:m.ep,_base:null,_pieces:!m.tel&&m.racines.length>1?m.racines.map(i=>({pos:occFaceRef(m.T.F[i].f).pos,n:m.T.F[i].n})):null}));}catch(e){aff.derr=(e&&e.message)||String(e);}
    const q=s;s=null;coquePreviewShow(q);if(coquePrevBody)coquePrevBody.name='📐 Aperçu tôlerie (non validé)';
  }catch(e){
    const fa=[];try{if(m||e.tolFaces){const F=occSubShapes(b.shape,'TopAbs_FACE');(e.tolFaces||[]).forEach(i=>fa.push({_ord:i,_bid:b.id}));F.forEach(occFree);}}catch(x){}
    M._aff=Object.assign({},M._aff||{},{err:(e&&e.message)||String(e),faces:fa,d:null});if(!m)M._aff.liens=[];
    coquePreviewRemove();
  }finally{if(s)occFree(s);hs.forEach(occFree);if(m)occDispose(m.bin);}
}
function tolPeindre(){
  // face à plat en bleu, faces ouvertes en rouge, face en cause d'un refus en orange ; arêtes pliées / fendues
  const M=coqueMode,A=M._aff||{},g=new THREE.Group(),add=(L,c)=>{const h=L.length&&facesHlGroup(L,c,'toleFaces');if(h)g.add(h);};
  if(M.base)add([M.base],TOL_COUL.base);
  add(M.faces,TOL_COUL.ouverte);if(A.err)add(A.faces||[],TOL_COUL.fente);
  const b=tolBodyDe(M);
  if(b&&(A.liens||[]).length){
    b.mesh.geometry.computeBoundingSphere();const r=Math.max(0.15,b.mesh.geometry.boundingSphere.radius*0.009),Y=new THREE.Vector3(0,1,0);
    A.liens.forEach(l=>{const mat=new THREE.MeshBasicMaterial({color:l.pli?TOL_COUL.pli:TOL_COUL.fente,depthTest:false,transparent:true,opacity:.95});
      l.L.forEach(P=>{for(let i=0;i+1<P.length;i++){const u=new THREE.Vector3(...P[i]),v=new THREE.Vector3(...P[i+1]),d=v.clone().sub(u),n=d.length();if(n<1e-6)continue;
        const me=new THREE.Mesh(new THREE.CylinderGeometry(r,r,n,8),mat);me.position.copy(u).addScaledVector(d,.5);me.quaternion.setFromUnitVectors(Y,d.normalize());me.renderOrder=1003;me.raycast=()=>{};g.add(me);}});});
  }
  g.name='coqueFaces';scene.add(g);coqueGroup=g;
}
const tolMaj=()=>{coquePreviewUpdate();coquePaint();renderCoquePanel();};
/* ── clic : face à plat, arête, face ouverte ── */
function tolClic(e){
  const M=coqueMode,A=M._aff||{},P=[],de=[];
  (A.liens||[]).forEach(l=>l.L.forEach(p=>{P.push(p);de.push(l);}));
  const ar=M.base&&P.length?edgePickScreen(e,P,pick(e),7):null;
  if(ar){tolInverser(de[ar.pi]);return;}
  const hit=coqueFaceUnder(e);if(!hit){faceEl.textContent='Tôlerie : cliquez une face de la pièce.';return;}
  const r=hit.ref,k=coqueKey(r);r._ord=hit.ord;
  if(!M.base){
    const b=bodies.find(x=>x.id===r._bid),q=b&&occFaceAt(b.shape,hit.ord);let pl=false;try{pl=q&&occSurfDesc(q).k==='pl';}catch(x){}finally{if(q)occFree(q);}
    if(!pl){faceEl.textContent='Tôlerie : la face qui reste à plat doit être plane.';return;}
    M.base=r;M.faces=M.faces.filter(x=>coqueKey(x)!==k&&x._bid===r._bid);
  }else if(r._bid!==M.base._bid){faceEl.textContent='Tôlerie : cette face est sur un autre corps.';return;}
  else if(coqueKey(M.base)===k){faceEl.textContent='C’est la face qui reste à plat. Bouton « Changer » dans le panneau pour en choisir une autre.';return;}
  else{const i=M.faces.findIndex(x=>coqueKey(x)===k);if(i>=0)M.faces.splice(i,1);else M.faces.push(r);}
  tolMaj();tolDire();
}
function tolInverser(l){
  // l'arête change d'état ; si la pièce n'y tient plus, on revient
  if(coqueMode.detache&&l.fond){faceEl.textContent='Le fond est détaché : ce bord ne peut pas être plié. « Fond : attaché aux parois » pour le plier.';return;}
  const M=coqueMode,kp=q=>q.map(coqueKey).sort().join('~'),k=kp([l.a,l.b]),sans=L=>L.filter(q=>kp(q)!==k),av=[M.plies,M.fendues,M._aff&&M._aff.err],etait=l.pli;
  M.plies=sans(M.plies);M.fendues=sans(M.fendues);(etait?M.fendues:M.plies).push([l.a,l.b]);
  coquePreviewUpdate();
  const er=M._aff&&M._aff.err;
  if(er&&!av[2]){M.plies=av[0];M.fendues=av[1];M._prevSig=null;tolMaj();faceEl.textContent='Arête laissée '+(etait?'pliée':'fendue')+' : '+er+'.';return;}
  tolMaj();faceEl.textContent=er?'Tôlerie : '+er+'.':'Arête '+(etait?'fendue':'pliée')+'.';
}
function tolDire(){const A=coqueMode._aff||{};if(A.err)faceEl.textContent='Tôlerie : '+A.err+'.';else faceEl.innerHTML=tolAide();}
/* ── panneau du mode ── */
const TOL_NB=['thick','ray','jeu','kf','dentL','dentE'],TOL_DENTS=['Aucune','Parois et fond','Toutes les fentes'];
const tolChampsDents=()=>[['Longueur dents (mm)','dentL',v=>v>=5,'Longueur de dent invalide : 5 ou plus (15 à 20 le plus souvent).'],['Écart des dents (mm)','dentE',v=>v>=5,'Écart invalide : 5 ou plus (15 à 20 le plus souvent).']];
function tolListe(p,id,lab,ti,L,v,fn){
  const r=document.createElement('div'),l=document.createElement('label'),s=document.createElement('select');r.className='pnl-row';l.textContent=lab;s.id=id;r.title=ti;
  L.forEach(([k,t])=>{const o=document.createElement('option');o.value=k;o.textContent=t;o.selected=k===v;s.appendChild(o);});
  s.onchange=()=>fn(+s.value);r.appendChild(l);r.appendChild(s);p.appendChild(r);
}
function tolChoixPieces(p,h,fn){ // V1.25.0 : fond attaché ou non, bande des parois en plusieurs morceaux
  tolListe(p,'tol_detache','Fond','Attaché : le fond tient aux parois par au moins un pli. Détaché : le fond est une pièce à part, tout son tour est fendu.',[[0,'Attaché aux parois'],[1,'Détaché (à part)']],+!!h.detache,v=>fn('detache',v,'Fond'));
  if(h.detache)tolListe(p,'tol_morceaux','Parois en','Nombre de pièces pour les parois. La coupe est placée pour des pièces de tailles proches ; cliquez une arête pour couper ailleurs.',[1,2,3,4].map(n=>[n,n+(n>1?' morceaux':' morceau')]),+h.morceaux||1,v=>fn('morceaux',v,'Parois'));
}
function tolChoixDents(p,h,fn){ // choix des dents, puis longueur et écart
  const r=document.createElement('div'),l=document.createElement('label'),s=document.createElement('select');r.className='pnl-row';l.textContent='Dents d’assemblage';s.id='tol_dents';
  r.title='Les bords fendus s’emboîtent : les dents de l’un entrent dans les creux de l’autre, avec le jeu des fentes tout autour. Les pièces se placent seules avant soudure.';
  TOL_DENTS.forEach((t,i)=>{const o=document.createElement('option');o.value=i;o.textContent=t;o.selected=i===(+h.dents||0);s.appendChild(o);});
  s.onchange=()=>fn('dents',+s.value,'Dents');r.appendChild(l);r.appendChild(s);p.appendChild(r);
  if(!+h.dents)return;
  tolChampsDents().forEach(c=>tolChamp(p,h,c,fn));
  tolChamp(p,h,['Retrait soudure (mm)','dentR',v=>v>=0&&v<=+h.thick,'Retrait invalide : entre 0 et l’épaisseur (demi-épaisseur le plus souvent).'],fn,tolRetrait(h));
}
const tolChamps=deja=>[[deja?null:'Épaisseur (mm)','thick',v=>v>0,'Épaisseur invalide : plus grande que 0 (ex. 2).'],['Rayon intérieur (mm)','ray',v=>v>=0,'Rayon invalide : 0 ou plus (ex. 2).'],
  ['Jeu des fentes (mm)','jeu',v=>v>=0,'Jeu invalide : 0 ou plus (ex. 0,2).'],['Facteur K','kf',v=>v>0&&v<=1,'Facteur K invalide : entre 0 et 1 (0,44 le plus souvent).']].filter(c=>c[0]);
function tolChamp(p,h,[lab,k,ok,msg],fn,def){
  const row=document.createElement('div');row.className='pnl-row';const l=document.createElement('label');l.textContent=lab;row.appendChild(l);
  if(k==='kf')row.title='Place de la ligne qui ne s’allonge pas au pliage, dans l’épaisseur : 0,44 pour la plupart des tôles pliées à la presse. Ne change que le déplié.';
  if(k==='jeu')row.title='Écart laissé entre deux bords fendus, et autour de chaque dent d’assemblage.';
  const i=document.createElement('input');i.type='text';i.inputMode='decimal';i.id='tol_'+k;const val=()=>tolFr(tolNb(h[k],def==null?TOL_DEF[k]:def));i.value=val();if(k!=='dentR')parFx(i,h,k);
  if(k==='dentR')row.title='Le bout de toutes les dents s’arrête en retrait du dehors de l’autre tôle, pour loger le cordon de soudure. Demi-épaisseur si vous n’y touchez pas.';
  i.addEventListener('change',()=>{const v=parseFloat(String(i.value).replace(',','.').replace(/\s/g,''));if(!isFinite(v)||!ok(v)){i.value=val();faceEl.textContent=msg;return;}fn(k,v,lab);});
  row.appendChild(i);p.appendChild(row);
}
function renderTolPanel(p){
  const M=coqueMode,A=M._aff||{},mk=(t,c,x)=>{const d=document.createElement(t);if(c)d.className=c;if(x!=null)d.textContent=x;p.appendChild(d);return d;};
  mk('div','pnl-h',M.editing?'📐 Édition de la tôlerie':'📐 Tôlerie');
  const ligne=(txt,bt,ti,fn)=>{const r=mk('div','pnl-row'),l=document.createElement('label');l.textContent=txt;r.appendChild(l);if(bt){const b=document.createElement('button');b.textContent=bt;b.title=ti;b.onclick=fn;r.appendChild(b);}return r;};
  if(!M.base){mk('span','note','1. Cliquez la face qui reste à plat (le fond de la pièce).');}
  else{
    ligne((M.base._ord>=0?'✅ ':'⚠ ')+'Face à plat','Changer','Choisir une autre face à plat',()=>{M.base=null;M._aff=null;tolMaj();tolDire();});
    ligne('Faces ouvertes : '+M.faces.length,M.faces.length?'Aucune':'','Garder toutes les faces',()=>{M.faces=[];tolMaj();tolDire();});
    const n=(A.liens||[]).filter(l=>!l.pli).length;
    if(!A.err){
      const r=ligne('Plis : '+(A.n||0)+' · arêtes fendues : '+n,A.nAlt>1?'⇄ Autre solution':'','Montrer une autre façon de plier la pièce',()=>{M.alt=(M.alt+1)%A.nAlt;tolMaj();tolDire();});r.id='tolSol';
      if(M.plies.length+M.fendues.length)ligne('Arêtes choisies à la main : '+(M.plies.length+M.fendues.length),'Effacer','Revenir au choix automatique',()=>{M.plies=[];M.fendues=[];tolMaj();tolDire();});
    }
    if(A.mince||M.deja){const r=ligne('Pièce déjà en tôle'+(A.deja?' ('+tolFr(A.ep)+' mm)':'')),c=document.createElement('input');c.type='checkbox';c.checked=!!A.deja;c.onchange=()=>{M.deja=c.checked;tolMaj();tolDire();};r.appendChild(c);r.title='Coché : la pièce est déjà mince, on garde son épaisseur. Décoché : on la traite comme une forme pleine.';}
  }
  const pose=(k,v)=>{M[k]=v;tolMaj();tolDire();};tolChamps(!!A.deja).forEach(c=>tolChamp(p,M,c,pose));tolChoixPieces(p,M,(k,v)=>{M[k]=v;if(k==='detache'&&v&&!+M.dents)M.dents=1;pose(k,v);});tolChoixDents(p,M,pose);
  if(+M.dents&&M.base&&!A.err&&A.nDents!=null)mk('div','pnl-note',A.nDents?'Dents : '+A.nDents+', jeu '+tolFr(M.jeu)+' mm autour':+M.dents===1?'Pas de dents : aucune arête fendue entre le fond et une paroi (ou trop courte). Cliquez une arête bleue du fond pour la fendre.':'Pas de dents : aucune arête fendue assez longue.').id='tolDents';
  if(A.err)mk('div','pnl-note','⚠ '+A.err+'.').id='tolErr';
  else if(A.derr)mk('div','pnl-note','⚠ Déplié : '+A.derr+'.').id='tolErr';
  else if(A.d)mk('div','pnl-note',(A.d.pieces?A.d.pieces.length+' pièces : ':'Déplié : ')+tolFlan(A.d)).id='tolFlan';
  const bt=mk('div','pnl-btns');bt.style.marginTop='8px';
  const ok=document.createElement('button');ok.className='primary';ok.textContent=M.editing?'✔ Enregistrer':'✔ Appliquer';ok.disabled=!M.base||!!A.err;ok.onclick=coqueApply;bt.appendChild(ok);
  const q=document.createElement('button');q.textContent=M.editing?'✖ Annuler':'Quitter';q.onclick=()=>exitCoqueMode();bt.appendChild(q);
  if(M.base&&!A.err)mk('span','note','Bleu = plié, orange = fendu, rouge = ouvert. L’extérieur de la pièce ne bouge pas.');
}
function tolAppliquer(){
  const M=coqueMode,A=M._aff||{};
  if(!M.base){faceEl.textContent='Tôlerie : cliquez d’abord la face qui reste à plat.';return;}
  if(A.err){faceEl.textContent='Tôlerie : '+A.err+'.';return;}
  const set=f=>{
    f.kind='tole';f.base=tolCopie(M.base);f.faces=M.faces.map(tolCopie);f.plies=M.plies.map(q=>q.map(tolCopie));f.fendues=M.fendues.map(q=>q.map(tolCopie));
    f.alt=M.alt||0;f.deja=!!A.deja;f.thick=A.deja?A.ep:+M.thick;f.ray=+M.ray;f.jeu=+M.jeu;f.kf=+M.kf;f.detache=+!!M.detache;f.morceaux=+M.morceaux||1;f.dents=+M.dents||0;f.dentL=+M.dentL;f.dentE=+M.dentE;if(M.dentR==null)delete f.dentR;else f.dentR=+M.dentR;parFxCopy(M,f,TOL_NB);f.name=tolName(f);
  };
  tolEntrer.der={ray:+M.ray,jeu:+M.jeu,kf:+M.kf,dents:+M.dents||0,dentL:+M.dentL,dentE:+M.dentE};if(!A.deja)tolEntrer.der.thick=+M.thick;
  let f;
  if(M.editing){
    f=doc.features.find(x=>x.id===M.editing&&x.type==='xshell');
    if(f){docPushUndo('édition de « '+f.name+' »');set(f);repSyncForFeature(f);}
    exitCoqueMode(true,true);
  }else{
    f={id:uid('sh'),type:'xshell',visible:true};set(f);
    if(f.base._bid&&doc.bodies.some(b=>b.id===f.base._bid))f.body=f.base._bid;
    addFeature(f);exitCoqueMode(true);
  }
  if(f)sel={kind:'feature',id:f.id};
  markDirty();rebuild();renderTree();renderProps();
  faceEl.textContent=!f?'Tôlerie : fonction introuvable.':f._err?'Tôlerie : '+f._err+'.':'Tôlerie faite. « Déplié » dans le panneau montre la tôle à plat.';
}
/* ── propriétés de la fonction ── */
function tolProps(p,f){
  const mk=(tag,cls,txt)=>{const d=document.createElement(tag);if(cls)d.className=cls;if(txt!=null)d.textContent=txt;return d;};
  const set=(lab,fn)=>{docPushUndo(lab+' (« '+f.name+' »)');fn();f.name=tolName(f);repSyncForFeature(f);markDirty();rebuild();renderTree();renderProps();};
  p.appendChild(mk('div','pnl-h','📐 Tôlerie'));
  if(f._err)p.appendChild(mk('div','pnl-note','⚠ '+f._err+'.'));
  else if(f._m&&f._m.m<f._m.t)p.appendChild(mk('div','pnl-note','⚠ une face choisie n’est plus retrouvée : « Faces et arêtes » pour la reprendre.'));
  if(f.deja)p.appendChild(mk('div','pnl-note','Pièce déjà en tôle de '+tolFr(f._ep||f.thick)+' mm.'));
  const pose=(k,v,lab)=>{if(f[k]==null||v!==+f[k])set(lab.replace(/ \(.*/,'').toLowerCase(),()=>{f[k]=v;if(k==='dents')['dentL','dentE'].forEach(q=>{f[q]=tolNb(f[q],TOL_DEF[q]);});});};
  tolChamps(!!f.deja).forEach(c=>tolChamp(p,f,c,pose));tolChoixPieces(p,f,(k,v)=>set(k==='detache'?'fond':'parois',()=>{f[k]=v;if(k==='detache'&&v&&!+f.dents){f.dents=1;['dentL','dentE'].forEach(q=>{f[q]=tolNb(f[q],TOL_DEF[q]);});}}));tolChoixDents(p,f,pose);
  const b=mk('div','pnl-btns'),d=mk('button','primary','📐 Déplié'),r=mk('button',null,'Faces et arêtes');
  d.id='tolBtnDeplie';d.title='Voir la tôle à plat, l’exporter en DXF ou la mettre au plan';d.onclick=()=>tolDeplieDlg(f);
  r.title='Reprendre la face à plat, les faces ouvertes, les arêtes pliées et fendues';
  r.onclick=()=>{exitCoqueMode(true);try{if(filMode||filModeX)exitFilletMode(true);}catch(e){}enterCoqueMode(f);};
  b.appendChild(d);b.appendChild(r);p.appendChild(b);
}
