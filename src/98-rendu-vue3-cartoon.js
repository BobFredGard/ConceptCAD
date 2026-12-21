/* Vue 3D « cartoon » (essai, 21/12/2026) : la pièce peinte en aplats (2-3 tons, un reflet blanc), puis
   repassée au feutre — trait épais sur la silhouette et les arêtes vives, épaisseur constante au zoom.
   Deux styles, choisis par Fred : 'feutre' (feutre noir) et 'bd' (bande dessinée, ombre en trame de points) ;
   les thèmes d'interface du même nom (97-interface-themes-cartoon) les choisissent aussi. Seulement dans l'environnement « Actuel » de la vue (les ambiances de rendu
   gardent leurs matières). Le trait : une seconde image de la scène (normales + profondeur) dont on cherche
   les cassures, posée en noir par-dessus l'image normale. */
const TOON_LIST=[['','Aucun'],['feutre','Feutre noir'],['bd','Bande dessinée'],['feutreN','Feutre noir — sombre'],['bdN','Bande dessinée — sombre']];
const TOON_DEF={
  feutre:{fond:'#fdf6e3',trait:[0.07,0.07,0.07],ep:3.6,peint:[1.0,0.62,0.26],tremble:0,motif:0},
  bd:{fond:'#fff7d6',trait:[0.05,0.05,0.05],ep:3.2,peint:[1.0,0.3,0.3],tremble:0,motif:2},
  // versions sombres (Fred : « les mêmes mais en rendu sombre ») : le contour sur le fond est clair — craie, jaune BD —,
  // les arêtes dans la pièce restent au feutre noir
  feutreN:{fond:'#1d1c22',trait:[0.05,0.05,0.05],sil:[0.96,0.92,0.82],ep:3.6,peint:[1.0,0.62,0.26],tremble:0,motif:0},
  bdN:{fond:'#141a30',trait:[0.03,0.03,0.03],sil:[1.0,0.84,0.04],ep:3.2,peint:[1.0,0.3,0.3],tremble:0,motif:2}
};
let toonStyle='';
try{const v=localStorage.getItem('minifusion_cartoon');if(v&&TOON_DEF[v])toonStyle=v;}catch(e){}
try{const c=document.body.getAttribute('data-cartoon');if(c&&TOON_DEF[c])toonStyle=c;}catch(e){} // thème cartoon gardé : la vue le suit dès l'ouverture
const toonS={mats:new Set(),rt:null,quad:null,qsc:null,qcam:null,over:null,bgOn:false};
const TOON_U={uToonM:{value:0},uToonPeint:{value:new THREE.Color()}};
function toonPatch(m){
  if(!m||!m.isMeshStandardMaterial||m.userData.toon||m.userData.vEnv)return;
  m.userData.toon={obc:m.onBeforeCompile,key:m.customProgramCacheKey};
  m.onBeforeCompile=function(sh,r){
    sh.uniforms.uToonM=TOON_U.uToonM;sh.uniforms.uToonPeint=TOON_U.uToonPeint;
    sh.fragmentShader='uniform float uToonM;\nuniform vec3 uToonPeint;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',
      // couleur de la pièce : une pièce grise (couleur CAO par défaut) prend la peinture du style
      'vec3 tB = diffuseColor.rgb; float tL = dot( tB, vec3( 0.333 ) );'+
      'float tSat = max( max( tB.r, tB.g ), tB.b ) - min( min( tB.r, tB.g ), tB.b );'+
      'if( tSat < 0.08 ) tB = pow( uToonPeint, vec3( 2.2 ) ); else tB = max( mix( vec3( tL ), tB, 1.35 ), 0.0 );'+
      'vec3 tN = normalize( normal ); vec3 tLd = normalize( vec3( -0.45, 0.6, 0.75 ) );'+
      'float tD = dot( tN, tLd );'+
      'float tBand = tD > 0.45 ? 1.0 : ( tD > -0.05 ? 0.62 : 0.4 );'+
      'vec3 tC = tB * tBand;'+
      'vec3 tH = normalize( tLd + vec3( 0.0, 0.0, 1.0 ) ); float tS = pow( max( dot( tN, tH ), 0.0 ), 60.0 );'+
      'if( tS > 0.55 ) tC = mix( tC, vec3( 1.0 ), 0.85 );'+
      'vec2 tF = gl_FragCoord.xy;'+
      'if( uToonM > 0.5 && uToonM < 1.5 && tBand < 0.9 ) {'+ // hachures dans l'ombre, plus serrées dans le noir
        'float tP = tBand < 0.5 ? 5.0 : 7.0; float tq = fract( ( tF.x + tF.y ) / tP );'+
        'if( tq < 0.28 ) tC *= 0.55; }'+
      'if( uToonM > 1.5 && tBand < 0.9 ) {'+ // trame de points de BD
        'vec2 tg = mod( tF, 7.0 ) - 3.5; float tR = tBand < 0.5 ? 2.4 : 1.6;'+
        'if( length( tg ) < tR ) tC *= 0.35; }'+
      'outgoingLight = tC + totalEmissiveRadiance;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey=function(){return 'toon1';};
  m.needsUpdate=true;toonS.mats.add(m);
}
function toonUnpatch(m){
  const s=m&&m.userData&&m.userData.toon;if(!s)return;
  m.onBeforeCompile=s.obc;m.customProgramCacheKey=s.key;delete m.userData.toon;m.needsUpdate=true;m.dispose();
}
function toonActive(){
  try{return !!toonStyle&&(typeof vEnv==='undefined'||vEnv==='actuel')&&(typeof vCaoWs!=='function'||vCaoWs());}catch(e){return false;}
}
function toonChoose(k){
  toonStyle=TOON_DEF[k]?k:'';
  try{localStorage.setItem('minifusion_cartoon',toonStyle);}catch(e){}
  const s=document.getElementById('optToon');if(s&&s.value!==toonStyle)s.value=toonStyle;
  try{viewWake();}catch(e){}
}
function toonOff(){
  toonS.mats.forEach(toonUnpatch);toonS.mats.clear();
  if(toonS.bgOn){toonS.bgOn=false;try{mf3D(mfThemeCur());}catch(e){}}
}
function toonTick(RS){ // avant l'image : matières peintes, fond « papier »
  if(!toonActive()){if(toonS.mats.size||toonS.bgOn)toonOff();return;}
  const D=TOON_DEF[toonStyle];
  TOON_U.uToonM.value=D.motif;TOON_U.uToonPeint.value.setRGB(D.peint[0],D.peint[1],D.peint[2]);
  (bodies||[]).forEach(b=>{if(b&&!b.ghost&&b.mesh)toonPatch(b.mesh.material);});
  try{const a=scene.getObjectByName('asmCtx');if(a)a.traverse(o=>{if(o.isMesh)toonPatch(o.material);});}catch(e){}
  try{if(RS&&RS!==scene)RS.traverse(o=>{if(o.isMesh&&o.userData&&o.userData.rd)toonPatch(o.material);});}catch(e){}
  const bg=new THREE.Color(D.fond);
  if(!(RS.background&&RS.background.isColor&&RS.background.equals(bg)))RS.background=bg;
  toonS.bgOn=true;
  // le dessin seul : ni fines arêtes grises de la CAO, ni sol, ni ombre portée (rendus après l'image, toonRender)
  toonS.cache=[];
  [scene.getObjectByName('edgeOverlay'),typeof floorMesh!=='undefined'?floorMesh:null,typeof vEnvS!=='undefined'&&vEnvS?vEnvS.floor:null]
    .forEach(o=>{if(o&&o.visible){o.visible=false;toonS.cache.push(o);}});
}
function toonInit(){
  if(toonS.over)return;
  // normale (vue) + profondeur de chaque pixel ; alpha 0 = fond
  toonS.over=new THREE.ShaderMaterial({side:THREE.DoubleSide,
    vertexShader:'varying vec3 vN; varying float vZ; void main(){ vec4 mv = modelViewMatrix * vec4( position, 1.0 ); vN = normalize( normalMatrix * normal ); vZ = -mv.z; gl_Position = projectionMatrix * mv; }',
    fragmentShader:'varying vec3 vN; varying float vZ; void main(){ vec3 n = normalize( vN ); if( !gl_FrontFacing ) n = -n; gl_FragColor = vec4( n * 0.5 + 0.5, vZ ); }'});
  toonS.quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,
    uniforms:{tND:{value:null},uPx:{value:new THREE.Vector2()},uEp:{value:3},uCol:{value:new THREE.Vector3()},uSil:{value:new THREE.Vector3()},uTr:{value:0}},
    vertexShader:'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
    fragmentShader:[
      'uniform sampler2D tND; uniform vec2 uPx; uniform float uEp; uniform vec3 uCol; uniform vec3 uSil; uniform float uTr; varying vec2 vU;',
      'float h( vec2 p ){ return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }',
      'float nz( vec2 p ){ vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );',
      '  return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + vec2( 1, 1 ) ), f.x ), f.y ); }',
      'float ed( vec2 uv, vec4 c ){ float e = 0.0;',
      '  for( int i = 0; i < 8; i++ ){ float a = float( i ) * 0.7853982; vec4 s = texture2D( tND, uv + vec2( cos( a ), sin( a ) ) * uPx * uEp );',
      '    if( ( c.a > 0.0 ) != ( s.a > 0.0 ) ) { e = 2.0; break; }', // silhouette (sur le fond)
      '    if( c.a > 0.0 ){ float dz = abs( s.a - c.a ) / max( c.a, 1e-3 ); if( dz > 0.04 ) e = max( e, 1.0 );', // bord qui passe devant
      '      vec3 n0 = c.rgb * 2.0 - 1.0, n1 = s.rgb * 2.0 - 1.0; if( dot( n0, n1 ) < 0.82 ) e = max( e, 1.0 ); } } return e; }', // arête vive
      'void main(){ vec2 uv = vU;',
      '  if( uTr > 0.5 ) uv += ( vec2( nz( gl_FragCoord.xy * 0.03 ), nz( gl_FragCoord.yx * 0.03 + 7.0 ) ) - 0.5 ) * uPx * 2.5;', // trait qui tremble un peu
      '  vec4 c = texture2D( tND, uv ); float e = ed( uv, c );',
      '  if( e < 0.5 ) discard; gl_FragColor = vec4( e > 1.5 ? uSil : uCol, 1.0 ); }'].join('\n')}));
  toonS.quad.frustumCulled=false;
  toonS.qsc=new THREE.Scene();toonS.qsc.add(toonS.quad);toonS.qcam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
}
function toonRender(RS){ // après l'image : le trait de feutre
  if(!toonActive())return;
  try{toonTrait(RS);}finally{(toonS.cache||[]).forEach(o=>{o.visible=true;});toonS.cache=null;}
}
function toonTrait(RS){
  toonInit();
  const D=TOON_DEF[toonStyle],sz=renderer.getDrawingBufferSize(new THREE.Vector2());
  if(!toonS.rt||toonS.rt.width!==sz.x||toonS.rt.height!==sz.y){
    if(toonS.rt)toonS.rt.dispose();
    toonS.rt=new THREE.WebGLRenderTarget(sz.x,sz.y,{type:THREE.HalfFloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});
  }
  // seuls les solides : traits, aides, sol, esquisses et transparents cachés
  const hid=[];
  RS.traverse(o=>{if(!o.visible||o===RS)return;
    if(o.isLine||o.isLineSegments||o.isPoints||o.isSprite||(o.userData&&(o.userData.triad||o.userData.noMirror))||o===floorMesh||
      (o.material&&(o.material.isShaderMaterial||o.material.depthTest===false||(o.material.transparent&&o.material.opacity<0.6)))){o.visible=false;hid.push(o);}});
  const bg=RS.background,ca=renderer.getClearAlpha(),cc=renderer.getClearColor(new THREE.Color()),ac=renderer.autoClear;
  RS.background=null;RS.overrideMaterial=toonS.over;
  renderer.setRenderTarget(toonS.rt);renderer.setClearColor(0x000000,0);renderer.clear();renderer.render(RS,camera);
  RS.overrideMaterial=null;RS.background=bg;renderer.setClearColor(cc,ca);
  for(const o of hid)o.visible=true;
  renderer.setRenderTarget(null);
  const U=toonS.quad.material.uniforms,pr=renderer.getPixelRatio();
  U.tND.value=toonS.rt.texture;U.uPx.value.set(1/sz.x,1/sz.y);U.uEp.value=D.ep*pr;U.uCol.value.set(D.trait[0],D.trait[1],D.trait[2]);const S=D.sil||D.trait;U.uSil.value.set(S[0],S[1],S[2]);U.uTr.value=D.tremble;
  renderer.autoClear=false;renderer.render(toonS.qsc,toonS.qcam);renderer.autoClear=ac;
}
(function(){
  // ⚙ Réglages de visualisation : liste « Style cartoon », sous « Environnement »
  try{
    const env=document.getElementById('optEnv'),row0=env&&env.closest('.setRow');
    if(!row0||document.getElementById('optToon'))return;
    const row=document.createElement('div');row.className='setRow';
    const lab=document.createElement('label');lab.textContent='Style cartoon ';
    const s=document.createElement('select');s.id='optToon';
    s.title='Pièce peinte en aplats puis repassée au feutre : feutre noir, ou bande dessinée (ombre en trame de points), sur fond clair ou sombre — environnement « Actuel »';
    TOON_LIST.forEach(([k,t])=>{const o=document.createElement('option');o.value=k;o.textContent=t;if(k===toonStyle)o.selected=true;s.appendChild(o);});
    s.onchange=()=>toonChoose(s.value);
    lab.appendChild(s);row.appendChild(lab);
    row0.parentNode.insertBefore(row,row0.nextSibling);
  }catch(e){}
})();
