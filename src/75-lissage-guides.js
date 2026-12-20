/* ═══════════════════════════════════════════════════════════════════════════
   COURBES GUIDES D'UN LISSAGE (V1.26.0) — la peau passe par les sections ET suit des courbes.
   f.guides = [esquisses, à plat ou 3D] ; chaque chaîne ouverte d'une esquisse est une guide
   (une vue de face avec ses deux silhouettes = deux guides).

   BRepOffsetAPI_ThruSections ne connaît pas les guides. Entre deux sections, on calcule donc des
   sections intermédiaires qui passent par les guides, et le lissage passe par toutes :
     · niveau s (0 → 1) entre deux sections : plans du faisceau mené par leurs deux plans (plans
       parallèles : simple décalage ; plans inclinés : ils tournent autour de leur droite commune) ;
     · contour de base : chaque point suit sa courbe d'une section à l'autre (droite entre deux
       sections, spline au-delà), coupée par le plan du niveau ;
     · déformation dans ce plan : la plus petite application affine qui amène le contour sur les
       guides (2 guides : étirement dans leur direction seulement ; un côté plat reste plat), puis le
       reste réparti en cosinus d'une guide à la suivante. Une seule guide : le côté opposé ne bouge pas.
   Autant de sections que nécessaire pour suivre les guides à LG_PREC. Sans guide, rien ne change.
   ═══════════════════════════════════════════════════════════════════════════ */
const LG_TOL=0.05;   // mm : écart toléré entre une guide et une section (réparti ensuite, sans marche)
const LG_PREC=0.003; // mm : écart visé entre la peau et les guides
const LG_PAS=64;     // échantillons d'une guide entre deux sections

const lgD=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const lgSub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const lgDot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const lgMad=(a,u,k)=>[a[0]+u[0]*k,a[1]+u[1]*k,a[2]+u[2]*k];
const lgCross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const lgUnit=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l];};
const lgMm=v=>(+v).toFixed(2).replace('.',',')+' mm';
const lgFrac=u=>u-Math.floor(u);

// f.guides : « esquisse » (toutes ses courbes) ou « esquisse#trait » (la courbe qui contient ce trait, V1.31.0)
function loftGuideRefs(f){return f&&Array.isArray(f.guides)?f.guides.filter(Boolean):[];}
const lgRefId=r=>String(r).split('#')[0];
function loftGuideIds(f){return[...new Set(loftGuideRefs(f).map(lgRefId))];}

// esquisse 3D → une esquisse par groupe de traits qui se touchent par leurs bouts (V1.31.0)
function lgMorceaux(e3){
  const R=e3cTraits(e3),G=[];
  while(R.length){
    const g=[R.shift()],b=new Set(e3cEnds(g[0]));
    for(let i=0;i<R.length;)if(e3cEnds(R[i]).some(p=>b.has(p))){e3cEnds(R[i]).forEach(p=>b.add(p));g.push(R.splice(i,1)[0]);i=0;}else i++;
    G.push(Object.assign({},e3,{lines:g.filter(e=>e.t==null),ents:g.filter(e=>e.t!=null)}));
  }
  return G.length?G:[e3];
}
// chaînes d'une esquisse → {nom, G:[{T:[{id, ouvert, at(t)}], closed | err}]} ou {err}
function lgGroupes(id){
  const e3=swE3(id);
  if(e3)return{nom:e3.name,G:lgMorceaux(e3).map(g=>{
    const trait=(e,inv)=>{const k=e3cCurve(e3,e),b=e3cEnds(e);return{id:e.id,ouvert:b.length===2&&b[0]!==b[1],at:t=>k.at(inv?1-t:t)};};
    const c=e3cChaine(g,null);
    return c.err?{T:e3cTraits(g).map(e=>trait(e,false)),err:c.err}:{T:c.chain.map(({e,inv})=>trait(e,inv)),closed:c.closed};
  })};
  const sk=doc.sketches.find(s=>s.id===id);
  if(!sk)return{err:'esquisse d’une guide introuvable'};
  return{nom:sk.name,G:pgChains(Object.assign({},sk,{entities:(sk.entities||[]).filter(e=>e&&!skHorsProfil(sk,e))})).map(c=>({closed:c.closed,T:c.segs.map(g=>{
    const o={id:g.e.id,ouvert:!!pgEnds(g.e)};
    if(g.e.t==='spline'){const bs=skSplineFit(sk,g.e);
      o.at=t=>{const q=bsEval(bs,bs.a+(bs.b-bs.a)*(g.fwd?t:1-t),0)[0];return occW(sk,q[0],q[1]);};}
    else o.at=t=>{const q=g.at(t*g.len);return occW(sk,q.x,q.y);};
    return o;})}))};
}
// ── courbes guides → {L:[{cle, nom, segs:[{at(t)}], m}]} ou {err} ───────────
function lgCourbes(ref){
  const id=lgRefId(ref),R=lgGroupes(id);if(R.err)return R;
  if(id!==ref){ // une seule courbe
    const e=String(ref).slice(id.length+1),k=R.G.findIndex(g=>g.T.some(t=>t.id===e));
    if(k<0)return{err:'une courbe guide n’existe plus dans « '+R.nom+' »'};
    const c=lgUne(id,R,k,e);
    return c?{L:[c]}:{err:'la guide « '+R.nom+' » est fermée — il faut une courbe ouverte'};
  }
  const b=R.G.find(g=>g.err);if(b)return{err:'guide : '+b.err};
  if(!R.G.length)return{err:'la guide « '+R.nom+' » est vide (aucune ligne, arc ni spline hors construction)'};
  if(R.G.some(g=>g.closed))return{err:'la guide « '+R.nom+' » est fermée — il faut une courbe ouverte'};
  return{L:R.G.map((g,k)=>lgUne(id,R,k))};
}
// la courbe k ; dans un tracé fermé ou qui se ramifie, le trait e tout seul
function lgUne(id,R,k,e){
  const g=R.G[k],seul=g.err||g.closed,T=seul?g.T.filter(t=>t.id===e&&t.ouvert):g.T;if(!T.length)return null;
  return{cle:id+'#'+T[0].id,nom:'« '+R.nom+' »'+(R.G.length>1?' (courbe '+(k+1)+')':''),segs:T,m:T.length};
}
function lgProposables(id){ // tout ce qui peut guider dans une esquisse, une courbe à la fois
  const R=lgGroupes(id);if(R.err)return[];
  return[].concat(...R.G.map((g,k)=>(g.err||g.closed?g.T.map(t=>lgUne(id,R,k,t.id)):[lgUne(id,R,k)]))).filter(Boolean);
}
function lgAt(g,T){const k=Math.max(0,Math.min(g.m-1,Math.floor(T)));return g.segs[k].at(Math.max(0,Math.min(1,T-k)));}
function lgVif(g,k){ // angle (°) entre les traits k et k+1
  const h=1e-4,a=g.segs[k],b=g.segs[k+1],u=lgUnit(lgSub(a.at(1),a.at(1-h))),v=lgUnit(lgSub(b.at(h),b.at(0)));
  return Math.acos(Math.max(-1,Math.min(1,lgDot(u,v))))*180/Math.PI;
}

// ── contour d'une section en traits paramétrés, orienté autour de n ─────────
function lgSection(s){
  let E,o,n;
  if(s.e3){
    n=e3cPlanDe(s.sk,s.e3.chain,[0,0,1]);
    if(!n)return{err:'« '+s.sk.name+' » n’est pas plane : avec des guides, toutes les sections doivent l’être'};
    E=s.e3.chain.map(({e,inv})=>{const c=e3cCurve(s.sk,e);return{at:t=>c.at(inv?1-t:t),id:e.id,droit:e.t==null};});
    o=E[0].at(0);
  }else{
    const B=sketchBasis(s.sk),W=(x,y)=>occW(s.sk,x,y),TAU=2*Math.PI,nm=t=>((t%TAU)+TAU)%TAU;
    n=[B.n.x,B.n.y,B.n.z];o=[B.o.x,B.o.y,B.o.z];
    const rond=(C,r,a0,d)=>t=>W(C.x+r*Math.cos(a0+d*t),C.y+r*Math.sin(a0+d*t));
    if(s.circle)E=[{at:rond(s.sk.points[s.circle.pc],s.circle.r,0,TAU),id:s.circle.id}];
    else E=s.chain.map(({from,ed})=>{
      const P=s.tr.pts,A=P[from],Q=P[ed.a===from?ed.b:ed.a],id=ed.e&&ed.e.id;
      if(ed.kind==='line')return{at:t=>W(A.x+(Q.x-A.x)*t,A.y+(Q.y-A.y)*t),id,droit:true};
      if(ed.kind==='spline'){const bs=ed.bs,p=bs.p||SK_SPL_DEG,a=bs.U[p],b=bs.U[bs.P.length],dir=ed.a===from;
        return{at:t=>{const q=bsEval(bs,a+(b-a)*(dir?t:1-t),0)[0];return W(q[0],q[1]);},id};}
      const e=ed.e,C=s.sk.points[e.pc],an=arcAngles(s.sk,e),aF=Math.atan2(A.y-C.y,A.x-C.x),d=an.a2-an.a1;
      const ccw=Math.min(nm(aF-an.a1),TAU-nm(aF-an.a1))<=Math.min(nm(aF-an.a2),TAU-nm(aF-an.a2));
      return{at:rond(C,e.r,aF,ccw?d:-d),id};
    });
  }
  return{nom:s.sk.name,E,o,n:lgUnit(n)};
}
function lgPoly(S,k){const o=[];S.E.forEach(e=>{for(let i=0;i<k;i++)o.push(e.at(i/k));});return o;}
function lgOriente(S,n){ // normale vers la suite, contour parcouru dans le sens trigo autour d'elle
  S.n=n;const P=lgPoly(S,24),c=[0,0,0];P.forEach(p=>{for(let k=0;k<3;k++)c[k]+=p[k]/P.length;});S.c=c;
  let a=0;P.forEach((p,i)=>{a+=lgDot(n,lgCross(lgSub(p,c),lgSub(P[(i+1)%P.length],c)));});
  if(a<0)S.E=S.E.slice().reverse().map(e=>({at:t=>e.at(1-t),id:e.id,droit:e.droit}));
  // part de longueur de chaque trait
  const L=S.E.map(e=>{let l=0,q=e.at(0);for(let i=1;i<=48;i++){const r=e.at(i/48);l+=lgD(q,r);q=r;}return l;}),T=L.reduce((x,y)=>x+y,0);
  S.cum=[0];L.forEach(l=>S.cum.push(S.cum[S.cum.length-1]+l/T));S.cum[L.length]=1;S.len=T;
}
function lgProche(S,X){ // point du contour le plus proche de X → {d, k trait, t, P}
  let b={d:Infinity};
  S.E.forEach((e,k)=>{
    const N=96;let i0=0,d0=Infinity;for(let i=0;i<=N;i++){const d=lgD(e.at(i/N),X);if(d<d0){d0=d;i0=i;}}
    let lo=Math.max(0,(i0-1)/N),hi=Math.min(1,(i0+1)/N);
    for(let i=0;i<60;i++){const u=lo+(hi-lo)/3,v=hi-(hi-lo)/3;if(lgD(e.at(u),X)<lgD(e.at(v),X))hi=v;else lo=u;}
    [0,1,(lo+hi)/2].forEach(t=>{const P=e.at(t),d=lgD(P,X);if(d<b.d-1e-10)b={d,k,t,P};});
  });
  return b;
}

// ── préparation : sections orientées, guides accrochées → {S, G, cotes} ou {err} ──
function lgPrepare(f,secs){
  const ids=loftGuideIds(f);
  if(f.ruled)return{err:'la surface droite ne suit pas de guides — choisissez « Lisse »'};
  const si=loftIds(f);
  if(ids.some(id=>si.indexOf(id)>=0))return{err:'une section ne peut pas servir aussi de guide'};
  const S=secs.map(lgSection),be=S.find(s=>s.err);if(be)return be;
  S.forEach(s=>lgOriente(s,s.n));
  for(let i=0;i<S.length;i++){
    const d=lgSub(S[Math.min(i+1,S.length-1)].c,S[Math.max(i-1,0)].c);
    if(lgDot(S[i].n,d)<0)lgOriente(S[i],S[i].n.map(v=>-v));
  }
  const G=[];
  for(const r of loftGuideRefs(f)){const c=lgCourbes(r);if(c.err)return c;G.push(...c.L);}
  if(new Set(G.map(g=>g.cle)).size<G.length)return{err:'la même guide est choisie deux fois'};
  for(const g of G){
    // passage de la guide dans le plan de chaque section, au plus près du contour
    const N=g.m*LG_PAS,P=[];for(let i=0;i<=N;i++)P.push(lgAt(g,i/LG_PAS));
    g.T=[];g.hit=[];
    for(const s of S){
      const h=X=>lgDot(s.n,lgSub(X,s.o)),c=[0,N].map(i=>i/LG_PAS);
      for(let i=0;i<N;i++){
        let a=i/LG_PAS,b=(i+1)/LG_PAS,ha=h(P[i]);const hb=h(P[i+1]);
        if(Math.abs(ha)<1e-9)c.push(a);
        if(ha*hb>=0)continue;
        for(let k=0;k<60;k++){const m=(a+b)/2,hm=h(lgAt(g,m));if(hm*ha>0){a=m;ha=hm;}else b=m;}
        c.push((a+b)/2);
      }
      let best=null;c.forEach(T=>{const X=lgAt(g,T),q=lgProche(s,X);if(!best||q.d<best.q.d-1e-9)best={T,q,X};});
      if(!(best.q.d<=LG_TOL))return{err:'la guide '+g.nom+' ne touche pas la section « '+s.nom+' » (écart '+lgMm(best.q.d)+')'};
      g.T.push(best.T);g.hit.push({k:best.q.k,t:best.q.t,P:best.q.P,ec:lgSub(best.q.P,best.X)});
    }
    const sens=Math.sign(g.T[g.T.length-1]-g.T[0]);
    for(let i=1;i<g.T.length;i++)if(!((g.T[i]-g.T[i-1])*sens>1e-9))
      return{err:'la guide '+g.nom+' ne passe pas par les sections dans leur ordre'};
    const a=Math.min(g.T[0],g.T[g.T.length-1]),b=Math.max(g.T[0],g.T[g.T.length-1]);
    for(let k=1;k<g.m;k++)if(k>a+1e-6&&k<b-1e-6&&lgVif(g,k-1)>1)
      return{err:'la guide '+g.nom+' a un angle vif entre les sections — arrondissez-le (congé ou spline)'};
    // niveau (0 → 1) et part de longueur le long de la guide, entre deux sections
    g.tab=[];
    for(let i=0;i+1<S.length;i++){
      const tb=[];let l=0,q=null;
      for(let k=0;k<=LG_PAS;k++){
        const T=g.T[i]+(g.T[i+1]-g.T[i])*k/LG_PAS,X=lgAt(g,T);if(q)l+=lgD(X,q);q=X;
        tb.push({T,l,s:k===0?0:k===LG_PAS?1:lgNiveau(S,i,X)});
      }
      for(let k=1;k<tb.length;k++)if(!(tb[k].s>tb[k-1].s))
        return{err:'la guide '+g.nom+' revient en arrière entre « '+S[i].nom+' » et « '+S[i+1].nom+' »'};
      tb.forEach(r=>{r.l/=l;});g.tab.push(tb);
    }
  }
  const R=lgAccorde(S,G);if(R.err)return R;
  return Object.assign({S,G},R);
}
// niveau de X entre les sections i et i+1 (faisceau de leurs deux plans) ; NaN hors du coin
function lgNiveau(S,i,X){
  const a=lgDot(S[i].n,lgSub(X,S[i].o)),b=-lgDot(S[i+1].n,lgSub(X,S[i+1].o));
  return a+b>1e-12?a/(a+b):NaN;
}

// ── correspondance des contours : mêmes côtés partout, départ accordé aux guides ──
function lgAccorde(S,G){
  const nE=S[0].E.length,memes=nE>1&&S.every(s=>s.E.length===nE),ecart=d=>d-Math.round(d);
  // repère de référence : u de 0 à 1 le long du contour de la première section
  const brut=(s,h)=>memes?(h.k+h.t)/nE:s.cum[h.k]+(s.cum[h.k+1]-s.cum[h.k])*h.t;
  S.forEach((s,i)=>{
    const U=G.map(g=>brut(s,g.hit[i]));
    if(!i){s.dec=0;s.u=U;return;}
    const p=S[i-1];
    if(memes){ // côté à côté : le départ qui rapproche le plus les guides, puis les contours
      const rot=lgRot(p.n,s.n),A=p.E.map((e,k)=>lgSub(p.E[(k+p.dec)%nE].at(0),p.c).map(v=>v/p.len)).map(rot);
      let best=Infinity;
      for(let r=0;r<nE;r++){
        let c=0;U.forEach((u,j)=>{c+=ecart(u-r/nE-p.u[j])**2;});
        for(let k=0;k<nE;k++)c+=0.05/nE*lgD(A[k],lgSub(s.E[(k+r)%nE].at(0),s.c).map(v=>v/s.len))**2;
        if(c<best-1e-12){best=c;s.dec=r;}
      }
      s.u=U.map((u,j)=>{const v=u-s.dec/nE;return p.u[j]+ecart(v-p.u[j]);});
    }else{ // longueurs réduites : décalage moyen des guides
      const d0=U[0]-p.u[0];s.dec=d0+U.reduce((m,u,j)=>m+ecart(u-p.u[j]-d0)/U.length,0);
      s.u=U.map((u,j)=>p.u[j]+ecart(u-s.dec-p.u[j]));
    }
  });
  // deux guides au même endroit, ou qui se croisent : la peau ne saurait laquelle suivre
  const ordre=s=>G.map((g,j)=>j).sort((a,b)=>lgFrac(s.u[a])-lgFrac(s.u[b]));
  const cyc=o=>{const k=o.indexOf(0);return o.slice(k).concat(o.slice(0,k)).join();};
  for(const s of S){
    for(let a=0;a<G.length;a++)for(let b=0;b<a;b++)if(Math.abs(ecart(s.u[a]-s.u[b]))<1e-5)
      return{err:'les guides '+G[b].nom+' et '+G[a].nom+' touchent « '+s.nom+' » au même point'};
    if(cyc(ordre(s))!==cyc(ordre(S[0])))return{err:'les guides se croisent entre « '+S[0].nom+' » et « '+s.nom+' »'};
  }
  // côtés communs : [début, fin] en u ; chaque côté tient dans un seul trait de chaque section
  let B;
  if(memes)B=S[0].E.map((e,k)=>k/nE);
  else{
    B=[];S.forEach(s=>{if(s.E.length>1)s.cum.slice(0,-1).forEach(c=>{const u=lgFrac(c-s.dec+1e-9);if(!B.some(x=>Math.abs(ecart(x-u))<1e-5))B.push(u);});});
    if(!B.length)B=[0];B.sort((a,b)=>a-b);
  }
  const cotes=B.map((u,j)=>({u0:u,u1:j+1<B.length?B[j+1]:B[0]+1}));
  S.forEach((s,i)=>{
    s.cote=cotes.map((c,j)=>{
      if(memes){const e=s.E[(j+s.dec)%nE];return{e,a:0,b:1};}
      if(s.E.length===1)return{e:s.E[0],a:c.u0+s.dec,b:c.u1+s.dec,boucle:true};
      const m=lgFrac((c.u0+c.u1)/2+s.dec);let k=0;while(k<s.E.length-1&&s.cum[k+1]<m)k++;
      const w=(s.cum[k+1]-s.cum[k])||1,mi=(m-s.cum[k])/w,h=(c.u1-c.u0)/2/w,rd=t=>Math.abs(t)<1e-4?0:Math.abs(t-1)<1e-4?1:t;
      return{e:s.E[k],a:rd(mi-h),b:rd(mi+h)};
    });
  });
  return{cotes};
}
function lgRot(a,b){ // rotation la plus courte de a vers b
  const v=lgCross(a,b),c=lgDot(a,b);if(c<-0.999999)return x=>x;
  return x=>{const w=lgCross(v,x),z=lgCross(v,w);return[0,1,2].map(k=>x[k]+w[k]+z[k]/(1+c));};
}
function lgCoteAt(q,w){let t=q.a+(q.b-q.a)*w;if(q.boucle)t=lgFrac(t);return q.e.at(t);}

// ── spline naturelle passant par des valeurs (plusieurs composantes) ────────
function lgSpline(V,Y){ // → v => valeur
  const n=V.length,d=Y[0].length;
  const M=Y.map(()=>new Array(d).fill(0));
  if(n>2){
    const c=new Array(n).fill(0);
    for(let i=1;i<n-1;i++){
      const h0=V[i]-V[i-1],h1=V[i+1]-V[i],p=2*(h0+h1)-h0*c[i-1];c[i]=h1/p;
      for(let k=0;k<d;k++)M[i][k]=(6*((Y[i+1][k]-Y[i][k])/h1-(Y[i][k]-Y[i-1][k])/h0)-h0*M[i-1][k])/p;
    }
    for(let i=n-2;i>0;i--)for(let k=0;k<d;k++)M[i][k]-=c[i]*M[i+1][k];
  }
  return v=>{
    let i=0;while(i<n-2&&v>V[i+1])i++;
    const h=V[i+1]-V[i],b=(v-V[i])/h,a=1-b,x=(a*a*a-a)*h*h/6,y=(b*b*b-b)*h*h/6,o=[];
    for(let k=0;k<d;k++)o.push(a*Y[i][k]+b*Y[i+1][k]+x*M[i][k]+y*M[i+1][k]);
    return o;
  };
}

// ── toutes les sections, données et intermédiaires ──────────────────────────
// → {rows:[[points d'un côté]…], nq:[échantillons par côté], droit:[côté rectiligne partout], ecart}
function lgCalcul(R){
  const{S,G,cotes}=R,n=S.length,V=[0];
  for(let i=1;i<n;i++)V.push(V[i-1]+Math.max(1e-6,lgD(S[i].c,S[i-1].c)));
  const nq=cotes.map((c,j)=>cotes.length===1?64:S.every(s=>s.cote[j].e.droit)?16:32);
  const chemin=(j,w)=>lgSpline(V,S.map(s=>lgCoteAt(s.cote[j],w)));
  const CH=cotes.map((c,j)=>{const L=[];for(let q=0;q<=nq[j];q++)L.push(chemin(j,q/nq[j]));return L;});
  if(cotes.length===1)CH[0][nq[0]]=CH[0][0]; // contour lisse refermé sur lui-même
  const cG=lgSpline(V,S.map(s=>s.u)),cC=lgSpline(V,S.map(s=>s.c));
  // point d'un chemin dans le plan de niveau s (dichotomie : 0 à un bout, 1 à l'autre)
  const coupe=(i,s,c)=>{
    let a=V[i],b=V[i+1];
    for(let k=0;k<50;k++){const m=(a+b)/2,l=lgNiveau(S,i,c(m));if(l<s)a=m;else b=m;}
    return(a+b)/2;};
  const base=(i,s,u)=>{ // contour de base au niveau s, à l'abscisse u
    let x=lgFrac(u-cotes[0].u0)+cotes[0].u0,j=cotes.length-1;while(j>0&&x<cotes[j].u0)j--;
    const c=chemin(j,(x-cotes[j].u0)/(cotes[j].u1-cotes[j].u0));return c(coupe(i,s,c));};
  const surGuide=(g,j,i,s)=>{ // point de la guide au niveau s, écarts d'accrochage répartis
    const tb=g.tab[i];let k=1;while(k<LG_PAS&&tb[k].s<s)k++;
    let a=tb[k-1].T,b=tb[k].T;
    for(let q=0;q<50;q++){const m=(a+b)/2;if(lgNiveau(S,i,lgAt(g,m))<s)a=m;else b=m;}
    return lgMad(lgMad(lgAt(g,(a+b)/2),g.hit[i].ec,1-s),g.hit[i+1].ec,s);};
  const contour=(i,s)=>{
    const row=CH.map(L=>L.map(c=>c(coupe(i,s,c))));
    const N=lgUnit([0,1,2].map(k=>(1-s)*S[i].n[k]+s*S[i+1].n[k])),U=cG(coupe(i,s,cC));
    const b=U.map(u=>base(i,s,u)),g=G.map((x,j)=>surGuide(x,j,i,s)),d=g.map((x,j)=>lgSub(x,b[j]));
    const dep=lgDeforme(N,U,b,d,row,h=>base(i,s,U[0]+h));
    return{row:row.map((L,j)=>L.map((p,q)=>dep(p,cotes[j].u0+(cotes[j].u1-cotes[j].u0)*q/nq[j]))),g};};
  const donnee=i=>({row:cotes.map((c,j)=>{const L=[];for(let q=0;q<=nq[j];q++)L.push(lgCoteAt(S[i].cote[j],q/nq[j]));return L;}),g:G.map(x=>x.hit[i].P)});
  // niveau au milieu de la part t de longueur des guides : serré là où elles s'infléchissent en bout
  const niveau=(i,t)=>{
    const part=s=>G.reduce((m,g)=>{const tb=g.tab[i];let k=1;while(k<LG_PAS&&tb[k].s<s)k++;
      return m+(tb[k-1].l+(tb[k].l-tb[k-1].l)*(s-tb[k-1].s)/(tb[k].s-tb[k-1].s))/G.length;},0);
    let a=0,b=1;for(let k=0;k<50;k++){const m=(a+b)/2;if(part(m)<t)a=m;else b=m;}return(a+b)/2;};
  // temoins : les guides et les coins ; écart entre la spline des sections et le vrai contour à mi-chemin
  const D=S.map((s,i)=>donnee(i)),T=S.slice(1).map(()=>null);
  const temoin=c=>c.g.concat(c.row.map(L=>L[0]),c.row.map(L=>L[L.length>>1]));
  let K=6,ecart=Infinity;
  const memo=new Map(),sec=(i,t)=>{const k=i+'|'+t;if(!memo.has(k))memo.set(k,contour(i,niveau(i,t)));return memo.get(k);};
  for(;;){
    const H=lgNiveaux(K),nH=H.length-1; // parts de longueur, de 0 à 1
    for(let i=0;i<T.length;i++){T[i]=[];for(let k=1;k<nH;k++)T[i].push(sec(i,H[k]));}
    const L=[D[0]];T.forEach((c,i)=>L.push(...c,D[i+1]));
    const W=L.map(temoin),Z=[0];
    for(let k=1;k<W.length;k++)Z.push(Z[k-1]+W[k].reduce((m,p,j)=>m+lgD(p,W[k-1][j]),0)/W[k].length);
    const cs=W[0].map((p,j)=>lgSpline(Z,W.map(w=>w[j])));
    ecart=0;
    for(let i=0;i<T.length;i++)for(let k=0;k<nH;k++){
      const v=temoin(sec(i,(H[k]+H[k+1])/2)),q=i*nH+k;
      v.forEach((p,j)=>{let a=Z[q],b=Z[q+1];
        for(let r=0;r<40;r++){const x=a+(b-a)/3,y=b-(b-a)/3;if(lgD(cs[j](x),p)<lgD(cs[j](y),p))b=y;else a=x;}
        ecart=Math.max(ecart,lgD(cs[j]((a+b)/2),p));});
    }
    if(ecart<=LG_PREC||K*T.length>=96||K>=48){
      const rows=L.map(c=>c.row);
      return{rows,nq,ecart,droit:cotes.map((c,j)=>rows.every(r=>lgDroit(r[j])))};
    }
    K*=2;
  }
}
// parts de longueur d'une section donnée à la suivante : pas 1/K, resserré aux deux bouts, où la courbe du
// noyau s'écarte le plus de la guide
function lgNiveaux(K){
  const H=[0,0.125/K,0.25/K,0.5/K];for(let k=1;k<K;k++)H.push(k/K);H.push(1-0.5/K,1-0.25/K,1-0.125/K,1);return H;
}
function lgDroit(L){
  const A=L[0],B=L[L.length-1],n=L.length-1;
  return L.every((p,k)=>lgD(p,[0,1,2].map(x=>A[x]+(B[x]-A[x])*k/n))<1e-6);
}
// déplacement du contour dans son plan (normale N) : les points b vont en b + d → (p, u) => p déplacé
function lgDeforme(N,U,b,d,row,pres){
  const e1=lgUnit(lgCross(N,Math.abs(N[0])<0.9?[1,0,0]:[0,1,0])),e2=lgCross(N,e1),m=b.length;
  if(m===1){ // étirement depuis le côté opposé, qui ne bouge pas
    const t=lgSub(pres(0.004),pres(-0.004)),w=lgUnit(lgCross(N,t));let ext=0; // w : vers l'intérieur (contour en sens trigo)
    row.forEach(L=>L.forEach(p=>{ext=Math.max(ext,lgDot(lgSub(p,b[0]),w));}));
    return p=>lgMad(p,d[0],ext>1e-9?1-lgDot(lgSub(p,b[0]),w)/ext:1);
  }
  const moy=L=>L.reduce((s,p)=>lgMad(s,p,1/m),[0,0,0]),bm=moy(b),dm=moy(d);
  const B=b.map(p=>{const q=lgSub(p,bm);return[lgDot(q,e1),lgDot(q,e2)];});
  let xx=0,xy=0,yy=0;B.forEach(q=>{xx+=q[0]*q[0];xy+=q[0]*q[1];yy+=q[1]*q[1];});
  const a=0.5*Math.atan2(2*xy,xx-yy),dir=[[Math.cos(a),Math.sin(a)],[-Math.sin(a),Math.cos(a)]];
  const lam=dir.map(v=>B.reduce((s,q)=>s+(q[0]*v[0]+q[1]*v[1])**2,0)),lm=Math.max(lam[0],lam[1]);
  // directions où les guides ne s'écartent presque pas : pas d'étirement (fondu, pour rester continu)
  const C=dir.map((v,k)=>{
    const r=lam[k]/(lm||1),x=Math.max(0,Math.min(1,(r-1e-5)/9e-5)),h=x*x*(3-2*x);if(!(h>0))return[0,0,0];
    return d.reduce((s,q,j)=>lgMad(s,q,h*(B[j][0]*v[0]+B[j][1]*v[1])/lam[k]),[0,0,0]);});
  const aff=p=>{const q=lgSub(p,bm),x=lgDot(q,e1),y=lgDot(q,e2);
    return dir.reduce((s,v,k)=>lgMad(s,C[k],x*v[0]+y*v[1]),dm);};
  const r=b.map((p,j)=>lgSub(d[j],aff(p)));
  if(r.every(q=>lgDot(q,q)<1e-18))return p=>lgMad(p,aff(p),1);
  const O=U.map((u,j)=>({u:lgFrac(u),r:r[j]})).sort((x,y)=>x.u-y.u);
  return(p,u)=>{
    const x=lgFrac(u);let k=0;while(k<m&&O[k].u<=x)k++;
    const A=O[(k+m-1)%m],Z=O[k%m],l=lgFrac(Z.u-A.u)||1,w=(1-Math.cos(Math.PI*lgFrac(x-A.u)/l))/2;
    return lgMad(lgMad(lgMad(p,aff(p),1),A.r,1-w),Z.r,w);
  };
}

// ── fils exacts pour le noyau : B-splines cubiques par les points, mêmes nœuds partout ──
const LG_BS=new Map(); // nombre de points → {U, I : inverse de la matrice d'interpolation}
function lgBase(n){
  if(LG_BS.has(n))return LG_BS.get(n);
  const N=n-1,U=[0,0,0,0];for(let k=2;k<=N-2;k++)U.push(k/N);U.push(1,1,1,1);
  const A=[];for(let i=0;i<n;i++){const r=new Array(2*n).fill(0),u=i/N,s=bsSpan(n-1,3,u,U),D=bsDersBasis(s,u,3,0,U)[0];
    for(let j=0;j<=3;j++)r[s-3+j]=D[j];r[n+i]=1;A.push(r);}
  for(let c=0;c<n;c++){
    let p=c;for(let i=c+1;i<n;i++)if(Math.abs(A[i][c])>Math.abs(A[p][c]))p=i;[A[c],A[p]]=[A[p],A[c]];
    const v=A[c][c];for(let j=c;j<2*n;j++)A[c][j]/=v;
    for(let i=0;i<n;i++){const k=A[i][c];if(i!==c&&k)for(let j=c;j<2*n;j++)A[i][j]-=k*A[c][j];}
  }
  const o={U,I:A.map(r=>r.slice(n))};LG_BS.set(n,o);return o;
}
function lgFil(row,droit,bins,cotes,ids){
  const push=x=>occBinPush(bins,x),P=a=>push(new occt.gp_Pnt_3(a[0],a[1],a[2])),mw=push(new occt.BRepBuilderAPI_MakeWire_1());
  row.forEach((L,j)=>{
    const suiv=row[(j+1)%row.length][0];let me;
    if(droit[j])me=push(new occt.BRepBuilderAPI_MakeEdge_3(P(L[0]),P(suiv)));
    else{
      const n=L.length,b=lgBase(n),km=skBsKnotMults(b.U),T=push(new occt.TColgp_Array1OfPnt_2(1,n));
      for(let i=0;i<n;i++){const q=i===0?L[0]:i===n-1?suiv:b.I[i].reduce((s,w,k)=>lgMad(s,L[k],w),[0,0,0]);T.SetValue(i+1,P(q));}
      const kn=push(new occt.TColStd_Array1OfReal_2(1,km.k.length)),mu=push(new occt.TColStd_Array1OfInteger_2(1,km.k.length));
      km.k.forEach((v,i)=>{kn.SetValue(i+1,v);mu.SetValue(i+1,km.m[i]);});
      me=push(new occt.BRepBuilderAPI_MakeEdge_24(push(new occt.Handle_Geom_Curve_2(new occt.Geom_BSplineCurve_1(T,kn,mu,3,false)))));
    }
    me.Build();if(!me.IsDone())throw new Error('section intermédiaire impossible');
    mw.Add_1(push(me.Edge()));if(!mw.IsDone())throw new Error('section intermédiaire ouverte');
    if(cotes)cotes.push({e:push(mw.Edge()),id:ids[j]});
  });
  return push(mw.Wire());
}
// sections données et intermédiaires, prêtes pour ThruSections → {fils, ecart}
function lgFils(f,ck,bins,cotes){
  const R=ck.guides,C=lgCalcul(R),ids=R.S[0].cote.map(c=>c.e.id);
  return{fils:C.rows.map((r,i)=>lgFil(r,C.droit,bins,i?null:cotes,ids)),ecart:C.ecart};
}
