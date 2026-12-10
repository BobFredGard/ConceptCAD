// V1.7.43 : suppression de faces dans la zone. Sur une pièce de plus de 100 faces, le noyau ne croise plus les
// voisines prolongées avec les faces lointaines : le solide rendu doit être le même qu'en croisant tout.
const vm=require('vm');const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  const r=JSON.parse(vm.runInContext(`(()=>{
    const boite=(x,y,z,a,b,c)=>new occt.BRepPrimAPI_MakeBox_3(new occt.gp_Pnt_3(x,y,z),new occt.gp_Pnt_3(x+a,y+b,z+c)).Shape();
    // plaque 200 × 100 × 20, 60 poches borgnes dessous, un bossage dessus avec un congé au pied
    let s=boite(0,0,0,200,100,20);
    const bd=new occt.BRep_Builder(),c=new occt.TopoDS_Compound();bd.MakeCompound(c);
    for(let i=0;i<10;i++)for(let j=0;j<6;j++)bd.Add(c,boite(10+i*18,8+j*15,-1,8,6,6));
    s=occCut(s,c);s=occFuse(s,boite(150,40,19,20,15,9));
    const ar=occSubShapes(s,'TopAbs_EDGE').filter(e=>{const b=occFaceBox(e);return Math.abs(b.pos[2]-28)<1e-3||0;});
    const mk=new occt.BRepFilletAPI_MakeFillet(s,occt.ChFi3d_FilletShape.ChFi3d_Rational);
    mk.Add_2(1,occt.TopoDS.Edge_1(ar[0]));mk.Build(new occt.Message_ProgressRange_1());s=mk.Shape();
    const F=occSubShapes(s,'TopAbs_FACE');
    const un=(fs,z)=>{occt.CCDefeaturing.SetZone(z);const d=new occt.CCDefeaturing();d.SetShape(s);fs.forEach(f=>d.AddFace(f));d.SetToFillHistory(false);const ok=d.Build();
      const q=ok?d.Shape():null;return {ok,loin:occt.CCDefeaturing.ZoneLoin(),f:q?String(occNbSous(q)):'',v:q?occShapeVolume(q):0,val:!!q&&occCoqueValide(q)};};
    const cas={conge:F.filter(f=>occSurfKind(f)==='Cylinder'),
      bossage:F.filter(f=>occFaceBox(f).pos[2]>20.5),
      poche:F.filter(f=>{const b=occFaceBox(f);return b.pos[0]>10&&b.pos[0]<18.01&&b.pos[1]>8-.01&&b.pos[1]<14.01&&b.pos[2]<6&&b.pos[2]>.5;})};
    const out={n:F.length,cas:{}};for(const k of Object.keys(cas))out.cas[k]={nb:cas[k].length,sans:un(cas[k],false),avec:un(cas[k],true)};
    occt.CCDefeaturing.SetZone(true);
    // V1.7.46 : centres de faces gardés par table de noms ; une pièce déplacée a sa table à elle (mêmes noms)
    {const N=out.n;NOMS_TABLES.set(s,{f:F.map((x,i)=>'f'+i),a:{}});const mv=occShapeCopy(s),cp=occShapeCopy(s);nomsMemeRangs(s,mv);nomsPartage(s,cp);
      nomsCentresDe(nomsDe(s))[0]=[1,2,3];out.noms={bouge:nomsDe(mv)!==nomsDe(s)&&!nomsCentresDe(nomsDe(mv))[0],memes:nomsDe(mv).f.length===N&&nomsDe(mv).f[5]==='f5',copie:nomsCentresDe(nomsDe(cp))[0]===nomsCentresDe(nomsDe(s))[0]};}
    return JSON.stringify(out);})()`,ctx));
  let bad=0;const t=(n,ok,x)=>{console.log((ok?'ok   ':'ÉCHEC ')+n+(x?'  '+x:''));if(!ok)bad++;};
  t('la pièce a plus de 100 faces',r.n>100,String(r.n));
  for(const k of Object.keys(r.cas)){const o=r.cas[k];
    t(k+' : supprimé',o.nb>0&&o.sans.ok&&o.avec.ok,o.nb+' face(s)');
    t(k+' : mêmes faces et arêtes, valide',o.sans.f===o.avec.f&&o.avec.val,o.sans.f+' / '+o.avec.f);
    t(k+' : même volume',Math.abs(o.sans.v-o.avec.v)<1e-6,o.sans.v+' / '+o.avec.v);
    t(k+' : sans la zone, tout est croisé',o.sans.loin===0);}
  // V1.7.46 : la face du dessous touche les 59 autres poches ; elles se recollent par leurs arêtes, sans être croisées
  t('poche : fonds des autres poches laissés de côté',r.cas.poche.avec.loin>=59,String(r.cas.poche.avec.loin));
  t('pièce déplacée : mêmes noms, centres à remesurer ; copie exacte : centres repris',r.noms.bouge&&r.noms.memes&&r.noms.copie,JSON.stringify(r.noms));
  t('les faces lointaines sont laissées de côté',r.cas.conge.avec.loin>100&&r.cas.bossage.avec.loin>100,r.cas.conge.avec.loin+', '+r.cas.bossage.avec.loin);
  process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
