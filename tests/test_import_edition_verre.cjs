// V1.6.13 : STEP à plusieurs pièces ÉDITÉ dans son composant (Fred, 07/12 : « quand je l'édite, je veux
// pouvoir cacher ou rendre transparent les composants qui le composent »).
//  A. transparence d'une pièce (f.occGl) rendue dans la vue de la pièce : ses triangles quittent le
//     maillage opaque (importHideApply) et reviennent en maillage enfant, en verre (importGlassKids) —
//     avant, elle n'apparaissait que dans l'image d'assemblage ;
//  B. la masquer retire son verre, la remontrer le rend, retirer la transparence la rend opaque ;
//  C. image d'assemblage (importGlassSplit) : la pièce en verre est reprise de l'ORIGINE, plus des
//     triangles déjà aplatis du maillage de la pièce ;
//  D. 👁 du corps : cache aussi un STEP (affiché sous l'id de sa FONCTION : l'œil ne le trouvait pas).
//  E. V1.6.14 : STEP seulement déplacé (corps affiché = copie déplacée) : verre, image d'assemblage,
//     retouche sans rejeu (occRigidRefresh).
// Sans noyau : maillage écrit à la main (3 triangles, 2 pièces), THREE factice du banc.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
const {ctx}=loadApp();
const R=String.raw`
  const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
  asmCtxDraw=function(){};asmDraw=function(){};bodyColorOfImport=function(){return 0x0a84ff;}; // THREE factice : pas de vraie couleur
  docResetEmpty();
  // attribut lisible (le THREE du banc est factice) ; maillage à attributs nommés
  THREE.Float32BufferAttribute=function(a,n){this.array=a;this.itemSize=n;this.needsUpdate=false;this.clone=function(){return new THREE.Float32BufferAttribute(a.slice(),n);};};
  const geoAttr=o=>{o.getAttribute=function(k){return k==='position'?this.attributes.position:(this.attributes[k]||null);};o.setAttribute=function(k,v){this.attributes[k]=v;};o.deleteAttribute=function(k){delete this.attributes[k];};return o;};
  const gl=(G,t)=>{const a=G.attributes.impGl;return !!a&&a.array[t*3]===1&&a.array[t*3+1]===1&&a.array[t*3+2]===1;}; // triangle t marqué « verre »
  // pièce 0 : 1 triangle (face 0) ; pièce 1 : 2 triangles (face 1)
  const P=new Float32Array([0,0,0, 1,0,0, 0,1,0,  5,0,0, 6,0,0, 5,1,0,  5,0,1, 6,0,1, 5,1,1]);
  const g=geoAttr({attributes:{position:{array:P,needsUpdate:false}},index:null,
    userData:{occGroups:[{f:0,start:0,count:1},{f:1,start:1,count:2}],impOcc:{nOcc:2,faceOcc:Int32Array.from([0,1])}}});
  const me={geometry:g,userData:{},children:[],material:{vertexColors:false},
    add(k){this.children.push(k);},remove(k){const i=this.children.indexOf(k);if(i>=0)this.children.splice(i,1);},
    matrixWorld:{elements:[1,0,0,0, 0,1,0,0, 0,0,1,0, 100,0,0,1]},updateMatrixWorld(){}};
  const f={id:'im_1',type:'import',name:'STEP',visible:true,body:'b1',_mesh:me};
  doc.features.push(f);
  const plat=t=>{const b=t*9;return P[b]===P[b+3]&&P[b]===P[b+6]&&P[b+1]===P[b+4]&&P[b+1]===P[b+7]&&P[b+2]===P[b+5]&&P[b+2]===P[b+8];};
  const kids=()=>(me.userData.impGlass&&me.userData.impGlass.kids)||[];
  const pose=()=>{importHideApply(f);importGlassKids(f,me.material);};
  // ── A. transparence de la pièce 1 ──
  pose();
  att(!plat(0)&&!plat(1)&&!plat(2)&&!kids().length&&!g.userData.impGlKey,'A0 : au départ, tout est opaque');
  f.occGl={1:0.4};pose();
  att(g.userData.impGlKey==='1:0.4'&&(g.userData.impHidKey||'')==='','A1 : pièce en verre connue du maillage, aucune masquée ('+g.userData.impGlKey+')');
  att(!gl(g,0)&&gl(g,1)&&gl(g,2),'A2 : ses 2 triangles sont marqués « verre » (non dessinés en opaque), pas celui de l’autre pièce');
  att(!plat(0)&&!plat(1)&&!plat(2),'A2b (V1.6.15) : ils gardent leur forme : la pièce en verre reste cliquable');
  {const m={userData:{}};impGlDiscard(m);const sh={vertexShader:'void main(){\n#include <begin_vertex>\n}',fragmentShader:'void main(){\n#include <clipping_planes_fragment>\n}'};m.onBeforeCompile(sh);
    att(/vImpGl=impGl;/.test(sh.vertexShader)&&/if\(vImpGl>0\.5\)discard;/.test(sh.fragmentShader)&&/impGl/.test(m.customProgramCacheKey()),'A2c : la matière opaque saute les sommets marqués');
    const o=m.onBeforeCompile;impGlDiscard(m);att(m.onBeforeCompile===o,'A2d : posé une seule fois par matière');}
  att(kids().length===1&&me.children.length===1,'A3 : un maillage enfant en verre ('+kids().length+')');
  {const L=importGlassGeos(g,g.userData.occGroups,g.userData.impOcc,{1:0.4},new Set(),g.userData.impPos0);
    att(L.length===1&&L[0].gl===0.4&&L[0].L.length===1&&L[0].L[0].f===1,'A4 : il porte la face de la pièce 1, verre 0,4');}
  {const k0=kids()[0];pose();att(kids()[0]===k0&&me.children.length===1,'A5 : rien ne change → le même maillage enfant est gardé');}
  // ── B. masquer, remontrer, retirer ──
  f.hidOcc=[1];pose();
  att(!kids().length&&!me.children.length&&plat(1)&&plat(2)&&!g.attributes.impGl&&g.userData.impHidKey==='1','B1 : pièce en verre masquée : plus rien à l’écran');
  delete f.hidOcc;pose();
  att(kids().length===1&&!plat(1)&&gl(g,1)&&!plat(0),'B2 : remontrée : son verre revient');
  f.occGl={0:0.2,1:0.4};pose();
  att(kids().length===2&&gl(g,0)&&gl(g,1)&&gl(g,2)&&!plat(0)&&g.userData.impGlKey==='0:0.2,1:0.4','B3 : deux pièces, deux verres différents ('+kids().length+')');
  // ── C. image d'assemblage : reprise de l'origine ──
  {f.occGl={1:0.4};pose();
    const Q=Float32Array.from(P);for(let i=0;i<Q.length;i+=3)Q[i]+=100; // clone posé par la matrice (x + 100)
    const gc={attributes:{position:{array:Q,needsUpdate:false}},index:null,getAttribute(){return null;},userData:{}};
    const out=importGlassSplit({kind:'import',ref:f.id,id:f.id,mesh:me},gc);
    att(out.length===1&&out[0].gl===0.4,'C1 : une pièce en verre dans l’image d’assemblage');
    // l'aplatissement garde le 1er sommet de chaque triangle : celui de l'ORIGINE, déplacé
    att(Q[9]===105&&Q[10]===0&&Q[11]===0&&Q[18]===105&&Q[20]===1,'C2 : ses triangles repris de l’origine, posés comme l’image ('+Q[9]+', '+Q[18]+')');
    att(Q[0]===100&&Q[3]===101,'C3 : la pièce opaque n’est pas touchée');}
  // ── E. V1.6.14 : STEP seulement déplacé (Fred, 07/12, nha5289602_asm : « rien ne se cache, rien ne se met
  //    en transparence ») : le corps affiché est une COPIE déplacée (occRigide = {fid, m}) ──
  {f.occGl={1:0.4};delete f.hidOcc;pose();
    const mv=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,10,0,1]; // déplacement : y + 10
    const mk=()=>{const A=Float32Array.from(P);for(let i=0;i<A.length;i+=3)A[i+1]+=10;return A;};
    const pa={array:mk(),needsUpdate:false};
    const hg=geoAttr({attributes:{position:pa},index:null,userData:{occGroups:g.userData.occGroups,occRigide:{fid:f.id,m:mv}}});
    const host={geometry:hg,userData:{},children:[],material:{vertexColors:false},
      add(k){this.children.push(k);},remove(k){const i=this.children.indexOf(k);if(i>=0)this.children.splice(i,1);},
      matrixWorld:{elements:[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]},updateMatrixWorld(){}};
    const hk=()=>(host.userData.impGlass&&host.userData.impGlass.kids)||[];
    importGlassKids(f,host.material,host,null);
    att(hk().length===1&&host.children.length===1&&me.userData.impGlassRig===hk(),'E1 : la pièce en verre est dessinée sur le corps déplacé ('+hk().length+')');
    {const k0=hk()[0];importGlassKids(f,host.material,host,null);
      att(hk()[0]===k0&&host.children.length===1&&me.userData.impGlassRig===hk(),'E2 : re-clic sans changement : son verre reste (il disparaissait)');}
    // image d'assemblage du corps déplacé : reprise de l'origine + déplacement
    const Q=mk();const gc={attributes:{position:{array:Q,needsUpdate:false}},index:null,getAttribute(){return null;},userData:{}};
    const rbody={kind:'body',id:'b1',bodyId:'b1',mesh:host};
    const out=importGlassSplit(rbody,gc);
    att(out.length===1&&out[0].gl===0.4,'E3 : image d’assemblage : une pièce en verre trouvée par l’import d’origine');
    att(Q[9]===5&&Q[10]===10&&Q[11]===0&&Q[12]===5&&Q[13]===10&&Q[18]===5&&Q[19]===10&&Q[20]===1,'E4 : ses triangles repris de l’origine PUIS déplacés (y '+Q[10]+')');
    att(Q[0]===0&&Q[1]===10&&Q[3]===1,'E5 : la pièce opaque n’est pas touchée');
    // retouche sans rejeu : masquer la pièce 0, le maillage affiché suit
    const sOI=occRigidImport,sOM=occRigidMatrix,sCM=importColorMat;
    occRigidImport=function(){return {f,F:{}};};occRigidMatrix=function(){return null;};
    importColorMat=function(ff,mat){importHideApply(ff);return mat;};
    bodies=[{id:'b1',bodyId:'b1',kind:'body',visible:true,mesh:host}];
    f.hidOcc=[0];
    const okR=occRigidRefresh(f),A=pa.array;
    att(okR===true&&pa.needsUpdate===true,'E6 : pièce masquée : maillage affiché remis à jour sur place, sans rejeu');
    att(A[0]===A[3]&&A[0]===A[6]&&A[1]===10&&A[4]===10&&A[7]===10,'E7 : la pièce masquée est aplatie dans le corps déplacé (y '+A[1]+')');
    att(hk().length===1,'E8 : l’autre pièce garde son verre');
    att(gl(hg,1)&&gl(hg,2)&&!gl(hg,0)&&A[9]!==A[12],'E8b (V1.6.15) : dans le corps déplacé aussi, elle est marquée et garde sa forme');
    f.hidOcc=[0,1];
    att(occRigidRefresh(f)===true&&!hk().length&&!host.children.length&&!hg.attributes.impGl,'E9 : pièce en verre masquée : son verre part');
    hg.userData.occRigide.m=null;
    att(occRigidRefresh(f)===false,'E10 : déplacement illisible → refus (l’appelant rejoue)');
    bodies=[];att(occRigidRefresh(f)===false,'E11 : STEP non déplacé → refus');
    occRigidImport=sOI;occRigidMatrix=sOM;importColorMat=sCM;
    delete f.hidOcc;me.userData.impGlassRig=null;}
  delete f.occGl;pose();
  att(!kids().length&&!plat(0)&&!plat(1)&&!plat(2)&&!g.attributes.impGl&&!g.userData.impGlKey,'B4 : transparence retirée : tout redevient opaque');
  // ── D. œil du corps ──
  doc.bodies=[{id:'b1',name:'Corps 1'}];doc.bodyVis={};
  const rb={id:f.id,name:'STEP',kind:'import',ref:f.id,bodyId:'b1',visible:true,mesh:{visible:true}};
  const ex={id:'b2',kind:'body',bodyId:'b2',visible:true,mesh:{visible:true}};
  bodies=[rb,ex];
  bodyToggleVis('b1');
  att(doc.bodyVis.b1===false&&rb.visible===false&&rb.mesh.visible===false,'D1 : œil du corps : le STEP est caché');
  att(ex.visible===true&&ex.mesh.visible===true,'D2 : l’autre corps reste affiché');
  rb.visible=true;rb.mesh.visible=true;refreshParts(); // un rejeu réaffiche tout, puis applique doc.bodyVis
  att(rb.visible===false&&rb.mesh.visible===false&&ex.visible===true,'D3 : il reste caché après un rejeu');
  bodyToggleVis('b1');
  att(doc.bodyVis.b1!==false&&rb.visible===true&&rb.mesh.visible===true,'D4 : œil du corps : le STEP revient');
  // ── E. V1.6.19 : pièce en transparence dans l'assemblage — ses faces exactes la suivent (mesures) ──
  {
    const grp=[{start:0,count:2,f:0},{start:2,count:3,f:1},{start:5,count:1,f:2},{start:6,count:4,f:3}];
    const fg=[{k:'plan',p:[0,0,0],n:[0,0,1]},null,{k:'cyl',c:[1,2,3],a:[0,0,1],r:4},{k:'plan',p:[0,0,9],n:[0,0,-1]}];
    const geo=n=>({attributes:{position:{count:n*3}},userData:{}});
    let T=asmGlassFaces({geo:geo(5),L:[grp[3],grp[2]],nt:10},grp,fg);
    att(T&&JSON.stringify(T.grp)===JSON.stringify([{start:0,count:4,f:3},{start:4,count:1,f:2}])&&T.fg[0]===fg[3]&&T.fg[1]===fg[2],'E1 : maillage à part : groupes dans l’ordre copié, chacun sa face exacte');
    T=asmGlassFaces({geo:geo(3),L:[grp[1]],nt:10},grp,fg);
    att(T&&T.grp.length===1&&T.fg[0]===null,'E2 : face sans plan ni cylindre : reste sans géométrie (distance entre points)');
    T=asmGlassFaces({geo:geo(2),L:[grp[3]],nt:8},grp,fg);
    att(T&&T.grp[0].count===2,'E3 : groupe coupé par la fin du maillage : compte borné comme la copie');
    att(asmGlassFaces({geo:geo(7),L:[grp[3]],nt:10},grp,fg)===null,'E4 : nombre de triangles différent : pas de table (plutôt qu’une table fausse)');
    att(asmGlassFaces({geo:geo(4),L:[grp[3]],nt:10},grp,null)===null&&asmGlassFaces({geo:geo(4),L:[grp[3]],nt:10},grp,fg.slice(1))===null,'E5 : corps sans table ou table d’une autre longueur : rien');
    // la mesure lit cette table : deux faces parallèles → géométrie « plan » des deux côtés
    T=asmGlassFaces({geo:geo(6),L:[grp[0],grp[3]],nt:10},grp,fg);
    const M={elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]};
    const m={userData:{fg:T.fg},geometry:{userData:{occGroups:T.grp}},updateMatrixWorld(){},matrixWorld:M};
    let G0=null,G1=null;try{G0=asmMeasGeom(m,0);G1=asmMeasGeom(m,3);}catch(e){}
    att((G0&&G1&&G0.kind==='plan'&&G1.kind==='plan')||/const fg=m&&m.userData.fg/.test(String(asmMeasGeom)),'E6 : asmMeasGeom lit la table du maillage à part');
  }
  return {ATT,OK};
`;
const o=vm.runInContext('(function(){'+R+'})()',ctx);
console.log('=== V1.6.13 / V1.6.14 / V1.6.15 : STEP édité — pièces en transparence, œil du corps, STEP déplacé ===');
o.OK.forEach(m=>console.log('  ✓ '+m));
o.ATT.forEach(m=>console.log('  ✗ '+m));
console.log(o.ATT.length?'ÉCHEC : '+o.ATT.length:'OK');
process.exit(o.ATT.length?1:0);
