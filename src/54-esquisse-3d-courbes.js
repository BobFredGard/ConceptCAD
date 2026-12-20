/* ---------- esquisse 3D du mode CAO : courbes, contraintes et cotes dans l'espace (V1.21.0) ----------
   Fred, 20/12 : « calquer l'Esquisse 3D du mode CAO sur l'esquisse 2D actuelle avec toutes les fonctions
   existantes mais accessibles en 3D, comme les splines et les contraintes de tangence et autres ».
   L'outil de l'assemblage (54, 54-solveur, 55) garde ses droites ; une esquisse du mode CAO porte cao:true et
     ents=[{id,t,…,aux?,nx?}]   tout est tenu par des POINTS, le solveur (54-solveur) ne connaît qu'eux :
       circle {c,a,b}        centre et deux points du tour, à angle droit (ils donnent rayon et plan)
       arc    {c,a,b,m}      centre, bouts, et m au milieu de l'arc (il dit le côté et le plan, même à 180°)
       spline {pts,mode?:'ctrl',closed?,knots?,deg?}   points de passage, ou points de contrôle
       pt     {a}            point de construction
       text   {o,x,y,str,h}  texte posé sur un plan (56-esquisse-3d-formes)
     nx : 'x' | 'y' | 'z', plan du cercle ou de l'arc tenu perpendiculaire à cet axe (comme ax pour une ligne).
     Poignée de tangence d'une spline : ligne de construction {hd:<spline>, a:<point de passage>, b:<bout>}.
   Relations ajoutées (sk.rels) : tan, curv {a,b,p?} · coax, eqr, col {a,b} · onc, ons {a:point,b:courbe}
     · sym {a,b:points, m:ligne} · fix {a:point}. Cotes ajoutées : rad, dia {a} · pl {a:point,b:ligne}
     · dx, dy, dz {a,b:points, sg} · off {a,b:traits, x} décalage (la relation off {a,b,m:<cote>,x} suit sa valeur). Les dérivées de ces équations sont numériques (différences centrées).
   Ici tout est pur (ni écran, ni souris). */
const E3C_REL=['tan','curv','coax','eqr','col','onc','ons','sym','fix','off'],E3C_DIM=['rad','dia','pl','dx','dy','dz','off'];
const e3cEnts=sk=>sk&&sk.ents||[],e3cEnt=(sk,id)=>e3cEnts(sk).find(e=>e.id===id)||null;
const e3cRond=e=>!!e&&(e.t==='circle'||e.t==='arc');
const e3cAdd=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],e3cMid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];
function e3cEntPts(e){return e.t==='circle'?[e.c,e.a,e.b]:e.t==='arc'?[e.c,e.a,e.b,e.m]:e.t==='spline'?e.pts:e.t==='text'?[e.o,e.x,e.y]:[e.a];}
const e3cEntPtsL=e=>e.t==null?[e.a,e.b]:e3cEntPts(e); // ligne comprise
function e3cEntClone(e){ // lecture d'un fichier : une entité valable, sinon null
  if(!e||typeof e.id!=='string')return null;
  const o={id:e.id,t:e.t},S=k=>typeof e[k]==='string'&&(o[k]=e[k]);
  if(e.t==='circle'){if(!S('c')||!S('a')||!S('b'))return null;}
  else if(e.t==='arc'){if(!S('c')||!S('a')||!S('b')||!S('m'))return null;}
  else if(e.t==='pt'){if(!S('a'))return null;}
  else if(e.t==='text'){if(!S('o')||!S('x')||!S('y')||typeof e.str!=='string')return null;o.str=e.str;o.h=+e.h>0?+e.h:10;S('font');}
  else if(e.t==='spline'){
    if(!Array.isArray(e.pts)||e.pts.length<2||!e.pts.every(p=>typeof p==='string'))return null;
    o.pts=e.pts.slice();if(e.mode==='ctrl')o.mode='ctrl';if(e.closed)o.closed=true;
    if(Array.isArray(e.knots)&&e.knots.every(isFinite)){o.knots=e.knots.slice();o.deg=+e.deg||3;}
  }else return null;
  if(e.aux)o.aux=true;if(E3_AX[e.nx])o.nx=e.nx;if(e.src&&typeof e.src==='object')o.src=JSON.parse(JSON.stringify(e.src));if(typeof e.rep==='string'){o.rep=e.rep;o.rs=e.rs;o.rk=e.rk;}
  return o;
}
/* ── géométrie ── P : positions (sk.pts, ou celles du solveur en cours) */
function e3cNor(e,P){ // normale (non unitaire) ; pour un arc, le sens a → m → b tourne autour d'elle
  return e.t==='arc'?e3Cross(e3Sub(P[e.m],P[e.a]),e3Sub(P[e.b],P[e.m])):e3Cross(e3Sub(P[e.a],P[e.c]),e3Sub(P[e.b],P[e.c]));
}
const e3cRay=(e,P)=>e3Len(e3Sub(P[e.a],P[e.c]));
function e3cArcAng(e,P){ // angle parcouru par l'arc, de a à b (en radians)
  const n=e3Unit(e3cNor(e,P)),u=e3Sub(P[e.a],P[e.c]),v=e3Cross(n,u),w=e3Sub(P[e.b],P[e.c]),t=Math.atan2(e3Dot(w,v),e3Dot(w,u));
  return t<=1e-9?t+2*Math.PI:t;
}
function e3cHandles(sk,e){const m={};sk.lines.forEach(l=>{if(l.hd===e.id)m[l.a]=l.b;});return m;}
function e3cFit(sk,e,P){
  // B-spline 3D : même calcul que l'esquisse à plat (50-esquisse-6), coordonnées x, y puis z, mêmes nœuds
  P=P||sk.pts;const Q=e.pts.map(k=>P[k]);if(Q.length<2||Q.some(q=>!q))return null;
  const closed=!!e.closed&&Q.length>=3,xy=a=>a.map(q=>q&&[q[0],q[1]]),z=a=>a.map(q=>q&&[q[2],0]);
  let A,B;
  if(e.mode==='ctrl'){A=bsControl(xy(Q),closed,e.knots,e.deg);B=bsControl(z(Q),closed,e.knots,e.deg);}
  else{
    const hm=e3cHandles(sk,e),H=e.pts.map(k=>hm[k]&&P[hm[k]]||null),X=closed?Q.concat([Q[0]]):Q,d=[0];
    for(let k=1;k<X.length;k++)d.push(Math.max(e3Len(e3Sub(X[k],X[k-1])),1e-6));
    A=bsInterpolate(xy(Q),xy(H),closed,d);B=bsInterpolate(z(Q),z(H),closed,d);
  }
  return A&&B?Object.assign({},A,{P:A.P.map((q,i)=>[q[0],q[1],B.P[i][0]])}):null;
}
function e3cEval(f,u,nd){ // [C, C′, C″…] en u
  const p=f.p,n=f.P.length-1,k=Math.min(nd||0,p),s=bsSpan(n,p,u,f.U),D=bsDersBasis(s,u,p,k,f.U),o=[];
  for(let i=0;i<=(nd||0);i++){const c=[0,0,0];if(i<=k)for(let j=0;j<=p;j++){const q=f.P[s-p+j],w=D[i][j];c[0]+=w*q[0];c[1]+=w*q[1];c[2]+=w*q[2];}o.push(c);}
  return o;
}
function e3cSample(f,per){
  const K=[...new Set(f.U.filter(v=>v>=f.a-1e-12&&v<=f.b+1e-12))],o=[];if(K[0]>f.a+1e-12)K.unshift(f.a);if(K[K.length-1]<f.b-1e-12)K.push(f.b);
  for(let i=0;i+1<K.length;i++)for(let k=i?1:0;k<=per;k++)o.push(K[i]+(K[i+1]-K[i])*k/per);
  return o;
}
function e3cCurve(sk,e,P){ // courbe quelconque (ligne comprise) → {at(t) de 0 à 1, n segments pour la dessiner, closed}
  P=P||sk.pts;
  if(e.t==null){const A=P[e.a],u=e3Sub(P[e.b],A);return {at:t=>e3Mad(A,u,t),n:1,closed:false};}
  if(e3cRond(e)){
    const C=P[e.c],n=e3Unit(e3cNor(e,P)),u=e3Sub(P[e.a],C),v=e3Cross(n,u),a=e.t==='arc'?e3cArcAng(e,P):2*Math.PI;
    return {at:t=>e3Mad(e3Mad(C,u,Math.cos(a*t)),v,Math.sin(a*t)),n:Math.max(4,Math.ceil(a/(2*Math.PI)*72)),closed:e.t==='circle'};
  }
  if(e.t==='spline'){const f=e3cFit(sk,e,P);if(!f)return null;return {at:t=>e3cEval(f,f.a+(f.b-f.a)*t,0)[0],n:Math.max(24,16*f.P.length),closed:!!f.closed,fit:f};}
  return null;
}
function e3cPoly(sk,e,P){ // polyligne à l'écran
  const c=e3cCurve(sk,e,P);if(!c)return [];
  if(c.fit)return e3cSample(c.fit,14).map(u=>e3cEval(c.fit,u,0)[0]);
  const o=[];for(let i=0;i<=c.n;i++)o.push(c.at(i/c.n));return o;
}
function e3cLen(sk,e){
  if(e.t==null)return e3LineLen(sk,e);if(e.t==='arc')return e3cRay(e,sk.pts)*e3cArcAng(e,sk.pts);if(e.t==='circle')return 2*Math.PI*e3cRay(e,sk.pts);
  const L=e3cPoly(sk,e);let t=0;for(let i=1;i<L.length;i++)t+=e3Len(e3Sub(L[i],L[i-1]));return t;
}
function e3cClosest(c,Q){ // paramètre du point de la courbe le plus proche de Q
  const D=t=>{const d=e3Sub(c.at(t),Q);return e3Dot(d,d);},N=Math.max(c.n,8);let b=0,bd=D(0);
  for(let i=1;i<=N;i++){const d=D(i/N);if(d<bd){bd=d;b=i/N;}}
  let lo=Math.max(0,b-1/N),hi=Math.min(1,b+1/N);const g=(Math.sqrt(5)-1)/2;let x=hi-g*(hi-lo),y=lo+g*(hi-lo),dx=D(x),dy=D(y);
  for(let i=0;i<60&&hi-lo>1e-12;i++){if(dx<dy){hi=y;y=x;dy=dx;x=hi-g*(hi-lo);dx=D(x);}else{lo=x;x=y;dx=dy;y=lo+g*(hi-lo);dy=D(y);}}
  const t=(lo+hi)/2;return (c.closed?[t]:[t,0,1]).reduce((m,q)=>D(q)<D(m)-1e-15?q:m,t);
}
/* ── bouts et tangentes ── */
function e3cGet(sk,id){return e3LineById(sk,id)||e3cEnt(sk,id);}
function e3cEnds(e){ // points de bout d'un trait ouvert
  return e.t==='arc'?[e.a,e.b]:e.t==='spline'?(e.closed?[]:[e.pts[0],e.pts[e.pts.length-1]]):e.t==null?[e.a,e.b]:[];
}
function e3cTouche(e){return e.t==='spline'&&e.mode!=='ctrl'?e.pts:e3cEnds(e);} // points où l'on sait donner la tangente
function e3cCommun(A,B){const b=e3cTouche(B);return e3cEnds(A).find(p=>b.indexOf(p)>=0)||e3cTouche(A).find(p=>b.indexOf(p)>=0)||null;}
function e3cTan(sk,e,p,P){ // direction (non unitaire) de la courbe au point p, et points dont elle dépend
  if(e.t==null)return {d:e3Sub(P[e.b],P[e.a]),ids:[e.a,e.b]};
  if(e3cRond(e))return {d:e3Cross(e3Unit(e3cNor(e,P)),e3Sub(P[p],P[e.c])),ids:e3cEntPts(e).concat([p])};
  if(e.mode==='ctrl'){const n=e.pts.length-1,q=p===e.pts[0]?[e.pts[0],e.pts[1]]:[e.pts[n-1],e.pts[n]];return {d:e3Sub(P[q[1]],P[q[0]]),ids:q};}
  const h=e3cHandles(sk,e)[p];if(h)return {d:e3Sub(P[h],P[p]),ids:[p,h]};
  const f=e3cFit(sk,e,P);return {d:e3cEval(f,f.u[e.pts.indexOf(p)],1)[1],ids:e.pts.concat(Object.values(e3cHandles(sk,e)))};
}
function e3cKap(sk,e,p,P){ // vecteur courbure en p (vers le centre, longueur 1/R) ; ne dépend pas du sens de parcours
  if(e.t==null)return {k:[0,0,0],ids:[]};
  if(e3cRond(e)){const w=e3Sub(P[e.c],P[p]);return {k:e3Mul(w,1/(e3Dot(w,w)||1)),ids:[e.c,p]};}
  const f=e3cFit(sk,e,P),i=e.pts.indexOf(p),u=e.mode==='ctrl'?(i?f.b:f.a):f.u[i],D=e3cEval(f,u,2),n2=e3Dot(D[1],D[1])||1;
  return {k:e3Mul(e3Sub(D[2],e3Mul(D[1],e3Dot(D[2],D[1])/n2)),1/n2),ids:e.pts.concat(Object.values(e3cHandles(sk,e)))};
}
/* ── équations ── c → {ids, f(P) → résidus en mm (angles ramenés à 100 mm)} */
function e3cRes(sk,c,P0){
  const L=id=>e3LineById(sk,id),E=id=>e3cEnt(sk,id),G=id=>e3cGet(sk,id),S=100,un=e3Unit;
  const bi=d=>e3Perp(un(d)); // deux directions perpendiculaires à d, figées pendant le calcul des dérivées
  const ecart=(a,b,F)=>{const w=e3Sub(e3Mul(a,e3Dot(a,b)<0?-1:1),b);return F.map(n=>S*e3Dot(w,n));}; // a et b unitaires, même droite
  const aDroite=(Q,l,P)=>{const u=un(e3Sub(P[l.b],P[l.a])),w=e3Sub(Q,P[l.a]);return e3Sub(w,e3Mul(u,e3Dot(w,u)));}; // de la droite vers Q
  switch(c.t){
    case 'ent':{const e=E(c.a);
      if(e.t==='arc')return {ids:e3cEntPts(e),f:P=>{const r=e3Len(e3Sub(P[e.m],P[e.c]));
        return [e3Len(e3Sub(P[e.a],P[e.c]))-r,e3Len(e3Sub(P[e.b],P[e.c]))-r,e3Len(e3Sub(P[e.m],P[e.a]))-e3Len(e3Sub(P[e.m],P[e.b])),e3Dot(un(e3cNor(e,P)),e3Sub(P[e.c],P[e.m]))];}};
      if(e.t==='text')return {ids:e3cEntPts(e),f:P=>{const u=e3Sub(P[e.x],P[e.o]),v=e3Sub(P[e.y],P[e.o]);return [e3Len(u)-e.h,e3Len(v)-e.h,e3Dot(u,v)/e.h];}};
      return {ids:e3cEntPts(e),f:P=>{const u=e3Sub(P[e.a],P[e.c]),v=e3Sub(P[e.b],P[e.c]);return [e3Len(u)-e3Len(v),e3Dot(u,v)/(e3Len(u)||1)];}};}
    case 'jauge':{const e=E(c.a),t=un(e3Sub(P0[e.b],P0[e.c]));return {ids:[e.c,e.a],f:P=>[e3Dot(e3Sub(P[e.a],P[e.c]),t)]};} // départ du tour d'un cercle : pas compté comme un mouvement
    case 'nx':{const e=E(c.a),k='xyz'.indexOf(c.ax);return {ids:e3cEntPts(e),f:P=>{const n=un(e3cNor(e,P));return [S*n[(k+1)%3],S*n[(k+2)%3]];}};}
    case 'tan':{const A=G(c.a),B=G(c.b);
      if(c.p){const F=bi(e3cTan(sk,B,c.p,P0).d);
        return {ids:e3cTan(sk,A,c.p,P0).ids.concat(e3cTan(sk,B,c.p,P0).ids),f:P=>ecart(un(e3cTan(sk,A,c.p,P).d),un(e3cTan(sk,B,c.p,P).d),F)};}
      if(A.t==null||B.t==null){const l=A.t==null?A:B,e=l===A?B:A;
        return {ids:[l.a,l.b].concat(e3cEntPts(e)),f:P=>{const n=un(e3cNor(e,P));
          return [e3Dot(e3Sub(P[l.a],P[e.c]),n),e3Dot(e3Sub(P[l.b],P[e.c]),n),e3Len(aDroite(P[e.c],l,P))-e3cRay(e,P)];}};}
      const F=bi(e3cNor(A,P0));
      return {ids:e3cEntPts(A).concat(e3cEntPts(B)),f:P=>{const n=un(e3cNor(A,P)),d=e3Sub(P[B.c],P[A.c]),r=e3cRay(A,P),q=e3cRay(B,P);
        return [e3Dot(d,n)].concat(ecart(un(e3cNor(B,P)),n,F),[e3Len(d)-(c.x<0?Math.abs(r-q):r+q)]);}};}
    case 'curv':{const A=G(c.a),B=G(c.b),sp=A.t==='spline'?A:B,i=sp.pts.indexOf(c.p),v=sp.pts[i?i-1:1];
      const F=bi(e3cTan(sk,B,c.p,P0).d),q=e3Len(e3Sub(P0[v],P0[c.p]))**2;
      return {ids:e3cKap(sk,A,c.p,P0).ids.concat(e3cKap(sk,B,c.p,P0).ids),f:P=>{const w=e3Sub(e3cKap(sk,A,c.p,P).k,e3cKap(sk,B,c.p,P).k);return F.map(n=>q*e3Dot(w,n));}};}
    case 'coax':{const A=E(c.a),B=E(c.b),F=bi(e3cNor(A,P0));
      return {ids:e3cEntPts(A).concat(e3cEntPts(B)),f:P=>{const n=un(e3cNor(A,P)),d=e3Sub(P[B.c],P[A.c]),q=e3Sub(d,e3Mul(n,e3Dot(d,n)));
        return F.map(t=>e3Dot(q,t)).concat(ecart(un(e3cNor(B,P)),n,F));}};}
    case 'eqr':{const A=E(c.a),B=E(c.b);return {ids:[A.a,A.c,B.a,B.c],f:P=>[e3cRay(A,P)-e3cRay(B,P)]};}
    case 'col':{const A=L(c.a),B=L(c.b),F=bi(e3Sub(P0[A.b],P0[A.a]));
      return {ids:[A.a,A.b,B.a,B.b],f:P=>{const o=[];[B.a,B.b].forEach(k=>{const q=aDroite(P[k],A,P);o.push(e3Dot(q,F[0]),e3Dot(q,F[1]));});return o;}};}
    case 'onc':{const e=E(c.b);return {ids:e3cEntPts(e).concat([c.a]),f:P=>{const w=e3Sub(P[c.a],P[e.c]);return [e3Dot(w,un(e3cNor(e,P))),e3Len(w)-e3cRay(e,P)];}};}
    case 'ons':{const e=E(c.b),cu=e3cCurve(sk,e,P0),t0=e3cClosest(cu,P0[c.a]),h=1e-4,F=bi(e3Sub(cu.at(Math.min(1,t0+h)),cu.at(Math.max(0,t0-h))));
      const f=t0<1e-9?1:t0>1-1e-9?-1:0,T0=f&&!cu.closed?e3Unit(e3Sub(cu.at(t0+f*h),cu.at(t0))):null;if(T0&&e3Dot(e3Sub(P0[c.a],cu.at(t0)),T0)<-1e-6)F.push(T0); // au-delà d'un bout : ramené à ce bout
      // au paramètre figé, écart perpendiculaire à la courbe : mêmes dérivées qu'au pied exact
      return {ids:e.pts.concat(Object.values(e3cHandles(sk,e)),[c.a]),f:P=>{const w=e3Sub(P[c.a],e3cCurve(sk,e,P).at(t0));return F.map(n=>e3Dot(w,n));}};}
    case 'sym':{const l=L(c.m),F=bi(e3Sub(P0[l.b],P0[l.a]));
      return {ids:[c.a,c.b,l.a,l.b],f:P=>{const q=aDroite(e3cMid(P[c.a],P[c.b]),l,P);return [e3Dot(q,F[0]),e3Dot(q,F[1]),e3Dot(e3Sub(P[c.b],P[c.a]),un(e3Sub(P[l.b],P[l.a])))];}};}
    case 'off':{const A=G(c.a),B=G(c.b),v=c.m?(sk.dims.find(q=>q.id===c.m)||{v:0}).v:c.v;
      if(A.t==null){const F=bi(e3Sub(P0[B.b],P0[B.a]));return {ids:[A.a,A.b,B.a,B.b],f:P=>[e3Len(aDroite(P[A.a],B,P))-v].concat(ecart(un(e3Sub(P[A.b],P[A.a])),un(e3Sub(P[B.b],P[B.a])),F))};}
      const F=bi(e3cNor(B,P0));return {ids:e3cEntPts(A).concat(e3cEntPts(B)),f:P=>[(c.x<0?-1:1)*(e3cRay(A,P)-e3cRay(B,P))-v].concat(ecart(un(e3cNor(A,P)),un(e3cNor(B,P)),F))};}
    case 'rad':case 'dia':{const e=E(c.a),k=c.t==='dia'?2:1;return {ids:[e.a,e.c],f:P=>[k*e3cRay(e,P)-c.v]};}
    case 'pl':{const l=L(c.b);return {ids:[c.a,l.a,l.b],f:P=>[e3Len(aDroite(P[c.a],l,P))-c.v]};}
    case 'dx':case 'dy':case 'dz':{const k='xyz'.indexOf(c.t[1]),s=c.sg<0?-1:1;return {ids:[c.a,c.b],f:P=>[s*(P[c.b][k]-P[c.a][k])-c.v]};}
  }
  return null;
}
function e3cEvalC(sk,c,P,out){ // appelée par e3Eval (54-solveur) : résidus et dérivées numériques ; false si ce n'est pas une équation d'ici
  const R=e3cRes(sk,c,P);if(!R)return false;
  const r=R.f(P),g=r.map(()=>[]),h=1e-4;
  [...new Set(R.ids)].forEach(k=>{
    const A=P[k],J=r.map(()=>[0,0,0]);
    for(let i=0;i<3;i++){
      const q=A.slice();q[i]+=h;P[k]=q;const u=R.f(P),w=A.slice();w[i]-=h;P[k]=w;const v=R.f(P);
      r.forEach((x,j)=>{J[j][i]=(u[j]-v[j])/(2*h);});
    }
    P[k]=A;J.forEach((v,j)=>g[j].push([k,v]));
  });
  r.forEach((x,j)=>out.push({r:x,g:g[j]}));return true;
}
function e3cCons(sk){ // ce qui fait qu'un arc reste un arc, et son plan s'il est tenu
  const C=[];e3cEnts(sk).forEach(e=>{if(e.rep)return;if(e.t!=='spline'&&e.t!=='pt')C.push({t:'ent',a:e.id});if(e.nx&&e3cRond(e))C.push({t:'nx',a:e.id,ax:e.nx});});return C;
}
function e3cJauge(sk){
  const n={},u={};sk.lines.forEach(l=>{n[l.a]=n[l.b]=1;});(sk.rels||[]).concat(sk.dims||[]).forEach(r=>{n[r.a]=n[r.b]=1;});
  e3cEnts(sk).forEach(e=>e3cEntPts(e).forEach(k=>{u[k]=(u[k]||0)+1;}));
  return e3cEnts(sk).filter(e=>e.t==='circle'&&!n[e.a]&&!n[e.b]&&u[e.a]<2&&u[e.b]<2).map(e=>({t:'jauge',a:e.id}));
}
function e3cRefOk(sk,x){ // les éléments visés existent encore ; null : pas une relation d'ici
  const P=id=>!!sk.pts[id],L=id=>!!e3LineById(sk,id),R=id=>e3cRond(e3cEnt(sk,id)),S=id=>(e3cEnt(sk,id)||{}).t==='spline';
  switch(x.t){
    case 'tan':case 'curv':{const A=e3cGet(sk,x.a),B=e3cGet(sk,x.b);if(!A||!B||A===B)return false;
      const a=e=>(e3cRond(e)&&(sk.rels||[]).some(r=>r.t==='onc'&&r.a===x.p&&r.b===e.id))||e3cTouche(e).indexOf(x.p)>=0||(e.t==='circle'&&(e.a===x.p||e.b===x.p));
      if(x.p)return P(x.p)&&a(A)&&a(B)&&(x.t==='tan'||A.t==='spline'||B.t==='spline');
      return x.t==='tan'&&(e3cRond(A)||e3cRond(B))&&(A.t==null||e3cRond(A))&&(B.t==null||e3cRond(B));}
    case 'coax':case 'eqr':return R(x.a)&&R(x.b)&&x.a!==x.b;
    case 'col':return L(x.a)&&L(x.b)&&x.a!==x.b;
    case 'onc':return P(x.a)&&R(x.b)&&e3cEntPts(e3cEnt(sk,x.b)).indexOf(x.a)<0;
    case 'ons':return P(x.a)&&S(x.b)&&e3cEnt(sk,x.b).pts.indexOf(x.a)<0;
    case 'sym':return P(x.a)&&P(x.b)&&x.a!==x.b&&L(x.m);
    case 'fix':return P(x.a);
    case 'rad':case 'dia':return R(x.a);
    case 'off':return x.a!==x.b&&((L(x.a)&&L(x.b))||(R(x.a)&&R(x.b)))&&(!x.m||(sk.dims||[]).some(d=>d.id===x.m&&d.t==='off'));
    case 'pl':{const l=e3LineById(sk,x.b);return P(x.a)&&!!l&&l.a!==x.a&&l.b!==x.a;}
    case 'dx':case 'dy':case 'dz':return P(x.a)&&P(x.b)&&x.a!==x.b;
  }
  return null;
}
/* ── construire ── */
function e3cPt(sk,P){let k=e3PtAt(sk,P);if(!k){k='p'+sk.seq++;sk.pts[k]=e3Rp(P);}return k;}
function e3cPush(sk,e,aux){e=Object.assign({id:'e'+sk.seq++},e);if(aux)e.aux=true;(sk.ents||(sk.ents=[])).push(e);return e;}
function e3cNx(n){const u=e3Unit(n);return ['x','y','z'].find((k,i)=>Math.abs(Math.abs(u[i])-1)<1e-9)||null;}
function e3cRel(sk,t,a,b,o){ // relation posée à la création ; déjà là : rien
  const R=sk.rels||(sk.rels=[]);if(R.some(r=>r.t===t&&((r.a===a&&r.b===b)||(r.a===b&&r.b===a))&&(r.p||null)===(o&&o.p||null)))return null;
  const r=Object.assign({id:'r'+sk.seq++,t,a},b!=null?{b}:{},o||{});if(!e3RefOk(sk,r))return null;R.push(r);return r;
}
function e3cCircle(sk,C,n,A,aux){ // centre, normale, point du tour
  const u=e3Sub(A,C);if(!(e3Len(u)>1e-3))return null;
  const e=e3cPush(sk,{t:'circle',c:e3cPt(sk,C),a:e3cPt(sk,A),b:e3cPt(sk,e3cAdd(C,e3Cross(e3Unit(n),u)))},aux),k=e3cNx(n);if(k)e.nx=k;return e;
}
function e3cPar3(A,M,B){ // cercle par trois points : {c,n,r}, null s'ils sont alignés
  const u=e3Sub(M,A),v=e3Sub(B,A),n=e3Cross(u,v),n2=e3Dot(n,n);if(!(n2>1e-12*e3Dot(u,u)*e3Dot(v,v))||n2===0)return null;
  const w=e3Mul(e3cAdd(e3Mul(e3Cross(v,n),e3Dot(u,u)),e3Mul(e3Cross(n,u),e3Dot(v,v))),1/(2*n2));
  return {c:e3cAdd(A,w),n,r:e3Len(w)};
}
function e3cArc(sk,A,Q,B,aux){ // arc de A à B passant par Q
  const k=e3cPar3(A,Q,B);if(!k||k.r>1e6||k.r<1e-3)return null;
  const n=e3Unit(k.n),u=e3Sub(A,k.c),v=e3Cross(n,u),w=e3Sub(B,k.c);let a=Math.atan2(e3Dot(w,v),e3Dot(w,u));if(a<=0)a+=2*Math.PI;
  const M=e3Mad(e3Mad(k.c,u,Math.cos(a/2)),v,Math.sin(a/2));
  const e=e3cPush(sk,{t:'arc',c:e3cPt(sk,k.c),a:e3cPt(sk,A),b:e3cPt(sk,B),m:e3cPt(sk,M)},aux),x=e3cNx(n);if(x)e.nx=x;return e;
}
function e3cArcCentre(sk,C,n,A,D,aux,sens){ // centre, départ A, arrivée dans la direction de D, dans le plan (C, n)
  n=e3Unit(n);const r=e3Len(e3Sub(A,C)),w=e3Sub(D,C),q=e3Sub(w,e3Mul(n,e3Dot(w,n)));if(!(r>1e-3)||e3Len(q)<1e-6)return null;
  const B=e3cAdd(C,e3Mul(e3Unit(q),r)),u=e3Sub(A,C),v=e3Mul(e3Cross(n,u),sens<0?-1:1);let a=Math.atan2(e3Dot(e3Sub(B,C),v),e3Dot(e3Sub(B,C),u));if(a<=1e-9)a+=2*Math.PI;
  if(a>2*Math.PI-1e-6)return null;
  return e3cArc(sk,A,e3Mad(e3Mad(C,u,Math.cos(a/2)),v,Math.sin(a/2)),B,aux);
}
function e3cArcTan(A,T,B){ // point milieu de l'arc qui part de A dans la direction T et arrive en B ; null si tout droit
  const t=e3Unit(T),w=e3Sub(B,A),n=e3Sub(w,e3Mul(t,e3Dot(w,t)));if(e3Len(n)<1e-4*Math.max(1,e3Len(w)))return null;
  const q=e3Unit(n),r=e3Dot(w,w)/(2*e3Dot(w,q)),C=e3Mad(A,q,r),u=e3Mul(q,-1),d=e3Sub(B,C);let a=Math.atan2(e3Dot(d,t),e3Dot(d,u));if(a<=0)a+=2*Math.PI;
  return e3Mad(e3Mad(C,u,r*Math.cos(a/2)),t,r*Math.sin(a/2));
}
function e3cSortie(sk,e,p){ // direction qui prolonge la courbe e au-delà de son bout p
  const d=e3Unit(e3cTan(sk,e,p,sk.pts).d);
  if(e.t!=='spline')return p===e.a?e3Mul(d,-1):d;
  if(e.mode!=='ctrl'&&e3cHandles(sk,e)[p])return d; // poignée de bout : déjà vers l'extérieur
  return p===e.pts[0]?e3Mul(d,-1):d;
}
function e3cSpline(sk,Q,o){ // Q : positions ; o : {ctrl,closed,aux}
  o=o||{};const pts=[];Q.forEach(q=>{const k=e3cPt(sk,q);if(pts[pts.length-1]!==k)pts.push(k);});
  let closed=!!o.closed;if(pts.length>3&&pts[0]===pts[pts.length-1]){pts.pop();closed=true;}
  if(pts.length<2||new Set(pts).size<pts.length)return null;
  const e={t:'spline',pts};if(o.ctrl)e.mode='ctrl';if(closed&&pts.length>2)e.closed=true;return e3cPush(sk,e,o.aux);
}
function e3cPoignee(sk,e,p){ // poignée de tangence au point de passage p, créée si besoin → sa ligne ; null si la spline n'en a pas
  const l0=sk.lines.find(q=>q.hd===e.id&&q.a===p);if(l0)return l0;
  const i=e.pts.indexOf(p),n=e.pts.length,P=sk.pts;if(i<0||e.mode==='ctrl')return null;
  const v=[i>0||e.closed?e.pts[(i+n-1)%n]:null,i<n-1||e.closed?e.pts[(i+1)%n]:null].filter(Boolean);
  const L=v.reduce((t,k)=>t+e3Len(e3Sub(P[k],P[p])),0)/v.length,f=e3cFit(sk,e);let d=e3cEval(f,f.u[i],1)[1];if(!e.closed&&i===0)d=e3Mul(d,-1);
  const b='p'+sk.seq++,l={id:'l'+sk.seq++,a:p,b,aux:true,hd:e.id};P[b]=e3Rp(e3Mad(P[p],e3Unit(d),L/3));sk.lines.push(l);return l;
}
function e3cPoigneeOter(sk,e,p){sk.lines=sk.lines.filter(l=>!(l.hd===e.id&&l.a===p));e3Clean(sk);}
function e3cDel(sk,ids){ // traits et points effacés ; les poignées partent avec leur spline (e3Clean)
  const s=new Set(ids);
  sk.lines=sk.lines.filter(l=>!s.has(l.id)&&!s.has(l.a)&&!s.has(l.b));
  sk.ents=e3cEnts(sk).filter(e=>{
    if(s.has(e.id))return false;
    if(e.t==='spline'&&!e.knots){const k=e.pts.filter(p=>!s.has(p));if(k.length<2)return false;e.pts=k;if(k.length<3)delete e.closed;return true;} // point de passage retiré : la courbe reste
    return !e3cEntPts(e).some(p=>s.has(p));});
  e3Clean(sk);
}
/* ── fermer, nettoyer (appelées par e3Clean et e3Weld) ── */
function e3cClean(sk){
  const S=new Map(e3cEnts(sk).map(e=>[e.id,e]));
  sk.lines=sk.lines.filter(l=>!l.hd||(S.has(l.hd)&&S.get(l.hd).pts.indexOf(l.a)>=0));
}
function e3cWeld(sk,to){
  sk.ents=e3cEnts(sk).filter(e=>{
    ['c','a','b','m','o','x','y'].forEach(k=>{if(e[k]&&to[e[k]])e[k]=to[e[k]];});
    if(e.pts){
      e.pts=e.pts.map(p=>to[p]||p).filter((p,i,T)=>!i||p!==T[i-1]);if(e.closed&&e.pts[0]===e.pts[e.pts.length-1])e.pts.pop();
      if(!e.closed&&e.pts.length>3&&e.pts[0]===e.pts[e.pts.length-1]&&!e.knots){e.pts.pop();e.closed=true;} // bouts réunis : la spline se ferme
      return e.pts.length>=(e.closed?3:2)&&(!e.knots||e.knots.length===e.pts.length+e.deg+1);
    }
    const K=e3cEntPts(e);if(new Set(K).size<K.length)return false;
    if(e.nx&&Math.abs(e3Unit(e3cNor(e,sk.pts))['xyz'.indexOf(e.nx)])<1-1e-7)delete e.nx;
    return true;});
}
/* ── contraintes posées par l'utilisateur ── */
const E3C_CON={
  x:'Le long de X',y:'Le long de Y',z:'Le long de Z',par:'Parallèle',perp:'Perpendiculaire',col:'Colinéaire',eq:'Égal',sym:'Symétrie',fix:'Fixe',
  tan:'Tangence',curv:'Courbure (G2)',coax:'Coaxial',coinc:'Coïncident',mid:'Milieu'};
function e3cNature(sk,id){if(sk.pts[id])return 'pt';if(e3LineById(sk,id))return 'line';const e=e3cEnt(sk,id);return !e?null:e3cRond(e)?'rond':e.t==='spline'?'spline':'autre';}
function e3cConBesoin(t,K){ // K : natures choisies, dans l'ordre → 'ok', 'suite' (il en manque), ou ce qu'il faut choisir
  const n=K.length,nb=k=>K.filter(q=>q===k).length,L=nb('line'),R=nb('rond'),S=nb('spline'),P=nb('pt');
  if(E3_AX[t])return L+R<n?'Choisissez des lignes, ou un cercle ou un arc (son axe).':n?'ok':'suite';
  if(t==='fix')return n?'ok':'suite';
  if(t==='par'||t==='perp'||t==='col')return L<n?'Choisissez deux lignes.':n<2?'suite':'ok';
  if(t==='eq')return (L&&R)||S||P?'Choisissez deux lignes, ou deux cercles ou arcs.':n<2?'suite':'ok';
  if(t==='coax')return R<n?'Choisissez deux cercles ou arcs.':n<2?'suite':'ok';
  if(t==='tan'||t==='curv')return P?'Choisissez deux traits, pas un point.':n<2?'suite':n>2?'Choisissez deux traits.':t==='curv'&&!S?'La courbure demande au moins une spline.':L===2?'Deux droites : utilisez « Colinéaire ».':'ok';
  if(t==='coinc'||t==='mid')return n<2?'suite':n>2?'Choisissez deux éléments.':t==='coinc'&&P?'ok':t==='mid'&&P===1&&!S?'ok':t==='mid'?'Choisissez un point, et une ligne ou un arc.':'Choisissez deux points, ou un point et un trait.';
  if(t==='sym')return n<3?'suite':n>3||K[2]!=='line'||K[0]!==K[1]||K[0]==='spline'?'Choisissez deux points, deux lignes ou deux cercles, puis la ligne d’axe.':'ok';
  return 'Contrainte inconnue.';
}
function e3cTourne(sk,e,n){ // cercle ou arc couché dans un plan perpendiculaire à n, autour de son centre
  const P=sk.pts,m=e3Unit(e3cNor(e,P)),C=P[e.c],ax=e3Cross(m,n),s=e3Len(ax),k=e3Dot(m,n);if(s<1e-9)return;const u=e3Unit(ax);
  e3cEntPts(e).slice(1).forEach(p=>{const w=e3Sub(P[p],C);P[p]=e3cAdd(C,e3cAdd(e3cAdd(e3Mul(w,k),e3Mul(e3Cross(u,w),s)),e3Mul(u,e3Dot(u,w)*(1-k))));});
}
function e3cConfondre(sk,p,q){ // q vient sur p, puis ils ne font qu'un ; → true ou message
  if(p===q)return 'C’est déjà le même point.';
  const cons=['dx','dy','dz'].map(t=>({t,a:p,b:q,v:0,sg:1})),ref=JSON.parse(JSON.stringify(sk.pts));
  for(const fix of [[p],[q],[]])if(e3Solve(sk,{fix,cons,ref})){
    const n=Object.keys(sk.pts).length;e3Weld(sk);return Object.keys(sk.pts).length<n?true:'Ces points ne peuvent pas se confondre.';}
  return 'Impossible avec les autres cotes et contraintes.';
}
function e3cCon(sk,t,ids){ // ids : éléments choisis, dans l'ordre → true, ou {err} (rien n'a changé)
  const K=ids.map(i=>e3cNature(sk,i)),b=e3cConBesoin(t,K);if(b!=='ok')return {err:b==='suite'?'Il manque un élément.':b};
  if(e3rBoucle(sk,ids))return {err:'Copie d’une répétition : posez la contrainte sur l’original, la copie suit.'};
  sk.rels=sk.rels||[];sk.ents=sk.ents||[];
  const av={};['pts','rels','lines','ents'].forEach(k=>{av[k]=JSON.stringify(sk[k]);});
  const back=err=>{Object.keys(av).forEach(k=>{sk[k]=JSON.parse(av[k]);});return {err};},[a,c,m]=ids,E=id=>e3cGet(sk,id),P=sk.pts;
  let neuf=0;const put=(t,a,b,o)=>{if(e3cRel(sk,t,a,b,o))neuf++;};
  if(E3_AX[t])ids.forEach(id=>{const q=E(id),k=q.t==null?'ax':'nx',i='xyz'.indexOf(t);if(q[k]===t)return;q[k]=t;neuf++;
    // presque perpendiculaire à l'axe voulu : d'abord tourné, sinon le calcul n'a pas de sens où aller
    if(k==='ax'){const d=e3Sub(P[q.b],P[q.a]),L=e3Len(d);if(Math.abs(d[i])<.2*L)P[q.b]=e3Mad(P[q.a],E3_AX[t],d[i]<0?-L:L);}
    else if(Math.abs(e3Unit(e3cNor(q,P))[i])<.2)e3cTourne(sk,q,E3_AX[t]);});
  else if(t==='fix')ids.forEach(id=>(K[ids.indexOf(id)]==='pt'?[id]:e3cEntPtsL(E(id))).forEach(p=>{if(!sk.rels.some(q=>q.t==='fix'&&q.a===p))put('fix',p);}));
  else if(t==='eq')ids.slice(1).forEach(id=>put(K[0]==='line'?'eq':'eqr',a,id));
  else if(t==='par'||t==='perp'||t==='col'||t==='coax')ids.slice(1).forEach(id=>put(t,a,id));
  else if(t==='coinc'||t==='mid'){
    const p=K[0]==='pt'?a:c,q=p===a?c:a,kq=e3cNature(sk,q);
    if(t==='mid'&&kq==='rond'&&E(q).t!=='arc')return {err:'Le milieu se prend sur une ligne ou un arc.'};
    const cible=kq==='pt'?q:t==='mid'&&kq==='rond'?E(q).m:null;
    if(cible){const r=e3cConfondre(sk,cible,p);return r===true?true:back(r);}
    if(e3cEntPtsL(E(q)).indexOf(p)>=0)return {err:'Ce point appartient déjà à ce trait.'};
    put(t==='mid'?'mid':kq==='line'?'on':kq==='rond'?'onc':'ons',p,q);
  }else if(t==='sym'){
    const l=E(m),u=e3Unit(e3Sub(P[l.b],P[l.a])),mir=p=>{const w=e3Sub(P[p],P[l.a]);return e3Sub(e3Mul(e3Mad(P[l.a],u,e3Dot(w,u)),2),P[p]);},ec=(p,q)=>e3Len(e3Sub(mir(p),P[q]));
    let prs=[[a,c]];
    if(K[0]==='rond'){prs=[[E(a).c,E(c).c]];put('eqr',a,c);}
    if(K[0]==='line'){const X=E(a),Y=E(c);prs=ec(X.a,Y.a)+ec(X.b,Y.b)<=ec(X.a,Y.b)+ec(X.b,Y.a)?[[X.a,Y.a],[X.b,Y.b]]:[[X.a,Y.b],[X.b,Y.a]];}
    prs.forEach(([p,q])=>{if(p!==q)put('sym',p,q,{m});});
  }else{ // tangence, courbure
    const A=E(a),B=E(c),sur=(r,e,o)=>r.t==='onc'&&r.b===e&&e3cTouche(o).indexOf(r.a)>=0,p=e3cCommun(A,B)||(sk.rels.find(r=>sur(r,a,B)||sur(r,c,A))||{}).a||null;
    if(!p){
      if(t==='curv'||A.t==='spline'||B.t==='spline')return {err:'Les deux traits doivent se toucher : posez d’abord « Coïncident » entre leurs bouts.'};
      const o={};if(e3cRond(A)&&e3cRond(B)){const d=e3Len(e3Sub(P[A.c],P[B.c])),r=e3cRay(A,P),q=e3cRay(B,P);if(Math.abs(d-Math.abs(r-q))<Math.abs(d-r-q))o.x=-1;}
      put('tan',a,c,o);
    }else{
      // la spline tourne sa poignée vers l'autre trait : c'est elle qui s'adapte
      [A,B].forEach(s=>{if(s.t==='spline')e3cPoignee(sk,s,p);});
      const s=A.t==='spline'&&A.mode!=='ctrl'&&(B.t!=='spline'||A!==E(a))?A:B.t==='spline'&&B.mode!=='ctrl'?B:A.t==='spline'&&A.mode!=='ctrl'?A:null,o=s===A?B:A;
      if(s){
        const l=sk.lines.find(q=>q.hd===s.id&&q.a===p),h=e3Sub(P[l.b],P[p]),bout=!s.closed&&(p===s.pts[0]||p===s.pts[s.pts.length-1]);
        let d=e3cEnds(o).indexOf(p)>=0?e3Mul(e3cSortie(sk,o,p),-1):e3cTan(sk,o,p,P).d; // vers l'intérieur de l'autre trait = hors de la spline
        if((!bout||e3cEnds(o).indexOf(p)<0)&&e3Dot(h,d)<0)d=e3Mul(d,-1);
        if(!l.ax&&!(sk.dims||[]).some(q=>q.a===l.id||q.b===l.id))P[l.b]=e3Rp(e3Mad(P[p],e3Unit(d),e3Len(h)));
      }
      put('tan',a,c,{p});if(t==='curv')put('curv',a,c,{p});
    }
  }
  if(!neuf)return back('C’est déjà le cas : rien à ajouter.');
  const ref=JSON.parse(av.pts),T=K[0]==='pt'||E3_AX[t]?[[]]:[e3cEntPtsL(E(a)),c&&K[1]!=='pt'?e3cEntPtsL(E(c)):[],[]]; // le premier choisi sert de modèle
  for(const fix of T)if(e3Solve(sk,{fix,ref,tourne:1}))return true;
  return back('Impossible avec les autres cotes et contraintes.');
}
/* ── cotes ── */
function e3cMeas(sk,d){return E3C_DIM.indexOf(d.t)<0?null:e3cRes(sk,Object.assign({},d,{v:0}),sk.pts).f(sk.pts)[0];} // valeur du moment ; null : pas une cote d'ici
function e3cDimFor(sk,a,b){ // cote à poser entre a et b (b null : sur a seul) → {d} ou {err} ; null : affaire des lignes (54-solveur)
  const ka=e3cNature(sk,a),kb=b?e3cNature(sk,b):null,E=id=>e3cEnt(sk,id);
  if(ka==='spline'||kb==='spline')return {err:'Une spline se cote par ses points ou ses poignées.'};
  if(!b||a===b)return ka==='rond'?{d:{t:E(a).t==='arc'?'rad':'dia',a}}:null;
  const pa=ka==='rond'?E(a).c:a,pb=kb==='rond'?E(b).c:b; // un cercle se cote par son centre
  if(ka==='line'&&kb==='line')return null;
  if(ka==='line'||kb==='line'){const d={t:'pl',a:ka==='line'?pb:pa,b:ka==='line'?a:b};return e3cRefOk(sk,d)?{d}:{err:'Ce point est un bout de la ligne : pas de distance à coter.'};}
  if(ka==='rond'||kb==='rond')return pa===pb?{err:'Même centre : pas de distance à coter.'}:{d:{t:'dist',a:pa,b:pb}};
  return null;
}
function e3cDimVers(sk,id,t){ // cote entre deux points : directe, ou le long d'un axe → vrai si elle a changé
  const d=(sk.dims||[]).find(q=>q.id===id);if(!d)return false;
  if(d.t==='len'){const l=e3LineById(sk,d.a);d.a=l.a;d.b=l.b;d.t='dist';}
  if(['dist','dx','dy','dz'].indexOf(d.t)<0||d.t===t)return false;
  const k='xyz'.indexOf(t[1]),w=k<0||t==='dist'?1:sk.pts[d.b][k]-sk.pts[d.a][k];if(Math.abs(w)<1e-3)return false;
  d.t=t;if(t==='dist')delete d.sg;else d.sg=w<0?-1:1;delete d.ref;delete d.expr;d.v=e3R(e3Meas(sk,d));if(e3Redundant(sk,d))d.ref=true;return true;
}
/* ── congé, chanfrein ── */
function e3cCoupeCoin(sk,l1,l2,dist){
  /* les deux lignes s'arrêtent à dist(angle du coin) de leur point commun ; l'ancien coin reste, en construction,
     voir e3cCoinGarde → {A,B,T1,T2,V,V0,u,v,ang,d} ou {err} */
  const A=e3LineById(sk,l1),B=e3LineById(sk,l2),V=A&&B&&A!==B&&!A.hd&&!B.hd&&[A.a,A.b].find(p=>p===B.a||p===B.b);if(!V)return {err:'Choisissez deux lignes qui partent du même point.'};
  const P=sk.pts,V0=P[V].slice(),o=l=>l.a===V?l.b:l.a,u=e3Unit(e3Sub(P[o(A)],V0)),v=e3Unit(e3Sub(P[o(B)],V0)),ang=Math.acos(Math.max(-1,Math.min(1,e3Dot(u,v))));
  if(ang<1e-3||ang>Math.PI-1e-3)return {err:'Ces deux lignes sont alignées.'};
  const d=dist(ang);if(!(d>0)||!isFinite(d))return {err:'Valeur illisible.'};if([A,B].some(l=>e3LineLen(sk,l)<d+1e-3))return {err:'Valeur trop grande pour ces lignes.'};
  e3RelsOwn(sk);sk.dims=sk.dims||[];
  const mien=q=>q===A.id||q===B.id;
  sk.rels=sk.rels.filter(r=>!(r.t==='eq'&&(mien(r.a)||mien(r.b)))); // leurs longueurs ont changé
  sk.dims.forEach(q=>{if(q.t==='len'&&mien(q.a)){q.t='dist';q.a=o(q.a===A.id?A:B);q.b=V;}}); // la cote reste à l'ancien coin, comme à plat
  const [T1,T2]=[[A,u],[B,v]].map(([l,w])=>{const p='p'+sk.seq++;P[p]=e3Rp(e3Mad(V0,w,d));if(l.a===V)l.a=p;else l.b=p;return p;});
  return {A,B,T1,T2,V,V0,u,v,ang,d};
}
function e3cCoinGarde(sk,k){ // ancien coin gardé, point de construction sur les deux lignes prolongées : elles gardent leur direction quand la valeur change
  const V=k.V;if(!e3cEnts(sk).some(e=>e.t==='pt'&&e.a===V))e3cPush(sk,{t:'pt',a:V},true);
  e3cRel(sk,'on',V,k.A.id);e3cRel(sk,'on',V,k.B.id);
}
function e3cFillet(sk,l1,l2,r){
  const k=e3cCoupeCoin(sk,l1,l2,a=>r/Math.tan(a/2));if(k.err)return k;
  const e=e3cArc(sk,sk.pts[k.T1],e3Mad(k.V0,e3Unit(e3cAdd(k.u,k.v)),r/Math.sin(k.ang/2)-r),sk.pts[k.T2]);if(!e)return {err:'Congé impossible ici.'};
  delete e.nx; // son plan vient de ses deux lignes
  e3cCoinGarde(sk,k);e3cRel(sk,'tan',k.A.id,e.id,{p:k.T1});e3cRel(sk,'tan',k.B.id,e.id,{p:k.T2});
  const d={id:'d'+sk.seq++,t:'rad',a:e.id,v:r};sk.dims.push(d);e3Clean(sk);return {e,d};
}
function e3cChamfer(sk,l1,l2,c){
  const k=e3cCoupeCoin(sk,l1,l2,()=>c);if(k.err)return k;
  const l=e3AddLine(sk,sk.pts[k.T1],sk.pts[k.T2]);delete l.ax;e3cCoinGarde(sk,k);
  const D=[k.T1,k.T2].map(t=>({id:'d'+sk.seq++,t:'dist',a:k.V,b:t,v:c}));sk.dims.push(...D);e3Clean(sk);return {l,d:D[0]};
}
/* ── chaîne continue (chemin d'un balayage, section d'un lissage) ── */
function e3cTraits(sk){return sk.lines.filter(l=>!l.aux&&!l.hinge).concat(e3cEnts(sk).filter(e=>!e.aux&&e.t!=='pt'&&e.t!=='text'));}
function e3cChaine(sk,near){
  // traits hors construction en une seule chaîne → {chain:[{e,inv}], closed, len, n, seul?} ; {err}
  const L=e3cTraits(sk),P=sk.pts;if(!L.length)return {err:'« '+sk.name+' » est vide (aucun trait hors construction)'};
  const boucle=e=>e.t==='circle'||(e.t==='spline'&&e.closed);
  if(L.some(boucle))return L.length>1?{err:'un cercle ou une spline fermée doit être seul dans « '+sk.name+' »'}:{chain:[{e:L[0],inv:false}],closed:true,seul:true,len:e3cLen(sk,L[0]),n:1};
  const deg={};L.forEach(e=>e3cEnds(e).forEach(p=>{deg[p]=(deg[p]||0)+1;}));
  const fk=Object.keys(deg).find(p=>deg[p]>2);if(fk)return {err:'le tracé se ramifie en ('+P[fk].map(v=>(+v).toFixed(1)).join(' ; ')+') — il faut une chaîne continue, sans embranchement'};
  const ends=Object.keys(deg).filter(p=>deg[p]===1);if(ends.length>2)return {err:'le tracé est en '+ends.length/2+' morceaux — reliez les bouts (« Coïncident ») ou passez les autres traits en construction'};
  const closed=!ends.length,C=closed?Object.keys(deg):ends;let cur=C[0],bd=1e99;
  if(near)C.forEach(p=>{const d=e3Len(e3Sub(P[p],near));if(d<bd-1e-9){bd=d;cur=p;}});
  const vus=new Set(),chain=[];let len=0;
  for(;;){const e=L.find(q=>!vus.has(q)&&e3cEnds(q).indexOf(cur)>=0);if(!e)break;vus.add(e);const [a,b]=e3cEnds(e),inv=a!==cur;chain.push({e,inv});len+=e3cLen(sk,e);cur=inv?a:b;}
  if(vus.size<L.length)return {err:'le tracé est en plusieurs morceaux ('+(L.length-vus.size)+' trait(s) non relié(s))'};
  return {chain,closed,len,n:L.length};
}
function e3cChainePoly(sk,ch){ // points le long de la chaîne
  const o=[];ch.chain.forEach(({e,inv})=>{let L=e3cPoly(sk,e);if(inv)L=L.slice().reverse();for(let i=o.length?1:0;i<L.length;i++)o.push(L[i]);});return o;
}
