// FAO — V1.5.29 : contrôle de la pièce (src/88-fao-72-garde-piece.js) et poche à îlots qui ne suit plus
// les bords cachés (src/89-fao-poche-ilots.js). Fred, 04/12, MERLIN-45-001 : « l'opération 5 usine le rayon
// et dans le rayon, ce n'est pas ce qui est attendu » (rainure seulement) ; « il faut que ces réparations de
// cas particuliers deviennent la généralité. Il faut vraiment que les calculs soient le plus sûrs possible ».
// Pièce NATIVE (noyau) comme MERLIN : bloc 60×40×20, rainure x 20..50 y 20..22 fond 10, canal traversant
// x 15..18 y 5..22 (toute la hauteur) relié à la rainure, trou Ø6 borgne par-dessous en (17,14) jusqu'à 9
// (sous le toit, il croise le canal). Zone = rainure + canal. Fraise Ø1.
//  1. défaut : rainure seule — aucun centre de fraise dans le canal, la rainure est vidée, aucune coupe
//     dans la pièce (contrôle exact sur les triangles), le contrôle de la pièce ne retire rien ;
//  2. « Ouvertures traversantes ignorées » décochée : le canal est vidé, toujours sans entrer dans la pièce
//     (le trou Ø6 sous le toit n'est pas suivi) ;
//  3. contrôle seul : passe qui traverse une paroi → retirée (remontée, rapide, redescente), plus rien
//     dans la pièce ; passe à 0,05 mm d'une paroi verticale : intacte ; boule qui roule sur une pente à
//     45° : intacte ; boule enfoncée de 0,2 mm : retirée ; rapide qui traverse la pièce : relevé.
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
    const cyl=function(x,y,z0,r,h){return new occt.BRepPrimAPI_MakeCylinder_3(new occt.gp_Ax2_3(new occt.gp_Pnt_3(x,y,z0),new occt.gp_Dir_4(0,0,1)),r,h).Shape();};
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
    let S=box(0,0,0,60,40,20);
    S=cut(S,box(20,20,10,50,22,21));   // rainure, fond 10
    S=cut(S,box(15,5,-1,18,22,21));    // canal traversant
    S=cut(S,cyl(17,14,-1,3,10));       // trou Ø6 borgne par-dessous jusqu'à 9
    const M=tess(S);
    const loop=[[15,5],[18,5],[18,20],[50,20],[50,22],[15,22]];
    const base={toolD:1,secu:30,ztop:20,zbot:10,radial:0,axial:0,loop:loop,side:'center',extra:0,frame:null,shapes:[S]};
    const run=function(o){return faoGenPocketIsl(M,Object.assign({},base,{cfg:faoPiCfg(Object.assign({nZ:4},o||{}),1)}));};
    const garde=function(mv){return faoGardePiece(mv,M,{D:1,kind:'flat',tol:0.01,secu:30});};
    const cuts=function(mv){const o=[];for(let i=1;i<mv.length;i++)if(!mv[i].r)o.push([mv[i-1],mv[i]]);return o;};
    const inCanal=function(x,y){return x>15&&x<18&&y<19.5;};
    // 1. défaut : rainure seule
    const A=run();
    const cA=cuts(A);
    let nCanal=0,nRain=0;cA.forEach(function(s){const b=s[1];if(inCanal(b.x,b.y))nCanal++;if(b.x>21&&b.x<49&&b.y>20&&b.y<22&&Math.abs(b.z-10)<1e-6)nRain++;});
    att(cA.length>0,'1 : des coupes');
    att(nCanal===0,'1 : rien dans le canal ('+nCanal+' points)');
    att(nRain>0,'1 : la rainure est vidée au fond');
    const gA=garde(A);att(gA.n===0&&gA.nr===0,'1 : aucune coupe dans la pièce ('+gA.n+' coupes, '+gA.nr+' rapides, écart '+gA.d.toFixed(3)+' en '+gA.at+')');
    P.push('défaut : '+cA.length+' coupes, canal '+nCanal+', écart '+gA.d.toFixed(3));
    // 2. ouvertures usinées
    const B=run({piOuvertures:false});
    let nCanalB=0;cuts(B).forEach(function(s){if(inCanal(s[1].x,s[1].y))nCanalB++;});
    att(nCanalB>0,'2 : le canal est vidé quand la case est décochée');
    const gB=garde(B);att(gB.n===0&&gB.nr===0,'2 : aucune coupe dans la pièce ('+gB.n+' coupes, '+gB.nr+' rapides, écart '+gB.d.toFixed(3)+' en '+gB.at+')');
    P.push('canal usiné : '+nCanalB+' points, écart '+gB.d.toFixed(3));
    // 3. contrôle seul
    const tr=[{r:1,x:25,y:10,z:30},{r:1,x:25,y:10,z:15},{r:0,x:25,y:21,z:15},{r:0,x:45,y:21,z:15},{r:1,x:45,y:21,z:30}];
    const g3=garde(tr);
    att(g3.n===1,'3 : passe qui traverse la paroi retirée ('+g3.n+')');
    const g3b=garde(g3.mv);att(g3b.n===0&&g3b.nr===0,'3 : plus rien dans la pièce après réparation');
    att(g3.mv.some(function(m){return m.r&&m.z===30&&Math.abs(m.x-25)<1e-9&&Math.abs(m.y-21)<1e-9;}),'3 : remontée au plan de retrait');
    // passe le long de la paroi y = 20 de la rainure, à 0,05 mm (centre à y 20,55), au fond
    const ok=[{r:1,x:22,y:20.55,z:30},{r:1,x:22,y:20.55,z:11},{r:0,x:22,y:20.55,z:10},{r:0,x:48,y:20.55,z:10},{r:1,x:48,y:20.55,z:30}];
    const g4=garde(ok);att(g4.n===0&&g4.nr===0&&g4.mv===ok,'3 : passe à 0,05 mm de la paroi intacte (écart '+g4.d.toFixed(3)+')');
    // rapide à travers le bloc
    const rp=[{r:1,x:5,y:5,z:30},{r:1,x:5,y:5,z:25},{r:1,x:55,y:35,z:15},{r:0,x:55,y:35,z:15}];
    const g5=garde(rp);att(g5.nr>=1,'3 : rapide dans la pièce relevé');
    // pente à 45° : prisme, boule R1 posée dessus (centre à R du plan), puis enfoncée de 0,2
    const W=new occt.BRepBuilderAPI_MakePolygon_4(new occt.gp_Pnt_3(0,0,0),new occt.gp_Pnt_3(10,0,0),new occt.gp_Pnt_3(10,0,10),true);
    const F=new occt.BRepBuilderAPI_MakeFace_15(W.Wire(),true).Face();
    const Pr=new occt.BRepPrimAPI_MakePrism_1(F,new occt.gp_Vec_4(0,10,0),false,true).Shape();
    const MP=tess(Pr);
    const s2=Math.SQRT2,pente=function(e){const out=[];for(let i=0;i<=8;i++){const x=1+i;const zc=x+s2*(1-e)-1;out.push({r:i===0?1:0,x:x,y:5,z:zc});}return out;};
    // surface z = x (côté x < z ... matière sous la pente) : centre de la boule à distance 1 de z=x, dessus
    const gb=faoGardePiece(pente(0),MP,{D:2,kind:'ball',tol:0.01,secu:30});
    att(gb.n===0,'3 : boule qui roule sur la pente intacte (écart '+gb.d.toFixed(3)+')');
    const gc=faoGardePiece(pente(0.2),MP,{D:2,kind:'ball',tol:0.01,secu:30});
    att(gc.n>=1&&gc.d>0.1,'3 : boule enfoncée de 0,2 retirée ('+gc.n+', écart '+gc.d.toFixed(3)+')');
    P.push('pente : '+gb.d.toFixed(3)+' / '+gc.d.toFixed(3));
    // 4. V1.5.31 — contrôle final du programme (faoGardeSeq) : liaison entre deux opérations qui traverse
    //    le bloc, copie de répétition posée dans la paroi ; coupes d'origine non recontrôlées
    {const kAM=faoActiveMesh;faoActiveMesh=function(){return {mesh:M};};
     const T={id:'T1',num:1,name:'Fraise D1',kind:'flat',d:1,cornerR:0};
     const o1={id:'a',type:'pocketisl',toolId:'T1'},o2={id:'b',type:'pocketisl',toolId:'T1'};
     const job={ops:[o1,o2],tools:[T]};
     const pA=[{r:1,x:25,y:21,z:30},{r:1,x:25,y:21,z:11},{r:0,x:25,y:21,z:10},{r:0,x:45,y:21,z:10}];
     const pB=[{r:1,x:5,y:35,z:12},{r:0,x:5,y:35,z:11}];   // rapide bas depuis la fin de A : traverse la paroi
     const G1=faoGardeSeq(job,[{op:o1,moves:pA},{op:o2,moves:pB}]);
     att(G1.length===1&&G1[0].op===o2&&G1[0].nr>=1,'4 : liaison à travers la pièce trouvée ('+JSON.stringify(G1.map(function(h){return [h.idx,h.n,h.nr];}))+')');
     const pC=[{r:1,x:45,y:21,z:30}];
     const G2=faoGardeSeq(job,[{op:o1,moves:pA},{op:o2,moves:pC}]);
     att(G2.length===0,'4 : programme propre : rien ('+G2.length+')');
     // copie déplacée de 3 mm en Y : la passe de la rainure tombe dans la paroi
     const G3=faoGardeSeq(job,[{op:o1,moves:pA},{op:o1,moves:pA.map(function(m){return Object.assign({},m,{y:m.y+3});}),xf:{a:1,b:0,c:0,d:1,tx:0,ty:3}},{op:o2,moves:pC}]);
     att(G3.some(function(h){return h.copie&&h.n>=1;}),'4 : copie de répétition dans la pièce trouvée');
     faoActiveMesh=kAM;
     P.push('programme final : liaison '+(G1[0]?G1[0].d:'-')+' mm, copie '+((G3.find(function(h){return h.copie;})||{}).d||'-')+' mm');}
    // 5. V1.5.31 — rapide de la fraise dans la matière restante (faoCollCutAt) : brut plein à 20,
    //    fraise Ø10 en rapide à 15 → contact de 5 mm ; à 20,1 → rien ; boule R5 posée à 15 + 5 → rien
    {const g={pas:0.5,nx:40,ny:40,ox:0,oy:0,oz:0,h:new Float32Array(1600).fill(20)};
     const c1=faoCollCutAt(g,5,0,10,10,15),c2=faoCollCutAt(g,5,0,10,10,20.1),c3=faoCollCutAt(g,5,5,10,10,19.9);
     att(c1&&Math.abs(c1.d-5)<1e-6&&c1.part==='cut','5 : rapide à 5 mm sous la matière trouvé ('+(c1&&c1.d)+')');
     att(!c2,'5 : rapide au-dessus de la matière : rien');
     att(!c3,'5 : boule dont seul le bout effleure (0,1 mm) : rien');}
    return {att:ATT,p:P};
  })()`,ctx);
  if(out.att.length){console.log('KO :\n - '+out.att.join('\n - ')+'\n'+out.p.join('\n'));process.exit(1);}
  console.log('OK contrôle de la pièce — '+out.p.join(' ; '));
  process.exit(0);
})().catch(e=>{console.log('KO',e&&e.stack||e);process.exit(1);});
