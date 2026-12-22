/* ============ FAO : collision du porte-outil dans la simulation (V0.91.0) ============
   Demande : « ajouter une fonction collision avec le porte-outil dans la simulation ».

   PRINCIPE — le parcours du posage est rejoué sur une carte de hauteurs de la matière
   (la même taille que la simulation : faoMatterCarveSeg, même arrondi, même pointe).
   À chaque pas (≈ 1 mm de trajet) tout ce qui, au-dessus de la partie coupante, est plus
   GROS que l'outil est comparé à la matière qui reste à cet instant :
     · la queue quand elle est plus grosse que l'outil (avec son cône de raccord) ;
     · le porte-outil de la fiche (chanfrein / cônes / cylindres), sinon le porte-outil
       générique (cylindre au Ø mandrin) ; au-dessus de son sommet, la broche est comptée
       au moins aussi large.
   La partie coupante elle-même n'est pas contrôlée ici (ce n'est pas la demande).
   Rapides compris : un porte-outil qui traverse la matière en rapide est une collision.
   OPÉRATIONS INCLINÉES (3+2) — elles ne taillent pas cette carte (elle ne décrit que le
   dessus, vu selon le Z du posage) : leur contrôle se fait par points sur le contour du
   porte-outil et reste indicatif (« à confirmer »). Au pupitre, elles sont contrôlées comme à plat (faoCollPlans).
   Lecture seule : aucun parcours, aucune clé de cache, aucun G-code n'est touché. */
const FAO_COLL_TOL=0.05; // mm — interférence en dessous de laquelle on ne signale rien
function faoToolUpper(t,holder){
  // Silhouette [rayon, z depuis la pointe] de tout ce qui surmonte la partie coupante :
  // col dégagé, cône de raccord, queue, puis porte-outil (réel ou générique).
  const g=faoToolDims(t);
  const lc=Math.min(g.lc.v,g.lsm.v), lDeg=Math.min(Math.max(g.lDeg.v,lc),g.lsm.v), lsm=g.lsm.v;
  const pts=[];
  const push=function(r,z){ const l=pts[pts.length-1]; if(!l||Math.abs(l[0]-r)>1e-9||Math.abs(l[1]-z)>1e-9)pts.push([r,z]); };
  push(g.dDeg.v/2,lc); push(g.dDeg.v/2,lDeg);
  push(g.dq.v/2,Math.min(lsm,lDeg+g.lCq)); push(g.dq.v/2,lsm);
  const hp=holder?faoHolderProfile(holder):null;
  let top=lsm;
  if(hp){ hp.pts.forEach(function(p){ push(p[0],lsm+p[1]); }); top=lsm+hp.h; }
  else{ const r=g.dPo.v/2, h=Math.max(g.dPo.v*0.9,18); push(r,lsm); push(r,lsm+h); top=lsm+h; }
  return {pts:pts,bodyH:lc,zHold:lsm,top:top,rCut:g.D/2,
    rMax:pts.reduce(function(m,p){return Math.max(m,p[0]);},0),
    sig:JSON.stringify(pts)};
}
function faoUpperZAt(up,rho){
  // Cote (depuis la pointe) la plus basse où la silhouette atteint le rayon rho ; Infinity si jamais.
  const P=up.pts;
  for(let i=0;i<P.length;i++){
    if(P[i][0]>=rho)return P[i][1];
    if(i+1<P.length&&P[i+1][0]>=rho){ const a=P[i],b=P[i+1]; return a[1]+(rho-a[0])/(b[0]-a[0])*(b[1]-a[1]); }
  }
  return Infinity;
}
function faoCollGrid(s,setup){
  // Carte de hauteurs du brut pour le contrôle (une seule couche, ~60 000 colonnes) —
  // compatible faoMatterCarveSeg. Brut cylindrique et brut = corps : même départ que la simulation.
  if(!faoStockValid(s))return null;
  const X=s.x1-s.x0,Y=s.y1-s.y0,H=s.z1-s.z0;
  const p=Math.max(0.5,Math.sqrt(X*Y/60000));
  const nx=Math.max(1,Math.ceil(X/p)),ny=Math.max(1,Math.ceil(Y/p)),nc=nx*ny;
  const h=new Float32Array(nc);for(let i=0;i<nc;i++)h[i]=+s.z1;
  const each=function(fn){ for(let iy=0;iy<ny;iy++)for(let ix=0;ix<nx;ix++){
    const top=fn(+s.x0+(ix+0.5)*p,+s.y0+(iy+0.5)*p); if(top<+s.z1)h[iy*nx+ix]=top; } };
  try{
    const C=s.cyl;
    if(C&&C.r>0&&Array.isArray(C.c))each(function(x,y){
      if(C.axis==='z')return Math.hypot(x-C.c[0],y-C.c[1])>C.r?+s.z0:+s.z1;
      const d=C.axis==='x'?(y-C.c[1]):(x-C.c[0]);
      return Math.abs(d)>C.r?+s.z0:C.c[2]+Math.sqrt(C.r*C.r-d*d); });
  }catch(e){}
  try{
    const T=(s.solid!=null&&typeof faoStockTop==='function')?faoStockTop(setup,Math.max(0.5,p*0.5)):null;
    if(T)each(function(x,y){ const top=T.at(x,y); return top>-1/0?Math.min(top,+s.z1):+s.z0; });
  }catch(e){}
  const g={pas:p,pz:H,nx:nx,ny:ny,nz:1,n:nc,ox:+s.x0,oy:+s.y0,oz:+s.z0,alive:new Uint8Array(nc),h:h,nrm:null,wn:null,
          sx1:+s.x1,sy1:+s.y1,sz1:+s.z1,full:+s.z1};
  faoCollBmBuild(g);
  return g;
}
/* V1.8.28 — contrôle 40 à 60 fois plus rapide, résultat identique (Fred : « on le fait », après la mesure du
   17/12 : 96 % du temps dans faoCollAt, ~1 000 colonnes lues à chaque millimètre de trajet). La carte garde le
   plus HAUT point de la matière par bloc de 8 × 8 colonnes (g.bm) ; un bloc dont le plus haut point reste sous
   le bas de la silhouette (+ tolérance), ou qui ne peut pas dépasser l'interférence déjà trouvée, est sauté.
   La taille ne fait que descendre la matière : un maximum pas encore recalculé est trop haut, jamais trop bas
   (on lit alors le bloc pour rien, sans rien manquer). Même ordre de lecture des colonnes qu'avant. */
const FAO_COLL_BS=8;
function faoCollBmBuild(g){
  g.bnx=Math.ceil(g.nx/FAO_COLL_BS);g.bny=Math.ceil(g.ny/FAO_COLL_BS);g.bm=new Float32Array(g.bnx*g.bny);
  faoCollBmFixIdx(g,0,g.bnx-1,0,g.bny-1);
}
function faoCollBmFixIdx(g,b0,b1,c0,c1){
  const B=FAO_COLL_BS;
  for(let bj=c0;bj<=c1;bj++)for(let bi=b0;bi<=b1;bi++){
    let m=-Infinity;const i1=Math.min(g.nx,(bi+1)*B),j1=Math.min(g.ny,(bj+1)*B);
    for(let j=bj*B;j<j1;j++){const o=j*g.nx;for(let i=bi*B;i<i1;i++){const v=g.h[o+i];if(v>m)m=v;}}
    g.bm[bj*g.bnx+bi]=m;
  }
}
function faoCollBmFix(g,x0,y0,x1,y1){
  // blocs que la taille a pu toucher (boîte en mm) : maximum recalculé
  if(!g||!g.bm)return;const p=g.pas,B=FAO_COLL_BS;
  const i0=Math.max(0,Math.floor((x0-g.ox)/p)),i1=Math.min(g.nx-1,Math.floor((x1-g.ox)/p));
  const j0=Math.max(0,Math.floor((y0-g.oy)/p)),j1=Math.min(g.ny-1,Math.floor((y1-g.oy)/p));
  if(i1<i0||j1<j0)return;
  faoCollBmFixIdx(g,Math.floor(i0/B),Math.floor(i1/B),Math.floor(j0/B),Math.floor(j1/B));
}
function faoCollUb(g,up,x,y,z,bi,bj,rIn){
  // plus grande interférence possible dans le bloc (bi, bj) pour la pointe en (x, y, z) ; −∞ = rien à lire
  const B=FAO_COLL_BS,p=g.pas;
  const cx0=g.ox+(bi*B+0.5)*p,cx1=g.ox+(Math.min(g.nx,(bi+1)*B)-0.5)*p,cy0=g.oy+(bj*B+0.5)*p,cy1=g.oy+(Math.min(g.ny,(bj+1)*B)-0.5)*p;
  const dx=Math.max(cx0-x,0,x-cx1),dy=Math.max(cy0-y,0,y-cy1),rmin=Math.sqrt(dx*dx+dy*dy);
  if(rmin>up.rMax)return -Infinity;
  if(up.zMono==null){up.zMono=up.pts.every(function(q,k){return !k||q[1]>=up.pts[k-1][1];});up.zMin=up.pts.reduce(function(m,q){return Math.min(m,q[1]);},Infinity);}
  const zr=up.zMono?faoUpperZAt(up,Math.max(rmin,rIn)):up.zMin; // silhouette jamais plus basse sur le bloc
  return g.bm[bj*g.bnx+bi]-(z+zr);
}
function faoCollZIn(up,rIn){
  // silhouette la plus basse hors de la fraise (rayon > rIn) : borne de toute colonne lue
  if(up.zMono==null){up.zMono=up.pts.every(function(q,k){return !k||q[1]>=up.pts[k-1][1];});up.zMin=up.pts.reduce(function(m,q){return Math.min(m,q[1]);},Infinity);}
  return up.zMono?faoUpperZAt(up,rIn):up.zMin;
}
function faoCollCarve(g,ax,ay,az,bx,by,bz,r,cr,tp){
  // taille du contrôle + maxima des blocs touchés (marge : rayon de l'outil + une maille)
  faoMatterCarveSeg(g,ax,ay,az,bx,by,bz,r,null,cr,tp);
  const m=r+g.pas;faoCollBmFix(g,Math.min(ax,bx)-m,Math.min(ay,by)-m,Math.max(ax,bx)+m,Math.max(ay,by)+m);
}
function faoCollAt(g,up,x,y,z){
  // Outil VERTICAL, pointe en (x,y,z) : interférence maximale (mm) entre la silhouette et la matière.
  // Renvoie null (rien) ou {d, part:'holder'|'shank'}.
  if(z+up.pts[0][1]>=g.full)return null; // tout est au-dessus du brut
  const R=up.rMax,p=g.pas;
  const i0=Math.max(0,Math.floor((x-R-g.ox)/p)),i1=Math.min(g.nx-1,Math.floor((x+R-g.ox)/p));
  const j0=Math.max(0,Math.floor((y-R-g.oy)/p)),j1=Math.min(g.ny-1,Math.floor((y+R-g.oy)/p));
  const rIn=up.rCut+1e-6; // sous la fraise : c'est la coupe, pas une collision
  let best=null;
  // V1.8.28 : borne de l'interférence de chaque bloc = son plus haut point − la silhouette au rayon le plus
  // proche de l'axe parmi ses colonnes (la silhouette ne fait que monter avec le rayon : faoCollUb)
  const bm=g.bm,B=FAO_COLL_BS;let ubA=null,bi0=0,bj0=0,bw=0;
  if(bm){ bi0=Math.floor(i0/B);bj0=Math.floor(j0/B);bw=Math.floor(i1/B)-bi0+1;const bh=Math.floor(j1/B)-bj0+1;
    // d'abord le plus haut bloc contre la silhouette juste hors de la fraise (le plus souvent : rien, fini)
    if(up.zIn==null)up.zIn=faoCollZIn(up,rIn);
    let m=-Infinity;for(let bj=0;bj<bh;bj++){const o=(bj0+bj)*g.bnx+bi0;for(let bi=0;bi<bw;bi++){const v=bm[o+bi];if(v>m)m=v;}}
    if(!(m-(z+up.zIn)>FAO_COLL_TOL))return null;
    ubA=new Float64Array(bw*bh);let any=false;
    for(let bj=0;bj<bh;bj++)for(let bi=0;bi<bw;bi++){const u=faoCollUb(g,up,x,y,z,bi0+bi,bj0+bj,rIn);ubA[bj*bw+bi]=u;if(u>FAO_COLL_TOL)any=true;}
    if(!any)return null; }
  for(let j=j0;j<=j1;j++){
    const dy=g.oy+(j+0.5)*p-y,bo=bm?(Math.floor(j/B)-bj0)*bw-bi0:0;
    for(let i=i0;i<=i1;i++){
      if(ubA){ const ub=ubA[bo+Math.floor(i/B)]; if(!(ub>FAO_COLL_TOL)||(best&&!(ub>best.d))){ i=Math.min(i1,Math.floor(i/B)*B+B-1); continue; } }
      const dx=g.ox+(i+0.5)*p-x, rho=Math.sqrt(dx*dx+dy*dy);
      if(rho>R||rho<=rIn)continue;
      const top=g.h[j*g.nx+i];
      if(top<=g.oz)continue; // colonne vide
      const zr=faoUpperZAt(up,rho); // cote de la silhouette au droit du centre de la maille
      const d=top-(z+zr);
      if(d>FAO_COLL_TOL&&(!best||d>best.d))best={d:d,part:zr>=up.zHold-1e-6?'holder':'shank'};
    }
  }
  return best;
}
function faoCollCutAt(g,r,cr,x,y,z,tp){
  // V1.5.31 — RAPIDE dans la matière : la partie coupante elle-même (disque, bout torique ou boule)
  // passe sous la matière qui reste à cet instant. Mailles prises franchement sous la fraise
  // (rayon − 0,75 pas, la carte arrondit les bords) ; signalé au-delà de 0,2 mm.
  // V1.35.1 : outil à pointe (foret, foret à pointer ou à centrer, fraise à chanfreiner, alésoir) — le bout
  // suit le profil de la pointe (tp), comme la taille (faoMatterCarveSeg0). Pris pour un fond plat, un foret
  // qui remontait en rapide de son propre trou était signalé « dans la matière » à chaque trou (exemple
  // « Perçages » : 3,25 mm sur le pointage, 1,5 mm sur le foret).
  const TP=(tp&&tp.length>1)?tp:null;
  const p=g.pas,R=r-0.75*p; if(!(R>0))return null;
  const i0=Math.max(0,Math.floor((x-R-g.ox)/p)),i1=Math.min(g.nx-1,Math.floor((x+R-g.ox)/p));
  const j0=Math.max(0,Math.floor((y-R-g.oy)/p)),j1=Math.min(g.ny-1,Math.floor((y+R-g.oy)/p));
  const c=Math.min(Math.max(+cr||0,0),r);
  let best=null;
  for(let j=j0;j<=j1;j++){
    const dy=g.oy+(j+0.5)*p-y;
    for(let i=i0;i<=i1;i++){
      const dx=g.ox+(i+0.5)*p-x, rho=Math.sqrt(dx*dx+dy*dy);
      if(rho>R)continue;
      const top=g.h[j*g.nx+i]; if(top<=g.oz)continue;
      const u=rho-(r-c), zt=z+(TP?faoTipZAt(TP,rho):(c>0&&u>0?c-Math.sqrt(Math.max(0,c*c-u*u)):0));
      const d=top-zt;
      if(d>0.2&&(!best||d>best.d))best={d:d,part:'cut'};
    }
  }
  return best;
}
function faoCollAtAx(g,up,P,A){
  // Outil INCLINÉ (axe A, repère posage) : points sur le contour de la silhouette, tous les ~2 mm
  // de hauteur et 30° ; en collision si un point est sous la carte de hauteurs. Indicatif.
  const F=faoMapFrame(A);
  let best=null;
  const P0=up.pts;
  for(let k=0;k+1<P0.length;k++){
    const a=P0[k],b=P0[k+1],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2));
    for(let s=0;s<=n;s++){
      const r=a[0]+(b[0]-a[0])*s/n, zr=a[1]+(b[1]-a[1])*s/n;
      if(r<=up.rCut+g.pas*0.75)continue;
      for(let q=0;q<12;q++){
        const c=Math.cos(q*Math.PI/6),sn=Math.sin(q*Math.PI/6);
        const x=P.x+F.A[0]*zr+r*(F.U[0]*c+F.V[0]*sn),y=P.y+F.A[1]*zr+r*(F.U[1]*c+F.V[1]*sn),z=P.z+F.A[2]*zr+r*(F.U[2]*c+F.V[2]*sn);
        const i=Math.floor((x-g.ox)/g.pas),j=Math.floor((y-g.oy)/g.pas);
        if(i<0||j<0||i>=g.nx||j>=g.ny||z<g.oz)continue;
        const d=g.h[j*g.nx+i]-z;
        if(d>Math.max(FAO_COLL_TOL,g.pas)&&(!best||d>best.d))best={d:d,part:zr>=up.zHold-1e-6?'holder':'shank'};
      }
    }
  }
  return best;
}
/* ----- V1.38.0 : plans inclinés contrôlés pour de vrai (pupitre) -----
   Une carte de hauteurs par orientation d'outil, comme la simulation (src/88-fao-77) : l'outil y est vertical, il y
   taille et s'y contrôle comme à plat. La matière est ce qui reste sous TOUTES les cartes : la carte de l'orientation
   dit vite « rien » (elle n'oublie jamais de matière) ; un contact y est vérifié contre le brut et les autres cartes. */
function faoCollPlans(g){ return {g:g,list:[g],byKey:{}}; }
function faoCollPlanDe(Q,ax){
  const k=faoMapKey(ax); let m=Q.byKey[k]; if(m)return m;
  const g=Q.g,F=faoMapFrame(ax),B=[[g.ox,g.sx1],[g.oy,g.sy1],[g.oz,g.sz1]],lo=[1/0,1/0,1/0],hi=[-1/0,-1/0,-1/0],D=[F.U,F.V,F.A];
  B[0].forEach(function(x){ B[1].forEach(function(y){ B[2].forEach(function(z){ D.forEach(function(d,i){ const v=x*d[0]+y*d[1]+z*d[2]; lo[i]=Math.min(lo[i],v); hi[i]=Math.max(hi[i],v); }); }); }); });
  const p=Math.max(0.5,Math.sqrt((hi[0]-lo[0])*(hi[1]-lo[1])/60000)),nx=Math.max(1,Math.ceil((hi[0]-lo[0])/p)),ny=Math.max(1,Math.ceil((hi[1]-lo[1])/p)),nc=nx*ny;
  const h=new Float32Array(nc),bas=lo[2]-1; // bas : colonne vide
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    // où la colonne sort de la boîte du brut
    const u=lo[0]+(i+0.5)*p,v=lo[1]+(j+0.5)*p; let t0=-1/0,t1=1/0;
    for(let k2=0;k2<3;k2++){ const o=u*F.U[k2]+v*F.V[k2],d=F.A[k2];
      if(Math.abs(d)<1e-9){ if(o<B[k2][0]||o>B[k2][1])t1=-1/0; }
      else{ const a=(B[k2][0]-o)/d,b=(B[k2][1]-o)/d; t0=Math.max(t0,Math.min(a,b)); t1=Math.min(t1,Math.max(a,b)); } }
    h[j*nx+i]=t1>t0?t1:bas;
  }
  m={pas:p,pz:hi[2]-bas,nx:nx,ny:ny,nz:1,n:nc,ox:lo[0],oy:lo[1],oz:bas,alive:new Uint8Array(nc),h:h,nrm:null,wn:null,sx1:hi[0],sy1:hi[1],sz1:hi[2],full:hi[2],A:F.A,U:F.U,V:F.V};
  faoCollBmBuild(m); Q.byKey[k]=m; Q.list.push(m); return m;
}
function faoCollLoc(m,P){ // repère du posage → repère de la carte
  return m.A?{x:P.x*m.U[0]+P.y*m.U[1]+P.z*m.U[2],y:P.x*m.V[0]+P.y*m.V[1]+P.z*m.V[2],z:P.x*m.A[0]+P.y*m.A[1]+P.z*m.A[2]}:P;
}
function faoCollGlo(m,P){
  return m.A?{x:P.x*m.U[0]+P.y*m.V[0]+P.z*m.A[0],y:P.x*m.U[1]+P.y*m.V[1]+P.z*m.A[1],z:P.x*m.U[2]+P.y*m.V[2]+P.z*m.A[2]}:P;
}
function faoCollBout(r,cr,tp){ // profil du bout de la fraise : cote depuis la pointe au rayon rho (comme faoCollCutAt)
  const c=Math.min(Math.max(+cr||0,0),r),T=(tp&&tp.length>1)?tp:null;
  return function(rho){ const u=rho-(r-c); return T?faoTipZAt(T,rho):(c>0&&u>0?c-Math.sqrt(Math.max(0,c*c-u*u)):0); };
}
function faoCollReste(Q,m,x,y,z){
  // le point (repère de la carte m) est-il encore dans la matière pour le brut et les autres cartes ?
  // Une autre carte taillée ne compte que si ses voisines à une maille le disent aussi : ses bords sont en escalier.
  const P=faoCollGlo(m,{x:x,y:y,z:z}),g=Q.g;
  if(P.x<g.ox||P.x>g.sx1||P.y<g.oy||P.y>g.sy1||P.z<g.oz||P.z>g.sz1)return false;
  for(let k=0;k<Q.list.length;k++){
    const c=Q.list[k]; if(c===m||(k&&!c.taille))continue; // jamais taillée : c'est la boîte, déjà vue
    const L=faoCollLoc(c,P),e=c.taille?c.pas:0;
    for(let q=0;q<(e?5:1);q++){
      const i=Math.floor((L.x+(q===1?e:q===2?-e:0)-c.ox)/c.pas),j=Math.floor((L.y+(q===3?e:q===4?-e:0)-c.oy)/c.pas);
      if(i<0||j<0||i>=c.nx||j>=c.ny){ if(q)continue; return false; }
      if(L.z>c.h[j*c.nx+i]-1e-4)return false;
    }
  }
  return true;
}
function faoCollVrai(Q,m,hit,x,y,z,r0,r1,prof,seuil){
  // contact annoncé par la carte m seule : plus grande interférence avec la matière qui reste vraiment, ou null
  if(!hit||(Q.list.length===1&&!m.A))return hit;
  const p=m.pas,i0=Math.max(0,Math.floor((x-r1-m.ox)/p)),i1=Math.min(m.nx-1,Math.floor((x+r1-m.ox)/p));
  const j0=Math.max(0,Math.floor((y-r1-m.oy)/p)),j1=Math.min(m.ny-1,Math.floor((y+r1-m.oy)/p));
  let best=null;
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
    const u=m.ox+(i+0.5)*p,v=m.oy+(j+0.5)*p,rho=Math.hypot(u-x,v-y); if(rho>r1||rho<=r0)continue;
    const top=m.h[j*m.nx+i]; if(top<=m.oz)continue;
    const zr=prof(rho),bas=z+zr,mini=best?best.d:seuil;
    for(let w=top-1e-3;w-bas>mini;w-=p)if(faoCollReste(Q,m,u,v,w)){ best={d:w-bas,zr:zr}; break; }
  }
  return best?{d:best.d,part:hit.part==='cut'?'cut':best.zr>=prof.zHold-1e-6?'holder':'shank'}:null;
}
function faoCollisionCheck(setup,seq){
  const I=faoCollisionIt(setup,seq); let k=I.next(); while(!k.done)k=I.next(); return k.value;
}
function* faoCollisionIt(setup,seq){
  // V1.36.0 : le même contrôle, qui rend la main tous les 1 000 segments (pupitre : un programme de 150 000
  // lignes prend plusieurs secondes, l'écran doit rester vivant). Rend la part déjà faite, de 0 à 1.
  // Rejoue tout le posage ; renvoie {hits:[…par opération…], n, ms, approx}.
  // hits[k] = {op, idx (rang dans le posage), part, d (interférence maxi, mm), n (pas en collision),
  //            x,y,z,t (premier contact : pointe outil et instant de la simulation), rapid, approx}
  const t0=Date.now();
  const b=seq||faoViewerBuild(setup);
  const res={hits:[],n:0,ms:0,approx:false,pts:b.pts.length};
  const g=faoCollGrid(faoStock(),setup);
  if(!g||b.pts.length<2)return res;
  const ups=new Map();
  const upOf=function(T){ if(!T)return null; let u=ups.get(T); if(!u){ u=faoToolUpper(T,faoHolderById(setup,T.holderId)); ups.set(T,u); } return u; };
  const ops=(setup.ops||[]);
  const byOp=new Map(),byCut=new Map(); // rapides de la fraise dans la matière : contact à part (V1.5.31)
  const note=function(i,f,P,hit,approx){
    // b.gr (pupitre, V1.36.0) : un contact par LIGNE du programme au lieu d'un par opération
    const op=b.po[i+1],M=hit.part==='cut'?byCut:byOp,cle=b.gr?b.gr[i+1]:op;
    let h=M.get(cle);
    if(!h){ h={op:op,idx:ops.indexOf(op),part:hit.part,d:0,n:0,x:P.x,y:P.y,z:P.z,
      t:b.times[i]+(b.times[i+1]-b.times[i])*f,rapid:!!b.pts[i+1].r,approx:!!approx,tool:b.tl[i+1]}; M.set(cle,h); res.hits.push(h); }
    h.n++; res.n++;
    if(hit.d>h.d){ h.d=hit.d; h.part=hit.part; }
    if(approx)res.approx=true;
  };
  const step=Math.max(1,g.pas);
  // pupitre : cartes par orientation dès qu'un point est incliné ; sinon rien ne change
  const Q=b.gr&&b.pts.some(function(p){ return p.ax&&!p.pv; })?faoCollPlans(g):null;
  const profs=new Map(),profDe=function(up){ let f=profs.get(up); if(!f){ f=function(rho){ return faoUpperZAt(up,rho); }; f.zHold=up.zHold; profs.set(up,f); } return f; };
  for(let i=0;i+1<b.pts.length;i++){
    if(i%1000===999)yield i/b.pts.length;
    let a=b.pts[i],c=b.pts[i+1],ax=c.ax||null;
    const up=upOf(b.tl[i+1]);
    if(Q&&c.pv)continue; // le plateau tourne, fraise dégagée
    const m=Q&&ax?faoCollPlanDe(Q,ax):g;
    if(m!==g){ const A=faoCollLoc(m,a),C=faoCollLoc(m,c); a={x:A.x,y:A.y,z:A.z}; c={x:C.x,y:C.y,z:C.z,r:c.r}; ax=null; }
    const vrai=function(h,P){ return !Q||!h?h:faoCollVrai(Q,m,h,P.x,P.y,P.z,up.rCut+m.pas,up.rMax,profDe(up),FAO_COLL_TOL); };
    const L=Math.hypot(c.x-a.x,c.y-a.y,c.z-a.z);
    const n=Math.max(1,Math.ceil(L/step));
    const r=((isFinite(b.dd[i+1])&&b.dd[i+1]>0)?b.dd[i+1]:10)/2;
    // V1.5.31 : rapide de la partie coupante dans la matière (casse d'outil) — hors 3 tailles et inclinées
    // pupitre : une remontée droite n'entre jamais plus dans la matière (suite d'un rapide déjà signalé)
    const monte=b.gr&&(m===g?c.x===a.x&&c.y===a.y:Math.abs(c.x-a.x)+Math.abs(c.y-a.y)<1e-6)&&c.z>=a.z;
    if(c.r&&!ax&&!monte&&Math.min(a.z,c.z)<m.full-0.2&&!(b.tp[i+1]&&b.tp[i+1].slot)){
      const nc=Math.max(1,Math.ceil(L/Math.max(0.25,m.pas*0.5)));
      let h1=null; // pupitre : tout le rapide est lu, pour donner sa vraie profondeur
      for(let s=1;s<=nc;s++){const f=s/nc,W={x:a.x+(c.x-a.x)*f,y:a.y+(c.y-a.y)*f,z:a.z+(c.z-a.z)*f};
        let hc=faoCollCutAt(m,r,b.cr[i+1]||0,W.x,W.y,W.z,b.tp[i+1]);
        if(hc&&Q)hc=faoCollVrai(Q,m,hc,W.x,W.y,W.z,-1,r-1.5*m.pas,faoCollBout(r,b.cr[i+1]||0,b.tp[i+1]),0.2);
        if(hc&&!b.gr){note(i,f,W,hc,false);break;}
        if(hc){ if(!h1)h1={f:f,Q:W,d:hc.d}; else h1.d=Math.max(h1.d,hc.d); }}
      if(h1)note(i,h1.f,faoCollGlo(m,h1.Q),{d:h1.d,part:'cut'},false);
    }
    // tout le segment au-dessus du brut : rien à contrôler (la taille se fait d'un seul coup)
    const far=!up||(!ax&&Math.min(a.z,c.z)+up.pts[0][1]>=m.full);
    if(!c.r&&!ax)m.taille=true;
    if(far||ax){
      if(!c.r&&!ax)faoCollCarve(m,a.x,a.y,a.z,c.x,c.y,c.z,r,b.cr[i+1]||0,b.tp[i+1]);
      if(!ax||!up)continue;
    }
    for(let s=0;s<n;s++){
      const f0=s/n,f1=(s+1)/n;
      const P={x:a.x+(c.x-a.x)*f0,y:a.y+(c.y-a.y)*f0,z:a.z+(c.z-a.z)*f0};
      const W={x:a.x+(c.x-a.x)*f1,y:a.y+(c.y-a.y)*f1,z:a.z+(c.z-a.z)*f1};
      if(ax){ const hx=faoCollAtAx(g,up,W,ax); if(hx)note(i,f1,W,hx,true); continue; }
      // le porte-outil arrive AVANT la fraise sur la matière qui est devant : contrôle, puis taille
      const h0=(s===0)?vrai(faoCollAt(m,up,P.x,P.y,P.z),P):null; if(h0)note(i,f0,faoCollGlo(m,P),h0,false);
      if(!c.r)faoCollCarve(m,P.x,P.y,P.z,W.x,W.y,W.z,r,b.cr[i+1]||0,b.tp[i+1]);
      const h1=vrai(faoCollAt(m,up,W.x,W.y,W.z),W); if(h1)note(i,f1,faoCollGlo(m,W),h1,false);
    }
  }
  res.ms=Date.now()-t0;
  return res;
}
function faoCollText(res,setup){
  // Résumé en une phrase pour la barre d'état.
  if(!res.hits.length)return 'Collisions : aucune — le porte-outil et la queue ne touchent jamais la matière, aucun rapide dans la matière.';
  const fr=function(v){ return String(Math.round(v*10)/10).replace('.',','); };
  const L=res.hits.map(function(h){
    return 'n° '+(h.idx+1)+' « '+faoOpShortLabel(h.op)+' » T'+((h.tool&&h.tool.num)||'?')+' : '
      +(h.part==='holder'?'porte-outil':h.part==='cut'?'fraise':'queue')+' dans la matière de '+fr(h.d)+' mm'+(h.rapid?' (en rapide)':'')+(h.approx?' (inclinée, à confirmer)':''); });
  return '⚠ Collision sur '+res.hits.length+' opération(s) — '+L.join(' ; ');
}
/* ----- simulation : outil aux vraies longueurs, porte-outil réel, bouton « Collisions » ----- */
let faoVwCollBtn=null;
function faoViewerUpperSync(vw,i2){
  // L'outil affiché prend la longueur de coupe réelle et, au-dessus, la silhouette de la fiche
  // (queue + porte-outil) à la place du cylindre gris de taille fixe. Renvoie la silhouette.
  const T=vw.tl&&vw.tl[i2]; if(!T)return null;
  let up=null;try{ up=faoToolUpper(T,faoHolderById(faoSetup(),T.holderId)); }catch(e){ return null; }
  vw.toolH=up.bodyH;
  if(up.sig===vw.upSig)return up;
  vw.upSig=up.sig;
  try{
    const pts=[new THREE.Vector2(0,up.pts[0][1])].concat(up.pts.map(function(p){return new THREE.Vector2(p[0],p[1]);}),[new THREE.Vector2(0,up.top)]);
    const m=new THREE.Mesh(new THREE.LatheGeometry(pts,32),new THREE.MeshPhongMaterial({color:0x676c75,flatShading:true}));
    m.raycast=function(){}; m.rotation.x=Math.PI/2;
    m.userData.reel=true;
    if(vw.toolHold){ try{ vw.tool.remove(vw.toolHold); }catch(e){} faoViewerToolDispose(vw.toolHold); }
    vw.tool.add(m); vw.toolHold=m; m.visible=!faoVwHideHold;
  }catch(e){}
  return up;
}
function faoViewerCollClear(vw){
  try{ if(vw&&vw.collMarks){ faoDel3D(vw.collMarks); faoViewerToolDispose(vw.collMarks); } }catch(e){}
  if(vw){ vw.collMarks=null; vw.coll=null; vw.collNext=0; }
}
function faoViewerCollGo(vw,k){
  // Amène la simulation à l'instant du contact n° k (pause) — la matière est rejouée jusque-là.
  const h=vw.coll.hits[k]; if(!h)return;
  faoViewerPause();
  if(h.t<vw.t)faoViewerStop();
  vw.t=Math.min(vw.T,h.t);
  faoViewerApply(); faoViewerBarUpdate();
}
function faoViewerCollRun(){
  // Bouton « Collisions » : 1er clic = contrôle complet + repères rouges ; clics suivants = contact suivant.
  const vw=faoVw; if(!vw)return null;
  try{
    if(!vw.coll){
      faoViewerMsg('Collisions : contrôle du porte-outil en cours…');
      const setup=faoSetup();
      vw.coll=faoCollisionCheck(setup);
      vw.collNext=0;
      try{
        const G=new THREE.Group(); G.name='faoCollMarks';
        vw.coll.hits.forEach(function(h){
          const m=new THREE.Mesh(new THREE.SphereGeometry(Math.max(1.5,((h.tool&&+h.tool.d)||6)*0.3),16,12),
            new THREE.MeshBasicMaterial({color:0xff3b30,transparent:true,opacity:.85,depthTest:false}));
          m.raycast=function(){}; m.renderOrder=999; m.position.set(h.x,h.y,h.z); G.add(m); });
        vw.collMarks=G; faoAdd3D(G);
      }catch(e){}
      faoViewerMsg(faoCollText(vw.coll,setup)+(vw.coll.hits.length?' — recliquez pour aller au contact.':''));
    }else if(vw.coll.hits.length){
      const k=vw.collNext%vw.coll.hits.length; vw.collNext=k+1;
      faoViewerCollGo(vw,k);
      const h=vw.coll.hits[k];
      faoViewerMsg('Collision '+(k+1)+'/'+vw.coll.hits.length+' — opération n° '+(h.idx+1)+' « '+faoOpShortLabel(h.op)+' » : '
        +(h.part==='holder'?'le porte-outil':h.part==='cut'?'la fraise (en rapide)':'la queue')+' entre dans la matière ('+String(Math.round(h.d*10)/10).replace('.',',')+' mm au pire).');
    }else faoViewerMsg(faoCollText(vw.coll,faoSetup()));
    faoViewerCollBtnUpdate();
    return vw.coll;
  }catch(e){ faoViewerMsg('Collisions : contrôle impossible ('+((e&&e.message)||e)+')'); return null; }
}
function faoViewerCollBtnUpdate(){
  try{
    const b=faoVwCollBtn; if(!b)return;
    const c=faoVw&&faoVw.coll;
    b.textContent=!c?'⚠ Collisions':(c.hits.length?('⚠ '+c.hits.length+' collision'+(c.hits.length>1?'s':'')):'✓ 0 collision');
    b.style.color=!c?'':(c.hits.length?'#ff453a':'#30d158');
  }catch(e){}
}
