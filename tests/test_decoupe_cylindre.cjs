// Paroi de découpe qui prolonge PILE un cylindre existant : retour de Fred (MERLIN-45-001, 03/12/2026),
// « les faces 65 et 24, 62 et 23 ne devraient être qu'une face (enfin 2 et pas 4) ». Les congés R2,3 d'un
// bossage descendaient dans une poche de 0,65 tracée à partir de ces congés : même cylindre, mais la
// couture à l'ancien dessus restait (occUnifyCutSeams ne recollait que les faces planes). Le congé et la
// paroi ont des axes de sens opposés : recollés seulement quand la couture est un cercle (cylindres
// empilés) ; une couture le long de l'axe reste (UnifySameDomain peut y boucler sans fin).
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  const o=await vm.runInContext(String.raw`(async()=>{
    const out={fails:[],info:[]};const A=(c,m)=>{(c?out.info:out.fails).push(m);};
    const SH=occt.TopAbs_ShapeEnum.TopAbs_SHAPE,FA=occt.TopAbs_ShapeEnum.TopAbs_FACE;
    const P=(x,y,z)=>new occt.gp_Pnt_3(x,y,z),D=(x,y,z)=>new occt.gp_Dir_4(x,y,z);
    const B=(x0,y0,z0,x1,y1,z1)=>new occt.BRepPrimAPI_MakeBox_3(P(x0,y0,z0),P(x1,y1,z1)).Shape();
    const C=(x,y,z,dz,r,h)=>new occt.BRepPrimAPI_MakeCylinder_3(new occt.gp_Ax2_3(P(x,y,z),D(0,0,dz)),r,h).Shape();
    const faces=s=>{const o=[];const x=new occt.TopExp_Explorer_2(s,FA,SH);while(x.More()){o.push(occt.TopoDS.Face_1(x.Current()));x.Next();}x.delete();return o;};
    const cyl=(s,r)=>faces(s).filter(f=>{try{const d=occSurfDesc(f);return d.k==='cy'&&Math.abs(d.r-r)<1e-6;}catch(e){return false;}}).length;
    const vol=s=>{const p=new occt.GProp_GProps_1();occt.BRepGProp.VolumeProperties_1(s,p,false,false,false);const v=p.Mass();p.delete();return v;};
    const cutU=(a,t)=>occUnifyCutSeams(occCut(a,t),a,t);
    // 1. bossage Ø10 (axe +z) sur une plaque, poche de 1 autour, paroi = cylindre d'axe −z
    {const s=occUnify(occFuse(B(0,0,0,60,30,8),C(20,15,8,1,5,10)));
     const tool=occCut(B(10,5,7,30,25,9),C(20,15,9,-1,5,2));
     const raw=occCut(s,tool),r=cutU(s,tool);
     A(cyl(raw,5)>1,'1 : sans recollage, bossage et paroi de poche à part ('+cyl(raw,5)+' faces)');
     A(cyl(r,5)===1,'1 : bossage et paroi de poche = une seule face ('+cyl(r,5)+')');
     A(Math.abs(vol(r)-vol(raw))<1e-6,'1 : volume inchangé');}
    // 2. deux cylindres de rayons différents : rien n'est recollé
    {const s=occUnify(occFuse(B(0,0,0,60,30,8),C(20,15,8,1,5,10)));
     const tool=occCut(B(10,5,7,30,25,9),C(20,15,9,-1,5.5,2));
     const r=cutU(s,tool);
     A(cyl(r,5)>=1&&cyl(r,5.5)>=1,'2 : rayons 5 et 5,5 : deux faces distinctes ('+cyl(r,5)+' + '+cyl(r,5.5)+')');}
    // 3. trou débouchant dans un bloc : couture de fermeture refaite, rien d'autre ne bouge
    {const s=B(0,0,0,40,40,10);const r=cutU(s,C(20,20,-1,1,4,12));
     A(faces(r).length===7&&cyl(r,4)===1,'3 : trou simple : 7 faces, 1 cylindre ('+faces(r).length+', '+cyl(r,4)+')');}
    // 4. couture plane d'outil (profil scindé) : toujours gardée (test_decoupe_coplanaire)
    {const tool=occFuse(B(10,10,30,30,50,41),B(30,10,30,50,50,41));
     const r=cutU(B(0,0,0,100,60,40),tool);
     const n=faces(r).filter(f=>{const b=occFaceBox(f),m=occFaceOutNormal(f);return m&&m[2]>0.99&&Math.abs(b.pos[2]-30)<1e-6;}).length;
     A(n===2,'4 : couture d’esquisse du fond gardée ('+n+')');}
    return out;})()`,ctx);
  o.info.forEach(m=>console.log('  ✓ '+m));
  if(o.fails.length){console.log('ECHECS :');o.fails.forEach(m=>console.log('  x '+m));process.exit(1);}
  console.log('TOUT EST CONFORME');
  process.exit(0);
})().catch(e=>{console.log('FATAL/FAIL',String((e&&e.stack)||e).slice(0,900));process.exit(1);});
