/* ---------- Pièce ouverte seule : ses liens vers les autres pièces de son assemblage (V1.3.4) ----------
   Demande de Fred (30/11) : « si une pièce est issue d'un assemblage en lien inter modèle, il faut que ses
   liens persistent. Si jamais je bouge B et que A s'en sert, à l'ouverture de A, elle se met à jour ! » ;
   « la copie d'un assemblage et ses pièces, les liens persistent sur le dossier de copie, et non sur les
   originaux ». Ses choix : mise à jour sans question, par le dossier de projets ET par NumPLans.
   1. À l'enregistrement d'un assemblage (asmLinksWrite, 47-composants-lies), chaque pièce liée qui s'appuie
      sur une autre pièce (arêtes projetées, faces / arêtes de construction, « jusqu'à ») retient son
      assemblage : doc.asmCtx = {rel, key, fname, name, comp, cibles {id composant → nom}}. rel / key ont la
      forme d'un lien de composant : asmLinkHandle le retrouve (dossier de projets, handle mémorisé, et
      NumPLans par le nom du fichier — pont conceptcad-bridge.js, linkSources). La copie vers un dossier
      (90-42) le fait pointer vers l'assemblage copié.
   2. À l'ouverture de la pièce SEULE (mffLoadText), l'assemblage est lu, jamais écrit, avec les sources plus
      récentes des pièces visées et les images rangées (cache 47-assemblage-cache, images du fichier).
      L'arbre lu est posé un instant comme assemblage, la pièce ouverte en composant actif, positions telles
      qu'enregistrées (asmResolve ne réaligne rien pendant ce temps) ; une pièce visée sans image est rejouée,
      puis asmExtSync recale la pièce (asmExtStale ne regarde qu'elle). On revient ensuite à la pièce seule.
      Après la lecture, tout est synchrone : ni clic ni minuterie ne passe entre la pose et le retour.
   3. Assemblage introuvable, accès refusé : la pièce garde ses dernières positions ; message, ligne 🔗 en
      tête de l'arbre (clic = réessayer), 🔗 sur les esquisses et fonctions concernées. */
let asmSolo=null;       // {etat:'ok'|'maj'|'absent', msg, nom} : état de la dernière mise à jour (pièce seule)
let asmSoloBusy=false;  // assemblage posé le temps de la mise à jour
const asmCtxRefMemo=new WeakMap(); // handle de l'assemblage → {rel, key} (une clé par session, pas par enregistrement)
function asmCtxNorm(c){
  if(!c||typeof c!=='object')return undefined;
  const s=v=>typeof v==='string'&&v?v:null;
  if(!s(c.rel)&&!s(c.key))return undefined;
  const cib={};if(c.cibles&&typeof c.cibles==='object')Object.keys(c.cibles).forEach(k=>{if(typeof c.cibles[k]==='string')cib[k]=c.cibles[k];});
  return {rel:s(c.rel),key:s(c.key),fname:s(c.fname),name:s(c.name)||'Assemblage',comp:s(c.comp),cibles:cib};
}
function asmExtRefsDoc(d){
  // Références vers une AUTRE pièce portées par le document d : [{k:'sk'|'cg'|'feat', id, nom, x}] (x : {ctx, path, …})
  d=d||doc;const out=[];if(!d)return out;
  const ok=x=>x&&Array.isArray(x.path)&&x.path.length;
  (d.sketches||[]).forEach(sk=>(sk&&sk.entities||[]).forEach(e=>{if(e&&!e.sansLien&&ok(e.ext))out.push({k:'sk',id:sk.id,nom:sk.name||'Esquisse',x:e.ext});}));
  (d.cgeo||[]).forEach(el=>{
    if(!el)return;
    if(el.how==='ext'&&ok(el.ext)&&!el.ext.frozen)out.push({k:'cg',id:el.id,nom:el.name||'Construction',x:el.ext});
    (el.refs||[]).forEach(r=>{if(r&&(r.k==='xf'||r.k==='xe')&&ok(r))out.push({k:'cg',id:el.id,nom:el.name||'Construction',x:r});});
  });
  if(typeof asmUptoRefs==='function')(d.features||[]).forEach(f=>{if(f&&!f.repeatId)asmUptoRefs(f).forEach(r=>{if(ok(r))out.push({k:'feat',id:f.id,nom:f.name||'Fonction',x:r});});});
  return out;
}
/* ── 1. l'assemblage enregistré : ses pièces liées le retiennent ── */
async function asmCtxRef(h){
  // {rel, key} de l'assemblage h, comme un lien de composant ; la clé d'un handle déjà retenu est reprise
  if(!h)return null;
  let ref=asmCtxRefMemo.get(h);if(ref)return ref;
  const old=asmLinked().map(L=>L.doc&&L.doc.asmCtx).find(c=>c&&c.key&&!c.rel);
  if(old&&typeof idbGet==='function'){
    try{const h2=await idbGet(old.key);if(h2&&typeof h2.isSameEntry==='function'&&await h2.isSameEntry(h))ref={rel:null,key:old.key};}catch(e){}
  }
  if(!ref){try{ref=await asmLinkRef(h);}catch(e){ref=null;}}
  if(ref&&(ref.rel||ref.key))asmCtxRefMemo.set(h,ref);else ref=null;
  return ref;
}
async function asmCtxNoter(h){
  // Avant l'écriture des sources (asmLinksWrite) → nombre de pièces liées dont le contexte a changé
  if(!asm)return 0;
  h=h||(typeof mffHandle!=='undefined'?mffHandle:null);
  const L0=asmLinked();if(!L0.length)return 0;
  const ref=L0.some(L=>asmExtRefsDoc(L.doc).length)?await asmCtxRef(h):null;
  const r=asmRoot(),nom=(r&&(r.name||(r.doc&&r.doc.name)))||asm.name||'Assemblage';
  let n=0;
  L0.forEach(L=>{
    if(!L.doc)return;
    const R=asmExtRefsDoc(L.doc);
    if(!R.length){if(L.doc.asmCtx){delete L.doc.asmCtx;n++;}return;}
    if(!ref)return; // assemblage pas encore enregistré : retenu au prochain enregistrement
    const cibles={};
    R.forEach(q=>{const T=asmPathComp(q.x.path),c=asmComp(T);if(c&&T!==L.id)cibles[T]=c.name;});
    const ctx={rel:ref.rel||null,key:ref.key||null,fname:(h&&h.name)||null,name:nom,comp:L.id,cibles};
    if(JSON.stringify(L.doc.asmCtx||null)!==JSON.stringify(ctx)){L.doc.asmCtx=ctx;n++;}
  });
  return n;
}
/* ── 2. la pièce ouverte seule se recale sur son assemblage ── */
function asmSoloAvec(A,fn){const s=asm;asm=A;try{return fn();}finally{asm=s;}}
function asmSoloNoms(d){
  // « 001, 003 » : pièces visées, d'après le contexte retenu
  const C=d&&d.asmCtx,c=C&&C.cibles?Object.values(C.cibles):[];
  return [...new Set(c)].join(', ');
}
function asmSoloApres(){
  // Fin d'ouverture d'un fichier (mffLoadText) : mise à jour en arrière-plan, sans bloquer l'ouverture
  asmSolo=null;
  if(asm||!asmExtRefsDoc(doc).length)return;
  // après le « enregistré » d'ouverture (mffLoadText : mffMark à 1,5 s) : la mise à jour reste à enregistrer (●)
  setTimeout(()=>{asmSoloMaj(false).catch(e=>{try{log('Mise à jour depuis l’assemblage : '+(e&&e.message||e));}catch(x){}});},1700);
}
async function asmSoloLire(C,demander){
  // Texte de l'assemblage retenu → {txt} ou {why}
  const L={id:'asmCtx',name:C.name,link:{rel:C.rel,key:C.key,name:C.fname}};
  let r=await asmLinkHandle(L,!!demander,'read');
  if(!r.h&&r.perm&&!demander){
    const c=await mffAsk('« '+(doc.name||'La pièce')+' » s’appuie sur '+(asmSoloNoms(doc)||'d’autres pièces')+' de l’assemblage « '+C.name+' ».\nAutoriser la lecture de l’assemblage pour la mettre à jour ?',
      [['ok','Autoriser et mettre à jour',true],['non','Plus tard']]);
    if(c!=='ok')return {why:'lecture non autorisée',plusTard:true};
    r=await asmLinkHandle(L,true,'read');
  }
  if(!r.h)return {why:r.why||'introuvable'};
  try{return {txt:await mffFileText(await r.h.getFile())};}catch(e){return {why:'lecture impossible'};}
}
async function asmSoloSnaps(t,A,cibles){
  // Images (cache) des composants de l'arbre lu ; les autres composants sans image reçoivent une image
  // vide (asmBuildSnapshots ne les rejoue pas : seules les pièces visées comptent)
  const todo=[];
  t.comps.forEach(c=>{if(c!==A&&c.doc){const k=asmCacheKey(c.doc);if(k)todo.push({c,k});}});
  let got={};
  if(todo.length&&asmCacheIdbOK()){
    try{got=await asmCacheRead(todo.map(q=>q.k));}catch(e){got={};}
    const al=[...new Set(todo.map(q=>got[q.k]&&got[q.k].v===ASM_CACHE_V&&got[q.k].alias).filter(k=>k&&!got[k]))];
    if(al.length){try{Object.assign(got,await asmCacheRead(al));}catch(e){}}
  }
  todo.forEach(({c,k})=>{
    let v=got[k];if(v&&v.v===ASM_CACHE_V&&v.alias)v=got[v.alias];
    if(!v||v.v!==ASM_CACHE_V||!Array.isArray(v.items))return;
    try{c._snap=asmCacheUnpack(v,docHashOf(c.doc));}catch(e){}
  });
  t.comps.forEach(c=>{if(c!==A&&!c._snap&&!cibles.includes(c))c._snap={items:[],edges:null,pedges:null,pfaces:null,thr:null,exact:true,hash:'',vide:true};});
}
async function asmSoloSources(cibles){
  // Pièces visées liées : leur source, si elle a changé depuis l'assemblage, remplace la copie qu'il garde
  const out=[];
  for(const c of cibles){
    if(!c.link)continue;
    let r;try{r=await asmLinkHandle(c,false,'read');}catch(e){r={};}
    if(!r||!r.h)continue;
    let txt;try{txt=await mffFileText(await r.h.getFile());}catch(e){continue;}
    if(asmHash(txt)===c.link.sig)continue;
    let b;try{b=JSON.parse(txt);}catch(e){continue;}
    const top=(b&&b.bundle===1&&b.doc)?b.doc:b;
    if(!top||!Array.isArray(top.features))continue;
    if(top.asm&&Array.isArray(top.asm.comps)&&top.asm.comps.length>1)continue; // sous-assemblage : la copie de l'assemblage fait foi
    if(b&&b.bundle===1){try{await bundleStoreCaches(b);}catch(e){}}
    try{c.doc=docFromSerial(top);c.doc.name=c.name;out.push(c.name);}catch(e){}
  }
  return out;
}
async function asmSoloMaj(demander){
  // → asmSolo (état) ou null (rien à faire). demander : clic de l'utilisateur (autorisation possible)
  if(asm||asmSoloBusy)return null;
  const D=doc,R=asmExtRefsDoc(D);if(!R.length)return null;
  const C=D.asmCtx,nm=D.name||'La pièce';
  const fin=(etat,msg,genre)=>{
    if(doc!==D||asm)return null;
    asmSolo={etat,msg:msg||'',nom:C&&C.name||''};
    try{renderTree();}catch(e){}
    if(msg){try{if(genre==='calme')faceEl.textContent=msg;else mffToast(msg,genre||'ok');}catch(e){}}
    try{log('🔗 '+(msg||etat));}catch(e){}
    return asmSolo;
  };
  if(!C)return fin('absent','« '+nm+' » s’appuie sur d’autres pièces, mais ne sait pas encore de quel assemblage : enregistrez une fois l’assemblage pour qu’elle le retienne. Ses liens restent tels quels.','err');
  const lu=await asmSoloLire(C,demander);
  if(doc!==D)return null;
  const garde=' — liens vers '+(asmSoloNoms(D)||'les autres pièces')+' gardés tels quels.';
  if(!lu.txt)return fin('absent',lu.plusTard?'Assemblage « '+C.name+' » non lu'+garde+' Clic sur 🔗 en tête de l’arbre pour mettre à jour.':'Assemblage « '+C.name+' » introuvable ('+lu.why+')'+garde,lu.plusTard?'calme':'err');
  let b;try{b=JSON.parse(lu.txt);}catch(e){return fin('absent','Assemblage « '+C.name+' » illisible'+garde,'err');}
  const top=(b&&b.bundle===1&&b.doc)?b.doc:b;
  if(!top||!top.asm)return fin('absent','« '+C.name+' » n’est plus un assemblage'+garde,'err');
  if(b&&b.bundle===1){try{await bundleStoreCaches(b);}catch(e){}}
  let t=null;try{t=asmTreeFromSerial(top.asm,docFromSerial(top));}catch(e){t=null;}
  if(!t)return fin('absent','Assemblage « '+C.name+' » illisible'+garde,'err');
  const T={name:t.name,root:t.root,comps:t.comps,path:[],active:t.root};
  // la pièce ouverte dans l'arbre : son identifiant retenu, sinon le composant lié au même fichier
  let A=t.comps.find(c=>c.id===C.comp);
  if(!A){const f=String(mffName||D.name||'').toLowerCase();A=t.comps.find(c=>c.link&&String(c.link.rel||c.link.name||'').split(/[\\/]/).pop().replace(/(\.conceptcad(\.gz)?|\.minifusion(\.json)?|\.json)$/i,'').toLowerCase()===f);}
  if(!A)return fin('absent','« '+nm+' » ne fait plus partie de l’assemblage « '+C.name+' »'+garde,'err');
  const path=asmSoloAvec(T,()=>{
    const q=R.map(r=>r.x.ctx).find(p=>Array.isArray(p)&&asmPathComp(p)===A.id);
    return q?q.slice():asmFirstPath(A.id);
  });
  if(!path)return fin('absent','« '+nm+' » n’a plus d’instance dans l’assemblage « '+C.name+' »'+garde,'err');
  const cibles=[...new Set(asmSoloAvec(T,()=>R.map(r=>asmComp(asmPathComp(r.x.path)))).filter(c=>c&&c!==A))];
  if(!cibles.length)return fin('absent','Les pièces visées par « '+nm+' » ne sont plus dans l’assemblage « '+C.name+' »'+garde,'err');
  const srcMaj=await asmSoloSources(cibles);
  await asmSoloSnaps(t,A,cibles);
  // un travail ouvert dans la pièce (esquisse, fonction…) : on attend qu'il soit fermé
  for(let i=0;i<600&&doc===D&&!asm&&asmPartBusy();i++)await new Promise(r=>setTimeout(r,500));
  if(doc!==D||asm||asmSoloBusy||asmPartBusy())return null;
  // ── à partir d'ici, synchrone : l'assemblage est posé, la pièce se recale, on revient à la pièce seule ──
  const avant={mode:typeof asmMode!=='undefined'?asmMode:'part'};
  let bouge=[],change=[];
  asmSoloBusy=true;
  try{
    A.doc=D;A._sane=true;A.link=null;delete A._snap; // la pièce ouverte : son document, jamais sa source
    T.active=A.id;T.path=path;
    asm=T;asmMode='part';
    const need=cibles.filter(c=>!c._snap);
    if(need.length){need.forEach(c=>{try{asmActivate(c.id);}catch(e){}});asmActivate(A.id,path);}
    if(doc!==D)throw new Error('pièce non retrouvée après le rejeu des pièces visées');
    // ce qui a changé, pièce par pièce : position (repère) ou forme (empreinte de son image)
    R.forEach(r=>{
      const c=asmComp(asmPathComp(r.x.path));if(!c||c===A)return;
      const s=asmSkExtSig({ctx:r.x.ctx,path:r.x.path},A.id),o=r.x.sig;
      if(s==null||o==null||s===o)return;
      const i=s.lastIndexOf('|'),j=o.lastIndexOf('|');
      if(s.slice(i)!==o.slice(j))change.push(c.name);else bouge.push(c.name);
    });
    if(asmExtStale().includes(A)){asmExtSync();if(!bouge.length&&!change.length)bouge=cibles.map(c=>c.name);}
  }finally{
    try{t.comps.forEach(c=>{if(c!==A&&c._snap&&!c._snap.vide)asmSnapFree(c._snap);});}catch(e){}
    asm=null;asmMode=avant.mode;asmSoloBusy=false;
    try{asmCtxDraw();}catch(e){}
    try{renderTree();renderProps();refreshParts();buildEdgeOverlay();}catch(e){}
  }
  bouge=[...new Set(bouge)].filter(n=>!change.includes(n));change=[...new Set(change)];
  const quoi=[bouge.length?bouge.join(', ')+(bouge.length>1?' ont bougé':' a bougé'):'',change.length?change.join(', ')+(change.length>1?' ont changé':' a changé'):''].filter(Boolean).join(', ');
  try{mffTitle();}catch(e){}
  if(quoi)return fin('maj','Pièce « '+nm+' » mise à jour depuis l’assemblage « '+C.name+' » : '+quoi+'. À enregistrer.','ok');
  return fin('ok','Pièce « '+nm+' » à jour avec l’assemblage « '+C.name+' »'+(srcMaj.length?' ('+srcMaj.join(', ')+' relu'+(srcMaj.length>1?'s':'')+')':'')+'.','calme');
}
/* ── 3. arbre : ligne d'état en tête, 🔗 sur les esquisses et fonctions liées ── */
function asmSoloIds(){
  // ids des esquisses, constructions et fonctions qui s'appuient sur une autre pièce (pièce seule)
  if(asm)return null;
  const R=asmExtRefsDoc(doc);if(!R.length)return null;
  return new Set(R.map(r=>r.id));
}
function asmSoloTag(id,ids){
  if(!ids||!ids.has(id))return '';
  const C=doc.asmCtx,e=asmSolo&&asmSolo.etat;
  const t=e==='absent'?'Arêtes ou faces d’autres pièces : assemblage '+(C?'« '+C.name+' » ':'')+'non lu, gardées telles quelles':
    'Arêtes ou faces d’autres pièces ('+(asmSoloNoms(doc)||'assemblage')+')'+(C?', lues dans l’assemblage « '+C.name+' »':'');
  return '<span title="'+asmEsc(t)+'" style="flex:none;margin-left:4px;'+(e==='absent'?'color:var(--warn)':'opacity:.75')+'">🔗</span>';
}
function asmSoloTreeLine(L){
  const ids=asmSoloIds();if(!ids)return;
  const C=doc.asmCtx,e=asmSolo&&asmSolo.etat;
  const txt=!C?'Assemblage inconnu':e==='maj'?'Mise à jour depuis « '+C.name+' »':e==='ok'?'À jour avec « '+C.name+' »':e==='absent'?'« '+C.name+' » non lu':'Lecture de « '+C.name+' »…';
  L.push({css:'display:flex;align-items:center;gap:6px;padding:5px 8px;margin:2px 0 6px;border:1px solid var(--border);border-radius:8px;font-size:.72rem;cursor:pointer;'+(e==='absent'||!C?'background:linear-gradient(90deg,rgba(232,179,74,.16),transparent)':''),
    title:(asmSolo&&asmSolo.msg?asmSolo.msg+'\n':'')+'Clic = relire l’assemblage et mettre la pièce à jour',
    kids:[{tag:'span',html:'🔗 '+asmEsc(txt)}],
    on:{click:()=>{asmSoloMaj(true).catch(()=>{});}}});
}
