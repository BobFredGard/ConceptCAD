// V1.8.12 (Fred, 15/12) : le noyau s'arrête à l'heure, même au milieu d'une intersection (occt-build/arret-noyau.cjs).
// Deux vrais essais de suppression de face au bout d'un congé (pièce de test_symetrie_conges, retour à la longueur 80) :
//  - arret-bout-de-conge  : 425 s pour une limite de 20 s (intersection arête-arête sans contrôle) ;
//  - arret-ligne-sans-fin : ligne d'intersection qui ne repasse jamais par son départ ; avec OCCT 8.0.2 elle
//    remplissait les 4 Go du noyau, qui ne calculait plus rien ensuite.
const fs=require('fs'),path=require('path'),vm=require('vm');const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  let bad=0;const t=(n,ok,x)=>{console.log((ok?'ok   ':'ÉCHEC ')+n+(x?'  '+x:''));if(!ok)bad++;};
  t('le noyau a ses arrêts (CCArret)',typeof real.CCArret==='function');
  if(bad)process.exit(1); // noyau d'avant : le premier essai durerait 7 minutes
  const lire=n=>new Uint8Array(fs.readFileSync(path.join(__dirname,'fixtures',n+'.bin')));
  const essai=(n,face,lim)=>{sandbox.__b=lire(n);return vm.runInContext(`(()=>{
    const s=occBinRead(__b),F=occSubShapes(s,'TopAbs_FACE');occt.CCArret.Raz();
    const d=new occt.CCDefeaturing();d.SetShape(s);d.AddFace(F[${face}]);d.SetToFillHistory(false);d.SetTimeLimit(${lim});
    const t0=Date.now(),ok=d.Build(),r={ok,coupe:d.Interrupted(),s:(Date.now()-t0)/1000,vus:occt.CCArret.PointsVus(),refus:occt.CCArret.Refus(),mo:Math.round(occt.HEAP8.length/1048576)};
    d.delete();s.delete();return r;})()`,ctx);};
  t('limite de points par défaut',real.CCArret.PointsLimite()===100000,String(real.CCArret.PointsLimite()));
  const a=essai('arret-bout-de-conge',14,3);
  t('essai trop long arrêté à l’heure (3 s)',a.coupe&&!a.ok&&a.s>=2.9&&a.s<8,JSON.stringify(a));
  const b=essai('arret-ligne-sans-fin',10,0);
  t('ligne sans fin abandonnée, sans limite de temps',b.refus>=1&&b.s<60,JSON.stringify(b));
  t('mémoire du noyau contenue',a.mo<=512&&b.mo<=512,a.mo+' puis '+b.mo+' Mo');
  // l'heure limite est retirée après la suppression, et le noyau calcule toujours juste : deux tubes croisés
  // (intersection suivie pas à pas) d'axes perpendiculaires, R5 et R4 ; volume commun comparé à l'intégrale
  const v=vm.runInContext(`(()=>{
    const cyl=(p,d,r,h)=>new occt.BRepPrimAPI_MakeCylinder_3(new occt.gp_Ax2_3(new occt.gp_Pnt_3(...p),new occt.gp_Dir_4(...d)),r,h).Shape();
    const A=new occt.BRepBuilderAPI_NurbsConvert_2(cyl([0,0,-20],[0,0,1],5,40),false).Shape(),B=cyl([-20,0,0],[1,0,0],4,40);
    return occShapeVolume(occCommon(A,B));})()`,ctx);
  let att=0;const N=20000;for(let i=0;i<N;i++){const y=-4+8*(i+.5)/N;att+=4*Math.sqrt(25-y*y)*Math.sqrt(16-y*y)*8/N;}
  t('le noyau calcule encore juste ensuite',Math.abs(v-att)<att*2e-4,v+' / '+att);
  process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
