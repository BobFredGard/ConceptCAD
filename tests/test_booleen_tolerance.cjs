// V1.7.24 : opération booléenne au résultat IMPOSSIBLE refaite avec une petite tolérance (fuzzy).
// Fred (08/12, Carter Droit) : l'extrusion de l'Esquisse 1, arrêtée pile sur une face du carter importé
// (STEP), « n'arrive pas à se soustraire », ni par Combiner/Soustraire : le noyau rendait la partie
// COMMUNE au lieu de la découpe (45 694 mm³ au lieu de 500 255). La pièce de Fred n'est pas dans le
// dépôt : ici, le résultat faux est donné à occBoolVerifie, qui doit le reconnaître et refaire le calcul.
// Lancé seul : node tests/test_booleen_tolerance.cjs
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};showAll=function(){};applyView=function(){};',ctx);
  const R=String.raw`
    const boite=(x,y,z,dx,dy,dz)=>{const p=new occt.gp_Pnt_3(x,y,z);const m=new occt.BRepPrimAPI_MakeBox_3(p,dx,dy,dz);const s=m.Shape();m.delete();p.delete();return s;};
    const V=s=>Math.round(occCoqueVolume(s));
    const out={};
    // pièce 300 × 70 × 240 ; outil 40 × 40 × 50 qui en sort d'un côté (x 260 → 300 dedans, 300 → 310 dehors)
    const A=boite(0,0,0,300,70,240),T=boite(260,0,0,50,40,50);
    out.juste=V(occCut(A,T));
    out.bonnes={cut:occBoolAbsurde('cut',occBoolBoite(A),occBoolBoite(T),occBoolBoite(occCut(A,T)),3),
      fuse:occBoolAbsurde('fuse',occBoolBoite(A),occBoolBoite(T),occBoolBoite(occFuse(A,T)),3)};
    // résultat faux du noyau (Carter Droit) : la partie commune à la place de la découpe
    occBoolReprises=0;
    const faux=new occt.BRepAlgoAPI_Common_3(A,T).Shape();
    out.faux=V(faux);
    out.reprise=V(occBoolVerifie('cut',A,T,faux));out.n=occBoolReprises;
    // fusion fausse : l'outil seul
    occBoolReprises=0;
    out.fusion=V(occBoolVerifie('fuse',A,T,occShapeCopy(T)));out.nf=occBoolReprises;
    // découpe qui retire vraiment tout un bout (outil qui couvre le côté x = 300) : pas touchée
    const T2=boite(250,-5,-5,60,80,250);occBoolReprises=0;
    const c2=occCut(A,T2);out.bout=V(c2);out.n2=occBoolReprises;
    // vide légitime : l'outil englobe la pièce
    const T3=boite(-5,-5,-5,320,80,260);let c3=null;try{c3=occCut(A,T3);}catch(e){}
    out.englobe=c3?occSubShapes(c3,'TopAbs_SOLID').length:'err';
    return out;`;
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  let ko=0;const A=(c,m)=>{console.log((c?'  ✓ ':'  ✗ ')+m);if(!c)ko++;};
  console.log('=== Booléen impossible refait avec tolérance ===');
  const vA=300*70*240,vC=40*40*50;
  A(o.juste===vA-vC,'découpe ordinaire juste ('+o.juste+')');
  A(!o.bonnes.cut&&!o.bonnes.fuse,'résultats justes jugés plausibles');
  A(o.faux===vC&&o.reprise===vA-vC&&o.n===1,'partie commune rendue à la place de la découpe : reconnue et refaite ('+o.faux+' → '+o.reprise+', '+o.n+' reprise)');
  A(o.fusion===vA+50*40*50-vC&&o.nf===1,'fusion réduite à l outil : reconnue et refaite ('+o.fusion+')');
  A(o.bout===250*70*240&&o.n2===0,'outil qui retire tout un bout : rien refait ('+o.bout+')');
  A(o.englobe===0,'outil qui englobe la pièce : vide accepté');
  console.log(ko?'\n*** '+ko+' ÉCHEC(S) ***':'\n*** TOUT PASSE ***');process.exit(ko?1:0);
})().catch(e=>{console.log('FATAL',e);process.exit(1);});
