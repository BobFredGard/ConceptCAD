/* ---------- esquisse 3D : cotes et relations qui tiennent (V1.11.0) ----------
   Fred, 19/12 : « Et le même outil de cotation ». Pur (ni écran, ni souris) :
     sk.dims=[{id,t:'len'|'dist'|'gap'|'ang',a,b?,v,ref?,off?,sa?,sb?,expr?,pname?}]  (v en mm ou en degrés)
     sk.rels=[{id,t:'on'|'mid'|'par'|'perp'|'eq',a,b}]   on, mid : a = point, b = ligne ; sinon deux lignes
   et l.ax des lignes (54). Absent (fichier V1.10.0) : déduit du tracé (e3Infer).
   Résolution : Newton, déplacement le plus petit qui satisfait tout ; les équations en trop sont admises.
   Un point sur l'origine ne bouge pas ; sans lui, le premier point sert d'attache. */
const E3_DIM_T=['len','dist','gap','ang'],E3_REL_T=['on','mid','par','perp','eq'];
const e3Mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],e3Cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const e3Unit=a=>e3Mul(a,1/(e3Len(a)||1)),e3LineById=(sk,id)=>sk.lines.find(l=>l.id===id)||null;
function e3Perp(u){const k=[0,1,2].sort((i,j)=>Math.abs(u[i])-Math.abs(u[j]))[0],e=[0,0,0];e[k]=1;const a=e3Unit(e3Cross(u,e));return [a,e3Cross(u,a)];}
function e3RefOk(sk,x,two){ // les éléments visés existent encore
  const L=id=>!!e3LineById(sk,id),P=id=>!!sk.pts[id],ici=sk.cao?e3cRefOk(sk,x):null;if(ici!==null)return ici; // relations du mode CAO
  if(x.t==='len')return L(x.a);if(x.t==='dist')return P(x.a)&&P(x.b)&&x.a!==x.b;
  if(x.t==='on'||x.t==='mid')return P(x.a)&&L(x.b);return L(x.a)&&L(x.b)&&x.a!==x.b;
}
function e3RelList(sk){return sk.rels||e3Infer(sk);}
/* ── déduire « ce point est sur cette ligne » ── */
function e3OnSeg(sk,p,l){ // point p à l'intérieur de la ligne l
  if(l.a===p||l.b===p)return false;
  const A=sk.pts[l.a],u=e3Sub(sk.pts[l.b],A),L=e3Len(u),w=e3Sub(sk.pts[p],A),t=e3Dot(w,u)/L;
  return t>1e-3&&t<L-1e-3&&e3Len(e3Sub(w,e3Mul(u,t/L)))<=1e-3;
}
function e3Attach(sk,l,mid){ // nouvelle ligne l : ses bouts sur les autres lignes, et les points déjà là sur elle
  const R=sk.rels||(sk.rels=[]),put=(t,a,b)=>{
    if(R.some(r=>(r.t==='on'||r.t==='mid')&&r.a===a&&r.b===b))return;
    const m=e3LineById(sk,b);if(m.ax&&sk.lines.some(q=>q.ax===m.ax&&((q.a===a&&(q.b===m.a||q.b===m.b))||(q.b===a&&(q.a===m.a||q.a===m.b)))))return; // déjà tenu par une ligne dans le même axe
    R.push({id:'r'+sk.seq++,t,a,b});};
  [l.a,l.b].forEach(p=>sk.lines.forEach(m=>{if(m!==l&&!m.hd&&e3OnSeg(sk,p,m))put(mid&&p===l.b&&e3Len(e3Sub(e3Mad(sk.pts[m.a],e3Sub(sk.pts[m.b],sk.pts[m.a]),.5),sk.pts[p]))<1e-3?'mid':'on',p,m.id);}));
  if(!sk.cao)Object.keys(sk.pts).forEach(p=>{if(e3OnSeg(sk,p,l))put('on',p,l.id);}); // mode CAO : seuls ses bouts, comme à plat
}
function e3Infer(sk){const c={seq:sk.seq,pts:sk.pts,lines:sk.lines,rels:[]};sk.lines.forEach(l=>e3Attach(c,l));return c.rels;}
function e3RelsOwn(sk){ // avant toute retouche : les relations déduites deviennent celles de l'esquisse
  if(sk.rels)return;const c={seq:sk.seq,pts:sk.pts,lines:sk.lines,rels:[]};sk.lines.forEach(l=>e3Attach(c,l));sk.rels=c.rels;sk.seq=c.seq;
}
/* ── équations ── chaque ligne : {r (mm), g:[[point,[dx,dy,dz]]…]} */
function e3Cons(sk,o){
  const C=e3cCons(sk);sk.lines.forEach(l=>{if(l.ax)C.push({t:'ax',a:l.id,ax:l.ax});});
  e3RelList(sk).forEach(r=>{if(r.t!=='fix'&&e3RefOk(sk,r))C.push(r);});
  (sk.dims||[]).forEach(d=>{if(!d.ref&&d.id!==(o&&o.skip)&&e3RefOk(sk,d))C.push(d);});
  return C;
}
function e3AngDirs(sk,d,P){P=P||sk.pts;const s=(id,k)=>{const l=e3LineById(sk,id);return e3Mul(e3Sub(P[l.b],P[l.a]),k||1);};return [s(d.a,d.sa),s(d.b,d.sb)];}
function e3Eval(sk,c,P,out){
  const add=(r,g)=>out.push({r,g}),neg=v=>e3Mul(v,-1),L=id=>{const l=e3LineById(sk,id);return {a:l.a,b:l.b,A:P[l.a],u:e3Sub(P[l.b],P[l.a])};};
  if(c.t==='ax'){const l=L(c.a);['x','y','z'].forEach((k,i)=>{if(k!==c.ax)add(l.u[i],[[l.b,E3_AX[k]],[l.a,neg(E3_AX[k])]]);});return;}
  if(c.t==='len'||c.t==='dist'){const l=c.t==='len'?L(c.a):{a:c.a,b:c.b,u:e3Sub(P[c.b],P[c.a])},n=e3Unit(l.u);add(e3Len(l.u)-c.v,[[l.b,n],[l.a,neg(n)]]);return;}
  if(c.t==='on'){const l=L(c.b),n2=e3Dot(l.u,l.u)||1,w=e3Sub(P[c.a],l.A),t=e3Dot(w,l.u)/n2;
    e3Perp(e3Unit(l.u)).forEach(n=>add(e3Dot(n,w),[[c.a,n],[l.a,e3Mul(n,t-1)],[l.b,e3Mul(n,-t)]]));return;}
  if(c.t==='mid'){const l=L(c.b);[0,1,2].forEach(i=>{const e=[0,0,0];e[i]=1;add(P[c.a][i]-l.A[i]-l.u[i]/2,[[c.a,e],[l.a,e3Mul(e,-.5)],[l.b,e3Mul(e,-.5)]]);});return;}
  if(E3_REL_T.indexOf(c.t)<0&&E3_DIM_T.indexOf(c.t)<0){e3cEvalC(sk,c,P,out);return;} // courbes, contraintes et cotes du mode CAO
  const p=L(c.a),q=L(c.b);
  if(c.t==='eq'){const n=e3Unit(p.u),m=e3Unit(q.u);add(e3Len(p.u)-e3Len(q.u),[[p.b,n],[p.a,neg(n)],[q.b,neg(m)],[q.a,m]]);return;}
  if(c.t==='gap'){const n2=e3Dot(p.u,p.u)||1,w=e3Sub(q.A,p.A),t=e3Dot(w,p.u)/n2,v=e3Sub(w,e3Mul(p.u,t)),n=e3Unit(v);
    add(e3Len(v)-c.v,[[q.a,n],[p.a,e3Mul(n,t-1)],[p.b,e3Mul(n,-t)]]);return;}
  // parallèle, perpendiculaire, angle : écart d'angle ramené à 100 mm
  const S=100,lp=e3Len(p.u)||1,lq=e3Len(q.u)||1,up=e3Mul(p.u,1/lp),uq=e3Mul(q.u,1/lq),k=e3Dot(up,uq);
  if(c.t==='par'){e3Perp(up).forEach(n=>{const gq=e3Mul(e3Sub(n,e3Mul(uq,e3Dot(n,uq))),S/lq),gp=e3Mul(n,-k*S/lp);add(S*e3Dot(n,uq),[[q.b,gq],[q.a,neg(gq)],[p.b,gp],[p.a,neg(gp)]]);});return;}
  const s=c.t==='perp'?1:(c.sa||1)*(c.sb||1),cs=Math.max(-1,Math.min(1,k*s)),f=c.t==='perp'?S:-S/Math.max(1e-6,Math.sqrt(1-cs*cs)); // perp : cos ; angle : acos
  const gp=e3Mul(e3Sub(uq,e3Mul(up,k)),s*f/lp),gq=e3Mul(e3Sub(up,e3Mul(uq,k)),s*f/lq);
  add(c.t==='perp'?S*k:S*(Math.acos(cs)-c.v*Math.PI/180),[[p.b,gp],[p.a,neg(gp)],[q.b,gq],[q.a,neg(gq)]]);
}
function e3PtFixe(sk,id){return (sk.rels||[]).some(r=>r.t==='fix'&&r.a===id);} // point tenu par une relation « Fixe »
function e3FixedPts(sk,o){
  const C=sk.reps?e3rPids(sk):null,f=new Set(Object.keys(sk.pts).filter(k=>e3Len(sk.pts[k])<=E3_TOL&&!(C&&C.has(k))));
  (o&&o.fix||[]).forEach(k=>f.add(k));(sk.rels||[]).forEach(r=>{if(r.t==='fix'&&sk.pts[r.a])f.add(r.a);});
  if(!f.size&&!(o&&o.libre)){const k=Object.keys(sk.pts).find(q=>!C||!C.has(q));if(k)f.add(k);}
  if(C)C.forEach(k=>f.add(k)); // copies d'une répétition : leur place est calculée (54-esquisse-3d-repetition)
  return f;
}
function e3Solve(sk,o){
  /* amène les points là où tout est tenu. o : fix (points tenus en plus), lourd (point glissé : il cède le
     moins), lourds (idem, plusieurs), libre (pas d'attache), cons (équations en plus). → true ; sinon rien n'a bougé. */
  o=o||{};
  const C=e3Cons(sk,o).concat(o.cons||[]),fx=e3FixedPts(sk,o),P={},w=k=>fx.has(k)?0:k===o.lourd||(o.lourds&&o.lourds.has(k))?1e-4:1;
  Object.keys(sk.pts).forEach(k=>{P[k]=sk.pts[k].slice();});
  const P0=o.ref||sk.pts;let best=1e99,dull=0;
  for(let it=0;it<80;it++){
    const R=[];C.forEach(c=>e3Eval(sk,c,P,R));
    const err=R.reduce((m,q)=>Math.max(m,Math.abs(q.r)),0);
    if(!isFinite(err))return false;
    if(err<1e-7)break;
    if(err<best*0.9){best=err;dull=0;}else if(++dull>12)return false;
    if(it===79)return false;
    // (J W Jᵀ + λ) y = −r, puis dx = W Jᵀ y ; seules les équations qui partagent un point se croisent
    const n=R.length,by={};R.forEach((q,i)=>q.g.forEach(([k,v])=>{if(w(k))(by[k]=by[k]||[]).push([i,v]);}));
    const M=Array.from({length:n},()=>new Float64Array(n));let mx=1e-12;
    Object.keys(by).forEach(k=>{const L=by[k],wk=w(k);L.forEach(([i,a])=>L.forEach(([j,b])=>{if(j<=i)M[i][j]+=wk*e3Dot(a,b);}));});
    for(let i=0;i<n;i++)mx=Math.max(mx,M[i][i]);
    for(let i=0;i<n;i++)M[i][i]+=mx*1e-9;
    const y=new Float64Array(n);
    for(let i=0;i<n;i++){const Mi=M[i];
      for(let j=0;j<=i;j++){const Mj=M[j];let s=Mi[j];for(let k=0;k<j;k++)s-=Mi[k]*Mj[k];Mi[j]=j===i?Math.sqrt(Math.max(s,mx*1e-11)):s/Mj[j];}
      let s=-R[i].r;for(let k=0;k<i;k++)s-=Mi[k]*y[k];y[i]=s/Mi[i];}
    for(let i=n-1;i>=0;i--){let s=y[i];for(let k=i+1;k<n;k++)s-=M[k][i]*y[k];y[i]=s/M[i][i];}
    Object.keys(by).forEach(k=>{const wk=w(k);by[k].forEach(([i,v])=>{P[k]=e3Mad(P[k],v,wk*y[i]);});});
  }
  // une ligne ne disparaît pas, et une ligne le long d'un axe ne se retourne pas
  if(sk.lines.some(l=>{const n=e3Sub(P[l.b],P[l.a]);return e3Len(n)<1e-2||(l.ax&&!o.tourne&&e3Dot(n,e3Sub(P0[l.b],P0[l.a]))<=0);}))return false;
  if(e3cEnts(sk).some(e=>e3cRond(e)&&!(e3cRay(e,P)>1e-2)))return false;
  Object.keys(P).forEach(k=>{sk.pts[k]=fx.has(k)?sk.pts[k]:e3Rp(P[k]);});
  return true;
}
/* ── ce qui reste libre ── */
function e3Rank(sk,C){
  // forme réduite du système au point courant → {rank, dof, free: points qui peuvent encore bouger}
  const fx=e3FixedPts(sk),ids=Object.keys(sk.pts).filter(k=>!fx.has(k)),col={};ids.forEach((k,i)=>{col[k]=3*i;});
  const n=ids.length*3,R=[];C.forEach(c=>e3Eval(sk,c,sk.pts,R));
  const A=R.map(q=>{const v=new Float64Array(n);let m=0;q.g.forEach(([k,g])=>{if(col[k]!==undefined)for(let i=0;i<3;i++)v[col[k]+i]+=g[i];});v.forEach(x=>{m=Math.max(m,Math.abs(x));});if(m>1e-9)for(let i=0;i<n;i++)v[i]/=m;return m>1e-9?v:null;}).filter(Boolean);
  const piv=[];let r=0;
  for(let c=0;c<n&&r<A.length;c++){
    let b=r;for(let i=r+1;i<A.length;i++)if(Math.abs(A[i][c])>Math.abs(A[b][c]))b=i;
    if(Math.abs(A[b][c])<1e-6)continue;
    const t=A[b];A[b]=A[r];A[r]=t;const d=t[c];for(let k=c;k<n;k++)t[k]/=d;
    for(let i=0;i<A.length;i++){const f=A[i][c];if(i!==r&&f!==0)for(let k=c;k<n;k++)if(t[k]!==0)A[i][k]-=f*t[k];}
    piv.push(c);r++;
  }
  const isP=new Set(piv),free=new Set();
  for(let c=0;c<n;c++)if(!isP.has(c))free.add(ids[c/3|0]);
  piv.forEach((c,i)=>{for(let k=c+1;k<n;k++)if(!isP.has(k)&&Math.abs(A[i][k])>1e-6){free.add(ids[c/3|0]);break;}});
  return {rank:r,dof:n-r,free};
}
function e3State(sk){return e3Rank(sk,e3Cons(sk).concat(e3cJauge(sk)));}
function e3Redundant(sk,c){if(e3rBoucle(sk,[c.a,c.b]))return true;const C=e3Cons(sk,{skip:c.id}).filter(q=>q!==c);return e3Rank(sk,C.concat([Object.assign({},c,{ref:undefined})])).rank===e3Rank(sk,C).rank;}
/* ── cotes ── */
function e3Meas(sk,d){
  if(!e3RefOk(sk,d))return NaN;
  const c=e3cMeas(sk,d);if(c!==null)return c;
  if(d.t==='len')return e3LineLen(sk,e3LineById(sk,d.a));
  if(d.t==='dist')return e3Len(e3Sub(sk.pts[d.b],sk.pts[d.a]));
  if(d.t==='gap'){const p=e3LineById(sk,d.a),q=e3LineById(sk,d.b),A=sk.pts[p.a],u=e3Unit(e3Sub(sk.pts[p.b],A)),w=e3Sub(sk.pts[q.a],A);return e3Len(e3Sub(w,e3Mul(u,e3Dot(w,u))));}
  const [p,q]=e3AngDirs(sk,d).map(e3Unit);return Math.atan2(e3Len(e3Cross(p,q)),e3Dot(p,q))*180/Math.PI;
}
function e3DimNew(sk,a,b){
  /* cote entre a et b (lignes ou points ; b null : longueur de la ligne a) à sa valeur du moment.
     → {d, old?} (old : elle existait), d.ref si elle est déjà donnée par les autres ; ou {err} */
  sk.dims=sk.dims||[];e3RelsOwn(sk);
  const la=e3LineById(sk,a),lb=b?e3LineById(sk,b):null,ici=sk.cao?e3cDimFor(sk,a,b):null;let d=null;
  if(ici){if(ici.err)return ici;d=ici.d;}
  else if(b==null||a===b){if(!la)return {err:'Cliquez deux points, une ligne ou deux lignes.'};d={t:'len',a};}
  else if(!la&&!lb){const l=sk.lines.find(q=>(q.a===a&&q.b===b)||(q.a===b&&q.b===a));d=l?{t:'len',a:l.id}:{t:'dist',a,b};}
  else if(!la||!lb)return {err:'Cliquez deux points, ou deux lignes.'};
  else{
    const u=e3Unit(e3Sub(sk.pts[la.b],sk.pts[la.a])),v=e3Unit(e3Sub(sk.pts[lb.b],sk.pts[lb.a]));
    if(e3Len(e3Cross(u,v))<1e-5){
      d={t:'gap',a,b};if(e3Meas(sk,d)<1e-3)return {err:'Ces deux lignes sont dans le prolongement l’une de l’autre : pas d’écart à coter.'};
      if(!(la.ax&&la.ax===lb.ax)&&!sk.rels.some(r=>r.t==='par'&&((r.a===a&&r.b===b)||(r.a===b&&r.b===a))))sk.rels.push({id:'r'+sk.seq++,t:'par',a,b});
    }else{
      // sens : en partant du coin commun, sinon l'angle le plus fermé
      let sa=1,sb=1;const c=[la.a,la.b].find(p=>p===lb.a||p===lb.b);
      if(c){if(la.b===c)sa=-1;if(lb.b===c)sb=-1;}else if(e3Dot(u,v)<0)sb=-1;
      d={t:'ang',a,b,sa,sb};
    }
  }
  const same=sk.dims.find(q=>q.t===d.t&&((q.a===d.a&&q.b===d.b)||(d.b&&q.a===d.b&&q.b===d.a)));if(same)return {d:same,old:true};
  d=Object.assign({id:'d'+sk.seq++},d);d.v=e3R(e3Meas(sk,d));
  if(e3Redundant(sk,d))d.ref=true;
  sk.dims.push(d);return {d};
}
function e3DimAuto(sk,id){
  // longueur tapée pendant le tracé : elle devient une cote, sauf si le reste la donne déjà
  const r=e3DimNew(sk,id,null);if(!r.d||r.old)return null;
  if(r.d.ref){sk.dims=sk.dims.filter(d=>d!==r.d);return null;}
  r.d.auto=1;return r.d;
}
function e3DimTidy(sk){
  /* un cadre qui se ferme rend inutile une longueur tapée plus tôt (1000, 600, 1000 puis retour au départ) :
     la dernière posée s'en va, sinon changer l'autre serait impossible. Cotes posées à la main : gardées. */
  (sk.dims||[]).filter(d=>d.auto&&!d.expr&&!d.pname&&!d.ref).reverse().forEach(d=>{if(e3Redundant(sk,d))sk.dims=sk.dims.filter(q=>q!==d);});
}
function e3DimPts(sk,d){const L=id=>{const l=e3LineById(sk,id);return l?[l.a,l.b]:[];};
  if(E3C_DIM.indexOf(d.t)>=0)return d.t==='rad'||d.t==='dia'?[[e3cEnt(sk,d.a).c],[]]:d.t==='off'?[e3cEntPtsL(e3cGet(sk,d.b)),e3cEntPtsL(e3cGet(sk,d.a))]:d.t==='pl'?[L(d.b),[d.a]]:[[d.a],[d.b]];
  return d.t==='len'?[[L(d.a)[0]],[L(d.a)[1]]]:d.t==='dist'?[[d.a],[d.b]]:[L(d.a),L(d.b)];}
function e3SolveHold(sk,d,o){
  // ce qui bouge : d'abord le côté le moins tenu, puis l'autre, puis les deux
  const n=G=>G.reduce((t,p)=>t+sk.lines.filter(l=>l.a===p||l.b===p).length,0),G=e3DimPts(sk,d);
  const T=(d.t==='len'&&n(G[0])<n(G[1])?[G[1],G[0]]:G).concat([[]]);
  if(d.t==='rad'||d.t==='dia'){const e=new Set(e3cEntPts(e3cEnt(sk,d.a))),v=Object.keys(sk.pts).filter(p=>!e.has(p));T.unshift(v.concat(G[0]),v);} // un rayon : le reste du tracé ne bouge pas s'il le peut
  return T.some(fix=>e3Solve(sk,Object.assign({},o,{fix})));
}
function e3DimSet(sk,id,v){
  // nouvelle valeur ; impossible avec le reste : false, rien n'a changé
  const d=(sk.dims||[]).find(q=>q.id===id);if(!d||d.ref||!isFinite(v)||!(v>0)||(d.t==='ang'&&!(v<180)))return false;
  e3RelsOwn(sk);
  const v0=d.v,P0=JSON.stringify(sk.pts),ref=JSON.parse(P0);d.v=v;
  if(e3SolveHold(sk,d,{ref}))return true;
  for(const N of [8,40]){let ok=true;for(let i=1;i<=N&&ok;i++){d.v=v0+(v-v0)*i/N;ok=e3SolveHold(sk,d,{ref});}if(ok)return true;sk.pts=JSON.parse(P0);} // grand changement : par étapes
  d.v=v0;return false;
}
function e3SetLen(sk,id,L){
  // longueur changée sans poser de cote : tout le reste tient
  const l=e3LineById(sk,id);if(!l||!(L>1e-2)||!isFinite(L))return false;
  const c=(sk.dims||[]).find(d=>d.t==='len'&&d.a===id&&!d.ref);if(c)return e3DimSet(sk,c.id,L);
  e3RelsOwn(sk);const d={id:'?',t:'len',a:id,v:L};return e3SolveHold(sk,d,{cons:[d],ref:JSON.parse(JSON.stringify(sk.pts))});
}
function e3RelAdd(sk,t,a,b){
  // relation entre deux lignes : la seconde s'aligne sur la première ; → true, ou {err}
  if(a===b||!e3LineById(sk,a)||!e3LineById(sk,b))return {err:'Cliquez une autre ligne.'};
  e3RelsOwn(sk);const r={id:'r'+sk.seq++,t,a,b};
  if(e3State(sk).dof===0||sk.rels.some(q=>q.t===t&&((q.a===a&&q.b===b)||(q.a===b&&q.b===a)))){
    const R=[];e3Eval(sk,r,sk.pts,R);return R.every(q=>Math.abs(q.r)<1e-4)?{err:'C’est déjà le cas : rien à ajouter.'}:{err:'Impossible : tout est déjà tenu par les autres cotes et relations.'};}
  sk.rels.push(r);const P0=JSON.stringify(sk.pts);
  const A=e3LineById(sk,a),B=e3LineById(sk,b);
  for(const fix of [[A.a,A.b],[B.a,B.b],[]])if(e3Solve(sk,{fix}))return true;
  sk.rels.pop();sk.pts=JSON.parse(P0);return {err:'Impossible avec les autres cotes et relations.'};
}
function e3DragPt(sk,id,P){ // point glissé : il va au plus près de P en respectant tout
  if(e3Len(sk.pts[id])<=E3_TOL||e3PtFixe(sk,id))return false; // origine, point « Fixe » (V1.35.0 : il suivait la souris, bouts d'une arête reprise compris)
  e3RelsOwn(sk);const ref=sk.pts,avec={};e3cEnts(sk).forEach(e=>{if(e.t==='circle'&&e.c===id){const d=e3Sub(P,ref[id]);[e.a,e.b].forEach(k=>{avec[k]=e3Rp(e3cAdd(ref[k],d));});}}); // centre glissé : son cercle vient avec lui, au même rayon, comme à plat
  sk.pts=Object.assign({},ref,avec,{[id]:e3Rp(P)});
  const only=e3FixedPts({pts:ref}).has(id);
  if(e3Solve(sk,{lourd:id,libre:only,ref})){ // les coordonnées libres tombent juste sur la souris (1300, pas 1299,98)
    const G=sk.pts,Q=G[id].map((v,i)=>Math.abs(v-P[i])<.5?P[i]:v);
    sk.pts=Object.assign({},ref,avec,{[id]:e3Rp(Q)});if(!e3Solve(sk,{fix:[id],ref}))sk.pts=G;
    return true;
  }
  sk.pts=ref;return false;
}
function e3RefVals(sk){(sk.dims||[]).forEach(d=>{if(d.ref)d.v=e3R(e3Meas(sk,d));});}
function e3FxSolve(sk){
  // valeurs changées par une formule ou par la fenêtre ƒx : le tracé suit ; impossible → la cote garde sa valeur et le dit. → true si le tracé a bougé
  const D=(sk.dims||[]).filter(d=>!d.ref&&Math.abs(e3Meas(sk,d)-d.v)>1e-5);delete sk._fxDirty;if(sk.reps&&!D.length){const a=JSON.stringify([sk.pts,sk.lines,sk.ents]);e3rSuit(sk);e3Weld(sk);e3RefVals(sk);return a!==JSON.stringify([sk.pts,sk.lines,sk.ents]);}if(!D.length)return false;
  e3RelsOwn(sk);const ref=JSON.parse(JSON.stringify(sk.pts));
  if(e3Solve(sk,{ref})){e3rSuit(sk);e3RefVals(sk);return true;}
  D.forEach(d=>{
    const v=d.v;d.v=e3R(e3Meas(sk,d));if(Math.abs(v-d.v)<1e-5)return;
    if(!e3DimSet(sk,d.id,v)){d.exprErr=d.exprErr||{};d.exprErr.v='valeur impossible avec les autres cotes ('+(+v.toFixed(3))+')';}});
  e3rSuit(sk);e3RefVals(sk);return true;
}
