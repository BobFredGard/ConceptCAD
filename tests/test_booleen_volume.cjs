// V1.7.67 (Fred, 14/12, MERLIN-43-002) : « pièce qui disparaît au dernier perçage ou à la répétition ».
// Un lamage Ø14 TANGENT à la paroi d'un bossage (contact sur une ligne) laissait un solide jugé valide qui
// trompait le noyau ensuite : la fusion du bossage recopié par la répétition rendait +6 000 mm³ (boîte juste,
// solide invalide), puis la découpe du perçage suivant une pièce VIDE. occBoolVerifie contrôle maintenant le
// VOLUME et refait le calcul (tolérance, puis collage). La pièce de Fred n'est pas dans le dépôt et le piège
// ne se recrée pas avec des boîtes : ici, des résultats faux (boîte juste, volume impossible) sont donnés
// à occBoolVerifie, qui doit les reconnaître et refaire le calcul.
// Lancé seul : node tests/test_booleen_volume.cjs
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};showAll=function(){};applyView=function(){};',ctx);
  const R=String.raw`
    const boite=(x,y,z,dx,dy,dz)=>{const p=new occt.gp_Pnt_3(x,y,z);const m=new occt.BRepPrimAPI_MakeBox_3(p,dx,dy,dz);const s=m.Shape();m.delete();p.delete();return s;};
    const cyl=(x,y,z,r,h)=>{const ax=new occt.gp_Ax2_3(new occt.gp_Pnt_3(x,y,z),new occt.gp_Dir_4(0,0,1));const m=new occt.BRepPrimAPI_MakeCylinder_3(ax,r,h);const s=m.Shape();m.delete();return s;};
    const V=s=>occShapeVolume(s);
    const brut=(k,a,b)=>(k==='cut'?new occt.BRepAlgoAPI_Cut_3(a,b):new occt.BRepAlgoAPI_Fuse_3(a,b)).Shape();
    const out={};
    // plaque 100 × 100 × 8, bossage 10 × 30 × 6 posé dessus
    const P=boite(0,0,-8,100,100,8),T=boite(20,10,0,10,30,6);
    // fusion fausse : un 2ᵉ bossage en trop, dans la boîte (MERLIN : +6 000 mm³)
    const faux=brut('fuse',brut('fuse',P,T),boite(60,60,0,10,10,6));
    occBoolReprises=0;
    const f=occBoolVerifie('fuse',P,T,faux);
    out.fusion=V(f);out.nf=occBoolReprises;out.fv=occSolideValide(f);
    // découpe fausse : bien plus retirée que l'outil (MERLIN : pièce vide au perçage), boîte gardée
    const C=cyl(50,50,-9,2.5,10);
    const fauxC=brut('cut',P,boite(5,5,-8,90,90,8.5));
    occBoolReprises=0;
    const c=occBoolVerifie('cut',P,C,fauxC);
    out.coupe=V(c);out.nc=occBoolReprises;
    // fusion fausse par faces GARDÉES mais RETOURNÉES (la vraie erreur de MERLIN : 6 faces à l'envers, +6 105 mm³)
    const juste=brut('fuse',P,T);
    const fJ=occSubShapes(juste,'TopAbs_FACE'),fP=occSubShapes(P,'TopAbs_FACE');
    const gardee=fJ.find(x=>fP.some(y=>y.IsEqual(x))&&Math.abs(occBoolBoite(x)[5]+8)<1e-6); // le dessous de la plaque, gardé tel quel
    const bd=new occt.TopoDS_Builder(),sh=new occt.TopoDS_Shell(),fauxR=new occt.TopoDS_Solid();
    bd.MakeShell(sh);fJ.forEach(x=>bd.Add(sh,x===gardee?x.Reversed():x));bd.MakeSolid(fauxR);bd.Add(fauxR,sh);
    out.retourneFaux=V(fauxR);
    occBoolReprises=0;
    const fr=occBoolVerifie('fuse',P,T,fauxR);
    out.retourne=V(fr);out.nr=occBoolReprises;
    // résultats justes : rien refait
    occBoolReprises=0;
    const j=occUnify(occFuse(P,T));const j2=occCut(j,C);
    out.juste=[V(j),V(j2)];out.nj=occBoolReprises;
    // composé de perçage (occCutKids) : contrôlé aussi
    const tr=occCompoundOf([cyl(50,50,-9,2.5,10),cyl(70,70,-9,2.5,10)]);
    out.kids=V(occCutEach(P,tr));
    return out;`;
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  let ko=0;const A=(c,m)=>{console.log((c?'  ✓ ':'  ✗ ')+m);if(!c)ko++;};
  console.log('=== Booléen au volume impossible refait (MERLIN-43-002) ===');
  const vP=100*100*8,vT=10*30*6,vC=Math.PI*2.5*2.5*8;
  A(Math.abs(o.fusion-(vP+vT))<0.5&&o.nf===1&&o.fv,'fusion au volume trop grand : reconnue et refaite ('+o.fusion.toFixed(0)+' mm³, '+o.nf+' reprise)');
  A(Math.abs(o.coupe-(vP-vC))<0.5&&o.nc===1,'découpe qui retire trop : reconnue et refaite ('+o.coupe.toFixed(0)+' mm³, '+o.nc+' reprise)');
  A(Math.abs(o.retourneFaux-(vP+vT))>100&&Math.abs(o.retourne-(vP+vT))<0.5&&o.nr===1,'fusion juste en apparence mais face gardée retournée : reconnue et refaite ('+o.retourneFaux.toFixed(0)+' → '+o.retourne.toFixed(0)+' mm³)');
  A(Math.abs(o.juste[0]-(vP+vT))<0.5&&Math.abs(o.juste[1]-(vP+vT-vC))<0.5&&o.nj===0,'booléens justes : rien refait');
  A(Math.abs(o.kids-(vP-2*vC))<0.5,'perçage en composé : juste ('+o.kids.toFixed(0)+' mm³)');
  console.log(ko?'\n*** '+ko+' ÉCHEC(S) ***':'\n*** TOUT PASSE ***');process.exit(ko?1:0);
})().catch(e=>{console.log('FATAL',e);process.exit(1);});
