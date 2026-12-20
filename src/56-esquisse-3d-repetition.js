/* ---------- esquisse 3D du mode CAO : outil RÉPÉTITION (V1.30.0) ----------
   Même conduite qu'à plat (50-esquisse-99) : cliquer les formes, régler dans la petite barre, aperçu orange, Entrée.
   Modèle : 54-esquisse-3d-repetition. État : e3Mode.rep={r : fiche en cours (création), ed : identifiant de la fiche
   réglée, pick : ce que le prochain clic désigne, chain : contour entier, auto : pas encore proposé}. */
const e3rOn=()=>!!(e3Mode&&e3Mode.cao&&e3Mode.outil==='rep'&&e3Mode.rep);
function e3rNeuf(o){o=o||{};return {id:'_rep',mode:o.mode||'lin',src:[],skip:[],pm:{},copies:o.copies||2,dist:o.dist||20,dir:o.dir||'x',lin2:!!o.lin2,copies2:o.copies2||1,dist2:o.dist2||20,dir2:o.dir2||'y',angle:o.angle||360,ax:'z',pl:'YZ'};}
function e3rR(){const q=e3Mode.rep,s=e3Cur();return !q||!s?null:q.ed?e3rGet(s,q.ed):q.r;}
function e3rStart(ids){
  const m=e3Mode,s=e3Cur();m.rep={r:e3rNeuf(m.rep0),ed:null,pick:null,chain:true,auto:true};
  (ids||[]).forEach(id=>{const e=e3cGet(s,id);if(e&&!e.hd)e3rPrend([e.rep||e.id],true);});e3Refresh();renderProps();e3Say(e3rAide());
}
function e3rEdit(id){
  const m=e3Mode,s=e3Cur();if(!e3rGet(s,id))return;m.con=null;m.face=false;m.clics=[];m.from=m.ax=m.T=m.selL=m.selD=null;m.pick=[];m.len=m.ang='';
  m.outil='rep';m.rep={r:null,ed:id,pick:null,chain:true,auto:false};e3Refresh();renderProps();e3Say(e3rAide());
}
function e3rAide(){
  const q=e3Mode.rep,r=q&&e3rR();if(!r)return '';
  if(q.pick)return {p:r.mode==='mir'?'Cliquez un point par où passe le plan de symétrie.':'Cliquez un point de l’axe : bout, centre d’un cercle, point de la pièce.',al:'Cliquez la ligne qui sert d’axe.',dl:'Cliquez une ligne : elle donne la direction.',dl2:'Cliquez une ligne : elle donne la 2ᵉ direction.',face:'Cliquez une face de la pièce : elle donne le plan de symétrie.'}[q.pick];
  if(!r.src.length)return 'Répétition : cliquez les formes à répéter'+(q.chain?' (tout ce qui se touche est pris d’un coup)':'')+'. Une copie déjà posée = tout son motif.';
  return e3rNom(r)+' : cliquez une forme pour l’ajouter ou la retirer'+(r.mode==='mir'?'':', une copie pour l’enlever ou la remettre')+' — '+(q.ed?'Entrée pour finir.':'Entrée ou ✓ pour valider.');
}
function e3rRegle(fn){ // réglage changé : fiche posée = étape d'annulation, l'esquisse suit ; sinon l'aperçu suit
  const q=e3Mode.rep;q.auto=false;let ok=true;
  if(q.ed)ok=!!e3Edit('réglage d’une répétition 3D',c=>{const r=e3rGet(c,q.ed);return r?(fn(r),true):false;});else fn(q.r);
  e3Refresh();e3Say(ok?e3rAide():'⚠ Réglage impossible avec les autres cotes et contraintes.');return ok;
}
function e3rChaine(s,e){ // tous les traits qui se touchent par leurs bouts
  const L=s.lines.concat(e3cEnts(s)).filter(x=>!x.rep&&!x.hd&&!!x.aux===!!e.aux&&x.t!=='pt'&&x.t!=='text'&&e3cEnds(x).length);if(L.indexOf(e)<0)return [e.id];
  const vu=new Set([e]),f=[e];while(f.length){const b=e3cEnds(f.pop());L.forEach(x=>{if(!vu.has(x)&&e3cEnds(x).some(p=>b.indexOf(p)>=0)){vu.add(x);f.push(x);}});}
  return [...vu].map(x=>x.id);
}
function e3rSous(ev){ // ce qu'un clic prendrait : {ids} ou {k} (exemplaire de l'aperçu), ou null
  const s=e3Cur(),q=e3Mode.rep,r=e3rR();if(!s||!r)return null;const h=e3cHit(ev,{pt:false}),e=h&&e3cGet(s,h.id);
  if(e&&!e.hd&&!(q.ed&&e.rep===q.ed))return {ids:e.rep?[e.rep]:q.chain?e3rChaine(s,e):[e.id]};
  if(r.mode==='mir')return null;const pv=e3rPv();if(!pv)return null;const R=e3Ray(ev,null);let b=null,bd=8*(e3m()?2.2:1);
  pv.ents.forEach(x=>pv.poly(x).forEach(L=>{const k=e3cPres(R,L);if(k&&k.d<bd){bd=k.d;b=x.rk;}}));return b?{k:b}:null;
}
function e3rPrend(ids,ajout){
  const q=e3Mode.rep,s=e3Cur(),r=q.r;if(!ajout&&ids.every(i=>r.src.indexOf(i)>=0))r.src=r.src.filter(i=>ids.indexOf(i)<0);else r.src=[...new Set(r.src.concat(ids))];
  if(q.auto&&r.src.length){ // pas proposé : les copies ne se touchent pas
    const A=[1/0,1/0,1/0],B=[-1/0,-1/0,-1/0];e3rExpand(s,r).forEach(e=>(e.t==='pt'?[]:e.t==='text'?e3cTxtPoly(s,e):[e3cPoly(s,e)]).forEach(L=>L.forEach(P=>P.forEach((v,i)=>{A[i]=Math.min(A[i],v);B[i]=Math.max(B[i],v);}))));
    const pas=k=>{const i='xyz'.indexOf(k),w=i<0?0:B[i]-A[i];return w>1e-3?+(w*1.5).toPrecision(2):20;};r.dist=pas(r.dir);r.dist2=pas(r.dir2);}
}
let e3rPvM=null;
function e3rPv(){ // toutes les copies, enlevées comprises, calculées sur une copie de l'esquisse
  const s=e3Cur(),r=e3rR();if(!s||!r||!r.src.length)return null;const cle=JSON.stringify([r,s.pts,s.lines,s.ents]);if(e3rPvM&&e3rPvM.cle===cle)return e3rPvM;
  const c=JSON.parse(JSON.stringify(s));c.reps=(c.reps||[]).concat([Object.assign(JSON.parse(JSON.stringify(r)),{id:'_rep',skip:[],pm:{}})]);try{e3rSync(c);}catch(e){}
  const ents=c.lines.concat(e3cEnts(c)).filter(e=>e.rep==='_rep'),M=new Map(),poly=e=>{if(!M.has(e))M.set(e,e.t==='pt'?[]:e.t==='text'?e3cTxtPoly(c,e):[e3cPoly(c,e)]);return M.get(e);};
  return e3rPvM={cle,c,ents,poly,n:new Set(ents.map(e=>e.rk)).size};
}
/* ── souris, clavier ── */
function e3rClick(e){
  const m=e3Mode,q=m.rep,s=e3Cur(),r=e3rR();if(!r)return;
  if(q.pick){
    const k=q.pick;
    if(k==='face'){const pl=m.pl,av=e3PlFace;e3PlFace=null;e3cPrendFace(e);const F=e3PlFace;e3PlFace=av;m.pl=pl;if(!F){e3Say('Cliquez une face de la pièce.');return;}q.pick=null;e3rRegle(x=>{x.pn={o:F.o.slice(),n:F.n.slice()};delete x.pl;});return;}
    const o=k==='p'?{}:{pt:false};let h=e3cHit(e,o);if(!h){const x=e3cDehHit(e,o),id=x&&e3cReprendre(x,true);if(id)h={id,kind:e3cNature(e3Cur(),id)};}
    const s2=e3Cur(),g=h&&e3cGet(s2,h.id);let id=h&&h.id;if(k==='p'&&g)id=e3cRond(g)?g.c:g.t==='pt'?g.a:null;
    if(!h||(k==='p'?!s2.pts[id]:h.kind!=='line')){e3Say(e3rAide());return;}
    const de=e3rDe(s2,id);if(q.ed&&de&&e3rTient(s2,de,q.ed)){e3Say('C’est une copie de cette répétition : elle ne peut pas la guider.');return;}
    q.pick=null;e3rRegle(x=>{if(k==='p')x.p=id;else{x[k]=id;if(k==='al'){delete x.ax;delete x.av;}else{const j=k.slice(2);delete x['dir'+j];delete x['dv'+j];}}});return;
  }
  const x=e3rSous(e);if(!x){e3Say(e3rAide());return;}
  if(x.k){const S=(r.skip||[]).map(String),N=S.indexOf(x.k)>=0?S.filter(y=>y!==x.k):S.concat(x.k);if(N.length>=e3rPv().n){e3Say('C’est la dernière copie : effacez plutôt la répétition.');return;}e3rRegle(y=>{y.skip=N;});return;}
  if(q.ed){if(x.ids.some(i=>e3rTient(s,i,q.ed))){e3Say('Cette forme vient déjà de cette répétition : elle ne peut pas en être la source.');return;}
    const tous=x.ids.every(i=>r.src.indexOf(i)>=0),N=tous?r.src.filter(i=>x.ids.indexOf(i)<0):[...new Set(r.src.concat(x.ids))];if(!N.length){e3Say('Il faut au moins une forme à répéter.');return;}e3rRegle(y=>{y.src=N;});return;}
  e3rPrend(x.ids);e3Refresh();e3Say(e3rAide());
}
function e3rOk(){
  const m=e3Mode,q=m.rep,r=e3rR();if(!r)return;
  if(q.ed){const n=e3rNom(r);e3cOutil('select');e3Say('« '+n+' » réglée.');return;}
  if(!r.src.length){e3Say(e3rAide());return;}
  if(r.mode==='lin'&&(!(Math.abs(+r.dist)>1e-6)||(r.lin2&&!(Math.abs(+r.dist2)>1e-6)))){e3Say('Répétition : donnez un pas différent de 0.');return;}
  const n=JSON.parse(JSON.stringify(r)),ote=L=>L.forEach(k=>{delete n[k];});
  if(n.mode!=='lin')ote(['dist','dir','dl','dv','lin2']);if(!n.lin2)ote(['lin2','copies2','dist2','dir2','dl2','dv2']);
  if(n.mode!=='circ')ote(['angle','ax','al','av']);if(n.mode!=='mir')ote(['pl','pn']);else ote(['copies']);if(n.mode==='lin')ote(['p']);if(!n.skip.length)ote(['skip']);
  const b=e3rNom(n);let id=null;
  const ok=e3Edit('répétition 3D',c=>{const L=e3rReps(c).map(x=>x.name);let i=1;while(L.indexOf(b+' '+i)>=0)i++;n.name=b+' '+i;n.id=id='q'+c.seq++;c.reps=e3rReps(c).concat([n]);return true;});
  if(!ok){e3Say('⚠ Répétition impossible ici.');return;}
  m.rep0=r;const s=e3Cur(),nb=new Set(s.lines.concat(e3cEnts(s)).filter(e=>e.rep===id).map(e=>e.rk)).size;e3rStart();
  e3Say('« '+n.name+' » : '+nb+' copie'+(nb>1?'s':'')+' qui sui'+(nb>1?'vent':'t')+' l’original. Cliquez une copie pour répéter tout ce motif ; double-clic dessus (Sélection) pour le régler.');
}
function e3rEchap(){ // true : Échap pris par l'outil
  const q=e3Mode.rep;if(!q)return false;
  if(q.pick){q.pick=null;e3Refresh();e3Say(e3rAide());return true;}
  if(q.ed){e3rOk();return true;}
  if(q.r.src.length){e3Mode.rep0=q.r;e3rStart();return true;}
  return false;
}
function e3rKey(e,inp,eat){ // true : touche traitée
  if(e.key==='Enter'){if(!inp&&e.target&&e.target.tagName==='BUTTON')return false;eat();if(inp){const i=e.target;i.blur();if(i._err)return true;}e3rOk();return true;}
  if(inp)return e.key!=='Tab'; // le champ garde ses lettres (formules)
  if(/^[xyz]$/i.test(e.key)){eat();const k=e.key.toLowerCase();e3Mode.rep.pick=null;if(e3rR())e3rRegle(x=>{if(x.mode==='lin'){x.dir=k;delete x.dl;}else if(x.mode==='circ'){x.ax=k;delete x.al;}else{x.pl={x:'YZ',y:'XZ',z:'XY'}[k];delete x.pn;}});return true;}
  return false;
}
let e3rClicM=null;
function e3rDbl(e,id){ // outil Sélection : deux clics sur une copie = régler sa répétition
  const s=e3Cur(),de=id&&e3rDe(s,id),t=Date.now(),a=e3rClicM;e3rClicM=de?{de,t,x:e.clientX,y:e.clientY}:null;
  if(!de||!a||a.de!==de||t-a.t>500||Math.hypot(e.clientX-a.x,e.clientY-a.y)>8)return false;e3rClicM=null;e3rEdit(de);return true;
}
/* ── dessin ── */
function e3rHover(ev,tr,dot){ // → étiquette
  const q=e3Mode.rep,s=e3Cur();if(!q)return '';
  if(q.pick){if(q.pick==='face')return 'Cliquez une face';const o=q.pick==='p'?{}:{pt:false},h=e3cHit(ev,o);if(h){if(h.kind==='pt')dot(h.P,0x30d158,7);else tr(e3cTraitPolys(s,h.id),0x30d158);return '';}
    const x=e3cDehHit(ev,o);if(x){if(x.tr)tr([x.tr.L.map(e3V)],0x30d158);else dot(x.p,0x30d158,7);return x.nom;}return '';}
  const x=e3rSous(ev);if(!x)return '';
  if(x.k){const pv=e3rPv(),off=(e3rR().skip||[]).map(String).indexOf(x.k)>=0;tr([].concat(...pv.ents.filter(e=>e.rk===x.k).map(pv.poly)).map(L=>L.map(e3V)),off?0x30d158:0xff453a);return off?'remettre cette copie':'enlever cette copie';}
  tr([].concat(...e3rExpand(s,{id:'_',src:x.ids}).map(e=>e3cTraitPolys(s,e.id))),0x64d2ff);return '';
}
function e3rMontre(g,s,dot){
  const r=e3rR();if(!r)return;const w=e3Ray(e3Mid(),null).mmpx,S=new Set((r.skip||[]).map(String)),ed=!!e3Mode.rep.ed;
  const src=[].concat(...e3rExpand(s,r).map(e=>e3cTraitPolys(s,e.id)));if(src.length)sk3dTraits(g,src,{col:0x30d158,larg:{vu:4,cache:3}});
  const pv=e3rPv();if(pv){const A=[],B=[];pv.ents.forEach(e=>{const off=S.has(e.rk);if(e.t==='pt'){if(!ed||off)dot(pv.c.pts[e.a],off?0xff453a:0xff9f0a,4);return;}pv.poly(e).forEach(L=>{if(L.length>1)(off?B:A).push(L.map(e3V));});});
    if(A.length&&!ed)sk3dTraits(g,A,{col:0xff9f0a,larg:{vu:2.5,cache:2},tiret:9*w,vide:5*w});if(B.length)sk3dTraits(g,B,{col:0xff453a,larg:{vu:1.4,cache:1.2},tiret:3*w,vide:6*w});}
  if(r.mode==='circ'){const a=e3rAxe(s,r),l=160*w;dot(a.o,0xffd60a,6);sk3dTraits(g,[[e3V(e3Mad(a.o,a.u,-l)),e3V(e3Mad(a.o,a.u,l))]],{col:0xffd60a,larg:{vu:1.8,cache:1.5},tiret:14*w,vide:5*w});}
  if(r.mode==='mir'){const p=e3rPlan(s,r),[u,v]=e3Perp(p.n),l=110*w,c=(a,b)=>e3V(e3Mad(e3Mad(p.o,u,a*l),v,b*l));sk3dTraits(g,[[c(-1,-1),c(1,-1),c(1,1),c(-1,1),c(-1,-1)]],{col:0xffd60a,larg:{vu:1.8,cache:1.5},tiret:14*w,vide:5*w});}
}
/* ── petite barre ── */
function e3rBar(){
  const b=e3Bar,m=e3Mode;if(!b)return;let z=b.querySelector('[data-z=rep]');const on=e3rOn();b.classList.toggle('rep',on);
  if(!on){if(z)z.remove();return;}
  if(!e3rR()){m.rep={r:e3rNeuf(m.rep0),ed:null,pick:null,chain:true,auto:true};} // annulée pendant le réglage
  if(!z){z=document.createElement('span');z.dataset.z='rep';z.style.display='contents';b.appendChild(z);}
  const r=e3rR(),q=m.rep,pv=e3rPv(),n=(r.skip||[]).length,txt=q.pick?'🎯 cliquez dans la vue':pv?(pv.n-n)+' copie'+(pv.n-n>1?'s':'')+(n?' · '+n+' enlevée'+(n>1?'s':''):''):'cliquez une forme';
  const maj=()=>{const t=z.querySelector('[data-r=n]');if(t)t.textContent=txt;const o=z.querySelector('[data-r=ok]');if(o)o.disabled=!r.src.length;};
  if(z.contains(document.activeElement)&&document.activeElement.tagName==='INPUT'){maj();return;} // saisie en cours : la barre ne bouge pas
  z.innerHTML='';const put=e=>(z.appendChild(e),e),sep=()=>{const i=document.createElement('span');i.className='sep';put(i);},lab=t=>{const i=document.createElement('span');i.textContent=t;put(i);};
  const btn=(k,t,tip,fn,act)=>{const c=document.createElement('button');c.type='button';c.dataset.r=k;c.textContent=t;c.title=tip;if(act!=null)c.setAttribute('aria-pressed',act?'true':'false');c.onclick=()=>{c.blur();fn();};return put(c);};
  const vise=k=>()=>{q.pick=q.pick===k?null:k;e3Refresh();e3Say(e3rAide());};
  const num=(k,t,tip,ok)=>{const l=document.createElement('label'),i=document.createElement('input');l.title=tip;l.appendChild(document.createTextNode(t));l.appendChild(i);i.type='text';i.inputMode='decimal';i.autocomplete='off';i._parFx=1;i.dataset.r=k;i.style.width='58px';
    const ex=r.expr&&r.expr[k];i.value=ex||String(+(+parHolderVal(r,k)).toFixed(4)).replace('.',',');if(ex)i.title='= '+parHolderVal(r,k);
    const pose=fin=>{const v=e3Val(i.value),nu=parIsNumber(i.value);i._err=v==null||Number.isNaN(v)||!ok(v);i.style.borderColor=i._err?'#ff453a':'';if(i._err){if(fin)e3Say('Valeur refusée : '+i.value);return;}
      const cle=parHolderKey(k),nv=PAR_QTY[k]?repMaxCopies(Math.round(v)-1):v,ea=r.expr&&r.expr[k];if(r[cle]===nv&&(nu?!ea:ea===i.value.trim()))return;
      const f=x=>{x[cle]=nv;if(nu){if(x.expr)delete x.expr[k];}else{x.expr=x.expr||{};x.expr[k]=i.value.trim();}};
      if(!q.ed){f(r);q.auto=false;e3Refresh();}else if(fin&&!e3rRegle(f))i._err=true;};
    i.oninput=()=>{if(!q.ed)pose(false);};i.onchange=()=>pose(true);put(l);return i;};
  const mode=k=>()=>{r.mode=k;r.skip=[];q.pick=null;e3Refresh();e3Say(e3rAide());};
  if(!q.ed){btn('lin','▦ Linéaire','Copies à pas régulier, dans une ou deux directions',mode('lin'),r.mode==='lin');btn('circ','◌ Circulaire','Copies réparties autour d’un axe',mode('circ'),r.mode==='circ');btn('mir','⇋ Symétrie','Image de l’autre côté d’un plan',mode('mir'),r.mode==='mir');}
  btn('chain','Contour entier','Un clic prend tous les traits qui se touchent ; éteint : un trait à la fois',()=>{q.chain=!q.chain;e3Refresh();e3Say(e3rAide());},q.chain);sep();
  const dir=j=>{['x','y','z'].forEach(k=>btn('dir'+j+k,k.toUpperCase(),'Direction : axe '+k.toUpperCase(),()=>{q.pick=null;e3rRegle(x=>{x['dir'+j]=k;delete x['dl'+j];delete x['dv'+j];});},r['dir'+j]===k&&q.pick!=='dl'+j));btn('dl'+j,'🎯 Ligne','Direction prise sur une ligne',vise('dl'+j),q.pick==='dl'+j||!r['dir'+j]);};
  const qte=k=>num(k,'Quantité','Nombre d’exemplaires, original compris',v=>v>=2&&v<=REPEAT_MAX),pas=k=>{num(k,'Pas','Distance d’un exemplaire au suivant, en mm (négatif : de l’autre côté)',v=>Math.abs(v)>1e-6);btn('inv'+k.slice(4),'⇄','Partir dans l’autre sens',()=>e3rRegle(x=>{if(x.expr&&x.expr[k])x.expr[k]='-('+x.expr[k]+')';x[k]=-x[k];}));};
  if(r.mode==='lin'){lab('Direction');dir('');qte('qty');pas('dist');
    btn('lin2','+ 2ᵉ direction','Grille : des rangées dans une 2ᵉ direction',()=>e3rRegle(x=>{x.lin2=!x.lin2;x.skip=[];if(x.lin2){if(!x.copies2)x.copies2=1;if(!x.dist2)x.dist2=x.dist;if(!x.dir2&&!x.dl2)x.dir2=x.dir==='y'?'x':'y';}}),!!r.lin2);
    if(r.lin2){dir('2');qte('qty2');pas('dist2');}}
  else if(r.mode==='circ'){lab('Axe');['x','y','z'].forEach(k=>btn('ax'+k,k.toUpperCase(),'Axe parallèle à '+k.toUpperCase(),()=>{q.pick=null;e3rRegle(x=>{x.ax=k;delete x.al;delete x.av;});},r.ax===k&&q.pick!=='al'));btn('al','🎯 Ligne','Une ligne sert d’axe',vise('al'),q.pick==='al'||!r.ax);
    if(r.ax)btn('p','🎯 Centre','Point par où passe l’axe (l’origine au départ)',vise('p'),q.pick==='p');qte('qty');num('angle','Angle total','360 = tour complet, réparti ; moins : de la première à la dernière',v=>Math.abs(v)>1e-6&&Math.abs(v)<=360);}
  else{lab('Plan');Object.keys(E3_PL).forEach(k=>btn('pl'+k,E3_PL[k],'Plan de symétrie « '+E3_PL[k]+' »',()=>{q.pick=null;e3rRegle(x=>{x.pl=k;delete x.pn;});},r.pl===k&&q.pick!=='face'));btn('face','Une face','Plan pris sur une face de la pièce',vise('face'),q.pick==='face'||!r.pl);
    if(r.pl)btn('p','🎯 Passe par…','Point par où passe le plan (l’origine au départ)',vise('p'),q.pick==='p');}
  sep();const t=document.createElement('span');t.dataset.r='n';put(t);btn('ok','✓ OK',q.ed?'Terminer (Entrée)':'Poser la répétition (Entrée) — l’outil reste actif',e3rOk);
  if(q.ed)btn('det','🔓 Détacher','Les copies deviennent des traits ordinaires, qui ne suivent plus l’original',()=>{const id=q.ed;e3Edit('copies détachées',c=>e3rDetache(c,id));e3cOutil('select');e3Say('Copies détachées : elles ne suivent plus l’original.');});
  else btn('no','✕','Recommencer le choix, puis quitter (Échap)',()=>{if(!e3rEchap())e3cOutil('select');});
  maj();
}
/* ── panneau ── */
function e3rPanel(s,e,p,mk,note,btns){ // e : copie choisie, ou null
  const R=e3rReps(s).filter(r=>!e||r.id===e.rep);if(!R.length)return;p.appendChild(mk('div','pnl-h',e?'Copie':'Répétitions'));
  if(e)note('Elle suit l’original. Suppr enlève cet exemplaire ; double-clic dessus : régler.');
  R.forEach(r=>{const n=new Set(s.lines.concat(e3cEnts(s)).filter(x=>x.rep===r.id).map(x=>x.rk)).size;note(e3rNom(r)+' · '+n+' copie'+(n>1?'s':''));
    btns([['✎ Régler',()=>e3rEdit(r.id)],['🗑 Supprimer la répétition',()=>{e3Edit('répétition supprimée',c=>{e3rSuppr(c,[r.id]);return true;});e3Mode.pick=[];e3Refresh();renderProps();},'danger']]);});
}
