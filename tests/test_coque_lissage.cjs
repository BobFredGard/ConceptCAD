// V1.31.2 : COQUE d'un lissage guidé aux arêtes arrondies (Fred, 20/12 : « Pourquoi la coque ne passe pas? »).
// Peau lisse partout : les deux ouvertures sont retirées à toute épaisseur, bords dans leur plan, paroi tenue, noms gardés.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
let ko=0;const A=(c,m)=>{if(!c)ko++;console.log((c?'  ✓ ':'  ✗ ')+m);};
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  const o=JSON.parse(vm.runInContext(`(()=>{
    const vol=s=>occCoqueVolume(s),P=(sh,k)=>occSubShapes(sh,k);
    const rect=(id,z,a,b)=>({op:'sketch',id,name:id,plane:'XY',offset:z,shapes:[{rect:[-a/2,-b/2,a/2,b/2]}]});
    mfScriptRun([{op:'new',name:'t'},rect('a',0,104,60),rect('b',70,36,36)]);
    const s=e3Norm([{id:'e3q',name:'G4',seq:50,visible:true,cao:true,
      pts:{p1:[18,-18,70],p2:[27,-19.5,48.9],p3:[43,-27,30.4],p4:[52,-30,0],p6:[52,-30,-9.242469],p8:[18,-18,86.375411],p10:[52,-30,-12.849178],p13:[18,-18,79.917852]},
      lines:[{id:'l7',a:'p4',b:'p6',aux:true,ax:'z'},{id:'l9',a:'p1',b:'p8',aux:true,ax:'z'},{id:'l11',a:'p4',b:'p10',aux:true,hd:'e5'},{id:'l14',a:'p1',b:'p13',aux:true,hd:'e5'}],
      ents:[{id:'e5',t:'spline',pts:['p1','p2','p3','p4']}],rels:[],dims:[],
      reps:[{id:'q16',mode:'mir',src:['e5'],pm:{},pl:'YZ'},{id:'q24',mode:'mir',src:['q16'],pm:{},pl:'XZ'}]}])[0];
    e3rSuit(s);doc.esq3d=[s];
    const g={type:'loft',sketchId:doc.sketches[0].id,secs:[doc.sketches[1].id],guides:['e3q'],op:'add'},out={ck:loftCheck(g).msg||''};
    loftCreate(g);const L=doc.features[0];markDirty();rebuild();
    const coins=[];{const R=occFinalShape(null);P(R.shape,'TopAbs_EDGE').forEach(e=>{const c=new occt.BRepAdaptor_Curve_2(occt.TopoDS.Edge_1(e)),a=c.Value(c.FirstParameter()),b=c.Value(c.LastParameter()),m=c.Value((c.FirstParameter()+c.LastParameter())/2);
      if(Math.abs(a.Z()-b.Z())>60&&!coins.some(k=>Math.hypot(k[0]-m.X(),k[1]-m.Y())<.1))coins.push([m.X(),m.Y(),m.Z()]);});occCleanup(R,null);}
    out.coins=coins.length;
    const xf={id:'xf1',type:'xfillet',name:'C',edges:coins.map((p,i)=>({pos:p,pos0:p,r:10,len:81.611,seed:1,name:'Arête '+i})),visible:true,tangent:true,droit:true,body:L.body};
    const face=(z,d,n)=>({pos:[0,0,z],dim:[d[0],d[1],0],n:[0,0,n],nom:L.id+(z?'/haut':'/bas')});
    const bas=face(0,[104,60],-1),haut=face(70,[36,36],1);
    const sh={id:'sh1',type:'xshell',name:'Coque',faces:[bas,haut],thick:1,visible:true,body:L.body};
    const dist=(p,f)=>{const v=new occt.BRepBuilderAPI_MakeVertex(new occt.gp_Pnt_3(...p)).Vertex();return new occt.BRepExtrema_DistShapeShape_2(v,f,occt.Extrema_ExtFlag.Extrema_ExtFlag_MIN,occt.Extrema_ExtAlgo.Extrema_ExtAlgo_Grad).Value();};
    const plein=(()=>{doc.features=[L,xf];markDirty();rebuild();const R=occFinalShape(null);return R.shape;})();
    out.v0=vol(plein);out.conges=P(plein,'TopAbs_FACE').length;
    const peau=P(plein,'TopAbs_FACE').filter(f=>!/\\/(bas|haut)$/.test((nomsDe(plein)||{f:[]}).f[nomsCarteFaces(plein).FindIndex(f)-1]||''));
    const go=(faces,t)=>{sh.faces=faces;sh.thick=t;sh._m=null;doc.features=[L,xf,sh];markDirty();rebuild();
      const R=occFinalShape(null),S=R.shape,r={msgs:R.msgs,m:sh._m,v:vol(S),ok:occCoqueValide(S),n:0,lo:1e9,hi:0,z:[1e9,-1e9]};
      const m=nomsCarteFaces(S),T=nomsDe(S);r.sans=T?T.f.filter(x=>!x||/~/.test(x)).length:-1;r.int=T?T.f.filter(x=>/flanc\\/int$|\\]\\/int$/.test(x||'')).length:-1;
      new occt.BRepMesh_IncrementalMesh_2(S,.05,false,.3,false);
      for(let i=1;i<=m.Size();i++){const f=occt.TopoDS.Face_1(m.FindKey(i)),H=occt.BRep_Tool.Triangulation(f,new occt.TopLoc_Location_1(),0);if(H.IsNull()){r.trou=1;continue;}
        const q=H.get(),N=q.NbNodes(),dedans=/\\/int$/.test((T&&T.f[i-1])||'');r.n++;
        for(let k=1;k<=N;k++){const p=q.Node(k),w=[p.X(),p.Y(),p.Z()];r.z=[Math.min(r.z[0],w[2]),Math.max(r.z[1],w[2])];
          if(dedans&&k%Math.ceil(N/12)===0){const d=Math.min(...peau.map(x=>dist(w,x)));r.lo=Math.min(r.lo,d);r.hi=Math.max(r.hi,d);}}}
      return r;};
    const t0=Date.now();out.e1=go([bas,haut],1);out.ms=Date.now()-t0;
    out.e2=go([bas,haut],2);out.e5=go([bas,haut],5);
    // seconde méthode seule à 1 mm : même paroi que la première (1,0005 : pas la pièce gardée)
    {const f=occCoqueThick;occCoqueThick=()=>{throw new Error('refus');};try{out.s1=go([bas,haut],1.0005);}finally{occCoqueThick=f;}}
    // peau à arêtes vives : la seconde méthode ne s'en mêle pas
    {doc.features=[L];markDirty();rebuild();const R=occFinalShape(null),bin=[];out.vive=occCoqueParois(R.shape,P(R.shape,'TopAbs_FACE').filter(f=>new occt.BRepAdaptor_Surface_2(f,true).GetType()===occt.GeomAbs_SurfaceType.GeomAbs_Plane),bin);}
    return JSON.stringify(out);
  })()`,ctx));
  A(!o.ck&&o.coins===4&&o.conges===10,'lissage à 4 guides, 4 coins arrondis : '+o.conges+' faces '+o.ck);
  const ver=(n,r,t)=>{
    A(r.ok&&r.m&&r.m.m===2&&r.m.t===2&&!r.trou,n+' : pièce saine, les deux faces retirées '+JSON.stringify(r.m));
    A(Math.abs(r.z[0])<2e-3&&Math.abs(r.z[1]-70)<2e-3,n+' : ouvertures dans leur plan '+r.z.map(v=>v.toFixed(4)));
    A(r.lo>t*.985&&r.hi<t*1.005,n+' : paroi '+r.lo.toFixed(3)+' … '+r.hi.toFixed(3)+' mm');
    A(r.sans===0&&r.int===8,n+' : noms des faces gardés ('+r.int+' intérieures, '+r.sans+' sans nom)');
    A(!r.msgs.some(m=>/partielle|impossible/.test(m)),n+' : '+(r.msgs.join(' ')||'aucun message'));
  };
  ver('1 mm',o.e1,1);ver('2 mm',o.e2,2);ver('5 mm',o.e5,5);ver('1 mm, seconde méthode',o.s1,1);
  A(Math.abs(o.s1.v-o.e1.v)<1e-3*o.e1.v,'les deux méthodes : même matière '+o.e1.v.toFixed(1)+' / '+o.s1.v.toFixed(1));
  A(o.e1.v<o.e2.v&&o.e2.v<o.e5.v&&o.e5.v<o.v0/2,'matière croissante avec la paroi');
  A(o.vive===null,'arêtes vives : méthode réservée aux peaux lisses');
  console.log('  ('+o.ms+' ms pour 1 mm)');
  if(ko){console.log('✗ '+ko+' échec(s)');process.exit(1);}
  console.log('✓ coque d\'un lissage');process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
