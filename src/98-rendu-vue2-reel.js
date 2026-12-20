/* ---------- matériaux réalistes dans la vue CAO / FAO (V1.8.27) ----------
   Fred : « certains matériaux, comme le verre, ne sont pas réalistes dans le monde CAO/FAO ».
   Deux cases dans ⚙ Réglages de vue → Affichage, enregistrées sur le poste :
   « Matériaux réalistes » (cochée par défaut) —
     · environnement Actuel (CAO) : chaque pièce qui a un matériau prend son éclat (métal, rugosité, vernis)
       au lieu de l'aspect satiné commun ; les ambiances (Studio…) le faisaient déjà ;
     · verre et transparents (matériau à transmission), dans tous les environnements : clair au lieu de
       laiteux, reflets AJOUTÉS par-dessus (pas atténués par la transparence), bords plus opaques et teintés
       (on y traverse plus de matière : vert du verre, ou la couleur du matériau).
   « Verre déformant » (décochée par défaut, active seulement avec la précédente) — vraie réfraction : une
     copie de la forme en matière physique à transmission (MeshPhysicalMaterial, maillage enfant glassPhys)
     remplace le dessin du corps en verre ; ce qui est derrière apparaît déformé et teinté par l'épaisseur.
     Plus lourd : la vue est dessinée une fois de plus pour le verre.
   Retouche des matières à chaque image (mReelTick, appelée par vEnvTick) ; décochée, les matières des corps
   reprennent l'aspect CAO (applyBodyStyle) et celles des composants leurs valeurs d'origine.
   Pas de changement des corps : la sélection, les arêtes, l'usinage et la mise en plan ne voient rien. */
let mReelOn=true,mRefrOn=false;
try{if(localStorage.getItem('minifusion_matreel')==='off')mReelOn=false;if(localStorage.getItem('minifusion_verrerefr')==='on')mRefrOn=true;}catch(e){}
const mReelMats=new Set(); // matières retouchées (rendues à la CAO quand la case se décoche)
const mReelBodies=new Set(); // maillages dont le verre a une copie qui déforme
const MREEL_OPAQUE=['#include <opaque_fragment>',
  // verre : alpha de base (diffuseColor.a), bords plus opaques et teintés (Fresnel), reflets ajoutés en entier :
  // avec le mélange normal (src·A + fond·(1−A)), couleur = (corps·a + reflets) / A
  'if( uGlR > 0.5 ){',
  '  float aG = diffuseColor.a;',
  '  float fG = pow( 1.0 - abs( dot( normalize( normal ), normalize( vViewPosition ) ) ), 3.0 );',
  '  float aB = clamp( aG + ( 1.0 - aG ) * fG * 0.35, 0.0, 1.0 );',
  '  vec3 dG = ( totalDiffuse + totalEmissiveRadiance ) * mix( vec3( 1.0 ), uGlTint, fG );',
  '  vec3 sG = totalSpecular;',
  '  float AG = clamp( aB + dot( sG, vec3( 0.2126, 0.7152, 0.0722 ) ) * ( 1.0 - aB ), 0.0, 1.0 );',
  '  gl_FragColor = vec4( ( dG * aB + sG ) / max( AG, 0.001 ), AG );',
  '}'].join('\n');
const MREEL_UNI='uniform float uGlR;uniform vec3 uGlTint;\n';
function mReelSet(on){
  mReelOn=!!on;try{localStorage.setItem('minifusion_matreel',mReelOn?'on':'off');}catch(e){}
  const c=document.getElementById('optMatReel');if(c)c.checked=mReelOn;
  const r=document.getElementById('optVerreRefr');if(r)r.disabled=!mReelOn;
  try{viewWake();}catch(e){} // vue en veille : l'image suivante montre le changement
}
function mRefrSet(on){
  mRefrOn=!!on;try{localStorage.setItem('minifusion_verrerefr',mRefrOn?'on':'off');}catch(e){}
  const c=document.getElementById('optVerreRefr');if(c)c.checked=mRefrOn;
  try{viewWake();}catch(e){}
}
/* transmission : three dessine d'abord les pièces opaques dans une image cachée (mipmaps, profondeur non
   résolue) — les matières des ambiances y restent linéaires, sinon le verre les convertirait deux fois */
function vTransRT(r){
  try{const t=r&&r.getRenderTarget&&r.getRenderTarget();return !!(t&&t.resolveDepthBuffer===false&&t.texture&&t.texture.generateMipmaps);}catch(e){return false;}
}
function mReelPatch(m){ // environnement Actuel : composition du verre ajoutée au shader de la matière
  if(!m||m.userData.mReelP)return;
  const U={uGlR:{value:0},uGlTint:{value:new THREE.Color(1,1,1)}};
  const prev=m.onBeforeCompile,key=m.customProgramCacheKey;
  m.userData.mReelP={U,prev,key};
  m.onBeforeCompile=function(sh,r){
    if(prev)prev.call(this,sh,r);
    Object.assign(sh.uniforms,U);
    sh.fragmentShader=MREEL_UNI+sh.fragmentShader.replace('#include <opaque_fragment>',MREEL_OPAQUE);
  };
  m.customProgramCacheKey=function(){return (key?key.call(this):'')+'|mReel1';};
  m.needsUpdate=true;
}
function mReelUnpatch(m){
  const p=m&&m.userData&&m.userData.mReelP;if(!p)return;
  const s=m.userData.vEnv;
  if(s&&s.obc===m.onBeforeCompile){s.obc=p.prev;s.key=p.key;} // ambiance en place : la matière CAO retrouvera la sienne
  else{m.onBeforeCompile=p.prev;m.customProgramCacheKey=p.key;m.dispose();m.needsUpdate=true;}
  delete m.userData.mReelP;
}
function mReelU(m,envW){ // uniformes du verre : ceux de l'ambiance (vEnvPatch) sinon les nôtres
  if(envW&&!m.userData.vEnv)vEnvPatch(m);
  const s=m.userData&&m.userData.vEnv;if(s&&s.U&&s.U.uGlR)return s.U;
  mReelPatch(m);return m.userData.mReelP.U;
}
function mReelKeep(m){ // valeurs d'origine (composants d'assemblage : rendues telles quelles)
  if(m.userData.mReelO)return;
  m.userData.mReelO={tr:m.transparent,op:m.opacity,dw:m.depthWrite,met:m.metalness,rou:m.roughness,
    em:m.emissive?m.emissive.getHex():0,ei:m.envMapIntensity,cw:m.colorWrite};
  mReelMats.add(m);
}
function mReelGlassAlpha(d,g){ // alpha de base d'un verre : « Transparence » du corps sinon celle du matériau
  const t=g<0.999?g:(d.gv||0.12);
  return Math.max(0.03,Math.min(0.9,0.04+0.55*(t-0.1)))*(d.trans<1?1.6:1);
}
function mReelTint(d,col){ // teinte vue sur la tranche : vert du verre clair, sinon la couleur du matériau
  const c=new THREE.Color(col);
  if(c.r+c.g+c.b>2.6)c.setRGB(0.78,0.92,0.85);
  return c;
}
function mReelGlass(m,d,L,envW,body){
  mReelKeep(m);m.userData.mReelGl=true;
  if(!m.transparent){m.transparent=true;m.needsUpdate=true;}
  const g=body&&body.id?bodyGlassOf(body.id):1,a=body&&body.id?bodyOpOf(body.id):1;
  m.opacity=mReelGlassAlpha(d,g)*a;m.depthWrite=false;
  m.metalness=0;m.roughness=d.rough;if(m.emissive)m.emissive.setHex(0);
  if(!envW)m.envMapIntensity=1.2;
  const U=mReelU(m,envW);U.uGlR.value=1;U.uGlTint.value.copy(mReelTint(d,L.color));
}
function mReelSolid(m,d,envW){ // métal, plastique, peinture… : son éclat (environnement Actuel seulement)
  if(envW)return; // les ambiances règlent déjà métal et rugosité (vEnvApply)
  mReelKeep(m);
  const mt=d.metal||0,rou=d.cc?d.rough+((d.ccr!=null?d.ccr:0.1)-d.rough)*d.cc*0.5:d.rough; // vernis : reflets plus nets
  // l'ambiance de la vue CAO est sombre : un métal poli n'y montrerait que du noir (essai alu poli) ;
  // métal ×0,7, rugosité ≥ 0,3 et reflets ×2,2 : il reste clair, ses reflets restent doux et lisibles
  m.metalness=mt*0.7;m.roughness=Math.max(mt>0.5?0.3:0.12,rou);m.envMapIntensity=mt>0.5?2.2:1.2;
  const U=m.userData.mReelP&&m.userData.mReelP.U;if(U)U.uGlR.value=0;
}
function mReelRefr(me,d,L,envW,on){
  const drop=()=>{const o=me.userData.glassPhys;if(o){me.remove(o);try{o.material.dispose();}catch(e){}me.userData.glassPhys=null;}};
  if(!on){const had=!!me.userData.glassPhys;drop();if(me.material&&me.material.userData.mReelO)me.material.colorWrite=true;
    if(had&&me.userData.glassIn)me.userData.glassIn.visible=true;mReelBodies.delete(me);return;}
  let ch=me.userData.glassPhys;
  if(!ch||ch.geometry!==me.geometry){drop();
    ch=new THREE.Mesh(me.geometry,new THREE.MeshPhysicalMaterial({metalness:0,transmission:1,side:THREE.DoubleSide}));
    ch.name='glassPhys';ch.raycast=()=>{};ch.userData.noRd=true;me.add(ch);me.userData.glassPhys=ch;}
  mReelBodies.add(me);
  const m=ch.material,pm=me.material;
  if(!me.geometry.boundingBox)me.geometry.computeBoundingBox();
  const bb=me.geometry.boundingBox,T=bb?Math.max(0.5,Math.min(bb.max.x-bb.min.x,bb.max.y-bb.min.y,bb.max.z-bb.min.z)):10; // épaisseur : la plus petite dimension (plaque, vitre)
  m.transmission=d.trans;m.ior=d.ior||1.5;m.roughness=d.rough;m.thickness=T;
  m.color.set(L.color);m.attenuationColor.copy(mReelTint(d,L.color));m.attenuationDistance=d.trans<1?T*1.5:T*12;
  m.clippingPlanes=pm.clippingPlanes||null;
  if(!envW)m.envMapIntensity=1.2;
  const s=m.userData.vEnv;if(s&&s.U&&s.U.uGlR)s.U.uGlR.value=0; // la copie est opaque : pas de composition
  pm.colorWrite=false; // le corps n'est plus dessiné (sélection, arêtes et passes de profondeur restent les siennes)
  const inn=me.userData.glassIn;if(inn)inn.visible=false;
}
function mReelUnglass(me,body){
  // V1.8.30 — Fred : « la transparence ne disparaît pas en changeant de matière » (matériau de rendu du
  // clic droit, ou de la fiche, passé du verre à autre chose) : la matière reprend ses valeurs d'avant le
  // verre, puis l'aspect CAO du corps (couleur, transparence de la fiche, passes intérieures)
  const fix=m=>{if(!m||!m.userData||!m.userData.mReelGl)return false;delete m.userData.mReelGl;
    const U1=m.userData.vEnv&&m.userData.vEnv.U,U2=m.userData.mReelP&&m.userData.mReelP.U;
    if(U1&&U1.uGlR)U1.uGlR.value=0;if(U2)U2.uGlR.value=0;
    const o=m.userData.mReelO;
    if(o){if(m.transparent!==o.tr){m.transparent=o.tr;m.needsUpdate=true;}
      m.opacity=o.op;m.depthWrite=o.dw;m.metalness=o.met;m.roughness=o.rou;if(m.emissive)m.emissive.setHex(o.em);m.envMapIntensity=o.ei;m.colorWrite=o.cw;
      delete m.userData.mReelO;}
    return true;};
  const was=fix(me.material),inn=me.userData&&me.userData.glassIn;if(inn)fix(inn.material);
  if(was&&body&&body.id){try{applyBodyStyleLive(body.id);}catch(e){}try{buildEdgeOverlay();}catch(e){}}
}
function mReelRestore(){
  mReelBodies.forEach(me=>mReelRefr(me,null,null,false,false));mReelBodies.clear();
  mReelMats.forEach(m=>{
    const o=m.userData.mReelO;if(!o)return;
    if(m.transparent!==o.tr){m.transparent=o.tr;m.needsUpdate=true;}
    m.opacity=o.op;m.depthWrite=o.dw;m.metalness=o.met;m.roughness=o.rou;if(m.emissive)m.emissive.setHex(o.em);m.envMapIntensity=o.ei;m.colorWrite=o.cw;
    mReelUnpatch(m);delete m.userData.mReelO;delete m.userData.mReelGl;
  });
  mReelMats.clear();
  // corps : l'aspect CAO recalculé (couleur, transparence, passes intérieures)
  try{const ids=new Set();(bodies||[]).forEach(b=>{const id=b&&bodyIdOfRuntime(b);if(id)ids.add(id);});ids.forEach(id=>applyBodyStyleLive(id));}catch(e){}
}
function mReelTick(cao,envW){
  if(!cao||!mReelOn){if(mReelMats.size||mReelBodies.size)mReelRestore();return;}
  const seen=new Set();
  vEnvMeshes((me,L)=>{
    const m=me.material;if(!m||!m.isMeshStandardMaterial||me.name==='glassPhys'||me.name==='glassIn'||me.userData.selOn)return; // selOn : pièce choisie dans l'assemblage, une vitre garde la couleur de sélection
    const b=(bodies||[]).find(x=>x&&x.mesh===me),body=b?{id:bodyIdOfRuntime(b)}:null;
    // environnement Actuel : la pièce garde son matériau et sa couleur de CAO (l'apparence de RENDU sert aux ambiances)
    if(!envW&&body&&body.id)L={mat:bodyMatOf(body.id),color:bodyColorOf(body.id),rel:null};
    const d=matDef(L.mat);
    if(!d||!d.trans)mReelUnglass(me,body); // n'est plus en verre : plus de transparence restée collée
    if(!d)return;
    if(d.trans){
      mReelGlass(m,d,L,envW,body);
      const inn=me.userData&&me.userData.glassIn;
      if(inn&&inn.material){mReelGlass(inn.material,d,L,envW,body);inn.material.opacity*=0.7;}
      mReelRefr(me,d,L,envW,mRefrOn);seen.add(me);
    }else if(!m.transparent||m.userData.mReelO)mReelSolid(m,d,envW); // corps rendu transparent à la main : aspect CAO
  });
  mReelBodies.forEach(me=>{if(!seen.has(me))mReelRefr(me,null,null,false,false);}); // plus en verre, ou case décochée
}
(function(){
  // ⚙ Réglages de visualisation → Affichage : les deux cases, sous « Environnement »
  try{
    const env=document.getElementById('optEnv'),row0=env&&env.closest('.setRow');
    if(!row0||document.getElementById('optMatReel'))return;
    const row=document.createElement('div');row.className='setRow';
    const mk=(id,txt,tip,on,cb)=>{const l=document.createElement('label');l.title=tip;
      const c=document.createElement('input');c.type='checkbox';c.id=id;c.checked=on;c.onchange=()=>cb(c.checked);
      l.appendChild(c);l.appendChild(document.createTextNode(' '+txt));return l;};
    row.appendChild(mk('optMatReel','Matériaux réalistes','Chaque pièce avec l’éclat de son matériau (métal, plastique, vernis) et un verre clair avec ses reflets — décoché : aspect CAO uniforme, verre laiteux qui laisse voir l’intérieur',mReelOn,mReelSet));
    row.appendChild(document.createTextNode(' '));
    const lr=mk('optVerreRefr','Verre déformant','Vraie réfraction : ce qui est derrière le verre apparaît déformé et teinté par l’épaisseur, comme à travers une vitre épaisse — plus lourd pour la carte graphique',mRefrOn,mRefrSet);
    row.appendChild(lr);
    row0.parentNode.insertBefore(row,row0.nextSibling);
    mReelSet(mReelOn);
  }catch(e){}
})();
