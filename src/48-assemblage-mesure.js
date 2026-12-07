/* ---------- mesures entre pièces d'un assemblage (V0.29.0) ----------
   Le geste et les calculs sont ceux de la pièce (Ctrl+clic, faceSelect et measurePair, 90), en
   Modéliser comme en Assembler ; ce fichier leur donne les pièces affichées (composant actif,
   enfants, fantômes) : distance exacte entre faces parallèles, entraxe de deux cylindres, axe ↔ face, angle entre
   faces ; sinon distance entre les points cliqués. Un clic seul sur un cylindre donne son Ø.
   Géométrie EXACTE sans rejeu ni noyau : chaque instantané de composant porte, pour chaque face
   de ses maillages, son plan ou son cylindre (it.fg, capturé en fin de rejeu par asmFaceTable,
   gardé en cache avec l'image) ; la mesure le place par la matrice de l'instance cliquée.
   Faces d'autres types (tores, splines) ou image sans table : distance entre points cliqués. */
function asmFaceTable(b){
  // Plan / cylindre exact de chaque groupe de faces du maillage du corps b (ordre de
  // geometry.userData.occGroups), dans le repère du maillage affiché → [{k,…}|null] ou null
  try{
    if(!(typeof occHas==='function'&&occHas())||!b||!b.mesh||!b.mesh.geometry)return null;
    const groups=(b.mesh.geometry.userData||{}).occGroups||[];if(!groups.length)return null;
    let shape=null;
    if(b.kind==='body'&&b.shape&&occLive&&occLive.shape)shape=b.shape;
    else if(b.kind==='import'){const e=importGeom.get(b.ref||b.id);if(e&&e.brep)shape=e.brep;}
    if(!shape)return null;
    b.mesh.updateMatrixWorld(true);
    let M=b.mesh.matrixWorld;
    // V1.6.16 : STEP seulement déplacé (20-72) — son solide est refait à chaque rejeu (table relue : 2 s sur
    // nha5289602_asm, à chaque esquisse ouverte) ; mêmes faces, même ordre que l'import : table lue sur le
    // solide de l'IMPORT, déplacement en plus, et gardée avec lui
    let rig=false;
    try{const RG=b.kind==='body'&&typeof occRigidOf!=='undefined'&&(b.mesh.geometry.userData||{}).occRigide?occRigidOf.get(b.shape):null;
      if(RG&&RG.entry&&RG.entry.brep){shape=RG.entry.brep;M=M.clone().multiply(occRigidMatrix(RG.F));rig=true;}}catch(e){}
    const N=new THREE.Matrix3().getNormalMatrix(M);
    // V1.3.41 : STEP resté tel quel — table gardée avec son solide (même maillage, même placement)
    const mk=(b.kind==='import'||rig)?Array.from(M.elements).map(v=>+(+v).toFixed(9)).join(',')+'|'+groups.length+'|'+(groups[0]&&groups[0].start)+'|'+(groups[groups.length-1].start):null;
    if(mk){const c=asmFaceTableMemo.get(shape);if(c&&c.k===mk)return c.out;}
    const res=asmFaceTableCalc(shape,groups,M,N);
    if(mk&&res)asmFaceTableMemo.set(shape,{k:mk,out:res});
    return res;
  }catch(e){return null;}
}
const asmFaceTableMemo=new WeakMap();
/* V1.6.20 (Fred, 07/12, gros STEP percé : « Secondes du perçage ») : le solide d'un corps est refait à chaque
   rejeu, et la table relisait le plan / cylindre de ses 21 600 faces (2 s). L'affichage vient de calculer
   l'empreinte de chaque face (occEmpDeSolide, 20-25, même ordre) : même empreinte = même face = même réponse,
   gardée d'un rejeu à l'autre. Sans empreintes (noyau, voie des facettes coupée) : lecture directe, comme avant. */
let asmCanonMemo=new Map();const ASM_CANON_MAX=120000;
function asmFaceTableCalc(shape,groups,M,N){
  try{
    let emp=null;try{emp=typeof occEmpDeSolide!=='undefined'?occEmpDeSolide.get(shape)||null:null;}catch(e){emp=null;}
    if(asmCanonMemo.size>ASM_CANON_MAX)asmCanonMemo=new Map();
    const want=new Map();groups.forEach((g,i)=>{if(!want.has(g.f))want.set(g.f,[]);want.get(g.f).push(i);});
    const out=new Array(groups.length).fill(null);
    const r6=v=>[+v.x.toFixed(6),+v.y.toFixed(6),+v.z.toFixed(6)];
    const ex=new occt.TopExp_Explorer_2(shape,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
    let k=0;
    try{
      while(ex.More()){
        if(want.has(k)){
          let f=null;
          try{
            f=occFaceCur(ex);
            // V1.3.48 : plan / cylindre reconnu aussi sur une face B-spline (corps passé en NURBS, STEP) — 90-10
            const ke=emp&&emp[k]!=null?emp[k]:null;
            let Q=ke!==null?asmCanonMemo.get(ke):undefined;
            if(Q===undefined){Q=occFaceCanon(f)||null;if(ke!==null)asmCanonMemo.set(ke,Q);}
            let G=null;
            if(Q&&Q.k==='cyl'){
              const C=new THREE.Vector3(...Q.c).applyMatrix4(M),A=new THREE.Vector3(...Q.a).applyMatrix3(N).normalize();
              G={k:'cyl',c:r6(C),a:r6(A),r:+Q.r.toFixed(6)};
            }else if(Q){
              const P=new THREE.Vector3(...Q.p).applyMatrix4(M),n=new THREE.Vector3(...Q.n).applyMatrix3(N).normalize();
              G={k:'plan',p:r6(P),n:r6(n)};
            }
            if(G)want.get(k).forEach(i=>{out[i]=G;});
          }catch(e){}
          finally{try{if(f)f.delete();}catch(e){}}
        }
        k++;ex.Next();
      }
    }finally{try{ex.delete();}catch(e){}}
    return out;
  }catch(e){return null;}
}
function asmFgNorm(fg,n){
  // Table relue (cache, fichier) : même longueur que les groupes, entrées vérifiées
  if(!Array.isArray(fg)||fg.length!==n)return null;
  const v3=a=>Array.isArray(a)&&a.length===3&&a.every(x=>typeof x==='number'&&isFinite(x));
  return fg.map(G=>{
    if(G&&G.k==='cyl'&&v3(G.c)&&v3(G.a)&&isFinite(+G.r)&&+G.r>0)return {k:'cyl',c:G.c,a:G.a,r:+G.r};
    if(G&&G.k==='plan'&&v3(G.p)&&v3(G.n))return {k:'plan',p:G.p,n:G.n};
    return null;
  });
}
/* V1.6.19 (Fred, 07/12, capture d'une cote en biais « 59.87 mm » : « La mesure entre un import et une pièce n'est
   toujours pas perpendiculaire aux faces ! ») : les pièces d'un STEP rendues transparentes sont dessinées dans
   l'assemblage en maillages à part (importGlassSplit, 90-30), sans leurs groupes de faces ni leur table de
   faces exactes : toute mesure prise sur l'une d'elles retombait sur la distance entre les deux points cliqués.
   Ici, le maillage à part reprend, dans l'ordre où ses triangles ont été copiés, les groupes de faces d'origine
   et, pour chacun, la face exacte (plan / cylindre) de la table du corps. */
function asmGlassFaces(x,grp,fg){
  // x : {geo, L (groupes d'origine copiés, dans l'ordre), nt (triangles du maillage d'origine)} ;
  // grp / fg : groupes et table du corps → {grp, fg} du maillage à part, ou null
  try{
    if(!x||!x.geo||!Array.isArray(x.L)||!Array.isArray(grp)||!Array.isArray(fg)||fg.length!==grp.length)return null;
    const de=new Map();grp.forEach((q,i)=>de.set(q.start,i));
    const nt=x.nt>0?x.nt:Infinity,G=[],F=[];let k=0;
    for(const gr of x.L){
      const c=Math.min(gr.count,nt-gr.start);if(!(c>0))continue;
      const i=de.get(gr.start);
      G.push({start:k,count:c,f:gr.f});F.push(i!=null&&grp[i].f===gr.f?(fg[i]||null):null);k+=c;
    }
    const p=x.geo.attributes&&x.geo.attributes.position;
    if(!G.length||(p&&Number.isFinite(+p.count)&&(+p.count/3|0)!==k))return null;
    return {grp:G,fg:F};
  }catch(e){return null;}
}
function asmGrpNorm(g){
  // Groupes de faces relus : {start, count, f} entiers positifs
  if(!Array.isArray(g))return null;
  const ok=g.every(x=>x&&Number.isInteger(x.start)&&Number.isInteger(x.count)&&Number.isInteger(x.f)&&x.start>=0&&x.count>=0&&x.f>=0);
  return ok?g.map(x=>({start:x.start,count:x.count,f:x.f})):null;
}
/* ── ce que la mesure voit des composants dessinés dans la vue ── */
function asmMeasStop(quiet){
  asmMesCgSig=''; // pièces redessinées : les plans créés montrés seront replacés (V1.3.32)
  if(!mesEnCours())return;
  clearMeasure();
  if(!quiet){try{faceEl.textContent='Mesure effacée.';}catch(e){}}
}
function asmMeasVue(){
  // Assembler : tout ce qui est placé ; Modéliser : ce qui est autour de la pièce
  const G=asmMode==='asm'?asmSceneGet().getObjectByName('asmOcc'):scene.getObjectByName('asmCtx');
  return G&&G.visible!==false?G:null;
}
function asmMeasHits(hits){
  // Rayon rayc déjà placé. Raycast d'origine : les pièces non sélectionnables l'ont neutralisé (asmFill, 47)
  const G=asmMeasVue();if(!G)return;
  G.updateMatrixWorld(true);
  G.traverseVisible(m=>{if(m.isMesh&&m.userData&&m.userData.rd){try{THREE.Mesh.prototype.raycast.call(m,rayc,hits);}catch(err){}}});
}
function asmMeasEdgeSegs(){
  // Arêtes exactes des composants affichés (_snap.pedges), placées une fois par dessin
  const G=asmMeasVue();if(!G)return [];
  let out=[];
  G.children.forEach(g=>{
    const u=g.userData;if(!u||!u.path||u.kind==='ghost')return;
    if(!u.mesSegs){
      const c=asmComp(asmPathComp(u.path)),E=(c&&c._snap&&c._snap.pedges)||[],v=new THREE.Vector3();
      g.updateMatrixWorld(true);
      u.mesSegs=E.map(x=>x.pts.map(p=>{v.set(p[0],p[1],p[2]).applyMatrix4(g.matrixWorld);return [v.x,v.y,v.z];}));
    }
    out=out.concat(u.mesSegs);
  });
  return out;
}
function asmMeasGeom(m,fi){
  // Plan / cylindre exact de la face cliquée, dans la scène d'assemblage (format occFaceGeom, 90)
  const fg=m&&m.userData.fg,grp=m&&m.geometry&&(m.geometry.userData||{}).occGroups;
  if(!fg||!grp||fi==null)return null;
  const gi=grp.findIndex(g=>fi>=g.start&&fi<g.start+g.count);if(gi<0)return null;
  const G=fg[gi];if(!G)return null;
  m.updateMatrixWorld(true);
  const M=m.matrixWorld,N=new THREE.Matrix3().getNormalMatrix(M);
  if(G.k==='cyl')return {kind:'cyl',center:new THREE.Vector3(...G.c).applyMatrix4(M),axis:new THREE.Vector3(...G.a).applyMatrix3(N).normalize(),r:G.r};
  return {kind:'plan',p:new THREE.Vector3(...G.p).applyMatrix4(M),n:new THREE.Vector3(...G.n).applyMatrix3(N).normalize()};
}
function asmMeasName(m){
  // « Châssis:1 › Roue:2 » (chemin de l'instance) ; le composant actif lui-même : son nom
  const path=m&&m.userData.ipath;if(!asm||!Array.isArray(path))return 'pièce';
  if(!path.length)return (asmRoot()||{}).name||'pièce';
  const n=[];let c=asmRoot();
  for(const id of path){const o=c&&c.occ.find(q=>q.id===id);if(!o)break;n.push(o.name);c=asmComp(o.comp);}
  return n.join(' › ')||'pièce';
}
/* ── V1.3.32 : plans créés des pièces dans la mesure (Fred, 03/12 : « Dans l'assemblage aussi ? ») ──
   Vue Assembler, ou autour de la pièce en Modéliser : tant que Ctrl est tenu (geste de mesure), les
   plans de construction des composants dessinés (un plan, les 3 plans d'un repère ; masqués
   compris : la vue Assembler n'a pas d'œil pour eux) apparaissent, placés par l'instance, et se prennent par Ctrl+clic comme un plan
   de la pièce (90-10 mesPlanAt). Ctrl relâché : seul le plan pris dans la mesure reste. */
let asmMesCgGrp=null,asmMesCgOn=false,asmMesCgSig='';
function asmMesCgPlans(){
  // → [{key, nom, O, N, U, V, h}] : plans des composants dessinés, dans la scène affichée
  const G=asmMeasVue();if(!G||!asm)return [];
  const out=[];
  G.children.forEach(g=>{
    const u=g.userData;if(!u||!Array.isArray(u.path)||u.kind==='ghost')return;
    const c=asmComp(asmPathComp(u.path));if(!c||!c.doc)return;
    const d=asmMode==='asm'&&asmComp(asm.active)===c?doc:c.doc; // composant actif : son document vivant
    const L=(d.cgeo||[]).filter(el=>el&&el.fr&&(el.kind==='plane'||el.kind==='frame'));
    if(!L.length)return;
    g.updateMatrixWorld(true);
    const M=g.matrixWorld,Nm=new THREE.Matrix3().getNormalMatrix(M);
    const box=new THREE.Box3();g.traverse(m=>{if(m.isMesh)box.expandByObject(m);});
    const ctr=box.isEmpty()?new THREE.Vector3().setFromMatrixPosition(M):box.getCenter(new THREE.Vector3());
    const h=box.isEmpty()?25:Math.max(10,0.6*box.getSize(new THREE.Vector3()).length()/Math.sqrt(3));
    const inst=asmMeasName({userData:{ipath:u.path}});
    L.forEach(el=>(el.kind==='plane'?[null]:['XY','XZ','YZ']).forEach(sub=>{
      const F=sub?cgFrameSub(el.fr,sub).plane:{o:el.fr.o,u:el.fr.x,v:el.fr.y,n:el.fr.z};
      const P=a=>new THREE.Vector3(a[0],a[1],a[2]);
      out.push({key:u.path.join('/')+'#'+el.id+'|'+(sub||''),nom:(el.name||'Plan')+(sub?' · '+sub:'')+' — '+inst,
        O:P(F.o).applyMatrix4(M),N:P(F.n).applyMatrix3(Nm).normalize(),U:P(F.u).applyMatrix3(Nm).normalize(),V:P(F.v).applyMatrix3(Nm).normalize(),
        h:sub?h*0.35:h,ctr:sub?null:ctr});
    }));
  });
  return out;
}
function asmMesCgPl(E,point){
  // plan de mesure (format mesPlanDe / mesCgPlanDe, 90-10)
  return {plane:E.nom,cg:E.key,sub:null,mesh:null,faceIndex:-1,point:(point||E.O).clone(),geom:{kind:'plan',p:E.O.clone(),n:E.N.clone()}};
}
function asmMesCgVoir(on,force){
  // Ctrl tenu : tous les plans ; sinon celui de la mesure seulement. Redessiné si l'état change.
  asmMesCgOn=!!on;
  const G=asmMeasVue(),pris=mesPlan&&mesPlan.cg&&String(mesPlan.cg).indexOf('#')>=0?mesPlan.cg:'';
  const sig=(G?G.uuid:'-')+'|'+(asmMesCgOn?1:0)+'|'+pris;
  if(!force&&sig===asmMesCgSig&&(!asmMesCgGrp||asmMesCgGrp.parent))return;
  asmMesCgSig=sig;
  if(asmMesCgGrp){asmMesCgGrp.removeFromParent();asmMesCgGrp.traverse(o=>{try{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();}catch(e){}});asmMesCgGrp=null;}
  if(!G||!G.parent||(!asmMesCgOn&&!pris))return;
  const L=asmMesCgPlans().filter(E=>asmMesCgOn||E.key===pris);if(!L.length)return;
  const grp=new THREE.Group();grp.name='asmMesCg';
  L.forEach(E=>{
    const sel=E.key===pris,col=sel?CG_COL_SEL:CG_COL;
    let c=E.O.clone();
    if(E.ctr){const d=E.ctr.clone().sub(E.O);c.addScaledVector(E.U,d.dot(E.U)).addScaledVector(E.V,d.dot(E.V));}
    else c.addScaledVector(E.U,E.h).addScaledVector(E.V,E.h); // plan d'un repère : quart au coin, comme le repère
    const pts=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>c.clone().addScaledVector(E.U,a*E.h).addScaledVector(E.V,b*E.h));
    const ge=new THREE.BufferGeometry();const arr=[];[0,1,2,0,2,3].forEach(i=>arr.push(pts[i].x,pts[i].y,pts[i].z));
    ge.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));
    const m=new THREE.Mesh(ge,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:sel?0.32:0.14,side:THREE.DoubleSide,depthWrite:false}));
    m.userData.asmCg=E;m.renderOrder=960;grp.add(m);
    const ln=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:col,transparent:true,opacity:sel?1:0.8,depthTest:false}));
    ln.raycast=()=>{};ln.renderOrder=999;grp.add(ln); // contour vu à travers les pièces : le plan est souvent dedans
  });
  G.parent.add(grp);asmMesCgGrp=grp;
}
function asmMesCgHits(){
  // rayc déjà placé → touches sur les plans montrés, la plus proche d'abord
  if(!asmMesCgGrp||!asmMesCgGrp.parent)return [];
  asmMesCgGrp.updateMatrixWorld(true);
  const ms=asmMesCgGrp.children.filter(o=>o.isMesh&&o.userData.asmCg);
  return rayc.intersectObjects(ms,false);
}
function asmMesCgPlanAt(e){
  if(!asmMesCgOn)asmMesCgVoir(true); // Ctrl+clic sans mouvement de souris : plans montrés d'abord
  const r=renderer.domElement.getBoundingClientRect();
  rayc.setFromCamera(new THREE.Vector2(((e.clientX-r.left)/r.width)*2-1,-((e.clientY-r.top)/r.height)*2+1),camera);
  const hits=asmMesCgHits().filter(h=>!(mesPlan&&mesPlan.cg===h.object.userData.asmCg.key)); // plan déjà pris : on vise à travers
  if(!hits.length)return null;
  const h=hits[0],pl=asmMesCgPl(h.object.userData.asmCg,h.point);
  const f=mesPick(e);if(f&&f.distance<h.distance-0.05)return null; // une face devant le plan passe d'abord (plan collé sur une face : le plan)
  return pl;
}
