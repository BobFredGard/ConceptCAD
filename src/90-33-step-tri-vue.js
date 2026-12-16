/* ---------- V1.8.9 : vue 3D de la fenêtre de tri d'un très gros STEP ----------
   Chaque pièce à sa place (stTriMaquette, 90-31), une couleur par pièce : coché, non coché, survolé, trouvé
   par la recherche. Rendu seulement quand quelque chose change.
   V1.8.10 : voile transparent sur le reste dès qu'une pièce est cochée, survolée ou trouvée ; recadrage doux
   (clic sur un nom de la liste, double-clic dans la vue) ; molette inversée.
   V1.8.14 (Fred : « on distingue mal les pièces, toutes déformées… j'aimais bien le nuage de points », puis
   « les arêtes en gris clair avec le nuage de points ? ou juste les arêtes ? avoir le choix dans la fenêtre ») :
   les enveloppes de V1.8.10 sont retirées. Trois affichages au choix : points, points + arêtes, arêtes
   (vraies arêtes du fichier, stTriFilDeFer) ; au survol, TOUTES les arêtes du sous-ensemble (stTriDetail) ;
   au clic, sa vraie forme ombrée (noyau, stTriForme dans le worker de 21). Sens de la molette au choix.
   Souris : glisser = tourner, clic droit / milieu glissé = déplacer, molette = zoom, clic = trouver la pièce. */
const STTRI_COUL=[[150,156,168],[59,130,246],[249,115,22],[250,204,21]]; // non coché, coché, survolé, trouvé
const STTRI_GRIS_ARETE=[196,201,212];
const STTRI_RUNS=3000; // au-delà (pièces mises en valeur éparpillées), pas de voile

// (exécuté dans le worker du noyau, 21) extrait STEP d'un nœud → triangles et normales, maillage d'aperçu
function stTriForme(u8){
  const shape=importReadShape(u8);
  try{
    let dg=1000;try{const b=occSolidBox(shape);if(b&&b.dg>0)dg=b.dg;}catch(e){}
    const T=occTriPos(shape,Math.max(0.1,dg/800),0.5,true); // aperçu : la lecture du noyau domine (machine 680 Mo : 395 pièces, 2,7 s de lecture, 1,1 s de maillage)
    return{pos:Float32Array.from(T.pos),nrm:Float32Array.from(occTriNormals(T))};
  }finally{try{shape.delete();}catch(e){}}
}

function stTriVue(hote,rappels){
  if(typeof THREE==='undefined')return null;
  rappels=rappels||{};
  const cv=document.createElement('canvas');cv.className='sttriCanvas';
  const nom=document.createElement('div');nom.className='sttriVueNom';
  const msg=document.createElement('div');msg.className='sttriVueMsg';
  const aide=document.createElement('div');aide.className='sttriVueAide';
  aide.textContent='Glisser : tourner · Clic droit : déplacer · Molette : zoom · Clic : vraie forme · Double-clic : cadrer';
  hote.append(cv,nom,msg,aide);
  let rd=null;
  try{rd=new THREE.WebGLRenderer({canvas:cv,antialias:true});rd.setPixelRatio(Math.min(2,window.devicePixelRatio||1));}catch(e){rd=null;}
  if(!rd){hote.replaceChildren();return null;}
  const fond=(getComputedStyle(hote).getPropertyValue('--bg')||'').trim()||'#1e1e24';
  try{rd.setClearColor(new THREE.Color(fond),1);}catch(e){rd.setClearColor(0x1e1e24,1);}
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,1,1e6);cam.up.set(0,0,1);
  // éclairage des vraies formes, comme la vue principale (10-scene-3d), la lampe suivant la caméra
  const ciel=new THREE.HemisphereLight(0xffffff,0x444444,0.75*Math.PI);ciel.position.set(0,0,1);scene.add(ciel);
  const lampe=new THREE.DirectionalLight(0xffffff,0.9*Math.PI);lampe.position.set(0.4,0.8,1);cam.add(lampe);scene.add(cam);
  let D=null,nOcc=0,col=null,lcol=null,detail=null,mode='mixte',inverse=false,dernierEtat=null;
  let pts=[],lig=[],ligOff=null; // morceaux (V1.8.14 : envoyés à la carte un par image, jamais 70 Mo d'un bloc)
  const formes=new Map(); // clé → Mesh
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
  // toute la machine : l'essentiel des points (1 % – 99 % par axe : un solide aberrant ne réduit pas tout à un point)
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
  // molette : vers l'avant = s'éloigner (V1.8.10, demandé par Fred) ; l'autre sens au choix (V1.8.14)
  cv.addEventListener('wheel',e=>{e.preventDefault();anim=null;vue.dist*=Math.exp((inverse?1:-1)*Math.sign(e.deltaY)*0.12);demander();},{passive:false});

  // couleurs et couches (matériaux : 0 mis en valeur, par-dessus ; 1 normal ; 2 voile). État 4 = montré par sa vraie forme : caché.
  const couches=(m,off,E,allume)=>{
    const g=m.geometry,a=m.userData.o0,b=m.userData.o1,base=off[a];
    g.clearGroups();
    const cou=e=>e===4?-1:e?0:allume?2:1;
    let runs=[],o0=a;
    for(let o=a+1;o<=b;o++){
      if(o<b&&cou(E[o])===cou(E[o0]))continue;
      const c=cou(E[o0]);if(c>=0)runs.push([off[o0]-base,off[o]-off[o0],c]);o0=o;
      if(runs.length>STTRI_RUNS/4){runs=null;break;}
    }
    if(!runs)g.addGroup(0,off[b]-base,1);
    else runs.forEach(r=>{if(r[1]>0)g.addGroup(r[0],r[1],r[2]);});
  };
  // morceaux de places consécutives d'au plus n sommets ; chacun ajouté à la scène à son tour
  const morceaux=(P,C,off,n,fab,liste,ordre)=>{
    const M=[];let a=0;
    while(a<nOcc){let b=a+1;while(b<nOcc&&off[b+1]-off[a]<=n)b++;M.push([a,b]);a=b;}
    let i=0;
    const suite=()=>{
      if(!rd||i>=M.length)return;
      const [a,b]=M[i++];
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(P.subarray(off[a]*3,off[b]*3),3));
      g.setAttribute('color',new THREE.BufferAttribute(C.subarray(off[a]*3,off[b]*3),3,true));
      g.addGroup(0,off[b]-off[a],1);
      const m=fab(g);m.frustumCulled=false;m.renderOrder=ordre;m.userData.o0=a;m.userData.o1=b;
      liste.push(m);scene.add(m);
      if(dernierEtat)appliquer();else demander();
      if(i<M.length)setTimeout(suite,16);
    };
    suite();
  };
  const appliquer=()=>{
    if(!D||!dernierEtat)return;
    const E=dernierEtat.E,allume=dernierEtat.allume;
    const avecLig=lig.length>0;
    pts.forEach(m=>{m.visible=mode!=='aretes'||!avecLig;m.material[1].size=avecLig&&mode==='mixte'?1.5:2;couches(m,D.off,E,allume);});
    lig.forEach(m=>{m.visible=mode!=='points';couches(m,ligOff,E,allume);});
    demander();
  };
  const ptsMat=()=>[
    new THREE.PointsMaterial({size:3,sizeAttenuation:false,vertexColors:true,depthTest:false}),
    new THREE.PointsMaterial({size:2,sizeAttenuation:false,vertexColors:true}),
    new THREE.PointsMaterial({size:1.5,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:0.2,depthWrite:false})];
  const ligMat=()=>[
    new THREE.LineBasicMaterial({vertexColors:true,depthTest:false,transparent:true,opacity:0.95}),
    new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0.55,depthWrite:false}),
    new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:0.07,depthWrite:false})];

  return{
    charger(d){
      D=d;nOcc=d.off.length-1;
      col=new Uint8Array(d.pos.length);
      const PM=ptsMat();
      morceaux(d.pos,col,d.off,250000,g=>new THREE.Points(g,PM),pts,0);
      taille();cadrer(false);
    },
    // fil de fer de toute la machine : seg (segments, monde), soff (sommets par place)
    aretes(seg,soff){
      if(!D||ligOff)return;
      ligOff=soff;lcol=new Uint8Array(seg.length);
      if(dernierEtat)this.colorer(dernierEtat.etat);
      const LM=ligMat();
      morceaux(seg,lcol,soff,400000,g=>new THREE.LineSegments(g,LM),lig,1);
    },
    // toutes les arêtes d'un sous-ensemble survolé (null : rien)
    detail(seg){
      if(detail){scene.remove(detail);detail.geometry.dispose();detail.material.dispose();detail=null;}
      if(seg&&seg.length){
        const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(seg,3));
        detail=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:0xf97316,depthTest:false,transparent:true,opacity:0.9}));
        detail.frustumCulled=false;detail.renderOrder=3;scene.add(detail);
      }
      demander();
    },
    // vraie forme d'un nœud (triangles du noyau) ; pos null : la retirer
    forme(cle,pos,nrm,couleur){
      const m0=formes.get(cle);
      if(m0){scene.remove(m0);m0.children.forEach(x=>x.geometry.dispose());m0.userData.mat.dispose();formes.delete(cle);}
      if(pos&&pos.length){
        // par morceaux de 200 000 triangles, un par image : l'écran ne fige pas à l'envoi vers la carte
        const mat=new THREE.MeshPhongMaterial({color:couleur||0xd8dce4,shininess:20,side:THREE.DoubleSide});
        const grp=new THREE.Group();grp.userData.mat=mat;scene.add(grp);formes.set(cle,grp);
        const pas=200000*9;let a=0;
        const suite=()=>{
          if(!rd||formes.get(cle)!==grp||a>=pos.length)return;
          const b=Math.min(pos.length,a+pas),g=new THREE.BufferGeometry();
          g.setAttribute('position',new THREE.BufferAttribute(pos.subarray(a,b),3));g.setAttribute('normal',new THREE.BufferAttribute(nrm.subarray(a,b),3));
          const m=new THREE.Mesh(g,mat);m.frustumCulled=false;m.renderOrder=2;grp.add(m);a=b;demander();
          if(a<pos.length)setTimeout(suite,16);
        };
        suite();
      }
      demander();
    },
    teinte(cle,couleur){const m=formes.get(cle);if(m){m.userData.mat.color.set(couleur);demander();}},
    message(t){msg.textContent=t||'';},
    reglages(r){if(r.mode)mode=r.mode;if('inverse' in r)inverse=!!r.inverse;appliquer();},
    // etat(o) → 0 non coché, 1 coché, 2 survolé, 3 trouvé, 4 montré par sa vraie forme.
    // Dès qu'une place est à 1, 2 ou 3, celles à 0 passent en voile.
    colorer(etat){
      if(!D)return;
      const E=new Uint8Array(nOcc);let allume=false;
      for(let o=0;o<nOcc;o++){
        const e=etat(o)|0;E[o]=e;if(e&&e!==4)allume=true;
        const c=STTRI_COUL[e]||STTRI_COUL[0];
        for(let i=D.off[o]*3,f=D.off[o+1]*3;i<f;i+=3){col[i]=c[0];col[i+1]=c[1];col[i+2]=c[2];}
        if(ligOff&&(!dernierEtat||dernierEtat.E[o]!==e||!dernierEtat.lc)){const so=ligOff,cl=e&&e!==4?c:STTRI_GRIS_ARETE;
          for(let i=so[o]*3,f=so[o+1]*3;i<f;i+=3){lcol[i]=cl[0];lcol[i+1]=cl[1];lcol[i+2]=cl[2];}}
      }
      // seuls les morceaux dont une place a changé repartent vers la carte
      const P=dernierEtat&&dernierEtat.E,change=m=>{if(!P)return true;for(let o=m.userData.o0;o<m.userData.o1;o++)if(P[o]!==E[o])return true;return false;};
      pts.forEach(m=>{if(change(m))m.geometry.attributes.color.needsUpdate=true;});
      lig.forEach(m=>{if(change(m)||!(dernierEtat&&dernierEtat.lc))m.geometry.attributes.color.needsUpdate=true;});
      dernierEtat={etat,E,allume,lc:!!ligOff};
      appliquer();
    },
    cadrer:()=>cadrer(true),
    cadrerSur,
    detruire(){
      try{if(ro)ro.disconnect();}catch(e){}
      try{formes.forEach(m=>{m.children.forEach(x=>x.geometry.dispose());m.userData.mat.dispose();});formes.clear();}catch(e){}
      try{[...pts,...lig,detail].forEach(x=>{if(!x)return;x.geometry.dispose();(Array.isArray(x.material)?x.material:[x.material]).forEach(m=>m.dispose());});}catch(e){}
      try{rd.dispose();rd.forceContextLoss();}catch(e){}
      rd=null;D=null;
    }
  };
}
