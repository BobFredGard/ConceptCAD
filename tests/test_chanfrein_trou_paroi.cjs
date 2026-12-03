// Chanfrein « sortie de fraise » qui creusait un TROU dans la paroi voisine (V1.4.1) — Fred, 04/12/2026,
// MERLIN-45-001 : « CAO : Chanfreins -> toujours de petits problèmes, l'avant dernier chanfreins fait un trou ».
// Pièce : tests/fixtures/merlin_chanfrein_paroi.conceptcad (copie du 04/12). « Chanfrein exact (2 arêtes) » xf_50 :
// arête droite du dessus (y 10,6, z 13,6) + arc du congé R1 qui bute sur le flanc d'un bloc plus haut. La sortie de
// fraise trouvait bien l'arrêt, mais la fusion « chanfrein du noyau + matière rendue » échouait (105 mm³ rendus au
// lieu de la pièce) : le chanfrein du noyau restait, et il creusait le bloc voisin jusqu'à 1,5 mm sous le dessus.
// Désormais : bout bouché retiré avant le chanfrein du noyau, puis matière rendue et empreinte de la fraise ; la
// fraise s'arrête à 0,05 mm de la paroi (pile au contact, elle coupait les arêtes de la paroi et le chanfrein
// suivant, xf_51 « Jusqu'à la face », était refusé).
const vm=require('vm'),path=require('path');
const {loadApp}=require('./appvm.cjs');
const json=require('./lire-projet.cjs')(path.join(__dirname,'fixtures','merlin_chanfrein_paroi.conceptcad'));
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;sandbox.__json=json;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};window.confirm=function(){return true;};',ctx);
  const o=await vm.runInContext(String.raw`(async()=>{
    const out={fails:[],info:[]};const A=(c,m)=>{(c?out.info:out.fails).push(m);};
    await bundleRestore(__json,{rebuild:false});
    const S=occt.TopAbs_State;
    const dedans=(sh,x,y,z)=>{const c=new occt.BRepClass3d_SolidClassifier_1(),q=new occt.gp_Pnt_3(x,y,z);c.Load(sh);c.Perform(q,1e-6);const s=c.State();c.delete();q.delete();return s===S.TopAbs_IN;};
    const x50=doc.features.find(f=>f.id==='xf_50_mx7y0odf'),x51=doc.features.find(f=>f.id==='xf_51_mx7y1k10');
    A(!!x50&&!!x51,'chanfreins xf_50 et xf_51 trouvés');
    const forme=()=>{occCkClear();markDirty();rebuild();return occFinalShape(null);};
    // pièce sans les deux derniers chanfreins : référence
    x50.visible=false;x51.visible=false;
    const R0=forme(),v0=occCoqueVolume(R0.shape);
    A(dedans(R0.shape,12.2,9.1,12.5),'référence : matière au point du trou (12,2 ; 9,1 ; 12,5)');
    // avant-dernier chanfrein seul
    x50.visible=true;
    const R1=forme(),v1=occCoqueVolume(R1.shape);
    A(occSolideValide(R1.shape),'xf_50 : pièce valide');
    A(!x50._err&&!x50._rate,'xf_50 : pas d’erreur ('+(x50._err||JSON.stringify(x50._rate||''))+')');
    A((R1.msgs||[]).some(m=>/Chanfrein exact \(2 arête\(s\)\) : chanfrein arrêté avant la paroi .* près de \(13\.3, 9\.6, 13\.6\)/.test(m)),'xf_50 : arrêté avant la paroi près de (13,3 ; 9,6 ; 13,6)');
    A(dedans(R1.shape,12.2,9.1,12.5)&&dedans(R1.shape,12.2,8.9,12.1),'xf_50 : plus de trou dans le bloc voisin');
    A(v0-v1>1.4&&v0-v1<2.2,'xf_50 : matière ôtée '+(v0-v1).toFixed(3)+' mm³ (chanfrein D0,5 sur ~14 mm + empreinte)');
    A(dedans(R0.shape,25,10.75,13.45)&&!dedans(R1.shape,25,10.75,13.45),'xf_50 : chanfrein là au milieu (x 25)');
    A(dedans(R1.shape,14.6,10.75,13.45)&&!dedans(R1.shape,17.5,10.75,13.45),'xf_50 : arête vive contre la paroi (x 14,6), chanfrein dès x 17,5');
    // dernier chanfrein (« Jusqu'à la face ») après lui : toujours accepté
    x51.visible=true;
    const R2=forme();
    A(occSolideValide(R2.shape),'xf_51 : pièce valide');
    A(!x51._err&&!x51._rate,'xf_51 : pas d’erreur ('+(x51._err||JSON.stringify(x51._rate||''))+')');
    A(occCoqueVolume(R1.shape)-occCoqueVolume(R2.shape)>3,'xf_51 : chanfrein fait');
    A(dedans(R2.shape,12.2,9.1,12.5),'xf_51 : pas de trou non plus');
    A(!doc.features.some(f=>f.type==='xfillet'&&f._err),'aucun congé ni chanfrein en erreur');
    return out;})()`,ctx);
  o.info.forEach(m=>console.log('  ✓ '+m));
  if(o.fails.length){console.log('ECHECS :');o.fails.forEach(m=>console.log('  x '+m));process.exit(1);}
  console.log('TOUT EST CONFORME');
  process.exit(0);
})().catch(e=>{console.log('FATAL/FAIL',String((e&&e.stack)||e).slice(0,900));process.exit(1);});
