/* ---------- esquisse 3D du mode CAO : elle suit ce à quoi elle est accrochée (V1.31.1) ----------
   Fred, 20/12 : « quand le plan change », l'esquisse à plat posée dessus a suivi, pas l'esquisse 3D accrochée à ses coins.
   Accroché = au même endroit qu'un point (ou milieu de trait) d'une esquisse à plat, ou d'une esquisse 3D placée avant elle dans
   l'arbre. Rien n'est écrit dans le fichier : à chaque rejeu on compare la place de ces points à celle du rejeu précédent
   (E3S_MEM) ; les points restés à l'ancienne place vont à la nouvelle. Un point glissé ailleurs n'est donc plus accroché.
   Le reste du tracé :
   · tout ce qui se touche ne tient qu'à des points partis ensemble : le tracé se déplace d'un bloc ;
   · sinon les points de passage entre les deux bouts d'une courbe se répartissent le déplacement, et un trait dont l'autre
     bout est libre (tangente, trait de construction) se déplace avec son point ;
   · puis contraintes et cotes (e3Solve), puis copies des répétitions (e3rSuit).
   Un point accroché aussi à une esquisse à plat qui n'a pas bougé reste en place. Sommets de la pièce : pas suivis. */
const E3S_MEM=new WeakMap(); // document → {P: Map clé → place, S: {esquisse → signature}}
const E3S_TOL=1e-4;
function e3sPoints(sk){ // esquisse à plat → [[clé, place]], hors points repris d'une esquisse 3D (ils la suivent, pas l'inverse)
  const E=(sk.entities||[]).filter(e=>e&&!(e.skSrc&&e.skSrc.s3)),Q=sk.points||{},o=[];
  const mets=(k,x,y)=>{if(isFinite(x)&&isFinite(y))o.push([sk.id+'|'+k,occW(sk,x,y)]);};
  skpPoints({entities:E,points:Q}).forEach(p=>mets(p,Q[p].x,Q[p].y));
  E.forEach(e=>{
    if(e.t==='line'&&!e.handle&&Q[e.p1]&&Q[e.p2])mets('m'+e.id,(Q[e.p1].x+Q[e.p2].x)/2,(Q[e.p1].y+Q[e.p2].y)/2);
    else if(e.t==='arc'&&Q[e.pc]&&e.r>0){const a=arcAngles(sk,e);if(a){const t=(a.a1+a.a2)/2;mets('m'+e.id,Q[e.pc].x+Math.cos(t)*e.r,Q[e.pc].y+Math.sin(t)*e.r);}}
  });
  return o;
}
function e3sPoints3(s){
  const o=Object.keys(s.pts).map(k=>[s.id+'|'+k,s.pts[k].slice()]);
  s.lines.forEach(l=>o.push([s.id+'|m'+l.id,e3cMid(s.pts[l.a],s.pts[l.b])]));return o;
}
function e3sGrille(L){ // [[place, valeur]] → f(point) : valeurs à moins de E3S_TOL
  const c=1e-3,G=new Map(),k=(x,y,z)=>x+','+y+','+z,i=v=>Math.floor(v/c);
  L.forEach(q=>{const n=k(...q[0].map(i));if(!G.has(n))G.set(n,[]);G.get(n).push(q);});
  return p=>{
    const R=[],A=p.map(v=>[...new Set([i(v-E3S_TOL),i(v+E3S_TOL)])]);
    A[0].forEach(x=>A[1].forEach(y=>A[2].forEach(z=>(G.get(k(x,y,z))||[]).forEach(q=>{if(e3Len(e3Sub(q[0],p))<E3S_TOL)R.push(q[1]);}))));
    return R;};
}
function e3sBouge(s,vise){ // vise(place) → déplacement, [0,0,0] (tenu) ou null (libre) → places nouvelles {point: place}, ou null
  const T=s.lines.concat(e3cEnts(s)).filter(e=>!e.rep),D=new Map(),nb={},autour={};
  T.forEach(e=>{const K=[...new Set(e3cEntPtsL(e))].filter(p=>s.pts[p]);
    K.forEach(p=>{nb[p]=(nb[p]||0)+1;(autour[p]=autour[p]||new Set());K.forEach(q=>autour[p].add(q));});});
  const pts=Object.keys(nb),fixe=new Set((s.rels||[]).filter(r=>r.t==='fix').map(r=>r.a));
  pts.forEach(p=>{const d=vise(s.pts[p]);if(d)D.set(p,d);else if(fixe.has(p))D.set(p,[0,0,0]);});
  if(![...D.values()].some(d=>e3Len(d)>1e-6))return null;
  const tenus=new Set(D.keys()),vus=new Set(),eg=(a,b)=>e3Len(e3Sub(a,b))<1e-5;
  pts.forEach(p0=>{ // ce qui se touche
    if(vus.has(p0))return;const B=[p0];vus.add(p0);for(let i=0;i<B.length;i++)autour[B[i]].forEach(q=>{if(!vus.has(q)){vus.add(q);B.push(q);}});
    const H=B.filter(p=>tenus.has(p));if(H.length&&H.every(p=>eg(D.get(p),D.get(H[0]))))B.forEach(p=>D.set(p,D.get(H[0])));
  });
  T.forEach(e=>{
    if(e.t==null||e.t==='circle'||e.t==='pt'||e.t==='text'||e.closed)return;
    const [a,b]=e3cEnds(e);if(!D.has(a)&&!D.has(b))return;
    const da=D.get(a)||[0,0,0],db=D.get(b)||[0,0,0],K=e.t==='arc'?[a,e.m,b]:e.pts,L=[0];
    for(let i=1;i<K.length;i++)L.push(L[i-1]+e3Len(e3Sub(s.pts[K[i]],s.pts[K[i-1]])));
    // part de chaque point : sa hauteur dans le sens du déplacement (aller puis retour : mêmes points), sinon sa longueur
    const A=s.pts[a],v=e3Sub(db,da),h=e3Dot(e3Sub(s.pts[b],A),v),H=K.map(p=>e3Dot(e3Sub(s.pts[p],A),v)/h),haut=Math.abs(h)>.1*e3Len(v)*L[L.length-1]&&H.every(t=>t>-1e-9&&t<1+1e-9);
    K.forEach((p,i)=>{if(i&&i<K.length-1&&!D.has(p)){const t=haut?H[i]:L[i]/(L[L.length-1]||1);D.set(p,da.map((v,k)=>v+(db[k]-v)*t));}});
  });
  s.lines.forEach(l=>{if(l.rep)return;[[l.a,l.b],[l.b,l.a]].forEach(([p,q])=>{if(D.has(p)&&!D.has(q)&&nb[q]===1)D.set(q,D.get(p));});});
  const N={};D.forEach((d,p)=>{if(e3Len(d)>1e-6)N[p]=e3Rp(e3Sub(s.pts[p],d.map(v=>-v)));});
  return {N,tenus};
}
function e3sApplique(s,M,change){ // → true si l'esquisse a bougé ; impossible : elle reste comme elle était, et c'est dit
  const avant=JSON.stringify([s.pts,s.lines,s.ents,s.rels,s.dims,s.reps,s.seq]);
  let ok=true;
  if(M){
    const P=JSON.parse(JSON.stringify(s.pts));Object.assign(s.pts,M.N);const ref=JSON.parse(JSON.stringify(s.pts));
    ok=e3Solve(s,{ref,fix:[...M.tenus]});
    if(!ok){s.pts=P;}
  }
  if(ok&&change.size&&e3cProjMaj(s,x=>change.has(x.sk||x.s3))<0)ok=false; // traits repris d'une esquisse qui a changé
  if(ok)ok=e3rSuit(s);
  if(!ok){
    const k=['pts','lines','ents','rels','dims','reps','seq'];JSON.parse(avant).forEach((v,i)=>{if(v==null)delete s[k[i]];else s[k[i]]=v;});
    s._suiviKo=true;try{faceEl.textContent='⚠ « '+s.name+' » ne peut pas suivre : ses cotes ou ses contraintes l’en empêchent.';}catch(e){}
    return false;
  }
  delete s._suiviKo;e3RefVals(s);
  return avant!==JSON.stringify([s.pts,s.lines,s.ents,s.rels,s.dims,s.reps,s.seq]);
}
function e3sSuivre(){ // à chaque rejeu, une fois les esquisses à plat en place → true si une esquisse 3D a bougé
  const L=e3List().filter(s=>s.cao&&!s.rep);if(!L.length){E3S_MEM.delete(doc);return false;}
  const M=E3S_MEM.get(doc),N={P:new Map(),S:{}},depl=[],calme=[[[0,0,0],1]],change=new Set();let ch=false;
  const voit=(id,sig,pts,plat)=>{
    N.S[id]=sig;if(M&&M.S[id]!=null&&M.S[id]!==sig)change.add(id);
    pts.forEach(([k,p])=>{
      const a=M&&M.P.get(k);if(a&&e3Len(e3Sub(p,a))>1e-6){depl.push([a,e3Sub(p,a)]);N.P.set(k,p);}
      else{if(plat)calme.push([p,1]);N.P.set(k,a||p);}});
  };
  (doc.sketches||[]).forEach(sk=>{if(sk&&!repCloneSkName(sk))voit(sk.id,skSig(sk),e3sPoints(sk),true);});
  L.forEach(s=>{
    if(depl.length||change.size){
      const ou=e3sGrille(depl),la=e3sGrille(calme);
      const B=e3sBouge(s,p=>{if(la(p).length)return [0,0,0];const d=ou(p);return d.length?d[0]:null;});
      const suit=new Set(s.lines.concat(e3cEnts(s)).filter(e=>e.src&&change.has(e.src.sk||e.src.s3)).map(e=>e.src.sk||e.src.s3));
      if((B||suit.size)&&!(e3Mode&&e3Mode.id===s.id)&&e3sApplique(s,B,suit))ch=true;
    }
    voit(s.id,swE3Sig(s),e3sPoints3(s),false);
  });
  E3S_MEM.set(doc,N);return ch;
}
function e3sNote(s){ // V1.35.1 : esquisse 3D rouverte : sa place de départ en mémoire (une annulation sans rejeu la laissait fausse), pour que ce qui y est accroché suive quand on la quitte
  let M=E3S_MEM.get(doc);if(!M)E3S_MEM.set(doc,M={P:new Map(),S:{}});
  e3sPoints3(s).forEach(([k,p])=>M.P.set(k,p));M.S[s.id]=swE3Sig(s);
}
function e3sHerite(c){const M=E3S_MEM.get(doc);if(M)E3S_MEM.set(c,{P:new Map(M.P),S:Object.assign({},M.S)});return c;} // copie du document (rejeu de fond)
