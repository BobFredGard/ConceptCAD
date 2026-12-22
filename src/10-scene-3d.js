/* ---------- scène façon viewer ---------- */
let mirrorOn=true,mirrorRT=null,mirrorCam=null,mirrorTexMat=null,mirrorU=null,floorMesh=null,axHelper=null,mirrorDirty=true;
let zoomInv=false;
try{const _zi=localStorage.getItem('minifusion_zoominv');if(_zi==='on')zoomInv=true;}catch(e){}
try{const _mo=localStorage.getItem('minifusion_mirror');if(_mo==='off')mirrorOn=false;}catch(e){}
let floorOn=true; // V0.10.0 : case « Sol » (disque du thème) — « Miroir » (mirrorOn) = le reflet seul, indépendant
try{if(localStorage.getItem('minifusion_sol')==='off')floorOn=false;}catch(e){}
// 2026-10-22 : orbite LIBRE (façon Fusion « Free Orbit ») — la pièce tourne dans tous les sens,
// roulis compris ; contrainte (défaut) = le Z de la vue reste en haut de l'écran.
let orbitFree=false,_fo=null,_fz=null,_foMark=null;
try{if(localStorage.getItem('minifusion_orbit')==='libre')orbitFree=true;}catch(e){}
// 2026-10-27 : EFFET DE PERSPECTIVE réglable (⚙ → Perspective) = angle de champ de la caméra 3D,
// 5° (presque orthographique) à 90° (fuyantes marquées) ; 50° par défaut.
let viewFov=50;
try{const _fv=parseFloat(localStorage.getItem('minifusion_fov'));if(_fv>=5&&_fv<=90)viewFov=_fv;}catch(e){}
function makeStudioEnv(){
  // Environnement procédural (reflets PBR) : 6 faces dégradé + boîtes lumineuses. Zéro asset externe.
  function face(draw){const c=document.createElement('canvas');c.width=c.height=256;draw(c.getContext('2d'));return c;}
  function base(ctx,top,mid,bot){const g=ctx.createLinearGradient(0,0,0,256);g.addColorStop(0,top);g.addColorStop(0.55,mid);g.addColorStop(1,bot);ctx.fillStyle=g;ctx.fillRect(0,0,256,256);}
  function softbox(ctx,x,y,w,h){ctx.fillStyle='rgba(255,255,255,0.95)';ctx.fillRect(x,y,w,h);ctx.fillStyle='rgba(255,255,255,0.25)';ctx.fillRect(x-8,y-8,w+16,h+16);}
  const px=face(ctx=>{base(ctx,'#3a3f4a','#6b7484','#17181c');softbox(ctx,60,60,136,60);});
  const nx=face(ctx=>{base(ctx,'#3a3f4a','#6b7484','#17181c');softbox(ctx,60,110,136,60);});
  const py=face(ctx=>{base(ctx,'#f5f7fa','#c9ced6','#8a8f99');});
  const ny=face(ctx=>{base(ctx,'#101114','#17181c','#0a0b0d');});
  const pz=face(ctx=>{base(ctx,'#3a3f4a','#7a8494','#17181c');softbox(ctx,30,70,60,110);softbox(ctx,166,70,60,110);});
  const nz=face(ctx=>{base(ctx,'#33363d','#5d6673','#141518');});
  const tex=new THREE.CubeTexture([px,nx,py,ny,pz,nz]);
  tex.needsUpdate=true;
  return tex;
}
function buildScene(){
  scene=new THREE.Scene(); scene.background=new THREE.Color(0x1c1c1e);
  camera=new THREE.PerspectiveCamera(50,1.5,0.1,5000);
  camSetFov(viewFov,false);
  camera.up.set(0,0,1); // convention CAO : Z vers le haut, Y vers l'arrière, X à droite
  camera.position.set(90,-90,90);
  renderer=new THREE.WebGLRenderer({canvas:$('viewport'),antialias:true,powerPreference:'high-performance'}); // V0.8.8 : carte graphique dédiée (NVIDIA) plutôt que l'intégrée sur un portable hybride
  renderer.localClippingEnabled=true;
  // V1.35.1 : carte graphique rendue après une perte — inscrit APRÈS le moteur, donc appelé après lui (98-rendu-vue)
  try{$('viewport').addEventListener('webglcontextrestored',()=>{try{vEnvCarteRendue();}catch(e){}});}catch(e){}
  try{
    const dpr=(typeof window!=='undefined'&&window.devicePixelRatio)||1;
    renderer.setPixelRatio(Math.min(2,Math.max(1.25,dpr))); // arêtes nettes sur écran HiDPI
  }catch(e){}
  // intensités ×π : unités physiques de three ≥ r155, même éclairage qu'en r147
  viewHemi=new THREE.HemisphereLight(0xffffff,0x444444,0.75*Math.PI); scene.add(viewHemi);
  viewKey=new THREE.DirectionalLight(0xffffff,Math.PI); viewKey.position.set(60,-40,120); scene.add(viewKey);
  try{if('environment' in scene)scene.environment=makeStudioEnv();}catch(e){} // reflets studio
  // 2026-10-16-017 : repère façon Fusion (point + 3 axes + 3 plans cliquables, taille constante à l'écran)
  axHelper=triadMake({name:'axHelper'}); scene.add(axHelper); scene.add(axHelper.userData.planeGroup); // plans = plans d'origine (œil de l'arbre) // X rouge → droite, Y vert → arrière, Z bleu → haut
  // Sol miroir (réflexion planaire temps réel, fondu radial). Z-up : cercle déjà horizontal.
  // 2026-10-15-003 : hors de la texture du reflet (bords d'écran, vue rapprochée), plus
  // d'échantillonnage étiré par le ClampToEdge (« fuyantes qui cherchent à sortir de la
  // zone 3D ») : pas de reflet hors [0,1], fondu doux sur les 3 % du bord.
  // 2026-10-15-004 : MÊMES RÉGLAGES que viewer_STEP (« le miroir fonctionne à
  // merveille, mets-moi les mêmes ») : reflet net ×0,62, cible 1024×1024, rendu
  // ×1,25 — et SEULS les solides se reflètent (arêtes, trièdre, plans d'origine,
  // trajectoires masqués pendant la passe reflet : c'étaient eux qui scintillaient).
  mirrorRT=new THREE.WebGLRenderTarget(1024,1024);
  mirrorCam=new THREE.PerspectiveCamera();
  mirrorTexMat=new THREE.Matrix4();
  mirrorU={color:{value:new THREE.Color(0x141519)},tDiffuse:{value:mirrorRT.texture},
    textureMatrix:{value:mirrorTexMat},uCenter:{value:new THREE.Vector3()},uRadius:{value:1},
    uDisk:{value:1},uRefl:{value:1},uFade:{value:0},uReflK:{value:0.62}, // floorSync : Sol, Miroir, bords fondus (ambiance de rendu)
    tSup:{value:null},uSup:{value:0},uSupT:{value:100},uSupK:{value:1},uSupB:{value:0}}; // support (sol texturé) : vEnvSupSync, 98-rendu-vue
  const fm=new THREE.ShaderMaterial({uniforms:mirrorU,
    vertexShader:'uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vWorld; varying vec3 vEx; varying vec3 vEy;\nvoid main(){ vec4 wp = modelMatrix * vec4(position, 1.0); vWorld = wp.xyz; vEx = modelMatrix[0].xyz; vEy = modelMatrix[1].xyz; vUv = textureMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader:'uniform vec3 color; uniform sampler2D tDiffuse; uniform vec3 uCenter; uniform float uRadius; uniform float uDisk; uniform float uRefl; uniform float uFade; uniform float uReflK; uniform sampler2D tSup; uniform float uSup; uniform float uSupT; uniform float uSupK; uniform float uSupB; varying vec4 vUv; varying vec3 vWorld; varying vec3 vEx; varying vec3 vEy;\nvoid main(){ float d = distance(vWorld, uCenter); float a = uDisk > 0.5 ? (uFade > 0.5 ? 1.0 - smoothstep(uRadius * 1.5, uRadius * 5.0, d) : 1.0) : 0.0; vec3 refl = vec3(0.0); float ra = 0.0; float f = 0.0; if(uRefl > 0.5 && vUv.w > 1e-4){ vec2 uv = vUv.xy / vUv.w; float eg = min(min(uv.x, 1.0 - uv.x), min(uv.y, 1.0 - uv.y)); if(eg > 0.0){ vec4 r4 = vec4(0.0); if(uSupB > 0.0){ for(int i = 0; i < 12; i++){ float q = float(i) + 0.5; float t = q * 2.39996; r4 += texture2D(tDiffuse, uv + vec2(cos(t), sin(t)) * sqrt(q / 12.0) * uSupB); } r4 /= 12.0; refl = r4.a > 1e-4 ? r4.rgb / r4.a : vec3(0.0); } else { r4 = texture2D(tDiffuse, uv); refl = r4.rgb; } ra = r4.a; f = exp(-pow(d / max(uRadius * 1.15, 1e-3), 2.0) * 2.0) * 0.85 * smoothstep(0.0, 0.03, eg); } } if(uDisk > 0.5){ vec3 base = color; float k = 1.0; if(uSup > 0.5){ base = texture2D(tSup, vec2(dot(vWorld, normalize(vEx)), dot(vWorld, normalize(vEy))) / uSupT).rgb; k = uSupK; } gl_FragColor = vec4(mix(base, refl * uReflK, clamp(f * k, 0.0, 0.85) * ra), a); return; } gl_FragColor = vec4(refl, ra * clamp(f, 0.0, 0.85) * 0.55); }'});
  floorMesh=new THREE.Mesh(new THREE.CircleGeometry(400,48),fm);
  floorMesh.name='floor';floorMesh.position.z=-0.5;scene.add(floorMesh);
  try{if(typeof mf3D==='function')mf3D(typeof mfThemeCur==='function'?mfThemeCur():(document.body.getAttribute('data-theme')||'nuit'));}catch(e){} // thème (V0.2.1)
  buildOriginPlanes();
  controls=new THREE.OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true; controls.dampingFactor=0.08;
  controls.zoomSpeed=zoomInv?-1:1;
  controls.enableZoom=false; // V0.11.27 : molette = zoom VERS LA SOURIS (orbitZoomWheel), plus vers la cible
  controls.enablePan=false;  // V1.0.8 : déplacement au clic droit = viewPanBy (le point saisi suit la souris)
  // Souris : rotation = clic GAUCHE enfoncé, roulette (molette) conservée = rotation aussi,
  // déplacement (pan) = clic DROIT enfoncé. Clic court sans glisser = sélection (gardien >6px).
  if(controls.mouseButtons&&THREE.MOUSE){controls.mouseButtons.LEFT=THREE.MOUSE.ROTATE;controls.mouseButtons.MIDDLE=THREE.MOUSE.ROTATE;controls.mouseButtons.RIGHT=THREE.MOUSE.PAN;}
  orbitApplyButtons();orbitWire(renderer.domElement); // rotation : pivot sur la pièce (orbitRotate)
  // Dès que l'utilisateur pilote réellement la caméra (glisser bouton enfoncé / roulette),
  // le re-cadrage automatique du démarrage (occtFinishBoot) ne doit plus lui voler sa vue.
  try{
    renderer.domElement.addEventListener('pointermove',e=>{if(e.buttons)viewUserMoved=true;},{passive:true});
    renderer.domElement.addEventListener('wheel',()=>{viewUserMoved=true;},{passive:true});
  }catch(e){}
  fit(); wirePick(); animate();
  window.addEventListener('resize',fit);
}
function fit(){
  const w=$('vpwrap'); const W=Math.max(320,w.clientWidth),H=Math.max(240,w.clientHeight);
  camera.aspect=W/H; camera.updateProjectionMatrix(); renderer.setSize(W,H);
  // La cible de reflet suit l'aspect du canvas (1024 de large max) : c'est la SEULE
  // combinaison cohérente avec la projection de la caméra miroir. Cible carrée + projection
  // carrée = les bords de l'écran sortent de la texture, et le ClampToEdge de three y étire
  // les pixels du bord en traits déformés.
  // 2026-10-15-004 : cible fixe 1024×1024 comme viewer_STEP (plus de résolution
  // verticale ; la garde [0,1] du shader règle les bords).
  if(mirrorRT)mirrorDirty=true;
  try{viewCenterShift();}catch(e){}
}
/* V0.99.34 (décision de Fred) : la pièce est centrée sur TOUTE la vue 3D, bandeaux ou pas.
 La règle V0.2.5 (projection décalée pour centrer la pièce entre l'arborescence et le panneau
 de droite, viewMidOffset) est supprimée : ouvrir ou replier un bandeau ne déplace plus la vue.
 viewCenterShift reste appelée aux mêmes endroits : elle retire seulement un ancien décalage.
 (L'esquisse pose son propre décalage plus bas, inchangé.) */
function viewCenterShift(){
  if(!camera)return;
  try{if(camera.view&&camera.view.enabled)camera.clearViewOffset();}catch(e){}
}
const _mn=new THREE.Vector3(0,0,1),_mrwp=new THREE.Vector3(),_mcwp=new THREE.Vector3(),_mview=new THREE.Vector3();
const _mrot=new THREE.Matrix4(),_mlook=new THREE.Vector3(),_mtgt=new THREE.Vector3(),_mcu=new THREE.Vector3();
function updateMirror(){
  // Caméra virtuelle symétrique sous le sol (plan z = floorMesh.z) + matrice de projection reflet.
  if(!mirrorOn||!floorMesh||!mirrorCam)return false;
  _mrwp.copy(floorMesh.position);
  _mcwp.setFromMatrixPosition(camera.matrixWorld);
  _mview.subVectors(_mrwp,_mcwp);
  if(_mview.dot(_mn)>0)return false; // caméra sous le sol : pas de reflet
  _mview.reflect(_mn).negate();
  _mview.add(_mrwp);
  _mrot.extractRotation(camera.matrixWorld);
  _mlook.set(0,0,-1).applyMatrix4(_mrot).add(_mcwp);
  _mtgt.subVectors(_mrwp,_mlook);
  _mtgt.reflect(_mn).negate();
  _mtgt.add(_mrwp);
  mirrorCam.position.copy(_mview);
  // Haut LOCAL de la caméra = (0,1,0) (comme viewer_STEP / Reflector de three). Avec
  // (0,0,1) — le Z-haut du MONDE pris pour un axe local — la caméra miroir partait en
  // roulis : son cadre ne couvrait plus l'écran, le reflet était coupé sur les côtés
  // (« le miroir se déglingue sous les panneaux ») ou étiré (« fuyantes », 003).
  mirrorCam.up.set(0,1,0).applyMatrix4(_mrot).reflect(_mn);
  mirrorCam.lookAt(_mtgt);
  // La cible de rendu a l'aspect du canvas (cf. fit()) : on recopie la projection de la
  // caméra, seule combinaison qui garde les UV dans [0,1] sur toute la surface visible.
  mirrorCam.near=camera.near;mirrorCam.far=camera.far;
  mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
  mirrorCam.updateMatrixWorld();
  floorMesh.updateMatrixWorld(); // le sol vient d'être déplacé : matrixWorld périmée d'une image
  mirrorTexMat.set(0.5,0,0,0.5, 0,0.5,0,0.5, 0,0,0.5,0.5, 0,0,0,1);
  mirrorTexMat.multiply(mirrorCam.projectionMatrix);
  mirrorTexMat.multiply(mirrorCam.matrixWorldInverse);
  mirrorTexMat.multiply(floorMesh.matrixWorld);
  return true;
}
function floorFaoHide(){ // V1.5.18 : sol (disque, plan d'ombre) caché dans l'atelier FAO ; le reflet reste (V1.5.19)
  try{return typeof viewFaoActive==='function'&&viewFaoActive();}catch(e){return false;}
}
function floorSync(){
  // V0.10.0 : deux cases — « Sol » : disque à la couleur du thème (ou de l'ambiance de rendu, 98-rendu-vue,
  // bords fondus dans le fond) ; « Miroir » : le reflet de la pièce, avec ou sans disque.
  if(!floorMesh||!mirrorU)return;
  const env=typeof vEnvActive==='function'&&vEnvActive();
  // bords toujours fondus dans le fond (le disque s'arrêtait net à 400 mm, visible en thème Clair)
  // V1.5.18 (Fred, 04/12) : en FAO, le sol (disque) est caché ; V1.5.19 : le reflet reste (« On peut garder l'effet miroir »).
  // Les cases (floorOn, mirrorOn) ne sont pas touchées : tout est recalculé ici à chaque passage, le sol revient en CAO s'il était allumé.
  const solVu=floorOn&&!floorFaoHide();
  mirrorU.uDisk.value=solVu?1:0;mirrorU.uRefl.value=mirrorOn?1:0;mirrorU.uFade.value=1;mirrorU.uReflK.value=env?0.8:0.62;
  const fm=floorMesh.material,tr=true;
  if(fm.transparent!==tr){fm.transparent=tr;fm.depthWrite=!tr;fm.needsUpdate=true;}
  floorMesh.renderOrder=tr?-3:0;
  floorMesh.visible=solVu||mirrorOn;
  mirrorDirty=true;
}
function floorMeshes(){
  // Corps sur lesquels le sol se pose (refreshMirror, floorFollowTick).
  // 2026-10-22 : en FAO, le BRUT affiché (posage sélectionné) compte aussi — le sol
  // passe sous lui, pas sous la pièce qu'il enveloppe.
  // V0.7.5 : seulement ce qui est réellement AFFICHÉ (objet et parents visibles) — un corps masqué
  // (case, simulation) ne retient plus le sol sous lui ; le sol passe sous la dernière pièce visible
  const ms=[],shown=o=>{for(let p=o;p;p=p.parent)if(p.visible===false)return false;return true;};
  // mode Assembler : la vue dessine asmScene (47) — le sol passe sous les composants placés (fantômes exclus)
  const asmG=(typeof asmMode!=='undefined'&&asmMode==='asm'&&typeof asmScene!=='undefined'&&asmScene)?asmScene.getObjectByName('asmOcc'):null;
  if(asmG)asmG.traverse(o=>{if(o.isMesh&&o.geometry&&!(o.userData.rd&&o.userData.rd.ghost)&&shown(o))ms.push(o);});
  else bodies.forEach(b=>{if(b.visible&&b.mesh&&shown(b.mesh))ms.push(b.mesh);});
  try{
    if(faoPoseGrp&&faoPoseGrp.parent&&faoPoseGrp.parent.visible!==false)
      faoPoseGrp.traverse(o=>{if(o.isMesh&&o.userData&&o.userData.faoStock&&shown(o))ms.push(o);});
  }catch(e){}
  // V0.7.5 : assemblage en mode Modéliser — les autres composants affichés autour de la pièce
  try{const g=scene.getObjectByName('asmCtx');if(g)g.traverse(o=>{if(o.isMesh&&shown(o))ms.push(o);});}catch(e){}
  // V0.7.5 : FAO en simulation — le brut et la matière usinée du simulateur (88-fao-70)
  try{if(typeof faoVw!=='undefined'&&faoVw)[faoVw.stock,faoVw.matter].forEach(g=>{if(g&&g.traverse)g.traverse(o=>{if(o.isMesh&&shown(o))ms.push(o);});});}catch(e){}
  return ms;
}
// V0.23.12 : le sol suit À CHAQUE IMAGE ce qui est affiché, comme le reflet — avant, il n'était
// recalé que sur certains événements (posage, simulation, cases) et restait en place quand le
// brut changeait autrement (matière simulée, brut corps modifié…) alors que son reflet suivait.
// Signature : nombre de corps + boîte englobante (boundingBox des géométries, sans parcours des
// sommets) + haut de la vue ; le recalage complet n'a lieu que si elle change.
let _floorSig='';
// V0.23.23 : plan du sol (centre des corps projeté, haut de la vue) — aussi lu par le plan
// d'ombre portée (vEnvTick, 98), qui restait sous la pièce et coupait le cube du brut.
let floorPlane=null;
function floorBoxSig(n,box){
  const r=v=>Math.round(v*1e3);
  return n+'|'+(box.isEmpty()?'':[box.min.x,box.min.y,box.min.z,box.max.x,box.max.y,box.max.z].map(r).join(','))+'|'+[_mn.x,_mn.y,_mn.z].map(v=>Math.round(v*1e6)).join(',');
}
function floorFollowTick(){
  const sh=typeof vEnvS!=='undefined'&&vEnvS&&vEnvS.floor; // ombre portée : suit le même plan
  if(!floorMesh||(!floorMesh.visible&&!sh))return;
  const ms=floorMeshes(),box=new THREE.Box3();
  ms.forEach(m=>{m.updateWorldMatrix(true,false);box.expandByObject(m);});
  if(floorBoxSig(ms.length,box)!==_floorSig)refreshMirror();
}
function refreshMirror(){
  // Sol sous les corps visibles + halo centré (comme le viewer).
  // 2026-10-21-005 : le sol est PERPENDICULAIRE au haut de la vue (_mn : Z monde, ou
  // Z du posage / de l'opération en FAO — viewUpSync) et posé sous le point le plus
  // bas des corps LE LONG de cet axe (sommets exacts : une boîte englobante penchée
  // laisserait un vide sous la pièce).
  if(!floorMesh)return;
  mirrorDirty=true; // la cible de reflet est à refaire (position du sol, halo, visibilité)
  floorSync();
  const sh=typeof vEnvS!=='undefined'&&vEnvS&&vEnvS.floor;
  if(!floorMesh.visible&&!sh)return;
  const ms=floorMeshes();
  const box=new THREE.Box3();let n=0;
  ms.forEach(m=>{m.updateWorldMatrix(true,false);box.expandByObject(m);n++;});
  _floorSig=floorBoxSig(n,box);
  if(!n||box.isEmpty()){floorPlane=null;return;}
  const U=_mn,sz=box.getSize(new THREE.Vector3()).length();
  let dmin=Infinity;
  const up=Math.abs(U.z-1)<1e-9;
  if(up)dmin=box.min.z;
  else ms.forEach(m=>{
    if(!m.geometry)return;
    const pos=m.geometry.attributes&&m.geometry.attributes.position;if(!pos)return;
    const M=m.matrixWorld.elements,a=pos.array,st=Math.max(1,Math.floor(pos.count/60000));
    for(let i=0;i<pos.count;i+=st){const x=a[i*3],y=a[i*3+1],z=a[i*3+2];
      const wx=M[0]*x+M[4]*y+M[8]*z+M[12],wy=M[1]*x+M[5]*y+M[9]*z+M[13],wz=M[2]*x+M[6]*y+M[10]*z+M[14];
      const d=wx*U.x+wy*U.y+wz*U.z;if(d<dmin)dmin=d;}
  });
  if(!isFinite(dmin))dmin=box.min.dot(U);
  // 2026-10-16-014 : sol COLLÉ à la pièce (était −0,5 mm) — le reflet de l'arête du bas tombait
  // 1 mm plus bas que le trait en filigrane vu à travers une pièce transparente.
  dmin-=Math.max(0.02,sz*1e-4);
  const c=box.getCenter(new THREE.Vector3());
  // centre du halo = centre des corps projeté sur le plan du sol
  _mcu.copy(c).addScaledVector(U,dmin-c.dot(U));
  floorPlane={c:_mcu.clone(),U:U.clone()};
  if(!floorMesh.visible)return;
  floorMesh.position.copy(_mcu);
  floorMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),U);
  floorMesh.updateMatrixWorld();
  mirrorU.uCenter.value.copy(_mcu);
  mirrorU.uRadius.value=Math.max(sz/2,1);
  const _fs=Math.max(1,sz*3/400);floorMesh.scale.set(_fs,_fs,1); // disque assez grand pour que son fondu reste dans le disque
}
/* 2026-10-21-005 : HAUT DE LA VUE en FAO — l'orbite (camera.up) et le sol miroir
   suivent le Z du posage, ou celui de l'opération sélectionnée quand elle a son
   propre repère (3+2). Hors FAO (CAO, PLAN) : Z monde. OrbitControls fige son axe
   d'orbite à la création : il est recréé (mêmes réglages, même cible) quand le haut
   change. Rien ne bouge pendant l'édition d'esquisse (caméra ortho dédiée). */
/* 2026-10-22 : la ROTATION ne passe plus par OrbitControls (qui ne garde que le pan au clic droit
   et le zoom) : elle tourne autour d'un PIVOT distinct de la cible — centre de la face
   sélectionnée, sinon centre des pièces visibles. Un pan ne déplace donc plus le centre de
   rotation (comme Fusion). Caméra ET cible tournent autour du pivot ; OrbitControls.update()
   ne fait ensuite que recopier la position et regarder la cible.
   Contrainte : azimut autour du Z de la vue, élévation bornée avant les pôles, Z en haut.
   Libre : rotation autour des axes ÉCRAN (haut et droite de la caméra), camera.up suit.
   Inertie : 20 % du reste par image (ORBIT_ROT_DAMP, V0.10.0 ; OrbitControls : 8 % pour le pan et le zoom) ;
   V1.0.9 : à 60 images/s, comptée en temps (ORBIT_ROT_TAU) — même arrêt rapide sur une pièce lourde.
   V1.0.8 : le zoom (orbitZoomWheel) et le déplacement (viewPanBy) ne passent plus par OrbitControls non plus ;
   il ne garde que la rotation autour de la cible de Ctrl / Maj + clic droit glissé. */
function orbitApplyButtons(){
  if(!controls||!controls.mouseButtons||!THREE.MOUSE)return;
  controls.mouseButtons.LEFT=-1;controls.mouseButtons.MIDDLE=-1;
}
// haut de l'écran = Z de la vue (monde, ou posage / opération en FAO) : vues normalisées, retour en contraint
function viewUpReset(){
  if(!camera||!controls)return;
  camera.up.copy(_mn);
  const off=camera.position.clone().sub(controls.target);
  if(off.lengthSq()>0&&Math.abs(off.clone().normalize().dot(_mn))>0.9999){
    const s=new THREE.Vector3(1,-1,0).normalize();if(Math.abs(s.dot(_mn))>0.9)s.set(0,1,0);
    camera.position.addScaledVector(s,off.length()*1e-3);
  }
}
function camSetFov(f,keep){
  // Change l'angle de champ ; keep : recule/avance la caméra pour que le plan de la cible garde
  // la même taille à l'écran (seule la convergence des fuyantes change, façon « travelling compensé »).
  f=Math.min(90,Math.max(5,+f||50));
  if(!camera||!camera.isPerspectiveCamera)return;
  _vwFlat=null; // réglage choisi : la vue « en face » sans perspective s'arrête
  camFovApply(f,keep);
  viewFov=f;
}
function camFovApply(f,keep){ // angle de champ posé sans changer le réglage (viewFov) — f peut descendre sous 5°
  const t0=Math.tan((camera.fov||50)*Math.PI/360),t1=Math.tan(f*Math.PI/360);
  if(keep&&controls){
    const off=camera.position.clone().sub(controls.target);
    camera.position.copy(controls.target).addScaledVector(off,t0/t1);
  }
  // petit angle = caméra lointaine : plans de coupe éloignés d'autant (précision de profondeur gardée)
  const k=Math.max(1,Math.tan(25*Math.PI/180)/t1);
  camera.fov=f;camera.near=0.1*k;camera.far=5000*k;camera.updateProjectionMatrix();
  if(keep){try{controls.update();}catch(e){}mirrorDirty=true;}
}
/* V1.5.15 — VUE EN FACE SANS PERSPECTIVE (Fred, 04/12 : « quand je me mets dans un plan, la
   perspective revienne à 0 et que dès que je tourne le modèle, il reprenne sa valeur », comme Fusion).
   Vue de dessus / face / droite, face du cube de vue, « Regarder » (clic droit sur une face) : l'angle
   de champ tombe à VW_FLAT_FOV, la caméra recule d'autant (le plan visé garde sa taille à l'écran) —
   à 0,3° les fuyantes ne se voient plus. Dès que la DIRECTION de vue change (rotation, d'où qu'elle
   vienne), la perspective réglée revient ; déplacer et zoomer la gardent. */
const VW_FLAT_FOV=0.3;
let _vwFlat=null; // {D : direction caméra→cible à la mise en face} ; null = perspective ordinaire
function viewFlatK(){ // rapport de recul de la vue sans perspective (1 hors de ce mode)
  if(!_vwFlat||!camera||!camera.isPerspectiveCamera)return 1;
  return Math.tan(viewFov*Math.PI/360)/Math.tan((camera.fov||viewFov)*Math.PI/360);
}
function viewFlatOn(){
  try{
    if(!camera||!camera.isPerspectiveCamera||!controls)return;
    if(typeof skEdit!=='undefined'&&skEdit)return; // l'esquisse a sa propre vue (orthographique)
    camFovApply(VW_FLAT_FOV,true);
    _vwFlat={D:camera.position.clone().sub(controls.target).normalize()};
  }catch(e){}
}
function viewFlatOff(){
  // perspective réglée remise, d'où qu'on parte : vue en face, ou glissade arrêtée en chemin (angle de
  // champ intermédiaire) — le plan visé garde sa taille à l'écran. Sans cela, un recadrage ou un
  // second choix de vue posait la caméra au recul ordinaire avec un angle de 0,3° : caméra dans la pièce.
  _camAnim=null;_vwFlat=null;
  try{if(camera&&camera.isPerspectiveCamera&&Math.abs((camera.fov||viewFov)-viewFov)>1e-9)camFovApply(viewFov,true);}catch(e){}
}
function viewFlatTick(){ // à chaque image : la vue a tourné → la perspective revient
  if(!_vwFlat||!camera||!controls)return;
  if(!camera.isPerspectiveCamera){_vwFlat=null;return;}
  const d=camera.position.clone().sub(controls.target);
  if(d.lengthSq()<1e-18)return;
  if(d.normalize().dot(_vwFlat.D)<1-1e-9)viewFlatOff(); // ~0,003° : toute rotation
}
/* V1.7.68 — PLAN PROCHE DE LA VUE À PLAT (Fred, MERLIN-43-000 : « dès que je me mets à plat dans un plan,
   voilà le rendu » — plaques rayées, pièces du dessous qui transparaissent). À 0,3° la caméra recule ~180 fois :
   avec le plan proche à 0,1 × 180 = 18 mm pour une pièce à 180 m, la profondeur ne distinguait plus que
   ~10 cm — deux faces à quelques centimètres se battaient pour le même pixel. Le plan proche est avancé
   jusque devant ce qui est affiché (boîte des objets de la scène, relevée de temps en temps), sans aller
   au-delà de ce que la vue ordinaire montrait devant le point visé : précision ramenée vers 0,01 mm. */
const _vnBox=new THREE.Box3(),_vnB=new THREE.Box3(),_vnV=new THREE.Vector3(),_vnDir=new THREE.Vector3();
let _vnT=0,_vnS=null;
function viewNearBox(RS){ // boîte de ce qui est affiché : corps, assemblage, esquisses — décor (sol, lumières) à part
  const now=performance.now();
  if(_vnS===RS&&now-_vnT<400)return _vnBox;
  _vnT=now;_vnS=RS;_vnBox.makeEmpty();
  const skip=new Set([floorMesh]);
  try{if(typeof vEnvS!=='undefined'&&vEnvS){skip.add(vEnvS.floor);skip.add(vEnvS.sun);}}catch(e){}
  (RS.children||[]).forEach(o=>{
    if(!o||!o.visible||skip.has(o)||o.isLight||o.isCamera)return;
    _vnB.makeEmpty();try{_vnB.expandByObject(o);}catch(e){return;}
    if(_vnB.isEmpty())return;
    const sz=_vnB.getSize(_vnV);
    if(!(Math.max(sz.x,sz.y,sz.z)<1e6))return; // grille, plans d'origine « infinis » : sans effet sur la profondeur
    _vnBox.union(_vnB);
  });
  return _vnBox;
}
function viewNearFit(RS){
  if(!camera||!camera.isPerspectiveCamera||!controls)return;
  const k=Math.max(1,Math.tan(25*Math.PI/180)/Math.tan((camera.fov||50)*Math.PI/360));
  const dist=camera.position.distanceTo(controls.target);
  if(k<1.5){ // perspective ordinaire : réglage de camFovApply ; V1.16.0 : vue de très loin (grand bâti, téléphone), la coupe à 5 m recule aussi
    const far=dist>1600?dist*3:0,fr=Math.max(5000*k,far),nr=0.1*k*fr/(5000*k);
    if(Math.abs(camera.far-fr)>1e-6*fr||Math.abs(camera.near-nr)>1e-6*nr){camera.near=nr;camera.far=fr;camera.updateProjectionMatrix();}
    return;
  }
  if(!(dist>0))return;
  const d0=dist*Math.tan((camera.fov||50)*Math.PI/360)/Math.tan(viewFov*Math.PI/360); // recul de la vue ordinaire
  let nr=dist-Math.max(d0,1),fr=5000*k;
  const B=viewNearBox(RS||scene);
  if(!B.isEmpty()){
    _vnDir.copy(controls.target).sub(camera.position).normalize();
    let mn=Infinity,mx=-Infinity;
    for(let i=0;i<8;i++){
      _vnV.set(i&1?B.max.x:B.min.x,i&2?B.max.y:B.min.y,i&4?B.max.z:B.min.z).sub(camera.position);
      const z=_vnV.dot(_vnDir);if(z<mn)mn=z;if(z>mx)mx=z;
    }
    const m=Math.max(1,(mx-mn)*0.05);
    nr=Math.min(nr,mn-m);fr=Math.max(fr,mx+m);
  }
  nr=Math.max(0.1*k,nr);
  if(Math.abs(camera.near-nr)>1e-6*nr||camera.far!==fr){camera.near=nr;camera.far=fr;camera.updateProjectionMatrix();}
}
function viewLookAt(P,N){
  // « Regarder » : la vue se met en face du plan de normale N (côté de la caméra), centrée sur P,
  // même recul, sans perspective.
  try{
    if(!camera||!controls||!P||!N)return;
    const S0=camSnap(); // V1.5.16 : départ de la glissade
    viewFlatOff();
    const n=N.clone().normalize(),off=camera.position.clone().sub(controls.target);
    if(off.dot(n)<-1e-6*off.length())n.negate(); // face vue par derrière : on se met de son côté visible (vue par la tranche : normale gardée)
    const d=off.length()||150;
    viewSaved=null;
    controls.target.copy(P);
    viewUpReset();
    camera.position.copy(P).addScaledVector(n,d);
    if(Math.abs(n.dot(_mn))>0.9999){ // plan horizontal : écart infime, comme la vue de dessus (lookAt défini, Y en haut)
      const B=viewBasis();camera.position.addScaledVector(new THREE.Vector3(B.Y[0],B.Y[1],B.Y[2]),-d*1e-4*Math.sign(n.dot(_mn)));
    }
    camera.lookAt(P);controls.update();viewUserMoved=true;
    camAnimStart(S0,true);
  }catch(e){}
}
/* V1.5.16 — TRANSITIONS DOUCES (Fred, 04/12 : « Est-ce que l'on peut avoir une transition douce entre
   la vue active et le passage à l'esquisse ou au plan regardé ? »). Le code d'une vue pose la pose
   FINALE comme avant ; camAnimStart la relève, remet la caméra au départ (S0, pris avant tout
   changement) et y glisse en CAM_ANIM_MS : orientation (quaternion), point visé, recul ; la
   perspective s'efface sur la fin quand la vue arrive en face d'un plan (flat), et revient au début
   si l'on partait d'une vue en face. Le moindre geste de l'utilisateur (rotation, zoom, déplacement)
   arrête la glissade là où elle est. */
const CAM_ANIM_MS=480;
function viewLookTarget(t){
  // V1.5.17 : « Regarder » un plan (Fred, 04/12) — plan d'origine {kind:'plane'}, élément de
  // construction {kind:'cg'} (plan, ou plan d'un repère), esquisse {kind:'sketch'} → {P, N} ou null.
  // P = point visé ramené sur le plan (le cadrage ne saute pas de côté).
  try{
    let o=null,n=null;
    if(t.kind==='plane'&&typeof PLANES!=='undefined'&&PLANES[t.id]){const B=planeBasis(t.id,null);o=new THREE.Vector3();n=B.n.clone();}
    else if(t.kind==='cg'&&typeof cgGet==='function'){
      const el=cgGet(t.id);if(!el||(el.kind!=='plane'&&el.kind!=='frame'))return null;
      let sub=el.kind==='frame'?(t.sub&&CG_O_PLANES[t.sub]?t.sub:'XY'):null;
      const P=cgSketchBase({plane:'CG',cg:sub?{id:t.id,sub}:{id:t.id}});if(!P)return null;
      o=new THREE.Vector3(P.o[0],P.o[1],P.o[2]);n=new THREE.Vector3(P.n[0],P.n[1],P.n[2]);
    }else if(t.kind==='sketch'){
      const sk=(doc.sketches||[]).find(s=>s.id===t.id);if(!sk)return null;
      const B=sketchBasis(sk);o=B.o.clone();n=B.n.clone();
    }
    if(!o||!n||!(n.lengthSq()>1e-12))return null;
    n.normalize();
    const T=controls.target.clone(),P=T.addScaledVector(n,-T.clone().sub(o).dot(n));
    return {P,N:n};
  }catch(e){return null;}
}
let _camAnim=null;
function camEase(t){return t<0.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;}
function camSnap(){return {P:camera.position.clone(),T:controls.target.clone(),U:camera.up.clone(),fov:camera.fov||viewFov};}
function camQuat(P,T,U){return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(P,T,U));}
function camTanH(f){return Math.tan(f*Math.PI/360);}
function camAnimStart(S0,flat){
  _camAnim=null;
  try{
    if(!camera||!camera.isPerspectiveCamera||!controls||!S0)return;
    const S1=camSnap(),q0=camQuat(S0.P,S0.T,S0.U),q1=camQuat(S1.P,S1.T,S1.U);
    // reculs ramenés à l'angle de champ réglé (une vue en face est reculée d'autant)
    const d0=S0.P.distanceTo(S0.T)*camTanH(S0.fov)/camTanH(viewFov),d1=S1.P.distanceTo(S1.T)||d0||150;
    const ang=2*Math.acos(Math.min(1,Math.abs(q0.dot(q1))));
    const same=ang<1e-4&&S0.T.distanceTo(S1.T)<1e-6*d1&&Math.abs(d0-d1)<1e-6*d1&&Math.abs(S0.fov-viewFov)<1e-9;
    if(same){if(flat)viewFlatOn();return;} // rien à faire glisser
    _camAnim={t0:performance.now(),q0,q1,T0:S0.T.clone(),T1:S1.T.clone(),d0:d0||d1,d1,P1:S1.P.clone(),U1:S1.U.clone(),f0:S0.fov,flat:!!flat,last:null};
    _fo=null;_fz=null; // inertie de l'orbite et du zoom : arrêtées
    camAnimTick(); // première image tout de suite : la caméra repart du point de départ
    viewWake();
  }catch(e){_camAnim=null;try{if(flat)viewFlatOn();}catch(_){}}
}
function camAnimTick(){
  const A=_camAnim;if(!A)return;
  try{
    if(A.last&&(camera.position.distanceTo(A.last.P)>1e-3*A.last.d||controls.target.distanceTo(A.last.T)>1e-3*A.last.d)){viewFlatOff();return;} // l'utilisateur a pris la main : glissade arrêtée, perspective réglée remise
    const t=Math.min(1,(performance.now()-A.t0)/CAM_ANIM_MS),e=camEase(t);
    // angle de champ : retour à la perspective réglée sur le premier tiers (départ en face),
    // effacement sur la fin (arrivée en face) — interpolé en tangente (fuyantes régulières)
    const lt=(a,b,g)=>Math.exp(Math.log(camTanH(a))*(1-g)+Math.log(camTanH(b))*g);
    let tf=camTanH(viewFov);
    if(Math.abs(A.f0-viewFov)>1e-9&&t<0.35)tf=lt(A.f0,viewFov,camEase(t/0.35));
    if(A.flat&&t>0.4)tf=lt(viewFov,VW_FLAT_FOV,camEase((t-0.4)/0.6));
    const f=Math.atan(tf)*360/Math.PI;
    if(Math.abs((camera.fov||0)-f)>1e-12)camFovApply(f,false);
    const kd=camTanH(viewFov)/tf;
    const q=t>=1?A.q1:A.q0.clone().slerp(A.q1,e);
    const T=t>=1?A.T1.clone():A.T0.clone().lerp(A.T1,e);
    const d=A.d0*Math.pow(A.d1/A.d0,e)*kd;
    if(t>=1){
      camera.up.copy(A.U1);
      camera.position.copy(T).addScaledVector(A.P1.clone().sub(A.T1).normalize(),d);
    }else{
      camera.up.set(0,1,0).applyQuaternion(q);
      camera.position.copy(T).addScaledVector(new THREE.Vector3(0,0,1).applyQuaternion(q),d);
    }
    controls.target.copy(T);camera.lookAt(T);
    mirrorDirty=true;viewWake();
    A.last={P:camera.position.clone(),T:T.clone(),d};
    if(t>=1){
      _camAnim=null;
      if(A.flat)_vwFlat={D:camera.position.clone().sub(controls.target).normalize()};
    }
  }catch(e){_camAnim=null;}
}
function orbitSetMode(free){
  orbitFree=!!free;
  try{localStorage.setItem('minifusion_orbit',orbitFree?'libre':'contrainte');}catch(e){}
  orbitApplyButtons();
  if(!orbitFree){viewUpReset();try{controls.update();}catch(e){}} // la pièce se redresse
  try{const o=document.getElementById('optOrbit');if(o)o.value=orbitFree?'libre':'contrainte';}catch(e){}
  try{if(typeof mfOrbitBtnSync==='function')mfOrbitBtnSync();}catch(e){}
}
/* V0.11.27 : POINT SOUS LA SOURIS — sert de pivot à la rotation et de centre au zoom.
   Plus on zoomait sur un détail, plus la rotation autour du centre des pièces le jetait hors
   de l'écran. Désormais on tourne autour du point de pièce cliqué, et la molette zoome vers
   le point visé (il reste sous le curseur). Rien sous la souris : null. */
function viewHitAt(cx,cy){
  if(!camera||!renderer)return null;
  const r=renderer.domElement.getBoundingClientRect();
  if(!r.width||!r.height)return null;
  const ndc=new THREE.Vector2(((cx-r.left)/r.width)*2-1,-((cy-r.top)/r.height)*2+1);
  rayc.setFromCamera(ndc,camera);
  // simulation FAO : la matière taillée REMPLACE la pièce, masquée ; son rendu ne se lance pas à la
  // manière d'un maillage (hauteurs relues : faoViewerMatterHit, src/88-fao-77). Sans elle, la rotation
  // retombait sur un centre fixe. Le brut du posage n'est pas visé : la matière creusée passe devant.
  // V0.69.2 : « mettre le point sur les faces du solide et pas du brut » (Fred) — les faces de la pièce,
  // masquées par la simulation, sont visées en premier, même sous la matière pas encore enlevée ;
  // hors de la pièce, la matière simulée, puis le centre du brut (orbitPivot).
  try{if(!(typeof asmMode!=='undefined'&&asmMode==='asm')&&typeof faoViewerMatterOn==='function'&&faoViewerMatterOn()){
    const H=[];((faoVw&&faoVw.hideBodies)||[]).forEach(b=>{const m=b&&b.mesh;if(m&&m.isMesh&&b.visible!==false&&!b.ghost){m.updateMatrixWorld();THREE.Mesh.prototype.raycast.call(m,rayc,H);}});
    if(H.length){H.sort((a,b)=>a.distance-b.distance);return H[0].point.clone();}
    return faoViewerMatterHit(rayc.ray);}}catch(e){}
  const objs=[],prev=[];
  try{
    if(typeof asmMode!=='undefined'&&asmMode==='asm'&&typeof asmSceneGet==='function'){
      const G=asmSceneGet().getObjectByName('asmOcc');
      if(G)G.traverse(m=>{if(m.isMesh&&m.visible!==false)objs.push(m);});
    }else bodies.forEach(b=>{
      if(!b.visible||!b.mesh||b.mesh.visible===false)return;
      // V0.21.5 : l'aperçu d'une fonction (congé, chanfrein, dépouille, coque) REMPLACE la pièce,
      // qui est masquée — sans lui, plus rien sous la souris : la rotation retombait sur le centre
      // des pièces. Son raycast reste coupé pour la sélection ; on le lance ici à la main.
      if(b.preview&&b.mesh.isMesh)prev.push(b.mesh);else if(!b.ghost)objs.push(b.mesh);
    });
  }catch(e){}
  try{
    if(typeof faoPoseGrp!=='undefined'&&faoPoseGrp&&faoPoseGrp.parent&&faoPoseGrp.parent.visible!==false)
      faoPoseGrp.traverse(o=>{if(o.isMesh&&o.visible&&o.userData&&o.userData.faoStock)objs.push(o);});
  }catch(e){}
  try{if(!(typeof asmMode!=='undefined'&&asmMode==='asm'))asmCtxSub(true).forEach(m=>prev.push(m));}catch(e){} // raycast coupé : lancé à la main
  if(!objs.length&&!prev.length)return null;
  let hits=[];try{hits=objs.length?rayc.intersectObjects(objs,false):[];}catch(e){}
  if(prev.length){
    try{prev.forEach(m=>{m.updateMatrixWorld();THREE.Mesh.prototype.raycast.call(m,rayc,hits);});}catch(e){}
    hits.sort((a,b)=>a.distance-b.distance);
  }
  const h=hits.find(x=>x.object&&(!x.object.material||x.object.material.opacity===undefined||x.object.material.opacity>0.05));
  return h?h.point.clone():null;
}
// point du plan de la cible (perpendiculaire à la vue) sous la souris : repli du zoom dans le vide
function viewTargetPlaneAt(cx,cy){
  const r=renderer.domElement.getBoundingClientRect();
  const ndc=new THREE.Vector2(((cx-r.left)/r.width)*2-1,-((cy-r.top)/r.height)*2+1);
  rayc.setFromCamera(ndc,camera);
  const d=camera.getWorldDirection(new THREE.Vector3());
  const pl=new THREE.Plane().setFromNormalAndCoplanarPoint(d,controls.target);
  return rayc.ray.intersectPlane(pl,new THREE.Vector3());
}
/* V1.0.8 — ZOOM ET DÉPLACEMENT QUI NE S'EMBALLENT PLUS (demande de Fred : « Des fois, le zoom part trop
   vite et le déplacement devient incontrôlable »). Causes mesurées sur Support Pédale :
   1. molette dans le VIDE : le zoom visait le plan de la CIBLE, souvent loin derrière la pièce — la
      pièce fonçait sur la caméra (16 → 0,7 mm en 8 crans), jusqu'à la traverser ;
   2. déplacement d'OrbitControls réglé sur la distance de la cible, pas sur la pièce sous la souris :
      après le cas 1, la pièce glissait 12 fois plus vite que la souris, et continuait après le lâcher ;
   3. amortis comptés en IMAGES (zoom : 30 % du reste par image ; déplacement : 8 %) : sur une pièce
      lourde, peu d'images par seconde, zoom et déplacement continuaient seuls plusieurs secondes après
      le geste ; on en rajoutait, puis tout partait d'un coup.
   Correctifs : point visé dans le vide à la profondeur de la pièce la plus proche du curseur
   (viewVoidPoint) ; déplacement « à la main », sans glissement (viewPanBy : le point saisi reste sous
   le curseur) ; amorti du zoom compté en millisecondes (VIEW_ZOOM_TAU) et zoom en attente plafonné. */
const VIEW_ZOOM_TAU=47;          // ms : 30 % du reste par image à 60 images/s (comme avant) ; fini aussitôt sur une pièce lourde
const VIEW_ZOOM_PEND_MAX=0.65;   // zoom en attente au plus (log du facteur) : ≈ 4 crans, ×1,9
const VIEW_VOID_RINGS=[0.04,0.12,0.3]; // couronnes de rayons autour du curseur (part de la hauteur de la vue)
function viewDampF(dt,tau){return dt>0?1-Math.exp(-dt/tau):0;} // part du reste à appliquer en dt ms
function viewDepthOf(P){ // profondeur de P le long de la vue (distance au plan de la caméra)
  const d=camera.getWorldDirection(new THREE.Vector3());
  return P.clone().sub(camera.position).dot(d);
}
function viewRayAtDepth(cx,cy,D){ // point du rayon de la souris à la profondeur D
  const r=renderer.domElement.getBoundingClientRect();
  if(!r.width||!r.height)return null;
  rayc.setFromCamera(new THREE.Vector2(((cx-r.left)/r.width)*2-1,-((cy-r.top)/r.height)*2+1),camera);
  const c=rayc.ray.direction.dot(camera.getWorldDirection(new THREE.Vector3()));
  if(camera.isOrthographicCamera||!(c>1e-6))return null;
  return rayc.ray.origin.clone().addScaledVector(rayc.ray.direction,D/c);
}
// rien sous la souris : point du rayon à la profondeur de la pièce la plus proche AUTOUR du curseur
// (couronnes de 8 rayons de plus en plus larges, dans la vue ; la première qui touche donne la plus
// petite profondeur), sinon du centre des pièces, sinon null (plan de la cible : viewAimAt)
function viewVoidPoint(cx,cy){
  if(!camera||!renderer||camera.isOrthographicCamera)return null;
  const r=renderer.domElement.getBoundingClientRect();
  if(!r.width||!r.height)return null;
  let D=Infinity;
  for(const k of VIEW_VOID_RINGS){
    const R=k*r.height;
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,x=cx+R*Math.cos(a),y=cy+R*Math.sin(a);
      if(x<r.left||x>r.right||y<r.top||y>r.bottom)continue;
      let h=null;try{h=viewHitAt(x,y);}catch(e){}
      if(h){const d=viewDepthOf(h);if(d>0&&d<D)D=d;}
    }
    if(D<Infinity)break;
  }
  if(D===Infinity){try{const c=orbitPivot(),d=c?viewDepthOf(c):0;if(d>0)D=d;}catch(e){}}
  return D<Infinity?viewRayAtDepth(cx,cy,D):null;
}
// point visé par la molette, le déplacement ou le pincement : la pièce sous la souris, sinon viewVoidPoint,
// sinon le plan de la cible, sinon la cible
function viewAimAt(cx,cy){
  let P=null;
  try{P=viewHitAt(cx,cy);}catch(e){}
  if(!P)try{P=viewVoidPoint(cx,cy);}catch(e){}
  if(!P)try{P=viewTargetPlaneAt(cx,cy);}catch(e){}
  return P||controls.target.clone();
}
// déplacement écran de (dx,dy) px : caméra ET cible glissent ensemble ; un point à la profondeur D
// suit exactement la souris (D absent : la cible, comme avant)
function viewPanBy(dx,dy,D){
  if(!camera||!controls||!renderer)return;
  const H=renderer.domElement.clientHeight||600;
  let s;
  if(camera.isOrthographicCamera)s=(camera.top-camera.bottom)/(camera.zoom||1)/H;
  else{
    if(!(D>1e-9))D=camera.position.distanceTo(controls.target);
    s=2*D*Math.tan((camera.fov||50)*Math.PI/360)/(camera.zoom||1)/H;
  }
  camera.updateMatrixWorld();
  const R=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0),U=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1);
  const d=R.multiplyScalar(-dx*s).add(U.multiplyScalar(dy*s));
  camera.position.add(d);controls.target.add(d);camera.updateMatrixWorld();
  viewUserMoved=true;
}
// V0.21.14 : mode Modéliser — sous-composants du composant actif dessinés autour de la pièce (asmCtx, 47) :
// ils servent au pivot de rotation comme les occurrences sélectionnables du mode Assembler
// V1.8.33 (Fred : « Mode Modéliser -> la rotation et le point ne sont pas comme dans les autres modes ») :
// all = tous les composants affichés autour de la pièce (frères, parents compris) — le point sous la souris
// sert de pivot et de centre du zoom comme en Assembler ; dans le vide, le centre reste la pièce éditée
// et ses sous-composants (asmCtxSub() sans argument)
function asmCtxSub(all){
  const out=[];if(typeof scene==='undefined'||!scene)return out;
  const G=scene.getObjectByName('asmCtx');if(!G||G.visible===false)return out;
  G.children.forEach(g=>{if(g.userData&&(all||g.userData.sub)&&g.visible!==false)g.traverse(m=>{if(m.isMesh&&m.geometry&&m.visible!==false)out.push(m);});});
  return out;
}
// pivot hors pièce : centre des pièces visibles (+ brut en FAO) ; mode Placer : repère / occurrence
function orbitPivot(){
  // mode Placer (V0.7.4) : repère choisi, occurrence sélectionnée ou centre des pièces placées
  try{if(typeof asmOrbitPivot==='function'){const p=asmOrbitPivot();if(p)return p;}}catch(e){}
  const box=new THREE.Box3();
  try{bodies.forEach(b=>{if(b.visible&&b.mesh&&b.mesh.visible!==false)box.expandByObject(b.mesh);});}catch(e){}
  try{asmCtxSub().forEach(m=>box.expandByObject(m));}catch(e){}
  try{const B=(typeof faoViewerMatterBox==='function')?faoViewerMatterBox():null;if(B)box.union(B);}catch(e){} // simulation : pièces masquées, le brut simulé les remplace
  try{
    if(typeof faoPoseGrp!=='undefined'&&faoPoseGrp&&faoPoseGrp.parent&&faoPoseGrp.parent.visible!==false)
      faoPoseGrp.traverse(o=>{if(o.isMesh&&o.visible&&o.userData&&o.userData.faoStock)box.expandByObject(o);});
  }catch(e){}
  return box.isEmpty()?controls.target.clone():box.getCenter(new THREE.Vector3());
}
// pivot d'un glisser qui commence en (cx,cy) : le point de la face sous la souris ; dans le vide,
// le centre du solide (V0.11.27 — la face sélectionnée n'est plus le pivot)
function orbitPivotAt(cx,cy){
  try{if(typeof asmMode!=='undefined'&&asmMode==='asm'&&typeof asmPivot!=='undefined'&&asmPivot){const p=asmOrbitPivot();if(p)return p;}}catch(e){} // repère choisi : prioritaire
  try{const h=viewHitAt(cx,cy);if(h)return h;}catch(e){}
  return orbitPivot();
}
// repère visuel du pivot pendant la rotation (point orange, taille écran fixe, toujours devant)
function orbitMarkShow(P){
  try{
    if(!_foMark){
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0],3));
      _foMark=new THREE.Points(g,new THREE.PointsMaterial({color:0xff8a00,size:9,sizeAttenuation:false,depthTest:false,transparent:true}));
      _foMark.renderOrder=999;_foMark.userData.noMirror=true;_foMark.name='orbitPivotMark';
    }
    if(P){
      _foMark.position.copy(P);_foMark.visible=true;
      const S=(typeof asmMode!=='undefined'&&asmMode==='asm'&&typeof asmSceneGet==='function')?asmSceneGet():scene;
      if(_foMark.parent!==S)S.add(_foMark);
    }else _foMark.visible=false;
  }catch(e){}
}
// molette : zoom VERS le point visé (homothétie centrée sur lui : il reste sous le curseur).
// Pièce sous la souris → son point ; sinon le plan de la cible. Amorti comme la rotation.
let _fzHit=null; // dernier point visé par la molette {x,y,t,P,cam}
function orbitCamKey(){
  const p=camera.position,q=camera.quaternion;
  return [p.x,p.y,p.z,q.x,q.y,q.z,q.w].map(v=>v.toFixed(5)).join(',');
}
function orbitZoomWheel(e){
  if(!controls||controls.enabled===false||!camera)return;
  try{if(typeof skEdit!=='undefined'&&skEdit)return;}catch(err){}
  e.preventDefault();
  let d=e.deltaY*(e.deltaMode===1?33:(e.deltaMode===2?400:1));
  if(!d)return;
  d=Math.max(-300,Math.min(300,d));
  if(zoomInv)d=-d;
  // V0.23.0 : le point visé est MÉMORISÉ pendant un geste — zoomer vers P le garde sous le
  // curseur, donc tant que la souris ne bouge pas (±3 px) et que la caméra n'a bougé que par
  // ce zoom, P est encore le bon point. Avant : un lancer de rayon par cran (Moule 73-40,
  // 2,1 M triangles : 55 ms chacun, des dizaines par geste sous Chrome = zoom saccadé).
  const now=performance.now(),H=_fzHit;
  let P=null;
  if(H&&Math.abs(e.clientX-H.x)<=3&&Math.abs(e.clientY-H.y)<=3&&now-H.t<1000&&H.cam===orbitCamKey())P=H.P;
  else{
    P=viewAimAt(e.clientX,e.clientY); // V1.0.8 : dans le vide, profondeur de la pièce voisine (viewVoidPoint)
    _fzHit={x:e.clientX,y:e.clientY,P,cam:orbitCamKey()};
  }
  _fzHit.t=now;
  // un cran (100) ≈ 15 % ; logarithme du facteur cumulé, écoulé par orbitTick
  const ln=d*0.0016;
  if(_fz&&_fz.ln*ln>0)_fz.ln+=ln;else _fz={ln};
  // V1.0.8 : jamais plus de ≈ 4 crans en attente — molette lancée ou images lentes : pas de bond
  _fz.ln=Math.max(-VIEW_ZOOM_PEND_MAX,Math.min(VIEW_ZOOM_PEND_MAX,_fz.ln));
  _fz.P=P;
  viewUserMoved=true;
}
function orbitZoomApply(ln,P){
  const dc=camera.position.distanceTo(P);
  // bornes : pas plus près que 0,5 mm du point visé, pas plus loin que 20 m
  let k=Math.exp(ln);
  const kf=viewFlatK(); // vue en face sans perspective : caméra reculée d'autant, bornes aussi
  if(dc*k<0.5*kf)k=0.5*kf/Math.max(dc,1e-9);
  if(dc*k>20000*kf)k=20000*kf/Math.max(dc,1e-9);
  if(Math.abs(k-1)<1e-9)return false;
  const t=controls.target;
  const oc=camera.position.clone().sub(P).multiplyScalar(k),ot=t.clone().sub(P).multiplyScalar(k);
  camera.position.copy(P).add(oc);t.copy(P).add(ot);
  return true;
}
function orbitRotate(dx,dy,P){
  if(!camera||!controls||!renderer)return;
  const k=2*Math.PI/(renderer.domElement.clientHeight||600)*(controls.rotateSpeed||1); // même vitesse qu'OrbitControls
  const t=controls.target;
  if(!P)P=t.clone();
  camera.updateMatrixWorld();
  const U=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,1).normalize();
  const R=new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld,0).normalize();
  let q;
  if(orbitFree){
    // glisser à droite : la pièce tourne vers la droite ; glisser vers le bas : on passe par-dessus
    q=new THREE.Quaternion().setFromAxisAngle(U,-dx*k).multiply(new THREE.Quaternion().setFromAxisAngle(R,-dy*k));
  }else{
    // élévation autour de la droite écran (horizontale : up = Z de la vue), bornée avant les pôles
    const d=camera.position.clone().sub(t).normalize();
    const phi=Math.acos(Math.max(-1,Math.min(1,d.dot(_mn))));
    const lim=1e-3,a=Math.max(lim,Math.min(Math.PI-lim,phi-dy*k))-phi;
    q=new THREE.Quaternion().setFromAxisAngle(_mn,-dx*k).multiply(new THREE.Quaternion().setFromAxisAngle(R,a));
  }
  const off=camera.position.clone().sub(P).applyQuaternion(q),toff=t.clone().sub(P).applyQuaternion(q);
  if(orbitFree)camera.up.copy(U.applyQuaternion(q));else camera.up.copy(_mn);
  camera.position.copy(P).add(off);t.copy(P).add(toff);camera.lookAt(t);
  viewUserMoved=true;
}
// inertie : le reste du glissement s'écoule à chaque image. V0.10.0 : 20 % par image (était 8 %,
// l'amortissement d'OrbitControls) — la pièce suit la souris de plus près, avec une inertie plus courte ;
// l'atelier RENDU, lui, suit la souris sans inertie. Le pan et le zoom gardent 8 %.
// V1.0.9 (Fred : « Oui, la rotation aussi ») : ces 20 % valent à 60 images/s ; la part est désormais
// comptée en TEMPS (ORBIT_ROT_TAU ≈ 75 ms), comme le zoom en V1.0.8. Sur une pièce lourde (5 images/s),
// la pièce s'arrête en 2 images au lieu de tourner seule 3 à 4 s après le lâcher.
const ORBIT_ROT_DAMP=0.2;
const ORBIT_ROT_TAU=-1000/60/Math.log(1-ORBIT_ROT_DAMP);
let _otT=0; // heure de l'image précédente (orbitTick)
function orbitTick(){
  const now=performance.now(),dt=_otT?Math.min(1000,Math.max(0,now-_otT)):1000/60;_otT=now;
  if(_fz){
    // V1.0.8 : part du zoom restant comptée en TEMPS : 30 % par image à 60 images/s comme avant,
    // presque tout d'un coup à 5 images/s (avant : 30 % par image, il traînait plusieurs secondes)
    const f=(controls&&controls.enableDamping)?viewDampF(dt,VIEW_ZOOM_TAU):1,a=_fz.ln*f;
    let moved=false;try{moved=orbitZoomApply(a,_fz.P);}catch(e){}
    if(_fzHit)_fzHit.cam=orbitCamKey(); // ce mouvement-là ne périme pas le point visé
    _fz.ln-=a;
    if(!moved||Math.abs(_fz.ln)<1e-4)_fz=null;
  }
  if(!_fo||(!_fo.vx&&!_fo.vy))return;
  try{if(typeof skEdit!=='undefined'&&skEdit){_fo.vx=_fo.vy=0;return;}}catch(e){}
  const f=(controls&&controls.enableDamping)?viewDampF(dt,ORBIT_ROT_TAU):1;
  orbitRotate(_fo.vx*f,_fo.vy*f,_fo.P);
  _fo.vx*=1-f;_fo.vy*=1-f;
  if(Math.abs(_fo.vx)<0.01&&Math.abs(_fo.vy)<0.01){_fo.vx=_fo.vy=0;if(!_fo.down){_fo=null;orbitMarkShow(null);}}
}
// V1.0.8 : DÉPLACEMENT « À LA MAIN » — clic droit glissé, ou Ctrl + molette enfoncée (2026-10-23).
// Le point saisi au clic (pièce sous la souris, sinon viewVoidPoint) reste sous le curseur pendant
// tout le geste ; rien ne glisse après le lâcher. Ctrl / Maj + clic droit : rotation d'OrbitControls.
let _fp=null; // déplacement en cours {id,mask,x,y,x0,y0,P}
function viewPanDown(e){
  const droit=e.button===2&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey,milieu=e.button===1&&(e.ctrlKey||e.metaKey);
  if(!droit&&!milieu)return;
  if(!controls||controls.enabled===false||!camera)return;
  try{if(typeof skEdit!=='undefined'&&skEdit)return;}catch(err){}
  _fp={id:e.pointerId,mask:droit?2:4,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,P:null};
}
function viewPanMove(e){
  if(!_fp||e.pointerId!==_fp.id)return;
  if(e.buttons!==undefined&&!(e.buttons&_fp.mask)){_fp=null;return;} // bouton lâché hors de la fenêtre
  if(!controls||controls.enabled===false){_fp=null;return;}
  const dx=e.clientX-_fp.x,dy=e.clientY-_fp.y;
  if(!dx&&!dy)return;
  _fp.x=e.clientX;_fp.y=e.clientY;
  if(!_fp.P)_fp.P=viewAimAt(_fp.x0,_fp.y0); // point saisi : cherché au premier mouvement (clic court = menu, sans calcul)
  viewPanBy(dx,dy,viewDepthOf(_fp.P));
}
function viewPanUp(e){if(_fp&&e.pointerId===_fp.id)_fp=null;}
function orbitWire(el){
  el.addEventListener('pointerdown',viewPanDown);
  window.addEventListener('pointermove',viewPanMove);
  window.addEventListener('pointerup',viewPanUp);window.addEventListener('pointercancel',viewPanUp);
  el.addEventListener('pointerdown',e=>{
    if(e.button!==0&&e.button!==1)return;
    if(e.button===1&&(e.ctrlKey||e.metaKey))return; // Ctrl + molette : déplacement (OrbitControls)
    if(!controls||controls.enabled===false||!controls.enableRotate)return; // esquisse : caméra figée
    try{if(typeof skEdit!=='undefined'&&skEdit)return;}catch(err){}
    try{if(e.button===0&&e3DragArm(e))return;}catch(err){} // esquisse 3D : point glissé (55)
    try{if(e.button===0&&asmGrabArm(e))return;}catch(err){} // mode Assembler : le clic gauche attrape les pièces (48-assemblage-attraper)
    _fo={id:e.pointerId,x:e.clientX,y:e.clientY,P:orbitPivotAt(e.clientX,e.clientY),x0:e.clientX,y0:e.clientY,vx:0,vy:0,down:true,moved:false};
  });
  el.addEventListener('wheel',orbitZoomWheel,{passive:false});
  window.addEventListener('pointermove',e=>{
    if(!_fo||!_fo.down||e.pointerId!==_fo.id)return;
    const dx=e.clientX-_fo.x,dy=e.clientY-_fo.y;_fo.x=e.clientX;_fo.y=e.clientY;
    _fo.vx+=dx;_fo.vy+=dy;
    if(!_fo.moved&&Math.hypot(e.clientX-_fo.x0,e.clientY-_fo.y0)>3){_fo.moved=true;orbitMarkShow(_fo.P);}
  });
  const fin=e=>{if(_fo&&e.pointerId===_fo.id){_fo.down=false;if(!_fo.vx&&!_fo.vy){_fo=null;orbitMarkShow(null);}}};
  window.addEventListener('pointerup',fin);window.addEventListener('pointercancel',fin);
}
function viewFaoActive(){
  try{
    const mod=!!(document.body&&document.body.classList&&document.body.classList.contains('ui-modern'));
    if(mod)return document.body.getAttribute('data-ws')==='fao';
    return typeof sel!=='undefined'&&!!sel&&(sel.kind==='faoSetup'||sel.kind==='faoOp');
  }catch(e){return false;}
}
// repère de la vue {X,Y,Z} (directions monde) : posage / opération en FAO, monde sinon
function viewBasis(){
  const W={X:[1,0,0],Y:[0,1,0],Z:[0,0,1]};
  try{
    if(!viewFaoActive()||typeof faoFrame!=='function'||typeof faoRoot!=='function')return W;
    const r=faoRoot();
    let sid=r&&r.activeSetupId,opId=null;
    if(typeof sel!=='undefined'&&sel){
      if(sel.kind==='faoSetup')sid=sel.id;
      else if(sel.kind==='faoOp'){sid=sel.setup||sid;opId=sel.id;}
    }
    const st=(r.setups||[]).filter(s=>s.id===sid)[0]||(r.setups||[])[0];
    if(!st)return W;
    const op=opId?(st.ops||[]).filter(o=>o.id===opId)[0]:null;
    const of=(op&&typeof faoOpFrame==='function')?faoOpFrame(st,op):null;
    const F=of||faoFrame(st);
    if(!F||!F.Z||!F.X||!F.Y)return W;
    return {X:F.X,Y:F.Y,Z:F.Z};
  }catch(e){return W;}
}
let _viewUpSig='0,0,1';
/* V0.99.6 : L'ÉCLAIRAGE SUIT LE HAUT DE LA VUE (Z du posage / de l'opération en FAO), comme le sol
   miroir : lampe principale, lumière d'ambiance, reflets studio, ambiance de rendu et lampe d'ombre
   tournent de la rotation qui amène le Z monde sur ce haut (viewLightQ, identité hors FAO). */
let viewHemi=null,viewKey=null;
const viewLightQ=new THREE.Quaternion();
function viewLightSync(U){
  viewLightQ.setFromUnitVectors(new THREE.Vector3(0,0,1),U);
  if(viewKey)viewKey.position.set(60,-40,120).applyQuaternion(viewLightQ);
  if(viewHemi)viewHemi.position.set(0,1,0).applyQuaternion(viewLightQ); // position d'origine de three (DEFAULT_UP)
  try{if(scene.environmentRotation)scene.environmentRotation.setFromQuaternion(viewLightQ);}catch(e){}
  try{if(typeof vEnvS!=='undefined'&&vEnvS&&vEnvS.mats)vEnvS.mats.forEach(m=>{if(m.envMapRotation)m.envMapRotation.setFromQuaternion(viewLightQ);});}catch(e){}
  try{if(typeof vEnvS!=='undefined'&&vEnvS)vEnvS.shSig=null;}catch(e){} // carte d'ombre à refaire
}
function viewControlsRebuild(){
  const t=controls.target.clone(),o={rot:controls.enableRotate,damp:controls.enableDamping,df:controls.dampingFactor,
    zs:controls.zoomSpeed,mb:controls.mouseButtons?Object.assign({},controls.mouseButtons):null,obj:controls.object};
  try{controls.dispose();}catch(e){}
  controls=new THREE.OrbitControls(o.obj||camera,renderer.domElement);
  controls.enableDamping=o.damp;controls.dampingFactor=o.df;controls.zoomSpeed=o.zs;controls.enableRotate=o.rot;
  controls.enableZoom=false; // zoom vers la souris : orbitZoomWheel
  controls.enablePan=false;  // déplacement : viewPanBy (V1.0.8)
  if(o.mb&&controls.mouseButtons)Object.assign(controls.mouseButtons,o.mb);
  controls.target.copy(t);controls.update();
}
function viewUpSync(){
  if(!camera||!controls||!renderer)return;
  try{if(typeof skEdit!=='undefined'&&skEdit)return;}catch(e){}
  const Z=viewBasis().Z;
  const l=Math.hypot(Z[0],Z[1],Z[2])||1;
  const sig=[Z[0]/l,Z[1]/l,Z[2]/l].map(v=>(Math.abs(v)<1e-9?0:Math.round(v*1e6)/1e6)).join(',');
  if(sig===_viewUpSig)return;
  _viewUpSig=sig;
  const U=new THREE.Vector3(Z[0]/l,Z[1]/l,Z[2]/l);
  camera.up.copy(U);
  _mn.copy(U);
  // caméra pile sur l'axe : léger écart, sinon lookAt est indéterminé
  const off=camera.position.clone().sub(controls.target);
  if(off.lengthSq()>0&&Math.abs(off.clone().normalize().dot(U))>0.9999)camera.position.addScaledVector(new THREE.Vector3(1,-1,0).normalize(),off.length()*1e-3);
  viewControlsRebuild();
  try{viewLightSync(U);}catch(e){}
  try{refreshMirror();}catch(e){}
}
const _msig={x:NaN,y:NaN,z:NaN,qx:NaN,qy:NaN,qz:NaN,qw:NaN,fov:NaN,aspect:NaN,zoom:NaN};
function mirrorViewMoved(){
  // La vue a-t-elle bougé (orbite, zoom, recadrage, resize) ? Le reflet n'est recalculé que
  // dans ce cas — avant, la scène entière était re-rendue dans la cible À CHAQUE image
  // (double coût GPU en continu, même à l'arrêt). NaN au premier appel → un rendu est forcé.
  // (Un rendu PRINCIPAL « à la demande » a été essayé puis écarté : le survol des faces, la
  // sélection et le glissement des points de contrôle changent l'image sans toucher à la
  // caméra — il aurait fallu invalider partout, donc risqué de figer l'affichage.)
  const q=camera.quaternion;
  const moved=_msig.x!==camera.position.x||_msig.y!==camera.position.y||_msig.z!==camera.position.z
    ||_msig.qx!==q.x||_msig.qy!==q.y||_msig.qz!==q.z||_msig.qw!==q.w
    ||_msig.fov!==camera.fov||_msig.aspect!==camera.aspect||_msig.zoom!==camera.zoom;
  _msig.x=camera.position.x;_msig.y=camera.position.y;_msig.z=camera.position.z;
  _msig.qx=q.x;_msig.qy=q.y;_msig.qz=q.z;_msig.qw=q.w;
  _msig.fov=camera.fov;_msig.aspect=camera.aspect;_msig.zoom=camera.zoom;
  if(moved){mirrorDirty=true;} // la vue a changé : le reflet devient obsolète
  return moved;
}

/* V0.95.9 — VEILLE DU DESSIN : à l'arrêt, la vue 3D n'est plus redessinée 60 (ou 144) fois par
   seconde. Pleine cadence dès qu'il se passe quelque chose (souris, molette, clavier, caméra qui
   bouge encore, n'importe quelle animation : tout appel à requestAnimationFrame hors de cette
   boucle réveille), puis après VW_IDLE_MS sans rien, une image tous les VW_IDLE_PERIOD seulement
   (filet : ce qui change l'image sans geste — fin de régénération, calcul en tâche de fond —
   apparaît au plus tard ainsi). ?sansveille dans l'adresse : ancienne cadence continue. */
const VW_IDLE_MS=1500,VW_IDLE_PERIOD=400;
let _vwWake=0,_vwLast=0;
const viewVeilleOff=(()=>{try{return /[?&]sansveille\b/.test(location.search);}catch(e){return false;}})();
function viewWake(){try{_vwWake=performance.now();}catch(e){}}
const viewRaf=(()=>{
  if(typeof window==='undefined'||typeof window.requestAnimationFrame!=='function')return f=>setTimeout(f,16);
  const nat=window.requestAnimationFrame.bind(window);
  try{window.requestAnimationFrame=function(cb){viewWake();return nat(cb);};}catch(e){}
  try{['pointermove','pointerdown','pointerup','wheel','keydown','keyup','touchmove','resize','focus'].forEach(t=>window.addEventListener(t,viewWake,{capture:true,passive:true}));
    document.addEventListener('visibilitychange',viewWake);}catch(e){}
  return nat;
})();
const _vwSig=[];
function viewCamMoved(){
  const q=camera.quaternion,p=camera.position,s=[p.x,p.y,p.z,q.x,q.y,q.z,q.w,camera.fov,camera.aspect,camera.zoom];
  // tolérance : controls.update() fait trembler la caméra d'un bruit d'arrondi (1e-12) à chaque image
  let m=s.length!==_vwSig.length;for(let i=0;!m&&i<s.length;i++)m=Math.abs(s[i]-_vwSig[i])>1e-7*(1+Math.abs(s[i]));
  if(m){_vwSig.length=0;_vwSig.push(...s);}
  return m;
}
function animate(){
  viewRaf(animate);
  try{viewUpSync();}catch(e){} // 2026-10-21-005 : haut de vue = Z du posage / de l'opération en FAO
  orbitTick();
  try{camAnimTick();}catch(e){} // V1.5.16 : glissade vers la vue choisie
  controls.update();
  try{viewFlatTick();}catch(e){} // V1.5.15 : vue en face sans perspective, rotation → perspective revenue
  if(viewCamMoved())viewWake();
  try{xLitTick();}catch(e){} // V1.8.1 : congé de la ligne survolée / choisie, en rouge (80-64)
  try{if(typeof filModeX!=='undefined'&&filModeX)xRubansSuivre();}catch(e){} // V1.4.1 : arêtes d'un congé en édition à la bonne largeur
  if(!viewVeilleOff){
    const now=performance.now();
    if(now-_vwWake>VW_IDLE_MS&&now-_vwLast<VW_IDLE_PERIOD)return; // en veille : image sautée
    _vwLast=now;
  }
  updateLabels();
  try{if(e3Mode)e3DimsTick();}catch(e){} // valeurs des cotes d'une esquisse 3D (55)
  const RS=asmRenderScene(); // vue d'assemblage : sa propre scène (47)
  viewDecorTo(RS);
  try{viewNearFit(RS);}catch(e){} // V1.7.68 : vue à plat, plan proche avancé (profondeur précise)
  try{if(typeof vEnvTick==='function')vEnvTick();}catch(e){} // V0.10.0 : environnement de rendu (98-rendu-vue)
  if(mirrorOn&&floorMesh&&floorMesh.visible&&mirrorCam){ // aussi sous une ambiance de rendu : sinon le sol montrait le dernier reflet calculé, figé
    const vu=updateMirror();mirrorU.uRefl.value=vu?1:0; // caméra sous le sol : pas de reflet (il resterait figé)
    mirrorViewMoved();
    if(vu){const _fv=floorMesh.visible; // V0.10.0 : à CHAQUE image — un reflet recalculé au seul mouvement de caméra restait figé (survol, sélection, couleur, pièce modifiée)
      floorMesh.visible=false;
      // Seuls les SOLIDES se reflètent (comme viewer_STEP) : traits, aides et plans masqués.
      const _mh=[];
      RS.traverse(o=>{
        if(!o.visible||o===RS)return;
        if(o.isLine||o.isLineSegments||o.isPoints||o.isSprite||o===axHelper||(o.userData&&(o.userData.triad||o.userData.noMirror))||(o.material&&(o.material.isShaderMaterial||o.material.depthTest===false))||(o.material&&o.material.transparent&&o.material.opacity<0.6)){o.visible=false;_mh.push(o);} // depthTest false : manipulateur d'assemblage (48)
      });
      const _bg=RS.background,_ca=renderer.getClearAlpha();
      RS.background=null;renderer.setClearAlpha(0); // alpha 0 hors de la pièce : seul le reflet de la pièce se pose sur le sol (plus de tache du fond)
      renderer.setRenderTarget(mirrorRT);renderer.clear();renderer.render(RS,mirrorCam);
      RS.background=_bg;renderer.setClearAlpha(_ca);
      for(const o of _mh)o.visible=true;
      renderer.setRenderTarget(null);
      floorMesh.visible=_fv;
      mirrorDirty=false;
    }
  }
  try{sketchCamTick();}catch(e){}
  try{triadUpdateAll();}catch(e){}
  try{cgPaintIfNeeded();}catch(e){} // construction : la surbrillance suit la sélection
  try{if(typeof extDynTick==='function')extDynTick();}catch(e){} // extrusion dynamique : flèche et cote (70)
  try{if(typeof hn3Tick==='function')hn3Tick();}catch(e){} // cases sous chaque trou d'un perçage normal (76-percage-normal)
  try{if(typeof rs3Tick==='function')rs3Tick();}catch(e){} // ✂ cases « enlever » sous chaque copie d'une répétition (40-45)
  try{if(typeof faoPoseSync==='function')faoPoseSync();}catch(e){}
  try{if(typeof faoDepSync==='function')faoDepSync();}catch(e){} // V1.3.35 : la fraise au départ de l'opération sélectionnée (89-fao-depart)
  try{floorFollowTick();}catch(e){} // le sol suit le brut / les corps affichés (V0.23.12)
  try{if(typeof faoFaceHlSync==='function')faoFaceHlSync();}catch(e){} // faces bleues / rouges de l'op sélectionnée
  try{if(typeof holeThreadVisSync==='function')holeThreadVisSync();}catch(e){} // filets taraudés : cachés avec leur corps (76)
  try{if(typeof clipTick==='function')clipTick();}catch(e){} // coupe : remplissage des faces coupées (91)
  try{if(typeof toonTick==='function')toonTick(RS);}catch(e){} // V1.35 : vue « cartoon », peinture en aplats (98-rendu-vue3-cartoon)
  renderer.render(RS,camera);
  try{if(typeof toonRender==='function')toonRender(RS);}catch(e){} // trait de feutre
  try{if(typeof ppRender==='function')ppRender(RS);}catch(e){} // la pièce qui propose : la suite probable en fantôme (93-piece-propose)
  try{if(typeof lensRender==='function')lensRender(RS);}catch(e){} // lentilles : loupes posées sur la vue (91-lentilles)
  try{if(typeof c3Render==='function')c3Render(RS);}catch(e){} // cotes 3D posées sur la vue (92-cotes-3d)
  try{if(film&&film.rec)filmFrame();}catch(e){} // film de construction enregistré : image recopiée tant que le tampon est lisible (98-film)
}
// Sol miroir, lampe et plan d'ombre (98-rendu-vue) suivent la scène dessinée : celle de la pièce,
// ou asmScene en mode Assembler (sinon ni reflet ni ombre sous les composants placés)
function viewDecorTo(S){
  const mv=o=>{if(o&&o.parent!==S)S.add(o);};
  mv(floorMesh);
  try{if(typeof vEnvS!=='undefined'&&vEnvS){if(vEnvS.sun){mv(vEnvS.sun);mv(vEnvS.sun.target);}mv(vEnvS.floor);}}catch(e){}
}
/* V1.0.7 : VUE 3D ENREGISTRÉE dans le fichier (« Quand je sauvegarde le modèle, j'aimerais qu'à la
   prochaine ouverture, le modèle retrouve sa position sauvegardée ») — position de la caméra, point
   visé et verticale, avec le composant affiché et le mode (Modéliser / Assembler) à l'enregistrement.
   À l'ouverture, viewSaved attend : les recadrages automatiques (showAll, asmFit : chargement, image
   de la pièce, rejeu exact, imports rejoués) remettent cette vue au lieu de recadrer, tant que la vue
   n'a pas été bougée (souris, molette, cube de vue, esquisse : caméra changée depuis la dernière
   remise) et que le même composant est affiché (pendant l'ouverture, elle attend que le composant
   et le mode enregistrés soient revenus). « Recadrer » / « Tout afficher » (viewFitAll),
   Nouveau, un import et un autre composant l'oublient. La vue ne compte pas comme une modification
   (pas de ●). */
let viewSaved=null;
function viewCtxKey(){
  try{return (typeof asm!=='undefined'&&asm)?[asm.active||'',(asm.path||[]).join('/'),typeof asmMode!=='undefined'?asmMode:''].join('|'):'';}
  catch(e){return '';}
}
function viewCamGet(){
  // vue à enregistrer ; esquisse ouverte : la vue 3D d'avant l'esquisse (celle qui reviendra)
  try{
    let p=camera.position,t=controls.target,u=camera.up;
    if(typeof skEdit!=='undefined'&&skEdit&&_skPrevCam){p=_skPrevCam.pos;t=_skPrevCam.target;u=_skPrevCam.up;}
    else if(_vwFlat){const kf=viewFlatK();p=t.clone().addScaledVector(p.clone().sub(t),1/kf);} // vue sans perspective : recul ordinaire enregistré
    const a=v=>[v.x,v.y,v.z].map(x=>+(+x).toFixed(4));
    const o={p:a(p),t:a(t),up:a(u),ctx:viewCtxKey()};
    return viewCamRead(o)?o:null;
  }catch(e){return null;}
}
function viewCamRead(c){
  // vue lue dans un fichier : contrôlée (trois nombres finis, caméra distincte du point visé)
  const ok=v=>Array.isArray(v)&&v.length===3&&v.every(x=>x!==null&&x!==''&&Number.isFinite(+x));
  if(!c||typeof c!=='object'||!ok(c.p)||!ok(c.t))return null;
  const p=c.p.map(Number),t=c.t.map(Number);
  if(!(Math.hypot(p[0]-t[0],p[1]-t[1],p[2]-t[2])>1e-6))return null;
  const up=ok(c.up)&&Math.hypot(+c.up[0],+c.up[1],+c.up[2])>1e-6?c.up.map(Number):null;
  return {p,t,up,ctx:String(c.ctx==null?'':c.ctx)};
}
function viewCamLoin(V){
  // caméra changée depuis la dernière remise de la vue enregistrée (cube de vue, esquisse…) : 2 % du recul
  const d=Math.hypot(V.p[0]-V.t[0],V.p[1]-V.t[1],V.p[2]-V.t[2])||1;
  const e=(v,a)=>Math.hypot(v.x-a[0],v.y-a[1],v.z-a[2]);
  return !(e(camera.position,V.p)<=0.02*d&&e(controls.target,V.t)<=0.02*d);
}
function viewSavedTake(){
  // recadrage automatique de l'ouverture : la vue enregistrée si elle vaut encore (sinon oubliée)
  const V=viewSaved;if(!V)return false;
  try{
    if(viewUserMoved||(V.mis&&(V.ctx!==viewCtxKey()||viewCamLoin(V)))){viewSaved=null;return false;}
    // pas encore remise : l'ouverture passe par d'autres états (mode Modéliser avant Assembler,
    // composant pas encore activé) → recadrage ordinaire, la vue attend son composant
    if(V.ctx!==viewCtxKey())return false;
  }catch(e){viewSaved=null;return false;}
  try{
    camera.position.set(V.p[0],V.p[1],V.p[2]);controls.target.set(V.t[0],V.t[1],V.t[2]);
    if(V.up)camera.up.set(V.up[0],V.up[1],V.up[2]).normalize();else viewUpReset();
    camera.lookAt(controls.target);controls.update();
    V.mis=true;return true;
  }catch(e){viewSaved=null;return false;}
}
function viewFitAll(){viewSaved=null;showAll();} // « Recadrer », « Tout afficher » : toute la pièce, vue enregistrée oubliée
function showAll(){
  viewFlatOff(); // recadrage = recul ordinaire : la vue en face sans perspective s'arrête d'abord
  if(viewSavedTake())return; // V1.0.7 : vue enregistrée dans le fichier ouvert
  const box=new THREE.Box3();
  bodies.forEach(b=>{if(b.visible)box.expandByObject(b.mesh);});
  doc.sketches.concat(e3List()).forEach(s=>{const m=scene.getObjectByName('sk_'+s.id);if(m&&s.visible!==false)box.expandByObject(m);});
  try{if(typeof c3FitBox==='function')c3FitBox(box);}catch(e){} // cotes 3D visibles comprises (92)
  viewUpReset();
  if(box.isEmpty()){camera.position.set(90,-90,90);controls.target.set(0,0,0);}
  else{const c=box.getCenter(new THREE.Vector3()),r=box.getSize(new THREE.Vector3()).length()||50;
    controls.target.copy(c);camera.position.copy(c).add(new THREE.Vector3(r*.7,-r*.6,r*.7));}
  controls.update();
}
function viewFit(o){
  // Recadrage « vue complète » : cadre ISO/l'ensemble visible (pièce + esquisses) et règle la
  // distance caméra pour que la pièce soit ENTIÈREMENT dans le champ (le plus contraignant des
  // deux angles FOV vertical / horizontal, marge 25%).
  const box=new THREE.Box3();
  bodies.forEach(b=>{if(b.visible)box.expandByObject(b.mesh);});
  doc.sketches.concat(e3List()).forEach(s=>{const m=scene.getObjectByName('sk_'+s.id);if(m&&s.visible!==false)box.expandByObject(m);});
  try{if(typeof c3FitBox==='function')c3FitBox(box);}catch(e){} // cotes 3D visibles comprises (92)
  if(box.isEmpty())return;
  viewFlatOff(); // le recul se calcule avec l'angle de champ réglé
  const c=box.getCenter(new THREE.Vector3()),sz=box.getSize(new THREE.Vector3());
  const r=(sz.length()*0.5)||50;
  const aspect=camera.aspect||1;
  const fv=((camera.fov||45)*Math.PI/180);
  const s=Math.max(Math.sin(fv*0.5),Math.sin(Math.atan(Math.tan(fv*0.5)*aspect)));
  const d=(r/Math.max(s,0.05))*1.25;
  controls.target.copy(c);viewUpReset();
  // 2026-10-21-005 : direction exprimée dans le repère de la vue (posage en FAO)
  const B=viewBasis(),w=[0,1,2].map(k=>B.X[k]*o[0]+B.Y[k]*o[1]+B.Z[k]*o[2]);
  camera.position.set(c.x+w[0]*d,c.y+w[1]*d,c.z+w[2]*d);
  controls.update();
}
function setView(v){
  viewSaved=null; // V1.0.7 : vue choisie → la vue enregistrée du fichier ne revient plus
  // esquisse ouverte : la vue d'esquisse s'oriente (le plan reste éditable)
  try{const SV={iso:[0.6,-0.6,0.6],top:[0,0,1],front:[0,-1,0],right:[1,0,0]};if(SV[v]&&sketchViewDir(SV[v]))return;}catch(e){}
  const S0=camSnap(); // V1.5.16 : départ de la glissade
  viewFlatOff(); // V1.5.15 : perspective remise avant de placer la caméra (recul ordinaire)
  if(v==='iso'){viewFit([0.6,-0.6,0.6]);camAnimStart(S0,false);return;} // Iso = vue complète isométrique
  viewUpReset(); // orbite libre : la vue normalisée se redresse
  const t=controls.target.clone(),d=camera.position.distanceTo(t)||150;
  // 2026-10-21-005 : axes de la vue = repère du posage / de l'opération en FAO
  const B=viewBasis(),at=function(a,s){camera.position.set(t.x+a[0]*s*d,t.y+a[1]*s*d,t.z+a[2]*s*d);};
  if(v==='top'){at(B.Z,1);const e=B.Y;camera.position.x-=e[0]*d*1e-4;camera.position.y-=e[1]*d*1e-4;camera.position.z-=e[2]*d*1e-4;} // dessus : on regarde vers -Z (écart infime : lookAt défini)
  if(v==='front')at(B.Y,-1); // face : depuis l'avant (Y-), Y part vers l'arrière
  if(v==='right')at(B.X,1); // droite : depuis +X
  controls.update();
  camAnimStart(S0,v==='top'||v==='front'||v==='right'); // V1.5.15 : en face = sans perspective ; V1.5.16 : en glissant
}

/* ---------- couleurs / overlay pièces ---------- */
function ghostMaterial(col){
  // V0.23.26 : outil de la fonction sélectionnée, bien visible — dessiné PAR-DESSUS la pièce
  // (sans test de profondeur : un perçage se voit même enfoui). Mat (Lambert : pas de reflet
  // blanc qui le délavait en rose), rouge vif auto-éclairé, peu transparent.
  const c=new THREE.Color(col===0xff453a?0xff1a10:col);
  return new THREE.MeshLambertMaterial({color:c,emissive:c.clone().multiplyScalar(0.48),transparent:true,opacity:0.75,depthWrite:false,depthTest:false});
}
function updateGhostVis(){
  // Fantômes d'outils (la « pièce rouge translucide ») : l'aperçu au clic dans l'arbre
  // fonctionne déjà (visible quand la découpe — ou l'outil — est sélectionnée). On y ajoute
  // UN seul cas : juste APRÈS une soustraction, l'outil reste CACHÉ, même si la nouvelle
  // découpe est sélectionnée (sinon l'outil s'affiche à l'instant même de l'opération).
  // Le masquage s'auto-efface dès que la sélection change.
  if(ghostHide&&!(sel.kind==='feature'&&sel.id===ghostHide))ghostHide=null;
  // V0.23.26 : répétition sélectionnée → le motif entier en rouge (sources + instances)
  const motif=new Set();
  try{
    const rp=sel.kind==='feature'?(doc.features||[]).find(f=>f.id===sel.id&&f.type==='repeat'):null;
    if(rp)repExpandSources([rp]).forEach(f=>motif.add(f.id));
  }catch(e){}
  bodies.forEach(b=>{
    if(!b.ghost||!b.ref)return;
    let on=(sel.kind==='feature'&&(sel.id===b.ref||motif.has(b.ref)))||(sel.kind==='body'&&sel.id===b.id);
    if(ghostHide===b.ref)on=false; // opération en cours : outil caché
    b.visible=on;b.mesh.visible=on;
  });
}
let refreshEdgesPending=false;
function refreshParts(){
  try{const _e=$('optEdges');if(_e&&_e.value!==edgeMode)_e.value=edgeMode;}catch(e){}
  try{
    if(doc.bodyVis)for(const b of bodies){
      if(b.ghost)continue; // fantôme : visibilité pilotée par la sélection, jamais mémorisée
      if(Object.prototype.hasOwnProperty.call(doc.bodyVis,b.id)){
        b.visible=!!doc.bodyVis[b.id];b.mesh.visible=b.visible;
      }else if(b.kind!=='body'){
        // V1.6.13 : STEP / STL (affiché sous l'id de sa fonction) caché par l'œil de SON corps
        const cid=bodyIdOfRuntime(b);
        if(cid&&cid!==b.id&&doc.bodyVis[cid]===false){b.visible=false;b.mesh.visible=false;}
      }
    }
  }catch(e){}
  try{ // mode lecture usinage + matière : les corps restent masqués quoi qu'il arrive
    if(typeof faoVw!=='undefined'&&faoVw&&faoVw.hideBodies)faoVw.hideBodies.forEach(b=>{if(b&&b.mesh)b.mesh.visible=false;});
  }catch(e){}
  updateGhostVis();
  // V0.11.7 : visibilité d'un corps changée (œil, clic droit, brut FAO, annuler…) → ses arêtes
  // suivent. Différé : dans un rejeu, buildEdgeOverlay() passe juste après et la signature
  // est alors déjà à jour — aucun double calcul.
  if(!refreshEdgesPending)try{if(bodyVisSig()!==edgeOverlayVisSig){refreshEdgesPending=true;
    setTimeout(()=>{refreshEdgesPending=false;try{if(bodyVisSig()!==edgeOverlayVisSig)buildEdgeOverlay();}catch(e){}},0);}}catch(e){}
  // La liste « Pièces » a été retirée de l'interface : les corps se pilotent depuis
  // l'arborescence (œil sur la fonction) ou par le clic droit dans la vue 3D.
  // La visibilité mémorisée par corps reste appliquée, et l'œil d'une FONCTION la pilote
  // désormais aussi — sinon un corps masqué resterait invisible sans moyen de le rendre.
  const vis=bodies.filter(b=>b.visible);
  let tris=0;scene.traverse(o=>{if(o.isMesh&&o.visible&&o.geometry&&o.geometry.attributes&&o.geometry.attributes.position)tris+=(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3;});
  log(`Corps: ${bodies.length} (${vis.length} visibles) · Tris≈${Math.round(tris).toLocaleString('fr')} · ${dirty?'● non sauvé':'✓ sauvé'}`);
}

/* ---------- rebuild paramétrique (THREE.ExtrudeGeometry) ---------- */
function clearBodies(){
  // Les `shape` des corps exacts sont des sous-solides du COMPOSÉ occLive (handles
  // partageant les TShapes, compteur de références OCCT : les supprimer est sûr),
  // SAUF le repli « forme non décomposable » où l'entrée référence le composé lui-même
  // (même objet que occLive.shape) — celui-là, seul occDropLive le libère (double-free sinon).
  // Les meshes d'import (f._mesh) appartiennent à la fonction : retirés de la scène
  // comme tous les autres, mais JAMAIS libérés — la table `importGeom` en décide
  // (annuler/rétablir doit pouvoir les remettre en scène tels quels).
  const vivant=(typeof importMeshesOfDoc==='function')?importMeshesOfDoc():new Set();
  const garde=(typeof importOwnedMeshes==='function')?importOwnedMeshes():new Set();
  bodies.forEach(b=>{
    try{if(b._faoGeo&&b._faoGeo.dispose)b._faoGeo.dispose();}catch(e){}
    try{if(b._faoGeoFine&&b._faoGeoFine.dispose)b._faoGeoFine.dispose();}catch(e){}
    if(!b.mesh)return;
    scene.remove(b.mesh);
    if(!vivant.has(b.mesh)&&!garde.has(b.mesh)){try{b.mesh.geometry.dispose();}catch(e){}}
    try{if(b.shape&&(!occLive||b.shape!==occLive.shape))b.shape.delete();}catch(e){}
  });bodies=[];const eo=scene.getObjectByName('edgeOverlay');if(eo)scene.remove(eo);clearMeasure();clearHover();if(selGroup){scene.remove(selGroup);selGroup=null;}selFaces=[];}
function planeBasis(plane,sk){
  // Base arbitraire : si l'esquisse porte axU/axV/axN (esquisse sur face), on les utilise.
  // Sinon repli sur les 3 plans d'origine. Z↑ haut, Y→arrière.
  if(sk&&sk.axU&&sk.axV&&sk.axN){
    const v3=a=>new THREE.Vector3(a[0],a[1],a[2]);
    return{u:v3(sk.axU),v:v3(sk.axV),n:v3(sk.axN)};
  }
  if(plane==='XZ')return{u:new THREE.Vector3(1,0,0),v:new THREE.Vector3(0,0,1),n:new THREE.Vector3(0,-1,0)};
  if(plane==='YZ')return{u:new THREE.Vector3(0,1,0),v:new THREE.Vector3(0,0,1),n:new THREE.Vector3(1,0,0)};
  return{u:new THREE.Vector3(1,0,0),v:new THREE.Vector3(0,1,0),n:new THREE.Vector3(0,0,1)};
}
function sketchBasis(sk){
  const{u,v,n}=planeBasis(sk?sk.plane:'XY',sk);
  let o=new THREE.Vector3(0,0,0);
  if(sk&&sk.origin&&isFinite(sk.origin[0]))o=new THREE.Vector3(sk.origin[0],sk.origin[1],sk.origin[2]);
  return{u,v,n,o};
}
function ensureSketchBasis(sk){
  if(!sk.origin)sk.origin=[0,0,0];
  if(sk.axU&&sk.axV&&sk.axN)return sk;
  const{u,v,n}=planeBasis(sk.plane,null);
  sk.axU=[u.x,u.y,u.z];sk.axV=[v.x,v.y,v.z];sk.axN=[n.x,n.y,n.z];
  if(!sk.origin)sk.origin=[0,0,0];
  return sk;
}
// Vue d'esquisse ORTHOGRAPHIQUE calée sur le SVG : le point (cx,cy) du plan tombe au centre
// du SVG, à s px/mm. ORIENTATION LIBRE (skOrb) comme dans l'espace 3D : repère caméra R (droite),
// U (haut), D (vers la caméra) exprimé dans le repère LOCAL du plan (u,v,n). En orthographique,
// plan → écran est AFFINE : skOrbL() donne cette application (2×2 autour du centre du SVG),
// posée sur le groupe racine du dessin SVG et inversée pour la souris — tracé et accroche
// restent sur le plan d'esquisse quel que soit l'angle de vue.
//   · skOrbFront() (touche N) : vue À PLAT, face de l'esquisse DEVANT (caméra côté +n) et
//     DROITE (le Z du monde vers le haut ; plan horizontal : Y vers le haut, comme le cube) ;
//   · ouverture : à plat, ou vue 3D courante gardée (case « À plat », skFlatOpen) ;
//   · orbite : clic-molette glissé (comme en 3D), cube de vue, boutons de vue (setView).
// 2026-10-29 : DE FACE (plan d'esquisse face à l'écran) = ORTHOGRAPHIQUE (projections arrière
// sans fuyantes) ; dès que la vue QUITTE LE PLAN = PERSPECTIVE, la caméra 3D elle-même. Plan →
// écran devient une HOMOGRAPHIE (_skH, 3×3 sur [px,py,1]) : le dessin est tracé en vue normale
// dans un second SVG (#skSvgP) que CSS projette (matrix3d) ; la souris repasse par _skHi. La
// rotation reprend celle de l'espace 3D (orbitRotate : vitesse, contraint / libre, inertie) et
// passe derrière le plan ; lâchée à moins de 4° de face, la vue se recale dans le plan.
let skOrb={R:[1,0,0],U:[0,1,0],D:[0,0,1]};
let skFlatOpen=true; // ouverture à plat (sinon la vue 3D courante est gardée) — persisté
try{if(localStorage.getItem('minifusion_skFlat')==='0')skFlatOpen=false;}catch(e){}
let _skKeep=false; // session ouverte « vue 3D gardée » : la sortie garde l'orientation
let _skH=null,_skHi=null,_skEdge=false; // homographie perspective et son inverse (null = orthographique)
const SK_EDGE=Math.sin(0.5*Math.PI/180); // plan vu par la tranche : dessin masqué (homographie dégénérée)
const SK_SNAP_FACE=Math.cos(4*Math.PI/180); // lâcher à moins de 4° de face : retour dans le plan
// V1.5.20 (Fred, 04/12, MERLIN-45-002 : « A l'entrée dans l'esquisse 2, je ne vois rien et impossible de
// cadrer ») : plan vu à plus de 75° (vue de face sur une esquisse du dessus…) = vu presque par la
// tranche — l'ouverture « vue 3D gardée » glisse alors à plat, et « Cadrer » remet aussi de face.
const SK_TRANCHE=Math.cos(75*Math.PI/180);
function skPersp(){return Math.abs(skOrb.D[2])<1-1e-9;} // vue hors du plan (inclinée)
// V1.5.15 (Fred, 04/12 : « n'avoir aucune perspective activée en mode esquisse » ; « que le rendu soit
// identique que je sois à plat ou tourné ») : vue inclinée = ORTHOGRAPHIQUE elle aussi. Plan → écran
// redevient affine (skOrbL, groupe SVG transformé) ; traits à épaisseur fixe (vector-effect, 50-4).
// true = ancienne vue inclinée en perspective (homographie _skH, second SVG projeté par CSS).
const SK_PERSP_VUE=false;
function skOrbOn(){return !(Math.abs(skOrb.D[2]-1)<1e-12&&Math.abs(skOrb.U[1]-1)<1e-12);}
function skOrbL(){ // SVG « vue normale » → SVG affiché, autour du centre du SVG : [l11,l12,l21,l22]
  if(!skOrbOn())return[1,0,0,1];
  const R=skOrb.R,U=skOrb.U;
  return[R[0],-R[1],-U[0],U[1]];
}
function skH(h,px,py,wmin){ // homographie appliquée à un point ; wmin : au-delà de l'horizon, point lointain
  let w=h[6]*px+h[7]*py+h[8];if(wmin!=null&&w<wmin)w=wmin;
  return[(h[0]*px+h[1]*py+h[2])/w,(h[3]*px+h[4]*py+h[5])/w];
}
function skOrbFwd(px,py){ // point SVG normal → point SVG affiché
  if(!skOrbOn())return[px,py];
  if(_skH)return skH(_skH,px,py);
  const{W,H}=svgSize(),L=skOrbL(),x=px-W/2,y=py-H/2;
  return[W/2+L[0]*x+L[1]*y,H/2+L[2]*x+L[3]*y];
}
function skOrbInv(px,py){ // point SVG affiché (souris) → point SVG normal
  if(!skOrbOn())return[px,py];
  if(_skH)return _skHi?skH(_skHi,px,py,0.02):[px,py];
  const{W,H}=svgSize(),L=skOrbL(),x=px-W/2,y=py-H/2,det=(L[0]*L[3]-L[1]*L[2])||1e-9;
  return[W/2+(L[3]*x-L[1]*y)/det,H/2+(-L[2]*x+L[0]*y)/det];
}
function skOrbTransform(){ // attribut transform du groupe racine du SVG (null = vue normale ou perspective)
  if(!skOrbOn()||_skH)return null;
  const{W,H}=svgSize(),L=skOrbL(),cx=W/2,cy=H/2;
  return `matrix(${L[0]} ${L[2]} ${L[1]} ${L[3]} ${cx-L[0]*cx-L[1]*cy} ${cy-L[2]*cx-L[3]*cy})`;
}
function skOrbUpright(root){
  // Textes LISIBLES quel que soit l'angle : chaque texte (et le fond d'étiquette de cote, qui
  // pivote autour du même point) annule la déformation autour de son point d'ancrage ; une
  // étiquette alignée sur sa ligne de cote reprend l'angle de la ligne À L'ÉCRAN.
  // Perspective : application LOCALE (jacobienne de l'homographie au point d'ancrage).
  // V1.5.15 : les PASTILLES (points, accroches : cercles de rayon fixe à l'écran, ≤ 13 px) restent
  // rondes, comme à plat — un cercle d'esquisse plus grand reste une ellipse, vue de biais.
  // Pastilles de contraintes (g.skbadge, translate(x,y)) : redressées entières autour de leur coin.
  root.querySelectorAll('g.skbadge').forEach(el=>{
    const m=/^\s*translate\(\s*([-\d.e]+)[\s,]+([-\d.e]+)\s*\)\s*$/.exec(el.getAttribute('transform')||'');if(!m)return;
    const px=+m[1],py=+m[2],L=skOrbJ(px,py),det=L[0]*L[3]-L[1]*L[2];if(Math.abs(det)<1e-9)return;
    const I=[L[3]/det,-L[1]/det,-L[2]/det,L[0]/det],e=px-(I[0]*px+I[1]*py),f=py-(I[2]*px+I[3]*py);
    el.setAttribute('transform',`matrix(${I[0]} ${I[2]} ${I[1]} ${I[3]} ${e} ${f}) translate(${px},${py})`);
  });
  root.querySelectorAll('text,rect,circle').forEach(el=>{
    if(el.closest&&el.closest('.skbadge'))return;
    if(el.tagName==='circle'&&!(+el.getAttribute('r')<=13))return;
    const m=/rotate\(\s*([-\d.e]+)[\s,]+([-\d.e]+)[\s,]+([-\d.e]+)\s*\)/.exec(el.getAttribute('transform')||'');
    let px,py,al=0,dx=1,dy=0;
    if(m){
      px=+m[2];py=+m[3];const r=(+m[1])*Math.PI/180;dx=Math.cos(r);dy=Math.sin(r);
    }else{
      if(el.tagName==='circle'){px=+el.getAttribute('cx');py=+el.getAttribute('cy');}
      else{if(el.tagName!=='text')return;
        px=+el.getAttribute('x');py=+el.getAttribute('y');}
    }
    if(!isFinite(px)||!isFinite(py))return;
    const L=skOrbJ(px,py),det=L[0]*L[3]-L[1]*L[2];if(Math.abs(det)<1e-9)return;
    const I=[L[3]/det,-L[1]/det,-L[2]/det,L[0]/det];
    if(m){
      al=Math.atan2(L[2]*dx+L[3]*dy,L[0]*dx+L[1]*dy)*180/Math.PI;
      if(al>90.01)al-=180;else if(al<-90.01)al+=180;
    }
    const e=px-(I[0]*px+I[1]*py),f=py-(I[2]*px+I[3]*py);
    el.setAttribute('transform',`matrix(${I[0]} ${I[2]} ${I[1]} ${I[3]} ${e} ${f})`+(al?` rotate(${al} ${px} ${py})`:''));
  });
}
function skOrbJ(px,py){ // application linéaire locale plan → écran au point SVG normal (px,py)
  if(!_skH)return skOrbL();
  const h=_skH,A=h[0]*px+h[1]*py+h[2],B=h[3]*px+h[4]*py+h[5],w=h[6]*px+h[7]*py+h[8],w2=w*w;
  return[(h[0]*w-A*h[6])/w2,(h[1]*w-A*h[7])/w2,(h[3]*w-B*h[6])/w2,(h[4]*w-B*h[7])/w2];
}
function skOrbVisPoly(W,H){
  // Zone du plan visible dans le cadre du SVG, en coordonnées SVG normales (polygone convexe).
  // Perspective : le cadre est d'abord coupé sous l'horizon (w de l'inverse ≥ 0,35 : au-delà, la
  // grille ne serait plus qu'un gris uniforme — et un point derrière la caméra n'a pas d'image).
  let poly=[[0,0],[W,0],[W,H],[0,H]];
  if(_skH&&_skHi){
    const h=_skHi,c=p=>h[6]*p[0]+h[7]*p[1]+h[8],cm=0.35,out=[];
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],ca=c(a)-cm,cb=c(b)-cm;
      if(ca>=0)out.push(a);
      if((ca>=0)!==(cb>=0)){const t=ca/(ca-cb);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}
    }
    poly=out;
  }
  return poly.map(p=>skOrbInv(p[0],p[1]));
}
function skClipSeg(poly,x1,y1,x2,y2){
  // Segment coupé par un polygone convexe (Cyrus-Beck, sens quelconque) ; null = hors du polygone
  const n=poly.length;if(n<3)return null;
  let ar=0;for(let i=0;i<n;i++){const a=poly[i],b=poly[(i+1)%n];ar+=a[0]*b[1]-b[0]*a[1];}
  const sg=ar<0?-1:1,dx=x2-x1,dy=y2-y1;let t0=0,t1=1;
  for(let i=0;i<n;i++){
    const a=poly[i],b=poly[(i+1)%n],ex=b[0]-a[0],ey=b[1]-a[1];
    const num=sg*(ex*(y1-a[1])-ey*(x1-a[0])),den=sg*(ex*dy-ey*dx); // dedans : num + t·den ≥ 0
    if(Math.abs(den)<1e-15){if(num<0)return null;continue;}
    const t=-num/den;if(den>0){if(t>t0)t0=t;}else if(t<t1)t1=t;
    if(t0>t1)return null;
  }
  return[x1+dx*t0,y1+dy*t0,x1+dx*t1,y1+dy*t1];
}
const _v3=a=>new THREE.Vector3(a[0],a[1],a[2]);
function skOrbLocal(w){const{u,v,n}=sketchBasis(skEdit);return[w.dot(u),w.dot(v),w.dot(n)];}
function skOrbWorld(a){const{u,v,n}=sketchBasis(skEdit);return new THREE.Vector3().addScaledVector(u,a[0]).addScaledVector(v,a[1]).addScaledVector(n,a[2]);}
function skOrbBtnSync(){
  try{const b=$('skOrbit');if(b){const on=!skOrbIsFront();b.classList.toggle('on',on);
    b.title=on?'Revenir à plat, face de l’esquisse devant, vue orthogonale (touche N)':'Vue 3D inclinée en perspective — orbite : clic-molette glissé, ou cube de vue · N = à plat';}}catch(e){}
}
function skOrbFrontUp(){ // haut de la vue à plat, en local : Z du monde projeté (plan horizontal : Y)
  const{n}=sketchBasis(skEdit);
  const up=Math.abs(n.z)>0.95?new THREE.Vector3(0,1,0):new THREE.Vector3(0,0,1);
  const U=skOrbLocal(up);U[2]=0;
  return Math.hypot(U[0],U[1])>1e-6?U:[0,1,0];
}
function skOrbIsFront(){
  if(!skEdit)return true;
  const U=skOrbFrontUp(),h=Math.hypot(U[0],U[1]);
  return Math.abs(skOrb.D[2]-1)<1e-9&&Math.abs(skOrb.U[0]-U[0]/h)<1e-9&&Math.abs(skOrb.U[1]-U[1]/h)<1e-9;
}
function skOrbSetFrame(D,U,noDraw){
  // D, U en LOCAL ; orthonormalisés — jamais EXACTEMENT par la tranche (homographie non inversible)
  let d=D.slice(),L=Math.hypot(d[0],d[1],d[2])||1;d=d.map(x=>x/L);
  if(Math.abs(d[2])<1e-3){
    const sg=d[2]<0?-1:1,h=Math.hypot(d[0],d[1])||1,c=Math.sqrt(1-1e-6);
    d=[d[0]/h*c,d[1]/h*c,sg*1e-3];
  }
  let u=U.slice();const k=u[0]*d[0]+u[1]*d[1]+u[2]*d[2];u=[u[0]-k*d[0],u[1]-k*d[1],u[2]-k*d[2]];
  L=Math.hypot(u[0],u[1],u[2]);
  if(L<1e-6){u=Math.abs(d[2])<0.9?[0,0,1]:[0,1,0];const k2=u[0]*d[0]+u[1]*d[1]+u[2]*d[2];u=[u[0]-k2*d[0],u[1]-k2*d[1],u[2]-k2*d[2]];L=Math.hypot(u[0],u[1],u[2]);}
  u=u.map(x=>x/L);
  const r=[u[1]*d[2]-u[2]*d[1],u[2]*d[0]-u[0]*d[2],u[0]*d[1]-u[1]*d[0]]; // R = U × D
  if(Math.abs(d[2]-1)<1e-12&&Math.abs(u[1]-1)<1e-12){d=[0,0,1];u=[0,1,0];r[0]=1;r[1]=0;r[2]=0;}
  skOrb={R:r,U:u,D:d};
  skOrbBtnSync();
  if(skEdit&&!noDraw)drawSketch2D();
}
function skOrbFromWorld(Dw,Uw,noDraw){if(skEdit)skOrbSetFrame(skOrbLocal(Dw.clone().normalize()),skOrbLocal(Uw),noDraw);}
function skOrbFront(noDraw){if(skEdit)skOrbSetFrame([0,0,1],skOrbFrontUp(),noDraw);}
function skOrbFrontGlisse(){ // V1.5.16 : touche N, bouton d'orbite — retour à plat en glissant
  if(!skEdit)return;const U=skOrbFrontUp(),h=Math.hypot(U[0],U[1])||1;
  skAnimStart([0,0,1],[U[0]/h,U[1]/h,0],skView,false);
}
function skOrbDragBy(dx,dy){
  // Orbite EXACTEMENT comme en 3D (orbitRotate) — même vitesse, orbite contrainte (tour autour du
  // Z de la vue, bascule bornée avant les pôles, Z en haut) ou libre (axes écran, roulis compris) ;
  // pivot au centre du dessin. Le plan peut passer par la tranche : on voit l'esquisse de dos.
  if(!skEdit)return;
  const k=2*Math.PI/((renderer&&renderer.domElement.clientHeight)||600)*((controls&&controls.rotateSpeed)||1);
  const D=skOrbWorld(skOrb.D),U=skOrbWorld(skOrb.U),R=new THREE.Vector3().crossVectors(U,D).normalize();
  let q;
  if(orbitFree){
    q=new THREE.Quaternion().setFromAxisAngle(U,-dx*k).multiply(new THREE.Quaternion().setFromAxisAngle(R,-dy*k));
    D.applyQuaternion(q);U.applyQuaternion(q);
  }else{
    const phi=Math.acos(Math.max(-1,Math.min(1,D.dot(_mn))));
    const lim=1e-3,a=Math.max(lim,Math.min(Math.PI-lim,phi-dy*k))-phi;
    q=new THREE.Quaternion().setFromAxisAngle(_mn,-dx*k).multiply(new THREE.Quaternion().setFromAxisAngle(R,a));
    D.applyQuaternion(q);U.applyQuaternion(q);
    const Uz=_mn.clone().addScaledVector(D,-_mn.dot(D)); // haut de l'écran = Z de la vue
    if(Uz.lengthSq()>1e-12)U.copy(Uz.normalize());
  }
  skOrbFromWorld(D,U);
}
function skOrbSnapFace(){ // lâchée presque de face : la vue se recale DANS le plan (orthographique)
  if(!skEdit||!skPersp()||Math.abs(skOrb.D[2])<SK_SNAP_FACE)return;
  skOrbSetFrame([0,0,skOrb.D[2]<0?-1:1],[skOrb.U[0],skOrb.U[1],0]);
}
let _skoT=0; // heure de l'image précédente (skOrbTick)
function skOrbTick(){
  // inertie de l'orbite d'esquisse : comme orbitTick (V1.0.9 : part comptée en temps, ORBIT_ROT_TAU)
  const now=performance.now(),dt=_skoT?Math.min(1000,Math.max(0,now-_skoT)):1000/60;_skoT=now;
  const o=(typeof skOrbDrag!=='undefined')?skOrbDrag:null;if(!o)return;
  if(!skEdit){skOrbDrag=null;return;}
  if(o.vx||o.vy){
    const f=(controls&&controls.enableDamping)?viewDampF(dt,ORBIT_ROT_TAU):1;
    skOrbDragBy(o.vx*f,o.vy*f);o.vx*=1-f;o.vy*=1-f;
    if(Math.abs(o.vx)<0.01&&Math.abs(o.vy)<0.01)o.vx=o.vy=0;
  }
  if(!o.down&&!o.vx&&!o.vy){skOrbDrag=null;skOrbSnapFace();}
}
function sketchViewDir(o){
  // Cube de vue / boutons de vue pendant l'esquisse : on oriente la vue d'esquisse (le plan
  // reste éditable), Z en haut ; dessus / dessous : Y en haut. true = pris en charge.
  if(!skEdit||!_skOrtho)return false;
  const D=new THREE.Vector3(o[0],o[1],o[2]).normalize();
  // V1.5.16 : en glissant (repère d'arrivée orthonormé comme skOrbSetFrame le ferait)
  const Dl=skOrbLocal(D),Ul0=skOrbLocal(Math.abs(D.z)>0.99?new THREE.Vector3(0,1,0):new THREE.Vector3(0,0,1));
  const k=Ul0[0]*Dl[0]+Ul0[1]*Dl[1]+Ul0[2]*Dl[2],Ul=[Ul0[0]-k*Dl[0],Ul0[1]-k*Dl[1],Ul0[2]-k*Dl[2]],h=Math.hypot(Ul[0],Ul[1],Ul[2]);
  if(h<1e-6){skOrbFromWorld(D,Math.abs(D.z)>0.99?new THREE.Vector3(0,1,0):new THREE.Vector3(0,0,1));return true;}
  skAnimStart(Dl,Ul.map(x=>x/h),skView,false);
  return true;
}
let _skPrevCam=null, _skBaseDist=400, _skBaseS=2.2, _skOrtho=null, _skOrigCam=null, _skLaySig='';
function sketchAlignCamera(){
  try{
    if(!skEdit||!camera||!controls||!renderer) return;
    viewFlatOff(); // V1.5.15 : recul ordinaire avant de garder la vue 3D (sortie d'esquisse au bon recul)
    _skOrigCam=camera;
    _skPrevCam={pos:camera.position.clone(),target:controls.target.clone(),up:camera.up.clone(),rot:controls.enableRotate};
    _skBaseS=skView.s||2.2;
    _skKeep=false;_skH=_skHi=null;_skAnim=null;
    const F={s:skView.s,cx:skView.cx,cy:skView.cy}; // cadrage à plat (skFitView, juste avant)
    if(camera.isPerspectiveCamera){ // V1.5.16 : aussi à plat — point de départ de la glissade
      // Vue 3D GARDÉE : même direction, même haut, même échelle au point visé ; le centre du
      // dessin = point du plan sous le centre de la zone d'esquisse (repli : cible projetée).
      try{
        const B=sketchBasis(skEdit),Dw=camera.position.clone().sub(controls.target).normalize();
        const Uw=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion);
        const dist=camera.position.distanceTo(controls.target)||150;
        const Hr=renderer.domElement.clientHeight||svgSize().H;
        const s=Hr/(2*dist*Math.tan((camera.fov||45)*Math.PI/360));
        const svgR=svg.getBoundingClientRect(),rr=renderer.domElement.getBoundingClientRect();
        const nd=new THREE.Vector2((svgR.left+svgR.width/2-rr.left)/rr.width*2-1,-((svgR.top+svgR.height/2-rr.top)/rr.height*2-1));
        const rc=new THREE.Raycaster();camera.updateMatrixWorld();rc.setFromCamera(nd,camera);
        const hit=new THREE.Vector3(),pl=new THREE.Plane().setFromNormalAndCoplanarPoint(B.n,B.o);
        let P=rc.ray.intersectPlane(pl,hit);
        if(!P||P.distanceTo(controls.target)>20*dist)P=pl.projectPoint(controls.target,new THREE.Vector3());
        const d=P.clone().sub(B.o);
        skView.s=Math.max(SK_SCALE_MIN,Math.min(SK_SCALE_MAX,s));skView.cx=d.dot(B.u);skView.cy=d.dot(B.v);skUpdateTols();
        skOrbFromWorld(Dw,Uw,true);
        _skKeep=true;
      }catch(e){_skKeep=false;}
    }
    const tranche=_skKeep&&Math.abs(skOrb.D[2])<SK_TRANCHE; // V1.5.20 : plan vu presque par la tranche
    const glisse=(skFlatOpen||tranche)&&_skKeep; // ouverture à plat depuis la vue 3D : on y glisse
    if(glisse)_skKeep=false; // la sortie reprend la vue 3D d'avant, comme une ouverture à plat
    if(!_skKeep&&!glisse){skOrbFront(true);}
    _skOrtho=new THREE.OrthographicCamera(-1,1,1,-1,0.1,20000);
    camera=_skOrtho; controls.object=camera; controls.enableRotate=false;
    if(glisse){const U=skOrbFrontUp(),h=Math.hypot(U[0],U[1])||1;skAnimStart([0,0,1],[U[0]/h,U[1]/h,0],F,true);}
    drawSketch2D();
  }catch(e){}
}
/* V1.5.16 : GLISSADE de la vue d'esquisse (ouverture à plat depuis la vue 3D, cube de vue, touche N) :
   orientation skOrb (quaternion du repère R,U,D local), échelle (logarithme) et centre interpolés ;
   le moindre geste (zoom, déplacement, orbite) l'arrête. fit : la mise en page bouge encore à
   l'ouverture → le cadrage d'arrivée est recalculé (skFitView). */
let _skAnim=null;
function skFrameQuat(D,U){
  const R=[U[1]*D[2]-U[2]*D[1],U[2]*D[0]-U[0]*D[2],U[0]*D[1]-U[1]*D[0]];
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(_v3(R),_v3(U),_v3(D)));
}
function skAnimStart(D1,U1,F,fit){
  _skAnim=null;
  try{
    const q0=skFrameQuat(skOrb.D,skOrb.U),q1=skFrameQuat(D1,U1);
    _skAnim={t0:performance.now(),q0,q1,D1:D1.slice(),U1:U1.slice(),V0:{s:skView.s,cx:skView.cx,cy:skView.cy},F:{s:F.s,cx:F.cx,cy:F.cy},fit:!!fit,last:null};
    viewWake();
  }catch(e){_skAnim=null;}
}
function skAnimTick(){
  const A=_skAnim;if(!A||!skEdit){_skAnim=null;return;}
  try{
    const L=A.last;
    if(L&&(Math.abs(skView.s-L.s)>1e-9*L.s||Math.abs(skView.cx-L.cx)>1e-9||Math.abs(skView.cy-L.cy)>1e-9||
       skOrb.D.some((x,i)=>Math.abs(x-L.D[i])>1e-9)||(typeof skOrbDrag!=='undefined'&&skOrbDrag))){_skAnim=null;return;} // l'utilisateur a pris la main
    const t=Math.min(1,(performance.now()-A.t0)/CAM_ANIM_MS),e=camEase(t);
    skView.s=A.V0.s*Math.pow(A.F.s/A.V0.s,e);skView.cx=A.V0.cx+(A.F.cx-A.V0.cx)*e;skView.cy=A.V0.cy+(A.F.cy-A.V0.cy)*e;
    try{skUpdateTols();}catch(_){}
    if(t>=1){_skAnim=null;skOrbSetFrame(A.D1,A.U1);return;}
    const q=A.q0.clone().slerp(A.q1,e),m=new THREE.Matrix4().makeRotationFromQuaternion(q).elements;
    skOrbSetFrame([m[8],m[9],m[10]],[m[4],m[5],m[6]]);
    A.last={s:skView.s,cx:skView.cx,cy:skView.cy,D:skOrb.D.slice()};
    viewWake();
  }catch(err){_skAnim=null;}
}
function skFitGlisse(){
  // « Cadrer » de l'esquisse ; plan vu presque par la tranche (V1.5.20) : retour à plat en glissant, cadré
  if(!skEdit)return;
  if(!(Math.abs(skOrb.D[2])<SK_TRANCHE)){skFitView();return;}
  const k={s:skView.s,cx:skView.cx,cy:skView.cy};
  skFitView();const F={s:skView.s,cx:skView.cx,cy:skView.cy};
  skView.s=k.s;skView.cx=k.cx;skView.cy=k.cy;try{skUpdateTols();}catch(e){}
  const U=skOrbFrontUp(),h=Math.hypot(U[0],U[1])||1;
  skAnimStart([0,0,1],[U[0]/h,U[1]/h,0],F,true);
}
function skAnimRefit(){ // mise en page changée pendant la glissade d'ouverture : nouveau cadrage d'arrivée
  const A=_skAnim;if(!A||!A.fit)return;
  const k={s:skView.s,cx:skView.cx,cy:skView.cy};
  try{skFitView();A.F={s:skView.s,cx:skView.cx,cy:skView.cy};}catch(e){}
  skView.s=k.s;skView.cx=k.cx;skView.cy=k.cy;
}
function sketchLayoutSig(){
  const a=svg.getBoundingClientRect(),b=renderer.domElement.getBoundingClientRect();
  return [a.left,a.top,a.width,a.height,b.left,b.top,b.width,b.height].map(Math.round).join(',');
}
function sketchSyncCamera(){
  // Caméra calée sur le SVG : DE FACE, caméra orthographique (frustum asymétrique, le pivot de
  // l'orbite est le milieu du dessin) ; HORS DU PLAN, la caméra perspective de l'espace 3D, à la
  // distance qui donne s px/mm au centre du dessin (décalage de vue : ce centre tombe au milieu
  // du SVG) — l'homographie _skH (SVG normal → SVG affiché) en est tirée.
  try{
    if(!skEdit||!_skOrtho||!controls||!renderer) return;
    const {o,u,v}=sketchBasis(skEdit);
    const {W,H}=svgSize(); const s=skView.s||2.2;
    const Wr=renderer.domElement.clientWidth||W, Hr=renderer.domElement.clientHeight||H;
    const svgR=svg.getBoundingClientRect(), rendR=renderer.domElement.getBoundingClientRect();
    _skLaySig=sketchLayoutSig();
    const ox=svgR.left-rendR.left, oy=svgR.top-rendR.top, scx=ox+W/2, scy=oy+H/2;
    const tgt=o.clone().addScaledVector(u, skView.cx).addScaledVector(v, skView.cy);
    const Dw=skOrbWorld(skOrb.D), Uw=skOrbWorld(skOrb.U);
    const P=(_skOrigCam&&_skOrigCam.isPerspectiveCamera)?_skOrigCam:null;
    _skH=_skHi=null;_skEdge=false;
    if(P&&SK_PERSP_VUE&&skPersp()){
      const dist=Hr/(2*s*Math.tan((P.fov||50)*Math.PI/360));
      camera=P; controls.object=P;
      P.aspect=Wr/Hr; P.near=Math.max(0.01,dist/1000); P.far=dist*20+20000;
      P.setViewOffset(Wr,Hr,Wr/2-scx,Hr/2-scy,Wr,Hr);
      P.position.copy(tgt).addScaledVector(Dw,dist); P.up.copy(Uw);
      controls.target.copy(tgt); controls.update();
      P.updateProjectionMatrix(); P.updateMatrixWorld();
      // point SVG normal (px,py) → plan → écran : [X·w, Y·w, w] est affine en (px,py)
      const M=new THREE.Matrix4().multiplyMatrices(P.projectionMatrix,P.matrixWorldInverse),q4=new THREE.Vector4();
      const f=(px,py)=>{const x=skView.cx+(px-W/2)/s,y=skView.cy-(py-H/2)/s;
        q4.set(o.x+u.x*x+v.x*y,o.y+u.y*x+v.y*y,o.z+u.z*x+v.z*y,1).applyMatrix4(M);
        return[(q4.x+q4.w)/2*Wr-ox*q4.w,(q4.w-q4.y)/2*Hr-oy*q4.w,q4.w];};
      const c=f(0,0),a=f(1,0),b=f(0,1),wc=f(W/2,H/2)[2]||1;
      const h=[a[0]-c[0],b[0]-c[0],c[0],a[1]-c[1],b[1]-c[1],c[1],a[2]-c[2],b[2]-c[2],c[2]].map(x=>x/wc);
      // inverse (adjointe), normalisée : w = 1 au centre du SVG
      const I=[h[4]*h[8]-h[5]*h[7],h[2]*h[7]-h[1]*h[8],h[1]*h[5]-h[2]*h[4],
               h[5]*h[6]-h[3]*h[8],h[0]*h[8]-h[2]*h[6],h[2]*h[3]-h[0]*h[5],
               h[3]*h[7]-h[4]*h[6],h[1]*h[6]-h[0]*h[7],h[0]*h[4]-h[1]*h[3]];
      const ic=I[6]*W/2+I[7]*H/2+I[8];
      _skH=h; _skHi=Math.abs(ic)>1e-12?I.map(x=>x/ic):null;
      _skEdge=Math.abs(skOrb.D[2])<SK_EDGE||!_skHi;
    }else{
      camera=_skOrtho; controls.object=_skOrtho;
      _skOrtho.left=-scx/s; _skOrtho.right=(Wr-scx)/s; _skOrtho.top=scy/s; _skOrtho.bottom=-(Hr-scy)/s;
      _skOrtho.position.copy(tgt).addScaledVector(Dw, 2000);
      _skOrtho.up.copy(Uw); _skOrtho.lookAt(tgt); _skOrtho.updateProjectionMatrix();
      controls.target.copy(tgt); controls.update();
    }
  }catch(e){}
}
function sketchCamTick(){
  // La mise en page bouge encore APRÈS l'ouverture (barre d'outils d'esquisse, panneau,
  // arborescence rabattue) : la caméra calée sur l'ancienne taille montrait la pièce
  // décalée jusqu'au premier clic. On suit la géométrie réelle à chaque image ; dans la
  // seconde qui suit une ouverture À PLAT on recadre (cadrage d'ouverture, sur la taille finale).
  try{skOrbTick();}catch(e){}
  try{
    if(!skEdit||!_skOrtho)return;
    if(_skAnim){if(sketchLayoutSig()!==_skLaySig)skAnimRefit();skAnimTick();return;} // V1.5.16 : glissade en cours
    if(sketchLayoutSig()===_skLaySig)return;
    if(!_skKeep&&skOpenAt&&performance.now()-skOpenAt<1000)skFitView();else drawSketch2D();
  }catch(e){}
}
function sketchRestoreCamera(){
  try{
    const keep=_skKeep&&skEdit&&_skOrtho;
    // V1.5.17 (Fred, 04/12 : sortie d'esquisse en glissant) : vue d'esquisse traduite en pose de caméra
    // perspective — même direction, même haut, même échelle au centre, angle de champ VW_FLAT_FOV
    // (l'esquisse est sans perspective) : la glissade remet la perspective en partant de là
    let S0=null;
    try{
      if(skEdit&&_skOrtho&&renderer){
        const B=sketchBasis(skEdit),T=B.o.clone().addScaledVector(B.u,skView.cx).addScaledVector(B.v,skView.cy);
        const Hr=renderer.domElement.clientHeight||600,dist=Hr/(2*(skView.s||2.2)*camTanH(VW_FLAT_FOV));
        S0={P:T.clone().addScaledVector(skOrbWorld(skOrb.D),dist),T,U:skOrbWorld(skOrb.U),fov:VW_FLAT_FOV};
      }
    }catch(e){S0=null;}
    let K=null;
    if(keep){ // vue 3D gardée à l'ouverture → la sortie garde aussi l'orientation de l'esquisse
      const B=sketchBasis(skEdit);
      K={T:B.o.clone().addScaledVector(B.u,skView.cx).addScaledVector(B.v,skView.cy),D:skOrbWorld(skOrb.D),U:skOrbWorld(skOrb.U)};
    }
    if(_skOrigCam){ camera=_skOrigCam; controls.object=camera; // perspective d'esquisse : décalage de vue et plans de coupe remis
      try{camera.clearViewOffset();camSetFov(viewFov,false);camera.aspect=(renderer.domElement.clientWidth||1)/(renderer.domElement.clientHeight||1);camera.updateProjectionMatrix();}catch(e){} }
    if(_skPrevCam&&camera&&controls){
      camera.up.copy(_skPrevCam.up);
      controls.enableRotate=_skPrevCam.rot;
      if(K&&camera.isPerspectiveCamera){
        const Hr=renderer.domElement.clientHeight||600;
        const dist=Hr/(2*(skView.s||2.2)*Math.tan((camera.fov||45)*Math.PI/360));
        controls.target.copy(K.T);
        camera.position.copy(K.T).addScaledVector(K.D,dist);
        if(Math.abs(K.D.dot(camera.up))>0.999)camera.position.addScaledVector(K.U,-dist*1e-4); // pôle : lookAt défini
      }else{
        camera.position.copy(_skPrevCam.pos);
        controls.target.copy(_skPrevCam.target);
      }
      controls.update();
    }
    _skPrevCam=null; _skOrtho=null; _skOrigCam=null; _skKeep=false; _skAnim=null; skOrb={R:[1,0,0],U:[0,1,0],D:[0,0,1]};
    _skH=_skHi=null; _skEdge=false; try{skSvgPHide();}catch(e){}
    try{viewCenterShift();}catch(e){} // recentrage sur la zone libre (neutre pendant l'esquisse)
    if(S0)camAnimStart(S0,false); // V1.5.17 : glissade vers la vue 3D
  }catch(e){}
}
function skHostLimit(sk){
  // Rang à partir duquel une fonction ne peut pas porter cette esquisse (-1 = sans limite) : sa
  // première utilisatrice, sinon sa place dans le fil. Une face créée plus loin ferait une boucle.
  const F=doc.features||[];
  const u=F.findIndex(f=>skUsedBy(f,sk.id));
  if(u>=0)return u;
  const a=sk.at?F.findIndex(f=>f.id===sk.at):-1;
  return a>=0?a+1:-1;
}
function hostMoves(f,fi,lim,n,hn,plan){
  // Déplacements de face (xmove) appliqués au haut ou au bas de l'extrusion f avant le rang lim :
  // {off : décalage total le long de hn, mv : [{id, s}]}. s = sens de la face par rapport à hn.
  const F=doc.features||[],mv=[];let off=0;
  const fin=lim>=0?lim:F.length;
  for(let i=fi+1;i<fin;i++){
    const m=F[i];if(!m||m.type!=='xmove'||m.visible===false)continue;
    const vise=mvRefs(m).some(r=>{
      if(!Array.isArray(r.n)||r.n[0]*n.x+r.n[1]*n.y+r.n[2]*n.z<0.99)return false;
      if(r.nom)return r.nom.indexOf(f.id+'/')===0;
      if(!Array.isArray(r.pos))return false;
      const p=plan.clone().addScaledVector(hn,off);
      return Math.abs((r.pos[0]-p.x)*n.x+(r.pos[1]-p.y)*n.y+(r.pos[2]-p.z)*n.z)<0.01;
    });
    if(!vise)continue;
    const s=n.dot(hn)>0?1:-1;
    off+=(+m.dist||0)*s;mv.push({id:m.id,s});
  }
  return {off,mv};
}
function hostFields(h,name){
  // Champs d'hôte enregistrés dans l'esquisse, à partir du résultat de findHostForFace.
  const o={feat:h.feat.id,tag:h.tag,x:h.x,y:h.y,name};
  if(h.tag==='SIDE'){o.edge=h.edge;o.h=h.h;}
  if(h.mv&&h.mv.length)o.mv=h.mv;
  return o;
}
function findHostForFace(pt,n,tol,lim){
  // Face porteuse : extrusion antérieure contenant pt (tol 1 mm par défaut).
  //  · TOP/BOTTOM : plan haut/bas, normale ∥ axe d'extrusion — comportement historique, décalé
  //    des déplacements de cette face placés avant lim (hôte.mv : l'esquisse les suit).
  //  · SIDE : face latérale = ARÊTE du footprint extrudée (normale ⟂ axe) — le plan SUIT
  //    l'arête quand le profil bouge, et h est clampé à la course → poches latérales suivent.
  // Null si plan d'origine. `tol` : tolérance (mm) pour le réancrage d'un hôte périmé.
  // `lim` : seules les fonctions de rang inférieur peuvent porter (voir skHostLimit).
  tol=(tol>0)?tol:1.0;
  const lim2=(lim>=0)?lim:-1;
  let best=null,bd=1e9;
  const F0=doc.features||[];
  for(let fi=0;fi<F0.length;fi++){
    if(lim2>=0&&fi>=lim2)break;
    const f=F0[fi];
    if(f.type!=='extrude'||f.visible===false)continue;
    const hs=doc.sketches.find(s=>s.id===f.sketchId);if(!hs)continue;
    try{
      const B=sketchBasis(hs),o=B.o,hn=B.n,hu=B.u,hv=B.v;
      const dot=n.dot(hn);
      if(Math.abs(Math.abs(dot)-1)>1e-2&&Math.abs(dot)>1e-2)continue; // ni ∥ ni ⟂ : ni haut/bas ni latéral
      if(Math.abs(Math.abs(dot)-1)<=1e-2){
      const spH=extrudeSpan(f);
      const top=o.clone().addScaledVector(hn,spH.hi),bot=o.clone().addScaledVector(hn,spH.lo);
      // V0.30.3 : DÉCOUPE — la face qui reste est son FOND (côté opposé à l'enlèvement) : une
      // esquisse posée au fond d'une rainure suit la rainure (avant : aucun hôte, plan figé).
      const cut=f.op==='cut',onLo=cut?dot>0:dot<0;
      const cand=onLo?bot:top; // pt doit être sur TOP si n==hn, BOTTOM si n==-hn (fond de découpe : l'inverse)
      let mDist=Math.abs(n.dot(new THREE.Vector3().subVectors(pt,cand)));
      // face déplacée (xmove) : le plan réel est décalé ; une partie restée en place garde l'ancien
      const hm=hostMoves(f,fi,lim2,n,hn,cand);
      const mDist2=hm.mv.length?Math.abs(n.dot(new THREE.Vector3().subVectors(pt,cand.clone().addScaledVector(hn,hm.off)))):Infinity;
      const surDeplacee=mDist2<mDist;
      if(surDeplacee)mDist=mDist2;
      if(mDist>tol||mDist>bd)continue;
      // footprint : pt projeté sur le plan de l'esquisse porteuse
      const dx=pt.x-o.x,dy=pt.y-o.y,dz=pt.z-o.z;
      const x=dx*hu.x+dy*hu.y+dz*hu.z,y=dx*hv.x+dy*hv.y+dz*hv.z;
      // on applique les congés 2D de l'extrusion porteuse (sinon coins arrondis ratés)
      let data=hs;
      try{
        const fils=(doc.features||[]).filter(fi=>fi.type==='fillet'&&fi.target===f.id&&fi.visible!==false);
        if(fils.length){const rf=applyFilletsToSketch(hs,fils);data=rf.sk;}
      }catch(e){data=hs;}
      const tr=skTracePick(data,f.profiles);
      if(!tr||(!tr.solids.length&&!tr.circlesOut.length))continue;
      // pip direct sur les boucles 2D : on reconstruit l'enveloppe comme au rebuild
      const rings=[];
      try{
        for(const sol of tr.solids){
          const ch=sol.chain;if(sol.circle){const R=skRegCircleRing(data,sol.circle);if(R)rings.push({ring:R,holes:(sol.holes||[]).map(h=>chainPolygon(h,tr.pts))});continue;}
          if(!ch||!ch.length)continue;
          const ring=chainPolygon(ch,tr.pts);
          if(ring&&ring.length>=3)rings.push({ring,holes:(sol.holes||[]).map(h=>chainPolygon(h,tr.pts))});
        }
        (tr.circlesOut||[]).forEach(c=>{
          const Cc=data.points[c.pc];if(!Cc)return;
          const ring=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2;ring.push([Cc.x+c.r*Math.cos(a),Cc.y+c.r*Math.sin(a)]);}
          rings.push({ring,holes:[]});
        });
      }catch(e){}
      let hit=false;
      for(const r of rings){
        const onEdge=r.ring.some((_,i,a)=>distSeg2(x,y,a[i][0],a[i][1],a[(i+1)%a.length][0],a[(i+1)%a.length][1])<0.6);
        if(!pip([x,y],r.ring)&&!onEdge)continue;
        let inHole=false;
        for(const h of (r.holes||[])){
          const holeOnEdge=h.some((_,i,a)=>distSeg2(x,y,a[i][0],a[i][1],a[(i+1)%a.length][0],a[(i+1)%a.length][1])<0.6);
          if(h&&(pip([x,y],h)||holeOnEdge)){inHole=true;break;}
        }
        if(!inHole||onEdge){hit=true;break;}
      }
      if(!hit)continue;
      best={feat:f,tag:onLo?'BOTTOM':'TOP',x:+x.toFixed(3),y:+y.toFixed(3)};bd=mDist;
      if(surDeplacee)best.mv=hm.mv;
      }else{
        // ── SIDE : face latérale ⟂ à l'axe d'extrusion = arête footprint (lignes non construction)
        const dx=pt.x-o.x,dy=pt.y-o.y,dz=pt.z-o.z;
        const x=dx*hu.x+dy*hu.y+dz*hu.z,y=dx*hv.x+dy*hv.y+dz*hv.z,zl=dx*hn.x+dy*hn.y+dz*hn.z;
        const spS=extrudeSpan(f),lo=spS.lo,hi=spS.hi;
        if(zl<lo-tol||zl>hi+tol)continue; // hors course du prisme : ce n'est pas UNE de ses faces
        const n2x=n.x*hu.x+n.y*hu.y+n.z*hu.z,n2y=n.x*hv.x+n.y*hv.y+n.z*hv.z;
        if(Math.hypot(n2x,n2y)<0.99)continue; // normale pas dans le plan de l'esquisse porteuse
        let bestE=null,bd2=1e9;
        for(const en of (hs.entities||[])){
          if(en.t!=='line'||skHorsProfil(hs,en))continue;
          const a=hs.points[en.p1],b=hs.points[en.p2];if(!a||!b)continue;
          const ex=b.x-a.x,ey=b.y-a.y,L2=ex*ex+ey*ey;if(L2<1e-12)continue;
          const ux=ex/Math.sqrt(L2),uy=ey/Math.sqrt(L2);
          if(Math.abs(ux*n2x+uy*n2y)>0.1)continue; // arête non ⟂ à la normale de la face
          const t=((x-a.x)*ex+(y-a.y)*ey)/L2;
          const px=a.x+ex*t,py=a.y+ey*t; // projection sur la droite (plan de la face = droite ∞ extrudée)
          const dist=Math.hypot(x-px,y-py);
          if(dist>tol||dist>bd2)continue;
          bd2=dist;bestE={en,px,py};
        }
        if(!bestE||bd2>bd)continue;
        best={feat:f,tag:'SIDE',x:+bestE.px.toFixed(3),y:+bestE.py.toFixed(3),edge:bestE.en.id,h:+zl.toFixed(3)};
        bd=bd2;
      }
    }catch(e){}
  }
  return best;
}
function chainPolygon(chain,pts){
  // Chaîne d'esquisse → polygone 2D approximé (lignes + arcs discrétisés)
  try{
    const ring=[];
    if(!chain||!chain.length)return null;
    const sk=doc.sketches.find(s=>chain[0]&&chain[0].from&&pts[chain[0].from])?null:null;
    void sk;
    for(let i=0;i<chain.length;i++){
      const st=chain[i],ed=st.ed;
      if(ed.kind==='line'){
        const q=pts[(ed.a===st.from)?ed.b:ed.a];if(!q)continue;
        ring.push([q.x,q.y]);
        if(i===0){const a=pts[st.from];if(a)ring.unshift([a.x,a.y]);}
      }else if(ed.kind==='arc'){
        const a=ed.e,C=pts[a.pc];if(!C)return null;
        const an=arcAngles({points:pts},a);if(!an)return null;
        const fwd=(ed.a===st.from);
        let a1=fwd?an.a1:an.a2,a2=fwd?an.a2:an.a1;
        let dd=a2-a1;const TAU=Math.PI*2;dd=((dd%TAU)+TAU)%TAU;if(dd<1e-9)dd=TAU;
        const n=Math.max(8,Math.ceil(dd/TAU*48));
        for(let k=1;k<=n;k++){const t=a1+dd*k/n;ring.push([C.x+a.r*Math.cos(t),C.y+a.r*Math.sin(t)]);}
        if(i===0){const a0=pts[st.from];if(a0)ring.unshift([a0.x,a0.y]);}
      }else if(ed.kind==='spline'){
        const pl=skEdgePoly(ed,st.from);for(let k=(i===0?0:1);k<pl.length;k++)ring.push([pl[k][0],pl[k][1]]);
      }
    }
    return ring;
  }catch(e){return null;}
}
function resolveSketchHost(sk){
  // Replace l'origine d'une esquisse posée sur face à partir de son host (antériorité).
  //  · TOP/BOTTOM : translation le long de la normale porteuse (suivi d'épaisseur) — inchangé.
  //  · SIDE : glisse (x,y) sur l'arête footprint VIVANTE (profil qui bouge → la face suit) et
  //    clamp h à la course [min(0,d),max(0,d)] (épaisseur réduite → la poche reste sur la face).
  // Retourne true si déplacée.
  if(!sk||!sk.host||!sk.host.feat)return false;
  const hf=doc.features.find(f=>f.id===sk.host.feat);if(!hf)return false;
  const hs=doc.sketches.find(s=>s.id===hf.sketchId);if(!hs)return false;
  const B=sketchBasis(hs);
  const spH=extrudeSpan(hf);
  if(spH.unres)return false; // étendue « à travers tout » non mesurable (aucun solide) : origine inchangée
  const nx=B.n.x,ny=B.n.y,nz=B.n.z;
  const ox=B.o.x,oy=B.o.y,oz=B.o.z;
  const ux=B.u.x,uy=B.u.y,uz=B.u.z,vx=B.v.x,vy=B.v.y,vz=B.v.z;
  const x=sk.host.x||0,y=sk.host.y||0,tag=sk.host.tag||'TOP';
  let nx2,ny2,nz2;
  if(tag==='SIDE'){
    // glissement sur l'arête porteuse (si elle existe encore) — sinon coords figées (repli)
    let x2=x,y2=y;
    const en=hs.entities&&hs.entities.find(e=>e.id===sk.host.edge&&e.t==='line');
    if(en&&hs.points[en.p1]&&hs.points[en.p2]){
      const a=hs.points[en.p1],b=hs.points[en.p2];
      const ex=b.x-a.x,ey=b.y-a.y,L2=ex*ex+ey*ey;
      if(L2>1e-12){const t=((x-a.x)*ex+(y-a.y)*ey)/L2;x2=+(a.x+ex*t).toFixed(3);y2=+(a.y+ey*t).toFixed(3);}
    }
    let h=(sk.host.h!=null&&isFinite(sk.host.h))?sk.host.h:0;
    const lo=spH.lo,hi=spH.hi;
    if(h<lo)h=lo;else if(h>hi)h=hi; // suit le raccourcissement (non destructif : h d'origine inchangé)
    nx2=ox+nx*h+ux*x2+vx*y2;
    ny2=oy+ny*h+uy*x2+vy*y2;
    nz2=oz+nz*h+uz*x2+vz*y2;
  }else{
    let baseD=(tag==='TOP')?spH.hi:spH.lo;
    // déplacements de cette face : l'esquisse suit leur distance (paramètre compris)
    (sk.host.mv||[]).forEach(m=>{
      const mf=doc.features.find(q=>q.id===m.id);
      if(mf&&mf.type==='xmove'&&mf.visible!==false)baseD+=(+mf.dist||0)*(m.s||1);
    });
    nx2=ox+nx*baseD+ux*x+vx*y;
    ny2=oy+ny*baseD+uy*x+vy*y;
    nz2=oz+nz*baseD+uz*x+vz*y;
  }
  if(Math.hypot(nx2-sk.origin[0],ny2-sk.origin[1],nz2-sk.origin[2])<1e-6)return false;
  sk.origin[0]=+nx2.toFixed(3);sk.origin[1]=+ny2.toFixed(3);sk.origin[2]=+nz2.toFixed(3);
  // normal/axes de la porteuse : restent ceux de la face (host ne tourne pas en prisme droit)
  return true;
}
function reanchorSketchHost(sk){
  // Hôte PÉRIMÉ : la fonction porteuse a été supprimée/remplacée et sk.host.feat ne
  // désigne plus rien → l'esquisse restait figée (perçage « comme avant » après un
  // déplacement de face). On retrouve la face VIVANTE la plus proche, puis on réécrit
  // sk.host pour que resolveSketchHost la fasse de nouveau suivre le solide.
  if(!sk||sk.plane!=='FACE')return false;
  if(sk.host&&sk.host.feat&&doc.features.some(f=>f.id===sk.host.feat))return false; // hôte vivant
  if(!sk.axN)return false;
  const name=(sk.host&&sk.host.name)||null;
  const nv=new THREE.Vector3(+sk.axN[0]||0,+sk.axN[1]||0,+sk.axN[2]||0);
  if(!(nv.lengthSq()>1e-6))return false;
  nv.normalize();
  const set=h=>{
    sk.host=hostFields(h,name||entName('face'));
    return true;
  };
  const lim=skHostLimit(sk);
  const tryPt=(p,tol,l)=>{try{return findHostForFace(new THREE.Vector3(p[0],p[1],p[2]),nv.clone(),tol,l);}catch(e){return null;}};
  // 1) l'ORIGINE d'abord : x/y/h sont ceux de l'origine → la position de l'esquisse est
  //    conservée (l'arête projetée ne sert qu'en secours, ses points pouvant l'avoir quittée).
  //    Les faces d'avant l'esquisse d'abord ; une face d'après seulement si rien d'autre (⚠ de l'arbre).
  if(sk.origin&&isFinite(sk.origin[0])&&isFinite(sk.origin[1])&&isFinite(sk.origin[2])){
    if(lim>=0)for(const tl of [1.0,5.0]){const h=tryPt(sk.origin,tl,lim);if(h&&h.feat)return set(h);}
    for(const tl of [1.0,5.0]){const h=tryPt(sk.origin,tl);if(h&&h.feat)return set(h);}
  }
  // 2) sinon les arêtes projetées (srcMid) : on garde l'hôte le plus fréquent.
  const tally=new Map();
  for(const en of (sk.entities||[])){
    if(!(en.proj&&en.srcMid&&isFinite(en.srcMid[0])&&isFinite(en.srcMid[1])&&isFinite(en.srcMid[2])))continue;
    for(const tl of [1.0,5.0]){
      const h=tryPt(en.srcMid,tl);if(!h||!h.feat)continue;
      const key=h.feat.id+'|'+h.tag+'|'+(h.edge||'');
      const t=tally.get(key)||{n:0,h:h};t.n++;tally.set(key,t);
      break;
    }
  }
  let best=null,bn=0;
  for(const t of tally.values())if(t.n>bn){bn=t.n;best=t.h;}
  return best?set(best):false;
}
const HOTE_EXACT=0.002; // mm : la face porteuse est DANS le plan cliqué (aux arrondis du maillage près)
function findHostOnPlane(origin,n,pts,lim){
  // V1.3.41 (MERLIN-45-001, Fred 03/12 : « le solide est décalé de 0.05 ») : la face exacte d'abord,
  // à l'origine puis sous les autres points ; la tolérance de 1 mm seulement si aucune ne convient.
  // Avant, un fond de découpe de 0,05 qui ne passait pas sous l'origine laissait le dessus d'origine,
  // 0,05 plus haut, devenir porteur : l'esquisse y était replacée et l'extrusion partait de là.
  const o=[origin.x,origin.y,origin.z];
  let h=null;try{h=findHostForFace(origin,n,HOTE_EXACT,lim);}catch(e){}
  if(!h)try{h=hostViaPoints(o,n,pts,lim,HOTE_EXACT);}catch(e){}
  if(!h)try{h=findHostForFace(origin,n,undefined,lim);}catch(e){}
  if(!h)try{h=hostViaPoints(o,n,pts,lim);}catch(e){}
  return h||null;
}
function hostViaPoints(origin,n,pts,lim,tol){
  // V0.30.3 : face porteuse trouvée par d'autres points de l'esquisse quand l'ORIGINE n'est pas
  // dessus (origine = repère global projeté : îlot plus haut que le fond de rainure visé). x/y
  // réexprimés depuis l'origine dans le repère de la porteuse → resolveSketchHost la garde en place.
  for(const p of pts){
    let h=null;try{h=findHostForFace(p,n,tol,lim);}catch(e){}
    if(!h||!h.feat||h.tag==='SIDE')continue;
    const hs=doc.sketches.find(s=>s.id===h.feat.sketchId);if(!hs)continue;
    const B=sketchBasis(hs),d=new THREE.Vector3(origin[0]-B.o.x,origin[1]-B.o.y,origin[2]-B.o.z);
    const r={feat:h.feat,tag:h.tag,x:+d.dot(B.u).toFixed(3),y:+d.dot(B.v).toFixed(3)};
    if(h.mv)r.mv=h.mv;
    return r;
  }
  return null;
}
function sketchPts3(sk){
  // points des entités dessinées (hors construction) en 3D, dans le plan de l'esquisse
  const B=sketchBasis(sk),out=[],seen=new Set();
  (sk.entities||[]).forEach(e=>{if(!e||e.construction||e.proj)return;[e.p1,e.p2,e.pc,e.p].forEach(id=>{const q=id&&!seen.has(id)&&sk.points[id];if(!q)return;seen.add(id);
    out.push(new THREE.Vector3(B.o.x+B.u.x*q.x+B.v.x*q.y,B.o.y+B.u.y*q.x+B.v.y*q.y,B.o.z+B.u.z*q.x+B.v.z*q.y));});});
  return out;
}
function resolveAllSketchHosts(){
  // Appelé en tête de chaque rebuild : matérialise toutes les esquisses sur faces.
  let ch=false;
  // Hôte créé APRÈS l'esquisse (Barquette : Esquisse 4 sur le flanc d'un renfort qui dépend de la
  // pièce, donc d'elle) : boucle, l'esquisse ne suit plus. S'il existe une face d'avant au même
  // endroit, elle reprend sa place ; rien ne bouge. Sinon on ne touche à rien (⚠ de l'arbre).
  for(const sk of (doc.sketches||[])){
    if(sk.plane!=='FACE'||!sk.host||!sk.host.feat||!sk.axN||!sk.origin)continue;
    const lim=skHostLimit(sk);if(lim<0)continue;
    const hi=doc.features.findIndex(f=>f.id===sk.host.feat);
    if(hi<lim)continue; // vivant et antérieur, ou périmé (réancrage plus bas)
    let h=null;
    try{h=findHostForFace(new THREE.Vector3(sk.origin[0],sk.origin[1],sk.origin[2]),new THREE.Vector3(sk.axN[0],sk.axN[1],sk.axN[2]).normalize(),1.0,lim);}catch(e){}
    if(h&&h.feat){sk.host=hostFields(h,sk.host.name||entName('face'));ch=true;}
  }
  for(let pass=0;pass<3;pass++){
    let any=false;
    for(const sk of (doc.sketches||[])){
      if(sk.plane==='FACE'&&sk.host&&sk.host.feat){if(resolveSketchHost(sk))any=true;}
    }
    if(!any)break;ch=ch||any;
  }
  // hôtes PÉRIMÉS : la fonction porteuse n'existe plus → réancrage sur la face vivante
  for(const sk of (doc.sketches||[])){
    if(sk.plane!=='FACE'||!sk.host||!sk.host.feat)continue; // sans hôte : migration plus bas
    if(doc.features.some(f=>f.id===sk.host.feat))continue;  // hôte vivant : rien à faire
    if(reanchorSketchHost(sk))ch=true;
  }
  // l'hôte réancré vient d'être écrit : matérialise tout de suite les origines
  for(let pass=0;pass<3;pass++){
    let any=false;
    for(const sk of (doc.sketches||[])){
      if(sk.plane==='FACE'&&sk.host&&sk.host.feat){if(resolveSketchHost(sk))any=true;}
    }
    if(!any)break;ch=ch||any;
  }
  // migration : héritage de noms manquants (documents antérieurs au nommage)
  for(const sk of (doc.sketches||[])){
    if(sk.plane==='FACE'&&sk.host&&sk.host.feat&&!sk.host.name){sk.host.name=entName('face');ch=true;}
  }
  // migration : anciennes esquisses FACE sans host (origines à 20mm figées) → infère
  for(const sk of (doc.sketches||[])){
    if(sk.plane!=='FACE'||sk.host||sk.planFige)continue; // planFige : lien coupé à la demande (50-esquisse-97)
    if(!sk.origin||!isFinite(sk.origin[0]))continue;
    if(!sk.axN)continue;
    const pt=new THREE.Vector3(sk.origin[0],sk.origin[1],sk.origin[2]);
    const n=new THREE.Vector3(sk.axN[0],sk.axN[1],sk.axN[2]).normalize();
    const lim=skHostLimit(sk);
    let P3=[];try{P3=sketchPts3(sk);}catch(e){}
    const h=findHostOnPlane(pt,n,P3,lim);
    if(h){sk.host=hostFields(h,entName('face'));ch=true;}
  }
  return ch;
}
function basisOnFace(nw,refU){
  // (u,v) dans le plan de normale nw ; u = refU projeté (alignement repère parent → projections symétriques)
  const n=nw.clone().normalize();
  let u=refU?refU.clone().addScaledVector(n,-n.dot(refU)):null;
  if(!u||u.lengthSq()<1e-8){
    u=new THREE.Vector3(1,0,0);u.addScaledVector(n,-n.dot(u));
    if(u.lengthSq()<1e-8){u=new THREE.Vector3(0,1,0);u.addScaledVector(n,-n.dot(u));}
  }
  u.normalize();
  const v=new THREE.Vector3().crossVectors(n,u).normalize();
  return{u,v,n};
}
function faceRefU(n){
  // U de la dernière esquisse parallèle (parent de la face), sinon X global
  for(let i=doc.sketches.length-1;i>=0;i--){
    const sk=doc.sketches[i];let nn=null,uu=null;
    if(sk.axN&&sk.axU){nn=new THREE.Vector3(sk.axN[0],sk.axN[1],sk.axN[2]);uu=new THREE.Vector3(sk.axU[0],sk.axU[1],sk.axU[2]);}
    else if(sk.plane&&sk.plane!=='FACE'){const b=planeBasis(sk.plane,null);nn=b.n;uu=b.u;}
    if(nn&&uu&&Math.abs(Math.abs(nn.dot(n))-1)<1e-3)return uu;
  }
  return new THREE.Vector3(1,0,0);
}
function faceCentroid(mesh,fi){
  // Centroïde surfacique de la face cliquée (déterministe par face : même face → même point,
  // même si le clic varie, même si le centroïde surplombe un trou). Null si illisible.
  try{
    mesh.updateMatrixWorld(true);
    const g=mesh.geometry;if(!g||!g.attributes.position)return null;
    const pos=g.attributes.position,idx=g.index;
    let tris=null;
    try{
      const groups=g.userData.occGroups||[];
      const gr=(fi!==undefined&&fi!==null)?groups.find(gr=>fi>=gr.start&&fi<gr.start+gr.count):null;
      if(gr){tris=[];for(let t=gr.start;t<gr.start+gr.count;t++)tris.push(t);}
    }catch(e){}
    if(!tris){
      try{
        const grown=(typeof growTris==='function')?growTris(mesh,fi):null;
        if(grown&&grown.length)tris=grown.slice();
      }catch(e){}
    }
    if(!tris||!tris.length){
      if(fi===undefined||fi===null)return null;
      tris=[fi]; // dernier recours : le triangle cliqué
    }
    const A=new THREE.Vector3(),B=new THREE.Vector3(),C=new THREE.Vector3();
    let sx=0,sy=0,sz=0,sa=0;
    for(const t of tris){
      const ia=idx?idx.getX(3*t):3*t,ib=idx?idx.getX(3*t+1):3*t+1,ic=idx?idx.getX(3*t+2):3*t+2;
      if(ia<0||ib<0||ic<0||ia>=pos.count||ib>=pos.count||ic>=pos.count)continue;
      A.fromBufferAttribute(pos,ia).applyMatrix4(mesh.matrixWorld);
      B.fromBufferAttribute(pos,ib).applyMatrix4(mesh.matrixWorld);
      C.fromBufferAttribute(pos,ic).applyMatrix4(mesh.matrixWorld);
      const e1x=B.x-A.x,e1y=B.y-A.y,e1z=B.z-A.z,e2x=C.x-A.x,e2y=C.y-A.y,e2z=C.z-A.z;
      const cx=e1y*e2z-e1z*e2y,cy=e1z*e2x-e1x*e2z,cz=e1x*e2y-e1y*e2x;
      const ar=Math.hypot(cx,cy,cz)/2;
      if(!(ar>1e-12))continue;
      sx+=(A.x+B.x+C.x)/3*ar;sy+=(A.y+B.y+C.y)/3*ar;sz+=(A.z+B.z+C.z)/3*ar;sa+=ar;
    }
    if(!(sa>1e-12))return null;
    return new THREE.Vector3(sx/sa,sy/sa,sz/sa);
  }catch(e){return null;}
}
function faceSketchOrigin(mesh,n,pt,fi){
  // Règle stable (24m corrigée) : origine GLOBALE projetée si elle tombe sur la face ;
  // sinon origines d'esquisses ; sinon CENTROÏDE DE LA FACE (déterministe par face).
  // Le point de clic n'est plus utilisé qu'en ultime recours (illisible) : fini l'aléatoire.
  const d0=n.dot(pt);
  const project=o=>o.clone().addScaledVector(n,-(n.dot(o)-d0));
  const onFace=p=>{
    try{
      mesh.updateMatrixWorld(true);
      const from=p.clone().addScaledVector(n,1);
      const rc=new THREE.Raycaster(from,n.clone().negate(),0.01,3);
      const hits=rc.intersectObject(mesh,true);
      if(!hits.length)return false;
      return hits[0].distance<2.5&&hits[0].point.distanceTo(p)<0.75;
    }catch(e){return false;}
  };
  const cands=[new THREE.Vector3(0,0,0)];
  for(let i=doc.sketches.length-1;i>=0;i--){
    const sk=doc.sketches[i];
    if(sk.origin&&isFinite(sk.origin[0]))cands.push(new THREE.Vector3(sk.origin[0],sk.origin[1],sk.origin[2]));
  }
  for(const c of cands){const p=project(c);if(onFace(p))return p;}
  const fc=faceCentroid(mesh,fi);
  if(fc){
    // ramène sur le plan (le centroïde peut flotter hors plan sur face courbe) : reste déterministe
    return fc.addScaledVector(n,-(n.dot(fc)-d0));
  }
  return pt.clone();
}
/* ----- plans d'origine 3D : un quad semi-transparent par plan, couleur dédiée + étiquette ----- */
function makePlaneLabel(text,css){
  const c=document.createElement('canvas');c.width=256;c.height=128;
  const x=c.getContext('2d');x.font='700 64px sans-serif';x.textAlign='center';x.textBaseline='middle';
  x.lineWidth=10;x.strokeStyle='rgba(0,0,0,.85)';x.strokeText(text,128,64);x.fillStyle=css;x.fillText(text,128,64);
  const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthTest:false}));
  s.scale.set(30,15,1);s.raycast=()=>{};return s;
}
function buildOriginPlanes(){
  // 2026-10-16-020 : les grands plans d'origine (quads de 120 mm) sont remplacés par les
  // 3 petits plans du repère pièce (src/11-repere.js) — mêmes clés, même œil dans l'arbre.
  try{Object.assign(originMeshes,axHelper.userData.planes);}catch(e){}
  updateOriginPlanes();
}
function updateOriginPlanes(){
  Object.keys(originMeshes).forEach(p=>{
    const m=originMeshes[p];if(!m)return;
    m.visible=originVis[p]!==false;
  });
  try{triadPaint(axHelper);}catch(e){}
}
function pickPlane(e){
  const keys=Object.keys(originMeshes).filter(p=>originVis[p]!==false);
  if(!keys.length)return null;
  const r=renderer.domElement.getBoundingClientRect();
  const ndc=new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1);
  rayc.setFromCamera(ndc,camera);
  const hits=rayc.intersectObjects(keys.map(k=>originMeshes[k]),false);
  return hits.length?hits[0].object.userData.plane:null;
}
/* V0.96.0 : « pt strictement dans l'anneau » (dedans au pair/impair, à plus de 1 µm du bord) — même
   réponse que pip + distance au bord, mais les bords d'un grand anneau sont rangés par bandes
   horizontales : seuls ceux de la bande du point comptent (lettres d'un texte : anneaux de centaines
   de points, imbrication en O(n²) qui prenait des secondes). */
const SK_RING_IX=new WeakMap();
function skRingIx(rg){
  let ix=SK_RING_IX.get(rg);if(ix)return ix;
  let y0=1e18,y1=-1e18;for(const q of rg){if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1];}
  const n=rg.length,N=Math.max(1,Math.min(256,n>>2)),h=(y1-y0)/N||1,E=1e-6,B=[];for(let k=0;k<N;k++)B.push([]);
  for(let i=0,j=n-1;i<n;j=i++){const a=Math.min(rg[i][1],rg[j][1])-E,b=Math.max(rg[i][1],rg[j][1])+E;
    const k0=Math.max(0,Math.floor((a-y0)/h)),k1=Math.min(N-1,Math.floor((b-y0)/h));for(let k=k0;k<=k1;k++)B[k].push(i);}
  ix={y0,y1,h,N,B};SK_RING_IX.set(rg,ix);return ix;
}
function skRingStrictIn(pt,rg){
  const n=rg.length,px=pt[0],py=pt[1],E=1e-6;
  const seg=(i,j)=>{const a=rg[j],b=rg[i];
    if((px<a[0]-E&&px<b[0]-E)||(px>a[0]+E&&px>b[0]+E)||(py<a[1]-E&&py<b[1]-E)||(py>a[1]+E&&py>b[1]+E))return 1; // boîte du segment loin : pas sur le bord
    const dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy||1e-18;
    let t=((px-a[0])*dx+(py-a[1])*dy)/L2;t=Math.max(0,Math.min(1,t));return Math.hypot(px-(a[0]+t*dx),py-(a[1]+t*dy));};
  let ins=false;
  if(n<48){
    for(let i=0,j=n-1;i<n;j=i++){const xi=rg[i][0],yi=rg[i][1],xj=rg[j][0],yj=rg[j][1];
      if(((yi>py)!==(yj>py))&&(px<(xj-xi)*(py-yi)/(yj-yi)+xi))ins=!ins;}
    if(!ins)return false;
    for(let i=0,j=n-1;i<n;j=i++)if(seg(i,j)<=E)return false;
    return true;
  }
  const ix=skRingIx(rg);if(py<ix.y0-E||py>ix.y1+E)return false;
  const L=ix.B[Math.max(0,Math.min(ix.N-1,Math.floor((py-ix.y0)/ix.h)))];
  for(const i of L){const j=(i+n-1)%n,xi=rg[i][0],yi=rg[i][1],xj=rg[j][0],yj=rg[j][1];
    if(((yi>py)!==(yj>py))&&(px<(xj-xi)*(py-yi)/(yj-yi)+xi))ins=!ins;}
  if(!ins)return false;
  for(const i of L)if(seg(i,(i+n-1)%n)<=E)return false;
  return true;
}
function skRingDistIx(pt,rg){
  // distance exacte de pt au bord d'un grand anneau : bandes voisines d'abord, arrêt dès que les suivantes
  // sont forcément plus loin que le minimum trouvé (même valeur que le parcours complet)
  const n=rg.length,px=pt[0],py=pt[1],ix=skRingIx(rg);
  const k=Math.max(0,Math.min(ix.N-1,Math.floor((py-ix.y0)/ix.h)));
  let m=1e18;
  const seg=i=>{const a=rg[(i+n-1)%n],b=rg[i];
    const gx=px<a[0]&&px<b[0]?Math.min(a[0],b[0])-px:(px>a[0]&&px>b[0]?px-Math.max(a[0],b[0]):0);if(gx>=m)return;
    const gy=py<a[1]&&py<b[1]?Math.min(a[1],b[1])-py:(py>a[1]&&py>b[1]?py-Math.max(a[1],b[1]):0);if(gy>=m)return;
    const dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy||1e-18;
    let t=((px-a[0])*dx+(py-a[1])*dy)/L2;t=Math.max(0,Math.min(1,t));const d=Math.hypot(px-(a[0]+t*dx),py-(a[1]+t*dy));if(d<m)m=d;};
  const out=py<ix.y0?ix.y0-py:(py>ix.y1?py-ix.y1:0);
  for(let r=0;r<ix.N;r++){
    if(Math.max(0,(r-1)*ix.h)+out>m)break;
    if(k-r>=0)ix.B[k-r].forEach(seg);
    if(r&&k+r<ix.N)ix.B[k+r].forEach(seg);
    if(k-r<0&&k+r>=ix.N)break;
  }
  return m;
}
// Trait d'axe (⟲, skToggleAxis) : reste de la construction, SAUF quand ses deux bouts sont posés sur des
// bouts du profil — il ferme alors le contour (profil adossé à son axe) tout en restant l'axe de la révolution.
function skAxeFermeProfil(sk,e){
  if(!sk||!e||!e.axis||e.t!=='line'||e.ref)return false;
  const P=sk.points||{},A=P[e.p1],B=P[e.p2];if(!A||!B)return false;
  const bouts=[];
  (sk.entities||[]).forEach(o=>{
    if(!o||o===e||o.construction||o.ref)return;
    if(o.t==='line')bouts.push(P[o.p1],P[o.p2]);
    else if(o.t==='arc'){const C=P[o.pc],an=(typeof arcAngles==='function')?arcAngles(sk,o):null;
      if(C&&an&&o.r>0)bouts.push({x:C.x+o.r*Math.cos(an.a1),y:C.y+o.r*Math.sin(an.a1)},{x:C.x+o.r*Math.cos(an.a2),y:C.y+o.r*Math.sin(an.a2)});
      else bouts.push(P[o.pa],P[o.pb]);}
    else if(o.t==='spline'&&o.pts&&o.pts.length&&!o.closed)bouts.push(P[o.pts[0]],P[o.pts[o.pts.length-1]]);
  });
  // bout OUVERT du profil (nombre impair de bouts posés là) : un contour déjà fermé, ou un trait normal
  // superposé à l'axe (exemple Axe), ne doit pas recevoir l'axe en double
  const ouvert=Q=>bouts.filter(b=>b&&Math.hypot(b.x-Q.x,b.y-Q.y)<1e-3).length%2===1;
  return ouvert(A)&&ouvert(B);
}
// Hors profil : construction ou référence 3D, sauf le trait d'axe qui ferme le contour.
function skHorsProfil(sk,e){
  if(!e)return true;
  if(e.ref)return true;
  if(!e.construction)return false;
  return !skAxeFermeProfil(sk,e);
}
function skLoopTrace(sk){ // traçage de faces déterministe (demi-arêtes, mur à gauche) + trous
  const P=sk.points||{};
  const TAU=Math.PI*2;
  const normAng=a=>{a%=TAU;if(a<0)a+=TAU;return a;};
  const lines=(sk.entities||[]).filter(e=>e.t==='line'&&!skHorsProfil(sk,e)&&P[e.p1]&&P[e.p2]&&Math.hypot(P[e.p2].x-P[e.p1].x,P[e.p2].y-P[e.p1].y)>1e-9);
  const arcs=(sk.entities||[]).filter(e=>e.t==='arc'&&!e.construction&&P[e.pc]&&P[e.pa]&&P[e.pb]&&e.r>1e-9);
  const circles=(sk.entities||[]).filter(e=>e.t==='circle'&&!e.construction&&P[e.pc]&&e.r>1e-9);
  const pts=Object.assign({},P);
  let tn=0;
  arcs.forEach(a=>{
    const C=P[a.pc],an=arcAngles(sk,a);if(!an)return;
    const pa='__a'+(tn++),pb='__a'+(tn++);
    pts[pa]={x:C.x+a.r*Math.cos(an.a1),y:C.y+a.r*Math.sin(an.a1)};
    pts[pb]={x:C.x+a.r*Math.cos(an.a2),y:C.y+a.r*Math.sin(an.a2)};
    a._t=[pa,pb];
  });
  // 2026-10-29 : splines (50-esquisse-6) — arêtes calculées ici : une spline fermée par points de contrôle
  // a des nœuds virtuels (« __s… », la courbe ne passe par aucun pôle), ajoutés aux points comme ceux des arcs
  // lot 3 : un bout de ligne / d'arc / d'autre spline posé sur la courbe la coupe (jonction en T)
  const splEd=[],splEnds=new Set();
  lines.forEach(l=>{splEnds.add(l.p1);splEnds.add(l.p2);});arcs.forEach(a=>{splEnds.add(a.pa);splEnds.add(a.pb);});
  (sk.entities||[]).forEach(e=>{if(e.t==='spline'&&!e.construction&&e.pts.length){splEnds.add(e.pts[0]);splEnds.add(e.pts[e.pts.length-1]);}});
  (sk.entities||[]).forEach(e=>{if(e.t!=='spline'||e.construction)return;
    skSplineEdges(sk,e,skSplineCutsFor(sk,e,[...splEnds])).forEach(se=>{if(se.virt)Object.keys(se.virt).forEach(k=>{pts[k]={x:se.virt[k][0],y:se.virt[k][1]};});splEd.push([e,se]);});});
  // canonisation : fusionne les noeuds quasi-coincidents (1 µm)
  const canon=new Map(),reps=[];
  Object.keys(pts).forEach(pid=>{
    const p=pts[pid];if(!p){canon.set(pid,pid);return;}
    const f=reps.find(r=>Math.hypot(pts[r].x-p.x,pts[r].y-p.y)<1e-3);
    canon.set(pid,f||(reps.push(pid),pid));
  });
  const Cid=pid=>canon.get(pid)||pid;
  const edges=[];
  const pushEdge=(a,b,e,kind)=>{const ed={a:Cid(a),b:Cid(b),e,kind};edges.push(ed);return edges.length-1;};
  lines.forEach(l=>{const ei=pushEdge(l.p1,l.p2,l,'line');l._ei=ei;});
  arcs.forEach(a=>{if(!a._t)return;const ei=pushEdge(a._t[0],a._t[1],a,'arc');a._ei=ei;});
  // splines : arête exacte (pôles + nœuds) + polyligne ; fermée = 2 moitiés
  const splHE=[];
  splEd.forEach(([e,se])=>{const ei=pushEdge(se.a,se.b,e,'spline');Object.assign(edges[ei],{bs:se.bs,poly:se.poly});splHE.push([ei,se.o,se.i]);});
  const hes=[];
  const addHE=(ei,oAng,iAng)=>{
    const ed=edges[ei],a=hes.length;
    hes.push({from:ed.a,to:ed.b,oAng:normAng(oAng),iAng:normAng(iAng),edge:ei,twin:a+1,used:false});
    hes.push({from:ed.b,to:ed.a,oAng:normAng(iAng+Math.PI),iAng:normAng(oAng+Math.PI),edge:ei,twin:a,used:false});
  };
  lines.forEach(l=>{if(l._ei===undefined)return;const A=pts[Cid(l.p1)],B=pts[Cid(l.p2)];
    const a=Math.atan2(B.y-A.y,B.x-A.x);addHE(l._ei,a,a);});
  arcs.forEach(a=>{
    if(a._ei===undefined)return;const an=arcAngles(sk,a);if(!an)return;
    addHE(a._ei,an.a1+Math.PI/2,an.a2+Math.PI/2);
  });
  splHE.forEach(([ei,o,i])=>addHE(ei,o,i)); // tangentes de départ / d'arrivée de la courbe
  arcs.forEach(a=>{delete a._t;});lines.forEach(l=>{delete l._ei;});
  const out=new Map();
  hes.forEach((h,i)=>{if(!out.has(h.from))out.set(h.from,[]);out.get(h.from).push(i);});
  function succIdx(hi){ // successeur : plus petit virage horaire depuis le retour (mur à gauche)
    const h=hes[hi],lst=out.get(h.to)||[];
    const rev=normAng(h.iAng+Math.PI);
    let best=-1,bestCw=1e9;
    for(const j of lst){
      if(j===h.twin)continue;
      if(hes[j].used)continue;
      const cw=normAng(rev-hes[j].oAng);
      if(cw<bestCw-1e-12){bestCw=cw;best=j;}
    }
    if(best>=0)return best;
    return h.twin; // demi-tour sur éperon (bout ouvert)
  }
  const rawFaces=[];
  hes.forEach((h,i)=>{
    if(h.used)return;
    const startNode=h.from;
    hes[i].used=true;
    const stack=[i],seen=new Set([i]);
    let cur=i,done=false,guard=0;
    while(guard++<10000){
      const nx=succIdx(cur);
      if(nx<0)break;
      cur=nx;
      hes[cur].used=true;
      if(stack.length&&hes[stack[stack.length-1]].twin===cur)stack.pop();
      else stack.push(cur);
      if(hes[cur].to===startNode){done=true;break;} // refermé sur le noeud de départ
      if(seen.has(cur))break; // revisite sans fermer : dégénéré
      seen.add(cur);
    }
    if(done&&stack.length)rawFaces.push(stack);
  });
  function ringOf(steps){
    const ring=[];
    steps.forEach(ci=>{
      const h=hes[ci],ed=edges[h.edge];
      if(ed.kind==='line'){const q=pts[h.to];ring.push([q.x,q.y]);}
      else if(ed.kind==='spline'){const pl=skEdgePoly(ed,h.from);for(let k=1;k<pl.length;k++)ring.push([pl[k][0],pl[k][1]]);}
      else{const a=ed.e,Cc=pts[a.pc],an=arcAngles(sk,a);if(!an||!Cc)return;
        const fwd=(ed.a===h.from);
        // 2026-11-06 : à rebours, l'arc se parcourt en sens horaire (l'anneau prenait le RESTE du cercle : disque fantôme sur un arc creux)
        const sA=fwd?an.a1:an.a2,sens=fwd?1:-1;
        let dd=an.a2-an.a1;dd=((dd%TAU)+TAU)%TAU;if(dd<1e-9)dd=TAU;
        const n2=Math.max(2,Math.ceil(dd/TAU*24));
        for(let k=1;k<=n2;k++){const t=sA+sens*dd*k/n2;ring.push([Cc.x+a.r*Math.cos(t),Cc.y+a.r*Math.sin(t)]);}
      }
    });
    return ring;
  }
  function polyArea(rg){let s=0;for(let i=0;i<rg.length;i++){const a=rg[i],b=rg[(i+1)%rg.length];s+=a[0]*b[1]-b[0]*a[1];}return s/2;}
  function faceSample(steps){
    const h=hes[steps[0]],ed=edges[h.edge];
    if(ed.kind==='line'){const A=pts[h.from],B=pts[h.to];return[(A.x+B.x)/2,(A.y+B.y)/2];}
    if(ed.kind==='spline'){const q=ed.poly[Math.floor(ed.poly.length/2)];return[q[0],q[1]];}
    const a=ed.e,Cc=pts[a.pc],an=arcAngles(sk,a);
    const mid=(an.a1+an.a2)/2;return[Cc.x+a.r*Math.cos(mid),Cc.y+a.r*Math.sin(mid)];
  }
  function pipPt(pt,rg){
    let ins=false;
    for(let i=0,j=rg.length-1;i<rg.length;j=i++){
      const xi=rg[i][0],yi=rg[i][1],xj=rg[j][0],yj=rg[j][1];
      if(((yi>pt[1])!==(yj>pt[1]))&&(pt[0]<(xj-xi)*(pt[1]-yi)/(yj-yi)+xi))ins=!ins;
    }
    return ins;
  }
  function segDist(px,py,ax,ay,bx,by){
    const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1e-18;
    let t=((px-ax)*dx+(py-ay)*dy)/L2;t=Math.max(0,Math.min(1,t));
    return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));
  }
  function ringDist(pt,rg,stop){
    // V0.96.0 : segment dont la boîte est déjà plus loin que le minimum trouvé : sauté (même résultat) ;
    // stop : on s'arrête dès qu'un segment est plus près (test « strictement dedans »)
    let m=1e18;const px=pt[0],py=pt[1];
    for(let i=0;i<rg.length;i++){const a=rg[i],b=rg[(i+1)%rg.length];
      const gx=px<a[0]&&px<b[0]?Math.min(a[0],b[0])-px:(px>a[0]&&px>b[0]?px-Math.max(a[0],b[0]):0);if(gx>=m)continue;
      const gy=py<a[1]&&py<b[1]?Math.min(a[1],b[1])-py:(py>a[1]&&py>b[1]?py-Math.max(a[1],b[1]):0);if(gy>=m)continue;
      const d=segDist(px,py,a[0],a[1],b[0],b[1]);if(d<m){m=d;if(stop!=null&&m<=stop)return m;}}
    return m;
  }
  const strictInRing=skRingStrictIn;
  const faces=[];
  rawFaces.forEach(steps=>{
    const ring=ringOf(steps);
    if(ring.length<3)return;
    const area=polyArea(ring);
    if(Math.abs(area)<1e-6)return; // éperon / dégénéré
    let bx0=1e18,by0=1e18,bx1=-1e18,by1=-1e18;for(const q of ring){if(q[0]<bx0)bx0=q[0];if(q[0]>bx1)bx1=q[0];if(q[1]<by0)by0=q[1];if(q[1]>by1)by1=q[1];}
    faces.push({steps,ring,area,sample:faceSample(steps),parent:-1,depth:0,children:[],bb:[bx0,by0,bx1,by1]});
  });
  // imbrication STRICTE : un jumeau (même anneau) ne peut jamais être parent ; la frontière ne compte pas.
  faces.forEach((f,i)=>{
    let best=-1,bestA=1e18;
    faces.forEach((g,j)=>{
      if(i===j)return;
      if(!(Math.abs(g.area)>Math.abs(f.area)*1.000000001+1e-12))return;
      // V0.96.0 : boîte de f hors de celle de g → pas dedans (texte : des centaines d'anneaux)
      if(f.bb[0]<g.bb[0]-1e-6||f.bb[1]<g.bb[1]-1e-6||f.bb[2]>g.bb[2]+1e-6||f.bb[3]>g.bb[3]+1e-6)return;
      let ok=f.ring.length>0;
      for(const v of f.ring){if(!strictInRing(v,g.ring)){ok=false;break;}}
      // V0.96.0 : à aire égale (un contour et sa jumelle, vue de dehors), la face de MATIÈRE (aire > 0) l'emporte
      // — avant, l'ordre du traçage décidait : trou rattaché à la face infinie, perdu (« A », « B », « 8 » pleins)
      if(ok){const ag=Math.abs(g.area),tie=Math.abs(ag-bestA)<=bestA*1e-7+1e-9; // jumelles : échantillonnées dans les deux sens, aires à 1e-9 près
        if((ag<bestA&&!tie)||(tie&&g.area>0&&best>=0&&faces[best].area<0)){bestA=ag;best=j;}}
    });
    f.parent=best;
  });
  faces.forEach((f,i)=>{if(f.parent>=0)faces[f.parent].children.push(i);});
  faces.forEach((f,i)=>{let d=0,p=f.parent;while(p>=0){d++;p=faces[p].parent;}f.depth=d;});
  const toChain=steps=>steps.map(ci=>({ed:edges[hes[ci].edge],from:hes[ci].from}));
  const ringKey=r=>{let x0=1e18,x1=-1e18,y0=1e18,y1=-1e18;for(const p of r){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1];}
    return r.length+'|'+x0.toFixed(3)+','+y0.toFixed(3)+'|'+x1.toFixed(3)+','+y1.toFixed(3);};
  const solids=[],loops=[];
  const isHoleFace=f=>f.depth%2===1&&f.area<0;
  faces.forEach((f,i)=>{
    if(f.parent<0&&f.area<0)return; // face infinie
    // V0.96.0 : face « vue de dehors » (aire < 0) d'un îlot à profondeur paire : jamais de la matière
    // (lettres « contour » : le petit trou au centre d'un A en contour devenait plein)
    if(f.depth%2===0&&f.area<0)return;
    if(f.depth%2===0){
      const holeIdx=f.children.filter(c=>faces[c].depth%2===1&&faces[c].area<0);
      const seen=new Set(),dedup=[];
      holeIdx.forEach(c=>{const k=ringKey(faces[c].ring);if(!seen.has(k)){seen.add(k);dedup.push(c);}});
      solids.push({chain:toChain(f.steps),holes:dedup.map(c=>toChain(faces[c].steps)),area:f.area,faces:[i,...dedup]});
      loops.push({chain:toChain(f.steps),area:f.area,kind:f.parent<0?'outer':'island'});
      dedup.forEach(c=>loops.push({chain:toChain(faces[c].steps),area:faces[c].area,kind:'hole'}));
      return;
    }
    if(f.area<0)return; // trou déjà rattaché à son solide
    const par=faces[f.parent];
    if(par&&isHoleFace(par)){ // îlot dans un trou : solide propre
      solids.push({chain:toChain(f.steps),holes:[],area:f.area,faces:[i]});
      loops.push({chain:toChain(f.steps),area:f.area,kind:'island'});
    }
    // sinon : jumelle CCW d'un trou -> rejet silencieux
  });
  // cercles complets : trou du solide dont la matière les contient, sinon solide propre
  const circlesOut=[],circleHoles=[];
  circles.forEach(c=>{
    const Cc=P[c.pc],rp=[Cc.x+c.r,Cc.y];
    let best=-1,bestA=1e18;
    faces.forEach((f,j)=>{if(Math.abs(f.area)<bestA&&pipPt(rp,f.ring)&&ringDist(rp,f.ring)>1e-6){bestA=Math.abs(f.area);best=j;}});
    if(best>=0&&faces[best].depth%2===0){
      const si=solids.findIndex(s=>s.faces.includes(best));
      if(si>=0){circleHoles.push({circle:c,solid:si});return;}
    }
    circlesOut.push(c);
  });
  // bouts ouverts : noeuds de degré 1
  const deg=new Map();
  edges.forEach(ed=>{deg.set(ed.a,(deg.get(ed.a)||0)+1);deg.set(ed.b,(deg.get(ed.b)||0)+1);});
  // un bout qui REPose sur un vrai cercle/arc (tangence/coupe épinglée) n'est pas un bout ouvert : raccordé, pas en rouge
  const onCurve=pt=>circles.some(c=>{const C=P[c.pc];return C&&Math.abs(Math.hypot(pt.x-C.x,pt.y-C.y)-c.r)<0.02;})
    ||arcs.some(a=>{const C=P[a.pc];if(!C||Math.abs(Math.hypot(pt.x-C.x,pt.y-C.y)-a.r)>0.02)return false;
      const an=arcAngles(sk,a);return !!an&&angInArc(Math.atan2(pt.y-C.y,pt.x-C.x),an.a1,an.a2);});
  const opens=[];
  deg.forEach((d,pid)=>{if(d===1&&pts[pid]&&!onCurve(pts[pid]))opens.push({x:pts[pid].x,y:pts[pid].y});});
  // faces (anneaux 2D + chaînes) et cercles : matière première des ZONES fermées (70-extrusion-profils)
  const faceList=faces.map(f=>({ring:f.ring,area:f.area,chain:toChain(f.steps)}));
  return{loops,solids,opens,pts,edges,circlesOut,circleHoles,faces:faceList,circles,hasGeom:edges.length>0};
}
function sketchShape(sk,picks){
  // picks : zones choisies de l'extrusion (points intérieurs, 70-extrusion-profils) ; absent = toutes
  const P=sk.points||{};
  const tr=skTracePick(sk,picks);
  const shapes=[];
  const chainToPath=(chain,PV,isHole)=>{
    const path=isHole?new THREE.Path():new THREE.Shape();
    const s0=PV[chain[0].from];path.moveTo(s0.x,s0.y);
    chain.forEach(st=>{
      const ed=st.ed;
      if(ed.kind==='line'){const B=PV[(ed.a===st.from)?ed.b:ed.a];path.lineTo(B.x,B.y);}
      else if(ed.kind==='spline'){const pl=skEdgePoly(ed,st.from);for(let k=1;k<pl.length;k++)path.lineTo(pl[k][0],pl[k][1]);}
      else{const a=ed.e,C=P[a.pc],an=arcAngles(sk,a),fwd=(ed.a===st.from);if(!an||!C)return;
        if(fwd)path.absarc(C.x,C.y,a.r,an.a1,an.a2,false);
        else path.absarc(C.x,C.y,a.r,an.a1,an.a2,true);}
    });
    path.closePath();return path;
  };
  const fullCircle=(e,isHole)=>{
    const C=P[e.pc];if(!C||!(e.r>0))return null;
    if(isHole){const p=new THREE.Path();p.absarc(C.x,C.y,e.r,0,Math.PI*2,true);return p;}
    const p=new THREE.Path();p.absarc(C.x,C.y,e.r,0,Math.PI*2,true);
    const s=new THREE.Shape();s.curves=p.curves;return s;
  };
  tr.solids.forEach(sol=>{
    const shape=sol.circle?fullCircle(sol.circle,false):chainToPath(sol.chain,tr.pts,false); // zone = disque à trous
    if(!shape)return;
    (sol.holes||[]).forEach(h=>shape.holes.push(chainToPath(h,tr.pts,true)));
    tr.circleHoles.filter(c=>c.solid===tr.solids.indexOf(sol)).forEach(c=>{const hp=fullCircle(c.circle,true);if(hp)shape.holes.push(hp);});
    shapes.push(shape);
  });
  tr.circlesOut.forEach(e=>{const s=fullCircle(e,false);if(s)shapes.push(s);});
  if(!shapes.length){
    if(tr.hasGeom)return{shapes:[],open:true,opens:tr.opens};
    return{shapes:[],open:false,opens:[]};
  }
  return{shapes,open:false,opens:tr.opens};
}
