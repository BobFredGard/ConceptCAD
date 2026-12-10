/* ---------- assemblage : variantes d'affichage (V1.7.30) ----------
   Fred, 09/12 : « dans la variante 1, la 1ère créée, je puisse cacher / voir ce qui m'intéresse,
   et dans la Variante 2, voir ce qui m'intéresse, et pouvoir choisir la Variante dans la MEP ».
   Une variante = une liste d'occurrences MASQUÉES (seulement montrer / cacher : positions et
   liaisons restent communes). Il y a toujours une « Variante 1 » : l'état de l'arbre d'avant.
     asm.vars = {active, list:[{id, name, hide:[occId…]}]}
   La variante ACTIVE est l'état vivant des yeux de l'arbre (o.visible) : tout le code qui lit
   o.visible (3D, projection, inspection…) marche tel quel. Sa liste `hide` n'est rafraîchie
   qu'en la quittant ou à l'enregistrement (asmVarCapture). Les autres variantes gardent leur liste.
   Le PLAN choisit la variante vue par vue (v.asmVar, sinon celle de la vue mère, sinon l'active) :
   asmPlanAvec(id, fn) fait lire à asmPlanInstances (48-composants-plan) la liste de cette variante. */
const ASM_VAR1={id:'va1',name:'Variante 1'};
function asmVarsOf(){
  // Variantes de l'assemblage (créées à la demande : « Variante 1 » = l'état actuel)
  if(!asm)return null;
  const V=asm.vars;
  if(!V||!Array.isArray(V.list)||!V.list.length)asm.vars={active:ASM_VAR1.id,list:[{id:ASM_VAR1.id,name:ASM_VAR1.name,hide:asmVarLiveHide()}]};
  else if(!V.list.some(v=>v.id===V.active))V.active=V.list[0].id;
  return asm.vars;
}
function asmVarActive(){const V=asmVarsOf();return V?V.list.find(v=>v.id===V.active)||null:null;}
function asmVarById(id){return asm&&asm.vars&&Array.isArray(asm.vars.list)?asm.vars.list.find(v=>v.id===id)||null:null;}
function asmVarLiveHide(){
  const out=[];if(!asm)return out;
  asm.comps.forEach(c=>(c.occ||[]).forEach(o=>{const R=o._histReal||o;if(R.visible===false)out.push(o.id);}));
  return out;
}
function asmVarCapture(){
  // La variante active reprend l'état des yeux de l'arbre
  if(!asm||!asm.vars)return;
  const v=asmVarActive();if(v)v.hide=asmVarLiveHide();
}
function asmVarApply(hide){
  const H=new Set(hide||[]);
  asm.comps.forEach(c=>(c.occ||[]).forEach(o=>{o.visible=!H.has(o.id);}));
}
function asmVarRedraw(){
  asmNotify();try{renderTree();}catch(e){}
  try{if(typeof mepIsOpen==='function'&&mepIsOpen()&&typeof mepFxRedraw==='function')mepFxRedraw();}catch(e){}
}
function asmVarActivate(id){
  // Bascule sur une autre variante : les yeux de l'arbre prennent sa liste (annulable)
  if(!asm)return false;
  try{if(typeof asmHistExit==='function')asmHistExit();}catch(e){}
  const V=asmVarsOf(),v=V.list.find(x=>x.id===id);
  if(!v||V.active===id)return false;
  asmPush('variante « '+v.name+' »');
  asmVarCapture();
  V.active=id;asmVarApply(v.hide);
  asmVarRedraw();
  try{faceEl.textContent='🗂 '+v.name+' — masquez / montrez les composants avec l’œil de l’arbre.';}catch(e){}
  return true;
}
function asmVarNameFree(){
  const V=asmVarsOf();let n=V.list.length+1;
  while(V.list.some(v=>v.name==='Variante '+n))n++;
  return 'Variante '+n;
}
function asmVarNew(name){
  // Nouvelle variante, copie de l'état actuel, aussitôt active (rien ne change à l'écran)
  if(!asm)return null;
  try{if(typeof asmHistExit==='function')asmHistExit();}catch(e){}
  const V=asmVarsOf();
  asmPush('nouvelle variante');
  asmVarCapture();
  const nm=String(name||'').trim()||asmVarNameFree();
  const v={id:uid('va'),name:nm,hide:asmVarLiveHide()};
  V.list.push(v);V.active=v.id;
  asmVarRedraw();
  return v;
}
function asmVarRename(id,name){
  const v=asmVarById(id),nm=String(name||'').trim();
  if(!v||!nm||nm===v.name)return false;
  asmPush('renommer la variante');
  v.name=nm;asmVarRedraw();
  return true;
}
function asmVarDelete(id){
  // La dernière variante reste ; supprimer l'active bascule sur la précédente
  const V=asmVarsOf();if(!V||V.list.length<2)return false;
  const k=V.list.findIndex(v=>v.id===id);if(k<0)return false;
  try{if(typeof asmHistExit==='function')asmHistExit();}catch(e){}
  asmPush('supprimer la variante');
  if(V.active===id){
    const n=V.list[k>0?k-1:1];
    V.active=n.id;asmVarApply(n.hide);
  }
  V.list.splice(k,1);
  asmVarRedraw();
  return true;
}
function asmVarHiddenSet(id){
  // Occurrences masquées d'une variante pour le PLAN ; null = l'état vivant (variante active,
  // inconnue ou supprimée)
  if(!asm||!id||!asm.vars)return null;
  if(id===asm.vars.active)return null;
  const v=asmVarById(id);
  return v?new Set(v.hide||[]):null;
}
/* ── fichier : écrit seulement si l'utilisateur s'en sert (fichiers d'avant inchangés) ── */
function asmVarSerial(){
  if(!asm||!asm.vars)return undefined;
  asmVarCapture();
  const V=asm.vars;
  if(V.list.length<2&&V.list[0].name===ASM_VAR1.name)return undefined;
  return {active:V.active,list:V.list.map(v=>({id:v.id,name:v.name,hide:(v.hide||[]).slice()}))};
}
function asmVarNorm(a){
  if(!a||typeof a!=='object'||!Array.isArray(a.list))return undefined;
  const seen=new Set(),list=[];
  a.list.forEach(v=>{
    if(!v||typeof v.id!=='string'||seen.has(v.id))return;seen.add(v.id);
    list.push({id:v.id,name:String(v.name||v.id),hide:Array.isArray(v.hide)?v.hide.filter(x=>typeof x==='string'):[]});
  });
  if(!list.length)return undefined;
  return {active:list.some(v=>v.id===a.active)?a.active:list[0].id,list};
}
/* ── arbre : ligne « 🗂 Variante » sous le fil d'Ariane ── */
function asmVarTreeRow(t){
  if(!asm||typeof asmOn!=='function'||!asmOn())return;
  if(!asm.comps.some(c=>(c.occ||[]).length))return;
  const V=asmVarsOf();
  const d=document.createElement('div');d.className='tgroup asmVarRow';d.id='asmVarTree';
  d.style.cssText='display:flex;align-items:center;gap:4px;flex-wrap:wrap';
  d.title='Variantes d’affichage de l’assemblage : chacune garde ses composants montrés / cachés (œil de l’arbre). Choisies vue par vue dans le PLAN.';
  const l=document.createElement('span');l.textContent='🗂';l.style.flex='none';d.appendChild(l);
  const s=document.createElement('select');s.style.cssText='flex:1 1 90px;min-width:70px';s.setAttribute('aria-label','Variante');
  V.list.forEach(v=>{const o=document.createElement('option');o.value=v.id;o.textContent=v.name;if(v.id===V.active)o.selected=true;s.appendChild(o);});
  s.onchange=()=>asmVarActivate(s.value);
  s.onclick=e=>e.stopPropagation();
  d.appendChild(s);
  const btn=(txt,tip,fn,off)=>{const b=document.createElement('button');b.className='mini';b.textContent=txt;b.title=tip;
    b.style.cssText='padding:0 5px;height:20px;min-height:0;line-height:18px;flex:none';b.disabled=!!off;
    b.onclick=e=>{e.stopPropagation();fn();};d.appendChild(b);};
  btn('＋','Nouvelle variante (copie de l’affichage actuel)',()=>{
    let nm=asmVarNameFree();try{const r=prompt('Nom de la nouvelle variante :',nm);if(r===null)return;nm=r;}catch(e){}
    asmVarNew(nm);});
  btn('✎','Renommer la variante',()=>{
    const v=asmVarActive();let r=null;try{r=prompt('Nom de la variante :',v.name);}catch(e){}
    if(r!=null)asmVarRename(v.id,r);});
  btn('🗑','Supprimer la variante',()=>{
    const v=asmVarActive();let ok=true;try{ok=confirm('Supprimer la variante « '+v.name+' » ?');}catch(e){}
    if(ok)asmVarDelete(v.id);},V.list.length<2);
  t.appendChild(d);
}
