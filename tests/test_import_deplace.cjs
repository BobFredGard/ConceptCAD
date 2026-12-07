// V1.3.44 : STEP seulement DÉPLACÉ — rien n'est recalculé (Fred, 03/12 : « la sélection du bouton et la
// validation […] mettent vraiment du temps », « très long à ouvrir après sauvegarde et fermeture »).
// Noyau OCCT réel : trois boîtes écrites en un STEP, importées dans la pièce, puis Déplacer. Le corps
// (import + Déplacer seulement) est reconnu ; ses arêtes, ses faces pour l'assemblage et son centre sont
// ceux de l'import, déplacés — et ce sont bien ceux du solide déplacé. Une autre fonction dans le corps :
// chemin ordinaire. À l'ouverture, un même STEP utilisé deux fois n'est lu qu'une fois.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};window.confirm=function(){return true;};confirm=window.confirm;showAll=function(){};applyView=function(){};',ctx);
  const R=String.raw`
    const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
    const près=(a,b,t)=>!!a&&!!b&&a.length===b.length&&a.every((v,i)=>Math.abs(v-b[i])<(t||1e-6));
    docResetEmpty();doc.name='Banc';markDirty();rebuild();
    const mk=(x,dx)=>new occt.BRepPrimAPI_MakeBox_2(new occt.gp_Pnt_3(x,0,0),dx,10,10);
    const B=[mk(0,10),mk(20,5),mk(40,8)];B.forEach(b=>b.Build());
    const u8=Uint8Array.from(occWriteStep(B.map(b=>b.Shape()),'/__trois.stp','AP214',false));
    try{B.forEach(b=>b.delete());occt.FS.unlink('/__trois.stp');}catch(e){}
    importSrcPut=async function(){};importSrcGet=async function(){return u8;}; // pas d'IndexedDB ici
    await importSTEP({name:'trois.step',arrayBuffer:async()=>u8.buffer});
    occt=__realOcct;occtReady=true;
    const fi=doc.features.find(x=>x.type==='import'),bid=doc.bodies[0].id,e=fi&&importGeom.get(fi.id);
    if(fi&&e&&!fi._mesh)fi._mesh=e.mesh;
    if(fi&&fi._mesh&&!fi._mesh.geometry.attributes)fi._mesh.geometry.attributes={position:{}}; // THREE factice : pas de maillage réel
    att(fi&&e&&e.brep,'0 : STEP importé dans la pièce');
    att(occRigidImport(bid)===null,'1 : import seul : pas de chemin « déplacé » (affichage d’origine)');
    // Déplacer : translation de 10 en X
    const fm={id:uid('bm'),type:'bmove',name:'',body:bid,steps:[{k:'t',v:[10,0,0]}],visible:true};fm.name=bmName(fm);
    addFeature(fm);markDirty();rebuild();
    const RG=occRigidImport(bid);
    att(RG&&RG.f===fi&&près(RG.F.o,[10,0,0]),'2 : import + Déplacer reconnu, repère composé (o='+(RG&&RG.F.o)+')');
    // repère composé = celui du rejeu (deux Déplacer enchaînés : translation puis rotation)
    const fm2={id:uid('bm'),type:'bmove',name:'',body:bid,steps:[{k:'r',o:[5,5,5],d:[0,0,1],deg:90}],visible:true};fm2.name=bmName(fm2);
    addFeature(fm2);markDirty();rebuild();
    const RG2=occRigidImport(bid),Fu=bmFrame({steps:fm.steps.concat(fm2.steps)});
    att(RG2&&['o','x','y','z'].every(k=>près(RG2.F[k],Fu[k])),'3 : deux Déplacer = les deux étapes dans un seul');
    let bd=bodies.find(b=>b.kind==='body'&&b.bodyId===bid);
    att(bd&&bd.shape&&occRigidOf.get(bd.shape)&&['o','x','y','z'].every(k=>près(occRigidOf.get(bd.shape).F[k],RG2.F[k])),'4 : le solide affiché est marqué « import déplacé »');
    // arêtes : celles de l'import déplacées = celles du solide déplacé
    const E=occSharpEdges(bd.shape),P=occSharpEdgesPlein(bd.shape);
    const cle=m=>m.map(v=>v.toFixed(4)).join(','),Pm=new Set(P.map(x=>cle(x.mid)));
    att(E&&E.length===P.length&&E.every(x=>Pm.has(cle(x.mid))),'5 : arêtes reprises de l’import = arêtes du solide déplacé ('+(E&&E.length)+' / '+P.length+')');
    att(E!==e.edges&&occSharpEdges(bd.shape)===E,'6 : arêtes déplacées gardées tant que le repère ne change pas');
    // pièce masquée : ses arêtes non plus
    {const O=importStepOcc(e.brep);const gu=fi._mesh.geometry;const old=gu.userData;
      gu.userData={impOcc:O};fi.hidOcc=[0];
      const Eh=occSharpEdges(bd.shape);
      att(Eh&&Eh.length>0&&Eh.length<E.length,'7 : pièce masquée → ses arêtes retirées ('+(Eh&&Eh.length)+' / '+E.length+')');
      delete fi.hidOcc;gu.userData=old;}
    // centre : celui de l'import, déplacé = celui du solide déplacé
    const c0=asmVolCom(bd.shape).c,c1=bmBodyCentre(bid);
    att(près(c0,c1,1e-4),'8 : centre du corps repris de l’import ('+(c1||[]).map(v=>v.toFixed(3))+')');
    // V1.6.16 (Fred, 07/12 : esquisse sur une face du STEP, figé à l'ouverture « et à la fermeture aussi ») :
    // rejeu sans changement — le STEP en tête de corps est repris de son point de contrôle, plus recopié
    {const sc=occShapeCopy;let n=0;occShapeCopy=function(){n++;return sc.apply(this,arguments);};
      try{builtVersion=-1;rebuild();}finally{occShapeCopy=sc;}
      const b2=bodies.find(b=>b.kind==='body'&&b.bodyId===bid);
      att(n===1,'17 : rejeu sans changement : une seule copie du solide ('+n+')');
      att(b2&&b2.shape&&occRigidOf.get(b2.shape)&&nomsCarteFaces(b2.shape)&&(()=>{const m=nomsCarteFaces(b2.shape);try{return m.Size()===18;}finally{m.delete();}})(),'18 : le solide repris est entier (18 faces) et reste « import déplacé »');
      const E2=occSharpEdges(b2.shape);att(E2&&E2.length===P.length,'19 : ses arêtes sont toujours celles de l’import ('+(E2&&E2.length)+')');
      // recalcul de fond : les faces d'un STEP seulement déplacé ne sont pas maillées (maillage de l'import repris)
      const fp=fondMaillagePossible;fondMaillagePossible=()=>true;
      try{
        const J=fondMaillagePrend({shape:b2.shape,perBody:[{shape:b2.shape,bodyId:bid}]});
        att(J===null,'20 : recalcul de fond : rien à mailler pour un STEP seulement déplacé');
        const J2=fondMaillagePrend({shape:b2.shape,perBody:[{shape:b2.shape,bodyId:'autre'}]});
        att(J2&&J2.corps.length===1,'21 : un autre corps reste maillé en fond');
        if(J2)J2.corps.forEach(h=>{try{h.delete();}catch(x){}});
      }finally{fondMaillagePossible=fp;}}
    bd=bodies.find(b=>b.kind==='body'&&b.bodyId===bid);
    // arêtes et faces pour l'assemblage : celles de l'import déplacées = celles du solide déplacé
    {const lsh=asmSkLiveShapes;
      asmSkLiveShapes=()=>[bd.shape];let Fr,Er;try{Fr=asmSkCaptureFaces();Er=asmSkCaptureEdges();}finally{asmSkLiveShapes=lsh;}
      const s=bd.shape;occRigidOf.delete(s);
      const cp=occShapeCopy(s);let Fd,Ed;asmSkLiveShapes=()=>[cp];try{Fd=asmSkCaptureFaces();Ed=asmSkCaptureEdges();}finally{asmSkLiveShapes=lsh;try{cp.delete();}catch(x){}}
      occRigidOf.set(s,RG2);
      const kf=x=>x.plane?'p'+cle(x.plane.o)+cle(x.plane.n):x.axis?'a'+cle(x.axis.o)+cle(x.axis.d):'?';
      const Sd=new Set((Fd||[]).map(kf));
      att(Fr&&Fd&&Fr.length===Fd.length&&Fr.every(x=>Sd.has(kf(x))),'9 : faces pour l’assemblage = celles du solide déplacé ('+(Fr&&Fr.length)+')');
      const Se=new Set((Ed||[]).map(x=>cle(x.mid)));
      att(Er&&Ed&&Er.length===Ed.length&&Er.every(x=>Se.has(cle(x.mid))),'10 : arêtes pour l’assemblage = celles du solide déplacé ('+(Er&&Er.length)+')');
      const fr=Fr.find(x=>x.ref&&x.plane),fd=fr&&Fd.find(x=>kf(x)===kf(fr));
      att(fr&&fd&&près(fr.ref.pos,fd.ref.pos,2e-3)&&près(fr.ref.dim,fd.ref.dim,2e-3),'11 : référence de face (centre, dimensions) déplacée');}
    // une autre fonction dans le corps : chemin ordinaire
    fm2.visible=false;markDirty();rebuild();
    att(occRigidImport(bid)&&près(occRigidImport(bid).F.o,[10,0,0]),'12 : Déplacer masqué : seul le premier compte');
    fm2.visible=true;
    const fx={id:'fx2',type:'xfillet',name:'congé',body:bid,edges:[],visible:true};doc.features.push(fx);
    att(occRigidImport(bid)===null,'14 : une autre fonction dans le corps → chemin ordinaire');
    doc.features.pop();
    // ouverture : même STEP dans deux fonctions → lu une fois, deux solides à part
    const fj=JSON.parse(JSON.stringify(Object.assign({},fi,{_mesh:undefined})));fj.id='imp_bis';fj.body=bid;
    doc.features.push(fj);
    [fi,fj].forEach(f=>{const x=importGeom.get(f.id);importGeom.delete(f.id);delete f._mesh;if(x&&x.brep&&f===fi)try{x.brep.delete();}catch(err){}});
    const isb=importStepBuild;let nb=0;importStepBuild=function(){nb++;return isb.apply(this,arguments);};
    try{await importRestorePending({sansRejeu:true});}finally{importStepBuild=isb;}
    const a=importGeom.get(fi.id),b=importGeom.get(fj.id);
    att(nb===1&&a&&b&&a.brep&&b.brep&&a.brep!==b.brep&&a.mesh!==b.mesh,'15 : même STEP deux fois → lu une fois ('+nb+'), un solide et un maillage chacun');
    let ns=-1;try{const ex=new occt.TopExp_Explorer_2(b.brep,occt.TopAbs_ShapeEnum.TopAbs_SOLID,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);ns=0;while(ex.More()){ns++;ex.Next();}ex.delete();}catch(err){ns=-2;}
    att(ns===3&&b.srcKey===fi.src.key,'16 : la copie a ses 3 solides et sa source');
    __R={OK,ATT};
  `;
  try{await vm.runInContext('(async()=>{'+R+'})()',ctx);}
  catch(e){console.log('✗ exception : '+(e&&e.stack||e));process.exit(1);}
  const r=vm.runInContext('__R',ctx);
  r.OK.forEach(m=>console.log('✓ '+m));r.ATT.forEach(m=>console.log('✗ '+m));
  console.log(r.ATT.length?'✗ '+r.ATT.length+' échec(s)':'✓ test_import_deplace : '+r.OK.length+' vérifications');
  process.exit(r.ATT.length?1:0);
})();
