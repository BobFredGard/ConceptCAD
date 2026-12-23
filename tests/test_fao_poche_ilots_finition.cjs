// FAO — POCHE À ÎLOTS, ONGLET FINITION (V1.39.0). Fred, 22/12/2026 : « Les poches à îlots mériteraient bien leur
// onglet Finition », « Oui ». Même onglet que le Contour, le Trochoïdal et l'Ébauche 3D : parois et fond en
// N passes × épaisseur, fraise de finition, mesure, ébauche seule / finition seule.
// Pièce : bloc 120×80×30, poche x 10..110 y 10..70 fond z 20, îlot x 45..75 y 30..50, marche x 15..35 y 50..70 à z 25. Fraise Ø8.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};window.confirm=function(){return true;};',ctx);
  const out=vm.runInContext(`(function(){
    const P=[],ATT=[];let nb=0;const p=s=>P.push(String(s));const att=(ok,m)=>{nb++;if(!ok)ATT.push(m);};
    const box=function(x0,y0,z0,x1,y1,z1){return new occt.BRepPrimAPI_MakeBox_3(new occt.gp_Pnt_3(x0,y0,z0),new occt.gp_Pnt_3(x1,y1,z1)).Shape();};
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
    let S=cut(box(0,0,0,120,80,30),box(10,10,20,110,70,31));
    S=fuse(S,box(45,30,20,75,50,30));S=fuse(S,box(15,50,20,35,70,25));
    const M=tess(S);
    const loop=[[10,10],[110,10],[110,70],[10,70]];
    const dRect=function(x,y,x0,y0,x1,y1){const dx=Math.max(x0-x,0,x-x1),dy=Math.max(y0-y,0,y-y1);if(dx>0||dy>0)return Math.hypot(dx,dy);return -Math.min(x-x0,x1-x,y-y0,y1-y);};
    // points tous les 0,05 mm, arcs compris, avec le mouvement d'origine
    const samples=function(mv,rap){const o=[];let a=null;
      for(const m of mv){
        if(a&&(rap?(m.r&&!(m.z>a.z+1e-9)):!m.r)){ // (rapides : les remontées ne comptent pas)
          if(m.arc){const cx=a.x+m.arc.i,cy=a.y+m.arc.j,R=Math.hypot(m.arc.i,m.arc.j),a0=Math.atan2(a.y-cy,a.x-cx);let sw=Math.atan2(m.y-cy,m.x-cx)-a0;
            if(m.arc.cw){if(sw>=-1e-12)sw-=2*Math.PI;}else{if(sw<=1e-12)sw+=2*Math.PI;}
            const n=Math.max(2,Math.ceil(Math.abs(sw)*R/0.05));for(let k=1;k<=n;k++){const t=a0+sw*k/n;o.push([cx+R*Math.cos(t),cy+R*Math.sin(t),a.z+(m.z-a.z)*k/n,m]);}}
          else{const n=Math.max(1,Math.ceil(Math.hypot(m.x-a.x,m.y-a.y,m.z-a.z)/0.05));for(let k=0;k<=n;k++)o.push([a.x+(m.x-a.x)*k/n,a.y+(m.y-a.y)*k/n,a.z+(m.z-a.z)*k/n,m]);}
        }
        a=m;
      }
      return o;};
    // distance du bord de la fraise (rayon r) aux parois présentes à cette hauteur
    const marge=function(q,r){const x=q[0],y=q[1],z=q[2];if(z>=30-1e-6)return 1e9;
      let m=Math.min(x-10,110-x,y-10,70-y);m=Math.min(m,dRect(x,y,45,30,75,50));
      if(z<25-1e-6)m=Math.min(m,dRect(x,y,15,50,35,70));return m-r;};
    const fondSous=function(q){return dRect(q[0],q[1],15,50,35,70)<=0?25:20;}; // hauteur du fond sous un point
    const minDe=function(A){let w=1/0;for(let i=0;i<A.length;i++)if(A[i]<w)w=A[i];return w;};
    const mini=function(pts,r){let w=1e9;pts.forEach(function(q){const e=marge(q,r);if(e<w)w=e;});return w;};
    const couvert=function(pts,zF,r,x0,y0,x1,y1,obst){ // surface du fond zF non balayée par les points à cette hauteur
      const g=0.25,nx=Math.round((x1-x0)/g),ny=Math.round((y1-y0)/g),A=new Uint8Array(nx*ny),At=new Uint8Array(nx*ny),lim=function(x,y){let m=Math.min(x-10,110-x,y-10,70-y);for(const b of obst)m=Math.min(m,dRect(x,y,b[0],b[1],b[2],b[3]));return m;};
      pts.forEach(function(q){if(Math.abs(q[2]-zF)>0.002)return;const x=q[0],y=q[1],R=r+0.15,i0=Math.max(0,Math.floor((x-R-x0)/g)),i1=Math.min(nx-1,Math.ceil((x+R-x0)/g)),j0=Math.max(0,Math.floor((y-R-y0)/g)),j1=Math.min(ny-1,Math.ceil((y+R-y0)/g));
        for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=x0+(i+0.5)*g-x,dy=y0+(j+0.5)*g-y;if(dx*dx+dy*dy<=R*R)A[j*nx+i]=1;}});
      for(let y=y0;y<=y1;y+=0.25)for(let x=x0;x<=x1;x+=0.25){if(lim(x,y)<r+0.25)continue;const i0=Math.max(0,Math.floor((x-r-x0)/g)),i1=Math.min(nx-1,Math.ceil((x+r-x0)/g)),j0=Math.max(0,Math.floor((y-r-y0)/g)),j1=Math.min(ny-1,Math.ceil((y+r-y0)/g));
        for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const dx=x0+(i+0.5)*g-x,dy=y0+(j+0.5)*g-y;if(dx*dx+dy*dy<=r*r)At[j*nx+i]=1;}}
      let n=0;for(let k=0;k<nx*ny;k++){const x=x0+(k%nx+0.5)*g,y=y0+(Math.floor(k/nx)+0.5)*g;if(At[k]&&!A[k])n++;} // (là où la fraise peut aller en gardant 0,2 sur les parois)
      return n*g*g;};
    const job=faoDefaultJob();job.tools=[{id:'T7',num:7,name:'Fraise D8',kind:'flat',d:8},{id:'T6',num:6,name:'Fraise D6',kind:'flat',d:6}];
    job.stock={x0:0,y0:0,z0:0,x1:120,y1:80,z1:30};
    const root=faoRoot();root.setups=[job];root.activeSetupId=job.id;
    const neuf=function(){const op=faoOpDefaults('pocketisl');op.toolId='T7';op.limit={mode:'chain',loop:loop,closed:true,nEdges:4,side:'center',extra:0};op.ztop=30;op.zbot=20;op.nZ=3;return op;};
    const keepB=typeof bodies!=='undefined'?bodies:null,keepAM=faoActiveMesh;
    bodies=[{id:'b1',shape:S,visible:true}];faoActiveMesh=function(){return {mesh:M};};
    const calc=function(op,D){job.ops=job.ops.indexOf(op)>=0?job.ops:[op];return faoPocketIslMoves(op,job,{toolD:D||8,secu:40});};
    const sig=function(m){return JSON.stringify(m.map(function(q){return [q.r?1:0,q.x,q.y,q.z,q.ent?1:0,q.arc?[q.arc.i,q.arc.j,q.arc.cw?1:0]:0,q.fi||0,q.ctl||0,q.ctz||0,q.ctn||0];}));};
    try{
      // ---- 1. sans finition : le calcul d'avant, au mouvement près
      const op0=neuf(),m0=calc(op0);
      const ref=faoGenPocketIsl(M,{toolD:8,secu:40,ztop:30,zbot:20,radial:0,axial:0,loop:loop,side:'center',extra:0,isl:faoPiLoops(op0).isl,cfg:faoPiCfg(op0,8),shapes:faoPiShapes(job),frame:null,brutTop:faoBrutDessus(op0,job),depart:faoOpDepart(op0),rest:null,stockBox:job.stock});
      att(m0.length>50&&sig(m0)===sig(ref)&&!m0.some(function(q){return q.fi||q.ctl||q.ctz||q.ctn;}),'1 : sans finition, parcours identique au calcul direct ('+m0.length+' / '+ref.length+')');
      const F0=faoFinCfg(op0);att(!F0.murs.on&&!F0.fond.on&&!F0.vieux,'1b : onglet : rien de coché sur une poche d’avant');
      // ---- 2. parois 2 × 0,1 et fond 2 × 0,1, même fraise
      const op=neuf();faoFinRegle(op,'murs',{on:true});faoFinRegle(op,'murs',{n:2,tot:0.2});faoFinRegle(op,'fond',{on:true});faoFinRegle(op,'fond',{n:2,tot:0.2});
      att(op.fin===0.2&&op.finMurN===2&&op.finFondEp===0.2&&op.finFondN===2,'2 : réglages posés par l’onglet ('+JSON.stringify({fin:op.fin,n:op.finMurN,f:op.finFondEp,fn:op.finFondN})+')');
      const mv=calc(op),iF=mv.findIndex(function(q){return q.fi;});
      att(iF>10&&mv.slice(0,iF).every(function(q){return !q.fi;})&&mv.slice(iF).every(function(q){return q.r||q.fi;}),'2a : l’ébauche d’abord, puis la finition (marque fi à partir du mouvement '+iF+' sur '+mv.length+')');
      const eb=mv.slice(0,iF),fn=mv.slice(iF-1),pE=samples(eb),pF=samples(fn);
      const wE=mini(pE,4),zE=minDe(pE.map(function(q){return q[2]-fondSous(q);}));
      att(wE>=0.2-0.003,'2b : l’ébauche laisse 0,2 sur les parois (marge mini '+wE.toFixed(4)+')');
      att(zE>=0.2-1e-6,'2c : l’ébauche laisse 0,2 au fond et sur le palier (mini '+zE.toFixed(4)+')');
      const zs=Array.from(new Set(pF.filter(function(q){return !q[3].ent;}).map(function(q){return +q[2].toFixed(3);}))).sort(function(a,b){return b-a;});
      att(JSON.stringify(zs)===JSON.stringify([25.1,25,20.1,20]),'2d : finition aux hauteurs 25,1 / 25 / 20,1 / 20 ('+JSON.stringify(zs)+')');
      const wF=mini(pF,4),zF=minDe(pF.map(function(q){return q[2]-fondSous(q);}));
      att(wF>=-0.002&&zF>=-1e-6,'2e : aucune entaille, jamais sous le fond (marge '+wF.toFixed(4)+', fond '+zF.toFixed(4)+')');
      // passes du fond : mouvements de finition faits avant le premier tour de paroi (marge < 0,15)
      const iT=pF.findIndex(function(q){return marge(q,4)<0.15;});
      const pFd=pF.slice(0,iT),pMu=pF.slice(iT);
      att(iT>0&&mini(pFd,4)>=0.2-0.003,'2f : les passes du fond gardent 0,2 sur les parois (marge '+mini(pFd,4).toFixed(4)+')');
      const r20=couvert(pFd,20,4,10,10,110,70,[[45,30,75,50],[15,50,35,70]]),r25=couvert(pFd,25,4,15,50,35,70,[]);
      att(r20<1&&r25<1,'2g : fond z 20 et palier z 25 repris en entier à la cote (reste '+r20.toFixed(2)+' et '+r25.toFixed(2)+' mm²)');
      const r201=couvert(pFd,20.1,4,10,10,110,70,[[45,30,75,50],[15,50,35,70]]);
      att(r201<1,'2h : première passe du fond à 20,1 sur toute la poche (reste '+r201.toFixed(2)+' mm²)');
      // tours des parois : à 0,1 puis à la cote, à plat au fond
      const mg=pMu.filter(function(q){return !q[3].ent&&Math.abs(q[2]-fondSous(q))<1e-6;}).map(function(q){return marge(q,4);});
      const pres=function(v){return mg.filter(function(e){return Math.abs(e-v)<0.004;}).length;};
      att(pres(0.1)>2000&&pres(0)>2000,'2i : un tour à 0,1 et un tour à la cote ('+pres(0.1)+' et '+pres(0)+' points)');
      att(mini(pMu,4)>=-0.002,'2j : tours de parois sans entaille ('+mini(pMu,4).toFixed(4)+')');
      // rapides sous le haut : jamais dans la pièce ni dans ce que l'ébauche a laissé
      const pR=samples(fn,true).filter(function(q){return q[2]<30-1e-6;});
      const wR=mini(pR,4),zR=pR.length?minDe(pR.map(function(q){return q[2]-fondSous(q);})):9;
      att(wR>=0.2-0.003&&zR>=0.2+0.3,'2k : rapides de la finition hors de la matière laissée (marge '+wR.toFixed(3)+', au-dessus du fond '+zR.toFixed(3)+', '+pR.length+' points)');
      p('finition même fraise : '+eb.length+' mouvements d’ébauche, '+(mv.length-iF)+' de finition ; diag '+JSON.stringify({f:mv.diag.finFond,m:mv.diag.finMurs}));
      // ---- 3. paliers en Z des parois
      {const o3=neuf();faoFinRegle(o3,'murs',{on:true});o3.finPaliers=2;faoSanitiseOps({ops:[o3],tools:job.tools});
        const m3=calc(o3),i3=m3.findIndex(function(q){return q.fi;}),z3=Array.from(new Set(samples(m3.slice(i3-1)).filter(function(q){return !q[3].ent&&marge(q,4)<0.05;}).map(function(q){return +q[2].toFixed(3);}))).sort(function(a,b){return b-a;});
        att(o3.finPaliers===2&&JSON.stringify(z3)===JSON.stringify([25,20]),'3 : 2 paliers en Z : tours à 25 puis 20 ('+JSON.stringify(z3)+')');
        const fd3=minDe(samples(m3).map(function(q){return q[2]-fondSous(q);}));
        att(Math.abs(fd3)<1e-6,'3b : parois seules : l’ébauche va au fond (mini '+fd3.toFixed(4)+')');}
      // ---- 4. ébauche seule / finition seule
      {const oe=JSON.parse(JSON.stringify(op));oe.id='opE';oe.seul='eb';const me=calc(oe);
        att(me.length>50&&sig(me)===sig(mv.slice(0,me.length))&&mv.slice(me.length).some(function(q){return q.fi;})&&!mv.slice(0,me.length).some(function(q){return q.fi;}),'4a : ébauche seule = la part d’ébauche, sans finition ('+me.length+' / '+eb.length+')');
        const of=JSON.parse(JSON.stringify(op));of.id='opF';of.seul='fin';const mf=calc(of),pf=samples(mf);
        att(mf.length>20&&!mf.some(function(q){return q.fi;})&&mini(pf,4)>=-0.002&&mini(pf.filter(function(q){return !q[3].ent&&Math.abs(q[2]-20.1)<1e-6;}),4)>=0.2-0.003,'4b : finition seule : fond puis parois, sans marque d’arrêt ('+mf.length+', fi '+mf.filter(function(q){return q.fi;}).length+', marge '+mini(pf,4).toFixed(4)+', à 20,1 : '+mini(pf.filter(function(q){return Math.abs(q[2]-20.1)<1e-6;}),4).toFixed(4)+')');}
      // ---- 5. fraise de finition : opération liée
      {const o5=JSON.parse(JSON.stringify(op));o5.id='op5';o5.finTool='T6';job.ops=[o5];faoSanitiseOps(job);
        const C=job.ops[1];
        att(job.ops.length===2&&C&&C.finDe==='op5'&&C.type==='pocketisl'&&C.toolId==='T6'&&faoFinPere(o5)&&faoFinLiee(C),'5 : opération liée créée juste après ('+job.ops.length+')');
        att(/^Finition de la poche à îlots 30 -> 20/.test(faoPocketIslLabel(C)),'5a : libellé : '+faoPocketIslLabel(C));
        const mp=calc(o5),mc=calc(C,6),pc=samples(mc);
        att(mp.length>50&&sig(mp)===sig(mv.slice(0,mp.length))&&!mp.some(function(q){return q.fi;}),'5b : l’ébauche garde la part d’ébauche, à la fraise Ø8');
        att(mc.length>20&&mini(pc,3)>=-0.002&&minDe(pc.map(function(q){return q[2]-fondSous(q);}))>=-1e-6,'5c : finition à la fraise Ø6 sans entaille (marge '+mini(pc,3).toFixed(4)+')');
        const mg6=pc.filter(function(q){return !q[3].ent&&Math.abs(q[2]-fondSous(q))<1e-6;}).map(function(q){return marge(q,3);});
        att(mg6.filter(function(e){return Math.abs(e)<0.004;}).length>2000,'5d : tour à la cote par la fraise Ø6');
        const k0=JSON.stringify(faoOpSig(o5,job));o5.finMurN=3;faoSanitiseOps(job);
        att(JSON.stringify(faoOpSig(o5,job))===k0,'5e : autre fraise : changer le nombre de passes ne périme pas l’ébauche');
        o5.fin=0.3;faoSanitiseOps(job);att(JSON.stringify(faoOpSig(o5,job))!==k0,'5f : changer l’épaisseur totale périme l’ébauche');
        o5.seul='eb';att(faoSeulSaute(job,job.ops[1])&&!faoSeulSaute(job,o5),'5g : ébauche seule : la liée sort du programme');
        delete o5.finTool;faoSanitiseOps(job);att(job.ops.length===1,'5h : fraise retirée : la liée disparaît');}
      // ---- 6. mesure : marques et programme
      {const o6=JSON.parse(JSON.stringify(op));o6.id='op6';o6.ctrl=true;o6.ctrlF=true;job.ops=[o6];faoSanitiseOps(job);
        att(faoCtrlOn(o6)&&faoCtrlFOn(o6),'6 : mesure active sur les parois et le fond');
        const m6=calc(o6);
        const c1=m6.filter(function(q){return q.ctl===1;}).length,c2=m6.filter(function(q){return q.ctl===2;}).length,n2=m6.filter(function(q){return q.ctl===2&&q.ctn;}).length;
        att(c1>4&&c2>4&&n2>0&&n2<c2&&!m6.some(function(q){return q.ctl<0;}),'6a : passe de mesure (ctl 1 : '+c1+') puis passe corrigée (ctl 2 : '+c2+', dont '+n2+' hors paroi), avalant = matière à droite');
        const z1=m6.filter(function(q){return q.ctz===1&&!q.r;}).length,z2=m6.filter(function(q){return q.ctz===2&&!q.r;}).length;
        att(z1>4&&z2>4,'6b : fond : passe de mesure (ctz 1 : '+z1+') puis passe corrigée (ctz 2 : '+z2+')');
        const tous=m6.filter(function(q){return q.ctl===2&&!q.ctn&&!q.ent;}),K=faoCtrlPlan(m6,null,0.3);let bad=0,vu=0;
        tous.forEach(function(q){const e=K.get(q);if(!e||!e.k)return;vu++;const n=Math.hypot(e.k[0],e.k[1]);if(!(n>0.99&&n<3))bad++;}); // (angle très fermé entre la paroi et le palier : bissectrice longue)
        att(vu>4&&bad===0,'6c : chaque point de la dernière passe a sa direction de correction ('+vu+' points, '+bad+' douteux)');
        const o7=JSON.parse(JSON.stringify(o6));o7.id='op7';o7.sens='opp';job.ops=[o7];const m7=calc(o7);
        att(m7.some(function(q){return q.ctl===-2;})&&!m7.some(function(q){return q.ctl>0;}),'6d : en opposition, matière à gauche (ctl négatif)');}
      // ---- 7. clé du parcours
      {const a=neuf(),k0=JSON.stringify(faoOpSig(a,job));faoFinRegle(a,'murs',{on:true});const k1=JSON.stringify(faoOpSig(a,job));
        faoFinRegle(a,'murs',{n:2,tot:0.2});const k2=JSON.stringify(faoOpSig(a,job));faoFinRegle(a,'murs',{on:false});faoFinRegle(a,'fond',{on:false});
        att(k0!==k1&&k1!==k2&&JSON.stringify(faoOpSig(a,job))===k0&&!('fin' in a)&&!('finMurN' in a),'7 : cocher, régler puis décocher : la clé change puis revient ('+JSON.stringify({fin:a.fin,n:a.finMurN})+')');}
    }finally{bodies=keepB;faoActiveMesh=keepAM;}
    return P.join('\\n')+'\\n'+(nb-ATT.length)+'/'+nb+(ATT.length?'\\n  ÉCHEC - '+ATT.join('\\n  ÉCHEC - '):'');
  })()`,ctx);
  console.log(out);
  const ok=!/ÉCHEC/.test(out);
  console.log(ok?'TOUT EST CONFORME':'ÉCHEC');
  process.exit(ok?0:1);
})().catch(e=>{console.error(e);process.exit(1);});
