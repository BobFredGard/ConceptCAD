/* ================================================================
   V1.6.34 — FRAISAGE TROCHOÏDAL (opération dédiée, type 'troch')
   Fred, 07/12 : « FAO : vrai trochoïdal … Voilà ce que je recherche dans une opération dédiée »
   (vidéo « Trochoidal milling (high speed) » : la fraise descend sur toute la hauteur et avance par
   boucles rondes, en ne mordant qu'un peu de matière à chaque tour) ; « Poches et rainures ».

   Trois formes de passe (Fred, 07/12 : « de grands cercles qui vont d'un bout à l'autre », « une succession de
   3 rayons, 2 identiques à l'entrée et à la sortie et un grand entre les 2 », « avoir plusieurs choix ») :
   fond de cuve (proposée), grands cercles, petites boucles — voir faoTrCfg et « passe en fond de cuve ».

   Principe. La poche ou la rainure (zone de l'onglet Géométrie, parois lues sur la pièce) est vidée
   À PLEINE PROFONDEUR par des cercles complets G2/G3. Deux règles tiennent tout le calcul, dans
   l'espace des centres d'outil :
     · une boucle de centre c et de rayon ρ ne sort jamais de la place libre : ρ ≤ marge exacte de c
       aux parois (section exacte du solide) − ce qu'on laisse aux parois ;
     · une boucle ne mord jamais plus que le PAS : si la précédente (centre c0, rayon ρ0) est vidée,
       la suivante vérifie ρ ≤ ρ0 + pas − |c − c0|. Son disque reste dans le disque précédent
       grossi du pas : croissant d'épaisseur ≤ pas, et aucun téton au milieu de la boucle.
   Les boucles suivent des lignes guides : la ligne à 0,9 rayon de boucle de ce qui est déjà vidé
   (carte de distance), recalculée après chaque tour. Une rainure à peine plus large que la fraise
   donne un seul trait de boucles sur son axe ; une poche large, des anneaux de boucles de proche
   en proche. Chaque trait part du vidé par des boucles qui grossissent (« trompette »).
   Entrée : par l'extérieur quand la zone donne sur le vide (hors du brut, ou déjà vidée par les
   opérations précédentes en « brut restant »), sinon hélice au plus large, puis boucles qui
   grossissent sur place. Fin de chaque passe en Z : un tour de finition le long des parois, à la cote.
   Conditions de coupe proposées (Sandvik Coromant, « slicing / trochoidal milling ») : pas entre
   boucles ≤ 10 % du Ø, profondeur jusqu'à 2 × Ø par passe, fraise ≤ 70 % de la largeur de la rainure.
   ================================================================ */
function faoTroch(op){ return !!(op&&op.type==='troch'); }
// Réglages vus par la fiche et le calcul (mêmes défauts des deux côtés). H : hauteur à usiner.
function faoTrCfg(op,D,H){
  const d=isFinite(+D)&&+D>0?+D:10;
  const num=function(v,def,lo,hi){ v=+v; return isFinite(v)?Math.max(lo,Math.min(hi,v)):def; };
  const nAuto=(isFinite(+H)&&+H>0)?Math.max(1,Math.ceil(+H/(2*d)-1e-9)):1; // 2 × Ø au plus par passe
  const R0={
    pas:num(op&&op.trPas,+(d*0.1).toFixed(2),0.02,d*0.5),
    // V1.6.36 (Fred, 07/12 : « suivre les courbes intérieures en tournant avec, tout en respectant les prises de passes
    // qui pourront avoir un maximum, la valeur par défaut et un minimum ») : dans un virage, la passe tourne avec la
    // rainure ; côté extérieur elle avance plus (≤ prise maxi), côté intérieur moins (≥ prise mini)
    pasMaxi:null,pasMini:null,
    // forme des passes : 'cuve' (fond de cuve, d'une paroi à l'autre), 'cercles' (un seul grand arc, d'une
    // paroi à l'autre), 'boucles' (petites boucles de rayon réglable, en traits côte à côte)
    forme:(op&&(op.trForme==='boucles'||op.trForme==='cercles'))?op.trForme:'cuve',
    rb:(op&&(op.trForme==='boucles'||isFinite(+op.trRb)&&+op.trRb>0))?num(op&&op.trRb,+(d*0.5).toFixed(2),0.05*d,d*1000):1e6,
    rbAuto:!(op&&(op.trForme==='boucles'||isFinite(+op.trRb)&&+op.trRb>0)),
    nZ:(op&&isFinite(+op.nZ)&&+op.nZ>=1)?Math.round(Math.min(200,+op.nZ)):nAuto,
    nZauto:!(op&&isFinite(+op.nZ)&&+op.nZ>=1),
    fin:num(op&&op.trFin,0.2,0,d*0.45),
    finPass:!(op&&op.trFinition===false),
    // V1.35.9 (Fred, 22/12 : « Trochoïdal -> ajout onglet Finition et tout ce qui va avec, nouvelle fraise ou pas,
    // surépaisseur etc... », « Fond aussi ») : nombre de tours des parois, paliers en Z de la finition (0 = proposé),
    // épaisseur laissée au fond par les boucles (0 = fond fait par les boucles) et pas des tours du fond
    finN:(op&&isFinite(+op.trFinN)&&+op.trFinN>=1)?Math.round(Math.min(9,+op.trFinN)):1,
    finPal:(op&&isFinite(+op.trFinPal)&&+op.trFinPal>=1)?Math.round(Math.min(50,+op.trFinPal)):0,
    fond:num(op&&op.trFond,0,0,5),
    fondPas:(op&&isFinite(+op.trFondPas)&&+op.trFondPas>0)?Math.max(0.05*d,+op.trFondPas):0,
    tour:(op&&isFinite(+op.penteTour)&&+op.penteTour>0)?Math.max(0.01,Math.min(100,+op.penteTour)):faoPasTourAuto(d),
    sens:(op&&op.sens==='opp')?'opp':'avalant',
    // V1.7.4 (Fred, 08/12 : « on ne voit pas les mouvements en rapide, tout est bleu » ; « les 3 avec changement de couleur
    // et 3 options, au choix de l'opérateur ») : retours dans le vide, au fond — à l'avance de coupe (liaison au contact),
    // à l'avance de liaison (G1 rapide), ou en vrai rapide (G0)
    retour:(op&&(op.trRetour==='coupe'||op.trRetour==='rapide'))?op.trRetour:'liaison'
  };
  R0.pasMaxi=Math.max(R0.pas,num(op&&op.trPasMax,+Math.min(d*0.5,R0.pas*1.5).toFixed(2),0.02,d*0.5));
  R0.pasMini=Math.min(R0.pas,num(op&&op.trPasMin,+(R0.pas*0.3).toFixed(2),0.01,d*0.5));
  return R0;
}
/* ---------- le calcul ---------- */
// V1.35.1 : horloge de la limite de temps du calcul (2 minutes) — à part, pour pouvoir l'éprouver
function faoTrHorloge(){ return Date.now(); }
function faoGenTroch(mesh,o){ const it=faoGenTrochIt(mesh,o);let r=it.next();while(!r.done)r=it.next();return r.value; }
function* faoGenTrochIt(mesh,o){
  // o : toolD, secu (plan de retrait, absolu), ztop, zbot, radial, axial, loop (zone, repère du posage),
  //     side, extra, isl (îlot à protéger), cfg (faoTrCfg), shapes + frame (section exacte), brutTop,
  //     stockBox (boîte du brut : dehors = vide), rest ({raw(x,y), ign} : brut restant), depart
  o=o||{};
  const moves=[];
  const t0=Date.now(),h0=faoTrHorloge();
  const diag={tr:1,levels:0,zs:[],loops:0,runs:0,helix:0,hors:0,lifts:0,stay:0,fins:0,exact:0,reste:0,
    etroit:0,noZone:0,noRoom:0,grid:0,pasMax:0,ms:0};
  try{moves.diag=diag;}catch(e){}
  if(!mesh||!mesh.v||!mesh.v.length)return moves;
  const D=isFinite(+o.toolD)&&+o.toolD>0?+o.toolD:10,r=D/2;
  const ztop=+o.ztop,zbot0=+o.zbot;
  if(!isFinite(ztop)||!isFinite(zbot0)||ztop<=zbot0+1e-6)return moves;
  const C=o.cfg||faoTrCfg({},D,ztop-zbot0);
  const radial=Math.max(0,isFinite(+o.radial)?+o.radial:0),axial=Math.max(0,isFinite(+o.axial)?+o.axial:0);
  /* V1.35.9 — FINITION À PART. Dès qu'elle a une autre fraise (o.finAutre : cette opération ne fait que les
     boucles ; o.finSeul : l'opération liée ne fait que la finition), des paliers en Z choisis ou le fond à
     finir, la finition ne suit plus chaque niveau de boucles : toutes les boucles d'abord (elles s'arrêtent
     à la surépaisseur des parois et du fond), puis le fond, puis les parois. Ce que les boucles ont vidé est
     alors déduit de la géométrie (o.eb : fraise des boucles), sans les refaire. */
  const finSeul=!!o.finSeul,finAutre=!!o.finAutre&&!finSeul;
  const eb=(o.eb&&isFinite(+o.eb.D)&&+o.eb.D>0)?o.eb:null;
  const R=r+radial,fin=finSeul&&eb&&isFinite(+eb.fin)?Math.max(0,+eb.fin):(C.finPass?C.fin:0),w=C.pas;let Rb=Math.max(C.rb,w);
  const zbot=zbot0+axial;
  if(ztop<=zbot+1e-6)return moves;
  const fondEp=(C.fond>0&&ztop>zbot+C.fond+1e-3)?C.fond:0;
  const apres=finSeul||finAutre||fondEp>0||C.finPal>0;
  const ebD=eb?+eb.D:D,ebR=ebD/2,ebRad=eb&&isFinite(+eb.radial)?Math.max(0,+eb.radial):radial,ebW=eb&&+eb.pas>0?+eb.pas:w;
  const plat=Math.max(0.2*D,Math.min(D,isFinite(+o.plat)?+o.plat:D)); // Ø du plat de la fraise (torique : Ø − 2 rayons de coin)
  const fondPas=Math.max(0.05*D,Math.min(0.9*plat,C.fondPas>0?C.fondPas:0.6*plat));
  const secu=isFinite(+o.secu)?+o.secu:ztop+5;
  const loop=Array.isArray(o.loop)&&o.loop.length>=3?o.loop:null;
  if(!loop){diag.noZone=1;return moves;}
  const side=o.side==='center'||o.side==='out'?o.side:'in';
  const extra=isFinite(+o.extra)?+o.extra:0;
  const Rz=side==='in'?r+extra:(side==='center'?extra:extra-r);
  const rnd=function(v){return Math.round(v*10000)/10000;};
  const ccw=C.sens!=='opp'; // avalant (fraise qui tourne à droite) : matière à droite de l'avance = boucles en G3
  const rhoMin=Math.max(w,0.06*D); // plus petite boucle utile d'un trait
  const rhoE=0.2*w;                // en dessous : pas de boucle, le trait s'arrête
  // --- grille (plan des boucles : ce qui est vidé, lignes guides) : la zone + la place d'une entrée par l'extérieur
  let lx0=1/0,ly0=1/0,lx1=-1/0,ly1=-1/0;
  loop.forEach(function(p){if(p[0]<lx0)lx0=+p[0];if(p[0]>lx1)lx1=+p[0];if(p[1]<ly0)ly0=+p[1];if(p[1]>ly1)ly1=+p[1];});
  // « au plus large » : jamais plus que la demi-largeur de la zone
  Rb=Math.max(w,Math.min(Rb,0.5*Math.min(lx1-lx0,ly1-ly0)+Math.max(0,-Rz)+1));
  // dehors : de quoi poser la fraise et faire grossir les boucles ; en fond de cuve, de quoi poser dans le vide
  // une passe à pleine largeur AVANT le brut (V1.6.35 : toutes les passes d'une entrée par l'extérieur sont aplaties)
  const ext=r+Math.max(2*Math.min(Rb,0.5*D),C.forme!=='boucles'?1.45*Rb+3*w:0)+2;
  const mg=Math.max(0,-Rz)+ext+1;
  lx0-=mg;ly0-=mg;lx1+=mg;ly1+=mg;
  let g=Math.max(0.08,Math.min(0.4,w/3));
  while(((lx1-lx0)/g)*((ly1-ly0)/g)>1.5e6)g*=1.15;
  const G={g:g,X0:lx0,Y0:ly0,nx:Math.ceil((lx1-lx0)/g)+1,ny:Math.ceil((ly1-ly0)/g)+1};
  const nx=G.nx,ny=G.ny,N=nx*ny;
  diag.grid=+g.toFixed(3);
  const H=faoPiHeights(mesh,G);
  const Zin=faoPiPolyMask(loop,G);
  const dZ=new Float32Array(N);
  {const a=faoPiEdt(Zin,nx,ny,0),b=faoPiEdt(Zin,nx,ny,1);
    for(let k=0;k<N;k++)dZ[k]=Zin[k]?(a[k]-0.5)*g:-(b[k]-0.5)*g;}
  const zoneI=faoPiIndex(loop.map(function(p,i){const q=loop[(i+1)%loop.length];return {k:'s',ax:+p[0],ay:+p[1],bx:+q[0],by:+q[1]};}),4);
  const levels=[];
  for(let i=1;i<=C.nZ;i++)levels.push(ztop-(ztop-zbot-fondEp)*i/C.nZ);
  // étapes : les niveaux de boucles, puis (finition à part) le fond et les paliers des parois, de haut en bas
  const phases=[],finZs=[];
  if(!finSeul)levels.forEach(function(z){phases.push({z:z,rough:1});});
  if(apres&&!finAutre){
    if(fondEp>0)phases.push({z:zbot,fond:1});
    if(C.finPass||finSeul&&fin>0){
      const nP=C.finPal>0?C.finPal:(finSeul?Math.max(1,Math.ceil((ztop-zbot)/(2*D)-1e-9)):levels.length);
      for(let i=1;i<=nP;i++){const zp=ztop-(ztop-zbot)*i/nP;phases.push({z:zp,mur:1});finZs.push(zp);}
    }
  }
  if(apres){diag.apres=1;diag.fonds=0;if(finSeul)diag.finSeul=1;}
  const zsVus=finSeul?phases.map(function(p){return p.z;}).filter(function(z,i,a){return a.indexOf(z)===i;}):levels;
  diag.levels=zsVus.length;diag.zs=zsVus.map(function(z){return Math.round(z*1000)/1000;});
  const shapes=Array.isArray(o.shapes)?o.shapes:null;
  const islP=(o.isl&&Array.isArray(o.isl.loop)&&o.isl.loop.length>=3)?o.isl.loop.map(function(p,i){
    const q=o.isl.loop[(i+1)%o.isl.loop.length];return {k:'s',ax:+p[0],ay:+p[1],bx:+q[0],by:+q[1]};}).filter(function(s){
    return Math.hypot(s.bx-s.ax,s.by-s.ay)>1e-9;}):null;
  const brutTop=isFinite(+o.brutTop)?+o.brutTop:ztop;
  const rest=(o.rest&&typeof o.rest.raw==='function')?o.rest:null;
  if(rest)diag.rest1=1;
  const sb=o.stockBox||null;
  let cur=null;
  /* V1.35.1 — MATIÈRE RÉELLE du niveau en cours (Mt, maille par maille : 1 = matière), taillée par chaque trajet
     de coupe fait à la cote du niveau. La carte du « vidé » (K) dit où plus aucune passe n'est utile : elle compte
     comme faits la bande d'un pas derrière chaque passe et les restes trop minces pour valoir un trait de plus.
     Les retours « dans le vide » s'y fiaient : la fraise traversait jusqu'à 0,6 mm de matière à pleine profondeur,
     en rapide ou à l'avance de liaison. Un retour ne garde son étiquette que là où Mt est libre (goTo). */
  let Mt=null,zMt=0,mtX=1e9,mtY=1e9;
  const mtDisque=function(x,y){
    if(Math.abs(x-mtX)<0.2*g&&Math.abs(y-mtY)<0.2*g)return;mtX=x;mtY=y;
    const n=Math.ceil(r/g)+1,cj=Math.floor((y-G.Y0)/g),r2=r*r;
    for(let j=Math.max(0,cj-n);j<=Math.min(ny-1,cj+n);j++){const dy=G.Y0+(j+0.5)*g-y,h=r2-dy*dy;if(h<0)continue;const s=Math.sqrt(h);
      const i0=Math.max(0,Math.ceil((x-s-G.X0)/g-0.5)),i1=Math.min(nx-1,Math.floor((x+s-G.X0)/g-0.5));
      if(i1>=i0)Mt.fill(0,j*nx+i0,j*nx+i1+1);}
  };
  // (un disque tous les 2 mailles le long du trajet : la crête laissée entre deux disques fait pas²/8r, quelques µm)
  const mtTaille=function(a,m){
    if(m.arc){
      const cx=a.x+m.arc.i,cy=a.y+m.arc.j,rr=Math.hypot(m.arc.i,m.arc.j);
      let a0=Math.atan2(a.y-cy,a.x-cx),a1=Math.atan2(m.y-cy,m.x-cx);
      if(m.arc.cw){while(a1>=a0-1e-9)a1-=2*Math.PI;}else{while(a1<=a0+1e-9)a1+=2*Math.PI;}
      const n=Math.max(2,Math.ceil(Math.abs(a1-a0)*rr/(2*g)));
      for(let k=0;k<=n;k++){const t=a0+(a1-a0)*k/n;mtDisque(cx+rr*Math.cos(t),cy+rr*Math.sin(t));}
    }else{
      const L=Math.hypot(m.x-a.x,m.y-a.y),n=Math.max(1,Math.ceil(L/(2*g)));
      for(let k=0;k<=n;k++)mtDisque(a.x+(m.x-a.x)*k/n,a.y+(m.y-a.y)*k/n);
    }
  };
  // la fraise centrée en (x, y) ne touche-t-elle plus rien ? (mailles franchement sous elle : rayon − une demi-maille,
  // soit 0,2 mm au plus — le seuil du contrôle « rapide dans la matière » de la simulation)
  const mtLibre=function(x,y){
    if(!Mt)return true;
    const rl=r-0.5*g;if(!(rl>0))return true;
    const n=Math.ceil(rl/g)+1,ci=Math.floor((x-G.X0)/g),cj=Math.floor((y-G.Y0)/g),r2=rl*rl;
    for(let j=Math.max(0,cj-n);j<=Math.min(ny-1,cj+n);j++){const dy=G.Y0+(j+0.5)*g-y,h=r2-dy*dy;if(h<0)continue;const s=Math.sqrt(h);
      const i0=Math.max(0,Math.ceil((x-s-G.X0)/g-0.5)),i1=Math.min(nx-1,Math.floor((x+s-G.X0)/g-0.5));
      for(let i=i0;i<=i1;i++)if(Mt[j*nx+i])return false;}
    return true;
  };
  // part du trajet droit a → b faite sans rien toucher, depuis a (1 = tout le trajet)
  const mtLibreJusqua=function(ax,ay,bx,by){
    const L=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(L/g));
    for(let k=0;k<=n;k++){if(!mtLibre(ax+(bx-ax)*k/n,ay+(by-ay)*k/n))return Math.max(0,(k-1)/n);}
    return 1;
  };
  const push=function(m){m.x=rnd(m.x);m.y=rnd(m.y);m.z=rnd(m.z);
    if(cur&&!m.arc&&cur.r===m.r&&!!cur.ent===!!m.ent&&cur.x===m.x&&cur.y===m.y&&cur.z===m.z)return;
    if(Mt&&cur&&!m.r&&Math.abs(m.z-zMt)<1e-6&&Math.abs(cur.z-zMt)<1e-6)mtTaille(cur,m);
    if(fiCur&&!m.r)m.fi=1;
    moves.push(m);cur=m;};
  let fiCur=0; // V1.35.11 : mouvements de la finition faite à part (arrêt optionnel M1 avant, dans le programme)
  const centers=[],cKey=new Set();
  const addCenter=function(x,y,ex){const k=Math.round(x*1e4)+','+Math.round(y*1e4);if(cKey.has(k))return;cKey.add(k);centers.push(ex?{x:x,y:y,ex:1}:{x:x,y:y});};
  const horsBrut=function(x,y){ // distance d'un point hors de la grille au brut (0 : on ne sait pas, matière)
    if(rest||!sb)return 0;
    const dx=Math.max(+sb.x0-x,0,x-+sb.x1),dy=Math.max(+sb.y0-y,0,y-+sb.y1);return Math.hypot(dx,dy);};
  const cell=function(x,y){const i=Math.floor((x-G.X0)/g),j=Math.floor((y-G.Y0)/g);return (i<0||j<0||i>=nx||j>=ny)?-1:j*nx+i;};
  const bil=function(F,x,y){ // interpolation bilinéaire d'un champ de la grille
    const u=(x-G.X0)/g-0.5,v=(y-G.Y0)/g-0.5,i=Math.floor(u),j=Math.floor(v);
    if(i<0||j<0||i>=nx-1||j>=ny-1)return -1e9;
    const a=u-i,b=v-j,k=j*nx+i;
    return F[k]*(1-a)*(1-b)+F[k+1]*a*(1-b)+F[k+nx]*(1-a)*b+F[k+nx+1]*a*b;
  };
  let etroit=0;
  for(let pi=0;pi<phases.length;pi++){
    const ph=phases[pi],z=ph.z,li=ph.rough?pi:-1;
    fiCur=(!ph.rough&&!finSeul)?1:0;
    const zm=(!ph.rough||li===0)?Math.max(brutTop,ztop):levels[li-1]; // dessus de la matière de cette passe
    const zApp=Math.min(secu,Math.max(z,zm)+1);
    // --- la pièce à ce niveau : section exacte (noyau), sinon section du maillage ; + îlot à protéger
    const zs=z+0.005;
    let prims=null,exact=false;
    if(shapes){prims=faoPiPrimsOcct(shapes,o.frame,zs);exact=!!prims;}
    if(!prims){let segs=[];try{segs=(typeof faoSliceZCached==='function'?faoSliceZCached:faoSliceZ)(mesh,zs)||[];}catch(e){segs=[];}
      let loops=[];try{loops=faoChainsClosed(segs);}catch(e){loops=[];}
      prims=faoPiPrimsFromLoops(loops);}
    if(exact)diag.exact++;
    if(islP)prims=prims.concat(islP);
    const M=faoPiPrimsMask(prims,G);
    for(let k=0;k<N;k++)if(H[k]>z+1e-4)M[k]=1;
    const I=faoPiIndex(faoPiPrimsVus(prims,M,G),Math.max(1,R));
    const eM=faoPiEdt(M,nx,ny,1);
    // --- matière à enlever (brut) : brut restant, sinon boîte du brut, sinon partout
    const St=new Uint8Array(N);
    for(let j=0;j<ny;j++){const y=G.Y0+(j+0.5)*g;for(let i=0;i<nx;i++){const k=j*nx+i,x=G.X0+(i+0.5)*g;
      if(rest)St[k]=(M[k]||rest.raw(x,y)>z+rest.ign)?1:0;
      else if(sb)St[k]=(x>+sb.x0-0.5*g&&x<+sb.x1+0.5*g&&y>+sb.y0-0.5*g&&y<+sb.y1+0.5*g)?1:0;
      else St[k]=1;}}
    // finition à part : ce que les boucles ont déjà vidé à ce niveau n'est plus de la matière. Une boucle de
    // rayon ρ tient là où il reste ρ de place à la fraise des boucles ; elle vide jusqu'à ρ + rayon de fraise.
    let Tf=null,eQv=null,limK=-1;
    if(!ph.rough){
      const rhoE0=Math.max(ebW,0.06*ebD),RzE=side==='in'?ebR+extra:(side==='center'?extra:extra-ebR);
      const Q=new Uint8Array(N);let nQ=0;
      for(let k=0;k<N;k++){const dm=M[k]?-1:(eM[k]-0.5)*g;if(Math.min(dm-ebR-ebRad-fin,dZ[k]-RzE)>=rhoE0){Q[k]=1;nQ++;}}
      Tf=new Uint8Array(N);
      if(nQ){const eQ=faoPiEdt(Q,nx,ny,1),lim=rhoE0+ebR-0.5*g;
        for(let k=0;k<N;k++)if(St[k]&&!M[k]&&(eQ[k]-0.5)*g<=lim){St[k]=0;Tf[k]=1;}
        // centres où la fraise de finition ne touche que du vidé : ceux des boucles, élargis de l'écart des rayons
        eQv=eQ;limK=rhoE0+ebR-r-0.5*g;}
    }
    const eS=faoPiEdt(St,nx,ny,1);
    Mt=St.slice();zMt=rnd(z);mtX=1e9;mtY=1e9; // V1.35.1 : matière réelle de ce niveau (voir push)
    // --- centres admis : A (zone, à « fin » des parois) + E (dehors, dans le vide : déplacements seulement)
    const A=new Uint8Array(N),E=new Uint8Array(N),ZB=new Uint8Array(N),pm=new Float32Array(N);
    let nA=0;
    for(let k=0;k<N;k++){
      const dm=M[k]?-1:(eM[k]-0.5)*g;
      pm[k]=dm-R-fin; // marge aux parois de la pièce (grille)
      if(pm[k]>=0&&dZ[k]-Rz>=0){A[k]=1;nA++;}
    }
    if(!nA){diag.noRoom++;yield moves;continue;}
    // Hors de la zone, un centre est admis là où la fraise ne touche QUE de la matière que la zone fait
    // enlever de toute façon (ou rien : le vide) — c'est par là qu'elle entre depuis l'extérieur du brut.
    {const eA=faoPiEdt(A,nx,ny,1),bad=new Uint8Array(N);let nBad=0;
      // (la pellicule laissée exprès sur les parois — « fin » + surépaisseur — n'interdit rien : sinon, au
      //  bout d'une rainure qui débouche, les boucles rétrécissaient et le bout était repris par dehors)
      const pel=(R-r)+fin+1.5*g;
      for(let k=0;k<N;k++)if(St[k]&&!M[k]&&(eA[k]-0.5)*g>r-0.5*g&&(eM[k]-0.5)*g>pel){bad[k]=1;nBad++;}
      const eB=nBad?faoPiEdt(bad,nx,ny,1):null;
      for(let k=0;k<N;k++){
        if(A[k])continue;
        if(pm[k]>=0&&dZ[k]>=-(Math.max(0,-Rz)+ext)&&(!eB||(eB[k]-0.5)*g>=r+g)){A[k]=1;E[k]=1;}
        else if(dZ[k]-Rz<0)ZB[k]=1;
      }}
    const eZB=faoPiEdt(ZB,nx,ny,1);
    const aE=new Float32Array(N),rhoG=new Float32Array(N);
    let rhoTop=0;
    for(let k=0;k<N;k++){aE[k]=eZB[k]>=1e8?1e6:(eZB[k]-0.5)*g-0.5*g;rhoG[k]=A[k]?Math.min(pm[k],aE[k]):-1;
      if(A[k]&&!E[k]&&rhoG[k]>rhoTop)rhoTop=rhoG[k];}
    if(rhoTop<0.2*D)etroit=1; // fraise > ~70 % de la largeur de la rainure la plus large
    // marge EXACTE d'un centre d'outil (≥ 0 = admis ; c'est le plus grand rayon de boucle en ce point)
    const partF=function(x,y){
      const k=cell(x,y);if(k<0||M[k])return -1;
      const m=faoPiNear(I,x,y,Math.min(R+fin+Rb+2,(eM[k]-0.5)*g+3*g));
      return Math.min(m.d-R,(eM[k]-0.5)*g-R+0.75*g)-fin;
    };
    const rhoAt=function(x,y){
      const k=cell(x,y);if(k<0)return -1;
      const p=partF(x,y);if(p<0)return p;
      const zn=faoPiNear(zoneI,x,y,Math.min(Math.abs(Rz)+R+Rb+2,Math.abs(dZ[k])+3*g));
      const fz=zn.id<0?(dZ[k]-Rz):((faoPointInPoly(x,y,loop)?1:-1)*zn.d-Rz);
      return Math.min(p,Math.max(fz,bil(aE,x,y)-g));
    };
    // --- ce qui est déjà vidé (centres où la fraise ne touche plus de matière)
    const K=new Uint8Array(N);let nK=0,nU=0;
    for(let k=0;k<N;k++){if(!A[k])continue;if((eS[k]-0.5)*g>=r+g||(eQv&&limK>=0&&(eQv[k]-0.5)*g<=limK)){K[k]=1;nK++;}else nU++;}
    if(rest)diag.restAir=(diag.restAir||0)+Math.round((nK)*g*g);
    const stampDisc=function(cx,cy,rho){ // -> nombre de mailles nouvelles
      const rr=rho+0.3*g,n=Math.ceil(rr/g)+1,ci=Math.floor((cx-G.X0)/g),cj=Math.floor((cy-G.Y0)/g);let nb=0;
      for(let j=Math.max(0,cj-n);j<=Math.min(ny-1,cj+n);j++){const y=G.Y0+(j+0.5)*g-cy,h=rr*rr-y*y;if(h<0)continue;const s=Math.sqrt(h);
        const i0=Math.max(0,Math.ceil((cx-s-G.X0)/g-0.5)),i1=Math.min(nx-1,Math.floor((cx+s-G.X0)/g-0.5));
        for(let i=i0;i<=i1;i++){const k=j*nx+i;if(A[k]&&!K[k]){K[k]=1;nb++;}}}
      return nb;
    };
    let pend=null; // dernière passe en fond de cuve {x,y,rho,tx,ty,lam} : la calotte devant elle reste à vider
    const newIn=function(cx,cy,rho){ // mailles encore à vider dans le disque
      const rr=rho-0.2*g;if(rr<=0)return 0;
      const n=Math.ceil(rr/g)+1,ci=Math.floor((cx-G.X0)/g),cj=Math.floor((cy-G.Y0)/g);let nb=0;
      for(let j=Math.max(0,cj-n);j<=Math.min(ny-1,cj+n);j++){const y=G.Y0+(j+0.5)*g-cy,h=rr*rr-y*y;if(h<0)continue;const s=Math.sqrt(h);
        const i0=Math.max(0,Math.ceil((cx-s-G.X0)/g-0.5)),i1=Math.min(nx-1,Math.floor((cx+s-G.X0)/g-0.5));
        for(let i=i0;i<=i1;i++){const k=j*nx+i;if(A[k]&&!K[k]&&!(pend&&Math.hypot(G.X0+(i+0.5)*g-pend.x,G.Y0+(j+0.5)*g-pend.y)<=pend.rho+0.3*g))nb++;}}
      return nb;
    };
    const kAt=function(x,y){const k=cell(x,y);return k>=0&&K[k]===1;};
    const segK=function(ax,ay,bx,by){ // trajet à plat : tout dans le vidé, jamais plus près de la pièce que la fraise
      const L=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(L/(0.5*g)));
      for(let s=0;s<=n;s++){const x=ax+(bx-ax)*s/n,y=ay+(by-ay)*s/n;if(!kAt(x,y))return false;}
      const n2=Math.max(1,Math.ceil(L/0.25));
      for(let s=0;s<=n2;s++){if(partF(ax+(bx-ax)*s/n2,ay+(by-ay)*s/n2)+fin<-1e-3)return false;}
      return true;
    };
    // chemin le plus court par le vidé (grille), raccourci en droites vérifiées ; null s'il n'y en a pas
    const vis=new Int32Array(N),prv=new Int32Array(N),qu=new Int32Array(N);let visN=0;
    const NDI=[1,-1,0,0,1,1,-1,-1],NDJ=[0,0,1,-1,1,-1,1,-1];
    const nearK=function(x,y){const k0=cell(x,y);if(k0<0)return -1;if(K[k0])return k0;
      const i0=k0%nx,j0=(k0/nx)|0;let best=-1,bd=1/0;
      for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){const i=i0+di,j=j0+dj;if(i<0||j<0||i>=nx||j>=ny)continue;const k=j*nx+i;
        if(K[k]){const d=di*di+dj*dj;if(d<bd){bd=d;best=k;}}}
      return best;};
    const cxy=function(k){return [G.X0+((k%nx)+0.5)*g,G.Y0+(((k/nx)|0)+0.5)*g];};
    const route=function(ax,ay,bx,by){
      if(Math.hypot(bx-ax,by-ay)<1e-6)return [];
      if(segK(ax,ay,bx,by))return [[bx,by]];
      const s=nearK(ax,ay),t=nearK(bx,by);if(s<0||t<0)return null;
      visN++;let h=0,e=0,end=-1;vis[s]=visN;prv[s]=-1;qu[e++]=s;
      while(h<e){const k=qu[h++];if(k===t){end=k;break;}
        const i=k%nx,j=(k/nx)|0;
        for(let q=0;q<8;q++){const di=NDI[q],dj=NDJ[q],ii=i+di,jj=j+dj;
          if(ii<0||jj<0||ii>=nx||jj>=ny)continue;const kk=jj*nx+ii;if(vis[kk]===visN||!K[kk])continue;
          if(q>3&&!(K[j*nx+ii]&&K[jj*nx+i]))continue;
          vis[kk]=visN;prv[kk]=k;qu[e++]=kk;}}
      if(end<0)return null;
      const cells=[];for(let k=end;k>=0;k=prv[k])cells.push(k);cells.reverse();
      const pts=[[ax,ay]].concat(cells.map(cxy),[[bx,by]]),out=[];let i=0;
      while(i<pts.length-1){
        let j=pts.length-1;
        while(j>i+1&&!segK(pts[i][0],pts[i][1],pts[j][0],pts[j][1]))j=i+1+((j-i-1)>>1);
        if(j===i+1&&i>0&&j<pts.length-1&&!segK(pts[i][0],pts[i][1],pts[j][0],pts[j][1]))return null;
        out.push(pts[j]);i=j;
      }
      return out;
    };
    // aller en (bx, by), déjà vidé : à plat par le vidé, sinon remontée, rapide, descente dans le vide
    const vide=C.retour==='coupe'?{tr:1}:(C.retour==='rapide'?{g0:1}:{lk:1}); // retour dans le vide (étiquette lue par l'aperçu et le post)
    const goTo=function(bx,by,premier){
      if(cur&&!cur.r&&Math.abs(cur.z-z)<1e-6){
        const via=route(cur.x,cur.y,bx,by);
        if(via){
          // V1.35.1 : la partie du retour où la fraise toucherait encore de la matière (reste mince compté comme
          // vidé, bord d'une passe) se fait à l'avance de coupe — même trajet, plus de rapide ni de liaison dedans
          let px=cur.x,py=cur.y;
          via.forEach(function(q){
            const t=mtLibreJusqua(px,py,q[0],q[1]);
            if(t>=1-1e-9)push(Object.assign({r:0,x:q[0],y:q[1],z:z},vide));
            else{
              if(t>1e-6)push(Object.assign({r:0,x:px+(q[0]-px)*t,y:py+(q[1]-py)*t,z:z},vide));
              push({r:0,x:q[0],y:q[1],z:z});diag.contact=(diag.contact||0)+1;
            }
            px=q[0];py=q[1];});
          if(via.length)diag.stay++;return;}
      }
      if(cur&&cur.z<secu-1e-9){push({r:1,x:cur.x,y:cur.y,z:secu});diag.lifts++;}
      push({r:1,x:bx,y:by,z:secu});
      push({r:1,x:bx,y:by,z:zApp});
      push({r:0,ent:1,x:bx,y:by,z:z});
      if(premier&&ph.rough)diag.hors++;
    };
    // une boucle : cercle complet de centre (cx, cy), rayon rho, depuis le point arrière B (côté déjà vidé)
    let last=null; // dernière boucle FAITE {x,y,rho} — la suivante part de son point arrière
    /* ---------- passe en « fond de cuve » (Fred, 07/12 : « une succession de 3 rayons, 2 identiques à l'entrée
       et à la sortie et un grand entre les 2 », « de grands cercles qui vont d'un bout à l'autre ») ----------
       Dans le disque (c, ρ) d'une boucle, la fraise ne fait que le devant, aplati : elle longe la paroi, entre
       par un petit rayon, traverse par un grand rayon jusqu'à l'autre paroi, sort par un petit rayon, puis
       revient dans le vidé. lam = flèche / ρ (1 = demi-cercle). La prise est MESURÉE : de chaque point de la
       passe, le vidé doit être à moins d'un pas vers l'arrière ; sinon passe plus ronde, pas plus court (dans
       un virage), ou retour aux cercles après avoir arrondi la dernière passe (roundUp). */
    // (seulement pour les grandes passes : les restes — coins, bandes minces — se font en petites boucles rondes)
    const wX=Math.max(w,+C.pasMaxi||w),wN=Math.min(w,isFinite(+C.pasMini)?+C.pasMini:0.3*w);
    // V1.7.2 (Fred, 08/12 : « grands cercles qui partent d'un coté puis arrivent à l'autre. C'est la forme de l'outil qui
// fait les 2 rayons d'entrée ») : « Grands cercles » = fond de cuve SANS petits rayons — un seul arc de paroi à paroi
    const arcSeul=C.forme==='cercles';
    const cuve=C.forme==='cuve'||arcSeul,LAM0=0.39,rhoCuve=Math.max(rhoMin,Math.min(0.2*D,0.5*Math.min(Rb,rhoTop))),eLead=w+g;
    const cuveGeo=function(cx,cy,rho,tx,ty,lam){
      const sg=ccw?1:-1,sx=-ty*sg,sy=tx*sg; // la passe va de −ρ à +ρ le long de s
      const a=lam*rho,rk=arcSeul?0:0.5*a,Rg=lam>=1-1e-9?rho:((rho-rk)*(rho-rk)+a*a-rk*rk)/(2*(a-rk));
      const W=function(u,v){return [cx+u*tx+v*sx,cy+u*ty+v*sy];};
      const cu=a-Rg,L=Math.max(1e-9,Rg-rk),ju=cu+Rg*(-cu)/L,jv=Rg*(rho-rk)/L;
      return {S1:W(0,-rho),J1:W(ju,-jv),AP:W(a,0),J2:W(ju,jv),S2:W(0,rho),K1:W(0,-(rho-rk)),K2:W(0,rho-rk),CC:W(cu,0),
        L0:W(-eLead,-rho),rk:rk,Rg:Rg,a:a,cu:cu,jv:jv};
    };
    const cuveSamples=function(Gc){ // points de la passe + normale vers l'avant
      const S=[];
      const arc=function(Cn,P0,P1,rad){
        if(Math.hypot(P1[0]-P0[0],P1[1]-P0[1])<1e-4||rad<1e-6)return;
        let a0=Math.atan2(P0[1]-Cn[1],P0[0]-Cn[0]),a1=Math.atan2(P1[1]-Cn[1],P1[0]-Cn[0]);
        if(ccw){while(a1<a0-1e-9)a1+=2*Math.PI;}else{while(a1>a0+1e-9)a1-=2*Math.PI;}
        const n=Math.max(1,Math.ceil(Math.abs(a1-a0)*rad/(0.4*g)));
        for(let q=0;q<=n;q++){const a=a0+(a1-a0)*q/n,c=Math.cos(a),s=Math.sin(a);S.push([Cn[0]+rad*c,Cn[1]+rad*s,c,s]);}
      };
      arc(Gc.K1,Gc.S1,Gc.J1,Gc.rk);arc(Gc.CC,Gc.J1,Gc.J2,Gc.Rg);arc(Gc.K2,Gc.J2,Gc.S2,Gc.rk);
      return S;
    };
    const cuveBite=function(S){ // -> prise de chaque point (distance au vidé, vers l'arrière), null si l'une dépasse le pas
      const dep=new Float32Array(S.length);
      for(let q=0;q<S.length;q++){const p=S[q];let f=-1;
        for(let s=0;s<=wX+0.3*g+1e-9;s+=0.4*g){const k=cell(p[0]-s*p[2],p[1]-s*p[3]);if(k<0||K[k]===1||(s>0&&!A[k])){f=s;break;}} // (0,3 maille : la carte est en mailles)
        // (centre interdit derrière : la paroi — quand la zone s'élargit, la passe s'élargit avec elle d'un coup)
        if(f<0)return null;dep[q]=f;}
      return dep;
    };
    const cuveTry=function(cx,cy,rho,tx,ty){
      if(!(rho>=rhoCuve))return null;
      // boucle encore loin de sa taille (elle grossit après l'hélice) : cercles ; si elle ne grossit plus que de
      // quelques dixièmes (la place s'élargit un peu), elle reste aplatie — la prise est mesurée de toute façon
      if(rho<0.75*Math.min(Rb,rhoAt(cx,cy)))return null;
      // accostage : derrière le départ, le long de la paroi ; après des cercles (bord vidé arrondi), un peu en dedans
      const sg=ccw?1:-1,sx=-ty*sg,sy=tx*sg;let L0=null;
      for(let m=0;m<=w+1e-9&&!L0;m+=0.5*w){const x=cx-eLead*tx-(rho-m)*sx,y=cy-eLead*ty-(rho-m)*sy;if(kAt(x,y)&&rhoAt(x,y)>=0)L0=[x,y];}
      if(!L0)return null;
      for(let q=0;q<5;q++){const lam=LAM0+(1-LAM0)*q/5,Gc=cuveGeo(cx,cy,rho,tx,ty,lam),S=cuveSamples(Gc),dep=cuveBite(S);
        if(dep){Gc.L0=L0;return {G:Gc,S:S,dep:dep,lam:lam};}}
      return null;
    };
    // Passe posée d'emblée à pleine largeur (sans boucles qui grossissent avant elle) : tout ce qui est à plus
    // d'un pas derrière elle, dans son disque, doit déjà être vidé.
    // profil de la passe : avance U(v) de la courbe à la distance |v| de l'axe (v ≤ ρ)
    const cuveU=function(Gc,rho,av){
      return av<=Gc.jv?Gc.cu+Math.sqrt(Math.max(0,Gc.Rg*Gc.Rg-av*av)):Math.sqrt(Math.max(0,Gc.rk*Gc.rk-(av-(rho-Gc.rk))*(av-(rho-Gc.rk))));
    };
    // ce qu'une passe faite vide : la bande d'un pas derrière la courbe (la prise ≤ pas est vérifiée avant ; plus
    // loin derrière, ce qui n'était pas vidé ne l'est pas davantage — un coin jamais visité, par exemple)
    const cuveStamp=function(cx,cy,rho,tx,ty,Gc,essai){ // -> mailles nouvellement vidées (essai : compter seulement)
      let nb=0;
      const sg=ccw?1:-1,sx=-ty*sg,sy=tx*sg,rr=rho+0.3*g,n=Math.ceil(rr/g)+1,ci=Math.floor((cx-G.X0)/g),cj=Math.floor((cy-G.Y0)/g);
      for(let j=Math.max(0,cj-n);j<=Math.min(ny-1,cj+n);j++)for(let i=Math.max(0,ci-n);i<=Math.min(nx-1,ci+n);i++){
        const k=j*nx+i;if(K[k]||!A[k])continue;
        const dx=G.X0+(i+0.5)*g-cx,dy=G.Y0+(j+0.5)*g-cy;if(dx*dx+dy*dy>rr*rr)continue;
        const u=dx*tx+dy*ty,av=Math.min(rho,Math.abs(dx*sx+dy*sy));
        const U=cuveU(Gc,rho,av);if(u<=U+0.3*g&&u>=U-wX-g){nb++;if(!essai)K[k]=1;}}
      return nb;
    };
    const cuveBack=function(cx,cy,rho,tx,ty,Gc){
      const sg=ccw?1:-1,sx=-ty*sg,sy=tx*sg,rr=rho-0.3*g,n=Math.ceil(rr/g)+1,ci=Math.floor((cx-G.X0)/g),cj=Math.floor((cy-G.Y0)/g);
      for(let j=Math.max(0,cj-n);j<=Math.min(ny-1,cj+n);j++)for(let i=Math.max(0,ci-n);i<=Math.min(nx-1,ci+n);i++){
        const k=j*nx+i;if(K[k]||!A[k])continue;
        const dx=G.X0+(i+0.5)*g-cx,dy=G.Y0+(j+0.5)*g-cy;if(dx*dx+dy*dy>rr*rr)continue;
        const u=dx*tx+dy*ty,av=Math.abs(dx*sx+dy*sy);
        const U=cuveU(Gc,rho,Math.min(rho,av));
        if(u<U-w-g)return false;}
      return true;
    };
    const cuveDo=function(T,cx,cy,rho,tx,ty,force){
      const Gc=T.G,S=T.S,dep=T.dep;let air=!force;
      if(air)for(let q=0;q<dep.length;q++)if(dep[q]>0.2*g){air=false;break;}
      // une passe qui ne vide aucune maille nouvelle est inutile (sinon un trait peut tourner sur place)
      if(!air&&cuveStamp(cx,cy,rho,tx,ty,Gc,true)<2)air=true;
      // V1.6.36 : passe entièrement hors du brut (fraise qui arrive de l'extérieur) : rien à couper, on avance
      // (V1.6.36, Fred, 07/12 : « si la zone est plus grande que prévue, pas la peine d'usiner dans le vide » : hors de
      //  la grille, la distance se mesure à la boîte du brut — elle comptait comme de la matière, 55 mm de passes dans l'air)
      if(!air&&!force){let touche=false;for(let q=0;q<S.length&&!touche;q+=2){const k=cell(S[q][0],S[q][1]);if(k<0?horsBrut(S[q][0],S[q][1])<r+0.5*g:(eS[k]-0.5)*g<r+0.5*g)touche=true;}
        if(!touche){air=true;cuveStamp(cx,cy,rho,tx,ty,Gc);}}
      pend={x:cx,y:cy,rho:rho,tx:tx,ty:ty,lam:T.lam,L0:Gc.L0};
      if(air)return; // toute la passe est dans le vidé : rien à faire, on avance
      goTo(Gc.L0[0],Gc.L0[1],!cur);
      push({r:0,x:Gc.S1[0],y:Gc.S1[1],z:z});
      let px=rnd(Gc.S1[0]),py=rnd(Gc.S1[1]);
      const arcTo=function(P,Cn){const x=rnd(P[0]),y=rnd(P[1]);if(Math.hypot(x-px,y-py)<2e-4)return;
        push({r:0,x:x,y:y,z:z,arc:{i:rnd(Cn[0]-px),j:rnd(Cn[1]-py),cw:!ccw,troch:true}});px=x;py=y;};
      arcTo(Gc.J1,Gc.K1);arcTo(Gc.AP,Gc.CC);arcTo(Gc.J2,Gc.CC);arcTo(Gc.S2,Gc.K2);
      cuveStamp(cx,cy,rho,tx,ty,Gc);
      diag.loops++;diag.cuves=(diag.cuves||0)+1;diag.pasMax=w;
      last={x:cx,y:cy,rho:rho};
    };
    // la dernière passe aplatie est arrondie jusqu'au demi-cercle : son disque est alors vidé, comme après un cercle
    const roundUp=function(){
      // au bord du brut, la calotte devant la dernière passe peut n'être que du vide : on ne l'arrondit pas
      // (newIn compte la calotte en attente comme vidée : on la retire le temps de regarder)
      if(pend){airUpdate();cuveDroit();airUpdate();}
      if(pend){const p=pend;pend=null;
        if(newIn(p.x,p.y,p.rho)===0){stampDisc(p.x,p.y,p.rho);return;}
        pend=p;}
      let guard=0;
      while(pend&&guard++<4000){
        const p=pend;
        if(p.lam>=1-1e-6){pend=null;break;} // (chaque passe a marqué ce qu'elle a vidé)
        const lam=Math.min(1,p.lam+Math.max(0.01,(w-0.3*g)/p.rho));
        const Gc=cuveGeo(p.x,p.y,p.rho,p.tx,p.ty,lam),S=cuveSamples(Gc);
        Gc.L0=p.L0; // même accostage que la passe aplatie (il est dans le vidé)
        const dep=cuveBite(S);
        if(!dep){pend=null;break;} // trop de prise pour arrondir : on laisse, les boucles suivantes le prendront
        cuveDo({G:Gc,S:S,dep:dep,lam:lam},p.x,p.y,p.rho,p.tx,p.ty,false);
      }
      pend=null;
    };
    // de la dernière passe à la boucle demandée : d'un coup si la prise le permet, sinon par fractions (virage)
    const cuveTo=function(cx,cy,rho,tx,ty){
      for(let guard=0;guard<40;guard++){
        if(pend&&Math.hypot(cx-pend.x,cy-pend.y)<0.05*w&&pend.tx*tx+pend.ty*ty>0.9995&&Math.abs(pend.rho-rho)<0.05*w)return true;
        const fr=pend?[1,0.5,0.25,0.125]:[1];let ok=false;
        for(let q=0;q<fr.length&&!ok;q++){const f=fr[q];
          let x=cx,y=cy,rh=rho,ux=tx,uy=ty;
          if(f<1){x=pend.x+(cx-pend.x)*f;y=pend.y+(cy-pend.y)*f;ux=pend.tx+(tx-pend.tx)*f;uy=pend.ty+(ty-pend.ty)*f;
            const l=Math.hypot(ux,uy);if(l<1e-6)break;ux/=l;uy/=l;
            rh=Math.min(pend.rho+(rho-pend.rho)*f,rhoAt(x,y));}
          const T=cuveTry(x,y,rh,ux,uy);
          if(T){cuveDo(T,x,y,rh,ux,uy,false);ok=true;if(f===1)return true;}
        }
        if(!ok)return false;
      }
      return false;
    };
    // Fond de cuve : tout droit tant que la passe aplatie a de la matière devant elle (au bord du brut, le disque
    // de la boucle est surtout dans le vide : il ne compte pas). Quand elle ne coupe plus rien, ce qui restait
    // devant elle est du vide : rien à arrondir. -> nombre de passes faites
    // Cap de la passe suivante : tout droit, ou tourné pour rester au milieu de la rainure (regard un demi-rayon
    // devant). Tourner de θ fait avancer le côté extérieur de st + ρθ (≤ prise maxi) et le côté intérieur de
    // st − ρθ (≥ prise mini) : un virage serré se prend sur plusieurs passes. Seulement entre deux parois (passe
    // bornée par la place) : au large d'une poche, les passes restent parallèles.
    // -> caps possibles, le meilleur d'abord ; la prise réelle est mesurée ensuite (cuveTry), et un côté intérieur
    // déjà vidé (ou dans le vide) n'a pas de prise mini à tenir : à l'entrée par l'extérieur, la passe se met tout
    // de suite en travers de la rainure
    // direction de l'axe d'une rainure en (x, y) : celle où la place reste la plus grande devant et derrière
    const axeDir=function(x,y,tx,ty,rho){
      const L=Math.max(3*w,rho);let bs=-1e9,bx=tx,by=ty;
      for(let a=-60;a<=60;a+=3){const t=a*Math.PI/180,c=Math.cos(t),s=Math.sin(t),dx=tx*c-ty*s,dy=tx*s+ty*c;
        const v=Math.min(Rb,rhoAt(x+dx*L,y+dy*L))+Math.min(Rb,rhoAt(x-dx*L,y-dy*L))-1e-3*Math.abs(a);
        if(v>bs){bs=v;bx=dx;by=dy;}}
      return [bx,by];
    };
    const cuveCaps=function(p){
      const st0=w-0.5*g,NT=12,thM=0.6,la=Math.max(2*w,0.5*p.rho),sg=ccw?1:-1,out=[];
      let droit=null;
      // V1.6.36 (Fred, 07/12 : « les passes doivent aller de chaque côté ») : le centre se décale aussi de côté
      // (δ) pour rester au milieu de la rainure — une passe décentrée, symétrique, n'allait pas jusqu'à la paroi
      // d'en face. Le côté vers lequel elle se décale mord de δ en plus (prise maxi), l'autre de δ en moins (mini).
      const DL=[0,0.25,-0.25,0.5,-0.5,0.75,-0.75,1,-1];
      for(let q=0;q<=2*NT;q++){const qq=q<=NT?q:NT-q; // 0, 1…NT, −1…−NT
        const th=thM*qq/NT,c=Math.cos(th),s=Math.sin(th),ux=p.tx*c-p.ty*s,uy=p.tx*s+p.ty*c,nx0=-uy,ny0=ux;
        for(let di=0;di<DL.length;di++){const dl=DL[di]*(wX-wN)*0.5,at=Math.abs(th)*p.rho,dd=Math.abs(dl);
          const st=Math.max(0.25*w,Math.min(st0,wX-0.5*g-at-dd));
          const x=p.x+ux*st+nx0*dl,y=p.y+uy*st+ny0*dl,ra=rhoAt(x,y);
          const c0={x:x,y:y,ux:ux,uy:uy,rho:Math.min(Rb,ra,p.rho+0.5*w),qq:qq};
          if(qq||dl){ // côté qui avance le moins : au moins la prise mini s'il touche de la matière
            // (rotation +θ : le côté gauche est dedans ; décalage δ > 0 vers la gauche : le côté droit recule)
            const gch=st-(th>0?at:-at)+dl,drt=st+(th>0?at:-at)-dl,lo=Math.min(gch,drt),si=gch<drt?1:-1;
            const ex=x+si*nx0*c0.rho,ey=y+si*ny0*c0.rho;
            if(lo<wN-1e-9&&!kAt(ex,ey)){const ke=cell(ex,ey);if(ke<0||(eS[ke]-0.5)*g<=r+0.5*g)continue;}} // (hors du brut : rien à tenir)
          c0.sc=Math.min(Rb,ra)+Math.min(Rb,rhoAt(x+ux*la,y+uy*la))-1e-3*Math.abs(qq)-1e-3*Math.abs(DL[di]);
          if(!qq&&!dl){droit=c0;if(Math.min(Rb,ra)>=Rb-1e-3)return [c0];} // au large : tout droit
          out.push(c0);}}
      out.sort(function(a,b){return b.sc-a.sc;});
      return out.slice(0,6).concat(droit&&out.indexOf(droit)>=6?[droit]:[]);
    };
    const cuveDroit=function(){
      let nd=0;
      for(let guard=0;cuve&&pend&&guard<4000;guard++){
        const p=pend,Bs=cuveCaps(p);let B=null,T=null;
        for(let q=0;q<Bs.length&&!T;q++){if(!(Bs[q].rho>=rhoCuve))continue;T=cuveTry(Bs[q].x,Bs[q].y,Bs[q].rho,Bs[q].ux,Bs[q].uy);if(T)B=Bs[q];}
        if(!T)break;
        const x=B.x,y=B.y,rho=B.rho,ux=B.ux,uy=B.uy;
        // dans le vide : la passe ne touche que du déjà vidé, ou plus aucun brut (au-delà de son bord)
        let air=true;for(let q=0;q<T.dep.length&&air;q++){if(T.dep[q]<=0.2*g)continue;
          const k=cell(T.S[q][0],T.S[q][1]);if(k>=0&&(eS[k]-0.5)*g<r+0.5*g)air=false;}
        if(air){cuveStamp(p.x,p.y,p.rho,p.tx,p.ty,cuveGeo(p.x,p.y,p.rho,p.tx,p.ty,1));pend=null;break;}
        cuveDo(T,x,y,rho,ux,uy,false);nd++;
      }
      return nd;
    };
    const emitLoop=function(cx,cy,rho,tx,ty,direct){
      if(cuve&&cuveTo(cx,cy,rho,tx,ty))return true;
      if(cuve&&pend){ // la ligne guide tourne (bord du brut, bout de la zone) : d'abord tout droit
        const nd=cuveDroit();
        if(!pend){airUpdate();if(newIn(cx,cy,rho)===0)return nd>0;} // plus rien devant : la boucle demandée est inutile
        else if(nd&&cuveTo(cx,cy,rho,tx,ty))return true;
      }
      if(pend){ // retour aux cercles : la calotte d'abord, et la boucle reste à un pas de ce qui est vidé
        roundUp();direct=false;
      }
      if(cuve){ // après des passes aplaties, le disque d'avant n'est pas vidé en entier : prise du cercle MESURÉE
        let ok=false;
        for(;rho>=rhoE;rho-=0.5*w){const n=Math.max(16,Math.ceil(2*Math.PI*rho/(0.4*g)));ok=true;
          for(let q=0;q<n&&ok;q++){const a=q/n*2*Math.PI,ux=Math.cos(a),uy=Math.sin(a),x=cx+rho*ux,y=cy+rho*uy;let f=false;
            for(let s=0;s<=w+0.3*g+1e-9;s+=0.4*g){if(kAt(x-s*ux,y-s*uy)){f=true;break;}}
            if(!f)ok=false;}
          if(ok)break;}
        if(!ok)return false;
      }
      const Bx=cx-rho*tx,By=cy-rho*ty;
      if(direct&&cur&&!cur.r&&Math.abs(cur.z-z)<1e-6)push({r:0,x:Bx,y:By,z:z});
      else{
        // on rejoint le cercle par l'intérieur de la boucle (toujours vidé à « pas » près)
        const ix=cx-Math.max(0,rho-w)*tx,iy=cy-Math.max(0,rho-w)*ty;
        const bK=kAt(Bx,By);
        if(!bK&&!kAt(ix,iy))return false; // ni le cercle ni l'intérieur ne sont vidés : pas de boucle ici
        goTo(bK?Bx:ix,bK?By:iy,!cur);
        push({r:0,x:Bx,y:By,z:z});
      }
      const a0=Math.atan2(By-cy,Bx-cx),sg=ccw?1:-1;
      let px=rnd(Bx),py=rnd(By);
      for(let q=1;q<=4;q++){const a=a0+sg*q*Math.PI/2;
        const x=q===4?rnd(Bx):rnd(cx+rho*Math.cos(a)),y=q===4?rnd(By):rnd(cy+rho*Math.sin(a));
        push({r:0,x:x,y:y,z:z,arc:{i:rnd(cx-px),j:rnd(cy-py),cw:!ccw,troch:true}});px=x;py=y;}
      stampDisc(cx,cy,rho);diag.loops++;diag.pasMax=w;
      last={x:cx,y:cy,rho:rho};
      return true;
    };
    // un trait de boucles le long d'une polyligne P, depuis un disque déjà vidé (prev : x, y, rho)
    const walk=function(P,prev){
      if(!P.length)return {n:0,prev:prev,tx:1,ty:0,chained:false};
      let seg=0,u=0,px=P[0][0],py=P[0][1],n=0,chained=false,guard=0;
      let tx=1,ty=0;
      for(let q=1;q<P.length;q++){const L=Math.hypot(P[q][0]-P[0][0],P[q][1]-P[0][1]);if(L>1e-6){tx=(P[q][0]-P[0][0])/L;ty=(P[q][1]-P[0][1])/L;break;}}
      for(;;){
        if(guard++>200000)break;
        const d=Math.hypot(px-prev.x,py-prev.y);
        if(d>1e-6){tx=(px-prev.x)/d;ty=(py-prev.y)/d;}
        const lim=rhoAt(px,py),want=Math.min(Rb,lim);
        // V1.6.36 : trait court (entrée d'une rainure par l'extérieur) : la passe se met en travers de la rainure,
        // même si le trait monte dans la pente du vidé (bord du brut en biais)
        let ax=tx,ay=ty;
        if(cuve&&P.length<=3&&want<Rb-1e-3){const a=axeDir(px,py,tx,ty,want);ax=a[0];ay=a[1];}
        // (fond de cuve : la passe s'élargit sur les côtés, prise mesurée — elle suit la zone qui s'élargit,
        //  sinon une bande de quelques dixièmes restait le long des parois et un 2e trait revenait la chercher)
        let rho=Math.min(want,cuve&&pend?Math.max(prev.rho+w-d,prev.rho+0.5*w):prev.rho+w-d);
        let boot=false;
        if(cuve&&!pend&&P.length>1&&rho<want-1e-3&&want>=rhoCuve){ // pleine largeur d'emblée
          const T=cuveTry(px,py,want,ax,ay);
          if(T&&cuveBack(px,py,want,ax,ay,T.G)){const l0=diag.loops;cuveDo(T,px,py,want,ax,ay,false);rho=want;boot=true;if(diag.loops>l0)n++;chained=true;}
        }
        if(!(rho>=rhoE))break;
        let rhoF=rho;
        if(boot){}
        else if(newIn(px,py,rho)>0){if(!emitLoop(px,py,rho,ax,ay,chained))break;n++;chained=true;if(last&&last.x===px&&last.y===py)rhoF=Math.min(rho,last.rho);}
        else chained=false; // déjà vidé : pas de boucle dans le vide, le trait continue
        prev={x:px,y:py,rho:rhoF};
        // avance : un pas ; un demi-pas tant que la boucle peut encore grossir
        let step=(rho<want-0.25*w)?w*0.5:(cuve&&pend?w-0.5*g:w),done=false; // (quelques centièmes de moins : pas entier)
        if(P.length<2){ // sur place (après l'hélice) : la boucle grossit d'un pas à chaque tour
          if(!(rho<want-1e-3))break;continue;}
        while(step>1e-9){
          if(seg>=P.length-1){done=true;break;}
          const ax=P[seg][0],ay=P[seg][1],bx=P[seg+1][0],by=P[seg+1][1],L=Math.hypot(bx-ax,by-ay),left=L*(1-u);
          if(left>step){u+=step/Math.max(L,1e-12);step=0;px=ax+(bx-ax)*u;py=ay+(by-ay)*u;}
          else{step-=left;seg++;u=0;px=bx;py=by;}
        }
        if(done)break;
      }
      return {n:n,prev:prev,tx:tx,ty:ty,chained:chained};
    };
    // suite d'un trait, sans ligne guide : à chaque boucle, le pas qui enlève le plus (en gardant le cap)
    const NDIR=24;
    const avance=function(st){
      airUpdate(); // ce qui ne touche plus que le vide (bord du brut) ne demande pas de boucle
      // Fond de cuve : au bout de la ligne guide, on continue TOUT DROIT tant que la passe aplatie a de la matière
      // devant elle (au bord du brut, le disque de la boucle est surtout dans le vide : il ne compte pas).
      // Quand elle ne coupe plus rien, ce qui restait devant elle est du vide : rien à arrondir.
      const nd=cuveDroit();
      if(nd&&last)st={prev:{x:last.x,y:last.y,rho:last.rho},tx:pend?pend.tx:st.tx,ty:pend?pend.ty:st.ty,chained:true};
      let prev=st.prev,tx=st.tx,ty=st.ty,chained=st.chained,n=0;
      let stall=0;
      for(let guard=0;guard<100000;guard++){
        let best=null,bs=0;
        const grow=rhoAt(prev.x,prev.y)>prev.rho+1e-3||prev.rho<Rb-1e-3;
        for(let q=0;q<NDIR;q++){const a=q*2*Math.PI/NDIR,ux=Math.cos(a),uy=Math.sin(a);
          for(let h=0;h<(grow?2:1);h++){const s=h?w*0.5:w,x=prev.x+ux*s,y=prev.y+uy*s;
            const rho=Math.min(Rb,rhoAt(x,y),prev.rho+w-s);
            if(!(rho>=Math.max(rhoE,0.5*rhoMin)))continue;
            const gain=newIn(x,y,rho);
            if(gain*g*g<0.2*2*rho*s)continue; // moins d'un cinquième d'une vraie prise : pas la peine
            const sc=gain/s*(1+0.35*(ux*tx+uy*ty));
            if(sc>bs){bs=sc;best={x:x,y:y,rho:rho,ux:ux,uy:uy};}}}
        if(!best)break;
        const lAv=diag.loops;
        if(!emitLoop(best.x,best.y,best.rho,best.ux,best.uy,chained))break;
        if(diag.loops===lAv&&++stall>=3)break; // rien de fait trois fois de suite : on s'arrête
        n++;chained=true;tx=best.ux;ty=best.uy;prev={x:best.x,y:best.y,rho:(last&&last.x===best.x&&last.y===best.y)?Math.min(best.rho,last.rho):best.rho};
      }
      roundUp();
      return n+nd;
    };
    // ================= 1. ENTRÉE EN HÉLICE (rien de vidé au départ, ou partie de la zone hors d'atteinte) =================
    const helixAt=function(k0){
      const c=cxy(k0),lim=rhoAt(c[0],c[1]),rh=Math.min(0.45*D,lim-0.02);
      if(!(rh>=0.1*D))return false;
      const z0=zApp,depth=Math.max(0,z0-z),turns=Math.max(1,Math.ceil(depth/C.tour-1e-9)),per=24,sg=ccw?1:-1;
      if(cur&&cur.z<secu-1e-9){push({r:1,x:cur.x,y:cur.y,z:secu});diag.lifts++;}
      push({r:1,x:c[0]+rh,y:c[1],z:secu});
      push({r:1,x:c[0]+rh,y:c[1],z:z0});
      for(let i=1;i<=turns*per+per;i++){const a=sg*i/per*Math.PI*2;
        push({r:0,ent:1,x:c[0]+rh*Math.cos(a),y:c[1]+rh*Math.sin(a),z:i<=turns*per?z0-depth*i/(turns*per):z});}
      addCenter(c[0],c[1],true);diag.helix++;
      stampDisc(c[0],c[1],rh);
      avance(walk([[c[0],c[1]]],{x:c[0],y:c[1],rho:rh}));
      return true;
    };
    const helixPick=function(){ // la plus grande place encore à vider (au plus près du départ choisi, à place égale)
      let best=-1,bv=0;const dp=o.depart&&isFinite(+o.depart.x)&&isFinite(+o.depart.y)?o.depart:null;
      for(let k=0;k<N;k++){if(!A[k]||K[k]||E[k])continue;let v=Math.min(rhoG[k],Rb);if(v<0.1*D+0.05+g)continue;
        if(dp){const c=cxy(k);v-=1e-3*Math.hypot(c[0]-dp.x,c[1]-dp.y);}
        if(v>bv){bv=v;best=k;}}
      return best;
    };
    // ================= 2. TRAITS DE BOUCLES, DE PROCHE EN PROCHE =================
    // Au bord du brut, la matière finit avant la zone des centres : là où la fraise ne toucherait plus que
    // du vide (tout ce qui restait a été emporté par les boucles voisines), le centre compte comme vidé.
    // Sans cela, une rainure qui traverse le brut était reprise par l'autre bout, par des boucles dans l'air.
    let airAt=-1;
    const airUpdate=function(){
      if(airAt===diag.loops+diag.helix)return;airAt=diag.loops+diag.helix;
      // (la pièce et la pellicule laissée exprès le long de ses parois ne sont pas « à enlever » par les boucles :
      //  sans cela, les centres voisins des coins du bout d'une rainure n'étaient jamais vidés, et un 2e trait
      //  repassait toute la rainure à l'envers)
      const eK=faoPiEdt(K,nx,ny,1),Sr=new Uint8Array(N),pel=(R-r)+fin+1.5*g;let nS=0;
      for(let k=0;k<N;k++)if(St[k]&&!M[k]&&(eM[k]-0.5)*g>pel&&(K[k]?-0.5:eK[k]-0.5)*g>r-g){Sr[k]=1;nS++;}
      const eR=nS?faoPiEdt(Sr,nx,ny,1):null;
      for(let k=0;k<N;k++)if(A[k]&&!K[k]&&(!eR||(eR[k]-0.5)*g>=r+g))K[k]=1;
    };
    // Fond de cuve : un reste minuscule (quelques dixièmes, le long d'une paroi là où la zone s'élargit) ne vaut
    // pas un trait de plus — la fraise traversait toute la poche pour une passe (Fred, 07/12 : « cela ne sert à rien »)
    const miettes=function(){
      const eK=faoPiEdt(K,nx,ny,1),lab=new Int32Array(N),pile=[];let id=0;
      for(let k0=0;k0<N;k0++){if(lab[k0]||K[k0]||!A[k0]||E[k0])continue;
        id++;lab[k0]=id;pile.length=0;pile.push(k0);const comp=[];let mince=true;
        while(pile.length){const k=pile.pop();comp.push(k);if((eK[k]-0.5)*g>1.5*g)mince=false;
          const i=k%nx,j=(k/nx)|0;
          for(let d=0;d<4;d++){const ii=i+(d===0?1:d===1?-1:0),jj=j+(d===2?1:d===3?-1:0);if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
            const kk=jj*nx+ii;if(!lab[kk]&&!K[kk]&&A[kk]&&!E[kk]){lab[kk]=id;pile.push(kk);}}}
        if(mince&&comp.length*g*g<6*w*w)comp.forEach(function(k){K[k]=1;});}
    };
    const pass=function(ov){ // -> nombre de boucles faites sur les lignes guides du moment (ov : écart au vidé, en rayons)
      let any=0;for(let k=0;k<N;k++)if(K[k]){any=1;break;}
      if(!any)return 0;
      airUpdate();
      if(cuve)miettes();
      const eK=faoPiEdt(K,nx,ny,1),dK=new Float32Array(N),phi=new Float32Array(N);
      for(let k=0;k<N;k++){dK[k]=K[k]?0:(eK[k]-0.5)*g;
        phi[k]=A[k]?(dK[k]-ov*Math.min(Rb,Math.max(0,rhoG[k]))-1e-6):-1;}
      const iso=faoPiIso(phi,nx,ny,0,G.X0,G.Y0,g);
      // morceaux utiles : là où une vraie boucle tient (assez de place) et touche le vidé
      const runs=[];
      iso.forEach(function(L){
        const n=L.length,ok=new Uint8Array(n);let nOk=0;
        for(let q=0;q<n;q++){const p=L[q],rh=Math.min(Rb,rhoAt(p[0],p[1]));
          if(rh>=rhoMin){const d=bil(dK,p[0],p[1]);if(d>=-1&&d<=rh+g&&d>0.25*g){ok[q]=1;nOk++;}}}
        if(!nOk)return;
        if(nOk===n&&faoPiLen(L,true)>6*Rb){runs.push({P:L.concat([L[0]]),closed:true});return;}
        if(nOk===n){runs.push({P:L.slice(),closed:false});return;}
        let s=0;while(ok[s])s++; // départ sur un point refusé : les morceaux ne chevauchent pas la couture
        let acc=null;
        for(let q=1;q<=n;q++){const k=(s+q)%n;
          if(ok[k]){(acc||(acc=[])).push(L[k]);}
          else if(acc){runs.push({P:acc,closed:false});acc=null;}}
        if(acc)runs.push({P:acc,closed:false});
      });
      let made=0;
      while(runs.length){
        // le morceau le plus proche de la fraise
        const px=cur?cur.x:(o.depart&&isFinite(+o.depart.x)?+o.depart.x:(lx0+lx1)/2),py=cur?cur.y:(o.depart&&isFinite(+o.depart.y)?+o.depart.y:(ly0+ly1)/2);
        let bi=0,bq=0,bd=1/0;
        runs.forEach(function(Rn,ri){const P=Rn.P,st=Rn.closed?Math.max(1,Math.floor(P.length/60)):Math.max(1,P.length-1);
          for(let q=0;q<P.length;q+=st){const d=Math.hypot(P[q][0]-px,P[q][1]-py);if(d<bd){bd=d;bi=ri;bq=q;}}
          if(!Rn.closed){const q=P.length-1,d=Math.hypot(P[q][0]-px,P[q][1]-py);if(d<bd){bd=d;bi=ri;bq=q;}}});
        const Rn=runs.splice(bi,1)[0];let P=Rn.P;
        if(Rn.closed){P=P.slice(0,-1);P=P.slice(bq).concat(P.slice(0,bq));P.push(P[0]);}
        else if(faoPiLen(P,false)<3*Rb){ // morceau court (travers d'une rainure) : un seul point, le plus au large
          let bp=P[0],bv=-1;P.forEach(function(p){const v=rhoAt(p[0],p[1]);if(v>bv){bv=v;bp=p;}});P=[bp];}
        else if(bq>0)P=P.slice().reverse();
        // « trompette » : du vidé le plus proche jusqu'au premier point, les boucles grossissent
        const c=P[0],d0=bil(dK,c[0],c[1]);
        const gx=bil(dK,c[0]+g,c[1])-bil(dK,c[0]-g,c[1]),gy=bil(dK,c[0],c[1]+g)-bil(dK,c[0],c[1]-g),gl=Math.hypot(gx,gy);
        let q0=null;
        if(gl>1e-9)for(let e=0.75*g;e<=3*g+1e-9&&!q0;e+=0.75*g){const x=c[0]-gx/gl*(d0+e),y=c[1]-gy/gl*(d0+e);if(kAt(x,y)&&rhoAt(x,y)>=0)q0=[x,y];}
        if(!q0){ // repli : la maille vidée la plus proche autour
          const k0=cell(c[0],c[1]),W=Math.ceil((d0+3*g)/g);let bk=-1,bb=1/0;
          if(k0>=0){const i0=k0%nx,j0=(k0/nx)|0;
            for(let dj=-W;dj<=W;dj++)for(let di=-W;di<=W;di++){const i=i0+di,j=j0+dj;if(i<0||j<0||i>=nx||j>=ny)continue;const k=j*nx+i;
              if(K[k]){const dd=di*di+dj*dj;if(dd<bb){bb=dd;bk=k;}}}}
          if(bk>=0){const cc=cxy(bk);if(rhoAt(cc[0],cc[1])>=0)q0=cc;}
        }
        if(!q0)continue;
        let P1=[q0].concat(P),p1={x:q0[0],y:q0[1],rho:0};
        if(cuve){
          // V1.6.35 (Fred, 07/12 : « si pas d'entrée en pleine matière, tous les parcours "fond de cuve" sont des
          // fonds de cuve, pas un mix de cercles et de fond de cuve ») : le trait ne part plus du bord du vidé par
          // des boucles qui grossissent. Il part de la dernière boucle faite (son disque est vidé : pleine largeur
          // tout de suite), sinon d'un point reculé dans le vide, où une passe aplatie tient en entier.
          let fait=false;
          if(last&&last.rho>=rhoCuve&&Math.hypot(last.x-c[0],last.y-c[1])<=4*Rb+2){
            const L=Math.hypot(c[0]-last.x,c[1]-last.y),ns=Math.max(1,Math.ceil(L/g));let ok=true;
            for(let s=0;s<=ns&&ok;s++)if(rhoAt(last.x+(c[0]-last.x)*s/ns,last.y+(c[1]-last.y)*s/ns)<rhoMin)ok=false;
            if(ok&&L>1e-6){P1=[[last.x,last.y]].concat(P);p1={x:last.x,y:last.y,rho:last.rho};fait=true;}
          }
          if(!fait){
            let ux=c[0]-q0[0],uy=c[1]-q0[1];const ul=Math.hypot(ux,uy);
            if(ul>1e-6){ux/=ul;uy/=ul;
              let rf=Math.min(Rb,Math.max(rhoAt(q0[0],q0[1]),rhoAt(c[0],c[1])));
              for(let it=0;it<3;it++){const bx=q0[0]-ux*(LAM0*rf+w+g),by=q0[1]-uy*(LAM0*rf+w+g),rb2=Math.min(Rb,rhoAt(bx,by));
                if(kAt(bx,by)&&rb2>=rhoCuve){if(Math.abs(rb2-rf)<0.05||it===2){P1=[[bx,by]].concat(P1);p1={x:bx,y:by,rho:0};break;}rf=rb2;}
                else break;}
            }
          }
        }
        if(cuve&&made)miettes(); // (les miettes laissées par le trait d'avant)
        const l0=diag.loops;
        const st=walk(P1,p1);
        if(!Rn.closed)avance(st); // au bout d'un morceau ouvert : on continue tant que ça enlève
        roundUp();
        const nb=diag.loops-l0; // passes réellement faites (une passe dans le vidé ne compte pas : pas de boucle sans fin)
        if(nb){made+=nb;diag.runs++;}
      }
      return made;
    };
    let tours=0;
    for(let essai=0;ph.rough&&essai<60;essai++){
      let any=0;for(let k=0;k<N;k++)if(K[k]){any=1;break;}
      if(any){
        for(;tours<2000;tours++){
          // lignes guides à 0,9 rayon du vidé ; s'il ne reste que des bandes minces, de plus en plus près
          if(!(pass(0.9)||pass(0.5)||pass(0.2)||pass(0.03)))break;
          // V1.35.1 : arrêt par la limite de temps noté (diag.temps) — la fiche l'annonce : le parcours peut être
          // incomplet, et il dépend alors de la vitesse du poste (avant : arrêt en silence)
          if(faoTrHorloge()-h0>120000){diag.temps=1;break;}}
      }
      const k0=helixPick();
      if(k0<0||!helixAt(k0))break;
    }
    // ================= 3. FINITION DES PAROIS : un tour à la cote, à pleine profondeur =================
    // delta : écart du tour à la cote (0 = tour à la cote ; plusieurs tours : le premier au large)
    const tourParois=function(delta){
      const Rt=R+delta;
      const eK=faoPiEdt(K,nx,ny,1);
      const hw=new Float32Array(N);
      for(let k=0;k<N;k++)hw[k]=M[k]?-1:((eM[k]-0.5)*g-Rt);
      const iso=faoPiIso(hw,nx,ny,0,G.X0,G.Y0,g);
      // (fraise de finition plus petite que celle des boucles : elle va chercher les coins que l'autre a arrondis)
      const reach=fin+Math.max(0.25*D,rhoMin)+2*g+(ebR>r?0.45*(ebR-r):0);
      const fins=[];
      iso.forEach(function(L0){
        // matière à gauche le long de la ligne ; avalant = matière à droite : ligne retournée
        const L=ccw?L0.slice().reverse():L0.slice();
        const n=L.length,Q=new Array(n),ok=new Uint8Array(n);let nOk=0;
        for(let q=0;q<n;q++){
          const p=L[q];let x=p[0],y=p[1],bon=false;
          // recalé à R de la paroi la plus proche ; dans un coin rentrant, repoussé tour à tour des deux parois
          for(let it=0;it<6;it++){const m=faoPiNear(I,x,y,Rt+2);
            if(m.id<0){bon=it>0;break;}
            const dx=x-m.qx,dy=y-m.qy,dl=Math.hypot(dx,dy);
            if(it>0&&dl>=Rt-2e-4){bon=true;break;}
            if(!(dl>1e-6)||Math.abs(dl-Rt)>2.5*g)break;
            x=m.qx+dx/dl*Rt;y=m.qy+dy/dl*Rt;if(m.e&&it===0)addCenter(m.qx,m.qy);}
          if(!bon){const m=faoPiNear(I,x,y,Rt+2);bon=m.id>=0&&m.d>=Rt-2e-4&&m.d<=Rt+2.5*g;}
          Q[q]=[x,y];
          if(!bon)continue; // point non garanti : le tour s'arrête là
          const k=cell(x,y);if(k<0)continue;
          const zn=faoPiNear(zoneI,x,y,Math.abs(Rz)+R+2);
          const fz=zn.id<0?(dZ[k]-Rz):((faoPointInPoly(x,y,loop)?1:-1)*zn.d-Rz);
          // (V1.6.36, Fred, 07/12 : « les parois ne sont pas finies correctement » : paroi confondue avec le bord de la zone,
          //  le centre du tour est PILE à la limite — à −0,002 mm près le tour sautait : 9 morceaux, 0,9 mm laissés)
          if(Math.max(fz,bil(aE,x,y)-g)<-0.05)continue;       // hors de la zone
          if((eS[k]-0.5)*g>=Rt+fin+2*g)continue;         // paroi dans le vide : rien à finir
          if((eK[k]-0.5)*g>reach)continue;                     // les boucles ne sont pas venues jusque-là
          ok[q]=1;nOk++;
        }
        if(nOk<3)return;
        if(nOk===n){fins.push({P:Q,closed:true});return;}
        let s=0;while(ok[s])s++;
        let acc=null;
        for(let q=1;q<=n;q++){const k=(s+q)%n;
          if(ok[k]){(acc||(acc=[])).push(Q[k]);}
          else if(acc){if(acc.length>=3)fins.push({P:acc,closed:false});acc=null;}}
        if(acc&&acc.length>=3)fins.push({P:acc,closed:false});
      });
      // point d'accostage : à côté du départ, dans le vidé (côté opposé à la paroi)
      const inside=function(P,q){const a=P[Math.max(0,q-1)],b=P[Math.min(P.length-1,q+1)];let tx=b[0]-a[0],ty=b[1]-a[1];const L=Math.hypot(tx,ty)||1;tx/=L;ty/=L;
        const sgn=ccw?1:-1; // matière à droite en avalant : le vidé est à gauche
        const d0=Math.max(0,fin-delta)+0.3;
        for(let d=d0;d<=d0+Math.max(D*0.3,2)+(ebR>r?0.45*(ebR-r):0);d+=0.25){const x=P[q][0]-ty*d*sgn,y=P[q][1]+tx*d*sgn;if(kAt(x,y)&&partF(x,y)+fin>=0)return [x,y];}
        return null;};
      while(fins.length){
        const px=cur?cur.x:0,py=cur?cur.y:0;let bi=0,bd=1/0;
        fins.forEach(function(F,fi){const d=Math.hypot(F.P[0][0]-px,F.P[0][1]-py);if(d<bd){bd=d;bi=fi;}});
        const F=fins.splice(bi,1)[0];let P=faoPiDP(F.P,0.002,F.closed);
        if(P.length<2)continue;
        if(!ph.rough){ // finition à part : un départ possible au milieu de chaque long côté, pas seulement aux coins
          const P2=[];for(let q=0;q<P.length;q++){P2.push(P[q]);const b=P[(q+1)%P.length];
            if((F.closed||q<P.length-1)&&Math.hypot(b[0]-P[q][0],b[1]-P[q][1])>D)P2.push([(P[q][0]+b[0])/2,(P[q][1]+b[1])/2]);}
          P=P2;}
        let a=null;
        if(F.closed){ // départ au point le plus proche de la fraise qui a un accostage dans le vidé
          const ord=P.map(function(p,q){return [Math.hypot(p[0]-px,p[1]-py),q];}).sort(function(u,v){return u[0]-v[0];});
          const Pc=P.concat([P[0]]);let best=-1;
          for(let q=0;q<ord.length&&best<0;q++){const k=ord[q][1];a=inside(Pc,k===0?0:k);if(a)best=k;}
          if(best<0)continue;
          P=P.slice(best).concat(P.slice(0,best));P.push(P[0].slice());
          a=inside(P,0)||a;
        }else{
          a=inside(P,0);
          if(!a)continue;
        }
        goTo(a[0],a[1],!cur&&!!ph.rough);
        P.forEach(function(q){push({r:0,x:q[0],y:q[1],z:z});});
        if(F.closed&&P.length>2){ // petit recouvrement
          let left=Math.min(1,0.1*D),k=1,ax=P[0][0],ay=P[0][1];
          while(left>1e-6&&k<P.length){const bx=P[k][0],by=P[k][1],l=Math.hypot(bx-ax,by-ay);
            if(l<=left){push({r:0,x:bx,y:by,z:z});left-=l;ax=bx;ay=by;k++;}
            else{const u=left/l;ax+=(bx-ax)*u;ay+=(by-ay)*u;push({r:0,x:ax,y:ay,z:z});left=0;}}
        }
        // dégagement côté vidé avant de repartir
        const e=inside([[cur.x-(P[P.length-1][0]-P[P.length-2][0]),cur.y-(P[P.length-1][1]-P[P.length-2][1])],[cur.x,cur.y],[cur.x+(P[P.length-1][0]-P[P.length-2][0]),cur.y+(P[P.length-1][1]-P[P.length-2][1])]],1);
        if(e)push({r:0,x:e[0],y:e[1],z:z});
        diag.fins++;
      }
    };
    const toursParois=function(){for(let q=1;q<=C.finN;q++)tourParois(fin*(C.finN-q)/C.finN);};
    if(ph.rough&&C.finPass&&!apres)toursParois();
    // ================= 4. FINITION DU FOND (finition à part) =================
    // Les boucles ont laissé « fondEp » au fond. La fraise le reprend à la cote par des tours qui s'élargissent,
    // du milieu vers les parois (matière à droite en avalant), en restant à la surépaisseur des parois : elle
    // descend en pente le long du premier tour (jamais de plongée droite), puis passe d'un tour au suivant au fond.
    if(ph.fond&&Tf){
      const zr=z+fondEp;
      const Fc=new Uint8Array(N);let nF=0;
      for(let k=0;k<N;k++)if(K[k]&&Tf[k]){Fc[k]=1;nF++;}
      if(nF){
        const eF=faoPiEdt(Fc,nx,ny,0),f=new Float32Array(N);let fmax=0;
        for(let k=0;k<N;k++){f[k]=Fc[k]?(eF[k]-0.5)*g:-1;if(f[k]>fmax)fmax=f[k];}
        const ts=[];for(let t=0.6*g;t<fmax;t+=fondPas)ts.push(t);
        // le milieu : à moins d'un demi-plat du dernier tour, sinon un tour de plus
        if(ts.length&&fmax-ts[ts.length-1]>0.45*plat)ts.push(Math.max(ts[ts.length-1]+0.1*fondPas,fmax-0.4*plat));
        const inFc=function(x,y){const k=cell(x,y);return k>=0&&Fc[k]===1;};
        const segF=function(ax,ay,bx,by){const L=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(L/(0.5*g)));
          for(let s=0;s<=n;s++)if(!inFc(ax+(bx-ax)*s/n,ay+(by-ay)*s/n))return false;return true;};
        const Lr=Math.max(D,30*fondEp); // longueur de la pente d'entrée
        for(let ti=ts.length-1;ti>=0;ti--){
          const runs=[];
          faoPiIso(f,nx,ny,ts[ti],G.X0,G.Y0,g).forEach(function(L0){
            const L=ccw?L0.slice().reverse():L0.slice(),n=L.length,ok=new Uint8Array(n);let nOk=0;
            for(let q=0;q<n;q++)if(partF(L[q][0],L[q][1])+fin>=-1e-3){ok[q]=1;nOk++;}
            if(nOk<3)return;
            if(nOk===n){runs.push({P:L,closed:true});return;}
            let s=0;while(ok[s])s++;
            let acc=null;
            for(let q=1;q<=n;q++){const k=(s+q)%n;
              if(ok[k]){(acc||(acc=[])).push(L[k]);}
              else if(acc){if(acc.length>=3)runs.push({P:acc,closed:false});acc=null;}}
            if(acc&&acc.length>=3)runs.push({P:acc,closed:false});
          });
          while(runs.length){
            const px=cur?cur.x:(lx0+lx1)/2,py=cur?cur.y:(ly0+ly1)/2;let bi=0,bq=0,bd=1/0;
            runs.forEach(function(Rn,ri){const P=Rn.P;
              if(Rn.closed){for(let q=0;q<P.length;q++){const d=Math.hypot(P[q][0]-px,P[q][1]-py);if(d<bd){bd=d;bi=ri;bq=q;}}}
              else{const d=Math.hypot(P[0][0]-px,P[0][1]-py);if(d<bd){bd=d;bi=ri;bq=0;}}});
            const Rn=runs.splice(bi,1)[0];let P=Rn.P;
            if(Rn.closed){P=P.slice(bq).concat(P.slice(0,bq));P=faoPiDP(P,0.01,true);if(P.length<3)continue;P.push(P[0].slice());}
            else{P=faoPiDP(P,0.01,false);if(P.length<2)continue;}
            const auFond=cur&&!cur.r&&Math.abs(cur.z-z)<1e-6;
            if(auFond&&segF(cur.x,cur.y,P[0][0],P[0][1])){
              // d'un tour au suivant, au fond : la fraise mord au plus le pas du fond dans la pellicule
              P.forEach(function(q){push({r:0,x:q[0],y:q[1],z:z});});
            }else{
              if(cur&&cur.z<secu-1e-9){push({r:1,x:cur.x,y:cur.y,z:secu});diag.lifts++;}
              push({r:1,x:P[0][0],y:P[0][1],z:secu});
              push({r:1,x:P[0][0],y:P[0][1],z:zApp});
              push({r:0,ent:1,x:P[0][0],y:P[0][1],z:zr});
              // pente le long du tour (un aller-retour sur un morceau ouvert trop court)
              let fait=0,q=1,dir=1,ax=P[0][0],ay=P[0][1],garde=0;
              while(fait<Lr-1e-9&&garde++<100000){
                if(q>=P.length||q<0){if(Rn.closed){q=1;}else{dir=-dir;q+=2*dir;if(q<0||q>=P.length)break;}}
                const bx=P[q][0],by=P[q][1],l=Math.hypot(bx-ax,by-ay);
                if(fait+l>Lr){const u=(Lr-fait)/l;ax+=(bx-ax)*u;ay+=(by-ay)*u;fait=Lr;}
                else{ax=bx;ay=by;fait+=l;q+=dir;}
                push({r:0,ent:1,x:ax,y:ay,z:zr-fondEp*Math.min(1,fait/Lr)});
              }
              // puis le tour entier, à la cote : il repasse sur la pente
              if(Rn.closed){const k0=Math.max(1,Math.min(P.length-1,q));
                for(let s=0;s<P.length-1;s++){const p=P[1+(k0-1+s)%(P.length-1)];push({r:0,x:p[0],y:p[1],z:z});}
                push({r:0,x:ax,y:ay,z:z});
              }else{
                for(let s=dir>0?q:q;s>=0&&s<P.length;s+=dir)push({r:0,x:P[s][0],y:P[s][1],z:z});
                for(let s=dir>0?P.length-2:1;s>=0&&s<P.length;s-=dir)push({r:0,x:P[s][0],y:P[s][1],z:z});
              }
            }
            diag.fonds++;
          }
        }
        // sans finition des parois ensuite : le pied des parois, à la cote (le tour des parois le fait sinon)
        if(!(C.finPass||finSeul&&fin>0))tourParois(0);
      }
    }
    if(ph.mur)toursParois();
    // ce que la fraise n'a pas pu vider dans la zone (coins plus serrés que la plus petite boucle)
    if(ph.rough&&li===levels.length-1){let nb=0;for(let k=0;k<N;k++)if(A[k]&&!K[k]&&!E[k]&&rhoG[k]>=rhoMin)nb++;diag.reste=Math.round(nb*g*g*10)/10;}
    yield moves;
  }
  diag.etroit=etroit;
  if(cur&&cur.z<secu-1e-9)push({r:1,x:cur.x,y:cur.y,z:secu});
  // arcs G2 / G3 de l'hélice et du tour de finition (centres connus) ; les boucles sont déjà des arcs
  try{
    if(typeof faoFitArcsMoves==='function'&&moves.length>2){
      const mv2=faoFitArcsMoves(moves,centers.concat(apres?(finZs.length||fondEp>0?faoPiArcCenters(o,mesh,finZs.length?finZs:[zbot]):[]):(C.finPass?faoPiArcCenters(o,mesh,levels):[])));
      if(mv2&&mv2!==moves){moves.length=0;mv2.forEach(function(m){moves.push(m);});}
    }
  }catch(e){}
  diag.pasMax=Math.round(diag.pasMax*1000)/1000;
  diag.ms=Date.now()-t0;
  try{moves.diag=diag;}catch(e){}
  return moves;
}
/* ---------- branchement dans la FAO ---------- */
function faoTrochMoves(op,job,base){
  // Aiguillage (src/88-fao-50-caches-dispatch.js)
  const D=base.toolD;
  let am=null;try{ am=faoActiveMesh(job,true); }catch(e){ am=null; }
  if(!am){ try{ am=faoActiveMesh(job,'mid'); }catch(e){ am=null; } }
  const Z=faoPiLoops(op);
  // Zone « tout le brut » : la boîte du brut (la fraise entre par ses bords)
  if(!Z.loop&&!(op&&op.limit)&&job&&job.stock&&faoStockValid(job.stock)){const s=job.stock;
    Z.loop=[[+s.x0,+s.y0],[+s.x1,+s.y0],[+s.x1,+s.y1],[+s.x0,+s.y1]];Z.side='center';Z.extra=0;}
  const RA=faoRA(op);
  const CC=(typeof faoOpCoteCor==='function')?faoOpCoteCor(op,faoToolById(job,op.toolId))/2:0;
  const brutTop=faoBrutDessus(op,job); // V1.35.0 : même règle que la clé du parcours (src/88-fao-57-brut-restant.js)
  let F=null;try{ F=faoFrame(job); }catch(e){ F=null; }
  // brut restant : ce que les opérations précédentes ont déjà enlevé est du vide (entrée, boucles évitées)
  let rest=null;
  if(typeof faoRestOn==='function'&&faoRestOn(op)){
    let RM=null;try{ RM=faoRestMap(op,job,D,0); }catch(e){ RM=null; }
    try{ op.restDiag=RM?{n:RM.n,tilt:RM.tilt,ms:RM.ms,pas:+RM.pas.toFixed(3)}:{err:1}; }catch(e){}
    if(RM)rest={raw:RM.raw,ign:faoRestIgnore(op)};
  }
  // V1.35.9 : finition par une autre fraise — l'opération liée (op.finDe) ne fait que la finition ; elle déduit
  // ce qui est déjà vidé de la fraise et des réglages des boucles (faoTrochEb)
  const tl=faoToolById(job,op.toolId);
  const plat=(tl&&tl.kind==='ball')?0:D-2*Math.min(D/2,Math.max(0,(tl&&tl.kind==='bull')?(+tl.cornerR||0):0));
  const mv=faoGenTroch(am&&am.mesh,{toolD:D,secu:base.secu,ztop:+op.ztop,zbot:+op.zbot,
    // V1.35.11 : ébauche uniquement / finition uniquement avec la même fraise
    finSeul:!!op.finDe||(faoSeul(op)==='fin'&&!faoTrochFinAutre(op)),finAutre:faoTrochFinAutre(op)||faoSeul(op)==='eb',
    eb:op.finDe?faoTrochEb(op,job):((faoSeul(op)==='fin'&&!faoTrochFinAutre(op))?faoTrochEbDe(op,job):null),plat:plat,
    radial:RA.radial-CC,axial:RA.axial,loop:Z.loop,side:Z.side,extra:Z.extra,isl:Z.isl,
    cfg:faoTrCfg(op,D,+op.ztop-+op.zbot),shapes:faoPiShapes(job),frame:F,brutTop:brutTop,depart:faoOpDepart(op),rest:rest,
    stockBox:(job&&job.stock&&faoStockValid(job.stock)&&faoStockShape(job)==='box'&&!op.frame)?job.stock:null});
  try{ if(mv&&mv.diag)op.geoDiag=mv.diag; }catch(e){}
  return mv;
}
// Fraise et réglages des boucles, vus par l'opération liée de finition : {D, radial, pas, fin}
function faoTrochEb(op,job){
  return faoTrochEbDe(((job&&job.ops)||[]).find(function(q){return q&&q.id===op.finDe;}),job);
}
function faoTrochEbDe(P,job){
  if(!P)return null;
  const t=faoToolById(job,P.toolId);
  const D=(typeof faoOpToolD==='function')?faoOpToolD(P,t):((t&&+t.d>0)?+t.d:10);
  const CC=(typeof faoOpCoteCor==='function')?faoOpCoteCor(P,t)/2:0;
  const C=faoTrCfg(P,D,+P.ztop-+P.zbot);
  return {D:D,radial:faoRA(P).radial-CC,pas:C.pas,fin:C.finPass?C.fin:0};
}
// V1.7.4 : avance des retours dans le vide « à l'avance de liaison » (mm/min)
function faoTrFLiaison(op,job){
  const v=+(op&&op.trFLiaison);if(isFinite(v)&&v>0)return Math.round(v);
  let f=600;try{f=+faoOpCutting(op,job).f||600;}catch(e){}
  let rap=5000;try{rap=+faoRapide(job)||5000;}catch(e){}
  return Math.round(Math.max(f,Math.min(3*f,rap)));
}
function faoTrochLabel(op){
  const L=op.limit,f=function(z){return +(+z).toFixed(3);};
  const z=(L&&(L.loop||[]).length>=3)?((L.nEdges?L.nEdges+' arêtes':'zone')):(L&&L.mode==='rect'?'rectangle':'(bord à sélectionner)');
  if(op.finDe)return 'Finition du trochoïdal '+z+' '+f(op.ztop)+' -> '+f(op.zbot);
  return 'Trochoïdal '+z+' '+f(op.ztop)+' -> '+f(op.zbot)+' · '+faoTrCfg(op,10,+op.ztop-+op.zbot).nZ+' passe(s) en Z';
}
// Fiche de l'opération (src/88-fao-80-interface.js) : la zone se choisit dans l'onglet Géométrie
function faoTrochRows(d,setup,op){
  const t=faoToolById(setup,op.toolId),D=(t&&+t.d>0)?+t.d:10,H=+op.ztop-+op.zbot,C=faoTrCfg(op,D,H);
  const chk=function(row,on,label,tip,set){
    const cb=document.createElement('input');cb.type='checkbox';cb.checked=!!on;cb.title=tip;
    cb.onchange=function(){faoSnapshot(label);set(cb.checked);faoChanged();};
    const lb=document.createElement('label');lb.className='fao-check';lb.title=tip;lb.appendChild(cb);lb.appendChild(document.createTextNode(label));
    row.appendChild(lb);
  };
  const meta=function(row,txt){const m=document.createElement('span');m.className='fao-meta';m.textContent=txt;row.appendChild(m);};
  d.appendChild(faoH('Passes en Z'));
  const rz=faoRow();
  rz.appendChild(faoLab('Nombre'));
  rz.appendChild(faoNumFx(op,'nZ',C.nZ,function(v){if(isFinite(v)&&v>=1)op.nZ=Math.max(1,Math.min(200,Math.round(v)));else delete op.nZ;},40,1,
    'Nombre de passes en Z entre le Haut et le Bas (onglet Hauteurs). Le trochoïdal travaille à pleine profondeur : une seule passe tant que la hauteur ne dépasse pas 2 × le Ø de la fraise, davantage au-delà (valeur proposée). 0 ou vide = valeur proposée.'));
  if(isFinite(H)&&H>0)meta(rz,'soit '+(+(H/C.nZ).toFixed(3))+' mm par passe'+(C.nZauto?' (proposé : 2 × Ø au plus)':'')+(H/C.nZ>2*D+1e-6?' — plus de 2 × Ø':''));
  d.appendChild(rz);
  d.appendChild(faoH('Vidage en boucles'));
  const r0=faoRow();
  r0.appendChild(faoLab('Pas entre boucles'));
  r0.appendChild(faoNumFx(op,'trPas',C.pas,function(v){if(isFinite(v)&&v>0)op.trPas=Math.max(0.02,v);else delete op.trPas;},44,0.1,
    'Avance d’une boucle à la suivante (mm) : c’est le plus que la fraise mord de côté. Proposé : 10 % du Ø. Conseillé : 10 % au plus, jamais plus de 20 %.'));
  meta(r0,(+(C.pas/D*100).toFixed(1))+' % du Ø'+(C.pas>0.2*D+1e-9?' — au-dessus de 20 %':''));
  d.appendChild(r0);
  // V1.6.36 : prises mini / maxi (dans un virage, la passe tourne avec la rainure)
  const r0b=faoRow();
  r0b.appendChild(faoLab('Prise mini'));
  r0b.appendChild(faoNumFx(op,'trPasMin',C.pasMini,function(v){if(isFinite(v)&&v>0)op.trPasMin=Math.max(0.01,v);else delete op.trPasMin;},44,0.1,
    'Dans un virage, la passe tourne avec la rainure : côté intérieur du virage, elle avance moins que le pas, jamais moins que cette valeur (mm). Proposé : 30 % du pas.'));
  r0b.appendChild(faoLab('maxi'));
  r0b.appendChild(faoNumFx(op,'trPasMax',C.pasMaxi,function(v){if(isFinite(v)&&v>0)op.trPasMax=Math.max(0.02,v);else delete op.trPasMax;},44,0.1,
    'Le plus que la fraise mord de côté (mm) : côté extérieur d’un virage, la passe avance plus que le pas, jamais plus que cette valeur. Proposé : 1,5 × le pas. Un virage plus serré se prend sur plusieurs passes.'));
  meta(r0b,(+(C.pasMaxi/D*100).toFixed(1))+' % du Ø au plus');
  d.appendChild(r0b);
  // Forme des passes (Fred, 07/12 : « ce peut être une option aussi », « avoir plusieurs choix, ce n'est que mieux »,
  // « avec une belle animation explicative ») : liste à étiquettes animées (src/88-fao-83-menu-anime.js)
  const rf=faoRow();
  rf.appendChild(faoLab('Forme des passes'));
  rf.appendChild((typeof faoSelAnim==='function'?faoSelAnim:faoSel)([
    ['cuve','Fond de cuve','La fraise travaille d’une paroi à l’autre : elle entre par un petit rayon le long d’une paroi, traverse par un grand rayon, sort par un petit rayon le long de l’autre paroi, puis revient dans le vide et avance d’un pas. Les passages étroits et les restes se font en boucles rondes.'],
    ['cercles','Grands cercles','Comme le fond de cuve, mais d’un seul grand arc : la fraise part d’une paroi et arrive sur l’autre, son propre rayon fait les coins, puis elle revient dans le vide et avance d’un pas.'],
    ['boucles','Petites boucles','Des boucles rondes de rayon choisi, en traits côte à côte : la fraise reste toujours près de la matière (comme dans une rainure étroite).']],
    C.forme,function(v){if(v==='boucles'||v==='cercles')op.trForme=v;else delete op.trForme;if(v!=='boucles')delete op.trRb;},
    'Dessin de chaque passe. Dans une rainure à peine plus large que la fraise, les trois formes donnent les mêmes boucles rondes.'));
  d.appendChild(rf);
  const r1=faoRow();
  if(C.forme==='boucles'){
    r1.appendChild(faoLab('Rayon de boucle'));
    r1.appendChild(faoNumFx(op,'trRb',C.rb,function(v){if(isFinite(v)&&v>0)op.trRb=Math.max(0.05*D,v);else delete op.trRb;},44,0.5,
      'Plus grand rayon des boucles, mesuré au centre de la fraise (mm). Un trait de boucles ouvre une rainure large de Ø + 2 × ce rayon ; dans un passage plus étroit, les boucles rétrécissent d’elles-mêmes pour rester à distance des parois. Proposé : la moitié du Ø (la fraise fait alors la moitié de la largeur ouverte).'));
    meta(r1,'trait large de '+(+(D+2*C.rb).toFixed(2))+' mm');
  }else r1.appendChild(faoLab('Sens'));
  r1.appendChild(faoSel([['avalant','Avalant','Boucles en sens trigonométrique : matière à droite de l’avance (fraise qui tourne à droite).'],['opp','Opposition','Sens inverse.']],
    C.sens,function(v){if(v==='opp')op.sens='opp';else op.sens='avalant';},'Sens des boucles et du tour de finition.'));
  d.appendChild(r1);
  // V1.35.9 — onglet FINITION (Fred, 22/12 : « ajout onglet Finition et tout ce qui va avec, nouvelle fraise ou pas,
  // surépaisseur etc... », « Fond aussi ») : parois, fond, fraise de finition (op.finTool, faoFinSync), surépaisseurs finales
  d.appendChild(faoH('Finition (mm)'));
  const r2=faoRow();
  chk(r2,C.finPass,'Finir les parois','Après les boucles, un tour le long des parois à la cote : il efface les petites crêtes laissées entre deux boucles. Décochée : les boucles vont jusqu’à la cote (crêtes laissées).',
    function(v){if(v)delete op.trFinition;else op.trFinition=false;faoFinSync(setup);});
  if(C.finPass){r2.appendChild(faoLab('Laissé par les boucles'));
    r2.appendChild(faoNumFx(op,'trFin',C.fin,function(v){op.trFin=Math.max(0,v);},44,0.05,
      'Épaisseur que les boucles laissent le long des parois (mm) : le tour de finition l’enlève.'));}
  d.appendChild(r2);
  const autre=faoTrochFinAutre(op);
  if(C.finPass){
    const r2b=faoRow();
    r2b.appendChild(faoLab('Tours'));
    r2b.appendChild(faoNumFx(op,'trFinN',C.finN,function(v){v=Math.max(1,Math.min(9,Math.round(v)||1));if(v>1)op.trFinN=v;else delete op.trFinN;},36,1,
      'Nombre de tours de finition des parois : l’épaisseur laissée par les boucles est partagée entre eux, le dernier est à la cote. 1 = un seul tour.'));
    r2b.appendChild(faoLab('Paliers en Z'));
    r2b.appendChild(faoNumFx(op,'trFinPal',C.finPal,function(v){v=Math.round(v);if(isFinite(v)&&v>=1)op.trFinPal=Math.min(50,v);else delete op.trFinPal;},36,1,
      'Nombre de passes en Z de la finition des parois, entre le Haut et le Bas : 1 = un tour à pleine hauteur, 2 = mi-hauteur puis le fond… 0 ou vide = valeur proposée : après chaque passe en Z des boucles ; avec une autre fraise, 2 × son Ø au plus par palier. Une valeur saisie : toutes les boucles d’abord, la finition ensuite.'));
    if(!C.finPal)meta(r2b,autre?'proposé : 2 × Ø au plus':'proposé : comme les boucles');
    d.appendChild(r2b);
  }
  const r2c=faoRow();
  chk(r2c,C.fond>0,'Finir le fond','Les boucles s’arrêtent un peu au-dessus du fond ; la finition le reprend ensuite à la cote, par des tours qui s’élargissent du milieu vers les parois, avant de finir les parois. Décochée : les boucles vont jusqu’au fond.',
    function(v){if(v)op.trFond=0.1;else{delete op.trFond;delete op.trFondPas;}if(op.expr){delete op.expr.trFond;delete op.expr.trFondPas;}if(op.pname){delete op.pname.trFond;delete op.pname.trFondPas;}faoFinSync(setup);});
  if(C.fond>0){
    r2c.appendChild(faoLab('Laissé par les boucles'));
    r2c.appendChild(faoNumFx(op,'trFond',C.fond,function(v){if(isFinite(v)&&v>0)op.trFond=Math.min(5,v);else delete op.trFond;faoFinSync(setup);},44,0.05,
      'Épaisseur que les boucles laissent au fond (mm) : la finition du fond l’enlève. 0 = le fond est fait par les boucles.'));
    const tf=autre?faoToolById(setup,op.finTool):t,Df=(tf&&+tf.d>0)?+tf.d:D;
    const pl=Math.max(0.2*Df,(tf&&tf.kind==='ball')?0:Df-2*Math.min(Df/2,Math.max(0,(tf&&tf.kind==='bull')?(+tf.cornerR||0):0)));
    r2c.appendChild(faoLab('Pas du fond'));
    r2c.appendChild(faoNumFx(op,'trFondPas',C.fondPas>0?Math.min(C.fondPas,+(0.9*pl).toFixed(2)):+(0.6*pl).toFixed(2),function(v){if(isFinite(v)&&v>0)op.trFondPas=v;else delete op.trFondPas;},44,0.5,
      'Écart entre deux tours de la finition du fond (mm). Proposé : 60 % du plat de la fraise qui fait la finition ; jamais plus de 90 %. 0 ou vide = valeur proposée.'));
  }
  d.appendChild(r2c);
  if(C.finPass||C.fond>0){
    const rFt=faoRow();
    rFt.appendChild(faoLab('Fraise de finition'));
    const opts=faoToolOpts(setup).filter(function(q){ return q[0]!==op.toolId&&!faoToolIsSlot(faoToolById(setup,q[0])); });
    rFt.appendChild(faoSel([['','Même fraise']].concat(opts),op.finTool||'',function(v){
      if(v)op.finTool=v; else delete op.finTool; faoFinSync(setup); },
      'Fraise de finition : une autre fraise fait la finition dans une opération « Finition du trochoïdal », juste après celle-ci (changement d’outil). Même fraise : la finition se fait dans cette opération.'));
    d.appendChild(rFt);
    if(autre)d.appendChild(faoHelp(C.fond>0&&C.finPass?'Les boucles s’arrêtent aux épaisseurs laissées ; cette fraise fait ensuite le fond, puis les parois : opération suivante de la liste.':
      (C.fond>0?'Les boucles s’arrêtent à l’épaisseur laissée au fond ; cette fraise fait ensuite le fond : opération suivante de la liste.':
        'Les boucles s’arrêtent à l’épaisseur laissée aux parois ; cette fraise fait ensuite les parois : opération suivante de la liste.')));
  }
  if(C.finPass||C.fond>0)faoSeulRows(d,setup,op); // V1.35.11 : ébauche uniquement / finition uniquement
  const r3=faoRow();
  r3.appendChild(faoLab('Reste à la fin · Parois'));r3.appendChild(faoNumFx(op,'radial',faoRA(op).radial,function(v){op.radial=Math.max(0,v);},44,0.1,'Surépaisseur laissée sur les parois à la fin de l’opération, finition comprise (mm). 0 = parois à la cote.'));
  r3.appendChild(faoLab('Fond'));r3.appendChild(faoNumFx(op,'axial',faoRA(op).axial,function(v){op.axial=Math.max(0,v);},44,0.1,'Surépaisseur laissée au fond à la fin de l’opération, finition comprise (mm). 0 = fond à la cote.'));
  d.appendChild(r3);
  d.appendChild(faoH('Entrée'));
  const r4=faoRow();
  r4.appendChild(faoLab('Descente par tour'));
  r4.appendChild(faoNumFx(op,'penteTour',C.tour,function(v){if(isFinite(v)&&v>0)op.penteTour=Math.max(0.01,Math.min(100,v));else delete op.penteTour;},44,0.1,
    'Pas de l’hélice d’entrée (mm par tour). Elle ne sert que dans une poche fermée : dès que la zone donne sur le vide (bord du brut, matière déjà enlevée en « brut restant »), la fraise descend dehors et entre de côté.'));
  d.appendChild(r4);
  // V1.7.4 : retours dans le vide (Fred, 08/12 : « au choix de l'opérateur », une couleur par type)
  d.appendChild(faoH('Retours dans le vide'));
  const r5=faoRow();
  r5.appendChild(faoLab('Retour'));
  r5.appendChild(faoSel([
    ['coupe','À l’avance de coupe','G1 à l’avance de coupe — couleur des liaisons au contact.'],
    ['liaison','À l’avance de liaison','G1 à l’avance de liaison, plus rapide que la coupe — couleur violette. Proposé.'],
    ['rapide','En rapide (G0)','G0 au fond de la poche — couleur des rapides. Le plus court, mais une machine qui ne va pas droit en rapide peut toucher une paroi.']],
    C.retour,function(v){if(v==='coupe'||v==='rapide')op.trRetour=v;else delete op.trRetour;},
    'Après chaque passe, la fraise revient au départ de la suivante en restant au fond, là où tout est déjà vidé.'));
  d.appendChild(r5);
  if(C.retour==='liaison'){const r6=faoRow();
    r6.appendChild(faoLab('Avance de liaison'));
    r6.appendChild(faoNumFx(op,'trFLiaison',faoTrFLiaison(op,setup),function(v){if(isFinite(v)&&v>0)op.trFLiaison=Math.round(v);else delete op.trFLiaison;},60,100,
      'Avance des retours dans le vide (mm/min). Proposé : 3 × l’avance de coupe, sans dépasser la vitesse des rapides du posage.'));
    d.appendChild(r6);}
  const gd=op.geoDiag||{};
  const L=op.limit,hasZone=!!(L&&((L.loop||[]).length>=3||L.mode==='rect'));
  const warn=function(x){const a=document.createElement('div');a.className='fao-alert';a.textContent='⚠ '+x;d.appendChild(a);};
  if(!hasZone)warn('Choisissez la zone dans l’onglet Géométrie (Zone : chaîne d’arêtes du bord de la poche ou de la rainure, esquisse ou rectangle).');
  if(gd.tr&&!op.stale){
    const inf=document.createElement('div');inf.className='fao-meta';
    inf.textContent=(gd.zs||[]).length+' niveau(x) : Z '+(gd.zs||[]).join(' · ')+' — '+gd.loops+' passe(s)'+(gd.cuves?' dont '+gd.cuves+' en fond de cuve':'')+', en '+gd.runs+' trait(s), '+
      (gd.fonds?gd.fonds+' tour(s) de finition du fond, ':'')+(gd.fins?gd.fins+' tour(s) de finition, ':'')+(gd.hors?gd.hors+' entrée(s) par l’extérieur, ':'')+(gd.helix?gd.helix+' hélice(s), ':'')+gd.lifts+' remontée(s)'+
      ' · prise de côté '+gd.pasMax+' mm au plus'+(gd.exact?' · section exacte du solide':' · section du maillage')+(gd.rest1?' · brut restant':'');
    d.appendChild(inf);
    if(gd.noZone)warn('Aucune zone : rien à usiner.');
    if(gd.noRoom)warn(gd.noRoom+' niveau(x) où la fraise Ø'+D+' n’entre nulle part : passage trop étroit pour elle.');
    else if(!gd.loops)warn('Aucune boucle : pas assez de place autour de la fraise Ø'+D+' (il faut au moins '+(+(D+2*Math.max(C.pas,0.06*D)+2*(C.finPass?C.fin:0)).toFixed(2))+' mm de large) — prendre une fraise plus petite.');
    else if(gd.etroit)warn('Fraise Ø'+D+' à plus de 70 % de la largeur à ouvrir : les copeaux s’évacuent mal. Conseillé : une fraise de 50 à 70 % de la largeur de la rainure.');
    if(gd.reste>0.5)warn('Matière que les boucles n’ont pas atteinte (coins serrés) : '+gd.reste+' mm² — une reprise en « brut restant » avec une fraise plus petite la trouvera.');
    if(gd.temps)warn('Calcul arrêté après 2 minutes : le parcours peut être incomplet. Réduisez la zone ou augmentez la prise de côté, puis régénérez.');
  }
}
