// V1.7.36 : image de la pièce dans le fichier — les résultats des suppressions de face (delwk) partent sans
// leurs triangles d'affichage (Carter Droit : 5 résultats, 72 Mo compressés sur 100 ; fichier 102 Mo).
// Contrôle : plus léger, format binaire annoncé, même solide relu (volume, nombre de sous-formes), résultat
// partagé par plusieurs clés allégé une seule fois, entrée d'origine intacte, petits résultats laissés tels quels.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  const R=vm.runInContext(`(()=>{
    const P=[],KO=[];const att=(ok,m)=>{P.push((ok?'  ✓ ':'  ✗ ')+m);if(!ok)KO.push(m);};
    const p=new occt.gp_Pnt_3(0,0,0),mb=new occt.BRepPrimAPI_MakeBox_3(p,40,30,20);const s=mb.Shape();mb.delete();p.delete();
    const ax=new occt.gp_Ax2_3(new occt.gp_Pnt_3(20,15,0),new occt.gp_Dir_4(0,0,1));const mc=new occt.BRepPrimAPI_MakeCylinder_3(ax,6,20);
    const c=mc.Shape();mc.delete();const t=occCut(s,c);
    const m=new occt.BRepMesh_IncrementalMesh_2(t,0.005,false,0.05,false);m.delete();
    const brut=occBinWrite(t),v0=occCoqueVolume(t),n0=occNbSous(t);
    const petit=new Uint8Array([1,2,3]);
    const e={cle:'pfin:x',corps:[],delwk:[['k1',{brep:brut,bin:true,kept:2,warnings:['w']}],['k2',{brep:brut,bin:true,kept:2,warnings:['w']}],['k3',{brep:petit,bin:false,kept:0}]]};
    const e2=pcAllegerFichier(e,Math.min(brut.length-1,1000));
    const a=e2.delwk[0][1],b=e2.delwk[1][1];
    att(e2!==e,'entrée allégée rendue à part');
    att(a.brep.length<brut.length,'sans triangles : '+brut.length+' → '+a.brep.length+' octets');
    att(a.bin===true&&a.kept===2&&a.warnings[0]==='w','format binaire, champs gardés');
    att(a.brep===b.brep,'résultat partagé par deux clés : allégé une fois');
    att(e2.delwk[2][1].brep===petit,'petit résultat laissé tel quel');
    att(e.delwk[0][1].brep===brut,'entrée d’origine intacte');
    const r=occBrepLire(a.brep,a.bin);
    att(Math.abs(occCoqueVolume(r)-v0)<1e-6&&occNbSous(r)===n0,'même solide relu (volume '+v0.toFixed(3)+')');
    r.delete();t.delete();s.delete();c.delete();
    return P.join('\\n')+(KO.length?'\\n*** ÉCHECS : '+KO.length+' ***':'\\n*** TOUT PASSE ***');
  })()`,ctx);
  console.log(R);
  if(/ÉCHECS/.test(R))process.exit(1);
})().catch(e=>{console.error(e);process.exit(1);});
