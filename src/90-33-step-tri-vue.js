/* ---------- V1.8.9 : vue 3D de la fenêtre de tri d'un très gros STEP ----------
   Nuage des sommets de chaque pièce à sa place (stTriMaquette, 90-31), une couleur par point :
   coché, non coché, survolé, trouvé par la recherche. Rendu seulement quand quelque chose change.
   Souris : glisser = tourner, clic droit / milieu glissé = déplacer, molette = zoom, clic = trouver la pièce. */
const STTRI_COUL=[[150,156,168],[59,130,246],[249,115,22],[250,204,21]]; // non coché, coché, survolé, trouvé

function stTriVue(hote,rappels){
  if(typeof THREE==='undefined')return null;
  rappels=rappels||{};
  const cv=document.createElement('canvas');cv.className='sttriCanvas';
  const nom=document.createElement('div');nom.className='sttriVueNom';
  const aide=document.createElement('div');aide.className='sttriVueAide';
  aide.textContent='Glisser : tourner · Clic droit : déplacer · Molette : zoom · Clic : trouver la pièce';
  hote.append(cv,nom,aide);
  let rd=null;
  try{rd=new THREE.WebGLRenderer({canvas:cv,antialias:true});rd.setPixelRatio(Math.min(2,window.devicePixelRatio||1));}catch(e){rd=null;}
  if(!rd){hote.replaceChildren();return null;}
  const fond=(getComputedStyle(hote).getPropertyValue('--bg')||'').trim()||'#1e1e24';
  try{rd.setClearColor(new THREE.Color(fond),1);}catch(e){rd.setClearColor(0x1e1e24,1);}
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,1,1e6);cam.up.set(0,0,1);
  let pts=null,pts2=null,idx=null,D=null,col=null,nOcc=0;
  const vue={cible:new THREE.Vector3(),dist:1000,th:-Math.PI/4,ph:Math.PI/3};
  let attendu=false;
  const dessiner=()=>{
    attendu=false;if(!rd)return;
    const s=Math.sin(vue.ph);
    cam.position.set(vue.cible.x+vue.dist*s*Math.cos(vue.th),vue.cible.y+vue.dist*s*Math.sin(vue.th),vue.cible.z+vue.dist*Math.cos(vue.ph));
    cam.near=Math.max(vue.dist/1000,1e-3);cam.far=vue.dist*100;cam.updateProjectionMatrix();
    cam.lookAt(vue.cible);
    rd.render(scene,cam);
  };
  const demander=()=>{if(!attendu){attendu=true;requestAnimationFrame(dessiner);}};
  const taille=()=>{const w=Math.max(10,hote.clientWidth),h=Math.max(10,hote.clientHeight);rd.setSize(w,h,false);cam.aspect=w/h;demander();};
  const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(taille):null;if(ro)ro.observe(hote);

  // cadrage sur l'essentiel des points (1 % – 99 % par axe : un solide aberrant ne réduit pas tout à un point)
  const cadrer=()=>{
    if(!D||!D.pos.length)return;
    const P=D.pos,np=P.length/3,pas=Math.max(1,Math.floor(np/20000)),ax=[[],[],[]];
    for(let i=0;i<np;i+=pas)for(let a=0;a<3;a++)ax[a].push(P[i*3+a]);
    const q=(t,f)=>t[Math.min(t.length-1,Math.floor(f*t.length))];
    const mn=[],mx=[];ax.forEach((t,a)=>{t.sort((x,y)=>x-y);mn[a]=q(t,0.01);mx[a]=q(t,0.99);});
    vue.cible.set((mn[0]+mx[0])/2,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2);
    const r=Math.max(1e-3,Math.hypot(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2])/2);
    vue.dist=r/Math.sin(THREE.MathUtils.degToRad(cam.fov/2))*1.05;
    demander();
  };
  // point le plus proche du curseur (6 px), le plus en avant → place (occurrence)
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
  cv.addEventListener('pointerdown',e=>{glisse={x:e.clientX,y:e.clientY,b:e.button};bouge=false;try{cv.setPointerCapture(e.pointerId);}catch(er){}});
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
  cv.addEventListener('wheel',e=>{e.preventDefault();vue.dist*=Math.exp(Math.sign(e.deltaY)*0.12);demander();},{passive:false});

  return{
    charger(d){
      D=d;nOcc=d.off.length-1;
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(d.pos,3));
      col=new Uint8Array(d.pos.length);
      g.setAttribute('color',new THREE.BufferAttribute(col,3,true));
      pts=new THREE.Points(g,new THREE.PointsMaterial({size:2,sizeAttenuation:false,vertexColors:true}));
      pts.frustumCulled=false;scene.add(pts);
      // pièces colorées (cochées, survolées, trouvées) redessinées par-dessus : visibles à travers les autres
      idx=new Uint32Array(d.pos.length/3);
      const g2=new THREE.BufferGeometry();g2.setAttribute('position',g.attributes.position);g2.setAttribute('color',g.attributes.color);
      g2.setIndex(new THREE.BufferAttribute(idx,1));g2.setDrawRange(0,0);
      pts2=new THREE.Points(g2,new THREE.PointsMaterial({size:2.5,sizeAttenuation:false,vertexColors:true,depthTest:false}));
      pts2.frustumCulled=false;pts2.renderOrder=1;scene.add(pts2);
      taille();cadrer();
    },
    // etat(o) → 0 non coché, 1 coché, 2 survolé, 3 trouvé
    colorer(etat){
      if(!D)return;
      let k=0;
      for(let o=0;o<nOcc;o++){
        const e=etat(o),c=STTRI_COUL[e]||STTRI_COUL[0];
        for(let i=D.off[o]*3,f=D.off[o+1]*3;i<f;i+=3){col[i]=c[0];col[i+1]=c[1];col[i+2]=c[2];}
        if(e)for(let i=D.off[o],f=D.off[o+1];i<f;i++)idx[k++]=i;
      }
      pts.geometry.attributes.color.needsUpdate=true;
      pts2.geometry.index.needsUpdate=true;pts2.geometry.setDrawRange(0,k);demander();
    },
    cadrer,
    detruire(){
      try{if(ro)ro.disconnect();}catch(e){}
      try{if(pts){pts.geometry.dispose();pts.material.dispose();}if(pts2){pts2.geometry.dispose();pts2.material.dispose();}}catch(e){}
      try{rd.dispose();rd.forceContextLoss();}catch(e){}
      rd=null;D=null;
    }
  };
}
