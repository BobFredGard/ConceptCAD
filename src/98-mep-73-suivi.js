// Espace PLAN — suite de la fonction englobante ouverte dans 98-mep-00-modele.js (état privé partagé, fermée dans 98-mep-95-export-init.js) : suivi des arêtes cotées quand la pièce change.
  /* ═══════════════ O4. suivi d'une arête cotée ═══════════════ */
  /* V1.7.51 — Fred, 11/12 : « Mise en plan, les cotes ne suivent pas tout le temps les changements du 3D ! »
     Une cote gardait la FORME de son arête et cherchait ensuite la plus proche : une arête déplacée de
     beaucoup était perdue (cote figée), ou une autre, arrivée plus près, la remplaçait (cote fausse). La
     forme gardée (L) porte maintenant aussi son identité, dans cet ordre de confiance :
       L.n = {n,b,p}  le nom unique de l'arête 3D (20-05-noms), son corps, son milieu ;
       (trait identique encore en place) ;
       L.rg = [i,tp]   son rang dans la vue, valable si la vue a gardé la même suite de traits (tp) ;
     sinon la recherche par la forme, comme avant (contours de cylindres, coupes, STEP, assemblages). */
  const mepSuiviE=new WeakMap();  // solide → arêtes nommées (c3EdgeList), [] sans noms
  const mepSuiviPr=new WeakMap(); // arêtes → Map(regard → projections)
  const mepSuiviTpM=new WeakMap();// géométrie de vue → signature de sa suite de traits
  const mepSuiviVu=new WeakMap(); // forme gardée → géométrie sur laquelle elle est à jour
  // géométrie sur laquelle une référence peut bouger : exacte, et pas l'ancienne image d'une vue en cours de calcul
  function mepSuiviOk(v,g){return mepGeoExact(g)&&!(mepHlrRun&&mepHlrRun.ids&&mepHlrRun.ids.has(v.id));}
  function mepSuiviTp(g){
    let t=mepSuiviTpM.get(g);
    if(t==null){
      let h=2166136261;const els=(g&&g.els)||[];
      els.forEach(e=>{const s=e.t+(e.k||'')+';';for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);});
      t=els.length+'.'+(h>>>0).toString(36);mepSuiviTpM.set(g,t);
    }
    return t;
  }
  function mepSuiviAretes(shape){
    let E=mepSuiviE.get(shape);
    if(!E){
      E=[];
      try{if(typeof nomsDe==='function'&&nomsDe(shape)&&typeof c3EdgeList==='function')E=c3EdgeList({shape});}catch(e){E=[];}
      mepSuiviE.set(shape,E);
    }
    return E;
  }
  // corps de la vue dont les arêtes portent un nom : [{id,E}]
  function mepSuiviCorps(v){
    if(mepOblOf(v)||mepPerspOf(v))return[];
    const out=[];
    mepMeshesOf(v).forEach(b=>{
      if(!b.shape||b.asmComp)return;
      const E=mepSuiviAretes(b.shape);if(E.length)out.push({id:b.bodyId||b.id||'',E});
    });
    return out;
  }
  // une arête vue dans la vue : droite, cercle ou arc, w = profondeur ; null sinon (courbe quelconque, vue de bout)
  function mepSuiviProj1(e,b){
    const P=e.pts,n=P.length;if(n<2)return null;
    const q=P.map(p=>[mepDot(p,b.u),mepDot(p,b.v)]),w=mepDot(e.mid,b.dir);
    const closed=n>3&&Math.hypot(P[0][0]-P[n-1][0],P[0][1]-P[n-1][1],P[0][2]-P[n-1][2])<1e-6;
    let i1=0,bd=-1;q.forEach((p,i)=>{const d=Math.hypot(p[0]-q[0][0],p[1]-q[0][1]);if(d>bd){bd=d;i1=i;}});
    if(bd<1e-4)return null;
    let A=q[0],B=q[i1];const ux=(B[0]-A[0])/bd,uy=(B[1]-A[1])/bd;
    if(q.every(p=>Math.abs((p[0]-A[0])*uy-(p[1]-A[1])*ux)<2e-3)){
      if(closed){ // cercle vu par la tranche : son diamètre
        const G=c3EdgeGeo(P);if(!G||G.kind!=='circle')return null;
        const c=[G.c.x,G.c.y,G.c.z],cx=mepDot(c,b.u),cy=mepDot(c,b.v);
        A=[cx-ux*G.r,cy-uy*G.r];B=[cx+ux*G.r,cy+uy*G.r];
      }
      return{t:'L',x1:A[0],y1:A[1],x2:B[0],y2:B[1],w};
    }
    const c=mepFitCircle(q);
    return c?(c.full?{t:'C',cx:c.cx,cy:c.cy,r:c.r,w}:{t:'A',cx:c.cx,cy:c.cy,r:c.r,a0:c.a0,a1:c.a1,w}):null;
  }
  function mepSuiviProj(E,v){
    const b=mepBasisOf(v),k=[b.u,b.v].map(a=>a.map(x=>(+x).toFixed(9)).join(',')).join('|');
    let M=mepSuiviPr.get(E);if(!M)mepSuiviPr.set(E,M=new Map());
    let L=M.get(k);if(!L)M.set(k,L=E.map(e=>{try{return mepSuiviProj1(e,b);}catch(x){return null;}}));
    return L;
  }
  // longueur commune de 2 droites confondues (0 : pas la même droite)
  function mepSuiviCommun(a,b,tol){
    const dx=a.x2-a.x1,dy=a.y2-a.y1,L=Math.hypot(dx,dy);if(!(L>1e-9))return 0;
    const ux=dx/L,uy=dy/L,o=(x,y)=>Math.abs((x-a.x1)*uy-(y-a.y1)*ux);
    if(o(b.x1,b.y1)>tol||o(b.x2,b.y2)>tol)return 0;
    const s1=(b.x1-a.x1)*ux+(b.y1-a.y1)*uy,s2=(b.x2-a.x1)*ux+(b.y2-a.y1)*uy;
    return Math.max(0,Math.min(L,Math.max(s1,s2))-Math.max(0,Math.min(s1,s2)));
  }
  function mepSuiviMemeCercle(a,b,tol){return a.t!=='L'&&b.t!=='L'&&Math.hypot(a.cx-b.cx,a.cy-b.cy)<tol&&Math.abs(a.r-b.r)<tol;}
  // nom de l'arête 3D qui porte le trait e de la vue, ou null (contour apparent, coupe…)
  function mepSuiviNom(v,e){
    let best=null,bs=-Infinity;
    mepSuiviCorps(v).forEach(c=>{
      const P=mepSuiviProj(c.E,v);
      c.E.forEach((x,i)=>{
        const p=P[i];if(!x.nom||!p||(p.t==='L')!==(e.t==='L'))return;
        let s;
        if(e.t==='L'){
          const len=Math.hypot(e.x2-e.x1,e.y2-e.y1),m=mepSuiviCommun(e,p,0.01);
          if(!(m>0.3*len))return;
          s=m/len;
        }else{if(!mepSuiviMemeCercle(e,p,0.01))return;s=1;}
        if(e.w!=null)s-=Math.min(0.5,Math.abs(p.w-e.w)*0.01); // arêtes confondues dans la vue : celle de même profondeur
        if(s>bs){bs=s;best={n:x.nom,b:c.id,p:x.mid.slice()};}
      });
    });
    return best;
  }
  // l'arête nommée dans la pièce actuelle : {E,i} ou null
  function mepSuiviArete(v,n){
    const C=mepSuiviCorps(v);
    for(const c of C.filter(x=>x.id===n.b).concat(C.filter(x=>x.id!==n.b))){
      const i=nomsTrouveArete(c.E,n.n,n.p);
      if(i>=0)return{E:c.E,i};
    }
    return null;
  }
  // la forme L par son nom : {e : trait de la vue ou null (arête cachée), p : place de l'arête} ou null
  function mepSuiviParNom(v,g,L){
    const a=L.n&&L.n.n?mepSuiviArete(v,L.n):null;if(!a)return null;
    const p=mepSuiviProj(a.E,v)[a.i];if(!p||(p.t==='L')!==(L.t!=='C'&&L.t!=='A'))return null;
    L.n.p=a.E[a.i].mid.slice();
    let e=null,bs=0;
    g.els.forEach(x=>{
      let s;
      if(p.t==='L'){if(x.t!=='L')return;s=mepSuiviCommun(p,x,0.01);if(!(s>1e-3))return;}
      else{if((x.t!=='C'&&x.t!=='A')||!mepSuiviMemeCercle(p,x,0.01))return;s=1;}
      if(x.k==='thread'||x.k==='threadH')return;
      if((x.k||'')===(L.k||''))s+=1e-3;else if(x.k==='hidden')s*=0.1;
      if(s>bs){bs=s;e=x;}
    });
    return{e,p:e||p};
  }
  function mepSuiviIdentique(L,e){
    const n=(a,b)=>Math.abs(a-b)<1e-6,isL=L.t!=='C'&&L.t!=='A';
    if((e.t==='L')!==isL||(e.t!=='L'&&e.t!=='C'&&e.t!=='A'))return false;
    return isL?n(e.x1,L.x1)&&n(e.y1,L.y1)&&n(e.x2,L.x2)&&n(e.y2,L.y2):n(e.cx,L.cx)&&n(e.cy,L.cy)&&n(e.r,L.r);
  }
  function mepSuiviParRang(g,L){
    if(!Array.isArray(L.rg)||L.rg[1]!==mepSuiviTp(g))return null;
    const e=g.els[L.rg[0]],isL=L.t!=='C'&&L.t!=='A';
    if(!e||(e.t==='L')!==isL||(isL?false:e.t!=='C'&&e.t!=='A'))return null;
    if(isL){ // même suite de traits, mais pas la même direction : l'ordre a changé
      const ax=L.x2-L.x1,ay=L.y2-L.y1,bx=e.x2-e.x1,by=e.y2-e.y1,m=Math.hypot(ax,ay)*Math.hypot(bx,by);
      if(!(m>1e-12)||Math.abs(ax*by-ay*bx)/m>0.035)return null;
    }
    return e;
  }
  /* suivi d'une forme gardée : {e (trait de la vue ou null), p (sa place)} ou null (perdue).
     repli() : recherche par la forme propre à l'appelant */
  function mepSuiviTrouve(v,g,L,repli){
    const N=mepSuiviParNom(v,g,L);
    if(N&&N.e)return N;
    const id=g.els.find(e=>mepSuiviIdentique(L,e)&&(!L.k||!e.k||L.k===e.k));
    if(id)return{e:id,p:id};
    if(N)return N;
    const e=mepSuiviParRang(g,L)||(repli?repli():null);
    return e?{e,p:e}:null;
  }
  // nouvelle forme gardée, à la place p du trait e (null : arête cachée), avec son identité
  function mepSuiviForme(v,g,R,L0){
    const p=R.p,L=p.t==='L'?{x1:p.x1,y1:p.y1,x2:p.x2,y2:p.y2,k:R.e?R.e.k:L0&&L0.k}:{t:p.t,cx:p.cx,cy:p.cy,r:p.r};
    if(p.t==='L'&&(!L0||L0.t==='L'))L.t='L'; // les formes « droite » d'avant n'ont pas de type (axe de symétrie, point sur arête)
    if(p.t==='A'&&L0&&L0.a0!=null&&p.a0!=null){L.a0=p.a0;L.a1=p.a1;}
    mepSuiviNote(v,g,L,R.e,L0&&L0.n);
    return L;
  }
  // identité du trait e, posée sur la forme L ; n0 : nom déjà connu, gardé s'il désigne toujours ce trait
  function mepSuiviNote(v,g,L,e,n0){
    if(!e){if(n0)L.n=n0;mepSuiviVu.set(L,g);return;}
    const i=g.els.indexOf(e);
    if(i>=0)L.rg=[i,mepSuiviTp(g)];
    let n=null;
    try{
      if(n0){const q=mepSuiviParNom(v,g,{t:e.t,k:e.k,n:n0});if(q&&q.e===e)n=n0;}
      if(!n)n=mepSuiviNom(v,e);
    }catch(x){n=null;}
    // sans noms à lire (formes pas encore là) : le nom connu est gardé pour plus tard
    if(n)L.n=n;else if(n0&&!mepSuiviCorps(v).length)L.n=n0;
    mepSuiviVu.set(L,g);
  }
  // droite gardée (point sur arête, axe de symétrie) → forme à jour ; null : perdue
  function mepSuiviDroite(v,g,L){
    if(mepSuiviVu.get(L)===g)return L;
    const R=mepSuiviTrouve(v,g,L,()=>mepAxisTrackLine(g,L,null));
    return R?mepSuiviForme(v,g,R,L):null;
  }
  /* axe de révolution (croix de centre posée à la main sur un cercle, 98-mep-70) : le suivi par la place
     lâchait un trou déplacé de plus de 2 mm. ax.n = nom d'une arête circulaire de même axe. */
  function mepSuiviAxe(v,ax){
    try{
      const a=ax.n&&mepSuiviArete(v,ax.n);if(!a)return null;
      const G=c3EdgeGeo(a.E[a.i].pts);if(!G||G.kind!=='circle')return null;
      ax.n.p=a.E[a.i].mid.slice();
      return{o:[G.c.x,G.c.y,G.c.z],d:(mepDot([G.ax.x,G.ax.y,G.ax.z],ax.d)<0?[-G.ax.x,-G.ax.y,-G.ax.z]:[G.ax.x,G.ax.y,G.ax.z]),r:G.r};
    }catch(e){return null;}
  }
  function mepSuiviAxeNom(v,ax){
    let best=null,bs=Infinity;
    try{
      mepSuiviCorps(v).forEach(c=>c.E.forEach(x=>{
        if(!x.nom)return;
        const w0=[0,1,2].map(i=>x.mid[i]-ax.o[i]),t0=mepDot(w0,ax.d),h=Math.abs(Math.hypot(w0[0]-ax.d[0]*t0,w0[1]-ax.d[1]*t0,w0[2]-ax.d[2]*t0)-(+ax.r||0));
        if(h>0.02)return; // le milieu de l'arête est sur le cylindre de rayon r
        const G=c3EdgeGeo(x.pts);if(!G||G.kind!=='circle'||Math.abs(G.r-(+ax.r||0))>0.02)return;
        if(Math.abs(mepDot([G.ax.x,G.ax.y,G.ax.z],ax.d))<0.9995)return;
        const w=[G.c.x-ax.o[0],G.c.y-ax.o[1],G.c.z-ax.o[2]],t=mepDot(w,ax.d),off=Math.hypot(w[0]-ax.d[0]*t,w[1]-ax.d[1]*t,w[2]-ax.d[2]*t);
        if(off<0.01&&off+(G.closed?0:1)<bs){bs=off+(G.closed?0:1);best={n:x.nom,b:c.id,p:x.mid.slice()};}
      }));
    }catch(e){}
    return best;
  }
  /* trait d'axe AUTOMATIQUE désigné par une cote : sa clé contient sa position, elle change dès que le
     trou bouge. H : porteur {ak, sk, id}, mis à jour :
       sk  trou d'origine + rang (axe tiré de perçages, vu de bout) ;
       id  V1.8.17 (Fred, 16/12 : « Toujours des cotes qui perdent leurs refs après mise à jour 3D ! ») :
           axe tiré d'un cylindre de la pièce (tout axe vu DE CÔTÉ, coupes comprises) — les perçages et les
           arêtes circulaires nommées qu'il porte ; il n'avait aucune identité, le plus proche était pris.
     Un axe masqué, ou les axes automatiques éteints : la cote suit quand même. Seulement ensuite, l'axe
     le plus proche de l'ancienne position, lue dans la clé. */
  const mepSuiviAxM=new WeakMap(); // géométrie de vue → Map(désignation → axe trouvé, ou null) : une seule recherche par changement
  function mepSuiviAxeAuto(sh,v,H){
    const L=mepAxisLines(sh,v),ak=String(H.ak||'');
    if(ak[0]!=='a')return L.find(p=>p.ak===ak)||null;
    const g=mepGeoOf(v);if(!mepSuiviOk(v,g))return mepSuiviAxeCherche(sh,v,H,L,ak,false);
    let M=mepSuiviAxM.get(g);if(!M)mepSuiviAxM.set(g,M=new Map());
    const cle=h=>h.ak+'|'+(h.sk||'')+'|'+(h.id||[]).join('|'),k=cle(H);
    if(M.has(k)){const e=M.get(k);return e&&(L.find(p=>p.ak===e.ak)||e);}
    const e=mepSuiviAxeCherche(sh,v,H,L,ak,true);
    M.set(cle(H),e);
    return e;
  }
  function mepSuiviAxeCherche(sh,v,H,L,ak,ok){
    const c=ak.slice(1).split('#')[0].split(',').map(Number);
    const sur=A=>(H.sk&&A.find(p=>p.sk===H.sk))||(ok&&H.id?mepSuiviAxeParId(v,A,H.id,c):null)||A.find(p=>p.ak===ak)||null;
    let e=sur(L);
    if(!e&&ok){
      e=sur(mepSuiviAxesTous(sh,v));
      const T=e?null:mepSuiviAxeTrous(H),f=T&&T.length===1?(doc.features||[]).find(x=>x&&x.id===T[0].fid):null;
      if(f)return mepSuiviAxeDuTrou(v,H,f,T[0].pid,c); // perçage connu : son axe, même sans trait — perdu s'il est masqué
      const A=L.filter(p=>p.ak[0]==='a'),max=T&&T.length===1?3:Infinity; // perçage supprimé : seulement un axe resté tout près
      if(!e&&c.length===4){
        e=mepAxisTrackLine({els:A.filter(p=>p.t==='L')},{x1:c[0],y1:c[1],x2:c[2],y2:c[3]},null);
        if(e&&Math.hypot((e.x1+e.x2-c[0]-c[2])/2,(e.y1+e.y2-c[1]-c[3])/2)>max)e=null;
      }else if(!e&&c.length===3){let bc=Math.min(max,Math.max(3,c[2]));A.forEach(p=>{if(p.t!=='C'&&p.t!=='A')return;const d=Math.hypot(p.cx-c[0],p.cy-c[1])+Math.abs(p.r-c[2]);if(d<bc){bc=d;e=p;}});}
    }
    if(e&&ok){
      H.ak=e.ak;
      if(e.sk){H.sk=e.sk;delete H.id;}
      else{const n=mepSuiviAxeIds(v,e);if(n.length&&mepSuiviCorps(v).length){H.id=n.slice(0,8);delete H.sk;}} // sans noms à lire : l'identité connue est gardée
    }
    return e;
  }
  // tous les axes automatiques possibles de la vue, même éteints ou masqués
  const mepSuiviTousM=new WeakMap();
  function mepSuiviAxesTous(sh,v){
    const g=mepGeoOf(v),m=mepSuiviTousM.get(v);
    if(m&&m.g===g&&m.n===mepAxGen)return m.l;
    let l=[];
    try{const w=Object.assign({},v,{autoAxes:true,axHide:[],axes:[]});l=mepAxisLines(sh,w,mepAxisAutoGeom(sh,w));}catch(e){l=[];}
    mepSuiviTousM.set(v,{g,n:mepAxGen,l});
    return l;
  }
  // arêtes circulaires nommées d'un solide : [{o,d,nom}]
  const mepSuiviCerM=new WeakMap();
  function mepSuiviCercles(E){
    let C=mepSuiviCerM.get(E);
    if(!C){
      C=[];
      E.forEach(x=>{
        if(!x.nom)return;
        let G=null;try{G=c3EdgeGeo(x.pts);}catch(e){}
        if(G&&G.kind==='circle')C.push({o:[G.c.x,G.c.y,G.c.z],d:[G.ax.x,G.ax.y,G.ax.z],nom:x.nom});
      });
      mepSuiviCerM.set(E,C);
    }
    return C;
  }
  // perçages de la pièce : [{fid,pid,o,d,on}]
  function mepSuiviPercages(){
    const out=[];
    (doc.features||[]).forEach(f=>{
      if(!f||f.type!=='hole')return;
      const sk=(doc.sketches||[]).find(s=>s.id===f.sketchId);if(!sk)return;
      let A=null;try{A=holeAxis(f,sk);}catch(e){}
      if(!A||!A.pts||!A.dir)return;
      const d=mepNorm([A.dir.x,A.dir.y,A.dir.z]);
      A.pts.forEach(P=>out.push({fid:f.id,pid:P.id,o:[P.x,P.y,P.z],d,on:f.visible!==false}));
    });
    return out;
  }
  // ce que porte l'axe p tiré d'un cylindre : ['h:fid/pid', nom d'arête…], vide sinon
  const mepSuiviIdM=new WeakMap();
  function mepSuiviAxeIds(v,p){
    let n=mepSuiviIdM.get(p);if(n)return n;
    n=[];
    const g=p.src&&p.src.length===1&&p.src[0]&&p.src[0].rev;
    if(g){
      try{mepSuiviPercages().forEach(h=>{if(h.on&&mepRevSameAxis(g,h,0.02))n.push('h:'+h.fid+'/'+h.pid);});}catch(e){}
      mepSuiviCorps(v).forEach(c=>mepSuiviCercles(c.E).forEach(x=>{if(n.indexOf(x.nom)<0&&mepRevSameAxis(g,x,0.02))n.push(x.nom);}));
    }
    mepSuiviIdM.set(p,n);
    return n;
  }
  // l'axe qui porte le plus de ces noms ; à égalité (croix : 2 traits), même direction que l'ancien (c) puis le plus proche
  function mepSuiviAxeParId(v,A,ids,c){
    let best=null,bs=0;
    A.forEach(p=>{
      if(p.ak[0]!=='a'||p.sk||(p.t==='L')!==(c.length===4))return;
      const n=mepSuiviAxeIds(v,p).filter(x=>ids.indexOf(x)>=0).length;if(!n)return;
      let s=n;
      if(p.t==='L'){
        const ax=c[2]-c[0],ay=c[3]-c[1],bx=p.x2-p.x1,by=p.y2-p.y1,m=Math.hypot(ax,ay)*Math.hypot(bx,by)||1;
        if(Math.abs(ax*by-ay*bx)/m>0.035)return;
        s+=0.5/(1+Math.hypot((p.x1+p.x2-c[0]-c[2])/2,(p.y1+p.y2-c[1]-c[3])/2));
      }
      if(s>bs){bs=s;best=p;}
    });
    return best;
  }
  // perçages qui désignent l'axe H : [{fid,pid}]
  function mepSuiviAxeTrous(H){
    const m=H.sk?/:(.*)\.\d+$/.exec(H.sk):null;
    return (m?m[1].split(','):(H.id||[]).filter(x=>x.slice(0,2)==='h:').map(x=>x.slice(2))).map(x=>{const i=x.lastIndexOf('/');return{fid:x.slice(0,i),pid:x.slice(i+1)};});
  }
  // axe d'un perçage sans trait dans la vue : l'ancien trait (c), ramené sur le perçage ; null : masqué, point supprimé
  function mepSuiviAxeDuTrou(v,H,f,pid,c){
    if(c.length!==4)return null;
    const h=mepSuiviPercages().find(x=>x.fid===f.id&&x.pid===pid);if(!h||!h.on)return null;
    const b=mepBasisOf(v),x=mepDot(h.o,b.u),y=mepDot(h.o,b.v),L=Math.hypot(c[2]-c[0],c[3]-c[1]);if(!(L>1e-9))return null;
    const ux=(c[2]-c[0])/L,uy=(c[3]-c[1])/L;
    let dx=x-(c[0]+c[2])/2,dy=y-(c[1]+c[3])/2;
    if(Math.abs(mepDot(h.d,b.dir))<0.999){const t=dx*ux+dy*uy;dx-=t*ux;dy-=t*uy;} // de côté : il reste à sa place le long de l'axe
    return{t:'L',x1:c[0]+dx,y1:c[1]+dy,x2:c[2]+dx,y2:c[3]+dy,ak:H.ak,sk:H.sk,ann:null};
  }
  /* point de cote désigné par un trait d'axe (hint.i = « ax:<clé> ») : cote entre 2 droites, droite et cercle,
     angle… Jusqu'à V1.8.16 la cote retrouvait l'axe sans y ramener le point : elle gardait ses valeurs et sa
     place d'avant. h.s = l'axe tel qu'il était : le point garde sa place relative le long de lui. */
  function mepSuiviPtAxe(sh,v,q){
    const h=q&&q.hint;if(!h||!v||typeof h.i!=='string'||h.i.indexOf('ax:')!==0)return;
    const s=h.s,e=mepEntByHint(v,h),ok=mepSuiviOk(v,mepGeoOf(v));
    if(!e||e===s){if(ok)mepSuiviPerdu.add(h);return;}
    mepSuiviPerdu.delete(h);
    if(e.t!=='L'){q.x=e.cx;q.y=e.cy;if(ok)h.s=mepIdxSnap(e);return;}
    let o={t:'L',x1:e.bx1!=null?e.bx1:e.x1,y1:e.by1!=null?e.by1:e.y1,x2:e.bx2!=null?e.bx2:e.x2,y2:e.by2!=null?e.by2:e.y2};
    const dx=o.x2-o.x1,dy=o.y2-o.y1,L2=dx*dx+dy*dy;if(!(L2>1e-12))return;
    if(s&&s.t==='L'){
      if(mepSuiviIdentique(s,o))return;
      const ax=s.x2-s.x1,ay=s.y2-s.y1,l2=ax*ax+ay*ay,f=l2>1e-12?((q.x-s.x1)*ax+(q.y-s.y1)*ay)/l2:0,k=ax*dx+ay*dy<0?1-f:f;
      q.x=o.x1+dx*k;q.y=o.y1+dy*k;
    }else{ // plan d'avant : le point revient d'équerre sur l'axe
      const f=((q.x-o.x1)*dx+(q.y-o.y1)*dy)/L2,x=o.x1+dx*f,y=o.y1+dy*f;
      if(Math.hypot(x-q.x,y-q.y)>1e-6){q.x=x;q.y=y;}
    }
    if(ok)h.s=o;
  }
  /* cotation de perçage posée sur un trait (trou vu de côté ou en coupe) : sa pointe reste sur un trait de CE
     perçage. La paroi d'un cylindre n'a pas de nom : suivie par la forme, elle pouvait passer sur un autre trait,
     et une pointe posée à plus de 0,6 mm de son trait ne suivait rien. */
  function mepSuiviPtTrou(sh,v,d){
    const q=d.a,h=q&&q.hint,g=mepGeoOf(v);
    if(h&&h.t==='ctr'&&typeof h.i==='number'&&d.holeFid&&mepSuiviOk(v,g)){mepSuiviCtrTrou(sh,v,g,d);return;}
    if(!h||h.t!=='seg'||typeof h.i!=='number'||!d.holeFid||!mepSuiviOk(v,g))return;
    const duTrou=(e,i)=>{if(!e||e.t!=='L'||e.k==='thread'||e.k==='threadH')return false;let m=null;try{m=mepHoleAtLine(sh,v.id,e,i);}catch(x){}return !!m&&m.f.id===d.holeFid;};
    if(h.s&&!h.c&&duTrou(g.els[h.i],h.i))return;
    let best=-1,bd=Infinity;
    g.els.forEach((e,i)=>{if(!duTrou(e,i))return;const k=mepSegDist(q,e);if(k<bd-1e-9){bd=k;best=i;}});
    if(best<0)return;
    const e=g.els[best],dx=e.x2-e.x1,dy=e.y2-e.y1,t=Math.max(0,Math.min(1,((q.x-e.x1)*dx+(q.y-e.y1)*dy)/(dx*dx+dy*dy||1)));
    q.x=e.x1+dx*t;q.y=e.y1+dy*t;
    h.i=best;delete h.c;h.s=mepIdxSnap(e);mepSuiviNote(v,g,h.s,e,null);
    mepSuiviPerdu.delete(h);
  }
  /* cotation de perçage vue de bout : son cercle suivi par la forme se perdait dès que le trou bougeait de plus
     que son rayon (MERLIN-44-007 : trou déplacé de 11 mm, cotation restée dans le vide). Le perçage est connu :
     le cercle de CE perçage, de même rayon, le plus près de l'ancienne place. */
  function mepSuiviCtrTrou(sh,v,g,d){
    const q=d.a,h=q.hint,du=(e,i)=>{if(!e||(e.t!=='C'&&e.t!=='A'))return false;let m=null;try{m=mepHoleAt(sh,v.id,e,i);}catch(x){}return !!m&&m.f.id===d.holeFid;};
    const cur=h.c?null:g.els[h.i];
    if(cur&&du(cur,h.i)&&Math.hypot(cur.cx-q.x,cur.cy-q.y)<1e-6)return;
    const r0=h.s&&h.s.r!=null?h.s.r:cur?cur.r:null;
    let best=-1,bd=Infinity;
    g.els.forEach((e,i)=>{if(!du(e,i))return;const k=Math.hypot(e.cx-q.x,e.cy-q.y)+(r0!=null?20*Math.abs(e.r-r0):0);if(k<bd-1e-9){bd=k;best=i;}});
    if(best<0)return;
    const e=g.els[best];q.x=e.cx;q.y=e.cy;
    h.i=best;delete h.c;delete h.perdu;h.s=mepIdxSnap(e);mepSuiviNote(v,g,h.s,e,null);
    mepSuiviPerdu.delete(h);
  }
  /* derniers recours, quand ni le nom ni la forme ne retrouvent l'élément (V1.8.17, rejeu des plans de Fred) :
     droite : un trait de la vue sur la même droite, qui passe sous le point (arête allongée, fondue) ;
     cercle : le cercle de même rayon le plus proche, à moins de 10 mm, sans autre cercle de ce rayon à moins
     du double de cette distance (perçages en ligne : on ne choisit pas). */
  function mepSuiviSous(g,L,q){
    const dx=L.x2-L.x1,dy=L.y2-L.y1,l=Math.hypot(dx,dy);if(!(l>1e-9))return -1;
    let k=-1,bd=Infinity;
    g.els.forEach((x,i)=>{
      if(x.t!=='L'||x.k==='thread'||x.k==='threadH'||(L.k&&x.k&&L.k!==x.k&&(L.k==='hidden'||x.k==='hidden')))return;
      const ex=x.x2-x.x1,ey=x.y2-x.y1,el=Math.hypot(ex,ey);if(!(el>1e-9))return;
      if(Math.abs(dx*ey-dy*ex)/(l*el)>1e-3||Math.abs((L.x1-x.x1)*ey-(L.y1-x.y1)*ex)/el>0.01)return;
      const d=mepSegDist(q,x);if(d<0.01&&d<bd){bd=d;k=i;}
    });
    return k;
  }
  function mepSuiviCercleSeul(g,s){
    const C=g.els.filter(e=>(e.t==='C'||e.t==='A')&&Math.abs(e.r-s.r)<0.01).map(e=>[Math.hypot(e.cx-s.cx,e.cy-s.cy),e]).sort((a,b)=>a[0]-b[0]);
    if(!C.length||C[0][0]>10)return null;
    if(C.some(c=>c!==C[0]&&c[0]<2*C[0][0]&&Math.hypot(c[1].cx-C[0][1].cx,c[1].cy-C[0][1].cy)>0.01))return null;
    return C[0][1];
  }
  /* références perdues : l'arête, l'axe ou le perçage coté n'est plus dans la pièce. La cote garde sa dernière
     place et sa dernière valeur ; elle est dessinée en orange à l'écran (jamais à l'export). */
  const mepSuiviPerdu=new WeakSet(); // références (hint)
  function mepPtLost(q){return!!(q&&q.hint&&mepSuiviPerdu.has(q.hint));}
  function mepDimLost(d){
    if(!d||!(doc.mep&&doc.mep.sheets||[]).some(s=>(s.views||[]).some(v=>v&&v.id===d.vid)))return false; // vue absente : cote jamais dessinée
    if(d.kind==='hole'&&d.holeFid&&!(doc.features||[]).some(f=>f&&f.id===d.holeFid&&f.visible!==false))return true;
    return[d.a,d.b,d.o,d.o3].concat(d.pts||[]).some(mepPtLost);
  }
  // clé durable d'un axe automatique tiré de perçages (p.src) ; null sinon
  function mepSuiviAxeCle(p){
    const S=p.src||[];
    return S.length&&S.every(s=>s&&s.hole&&s.hole.fid)?p.t+(p.cls||'')+':'+S.map(s=>s.hole.fid+'/'+s.hole.pid).join(','):null;
  }
