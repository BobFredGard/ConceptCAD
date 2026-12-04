// FAO — POCHE À ÎLOTS (V1.3.21, src/89-fao-poche-ilots.js). Demande de Fred (02/12) : « usiner toute
// la poche … privilégier les parcours droits puis autour des îlots et finir ce qui reste à finir avec
// une fraise de 8 … entrer le nombre de passes en Z … que les trous Ø8 ne soient pas pris en compte »
// et « il faut que ça fonctionne aussi bien sur une pièce native que STEP ».
// Pièce NATIVE construite au noyau : bloc 120×80×30, poche x 10..110 y 10..70 fond z 20, îlot
// x 45..75 y 30..50 (jusqu'en haut), marche x 15..35 y 50..70 à z 25 (collée à la paroi), deux trous
// Ø8 percés depuis le fond jusqu'à z 5. Fraise Ø8.
// 1. section exacte du solide à chaque niveau ; passes en Z égales + palier à z 25 ;
// 2. aucune entaille (distance exacte centre-paroi ≥ rayon − 0,002), jamais sous le fond ;
// 3. tout ce que la fraise peut atteindre est vidé (fond et dessus de la marche) ;
// 4. trous ignorés : même parcours (passes, contours) qu'avec la pièce sans trous ;
// 5. passes droites d'abord, puis contours ; 5 bis : suivre les parois (V1.3.24, défaut) ; une seule entrée par niveau, la fraise reste en bas (V1.3.22) ; hélice au centre, tours des îlots en avalant à la fin, zone par zone (V1.3.23) ; sans section exacte (maillage seul) : même garantie ;
// 6. défauts (fraise Ø8 prise dans la liste), bouton, nettoyage, libellé, aiguillage, fiche.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};window.confirm=function(){return true;};',ctx);
  const out=vm.runInContext(`(function(){
    const P=[],ATT=[];const p=s=>P.push(String(s));const att=(ok,m)=>{if(!ok)ATT.push(m);};
    const box=function(x0,y0,z0,x1,y1,z1){return new occt.BRepPrimAPI_MakeBox_3(new occt.gp_Pnt_3(x0,y0,z0),new occt.gp_Pnt_3(x1,y1,z1)).Shape();};
    const cyl=function(x,y,z0,r,h){return new occt.BRepPrimAPI_MakeCylinder_3(new occt.gp_Ax2_3(new occt.gp_Pnt_3(x,y,z0),new occt.gp_Dir_4(0,0,1)),r,h).Shape();};
    const cut=function(a,b){const c=new occt.BRepAlgoAPI_Cut_3(a,b);c.Build();return c.Shape();};
    const fuse=function(a,b){const c=new occt.BRepAlgoAPI_Fuse_3(a,b);c.Build();return c.Shape();};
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
    let S0=cut(box(0,0,0,120,80,30),box(10,10,20,110,70,31));
    S0=fuse(S0,box(45,30,20,75,50,30));
    S0=fuse(S0,box(15,50,20,35,70,25));
    const S=cut(cut(S0,cyl(25,25,5,4,15.5)),cyl(95,60,5,4,15.5));
    const M=tess(S),M0=tess(S0);
    const loop=[[10,10],[110,10],[110,70],[10,70]];
    const base={toolD:8,secu:40,ztop:30,zbot:20,radial:0,axial:0,loop:loop,side:'center',extra:0,frame:null};
    // essais 1 à 5 en « Passes droites » (V1.3.21 → V1.3.23) ; « Suivre les parois » (défaut V1.3.24) en 5 bis
    const cfg=function(o){return faoPiCfg(Object.assign({nZ:3,piMode:'droites'},o||{}),8);};
    const run=function(mesh,shapes,c){return faoGenPocketIsl(mesh,Object.assign({},base,{cfg:c||cfg(),shapes:shapes}));};
    const dRect=function(x,y,x0,y0,x1,y1){const dx=Math.max(x0-x,0,x-x1),dy=Math.max(y0-y,0,y-y1);if(dx>0||dy>0)return Math.hypot(dx,dy);return -Math.min(x-x0,x1-x,y-y0,y1-y);};
    // points de coupe tous les 0,05 mm, arcs compris
    const samples=function(mv){const o=[];let a=null;
      for(const m of mv){
        if(a&&!m.r){
          if(m.arc){const cx=a.x+m.arc.i,cy=a.y+m.arc.j,R=Math.hypot(a.x-cx,a.y-cy);const a0=Math.atan2(a.y-cy,a.x-cx);let sw=Math.atan2(m.y-cy,m.x-cx)-a0;
            if(m.arc.cw){while(sw>=0)sw-=2*Math.PI;}else{while(sw<=0)sw+=2*Math.PI;}
            const n=Math.max(2,Math.ceil(Math.abs(sw)*R/0.05));for(let k=1;k<=n;k++){const t=a0+sw*k/n;o.push([cx+R*Math.cos(t),cy+R*Math.sin(t),a.z+(m.z-a.z)*k/n]);}}
          else{const n=Math.max(1,Math.ceil(Math.hypot(m.x-a.x,m.y-a.y,m.z-a.z)/0.05));for(let k=1;k<=n;k++)o.push([a.x+(m.x-a.x)*k/n,a.y+(m.y-a.y)*k/n,a.z+(m.z-a.z)*k/n]);}
        }
        a=m;
      }
      return o;};
    // marge exacte d'un centre (rayon 4) aux parois présentes à cette hauteur
    const marge=function(q){const x=q[0],y=q[1],z=q[2];if(z>=30-1e-6)return 1e9;
      let m=Math.min(x-10,110-x,y-10,70-y);m=Math.min(m,dRect(x,y,45,30,75,50));
      if(z<25-1e-6)m=Math.min(m,dRect(x,y,15,50,35,70));return m-4;};
    // matière laissée au fond zF dans [x0..x1]×[y0..y1] (hors obstacles) que la fraise pouvait atteindre
    const reste=function(pts,zF,x0,y0,x1,y1,obst){
      const g=0.25,nx=Math.round((x1-x0)/g),ny=Math.round((y1-y0)/g);
      const ok=function(x,y){if(Math.min(x-10,110-x,y-10,70-y)<4)return false;for(const b of obst)if(dRect(x,y,b[0],b[1],b[2],b[3])<4)return false;return true;};
      const reach=new Uint8Array(nx*ny),cov=new Uint8Array(nx*ny);
      const stamp=function(A,x,y,r){const i0=Math.max(0,Math.floor((x-r-x0)/g)),i1=Math.min(nx-1,Math.ceil((x+r-x0)/g)),j0=Math.max(0,Math.floor((y-r-y0)/g)),j1=Math.min(ny-1,Math.ceil((y+r-y0)/g));
        for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=x0+(i+0.5)*g-x,dy=y0+(j+0.5)*g-y;if(dx*dx+dy*dy<=r*r)A[j*nx+i]=1;}};
      for(let y=10;y<=70;y+=0.25)for(let x=10;x<=110;x+=0.25)if(ok(x,y))stamp(reach,x,y,4);
      pts.forEach(function(q){if(q[2]<=zF+0.001)stamp(cov,q[0],q[1],4.15);});
      let n=0;for(let k=0;k<nx*ny;k++){const x=x0+(k%nx+0.5)*g,y=y0+(Math.floor(k/nx)+0.5)*g;let inObst=false;for(const b of obst)if(dRect(x,y,b[0],b[1],b[2],b[3])<=0)inObst=true;
        if(!inObst&&reach[k]&&!cov[k])n++;}
      return n*g*g;};
    // ---- 1. pièce native, section exacte
    const mv=run(M,[S]),dg=mv.diag||{};
    p('natif : '+mv.length+' moves, diag '+JSON.stringify(dg));
    att(mv.length>50,'des mouvements');
    att(dg.exact===dg.levels&&dg.levels>0,'section exacte du solide à chaque niveau ('+dg.exact+'/'+dg.levels+')');
    att(JSON.stringify(dg.zs)===JSON.stringify([26.667,25,23.333,20]),'3 passes en Z égales + palier à z 25 : '+JSON.stringify(dg.zs));
    const pts=samples(mv);
    let worst=1e9,wAt=null;pts.forEach(function(q){const e=marge(q);if(e<worst){worst=e;wAt=q;}});
    att(worst>=-0.002,'aucune entaille : marge mini '+worst.toFixed(4)+' à '+JSON.stringify(wAt));
    const zMin=Math.min.apply(null,mv.filter(m=>!m.r).map(m=>m.z));
    att(Math.abs(zMin-20)<1e-6,'jamais sous le fond, trous ignorés (z mini '+zMin+')');
    const r1=reste(pts,20,10,10,110,70,[[45,30,75,50],[15,50,35,70]]);
    att(r1<0.5,'fond z 20 entièrement vidé là où la fraise passe (reste '+r1.toFixed(2)+' mm²)');
    const r2=reste(pts,25,15,50,35,70,[]);
    att(r2<0.5,'dessus de la marche (z 25) vidé (reste '+r2.toFixed(2)+' mm²)');
    att(dg.lines>0&&dg.contours>0,'passes droites ('+dg.lines+') et contours ('+dg.contours+')');
    // passes droites d'abord à chaque niveau : la 1re coupe longue à plat est une droite
    const firstLong=(function(){for(let i=1;i<mv.length;i++){const a=mv[i-1],m=mv[i];if(!m.r&&!a.r&&!m.arc&&Math.abs(m.z-a.z)<1e-9&&Math.hypot(m.x-a.x,m.y-a.y)>20)return m.x===a.x||m.y===a.y;}return false;})();
    att(firstLong,'première coupe longue = passe droite selon X ou Y');
    att(mv.some(m=>m.arc),'contours en arcs (G2/G3)');
    // V1.3.22 (Fred : « une fois que l'on est dedans, pourquoi remonter et re-rentrer en zigzag ? » ; « une hélice au
    // centre suffit, ou une rampe sur un long côté ») : une seule entrée par niveau, puis la fraise reste en bas
    // V1.3.23 (Fred : « privilégier l'hélice à la rampe et surtout à la rampe zigzag … une hélice au centre ») :
    // une entrée par niveau, en hélice dès qu'elle tient
    att(dg.ramps+dg.helix===dg.levels,'une seule entrée par niveau ('+dg.helix+' hélice(s) + '+dg.ramps+' rampe(s) pour '+dg.levels+')');
    att(dg.helix===dg.levels,'entrée en hélice à chaque niveau ('+dg.helix+' pour '+dg.levels+')');
    // tours en avalant (matière à droite) : arcs autour des coins de l'îlot et de la marche en sens horaire
    const coins=[[45,30],[75,30],[75,50],[45,50],[35,50]];let nA=0,nCW=0,pA=null;
    mv.forEach(function(m){if(pA&&m.arc&&!m.r){const cx=pA.x+m.arc.i,cy=pA.y+m.arc.j;
      if(coins.some(function(c){return Math.hypot(c[0]-cx,c[1]-cy)<0.2;})){nA++;if(m.arc.cw)nCW++;}}pA=m;});
    att(nA>0&&nCW===nA,'tours des îlots en avalant (G2 autour des coins : '+nCW+'/'+nA+')');
    // tours des îlots à la toute fin (« quand tu finis les îlots, tu peux les faire par zone »)
    const iPremArc=mv.findIndex(function(m){return !!m.arc;});
    att(iPremArc>mv.length*0.5,'tours des îlots regroupés à la fin (1er arc au mouvement '+iPremArc+' sur '+mv.length+')');
    att(dg.lifts===0,'aucune remontée au plan de sécurité en cours d’usinage ('+dg.lifts+')');
    const hautes=mv.filter(function(m,i){return i>0&&m.r&&m.z>=40-1e-6;}).length;
    att(hautes<=3,'au plan de sécurité seulement au début et à la fin ('+hautes+' mouvements)');
    // ---- 4. trous ignorés : même parcours sans les trous
    const mv0=run(M0,[S0]),d0=mv0.diag||{};
    att(d0.lines===dg.lines&&d0.contours===dg.contours&&d0.strips===dg.strips,'trous ignorés : mêmes passes que sans trous ('+d0.lines+'/'+d0.contours+' contre '+dg.lines+'/'+dg.contours+')');
    // ---- 5. maillage seul (sans solide exact) : même garantie
    const mvM=run(M,null),dM=mvM.diag||{};
    let wM=1e9;samples(mvM).forEach(function(q){const e=marge(q);if(e<wM)wM=e;});
    att(dM.exact===0&&wM>=-0.002,'maillage seul : aucune entaille (marge mini '+wM.toFixed(4)+')');
    // passes en Z : 1 seule (+ palier), sans paliers
    const dg1=run(M,[S],cfg({nZ:1,paliers:false})).diag||{};
    att(JSON.stringify(dg1.zs)===JSON.stringify([20]),'1 passe en Z sans palier : '+JSON.stringify(dg1.zs));
    // ---- 5 bis. V1.3.24 (Fred : « mon idée est de suivre les parois et de les finir ; si parois tangentes entre
    // elles, on continue » ; « si cela demande de lever 3/4 fois, c'est possible aussi ») : vidage par tours
    // parallèles aux parois, sans passes droites ni traits de liaison en travers
    att(faoPiCfg({},8).mode==='parois'&&faoPiCfg({piMode:'droites'},8).mode==='droites','vidage : Suivre les parois par défaut, Passes droites au choix');
    const mvP=run(M,[S],faoPiCfg({nZ:3},8)),dP=mvP.diag||{},ptsP=samples(mvP);
    let wP=1e9;ptsP.forEach(function(q){const e=marge(q);if(e<wP)wP=e;});
    att(wP>=-0.002,'parois : aucune entaille (marge mini '+wP.toFixed(4)+')');
    const rP1=reste(ptsP,20,10,10,110,70,[[45,30,75,50],[15,50,35,70]]),rP2=reste(ptsP,25,15,50,35,70,[]);
    att(rP1<0.5&&rP2<0.5,'parois : fond et marche vidés (reste '+rP1.toFixed(2)+' / '+rP2.toFixed(2)+' mm²)');
    att(dP.lines===0&&dP.walls>0,'parois : aucune passe droite, '+dP.walls+' tour(s) le long des parois');
    att(dP.helix>=dP.levels&&dP.lifts<=4,'parois : hélices ('+dP.helix+'), au plus 4 remontées ('+dP.lifts+')');
    // V1.3.26 (Fred : « pourquoi il me reste 1 zigzag dans un rayon ? » ; « l'entrée en arc de cercle depuis une zone
    // usinée … on part de 0,5 mm pour arriver à 0 … 0,5 en Z ») : jamais de rampe en zigzag, entrées en quart d'hélice
    att(dP.ramps===0,'parois : aucune rampe en zigzag ('+dP.ramps+')');
    // V1.3.25 (Fred : « lever 3/4 fois, c'est à la fin pour enlever ce qui reste, pas en plein milieu ») : ce que la
    // fraise ne rejoint pas à plat est gardé pour la fin ; aucune remontée au plan de sécurité pendant le vidage
    {const iS=[];mvP.forEach(function(m,i){if(i>0&&m.r&&m.z>=40-1e-6&&!mvP[i-1].r)iS.push(i);});
     att(dP.lifts===0||iS.slice(0,-1).every(function(i){return i>mvP.length*0.5;}),'parois : remontées seulement à la fin ('+iS.join(', ')+' sur '+mvP.length+')')}
    // V1.3.26 (« si je ne mets pas de décalage de parois, pas la peine ») : sans Laissé aux contours, pas de tours
    // à la fin, le dernier tour du vidage est à la cote (même garantie : aucune entaille, tout vidé)
    {const m0=run(M,[S],faoPiCfg({nZ:3,piFin:0},8)),d0=m0.diag||{},p0=samples(m0);let w0=1e9;p0.forEach(function(q){const e=marge(q);if(e<w0)w0=e;});
     const r0=reste(p0,20,10,10,110,70,[[45,30,75,50],[15,50,35,70]]);
     att(d0.contours===0&&d0.walls>0&&w0>=-0.002&&r0<0.5,'parois sans Laissé aux contours : aucun tour à la fin ('+d0.contours+'), marge '+w0.toFixed(4)+', reste '+r0.toFixed(2)+' mm²');}
    // ---- 6. branchement
    const job=faoDefaultJob();job.tools=[{id:'T1',num:1,name:'Fraise D10',kind:'flat',d:10},{id:'T5',num:5,name:'Foret 8',kind:'drill',d:8},{id:'T7',num:7,name:'Fraise D8',kind:'flat',d:8}];
    job.stock={x0:0,y0:0,z0:0,x1:120,y1:80,z1:30};
    const root=faoRoot();root.setups=[job];root.activeSetupId=job.id;
    const op=faoOpDefaults('pocketisl');
    att(op&&op.type==='pocketisl'&&op.toolId==='T7'&&op.nZ===2&&op.limit.mode==='chain'&&op.limit.side==='center','défauts : fraise Ø8 de la liste, 2 passes en Z, zone = chaîne d’arêtes');
    att(faoAddOpsSpec().some(a=>a[0]==='pocketisl'&&/Poches-îlots/.test(a[1])),'bouton « + Poches-îlots »');
    att(faoMeshOp(op)&&faoZoneDone(op)&&faoHtsOps(op)&&!faoWkAccepte(op,job),'calcul sur le maillage, zone tenue, Haut/Bas, fil principal');
    const sOp=Object.assign({},op,{penteTour:0.5,nZ:'x',piDir:'Z',piZig:'oui',paliers:true,piReste:true,nR:3,cside:'int',sens:'bidir'});
    faoSanitiseOps({ops:[sOp]});
    att(sOp.penteTour===0.5&&!('nZ' in sOp)&&!('piDir' in sOp)&&!('piZig' in sOp)&&!('paliers' in sOp)&&!('piReste' in sOp)&&!('nR' in sOp)&&!('cside' in sOp)&&!('sens' in sOp),'nettoyage : '+JSON.stringify(sOp));
    op.limit={mode:'chain',loop:loop,closed:true,nEdges:4,side:'center',extra:0};op.ztop=30;op.zbot=20;op.nZ=3;
    att(/Poche à îlots 4 arêtes 30 -> 20 · 3 passe/.test(faoPocketIslLabel(op)),'libellé : '+faoPocketIslLabel(op));
    job.ops=[op];
    const keepB=typeof bodies!=='undefined'?bodies:null,keepAM=faoActiveMesh;
    bodies=[{id:'b1',shape:S,visible:true}];faoActiveMesh=function(){return {mesh:M};};
    let mvD=null;try{mvD=faoPocketIslMoves(op,job,{toolD:8,secu:40});}finally{bodies=keepB;faoActiveMesh=keepAM;}
    att(mvD&&mvD.length>50&&op.geoDiag&&op.geoDiag.exact===op.geoDiag.levels,'aiguillage : solide du corps natif, section exacte ('+(op.geoDiag&&op.geoDiag.exact)+')');
    // V1.3.22 (Fred : « les zones doivent se trouver au niveau du plan Z0 ou de l'arête choisie ») : zone dessinée à la
    // cote de l'arête choisie, sinon sur le plan Z0 (plus au fond de la poche)
    const zl=faoZoneProjLoops(job,Object.assign({},op,{limit:Object.assign({},op.limit,{anchors:[{m:[10,10,30]},{m:[110,10,30]},{m:[110,70,30]}]})}));
    att(zl.length===1&&zl[0].z===30,'zone dessinée à la cote de l’arête choisie (z '+(zl[0]&&zl[0].z)+')');
    const zr=faoZoneProjLoops(job,Object.assign({},op,{limit:{mode:'rect',x0:10,y0:10,x1:110,y1:70}}));
    att(zr.length===1&&zr[0].z===null,'rectangle : pas de cote propre (plan Z0)');
    const d=document.createElement('div');faoPocketIslRows(d,job,op);
    const txt=(function w(n){return (n.textContent||'')+(n.children||[]).map(w).join(' ');})(d);
    att(/Passes en Z/.test(txt)&&/Passes droites/.test(txt)&&/Tour des îlots/.test(txt)&&/Trous ignorés/.test(txt),'fiche : passes en Z, droites, tour des îlots, trous');
    // ---- V1.5.11 (Fred, 04/12) : trou sous le fond d'une poche qui débouche aussi dans le canal voisin, plus
    // bas : sa section est un grand arc ouvert, plus un cercle. Bouché jusqu'à sa corde : la fraise ne descend
    // pas dans le trou (sous le fond 14 de la poche), le canal (fond 8) est vidé jusqu'au bout.
    {
      let T=cut(box(0,0,0,60,40,20),box(10,10,14,30,30,21));
      T=cut(T,box(30,17,8,55,23,21));
      T=cut(T,cyl(27,20,4,4,11));
      const MT=tess(T);
      const lp=[[10,10],[30,10],[30,17],[55,17],[55,23],[30,23],[30,30],[10,30]];
      const mvT=faoGenPocketIsl(MT,{toolD:2,secu:30,ztop:20,zbot:8,radial:0,axial:0,loop:lp,side:'center',extra:0,frame:null,
        cfg:faoPiCfg({nZ:3},2),shapes:[T]});
      const sT=samples(mvT);
      const dansTrou=sT.filter(function(q){return q[0]<29&&q[2]<14-0.01;}).length;
      att(mvT.diag&&mvT.diag.holes>0,'trou ouvert sur le canal : bouché ('+(mvT.diag&&mvT.diag.holes)+')');
      att(dansTrou===0,'trou ouvert sur le canal : la fraise n y descend pas ('+dansTrou+' points sous le fond 14)');
      att(sT.some(function(q){return q[0]>50&&Math.abs(q[2]-8)<0.01;}),'trou ouvert sur le canal : canal vidé jusqu au fond 8');
    }
    // ---- V1.5.13 (Fred, 04/12 : « Poches à îlots, j'aimerais l'option "Brut restant" ») : une opération précédente a
    // déjà vidé 18..102 × 18..62 jusqu'au fond (fraise plus grosse) ; il reste une bande de 8 mm le long des parois
    {const rawR=function(x,y){
       if(x>=45&&x<=75&&y>=30&&y<=50)return 30;if(x>=15&&x<=35&&y>=50&&y<=70)return 25;
       if(x>=10&&x<=110&&y>=10&&y<=70)return (x>18&&x<102&&y>18&&y<62)?20:30;return 30;};
     const cP=faoPiCfg({nZ:3},8);
     const mvA=faoGenPocketIsl(M,Object.assign({},base,{cfg:cP,shapes:[S]}));
     const mvR=faoGenPocketIsl(M,Object.assign({},base,{cfg:cP,shapes:[S],rest:{raw:rawR,ign:0.05,lat:0.1}}));
     const dR=mvR.diag||{},pA=samples(mvA),pR=samples(mvR);
     let wR=1e9;pR.forEach(function(q){const e=marge(q);if(e<wR)wR=e;});
     att(wR>=-0.002,'brut restant : aucune entaille (marge mini '+wR.toFixed(4)+')');
     att(dR.rest1===1&&dR.restSkip>0,'brut restant : tours de l ilot deja vide sautes ('+dR.restSkip+')');
     const ilA=pA.filter(function(q){const d=dRect(q[0],q[1],45,30,75,50);return q[2]<29&&d>3.9&&d<4.1;}).length;
     const ilR=pR.filter(function(q){const d=dRect(q[0],q[1],45,30,75,50);return q[2]<29&&d>3.9&&d<4.1;}).length;
     att(ilR<ilA*0.1,'brut restant : plus de tour de l ilot ('+ilR+' points contre '+ilA+')');
     att(pR.length<pA.length*0.7,'brut restant : parcours plus court ('+pR.length+' / '+pA.length+' points)');
     const rB=reste(pR,20,10,10,110,18,[]),rH=reste(pR,20,10,62,110,70,[[15,50,35,70]]),rG=reste(pR,20,10,10,18,70,[[15,50,35,70]]);
     att(rB<0.5&&rH<0.5&&rG<0.5,'brut restant : bande le long des parois videe (reste '+rB.toFixed(2)+' / '+rH.toFixed(2)+' / '+rG.toFixed(2)+' mm2)');
     p('brut restant : '+pR.length+' / '+pA.length+' points, '+dR.restSkip+' tour(s) saute(s), '+dR.restAir+' mm2 deja vides au fond');
    }
    return {P:P,ATT:ATT};
  })()`,ctx);
  out.P.forEach(s=>console.log('  '+s));
  if(out.ATT.length){out.ATT.forEach(s=>console.log('  ✗ '+s));console.log('\n*** '+out.ATT.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('TOUT EST CONFORME');
})().catch(e=>{console.log('ERREUR '+(e&&e.stack||e));process.exit(1);});
