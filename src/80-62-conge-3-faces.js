// V1.3.10 : congé 3 faces dans la fenêtre Congé (Fred, 30/11 : « On sélectionne celle du milieu et il retrouve
// automatiquement les 2 faces adjacentes et fait un congé unique tangent aux 3 faces »). Type « Congé 3 faces »
// à côté du congé sur arêtes ; un clic sur une face = ajouter / retirer ; le rayon est trouvé tout seul (la
// boule qui touche les deux flancs et le dessus). Calcul : 20-62-conge-trois-faces.js.
function x3RayonTexte(r){
  if(!r)return '';
  const f=v=>String(+(+v).toFixed(2)).replace('.',',');
  return Math.abs(r[1]-r[0])<0.005?'R '+f(r[0]):'R '+f(r[0])+' → '+f(r[1]);
}
function x3Info(f){
  const n=(f.f3||[]).length;
  return '⤢ Congé 3 faces : '+n+' face(s) du milieu, arrondies d’un flanc à l’autre'+
    (x3Rayons.has(f.id)?' · '+x3Rayons.get(f.id).map(x3RayonTexte).join(' · '):'')+
    ' — le rayon est trouvé tout seul (moitié de l’épaisseur sur une nervure droite).';
}
function x3MemeFace(a,b){
  if(!a||!b||!a.pos||!b.pos)return false;
  const d=Math.hypot(a.pos[0]-b.pos[0],a.pos[1]-b.pos[1],a.pos[2]-b.pos[2]);
  return d<0.02&&(!a.dim||!b.dim||a.dim.every((v,i)=>Math.abs(v-b.dim[i])<0.02));
}
function x3TypeRow(p,ed){
  const row=document.createElement('div');row.className='pnl-row';
  const l=document.createElement('label');l.textContent='Type';row.appendChild(l);
  const s=document.createElement('select');s.id='xCongeType';
  [['a','Congé sur arêtes'],['3f','Congé 3 faces (face du milieu)']].forEach(o=>{const op=document.createElement('option');op.value=o[0];op.textContent=o[1];s.appendChild(op);});
  s.value=filModeX.mode3f?'3f':'a';
  s.title='Congé 3 faces : cliquez le dessus d’une nervure ; ses deux flancs sont trouvés tout seuls et le dessus devient un arrondi tangent aux trois faces.';
  s.onclick=e=>e.stopPropagation();
  s.onchange=()=>{
    filModeX.mode3f=s.value==='3f';
    filModeX._prevSig=null;filModeX._prevMsg=null;filModeX._failSig=null;xHover=null;
    xPrevRemove();xPreviewUpdate();renderExactPanel();paintExact();
    faceEl.textContent=filModeX.mode3f
      ?'Congé 3 faces : cliquez la face du milieu (le dessus d’une nervure) — ses deux voisines sont trouvées toutes seules.'
      :'Congé exact : cliquez des arêtes vives.';
  };
  row.appendChild(s);p.appendChild(row);
}
function x3Panel(p,ed){
  const fx=filModeX;
  const nt=document.createElement('div');nt.className='note';nt.style.marginTop='4px';
  nt.textContent='Clic sur une face = l’ajouter / la retirer. Les deux faces qui la bordent de part et d’autre sont trouvées toutes seules ; '+
    'l’arrondi touche les trois faces, son rayon suit l’épaisseur (nervure dépouillée, amincie ou courbe comprises).';
  p.appendChild(nt);
  if(fx.f3.length){
    const pv=document.createElement('div');pv.className='note';pv.style.marginTop='4px';
    pv.textContent=xPrevBody?'🟠 Aperçu : la pièce telle qu’elle sera, l’arrondi en orange.'
      :(fx._prevMsg?'⚠️ Aperçu impossible — '+fx._prevMsg:'🟠 Aperçu en cours…');
    p.appendChild(pv);
  }
  const lst=document.createElement('div');lst.className='col';lst.style.marginTop='6px';lst.style.maxHeight='220px';lst.style.overflow='auto';
  if(!fx.f3.length)lst.innerHTML='<span class="note">Aucune face choisie.</span>';
  fx.f3.forEach((r,i)=>{
    const rr=fx._r3&&fx._r3[i];
    const row=mfPickRow(null,'Face '+(i+1),rr?x3RayonTexte(rr):'',{title:'Face du milieu · ('+(r.pos||[]).map(v=>(+v).toFixed(1)).join(', ')+')'});
    const ic=document.createElement('span');ic.className='mf-pick-i';ic.textContent='⤢';row.insertBefore(ic,row.firstChild);
    const xv=document.createElement('span');xv.className='mf-pick-x';xv.textContent='✕';xv.title='Retirer';
    xv.onclick=e=>{e.stopPropagation();fx.f3.splice(i,1);if(fx._r3)fx._r3.splice(i,1);fx._prevSig=null;xPreviewUpdate();renderExactPanel();};
    row.appendChild(xv);lst.appendChild(row);
  });
  p.appendChild(lst);
  const row=document.createElement('div');row.className='pnl-btns';row.style.marginTop='8px';
  const ok=document.createElement('button');ok.className='primary';ok.textContent=ed?'✔ Enregistrer':'✔ Appliquer';
  ok.onclick=applyExactFillet;row.appendChild(ok);
  const q=document.createElement('button');q.textContent=ed?'✖ Annuler':'Quitter';q.onclick=()=>exitFilletMode();
  row.appendChild(q);p.appendChild(row);
}
function x3Toggle(e){
  const fx=filModeX;if(!fx)return;
  const h=pick(e);
  if(!h||!h.object||!h.object.geometry){faceEl.textContent='Congé 3 faces : cliquez la face du milieu (le dessus d’une nervure).';return;}
  const hit=occFaceOfHit(h.object,h.faceIndex);
  if(!hit||!hit.face){faceEl.textContent='Congé 3 faces : face illisible ici.';return;}
  let ref=null,res=null;
  try{
    ref=occFaceRefAny(hit.face);
    if(!ref){faceEl.textContent='Congé 3 faces : face illisible ici.';return;}
    const i=fx.f3.findIndex(r=>x3MemeFace(r,ref));
    if(i>=0){
      fx.f3.splice(i,1);if(fx._r3)fx._r3.splice(i,1);fx._prevSig=null;
      xPreviewUpdate();renderExactPanel();
      faceEl.textContent='Congé 3 faces : face retirée — '+fx.f3.length+' face(s).';
      return;
    }
    res=occCongeTroisFaces(hit.bd.shape||occLive.shape,hit.face);
  }finally{occFree(hit.face);}
  if(!res||res.err){faceEl.textContent='Congé 3 faces : impossible sur cette face — '+((res&&res.err)||'calcul impossible')+'.';return;}
  occFree(res.shape);
  ref._bid=hit.bd.id;
  try{const a=xAnchorFor(ref.pos);if(a)ref.anchor=a;}catch(err){}
  fx.f3.push(ref);
  fx._r3=(fx._r3||[]).slice(0,fx.f3.length-1);fx._r3.push(res.r);
  fx._prevSig=null;
  xPreviewUpdate();renderExactPanel();
  faceEl.textContent='Congé 3 faces : face '+fx.f3.length+' — arrondi '+x3RayonTexte(res.r)+' d’un flanc à l’autre. « Appliquer » valide.';
}
function x3PreviewUpdate(){
  const fx=filModeX;if(!fx)return;
  const F=fx.f3||[];
  if(!F.length||!occLive||!occLive.shape){xPrevRemove();fx._prevSig=null;return;}
  const sig='3f|'+JSON.stringify(F.map(r=>[r.pos,r.dim]));
  if(fx._prevSig===sig)return;
  const ed=fx.editing?doc.features.find(x=>x.id===fx.editing):null;
  const bid=(F.find(r=>r._bid)||{})._bid||(ed&&ed.body);
  const L=bodies.filter(b=>b&&b.kind==='body'&&!b.ghost&&!b.preview&&b.shape);
  const bd=L.find(b=>b.id===bid);
  const tb=(bd&&L.length>1)?{b:bd}:null;
  const base=tb?bd.shape:occLive.shape;
  const r=occApply3F(base,{mode3f:true,f3:F.map(x=>Object.assign({},x))});
  if(!r.shape||r.shape===base){
    fx._prevMsg=r.warnings.join(' · ')||'aperçu impossible';fx._prevSig=null;
    xPrevRemove();faceEl.textContent='Congé 3 faces : '+fx._prevMsg;
    return;
  }
  xPreviewShow(r.shape,base,tb,sig);
  if(r.warnings.length){fx._prevMsg=r.warnings.join(' · ');faceEl.textContent='Congé 3 faces : '+fx._prevMsg;}
}
function x3Apply(ed){
  const fx=filModeX;
  if(!fx.f3.length){faceEl.textContent='Congé 3 faces : cliquez au moins une face du milieu.';return;}
  const net=r=>JSON.parse(JSON.stringify(r,(k,v)=>k&&k[0]==='_'?undefined:v));
  const F=fx.f3.map(net);
  const bid=(fx.f3.find(r=>r._bid)||{})._bid;
  if(ed){
    ed.mode3f=true;ed.f3=F;ed.edges=[];delete ed.chamfer;ed.droit=true;ed.tangent=false;
    ed.name=xFeatName(ed);repSyncForFeature(ed);sel={kind:'feature',id:ed.id};
    exitExactFilletMode(true);renderProps();
    faceEl.textContent='Congé 3 faces : mise à jour enregistrée ('+F.length+' face(s)).';
    return;
  }
  const nf={id:uid('xf'),type:'xfillet',mode3f:true,f3:F,edges:[],visible:true,tangent:false,droit:true};
  nf.name=xFeatName(nf);
  if(bid&&(doc.bodies||[]).some(b=>b.id===bid))nf.body=bid;
  const snap0=docSnap(),len0=docUndoStack.length;
  addFeature(nf);
  try{fdynStart(nf,snap0,len0);}catch(e){}
  sel={kind:'feature',id:nf.id};
  exitFilletMode(true);markDirty();rebuild();renderProps();
  faceEl.textContent='Congé 3 faces appliqué ('+F.length+' face(s)).';
}
