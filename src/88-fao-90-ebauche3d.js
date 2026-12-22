/* ================= 3D : ébauche par tranches + finition iso-géodésique ================= */
// Maillage plan : {v:[[x,y,z]], t:[[a,b,c]]} — aucune dépendance THREE : tout ce
// bloc est pur et testé en Node sur maillages synthétiques. Le lien avec la
// scène (faoActiveMesh) est le seul point navigateur.
// Ébauche : tranches Z (faoLevels) + vidage scanline par tranche — pas de
// librairie de clipping : pour chaque ligne Y on intersecte la section (impair),
// on rétracte de r+laisse, on zigzague en continu (l'air coupé, jamais de rapide
// dans la matière ; les retracts inter-passes viendront en optimisation).
// Finition : champ de distances géodésiques approché (Dijkstra sur les arêtes)
// depuis le sommet + iso-courbes à pas 3D constant (feston régulier), sorties en
// centre outil (contact + normale×R). Approximation honnête : Dijkstra/arêtes,
// pas MMP/exact — largement suffisante en finition.

function faoMeshFromBody(b,maxTri){
  // BufferGeometry (indexée ou non) -> maillage plan soudé, en coordonnées pièce.
  try{
    if(!b||!b.mesh||!b.mesh.geometry)return null;
    const g=b.mesh.geometry, pos=g.attributes&&g.attributes.position;
    if(!pos||!pos.count||!pos.array)return null;
    const arr=pos.array, idx=g.index&&g.index.array?g.index.array:null;
    const m=b.mesh.matrixWorld, M=m&&m.elements?m.elements:null;
    const P=function(i){
      let x=arr[i*3],y=arr[i*3+1],z=arr[i*3+2];
      if(M){
        const nx=M[0]*x+M[4]*y+M[8]*z+M[12], ny=M[1]*x+M[5]*y+M[9]*z+M[13],
              nz=M[2]*x+M[6]*y+M[10]*z+M[14], w=M[3]*x+M[7]*y+M[11]*z+M[15]||1;
        x=nx/w; y=ny/w; z=nz/w;
      }
      return [x,y,z];
    };
    const ntri=idx?idx.length/3:pos.count/3;
    if(!(ntri>0)||ntri>(maxTri>0?maxTri:120000))return null; // garde-fou : trop lourd pour le navigateur
    const v=[], t=[], map={};
    const W=function(p){
      const k=p[0].toFixed(4)+','+p[1].toFixed(4)+','+p[2].toFixed(4);
      let j=map[k];
      if(j===undefined){ j=v.length; v.push(p); map[k]=j; }
      return j;
    };
    for(let k=0;k<ntri;k++){
      const a=idx?idx[k*3]:k*3, b2=idx?idx[k*3+1]:k*3+1, c=idx?idx[k*3+2]:k*3+2;
      t.push([W(P(a)),W(P(b2)),W(P(c))]);
    }
    if(!v.length||!t.length)return null;
    return {v:v,t:t};
  }catch(e){ return null; }
}
// 2026-10-14-009 : maillage FIN par corps (Finition), en cache comme l'autre.
let faoBodyMeshFineMap=null;
try{ faoBodyMeshFineMap=new WeakMap(); }catch(e){}
function faoMeshFromBodyFineCached(b){
  if(typeof faoMeshFromBodyFine!=='function')return null;
  if(faoBodyMeshFineMap){ const e=faoBodyMeshFineMap.get(b); if(e)return e; }
  let m=null;
  try{ m=faoMeshFromBodyFine(b); }catch(e){ m=null; }
  if(m&&faoBodyMeshFineMap){ try{ faoBodyMeshFineMap.set(b,m); }catch(e){} }
  return m;
}
// 2026-10-22-009 : maillage intermédiaire (ébauche 3D, contour profil)
let faoBodyMeshMidMap=null;
try{ faoBodyMeshMidMap=new WeakMap(); }catch(e){}
function faoMeshFromBodyMidCached(b){
  if(typeof faoMeshFromBodyMid!=='function')return null;
  if(faoBodyMeshMidMap){ const e=faoBodyMeshMidMap.get(b); if(e)return e; }
  let m=null;
  try{ m=faoMeshFromBodyMid(b); }catch(e){ m=null; }
  if(m&&faoBodyMeshMidMap){ try{ faoBodyMeshMidMap.set(b,m); }catch(e){} }
  return m;
}
function faoActiveMesh(setup,fine){
  // Fusion des corps du MODÈLE du posage (setup.bodies : 'all' ou [ids]).
  // fine (2026-10-14-009) : maillage FIN de finition (congés lisses), repli
  // sur le maillage d'outillage si indisponible.
  try{
    if(typeof bodies==='undefined'||!bodies||!bodies.length)return null;
    const only=(setup&&Array.isArray(setup.bodies))?setup.bodies:null;
    const V=[], T=[];
    let x0=1/0,y0=1/0,z0=1/0,x1=-1/0,y1=-1/0,z1=-1/0, n=0;
    // V1.5.10 : corps FAO « Matière de la pièce » — fusionnés (noyau) au premier corps usiné ;
    // repli : leurs triangles ajoutés (src/89-fao-murs.js)
    let fill=(typeof faoFillList==='function'&&setup)?faoFillList(setup).length>0:false;
    for(let bi=0;bi<bodies.length;bi++){
      let b=bodies[bi];
      if(!b||b.ghost||b.visible===false)continue;
      if(only&&only.indexOf(b.id)<0)continue;
      b=faoCorpsFao(setup,b); // V1.5.33 : posage « sans perçages ni chanfreins » (src/89-fao-sans-details.js)
      // fine : true = fin (finition), 'mid' = intermédiaire (ébauche, profil)
      let mm=null;
      if(fill){ mm=faoFillMeshFor(setup,b,fine); if(mm)fill=false; }
      if(!mm)mm=(fine==='mid'?faoMeshFromBodyMidCached(b):(fine&&faoMeshFromBodyFineCached(b)))||faoMeshFromBodyCached(b);
      if(!mm)continue;
      const off=V.length;
      for(let i=0;i<mm.v.length;i++){ const p=mm.v[i]; V.push(p);
        if(p[0]<x0)x0=p[0]; if(p[1]<y0)y0=p[1]; if(p[2]<z0)z0=p[2];
        if(p[0]>x1)x1=p[0]; if(p[1]>y1)y1=p[1]; if(p[2]>z1)z1=p[2]; }
      for(let i=0;i<mm.t.length;i++)T.push([mm.t[i][0]+off,mm.t[i][1]+off,mm.t[i][2]+off]);
      n++;
      if(T.length>(fine?600000:120000))return null;
    }
    if(fill&&n){ try{ const R=faoFillMeshRaw(setup); if(R){ const off=V.length;
      R.v.forEach(function(p){ V.push(p); if(p[0]<x0)x0=p[0]; if(p[1]<y0)y0=p[1]; if(p[2]<z0)z0=p[2]; if(p[0]>x1)x1=p[0]; if(p[1]>y1)y1=p[1]; if(p[2]>z1)z1=p[2]; });
      R.t.forEach(function(t){ T.push([t[0]+off,t[1]+off,t[2]+off]); }); } }catch(e){} }
    if(!n||!V.length)return null;
    // 2026-10-16-019 : repère orienté du posage → maillage dans SES coordonnées
    const F=faoFrame(setup);
    if(!F.id){ const W=V.map(function(p){return faoToF(F,p);}); return {mesh:{v:W,t:T}, box:faoBoxOfVerts(W)}; }
    return {mesh:{v:V,t:T}, box:{x0:x0,y0:y0,z0:z0,x1:x1,y1:y1,z1:z1}};
  }catch(e){ return null; }
}
function faoMeshNormals(mesh){
  // Normales aux sommets, pondérées par l'aire (robuste aux soupes de triangles).
  const n=[]; let i;
  for(i=0;i<mesh.v.length;i++)n.push([0,0,0]);
  for(i=0;i<mesh.t.length;i++){
    const a=mesh.v[mesh.t[i][0]], b=mesh.v[mesh.t[i][1]], c=mesh.v[mesh.t[i][2]];
    const ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2], wx=c[0]-a[0], wy=c[1]-a[1], wz=c[2]-a[2];
    const nx=uy*wz-uz*wy, ny=uz*wx-ux*wz, nz=ux*wy-uy*wx;
    [[mesh.t[i][0]],[mesh.t[i][1]],[mesh.t[i][2]]].forEach(function(q){
      n[q[0]][0]+=nx; n[q[0]][1]+=ny; n[q[0]][2]+=nz; });
  }
  for(i=0;i<n.length;i++){
    const l=Math.hypot(n[i][0],n[i][1],n[i][2])||1;
    n[i]=[n[i][0]/l,n[i][1]/l,n[i][2]/l];
  }
  return n;
}
function faoSliceZ(mesh,z){
  // Intersection maillage/plan Z -> segments 2D [[x1,y1,x2,y2]].
  // Les deux sens de contact sommet/plan sont traités (un niveau pile sur un
  // plan de faces — fond de poche, embase — sortait vide avant : le brut
  // complet était alors usiné à travers la pièce).
  // 2026-10-13-002 : chemins scalaires sans tableaux intermédiaires ni
  // closures par face (règles strictement identiques : mêmes cas de contact,
  // mêmes tests, dédups < 1e-7) — cette fonction tourne ~160 fois par
  // colonne × dizaines de milliers de faces sur pièce réaliste.
  const segs=[], e=1e-9, T=mesh.t, V=mesh.v;
  let ax=0,ay=0,bx=0,by=0,n=0;
  const pushp=function(px,py){
    if(n===0){ax=px;ay=py;n=1;return;}
    if(n>1)return; // 3e point distinct : uq[2] inutilisé comme avant
    const dx=px-ax,dy=py-ay;
    if(dx*dx+dy*dy<1e-14)return; // doublon (hypot < 1e-7)
    bx=px;by=py;n=2;
  };
  // 2026-10-15-001 : SOMMET PILE SUR LE PLAN = « dessous » (section = limite
  // par AU-DESSUS, z+0). L'ancien traitement des deux sens de contact
  // produisait, au Z exact d'une face horizontale (épaulement à 26), des
  // segments en double qui INVERSAIENT la parité : le centre d'une poche
  // voisine devenait « matière » dans l'ombre et son fond (24) n'était jamais
  // usiné. Règle unique : 0 ou 2 croisements par triangle, section étanche ;
  // une face horizontale au plan n'est pas coupée (on lit juste au-dessus).
  for(let i=0;i<T.length;i++){
    const t=T[i], a=V[t[0]], b=V[t[1]], c=V[t[2]];
    let da=a[2]-z, db=b[2]-z, dc=c[2]-z;
    if(da<=e&&da>=-e)da=-e; if(db<=e&&db>=-e)db=-e; if(dc<=e&&dc>=-e)dc=-e;
    let s;
    n=0;
    if((da<0)!==(db<0)){ s=da/(da-db); pushp(a[0]+(b[0]-a[0])*s,a[1]+(b[1]-a[1])*s); }
    if((db<0)!==(dc<0)){ s=db/(db-dc); pushp(b[0]+(c[0]-b[0])*s,b[1]+(c[1]-b[1])*s); }
    if((dc<0)!==(da<0)){ s=dc/(dc-da); pushp(c[0]+(a[0]-c[0])*s,c[1]+(a[1]-c[1])*s); }
    if(n===2)segs.push([ax,ay,bx,by]);
  }
  return segs;
}
function faoScanIntervals(segs,y){
  // V1.35.15 : mêmes intervalles que faoScanIntervals0 (lecture complète, ci-dessous), mais les
  // croisements ne sont cherchés que dans la bande en Y de la ligne (index de faoSliceHit). Mesure
  // sur une pièce à poches adaptatives : 13 s des 36 s de l'ébauche 3D se passaient ici, chaque
  // ligne de balayage relisant tous les segments de la section. Les abscisses sont triées ensuite :
  // l'ordre de lecture ne compte pas.
  const I=isFinite(y)?faoSliceHitIdxPour(segs):null;
  if(!I)return faoScanIntervals0(segs,y);
  const rDeb=I.rDeb,rSeg=I.rSeg,ny=I.ny;
  let yy=y,xs=[];
  for(let essai=0;essai<4;essai++){
    yy=y+[0,1e-4,-1e-4,3e-4][essai];xs=[];const Y=faoScanY(yy);
    let j=Math.floor((yy-I.y0)/I.c);
    if(j<0)j=0; else if(j>ny-1)j=ny-1;
    for(let q=rDeb[j],fin=rDeb[j+1];q<fin;q++){
      const s=segs[rSeg[q]];
      if(faoScanCut(s[1],s[3],Y))xs.push(faoScanX(s[0],s[1],s[2],s[3],yy));
    }
    if(!(xs.length%2))break;
  }
  xs.sort(function(a,b){return a-b;});
  const out=[];
  for(let i=0;i+1<xs.length;i+=2){
    if(xs[i+1]-xs[i]>1e-7)out.push([xs[i],xs[i+1]]);
  }
  return out;
}
function faoScanIntervals0(segs,y){
  // Ligne Y -> intervalles matière [xa,xb] (règle impair, tol 1e-7).
  // Décalage epsilon : une ligne passant EXACTEMENT par des sommets de section
  // compterait chaque contact double et annulerait les paires (cas systématique
  // en test : y=5 sur une boîte 0..10).
  // V1.5.32 : balayage robuste (faoScanCut) ; nombre impair (contour mal fermé) : ligne reprise un peu à côté
  let yy=y,xs=[];
  for(let essai=0;essai<4;essai++){
    yy=y+[0,1e-4,-1e-4,3e-4][essai];xs=[];const Y=faoScanY(yy);
    for(let i=0;i<segs.length;i++){
      const s=segs[i];
      if(faoScanCut(s[1],s[3],Y))xs.push(faoScanX(s[0],s[1],s[2],s[3],yy));
    }
    if(!(xs.length%2))break;
  }
  xs.sort(function(a,b){return a-b;});
  const out=[];
  for(let i=0;i+1<xs.length;i+=2){
    if(xs[i+1]-xs[i]>1e-7)out.push([xs[i],xs[i+1]]);
  }
  return out;
}
/* ----- entrées douces : hélice (descente circulaire) ou rampe (biais) ----- */
// Jamais de plongée verticale dans la matière : l'hélice creuse sa place quand
// la largeur le permet, sinon la rampe descend en avançant (avance plongée).
// L'hélice attaque TOUJOURS hors matière, 2 mm au-dessus de la matière
// restante : faoHelixSpot (matière du maillage) + plancher hFloor côté
// ébauche 3D (face d'entrée de la passe + 2 mm — le maillage ne voit ni le
// brut ni la matière des passes précédentes).
let faoSliceCache=null;
function faoSliceZCached(mesh,z){
  // 2026-10-13-002 : slot AUTO-INITIÉ — hors du batch 2.5D (où faoSliceCache
  // est posé puis nullifié), la colonne de liaison de la CRÊTES CONSTANTES
  // recomposait jusqu'à ~160 tranches planes PAR HAUTEUR SANS JAMAIS CACHER :
  // 17 001 coupes pleines maillage = ~2 min sur une pièce 38k tris (faoSliceZ
  // est pur : mémoïsation strictement équivalente). Le slot unique saute de
  // lui-même dès qu'un autre maillage est utilisé (même forme qu'avant).
  const k=Math.round(z*1000)/1000;
  if(!faoSliceCache||faoSliceCache.mesh!==mesh)faoSliceCache={mesh:mesh,map:{}};
  const hit=faoSliceCache.map[k];
  if(hit)return hit;
  const s=faoSliceZ(mesh,z);
  faoSliceCache.map[k]=s;
  return s;
}
function faoSliceHit0(segs,cx,cy,clear){
  // Le disque de dégagement [clear] autour du point touche-t-il la section ?
  for(let i=0;i<segs.length;i++){
    const s=segs[i];
    const dx=s[2]-s[0], dy=s[3]-s[1], l2=dx*dx+dy*dy;
    let t=l2>1e-12?((cx-s[0])*dx+(cy-s[1])*dy)/l2:0;
    t=Math.max(0,Math.min(1,t));
    if(Math.hypot(cx-(s[0]+dx*t),cy-(s[1]+dy*t))<clear)return true;
  }
  let left=0;
  for(let essai=0;essai<4;essai++){ // V1.5.32 : balayage robuste, reprise à côté si impair
    const yy=cy+[0,1e-4,-1e-4,3e-4][essai],Y=faoScanY(yy);let n=0;left=0;
    for(let i=0;i<segs.length;i++){
      const s=segs[i];
      if(faoScanCut(s[1],s[3],Y)){n++;if(faoScanX(s[0],s[1],s[2],s[3],yy)<cx-1e-9)left++;}
    }
    if(!(n%2))break;
  }
  return (left%2)===1;
}
/* ----- V1.35.13 : index de faoSliceHit -----
   Fred (22/12, « dans Fusion l'ébauche 3D est faite sur 24 cœurs ») : mesure sur une grande pièce,
   22 s des 30 s d'assemblage de l'ébauche 3D se passaient ici. La hauteur de matière sous un
   rapide (pathMatTop → faoHelixSpot) pose la question des centaines de milliers de fois à la même
   section, et chaque réponse relisait TOUS ses segments.
   Même réponse, au bit près : les mêmes expressions sont évaluées, mais seulement sur les
   segments qui peuvent compter — cases d'une grille pour la distance, bandes en Y pour la parité
   (bornes élargies : le tri ne décide rien, il écarte ce qui ne peut pas répondre oui).
   L'index n'est bâti qu'à la 6e question posée au même tableau (les sections de passage n'en
   paient pas le prix) et refait si le tableau a changé de longueur. */
const faoSliceHitCache=(typeof WeakMap!=='undefined')?new WeakMap():null;
const FAO_SLICE_HIT_MIN=48,FAO_SLICE_HIT_APRES=5;
function faoSliceHitIdx(segs){
  const N=segs.length;
  let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;
  for(let i=0;i<N;i++){
    const s=segs[i],ax=s[0],ay=s[1],bx=s[2],by=s[3];
    if(!(isFinite(ax)&&isFinite(ay)&&isFinite(bx)&&isFinite(by)))return null;
    if(ax<x0)x0=ax; if(bx<x0)x0=bx; if(ax>x1)x1=ax; if(bx>x1)x1=bx;
    if(ay<y0)y0=ay; if(by<y0)y0=by; if(ay>y1)y1=ay; if(by>y1)y1=by;
  }
  const m=1e-5; // marge des bornes : bien plus que les arrondis (1e-6 du balayage, 1e-9 des distances)
  x0-=m; y0-=m; x1+=m; y1+=m;
  const W=x1-x0,H=y1-y0;
  let c=Math.sqrt(W*H/N)*1.5;
  if(!(c>0.25))c=0.25;
  while((W/c+1)*(H/c+1)>4*N+64)c*=1.5;
  const nx=Math.floor(W/c)+1,ny=Math.floor(H/c)+1;
  // deux passes : compte puis remplissage (cases : boîte du segment ; bandes : étendue en Y)
  const cDeb=new Int32Array(nx*ny+1),rDeb=new Int32Array(ny+1);
  const bornes=new Int32Array(N*4);
  for(let i=0;i<N;i++){
    const s=segs[i];
    let i0=Math.floor((Math.min(s[0],s[2])-m-x0)/c),i1=Math.floor((Math.max(s[0],s[2])+m-x0)/c);
    let j0=Math.floor((Math.min(s[1],s[3])-m-y0)/c),j1=Math.floor((Math.max(s[1],s[3])+m-y0)/c);
    if(i0<0)i0=0; if(i1>nx-1)i1=nx-1; if(j0<0)j0=0; if(j1>ny-1)j1=ny-1;
    bornes[4*i]=i0; bornes[4*i+1]=i1; bornes[4*i+2]=j0; bornes[4*i+3]=j1;
    for(let j=j0;j<=j1;j++){ rDeb[j+1]++; for(let k=i0;k<=i1;k++)cDeb[j*nx+k+1]++; }
  }
  for(let k=0;k<nx*ny;k++)cDeb[k+1]+=cDeb[k];
  for(let j=0;j<ny;j++)rDeb[j+1]+=rDeb[j];
  const cSeg=new Int32Array(cDeb[nx*ny]),rSeg=new Int32Array(rDeb[ny]);
  const cPos=cDeb.slice(0,nx*ny),rPos=rDeb.slice(0,ny);
  for(let i=0;i<N;i++){
    const i0=bornes[4*i],i1=bornes[4*i+1],j0=bornes[4*i+2],j1=bornes[4*i+3];
    for(let j=j0;j<=j1;j++){ rSeg[rPos[j]++]=i; for(let k=i0;k<=i1;k++)cSeg[cPos[j*nx+k]++]=i; }
  }
  return {N:N,x0:x0,y0:y0,c:c,nx:nx,ny:ny,cDeb:cDeb,cSeg:cSeg,rDeb:rDeb,rSeg:rSeg};
}
function faoSliceHitIdxPour(segs){
  // Index du tableau, ou null tant qu'il ne sert pas : petite section, premières questions,
  // valeurs non finies. Partagé par faoSliceHit et faoScanIntervals (V1.35.15).
  const N=segs.length;
  if(!faoSliceHitCache||N<FAO_SLICE_HIT_MIN)return null;
  let I=faoSliceHitCache.get(segs);
  if(I===undefined||(I!==null&&typeof I==='object'&&I.N!==N)){ faoSliceHitCache.set(segs,1); return null; }
  if(typeof I==='number'){
    if(I<FAO_SLICE_HIT_APRES){ faoSliceHitCache.set(segs,I+1); return null; }
    I=faoSliceHitIdx(segs); faoSliceHitCache.set(segs,I);
  }
  return I;
}
function faoSliceHit(segs,cx,cy,clear){
  // Le disque de dégagement [clear] autour du point touche-t-il la section ?
  const I=(isFinite(cx)&&isFinite(cy))?faoSliceHitIdxPour(segs):null;
  if(!I)return faoSliceHit0(segs,cx,cy,clear);
  const c=I.c,nx=I.nx,ny=I.ny;
  if(clear>0){ // sinon aucune distance n'est « < clear »
    if(!isFinite(clear))return faoSliceHit0(segs,cx,cy,clear);
    let i0=Math.floor((cx-clear-1e-6-I.x0)/c),i1=Math.floor((cx+clear+1e-6-I.x0)/c);
    let j0=Math.floor((cy-clear-1e-6-I.y0)/c),j1=Math.floor((cy+clear+1e-6-I.y0)/c);
    if(i0<0)i0=0; if(i1>nx-1)i1=nx-1; if(j0<0)j0=0; if(j1>ny-1)j1=ny-1;
    if((i1-i0+1)*(j1-j0+1)>4096)return faoSliceHit0(segs,cx,cy,clear); // disque énorme : autant tout lire
    const cDeb=I.cDeb,cSeg=I.cSeg;
    for(let j=j0;j<=j1;j++)for(let k=i0;k<=i1;k++){
      for(let q=cDeb[j*nx+k],fin=cDeb[j*nx+k+1];q<fin;q++){
        const s=segs[cSeg[q]];
        const dx=s[2]-s[0], dy=s[3]-s[1], l2=dx*dx+dy*dy;
        let t=l2>1e-12?((cx-s[0])*dx+(cy-s[1])*dy)/l2:0;
        t=Math.max(0,Math.min(1,t));
        if(Math.hypot(cx-(s[0]+dx*t),cy-(s[1]+dy*t))<clear)return true;
      }
    }
  }
  const rDeb=I.rDeb,rSeg=I.rSeg;
  let left=0;
  for(let essai=0;essai<4;essai++){ // V1.5.32 : balayage robuste, reprise à côté si impair
    const yy=cy+[0,1e-4,-1e-4,3e-4][essai],Y=faoScanY(yy);let n=0;left=0;
    let j=Math.floor((yy-I.y0)/c);
    if(j<0)j=0; else if(j>ny-1)j=ny-1;
    for(let q=rDeb[j],fin=rDeb[j+1];q<fin;q++){
      const s=segs[rSeg[q]];
      if(faoScanCut(s[1],s[3],Y)){n++;if(faoScanX(s[0],s[1],s[2],s[3],yy)<cx-1e-9)left++;}
    }
    if(!(n%2))break;
  }
  return (left%2)===1;
}
/* Index (hash dense + tranches Y) mémoïsé par tableau de segments : le même
   `segsAll` (construit une fois par niveau) est interrogé 100 000 fois. */
const faoDiscIdxCache=(typeof WeakMap!=='undefined')?new WeakMap():null;
function faoDiscIdx(segs){
  if(!faoDiscIdxCache)return null;
  let idx=faoDiscIdxCache.get(segs);
  if(idx)return idx;
  const H=faoHashBuild(4);
  if(segs.length)faoHashSegs(H,segs);
  const step=1;
  let y0=1/0,y1=-1/0;
  for(let i=0;i<segs.length;i++){
    const a=segs[i][1],b=segs[i][3];
    if(a<y0)y0=a; if(b<y0)y0=b; if(a>y1)y1=a; if(b>y1)y1=b;
  }
  let rows=[],n=1;
  if(segs.length&&y1>=y0){
    n=Math.max(1,Math.ceil((y1-y0)/step)+1);
    rows=new Array(n);
    for(let i=0;i<segs.length;i++){
      const a=segs[i][1],b=segs[i][3];
      if(a===b)continue;
      // V1.5.32 : bornes élargies d'un millionième — le croisement se décide sur les ordonnées recollées
      let i0=Math.floor((Math.min(a,b)-1e-6-y0)/step),i1=Math.floor((Math.max(a,b)+1e-6-y0)/step);
      if(i0<0)i0=0; else if(i0>n-1)i0=n-1;
      if(i1<0)i1=0; else if(i1>n-1)i1=n-1;
      // pack 5 nombres (ax,ay,by,dx,dy) — voir faoDiscClear
      const sg=segs[i],ax=sg[0],ay=sg[1],by=sg[3],dx=sg[2]-sg[0],dy=by-ay;
      for(let k=i0;k<=i1;k++){let arr=rows[k];if(!arr)rows[k]=arr=[];arr.push(ax,ay,by,dx,dy);}
    }
    idx={H:H,rows:rows,n:n,y0:y0,step:step};
  }else idx={H:H,rows:rows,n:1,y0:0,step:step};
  faoDiscIdxCache.set(segs,idx);
  return idx;
}
function faoDiscClear(segs,cx,cy,hr,r){
  // Le disque d'hélice (centre,hr) évite-t-il la pièce (dedans ou à moins
  // de r) ? 8 échantillons sur le cercle, distance euclidienne au contour :
  // un échantillon juste hors matière (aucun croisement en Y) échappait à
  // la vérification et l'hélice plongeait dans la pièce.
  // Même sémantique qu'avant : parité (croisements comptés sur toute la
  // travée Y, sans tri) puis distance min < r-1e-9 — mais via les index.
  const idx=faoDiscIdx(segs);
  // 2026-10-13-002 : hr=0 -> les 8 échantillons du cercle COÏNCIDAIENT (même
  // point testé 8 fois) — une seule passe, strictement équivalente.
  const n8=hr>0?8:1;
  for(let k=0;k<n8;k++){
    const a=k/8*Math.PI*2, xx=cx+hr*Math.cos(a), yy=cy+hr*Math.sin(a), YY=faoScanY(yy);
    let len=0,left=0;
    if(idx&&idx.rows.length){
      let b=Math.floor((yy-idx.y0)/idx.step);
      if(b<0)b=0; else if(b>=idx.n)b=idx.n-1;
      // Lignes PACKÉES 5 nombres (ax,ay,by,dx,dy) : plus d'indirection
      // segs[idx] par croisement ; expression du croisement identique
      // (ordre d'évaluation `dx*(yy-ay)/dy` bit-à-bit comme l'original).
      const row=idx.rows[b];
      if(row)for(let t=0;t<row.length;t+=5){
        const ay=row[t+1],by=row[t+2];
        if(faoScanCut(ay,by,YY)){ // V1.5.32 : balayage robuste
          len++;
          if(row[t]+row[t+3]*(yy-ay)/(by-ay)<xx-1e-9)left++;
        }
      }
    }else{
      for(let i=0;i<segs.length;i++){
        const s=segs[i];
        if(faoScanCut(s[1],s[3],YY)){ // V1.5.32
          len++;
          if(s[0]+(s[2]-s[0])*(yy-s[1])/(s[3]-s[1])<xx-1e-9)left++;
        }
      }
    }
    if(len%2)return false;
    if(left%2)return false;
    if(idx&&faoDistSeg(idx.H,xx,yy,r,r-1e-9)<r-1e-9)return false;
    if(!idx){
      let dmin=1/0;
      for(let i=0;i<segs.length;i++){
        const s=segs[i], ax=s[0], ay=s[1], dx=s[2]-s[0], dy=s[3]-s[1];
        const L2=dx*dx+dy*dy;
        let t=L2>0?((xx-ax)*dx+(yy-ay)*dy)/L2:0;
        if(t<0)t=0; else if(t>1)t=1;
        const px=ax+t*dx-xx, py=ay+t*dy-yy, d2=px*px+py*py;
        if(d2<dmin)dmin=d2;
      }
      if(dmin<(r-1e-9)*(r-1e-9))return false;
    }
  }
  return true;
}
function faoHelixSpot(mesh,cx,cy,hr,r,z,brutTop,planes){
  // Départ hélice = 2 mm au-dessus de la plus haute matière sous le disque.
  // Colonne vide : repli 2 mm au-dessus du NIVEAU (rainure ouverte) — le
  // plancher « face d'entrée de la passe + 2 mm » est posé par l'appelant
  // (hFloor, faoRoughAdaptiveLevel) : le maillage ne voit ni le brut ni la
  // matière enlevée par les passes précédentes.
  // Avec `planes` (Z vertex du maillage) : aucun voile fin manqué entre deux
  // pas de 1 mm ; sans : balayage historique au pas de 1 mm (morph/zigzag).
  const top=isFinite(+brutTop)?+brutTop:z;
  // 2026-10-15-001 : une section au plan zz est lue JUSTE AU-DESSUS de zz
  // (faoSliceZ) : la matière vue en zz monte jusqu'au plan suivant — le
  // départ se prend au-dessus de CE plan-là (sinon l'hélice démarrait sous
  // le dessus d'un bloc dont la face haute est pile sur un plan).
  if(Array.isArray(planes)&&planes.length){
    const ps=planes.filter(function(zz){return zz>z+1e-9&&zz<=top+1e-9;}).sort(function(a,b){return a-b;});
    for(let k=ps.length-1;k>=0;k--){
      if(faoSliceHit(faoSliceZCached(mesh,Math.round(ps[k]*1000)/1000),cx,cy,hr+r))
        return (k+1<ps.length?ps[k+1]:Math.max(top,ps[k]))+2;
    }
    // section au niveau même : matière entre z et le premier plan
    if(faoSliceHit(faoSliceZCached(mesh,Math.round(z*1000)/1000),cx,cy,hr+r))return (ps.length?ps[0]:top)+2;
    return z+2;
  }
  for(let zz=top;zz>z+1e-9;zz-=1){
    if(faoSliceHit(faoSliceZCached(mesh,zz),cx,cy,hr+r))return Math.min(top,zz+1)+2;
  }
  return z+2;
}
// Jeu latéral de l'hélice : le cercle de l'entrée reste à 2 mm de la face à
// usiner — la fraise ne la touche PAS au démarrage, l'hélice descend DANS LE
// VIDE puis les coupes prennent le relais. Sans ce jeu le disque était validé
// à marge = r exactement : bord de fraise tangent à la paroi (« on y rentre
// direct »).
const faoHelixJeu=2;
function faoHelixEntry(cx,cy,zFrom,zTo,radius,toolD){
  let drop=faoPasTourAuto(toolD); // V0.99.88 : même valeur proposée partout (10 % du Ø, 0,5 mini)
  // V0.99.7 : réglages de l'opération (descente par tour ; rayon plafonné — même centre, donc
  // toujours dans la place libre trouvée)
  if(faoEntryCur){ if(faoEntryCur.helixPas)drop=faoEntryCur.helixPas; if(faoEntryCur.helixR&&radius>faoEntryCur.helixR)radius=faoEntryCur.helixR; }
  const depth=Math.max(0.01,zFrom-zTo);
  const turns=Math.max(1,Math.ceil(depth/drop));
  const per=10, moves=[{r:1,x:cx+radius,y:cy,z:zFrom}];
  const total=turns*per;
  for(let i=1;i<=total;i++){
    const a=i/per*Math.PI*2;
    moves.push({r:0,ent:1,x:cx+radius*Math.cos(a),y:cy+radius*Math.sin(a),
      z:Math.round((zFrom-depth*i/total)*1000)/1000});
  }
  for(let i=1;i<=per;i++){ // tour de fond : palier propre
    const a=i/per*Math.PI*2;
    moves.push({r:0,ent:1,x:cx+radius*Math.cos(a),y:cy+radius*Math.sin(a),z:zTo});
  }
  return moves;
}
/* ----- ENTRÉE CIRCULAIRE (2026-10-08-004) : arc tangent à l'attaque -----
   u = direction de coupe en P, n = rot90(u). Côté CCW : centre C = P+ρn,
   départ S = C−ρu — l'arc G3 arrive en P tangent à u ; miroir (CW) pour
   l'autre côté. L'outil descend d'abord EN Z en S (dans la matière déjà
   enlevée : ancre), puis accoste en arc — jamais de plongée verticale dans
   la matière pleine. ρ = op.entryR (défaut Ø/4). */
function faoSidesCirc(Px,Py,ux,uy,rho){
  const L=Math.hypot(ux,uy);
  if(!(L>1e-9)||!(rho>1e-9))return null;
  ux/=L; uy/=L;
  const nx=-uy, ny=ux;
  return [
    {sx:Px+rho*nx-rho*ux, sy:Py+rho*ny-rho*uy, cx:Px+rho*nx, cy:Py+rho*ny, cw:false},
    {sx:Px-rho*nx-rho*ux, sy:Py-rho*ny-rho*uy, cx:Px-rho*nx, cy:Py-rho*ny, cw:true}
  ];
}
function faoCircArcPts(s,Px,Py){
  // Points (x,y) de l'arc S -> P (extrémités incluses), ~13 échantillons.
  const dx0=s.sx-s.cx, dy0=s.sy-s.cy, R=Math.hypot(dx0,dy0);
  if(!(R>1e-9))return null;
  const a0=Math.atan2(dy0,dx0), a1=Math.atan2(Py-s.cy,Px-s.cx);
  let da=a1-a0;
  if(s.cw){ if(da>0)da-=2*Math.PI; }else if(da<0)da+=2*Math.PI;
  const out=[];
  for(let k=0;k<=12;k++){
    const a=a0+da*k/12;
    out.push([s.cx+R*Math.cos(a), s.cy+R*Math.sin(a)]);
  }
  return out;
}
function faoCircAnchor(moves,Sx,Sy,z,D){
  // Matière déjà enlevée près de S : un tracé de coupe (jamais un rapide) à
  // cote ≤ z passe à ≤ D/2·0,98 de S — l'empreinte du disque outil couvre le
  // point de descente : la plongée verticale en S se fait dans le vide.
  // Coupe à cote ≤ z = niveau courant déjà attaqué (mini-passes : pelage du
  // niveau principal sous le plan mini-passe — matière ouverte sur place).
  const lim=(D/2)*0.98, lim2=lim*lim;
  const sd=function(ax,ay,bx,by){
    const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy;
    let t=L2>0?((Sx-ax)*dx+(Sy-ay)*dy)/L2:0;
    if(t<0)t=0; else if(t>1)t=1;
    const qx=ax+t*dx-Sx, qy=ay+t*dy-Sy;
    return qx*qx+qy*qy;
  };
  const seg=function(a,b){
    if(a.z>z+1e-9||b.z>z+1e-9)return false;
    if(b.arc){
      const pts=faoArcSegs(a,b);
      if(pts&&pts.length){
        if(sd(a.x,a.y,pts[0][0],pts[0][1])<=lim2)return true;
        for(let k=1;k<pts.length;k++)
          if(sd(pts[k-1][0],pts[k-1][1],pts[k][0],pts[k][1])<=lim2)return true;
      }
      return sd(a.x,a.y,b.x,b.y)<=lim2;
    }
    return sd(a.x,a.y,b.x,b.y)<=lim2;
  };
  for(let i=1;i<moves.length;i++){
    const a=moves[i-1],b=moves[i];
    if(a.r||b.r)continue;
    if(seg(a,b))return true;
  }
  if(moves.length&&!moves[0].r&&moves[0].z<=z+1e-9){
    const qx=moves[0].x-Sx,qy=moves[0].y-Sy;
    if(qx*qx+qy*qy<=lim2)return true;
  }
  return false;
}
/* Index incrémental par tableau `moves` (2026-10-09-004) : les coupes
   émises ne font que GRANDIR (push) — les segments (arcs développés,
   zmax des extrémités) et les points !r sont indexés UNE fois ; chaque
   requête ne traite que la queue nouvelle puis ne lit que les cellules
   dans son rayon. Sur-ensemble exact des balayages O(n) historiques :
   mêmes tests, même sortie anticipée, même premier point — seul l'ordre
   de balayage change (cov = union, idempotent). */
const fmiCache=(typeof WeakMap!=='undefined')?new WeakMap():null;
const fmiSC=6, fmiPC=8; // cellules mm : segments / points
function fmiK(ix,iy){ return ix*262144+iy; } // |iy| < 262144 (coords ±1,5 M mm)
function fmiSeg(g,ax,ay,bx,by,zm){
  const c=fmiSC;
  const ix0=Math.floor((ax<bx?ax:bx)/c),ix1=Math.floor((ax<bx?bx:ax)/c);
  const iy0=Math.floor((ay<by?ay:by)/c),iy1=Math.floor((ay<by?by:ay)/c);
  if((ix1-ix0+1)*(iy1-iy0+1)>4096){g.osg.push([ax,ay,bx,by,zm]);return;}
  // bbox du segment : tête de cellule (4 nombres) = union des bboxes —
  // borne inférieure de la distance à tout segment de la cellule (seg ⊆
  // union) pour rejeter la cellule entière avant tout testSeg.
  const ux0=ax<bx?ax:bx,ux1=ax<bx?bx:ax,uy0=ay<by?ay:by,uy1=ay<by?by:ay;
  for(let iy=iy0;iy<=iy1;iy++)for(let ix=ix0;ix<=ix1;ix++){
    const k=fmiK(ix,iy);
    let arr=g.seg.get(k);
    if(!arr){arr=[ux0,uy0,ux1,uy1];g.seg.set(k,arr);}
    else{
      if(ux0<arr[0])arr[0]=ux0; if(uy0<arr[1])arr[1]=uy0;
      if(ux1>arr[2])arr[2]=ux1; if(uy1>arr[3])arr[3]=uy1;
    }
    arr.push(ax,ay,bx,by,zm); // aplati : 5 nombres par segment (décalé de 4)
  }
}
function fmiIdx(moves){
  if(!fmiCache)return null;
  let g=fmiCache.get(moves);
  if(!g){g={np:0,nq:0,seg:new Map(),pt:new Map(),osg:[],fst:null,fstD:0};fmiCache.set(moves,g);}
  const L=moves.length;
  if(globalThis.__st){const S=globalThis.__st;S.fi++;const old=g.np;S.npTail+=Math.max(0,(L>1?L-1:0)-old);}
  if(L&&!g.fstD){g.fstD=1;const m0=moves[0];
    g.fst=(m0.r||m0.x===undefined)?null:{x:m0.x,y:m0.y,z:m0.z};}
  for(let j=g.np;j<L-1;j++){
    const a=moves[j],b=moves[j+1];
    if(a.r||b.r)continue;
    const zm=a.z>b.z?a.z:b.z; // rejet original a.z>zz+1e-9||b.z>zz+1e-9 ⟺ zm>zz+1e-9
    if(b.arc){
      const pts=faoArcSegs(a,b);
      if(pts&&pts.length){
        let px=a.x,py=a.y;
        for(let k=0;k<pts.length;k++){fmiSeg(g,px,py,pts[k][0],pts[k][1],zm);px=pts[k][0];py=pts[k][1];}
      }else fmiSeg(g,a.x,a.y,b.x,b.y,zm); // repli corde (inchangé)
    }else fmiSeg(g,a.x,a.y,b.x,b.y,zm);
  }
  g.np=L>1?L-1:0;
  for(let i=g.nq;i<L;i++){
    const m=moves[i];
    if(!m.r&&m.x!==undefined){
      // 2026-10-09-004 : points TRIPT par tranche z µm — la requête
      // (|m.z-z|<1e-9) ne lit que les 3 tranches voisines (sur-ensemble
      // exact : deux valeurs à <1e-9 s'écartent d'au plus 1 en µm).
      const zk=Math.round(m.z*1e6);
      let zb=g.pt.get(zk); if(!zb){zb=new Map();g.pt.set(zk,zb);}
      const k=fmiK(Math.floor(m.x/fmiPC),Math.floor(m.y/fmiPC));
      let arr=zb.get(k); if(!arr){arr=[];zb.set(k,arr);}
      arr.push(m);
    }
  }
  g.nq=L;
  return g;
}
function faoPlungeClear(Sx,Sy,moves,z,D,airAt,margin){
  if(globalThis.__st)globalThis.__st.pc++;
  // 2026-10-08-005 : la plongée en S exige la fraise TOTALEMENT hors matière
  // restante — le disque de rayon D/2 autour de S doit être entièrement balayé
  // par des coupes antérieures (empreinte de coupe à cote ≤ z) ou en air
  // (airAt : hors de la matière brute/poche/colonne). Échantillons : centre +
  // cercle D/2 échantillonné à ~1 mm (K ≈ π·D). Sinon : repli hélice/rampe —
  // jamais de plongée qui mord la matière restante. (L'ancre ponctuelle
  // 2026-10-08-004 est un cas particulier — centre couvert — remplacée ici.)
  // 2026-10-09-004 : interrogation via l'index incrémental fmi (même
  // sémantique, O(cellules proches) au lieu de O(tous les moves)).
  // V0.23.14 : margin (descente rapide, faoFastDrops) — cercle d'échantillons
  // à D/2+margin, le balayage reste compté au vrai rayon D/2.
  const R=D/2, Rs=R+(margin>0?margin:0), lim=R+1e-9, lim2=lim*lim, near=(Rs+lim), near2=near*near;
  const K=Math.max(16,Math.min(64,Math.ceil(Math.PI*2*Rs)));
  const qx=[Sx],qy=[Sy];
  for(let k=0;k<K;k++){const a=k/K*2*Math.PI;qx.push(Sx+Rs*Math.cos(a));qy.push(Sy+Rs*Math.sin(a));}  const cov=new Uint8Array(qx.length);
  let left=qx.length;
  const d2=function(ax,ay,bx,by,px,py){
    const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy;
    let t=L2>0?((px-ax)*dx+(py-ay)*dy)/L2:0;
    if(t<0)t=0; else if(t>1)t=1;
    const ex=ax+t*dx-px, ey=ay+t*dy-py;
    return ex*ex+ey*ey;
  };
  // 2026-10-09-004 : boucle échantillons SIMPLE — la variante « cellules
  // indexées » (grille dense / Map) mesurée PLUS LENTE (mémoire dispersée,
  // 4 floors + clamp par appel ≈ 124 s supplémentaires sur 300 M testSeg).
  // Ici : rejet d'abord (d2 vers S), puis cov d'abord (Uint8Array L1) —
  // sortie immédiate dès left==0.
  const testSeg=function(ax,ay,bx,by){
    if(d2(ax,ay,bx,by,Sx,Sy)>near2)return;
    for(let k=0;k<qx.length&&left>0;k++){
      if(!cov[k]&&d2(ax,ay,bx,by,qx[k],qy[k])<=lim2){cov[k]=1;left--;}
    }
  };
  const g=fmiIdx(moves);
  if(g){
    const c=fmiSC;
    const ix0=Math.floor((Sx-near)/c),ix1=Math.floor((Sx+near)/c);
    const iy0=Math.floor((Sy-near)/c),iy1=Math.floor((Sy+near)/c);
    const cx=Math.floor(Sx/c),cy=Math.floor(Sy/c);
    const rMax=Math.max(cx-ix0,ix1-cx,cy-iy0,iy1-cy);
    // 2026-10-09-004 : scan en COURONNES autour du puits (les cellules
    // proches couvrent d'abord le centre → left tombe plus vite) + rejet
    // de cellule entière si la union des bboxes est à > near de S (tous
    // ses segments échoueraient au testSeg premier). Ordre sans effet
    // sémantique (cov = union idempotente, sortie identique à left==0).
    for(let ring=0;ring<=rMax&&left>0;ring++){
      const b0x=cx-ring<ix0?ix0:cx-ring, b1x=cx+ring>ix1?ix1:cx+ring;
      const b0y=cy-ring<iy0?iy0:cy-ring, b1y=cy+ring>iy1?iy1:cy+ring;
      for(let iy=b0y;iy<=b1y&&left>0;iy++)for(let ix=b0x;ix<=b1x&&left>0;ix++){
        const dx=ix>cx?ix-cx:cx-ix, dy=iy>cy?iy-cy:cy-iy;
        if((dx>dy?dx:dy)!==ring)continue;
        const arr=g.seg.get(fmiK(ix,iy)); if(!arr)continue;
        const qx=Sx<arr[0]?arr[0]-Sx:(Sx>arr[2]?Sx-arr[2]:0);
        const qy=Sy<arr[1]?arr[1]-Sy:(Sy>arr[3]?Sy-arr[3]:0);
        if(qx*qx+qy*qy>near2)continue; // union > near ⟹ tout seg > near
        for(let t=4;t<arr.length&&left>0;t+=5){
          if(arr[t+4]>z+1e-9)continue; // a.z>z+1e-9||b.z>z+1e-9 ⟺ max>z+1e-9
          testSeg(arr[t],arr[t+1],arr[t+2],arr[t+3]);
        }
      }
    }
    if(left>0)for(let t=0;t<g.osg.length&&left>0;t++){
      const s=g.osg[t];
      if(s[4]>z+1e-9)continue;
      testSeg(s[0],s[1],s[2],s[3]);
    }
    if(left>0&&g.fst&&g.fst.z<=z+1e-9)testSeg(g.fst.x,g.fst.y,g.fst.x,g.fst.y);
  }else{
    for(let i=1;i<moves.length&&left>0;i++){
      const a=moves[i-1],b=moves[i];
      if(a.r||b.r)continue;
      if(a.z>z+1e-9||b.z>z+1e-9)continue;
      if(b.arc){
        const pts=faoArcSegs(a,b);
        if(pts&&pts.length){
          let px=a.x,py=a.y;
          for(let k=0;k<pts.length;k++){testSeg(px,py,pts[k][0],pts[k][1]);px=pts[k][0];py=pts[k][1];}
        }else testSeg(a.x,a.y,b.x,b.y);
      }else testSeg(a.x,a.y,b.x,b.y);
    }
    if(moves.length&&!moves[0].r&&moves[0].z<=z+1e-9)testSeg(moves[0].x,moves[0].y,moves[0].x,moves[0].y);
  }
  for(let k=0;k<qx.length;k++)if(!cov[k]&&!(airAt&&airAt(qx[k],qy[k])))return false;
  return true;
}
function faoCircRhos(D,ae,entryR){
  // Candidats de rayon (croissants, 2026-10-08-005) : le rayon demandé
  // (entryR, défaut Ø/4), puis Ø/2, le pas ae et Ø — un rayon plus large
  // recule le point de plongée S dans la zone déjà usinée pour que le disque
  // entier de la fraise y trouve de l'air. Premier candidat faisant passer
  // toutes les conditions (S, arc, disque) gagne ; sinon repli hélice/rampe.
  // 2026-10-08-009 (constat) : les ρ plus petits (D/16, D/10, D/6) testés en
  // tête n'ont rien amélioré — aux positions de ré-entrée, l'ancre sort de la
  // région à tout ρ ≥ D/4, et aux ρ serrés l'arc traverserait la matière
  // (okA=false). Les 3 hélices de ces couches (pôle + 2 points d'attaque)
  // sont GÉOMÉTRIQUEMENT NÉCESSAIRES pour ne jamais plonger à plat ; elles
  // sont conservées telles quelles (cf. tests 007 : 0 plongée non couverte).
  const r0=(isFinite(+entryR)&&+entryR>0)?+entryR:+(D/4).toFixed(2);
  const out=[];
  const add=function(v){ if(v>1e-9&&!out.some(function(w){return Math.abs(w-v)<1e-9;}))out.push(v); };
  add(r0); add(D/2); add(isFinite(+ae)&&+ae>0?+ae:0); add(D);
  out.sort(function(a,b){return a-b;});
  return out;
}
function faoCircEval(Px,Py,ux,uy,rho,valid,moves,z,D,needAnchor,airAt){
  // Premier côté PASSANT : S légal, arc entier légal. `rho` peut être une
  // liste de rayons croissants (faoCircRhos — 2026-10-08-005).
  // 2026-10-08-010 : ancre = test PONCTUEL (air ou déjà-usiné) + non pas
  // disque entier — l'entrée est TANGENTIELLE (on arrive latéralement par
  // l'arc, pas en plongée verticale) : il suffit que le centre de S soit
  // dans un zone déjà ouverte. `needAnchor===false` (contour externe) :
  // S tombe déjà à ≥ r hors pièce, tout le disque est dans l'air.
  const RH=Array.isArray(rho)?rho:[rho];
  for(let ri=0;ri<RH.length;ri++){
    const sides=faoSidesCirc(Px,Py,ux,uy,RH[ri]);
    if(!sides)continue;
    for(let i=0;i<sides.length;i++){
      const s=sides[i];
      if(!valid(s.sx,s.sy))continue;
      const pts=faoCircArcPts(s,Px,Py);
      if(!pts)continue;
      let ok=true;
      for(let k=0;k<pts.length;k++)if(!valid(pts[k][0],pts[k][1])){ok=false;break;}
      if(!ok)continue;
      if(needAnchor!==false&&!airAt(s.sx,s.sy)&&!faoCircAnchor(moves,s.sx,s.sy,z,D))continue;
      return s;
    }
  }
  return null;
}
/* ----- ESCARGOT (2026-10-07-005) : pelage en spirale centre -> faces -----
   Le niveau part du CENTRE de la région (bbox des intervalles d'ombre du
   niveau — au mieux le centre de la pièce) et s'en éloigne en spirale
   ARCHIMÉDIEN : chaque tour gagne `ae` en rayon (le stepover = distance
   entre deux tours), jusqu'aux faces — le tour extérieur s'arrête à
   r = D/2 + Parois des parois (mêmes intervalles d'ombre que le
   conventionnel : ni gouge, même laisse, « finir au mieux » au mur).
   Le polygone de la région n'est jamais construit : chaque échantillon est
   testé par faoShadowIntervals (colonne atteignable depuis le dessus,
   matière dilatée de r) — un passage hors région est simplement sauté
   (rapide + ré-entrée), un passage dedans est coupé en G1 ; la liaison
   directe est validée par segClear (repli = ré-entrée).
    Toute ENTRÉE en matière descend en HÉLICE (obligation « 1re face », utile
    à tous les niveaux) — 008 : sauf entrée CIRCULAIRE, où l'hélice se fait
    sur l'ANCRE de l'arc (pass 2) puis l'arc tangent accoste le tracé ;
    même spot, même plancher hFloor = min(secu, zFrom+2) et faoHelixEntry
    qu'en conventionnel ; repli plongée sûre uniquement si aucun rayon
    d'hélice ne passe (colonne d'ombre garantie).
   Mini-passes et finition : inchangées (ringOnly conventionnel).
   */
function faoSpiralLevel(mesh,B,z,D,r,secu,zFrom,ae,entryMode,brutTop,zt,moves,opt){
  const segs=faoSliceZCached(mesh,z);
  const top=isFinite(+zt)?+zt:z;
  const aeA=Math.max(0.5,Math.min(isFinite(+ae)&&+ae>0?+ae:D*0.2,D*0.25));
  // 2026-10-14-005 : GLISSEMENT (liaison G1 à la cote) SEULEMENT pour passer
  // à la passe voisine — longueur <= 1,5 × pas latéral (demande : « je ne
  // veux des glissements que quand on change d'un pas. Après c'est du
  // rapide ! Sinon, on fait des traces involontaires »). Au-delà : lever +
  // rapide + entrée (remplace la règle des 30 mm, faoRapideMin).
  const linkMax=Math.max(0.5,1.5*Math.max(aeA,isFinite(+ae)&&+ae>0?+ae:D*0.5)); // escargot : pas = pas de spirale
  const linkNear=function(ax,ay,bx,by){const dx=bx-ax,dy=by-ay;return dx*dx+dy*dy<=linkMax*linkMax+1e-9;};
  const planes=faoShadowPlanes(mesh,z,Math.max(top,isFinite(+brutTop)?+brutTop:z));
  let segsAll=segs.slice();
  for(let pi=0;pi<planes.length;pi++){
    if(planes[pi]>z+1e-9)segsAll=segsAll.concat(faoSliceZCached(mesh,planes[pi]));
  }
  const rnd=function(v){return Math.round(v*1000)/1000;};
  const tz=(opt&&isFinite(+opt.travelZ))?Math.min(secu,+opt.travelZ):null;
  // 2026-10-10-004 : limite d'op injectée EN GÉNÉRATION (comme le conventionnel
  // Fix 2) — toute coupe (spirale, masque, liaisons de coupe) exige d'être dans
  // la zone de la chaîne d'arêtes sélectionnée ; les rapides (pathOK) traversent
  // librement, comme au conventionnel.
  const zoneAt=(opt&&typeof opt.zoneAt==='function')?opt.zoneAt:null;
  const pitch=Math.max(0.1,isFinite(+ae)&&+ae>0?+ae:D*0.5);
  // --- ZONE DU NIVEAU (retour 1/3) : le centre doit être le POLE
  // d'inaccessibilité des cases usinables (case légale la plus loin d'une
  // case illégale), pas le centre de la bbox des intervalles — sur une pièce
  // à poche décalée la bbox tombe au centre de la BOÎTE, hors zone, et la
  // 1re coupe se pique contre un bord de face (mesuré : 20,85 mm du centre de
  // zone). Cases = même membership que la spirale, transformée de distance
  // chanfrein 2 passes (distance aux cases illégales + au bord de boîte).
  const S=faoShadowShape(mesh,planes,B,r,aeA);
  // V0.99.71 : boîtes de zone (faoZoneCtx) — hors de toutes les boîtes, le
  // point est hors zone : ni paroi (faoOffsetRuns) ni case du masque à calculer.
  const zB=(zoneAt&&opt&&Array.isArray(opt.zoneBoxes)&&opt.zoneBoxes.length)?opt.zoneBoxes:null;
  if(zB)S.zb=zB;
  const rrM=Math.max(0.01,r-0.005);
  // 008 : bbox 2D de la pièce — ancre d'arc hors silhouette = pas de hélice
  // (les chaînes du cadre E0 en marge entreraient par un ressort dans l'air).
  const mBB=[1/0,1/0,-1/0,-1/0];
  for(let vi=0;vi<mesh.v.length;vi++){const vv=mesh.v[vi];
    if(vv[0]<mBB[0])mBB[0]=vv[0]; if(vv[1]<mBB[1])mBB[1]=vv[1];
    if(vv[0]>mBB[2])mBB[2]=vv[0]; if(vv[1]>mBB[3])mBB[3]=vv[1];}
  const insideSil=function(x,y){return x>=mBB[0]-1e-9&&x<=mBB[2]+1e-9&&y>=mBB[1]-1e-9&&y<=mBB[3]+1e-9;};
  const inside=function(x,y){return faoShapeValid(S,x,y,rrM)&&(!zoneAt||zoneAt(x,y));};
  const gx0=S.rect[0],gy0=S.rect[1];
  const extX=S.rect[2]-S.rect[0],extY=S.rect[3]-S.rect[1];
  if(!(extX>0&&extY>0))return;
  let h=Math.min(1.5,Math.max(0.5,pitch*0.25));
  h=Math.max(h,Math.max(extX,extY)/400); // garde-fou : <= 401² cases
  const nx=Math.max(2,Math.floor(extX/h)+1),ny=Math.max(2,Math.floor(extY/h)+1);
  // V0.23.16 (Escargot) : case hors zone à cause d'une PAROI (pièce, limite,
  // rouge) — sinon elle n'est hors zone que faute de brut : de l'AIR.
  const snail=!!(opt&&opt.snail),zsM=(opt&&typeof opt.zoneSafe==='function')?opt.zoneSafe:null;
  // V0.99.72 : cases du niveau (calcul pur : ombre, zone de l'opération) — mémoire du calcul
  // réparti par couches (faoGeoMemo, src/88-fao-92-contour.js)
  const mkM=(faoGeoMemo&&S.sig)?('M|'+S.sig+'|'+rrM+'|'+h+'|'+nx+'x'+ny+'|'+(snail?1:0)+'|'+(zsM?1:0)+'|'+(zoneAt?1:0)+'|'+(zB?JSON.stringify(zB):'')):null;
  const memM=(mkM&&faoGeoMemo.has(mkM))?faoMemoClone(faoGeoMemo.get(mkM)):null;
  const mask=memM?memM.mask:new Uint8Array(nx*ny);
  const wallC=memM?memM.wallC:(snail?new Uint8Array(nx*ny):null);
  let rx0=1/0,rx1=-1/0,ry0=1/0,ry1=-1/0,nL=0;
  if(memM){ rx0=memM.rx0;rx1=memM.rx1;ry0=memM.ry0;ry1=memM.ry1;nL=memM.nL; }
  else for(let j=0;j<ny;j++){
    const y=gy0+j*h;
    for(let i=0;i<nx;i++){
      const x=gx0+i*h;
      if(zB&&!faoInBoxes(zB,x,y)){ if(snail&&!zsM)wallC[j*nx+i]=1; if(!snail||!zsM)continue; }
      if(snail){const sv=faoShapeValid(S,x,y,rrM);
        if(!sv||(zoneAt&&!zoneAt(x,y))){if(!sv||!zsM||!zsM(x,y))wallC[j*nx+i]=1;continue;}}
      else if(!faoShapeValid(S,x,y,rrM)||(zoneAt&&!zoneAt(x,y)))continue;
      mask[j*nx+i]=1;nL++;
      if(x<rx0)rx0=x; if(x>rx1)rx1=x;
      if(y<ry0)ry0=y; if(y>ry1)ry1=y;
    }
  }
  if(mkM&&!memM)faoGeoMemo.set(mkM,faoMemoClone({mask:mask,wallC:wallC,rx0:rx0,rx1:rx1,ry0:ry0,ry1:ry1,nL:nL}));
  if(!nL)return;
  const D1=1,D2=Math.SQRT2,INF=1e18;
  const dist=new Float64Array(nx*ny);
  for(let p=0;p<nx*ny;p++)dist[p]=mask[p]?INF:0;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const p=j*nx+i;let d=dist[p];
    if(i>0)d=Math.min(d,dist[p-1]+D1);
    if(j>0)d=Math.min(d,dist[p-nx]+D1);
    if(i>0&&j>0)d=Math.min(d,dist[p-nx-1]+D2);
    if(i<nx-1&&j>0)d=Math.min(d,dist[p-nx+1]+D2);
    dist[p]=d;
  }
  for(let j=ny-1;j>=0;j--)for(let i=nx-1;i>=0;i--){
    const p=j*nx+i;let d=dist[p];
    if(i<nx-1)d=Math.min(d,dist[p+1]+D1);
    if(j<ny-1)d=Math.min(d,dist[p+nx]+D1);
    if(i<nx-1&&j<ny-1)d=Math.min(d,dist[p+nx+1]+D2);
    if(i>0&&j<ny-1)d=Math.min(d,dist[p+nx-1]+D2);
    dist[p]=d;
  }
  // pôle : case la plus éloignée ; le maximum est souvent un PLATEAU de
  // cases égales (rectangle érodé) — moyenne des cases liées, sinon la
  // première case du balayage (coin haut-gauche du plateau) décale le centre.
  let bd=-1,pxs=0,pys=0,nPk=0;
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const p=j*nx+i;
    if(!mask[p])continue;
    // distance au bord de boîte (cases) : un niveau sans aucune matière illé-
    // gale (poche entièrement ouverte) prend le CENTRE de la zone, pas un coin.
    const sc=Math.min(dist[p],Math.min(i,nx-1-i,j,ny-1-j));
    if(sc>bd+1e-9){bd=sc;pxs=i;pys=j;nPk=1;}
    else if(sc>=bd-1e-9){pxs+=i;pys+=j;nPk++;}
  }
  const cxP=gx0+(pxs/nPk)*h, cyP=gy0+(pys/nPk)*h;
  // 2026-10-10-004 (demande « l'entrée des 1ères passes doit se trouver au
  // centre de la pièce sauf, vraiment, si pas de place ») : le CENTRE
  // GÉOMÉTRIQUE du solide (mBB — le centre du maillage, pas le pôle) devient
  // le centre de la spirale, donc le point d'attaque (hélice/plongée/arc) de
  // CHAQUE passe — il coïncide avec le 1er échantillon R=0 de la spirale.
  // « Pas de place » = centre illégal : hors zone, contre une paroi (marge
  // outil rrM) ou hors l'étendue du masque — alors on garde le pôle
  // d'inaccessibilité (case légale la plus éloignée des murs), comportement
  // antérieur. Le reste (Rmax/Rcent/clearArcs) suit le centre choisi.
  const gcx=(mBB[0]+mBB[2])/2, gcy=(mBB[1]+mBB[3])/2;
  const gcOK=inside(gcx,gcy)&&gcx>=rx0&&gcx<=rx1&&gcy>=ry0&&gcy<=ry1;
  let cx=gcOK?gcx:cxP, cy=gcOK?gcy:cyP;
  // V1.3.35 : départ choisi (fraise glissée dans la vue) — centre de la spirale (point d'attaque)
  // sur la case légale la plus proche du départ qui laisse au moins un Ø de rayon (sinon la place
  // maximale du niveau)
  if(opt&&opt.depart&&isFinite(+opt.depart.x)&&isFinite(+opt.depart.y)&&bd>0){
    const need=Math.min(bd,Math.max(1,D/h+1)),qx=+opt.depart.x,qy=+opt.depart.y;
    let bq=1/0,bi=-1,bj=-1;
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
      const p=j*nx+i;if(!mask[p])continue;
      const sc=Math.min(dist[p],Math.min(i,nx-1-i,j,ny-1-j));if(sc<need-1e-9)continue;
      const x=gx0+i*h,y=gy0+j*h,q=Math.hypot(x-qx,y-qy);if(q<bq){bq=q;bi=i;bj=j;}
    }
    if(bi>=0){cx=gx0+bi*h;cy=gy0+bj*h;}
  }
  const Rmax=Math.max(
    Math.hypot(rx0-cx,ry0-cy),Math.hypot(rx1-cx,ry0-cy),
    Math.hypot(rx0-cx,ry1-cy),Math.hypot(rx1-cx,ry1-cy))+2*pitch;
  // 2026-10-10-004 (un côté puis l'autre) : la spirale n'ouvre plus que le
  // centre jusqu'aux MURS PROCHES (rayon = distance du centre au bord de
  // région le plus proche), pas jusqu'à Rmax. La matière restante (les
  // extrémités le long de l'axe long) est éclaircie ensuite par clearArcs
  // (demi-anneaux circulaires par côté — 2026-10-11-001).
  // 2026-10-26 (demande « dès que la spirale est finie, tu attaques un côté,
  // tu le finis, puis tu vas finir l'autre ») : la spirale s'arrête au
  // DERNIER TOUR ENTIER — rayon ≤ murs proches. L'ancien +pitch / +1 tour
  // la poussait au-delà : ses tours, coupés par les murs du petit axe,
  // alternaient gauche / droite en rapides avant les côtés. Murs proches =
  // distance du centre à la case illégale la plus proche (carte `dist`) :
  // l'étendue rx0..ry1 inclut l'air autour du brut (39,5 mm au lieu des
  // 14,5 mm de la poche sur un bloc 160×60).
  const ciC=Math.min(nx-1,Math.max(0,Math.round((cx-gx0)/h))),cjC=Math.min(ny-1,Math.max(0,Math.round((cy-gy0)/h)));
  const dC=dist[cjC*nx+ciC];
  const Rcent=Math.min(dC<INF?Math.max(0,(dC-1)*h):1/0,cx-rx0,rx1-cx,cy-ry0,ry1-cy);
  const nSp=Math.max(1,Math.floor(Rcent/pitch)); // tours de spirale
  // V0.23.16 (Escargot, demande « comme la limite extérieure n'existe que par le
  // brut, on peut commencer en rayon de l'extérieur car le brut va
  // disparaître ») : la région du centre touche-t-elle l'AIR (bord du brut,
  // case sans brut, bord de la boîte) ? Alors pas de spirale : les anneaux
  // partent de l'extérieur (snailRings), entrée dans l'air.
  let spOn=true;
  if(snail){
    const st=new Int32Array(nx*ny),seen=new Uint8Array(nx*ny);let sp=0,open=false;
    const c0=cjC*nx+ciC;
    if(mask[c0]){st[sp++]=c0;seen[c0]=1;}
    while(sp&&!open){const q=st[--sp],qi=q%nx,qj=(q-qi)/nx;
      for(let dj=-1;dj<=1&&!open;dj++)for(let di=-1;di<=1;di++){const ii=qi+di,jj=qj+dj;
        if(ii<0||jj<0||ii>=nx||jj>=ny){open=true;break;}
        const t=jj*nx+ii;if(mask[t]){if(!seen[t]){seen[t]=1;st[sp++]=t;}}else if(!wallC[t]){open=true;break;}}}
    spOn=!open;
  }
  // V0.97.0 : UNE SEULE ENTRÉE (Escargot) — pas de spirale d'Archimède : le
  // front géodésique de oneEntryFronts (dans snailRings) part du point d'entrée.
  const oneE=!!(snail&&opt&&opt.oneEntry);
  if(oneE)spOn=false;
  let facesRun=null; // V0.98.0 : passe de faces (posée plus bas, appelée par zone en Contours)
  let oneDrop=null; // V0.98.0 (Contours) : descente dans le déjà-vidé, près du point visé
  let oneClrL=null; // liaison à la cote dans le déjà-vidé (posée par oneEntryFronts)
  // --- liaisons (copie conventionnelle) : G1 sûre ou translation à vide
  const zTopSafe=Math.max(top,isFinite(+brutTop)?+brutTop:top);
  // 2026-10-21-010 : BRUT = CORPS — hors de la zone usinable de ce niveau
  // (faces rouges, zone, brut non atteint), la matière du brut peut rester
  // au-dessus de tz : un trajet qui la croise passe par le dégagement.
  const sTop=(opt&&typeof opt.stockTop==='function')?opt.stockTop:null;
  // 2026-10-21-012 : MATIÈRE RESTANTE connue (brut-corps / rouge) — le départ des
  // entrées descend à 1 mm au-dessus de la matière réelle (plus du dessus de la
  // BOÎTE) et la descente dans le vide se fait en rapide (2 m de plongée lente
  // dans l'air sur Malaxeur Retard). Sans carte : comportement historique.
  const remTop=(opt&&typeof opt.remTopAt==='function')?opt.remTopAt:null;
  const remAdj=function(x,y,h){if(!remTop)return h;const t=remTop(x,y);return t>-1/0?Math.min(h,Math.max(t+1,z)):Math.min(h,z+1);};
  const descend=function(x,y,zFrom,zTo){
    if(Math.abs(zFrom-zTo)<=1e-9)return;
    const fast=!!(remTop&&zTo<zFrom&&!(remTop(x,y)>zTo-0.5));
    moves.push(fast?{r:1,x:rnd(x),y:rnd(y),z:zTo}:{r:0,x:rnd(x),y:rnd(y),z:zTo});
  };
  const stockBlock=function(p,q){
    if(!sTop||!zoneAt||!tz)return false;
    const dx=q.x-p.x,dy=q.y-p.y,L=Math.sqrt(dx*dx+dy*dy),n=Math.max(1,Math.ceil(L));
    for(let i=0;i<=n;i++){const t=i/n,x=p.x+dx*t,y=p.y+dy*t;if(!zoneAt(x,y)&&sTop(x,y)>tz-0.5)return true;}
    return false;
  };
  const pathOK=function(p,q){
    if(tz&&tz>=zTopSafe-1e-9)return true;
    const dx=q.x-p.x,dy=q.y-p.y,L=Math.sqrt(dx*dx+dy*dy);
    const n=Math.max(1,Math.ceil(L));
    const rr=Math.max(0.01,r-1e-3);
    for(let i=0;i<=n;i++){
      const t=i/n;
      // parité + disque : un segment droit traversant une bande matière LARGE
      // (≥ r de chaque bord) restait « sûr » à faoDiscClear seul.
      if(!faoShapeValid(S,p.x+dx*t,p.y+dy*t,rr))return false;
    }
    return true;
  };
  // 2026-10-11-001 (demande) : liaison entre passes NON continues ni
  // tangentes = rapide à +5 mm au-dessus du plan de travail actif (tz =
  // bande+5), JAMAIS le plan de retrait sauf nécessité de dégagement :
  // hauteur de matière le long du chemin (même modèle que faoHelixSpot —
  // le maillage = vérité pièce, le brut restant est couvert par tz) bornée
  // par secu. Échantillonnage ≤ 2 mm, disque de rayon r+1 à chaque
  // échantillon (couvre l'écart) ; colonne vide → z+2 → max(tz,…) = tz.
  const pathMatTop=function(p,q){
    if(!mesh||!mesh.v||!planes||!planes.length)return null;
    const dx=q.x-p.x,dy=q.y-p.y,L=Math.sqrt(dx*dx+dy*dy);
    const n=Math.min(512,Math.max(1,Math.ceil(L/2)));
    const effR=r+1;
    let top=z+2;
    for(let i=0;i<=n;i++){
      const t=i/n;
      const sp=faoHelixSpot(mesh,p.x+dx*t,p.y+dy*t,0,effR,z,brutTop,planes);
      if(sp>top)top=sp;
    }
    return top+3; // faoHelixSpot = matière+2 → +5 total
  };
  const gotoXY=function(px,py){
    px=rnd(px); py=rnd(py);
    if(!moves.length){moves.push({r:1,x:px,y:py,z:secu});return secu;}
    const prev=moves[moves.length-1];
    let zGo=secu;
    if(tz&&((opt&&opt.remBlocked&&opt.remBlocked(prev,{x:px,y:py},tz))||stockBlock(prev,{x:px,y:py}))){
      zGo=secu; // 2026-10-21-010 : brut-corps resté hors zone au-dessus de tz
    }else if(tz&&pathOK(prev,{x:px,y:py})){
      zGo=tz;
    }else if(tz){
      const zN=pathMatTop(prev,{x:px,y:py});
      zGo=(zN!==null)?Math.max(tz,Math.min(secu,zN)):secu;
    }
    if(Math.abs(prev.z-zGo)>1e-9)moves.push({r:1,x:prev.x,y:prev.y,z:zGo});
    moves.push({r:1,x:px,y:py,z:zGo});
    return zGo;
  };
  const rrSafe=Math.max(0.01,r-0.005);
  const segClear=function(ax,ay,bx,by){
    const dx=bx-ax,dy=by-ay,L=Math.sqrt(dx*dx+dy*dy);
    const n=Math.max(1,Math.ceil(L/0.25));
    for(let i=0;i<=n;i++){
      const t=i/n;
      const qx=ax+dx*t,qy=ay+dy*t;
      if(!faoShapeValid(S,qx,qy,rrSafe))return false;
      if(zoneAt&&!zoneAt(qx,qy))return false; // Fix 2 : jamais de coupe hors zone
    }
    return true;
  };
  // 011 : VIDE D'ABORD — vraie coupe déjà émise à cote z dans CE niveau (le
  // tableau moves est partagé entre niveaux : le drapeau est local à
  // faoSpiralLevel). Tant qu'il est faux (1re attaque du niveau), rien n'a
  // encore été balayé à cette cote : inutile de chercher du vide.
  let sweptNow=false;
  const pushCut=function(x,y){
    const nx=rnd(x),ny=rnd(y),prev=moves[moves.length-1];
    if(prev&&!prev.r&&Math.abs(prev.x-nx)<1e-9&&Math.abs(prev.y-ny)<1e-9)return;
    moves.push({r:0,x:nx,y:ny,z:z});
    sweptNow=true;
  };
  // --- ENTRÉE HÉLICE (obligation 1re face) : spot = 2 mm au-dessus de la
  // matière restante sous le disque, plancher hFloor = min(secu, zFrom+2)
  // (le maillage ne voit ni le brut ni les passes précédentes).
  const hFloor=Math.min(secu,zFrom+2);
  const pickHr=function(x,y){
    const cands=[D*0.4,D*0.2,1,0.5];
    for(let i=0;i<cands.length;i++){
      const hr=cands[i];
      if(!(hr>=0.5))continue;
      if(faoDiscClear(segsAll,x,y,hr,r+faoHelixJeu)||faoDiscClear(segsAll,x,y,hr,r))return hr;
    }
    return 0; // aucun rayon : plongée sûre (colonne d'ombre garantie par le membership)
  };
  // 008 : orbite légale (8 points dans la région) autour d'un point quelconque.
  const okOrbPt=function(px,py,h){
    for(let k=0;k<8;k++){const a=k/8*2*Math.PI;if(!inside(px+h*Math.cos(a),py+h*Math.sin(a)))return false;}
    return true;
  };
  // 2026-10-08-007 : air = hors du BRUT (la boîte de stock), plus « hors de la
  // pièce » — pendant l'ébauche le vide de poche (et l'extérieur d'un bossage)
  // n'est PAS de l'air, c'est du brut à enlever : `!faoShapeInside` acceptait
  // des ancres/plongées au cœur du brut non usiné (« fraise à cheval après la
  // spirale »). Hors boîte = seul endroit réellement vide.
  const airSp=function(x,y){
    return x<B.x0-1e-9||x>B.x1+1e-9||y<B.y0-1e-9||y>B.y1+1e-9;
  };
  // 2026-10-22-003 : ENTRÉE PAR L'EXTÉRIEUR (« quand on peut rentrer par
  // l'extérieur, en cercle à plat, c'est préférable à l'hélice ») — brut-corps
  // ou faces rouges : la carte de matière restante dit si le disque d'outil
  // est hors matière à cette cote ; on y descend alors en rapide jusqu'à
  // 1 mm, puis à plat, et l'arc tangent entre dans la matière. Sans carte :
  // inchangé (plongée seulement sur du déjà-balayé ou hors de la boîte).
  const remPt=(opt&&typeof opt.remPtAt==='function')?opt.remPtAt:null;
  const airHere=function(x,y){return !!(remPt&&remPt(x,y)<=z+1e-6);};
  const plungeOK=function(x,y){return airHere(x,y)||faoPlungeClear(x,y,moves,z,D,airSp);};
  const zoneSafeL=(opt&&typeof opt.zoneSafe==='function')?opt.zoneSafe:null;
  const airIn=function(x,y){return faoShapeValid(S,x,y,rrM)&&(zoneSafeL?zoneSafeL(x,y):(!zoneAt||zoneAt(x,y)));};
  const segAir=function(ax,ay,bx,by){
    const L=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(L/0.25));
    for(let i=0;i<=n;i++){const t=i/n,qx=ax+(bx-ax)*t,qy=ay+(by-ay)*t;
      if(!faoShapeValid(S,qx,qy,rrSafe))return false;
      if(airHere(qx,qy)){if(zoneSafeL&&!zoneSafeL(qx,qy))return false;}
      else if(zoneAt&&!zoneAt(qx,qy))return false;}
    return true;
  };
  // (descente rapide au-dessus du DÉJÀ-USINÉ : faoFastDrops, après l'arrondi
  // des coins — ici le parcours n'est pas encore lissé, V0.23.14)
  const dropAir=function(x,y,zG){
    if(airHere(x,y)&&zG>z+1+1e-9)moves.push({r:1,x:rnd(x),y:rnd(y),z:rnd(z+1)});
  };
  // 011 : VIDE D'ABORD (feedback « après la spirale tu rentres en pleine
  // matière en rampe circulaire alors qu'il y a plein de vide avant ») —
  // après la spirale tout le plancher du niveau est du vide : avant toute
  // hélice/rampe en matière, on cherche un point Q à portée de la cible où
  // le disque D/2 est ENTIÈREMENT balayé (ou en air), ON Y PLONGE À PLAT
  // (sûr par construction : faoPlungeClear, test 007), puis on accoste la
  // cible à cote z (liaison latérale à travers le déjà-usiné, centre
  // toujours dans la région = aucun gouge). L'entrée circulaire (arc
  // tangent) vient ensuite, depuis le vide. Rejeté si le vide n'est pas
  // joignable à cote (mur entre Q et la cible = gouge) : repli hélice /
  // rampe inchangé (marge E0, 1re attaque).
  const voidWay=function(tx,ty){
    if(!sweptNow&&!remPt)return null;
    const step=Math.max(2,D*0.12),Rmax=Math.min(45,Math.max(18,D*1.6));
    const maxK=Math.ceil(Rmax/step);
    for(let k=1;k<=maxK;k++){
      const rad=k*step;
      const n=Math.max(6,Math.ceil(2*Math.PI*rad/step));
      for(let j=0;j<n;j++){
        const a=j/n*2*Math.PI;
        const qx=tx+rad*Math.cos(a),qy=ty+rad*Math.sin(a);
        // 2026-10-22-003 : Q dans l'AIR (hors brut-corps) — admis hors de la
        // zone « avec brut » (zoneSafe : limite + rouge seulement)
        const qa=airHere(qx,qy);
        if(qa){if(!airIn(qx,qy)||!segAir(qx,qy,tx,ty))continue;}
        else{if(!inside(qx,qy))continue;
          if(!segClear(qx,qy,tx,ty))continue;
          if(!plungeOK(qx,qy))continue;}
        return {x:qx,y:qy};
      }
    }
    return null;
  };
  // 011 : arrivée sur le vide — rapide en hauteur au-dessus de Q puis
  // PLONGÉE À PLAT sur Q (disque clair par construction de voidWay).
  // 10-09-002 : lever + rapide (« au plus vite en l'air ») SAUF liaison
  // courte (< faoRapideMin) et sûre : G1 à plat dans le vide (sauter pour
  // un hop de quelques centimètres à chaque anneau, c'est n'importe quoi).
  const arriveVoid=function(qx,qy){
    const prev=moves.length?moves[moves.length-1]:null;
    const ddx=qx-(prev?prev.x:0), ddy=qy-(prev?prev.y:0);
    if(prev&&!prev.r&&Math.abs(prev.z-z)<1e-9&&
       ddx*ddx+ddy*ddy<linkMax*linkMax&&
       (segClear(prev.x,prev.y,qx,qy)||(remPt&&segAir(prev.x,prev.y,qx,qy)))){ pushCut(qx,qy); return; }
    const zG=gotoXY(qx,qy);
    dropAir(qx,qy,zG);
    if(Math.abs(zG-z)>1e-9)moves.push({r:0,ent:1,x:rnd(qx),y:rnd(qy),z:z});
  };
  // 2026-10-10-001 (retour « je ne vois aucune entrée en cercles tangents ») :
  // ARC CONCAVE SÛR en tête de l'entrée escargot — même règle que arcEnter
  // (adaptatif) : ancre ET chaque point de l'arc (centre outil suivi) à
  // >= rrM de l'ombre (inside), accès par accostage de coupe / plongée 007 /
  // vide 011 / hélice 008 sur l'ancre, puis MÊME arc tangent vers l'intérieur.
  // false = cascade sûre de entryTo (plongée/vide/hélice sur la cible, rampe
  // de l'appelant). Aucune morsure de paroi : le croissant est refusé par
  // inside (le gouge 006 venait du passe-droit insideSil).
  const rhoCircS=faoCircRhos(D,ae,(opt&&opt.entryR));
  const arcEntry=function(x,y,ux,uy){
    if(!(ux*ux+uy*uy>1e-12))return false;
    const emitArc=function(s){
      moves.push({r:0,ent:1,x:rnd(x),y:rnd(y),z:z,
        arc:{i:s.cx-s.sx,j:s.cy-s.sy,cw:s.cw}});
    };
    for(let ri=0;ri<rhoCircS.length;ri++){
      const sides=faoSidesCirc(x,y,ux,uy,rhoCircS[ri]);
      if(!sides)continue;
      for(let i=0;i<sides.length;i++){
        const s=sides[i];
        if(!inside(s.sx,s.sy))continue;
        const pts2=faoCircArcPts(s,x,y);
        if(!pts2)continue;
        let okA=true;
        for(let k=0;k<pts2.length;k++)if(!inside(pts2[k][0],pts2[k][1])){okA=false;break;}
        if(!okA)continue;
        const prev=moves.length?moves[moves.length-1]:null;
        const atZ=!!(prev&&!prev.r&&Math.abs(prev.z-z)<1e-9);
        // (1) déjà à la cote : accostage de coupe jusqu'à l'ancre, puis arc.
        if(atZ&&linkNear(prev.x,prev.y,s.sx,s.sy)&&segClear(prev.x,prev.y,s.sx,s.sy)){ pushCut(s.sx,s.sy); emitArc(s); return true; }
        // (2) plongée sûre sur l'ancre (007 : disque déjà balayé/en air).
        if(plungeOK(s.sx,s.sy)){
          const zG=gotoXY(s.sx,s.sy);
          dropAir(s.sx,s.sy,zG);
          if(Math.abs(zG-z)>1e-9)moves.push({r:0,ent:1,x:rnd(s.sx),y:rnd(s.sy),z:z});
          emitArc(s);
          return true;
        }
        // (3) vide d'abord (011) : plongée plate sur Q, accostage, arc.
        if(sweptNow||remPt){
          const Qs=voidWay(s.sx,s.sy);
          if(Qs){ arriveVoid(Qs.x,Qs.y); pushCut(s.sx,s.sy); emitArc(s); return true; }
        }
        // (4) hélice à orbite légale sur l'ancre (008) — émission seulement
        // si le spot est légal (aucun rapide orphelin si l'appelant rampe).
        if(!insideSil(s.sx,s.sy))continue;
        const hr=pickHr(s.sx,s.sy);
        let hUse=hr;
        if(!(hUse>0)){
          hUse=Math.max(1,D*0.2);
          while(hUse>0.5&&!okOrbPt(s.sx,s.sy,hUse))hUse-=0.5;
          if(!(hUse>0.5&&okOrbPt(s.sx,s.sy,hUse)))continue;
        }
        const zG2=gotoXY(s.sx,s.sy);
        const hS=remAdj(s.sx,s.sy,Math.max(faoHelixSpot(mesh,s.sx,s.sy,hUse,r,z,brutTop,planes),hFloor));
        descend(s.sx,s.sy,zG2,hS);
        faoHelixEntry(s.sx,s.sy,hS,z,hUse,D).slice(1).forEach(function(m){moves.push(m);});
        pushCut(s.sx,s.sy);
        emitArc(s);
        return true;
      }
    }
    return false;
  };
  // 007 : hauteur de départ communiquée au RAMPAGE quand entryTo renvoie false.
  let rampZ0=0;
  const entryTo=function(x,y,ux,uy){
    // 2026-10-10-001 (retour cercles tangents) : ARC CONCAVE SÛR D'ABORD
    // (arcEntry — ancre/points >= rrM de l'ombre, accès sûrs 007/011/008) ;
    // la cascade sûre historique reste le repli : plongée 007 sur la cible /
    // vide 011 / hélice à orbite légale / repli RAMPE le long du chemin
    // (descente en avançant, jamais à plat sur du brut restant). renvoie
    // true = entrée sûre émise ; false = l'APPELANT RAMPE (rampZ0 = hauteur
    // déjà émise).
    if(arcEntry(x,y,ux,uy))return true;
    // 011 : VIDE D'ABORD (repli générique — auto, ou circ sans ancre) — le
    // disque de la cible est déjà entièrement balayé ou en air : plongée à
    // plat directement, AVANT toute hélice. Après la spirale le plancher du
    // niveau est du vide partout : une hélice ici serait exactement le
    // « rampe circulaire en pleine matière » du feedback.
    if(plungeOK(x,y)){
      const zG=gotoXY(x,y);
      dropAir(x,y,zG);
      if(Math.abs(zG-z)>1e-9)moves.push({r:0,ent:1,x:rnd(x),y:rnd(y),z:z});
      pushCut(x,y);
      return true;
    }
    // 011 : sinon le vide est peut-être joignable À CÔTÉ : Q où le disque est
    // clair, plongée plate sur Q, puis accoste la cible à cote z.
    const Qw=voidWay(x,y);
    if(Qw){
      arriveVoid(Qw.x,Qw.y);
      pushCut(x,y);
      return true;
    }
    // 008 : hélice de descente au point d'attaque UNIQUEMENT dans la
    // silhouette de la pièce (centre de poche : direction dégénérée au pôle,
    // pas d'arc possible) — hors silhouette (cadre E0, marge) : aucun
    // ressort dans l'air, l'appelant ramp le long du chemin.
    const zG=gotoXY(x,y);
    if(insideSil(x,y)){
      const hr=pickHr(x,y);
      const hStart=remAdj(x,y,Math.max(faoHelixSpot(mesh,x,y,hr>0?hr:0,r,z,brutTop,planes),hFloor));
      descend(x,y,zG,hStart);
      if(hr>0){
        faoHelixEntry(x,y,hStart,z,hr,D).slice(1).forEach(function(m){moves.push(m);});
        pushCut(x,y);
        return true;
      }
      let hrF=Math.max(1,D*0.2);
      while(hrF>0.5&&!okOrbPt(x,y,hrF))hrF-=0.5;
      if(hrF>0.5&&okOrbPt(x,y,hrF)){
        faoHelixEntry(x,y,hStart,z,hrF,D).slice(1).forEach(function(m){moves.push(m);});
        pushCut(x,y);
        return true;
      }
    }
    const hStart2=remAdj(x,y,Math.max(faoHelixSpot(mesh,x,y,0,r,z,brutTop,planes),hFloor));
    descend(x,y,zG,hStart2);
    rampZ0=hStart2; // l'air vers hStart2 est déjà émis : le rampage continue à z
    return false;
  };
  // --- spirale : R(θ) = pitch·θ/2π, échantillonnage à corde s (borné),
  // pas angulaire borné à π/6 près du centre.
  const s=Math.max(0.5,Math.min(Math.max(pitch,D*0.25),D*0.5));
  const thMax=2*Math.PI*nSp;
  let th=0,guard=0,atCut=false,prevIn=false,px=cx,py=cy;
  // V0.99.88 : échantillons suivants de la spirale (même pas que la boucle), légaux et contigus
  const spiralAhead=function(th0,x0,y0){
    const out=[[x0,y0]];let t=th0,qx=x0,qy=y0,L=0;
    for(let g=0;g<4000&&L<zigL;g++){
      const Rt=pitch*t/(2*Math.PI);
      t+=(Rt>1e-9)?Math.min(s/Rt,Math.PI/6):Math.PI/6;
      if(t>thMax)break;
      const R2=pitch*t/(2*Math.PI),nx2=cx+R2*Math.cos(t),ny2=cy+R2*Math.sin(t);
      if(!inside(nx2,ny2)||!segClear(qx,qy,nx2,ny2))break;
      L+=Math.hypot(nx2-qx,ny2-qy);out.push([nx2,ny2]);qx=nx2;qy=ny2;
    }
    return out;
  };
  // V0.99.88 (« enlever la pente partout… remplacer toutes ces pentes par des mm/tour ») : plus de
  // rampe en pente (0,4 ≈ 22°, paliers de 2 mm, V0.23.24) — RAMPE EN ZIGZAG sur le début du trajet :
  // un aller-retour = un tour, qui descend de « Rampe : descente / tour » (proposée à 10 % du Ø).
  // Aller-retour sur au plus 2·Ø de trajet légal et contigu ; fin au point de départ, à la cote :
  // la passe repart de là et reprend à la cote toute la portion de la rampe (une longue rampe le
  // long de la spirale aurait laissé de la matière sous les tours faits en descendant).
  const zigTour=faoRampTour(D),zigL=2*D;
  // points légaux et contigus à partir de pts[i0] (f : élément -> [x,y]) ; libre : sans segClear
  const aheadOf=function(pts,i0,f,libre){
    const g=f||function(q){return q;};
    const a0=g(pts[i0]),out=[[a0[0],a0[1]]];let L=0;
    for(let k=i0+1;k<pts.length&&L<zigL;k++){
      const b=g(pts[k]),a=out[out.length-1];
      if(!libre&&!segClear(a[0],a[1],b[0],b[1]))break;
      L+=Math.hypot(b[0]-a[0],b[1]-a[1]);out.push([b[0],b[1]]);
    }
    return out;
  };
  const zigRamp=function(pts){
    // pts[0] = départ : l'outil y est déjà, à rampZ0 (entryTo a refusé) ; descend en zigzag
    if(!(rampZ0>z+1e-9))return true;
    const zz=faoZigzag(pts,rampZ0,z,zigTour,zigL,rnd);
    if(!zz)return false;
    zz[zz.length-1].x=rnd(zz[zz.length-1].x);zz[zz.length-1].y=rnd(zz[zz.length-1].y);
    zz.forEach(function(m){moves.push(m);});
    return true;
  };
  // départ de rampe : zigzag ; sans aucune place (< 0,05 mm) : micro-hélice, sinon plongée claire
  // (sinon la cote atteinte est gardée, comme la fin de rampe anticipée)
  const zigStart=function(x,y,pts){
    if(zigRamp(pts))return;
    if(!(rampZ0>z+1e-9))return;
    let orbOk=true;
    for(let k=0;k<8;k++){const a=k/8*2*Math.PI;if(!inside(x+0.5*Math.cos(a),y+0.5*Math.sin(a))){orbOk=false;break;}}
    if(orbOk)faoHelixEntry(x,y,rampZ0,z,0.5,D).slice(1).forEach(function(m){moves.push(m);});
    else if(plungeOK(x,y))moves.push({r:0,x:rnd(x),y:rnd(y),z:z});
  };
  while(spOn&&th<=thMax&&guard++<400000){
    const R=pitch*th/(2*Math.PI);
    const x=cx+R*Math.cos(th), y=cy+R*Math.sin(th);
    if(inside(x,y)){
      // Direction d'attaque = tangente CCW de la spirale en (x,y) — l'arc
      // circulaire arrive en tangence sur le sens de coupe ; centre exact
      // (R=0) : repli sur le pas de l'échantillon.
      let ex=-(y-cy), ey=(x-cx);
      if(Math.hypot(ex,ey)<1e-9){ ex=x-px; ey=y-py; }
      if(!atCut||!prevIn||!segClear(px,py,x,y)){
        // 007 : aucune entrée sûre ici (pas d'ancre balayée, pas d'orbite tenable) -> RAMPE
        // sur la spirale ; V0.99.88 : en zigzag sur les échantillons suivants, fin ici à la cote
        if(!entryTo(x,y,ex,ey))zigStart(x,y,spiralAhead(th,x,y));
      }
      else pushCut(x,y);
      atCut=true; prevIn=true; px=x; py=y;
    }else prevIn=false;
    th+=(R>1e-9)?Math.min(s/R,Math.PI/6):Math.PI/6;
  }
  // --- CÔTÉS (2026-10-11-001) : ARCS CONCENTRIQUES par côté — remplace le
  // zigzag DROIT de la 004 (demande « les passes après la spirale étaient de
  // type circulaire avant et maintenant elles sont droites — cela ne me plaît
  // pas ; le parcours circulaire se rapproche du trochoïdal »). La spirale
  // centrale (Rcent = murs proches) a ouvert le disque ; la matière restante
  // — les extrémités le long de X interne (SENS LONG force l'axe long en X,
  // remis en place à la sortie) — s'éclaircit par DEMI-ANNEAUX en « D »
  // centrés sur (cx,cy) : rayons de Rsp (dernier tour de spirale) jusqu'à
  // Rmax, pas radial = pitch, échantillonnage angulaire identique à la
  // spirale (corde s, Δθ ≤ π/6), plage bornée au demi-plan du côté — LE PLAN
  // MÉDIAN x=cx EST UNE LIMITE TEMPORAIRE : aucun arc ne le dépasse. Côté de
  // DÉPART = côté de la fin de spirale (le levier du dernier tour), l'autre
  // côté ensuite — UN SEUL croisement : le pont rejoint l'extrémité du
  // demi-anneau voisin posée SUR le plan médian (G1 sûr dans le déjà usiné,
  // sinon une unique entrée/rapide). Sérpentin par rayon (alternance de sens,
  // lien radial court = pitch validé segClear, repli entryTo) — aucun G0
  // radiating entre les deux bouts ; aucune ligne droite : parcours circulaire
  // (pré-trochoïdal) comme avant la 004. AVALANT (demande « quand Avalant est
  // sélectionné, il faut travailler toujours dans le même sens ! ») : les
  // demi-anneaux sont alors TOUS parcourus dans le MÊME sens angulaire (comme
  // la spirale, CCW) — pas de sérpentin ; les retours de rayon se font par la
  // corde le long du plan médian (G1 à la cote dans le déjà usiné) et le
  // croisement entre côtés longe aussi le plan. Bidir (défaut sans champ) :
  // sérpentin (retournement vers l'extrémité la plus proche), inchangé.
  const avalant=!!(opt&&opt.sens==='avalant');
  // V1.33.0 (Fred, 21/12 : « Dans Fusion, la 1ère passe, la plus profonde, celle qui débourre la
  // matière, vient finir la paroi directement, elle ne fait pas le tour complet avant de remonter
  // d'un pas ») : PAROI FINIE AU PASSAGE (op.trParoi, variante du Trochoïdal). Un demi-anneau coupé
  // par une paroi va jusqu'à elle (bout cherché exactement, plus à un pas d'échantillon près), puis
  // la LONGE vers le centre jusqu'au demi-anneau d'avant : la paroi est finie au fur et à mesure du
  // débourrage. Ne restent pour la passe de faces que les morceaux qu'aucun anneau n'a longés
  // (bouts que la fraise ne peut atteindre en longeant), faits à la fin — plus de tour complet.
  const parD=!!(opt&&opt.paroiDirecte);
  const pdCum=function(ch){ if(ch._cum)return ch._cum;
    const P=ch.pts,n=P.length,m=ch.closed?n:n-1,c=new Float64Array(m+1);
    for(let i=0;i<m;i++){const a=P[i],b=P[(i+1)%n];c[i+1]=c[i]+Math.hypot(b[0]-a[0],b[1]-a[1]);}
    ch._cum=c;return c; };
  const pdAt=function(ch,s){ const c=pdCum(ch),m=c.length-1,L=c[m],P=ch.pts,n=P.length;
    if(ch.closed)s=L>0?((s%L)+L)%L:0; else s=Math.max(0,Math.min(L,s));
    let lo=0,hi=m;while(hi-lo>1){const md=(lo+hi)>>1;if(c[md]<=s)lo=md;else hi=md;}
    const a=P[lo],b=P[(lo+1)%n],t=c[lo+1]>c[lo]?(s-c[lo])/(c[lo+1]-c[lo]):0;
    return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]; };
  // bout exact d'un demi-anneau : dernier angle dedans entre tIn (dedans) et tOut (dehors)
  const pdCross=function(R,tIn,tOut){
    for(let it=0;it<16;it++){const tm=(tIn+tOut)/2;if(inside(cx+R*Math.cos(tm),cy+R*Math.sin(tm)))tIn=tm;else tOut=tm;}
    return [tIn,cx+R*Math.cos(tIn),cy+R*Math.sin(tIn),true,1]; };
  // la paroi depuis (x,y), vers le centre, jusqu'au rayon Rlo (anneau d'avant), sans passer le
  // plan médian ni sortir de la zone ; null si aucune chaîne de paroi ne passe là
  // abscisse s d'une chaîne déjà longée ?
  const pdCovAt=function(ch,s,ex){if(!ch._cov)return false;const L=pdCum(ch)[ch._cum.length-1];
    for(let i=0;i<ch._cov.length;i++){const v=ch._cov[i];if(ex!==undefined&&v[2]===ex)continue;
      for(let w=(ch.closed?-1:0);w<=(ch.closed?1:0);w++){const t=s+w*L;if(t>=v[0]-0.05&&t<=v[1]+0.05)return true;}}
    return false;};
  // glissement à la cote le long d'une paroi déjà longée, de sa à sb (sens le plus court) ; null sinon
  const pdPath=function(ch,sa,sb,ex){const c=pdCum(ch),L=c[c.length-1];let d=sb-sa;
    if(ch.closed){d=((d%L)+L)%L;if(d>L/2)d-=L;}
    if(Math.abs(d)>4*D+4*pitch)return null;
    const n=Math.max(1,Math.ceil(Math.abs(d)/0.25));
    for(let k=0;k<=n;k++)if(!pdCovAt(ch,sa+d*k/n,ex))return null;
    const q=[];const m=c.length-1;
    for(let w=(ch.closed?-1:0);w<=(ch.closed?1:0);w++)for(let j=0;j<=m;j++){const v=c[j]+w*L,t=(v-sa)/d;if(d!==0&&t>1e-9&&t<1-1e-9)q.push([t,v]);}
    q.sort(function(a,b){return a[0]-b[0];});
    const out=q.map(function(e){return pdAt(ch,e[1]);});out.push(pdAt(ch,sa+d));return out;};
  // point (x,y) sur une chaîne de paroi : {ch, s, d}. V1.33.1 (SIRAP-14-002, Fred : « Je ne vois pas
  // de différences ! ») : avec une fraise torique, la paroi suivie (contact réel de l'outil) passe
  // 1 à 2,5 mm plus loin que le bout des arcs (cylindre) — cherchée jusqu'à 15 % du Ø (3 mm au
  // plus), le trait d'accès contrôlé sur l'outil réel (linkOK)
  const pdTol=Math.max(0.3,Math.min(3,D*0.15));
  const pdProj=function(x,y){
    let bc=null,bs=0,bd=pdTol;
    for(let ci=0;ci<rem.length;ci++){const ch=rem[ci],bb=ch.bb;
      if(ch.fr)continue; // le cadre du brut (dans l'air) reste à la passe de faces, d'un tenant
      if(bb&&(x<bb[0]-bd||x>bb[2]+bd||y<bb[1]-bd||y>bb[3]+bd))continue;
      const P=ch.pts,n=P.length,m=ch.closed?n:n-1,c=pdCum(ch);
      for(let i=0;i<m;i++){const a=P[i],b=P[(i+1)%n],dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy;
        let t=L2>0?((x-a[0])*dx+(y-a[1])*dy)/L2:0;if(t<0)t=0;else if(t>1)t=1;
        const d=Math.hypot(x-(a[0]+t*dx),y-(a[1]+t*dy));
        if(d<bd){bd=d;bc=ch;bs=c[i]+t*(c[i+1]-c[i]);}}}
    if(bc&&bd>0.3){const q=pdAt(bc,bs);if(!linkOK(x,y,q[0],q[1]))return null;}
    return bc?{ch:bc,s:bs,d:bd}:null;};
  // COIN que le demi-anneau coupe en travers (de son départ S à son arrivée E, la paroi s'éloigne
  // du centre puis revient, sans dépasser l'anneau suivant) : aucun anneau n'y passera — la paroi
  // y est suivie tout de suite, de S à E (même sens que l'arc), puis la fraise revient à S en
  // glissant sur ce qu'elle vient de faire. null s'il n'y a pas de coin.
  const pdCorner=function(S,E,R,side){
    const a=pdProj(S[1],S[2]),b=pdProj(E[1],E[2]);
    if(!a||!b||a.ch!==b.ch)return null;
    const ch=a.ch,c=pdCum(ch),L=c[c.length-1];
    let d=b.s-a.s;
    if(ch.closed){d=((d%L)+L)%L;} // essai dans les deux sens sur une chaîne fermée
    const tries=ch.closed?[d,d-L]:[d];
    for(let ti=0;ti<tries.length;ti++){const dd=tries[ti];
      if(Math.abs(dd)<0.3||Math.abs(dd)>4*D+4*pitch)continue;
      const n=Math.ceil(Math.abs(dd)/0.25);let ok=true,mx=0;
      for(let k=1;k<n&&ok;k++){const p=pdAt(ch,a.s+dd*k/n),dc=Math.hypot(p[0]-cx,p[1]-cy);
        if(dc>R+pitch+0.01||(p[0]-cx)*side<-1e-9||(zoneAt&&!zoneAt(p[0],p[1])))ok=false;
        if(dc>mx)mx=dc;}
      if(!ok||mx<R+0.05)continue;
      const q=[],m=c.length-1;
      for(let w=(ch.closed?-1:0);w<=(ch.closed?1:0);w++)for(let j=0;j<=m;j++){const v=c[j]+w*L,t=(v-a.s)/dd;if(t>1e-9&&t<1-1e-9)q.push([t,v]);}
      q.sort(function(u,v){return u[0]-v[0];});
      const out=q.map(function(e){return pdAt(ch,e[1]);});out.push(pdAt(ch,a.s+dd));
      (ch._cov||(ch._cov=[])).push([Math.min(a.s,a.s+dd),Math.max(a.s,a.s+dd),pdGen]);
      return out;}
    return null;};
  const pdWalk=function(x,y,Rlo,side){
    const pj=pdProj(x,y);
    if(!pj)return null;
    const bc=pj.ch,bs=pj.s;
    const c=pdCum(bc),L=c[c.length-1],dC=function(p){return Math.hypot(p[0]-cx,p[1]-cy);};
    const d0=dC(pdAt(bc,bs)),dp=dC(pdAt(bc,bs+0.3)),dm=dC(pdAt(bc,bs-0.3));
    const okP=bc.closed||bs+0.3<=L,okM=bc.closed||bs-0.3>=0;
    let dir=0;
    if(okP&&dp<d0-1e-6&&(!okM||dp<=dm))dir=1; else if(okM&&dm<d0-1e-6)dir=-1;
    if(!dir)return null;
    const out=[],st=0.25,cap=Math.min(bc.closed?L:1/0,4*D+4*pitch);
    let s=bs,prevD=d0;
    for(let k=1;k*st<=cap+1e-9;k++){
      const s2=bs+dir*k*st;
      if(!bc.closed&&(s2<-1e-9||s2>L+1e-9))break;
      const p=pdAt(bc,s2),d=dC(p);
      if((p[0]-cx)*side<-1e-9)break;
      if(zoneAt&&!zoneAt(p[0],p[1]))break;
      // V1.33.3 (Fred : « dès qu'il y a des renforts, tu n'arrives pas à finir dans le mouvement ») :
      // une paroi qui s'écarte du centre (creux, renfort) n'arrête plus la marche tant qu'elle reste
      // dans la bande de l'anneau suivant (≤ R + pas, comme les coins) — avant : arrêt au 1er recul
      if(d>Rlo+3*pitch+0.01)break;
      out.push(p);s=s2;prevD=d;
      if(d<=Rlo||pdCovAt(bc,s2))break; // jusqu'à la paroi déjà longée par un anneau d'avant
    }
    if(!out.length||Math.abs(s-bs)<0.2)return null;
    (bc._cov||(bc._cov=[])).push([Math.min(bs,s),Math.max(bs,s),pdGen]);
    if(pj.d>0.05)out.unshift(pdAt(bc,bs)); // accès à la paroi depuis le bout de l'arc
    // points alignés retirés (pas de 0,25 mm le long d'une paroi droite)
    const q=[out[0]];
    for(let i=1;i<out.length-1;i++){const a=q[q.length-1],b=out[i],e=out[i+1],dx=e[0]-a[0],dy=e[1]-a[1],Le=Math.hypot(dx,dy);
      if(Le<1e-9||Math.abs((b[0]-a[0])*dy-(b[1]-a[1])*dx)/Le>0.002)q.push(b);}
    if(out.length>1)q.push(out[out.length-1]);
    q.ch=bc;q.s=s;q.s0=bs;
    return q;
  };
  let pdLast=null; // bout de la dernière paroi longée (la fraise y est restée)
  let pdGen=0; // n° du morceau en cours : ses propres parois (pas encore usinées) ne comptent pas comme « déjà longées »
  // fin du niveau : les morceaux de paroi longés sortent des chaînes de faces — la passe de faces
  // ne fait plus que ce qu'aucun anneau n'a longé
  const pdSplit=function(){
    const out=[];
    const sub=function(ch,u0,u1){const c=pdCum(ch),m=c.length-1,L=c[m],q=[pdAt(ch,u0)];
      for(let w=0;w<(ch.closed?2:1);w++)for(let j=0;j<=m;j++){const v=c[j]+w*L;if(v>u0+1e-9&&v<u1-1e-9)q.push(pdAt(ch,v));}
      q.push(pdAt(ch,u1));return q;};
    const keep=[];
    for(let ci=0;ci<rem.length;ci++){const ch=rem[ci],c=pdCum(ch),L=c[c.length-1];
      if(ch.fr||!ch._cov||!ch._cov.length){keep.push(ch);continue;}
      let iv=[];
      ch._cov.forEach(function(v){let a=v[0],b=v[1];
        if(ch.closed){if(b-a>=L){iv=[[0,L]];return;}const k=Math.floor(a/L);a-=k*L;b-=k*L;
          if(b>L){iv.push([a,L]);iv.push([0,b-L]);}else iv.push([a,b]);}
        else iv.push([Math.max(0,a),Math.min(L,b)]);});
      iv.sort(function(p,q){return p[0]-q[0];});
      const mg=[];iv.forEach(function(v){const l=mg[mg.length-1];if(l&&v[0]<=l[1]+0.05)l[1]=Math.max(l[1],v[1]);else mg.push([v[0],v[1]]);});
      const fr=[];
      if(ch.closed){if(mg.length&&mg[0][1]-mg[0][0]>=L-0.05)continue;
        for(let i=0;i<mg.length;i++){const a=mg[i][1],b=i+1<mg.length?mg[i+1][0]:mg[0][0]+L;if(b-a>0.3)fr.push([a,b]);}}
      else{let a=0;mg.forEach(function(v){if(v[0]-a>0.3)fr.push([a,v[0]]);a=Math.max(a,v[1]);});if(L-a>0.3)fr.push([a,L]);}
      fr.forEach(function(u){out.push(sub(ch,u[0],u[1]));});
    }
    rem.length=0;keep.forEach(function(ch){rem.push(ch);});
    out.forEach(function(P){let Lp=0;for(let i=1;i<P.length;i++)Lp+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);
      if(P.length>=2&&Lp>=0.3)rem.push({pts:P,closed:false,bb:faoPtsBB(P)});});
  };
  const clearArcs=function(side,pyRef){
    const thA=side>0?-Math.PI/2:Math.PI/2;
    const thB=side>0?Math.PI/2:3*Math.PI/2;
    // 1er rayon commencé par l'extrémité du demi-anneau la plus proche du
    // point d'arrivée (fin de spirale pour le 1er côté, fin du côté précédent
    // pour le 2nd) : le pont devient un court G1, pas une rapide longue.
    // avalant : sens unique — début toujours à thA (aucun retournement).
    let rev=avalant?false:((side>0)?(pyRef>=cy):(pyRef<cy));
    const Rsp=pitch*nSp; // rayon atteint par la spirale (thMax)
    let nEm=0,ag=0;
    // V0.99.43 (retour « il y en a un peu plus haut, au tout début, dans les 4 coins ») :
    // un demi-anneau coupé par les parois donne un morceau par COIN ; émis rayon par
    // rayon, la fraise allait d'un coin à l'autre à chaque rayon (remontée, traversée,
    // entrée par un trait en biais qui recoupait les arcs faits). Les morceaux sont
    // d'abord relevés, puis émis COIN PAR COIN : un morceau n'est pris que quand les
    // morceaux du rayon d'avant qu'il recouvre sont faits (engagement ≤ pas), et la
    // suite du morceau qu'on vient de finir passe d'abord.
    const runs=[];
    for(let R=Rsp,k=0;R<=Rmax+1e-9;R+=pitch,k++){
      const dth=Math.min(s/Math.max(R,0.5),Math.PI/6);
      const samp=[];
      for(let th=thA;th<=thB+1e-12;th+=dth){
        const x=cx+R*Math.cos(th),y=cy+R*Math.sin(th);
        samp.push([th,x,y,inside(x,y)]);
      }
      if(rev)samp.reverse();
      let had=false,cur=null;
      for(let i=0;i<=samp.length;i++){
        const sm=samp[i];
        if(sm&&sm[3]){had=true;if(!cur){cur=[];cur.oS=i>0?samp[i-1]:null;}cur.push(sm);continue;}
        if(cur){let a=1/0,b=-1/0;cur.forEach(function(q){if(q[0]<a)a=q[0];if(q[0]>b)b=q[0];});
          runs.push({k:k,R:R,rev:rev,dth:dth,pts:cur,a:a,b:b,done:false,oS:cur.oS,oE:sm||null});cur=null;}
      }
      if(had&&!avalant)rev=!rev; // sérpentin (bidir) : rayon suivant inversé
    }
    // arc de centre (ax,ay), rayon ar, de l'angle a0 sur da : centre outil toujours légal
    const arcIn=function(ax,ay,ar,a0,da){const n=Math.max(4,Math.ceil(Math.abs(da)*ar/0.5));
      for(let k=0;k<=n;k++){const a=a0+da*k/n;if(!inside(ax+ar*Math.cos(a),ay+ar*Math.sin(a)))return false;}return true;};
    const over=function(p,q){const m=Math.max(p.dth,q.dth)*1.5;return p.a<=q.b+m&&q.a<=p.b+m;};
    const ready=function(q){for(let i=0;i<runs.length;i++){const p=runs[i];if(p.k===q.k-1&&!p.done&&over(p,q))return false;}return true;};
    let last=null;
    for(let guardR=0;guardR<runs.length;guardR++){
      let best=null,bs=1/0;
      for(let i=0;i<runs.length;i++){const q=runs[i];if(q.done||!ready(q))continue;
        const f=q.pts[0];let sc=Math.hypot(f[1]-px,f[2]-py)+q.k*1e-6;
        if(last&&q.k===last.k+1&&over(last,q))sc-=1e9; // suite du morceau qui vient d'être fait
        if(sc<bs){bs=sc;best=q;}}
      if(!best)break;
      best.done=true;last=best;
      const sg=best.rev?-1:1,R=best.R;
      // V1.33.0 : paroi finie au passage — bouts exacts, puis la paroi longée (avant et après l'arc),
      // à la cote de la laisse radiale (chaînes décalées de r = rayon + Parois)
      let pdIn=null,pdOut=null,pdJ=false,wIn=null,pdW=false,pdCoin=false;pdGen++;
      if(parD){const P=best.pts.slice(),Rlo=R-2*pitch,mk=function(p){return [Math.atan2(p[1]-cy,p[0]-cx),p[0],p[1],true,1];};
        // coin coupé en travers par l'arc : paroi suivie de S à E, retour à S, puis l'arc
        if(best.oS&&best.oE){const c0=pdCross(R,P[0][0],best.oS[0]),c1=pdCross(R,P[P.length-1][0],best.oE[0]);
          const K=pdCorner(c0,c1,R,side);
          // V1.35.7 (Fred : « Traite les coins ») : la paroi du coin REMPLACE l'arc — une fois le coin
          // longé de S à E, l'arc ne coupait plus que du vide (pas ≤ rayon : tout ce qu'il enlève est
          // déjà pris par l'anneau d'avant ou par la paroi), et la fraise revenait à S pour le faire.
          // Un seul trait S → paroi → E, même sens, même charge qu'avant. Pas > rayon : ancien trajet.
          if(K&&pitch<=D/2+1e-9){P.length=0;P.push(c0);K.forEach(function(q){P.push(mk(q));});P.push(c1);pdCoin=true;}
          else if(K){const seq=[c0].concat(K.map(mk),K.slice(0,-1).reverse().map(mk),[c0]);for(let q=seq.length-1;q>=0;q--)P.unshift(seq[q]);}}
        if(best.oS){const c0=pdCoin?P[0]:pdCross(R,P[0][0],best.oS[0]);if(!pdCoin)P.unshift(c0);
          const w=pdWalk(c0[1],c0[2],Rlo,side);if(w){wIn=w;pdIn={ch:w.ch,s:w.s};}}
        if(best.oE){const c1=pdCoin?P[P.length-1]:pdCross(R,P[P.length-1][0],best.oE[0]);if(!pdCoin)P.push(c1);
          const w=pdWalk(c1[1],c1[2],Rlo,side);if(w){for(let q=0;q<w.length;q++)P.push(mk(w[q]));pdOut={ch:w.ch,s:w.s,s0:w.s0};}}
        best.pts=P;
        // la fraise est restée sur la paroi au bout du morceau d'avant : elle glisse à la cote le
        // long de la paroi déjà longée jusqu'au départ de celui-ci (au lieu de remonter)
        // V1.35.7 : seulement sur de la paroi RÉELLEMENT longée — avant, le coin et la paroi d'entrée du
        // morceau lui-même comptaient déjà : la fraise traversait le coin à l'envers, en pleine matière,
        // jusqu'au bout de la paroi d'entrée, puis revenait le refaire dans le bon sens
        if(pdLast&&pdIn&&pdLast.ch===pdIn.ch&&atCut){const wp=pdPath(pdIn.ch,pdLast.s,pdIn.s,pdGen);
          if(wp){wp.forEach(function(q){pushCut(q[0],q[1]);});const Q=moves[moves.length-1];px=Q.x;py=Q.y;prevIn=true;pdJ=true;}}
        // V1.33.2 (Fred : « tu finis les parois en sorties mais pas en entrées ! ») : arrivée à la cote
        // par la paroi d'avant → la paroi d'entrée est longée vers l'arc ; sinon l'entrée (plongée,
        // rampe) se fait au départ de l'arc, puis la paroi d'entrée est longée À LA COTE vers le
        // centre et la fraise revient dessus jusqu'au départ — avant, la rampe descendait le long de
        // la paroi et la laissait en escalier
        // V1.35.4 (Fred : « attaquer l'usinage par la paroi puis le trochoïdal, puis la paroi […] tu pars
        // à l'envers puis tu attaques le trochoïdal. Il faudrait que tout se fasse dans le même
        // mouvement ! ») : la fraise entre au BOUT de la paroi d'entrée (côté centre, déjà vidé par
        // les anneaux d'avant), la longe vers l'arc, fait l'arc, puis longe la paroi de sortie — un
        // seul trait, plus d'aller-retour. Seulement si elle peut s'y poser dans le vide (plongée à
        // plat à côté, ou glissement depuis la passe voisine) : jamais de rampe le long de la paroi.
        if(wIn){const K=wIn.map(mk);
          if(!pdJ){const W=K[K.length-1],wx=W[1],wy=W[2],dWc=Math.hypot(wx-cx,wy-cy);
            if(!(faoEntryCur&&faoEntryCur.mode==='helix')){const tL=[pitch+0.3,2*pitch,3*pitch];
              const tryQ=function(qx,qy){if(inside(qx,qy)&&plungeOK(qx,qy)&&segClear(qx,qy,wx,wy)){pdJ=true;best.rIn0=[qx,qy];}};
              // vers le centre d'abord (côté vidé), puis tout autour (paroi extérieure : le centre est derrière la pièce)
              for(let ti=0;ti<tL.length&&!pdJ;ti++){const t=tL[ti];if(t>dWc+1e-9)break;
                tryQ(cx+(dWc-t)*Math.cos(W[0]),cy+(dWc-t)*Math.sin(W[0]));}
              for(let ti=0;ti<2&&!pdJ;ti++)for(let a=1;a<12&&!pdJ;a++){const an=W[0]+Math.PI+(a%2?1:-1)*Math.ceil(a/2)*Math.PI/6;
                tryQ(wx+tL[ti]*Math.cos(an),wy+tL[ti]*Math.sin(an));}}
            if(!pdJ&&!pdLast&&atCut&&prevIn&&linkNear(px,py,wx,wy)&&segClear(px,py,wx,wy))pdJ=true;
            if(!pdJ&&plungeOK(wx,wy))pdJ=true; // bout de paroi déjà dans le vide (air, ou balayé) : plongée à plat dessus
            if(pdJ)pdW=true;}
          if(pdJ){for(let q=0;q<K.length;q++)P.unshift(K[q]);}
          else{const c0=P[0],seq=[c0].concat(K,K.slice(0,-1).reverse());for(let q=seq.length-1;q>=0;q--)P.unshift(seq[q]);}}
        // sinon : retour à la cote le long de la paroi qu'elle vient de longer, jusqu'au bout de
        // l'arc, si le départ suivant est alors à portée d'un glissement (passe voisine)
        if(pdW)pdJ=false; // entrée normale (plongée dans le vide ou glissement), au bout de la paroi
        if(!pdJ&&pdLast&&atCut){const B=pdAt(pdLast.ch,pdLast.s0),F=P[0];
          if(linkNear(B[0],B[1],F[1],F[2])&&linkOK(B[0],B[1],F[1],F[2])){const wp=pdPath(pdLast.ch,pdLast.s,pdLast.s0);
            if(wp){wp.forEach(function(q){pushCut(q[0],q[1]);});const Q=moves[moves.length-1];px=Q.x;py=Q.y;prevIn=true;}}}
        pdLast=null;}
      for(let i=0;i<best.pts.length&&ag++<500000;i++){
        const sm=best.pts[i];
        const th=sm[0],x=sm[1],y=sm[2];
        let ex=-Math.sin(th)*sg, ey=Math.cos(th)*sg;
        if(Math.hypot(ex,ey)<1e-9){ex=x-px;ey=y-py;}
        // début de morceau : enchaîné à la cote seulement vers la passe voisine (≤ 1,5·ae)
        if(i===0&&prevIn&&!linkNear(px,py,x,y))prevIn=false;
        if(!atCut||!prevIn||(!(sm[4]&&(i>0||pdJ))&&!segClear(px,py,x,y))){ // V1.33.0 : la paroi longée suit sa chaîne
          // V0.99.43 : entrée DROITE depuis l'arc d'avant (déjà vidé), le long du rayon —
          // au lieu d'un point de vide pris au hasard autour (trait en biais à travers
          // les arcs faits)
          let rIn=null;
          if(i===0&&!(faoEntryCur&&faoEntryCur.mode==='helix')){
            // juste en deçà de l'arc d'avant (0,3 mm : sur l'arc même, l'arrondi des
            // coordonnées fait refuser la plongée) — un trait court, d'un pas
            const tL=[pitch+0.3,2*pitch,3*pitch];
            if(best.rIn0)rIn=best.rIn0; // V1.35.4 : départ au bout d'une paroi, point de plongée déjà choisi
            for(let ti=0;ti<tL.length&&!rIn;ti++){const t=tL[ti];if(t>R+1e-9)break;
              const qx=cx+(R-t)*Math.cos(th),qy=cy+(R-t)*Math.sin(th);
              if(inside(qx,qy)&&plungeOK(qx,qy)&&segClear(qx,qy,x,y))rIn=[qx,qy];
            }
          }
          if(rIn){const zG=gotoXY(rIn[0],rIn[1]);dropAir(rIn[0],rIn[1],zG);
            if(Math.abs(zG-z)>1e-9)moves.push({r:0,ent:1,x:rnd(rIn[0]),y:rnd(rIn[1]),z:z});
            // V0.99.43 (Fred : « toujours finir en cercle, cercles aussi pour rentrer ») :
            // demi-cercle du point plongé jusqu'au départ, arrivée tangente à l'arc
            // (plus petit le long du rayon si le grand touche la paroi)
            const dIn=Math.hypot(x-rIn[0],y-rIn[1]),ux=(x-rIn[0])/dIn,uy=(y-rIn[1])/dIn;
            let okC=false;
            for(let f=1;f>=0.24&&!okC;f/=2){const hr=dIn*f/2;if(hr<0.75)break;
              const ax=x-2*hr*ux,ay=y-2*hr*uy,hcx=x-hr*ux,hcy=y-hr*uy;
              if(!arcIn(hcx,hcy,hr,Math.atan2(-uy,-ux),Math.PI*sg))continue;
              pushCut(ax,ay);const P0=moves[moves.length-1];
              moves.push({r:0,ent:1,x:rnd(x),y:rnd(y),z:z,arc:{i:rnd(hcx-P0.x),j:rnd(hcy-P0.y),cw:sg<0}});okC=true;}
            pushCut(x,y);}
          else if(!entryTo(x,y,ex,ey))zigStart(x,y,aheadOf(best.pts,i,function(q){return [q[1],q[2]];})); // V0.99.88 : zigzag
        }
        else pushCut(x,y);
        atCut=true; prevIn=true; px=x; py=y;
        nEm++;
      }
      // V0.99.43 : sortie en quart de cercle vers le centre (côté déjà vidé), sauf si
      // le morceau suivant s'enchaîne à la cote
      if(pdOut&&atCut){pdLast=pdOut;prevIn=true;continue;} // V1.33.0 : reste sur la paroi
      if(atCut&&best.pts.length){
        const E=best.pts[best.pts.length-1],nx=Math.cos(E[0]),ny=Math.sin(E[0]);
        const ex=-ny*sg,ey=nx*sg,rhoL=[pitch/2,pitch/3,1.5];
        for(let ri=0;ri<rhoL.length;ri++){const rho=rhoL[ri];
          const qcx=E[1]-rho*nx,qcy=E[2]-rho*ny;
          if(!arcIn(qcx,qcy,rho,Math.atan2(ny,nx),Math.PI/2*sg))continue;
          const fx=qcx+rho*ex,fy=qcy+rho*ey;
          moves.push({r:0,x:rnd(fx),y:rnd(fy),z:z,arc:{i:rnd(qcx-rnd(E[1])),j:rnd(qcy-rnd(E[2])),cw:sg<0}});
          px=fx;py=fy;break;}
      }
      prevIn=true; // fin de morceau : le suivant décide (passe voisine ou entrée)
    }
    return nEm;
  };
  // --- ESCARGOT (V0.23.15) : après la spirale, ANNEAUX PARALLÈLES AUX BORDS
  // (demande « dès qu'il y a des obstacles, il faut tourner autour et ainsi de
  // suite tout en finissant le brut restant par passe ») — au lieu des
  // demi-anneaux par côté du Trochoïdal. Les anneaux sont les lignes de niveau
  // de la DISTANCE au bord de la zone des centres (carte `mask` de la spirale :
  // pièce dilatée de r, îlots compris, zone, brut-corps) à ae, 2·ae, … : autour
  // d'un îlot ils l'entourent, puis se referment avec ceux de la paroi quand ils
  // se rejoignent. Ordre : région de la spirale d'abord, du plus profond vers
  // les faces (l'outil enlève ≤ ae à chaque tour, la matière toujours à droite,
  // sens de la spirale), le plus proche à niveau égal, puis la région suivante
  // la plus proche. Sautés : ce que la spirale a balayé (disque de rayon Rsp),
  // l'air (brut restant sous le disque d'outil ≤ z : remPt) et, avec la seule
  // boîte du brut, ce qui ne l'entame pas (frameTouch). Pas de reste au sommet
  // d'une bosse de distance plus basse que l'anneau suivant (plus de D/2 au-
  // dessus du dernier anneau) : un anneau à mi-pas l'entoure. Liaisons :
  // glissement à la cote vers la passe voisine (≤ 1,5·ae, sûr), sinon entrée.
  // Le tour des faces (plus bas) finit le niveau, inchangé.
  const snailRings=function(){
    const W=nx+2,H=ny+2,N=W*H,BIG=1e20;
    // distance euclidienne exacte (Felzenszwalb) aux cases à zéro de d2
    let d2=new Float64Array(N);
    const nmax=Math.max(W,H),fb=new Float64Array(nmax),db=new Float64Array(nmax),vb=new Int32Array(nmax),zb=new Float64Array(nmax+1);
    const edt1=function(n){
      let k=0;vb[0]=0;zb[0]=-BIG;zb[1]=BIG;
      for(let q=1;q<n;q++){
        let s=((fb[q]+q*q)-(fb[vb[k]]+vb[k]*vb[k]))/(2*q-2*vb[k]);
        while(s<=zb[k]){k--;s=((fb[q]+q*q)-(fb[vb[k]]+vb[k]*vb[k]))/(2*q-2*vb[k]);}
        k++;vb[k]=q;zb[k]=s;zb[k+1]=BIG;
      }
      k=0;
      for(let q=0;q<n;q++){while(zb[k+1]<q)k++;db[q]=(q-vb[k])*(q-vb[k])+fb[vb[k]];}
    };
    const edt=function(){
      for(let i=0;i<W;i++){for(let j=0;j<H;j++)fb[j]=d2[j*W+i];edt1(H);for(let j=0;j<H;j++)d2[j*W+i]=db[j];}
      for(let j=0;j<H;j++){for(let i=0;i<W;i++)fb[i]=d2[j*W+i];edt1(W);for(let i=0;i<W;i++)d2[j*W+i]=db[i];}
      const out=new Float64Array(N);
      for(let p=0;p<N;p++)out[p]=d2[p]>=BIG*0.5?1/0:Math.sqrt(d2[p])*h;
      return out;
    };
    // F : distance à TOUT le bord de la zone (parois, air, bord de boîte)
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(mask[j*nx+i])d2[(j+1)*W+i+1]=BIG;
    const F=edt();
    // G (V0.23.16) : distance aux seules PAROIS (pièce, limite, rouge) — l'air
    // ne compte pas : ses anneaux suivent la pièce depuis l'extérieur du brut
    d2=new Float64Array(N).fill(BIG);
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)if(wallC[j*nx+i])d2[(j+1)*W+i+1]=0;
    const G=edt();
    let Fmax=0;for(let p=0;p<N;p++)if(F[p]>Fmax)Fmax=F[p];
    const X0=gx0-h,Y0=gy0-h; // nœud (0,0) de la grille bordée
    // composantes 8-connexes de {Fld ≥ L}
    let Fld=F;
    const comps=function(L,lab){
      lab.fill(-1);let nc=0;const st=new Int32Array(N),mx=[];
      for(let p=0;p<N;p++){
        if(lab[p]>=0||!(Fld[p]>=L))continue;
        let sp=0,m=0;st[sp++]=p;lab[p]=nc;
        while(sp){const q=st[--sp];if(Fld[q]>m)m=Fld[q];
          const qi=q%W,qj=(q-qi)/W;
          for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){
            const ii=qi+di,jj=qj+dj;if(ii<0||jj<0||ii>=W||jj>=H)continue;
            const t=jj*W+ii;if(lab[t]<0&&Fld[t]>=L){lab[t]=nc;st[sp++]=t;}}}
        mx.push(m);nc++;
      }
      return mx;
    };
    // lignes de niveau (carrés marchants), côté F ≥ L à GAUCHE ; keep(p) = nœud admis
    const iso=function(L,keep){
      const nxt=new Int32Array(2*N).fill(-1),ex=new Float64Array(2*N),ey=new Float64Array(2*N);
      // bord de la grille sous tout niveau : toute ligne est FERMÉE (G ne s'annule
      // pas au bord — sans cela une ligne ouverte était refermée par une corde)
      const val=function(p){const pi=p%W,pj=(p-pi)/W;
        if(pi===0||pj===0||pi===W-1||pj===H-1)return -1;
        return keep(p)?Math.min(Fld[p],BIG):-1;};
      const cut=function(e,pa,pb,ax,ay,bx,by){
        const va=val(pa),vb2=val(pb),t=(L-va)/(vb2-va);
        ex[e]=X0+(ax+(bx-ax)*t)*h;ey[e]=Y0+(ay+(by-ay)*t)*h;return e;};
      for(let j=0;j<H-1;j++)for(let i=0;i<W-1;i++){
        const a=j*W+i,b=a+1,c=a+W+1,d=a+W;
        const ia=val(a)>=L,ib=val(b)>=L,ic=val(c)>=L,id=val(d)>=L;
        if(ia===ib&&ib===ic&&ic===id)continue;
        // arêtes du carré dans l'ordre trigonométrique a→b→c→d→a
        const E=[];
        if(ia!==ib)E.push([cut(2*a,a,b,i,j,i+1,j),ia]);
        if(ib!==ic)E.push([cut(2*b+1,b,c,i+1,j,i+1,j+1),ib]);
        if(ic!==id)E.push([cut(2*d,d,c,i,j+1,i+1,j+1),ic]);
        if(id!==ia)E.push([cut(2*a+1,a,d,i,j,i,j+1),id]);
        // [e, true] = sortie du côté haut ; segment sortie → entrée
        if(E.length===2){const o=E[0][1]?E[0]:E[1],n2=E[0][1]?E[1]:E[0];nxt[o[0]]=n2[0];}
        else if(E.length===4){
          const ctr=(val(a)+val(b)+val(c)+val(d))/4>=L;
          // E = [a-b, b-c, c-d, d-a] ; ia=ic (haut) ou ib=id (haut)
          if(ia){ if(ctr){nxt[E[0][0]]=E[1][0];nxt[E[2][0]]=E[3][0];}else{nxt[E[0][0]]=E[3][0];nxt[E[2][0]]=E[1][0];} }
          else{ if(ctr){nxt[E[1][0]]=E[2][0];nxt[E[3][0]]=E[0][0];}else{nxt[E[1][0]]=E[0][0];nxt[E[3][0]]=E[2][0];} }
        }
      }
      const loops=[],seen=new Uint8Array(2*N);
      for(let e=0;e<2*N;e++){
        if(nxt[e]<0||seen[e])continue;
        const P=[];let q=e,g=0;
        while(q>=0&&!seen[q]&&g++<4*N){seen[q]=1;P.push([ex[q],ey[q]]);q=nxt[q];}
        if(P.length>=3)loops.push(faoSimplifyPts(P.concat([P[0]]),0.01).slice(0,-1));
      }
      return loops;
    };
    // régions (8-connexes) de la zone des centres : une région finie avant l'autre
    const reg=new Int32Array(N);comps(1e-9,reg);
    const regAt=function(x,y){const i=Math.round((x-X0)/h),j=Math.round((y-Y0)/h);
      if(i<0||j<0||i>=W||j>=H)return -1;return reg[j*W+i];};
    // régions bordées par une paroi : anneaux de G, de l'extérieur vers la paroi ;
    // sans paroi (surfaçage, brut seul) : anneaux de F, du bord vers le centre
    let nReg=0;for(let p=0;p<N;p++)if(reg[p]+1>nReg)nReg=reg[p]+1;
    const hasW=new Uint8Array(nReg);
    for(let p=0;p<N;p++)if(reg[p]>=0&&G[p]<1/0)hasW[reg[p]]=1;
    let Gmax=0;for(let p=0;p<N;p++)if(reg[p]>=0&&G[p]<1/0&&G[p]>Gmax)Gmax=G[p];
    const Rsp=spOn?pitch*nSp:0,fT=(opt&&typeof opt.frameTouch==='function')?opt.frameTouch:null;
    const useful=function(x,y){
      if(Math.hypot(x-cx,y-cy)<=Rsp-1e-6)return false;       // balayé par la spirale
      if(!inside(x,y))return false;
      if(airHere(x,y))return false;                           // brut restant sous l'outil ≤ z
      if(fT&&!fT(x,y))return false;                           // hors de la boîte du brut
      return true;
    };
    const runs=[];
    // filtrage au pas ≤ 1 mm (les anneaux sont simplifiés : un côté droit n'a
    // que ses deux bouts), puis chaque morceau gardé est resimplifié
    const dens=function(P){const out=[],n=P.length,st=Math.max(0.5,Math.min(1,h));
      for(let i=0;i<n;i++){const a=P[i],c=P[(i+1)%n],L=Math.hypot(c[0]-a[0],c[1]-a[1]),m=Math.max(1,Math.ceil(L/st));
        for(let t=0;t<m;t++)out.push([a[0]+(c[0]-a[0])*t/m,a[1]+(c[1]-a[1])*t/m]);}
      return out;};
    const simp=function(P,closed){return closed?faoSimplifyPts(P.concat([P[0]]),0.01).slice(0,-1):faoSimplifyPts(P,0.01);};
    let regOK=null;
    const addLoops=function(lv,loops,extra){
      for(let li=0;li<loops.length;li++){
        const P=dens(loops[li]),n=P.length,ok=P.map(function(q){return useful(q[0],q[1])&&(!extra||extra(q));});
        // trou court (≤ 2·D le long de l'anneau, déjà vidé ou dans l'air) entre
        // deux morceaux utiles : parcouru à la cote s'il reste dans la zone —
        // une remontée par petite poche d'air coûtait plus que ce glissement
        if(ok.some(Boolean)&&!ok.every(Boolean)){
          let k0=0;while(!(ok[k0]&&!ok[(k0+n-1)%n]))k0++; // début d'un morceau utile : aucun trou à cheval
          for(let t=0;t<n;){const k=(k0+t)%n;if(ok[k]){t++;continue;}
            let e=t,L=0,leg=true;
            while(e<n&&!ok[(k0+e)%n]){const a=P[(k0+e)%n],c=P[(k0+e+1)%n];L+=Math.hypot(c[0]-a[0],c[1]-a[1]);if(!inside(a[0],a[1]))leg=false;e++;}
            if(leg&&L<=2*D&&e<n)for(let q=t;q<e;q++)ok[(k0+q)%n]=true;
            t=e;}
        }
        let rg=-1;for(let k=0;k<n&&rg<0;k++)if(ok[k])rg=regAt(P[k][0],P[k][1]);
        if(regOK&&!regOK(rg))continue;
        if(ok.every(Boolean)){runs.push({lv:lv,rg:rg,pts:simp(P,true),closed:true,dp:P});continue;}
        let k0=0;while(k0<n&&ok[k0])k0++;
        if(k0>=n)continue;
        let cur=null;
        for(let t=1;t<=n;t++){const k=(k0+t)%n;
          if(ok[k]){if(!cur)cur=[];cur.push(P[k]);}
          else if(cur){if(cur.length>=2)runs.push({lv:lv,rg:rg,pts:simp(cur,false),closed:false,dp:cur});cur=null;}}
      }
    };
    const all=function(){return true;};
    // ANNEAU DE BORD : le tour des faces (plus bas) ne suit que les parois de la
    // pièce ; le long d'une LIMITE DE ZONE (« au centre » : l'outil doit y aller)
    // le dernier anneau restait à ae du bord (Perçages : colonne de 40 mm
    // oubliée dans une rainure). Ligne de niveau à ~h, recollée au bord réel
    // (bissection sur inside, le long de la pente de la distance), gardée là
    // où aucune paroi de la pièce n'est à moins de r + ae/2 ; dans l'air
    // (bord du brut) elle tombe d'elle-même (useful).
    const rimL=r+0.5*pitch;
    const rim=function(loops){
      return loops.map(function(P){return P.map(function(q){
        const i=Math.min(W-2,Math.max(1,Math.round((q[0]-X0)/h))),j=Math.min(H-2,Math.max(1,Math.round((q[1]-Y0)/h))),p=j*W+i;
        let ux=-(F[p+1]-F[p-1]),uy=-(F[p+W]-F[p-W]);const L=Math.hypot(ux,uy);
        if(!(L>1e-12)||!inside(q[0],q[1]))return q;
        ux/=L;uy/=L;let lo=0,hi=2*h;
        if(inside(q[0]+ux*hi,q[1]+uy*hi))return q;
        for(let it=0;it<10;it++){const m=(lo+hi)/2;if(inside(q[0]+ux*m,q[1]+uy*m))lo=m;else hi=m;}
        return [q[0]+ux*lo,q[1]+uy*lo];
      });});
    };
    // … et seulement contre une LIMITE (zone, rouge) : le bord du brut-corps
    // est de l'air au-delà, le premier anneau suffit (pas de tour à 0,5 mm du brut)
    // V0.23.16 : sans zone, aucune limite — pas de tour du brut (MERLIN-23-001)
    const lim=zoneSafeL||zoneAt;
    // V0.23.21 : paroi proche → le tour des faces (à r de la paroi) passe là,
    // SAUF s'il y est hors limite : le long d'une face ROUGE la marge l'écarte,
    // et rien ne suivait la limite (brut laissé devant le flanc, test_fao_faces D)
    const noWall=function(q){
      if(!lim)return false;
      const dW=faoDistSeg(S.hash,q[0],q[1],rimL,rimL-1e-6);
      if(dW<rimL-1e-6){
        const s=Math.max(0,dW-r);let bp=q,bd=dW;
        if(s>1e-6)for(let a=0;a<16;a++){const t=a*Math.PI/8,p=[q[0]+s*Math.cos(t),q[1]+s*Math.sin(t)];
          const d=faoDistSeg(S.hash,p[0],p[1],rimL);if(d<bd){bd=d;bp=p;}}
        if(lim(bp[0],bp[1]))return false;
      }
      for(let a=0;a<8;a++){const t=a*Math.PI/4;if(!lim(q[0]+2*h*Math.cos(t),q[1]+2*h*Math.sin(t)))return true;}
      return false;};
    const lab=new Int32Array(N);
    const rings=function(Mx){
      for(let k=0;k*pitch<Mx;k++){
        const dk=k*pitch;
        if(k>=1&&dk<Mx)addLoops(dk,iso(dk,all));
        // sommet de bosse entre deux anneaux, à plus de D/2 du dernier : mi-pas
        const Lh=dk+pitch/2,mx=comps(Lh,lab),sel=[];
        let any=false;
        for(let c=0;c<mx.length;c++){sel.push(mx[c]<dk+pitch&&mx[c]>dk+0.45*D);if(sel[c])any=true;}
        if(any)addLoops(Lh,iso(Lh,function(p){return lab[p]>=0&&sel[lab[p]];}));
      }
    };
    // ===== V0.97.0 : UNE SEULE ENTRÉE (demande « 1 seule hélice, la fraise fait
    // toute la surface en escargot depuis le point d'entrée ; quand l'escargot
    // n'est plus possible, passer partout sans se relever, ou le moins possible »).
    // FRONT GÉODÉSIQUE : distance au point d'entrée mesurée DANS la zone (elle
    // contourne îlots et parois — Dijkstra à 32 voisins, quasi circulaire) ; ses
    // lignes de niveau à pitch, 2·pitch, … sont les passes. Un front touche
    // toujours le précédent : aucune nouvelle entrée n'est jamais nécessaire.
    // Tant qu'il est fermé (aucune paroi), deux fronts successifs sont fondus en
    // SPIRALE continue ; coupé par une paroi, il devient des arcs, enchaînés au
    // plus proche dès que leurs fronts précédents sont faits (engagement ≤ ae).
    // Sources : l'AIR de la région (bord du brut, déjà vidé : entrée à plat par
    // l'extérieur, aucune hélice), sinon UN point (centre retenu cx,cy, sinon le
    // pôle de la région) où l'unique hélice descend. Liaisons : glissement à la
    // cote vers la passe voisine, ou à travers le déjà-vidé (carte RG des disques
    // d'outil réellement balayés) ; sinon entrée habituelle (plongée dans le vide).
    const oneEntryFronts=function(){
      const NN=nx*ny,INFc=1/0;
      const pad=function(p){const i=p%nx,j=(p-i)/nx;return (j+1)*W+i+1;};
      // 1. air : disque d'outil hors matière à cette cote
      const boxOut=function(x,y){const dx=Math.max(B.x0-x,0,x-B.x1),dy=Math.max(B.y0-y,0,y-B.y1);return dx*dx+dy*dy>=0.25*D*D;};
      const airC=new Uint8Array(NN);
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=gx0+i*h,y=gy0+j*h;
        if(airHere(x,y)||(fT?!fT(x,y):boxOut(x,y)))airC[j*nx+i]=1;}
      // 2. sources + Dijkstra
      const T=new Float64Array(NN).fill(INFc);
      const hK=[],hV=[];
      const hPush=function(p,k){hK.push(k);hV.push(p);let c=hK.length-1;
        while(c>0){const q=(c-1)>>1;if(hK[q]<=k)break;hK[c]=hK[q];hV[c]=hV[q];c=q;}hK[c]=k;hV[c]=p;};
      const hPop=function(){const top=hV[0],lk=hK.pop(),lv=hV.pop(),n=hK.length;
        if(n){let c=0;for(;;){let m=2*c+1;if(m>=n)break;if(m+1<n&&hK[m+1]<hK[m])m++;if(hK[m]>=lk)break;hK[c]=hK[m];hV[c]=hV[m];c=m;}hK[c]=lk;hV[c]=lv;}
        return top;};
      const srcF=new Uint8Array(NN); // cases d'entrée par l'extérieur
      const hasAir=new Uint8Array(Math.max(1,nReg)),hasCell=new Uint8Array(Math.max(1,nReg));
      // bord ouvert (comme l'Escargot : bord de grille, case sans brut) = entrée
      // à plat par l'extérieur ; seul l'air franc (airC) compte comme déjà vidé
      const openC=function(p){const i=p%nx,j=(p-i)/nx;
        if(i===0||j===0||i===nx-1||j===ny-1)return true;
        for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const q=(j+dj)*nx+i+di;if(!mask[q]&&!wallC[q])return true;}
        return false;};
      for(let p=0;p<NN;p++){if(!mask[p])continue;const g=reg[pad(p)];if(g<0)continue;hasCell[g]=1;
        if(airC[p]||openC(p)){hasAir[g]=1;T[p]=0;hPush(p,0);srcF[p]=1;}}
      const srcs=[];
      const c0=cjC*nx+ciC,g0=mask[c0]?reg[pad(c0)]:-1;
      for(let g=0;g<nReg;g++){
        if(!hasCell[g]||hasAir[g])continue;
        let sx=cx,sy=cy;
        if(g!==g0){
          // centre retenu hors de la région (îlot au milieu) : parmi les cases
          // les plus éloignées des parois (≥ 90 % du maximum), la plus proche du centre
          let bd=-1;for(let p=0;p<NN;p++)if(mask[p]&&reg[pad(p)]===g&&dist[p]>bd)bd=dist[p];
          let bp=-1,bc=1/0;
          for(let p=0;p<NN;p++){if(!mask[p]||reg[pad(p)]!==g||dist[p]<0.9*bd-1e-9)continue;
            const i=p%nx,dc=Math.hypot(gx0+i*h-cx,gy0+((p-i)/nx)*h-cy);if(dc<bc){bc=dc;bp=p;}}
          const i=bp%nx;sx=gx0+i*h;sy=gy0+((bp-i)/nx)*h;}
        const hr=pickHr(sx,sy);
        srcs.push({x:sx,y:sy,hr:hr,rg:g});
        const R0=hr+2*h,ci=Math.round((sx-gx0)/h),cj=Math.round((sy-gy0)/h),nr=Math.ceil(R0/h)+1;
        for(let dj=-nr;dj<=nr;dj++)for(let di=-nr;di<=nr;di++){const ii=ci+di,jj=cj+dj;
          if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
          const p=jj*nx+ii;if(!mask[p]||reg[pad(p)]!==g)continue;
          const dd=Math.hypot(gx0+ii*h-sx,gy0+jj*h-sy);if(dd>R0)continue;
          if(dd-hr<T[p]){T[p]=dd-hr;hPush(p,dd-hr);}}
      }
      const OF=[];
      for(let dj=-3;dj<=3;dj++)for(let di=-3;di<=3;di++){
        const a=Math.abs(di),b=Math.abs(dj);if(!a&&!b)continue;
        let x=a,y=b;while(y){const t=x%y;x=y;y=t;}if(x!==1)continue; // pgcd 1
        const m=Math.max(a,b),mid=[];
        for(let t=1;t<m;t++)mid.push([Math.round(di*t/m),Math.round(dj*t/m)]);
        OF.push([di,dj,Math.hypot(di,dj)*h,mid]);
      }
      while(hK.length){
        const k=hK[0],p=hPop();if(k>T[p]+1e-12)continue;
        const i=p%nx,j=(p-i)/nx;
        for(let o=0;o<OF.length;o++){const f=OF[o],ii=i+f[0],jj=j+f[1];
          if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
          const q=jj*nx+ii;if(!mask[q])continue;
          const nk=k+f[2];if(nk>=T[q]-1e-12)continue;
          let okm=true;for(let m=0;m<f[3].length;m++)if(!mask[(j+f[3][m][1])*nx+i+f[3][m][0]]){okm=false;break;}
          if(okm){T[q]=nk;hPush(q,nk);}}
      }
      let Tmax=0;for(let p=0;p<NN;p++)if(mask[p]&&T[p]<INFc&&T[p]>Tmax)Tmax=T[p];
      // prolongement de 3 cases hors zone : les fronts traversent le bord proprement
      // (coupés ensuite par useful/inside)
      const Tx=Float64Array.from(T);
      for(let it=0;it<3;it++){const Tp=Float64Array.from(Tx);
        for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const p=j*nx+i;if(mask[p]||Tp[p]<INFc)continue;let m=INFc;
          for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ii=i+di,jj=j+dj;
            if(ii<0||jj<0||ii>=nx||jj>=ny)continue;const v=Tp[jj*nx+ii]+(di&&dj?D2:1)*h;if(v<m)m=v;}
          if(m<INFc)Tx[p]=m;}}
      const Tcap=Tmax+5*h+pitch+1;
      const FT=new Float64Array(N).fill(-1);
      for(let p=0;p<NN;p++)if(Tx[p]<INFc)FT[pad(p)]=Math.max(0,Tcap-Tx[p]);
      Fld=FT;
      // 3. fronts (côté entrée à gauche : sens trigonométrique autour de l'entrée)
      const K=Math.floor((Tmax-1e-6)/pitch);
      const onStock=fT?null:function(q){return !boxOut(q[0],q[1]);};
      // V0.98.0 (Contours) : seuls les fronts FERMÉS autour de l'hélice sont
      // gardés — la spirale d'ouverture ; dès qu'un front touche une paroi
      // (ouvert, coupé en morceaux) la région passe aux contours parallèles
      const ctr=!!(opt&&opt.contours),stopR=new Uint8Array(Math.max(1,nReg));
      // … et la spirale s'arrête dès qu'elle a ouvert le CŒUR de la région (cases
      // à moins d'un pas de la plus grande distance aux parois, autour de
      // l'entrée) : au-delà, les anneaux parallèles aux parois prennent le relais
      const kCap=new Float64Array(Math.max(1,nReg)).fill(1/0);
      if(ctr)srcs.forEach(function(s){const g=s.rg;let Gm=0;
        for(let p=0;p<NN;p++)if(mask[p]&&reg[pad(p)]===g&&G[pad(p)]<1/0&&G[pad(p)]>Gm)Gm=G[pad(p)];
        if(!(Gm>0))return;const Gc=Gm-pitch,isC=function(p){return mask[p]&&reg[pad(p)]===g&&G[pad(p)]>=Gc;};
        let p0=-1,bd=1/0;
        for(let p=0;p<NN;p++)if(isC(p)){const i=p%nx,d=Math.hypot(gx0+i*h-s.x,gy0+((p-i)/nx)*h-s.y);if(d<bd){bd=d;p0=p;}}
        if(p0<0)return;
        const sn=new Uint8Array(NN),st=[p0];sn[p0]=1;let mT=0;
        while(st.length){const q=st.pop();if(T[q]<INFc&&T[q]>mT)mT=T[q];const qi=q%nx,qj=(q-qi)/nx;
          for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ii=qi+di,jj=qj+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
            const t=jj*nx+ii;if(!sn[t]&&isC(t)){sn[t]=1;st.push(t);}}}
        kCap[g]=Math.max(0,Math.ceil((mT-D/2)/pitch));});
      for(let k=1;k<=K;k++){const n0=runs.length;addLoops(k*pitch,iso(Tcap-k*pitch,all),onStock);
        for(let q=n0;q<runs.length;q++)runs[q].li=k;
        if(ctr){const nw=runs.splice(n0),cnt=new Map();
          nw.forEach(function(R){cnt.set(R.rg,(cnt.get(R.rg)||0)+1);});
          nw.forEach(function(R){const g=R.rg;
            if(g<0||stopR[g]||hasAir[g]||cnt.get(g)!==1||!R.closed||k>kCap[g]){if(g>=0)stopR[g]=1;return;}
            runs.push(R);});}}
      // 4. filet de couverture : case utile à plus de 0,45·D de toute passe
      // (fronts, alésage de l'hélice, tour des faces / anneau de bord ≈ bord de
      // zone, air) — crête entre deux fronts venus de l'air — droite(s) sur son axe
      const cov=new Uint8Array(NN),Rc=0.45*D;
      const stampC=function(x,y,R){const ci=Math.round((x-gx0)/h),cj=Math.round((y-gy0)/h),n=Math.ceil(R/h);
        for(let dj=-n;dj<=n;dj++)for(let di=-n;di<=n;di++){const ii=ci+di,jj=cj+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
          const ex=gx0+ii*h-x,ey=gy0+jj*h-y;if(ex*ex+ey*ey<=R*R)cov[jj*nx+ii]=1;}};
      for(let p=0;p<NN;p++)if(mask[p]&&(airC[p]||F[pad(p)]<=Rc))cov[p]=1;
      srcs.forEach(function(s){stampC(s.x,s.y,s.hr+Rc);});
      runs.forEach(function(R){for(let k=0;k<R.dp.length;k++)stampC(R.dp[k][0],R.dp[k][1],Rc);});
      const seenB=new Uint8Array(NN),stk=[];
      for(let p0=0;p0<NN&&!ctr;p0++){
        if(!mask[p0]||cov[p0]||seenB[p0])continue;
        const cells=[];stk.length=0;stk.push(p0);seenB[p0]=1;
        while(stk.length){const q=stk.pop();cells.push(q);const qi=q%nx,qj=(q-qi)/nx;
          for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ii=qi+di,jj=qj+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
            const t=jj*nx+ii;if(mask[t]&&!cov[t]&&!seenB[t]){seenB[t]=1;stk.push(t);}}}
        let mx=0,my=0;cells.forEach(function(q){const i=q%nx;mx+=gx0+i*h;my+=gy0+((q-i)/nx)*h;});mx/=cells.length;my/=cells.length;
        let sxx=0,syy=0,sxy=0;cells.forEach(function(q){const i=q%nx,dx=gx0+i*h-mx,dy=gy0+((q-i)/nx)*h-my;sxx+=dx*dx;syy+=dy*dy;sxy+=dx*dy;});
        const an=0.5*Math.atan2(2*sxy,sxx-syy),ux=Math.cos(an),uy=Math.sin(an);
        let t0=1/0,t1=-1/0,s0=1/0,s1=-1/0;
        cells.forEach(function(q){const i=q%nx,dx=gx0+i*h-mx,dy=gy0+((q-i)/nx)*h-my,t=dx*ux+dy*uy,s=-dx*uy+dy*ux;
          if(t<t0)t0=t;if(t>t1)t1=t;if(s<s0)s0=s;if(s>s1)s1=s;});
        const nL=Math.max(1,Math.ceil((s1-s0)/Math.max(0.5,Math.min(pitch,D*0.8))));
        for(let l=0;l<nL;l++){const s=s0+(l+0.5)*(s1-s0)/nL;let cur=null;
          const flush=function(){if(cur&&cur.length>=2)runs.push({lv:-1,rg:regAt(cur[0][0],cur[0][1]),pts:faoSimplifyPts(cur,0.01),closed:false,dp:cur,blob:1});cur=null;};
          for(let t=t0-h;t<=t1+h+1e-9;t+=0.5){const x=mx+ux*t-uy*s,y=my+uy*t+ux*s;
            if(useful(x,y)){if(!cur)cur=[];cur.push([x,y]);}else flush();}
          flush();}
      }
      // 5. anneau de bord le long des limites de zone (comme les anneaux)
      Fld=F;
      if(!ctr){const n0=runs.length;addLoops(0,rim(iso(1.05*h,all)),noWall);for(let q=n0;q<runs.length;q++)runs[q].rim=1;}
      // 6. graphe : un front attend ses voisins du front précédent (≤ 1,6·pitch)
      const RL=[];
      srcs.forEach(function(s){const c=[],hh=Math.max(s.hr,1e-3);
        for(let k=0;k<36;k++){const a=2*Math.PI*k/36;c.push([s.x+hh*Math.cos(a),s.y+hh*Math.sin(a)]);}
        RL.push({virt:1,src:s,li:0,rg:s.rg,closed:true,dp:c,pts:c});});
      runs.forEach(function(R){RL.push(R);});
      const cs=1.6*pitch,HS=new Map();
      const hkey=function(i,j){return i*1048576+j;};
      RL.forEach(function(R,ri){R.par=new Set();R.kid=[];
        for(let k=0;k<R.dp.length;k++){const q=R.dp[k],key=hkey(Math.floor(q[0]/cs),Math.floor(q[1]/cs));
          let a=HS.get(key);if(!a){a=[];HS.set(key,a);}a.push(ri,q[0],q[1]);}});
      RL.forEach(function(R,ri){
        if(R.virt||R.rim)return;
        const rad=R.blob?cs+D:cs,want=R.blob?null:R.li-1,nc=Math.ceil(rad/cs);
        for(let k=0;k<R.dp.length;k++){const x=R.dp[k][0],y=R.dp[k][1],ci=Math.floor(x/cs),cj=Math.floor(y/cs);
          for(let dj=-nc;dj<=nc;dj++)for(let di=-nc;di<=nc;di++){const a=HS.get(hkey(ci+di,cj+dj));if(!a)continue;
            for(let e=0;e<a.length;e+=3){const oj=a[e];if(oj===ri||R.par.has(oj))continue;const O=RL[oj];
              if(O.rim||O.blob)continue;if(want!==null&&O.li!==want)continue;
              const ex=a[e+1]-x,ey=a[e+2]-y;if(ex*ex+ey*ey<=rad*rad)R.par.add(oj);}}}
      });
      RL.forEach(function(R,ri){R.par.forEach(function(pp){RL[pp].kid.push(ri);});});
      // 7. matière enlevée à cette cote (disques d'outil des coupes émises)
      const RG=new Uint8Array(NN);for(let p=0;p<NN;p++)if(airC[p])RG[p]=1;
      let stI=moves.length;
      const rS=D/2-0.02,rC=Math.max(0.5,D/2-h);
      const stampR=function(x,y){const ci=Math.round((x-gx0)/h),cj=Math.round((y-gy0)/h),n=Math.ceil(rS/h);
        for(let dj=-n;dj<=n;dj++)for(let di=-n;di<=n;di++){const ii=ci+di,jj=cj+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
          const ex=gx0+ii*h-x,ey=gy0+jj*h-y;if(ex*ex+ey*ey<=rS*rS)RG[jj*nx+ii]=1;}};
      const stampMoves=function(){
        for(let k=Math.max(1,stI);k<moves.length;k++){const a=moves[k-1],b=moves[k];
          if(a.r||b.r||b.arc||Math.abs(a.z-z)>1e-6||Math.abs(b.z-z)>1e-6)continue;
          const L=Math.hypot(b.x-a.x,b.y-a.y),n=Math.max(1,Math.ceil(L/(0.5*h)));
          for(let s=0;s<=n;s++)stampR(a.x+(b.x-a.x)*s/n,a.y+(b.y-a.y)*s/n);}
        stI=moves.length;};
      const diskFree=function(x,y){const ci=Math.round((x-gx0)/h),cj=Math.round((y-gy0)/h),n=Math.ceil(rC/h);
        for(let dj=-n;dj<=n;dj++)for(let di=-n;di<=n;di++){const ii=ci+di,jj=cj+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
          const ex=gx0+ii*h-x,ey=gy0+jj*h-y;if(ex*ex+ey*ey<=rC*rC&&!RG[jj*nx+ii])return false;}
        return true;};
      // trajet à la cote : tout disque d'outil à plus de 1,5 pas de l'arrivée déjà vidé
      const clrStraight=function(ax,ay,bx,by,ex){
        const L=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(L/h));
        for(let s=0;s<=n;s++){const t=s/n;if(L*(1-t)<ex)break;
          if(!diskFree(ax+(bx-ax)*t,ay+(by-ay)*t))return false;}
        return true;};
      // CHEMIN dans le déjà-vidé (A* sur les cases dont le disque d'outil est
      // vidé) quand la ligne droite traverse de la matière : points de passage
      // (sans le départ ni l'arrivée), [] = ligne droite, null = aucun chemin.
      const freeK=new Uint8Array(NN); // 1 = disque vidé (définitif : RG ne fait que croître)
      const freeAt=function(q){if(freeK[q])return true;const i=q%nx;
        if(mask[q]&&diskFree(gx0+i*h,gy0+((q-i)/nx)*h)){freeK[q]=1;return true;}return false;};
      const cellOf=function(x,y){const i=Math.min(nx-1,Math.max(0,Math.round((x-gx0)/h))),j=Math.min(ny-1,Math.max(0,Math.round((y-gy0)/h)));return j*nx+i;};
      const gS=new Float64Array(NN),from=new Int32Array(NN),vis=new Uint8Array(NN),touched=[];
      oneClrL=function(ax,ay,bx,by){
        stampMoves();
        if(segClear(ax,ay,bx,by)&&clrStraight(ax,ay,bx,by,1.5*pitch))return [];
        const s0=cellOf(ax,ay),near=1.5*pitch; // approche finale ≤ glissement « passe voisine »
        for(let k=0;k<touched.length;k++)vis[touched[k]]=0;touched.length=0;
        const oK=[],oV=[];
        const push=function(p,k){oK.push(k);oV.push(p);let c=oK.length-1;
          while(c>0){const q=(c-1)>>1;if(oK[q]<=k)break;oK[c]=oK[q];oV[c]=oV[q];c=q;}oK[c]=k;oV[c]=p;};
        const pop=function(){const top=oV[0],lk=oK.pop(),lv=oV.pop(),n=oK.length;
          if(n){let c=0;for(;;){let m=2*c+1;if(m>=n)break;if(m+1<n&&oK[m+1]<oK[m])m++;if(oK[m]>=lk)break;oK[c]=oK[m];oV[c]=oV[m];c=m;}oK[c]=lk;oV[c]=lv;}
          return top;};
        const hEu=function(p){const i=p%nx;return Math.hypot(gx0+i*h-bx,gy0+((p-i)/nx)*h-by);};
        vis[s0]=1;touched.push(s0);gS[s0]=0;from[s0]=-1;push(s0,hEu(s0));
        let goal=-1,exp=0;
        while(oK.length&&exp++<40000){
          const p=pop(),i=p%nx,j=(p-i)/nx,x=gx0+i*h,y=gy0+j*h;
          if(vis[p]===2)continue;vis[p]=2;
          if(Math.hypot(x-bx,y-by)<near&&segClear(x,y,bx,by)){goal=p;break;}
          for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ii=i+di,jj=j+dj;
            if(ii<0||jj<0||ii>=nx||jj>=ny)continue;const q=jj*nx+ii;if(vis[q]===2)continue;
            if(!freeAt(q))continue;
            const g=gS[p]+(di&&dj?D2:1)*h;
            if(vis[q]&&g>=gS[q])continue;
            if(!vis[q])touched.push(q);vis[q]=1;gS[q]=g;from[q]=p;push(q,g+hEu(q));}
        }
        if(goal<0)return null;
        const path=[];for(let p=goal;p>=0;p=from[p]){const i=p%nx;path.push([gx0+i*h,gy0+((p-i)/nx)*h]);}
        path.reverse();path[0]=[ax,ay];path.push([bx,by]);
        // tirer le fil : plus long segment droit sûr depuis chaque point
        const out=[];let k=0;
        while(k<path.length-1){let m=path.length-1;
          for(;m>k+1;m--){const A=path[k],Bq=path[m];
            if(segClear(A[0],A[1],Bq[0],Bq[1])&&clrStraight(A[0],A[1],Bq[0],Bq[1],m===path.length-1?1.5*pitch:0))break;}
          if(m<path.length-1)out.push(path[m]);k=m;}
        return out;};
      // V0.98.0 (Contours) : liaison à la cote limitée à max(3·D, 30 mm) — au-delà
      // (demande « pas contre une relevée de temps en temps et un changement en
      // rapide ») : remontée, rapide, descente dans une case déjà vidée à cette
      // cote près du point visé (rien au-dessus : tout le disque y est passé)
      if(ctr){const LL=Math.max(3*D,50),base=oneClrL;
        oneClrL=function(ax,ay,bx,by){const w=base(ax,ay,bx,by);if(!w)return w;
          let L=0,qx=ax,qy=ay;w.concat([[bx,by]]).forEach(function(q){L+=Math.hypot(q[0]-qx,q[1]-qy);qx=q[0];qy=q[1];});
          return L>LL?null:w;};
        // ENTRÉE PAR LE VIDE (retour : « au lieu d'utiliser les parties dégagées tu
        // repars en spirales pleine matière ; tu rentres par le vide vers la
        // matière et là ce sera cool ») : case déjà vidée (ou air) la plus proche
        // du point visé EN CHEMINANT DANS LA ZONE (Dijkstra sur les centres
        // permis, sans limite) ; descente là, puis coupe à plat le long du chemin
        // jusqu'au point visé. Aucune hélice ni rampe tant qu'un vide existe au niveau.
        const dK2=[],dV2=[],dG=new Float64Array(NN),dF=new Int32Array(NN),dS=new Uint8Array(NN),dT=[];
        const dPush=function(p,k){dK2.push(k);dV2.push(p);let c=dK2.length-1;
          while(c>0){const q=(c-1)>>1;if(dK2[q]<=k)break;dK2[c]=dK2[q];dV2[c]=dV2[q];c=q;}dK2[c]=k;dV2[c]=p;};
        const dPop=function(){const top=dV2[0],lk=dK2.pop(),lv=dV2.pop(),n=dK2.length;
          if(n){let c=0;for(;;){let m=2*c+1;if(m>=n)break;if(m+1<n&&dK2[m+1]<dK2[m])m++;if(dK2[m]>=lk)break;dK2[c]=dK2[m];dV2[c]=dV2[m];c=m;}dK2[c]=lk;dV2[c]=lv;}
          return top;};
        oneDrop=function(x,y){stampMoves();
          for(let k=0;k<dT.length;k++)dS[dT[k]]=0;dT.length=0;dK2.length=0;dV2.length=0;
          let t0=cellOf(x,y);
          if(!mask[t0]){let bd=1/0;const ci=t0%nx,cj=(t0-ci)/nx;for(let dj=-3;dj<=3;dj++)for(let di=-3;di<=3;di++){const ii=ci+di,jj=cj+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;const q=jj*nx+ii;if(mask[q]&&Math.hypot(di,dj)<bd){bd=Math.hypot(di,dj);t0=q;}}
            if(!mask[t0])return false;}
          dS[t0]=1;dT.push(t0);dG[t0]=0;dF[t0]=-1;dPush(t0,0);let q=-1,ex=0;
          while(dK2.length&&ex++<300000){const k=dK2[0],p=dPop();if(dS[p]===2||k>dG[p]+1e-12)continue;dS[p]=2;
            if(srcF[p]||freeAt(p)){q=p;break;}
            const i=p%nx,j=(p-i)/nx;
            for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ii=i+di,jj=j+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
              const t=jj*nx+ii;if(!mask[t]||dS[t]===2)continue;const g=k+(di&&dj?D2:1)*h;
              if(dS[t]&&g>=dG[t])continue;if(!dS[t])dT.push(t);dS[t]=1;dG[t]=g;dF[t]=p;dPush(t,g);}}
          if(q<0)return false;
          // chemin case vidée → point visé, fil tiré (segments sûrs)
          const path=[];for(let p=q;p>=0;p=dF[p]){const i=p%nx;path.push([gx0+i*h,gy0+((p-i)/nx)*h]);}
          path.push([x,y]);
          const way=[path[0]];let k=0;
          while(k<path.length-1){let m=path.length-1;for(;m>k+1;m--)if(segClear(path[k][0],path[k][1],path[m][0],path[m][1]))break;way.push(path[m]);k=m;}
          const qx=way[0][0],qy=way[0][1];
          {const Pm=moves.length?moves[moves.length-1]:null;
            if(Pm&&!Pm.r&&Math.abs(Pm.z-z)<1e-9){const w=base(Pm.x,Pm.y,qx,qy);
              if(w){let L=0,ax=Pm.x,ay=Pm.y;w.concat([[qx,qy]]).forEach(function(q2){L+=Math.hypot(q2[0]-ax,q2[1]-ay);ax=q2[0];ay=q2[1];});
                if(L<=LL){w.forEach(function(q2){pushCut(q2[0],q2[1]);});pushCut(qx,qy);
                  for(let k2=1;k2<way.length-1;k2++)pushCut(way[k2][0],way[k2][1]);
                  const lw2=way[way.length-2];atCut=true;prevIn=true;px=lw2[0];py=lw2[1];return true;}}}}
          const zG=gotoXY(qx,qy);
          if(zG>z+1+1e-9)moves.push({r:1,x:rnd(qx),y:rnd(qy),z:rnd(z+1)});
          moves.push({r:0,ent:1,x:rnd(qx),y:rnd(qy),z:z});
          for(let w=1;w<way.length-1;w++)pushCut(way[w][0],way[w][1]);
          const lw=way[way.length-2];
          atCut=true;prevIn=true;px=lw[0];py=lw[1];return true;};}
      // 8. émission
      const done=new Uint8Array(RL.length);
      let nMain=0;RL.forEach(function(R){if(!R.rim)nMain++;});
      const mark=function(ri){if(!done[ri]){done[ri]=1;if(!RL[ri].rim)nMain--;}};
      const ready=function(ri){const R=RL[ri];if(R.rim)return nMain===0;
        for(const pp of R.par)if(!done[pp])return false;return true;};
      const rot=function(P,x,y){let bi=0,bd=1/0;for(let k=0;k<P.length;k++){const d=Math.hypot(P[k][0]-x,P[k][1]-y);if(d<bd){bd=d;bi=k;}}
        return P.slice(bi).concat(P.slice(0,bi));};
      const cum=function(P){const c=[0];for(let i=1;i<=P.length;i++){const p=P[i-1],q=P[i%P.length];c.push(c[i-1]+Math.hypot(q[0]-p[0],q[1]-p[1]));}return c;};
      const at=function(P,c,s){const t=s*c[P.length];let lo=0,hi=P.length;
        while(hi-lo>1){const m=(lo+hi)>>1;if(c[m]<=t)lo=m;else hi=m;}
        const p=P[lo],q=P[(lo+1)%P.length],sg=c[lo+1]-c[lo],u=sg>1e-12?(t-c[lo])/sg:0;
        return [p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u];};
      // spirale : du tour a (départ a[0]) au tour b (départ b[0]) en un tour
      const blend=function(a,b){
        const ca=cum(a),cb=cum(b);
        if(!(ca[a.length]>1e-6&&cb[b.length]>1e-6))return null;
        const M=Math.max(8,Math.ceil(Math.max(ca[a.length],cb[b.length])/0.5)),out=[];
        for(let i=0;i<=M;i++){const s=i/M,A=at(a,ca,s),Bq=at(b,cb,s),x=A[0]*(1-s)+Bq[0]*s,y=A[1]*(1-s)+Bq[1]*s;
          if(!inside(x,y))return null;
          if(out.length){const p=out[out.length-1];if(!segClear(p[0],p[1],x,y))return null;}
          out.push([x,y]);}
        return out;};
      const soleKid=function(ri){let kk=-1;
        for(let k=0;k<RL[ri].kid.length;k++){const c=RL[ri].kid[k];if(done[c]||RL[c].blob)continue;if(kk>=0)return -1;kk=c;}
        if(kk<0)return -1;const C=RL[kk];return (C.closed&&C.par.size===1)?kk:-1;};
      const spiral=function(ri,a){
        for(let g=0;g<100000;g++){
          const kk=soleKid(ri);let bl=null,b=null;
          if(kk>=0){b=rot(RL[kk].dp,a[0][0],a[0][1]);bl=blend(a,b);}
          if(!bl){if(!RL[ri].virt)emitSeq(faoSimplifyPts(a.concat([a[0]]),0.01));mark(ri);return;}
          emitSeq(faoSimplifyPts(bl,0.01));mark(ri);ri=kk;a=b;
        }};
      const emitHelix=function(s){
        if(!(s.hr>0))return;
        const zG=gotoXY(s.x,s.y);
        const hS=remAdj(s.x,s.y,Math.max(faoHelixSpot(mesh,s.x,s.y,s.hr,r,z,brutTop,planes),hFloor));
        descend(s.x,s.y,zG,hS);
        faoHelixEntry(s.x,s.y,hS,z,s.hr,D).slice(1).forEach(function(m){moves.push(m);});
        sweptNow=true;atCut=true;prevIn=true;px=s.x+s.hr;py=s.y;};
      // ENTRÉE PAR L'EXTÉRIEUR : départ de passe près d'une case d'entrée (air,
      // bord ouvert) et pas déjà à la cote à portée : descente à côté, dans le
      // vide, puis accostage à plat (aucune hélice)
      const openEntry=function(x,y){
        const Pm=moves.length?moves[moves.length-1]:null;
        if(Pm&&!Pm.r&&Math.abs(Pm.z-z)<1e-9&&(linkNear(Pm.x,Pm.y,x,y)||oneWay(Pm.x,Pm.y,x,y)))return;
        const ci=Math.round((x-gx0)/h),cj=Math.round((y-gy0)/h),n=Math.ceil(2*pitch/h)+1;
        let bq=-1,bd=1/0;
        for(let dj=-n;dj<=n;dj++)for(let di=-n;di<=n;di++){const ii=ci+di,jj=cj+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
          const q=jj*nx+ii;if(!srcF[q])continue;const qx=gx0+ii*h,qy=gy0+jj*h,d=Math.hypot(qx-x,qy-y);
          if(d<bd&&segClear(qx,qy,x,y)){bd=d;bq=q;}}
        if(bq<0)return;
        const qi=bq%nx,qx=gx0+qi*h,qy=gy0+((bq-qi)/nx)*h;
        const zG=gotoXY(qx,qy);
        if(Math.abs(zG-z)>1e-9)moves.push({r:0,ent:1,x:rnd(qx),y:rnd(qy),z:z});
        pushCut(x,y);atCut=true;prevIn=true;px=x;py=y;};
      // ===== V0.98.0 : CONTOURS (demande « une seule descente, en spirale, puis
      // on part parallèles aux îlots et l'on passe partout en suivant la forme
      // des îlots » ; « il faut vraiment gérer le brut restant »). Après l'hélice
      // et la spirale d'ouverture : anneaux à distance constante des PAROIS
      // (îlots, bords de poche ; sans paroi : du bord de zone), coupés seulement
      // là où la MATIÈRE RESTANTE réelle (carte RG des disques d'outil balayés)
      // le permet : largeur de matière prise par l'outil, mesurée en travers de
      // la passe, ≤ 1,5·ae. Une portion trop chargée attend que ses voisines
      // plus près du vidé soient faites ; rien à prendre → sautée (glissement à
      // la cote si le trou est court). Toujours la portion faisable la plus
      // proche ; liaison à la cote par le déjà-vidé. Plus rien de faisable mais
      // de la matière que le tour des faces ne prendra pas (à plus de r de la
      // paroi, ou plus de ~ae devant elle) : passe au ras de cette matière
      // (ligne d'engagement ae), en dernier recours la portion la moins chargée.
      const contourPhase=function(){
        const R0=D/2,Rd=R0-0.3*h,nR=Math.ceil(Rd/h);
        const stampD=function(x,y,Rr){const ci=Math.round((x-gx0)/h),cj=Math.round((y-gy0)/h),n=Math.ceil(Rr/h);
          for(let dj=-n;dj<=n;dj++)for(let di=-n;di<=n;di++){const ii=ci+di,jj=cj+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
            const ex=gx0+ii*h-x,ey=gy0+jj*h-y;if(ex*ex+ey*ey<=Rr*Rr)RG[jj*nx+ii]=1;}};
        srcs.forEach(function(s){if(s.hr>0)stampD(s.x,s.y,s.hr+rS);});
        stampMoves();
        // matière enlevable : à portée d'un centre d'outil permis, hors de l'air
        d2=new Float64Array(N).fill(BIG);for(let p=0;p<NN;p++)if(mask[p])d2[pad(p)]=0;
        const Dm=edt();
        let Da=null;{d2=new Float64Array(N).fill(BIG);let a=false;for(let p=0;p<NN;p++)if(airC[p]){d2[pad(p)]=0;a=true;}if(a)Da=edt();}
        const remv=new Uint8Array(NN);
        for(let p=0;p<NN;p++){const q=pad(p);if(Dm[q]<=R0-h+1e-9&&!(Da&&Da[q]<=rS))remv[p]=1;}
        // (filet final : jusqu'au bord du disque d'un centre permis — une limite de
        // zone sans paroi n'a pas de passe de faces qui la serre)
        const remX=new Uint8Array(NN),RX=R0-0.1;
        for(let p=0;p<NN;p++){const q=pad(p);if(Dm[q]<=RX+1e-9&&!(Da&&Da[q]<=rS))remX[p]=1;}
        // ce que le tour des faces prendra : bande de ~ae devant une paroi
        d2=new Float64Array(N).fill(BIG);let anyB=false;
        for(let p=0;p<NN;p++){if(!mask[p])continue;const i=p%nx,j=(p-i)/nx;let b=false;
          for(let dj=-1;dj<=1&&!b;dj++)for(let di=-1;di<=1;di++){const ii=i+di,jj=j+dj;
            if(ii<0||jj<0||ii>=nx||jj>=ny)continue;if(wallC[jj*nx+ii]){b=true;break;}}
          if(b){d2[pad(p)]=0;anyB=true;}}
        // … seulement là où la passe de faces existe vraiment (une paroi hors de la
        // limite de l'opération n'a pas de passe : sa bande est prise par les anneaux)
        // PAROIS PROPRES (retour « dans les rayons ce n'est pas joli », « fais de
        // belles lignes droites et de beaux cercles ») : en Contours la passe de
        // faces suit le BORD EXACT des centres permis (ligne de niveau à ~h,
        // recollée au bord réel par bissection — comme l'anneau de bord) au lieu
        // des contours décalés de l'ombre : un congé lu à chaque plan donnait des
        // morceaux d'arcs voisins et des diagonales (fond posé à la cote) reliés
        // en zigzag à travers les rainures. Gardé seulement contre une paroi ou
        // une limite (pas contre l'air) ; même sens de coupe que les chaînes
        // d'origine (côté de la paroi mesuré sur elles).
        if(rem&&rem.length){
          const rem0=rem.map(function(c){return {pts:c.pts,closed:!!c.closed};}); // chaînes exactes (couloirs étroits)
          const inM=function(x,y){const ci=Math.round((x-gx0)/h),cj=Math.round((y-gy0)/h);return ci>=0&&cj>=0&&ci<nx&&cj<ny&&!!mask[cj*nx+ci];};
          let sR=0,sL=0;
          rem.forEach(function(ch){const P=ch.pts,n=P.length,m=ch.closed?n:n-1;
            for(let i=0;i<m;i++){const a=P[i],e=P[(i+1)%n];let tx=e[0]-a[0],ty=e[1]-a[1];const L=Math.hypot(tx,ty);if(L<0.5)continue;tx/=L;ty/=L;
              const mx=(a[0]+e[0])/2,my=(a[1]+e[1])/2,o=1.2*h,lM=inM(mx-ty*o,my+tx*o),rM=inM(mx+ty*o,my-tx*o);
              if(lM&&!rM)sR+=L;else if(rM&&!lM)sL+=L;}});
          const flip=sL>sR; // paroi à gauche dans les chaînes d'origine : lignes retournées
          // coins vifs : la ligne de niveau coupe les angles (pan de ~h) ; deux
          // côtés droits sont prolongés jusqu'à leur intersection quand elle est
          // permise et proche — de vrais coins, de vraies lignes droites
          const sharp=function(Q,closed){const n=Q.length;if(n<4)return Q;
            const sl=function(i){const a=Q[i],b=Q[(i+1)%n];return Math.hypot(b[0]-a[0],b[1]-a[1]);};
            const m=closed?n:n-1,lg=[];for(let i=0;i<m;i++)lg.push(sl(i)>=2*h);
            const drop=new Uint8Array(n),put=new Map();
            for(let i=0;i<m;i++){if(!lg[i])continue;let j=i+1,run=0;
              while(j<i+1+m&&!lg[j%m]&&(closed||j<m)){run+=sl(j%m);j++;}
              if(j===i+1||run>3*h||(!closed&&j>=m)||j%m===i)continue;
              const a=Q[i],b=Q[(i+1)%n],c=Q[j%m],d=Q[(j+1)%n];
              const ux=b[0]-a[0],uy=b[1]-a[1],vx=d[0]-c[0],vy=d[1]-c[1],den=ux*vy-uy*vx;
              if(Math.abs(den)<0.34*Math.hypot(ux,uy)*Math.hypot(vx,vy))continue; // < 20° : pas un coin
              const t=((c[0]-a[0])*vy-(c[1]-a[1])*vx)/den,X=[a[0]+ux*t,a[1]+uy*t];
              if(Math.hypot(X[0]-b[0],X[1]-b[1])>2.5*h||Math.hypot(X[0]-c[0],X[1]-c[1])>2.5*h||!inside(X[0],X[1]))continue;
              let ok=true;for(let k=i+1;k<=j;k++)if(put.has(k%n)||drop[k%n])ok=false;if(!ok)continue;
              for(let k=i+2;k<=j;k++)drop[k%n]=1;put.set((i+1)%n,X);}
            const o=[];for(let k=0;k<n;k++){if(drop[k])continue;o.push(put.has(k)?put.get(k):Q[k]);}return o;};
          const nearW=function(x,y){const ci=Math.round((x-gx0)/h),cj=Math.round((y-gy0)/h),nb=2;
            for(let dj=-nb;dj<=nb;dj++)for(let di=-nb;di<=nb;di++){const ii=ci+di,jj=cj+dj;
              if(ii<0||jj<0||ii>=nx||jj>=ny)continue;const p=jj*nx+ii;if(!mask[p]&&wallC[p])return true;}
            return false;};
          // (densifiée avant recollage : un côté droit simplifié n'avait que ses deux bouts recollés)
          Fld=F;const loops=rim(iso(1.05*h,all).map(function(P){const o=[],n=P.length;for(let i=0;i<n;i++){const a=P[i],e=P[(i+1)%n],k=Math.max(1,Math.ceil(Math.hypot(e[0]-a[0],e[1]-a[1])/(0.5*h)));for(let t=0;t<k;t++)o.push([a[0]+(e[0]-a[0])*t/k,a[1]+(e[1]-a[1])*t/k]);}return o;}));const out=[];
          loops.forEach(function(P0){if(P0.length<3)return;
            const P=[];for(let i=0;i<P0.length;i++){const a=P0[i],e=P0[(i+1)%P0.length],L=Math.hypot(e[0]-a[0],e[1]-a[1]),k=Math.max(1,Math.ceil(L/1));
              for(let t=0;t<k;t++)P.push(t?[a[0]+(e[0]-a[0])*t/k,a[1]+(e[1]-a[1])*t/k]:a);}
            const n=P.length,ok=P.map(function(q){return nearW(q[0],q[1]);});
            if(ok.every(Boolean)){const Q=sharp(faoSimplifyPts(P0.concat([P0[0]]),0.01).slice(0,-1),true);if(flip)Q.reverse();out.push({pts:Q,closed:true,bb:faoPtsBB(Q)});return;}
            if(!ok.some(Boolean))return;
            let k0=0;while(ok[k0])k0++;let cur=null;
            const fl=function(){if(cur&&cur.length>=2){const Q=sharp(faoSimplifyPts(cur,0.01),false);if(flip)Q.reverse();out.push({pts:Q,closed:false,bb:faoPtsBB(Q)});}cur=null;};
            for(let t=1;t<=n;t++){const k=(k0+t)%n;if(ok[k]){if(!cur)cur=[P[(k+n-1)%n]];cur.push(P[k]);}else{if(cur)cur.push(P[k]);fl();}}
            fl();});
          // V0.99.7 : COULOIRS ÉTROITS (retour « pourquoi ces vagues ? », « on devrait avoir
          // 2 courbes // à la forme ») — une gorge à peine plus large que l'outil laisse aux
          // centres une bande plus étroite que la maille : la ligne de niveau y saute d'une
          // rangée de cases à l'autre (zigzag que l'arrondi change en vagues, deux passes en
          // opposition qui se croisent). Là où la bande des centres permis fait moins de 3
          // mailles en travers, on garde les chaînes EXACTES d'origine (parois décalées du
          // rayon : deux courbes parallèles à la forme) et on retire la ligne de niveau.
          {const Wn=3*h,st=Math.min(0.5,0.5*h),pe=0.05;
            const across=function(x,y,nx2,ny2){ // largeur permise depuis le bord, côté permis
              let sg=0;if(inside(x+nx2*0.1,y+ny2*0.1))sg=1;else if(inside(x-nx2*0.1,y-ny2*0.1))sg=-1;else return -1;
              for(let t=0.1+pe;t<=Wn;t+=pe)if(!inside(x+sg*nx2*t,y+sg*ny2*t))return t;
              return 1/0;};
            const nar=[],HN=new Map(),cs=Math.max(1,1.5*h);
            const hkN=function(x,y){return Math.floor(x/cs)+','+Math.floor(y/cs);};
            rem0.forEach(function(ch){const P=ch.pts,n=P.length,m=ch.closed?n:n-1;if(n<2)return;
              const S2=[],Tg=[];
              for(let i=0;i<m;i++){const a=P[i],e=P[(i+1)%n],L=Math.hypot(e[0]-a[0],e[1]-a[1]);if(!(L>1e-9))continue;
                const k=Math.max(1,Math.ceil(L/st)),tx=(e[0]-a[0])/L,ty=(e[1]-a[1])/L;
                for(let t=0;t<k;t++){S2.push([a[0]+(e[0]-a[0])*t/k,a[1]+(e[1]-a[1])*t/k]);Tg.push([tx,ty]);}}
              if(!ch.closed){S2.push(P[n-1]);Tg.push(Tg.length?Tg[Tg.length-1]:[1,0]);}
              const N2=S2.length;if(N2<2)return;
              const isN=new Uint8Array(N2);let any=false;
              for(let k=0;k<N2;k++){const w=across(S2[k][0],S2[k][1],-Tg[k][1],Tg[k][0]);if(w>0&&w<Wn){isN[k]=1;any=true;}}
              if(!any)return;
              // un vrai couloir est long : un pincement ponctuel (deux parois proches sur
              // moins de 2·D) reste à la ligne de niveau — sinon des bouts d'un millimètre
              {const Lmin=Math.max(5,2*D)/st;let k0=0;
                if(ch.closed){while(k0<N2&&isN[k0])k0++;if(k0>=N2)k0=0;}
                for(let t=0;t<N2;){const k=ch.closed?(k0+t)%N2:t;if(!isN[k]){t++;continue;}
                  let e=t;while(e<N2&&isN[ch.closed?(k0+e)%N2:e])e++;
                  if(e-t<Lmin)for(let q=t;q<e;q++)isN[ch.closed?(k0+q)%N2:q]=0;
                  t=e;}
                any=false;for(let k=0;k<N2;k++)if(isN[k]){any=true;break;}}
              if(!any)return;
              // prolongé de 2 mailles le long de la paroi : recouvre la ligne de niveau retirée
              const ext=Math.ceil(2*h/st),mk=new Uint8Array(N2);
              for(let k=0;k<N2;k++)if(isN[k])for(let d=-ext;d<=ext;d++){let q=k+d;if(ch.closed)q=(q+N2)%N2;else if(q<0||q>=N2)continue;mk[q]=1;}
              for(let k=0;k<N2;k++)if(isN[k]){const key=hkN(S2[k][0],S2[k][1]);let a=HN.get(key);if(!a)HN.set(key,a=[]);a.push(S2[k]);}
              if(mk.every(Boolean)&&ch.closed){nar.push({pts:faoSimplifyPts(S2.concat([S2[0]]),0.01).slice(0,-1),closed:true});return;}
              let k0=0;if(ch.closed)while(mk[k0])k0++;
              let cur=null;const fl2=function(){if(cur&&cur.length>=2)nar.push({pts:faoSimplifyPts(cur,0.01),closed:false});cur=null;};
              for(let t=0;t<N2;t++){const k=ch.closed?(k0+t)%N2:t;if(mk[k]){if(!cur)cur=[];cur.push(S2[k]);}else fl2();}
              fl2();});
            if(nar.length){
              const near=function(q){const ix=Math.floor(q[0]/cs),iy=Math.floor(q[1]/cs);
                for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const L=HN.get((ix+a)+','+(iy+b));if(!L)continue;
                  for(let k=0;k<L.length;k++)if(Math.hypot(L[k][0]-q[0],L[k][1]-q[1])<=1.5*h)return true;}
                return false;};
              const keep=[];
              out.forEach(function(c){const P=c.pts,n=P.length;if(n<2)return;
                const D2p=[];const m=c.closed?n:n-1;
                for(let i=0;i<m;i++){const a=P[i],e=P[(i+1)%n],k=Math.max(1,Math.ceil(Math.hypot(e[0]-a[0],e[1]-a[1])/st));
                  for(let t=0;t<k;t++)D2p.push([a[0]+(e[0]-a[0])*t/k,a[1]+(e[1]-a[1])*t/k]);}
                if(!c.closed)D2p.push(P[n-1]);
                const ok=D2p.map(function(q){return !near(q);});
                if(ok.every(Boolean)){keep.push(c);return;}
                if(!ok.some(Boolean))return;
                let k0=0;if(c.closed)while(ok[k0])k0++;
                let cur=null;const N3=D2p.length;
                const fl3=function(){if(cur&&cur.length>=2){const Q=faoSimplifyPts(cur,0.01);keep.push({pts:Q,closed:false,bb:faoPtsBB(Q)});}cur=null;};
                for(let t=0;t<N3;t++){const k=c.closed?(k0+t)%N3:t;if(ok[k]){if(!cur)cur=[];cur.push(D2p[k]);}else fl3();}
                fl3();});
              out.length=0;keep.forEach(function(c){out.push(c);});
              nar.forEach(function(c){if(c.pts.length>=2)out.push({pts:c.pts,closed:c.closed,bb:faoPtsBB(c.pts)});});
            }}
          rem.length=0;out.forEach(function(c){if(c.pts.length>=2)rem.push(c);});
        }
        if(rem&&rem.length){d2=new Float64Array(N).fill(BIG);anyB=false;
          rem.forEach(function(ch){const P=ch.pts,n=P.length,m=ch.closed?n:n-1;
            for(let i=0;i<Math.max(1,m);i++){const a=P[i],e=P[(i+1)%n]||a,L=Math.hypot(e[0]-a[0],e[1]-a[1]),k=Math.max(1,Math.ceil(L/(0.5*h)));
              for(let t=0;t<=k;t++){const ci=Math.round((a[0]+(e[0]-a[0])*t/k-gx0)/h),cj=Math.round((a[1]+(e[1]-a[1])*t/k-gy0)/h);
                if(ci<0||cj<0||ci>=nx||cj>=ny)continue;d2[(cj+1)*W+ci+1]=0;anyB=true;}}});}
        const Db=anyB?edt():null;
        const okLeft=function(p){if(!Db)return false;const d=Db[pad(p)];return d>=R0-1.25*pitch-h&&d<=R0+0.5*h;};
        // ZONES (demande « usiner par zone et les finir pour être sûr que tout a
        // été retiré ») : cœurs = parties larges (à plus d'un rayon d'outil des
        // parois), séparés par les passages étroits ; chaque case va au cœur le
        // plus proche dans la zone. Une zone est vidée, ses parois passées, puis
        // contrôlée sur la carte de matière avant de passer à la suivante.
        const ZL=new Int32Array(NN).fill(-1);let nZ=0;
        {const tau=R0,core=new Int32Array(NN).fill(-1),pk=[],pr=[];
          const isCo=function(p){const v=G[pad(p)];return mask[p]&&v>=tau&&v<1/0;};
          for(let p0=0;p0<NN;p0++){if(core[p0]>=0||!isCo(p0))continue;const id=pk.length,st=[p0];core[p0]=id;let m=0;
            while(st.length){const q=st.pop();if(G[pad(q)]>m)m=G[pad(q)];const qi=q%nx,qj=(q-qi)/nx;
              for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ii=qi+di,jj=qj+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
                const t=jj*nx+ii;if(core[t]<0&&isCo(t)){core[t]=id;st.push(t);}}}
            pk.push(m);pr.push(reg[pad(p0)]);}
          // (retour « une zone peut être aussi un contour de poche de même largeur » :
          // une case à plus de 2 rayons d'outil d'un cœur — couloir, rainure, tour
          // de poche de largeur constante — forme sa PROPRE zone, suivie d'un bout à l'autre)
          // cœur gardé : nettement plus large que le seuil, sinon le plus large de sa région
          const keep=pk.map(function(m){return m>=tau+0.5*pitch;}),best=new Map();
          pk.forEach(function(m,i){const g=pr[i];if(!best.has(g)||m>pk[best.get(g)])best.set(g,i);});
          best.forEach(function(i,g){let any=false;pk.forEach(function(m,j){if(pr[j]===g&&keep[j])any=true;});if(!any)keep[i]=true;});
          const idOf=new Int32Array(pk.length).fill(-1);pk.forEach(function(m,i){if(keep[i])idOf[i]=nZ++;});
          const dZ=new Float64Array(NN).fill(1/0);hK.length=0;hV.length=0;
          for(let p=0;p<NN;p++)if(core[p]>=0&&idOf[core[p]]>=0){ZL[p]=idOf[core[p]];dZ[p]=0;hPush(p,0);}
          while(hK.length){const k=hK[0],p=hPop();if(k>dZ[p]+1e-12)continue;const i=p%nx,j=(p-i)/nx;
            for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ii=i+di,jj=j+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
              const q=jj*nx+ii;if(!mask[q])continue;const nk=k+(di&&dj?D2:1)*h;if(nk>2*R0)continue;if(nk<dZ[q]-1e-12){dZ[q]=nk;ZL[q]=ZL[p];hPush(q,nk);}}}
          for(let p0=0;p0<NN;p0++){if(!mask[p0]||ZL[p0]>=0)continue;const id=nZ++,st=[p0];ZL[p0]=id;
            while(st.length){const q=st.pop(),qi=q%nx,qj=(q-qi)/nx;
              for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ii=qi+di,jj=qj+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
                const t=jj*nx+ii;if(mask[t]&&ZL[t]<0){ZL[t]=id;st.push(t);}}}}
          // matière hors des centres permis (bande devant les parois) : zone voisine
          let fr=[];for(let p=0;p<NN;p++)if(ZL[p]>=0)fr.push(p);
          while(fr.length){const nf=[];fr.forEach(function(q){const qi=q%nx,qj=(q-qi)/nx;
            for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ii=qi+di,jj=qj+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
              const t=jj*nx+ii;if(ZL[t]<0&&remv[t]){ZL[t]=ZL[q];nf.push(t);}}});fr=nf;}}
        let DL=ZL; // zone courante de chaque case (recalculée sur la matière restante)
        const zAt=function(x,y){const ci=Math.min(nx-1,Math.max(0,Math.round((x-gx0)/h))),cj=Math.min(ny-1,Math.max(0,Math.round((y-gy0)/h)));
          if(DL[cj*nx+ci]>=0)return DL[cj*nx+ci];
          for(let r2=1;r2<=4;r2++)for(let dj=-r2;dj<=r2;dj++)for(let di=-r2;di<=r2;di++){const ii=ci+di,jj=cj+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;if(DL[jj*nx+ii]>=0)return DL[jj*nx+ii];}
          return -1;};
        const resid=function(zi,useOk){let n=0;for(let p=0;p<NN;p++)if(DL[p]===zi&&remv[p]&&!RG[p]&&!(useOk&&okLeft(p)))n++;return n;};
        // largeur de matière restante sous l'outil, en travers de la passe
        const span=function(x,y,tx,ty){
          const ci=Math.round((x-gx0)/h),cj=Math.round((y-gy0)/h);let lo=1/0,hi=-1/0;
          for(let dj=-nR;dj<=nR;dj++){const jj=cj+dj;if(jj<0||jj>=ny)continue;
            for(let di=-nR;di<=nR;di++){const ii=ci+di;if(ii<0||ii>=nx)continue;
              const p=jj*nx+ii;if(!remv[p]||RG[p])continue;
              const ex=gx0+ii*h-x,ey=gy0+jj*h-y;if(ex*ex+ey*ey>Rd*Rd)continue;
              const l=tx*ey-ty*ex;if(l<lo)lo=l;if(l>hi)hi=l;}}
          return hi>=lo?hi-lo+h:0;};
        const eLo=Math.max(1.05*h,0.2*pitch),eMax=Math.min(D+h,1.5*pitch+h);
        // candidats
        const CC=[],bs=D,HB=new Map();
        const hk=function(i,j){return i*1048576+j;};
        const addC=function(list){list.forEach(function(R){const P=R.dp,n=P.length;if(n<2)return;
          const tx=new Float64Array(n),ty=new Float64Array(n);
          for(let k=0;k<n;k++){const a=P[k>0?k-1:(R.closed?n-1:0)],b=P[k<n-1?k+1:(R.closed?0:n-1)];
            let dx=b[0]-a[0],dy=b[1]-a[1];const L=Math.hypot(dx,dy);if(L>1e-12){dx/=L;dy/=L;}tx[k]=dx;ty[k]=dy;}
          const ci=CC.length,zl=new Int32Array(n);for(let k=0;k<n;k++)zl[k]=zAt(P[k][0],P[k][1]);
          CC.push({P:P,zl:zl,segZ:-2,closed:!!R.closed,n:n,key:(R.rg>=0&&!hasW[R.rg])?R.lv:-R.lv,tx:tx,ty:ty,sp:new Float64Array(n),cn:new Uint8Array(n),dirty:new Uint8Array(n).fill(1),dAny:true,segs:null});
          for(let k=0;k<n;k++){const key=hk(Math.floor(P[k][0]/bs),Math.floor(P[k][1]/bs));let a=HB.get(key);if(!a){a=[];HB.set(key,a);}a.push(ci,k);}});};
        const n0=runs.length;
        Fld=G;regOK=function(rg){return rg>=0&&hasW[rg];};rings(Gmax);
        Fld=F;regOK=function(rg){return !(rg>=0&&hasW[rg]);};rings(Fmax);
        regOK=null;addLoops(0,rim(iso(1.05*h,all)),noWall);
        addC(runs.splice(n0));
        const markDirty=function(fromI){const seenK=new Set();
          for(let k=Math.max(1,fromI);k<moves.length;k++){const a=moves[k-1],b=moves[k];if(b.r)continue;
            const L=Math.hypot(b.x-a.x,b.y-a.y),m=Math.max(1,Math.ceil(L/(0.5*bs)));
            for(let s=0;s<=m;s++){const x=a.x+(b.x-a.x)*s/m,y=a.y+(b.y-a.y)*s/m,ci=Math.floor(x/bs),cj=Math.floor(y/bs);
              for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const key=hk(ci+di,cj+dj);if(seenK.has(key))continue;seenK.add(key);
                const arr=HB.get(key);if(!arr)continue;
                for(let e=0;e<arr.length;e+=2){const Cc=CC[arr[e]];Cc.dirty[arr[e+1]]=1;Cc.dAny=true;Cc.segs=null;}}}}};
        const fresh=function(Cc){if(!Cc.dAny)return;
          for(let k=0;k<Cc.n;k++)if(Cc.dirty[k]){Cc.sp[k]=span(Cc.P[k][0],Cc.P[k][1],Cc.tx[k],Cc.ty[k]);Cc.dirty[k]=0;}
          Cc.dAny=false;};
        // portions faisables : matière ≤ eM, trous sans matière ≤ 2·D gardés
        const gapMax=2*D;
        const pieces=function(Cc,eM,zi){
          const n=Cc.n,P=Cc.P,S=new Int8Array(n);let any1=false,any2=false;
          for(let k=0;k<n;k++){const v=Cc.cn[k]>=2?0:Cc.sp[k];S[k]=Cc.zl[k]!==zi?2:(v<=eLo?0:(v<=eM?1:2));if(S[k]===1)any1=true;if(S[k]===2)any2=true;}
          if(!any1)return [];
          const dK=function(a,b){return Math.hypot(P[b][0]-P[a][0],P[b][1]-P[a][1]);};
          const out=[];
          const lin=function(idx){let ts=-1,te=-1,lastOne=-1,gL=0;
            const flush=function(){if(ts<0)return;const a=Math.max(0,ts-1),b=Math.min(idx.length-1,te+1);
              if(b>a)out.push({idx:idx.slice(a,b+1),closed:false});ts=-1;};
            for(let t=0;t<idx.length;t++){const k=idx[t];
              if(S[k]===1){if(ts>=0&&gL>gapMax)flush();if(ts<0)ts=t;te=t;lastOne=t;gL=0;}
              else if(ts>=0&&t>0)gL+=dK(idx[t-1],k);}
            flush();};
          const all1=[];for(let k=0;k<n;k++)all1.push(k);
          if(!Cc.closed){let cur=[];for(let k=0;k<n;k++){if(S[k]===2){if(cur.length)lin(cur);cur=[];}else cur.push(k);}if(cur.length)lin(cur);return out;}
          if(any2){let s0=0;while(S[s0]!==2)s0++;let cur=[];
            for(let t=1;t<=n;t++){const k=(s0+t)%n;if(S[k]===2){if(cur.length)lin(cur);cur=[];}else cur.push(k);}
            if(cur.length)lin(cur);return out;}
          // boucle sans surcharge : fermée si aucun long trou sans matière
          let gBest=0,gEnd=-1;{let s0=0;while(S[s0]!==1)s0++;let L=0;
            for(let t=1;t<=n;t++){const k=(s0+t)%n,kp=(s0+t-1)%n;
              if(S[k]===1){if(L>gBest){gBest=L;gEnd=k;}L=0;}else L+=dK(kp,k);}}
          if(gBest<=gapMax)return [{idx:all1,closed:true}];
          const rot2=[];for(let t=0;t<n;t++)rot2.push((gEnd+t)%n);lin(rot2);return out;};
        // choix : (1) portion faisable (charge ≤ eMax) longue d'au moins D,
        // la plus proche ; (2) sinon l'anneau le plus INTÉRIEUR (rainure si
        // besoin), pris depuis un point déjà dégagé — comme un contour parallèle
        const dP=function(P0,q){return Math.hypot(q[0]-P0.x,q[1]-P0.y);};
        const eAt=function(slot,zi){let best=null,bc=1/0;const P0=moves.length?moves[moves.length-1]:{x:cx,y:cy};
          const list=[];let kMin=1/0;
          for(let ci=0;ci<CC.length;ci++){const Cc=CC[ci];fresh(Cc);
            let sg;if(!slot){if(!Cc.segs||Cc.segZ!==zi){Cc.segs=pieces(Cc,eMax,zi);Cc.segZ=zi;}sg=Cc.segs;}else sg=pieces(Cc,1/0,zi);
            for(let si=0;si<sg.length;si++){const g=sg[si];
              if(!slot&&!g.closed&&g.idx.length<Cc.n){let L=0;for(let t=1;t<g.idx.length;t++)L+=Math.hypot(Cc.P[g.idx[t]][0]-Cc.P[g.idx[t-1]][0],Cc.P[g.idx[t]][1]-Cc.P[g.idx[t-1]][1]);if(L<D)continue;}
              list.push([Cc,g]);if(slot&&Cc.key<kMin)kMin=Cc.key;}}
          for(let e=0;e<list.length;e++){const Cc=list[e][0],g=list[e][1],P=Cc.P,ix=g.idx;
            const pen=slot?2*D*(Cc.key-kMin)/pitch:0;
            const okE=function(t){return !slot||Cc.sp[ix[t]]<=eMax;};
            if(g.closed){for(let t=0;t<ix.length;t++){if(!okE(t))continue;const d=dP(P0,P[ix[t]])+pen;if(d<bc){bc=d;best={C:Cc,g:g,t:t,rev:false};}}}
            else{const a=0,b=ix.length-1;
              if(okE(a)){const d=dP(P0,P[ix[a]])+pen;if(d<bc){bc=d;best={C:Cc,g:g,t:0,rev:false};}}
              if((!avalant||(slot&&!okE(a)))&&okE(b)){const d=dP(P0,P[ix[b]])+pen;if(d<bc){bc=d;best={C:Cc,g:g,t:0,rev:true};}}}}
          if(!best&&slot)for(let e=0;e<list.length;e++){const Cc=list[e][0],g=list[e][1],d=dP(P0,Cc.P[g.idx[0]]);if(d<bc){bc=d;best={C:Cc,g:g,t:0,rev:false};}}
          return best;};
        const cutIt=function(b){const P=b.C.P,ix=b.g.idx;let seq;
          ix.forEach(function(k){if(b.C.cn[k]<255)b.C.cn[k]++;});b.C.segs=null;
          if(b.g.closed){seq=ix.slice(b.t).concat(ix.slice(0,b.t)).map(function(k){return P[k];});seq.push(seq[0]);}
          else{seq=ix.map(function(k){return P[k];});if(b.rev)seq.reverse();}
          const mI=moves.length;
          openEntry(seq[0][0],seq[0][1]);
          emitSeq(faoSimplifyPts(seq,0.01));
          stampMoves();markDirty(mI);};
        // vider une zone : portions faisables, sinon anneau intérieur, sinon passe
        // au ras de la matière restante, en dernier recours la plus proche
        const clearZone=function(zi,useOk){let lastFb=-1,noProg=0,lastRes=-1;
          for(let guard=0;guard<20000;guard++){
            const b=eAt(true,zi); // anneaux entiers, du plus intérieur vers les parois (retour « dans les rayons ce n'est pas joli »)
            if(b){cutIt(b);continue;}
            const nRes=resid(zi,useOk);
            if(nRes<3)return;
            if(nRes!==lastFb){
              lastFb=nRes;
              d2=new Float64Array(N).fill(BIG);let a=false;
              for(let p=0;p<NN;p++)if(remv[p]&&!RG[p]&&DL[p]===zi){d2[pad(p)]=0;a=true;}
              if(!a)return;
              const Du=edt(),FU=new Float64Array(N).fill(-1);
              for(let p=0;p<NN;p++)if(mask[p])FU[pad(p)]=Du[pad(p)];
              Fld=FU;const m0=runs.length;addLoops(-2,iso(Math.max(h,R0-pitch),all));addC(runs.splice(m0));
              continue;}
            if(nRes===lastRes){if(++noProg>=3)return;}else noProg=0;
            lastRes=nRes;
            const b2=eAt(true,zi);if(!b2)return;cutIt(b2);}};
        // ZONES DE MATIÈRE : morceaux d'un seul tenant de la matière restante
        // (hors bande devant les parois tant qu'il en reste ailleurs), dans une
        // même zone de parois ; chaque case (et chaque point de passe) va au
        // morceau le plus proche. On finit le morceau le plus proche — dedans,
        // ses parois, contrôle — puis on recalcule sur ce qui reste.
        const CM=new Int32Array(NN),stuck=new Uint8Array(NN);
        const relabel=function(useOk){
          CM.fill(-1);let nc=0;const isM=function(p){return remv[p]&&!RG[p]&&!stuck[p]&&ZL[p]>=0&&!(useOk&&okLeft(p));};
          const Dl=new Int32Array(NN).fill(-1),dd=new Float64Array(NN).fill(1/0);hK.length=0;hV.length=0;
          for(let p0=0;p0<NN;p0++){if(CM[p0]!==-1||!isM(p0))continue;const z0=ZL[p0],st=[p0],cells=[p0];CM[p0]=-3;
            while(st.length){const q=st.pop(),qi=q%nx,qj=(q-qi)/nx;
              for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ii=qi+di,jj=qj+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
                const t=jj*nx+ii;if(CM[t]===-1&&isM(t)&&ZL[t]===z0){CM[t]=-3;st.push(t);cells.push(t);}}}
            if(cells.length<3){cells.forEach(function(q){CM[q]=-2;});continue;}
            const id=nc++;cells.forEach(function(q){CM[q]=id;Dl[q]=id;dd[q]=0;hPush(q,0);});}
          while(hK.length){const k=hK[0],p=hPop();if(k>dd[p]+1e-12)continue;const i=p%nx,j=(p-i)/nx;
            for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const ii=i+di,jj=j+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
              const q=jj*nx+ii;if(!mask[q]&&!remv[q])continue;const nk=k+(di&&dj?D2:1)*h;if(nk<dd[q]-1e-12){dd[q]=nk;Dl[q]=Dl[p];hPush(q,nk);}}}
          DL=Dl;
          CC.forEach(function(Cc){for(let k=0;k<Cc.n;k++)Cc.zl[k]=zAt(Cc.P[k][0],Cc.P[k][1]);Cc.segZ=-2;Cc.segs=null;});
          return nc;};
        // chaînes de faces : la part qui longe le morceau c, coupée aux changements
        const ovX=D/2; // V0.99.6 : croisement des morceaux de paroi (demi-diamètre)
        const splitFaces=function(c){if(!facesRun)return;const out=[];
          rem.forEach(function(ch){const P=ch.pts,n=P.length,m=ch.closed?n:n-1,Q=[];
            for(let i=0;i<m;i++){const a=P[i],e=P[(i+1)%n],L=Math.hypot(e[0]-a[0],e[1]-a[1]),k=Math.max(1,Math.ceil(L/1));
              for(let t=0;t<k;t++)Q.push([a[0]+(e[0]-a[0])*t/k,a[1]+(e[1]-a[1])*t/k]);}
            if(!ch.closed)Q.push(P[n-1]);
            // part de paroi rattachée au morceau c : de la matière de c reste sous l'outil
            // 1 = matière du morceau c, 0 = matière d'un autre morceau, 2 = plus rien :
            // un passage déjà vidé suit ses voisins (une paroi d'un seul tenant,
            // pas de miettes reliées par des cordes en travers de la rainure)
            const L=Q.map(function(q){const ci=Math.round((q[0]-gx0)/h),cj=Math.round((q[1]-gy0)/h),n=Math.ceil((R0+h)/h);let o=false;
              for(let dj=-n;dj<=n;dj++)for(let di=-n;di<=n;di++){const ii=ci+di,jj=cj+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
                const p=jj*nx+ii;if(remv[p]&&!RG[p]&&di*di+dj*dj<=n*n){if(DL[p]===c)return 1;o=true;}}
              return o?0:2;});
            {const n2=L.length;if(L.some(function(v){return v===1;})){
              let i=0;while(i<n2){if(L[i]!==2){i++;continue;}let j=i;while(j+1<n2&&L[j+1]===2)j++;
                const pv=i>0?L[i-1]:(ch.closed?L[n2-1]:-1),nv=j<n2-1?L[j+1]:(ch.closed?L[0]:-1);
                const v=(pv===1||nv===1)?1:0;for(let k=i;k<=j;k++)L[k]=v;i=j+1;}}
              else for(let k=0;k<n2;k++)L[k]=0;}
            // morceaux courts (< 2·D) d'un autre statut entre deux parts : absorbés (pas de miettes)
            {const n2=L.length;let i=0;while(i<n2){let j=i;while(j+1<n2&&L[j+1]===L[i])j++;
              let len=0;for(let k=i+1;k<=j;k++)len+=Math.hypot(Q[k][0]-Q[k-1][0],Q[k][1]-Q[k-1][1]);
              if(len<2*D&&(i>0||ch.closed)&&(j<n2-1||ch.closed)){const nb=L[(i+n2-1)%n2];for(let k=i;k<=j;k++)L[k]=nb;}
              i=j+1;}}
            if(L.every(function(v){return v===L[0];})){ch.zone=L[0]?c:-1;out.push(ch);return;}
            let st=0;if(ch.closed){while(st<L.length&&L[st]===L[(st+L.length-1)%L.length])st++;if(st>=L.length)st=0;}
            // V0.99.6 : morceaux EXACTS (comme avant) + leurs PROLONGEMENTS le long de la paroi
            // (pre : avant le début, post : après la fin, D/2 au plus, gardés au redécoupage).
            // facesRun y fait un aller-retour à chaque bout : les deux passes qui se rejoignent
            // se CROISENT sur la paroi — plus de lamelle de matière contre elle au croisement
            // (SIRAP-14-002, rainure de 9 mm, D6 : « petits triangles »), sans changer ni
            // l'ordre, ni les liaisons, ni les entrées.
            const nQ=Q.length,T=nQ-(ch.closed?0:1),pcs=[];let a0=0,cz=L[st];
            for(let t=1;t<=T;t++){const k=(st+t)%nQ;if(L[k]!==cz){pcs.push([a0,t,cz]);a0=t;cz=L[k];}}
            pcs.push([a0,T,cz]);
            const qt=function(t){return Q[((st+t)%nQ+nQ)%nQ];};
            const ext=function(t,dir,lim){const o=[];let l=0;for(let s2=1;s2<=lim&&l<ovX;s2++){const u=qt(t+dir*(s2-1)),v=qt(t+dir*s2);l+=Math.hypot(u[0]-v[0],u[1]-v[1]);o.push(v);}return o;};
            pcs.forEach(function(pc){const a=pc[0],b=pc[1],len=b-a;
              const cur=[];for(let t=a;t<=b;t++)cur.push(qt(t));
              if(cur.length<2)return;
              const room=ch.closed?nQ-1-len:0;
              const pre=ch.closed?ext(a,-1,Math.floor(room/2)):(a>0?ext(a,-1,a):(ch.pre||null));
              const post=ch.closed?ext(b,1,Math.floor(room/2)):(b<T?ext(b,1,T-b):(ch.post||null));
              out.push({pts:faoSimplifyPts(cur,0.01),closed:false,bb:faoPtsBB(cur),zone:pc[2]?c:-1,pre:pre&&pre.length?pre:null,post:post&&post.length?post:null});});});
          rem.length=0;out.forEach(function(e){if(e.pts.length>=2)rem.push(e);});};
        const uncN=function(){let n=0;for(let p=0;p<NN;p++)if(remv[p]&&!RG[p])n++;return n;};
        let lastU=-1;
        for(let zg=0;zg<500;zg++){
          let nc=relabel(true);if(!nc)nc=relabel(false);if(!nc)break;
          const P0=moves.length?moves[moves.length-1]:{x:cx,y:cy};let c=-1,bd=1/0;
          // morceau le plus proche EN CHEMINANT dans la pièce (DL = partage géodésique
          // autour des morceaux) : on suit les bandes de proche en proche
          {const ci=Math.min(nx-1,Math.max(0,Math.round((P0.x-gx0)/h))),cj=Math.min(ny-1,Math.max(0,Math.round((P0.y-gy0)/h)));
            const v=DL[cj*nx+ci];if(v>=0&&v<nc)c=v;}
          if(c<0)for(let p=0;p<NN;p++){if(CM[p]<0)continue;const i=p%nx,d=Math.hypot(gx0+i*h-P0.x,gy0+((p-i)/nx)*h-P0.y);if(d<bd){bd=d;c=CM[p];}}
          clearZone(c,true);                                    // dedans
          if(facesRun){splitFaces(c);const mI=moves.length;facesRun(function(ch){return ch.zone===c;});stampMoves();markDirty(mI);} // ses parois
          clearZone(c,false);                                   // contrôle : plus rien dans ce morceau
          const u=uncN();if(u===lastU){for(let p=0;p<NN;p++)if(CM[p]===c)stuck[p]=1;}lastU=u;}
        // FILET FINAL (« il manque sur la gauche de cette ligne ») : la matière
        // enlevable encore là est balayée au plus court — centre permis qui en
        // couvre le plus, puis de proche en proche (pas ≤ ae) tant qu'il en
        // couvre de nouvelle. Aucune case enlevable ne reste.
        {const nS=Math.max(1,Math.round(Math.min(pitch,R0)/h)),Rc2=RX*RX,nX=Math.ceil(RX/h),LC=new Uint8Array(NN);
          const cover=function(c){const i=c%nx,j=(c-i)/nx,x=gx0+i*h,y=gy0+j*h;let n=0;
            for(let dj=-nX;dj<=nX;dj++){const jj=j+dj;if(jj<0||jj>=ny)continue;
              for(let di=-nX;di<=nX;di++){const ii=i+di;if(ii<0||ii>=nx)continue;const p=jj*nx+ii;
                if(!remX[p]||RG[p]||LC[p])continue;const ex=gx0+ii*h-x,ey=gy0+jj*h-y;if(ex*ex+ey*ey<=Rc2)n++;}}return n;};
          const best=function(c0,rr,need){const i0=c0%nx,j0=(c0-i0)/nx;let bq=-1,bn=need-1;
            for(let dj=-rr;dj<=rr;dj++)for(let di=-rr;di<=rr;di++){const ii=i0+di,jj=j0+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;
              const q=jj*nx+ii;if(!mask[q])continue;const n=cover(q);if(n>bn){bn=n;bq=q;}}return bq;};
          const xy=function(c){const i=c%nx;return [gx0+i*h,gy0+((c-i)/nx)*h];};
          for(let g2=0;g2<400;g2++){
            const P0=moves.length?moves[moves.length-1]:{x:cx,y:cy};let p0=-1,bd=1/0;
            for(let p=0;p<NN;p++){if(!remX[p]||RG[p])continue;const i=p%nx,d=Math.hypot(gx0+i*h-P0.x,gy0+((p-i)/nx)*h-P0.y);if(d<bd){bd=d;p0=p;}}
            if(p0<0)break;
            let c=best(p0,nX,1);if(c<0){RG[p0]=1;continue;}LC.fill(0);
            const seq=[xy(c)],seen=new Set([c]);
            const stampC=function(q){const i=q%nx,j=(q-i)/nx;for(let dj=-nX;dj<=nX;dj++)for(let di=-nX;di<=nX;di++){const ii=i+di,jj=j+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;if(di*di*h*h+dj*dj*h*h<=Rc2)LC[jj*nx+ii]=1;}};stampC(c);
            for(let st2=0;st2<2000;st2++){const q=best(c,nS,1);if(q<0||seen.has(q))break;const a=xy(c),b=xy(q);if(!segClear(a[0],a[1],b[0],b[1]))break;
              seen.add(q);seq.push(b);stampC(q);c=q;}
            if(seq.length<2){const a=seq[0];seq.push([a[0]+1e-3,a[1]]);}
            const mI=moves.length;openEntry(seq[0][0],seq[0][1]);emitSeq(faoSimplifyPts(seq,0.01));stampMoves();markDirty(mI);for(let p=0;p<NN;p++)if(LC[p]&&remX[p])RG[p]=1;}}
      };
      for(let guard=0;guard<200000;guard++){
        const P0=moves.length?moves[moves.length-1]:{x:cx,y:cy};
        let best=-1,bc=1/0,bEnd=0;
        for(let ri=0;ri<RL.length;ri++){
          if(done[ri]||!ready(ri))continue;
          const R=RL[ri];let c,e=0;
          if(R.virt)c=Math.hypot(R.src.x-P0.x,R.src.y-P0.y);
          else if(R.closed){c=1/0;for(let k=0;k<R.dp.length;k++){const d=Math.hypot(R.dp[k][0]-P0.x,R.dp[k][1]-P0.y);if(d<c)c=d;}}
          else{const f=R.pts[0],l=R.pts[R.pts.length-1];c=Math.hypot(f[0]-P0.x,f[1]-P0.y);
            if(!avalant){const d2=Math.hypot(l[0]-P0.x,l[1]-P0.y);if(d2<c){c=d2;e=1;}}}
          c+=1e-3*(R.li||0);
          if(c<bc){bc=c;best=ri;bEnd=e;}
        }
        if(best<0)break;
        const R=RL[best];
        if(!R.virt&&!R.rim){const q0=R.closed?rot(R.dp,P0.x,P0.y)[0]:(bEnd?R.pts[R.pts.length-1]:R.pts[0]);openEntry(q0[0],q0[1]);}
        if(R.virt){emitHelix(R.src);spiral(best,R.dp.slice());}
        else if(R.closed)spiral(best,rot(R.dp,P0.x,P0.y));
        else{emitSeq(bEnd?R.pts.slice().reverse():R.pts);mark(best);}
      }
      if(ctr)contourPhase();
    };
    if(oneE){oneEntryFronts();return;}
    Fld=G;regOK=function(rg){return rg>=0&&hasW[rg];};rings(Gmax);
    Fld=F;regOK=function(rg){return !(rg>=0&&hasW[rg]);};rings(Fmax);
    regOK=null;addLoops(0,rim(iso(1.05*h,all)),noWall);
    // sens : paroi → du plus loin au plus près (lv décroissant) ; sans paroi → du bord au centre
    runs.forEach(function(R){R.key=(R.rg>=0&&!hasW[R.rg])?R.lv:-R.lv;});
    if(!runs.length)return;
    // ordre : région de la spirale, du plus profond au bord, le plus proche à égalité
    const r0=regAt(cx,cy);
    let curR=r0>=0?r0:runs[0].rg;
    const left=runs.slice();
    let ag=0;
    while(left.length&&ag++<100000){
      const P0=moves.length?moves[moves.length-1]:{x:cx,y:cy};
      let inR=left.filter(function(R){return R.rg===curR;});
      if(!inR.length){
        // région suivante : celle du morceau le plus proche
        let bd=1/0,bR=left[0].rg;
        for(let i=0;i<left.length;i++){const q=left[i].pts[0],dd=Math.hypot(q[0]-P0.x,q[1]-P0.y);if(dd<bd){bd=dd;bR=left[i].rg;}}
        curR=bR;inR=left.filter(function(R){return R.rg===curR;});
      }
      let kM=1/0;for(let i=0;i<inR.length;i++)if(inR[i].key<kM)kM=inR[i].key;
      let best=null,bi=0,bd2=1/0;
      for(let i=0;i<inR.length;i++){const R=inR[i];if(R.key>kM+1e-9)continue;
        const Pp=R.pts;
        if(R.closed){for(let k=0;k<Pp.length;k++){const dd=Math.hypot(Pp[k][0]-P0.x,Pp[k][1]-P0.y);if(dd<bd2){bd2=dd;best=R;bi=k;}}}
        else{const dd=Math.hypot(Pp[0][0]-P0.x,Pp[0][1]-P0.y);if(dd<bd2){bd2=dd;best=R;bi=0;}
          if(!avalant){const de=Math.hypot(Pp[Pp.length-1][0]-P0.x,Pp[Pp.length-1][1]-P0.y);if(de<bd2){bd2=de;best=R;bi=-1;}}}}
      left.splice(left.indexOf(best),1);
      let seq=best.pts;
      if(best.closed)seq=seq.slice(bi).concat(seq.slice(0,bi+1));
      else if(bi<0)seq=seq.slice().reverse();
      emitSeq(seq);
    }
  };
  // émission d'une suite de points de coupe (anneau, morceau, spirale) :
  // coupe continue, glissement vers la passe voisine, sinon entrée.
  // V0.97.0 : oneClrL (une seule entrée) — glissement à la cote aussi quand
  // tout le trajet passe dans le déjà-vidé.
  // trajet à la cote par le déjà-vidé : droit (segClear) ou points de passage
  const oneWay=function(ax,ay,bx,by){return oneClrL?oneClrL(ax,ay,bx,by):null;};
  const emitSeq=function(seq){
      let wp=null;
      for(let i=0;i<seq.length;i++){
        const x=seq[i][0],y=seq[i][1];
        const q=seq[i+1]||seq[i-1];
        let ex=q?(seq[i+1]?q[0]-x:x-q[0]):0,ey=q?(seq[i+1]?q[1]-y:y-q[1]):0;
        const Pm=moves.length?moves[moves.length-1]:null;
        const atZ=!!(Pm&&!Pm.r&&Math.abs(Pm.z-z)<1e-9);
        if(i>0&&atZ&&prevIn&&segClear(px,py,x,y))pushCut(x,y);
        else if(atZ&&linkNear(Pm.x,Pm.y,x,y)&&segClear(Pm.x,Pm.y,x,y))pushCut(x,y); // passe voisine : glissement
        else if(oneClrL&&atZ&&(wp=oneWay(Pm.x,Pm.y,x,y))){wp.forEach(function(q){pushCut(q[0],q[1]);});pushCut(x,y);} // V0.97.0 : dans le déjà-vidé
        else if(oneDrop&&oneDrop(x,y))pushCut(x,y); // V0.98.0 : rapide + descente dans le vidé
        else if(!entryTo(x,y,ex,ey))zigStart(x,y,aheadOf(seq,i)); // V0.99.88 : zigzag
        atCut=true; prevIn=true; px=x; py=y;
      }
  };
  // --- DERNIÈRE PASSE : les FACES du solide (retour 2/3). Mêmes chaînes que
  // le conventionnel k=0 : chaines du niveau offsetées à r (la laisse de
  // l'outil suit exactement les parois) + cadre E0 de la boîte. Chaîne la plus
  // proche d'abord ; liaison G1 sûre sinon entrée (hélice si le disque passe,
  // sinon plongée sûre au point — un helix tangent au mur est hors zone, et le
  // dernier tour de spirale est déjà à proximité quasi systématique).
  // 2026-10-14-010 : outil à rayon de coin — la passe de FACES (le tour qui
  // finit le niveau après le débourrage) suit les contours au CONTACT RÉEL
  // de l'outil (opt.bullFaces) au lieu des chaînes décalées de r : plus de
  // passe torique ajoutée en fin d'opération, une passe gagnée par niveau.
  const bullF=(opt&&typeof opt.bullFaces==='function')?opt.bullFaces(z):null;
  const wallRuns=bullF?bullF.map(function(c){let p=c.pts;
      if(c.closed&&p.length>2&&Math.abs(p[0][0]-p[p.length-1][0])<1e-9&&Math.abs(p[0][1]-p[p.length-1][1])<1e-9)p=p.slice(0,-1);
      return {pts:p,closed:!!c.closed,bb:faoPtsBB(p)};})
    :faoOffsetRuns(S,r);
  // liaison de coupe vers un contour torique : validée sur l'outil réel
  const linkOK=(bullF&&typeof opt.bullOK==='function')
    ?function(ax,ay,bx,by){const L=Math.hypot(bx-ax,by-ay),n=Math.max(1,Math.ceil(L/0.25));
        for(let i=0;i<=n;i++){const t=i/n;if(!opt.bullOK(ax+(bx-ax)*t,ay+(by-ay)*t,z))return false;}return true;}
    :segClear;
  const fTouch=(opt&&typeof opt.frameTouch==='function')?opt.frameTouch:null; // V0.23.14 : cadre dans l'air retiré
  const rem=wallRuns.concat(faoRectRuns(S,0,r).filter(function(c){return !fTouch||c.pts.some(function(p){return fTouch(p[0],p[1]);});}).map(function(c){c.fr=1;return c;})).filter(function(c){
    return c.pts&&c.pts.length>=2&&Math.max(c.bb[2]-c.bb[0],c.bb[3]-c.bb[1])>=0.1;
  });
  // 2026-10-10-004 : les chaines de FACES (parois du solide) sont egalement
  // decoupees des la creation a la FRONTIERE de zone — meme filet Fix 2 du
  // conventionnel (2026-10-10-001). Sans ce filtre, la passe de faces suivait
  // les parois de tout le solide : 82 788 coupes hors zone etaient generatees
  // puis jetees en silence par faoClipMovesPoly (le filet final ne faisait que
  // cacher la violation en generation). Les runs hors zone disparaissent, les
  // runs dedans deviennent des chaines ouvertes (comme au conventionnel) ;
  // les rapides franchissent librement.
  if(zoneAt){
    const zs=[];
    // 2026-10-21-007 : zone « 3D » (faces rouges) — une chaîne de cadre n'a que
    // ses SOMMETS testés : une arête droite de 274 mm le long d'un flanc rouge
    // traversait le volume interdit entre deux sommets autorisés. Densifiée à
    // ≤ 1 mm avant le filtre (seulement avec du rouge : parcours inchangés sinon).
    const dens=function(P,closed){
      // V0.98.0 : aussi en Contours — un long côté dont un bout sort de la limite
      // n'est plus jeté en entier (paroi sans passe de faces : bande oubliée)
      if(!(opt&&(opt.zoneDense||opt.contours)))return P;
      const out=[];const n=P.length,m=closed?n:n-1;
      for(let i=0;i<m;i++){const a=P[i],b=P[(i+1)%n];out.push(a);
        const L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.ceil(L/1);
        for(let q=1;q<k;q++)out.push([a[0]+(b[0]-a[0])*q/k,a[1]+(b[1]-a[1])*q/k]);}
      if(!closed)out.push(P[n-1]);
      return out;
    };
    for(let ci=0;ci<rem.length;ci++){
      const chZ=rem[ci],P=dens(rem[ci].pts,!!rem[ci].closed);
      let run=null,split=false;
      for(let pi=0;pi<P.length;pi++){
        if(zoneAt(P[pi][0],P[pi][1])){
          if(!run)run=[];
          run.push(P[pi]);
        }else{
          split=true;
          if(run&&run.length>=2)zs.push({pts:run,closed:false,bb:faoPtsBB(run),fr:chZ.fr});
          run=null;
        }
      }
      if(!split){zs.push(chZ);continue;} // tout dedans : chaine d'origine (closed conserve)
      // (chaîne fermée densifiée coupée : le morceau de fin rejoint le début)
      if(run&&run.length>=2)zs.push({pts:run,closed:false,bb:faoPtsBB(run),fr:chZ.fr});
    }
    rem.length=0;
    for(let ci=0;ci<zs.length;ci++)rem.push(zs[ci]);
  }
  const cpd=function(ch,px,py){
    const P=ch.pts,n=P.length,segsN=ch.closed?n:n-1;
    let d=1/0;
    for(let i=0;i<segsN;i++){
      const a=P[i],b=P[(i+1)%n];
      const dx=b[0]-a[0],dy=b[1]-a[1],L2=dx*dx+dy*dy;
      let t=L2>0?((px-a[0])*dx+(py-a[1])*dy)/L2:0;
      if(t<0)t=0;else if(t>1)t=1;
      const qx=px-(a[0]+t*dx),qy=py-(a[1]+t*dy),dd=Math.sqrt(qx*qx+qy*qy);
      if(dd<d)d=dd;
    }
    return d;
  };
  // 2026-10-08-003 — sens 'avalant' : comme ordered() du conventionnel, les
  // chaines de faces ne sont JAMAIS retournees (sens de coupe constant) ;
  // les anneaux fermes restent simplement tournes vers le depart le plus
  // proche. Absent/'bidir' : retournement libre, code historique.
  // (avalant est declare plus haut, avant clearArcs — 2026-10-11-001.)
  const cord=function(ch,px,py){
    const P=ch.pts;
    if(ch.closed){
      let bi=0,bd2=1/0;
      for(let i=0;i<P.length;i++){
        const dx=P[i][0]-px,dy=P[i][1]-py,dd=dx*dx+dy*dy;
        if(dd<bd2){bd2=dd;bi=i;}
      }
      return P.slice(bi).concat(P.slice(0,bi));
    }
    if(avalant)return P; // sens unique : ordre naturel de la chaine
    const f=P[0],l=P[P.length-1];
    const df=(f[0]-px)*(f[0]-px)+(f[1]-py)*(f[1]-py);
    const dl=(l[0]-px)*(l[0]-px)+(l[1]-py)*(l[1]-py);
    if(dl<df){
      const rev=new Array(P.length);
      for(let i=0;i<P.length;i++)rev[i]=P[P.length-1-i];
      return rev;
    }
    return P;
  };
  // état réel au début des côtés : à cote z (sinon entryTo gère l'accostage
  // depuis la cote restante — même garde que la passe de faces, note 011).
  {
    const P=moves.length?moves[moves.length-1]:null;
    atCut=!!(P&&!P.r&&Math.abs(P.z-z)<1e-9);
    prevIn=atCut;
  }
  // V0.98.0 : passe de faces appelable par zone (Contours : chaque zone est
  // finie — dedans, parois, contrôle — avant la suivante) ; pick = chaînes admises
  const cutEnds=new Set(); // V0.99.6 : bouts des morceaux de paroi déjà usinés (croisement)
  facesRun=function(pick){
  while(rem.length){
    const P=moves.length?moves[moves.length-1]:null;
    const sx0=rem[0].pts[0][0],sy0=rem[0].pts[0][1];
    const px=P?P.x:sx0, py=P?P.y:sy0;
    let bi2=-1,bd2=1/0;
    // V0.99.43 : le cadre du brut d'abord, les parois du solide en DERNIER (retour 2) —
    // l'ordre ne dépend plus de l'endroit où finissent les arcs
    let frL=false;for(let i=0;i<rem.length;i++)if(rem[i].fr&&!(pick&&!pick(rem[i]))){frL=true;break;}
    for(let i=0;i<rem.length;i++){
      if(pick&&!pick(rem[i]))continue;
      if(frL&&!rem[i].fr)continue;
      const dd=cpd(rem[i],px,py);
      if(dd<bd2){bd2=dd;bi2=i;}
    }
    if(bi2<0)break;
    const ch=rem.splice(bi2,1)[0];
    const seq=cord(ch,px,py);
    const sx=seq[0][0],sy=seq[0][1];
    // Direction d'attaque = premier maillon de la chaîne (sens de coupe).
    const ex2=(seq.length>1)?seq[1][0]-seq[0][0]:0;
    const ey2=(seq.length>1)?seq[1][1]-seq[0][1]:0;
    // 011 : P.z > z = fin de spiral en cours de rampage sans être redescendu
    // à la cote — ne JAMAIS accoster la chaîne depuis cette cote (une poussée
    // directe serait une plongée verticale non contrôlée) : entryTo (vide
    // d'abord) ou ramp depuis rampZ0.
    // 10-09-002 : liaison courte (< faoRapideMin) et sûre = G1 à la cote
    // (déjà sur place : aucun trajet) — pas de lever pour un hop de quelques
    // centimètres ; au-delà : rapide en l'air (mode circ : cercle d'entrée,
    // sinon plongée plate sûre 007) ; repli ramp le long de la chaîne.
    const ici=P&&!P.r&&Math.abs(P.z-z)<1e-9;
    let wpF=null;
    const here=ici&&Math.abs(P.x-sx)<1e-9&&Math.abs(P.y-sy)<1e-9;
    const linkable=ici&&(((sx-P.x)*(sx-P.x)+(sy-P.y)*(sy-P.y)<linkMax*linkMax&&linkOK(P.x,P.y,sx,sy))||
      (!!oneClrL&&!!(wpF=oneWay(P.x,P.y,sx,sy))&&(wpF.length||linkOK(P.x,P.y,sx,sy)))); // V0.97.0 : à la cote dans le déjà-vidé
    if(linkable&&wpF&&wpF.length)wpF.forEach(function(q){pushCut(q[0],q[1]);});
    // 2026-10-21-013 : chaîne de moins de 5 mm qui exigerait une entrée (remontée
    // + descente) : ignorée — seulement avec la matière suivie (brut-corps / rouge)
    // V0.98.0 : en Contours (oneDrop) jamais de morceau de paroi oublié
    if(!here&&!linkable&&remTop&&!oneDrop){let Lc=0;for(let q=1;q<seq.length;q++)Lc+=Math.hypot(seq[q][0]-seq[q-1][0],seq[q][1]-seq[q-1][1]);if(ch.closed&&seq.length>1)Lc+=Math.hypot(seq[0][0]-seq[seq.length-1][0],seq[0][1]-seq[seq.length-1][1]);if(Lc<5)continue;}
    if(here){
      pushCut(sx,sy);
    }else if(linkable){
      pushCut(sx,sy);
    }else if(oneDrop&&oneDrop(sx,sy)){
      pushCut(sx,sy);
    }else if(!entryTo(sx,sy,ex2,ey2)){
      // 2026-10-08-007 : RAMPE le long de la chaîne de faces — la fraise
      // descend EN COUPANT le croissant non balayé le long du mur, centre
      // toujours à r du mur : aucune plongée à plat sur le brut restant,
      // aucun gouge. V0.99.88 : en zigzag (un aller-retour = un tour, « Rampe :
      // descente / tour »), fin au départ à la cote : la passe suit ensuite toute
      // la chaîne à la cote, portion de la rampe comprise (plus de reprise à part).
      zigStart(sx,sy,aheadOf(seq,0,null,true));
    }
    // V0.99.6 : croisement aux coupures (morceaux de splitFaces) — aller-retour le long de la
    // paroi au-delà de chaque bout, la passe repart du même point (ordre et liaisons inchangés)
    // UN SEUL croisement par coupure, fait par la passe qui arrive en second : il se fait dans le
    // déjà-vidé (le voisin est passé), jamais en pleine matière
    const rv=!ch.closed&&seq!==ch.pts,xS=ch.closed?null:(rv?ch.post:ch.pre),xE=ch.closed?null:(rv?ch.pre:ch.post);
    const eK=function(q){return Math.round(q[0]*1000)+','+Math.round(q[1]*1000);},kS=eK(seq[0]),kE=eK(seq[seq.length-1]);
    const doS=xS&&cutEnds.has(kS),doE=xE&&cutEnds.has(kE);
    if(!ch.closed){cutEnds.add(kS);cutEnds.add(kE);}
    const across=function(X,bx,by){if(!X||!X.length)return;for(let q=0;q<X.length;q++)pushCut(X[q][0],X[q][1]);for(let q=X.length-2;q>=0;q--)pushCut(X[q][0],X[q][1]);pushCut(bx,by);};
    // V0.99.88 : la rampe (zigzag) finit au départ, à la cote — la passe suit toute la chaîne à la
    // cote, portion de la rampe comprise (la reprise à part de V0.99.7 n'a plus lieu d'être)
    if(doS)across(xS,sx,sy);
    for(let i=1;i<seq.length;i++)pushCut(seq[i][0],seq[i][1]);
    if(ch.closed)pushCut(seq[0][0],seq[0][1]);
    else if(doE){const e=seq[seq.length-1];across(xE,e[0],e[1]);}
  }
  };
  if(opt&&opt.snail)snailRings();
  else{
    const side0=(px>=cx)?1:-1; // côté où la spirale s'est arrêtée : d'abord là
    clearArcs(side0,py);
    clearArcs(-side0,py); // py = dernier point du côté précédent (mis à jour)
    if(parD)pdSplit(); // V1.33.0 : plus de tour complet — seulement ce qu'aucun anneau n'a longé
  }
  facesRun(null);
}
// 2026-10-15-001 : un fond (face horizontale vers le haut à la cote f) est-il
// DANS la zone de l'opération ? (Finir le fond : pas de passe sur un
// épaulement hors de la poche.) Sans zone : oui.
function faoFloorInZone(mesh,f,zoneAt,reach){
  // `reach` (> 0, optionnel) : le fond compte s'il est à portée du BORD de
  // l'outil (zoneAt = zone du CENTRE) — on sonde aussi 8 points à reach.
  if(typeof zoneAt!=='function')return true;
  const rr=isFinite(+reach)&&+reach>0?+reach*0.999:0;
  const inZ=rr>0
    ?function(x,y){ if(zoneAt(x,y))return true;
        for(let q=0;q<8;q++){const t=q*Math.PI/4;if(zoneAt(x+rr*Math.cos(t),y+rr*Math.sin(t)))return true;}
        return false; }
    :zoneAt;
  const V=mesh.v,T=mesh.t;
  for(let i=0;i<T.length;i++){
    const a=V[T[i][0]],b=V[T[i][1]],c=V[T[i][2]];
    // f vient de faoUpFloors (cote arrondie à 0,001) : tolérance d'un
    // demi-millième, sinon aucun triangle réel (73,0000003…) n'était reconnu.
    if(Math.abs(a[2]-f)>5e-4||Math.abs(b[2]-f)>5e-4||Math.abs(c[2]-f)>5e-4)continue;
    // centre et milieux d'arêtes : un grand triangle peut déborder de la zone
    const pts=[[(a[0]+b[0]+c[0])/3,(a[1]+b[1]+c[1])/3],[(a[0]+b[0])/2,(a[1]+b[1])/2],[(b[0]+c[0])/2,(b[1]+c[1])/2],[(c[0]+a[0])/2,(c[1]+a[1])/2]];
    for(let k=0;k<pts.length;k++)if(inZ(pts[k][0],pts[k][1]))return true;
  }
  return false;
}
function faoUpFloors(mesh,z0,z1){
  // FONDS RÉELS du maillage (7/10) : faces horizontales avec matière EN
  // DESSOUS et vide au-dessus — plancher de poche, sommet de bossage — dans
  // [z0,z1]. Candidats = faces planes horizontales (les deux orientations de
  // triangulation), décision par PARITÉ exacte de l'app (faoScanIntervals)
  // juste en dessous / au-dessus : ni dépendance au sens des triangles, ni
  // faux positif sur une voûte (face tournée vers le bas) ni sur une interface
  // interne. Aires groupées par cote quantifiée à 0,001 ; seuil 0,01 mm²
  // (slivers de tessellation ignorés).
  const res=[];
  if(!mesh||!mesh.v||!mesh.v.length||!mesh.t||!mesh.t.length)return res;
  const cands={};
  for(let i=0;i<mesh.t.length;i++){
    const tr=mesh.t[i],a=mesh.v[tr[0]],b=mesh.v[tr[1]],c=mesh.v[tr[2]];
    if(!a||!b||!c)continue;
    const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2];
    const vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const len=Math.sqrt(nx*nx+ny*ny+nz*nz);
    if(!(len>0)||Math.abs(nz)/len<0.999)continue; // pas horizontal (> ~2,5°)
    const z=Math.round(a[2]*1000)/1000;
    if(!(z>=z0-1e-9&&z<=z1+1e-9))continue;
    const k=String(z);
    if(!cands[k])cands[k]=[];
    cands[k].push({x:(a[0]+b[0]+c[0])/3,y:(a[1]+b[1]+c[1])/3,a:0.5*len});
  }
  const inside=function(segs,x,y){
    const ivs=faoScanIntervals(segs,y);
    for(let i=0;i<ivs.length;i++)if(x>ivs[i][0]+1e-7&&x<ivs[i][1]-1e-7)return true;
    return false;
  };
  for(const k in cands){
    const z=+k, list=cands[k];
    const below=faoSliceZ(mesh,z-0.001), above=faoSliceZ(mesh,z+0.001);
    let ar=0;
    for(let i=0;i<list.length;i++){
      const p=list[i];
      if(inside(below,p.x,p.y)&&!inside(above,p.x,p.y))ar+=p.a;
    }
    if(ar>=0.01)res.push(z);
  }
  res.sort(function(p,q){return q-p;});
  return res;
}
// 2026-10-11-005 — ORIENTATION DU PARCOURS = LA MATIÈRE À USINER (demande :
// « Peu importe la position de la pièce : si le sens long est sur Y, tu
// travailles en Y ; s'il est à 38,5°, tu suis cet angle »). PCA des sommets
// de la chaîne -> axe LONG de la poche :
//   null          = pas de préférence (absent, <3 pts, quasi-carré) : la
//                   boîte du brut fait foi (SENS LONG historique) ;
//   0             = axe sur X (pochage paysage) : repère = la pièce, AUCUNE
//                   transformation (la zone commande, pas la boîte) ;
//   π/2           = axe sur Y (pochage portrait) ;
//   autre         = oblique (35°, 38,5°…) : rotation du repère sur l'axe.
// Tolérance 2° (snap sur 0/90°) + ratio d'étendues ≥ 1,3 (carré = arbitraire).
function faoLoopAxis(loop){
  if(!loop||loop.length<3)return null;
  let n=0,sx=0,sy=0,sxx=0,syy=0,sxy=0;
  for(let i=0;i<loop.length;i++){
    const x=+loop[i][0], y=+loop[i][1];
    if(!isFinite(x)||!isFinite(y))continue;
    n++; sx+=x; sy+=y; sxx+=x*x; syy+=y*y; sxy+=x*y;
  }
  if(n<3)return null;
  const cx=sx/n, cy=sy/n;
  const a=sxx/n-cx*cx, b=sxy/n-cx*cy, c=syy/n-cy*cy;
  let th=0.5*Math.atan2(2*b, a-c);          // vecteur propre principal (PCA)
  if(!isFinite(th))return null;
  if(th>Math.PI/2)th-=Math.PI;              // normalisation (−90°,90°]
  else if(th<=-Math.PI/2)th+=Math.PI;
  // Étendues le long / perp de l'axe : sans préférence nette (carré, quasi-
  // carré : L < 1,3*W) l'orientation serait arbitraire -> boîte du brut.
  const cs=Math.cos(th), sn=Math.sin(th);
  let u0=1/0,u1=-1/0,v0=1/0,v1=-1/0;
  for(let i=0;i<loop.length;i++){
    const x=+loop[i][0], y=+loop[i][1];
    if(!isFinite(x)||!isFinite(y))continue;
    const u=x*cs+y*sn, v=-x*sn+y*cs;
    if(u<u0)u0=u; if(u>u1)u1=u; if(v<v0)v0=v; if(v>v1)v1=v;
  }
  const L=Math.max(u1-u0,1e-9), W=Math.max(v1-v0,1e-9);
  if(L<1.3*W)return null;
  const TOL=2*Math.PI/180;                  // 2° : aligné -> exact 0 ou π/2
  if(Math.abs(th)<=TOL)return 0;
  if(Math.abs(th-Math.PI/2)<=TOL||Math.abs(th+Math.PI/2)<=TOL)return Math.PI/2;
  return th;
}
// 2026-10-09-005 : le corps est un GÉNÉRATEUR (faoGenRough3DIt) qui « cède le
// fil » après chaque niveau/mini-passe/finition (yield moves) — l'aperçu
// dessine les courbes au fur et à mesure (faoOpMovesStream). L'appel classique
// faoGenRough3D() reste SYNCHRONE (drain complet, résultat strictement
// identique) : tests, G-code, estimation et le rendu canonique l'utilisent.
// V0.99.72 : {n, i} pendant un calcul réparti par couches (worker : couches li % n === i seulement)
let faoNivPart=null;
// V1.38.2 (Fred, 22/12 : « par rapport au comportement de Fusion360, tu ne sais pas faire mieux ? […] les 24
// cœurs sont utilisés ensemble entre 75 % et 85 % chacun », puis « Oui ») : niveaux INDÉPENDANTS, en Escargot
// sans brut restant — chaque niveau est calculé comme s'il était le premier (il ne lit plus la fin du
// précédent), puis raccordé au précédent par un rapide bas (niveauRaccordZ). Chaque couche d'un calcul
// réparti rend donc son morceau de parcours fini ('N|niveau' dans faoGeoMemo) : l'assemblage ne recalcule
// plus rien. Parcours identiques à l'ancien enchaînement sur les pièces mesurées. false : ancien calcul.
let FAO_NIV_INDEP=true;
// V1.5.3 (Fred, 04/12, MERLIN-45-001 : « Pour la finition, il me faut éviter les trous et n'usiner
// que les parois ou contour, îlots compris », puis « c'est ignorer les trous tout simplement ») :
// TROUS de la pièce = contours ROND de ses sections (sommets à distance constante du milieu, à 3 %
// près) dont le milieu est vide de matière, quelle que soit leur taille. Sections prises aux cotes
// `zs`. Rend les cercles {x,y,r} (repère de calcul) ; la finition ne passe jamais dedans.
function faoFinTrousCercles(M,zs){
  const out=[];
  for(let q=0;q<zs.length;q++){
    const sl=faoSliceZCached(M,zs[q]);
    if(!sl||!sl.length)continue;
    let L=[];try{ L=faoChainsClosed(sl); }catch(e){ L=[]; }
    L.forEach(function(ch){
      const P=ch&&ch.pts; if(!P||P.length<8)return;
      let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;
      P.forEach(function(p){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1];});
      const cx=(x0+x1)/2,cy=(y0+y1)/2,r=((x1-x0)+(y1-y0))/4;
      if(!(r>0.05))return;
      for(let i=0;i<P.length;i++)if(Math.abs(Math.hypot(P[i][0]-cx,P[i][1]-cy)-r)>Math.max(0.02,0.03*r))return; // pas rond
      const iv=faoScanIntervals(sl,cy);
      for(let i=0;i<iv.length;i++)if(cx>=iv[i][0]&&cx<=iv[i][1])return; // matière au milieu : bossage rond
      for(let i=0;i<out.length;i++){const c=out[i];if(Math.hypot(c.x-cx,c.y-cy)<0.05&&Math.abs(c.r-r)<0.05){if(zs[q]>c.zh)c.zh=zs[q];return;}}
      out.push({x:cx,y:cy,r:r,zh:zs[q]}); // zh : plus haute section où le trou est rond
    });
  }
  return out;
}
function* faoGenRough3DIt(mesh,box,ztop,zbot,o){
  // Ébauche 3D en MODE TROCOÏDAL UNIQUE (lot 2026-10-03-004) : pelage à ap
  // constant (ae ≤ 0.25*D), trochoïdes G2/G3 clampées en Y dans les goulets,
  // liaisons sans retrait, ombre EXACTE aux plans vertex = brut restant sans
  // voile manqué, entrées multi-spots hélice/rampe X-Y/micro-hélice avec
  // colonnes exactes, ordre de pelage selon l'ouverture.
  // Les anciennes stratégies (morph/zigzag/adaptive) et les passes fines ap2
  // ont été supprimées : `o.strategy`/`o.ap2` sont ignorés (documents migrés
  // à la lecture par faoSanitiseOps) — le petit ae suit les marches.
  // Niveaux vides (brut au-dessus de la pièce) : surfaçage pleine largeur.
  o=o||{};
  if(!mesh||!mesh.v||!mesh.v.length)return [];
  const D=isFinite(+o.toolD)&&+o.toolD>0?+o.toolD:10;
  const RA=faoRA(o);
  const secu=isFinite(+o.secu)?+o.secu:(+zbot+5);
  const zt=+ztop; // le brut au-dessus de la pièce se surfaçe (niveaux vides) :
  // jamais de clamp au sommet pièce, sinon le dessus du brut serait oublié.
  const axF=(o.finSeul&&isFinite(+o.finAx)&&+o.finAx>0)?+o.finAx:0; // V1.35.12 : matière laissée au fond, finition des parois seules
  const zBot=+zbot+RA.axial+axF;
  const ap=isFinite(+o.ap)&&+o.ap>0?+o.ap:2;
  const ae=isFinite(+o.ae)&&+o.ae>0?+o.ae:D*0.6;
  const entryMode=o.entry||'auto';
  const B=box||{x0:0,y0:0,x1:100,y1:80};
  // SENS LONG (retour utilisateur) : brut plus haut que large -> pelage le
  // long de Y : on transpose x<->y du maillage et de la boite (hauteurs
  // d'outillage identiques), puis chaque move est remis en place a la
  // sortie (miroir y=x : IJK echanges, sens cw inverse). Carres et
  // paysages : inchanges.
  // 2026-10-11-005 — LA ZONE DÉCIDE DE L'ORIENTATION (faoLoopAxis, cf. plus
  // haut) : axe paysage (0) -> repère = la pièce, AUCUNE transformation (le
  // parcours se dessine sur la pièce dans sa position) ; axe portrait (π/2)
  // ou oblique (35°, 38,5°…) -> rotation −th du maillage/boîte sur l'axe de
  // la poche, sortie +th (isométrie : cw/IJK exacts). SANS ZONE (thL=null) :
  // SENS LONG historique inchangé (miroir si le brut est plus haut que large).
  const thL=faoLoopAxis(o&&o.limit&&o.limit.loop);
  let th=0, swapped=false, M=mesh, BB=B;
  // 2026-10-21-002 : BRUT PLUS LARGE QUE LA PIÈCE — le domaine des centres
  // d'outil était la boîte de la PIÈCE ± r : un brut qui déborde (corps brut
  // RETARD : +2,25 mm sur les flancs plats) laissait une bande jamais usinée le
  // long des flancs (centres à 58,7 exactement = bande de largeur nulle), que
  // les rapides de liaison à +5 mm traversaient en pleine matière (40 rapides,
  // 5,8 m). La boîte du brut (o.stockBox, repère du posage) ÉLARGIT le domaine ;
  // l'orientation (sens long, axe de zone) reste décidée sur la pièce.
  // 2026-10-21-003 : INTOUCHABLES — la zone devient « 3D » : un centre d'outil
  // n'est admis au niveau courant (zCur) que si l'outil gonflé de la marge y
  // reste au-dessus du rouge (o.protectTip = cote de pointe minimale). Posé
  // AVANT les transformations de repère (la zone voyage avec elle).
  let zCur=1/0;
  // 2026-10-21-010 : BRUT = CORPS — o.stockTopAt(x,y) = dessus du brut dilaté
  // du rayon d'outil : un centre n'est admis que s'il reste de la matière du
  // brut sous le disque AU-DESSUS de la cote (sinon : usinage dans le vide).
  // V0.99.72 : zone seule (sans brut ni rouge, qui dépendent du niveau) — sert
  // à l'ordre par région (faoRegionOrder) pour ignorer les coupes hors zone.
  let zonePur=(typeof o.zoneAt==='function')?o.zoneAt:null;
  if(typeof o.protectTip==='function'||typeof o.stockTopAt==='function'){
    const pT=(typeof o.protectTip==='function')?o.protectTip:null,sT=(typeof o.stockTopAt==='function')?o.stockTopAt:null;
    const zB=(typeof o.zoneAt==='function')?o.zoneAt:null;
    // zoneSafe : où l'outil a le DROIT d'être (zone de l'op, rouge) — les points
    // d'entrée / sortie / liaison dans le vide à côté du brut sont libres ;
    // zoneAt : où l'on COUPE (en plus : matière du brut sous l'outil)
    const safe=function(x,y){
      if(zB&&!zB(x,y))return false;
      if(pT&&pT(x,y)>zCur+1e-6)return false;
      return true;};
    o=Object.assign({},o,{zoneSafe:safe,zoneAt:function(x,y){
      if(!safe(x,y))return false;
      if(sT&&zCur<1/0&&!(sT(x,y)>zCur+0.01))return false;
      return true;}});
  }
  const SB=o.stockBox&&isFinite(+o.stockBox.x0)&&isFinite(+o.stockBox.x1)&&isFinite(+o.stockBox.y0)&&isFinite(+o.stockBox.y1)?o.stockBox:null;
  if(thL!==null&&thL!==0){
    th=thL;
    const cs=Math.cos(th), sn=Math.sin(th); // matrice repère = R(−th)
    const v2=new Array(mesh.v.length);
    let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;
    for(let i=0;i<mesh.v.length;i++){
      const p=mesh.v[i];
      const X=p[0]*cs+p[1]*sn, Y=p[1]*cs-p[0]*sn;
      v2[i]=[X,Y,p[2]];
      if(X<x0)x0=X; if(X>x1)x1=X; if(Y<y0)y0=Y; if(Y>y1)y1=Y;
    }
    M={v:v2,t:mesh.t};
    BB={x0:x0,y0:y0,x1:x1,y1:y1,z0:B.z0,z1:B.z1};
    if(SB)[[SB.x0,SB.y0],[SB.x1,SB.y0],[SB.x0,SB.y1],[SB.x1,SB.y1]].forEach(function(c){
      const X=c[0]*cs+c[1]*sn, Y=c[1]*cs-c[0]*sn;
      if(X<BB.x0)BB.x0=X; if(X>BB.x1)BB.x1=X; if(Y<BB.y0)BB.y0=Y; if(Y>BB.y1)BB.y1=Y;});
  }else if(thL===null&&(B.y1-B.y0)>(B.x1-B.x0)){
    swapped=true;
    M={v:mesh.v.map(function(p){return [p[1],p[0],p[2]];}),t:mesh.t};
    BB={x0:B.y0,y0:B.x0,x1:B.y1,y1:B.x1};
    if(SB)BB={x0:Math.min(BB.x0,+SB.y0),y0:Math.min(BB.y0,+SB.x0),x1:Math.max(BB.x1,+SB.y1),y1:Math.max(BB.y1,+SB.x1)};
  }else if(SB){
    BB=Object.assign({},B,{x0:Math.min(B.x0,+SB.x0),y0:Math.min(B.y0,+SB.y0),x1:Math.max(B.x1,+SB.x1),y1:Math.max(B.y1,+SB.y1)});
  }
  // 2026-10-11-005 — LA ZONE PART DANS LE REPERE AUSSI : `o.zoneAt` est un
  // prédicat MONDE ; livré tel quel dans un repère transposé/pendant, il
  // « tournait » de 90° (Cavité inverse : |y| du parcours bloqué à 42,5 au
  // lieu de 72,5 — les extrémités de la poche n'étaient JAMAIS usinées).
  // 2026-10-21-010 : dessus du brut-corps dans le repère interne (liaisons toriques)
  let stockTopF=(typeof o.stockTopAt==='function')?o.stockTopAt:null;
  let stockRawF=(typeof o.stockRawAt==='function')?o.stockRawAt:null; // 2026-10-22-003 : non dilaté
  if(stockRawF&&(th!==0||swapped)){
    const sR=stockRawF;
    if(th!==0){const cs=Math.cos(th),sn=Math.sin(th);stockRawF=function(x,y){return sR(x*cs-y*sn,x*sn+y*cs);};}
    else stockRawF=function(x,y){return sR(y,x);};
  }
  // V1.5.3 : finition de l'ébauche — dessus réel laissé par les opérations précédentes
  let finAirF=(o.finSeul&&typeof o.finAirAt==='function')?o.finAirAt:null;
  if(finAirF&&(th!==0||swapped)){
    const sA=finAirF;
    if(th!==0){const cs=Math.cos(th),sn=Math.sin(th);finAirF=function(x,y){return sA(x*cs-y*sn,x*sn+y*cs);};}
    else finAirF=function(x,y){return sA(y,x);};
  }
  // air : la fraise tangente à la paroi (0,4 mm près) est un point de finition, pas de la matière
  const finAir=finAirF?function(x,y,z){
    if(!(finAirF(x,y)>z+0.01))return true;
    for(let k=0;k<8;k++){const t=k*Math.PI/4;if(!(finAirF(x+0.4*Math.cos(t),y+0.4*Math.sin(t))>z+0.01))return true;}
    return false;}:null;
  // départ des rampes : 0,5 mm au-dessus de la matière restante sous la fraise (pas du brut d'origine)
  const finCap=finAirF?function(x,y,R){let h=finAirF(x,y);
    for(let k=0;k<16;k++){const t=k*Math.PI/8;h=Math.max(h,finAirF(x+R*Math.cos(t),y+R*Math.sin(t)));}
    return h+0.5;}:null;
  if(stockTopF&&(th!==0||swapped)){
    const sW=stockTopF;
    if(th!==0){const cs=Math.cos(th),sn=Math.sin(th);stockTopF=function(x,y){return sW(x*cs-y*sn,x*sn+y*cs);};}
    else stockTopF=function(x,y){return sW(y,x);};
  }
  // V0.23.14 : CADRE DANS L'AIR — depuis 2026-10-21-002 la boîte de travail
  // contient la boîte du brut : le cadre E0 (tour de la boîte à r) passait
  // AUTOUR du brut, l'outil à la surépaisseur du bord (MERLIN-23-001 : 271 mm
  // à chacun des 15 niveaux, sans un copeau). Un morceau de cadre n'est gardé
  // que si le disque de l'outil entame la boîte du brut (le corps-brut y est
  // inclus) en au moins un point. Sans boîte du brut : cadre inchangé.
  let frameTouch=null;
  if(SB){const rD=D/2-0.01,cs=Math.cos(th),sn=Math.sin(th);
    frameTouch=function(x,y){let X=x,Y=y;
      if(th!==0){X=x*cs-y*sn;Y=x*sn+y*cs;}else if(swapped){X=y;Y=x;}
      const dx=Math.max(+SB.x0-X,0,X-+SB.x1),dy=Math.max(+SB.y0-Y,0,Y-+SB.y1);
      return dx*dx+dy*dy<rD*rD;};}
  if(zonePur&&(th!==0||swapped)){const zP=zonePur;
    if(th!==0){const cs=Math.cos(th),sn=Math.sin(th);zonePur=function(x,y){return zP(x*cs-y*sn,x*sn+y*cs);};}
    else zonePur=function(x,y){return zP(y,x);};}
  if(typeof o.zoneAt==='function'&&(th!==0||swapped)){
    const zW=o.zoneAt,zS=(typeof o.zoneSafe==='function')?o.zoneSafe:null;
    if(th!==0){
      const cs=Math.cos(th), sn=Math.sin(th); // R(+th) : repère -> monde
      o=Object.assign({},o,{zoneAt:function(x,y){ return zW(x*cs-y*sn, x*sn+y*cs); },
        zoneSafe:zS?function(x,y){ return zS(x*cs-y*sn, x*sn+y*cs); }:null,zoneBoxes:null});
    }else{
      o=Object.assign({},o,{zoneAt:function(x,y){ return zW(y,x); },zoneSafe:zS?function(x,y){ return zS(y,x); }:null,zoneBoxes:null});
    }
  }
  // 2026-10-11-005 — APERÇU PROVISOIRE DANS LA POSITION DE LA PIÈCE : pendant
  // la génération, les yields livraient les moves DANS LE REPÈRE INTERNE — le
  // tracé se dessinait à 90° (brut portrait) puis « sautait » à la fin. Chaque
  // yield livre désormais une COPIE transformée repère -> pièce (l'entrée
  // finale reste la vraie, transformée in place, strictement identique).
  let xf=null; // move -> coordonnées pièce (null = repère = pièce)
  if(th!==0){
    const cs=Math.cos(th), sn=Math.sin(th); // R(+th)
    xf=function(m){
      const x=m.x, y=m.y;
      m.x=x*cs-y*sn; m.y=x*sn+y*cs;
      if(m.arc){const ii=m.arc.i, jj=m.arc.j;
        m.arc.i=ii*cs-jj*sn; m.arc.j=ii*sn+jj*cs;}
    };
  }else if(swapped){
    xf=function(m){
      const x=m.x;
      m.x=m.y; m.y=x;
      if(m.arc){const ii=m.arc.i; m.arc.i=m.arc.j; m.arc.j=ii; m.arc.cw=!m.arc.cw;}
    };
  }
  const frameYield=function(){
    if(!xf)return moves;
    const out=new Array(moves.length);
    for(let i=0;i<moves.length;i++){
      const s=moves[i];
      const m=Object.assign({},s);
      if(s.arc)m.arc=Object.assign({},s.arc);
      xf(m);
      out[i]=m;
    }
    return out;
  };
  // ESCARGOT (2026-10-07-005) : pelage en spirale depuis le centre vers les
  // faces (faoSpiralLevel), entrées obligatoires en hélice. `o.mode` posé par
  // le dispatch ; sans mode (documents existants) le parcours conventionnel
  // reste STRICTEMENT identique.
  // 2026-10-08-001 : le mode trocoïdal (poche d'entrée o.poly, phases A/B)
  // a été supprimé — il ne reste que ces deux modes.
  // V0.23.15 : 'escargot' (valeur historique) = TROCHOÏDAL (spirale puis demi-
  // anneaux par côté) ; 'anneaux' = ESCARGOT (spirale puis anneaux parallèles
  // aux bords et aux îlots, snailRings). Même moteur de niveau.
  const esc=(o.mode==='escargot'||o.mode==='anneaux'||o.mode==='contours');
  // 2026-10-27 : MODÈLE SIMPLE DES PASSES (« revenir à un modèle simple ») —
  // on descend de `ap` en `ap` depuis `Haut` ; chaque fond réel du maillage
  // (plancher de poche, épaulement) est un ARRÊT à fond+`Fond` : s'il tombe
  // entre deux pas, la passe suivante s'y pose pour le RESTE (< ap), puis on
  // repart de ap en ap depuis cet arrêt. Dernier arrêt : `Bas`+`Fond`. Chaque
  // niveau est une passe complète (plus de « pose » limitée à l'épaulement)
  // et garde le haut de sa tranche (`top`) pour ses mini-passes.
  // Fonds calculés UNE fois (réutilisés par la finition : niveau cible).
  const zoneOk=isFinite(zt)&&isFinite(+zbot)&&zt>+zbot;
  const kU=(zoneOk&&faoGeoMemo)?'U|'+faoMeshSig(M)+'|'+zbot+'|'+zt:null; // V1.8.41 : déjà cherchés par les couches
  const floorsUp=!zoneOk?[]:((kU&&faoGeoMemo.has(kU))?faoMemoClone(faoGeoMemo.get(kU)):faoUpFloors(M,Math.min(+zbot,zt),Math.max(+zbot,zt)));
  if(kU)faoGeoMemo.set(kU,faoMemoClone(floorsUp));
  const plan=[];
  // V1.7.6 (Fred, 08/12, SIRAP-14-002 : « la toute dernière passe de l'ébauche 3D vient reprendre,
  // juste sur la poche de 120x40, le fond alors qu'il a déjà été fait ! ») : un Bas posé sur une face
  // gardait sa cote arrondie au centième (fond réel -30,135 → Bas -30,14) ; l'ébauche faisait un
  // niveau de plus pour 0,005 mm, qui ne trouvait de matière que dans la poche plus profonde. Un Bas
  // à moins de 0,01 mm sous un fond réel de la zone EST ce fond : il n'ajoute pas d'arrêt.
  const sansBasColle=function(stops){
    const fonds=stops.filter(function(S){return S.f!==null;});
    return stops.filter(function(S){
      if(S.f!==null)return true;
      for(let i=0;i<fonds.length;i++){const d=fonds[i].z-S.z;if(d>=-1e-9&&d<=0.01+1e-9)return false;}
      return true;
    });
  };
  // V1.5.1 : FINITION DE L'ÉBAUCHE 3D À LA FRAISE DE FINITION (o.finSeul, opération liée
  // op.finDe, src/88-fao-10-etat.js faoFinSync). Aucun vidage : à chaque fond réel de la zone
  // (et au Bas), UNE passe autour des parois à la cote du fond, matière laissée 0 ; si
  // l'ébauche a laissé du fond (o.finFond), le fond est vidé à sa cote exacte — sa dernière
  // passe suit les parois. Chaque arrêt entre depuis l'arrêt du dessus (déjà vidé).
  if(o.finSeul){
    const r3=function(v){return Math.round(v*1000)/1000;};
    const dzF=isFinite(+o.finDz)&&+o.finDz>0?+o.finDz:0; // V1.35.12 : passe de fond intermédiaire (au-dessus de la cote)
    let stops=[];
    for(let i=0;i<floorsUp.length;i++){
      const f=floorsUp[i];
      if(f<+zbot-1e-9||f>=zt-1e-9)continue;
      if(typeof o.zoneAt==='function'&&!faoFloorInZone(M,f,o.zoneAt,D/2))continue;
      stops.push({z:r3(f+axF),f:f});
    }
    if(isFinite(zBot))stops.push({z:r3(zBot),f:null});
    stops=sansBasColle(stops);
    stops.sort(function(a,b){return b.z-a.z;});
    // V1.5.4 : paliers en Z (Fred : « 1 = 1 passe, 2 = 2 passes, toujours en Z ») — chaque hauteur
    // de paroi entre deux arrêts est finie en N tours également répartis, le dernier au fond
    const NP=Math.max(1,Math.min(50,Math.round(+o.finPaliers)||1));
    const rad=faoLaisseFin(o.radial,D/2); // V1.8.37 : négative permise (Finition parois sous la cote)
    let z=zt;
    for(let i=0;i<stops.length;i++){
      const S=stops[i];
      if(!(S.z<z-1e-3))continue;
      if(o.finFondSeul){ // V1.35.12 : passes du fond à part — les fonds seulement, aucun tour ailleurs
        if(S.f!==null&&S.f+dzF<z-1e-3&&faoFloorInZone(M,S.f,o.zoneAt)){plan.push({z:r3(S.f+dzF),radial:rad,top:z,fin:1,fond:1});z=S.z;}
        continue;
      }
      // paroi trop basse pour être partagée (pas de moins de 0,5 mm) : une seule passe
      if((z-S.z)/NP>=0.5)for(let k=1;k<NP;k++)plan.push({z:r3(z-(z-S.z)*k/NP),radial:rad,top:z-(z-S.z)*(k-1)/NP,fin:1,fond:0,pal:1});
      plan.push({z:S.z,radial:rad,top:(NP>1&&(z-S.z)/NP>=0.5)?z-(z-S.z)*(NP-1)/NP:z,fin:1,fond:(S.f!==null&&o.finFond&&faoFloorInZone(M,S.f,o.zoneAt))?1:0});
      z=S.z;
    }
  }
  else{const r3=function(v){return Math.round(v*1000)/1000;};
    let stops=[];
    for(let i=0;i<floorsUp.length;i++){
      const f=floorsUp[i];
      if(f<+zbot-1e-9||f>=zt-1e-9)continue;   // hors zone (`Bas`) ou au niveau `Haut`
      // V0.96.4 : fond hors de la LIMITE de l'opération (hors de portée de
      // l'outil) -> pas d'arrêt : un épaulement du pourtour ne doit pas
      // couper en deux la descente d'une rainure (SIRAP-14-002, palier 73).
      if(typeof o.zoneAt==='function'&&!faoFloorInZone(M,f,o.zoneAt,D/2+RA.radial))continue;
      stops.push({z:r3(f+RA.axial),f:f});      // fond + Fond
    }
    if(isFinite(zBot))stops.push({z:r3(zBot),f:null});
    stops=sansBasColle(stops);
    stops.sort(function(a,b){return b.z-a.z;});
    let z=zt;
    for(let i=0;i<stops.length;i++){
      const S=stops[i];
      if(!(S.z<z-1e-3))continue;               // arrêt déjà atteint (ou au-dessus)
      while(z-ap>S.z+1e-3){plan.push({z:r3(z-ap),radial:RA.radial,top:z});z=r3(z-ap);}
      plan.push({z:S.z,radial:RA.radial,top:z});z=S.z;
      // 2026-10-15-001 : FINIR LE FOND — avec une surépaisseur Fond > 0, une
      // passe à la cote EXACTE du fond enlève la laisse ; la finition des
      // parois (dernière passe latérale) se fait alors à cette hauteur.
      if(S.f!==null&&o.finitFond&&RA.axial>1e-9&&faoFloorInZone(M,S.f,o.zoneAt))
        plan.push({z:r3(S.f),radial:RA.radial,top:S.z,fond:1});
    }
  }
  const moves=[];
  // V1.3.35 : départ choisi (fraise glissée dans la vue) — position fictive au plan de sécurité,
  // dans le repère de calcul : chaque niveau part au plus près d'elle ; retirée à la fin
  let depMk=null;
  if(o.depart&&isFinite(+o.depart.x)&&isFinite(+o.depart.y)){
    let dx=+o.depart.x,dy=+o.depart.y;
    if(th!==0){const cs=Math.cos(th),sn=Math.sin(th),x=dx;dx=x*cs+dy*sn;dy=-x*sn+dy*cs;}
    else if(swapped){const x=dx;dx=dy;dy=x;}
    depMk={r:1,x:dx,y:dy,z:secu,_dep:1};moves.push(depMk);
  }
  // V1.5.3 (Fred, 04/12, MERLIN-45-001 : « L'ébauche 3D ne va pas usiner tous les fonds, pourtant je
  // les demande sans surépaisseur ! ») : une passe posée PILE sur un fond (Fond = 0, finition) voyait
  // la face du fond comme de la matière à sa propre cote — le dessus d'un palier était contourné au
  // lieu d'être usiné. Le calcul se fait 0,001 mm au-dessus du fond, puis les coupes sont remises
  // à la cote exacte.
  const surFond=function(z){for(let i=0;i<floorsUp.length;i++)if(Math.abs(floorsUp[i]-z)<1e-6)return true;return false;};
  const zCalc=function(z){return surFond(z)?Math.round((z+0.001)*1e6)/1e6:z;};
  const aCote=function(m0,zs,z){if(zs===z)return;for(let k=m0;k<moves.length;k++){const m=moves[k];if(Math.abs(m.z-zs)<1e-6)m.z=z;}};
  const nb=isFinite(+o.minipasses)&&+o.minipasses>0?Math.min(50,Math.round(+o.minipasses)):0;
  // FINITION DES PAROIS (8/10) : N contours sur la DERNIÈRE passe en
  // profondeur, offsets radial*(nf-k)/nf → 0 (k=1..nf), le dernier à la cote
  // théorique ; finitProf = cotes vers le haut (1 = dent haute, N = mur à
  // N étages). OFF par défaut (aucun document existant ne bouge) ; exige une
  // laisse radiale > 0 (sinon l'ébauche est déjà au mur). Même contrat que
  // les mini-passes (ringOnly, entrée depuis le plan du dessus) mais décalage
  // DÉCROISSANT.
  const nf=(o.finitParois&&RA.radial>0)
    ?Math.max(1,Math.min(9,Math.round(isFinite(+o.finitN)?+o.finitN:1))):0;
  // Niveau cible de la finition : le plus PROFOND >= plancher detecte (fonds
  // calcules ci-dessus). Sondes : Bas=0 descend sous la poche -> le dernier
  // niveau du plan est le fond de ZONE (0), inutile ; sans plancher utile ->
  // dernier du plan (comportement anterieur conserve).
  let finIdx=plan.length-1;
  if(nf&&floorsUp.length){
    let zFloor=null;
    for(let i=0;i<floorsUp.length;i++){
      const f=floorsUp[i];
      if(f>=+zbot-1e-9&&f<zt-1e-9&&(zFloor===null||f<zFloor))zFloor=f;
    }
    if(zFloor!==null){
      for(let i=plan.length-1;i>=0;i--)
        if(plan[i].z>=zFloor-1e-9){finIdx=i;break;}
    }
  }
  faoSliceCache={mesh:M,map:{}};
  // 2026-10-21-010 : MATIÈRE RESTANTE (brut-corps ou faces rouges) — carte des
  // hauteurs du brut (pas 1 mm, repère interne) abaissée par les passes émises
  // à chaque niveau ; les rapides de liaison (spirale, toriques) y sont
  // contrôlés : la matière laissée hors zone ou non atteinte n'est plus
  // traversée. Sans brut-corps ni rouge : absente (parcours inchangés).
  let rem=null;
  // V0.23.16 : en Escargot, une simple BOÎTE de brut a aussi sa carte (demande
  // « je n'ai pas vu de gestion du brut ») — dessus = haut du brut dans la
  // boîte, rien dehors ; le Trochoïdal n'en a pas (parcours inchangés).
  const remBox=!stockTopF&&typeof o.protectTip!=='function'&&!!SB&&(o.mode==='anneaux'||o.mode==='contours');
  if(stockTopF||typeof o.protectTip==='function'||remBox){
    const g=1,pad=D;
    const rx0=BB.x0-pad,ry0=BB.y0-pad,rnx=Math.ceil((BB.x1-BB.x0+2*pad)/g)+1,rny=Math.ceil((BB.y1-BB.y0+2*pad)/g)+1;
    const top=new Float32Array(rnx*rny),raw=new Float32Array(rnx*rny);
    const bt=isFinite(+o.brutTop)?+o.brutTop:zt;
    const SBr=o.stockBox&&isFinite(+o.stockBox.x0)?o.stockBox:null;
    // boîte du brut dans le repère interne (tourné / transposé) — remBox seulement
    const inSB=function(x,y){let X=x,Y=y;
      if(th!==0){const cs=Math.cos(th),sn=Math.sin(th);X=x*cs-y*sn;Y=x*sn+y*cs;}else if(swapped){X=y;Y=x;}
      return X>=+SBr.x0&&X<=+SBr.x1&&Y>=+SBr.y0&&Y<=+SBr.y1;};
    for(let j=0;j<rny;j++)for(let i=0;i<rnx;i++){const x=rx0+i*g,y=ry0+j*g;
      if(remBox){top[j*rnx+i]=raw[j*rnx+i]=inSB(x,y)?bt:-1/0;continue;}
      top[j*rnx+i]=stockTopF?Math.min(bt,stockTopF(x,y)):bt;
      // brut non dilaté : corps (repère interne) ; sinon boîte du brut
      raw[j*rnx+i]=stockRawF?Math.min(bt,stockRawF(x,y))
        :(SBr&&!(th!==0||swapped)?((x>=+SBr.x0&&x<=+SBr.x1&&y>=+SBr.y0&&y<=+SBr.y1)?bt:-1/0):bt);}
    const rcut=Math.max(0.5,D/2-0.3*(isFinite(+o.cornerR)?+o.cornerR:0));
    let done=0;
    const carve=function(){
      for(let k=Math.max(1,done);k<moves.length;k++){const a=moves[k-1],b=moves[k];if(b.r||a.r)continue;
        const L=Math.hypot(b.x-a.x,b.y-a.y),ns=Math.max(1,Math.ceil(L));
        for(let s=0;s<=ns;s++){const t=s/ns,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=Math.max(a.z,b.z);
          const n=Math.ceil(rcut/g),ci=Math.round((x-rx0)/g),cj=Math.round((y-ry0)/g);
          for(let dj=-n;dj<=n;dj++)for(let di=-n;di<=n;di++){if((di*di+dj*dj)*g*g>rcut*rcut)continue;
            const ii=ci+di,jj=cj+dj;if(ii<0||jj<0||ii>=rnx||jj>=rny)continue;const q=jj*rnx+ii;if(z<top[q])top[q]=z;if(z<raw[q])raw[q]=z;}}}
      done=moves.length;
    };
    const rb=D/2+0.5,nb=Math.ceil(rb/g);
    const blockedAt=function(x,y,zt2){const ci=Math.round((x-rx0)/g),cj=Math.round((y-ry0)/g);
      for(let dj=-nb;dj<=nb;dj++)for(let di=-nb;di<=nb;di++){if((di*di+dj*dj)*g*g>rb*rb)continue;
        const ii=ci+di,jj=cj+dj;if(ii<0||jj<0||ii>=rnx||jj>=rny)continue;if(top[jj*rnx+ii]>zt2-0.5)return true;}
      return false;};
    const blocked=function(p,q,zt2){const L=Math.hypot(q.x-p.x,q.y-p.y),n=Math.max(1,Math.ceil(L));
      for(let i=0;i<=n;i++){const t=i/n;if(blockedAt(p.x+(q.x-p.x)*t,p.y+(q.y-p.y)*t,zt2))return true;}return false;};
    const topAt=function(x,y){let m=-1/0;const ci=Math.round((x-rx0)/g),cj=Math.round((y-ry0)/g);
      for(let dj=-nb;dj<=nb;dj++)for(let di=-nb;di<=nb;di++){if((di*di+dj*dj)*g*g>rb*rb)continue;
        const ii=ci+di,jj=cj+dj;if(ii<0||jj<0||ii>=rnx||jj>=rny)continue;const v=top[jj*rnx+ii];if(v>m)m=v;}
      return m;};
    // 2026-10-22-003 : ptAt — brut restant le plus haut SOUS LE DISQUE d'outil
    // (carte NON dilatée du corps-brut, abaissée par les mêmes passes) ;
    // ≤ z : la fraise est dans l'air à cette cote (entrée par l'extérieur).
    const ptAt=function(x,y){let m=-1/0;const ci=Math.round((x-rx0)/g),cj=Math.round((y-ry0)/g);
      for(let dj=-nb;dj<=nb;dj++)for(let di=-nb;di<=nb;di++){if((di*di+dj*dj)*g*g>rb*rb)continue;
        const ii=ci+di,jj=cj+dj;if(ii<0||jj<0||ii>=rnx||jj>=rny)continue;const v=raw[jj*rnx+ii];if(v>m)m=v;}
      return m;};
    rem={carve:carve,blocked:blocked,blockedAt:blockedAt,topAt:topAt,ptAt:ptAt};
  }
  // V1.5.27 : ébauche sans passe à vide (faoRoughSansVide) — Escargot / Contours
  let sv=null;
  if(esc&&(o.mode==='anneaux'||o.mode==='contours')&&!o.finSeul&&o.sansVide!==false){
    const btS=isFinite(+o.brutTop)?+o.brutTop:zt,cs=Math.cos(th),sn=Math.sin(th);
    const stockAt=(SB||stockRawF)?function(x,y){let h=btS;
      if(SB){let X=x,Y=y;if(th!==0){X=x*cs-y*sn;Y=x*sn+y*cs;}else if(swapped){X=y;Y=x;}
        if(X<+SB.x0||X>+SB.x1||Y<+SB.y0||Y>+SB.y1)return -1e9;}
      if(stockRawF)h=Math.min(h,stockRawF(x,y));return h;}:null;
    try{sv=faoRoughSansVide(M,BB,D,o.cornerR,btS,stockAt);}catch(e){sv=null;}
  }
  const svDelta=Math.min(0.3,ap/4),svLmin=Math.max(10,2*D);
  // 2026-10-14-007 : PASSE TORIQUE (src/89-fao-torique.js) — outil à rayon de
  // coin (torique : cornerR ; boule : D/2) : après chaque niveau du moteur
  // (inchangé), passe AJOUTÉE au contact exact de l'outil réel là où la
  // fraise droite du calcul restait à distance des faces inclinées.
  const rcT=o.kind==='ball'?D/2:(o.kind==='bull'?Math.min(D/2,+o.cornerR||0):0);
  // V1.38.7 : niveaux indépendants seulement là où ils ont été mesurés identiques — fraise torique ou boule, Escargot,
  // ébauche (jamais une finition : sa carte de matière restante vient de l'ébauche entière, et son raccord entre
  // niveaux doit monter au plan de sécurité), sans brut restant ni « sans passe à vide »
  const nivIndepOK=!!(FAO_NIV_INDEP&&!rem&&!sv&&o.mode==='escargot'&&!o.finSeul&&rcT>1e-3);
  // clé d'un morceau de niveau : le niveau ET tous les réglages simples du calcul (un morceau d'un autre réglage n'est jamais repris)
  const nivCle=(function(){const t=[ztop,zbot];Object.keys(o).sort().forEach(function(k){const v=o[k];if(v===null||typeof v==='number'||typeof v==='string'||typeof v==='boolean')t.push(k+'='+v);});return '|'+t.join(';');})();
  const bullC=(rcT>1e-3&&typeof faoBullRingSetup==='function')?{}:null;
  const bullCtx=function(lai){const k=(+lai||0).toFixed(4);if(!bullC[k]){bullC[k]=faoBullRingSetup(M,BB,D,rcT,+lai||0,o.zoneAt);bullC[k].stockTop=stockTopF;bullC[k].zoneSafe=o.zoneSafe||null;bullC[k].remAt=rem?rem.blockedAt:null;bullC[k].brutTop=o.brutTop;bullC[k].zTop=zt;}return bullC[k];};
  const bullLink=1.5*(esc?Math.max(0.5,ae):Math.max(0.5,Math.min(ae,D*0.25)));
  // passes toriques émises APRÈS tout le moteur : le parcours 005 reste
  // strictement identique (insérées entre niveaux, elles déplaçaient le point
  // de départ du niveau suivant : +56 remontées mesurées sur la cavité)
  const bullJobs=[];
  // forEach -> for (yield interdit dans une closure) : chaque itération de
  // niveau cède le fil au flux via yield moves (dessin progressif 005).
  const chunkAt=[]; // 2026-10-22-001 : début de chaque niveau dans moves (ordre par région)
  // essai WebGPU (V1.8.39 repris) : grilles de la passe torique remplies d'avance par la carte graphique, pour
  // chaque laisse qui servira (niveaux, mini-passes, finition des parois)
  // tous les niveaux déjà calculés par les couches : ni grilles ni points de coupe à préparer ici
  const tousPrets=!!(nivIndepOK&&!faoNivPart&&faoGeoMemo&&plan.length&&plan.every(function(L,li){return !L.fin&&faoGeoMemo.has('N|'+li+nivCle);}));
  if(bullC&&!tousPrets){
    // (même valeur que l'appel qui suivra : le contexte est rangé sous laisse.toFixed(4))
    const ks=new Map(),add=function(v){const k=(+v||0).toFixed(4);if(!ks.has(k))ks.set(k,v);};
    plan.forEach(function(L){add(L.radial||0);});
    if(nb)add(RA.radial);
    if(nf)for(let k=1;k<=nf;k++)add(RA.radial*(nf-k)/nf);
    for(const v of ks.values())yield* faoBullRingGpuFill(bullCtx(v));
    // essai « regroupement » : points de coupe de TOUTES les cotes de la passe torique
    // (niveaux, mini-passes, finition des parois), d'un coup par laisse — mêmes cotes
    // que les appels de la boucle ci-dessous
    const zq=new Map(),addZ=function(v,z){const k=(+v||0).toFixed(4);let e=zq.get(k);if(!e){e={v:v,zs:[]};zq.set(k,e);}e.zs.push(z);};
    for(let li=0;li<plan.length;li++){const L=plan[li];
      if(faoNivPart&&(li%faoNivPart.n)!==faoNivPart.i)continue;
      if(L.fin&&!L.fond){addZ(L.radial||0,L.pal?Math.round((L.z+0.001)*1e6)/1e6:zCalc(L.z));continue;}
      addZ(L.radial,esc?zCalc(L.z):L.z);
      const bandTop=L.top,h=bandTop-L.z;
      const nbL=(!nb||L.fond||!(h>1e-9))?0:(h>=ap-1e-6?nb:Math.floor(nb*h/ap+1e-6));
      for(let k=1;k<=nbL;k++)addZ(RA.radial,Math.round((bandTop-k*h/(nbL+1))*1000)/1000);
      if(nf&&li===finIdx){
        const zLow=L.z,range=Math.max(0,zt-zLow);
        const np=(range>1e-9&&isFinite(+o.finitProf))?Math.max(1,Math.min(9,Math.round(+o.finitProf))):1;
        for(let j=0;j<np;j++){const zj=(j===0)?zLow:Math.round((zLow+range*j/np)*1000)/1000;
          for(let k=1;k<=nf;k++)addZ(RA.radial*(nf-k)/nf,zCalc(zj));}
      }
    }
    for(const e of zq.values())yield* faoBullRingPrefetch(bullCtx(e.v),e.zs);
  }
  // Hauteur du rapide entre la fin d'un niveau (q) et le début du suivant (p, niveau L) : matière de
  // la pièce sous le disque le long du trajet + 5 mm (faoHelixSpot, comme pathMatTop de faoSpiralLevel),
  // au moins la liaison basse du niveau, au plus le plan de sécurité ; hors zone de l'opération : sécurité.
  // copie d'un mouvement, arc compris : la suite du calcul retouche les arcs sur place (arrondis, découpes)
  const nivCopie=function(m){const c=Object.assign({},m);if(c.arc&&typeof c.arc==='object')c.arc=Object.assign({},c.arc);return c;};
  const niveauRaccordZ=function(q,p,L){
    try{
      const zs=zCalc(L.z),rL=D/2+(L.radial||0),tv=o.remPlan?secu:Math.min(secu,L.top+5);
      if(!(tv<secu-1e-9))return secu;
      const planes=faoShadowPlanes(M,zs,Math.max(zt,isFinite(+o.brutTop)?+o.brutTop:zs));
      if(!planes||!planes.length)return secu;
      const dx=p.x-q.x,dy=p.y-q.y,n=Math.min(512,Math.max(1,Math.ceil(Math.sqrt(dx*dx+dy*dy)/2)));
      let top=zs+2;
      for(let i=0;i<=n;i++){
        const t=i/n,x=q.x+dx*t,y=q.y+dy*t;
        if(o.zoneAt&&!o.zoneAt(x,y))return secu;
        const sp=faoHelixSpot(M,x,y,0,rL+1,zs,o.brutTop,planes);
        if(!(sp<=secu))return secu;
        if(sp>top)top=sp;
      }
      return Math.max(tv,Math.min(secu,top+3));
    }catch(e){ return secu; }
  };
  for(let li=0;li<plan.length;li++){
    const L=plan[li];
    chunkAt.push(moves.length);
    // V0.99.72 : calcul réparti — ce worker ne remplit la mémoire des parois que de SES couches
    if(faoNivPart&&(li%faoNivPart.n)!==faoNivPart.i)continue;
    const indepOK=nivIndepOK&&!L.fin,indep=indepOK&&li>0;
    // morceau du niveau : rangé par le worker de la couche ('N|niveau'), repris tel quel par l'assemblage
    const kN=(indepOK&&faoGeoMemo)?'N|'+li+nivCle:null;
    const pret=(kN&&!faoNivPart)?faoGeoMemo.get(kN):null;
    const hold=indep?moves.splice(0):null,cA0=chunkAt.length;
    if(indep)chunkAt[cA0-1]=0;
    try{
      if(pret){for(let i=0;i<pret.length;i++)moves.push(nivCopie(pret[i]));continue;}
    // Entrée depuis z+pas (rainure du dessus déjà ouverte, descente en avance
    // plongée) : l'hélice ne refait jamais toute la hauteur depuis la sécu.
    const zFrom=Math.min(secu,L.z+ap);
    // Retour 6/10 : LIAISON BASSE — après chaque région (parent OU mini), on
    // revient à 5 mm au-dessus de la matière (à vide, hors gouttière) au lieu
    // de la tour rouge jusqu'à secu, avec inset vers l'intérieur ouvert.
    // 2026-10-08-002 : remontées réglables — mode 'min5' (défaut) = local à
    // 5 mm au-dessus de la bande (was 2 mm) borné par secu ; mode 'plan' =
    // toujours le plan de retrait (secu porte déjà le plan).
    const bandTop=L.top;
    const tvZ=o.remPlan?secu:Math.min(secu,bandTop+5);
    zCur=L.z;
    // V1.5.1 : finition seule — paroi (fond déjà à la cote) : un seul tour, laisse 0
    if(L.fin&&!L.fond){
      // palier intermédiaire : calculé 0,001 mm plus haut (coupe pile à mi-hauteur d'une facette = niveau vide)
      const zF=Math.min(secu,bandTop),m0=moves.length,zs=L.pal?Math.round((L.z+0.001)*1e6)/1e6:zCalc(L.z);
      if(bullC)yield* faoBullRingPrefetch(bullCtx(L.radial||0),[zs]); // essai WebGPU
      if(bullC)faoBullRingLevel(bullCtx(L.radial||0),zs,moves,{sens:o.sens,secu:secu,travelZ:tvZ,linkMax:bullLink,minRun:0,all:true});
      else faoRoughAdaptiveLevel(M,BB,zs,D,D/2+(L.radial||0),secu,zF,ae,entryMode,o.brutTop,zt,moves,{ringOnly:true,travelZ:tvZ,sens:o.sens,entryR:o.entryR,zoneAt:o.zoneAt,zoneBoxes:o.zoneBoxes||null,frameTouch:frameTouch,airAt:finAir,restCap:finCap,restCap:finCap});
      aCote(m0,zs,L.z);
      if(rem)rem.carve();
      yield frameYield();
      continue;
    }
    // ESCARGOT : spirale centre -> faces sur le meme plan/levels, memes
    // entrees/travel ; mini-passes et finition restent conventionnelles.
    // 2026-10-08-003 : sens (avalant = sens de coupe constant) porte par opt.
    const m0L=moves.length,zsL=zCalc(L.z); // V1.5.3 : calcul au-dessus d'un fond, coupes à la cote
    if(esc&&bullC)yield* faoBullRingPrefetch(bullCtx(L.radial),[zsL]); // essai WebGPU
    if(esc)faoSpiralLevel(M,BB,zsL,D,D/2+L.radial,secu,zFrom,ae,entryMode,o.brutTop,zt,moves,{snail:o.mode==='anneaux'||o.mode==='contours',oneEntry:(o.mode==='anneaux'&&!!o.uneEntree)||o.mode==='contours',contours:o.mode==='contours',travelZ:tvZ,sens:o.sens,entryR:o.entryR,zoneAt:o.zoneAt,zoneBoxes:o.zoneBoxes||null,frameTouch:frameTouch,zoneDense:typeof o.protectTip==='function',stockTop:stockTopF,remBlocked:rem?rem.blocked:null,remTopAt:finCap?(rem?function(x,y){return Math.min(rem.topAt(x,y),finCap(x,y,D/2)-0.5);}:function(x,y){return finCap(x,y,D/2)-0.5;}):(rem?rem.topAt:null),remPtAt:finAirF?(rem?function(x,y){return Math.min(rem.ptAt(x,y),finAirF(x,y));}:finAirF):(rem?rem.ptAt:null),zoneSafe:o.zoneSafe||null,
      paroiDirecte:o.mode==='escargot'&&!!o.paroiDirecte, // V1.33.0 : paroi finie au passage
      bullFaces:bullC?function(zz){return faoBullRingRuns(bullCtx(L.radial),zz,o.sens==='avalant',true);}:null,
      bullOK:bullC?function(x,y,zz){return bullCtx(L.radial).tipB(x,y)<=zz+1e-6;}:null,
      depart:depMk?{x:depMk.x,y:depMk.y}:null}); // V1.3.35
    else faoRoughAdaptiveLevel(M,BB,zsL,D,D/2+L.radial,secu,zFrom,ae,entryMode,o.brutTop,zt,moves,{travelZ:tvZ,sens:o.sens,entryR:o.entryR,zoneAt:o.zoneAt,zoneBoxes:o.zoneBoxes||null,frameTouch:frameTouch,airAt:finAir,restCap:finCap,depart:depMk?{x:depMk.x,y:depMk.y}:null});
    aCote(m0L,zsL,L.z);
    if(sv){sv.carve(moves,m0L);sv.filtre(moves,m0L,L.z,svDelta,L.z-RA.axial-0.02,secu,svLmin,o.mode==='anneaux'&&!!o.uneEntree);
      // V1.5.28 : petits morceaux (coins du brut) faits au passage du grand parcours
      if(o.enRoute!==false){const nm=faoPetitsEnRoute(moves,m0L,D,secu,sv.hPre);if(nm!==moves){moves.length=0;for(let i=0;i<nm.length;i++)moves.push(nm[i]);}}}
    if(rem)rem.carve();
    if(bullC&&!esc)bullJobs.push([L.radial,L.z,tvZ]); // conventionnel : contour ajouté en fin d'opération
    yield frameYield(); // dessin progressif 005 : pelage du niveau fini
    // MINI-PASSES (retour 4/10) : après le pelage du niveau, contour des parois
    // entre ce plan et le plan du dessus : profondeurs k*h/(n+1) sous le plan
    // du dessus (strictement entre les deux, jamais dessus), décalage radial
    // ENTIER (= marge finale de paroi — s=0 laissait le contour collé à la
    // cote théorique : gouge sur les parois inclinées, cf. A3).
    // 2026-10-27 : tranche plus courte que ap (reste au-dessus d'un fond) →
    // nombre au prorata, arrondi INFÉRIEUR : n = ⌊nb·h/ap⌋ (3 mm sur ap 5,
    // nb 4 → 2,4 → 2). La passe de fond exacte (finitFond) n'en a pas.
    const h=bandTop-L.z;
    const nbL=(!nb||L.fond||!(h>1e-9))?0:(h>=ap-1e-6?nb:Math.floor(nb*h/ap+1e-6));
    if(nbL){
      for(let k=1;k<=nbL;k++){
        const zm=Math.round((bandTop-k*h/(nbL+1))*1000)/1000;
        const s=RA.radial;
        zCur=zm;
        // 2026-10-14-008 : outil à rayon de coin — la mini-passe (contour de
        // paroi) est calculée au CONTACT RÉEL de l'outil (laisse Parois), à la
        // même place du parcours, au lieu du calcul fraise droite (~1 mm de
        // trop sur les faces inclinées, torique D25 R2).
        if(bullC)yield* faoBullRingPrefetch(bullCtx(s),[zm]);
        if(bullC)faoBullRingLevel(bullCtx(s),zm,moves,{sens:o.sens,secu:secu,travelZ:tvZ,linkMax:bullLink,minRun:rem?5:0,dzStay:rem?h:0,all:true,
          restBelow:o.minipassesMode==='pentes'?{z:L.z,bridge:bullLink,marche:o.marcheMaxi,k:k,h:h,d:h/(nbL+1)}:undefined}); // V0.38.0 : pentes seulement (V0.39.0 : marche maxi)
        else faoRoughAdaptiveLevel(M,BB,zm,D,D/2+s,secu,Math.min(secu,bandTop),ae,entryMode,o.brutTop,zt,moves,
          // V0.38.0 : « seulement sur les pentes » — morceaux de paroi où le
          // niveau du dessous (L.z) a laissé une marche (src/88-fao-92-contour.js)
          o.minipassesMode==='pentes'
            ?{ringOnly:true,travelZ:tvZ,sens:o.sens,entryR:o.entryR,zoneAt:o.zoneAt,zoneBoxes:o.zoneBoxes||null,frameTouch:frameTouch,restBelow:{z:L.z,marche:o.marcheMaxi,k:k,h:h,d:h/(nbL+1)}}
            :{ringOnly:true,travelZ:tvZ,sens:o.sens,entryR:o.entryR,zoneAt:o.zoneAt,zoneBoxes:o.zoneBoxes||null,frameTouch:frameTouch});
        if(rem)rem.carve();
        yield frameYield(); // dessin progressif 005 : mini-passe k
      }
    }
    // FINITION DES PAROIS (8/10) : UNIQUEMENT sur `finIdx` = niveau le plus
    // PROFOND >= plancher detecte (Bas=0 descend sous la poche : le dernier du
    // plan ne la touche pas ; sans plancher utile -> dernier du plan),
    // repetee sur `finitProf` cotes vers le haut quand la dent est plus courte
    // que le mur : j=0 pile au niveau bas, ecart = (haut-bas)/profondeurs
    // cotes suivantes strictement sous `zt` (jamais sur le plan de bord, cas
    // limite de la parite). Entree/travel de chaque cote = niveau
    // STRICTEMENT au-dessus (au niveau bas = bandTop, identique a l'appel
    // unique d'avant) : zFrom=zA, travel=zA+2 comme tvZ.
    // Bande INVISIBLE du maillage (r se mesure au mur theorique) : l'anneau a
    // D/2+off l'attaque par l'exterieur, dernier au contact exact. Risque A3
    // (paroi inclinee / fraise a coin) : case off par defaut.
    if(nf&&li===finIdx){
      const zLow=L.z, zHigh=zt, range=Math.max(0,zHigh-zLow);
      const np=(range>1e-9&&isFinite(+o.finitProf))
        ?Math.max(1,Math.min(9,Math.round(+o.finitProf))):1;
      for(let j=0;j<np;j++){
        const zj=(j===0)?zLow:Math.round((zLow+range*j/np)*1000)/1000;
        zCur=zj;
        let zA=null;
        for(let i=0;i<plan.length;i++)
          if(plan[i].z>zj+1e-9&&(zA===null||plan[i].z<zA))zA=plan[i].z;
        if(zA===null)zA=zt;
        const zF=Math.min(secu,zA),
          tvJ=o.remPlan?secu:Math.min(secu,zA+5); // 2026-10-08-002 : 5 mm (was 2)
        for(let k=1;k<=nf;k++){
          const off=RA.radial*(nf-k)/nf;
          // 2026-10-14-010 : outil à rayon de coin — anneau au contact réel, en place
          const m0j=moves.length,zsj=zCalc(zj); // V1.5.3
          if(bullC)yield* faoBullRingPrefetch(bullCtx(off),[zsj]); // essai WebGPU
          if(bullC)faoBullRingLevel(bullCtx(off),zsj,moves,{sens:o.sens,secu:secu,travelZ:tvJ,linkMax:bullLink,minRun:rem?5:0,all:true});
          else faoRoughAdaptiveLevel(M,BB,zsj,D,D/2+off,secu,zF,ae,entryMode,o.brutTop,zt,moves,{ringOnly:true,travelZ:tvJ,sens:o.sens,entryR:o.entryR,zoneAt:o.zoneAt,zoneBoxes:o.zoneBoxes||null,frameTouch:frameTouch});
          aCote(m0j,zsj,zj);
          yield frameYield(); // dessin progressif 005 : finition k
        }
      }
    }
    }finally{
      if(kN&&faoNivPart){const src=[];for(let i=0;i<moves.length;i++)if(moves[i]!==depMk)src.push(nivCopie(moves[i]));faoGeoMemo.set(kN,src);}
      if(indep){
        const lvl=moves.splice(0);
        const q=hold[hold.length-1];
        if(q&&lvl.length){
          // raccord : rapide à la hauteur de la matière le long du trajet (+5 mm), comme la liaison
          // basse d'un niveau (gotoXY) — seulement si le morceau commence par une descente sur place
          let zJ=secu;const a=lvl[0],b=lvl[1];
          if(a.r&&Math.abs(a.z-secu)<1e-9&&b&&Math.abs(b.x-a.x)<1e-9&&Math.abs(b.y-a.y)<1e-9){
            zJ=Math.max(niveauRaccordZ(q,a,L),q.z);
            if(!(b.z<=zJ+1e-9)||!(zJ<secu))zJ=secu;
          }
          if(Math.abs(q.z-zJ)>1e-9)hold.push({r:1,x:q.x,y:q.y,z:zJ});
          if(zJ<secu)a.z=zJ;
        }
        const dec=hold.length;
        for(let i=0;i<hold.length;i++)moves.push(hold[i]);
        for(let i=0;i<lvl.length;i++)moves.push(lvl[i]);
        for(let i=cA0-1;i<chunkAt.length;i++)chunkAt[i]+=dec;
      }
    }
  }
  if(bullC){
    for(let q=0;q<bullJobs.length;q++){const J=bullJobs[q];
      yield* faoBullRingPrefetch(bullCtx(J[0]),[J[1]]);
      chunkAt.push(moves.length);
      zCur=J[1];
      faoBullRingLevel(bullCtx(J[0]),J[1],moves,{sens:o.sens,secu:secu,travelZ:J[2],linkMax:bullLink,minRun:rem?5:0});
      if(rem)rem.carve();}
    if(bullJobs.length){const lm=moves[moves.length-1];if(lm&&lm.z<secu-1e-9)moves.push({r:1,x:lm.x,y:lm.y,z:secu});}
    yield frameYield();
  }
  faoSliceCache=null;
  if(o.finSeul&&!faoNivPart){const lcF=isFinite(+o.finLc)&&+o.finLc>0?+o.finLc:1/0;
    // V1.8.37 : paroi cherchée au rayon + surépaisseur (une passe laissée à 0,3 de la paroi était retirée)
    faoFinSansRedite(moves,chunkAt,plan,secu,lcF,finAirF,faoFinParoiFn(M,D/2+Math.max(0,faoLaisseFin(o.radial,D/2)),lcF));
    // V1.5.28 : petits bouts de tour faits au passage, plongées sans coupe retirées
    if(o.enRoute!==false){const nm=faoPetitsEnRoute(moves,0,D,secu,finCap?function(x,y){return finCap(x,y,D/2+0.5);}:null);
      if(nm!==moves){moves.length=0;for(let i=0;i<nm.length;i++)moves.push(nm[i]);}}
    // V1.5.28 : zone par zone — tous les niveaux d'un endroit avant le suivant
    let zonesF=false;
    if(o.enRoute!==false){const nm=faoFinParZone(moves,D,secu,finCap?function(x,y){return finCap(x,y,D/2+0.5);}:null);
      if(nm!==moves){moves.length=0;for(let i=0;i<nm.length;i++)moves.push(nm[i]);}zonesF=true;}
    // V1.5.28 : débuts de niveau recalculés (le tableau a changé : l'ordre par région lisait d'anciennes positions)
    if(zonesF)o=Object.assign({},o,{parRegion:false});
    faoChunksParCote(moves,chunkAt,plan);}
  // 2026-10-22-001 : FINIR UNE RÉGION AVANT L'AUTRE (« au lieu de passer d'un
  // côté à l'autre ») — réordonnancement des blocs du parcours, voir
  // faoRegionOrder. Case de la fiche (op.parRegion) ; absente = ordre des
  // niveaux (documents existants inchangés).
  if(o.parRegion){
    const bt=isFinite(+o.brutTop)?+o.brutTop:zt;
    const nm=faoRegionOrder(moves,chunkAt,D,secu,function(x,y){return stockTopF?Math.min(bt,stockTopF(x,y)):bt;},
      Math.max(0.5,D/2-0.3*(isFinite(+o.cornerR)?+o.cornerR:0)),BB,zonePur);
    if(nm!==moves){moves.length=0;for(let i=0;i<nm.length;i++)moves.push(nm[i]);}
  }
  if(depMk){const k=moves.indexOf(depMk);if(k>=0)moves.splice(k,1);}
  // V1.5.3 : finition — trous ignorés : aucun passage de la fraise dans un trou rond de la pièce
  // (sections à chaque arrêt et entre deux arrêts) ; coupes recoupées, ré-entrée par le haut
  if(o.finSeul&&o.finTrous!==false&&moves.length){
    const zq=[];let zp=zt;
    for(let i=0;i<plan.length;i++){zq.push(Math.round((plan[i].z+0.001)*1e6)/1e6);zq.push((plan[i].z+zp)/2);zp=plan[i].z;}
    const C=faoFinTrousCercles(M,zq);
    if(C.length){
      // arcs (entrées) dans un trou : traités en droites pour être coupés comme le reste
      // (le recoupage garde un arc entier, l'amorce restait seule dans le trou)
      // V1.5.5 (Fred, 04/12, MERLIN-45-001 : « la paroi, elle, continue au-dessus ! ») : chaque trou
      // seulement jusqu'à sa hauteur (zh) — au-dessus d'un trou Ø6, la paroi d'une fente qui monte
      // jusqu'au dessus de la pièce perdait sa finition (cercle appliqué à toutes les cotes)
      // trou vu jusqu'à zh ; disparu à la section suivante (zu) : coupes sous zu retirées ; les
      // entrées (hélice, rampe) dans le cercle à toutes les cotes — elles descendent dans le trou
      C.forEach(function(c){c.zu=1/0;zq.forEach(function(z){if(z>c.zh+1e-6&&z<c.zu)c.zu=z;});});
      const inT=function(x,y,z,ent){for(let i=0;i<C.length;i++){const c=C[i],dx=x-c.x,dy=y-c.y;if((ent||!(z>c.zu-0.002))&&dx*dx+dy*dy<(c.r-0.01)*(c.r-0.01))return true;}return false;};
      for(let k=1;k<moves.length;k++){const m=moves[k],p=moves[k-1];if(m.arc&&!m.r&&(inT(m.x,m.y,m.z,m.ent)||inT(p.x,p.y,p.z,m.ent)))delete m.arc;}
      const avant=new Set(moves);
      const nm=faoClipMovesPoly(moves,null,0,secu,0.5,function(x,y,z,m){return !inT(x,y,isFinite(z)?z:-1/0,!!(m&&m.ent));});
      moves.length=0;for(let i=0;i<nm.length;i++){const m=nm[i],q=moves[moves.length-1]; // points sur place (bord du trou) : retirés
        if(q&&!m.r&&!m.arc&&Math.abs(m.x-q.x)<1e-9&&Math.abs(m.y-q.y)<1e-9&&Math.abs(m.z-q.z)<1e-9)continue;moves.push(m);}
      // V1.6.8 : rentrée au bord d'un trou — plus de rapide jusqu'à la cote contre la surépaisseur
      const nr=faoFinRentreesEnAvance(moves,finCap?function(x,y){return finCap(x,y,D/2+0.5);}:null,function(m){return !avant.has(m);});
      if(nr!==moves){moves.length=0;for(let i=0;i<nr.length;i++)moves.push(nr[i]);}
    }
  }
  // Retour repère -> pièce : même xf que les yields (source unique) — rotation
  // R(+th) si la zone a tourné le repère, miroir SENS LONG si brut portrait
  // sans zone ; in place, strictement équivalent à l'entrée du flux.
  if(xf)for(let i=0;i<moves.length;i++)xf(moves[i]);
  return moves;
}
// V1.6.8 : rentrées d'un parcours recoupé (faoClipMovesPoly : remontée, rapide, DESCENTE EN RAPIDE
// jusqu'à la cote, coupe). La descente s'arrête 1 mm au-dessus de la matière sous la fraise
// (capFn(x,y) : brut restant et pièce, surépaisseur comprise) et finit en avance ; hauteur inconnue :
// toute la descente en avance. seulFn(m) : ne traiter que ces descentes (celles que le recoupage vient
// de créer — les entrées d'origine du parcours gardent la leur). Rend moves lui-même s'il n'y a rien à changer.
function faoFinRentreesEnAvance(moves,capFn,seulFn){
  let out=null;
  for(let k=1;k<moves.length;k++){const m=moves[k],p=moves[k-1],n=moves[k+1];
    if(m.r&&p.r&&n&&!n.r&&Math.abs(m.x-p.x)<1e-9&&Math.abs(m.y-p.y)<1e-9&&m.z<p.z-1e-9&&(!seulFn||seulFn(m))){
      if(!out)out=moves.slice(0,k);
      let h=1/0;if(capFn){try{h=+capFn(m.x,m.y);}catch(e){h=1/0;}if(h!==h)h=1/0;}
      const zr=Math.min(p.z,Math.max(m.z,h)+1);
      if(zr<p.z-1e-9)out.push({r:1,x:m.x,y:m.y,z:zr});
      if(zr>m.z+1e-9)out.push({r:0,ent:1,x:m.x,y:m.y,z:m.z});
      continue;}
    if(out)out.push(m);}
  return out||moves;
}
// V1.5.27 (Fred, 04/12, MERLIN-45-001 : « il y a beaucoup trop de passes qui repassent et
// repassent au même endroit ») — ÉBAUCHE SANS PASSE À VIDE (Escargot / Contours). Chaque fond
// de la pièce est un arrêt où le niveau entier est refait : à 7,85 sous 7,90 ou 2,93 sous 3,00,
// le tour extérieur repassait pour 0,05 mm ; les traversées à la cote filaient en avance travail
// au-dessus de zones déjà vidées (25 % des coupes à plat sur MERLIN). Carte fine de la matière
// (brut abaissé par les coupes déjà émises) et dessus de la pièce : un morceau de passe est
// inutile si, sous le disque de la fraise, il reste au plus `delta` au-dessus de la cote ET
// qu'aucun fond de la pièce n'est à cette cote (là, la fine couche est le fond fini). Les
// morceaux inutiles de plus de `Lmin` deviennent remontée + rapide + descente ; le niveau du
// dessous reprend la fine couche laissée (ap + delta au plus). Hors carte : coupe gardée.
function faoRoughSansVide(M,BB,D,cornerR,bt,stockAt){
  const pad=D+3,x0=BB.x0-pad,y0=BB.y0-pad,W=BB.x1-BB.x0+2*pad,Hh=BB.y1-BB.y0+2*pad;
  if(!(W>0&&Hh>0)||!M||!M.v||!M.t)return null;
  const P=Math.max(0.1,D/60,Math.sqrt(W*Hh/3e6));
  const nx=Math.ceil(W/P)+1,ny=Math.ceil(Hh/P)+1,N=nx*ny;
  const Z=new Float32Array(N),T=new Float32Array(N).fill(-1e9);
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=x0+i*P,y=y0+j*P;Z[j*nx+i]=stockAt?Math.min(bt,stockAt(x,y)):bt;}
  // dessus de la pièce (triangles projetés)
  const V=M.v,Tr=M.t;
  for(let t=0;t<Tr.length;t++){const a=V[Tr[t][0]],b=V[Tr[t][1]],c=V[Tr[t][2]];
    const den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(den)<1e-12)continue;
    const i0=Math.max(0,Math.floor((Math.min(a[0],b[0],c[0])-x0)/P)),i1=Math.min(nx-1,Math.ceil((Math.max(a[0],b[0],c[0])-x0)/P));
    const j0=Math.max(0,Math.floor((Math.min(a[1],b[1],c[1])-y0)/P)),j1=Math.min(ny-1,Math.ceil((Math.max(a[1],b[1],c[1])-y0)/P));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=x0+i*P,y=y0+j*P;
      const l1=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/den,l2=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/den,l3=1-l1-l2;
      if(l1<-1e-9||l2<-1e-9||l3<-1e-9)continue;const z=l1*a[2]+l2*b[2]+l3*c[2],q=j*nx+i;if(z>T[q])T[q]=z;}}
  const disc=function(R){const o=[],n=Math.ceil(R/P);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++)if((a*a+b*b)*P*P<=R*R)o.push(b*nx+a);return {o:o,n:n};};
  const Rc=Math.max(0.3,D/2-0.3*(+cornerR||0));
  // dE : un peu dans la fraise (la bande laissée le long d'une paroi n'est jamais touchée) ;
  // dF (fonds) : un peu plus large — la moindre lunule de matière sur un fond garde la coupe.
  // Les cases de la pièce elle-même (dessus au-dessus de la cote) ne sont pas à enlever.
  const dC=disc(Rc),dE=disc(Math.max(0.2,Rc-0.5*P)),dF=disc(Rc+0.5*P),dL=disc(D/2+0.5);
  // points d'un déplacement (arcs suivis), pas de la grille
  const pts=function(a,b,f){
    if(b.arc){const cx=a.x+b.arc.i,cy=a.y+b.arc.j,r=Math.hypot(b.arc.i,b.arc.j);
      let a0=Math.atan2(a.y-cy,a.x-cx),sw=Math.atan2(b.y-cy,b.x-cx)-a0;
      if(b.arc.cw){while(sw>=0)sw-=2*Math.PI;}else{while(sw<=0)sw+=2*Math.PI;}
      const n=Math.max(2,Math.ceil(Math.abs(sw)*r/P));
      for(let s=0;s<=n;s++){const t=a0+sw*s/n;if(f(cx+r*Math.cos(t),cy+r*Math.sin(t)))return true;}return false;}
    const n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/P));
    for(let s=0;s<=n;s++)if(f(a.x+(b.x-a.x)*s/n,a.y+(b.y-a.y)*s/n))return true;return false;};
  // case du centre ; null = disque hors carte
  const cell=function(x,y,d){const i=Math.round((x-x0)/P),j=Math.round((y-y0)/P);
    if(i<d.n||j<d.n||i>=nx-d.n||j>=ny-d.n)return null;return j*nx+i;};
  let done=0,Zpre=null;
  const carve=function(moves,fin){
    const e=Math.min(moves.length,isFinite(fin)?fin:moves.length);
    for(let k=Math.max(1,done);k<e;k++){const a=moves[k-1],b=moves[k];if(b.r)continue;
      const z=Math.max(a.z,b.z);
      pts(a,b,function(x,y){const c=cell(x,y,dC);if(c===null)return false;
        for(let q=0;q<dC.o.length;q++){const u=c+dC.o[q];if(Z[u]>z)Z[u]=z;}return false;});}
    done=Math.max(done,e);};
  // le morceau a→b à la cote z enlève-t-il quelque chose ?
  const utile=function(a,b,z,delta,fondZ){
    return pts(a,b,function(x,y){const c=cell(x,y,dF);if(c===null)return true;
      for(let q=0;q<dE.o.length;q++){const u=c+dE.o[q];if(T[u]<=z+0.01&&Z[u]-z>delta)return true;}
      for(let q=0;q<dF.o.length;q++){const u=c+dF.o[q];if(T[u]>=fondZ&&T[u]<=z+0.01&&Z[u]-z>0.005)return true;}
      return false;});};
  // trajet droit à la cote sans matière (au plus delta) ni pièce sous la fraise
  const libre=function(a,b,z,delta){let ok=true;
    pts(a,b,function(x,y){const c=cell(x,y,dF);if(c===null){ok=false;return true;}
      for(let q=0;q<dF.o.length;q++){const u=c+dF.o[q];if(Z[u]>z+delta||T[u]>z+0.01){ok=false;return true;}}return false;});
    return ok;};
  // hauteur de passage au-dessus de la matière (brut restant et pièce) le long de a→b
  const passage=function(a,b){let m=-1/0,hors=false;
    pts(a,b,function(x,y){const c=cell(x,y,dL);if(c===null){hors=true;return true;}
      for(let q=0;q<dL.o.length;q++){const u=c+dL.o[q];if(Z[u]>m)m=Z[u];if(T[u]>m)m=T[u];}return false;});
    return hors?1/0:m;};
  return {
    carve:carve,
    // V1.5.28 : hauteur de matière (brut avant le niveau, pièce) sous la fraise + 0,5 mm — pour les liaisons
    hPre:function(x,y){const c=cell(x,y,dL);if(c===null||!Zpre)return 1/0;let m=-1/0;
      for(let q=0;q<dL.o.length;q++){const u=c+dL.o[q];if(Zpre[u]>m)m=Zpre[u];if(T[u]>m)m=T[u];}return m;},
    // niveau z des moves[m0..] : retire les morceaux inutiles ; rend le nombre de mm retirés
    filtre:function(moves,m0,z,delta,fondZ,secu,Lmin,glisse){
      Zpre=Z.slice(); // matière avant le niveau : borne haute pendant tout le niveau
      const ok=new Uint8Array(moves.length);
      const plat=function(k){const a=moves[k-1],b=moves[k];return k>m0&&!b.r&&!b.ent&&Math.abs(a.z-z)<1e-6&&Math.abs(b.z-z)<1e-6;};
      // dans l'ordre : ce que le niveau a déjà coupé plus tôt compte (traversée d'une zone qu'il vient de vider)
      // V1.6.8 : hauteur de passage et glissement d'un morceau inutile lus ICI, sur la matière telle
      // qu'elle est quand la fraise y arrive — plus sur la carte de fin de niveau (rapide à z+1 à
      // travers ce qui n'est coupé que plus tard dans le niveau)
      const hRun=new Map();let rs=-1;
      const noter=function(fin){const a=moves[rs-1],b=moves[fin-1];
        hRun.set(rs,{h:passage(a,b),lib:!!glisse&&libre(a,b,z,delta)});rs=-1;};
      for(let k=m0+1;k<moves.length;k++){
        ok[k]=(plat(k)&&!utile(moves[k-1],moves[k],z,delta,fondZ))?1:0;
        if(ok[k]){if(rs<0)rs=k;}
        else{if(rs>=0)noter(k);done=k;carve(moves,k+1);}}
      if(rs>=0)noter(moves.length);
      // V1.5.28 : morceau entier (entre deux rapides) sans rien à enlever, si court soit-il (bout de coin du
      // brut refait pour 0,05 mm) : marqué vide, retiré par faoPetitsEnRoute avec ses liaisons
      for(let k=m0+1;k<moves.length;){if(moves[k].r){k++;continue;}
        let e=k,plats=0,inut=true;
        while(e<moves.length&&!moves[e].r){if(plat(e)){plats++;if(!ok[e])inut=false;}else if(!moves[e].ent)inut=false;e++;}
        if(inut&&plats>0)for(let q=k;q<e;q++){moves[q]._vide=1;ok[q]=0;}
        k=e;}
      const out=moves.slice(0,m0+1);let gain=0;
      for(let k=m0+1;k<moves.length;){
        if(!ok[k]){out.push(moves[k]);k++;continue;}
        let j=k,L=0;
        while(j<moves.length&&ok[j]){const a=moves[j-1],b=moves[j];
          L+=b.arc?Math.abs(faoArcSweep(a,b))*Math.hypot(b.arc.i,b.arc.j):Math.hypot(b.x-a.x,b.y-a.y);j++;}
        const A=moves[k-1],B=moves[j-1];
        const hr=hRun.get(k)||{h:passage(A,B),lib:false};
        const H=Math.min(secu,Math.max(z+1,hr.h+1));
        if(L<Lmin){for(let q=k;q<j;q++)out.push(moves[q]);k=j;continue;} // glissement court : gardé
        // Une seule entrée : droite à la cote si le chemin est dégagé ; sinon remontée seulement pour un
        // long morceau inutile (10 diamètres et plus : un tour entier refait pour rien), le reste est gardé
        if(glisse){const d=Math.hypot(B.x-A.x,B.y-A.y);
          if(d<L-1e-6&&hr.lib){out.push({r:0,x:B.x,y:B.y,z:z});gain+=L-d;k=j;continue;}
          if(L<10*D){for(let q=k;q<j;q++)out.push(moves[q]);k=j;continue;}}
        gain+=L;
        out.push({r:1,x:A.x,y:A.y,z:H});
        out.push({r:1,x:B.x,y:B.y,z:H});
        const nx2=moves[j];
        if(nx2&&!nx2.r){const zd=Math.min(H,z+delta+1);if(zd<H-1e-9)out.push({r:1,x:B.x,y:B.y,z:zd});out.push({r:0,x:B.x,y:B.y,z:z});}
        k=j;
      }
      if(gain>0){moves.length=0;for(let i=0;i<out.length;i++)moves.push(out[i]);}
      done=moves.length;
      return gain;}
  };
}
// V1.5.28 (Fred, 04/12, MERLIN-45-001 : « pourquoi ne pas finir par zone ? Tu commences à un endroit,
// puis tu pars faire 2 coins, puis tu reviens au 1er endroit et ainsi de suite. C'est valable aussi pour
// "Finition de l'ébauche" ») — PETITS MORCEAUX EN ROUTE. Dans un niveau (morceaux de coupe consécutifs à
// la même cote), un petit morceau (moins de 3 diamètres de coupe : coin du brut, bout de paroi) est fait
// au passage : rattaché au point du grand parcours le plus proche (4 diamètres au plus), aller et retour
// par remontée au-dessus de la matière (hAt), puis le grand parcours reprend là où il s'était arrêté. Un
// morceau qui ne coupe rien (descente puis remontée sur place) est retiré. Les liaisons d'un morceau dont
// le prédécesseur a changé sont refaites de la même façon. hAt(x,y) = matière sous la fraise (borne haute,
// +∞ = inconnue → plan de sécurité). Rend le nouveau tableau (moves[0..i0) inchangés).
function faoPetitsEnRoute(moves,i0,D,secu,hAt){
  const n=moves.length,P=[];
  const horiz=function(a,b){return b.arc?Math.abs(faoArcSweep(a,b))*Math.hypot(b.arc.i,b.arc.j):Math.hypot(b.x-a.x,b.y-a.y);};
  // morceaux : suites de coupes entre deux suites de rapides ; lead = rapides qui précèdent
  for(let k=Math.max(1,i0);k<n;){
    if(moves[k].r){k++;continue;}
    let ls=k;while(ls>i0&&ls>0&&moves[ls-1].r)ls--;
    let e=k;const lz={};let L=0;
    let vide=true;
    while(e<n&&!moves[e].r){const a=moves[e-1],b=moves[e],l=horiz(a,b);L+=l;if(!b._vide)vide=false;delete b._vide;
      if(Math.abs(a.z-b.z)<1e-6&&!b.ent){const q=Math.round(b.z*1000);lz[q]=(lz[q]||0)+l;}e++;}
    let key=null,best=-1;for(const q in lz)if(lz[q]>best){best=lz[q];key=+q;}
    P.push({ls:ls,s:k,e:e,L:vide?0:L,key:key});k=e;}
  if(P.length<2)return moves;
  let changed=false;
  // nouvel ordre : par groupe (morceaux consécutifs à la même cote), grands morceaux dans l'ordre,
  // petits rattachés au point le plus proche d'un grand morceau du groupe ; morceaux vides retirés
  const ordre=[],att=new Map();
  for(let gi=0;gi<P.length;){
    let gj=gi;while(gj+1<P.length&&P[gj+1].key===P[gi].key)gj++;
    const G=[];for(let i=gi;i<=gj;i++){P[i].i=i;if(P[i].L<0.05){changed=true;continue;}G.push(P[i]);}
    const big=[],small=[];
    G.forEach(function(p){(p.L<3*D&&p.key!==null?small:big).push(p);});
    if(!big.length){big.push.apply(big,small);small.length=0;}
    small.forEach(function(p){const S=moves[p.s-1];let bk=-1,bd=4*D;
      big.forEach(function(b){for(let k=b.s;k<b.e;k++){const m=moves[k];if(m.ent||Math.abs(m.z-p.key/1000)>1e-6)continue;
        const d=Math.hypot(m.x-S.x,m.y-S.y);if(d<bd){bd=d;bk=k;}}});
      if(bk<0){big.push(p);return;}
      if(!att.has(bk))att.set(bk,[]);att.get(bk).push(p);changed=true;});
    big.sort(function(x,y){return x.s-y.s;});
    big.forEach(function(p){ordre.push(p);});
    gi=gj+1;}
  if(!changed)return moves;
  const out=moves.slice(0,P[0].ls);
  const link=function(to,zTo,travail){faoLienAuDessus(out,to,zTo,secu,hAt,travail);};
  let prev=-1;
  ordre.forEach(function(p){
    if(p.i===prev+1&&prev>=0||(prev<0&&p.i===0))for(let k=p.ls;k<p.s;k++)out.push(moves[k]);
    else{const S=moves[p.s-1];link(S,S.z);}
    for(let k=p.s;k<p.e;k++){out.push(moves[k]);
      const A=att.get(k);if(!A)continue;const V=moves[k];
      A.forEach(function(q){const S=moves[q.s-1];link(S,S.z);for(let t=q.s;t<q.e;t++)out.push(moves[t]);link(V,V.z,true);});}
    prev=p.i;});
  const lastP=P[P.length-1];
  if(prev===lastP.i)for(let k=lastP.e;k<n;k++)out.push(moves[k]);
  else if(lastP.e<n){const t=moves[n-1];link(t,t.z);}
  return out;
}
// V1.5.28 : liaison rapide de la fin de out jusqu'à `to` (cote zTo) — remontée juste au-dessus de la
// matière sous le trajet (hAt + 1 mm, plan de sécurité au plus ; hAt absent ou +∞ → plan de sécurité).
// travail : `to` est un point de coupe — rapide jusqu'à 1 mm au-dessus, puis avance travail
function faoLienAuDessus(out,to,zTo,secu,hAt,travail){const a=out[out.length-1];
  if(!a){out.push({r:1,x:to.x,y:to.y,z:secu});if(secu>zTo+1e-9)out.push({r:1,x:to.x,y:to.y,z:zTo});return;}
  let H=Math.max(a.z,zTo);
  if(hAt){const Ln=Math.hypot(to.x-a.x,to.y-a.y),ns=Math.max(1,Math.ceil(Ln/0.5));
    for(let t=0;t<=ns;t++){const h=hAt(a.x+(to.x-a.x)*t/ns,a.y+(to.y-a.y)*t/ns)+1;if(h>H)H=h;}}
  else H=secu;
  if(!(H<=secu))H=Math.max(secu,a.z,zTo);
  if(H>a.z+1e-9)out.push({r:1,x:a.x,y:a.y,z:H});
  if(Math.hypot(to.x-a.x,to.y-a.y)>1e-9)out.push({r:1,x:to.x,y:to.y,z:H});
  if(travail){const zr=Math.min(H,zTo+1);if(H>zr+1e-9)out.push({r:1,x:to.x,y:to.y,z:zr});
    if(zr>zTo+1e-9)out.push({r:0,x:to.x,y:to.y,z:zTo});return;}
  if(H>zTo+1e-9)out.push({r:1,x:to.x,y:to.y,z:zTo});
}
// V1.5.28 (Fred, 04/12 : « pourquoi ne pas finir par zone ? […] C'est valable aussi pour "Finition de
// l'ébauche" ») — FINITION DE L'ÉBAUCHE ZONE PAR ZONE. Morceaux de coupe (entre deux suites de rapides) ;
// un morceau ne dépend que de ceux d'avant dont les passages touchent le sien (centres à moins d'un
// diamètre + 0,5 mm, à n'importe quelle cote) : eux seuls ont enlevé de la matière sous sa fraise.
// Ordre : parmi les morceaux dont tout ce qui les précède est fait, le plus proche de la fraise — un
// endroit est fini (niveaux du dessous compris) avant de partir ailleurs, sans aller-retour vers un
// coin isolé. Liaisons refaites au-dessus de la matière (faoLienAuDessus).
function faoFinParZone(moves,D,secu,hAt){
  const n=moves.length,P=[];
  for(let k=1;k<n;){if(moves[k].r){k++;continue;}
    let ls=k;while(ls>0&&moves[ls-1].r)ls--;
    let e=k;while(e<n&&!moves[e].r)e++;
    P.push({ls:ls,s:k,e:e,av:[]});k=e;}
  const NP=P.length;
  if(NP<3||NP>4000)return moves;
  const G=D+0.5,cells=new Map();
  P.forEach(function(p,pi){const vus=new Set(),pts=[];
    for(let k=p.s-1;k<p.e;k++){const b=moves[k];
      if(k>=p.s){const a=moves[k-1],L=Math.hypot(b.x-a.x,b.y-a.y),ns=Math.max(1,Math.ceil(L/(G/2)));
        for(let t=1;t<ns;t++)pts.push([a.x+(b.x-a.x)*t/ns,a.y+(b.y-a.y)*t/ns]);}
      pts.push([b.x,b.y]);}
    pts.forEach(function(q){const ci=Math.floor(q[0]/G),cj=Math.floor(q[1]/G);
      for(let a=ci-1;a<=ci+1;a++)for(let b=cj-1;b<=cj+1;b++){const A=cells.get(a*100003+b);if(!A)continue;
        for(let r=0;r<A.length;r++){const c=A[r];if(vus.has(c[2]))continue;
          if(Math.hypot(c[0]-q[0],c[1]-q[1])<=G){vus.add(c[2]);p.av.push(c[2]);}}}});
    pts.forEach(function(q){const key=Math.floor(q[0]/G)*100003+Math.floor(q[1]/G);let A=cells.get(key);if(!A){A=[];cells.set(key,A);}A.push([q[0],q[1],pi]);});});
  const reste=new Int32Array(NP),apres=P.map(function(){return [];});
  P.forEach(function(p,pi){reste[pi]=p.av.length;p.av.forEach(function(a){apres[a].push(pi);});});
  const pret=[],ordre=[];let cur=null;
  for(let i=0;i<NP;i++)if(!reste[i])pret.push(i);
  while(pret.length){let bi=0,bd=1/0;
    for(let i=0;i<pret.length;i++){const S=moves[P[pret[i]].s-1];
      const d=cur?Math.hypot(S.x-cur.x,S.y-cur.y):pret[i];
      if(d<bd-1e-9||(Math.abs(d-bd)<=1e-9&&pret[i]<pret[bi])){bd=d;bi=i;}}
    const pi=pret[bi];pret.splice(bi,1);ordre.push(pi);cur=moves[P[pi].e-1];
    apres[pi].forEach(function(q){if(--reste[q]===0)pret.push(q);});}
  if(ordre.length!==NP)return moves;
  let pareil=true;for(let i=0;i<NP;i++)if(ordre[i]!==i){pareil=false;break;}
  if(pareil)return moves;
  const out=moves.slice(0,P[0].ls);let prev=-1;
  ordre.forEach(function(pi){const p=P[pi];
    if(pi===prev+1)for(let k=p.ls;k<p.s;k++)out.push(moves[k]);
    else{const S=moves[p.s-1];faoLienAuDessus(out,S,S.z,secu,hAt);}
    for(let k=p.s;k<p.e;k++)out.push(moves[k]);prev=pi;});
  const last=P[NP-1];
  if(prev===NP-1)for(let k=last.e;k<n;k++)out.push(moves[k]);
  else if(last.e<n){const t=moves[n-1];faoLienAuDessus(out,t,t.z,secu,hAt);}
  return out;
}
function faoArcSweep(a,b){
  const cx=a.x+b.arc.i,cy=a.y+b.arc.j;let sw=Math.atan2(b.y-cy,b.x-cx)-Math.atan2(a.y-cy,a.x-cx);
  if(b.arc.cw){while(sw>=0)sw-=2*Math.PI;}else{while(sw<=0)sw+=2*Math.PI;}return sw;
}
// V1.5.8 (Fred, 04/12, MERLIN-45-001 : « on fait pleins de passes inutiles sur l'extérieur […] on
// tourne en rond pour rien puisque la dernière va automatiquement y repasser dessus ! ») —
// FINITION DE L'ÉBAUCHE SANS REDITE : un tour de paroi (arrêt sans vidage de fond, un seul palier)
// est retiré là où un tour PLUS BAS passe au même endroit (± 0,05 mm) : la paroi y descend tout
// droit jusqu'à lui (l'ombre de la pièce est la même aux deux cotes, donc entre les deux), et ce
// tour plus bas la finit sur toute sa hauteur — si la longueur de coupe de l'outil (lc) l'atteint.
// Tour couvert presque en entier : retiré avec son entrée ; en partie (une poche qui s'ouvre sur
// l'extérieur) : seuls les morceaux couverts partent, ré-entrée par le haut (faoClipMovesPoly).
// V1.5.26 (Fred, 04/12, MERLIN-45-001 : « Il reste encore des usinages inutiles qui n'usinent
// aucune paroi. Une paroi, c'est vertical ») — PAROI = la fraise frotte la pièce par le côté
// AU-DESSUS de la cote du tour : à une hauteur de 0,1 mm à la longueur de coupe, la coupe de
// la pièce passe à moins de R + 0,05 mm du centre. Un tour posé au pied d'un chanfrein, d'un
// arrondi, d'une marche de 0,05 mm ou dans le vide ne touche rien au-dessus : il ne finit
// aucune paroi (la Finition 3D fait les pentes). Coupes indexées par cases de 1 mm.
function faoFinParoiFn(M,R,lc){
  if(!M||!M.v||!M.v.length||!(R>0))return null;
  let zMax=-1/0;for(let i=0;i<M.v.length;i++)if(M.v[i][2]>zMax)zMax=M.v[i][2];
  const tol=0.05,G=1,grids=new Map(),memo=new Map();
  const grille=function(z){const k=Math.round(z*1000);let g=grids.get(k);if(g)return g;
    const S=faoSliceZ(M,k/1000);g=new Map();
    for(let i=0;i<S.length;i++){const s=S[i];
      const i0=Math.floor(Math.min(s[0],s[2])/G),i1=Math.floor(Math.max(s[0],s[2])/G),j0=Math.floor(Math.min(s[1],s[3])/G),j1=Math.floor(Math.max(s[1],s[3])/G);
      for(let a=i0;a<=i1;a++)for(let b=j0;b<=j1;b++){const key=a*100003+b;let A=g.get(key);if(!A){A=[];g.set(key,A);}A.push(s);}}
    grids.set(k,g);return g;};
  const touche=function(g,x,y){const r=R+tol,r2=r*r,n=Math.ceil(r/G),ci=Math.floor(x/G),cj=Math.floor(y/G);
    for(let a=ci-n;a<=ci+n;a++)for(let b=cj-n;b<=cj+n;b++){const A=g.get(a*100003+b);if(!A)continue;
      for(let q=0;q<A.length;q++){const s=A[q],dx=s[2]-s[0],dy=s[3]-s[1],l2=dx*dx+dy*dy;
        let t=l2>1e-12?((x-s[0])*dx+(y-s[1])*dy)/l2:0;t=t<0?0:(t>1?1:t);
        const ex=x-s[0]-dx*t,ey=y-s[1]-dy*t;if(ex*ex+ey*ey<=r2)return true;}}
    return false;};
  const H=[0.1,0.2,0.35,0.5,0.75,1,1.5,2,2.5,3];
  return function(x,y,z){
    const key=Math.round(x*20)+','+Math.round(y*20)+','+Math.round(z*1000);
    const m=memo.get(key);if(m!==undefined)return m;
    const hMax=Math.min(isFinite(lc)?lc:1/0,zMax-z);let ok=false;
    for(let i=0;!ok;i++){const h=i<H.length?H[i]:3+(i-H.length+1);if(h>hMax+1e-9)break;
      ok=touche(grille(z+h),x,y);}
    memo.set(key,ok);return ok;};
}
// V1.5.28 : début de chaque niveau du plan dans moves — 1re coupe à la cote du niveau (après celle du
// niveau précédent), rapides et entrées qui la précèdent compris. Niveau sans coupe : début du suivant.
function faoChunksParCote(moves,chunkAt,plan){
  if(!chunkAt||!plan||!plan.length)return;
  const st=new Array(plan.length);let from=0;
  for(let li=0;li<plan.length;li++){const z=plan[li].z;let k=-1;
    for(let i=Math.max(1,from);i<moves.length;i++){const m=moves[i];if(!m.r&&!m.ent&&Math.abs(m.z-z)<1e-6&&Math.abs(moves[i-1].z-z)<1e-6){k=i;break;}}
    if(k<0){st[li]=-1;continue;}
    // remonte jusqu'à la fin de la dernière coupe précédente (exclue)
    let b=k-1;while(b>from&&(moves[b].r||moves[b].ent))b--;
    st[li]=Math.max(from,b+1);from=k;}
  let nxt=moves.length;
  for(let li=plan.length-1;li>=0;li--){if(st[li]<0)st[li]=nxt;nxt=st[li];}
  for(let li=1;li<plan.length;li++)if(st[li]<st[li-1])st[li]=st[li-1];
  chunkAt.length=0;for(let li=0;li<plan.length;li++)chunkAt.push(st[li]);
}
function faoFinSansRedite(moves,chunkAt,plan,secu,lc,air,paroi){
  const NL=plan.length;if(NL<1||!chunkAt||chunkAt.length<NL)return;
  const tol=0.05,G=1,segs=new Map();
  const lvEnd=function(li){return li+1<chunkAt.length?chunkAt[li+1]:moves.length;};
  // polyligne d'un déplacement (arcs en cordes de 0,2 mm)
  const poly=function(a,b){
    if(!b.arc)return [[a.x,a.y],[b.x,b.y]];
    const cx=a.x+b.arc.i,cy=a.y+b.arc.j,r=Math.hypot(b.arc.i,b.arc.j);
    let a0=Math.atan2(a.y-cy,a.x-cx),sw=Math.atan2(b.y-cy,b.x-cx)-a0;
    if(b.arc.cw){while(sw>=0)sw-=2*Math.PI;}else{while(sw<=0)sw+=2*Math.PI;}
    const n=Math.max(2,Math.ceil(Math.abs(sw)*r/0.2)),P=[];
    for(let s=0;s<=n;s++){const t=a0+sw*s/n;P.push([cx+r*Math.cos(t),cy+r*Math.sin(t)]);}
    P[n]=[b.x,b.y];return P;};
  // segments de contour GARDÉS (coupes à la cote du niveau, hors entrées), rangés par case — un tour
  // n'est retiré que sur la foi d'un tour plus bas qui reste (niveaux traités du bas vers le haut)
  const ranger=function(L,z){
    for(let k=1;k<L.length;k++){const a=L[k-1],b=L[k];
      if(b.r||b.ent||Math.abs(a.z-z)>1e-6||Math.abs(b.z-z)>1e-6)continue;
      const P=poly(a,b);
      for(let s=1;s<P.length;s++){const S=[P[s-1][0],P[s-1][1],P[s][0],P[s][1],z];
        const i0=Math.floor((Math.min(S[0],S[2])-tol)/G),i1=Math.floor((Math.max(S[0],S[2])+tol)/G),
          j0=Math.floor((Math.min(S[1],S[3])-tol)/G),j1=Math.floor((Math.max(S[1],S[3])+tol)/G);
        for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const key=i*100003+j;let A=segs.get(key);if(!A){A=[];segs.set(key,A);}A.push(S);}}}};
  // point couvert par un tour plus bas gardé, à portée de la longueur de coupe
  // V1.6.8 : la fraise du tour plus bas doit monter jusqu'au HAUT de la bande du niveau (zh = L.top),
  // pas seulement jusqu'à sa cote — sinon la bande entre la cote et son haut n'était finie par personne
  const couvert=function(x,y,z,zh){const A=segs.get(Math.floor(x/G)*100003+Math.floor(y/G));if(!A)return false;
    for(let q=0;q<A.length;q++){const S=A[q];if(!(S[4]<z-1e-3&&zh-S[4]<=lc+1e-6))continue;
      const dx=S[2]-S[0],dy=S[3]-S[1],l2=dx*dx+dy*dy;let t=l2>1e-12?((x-S[0])*dx+(y-S[1])*dy)/l2:0;t=t<0?0:(t>1?1:t);
      const ex=x-S[0]-dx*t,ey=y-S[1]-dy*t;if(ex*ex+ey*ey<=tol*tol)return true;}
    return false;};
  const parNiv=[];
  for(let li=NL-1;li>=0;li--){
    const L=plan[li],s0=chunkAt[li],s1=lvEnd(li),o2=[];parNiv[li]=o2;
    // le point qui précède le niveau (départ de ses rapides) est rangé avec lui pour les segments
    if(!L.fin||L.fond||(L.pal&&!paroi)){for(let k=s0;k<s1;k++)o2.push(moves[k]);ranger(s0>0?[moves[s0-1]].concat(o2):o2,L.z);continue;}
    // V1.5.26 : inutile = déjà fait par un tour plus bas (pas pour un palier) ou aucune paroi au-dessus
    const zhL=(isFinite(+L.top)&&+L.top>L.z)?+L.top:L.z;
    const inutile=function(x,y){return (!L.pal&&couvert(x,y,L.z,zhL))||(!!paroi&&!paroi(x,y,L.z));};
    let k=s0;
    while(k<s1){
      if(moves[k].r||k===0){o2.push(moves[k]);k++;continue;}
      let e=k;while(e<s1&&!moves[e].r)e++;
      // tour [k,e) : longueur de contour et part couverte (pas de 0,25 mm)
      let lt=0,lcv=0;
      for(let q=k;q<e;q++){const a=moves[q-1],b=moves[q];if(b.ent||Math.abs(b.z-L.z)>1e-6||Math.abs(a.z-L.z)>1e-6)continue;
        const P=poly(a,b);
        for(let s=1;s<P.length;s++){const l=Math.hypot(P[s][0]-P[s-1][0],P[s][1]-P[s-1][1]),n=Math.max(1,Math.ceil(l/0.25));
          for(let t=0;t<n;t++){const f=(t+0.5)/n;lt+=l/n;if(inutile(P[s-1][0]+(P[s][0]-P[s-1][0])*f,P[s-1][1]+(P[s][1]-P[s-1][1])*f))lcv+=l/n;}}}
      if(lt>0&&lcv>=0.97*lt){                            // tout couvert : tour retiré
        const a=moves[k-1],n=moves[e];                   // jamais de rapide en biais à la cote : remontée sur place
        if(n&&n.r&&n.z>a.z+1e-9)o2.push({r:1,x:a.x,y:a.y,z:n.z});
        k=e;continue;}
      if(lcv<1){for(let q=k;q<e;q++)o2.push(moves[q]);k=e;continue;} // rien (ou presque) : gardé
      const nm=faoClipMovesPoly([moves[k-1]].concat(moves.slice(k,e)),null,0,secu,0.25,
        function(x,y,z,m){return !!(m&&m.ent)||!(Math.abs(z-L.z)<1e-6&&inutile(x,y));});
      // ré-entrées (rapide jusqu'à la cote contre la paroi) : entrée en quart de cercle depuis le côté
      // dégagé — celui de l'entrée d'origine du tour —, descente en avance comme les autres entrées
      let side=0,re=1;
      for(let q=k;q<e;q++){const b=moves[q],a=moves[q-1],c=moves[q+1];
        if(b.ent&&b.arc&&c&&!c.r){const cx=a.x+b.arc.i,cy=a.y+b.arc.j,tx=c.x-b.x,ty=c.y-b.y;
          side=Math.sign(tx*(cy-b.y)-ty*(cx-b.x));re=Math.hypot(b.arc.i,b.arc.j)||1;break;}}
      for(let q=1;q<nm.length;q++){const m=nm[q],p=nm[q-1],n=nm[q+1];
        if(m.r&&p.r&&n&&!n.r&&Math.abs(m.x-p.x)<1e-9&&Math.abs(m.y-p.y)<1e-9&&m.z<p.z-1e-9){
          const tl=Math.hypot(n.x-m.x,n.y-m.y);
          if(side&&tl>1e-6){const tx=(n.x-m.x)/tl,ty=(n.y-m.y)/tl,nx=side>0?-ty:ty,ny=side>0?tx:-tx,
              sx=m.x+re*(nx-tx),sy=m.y+re*(ny-ty);
            if(!air||air(sx,sy)<=m.z+0.3){
              const q0=o2[o2.length-1];if(q0&&q0.r){q0.x=sx;q0.y=sy;}
              o2.push({r:0,ent:1,x:sx,y:sy,z:m.z});
              o2.push({r:0,ent:1,x:m.x,y:m.y,z:m.z,arc:{i:re*tx,j:re*ty,cw:side<0}});
              continue;}}
          o2.push({r:0,ent:1,x:m.x,y:m.y,z:m.z});continue;} // repli : descente en avance
        o2.push(m);}
      k=e;
    }
    ranger(s0>0?[moves[s0-1]].concat(o2):o2,L.z);
  }
  const out=[];
  for(let k=0;k<chunkAt[0];k++)out.push(moves[k]);
  for(let li=0;li<NL;li++)for(let k=0;k<parNiv[li].length;k++)out.push(parNiv[li][k]);
  for(let k=lvEnd(NL-1);k<moves.length;k++)out.push(moves[k]);
  // rapides inutiles : descente puis remontée sur place (tour retiré) ; points en double
  const res=[];
  for(let k=0;k<out.length;k++){const m=out[k],p=res[res.length-1],n=out[k+1];
    if(p&&m.r&&!m.arc&&Math.abs(m.x-p.x)<1e-9&&Math.abs(m.y-p.y)<1e-9&&Math.abs(m.z-p.z)<1e-9)continue;
    if(p&&m.r&&n&&n.r&&p.r&&Math.abs(m.x-p.x)<1e-9&&Math.abs(m.y-p.y)<1e-9&&Math.abs(n.x-m.x)<1e-9&&Math.abs(n.y-m.y)<1e-9&&m.z<p.z&&m.z<n.z)continue;
    res.push(m);}
  if(res.length!==moves.length||res.some(function(m,i){return m!==moves[i];})){moves.length=0;for(let i=0;i<res.length;i++)moves.push(res[i]);}
}
// 2026-10-22-001 : ORDRE PAR RÉGION. Le parcours (niveaux du haut vers le bas)
// est coupé en BLOCS aux liaisons qui remontent (suites de rapides avec une
// montée). Empreinte d'un bloc = cases (2 mm) balayées par l'outil (+1 mm).
// Deux blocs qui partagent une case dépendent l'un de l'autre (l'un enlève la
// matière au-dessus de l'autre) ; deux régions sans case commune sont
// indépendantes. RÈGLE : on prend les blocs du niveau le plus haut restant ;
// dès que les blocs restants se séparent en régions disjointes, on finit
// chaque région jusqu'en bas (même règle, récursive) avant la suivante —
// dans l'ordre de première apparition. L'ordre des niveaux est conservé dans
// chaque région. Liaisons : l'originale si elle suit le même bloc qu'avant et
// reste au-dessus de la matière restante (carte 1 mm abaissée bloc par bloc,
// dans le NOUVEL ordre) ; sinon remontée verticale, rapide droit à 2 mm
// au-dessus de la matière restante sous l'outil (plafonné au plan de
// sécurité), descente au point d'entrée d'origine.
function faoRegionOrder(moves,chunkAt,D,secu,topInit,rcut,BB,zoneAt){
  const n=moves.length;
  if(n<4||!chunkAt||chunkAt.length<2)return moves;
  const isTr=new Uint8Array(n);isTr[0]=1;
  for(let i=1;i<n;){
    if(!moves[i].r){i++;continue;}
    let j=i,up=false;
    while(j<n&&moves[j].r){if(moves[j].z>moves[j-1].z+1e-9)up=true;j++;}
    if(up)for(let k=i;k<j;k++)isTr[k]=1;
    i=j;
  }
  // V0.99.72 (constat de Fred, STEP.conceptcad : 5 poches usinées niveau par
  // niveau, « usiner par zone ») : une coupe qui SORT de la zone (cadre dont
  // seuls les sommets sont dans la zone, retirée ensuite par faoZoneCuts)
  // reliait les poches en une seule région. Elle sépare désormais les blocs :
  // franchement dehors = un point d'échantillon et ses 4 voisins à 0,2 mm.
  if(typeof zoneAt==='function'){
    const out=function(x,y){const e=0.2;return !zoneAt(x,y)&&!zoneAt(x+e,y)&&!zoneAt(x-e,y)&&!zoneAt(x,y+e)&&!zoneAt(x,y-e);};
    for(let k=1;k<n;k++){
      if(moves[k].r||isTr[k])continue;
      const a=moves[k-1],b=moves[k],L=Math.hypot(b.x-a.x,b.y-a.y);
      if(L<2)continue;
      const ns=Math.ceil(L/2);
      for(let t=1;t<ns;t++){if(out(a.x+(b.x-a.x)*t/ns,a.y+(b.y-a.y)*t/ns)){isTr[k]=1;break;}}
    }
  }
  const blocks=[];
  for(let i=0;i<n;){
    if(isTr[i]){i++;continue;}
    let j=i;while(j<n&&!isTr[j])j++;
    let ts=i;while(ts>0&&isTr[ts-1])ts--;
    blocks.push({s:i,e:j,ts:ts});i=j;
  }
  const nbk=blocks.length;
  if(nbk<3)return moves;
  let ci=0;
  for(const b of blocks){while(ci+1<chunkAt.length&&chunkAt[ci+1]<=b.s)ci++;b.c=ci;}
  // empreintes -> graphe des blocs (voisins consécutifs par case : suffisant,
  // les sous-ensembles explorés sont des suffixes de niveaux d'une région)
  const g=2,rr=D/2+1,nr=Math.ceil(rr/g)+1;
  const x0=BB.x0-D-4,y0=BB.y0-D-4,nx=Math.ceil((BB.x1-BB.x0+2*D+8)/g)+1,ny=Math.ceil((BB.y1-BB.y0+2*D+8)/g)+1;
  const last=new Int32Array(nx*ny).fill(-1);
  const adj=blocks.map(function(){return new Set();});
  const disc=[];for(let dj=-nr;dj<=nr;dj++)for(let di=-nr;di<=nr;di++)if((di*di+dj*dj)*g*g<=(rr+g*0.71)*(rr+g*0.71))disc.push([di,dj]);
  for(let bi=0;bi<nbk;bi++){const b=blocks[bi];const line=new Set();
    const mark=function(x,y){const i=Math.round((x-x0)/g),j=Math.round((y-y0)/g);if(i>=0&&j>=0&&i<nx&&j<ny)line.add(j*nx+i);};
    for(let k=b.s;k<b.e;k++){const a=moves[k-1],q=moves[k];const L=Math.hypot(q.x-a.x,q.y-a.y),ns=Math.max(1,Math.ceil(L/g));
      for(let t=0;t<=ns;t++)mark(a.x+(q.x-a.x)*t/ns,a.y+(q.y-a.y)*t/ns);}
    const fp=new Set();
    line.forEach(function(c){const i=c%nx,j=(c-i)/nx;for(const d of disc){const ii=i+d[0],jj=j+d[1];if(ii>=0&&jj>=0&&ii<nx&&jj<ny)fp.add(jj*nx+ii);}});
    fp.forEach(function(c){const p=last[c];if(p>=0&&p!==bi){adj[p].add(bi);adj[bi].add(p);}last[c]=bi;});
  }
  // ordre récursif (pile : régions dans l'ordre de première apparition)
  const order=[];const inS=new Uint8Array(nbk);
  const comps=function(S){S.forEach(function(b){inS[b]=1;});const seen=new Uint8Array(nbk);const out=[];
    for(const b0 of S){if(seen[b0])continue;const C=[];const st=[b0];seen[b0]=1;
      while(st.length){const b=st.pop();C.push(b);adj[b].forEach(function(q){if(inS[q]&&!seen[q]){seen[q]=1;st.push(q);}});}
      C.sort(function(a,b){return a-b;});out.push(C);}
    S.forEach(function(b){inS[b]=0;});return out;};
  const stack=[[]];for(let b=0;b<nbk;b++)stack[0].push(b);
  while(stack.length){const S=stack.pop();if(!S.length)continue;
    const C=comps(S);
    if(C.length>1){for(let k=C.length-1;k>=0;k--)stack.push(C[k]);continue;}
    const c0=blocks[S[0]].c;const tail=[];
    for(const b of S){if(blocks[b].c===c0)order.push(b);else tail.push(b);}
    if(tail.length)stack.push(tail);
  }
  let same=true;for(let k=0;k<nbk;k++)if(order[k]!==k){same=false;break;}
  if(same)return moves;
  // carte de la matière restante (1 mm), abaissée dans le nouvel ordre
  const h=1,rb=D/2+0.5,nh=Math.ceil(rb/h);
  const hx0=BB.x0-D-2,hy0=BB.y0-D-2,hnx=Math.ceil((BB.x1-BB.x0+2*D+4)/h)+1,hny=Math.ceil((BB.y1-BB.y0+2*D+4)/h)+1;
  const top=new Float32Array(hnx*hny);
  for(let j=0;j<hny;j++)for(let i=0;i<hnx;i++)top[j*hnx+i]=topInit(hx0+i*h,hy0+j*h);
  const nc=Math.ceil(rcut/h);
  const carve=function(a,b){const L=Math.hypot(b.x-a.x,b.y-a.y),ns=Math.max(1,Math.ceil(L/h)),z=Math.max(a.z,b.z);
    for(let s=0;s<=ns;s++){const x=a.x+(b.x-a.x)*s/ns,y=a.y+(b.y-a.y)*s/ns,ci=Math.round((x-hx0)/h),cj=Math.round((y-hy0)/h);
      for(let dj=-nc;dj<=nc;dj++)for(let di=-nc;di<=nc;di++){if((di*di+dj*dj)*h*h>rcut*rcut)continue;
        const ii=ci+di,jj=cj+dj;if(ii<0||jj<0||ii>=hnx||jj>=hny)continue;const q=jj*hnx+ii;if(z<top[q])top[q]=z;}}};
  const topAt=function(x,y){let m=-1/0;const ci=Math.round((x-hx0)/h),cj=Math.round((y-hy0)/h);
    for(let dj=-nh;dj<=nh;dj++)for(let di=-nh;di<=nh;di++){if((di*di+dj*dj)*h*h>rb*rb)continue;
      const ii=ci+di,jj=cj+dj;if(ii<0||jj<0||ii>=hnx||jj>=hny)continue;const v=top[jj*hnx+ii];if(v>m)m=v;}
    return m;};
  const lineTop=function(a,b){const L=Math.hypot(b.x-a.x,b.y-a.y),ns=Math.max(1,Math.ceil(L/h));let m=-1/0;
    for(let s=0;s<=ns;s++){const v=topAt(a.x+(b.x-a.x)*s/ns,a.y+(b.y-a.y)*s/ns);if(v>m)m=v;}return m;};
  const segOK=function(a,b){const L=Math.hypot(b.x-a.x,b.y-a.y),ns=Math.max(1,Math.ceil(L/h));
    for(let s=0;s<=ns;s++){const t=s/ns;if(topAt(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t)>a.z+(b.z-a.z)*t-0.5)return false;}return true;};
  const out=[];for(let k=0;k<blocks[0].ts;k++)out.push(moves[k]);
  if(!out.length)out.push(moves[0]);
  let prev=-1;
  for(const bi of order){const b=blocks[bi];const cur=out[out.length-1];
    let keep=(bi===prev+1);
    if(keep&&bi>0)for(let k=b.ts;k<b.s;k++)if(!segOK(moves[k-1],moves[k])){keep=false;break;}
    if(keep){for(let k=(bi===0?Math.max(1,out.length):b.ts);k<b.s;k++)out.push(moves[k]);}
    else{const P=moves[b.s-1];
      let H=Math.max(cur.z,P.z,lineTop(cur,P)+2);if(H>secu)H=Math.max(secu,cur.z,P.z);
      if(H>cur.z+1e-9)out.push({r:1,x:cur.x,y:cur.y,z:H});
      if(Math.hypot(P.x-cur.x,P.y-cur.y)>1e-9)out.push({r:1,x:P.x,y:P.y,z:H});
      if(H>P.z+1e-9)out.push(Object.assign({},P,{r:1}));}
    for(let k=b.s;k<b.e;k++){out.push(moves[k]);if(!moves[k].r&&!moves[k-1].r)carve(moves[k-1],moves[k]);}
    prev=bi;
  }
  if(order[nbk-1]===nbk-1)for(let k=blocks[nbk-1].e;k<n;k++)out.push(moves[k]);
  else{const lm=out[out.length-1],zEnd=moves[n-1].z;if(lm.z<zEnd-1e-9)out.push({r:1,x:lm.x,y:lm.y,z:zEnd});}
  return out;
}
function faoGenRough3D(mesh,box,ztop,zbot,o){
  // Appel SYNCHRONE (identique à l'ancienne fonction) : draine le générateur
  // jusqu'au bout. Le flux progressif 005 passe par faoGenRough3DIt via
  // faoOpMovesIt (yield*).
  const it=faoGenRough3DIt(mesh,box,ztop,zbot,o);
  let r; while(!(r=it.next()).done){}
  return r.value;
}
function faoTrochSlot(moves,xa,xb,y,z,D,aeA,yMin,yMax){
  // Trochoïde en VRAIS arcs G2/G3 le long d'un goulet : chaque boucle = 4
  // quarts à 90° (< 180°, IJK incrémental, centre = départ + IJK comme les CN),
  // émis CCW (G3). Engagement d'un seul côté, pas d'arrêt en fond de
  // rainure. Reste dans [xa,xb], Z constant. L'excursion en Y (±Rt) est
  // clampée à la bande balayée (lignes extrêmes ± aeA/2 : au-delà, on ne sait
  // pas que c'est du vide) ; sans place pour un rayon ≥ 0.5 : passe droite.
  const W=xb-xa;
  if(!(W>0.5))return;
  const Y=Math.round(y*1000)/1000;
  const edge=(isFinite(yMin)&&isFinite(yMax))
    ?Math.max(0,Math.min(y-yMin,yMax-y)+Math.max(0.5,isFinite(+aeA)&&+aeA>0?+aeA:2)*0.5)
    :1/0;
  const Rt0=Math.min(D*0.3,aeA*1.5,W/2-0.2,edge);
  if(!(Rt0>=0.5)){
    moves.push({r:0,x:Math.round(xa*1000)/1000,y:Y,z:z});
    moves.push({r:0,x:Math.round(xb*1000)/1000,y:Y,z:z});
    return;
  }
  const Rt=Math.round(Rt0*1000)/1000;
  const pitch=Math.max(0.5,Math.min(aeA,D*0.2));
  moves.push({r:0,x:Math.round((xa+Rt)*1000)/1000,y:Y,z:z});
  let cx=xa+Rt, guard=0;
  while(cx<xb-Rt-1e-9&&guard++<10000){
    const X=Math.round(cx*1000)/1000;
    const xE=Math.round((cx+Rt)*1000)/1000, xW=Math.round((cx-Rt)*1000)/1000;
    const yN=Math.round((y+Rt)*1000)/1000, yS=Math.round((y-Rt)*1000)/1000;
    // E -> N -> W -> S -> E autour de (X,Y), CCW : i,j = centre - départ.
    moves.push({r:0,x:X,y:yN,z:z,arc:{i:Math.round((X-xE)*1000)/1000,j:0,cw:false,troch:true}});
    moves.push({r:0,x:xW,y:Y,z:z,arc:{i:0,j:Math.round((Y-yN)*1000)/1000,cw:false,troch:true}});
    moves.push({r:0,x:X,y:yS,z:z,arc:{i:Math.round((X-xW)*1000)/1000,j:0,cw:false,troch:true}});
    moves.push({r:0,x:xE,y:Y,z:z,arc:{i:0,j:Math.round((Y-yS)*1000)/1000,cw:false,troch:true}});
    cx+=pitch;
  }
  moves.push({r:0,x:Math.round(xb*1000)/1000,y:Y,z:z});
}
// Z vertex triés/dédups/cap 160, mémoïsés par maillage (2026-10-13-002) —
// extrait de faoShadowPlanes : le tri + dédups du maillage (O(N log N)) était
// refait À CHAQUE appel (~1 s de cumul sur 387 appels × 19k vertex).
const faoZvCache=new WeakMap();
function faoZvOf(mesh){
  let zv=faoZvCache.get(mesh);
  if(zv!==undefined)return zv;
  zv=null;
  try{
    const zs=[];
    for(let k=0;k<mesh.v.length;k++){ const q=mesh.v[k][2]; if(isFinite(q))zs.push(q); }
    zs.sort(function(a,b){return a-b;});
    zv=[];
    for(let k=0;k<zs.length;k++)if(!zv.length||zs[k]-zv[zv.length-1]>1e-6)zv.push(zs[k]);
    if(zv.length>160){
      const thin=[zv[0]], st=(zv.length-1)/159;
      for(let k=1;k<159;k++)thin.push(zv[Math.round(k*st)]);
      thin.push(zv[zv.length-1]); zv=thin;
    }
  }catch(e){ zv=null; }
  faoZvCache.set(mesh,zv);
  return zv;
}
function faoShadowPlanes(mesh,z,zt){
  // Plans Z où lire l'ombre : les Z vertex du maillage entre z et zt
  // (dédup 1 µm, cap 160 avec sous-échantillonnage régulier en repli).
  // EXACTITUDE : tout voile horizontal, si fin soit-il, a ses faces haute et
  // basse à des Z vertex — aucun ne peut se cacher entre deux plans
  // (les croisements variant linéairement, l'union des emprises est atteinte
  // aux plans vertex). Sans vertex : grille historique au pas ≤ 2 mm.
  const pls=[Math.round(z*1000)/1000];
  const zv=faoZvOf(mesh);
  if(zv&&zv.length){
    zv.forEach(function(zz){
      if(zz>z+1e-9&&zz<=zt+1e-9)pls.push(Math.round(zz*1000)/1000);
    });
  }else{
    const H=Math.max(0,zt-z), n=Math.max(1,Math.ceil(H/2));
    for(let k=1;k<=n;k++)pls.push(Math.round((z+H*k/n)*1000)/1000);
  }
  const seen={}, out=[];
  pls.forEach(function(zz){ const k=String(zz); if(!seen[k]){seen[k]=1;out.push(zz);} });
  return out;
}
function faoShadowIntervals(mesh,B,y,z,zt,r,aeA,planes){
  // `planes` optionnel : plans pré-calculés du niveau (partagés avec
  // l'hélice) ; sinon calcul local via faoShadowPlanes.
  // Vide à z avec BRUT RESTANT : l'outil vertical n'atteint que ce qui est
  // libre depuis le dessus — union des sections aux plans vertex entre z et
  // zt (faoShadowPlanes : aucun voile fin manqué), dilatées de r, puis
  // complément dans le brut. Les porte-à-faux sont exclus : jamais de plongée
  // sous un surplomb. Matière lue sur 3 lignes (y±aeA) : une ligne pile sur
  // une arête (epsilon scanline) verrait un vide plein large et fraiserait le
  // flanc — les voisines rattrapent le bord. Vide sur les 3 : distance à
  // l'emprise du niveau (voir plus bas).
  // L'outil peut sortir d'un rayon du brut en X : la marge/congé périphérique
  // doit être usiné (centre toléré jusqu'à B.x0-r / B.x1+r, disque tangent
  // au mur — cf. facedep=r+sortie côté facing).
  const lo=B.x0-r, hi=B.x1+r;
  const out=[];
  if(!(hi-lo>0.2))return out;
  const stepY=Math.max(0.5,isFinite(+aeA)&&+aeA>0?+aeA:2);
  const forb=[];
  let hasMat=false; // matière sur un plan/section du niveau (quel que soit y)
  let yLo=1/0, yHi=-1/0; // emprise Y de la matière entre z et zt
  let pls=null;
  const near=[]; // segs (tous plans) à portée du disque en Y : vérification
  // perpendiculaire des bouts d'intervalle (retour 6/10).
  if(Array.isArray(planes)&&planes.length){
    const seen={}, tmp=[];
    planes.forEach(function(zz){
      if(zz>=z-1e-9&&zz<=zt+1e-9){
        const q=Math.round(zz*1000)/1000, k=String(q);
        if(!seen[k]){seen[k]=1;tmp.push(q);}
      }
    });
    pls=tmp.length?tmp:faoShadowPlanes(mesh,z,zt);
  }else pls=faoShadowPlanes(mesh,z,zt);
  pls.forEach(function(zz){
    const segs=faoSliceZCached(mesh,zz);
    if(segs.length)hasMat=true;
    for(let i=0;i<segs.length;i++){
      const s=segs[i];
      if(s[1]<yLo)yLo=s[1];
      if(s[1]>yHi)yHi=s[1];
      if(s[3]<yLo)yLo=s[3];
      if(s[3]>yHi)yHi=s[3];
      if(Math.max(s[1],s[3])>=y-r-1&&Math.min(s[1],s[3])<=y+r+1)near.push(s);
    }
    [y-stepY,y,y+stepY].forEach(function(yy){
      faoScanIntervals(segs,yy).forEach(function(iv){
        const a=Math.max(lo,iv[0]-r), b=Math.min(hi,iv[1]+r);
        if(b-a>-1e-9)forb.push([a,b]);
      });
    });
  });
  if(!forb.length){
    // Ligne qui ne voit rien sur les 3 lectures :
    //  - niveau vide (brut au-dessus de la pièce) : surfaçage pleine largeur ;
    //  - matière à >= r en Y (hors emprise + outil tangent au mur) : colonne
    //    dégagée sur toute la largeur — on vide la marge/le congé, même si la
    //    ligne ne lit de la matière sur aucun plan (c'était la manchette
    //    laissée par l'ancien complément borné à la boîte) ;
    //  - sinon (matière proche non vue : arête pile sur une lecture) :
    //    conservatif, rien — jamais de plongée sous un relief.
    if(!hasMat)return [{a:lo,b:hi,wl:false,wr:false}];
    const d=y<yLo?yLo-y:(y>yHi?y-yHi:0);
    if(d>=r-1e-9)return [{a:lo,b:hi,wl:false,wr:false}];
    return out;
  }
  forb.sort(function(p,q){return p[0]-q[0];});
  const mg=[forb[0].slice()];
  for(let k=1;k<forb.length;k++){
    const last=mg[mg.length-1];
    if(forb[k][0]<=last[1]+1e-9)last[1]=Math.max(last[1],forb[k][1]);
    else mg.push(forb[k].slice());
  }
  let cur=lo;
  mg.forEach(function(f){
    if(f[0]-cur>0.2)out.push({a:cur,b:f[0],wl:cur>lo+1e-9,wr:true});
    if(f[1]>cur)cur=f[1];
  });
  if(hi-cur>0.2)out.push({a:cur,b:hi,wl:cur>lo+1e-9,wr:false});
  // Retour 6/10 — abouts à la DISTANCE PERPENDICULAIRE (laisse 0,5 partout) :
  // l'offset en X (iv±r) donne r·cosθ sur un mur incliné en plan (gouge du
  // −0,14 mesuré) et l'union des 3 lectures y±aeA recule les bouts de
  // aeA·tanθ (1ʳᵉ passe décalée, paliers, faces non usinées). On rapproche /
  // écarte chaque bout jusqu'à dist((x,y),segs)=r (bissection ±1e-3) ; bords
  // de boîte lo/hi intacts (marge/congé périphérique borné par la boîte),
  // puis fusion si deux bouts sont passés à travers un bloc devenu libre.
  if(near.length&&out.length){
    const dAt=function(px){
      let m=1/0;
      for(let i=0;i<near.length;i++){
        const s=near[i],dx=s[2]-s[0],dy=s[3]-s[1],L2=dx*dx+dy*dy;
        let t=L2>0?((px-s[0])*dx+(y-s[1])*dy)/L2:0;
        if(t<0)t=0;else if(t>1)t=1;
        const ex=s[0]+t*dx-px,ey=s[1]+t*dy-y,d2=ex*ex+ey*ey;
        if(d2<m)m=d2;
      }
      return Math.sqrt(m);
    };
    const EPS=1e-3;
    const adj=function(x,dir){ // dir=-1 : bout gauche (extérieur = x croît vers le bas) ; +1 : droit
      if(x<=lo+1e-9||x>=hi-1e-9)return x;
      const d=dAt(x);
      if(Math.abs(d-r)<=EPS)return x;
      let i,safe,unsafe;
      if(d>r){
        // Trop reculé (union y±aeA) : s'approcher jusqu'à dist = r.
        safe=x;unsafe=null;
        for(i=1;i<=64;i*=2){
          const px=x+dir*i,dd=dAt(px);
          if(dd<r-EPS){unsafe=px;break;}
          safe=px;
          if(px<=lo+1e-9||px>=hi-1e-9){unsafe=px;break;}
        }
        if(unsafe===null)return safe;
        for(i=0;i<14;i++){const m=(safe+unsafe)/2;if(dAt(m)>=r-EPS)safe=m;else unsafe=m;}
        return safe;
      }
      // Trop près (dilatation horizontale sur mur incliné) : reculer vers
      // l'intérieur de l'intervalle jusqu'à dist = r.
      unsafe=x;safe=null;
      for(i=1;i<=64;i*=2){
        const px=x-dir*i,dd=dAt(px);
        if(dd>=r-EPS){safe=px;break;}
        if(px<=lo+1e-9||px>=hi-1e-9)break;
        unsafe=px;
      }
      if(safe===null)return x;
      for(i=0;i<14;i++){const m=(safe+unsafe)/2;if(dAt(m)>=r-EPS)safe=m;else unsafe=m;}
      return safe;
    };
    for(let k=0;k<out.length;k++){
      // Clamp [lo,hi] : une bissection qui ne trouve jamais dist < r (marge
      // sans matière) ne doit pas sortir de la boîte±r.
      out[k].a=Math.max(lo,adj(out[k].a,-1));
      out[k].b=Math.min(hi,adj(out[k].b,1));
    }
    out.sort(function(p,q){return p.a-q.a;});
    const mg2=[out[0]];
    for(let k=1;k<out.length;k++){
      const last=mg2[mg2.length-1];
      if(out[k].a<last.b-1e-9)last.b=Math.max(last.b,out[k].b);
      else mg2.push(out[k]);
    }
    out.length=0;
    mg2.forEach(function(iv){if(iv.b-iv.a>0.2)out.push(iv);});
  }
  return out;
}
/* Buckets X par tableau de segments (2026-10-09-004) : faoSliceZCached
   retourne le MÊME tableau — les deux tests de faoYCands ne dépendent
   que de x : croisement vertical ⟸ cellule(x) ; hit perpendiculaire
   (dd<r ⇒ point le plus proche dans l'AABB x ∩ [x±r]) ⟸ cellules
   [x±r]. Sur-ensemble exact ; les candidats sont rejoués dans l'ordre
   d'index d'origine (ordre, ties et hit identiques). */
const fxbCache=(typeof WeakMap!=='undefined')?new WeakMap():null;
const fxbC=4, fxbMax=64; // cellules mm ; > 256 mm d'AABB → liste permanente
function fxbIdx(segs){
  if(!fxbCache)return null;
  let g=fxbCache.get(segs);
  if(g)return g;
  g={bk:new Map(),ov:[],st:new Int32Array(segs.length),stp:0};
  for(let i=0;i<segs.length;i++){
    const s=segs[i];
    const ix0=Math.floor(Math.min(s[0],s[2])/fxbC),ix1=Math.floor(Math.max(s[0],s[2])/fxbC);
    if(ix1-ix0+1>fxbMax){g.ov.push(i);continue;}
    for(let ix=ix0;ix<=ix1;ix++){
      let a=g.bk.get(ix); if(!a){a=[];g.bk.set(ix,a);}
      a.push(i);
    }
  }
  fxbCache.set(segs,g);
  return g;
}
function faoXBCand(segs,x,r){
  const g=fxbIdx(segs);
  if(!g){ // repli sans WeakMap : tous les index, ordre croissant (identique)
    const out=new Array(segs.length);
    for(let i=0;i<segs.length;i++)out[i]=i;
    return out;
  }
  const st=++g.stp;
  const out=[];
  const r0=Math.floor((x-r)/fxbC),r1=Math.floor((x+r)/fxbC);
  for(let ix=r0;ix<=r1;ix++){
    const a=g.bk.get(ix); if(!a)continue;
    for(let t=0;t<a.length;t++){const i=a[t];
      if(g.st[i]!==st){g.st[i]=st;out.push(i);}}
  }
  for(let t=0;t<g.ov.length;t++){const i=g.ov[t];
    if(g.st[i]!==st){g.st[i]=st;out.push(i);}}
  out.sort(function(a,b){return a-b;});
  return out;
}
function faoYCands(mesh,planes,z,zt,y,r,ivs){
  // Y sûrs les plus proches d'abord pour une ligne dont le disque
  // [y-r,y+r] traverserait une paroi en Y sur ses intervalles ; [] = aucun
  // croisement. Lecture verticale exacte : croisements X des segs de la
  // section à chaque plan vertex du niveau (mêmes plans que l'ombre) aux
  // échantillons x de chaque intervalle, appariés 0-1, 2-3 (even-odd).
  // Règle : recouvrement > 1 µm — la tangence (y+r==v0 ou y-r==v1, ulps
  // compris) reste admise : lignes de marge d>=r et disques tangents.
  // Candidats par arête traversée [v0,v1] : v0-r (dessous), v1+r (dessus).
  const pls=[], seen={};
  for(let i=0;i<planes.length;i++){
    const zz=planes[i];
    if(zz>=z-1e-9&&zz<=zt+1e-9){
      const q=Math.round(zz*1000)/1000,k=String(q);
      if(!seen[k]){seen[k]=1;pls.push(q);}
    }
  }
  if(!pls.length)return [];
  const cross=[];
  for(let i=0;i<ivs.length;i++){
    const a=ivs[i].a,b=ivs[i].b,w=b-a;
    if(!(w>0.05))continue;
    const d=Math.min(1,w/8);
    const xs=[a+d,(a+b)/2,b-d];
    for(let si=0;si<xs.length;si++){
      const x=xs[si];
      for(let pi=0;pi<pls.length;pi++){
        const segs=faoSliceZCached(mesh,pls[pi]);
        const ys=[];
        let hit=null; // seg le plus proche si distance perpendiculaire < r
        const cand=faoXBCand(segs,x,r); // 2026-10-09-004 : cellules X utiles
        for(let ci=0;ci<cand.length;ci++){
          const s=segs[cand[ci]];
          if((s[0]<x&&x<s[2])||(s[2]<x&&x<s[0])){
            const t=(x-s[0])/(s[2]-s[0]);
            ys.push(s[1]+t*(s[3]-s[1]));
          }
          if(Math.max(s[1],s[3])<y-r-1||Math.min(s[1],s[3])>y+r+1)continue;
          const dx=s[2]-s[0],dy=s[3]-s[1],L2=dx*dx+dy*dy;
          let t=L2>0?((x-s[0])*dx+(y-s[1])*dy)/L2:0;
          if(t<0)t=0;else if(t>1)t=1;
          const ex=s[0]+t*dx-x,ey=s[1]+t*dy-y;
          const dd=Math.sqrt(ex*ex+ey*ey);
          if(dd<r-1e-3&&(!hit||dd<hit.d))hit={d:dd,ny:s[1]+t*dy};
        }
        ys.sort(function(p,q){return p-q;});
        for(let k=0;k+1<ys.length;k+=2){
          const v0=ys[k],v1=ys[k+1];
          // Recouvrement > 1 µm seulement : la tangence — et les ulps du
          // calcul de v1+r — ne sont pas un croisement (candidat tangent
          // accepté au re-test, dédup au µm des jumeaux).
          const ov=Math.min(y+r,v1)-Math.max(y-r,v0);
          if(ov>1e-6)cross.push(Math.round((v0-r)*1e6)/1e6,Math.round((v1+r)*1e6)/1e6);
        }
        if(hit){
          // Retour 6/10 : mur incliné à distance perpendiculaire < r alors
          // que le recouvrement vertical est nul (r·cosθ — le gouge −0,14
          // mesuré sur les parois à ~25°). Candidat = sortir
          // perpendiculairement, du côté opposé au mur ; la descente 007
          // confirme ensuite au re-test (clean = distance ≥ r exacte).
          if(y>hit.ny)cross.push(Math.round((y+(r+0.5))*1e6)/1e6);
          else if(y<hit.ny)cross.push(Math.round((y-(r+0.5))*1e6)/1e6);
          else{cross.push(Math.round((y+(r+0.5))*1e6)/1e6,Math.round((y-(r+0.5))*1e6)/1e6);}
        }
      }
    }
  }
  if(!cross.length)return [];
  cross.sort(function(p,q){return Math.abs(p-y)-Math.abs(q-y)||p-q;});
  const out=[];
  for(let i=0;i<cross.length;i++){
    if(!out.length||out[out.length-1]!==cross[i])out.push(cross[i]);
  }
  return out;
}
/* V1.35.12 — PASSES DE FINITION DE L'ÉBAUCHE 3D (opération liée, faoFinSync). Une passe des parois (et du fond) :
   le calcul d'avant, en une fois. Plusieurs passes, ou fond seul (op.finR : épaisseur laissée aux parois, op.finA :
   au fond) : les passes du fond, à la surépaisseur des parois, puis les tours des parois, chacun d'épaisseur égale ;
   chaque passe est un calcul complet de la finition seule, qui part du plan de retrait et y revient. m.fpp : rang de
   la passe ('f1', 'f2'… fond ; 'm1', 'm2'… parois). */
// p est sur la droite q → m, dans le même sens, à la même cote : coupes simples seulement (ni rapide, ni arc, ni entrée)
function faoFinAligne(q,p,m){
  if(!q||m.r||p.r||q.r||m.arc||p.arc||m.ent||p.ent||m.tr||p.tr||m.lk||p.lk||m.stay||p.stay)return false;
  if(Math.abs(m.z-p.z)>1e-9||Math.abs(p.z-q.z)>1e-9)return false;
  const ax=p.x-q.x,ay=p.y-q.y,bx=m.x-q.x,by=m.y-q.y,l=Math.hypot(bx,by);
  if(!(l>1e-9)||ax*(m.x-p.x)+ay*(m.y-p.y)<=0)return false;
  return Math.abs(ax*by-ay*bx)/l<1e-5;
}
/* V1.35.14 : bord choisi = paroi à finir (limite « à l'intérieur ») — le tour à la cote est PILE sur la limite et l'arrondi
   de calcul en coupait les deux tiers (Poche adaptative). 0,01 mm de jeu ; la pièce reste gardée par son modèle. */
function faoFinLimJeu(op){
  const L=op&&op.limit;
  if(!(op&&op.finDe&&faoFin3D(op)&&L&&(L.mode==='chain'||L.mode==='sketch')&&L.side==='in'))return op;
  return Object.assign({},op,{limit:Object.assign({},L,{extra:(isFinite(+L.extra)?+L.extra:0)+0.01})});
}
/* V1.35.14 — MESURE (op.ctrl parois, op.ctrlF fond) : étiquettes posées sur le parcours fini, après les recoupes de
   zone et le contrôle de la pièce, d'après le rang de passe (m.fpp) ; un morceau recréé par une recoupe, sans rang,
   prend celui de la coupe d'avant (sinon d'après). Parois : m.ctl = 1 (mesure), 2 (corrigées) avec m.ctk = [kx,ky],
   déplacement du point par mm de correction ; fond : m.ctz = 1, puis 2 ; le pied des parois et les descentes, dès qu'ils
   sont à moins de la correction maxi d'un fond, suivent sa correction. */
function faoCtrlEtiquettes3D(mv,op){
  const cM=faoCtrlOn(op),cF=faoCtrlFOn(op);
  if(!(cM||cF)||!Array.isArray(mv))return mv;
  let d=null;
  for(let i=0;i<mv.length;i++){ if(mv[i].fpp)d=mv[i].fpp; else if(d&&!mv[i].r)mv[i].fpp=d; }
  d=null;for(let i=mv.length-1;i>=0;i--){ if(mv[i].fpp)d=mv[i].fpp; else if(d)mv[i].fpp=d; }
  const nF=faoFinNE(op,'fond'),zs=new Set(),top=+op.ztop,jeu=faoCtrlMax(op)+0.05;
  if(cF)mv.forEach(function(m){ if(!m.r&&!m.ent&&m.fpp==='f'+nF)zs.add(Math.round(m.z*1000)); });
  const pres=[...zs].map(function(z){ return z/1000; });
  mv.forEach(function(m){
    const f=String(m.fpp||''),n=+f.slice(1);
    if(cM&&f.charAt(0)==='m'&&!m.r)m.ctl=n===1?1:2;
    if(cF&&f.charAt(0)==='f'&&m.z<top-1e-6)m.ctz=n===1?1:2;
    if(cF&&f.charAt(0)==='m'&&!m.r&&pres.some(function(z){ return m.z>z-1e-3&&m.z<z+jeu; }))m.ctz=2;
  });
  if(cM)faoCtrlCotes3D(mv,op);
  return mv;
}
/* Côté de la matière : le tour des parois peut être fait de morceaux, dans les deux sens, avec des rampes en aller-retour —
   le sens d'avance ne le donne pas. La passe de mesure, qui passe plus loin de la paroi, le donne : la matière est à
   l'opposé. En chaque point, la correction est la bissectrice des parois qui s'y touchent. */
function faoCtrlCotes3D(mv,op){
  const nM=faoFinNE(op,'murs'),tot=faoCtrlE(op),pas=nM>1?tot/(nM-1):0; if(!(pas>0))return;
  const G=2,pol=function(a,b){ // déplacement → segments droits
    if(!b.arc)return [[+a.x,+a.y,+b.x,+b.y]];
    const cx=+a.x+ +b.arc.i,cy=+a.y+ +b.arc.j,r=Math.hypot(+b.arc.i,+b.arc.j),a0=Math.atan2(a.y-cy,a.x-cx); let sw=Math.atan2(b.y-cy,b.x-cx)-a0;
    if(b.arc.cw){ while(sw>=-1e-9)sw-=2*Math.PI; } else while(sw<=1e-9)sw+=2*Math.PI;
    const n=Math.max(2,Math.ceil(Math.abs(sw)/0.1)),o=[]; let x=+a.x,y=+a.y;
    for(let q=1;q<=n;q++){ const u=q===n?+b.x:cx+r*Math.cos(a0+sw*q/n),v=q===n?+b.y:cy+r*Math.sin(a0+sw*q/n); o.push([x,y,u,v]); x=u; y=v; }
    return o; };
  const range=function(T,S){ const L=Math.hypot(S[2]-S[0],S[3]-S[1]),n=Math.max(1,Math.ceil(L/(G/2))); let av='';
    for(let q=0;q<=n;q++){ const k=Math.floor((S[0]+(S[2]-S[0])*q/n)/G)+','+Math.floor((S[1]+(S[3]-S[1])*q/n)/G); if(k===av)continue; av=k; let A=T.get(k); if(!A){ A=[]; T.set(k,A); } A.push(S); } };
  const autour=function(T,x,y,fn){ const i=Math.floor(x/G),j=Math.floor(y/G); for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){ const A=T.get((i+a)+','+(j+b)); if(A)for(let q=0;q<A.length;q++)if(fn(A[q]))return true; } return false; };
  const dist=function(S,x,y){ const dx=S[2]-S[0],dy=S[3]-S[1],l=dx*dx+dy*dy,t=l>1e-12?Math.max(0,Math.min(1,((x-S[0])*dx+(y-S[1])*dy)/l)):0; return Math.hypot(x-S[0]-t*dx,y-S[1]-t*dy); };
  // index par passe et par cote : contours à plat (hors entrées) ; par passe seule : tout
  const idx=function(p){ const Z=new Map(),tout=new Map(),deja=new Set();
    for(let i=1;i<mv.length;i++){ const a=mv[i-1],b=mv[i]; if(b.r||b.fpp!==p||Math.hypot(b.x-a.x,b.y-a.y)<1e-6&&!b.arc)continue;
      const plat=Math.abs(a.z-b.z)<1e-6,z=Math.round(b.z*1000);
      pol(a,b).forEach(function(S){ S.z=z; if(plat){ if(!Z.has(z))Z.set(z,new Map()); range(Z.get(z),S); }
        const k=S.map(function(v){ return Math.round(v*1000); }).join(); if(!deja.has(k)){ deja.add(k); range(tout,S); } }); }
    return {Z:Z,tout:tout}; };
  const M1=idx('m1');
  for(let n=2;n<=nM;n++){
    const I=idx('m'+n),e=pas*(n-1),tol=Math.min(0.02,0.25*e);
    const cote=function(S){ // normale vers la matière d'un segment, ou null
      if(S.n!==undefined)return S.n;
      const dx=S[2]-S[0],dy=S[3]-S[1],l=Math.hypot(dx,dy); if(l<1e-6)return S.n=null;
      const nx=-dy/l,ny=dx/l; let g=0,h=0; // passe de mesure à gauche / à droite, à e
      const T=M1.Z.get(S.z);
      [0.5,0.25,0.75,0.1,0.9].forEach(function(t){ const x=S[0]+dx*t,y=S[1]+dy*t;
        [T,M1.tout].some(function(U){ if(!U)return false;
          const a=autour(U,x+nx*e,y+ny*e,function(q){ return dist(q,x+nx*e,y+ny*e)<tol; }),b=autour(U,x-nx*e,y-ny*e,function(q){ return dist(q,x-nx*e,y-ny*e)<tol; });
          if(a===b)return false; if(a)g++; else h++; return true; }); });
      return S.n=g===h?null:(g>h?[-nx,-ny]:[nx,ny]); };
    const cache=new Map();
    const kEn=function(x,y,z){ const c=x.toFixed(3)+','+y.toFixed(3)+','+z; if(cache.has(c))return cache.get(c);
      let r=null;
      [I.Z.get(z),I.tout].some(function(U){ if(!U)return false; const N=[];
        autour(U,x,y,function(S){ if(dist(S,x,y)<0.01){ const q=cote(S); if(q&&!N.some(function(w){ return w[0]*q[0]+w[1]*q[1]>0.99999; }))N.push(q); } return false; });
        if(!N.length)return false;
        let a=N[0],b=N[0],m=2; for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){ const s=N[i][0]*N[j][0]+N[i][1]*N[j][1]; if(s<m){ m=s; a=N[i]; b=N[j]; } }
        const s=1+a[0]*b[0]+a[1]*b[1]; r=s<0.08?null:[(a[0]+b[0])/s,(a[1]+b[1])/s]; return !!r; });
      cache.set(c,r); return r; };
    let zf=null; const but=new Array(mv.length); // rampe : cote du tour où elle mène
    for(let i=mv.length-1;i>0;i--){ const m=mv[i]; if(m.fpp!=='m'+n){ zf=null; continue; } if(!m.r&&Math.abs(m.z-mv[i-1].z)<1e-6&&!m.ent)zf=Math.round(m.z*1000); but[i]=zf===null?Math.round(m.z*1000):zf; }
    let i=0;
    while(i<mv.length){ // morceau par morceau : un point loin de toute paroi (accostage, dégagement) suit son voisin
      if(mv[i].r||mv[i].fpp!=='m'+n){ i++; continue; }
      let j=i; while(j<mv.length&&!mv[j].r&&mv[j].fpp==='m'+n)j++;
      const dep=i?mv[i-1]:mv[i],K=[kEn(+dep.x,+dep.y,but[i])]; for(let q=i;q<j;q++)K.push(kEn(+mv[q].x,+mv[q].y,but[q]));
      const F=K.map(function(k,q){ if(k)return k; for(let w=1;w<K.length;w++){ if(K[q-w])return K[q-w]; if(K[q+w])return K[q+w]; } return [0,0]; });
      for(let q=i;q<j;q++){ mv[q].ctk=F[q-i+1]; if(q===i)mv[q].cts=F[0]; }
      i=j;
    }
  }
}
function* faoFin3DIt(op,M,BB,zt,zb,o){
  if(!(op&&op.finDe&&op.finR!==undefined))return yield* faoGenRough3DIt(M,BB,zt,zb,o);
  const R=Math.max(0,+op.finR||0),A=Math.max(0,+op.finA||0),nM=faoFinNE(op,'murs'),nF=faoFinNE(op,'fond'),L=[];
  if(A>1e-9)for(let j=1;j<=nF;j++)L.push(['f'+j,{radial:R,finFond:true,finFondSeul:true,finDz:A*(nF-j)/nF}]);
  if(op.finMurs!==false)for(let k=1;k<=nM;k++)L.push(['m'+k,{radial:R*(nM-k)/nM,finFond:false}]);
  const out=[];
  for(let i=0;i<L.length;i++){
    const mv=yield* faoGenRough3DIt(M,BB,zt,zb,Object.assign({},o,L[i][1]));
    if(!mv||!mv.some(function(m){return !m.r;}))continue;
    const d=out[out.length-1];
    if(d&&!d.r)out.push({r:1,x:d.x,y:d.y,z:o.secu});
    const deb=out.length;
    for(let k=0;k<mv.length;k++){
      // piqûre isolée (descente et remontée au même point, sans avance) : rien à finir, et elle marquait un coin à la cote
      if(!mv[k].r&&k&&mv[k-1].r&&(k+1>=mv.length||mv[k+1].r)&&Math.hypot(mv[k].x-mv[k-1].x,mv[k].y-mv[k-1].y)<1e-3)continue;
      const m=mv[k],p=out[out.length-1],q=out[out.length-2];
      m.fpp=L[i][0];
      // le tri des tours (faoFinSansRedite) laisse un point tous les 0,25 mm sur les droites : bouts alignés regroupés
      if(out.length-deb>=2&&faoFinAligne(q,p,m))out[out.length-1]=m; else out.push(m);
    }
  }
  return out;
}
