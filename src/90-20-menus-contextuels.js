/* ---------- menus contextuels ---------- */
let ctxTarget=null;
/* ---- clic droit → export STEP du SEUL corps (arbre + vue 3D) ----
   Le bouton est créé en JS (la coque HTML n'est jamais éditée à la main) et
   n'apparaît que pour un corps (visible via showCtx / showCtx3D). */
let ctxStepBtn=null, ctxStepBtn3d=null;
/* ---- menus : jamais coupés par le bord de l'écran --------------------------
   #ctxMenu / #ctxMenu3D sont position:fixed dans un body overflow:hidden : un
   menu ouvert en bas d'écran était ROGNÉ hors viewport et sa DERNIÈRE entrée
   (l'export STEP du corps, ajoutée après le bloc couleur/transparence de -003)
   devenait invisible — « le menu est ouvert mais je ne trouve plus l'entrée ».
   Le placement passe par ctxPlace : clamp testable en pur (ctxClampPos) +
   garde-fous CSS (max-height + scroll) injecté depuis JS (règle du dépôt :
   la coque ne s'édite jamais à la main). */
function ctxClampPos(x,y,w,h,vw,vh){
  const mx=Math.max(4,vw-w-4), my=Math.max(4,vh-h-4);
  return {left:Math.max(4,Math.min(+x||0,mx)), top:Math.max(4,Math.min(+y||0,my))};
}
function ctxPlace(el,x,y){
  try{
    el.style.left=x+'px';el.style.top=y+'px';
    const w=el.offsetWidth||0, h=el.offsetHeight||0;
    const vw=(typeof window!=='undefined'&&window.innerWidth)||0;
    const vh=(typeof window!=='undefined'&&window.innerHeight)||0;
    if(!(w>0&&h>0&&vw>0&&vh>0))return; // pas de mesure (harnais) : on garde x,y
    const p=ctxClampPos(x,y,w,h,vw,vh);
    el.style.left=p.left+'px';el.style.top=p.top+'px';
  }catch(e){}
}
(function ctxMenuMaxCss(){
  try{
    const st=document.createElement('style');
    st.textContent='#ctxMenu,#ctxMenu3D{max-height:calc(100vh - 8px);overflow-y:auto}';
    (document.head||document.documentElement).appendChild(st);
  }catch(e){}
})();
function showCtx(x,y,t){ctxTarget=t;
  try{const lb=document.querySelector('#ctxMenu button[data-act="look"]');if(lb)lb.style.display=(t&&viewLookTarget(t))?'':'none';}catch(e){} // V1.5.17 : « Regarder » un plan, une esquisse
  $('ctxMenu').style.display='block';ctxPlace($('ctxMenu'),x,y);
  try{ if(ctxStepBtn)ctxStepBtn.style.display=(t&&t.kind==='body')?'':'none'; }catch(e){}
  // style du corps : le menu du CORPS porte la couleur et la transparence (même
  // source que le panneau et que la vue 3D) — masqué ailleurs, comme l'export STEP.
  try{ ctxStyleShow('ctxMenu',!!(t&&t.kind==='body')); ctxStyleSync(); }catch(e){}
  try{ asmCtxSync(t,x,y); }catch(e){} // composant depuis ce corps, déplacer vers un composant (48)
  try{ bmCtxSync('ctxMenu',t); }catch(e){}try{ bsCtxSync('ctxMenu',t); }catch(e){}try{ bcCtxSync('ctxMenu',t); }catch(e){}try{ bmirCtxSync('ctxMenu',t); }catch(e){} // déplacer le corps (85)
  try{ bremCtxSync(t); }catch(e){} // retirer le corps dans la timeline (40)
  try{ if(typeof c3CtxSync==='function')c3CtxSync(t); }catch(e){}} // cotes 3D de cette fonction : cacher / montrer (92)
function hideCtx(){$('ctxMenu').style.display='none';}
function ctxBodyId(t){
  // Cible du clic-droit → CORPS conteneur. L'id affiché n'est PAS toujours celui
  // du corps (en mode maillage, le mesh porte l'id de sa fonction) : c'est CET id
  // qui sert à lire et à écrire la couleur et la transparence, partout.
  if(!t)return null;
  if(t.kind==='body'&&t.id){
    try{ if((doc.bodies||[]).some(e=>e&&e.id===t.id))return t.id; }catch(e){}
    let f=null;
    try{ f=(doc.features||[]).find(x=>x&&x.id===t.id); }catch(e){}
    if(f)return f.body||null;
    let rb=null;
    try{ rb=bodies.find(b=>b&&b.id===t.id); }catch(e){}
    if(rb)return bodyIdOfRuntime(rb);
    return null;
  }
  if(t.kind==='feature'){
    let f=null;
    try{ f=(doc.features||[]).find(x=>x&&x.id===t.id); }catch(e){}
    return f?(f.body||null):null;
  }
  return null;
}
let ctxPieceNext=null; // pièce de STEP sous le clic droit 3D (importPieceAt), lue par showCtx3D
let ctxLookNext=null,ctxLook=null; // V1.5.15 : face sous le clic droit 3D {P, N} pour « Regarder »
function showCtx3D(x,y,bid){ctxTarget={kind:'body',id:bid};const _bd=bodies.find(b=>b.id===bid)||{name:'Pièce'};$('ctx3DTitle').textContent=_bd.name||'Pièce';
  try{ if(ctxStepBtn3d)ctxStepBtn3d.style.display=bid?'':'none'; }catch(e){}
  ctxPieceBtnSync(ctxPieceNext);ctxPieceNext=null;
  ctxLook=ctxLookNext;ctxLookNext=null;try{const lb=document.querySelector('#ctxMenu3D button[data-act="look"]');if(lb)lb.style.display=ctxLook?'':'none';}catch(e){}
  try{
    // ON LIT LA SOURCE, pas le matériau affiché : un fondu d'esquisse ou le cache
    // local changerait artificiellement l'affichage, pas la pièce.
    const _bid=ctxBodyId(ctxTarget);
    const _op=Math.round(bodyOpOf(_bid)*100);
    $('ctxColor').value=cssHex(bodyColorOf(_bid));
    $('ctxOp').value=_op;$('ctxOpV').textContent=_op+'%';
    ctxStyleShow('ctxMenu3D',!!(bid&&!_bd.ghost));
    ctxStyleSync();
  }catch(e){}
  try{ bmCtxSync('ctxMenu3D',bid?ctxTarget:null); }catch(e){}try{ bsCtxSync('ctxMenu3D',bid?ctxTarget:null); }catch(e){}try{ bcCtxSync('ctxMenu3D',bid?ctxTarget:null); }catch(e){}try{ bmirCtxSync('ctxMenu3D',bid?ctxTarget:null); }catch(e){} // déplacer le corps (85)
  try{ bremCtxSync(bid&&!_bd.ghost?ctxTarget:null,'ctxMenu3D'); }catch(e){} // retirer le corps dans la timeline (40)
  try{ rdLookCtxSync(bid&&!_bd.ghost?bid:null); }catch(e){} // matériau de rendu (98-rendu-apparence)
  $('ctxMenu3D').style.display='block';ctxPlace($('ctxMenu3D'),x,y);}
function hideCtx3D(){$('ctxMenu3D').style.display='none';}
document.querySelectorAll('#ctxMenu button').forEach(b=>b.onclick=()=>{
  const t=ctxTarget;hideCtx();if(!t)return;
  if(b.dataset.act==='look'){const L=viewLookTarget(t);if(L)viewLookAt(L.P,L.N);return;} // V1.5.17 : en face du plan, sans perspective
  if(t.kind==='cg'){cgCtxAct(b.dataset.act,t);return;} // construction (79)
  if(t.kind==='sketch3d'){e3CtxAct(b.dataset.act,t.id);return;} // esquisse 3D (55)
  if(b.dataset.act==='rename'){
    const n=prompt('Nouveau nom :',curName(t));if(!n)return;
    if(t.kind==='sketch')doc.sketches.find(s=>s.id===t.id).name=n;
    if(t.kind==='feature')doc.features.find(f=>f.id===t.id).name=n;
    if(t.kind==='body'){try{bodyEntry(t.id).name=n;dirty=true;}catch(e){}}
    markDirty();rebuild();renderProps();
  }
  if(b.dataset.act==='toggle'){
    if(t.kind==='plane'){setOriginVis(t.id,!originVis[t.id]);return;}
    if(t.kind==='sketch'){const s=doc.sketches.find(x=>x.id===t.id);s.visible=!(s.visible!==false);}
    if(t.kind==='feature'){const f=doc.features.find(x=>x.id===t.id);f.visible=!(f.visible!==false);}
    if(t.kind==='body'){try{bodyToggleVis(t.id);}catch(e){}return;}
    markDirty();rebuild();
  }
  if(b.dataset.act==='tl'){
    if(t.kind==='feature'){const f=doc.features.find(x=>x.id===t.id);if(f){tlSetPtr(f);markDirty();rebuild();renderTree();renderProps();}}
    return;
  }
  if(b.dataset.act==='tlclear'){
    if(tlMark!=null){tlSetPtr(null);markDirty();rebuild();renderTree();renderProps();}
    return;
  }
  if(b.dataset.act==='edit'){
    if(t.kind==='sketch')openSketch(t.id);
    if(t.kind==='feature'){const f=doc.features.find(x=>x.id===t.id);if(f&&tlLocked(f)){tlSetPtr(null);markDirty();rebuild();}if(f&&f.sketchId)openSketch(f.sketchId);}
  }
  if(b.dataset.act==='del'){
    if(t.kind==='body'){delBody(t.id);return;} // confirme + cascade + rebuild lui-même
    if(!confirm('Supprimer ?'))return;
    if(t.kind==='sketch'){doc.sketches=doc.sketches.filter(s=>s.id!==t.id);doc.features=doc.features.filter(f=>f.type==='loft'?loftIds(f).indexOf(t.id)<0:f.sketchId!==t.id);}
    if(t.kind==='feature'){delFeature(doc.features.find(x=>x.id===t.id));}
    sel={kind:null,id:null};markDirty();rebuild();renderProps();
  }
});
document.querySelectorAll('#ctxMenu3D button').forEach(b=>b.onclick=()=>{
  const t=ctxTarget;hideCtx3D();
  if(b.dataset.act==='look'){const L=ctxLook;ctxLook=null;if(L)viewLookAt(L.P,L.N);return;} // V1.5.15 : vue en face de la face, sans perspective
  if(!t)return;const bd=bodies.find(x=>x.id===t.id);if(!bd)return;
  if(b.dataset.act==='hide'){bd.visible=false;bd.mesh.visible=false;refreshParts();buildEdgeOverlay();}
  // 👻 = preset de la SLIDER (25 %) : il écrit la même fiche que le curseur et le
  // panneau du corps, il n'y a donc plus d'opacité « à part » qui se désynchronise.
  if(b.dataset.act==='ghost')ctxSetBodyOp(25,true);
  if(b.dataset.act==='isolate')isolate(bd.id);
  if(b.dataset.act==='showall')showAll2();
});
/* ---- STEP SEUL dans son corps : hors chaîne exacte (occReplayBody : importSeul), il
   n'est jamais dans perBody — un STEP ouvert puis réexporté donnait « rien à exporter ».
   On exporte alors son solide exact (importGeom.brep), sans les pièces masquées (👁 de
   l'arborescence : f.hidOcc). Rend [{bodyId,shape}] : handles NEUFS, à supprimer. ---- */
function importVisibleShape(f,brep){
  // V1.8.5 (Fred, MERLIN-43-000) : listes lues sur la fonction seule. Avant, il fallait son affichage
  // (f._mesh) : une pièce rejouée sans être ouverte (PLAN d'assemblage) gardait ses pièces supprimées.
  // importOccShape numérote les occurrences comme importStepOcc : pas besoin de l'affichage.
  const H=new Set([].concat(Array.isArray(f&&f.hidOcc)?f.hidOcc:[],Array.isArray(f&&f.delOcc)?f.delOcc:[])); // V1.3.40 : + supprimées
  if(!H.size)return occShapeCopy(brep);
  return importOccShape(brep,o=>!H.has(o));
}
function importOccShape(brep,keepOcc){
  // Occurrences retenues (keepOcc(n°)) d'un STEP multi-corps, dans leur placement
  // d'assemblage. Même parcours (et donc mêmes n° d'occurrence) qu'importStepOcc.
  const E=occt.TopAbs_ShapeEnum,keep=[];let n=0;
  const typ=s=>{const t=s.ShapeType();return t===E.TopAbs_SOLID?'so':t===E.TopAbs_SHELL?'sh':t===E.TopAbs_FACE?'f':t===E.TopAbs_COMPOUND||t===E.TopAbs_COMPSOLID?'c':'';};
  const visit=(s,own)=>{
    const t=typ(s);
    if(t==='so'||((t==='sh'||t==='f')&&!own)){
      if(keepOcc(n))keep.push(t==='so'?occt.TopoDS.Solid_1(s):t==='sh'?occt.TopoDS.Shell_1(s):occt.TopoDS.Face_1(s));
      n++;own=true;
    }
    if(t==='f'||!t)return;
    const it=new occt.TopoDS_Iterator_2(s,true,true);
    try{while(it.More()){visit(it.Value(),own);it.Next();}}finally{try{it.delete();}catch(e){}}
  };
  visit(brep,false);
  const c=occCompoundOf(keep);
  if(keep.length>1)keep.forEach(s=>{try{s.delete();}catch(e){}});
  return c;
}
function importRejeuSans(f,brep){
  // V1.8.17 : solide de l'import f pour le rejeu, sans ses pièces supprimées (f.delOcc) ; null : le STEP entier.
  // Les faces restantes gardent le nom qu'elles ont dans le STEP entier (rang géométrique, 20-05) : supprimer ou
  // rétablir une pièce ne déplace aucune référence.
  const D=importDelOf(f);let v=null,m=null,m1=null;
  try{
    v=importOccShape(brep,i=>!D.has(i));if(!v)return null;
    m=nomsCarteFaces(v);if(!m||!m.Size())return null;
    const sh=occShapeCopy(v),noms=importFacesRangs(brep);if(!sh||!noms)return sh;
    m1=nomsCarteFaces(brep);
    const L=[];for(let i=1,N=m.Size();i<=N;i++){const x=nomsFaceCle(m,i),j=m1.FindIndex(x);occFree(x);L.push(j>0?f.id+'/~'+noms.rang[j-1]:null);}
    return nomsNomme(sh,(c,t)=>{if(t.length===L.length)L.forEach((n,i)=>{t[i]=n;});});
  }catch(e){return null;}
  finally{[v,m,m1].forEach(x=>{try{if(x)x.delete();}catch(e){}});}
}
function importFacesRangs(brep){
  // Rang des faces d'un import dans leurs noms (« im_3/~12 ») : même ordre que nomsCompleter (20-05) — centre (x, y, z),
  // puis rang dans la carte des faces. → {ordre : [indice de carte], rang : [indice de carte → rang, dès 1]}
  for(const g=nomsCentresAvance(brep);!g.next().done;);
  const C=NOMS_AVANCE.get(brep);if(!C)return null;
  const ordre=C.map((c,i)=>i).sort((a,b)=>(C[a][0]-C[b][0])||(C[a][1]-C[b][1])||(C[a][2]-C[b][2])||(a-b)),rang=[];
  ordre.forEach((i,k)=>{rang[i]=k+1;});
  return {ordre,rang};
}
function importLoneShapes(FR,bid){
  const out=[];
  try{
    if(typeof importGeom==='undefined'||!doc.bodies||!doc.bodies.length)return out;
    const b0=doc.bodies[0].id,by={},done=new Set((FR&&FR.perBody||[]).map(p=>p.bodyId));
    const feats=(doc.features||[]).filter(f=>f&&f.visible!==false);
    const consumed=new Set();feats.forEach(f=>{if(f.type==='combine'&&!f.keep)(f.tools||[]).forEach(t=>consumed.add(t));});
    feats.forEach(f=>{const b=(f.body&&doc.bodies.some(e=>e.id===f.body))?f.body:b0;(by[b]=by[b]||[]).push(f);});
    Object.keys(by).forEach(b=>{
      if((bid&&b!==bid)||done.has(b)||consumed.has(b)||!by[b].every(f=>f.type==='import'))return;
      by[b].forEach(f=>{
        const e=importGeom.get(f.id);if(!e||!e.brep)return;
        let sh=null;try{sh=importVisibleShape(f,e.brep);}catch(err){sh=null;}
        if(sh)out.push({bodyId:b,shape:sh});
      });
    });
  }catch(e){}
  return out;
}
async function stepSaveShapes(shapes,nm,sch,tgt){
  // Écrit les formes en STEP dans tgt (cadPickSave) — export du corps, d'une pièce.
  const path='/b.stp'; // chemin court fixe (cf. /o.stp de l'export global)
  try{occt.FS.unlink(path);}catch(e){}
  const bytes=occWriteStep(shapes,path,sch);
  const blob=new Blob([bytes],{type:'application/step'});
  try{occt.FS.unlink(path);}catch(e){}
  tgt=tgt||{name:cadFileBase(nm)+'.step'};
  await cadWriteFile(tgt,blob);
  faceEl.textContent='STEP '+stepLabel(sch)+' « '+nm+' » exporté dans « '+tgt.name+' » ('+(bytes.length/1024).toFixed(1)+' Ko).';
}
/* ---- Une PIÈCE (ou un sous-ensemble) d'un STEP multi-corps, seule : clic droit sur sa
   ligne de l'arborescence, ou sur elle dans la vue 3D. Placement d'assemblage gardé. ---- */
async function importPieceExport(fid,occ,nm){
  nm=String(nm||'pièce').replace(/:\d+$/,'');
  let sh=null;
  try{
    if(!occHas())throw new Error('OCCT indisponible (chargement en cours ou échec — servez la page en http://)');
    const e=typeof importGeom!=='undefined'?importGeom.get(fid):null;
    if(!e||!e.brep)throw new Error('solide exact du STEP indisponible (réimportez le fichier)');
    const sch=await stepAskSchema('Export STEP « '+nm+' »');
    if(!sch)return;
    const tgt=await cadPickSave(nm,'step','Fichier STEP','application/step');
    if(!tgt){cadExportCancelled('STEP');return;}
    faceEl.textContent='Export STEP « '+nm+' » : pré-test…';
    const pok=(await occExportPreflight());
    if(!pok[0])throw new Error(pok[1]||'pré-test impossible');
    const S=new Set(occ||[]),FR=typeof importFeatFind==='function'?importFeatFind(fid):null,Dl=new Set(FR&&Array.isArray(FR.f.delOcc)?FR.f.delOcc:[]);
    sh=importOccShape(e.brep,o=>S.has(o)&&!Dl.has(o)); // V1.3.40 : sans les pièces supprimées
    if(!sh)throw new Error('pièce introuvable dans le solide du STEP');
    await stepSaveShapes([sh],nm,sch,tgt);
  }catch(e){
    const msg=String((e&&e.message)||e||'erreur');
    faceEl.textContent='Export STEP « '+nm+' » : '+msg;
    try{alert('Export STEP de « '+nm+' » impossible : '+msg);}catch(_){}
  }finally{
    try{ if(sh)sh.delete(); }catch(e){}
  }
}
function importPieceAt(mesh,fi){
  // Pièce d'un import sous le triangle fi : {fid, occ:[n°], name} — nom de sa feuille
  // dans l'arborescence du STEP. null hors STEP multi-corps.
  try{
    const b=bodies.find(x=>x&&x.mesh===mesh&&(x.kind==='import'||importGrosBody(x))); // V1.6.21 : + gros STEP suivi de fonctions
    const g=mesh&&mesh.geometry,O=g&&g.userData&&g.userData.impOcc;
    if(!b||!O||fi==null)return null;
    const gr=(g.userData.occGroups||[]).find(r=>fi>=r.start&&fi<r.start+r.count);
    const o=gr?O.faceOcc[gr.f]:undefined;
    if(o===undefined||o<0)return null;
    const fid=g.userData.impBody?g.userData.impBody.fid:(b.ref||b.id),f=(doc.features||[]).find(x=>x&&x.id===fid);
    let name=null;
    const walk=n=>{(n.k||[]).forEach(c=>{if(name)return;if(!c.k.length&&c.o.length===1&&c.o[0]===o)name=c.n;else walk(c);});};
    if(O.tree)walk(O.tree);
    return {fid,occ:[o],name:name||((f&&f.name)||'STEP')+' — pièce '+(o+1)};
  }catch(e){return null;}
}
let ctxPieceBtn3d=null,ctxPiece3d=null;
function ctxPieceBtnSync(p){
  // Bouton « Exporter cette pièce » du menu 3D : visible sur une pièce de STEP multi-corps.
  ctxPiece3d=p||null;
  try{
    if(!ctxPieceBtn3d){
      const b=document.createElement('button');b.dataset.act='steppiece';
      b.title='Géométrie exacte de SEULEMENT cette pièce du STEP (placement d’assemblage gardé).';
      b.onclick=function(){const q=ctxPiece3d;try{hideCtx3D();}catch(e){}if(q)importPieceExport(q.fid,q.occ,q.name);};
      // juste AVANT l'export du corps, qui reste la dernière entrée (test_ctx_menu_viewport)
      const M=$('ctxMenu3D');if(ctxStepBtn3d&&ctxStepBtn3d.parentNode===M)M.insertBefore(b,ctxStepBtn3d);else M.appendChild(b);
      ctxPieceBtn3d=b;
      // V0.99.40 : couleur de la pièce cliquée
      const cb=document.createElement('button');cb.dataset.act='piececol';
      cb.title='Choisir la couleur de cette pièce du STEP (affichage seul, Ctrl+Z pour annuler) — reprise en assemblage';
      cb.onclick=function(){const q=ctxPiece3d;try{hideCtx3D();}catch(e){}if(q)importPieceColorPick(q.fid,q.occ,q.name);};
      M.insertBefore(cb,b);ctxPieceBtn3d._col=cb;
      // V1.8.31 : matériau de la pièce — le petit menu de la pièce (celui de l'arborescence), au même endroit
      const mb=document.createElement('button');mb.dataset.act='piecemat';
      mb.title='Matériau de cette pièce du STEP : sa couleur et son aspect en vue réaliste et au RENDU (Ctrl+Z pour annuler)';
      mb.onclick=function(){const q=ctxPiece3d,r=M.getBoundingClientRect();try{hideCtx3D();}catch(e){}if(q)importPieceMenu(r.left,r.top,q.fid,q.occ,q.name);};
      M.insertBefore(mb,b);ctxPieceBtn3d._mat=mb;
      // V1.8.17 : sortie du STEP, elle devient un composant (90-35)
      const kb=document.createElement('button');kb.dataset.act='piececomp';kb.title=IMPORT_COMP_AIDE;
      kb.onclick=function(){const q=ctxPiece3d;try{hideCtx3D();}catch(e){}if(q)importPieceComposant(q.fid,q.occ,q.name);};
      M.insertBefore(kb,b);ctxPieceBtn3d._comp=kb;
    }
    ctxPieceBtn3d.style.display=p?'':'none';
    if(ctxPieceBtn3d._col){ctxPieceBtn3d._col.style.display=p?'':'none';if(p)ctxPieceBtn3d._col.textContent='🎨 Couleur de « '+String(p.name).replace(/:\d+$/,'')+' »…';}
    if(ctxPieceBtn3d._mat){ctxPieceBtn3d._mat.style.display=p?'':'none';if(p)ctxPieceBtn3d._mat.textContent='🧪 Matériau de « '+String(p.name).replace(/:\d+$/,'')+' »…';}
    if(ctxPieceBtn3d._comp){ctxPieceBtn3d._comp.style.display=p&&importPieceComposable(p.fid)?'':'none';if(p)ctxPieceBtn3d._comp.textContent='🧩 Sous-composant depuis « '+String(p.name).replace(/:\d+$/,'')+' »';}
    if(p)ctxPieceBtn3d.textContent='⬇ Exporter la pièce « '+String(p.name).replace(/:\d+$/,'')+' » en STEP';
  }catch(e){}
}
function importPieceMenu(x,y,fid,occ,name,path){ // path : instance du composant qui porte le STEP (arbre de l'assemblage)
  // Clic droit sur une ligne de l'arborescence d'un STEP : petit menu de la pièce.
  let m=$('ctxPiece');
  if(!m){
    m=document.createElement('div');m.id='ctxPiece';
    const st=document.createElement('style');
    st.textContent='#ctxPiece{display:none;position:fixed;z-index:5000;min-width:200px;background:rgba(28,28,32,.96);border:1px solid var(--border);border-radius:9px;padding:5px;box-shadow:0 12px 32px rgba(0,0,0,.6)}'+
      '#ctxPiece button{display:block;width:100%;text-align:left;background:none;border:none;padding:7px 10px;font-size:.82rem;border-radius:6px}'+
      '#ctxPiece .ttl{font-size:.72rem;color:var(--muted);padding:5px 10px}';
    (document.head||document.documentElement).appendChild(st);
    document.body.appendChild(m);
    document.addEventListener('mousedown',e=>{if(m.style.display!=='none'&&!m.contains(e.target))m.style.display='none';},true);
    document.addEventListener('keydown',e=>{if(e.key==='Escape')m.style.display='none';});
  }
  m.innerHTML='';
  const t=document.createElement('div');t.className='ttl';t.textContent=name;m.appendChild(t);
  const b=document.createElement('button');b.dataset.act='steppiece';
  b.textContent='⬇ Exporter '+(occ.length>1?'ce sous-ensemble':'cette pièce')+' en STEP';
  b.title='Géométrie exacte de SEULEMENT '+(occ.length>1?'ces '+occ.length+' pièces':'cette pièce')+' (placement d’assemblage gardé).';
  b.onclick=()=>{m.style.display='none';importPieceExport(fid,occ,name);};
  m.appendChild(b);
  // V0.99.40 : couleur de la pièce (ou du sous-ensemble), une à une
  const cb=document.createElement('button');cb.dataset.act='piececol';
  cb.textContent='🎨 Couleur de '+(occ.length>1?'ce sous-ensemble…':'cette pièce…');
  cb.title='Choisir sa couleur (affichage seul, enregistrée, Ctrl+Z pour annuler) — reprise en assemblage';
  cb.onclick=()=>{m.style.display='none';importPieceColorPick(fid,occ,name);};
  m.appendChild(cb);
  const FR=typeof importFeatFind==='function'?importFeatFind(fid):null,f=FR&&FR.f;
  if(f&&f.occCol&&occ.some(o=>f.occCol[o]!=null)){
    const rb=document.createElement('button');rb.dataset.act='piececol0';rb.textContent='↺ Couleur automatique';
    rb.title='Retire la couleur choisie : celle du coloriage du STEP, ou du corps';
    rb.onclick=()=>{m.style.display='none';importSetOccCol(fid,occ,null);};m.appendChild(rb);
  }
  // V1.8.31 : matériau de la pièce (Fred, 17/12 : couleur « de type CAO ou rendu ») — sa couleur et son fini,
  // dans la vue (Matériaux réalistes) et l'atelier RENDU, comme le matériau d'un corps (12-materiaux)
  if(f){
    const MM=f.occMat||{},k0=MM[occ[0]]&&occ.every(o=>MM[o]===MM[occ[0]])?MM[occ[0]]:null;
    const row=document.createElement('div');row.className='ttl';row.dataset.act='piecemat';
    row.textContent='🧪 Matériau :';
    row.title='Matériau de '+(occ.length>1?'ce sous-ensemble':'cette pièce')+' : sa couleur et son aspect (métal, plastique, verre…) en vue réaliste et au RENDU. Ctrl+Z pour annuler.';
    const sel=matSelect(k0,k=>{m.style.display='none';importSetOccMat(fid,occ,k);
      try{faceEl.textContent='Matériau de « '+String(name).replace(/:\d+$/,'')+' » : '+(k?matDef(k).nom:'aucun')+'  —  Ctrl+Z pour annuler.';}catch(e){}},'— Aucun —');
    sel.style.cssText='margin-left:6px;max-width:170px;font-size:.78rem';
    row.appendChild(sel);m.appendChild(row);
  }
  // V1.3.40 : transparence de la pièce / du sous-ensemble (image d'assemblage)
  if(f){
    const G=f.occGl||{},cur=G[occ[0]]!=null?Math.round((1-G[occ[0]])*100):0;
    const row=document.createElement('div');row.className='ttl';row.dataset.act='piecegl';
    row.textContent='◐ Transparence :';
    row.title='Transparence de '+(occ.length>1?'ce sous-ensemble':'cette pièce')+' dans l’assemblage (Ctrl+Z pour annuler)';
    [0,30,60,85].forEach(t=>{const x=document.createElement('button');x.textContent=t?t+' %':'aucune';
      x.style.cssText='display:inline-block;width:auto;padding:3px 7px;margin-left:4px'+(t===cur?';outline:1px solid var(--accent,#0a84ff)':'');
      x.onclick=()=>{m.style.display='none';importSetOccGl(fid,occ,t?1-t/100:null);};row.appendChild(x);});
    m.appendChild(row);
  }
  // V1.8.17 : la sortir du STEP et en faire un composant, pour la contraindre (Fred, 16/12 — 90-35)
  if(importPieceComposable(fid)){
    const kb=document.createElement('button');kb.dataset.act='piececomp';
    kb.textContent='🧩 Créer un sous-composant';
    kb.title=IMPORT_COMP_AIDE;
    kb.onclick=()=>{m.style.display='none';importPieceComposant(fid,occ,name,path);};
    m.appendChild(kb);
  }
  // V1.3.40 : supprimer les pièces inutiles (Fred, 03/12) — retirées de la vue, de l'arborescence,
  // de l'assemblage et des exports ; « ♻ … rétablir » sous l'arborescence, ou Ctrl+Z
  if(f){
    const db=document.createElement('button');db.dataset.act='piecedel';
    db.textContent='🗑 Supprimer '+(occ.length>1?'ce sous-ensemble ('+occ.length+' pièces)':'cette pièce');
    db.title='Retire '+(occ.length>1?'ces pièces':'cette pièce')+' du STEP (vue, assemblage, exports). Ctrl+Z ou « ♻ rétablir » en bas de l’arborescence pour les retrouver.';
    db.onclick=()=>{m.style.display='none';importDelSet(fid,occ,true);
      try{faceEl.textContent='🗑 « '+String(name).replace(/:\d+$/,'')+' » supprimé du STEP  —  Ctrl+Z pour annuler.';}catch(e){}};
    m.appendChild(db);
    // V1.8.10 : pour de bon — retirées du fichier STEP rangé (90-34)
    if(f.src&&f.src.fmt==='step'){
      const dd=document.createElement('button');dd.dataset.act='piecedeldef';
      dd.textContent='✂ Supprimer définitivement';
      dd.title='Retire '+(occ.length>1?'ces pièces':'cette pièce')+' du fichier STEP rangé dans la pièce : plus léger, plus rapide. Ctrl+Z possible tant que la pièce reste ouverte.';
      dd.onclick=()=>{m.style.display='none';importSupprimerDefinitif(fid,occ);};
      m.appendChild(dd);
    }
  }
  try{hideCtx();hideCtx3D();}catch(e){}
  m.style.display='block';ctxPlace(m,x,y);
}
/* ---- export STEP du corps : la shape vient de perBody (occFinalShape), donc
   SEULEMENT ce corps — jamais le composé de tous les corps. ---- */
async function ctxExportStep(bid){
  let nm='corps';
  try{ nm=(bodyEntryOf(bid)||{}).name||bid||'corps'; }catch(e){}
  let FR=null,lone=[];
  try{
    if(!occHas())throw new Error('OCCT indisponible (chargement en cours ou échec — servez la page en http://)');
    const sch=await stepAskSchema('Export STEP « '+nm+' »');
    if(!sch)return;
    const tgt=await cadPickSave(nm,'step','Fichier STEP','application/step');
    if(!tgt){cadExportCancelled('STEP');return;}
    faceEl.textContent='Export STEP « '+nm+' » : pré-test…';
    const pok=(await occExportPreflight());
    if(!pok[0])throw new Error(pok[1]||'pré-test impossible');
    FR=occFinalShape();
    let pb=(FR.perBody||[]).filter(p=>p.bodyId===bid);
    if(!pb.length)pb=lone=importLoneShapes(FR,bid); // STEP seul dans ce corps
    if(!pb.length)throw new Error('rien à exporter : aucune fonction visible de ce corps dans le rejeu (⏻ éteint ?)');
    await stepSaveShapes(pb.map(p=>p.shape),nm,sch,tgt);
  }catch(e){
    const msg=String((e&&e.message)||e||'erreur');
    faceEl.textContent='Export STEP « '+nm+' » : '+msg;
    try{alert('Export STEP de « '+nm+' » impossible : '+msg);}catch(_){}
  }finally{
    try{ if(FR)occCleanup(FR,null); }catch(e){}
    lone.forEach(p=>{try{p.shape.delete();}catch(e){}});
  }
}
function ctxStepBtnMake(menuId){
  try{
    const b=document.createElement('button');
    b.dataset.act='step';
    b.textContent='⬇ Exporter ce corps en STEP';
    b.title='Géométrie exacte (OCCT) de SEULEMENT ce corps : téléchargement du fichier .step.';
    b.onclick=function(){
      const t=ctxTarget;
      try{ if(menuId==='ctxMenu')hideCtx(); else hideCtx3D(); }catch(e){}
      if(!t||t.kind!=='body'||!t.id)return;
      // En mode maillage l'id cliqué est celui de la FONCTION : le corps conteneur
      // est celui que perBody connaît (bodyId) — sans quoi aucun solide n'est trouvé.
      let cid=null;try{cid=ctxBodyId(t);}catch(e){}
      ctxExportStep(cid||t.id);
    };
    $(menuId).appendChild(b);
    return b;
  }catch(e){ return null; }
}
/* ── Style du corps dans les DEUX menus : deux miroirs d'une seule source ─────
   La coque de la vue 3D porte déjà la rangée « couleur » et la rangée
   « transparence » ; on lui ajoute le nuancier. Le menu de l'arbre est monté EN
   JS (règle du dépôt : on ne touche jamais la coque à la main). Une seule paire
   de fonctions écrit dans doc.bodies[] — donc panneau, arbre et vue 3D ne peuvent
   plus diverger, et il n'y a plus de bouton « Auto ». */
function ctxSetBodyColor(c,commit){
  try{
    const bid=ctxBodyId(ctxTarget);
    if(!bid||!(c>0))return;
    setBodyColor(bid,c);           // source unique
    applyBodyStyleLive(bid);       // écran immédiat, aucun rejeu
    try{renderTree();}catch(e){}
    ctxStyleSync();                // l' AUTRE miroir suit
    if(commit){markDirty();try{renderProps();}catch(e){}}
  }catch(e){}
}
function ctxSetBodyOp(pct,commit){
  try{
    const bid=ctxBodyId(ctxTarget);
    if(!bid)return;
    const v=Math.max(15,Math.min(100,Math.round(+pct||100)));
    setBodyOp(bid,v/100);          // source unique
    applyBodyStyleLive(bid);
    ctxStyleSync();
    if(commit){markDirty();try{renderProps();}catch(e){}}
  }catch(e){}
}
function ctxSetBodyGlass(pct,commit){
  // 2026-10-16-011 : transparence VRAIE depuis le clic droit (même source que le panneau)
  try{
    const bid=ctxBodyId(ctxTarget);if(!bid)return;
    const v=Math.max(0,Math.min(90,Math.round(+pct||0)));
    setBodyGlass(bid,1-v/100);applyBodyStyleLive(bid);try{buildEdgeOverlay();}catch(e){}
    ctxStyleSync();
    if(commit){markDirty();try{renderProps();}catch(e){}}
  }catch(e){}
}
function ctxGlassRow(menu){
  const ro=document.createElement('div');ro.className='ctxRow';
  const io=document.createElement('span');io.title='Transparence (on voit l’intérieur, identique au panneau)';io.textContent='🫧';ro.appendChild(io);
  const gi=document.createElement('input');gi.type='range';gi.min='0';gi.max='90';gi.value='0';gi.title='Transparence du corps';
  const gv=document.createElement('span');gv.className='ctxOpV';gv.textContent='0%';
  ro.appendChild(gi);ro.appendChild(gv);
  gi.addEventListener('input',()=>ctxSetBodyGlass(gi.value,false));
  gi.addEventListener('change',()=>ctxSetBodyGlass(gi.value,true));
  ctxStyleReg.push({menu,wrap:ro,g:gi,gv});
  return ro;
}
(function ctxStyleInit(){
  try{
    const wire=(c,o)=>{
      const hex=()=>{const m=/^#?([0-9a-fA-F]{6})$/.exec(String(c.value||'').trim());return m?parseInt(m[1],16):null;};
      c.addEventListener('input',()=>{const v=hex();if(v!=null)ctxSetBodyColor(v,false);});
      c.addEventListener('change',()=>{const v=hex();if(v!=null)ctxSetBodyColor(v,true);});
      o.addEventListener('input',()=>ctxSetBodyOp(o.value,false));
      o.addEventListener('change',()=>ctxSetBodyOp(o.value,true));
    };
    // 1) vue 3D — rangées existantes dans la coque + nuancier inséré entre elles
    const c3=$('ctxColor'),o3=$('ctxOp'),v3=$('ctxOpV');
    if(c3&&o3&&c3.parentElement&&o3.parentElement){
      const host=c3.parentElement.parentElement;
      const sw=swatchRow(hx=>ctxSetBodyColor(hx,true),'ctxRow');
      if(host&&host.insertBefore)host.insertBefore(sw,o3.parentElement);
      ctxStyleReg.push({menu:'ctxMenu3D',wrap:c3.parentElement,c:c3,o:o3,v:v3});
      ctxStyleReg.push({menu:'ctxMenu3D',wrap:sw,s:sw});
      wire(c3,o3);
      o3.title='Intensité du corps';try{o3.previousElementSibling.title='Intensité (estompe la pièce sur le fond)';}catch(e){}
      const g3=ctxGlassRow('ctxMenu3D');if(host&&host.insertBefore)host.insertBefore(g3,o3.parentElement.nextSibling);
    }
    // 2) arbre — rangées fabriquées en JS, en bas du menu
    const menu=$('ctxMenu');
    if(menu){
      const wrap=document.createElement('div');wrap.className='ctxWrap';
      const rc=document.createElement('div');rc.className='ctxRow';
      const ic=document.createElement('span');ic.title='Couleur du corps (la même partout)';ic.textContent='🎨';rc.appendChild(ic);
      const ci=document.createElement('input');ci.type='color';ci.value='#0a84ff';ci.title='Couleur du corps';
      rc.appendChild(ci);
      const sw=swatchRow(hx=>ctxSetBodyColor(hx,true),'ctxRow');
      const ro=document.createElement('div');ro.className='ctxRow';
      const io=document.createElement('span');io.title='Intensité du corps (estompe la pièce sur le fond)';io.textContent='🔆';ro.appendChild(io);
      const oi=document.createElement('input');oi.type='range';oi.min='15';oi.max='100';oi.value='100';
      const ov=document.createElement('span');ov.className='ctxOpV';ov.textContent='100%';
      ro.appendChild(oi);ro.appendChild(ov);
      wrap.appendChild(rc);wrap.appendChild(sw);wrap.appendChild(ro);wrap.appendChild(ctxGlassRow('ctxMenu'));
      menu.appendChild(wrap);
      ctxStyleReg.push({menu:'ctxMenu',wrap:wrap,c:ci,o:oi,v:ov});
      ctxStyleReg.push({menu:'ctxMenu',wrap:wrap,s:sw});
      wire(ci,oi);
    }
  }catch(e){}
})();
// Créés APRÈS les deux boucles ci-dessus : la boucle du runtime ne les voit donc
// pas (aucun écrasement de onclick) et le stub de test ne la passe pas non plus.
ctxStepBtn=ctxStepBtnMake('ctxMenu');
ctxStepBtn3d=ctxStepBtnMake('ctxMenu3D');
const curName=t=>{if(t.kind==='plane')return 'Plan '+t.id;if(t.kind==='cg')return (cgGet(t.id)||{}).name;if(t.kind==='sketch')return(doc.sketches.find(s=>s.id===t.id)||{}).name;if(t.kind==='feature')return(doc.features.find(f=>f.id===t.id)||{}).name;if(t.kind==='body')return String((bodies.find(b=>b.id===t.id)||{}).name||'').replace(/ · .*$/,'');return'';};

/* ---------- coupe : voir 91-coupe-section.js (axe X / Y / Z, remplissage des faces coupées) ---------- */
