// Chanfrein sur plusieurs chaînes d'arêtes, l'une après l'autre (occFilletSeq) : retour de Fred (MERLIN-45-001,
// 04/12/2026, « Oui, cherche » — pourquoi le noyau refuse le chanfrein). Toutes les chaînes dans le même
// MakeChamfer, OCCT rendait des faces déchirées → reprise NURBS du corps entier (104 faces sur 105 en
// B-spline). Chaîne par chaîne, sur la pièce à jour : volume exact, plans gardés, pièce valide.
// Contrôle aussi occSolideValide (garde du recousage après congés, 20-70).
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
    const P=(x,y,z)=>new occt.gp_Pnt_3(x,y,z);
    const base=new occt.BRepPrimAPI_MakeBox_3(P(0,0,0),P(40,30,10)).Shape();
    const E=occListEdges(base);
    // 3 arêtes droites isolées (3 chaînes) : dessus avant (y 0, z 10), dessous arrière (y 30, z 0), verticale (40,30)
    const pick=(x,y,z)=>E.find(e=>Math.hypot(e.mid[0]-x,e.mid[1]-y,e.mid[2]-z)<1e-6);
    const ar=[pick(20,0,10),pick(20,30,0),pick(40,30,5)];
    A(ar.every(Boolean),'3 arêtes retrouvées');
    const js=ar.map(e=>({src:e.src,r:1,mid:e.mid.slice(),pts:e.pts}));
    const s=occFilletSeq(base,js,true,false,null);
    A(!!s,'chanfrein en 3 chaînes calculé');
    if(s){
      const v=occCoqueVolume(s),att=40*30*10-0.5*(40+40+10)+1/3; // coin (40,30,0) : deux chanfreins s'y croisent, pyramide de 1/3 comptée une fois
      A(Math.abs(v-att)<1e-3,'volume exact : '+v.toFixed(3)+' (attendu '+att.toFixed(3)+')');
      A(occSolideValide(s),'pièce valide');
      let n=0,pl=0;const x=new occt.TopExp_Explorer_2(s,FA,SH);while(x.More()){const a=new occt.BRepAdaptor_Surface_2(occt.TopoDS.Face_1(x.Current()),true);if(a.GetType()===T.GeomAbs_Plane)pl++;a.delete();n++;x.Next();}x.delete();
      A(n===9&&pl===9,'9 faces, toutes planes ('+pl+'/'+n+')');
    }
    // une seule chaîne : pas de séquence (le chemin normal suffit)
    A(occFilletSeq(base,js.slice(0,1),true,false,null)===null,'une seule arête : rien à séquencer');
    // chanfrein démesuré (D 25 sur une arête de 10) : refusé → null, pas de pièce fausse
    {const g=occFilletSeq(base,ar.map(e=>({src:e.src,r:25,mid:e.mid.slice(),pts:e.pts})),true,false,null);
     A(g===null||occSolideValide(g),'chanfrein impossible : refusé ou valide');}
    A(occSolideValide(base),'occSolideValide : bloc valide');
    return out;})()`,ctx);
  o.info.forEach(m=>console.log('  ✓ '+m));
  if(o.fails.length){console.log('ECHECS :');o.fails.forEach(m=>console.log('  x '+m));process.exit(1);}
  console.log('TOUT EST CONFORME');
  process.exit(0);
})().catch(e=>{console.log('FATAL/FAIL',String((e&&e.stack)||e).slice(0,900));process.exit(1);});
