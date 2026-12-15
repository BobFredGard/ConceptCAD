/* ---------- V1.8.9 : vue 3D de la fenêtre de tri d'un très gros STEP ----------
   Chaque pièce à sa place (stTriMaquette, 90-31), une couleur par pièce : coché, non coché, survolé, trouvé
   par la recherche. Rendu seulement quand quelque chose change.
   V1.8.10 (Fred : « pas facile de voir les pièces réellement ») : des VOLUMES ombrés (enveloppes) au lieu
   des points ; dès qu'une pièce est cochée, survolée ou trouvée, les autres deviennent un voile gris
   transparent ; recadrage doux (clic sur un nom de la liste, double-clic dans la vue) ; molette inversée.
   Souris : glisser = tourner, clic droit / milieu glissé = déplacer, molette = zoom, clic = trouver la pièce. */
const STTRI_COUL=[[172,177,188],[59,130,246],[249,115,22],[250,204,21]]; // non coché, coché, survolé, trouvé
const STTRI_RUNS=3000; // au-delà (pièces mises en valeur éparpillées), tout reste opaque

function stTriVue(hote,rappels){
  if(typeof THREE==='undefined')return null;
  rappels=rappels||{};
  const cv=document.createElement('canvas');cv.className='sttriCanvas';
  const nom=document.createElement('div');nom.className='sttriVueNom';
  const aide=document.createElement('div');aide.className='sttriVueAide';
  aide.textContent='Glisser : tourner · Clic droit : déplacer · Molette : zoom · Clic : trouver la pièce · Double-clic : cadrer';
  hote.append(cv,nom,aide);
  let rd=null;
  try{rd=new THREE.WebGLRenderer({canvas:cv,antialias:true});rd.setPixelRatio(Math.min(2,window.devicePixelRatio||1));}catch(e){rd=null;}
  if(!rd){hote.replaceChildren();return null;}
  const fond=(getComputedStyle(hote).getPropertyValue('--bg')||'').trim()||'#1e1e24';
  try{rd.setClearColor(new THREE.Color(fond),1);}catch(e){rd.setClearColor(0x1e1e24,1);}
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,1,1e6);cam.up.set(0,0,1);
  // éclairage comme la vue principale (10-scene-3d : ciel / sol + lampe), la lampe suivant la caméra
  const ciel=new THREE.HemisphereLight(0xffffff,0x444444,0.75*Math.PI);ciel.position.set(0,0,1);scene.add(ciel); // Z vers le haut
  const lampe=new THREE.DirectionalLight(0xffffff,0.9*Math.PI);lampe.position.set(0.4,0.8,1);cam.add(lampe);scene.add(cam);
  let mesh=null,D=null,col=null,nOcc=0;
  const vue={cible:new THREE.Vector3(),dist:1000,th:-Math.PI/4,ph:Math.PI/3};
  let attendu=false,anim=null;
  const dessiner=()=>{
    attendu=false;if(!rd)return;
    if(anim){
      const t=Math.min(1,(performance.now()-anim.t0)/anim.dt),k=t<0.5?2*t*t:1-2*(1-t)*(1-t);
      vue.cible.lerpVectors(anim.c0,anim.c1,k);vue.dist=anim.d0*Math.pow(anim.d1/anim.d0,k);
      if(t<1)demander();else anim=null;
    }
    const s=Math.sin(vue.ph);
    cam.position.set(vue.cible.x+vue.dist*s*Math.cos(vue.th),vue.cible.y+vue.dist*s*Math.sin(vue.th),vue.cible.z+vue.dist*Math.cos(vue.ph));
    cam.near=Math.max(vue.dist/1000,1e-3);cam.far=vue.dist*100;cam.updateProjectionMatrix();
    cam.lookAt(vue.cible);
    rd.render(scene,cam);
  };
  const demander=()=>{if(!attendu){attendu=true;requestAnimationFrame(dessiner);}};
  const taille=()=>{const w=Math.max(10,hote.clientWidth),h=Math.max(10,hote.clientHeight);rd.setSize(w,h,false);cam.aspect=w/h;demander();};
  const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(taille):null;if(ro)ro.observe(hote);

  // aller doucement (≈ 0,4 s) vers un centre et une distance
  const aller=(c,d,doux)=>{
    if(!doux){vue.cible.copy(c);vue.dist=d;anim=null;demander();return;}
    anim={t0:performance.now(),dt:400,c0:vue.cible.clone(),c1:c.clone(),d0:vue.dist,d1:d};demander();
  };
  const distPour=r=>Math.max(1e-3,r)/Math.sin(THREE.MathUtils.degToRad(cam.fov/2))*1.1;
  // toute la machine : l'essentiel des sommets (1 % – 99 % par axe : un solide aberrant ne réduit pas tout à un point)
  const cadrer=doux=>{
    if(!D||!D.pos.length)return;
    const P=D.pos,np=P.length/3,pas=Math.max(1,Math.floor(np/20000)),ax=[[],[],[]];
    for(let i=0;i<np;i+=pas)for(let a=0;a<3;a++)ax[a].push(P[i*3+a]);
    const q=(t,f)=>t[Math.min(t.length-1,Math.floor(f*t.length))];
    const mn=[],mx=[];ax.forEach((t,a)=>{t.sort((x,y)=>x-y);mn[a]=q(t,0.01);mx[a]=q(t,0.99);});
    aller(new THREE.Vector3((mn[0]+mx[0])/2,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2),distPour(Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])/2*0.95),doux);
  };
  // quelques places (liste d'occurrences) : leur boîte entière
  const cadrerSur=L=>{
    if(!D||!L||!L.length)return;
    const mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity],P=D.pos;
    for(const o of L)for(let i=D.off[o];i<D.off[o+1];i++)for(let a=0;a<3;a++){const v=P[i*3+a];if(v<mn[a])mn[a]=v;if(v>mx[a])mx[a]=v;}
    if(!(mn[0]<=mx[0]))return;
    aller(new THREE.Vector3((mn[0]+mx[0])/2,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2),distPour(Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])/2),true);
  };
  // sommet le plus proche du curseur (6 px), le plus en avant → place (occurrence)
  const viser=(ex,ey)=>{
    if(!D||!D.pos.length)return -1;
    const r=cv.getBoundingClientRect(),w=r.width,h=r.height,mx=ex-r.left,my=ey-r.top;
    cam.updateMatrixWorld();
    const M=new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).elements;
    const P=D.pos,np=P.length/3;let best=-1,bz=Infinity;const s2=36;
    for(let i=0;i<np;i++){
      const x=P[i*3],y=P[i*3+1],z=P[i*3+2];
      const cw=M[3]*x+M[7]*y+M[11]*z+M[15];if(cw<=0)continue;
      const sx=((M[0]*x+M[4]*y+M[8]*z+M[12])/cw*0.5+0.5)*w-mx,sy=((-(M[1]*x+M[5]*y+M[9]*z+M[13])/cw)*0.5+0.5)*h-my;
      if(sx*sx+sy*sy>s2)continue;
      if(cw<bz){bz=cw;best=i;}
    }
    if(best<0)return -1;
    let lo=0,hi=nOcc-1;while(lo<hi){const m=(lo+hi+1)>>1;if(D.off[m]<=best)lo=m;else hi=m-1;}
    return lo;
  };

  // souris
  let glisse=null,bouge=false,survolAttendu=null;
  cv.addEventListener('contextmenu',e=>e.preventDefault());
  cv.addEventListener('pointerdown',e=>{anim=null;glisse={x:e.clientX,y:e.clientY,b:e.button};bouge=false;try{cv.setPointerCapture(e.pointerId);}catch(er){}});
  cv.addEventListener('pointermove',e=>{
    if(glisse){
      const dx=e.clientX-glisse.x,dy=e.clientY-glisse.y;if(Math.abs(dx)+Math.abs(dy)>3)bouge=true;
      glisse.x=e.clientX;glisse.y=e.clientY;
      if(glisse.b===0&&!e.shiftKey){vue.th-=dx*0.008;vue.ph=Math.min(Math.PI-0.01,Math.max(0.01,vue.ph-dy*0.008));}
      else{
        const k=vue.dist*2*Math.tan(THREE.MathUtils.degToRad(cam.fov/2))/Math.max(1,cv.clientHeight);
        const dr=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,0),up=new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld,1);
        vue.cible.addScaledVector(dr,-dx*k).addScaledVector(up,dy*k);
      }
      demander();return;
    }
    if(survolAttendu)return;
    survolAttendu=requestAnimationFrame(()=>{survolAttendu=null;
      const o=viser(e.clientX,e.clientY);
      nom.textContent=o>=0&&rappels.nom?rappels.nom(o):'';
      if(rappels.survol)rappels.survol(o);
    });
  });
  const finGlisse=e=>{
    if(glisse&&!bouge&&glisse.b===0){const o=viser(e.clientX,e.clientY);if(o>=0&&rappels.clic)rappels.clic(o);}
    glisse=null;
  };
  cv.addEventListener('pointerup',finGlisse);
  cv.addEventListener('pointerleave',()=>{nom.textContent='';if(rappels.survol)rappels.survol(-1);});
  // double-clic : cadrer le sous-ensemble visé, ou toute la machine dans le vide
  cv.addEventListener('dblclick',e=>{const o=viser(e.clientX,e.clientY);if(o>=0&&rappels.dbl)rappels.dbl(o);else cadrer(true);});
  // V1.8.10 (Fred : « inverse le zoom ») : molette vers soi = rapprocher
  cv.addEventListener('wheel',e=>{e.preventDefault();anim=null;vue.dist*=Math.exp(-Math.sign(e.deltaY)*0.12);demander();},{passive:false});

  return{
    charger(d){
      D=d;nOcc=d.off.length-1;
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(d.pos,3));
      col=new Uint8Array(d.pos.length);
      g.setAttribute('color',new THREE.BufferAttribute(col,3,true));
      g.setIndex(new THREE.BufferAttribute(d.idx,1));
      const plein=new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:12,side:THREE.DoubleSide});
      const voile=new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:0,transparent:true,opacity:0.12,depthWrite:false,side:THREE.DoubleSide});
      mesh=new THREE.Mesh(g,[plein,voile]);mesh.frustumCulled=false;scene.add(mesh);
      g.addGroup(0,d.idx.length,0);
      taille();cadrer(false);
    },
    // etat(o) → 0 non coché, 1 coché, 2 survolé, 3 trouvé. Dès qu'une place est à 1, 2 ou 3, celles à 0 passent en voile.
    colorer(etat){
      if(!D)return;
      const E=new Uint8Array(nOcc);let allume=false;
      for(let o=0;o<nOcc;o++){
        const e=etat(o)|0;E[o]=e;if(e)allume=true;
        const c=STTRI_COUL[e]||STTRI_COUL[0];
        for(let i=D.off[o]*3,f=D.off[o+1]*3;i<f;i+=3){col[i]=c[0];col[i+1]=c[1];col[i+2]=c[2];}
      }
      const g=mesh.geometry;g.attributes.color.needsUpdate=true;g.clearGroups();
      // couches : suites de places consécutives (dans l'ordre de l'arbre) de même couche, un groupe chacune
      let runs=[];
      if(allume){
        let o0=0;
        for(let o=1;o<=nOcc;o++){
          if(o<nOcc&&(E[o]?0:1)===(E[o0]?0:1))continue;
          runs.push([D.toff[o0],D.toff[o]-D.toff[o0],E[o0]?0:1]);o0=o;
          if(runs.length>STTRI_RUNS){runs=null;break;}
        }
      }
      if(!runs||!runs.length)g.addGroup(0,D.idx.length,0);
      else runs.forEach(r=>{if(r[1]>0)g.addGroup(r[0],r[1],r[2]);});
      demander();
    },
    cadrer:()=>cadrer(true),
    cadrerSur,
    detruire(){
      try{if(ro)ro.disconnect();}catch(e){}
      try{if(mesh){mesh.geometry.dispose();mesh.material.forEach(m=>m.dispose());}}catch(e){}
      try{rd.dispose();rd.forceContextLoss();}catch(e){}
      rd=null;D=null;
    }
  };
}
