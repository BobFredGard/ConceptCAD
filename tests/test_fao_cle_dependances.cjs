// FAO — V1.35.0 (passe de vérification du 21/12/2026, Fred : « Oui, corrige ») : la clé d'un parcours
// suit TOUT ce qui change ce parcours. Sinon l'ancien parcours reste servi, sans ⚠ « à régénérer ».
//  1. Trochoïdal : quand le brut dépasse le haut de l'opération, la descente rapide s'arrête 1 mm
//     au-dessus du haut si un surfaçage actif passe avant, 1 mm au-dessus du BRUT sinon. Décocher le
//     surfaçage change donc le parcours : la clé doit changer aussi (sinon : rapide dans le brut).
//  2. Poche à îlots : même règle.
//  3. Brut au niveau du haut de l'opération : le surfaçage ne change rien, la clé non plus.
//  4. Finition de l'ébauche : la longueur de coupe (Lc) de la fraise retire des tours de paroi
//     (faoFinSansRedite). Une Lc saisie entre dans la clé ; sans Lc saisie, rien n'est ajouté ; la Lc
//     d'une fraise ne périme pas une opération qui ne la lit pas (surfaçage).
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};window.confirm=function(){return true;};',ctx);
  const out=vm.runInContext(`(function(){
    const P=[];const A=function(ok,m){P.push((ok?'OK   ':'ECHEC')+' : '+m);};
    const box=function(x0,y0,z0,x1,y1,z1){return new occt.BRepPrimAPI_MakeBox_3(new occt.gp_Pnt_3(x0,y0,z0),new occt.gp_Pnt_3(x1,y1,z1)).Shape();};
    const cut=function(a,b){const c=new occt.BRepAlgoAPI_Cut_3(a,b);c.Build();return c.Shape();};
    const tess=function(S){
      new occt.BRepMesh_IncrementalMesh_2(S,0.01,false,0.2,false);
      const v=[],t=[],map={};
      const ex=new occt.TopExp_Explorer_2(S,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
      while(ex.More()){
        const f=occt.TopoDS.Face_1(ex.Current()),loc=new occt.TopLoc_Location_1();
        const h=occt.BRep_Tool.Triangulation(f,loc);
        if(h&&!h.IsNull()){const tr=h.get(),nt=tr.NbTriangles();
          for(let i=1;i<=nt;i++){const tg=tr.Triangle(i),tri=[];
            for(const k of [tg.Value(1),tg.Value(2),tg.Value(3)]){const q=tr.Node(k),x=q.X(),y=q.Y(),z=q.Z();
              const key=x.toFixed(4)+','+y.toFixed(4)+','+z.toFixed(4);let j=map[key];if(j===undefined){j=v.length;v.push([x,y,z]);map[key]=j;}tri.push(j);}
            t.push(tri);}}
        ex.Next();
      }
      return {v:v,t:t};
    };
    // pièce 80 × 40 × 20, rainure fermée 60 × 12 de 10 de profond
    const SF=cut(box(0,0,0,80,40,20),box(10,14,10,70,26,21)),MF=tess(SF);
    const loop=[[10,14],[70,14],[70,26],[10,26]];
    // hauteur où s'arrête la descente rapide avant la toute première coupe
    const approche=function(mv){for(let i=1;i<mv.length;i++)if(!mv[i].r)return mv[i-1].r===1?+(+mv[i-1].z).toFixed(2):null;return null;};
    // corps lu par la clé (faoSetupFp → faoMeshFromBody) : géométrie non indexée
    const arr=[];MF.t.forEach(function(t){t.forEach(function(k){arr.push(MF.v[k][0],MF.v[k][1],MF.v[k][2]);});});
    const keepB=typeof bodies!=='undefined'?bodies:null,keepAM=faoActiveMesh;
    bodies=[{id:'b1',kind:'import',shape:SF,visible:true,mesh:{visible:true,matrixWorld:null,geometry:{attributes:{position:{array:Float32Array.from(arr),count:arr.length/3}},index:null}}}];
    faoActiveMesh=function(){return {mesh:MF};};
    try{
      const posage=function(z1){
        const job=faoDefaultJob();
        job.tools=[{id:'T1',num:1,name:'Fraise D10',kind:'flat',d:10},{id:'T7',num:7,name:'Fraise D8',kind:'flat',d:8},{id:'TF',num:9,name:'Finition D6',kind:'flat',d:6}];
        job.stock={x0:0,y0:0,z0:0,x1:80,y1:40,z1:z1};
        const root=faoRoot();root.setups=[job];root.activeSetupId=job.id;
        return job;
      };
      const zone=function(op,tool){op.toolId=tool;op.limit={mode:'chain',loop:JSON.parse(JSON.stringify(loop)),closed:true,nEdges:4,side:'center',extra:0};op.ztop=20;op.zbot=10;return op;};
      // ---- 1 et 2 : brut 3 mm au-dessus du haut de l'opération
      [['troch','Trochoïdal'],['pocketisl','Poche à îlots']].forEach(function(c){
        const job=posage(23),surf=faoOpDefaults('facing');surf.toolId='T1';
        const op=zone(faoOpDefaults(c[0]),'T7');job.ops=[surf,op];
        const k1=faoOpMovesKey(op,job),z1=approche(faoOpMoves(op,job));
        surf.on=false; // l'utilisateur décoche le surfaçage
        const k2=faoOpMovesKey(op,job);try{faoOpMovesPurge();}catch(e){}
        const z2=approche(faoOpMoves(op,job));
        A(typeof k1==='string'&&typeof k2==='string',c[1]+' : la clé existe avec et sans surfaçage');
        A(z1!==null&&z1<22.5&&z2!==null&&z2>=23-1e-6,c[1]+' : sans surfaçage avant, la descente rapide s’arrête au-dessus du brut à 23 ('+z1+' → '+z2+')');
        A(k1!==k2,c[1]+' : décocher le surfaçage placé avant change la clé (parcours à régénérer)');
        job.ops=[op]; // surfaçage supprimé : même parcours que décoché, même clé
        A(faoOpMovesKey(op,job)===k2,c[1]+' : surfaçage supprimé ou décoché, même clé');
        surf.on=true;job.ops=[op,surf]; // surfaçage placé APRÈS : il ne compte pas
        A(faoOpMovesKey(op,job)===k2,c[1]+' : un surfaçage placé après ne compte pas');
      });
      // ---- 3 : brut au niveau du haut — rien ne dépend du surfaçage
      (function(){
        const job=posage(20),surf=faoOpDefaults('facing');surf.toolId='T1';
        const op=zone(faoOpDefaults('troch'),'T7');job.ops=[surf,op];
        const k1=faoOpMovesKey(op,job);surf.on=false;
        A(typeof k1==='string'&&faoOpMovesKey(op,job)===k1,'brut au niveau du haut : la clé du Trochoïdal ne dépend pas du surfaçage');
      })();
      // ---- 4 : longueur de coupe de la fraise de finition
      (function(){
        const job=posage(20);
        const E={id:'eb1',on:true,toolId:'T1',type:'rough3d',ztop:20,zbot:10,ap:1.5,ae:2,radial:0.5,axial:0.5,
          minipasses:2,finitParois:true,finitN:1,finitProf:1,arrondi:1,limit:{mode:'rect',x0:0,y0:0,x1:80,y1:40}};
        const surf=faoOpDefaults('facing');surf.toolId='TF';
        job.ops=[E,surf];E.finTool='TF';faoSanitiseOps(job);
        const C=job.ops[1],TF=job.tools[2];
        A(C&&C.finDe==='eb1'&&C.toolId==='TF','finition liée à l’ébauche, fraise de finition');
        const k0=faoOpMovesKey(C,job),s0=faoOpMovesKey(surf,job);
        A(typeof k0==='string'&&typeof s0==='string','clés de la finition et du surfaçage');
        TF.lc=20;const k20=faoOpMovesKey(C,job),s20=faoOpMovesKey(surf,job);
        TF.lc=5;const k5=faoOpMovesKey(C,job);
        A(k20!==k0&&k5!==k20,'finition de l’ébauche : une longueur de coupe saisie, puis changée, change la clé');
        A(s20===s0,'surfaçage avec la même fraise : sa clé ne dépend pas de la longueur de coupe');
        delete TF.lc;A(faoOpMovesKey(C,job)===k0,'longueur de coupe retirée : clé d’origine');
      })();
    }finally{bodies=keepB;faoActiveMesh=keepAM;}
    return P;
  })()`,ctx);
  let ko=0;out.forEach(l=>{console.log(l);if(/^ECHEC/.test(l))ko++;});
  console.log(ko?ko+' ÉCHEC(S)':'TOUT EST CONFORME');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
