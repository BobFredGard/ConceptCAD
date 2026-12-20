/* ---------- atelier RENDU : « Vitrine » et « Exporter pour le web » (V1.23.0) ----------
   Vitrine : réglages d'une vue de catalogue en un clic (ambiance et tons « Vitrine »), et retour aux réglages d'avant.
   Exporter pour le web : UNE page HTML autonome (three et OrbitControls compris, aucun appel extérieur) qui ne
   montre que la pièce, ses matières et les réglages de l'atelier : ambiance, lampe, exposition, tons, fond, ombre,
   focale, direction de vue. Elle se pose dans un site par une balise <iframe>.
   - Maillages : ceux de l'atelier (rd.group), sommets soudés, positions sur 16 bits dans la boîte de chaque maillage,
     normales octaédriques 12 bits, écarts successifs, gzip, base64 — environ 5 octets par triangle. Un maillage posé
     plusieurs fois (vis d'un assemblage) n'est écrit qu'une fois.
   - Matières : lues sur celles de l'atelier (rdMaterial) ; les reliefs et patines reprennent relShader. Verres
     approchés par une transparence (la transmission demande une passe de plus à chaque image).
   - Le code de la page (rwVue) est une vraie fonction de ce fichier, recopiée telle quelle dans la page : elle ne
     peut se servir que de THREE et des morceaux que rwPage joint.
   - Aucun nom de corps, chemin ni dimension nominale dans la page : seulement le titre et les triangles. */
// V1.23.1 : lumière, fond en halo et grande ombre floue de la page « Renault 4L » que Fred a retenue
const RW_VITRINE={amb:'vitrine',envRot:0,envInt:0.8,lum:0.35,douceur:6,ev:-0.2,tons:'neutre',fond:'halo',fc1:'#f6f7f8',fc2:'#c3c7ce',
  solOn:false,solCol:'',support:'',miroir:false,ombreOn:true,ombre:0.2,contact:0.85,aretes:'non',ouv:0,map:0,pHalo:0,pVig:0,pGrain:0,pCon:0,pSat:0,pTemp:0};
// V1.23.1 (Fred : « Avoir le choix des 2 ») : la même, brillante — panneaux étroits et vifs, sol qui reflète la pièce
const RW_VITRINES={vitrine:RW_VITRINE,vitrineR:Object.assign({},RW_VITRINE,{amb:'vitrineR',envInt:1,lum:0.35,ev:-0.9,fond:'degrade',fc1:'#f2f3f5',solOn:true,contact:0.4,douceur:4,miroir:true,ombre:0.35})};
const RW_FOCALE=45;
function rwVitrine(k){ // k : 'vitrine' ou 'vitrineR' ; sans k : Vitrine, ou retour à ceux d'avant, gardés avec les autres (st.avant) : fermer l'atelier ou la page ne les perd pas
  if(!rd||rd.busy)return;
  const st=rd.st,av=st.avant,o=av&&!k?av:Object.assign({},RW_VITRINES[k]||RW_VITRINE,{focale:RW_FOCALE});
  if(av){if(!k)delete st.avant;} // de l'une à l'autre : les réglages d'avant restent gardés
  else{st.avant={};Object.keys(o).forEach(k=>{st.avant[k]=st[k];});}
  const f=o.focale,r=Object.assign({},o);delete r.focale;
  rdSetFocale(f);Object.assign(st,r);
  rdBuildEdges();rdRefresh('env');rdPanel();
}
function rwAvant(st){ // à l'ouverture : une autre pièce a ramené son environnement (VENV_DOC_KEYS) → le reste revient aussi
  if(st.avant&&!RW_VITRINES[st.amb]){Object.keys(st.avant).forEach(k=>{if(!VENV_DOC_KEYS.includes(k))st[k]=st.avant[k];});delete st.avant;}
  return st;
}
/* ── maillages ── */
function rwGeo(g){
  // BufferGeometry → {t: en-tête, o: octets} ; sommets identiques réunis, triangles aplatis par l'arrondi ôtés
  const P=g.attributes.position,N=g.attributes.normal,I=g.index,C=g.attributes.color,U=g.attributes.aUse,n=I?I.count:P.count;
  let a=[Infinity,Infinity,Infinity],b=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<P.count;i++){const v=[P.getX(i),P.getY(i),P.getZ(i)];for(let k=0;k<3;k++){if(v[k]<a[k])a[k]=v[k];if(v[k]>b[k])b[k]=v[k];}}
  const q=Math.max(b[0]-a[0],b[1]-a[1],b[2]-a[2])/65535||1e-6,map=new Map(),V=[],T=[],na=5+(C?3:0)+(U?2:0),o8=x=>Math.round(Math.max(0,Math.min(1,x))*255);
  for(let k=0;k+2<n;k+=3){
    const t=[];
    for(let j=0;j<3;j++){
      const i=I?I.getX(k+j):k+j;
      let x=N?N.getX(i):0,y=N?N.getY(i):0;const z=N?N.getZ(i):1,s=Math.abs(x)+Math.abs(y)+Math.abs(z)||1;x/=s;y/=s;
      if(z<0){const w=(1-Math.abs(y))*(x>=0?1:-1);y=(1-Math.abs(x))*(y>=0?1:-1);x=w;}
      const w=[Math.round((P.getX(i)-a[0])/q),Math.round((P.getY(i)-a[1])/q),Math.round((P.getZ(i)-a[2])/q),Math.round(x*2047),Math.round(y*2047)];
      if(C)w.push(o8(C.getX(i)),o8(C.getY(i)),o8(C.getZ(i)));
      if(U)w.push(o8(U.getX(i)),o8(U.getY(i)));
      const c=w.join();let id=map.get(c);
      if(id===undefined){id=V.length/na;map.set(c,id);for(const e of w)V.push(e);}
      t.push(id);
    }
    if(t[0]!==t[1]&&t[1]!==t[2]&&t[0]!==t[2])T.push(t[0],t[1],t[2]);
  }
  const nv=V.length/na,m=V.length+T.length,O=new Uint8Array(m*3);let w=0;
  const put=d=>{const z=((d<<1)^(d>>31))>>>0;if(z>16777215)throw new Error('maillage trop lourd pour une page web');O[w]=z&255;O[m+w]=(z>>8)&255;O[2*m+w]=z>>16;w++;};
  for(let c=0;c<na;c++){let p=0;for(let i=0;i<nv;i++){const x=V[i*na+c];put(x-p);p=x;}}
  let p=0;for(let i=0;i<T.length;i++){put(T[i]-p);p=T[i];}
  return {t:{o:a,q,v:nv,f:T.length,c:C?1:0,u:U?1:0},o:O};
}
function rwMat(m){ // matière de l'atelier → champs utiles
  const U=m.userData&&m.userData.rel,r=x=>+(+x).toFixed(4),o={c:[r(m.color.r),r(m.color.g),r(m.color.b)],m:r(m.metalness),r:r(m.roughness),e:r(m.envMapIntensity)};
  if(m.clearcoat){o.cc=r(m.clearcoat);o.cr=r(m.clearcoatRoughness);}
  if(m.sheen){o.sh=r(m.sheen);o.sr=r(m.sheenRoughness);o.sc=[r(m.sheenColor.r),r(m.sheenColor.g),r(m.sheenColor.b)];}
  if(m.iridescence){o.ir=r(m.iridescence);o.io=r(m.iridescenceIOR);o.it=m.iridescenceThicknessRange.slice();}
  if(m.transmission){const a=m.attenuationColor;o.t=r(m.transmission);o.c=[r(a.r),r(a.g),r(a.b)];}
  if(m.vertexColors)o.vc=1;
  if(U){o.U={};Object.keys(U).forEach(k=>{const v=U[k].value;o.U[k]=v&&v.isVector3?[v.x,v.y,v.z]:v;});o.D=Object.keys(m.defines||{}).filter(k=>/^SURF_/.test(k));}
  return o;
}
async function rwModele(dire){ // pièce de l'atelier → {blob gzip, tris}
  const G=[],M=[],P=[],O=[],vuG=new Map(),vuM=new Map();let tris=0;
  const L=rd.group.children;
  for(let i=0;i<L.length;i++){
    const o=L[i],src=rd.srcs[i],kg=(src?src.mesh.geometry.uuid:o.geometry.uuid)+(o.geometry.attributes.aUse?'u':'');
    let g=vuG.get(kg);
    if(g===undefined){const x=rwGeo(o.geometry);g=G.length;vuG.set(kg,g);G.push(x.t);O.push(x.o);}
    const mt=rwMat(o.material),km=JSON.stringify(mt);let m=vuM.get(km);
    if(m===undefined){m=M.length;vuM.set(km,m);M.push(mt);}
    P.push({g,m,x:o.matrix.elements.map(e=>+e.toFixed(6))});tris+=G[g].f/3;
    if(dire&&i%4===3){dire('Préparation : '+Math.round(100*(i+1)/L.length)+' %');await new Promise(r=>setTimeout(r,0));}
  }
  if(!tris)throw new Error('rien à montrer');
  const h=new TextEncoder().encode(JSON.stringify({G,M,P})),n=new Uint8Array(4);new DataView(n.buffer).setUint32(0,h.length,true);
  const blob=await new Response(new Blob([n,h].concat(O)).stream().pipeThrough(new CompressionStream('gzip'))).blob();
  return {blob,tris};
}
/* ── réglages de l'atelier → page ── */
function rwReglages(){
  const st=rd.st,d=rd.cam.position.clone().sub(rd.ctl.target).normalize();
  return {amb:st.amb==='hdri'?'clair':st.amb,rot:st.envRot,lum:st.lum*(st.amb==='noir'?0.6:1.4)*Math.PI,expo:Math.pow(2,st.ev),tons:st.tons,
    fond:st.fond==='transparent'?'transparent':st.fond==='uni'?st.fc1:st.fond==='halo'?'radial-gradient(ellipse at 50% 35%,'+st.fc1+','+st.fc2+')':'linear-gradient('+st.fc1+','+st.fc2+')',
    ombre:st.ombreOn?+st.ombre:0,contact:st.contact>0?+st.contact:null,flou:+st.douceur,fov:rdFov(st.focale),dir:[d.x,d.y,d.z]};
}
/* ── la page : fonction recopiée telle quelle (THREE, relShader, rdEnvDesc et rdEnvScene joints par rwPage) ── */
async function rwVue(C){
  const mot=document.getElementById('mot'),toile=document.getElementById('vue'),opt=new URLSearchParams(location.search);
  let minuteur=0;
  const dire=(t,ms)=>{mot.textContent=t;mot.classList.remove('cache');clearTimeout(minuteur);if(ms)minuteur=setTimeout(()=>mot.classList.add('cache'),ms);};
  try{
    document.documentElement.style.background=opt.get('fond')==='transparent'?'transparent':C.fond;
    // modèle
    const src=document.getElementById('modele'),bin=atob(src.textContent.trim()),oct=new Uint8Array(bin.length);
    for(let i=0;i<bin.length;i++)oct[i]=bin.charCodeAt(i);
    src.remove();
    const B=new Uint8Array(await new Response(new Blob([oct]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
    const nt=new DataView(B.buffer).getUint32(0,true),T=JSON.parse(new TextDecoder().decode(B.subarray(4,4+nt)));
    let R;
    try{R=new THREE.WebGLRenderer({canvas:toile,antialias:true,alpha:true,powerPreference:'high-performance'});}
    catch(e){dire('La vue 3D n’est pas disponible sur cet appareil.');return;}
    R.outputColorSpace=THREE.SRGBColorSpace;R.setClearColor(0,0);R.toneMappingExposure=C.expo;
    R.toneMapping={aces:THREE.ACESFilmicToneMapping,doux:THREE.ReinhardToneMapping,cine:THREE.CineonToneMapping,neutre:THREE.NeutralToneMapping}[C.tons]||THREE.LinearToneMapping;
    R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=false;
    const S=new THREE.Scene(),objet=new THREE.Group();S.add(objet);
    const mats=T.M.map(p=>{
      const m=new THREE.MeshPhysicalMaterial({metalness:p.m,roughness:p.r,envMapIntensity:p.e,clearcoat:p.cc||0,clearcoatRoughness:p.cr||0});
      m.color.setRGB(p.c[0],p.c[1],p.c[2]);
      if(p.sh){m.sheen=p.sh;m.sheenRoughness=p.sr;m.sheenColor.setRGB(p.sc[0],p.sc[1],p.sc[2]);}
      if(p.ir){m.iridescence=p.ir;m.iridescenceIOR=p.io;m.iridescenceThicknessRange=p.it;}
      if(p.t){ // verre : teinte sombre à travers, reflets pleins
        const net=p.r<0.2;m.transparent=true;m.depthWrite=false;m.opacity=net?(p.t<1?0.45:0.15):0.6;if(net)m.color.multiplyScalar(p.t<1?0.15:0.6);}
      if(p.vc)m.vertexColors=true;
      if(p.U){
        const U={};Object.keys(p.U).forEach(k=>{const v=p.U[k];U[k]={value:Array.isArray(v)?new THREE.Vector3(v[0],v[1],v[2]):v};});
        p.D.forEach(k=>{m.defines[k]='';});
        m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,U);relShader(sh);};
        m.customProgramCacheKey=()=>'relief';
      }
      return m;
    });
    let at=4+nt;
    const geos=T.G.map(p=>{
      const na=5+(p.c?3:0)+(p.u?2:0),n=p.v*na+p.f,deb=at;let w=0;at+=n*3;
      const lire=()=>{const i=deb+w++,z=B[i]|B[n+i]<<8|B[2*n+i]<<16;return (z>>>1)^-(z&1);};
      const serie=(A,pas,dec,k,o)=>{let a=0;for(let i=0;i<p.v;i++){a+=lire();A[i*pas+dec]=o+a*k;}};
      const pos=new Float32Array(p.v*3),nor=new Float32Array(p.v*3),ix=new Uint32Array(p.f),g=new THREE.BufferGeometry();
      for(let c=0;c<3;c++)serie(pos,3,c,p.q,p.o[c]);
      serie(nor,3,0,1/2047,0);serie(nor,3,1,1/2047,0);
      for(let i=0;i<p.v;i++){
        let x=nor[i*3],y=nor[i*3+1];const z=1-Math.abs(x)-Math.abs(y);
        if(z<0){const t=x;x=(1-Math.abs(y))*(x>=0?1:-1);y=(1-Math.abs(t))*(y>=0?1:-1);}
        const l=Math.hypot(x,y,z)||1;nor[i*3]=x/l;nor[i*3+1]=y/l;nor[i*3+2]=z/l;
      }
      if(p.c){const A=new Float32Array(p.v*3);for(let c=0;c<3;c++)serie(A,3,c,1/255,0);g.setAttribute('color',new THREE.BufferAttribute(A,3));}
      if(p.u){const A=new Float32Array(p.v*2);serie(A,2,0,1/255,0);serie(A,2,1,1/255,0);g.setAttribute('aUse',new THREE.BufferAttribute(A,2));}
      let a=0;for(let i=0;i<p.f;i++){a+=lire();ix[i]=a;}
      g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setIndex(new THREE.BufferAttribute(ix,1));
      return g;
    });
    T.P.forEach(p=>{
      const m=mats[p.m],o=new THREE.Mesh(geos[p.g],m);
      o.matrixAutoUpdate=false;o.matrix.fromArray(p.x);o.castShadow=!m.transparent;if(m.transparent)o.renderOrder=2;objet.add(o);
    });
    objet.updateMatrixWorld(true);
    const boite=new THREE.Box3().setFromObject(objet),centre=boite.getCenter(new THREE.Vector3()),taille=boite.getSize(new THREE.Vector3()).length()*0.5||50;
    // ambiance et lampe de l'atelier
    const E=rdEnvScene(C.amb),pm=new THREE.PMREMGenerator(R);
    E.S.rotation.z=C.rot*Math.PI/180;E.S.updateMatrixWorld(true);
    S.environment=pm.fromScene(E.S,0.02).texture;pm.dispose();
    const az=(E.key[0]+C.rot)*Math.PI/180,el=E.key[1]*Math.PI/180,L=new THREE.DirectionalLight(0xffffff,C.lum);
    L.position.set(Math.cos(el)*Math.cos(az),Math.cos(el)*Math.sin(az),Math.sin(el)).multiplyScalar(taille*4).add(centre);
    L.target.position.copy(centre);S.add(L,L.target);
    if(C.ombre>0){
      L.castShadow=true;L.shadow.mapSize.set(2048,2048);L.shadow.bias=-0.0004;L.shadow.radius=1+C.flou*0.6;
      Object.assign(L.shadow.camera,{left:-taille*1.6,right:taille*1.6,top:taille*1.6,bottom:-taille*1.6,near:taille*0.5,far:taille*8});
      const sol=new THREE.Mesh(new THREE.PlaneGeometry(taille*12,taille*12),new THREE.ShadowMaterial({opacity:C.ombre}));
      sol.receiveShadow=true;sol.position.set(centre.x,centre.y,boite.min.z-taille*0.002);
      // ombre de contact : pièce vue de dessous, d'autant plus foncée qu'elle est près du sol, puis floutée
      const cote=taille*2.6,haut=taille*0.45,N=512,cible=()=>new THREE.WebGLRenderTarget(N,N),A=cible(),Z=cible();
      const dessous=new THREE.OrthographicCamera(-cote/2,cote/2,cote/2,-cote/2,0,haut);
      dessous.up.set(0,1,0);dessous.position.set(centre.x,centre.y,boite.min.z-taille*0.001);dessous.lookAt(centre.x,centre.y,boite.max.z+1);dessous.updateMatrixWorld();
      const noir=new THREE.ShaderMaterial({side:THREE.DoubleSide,
        vertexShader:'varying float p;void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);p=gl_Position.z*0.5+0.5;}',
        fragmentShader:'varying float p;void main(){float q=clamp(p,0.0,1.0);gl_FragColor=vec4(0.0,0.0,0.0,1.0-q*q*q*q);}'});
      const flou=new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{t:{value:null},d:{value:new THREE.Vector2()}},
        vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.0,1.0);}',
        fragmentShader:'varying vec2 u;uniform sampler2D t;uniform vec2 d;void main(){float a=0.0,s=0.0;for(int i=-12;i<=12;i++){float w=exp(-float(i*i)/60.0);a+=w*texture2D(t,u+d*float(i)).a;s+=w;}gl_FragColor=vec4(0.0,0.0,0.0,a/s);}'});
      const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),flou),sq=new THREE.Scene(),cq=new THREE.OrthographicCamera(-1,1,1,-1,0,1);quad.frustumCulled=false;sq.add(quad);
      const env=S.environment,vit=objet.children.filter(o=>o.material.transparent);
      vit.forEach(o=>{o.visible=false;});S.environment=null;S.overrideMaterial=noir;flou.blending=noir.blending=THREE.NoBlending;
      R.setRenderTarget(A);R.clear();R.render(S,dessous);S.overrideMaterial=null;S.environment=env;vit.forEach(o=>{o.visible=true;});
      for(const pas of [0.0075,0.002]){
        flou.uniforms.t.value=A.texture;flou.uniforms.d.value.set(pas,0);R.setRenderTarget(Z);R.render(sq,cq);
        flou.uniforms.t.value=Z.texture;flou.uniforms.d.value.set(0,pas);R.setRenderTarget(A);R.render(sq,cq);
      }
      R.setRenderTarget(null);Z.dispose();
      const contact=new THREE.Mesh(new THREE.PlaneGeometry(cote,cote),new THREE.MeshBasicMaterial({map:A.texture,transparent:true,opacity:C.contact!=null?C.contact:Math.min(1,C.ombre*1.3),depthWrite:false,toneMapped:false}));
      // la caméra de dessous voit X retourné : le plan est retourné de même, vu de dessus
      contact.scale.x=-1;contact.position.set(centre.x,centre.y,boite.min.z-taille*0.001);contact.renderOrder=-1;
      S.add(sol,contact);
    }
    // caméra : recul qui garde la pièce entière dans le cadre à tous les angles de la rotation
    const cam=new THREE.PerspectiveCamera(C.fov,1,1,10),dir=new THREE.Vector3(C.dir[0],C.dir[1],C.dir[2]).normalize();cam.up.set(0,0,1);
    dir.z=Math.max(-0.97,Math.min(0.97,dir.z));if(C.ombre>0)dir.z=Math.max(0.02,dir.z);
    const O=new THREE.OrbitControls(cam,toile);O.target.copy(centre);O.enablePan=false;O.enableDamping=true;O.dampingFactor=0.07;O.rotateSpeed=0.7;O.zoomSpeed=0.7;
    O.minPolarAngle=0.12;O.maxPolarAngle=C.ombre>0?Math.PI/2-0.01:Math.PI-0.12;
    toile.style.touchAction='pan-y'; // au doigt : de côté la pièce tourne, de haut en bas la page défile
    O.autoRotate=opt.get('rotation')!=='0'&&!matchMedia('(prefers-reduced-motion:reduce)').matches;
    const pts=[],v3=new THREE.Vector3();
    objet.children.forEach(o=>{const P=o.geometry.attributes.position,pas=Math.max(1,Math.floor(P.count/400));
      for(let i=0;i<P.count;i+=pas){v3.fromBufferAttribute(P,i).applyMatrix4(o.matrix).sub(centre);pts.push(Math.hypot(v3.x,v3.y),v3.z);}});
    const sE=dir.z/dir.length(),cE=Math.sqrt(1-sE*sE),recule=(tv,asp)=>{
      let D=taille*0.1;
      for(let i=0;i<pts.length;i+=2)for(let k=0;k<24;k++){
        const r=pts[i],z=pts[i+1],a=r*Math.cos(k*Math.PI/12),l=Math.abs(r*Math.sin(k*Math.PI/12)),p=a*cE+z*sE,h=Math.abs(z*cE-a*sE);
        D=Math.max(D,h/(tv*0.9)+p,l/(tv*asp*0.9)+p);
      }
      return D;
    };
    let recul=0,prevu=0,visible=true,avant=0;
    const demande=()=>{if(!prevu&&visible&&!document.hidden)prevu=requestAnimationFrame(dessin);};
    const dessin=t=>{
      prevu=0;O.autoRotateSpeed=0.9*Math.min(50,t-avant||16)/16.7;avant=t;
      const bouge=O.update(),d=cam.position.distanceTo(O.target);
      cam.near=Math.max(d*0.02,d-taille*1.1);cam.far=d+taille*12;cam.updateProjectionMatrix();
      R.render(S,cam);if(bouge||O.autoRotate)demande();
    };
    const cadre=()=>{
      const l=toile.clientWidth||1,h=toile.clientHeight||1;R.setPixelRatio(Math.min(devicePixelRatio||1,2));R.setSize(l,h,false);cam.aspect=l/h;
      const D=recule(Math.tan(C.fov*Math.PI/360),cam.aspect),d=recul?cam.position.clone().sub(O.target):dir.clone(),k=recul?d.length()/recul:1;
      d.setLength(D*k);recul=D;cam.position.copy(O.target).add(d);O.minDistance=D*0.2;O.maxDistance=D*1.8;demande();
    };
    O.addEventListener('change',demande);O.addEventListener('start',()=>{O.autoRotate=false;demande();});
    new IntersectionObserver(e=>{visible=e[e.length-1].isIntersecting;demande();}).observe(toile);
    document.addEventListener('visibilitychange',demande);new ResizeObserver(cadre).observe(toile);
    // dans un site : la molette fait défiler la page tant qu'on n'a pas cliqué sur la pièce
    const integre=window.self!==window.top;O.enableZoom=!integre;
    addEventListener('pointerdown',()=>{O.enableZoom=true;mot.classList.add('cache');},true);addEventListener('blur',()=>{if(integre)O.enableZoom=false;});
    toile.addEventListener('wheel',()=>{if(!O.enableZoom)dire('Cliquez sur la vue pour zoomer',1400);},{passive:true});
    toile.addEventListener('keydown',e=>{
      const d=cam.position.clone().sub(O.target),s=new THREE.Spherical().setFromVector3(new THREE.Vector3(d.x,d.z,-d.y)),k=e.key;
      if(k==='ArrowLeft')s.theta-=0.12;else if(k==='ArrowRight')s.theta+=0.12;else if(k==='ArrowUp')s.phi-=0.08;else if(k==='ArrowDown')s.phi+=0.08;
      else if(k==='+'||k==='=')s.radius*=0.9;else if(k==='-')s.radius*=1.1;else return;
      e.preventDefault();O.autoRotate=false;s.phi=Math.min(O.maxPolarAngle,Math.max(O.minPolarAngle,s.phi));s.radius=Math.min(O.maxDistance,Math.max(O.minDistance,s.radius));
      const v=new THREE.Vector3().setFromSpherical(s);cam.position.copy(O.target).add(new THREE.Vector3(v.x,-v.z,v.y));demande();
    });
    toile.addEventListener('webglcontextlost',e=>{e.preventDefault();});
    toile.addEventListener('webglcontextrestored',()=>{location.reload();});
    R.shadowMap.needsUpdate=true;cadre();toile.classList.add('pret');mot.classList.add('cache');
    window.vue3d={cam,O,R,S,demande};
  }catch(e){console.error(e);dire('La vue 3D n’a pas pu s’ouvrir sur ce navigateur.');}
}
const RW_CSS='html,body{margin:0;height:100%;overflow:hidden;background:transparent}'+
  '#vue{position:fixed;inset:0;width:100%;height:100%;display:block;outline:none;cursor:grab;opacity:0;transition:opacity .6s}#vue.pret{opacity:1}#vue:active{cursor:grabbing}'+
  '#vue:focus-visible{box-shadow:inset 0 0 0 3px #0a6cff}'+
  '#mot{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);max-width:80%;text-align:center;font:500 15px/1.4 system-ui,sans-serif;color:#24272c;background:rgba(255,255,255,.88);padding:10px 16px;border-radius:8px;transition:opacity .3s;pointer-events:none}'+
  '#mot.cache{opacity:0}@media (prefers-reduced-motion:reduce){#vue,#mot{transition:none}}';
function rwHtml(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function rwFichier(nom){ // nom de fichier sans accent ni espace : il sert d'adresse sur un site
  return (String(nom||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'piece')+'-3d.html';
}
function rwCode(fichier,titre){return '<iframe src="'+fichier+'" title="'+rwHtml(titre)+' en 3D" loading="lazy" style="width:100%;aspect-ratio:16/9;border:0"></iframe>';}
async function rwLib(f,marque){ // texte d'une bibliothèque de threejs/ : fichier servi, ou script déjà dans la page (fichier autonome)
  const L=[...document.scripts],s=L.find(x=>(x.getAttribute('src')||'').endsWith(f));
  let t='';
  if(s){const r=await fetch(s.src);if(!r.ok)throw new Error(f+' introuvable');t=await r.text();}
  else{const e=L.find(x=>!x.src&&x.textContent.length<3e6&&x.textContent.includes(marque));t=e?e.textContent:'';}
  if(!t.includes(marque))throw new Error(f+' introuvable');
  return t;
}
function rwPage(titre,C,libs,b64){ // → morceaux de texte de la page
  const sc=t=>'<script>'+t.replace(/<\/script/gi,'<\\/script').replace(/<!(?=--)/g,'<\\!')+'</'+'script>\n',t=rwHtml(titre);
  const K={REL_VS_HEAD,REL_FS_HEAD,SURF_VS_HEAD,SURF_FS_HEAD,SURF_FS_COLOR,SURF_FS_ROUGH,SURF_FS_METAL,SURF_FS_NORMAL};
  const code="'use strict';\n"+Object.keys(K).map(k=>'const '+k+'='+JSON.stringify(K[k])+';').join('\n')+'\n'+
    [relShader,rdEnvDesc,rdEnvScene,rwVue].map(f=>f.toString()).join('\n')+'\nrwVue('+JSON.stringify(C)+');';
  return ['<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>'+t+' — vue 3D</title>\n<style>'+RW_CSS+'</style>\n</head>\n<body>\n'+
    '<canvas id="vue" tabindex="0" role="img" aria-label="'+t+' en trois dimensions. Glisser ou utiliser les flèches pour tourner, plus et moins pour zoomer."></canvas>\n<div id="mot" role="status">Chargement…</div>\n'+
    '<script id="modele" type="application/octet-stream">',b64,'</'+'script>\n']
    .concat(libs.map(sc),[sc(code),'</body>\n</html>\n']);
}
function rwBase64(blob){return new Promise((ok,ko)=>{const r=new FileReader();r.onload=()=>ok(String(r.result).replace(/^[^,]*,/,''));r.onerror=()=>ko(r.error);r.readAsDataURL(blob);});}
async function rwFabrique(titre,dire){
  const libs=await Promise.all([rwLib('three.min.js','ConceptCAD — three '),rwLib('OrbitControls.js','THREE.OrbitControls = OrbitControls')]);
  const m=await rwModele(dire);
  return {blob:new Blob(rwPage(titre,rwReglages(),libs,await rwBase64(m.blob)),{type:'text/html'}),tris:m.tris};
}
async function rwExport(){
  if(!rd||rd.busy)return;
  rd.busy=true;if(rd.raf){cancelAnimationFrame(rd.raf);rd.raf=0;}
  const b=rd.panel.querySelector('.rwGo');if(b)b.disabled=true;
  rd.web=null;rdMsg('Préparation…');
  await new Promise(r=>setTimeout(r,30));
  try{
    const titre=String((typeof doc!=='undefined'&&doc&&doc.name)||'Pièce'),hdri=rd.st.amb==='hdri',x=await rwFabrique(titre,rdMsg),f=rwFichier(titre);
    const url=URL.createObjectURL(x.blob),a=document.createElement('a');a.href=url;a.download=f;document.body.appendChild(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),20000);
    if(rd)rd.web={f,code:rwCode(f,titre),mo:x.blob.size/1048576,hdri};
  }catch(e){rdMsg('Page 3D impossible : '+(e&&e.message||e));if(b)b.disabled=false;}
  finally{if(rd){rd.busy=false;if(rd.web){rdMsg('');rdFoot();}rdReset();}}
}
function rwPied(foot){ // pied du panneau : le bouton, puis le code à coller dans le site
  const el=(t,c,x)=>{const d=document.createElement(t);if(c)d.className=c;if(x!=null)d.textContent=x;return d;};
  const b=el('button','rdB rwGo','Exporter pour le web');b.title='Une page 3D à poser dans un site : la pièce seule, ses matières et ces réglages. On peut la tourner et zoomer, sans ConceptCAD.';
  b.style.cssText='width:100%;margin-top:6px;padding:6px';b.onclick=rwExport;foot.appendChild(b);
  const w=rd.web;if(!w)return;
  foot.appendChild(el('div','rdNote','Page enregistrée : '+w.f+' ('+w.mo.toFixed(1).replace('.',',')+' Mo). Déposez-la sur le site et collez ce code dans la page :'+(w.hdri?' (Image HDRI remplacée par « Studio lumineux ».)':'')));
  const t=el('textarea');t.readOnly=true;t.rows=3;t.value=w.code;t.setAttribute('aria-label','Code à coller dans la page du site');
  t.style.cssText='width:100%;box-sizing:border-box;resize:none;font:11px/1.35 monospace;background:var(--bg);color:var(--text);border:1px solid var(--border);border-radius:5px;padding:4px';
  t.onfocus=()=>t.select();foot.appendChild(t);
  const c=el('button','rdB','Copier le code');c.onclick=async()=>{try{await navigator.clipboard.writeText(w.code);}catch(e){t.select();document.execCommand('copy');}c.textContent='Code copié';};foot.appendChild(c);
}
