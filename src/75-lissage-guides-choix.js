/* ═══════════════════════════════════════════════════════════════════════════
   GUIDES D'UN LISSAGE CHOISIES COURBE PAR COURBE, DANS LA VUE (V1.31.0)
   Demande de Fred : « Peut-on sélectionner la courbe et pas l'esquisse ? »
   « 🎯 Choisir dans la vue » : les courbes ouvertes des esquisses affichées passent en orange, celles
   déjà prises en vert, la courbe survolée en blanc. Un clic prend ou retire, jusqu'à Échap.
   f.guides garde « esquisse#trait » pour une courbe, « esquisse » pour toutes ses courbes (75-lissage-guides).
   lgPick = {f, set, C:[{cle, ref, nom, pris, poly:[points]}], grp, hov}
   ═══════════════════════════════════════════════════════════════════════════ */
let lgPick=null;
const LG_COUL={libre:0xff9f0a,pris:0x30d158,survol:0xffffff},LG_PX=10;

// courbes proposables : esquisses visibles, plus celles qui guident déjà ; jamais les sections
function lgPickCourbes(f){
  const G=loftGuideIds(f),S=loftIds(f),pris=new Set(),C=[];
  loftGuideRefs(f).forEach(r=>{const c=lgCourbes(r);if(!c.err)c.L.forEach(g=>pris.add(g.cle));});
  sweepPaths().filter(s=>S.indexOf(s.id)<0&&(s.visible!==false||G.indexOf(s.id)>=0)).forEach(s=>{
    lgProposables(s.id).forEach(g=>{
      const poly=[];g.segs.forEach(e=>{for(let i=poly.length?1:0;i<=48;i++)poly.push(new THREE.Vector3(...e.at(i/48)));});
      C.push({cle:g.cle,nom:g.nom,pris:pris.has(g.cle),poly});
    });
  });
  return C;
}
// prendre ou retirer une courbe → nouvelle liste de guides
function lgBascule(f,cle){
  const R=loftGuideRefs(f),k=R.findIndex(r=>{const c=lgCourbes(r);return !c.err&&c.L.some(g=>g.cle===cle);});
  if(k<0)return R.concat(cle);
  const reste=lgCourbes(R[k]).L.map(g=>g.cle).filter(c=>c!==cle); // esquisse entière : ses autres courbes restent
  return R.slice(0,k).concat(reste,R.slice(k+1));
}
function lgPickVif(){ // le panneau du lissage est-il toujours ouvert ?
  if(!lgPick)return false;
  if(lgPick.f===lfNew)return true;
  const f=fdynFeature();return !!f&&f.id===lgPick.f.id;
}
function lgPickEfface(){
  const g=lgPick&&lgPick.grp;if(!g)return;lgPick.grp=null;
  g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});if(g.parent)g.parent.remove(g);
}
function lgPickDessine(){
  lgPickEfface();
  const g=new THREE.Group(),T=(L,col,vu)=>sk3dTraits(g,L.map(c=>c.poly),{col,larg:{vu,cache:vu-1}}),h=lgPick.hov;g.name='lgPick';
  T(lgPick.C.filter(c=>!c.pris&&c.cle!==h),LG_COUL.libre,4);T(lgPick.C.filter(c=>c.pris&&c.cle!==h),LG_COUL.pris,5);
  T(lgPick.C.filter(c=>c.cle===h),LG_COUL.survol,6);
  (typeof asmRenderScene==='function'?asmRenderScene():scene).add(g);lgPick.grp=g;
}
function lgPickMsg(){
  const n=lgPick.C.filter(c=>c.pris).length,c=lgPick.C.find(x=>x.cle===lgPick.hov);
  faceEl.textContent=c?'Guide : '+c.nom+(c.pris?' — clic pour la retirer':' — clic pour la prendre')
    :'Guides : cliquez les courbes à suivre ('+n+' prise'+(n>1?'s':'')+') — Échap pour finir.';
}
function lgPickStart(f,set){
  lgPickStop();const C=lgPickCourbes(f);
  if(!C.length){faceEl.textContent='Guides : aucune courbe ouverte dans les esquisses affichées.';return false;}
  lgPick={f,set,C,grp:null,hov:null};lgPickDessine();lgPickMsg();return true;
}
function lgPickStop(){
  if(!lgPick)return;lgPickEfface();lgPick=null;
  try{renderer.domElement.style.cursor='';}catch(e){}
  if(typeof document!=='undefined')document.querySelectorAll('.lfGuidePick').forEach(b=>{b.textContent=LG_BOUTON;});
}
const LG_BOUTON='🎯 Choisir dans la vue';
function lgPickSuit(f,set){ // panneau refait : mêmes courbes, guides à jour
  if(!lgPick||!(lgPick.f===f||(f.id&&f.id===lgPick.f.id)))return false;
  lgPick.f=f;lgPick.set=set;lgPick.C=lgPickCourbes(f);lgPickDessine();return true;
}
// courbe la plus proche du curseur à l'écran ; à un pixel près, la plus proche de l'œil
function lgPickSous(e){
  const r=renderer.domElement.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,v=new THREE.Vector3();let b=null;
  lgPick.C.forEach(c=>{
    let p=null,m={d:Infinity,z:0};
    c.poly.forEach(w=>{
      v.copy(w).project(camera);const q=Math.abs(v.z)<=1?[(v.x+1)/2*r.width,(1-v.y)/2*r.height,v.z]:null;
      if(p&&q){const x=q[0]-p[0],y=q[1]-p[1],t=Math.max(0,Math.min(1,((mx-p[0])*x+(my-p[1])*y)/(x*x+y*y||1)));
        const d=Math.hypot(p[0]+x*t-mx,p[1]+y*t-my);if(d<m.d)m={d,z:p[2]+(q[2]-p[2])*t};}
      p=q;
    });
    if(m.d<=LG_PX&&(!b||m.d<b.d-1||(m.d<b.d+1&&m.z<b.z)))b={d:m.d,z:m.z,c};
  });
  return b&&b.c;
}
function lgPickHover(e){
  if(!lgPickVif()){lgPickStop();return false;}
  const c=e.buttons?null:lgPickSous(e),h=c?c.cle:null;if(h===lgPick.hov)return true;
  lgPick.hov=h;lgPickDessine();renderer.domElement.style.cursor=h?'pointer':'';lgPickMsg();return true;
}
function lgPickAt(e){
  if(!lgPickVif()){lgPickStop();return false;}
  const c=lgPickSous(e);if(!c){lgPickMsg();return true;}
  const P=lgPick;P.set(lgBascule(P.f,c.cle));if(lgPick)lgPickMsg();return true;
}
function lgPickBouton(f,set){
  const b=document.createElement('button'),on=lgPickSuit(f,set);b.type='button';b.className='mini lfGuidePick';
  b.textContent=on?'✓ Terminer le choix':LG_BOUTON;b.title='Cliquer les courbes à suivre, une par une, dans la vue 3D';
  b.onclick=()=>{if(lgPick)lgPickStop();else if(lgPickStart(f,set))b.textContent='✓ Terminer le choix';};
  return b;
}
(function(){
  if(typeof document==='undefined'||!document.addEventListener)return;
  document.addEventListener('keydown',e=>{
    if(!lgPick||e.key!=='Escape')return;
    const v=lgPickVif();lgPickStop();if(!v)return;
    e.preventDefault();e.stopPropagation();faceEl.textContent='Choix des guides terminé.';
  },true);
})();
