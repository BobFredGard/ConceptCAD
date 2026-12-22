// FAO — V1.35.9 : Trochoïdal, onglet Finition (Fred, 22/12 : « Trochoïdal -> ajout onglet Finition et tout ce qui va
// avec, nouvelle fraise ou pas, surépaisseur etc... », « Fond aussi »).
// La matière est simulée à part, en hauteur (carte au pas de 0,2 mm : chaque maille garde le Z le plus bas atteint
// par le dessous de la fraise) ; chaque parcours est joué avec SA fraise.
//  0. réglages absents : même parcours qu'avant (finition après chaque niveau de boucles, aucune étape à part) ;
//  1. finir le fond (même fraise) : les boucles s'arrêtent 0,1 au-dessus du fond, puis le fond est repris à la cote
//     par des tours, descente en pente (aucune plongée droite), puis les parois ; poche finie, pièce intacte ;
//  2. fond sans finition des parois : le pied des parois est fait quand même ;
//  3. deux tours de parois : le premier à mi-épaisseur, le second à la cote ;
//  4. paliers en Z : toutes les boucles d'abord, puis un tour par palier ;
//  5. autre fraise : l'opération des boucles ne fait aucune finition (parois et fond gardent leur épaisseur),
//     l'opération liée ne fait que la finition, avec la petite fraise elle va dans les coins ;
//  6. branchement : opération liée créée et tenue par faoFinSync, libellés, clé du parcours, onglet de la fiche.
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
    const stock={x0:0,y0:0,z0:0,x1:80,y1:40,z1:20};
    const D=8,ZB=10,RECT=[15,5,65,35],LOOP=[[15,5],[65,5],[65,35],[15,35]];
    const S=cut(box(0,0,0,80,40,20),box(15,5,ZB,65,35,21)),M=tess(S);
    // ---- simulation en hauteur : liste de [parcours, rayon de fraise]
    const g=0.2,X0=-12,Y0=-12,nx=Math.ceil(104/g),ny=Math.ceil(64/g);
    const sim=function(jeux){
      const H=new Float32Array(nx*ny);
      for(let j=0;j<ny;j++){const y=Y0+(j+0.5)*g;for(let i=0;i<nx;i++){const x=X0+(i+0.5)*g;
        H[j*nx+i]=(x>stock.x0&&x<stock.x1&&y>stock.y0&&y<stock.y1)?stock.z1:-100;}}
      const R={plongee:0,rapide:0,priseFond:0};
      const sous=function(x,y,ray){const n=Math.ceil(ray/g)+1,ci=Math.floor((x-X0)/g),cj=Math.floor((y-Y0)/g);let hi=-100;
        for(let j=cj-n;j<=cj+n;j++){if(j<0||j>=ny)continue;const dy=Y0+(j+0.5)*g-y;for(let i=ci-n;i<=ci+n;i++){if(i<0||i>=nx)continue;
          const dx=X0+(i+0.5)*g-x;if(dx*dx+dy*dy<=ray*ray&&H[j*nx+i]>hi)hi=H[j*nx+i];}}
        return hi;};
      const stamp=function(x,y,z,r){const n=Math.ceil(r/g)+1,ci=Math.floor((x-X0)/g),cj=Math.floor((y-Y0)/g);
        for(let j=cj-n;j<=cj+n;j++){if(j<0||j>=ny)continue;const dy=Y0+(j+0.5)*g-y;for(let i=ci-n;i<=ci+n;i++){if(i<0||i>=nx)continue;
          const dx=X0+(i+0.5)*g-x;if(dx*dx+dy*dy<=r*r&&H[j*nx+i]>z)H[j*nx+i]=z;}}};
      jeux.forEach(function(J){const mv=J[0],r=J[1];let p=null;
        mv.forEach(function(m){
          if(!p){p=m;return;}
          const pts=[];
          if(m.arc){const cx=p.x+m.arc.i,cy=p.y+m.arc.j,rr=Math.hypot(p.x-cx,p.y-cy);let a0=Math.atan2(p.y-cy,p.x-cx),a1=Math.atan2(m.y-cy,m.x-cx);
            if(m.arc.cw){while(a1>=a0-1e-9)a1-=2*Math.PI;}else{while(a1<=a0+1e-9)a1+=2*Math.PI;}
            const n=Math.max(2,Math.ceil(Math.abs(a1-a0)*rr/0.2));for(let k=1;k<=n;k++){const a=a0+(a1-a0)*k/n;pts.push([cx+rr*Math.cos(a),cy+rr*Math.sin(a),p.z+(m.z-p.z)*k/n]);}}
          else{const L=Math.hypot(m.x-p.x,m.y-p.y),n=Math.max(1,Math.ceil(Math.max(L,Math.abs(m.z-p.z))/0.2));for(let k=1;k<=n;k++)pts.push([p.x+(m.x-p.x)*k/n,p.y+(m.y-p.y)*k/n,p.z+(m.z-p.z)*k/n]);}
          const droit=Math.hypot(m.x-p.x,m.y-p.y)<1e-6&&m.z<p.z-1e-6;
          pts.forEach(function(c){
            const h=sous(c[0],c[1],r-0.35);
            if(m.r){if(h>c[2]+0.02)R.rapide++;}
            else if(droit&&h>c[2]+0.02)R.plongee++;
            // au fond (à la cote), la fraise ne reprend jamais plus qu'une pellicule : sinon elle travaille dans le plein
            else if(!m.r&&!m.ent&&!(m.arc&&m.arc.troch)&&Math.abs(c[2]-ZB)<1e-6&&J[2]&&sous(c[0],c[1],0.5)>ZB+J[2]+0.05)R.priseFond++;
            if(!m.r)stamp(c[0],c[1],c[2],r);});
          p=m;});});
      // ce qui reste dans la poche au-dessus du fond (mm²), et au-dessus du fond + 0,05
      let left=0,haut=0,skin=0;
      for(let j=0;j<ny;j++){const y=Y0+(j+0.5)*g;for(let i=0;i<nx;i++){const x=X0+(i+0.5)*g;
        if(!(x>RECT[0]&&x<RECT[2]&&y>RECT[1]&&y<RECT[3]))continue;
        const h=H[j*nx+i];if(h>ZB+0.02)left++;if(h>ZB+0.2)haut++;
        // bande le long des parois (hors coins) : matière qui dépasse du fond ?
        const dw=Math.min(x-RECT[0],RECT[2]-x,y-RECT[1],RECT[3]-y),dc=Math.min(Math.max(x-RECT[0],y-RECT[1]),Math.max(RECT[2]-x,y-RECT[1]),Math.max(x-RECT[0],RECT[3]-y),Math.max(RECT[2]-x,RECT[3]-y));
        if(dw<0.6&&dc>6&&h>ZB+0.02)skin++;}}
      R.reste=+(left*g*g).toFixed(1);R.resteHaut=+(haut*g*g).toFixed(1);R.parois=+(skin*g*g).toFixed(1);
      R.milieu=H[Math.floor((20-Y0)/g)*nx+Math.floor((40-X0)/g)];
      return R;
    };
    const run=function(cfg,extra,d){const dd=d||D;return faoGenTroch(M,Object.assign({toolD:dd,secu:30,ztop:20,zbot:ZB,radial:0,axial:0,loop:LOOP,side:'center',extra:0,frame:null,
      shapes:[S],stockBox:stock,cfg:faoTrCfg(cfg||{},dd,10)},extra||{}));};
    const garde=function(mv,d){return faoGardePiece(mv,M,{D:d||D,kind:'flat',tol:0.01,secu:30});};
    const coins=function(r){return 4*(r*r-Math.PI*r*r/4);};
    const zArcs=function(mv){let lo=1e9,hi=-1e9;mv.forEach(function(m){if(m.arc&&m.arc.troch){if(m.z<lo)lo=m.z;if(m.z>hi)hi=m.z;}});return [lo,hi];};
    const coupeAZ=function(mv,z){let L=0;for(let i=1;i<mv.length;i++){const a=mv[i-1],b=mv[i];if(!b.r&&!b.ent&&!(b.arc&&b.arc.troch)&&Math.abs(b.z-z)<1e-6&&Math.abs(a.z-z)<1e-6)L+=Math.hypot(b.x-a.x,b.y-a.y);}return L;};
    // ---- 0. réglages absents : comme avant
    const A0=run({}),d0=A0.diag||{};
    P.push('0 sans rien : '+JSON.stringify(d0));
    att(!d0.apres&&d0.fins>=1&&!d0.fonds&&zArcs(A0)[0]===ZB,'0 : sans réglage de finition, aucune étape à part ('+JSON.stringify({apres:d0.apres,fins:d0.fins,z:zArcs(A0)})+')');
    const c0=faoTrCfg({},8,10);
    att(c0.finN===1&&c0.finPal===0&&c0.fond===0&&c0.fondPas===0,'0 : valeurs proposées : 1 tour, paliers proposés, fond fait par les boucles ('+JSON.stringify([c0.finN,c0.finPal,c0.fond,c0.fondPas])+')');
    const s0=sim([[A0,4]]);
    // ---- 1. finir le fond, même fraise
    const A1=run({trFond:0.1}),d1=A1.diag||{},s1=sim([[A1,4,0.1]]),g1=garde(A1);
    P.push('1 fond : '+JSON.stringify(d1)+' '+JSON.stringify(s1));
    att(d1.apres===1&&d1.fonds>=2&&d1.fins>=1,'1 : finition à part : le fond en plusieurs tours, puis les parois ('+JSON.stringify({apres:d1.apres,fonds:d1.fonds,fins:d1.fins})+')');
    att(Math.abs(zArcs(A1)[0]-(ZB+0.1))<1e-6&&Math.abs(zArcs(A1)[1]-(ZB+0.1))<1e-6,'1 : les boucles s’arrêtent 0,1 au-dessus du fond ('+JSON.stringify(zArcs(A1))+')');
    att(Math.abs(s1.milieu-ZB)<1e-6&&s1.reste<coins(4)+3&&s1.parois===0,'1 : poche finie : fond à la cote, parois à la cote, il ne reste que les coins ('+JSON.stringify(s1)+')');
    att(s1.plongee===0&&s1.rapide===0,'1 : aucune plongée droite dans la matière, aucun rapide dans la matière ('+s1.plongee+', '+s1.rapide+')');
    att(s1.priseFond===0,'1 : au fond, la fraise ne reprend que la pellicule laissée ('+s1.priseFond+')');
    att(g1.n===0&&g1.nr===0,'1 : aucune coupe dans la pièce ('+g1.n+', '+g1.nr+', '+g1.d.toFixed(3)+')');
    // la pente d'entrée du fond : des coupes « entrée » entre le niveau des boucles et le fond, jamais droites
    {let pente=0,droite=0;for(let i=1;i<A1.length;i++){const a=A1[i-1],b=A1[i];if(b.ent&&b.z<ZB+0.1-1e-6){if(Math.hypot(b.x-a.x,b.y-a.y)>1e-6)pente++;else droite++;}}
      att(pente>=1&&droite===0,'1 : le fond est pris par une descente en pente le long du premier tour ('+pente+', droites '+droite+')');}
    // pas du fond : plus serré = plus de tours
    const A1b=run({trFond:0.1,trFondPas:1.5}),d1b=A1b.diag||{};
    att(d1b.fonds>d1.fonds,'1 : pas du fond plus petit : plus de tours ('+d1b.fonds+' / '+d1.fonds+')');
    // ---- 2. fond sans finition des parois
    const A2=run({trFond:0.1,trFinition:false}),d2=A2.diag||{},s2=sim([[A2,4,0.1]]),g2=garde(A2);
    P.push('2 fond seul : '+JSON.stringify(d2)+' '+JSON.stringify(s2));
    att(d2.fonds>=2&&s2.parois===0&&s2.reste<coins(4)+3&&g2.n===0&&g2.nr===0,'2 : fond seul : pied des parois fait, pièce intacte ('+JSON.stringify({fonds:d2.fonds,s:s2,n:g2.n})+')');
    // ---- 3. deux tours de parois (finition après chaque niveau, comme avant)
    const A3=run({trFinN:2}),d3=A3.diag||{},g3=garde(A3);
    P.push('3 deux tours : '+JSON.stringify(d3));
    att(!d3.apres&&d3.fins===2*d0.fins&&g3.n===0&&g3.nr===0,'3 : deux tours de parois ('+d3.fins+' / '+d0.fins+', '+g3.n+')');
    att(coupeAZ(A3,ZB)>coupeAZ(A0,ZB)+100,'3 : le tour en plus fait le tour de la poche ('+coupeAZ(A3,ZB).toFixed(0)+' / '+coupeAZ(A0,ZB).toFixed(0)+' mm)');
    {// le premier tour passe à 0,1 de la cote : un point de coupe à x = 15 + 4 + 0,1 sur la paroi gauche
      let vu=false;A3.forEach(function(m){if(!m.r&&!m.arc&&Math.abs(m.z-ZB)<1e-6&&Math.abs(m.x-19.1)<0.004)vu=true;});
      att(vu,'3 : le premier tour est à mi-épaisseur (0,1 mm de la cote)');}
    // ---- 4. paliers en Z
    const A4=run({trFinPal:2}),d4=A4.diag||{},s4=sim([[A4,4]]),g4=garde(A4);
    P.push('4 paliers : '+JSON.stringify(d4)+' '+JSON.stringify(s4));
    att(d4.apres===1&&d4.fins===2&&coupeAZ(A4,15)>100&&coupeAZ(A4,ZB)>100,'4 : un tour par palier, à 15 puis à 10 ('+d4.fins+', '+coupeAZ(A4,15).toFixed(0)+', '+coupeAZ(A4,ZB).toFixed(0)+')');
    att(s4.parois===0&&s4.reste<coins(4)+3&&s4.rapide===0&&g4.n===0&&g4.nr===0,'4 : poche finie, pièce intacte ('+JSON.stringify(s4)+', '+g4.n+')');
    {// toutes les boucles avant la finition
      let dernArc=-1,premFin=-1;A4.forEach(function(m,i){if(m.arc&&m.arc.troch)dernArc=i;});
      for(let i=1;i<A4.length&&premFin<0;i++)if(Math.abs(A4[i].z-15)<1e-6&&!A4[i].r)premFin=i;
      att(premFin>dernArc,'4 : toutes les boucles d’abord, la finition ensuite ('+dernArc+' < '+premFin+')');}
    // ---- 5. autre fraise (Ø6) : boucles seules, puis finition seule
    const cfg5={trFond:0.1};
    const E5=run(cfg5,{finAutre:true}),dE=E5.diag||{},sE=sim([[E5,4]]);
    P.push('5 boucles : '+JSON.stringify(dE)+' '+JSON.stringify(sE));
    att(dE.apres===1&&!dE.fins&&!dE.fonds&&dE.loops>50,'5 : opération des boucles : aucune finition ('+JSON.stringify({fins:dE.fins,fonds:dE.fonds,loops:dE.loops})+')');
    att(Math.abs(sE.milieu-(ZB+0.1))<1e-6&&sE.parois>20,'5 : les boucles laissent le fond (0,1) et les parois (0,2) ('+JSON.stringify(sE)+')');
    const F5=run(cfg5,{finSeul:true,eb:{D:8,radial:0,pas:0.8,fin:0.2}},6),dF=F5.diag||{},gF=garde(F5,6);
    const s5=sim([[E5,4],[F5,3,0.1]]);
    P.push('5 finition Ø6 : '+JSON.stringify(dF)+' '+JSON.stringify(s5));
    att(dF.finSeul===1&&!dF.loops&&!dF.helix&&dF.fonds>=2&&dF.fins>=1&&!F5.some(function(m){return m.arc&&m.arc.troch;}),'5 : opération liée : la finition seule, aucune boucle ('+JSON.stringify({loops:dF.loops,helix:dF.helix,fonds:dF.fonds,fins:dF.fins})+')');
    att(Math.abs(s5.milieu-ZB)<1e-6&&s5.parois===0&&s5.reste<coins(3)+3,'5 : poche finie par la fraise Ø6, qui va dans les coins ('+JSON.stringify(s5)+' pour '+coins(3).toFixed(1)+')');
    att(s5.plongee===0&&s5.rapide===0&&s5.priseFond===0,'5 : ni plongée droite, ni rapide dans la matière, fond repris en pellicule ('+JSON.stringify({pl:s5.plongee,ra:s5.rapide,pf:s5.priseFond})+')');
    att(gF.n===0&&gF.nr===0,'5 : aucune coupe dans la pièce ('+gF.n+', '+gF.nr+', '+gF.d.toFixed(3)+')');
    // finition seule d'une fraise PLUS GROSSE (Ø10) : elle reste intacte aussi
    const G5=run(cfg5,{finSeul:true,eb:{D:8,radial:0,pas:0.8,fin:0.2}},10),gG=garde(G5,10),sG=sim([[E5,4],[G5,5,0.1]]);
    att(gG.n===0&&gG.nr===0&&sG.rapide===0&&sG.plongee===0&&sG.parois===0,'5 : finition par une fraise plus grosse : pièce intacte, parois faites ('+JSON.stringify(sG)+', '+gG.n+')');
    // ---- 5b. rainure large qui traverse le brut, haute de 20 (deux niveaux de boucles), fond à finir, 2 paliers :
    //      le fond est repris jusqu'aux bords du brut, la fraise entre par le vide
    {const S2=cut(box(0,0,0,80,40,20),box(-1,5,0.5,81,35,21)),M2=tess(S2);
      const mv=faoGenTroch(M2,{toolD:D,secu:30,ztop:20,zbot:0.5,radial:0,axial:0,loop:[[0,5],[80,5],[80,35],[0,35]],side:'center',extra:0,frame:null,
        shapes:[S2],stockBox:stock,cfg:faoTrCfg({trFond:0.2,trFinPal:2},D,19.5)}),dd=mv.diag||{};
      const gg=faoGardePiece(mv,M2,{D:D,kind:'flat',tol:0.01,secu:30});
      // simulation en hauteur, bornée à la rainure
      const H=new Float32Array(nx*ny).fill(20);let rapide=0,p=null;
      const sous=function(x,y,ray){const n=Math.ceil(ray/g)+1,ci=Math.floor((x-X0)/g),cj=Math.floor((y-Y0)/g);let hi=-100;
        for(let j=cj-n;j<=cj+n;j++){if(j<0||j>=ny)continue;const dy=Y0+(j+0.5)*g-y;for(let i=ci-n;i<=ci+n;i++){if(i<0||i>=nx)continue;
          const x2=X0+(i+0.5)*g,dx=x2-x;if(x2<0||x2>80)continue;if(dx*dx+dy*dy<=ray*ray&&H[j*nx+i]>hi)hi=H[j*nx+i];}}
        return hi;};
      mv.forEach(function(m){if(!p){p=m;return;}
        const L=Math.hypot(m.x-p.x,m.y-p.y),n=Math.max(1,Math.ceil(Math.max(L,Math.abs(m.z-p.z))/0.2));
        for(let k=1;k<=n;k++){let x=p.x+(m.x-p.x)*k/n,y=p.y+(m.y-p.y)*k/n;const z=p.z+(m.z-p.z)*k/n;
          if(m.arc){const cx=p.x+m.arc.i,cy=p.y+m.arc.j,rr=Math.hypot(p.x-cx,p.y-cy);let a0=Math.atan2(p.y-cy,p.x-cx),a1=Math.atan2(m.y-cy,m.x-cx);
            if(m.arc.cw){while(a1>=a0-1e-9)a1-=2*Math.PI;}else{while(a1<=a0+1e-9)a1+=2*Math.PI;}const t=a0+(a1-a0)*k/n;x=cx+rr*Math.cos(t);y=cy+rr*Math.sin(t);}
          if(m.r){if(sous(x,y,3.6)>z+0.02)rapide++;}
          else{const nn=Math.ceil(4/g)+1,ci=Math.floor((x-X0)/g),cj=Math.floor((y-Y0)/g);
            for(let j=cj-nn;j<=cj+nn;j++){if(j<0||j>=ny)continue;const dy=Y0+(j+0.5)*g-y;for(let i=ci-nn;i<=ci+nn;i++){if(i<0||i>=nx)continue;
              const dx=X0+(i+0.5)*g-x;if(dx*dx+dy*dy<=16&&H[j*nx+i]>z)H[j*nx+i]=z;}}}}
        p=m;});
      let left=0;for(let j=0;j<ny;j++){const y=Y0+(j+0.5)*g;for(let i=0;i<nx;i++){const x=X0+(i+0.5)*g;if(x>0&&x<80&&y>5&&y<35&&H[j*nx+i]>0.52)left++;}}
      P.push('5b rainure traversante, fond + 2 paliers : '+JSON.stringify(dd)+' reste '+(left*g*g).toFixed(1)+' rapide '+rapide);
      att(dd.levels===2&&Math.abs(dd.zs[1]-0.7)<1e-6&&dd.fonds>=2&&dd.fins>=4&&dd.helix===0,'5b : deux niveaux de boucles jusqu’à 0,2 du fond, fond en tours, 2 paliers × 2 parois ('+JSON.stringify({zs:dd.zs,fonds:dd.fonds,fins:dd.fins,helix:dd.helix})+')');
      att(left*g*g<1&&rapide===0&&gg.n===0&&gg.nr===0,'5b : rainure finie d’un bord du brut à l’autre, pièce intacte ('+(left*g*g).toFixed(1)+' mm², '+rapide+', '+gg.n+', '+gg.nr+')');
    }
    // ---- 6. branchement
    const keepB=bodies,keepAM=faoActiveMesh;
    try{
      bodies=[{id:'b1',name:'Corps',shape:S,visible:true}];
      faoActiveMesh=function(){return {mesh:M,bodyKey:'t'};};
      const job=faoDefaultJob();job.tools=[{id:'T7',num:7,name:'Fraise D8',kind:'flat',d:8},{id:'T6',num:6,name:'Fraise D6',kind:'flat',d:6},{id:'T12',num:12,name:'Fraise D12',kind:'flat',d:12}];
      job.stock={x0:0,y0:0,z0:0,x1:80,y1:40,z1:20};
      const root=faoRoot();root.setups=[job];root.activeSetupId=job.id;
      const op=faoOpDefaults('troch');op.id='tr1';op.toolId='T7';op.ztop=20;op.zbot=ZB;
      op.limit={mode:'chain',side:'center',extra:0,loop:LOOP,nEdges:4};
      job.ops=[op];
      faoFinSync(job);
      att(job.ops.length===1&&!faoTrochFinAutre(op),'6 : sans fraise de finition : une seule opération');
      const k0=JSON.stringify(faoOpSig(op));
      op.finTool='T6';faoFinSync(job);
      const C=job.ops[1];
      att(job.ops.length===2&&C&&C.finDe==='tr1'&&C.type==='troch'&&C.toolId==='T6'&&faoFinLiee(C)&&faoFinPere(op),'6 : fraise de finition : opération liée juste après ('+JSON.stringify(job.ops.map(function(o){return [o.id,o.finDe,o.toolId];}))+')');
      att(JSON.stringify(faoOpSig(op))!==k0,'6 : le parcours des boucles change quand la finition part dans l’opération liée');
      att(faoOpShortLabel(C)==='Finition du trochoïdal'&&/^Finition du trochoïdal /.test(faoTrochLabel(C))&&/^Trochoïdal /.test(faoTrochLabel(op)),'6 : libellés ('+faoOpShortLabel(C)+' / '+faoTrochLabel(C)+')');
      op.trFond=0.1;op.trFinN=2;faoFinSync(job);
      att(job.ops[1]===C&&C.trFond===0.1&&C.trFinN===2,'6 : les réglages du Trochoïdal sont recopiés dans l’opération liée');
      const mvP=faoOpMoves(op,job),mvC=faoOpMoves(C,job);
      const sJ=sim([[mvP,4],[mvC,3,0.1]]);
      P.push('6 posage : '+JSON.stringify(op.geoDiag)+' '+JSON.stringify(C.geoDiag)+' '+JSON.stringify(sJ));
      att(op.geoDiag&&!op.geoDiag.fins&&!op.geoDiag.fonds&&C.geoDiag&&C.geoDiag.finSeul===1&&C.geoDiag.fonds>=2&&C.geoDiag.fins>=2,'6 : boucles dans l’une, finition dans l’autre');
      att(Math.abs(sJ.milieu-ZB)<1e-6&&sJ.parois===0&&sJ.rapide===0&&sJ.plongee===0,'6 : les deux opérations à la suite finissent la poche ('+JSON.stringify(sJ)+')');
      // clé de l'opération liée : dépend de la fraise des boucles
      const e1=JSON.stringify(faoTrochEb(C,job));op.toolId='T12';faoFinSync(job);
      att(JSON.stringify(faoTrochEb(job.ops[1],job))!==e1&&faoTrochEb(job.ops[1],job).D===12,'6 : la finition suit la fraise des boucles ('+e1+' -> '+JSON.stringify(faoTrochEb(job.ops[1],job))+')');
      op.toolId='T7';faoFinSync(job);
      // même fraise choisie, ou plus rien à finir : l'opération liée s'en va
      op.finTool='T7';faoFinSync(job);
      att(job.ops.length===1&&!('finTool' in op),'6 : fraise de finition = fraise des boucles : pas d’opération liée');
      op.finTool='T6';faoFinSync(job);att(job.ops.length===2,'6 : (remise)');
      op.trFinition=false;delete op.trFond;faoFinSync(job);
      att(job.ops.length===1,'6 : ni parois ni fond à finir : pas d’opération liée ('+job.ops.length+')');
      delete op.trFinition;faoFinSync(job);att(job.ops.length===2,'6 : (remise 2)');
      // nettoyage des réglages
      const sOp=Object.assign({},op,{trFinN:1,trFinPal:0,trFond:-1,trFondPas:'x'});
      const j2=faoDefaultJob();j2.tools=job.tools;j2.ops=[sOp];faoSanitiseOps(j2);
      att(!('trFinN' in sOp)&&!('trFinPal' in sOp)&&!('trFond' in sOp)&&!('trFondPas' in sOp),'6 : nettoyage : '+JSON.stringify([sOp.trFinN,sOp.trFinPal,sOp.trFond,sOp.trFondPas]));
      // fiche : un onglet Finition, avec la fraise de finition
      const texte=function(e){let s=String(e.textContent||'');(e.children||[]).forEach(function(c){s+=' '+texte(c);});return s;};
      const d=document.createElement('div');faoTrochRows(d,job,op);
      const titres=(d.children||[]).filter(function(c){return c.className==='fao-h';}).map(function(c){return c.textContent;});
      att(titres.indexOf('Finition (mm)')>=0&&faoTabOf('Finition (mm)')==='Finition','6 : la fiche a une section Finition, rangée dans l’onglet Finition ('+JSON.stringify(titres)+')');
      const tx=texte(d);
      att(/Fraise de finition/.test(tx)&&/l’ébauche laisse 0,2/.test(tx)&&/Paliers en Z/.test(tx)&&/Parois/.test(tx)&&/Fond/.test(tx),'6 : la fiche propose passes, paliers, épaisseur laissée et fraise de finition');
    }finally{bodies=keepB;faoActiveMesh=keepAM;}
    return {P,ATT};
  })()`,ctx);
  out.P.forEach(function(l){console.log(l);});
  if(out.ATT.length){out.ATT.forEach(function(m){console.log('ECHEC — '+m);});process.exit(1);}
  console.log('TOUT EST CONFORME');
})().catch(e=>{console.log('ERREUR '+e.stack);process.exit(1);});
