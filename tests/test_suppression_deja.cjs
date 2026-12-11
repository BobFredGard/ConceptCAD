// V1.7.53 (Fred, « test platine ») : face reprise dans une 2e suppression alors que la 1re l'a déjà retirée.
// Avant : comptée perdue, ou remplacée par une autre face de mêmes dimensions (le 2e trou partait aussi).
const vm=require('vm');const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  const r=JSON.parse(vm.runInContext(`(()=>{
    const cyl=(x,y)=>new occt.BRepPrimAPI_MakeCylinder_3(new occt.gp_Ax2_3(new occt.gp_Pnt_3(x,y,-1),occt.gp.DZ()),5,42).Shape();
    let s=new occt.BRepPrimAPI_MakeBox_2(new occt.gp_Pnt_3(0,0,0),100,60,40).Shape();
    [[20,30],[50,30],[80,30]].forEach(p=>{s=occCut(s,cyl(p[0],p[1]));});
    const refs=occSubShapes(s,'TopAbs_FACE').filter(f=>occSurfKind(f)==='Cylinder').map(f=>occFaceRefAny(f)).sort((a,b)=>a.pos[0]-b.pos[0]);
    const c=o=>JSON.parse(JSON.stringify(o)),mk=(id,L)=>({id,type:'xdelface',faces:c(L),body:'b1',visible:true});
    const n=x=>occSubShapes(x,'TopAbs_FACE').length;
    const A=mk('dA',[refs[0]]),B=mk('dB',[refs[0],refs[1]]),C=mk('dC',[refs[0],refs[1]]),D=mk('dD',[refs[2],refs[0]]);
    doc.features=[A,B,C,D];
    const a=occApplyDeleteFaces(occShapeCopy(s),A),s1=occShapeCopy(a.shape);
    const b=occApplyDeleteFaces(a.shape,B),nb=n(b.shape),cc=occApplyDeleteFaces(b.shape,C),nc=n(cc.shape);
    const out={n0:n(s),na:n(s1),nb,nc,wb:b.warnings,wc:cc.warnings,mb:B._m,mc:C._m,pb:B._perdues||null};
    // 1re suppression masquée : la face est encore là, la 2e la retire elle-même
    A.visible=false;const b2=occApplyDeleteFaces(occShapeCopy(s),B);out.nb2=n(b2.shape);A.visible=true;
    // 1re suppression en échec : ses faces comptent encore
    A._m={m:0,t:1};out.refs=delDejaRefs(B).length;A._m={m:1,t:1};
    // face vraiment perdue (jamais supprimée avant) : toujours signalée
    const E=mk('dE',[refs[2],{pos:[300,300,300],dim:[1,2,3],st:'BSplineSurface'}]);doc.features=[E];
    const e=occApplyDeleteFaces(occShapeCopy(s),E);out.pe=E._perdues||null;out.we=e.warnings.length;
    // modification : faces cherchées sur le corps de la fonction, pas sur sa source masquée
    const mesh=sh=>({visible:true,geometry:{userData:{occGroups:occSubShapes(sh,'TopAbs_FACE').map((f,i)=>({f:i,start:i,count:1}))}}});
    const s2=occShapeCopy(s);
    bodies=[{id:'src',kind:'body',visible:false,mesh:mesh(s),shape:s},{id:'b1',kind:'body',visible:true,mesh:mesh(s2),shape:s2}];
    occLive={shape:s2};doc.features=[mk('dF',[refs[0]]),mk('dG',[refs[0],refs[1]])];doc.features[0]._m={m:1,t:1};
    coqueMode={del:true,editing:'dG',faces:c(doc.features[1].faces)};
    coqueMarkByPosition();out.bid=coqueMode.faces.map(f=>f._bid);out.ord=coqueMode.faces.map(f=>f._ord>=0);
    bodies[1].shape=s1;bodies[1].mesh=mesh(s1);coqueMarkByPosition();coqueDelTri();out.reste=coqueMode.faces.length;coqueMode=null;
    return JSON.stringify(out);})()`,ctx));
  let bad=0;const t=(n,ok)=>{console.log((ok?'ok   ':'ÉCHEC ')+n+(ok?'':'  '+JSON.stringify(r)));if(!ok)bad++;};
  t('1er trou retiré',r.n0===9&&r.na===8);
  t('2e suppression reprenant le 1er trou : seul le 2e part, le 3e reste',r.nb===7);
  t('ni face perdue ni avertissement',!r.wb.length&&!r.pb&&r.mb.m===2&&r.mb.t===2);
  t('tout déjà retiré : pièce inchangée, sans ⚠',r.nc===7&&!r.wc.length&&r.mc.m===r.mc.t);
  t('1re suppression masquée : les deux faces sont retirées',r.nb2===7);
  t('1re suppression en échec : ses faces ne sont pas écartées',r.refs===0);
  t('face vraiment perdue : toujours signalée',JSON.stringify(r.pe)==='[1]'&&r.we>0);
  t('modification : faces sur le corps de la fonction',r.bid.every(x=>x==='b1')&&r.ord.every(Boolean));
  t('modification : face déjà retirée avant ôtée de la liste',r.reste===1);
  process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
