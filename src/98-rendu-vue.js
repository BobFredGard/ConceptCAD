/* ---------- environnements de RENDU dans la vue CAO (V0.10.0) ----------
   Réglages de vue ⚙ → « Environnement » : « Actuel (CAO) » (fond du thème, sol miroir, couleurs
   de la CAO) ou une ambiance de l'atelier RENDU (98-rendu) — Studio, Studio lumineux, Atelier,
   Extérieur, Scène noire — pour modéliser avec le rendu : reflets de l'ambiance, ombre douce au
   sol, fond dégradé. Les arêtes, esquisses, surbrillances restent celles de la CAO.
   V0.17.0 — « rendu léger » pour travailler : en ambiance, chaque pièce prend son APPARENCE DE RENDU
   (doc.rendu, o.rendu en assemblage ; à défaut matériau et couleur de la CAO), choisie au clic droit
   (98-rendu-apparence) : matériau, couleur, relief procédural (brossé, sablé, bois… : relShader,
   98-rendu-reliefs), taches de patine, paillettes ; vernis approché par la rugosité (matière standard).
   Espaces CAO et FAO (les parcours, le brut et la simulation gardent leur dessin) ; PLAN : actuel.
   Comment : seules les matières des CORPS sont retouchées (onBeforeCompile) — couleur, métal et
   rugosité lus dans des uniformes (mat.color n'est jamais modifiée : la CAO la relit), puis tons
   ACES et sortie sRGB dans leur shader. Le moteur garde sa sortie linéaire : tout le reste de la
   scène s'affiche exactement comme avant. */
const VENV_LIST=[['actuel','Actuel (CAO)'],['rendu','Rendu direct (réglages RENDU)'],['vitrine','Vitrine (douce)'],['vitrineR','Vitrine brillante (reflets)'],['studio','Studio'],['clair','Studio lumineux'],['atelier','Atelier'],['exterieur','Extérieur'],['noir','Scène noire']];
const VENV_SOL={studio:'#b4b8bf',clair:'#e2e4e8',atelier:'#272b31',exterieur:'#7d8894',noir:'#0b0b0d'}; // couleur du sol (case « Sol »)
const VENV_FOND={studio:['#d3d6db','#9a9fa7'],clair:['#f4f5f7','#cdd1d7'],atelier:['#3a4049','#121417'],exterieur:['#b7c5d4','#6a7684'],noir:['#1b1b1e','#000000']};
let vEnv='actuel';
try{const v=localStorage.getItem('minifusion_env');if(v&&VENV_LIST.some(x=>x[0]===v))vEnv=v;}catch(e){}
const vEnvS={on:false,amb:null,rt:null,key:null,bg:null,pmrem:null,sun:null,floor:null,mats:new Set(),supK:null,supTex:{}};
const VENV_GLSL=[
  'uniform vec3 uEnvCol;uniform float uEnvMet;uniform float uEnvRou;uniform float uEnvGlass;uniform float uEnvVit;',
  'vec3 vEnvRrt(vec3 v){vec3 a=v*(v+0.0245786)-0.000090537;vec3 b=v*(0.983729*v+0.4329510)+0.238081;return a/b;}',
  'vec3 vEnvAces(vec3 c){',
  '  const mat3 I=mat3(vec3(0.59719,0.07600,0.02840),vec3(0.35458,0.90834,0.13383),vec3(0.04823,0.01566,0.83777));',
  '  const mat3 O=mat3(vec3(1.60475,-0.10208,-0.00327),vec3(-0.53108,1.10813,-0.07276),vec3(-0.07367,-0.00605,1.07602));',
  '  c*=1.0/0.6;c=I*c;c=vEnvRrt(c);c=O*c;return clamp(c,0.0,1.0);}',
  // tons « Vitrine » : les mêmes que l'atelier (rpNeutre, 98-rendu-post)
  'vec3 vEnvNeutre(vec3 c){',
  '  float x = min(c.r, min(c.g, c.b)); c -= x < 0.08 ? x - 6.25 * x * x : 0.04; float p = max(c.r, max(c.g, c.b)); if(p < 0.76) return max(c, 0.0);',
  '  float n = 1.0 - 0.0576 / (p - 0.52); c *= n / p; return mix(c, vec3(n), 1.0 - 1.0 / (0.15 * (p - n) + 1.0)); }',
  ''].join('\n');
function vEnvActive(){return vEnvS.on;}
function vEnvSet(k){
  vEnv=VENV_LIST.some(x=>x[0]===k)?k:'actuel';
  try{localStorage.setItem('minifusion_env',vEnv);}catch(e){}
  const s=document.getElementById('optEnv');if(s)s.value=vEnv;
  const b=document.getElementById('btnLive');if(b)b.classList.toggle('on',vEnv!=='actuel');
  vEnvTouched();
}
/* ── Vitrine dans la vue (V1.23.1) : les deux vues de catalogue de l'atelier (RW_VITRINES, 98-rendu-web), avec leurs
   tons, leur exposition et leur lampe. Les choisir pose aussi les cases Sol, Miroir et Ombre (douce : sans reflet
   au sol ni disque, sur un fond en halo ; brillante : avec), qui restent libres ensuite ; les quitter remet les cases d'avant (vEnvAv). */
let vEnvAv=null;
const vEnvVit=k=>k==='vitrine'||k==='vitrineR';
function vEnvBoxes(sol,mir,omb){
  floorOn=sol;mirrorOn=mir;vShadowOn=omb;
  [['optFloor',floorOn],['optMirror',mirrorOn],['optShadow',vShadowOn]].forEach(([id,on])=>{const c=document.getElementById(id);if(c)c.checked=on;});
  try{localStorage.setItem('minifusion_sol',floorOn?'on':'off');localStorage.setItem('minifusion_mirror',mirrorOn?'on':'off');localStorage.setItem('minifusion_ombre',vShadowOn?'on':'off');}catch(e){}
}
function vEnvChoose(k){ // choix à la main (liste ⚙, bouton Rendu direct)
  const was=vEnvVit(vEnv),now=vEnvVit(k);
  if(now){if(!was)vEnvAv={sol:floorOn,miroir:mirrorOn,ombre:vShadowOn};const P=RW_VITRINES[k];vEnvBoxes(P.solOn,P.miroir,P.ombreOn);}
  else if(was){const a=vEnvAv||{sol:true,miroir:true,ombre:true};vEnvAv=null;vEnvBoxes(a.sol,a.miroir,a.ombre);}
  vEnvSet(k);
  try{refreshMirror();}catch(e){}
  try{viewWake();}catch(e){}
}
function vEnvLights(C){ // lampes de la vue : en Vitrine, la seule lampe de l'atelier (force et direction) ; sinon les leurs
  [typeof scene!=='undefined'?scene:null,typeof asmScene!=='undefined'?asmScene:null].forEach(S=>{if(!S)return;
    S.children.forEach(l=>{
      if(!l.isLight||l.name==='vEnvSun')return;
      let s=l.userData.vit;
      if(!C||!C.vit){if(s){l.intensity=s.i;if(s.p)l.position.copy(s.p).applyQuaternion(viewLightQ);delete l.userData.vit;}return;}
      if(!s)s=l.userData.vit={i:l.intensity,p:l.isDirectionalLight?new THREE.Vector3(60,-40,120):null};
      if(!s.p){l.intensity=0;return;}
      const a=vEnvS.key[0]*Math.PI/180,e=vEnvS.key[1]*Math.PI/180;
      l.intensity=C.vit.lum*1.4*Math.PI;l.position.set(140*Math.cos(e)*Math.cos(a),140*Math.cos(e)*Math.sin(a),140*Math.sin(e)).applyQuaternion(viewLightQ);
    });});
}
/* ── environnement PROPRE à chaque pièce : enregistré dans son fichier (clé env), remis à l'ouverture et
   au changement de composant. Pour la pièce active, la référence reste l'état affiché (vEnvCollect, relevé à
   l'enregistrement) ; d._env ne garde que celui des pièces au repos : « _ » le tient hors du filet d'annulation
   (45) et Ctrl+Z ne change pas l'ambiance. Pièce sans environnement (ancien fichier, nouvelle pièce) : celui de
   l'écran reste en place, puis devient le sien. Appareil photo, qualité et finition de l'image n'en font pas partie. */
const VENV_DOC_KEYS=['amb','envRot','envInt','lum','fond','fc1','fc2','ombre','douceur','solOn','solCol','miroir','ombreOn','support','contact'];
let vEnvSig=null,vEnvApplying=false;
function vEnvCollect(){
  const st=(rd&&rd.st)||vEnvRdSt||(vEnvRdSt=rdSettings()),r={};
  VENV_DOC_KEYS.forEach(k=>{if(st[k]!==undefined)r[k]=st[k];});
  return Object.assign({v:vEnv,sol:floorOn,miroir:mirrorOn,ombre:vShadowOn,rd:r},vEnvAv?{av:vEnvAv}:null);
}
function vEnvNorm(o){ // lecture d'un fichier : valeurs simples seulement, jamais un réglage étranger
  if(!o||typeof o!=='object'||Array.isArray(o))return null;
  const r={},s=o.rd&&typeof o.rd==='object'?o.rd:{};
  VENV_DOC_KEYS.forEach(k=>{if(['string','number','boolean'].includes(typeof s[k]))r[k]=s[k];});
  return {v:VENV_LIST.some(x=>x[0]===o.v)?o.v:'actuel',sol:o.sol!==false,miroir:o.miroir!==false,ombre:o.ombre!==false,rd:r,...(o.av&&typeof o.av==='object'?{av:{sol:o.av.sol!==false,miroir:o.av.miroir!==false,ombre:o.av.ombre!==false}}:null)};
}
function vEnvDocApply(env){ // met à l'écran l'environnement d'une pièce ; sans environnement, rien ne change
  if(!env)return;
  vEnvApplying=true;
  try{
    vEnvSet(env.v);vEnvAv=vEnvVit(env.v)?env.av||null:null;
    vEnvBoxes(env.sol,env.miroir,env.ombre);
    if(rd&&rd.st){Object.assign(rd.st,env.rd);rdRefresh('env');rdPanel();}
    else{const st=Object.assign(rdSettings(),env.rd);try{localStorage.setItem(RD_LS,JSON.stringify(st));}catch(e){}vEnvRdSt=st;}
    try{refreshMirror();}catch(e){}
  }finally{vEnvApplying=false;}
  vEnvSig=JSON.stringify(vEnvCollect());
}
function vEnvTouched(){ // réglage changé à la main : la pièce est modifiée (brouillon écrit, sans rejeu ni étape d'annulation)
  if(vEnvApplying)return;
  try{
    const s=JSON.stringify(vEnvCollect());
    if(s===vEnvSig)return;
    vEnvSig=s;dirty=true;autosave();
  }catch(e){}
}
/* ── « Rendu direct » (V0.19.1) : l'ambiance, sa rotation, la force des reflets, le fond (dégradé ou uni)
   et la couleur du sol sont ceux de la fenêtre RENDU (98-rendu : rd.st, ou ses réglages enregistrés) ;
   les autres ambiances gardent leur fond. Image HDRI, studio courbe, fond transparent : fond de l'ambiance. */
let vEnvRdSt=null; // réglages de l'atelier relus (rdSave remet à null)
function vEnvCfg(){
  if(vEnvVit(vEnv)){const P=RW_VITRINES[vEnv];return {amb:P.amb,rot:P.envRot,int:P.envInt,fond:[P.fc1,P.fc2],sol:P.fc2,halo:P.fond==='halo',sig:vEnv,vit:{lum:P.lum,ev:P.ev,flou:P.douceur,ombre:P.ombre,contact:P.contact}};}
  if(vEnv!=='rendu'){const f=VENV_FOND[vEnv]||VENV_FOND.studio;return {amb:vEnv,rot:0,int:1,fond:f,sol:VENV_SOL[vEnv]||VENV_SOL.studio,sig:vEnv};}
  let st=rd&&rd.st;
  if(!st){if(!vEnvRdSt)vEnvRdSt=rdSettings();st=vEnvRdSt;}
  const amb=RD_AMB.some(a=>a[0]===st.amb)?st.amb:'studio';
  const f=st.fond==='degrade'||st.fond==='halo'?[st.fc1,st.fc2]:st.fond==='uni'?[st.fc1,st.fc1]:VENV_FOND[amb];
  const sol=st.solCol||(st.fond==='degrade'||st.fond==='halo'||st.fond==='uni'?f[1]:VENV_SOL[amb]);
  return {amb,rot:+st.envRot||0,int:st.envInt!=null?+st.envInt:1,fond:f,sol,halo:st.fond==='halo',vit:vEnvVit(amb)?{lum:+st.lum||0,ev:+st.ev||0,flou:+st.douceur||0,ombre:+st.ombre||0,contact:+st.contact||0}:null,sig:['rendu',st.fond==='halo',amb,st.envRot,f[0],f[1]].join('|')};
}
/* ── support (sol texturé) dans la vue 3D : le même réglage que la fenêtre RENDU, dans tous les environnements
   des espaces CAO et FAO. Le sol de la vue n'est pas éclairé et sa sortie est linéaire : la tuile s'affiche telle quelle. ── */
function vEnvSupKey(){
  const st=(rd&&rd.st)||vEnvRdSt||(vEnvRdSt=rdSettings());
  return st.support&&RD_SUP_DEF[st.support]?st.support:'';
}
function vEnvSupFloor(){ // un support choisi se voit : la case « Sol » se coche
  floorOn=true;const c=document.getElementById('optFloor');if(c)c.checked=true;
  try{localStorage.setItem('minifusion_sol','on');}catch(e){}
  try{refreshMirror();}catch(e){}
}
function vEnvSupChoose(v){ // liste des réglages de vue : écrit le réglage de la fenêtre RENDU
  if(rd&&rd.st)rd.st.support=v;
  else{const st=rdSettings();st.support=v;try{localStorage.setItem(RD_LS,JSON.stringify(st));}catch(e){}vEnvRdSt=st;}
  if(v)vEnvSupFloor();
  vEnvTouched();
}
function vEnvSupSync(cao){ // à chaque image : ne touche au sol que si le support change
  const k=cao?vEnvSupKey():'';
  if(k===vEnvS.supK||!mirrorU)return;
  vEnvS.supK=k;
  const s=document.getElementById('optSup');if(s&&cao){s.value=k;rdSupMark(k);}
  const U=mirrorU,d=k?RD_SUP_DEF[k]:null;
  if(k&&!vEnvS.supTex[k]){const S=rdSupTex(k),t=new THREE.DataTexture(S.data,S.N,S.N,THREE.RGBAFormat);
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;
    vEnvS.supTex[k]=t;}
  U.uSup.value=k?1:0;U.tSup.value=k?vEnvS.supTex[k]:null;U.uSupT.value=d?d.t:100;U.uSupK.value=d&&d.k!=null?d.k:1;U.uSupB.value=d&&d.b||0;
  mirrorDirty=true;
}
/* ── matières des corps ── */
function vEnvPatch(m){
  if(!m||!m.isMeshStandardMaterial||m.userData.vEnv)return;
  const U={uEnvCol:{value:new THREE.Color()},uEnvMet:{value:0.35},uEnvRou:{value:0.4},uEnvGlass:{value:0},uEnvVit:{value:0}, // uEnvVit : exposition des tons « Vitrine » (0 = tons ACES)
    uGlR:{value:0},uGlTint:{value:new THREE.Color(1,1,1)}, // verre des « Matériaux réalistes » (98-rendu-vue2-reel)
    // relief, patine, paillettes (relShader, 98-rendu-reliefs) : réglés à chaque image (vEnvTick), sans recompiler
    uRelT:{value:0},uRelF:{value:1},uRelA:{value:0},uRelR:{value:0},uRelD:{value:new THREE.Vector3(1,0,0)},
    uSfV:{value:0},uSfW:{value:0},uSfS:{value:0},uSfPaint:{value:0},uFlT:{value:1},uFlI:{value:0}};
  m.userData.vEnv={U,obc:m.onBeforeCompile,key:m.customProgramCacheKey,env:m.envMap,ei:m.envMapIntensity};
  m.onBeforeCompile=function(sh,r){
    Object.assign(sh.uniforms,U);
    const inT=vTransRT(r); // V1.8.27 : image cachée du verre déformant : sortie linéaire
    relShader(sh);sh.fragmentShader='#define SURF_FLAKE\n'+sh.fragmentShader; // paillettes : sans effet tant que uFlI = 0
    sh.fragmentShader=VENV_GLSL+MREEL_UNI+sh.fragmentShader
      .replace('#include <opaque_fragment>',MREEL_OPAQUE)
      .replace('vec4 diffuseColor = vec4( diffuse, opacity );','vec4 diffuseColor = vec4( pow( uEnvCol, vec3( 2.2 ) ), opacity );')
      .replace('vec3 totalEmissiveRadiance = emissive;','vec3 totalEmissiveRadiance = pow( emissive, vec3( 2.2 ) );')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor = uEnvRou;')
      .replace('#include <metalnessmap_fragment>','float metalnessFactor = uEnvMet;')
      .replace('#include <colorspace_fragment>',inT?'#include <colorspace_fragment>':
        // verre approché : plus opaque et plus réfléchissant sur les bords (Fresnel)
        'if( uGlR < 0.5 ) gl_FragColor.a = clamp( gl_FragColor.a + uEnvGlass * 0.6 * pow( 1.0 - abs( dot( normalize( normal ), normalize( vViewPosition ) ) ), 3.0 ), 0.0, 1.0 );'+
        'gl_FragColor.rgb = uEnvVit > 0.0 ? vEnvNeutre( gl_FragColor.rgb * uEnvVit ) : vEnvAces( gl_FragColor.rgb ); gl_FragColor = sRGBTransferOETF( gl_FragColor );');
  };
  m.customProgramCacheKey=function(){return 'vEnvPhoto4';};
  m.envMap=vEnvS.rt.texture;m.envMapIntensity=1;
  if(m.envMapRotation&&typeof viewLightQ!=='undefined'){m.userData.vEnv.rot=m.envMapRotation.clone();m.envMapRotation.setFromQuaternion(viewLightQ);} // V0.99.6 : reflets tournés avec le haut de la vue
  m.needsUpdate=true;vEnvS.mats.add(m);
}
function vEnvUnpatch(m){
  const s=m&&m.userData&&m.userData.vEnv;if(!s)return;
  m.onBeforeCompile=s.obc;m.customProgramCacheKey=s.key;m.envMap=s.env;m.envMapIntensity=s.ei;
  if(s.rot&&m.envMapRotation)m.envMapRotation.copy(s.rot);
  delete m.userData.vEnv;m.needsUpdate=true;
  // three garde le programme compilé par matériau et, en le reprenant au retour en ambiance, n'y
  // rebranche PAS nos uniformes (couleur, matériau figés jusqu'au rechargement) : on l'oublie
  m.dispose();
}
function vEnvMeshes(cb){
  // corps de la pièce (hors modes congé / dépouille / coque : leur matière est celle de l'outil)
  (bodies||[]).forEach(b=>{
    if(!b||b.ghost||!b.mesh||!b.mesh.material)return;
    if(b._xSaved!=null||b._dSaved!=null||b._cSaved!=null)return;
    const id=bodyIdOfRuntime(b),L=id?renderLookOf(id):{mat:null,color:b.color||0x9a9aa0,rel:null}; // apparence de RENDU (12-materiaux), sinon celle de la CAO
    cb(b.mesh,L);
    // passe intérieure d'un corps transparent (glassDepthMask, src/20) : même apparence
    b.mesh.children.forEach(c=>{if(c.isMesh&&c.material&&c.material.isMeshStandardMaterial)cb(c,L);});
  });
  // autres composants (autour de la pièce, ou mode Assembler) : apparence capturée (47, userData.rd)
  const visit=root=>{if(!root)return;root.traverse(o=>{const r=o.isMesh&&o.userData&&o.userData.rd;if(r&&!r.ghost)cb(o,{mat:r.mat||null,color:r.color!=null?r.color:r.ccol,rel:r.rel||null});});};
  visit(scene.getObjectByName('asmCtx'));
  try{if(asmMode==='asm'&&asmScene)visit(asmScene.getObjectByName('asmOcc'));}catch(e){}
}
function vEnvRelU(U,L,d){
  // relief effectif (corps, sinon matériau), taches de la patine, paillettes — comme l'atelier, sans usure des arêtes
  const rl=relOf({rel:L.rel},d),P=rl?REL_DEF[rl.t]:null,S=surfOpts({rel:L.rel},d);
  U.uRelT.value=rl?REL_ID[rl.t]:0;U.uRelF.value=rl?1/rl.e:1;U.uRelA.value=rl?P.a*(rl.e/P.e):0;U.uRelR.value=rl?P.r:0;
  U.uRelD.value.set(rl&&rl.d==='x'?1:0,rl&&rl.d==='y'?1:0,rl&&rl.d==='z'?1:0);if(!rl)U.uRelD.value.set(1,0,0);
  U.uSfV.value=S.pat.v;U.uSfPaint.value=S.paint?1:0;U.uFlT.value=S.fl?S.fl.t:1;U.uFlI.value=S.fl?S.fl.i:0;
}
/* ── ambiance, fond, sol ── */
function vEnvBg(){
  const C=vEnvCfg(),f=C.fond,W=C.halo?512:16;
  const c=document.createElement('canvas');c.width=W;c.height=512;
  const x=c.getContext('2d'),g=C.halo?x.createRadialGradient(0,0,0,0,0,1):x.createLinearGradient(0,0,0,512);g.addColorStop(0,f[0]);g.addColorStop(1,f[1]);
  if(C.halo)x.setTransform(W*0.7071,0,0,512*0.9192,W*0.5,512*0.35); // ellipse claire au tiers haut, jusqu'aux coins (RP_FINAL, 98-rendu-post)
  x.fillStyle=g;if(C.halo)x.fillRect(-2,-2,4,4);else x.fillRect(0,0,16,512);
  if(vEnvS.bg)vEnvS.bg.dispose();
  vEnvS.bg=new THREE.CanvasTexture(c); // sortie linéaire du moteur : les couleurs s'affichent telles quelles
  scene.background=vEnvS.bg;
}
function vEnvOn(){
  if(!vEnvS.pmrem)vEnvS.pmrem=new THREE.PMREMGenerator(renderer);
  const C=vEnvCfg();
  if(vEnvS.amb!==C.sig){
    const old=vEnvS.rt,{rt,key}=rdEnvTex(vEnvS.pmrem,C.amb,C.rot);
    vEnvS.rt=rt;vEnvS.key=[key[0]+C.rot,key[1]];vEnvS.amb=C.sig;
    vEnvS.mats.forEach(m=>{if(m.userData&&m.userData.vEnv)m.envMap=rt.texture;});
    if(old)old.dispose();
    vEnvBg();
  }
  if(vEnvS.on)return;
  vEnvS.on=true;
  if(scene.background!==vEnvS.bg)vEnvBg();
  try{floorSync();}catch(e){} // sol : couleur de l'ambiance, bords fondus (10-scene-3d)
}
function vEnvOff(){
  vEnvS.on=false;vEnvLights(null);
  vEnvS.mats.forEach(vEnvUnpatch);vEnvS.mats.clear();
  scene.background=new THREE.Color();
  try{mf3D(mfThemeCur());}catch(e){} // fond et sol du thème
  if(vEnvS.bg){vEnvS.bg.dispose();vEnvS.bg=null;}
  if(vEnvS.rt){vEnvS.rt.dispose();vEnvS.rt=null;}vEnvS.amb=null;
  try{floorSync();}catch(e){}
}
/* ── ombre de contact (V1.23.1) : la pièce vue de dessous, toute sa silhouette (elle pâlit en hauteur), puis floutée —
   la grande ombre douce des pages 3D (rwVue, 98-rendu-web, a la sienne : la page est autonome). Le plan est posé
   DANS le plan d'ombre portée (fl) : il se cache, se reflète et s'exporte avec lui. Verres exclus. ── */
function vContact(r,S,meshes,fl,c,U,R,zc){ // zc : hauteur du sol le long de U, depuis c ; R : demi-diagonale
  const N=512,cote=R*2.6,haut=R*0.45;let K=fl.userData.contact;
  if(!K){
    const rt=()=>new THREE.WebGLRenderTarget(N,N);
    K=fl.userData.contact={a:rt(),b:rt(),cam:new THREE.OrthographicCamera(-1,1,1,-1,0,1),cq:new THREE.OrthographicCamera(-1,1,1,-1,0,1),sq:new THREE.Scene(),
      noir:new THREE.ShaderMaterial({side:THREE.DoubleSide,blending:THREE.NoBlending,
        vertexShader:'varying float p;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);p=gl_Position.z*0.5+0.5;}',
        fragmentShader:'varying float p;void main(){float q=clamp(p,0.0,1.0);gl_FragColor=vec4(0.0,0.0,0.0,1.0-q*q*q*q);}'}),
      flou:new THREE.ShaderMaterial({depthTest:false,depthWrite:false,blending:THREE.NoBlending,uniforms:{t:{value:null},d:{value:new THREE.Vector2()}},
        vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
        fragmentShader:'varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){float a=0.0,s=0.0;for(int i=-12;i<=12;i++){float w=exp(-float(i*i)/60.0);a+=w*texture2D(t,u+d*float(i)).a;s+=w;}gl_FragColor=vec4(0.0,0.0,0.0,a/s);}'})};
    K.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),K.flou);K.quad.frustumCulled=false;K.sq.add(K.quad);K.cam.layers.set(7);
    K.plan=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:K.a.texture,transparent:true,depthWrite:false,toneMapped:false}));
    K.plan.raycast=()=>{};K.plan.userData.noMirror=true;K.plan.renderOrder=-1;fl.add(K.plan);
  }
  const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,0,1),U),X=new THREE.Vector3(-1,0,0).applyQuaternion(q),Y=new THREE.Vector3(0,1,0).applyQuaternion(q),o=K.cam;
  o.left=o.bottom=-cote/2;o.right=o.top=cote/2;o.near=0;o.far=haut;o.updateProjectionMatrix();
  o.position.copy(c).addScaledVector(U,zc-R*0.001);o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X,Y,U.clone().negate()));o.updateMatrixWorld(); // regarde vers le haut : X retourné
  const bg=S.background,om=S.overrideMaterial,t0=r.getRenderTarget(),ca=r.getClearAlpha(),au=r.shadowMap.autoUpdate,nu=r.shadowMap.needsUpdate,ac=r.autoClear;
  meshes.forEach(m=>m.layers.enable(7));
  try{
    r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=false;r.autoClear=true;S.background=null;S.overrideMaterial=K.noir;r.setClearAlpha(0);
    r.setRenderTarget(K.a);r.clear();r.render(S,o);
    [0.0075,0.002].forEach(p=>{K.flou.uniforms.t.value=K.a.texture;K.flou.uniforms.d.value.set(p,0);r.setRenderTarget(K.b);r.render(K.sq,K.cq);
      K.flou.uniforms.t.value=K.b.texture;K.flou.uniforms.d.value.set(0,p);r.setRenderTarget(K.a);r.render(K.sq,K.cq);});
  }finally{
    meshes.forEach(m=>m.layers.disable(7));S.overrideMaterial=om;S.background=bg;r.setRenderTarget(t0);r.setClearAlpha(ca);r.shadowMap.autoUpdate=au;r.shadowMap.needsUpdate=nu;r.autoClear=ac;
  }
  fl.updateMatrixWorld();
  K.plan.matrixAutoUpdate=false;
  K.plan.matrix.compose(new THREE.Vector3().copy(c).addScaledVector(U,zc-R*0.0015),q,new THREE.Vector3(-cote,cote,1)).premultiply(fl.matrixWorld.clone().invert());K.plan.matrixWorldNeedsUpdate=true;
}
function vContactOp(fl,v){const K=fl&&fl.userData.contact;if(K){K.plan.visible=v>0;K.plan.material.opacity=Math.min(1,v);}}
function vContactFree(fl){const K=fl&&fl.userData.contact;if(!K)return;[K.a,K.b,K.noir,K.flou,K.quad.geometry,K.plan.geometry,K.plan.material].forEach(x=>x.dispose());fl.remove(K.plan);delete fl.userData.contact;}
/* V1.35.1 — carte graphique perdue puis rendue (pilote relancé, veille) : three.js refait ce qui a des données côté
   programme, pas les images CALCULÉES sur la carte et gardées derrière « rien n'a changé » : carte d'ombre, ombre de
   contact, reflets d'ambiance. Le sol restait sans ombre (ou noirci) et les reflets éteints jusqu'à ce qu'une pièce
   bouge. Les trois clés sont oubliées : tout se refait à l'image suivante. */
function vEnvCarteRendue(){
  vEnvS.shSig=null;try{renderer.shadowMap.needsUpdate=true;}catch(e){}
  try{vContactFree(vEnvS.floor);}catch(e){}
  if(vEnvS.on){vEnvS.amb=null;try{vEnvOn();}catch(e){}}
  try{viewWake();}catch(e){}
}
/* ── ombre portée (case « Ombre », tous les environnements de l'espace CAO) ──
   Lampe d'OMBRE seulement (intensité 0 : l'éclairage reste celui de la vue) + plan qui la reçoit. */
let vShadowOn=true;
try{if(localStorage.getItem('minifusion_ombre')==='off')vShadowOn=false;}catch(e){}
function vShadowStart(){
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.VSMShadowMap;
  // V0.21.18 : carte d'ombre recalculée seulement si ce qui la porte change (vEnvTick) — à chaque image,
  // VSM 2048² + flou coûtait ~1 s par image sans carte graphique (SwiftShader : tests navigateur de la CI)
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;vEnvS.shSig=null;
  const sun=new THREE.DirectionalLight(0xffffff,0);sun.name='vEnvSun';sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=6;sun.shadow.blurSamples=16;sun.shadow.bias=-0.0005;
  scene.add(sun);scene.add(sun.target);vEnvS.sun=sun;
  const fl=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShadowMaterial({opacity:0.35,depthWrite:false}));
  fl.name='vEnvFloor';fl.receiveShadow=true;fl.raycast=()=>{};fl.userData.noMirror=true;fl.renderOrder=-2;
  scene.add(fl);vEnvS.floor=fl;
}
function vShadowStop(){
  try{(bodies||[]).forEach(b=>{if(b&&b.mesh)b.mesh.castShadow=false;});}catch(e){}
  try{const g=scene.getObjectByName('asmCtx');if(g)g.traverse(o=>{if(o.isMesh)o.castShadow=false;});}catch(e){}
  try{const g=asmScene&&asmScene.getObjectByName('asmOcc');if(g)g.traverse(o=>{if(o.isMesh)o.castShadow=false;});}catch(e){}
  const off=o=>{if(o&&o.parent)o.parent.remove(o);}; // dans scene ou asmScene (viewDecorTo, 10-scene-3d)
  if(vEnvS.sun){off(vEnvS.sun.target);off(vEnvS.sun);if(vEnvS.sun.shadow.map)vEnvS.sun.shadow.map.dispose();vEnvS.sun=null;}
  if(vEnvS.floor){off(vEnvS.floor);vContactFree(vEnvS.floor);vEnvS.floor.geometry.dispose();vEnvS.floor.material.dispose();vEnvS.floor=null;}
  renderer.shadowMap.enabled=false;renderer.shadowMap.autoUpdate=true;
}
function vCaoWs(){
  if(typeof scene==='undefined'||!scene||typeof renderer==='undefined'||!renderer)return false;
  const ws=document.body&&document.body.getAttribute('data-ws');
  return !ws||ws==='cao'||ws==='fao'; // V0.17.0 : aussi en FAO (la mise en plan garde son dessin)
}
function vEnvApply(mat,L,C){ // matière d'un corps → apparence de rendu L ({mat,color,rel}) dans l'ambiance C (vEnvCfg)
  vEnvPatch(mat);const U=mat.userData.vEnv&&mat.userData.vEnv.U;
  if(!U)return;
  const d=matDef(L.mat);
  // V0.99.40 : couleurs par sommet (pièces d'un STEP) : elles portent la couleur — sans matériau de rendu, pas
  // de teinte du corps par-dessus (le bleu du corps × une pièce rouge = presque noir)
  U.uEnvCol.value.setHex(mat.vertexColors&&!L.mat?0xffffff:L.color);
  U.uEnvGlass.value=0;U.uEnvVit.value=C.vit?Math.pow(2,C.vit.ev):0;
  if(d&&d.trans){U.uEnvMet.value=0;U.uEnvRou.value=d.rough;U.uEnvGlass.value=1;} // verre approché : lisse, reflets nets, bords plus opaques
  else if(mat.transparent&&!d){U.uEnvMet.value=mat.metalness;U.uEnvRou.value=mat.roughness;} // transparence CAO sans matériau : réglages de setMatAlpha (avec matériau : le sien, transparence gardée)
  else{U.uEnvMet.value=d?d.metal:0.15;U.uEnvRou.value=d?(d.cc?d.rough+((d.ccr!=null?d.ccr:0.1)-d.rough)*d.cc*0.5:d.rough):0.42;} // vernis : reflets plus nets
  vEnvRelU(U,L,d);
  if(mat.envMap!==vEnvS.rt.texture)mat.envMap=vEnvS.rt.texture;
  mat.envMapIntensity=matEnvInt(U.uEnvMet.value,C.int); // « Reflets » de la fenêtre RENDU (1 pour les autres ambiances) ; un métal en garde un minimum (V1.7.64)
}
/* ── PLAN (V0.23.4) : vue « Rendu réaliste » — l'image de la vue (mepRender3dImage) est rendue comme le
   Rendu direct (ambiance et reflets de la fenêtre RENDU, apparence de rendu de chaque pièce), le temps
   d'un rendu hors écran ; puis la vue CAO retrouve son état (l'espace PLAN n'a pas d'ambiance). */
function vEnvLookOf(m){ // apparence de rendu d'un maillage projeté : corps de la pièce, composant d'assemblage, sinon sa couleur
  const r=m.userData&&m.userData.rd;
  if(r)return {mat:r.mat||null,color:r.color!=null?r.color:r.ccol,rel:r.rel||null};
  const b=(bodies||[]).find(x=>x&&x.mesh&&(x.mesh===m||x.mesh===m.parent)),id=b?bodyIdOfRuntime(b):null;
  if(id)return renderLookOf(id);
  const mt=Array.isArray(m.material)?m.material[0]:m.material;
  return {mat:null,color:mt&&mt.color?mt.color.getHex():0x9a9aa0,rel:null};
}
function vEnvRealSig(){ // réglages qui changent l'image réaliste (clé de cache des vues PLAN)
  const C=(()=>{const p=vEnv;vEnv='rendu';try{return vEnvCfg();}finally{vEnv=p;}})();
  return C.sig+'|'+C.int;
}
function vEnvRealDo(meshes,fn){
  const prev=vEnv,was=vEnvS.on;
  vEnv='rendu';
  try{
    const C=vEnvCfg();
    if(!vEnvS.on||vEnvS.amb!==C.sig){vEnvS.on=false;vEnvOn();}
    meshes.forEach(m=>{
      const L=vEnvLookOf(m);
      [m].concat(m.children.filter(c=>c.isMesh)).forEach(o=>{if(o.material&&o.material.isMeshStandardMaterial)vEnvApply(o.material,L,C);});
    });
    return fn();
  }finally{
    vEnv=prev;
    if(!was)vEnvOff(); // matières rendues à la CAO ; sinon vEnvTick reprend l'ambiance de la vue
  }
}
const vRootOf=o=>{while(o.parent)o=o.parent;return o;};
const _vEnvBox=new THREE.Box3(),_vEnvC=new THREE.Vector3(),_vEnvSz=new THREE.Vector3();
function vEnvTick(){
  // appelée à chaque image (animate, 10-scene-3d) : suit l'espace de travail, les corps et leurs apparences
  const cao=vCaoWs(),envW=cao&&vEnv!=='actuel',shW=cao&&vShadowOn;
  vEnvSupSync(cao);
  // sol et reflet SUIVENT la pièce (déplacée, modifiée, composant placé) : recalés toutes les 15 images
  vEnvS.n=(vEnvS.n||0)+1;
  if(cao&&vEnvS.n%15===0&&(floorOn||mirrorOn)){try{refreshMirror();}catch(e){}}
  const C=envW?vEnvCfg():null;
  if(envW){if(!vEnvS.on||vEnvS.amb!==C.sig)vEnvOn();}else if(vEnvS.on)vEnvOff();
  if(envW)vEnvLights(C);
  try{mReelTick(cao,envW);}catch(e){} // V1.8.27 : matériaux réalistes, verre (98-rendu-vue2-reel)
  if(shW&&!vEnvS.sun)vShadowStart();else if(!shW&&vEnvS.sun)vShadowStop();
  if(!envW&&!shW)return;
  if(envW&&mirrorU)mirrorU.color.value.set(C.sol); // sol à la couleur de l'ambiance (Rendu direct : celle de la fenêtre RENDU)
  const box=_vEnvBox.makeEmpty(),sg=[],ms=[];
  const asmV=(typeof asmMode!=='undefined'&&asmMode==='asm'&&typeof asmScene!=='undefined'&&asmScene)?asmScene:null;
  vEnvMeshes((m,L)=>{
    const mat=m.material;if(!mat||!mat.isMeshStandardMaterial)return;
    if(envW)vEnvApply(mat,L,C);
    const dv=matDef(L.mat);
    m.castShadow=shW&&m.name!=='glassIn'&&!(dv&&dv.trans); // un corps transparent (réglage CAO) porte aussi son ombre ; sa passe intérieure et le verre, non
    if(shW&&m.parent&&rdShown(m)&&(!asmV||vRootOf(m)===asmV))box.expandByObject(m); // mode Assembler : seuls les composants placés
    if(m.castShadow&&rdShown(m)&&!(mat.transparent&&mat.opacity<0.9))ms.push(m);
    if(m.castShadow&&m.visible){const g=m.geometry,p=g&&g.attributes&&g.attributes.position;sg.push(m.id,g?g.id:0,p?p.version:0,...m.matrixWorld.elements);}
  });
  const fl=vEnvS.floor,sun=vEnvS.sun;if(!shW||!fl||!sun)return;
  const flHide=typeof floorFaoHide==='function'&&floorFaoHide(); // V1.5.18 : plan d'ombre caché en FAO, comme le sol
  fl.visible=!box.isEmpty()&&!flHide;if(box.isEmpty()||flHide)return;
  const dark=!envW||C.amb==='noir'||C.amb==='atelier';fl.material.opacity=C&&C.vit?C.vit.ombre:dark?0.55:0.32;
  box.getCenter(_vEnvC);const R=box.getSize(_vEnvSz).length()*0.5||50;
  fl.scale.set(R*14,R*14,1);
  // V0.23.23 : sur le plan du sol miroir (sous le brut FAO, perpendiculaire au haut de la vue) —
  // posé sous les seuls corps, il coupait le cube du brut qui descend plus bas que la pièce
  const FP=typeof floorPlane!=='undefined'?floorPlane:null;
  if(FP){fl.position.copy(FP.c).addScaledVector(FP.U,-R*0.002);fl.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),FP.U);}
  else{fl.position.set(_vEnvC.x,_vEnvC.y,box.min.z-R*0.002);fl.quaternion.identity();}
  const k=envW?vEnvS.key:[-34,59]; // environnement actuel : direction de la lampe de la vue (10-scene-3d)
  const a=k[0]*Math.PI/180,e=k[1]*Math.PI/180,D=R*4;
  sun.position.set(D*Math.cos(e)*Math.cos(a),D*Math.cos(e)*Math.sin(a),D*Math.sin(e));
  if(typeof viewLightQ!=='undefined')sun.position.applyQuaternion(viewLightQ); // V0.99.6 : la lampe suit le haut de la vue (Z du posage)
  sun.position.add(_vEnvC);
  sun.target.position.copy(_vEnvC);sun.target.updateMatrixWorld();
  const fr=C&&C.vit?Math.max(1,C.vit.flou*2):6,sc=sun.shadow.camera; // Vitrine : ombre aussi douce que sa lampe
  if(sun.shadow.radius!==fr){sun.shadow.radius=fr;sun.shadow.blurSamples=fr>8?25:16;}
  if(sc.right!==R*1.6||sc.far!==R*8){sc.left=-R*1.6;sc.right=R*1.6;sc.top=R*1.6;sc.bottom=-R*1.6;sc.near=R*0.5;sc.far=R*8;sc.updateProjectionMatrix();}
  // corps qui portent l'ombre (géométrie, placement) + lampe : la carte ne se refait que s'ils changent
  sg.push(sun.position.x,sun.position.y,sun.position.z,R,fr);
  const sig=sg.join(',');
  const neuf=sig!==vEnvS.shSig,ct=C&&C.vit?C.vit.contact:0;
  if(neuf){vEnvS.shSig=sig;renderer.shadowMap.needsUpdate=true;}
  if(ct>0&&(neuf||!fl.userData.contact||vEnvS.ctSc!==fl.parent)){ // ombre de contact : refaite avec la carte d'ombre
    const U=FP?FP.U:new THREE.Vector3(0,0,1);vEnvS.ctSc=fl.parent;
    try{vContact(renderer,vRootOf(fl),ms,fl,_vEnvC,U,R,FP?new THREE.Vector3().copy(FP.c).sub(_vEnvC).dot(U):box.min.z-_vEnvC.z);}catch(e){console.warn('ombre de contact',e);}
  }
  vContactOp(fl,ct);
}
(function(){
  // ⚙ Réglages de visualisation → Affichage : liste « Environnement », en tête
  try{
    const mi=document.getElementById('optMirror'),row0=mi&&mi.closest('.setRow');
    if(!row0||document.getElementById('optEnv'))return;
    const row=document.createElement('div');row.className='setRow';
    const lab=document.createElement('label');lab.textContent='Environnement ';
    const s=document.createElement('select');s.id='optEnv';
    s.title='Actuel : fond du thème · Vitrine : la vue de catalogue de l’atelier RENDU, douce, ou brillante avec reflets nets et miroir au sol · ambiances : « rendu léger » pour travailler — éclairage et reflets de l’atelier RENDU, matériaux, reliefs et patine de rendu de chaque pièce (clic droit sur une pièce → Matériau de rendu…) — espaces CAO et FAO';
    VENV_LIST.forEach(([k,t])=>{const o=document.createElement('option');o.value=k;o.textContent=t;if(k===vEnv)o.selected=true;s.appendChild(o);});
    s.onchange=()=>vEnvChoose(s.value);
    lab.appendChild(s);row.appendChild(lab);
    // « Rendu direct » dans la barre de vue, entre l'appareil photo (RENDU) et ⚙ : orange = vue rendue
    const vb=document.getElementById('viewbar'),st=document.getElementById('btnSettings');
    if(vb&&!document.getElementById('btnLive')){
      const cs=document.createElement('style');cs.textContent='#viewbar #btnLive.on{background:#ff9f0a!important;border-color:#ff9f0a!important;color:#1c1c1e!important}';document.head.appendChild(cs);
      const b=document.createElement('button');b.id='btnLive';
      b.title='Rendu direct : la vue rendue comme dans l’atelier RENDU (lumière, reflets, fond, matériaux et reliefs de chaque pièce) — fond et ambiance réglés dans la fenêtre RENDU · clic droit sur une pièce : son matériau';
      b.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px"><circle cx="12" cy="12" r="5"/><path d="M12 7c-1.6 1.2-1.6 8.8 0 10M7.6 9.5c2.8 1 6 1 8.8 0"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
      b.onclick=()=>vEnvChoose(vEnv==='actuel'?'rendu':'actuel');
      vb.insertBefore(b,st||null);
      if(vEnv!=='actuel')b.classList.add('on');
    }
    row0.parentNode.insertBefore(row,row0);
    // liste « Support » : le sol de la vue, le même que dans la fenêtre RENDU
    const rowS=document.createElement('div');rowS.className='setRow';
    const labS=document.createElement('label');labS.textContent='Support ';
    const ss=rdSupSelect('',vEnvSupChoose);ss.id='optSup'; // valeur posée par vEnvSupSync (98-rendu.js n'est pas encore chargé ici)
    ss.title='Matière du sol, à l’échelle réelle : pierre, bois, carrelage, métal, peintures, textiles, verres dépolis, LED… — le même sol dans la fenêtre RENDU';
    labS.appendChild(ss);rowS.appendChild(labS);
    row0.parentNode.insertBefore(rowS,row0);
    row0.parentNode.insertBefore(rdSupGallery(vEnvSupKey,vEnvSupChoose),row0);
    const lo=document.createElement('label');lo.title='Ombre portée de la pièce sur le sol (espace CAO)';
    const co=document.createElement('input');co.type='checkbox';co.id='optShadow';co.checked=vShadowOn;
    co.onchange=()=>{vShadowOn=co.checked;try{localStorage.setItem('minifusion_ombre',vShadowOn?'on':'off');}catch(e){}vEnvTouched();};
    lo.appendChild(co);lo.appendChild(document.createTextNode(' Ombre'));
    row0.appendChild(document.createTextNode(' '));row0.appendChild(lo);
  }catch(e){}
})();
