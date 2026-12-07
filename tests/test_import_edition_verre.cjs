// V1.6.13 : STEP à plusieurs pièces ÉDITÉ dans son composant (Fred, 07/12 : « quand je l'édite, je veux
// pouvoir cacher ou rendre transparent les composants qui le composent »).
//  A. transparence d'une pièce (f.occGl) rendue dans la vue de la pièce : ses triangles quittent le
//     maillage opaque (importHideApply) et reviennent en maillage enfant, en verre (importGlassKids) —
//     avant, elle n'apparaissait que dans l'image d'assemblage ;
//  B. la masquer retire son verre, la remontrer le rend, retirer la transparence la rend opaque ;
//  C. image d'assemblage (importGlassSplit) : la pièce en verre est reprise de l'ORIGINE, plus des
//     triangles déjà aplatis du maillage de la pièce ;
//  D. 👁 du corps : cache aussi un STEP (affiché sous l'id de sa FONCTION : l'œil ne le trouvait pas).
// Sans noyau : maillage écrit à la main (3 triangles, 2 pièces), THREE factice du banc.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
const {ctx}=loadApp();
const R=String.raw`
  const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
  asmCtxDraw=function(){};asmDraw=function(){};bodyColorOfImport=function(){return 0x0a84ff;}; // THREE factice : pas de vraie couleur
  docResetEmpty();
  // pièce 0 : 1 triangle (face 0) ; pièce 1 : 2 triangles (face 1)
  const P=new Float32Array([0,0,0, 1,0,0, 0,1,0,  5,0,0, 6,0,0, 5,1,0,  5,0,1, 6,0,1, 5,1,1]);
  const g={attributes:{position:{array:P,needsUpdate:false}},index:null,getAttribute(){return null;},
    userData:{occGroups:[{f:0,start:0,count:1},{f:1,start:1,count:2}],impOcc:{nOcc:2,faceOcc:Int32Array.from([0,1])}}};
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
  att(!plat(0)&&plat(1)&&plat(2),'A2 : ses 2 triangles quittent le maillage opaque, pas celui de l’autre pièce');
  att(kids().length===1&&me.children.length===1,'A3 : un maillage enfant en verre ('+kids().length+')');
  {const L=importGlassGeos(g,g.userData.occGroups,g.userData.impOcc,{1:0.4},new Set(),g.userData.impPos0);
    att(L.length===1&&L[0].gl===0.4&&L[0].L.length===1&&L[0].L[0].f===1,'A4 : il porte la face de la pièce 1, verre 0,4');}
  {const k0=kids()[0];pose();att(kids()[0]===k0&&me.children.length===1,'A5 : rien ne change → le même maillage enfant est gardé');}
  // ── B. masquer, remontrer, retirer ──
  f.hidOcc=[1];pose();
  att(!kids().length&&!me.children.length&&plat(1)&&plat(2)&&g.userData.impHidKey==='1','B1 : pièce en verre masquée : plus rien à l’écran');
  delete f.hidOcc;pose();
  att(kids().length===1&&plat(1)&&!plat(0),'B2 : remontrée : son verre revient');
  f.occGl={0:0.2,1:0.4};pose();
  att(kids().length===2&&plat(0)&&plat(1)&&plat(2)&&g.userData.impGlKey==='0:0.2,1:0.4','B3 : deux pièces, deux verres différents ('+kids().length+')');
  // ── C. image d'assemblage : reprise de l'origine ──
  {f.occGl={1:0.4};pose();
    const Q=Float32Array.from(P);for(let i=0;i<Q.length;i+=3)Q[i]+=100; // clone posé par la matrice (x + 100)
    const gc={attributes:{position:{array:Q,needsUpdate:false}},index:null,getAttribute(){return null;},userData:{}};
    const out=importGlassSplit({kind:'import',ref:f.id,id:f.id,mesh:me},gc);
    att(out.length===1&&out[0].gl===0.4,'C1 : une pièce en verre dans l’image d’assemblage');
    // l'aplatissement garde le 1er sommet de chaque triangle : celui de l'ORIGINE, déplacé
    att(Q[9]===105&&Q[10]===0&&Q[11]===0&&Q[18]===105&&Q[20]===1,'C2 : ses triangles repris de l’origine, posés comme l’image ('+Q[9]+', '+Q[18]+')');
    att(Q[0]===100&&Q[3]===101,'C3 : la pièce opaque n’est pas touchée');}
  delete f.occGl;pose();
  att(!kids().length&&!plat(0)&&!plat(1)&&!plat(2)&&!g.userData.impGlKey,'B4 : transparence retirée : tout redevient opaque');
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
  return {ATT,OK};
`;
const o=vm.runInContext('(function(){'+R+'})()',ctx);
console.log('=== V1.6.13 : STEP édité — pièces en transparence, œil du corps ===');
o.OK.forEach(m=>console.log('  ✓ '+m));
o.ATT.forEach(m=>console.log('  ✗ '+m));
console.log(o.ATT.length?'ÉCHEC : '+o.ATT.length:'OK');
process.exit(o.ATT.length?1:0);
