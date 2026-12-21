// Esquisse 2D (1/5) : création, références projetées, ouverture/fermeture, vue SVG, état d'édition.
/* ---------- esquisse 2D ---------- */
let skEdit=null, skAnteriorGhost=null;
let skTreeFoldSave=null; // arborescence : état avant l'ouverture (null = rien à restaurer)
let skFaoFoldSave=null;  // menu FAO : ouvert avant l'entrée ? (null = rien à restaurer)
function newSketch(preset){
  // élément de construction sélectionné (plan, plan d'un repère) : l'esquisse se pose dessus
  if(preset==null&&sel&&sel.kind==='cg'&&cgGet(sel.id)){newSketchOnCg(sel.id,sel.sub||null);return;}
  const isPlane=p=>typeof p==='string'&&['XY','XZ','YZ'].includes(p.toUpperCase());
  let pl=isPlane(preset)?preset.toUpperCase():((sel.kind==='plane'&&isPlane(sel.id))?sel.id:null);
  if(!pl)pl='XY'; // défaut plan XY (plus de prompt) — double-clic sur un plan de l'arborescence = esquisse dessus
  const sk={id:uid('sk'),name:'Esquisse '+(doc.sketches.length+1),plane:pl,entities:[],points:{},constraints:[],dims:[],seq:1,visible:true,origin:[0,0,0],at:cgAtNow()};
  ensureSketchBasis(sk);
  doc.sketches.push(sk);markDirty();rebuild();openSketch(sk.id);
}
function sketchFaceLabel(sk){
  if(!sk)return '?';
  if(sk.fao)return 'XY du posage'; // V0.23.20 : esquisse FAO
  if(sk.plane==='CG'){const el=sk.cg&&cgGet(sk.cg.id);return (el?el.name:'construction ?')+(sk.cg&&sk.cg.sub?' · '+sk.cg.sub:'');}
  if(sk.plane==='FACE'&&sk.origin&&sk.planFige)return 'plan figé @('+sk.origin.map(v=>(+v).toFixed(1)).join(', ')+')'; // V0.99.82 : lien à la face coupé
  if(sk.plane==='FACE'&&sk.origin)return 'FACE @('+sk.origin.map(v=>(+v).toFixed(1)).join(', ')+')'+(sk.host&&sk.host.name?' · '+sk.host.name:(!(sk.host&&sk.host.feat)&&sk.hostFace&&sk.hostFace.nom?' · '+(sk.hostFace.name||'face nommée'):''));
  return sk.plane;
}
function newSketchOnCg(id,sub){
  // Esquisse sur un plan de construction, ou sur un plan (XY, XZ, YZ) d'un repère de construction.
  // plane:'CG' : origin/axU/axV/axN sont recopiés de l'élément à chaque rejeu (cgSyncSketch) —
  // l'esquisse suit le plan quand il bouge. Le reste du code ne voit qu'une base, comme une face.
  if(skEdit)return;
  const el=cgGet(id);if(!el)return;
  if(el.kind==='frame'&&!(sub&&CG_O_PLANES[sub]))sub='XY';
  if(el.kind!=='plane'&&el.kind!=='frame'){try{faceEl.textContent='Esquisse : choisissez un plan (ou un plan de repère), pas un '+cgKindLabel(el).toLowerCase()+'.';}catch(e){}return;}
  if(el.kind==='plane')sub=null;
  const sk={id:uid('sk'),name:'Esquisse '+(doc.sketches.length+1),plane:'CG',cg:sub?{id,sub}:{id},
    entities:[],points:{},constraints:[],dims:[],seq:1,visible:true,origin:[0,0,0],at:cgAtNow()};
  cgSyncSketch(sk);
  if(!sk.axN){try{faceEl.textContent='Esquisse : « '+el.name+' » n’est pas résolu ('+(el.msg||'référence perdue')+').';}catch(e){}return;}
  doc.sketches.push(sk);markDirty();rebuild();openSketch(sk.id);
  try{faceEl.textContent='Esquisse '+sk.name+' posée sur '+sketchFaceLabel(sk)+' — elle suivra le plan s’il bouge.';}catch(e){}
}
function skFacePlacement(s,lim){
  // Plan d'une esquisse posée sur la face cliquée s={mesh,point,faceIndex} : {pt,n,u,v,origin,host}
  // (création, et « Changer de face » d'une esquisse existante). lim : rang limite des hôtes.
  const nrm=faceNormalWorld(s.mesh,s.faceIndex);
  if(!nrm)return{err:'normale illisible.'};
  const pt=(s.point||new THREE.Vector3()).clone();
  const n=nrm.clone().normalize();
  // origine = repère global projeté sur le plan (raycast validé) → projections symétriques
  // (jamais le point de clic : voir faceSketchOrigin — centroïde de face en repli déterministe)
  // V0.78.1 : l'origine de la PIÈCE projetée sur le plan, même hors de la face cliquée (comme
  // Fusion) — avant, une face qui ne la contenait pas prenait son propre centre et les axes de
  // l'esquisse ne tombaient plus sur ceux de la pièce (retour du 10/11/2026). Repli sur l'ancienne
  // règle seulement si la face porteuse ne se retrouve pas depuis cette origine (flanc latéral).
  let origin=n.clone().multiplyScalar(n.dot(pt));
  // axes alignés sur l'esquisse parallèle parente (sinon X global projeté)
  const{u,v}=basisOnFace(n,faceRefU(n));
  // face verticale / inclinée : v vers le HAUT (Z du monde) — sinon l'esquisse s'ouvrait à l'envers
  // (face arrière, face −X…). Demi-tour dans le plan : u reste aligné sur le repère parent.
  if(Math.abs(n.z)<0.95&&v.z<-1e-6){u.negate();v.negate();}
  // host : face porteuse nommée (antériorité) — fait suivre l'esquisse quand la porteuse bouge
  // x/y stockés depuis l'origine (pas le point de clic) pour ne pas dériver
  // origine hors de la face cliquée (fond de rainure sous un îlot) : la face sous le CLIC
  const limH=(lim!=null)?lim:tlIdx(); // marqueur temps actif : seules les fonctions rejouées peuvent porter
  // V1.3.41 : la face exacte d'abord (findHostOnPlane) — sinon une face parallèle à moins de 1 mm
  // (dessus avant une découpe de 0,05) devenait porteuse et l'esquisse sautait sur son plan.
  let host=findHostOnPlane(origin,n,[pt],limH);
  if(!host){let hp=null;try{hp=findHostForFace(pt,n,undefined,limH);}catch(e){}
    if(hp){origin=faceSketchOrigin(s.mesh,n,pt,s.faceIndex);host=findHostOnPlane(origin,n,[pt],limH);}}
  return{pt,n,u,v,origin,host};
}
function newSketchOnFace(){
  if(skEdit)return;
  // Priorité : face mesurée / sélectionnée, sinon pick au centre de l'écran
  let s=selFaces&&selFaces.length?selFaces[0]:null;
  if(!s){
    // tente un pick au centre du viewport
    const el=renderer.domElement,r=el.getBoundingClientRect();
    const fake={clientX:r.left+r.width/2,clientY:r.top+r.height/2};
    const h=pick(fake);
    if(h)s={mesh:h.object,point:h.point.clone(),faceIndex:h.faceIndex};
  }
  if(!s||!s.mesh){faceEl.textContent='Esquisse sur face : cliquez d\u2019abord une face (clic simple), puis re-cliquez « Esquisse ».';return;}
  const P=skFacePlacement(s);
  if(P.err){faceEl.textContent='Esquisse sur face : '+P.err;return;}
  const{pt,n,u,v,origin,host}=P;
  const sk={id:uid('sk'),name:'Esquisse '+(doc.sketches.length+1)+' (face)',plane:'FACE',
    entities:[],points:{},constraints:[],dims:[],seq:1,visible:true,at:cgAtNow(),
    origin:[+origin.x.toFixed(3),+origin.y.toFixed(3),+origin.z.toFixed(3)],
    axU:[u.x,u.y,u.z],axV:[v.x,v.y,v.z],axN:[n.x,n.y,n.z],
    host:host?hostFields(host,entName('face')):null};
  if(!host)sk.hostFace={pos:[+pt.x.toFixed(3),+pt.y.toFixed(3),+pt.z.toFixed(3)]}; // nommée au 1er rejeu (skFaceNommeeSuit)
  doc.sketches.push(sk);markDirty();rebuild();openSketch(sk.id);
  faceEl.textContent='Esquisse '+sk.name+' posée sur '+(sk.host&&sk.host.name||'face')+' (normale '+n.x.toFixed(2)+','+n.y.toFixed(2)+','+n.z.toFixed(2)+') · origine '+sk.origin.join(', ')+' (repère projeté). Dessinez puis extrudez le long de la normale.';
}
function faceNormalWorld(mesh,fi){
  try{
    const g=mesh.geometry;if(!g||!g.attributes.position)return null;
    const p=g.attributes.position,a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
    if(g.index&&fi!==undefined){a.fromBufferAttribute(p,g.index.getX(fi*3));b.fromBufferAttribute(p,g.index.getX(fi*3+1));c.fromBufferAttribute(p,g.index.getX(fi*3+2));}
    else{ // non indexé : fi = n° triangle
      const t=(fi||0)*3;a.fromBufferAttribute(p,t);b.fromBufferAttribute(p,t+1);c.fromBufferAttribute(p,t+2);
    }
    const e1=new THREE.Vector3().subVectors(b,a),e2=new THREE.Vector3().subVectors(c,a);
    const nl=new THREE.Vector3().crossVectors(e1,e2);
    if(nl.length()<1e-12)return null;nl.normalize();
    // passage monde (normalMatrix)
    const nm=new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
    nl.applyMatrix3(nm).normalize();
    return nl;
  }catch(e){return null;}
}

// Calcule les propriétés géométriques d'une face (centre, normale, aire) pour le suivi d'identité
function getFaceProps(mesh,fi){
  try{
    const g=mesh.geometry;if(!g||!g.attributes.position)return null;
    const p=g.attributes.position,a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
    if(g.index&&fi!==undefined){a.fromBufferAttribute(p,g.index.getX(fi*3));b.fromBufferAttribute(p,g.index.getX(fi*3+1));c.fromBufferAttribute(p,g.index.getX(fi*3+2));}
    else{const t=(fi||0)*3;a.fromBufferAttribute(p,t);b.fromBufferAttribute(p,t+1);c.fromBufferAttribute(p,t+2);}
    const e1=new THREE.Vector3().subVectors(b,a),e2=new THREE.Vector3().subVectors(c,a);
    const nl=new THREE.Vector3().crossVectors(e1,e2);
    const area=nl.length()*0.5;if(area<1e-12)return null;
    nl.normalize();
    const nm=new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
    nl.applyMatrix3(nm).normalize();
    const center=new THREE.Vector3().addVectors(a,b).add(c).multiplyScalar(1/3);
    const centerWorld=center.clone().applyMatrix4(mesh.matrixWorld);
    return{center:centerWorld,normal:nl,area};
  }catch(e){return null;}
}
let skShowRefs=false; // B : violet masqué par défaut — fantôme gris 2D suffit (⧉ projette ce que tu veux)
// Grille d'esquisse : masquée par défaut (les axes d'origine restent), état mémorisé d'une esquisse à l'autre
let skShowGrid=false;
try{skShowGrid=localStorage.getItem('minifusion_skGrid')==='1';}catch(e){}
function skConsumerIdx(sk){
  // Index (dans les fonctions visibles) de l'extrusion OU de la révolution qui
  // consomme l'esquisse, sinon -1. Le consommateur détermine l'antériorité des
  // références et des projections — révolution comprise (tlHostFeatureOfSketch
  // l'incluait déjà, la détection ne suivait pas).
  if(!sk)return -1;
  return (doc.features||[]).filter(f=>f.visible!==false)
    .findIndex(f=>((f.type==='extrude'||f.type==='revolve'||f.type==='sweep'||f.type==='loft'||f.type==='hole')&&skUsedBy(f,sk.id)));
}
function skFadeSaveRestore(){
  // Remet les opacités d'origine mémorisées par skApplyFade (idempotent).
  bodies.forEach(b=>{
    if(b._savedOpacity!=null&&b.mesh&&b.mesh.material){
      b.mesh.material.opacity=b._savedOpacity; b.mesh.material.transparent=b._savedTransparent;
      delete b._savedOpacity; delete b._savedTransparent;
    }
  });
}
function skApplyFade(){
  // (Re)pose le fondu de la session d'esquisse sur l'état ACTUELLEMENT affiché.
  // skEdit._fade : 'bodies' = corps en fondu SK_FACE_ALPHA · 'ghost' = corps masqués +
  // fantôme antérieur · null = rien (hors session). Re-appelé après chaque rebuild :
  // le rejeu régénère les matériaux et volerait sinon le fondu.
  if(!skEdit)return;
  skFadeSaveRestore();
  if(skEdit._fade==='bodies'){
    bodies.forEach(b=>{
      if(!b.ghost&&b.mesh&&b.mesh.visible&&b.mesh.material){
        b._savedOpacity=b.mesh.material.opacity; b._savedTransparent=b.mesh.material.transparent;
        // Fondu via la MÊME écriture que la slider du corps : la pièce reste lisible
        // (éclat compensé), et un corps déjà translucide devient plus voilé, pas plus sombre.
        // Faces TRÈS atténuées : ce sont les arêtes (skEdgesSync) qui montrent la pièce.
        setMatAlpha(b.mesh.material,Math.min(bodyOpOf(b.bodyId||b.id),SK_FACE_ALPHA));
      }
    });
  }else if(skEdit._fade==='ghost'){
    bodies.forEach(b=>{ if(!b.ghost&&b.mesh) b.mesh.visible=false; });
  }
  skEdgesSync();
}
// Pièce dans l'esquisse « comme en 3D, en transparence » : faces à peine teintées, TOUTES les
// arêtes tracées — nettes devant, estompées derrière (vues à travers la matière). Arêtes du
// solide affiché (mode 'bodies') ou de l'état antérieur rejoué (mode 'ghost', skAnteriorEdges, hors du document : jamais sauvé).
const SK_FACE_ALPHA=0.2;
let skAnteriorEdges=null;
function skEdgesDrop(){
  const g=scene.getObjectByName('skEdges');
  if(g){scene.remove(g);try{g.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}catch(e){}}
}
function skEdgesSync(){
  skEdgesDrop();
  if(!skEdit||!skEdit._fade)return;
  let data=skEdit._fade==='ghost'?(skAnteriorEdges||[]):null;
  if(!data){const em=edgeMode;edgeMode='on';try{data=edgeOverlayData()||[];}catch(e){data=[];}finally{edgeMode=em;}}
  const pos=[];
  for(const d of data){
    const pts=d&&d.pts;if(!pts||pts.length<2)continue;
    const M=(d.mw&&d.mw.elements)||null;
    const put=p=>{let x=+p[0],y=+p[1],z=+p[2];
      if(M){const X=x,Y=y,Z=z;x=M[0]*X+M[4]*Y+M[8]*Z+M[12];y=M[1]*X+M[5]*Y+M[9]*Z+M[13];z=M[2]*X+M[6]*Y+M[10]*Z+M[14];}
      pos.push(x,y,z);};
    for(let i=0;i+1<pts.length;i++){put(pts[i]);put(pts[i+1]);}
  }
  if(!pos.length)return;
  try{
    const clair=document.body&&document.body.getAttribute('data-theme')==='clair';
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    const grp=new THREE.Group();grp.name='skEdges';
    // gris doux (le blanc pur écrasait l'esquisse) : arêtes vues gris clair, arêtes cachées gris plus sombre
    const back=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:clair?0xa3a9b2:0x5a616c,transparent:true,opacity:0.5,depthTest:false,depthWrite:false}));
    const front=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:clair?0x4a5059:0xa4abb5,transparent:true,opacity:0.9,depthTest:true,depthWrite:false}));
    back.renderOrder=989;front.renderOrder=990;back.raycast=()=>{};front.raycast=()=>{};
    grp.add(back);grp.add(front);scene.add(grp);
  }catch(e){}
  const eo=scene.getObjectByName('edgeOverlay');if(eo)eo.visible=false; // pas de doublon avec les arêtes 3D
}
function skBRepPlanarRefs(shape){
  // Vrais contours sur le plan (lignes + arcs/cercles) — pas de polyligne 12 pts
  try{
    if(!shape||!skEdit||!occHas())return null;
    const {u,v,n,o}=sketchBasis(skEdit);
    const out=[];
    const SH=occt.TopAbs_ShapeEnum.TopAbs_SHAPE;
    const ex=new occt.TopExp_Explorer_2(shape, occt.TopAbs_ShapeEnum.TopAbs_EDGE, SH);
    while(ex.More() && out.length<4000){
      const e=occEdgeCur(ex);
      // V1.6.16 : tout ce que le noyau rend ici est libéré (STEP de 116 000 arêtes : autant d'objets
      // laissés à chaque esquisse ouverte)
      const tmp=[];let ad=null;
      try{
        ad=new occt.BRepAdaptor_Curve_2(e);
        const mid=ad.Value((ad.FirstParameter()+ad.LastParameter())/2);tmp.push(mid);
        if(Math.abs((mid.X()-o.x)*n.x+(mid.Y()-o.y)*n.y+(mid.Z()-o.z)*n.z)>0.12){ ex.Next(); continue; }
        const p0=ad.Value(ad.FirstParameter()), p1=ad.Value(ad.LastParameter());tmp.push(p0,p1);
        if(Math.abs((p0.X()-o.x)*n.x+(p0.Y()-o.y)*n.y+(p0.Z()-o.z)*n.z)>0.15 || Math.abs((p1.X()-o.x)*n.x+(p1.Y()-o.y)*n.y+(p1.Z()-o.z)*n.z)>0.15){ ex.Next(); continue; }
        // projette les extrémités
        const ax=(p0.X()-o.x)*u.x+(p0.Y()-o.y)*u.y+(p0.Z()-o.z)*u.z, ay=(p0.X()-o.x)*v.x+(p0.Y()-o.y)*v.y+(p0.Z()-o.z)*v.z;
        const bx=(p1.X()-o.x)*u.x+(p1.Y()-o.y)*u.y+(p1.Z()-o.z)*u.z, by=(p1.X()-o.x)*v.x+(p1.Y()-o.y)*v.y+(p1.Z()-o.z)*v.z;
        // cercle / arc ?
        let isCirc=false, cx=0, cy=0, r=0, a1=0, a2=0;
        try{
          const c=ad.Circle();tmp.push(c); r=c.Radius(); if(r>0.5){
            const loc=c.Location();tmp.push(loc);
            cx=(loc.X()-o.x)*u.x+(loc.Y()-o.y)*u.y+(loc.Z()-o.z)*u.z;
            cy=(loc.X()-o.x)*v.x+(loc.Y()-o.y)*v.y+(loc.Z()-o.z)*v.z;
            const axe=c.Axis(),dir=axe.Direction();tmp.push(axe,dir);
            if(Math.abs(Math.abs(dir.X()*n.x+dir.Y()*n.y+dir.Z()*n.z)-1)<0.02) isCirc=true;
          }
        }catch(e){}
        if(isCirc){
          // 2026-10-16-007 : cercle complet = arête FERMÉE (début = fin) ; arc orienté par son
          // vrai MILIEU (l'arête OCCT peut être parcourue en sens horaire → sans cela on
          // dessinait le COMPLÉMENT : arcs de congé concaves affichés en quasi-cercles).
          const mx=(mid.X()-o.x)*u.x+(mid.Y()-o.y)*u.y+(mid.Z()-o.z)*u.z, my=(mid.X()-o.x)*v.x+(mid.Y()-o.y)*v.y+(mid.Z()-o.z)*v.z;
          out.push(skArcRef(cx,cy,r,ax,ay,bx,by,mx,my));
        }else{
          out.push({x1:ax,y1:ay,x2:bx,y2:by});
        }
      }catch(e){}
      finally{try{if(ad)ad.delete();}catch(e2){}occDispose(tmp);occFree(e);}
      ex.Next();
    }
    try{ex.delete();}catch(e){}
    // une arête est visitée une fois PAR FACE adjacente : références dédoublonnées
    const seen=new Set(),uniq=[];const k=v=>(Math.round(v*1e4)/1e4).toFixed(4);
    out.forEach(r=>{let key;
      if(r.type==='circle')key='c'+k(r.cx)+','+k(r.cy)+','+k(r.r);
      else if(r.type==='arc')key='a'+k(r.cx)+','+k(r.cy)+','+k(r.r)+','+k(Math.cos(r.a1))+','+k(Math.sin(r.a1))+','+k(Math.cos(r.a2))+','+k(Math.sin(r.a2));
      else{const p=[k(r.x1)+','+k(r.y1),k(r.x2)+','+k(r.y2)].sort();key='l'+p.join(';');}
      if(!seen.has(key)){seen.add(key);uniq.push(r);}});
    return uniq.length?uniq:null;
  }catch(e){return null;}
}
/* V1.5.24 (Fred, 04/12 : arc de 3 822 km de rayon dans l'esquisse 4 de MERLIN-45-002, « issu d'un STEP
   issue de Créo je pense » ; « Oui, en lignes ») : une arête presque droite exportée en arc de cercle
   géant se projette en LIGNE — plus de centre à des milliers de km, fixé, dans l'esquisse. Presque
   droite = aucun point à plus de SK_ARC_DROIT de la corde (3 822 km sur 10 mm : 3·10⁻⁶ mm). */
const SK_ARC_DROIT=0.002;
function skPresqueDroit(ax,ay,bx,by,pts){
  const cl=Math.hypot(bx-ax,by-ay);if(!(cl>1e-6))return false;
  for(const p of pts){if(!p||!isFinite(p[0])||!isFinite(p[1]))return false;
    if(Math.abs((p[0]-ax)*(by-ay)-(p[1]-ay)*(bx-ax))/cl>SK_ARC_DROIT)return false;}
  return true;
}
function skArcRef(cx,cy,r,ax,ay,bx,by,mx,my){
  // Référence projetée d'une arête circulaire : cercle si fermée, sinon arc {a1,a2} tracé
  // en sens trigonométrique de a1 à a2 ET contenant le milieu réel (mx,my) de l'arête.
  if(skPresqueDroit(ax,ay,bx,by,[[mx,my]]))return{x1:ax,y1:ay,x2:bx,y2:by}; // V1.5.24 : arc géant → ligne (avant le test de fermeture, relatif au rayon)
  if(Math.hypot(bx-ax,by-ay)<Math.max(1e-6,Math.min(r*1e-6,1e-3)))return{type:'circle',cx,cy,r}; // V1.5.24 : fermée à 1 µm au plus (r·10⁻⁶ seul : 3,8 mm pour un rayon de 3 822 km)
  let a1=Math.atan2(ay-cy,ax-cx),a2=Math.atan2(by-cy,bx-cx);
  if(isFinite(mx)&&isFinite(my)&&!angInArc(Math.atan2(my-cy,mx-cx),a1,a2)){const t=a1;a1=a2;a2=t;}
  return{type:'arc',cx,cy,r,a1,a2};
}
function arcOrient(cx,cy,x1,y1,x2,y2,mx,my){
  // L'arc entité va TOUJOURS de pa à pb dans le sens trigonométrique (arcAngles), mais
  // l'arête OCCT source peut être parcourue « à l'envers » : sans cet échange on projeterait
  // le COMPLÉMENT de l'arête (l'inverse). On ordonne les extrémités pour que le secteur CCW
  // contienne le milieu réel de l'arête (jamais son complément).
  if(!isFinite(mx)||!isFinite(my))return[x1,y1,x2,y2];
  const a1=Math.atan2(y1-cy,x1-cx),a2=Math.atan2(y2-cy,x2-cx),am=Math.atan2(my-cy,mx-cx);
  if(angInArc(am,a1,a2))return[x1,y1,x2,y2];
  return[x2,y2,x1,y1];
}
// 2026-10-16-003 : cache des arêtes candidates PENDANT une passe de mise à jour des
// projections. Avant : chaque entité projetée rejouait le solide jusqu'à la fonction
// consommatrice (occFinalShape) puis relisait toutes ses arêtes — « Cavité Usinage » :
// 26 s pour modifier la 1re extrusion, dont 55 s CPU cumulés ici. Le solide ne change
// pas pendant la passe : une seule lecture par fonction consommatrice.
let _projEdgeCache=null;
// cache PERSISTANT (entre reconstructions) : clé = signature du préfixe de timeline vu par
// l'esquisse — un préfixe inchangé redonne les mêmes arêtes sans rejouer le solide.
const _projEdgePersist=new Map();
function projPrefixSig(idx){
  if(projImportsEnAttente())return null; // solide sans l'import : jamais mémorisé
  try{const F=(doc.features||[]).filter(f=>f.visible!==false).slice(0,idx);let s=(typeof occSkipFeat!=='undefined'&&occSkipFeat&&F.some(f=>f.id===occSkipFeat)&&occSkipFeat)||'';for(const f of F)s+=featSig(f)+';';return s;}catch(e){return null;}
}
function projEdgesFor(sk){
  // → tableau d'arêtes {pts,mid} (repère monde) du solide vu par l'esquisse, ou null
  let idx=-1;try{idx=skConsumerIdx(sk);}catch(e){idx=-1;}
  const LS=(idx>=0||!occHas())?null:occRefShape(),LV=occLive&&occLive.shape&&!occLive.autre?occLive:null; // V0.99.41 : import seul compris ; V1.6.30 : jamais le solide d'un autre composant
  const key=(idx>=0&&occHas())?'f'+idx:(LS?'live':null);
  if(!key)return null;
  if(_projEdgeCache&&_projEdgeCache.has(key))return _projEdgeCache.get(key);
  // V0.89.5 : esquisse pas encore consommée — arêtes du solide affiché, gardées par son empreinte
  const pk=key==='live'?(LV&&LV.sig&&!LV.incomplet&&!projImportsEnAttente()?'live|'+LV.sig:null):projPrefixSig(idx);
  // V1.6.36 : même empreinte mais AUTRE solide affiché (image du fichier puis rejeu exact, « Trochoïdal.conceptcad ») :
  // les arêtes gardées étaient celles de l'ancien canal — on les relit
  if(pk!=null&&_projEdgePersist.has(pk)){const ed=_projEdgePersist.get(pk);if(key!=='live'||ed._sh===LS){if(_projEdgeCache)_projEdgeCache.set(key,ed);return ed;}}
  let edges=null;
  if(key==='live'&&LV&&LV.incomplet)return null; // solide affiché calculé sans un import (ouverture)
  // V1.3.30 : faces bordées (e.fc) — projeter une face
  if(key==='live'){try{edges=nomsSurAretes(LS,occListEdges(LS));try{occFacesBordees(LS,edges);}catch(e){}}catch(e){edges=null;}}
  else{
    let FR=null;
    try{FR=occFinalShapeRef(idx);if(FR&&FR.shape){edges=nomsSurAretes(FR.shape,occListEdges(FR.shape));try{occFacesBordees(FR.shape,edges);}catch(e){}}}catch(e){edges=null;}
    // nettoyage APRÈS lecture (occCleanup supprime FR.shape)
    finally{if(FR){try{occCleanup(FR,null);}catch(e){}}}
  }
  if(_projEdgeCache)_projEdgeCache.set(key,edges);
  if(pk!=null&&edges){if(key==='live')try{Object.defineProperty(edges,'_sh',{value:LS,configurable:true});}catch(e){}_projEdgePersist.set(pk,edges);while(_projEdgePersist.size>24)_projEdgePersist.delete(_projEdgePersist.keys().next().value);}
  return edges;
}
/* V1.34.2 : ARÊTE PROJETÉE PUIS SUPPRIMÉE PLUS LOIN (Fred, 21/12, « STEP Test » : « l'esquisse 2 est faite avant
   la suppression du trou et de ses arêtes qui ont servi à positionner un point de perçage. Comme l'esquisse est
   faite avant, elle ne devrait pas être rouge quand je supprime après ses arêtes guides »). Une esquisse pas
   encore consommée voit le solide fini, une esquisse consommée celui d'avant sa fonction : une arête supprimée
   APRÈS la place où l'esquisse a été créée (sk.at) disparaissait de ce qu'elle voit, la projetée se raccrochait
   « à la plus proche » (⚠ à vérifier). Comme Fusion, l'arête est cherchée là où l'esquisse est née, mais
   seulement quand le solide vu ne l'a plus : rien ne change pour les esquisses dont les arêtes existent. */
function skPlaceIdx(sk){
  // → nombre de fonctions visibles rejouées avant la place de création de l'esquisse, si ce solide est plus
  // ancien que celui qu'elle voit ; sinon -1
  if(!sk||sk.at===undefined||typeof cgUpto!=='function')return -1;
  let a=-1;try{a=cgUpto(sk);}catch(e){return -1;}
  if(!(a>0))return -1;
  let c=-1;try{c=skConsumerIdx(sk);}catch(e){c=-1;}
  const vu=c>=0?c:(doc.features||[]).filter(f=>f.visible!==false).length;
  return a<vu?a:-1;
}
function projEdgesPlace(sk){
  // arêtes du solide à la place de création de l'esquisse (mêmes caches que projEdgesFor), ou null
  const a=skPlaceIdx(sk);
  if(a<0||!(typeof occHas==='function'&&occHas()))return null;
  const key='f'+a;
  if(_projEdgeCache&&_projEdgeCache.has(key))return _projEdgeCache.get(key);
  const pk=projPrefixSig(a);
  if(pk!=null&&_projEdgePersist.has(pk)){const ed=_projEdgePersist.get(pk);if(_projEdgeCache)_projEdgeCache.set(key,ed);return ed;}
  let edges=null,FR=null;
  try{FR=occFinalShapeRef(a);if(FR&&FR.shape){edges=nomsSurAretes(FR.shape,occListEdges(FR.shape));try{occFacesBordees(FR.shape,edges);}catch(e){}}}catch(e){edges=null;}
  finally{if(FR){try{occCleanup(FR,null);}catch(e){}}}
  if(_projEdgeCache)_projEdgeCache.set(key,edges);
  if(pk!=null&&edges){_projEdgePersist.set(pk,edges);while(_projEdgePersist.size>24)_projEdgePersist.delete(_projEdgePersist.keys().next().value);}
  return edges;
}
function projSourceAnterieure(sk,e){
  // → arêtes de la place de création si l'arête source (par son nom) n'est plus dans le solide vu mais y est ;
  // sinon undefined (le solide vu, comme avant)
  if(!e||!e.srcNom||e.ext)return undefined;
  if(skPlaceIdx(sk)<0)return undefined;
  let ed=null;try{ed=projEdgesFor(sk);}catch(x){ed=null;}
  if(ed&&nomsTrouveArete(ed,e.srcNom,e.srcMid)>=0)return undefined;
  let P=null;try{P=projEdgesPlace(sk);}catch(x){P=null;}
  return P&&nomsTrouveArete(P,e.srcNom,e.srcMid)>=0?P:undefined;
}
// FACE PORTEUSE NOMMÉE (V0.94.4) : une esquisse posée sur une face qui ne vient pas d'une extrusion
// (barquette importée puis soustraite, corps dérivé, combinaison…) n'avait aucun hôte : son plan
// restait figé et l'arbre n'en disait rien (« l'esquisse a perdu sa face »). Elle retient
// maintenant le NOM de sa face (sk.hostFace, 20-05) et suit son plan, comme une arête projetée.
const _skFacePersist=new Map();
function skFacesPlanesOf(shape){
  // faces planes du solide : {nom,n,p,c} (repère monde)
  const T=NOMS_TABLES.get(shape),out=[];
  let m=null;
  try{
    m=nomsCarteFaces(shape);if(!m)return null;
    const N=m.Size(),sameT=T&&T.f.length===N;
    for(let i=1;i<=N;i++){
      const x=nomsFaceCle(m,i);
      try{const d=occSurfDesc(x);if(d.k==='pl')out.push({nom:sameT?(T.f[i-1]||null):null,n:d.n,p:d.p,c:nomsCentre(x)});}
      catch(e){}
      finally{try{x.delete();}catch(e){}}
    }
  }catch(e){return null;}
  finally{try{if(m)m.delete();}catch(e){}}
  out.a=(T&&T.a)||{};
  return out;
}
function skFacesPlanes(sk){
  // faces planes du solide vu par l'esquisse (même règle d'antériorité que les projections)
  let idx=-1;try{idx=skConsumerIdx(sk);}catch(e){idx=-1;}
  const LS=(idx>=0||!occHas())?null:occRefShape(),LV=occLive&&occLive.shape&&!occLive.autre?occLive:null; // V0.99.41 : import seul compris ; V1.6.30 : jamais le solide d'un autre composant
  const key=(idx>=0&&occHas())?'f'+idx:(LS?'live':null);
  if(!key||(key==='live'&&LV&&LV.incomplet))return null;
  const pk=key==='live'?(LV&&LV.sig&&!projImportsEnAttente()?'live|'+LV.sig:null):projPrefixSig(idx);
  if(pk!=null&&_skFacePersist.has(pk))return _skFacePersist.get(pk);
  let FR=null,L=null;
  try{
    const shape=key==='live'?LS:((FR=occFinalShapeRef(idx))&&FR.shape);
    if(shape)L=skFacesPlanesOf(shape);
  }catch(e){L=null;}
  finally{if(FR){try{occCleanup(FR,null);}catch(e){}}}
  if(pk!=null&&L){_skFacePersist.set(pk,L);while(_skFacePersist.size>24)_skFacePersist.delete(_skFacePersist.keys().next().value);}
  return L;
}
function skFaceParNom(L,ref){
  // face de L désignée par ref.nom (anciens noms suivis, morceaux #1 #2 : le plus proche de ref.pos)
  let nom=ref.nom,g=0;
  while(!L.some(f=>f.nom===nom)&&L.a[nom]&&g++<8)nom=L.a[nom];
  let C=L.filter(f=>f.nom===nom);
  if(!C.length){const base=nom.replace(/(#\d+)+$/,'');C=L.filter(f=>f.nom&&(f.nom===base||f.nom.indexOf(nom+'#')===0||f.nom.indexOf(base+'#')===0));}
  if(!C.length)return null;
  if(C.length===1||!Array.isArray(ref.pos))return C[0];
  let b=C[0],bd=1e18;
  C.forEach(f=>{const d=Math.hypot(f.c[0]-ref.pos[0],f.c[1]-ref.pos[1],f.c[2]-ref.pos[2]);if(d<bd){bd=d;b=f;}});
  return b;
}
function skFaceNommeeSuit(sk){
  // → true si le plan de l'esquisse a bougé
  if(!sk||sk.plane!=='FACE'||sk.planFige||(sk.host&&sk.host.feat)||!sk.axN||!sk.origin)return false; // planFige : lien coupé (50-esquisse-97)
  if(projImportsEnAttente())return false;
  const L=skFacesPlanes(sk);if(!L||!L.length)return false;
  const N=new THREE.Vector3(+sk.axN[0]||0,+sk.axN[1]||0,+sk.axN[2]||0);
  if(!(N.lengthSq()>1e-9))return false;
  N.normalize();
  const O=sk.origin,dot=a=>N.x*a[0]+N.y*a[1]+N.z*a[2];
  const par=f=>Math.abs(Math.abs(dot(f.n))-1)<1e-6;
  const ecart=f=>N.x*(f.p[0]-O[0])+N.y*(f.p[1]-O[1])+N.z*(f.p[2]-O[2]);
  const cle=sk.id+'/face',ref=sk.hostFace;
  let F=null;
  if(ref&&ref.nom){
    F=skFaceParNom(L,ref);
    if(!F){nomsPerteNote(cle,(sk.name||'Esquisse')+' : sa face porteuse n’existe plus'+(ref.pos?' près de '+nomsPos(ref.pos):'')+' — plan gardé');return false;}
  }else{
    // première fois : face coplanaire la plus proche du point cliqué (sinon du dessin)
    let P=ref&&Array.isArray(ref.pos)?ref.pos:null;
    if(!P){try{const Q=sketchPts3(sk);if(Q.length){P=[0,0,0];Q.forEach(q=>{P[0]+=q.x/Q.length;P[1]+=q.y/Q.length;P[2]+=q.z/Q.length;});}}catch(e){}}
    if(!P)P=O;
    let bd=1e18;
    for(const f of L){
      if(!f.nom||!par(f)||Math.abs(ecart(f))>1e-3)continue;
      const d=Math.hypot(f.c[0]-P[0],f.c[1]-P[1],f.c[2]-P[2]);if(d<bd){bd=d;F=f;}
    }
    if(!F)return false;
    sk.hostFace={nom:F.nom,pos:F.c.map(v=>+(+v).toFixed(3)),name:(ref&&ref.name)||entName('face')};
  }
  if(!par(F)){nomsPerteNote(cle,(sk.name||'Esquisse')+' : sa face porteuse a tourné — plan gardé');return false;}
  nomsPerteOubli(cle);
  const off=ecart(F);
  if(Math.abs(off)<1e-3)return false; // origine arrondie au millième : rien à faire en deçà
  sk.hostFace.nom=F.nom;sk.hostFace.pos=F.c.map(v=>+(+v).toFixed(3));
  for(let k=0;k<3;k++)sk.origin[k]=+(sk.origin[k]+[N.x,N.y,N.z][k]*off).toFixed(3);
  return true;
}
function findClosestProjectedEdge(sk,x,y,preferMid,wantType,edgesOver,noPoint){
  // sans tolérance, cherche l'arête projetée la plus proche (antériorité).
  // preferMid : milieu 3D mémorisé à la projection — l'arête source d'origine prime
  // (si le solide bouge, on reste sur LA bonne arête et on rafraîchit le lien).
  // wantType : 'line'|'circle'|'arc' — la nature de l'entité projetée ne change jamais :
  // si le meilleur voisin général est d'un autre type, on prend le meilleur du type voulu.
  let best=null,bd=1e9, srcMid=null;
  let bTy=null,bTyd=1e9,bTySrc=null; // meilleur candidat EXIGÉ par le type de l'entité
  const basis=sketchBasis(sk),u=basis.u,v=basis.v,o=basis.o;
  const edgesAll=edgesOver!==undefined?edgesOver:projEdgesFor(sk); // V0.8.1 : arêtes d'un autre composant
  {
  for(const edges of (edgesAll?[edgesAll]:[])){
    try{
      for(const e of edges){
        const pts2=e.pts.map(p=>[(p[0]-o.x)*u.x+(p[1]-o.y)*u.y+(p[2]-o.z)*u.z, (p[0]-o.x)*v.x+(p[1]-o.y)*v.y+(p[2]-o.z)*v.z]);
        // noPoint : une projetée de vraie LONGUEUR ne se raccroche pas à une arête ⟂ au plan (un
        // point) — elle devenait une ligne de longueur nulle (MERLIN-23-001). Une projetée déjà
        // réduite à un point le reste (Support Pédale : points de référence voulus).
        if(noPoint&&pts2.every(p=>Math.hypot(p[0]-pts2[0][0],p[1]-pts2[0][1])<1e-4))continue;
        let d=1e9;
        for(let i=0;i<pts2.length-1;i++) d=Math.min(d, (function(ax,ay,bx,by){ const apx=x-ax,apy=y-ay,abx=bx-ax,aby=by-ay; const t=Math.max(0,Math.min(1,(apx*abx+apy*aby)/(abx*abx+aby*aby||1))); const cx=ax+abx*t,cy=ay+aby*t; return Math.hypot(x-cx,y-cy);})(pts2[i][0],pts2[i][1],pts2[i+1][0],pts2[i+1][1]));
        let sc=d;
        // Identité dominante : le milieu mémorisé retrouve LA source même après un gros
        // déplacement (la simple distance au vieux point désignait le mauvais voisin).
        // V0.30.3 : écart mesuré DANS LE PLAN de l'esquisse, la hauteur ne départage qu'à égalité.
        // En 3D, une pièce épaissie (Extrusion 10 → 39 mm) éloignait l'arête source (montée de
        // 29 mm) plus que l'arête extérieure du BAS de la pièce (18 mm à côté, 10 mm sous) : les
        // projetées de « Test Répétition Courbe » sautaient sur le contour de la pièce.
        if(preferMid&&e.mid){
          const w=[e.mid[0]-preferMid[0],e.mid[1]-preferMid[1],e.mid[2]-preferMid[2]],n=basis.n;
          const dn=w[0]*n.x+w[1]*n.y+w[2]*n.z,dp=Math.sqrt(Math.max(0,w[0]*w[0]+w[1]*w[1]+w[2]*w[2]-dn*dn));
          sc=(dp+1e-3*Math.abs(dn))*1000+d;
        }
        if(sc>bd&&(!wantType||sc>bTyd))continue;
        if(sc<bd||(wantType&&sc<bTyd)){
          // reconstruit pr comme projectEdgeAt mais sans tol
          let isCirc=false,cx=0,cy=0,r=0;
          if(pts2.length>=6){
            // 0, 1/3, 2/3 : un cercle complet a son dernier point sur le premier (V0.8.1 : donnait une ligne nulle)
            const p0=pts2[0],p1=pts2[Math.floor(pts2.length/3)],p2=pts2[Math.floor(2*pts2.length/3)];
            const d2=2*(p0[0]*(p1[1]-p2[1])+p1[0]*(p2[1]-p0[1])+p2[0]*(p0[1]-p1[1]));
            if(Math.abs(d2)>1e-9){
              const sq0=p0[0]*p0[0]+p0[1]*p0[1],sq1=p1[0]*p1[0]+p1[1]*p1[1],sq2=p2[0]*p2[0]+p2[1]*p2[1];
              cx=(sq0*(p1[1]-p2[1])+sq1*(p2[1]-p0[1])+sq2*(p0[1]-p1[1]))/d2;
              cy=(sq0*(p2[0]-p1[0])+sq1*(p0[0]-p2[0])+sq2*(p1[0]-p0[0]))/d2;
              r=Math.hypot(p0[0]-cx,p0[1]-cy);
              if(r>0.5){ let dev=0; for(const p of pts2){const dd=Math.abs(Math.hypot(p[0]-cx,p[1]-cy)-r); if(dd>dev)dev=dd;} if(dev<0.4) isCirc=true; }
              const pa=pts2[0],pb=pts2[pts2.length-1];if(isCirc&&skPresqueDroit(pa[0],pa[1],pb[0],pb[1],pts2))isCirc=false; // V1.5.24 : arc géant → ligne
            }
          }
          let pr;
          if(isCirc){
            const isFull=Math.hypot(pts2[0][0]-pts2[pts2.length-1][0],pts2[0][1]-pts2[pts2.length-1][1])<0.5;
            if(isFull) pr={type:'circle',cx,cy,r};
            else {const pm=pts2[Math.floor(pts2.length/2)];const oa=arcOrient(cx,cy,pts2[0][0],pts2[0][1],pts2[pts2.length-1][0],pts2[pts2.length-1][1],pm[0],pm[1]);pr={type:'arc',cx,cy,r,x1:oa[0],y1:oa[1],x2:oa[2],y2:oa[3]};}
          } else pr={type:'line',x1:pts2[0][0],y1:pts2[0][1],x2:pts2[pts2.length-1][0],y2:pts2[pts2.length-1][1]};
          if(noPoint&&pr.type==='line'&&Math.hypot(pr.x2-pr.x1,pr.y2-pr.y1)<1e-4)continue; // boucle vue par la tranche : idem
          if(sc<bd){bd=sc;best=pr;srcMid=e.mid?e.mid.slice():null;}
          if(wantType&&pr.type===wantType&&sc<bTyd){bTyd=sc;bTy=pr;bTySrc=e.mid?e.mid.slice():null;}
        }
      }
    }catch(e){}
  }
  }
  let res=best,resSrc=srcMid;
  if(wantType&&best&&best.type!==wantType&&bTy){res=bTy;resSrc=bTySrc;}
  if(res&&resSrc)res.srcMid=resSrc;
  return res;
}
// ARÊTE SOURCE D'UNE PROJETÉE : son NOM (20-05). Le milieu mémorisé ne suffit pas : Barquette,
// longueur 230 → 237, le bord de la lèvre part de 115 à 118,5 et l'arête intérieure (6,88 mm plus
// loin) arrive à 111,62, plus près de l'ancienne position — l'esquisse sautait dessus.
function projPreferMid(sk,e,EO){
  // → milieu 3D où chercher l'arête source
  if(!e.srcMid)return e.srcMid;
  const edges=EO!==undefined?EO:projEdgesFor(sk);if(!edges)return e.srcMid;
  const cle=sk.id+'/'+e.id,M=e.srcMid;
  if(e.srcNom){
    const i=nomsTrouveArete(edges,e.srcNom,M);
    if(i>=0){nomsPerteOubli(cle);if(edges[i].nom)e.srcNom=edges[i].nom;return edges[i].mid;}
    nomsPerteNote(cle,(sk.name||'Esquisse')+' : l’arête projetée n’existe plus près de '+nomsPos(M)+' — recherche par position');
    return M;
  }
  const src=edges.find(d=>d.nom&&d.mid&&Math.hypot(d.mid[0]-M[0],d.mid[1]-M[1],d.mid[2]-M[2])<1e-3);
  if(src)e.srcNom=src.nom;
  return M;
}
// V1.3.49 : PROJETÉE DÉJÀ PARTIE SUR SA JUMELLE (Fred, 04/12, MERLIN-45-001). Avant V1.3.46, « e7/flanc|haut#2 »
// (bord droit du dessus) de l'Esquisse 6 avait sauté sur « …haut#1 », le bord gauche à 39 mm, et le fichier a été
// ENREGISTRÉ ainsi (sauvegardes NumPLans : haut#2 à 16 h 23, haut#1 à 18 h 09). Nom désormais exact : V1.3.46 le
// garde. Contour ouvert, découpe de 0,05 vide, le chanfrein posé au fond de cette découpe partait sur une autre
// arête et passait la pièce entière en NURBS. Réparée seulement quand c'est sans ambiguïté : ses deux bouts ne
// touchent AUCUN autre trait de l'esquisse, et UNE seule jumelle tombe pile (0,02 mm) sur deux bouts restés libres
// d'autres traits — elle referme le contour. Signalée dans ⚠ Liens perdus.
function projJumelleRepare(sk,e,pr,EO){
  try{
    const edges=EO!==undefined?EO:projEdgesFor(sk);if(!edges||!edges.length)return null;
    const J=nomsJumellesDe(edges,e.srcNom);if(!J.length)return null;
    const P=sk.points,bouts=o=>o.t==='line'?[o.p1,o.p2]:o.t==='arc'?[o.pa,o.pb]:[];
    const autres=[];
    (sk.entities||[]).forEach(o=>{if(o===e||o.construction)return;bouts(o).forEach(id=>{const q=P[id];if(q)autres.push({o,x:q.x,y:q.y});});});
    const pres=(x,y)=>autres.filter(a=>Math.hypot(a.x-x,a.y-y)<=0.02);
    if(pres(pr.x1,pr.y1).length||pres(pr.x2,pr.y2).length)return null; // la source actuelle touche le contour
    const libre=(x,y)=>{const L=pres(x,y);return L.length===1;}; // bout d'UN seul trait : contour ouvert là
    const ok=[];
    J.forEach(k=>{
      const s=edges[k];if(!s||!s.mid)return;
      const q=findClosestProjectedEdge(sk,0,0,s.mid,'line',[s],true);
      if(q&&q.type==='line'&&libre(q.x1,q.y1)&&libre(q.x2,q.y2))ok.push({k,q});
    });
    if(ok.length!==1)return null;
    const s=edges[ok[0].k],avant=e.srcNom;
    e.srcNom=s.nom;e.srcMid=s.mid.slice();ok[0].q.srcMid=s.mid.slice();
    try{nomsPerteNote(sk.id+'/'+e.id+'/jumelle',(sk.name||'Esquisse')+' : arête projetée revenue sur '+nomsPos(s.mid)+' (elle était partie sur sa jumelle « '+avant+' ») — contour refermé, à vérifier');}catch(x){}
    return ok[0].q;
  }catch(x){return null;}
}
// V1.6.36 (Fred, 07/12, « Trochoïdal.conceptcad » : « les projections de splines ne suivent pas si elles
// bougent ») : une arête COURBE projetée (spline aux points fixés, skSplineProject) restait à sa place quand
// la pièce changeait — chemin du balayage modifié, le bord du fond partait à 27 mm de la zone d'usinage.
// Son arête source est retrouvée comme pour une ligne (nom, sinon milieu mémorisé — ici À LA MÊME HAUTEUR
// d'abord : le bord extérieur du dessous, plus proche en plan, n'est pas la bonne arête) ; ses points de
// passage sont replacés sur la nouvelle courbe à 0,01 mm près, poignées sur sa tangente.
function projSplineSuit(sk,e,EO){
  const P=sk.points,ids=e.pts;if(!Array.isArray(ids)||ids.length<2||!e.srcMid)return false;
  if(ids.some(function(id){return !P[id];}))return false;
  const edges=EO!==undefined?EO:projEdgesFor(sk);if(!edges||!edges.length)return false;
  const midP=projPreferMid(sk,e,EO),parNom=midP!==e.srcMid;
  const b=sketchBasis(sk),u=b.u,v=b.v,o=b.o,n=b.n;
  const to2=function(p){return [(p[0]-o.x)*u.x+(p[1]-o.y)*u.y+(p[2]-o.z)*u.z,(p[0]-o.x)*v.x+(p[1]-o.y)*v.y+(p[2]-o.z)*v.z];};
  let best=null,bd=1e9;
  for(const d of edges){
    if(!d||!d.mid||!Array.isArray(d.pts)||d.pts.length<2)continue;
    const w=[d.mid[0]-midP[0],d.mid[1]-midP[1],d.mid[2]-midP[2]],dn=Math.abs(w[0]*n.x+w[1]*n.y+w[2]*n.z);
    const dp=Math.sqrt(Math.max(0,w[0]*w[0]+w[1]*w[1]+w[2]*w[2]-dn*dn));
    const sc=parNom?dp+1e-3*dn:dp+dn;
    if(sc>=bd)continue;
    const q=d.pts.map(to2);let L=0;for(let i=1;i<q.length;i++)L+=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);
    if(!(L>1e-3))continue; // vue par la tranche : un point
    bd=sc;best={d:d,q:q};
  }
  if(!best)return false;
  let q=best.q;
  const A0=P[ids[0]],Z0=P[ids[ids.length-1]];
  if(!e.closed&&Math.hypot(A0.x-q[q.length-1][0],A0.y-q[q.length-1][1])+Math.hypot(Z0.x-q[0][0],Z0.y-q[0][1])<
     Math.hypot(A0.x-q[0][0],A0.y-q[0][1])+Math.hypot(Z0.x-q[q.length-1][0],Z0.y-q[q.length-1][1]))q=q.slice().reverse();
  e.srcMid=best.d.mid.slice();
  // points de passage (et poignées) posés sur l'arête à 0,01 mm près (50-esquisse-6, skSplineAjuste)
  return skSplineAjuste(sk,e,q,0.01);
}
function updateAssociativeProjections(sk){
  if(!sk||!sk.entities) return false;
  if(projImportsEnAttente())return false; // géométrie d'un import pas encore rejouée (ci-dessous)
  const own=!_projEdgeCache;if(own)_projEdgeCache=new Map(); // cache local si appel isolé
  try{return updateAssociativeProjections0(sk);}finally{if(own)_projEdgeCache=null;}
}
// Repli « ancienne projetée » (ligne de construction aux 2 bouts fixes, sans drapeau proj) : une
// ligne TRACÉE par l'utilisateur dont un bout est un point d'une vraie projetée (centre d'arc, bout
// d'arête) a aussi ses 2 bouts fixes — ces fixations sont celles de la projetée. La prendre pour une
// projection la raccrochait à une arête de la pièce et elle traînait les centres des arcs avec elle
// (ligne entre les centres de 2 congés projetés pour centrer des perçages : Esquisse 5 sur face,
// retour du 10/11/2026). Les projetées récentes portent toutes le drapeau proj.
function skLigneSurProjetees(sk,e){
  for(const o of sk.entities||[]){
    if(o===e||!(o.proj||o.isProj||o.skSrc||o.isect||o.pierce||o.orig))continue;
    for(const k of ['p','p1','p2','pc','pa','pb'])if(o[k]&&(o[k]===e.p1||o[k]===e.p2))return true;
    if(Array.isArray(o.pts)&&o.pts.some(p=>p===e.p1||p===e.p2))return true;
  }
  return false;
}
// V0.89.5 : PROJECTIONS AU REPOS. Chaque reconstruction recherchait deux fois (avant et après le rejeu) l'arête
// source de chaque projetée, même quand rien n'avait bougé (barquette d'exemple : 26 ms sur 70). Une esquisse
// dont les arêtes vues sont LA MÊME liste (même préfixe de timeline) et dont l'état est celui laissé par la
// dernière recherche — qui n'avait rien déplacé — n'est pas reparcourue. Seulement les projections d'arêtes du
// solide : intersections, projections d'une autre esquisse ou d'un autre composant, centres de repère et
// traversées de plan dépendent d'autres sources et sont toujours recalculés.
const _projRepos=new WeakMap(); // esquisse → {edges, etat}
function projEtat(sk){
  try{return JSON.stringify([sk.origin,sk.axU,sk.axV,sk.axN,sk.points,sk.entities,sk.constraints||[]]);}catch(e){return null;}
}
function projEstProjetee(sk,e){
  // même règle que la boucle de mise à jour : projetée déclarée, ou ligne de construction aux deux bouts fixes
  return !!(e&&(e.proj||e.isProj||(e.construction&&e.t==='line'&&!e.sansLien&&sk.constraints.some(c=>c.type==='fix'&&c.p===e.p1)&&sk.constraints.some(c=>c.type==='fix'&&c.p===e.p2)&&!skLigneSurProjetees(sk,e))));
}
function projSimple(sk){
  return !sk.entities.some(e=>e&&(e.isect||e.skSrc||e.ext||((e.orig||e.pierce)&&e.t==='cpoint')));
}
function updateAssociativeProjections0(sk){
  let ed=null;
  // seulement une esquisse qui PORTE des projetées : pour les autres, lire les arêtes vues rejouerait le solide pour rien
  if(!freshHard&&projSimple(sk)&&sk.entities.some(e=>projEstProjetee(sk,e))){
    try{ed=projEdgesFor(sk);}catch(e){ed=null;}
    const m=ed?_projRepos.get(sk):null;
    if(m&&m.edges===ed){const et=projEtat(sk);if(et&&et===m.etat)return false;}
  }
  const ch=projSansOuvrir(sk);
  if(ed&&!ch){const et=projEtat(sk);if(et)_projRepos.set(sk,{edges:ed,etat:et});else _projRepos.delete(sk);}
  else _projRepos.delete(sk);
  return ch;
}
// V1.7.34 (Fred, 09/12, Carter Droit : « si je veux ajouter une arête de congé… » — aperçu indisponible) : la
// découpe « Esquisse 1 (face) » ne tenait qu'au cache. Rejouée de zéro (édition du congé qui suit), deux droites
// projetées se recalaient plus courtes sur la pièce, l'arc projeté entre elles restait : contour ouvert, découpe
// exclue, rainure absente, arête du congé introuvable. Un recalage qui OUVRE un contour fermé est annulé : l'esquisse
// garde sa forme (celle qui marchait) et le lien est signalé dans ⚠ Liens perdus, à revoir.
function projOuverts(sk){try{return skLoopTrace(sk).opens.length;}catch(e){return -1;}}
function projSansOuvrir(sk){
  let avant=null,ouv0=-1;
  try{avant=JSON.parse(JSON.stringify({p:sk.points,e:sk.entities}));ouv0=projOuverts(sk);}catch(e){avant=null;}
  const ch=updateAssociativeProjections1(sk);
  if(!ch||!avant||ouv0!==0)return ch;
  const ouv1=projOuverts(sk);
  if(ouv1<=0)return ch;
  Object.keys(avant.p).forEach(id=>{if(sk.points[id])Object.assign(sk.points[id],avant.p[id]);});
  sk.entities.forEach(e=>{const o=avant.e.find(x=>x&&x.id===e.id);if(o)Object.assign(e,o);});
  try{solveSketch(sk);}catch(e){}
  try{nomsPerteNote(sk.id+'/ouvert',(sk.name||'Esquisse')+' : les arêtes projetées ont changé sur la pièce et ouvriraient le contour — esquisse gardée telle quelle, à vérifier');}catch(e){}
  return false;
}
const PROJ_SUIT=1e-4; // mm : écart au-delà duquel une projetée est recalée sur son arête (V1.7.69, avant 0,02)
function updateAssociativeProjections1(sk){
  let changed=false;
  for(const e of sk.entities){
    // 2026-10-15-009 : une arête PROJETÉE reste associative même passée en PROFIL
    // (on projette pour s'en servir dans le contour, comme Fusion). Avant, seules les
    // projetées « construction » suivaient : une projetée de profil restait figée à
    // l'ancienne cote et toute la chaîne aval (symétrie, esquisse sur sa face, poche)
    // décrochait — « Cavité Usinage » : 50 → 55, le fond suivait, pas la poche.
    // Le repli « ligne aux 2 bouts fixes » ne vaut QUE pour la construction (une ligne
    // de profil fixée par l'utilisateur n'est pas une projection).
    // Intersection ⨯ (62-esquisse-intersection.js) : section de sa source, recalculée
    if(e.isect){if(typeof skIsectTrack==='function'&&skIsectTrack(sk,e))changed=true;continue;}
    if(e.skSrc){if(skpTrack(sk,e))changed=true;continue;} // projection d'une autre esquisse (50-esquisse-8)
    if(e.orig&&e.t==='cpoint'){if(skOrigTrack(sk,e))changed=true;continue;} // centre de repère (50-esquisse-7)
    if(e.pierce&&e.t==='cpoint'){if(skPlTrackPierce(sk,e))changed=true;continue;} // V0.20.1 : traversée du plan
    const isProj=e.proj||e.isProj||(e.construction&&e.t==='line'&&!e.sansLien&&sk.constraints.some(c=>c.type==='fix'&&c.p===e.p1)&&sk.constraints.some(c=>c.type==='fix'&&c.p===e.p2)&&!skLigneSurProjetees(sk,e));
    if(!isProj) continue;
    // V0.8.1 : arête d'un autre composant — ses arêtes, vues depuis ce composant
    let EO;
    if(e.ext){
      if(typeof asmSkExtEdges!=='function')continue;
      EO=asmSkExtEdges(e.ext);
      if(!EO){lpNoteExt(sk,e,false);continue;} // V0.99.82 : instance disparue → ⚠ Liens perdus (50-esquisse-97)
      lpNoteExt(sk,e,true);
      const sg=asmSkExtSig(e.ext);if(sg!=null)e.ext.sig=sg;
    }else EO=projSourceAnterieure(sk,e); // V1.34.2 : arête supprimée après la place de l'esquisse
    if(e.t==='line'){
      const A=sk.points[e.p1], B=sk.points[e.p2]; if(!A||!B) continue;
      const mx=(A.x+B.x)/2, my=(A.y+B.y)/2;
      // Une arête retrouvée par son nom fait foi, même vue par la tranche (un point) : une projetée
      // allongée pendant un état raté retrouve ainsi sa vraie source (Support Pédale, Esquisse 8).
      const midP=projPreferMid(sk,e,EO),parNom=midP!==e.srcMid;
      let pr=findClosestProjectedEdge(sk,mx,my,midP,'line',EO,!parNom&&Math.hypot(B.x-A.x,B.y-A.y)>=1e-4);
      if(!pr||pr.type!=='line') continue;
      if(parNom&&e.srcNom){const rp=projJumelleRepare(sk,e,pr,EO);if(rp)pr=rp;}
      if(pr.srcMid)e.srcMid=pr.srcMid;
      const d1=Math.hypot(A.x-pr.x1,A.y-pr.y1)+Math.hypot(B.x-pr.x2,B.y-pr.y2);
      const d2=Math.hypot(A.x-pr.x2,A.y-pr.y2)+Math.hypot(B.x-pr.x1,B.y-pr.y1);
      // 2026-10-16-003 : « d1>0.02||d2>0.02 » était TOUJOURS vrai (l'un des 2 sens de
      // parcours est forcément loin) → chaque projetée « changeait » à chaque passe et la
      // régénération rejouait tout jusqu'à REGEN_MAX_PASS (Cavité Usinage : 16 s au lieu de 2).
      // V1.7.69 (Fred, 14/12, MERLIN-43-004 : « pourquoi pas une seule face de chaque côté ? ») : au-dessous de
      // 0,02 mm la projetée ne suivait plus. Bloc passé de 45 à 32 mm, les bords projetés des esquisses posées dessus
      // s'étaient arrêtés à 16,0023 : semelle et montant 2,3 µm plus larges que le bloc, faces coupées d'un trait.
      // Recalée dès PROJ_SUIT (0,1 µm) ; revenue pile sur l'arête, elle ne bouge plus à la passe suivante.
      if(Math.min(d1,d2)>PROJ_SUIT){
        if(d2<d1){ A.x=pr.x2; A.y=pr.y2; B.x=pr.x1; B.y=pr.y1; } else { A.x=pr.x1; A.y=pr.y1; B.x=pr.x2; B.y=pr.y2; }
        changed=true;
      }
    } else if(e.t==='circle'){
      const C=sk.points[e.pc]; if(!C) continue;
      const pr=findClosestProjectedEdge(sk,C.x,C.y,projPreferMid(sk,e,EO),'circle',EO);
      if(!pr||pr.type!=='circle') continue;
      if(pr.srcMid)e.srcMid=pr.srcMid;
      if(Math.hypot(C.x-pr.cx,C.y-pr.cy)>PROJ_SUIT || Math.abs(e.r-pr.r)>PROJ_SUIT){ C.x=pr.cx; C.y=pr.cy; e.r=pr.r; changed=true; }
    } else if(e.t==='spline'){
      if(e.proj&&projSplineSuit(sk,e,EO))changed=true;
    } else if(e.t==='arc'){
      const C=sk.points[e.pc], A=sk.points[e.pa], B=sk.points[e.pb]; if(!C||!A||!B) continue;
      const mx=(A.x+B.x)/2, my=(A.y+B.y)/2;
      const pr=findClosestProjectedEdge(sk,mx,my,projPreferMid(sk,e,EO),'arc',EO);
      if(!pr||pr.type!=='arc') continue;
      if(pr.srcMid)e.srcMid=pr.srcMid;
      if(Math.hypot(C.x-pr.cx,C.y-pr.cy)>PROJ_SUIT || Math.hypot(A.x-pr.x1,A.y-pr.y1)>PROJ_SUIT || Math.hypot(B.x-pr.x2,B.y-pr.y2)>PROJ_SUIT || Math.abs(e.r-pr.r)>PROJ_SUIT){
        C.x=pr.cx; C.y=pr.cy; A.x=pr.x1; A.y=pr.y1; B.x=pr.x2; B.y=pr.y2; e.r=pr.r; changed=true;
      }
    }
  }
  if(changed) try{solveSketch(sk);}catch(e){}
  return changed;
}
// Imports (STEP, STL, corps dérivés) dont la géométrie n'est pas encore là : à l'ouverture, le
// premier rejeu (deserialise) tourne AVANT importRestorePending. Les arêtes vues par les esquisses
// sont alors celles du solide SANS l'import : les projetées posées sur l'import se raccrochaient à
// l'arête la plus proche du reste de la pièce et oubliaient leur source — rouvrir un fichier à
// corps dérivé changeait les arêtes choisies (retour du 10/11/2026, Esquisse 6 sur face). On attend
// la géométrie : le rejeu lancé par importRestorePending met les projections à jour.
function projImportsEnAttente(){
  if(typeof importGeom==='undefined')return false;
  return (doc.features||[]).some(f=>f&&f.type==='import'&&f.visible!==false&&!f._mesh&&!importGeom.has(f.id)&&f.src&&f.src.key);
}
function updateAllProjections(){
  // true = au moins une esquisse a bougé → le solide doit être rejoué (projRefreshRerun).
  let changed=false;
  if(projImportsEnAttente())return false;
  const own=!_projEdgeCache;if(own)_projEdgeCache=new Map(); // une lecture par fonction consommatrice pour TOUTE la passe
  try{
    // 2026-10-16-003 : ordre de la TIMELINE (fonction consommatrice croissante). Quand une
    // esquisse bouge, le solide vu par les suivantes est relu aussitôt (cache invalidé
    // au-delà) : toute une chaîne (extrusion → esquisse sur face → symétrie → esquisse →
    // limite…) se règle en UNE passe au lieu d'une passe complète par maillon.
    const L=[];
    (doc.sketches||[]).forEach(sk=>{ if(sk.id===skEdit?.id)return; if(repCloneSkName(sk))return; let k=-1;try{k=skConsumerIdx(sk);}catch(e){} L.push({sk,k:k>=0?k:1e9}); });
    L.sort((a,b)=>a.k-b.k);
    skpNotesPurge();
    skpOrdre(L).forEach(({sk,k})=>{ try{ let pl=false;try{pl=skFaceNommeeSuit(sk);}catch(e){}
      if(updateAssociativeProjections(sk)||pl){changed=true;
      if(_projEdgeCache)[..._projEdgeCache.keys()].forEach(key=>{const n=key[0]==='f'?+key.slice(1):1e9;if(n>k)_projEdgeCache.delete(key);});
      // la chaîne aval suit AUSSITÔT : esquisses posées sur faces + instances de répétition
      try{resolveAllSketchHosts();}catch(e){}
      try{if(typeof repSyncStale==='function'&&repSyncStale())resolveAllSketchHosts();}catch(e){}
    } }catch(e){} });
  }catch(e){}
  finally{if(own)_projEdgeCache=null;}
  return changed;
}
function projPreUpdate(){
  // Avant le rejeu principal : seulement si le noyau exact est prêt et qu'au moins une
  // esquisse porte des projections associatives (sinon : rien à faire, aucun coût).
  skpNotesPurge(); // même s'il ne reste aucune projection à suivre
  const ext=(doc.sketches||[]).some(sk=>(sk.entities||[]).some(e=>e&&e.proj&&(e.ext||e.skSrc))); // V0.8.1 : sans noyau, des instantanés ; une autre esquisse se suit aussi sans noyau
  if(!(typeof occHas==='function'&&occHas())&&!ext)return false;
  const any=ext||(doc.sketches||[]).some(sk=>(sk.plane==='FACE'&&!(sk.host&&sk.host.feat))||(sk.entities||[]).some(e=>e&&(e.proj||e.isProj)));
  if(!any)return false;
  return updateAllProjections();
}
/* V1.3.29 : ESQUISSE VUE EN 3D, DE BIAIS (Fred, 03/12, MERLIN-39-007 : « impossible de projeter l'arête
   des trous de la pièce jaune » ; « normalement, une fenêtre me permet de choisir parmi plusieurs arêtes,
   et pas là »). La souris donne le point du PLAN sous le curseur ; l'arête était cherchée à sa projection
   perpendiculaire sur le plan. De face c'est la même chose ; en perspective, une arête à 20 mm sous le plan
   se voit ailleurs que sa projection : le clic tombait à côté, rien sous l'appui long, pas de fenêtre.
   En vue de biais, la distance se mesure là où l'arête se VOIT : chaque point 3D est ramené sur le plan
   le long du rayon de la caméra. L'entité créée reste la projection perpendiculaire, comme avant. */
function projVisMap(B){
  // → fonction point 3D → [x, y] du plan où il apparaît à l'écran, ou null (vue de face : inutile)
  try{
    if(typeof skPersp!=='function'||!skPersp()||!camera)return null;
    const n=B.n,o=B.o,u=B.u,v=B.v;
    if(camera.isOrthographicCamera){ // V1.5.15 : vue inclinée orthographique, rayons parallèles au regard
      const D=skOrbWorld(skOrb.D),dn=D.dot(n);if(Math.abs(dn)<1e-9)return null;
      return p=>{
        const X0=p[0]-o.x,Y0=p[1]-o.y,Z0=p[2]-o.z,t=-(X0*n.x+Y0*n.y+Z0*n.z)/dn;
        const X=X0+D.x*t,Y=Y0+D.y*t,Z=Z0+D.z*t;
        return [X*u.x+Y*u.y+Z*u.z,X*v.x+Y*v.y+Z*v.z];
      };
    }
    if(!_skH||!camera.isPerspectiveCamera)return null;
    const C=camera.position;
    const nc=n.x*(o.x-C.x)+n.y*(o.y-C.y)+n.z*(o.z-C.z);
    return p=>{
      const dx=p[0]-C.x,dy=p[1]-C.y,dz=p[2]-C.z,den=n.x*dx+n.y*dy+n.z*dz;
      if(Math.abs(den)<1e-12)return null;
      const t=nc/den;if(!(t>0))return null; // derrière la caméra
      const X=C.x+dx*t-o.x,Y=C.y+dy*t-o.y,Z=C.z+dz*t-o.z;
      return [X*u.x+Y*u.y+Z*u.z,X*v.x+Y*v.y+Z*v.z];
    };
  }catch(e){return null;}
}
function projEdgeVue(e,B,x,y,vis){
  // Une arête 3D ({pts}) vue dans le plan d'esquisse B (sketchBasis) depuis le point (x,y) :
  // {d (distance dans le plan), dz (écart au plan), forme() → {type:'line'|'circle'|'arc'|'curve',…}},
  // ou null si l'arête est vue par la tranche (un point, rien à projeter).
  // vis (projVisMap) : vue de biais — d mesurée là où l'arête se voit.
  const u=B.u,v=B.v,n=B.n,o=B.o;
  const pts2=e.pts.map(p=>[(p[0]-o.x)*u.x+(p[1]-o.y)*u.y+(p[2]-o.z)*u.z, (p[0]-o.x)*v.x+(p[1]-o.y)*v.y+(p[2]-o.z)*v.z]);
  if(pts2.every(p=>Math.hypot(p[0]-pts2[0][0],p[1]-pts2[0][1])<1e-4))return null; // arête ⟂ au plan : un point, rien à projeter
  // cercle ? (3 points → centre)
  let isCirc=false,cx=0,cy=0,r=0,arcA1=0,arcA2=0;
  if(pts2.length>=6){
    // 0, 1/3, 2/3 : un cercle complet a son dernier point sur le premier (V0.8.1)
    const p0=pts2[0],p1=pts2[Math.floor(pts2.length/3)],p2=pts2[Math.floor(2*pts2.length/3)];
    const d=2*(p0[0]*(p1[1]-p2[1])+p1[0]*(p2[1]-p0[1])+p2[0]*(p0[1]-p1[1]));
    if(Math.abs(d)>1e-9){
      const sq0=p0[0]*p0[0]+p0[1]*p0[1],sq1=p1[0]*p1[0]+p1[1]*p1[1],sq2=p2[0]*p2[0]+p2[1]*p2[1];
      cx=(sq0*(p1[1]-p2[1])+sq1*(p2[1]-p0[1])+sq2*(p0[1]-p1[1]))/d;
      cy=(sq0*(p2[0]-p1[0])+sq1*(p0[0]-p2[0])+sq2*(p1[0]-p0[0]))/d;
      r=Math.hypot(p0[0]-cx,p0[1]-cy);
      if(r>0.5){
        let dev=0;
        for(const p of pts2){const dd=Math.abs(Math.hypot(p[0]-cx,p[1]-cy)-r); if(dd>dev)dev=dd;}
        if(dev<0.35){ isCirc=true; arcA1=Math.atan2(p0[1]-cy,p0[0]-cx); arcA2=Math.atan2(pts2[pts2.length-1][1]-cy,pts2[pts2.length-1][0]-cx); }
        {const pb=pts2[pts2.length-1];if(isCirc&&skPresqueDroit(p0[0],p0[1],pb[0],pb[1],pts2))isCirc=false;} // V1.5.24 : arc géant → ligne
      }
    }
  }
  const span=isCirc?Math.abs(((arcA2-arcA1)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)):0;
  const isFull=isCirc&&(span>6.0||Math.hypot(pts2[0][0]-pts2[pts2.length-1][0],pts2[0][1]-pts2[pts2.length-1][1])<0.5);
  let d=1e9;
  const ptsV=vis?e.pts.map(vis):null; // vue 3D de biais : l'arête là où on la VOIT sur le plan
  if(ptsV){for(let i=0;i<ptsV.length-1;i++)if(ptsV[i]&&ptsV[i+1])d=Math.min(d,distSeg2(x,y,ptsV[i][0],ptsV[i][1],ptsV[i+1][0],ptsV[i+1][1]));}
  else if(isFull) d=Math.abs(Math.hypot(x-cx,y-cy)-r);
  else for(let i=0;i<pts2.length-1;i++) d=Math.min(d,distSeg2(x,y,pts2[i][0],pts2[i][1],pts2[i+1][0],pts2[i+1][1]));
  // Départage par l'écart au plan d'esquisse : deux arêtes peuvent se superposer
  // exactement en 2D (bloc avant / bloc arrière) — l'arête du plan projeté gagne.
  let dz=0;
  try{
    dz=1e9;
    for(const p of e.pts){ const t=Math.abs((p[0]-o.x)*n.x+(p[1]-o.y)*n.y+(p[2]-o.z)*n.z); if(t<dz)dz=t; }
    if(dz>1e8)dz=0;
  }catch(err){dz=0;}
  const forme=()=>{
    if(isFull)return {type:'circle',cx,cy,r};
    if(isCirc){
      const p0a=pts2[0], p1a=pts2[pts2.length-1], pma=pts2[Math.floor(pts2.length/2)];
      const oa=arcOrient(cx,cy,p0a[0],p0a[1],p1a[0],p1a[1],pma[0],pma[1]);
      return {type:'arc',cx,cy,r, x1:oa[0],y1:oa[1],x2:oa[2],y2:oa[3]};
    }
    // lot 3 spline : arête COURBE (B-spline, ellipse…) — avant, projetée en corde droite
    const A0=pts2[0],B0=pts2[pts2.length-1],cl=Math.hypot(B0[0]-A0[0],B0[1]-A0[1]);let dv=0;
    for(const p of pts2)dv=Math.max(dv,cl>1e-9?Math.abs((p[0]-A0[0])*(B0[1]-A0[1])-(p[1]-A0[1])*(B0[0]-A0[0]))/cl:Math.hypot(p[0]-A0[0],p[1]-A0[1]));
    return dv>0.02?{type:'curve',pts:pts2.map(p=>p.slice())}:{type:'line',x1:A0[0],y1:A0[1],x2:B0[0],y2:B0[1]};
  };
  return {d,dz,forme};
}
/* V1.3.27 : ARÊTES DE LA PIÈCE GARDÉES pendant l'outil Projeter (Fred, 03/12 : « lors de l'édition
   d'une pièce dans un assemblage, quand je fais une esquisse et que je veux projeter une arête, le
   logiciel freeze » ; « la projection d'entités derrière un solide avec le clic enfoncé plus d'1 s ne
   fonctionne plus non plus »). Chaque mouvement de souris rejouait le solide jusqu'à la fonction qui
   consomme l'esquisse puis relisait toutes ses arêtes (Engrenages, alésage du Z40 : 207 ms par
   mouvement ; une vraie pièce : plusieurs secondes, les mouvements s'empilent, l'appui long n'arrive
   jamais). Le solide vu par l'esquisse ne change pas tant que le solide affiché ne change pas : ses
   arêtes sont lues une fois (cache persistant de projEdgesFor) et gardées. */
let _projPieceMemo=null; // {sk, idx, live, skip, edges}
function projPieceEdges(sk){
  // → arêtes ({pts, mid, nom}) du solide vu par l'esquisse, ou null
  if(!(typeof occHas==='function'&&occHas()))return null;
  let idx=-1;try{idx=skConsumerIdx(sk);}catch(e){idx=-1;}
  const live=(occLive&&occLive.shape)||null,skip=(typeof occSkipFeat!=='undefined'&&occSkipFeat)||'';
  const M=_projPieceMemo;
  if(M&&M.sk===sk&&M.idx===idx&&M.live===live&&M.skip===skip&&!projImportsEnAttente())return M.edges;
  let edges=null;
  try{edges=projEdgesFor(sk);}catch(e){edges=null;}
  if(!edges){ // solide affiché incomplet (ouverture) : lecture directe, comme avant
    let FR=null;
    try{
      let sh=null;
      if(idx>=0){FR=occFinalShapeRef(idx);sh=FR&&FR.shape;}else sh=occRefShape();
      if(sh)edges=sh.edges||occFacesBordees(sh,occListEdges(sh)); // sh.edges : liste d'arêtes toute faite (bancs)
    }catch(e){edges=null;}
    finally{if(FR){try{occCleanup(FR,null);}catch(e){}}}
  }
  // rien trouvé : PAS gardé — le solide antérieur peut être encore en calcul de fond (occRefSonde :
  // rejeu partiel abandonné, repris par tranches) ; le mouvement suivant réessaie, comme avant
  _projPieceMemo=edges?{sk,idx,live,skip,edges}:null;
  return edges;
}
function projCandShapes(sk){
  // Solides offerts à l'outil Projeter : {pieces ([{edges}] du solide antérieur exact si l'esquisse est
  // consommée, sinon du solide fini), ext (arêtes des autres pièces de l'assemblage, V0.8.1), FR (null)}
  const pieces=[];
  const ext=(typeof asmSkExtLists==='function')?(()=>{try{return asmSkExtLists();}catch(e){return [];}})():[];
  const ed=projPieceEdges(sk);
  if(ed&&ed.length)pieces.push({edges:ed});
  return {pieces,ext,FR:null};
}
function projExtDe(best,sh){
  if(sh&&sh.ext){best.ext={ctx:sh.ext.ctx.slice(),path:sh.ext.path.slice()};best.extName=sh.name;}
  return best;
}
function projectEdgeAt(sk,x,y,tolMax){
  // Arête 3D la plus proche du clic, projetée dans le plan d'esquisse (antériorité).
  // Retourne {type:'line',x1,y1,x2,y2} ou {type:'circle',cx,cy,r}
  // tolMax (mm) : écart permis plus serré (V1.3.30 : arête contre face sous le curseur)
  const tol=Math.min(Math.max(4, 8/Math.max(1,skView.s)),tolMax>0?tolMax:1e9);
  let best=null,bd=1e9,srcMid=null;
  const basis=sketchBasis(sk),vis=projVisMap(basis); // vue de biais : l’arête là où on la voit (V1.3.29)
  const C=projCandShapes(sk);
  // BRep exact : teste chaque arête sur le plan ; la pièce d'abord, puis les autres pièces
  try{
  for(const sh of C.pieces.concat(C.ext)){
    try{
      const edges=sh&&sh.edges?sh.edges:occListEdges(sh);
      for(const e of edges){
        const c=projEdgeVue(e,basis,x,y,vis);if(!c)continue;
        if(c.d<tol&&c.d+0.25*c.dz<bd){bd=c.d+0.25*c.dz;srcMid=e.mid?e.mid.slice():null;best=c.forme();}
      }
      if(best){if(srcMid)best.srcMid=srcMid;return projExtDe(best,sh);}
    }catch(e){}
  }
  // repli violet (toujours dispo, même sans BRep)
  if(sk._refs&&sk._refs.length){
    for(const r of sk._refs){
      const d=distSeg2(x,y,r.x1,r.y1,r.x2,r.y2);
      if(d<bd&&d<tol){bd=d; best={type:'line',x1:r.x1,y1:r.y1,x2:r.x2,y2:r.y2};}
    }
  }
  if(best&&srcMid)best.srcMid=srcMid;
  return best;
  }finally{ if(C.FR){try{occCleanup(C.FR,null);}catch(e){} } }
}
/* V1.3.30 : PROJETER UNE FACE (Fred, 03/12 : « il faudrait pouvoir aussi projeter une face » ; « oui,
   c'est ça » = tout son contour d'un coup, bord extérieur et trous, comme Fusion). Les arêtes portent les
   faces qu'elles bordent (e.fc : occFacesBordees, pièce en cours et captures des autres pièces). Une face est
   sous le curseur si le point est dans son contour vu (règle pair-impair sur toutes ses arêtes : un trou
   en est exclu) ; vue de biais : contour là où on le voit (projVisMap). La plus proche gagne : de la
   caméra en vue de biais, du plan de face. → [{pr:{type:'face', items:[formes prêtes], n}, prof, dz, src, nom}] */
const _projFaceGroupes=new WeakMap(); // liste d'arêtes → Map(rang de face → arêtes)
function projFaceGroupes(edges){
  let G=_projFaceGroupes.get(edges);if(G)return G;
  G=new Map();
  edges.forEach(e=>{(e&&e.fc||[]).forEach(f=>{let L=G.get(f);if(!L)G.set(f,L=[]);L.push(e);});});
  _projFaceGroupes.set(edges,G);
  return G;
}
function projFacesAt(sk,x,y,C){
  const basis=sketchBasis(sk),vis=projVisMap(basis),{u,v,n,o}=basis;
  const perp=p=>{const X=p[0]-o.x,Y=p[1]-o.y,Z=p[2]-o.z;return[X*u.x+Y*u.y+Z*u.z,X*v.x+Y*v.y+Z*v.z];};
  const map=vis||perp,cam=vis&&camera?camera.position:null;
  const out=[];
  C=C||projCandShapes(sk);
  const nomPiece=(typeof asm!=='undefined'&&asm&&typeof asmOn==='function'&&asmOn()&&asmComp(asm.active))?asmComp(asm.active).name:'';
  const lire=(sh,src,nom)=>{
    const edges=sh&&sh.edges;if(!edges||!edges.length)return;
    projFaceGroupes(edges).forEach(L=>{
      let x0=1e18,x1=-1e18,y0=1e18,y1=-1e18,cr=0,ok=true;
      for(const e of L){
        const P=e.pts.map(map);
        for(let i=0;i<P.length;i++){
          const a=P[i];if(!a){ok=false;break;}
          if(a[0]<x0)x0=a[0];if(a[0]>x1)x1=a[0];if(a[1]<y0)y0=a[1];if(a[1]>y1)y1=a[1];
          if(i){const b=P[i-1];if((a[1]>y)!==(b[1]>y)&&x<b[0]+(a[0]-b[0])*(y-b[1])/(a[1]-b[1]))cr++;}
        }
        if(!ok)break;
      }
      if(!ok||!(cr&1)||x1-x0<1e-3||y1-y0<1e-3)return; // dehors, ou face vue par la tranche
      let pr=0,dz=0,np=0;
      L.forEach(e=>e.pts.forEach(p=>{np++;dz+=Math.abs((p[0]-o.x)*n.x+(p[1]-o.y)*n.y+(p[2]-o.z)*n.z);
        if(cam)pr+=Math.hypot(p[0]-cam.x,p[1]-cam.y,p[2]-cam.z);}));
      dz/=np||1;pr=cam?pr/(np||1):dz;
      const items=[];
      L.forEach(e=>{let c=null;try{c=projEdgeVue(e,basis,x,y,null);}catch(err){c=null;}if(!c)return;
        const f=projExtDe(c.forme(),sh);if(e.mid)f.srcMid=e.mid.slice();items.push(f);});
      if(!items.length)return;
      out.push({pr:projExtDe({type:'face',items,n:items.length},sh),prof:pr,dz,src,nom});
    });
  };
  C.pieces.forEach(sh=>lire(sh,'piece',nomPiece));
  C.ext.forEach(L=>lire(L,'ext',L.inst||L.name||'composant'));
  out.sort((a,b)=>a.prof-b.prof);
  return out;
}
function projectFaceAt(sk,x,y){
  // face sous le curseur (la plus proche), prête pour skProjeterPr, ou null
  const L=projFacesAt(sk,x,y);
  return L.length?L[0].pr:null;
}
function projectEdgeOuFace(sk,x,y){
  // Clic et survol de l'outil Projeter : dans une face, l'arête ne l'emporte que le curseur dessus
  // (8 px) ; hors de toute face, l'écart habituel (4 mm au moins)
  const f=projectFaceAt(sk,x,y);
  if(!f)return projectEdgeAt(sk,x,y);
  return projectEdgeAt(sk,x,y,8/Math.max(skView.s||1,1e-6))||f;
}
/* Appui long de l'outil Projeter (V0.99.81, demande de Fred : « quand je travaille dans une pièce de
   l'assemblage, je voudrais pour projeter une arête d'une autre pièce […] je reste appuyé et une
   fenêtre me montre les arêtes disponibles du modèle et des autres ») : le clic ordinaire prend
   l'arête de la pièce d'abord ; une arête d'une autre pièce superposée (même tracé vu depuis le
   plan) ou cachée derrière n'était pas atteignable. Liste de TOUT ce qui est sous le clic :
   [{pr (prêt pour skProjeterPr), d, dz, src:'piece'|'ext'|'esq'|'ref', nom}], du plus proche au plus loin. */
function projectEdgesAt(sk,x,y){
  const s=Math.max(skView.s||1,1e-6);
  const tol=Math.min(Math.max(4,8/Math.max(1,s)),Math.max(12/s,1e-3)); // sous le curseur : 12 px au plus
  const out=[],basis=sketchBasis(sk),vis=projVisMap(basis); // vue de biais (V1.3.29)
  const C=projCandShapes(sk);
  try{
    const lire=(sh,src,nom)=>{
      let edges=null;try{edges=sh&&sh.edges?sh.edges:occListEdges(sh);}catch(e){edges=null;}
      (edges||[]).forEach(e=>{
        let c=null;try{c=projEdgeVue(e,basis,x,y,vis);}catch(err){c=null;}
        if(!c||!(c.d<=tol))return;
        const pr=projExtDe(c.forme(),sh);if(e.mid)pr.srcMid=e.mid.slice();
        out.push({pr,d:c.d,dz:c.dz,src,nom});
      });
    };
    const nomPiece=(typeof asm!=='undefined'&&asm&&typeof asmOn==='function'&&asmOn()&&asmComp(asm.active))?asmComp(asm.active).name:'';
    C.pieces.forEach(sh=>lire(sh,'piece',nomPiece));
    C.ext.forEach(L=>lire(L,'ext',L.inst||L.name||'composant'));
    if(!C.pieces.length&&!C.ext.length)(sk._refs||[]).forEach(r=>{ // sans noyau : les références violettes
      const d=distSeg2(x,y,r.x1,r.y1,r.x2,r.y2);
      if(d<=tol)out.push({pr:{type:'line',x1:r.x1,y1:r.y1,x2:r.x2,y2:r.y2},d,dz:0,src:'ref',nom:''});
    });
  }finally{ if(C.FR){try{occCleanup(C.FR,null);}catch(e){} } }
  // traits des autres esquisses visibles (50-esquisse-8)
  try{
    skpItems(sk).forEach(it=>{
      it.pts.forEach(q=>{const d=Math.hypot(q.x-x,q.y-y);
        if(d<=Math.min(tol,SK_PT))out.push({pr:{type:'point',x:q.x,y:q.y,srcName:it.S.name,skSrc:skpLien(it.S,{pt:q.pid})},d,dz:0,src:'esq',nom:it.S.name});});
      it.ents.forEach(c=>{const d=skpDistance(c.pr,x,y);
        if(d<=tol)out.push({pr:Object.assign({},c.pr,{srcName:it.S.name,skSrc:skpLien(it.S,{ent:c.e.id})}),d,dz:0,src:'esq',nom:it.S.name});});
    });
  }catch(e){}
  // du plus proche au plus loin ; à égalité, l'arête du plan, puis la pièce avant les autres
  const rang={esq:0,piece:1,ext:2,ref:3};
  out.sort((a,b)=>(Math.round(a.d*1e3)-Math.round(b.d*1e3))||(a.dz-b.dz)||(rang[a.src]-rang[b.src]));
  // V1.3.30 : faces sous le clic, à la suite (la plus proche d'abord), 5 au plus
  let F=[];try{F=projFacesAt(sk,x,y,C).slice(0,5).map(f=>({pr:f.pr,d:0,dz:f.dz,src:f.src,nom:f.nom,face:true}));}catch(e){F=[];}
  return out.slice(0,20-F.length).concat(F);
}
function projNames(pr){
  // Noms persistants d'une projection : « Projetée N » + « Arête M » (arête source 3D
  // mémorisée via srcMid — rebranchée après rejeu par updateAssociativeProjections).
  const srcMid=(pr&&pr.srcMid&&pr.srcMid.length===3)?pr.srcMid.slice():null;
  const o={projName:entName('proj'),srcName:srcMid?entName('edge'):null,srcMid};
  if(pr&&pr.ext){o.ext={ctx:pr.ext.ctx.slice(),path:pr.ext.path.slice()};try{o.ext.sig=asmSkExtSig(o.ext);}catch(e){}} // V0.8.1
  return o;
}
function skRefMeshes(meshes){
  // 1) BRep exact si dispo (même tangents) — sinon 2) maillage
  try{
    if(skEdit&&(skEdit.plane==='FACE'||skEdit.plane==='CG')&&occHas()&&occRefShape()){
      const br=skBRepPlanarRefs(occRefShape());
      if(br&&br.length) return br;
    }
    // cas partiel (fantôme violet) : la forme partielle est dans meshes[0] si on vient de skBuildRefs
    if(skEdit&&meshes&&meshes.length===1&&meshes[0]&&meshes[0].geometry&&occHas()){
      // tente quand même le BRep du solide antérieur (occLive avant le fantôme)
      const br2=skBRepPlanarRefs(occRefShape());
      if(br2&&br2.length) return br2;
    }
  }catch(e){}
  // repli maillage : arêtes vives seules (rapide)
  const{u,v,n,o}=sketchBasis(skEdit);
  const out=[];let count=0;
  const A=new THREE.Vector3(),B=new THREE.Vector3(),D=new THREE.Vector3();
  for(const m of meshes){
    const g=m.geometry;if(!g||!g.attributes.position)continue;
    const tris=(g.index?g.index.count:g.attributes.position.count)/3;
    if(tris>200000)continue; // trop lourd : ignoré
    m.updateMatrixWorld(true);
    const eg=new THREE.EdgesGeometry(g,25); // arêtes > 25° : contours + vives, pas les facettes
    const pos=eg.attributes.position;
    for(let i=0;i<pos.count&&count<8000;i+=2){
      A.fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);
      B.fromBufferAttribute(pos,i+1).applyMatrix4(m.matrixWorld);
      D.subVectors(A,o);
      const x1=D.dot(u),y1=D.dot(v);
      D.subVectors(B,o);
      out.push({x1,y1,x2:D.dot(u),y2:D.dot(v)});
      count++;
    }
    eg.dispose();
  }
  return out;
}
function skBuildRefs(){
  // Références projetées à la BONNE antériorité (comme Fusion) : l'état du solide juste
  // AVANT la fonction qui consomme cette esquisse — pas la pièce finie.
  // Esquisse jamais consommée : solide fini.
  if(!skEdit){return;}
  skEdit._refs=[];skEdit._ghost=[];skEdit._refNote='';skEdit._fade=null;skAnteriorEdges=null;_skPlCache=null;skPlHover=null;_skpCache=null;
  const feats=doc.features.filter(f=>f.visible!==false);
  const idx=skConsumerIdx(skEdit);
  const geomLater=arr=>arr.some(f=>f.type==='extrude'||f.type==='revolve'||f.type==='sweep'||f.type==='loft'||f.type==='xfillet'||f.type==='fillet');
  const dropGhost=()=>{ if(skAnteriorGhost){ try{scene.remove(skAnteriorGhost); skAnteriorGhost.geometry.dispose();}catch(e){} skAnteriorGhost=null; } };
  if(idx<0){
    try{
      const br=skBRepPlanarRefs(occRefShape());
      skEdit._refs=(br&&br.length)?br:skRefMeshes(bodies.filter(b=>!b.ghost).map(b=>b.mesh));
      skEdit._ghost=[]; // B : pas de wireframe 2D — on voit la 3D en fondu
    }catch(e){skEdit._refs=[]; skEdit._ghost=[];}
    skEdit._refNote='référence : solide fini (esquisse non consommée)';
    dropGhost();
    // B : 3D en fondu léger dans le plan (pas de traits)
    skEdit._fade='bodies'; try{skApplyFade();}catch(e){}
    return;
  }
  if(!(geomLater(feats.slice(idx+1))&&occHas())){
    try{
      const br=skBRepPlanarRefs(occRefShape());
      skEdit._refs=(br&&br.length)?br:skRefMeshes(bodies.filter(b=>!b.ghost).map(b=>b.mesh));
      skEdit._ghost=[];
    }catch(e){skEdit._refs=[]; skEdit._ghost=[];}
    dropGhost();
    skEdit._fade='bodies'; try{skApplyFade();}catch(e){}
    return; // 3D en fondu dans le plan, pas de wireframe
  }
  // Rejeu partiel exact jusqu'à la fonction consommatrice (exclue).
  skEdit._refNote=`référence : état avant « ${feats[idx].name} »`;
  dropGhost();
  let ok=false;
  try{
    const FR=occFinalShapeRef(idx);
    try{
      if(FR.shape){
        const br=skBRepPlanarRefs(FR.shape);
        if(br&&br.length) skEdit._refs=br;
        else {
          const g=occTessellate(FR.shape,0.5);
          const m=new THREE.Mesh(g);m.updateMatrixWorld(true);
          const pre=[m];
          feats.slice(0,idx).forEach(f=>{if(f.type==='import'&&f._mesh)pre.push(f._mesh);});
          skEdit._refs=skRefMeshes(pre);
          try{g.dispose();}catch(e){}
        }
        skEdit._ghost=[]; // pas de wireframe, 3D en fondu
        try{
        const g=occTessellate(FR.shape,0.5);
        const bcol=((bodies.find(b=>!b.ghost&&b.color)||{}).color)||0xccccd6;
        const mat=new THREE.MeshStandardMaterial({color:bcol,transparent:true,opacity:SK_FACE_ALPHA,depthTest:true,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}); // couleur de la pièce, faces très atténuées
          skAnteriorGhost=new THREE.Mesh(g,mat); skAnteriorGhost.name='skAnteriorGhost'; scene.add(skAnteriorGhost);
        }catch(e){}
        try{skAnteriorEdges=occSharpEdges(FR.shape)||[];}catch(e){skAnteriorEdges=[];} // arêtes de l'état antérieur (copiées : survivent à occCleanup)
        ok=true;
      }
    }finally{occCleanup(FR,null);}
  }catch(e){ok=false;}
  if(ok){
    // corps masqués seulement si le fantôme antérieur a réellement été monté — sinon on
    // garde les corps affichés en fondu (même géométrie, jamais d'écran vide).
    skEdit._fade=skAnteriorGhost?'ghost':'bodies';
  }else{
    // Rejeu impossible / aucun solide : on garde les corps affichés en fondu plutôt
    // que de tout masquer (écran vide = ce qu'on corrige).
    try{skEdit._refs=skRefMeshes(bodies.filter(b=>!b.ghost).map(b=>b.mesh));}catch(e2){skEdit._refs=[];}
    skEdit._ghost=[];
    skEdit._refNote='référence : solide fini (rejeu partiel impossible)';
    bodies.forEach(b=>{ if(!b.ghost) b.mesh.visible=true; });
    skEdit._fade='bodies';
  }
  try{skApplyFade();}catch(e){}
}
let skOpenAt=0; // instant d'ouverture : sketchCamTick recadre si la mise en page bouge juste après
function openSketch(id){
  try{e3Close();}catch(e){} // esquisse 3D en cours : refermée, gardée
  try{if(skDimEditInp)skDimEditInp._cancel();}catch(e){} // V0.11.23 : saisie de cote d’une autre esquisse refermée
  try{docCheckpoint();}catch(e){} // filet d'annulation (45) : ce qui précède l'esquisse est relevé à part
  try{const sg=doc.sketches.find(x=>x.id===id);const ng=sg?skGapToAngle(sg):0;
    if(ng)setTimeout(()=>{try{skStatus(ng+' cote(s) d’entraxe entre lignes non parallèles changée(s) en cote(s) d’angle (valeur mesurée).');}catch(e){}},0);}catch(e){}
  // 2026-10-16-006 : nouvelle mise en page des cotes R/Ø — les anciens décalages (calés sur
  // l'étiquette à 45°) sont remis à zéro UNE fois par esquisse.
  try{const s1=doc.sketches.find(x=>x.id===id);if(s1&&!s1.rdV){(s1.dims||[]).forEach(d=>{if(d.type==='radius'||d.type==='diameter'){delete d.ox;delete d.oy;}});s1.rdV=1;}}catch(e){}
  try{const s0=doc.sketches.find(x=>x.id===id);if(s0)(s0.dims||[]).forEach(d=>{
    // référence posée par la 1re version (rayons mal analysés) : réévaluée
    if(d.ref&&!d.refV){delete d.ref;delete d.chk;return;}
    if(!d.chk)d.chk=1;});
    // 2026-10-16-001 : symétrie de côtés déjà rognés par un congé/chanfrein → symétrie de DROITES
    if(s0){const arcPts=new Set();(s0.entities||[]).forEach(e=>{if(e&&e.t==='arc'){arcPts.add(e.pa);arcPts.add(e.pb);}});
      (s0.constraints||[]).forEach(c=>{if(c.type!=='symmetric'||c.inf)return;
        if([c.a,c.b].some(id=>{const l=entById(s0,id);return l&&(arcPts.has(l.p1)||arcPts.has(l.p2));}))c.inf=true;});}
    // 2026-10-16-001 : une référence qui n'est plus en trop (esquisse modifiée depuis) redevient pilotante
    // V0.11.23 : refV=1 — référence VOULUE par l'utilisateur (menu « Rendre RÉFÉRENCE »), gardée telle quelle
    if(s0)(s0.dims||[]).forEach(d=>{if(d.ref&&d.refV!==1&&skDimCanDrive(s0,d)){const mv=skDimMeasure(s0,d);if(mv!=null&&isFinite(mv))d.value=mv;delete d.ref;delete d.refV;}});
    if(s0&&(s0.dims||[]).some(d=>!d.chk))skCheckNewDims(s0);}catch(e){}
  skEdit=doc.sketches.find(s=>s.id===id);if(!skEdit)return;
  sk3dRedessine(); // son tracé 3D s'efface le temps de l'édition
  migrateSketch(skEdit);
  // 1) VERROU puis REBUILD puis REFS (l'ordre compte) : skBuildRefs pose le fondu SK_FACE_ALPHA et
  // les références sur les meshes — avant, il s'appuyait sur l'ancien état (matériaux neufs
  // ensuite → corps opaque) et sur des corps encore en état final (écran vide).
  //   · esquisse consommée  : verrou avant la consommatrice (état qui la précède, Fusion) ;
  //   · esquisse sur face NON consommée : aucun verrou (modèle complet) — la porteuse est
  //     antérieure donc toujours rejouée ; verrouiller après elle excluait les fonctions
  //     suivantes : congés absents de la référence, seul le rectangle restait (test.json) ;
  //   · esquisse libre      : aucun verrou (modèle complet).
  let locked=false;
  const ci=skConsumerIdx(skEdit);
  if(ci>=0){ locked=tlEditLock(doc.features.filter(f=>f.visible!==false)[ci]); }
  if(locked){try{rebuild();}catch(e){}}
  skBuildRefs();
  skTool='select';skChain=null;skArcC=null;skArcA1=null;skArcPa=null;skSpl=null;skPendPt=null;skCoinA=null;skDraft=null;skDown=null;skDrag=null;skDragPushed=false;skDimDrag=null;skSel=null;skSelX=[];skMsg='';skDimLine=null;skDimRef=null;skBox=null;skDragEnt=null;skDyn=null;skInfer=null;skPan=null;skSnapMk=null;skDimPlace=null;skProjectHover=null;skPlHover=null;
  skUndoStack=[];skRedoStack=[];
  document.querySelectorAll('#skToolbar .tool').forEach(x=>x.classList.toggle('on',x.dataset.tool==='select'));
  $('skTitle').textContent='Esquisse — '+skEdit.name+' (plan '+sketchFaceLabel(skEdit)+')';
  skOpenAt=performance.now();
  $('sketchOverlay').classList.add('open');exitFilletMode(true);skRefreshHealth();skFitView();sketchAlignCamera();renderSkPanel();skUndoBtn();
  try{$('skStatWrap').style.display='block';}catch(e){}
  // Arborescence (menu des corps) RABATTUE pendant l'édition : le voile de
  // l'esquisse la laisse transparaître et encombre le plan de travail.
  // Restaurée à la sortie — état antérieur respecté (nesting = sans effet).
  try{if(skTreeFoldSave===null)skTreeFoldSave=treeFolded;if(!treeFolded)treeFoldSet(true);}catch(e){}
  // Menu FAO (colonne #faoWrap : « + Usinage » + posages) : caché pendant l'édition,
  // réouvert à la sortie s'il était ouvert avant — déjà replié : on n'y touche pas.
  // Mêmes règles que l'arborescence : localStorage jamais réécrit en édition.
  try{if(skFaoFoldSave===null)skFaoFoldSave=faoFolded;if(!faoFolded)faoFoldSet(true);}catch(e){}
  // Les mises à niveau ci-dessus (rdV, chk, audit) ne sont pas une modification : la référence du
  // filet les inclut, sans quoi ouvrir puis fermer une esquisse laissait une étape « vide »
  try{docBaseSync();}catch(e){}
  try{lpAuto(skEdit);}catch(e){} // V0.99.82 : liens perdus → la fenêtre s'ouvre (50-esquisse-97)
}
function skIsGhost(sk){
  // Esquisse fantôme : rien de dessiné et rien ne la cite. Elle encombrerait le fil pour rien.
  if(!sk||sk.fao||(sk.entities||[]).length||(sk.dims||[]).length||(sk.constraints||[]).length)return false;
  if(Object.keys(sk.points||{}).some(p=>p!==SK_ORIGIN))return false;
  try{
    const reste=Object.assign({},doc,{sketches:(doc.sketches||[]).filter(s=>s!==sk)});
    return JSON.stringify(reste,(k,v)=>k.charCodeAt(0)===95?undefined:v).indexOf('"'+sk.id+'"')<0;
  }catch(e){return false;} // doute : on garde
}
function skGhostUndo(sk){
  // La création et le retrait de l'esquisse s'annulent : aucune étape d'annulation ne la ramène.
  // L'étape de sa création disparaît si elle ramène au document actuel (rien d'autre n'a changé).
  const top=docUndoStack[docUndoStack.length-1];
  if(top&&top.snap.indexOf('"'+sk.id+'"')<0&&undoSame(JSON.stringify(JSON.parse(top.snap),undoKeyRep),docSnapKey()))docUndoStack.pop();
  docBaseSync();docUndoUI();
}
function closeSketch(save){
  try{if(skDimEditInp)skDimEditInp._cancel();}catch(e){} // V0.11.23
  try{if(skLienRe)lpReAnnuler();}catch(e){} // V0.99.82 : Réattribuer en cours → la fenêtre des liens perdus revient
  skOpenAt=0;
  $('sketchOverlay').classList.remove('open');
  try{$('skStatWrap').style.display='none';}catch(e){}
  sketchRestoreCamera();
  if(skAnteriorGhost){ try{scene.remove(skAnteriorGhost); skAnteriorGhost.geometry.dispose();}catch(e){} skAnteriorGhost=null; }
  bodies.forEach(b=>{
    if(!b.ghost) b.mesh.visible=true;
    if(b._savedOpacity!=null&&b.mesh&&b.mesh.material){ b.mesh.material.opacity=b._savedOpacity; b.mesh.material.transparent=b._savedTransparent; delete b._savedOpacity; delete b._savedTransparent; }
  });
  // Mode de fondu effacé AVANT le rebuild de sortie : sinon buildDone→skApplyFade
  // repose le fondu SK_FACE_ALPHA après restauration et la pièce resterait translucide.
  if(skEdit)skEdit._fade=null;
  skAnteriorEdges=null;
  try{skEdgesDrop();const eo=scene.getObjectByName('edgeOverlay');if(eo)eo.visible=true;}catch(e){}
  // Sortie : le verrou est TOUJOURS levé (validation comme annulation) pour régénérer
  // la fonction modifiée et celles qui suivent ; sans rebuild de sortie, un verrou posé
  // à l'ouverture laisserait l'arbre bloqué.
  if(skEdit)tlEditUnlock();
  // V0.23.20 : esquisse FAO (src/89-fao-murs.js) — quitte doc.sketches AVANT le rejeu :
  // la CAO ne la voit jamais (empreinte du modèle inchangée)
  const faoSk=(skEdit&&skEdit.fao)?skEdit:null;
  if(faoSk)try{faoSkDetach(faoSk);}catch(e){}
  // refermée sans rien dessiner (validée ou annulée) : elle ne laisse pas de fantôme dans le fil
  const fantome=skEdit&&skIsGhost(skEdit)?skEdit:null;
  if(fantome){
    doc.sketches=doc.sketches.filter(s=>s!==fantome);
    if(sel&&sel.kind==='sketch'&&sel.id===fantome.id)sel={kind:null,id:null};
  }
  if(save&&skEdit){try{parApplyAll();}catch(e){}solveSketch(skEdit);cleanupSk(skEdit);if(!faoSk)repSyncForSketch(skEdit.id);markDirty();rebuildEdit(()=>{try{projRefreshRerun(0);}catch(e){}});sel=faoSk?{kind:'faoSetup',id:faoSk.fao}:(fantome?{kind:null,id:null}:{kind:'sketch',id:skEdit.id});renderTree();renderProps();}
  else if(skEdit){markDirty();try{rebuildEdit();}catch(e){}renderTree();renderProps();}
  const skNm=skEdit&&skEdit.name;
  skEdit=null;try{docUndoUI();}catch(e){} // V0.7.6 : les flèches du haut reviennent au document
  sk3dRedessine(); // le rejeu de sortie a eu lieu esquisse encore ouverte : son tracé 3D revient
  // Toute la session d'esquisse = UNE étape d'annulation du document (filet, 45)
  try{if(fantome)skGhostUndo(fantome);undoActLabel='esquisse « '+(skNm||'')+' »';undoActT=Date.now();docCheckpoint();}catch(e){}
  skSel=null;skSelX=[];skChain=null;skArcC=null;skArcPa=null;skSpl=null;skDraft=null;skDown=null;skDrag=null;skDimDrag=null;skDimLine=null;skDimRef=null;skBox=null;skDragEnt=null;skDyn=null;skInfer=null;skPan=null;skSnapMk=null;skDimPlace=null;skProjectHover=null;skPlHover=null;
  // Arborescence re-dépliée à la sortie, sauf si l'état antérieur était
  // rabattu (choix manuel de l'utilisateur conservé).
  try{if(skTreeFoldSave===false)treeFoldSet(false);skTreeFoldSave=null;}catch(e){}
  try{if(skFaoFoldSave===false)faoFoldSet(false);skFaoFoldSave=null;}catch(e){}
  if(faoSk)try{faoSkAfterEdit(faoSk);}catch(e){}
}
const svg=$('skSvg');
const NS='http://www.w3.org/2000/svg';
function svgSize(){return{ W:svg.clientWidth||800,H:svg.clientHeight||500};}
function w2s(x,y){const{W,H}=svgSize();const s=skView.s;return[(W/2+(x-skView.cx)*s),(H/2-(y-skView.cy)*s)];}
function s2w(px,py){const{W,H}=svgSize();const s=skView.s;return[(skView.cx+(px-W/2)/s),(skView.cy-(py-H/2)/s)];}
let skView={s:2.2,cx:0,cy:0}; // vue 2D : échelle px/mm + centre monde (molette = zoom, clic droit glissé = pan, clic-molette glissé = orbite)
// 2026-10-15-008 : TOUTES les tolérances de pointage sont en PIXELS ÉCRAN (divisées par
// l'échelle px/mm). Avant, plusieurs appels ajoutaient des mm fixes (SK_PICK+2, +3) :
// zoomé fort sur une petite pièce, « +2 mm » valait 80 px et la zone des extrémités
// couvrait toute la ligne — on ne pouvait plus prendre que les points.
//   SK_PICK 8 px (entité) · SK_PT 10 px (point, prioritaire) · SK_PICKX 12 px (congé,
//   chanfrein, ajuster) · SK_SNAP 10 px (accroche) · SK_INF 6 px (inférences H/V).
const SK_SCALE_MIN=0.15, SK_SCALE_MAX=600; // px/mm : de ~5 m à ~1 mm à l'écran
const SK_DEF_SPAN=130; // mm visibles par défaut sur le petit côté (pièces ~100 mm)
function skUpdateTols(){SK_SNAP=10/skView.s;SK_PICK=8/skView.s;SK_PT=10/skView.s;SK_PICKX=12/skView.s;SK_INF=6/skView.s;}
function skSnapStep(){const stps=[0.001,0.002,0.005,0.01,0.02,0.05,0.1,0.2,0.5,1,2,5,10,20,50,100,200,500,1000];for(const st of stps){if(st*skView.s>=8)return st;}return 1000;}
function skSnapVal(v){const st=skSnapStep();return Math.round(v/st)*st;}
function skSetZoom(ns,fx,fy){
  const W=svgSize().W,H=svgSize().H,s0=skView.s;
  const s1=Math.max(SK_SCALE_MIN,Math.min(SK_SCALE_MAX,ns));if(s1===s0)return;
  const[wbx,wby]=s2w(fx,fy);skView.s=s1;
  skView.cx=wbx-(fx-W/2)/s1;skView.cy=wby+(fy-H/2)/s1; // le point sous le curseur reste sous le curseur
  skUpdateTols();if(skEdit)drawSketch2D();
}
function skFitView(){
  const P=skEdit?skEdit.points:null,ids=P?Object.keys(P).filter(pid=>pid!==SK_ORIGIN):[]; // l'origine n'entre pas dans le cadrage
  if(!ids.length){
    const refs=skEdit&&skEdit._refs;
    if(refs&&refs.length){ // esquisse vide : cadrer sur la pièce projetée
      let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
      refs.forEach(r=>{
        if(r.type==='circle'&&isFinite(r.cx)&&r.r>0){x0=Math.min(x0,r.cx-r.r);x1=Math.max(x1,r.cx+r.r);y0=Math.min(y0,r.cy-r.r);y1=Math.max(y1,r.cy+r.r);return;} // cercle : pas de x1/x2
        if(r.x1<x0)x0=r.x1;if(r.x1>x1)x1=r.x1;if(r.x2<x0)x0=r.x2;if(r.x2>x1)x1=r.x2;
        if(r.y1<y0)y0=r.y1;if(r.y1>y1)y1=r.y1;if(r.y2<y0)y0=r.y2;if(r.y2>y1)y1=r.y2;});
      if(!(x1>x0)&&!(y1>y0)){x0=-SK_DEF_SPAN/2;x1=SK_DEF_SPAN/2;y0=-SK_DEF_SPAN/2;y1=SK_DEF_SPAN/2;} // références sans étendue lisible
      const{W,H}=svgSize(),bw=Math.max(x1-x0,1),bh=Math.max(y1-y0,1);
      skView.s=Math.max(SK_SCALE_MIN,Math.min(SK_SCALE_MAX,Math.min(W/bw,H/bh)*0.7));
      skView.cx=(x0+x1)/2;skView.cy=(y0+y1)/2;
      skUpdateTols();if(skEdit)drawSketch2D();return;
    }
    {const{W,H}=svgSize();skView={s:Math.max(SK_SCALE_MIN,Math.min(W,H)/SK_DEF_SPAN),cx:0,cy:0};} // esquisse vide : ~130 mm visibles
    skUpdateTols();if(skEdit)drawSketch2D();return;}
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  // V1.5.21 (Fred, 04/12, MERLIN-45-002, esquisse 4 : « je ne vois rien ») : on cadre le TRACÉ — un
  // centre d'arc n'est pas du dessin. Une arête presque droite projetée en arc de 3 822 km de rayon
  // mettait son centre à des milliers de km : le cadrage dézoomait au minimum, la pièce disparaissait.
  // Arcs : extrémités + points de l'arc ; cercles : centre ± rayon ; autres points tels quels.
  const add=(x,y)=>{if(!isFinite(x)||!isFinite(y))return;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;};
  const centre=new Set(),autre=new Set();
  (skEdit.entities||[]).forEach(e=>{
    if(!e)return;
    for(const k in e){if(typeof e[k]==='string'&&P[e[k]]&&k!=='id')(e.t==='arc'&&k==='pc'?centre:autre).add(e[k]);}
    try{
      if(e.t==='arc'){const C=P[e.pc],an=arcAngles(skEdit,e);
        if(C&&an&&isFinite(e.r||0)){const r=Math.hypot(P[e.pa].x-C.x,P[e.pa].y-C.y);
          for(let i=0;i<=16;i++){const t=an.a1+(an.a2-an.a1)*i/16;add(C.x+r*Math.cos(t),C.y+r*Math.sin(t));}}}
      else if(e.t==='circle'&&P[e.pc]&&e.r>0){const C=P[e.pc];add(C.x-e.r,C.y-e.r);add(C.x+e.r,C.y+e.r);}
    }catch(err){}
  });
  ids.forEach(pid=>{if(centre.has(pid)&&!autre.has(pid))return;const p=P[pid];add(p.x,p.y);});
  if(!(x1>=x0))ids.forEach(pid=>{const p=P[pid];add(p.x,p.y);}); // rien d'autre : tous les points
  // bw/bh plancher 0,01 mm (était 1 mm : une esquisse de 0,5 mm cadrait comme 1 mm)
  const{W,H}=svgSize(),bw=Math.max(x1-x0,0.01),bh=Math.max(y1-y0,0.01);
  skView.s=Math.max(SK_SCALE_MIN,Math.min(SK_SCALE_MAX,Math.min(W/bw,H/bh)*0.7));
  skView.cx=(x0+x1)/2;skView.cy=(y0+y1)/2;
  skUpdateTols();if(skEdit)drawSketch2D();
}
function evXY(e){const r=svg.getBoundingClientRect();return s2w(e.clientX-r.left,e.clientY-r.top);}
// Événement souris ramené à la « vue normale » : en orbite, clientX/clientY sont remplacés par
// le point du plan sous le curseur (application affine inverse). Les gestionnaires du SVG
// (positions ET écarts de glisser) n'ont donc pas à connaître l'angle de vue.
function skEv(e){
  if(!skOrbOn()||!e)return e;
  const r=svg.getBoundingClientRect(),[x,y]=skOrbInv(e.clientX-r.left,e.clientY-r.top),cx=r.left+x,cy=r.top+y;
  return new Proxy(e,{get(t,k){if(k==='clientX')return cx;if(k==='clientY')return cy;const v=t[k];return typeof v==='function'?v.bind(t):v;}});
}
let SK_SNAP=5, SK_INF=2.5, SK_PICK=4, SK_PT=5, SK_PICKX=6;
skUpdateTols();
let skTool='select',skDraft=null,skMsg='',skOffArm=null;
let skDown=null,skChain=null,skInfer=null,skSnapMk=null,skSel=null,skSelX=[],skDrag=null,skDragMoved=false,skDragPushed=false,skDimDrag=null,skPan=null,skDragSnap=null,skDragFrom=null; // skDragSnap : accroche du point glissé (V0.11.24) ; skDragFrom : départ du glisser (V0.11.27)
let skBox=null,skDragEnt=null,skDyn=null; // sélection rect · déplacement d'entité · saisie dynamique (longueur/angle)
let skOffsetD=3; // distance « auto » du menu ⇄ Décaler (contexte) : déclarée ici car le menu la lit AVANT tout usage de l'outil — sinon ReferenceError et menu jamais affiché
let skDimPlace=null; // placement de cote : {id} → la cote suit le curseur jusqu'au clic
let skPendPt=null,skCoinA=null,skCornA=null,skArcC=null,skArcA1=null,skArcPa=null;
let skSpl=null; // spline en cours de tracé : {pts:[{x,y,snap}]} (50-esquisse-6)
let skProjectHover=null; // ⧉ : arête projetable sous le curseur (preview orange)
