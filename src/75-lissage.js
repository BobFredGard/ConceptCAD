/* ═══════════════════════════════════════════════════════════════════════════
   LISSAGE (V1.19.0) — une forme tendue entre plusieurs SECTIONS : des contours fermés
   dessinés dans des esquisses différentes, sur des plans décalés ou inclinés.
   Cas d'école : coque, capot, carénage, trémie carré → rond, poignée.

   f = {type:'loft', sketchId (1re section), secs:[esquisses suivantes, dans l'ordre], op:'add'|'cut',
        ruled:true (faces droites d'une section à la suivante ; sinon surface lisse),
        guides:[« esquisse » ou « esquisse#trait »] (courbes que la peau suit entre les sections, 75-lissage-guides)}
   Noyau : BRepOffsetAPI_ThruSections. Les sections passent par skLoopTrace comme un profil
   d'extrusion ; CheckCompatibility accorde leur sens, leur départ et leur nombre de côtés.
   Deux sections ayant le même nombre de côtés se répondent côté à côté.
   Les volumes mesurés (tests/test_lissage.cjs) : tronc de pyramide et cylindre exacts.
   ═══════════════════════════════════════════════════════════════════════════ */

let lfNew=null; // lissage en cours de création (formulaire)

// Toutes les esquisses consommées par une fonction : profil, chemin d'un balayage, sections et guides d'un lissage
function featSketchIds(f){return f?[f.sketchId,f.pathId].concat(f.type==='loft'?(f.secs||[]).concat(loftGuideIds(f)):[]).filter(Boolean):[];}
function loftIds(f){return[f.sketchId].concat(f.secs||[]).filter(Boolean);}
function loftName(f){
  if(!f)return'Lissage';
  return'Lissage '+(f.op==='cut'?'(découpe) ':'')+'· '+loftIds(f).length+' sections'+(loftGuideIds(f).length?', guidé':'');
}
// Contour d'une section → {sk, tr, chain | circle} ou {err}
function loftSection(id){
  const e3=swE3(id);
  if(e3){ // contour fermé d'une esquisse 3D (V1.21.0, 75-balayage-3d)
    const c=swE3Path(e3,null);if(c.err)return{err:'section : '+c.err};if(!c.closed)return{err:'la section « '+e3.name+' » n’est pas fermée'};
    return{sk:e3,e3:c};
  }
  const sk=doc.sketches.find(s=>s.id===id);
  if(!sk)return{err:'esquisse d’une section introuvable'};
  const tr=skLoopTrace(sk),n=tr.solids.length+tr.circlesOut.length;
  if(!n)return{err:'la section « '+sk.name+' » n’est pas fermée'};
  if(n>1||(tr.solids[0]&&((tr.solids[0].holes||[]).length))||(tr.circleHoles||[]).length)
    return{err:'la section « '+sk.name+' » a plusieurs contours — un seul contour fermé par section'};
  return tr.solids.length?{sk,tr,chain:tr.solids[0].chain}:{sk,tr,circle:tr.circlesOut[0]};
}
// points du contour en monde
function loftPtsW(s){if(!s.e3)return loftPts2(s).map(p=>occW(s.sk,p.x,p.y));const L=e3cChainePoly(s.sk,s.e3);return e3Len(e3Sub(L[0],L[L.length-1]))<1e-6?L.slice(0,-1):L;}
function loftPts2(s){
  if(s.circle){const C=s.sk.points[s.circle.pc],o=[];for(let k=0;k<64;k++){const t=Math.PI*2*k/64;o.push({x:C.x+s.circle.r*Math.cos(t),y:C.y+s.circle.r*Math.sin(t)});}return o;}
  const p=sweepChainPts2D(s.sk,s.tr.pts,s.chain);
  if(p.length>1&&Math.hypot(p[0].x-p[p.length-1].x,p[0].y-p[p.length-1].y)<1e-6)p.pop();
  return p;
}
function loftCentre(s){
  const W=loftPtsW(s),c=[0,0,0];
  W.forEach(w=>{for(let k=0;k<3;k++)c[k]+=w[k]/W.length;});return c;
}
// Diagnostic commun (panneau, création, noyau) → {ok, msg, S:[sections]}
function loftCheck(f){
  const ids=loftIds(f);
  if(ids.length<2)return{ok:false,msg:'il faut au moins deux sections (deux esquisses)'};
  if(new Set(ids).size<ids.length)return{ok:false,msg:'la même esquisse sert deux fois de section'};
  const S=ids.map(loftSection),b=S.find(s=>s.err);
  if(b)return{ok:false,msg:b.err};
  // deux sections de suite dans le même plan : rien à tendre entre elles
  const gauche=[S[0],S[S.length-1]].find(s=>s.e3&&!e3cPlanDe(s.sk,s.e3.chain,[0,0,1])); // les deux bouts se ferment par une face plane
  if(gauche)return{ok:false,msg:'« '+gauche.sk.name+' » n’est pas plane : elle ne peut pas être la première ou la dernière section'};
  for(let i=1;i<S.length;i++){
    if(S[i-1].e3||S[i].e3)continue;
    const A=sketchBasis(S[i-1].sk),B=sketchBasis(S[i].sk);
    const par=Math.abs(A.n.x*B.n.x+A.n.y*B.n.y+A.n.z*B.n.z)>1-1e-9;
    const d=Math.abs((B.o.x-A.o.x)*A.n.x+(B.o.y-A.o.y)*A.n.y+(B.o.z-A.o.z)*A.n.z);
    if(par&&d<1e-4)return{ok:false,msg:'« '+S[i-1].sk.name+' » et « '+S[i].sk.name+' » sont dans le même plan'};
  }
  if(loftGuideIds(f).length){const g=lgPrepare(f,S);return g.err?{ok:false,msg:g.err}:{ok:true,msg:'',S,guides:g};}
  return{ok:true,msg:'',S};
}
// ── solide EXACT (noyau OCCT) ───────────────────────────────────────────────
function occShapeOfLoft(f){
  const ck=loftCheck(f);
  if(!ck.ok)throw new Error(ck.msg);
  const bins=[],warns=[],cotes=[];
  const vol=s=>{const G=new occt.GProp_GProps_1();try{occt.BRepGProp.VolumeProperties_1(s,G,false,false,false);return G.Mass();}finally{G.delete();}};
  try{
    const ts=occBinPush(bins,new occt.BRepOffsetAPI_ThruSections(true,!!f.ruled,1e-6));
    if(ck.guides){
      const g=lgFils(f,ck,bins,cotes);g.fils.forEach(w=>ts.AddWire(w));
      if(g.ecart>0.02)warns.push('la peau s’écarte des guides de '+lgMm(g.ecart)+' par endroits');
    }else ck.S.forEach((s,i)=>{
      let w;
      if(s.e3)w=swE3Fil(s.e3,bins,i?null:cotes);
      else if(s.circle){
        const C=s.sk.points[s.circle.pc],n=sketchBasis(s.sk).n,q=occW(s.sk,C.x,C.y);
        const ax=occBinPush(bins,new occt.gp_Ax2_3(occBinPush(bins,new occt.gp_Pnt_3(q[0],q[1],q[2])),occBinPush(bins,new occt.gp_Dir_4(n.x,n.y,n.z))));
        const me=occBinPush(bins,new occt.BRepBuilderAPI_MakeEdge_8(occBinPush(bins,new occt.gp_Circ_2(ax,s.circle.r))));
        me.Build();if(!me.IsDone())throw new Error('cercle de section impossible');
        const mw=occBinPush(bins,new occt.BRepBuilderAPI_MakeWire_1());mw.Add_1(occBinPush(bins,me.Edge()));mw.Build();
        if(!i)cotes.push({e:occBinPush(bins,mw.Edge()),id:s.circle.id});
        w=occBinPush(bins,mw.Wire());
      }else w=occBinPush(bins,occWireFromChain(s.sk,s.tr,s.chain,bins,0,i?null:cotes));
      ts.AddWire(w);
    });
    ts.CheckCompatibility(!ck.guides); // guidé : les côtés se répondent déjà
    // Degré 3 : au degré d’office (8), la peau ondule entre des sections inégalement espacées
    // (capot de la 4L : 1044 mm de demi-largeur au lieu de 743)
    ts.SetMaxDegree(3);
    ts.Build();
    if(!ts.IsDone())throw new Error('lissage impossible entre ces sections');
    let s=ts.Shape();
    if(!s||s.IsNull())throw new Error('lissage vide');
    let v=vol(s);
    if(v<0){const r=s.Reversed();try{s.delete();}catch(e){}s=r;v=-v;}
    if(!(v>1e-9)){try{s.delete();}catch(e){}throw new Error('lissage sans volume');}
    nomsPrefixe(nomsPrismeFaces(ts,s,cotes),f.id);
    const an=new occt.BRepCheck_Analyzer(s,true);
    try{if(!an.IsValid_2())warns.push('solide douteux : la surface se recoupe entre deux sections (sections trop différentes ou trop proches ?)');}finally{an.delete();}
    return{shape:s,bins,warnings:warns};
  }catch(e){occDispose(bins);throw e;}
}
// ── noyau en cours de chargement : un modèle à lissages l’attend (le repli maillage figeait la page, V1.19.0) ──
let occtAttente=false,occtRejeuRemis=false;
function loftAttendNoyau(){return occtAttente&&!occHas()&&doc.features.some(f=>f.type==='loft'||f.type==='maille');}
function loftNoyauAbsent(){ // noyau non chargé : le repli maillage reprend la main
  occtAttente=false;if(!occtRejeuRemis)return;occtRejeuRemis=false;try{builtVersion=-1;builtHash=null;rebuild();}catch(e){}
}
// ── repli MAILLAGE (sans noyau) : 96 points par section, faces droites de l'une à l'autre ──
function legacyLoftGeos(f){
  const ck=loftCheck(f);
  if(!ck.ok)throw new Error(ck.msg);
  const N=96,d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  const reg=W=>{ // points à pas constant le long du contour
    const L=[0];for(let i=0;i<W.length;i++)L.push(L[i]+d(W[i],W[(i+1)%W.length]));
    const o=[],T=L[W.length];let j=0;
    for(let k=0;k<N;k++){const t=T*k/N;while(j<W.length-1&&L[j+1]<t)j++;
      const u=(t-L[j])/((L[j+1]-L[j])||1),a=W[j],b=W[(j+1)%W.length];o.push(a.map((v,i)=>v+(b[i]-v)*u));}
    return o;};
  const R=[];
  if(ck.guides)lgCalcul(ck.guides).rows.forEach(r=>R.push(reg([].concat(...r.map(L=>L.slice(0,-1))))));
  else ck.S.forEach((s,i)=>{
    let w=reg(loftPtsW(s));
    if(i){ // sens et départ les plus proches de la section d'avant
      const c=w.reduce((m,p)=>m.map((v,k)=>v+p[k]/N),[0,0,0]),p0=R[i-1],c0=p0.reduce((m,p)=>m.map((v,k)=>v+p[k]/N),[0,0,0]);
      let best=1e300,bw=w;
      [w,w.slice().reverse()].forEach(q=>{for(let r=0;r<N;r++){let e=0;
        for(let k=0;k<N;k+=8){const a=q[(k+r)%N],b=p0[k];for(let x=0;x<3;x++)e+=(a[x]-c[x]-b[x]+c0[x])**2;}
        if(e<best){best=e;bw=q.slice(r).concat(q.slice(0,r));}}});
      w=bw;
    }
    R.push(w);
  });
  const pos=[],idx=[];
  R.forEach(r=>r.forEach(p=>pos.push(p[0],p[1],p[2])));
  for(let i=0;i<R.length-1;i++)for(let j=0;j<N;j++){const a=i*N+j,b=i*N+(j+1)%N,c=a+N,e=b+N;idx.push(a,b,e,a,e,c);}
  [0,R.length-1].forEach(i=>{const c=pos.length/3,m=R[i].reduce((q,p)=>q.map((v,k)=>v+p[k]/N),[0,0,0]);pos.push(m[0],m[1],m[2]);
    for(let j=0;j<N;j++){const a=i*N+j,b=i*N+(j+1)%N;if(i)idx.push(c,a,b);else idx.push(c,b,a);}});
  let v=0;for(let i=0;i<idx.length;i+=3){const[a,b,c]=[0,1,2].map(k=>pos.slice(3*idx[i+k],3*idx[i+k]+3));
    v+=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]);}
  if(v<0)for(let i=0;i<idx.length;i+=3){const t=idx[i];idx[i]=idx[i+1];idx[i+1]=t;}
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  return[g];
}
// ── CRÉATION ────────────────────────────────────────────────────────────────
// Sections proposées : les esquisses fermées que rien n'utilise encore, rangées dans l'ordre où
// elles se suivent dans l'espace (de proche en proche, depuis un bout).
function loftOrdre(ids){
  const L=ids.map(id=>({id,s:loftSection(id)})).filter(o=>!o.s.err).map(o=>({id:o.id,c:loftCentre(o.s)}));
  if(L.length<3)return L.map(o=>o.id);
  const d=(a,b)=>Math.hypot(a.c[0]-b.c[0],a.c[1]-b.c[1],a.c[2]-b.c[2]);
  let A=L[0],m=-1;L.forEach((a,i)=>L.forEach((b,j)=>{if(j>i&&d(a,b)>m){m=d(a,b);A=a;}}));
  const o=[A],R=L.filter(x=>x!==A);
  while(R.length){const p=o[o.length-1];R.sort((a,b)=>d(a,p)-d(b,p));o.push(R.shift());}
  return o.map(x=>x.id);
}
function loftLibres(){
  return sweepPaths().filter(s=>!(doc.features||[]).some(f=>skUsedBy(f,s.id))&&!loftSection(s.id).err).map(s=>s.id);
}
function askLoft(presetId){
  if(sweepPaths().length<2){alert('Lissage : il faut au moins deux esquisses fermées (les SECTIONS), sur des plans différents — par exemple des plans de construction décalés.');return;}
  let ids=loftOrdre(loftLibres());
  if(presetId&&ids.indexOf(presetId)<0&&!loftSection(presetId).err)ids.unshift(presetId);
  lfNew={type:'loft',sketchId:ids[0]||null,secs:ids.slice(1),op:'add',ruled:false};
  sel={kind:null,id:null};renderNewLoft();
  try{faceEl.textContent='Lissage : choisissez les sections dans l’ordre, puis Créer.';}catch(e){}
}
function loftSetIds(f,ids){f.sketchId=ids[0]||null;f.secs=ids.slice(1);}
function loftSecList(f,set){
  // liste ordonnée : monter, retirer, et ajouter une section
  const box=document.createElement('div'),ids=loftIds(f);
  ids.forEach((id,i)=>{
    const r=document.createElement('div');r.className='pnl-row';
    const l=document.createElement('label');l.textContent=(i+1)+'. '+skName(id);r.appendChild(l);
    const b=(t,tt,fn)=>{const x=document.createElement('button');x.type='button';x.textContent=t;x.title=tt;x.onclick=fn;r.appendChild(x);};
    if(i)b('↑','Passer cette section avant la précédente',()=>{const n=ids.slice();n.splice(i-1,2,ids[i],ids[i-1]);set(n);});
    b('✕','Retirer cette section',()=>set(ids.filter(x=>x!==id)));
    box.appendChild(r);
  });
  const reste=sweepPaths().filter(s=>ids.indexOf(s.id)<0&&loftGuideIds(f).indexOf(s.id)<0);
  if(reste.length){
    const s=document.createElement('select');s.innerHTML='<option value="">＋ ajouter une section…</option>';
    reste.forEach(k=>{const o=document.createElement('option');o.value=k.id;o.textContent=k.name;s.appendChild(o);});
    s.onchange=()=>{if(s.value)set(ids.concat(s.value));};box.appendChild(s);
  }
  return box;
}
// courbes guides (facultatif) : esquisses à chaîne ouverte
function loftGuideList(f,set){
  const box=document.createElement('div'),refs=loftGuideRefs(f),ids=loftGuideIds(f),secs=loftIds(f);box.className='lfGuides';
  refs.forEach(id=>{
    const r=document.createElement('div');r.className='pnl-row';
    const l=document.createElement('label');{const c=lgCourbes(id),n=c.err?0:c.L.length;l.textContent='⌒ '+(n===1?c.L[0].nom.replace(/[«»]\s?/g,'').replace(' (',' · ').replace(')',''):skName(lgRefId(id))+(n?' · '+n+' courbes':' ⚠'));}r.appendChild(l);
    const x=document.createElement('button');x.type='button';x.textContent='✕';x.title='Retirer cette guide';x.onclick=()=>set(refs.filter(k=>k!==id));r.appendChild(x);
    box.appendChild(r);
  });
  if(refs.length||sweepPaths().some(s=>secs.indexOf(s.id)<0&&lgProposables(s.id).length))box.appendChild(lgPickBouton(f,set));else lgPickStop();
  const refus=[],reste=sweepPaths().filter(s=>{if(ids.indexOf(s.id)>=0||secs.indexOf(s.id)>=0)return false;
    const e=lgCourbes(s.id).err;if(e&&/ramifie/.test(e))refus.push('« '+s.name+' » : '+e.replace(/^guide : /,''));return !e;}); // presque utilisable : dire pourquoi elle manque
  if(reste.length){
    const s=document.createElement('select');s.innerHTML='<option value="">＋ ajouter toutes les courbes d’une esquisse…</option>';
    reste.forEach(k=>{const o=document.createElement('option');o.value=k.id;o.textContent=k.name;s.appendChild(o);});
    s.onchange=()=>{if(s.value)set(refs.concat(s.value));};box.appendChild(s);
  }else if(!ids.length&&!refus.length){
    const n=document.createElement('div');n.className='pnl-note';n.textContent='Aucune courbe ouverte : dessinez-la dans une autre esquisse, en touchant chaque section.';box.appendChild(n);
  }
  refus.forEach(t=>{const n=document.createElement('div');n.className='pnl-note';n.textContent='⚠ '+t;box.appendChild(n);});
  return box;
}
function loftSetGuides(f,ids){if(ids.length){f.guides=ids;delete f.ruled;}else delete f.guides;}
function loftRuledSel(f,set){
  if(loftGuideIds(f).length){const n=document.createElement('div');n.className='pnl-note';n.textContent='Lisse (suit les guides)';return n;}
  return extSeg([['lisse','◠','Lisse','Surface continue qui passe par toutes les sections'],['droit','∧','Droit','Faces droites d’une section à la suivante']],f.ruled?'droit':'lisse',v=>set(v==='droit'));
}
function loftNote(f){
  const n=document.createElement('div');n.className='pnl-note';n.style.marginTop='6px';
  const ck=loftCheck(f);n.textContent=ck.ok?'✓ '+ck.S.length+' sections'+(ck.guides?', '+ck.guides.G.length+' courbe'+(ck.guides.G.length>1?'s':'')+' guide'+(ck.guides.G.length>1?'s':''):''):'⚠ '+ck.msg;return n;
}
function renderNewLoft(){
  if(!lfNew)return;
  const p=$('props');p.innerHTML='';
  const h=document.createElement('div');h.className='pnl-h';h.textContent='Lissage';p.appendChild(h);
  fdynSec(p,'Opération',extSeg([['add','➕','Plot','Ajoute de la matière'],['cut','➖','Poche','Retire de la matière']],lfNew.op,v=>{lfNew.op=v;renderNewLoft();}));
  fdynSec(p,'Sections (dans l’ordre)',loftSecList(lfNew,ids=>{loftSetIds(lfNew,ids);renderNewLoft();}));
  fdynSec(p,'Courbes guides (facultatif)',loftGuideList(lfNew,ids=>{loftSetGuides(lfNew,ids);renderNewLoft();}));
  fdynSec(p,'Surface',loftRuledSel(lfNew,v=>{lfNew.ruled=v;renderNewLoft();}));
  p.appendChild(loftNote(lfNew));
  const b=document.createElement('div');b.className='pnl-btns';b.style.marginTop='8px';
  const ok=document.createElement('button');ok.className='primary';ok.textContent='✔ Créer';ok.onclick=lfNewOk;b.appendChild(ok);
  const no=document.createElement('button');no.textContent='✖ Annuler';no.onclick=lfNewCancel;b.appendChild(no);
  p.appendChild(b);
}
function loftCreate(o){
  const f={id:uid('lf'),type:'loft',name:'',sketchId:o.sketchId,secs:(o.secs||[]).slice(),op:o.op==='cut'?'cut':'add',visible:true};
  if(loftGuideRefs(o).length)f.guides=loftGuideRefs(o).slice();
  else if(o.ruled)f.ruled=true;
  f.name=o.name||loftName(f);
  addFeature(f);
  featSketchIds(f).forEach(id=>{const s=swPathSk(id);if(s)s.visible=false;});
  return f;
}
function lfNewOk(){
  if(!lfNew)return;
  const ck=loftCheck(lfNew);
  if(!ck.ok){faceEl.textContent='Lissage : '+ck.msg;return;}
  lgPickStop();
  const f=loftCreate(lfNew);lfNew=null;
  ghostHide=f.op==='cut'?f.id:null;
  sel={kind:'feature',id:f.id};
  markDirty();rebuild();renderTree();renderProps();
  faceEl.textContent='Lissage créé : '+f.name;
}
function lfNewCancel(){lgPickStop();lfNew=null;sel={kind:null,id:null};renderProps();}
// ── PANNEAU d'un lissage existant (fenêtre dynamique : OK / Annuler) ────────
function loftPanel(p,f){
  fdynEnsure(f);
  fdynSec(p,'Opération',extSeg([['add','➕','Plot','Ajoute de la matière'],['cut','➖','Poche','Retire de la matière']],f.op||'add',
    v=>fdynSet('opération de « '+f.name+' »',g=>{g.op=v;ghostHide=v==='cut'?g.id:null;})));
  fdynSec(p,'Sections (dans l’ordre)',loftSecList(f,ids=>{
    if(ids.length<2){faceEl.textContent='Lissage : il faut au moins deux sections.';return;}
    fdynSet('sections de « '+f.name+' »',g=>{loftSetIds(g,ids);ids.forEach(id=>{const s=swPathSk(id);if(s)s.visible=false;});});}));
  fdynSec(p,'Courbes guides (facultatif)',loftGuideList(f,ids=>fdynSet('guides de « '+f.name+' »',g=>{
    loftSetGuides(g,ids);loftGuideIds(g).forEach(id=>{const s=swPathSk(id);if(s)s.visible=false;});})));
  fdynSec(p,'Surface',loftRuledSel(f,v=>fdynSet('surface de « '+f.name+' »',g=>{if(v)g.ruled=true;else delete g.ruled;})));
  p.appendChild(loftNote(f));
  fdynFoot(p,f);
}
