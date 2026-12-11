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
  s.title='Congé 3 faces : cliquez le dessus d’une nervure ou le fond d’une rainure ; ses deux flancs sont trouvés tout seuls et la face devient un arrondi tangent aux trois faces.';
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
    const sol=r._nAlt>1?'sol. '+((r.alt|0)+1)+'/'+r._nAlt+((r.alt|0)?'':' ★'):'';
    const row=mfPickRow(null,'Face '+(i+1),[rr?x3RayonTexte(rr):'',sol].filter(Boolean).join(' · '),{title:'Face du milieu · ('+(r.pos||[]).map(v=>(+v).toFixed(1)).join(', ')+')'});
    const ic=document.createElement('span');ic.className='mf-pick-i';ic.textContent='⤢';row.insertBefore(ic,row.firstChild);
    // V1.3.12 : ⇄ = autre paire de faces voisines (Fred, 30/11 : « on a souvent 2 possibilités »)
    const av=document.createElement('span');av.className='mf-pick-x x3-autre';av.textContent='⇄';
    av.title='Autre solution : prendre l’autre paire de faces voisines (l’aperçu suit)';
    av.onclick=e=>{e.stopPropagation();x3Autre(i);};
    row.appendChild(av);
    const xv=document.createElement('span');xv.className='mf-pick-x';xv.textContent='✕';xv.title='Retirer';
    xv.onclick=e=>{e.stopPropagation();fx.f3.splice(i,1);if(fx._r3)fx._r3.splice(i,1);fx._prevSig=null;xPreviewUpdate();renderExactPanel();};
    row.appendChild(xv);lst.appendChild(row);
  });
  p.appendChild(lst);
  const row=document.createElement('div');row.className='pnl-btns';row.style.marginTop='8px';
  if(fx.f3.length){
    const au=document.createElement('button');au.id='x3Autre';au.textContent='⇄ Autre solution';
    au.title='Prendre l’autre paire de faces voisines pour la dernière face choisie (⇄ sur une ligne pour une autre face)';
    au.onclick=()=>x3Autre(fx.f3.length-1);row.appendChild(au);
  }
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
    // première solution qui marche (le choix automatique d'abord, puis les autres paires de flancs)
    const sh=hit.bd.shape||occLive.shape;
    res=occCongeTroisFaces(sh,hit.face,0);
    for(let a=1;res&&res.err&&a<(res.nAlt||0);a++){const r2=occCongeTroisFaces(sh,hit.face,a);if(r2&&!r2.err){res=r2;break;}}
  }finally{occFree(hit.face);}
  if(!res||res.err){faceEl.textContent='Congé 3 faces : impossible sur cette face — '+((res&&res.err)||'calcul impossible')+'.';return;}
  occFree(res.shape);
  ref._bid=hit.bd.id;ref._nAlt=res.nAlt||1;if(res.alt)ref.alt=res.alt;
  try{const a=xAnchorFor(ref.pos);if(a)ref.anchor=a;}catch(err){}
  fx.f3.push(ref);
  fx._r3=(fx._r3||[]).slice(0,fx.f3.length-1);fx._r3.push(res.r);
  fx._prevSig=null;
  xPreviewUpdate();renderExactPanel();
  faceEl.textContent='Congé 3 faces : face '+fx.f3.length+' — arrondi '+x3RayonTexte(res.r)+' d’un flanc à l’autre'+
    (res.nAlt>1?' (solution '+(res.alt+1)+'/'+res.nAlt+(res.alt?'':' ★ la plus logique')+' — « ⇄ Autre solution » pour une autre paire de faces voisines)':'')+'. « Appliquer » valide.';
}
// Pièce sur laquelle on calcule : le corps de la face choisie (plusieurs corps) ou la pièce
function x3Base(){
  const fx=filModeX,F=fx.f3||[];
  const ed=fx.editing?doc.features.find(x=>x.id===fx.editing):null;
  const bid=(F.find(r=>r._bid)||{})._bid||(ed&&ed.body);
  const L=bodies.filter(b=>b&&b.kind==='body'&&!b.ghost&&!b.preview&&b.shape);
  const bd=L.find(b=>b.id===bid);
  const tb=(bd&&L.length>1)?{b:bd}:null;
  return{base:tb?bd.shape:(occLive&&occLive.shape),tb};
}
// V1.3.12 : « ⇄ Autre solution » — paire suivante de faces voisines pour la face i ; les paires qui ne donnent
// pas de congé sont sautées ; on revient à la première après la dernière.
function x3Autre(i){
  const fx=filModeX;if(!fx||!fx.f3||!fx.f3[i])return;
  const ref=fx.f3[i];
  const {base}=x3Base();
  if(!base){faceEl.textContent='Congé 3 faces : pièce pas prête.';return;}
  let face=null;try{face=occFindFaceAny(base,ref);}catch(e){face=null;}
  if(!face){faceEl.textContent='Congé 3 faces : face '+(i+1)+' introuvable.';return;}
  let ok=null,n=ref._nAlt||0;const cur=ref.alt|0;
  try{
    if(!n){const r0=occCongeTroisFaces(base,face,cur);n=(r0&&r0.nAlt)||1;if(r0&&r0.shape)occFree(r0.shape);}
    ref._nAlt=n;
    for(let k=1;k<n&&!ok;k++){
      const a=(cur+k)%n;
      const r=occCongeTroisFaces(base,face,a);
      if(r&&!r.err){occFree(r.shape);ok={a,r:r.r};}
    }
  }finally{occFree(face);}
  if(!ok){
    renderExactPanel();
    faceEl.textContent='Congé 3 faces : face '+(i+1)+' — '+(n>1?'les autres paires de faces voisines ne donnent pas de congé':'une seule solution (la face n’a que deux côtés opposés)')+'.';
    return;
  }
  if(ok.a)ref.alt=ok.a;else delete ref.alt;
  fx._r3=fx._r3||[];fx._r3[i]=ok.r;
  fx._prevSig=null;
  xPreviewUpdate();renderExactPanel();
  faceEl.textContent='Congé 3 faces : face '+(i+1)+' — solution '+(ok.a+1)+'/'+n+(ok.a?'':' ★ la plus logique')+', arrondi '+x3RayonTexte(ok.r)+'.';
}
function x3PreviewUpdate(){
  const fx=filModeX;if(!fx)return;
  const F=fx.f3||[];
  if(!F.length||!occLive||!occLive.shape){xPrevRemove();fx._prevSig=null;return;}
  const sig='3f|'+JSON.stringify(F.map(r=>[r.pos,r.dim,r.alt|0]));
  if(fx._prevSig===sig)return;
  const {base,tb}=x3Base();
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
    exitExactFilletMode(true,true);renderProps();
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
  exitExactFilletMode(true,true);markDirty();rebuildEdit(xPrevRemove);renderProps();
  faceEl.textContent='Congé 3 faces appliqué ('+F.length+' face(s)).';
}
