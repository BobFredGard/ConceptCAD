// Mesure sur des faces passées en NURBS : retour de Fred (MERLIN-45-001, 04/12/2026), « Je n'ai plus de
// mesures perpendiculaires aux plans des faces », « Elles sont toutes entre les points piqués », « valable
// aussi dans l'assemblage et entre pièces importées ». Un chanfrein refusé sur les surfaces exactes est
// calculé en NURBS sur le corps entier (occFilletNurbs) : 104 faces sur 105 deviennent des B-splines, la
// mesure ne reconnaissait plus ni plan ni cylindre. occFaceCanon (90-10) les reconnaît ; la table des
// faces de l'assemblage (asmFaceTableCalc, 48) et le paramètre mesuré (parMesCalc, 51) s'en servent ;
// une arête fermée (cercle d'un trou en un morceau) n'est plus une « DROITE · longueur 0 ».
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  const o=await vm.runInContext(String.raw`(async()=>{
    const out={fails:[],info:[]};const A=(c,m)=>{(c?out.info:out.fails).push(m);};
    const SH=occt.TopAbs_ShapeEnum.TopAbs_SHAPE,FA=occt.TopAbs_ShapeEnum.TopAbs_FACE,T=occt.GeomAbs_SurfaceType;
    const P=(x,y,z)=>new occt.gp_Pnt_3(x,y,z),D=(x,y,z)=>new occt.gp_Dir_4(x,y,z);
    const B=(x0,y0,z0,x1,y1,z1)=>new occt.BRepPrimAPI_MakeBox_3(P(x0,y0,z0),P(x1,y1,z1)).Shape();
    const C=(x,y,z,r,h)=>new occt.BRepPrimAPI_MakeCylinder_3(new occt.gp_Ax2_3(P(x,y,z),D(0,0,1)),r,h).Shape();
    const faces=s=>{const o=[];const x=new occt.TopExp_Explorer_2(s,FA,SH);while(x.More()){o.push(occt.TopoDS.Face_1(x.Current()));x.Next();}x.delete();return o;};
    const type=f=>{const a=new occt.BRepAdaptor_Surface_2(f,true);const t=a.GetType();a.delete();return t;};
    const nurbs=s=>{const n=new occt.BRepBuilderAPI_NurbsConvert_2(s,false);const r=n.Shape();return r;};
    // bloc 40 × 30 × 10 percé d'un trou Ø8 débouchant
    const s0=occCut(B(0,0,0,40,30,10),C(20,15,-1,4,12)),s=nurbs(s0),F=faces(s);
    A(F.length===7&&F.every(f=>type(f)===T.GeomAbs_BSplineSurface),'pièce en NURBS : 7 faces B-spline ('+F.length+')');
    const G=F.map(f=>occFaceCanon(f));
    const pl=G.filter(g=>g&&g.k==='plan'),cy=G.filter(g=>g&&g.k==='cyl');
    A(pl.length===6,'6 plans reconnus ('+pl.length+')');
    A(cy.length===1&&Math.abs(cy[0].r-4)<1e-3,'trou reconnu : cylindre R4 ('+(cy[0]?cy[0].r.toFixed(4):'—')+')');
    if(cy[0]){const a=cy[0].a,c=cy[0].c;A(Math.abs(Math.abs(a[2])-1)<1e-6&&Math.hypot(c[0]-20,c[1]-15)<1e-3,'axe du trou : (20 ; 15), vertical');}
    // dessus et dessous : plans parallèles à 10 mm, comme sur la pièce exacte
    const fz=z=>F.find((f,i)=>G[i]&&G[i].k==='plan'&&Math.abs(Math.abs(G[i].n[2])-1)<1e-6&&Math.abs(G[i].p[2]-z)<1e-6);
    const haut=fz(10),bas=fz(0);
    A(!!haut&&!!bas,'dessus (z 10) et dessous (z 0) retrouvés');
    if(haut&&bas){const r=parMesCalc(haut,bas);A(r&&r.k==='plans'&&Math.abs(r.v-10)<1e-6,'paramètre mesuré : plans parallèles, 10 mm ('+(r&&r.k)+' '+(r&&r.v)+')');}
    // côté (x 0) ↔ trou : axe ↔ face = 20 mm
    const cote=F.find((f,i)=>G[i]&&G[i].k==='plan'&&Math.abs(Math.abs(G[i].n[0])-1)<1e-6&&Math.abs(G[i].p[0])<1e-6);
    const trou=F.find((f,i)=>G[i]&&G[i].k==='cyl');
    if(cote&&trou){const r=parMesCalc(cote,trou);A(r&&r.k==='axe'&&Math.abs(r.v-20)<1e-6,'paramètre mesuré : axe du trou ↔ côté, 20 mm ('+(r&&r.k)+' '+(r&&r.v)+')');}
    else A(false,'côté x 0 et trou retrouvés');
    // table des faces de l'assemblage
    const grp=F.map((f,i)=>({start:i,count:1,f:i}));
    const tab=asmFaceTableCalc(s,grp,new THREE.Matrix4(),new THREE.Matrix3());
    A(Array.isArray(tab)&&tab.filter(x=>x&&x.k==='plan').length===6&&tab.filter(x=>x&&x.k==='cyl').length===1,'assemblage : table des faces complète (6 plans, 1 cylindre)');
    // une vraie surface libre n'est pas prise pour un plan
    {const sp=nurbs(new occt.BRepPrimAPI_MakeSphere_1(10).Shape());const g=faces(sp).map(f=>occFaceCanon(f));
     A(g.every(x=>x===null),'sphère en NURBS : ni plan ni cylindre');}
    // pièce exacte : inchangé
    {const g=faces(s0).map(f=>occFaceCanon(f));A(g.filter(x=>x&&x.k==='plan').length===6&&g.filter(x=>x&&x.k==='cyl').length===1,'pièce exacte : 6 plans, 1 cylindre');}
    // arête fermée en un morceau (début = fin) : cercle, pas droite de longueur 0
    {const pts=[];for(let k=0;k<=32;k++){const a=2*Math.PI*k/32;pts.push([20+1.5*Math.cos(a),15+1.5*Math.sin(a),10]);}pts[32]=pts[0].slice();
     const e=edgeGeomOf(pts);A(e.kind==='circle'&&e.closed&&Math.abs(e.r-1.5)<1e-3,'arête fermée : CERCLE R1,5 ('+e.kind+')');}
    {const e=edgeGeomOf([[0,0,0],[5,0,0],[10,0,0]]);A(e.kind==='line','droite : toujours une droite');}
    return out;})()`,ctx);
  o.info.forEach(m=>console.log('  ✓ '+m));
  if(o.fails.length){console.log('ECHECS :');o.fails.forEach(m=>console.log('  x '+m));process.exit(1);}
  console.log('TOUT EST CONFORME');
  process.exit(0);
})().catch(e=>{console.log('FATAL/FAIL',String((e&&e.stack)||e).slice(0,900));process.exit(1);});
