/* ---------- esquisse 3D : outil Cote et relations dans la vue (V1.11.0) ----------
   Calcul : 54-esquisse-3d-solveur. Tracé, souris, clavier : 55-esquisse-3d-interface, qui appelle ceci.
   Cote (D) : deux points, une ligne puis un clic à côté, ou deux lignes (écart ou angle) ; la valeur se tape
   aussitôt. Clic sur une valeur : la changer ; la glisser : la déplacer. Parenthèses : donnée par le reste. */
const E3_REL={par:'Parallèle',perp:'Perpendiculaire',eq:'Égale'};
let e3Dims=null,e3DimInp=null,e3StMem={k:'',v:null};
function e3StateOf(s){ // ce qui est libre ; gardé tant que le tracé ne change pas, et pendant un glisser
  if(e3Mode&&e3Mode.drag&&e3Mode.drag.on&&e3StMem.v)return e3StMem.v;
  const k=s.id+JSON.stringify([s.pts,s.lines,s.ents,s.rels,s.dims]);
  if(e3StMem.k!==k){let v;try{v=e3State(s);}catch(e){v={dof:0,free:new Set()};}e3StMem={k,v};}
  return e3StMem.v;
}
/* ── géométrie d'une cote : traits, et place de sa valeur ── */
function e3DimGeo(s,d){
  const P=s.pts,mid=(A,B)=>e3Mul([A[0]+B[0],A[1]+B[1],A[2]+B[2]],.5),K=Object.keys(P);
  let ext=0;K.forEach(k=>{ext=Math.max(ext,e3Len(e3Sub(P[k],P[K[0]])));});
  const off=Array.isArray(d.off)&&d.off.length===3&&d.off.every(v=>typeof v==='number'&&isFinite(v))?d.off:null;
  const perp=(w,u)=>e3Sub(w,e3Mul(u,e3Dot(w,u)));
  if(d.t==='ang'){
    const p=e3LineById(s,d.a),q=e3LineById(s,d.b),[u,v]=e3AngDirs(s,d).map(e3Unit);
    const V=P[(d.sa||1)>0?p.a:p.b],r=Math.min(e3LineLen(s,p),e3LineLen(s,q))*.35,a=e3Meas(s,d)*Math.PI/180,n=e3Unit(perp(v,u)),L=[],N=18;
    const at=t=>e3Mad(e3Mad(V,u,r*Math.cos(t)),n,r*Math.sin(t));
    for(let i=0;i<N;i++)L.push([at(a*i/N),at(a*(i+1)/N)]);
    if(e3Len(e3Sub(P[(d.sb||1)>0?q.a:q.b],V))>E3_TOL)L.push([V,at(a)]); // lignes qui ne se touchent pas
    return {L,at:at(a/2)};
  }
  let A,B;const L=[];
  if(E3C_DIM.indexOf(d.t)>=0)return e3cDimGeo(s,d,off,ext);
  if(d.t==='gap'){
    const p=e3LineById(s,d.a),q=e3LineById(s,d.b),u=e3Unit(e3Sub(P[p.b],P[p.a])),l=e3LineLen(s,p);
    B=mid(P[q.a],P[q.b]);const t=e3Dot(e3Sub(B,P[p.a]),u);A=e3Mad(P[p.a],u,t);
    if(t<0)L.push([P[p.a],A]);else if(t>l)L.push([P[p.b],A]);
    L.push([A,B]);return {L,at:mid(A,B)};
  }
  if(d.t==='len'){const l=e3LineById(s,d.a);A=P[l.a];B=P[l.b];}else{A=P[d.a];B=P[d.b];}
  const u=e3Unit(e3Sub(B,A)),M=mid(A,B);let w=off?perp(off,u):null;
  if(!w){ // vers l'extérieur du tracé
    const G=e3Mul(K.reduce((t,k)=>[t[0]+P[k][0],t[1]+P[k][1],t[2]+P[k][2]],[0,0,0]),1/K.length);
    w=perp(e3Sub(M,G),u);if(e3Len(w)<ext*1e-3)w=e3Perp(u)[0];w=e3Mul(e3Unit(w),ext*.07);
  }
  const a=e3Mad(A,w,1),b=e3Mad(B,w,1);
  L.push([A,a],[B,b],[a,b]);return {L,at:mid(a,b)};
}
function e3DimTxt(d){const u=({rad:'R ',dia:'Ø ',dx:'X ',dy:'Y ',dz:'Z '}[d.t]||'')+e3F(d.v)+(d.t==='ang'?'°':'');return d.ref?'('+u+')':(d.expr&&d.expr.v?'ƒx ':'')+u;}
/* ── dessin : traits dans la scène (groupe e3Stat), valeurs par-dessus la vue ── */
function e3DimsDraw(g,s){
  const m=e3Mode,A=[],B=[];
  if(!e3Dims){e3Dims=document.createElement('div');e3Dims.id='e3Dims';document.body.appendChild(e3Dims);}
  e3Dims.textContent='';e3Dims.classList.toggle('off',!!m.from);
  (s.dims||[]).forEach(d=>{
    let G;try{G=e3DimGeo(s,d);}catch(e){return;}
    if(!G.at.every(isFinite))return;
    G.L.filter(q=>e3Len(e3Sub(q[0],q[1]))>1e-6).forEach(q=>(d.id===m.selD?B:A).push(q.map(e3V)));
    const t=document.createElement('div');t.className='e3Dim'+(d.ref?' ref':'')+(d.id===m.selD?' on':'')+(d.exprErr&&d.exprErr.v?' err':'');
    t.dataset.id=d.id;t.textContent=e3DimTxt(d);t._at=e3V(G.at);
    t._tip=d.exprErr&&d.exprErr.v?'⚠ '+d.exprErr.v:d.ref?'Donnée par les autres cotes et relations':'Clic : changer la valeur · glisser : la déplacer'+(d.expr&&d.expr.v?' · '+d.expr.v:'');
    e3Dims.appendChild(t);
  });
  if(A.length)sk3dTraits(g,A,{col:0x8e8e93,larg:{vu:1.4,cache:1}});
  if(B.length)sk3dTraits(g,B,{col:0xff9f0a,larg:{vu:2,cache:1.4}});
  e3DimsTick();
}
function e3DimsTick(){ // à chaque image : les valeurs suivent la vue
  if(!e3Dims||!e3Mode)return;
  const r=renderer.domElement.getBoundingClientRect(),v=new THREE.Vector3();
  const pose=t=>{v.copy(t._at).project(camera);const x=r.left+(v.x+1)/2*r.width,y=r.top+(1-v.y)/2*r.height,ok=Math.abs(v.z)<1&&x>r.left&&x<r.right&&y>r.top&&y<r.bottom;
    t.style.transform='translate(-50%,-50%) translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)';t.style.visibility=ok?'':'hidden';};
  for(const t of e3Dims.children)pose(t);
  if(e3DimInp&&!e3m())pose(e3DimInp); // téléphone : champ fixe en haut, hors du clavier
}
function e3DimsQuit(){if(e3DimInp){const i=e3DimInp;e3DimInp=null;i.remove();}if(e3Dims)e3Dims.remove();e3Dims=null;e3StMem={k:'',v:null};}
function e3OffAt(e,s,d){ // écart entre la ligne cotée et la souris, dans le plan de l'écran
  const l=d.t==='len'?e3LineById(s,d.a):d.t==='dist'?d:null;if(!l)return e3cOffAt(e,s,d);
  const M=e3Mul([0,1,2].map(i=>s.pts[l.a][i]+s.pts[l.b][i]),.5),R=e3Ray(e,M),c=new THREE.Vector3();camera.getWorldDirection(c);
  const n=[c.x,c.y,c.z],k=e3Dot(R.d,n);if(Math.abs(k)<1e-6)return null;
  const w=e3Sub(e3Mad(R.o,R.d,e3Dot(e3Sub(M,R.o),n)/k),M),u=e3Unit(e3Sub(s.pts[l.b],s.pts[l.a])),q=e3Sub(w,e3Mul(u,e3Dot(w,u)));
  return e3Len(q)>R.mmpx*8?e3Rp(q):null;
}
function e3DimHit(e){ // valeur sous la souris ; un point du tracé passe toujours avant, et rien ne gêne une ligne en cours
  const m=e3Mode,s=e3Cur();if(!s||!e3Dims||m.from||(m.cao&&m.clics.length))return null;
  if(pointEcranProche(e,Object.keys(s.pts).map(k=>e3V(s.pts[k])),10)>=0)return null;
  return [...e3Dims.children].reverse().find(t=>{if(t.style.visibility==='hidden')return false;const r=t.getBoundingClientRect();const k=e3m()?8:0;return e.clientX>=r.left-k&&e.clientX<=r.right+k&&e.clientY>=r.top-k&&e.clientY<=r.bottom+k;})||null;
}
function e3DimGrab(e,id){ // appui sur une valeur : la glisser la déplace ; un simple clic arrive ensuite dans e3Click
  const s=e3Cur(),x=e.clientX,y=e.clientY;let on=false;if(!s)return;
  const mv=q=>{
    const d=(s.dims||[]).find(t=>t.id===id);if(!d||!e3Mode)return;
    if(!on){if(Math.hypot(q.clientX-x,q.clientY-y)<=6)return;on=true;docPushUndo('cote 3D déplacée');e3Mode.selD=id;}
    const w=e3OffAt(q,s,d);if(w){d.off=w;e3Refresh();}
  };
  const up=()=>{window.removeEventListener('pointermove',mv,true);window.removeEventListener('pointerup',up,true);window.removeEventListener('pointercancel',up,true);
    if(on)c3Dirty();};
  window.addEventListener('pointermove',mv,true);window.addEventListener('pointerup',up,true);window.addEventListener('pointercancel',up,true);
}
/* ── valeur ── */
function e3DimText(d){const n=d.pname&&d.pname.v,x=d.expr&&d.expr.v;return (n?n+' = ':'')+(x||e3F(d.v));}
function e3DimAsk(id){
  const m=e3Mode,s=e3Cur(),d=s&&(s.dims||[]).find(q=>q.id===id);if(!d)return;
  if(e3DimInp)e3DimInp.blur();
  m.selD=id;m.selL=null;e3Refresh();renderProps();
  if(d.ref){e3Say('Cote entre parenthèses : les autres cotes et relations la donnent déjà. Pour la changer, modifiez l’une d’elles. Suppr l’efface.');return;}
  const t=[...e3Dims.children].find(q=>q.dataset.id===id);if(!t)return;
  const i=document.createElement('input');i.id='e3DimInp';i.autocomplete='off';i.value=e3DimText(d);if(e3m()){i.enterKeyHint='done';if(parIsNumber(i.value))i.inputMode='decimal';}i._at=t._at;i._parFx=1;i.title='Valeur, formule (L/2 + 30) ou « nom = valeur »';
  const v0=i.value;let fini=false;
  const fin=ok=>{if(fini)return;fini=true;if(e3DimInp===i)e3DimInp=null;i.remove();if(ok&&i.value!==v0)e3DimCommit(id,i.value);};
  i.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();fin(true);}else if(e.key==='Escape'){e.preventDefault();fin(false);}};
  i.onblur=()=>fin(true);
  document.body.appendChild(i);e3DimInp=i;e3DimsTick();i.focus();i.select();
}
function e3DimCommit(id,txt){
  // « valeur », « formule » ou « nom = … » ; refusée : rien ne change
  const s=e3Cur(),d=s&&(s.dims||[]).find(q=>q.id===id);if(!d)return false;
  const old=JSON.stringify(d),t=String(txt).trim().replace(/\s*(mm|°)$/i,'');
  const back=()=>{const o=JSON.parse(old);['expr','pname','exprErr'].forEach(k=>{if(o[k])d[k]=o[k];else delete d[k];});d.v=o.v;};
  const r=parFxSet(d,'v',t);
  if(!r.ok){back();e3Say('Cote refusée. '+r.msg);renderProps();return false;}
  const meta={expr:d.expr&&d.expr.v?{v:d.expr.v}:null,pname:d.pname&&d.pname.v?{v:d.pname.v}:null};back();
  const ok=e3Edit('cote 3D',c=>{const q=c.dims.find(x=>x.id===id);if(!e3DimSet(c,id,r.v))return false;delete q.exprErr;delete q.auto;['expr','pname'].forEach(k=>{if(meta[k])q[k]=meta[k];else delete q[k];});return true;});
  if(!ok){e3Say(r.v>0?'Impossible : '+e3F(r.v)+' ne va pas avec les autres cotes et relations. Rien n’a changé.':'Une cote doit être plus grande que zéro.');renderProps();return false;}
  if(s.dims.some(q=>q.pname&&q.pname.v))try{parAfterChange();}catch(e){} // d'autres valeurs peuvent suivre ce nom
  e3Refresh();e3Say('Cote : '+e3F(r.v)+(d.t==='ang'?'°':' mm')+'. Le tracé suit.');return true;
}
function e3DimDel(id){const m=e3Mode;m.selD=null;e3Edit('suppression d’une cote 3D',c=>{c.dims=c.dims.filter(q=>q.id!==id);return true;});e3Refresh();e3Say('🗑 Cote effacée  —  Ctrl+Z pour annuler.');}
/* ── outils ── */
function e3Tool(t){
  const m=e3Mode;if(!m)return;
  if(m.cao){e3cOutil(t);return;}
  m.tool=m.tool===t?null:t;m.pick=[];m.from=m.ax=m.T=m.selL=m.selD=null;m.len=m.ang='';
  e3Refresh();renderProps();
  e3Say(!m.tool?'Cliquez un point pour en faire partir une ligne.':t==='dim'?'Cote : cliquez deux points, deux lignes, ou une ligne puis un endroit libre à côté.':E3_REL[t]+' : cliquez la ligne qui sert de modèle, puis celle qui doit suivre.');
}
function e3ToolClick(e){
  const m=e3Mode,s=e3Cur(),T=e3Aim(e),un=m.pick[0]||null;
  const id=T.kind==='pt'?e3PtAt(s,T.p):T.kind==='mid'||T.kind==='line'?(e3LineAt(s,T.p)||{}).id:null;
  if(m.tool!=='dim'){
    if(!id||!e3LineById(s,id)){e3Say('Cliquez une ligne, ailleurs qu’à son bout.');return;}
    if(!un){m.pick=[id];e3Refresh();e3Say(E3_REL[m.tool]+' : cliquez la ligne qui doit suivre.');return;}
    let r=null;const ok=e3Edit('relation 3D',c=>{r=e3RelAdd(c,m.tool,un,id);if(r!==true)return false;e3DimTidy(c);return true;});
    m.pick=[];e3Refresh();e3Say(ok?E3_REL[m.tool]+' : c’est tenu. Cliquez deux autres lignes, ou Échap.':r.err);return;
  }
  if(!un){
    if(!id){e3Say('Cliquez un point ou une ligne.');return;}
    m.pick=[id];e3Refresh();e3Say(e3LineById(s,id)?'Cliquez à côté pour poser sa longueur, ou une autre ligne pour l’écart ou l’angle.':'Cliquez le second point.');return;
  }
  if(!id&&!e3LineById(s,un)){e3Say('Cliquez le second point.');return;}
  let r=null;
  e3Edit('cote 3D',c=>{r=e3DimNew(c,un,id&&id!==un?id:null);if(r.err||r.old)return false;if(!id){const w=e3OffAt(e,c,r.d);if(w)r.d.off=w;}return true;});
  m.pick=[];
  if(r.err){e3Refresh();e3Say(r.err);return;}
  e3Refresh();e3DimAsk(r.d.id);
}
/* ── panneau ── */
function e3PanelTools(p,s,mk,note,btns){
  const n=e3StateOf(s).dof;
  if(s.lines.length)note(n?'Lignes bleues : encore libres ('+n+' mouvement'+(n>1?'s':'')+'). Les blanches sont tenues.':'✓ Tout est tenu par les cotes et relations.');
  const d=e3Mode.selD&&(s.dims||[]).find(q=>q.id===e3Mode.selD);if(!d)return false;
  p.appendChild(mk('div','pnl-h','Cote choisie'));
  note({len:'Longueur',dist:'Distance entre deux points',gap:'Écart entre deux lignes',ang:'Angle'}[d.t]+' : '+e3DimTxt(d)+(d.expr&&d.expr.v?' = '+d.expr.v:''));
  if(d.exprErr&&d.exprErr.v)note('⚠ '+d.exprErr.v);
  btns((d.ref?[]:[['✏️ Changer',()=>e3DimAsk(d.id)]]).concat([['🗑 Effacer la cote',()=>e3DimDel(d.id),'danger']]));
  return true;
}
function e3PanelRels(p,s,l,mk){ // ce qui tient la ligne choisie, chacun avec sa croix
  const L=[];if(l.ax)L.push(['Le long de l’axe '+l.ax.toUpperCase(),c=>{delete e3LineById(c,l.id).ax;}]);
  (s.rels||[]).forEach(r=>{
    const ici=r.a===l.id||r.b===l.id,bout=(r.t==='on'||r.t==='mid')&&(r.a===l.a||r.a===l.b);if(!ici&&!bout)return;
    L.push([E3_REL[r.t]?E3_REL[r.t]+(r.t==='perp'||r.t==='par'?' à une autre ligne':' à une autre ligne'):(ici?'Un point tenu ':'Un bout tenu ')+(r.t==='mid'?'au milieu':'sur')+(ici?(r.t==='mid'?'':' elle'):(r.t==='mid'?' d’une autre ligne':' une autre ligne')),c=>{c.rels=c.rels.filter(q=>q.id!==r.id);}]);
  });
  if(!L.length)return;
  p.appendChild(mk('div','pnl-h','Tenue par'));
  L.forEach(([t,fn])=>{const r=mk('div','pnl-row');r.appendChild(mk('label',null,t));const b=mk('button',null,'✕');b.title='Libérer : '+t.toLowerCase();
    b.onclick=()=>{e3Edit('relation 3D libérée',c=>{e3RelsOwn(c);fn(c);return true;});e3Refresh();};r.appendChild(b);p.appendChild(r);});
}
