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
     trou bouge. sk (trou d'origine + rang) le désigne durablement ; sinon l'axe le plus proche de
     l'ancienne position, lue dans la clé. H : porteur {ak, sk}, mis à jour. */
  function mepSuiviAxeAuto(sh,v,H){
    const L=mepAxisLines(sh,v),ak=String(H.ak||'');
    if(ak[0]!=='a')return L.find(p=>p.ak===ak)||null;
    const ok=mepSuiviOk(v,mepGeoOf(v));
    let e=(H.sk&&L.find(p=>p.sk===H.sk))||L.find(p=>p.ak===ak)||null;
    if(!e&&ok){
      const c=ak.slice(1).split('#')[0].split(',').map(Number),A=L.filter(p=>p.ak[0]==='a');
      if(c.length===4)e=mepAxisTrackLine({els:A.filter(p=>p.t==='L')},{x1:c[0],y1:c[1],x2:c[2],y2:c[3]},null);
      else if(c.length===3){let bc=Math.max(3,c[2]);A.forEach(p=>{if(p.t!=='C'&&p.t!=='A')return;const d=Math.hypot(p.cx-c[0],p.cy-c[1])+Math.abs(p.r-c[2]);if(d<bc){bc=d;e=p;}});}
    }
    if(e&&ok){H.ak=e.ak;if(e.sk)H.sk=e.sk;}
    return e;
  }
  // clé durable d'un axe automatique tiré de perçages (p.src) ; null sinon
  function mepSuiviAxeCle(p){
    const S=p.src||[];
    return S.length&&S.every(s=>s&&s.hole&&s.hole.fid)?p.t+(p.cls||'')+':'+S.map(s=>s.hole.fid+'/'+s.hole.pid).join(','):null;
  }
