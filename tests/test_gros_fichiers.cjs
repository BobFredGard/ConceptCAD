// V1.7.26 : modifier une grosse pièce (Fred, 09/12, Carter Droit : « la modification de gros fichiers, qu'ils
// soient issus d'un import ou de ConceptCAD, tout devient long »).
// 1. occListEdges : liste des arêtes gardée par solide, reprise par une copie exacte (occShapeCopy) ; fiches
//    rendues à part (un appelant qui les annote ne touche pas la mémoire) ; même liste qu'une lecture neuve.
// 2. occNbSous : compte faces/arêtes (arêtes vues par face : 10 faces, 48), sert à garder le solide quand le recousage n'a rien changé.
// 3. pcPrechauffe : remplit les mémoires face par face (facettes, arêtes) sur un solide donné.
// Lancé seul : node tests/test_gros_fichiers.cjs
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};showAll=function(){};applyView=function(){};',ctx);
  const R=String.raw`
    const boite=(x,y,z,dx,dy,dz)=>{const p=new occt.gp_Pnt_3(x,y,z);const m=new occt.BRepPrimAPI_MakeBox_3(p,dx,dy,dz);const s=m.Shape();m.delete();p.delete();return s;};
    const out={};
    const A=occCut(boite(0,0,0,100,60,40),boite(20,20,-1,10,10,50));
    const L1=occListEdges(A);
    L1[0].nom='annoté';
    const C=occShapeCopy(A);
    const L2=occListEdges(C);
    out.memo=OCC_LE_MEMO.has(A)&&OCC_COPIE_DE.get(C)===A;
    out.isole=L2[0].nom===undefined;
    const L3=occListEdges1(C,0);
    out.pareil=L2.length===L3.length&&L2.every((e,i)=>e.src===L3[i].src&&e.mid.every((v,k)=>Math.abs(v-L3[i].mid[k])<1e-12)&&Math.abs(e.len-L3[i].len)<1e-12);
    const C2=occShapeCopy(C);out.chaine=OCC_COPIE_DE.get(C2)===A;
    out.max=occListEdges(A,2).length===2;
    out.nb=occNbSous(A);
    // recousage sans effet : mêmes nombres
    const U=occUnify(occShapeCopy(A));out.nbU=occNbSous(U);
    // préchauffe : facettes et arêtes gardées pour ce solide
    const s0=occFaceMemoStat.reprises,a0=occAreteMemoStat.reprises;
    pcDernier={D:{lin:0.1,ang:0.3}};
    const S=occShapeCopy(A);
    await pcPrechauffe({perBody:[{bodyId:'b1',shape:S}],shape:S},()=>false);
    out.pre=pcPrechaufStat.n;
    const S2=occShapeCopy(A);
    occTriPosFaces(S2,0.1,0.3);out.repris=occFaceMemoStat.reprises-s0;
    occSharpEdgesMemo(S2);out.arRepris=occAreteMemoStat.reprises-a0;
    out.nf=occSubShapes(A,'TopAbs_FACE').length;
    return out;`;
  vm.runInContext('pcCalme=function(){return true;};rebuildDepth=0;',ctx);
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  let ko=0;const A=(c,m)=>{console.log((c?'  ✓ ':'  ✗ ')+m);if(!c)ko++;};
  console.log('=== Grosses pièces : mémoires reprises ===');
  A(o.memo,'liste des arêtes gardée, copie rattachée à son original');
  A(o.isole,'fiches rendues à part (annotation d un appelant sans effet sur la mémoire)');
  A(o.pareil,'liste reprise = lecture neuve (rangs, milieux, longueurs)');
  A(o.chaine,'copie de copie rattachée au premier original');
  A(o.max,'lecture bornée (max) inchangée');
  A(o.nb==='10/48'&&o.nbU===o.nb,'faces/arêtes comptées ('+o.nb+', recousu '+o.nbU+')');
  A(o.pre===1,'préchauffe faite');
  A(o.repris===o.nf,'facettes reprises après la préchauffe ('+o.repris+'/'+o.nf+')');
  A(o.arRepris>0,'arêtes reprises après la préchauffe ('+o.arRepris+')');
  console.log(ko?'\n*** '+ko+' ÉCHEC(S) ***':'\n*** TOUT PASSE ***');process.exit(ko?1:0);
})().catch(e=>{console.log('FATAL',e);process.exit(1);});
