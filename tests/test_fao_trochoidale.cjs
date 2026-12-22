// FAO — V1.6.34 : opération « Trochoïdal » (Fred, 07/12 : « FAO : vrai trochoïdal … Voilà ce que je recherche
// dans une opération dédiée » ; « Poches et rainures » ; « Il faut ajouter le brut restant pour que les autres
// opérations voient ce qu'il reste à faire »).
// La matière est simulée à part (carte au pas de 0,15 mm, fraise promenée le long du parcours) :
//  1. rainure fermée 60 × 12, fond 10, fraise Ø8 : une hélice, puis des boucles (arcs G3 complets à la cote du
//     fond, pleine profondeur) ; avant CHAQUE boucle, tout ce qui est à plus d'un pas du bord de la boucle est
//     déjà vidé (la fraise ne mord jamais plus que le pas) ; aucune coupe dans la pièce ; il ne reste que les
//     quatre coins que le rayon de la fraise ne peut pas faire ;
//  2. même rainure ouverte au bord du brut : entrée par l'extérieur, aucune hélice ;
//  2b. rainure ouverte des deux côtés opposés : une seule entrée par l’extérieur, un trait jusqu’à l’autre bord ;
//      entrée par le côté : uniquement des passes en fond de cuve, aucun cercle (V1.6.35) ;
//  3. poche large 50 × 30 : plusieurs traits de boucles, même règle, tout est vidé ;
//  4. branchement : bouton, défauts, nettoyage, libellé, fiche, zone, hauteurs ;
//  5. brut restant : l'opération placée après voit la rainure déjà vidée, et un Trochoïdal en « brut restant »
//     placé après un premier ne refait pas ce qui est fait.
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
    const D=8,r=4,ZB=10,pas=0.8,pasX=faoTrCfg({},8,10).pasMaxi; // (V1.6.36 : prise maxi, côté extérieur d'un virage)
    // ---- simulation de la matière : carte du brut (1 = matière au-dessus du fond), fraise promenée
    const g=0.15,X0=-12,Y0=-12,nx=Math.ceil(104/g),ny=Math.ceil(64/g);
    // cercles complets (4 quarts de même rayon) d'un parcours : [indice, x, y, rayon]
    const cercles=function(mv){const C4=[];for(let i=1;i+3<mv.length;i++){const a=mv[i],b=mv[i+1],d=mv[i+3];
      if(a.arc&&a.arc.troch&&b.arc&&d.arc&&d.arc.troch&&!(mv[i-1].arc&&mv[i-1].arc.troch)){const r1=Math.hypot(a.arc.i,a.arc.j),r2=Math.hypot(b.arc.i,b.arc.j),r4=Math.hypot(d.arc.i,d.arc.j);
        if(Math.abs(r1-r2)<0.01&&Math.abs(r1-r4)<0.01)C4.push([i,+mv[i-1].x.toFixed(1),+mv[i-1].y.toFixed(1),+r1.toFixed(2)]);}}return C4;};
    const sim=function(mv,rect,check){
      // rect : [x0,y0,x1,y1] de la poche (seule matière suivie : celle de la poche, au-dessus du fond)
      const S=new Uint8Array(nx*ny);
      for(let j=0;j<ny;j++){const y=Y0+(j+0.5)*g;for(let i=0;i<nx;i++){const x=X0+(i+0.5)*g;
        if(x>stock.x0&&x<stock.x1&&y>stock.y0&&y<stock.y1)S[j*nx+i]=1;}}
      const stamp=function(x,y){const n=Math.ceil(r/g)+1,ci=Math.floor((x-X0)/g),cj=Math.floor((y-Y0)/g);
        for(let j=cj-n;j<=cj+n;j++){if(j<0||j>=ny)continue;const dy=Y0+(j+0.5)*g-y;for(let i=ci-n;i<=ci+n;i++){if(i<0||i>=nx)continue;
          const dx=X0+(i+0.5)*g-x;if(dx*dx+dy*dy<=r*r)S[j*nx+i]=0;}}};
      // matière à moins de « ray » du point (x, y) ? -> distance de la plus proche, sinon 1e9
      const nearMat=function(x,y,ray){const n=Math.ceil(ray/g)+1,ci=Math.floor((x-X0)/g),cj=Math.floor((y-Y0)/g);let best=1e9;
        for(let j=cj-n;j<=cj+n;j++){if(j<0||j>=ny)continue;const dy=Y0+(j+0.5)*g-y;for(let i=ci-n;i<=ci+n;i++){if(i<0||i>=nx)continue;
          if(!S[j*nx+i])continue;const dx=X0+(i+0.5)*g-x,d=Math.hypot(dx,dy);if(d<best)best=d;}}
        return best;};
      const R={loops:0,pire:0,bas:0,rayonFaux:0,zFaux:0,plongee:0,ray:0,rayPire:0,vide:0,videPire:0};
      let p=null;
      for(let q=0;q<mv.length;q++){const m=mv[q];
        if(!p){p=m;continue;}
        const coupe=!m.r&&Math.min(p.z,m.z)<stock.z1-1e-6;
        if(m.arc&&m.arc.troch){
          const cx=p.x+m.arc.i,cy=p.y+m.arc.j,r0=Math.hypot(p.x-cx,p.y-cy),r1=Math.hypot(m.x-cx,m.y-cy);
          if(Math.abs(r0-r1)>2e-3)R.rayonFaux++;
          if(Math.abs(m.z-ZB)>1e-6||Math.abs(p.z-ZB)>1e-6)R.zFaux++;
          // prise mesurée, quelle que soit la forme de la passe : devant chaque point de l'arc (vers l'extérieur
          // de l'arc), la matière ne commence pas à plus d'un pas sous le bord de la fraise
          if(check){let a0=Math.atan2(p.y-cy,p.x-cx),a1=Math.atan2(m.y-cy,m.x-cx);
            if(m.arc.cw){while(a1>=a0-1e-9)a1-=2*Math.PI;}else{while(a1<=a0+1e-9)a1+=2*Math.PI;}
            const na=Math.max(1,Math.ceil(Math.abs(a1-a0)*r0/0.5)),lim=r-pasX-0.45;let worst=0;
            for(let k=0;k<=na;k++){const a=a0+(a1-a0)*k/na,ux=Math.cos(a),uy=Math.sin(a),x=cx+r0*ux,y=cy+r0*uy;
              for(let s=0;s<=lim;s+=0.15){const i=Math.floor((x+s*ux-X0)/g),j=Math.floor((y+s*uy-Y0)/g);
                if(i>=0&&j>=0&&i<nx&&j<ny&&S[j*nx+i]){if(lim-s>worst)worst=lim-s;break;}}}
            if(worst>0){R.ray++;if(worst>R.rayPire){R.rayPire=worst;R.rayAt=[q,+cx.toFixed(2),+cy.toFixed(2),+r0.toFixed(2)];}}}
          // premier quart d'une boucle : règle de prise (tout ce qui est à plus d'un pas du bord est vidé)
          const prev=mv[q-1];
          if(!(prev.arc&&prev.arc.troch)){R.loops++;
            if(check){const lim=r0-pas+r-0.45; // 0,45 : maille de la carte + maille du plan des boucles
              if(lim>0){const d=nearMat(cx,cy,lim);if(d<lim){R.bas++;if(lim-d>R.pire)R.pire=lim-d;}}}}
        }
        // V1.35.1 : retour « dans le vide » (liaison, coupe ou rapide G0) — la fraise ne doit rien y enlever :
        // matière sous le disque de la fraise, au-delà de la précision des cartes (0,25 mm)
        if(!m.r&&!m.arc&&(m.g0||m.lk||m.tr)){
          const L=Math.hypot(m.x-p.x,m.y-p.y),n=Math.max(1,Math.ceil(L/0.2));let pire=0,px=0,py=0;
          for(let k=0;k<=n;k++){const x=p.x+(m.x-p.x)*k/n,y=p.y+(m.y-p.y)*k/n,d=nearMat(x,y,r);
            if(d<r&&r-d>pire){pire=r-d;px=x;py=y;}}
          if(pire>0.25){R.vide++;if(pire>R.videPire){R.videPire=+pire.toFixed(2);R.videAt=[q,+px.toFixed(2),+py.toFixed(2)];}}
        }
        // descente verticale en avance dans la matière ?
        if(coupe&&Math.hypot(m.x-p.x,m.y-p.y)<1e-6&&m.z<p.z-1e-6){if(nearMat(m.x,m.y,r-0.3)<r-0.3)R.plongee++;}
        if(coupe&&Math.min(p.z,m.z)<ZB+5){ // sous le dessus : la fraise enlève
          const pts=[];
          if(m.arc){const cx=p.x+m.arc.i,cy=p.y+m.arc.j,rr=Math.hypot(p.x-cx,p.y-cy);let a0=Math.atan2(p.y-cy,p.x-cx),a1=Math.atan2(m.y-cy,m.x-cx);
            if(m.arc.cw){while(a1>=a0-1e-9)a1-=2*Math.PI;}else{while(a1<=a0+1e-9)a1+=2*Math.PI;}
            const n=Math.max(2,Math.ceil(Math.abs(a1-a0)*rr/0.2));for(let k=1;k<=n;k++){const a=a0+(a1-a0)*k/n;pts.push([cx+rr*Math.cos(a),cy+rr*Math.sin(a)]);}}
          else{const L=Math.hypot(m.x-p.x,m.y-p.y),n=Math.max(1,Math.ceil(L/0.2));for(let k=1;k<=n;k++)pts.push([p.x+(m.x-p.x)*k/n,p.y+(m.y-p.y)*k/n]);}
          pts.forEach(function(c){stamp(c[0],c[1]);});
        }
        p=m;
      }
      let left=0;
      for(let j=0;j<ny;j++){const y=Y0+(j+0.5)*g;for(let i=0;i<nx;i++){const x=X0+(i+0.5)*g;
        if(S[j*nx+i]&&x>rect[0]&&x<rect[2]&&y>rect[1]&&y<rect[3])left++;}}
      R.reste=left*g*g;
      return R;
    };
    const run=function(S,M,loop,cfg){return faoGenTroch(M,{toolD:D,secu:30,ztop:20,zbot:ZB,radial:0,axial:0,loop:loop,side:'center',extra:0,frame:null,
      shapes:[S],stockBox:stock,cfg:faoTrCfg(cfg||{},D,10)});};
    const entrees=function(mv){const o=[];for(let i=1;i<mv.length;i++)if(mv[i].ent&&!mv[i-1].ent)o.push(mv[i]);return o;};
    const coins=4*(r*r-Math.PI*r*r/4); // ce que le rayon de la fraise laisse dans 4 coins vifs
    // ---- 1. rainure fermée 60 × 12
    const SF=cut(box(0,0,0,80,40,20),box(10,14,ZB,70,26,21)),MF=tess(SF);
    const A=run(SF,MF,[[10,14],[70,14],[70,26],[10,26]]),dA=A.diag||{};
    P.push('rainure fermée : '+JSON.stringify(dA));
    att(dA.levels===1&&dA.zs[0]===ZB,'1 : une seule passe, à pleine profondeur ('+JSON.stringify(dA.zs)+')');
    att(dA.helix===1&&!dA.hors,'1 : rainure fermée : une hélice ('+dA.helix+'), pas d’entrée extérieure ('+dA.hors+')');
    att(dA.loops>40,'1 : des boucles ('+dA.loops+')');
    att(A.every(function(m){return !m.arc||!m.arc.troch||m.arc.cw===false;}),'1 : boucles en G3 (avalant)');
    const sA=sim(A,[10,14,70,26],true);
    P.push('  simulation : '+JSON.stringify(sA));
    att(sA.loops===dA.loops,'1 : chaque boucle = 4 quarts de cercle ('+sA.loops+' / '+dA.loops+')');
    att(sA.rayonFaux===0&&sA.zFaux===0,'1 : arcs exacts, à la cote du fond ('+sA.rayonFaux+', '+sA.zFaux+')');
    att(sA.bas===0,'1 : la fraise ne mord jamais plus que le pas ('+sA.bas+' boucle(s) en défaut, pire '+sA.pire.toFixed(2)+' mm)');
    att(sA.plongee===0,'1 : aucune descente droite dans la matière ('+sA.plongee+')');
    att(sA.reste<coins+3,'1 : il ne reste que les coins ('+sA.reste.toFixed(1)+' mm² pour '+coins.toFixed(1)+')');
    const gA=faoGardePiece(A,MF,{D:D,kind:'flat',tol:0.01,secu:30});
    att(gA.n===0&&gA.nr===0,'1 : aucune coupe dans la pièce ('+gA.n+', '+gA.nr+', '+gA.d.toFixed(3)+')');
    att(dA.fins>=1,'1 : un tour de finition le long des parois ('+dA.fins+')');
    // sans finition : les boucles vont à la cote, la pièce n'est pas entamée
    const A2=run(SF,MF,[[10,14],[70,14],[70,26],[10,26]],{trFinition:false}),g2=faoGardePiece(A2,MF,{D:D,kind:'flat',tol:0.01,secu:30});
    att(!A2.diag.fins&&A2.diag.loops>40&&g2.n===0&&g2.nr===0,'1 : sans finition : boucles seules, pièce intacte ('+JSON.stringify({fins:A2.diag.fins,loops:A2.diag.loops,n:g2.n})+')');
    // en opposition : boucles en G2
    const A3=run(SF,MF,[[10,14],[70,14],[70,26],[10,26]],{sens:'opp'});
    att(A3.some(function(m){return m.arc&&m.arc.troch;})&&A3.every(function(m){return !m.arc||!m.arc.troch||m.arc.cw===true;}),'1 : opposition : boucles en G2');
    // ---- 2. rainure ouverte au bord du brut
    const SO=cut(box(0,0,0,80,40,20),box(10,14,ZB,81,26,21)),MO=tess(SO);
    const B=run(SO,MO,[[10,14],[80,14],[80,26],[10,26]]),dB=B.diag||{},eB=entrees(B);
    P.push('rainure ouverte : '+JSON.stringify(dB));
    att(!cercles(B).length&&dB.cuves===dB.loops,'2 : entrée par le côté : uniquement des fonds de cuve ('+dB.cuves+' / '+dB.loops+', cercles '+JSON.stringify(cercles(B))+')');
    att(dB.helix===0&&dB.hors>=1,'2 : rainure ouverte : entrée par l’extérieur ('+dB.hors+'), aucune hélice ('+dB.helix+')');
    att(eB.length&&eB[0].x>=80+r,'2 : la 1re descente est hors du brut (x '+(eB[0]&&eB[0].x)+')');
    const sB=sim(B,[10,14,80,26],true);
    P.push('  simulation : '+JSON.stringify(sB));
    att(sB.bas===0&&sB.plongee===0,'2 : prise ≤ pas, aucune plongée ('+sB.bas+', pire '+sB.pire.toFixed(2)+', '+sB.plongee+')');
    att(sB.reste<coins/2+3,'2 : il ne reste que les deux coins du fond ('+sB.reste.toFixed(1)+' mm²)');
    const gB=faoGardePiece(B,MO,{D:D,kind:'flat',tol:0.01,secu:30});
    att(gB.n===0&&gB.nr===0,'2 : aucune coupe dans la pièce ('+gB.n+', '+gB.nr+')');
    // ---- 2b. rainure ouverte des deux côtés opposés (elle traverse le brut de part en part)
    const ST=cut(box(0,0,0,80,40,20),box(-1,14,ZB,81,26,21)),MT=tess(ST);
    const T=run(ST,MT,[[0,14],[80,14],[80,26],[0,26]]),dT=T.diag||{},eT=entrees(T);
    P.push('rainure traversante : '+JSON.stringify(dT));
    // V1.6.35 (Fred : « si pas d'entrée en pleine matière, tous les parcours "fond de cuve" sont des fonds de cuve »)
    att(!cercles(T).length&&dT.cuves===dT.loops,'2b : entrée par le côté : uniquement des fonds de cuve ('+dT.cuves+' / '+dT.loops+', cercles '+JSON.stringify(cercles(T))+')');
    att(dT.helix===0&&dT.hors===1&&!dT.lifts,'2b : traversante : une seule entrée, par l’extérieur, aucune hélice ni remontée ('+JSON.stringify({hors:dT.hors,helix:dT.helix,lifts:dT.lifts})+')');
    att(eT.length&&(eT[0].x>=80+r||eT[0].x<=-r),'2b : la descente est hors du brut (x '+(eT[0]&&eT[0].x)+')');
    const sT=sim(T,[0,14,80,26],true);
    P.push('  simulation : '+JSON.stringify(sT));
    att(sT.bas===0&&sT.plongee===0,'2b : prise ≤ pas, aucune plongée ('+sT.bas+', pire '+sT.pire.toFixed(2)+', '+sT.plongee+')');
    att(sT.reste<3,'2b : la rainure est vidée d’un bout à l’autre ('+sT.reste.toFixed(1)+' mm²)');
    const gT=faoGardePiece(T,MT,{D:D,kind:'flat',tol:0.01,secu:30});
    att(gT.n===0&&gT.nr===0,'2b : aucune coupe dans la pièce ('+gT.n+', '+gT.nr+')');
    // ---- 3. poche large 50 × 30
    const SL=cut(box(0,0,0,80,40,20),box(15,5,ZB,65,35,21)),ML=tess(SL);
    const Cc=run(SL,ML,[[15,5],[65,5],[65,35],[15,35]],{trForme:'boucles'}),dC=Cc.diag||{};
    P.push('poche large : '+JSON.stringify(dC));
    att(dC.helix===1&&dC.runs>=3&&dC.loops>120,'3 : une hélice, plusieurs traits de boucles ('+JSON.stringify({helix:dC.helix,runs:dC.runs,loops:dC.loops})+')');
    const sC=sim(Cc,[15,5,65,35],true);
    P.push('  simulation : '+JSON.stringify(sC));
    att(sC.bas===0&&sC.plongee===0,'3 : prise ≤ pas, aucune plongée ('+sC.bas+', pire '+sC.pire.toFixed(2)+', '+sC.plongee+')');
    att(sC.reste<coins+3,'3 : tout est vidé, sauf les coins ('+sC.reste.toFixed(1)+' mm²)');
    const gC=faoGardePiece(Cc,ML,{D:D,kind:'flat',tol:0.01,secu:30});
    att(gC.n===0&&gC.nr===0,'3 : aucune coupe dans la pièce ('+gC.n+', '+gC.nr+')');
    att(dC.lifts<=3,'3 : presque aucune remontée ('+dC.lifts+')');
    att(sA.ray===0&&sB.ray===0&&sT.ray===0&&sC.ray===0,'1 à 3 : prise mesurée devant chaque arc ≤ pas ('+[sA.ray,sB.ray,sT.ray,sC.ray].join(', ')+')');
    // ---- 3b. même poche en GRANDS CERCLES (d'une paroi à l'autre) et en FOND DE CUVE (valeur proposée)
    const rayon=function(mv){let m=0;for(let i=1;i<mv.length;i++){const a=mv[i].arc;if(a&&a.troch){const q=Math.hypot(a.i,a.j);if(q>m)m=q;}}return m;};
    const CG=run(SL,ML,[[15,5],[65,5],[65,35],[15,35]],{trForme:'cercles'}),dG=CG.diag||{},sG=sim(CG,[15,5,65,35],true);
    P.push('grands cercles : '+JSON.stringify(dG)+' '+JSON.stringify(sG));
    // V1.7.2 (Fred, 08/12 : « grands cercles qui partent d'un coté puis arrivent à l'autre. C'est la forme de l'outil qui
    // fait les 2 rayons d'entrée ») : un seul grand arc de paroi à paroi, sans les petits rayons du fond de cuve
    // passes : suites d'arcs entre deux lignes — fond de cuve = 4 arcs (petit, grand, grand, petit) ; grand arc seul = 2 moitiés égales
    const passes=function(mv){let un=0,trois=0,seq=[];
      const fin=function(){if(seq.length===2&&Math.abs(seq[0]-seq[1])<0.01)un++;
        if(seq.length===4&&Math.abs(seq[1]-seq[2])<0.01&&Math.abs(seq[0]-seq[3])<0.01&&seq[1]>1.5*seq[0])trois++;seq=[];};
      for(let i=1;i<mv.length;i++){const a=mv[i].arc;if(a&&a.troch)seq.push(Math.hypot(a.i,a.j));else fin();}fin();return {un:un,trois:trois};};
    const pG=passes(CG);
    att(dG.helix===1&&dG.cuves>=20&&pG.un>=dG.cuves*0.8&&pG.trois===0,'3b : grands cercles : un seul grand arc d’une paroi à l’autre, sans petits rayons ('+JSON.stringify(pG)+' sur '+dG.cuves+' passes)');
    att(sG.ray===0&&sG.plongee===0&&sG.reste<coins+3&&dG.lifts<=1,'3b : grands cercles : prise ≤ pas, tout vidé sauf les coins ('+JSON.stringify({ray:sG.ray,pire:sG.rayPire,reste:sG.reste,lifts:dG.lifts})+')');
    const gG=faoGardePiece(CG,ML,{D:D,kind:'flat',tol:0.01,secu:30});
    att(gG.n===0&&gG.nr===0,'3b : grands cercles : aucune coupe dans la pièce ('+gG.n+', '+gG.nr+')');
    const CV=run(SL,ML,[[15,5],[65,5],[65,35],[15,35]]),dV=CV.diag||{},sV=sim(CV,[15,5,65,35],true);
    // V1.7.4 (Fred, 08/12 : « on ne voit pas les mouvements en rapide, tout est bleu » ; « les 3 […] au choix de l'opérateur »,
    // « une couleur par type, du moins ceux qui n'existent pas encore ») : retours dans le vide étiquetés
    {const nb=function(mv,k){let n=0;mv.forEach(function(m){if(m[k])n++;});return n;};
      const RC=run(SL,ML,[[15,5],[65,5],[65,35],[15,35]],{trRetour:'coupe'}),RR=run(SL,ML,[[15,5],[65,5],[65,35],[15,35]],{trRetour:'rapide'});
      const q={liaison:[nb(CV,'lk'),nb(CV,'tr'),nb(CV,'g0')],coupe:[nb(RC,'lk'),nb(RC,'tr'),nb(RC,'g0')],rapide:[nb(RR,'lk'),nb(RR,'tr'),nb(RR,'g0')]};
      att(q.liaison[0]>=10&&!q.liaison[1]&&!q.liaison[2]&&q.coupe[1]===q.liaison[0]&&!q.coupe[0]&&!q.coupe[2]&&q.rapide[2]===q.liaison[0]&&!q.rapide[0]&&!q.rapide[1],
        '3c : retours dans le vide : avance de liaison (proposée), avance de coupe ou rapide ('+JSON.stringify(q)+')');
      att(CV.every(function(m){return !(m.lk||m.g0||m.tr)||(!m.r&&!m.arc&&Math.abs(m.z-ZB)<1e-6);}),'3c : les retours restent au fond, en ligne droite');
      const sp=faoSegSplit(CV),sr=faoSegSplit(RR);
      att(sp.lk.length/6===q.liaison[0]&&sr.rap.length>sp.rap.length&&!sr.lk.length,'3c : aperçu : retours à l’avance de liaison dans leur couleur, en rapide avec les rapides ('+(sp.lk.length/6)+', '+(sr.rap.length/6)+')');
      att(faoTrFLiaison({},null)>0&&faoTrFLiaison({trFLiaison:3500},null)===3500,'3c : avance de liaison proposée, ou saisie');}
    // V1.35.1 : un retour « dans le vide » ne traverse jamais un reste de matière. Les petits restes laissés exprès
    // (trop minces pour valoir un trait de plus) comptaient comme vidés : la fraise y passait à pleine profondeur,
    // en rapide ou à l'avance de liaison (jusqu'à 0,6 mm de matière sur ces poches).
    {const ST=cut(cut(box(0,0,0,80,40,20),box(10,14,ZB,70,26,21)),box(25,6,ZB,55,34,21)),MT2=tess(ST),
        LT=[[10,14],[25,14],[25,6],[55,6],[55,14],[70,14],[70,26],[55,26],[55,34],[25,34],[25,26],[10,26]],LP=[[15,5],[65,5],[65,35],[15,35]];
      [['poche 50 × 30, fond de cuve, retours en rapide',SL,ML,LP,{trRetour:'rapide'}],
       ['poche 50 × 30, grands cercles, retours en rapide',SL,ML,LP,{trForme:'cercles',trRetour:'rapide'}],
       ['rainure élargie en T, fond de cuve, retours à l’avance de liaison',ST,MT2,LT,{}],
       ['rainure élargie en T, grands cercles, retours en rapide',ST,MT2,LT,{trForme:'cercles',trRetour:'rapide'}]].forEach(function(c){
        const mv=run(c[1],c[2],c[3],c[4]),s=sim(mv,[0,0,80,40],false),dd=mv.diag||{};
        P.push('retours, '+c[0]+' : '+JSON.stringify({passes:dd.loops,traits:dd.runs,remontees:dd.lifts,auFond:dd.stay,dansMatiere:s.vide,pire:s.videPire,en:s.videAt||null}));
        att(dd.loops>40&&s.vide===0,'3f : '+c[0]+' : aucun retour dans la matière ('+s.vide+' retour(s), jusqu’à '+s.videPire+' mm, en '+JSON.stringify(s.videAt||null)+')');
      });}
    P.push('fond de cuve : '+JSON.stringify(dV)+' '+JSON.stringify(sV));
    att(dV.helix===1&&dV.cuves>=10,'3c : fond de cuve : des passes aplaties ('+dV.cuves+')');
    // une passe aplatie = petit rayon, grand rayon (en deux arcs), petit rayon : 2 rayons égaux aux bouts, un grand au milieu
    {let ok=0,nb=0;
      for(let i=1;i+3<CV.length;i++){const a=CV[i],b=CV[i+1],c=CV[i+2],d=CV[i+3];
        if(!(a.arc&&b.arc&&c.arc&&d.arc&&a.arc.troch&&d.arc.troch)||(CV[i-1].arc&&CV[i-1].arc.troch)||(CV[i+4]&&CV[i+4].arc&&CV[i+4].arc.troch))continue;
        const ra=Math.hypot(a.arc.i,a.arc.j),rb=Math.hypot(b.arc.i,b.arc.j),rc=Math.hypot(c.arc.i,c.arc.j),rd=Math.hypot(d.arc.i,d.arc.j);
        if(Math.abs(rb-rc)>0.01||rb<ra*1.5)continue;nb++;
        if(Math.abs(ra-rd)<0.01&&rb>3*ra)ok++;}
      att(nb>=10&&ok>=nb*0.5,'3c : fond de cuve : petit rayon, grand rayon, petit rayon ('+ok+' / '+nb+')');}
    att(sV.ray===0&&sV.plongee===0,'3c : fond de cuve : prise ≤ prise maxi, aucune plongée ('+JSON.stringify({ray:sV.ray,pire:sV.rayPire,pl:sV.plongee})+')');
    att(sV.reste<coins+3&&dV.lifts<=1,'3c : fond de cuve : tout est vidé sauf les coins ('+sV.reste.toFixed(1)+' mm², '+dV.lifts+' remontée(s))');
    const gV=faoGardePiece(CV,ML,{D:D,kind:'flat',tol:0.01,secu:30});
    att(gV.n===0&&gV.nr===0,'3c : fond de cuve : aucune coupe dans la pièce ('+gV.n+', '+gV.nr+')');
    // ---- 3d. rainure large qui traverse le brut, en fond de cuve : entrée par dehors, passes d'une paroi à l'autre
    const SW=cut(box(0,0,0,80,40,20),box(-1,5,ZB,81,35,21)),MW=tess(SW);
    const Wv=run(SW,MW,[[0,5],[80,5],[80,35],[0,35]]),dW=Wv.diag||{},sW=sim(Wv,[0,5,80,35],true);
    P.push('rainure large traversante : '+JSON.stringify(dW)+' '+JSON.stringify(sW));
    att(!cercles(Wv).length&&dW.cuves===dW.loops,'3d : rainure large, entrée par le côté : uniquement des fonds de cuve ('+dW.cuves+' / '+dW.loops+')');
    att(dW.helix===0&&dW.hors>=1&&dW.cuves>=30,'3d : rainure large : entrée par l’extérieur, passes aplaties ('+JSON.stringify({helix:dW.helix,hors:dW.hors,cuves:dW.cuves})+')');
    // ---- 3e. V1.6.36 (Fred, 07/12 : « suivre les courbes intérieures en tournant avec, tout en respectant les prises de
    //      passes qui pourront avoir un maximum, la valeur par défaut et un minimum ») : rainure en arc de cercle
    //      (anneau R45…65 centré sous le brut), ouverte aux deux bouts : les passes tournent avec elle
    {const cyl=function(x,y,z,rr,h){return new occt.BRepPrimAPI_MakeCylinder_3(new occt.gp_Ax2_3(new occt.gp_Pnt_3(x,y,z),new occt.gp_Dir_4(0,0,1)),rr,h).Shape();};
      const SA=cut(box(0,0,0,80,40,20),cut(cyl(40,-40,ZB,65,11),cyl(40,-40,ZB,45,11))),MA=tess(SA);
      const LA=[];for(let a=10;a<=170;a+=2){const t=a*Math.PI/180;LA.push([40+65*Math.cos(t),-40+65*Math.sin(t)]);}
      for(let a=170;a>=10;a-=2){const t=a*Math.PI/180;LA.push([40+45*Math.cos(t),-40+45*Math.sin(t)]);}
      const Ar=run(SA,MA,LA),dR=Ar.diag||{},sR=sim(Ar,[0,0,80,40],true);
      P.push('rainure en arc : '+JSON.stringify(dR)+' '+JSON.stringify({ray:sR.ray,pire:sR.rayPire,pl:sR.plongee}));
      att(!cercles(Ar).length&&dR.cuves===dR.loops&&dR.cuves>=20,'3e : rainure en arc : uniquement des fonds de cuve ('+dR.cuves+' / '+dR.loops+')');
      att(dR.runs<=2&&dR.lifts===0,'3e : rainure en arc : un trait (plus le coin d’entrée), sans remontée ('+dR.runs+', '+dR.lifts+')');
      att(sR.ray===0&&sR.plongee===0,'3e : rainure en arc : prise ≤ prise maxi, aucune plongée ('+JSON.stringify({ray:sR.ray,pire:sR.rayPire,pl:sR.plongee})+')');
      const gR=faoGardePiece(Ar,MA,{D:D,kind:'flat',tol:0.01,secu:30});
      att(gR.n===0&&gR.nr===0,'3e : rainure en arc : aucune coupe dans la pièce ('+gR.n+', '+gR.nr+')');
      // les passes tournent : le retour de chaque passe (trait droit d'une paroi à l'autre, juste après ses arcs) suit le
      // rayon de l'anneau — dans le brut (dehors, la rainure n'a pas de parois : l'entrée se cale en quelques passes)
      let ecart=0,nRet=0;for(let i=2;i<Ar.length;i++){const a=Ar[i-1],b=Ar[i];if(b.r||b.arc||a.r||!(a.arc&&a.arc.troch)||Math.abs(b.z-ZB)>1e-6)continue;
        const L=Math.hypot(b.x-a.x,b.y-a.y);if(L<6)continue;const mx=(a.x+b.x)/2-40,my=(a.y+b.y)/2+40,ml=Math.hypot(mx,my);
        if(Math.min(a.y,b.y)<6||Math.max(a.x,b.x)>74||Math.min(a.x,b.x)<6)continue; // bien dans le brut
        const c=Math.abs(((b.x-a.x)*mx+(b.y-a.y)*my)/(L*ml));nRet++;ecart=Math.max(ecart,Math.acos(Math.min(1,c))*180/Math.PI);}
      att(nRet>=10&&ecart<15,'3e : rainure en arc : chaque passe va d’une paroi à l’autre en travers de la rainure ('+nRet+' passes, écart au rayon '+ecart.toFixed(1)+'°)');
      // réglages : prise mini et maxi
      const Cr=faoTrCfg({},8,10),Cs=faoTrCfg({trPasMax:2,trPasMin:0.1},8,10);
      att(Cr.pasMaxi===1.2&&Cr.pasMini===0.24&&Cs.pasMaxi===2&&Cs.pasMini===0.1,'3e : prises mini / maxi proposées et réglables ('+JSON.stringify([Cr.pasMini,Cr.pasMaxi,Cs.pasMini,Cs.pasMaxi])+')');
    }
    att(sW.ray===0&&sW.plongee===0&&sW.reste<3&&dW.lifts<=1,'3d : rainure large : prise ≤ prise maxi, vidée d’un bout à l’autre ('+JSON.stringify({ray:sW.ray,pire:sW.rayPire,reste:sW.reste,lifts:dW.lifts})+')');
    const gW=faoGardePiece(Wv,MW,{D:D,kind:'flat',tol:0.01,secu:30});
    att(gW.n===0&&gW.nr===0,'3d : rainure large : aucune coupe dans la pièce ('+gW.n+', '+gW.nr+')');
    // ---- 4. branchement
    const job=faoDefaultJob();job.tools=[{id:'T1',num:1,name:'Fraise D10',kind:'flat',d:10},{id:'T7',num:7,name:'Fraise D8',kind:'flat',d:8},{id:'T9',num:9,name:'Fraise D4',kind:'flat',d:4}];
    job.stock={x0:0,y0:0,z0:0,x1:80,y1:40,z1:20};
    const root=faoRoot();root.setups=[job];root.activeSetupId=job.id;
    const op=faoOpDefaults('troch');
    att(op&&op.type==='troch'&&op.toolId==='T7'&&op.limit.mode==='chain'&&op.limit.side==='center'&&op.sens==='avalant','défauts : fraise Ø8 de la liste, zone = chaîne d’arêtes ('+JSON.stringify(op)+')');
    const spec=faoAddOpsSpec();
    att(spec.some(function(a){return a[0]==='troch'&&a[1]==='+ Trochoïdal';}),'bouton « + Trochoïdal »');
    att(faoMeshOp(op)&&faoZoneDone(op)&&faoHtsOps(op)&&!faoWkAccepte(op,job)&&faoZoneCtx(op,job)===null,'calcul sur la pièce, zone tenue, Haut/Bas, fil principal');
    const c8=faoTrCfg({},8,10),c30=faoTrCfg({},8,30);
    att(c8.pas===0.8&&c8.forme==='cuve'&&c8.rbAuto&&faoTrCfg({trForme:'boucles'},8,10).rb===4&&faoTrCfg({trForme:'cercles'},8,10).rbAuto&&c8.nZ===1&&c30.nZ===2&&c8.finPass&&c8.fin===0.2,'valeurs proposées : pas 10 % du Ø, fond de cuve au plus large, petites boucles de rayon Ø/2, 2 × Ø au plus par passe ('+JSON.stringify(c8)+', '+c30.nZ+')');
    const sOp=Object.assign({},op,{penteTour:0.5,nZ:'x',trPas:-1,trRb:3,trFin:'a',trFinition:true,nR:3,cside:'int',sens:'bidir'});
    faoSanitiseOps({ops:[sOp]});
    att(sOp.penteTour===0.5&&!('nZ' in sOp)&&!('trPas' in sOp)&&sOp.trRb===3&&!('trFin' in sOp)&&!('trFinition' in sOp)&&!('nR' in sOp)&&!('cside' in sOp)&&!('sens' in sOp),'nettoyage : '+JSON.stringify(sOp));
    const loop=[[10,14],[70,14],[70,26],[10,26]];
    op.limit={mode:'chain',loop:loop,closed:true,nEdges:4,side:'center',extra:0};op.ztop=20;op.zbot=ZB;
    att(/Trochoïdal 4 arêtes 20 -> 10 · 1 passe/.test(faoTrochLabel(op))&&faoOpLabel(op).indexOf('Trochoïdal 4 arêtes')===0,'libellé : '+faoTrochLabel(op));
    job.ops=[op];
    const keepB=typeof bodies!=='undefined'?bodies:null,keepAM=faoActiveMesh;
    bodies=[{id:'b1',shape:SF,visible:true}];faoActiveMesh=function(){return {mesh:MF};};
    let R5=null;
    try{
      const mvD=faoOpMoves(op,job);
      att(mvD&&mvD.length>200&&op.geoDiag&&op.geoDiag.tr&&op.geoDiag.exact===1&&op.geoDiag.loops>40,'aiguillage : parcours par faoOpMoves, section exacte ('+JSON.stringify(op.geoDiag)+')');
      att(mvD.some(function(m){return m.arc&&m.arc.troch;}),'aiguillage : les boucles restent des arcs après les contrôles');
      const d=document.createElement('div');faoTrochRows(d,job,op);
      att(d.children.length>=8,'fiche : rangées présentes ('+d.children.length+')');
      // ---- 4b. V1.35.1 : limite de temps (2 minutes de calcul) — un calcul qu'elle arrête le dit, sur la fiche aussi.
      // Avant : le parcours s'arrêtait en silence, plus ou moins tôt selon la vitesse du poste.
      const texte=function(e){let s=String(e.textContent||'');(e.children||[]).forEach(function(c){s+=' '+texte(c);});return s;};
      att(!dC.temps&&!/arrêté après 2 minutes/.test(texte(d)),'4b : calcul normal : aucun arrêt par la limite de temps');
      att(typeof faoTrHorloge==='function','4b : horloge du calcul remplaçable (faoTrHorloge)');
      if(typeof faoTrHorloge==='function'){
        const keepH=faoTrHorloge;let hh=0;
        try{
          faoTrHorloge=function(){hh+=200000;return hh;}; // poste très lent : 200 s entre deux lectures
          const Cl=run(SL,ML,[[15,5],[65,5],[65,35],[15,35]],{trForme:'boucles'}),dL=Cl.diag||{};
          att(dL.temps===1,'4b : poche large sur un poste très lent : arrêt par la limite de temps noté ('+JSON.stringify({temps:dL.temps,loops:dL.loops,runs:dL.runs})+')');
          att(dL.loops<dC.loops||dL.helix>dC.helix,'4b : (le parcours arrêté diffère bien du parcours complet : '+dL.loops+' / '+dC.loops+' passes, '+dL.helix+' / '+dC.helix+' hélices)');
          const opL=JSON.parse(JSON.stringify(op));opL.stale=false;opL.geoDiag=dL;
          const d2=document.createElement('div');faoTrochRows(d2,job,opL);
          att(/arrêté après 2 minutes/.test(texte(d2)),'4b : la fiche avertit que le calcul a été arrêté');
        }finally{faoTrHorloge=keepH;}
      }
      // ---- 5. brut restant
      // a) une poche à îlots placée après, en brut restant : la carte voit la rainure vidée jusqu'au fond
      const op2=faoOpDefaults('pocketisl');op2.limit=JSON.parse(JSON.stringify(op.limit));op2.ztop=20;op2.zbot=ZB;op2.brut='restant';op2.toolId='T9';
      job.ops=[op,op2];
      att(faoRestOn(op2),'5 : la poche placée après est en brut restant');
      const RM=faoRestMap(op2,job,4,0);
      const zIn=RM?RM.raw(40,20):NaN,zOut=RM?RM.raw(40,34):NaN,zCoin=RM?RM.raw(10.4,14.4):NaN;
      att(RM&&Math.abs(zIn-ZB)<0.3,'5 : après le Trochoïdal, la matière restante au milieu de la rainure est au fond ('+zIn+')');
      att(RM&&zOut>19.5,'5 : hors de la rainure, le brut est entier ('+zOut+')');
      att(RM&&zCoin>19,'5 : le coin que la fraise Ø8 n’a pas fait est vu comme restant ('+zCoin+')');
      const mv2=faoOpMoves(op2,job);
      let L2=0;for(let i=1;i<mv2.length;i++)if(!mv2[i].r&&mv2[i].z<19.9)L2+=Math.hypot(mv2[i].x-mv2[i-1].x,mv2[i].y-mv2[i-1].y);
      const op2b=JSON.parse(JSON.stringify(op2));op2b.id='opx';delete op2b.brut;job.ops=[op,op2b];
      const mv2b=faoOpMoves(op2b,job);job.ops=[op,op2];
      let L2b=0;for(let i=1;i<mv2b.length;i++)if(!mv2b[i].r&&mv2b[i].z<19.9)L2b+=Math.hypot(mv2b[i].x-mv2b[i-1].x,mv2b[i].y-mv2b[i-1].y);
      P.push('reprise Ø4 après le Trochoïdal : '+L2.toFixed(0)+' mm de coupe en brut restant, '+L2b.toFixed(0)+' mm sans');
      att(L2>2&&L2<0.5*L2b,'5 : la reprise Ø4 en brut restant coupe bien moins que sans ('+L2.toFixed(0)+' / '+L2b.toFixed(0)+' mm)');
      // b) un Trochoïdal en brut restant placé après le premier : plus rien à vider, aucune boucle
      const op3=faoOpDefaults('troch');op3.limit=JSON.parse(JSON.stringify(op.limit));op3.ztop=20;op3.zbot=ZB;op3.brut='restant';
      att(faoRestOn(op3),'5 : le Trochoïdal accepte le brut restant');
      job.ops=[op,op3];
      faoOpMoves(op3,job);
      R5=op3.geoDiag;
      att(R5&&R5.rest1===1&&R5.loops<=dA.loops*0.1&&R5.helix===0,'5 : Trochoïdal en brut restant après un premier : presque rien à refaire ('+JSON.stringify(R5)+')');
    }finally{bodies=keepB;faoActiveMesh=keepAM;}
    return {P,ATT};
  })()`,ctx);
  out.P.forEach(function(l){console.log(l);});
  if(out.ATT.length){out.ATT.forEach(function(m){console.log('ECHEC — '+m);});process.exit(1);}
  console.log('TOUT EST CONFORME');
})().catch(e=>{console.log('ERREUR '+e.stack);process.exit(1);});
