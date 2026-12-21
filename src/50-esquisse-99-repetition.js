/* ---------- Esquisse : RÉPÉTITION (V1.29.0) — modèle ----------
   Fred, 20/12 : « Il faudrait que je puisse faire de répétitions dans l'esquisse, un peu comme dans le 3D,
   avec des répétitions multiples ». Une fiche cachée, rangée parmi les entités comme celle d'un texte (96) :
   {id,t:'rep',mode:'lin'|'circ'|'mir',src:[…],name,skip:[clés]}, avec les champs de la répétition 3D (40-20) :
     lin  : copies (= quantité − 1), dist, ang (degrés) ou dl (trait qui donne la direction) ;
            lin2 : copies2, dist2, ang2 ou dl2 ;
     circ : p (point du centre), copies, angle (360 = tour complet) ;
     mir  : ax 'y' (axe vertical par l'origine) | 'x' | id d'un trait.
   src : entités, textes, ou AUTRE RÉPÉTITION — son motif entier (originaux + copies) est alors recopié,
   quelle que soit sa quantité : c'est ainsi que les répétitions s'emboîtent.
   Les copies sont de vraies entités marquées rep (fiche), rs (source), rk (exemplaire) ; leurs points,
   marqués rep / rp / rk, sont FIXES pour le solveur et replacés après chaque résolution (skRepSync) :
   la copie suit l'original, et ce qu'on accroche à une copie suit aussi. */
const SK_REP_MAX=4000; // entités copiées par une répétition, au plus
function skRepRecs(sk){return(sk&&sk.entities||[]).filter(e=>e&&e.t==='rep');}
function skRepRec(sk,id){return(sk&&sk.entities||[]).find(e=>e&&e.t==='rep'&&e.id===id)||null;}
function skRepNom(r){return r.name||(r.mode==='mir'?'Symétrie':r.mode==='circ'?'Répétition circulaire':r.lin2?'Répétition 2 directions':'Répétition linéaire');}
function skRepDir(sk,r,k){ // direction unitaire ; un trait choisi la pilote, sa dernière valeur reste s'il disparaît
  const L=r['dl'+k]&&entById(sk,r['dl'+k]),A=L&&sk.points[L.p1],B=L&&sk.points[L.p2];
  if(A&&B&&Math.hypot(B.x-A.x,B.y-A.y)>1e-9)r['ang'+k]=Math.atan2(B.y-A.y,B.x-A.x)*180/Math.PI;
  else if(r['dl'+k]&&!L)delete r['dl'+k];
  const a=(+r['ang'+k]||0)*Math.PI/180,z=v=>Math.abs(v)<1e-15?0:v;return[z(Math.cos(a)),z(Math.sin(a))];
}
function skRepCells(sk,r){ // [{k, f:(x,y)→[x,y], mir}] exemplaires, original exclu — mêmes clés que la répétition 3D
  const out=[];
  if(r.mode==='mir'){
    let O=[0,0],u=r.ax==='x'?[1,0]:[0,1];
    if(r.ax!=='x'&&r.ax!=='y'){
      const L=entById(sk,r.ax),A=L&&sk.points[L.p1],B=L&&sk.points[L.p2],d=A&&B?Math.hypot(B.x-A.x,B.y-A.y):0;
      if(d>1e-9)r.axp=[A.x,A.y,(B.x-A.x)/d,(B.y-A.y)/d];
      if(!r.axp)return out;
      O=[r.axp[0],r.axp[1]];u=[r.axp[2],r.axp[3]];
    }
    out.push({k:'1',mir:true,f:(x,y)=>{const t=(x-O[0])*u[0]+(y-O[1])*u[1];return[2*(O[0]+t*u[0])-x,2*(O[1]+t*u[1])-y];}});
    return out;
  }
  if(r.mode==='circ'){
    const C=sk.points[r.p]||r.cxy||{x:0,y:0},st=repCircStep(r)*Math.PI/180,n=repMaxCopies(r.copies);
    for(let i=1;i<=n;i++){const c=Math.cos(st*i),s=Math.sin(st*i);
      out.push({k:String(i),f:(x,y)=>[C.x+(x-C.x)*c-(y-C.y)*s,C.y+(x-C.x)*s+(y-C.y)*c]});}
    return out;
  }
  const u=skRepDir(sk,r,''),v=r.lin2?skRepDir(sk,r,'2'):[0,0],n1=repMaxCopies(r.copies),n2=r.lin2?repMaxCopies(r.copies2):0,a=+r.dist||0,b=+r.dist2||0;
  for(let j=0;j<=n2;j++)for(let i=0;i<=n1;i++){if((!i&&!j)||out.length>=REPEAT_MAX)continue;
    const dx=u[0]*a*i+v[0]*b*j,dy=u[1]*a*i+v[1]*b*j;out.push({k:i+','+j,f:(x,y)=>[x+dx,y+dy]});}
  return out;
}
function skRepDepend(sk,id,de,vu){ // la répétition « id » s'appuie-t-elle (de près ou de loin) sur « de » ?
  if(id===de)return true;vu=vu||new Set();if(vu.has(id))return false;vu.add(id);
  const r=skRepRec(sk,id);return !!r&&(r.src||[]).some(s=>{const e=entById(sk,s);return !!e&&(e.t==='rep'?skRepDepend(sk,e.id,de,vu):!!e.rep&&skRepDepend(sk,e.rep,de,vu));});
}
function skRepTient(sk,id,de){const e=entById(sk,id);return !!e&&(e.t==='rep'?skRepDepend(sk,id,de):!!e.rep&&skRepDepend(sk,e.rep,de));} // source impossible : elle vient de « de »
function skRepExpand(sk,r,vu){ // sources → entités à recopier (texte entier, motif entier d'une autre répétition)
  const out=new Set();vu=vu||new Set();if(vu.has(r.id))return[];vu.add(r.id);
  (r.src||[]).forEach(id=>{const e=entById(sk,id);if(!e)return;
    if(e.t==='rep'){skRepExpand(sk,e,vu).forEach(x=>out.add(x));(sk.entities||[]).forEach(x=>{if(x&&x.rep===e.id)out.add(x);});}
    else if(e.t==='text')(sk.entities||[]).forEach(x=>{if(x&&x.txt===e.id)out.add(x);});
    else if(!e.handle)out.add(e);});
  return[...out].filter(e=>!e.rep||e.rep!==r.id);
}
function skRepRefs(sk){ // points et entités dont se sert autre chose que des copies
  const p=new Set(),e=new Set();
  (sk.entities||[]).forEach(x=>{if(!x||x.rep)return;[x.p1,x.p2,x.p,x.pc,x.pa,x.pb].concat(x.pts||[]).forEach(q=>{if(q)p.add(q);});if(x.t==='rep')[x.ax,x.dl,x.dl2].forEach(q=>e.add(q));});
  (sk.constraints||[]).concat(sk.dims||[]).forEach(c=>{if(c)[c.p,c.a,c.b,c.c,c.d,c.mid,c.line,c.ent,c.s].forEach(q=>{if(q){p.add(q);e.add(q);}});});
  return{p,e};
}
function skRepSync(sk){
  // remet toutes les copies en accord avec leurs originaux → {mv : plus grand déplacement, lie : autre chose s'y accroche}
  const E=sk&&sk.entities;if(!E||!E.some(e=>e&&(e.t==='rep'||e.rep)))return{mv:0,lie:false};
  const P=sk.points;let mv=0;const fait=new Set(),garde=new Set(),gardeP=new Set(),jumeau=new Map(),vis=new Set();
  const ents=new Map(),pts=new Map();
  E.forEach(e=>{if(e&&e.rep)ents.set(e.rep+'|'+e.rs+'|'+e.rk,e);});
  for(const k in P){const q=P[k];if(q&&q.rep)pts.set(q.rep+'|'+q.rp+'|'+q.rk,k);}
  const une=r=>{
    if(fait.has(r.id))return;fait.add(r.id);
    r.src=(r.src||[]).filter((id,i,L)=>L.indexOf(id)===i&&!!entById(sk,id)&&!skRepTient(sk,id,r.id));
    r.src.forEach(id=>{const e=entById(sk,id),d=e.t==='rep'?e:e.rep?skRepRec(sk,e.rep):null;if(d)une(d);});
    // une copie qui n'existe plus (quantité réduite plus haut) n'est pas une source
    const S=skRepExpand(sk,r).filter(e=>!e.rep||garde.has(e.id)),skip=repSkipSet({mode:'lin',skip:r.skip});
    if(!S.length)return;
    // deux points au même endroit (bout sur l'axe de symétrie, motif qui s'enchaîne) : un seul point, le contour se ferme
    const G=new Map(),cle=(x,y)=>x+':'+y,U=1e-6;
    const pres=(x,y)=>{const a=Math.round(x/U),b=Math.round(y/U);for(let i=-1;i<2;i++)for(let j=-1;j<2;j++){const q=G.get(cle(a+i,b+j));if(q)return q;}return null;};
    const note=(p,x,y)=>{const c=cle(Math.round(x/U),Math.round(y/U));if(!G.has(c))G.set(c,p);};
    const ids=new Map(),sid=e=>{let L=ids.get(e);if(!L){L=e.t==='spline'?(e.mode==='ctrl'?e.pts:[e.pts[0],e.closed?e.pts[0]:e.pts[e.pts.length-1]]):skEntPids(e);ids.set(e,L);}return L;};
    S.forEach(e=>sid(e).forEach(p=>{const q=P[p];if(q&&!q.txt)note(p,q.x,q.y);}));
    let C=skRepCells(sk,r);const mx=Math.max(1,Math.floor(SK_REP_MAX/S.length));if(C.length>mx)C=C.slice(0,mx);
    const cree=[];
    C.forEach(c=>{
      if(skip.has(c.k))return;const loc=new Map();
      const pose=(rp,x,y,cache)=>{
        let id=loc.get(rp);if(id)return id;const[X,Y]=c.f(x,y),k=r.id+'|'+rp+'|'+c.k,moi=pts.get(k);
        id=cache?null:pres(X,Y);
        if(id&&id!==moi){if(moi)jumeau.set(moi,id);}
        else{
          id=moi;
          if(!id){id=addPoint(sk,X,Y);Object.assign(P[id],{rep:r.id,rp,rk:c.k});pts.set(k,id);mv=Math.max(mv,1);}
          const q=P[id];mv=Math.max(mv,Math.abs(q.x-X),Math.abs(q.y-Y));q.x=X;q.y=Y;gardeP.add(id);
          if(cache)q.txt=1;else{delete q.txt;note(id,X,Y);}
        }
        loc.set(rp,id);return id;};
      const pt=p=>{const q=P[p];return pose(p,q.x,q.y,!!q.txt);};
      S.forEach(e=>{
        const n={t:e.t};
        if(e.t==='line'){if(!P[e.p1]||!P[e.p2])return;n.p1=pt(e.p1);n.p2=pt(e.p2);if(n.p1===e.p1&&n.p2===e.p2)return;} // sur l'axe : sa propre image
        else if(e.t==='circle'){if(!P[e.pc])return;n.pc=pt(e.pc);n.r=e.r;if(n.pc===e.pc)return;}
        else if(e.t==='arc'){if(!P[e.pc]||!P[e.pa]||!P[e.pb])return;n.pc=pt(e.pc);n.pa=pt(c.mir?e.pb:e.pa);n.pb=pt(c.mir?e.pa:e.pb);n.r=e.r;}
        else if(e.t==='cpoint'){if(!P[e.p])return;n.p=pt(e.p);if(n.p===e.p)return;if(e.hole)n.hole=true;}
        else if(e.t==='spline'){ // forme exacte : mêmes pôles et mêmes nœuds (poignées comprises) ; pôles intérieurs cachés
          const f=skSplineFit(sk,e);if(!f)return;n.mode='ctrl';
          if(e.mode==='ctrl'){const m=e.pts.length-1;n.pts=e.pts.map((p,i)=>(i===0||i===m)&&!e.closed?pt(p):pose(p+'~',P[p].x,P[p].y,true));
            if(e.knots)n.knots=e.knots.slice();if(e.deg)n.deg=e.deg;if(e.closed)n.closed=true;}
          else{const m=f.P.length-1,b=sid(e);n.pts=f.P.map((q,i)=>i===0?pt(b[0]):i===m?pt(b[1]):pose(e.id+'#'+i,q[0],q[1],true));n.knots=f.U.slice();n.deg=SK_SPL_DEG;}
        }else return;
        if(e.construction)n.construction=true;
        const k=r.id+'|'+e.id+'|'+c.k;let o=ents.get(k);
        if(!o){o={id:skNewEid(sk)};ents.set(k,o);cree.push(o);mv=Math.max(mv,1);}
        const id=o.id;if(n.r!=null&&o.r!=null)mv=Math.max(mv,Math.abs(n.r-o.r));
        for(const x in o)delete o[x];Object.assign(o,{id},n,{rep:r.id,rs:e.id,rk:c.k});garde.add(id);
      });
    });
    sk.entities.push(...cree);
  };
  skRepRecs(sk).forEach(une);
  // copies et fiches qui n'ont plus lieu d'être
  const vide=new Set();for(let n=-1;n!==vide.size;){n=vide.size;skRepRecs(sk).forEach(r=>{if(!(r.src||[]).some(i=>!vide.has(i)))vide.add(r.id);});} // de proche en proche : motif de motif
  if(vide.size||sk.entities.some(e=>e&&e.rep&&!garde.has(e.id)))sk.entities=sk.entities.filter(e=>!(e&&((e.rep&&!garde.has(e.id))||vide.has(e.id))));
  const R=skRepRefs(sk);
  for(const k of Object.keys(P)){const q=P[k];if(!q||!q.rep||gardeP.has(k))continue;
    if(!R.p.has(k)){delete P[k];continue;}
    delete q.rep;delete q.rp;delete q.rk;delete q.txt;
    const j=jumeau.get(k);if(j&&P[j]){if(j===SK_ORIGIN){q.x=0;q.y=0;}mergePoints(sk,k,j);}} // l'exemplaire est parti : ce qui y tenait garde son point
  let lie=false;
  for(const k of gardeP)if(R.p.has(k)){lie=true;break;}
  if(!lie)for(const k of garde)if(R.e.has(k)){lie=true;break;}
  return{mv,lie};
}
function skRepSuit(sk,iters,anchor){ // fin de solveSketch : copies replacées, puis ce qui s'y accroche
  let r=skRepSync(sk);
  for(let i=0;i<4&&r.lie&&r.mv>1e-7;i++){solveSketch1(sk,iters,anchor);r=skRepSync(sk);}
}
function skRepAdopte(sk,ids,avant){
  // congé, chanfrein, ajustement sur un original : les traits nés de l'opération rejoignent le motif
  const N=(sk.entities||[]).filter(e=>e&&!avant.has(e.id)&&!e.rep&&!e.construction&&e.t!=='rep'&&e.t!=='cpoint').map(e=>e.id);if(!N.length)return;
  skRepRecs(sk).forEach(r=>{if(ids.every(i=>(r.src||[]).indexOf(i)>=0))r.src.push(...N);});
}
function skRepBoucle(sk,refs){
  // cote ou contrainte entre un original et SA copie (ou entre copies seules) : la copie suit l'original, la tenir
  // reviendrait à pousser l'original devant elle. La cote mesure alors sans piloter, la contrainte est refusée.
  const R=refs.filter(Boolean),de=id=>{const q=sk.points[id]||entById(sk,id);return q&&q.rep||null;},C=R.filter(de);
  if(!C.length)return false;if(C.length===R.length)return true;
  return C.some(c=>{const r=skRepRec(sk,de(c)),S=new Set();if(!r)return false;
    const prend=(x,n)=>skRepExpand(sk,x).forEach(e=>{S.add(e.id);skEntPids(e).forEach(p=>S.add(p));if(e.rep&&n<20){const y=skRepRec(sk,e.rep);if(y)prend(y,n+1);}});
    prend(r,0);return R.some(x=>!de(x)&&S.has(x));});
}
const skRepCote=(sk,d)=>skRepBoucle(sk,[d.line,d.a,d.b,d.p,d.ent]);
const skRepIds=sk=>new Set((sk.entities||[]).map(e=>e.id));
function skRepSuppr(sk,killEnts,killPts){
  // Suppr sur une copie enlève son exemplaire ; tous les exemplaires, ou la fiche : la répétition entière.
  // Rend les exemplaires à enlever [[fiche, clé]], appliqués APRÈS l'instantané d'annulation.
  const C=new Map(),prend=e=>{if(!C.has(e.rep))C.set(e.rep,new Set());C.get(e.rep).add(e.rk);};
  (sk.entities||[]).forEach(e=>{if(e&&e.rep&&(killEnts.has(e.id)||skEntPids(e).some(p=>killPts.has(p)&&sk.points[p]&&sk.points[p].rep===e.rep)))prend(e);});
  [...killPts].forEach(p=>{if(sk.points[p]&&sk.points[p].rep)killPts.delete(p);});
  const out=[];
  C.forEach((ks,id)=>{const r=skRepRec(sk,id);if(!r||killEnts.has(id))return;
    const tous=new Set((sk.entities||[]).filter(e=>e&&e.rep===id).map(e=>e.rk));
    if(r.mode==='mir'||[...tous].every(k=>ks.has(k)))killEnts.add(id);else ks.forEach(k=>out.push([r,k]));});
  (sk.entities||[]).forEach(e=>{if(e&&e.rep&&(killEnts.has(e.rep)||out.some(o=>o[0].id===e.rep&&o[1]===e.rk)))killEnts.add(e.id);});
  return out;
}
function skRepDetache(sk,id){ // copies rendues indépendantes : traits ordinaires, la fiche disparaît
  const R=skRepRec(sk,id),L=(R?R.src:[]).slice();
  sk.entities.forEach(e=>{if(e&&e.rep===id){delete e.rep;delete e.rs;delete e.rk;L.push(e.id);}});
  for(const k in sk.points){const q=sk.points[k];if(q&&q.rep===id){delete q.rep;delete q.rp;delete q.rk;delete q.txt;}}
  skRepRecs(sk).forEach(r=>{const i=(r.src||[]).indexOf(id);if(i>=0)r.src.splice(i,1,...L);}); // motif entier repris ailleurs : ses traits, un par un
  sk.entities=sk.entities.filter(e=>e.id!==id);
}

/* ---------- outil : choisir, régler, voir, valider ----------
   Le réglage en cours (skRep.r) est déjà une fiche ; en création elle n'est posée dans l'esquisse qu'au ✓,
   en modification (skRep.ed) c'est la fiche elle-même, et l'esquisse suit à mesure. */
const skRep={r:null,ed:null,pick:null,hov:null,chain:true,pushed:false,auto:true,pv:null};
const skRepNb=v=>String(+(+v).toFixed(4)).replace('.',',');
function skRepNeuf(mode){const o=skRep.r||{};
  return{mode:mode||o.mode||'lin',src:[],copies:o.copies||2,dist:o.dist||20,ang:o.ang||0,copies2:o.copies2||1,dist2:o.dist2||20,ang2:o.ang2==null?90:o.ang2,lin2:!!o.lin2,angle:o.angle||360,p:SK_ORIGIN,ax:'y',skip:[]};}
function skRepStart(ids){ // outil choisi : la sélection en cours devient le motif
  const sk=skEdit;skRep.r=skRepNeuf();skRep.ed=null;skRep.pick=null;skRep.hov=null;skRep.pushed=false;skRep.auto=true;skRep.pv=null;
  (ids||[]).forEach(id=>{const e=entById(sk,id);if(e&&!e.handle)skRepPrend(sk,[e.rep||e.txt||e.id],true);});
  skSel=null;skSelX=[];skRepBar(true);skStatus(skRepMsg());drawSketch2D();
}
function skRepEdit(sk,id){ // double-clic sur une copie, ou ✎ du panneau
  if(!skRepRec(sk,id))return false;
  skCancelDraft();skTool='rep';skRep.ed=id;skRep.r=skRepRec(sk,id);skRep.pick=null;skRep.hov=null;skRep.pushed=false;skRep.auto=false;skRep.pv=null;
  skSel=null;skSelX=[];skRepBar(true);renderSkPanel();drawSketch2D();skStatus(skRepMsg());return true;
}
function skRepMsg(){
  const r=skRep.r;if(!r)return'';
  if(skRep.pick==='p')return'Centre de la répétition : cliquez un point, un cercle, un arc, ou n’importe où dans le dessin.';
  if(skRep.pick)return(skRep.pick==='ax'?'Axe de symétrie':'Direction')+' : cliquez un trait droit (de l’esquisse ou de la pièce).';
  if(!r.src.length)return'Répétition : cliquez les formes à répéter'+(skRep.chain?' (le contour entier est pris d’un coup)':'')+'. Une copie déjà posée = tout son motif.';
  return skRepNom(r)+' : cliquez une forme pour l’ajouter ou la retirer, '+(skRep.ed?'une copie':'une copie orange')+' pour l’enlever ou la remettre — '+(skRep.ed?'Entrée pour finir.':'Entrée / ✓ pour valider.');
}
function skRepChaine(sk,e){ // contour : tous les traits qui se touchent par leurs bouts
  const L=(sk.entities||[]).filter(x=>x&&!x.rep&&!x.txt&&!x.handle&&(x.t==='line'||x.t==='arc'||x.t==='spline')&&!!x.construction===!!e.construction);
  if(L.indexOf(e)<0)return[e.id];
  const b=x=>x.t==='line'?[x.p1,x.p2]:x.t==='arc'?[x.pa,x.pb]:x.closed?[]:[x.pts[0],x.pts[x.pts.length-1]],vu=new Set([e]),f=[e];
  while(f.length){const a=b(f.pop());L.forEach(x=>{if(!vu.has(x)&&b(x).some(q=>a.some(p=>skJointSame(sk,p,q)))){vu.add(x);f.push(x);}});}
  return[...vu].map(x=>x.id);
}
function skRepIdsSous(sk,wx,wy){const e=nearestEntity(sk,wx,wy,SK_PICK);
  if(!e||e.handle)return null;
  if(e.rep)return e.rep===skRep.ed?null:[e.rep]; // une copie : tout son motif
  return e.txt?[e.txt]:skRep.chain?skRepChaine(sk,e):[e.id];}
function skRepPrend(sk,ids,ajout){
  const r=skRep.r;ids=ids.filter(id=>!skRep.ed||!skRepTient(sk,id,skRep.ed));if(!ids.length)return false;
  if(!ajout&&ids.every(i=>r.src.indexOf(i)>=0))r.src=r.src.filter(i=>ids.indexOf(i)<0);
  else r.src=[...new Set(r.src.concat(ids))];
  if(skRep.auto&&r.src.length){ // pas proposé : les copies ne se touchent pas
    const b=skRepBoite(sk,r);if(b){const v=w=>w>1e-6?+(Math.max(skNiceVal(w/2),w*1.5)).toPrecision(2):10;r.dist=v(b[2]-b[0]);r.dist2=v(b[3]-b[1]);}}
  return true;
}
function skRepBoite(sk,r){const b=[1/0,1/0,-1/0,-1/0],m=(x,y)=>{b[0]=Math.min(b[0],x);b[1]=Math.min(b[1],y);b[2]=Math.max(b[2],x);b[3]=Math.max(b[3],y);};
  skRepExpand(sk,r).forEach(e=>{const P=sk.points;if(e.t==='circle'){const c=P[e.pc];if(c){m(c.x-e.r,c.y-e.r);m(c.x+e.r,c.y+e.r);}}
    else if(e.t==='spline')(skSplinePoly(sk,e)||[]).forEach(q=>m(q[0],q[1]));else skEntPids(e).forEach((p,i)=>{if(P[p]&&!(e.t==='arc'&&!i))m(P[p].x,P[p].y);});});
  return b[0]<=b[2]?b:null;}
function skRepPv(sk){ // toutes les copies, enlevées comprises, calculées sur une COPIE de l'esquisse
  const r=skRep.r;if(!r||!r.src.length)return null;
  const key=JSON.stringify(r)+'|'+skDofKey(sk);if(skRep.pv&&skRep.pv.key===key)return skRep.pv;
  const c=Object.assign({},sk,{points:JSON.parse(JSON.stringify(sk.points)),entities:JSON.parse(JSON.stringify(sk.entities)),constraints:(sk.constraints||[]).slice(),dims:(sk.dims||[]).slice()});
  const t=Object.assign(JSON.parse(JSON.stringify(r)),{id:'_rep',t:'rep',skip:[]});c.entities.push(t);
  try{skRepSync(c);}catch(e){}
  const ents=c.entities.filter(e=>e.rep==='_rep');
  return skRep.pv={key,sk:c,ents,P:c.points,n:new Set(ents.map(e=>e.rk)).size};
}
function skRepCopieSous(sk,wx,wy){const pv=skRepPv(sk);if(!pv)return null;
  const e=nearestEntity({points:pv.P,entities:pv.ents},wx,wy,SK_PICK);return e?e.rk:null;}
function skRepChange(){ // un réglage a changé
  const sk=skEdit;skRep.pv=null;if(!sk)return;
  if(skRep.ed){solveSketch(sk);skRefreshHealth();if(!skRepRec(sk,skRep.ed)){skRepFin();return;}skRep.r=skRepRec(sk,skRep.ed);}
  skRepBar();drawSketch2D();skStatus(skRepMsg());
}
/* V1.35.0 : une étape d'annulation par RÉGLAGE. k = champ où l'on tape (une seule étape tant qu'on reste dans ce
   champ) ; sans k = geste entier (clic sur une copie, liste, bouton) : toujours une étape. Avant : une seule étape
   pour toute la séance de réglage ; les suivantes ne venaient que du filet de l'annulation (45-annuler-document),
   0,3 s après chaque geste — deux réglages plus rapprochés partaient ensemble au premier Ctrl+Z. */
function skRepPush(k){
  if(!skRep.ed||(k&&skRep.pushed===k))return;
  const top=skUndoStack[skUndoStack.length-1];
  if(!(top&&JSON.stringify(top)===skSnapStr()))skPushUndo(); // rien n'a changé depuis l'étape d'avant : pas d'étape vide
  skRep.pushed=k||true;
}
function skRepClick(sk,wx,wy){
  const r=skRep.r;if(!r)return;
  if(skRep.pick){
    const k=skRep.pick;if(k!=='p'||!nearestPoint(sk,wx,wy,SK_PT))skPlDimPrep(sk,wx,wy); // arête ou point de la pièce, d'une autre esquisse
    if(k==='p'){
      const e=nearestEntity(sk,wx,wy,SK_PICK),p=nearestPoint(sk,wx,wy,SK_PT)||(e&&(e.t==='circle'||e.t==='arc')?e.pc:null);
      if(p&&sk.points[p].rep&&sk.points[p].rep===skRep.ed){skStatus('Ce point est une copie de cette répétition.');return;}
      skRepPush();if(p){r.p=p;delete r.cxy;}else if(skRep.ed){r.p=addPoint(sk,wx,wy);}else{r.p=null;r.cxy={x:wx,y:wy};}
    }else{
      const e=nearestEntity(sk,wx,wy,SK_PICK);
      if(!e||e.t!=='line'){skStatus(skRepMsg());return;}
      if(skRep.ed&&e.rep&&skRepDepend(sk,e.rep,skRep.ed)){skStatus('Ce trait est une copie de cette répétition.');return;}
      skRepPush();r[k]=e.id;
    }
    skRep.pick=null;skRepBar(true);skRepChange();return;
  }
  const e=nearestEntity(sk,wx,wy,SK_PICK),k=r.mode==='mir'||(e&&!(skRep.ed&&e.rep===skRep.ed))?null:skRepCopieSous(sk,wx,wy);
  if(k){const S=(r.skip||[]).map(String),N=S.indexOf(k)>=0?S.filter(x=>x!==k):S.concat(k),pv=skRepPv(sk);
    if(pv&&N.length>=pv.n){skStatus('C’est la dernière copie : supprimez plutôt la répétition.');return;} // refusé avant toute étape d'annulation
    skRepPush();r.skip=N;skRepChange();return;}
  const ids=skRepIdsSous(sk,wx,wy);if(!ids){skStatus(skRepMsg());return;}
  if(skRep.ed&&ids.some(i=>skRepTient(sk,i,skRep.ed))){skStatus('Cette forme vient déjà de cette répétition : elle ne peut pas en être la source.');return;}
  if(skRep.ed&&ids.length>=r.src.length&&r.src.every(i=>ids.indexOf(i)>=0)&&ids.every(i=>r.src.indexOf(i)>=0)){skStatus('Il faut au moins une forme à répéter.');return;}
  skRepPush();skRepPrend(sk,ids);skRepChange();
}
function skRepHover(sk,wx,wy){const ids=skRep.pick?(e=>e?[e.id]:null)(nearestEntity(sk,wx,wy,SK_PICK)):skRepIdsSous(sk,wx,wy);
  const k=ids?ids.join():'';if(k!==(skRep.hov?skRep.hov.join():'')){skRep.hov=ids;drawSketch2D();}}
function skRepFin(){skRep.r=skRepNeuf();skRep.ed=null;skRep.pick=null;skRep.pv=null;skRep.auto=true;skRep.pushed=false;}
function skRepOk(){
  const sk=skEdit,r=skRep.r;if(!sk||!r)return;
  if(skRep.ed){const n=skRepNom(r);cleanupSk(sk);skRepFin();skEscapeToSelect();skStatus('« '+n+' » réglée.');return;}
  if(!r.src.length){skStatus(skRepMsg());return;}
  if(r.mode==='lin'&&(!(Math.abs(+r.dist)>1e-6)||(r.lin2&&!(Math.abs(+r.dist2)>1e-6)))){skStatus('Répétition : donnez un pas différent de 0.');return;}
  skPushUndo();
  const n=JSON.parse(JSON.stringify(r));
  if(n.mode==='circ'){if(!n.p||!sk.points[n.p])n.p=addPoint(sk,(n.cxy||{x:0}).x||0,(n.cxy||{y:0}).y||0);}else{delete n.p;delete n.angle;}
  delete n.cxy;if(n.mode!=='mir')delete n.ax;if(n.mode!=='lin')['dist','ang','dl','lin2'].forEach(k=>delete n[k]);
  if(n.mode!=='lin'||!n.lin2)['lin2','copies2','dist2','ang2','dl2'].forEach(k=>delete n[k]);if(n.mode==='mir')delete n.copies;if(!n.skip.length)delete n.skip;
  const base=skRepNom(n),L=skRepRecs(sk).map(x=>x.name);let i=1;while(L.indexOf(base+' '+i)>=0)i++;
  const rec=Object.assign({id:skNewEid(sk),t:'rep',name:base+' '+i},n);sk.entities.push(rec);
  skRepFin();afterEdit();
  const nb=new Set(sk.entities.filter(e=>e.rep===rec.id).map(e=>e.rk)).size;
  skRepBar(true);skStatus('« '+rec.name+' » : '+nb+' copie(s), elles suivent l’original. Cliquez une copie pour répéter tout ce motif ; double-clic dessus (outil Sélection) pour le régler.');
}
function skRepEchap(){ // true : Échap pris par l'outil
  if(skRep.pick){skRep.pick=null;skRepBar(true);drawSketch2D();skStatus(skRepMsg());return true;}
  if(skRep.ed){skRepOk();return true;}
  if(skRep.r&&skRep.r.src.length){skRep.r=skRepNeuf();skRep.auto=true;skRep.pv=null;skRepBar(true);drawSketch2D();skStatus(skRepMsg());return true;}
  return false;
}
function skRepKey(e){
  if(e.ctrlKey||e.altKey||e.metaKey)return false;
  if(e.key==='Escape'){if(skRepEchap()){e.preventDefault();return true;}return false;}
  if(e.key==='Enter'){e.preventDefault();skRepOk();return true;}
  return false;
}
/* ----- dessin ----- */
function skRepDraw(sk){
  const r=skRep.r;if(!r)return;const O={P:sk.points,sk};
  const trait=(c,e,a)=>{if(e.t==='cpoint'){const q=c.P[e.p];if(q){const s=w2s(q.x,q.y);skEl('circle',{cx:s[0],cy:s[1],r:5,fill:'none',stroke:a.stroke,'stroke-width':2,opacity:a.opacity==null?1:a.opacity});}}else skOffDrawEnt(c,e,a);};
  const liste=ids=>skRepExpand(sk,{id:'_',src:ids});
  if(skRep.hov)(skRep.pick?skRep.hov.map(i=>entById(sk,i)).filter(Boolean):liste(skRep.hov)).forEach(e=>trait(O,e,{stroke:'#64d2ff','stroke-width':4,opacity:.55}));
  liste(r.src).forEach(e=>trait(O,e,{stroke:'#30d158','stroke-width':3,opacity:.85}));
  const pv=skRepPv(sk),S=new Set((r.skip||[]).map(String));
  if(pv)pv.ents.forEach(e=>{const off=S.has(e.rk);if(!off&&skRep.ed)return;trait(pv,e,off?{stroke:'#ff453a','stroke-width':1.2,'stroke-dasharray':'2 4',opacity:.6}:{stroke:'#ff9f0a','stroke-width':2,'stroke-dasharray':'6 3'});});
  if(r.mode==='circ'){const q=sk.points[r.p]||r.cxy||{x:0,y:0},s=w2s(q.x,q.y);skEl('path',{d:`M ${s[0]-10} ${s[1]} H ${s[0]+10} M ${s[0]} ${s[1]-10} V ${s[1]+10}`,stroke:'#ffd60a','stroke-width':2});skEl('circle',{cx:s[0],cy:s[1],r:6,fill:'none',stroke:'#ffd60a','stroke-width':1.6});}
  const axe=(x,y,u)=>{const L=1600/skView.s,a=w2s(x-u[0]*L,y-u[1]*L),b=w2s(x+u[0]*L,y+u[1]*L);skEl('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:'#ffd60a','stroke-width':1.4,'stroke-dasharray':'12 4 2 4'});};
  if(r.mode==='mir'){if(r.ax==='x')axe(0,0,[1,0]);else if(r.ax==='y')axe(0,0,[0,1]);else{const L=entById(sk,r.ax),A=L&&sk.points[L.p1],B=L&&sk.points[L.p2];if(A&&B){const d=Math.hypot(B.x-A.x,B.y-A.y)||1;axe(A.x,A.y,[(B.x-A.x)/d,(B.y-A.y)/d]);}}}
}
/* ----- bandeau ----- */
function skRepBar(neuf){
  let b=document.getElementById('skRepBar');
  const on=!!skEdit&&skTool==='rep';
  if(!on){if(b)b.style.display='none';if(skRep.r&&(skRep.ed||skRep.pick||skRep.r.src.length))skRepFin();return;}
  const host=document.getElementById('skMain');if(!host)return;
  if(!b){b=document.createElement('div');b.id='skRepBar';
    b.style.cssText='position:absolute;left:10px;top:10px;z-index:20;display:flex;gap:6px 8px;align-items:center;flex-wrap:wrap;max-width:min(860px,calc(100% - 230px));padding:6px 10px;border:1px solid var(--border);border-radius:8px;background:var(--panel,#1e1e1e);font-size:.8rem';
    ['pointerdown','mousedown','wheel','dblclick','click'].forEach(t=>b.addEventListener(t,e=>e.stopPropagation()));host.appendChild(b);neuf=true;}
  b.style.display='flex';
  {const v=document.getElementById('viewbar'),h=host.getBoundingClientRect?host.getBoundingClientRect():null,q=v&&v.getBoundingClientRect?v.getBoundingClientRect():null; // jamais sous les boutons de vue, panneau de droite ouvert compris
    if(h&&q&&q.width>0)b.style.maxWidth=Math.max(320,Math.min(860,q.left-h.left-24))+'px';}
  if(skRep.ed){const R=skRepRec(skEdit,skRep.ed);if(!R){skRepFin();neuf=true;}else if(R!==skRep.r){skRep.r=R;skRep.pushed=false;skRep.pv=null;neuf=true;}} // Ctrl+Z pendant le réglage
  if(!skRep.r)skRep.r=skRepNeuf();
  const r=skRep.r;
  if(neuf){
    b.innerHTML='';
    const put=e=>{b.appendChild(e);return e;};
    const btn=(k,t,tip,fn,act)=>{const c=document.createElement('button');c.type='button';c.dataset.k=k;c.textContent=t;c.title=tip;if(act!=null){c.setAttribute('aria-pressed',act?'true':'false');if(act){c.style.background='var(--accent,#2f7ff0)';c.style.color='#fff';}}c.addEventListener('click',fn);return put(c);};
    const lab=(t,tip,el)=>{const l=document.createElement('label');l.style.cssText='display:flex;align-items:center;gap:4px';l.title=tip;l.appendChild(document.createTextNode(t));l.appendChild(el);put(l);return el;};
    const num=(k,t,tip,ok)=>{const i=document.createElement('input');i.type='text';i.inputMode='decimal';i.dataset.k=k;i.style.width='56px';i.value=skRepNb(parHolderVal(r,k));parFx(i,r,k,{keep:1});
      const pose=()=>{const v=parseFloat(String(i.value).replace(',','.'));if(!isFinite(v)||!ok(v))return;const a=r[parHolderKey(k)];if(a===(PAR_QTY[k]?repMaxCopies(Math.round(v)-1):v))return;skRepPush(k);skRep.auto=false;try{parHolderSet(r,k,v);}catch(e){return;}skRepChange();};
      i.addEventListener('input',()=>{if(parIsNumber(i.value))pose();});i.addEventListener('change',pose);
      i.addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter'){e.preventDefault();pose();if(r.exprErr&&r.exprErr[k])return;i.blur();skRepOk();}else if(e.key==='Escape'){e.preventDefault();i.blur();if(!skRepEchap())skEscapeToSelect();}});
      return lab(t,tip,i);};
    const sel=(k,t,tip,opts,v,fn)=>{const s=document.createElement('select');s.dataset.k=k;opts.forEach(o=>{const x=document.createElement('option');x.value=o[0];x.textContent=o[1];s.appendChild(x);});s.value=v;s.addEventListener('keydown',e=>e.stopPropagation());s.addEventListener('change',()=>fn(s.value));return lab(t,tip,s);};
    const t=document.createElement('b');t.textContent=skRep.ed?'✎ '+skRepNom(r):'Répétition';put(t);
    if(!skRep.ed)[['lin','▦ Linéaire','Copies à pas régulier, dans une ou deux directions'],['circ','◌ Circulaire','Copies réparties autour d’un centre'],['mir','⇋ Symétrie','Image dans un miroir']].forEach(m=>btn(m[0],m[1],m[2],()=>{r.mode=m[0];r.skip=[];skRep.pick=null;skRepBar(true);skRepChange();},r.mode===m[0]));
    btn('chain','Contour entier','Un clic prend tous les traits qui se touchent ; éteint : un trait à la fois',()=>{skRep.chain=!skRep.chain;skRepBar(true);skStatus(skRepMsg());},skRep.chain);
    const dir=(k,titre)=>{
      const a=+r['ang'+k]||0,v=r['dl'+k]||skRep.pick==='dl'+k?'t':skRep['lib'+k]?'a':a===0?'x':a===90?'y':'a';
      sel('dir'+k,titre,'Sens dans lequel partent les copies',[['x','→ Horizontale'],['y','↑ Verticale'],['a','∠ Angle…'],['t','🎯 Trait…']],v,w=>{
        skRep['lib'+k]=w==='a';if(w==='t'){skRep.pick='dl'+k;skRepBar(true);skStatus(skRepMsg());return;}
        skRepPush();skRep.pick=null;delete r['dl'+k];if(r.expr)delete r.expr['ang'+k];if(w!=='a')r['ang'+k]=w==='x'?0:90;skRepBar(true);skRepChange();});
      if(v==='a')num('ang'+k,'Angle','Angle de la direction, en degrés',()=>true);};
    const qte=(k,t)=>num(k,t,'Nombre d’exemplaires, original compris',v=>v>=2&&v<=REPEAT_MAX);
    const pas=(k,s)=>{num(k,'Pas','Distance d’un exemplaire au suivant, en mm (négatif : de l’autre côté)',v=>Math.abs(v)>1e-6);
      btn('inv'+s,'⇄','Partir dans l’autre sens',()=>{if(r.expr&&r.expr[k])r.expr[k]='-('+r.expr[k]+')';skRepPush();skRep.auto=false;r[k]=-r[k];skRepBar(true);skRepChange();});};
    if(r.mode==='lin'){dir('','Direction');qte('qty','Quantité');pas('dist','');
      btn('lin2','+ 2ᵉ direction','Grille : des rangées dans une 2ᵉ direction',()=>{skRepPush();r.lin2=!r.lin2;r.skip=[];if(r.lin2){if(r.ang2==null)r.ang2=90;if(!r.copies2)r.copies2=1;if(!r.dist2)r.dist2=r.dist;}skRepBar(true);skRepChange();},!!r.lin2);
      if(r.lin2){dir('2','2ᵉ');qte('qty2','Quantité');pas('dist2','2');}}
    else if(r.mode==='circ'){
      btn('p','🎯 Centre','Choisir le centre (l’origine au départ)',()=>{skRep.pick=skRep.pick==='p'?null:'p';skRepBar(true);drawSketch2D();skStatus(skRepMsg());},skRep.pick==='p');
      qte('qty','Quantité');num('angle','Angle total','360 = tour complet, réparti ; moins : de la première à la dernière',v=>Math.abs(v)>1e-6&&Math.abs(v)<=360);}
    else sel('ax','Axe','Ligne du miroir',[['y','│ Vertical (origine)'],['x','─ Horizontal (origine)'],['t','🎯 Trait…']],skRep.pick==='ax'||(r.ax!=='x'&&r.ax!=='y')?'t':r.ax,v=>{
      if(v==='t'){skRep.pick='ax';skRepBar(true);skStatus(skRepMsg());return;}skRepPush();skRep.pick=null;r.ax=v;delete r.axp;skRepBar(true);skRepChange();});
    const n=document.createElement('span');n.className='note';n.dataset.k='n';put(n);
    btn('ok','✓ OK',skRep.ed?'Terminer (Entrée)':'Poser la répétition (Entrée) — l’outil reste actif',()=>skRepOk());
    if(skRep.ed)btn('det','🔓 Détacher','Les copies deviennent des traits ordinaires, qui ne suivent plus l’original',()=>{const id=skRep.ed;skRepPush();skRepDetache(skEdit,id);skRepFin();afterEdit();skEscapeToSelect();skStatus('Copies détachées : elles ne suivent plus l’original.');});
    else btn('no','✕','Recommencer le choix (Échap)',()=>{if(!skRepEchap())skEscapeToSelect();});
  }
  const ok=b.querySelector('[data-k="ok"]');if(ok)ok.disabled=!r.src.length;
  const n=b.querySelector('[data-k="n"]');if(n){const pv=skRepPv(skEdit),s=(r.skip||[]).length;n.textContent=skRep.pick?'🎯 cliquez dans le dessin':pv?(pv.n-s)+' copie'+(pv.n-s>1?'s':'')+(s?' · '+s+' enlevée'+(s>1?'s':''):''):'cliquez une forme';}
}
/* ----- panneau : les répétitions de l'esquisse ----- */
function skRepPanneau(sk,box,e){
  const L=skRepRecs(sk);if(!L.length)return;
  const t=document.createElement('div');t.className='note skRepL';t.textContent=e&&e.rep?'Copie : elle suit l’original (Suppr : enlève cet exemplaire).':'Répétitions de l’esquisse';box.appendChild(t);
  L.filter(r=>!e||!e.rep||r.id===e.rep).forEach(r=>{const d=document.createElement('div');d.className='skli';
    const s=document.createElement('span');s.style.flex='1';s.textContent=skRepNom(r)+' · '+new Set(sk.entities.filter(x=>x.rep===r.id).map(x=>x.rk)).size+' copie(s)';d.appendChild(s);
    const b=(c,tip,fn)=>{const x=document.createElement('span');x.className='x';x.textContent=c;x.title=tip;x.onclick=ev=>{ev.stopPropagation();fn();};d.appendChild(x);};
    b('✎','Régler (double-clic sur une copie)',()=>skRepEdit(sk,r.id));b('✕','Supprimer la répétition',()=>{skSel={kind:'ent',id:r.id};skSelX=[];deleteSkSel();});
    d.onclick=()=>skRepEdit(sk,r.id);box.appendChild(d);});
}
function skRepSource(sk,e){let g=0;while(e&&e.rep&&g++<50){const o=entById(sk,e.rs);if(!o)break;e=o;}return e;} // original d'une copie (motif de motif compris)
