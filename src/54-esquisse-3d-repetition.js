/* ---------- esquisse 3D du mode CAO : RÉPÉTITION (V1.30.0) — modèle ----------
   Fred, 20/12 : « répétitions dans l'esquisse 3d aussi? » Même principe qu'à plat (50-esquisse-99) : une fiche
     sk.reps=[{id:'q…',mode:'lin'|'circ'|'mir',name,src:[…],skip:[clés],pm:{exemplaire|point : point copié}}]
       lin  : copies, dist, dir 'x'|'y'|'z' ou dl (ligne ; dv : sa dernière direction) ; lin2 : copies2, dist2, dir2 | dl2
       circ : copies, angle, ax 'x'|'y'|'z' passant par le point p (sinon l'origine), ou al (ligne d'axe ; av : sa dernière place)
       mir  : pl 'XY'|'XZ'|'YZ' passant par p (sinon l'origine), ou pn {o,n} plan pris sur une face
   src : lignes et courbes, ou AUTRE RÉPÉTITION (son motif entier est recopié). Les copies sont de vraies lignes et courbes
   marquées rep (fiche), rs (source), rk (exemplaire) ; leurs points (pm) sont fixes pour le solveur, replacés par e3rSuit
   après chaque retouche. Tout est pur ici ; l'outil est dans 56-esquisse-3d-repetition. */
const E3R_MAX=2000; // traits copiés par une répétition, au plus
const E3R_COPIE='Copie d’une répétition : faites-le sur l’original, les copies suivent.';
const E3_PL_N={XY:[0,0,1],XZ:[0,1,0],YZ:[1,0,0]};
const e3rReps=sk=>sk&&sk.reps||[],e3rGet=(sk,id)=>e3rReps(sk).find(r=>r.id===id)||null;
const e3rNom=r=>r.name||(r.mode==='mir'?'Symétrie':r.mode==='circ'?'Répétition circulaire':r.lin2?'Répétition 2 directions':'Répétition linéaire');
function e3rPids(sk){const f=new Set();e3rReps(sk).forEach(r=>{for(const k in r.pm||{})if(sk.pts[r.pm[k]])f.add(r.pm[k]);});return f;}
function e3rNorm(L,o){ // lecture d'un fichier ; une copie sans fiche redevient un trait ordinaire
  const F=k=>typeof k==='number'&&isFinite(k),V=a=>Array.isArray(a)&&a.length===3&&a.every(F),vus=new Set(),R=[];
  (Array.isArray(L)?L:[]).forEach(r=>{if(!r||typeof r.id!=='string'||vus.has(r.id)||['lin','circ','mir'].indexOf(r.mode)<0||!Array.isArray(r.src))return;vus.add(r.id);
    const q={id:r.id,mode:r.mode,src:r.src.filter(x=>typeof x==='string')};if(typeof r.name==='string')q.name=r.name;
    ['copies','copies2','dist','dist2','angle'].forEach(k=>{if(F(r[k]))q[k]=r[k];});['dir','dir2','ax'].forEach(k=>{if(E3_AX[r[k]])q[k]=r[k];});['dl','dl2','al'].forEach(k=>{if(typeof r[k]==='string')q[k]=r[k];});
    ['dv','dv2'].forEach(k=>{if(V(r[k]))q[k]=r[k].slice();});if(r.av&&V(r.av.o)&&V(r.av.u))q.av={o:r.av.o.slice(),u:r.av.u.slice()};if(r.pn&&V(r.pn.o)&&V(r.pn.n))q.pn={o:r.pn.o.slice(),n:r.pn.n.slice()};
    if(r.lin2)q.lin2=true;if(E3_PL_N[r.pl])q.pl=r.pl;if(typeof r.p==='string'&&o.pts[r.p])q.p=r.p;if(Array.isArray(r.skip))q.skip=r.skip.map(String);
    ['expr','pname'].forEach(k=>{if(r[k]&&typeof r[k]==='object')q[k]=Object.assign({},r[k]);});
    q.pm={};for(const k in r.pm||{})if(o.pts[r.pm[k]])q.pm[k]=r.pm[k];R.push(q);});
  o.lines.concat(o.ents||[]).forEach(e=>{if(e.rep&&!vus.has(e.rep)){delete e.rep;delete e.rs;delete e.rk;}});
  if(R.length)o.reps=R;
}
/* ── exemplaires ── */
function e3rDir(sk,r,k){
  const l=r['dl'+k]&&e3LineById(sk,r['dl'+k]),u=l&&e3Sub(sk.pts[l.b],sk.pts[l.a]);
  if(u&&e3Len(u)>1e-9)r['dv'+k]=e3Unit(u);else if(r['dl'+k]&&!l)delete r['dl'+k];
  return E3_AX[r['dir'+k]]||r['dv'+k]||[1,0,0];
}
function e3rTourne(O,u,a){const c=Math.cos(a),s=Math.sin(a);return P=>{const w=e3Sub(P,O),h=e3Dot(w,u);return e3cAdd(O,e3cAdd(e3cAdd(e3Mul(w,c),e3Mul(e3Cross(u,w),s)),e3Mul(u,h*(1-c))));};}
function e3rAxe(sk,r){ // axe d'une répétition circulaire → {o,u}
  const l=r.al&&e3LineById(sk,r.al);if(l&&e3LineLen(sk,l)>1e-9)r.av={o:sk.pts[l.a].slice(),u:e3Unit(e3Sub(sk.pts[l.b],sk.pts[l.a]))};else if(r.al&&!l)delete r.al;
  return E3_AX[r.ax]?{o:sk.pts[r.p]||[0,0,0],u:E3_AX[r.ax]}:r.av||{o:[0,0,0],u:E3_AX.z};
}
const e3rPlan=(sk,r)=>E3_PL_N[r.pl]?{o:sk.pts[r.p]||[0,0,0],n:E3_PL_N[r.pl]}:r.pn||{o:[0,0,0],n:E3_PL_N.YZ};
function e3rCells(sk,r){ // [{k,f:P→P}], original exclu — mêmes clés qu'à plat et que la répétition 3D
  const o=[];
  if(r.mode==='mir'){const p=e3rPlan(sk,r);return [{k:'1',f:P=>e3Mad(P,p.n,-2*e3Dot(e3Sub(P,p.o),p.n))}];}
  if(r.mode==='circ'){const a=e3rAxe(sk,r),st=repCircStep(r)*Math.PI/180,n=repMaxCopies(r.copies);for(let i=1;i<=n;i++)o.push({k:String(i),f:e3rTourne(a.o,a.u,st*i)});return o;}
  const u=e3rDir(sk,r,''),v=r.lin2?e3rDir(sk,r,'2'):[0,0,0],n=repMaxCopies(r.copies),m=r.lin2?repMaxCopies(r.copies2):0,a=+r.dist||0,b=+r.dist2||0;
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){if((!i&&!j)||o.length>=REPEAT_MAX)continue;const d=e3cAdd(e3Mul(u,a*i),e3Mul(v,b*j));o.push({k:i+','+j,f:P=>e3cAdd(P,d)});}
  return o;
}
/* ── sources ── */
function e3rTient(sk,id,de,n){const r=e3rGet(sk,id);return id===de||!!r&&(n||0)<50&&r.src.some(s=>e3rTient(sk,s,de,(n||0)+1));} // « id » vient-il de la répétition « de » ?
function e3rExpand(sk,r,vu){ // traits à recopier, motif entier d'une autre répétition compris
  const o=new Set();vu=vu||new Set();if(vu.has(r.id))return [];vu.add(r.id);
  r.src.forEach(id=>{const q=e3rGet(sk,id);if(q){e3rExpand(sk,q,vu).forEach(x=>o.add(x));sk.lines.concat(e3cEnts(sk)).forEach(x=>{if(x.rep===q.id)o.add(x);});}
    else{const e=e3cGet(sk,id);if(e&&!e.hd&&!e.rep)o.add(e);}});
  return [...o];
}
function e3rSource(sk,e){let g=0;while(e&&e.rep&&g++<50){const o=e3cGet(sk,e.rs);if(!o)break;e=o;}return e;}
function e3rAncres(sk){ // points dont une répétition se sert : réunis à un autre, ce sont eux qui restent
  const s=new Set(),L=id=>{const e=id&&e3cGet(sk,id);if(e&&!e.rep)e3cEntPtsL(e).forEach(p=>s.add(p));};
  e3rReps(sk).forEach(r=>{r.src.concat([r.dl,r.dl2,r.al]).forEach(L);if(r.p)s.add(r.p);});return s;
}
/* ── remettre les copies en accord avec leurs originaux → {mv, lie} ── */
function e3rSync(sk){
  if(!sk.reps)return {mv:0,lie:false};
  const P=sk.pts,old=new Map(),fait=new Map();let mv=0,apres=0;
  sk.lines.concat(e3cEnts(sk)).forEach(e=>{if(e.rep)old.set(e.rep+'|'+e.rs+'|'+e.rk,e);});
  sk.lines=sk.lines.filter(l=>!l.rep);sk.ents=e3cEnts(sk).filter(e=>!e.rep);
  const une=r=>{
    if(fait.has(r.id))return;fait.set(r.id,1);const pm=r.pm||{},npm={};r.pm=npm;
    r.src=r.src.filter((id,i,L)=>L.indexOf(id)===i&&(e3rGet(sk,id)?!e3rTient(sk,id,r.id):!!e3cGet(sk,id)));
    r.src.forEach(id=>{const q=e3rGet(sk,id);if(q)une(q);});
    const S=e3rExpand(sk,r),skip=repSkipSet({mode:'lin',skip:r.skip});
    // deux points au même endroit (bout sur le plan de symétrie, motif qui s'enchaîne) : un seul, la chaîne reste continue
    const G=new Map(),U=E3_TOL,N=X=>X.map(v=>Math.round(v/U)),paires=new Set(),paire=(a,b)=>a<b?a+'|'+b:b+'|'+a;
    const pres=X=>{const n=N(X);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const L=G.get((n[0]+i)+':'+(n[1]+j)+':'+(n[2]+k)),q=L&&L.find(p=>e3Len(e3Sub(P[p],X))<=U);if(q)return q;}return null;};
    const note=p=>{const k=N(P[p]).join(':');if(!G.has(k))G.set(k,[]);if(G.get(k).indexOf(p)<0)G.get(k).push(p);};
    const vis=e=>e.t==='circle'?[e.c]:e.t==='arc'?[e.c,e.a,e.b]:e.t==='text'?[e.o]:e.t==='spline'?[e.pts[0],e.pts[e.pts.length-1]]:e3cEntPtsL(e);
    S.forEach(e=>{vis(e).forEach(note);if(e.t==null)paires.add(paire(e.a,e.b));});
    let C=e3rCells(sk,r);const mx=Math.max(1,Math.floor(E3R_MAX/Math.max(1,S.length)));if(C.length>mx)C=C.slice(0,mx);
    C.forEach(c=>{
      if(skip.has(c.k))return;const loc=new Map();
      const pose=(cle,Q,cache)=>{
        let id=loc.get(cle);if(id)return id;const X=e3Rp(c.f(Q)),k=c.k+'|'+cle,moi=pm[k]&&P[pm[k]]?pm[k]:null;id=cache?null:pres(X);
        if(id&&id!==moi){if(moi)P[moi]=X.slice();} // ce qui tenait à l'ancien point le rejoint (e3Weld)
        else{id=moi||'p'+sk.seq++;mv=Math.max(mv,P[id]?e3Len(e3Sub(P[id],X)):1);P[id]=X;npm[k]=id;if(!cache)note(id);}
        loc.set(cle,id);return id;};
      const pt=(p,cache)=>pose(p,P[p],cache);
      S.forEach(e=>{
        const n={};
        if(e.t==null){n.a=pt(e.a);n.b=pt(e.b);const k=paire(n.a,n.b);if(n.a===n.b||paires.has(k))return;paires.add(k);}
        else if(e.t==='circle'){
          const F=x=>c.f(P[x]),m=e3Cross(e3Sub(F(e.a),F(e.c)),e3Sub(F(e.b),F(e.c)));if(e3Len(e3Sub(F(e.c),P[e.c]))<1e-5&&e3Len(e3Cross(e3Unit(m),e3Unit(e3cNor(e,P))))<1e-6)return; // sa propre image
          Object.assign(n,{t:'circle',c:pt(e.c),a:pt(e.a,true),b:pt(e.b,true)});}
        else if(e.t==='arc'){Object.assign(n,{t:'arc',c:pt(e.c),a:pt(e.a),b:pt(e.b)});if(n.c===e.c&&((n.a===e.a&&n.b===e.b)||(n.a===e.b&&n.b===e.a))&&e3Len(e3Sub(c.f(P[e.m]),P[e.m]))<1e-5)return;n.m=pt(e.m,true);}
        else if(e.t==='pt'){n.t='pt';n.a=pt(e.a);if(n.a===e.a)return;}
        else if(e.t==='text'){Object.assign(n,{t:'text',o:pt(e.o),x:pt(e.x,true),y:pt(e.y,true),str:e.str,h:e.h});if(e.font)n.font=e.font;}
        else if(e.t==='spline'){ // forme exacte : mêmes pôles, mêmes nœuds (poignées comprises)
          // V1.35.1 : clés posées dans l'ordre de la relecture (e3cEntClone : t, pts, mode) ; « mode » avant « pts » changeait l'empreinte
          // du tracé (swE3Sig, donc celle du document et la clé du balayage) à la réouverture, puis encore à la première retouche
          n.t='spline';n.pts=null;n.mode='ctrl';
          if(e.mode==='ctrl'){const m=e.pts.length-1;n.pts=e.pts.map((p,i)=>pt(p,!!e.knots&&i>0&&i<m));if(e.closed)n.closed=true;if(e.knots){n.knots=e.knots.slice();n.deg=e.deg;}}
          else{const f=e3cFit(sk,e);if(!f)return;const m=f.P.length-1;n.pts=f.P.map((q,i)=>i===0?pt(e.pts[0]):i===m?pt(e.closed?e.pts[0]:e.pts[e.pts.length-1]):pose(e.id+'#'+i,q,true));n.knots=f.U.slice();n.deg=f.p;}
        }else return;
        if(e.aux)n.aux=true;
        const o=old.get(r.id+'|'+e.id+'|'+c.k),q=Object.assign({id:o?o.id:(e.t==null?'l':'e')+sk.seq++},n,{rep:r.id,rs:e.id,rk:c.k});if(!o)mv=Math.max(mv,1);apres++;
        (e.t==null?sk.lines:sk.ents).push(q);
      });
    });
  };
  sk.reps.slice().forEach(une);
  for(let n=-1;n!==sk.reps.length;){n=sk.reps.length;sk.reps=sk.reps.filter(r=>r.src.some(id=>e3cGet(sk,id)||e3rGet(sk,id)));} // de proche en proche
  if(!sk.reps.length)delete sk.reps;
  if(old.size!==apres)mv=Math.max(mv,1);
  e3Clean(sk);
  const f=e3rPids(sk),I=id=>!!id&&(f.has(id)||!!(e3cGet(sk,id)||{}).rep);
  const lie=sk.lines.concat(e3cEnts(sk)).some(e=>!e.rep&&e3cEntPtsL(e).some(p=>f.has(p)))||(sk.rels||[]).concat((sk.dims||[]).filter(d=>!d.ref)).some(x=>[x.a,x.b,x.p,x.m].some(I));
  return {mv,lie};
}
function e3rSuit(sk){ // après une retouche : copies replacées, puis ce qui s'y accroche → false si c'est impossible
  if(!sk.reps)return true;let r=e3rSync(sk);
  for(let i=0;i<4&&r.lie&&r.mv>2e-6;i++){if(!e3Solve(sk,{ref:JSON.parse(JSON.stringify(sk.pts))}))return false;r=e3rSync(sk);}
  return true;
}
/* ── ce que l'utilisateur fait sur une copie ── */
function e3rDe(sk,id){const e=e3cGet(sk,id);if(e)return e.rep||null;const r=e3rReps(sk).find(q=>Object.keys(q.pm||{}).some(k=>q.pm[k]===id));return r?r.id:null;}
function e3rBoucle(sk,refs){ // entre un original et SA copie, ou entre copies seules : la cote mesure sans piloter, la contrainte est refusée
  if(!sk.reps)return false;const R=refs.filter(Boolean),C=R.filter(x=>e3rDe(sk,x));if(!C.length)return false;if(C.length===R.length)return true;
  return C.some(c=>{const r=e3rGet(sk,e3rDe(sk,c)),S=new Set();if(!r)return false;e3rExpand(sk,r).forEach(e=>{let g=0;for(let x=e;x&&g++<50;x=x.rep?e3cGet(sk,x.rs):null){S.add(x.id);e3cEntPtsL(x).forEach(p=>S.add(p));}});return R.some(x=>!e3rDe(sk,x)&&S.has(x));});
}
function e3rSuppr(sk,ids){ // copies choisies puis Suppr : leurs exemplaires partent → ce qui reste à effacer normalement
  const C=new Map(),put=(r,k)=>{if(!C.has(r))C.set(r,new Set());C.get(r).add(k);};
  const L=ids.filter(id=>{const e=e3cGet(sk,id);if(e&&e.rep){put(e.rep,e.rk);return false;}
    if(sk.pts[id])for(const r of e3rReps(sk))for(const k in r.pm)if(r.pm[k]===id){put(r.id,k.split('|')[0]);return false;}return !e3rGet(sk,id)||(C.set(id,null),false);});
  C.forEach((K,id)=>{const r=e3rGet(sk,id);if(!r)return;const tous=new Set(sk.lines.concat(e3cEnts(sk)).filter(e=>e.rep===id).map(e=>e.rk));
    if(!K||r.mode==='mir'||[...tous].every(k=>K.has(k)))r.src=[];else r.skip=(r.skip||[]).concat([...K]);});
  return L;
}
const e3rIds=sk=>new Set(sk.lines.concat(e3cEnts(sk)).map(e=>e.id));
function e3rAdopte(sk,ids,avant){ // congé, chanfrein, ajustement d'un original : ce qui en naît rejoint le motif
  const N=sk.lines.concat(e3cEnts(sk)).filter(e=>!avant.has(e.id)&&!e.rep&&!e.hd&&!e.aux&&e.t!=='pt').map(e=>e.id);
  if(N.length)e3rReps(sk).forEach(r=>{if(ids.every(i=>r.src.indexOf(i)>=0))r.src.push(...N);});
}
function e3rDetache(sk,id){
  const r=e3rGet(sk,id);if(!r)return false;const L=r.src.slice();
  sk.lines.concat(e3cEnts(sk)).forEach(e=>{if(e.rep===id){L.push(e.id);delete e.rep;delete e.rs;delete e.rk;}});
  e3rReps(sk).forEach(q=>{const i=q.src.indexOf(id);if(i>=0)q.src.splice(i,1,...L);});
  sk.reps=sk.reps.filter(q=>q!==r);if(!sk.reps.length)delete sk.reps;return true;
}
/* ── état du tracé, pour y revenir pendant un glisser ── */
const E3R_CLES=['seq','pts','lines','ents','rels','dims','reps'];
const e3rTout=s=>JSON.stringify(Object.fromEntries(E3R_CLES.filter(k=>s[k]!==undefined).map(k=>[k,s[k]])));
function e3rRemet(s,t){const q=JSON.parse(t);E3R_CLES.forEach(k=>{if(q[k]!==undefined)s[k]=q[k];else delete s[k];});}
