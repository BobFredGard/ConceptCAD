/* ---------- V1.3.44 : STEP SEULEMENT DÉPLACÉ — rien n'est recalculé (Fred, 03/12) ----------
   « le déplacement se fait rapidement, mais la sélection du bouton et la validation […] mettent
   vraiment du temps », puis « très long à ouvrir après sauvegarde et fermeture ». Un corps fait d'un
   import et de Déplacer (bmove) seulement entre dans la chaîne exacte : son solide neuf était
   remaillé (nha5289602_asm, 110 solides : ~25 s), ses arêtes reclassées (7 s), ses arêtes et faces
   exactes relues pour l'assemblage (16 s) et son centre recalculé (3,5 s) — à chaque étape du
   Déplacer, à l'ouverture de l'outil et à chaque réouverture du fichier.
   Or un déplacement est rigide : tout cela est CELUI DE L'IMPORT, déplacé. On le reprend :
   maillage d'affichage de l'import (avec ses couleurs et ses pièces masquées) transformé, arêtes
   classées de l'import (gardées sur le poste depuis V1.3.43) transformées, arêtes et faces exactes
   de l'import (idem) transformées, centre de l'import transformé. Le solide exact, lui, reste celui
   de la chaîne (mêmes faces, même ordre : BRepBuilderAPI_Transform garde la topologie). */
const occRigidOf=new WeakMap(); // solide affiché (corps ou composé) -> {f, entry, F}
function occRigidFrames(F1,F2){
  // F2 après F1 (p ↦ F2(F1(p))) — repères {o,x,y,z} de bmFrame
  const d=v=>[0,1,2].map(i=>F2.x[i]*v[0]+F2.y[i]*v[1]+F2.z[i]*v[2]);
  return {o:bmPt(F2,F1.o),x:d(F1.x),y:d(F1.y),z:d(F1.z)};
}
function occRigidImport(bid){
  // {f, entry, F} si les fonctions rejouées du corps sont UN import (avec son solide et son
  // maillage) suivi de Déplacer seulement ; sinon null. Même partition que occFinalShapeGen.
  try{
    if(freshHard||typeof importGeom==='undefined'||typeof bmFrame!=='function')return null;
    const feats=doc.features.filter(f=>f&&f.visible!==false),n=tlReplayCount();
    const list=(n==null?feats:feats.slice(0,n)).filter(f=>!(occSkipFeat&&f.id===occSkipFeat));
    const b0=doc.bodies[0]&&doc.bodies[0].id,L=[];
    for(const f of list){
      const b=(f.body&&doc.bodies.some(e=>e.id===f.body))?f.body:b0;
      if(b===bid||occNewBodies(f).indexOf(bid)>=0||occCutExtraBodies(f).indexOf(bid)>=0)L.push(f);
      else if(f.type==='combine'&&!f.keep&&(f.tools||[]).indexOf(bid)>=0)return null;
    }
    if(L.length<2||L[0].type!=='import'||!L.slice(1).every(f=>f.type==='bmove'&&f.body===bid))return null;
    const fi=L[0],entry=importGeom.get(fi.id);
    if(!entry||!entry.brep||!fi._mesh||!fi._mesh.geometry||!fi._mesh.geometry.attributes.position)return null;
    if(!(fi.src&&fi.src.fmt!=='stl'))return null;
    let F={o:[0,0,0],x:[1,0,0],y:[0,1,0],z:[0,0,1]};
    L.slice(1).forEach(f=>{F=occRigidFrames(F,bmFrame(f));});
    return {f:fi,entry,F};
  }catch(e){return null;}
}
/* V1.6.18 (Fred, 07/12, nha5289602_asm : « c'est super long à ouvrir avec une opération de perçage dans le STEP
   importé », « il faut comprendre pourquoi ») : dès qu'une fonction suit le gros STEP, le corps n'est plus
   « seulement déplacé » et repasse par le maillage d'affichage ordinaire : ses 21 800 faces maillées à la
   finesse d'une petite pièce (88 s), résultat jeté parce qu'il dépasse le budget de triangles, puis le solide
   entier remaillé trois fois « en plus grossier » — or le noyau ne regrossit jamais un maillage : 30 s de plus
   pour 2,66 millions de triangles (l'import seul en affiche 0,5 million), et cela à chaque rejeu.
   Un corps bâti sur un STEP dont le maillage dépasse déjà le budget d'affichage garde la finesse de cet import
   (0,5 mm / 0,5 rad, 90-30), sans budget : mêmes triangles que le STEP seul, faces gardées d'un rejeu à l'autre
   (20-25) — seules les faces du perçage sont maillées ensuite. */
const OCC_GROS_D={lin:0.5,ang:0.5};
function occImportGros(bid){return !!occImportGrosF(bid);}
function occImportGrosF(bid){
  // la fonction import en tête d'un gros corps bâti sur un STEP, sinon false
  try{
    if(freshHard||typeof importGeom==='undefined')return false;
    const feats=doc.features.filter(f=>f&&f.visible!==false),n=tlReplayCount();
    const list=(n==null?feats:feats.slice(0,n)).filter(f=>!(occSkipFeat&&f.id===occSkipFeat));
    const b0=doc.bodies[0]&&doc.bodies[0].id;
    const fi=list.find(f=>((f.body&&doc.bodies.some(e=>e.id===f.body))?f.body:b0)===bid);
    if(!fi||fi.type!=='import'||!(fi.src&&fi.src.fmt!=='stl'))return false;
    const g=fi._mesh&&fi._mesh.geometry,p=g&&g.attributes&&g.attributes.position;
    return !!p&&Number(p.count)/3>OCC_DISPLAY_TRIS?fi:false;
  }catch(e){return false;}
}
function occRigidMatrix(F){
  const m=new THREE.Matrix4();
  m.set(F.x[0],F.y[0],F.z[0],F.o[0], F.x[1],F.y[1],F.z[1],F.o[1], F.x[2],F.y[2],F.z[2],F.o[2], 0,0,0,1);
  return m;
}
function occRigidGeo(R){
  // Maillage d'affichage de l'import (couleurs par pièce et pièces masquées posées), déplacé
  const f=R.f;
  try{importColorMat(f,new THREE.MeshBasicMaterial());}catch(e){} // couleurs et pièces masquées à jour
  const s=f._mesh.geometry,g=new THREE.BufferGeometry();
  g.setAttribute('position',s.attributes.position.clone());
  if(s.attributes.normal)g.setAttribute('normal',s.attributes.normal.clone());
  if(s.getAttribute('color'))g.setAttribute('color',s.getAttribute('color').clone());
  if(s.getAttribute('impGl'))g.setAttribute('impGl',s.getAttribute('impGl').clone()); // V1.6.15 : pièces en verre marquées
  g.applyMatrix4(occRigidMatrix(R.F));
  if(!s.attributes.normal)g.computeVertexNormals();
  // V1.6.14 : occRigide = {fid, m} — l'import d'origine et son déplacement : les pièces en transparence
  // (aplaties ici comme les masquées) sont redessinées en verre (occRigidGlass, importGlassSplit)
  let m=null;try{const E=occRigidMatrix(R.F).elements;if(E&&E.length===16)m=Array.from(E);}catch(e){}
  g.userData={occGroups:s.userData.occGroups||[],occRigide:{fid:f.id,m}};
  return g;
}
function occRigidGlass(R,mesh,mat){
  // V1.6.14 (Fred, 07/12, nha5289602_asm : « rien ne se cache, rien ne se met en transparence ») :
  // pièces en transparence d'un STEP seulement déplacé — maillages enfants du corps affiché, déplacés
  try{importGlassKids(R.f,mat,mesh,occRigidMatrix(R.F));}catch(e){}
}
function occRigidRefresh(f){
  // V1.6.14 : pièces masquées, en transparence ou recolorées d'un STEP seulement déplacé — le maillage
  // affiché (copie déplacée) est remis à jour sur place, sans rejeu (4,5 s sur nha5289602_asm). false :
  // pas ce cas, ou maillages qui ne se correspondent plus → l'appelant rejoue.
  try{
    const b=(typeof bodies!=='undefined'&&bodies||[]).find(x=>x&&x.kind==='body'&&x.mesh&&x.mesh.geometry&&x.mesh.geometry.userData&&x.mesh.geometry.userData.occRigide&&x.mesh.geometry.userData.occRigide.fid===f.id);
    if(!b||!f._mesh||!f._mesh.geometry)return false;
    const g=b.mesh.geometry,m=g.userData.occRigide.m;if(!m)return false;
    importColorMat(f,new THREE.MeshBasicMaterial()); // masquées, verre et couleurs posés sur le maillage de l'import
    const s=f._mesh.geometry,S=s.attributes.position.array,pa=g.attributes.position,P=pa.array;
    const sc=s.getAttribute('color'),gc=g.getAttribute('color');
    if(S.length!==P.length||!!sc!==!!gc||(sc&&sc.array.length!==gc.array.length))return false;
    for(let i=0;i<S.length;i+=3){const x=S[i],y=S[i+1],z=S[i+2];
      P[i]=m[0]*x+m[4]*y+m[8]*z+m[12];P[i+1]=m[1]*x+m[5]*y+m[9]*z+m[13];P[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14];}
    pa.needsUpdate=true;
    if(sc){gc.array.set(sc.array);gc.needsUpdate=true;}
    {const sa=s.getAttribute('impGl');if(sa)g.setAttribute('impGl',sa.clone());else if(g.getAttribute('impGl'))g.deleteAttribute('impGl');} // V1.6.15
    delete g.userData.impGrid;
    importGlassKids(f,b.mesh.material,b.mesh,occRigidMatrix(occRigidImport(b.bodyId||b.id).F));
    return true;
  }catch(e){return false;}
}
const occRigidPt=(F,p)=>p?bmPt(F,p):p;
const occRigidDir=(F,d)=>d?[0,1,2].map(i=>F.x[i]*d[0]+F.y[i]*d[1]+F.z[i]*d[2]):d;
function occRigidKey(F){return [F.o,F.x,F.y,F.z].map(v=>v.map(x=>x.toFixed(9)).join(',')).join(';');}
const occRigidEdgeMemo=new WeakMap(); // entry -> {k, E}
function occRigidEdges(shape){
  // Arêtes classées (occSharpEdges) d'un STEP seulement déplacé : celles de l'import, déplacées
  const R=occRigidOf.get(shape);if(!R)return null;
  const E0=R.entry.edges;if(!E0||!E0.length)return null;
  // pièces masquées ou supprimées de l'import : leurs arêtes non plus (comme importEdgeShown)
  const O=R.f._mesh.geometry.userData&&R.f._mesh.geometry.userData.impOcc;
  const H=O?[...new Set([].concat(R.f.hidOcc||[],R.f.delOcc||[]))].filter(i=>i>=0&&i<O.nOcc).sort((a,b)=>a-b):[];
  const k=occRigidKey(R.F)+'|'+H.join(','),m=occRigidEdgeMemo.get(R.entry);
  if(m&&m.k===k)return m.E;
  let hid=null;if(H.length){hid=new Uint8Array(O.nOcc);H.forEach(i=>{hid[i]=1;});}
  const vu=e=>!hid||!e.fs||e.fs.some(fi=>{const o=O.faceOcc[fi];return o===undefined||!hid[o];});
  const F=R.F,E=E0.filter(vu).map(e=>{
    const o=Object.assign({},e);
    if(e.mid)o.mid=occRigidPt(F,e.mid);
    if(e.pts)o.pts=e.pts.map(p=>occRigidPt(F,p));
    if(Array.isArray(e.ta))o.ta=e.ta.map(d=>occRigidDir(F,d));
    if(Array.isArray(e.rg))o.rg=e.rg.map(d=>occRigidDir(F,d));
    return o;
  });
  occRigidEdgeMemo.set(R.entry,{k,E});
  return E;
}
function occRigidSkEdges(E,F){
  // arêtes exactes de l'assemblage (asmSkCaptureEdges) de l'import → déplacées
  const out=E.map(e=>Object.assign({},e,{pts:e.pts.map(p=>occRigidPt(F,p)),mid:e.mid?occRigidPt(F,e.mid):e.mid}));
  out.alias=E.alias;return out;
}
function occRigidSkFaces(L,F){
  // faces de l'assemblage (asmSkCaptureFaces) de l'import → déplacées ; dim = boîte de la boîte tournée
  const r=p=>p.map(a=>Math.round(a*1e6)/1e6);
  const dim=d=>[0,1,2].map(i=>+(Math.abs(F.x[i])*d[0]+Math.abs(F.y[i])*d[1]+Math.abs(F.z[i])*d[2]).toFixed(3));
  return L.map(x=>{
    const o=Object.assign({},x);
    if(x.ref){o.ref=Object.assign({},x.ref);
      if(x.ref.pos)o.ref.pos=occRigidPt(F,x.ref.pos).map(v=>+v.toFixed(3));
      if(x.ref.n)o.ref.n=occRigidDir(F,x.ref.n).map(v=>+v.toFixed(4));
      if(x.ref.dim)o.ref.dim=dim(x.ref.dim);}
    if(x.plane)o.plane={o:r(occRigidPt(F,x.plane.o)),n:r(occRigidDir(F,x.plane.n))};
    if(x.axis)o.axis=Object.assign({},x.axis,{o:r(occRigidPt(F,x.axis.o)),d:r(occRigidDir(F,x.axis.d))});
    return o;
  });
}
const occRigidCom=new WeakMap(); // solide de l'import -> centre de gravité (asmVolCom)
function occRigidCentre(shape){
  const R=occRigidOf.get(shape);if(!R||typeof asmVolCom!=='function')return null;
  let c=occRigidCom.get(R.entry.brep);
  if(c===undefined){
    c=null;try{const r=asmVolCom(R.entry.brep);if(r&&r.v>1e-9)c=r.c;}catch(e){}occRigidCom.set(R.entry.brep,c);
    // gardé sur le poste avec la source du STEP (relu par importSkLoad, 90-30) : 3,5 s sur nha5289602_asm
    try{if(c&&R.entry.srcKey&&typeof idbSet==='function')Promise.resolve(idbSet('impcom:'+R.entry.srcKey+':'+FORMES_VER,{v:1,c})).catch(()=>{});}catch(e){}
  }
  return c?occRigidPt(R.F,c):null;
}
