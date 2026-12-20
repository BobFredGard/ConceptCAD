/* ---------- esquisse 3D du mode CAO : formes toutes faites et retouches (V1.21.0) ----------
   Les mêmes outils qu'à plat (rectangle, cercle, arc, oblong, polygone, spline, ajuster, décalage), posés dans
   l'espace : N = {u,v,n} est le plan choisi sur le petit repère, ou une face de la pièce. Calcul pur ; courbes et
   contraintes : 54-esquisse-3d-courbes ; souris, barre et panneau : 56-esquisse-3d-cao. */
const E3C_FORMES={
  circle:{nom:'Cercle',modes:[['centre','Centre et rayon',['le centre','un point du tour']],['2pts','2 points',['un bout du diamètre','l’autre bout']],['3pts','3 points',['le 1er point du tour','le 2e point','le 3e point']],['tangent','Tangent',['le 1er trait touché','le 2e trait touché','un 3e trait, ou le vide pour la taille']]]},
  arc:{nom:'Arc',modes:[['3pts','3 points',['le départ','l’arrivée','un point de passage']],['centre','Centre et 2 points',['le centre','le départ','l’arrivée']],['tangent','Tangent',['le bout d’un trait','l’arrivée']]]},
  rect:{nom:'Rectangle',modes:[['coins','2 coins',['le 1er coin','le coin opposé']],['centre','Centre et coin',['le centre','un coin']],['3pts','3 points',['un bout d’un côté','l’autre bout de ce côté','la largeur']]]},
  slot:{nom:'Oblong',modes:[['centres','2 centres',['le 1er centre','le 2e centre','la largeur']],['bouts','2 extrémités',['un bout','l’autre bout','la largeur']],['milieu','Centre',['le milieu','un centre de demi-cercle','la largeur']]]},
  polygon:{nom:'Polygone',modes:[['sommet','Par un sommet',['le centre','un sommet']],['cote','Par un côté',['le centre','le milieu d’un côté']]]},
  spline:{nom:'Spline',suite:true,modes:[['fit','Points de passage',['un point de passage']],['ctrl','Points de contrôle',['un point de contrôle']]]},
  cpoint:{nom:'Point',modes:[['pt','',['l’endroit du point']]]},
  text:{nom:'Texte',modes:[['txt','',['le début du texte']]]}};
const e3cMode=(t,m)=>{const F=E3C_FORMES[t];return F&&(F.modes.find(q=>q[0]===m)||F.modes[0]);};
function e3cPlanPt(P,C,n){return e3Mad(P,n,-e3Dot(e3Sub(P,C),n));} // P ramené dans le plan (C, n)
function e3cFinAt(sk,P){ // trait ouvert dont un bout est en P → {e,p}
  const p=e3PtAt(sk,P);if(!p)return null;const e=sk.lines.concat(e3cEnts(sk)).filter(q=>!q.hd&&e3cEnds(q).indexOf(p)>=0).pop();return e?{e,p}:null;
}
function e3cTraitAt(sk,P,tol){ // trait qui passe par P (poignées exclues)
  let b=null,bd=tol||2e-3;sk.lines.filter(l=>!l.hd).concat(e3cEnts(sk)).forEach(e=>{const c=e3cCurve(sk,e);if(!c)return;const d=e3Len(e3Sub(c.at(e3cClosest(c,P)),P));if(d<bd){bd=d;b=e;}});return b;
}
function e3cColle(sk,ids){ // points qui viennent d'être posés sur un trait déjà là : ils y tiennent
  [...new Set(ids)].forEach(p=>{if(!sk.pts[p])return;
    sk.lines.concat(e3cEnts(sk)).forEach(e=>{
      if(e.hd||e.t==='pt'||e.t==='text'||e3cEntPtsL(e).indexOf(p)>=0)return;
      if((sk.rels||[]).some(r=>r.a===p&&r.b===e.id&&(r.t==='on'||r.t==='mid'||r.t==='onc'||r.t==='ons')))return;
      if(e.t==null){if(e3OnSeg(sk,p,e))e3cRel(sk,e3Len(e3Sub(e3cMid(sk.pts[e.a],sk.pts[e.b]),sk.pts[p]))<1e-4?'mid':'on',p,e.id);return;}
      const c=e3cCurve(sk,e);if(c&&e3Len(e3Sub(c.at(e3cClosest(c,sk.pts[p])),sk.pts[p]))<1e-3)e3cRel(sk,e3cRond(e)?'onc':'ons',p,e.id);
    });});
}
function e3cContour(sk,P,aux){ // polygone fermé → lignes, ou null
  const L=P.map((q,i)=>e3AddLine(sk,q,P[(i+1)%P.length],aux));return L.some(l=>!l)?null:L;
}
function e3cParalCotes(sk,L){ // côtés d'un rectangle qui ne suivent pas les axes
  if(!(L[0].ax&&L[2].ax))e3cRel(sk,'par',L[0].id,L[2].id);if(!(L[1].ax&&L[3].ax))e3cRel(sk,'par',L[1].id,L[3].id);if(!(L[0].ax&&L[1].ax))e3cRel(sk,'perp',L[0].id,L[1].id);
}
function e3cForme(sk,outil,mode,Q,N,o){
  /* pose la forme dans sk ; Q : points cliqués ; o : {aux,cotes (polygone),str,h,font}
     → {ids (traits créés), m (trait que la valeur tapée cote)} ou {err} */
  o=o||{};const A=Q[0],B=Q[1],C=Q[2],aux=o.aux===true,n=e3Unit(N.n),err=t=>({err:t}),avant=new Set(sk.lines.concat(e3cEnts(sk)).map(e=>e.id));sk.rels=sk.rels||[];
  const deja=Q.map(q=>e3PtAt(sk,q)),fini=(m,colle)=>{
    e3cColle(sk,Q.filter((q,i)=>!deja[i]&&(!colle||colle.indexOf(i)>=0)).map(q=>e3PtAt(sk,q)).filter(Boolean));
    return {ids:sk.lines.concat(e3cEnts(sk)).map(e=>e.id).filter(id=>!avant.has(id)),m:m&&m.id};};
  if(outil==='circle'){
    let e=null;
    if(mode==='2pts'){const c=e3cMid(A,B);e=e3cCircle(sk,c,n,A,aux);if(e){const l=e3AddLine(sk,A,B,true);if(l)e3cRel(sk,'mid',e.c,l.id);}} // diamètre gardé en construction : il tient les deux points
    else if(mode==='3pts'){const k=e3cPar3(A,B,C);if(!k)return err('Ces trois points sont alignés.');e=e3cCircle(sk,k.c,k.n,A,aux);if(e)[B,C].forEach(P=>{const p=e3PtAt(sk,P);if(p&&p!==e.b)e3cRel(sk,'onc',p,e.id);});}
    else if(mode==='tangent'){
      const T=[A,B,C].map(P=>e3cTraitAt(sk,P)),L=T.filter(Boolean);if(!T[0]||!T[1]||T[0]===T[1])return err('Cliquez d’abord deux traits différents.');
      if(L.some(q=>q.t&&!e3cRond(q)))return err('Un cercle tangent se pose sur des lignes, des cercles ou des arcs.');
      const nr=L.find(e3cRond),li=L.filter(q=>q.t==null);let w=nr?e3cNor(nr,sk.pts):n;
      if(!nr&&li.length>1){const x=e3Cross(e3Sub(sk.pts[li[0].b],sk.pts[li[0].a]),e3Sub(sk.pts[li[1].b],sk.pts[li[1].a]));if(e3Len(x)>1e-6)w=x;}
      const tr=T[2]&&T[2]!==T[0]&&T[2]!==T[1],c=tr?e3Mul(e3cAdd(e3cAdd(A,B),C),1/3):e3cPlanPt(C,A,e3Unit(w)),k=e3cCurve(sk,T[0]),r=e3Len(e3Sub(k.at(e3cClosest(k,c)),c));
      if(r<1e-2)return err('Cliquez plus loin des traits pour donner la taille.');
      e=e3cCircle(sk,c,w,e3Mad(c,e3Perp(e3Unit(w))[0],r),aux);const M=tr?T:T.slice(0,2);
      M.forEach(q=>{const x={};if(e3cRond(q)){const d=e3Len(e3Sub(sk.pts[q.c],c)),R=e3cRay(q,sk.pts);if(d<R)x.x=-1;}e3cRel(sk,'tan',e.id,q.id,x);});
      if(!e3Solve(sk,{fix:[].concat(...M.map(e3cEntPtsL))}))return err('Pas de cercle tangent ici : ces traits sont-ils dans un même plan ?');
      return fini(e,[]);
    }else{const P=e3cPlanPt(B,A,n);e=e3cCircle(sk,A,n,P,aux);}
    return e?fini(e):err('Cercle trop petit.');
  }
  if(outil==='arc'){
    let e=null;
    if(mode==='centre'){e=e3cArcCentre(sk,A,n,e3cPlanPt(B,A,n),C,aux,o.sens||1);if(!e)return err('Arc impossible ici.');}
    else if(mode==='tangent'){
      const f=e3cFinAt(sk,A);if(!f)return err('Cliquez d’abord le bout d’un trait : l’arc part dans son prolongement.');
      const M=e3cArcTan(A,e3cSortie(sk,f.e,f.p),B);if(!M)return err('Tout droit : pas d’arc. Cliquez à côté du prolongement.');
      e=e3cArc(sk,A,M,B,aux);if(!e)return err('Arc impossible ici.');if(e.nx&&f.e.t!=null)delete e.nx;e3cRel(sk,'tan',f.e.id,e.id,{p:f.p});
    }else{e=e3cArc(sk,A,C,B,aux);if(!e)return err('Ces trois points sont alignés.');return fini(e,[0,1]);}
    return fini(e);
  }
  if(outil==='rect'){
    let P;
    if(mode==='3pts'){const u=e3Sub(B,A),t=e3Unit(u),w=e3Sub(C,A),q=e3Sub(w,e3Mul(t,e3Dot(w,t)));if(e3Len(u)<1e-3||e3Len(q)<1e-3)return err('Rectangle trop petit.');P=[A,B,e3cAdd(B,q),e3cAdd(A,q)];}
    else{
      const d=e3Sub(B,A),x=e3Dot(d,N.u),y=e3Dot(d,N.v);if(Math.abs(x)<1e-3||Math.abs(y)<1e-3)return err('Rectangle trop petit.');
      const at=(a,b)=>e3Rp(e3Mad(e3Mad(A,N.u,a),N.v,b));P=mode==='centre'?[at(-x,-y),at(x,-y),at(x,y),at(-x,y)]:[A,at(x,0),at(x,y),at(0,y)];
    }
    const L=e3cContour(sk,P,aux);if(!L)return err('Un côté de ce rectangle existe déjà.');e3cParalCotes(sk,L);
    if(mode==='centre'){const l=e3AddLine(sk,P[0],P[2],true);if(l){delete l.ax;e3cPush(sk,{t:'pt',a:e3cPt(sk,A)},true);e3cRel(sk,'mid',e3PtAt(sk,A),l.id);}}
    const r=fini(L[0]);r.m2=L[1].id;return r;
  }
  if(outil==='slot'){
    let P1=A,P2=B;if(mode==='milieu')P1=e3Sub(e3Mul(A,2),B);
    const u=e3Unit(e3Sub(P2,P1)),w0=e3Cross(n,u);if(e3Len(e3Sub(P2,P1))<1e-3||e3Len(w0)<1e-3)return err('Oblong impossible dans ce plan : choisissez-en un autre.');
    const w=e3Unit(w0),r=Math.abs(e3Dot(e3Sub(C,P1),w));if(!(r>1e-2))return err('Largeur nulle.');
    if(mode==='bouts'){if(e3Len(e3Sub(P2,P1))<=2*r+1e-2)return err('Trop large pour cette longueur.');P1=e3Rp(e3Mad(P1,u,r));P2=e3Rp(e3Mad(P2,u,-r));}
    const a=e3Rp(e3Mad(P1,w,r)),b=e3Rp(e3Mad(P2,w,r)),c=e3Rp(e3Mad(P2,w,-r)),d=e3Rp(e3Mad(P1,w,-r));
    const l1=e3AddLine(sk,a,b,aux),e1=e3cArc(sk,b,e3Mad(P2,u,r),c,aux),l2=e3AddLine(sk,c,d,aux),e2=e3cArc(sk,d,e3Mad(P1,u,-r),a,aux),ax=e3AddLine(sk,P1,P2,true);
    if(!l1||!l2||!e1||!e2)return err('Oblong impossible ici.');
    [[l1,e1,e1.a],[l2,e1,e1.b],[l2,e2,e2.a],[l1,e2,e2.b]].forEach(([l,e,p])=>e3cRel(sk,'tan',l.id,e.id,{p}));e3cRel(sk,'eqr',e1.id,e2.id);
    const R=fini(e1,mode==='bouts'?[]:mode==='milieu'?[1]:[0,1]);R.m2=ax&&ax.id;return R;
  }
  if(outil==='polygon'){
    const k=Math.max(3,Math.min(60,Math.round(o.cotes)||6)),P=e3cPlanPt(B,A,n),d=e3Sub(P,A),r0=e3Len(d);if(r0<1e-3)return err('Polygone trop petit.');
    const v=e3Cross(n,d),S=mode==='cote'?1/Math.cos(Math.PI/k):1,t0=mode==='cote'?-Math.PI/k:0,S0=[];
    for(let i=0;i<k;i++){const t=t0+2*Math.PI*i/k;S0.push(e3Rp(e3Mad(e3Mad(A,d,S*Math.cos(t)),v,S*Math.sin(t))));}
    const L=e3cContour(sk,S0,aux);if(!L)return err('Un côté de ce polygone existe déjà.');L.forEach(l=>{if(k!==4)delete l.ax;});
    const c=e3cPush(sk,{t:'circle',c:e3cPt(sk,A),a:e3PtAt(sk,S0[0]),b:e3cPt(sk,e3cAdd(A,e3Cross(n,e3Sub(S0[0],A))))},true),x=e3cNx(n);if(x)c.nx=x;
    L.forEach((l,i)=>{const p=e3PtAt(sk,S0[i]);if(i&&p!==c.b)e3cRel(sk,'onc',p,c.id);if(i)e3cRel(sk,'eq',L[0].id,l.id);});
    return fini(c,[0]);
  }
  if(outil==='spline'){
    const e=e3cSpline(sk,Q,{ctrl:mode==='ctrl',closed:o.closed,aux});if(!e)return err('Il faut au moins deux points différents.');
    if(!e.closed)[e.pts[0],e.pts[e.pts.length-1]].forEach(p=>{ // partie dans le prolongement d'un trait (moins de 20°) : tangente, comme à plat
      const s=e3Mul(e3cSortie(sk,e,p),-1),f=sk.lines.concat(e3cEnts(sk)).filter(q=>q!==e&&!q.aux&&!q.hd&&!avantNon(q)&&e3cEnds(q).indexOf(p)>=0).map(q=>[q,e3Dot(e3cSortie(sk,q,p),s)]).sort((a,b)=>b[1]-a[1])[0];
      if(f&&f[1]>Math.cos(20*Math.PI/180))e3cCon(sk,'tan',[f[0].id,e.id]);});
    function avantNon(q){return !avant.has(q.id);}
    return fini(e,mode==='ctrl'?[0,Q.length-1]:null);
  }
  if(outil==='cpoint'){const p=e3cPt(sk,A);if(e3cEnts(sk).some(e=>e.t==='pt'&&e.a===p))return err('Il y a déjà un point ici.');return fini(e3cPush(sk,{t:'pt',a:p},true));}
  if(outil==='text'){
    const h=o.h>0?o.h:10,p=e3cPt(sk,A),x=e3cPt(sk,e3Mad(A,N.u,h)),y=e3cPt(sk,e3Mad(A,N.v,h));if(!String(o.str||'').trim())return err('Texte vide.');
    const e=e3cPush(sk,{t:'text',o:p,x,y,str:String(o.str),h});if(o.font)e.font=o.font;return fini(e);
  }
  return err('Outil inconnu.');
}
/* ── croisements de deux traits dans l'espace ── → paramètres sur a */
function e3cCroise(sk,a,b){
  const A=e3cCurve(sk,a),B=e3cCurve(sk,b);if(!A||!B)return [];
  const poly=c=>{const k=Math.max(1,c.n),o=[];for(let i=0;i<=k;i++)o.push(c.at(i/k));return o;},pa=poly(A),pb=poly(B),out=[];
  const fl=L=>{let m=0;for(let i=1;i+1<L.length;i++)m=Math.max(m,e3Len(e3Sub(L[i],e3cMid(L[i-1],L[i+1]))));return m;},tol=.05+2*(fl(pa)+fl(pb));
  const seg=(p,q,r,s)=>{ // distance de deux segments, et leurs abscisses
    const u=e3Sub(q,p),v=e3Sub(s,r),w=e3Sub(p,r),a=e3Dot(u,u),b=e3Dot(u,v),c=e3Dot(v,v),d=e3Dot(u,w),e=e3Dot(v,w),D=a*c-b*b,cl=x=>Math.max(0,Math.min(1,x));
    let x=D>1e-12*a*c?cl((b*e-c*d)/D):0,y=c?cl((b*x+e)/c):0;x=a?cl((b*y-d)/a):0;return [e3Len(e3Sub(e3Mad(p,u,x),e3Mad(r,v,y))),x,y];};
  for(let i=1;i<pa.length;i++)for(let j=1;j<pb.length;j++){
    const r=seg(pa[i-1],pa[i],pb[j-1],pb[j]);if(r[0]>tol)continue;
    let t=(i-1+r[1])/(pa.length-1),s=(j-1+r[2])/(pb.length-1);const h=1e-6,cl=x=>Math.max(0,Math.min(1,x));
    for(let k=0;k<30;k++){ // Gauss-Newton sur l'écart
      const P=A.at(t),Q=B.at(s),w=e3Sub(P,Q),du=e3Mul(e3Sub(A.at(Math.min(1,t+h)),A.at(Math.max(0,t-h))),1/(Math.min(1,t+h)-Math.max(0,t-h))),dv=e3Mul(e3Sub(B.at(Math.min(1,s+h)),B.at(Math.max(0,s-h))),-1/(Math.min(1,s+h)-Math.max(0,s-h)));
      const a11=e3Dot(du,du),a12=e3Dot(du,dv),a22=e3Dot(dv,dv),b1=-e3Dot(du,w),b2=-e3Dot(dv,w),D=a11*a22-a12*a12;if(!(D>1e-14*a11*a22))break;
      const t1=cl(t+(b1*a22-b2*a12)/D),s1=cl(s+(a11*b2-a12*b1)/D),m=Math.abs(t1-t)+Math.abs(s1-s);t=t1;s=s1;if(m<1e-13)break;
    }
    if(e3Len(e3Sub(A.at(t),B.at(s)))<2e-3&&!out.some(x=>e3Len(e3Sub(A.at(x),A.at(t)))<2e-3))out.push(t);
  }
  return out.sort((x,y)=>x-y);
}
function e3cMorceau(sk,e,t){ // morceau de e sous le paramètre t : {lo,hi,tout} (paramètres ; tout : rien ne le coupe)
  const c=e3cCurve(sk,e),L=c.at(1),Z=c.at(0),T=[];
  sk.lines.filter(l=>!l.hd).concat(e3cEnts(sk)).forEach(o=>{if(o===e||o.t==='pt'||o.t==='text')return;e3cCroise(sk,e,o).forEach(x=>{const P=c.at(x);if(!c.closed&&(e3Len(e3Sub(P,L))<2e-3||e3Len(e3Sub(P,Z))<2e-3))return;if(!T.some(y=>e3Len(e3Sub(c.at(y),P))<2e-3))T.push(x);});});
  T.sort((a,b)=>a-b);
  if(c.closed){if(T.length<2)return {lo:0,hi:1,tout:true};const i=T.findIndex(x=>x>t);return i>0?{lo:T[i-1],hi:T[i]}:{lo:T[T.length-1],hi:T[0]};}
  const lo=Math.max(0,...T.filter(x=>x<t)),hi=Math.min(1,...T.filter(x=>x>=t));return {lo,hi,tout:lo===0&&hi===1};
}
function e3cSousSpline(sk,e,t0,t1){ // morceau exact [t0, t1] d'une spline → entité à points de contrôle (non rangée)
  const f=e3cFit(sk,e),u=t=>f.a+(f.b-f.a)*t,xy=bsRange(Object.assign({},f,{P:f.P.map(q=>[q[0],q[1]])}),u(t0),u(t1)),z=bsRange(Object.assign({},f,{P:f.P.map(q=>[q[2],0])}),u(t0),u(t1));
  return {P:xy.P.map((q,i)=>[q[0],q[1],z.P[i][0]]),U:xy.U,p:xy.p||f.p};
}
function e3cPoseSpline(sk,g,aux){ // pôles : points propres à la courbe, sauf ses bouts
  const n=g.P.length-1,pts=g.P.map((q,i)=>{if(i===0||i===n)return e3cPt(sk,q);const k='p'+sk.seq++;sk.pts[k]=e3Rp(q);return k;});
  return e3cPush(sk,{t:'spline',pts,mode:'ctrl',knots:g.U.slice(),deg:g.p},aux);
}
function e3cTrim(sk,id,Q){ // Ajuster : le morceau cliqué s'en va, jusqu'aux traits qui le coupent
  const e=e3cGet(sk,id);if(!e||e.hd||e.t==='pt'||e.t==='text')return {err:'Cliquez un trait.'};
  e3RelsOwn(sk);const c=e3cCurve(sk,e),t=e3cClosest(c,Q),m=e3cMorceau(sk,e,t),P=[c.at(m.lo),c.at(m.hi)];
  if(m.tout){e3cDel(sk,[id]);return {tout:true};}
  const ferme=c.closed,parts=ferme?(m.lo<m.hi?[[m.hi,m.lo+1]]:[[m.hi,m.lo]]):[[0,m.lo],[m.hi,1]].filter(q=>q[1]-q[0]>1e-9),neuf=[];
  sk.dims=(sk.dims||[]).filter(d=>!(d.t==='len'&&d.a===id));sk.rels=sk.rels.filter(r=>!((r.t==='eq'||r.t==='mid')&&(r.a===id||r.b===id)));
  if(e.t==null){
    const b0=e.b,pos=q=>e3cPt(sk,q);
    if(parts[0][0]===0){e.b=pos(P[0]);neuf.push(e.b);if(parts[1]){const l={id:'l'+sk.seq++,a:pos(P[1]),b:b0};['ax','aux','hinge'].forEach(k=>{if(e[k])l[k]=e[k];});sk.lines.push(l);neuf.push(l.a);if(!e.ax)e3cRel(sk,'col',e.id,l.id);}}
    else{e.a=pos(P[1]);neuf.push(e.a);}
  }else if(e3cRond(e)){
    const C=sk.pts[e.c].slice(),nx=e.nx,aux=e.aux,at=x=>c.at(x>1?x-1:x),A=parts.map(([a,b])=>[at(a),at((a+b)/2),at(b)]),N=A.map(q=>e3cArc(sk,q[0],q[1],q[2],aux)).filter(Boolean);
    if(!N.length)return {err:'Morceau trop petit.'};
    const g=N[0];sk.ents=sk.ents.filter(x=>x!==g);Object.keys(e).forEach(k=>{if(k!=='id')delete e[k];});Object.assign(e,g,{id},nx?{nx}:{});if(!nx)delete e.nx;e.c=e3PtAt(sk,C)||e.c;
    if(N[1]){if(!nx)delete N[1].nx;N[1].c=e.c;e3cRel(sk,'eqr',e.id,N[1].id);}
    P.forEach(q=>neuf.push(e3PtAt(sk,q)));
  }else{
    const aux=e.aux,G=ferme&&parts[0][1]>1?[[parts[0][0],1],[0,parts[0][1]-1]].filter(q=>q[1]-q[0]>1e-9):parts,S=G.map(q=>e3cSousSpline(sk,e,q[0],q[1]));
    const b=e3cEnds(e),B=sk.rels.filter(r=>(r.t==='tan'||r.t==='curv')&&(r.a===id||r.b===id)&&b.indexOf(r.p)>=0);
    sk.ents=sk.ents.filter(x=>x!==e);const N=S.map(g=>e3cPoseSpline(sk,g,aux));
    B.forEach(r=>{const s=N.find(x=>e3cEnds(x).indexOf(r.p)>=0);if(s){if(r.a===id)r.a=s.id;else r.b=s.id;}});P.forEach(q=>neuf.push(e3PtAt(sk,q)));
  }
  e3Clean(sk);e3cColle(sk,neuf.filter(p=>p&&sk.pts[p]));return {};
}
/* ── décalage : tous les traits qui se suivent, dans leur plan ── */
function e3cSuiteDe(sk,id){ // chaîne qui contient id, sans embranchement → {chain:[{e,inv}], closed}
  const e0=e3cGet(sk,id),L=sk.lines.filter(l=>!l.hd&&!!l.aux===!!e0.aux).concat(e3cEnts(sk).filter(e=>e.t!=='pt'&&e.t!=='text'&&!!e.aux===!!e0.aux));
  if(!e3cEnds(e0).length)return {chain:[{e:e0,inv:false}],closed:true,seul:true};
  const ch=[{e:e0,inv:false}],vu=new Set([e0]),suiv=p=>{const V=L.filter(q=>e3cEnds(q).indexOf(p)>=0);const R=V.filter(q=>!vu.has(q));return V.length===2&&R.length===1?R[0]:null;};
  let p=e3cEnds(e0)[1],q;while((q=suiv(p))){const b=e3cEnds(q),inv=b[0]!==p;vu.add(q);ch.push({e:q,inv});p=b[inv?0:1];}
  const deb=e3cEnds(e0)[0],closed=ch.length>1&&p===deb;
  if(!closed){p=deb;while((q=suiv(p))){const b=e3cEnds(q),inv=b[1]!==p;vu.add(q);ch.unshift({e:q,inv});p=b[inv?1:0];}}
  return {chain:ch,closed};
}
function e3cPlanDe(sk,ch,n0){ // normale du plan de la chaîne ; null si elle n'est pas plane
  const P=sk.pts,ids=[...new Set([].concat(...ch.map(q=>e3cEntPtsL(q.e))))],r=ch.find(q=>e3cRond(q.e));let n=r?e3cNor(r.e,P):null;const O=P[ids[0]];
  if(!n){let bd=1e-9;ids.forEach(a=>ids.forEach(b=>{const x=e3Cross(e3Sub(P[a],O),e3Sub(P[b],O));if(e3Len(x)>bd){bd=e3Len(x);n=x;}}));
    if(!n||bd<1e-6){const A=e3Unit(e3Sub(P[ids[1]],O)),w=e3Sub(n0,e3Mul(A,e3Dot(n0,A)));if(e3Len(w)<.1)return null;n=w;}}
  n=e3Unit(n);return ids.every(k=>Math.abs(e3Dot(e3Sub(P[k],O),n))<1e-3)?n:null;
}
function e3cOffset(sk,id,d,Q,n0){ // d > 0 ; Q : point du côté voulu
  const e0=e3cGet(sk,id);if(!e0||e0.hd||e0.t==='pt'||e0.t==='text')return {err:'Cliquez un trait.'};if(!(d>1e-3))return {err:'Distance illisible.'};
  e3RelsOwn(sk);sk.dims=sk.dims||[];
  const S=e3cSuiteDe(sk,id),n=e3cPlanDe(sk,S.chain,n0);if(!n)return {err:'Le décalage demande des traits dans un même plan.'};
  const G=S.chain.map(({e,inv})=>{const c=e3cCurve(sk,e),at=t=>c.at(inv?1-t:t),h=1e-5,tg=t=>e3Unit(e3Sub(at(Math.min(1,t+h)),at(Math.max(0,t-h))));return {e,inv,at,c,tg,no:t=>e3Cross(n,tg(t))};});
  let b=null,bd=1e99;G.forEach(g=>{const t0=e3cClosest(g.c,Q),t=g.inv?1-t0:t0,x=e3Len(e3Sub(g.at(t),Q));if(x<bd){bd=x;b=e3Dot(e3Sub(Q,g.at(t)),g.no(Math.max(.001,Math.min(.999,t))));}});
  const s=(b>=0?1:-1)*d,N=G.length,prim=g=>{ // droite ou cercle décalé
    if(g.e.t==null)return {p:e3Mad(g.at(0),g.no(.5),s),u:g.tg(.5)};
    if(e3cRond(g.e)){const C=sk.pts[g.e.c],R=e3cRay(g.e,sk.pts),k=e3Dot(e3Sub(C,g.at(.5)),g.no(.5))>0?1:-1;return {c:C,r:R-k*s,k};}return null;};
  const F=G.map(prim);if(F.some(f=>f&&f.c&&!(f.r>1e-2)))return {err:'Décalage trop grand : un arc disparaîtrait.'};
  const joint=(i,j)=>{ // point commun des traits décalés i et j
    const g=G[i],h=G[j],P=g.at(1),a=g.no(1),b=h.no(0),k=1+e3Dot(a,b);if(e3Dot(a,b)>1-1e-6)return e3Mad(P,a,s);
    const f=F[i],q=F[j],pres=L=>L.filter(Boolean).sort((x,y)=>e3Len(e3Sub(x,P))-e3Len(e3Sub(y,P)))[0]||null;
    const dc=(l,c)=>{const w=e3Sub(c.c,l.p),t=e3Dot(w,l.u),m=e3Mad(l.p,l.u,t),x=c.r*c.r-e3Dot(e3Sub(c.c,m),e3Sub(c.c,m));return x<0?null:pres([e3Mad(m,l.u,Math.sqrt(x)),e3Mad(m,l.u,-Math.sqrt(x))]);};
    if(f&&q&&f.u&&q.u)return k<1e-3?null:e3Mad(P,e3cAdd(a,b),s/k);
    if(f&&q&&f.u&&q.c)return dc(f,q);if(f&&q&&f.c&&q.u)return dc(q,f);
    if(f&&q){const w=e3Sub(q.c,f.c),D=e3Len(w);if(D<1e-9)return null;const x=(D*D+f.r*f.r-q.r*q.r)/(2*D),y=f.r*f.r-x*x;if(y<0)return null;const u=e3Unit(w),v=e3Cross(n,u),m=e3Mad(f.c,u,x);return pres([e3Mad(m,v,Math.sqrt(y)),e3Mad(m,v,-Math.sqrt(y))]);}
    return k<1e-3?null:e3Mad(P,e3cAdd(a,b),s/k);};
  const V=[];for(let i=0;i<=N;i++){const p=S.seul?null:i===0?(S.closed?joint(N-1,0):e3Mad(G[0].at(0),G[0].no(0),s)):i===N?(S.closed?V[0]:e3Mad(G[N-1].at(1),G[N-1].no(1),s)):joint(i-1,i);if(!S.seul&&!p)return {err:'Décalage impossible ici : il ne reste pas de coin.'};V.push(p&&e3Rp(p));}
  const aux=!!e0.aux,M=[];
  for(let i=0;i<N;i++){const g=G[i],f=F[i];let x=null;
    if(g.e.t==null){if(e3Dot(e3Sub(V[i+1],V[i]),g.tg(.5))<1e-3)return {err:'Décalage trop grand : un côté disparaîtrait.'};x=e3AddLine(sk,V[i],V[i+1],aux);}
    else if(g.e.t==='circle')x=e3cCircle(sk,f.c,n,e3Mad(f.c,e3Unit(e3Sub(g.at(0),f.c)),f.r),aux);
    else if(g.e.t==='arc'){x=e3cArcCentre(sk,f.c,n,V[i],V[i+1],aux,f.k);if(x&&!g.e.nx)delete x.nx;}
    else{const fit=e3cFit(sk,g.e),K=S.seul?2*g.e.pts.length+2:Math.max(8,3*(fit.P.length-1)),L=[];for(let k=0;k<(S.seul?K:K+1);k++)L.push(!S.seul&&k===0?V[i]:!S.seul&&k===K?V[i+1]:e3Rp(e3Mad(g.at(k/K),g.no(Math.max(1e-4,Math.min(1-1e-4,k/K))),s)));x=e3cSpline(sk,L,{closed:S.seul,aux});}
    if(!x)return {err:'Décalage impossible ici.'};M.push([x,g.e]);}
  const K=M.filter(q=>q[0].t!=='spline');if(K.length){const D={id:'d'+sk.seq++,t:'off',a:K[0][0].id,b:K[0][1].id,v:e3R(d)};D.x=e3cOffSens(sk,K[0][0],K[0][1]);sk.dims.push(D);
    K.slice(1).forEach(([x,o])=>e3cRel(sk,'off',x.id,o.id,{m:D.id,x:e3cOffSens(sk,x,o)}));return {d:D,ids:M.map(q=>q[0].id)};}
  return {ids:M.map(q=>q[0].id)};
}
const e3cOffSens=(sk,a,b)=>e3cRond(a)&&e3cRay(a,sk.pts)<e3cRay(b,sk.pts)?-1:1;
/* ── arête ou section de la pièce → trait fixe ── D : {k:'line',a,b} | {k:'circle',c,n,a} | {k:'arc',a,m,b} | {k:'pts',pts,closed} */
function e3cFixe(sk,D,aux,src){
  let e=null;sk.rels=sk.rels||[];
  if(D.k==='pt')e=e3cPush(sk,{t:'pt',a:e3cPt(sk,D.p)},aux);
  else if(D.k==='line'){e=e3AddLine(sk,D.a,D.b,aux);}
  else if(D.k==='circle')e=e3cCircle(sk,D.c,D.n,D.a,aux);else if(D.k==='arc')e=e3cArc(sk,D.a,D.m,D.b,aux);else e=e3cSpline(sk,D.pts,{closed:D.closed,aux});
  if(!e)return null;if(src)e.src=src;
  e3cEntPtsL(e).forEach(p=>{if(!sk.rels.some(r=>r.t==='fix'&&r.a===p))sk.rels.push({id:'r'+sk.seq++,t:'fix',a:p});});return e;
}
