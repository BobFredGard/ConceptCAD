// FAO — V1.5.31 : entrer par l'extérieur plutôt qu'en spirale (Fred, 04/12, MERLIN-45-001 : « ne pas rentrer
// en spirale dans l'op 5 quand on peut rentrer par l'extérieur ! C'est une demande récurrente maintenant, il
// faut la prendre en compte ! »).
//  1. Poche à îlots : bloc 60×40×20, rainure x 20..60 (débouche en x 60, bord du brut) y 20..22 fond 10,
//     fraise Ø1 : chaque niveau entre par l'extérieur (fraise posée en x > 60, descente dans l'air), aucune
//     hélice, aucune rampe ; aucune coupe dans la pièce.
//  2. Même rainure fermée (x 20..50) : pas d'entrée extérieure, hélice comme avant.
//  3. Poche rectangle qui touche le bord du brut (x1 = 60) : 1er anneau de chaque niveau entré depuis x > 60 ;
//     poche fermée : entrée inchangée (hélice / rampe dans la poche).
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};window.confirm=function(){return true;};',ctx);
  const out=vm.runInContext(`(function(){
    const ATT=[],P=[];const att=(ok,m)=>{if(!ok)ATT.push(m);};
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
    const stock={x0:0,y0:0,z0:0,x1:60,y1:40,z1:20};
    const entrees=function(mv){const o=[];for(let i=1;i<mv.length;i++)if(mv[i].ent&&!mv[i-1].ent)o.push(mv[i]);return o;};
    // 1. rainure ouverte
    const SO=cut(box(0,0,0,60,40,20),box(20,20,10,61,22,21)),MO=tess(SO);
    const run=function(S,M,loop){return faoGenPocketIsl(M,{toolD:1,secu:30,ztop:20,zbot:10,radial:0,axial:0,loop:loop,side:'center',extra:0,frame:null,
      shapes:[S],stockBox:stock,cfg:faoPiCfg({nZ:4},1)});};
    const A=run(SO,MO,[[20,20],[60,20],[60,22],[20,22]]),dA=A.diag||{};
    const eA=entrees(A);
    att(dA.hors>=4&&dA.helix===0&&dA.ramps===0,'1 : entrées par l’extérieur à chaque niveau, ni hélice ni rampe ('+JSON.stringify({hors:dA.hors,helix:dA.helix,ramps:dA.ramps,levels:dA.levels})+')');
    att(eA.length&&eA[0].x>60.4,'1 : la 1re descente est hors du brut (x '+(eA[0]&&eA[0].x)+')');
    const gA=faoGardePiece(A,MO,{D:1,kind:'flat',tol:0.01,secu:30});
    att(gA.n===0&&gA.nr===0,'1 : aucune coupe dans la pièce ('+gA.n+', '+gA.nr+', '+gA.d.toFixed(3)+')');
    P.push('rainure ouverte : '+dA.hors+' entrée(s) extérieure(s), '+dA.helix+' hélice(s)');
    // 2. rainure fermée
    const SF=cut(box(0,0,0,60,40,20),box(20,20,10,50,22,21)),MF=tess(SF);
    const B=run(SF,MF,[[20,20],[50,20],[50,22],[20,22]]),dB=B.diag||{};
    att(!dB.hors&&dB.helix>0,'2 : rainure fermée : hélice, pas d’entrée extérieure ('+JSON.stringify({hors:dB.hors,helix:dB.helix})+')');
    // 3. poche rectangle
    const pk=function(x1){return faoGenPocket({x0:30,y0:10,x1:x1,y1:30},20,10,{toolD:6,ae:3,secu:30,ap:5,entry:'circ',stockBox:stock});};
    const C=pk(60),eC=entrees(C);
    const hors=eC.filter(function(m){return m.x>60.5;}).length;
    att(hors===2,'3 : poche au bord du brut : 2 niveaux entrés depuis x > 60 ('+hors+' / '+eC.length+')');
    const C2=pk(50),eC2=entrees(C2);
    att(eC2.every(function(m){return m.x<=50;}),'3 : poche fermée : entrées dans la poche');
    P.push('poche : '+hors+' entrée(s) extérieure(s)');
    return {att:ATT,p:P};
  })()`,ctx);
  if(out.att.length){console.log('KO :\n - '+out.att.join('\n - ')+'\n'+out.p.join('\n'));process.exit(1);}
  console.log('OK entrée par l’extérieur — '+out.p.join(' ; '));
  process.exit(0);
})().catch(e=>{console.log('KO',e&&e.stack||e);process.exit(1);});
