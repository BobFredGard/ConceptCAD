/* ---------- esquisse 3D : modèle et calcul du point (V1.10.0) ----------
   Fred, 19/12 : « ne faudrait-il pas créer une esquisse 3D pour l'utiliser dans le bâti ? », « peut-être
   peut-on ajouter ce mode 3D à l'esquisse actuelle ». Les esquisses à plat restent en 2D (tout le logiciel
   compte dessus) : les lignes dans l'espace sont rangées à part, dans
     doc.esq3d = [{id,name,visible,at,seq,pts:{p1:[x,y,z]},lines:[{id,a,b,aux?,hinge?,ax?}],rels?,dims?}]
   aux : trait de construction ; hinge : droite « Charnière » d'une porte (V1.15.0, 48-composants-rexroth-bati-portes) ; ax : 'x' | 'y' | 'z', ligne parallèle à un axe.
   Hors de l'empreinte de la pièce (docHash) : tracer une ligne ne recalcule rien.
   Ici tout est pur (ni écran, ni souris) ; l'interface est dans 55. */
const E3_TOL=1e-4; // deux points plus proches que cela n'en font qu'un (mm)
const E3_AX={x:[1,0,0],y:[0,1,0],z:[0,0,1]};
const e3Sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],e3Dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const e3Mad=(a,d,t)=>[a[0]+d[0]*t,a[1]+d[1]*t,a[2]+d[2]*t],e3Len=a=>Math.hypot(a[0],a[1],a[2]);
const e3Pl=k=>CG_O_PLANES[k]||e3PlFace||CG_O_PLANES.XY; // XY, XZ, YZ ; FACE : plan pris sur une face (56-esquisse-3d-cao)
let e3PlFace=null;
const e3R=v=>{const r=Math.round(v*1e6)/1e6;return r===0?0:r;},e3Rp=P=>P.map(e3R); // ni −0 ni 0,30000000000000004
function e3List(d){d=d||doc;return d&&Array.isArray(d.esq3d)?d.esq3d:[];}
function e3Get(id,d){return e3List(d).find(s=>s.id===id)||null;}
function e3New(d){
  const L=e3List(d);let n=0,k=0;
  L.forEach(s=>{n=Math.max(n,+(/^e3_(\d+)$/.exec(s.id)||[0,0])[1]);k=Math.max(k,+(/^Esquisse 3D (\d+)$/.exec(s.name)||[0,0])[1]);});
  return {id:'e3_'+(n+1),name:'Esquisse 3D '+(k+1),visible:true,at:null,seq:1,pts:{},lines:[]};
}
function e3LineClone(l,cao){ // un trait, clés dans l'ordre du fichier relu
  const q={id:l.id,a:l.a,b:l.b};if(l.aux)q.aux=true;else if(l.hinge)q.hinge=true;if(E3_AX[l.ax])q.ax=l.ax;if(typeof l.hd==='string')q.hd=l.hd;if(cao&&l.src&&typeof l.src==='object')q.src=JSON.parse(JSON.stringify(l.src));if(cao&&typeof l.rep==='string'){q.rep=l.rep;q.rs=l.rs;q.rk=l.rk;}return q;
}
// V1.35.5 : « construction », axe ou charnière posés après la création ajoutaient leur clé en dernier ; relu, le fichier les range
// autrement et l'empreinte du document changeait à la réouverture (un recalcul de trop). e3Edit remet l'ordre du fichier à chaque modification.
function e3Ordre(s){
  if(!s||!Array.isArray(s.lines))return s;
  s.lines=s.lines.map(l=>e3LineClone(l,s.cao));
  if(s.cao&&Array.isArray(s.ents))s.ents=s.ents.map(e=>e3cEntClone(e)||e);
  return s;
}
function e3Norm(v){
  // lecture d'un fichier : ce qui est abîmé est écarté ; rien de valable = pas de clé (fichier inchangé)
  if(!Array.isArray(v))return undefined;
  const vus=new Set(),out=[];
  v.forEach(s=>{
    if(!s||typeof s.id!=='string'||vus.has(s.id)||!s.pts||typeof s.pts!=='object'||!Array.isArray(s.lines))return;
    vus.add(s.id);
    const pts={},ids=new Set();let seq=Math.max(1,Math.floor(+s.seq)||1);
    Object.keys(s.pts).forEach(k=>{const P=s.pts[k];if(Array.isArray(P)&&P.length===3&&P.every(c=>typeof c==='number'&&isFinite(c)))pts[k]=P.slice();});
    const lines=s.lines.filter(l=>l&&typeof l.id==='string'&&!ids.has(l.id)&&pts[l.a]&&pts[l.b]&&l.a!==l.b&&ids.add(l.id)).map(l=>e3LineClone(l,s.cao));
    const ents=s.cao?(Array.isArray(s.ents)?s.ents:[]).map(e3cEntClone).filter(e=>e&&!ids.has(e.id)&&e3cEntPts(e).every(p=>pts[p])&&ids.add(e.id)):[];
    Object.keys(pts).concat([...ids]).forEach(k=>{const m=/(\d+)$/.exec(k);if(m)seq=Math.max(seq,+m[1]+1);});
    const o={id:s.id,name:String(s.name||'Esquisse 3D'),visible:s.visible!==false,at:typeof s.at==='string'?s.at:null,seq,pts,lines};
    if(isFinite(+s.ai)&&s.ai!=null)o.ai=+s.ai;
    if(s.rep)o.rep=true; // chemin copié par une répétition (75-balayage-3d)
    if(s.cao){o.cao=true;o.ents=ents;e3rNorm(s.reps,o);e3rReps(o).forEach(r=>{const m=/(\d+)$/.exec(r.id);if(m)o.seq=Math.max(o.seq,+m[1]+1);});} // esquisse du mode CAO (54-esquisse-3d-courbes)
    // cotes et relations (54-solveur) : absentes d'un fichier V1.10.0, et gardées absentes
    const un=new Set(),id=x=>x&&typeof x.id==='string'&&!un.has(x.id)&&!ids.has(x.id)&&un.add(x.id);
    if(Array.isArray(s.rels)){
      o.rels=s.rels.filter(r=>id(r)&&(E3_REL_T.indexOf(r.t)>=0||(s.cao&&E3C_REL.indexOf(r.t)>=0))).map(r=>{const q={id:r.id,t:r.t,a:r.a};['b','p','m','x'].forEach(k=>{if(r[k]!=null)q[k]=r[k];});return q;});
    }
    if(Array.isArray(s.dims))o.dims=s.dims.filter(d=>id(d)&&(E3_DIM_T.indexOf(d.t)>=0||(s.cao&&E3C_DIM.indexOf(d.t)>=0))&&e3RefOk(o,d)&&typeof d.v==='number'&&isFinite(d.v)&&d.v>0).map(d=>Object.assign({},d));
    // V1.35.0 : relations contrôlées APRÈS les cotes — celles d'un décalage en chaîne renvoient à leur cote ;
    // contrôlées avant, elles étaient jetées à chaque ouverture (la cote ne pilotait plus que le premier trait)
    if(o.rels)o.rels=o.rels.filter(r=>e3RefOk(o,r));
    un.forEach(k=>{const m=/(\d+)$/.exec(k);if(m)o.seq=Math.max(o.seq,+m[1]+1);});
    e3Clean(o);out.push(o);
  });
  return out.length?out:undefined;
}
function e3Clean(sk){ // points que plus aucune ligne n'utilise
  if(sk.ents)e3cClean(sk);
  const u=new Set();sk.lines.forEach(l=>{u.add(l.a);u.add(l.b);});e3cEnts(sk).forEach(e=>e3cEntPts(e).forEach(p=>u.add(p)));e3rReps(sk).forEach(r=>{if(r.p)u.add(r.p);});
  Object.keys(sk.pts).forEach(k=>{if(!u.has(k))delete sk.pts[k];});
  if(sk.rels)sk.rels=sk.rels.filter(r=>e3RefOk(sk,r)); // cotes et relations de ce qui n'est plus là
  if(sk.dims)sk.dims=sk.dims.filter(d=>e3RefOk(sk,d));
}
function e3PtAt(sk,P){return Object.keys(sk.pts).find(k=>e3Len(e3Sub(sk.pts[k],P))<=E3_TOL)||null;}
function e3AxOf(A,B){ // axe auquel AB est parallèle, sinon null
  const d=e3Sub(B,A),L=e3Len(d);if(!(L>E3_TOL))return null;
  return ['x','y','z'].find((k,i)=>Math.hypot(d[(i+1)%3],d[(i+2)%3])<=1e-5*Math.max(1,L/1000))||null;
}
function e3AddLine(sk,A,B,aux){ // aux : true = construction, 'h' = charnière
  // ligne entre deux positions, points partagés ; null si longueur nulle ou ligne déjà là
  if(!(e3Len(e3Sub(A,B))>1e-3))return null;
  let a=e3PtAt(sk,A),b=e3PtAt(sk,B);
  if(a&&b&&sk.lines.some(l=>(l.a===a&&l.b===b)||(l.a===b&&l.b===a)))return null;
  if(!a){a='p'+sk.seq++;sk.pts[a]=e3Rp(A);}
  if(!b){b='p'+sk.seq++;sk.pts[b]=e3Rp(B);}
  const l={id:'l'+sk.seq++,a,b},ax=e3AxOf(sk.pts[a],sk.pts[b]);
  if(aux==='h')l.hinge=true;else if(aux)l.aux=true;if(ax)l.ax=ax;
  sk.lines.push(l);return l;
}
function e3DelLine(sk,id){sk.lines=sk.lines.filter(l=>l.id!==id);e3Clean(sk);}
function e3DelPt(sk,id){sk.lines=sk.lines.filter(l=>l.a!==id&&l.b!==id);e3Clean(sk);}
function e3Weld(sk){
  // après un déplacement : points confondus réunis, lignes nulles ou en double retirées
  const ids=Object.keys(sk.pts),to={};
  if(sk.reps){const A=e3rAncres(sk),C=e3rPids(sk),n=k=>A.has(k)?0:C.has(k)?1:2;ids.sort((a,b)=>n(a)-n(b));} // original, puis copie, puis le reste : ce qui touche une copie la suit
  const G=new Map(),pas=2*E3_TOL; // grille : seuls les voisins sont comparés ; au plus ancien des points confondus
  ids.forEach((k,i)=>{const P=sk.pts[k],n=P.map(v=>Math.floor(v/pas));let j=-1;
    for(let x=-1;x<2;x++)for(let y=-1;y<2;y++)for(let z=-1;z<2;z++){const L=G.get((n[0]+x)+':'+(n[1]+y)+':'+(n[2]+z));if(L)L.forEach(q=>{if((j<0||q<j)&&e3Len(e3Sub(sk.pts[ids[q]],P))<=E3_TOL)j=q;});}
    if(j>=0)to[k]=ids[j];else{const c=n.join(':');if(G.has(c))G.get(c).push(i);else G.set(c,[i]);}});
  const vus=new Set();
  sk.lines=sk.lines.filter(l=>{
    l.a=to[l.a]||l.a;l.b=to[l.b]||l.b;
    const k=[l.a,l.b].sort().join();if(l.a===l.b||vus.has(k))return false;vus.add(k);
    if(l.ax&&e3AxOf(sk.pts[l.a],sk.pts[l.b])!==l.ax)delete l.ax;
    return true;});
  if(sk.ents)e3cWeld(sk,to);e3rReps(sk).forEach(r=>{if(to[r.p])r.p=to[r.p];});
  (sk.rels||[]).concat(sk.dims||[]).forEach(x=>{['a','b','p'].forEach(k=>{if(to[x[k]])x[k]=to[x[k]];});});
  e3Clean(sk);
}
function e3MovePt(sk,id,P){if(!sk.pts[id]||!P.every(isFinite))return false;sk.pts[id]=e3Rp(P);e3Weld(sk);return true;}
function e3LineLen(sk,l){return e3Len(e3Sub(sk.pts[l.b],sk.pts[l.a]));}
function e3Segs(sk){return sk.lines.filter(l=>!l.aux).map(l=>[sk.pts[l.a].slice(),sk.pts[l.b].slice()].concat(l.hinge?['h',{k:sk.id+':'+l.id}]:[]));} // pour le bâti
/* ── plan de travail : XY (dessus), XZ (face), YZ (côté), par le point de départ ── */
function e3Dir(pl,A,B){ // longueur, et angle (0 à 360°) de la projection de AB dans le plan
  const F=e3Pl(pl),d=e3Sub(B,A),a=Math.atan2(e3Dot(d,F.v),e3Dot(d,F.u))*180/Math.PI;
  return {len:e3Len(d),ang:a<-1e-9?a+360:Math.max(0,a)};
}
function e3Polar(pl,A,len,ang){
  const F=e3Pl(pl),r=ang*Math.PI/180;
  return e3Rp(e3Mad(e3Mad(A,F.u,len*Math.cos(r)),F.v,len*Math.sin(r)));
}
function e3Step(mmpx){ // pas d'arrondi d'un point posé à la souris : environ 5 pixels
  const s=mmpx*5;return [0.1,0.5,1,5,10,50,100].find(q=>q>=s*0.999)||500;
}
function e3Target(sk,R,o){
  /* Point visé. R : {o,d} rayon sous la souris (d unitaire), m : [x,y] souris en pixels, proj(P) → [x,y]
     ou null, mmpx. o : {from,pl,ax,len,ang} ; len et ang : valeurs tapées, ou null ;
     sg : sens imposé sur l'axe (boutons +X, −X du téléphone) ; R.tol : accroches élargies pour le doigt ;
     still : souris immobile depuis le départ, elle ne donne pas de sens (sens positif de l'axe).
     dehors(quoi,tol,same) : accroches hors de l'esquisse (mode CAO, 56-esquisse-3d-dehors) ; libre : ni axe ni alignement (trait glissé).
     → {p,kind,ax?,ref?,nom?,tr?} ; kind : 'pt' 'mid' 'line' 'align' 'axis' 'free' 'typed' ; {err} si rien n'est visable. */
  const tk=R.tol||1; // doigt : accroches plus larges
  const from=o.from||null,F=e3Pl(o.pl),typed=o.len!=null||o.ang!=null;
  const dpx=P=>{const q=R.proj(P);return q?Math.hypot(q[0]-R.m[0],q[1]-R.m[1]):1e9;};
  const same=P=>!!from&&e3Len(e3Sub(P,from))<=E3_TOL;
  const P1=Object.keys(sk.pts).map(k=>sk.pts[k]).concat([[0,0,0]]),P0=o.plus?P1.concat(o.plus):P1,X=o.dehors||(()=>null); // plus : points sur lesquels s'aligner (mode CAO)
  const near=(list,max)=>{let b=null,bd=max;list.forEach(P=>{if(same(P))return;const d=dpx(P);if(d<bd){bd=d;b=P;}});return b;};
  const step=e3Step(R.mmpx),rnd=v=>Math.round(v/step)*step;
  let hit=null;
  if(!o.noSnap){
    const L=sk.lines.map(l=>[sk.pts[l.a],sk.pts[l.b]]),a=near(P1,12*tk),xa=X('pt',12*tk,same);
    if(xa&&(!a||dpx(xa.p)<dpx(a)-1))hit=xa;else if(a)hit={p:a.slice(),kind:'pt'};
    else{
      const m=near(L.map(s=>s[0].map((c,i)=>(c+s[1][i])/2)),9*tk),xm=m?null:X('mid',9*tk,same);
      if(m)hit={p:e3Rp(m),kind:'mid'};else if(xm)hit=xm;
      else{
        // point d'une ligne : le plus proche du rayon (une ligne qui part du point de départ ne compte pas)
        const q=near(L.filter(s=>!same(s[0])&&!same(s[1])).map(s=>{const u=e3Sub(s[1],s[0]),l=e3Len(u),t=e3OnAxis(R,s[0],u.map(c=>c/l));return t==null?null:e3Mad(s[0],u,Math.max(0,Math.min(1,t/l)));}).filter(Boolean),7*tk);
        if(q)hit={p:e3Rp(q),kind:'line'};
        else if(sk.ents&&sk.ents.length)hit=e3cSnap(sk,R,same,7*tk); // courbe du mode CAO (56-esquisse-3d-cao)
        if(!hit)hit=X('line',7*tk,same);
      }
    }
  }
  // coordonnée d'un autre point, à moins de 8 pixels le long de l'axe k
  const align=(P,k)=>{let b=null,bd=8;P0.forEach(Q=>{if(same(Q))return;const T=P.slice();T[k]=Q[k];if(from&&Math.abs(T[k]-from[k])<E3_TOL)return;
    const a=R.proj(P),c=R.proj(T);if(!a||!c)return;const d=Math.hypot(a[0]-c[0],a[1]-c[1]);if(d<bd){bd=d;b={p:T,ref:Q};}});return b;};
  let T=null;
  if(from&&o.ax){ // axe imposé : le point visé, ou le rayon, ramené sur l'axe
    const k='xyz'.indexOf(o.ax),D=E3_AX[o.ax];
    if(hit){const p=from.slice();p[k]=hit.p[k];T={p,kind:same(hit.p.map((c,i)=>i===k?from[k]:c))?hit.kind:'align',ref:hit.p};}
    else{
      const t=e3OnAxis(R,from,D);
      if(t==null)T={err:'L’axe '+o.ax.toUpperCase()+' est vu par le bout : tournez la vue.'};
      else{const p=e3Mad(from,D,t),al=align(p,k);T=al?{p:al.p,kind:'align',ref:al.ref}:{p:e3Mad(from,D,rnd(t)),kind:'axis'};}
    }
  }else if(hit)T=hit;
  else{
    const C=from||F.o||[0,0,0],dn=e3Dot(R.d,F.n),t=e3Dot(e3Sub(C,R.o),F.n)/dn;
    if(Math.abs(dn)<0.03||!isFinite(t)||t<=0)T={err:'Ce plan est vu par la tranche : tournez la vue ou choisissez un autre plan.'};
    else{
      const W=e3Mad(R.o,R.d,t),r=e3Sub(W,C),iu=F.u.indexOf(1),iv=F.v.indexOf(1);
      let u=e3Dot(r,F.u),v=e3Dot(r,F.v),kind='free',ref=null,l=Math.hypot(u,v);
      const mk=()=>e3Mad(e3Mad(C,F.u,u),F.v,v);
      if(o.libre);else if(from&&l>0&&Math.abs(v)<l*0.07){v=0;kind='axis';}else if(from&&l>0&&Math.abs(u)<l*0.07){u=0;kind='axis';}
      const au=u&&iu>=0&&!o.libre?align(mk(),iu):null,av=v&&iv>=0&&!o.libre?align(mk(),iv):null;
      if(au){u=au.p[iu]-C[iu];ref=au.ref;kind='align';}else u=rnd(u);
      if(av){v=av.p[iv]-C[iv];ref=ref||av.ref;kind='align';}else v=rnd(v);
      T={p:mk(),kind};if(ref)T.ref=ref;
    }
  }
  if(from&&typed){
    const q=!o.still&&T.p&&!same(T.p)?T.p:null,c=q?e3Dir(o.pl,from,q):{len:100,ang:0};
    const len=o.len!=null?o.len:Math.max(step,rnd(c.len));
    if(o.ang!=null)T={p:e3Polar(o.pl,from,len,o.ang),kind:'typed'};
    else{const d=o.ax&&o.sg?e3Mul(E3_AX[o.ax],o.sg):q?e3Sub(q,from):o.ax?E3_AX[o.ax]:F.u;T={p:e3Mad(from,d,len/e3Len(d)),kind:'typed'};}
  }
  if(T.p){T.p=e3Rp(T.p);if(from){const ax=e3AxOf(from,T.p);if(ax)T.ax=ax;}}
  return T;
}
function e3OnAxis(R,A,D){ // abscisse, sur la droite (A, D unitaire), du point le plus proche du rayon ; null si parallèles
  const w=e3Sub(A,R.o),b=e3Dot(D,R.d),k=1-b*b;if(k<1e-4)return null;
  return (b*e3Dot(w,R.d)-e3Dot(w,D))/k;
}
