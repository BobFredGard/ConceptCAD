/* ---------- tôlerie : forme 3D → tôle pliée (V1.20.0) ----------
   Fred, 20/12 : « L'idée est de faire la forme en 3D puis de la transformer en tôlerie via le module Tôlerie et
   obtenir des dépliés ».
   Fonction rangée comme une coque : type 'xshell', kind 'tole'. Réglages :
     base (face qui reste à plat), faces (faces ouvertes), plies / fendues (paires de faces imposées), alt (⇄),
     thick (épaisseur), ray (rayon intérieur), jeu (fentes), kf (facteur K), deja (forme déjà en tôle),
     dents (0 = non, 1 = entre parois et face à plat, 2 = toutes les fentes), dentL / dentE (longueur, écart),
     dentR (retrait du bout des dents, place du cordon de soudure ; absent = demi-épaisseur),
     detache (fond séparé des parois), morceaux (la bande des parois en 1 à 4 pièces).
   Calcul :
   - la PEAU = les faces planes atteintes depuis la base. Deux faces se touchent par une arête vive ou par un cylindre
     tangent aux deux (pli déjà arrondi). La matière est toujours du côté opposé à la normale.
   - un ARBRE de pliage relie toutes les faces gardées ; les autres arêtes sont fendues.
   - chaque face est rognée (recul du pli, recul de la fente) puis épaissie ; chaque pli est un secteur d'anneau.
   - forme déjà en tôle, plis tous arrondis : rien n'est refait, le solide est gardé tel quel.
   Le déplié (87-tolerie-deplie) relit le solide FINI avec le même graphe. */
const TOL_DEF={thick:2,ray:2,jeu:0.2,kf:0.44,detache:0,morceaux:1,dents:0,dentL:20,dentE:20};
const tolNb=(v,d)=>{const q=v==null||v===''?NaN:+v;return isFinite(q)?q:d;};
const tolFr=v=>String(Math.round((+v||0)*100)/100).replace('.',',');
function tolName(f){return 'Tôlerie · ép. '+tolFr(f.thick)+' mm · R '+tolFr(f.ray);}
const tolRetrait=f=>Math.max(0,Math.min(+f.thick||0,tolNb(f.dentR,(+f.thick||0)/2)));
function tolSig(f){return JSON.stringify([f.thick,f.ray,f.jeu,f.deja?1:0,f.alt||0].concat(f.dents?[f.dents,f.dentL,f.dentE,tolRetrait(f)]:[],f.detache?['d',f.morceaux||1]:[]));} // le reste passe par la fonction entière (featSig)
const tolAdd=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const tolNorm=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l];};
function tolTourne(v,k,t){ // v tourné de t autour de l'axe unitaire k
  const c=Math.cos(t),s=Math.sin(t),x=occCross3(k,v),d=occDot3(k,v)*(1-c);
  return [v[0]*c+x[0]*s+k[0]*d,v[1]*c+x[1]*s+k[1]*d,v[2]*c+x[2]*s+k[2]*d];
}
function tolSensPli(T,l,n0,n1,ax,th){ // +1 si n0 tourné de +th autour de ax donne n1 (n0, n1 : normales des deux faces, tournées vers le dehors du pli)
  // V1.35.1 : à 180° les deux sens donnent la même normale d'arrivée — le choix se jouait sur un arrondi de calcul (trou du pli mal placé
  // au déplié, pièce refaite refusée, selon la place de la pièce). Le sens se lit alors sur la face ronde du pli, toute du même côté de n0.
  if(th>3.05&&l.cy>=0){
    const o=T.F[l.cy].s.p,e1=occCross3(ax,n0);let s=0;
    (l.cys||[l.cy]).forEach(j=>T.F[j].loops.forEach(L=>L.segs.forEach(g=>g.p.forEach(q=>{s+=occDot3(occSub3(q,o),e1);}))));
    if(Math.abs(s)>1e-9)return s>0?1:-1;
  }
  const ec=s=>Math.hypot(...occSub3(tolTourne(n0,ax,s*th),n1));return ec(1)<ec(-1)?1:-1;
}
function tolErr(msg,faces){const e=new Error(msg);e.tolFaces=faces||[];return e;}

/* ── lecture du solide : faces, contours ordonnés, arêtes partagées ── */
function tolLire(shape,bin){
  const E=occt.TopAbs_ShapeEnum,map=occBinPush(bin,nomsCarte(shape,E.TopAbs_EDGE,E.TopAbs_FACE)),CT=occt.GeomAbs_CurveType,REV=occt.TopAbs_Orientation.TopAbs_REVERSED;
  const A=[],F=occSubShapes(shape,'TopAbs_FACE').map((f,i)=>{bin.push(f);return {i,f,s:occSurfDesc(f),loops:[]};}); // A : arête → {faces, t, pts}
  const arete=e=>{
    const k=map.FindIndex(e);if(A[k])return k;
    const c=occBinPush(bin,new occt.BRepAdaptor_Curve_2(e)),a=c.FirstParameter(),b=c.LastParameter(),ty=c.GetType(),P=t=>occXyz(c.Value(t)),o={faces:[],pts:null,t:'P'};
    if(ty===CT.GeomAbs_Line){o.t='L';o.pts=[P(a),P(b)];}
    else{
      const N=ty===CT.GeomAbs_Circle?Math.max(2,2*Math.ceil((b-a)/0.04)):96;o.pts=[];for(let j=0;j<=N;j++)o.pts.push(P(a+(b-a)*j/N));
      if(ty===CT.GeomAbs_Circle){const ci=occBinPush(bin,c.Circle());o.t='A';o.r=ci.Radius();}
    }
    A[k]=o;return k;
  };
  const d3=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
  F.forEach(q=>{
    if(q.s.k==='pl')q.n=occFaceOutNormal(q.f);
    const ow=occBinPush(bin,occt.BRepTools.OuterWire(q.f));
    occSubShapes(q.f,'TopAbs_WIRE').forEach(w0=>{
      bin.push(w0);const w=occBinPush(bin,occt.TopoDS.Wire_1(w0)),x=occBinPush(bin,new occt.BRepTools_WireExplorer_3(w,q.f)),L=[];
      while(x.More()){
        const e=occEdgeCur(x);bin.push(e);const k=arete(e);
        if(!A[k].faces.includes(q.i))A[k].faces.push(q.i);
        const p=A[k].pts.slice();if(e.Orientation_1()===REV)p.reverse();
        L.push({e:k,p});x.Next();
      }
      // remis bout à bout si une arête est lue à l'envers
      if(L.length>1)L.forEach((s,j)=>{const n=L[(j+1)%L.length],z=s.p[s.p.length-1];if(d3(z,n.p[0])>1e-4&&d3(z,n.p[n.p.length-1])<1e-4)n.p.reverse();});
      q.loops.push({out:w.IsSame(ow),segs:L});
    });
    q.loops.sort((a,b)=>(b.out?1:0)-(a.out?1:0));
    // sens d'un cylindre : normale sortante loin de l'axe (pli bombé) ou vers l'axe (pli creux)
    if(q.s.k==='cy'){const rev=q.f.Orientation_1()===REV;q.conv=q.s.direct?!rev:rev;q.ang=q.s.u1-q.s.u0;}
  });
  return {F,A};
}
const tolAire=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1];}return s/2;};
const tolPoly=segs=>segs.flatMap(s=>s.p.slice(0,-1));
function tolRepere(q){
  // repère 2D d'une face plane : x le long de sa plus longue arête droite, z = normale sortante
  let best=null,L=-1;
  q.loops[0].segs.forEach(s=>{if(s.p.length!==2)return;const d=occSub3(s.p[1],s.p[0]),l=Math.hypot(...d);if(l>L+1e-6){L=l;best=d;}});
  if(!best)best=Math.abs(q.n[2])<0.9?occCross3([0,0,1],q.n):[1,0,0];
  const x=tolNorm(tolAdd(best,q.n,-occDot3(best,q.n))),y=occCross3(q.n,x);
  return {o:q.loops[0].segs[0].p[0],x,y,n:q.n};
}
const tol2=(R,p)=>{const d=occSub3(p,R.o);return [occDot3(d,R.x),occDot3(d,R.y)];};
const tol3=(R,p)=>tolAdd(tolAdd(R.o,R.x,p[0]),R.y,p[1]);
function tolDedans(P,q){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
function tolEpaisseur(T,b){
  // épaisseur de la tôle si la forme en est déjà une : écart au plan d'en face, comparé à volume ÷ demi-surface
  if(!T.vol||!T.aire)return 0;
  const moy=2*T.vol/T.aire;let best=0,ec=1e9;
  T.F.forEach(q=>{if(!q.n||occDot3(q.n,b.n)>-0.9999)return;const d=-occDot3(occSub3(q.loops[0].segs[0].p[0],b.loops[0].segs[0].p[0]),b.n);if(d>0.05&&Math.abs(d-moy)<ec){ec=Math.abs(d-moy);best=d;}});
  return best&&moy/best>0.72&&moy/best<1.1?Math.round(best*1e4)/1e4:0;
}
// V1.35.5 : la face choisie « à plat » n'est-elle que l'épaisseur d'une pièce déjà en tôle (un chant) ? Elle tient alors tout entière
// dans l'épaisseur e d'une grande face perpendiculaire, et elle est longue (plus de 8 e : une boîte pleine posée sur un côté ne l'est pas).
function tolBaseChant(T,b){
  let lg=0;const P=[];b.loops.forEach(l=>l.segs.forEach(s=>s.p.forEach(p=>P.push(p))));
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)lg=Math.max(lg,Math.hypot(...occSub3(P[i],P[j])));
  for(const g of T.F){
    if(g===b||!g.n||g.s.k!=='pl'||Math.abs(occDot3(g.n,b.n))>0.02)continue;
    const e=tolEpaisseur(T,g);if(!(e>0)||lg<8*e)continue;
    const o=g.loops[0].segs[0].p[0];
    if(P.every(p=>{const d=-occDot3(occSub3(p,o),g.n);return d>-1e-3&&d<e*1.02+1e-3;}))return e;
  }
  return 0;
}
function tolEstChant(T,q,g,ek,ep){
  // g, voisine de q par l'arête ek, n'est-elle que l'épaisseur de la tôle (chant) ?
  const o=q.loops[0].segs[0].p[0],prof=p=>-occDot3(occSub3(p,o),q.n);
  let max=0,min=0;g.loops.forEach(l=>l.segs.forEach(s=>s.p.forEach(p=>{const d=prof(p);if(d>max)max=d;if(d<min)min=d;})));
  if(max<ep*1.02+1e-3&&min>-1e-3){
    // dans l'épaisseur : chant, sauf un pli arrondi (tangent) ou un volet à peine plié (bien plus long que l'épaisseur)
    if(g.s.k==='cy'){const w=occSub3(T.A[ek].pts[0],g.s.p);return Math.abs(occDot3(tolNorm(tolAdd(w,g.s.a,-occDot3(w,g.s.a))),q.n))<0.9995||T.A[ek].t!=='L';}
    if(g.s.k!=='pl'||T.A[ek].t!=='L')return true;
    const [u,v]=T.A[ek].pts,d=tolNorm(occSub3(v,u));let lg=0;g.loops[0].segs.forEach(s=>s.p.forEach(p=>{const w=occSub3(p,u);lg=Math.max(lg,Math.hypot(...tolAdd(w,d,-occDot3(w,d))));}));
    return lg<=3*ep;
  }
  if(g.s.k!=='pl'||T.A[ek].t!=='L')return false;
  // plus large que l'épaisseur : on regarde, le long de l'arête, jusqu'où la face descend
  const R=tolRepere(g),[a3,b3]=T.A[ek].pts,a=tol2(R,a3),b=tol2(R,b3),l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-6)return true;
  const d=[(b[0]-a[0])/l,(b[1]-a[1])/l];let w=[-d[1],d[0]];
  const w3=tolAdd(tolAdd([0,0,0],R.x,w[0]),R.y,w[1]);if(occDot3(w3,q.n)>0)w=[-w[0],-w[1]];
  const pente=Math.abs(occDot3(w3,q.n))||1e-9,S=g.loops.flatMap(L=>L.segs.flatMap(s=>s.p.slice(1).map((p,i)=>[tol2(R,s.p[i]),tol2(R,p)])));
  const sortie=t=>{
    const p=[a[0]+d[0]*t,a[1]+d[1]*t];let m=1e9;
    S.forEach(([u,v])=>{const x1=(u[0]-p[0])*d[0]+(u[1]-p[1])*d[1],x2=(v[0]-p[0])*d[0]+(v[1]-p[1])*d[1];if((x1>0)===(x2>0))return;
      const k=x1/(x1-x2),y=(u[0]+(v[0]-u[0])*k-p[0])*w[0]+(u[1]+(v[1]-u[1])*k-p[1])*w[1];if(y>1e-4&&y<m)m=y;});
    return m*pente;
  };
  const bord=l>4*ep?1.5*ep:l*0.45;
  for(let i=0;i<=8;i++)if(sortie(bord+(l-2*bord)*(i+0.013)/8.1)>ep*1.02+1e-3)return false;
  return true;
}

/* ── graphe : faces gardées et liaisons ── */
const tolCle=(a,b)=>a<b?a+'_'+b:b+'_'+a;
function tolGraphe(T,o){
  // o : {base, ouvertes:Set, ep (0 = forme pleine), ronds (déplié : seulement les plis arrondis)}
  // rend {faces:[i], liens:[{k,a,b,th,conv,r,cy,ea,eb,lon}], R:{i:repère}}
  const L=new Map(),vues=new Set([o.base]),file=[o.base],R={},attente=[],chants=new Set();
  const voisine=(i,k)=>T.A[k].faces.find(x=>x!==i);
  const refus=(msg,j)=>{if(!o.ronds)throw tolErr(msg,[j]);};
  while(file.length){
    const i=file.shift(),q=T.F[i];R[i]=tolRepere(q);
    const sens=tolAire(tolPoly(q.loops[0].segs.map(x=>({p:x.p.map(p=>tol2(R[i],p))}))))>0?1:-1;
    for(const s of q.loops[0].segs){
      const j=voisine(i,s.e);if(j===undefined||o.ouvertes.has(j))continue;
      const g=T.F[j];
      if(o.ep){
        if(chants.has(j)||(g.n&&Math.hypot(...occSub3(s.p[s.p.length-1],s.p[0]))<=o.ep*1.02))continue; // bout de chant contre bout de chant
        if(tolEstChant(T,q,g,s.e,o.ep)){if(!vues.has(j))chants.add(j);continue;}
        if(g.n&&tolEstChant(T,g,q,s.e,o.ep))continue; // ici, c'est q qui n'est qu'un chant de g
      }
      const lon=Math.hypot(...occSub3(s.p[s.p.length-1],s.p[0]));
      if(g.s.k==='pl'){
        if(T.A[s.e].t!=='L')continue;
        const th=Math.acos(Math.max(-1,Math.min(1,occDot3(q.n,g.n)))),k=tolCle(i,j);
        if(o.ronds&&th>1e-4)continue;
        let l=L.get(k);
        if(!l){const w=occCross3(tolNorm(occSub3(s.p[1],s.p[0])),q.n).map(v=>v*sens);l={k,a:i,b:j,th,conv:occDot3(w,g.n)>0,cy:-1,ea:[],eb:[],lon:0};L.set(k,l);} // w : dans la face, vers l'extérieur
        if(!l.ea.includes(s.e)){l.ea.push(s.e);l.eb.push(s.e);l.lon+=lon;}
        if(!vues.has(j)){vues.add(j);file.push(j);}
        continue;
      }
      if(g.s.k!=='cy'){refus('cette face n’est ni plane ni un pli droit : cliquez-la pour la laisser ouverte',j);continue;}
      const ax=g.s.a,rayon=p=>{const w=occSub3(p,g.s.p);return tolNorm(tolAdd(w,ax,-occDot3(w,ax)));};
      if(T.A[s.e].t==='L'&&Math.abs(occDot3(rayon(s.p[0]),q.n))>0.9995){
        // pli arrondi : l'autre face plane tangente au même cylindre
        let autre=-1;const e2=[];
        g.loops.forEach(l=>l.segs.forEach(x=>{if(T.A[x.e].t!=='L')return;const m=voisine(j,x.e);if(m===undefined||m===i||T.F[m].s.k!=='pl'||Math.abs(occDot3(rayon(x.p[0]),T.F[m].n))<0.9995)return;if(autre<0)autre=m;if(m===autre)e2.push(x.e);}));
        if(autre<0){refus('cette face arrondie ne mène à aucune face plane (tôle roulée, pas encore dépliable) : laissez-la ouverte',j);continue;}
        if(o.ouvertes.has(autre))continue; // l'autre côté est ouvert : bord libre
        const p0=tolCle(i,autre),l0=[...L.values()].find(l=>l.cy>=0&&tolCle(l.a,l.b)===p0&&occSameSurf(T.F[l.cy].s,g.s)),e1=q.loops[0].segs.filter(x=>T.A[x.e].t==='L'&&T.A[x.e].faces.includes(j)).map(x=>x.e);
        if(!l0)L.set(p0+'c'+j,{k:p0+'c'+j,a:i,b:autre,th:g.ang,conv:g.conv,r:g.s.r,cy:j,cys:[j],ea:[...new Set(e1)],eb:[...new Set(e2)],lon});
        else if(!l0.cys.includes(j)){l0.cys.push(j);const [u,v]=l0.a===i?[l0.ea,l0.eb]:[l0.eb,l0.ea];u.push(...new Set(e1));v.push(...new Set(e2));l0.lon+=lon;} // même pli, coupé en deux par une découpe
        if(!vues.has(autre)){vues.add(autre);file.push(autre);}
        continue;
      }
      if(Math.abs(occDot3(ax,q.n))>0.9999)attente.push(j); // bout d'un pli arrondi entre deux autres faces ?
      else refus('cette face courbe ne se déplie pas : cliquez-la pour la laisser ouverte',j);
    }
  }
  const liens=[...L.values()];
  attente.forEach(j=>{if(!liens.some(l=>l.cys&&l.cys.includes(j)))refus('cette face courbe n’est pas un pli entre deux faces planes : cliquez-la pour la laisser ouverte',j);});
  return {faces:[...vues],liens,R};
}
function tolCouper(A,n,fixes,poids){
  // n coupes de plus parmi les plis A (jamais ceux imposés) : la plus grande pièce la plus petite possible
  const C=A.filter(l=>!fixes.has(l)).slice(0,24);let best=null,mx=1e18;n=Math.min(n,C.length);
  const note=S=>{const P={},rac=i=>{while(P[i]!==undefined)i=P[i];return i;},W=new Map();A.forEach(l=>{if(S.includes(l))return;const a=rac(l.a),b=rac(l.b);if(a!==b)P[a]=b;});
    new Set(A.flatMap(l=>[l.a,l.b])).forEach(i=>{const r=rac(i);W.set(r,(W.get(r)||0)+poids(i));});return Math.max(...W.values());};
  const va=(i,S)=>{if(S.length===n){const v=note(S);if(v<mx*(1-1e-6)){mx=v;best=S.slice();}return;}for(let j=i;j<C.length;j++){S.push(C[j]);va(j+1,S);S.pop();}};
  va(0,[]);return A.filter(l=>!best.includes(l));
}
function tolArbres(G,base,plies,fendues,sep){ // sep : {n, poids} = fond détaché, parois en n morceaux
  // propositions d'arbres de pliage, la plus naturelle d'abord (au plus près de la face à plat)
  const libres=G.liens.filter(l=>!fendues.has(tolCle(l.a,l.b))&&!(sep&&(l.a===base||l.b===base))),autour=i=>libres.filter(l=>l.a===i||l.b===i).sort((x,y)=>y.lon-x.lon),bout=(l,i)=>l.a===i?l.b:l.a;
  const vus0=new Set([base]),pres=[],file=[base];
  const suite=sep?G.faces.filter(i=>i!==base).sort((a,b)=>sep.poids(b)-sep.poids(a)):[]; // départs des autres pièces
  do{
    while(file.length){const i=file.shift();autour(i).forEach(l=>{const j=bout(l,i);if(!vus0.has(j)){vus0.add(j);file.push(j);pres.push(l);}});}
    const k=suite.find(i=>!vus0.has(i));if(k===undefined)break;vus0.add(k);file.push(k);
  }while(1);
  if(vus0.size<G.faces.length)throw tolErr('une face ne tient plus à rien : gardez au moins un pli pour elle',G.faces.filter(i=>!vus0.has(i)));
  const long=libres.slice().sort((x,y)=>y.lon-x.lon),chaine=[],vu=new Set([base]);
  const va=i=>autour(i).forEach(l=>{const j=bout(l,i);if(vu.has(j))return;vu.add(j);chaine.push(l);va(j);});[base].concat(suite).forEach(i=>{if(i===base||!vu.has(i)){vu.add(i);va(i);}});
  const imposes=plies.slice().reverse().flatMap(k=>libres.filter(l=>tolCle(l.a,l.b)===k)),ronds=libres.filter(l=>l.cy>=0&&!l.faux),out=[],deja=new Set();
  [pres,long,chaine].forEach(ord=>{
    const P={},rac=i=>{while(P[i]!==undefined)i=P[i];return i;};let A=[];
    imposes.concat(ronds,ord,long).forEach(l=>{const a=rac(l.a),b=rac(l.b);if(a===b)return;P[a]=b;A.push(l);});
    if(sep){const trop=sep.n-(G.faces.length-1-A.length);if(trop>0)A=tolCouper(A,trop,new Set(imposes),sep.poids);}
    const sg=A.map(l=>l.k).sort().join();if(!deja.has(sg)){deja.add(sg);out.push(A);}
  });
  return out;
}

/* ── rognage d'un contour : chaque segment recule de r[i] vers l'intérieur ── */
function tolRogner(segs0,recul,nom){
  const S=segs0.map((s,i)=>({e:s.e,lien:s.lien,joint:s.joint,r:recul[i]||0,p:s.p,t:s.p.length===2?'L':'P',cr:s.cr}));
  if(S.length<2)return segs0.map(s=>Object.assign({},s));
  S.forEach(s=>{if(s.t!=='L')return;const a=s.p[0],b=s.p[1],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;s.d=[(b[0]-a[0])/l,(b[1]-a[1])/l];s.q=[a[0]-s.d[1]*s.r,a[1]+s.d[0]*s.r];});
  const droite=(s,p)=>(p[0]-s.q[0])*-s.d[1]+(p[1]-s.q[1])*s.d[0]; // distance signée à la droite reculée (+ = dedans)
  const pied=(s,p)=>{const k=(p[0]-s.q[0])*s.d[0]+(p[1]-s.q[1])*s.d[1];return [s.q[0]+s.d[0]*k,s.q[1]+s.d[1]*k];};
  const lieu=(P,Q)=>{let m=0,e=1e18;for(let j=0;j+1<P.length;j++){const u=P[j],v=P[j+1],L2=(v[0]-u[0])**2+(v[1]-u[1])**2||1e-18,k=Math.max(0,Math.min(1,((Q[0]-u[0])*(v[0]-u[0])+(Q[1]-u[1])*(v[1]-u[1]))/L2)),d=Math.hypot(u[0]+(v[0]-u[0])*k-Q[0],u[1]+(v[1]-u[1])*k-Q[1]);if(d<e-1e-9){e=d;m=j+k;}}return m;};
  for(let tour=0;tour<200;tour++){
    const n=S.length;let mort=-1;
    const J=S.map((a,i)=>{ // joint entre a et le suivant
      const b=S[(i+1)%n],V=a.p[a.p.length-1],W=b.p[0];
      if(a.t==='L'&&b.t==='L'){
        const c=a.d[0]*b.d[1]-a.d[1]*b.d[0];
        if(Math.abs(c)<1e-5){
          if(a.d[0]*b.d[0]+a.d[1]*b.d[1]<0){mort=a.lien&&!b.lien?(i+1)%n:i;return null;}
          const A=pied(a,W);
          return Math.abs(droite(b,A))<1e-6?[A,A]:[A,pied(b,W),true]; // décrochement
        }
        const k=((b.q[0]-a.q[0])*b.d[1]-(b.q[1]-a.q[1])*b.d[0])/c,P=[a.q[0]+a.d[0]*k,a.q[1]+a.d[1]*k];return [P,P];
      }
      if(a.t!=='L'&&b.t!=='L')return [V,V];
      const ln=a.t==='L'?a:b,cv=a.t==='L'?b:a;
      if(!ln.r)return [V,V];
      // droite reculée et courbe voisine : premier passage en partant du sommet
      const P=a.t==='L'?cv.p:cv.p.slice().reverse();
      for(let j=0;j+1<P.length;j++){const x=droite(ln,P[j]),y=droite(ln,P[j+1]);if(x<=1e-9&&y>=-1e-9&&y>x){const k=-x/(y-x),Q=[P[j][0]+(P[j+1][0]-P[j][0])*k,P[j][1]+(P[j+1][1]-P[j][1])*k];return [Q,Q];}}
      if(ln.r<0)return a.t==='L'?[pied(a,V),V,true]:[V,pied(b,V),true]; // droite avancée : elle ne croise pas la courbe
      mort=a.t==='L'?(i+1)%n:i;return null;
    });
    if(mort<0)S.forEach((s,i)=>{ // segment retourné : avalé par ses voisins
      if(s.t!=='L')return;const a=J[(i+n-1)%n][1],b=J[i][0],l=(b[0]-a[0])*s.d[0]+(b[1]-a[1])*s.d[1];
      if(l<1e-4&&(mort<0||(S[mort].lien&&!s.lien)))mort=i;
    });
    if(mort>=0){
      if(S[mort].lien||n<4)throw tolErr('pas la place de plier '+(nom||'')+' : réduisez le rayon ou l’épaisseur');
      S.splice(mort,1);continue;
    }
    const out=[];
    S.forEach((s,i)=>{
      const a=J[(i+n-1)%n],b=J[i];let p=[a[1],b[0]];
      if(s.t!=='L'){const k0=lieu(s.p,a[1]),k1=s.p.length&&Math.hypot(b[0][0]-s.p[s.p.length-1][0],b[0][1]-s.p[s.p.length-1][1])<1e-9?s.p.length-1:lieu(s.p,b[0]);p=k1<=k0+1e-9?null:[a[1]].concat(s.p.filter((_,j)=>j>k0+1e-6&&j<k1-1e-6),[b[0]]);}
      if(p)out.push({e:s.e,lien:s.lien,joint:s.joint,p,cr:s.cr,dec0:!!a[2],dec1:!!b[2]});
      if(b[2])out.push({e:0,p:[b[0],b[1]]});
    });
    return out;
  }
  throw tolErr('contour trop petit pour ce pli : réduisez le rayon ou l’épaisseur');
}

/* ── modèle complet ── */
function tolMesures(shape,T){T.vol=Math.abs(occShapeVolume(shape));T.aire=T.F.reduce((s,q)=>s+Math.abs(occFaceArea(q.f)),0);}
function tolModele(shape,o){
  /* o : {base, ouvertes:[faces], plies / fendues:[[face,face]], ep, ray, jeu, kf, deja (true / false / null = à deviner), alt}
     Rend {T,G,base,ep,ray,mince,deja,arbre,fentes,plaques,plis,poses,recouvre,nAlt,tel,bin} ; m.bin à libérer par l'appelant. */
  const bin=[],m={bin};
  try{
    const T=m.T=tolLire(shape,bin);tolMesures(shape,T);
    const idx=h=>h?T.F.findIndex(q=>q.f.IsSame(h)):-1;
    m.base=idx(o.base);
    if(m.base<0)throw tolErr('la face qui reste à plat n’est pas retrouvée : cliquez-la à nouveau');
    if(T.F[m.base].s.k!=='pl')throw tolErr('la face qui reste à plat doit être plane',[m.base]);
    m.mince=tolEpaisseur(T,T.F[m.base]);
    if(!m.mince&&o.deja!==false&&tolBaseChant(T,T.F[m.base]))throw tolErr('cette face est un chant (l’épaisseur de la tôle) : cliquez une grande face de la pièce',[m.base]);
    m.deja=o.deja==null?m.mince>0:!!o.deja;
    m.ep=m.deja?(m.mince||+o.ep):+o.ep;
    if(!(m.ep>0))throw tolErr('épaisseur nulle');
    m.ray=Math.max(0.05*m.ep,+o.ray||0);
    const ouv=new Set((o.ouvertes||[]).map(idx).filter(i=>i>=0));
    if(ouv.has(m.base))throw tolErr('la face qui reste à plat ne peut pas être ouverte',[m.base]);
    if(o.dents&&!(+o.jeu>=0.02))throw tolErr('les dents demandent un jeu : 0,2 mm le plus souvent');
    const G=m.G=tolGraphe(T,{base:m.base,ouvertes:ouv,ep:m.deja?m.ep:0});
    G.liens.forEach(l=>{l.faux=tolFauxPli(l,m);});
    const paire=q=>{const a=idx(q[0]),b=idx(q[1]);return a>=0&&b>=0?tolCle(a,b):null;};
    const alts=tolArbres(G,m.base,(o.plies||[]).map(paire).filter(Boolean),new Set((o.fendues||[]).map(paire).filter(Boolean)),o.detache?{n:Math.max(1,Math.min(4,+o.morceaux||1)),poids:i=>Math.abs(occFaceArea(T.F[i].f))}:null),essais=[];
    let err=null;
    alts.forEach(A=>{try{const r=tolConstruire(m,A,m.ray,Math.max(0,+o.jeu||0),o.kf,o);r.arbre=A;essais.push(r);}catch(e){if(!err)err=e;}});
    if(!essais.length)throw err;
    const bons=essais.filter(r=>!r.recouvre),L=bons.length?bons:essais;
    m.nAlt=L.length;Object.assign(m,L[((+(o.alt||0)%L.length)+L.length)%L.length]);
    m.fentes=G.liens.filter(l=>!m.arbre.includes(l));m.sep=!!o.detache;
    m.tel=m.deja&&m.mince>0&&!m.fentes.length&&m.arbre.every(l=>l.th<1e-4||(l.cy>=0&&!l.faux&&tolDeuxRayons(T,l,m.ep))); // déjà une vraie tôle pliée : rien à refaire
    return m;
  }catch(e){occDispose(bin);throw e;}
}
/* V1.24.0 (Fred : « 2 pliures ont une arête vive à la place du rayon ») : la coque arrondit d'un seul côté les angles
   rentrants (rayon = épaisseur, arête vive en face). Pris pour un pli, il donnait un rayon intérieur nul : c'est en
   fait une arête vive, remise à sa place théorique puis pliée au rayon demandé. */
const tolFauxPli=(l,m)=>l.cy>=0&&l.conv&&l.th<3.05&&l.r<m.ep*1.02&&(m.deja||l.r>m.ep*0.98);
const tolDeuxRayons=(T,l,ep)=>{ // l'autre côté de la tôle est-il arrondi sur le même axe ?
  const s=T.F[l.cy].s,r=l.conv?l.r-ep:l.r+ep;
  return r<0.02*ep||T.F.some(q=>q.s.k==='cy'&&Math.abs(q.s.r-r)<0.02*ep+1e-3&&Math.abs(occDot3(q.s.a,s.a))>0.99999&&Math.hypot(...occCross3(occSub3(q.s.p,s.p),s.a))<0.02*ep+1e-3);
};
function tolPlaques(m,dans){
  // contours 2D des faces (extérieur dans le sens direct), chaque segment relié à sa liaison (joint) et à son pli (lien)
  const {T,G}=m,par=new Map(),out=new Map();
  G.liens.forEach(l=>{l.ea.forEach(e=>par.set(l.a+':'+e,l));l.eb.forEach(e=>par.set(l.b+':'+e,l));});
  G.faces.forEach(i=>{
    const R=G.R[i],loops=T.F[i].loops.map((L,k)=>{
      const a=L.segs.map(s=>({e:s.e,p:s.p.map(p=>tol2(R,p)),cr:T.A[s.e].t==='A'?T.A[s.e].r:0})),pos=tolAire(tolPoly(a))>0;
      return pos===(k===0)?a:a.reverse().map(s=>Object.assign(s,{p:s.p.slice().reverse()}));
    });
    loops[0].forEach(s=>{const l=par.get(i+':'+s.e);if(!l)return;s.joint=l;s.lien=dans.has(l)?l:null;});
    // bout d'un faux pli : l'arc s'en va, ses deux voisins se rejoignent au sommet (tolRogner)
    const faux=s=>!s.joint&&s.cr&&G.liens.some(l=>l.faux&&l.cys.some(j=>T.A[s.e].faces.includes(j)));
    out.set(i,{i,R,brut:loops[0].filter(s=>!faux(s)),trous:loops.slice(1)});
  });
  return out;
}
/* ── dents d'assemblage (V1.24.0) ──
   Fred : « des dents entre les parois et le fond, qui permettent de positionner les 2 parties au 0,2 mm près en
   laissant du jeu », 15 à 20 mm de long, écartées de 15 à 20 mm, réglables. Les deux bords d'une fente reculent de
   `creux` ; les dents de l'un vont jusqu'à `bout` (en retrait du dehors de l'autre) dans les creux de l'autre. Le jeu est
   laissé sur chaque flanc et au fond des creux. Fred : « que les bords des dents du fond soient rentrés de la moitié
   de l'épaisseur pour la soudure future », puis « toutes les dents » ; au droit d'un pli, le fond ressort et suit l'arrondi. */
function tolDent(m,l,o,jeu){
  if(!o||!o.dents||l.th<0.69||l.th>2.45||(+o.dents===1&&l.a!==m.base&&l.b!==m.base))return null;
  const c=Math.cos(l.th),s=Math.sin(l.th),ep=m.ep,r=tolRetrait({thick:ep,dentR:o.dentR})/s,q=l.conv?{bout:ep*Math.max(0,-c)/s,creux:(ep+jeu+ep*Math.max(0,-c))/s}:{bout:ep*(Math.max(0,c)-1)/s,creux:(jeu+ep*Math.max(0,c))/s};
  q.bout+=r;return q; // bout des dents, rentré pour la soudure
}
function tolMale(m,l){ // des deux tôles d'une fente, celle qui va jusqu'au dehors et porte les creux : le fond, puis ce qui lui est parallèle
  const r=i=>i===m.base?0:Math.abs(occDot3(m.T.F[i].n,m.T.F[m.base].n))>0.999?1:2,a=r(l.a),b=r(l.b);
  return a<b||(a===b&&l.a<l.b)?l.a:l.b;
}
function tolRangDents(lo,hi,o,ep){
  // dents de la paroi, réparties de bout en bout : longueur exacte, écart ajusté pour tomber juste, demi-écart à chaque bout
  const H=hi-lo,mini=Math.max(5,2*ep),L=Math.max(mini,+o.dentL||TOL_DEF.dentL),E=Math.max(mini,+o.dentE||TOL_DEF.dentE);
  let n=Math.max(1,Math.round(H/(L+E)));while(n>1&&(H-n*L)/n<0.6*E)n--;
  const l=Math.min(L,H/2),p=H/n,A=[];if(l<mini)return A; // bord trop court : le fond ressort sur toute sa longueur
  for(let i=0;i<n;i++)A.push([lo+p*(i+0.5)-l/2,lo+p*(i+0.5)+l/2]);
  return A;
}
function tolArrondirCoins(m,P,dans,dehors,ret){
  // coin d'une tôle qui passe sous un pli : il suit l'arrondi du dehors ; dehors(pli) = son rayon extérieur
  const S=P.segs;
  for(let i=0;i<S.length;i++){
    const s=S[i],t=S[(i+1)%S.length],ls=s.joint,lt=t.joint;if(!ls||!lt||ls===lt||dans.has(ls)||dans.has(lt)||tolMale(m,ls)!==P.i||tolMale(m,lt)!==P.i||s.p.length!==2||t.p.length!==2)continue;
    const autre=l=>l.a===P.i?l.b:l.a,u=autre(ls),v=autre(lt),pl=m.G.liens.find(l=>dans.has(l)&&l.th>1e-4&&tolCle(l.a,l.b)===tolCle(u,v));if(!pl)continue;
    const dir=q=>{const x=q.p[1][0]-q.p[0][0],y=q.p[1][1]-q.p[0][1],l=Math.hypot(x,y);return [x/l,y/l,l];},a=dir(s),b=dir(t),cr=a[0]*b[1]-a[1]*b[0],ph=Math.atan2(Math.abs(cr),a[0]*b[0]+a[1]*b[1]),R=dehors(pl,ls)+(cr>0?-1:1)*ret,k=R*Math.tan(ph/2);
    if(R<0.05||ph<1e-3||k>a[2]*0.45||k>b[2]*0.45)continue;
    const V=s.p[1],A=[V[0]-a[0]*k,V[1]-a[1]*k],sg=cr>0?1:-1,C=[A[0]-a[1]*R*sg,A[1]+a[0]*R*sg],a0=Math.atan2(A[1]-C[1],A[0]-C[0]),N=Math.max(2,2*Math.ceil(ph/0.08)),p=[];
    for(let j=0;j<=N;j++){const w=a0+sg*ph*j/N;p.push([C[0]+R*Math.cos(w),C[1]+R*Math.sin(w)]);}
    s.p=[s.p[0],p[0]];t.p=[p[N],t.p[1]];S.splice(i+1,0,{e:0,p,cr:R});i++;
  }
}
function tolPoserDents(P,s,D,h,d){ // le segment droit s du contour de P devient crénelé : chaque intervalle de D sort de h
  const k=P.segs.indexOf(s),[a,b]=s.p,ua=occDot3(tol3(P.R,a),d),ub=occDot3(tol3(P.R,b),d),l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[(b[1]-a[1])/l*h,-(b[0]-a[0])/l*h];
  const at=(u,z)=>{const t=(u-ua)/(ub-ua);return [a[0]+(b[0]-a[0])*t+(z?n[0]:0),a[1]+(b[1]-a[1])*t+(z?n[1]:0)];},pts=[a];
  (ua<ub?D:D.map(q=>[q[1],q[0]]).reverse()).forEach(([u,v])=>pts.push(at(u),at(u,1),at(v,1),at(v)));pts.push(b);
  P.segs.splice(k,1,...pts.slice(1).map((p,i)=>({e:s.e,p:[pts[i],p]})));
}
function tolConstruire(m,arbre,ray,jeu,kf,o){
  const {T,ep}=m,dans=new Set(arbre),tg=l=>Math.tan(Math.min(l.th,3.05)/2),info=l=>{ // rs : rayon de la peau, sb : recul
    if(l.th<1e-4)return {rs:0,sb:0};
    if(l.cy>=0&&!l.faux)return {rs:l.r,sb:0};
    if(l.th>3.05)throw tolErr('pli trop fermé entre ces deux faces',[l.a,l.b]);
    const rs=l.conv?ray+ep:ray;return {rs,sb:(rs-(l.faux?l.r:0))*tg(l)}; // faux pli : la face s'arrête déjà à r·tg du sommet
  };
  const plaques=tolPlaques(m,dans);
  // pièces : le fond d'abord, puis les autres, de la plus grande face de chacune
  const comp=new Map(),racines=[];
  [m.base].concat(m.G.faces.slice().sort((a,b)=>Math.abs(occFaceArea(T.F[b].f))-Math.abs(occFaceArea(T.F[a].f)))).forEach(i=>{
    if(comp.has(i))return;const c=racines.length,file=[i];racines.push(i);comp.set(i,c);
    while(file.length){const k=file.shift();arbre.forEach(l=>{const j=l.a===k?l.b:l.b===k?l.a:-1;if(j>=0&&!comp.has(j)){comp.set(j,c);file.push(j);}});}
  });
  if(o&&o.dents)plaques.forEach(P=>{ // coin arrondi entre deux bords à dents : refait ensuite au bon rayon (tolArrondirCoins)
    const L=P.brut,n=L.length,d=s=>s.joint&&!dans.has(s.joint)&&tolDent(m,s.joint,o,jeu);if(n>3)P.brut=L.filter((s,i)=>s.joint||!s.cr||!d(L[(i+n-1)%n])||!d(L[(i+1)%n]));
  });
  const recul=(s,i)=>{const l=s.joint;if(!l||s.libre)return 0;if(dans.has(l))return info(l).sb;const q=tolDent(m,l,o,jeu);return (q?(tolMale(m,l)===i?q.bout:q.creux):(l.conv?ep*tg(l):0)+jeu/2)-(l.cy>=0?l.r*tg(l):0);}; // fente d'un arrondi : l'arête vive, à r·tg de là
  const rogne=()=>plaques.forEach(P=>{try{P.segs=tolRogner(P.brut,P.brut.map(s=>recul(s,P.i)),'cette face');}catch(e){if(!(e.tolFaces||[]).length)e.tolFaces=[P.i];throw e;}});
  rogne();
  const dirDe=l=>{const a=T.A[l.ea[0]].pts;return tolNorm(occSub3(a[1],a[0]));};
  const inter=(P,l,d)=>P.segs.filter(s=>s.lien===l).map(s=>{
    const [x,y]=s.p.map(p=>occDot3(tol3(P.R,p),d)),inv=x>y;let lo=Math.min(x,y),hi=Math.max(x,y);
    if(l.cy<0||l.faux){if(inv?s.dec1:s.dec0)lo+=ep;if(inv?s.dec0:s.dec1)hi-=ep;} // décrochement : dégagement d'une épaisseur, la tôle ne se déchire pas
    return {lo,hi,s};
  });
  // volet plus étroit que la face qui le porte : le pli ne mord que sur sa largeur
  let refait=false;
  arbre.forEach(l=>{
    if((l.cy>=0&&!l.faux)||l.th<1e-4||l.ea.length>1)return;const d=dirDe(l),seuil=info(l).sb+ep+0.01;
    [[l.a,l.b],[l.b,l.a]].forEach(([x,y])=>{
      const P=plaques.get(x),Ix=inter(P,l,d)[0],Iy=inter(plaques.get(y),l,d)[0];if(!Ix||!Iy)return;
      const c0=Iy.lo-Ix.lo>seuil?Iy.lo-ep:-1e18,c1=Ix.hi-Iy.hi>seuil?Iy.hi+ep:1e18;if(c0<-1e17&&c1>1e17)return;
      const k=P.brut.findIndex(s=>s.lien===l);if(k<0)return;const s=P.brut[k],a=occDot3(tol3(P.R,s.p[0]),d),b=occDot3(tol3(P.R,s.p[1]),d);
      const at=u=>{const t=(u-a)/(b-a);return [s.p[0][0]+(s.p[1][0]-s.p[0][0])*t,s.p[0][1]+(s.p[1][1]-s.p[0][1])*t];};
      const us=[a].concat([c0,c1].filter(u=>Math.abs(u)<1e17).sort((u,v)=>a<b?u-v:v-u),[b]),N=[];
      for(let j=0;j+1<us.length;j++){const mi=(us[j]+us[j+1])/2,libre=mi<c0||mi>c1;N.push({e:s.e,p:[at(us[j]),at(us[j+1])],joint:l,lien:libre?null:l,libre,cr:0});}
      P.brut.splice(k,1,...N);refait=true;
    });
  });
  if(refait)rogne();
  if(arbre.some(l=>l.cy<0&&l.th>1e-4)||m.G.liens.length>arbre.length)plaques.forEach(P=>{const K=tolPoly(P.segs);if(P.trous.some(t=>tolPoly(t).some(p=>!tolDedans(K,p))))throw tolErr('un trou est trop près d’un pli ou d’une fente : éloignez-le, ou percez-le après la tôlerie',[P.i]);});
  // plis : intervalle commun aux deux faces
  const plis=arbre.map(l=>{
    const {rs}=info(l),d=dirDe(l);
    if(l.th<1e-4)return {l,d,th:0,rs:0,rin:0,conv:true,seg:[]};
    const IA=inter(plaques.get(l.a),l,d),IB=inter(plaques.get(l.b),l,d),seg=[];
    IA.forEach(x=>IB.forEach(y=>{const lo=Math.max(x.lo,y.lo),hi=Math.min(x.hi,y.hi);if(hi-lo>0.2)seg.push({lo,hi});}));
    if(!seg.length)throw tolErr('pas la place de plier entre ces deux faces : réduisez le rayon ou l’épaisseur',[l.a,l.b]);
    const rin=l.conv?rs-ep:rs;
    if(rin<-1e-6)throw tolErr('l’arrondi de ce pli (R '+tolFr(rs)+') est plus petit que l’épaisseur',l.cy>=0?[l.cy]:[l.a,l.b]);
    return {l,d,th:l.th,rs,rin:Math.max(0,rin),conv:l.conv,seg,pa:tol3(plaques.get(l.a).R,IA[0].s.p[0]),pb:tol3(plaques.get(l.b).R,IB[0].s.p[0])};
  });
  // dents : la tôle mâle va jusqu'au bout des dents et reçoit les creux ; l'autre est en retrait et porte les dents
  let nd=0;
  if(o&&o.dents){
    plaques.forEach(P=>tolArrondirCoins(m,P,dans,(p,f)=>{const rs=info(p).rs;return f.conv?rs:p.conv?rs-ep:rs+ep;},tolRetrait({thick:ep,dentR:o.dentR})));
    m.G.liens.forEach(l=>{
      const q=!dans.has(l)&&tolDent(m,l,o,jeu);if(!q)return;
      const d=dirDe(l),f=tolMale(m,l),w=l.a===f?l.b:l.a,W=plaques.get(w),B=plaques.get(f),bords=P=>P.segs.filter(s=>s.joint===l&&s.p.length===2).map(s=>{const [x,y]=s.p.map(p=>occDot3(tol3(P.R,p),d));return {lo:Math.min(x,y),hi:Math.max(x,y),s,D:[]};}),IW=bords(W),IB=bords(B);
      IW.forEach(x=>IB.forEach(y=>{const t=tolRangDents(Math.max(x.lo,y.lo),Math.min(x.hi,y.hi),o,ep);x.D.push(...t);y.D.push(...t.map(([u,v])=>[u-jeu,v+jeu]));nd+=t.length;}));
      [[W,IW,q.creux-q.bout],[B,IB,q.bout-q.creux]].forEach(([P,I,k])=>I.forEach(x=>{if(x.D.length)tolPoserDents(P,x.s,x.D.sort((a,b)=>a[0]-b[0]),k,d);}));
    });
  }
  const r={plaques,plis,nDents:nd,comp,racines};
  r.poses=tolPoser(m,plaques,plis,kf,racines);r.recouvre=tolRecouvre(r);
  return r;
}
function tolLongPli(p,ep,kf){return p.th*(p.rin+tolNb(kf,TOL_DEF.kf)*ep);} // longueur à plat d'un pli : arc de la fibre neutre
function tolPoser(m,plaques,plis,kf,racines){ // chaque pièce a sa propre feuille
  // position à plat de chaque face : transformation du repère 2D de la face vers la feuille
  const file=(racines||[m.base]).slice(),M=new Map(file.map(i=>[i,{o:[0,0],x:[1,0],y:[0,1]}]));
  const ap=M.ap=(t,p)=>[t.o[0]+t.x[0]*p[0]+t.y[0]*p[1],t.o[1]+t.x[1]*p[0]+t.y[1]*p[1]],lin=(t,R,v)=>{const a=occDot3(v,R.x),b=occDot3(v,R.y);return [t.x[0]*a+t.y[0]*b,t.x[1]*a+t.y[1]*b];};
  const dedans=(k,l)=>{const P=plaques.get(k),s=P.brut.find(x=>x.joint===l),a=s.p[0],b=s.p[1],n=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return tolAdd(tolAdd([0,0,0],P.R.x,-(b[1]-a[1])/n),P.R.y,(b[0]-a[0])/n);};
  while(file.length){
    const i=file.shift(),t=M.get(i),Ra=plaques.get(i).R;
    plis.forEach(p=>{
      const inv=p.l.b===i;if(p.l.a!==i&&!inv)return;const j=inv?p.l.a:p.l.b;if(M.has(j))return;
      const Rb=plaques.get(j).R,d=p.d,e0=m.T.A[p.l.ea[0]].pts[0],pa=p.th?(inv?p.pb:p.pa):e0,pb=p.th?(inv?p.pa:p.pb):e0;
      const wb=dedans(j,p.l),D=lin(t,Ra,d),W=lin(t,Ra,dedans(i,p.l).map(v=>-v)),BA=p.th?tolLongPli(p,m.ep,kf):0; // W : sort de la face i vers le pli ; wb : entre dans la face j
      const q0=ap(t,tol2(Ra,tolAdd(pa,d,occDot3(occSub3(pb,pa),d)))),or=[q0[0]+W[0]*BA,q0[1]+W[1]*BA]; // où tombe pb
      const dir=v=>{const a=occDot3(v,d),b=occDot3(v,wb);return [D[0]*a+W[0]*b,D[1]*a+W[1]*b];},x=dir(Rb.x),y=dir(Rb.y),b2=tol2(Rb,pb);
      M.set(j,{o:[or[0]-x[0]*b2[0]-y[0]*b2[1],or[1]-x[1]*b2[0]-y[1]*b2[1]],x,y});
      p.de=i;p.vers=j;p.plat={D,W,BA,q:ap(t,tol2(Ra,pa)),u0:occDot3(pa,d)};
      file.push(j);
    });
  }
  return M;
}
const tolSurPli=(p,u,w)=>{const {D,W,q,u0}=p.plat;return [q[0]+D[0]*(u-u0)+W[0]*w,q[1]+D[1]*(u-u0)+W[1]*w];}; // u le long du pli, w en travers
function tolSeCroisent(P,Q){
  const bx=K=>K.reduce((b,p)=>[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])],[1e18,1e18,-1e18,-1e18]),a=bx(P),b=bx(Q),e=0.02;
  if(a[2]<b[0]+e||b[2]<a[0]+e||a[3]<b[1]+e||b[3]<a[1]+e)return false;
  const cr=(o,u,v)=>((u[0]-o[0])*(v[1]-o[1])-(u[1]-o[1])*(v[0]-o[0]))/(Math.hypot(u[0]-o[0],u[1]-o[1])||1);
  for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length];for(let j=0;j<Q.length;j++){const u=Q[j],v=Q[(j+1)%Q.length],x=cr(p,q,u),y=cr(p,q,v),z=cr(u,v,p),w=cr(u,v,q);if(((x>e&&y<-e)||(x<-e&&y>e))&&((z>e&&w<-e)||(z<-e&&w>e)))return true;}}
  const bord=(K,q)=>K.some((u,i)=>{const v=K[(i+1)%K.length],L2=(v[0]-u[0])**2+(v[1]-u[1])**2||1e-18,t=Math.max(0,Math.min(1,((q[0]-u[0])*(v[0]-u[0])+(q[1]-u[1])*(v[1]-u[1]))/L2));return Math.hypot(u[0]+(v[0]-u[0])*t-q[0],u[1]+(v[1]-u[1])*t-q[1])<e;});
  const net=(K,q)=>tolDedans(K,q)&&!bord(K,q);
  const un=(K,H)=>K.some((p,i)=>{const n=K[(i+1)%K.length];return net(H,p)||net(H,[(p[0]+n[0])/2,(p[1]+n[1])/2]);});
  const g=K=>[K.reduce((s,p)=>s+p[0],0)/K.length,K.reduce((s,p)=>s+p[1],0)/K.length],c=g(P),h=g(Q);
  return un(P,Q)||un(Q,P)||(net(P,c)&&net(Q,c))||(net(P,h)&&net(Q,h)); // le dernier : deux contours exactement superposés
}
function tolRecouvre(r){
  // deux morceaux l'un sur l'autre une fois à plat ? rend les deux faces, sinon null
  const L=[];
  r.plaques.forEach((P,i)=>{const t=r.poses.get(i);if(t)L.push({f:i,c:r.comp&&r.comp.get(i),P:tolPoly(P.segs).map(p=>r.poses.ap(t,p))});});
  r.plis.forEach(p=>{if(p.th&&p.plat)p.seg.forEach(s=>L.push({f:p.vers,c:r.comp&&r.comp.get(p.vers),P:[[s.lo,0],[s.hi,0],[s.hi,p.plat.BA],[s.lo,p.plat.BA]].map(([u,w])=>tolSurPli(p,u,w))}));});
  for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)if(L[i].c===L[j].c&&tolSeCroisent(L[i].P,L[j].P))return [L[i].f,L[j].f];
  return null;
}

/* ── solide plié ── */
function tolFil(segs,bin){
  // contour fermé : [{p:[points 3D], arc}] — un arc est refait exact
  const mk=occBinPush(bin,new occt.BRepBuilderAPI_MakeWire_1()),P=p=>occBinPush(bin,new occt.gp_Pnt_3(p[0],p[1],p[2])),lg=(u,v)=>Math.hypot(u[0]-v[0],u[1]-v[1],u[2]-v[2]);
  const add=e=>{mk.Add_1(occBinPush(bin,e.Edge()));if(!mk.IsDone())throw new Error('contour de tôle ouvert');};
  const arc=(u,c,v)=>{const g=occBinPush(bin,new occt.GC_MakeArcOfCircle_4(P(u),P(c),P(v)));add(occBinPush(bin,new occt.BRepBuilderAPI_MakeEdge_24(occBinPush(bin,new occt.Handle_Geom_Curve_2(occBinPush(bin,g.Value()).get())))));};
  segs.forEach(s=>{
    const n=s.p.length,h=n>>1;
    if(s.arc&&n>2){if(n>150){arc(s.p[0],s.p[h>>1],s.p[h]);arc(s.p[h],s.p[(h+n-1)>>1],s.p[n-1]);}else arc(s.p[0],s.p[h],s.p[n-1]);return;} // arcs de plus d'un demi-tour en deux
    for(let i=0;i+1<n;i++)if(lg(s.p[i],s.p[i+1])>1e-6)add(occBinPush(bin,new occt.BRepBuilderAPI_MakeEdge_3(P(s.p[i]),P(s.p[i+1]))));
  });
  return occBinPush(bin,mk.Wire());
}
function tolPrisme(segs,v,bin){
  const fm=occBinPush(bin,new occt.BRepBuilderAPI_MakeFace_15(tolFil(segs,bin),true));if(!fm.IsDone())throw new Error('face de tôle impossible');
  const pr=occBinPush(bin,new occt.BRepPrimAPI_MakePrism_1(occBinPush(bin,fm.Face()),occBinPush(bin,new occt.gp_Vec_4(v[0],v[1],v[2])),false,true));pr.Build();
  if(!pr.IsDone())throw new Error('épaisseur de tôle impossible');
  return pr.Shape();
}
function tolSolide(m){
  if(m.recouvre)throw tolErr('une fois à plat, deux morceaux se recouvrent : fendez une autre arête ou laissez une face ouverte',m.recouvre);
  m.plis.forEach(p=>{ // pli arrondi d'une forme à refaire : il doit être un simple rectangle
    if(p.l.cy<0||p.l.faux)return;const q=m.T.F[p.l.cy];if(q.loops.length>1||q.loops[0].segs.length!==4||p.l.cys.length>1)throw tolErr('ce pli arrondi est percé ou découpé : percez-le après la tôlerie',[p.l.cy]);
  });
  const bin=[],L=[],ep=m.ep;let vol=0;
  const garde=s=>{vol+=Math.abs(occShapeVolume(s));L.push(s);};
  try{
    m.plaques.forEach(P=>{
      const n=P.R.n,en3=(segs,k)=>segs.map(s=>({p:s.p.map(p=>tolAdd(tol3(P.R,p),n,k)),arc:!!s.cr}));let s=tolPrisme(en3(P.segs,0),n.map(x=>-x*ep),bin);
      P.trous.forEach(t=>{const h=tolPrisme(en3(t,ep),n.map(x=>-x*3*ep),bin),c=occCut(s,h);occFree(h);occFree(s);s=c;});
      garde(s);
    });
    m.plis.forEach(p=>{
      if(!p.th)return;
      const na=m.T.F[p.l.a].n,nb=m.T.F[p.l.b].n,c=p.conv?-1:1,rb=p.conv?p.rs-ep:p.rs+ep,d=p.d,sg=tolSensPli(m.T,p.l,na.map(x=>-c*x),nb.map(x=>-c*x),d,p.th);
      p.seg.forEach(s=>{
        const C=tolAdd(tolAdd(p.pa,d,s.lo-occDot3(p.pa,d)),na,c*p.rs),pt=(r,k)=>r<1e-6?C:tolAdd(C,tolTourne(na,d,sg*p.th*k),-c*r),arc=(r,k0,k1)=>({arc:true,p:[k0,(k0+k1)/2,k1].map(k=>pt(r,k))});
        const prof=[arc(p.rs,0,1),{p:[pt(p.rs,1),pt(rb,1)]}];if(rb>1e-6)prof.push(arc(rb,1,0));prof.push({p:[pt(rb,0),pt(p.rs,0)]});
        garde(tolPrisme(prof,d.map(x=>x*(s.hi-s.lo)),bin));
      });
    });
    let s=L.shift();while(L.length){const q=L.shift(),n=occFuse(s,q);occFree(q);occFree(s);s=n;}
    const u=occUnify(s);if(u!==s)occFree(s);
    if(Math.abs(Math.abs(occShapeVolume(u))-vol)>1e-3*vol||!occCoqueValide(u)){occFree(u);throw tolErr('les volets se touchent une fois pliés : augmentez le jeu des fentes ou réduisez le rayon');}
    return u;
  }finally{L.forEach(occFree);occDispose(bin);}
}

/* ── rejeu (occApplyCoque, 20-10) : {shape,warnings[,fatal]} ; l'entrée est libérée si le solide change ── */
function tolOptions(shape,f,hs){
  const g=r=>{if(!r)return null;let h=null;try{h=occFindFace(shape,r);}catch(e){}if(h)hs.push(h);return h;},ouvertes=(f.faces||[]).map(g),paires=L=>(L||[]).map(q=>[g(q[0]),g(q[1])]),plies=paires(f.plies),fendues=paires(f.fendues);
  // V1.35.1 : aretesPerdues = plis et fentes choisis à la main dont une face n'est plus retrouvée (tolModele les écarte : ils étaient abandonnés sans rien dire)
  return {base:g(f.base),ouvertes:ouvertes.filter(Boolean),perdues:ouvertes.filter(h=>!h).length,plies,fendues,aretesPerdues:plies.concat(fendues).filter(q=>!q[0]||!q[1]).length,
    ep:f.thick,ray:f.ray,jeu:tolNb(f.jeu,TOL_DEF.jeu),kf:tolNb(f.kf,TOL_DEF.kf),deja:f.deja,alt:f.alt||0,dents:+f.dents||0,dentL:f.dentL,dentE:f.dentE,dentR:f.dentR,detache:!!f.detache,morceaux:+f.morceaux||1};
}
function occApplyTole(result,f){
  const hs=[],warnings=[];let m=null;
  try{
    const o=tolOptions(result,f,hs),t=(f.faces||[]).length+1+o.plies.length+o.fendues.length;
    f._m={m:t-o.perdues-(o.base?0:1)-o.aretesPerdues,t};
    if(o.perdues)warnings.push(o.perdues+' face(s) ouverte(s) introuvable(s) sur la pièce courante');
    if(o.aretesPerdues)warnings.push(o.aretesPerdues+' arête(s) choisie(s) à la main introuvable(s) sur la pièce courante');
    m=tolModele(result,o);
    f._base=occFaceRef(o.base); // place du jour de la face à plat, pour le déplié
    f._ep=m.ep; // V1.35.1 : épaisseur du jour (pièce déjà en tôle : remesurée à chaque rejeu, f.thick date de la validation), pour le déplié
    const s=m.tel?result:tolSolide(m);
    if(!m.tel&&m.racines.length>1)f._pieces=m.racines.map(i=>({pos:occFaceRef(m.T.F[i].f).pos,n:m.T.F[i].n}));else delete f._pieces; // une face de chaque pièce, pour le déplié
    delete f._err;
    if(s!==result)occFree(result);
    return {shape:s,warnings};
  }catch(e){
    f._err=(e&&e.message)||String(e);delete f._ep;
    return {shape:result,warnings:['tôlerie impossible — '+f._err],fatal:true};
  }finally{hs.forEach(occFree);if(m)occDispose(m.bin);}
}
