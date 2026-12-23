/* ─────────────────────────────────────────────────────────────────────────────
   CRÊTES CONSTANTES « façon Fusion 360 » (2026-10-14-001, refonte -002) — trajectoire
   op.traj==='scallop' de la finition géodésique.

   Rétro-ingénierie de Exemples/cav.txt (Fusion 360, « Crêtes constantes »,
   boule D6, pas 1) sur la cavité de Exemples/Cavité Usinage.conceptcad :
     • 30 anneaux FERMÉS depuis le bord de l'îlot (fond plat, offsets exacts de
       1 mm : périmètre +2π par anneau), tous dans le même sens ;
     • 24 anneaux FERMÉS depuis le bord haut, vers le bas, sens inverse ;
     • 4 zones restantes (coins, entre les deux fronts) remplies de boucles
       concentriques en LENTILLE qui se resserrent (240 → 28 mm) ;
     • enchaînement d'un anneau au suivant par une liaison en S d'environ
       0,75·D au CONTACT (décalage d'un pas + avance dans le sens de coupe),
       entrées/sorties en quart de cercle vertical, sauts locaux (+5 mm) entre
       les blocs.
   Le côté déjà usiné est toujours à DROITE du sens d'avance (la matière
   restante à gauche) : d'où horaire depuis l'intérieur, anti-horaire depuis
   l'extérieur, anti-horaire dans les lentilles.

   ALGORITHME (général, toute forme) — 2026-10-14-002 : tout se calcule sur
   la SURFACE OUTIL (cote de la pointe par descente outil sur une grille XY),
   pas sur la pièce : pas de pli dans les creux plus serrés que l'outil (la
   conversion contact + normale·R s'y repliait → passes entassées puis
   manque au pied des parois), pas d'arête vive, pas de bruit de normale.
   1. Grille XY (~0,7·pas, ≤ 300 000 nœuds dans la zone), Z = descente outil
      (boule exacte ; torique : anneau de boules + disque ; droite : disque) ;
      région = nœuds dont la POSITION OUTIL est dans la zone de l'op
      (limite ∧ ¬îlot) et dans la fenêtre Z.
   2. FRONTS = composantes connexes du bord de la région (coupé par
      dichotomie sur les arêtes, pas en marches d'escalier).
   3. Un champ de DISTANCE GÉODÉSIQUE par front sur la surface outil (Fast
      Marching : onde plane par triangle) — c'est la métrique de Fusion.
   4. Fronts du plus BAS au plus haut : anneaux d = k·pas tant que l'iso est
      faite de boucles FERMÉES restant dans le TERRITOIRE du front (plus près
      de son bord que des autres) : les fronts se rencontrent à mi-chemin.
   5. Reste : d_L = min_k (d_k − couvert_k), iso EXACTE du minimum par
      triangle (faoScIsoMin) à m·Δ, Δ = Mx/(n+½) ≤ pas.
   6. Positions outil : XY du point d'iso, Z = descente outil exacte (recul
      vers le bas de la maille sur une falaise) ; lissage gaussien XY.
   7. Séquences : anneaux d'un même groupe à niveaux consécutifs et proches →
      liaison en S au contact (Z = descente outil) ; sinon sortie en arc
      vertical, saut local, entrée en arc vertical.
   ───────────────────────────────────────────────────────────────────────── */

// Fast Marching sur maillage triangulé (distance géodésique, vitesse 1).
// dist : Float64Array pré-remplie (graines finies, le reste Infinity) ;
// ok : Uint8Array des sommets autorisés ; vt : triangles incidents par sommet.
function faoScFMM(V,T,vt,dist,ok){
  const n=V.length;
  const state=new Uint8Array(n); // 0 loin, 1 essai, 2 accepté
  const HK=[],HV=[];
  const push=function(k,v){ HK.push(k);HV.push(v);let i=HK.length-1;
    while(i>0){const p=(i-1)>>1;if(HK[p]<=k)break;HK[i]=HK[p];HV[i]=HV[p];i=p;}
    HK[i]=k;HV[i]=v; };
  const pop=function(){ const top=HV[0];const lk=HK.pop(),lv=HV.pop();
    if(HK.length){HK[0]=lk;HV[0]=lv;let i=0;
      for(;;){const l=i*2+1,r=l+1;let m=i;
        if(l<HK.length&&HK[l]<HK[m])m=l;if(r<HK.length&&HK[r]<HK[m])m=r;
        if(m===i)break;
        const tk=HK[i];HK[i]=HK[m];HK[m]=tk;const tv=HV[i];HV[i]=HV[m];HV[m]=tv;i=m;}}
    return top; };
  for(let i=0;i<n;i++)if(ok[i]&&dist[i]<1/0){state[i]=1;push(dist[i],i);}
  // Mise à jour de C depuis A,B acceptés (onde plane dans le plan du triangle).
  const upd=function(c,a,b){
    const C=V[c],A=V[a],B=V[b];
    const ux=A[0]-C[0],uy=A[1]-C[1],uz=A[2]-C[2];
    const wx=B[0]-C[0],wy=B[1]-C[1],wz=B[2]-C[2];
    const lu=Math.sqrt(ux*ux+uy*uy+uz*uz), lw=Math.sqrt(wx*wx+wy*wy+wz*wz);
    const ta=dist[a],tb=dist[b];
    let best=Math.min(ta+lu,tb+lw);
    const g11=ux*ux+uy*uy+uz*uz,g12=ux*wx+uy*wy+uz*wz,g22=wx*wx+wy*wy+wz*wz;
    const det=g11*g22-g12*g12;
    // angle en C aigu OU DROIT (≥ 90° exclu) : onde plane possible — l'angle
    // droit est fréquent (grilles, raffinement par bissection) ; l'exclure
    // ramenait la distance aux arêtes (+41 % en diagonale)
    if(det>1e-14*g11*g22&&g12>=-1e-12*Math.sqrt(g11*g22)){
      const q11=g22/det,q12=-g12/det,q22=g11/det;
      // (a−Te)ᵀQ(a−Te)=1
      const eQe=q11+2*q12+q22;
      const eQa=(q11+q12)*ta+(q12+q22)*tb;
      const aQa=q11*ta*ta+2*q12*ta*tb+q22*tb*tb;
      const disc=eQa*eQa-eQe*(aQa-1);
      if(disc>=0&&eQe>0){
        const T0=(eQa+Math.sqrt(disc))/eQe;
        if(T0>=Math.max(ta,tb)){
          const r1=ta-T0,r2=tb-T0;
          const al=q11*r1+q12*r2, be=q12*r1+q22*r2;
          if(al<=1e-12&&be<=1e-12&&T0<best)best=T0;
        }
      }
    }
    return best;
  };
  while(HK.length){
    const u=pop();
    if(state[u]===2)continue;
    state[u]=2;
    const tl=vt[u];
    for(let k=0;k<tl.length;k++){
      const t=T[tl[k]];
      for(let e=0;e<3;e++){
        const c=t[e];
        if(c===u||state[c]===2||!ok[c])continue;
        const o=t[0]!==u&&t[0]!==c?t[0]:(t[1]!==u&&t[1]!==c?t[1]:t[2]);
        let nd;
        if(ok[o]&&state[o]===2)nd=upd(c,u,o);
        else{const P=V[u],Q=V[c],ex=P[0]-Q[0],ey=P[1]-Q[1],ez=P[2]-Q[2];nd=dist[u]+Math.sqrt(ex*ex+ey*ey+ez*ez);}
        if(nd<dist[c]){dist[c]=nd;state[c]=1;push(nd,c);}
      }
    }
  }
  return dist;
}

// Descente de l'outil sur le maillage d'origine (drop-cutter) : renvoie la cote
// de la POINTE en (x,y) — contact sans surcoupe. Boule exacte (sommets, arêtes,
// facettes), torique = boules de rayon r aux points du cercle (D/2−r) + disque
// plat central, droite = disque (sommets, arêtes, facette au centre).
// V0.99.4 : PRÉPARATION DES DESCENTES GARDÉE — préparer une descente (listes de
// sommets, arêtes, facettes rangées par case) prend jusqu'à 4 s sur une grosse pièce,
// et se refaisait à chaque opération et à chaque régénération. La préparation ne
// dépend que du maillage et de l'outil : elle est gardée, reconnue par une empreinte
// du CONTENU du maillage (recalculée à chaque appel : un maillage modifié sur place
// n'est jamais confondu) et par les réglages de l'outil. Une descente préparée ne
// change plus après sa création : la réutiliser donne exactement les mêmes cotes.
// Place bornée : une préparation boule de SIRAP-14-002 (336 000 triangles) occupe de
// l'ordre de 150 Mo → FAO_DROP_MEMO_TRI triangles en tout (les plus anciennes sortent),
// tout est rendu après FAO_DROP_MEMO_MS sans usage. La descente torique exacte
// (faoTorusDropper, ~300 Mo, moins d'une seconde à refaire) n'est pas gardée.
const FAO_DROP_MEMO_TRI=800000;
const FAO_DROP_MEMO_MS=600000;
let faoDropMemoTimer=null;
const faoDropMemo=new Map(); // clé -> {d, w}
const faoDropMemoStat={hit:0,miss:0};
function faoMeshPrint(mesh){
  // empreinte 2 × 32 bits de toutes les coordonnées (bits exacts) et des triangles
  const V=mesh.v,T=mesh.t,f=new Float64Array(1),u=new Uint32Array(f.buffer);
  let a=0x811c9dc5|0,b=0x9e3779b9|0;
  for(let i=0;i<V.length;i++){const p=V[i];
    for(let c=0;c<3;c++){f[0]=p[c];
      a=Math.imul(a^u[0],0x01000193);a=Math.imul(a^u[1],0x01000193);
      b=Math.imul(b+u[0]|0,0x5bd1e995);b^=b>>>13;b=Math.imul(b+u[1]|0,0x5bd1e995);b^=b>>>15;}}
  for(let i=0;i<T.length;i++){const t=T[i];
    for(let c=0;c<3;c++){const w=t[c]|0;a=Math.imul(a^w,0x01000193);b=Math.imul(b+w|0,0x5bd1e995);b^=b>>>13;}}
  return V.length+'/'+T.length+'/'+(a>>>0).toString(36)+'.'+(b>>>0).toString(36);
}
function faoDropMemoGet(mesh,key,make){
  if(!mesh||!mesh.v||!mesh.t)return make();
  const k=faoMeshPrint(mesh)+'|'+key;
  if(typeof setTimeout==='function'){
    if(faoDropMemoTimer)clearTimeout(faoDropMemoTimer);
    faoDropMemoTimer=setTimeout(function(){faoDropMemo.clear();faoDropMemoTimer=null;},FAO_DROP_MEMO_MS);
    if(faoDropMemoTimer&&typeof faoDropMemoTimer.unref==='function')faoDropMemoTimer.unref(); // Node : ne retient pas la fin des tests
  }
  const e=faoDropMemo.get(k);
  if(e){faoDropMemo.delete(k);faoDropMemo.set(k,e);faoDropMemoStat.hit++;return Object.assign({},e.d);} // copie : un appelant peut remplacer tip (trous bouchés)
  faoDropMemoStat.miss++;
  const d=make(),w=mesh.t.length+1;
  if(w>FAO_DROP_MEMO_TRI)return d;
  faoDropMemo.set(k,{d:Object.assign({},d),w:w});
  let tot=0;faoDropMemo.forEach(function(x){tot+=x.w;});
  for(const [kk,x] of faoDropMemo){if(tot<=FAO_DROP_MEMO_TRI)break;faoDropMemo.delete(kk);tot-=x.w;}
  return d;
}
function faoScDropper(mesh,kind,D,cornerR,laisse,nsRing){
  return faoDropMemoGet(mesh,'sc|'+kind+'|'+D+'|'+cornerR+'|'+laisse+'|'+nsRing,function(){return faoScDropper0(mesh,kind,D,cornerR,laisse,nsRing);});
}
function faoScDropper0(mesh,kind,D,cornerR,laisse,nsRing){
  const Rt=D/2;
  const r=kind==='flat'?0:(kind==='bull'?Math.min(Rt,isFinite(+cornerR)?+cornerR:Rt):Rt);
  const L=faoLaisseFin(laisse,kind==='flat'?Rt:r); // V1.8.37 : négative = outil réduit (parois creusées ; boule/torique : fond aussi)
  const reach=Rt+Math.max(0,L)+1e-6;
  // Primitives UNIQUES à plat (sommets, arêtes, facettes) : une arête n'est
  // testée qu'une fois (et non par chacun de ses deux triangles), aucune
  // allocation par requête ; listes par cellule triées par Z max décroissant
  // (arrêt dès qu'aucune primitive ne peut plus relever la pointe).
  const Vm=mesh.v;
  let x0=1/0,y0=1/0,x1=-1/0,y1=-1/0;
  for(let i=0;i<Vm.length;i++){const p=Vm[i];
    if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1];}
  const cs=Math.max(0.5,Rt/2);
  const nx=Math.max(1,Math.ceil((x1-x0+2*reach)/cs)+1),ny=Math.max(1,Math.ceil((y1-y0+2*reach)/cs)+1);
  const ox=x0-reach,oy=y0-reach;
  const VX=new Float64Array(Vm.length*3);
  for(let i=0;i<Vm.length;i++){VX[i*3]=Vm[i][0];VX[i*3+1]=Vm[i][1];VX[i*3+2]=Vm[i][2];}
  const usedV=new Uint8Array(Vm.length);
  const LE=faoListeNb(),LF=faoListeNb(); // arêtes : [x,y,z,ux,uy,uz,len,zt] ; facettes : [9 coords, n(3), zt]
  const eseen=new Set();
  for(let i=0;i<mesh.t.length;i++){
    const t=mesh.t[i],A=Vm[t[0]],B=Vm[t[1]],C=Vm[t[2]];
    const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],wx=C[0]-A[0],wy=C[1]-A[1],wz=C[2]-A[2];
    let fx=uy*wz-uz*wy,fy=uz*wx-ux*wz,fz=ux*wy-uy*wx;
    const l=Math.sqrt(fx*fx+fy*fy+fz*fz);
    if(!(l>1e-12))continue;
    fx/=l;fy/=l;fz/=l;
    if(fz<0){fx=-fx;fy=-fy;fz=-fz;} // facette vue d'en haut
    usedV[t[0]]=1;usedV[t[1]]=1;usedV[t[2]]=1;
    if(fz>1e-9){const o=LF.loge(13),a=LF.a;a[o]=A[0];a[o+1]=A[1];a[o+2]=A[2];a[o+3]=B[0];a[o+4]=B[1];a[o+5]=B[2];a[o+6]=C[0];a[o+7]=C[1];a[o+8]=C[2];a[o+9]=fx;a[o+10]=fy;a[o+11]=fz;a[o+12]=Math.max(A[2],B[2],C[2]);}
    for(let e=0;e<3;e++){
      const p=t[e],q=t[(e+1)%3],k=p<q?p*4194304+q:q*4194304+p;
      if(eseen.has(k))continue;eseen.add(k);
      const P=Vm[p],Q=Vm[q];
      const ex=Q[0]-P[0],ey=Q[1]-P[1],ez=Q[2]-P[2],el=Math.sqrt(ex*ex+ey*ey+ez*ez);
      if(!(el>1e-12))continue;
      {const o=LE.loge(8),a=LE.a;a[o]=P[0];a[o+1]=P[1];a[o+2]=P[2];a[o+3]=ex/el;a[o+4]=ey/el;a[o+5]=ez/el;a[o+6]=el;a[o+7]=Math.max(P[2],Q[2]);}
    }
  }
  const nE=LE.n/8,nF=LF.n/13;
  const EA=LE.fin(),FA=LF.fin();
  // listes par cellule (boîte XY élargie de la portée outil), triées Z max ↓
  // V1.39.1 : mêmes listes, bâties à plat (une préparation par worker d'une finition en équipe : 2,7 s chacune sur une
  // grande pièce) — comptage, un seul tableau pour toutes les cellules, tri sur les cotes relevées une fois. L'ordre est
  // celui d'avant : Z max décroissant, à cote égale l'ordre d'arrivée (numéro croissant).
  const build=function(count,bbox,ztOf){
    const nc=nx*ny,deb=new Int32Array(nc+1),R=new Int32Array(count*4),zt=new Float64Array(count);
    for(let id=0;id<count;id++){
      const bb=bbox(id);
      const i0=Math.max(0,Math.floor((bb[0]-reach-ox)/cs)),i1=Math.min(nx-1,Math.floor((bb[1]+reach-ox)/cs));
      const j0=Math.max(0,Math.floor((bb[2]-reach-oy)/cs)),j1=Math.min(ny-1,Math.floor((bb[3]+reach-oy)/cs));
      R[4*id]=i0;R[4*id+1]=i1;R[4*id+2]=j0;R[4*id+3]=j1;zt[id]=ztOf(id);
      for(let jj=j0;jj<=j1;jj++)for(let ii=i0;ii<=i1;ii++)deb[jj*nx+ii+1]++;
    }
    for(let k=0;k<nc;k++)deb[k+1]+=deb[k];
    // V1.41.1 : UN tri de tous les éléments (Z max décroissant, puis numéro), rangés ensuite dans cet ordre — chaque
    // cellule se trouve triée sans tri à elle (une cellule sur deux en demandait un) : mêmes listes
    const ids=new Int32Array(deb[nc]),pos=deb.slice(0,nc),ordre=new Int32Array(count);
    for(let id=0;id<count;id++)ordre[id]=id;
    ordre.sort(function(p,q){return zt[q]-zt[p]||p-q;});
    for(let r=0;r<count;r++){const id=ordre[r],i0=R[4*id],i1=R[4*id+1],j1=R[4*id+3];
      for(let jj=R[4*id+2];jj<=j1;jj++)for(let ii=i0;ii<=i1;ii++)ids[pos[jj*nx+ii]++]=id;}
    const out=new Array(nc);
    for(let k=0;k<nc;k++){const a=deb[k],b=deb[k+1];if(b>a)out[k]=ids.subarray(a,b);}
    return out;
  };
  const vIds=[];for(let i=0;i<Vm.length;i++)if(usedV[i])vIds.push(i);
  const VI=Int32Array.from(vIds);
  const GV=build(vIds.length,function(id){const i=vIds[id];return [VX[i*3],VX[i*3],VX[i*3+1],VX[i*3+1]];},function(id){return VX[vIds[id]*3+2];});
  const GE=build(nE,function(id){const o=id*8,x=EA[o],y=EA[o+1],x2=x+EA[o+3]*EA[o+6],y2=y+EA[o+4]*EA[o+6];
    return [Math.min(x,x2),Math.max(x,x2),Math.min(y,y2),Math.max(y,y2)];},function(id){return EA[id*8+7];});
  const GF=build(nF,function(id){const o=id*13;
    return [Math.min(FA[o],FA[o+3],FA[o+6]),Math.max(FA[o],FA[o+3],FA[o+6]),Math.min(FA[o+1],FA[o+4],FA[o+7]),Math.max(FA[o+1],FA[o+4],FA[o+7])];},
    function(id){return FA[id*13+12];});
  const cell=function(x,y){
    const i=Math.floor((x-ox)/cs),j=Math.floor((y-oy)/cs);
    if(i<0||j<0||i>=nx||j>=ny)return -1;
    return j*nx+i;
  };
  const inTriF=function(o,px,py){
    const ax=FA[o],ay=FA[o+1],bx=FA[o+3],by=FA[o+4],cx=FA[o+6],cy=FA[o+7];
    const d1=(px-bx)*(ay-by)-(ax-bx)*(py-by);
    const d2=(px-cx)*(by-cy)-(bx-cx)*(py-cy);
    const d3=(px-ax)*(cy-ay)-(cx-ax)*(py-ay);
    const neg=(d1<0)||(d2<0)||(d3<0),pos=(d1>0)||(d2>0)||(d3>0);
    return !(neg&&pos);
  };
  // Boule de rayon rr : cote minimale du CENTRE sans pénétration (−∞ si rien)
  // V1.8.40 (Fred : « un grand moment sans rien entre l'ébauche 3D et la finition 3D ») : le
  // contact du point d'avant est essayé EN PREMIER (la finition avance par petits pas), et chaque
  // élément est écarté sur une borne haute avant le calcul complet. Le résultat est le maximum des
  // mêmes cotes, calculées par les mêmes formules : identique au bit près.
  const ballV=function(i,x,y,r2){
    const dx=x-VX[i],dy=y-VX[i+1],d2=dx*dx+dy*dy;
    return d2<=r2?VX[i+2]+Math.sqrt(r2-d2):-1/0;
  };
  const ballF=function(o,x,y,rr){
    const nxx=FA[o+9],nyy=FA[o+10],nzz=FA[o+11];
    const cx=x-nxx*rr,cy=y-nyy*rr;
    if(!inTriF(o,cx,cy))return -1/0;
    const zc=FA[o+2]-(nxx*(cx-FA[o])+nyy*(cy-FA[o+1]))/nzz;
    return zc+nzz*rr;
  };
  const ballE=function(o,x,y,r2,h){ // cote si elle dépasse h, −∞ sinon
    const ux=EA[o+3],uy=EA[o+4],uz=EA[o+5];
    const bb=uy*uy+ux*ux;
    if(bb<1e-12)return -1/0;
    const ax=x-EA[o],ay=y-EA[o+1];
    const Az=ax*uy-ay*ux;
    // distance à plat à la droite : le centre est au plus à √(r² − d²) au-dessus du haut de l'arête
    const q=r2-Az*Az/bb;
    if(q<-1e-9)return -1/0;
    const m=h-EA[o+7]-1e-9;
    if(m>0&&m*m>q+1e-9)return -1/0;
    const az=-EA[o+2];
    // (a+h·k)×u = A + h·B, B = k×u = (−uy, ux, 0)
    const Ax=ay*uz-az*uy,Ay=az*ux-ax*uz;
    const ab=-Ax*uy+Ay*ux;
    const aa=Ax*Ax+Ay*Ay+Az*Az;
    const disc=ab*ab-bb*(aa-r2);
    if(disc<0)return -1/0;
    const hz=(-ab+Math.sqrt(disc))/bb;
    if(hz<=h)return -1/0;
    const t=ax*ux+ay*uy+(hz+az)*uz;
    return (t>=0&&t<=EA[o+6])?hz:-1/0;
  };
  let derT=-1,derO=0; // contact du point d'avant : 0 sommet, 1 facette, 2 arête
  const ballCenter=function(x,y,rr,k){
    let h=-1/0,z;
    const r2=rr*rr;
    if(derT===0)h=ballV(derO,x,y,r2);
    else if(derT===1)h=ballF(derO,x,y,rr);
    else if(derT===2)h=ballE(derO,x,y,r2,h);
    const lv=GV[k];
    if(lv)for(let q=0;q<lv.length;q++){
      const i=VI[lv[q]]*3;
      if(VX[i+2]+rr<=h)break;
      z=ballV(i,x,y,r2);
      if(z>h){h=z;derT=0;derO=i;}
    }
    const lf=GF[k];
    if(lf)for(let q=0;q<lf.length;q++){
      const o=lf[q]*13;
      if(FA[o+12]+rr<=h)break;
      if(FA[o+12]+FA[o+11]*rr+1e-9<=h)continue; // centre au plus haut : sommet + nz·r
      z=ballF(o,x,y,rr);
      if(z>h){h=z;derT=1;derO=o;}
    }
    const le=GE[k];
    if(le)for(let q=0;q<le.length;q++){
      const o=le[q]*8;
      if(EA[o+7]+rr<=h)break;
      z=ballE(o,x,y,r2,h);
      if(z>h){h=z;derT=2;derO=o;}
    }
    return h;
  };
  // Disque plat de rayon rd posé à la pointe : cote max de la matière dessous
  const discTip=function(x,y,rd,k){
    let h=-1/0;
    const r2=rd*rd;
    const lv=GV[k];
    if(lv)for(let q=0;q<lv.length;q++){
      const i=VI[lv[q]]*3,pz=VX[i+2];
      if(pz<=h)break;
      const dx=x-VX[i],dy=y-VX[i+1];
      if(dx*dx+dy*dy<=r2)h=pz;
    }
    const le=GE[k];
    if(le)for(let q=0;q<le.length;q++){
      const o=le[q]*8;
      if(EA[o+7]<=h)break;
      const px=EA[o],py=EA[o+1],pz=EA[o+2],el=EA[o+6];
      const ex=EA[o+3]*el,ey=EA[o+4]*el,ez=EA[o+5]*el;
      const a=ex*ex+ey*ey;if(a<1e-12)continue;
      const fx=px-x,fy=py-y;
      const b=2*(fx*ex+fy*ey),c=fx*fx+fy*fy-r2;
      const disc=b*b-4*a*c;if(disc<0)continue;
      const sq=Math.sqrt(disc);
      const t1=(-b-sq)/(2*a),t2=(-b+sq)/(2*a);
      if(t1>=0&&t1<=1){const z=pz+ez*t1;if(z>h)h=z;}
      if(t2>=0&&t2<=1){const z=pz+ez*t2;if(z>h)h=z;}
    }
    const lf=GF[k];
    if(lf)for(let q=0;q<lf.length;q++){
      const o=lf[q]*13;
      if(FA[o+12]<=h)break;
      const nxx=FA[o+9],nyy=FA[o+10],nzz=FA[o+11];
      const gl=Math.sqrt(nxx*nxx+nyy*nyy);
      const px=gl>1e-12?x-nxx/gl*rd:x,py=gl>1e-12?y-nyy/gl*rd:y;
      for(let w=0;w<2;w++){
        const qx=w?px:x,qy=w?py:y;
        if(inTriF(o,qx,qy)){const z=FA[o+2]-(nxx*(qx-FA[o])+nyy*(qy-FA[o+1]))/nzz;if(z>h)h=z;}
      }
    }
    return h;
  };
  // anneau de boules du torique : 24 (Finition, inchangé) ; nsRing = plus fin
  // (passe torique d'ébauche 2026-10-14-007 : boule tous les ~0,5 mm)
  const NS=(nsRing>24)?Math.round(nsRing):24;
  const tip=function(x,y){
    const k=cell(x,y);
    if(k<0)return -1/0;
    if(kind==='flat')return discTip(x,y,Rt+L,k); // laisse en rayon seulement (fond = cotes du plan), négative comprise
    if(kind==='bull'&&r<Rt-1e-9){
      // torique : anneau de boules (rayon r+L) au rayon Rt−r + disque central
      // (V1.8.37 : laisse négative — le disque descend aussi de |L|, comme les boules)
      let h=discTip(x,y,Rt-r,k);if(L<0)h+=L;
      const rc=Rt-r;
      for(let s=0;s<NS;s++){
        const an=2*Math.PI*s/NS,px=x+rc*Math.cos(an),py=y+rc*Math.sin(an);
        const kk=cell(px,py);if(kk<0)continue;
        const c=ballCenter(px,py,r+L,kk);
        if(c-r>h)h=c-r;
      }
      return h;
    }
    const c=ballCenter(x,y,Rt+L,k);
    return c===-1/0?-1/0:c-Rt;
  };
  return {tip:tip,r:r,Rt:Rt,L:L};
}

// Marching triangles orientés : segments (A→B) avec la valeur HAUTE à gauche
// (vu depuis l'extérieur de la surface). Les points portent la clé de l'arête
// coupée → chaînage exact O(n). Renvoie des chaînes {pts,closed} où chaque
// point = {p,n,e:[a,b,t]} (sommets de l'arête et paramètre).
function faoScIso(V,N,T,F,iso,cand){
  const segs=[];
  const above=function(v){return v>=iso;};
  const mk=function(a,b){
    const fa=F[a],fb=F[b];
    const t=(iso-fa)/(fb-fa);
    const A=V[a],B=V[b],NA=N[a],NB=N[b];
    return {k:a<b?a*4194304+b:b*4194304+a,a:a,b:b,t:t,
      p:[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t,A[2]+(B[2]-A[2])*t],
      n:[NA[0]+(NB[0]-NA[0])*t,NA[1]+(NB[1]-NA[1])*t,NA[2]+(NB[2]-NA[2])*t]};
  };
  const nT=cand?cand.length:T.length;
  for(let ci=0;ci<nT;ci++){
    const i=cand?cand[ci]:ci;
    const t=T[i];
    const f0=F[t[0]],f1=F[t[1]],f2=F[t[2]];
    if(!(f0<1/0&&f1<1/0&&f2<1/0)||!(f0>-1/0&&f1>-1/0&&f2>-1/0))continue;
    const s0=above(f0),s1=above(f1),s2=above(f2);
    if(s0===s1&&s1===s2)continue;
    // sommet isolé (seul de son côté) : l'iso coupe ses deux arêtes
    let lone;
    if(s0!==s1&&s0!==s2){lone=0;}else if(s1!==s0&&s1!==s2){lone=1;}else{lone=2;}
    const vl=t[lone],va=t[(lone+1)%3],vb=t[(lone+2)%3];
    const P=mk(vl,va),Q=mk(vl,vb);
    // orientation TOPOLOGIQUE : triangle (vl,va,vb) dans le sens direct vu de
    // l'extérieur, P sur vl-va, Q sur vl-vb ⇒ vl est à GAUCHE de P→Q. Valeur
    // haute à gauche : P→Q si vl est haut, Q→P sinon. (Un test géométrique
    // échouait sur les segments de longueur nulle — iso passant pile par un
    // nœud, fréquent sur grille régulière — et rompait le chaînage.)
    if(above(F[vl]))segs.push([P,Q]); else segs.push([Q,P]);
  }
  // chaînage par clé d'arête
  const byStart=new Map();
  for(let i=0;i<segs.length;i++){
    const k=segs[i][0].k;
    if(!byStart.has(k))byStart.set(k,i);
  }
  const used=new Uint8Array(segs.length);
  const hasEnd=new Set();
  for(let i=0;i<segs.length;i++)hasEnd.add(segs[i][1].k);
  const chains=[];
  const walk=function(s0){
    const pts=[segs[s0][0]];
    let s=s0,closed=false,guard=0;
    while(s!==undefined&&!used[s]&&guard++<1e7){
      used[s]=1;
      pts.push(segs[s][1]);
      const nk=segs[s][1].k;
      if(nk===segs[s0][0].k){closed=true;break;}
      s=byStart.get(nk);
    }
    return {pts:pts,closed:closed};
  };
  // d'abord les chaînes OUVERTES (départ sans prédécesseur), puis les boucles
  for(let i=0;i<segs.length;i++)if(!used[i]&&!hasEnd.has(segs[i][0].k))chains.push(walk(i));
  for(let i=0;i<segs.length;i++)if(!used[i])chains.push(walk(i));
  return chains;
}

// Iso-ligne EXACTE du MINIMUM de plusieurs champs linéaires par triangle
// (zones restantes : d_L = min_k(d_k − couvert_k)). Interpoler le minimum
// aux nœuds écrase son pli (milieu entre deux fronts) : sur une paroi raide
// une bande de 0,85 mm sur la surface ne fait que 0,36 mm en XY, son pic
// tombe entre les nœuds et la boucle de reste disparaissait (manque). Ici :
// chaque triangle est découpé en CELLULES (un seul champ actif, polygone
// convexe), l'iso de chaque cellule est un segment ; raccords exacts par
// clés (crossing d'arête = enveloppe le long de l'arête, identique pour les
// deux triangles voisins ; point de pli = clé locale au triangle).
// Fs : tableaux de champs (déjà décalés). Sortie : chaînes comme faoScIso,
// points {p,n,a,b,t,tri}.
function faoScIsoMin(V,T,Fs,iso,cand){
  const K=Fs.length;
  const above=function(v){return v>=iso;};
  const edgeCache=new Map();
  // croisements de l'enveloppe le long d'une arête (sens canonique a<b)
  const edgeX=function(a,b){
    const A=a<b?a:b,B=a<b?b:a,key=A*4194304+B;
    let L=edgeCache.get(key);
    if(L)return L;
    L=[];
    const act=[];
    for(let k=0;k<K;k++){const fa=Fs[k][A],fb=Fs[k][B];if(fa<1/0&&fb<1/0&&fa>-1/0&&fb>-1/0)act.push(k);}
    if(act.length){
      const br=[0,1];
      for(let i=0;i<act.length;i++)for(let j=i+1;j<act.length;j++){
        const ki=act[i],kj=act[j];
        const di=Fs[ki][B]-Fs[ki][A],dj=Fs[kj][B]-Fs[kj][A];
        const den=di-dj;if(Math.abs(den)<1e-14)continue;
        const sx=(Fs[kj][A]-Fs[ki][A])/den;if(sx>0&&sx<1)br.push(sx);
      }
      br.sort(function(x,y){return x-y;});
      const env=function(sv){let m=1/0;for(let q=0;q<act.length;q++){const k=act[q];const v=Fs[k][A]+(Fs[k][B]-Fs[k][A])*sv;if(v<m)m=v;}return m;};
      let idx=0;
      for(let q=0;q+1<br.length;q++){
        const s0=br[q],s1=br[q+1];if(s1-s0<1e-12)continue;
        const m0=env(s0),m1=env(s1);
        if(above(m0)!==above(m1)){
          // fonction linéaire sur [s0,s1] : celle qui réalise le min au milieu
          const sm=(s0+s1)/2;let kk=act[0],mv=1/0;
          for(let r=0;r<act.length;r++){const k=act[r];const v=Fs[k][A]+(Fs[k][B]-Fs[k][A])*sm;if(v<mv){mv=v;kk=k;}}
          const fa=Fs[kk][A],fb=Fs[kk][B];
          let sv=Math.abs(fb-fa)>1e-14?(iso-fa)/(fb-fa):s0;
          if(sv<s0)sv=s0;if(sv>s1)sv=s1;
          const PA=V[A],PB=V[B];
          L.push({s:sv,k:key*8+(idx++),a:A,b:B,t:sv,
            p:[PA[0]+(PB[0]-PA[0])*sv,PA[1]+(PB[1]-PA[1])*sv,PA[2]+(PB[2]-PA[2])*sv],n:[0,0,1]});
        }
      }
    }
    edgeCache.set(key,L);
    return L;
  };
  const segs=[];
  const nT=cand?cand.length:T.length;
  for(let ci=0;ci<nT;ci++){
    const ti=cand?cand[ci]:ci;
    const t=T[ti];
    const act=[];
    for(let k=0;k<K;k++){let ok=true;for(let q=0;q<3;q++){const v=Fs[k][t[q]];if(!(v<1/0&&v>-1/0)){ok=false;break;}}if(ok)act.push(k);}
    if(!act.length)continue;
    // polygone initial = triangle ; sommets {p, f[], e: index d'arête du côté (i → i+1)}
    const base=[0,1,2].map(function(q){const v=t[q];return {p:V[v].slice(),f:act.map(function(k){return Fs[k][v];}),side:q};});
    for(let ai=0;ai<act.length;ai++){
      // cellule du champ act[ai] : Fai ≤ Fj pour tout j
      let poly=base.map(function(u){return {p:u.p,f:u.f,side:u.side};});
      for(let aj=0;aj<act.length&&poly.length;aj++){
        if(aj===ai)continue;
        const out=[];
        const g=function(u){return u.f[ai]-u.f[aj];};
        for(let q=0;q<poly.length;q++){
          const u=poly[q],w=poly[(q+1)%poly.length];
          const gu=g(u),gw=g(w);
          const iu=gu<=0,iw=gw<=0;
          if(iu)out.push(u);
          if(iu!==iw){
            const r=gu/(gu-gw);
            const np={p:[u.p[0]+(w.p[0]-u.p[0])*r,u.p[1]+(w.p[1]-u.p[1])*r,u.p[2]+(w.p[2]-u.p[2])*r],
              f:u.f.map(function(v,ix){return v+(w.f[ix]-v)*r;})};
            // côté sortant : si on entre (iu faux → iw vrai) le côté qui suit
            // est celui de l'arête (u,w) ; si on sort, côté = ligne de coupe
            np.side=iu?('c'+Math.min(act[ai],act[aj])+'_'+Math.max(act[ai],act[aj])):u.side;
            out.push(np);
          }
        }
        poly=out;
      }
      if(poly.length<3)continue;
      // iso de act[ai] dans la cellule
      const k=act[ai];
      let P=null,Q=null;
      for(let q=0;q<poly.length;q++){
        const u=poly[q],w=poly[(q+1)%poly.length];
        const au=above(u.f[ai]),aw=above(w.f[ai]);
        if(au===aw)continue;
        const side=u.side;
        let pt;
        if(typeof side==='number'){
          // côté du triangle : croisement d'enveloppe de l'arête (clé partagée)
          const ea=t[side],eb=t[(side+1)%3];
          const L=edgeX(ea,eb);
          if(!L.length)continue;
          const r0=(iso-u.f[ai])/((w.f[ai]-u.f[ai])||1e-30);
          const px=u.p[0]+(w.p[0]-u.p[0])*r0,py=u.p[1]+(w.p[1]-u.p[1])*r0,pz=u.p[2]+(w.p[2]-u.p[2])*r0;
          let best=null,bd=1/0;
          for(let m=0;m<L.length;m++){const c=L[m];const d=(c.p[0]-px)*(c.p[0]-px)+(c.p[1]-py)*(c.p[1]-py)+(c.p[2]-pz)*(c.p[2]-pz);if(d<bd){bd=d;best=c;}}
          pt=best;
        }else{
          // point de pli (deux champs égaux à iso) : clé locale au triangle
          const r0=(iso-u.f[ai])/((w.f[ai]-u.f[ai])||1e-30);
          const lo=t[0];
          pt={k:'i'+ti+side,
            p:[u.p[0]+(w.p[0]-u.p[0])*r0,u.p[1]+(w.p[1]-u.p[1])*r0,u.p[2]+(w.p[2]-u.p[2])*r0],
            n:[0,0,1],a:lo,b:lo,t:0,kink:1};
        }
        if(au&&!aw)P=pt; else Q=pt;
      }
      if(P&&Q&&P!==Q)segs.push([P,Q]);
    }
  }
  // chaînage par clé (comme faoScIso)
  const byStart=new Map();
  for(let i=0;i<segs.length;i++){const k=segs[i][0].k;if(!byStart.has(k))byStart.set(k,i);}
  const used=new Uint8Array(segs.length);
  const hasEnd=new Set();for(let i=0;i<segs.length;i++)hasEnd.add(segs[i][1].k);
  const chains=[];
  const walk=function(s0){
    const pts=[segs[s0][0]];let sI=s0,closed=false,guard=0;
    while(sI!==undefined&&!used[sI]&&guard++<1e7){
      used[sI]=1;pts.push(segs[sI][1]);
      const nk=segs[sI][1].k;
      if(nk===segs[s0][0].k){closed=true;break;}
      sI=byStart.get(nk);
    }
    return {pts:pts,closed:closed};
  };
  for(let i=0;i<segs.length;i++)if(!used[i]&&!hasEnd.has(segs[i][0].k))chains.push(walk(i));
  for(let i=0;i<segs.length;i++)if(!used[i])chains.push(walk(i));
  return chains;
}
// Index des triangles par tranche de valeur du champ (largeur w) : l'iso v
// ne lit que les triangles de la tranche floor(v/w) — au lieu de tout le
// maillage à chaque niveau.
function faoScBuckets(T,F,w){
  const B=new Map();
  for(let i=0;i<T.length;i++){
    const t=T[i];
    const a=F[t[0]],b=F[t[1]],c=F[t[2]];
    if(!(a<1/0&&b<1/0&&c<1/0))continue;
    const lo=Math.min(a,b,c),hi=Math.max(a,b,c);
    const k0=Math.floor(lo/w),k1=Math.floor(hi/w);
    for(let k=k0;k<=k1;k++){let L=B.get(k);if(!L){L=[];B.set(k,L);}L.push(i);}
  }
  return function(v){return B.get(Math.floor(v/w))||[];};
}
// V0.99.20 (Fred) : facteur de lissage de la Finition (op.lissage, 0 à 10) ;
// absent ou 0 = parcours d'origine. Rayon de lissage du champ de distance ≈ facteur en mm.
function faoScLissage(o){
  const v=o?+o.lissage:NaN;
  return (isFinite(v)&&v>0)?Math.min(10,v):0;
}
// Lissage d'un champ de distance géodésique (Jacobi sur les voisins du maillage, nœuds
// dans la zone seulement). Les anneaux sont les isos d'UN champ : lissé, ils ne peuvent
// toujours pas se croiser (un lissage des anneaux eux-mêmes, si). Les pointes en V (axe
// médian, coins concaves de la zone) s'arrondissent ; une moyenne de distances ne monte
// pas plus vite que la distance : l'écart entre passes s'élargit un peu sur l'axe médian
// au lieu de se resserrer. Près du bord (d < R) le champ exact revient progressivement : l'anneau
// du bord reste collé au bord.
// Diffusion SUR LA SURFACE : poids h²/L² par voisin (L = longueur 3D de l'arête) — à
// travers une paroi raide (grande L) le lissage passe peu, comme la vraie distance ; sans
// ce poids, les anneaux traversaient les bossages au lieu d'en suivre la forme.
function faoScSmoothField(F,nb,nbo,inside,R,h,V){
  const n=F.length,it=Math.max(1,Math.min(400,Math.round((R/Math.max(h,1e-3))*(R/Math.max(h,1e-3)))));
  let A=Float64Array.from(F),B=new Float64Array(n);
  const ok=function(i){return inside[i]&&F[i]>0&&F[i]<1/0;};
  const W=new Float32Array(nb.length),h2=h*h;
  for(let i=0;i<n;i++)for(let q=nbo[i];q<nbo[i+1];q++){const j=nb[q],a=V[i],b=V[j];
    const L2=(a[0]-b[0])*(a[0]-b[0])+(a[1]-b[1])*(a[1]-b[1])+(a[2]-b[2])*(a[2]-b[2]);
    W[q]=L2>1e-12?Math.min(1,h2/L2):1;}
  for(let k=0;k<it;k++){
    for(let i=0;i<n;i++){
      if(!ok(i)){B[i]=A[i];continue;}
      let s=0,c=0;
      for(let q=nbo[i];q<nbo[i+1];q++){const j=nb[q];const v=A[j];if(v<1/0&&v>-1/0){s+=W[q]*(v-A[i]);c++;}}
      B[i]=c?A[i]+0.5*s/c:A[i];
    }
    const t=A;A=B;B=t;
  }
  for(let i=0;i<n;i++){if(!ok(i))continue;const w=Math.min(1,F[i]/R);A[i]=F[i]+w*(A[i]-F[i]);}
  return A;
}
let faoScEquipe=null; // V1.8.40 : {chef} dans un worker d'une équipe de finition (src/88-fao-58), sinon null
function* faoGenScallopIt(mesh,o){
  o=o||{};
  if(!mesh||!mesh.v||!mesh.v.length)return [];
  const t0=Date.now();
  const D=isFinite(+o.toolD)&&+o.toolD>0?+o.toolD:8;
  const kind=o.kind||'ball';
  const Rc=kind==='flat'?0:(kind==='bull'?Math.min(D/2,isFinite(+o.cornerR)?+o.cornerR:D/2):D/2);
  const L=faoLaisseFin(o.laisse,Rc); // V1.8.37 : négative permise (finition sous la cote)
  const R=Rc+L;
  const secu=isFinite(+o.secu)?+o.secu:5;
  const step=isFinite(+o.step)&&+o.step>0?+o.step:1;
  const zoneAt0=(typeof o.zoneAt==='function')?o.zoneAt:null;
  // Cache en grille (1 mm) du test de zone : une cellule dont les 4 coins
  // ont la même réponse est réputée uniforme ; sinon test exact.
  let zoneAt=zoneAt0?(function(){
    const g=1,cells=new Map(),corner=new Map();
    const cz=function(i,j){const k=i*131071+j;let v=corner.get(k);
      if(v===undefined){v=zoneAt0(i*g,j*g)?1:0;corner.set(k,v);}return v;};
    return function(x,y){
      const i=Math.floor(x/g),j=Math.floor(y/g),k=i*131071+j;
      let c=cells.get(k);
      if(c===undefined){const a=cz(i,j),b=cz(i+1,j),d=cz(i,j+1),e=cz(i+1,j+1);
        c=(a===b&&b===d&&d===e)?a:2;cells.set(k,c);}
      return c===2?zoneAt0(x,y):c===1;
    };
  })():null;
  let zmax=-1/0,zmin=1/0;
  for(let i=0;i<mesh.v.length;i++){const z=mesh.v[i][2];if(z>zmax)zmax=z;if(z<zmin)zmin=z;}
  const zt=Math.min(isFinite(+o.ztop)?+o.ztop:zmax,zmax)+1e-6;
  const zb=Math.max(isFinite(+o.zbot)?+o.zbot:zmin,zmin)-1e-6;
  const moves=[];
  const diag={fronts:0,rings:[],rest:0,tris:0,ms:0};
  try{moves.diag=diag;}catch(e){}
  // fraise droite : pas de pente (contrat historique de la finition géodésique)
  if(kind==='flat'){
    const G=faoGeoFlags(mesh,zb,zt);
    if(G.anySlope)return moves;
  }
  const drop=faoScDropper(mesh,kind,D,Rc,L);
  // --- 1. SURFACE OUTIL : grille XY, Z = descente de l'outil ---------------
  // Tout le calcul se fait sur la surface décrite par la POINTE de l'outil
  // (z = descente outil en x,y) : c'est la métrique de Fusion (écart mesuré
  // sur la surface de l'outil, bord haut 49,86 → 49,41 → 48,69 …). Elle n'a
  // ni pli (un creux plus serré que l'outil y est ponté, alors que la
  // conversion contact + normale×R s'y repliait : passes entassées puis
  // MANQUE au pied des parois), ni arête vive (la boule arrondit tout), ni
  // bruit de normale ; et la zone s'applique directement à la position outil.
  let bx0=1/0,by0=1/0,bx1=-1/0,by1=-1/0;
  for(let i=0;i<mesh.v.length;i++){const p=mesh.v[i];
    if(p[0]<bx0)bx0=p[0];if(p[0]>bx1)bx1=p[0];if(p[1]<by0)by0=p[1];if(p[1]>by1)by1=p[1];}
  const Rt=D/2;
  bx0-=Rt;by0-=Rt;bx1+=Rt;by1+=Rt;
  // pas de grille : ~pas/2 (0,2 … 1 mm), borné à ~350 000 nœuds DANS la zone
  let g=Math.max(0.25,Math.min(1.2,step*0.7));
  {
    let nIn=0,nTot=0;const gs=2;
    for(let y=by0;y<=by1;y+=gs)for(let x=bx0;x<=bx1;x+=gs){nTot++;if(!zoneAt||zoneAt(x,y))nIn++;}
    const areaZ=(bx1-bx0)*(by1-by0)*(nTot?nIn/nTot:1)+1;
    const NB=isFinite(+o.gridBudget)?+o.gridBudget:300000;
    if(areaZ/(g*g)>NB)g=Math.sqrt(areaZ/NB);
  }
  const nx=Math.max(2,Math.ceil((bx1-bx0)/g)+1),ny=Math.max(2,Math.ceil((by1-by0)/g)+1);
  const nv=nx*ny;
  /* V1.39.1 — AIDE LÉGÈRE (Fred, 22/12 : « une passe multiprocesseur sur la Finition 3D », « la même méthode » que l'ébauche) :
     une aide refaisait toute la préparation du chef (7 s sur une grande pièce, brut restant compris : elle attendait l'ébauche
     et arrivait à mi-parcours ; chacune redemandait aussi la même grille à la carte graphique, l'une après l'autre, le chef
     dans la file). Elle ne bâtit plus que la préparation des descentes ; tout le reste — grille, trous bouchés, zone du brut
     restant, champs des restes, passes à poser — lui vient du chef, par la page (src/88-fao-58, q 'pose' / 'etat'). Même
     pose, même achèvement : parcours identique au bit près. */
  const LEGER=!!(faoScEquipe&&!faoScEquipe.chef&&faoScEquipe.leger);
  let etat=null,restF=null,restTh=0,plugF=null;
  if(LEGER){const r=yield {faoEquipe:{q:'etat'}};etat=r&&r.etat;if(!etat||etat.nx!==nx||etat.ny!==ny||etat.g!==g||etat.bx0!==bx0||etat.by0!==by0)return moves;}
  const zin=new Uint8Array(nv);
  if(!LEGER)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=bx0+i*g,y=by0+j*g;zin[j*nx+i]=(!zoneAt||zoneAt(x,y))?1:0;}
  const V=new Array(nv);
  const inside=new Uint8Array(nv);
  // V1.8.37 : laisse négative — la pointe descend de |L| sous la surface : fenêtre Z décalée d'autant
  const zbW=zb+Math.min(0,L),ztW=zt+Math.min(0,L);
  const inWin=function(z){return z>-1/0&&z>=zbW&&z<=ztW;};
  // Essai carte graphique : grille entière descendue par la carte (mêmes cotes, src/88-fao-59) ;
  // laisse négative (outil réduit, V1.8.37) : JavaScript seul
  const zg=(L>=0&&!LEGER)?(yield* faoGpuAsk({kind:'drop',mesh:mesh,tool:kind,D:D,r:Rc,L:L,x0:bx0,y0:by0,g:g,nx:nx,ny:ny})):null;
  if(LEGER){const Z=etat.Vz;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i;V[k]=[bx0+i*g,by0+j*g,Z[k]];}}
  else for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const k=j*nx+i,x=bx0+i*g,y=by0+j*g;
    // descente seulement dans la zone et sur un anneau d'un nœud autour
    let need=zin[k];
    if(!need)for(let dj=-1;dj<=1&&!need;dj++)for(let di=-1;di<=1;di++){
      const ii=i+di,jj=j+dj;if(ii<0||jj<0||ii>=nx||jj>=ny)continue;if(zin[jj*nx+ii]){need=1;break;}}
    const z=need?(zg?zg[k]:drop.tip(x,y)):-1/0;
    V[k]=[x,y,z];
    inside[k]=(zin[k]&&inWin(z))?1:0;
  }
  // V0.99.3 (Fred) : « Ignorer les trous » — un creux FERMÉ de la surface outil (nœuds de la
  // zone sous le bas de la fenêtre, entourés de nœuds dans la fenêtre) de Ø au plus o.holeMax
  // est bouché à la cote la plus haute de son pourtour : ni front, ni anneaux autour, la boule
  // passe par-dessus sans y plonger (descente outil = max(descente réelle, bouchon)).
  if(!LEGER&&isFinite(+o.holeMax)&&+o.holeMax>0){
    const hm=+o.holeMax,seen=new Uint8Array(nv),plug=new Float32Array(nv).fill(NaN);
    let nPlug=0;
    for(let s0=0;s0<nv;s0++){
      if(seen[s0]||inside[s0]||!zin[s0]||!(V[s0][2]>-1/0)||!(V[s0][2]<zbW))continue;
      const comp=[s0];seen[s0]=1;let open=false,rim=-1/0,x0=1/0,x1=-1/0,y0=1/0,y1=-1/0;
      for(let q=0;q<comp.length;q++){const k=comp[q],i=k%nx,j=(k-i)/nx;
        if(V[k][0]<x0)x0=V[k][0];if(V[k][0]>x1)x1=V[k][0];if(V[k][1]<y0)y0=V[k][1];if(V[k][1]>y1)y1=V[k][1];
        if(i===0||j===0||i===nx-1||j===ny-1){open=true;continue;}
        const nb=[k-1,k+1,k-nx,k+nx];
        for(let t=0;t<4;t++){const w=nb[t];
          if(inside[w]){ if(V[w][2]>rim)rim=V[w][2]; continue; }
          if(!zin[w]||!(V[w][2]>-1/0)||!(V[w][2]<zbW)){open=true;continue;} // bord de zone ou bosse : pas un trou
          if(!seen[w]){seen[w]=1;comp.push(w);}}}
      if(open||!(rim>-1/0))continue;
      if(Math.max(x1-x0,y1-y0)>hm+1e-9)continue;
      comp.forEach(function(k){plug[k]=rim;V[k][2]=rim;inside[k]=1;});
      nPlug++;
    }
    diag.holes=nPlug;
    if(nPlug)plugF=plug;
  }
  if(LEGER&&etat.plug)plugF=etat.plug;
  if(plugF){const plug=plugF; // descente outil = max(descente réelle, bouchon)
    const tip0=drop.tip;
    drop.tip=function(x,y){
      const t=tip0(x,y);
      const fi=(x-bx0)/g,fj=(y-by0)/g,i=Math.floor(fi),j=Math.floor(fj);
      let p=-1/0;
      for(let dj=0;dj<=1;dj++)for(let di=0;di<=1;di++){const ii=i+di,jj=j+dj;
        if(ii<0||jj<0||ii>=nx||jj>=ny)continue;const v=plug[jj*nx+ii];if(v>p)p=v;}
      return p>t?p:t;
    };
  }
  // V0.99.5 (Fred) : brut restant = LIMITE INTÉRIEURE — la zone est réduite,
  // avant tout calcul, aux nœuds où l'outil enlève encore de la matière (o.restEng) et à
  // ceux à moins de la marge ; les passes suivent la forme de cette zone (boucles continues)
  // au lieu d'être découpées après coup (une remontée à chaque traversée).
  // (Un rectangle arrondi par zone a été essayé : un seul grand rectangle sur SIRAP-14-002,
  // 69 m de coupe et 58 min au lieu de 49 m et 41 min — non retenu.)
  if(!LEGER&&typeof o.restPret==='function'){
    // précédentes pas encore finies (worker lancé en avance) : attendre leurs parcours
    if(faoScEquipe&&faoScEquipe.attend)yield {faoEquipe:{q:'prec'}};
    const z=o.restPret();o=Object.assign({},o,{restEng:z?z.eng:null,restMarge:z?z.marge:0});
  }
  if(!LEGER&&typeof o.restEng==='function'){
    const mg=Math.max(0,isFinite(+o.restMarge)?+o.restMarge:1);
    // lissage (Fred) : fermeture de rayon cl (zones voisines réunies, creux comblés), puis
    // flou gaussien σ de la frontière ; seuil abaissé de 0,6 σ pour ne pas rogner les bosses
    const cl=isFinite(+o.restClose)?Math.max(0,+o.restClose):D/2,sg=isFinite(+o.restSmooth)?Math.max(0,+o.restSmooth):1;
    const rOut=mg+cl+2*g,BIG=rOut+g,dist=new Float32Array(nv).fill(BIG);
    const w=Math.ceil(rOut/g);let nEng=0;
    for(let k=0;k<nv;k++){
      if(!inside[k]||!o.restEng(V[k][0],V[k][1],V[k][2]))continue;
      nEng++;const i=k%nx,j=(k-i)/nx;
      for(let dj=-w;dj<=w;dj++){const jj=j+dj;if(jj<0||jj>=ny)continue;
        for(let di=-w;di<=w;di++){const ii=i+di;if(ii<0||ii>=nx)continue;
          const d=g*Math.hypot(di,dj);const q=jj*nx+ii;if(d<dist[q])dist[q]=d;}}
    }
    {
      // V1.8.43 (Fred, 18/12 : « Pourquoi, uniquement ici, la boule se dégage de l'arête? », « Des
      // vagues dans le rayon ») : le dehors de la limite (ou de la fenêtre Z) compte comme zone dans
      // la fermeture — une bande de moins de cl (½ Ø) entre le brut restant et la limite est finie
      // aussi. Avant, la zone s'arrêtait à 1 mm de l'arête d'un seul côté (la maille de la carte du
      // brut n'y tombe pas pareil) et touchait l'arête dans le coin : crochet recopié par les passes.
      const m1=new Uint8Array(nv);for(let k=0;k<nv;k++)m1[k]=(!inside[k]||dist[k]<=mg+cl)?1:0;
      // distance au dehors de la dilatation (≤ cl + 2 g), depuis les nœuds dehors qui la bordent
      const r2=cl+2*g,w2=Math.ceil(r2/g),d2=new Float32Array(nv);
      for(let k=0;k<nv;k++)d2[k]=m1[k]?r2+g:0;
      for(let k=0;k<nv;k++){
        if(m1[k])continue;const i=k%nx,j=(k-i)/nx;
        let edge=false;for(let dj=-1;dj<=1&&!edge;dj++)for(let di=-1;di<=1;di++){const ii=i+di,jj=j+dj;
          if(ii>=0&&jj>=0&&ii<nx&&jj<ny&&m1[jj*nx+ii]){edge=true;break;}}
        if(!edge)continue;
        for(let dj=-w2;dj<=w2;dj++){const jj=j+dj;if(jj<0||jj>=ny)continue;
          for(let di=-w2;di<=w2;di++){const ii=i+di;if(ii<0||ii>=nx)continue;const q=jj*nx+ii;
            if(!m1[q])continue;const d=g*Math.hypot(di,dj);if(d<d2[q])d2[q]=d;}}
      }
      // champ F = distance au dehors − cl (≥ 0 : dans la zone fermée), puis flou
      let F=new Float32Array(nv);for(let k=0;k<nv;k++)F[k]=Math.min(d2[k],r2)-cl;
      if(sg>0){
        const sn=sg/g,W=Math.max(1,Math.ceil(2.5*sn)),wt=[];let ws=0;
        for(let q=-W;q<=W;q++){const v=Math.exp(-0.5*q*q/(sn*sn));wt.push(v);ws+=v;}
        for(let q=0;q<wt.length;q++)wt[q]/=ws;
        const T2=new Float32Array(nv);
        for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let v=0;for(let q=-W;q<=W;q++){const ii=Math.min(nx-1,Math.max(0,i+q));v+=F[j*nx+ii]*wt[q+W];}T2[j*nx+i]=v;}
        for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){let v=0;for(let q=-W;q<=W;q++){const jj=Math.min(ny-1,Math.max(0,j+q));v+=T2[jj*nx+i]*wt[q+W];}F[j*nx+i]=v;}
      }
      const th=-0.6*sg;
      restF=F;restTh=th;
      for(let k=0;k<nv;k++)if(inside[k]&&!(F[k]>=th))inside[k]=0;
    }
    diag.restEng=nEng;
  }
  if(LEGER){inside.set(etat.inside);restF=etat.restF||null;restTh=+etat.restTh||0;}
  if(restF){ // limite intérieure du brut restant : le champ du chef
    const F=restF,th=restTh;
    const restAt=function(x,y){
      const fi=(x-bx0)/g,fj=(y-by0)/g,i=Math.floor(fi),j=Math.floor(fj);
      if(i<0||j<0||i>=nx-1||j>=ny-1)return false;
      const u=fi-i,v=fj-j,k=j*nx+i;
      const f=(F[k]*(1-u)+F[k+1]*u)*(1-v)+(F[k+nx]*(1-u)+F[k+nx+1]*u)*v;
      return f>=th;};
    const zPrev=zoneAt;
    zoneAt=function(x,y){return (!zPrev||zPrev(x,y))&&restAt(x,y);};
  }
  const zAt=function(x,y){return drop.tip(x,y);};
  const fin2=!(o.finFusion===0||o.finFusion==='0');
  let FsRest=null; // champs des restes (d_k − couvert_k), pour les pointes
  const loops=[]; // {g groupe, lvl niveau, iso, pts:[points de contact], closed, rest?}
  let couture=false;
  if(!LEGER){ // ---- préparation du chef (sections 2 à 5) : une aide légère reçoit son résultat
  // triangles : cellules dont les 4 nœuds ont une cote (diagonales alternées)
  const T=[];
  for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const a=j*nx+i,b=a+1,c=a+nx,d=c+1;
    if(!(V[a][2]>-1/0&&V[b][2]>-1/0&&V[c][2]>-1/0&&V[d][2]>-1/0))continue;
    if(((i+j)&1)===0){T.push([a,b,d]);T.push([a,d,c]);}
    else{T.push([a,b,c]);T.push([b,d,c]);}
  }
  const UP=[0,0,1];
  const N=new Array(nv);for(let i=0;i<nv;i++)N[i]=UP;
  diag.tris=T.length;
  yield moves;
  // fenêtre Z sans effet dans la zone (cas courant) : le bord ne dépend que
  // de la zone → pas de descente outil pendant la dichotomie
  let winCuts=false;
  for(let k=0;k<nv&&!winCuts;k++)if(zin[k]&&V[k][2]>-1/0&&!inWin(V[k][2]))winCuts=true;
  const membAt=function(x,y){
    if(zoneAt&&!zoneAt(x,y))return false;
    return winCuts?inWin(drop.tip(x,y)):true;
  };
  const vt=[];for(let i=0;i<nv;i++)vt.push([]);
  for(let i=0;i<T.length;i++){const t=T[i];vt[t[0]].push(i);vt[t[1]].push(i);vt[t[2]].push(i);}
  // --- 2. bord de la région : points de coupure par dichotomie ------------
  const cut=new Map(); // clé arête → {k,p}
  const ekey=function(a,b){return a<b?a*4194304+b:b*4194304+a;};
  const cutOf=function(a,b){
    const k=ekey(a,b);
    let c=cut.get(k);
    if(c)return c;
    // a dedans, b dehors
    const ia=inside[a]?a:b, ob=inside[a]?b:a;
    const A=V[ia],B=V[ob];
    let lo=0,hi=1;
    for(let it=0;it<10;it++){
      const m=(lo+hi)/2;
      if(membAt(A[0]+(B[0]-A[0])*m,A[1]+(B[1]-A[1])*m))lo=m; else hi=m;
    }
    const x=A[0]+(B[0]-A[0])*lo,y=A[1]+(B[1]-A[1])*lo;
    let z=drop.tip(x,y);if(!(z>-1/0))z=A[2];
    c={k:k,p:[x,y,z]};
    cut.set(k,c);
    return c;
  };
  // segments de bord (dans chaque triangle mixte) + bords de la grille
  const bsegs=[]; // {a:point de coupure, b:point de coupure, tri, mb?:[arête de bord]}
  const ecount=new Map();
  for(let i=0;i<T.length;i++){const t=T[i];
    if(!inside[t[0]]&&!inside[t[1]]&&!inside[t[2]])continue;
    for(let e=0;e<3;e++){const k=ekey(t[e],t[(e+1)%3]);ecount.set(k,(ecount.get(k)||0)+1);}}
  for(let i=0;i<T.length;i++){
    const t=T[i];
    const s=[inside[t[0]],inside[t[1]],inside[t[2]]];
    const ni=s[0]+s[1]+s[2];
    if(ni===0)continue;
    if(ni<3){
      let lone;
      if(ni===1)lone=s[0]?0:(s[1]?1:2); else lone=!s[0]?0:(!s[1]?1:2);
      const vl=t[lone],va=t[(lone+1)%3],vb=t[(lone+2)%3];
      const P=cutOf(vl,va),Q=cutOf(vl,vb);
      bsegs.push({a:P,b:Q,tri:i});
    }else{
      for(let e=0;e<3;e++){
        const a=t[e],b=t[(e+1)%3];
        if(ecount.get(ekey(a,b))===1){
          bsegs.push({a:{k:-1-a,p:V[a]},b:{k:-1-b,p:V[b]},tri:i,mb:[a,b]});
        }
      }
    }
  }
  if(!bsegs.length){diag.ms=Date.now()-t0;return moves;}
  // --- composantes du bord = fronts (union-find par clés partagées) ------
  const par=new Map();
  const find=function(k){let r=k;while(par.get(r)!==r)r=par.get(r);
    let x=k;while(par.get(x)!==r){const nx2=par.get(x);par.set(x,r);x=nx2;}return r;};
  const uni=function(a,b){if(!par.has(a))par.set(a,a);if(!par.has(b))par.set(b,b);
    const ra=find(a),rb=find(b);if(ra!==rb)par.set(ra,rb);};
  bsegs.forEach(function(s){uni(s.a.k,s.b.k);});
  const frontOf=new Map();let nF=0;
  const fseg=[];
  bsegs.forEach(function(s){const r=find(s.a.k);
    if(!frontOf.has(r)){frontOf.set(r,nF++);fseg.push([]);}
    fseg[frontOf.get(r)].push(s);});
  // fronts minuscules (îlots de quelques cellules : bruit) écartés
  const flen=fseg.map(function(ss){let l=0;ss.forEach(function(s){l+=Math.hypot(s.a.p[0]-s.b.p[0],s.a.p[1]-s.b.p[1],s.a.p[2]-s.b.p[2]);});return l;});
  let fronts=[];
  for(let f=0;f<nF;f++)if(flen[f]>=Math.max(2*step,D*0.5))fronts.push(f);
  diag.frontsAll=fronts.length;
  // V0.99.3 (Fred) : 12 fronts au plus avant — les 40 autres (trous du fond,
  // bossages) n'avaient ni anneaux ni champ, les isos de reste qui les touchaient restaient
  // ouvertes et étaient jetées : bande non usinée au pied de chaque paroi (3 100 mm² à plus
  // de 0,3 mm, jusqu'à 2,3 mm d'épaisseur). Tous les fronts : 65 mm², rien au-delà de 1 mm.
  // Garde-fou seulement contre une zone pathologique (un champ par front).
  const FMAX=400;
  if(fronts.length>FMAX){
    fronts.sort(function(a,b){return flen[b]-flen[a];});
    fronts=fronts.slice(0,FMAX);
  }
  // ordre : du plus bas au plus haut (cote moyenne du bord)
  const fz={};
  fronts.forEach(function(f){let s=0,n=0;fseg[f].forEach(function(gg){s+=gg.a.p[2]+gg.b.p[2];n+=2;});fz[f]=s/Math.max(1,n);});
  fronts.sort(function(a,b){return fz[a]-fz[b];});
  diag.fronts=fronts.length;
  // --- 3. champs de distance (FMM) par front, sur la surface outil --------
  const ptSeg=function(P,A,B){
    const ex=B[0]-A[0],ey=B[1]-A[1],ez=B[2]-A[2];
    const l2=ex*ex+ey*ey+ez*ez;
    let u=l2>0?((P[0]-A[0])*ex+(P[1]-A[1])*ey+(P[2]-A[2])*ez)/l2:0;
    if(u<0)u=0;else if(u>1)u=1;
    return Math.hypot(A[0]+ex*u-P[0],A[1]+ey*u-P[1],A[2]+ez*u-P[2]);
  };
  const fields=[];
  // V0.99.20 : facteur de lissage (Fred) = rayon (mm) du lissage des champs
  const lisR=faoScLissage(o);let lisNb=null,lisNbo=null;
  // V0.99.20 (Fred, comparaison avec Fusion 360) : finition « 2 » par
  // défaut — passes lissées en 3D, couture à deux fronts. o.finFusion===0 : parcours d'avant.
  diag.lissage=lisR||undefined;
  for(let fi=0;fi<fronts.length;fi++){
    const f=fronts[fi];
    const d=new Float64Array(nv).fill(1/0);
    fseg[f].forEach(function(s){
      const t=T[s.tri];
      for(let q=0;q<3;q++){
        const v=t[q];
        if(!inside[v])continue;
        const dd=ptSeg(V[v],s.a.p,s.b.p);
        if(dd<d[v])d[v]=dd;
      }
    });
    fseg[f].forEach(function(s){if(s.mb){d[s.mb[0]]=0;d[s.mb[1]]=0;}});
    faoScFMM(V,T,vt,d,inside);
    // nœuds extérieurs des triangles mixtes de CE front : valeur négative
    // (le champ traverse le bord → l'iso 0 = le bord lui-même)
    const neg=new Map();
    fseg[f].forEach(function(s){
      if(s.mb)return;
      const t=T[s.tri];
      for(let q=0;q<3;q++){
        const v=t[q];
        if(inside[v])continue;
        const dd=ptSeg(V[v],s.a.p,s.b.p);
        const o2=neg.get(v);
        if(o2===undefined||dd<o2)neg.set(v,dd);
      }
    });
    neg.forEach(function(dd,v){d[v]=-dd;});
    if(lisR>0){
      if(!lisNb){ // voisins de chaque nœud (CSR), une fois pour tous les fronts
        const deg=new Int32Array(nv+1);
        for(let i=0;i<nv;i++){const s=new Set();vt[i].forEach(function(ti){const t=T[ti];for(let q=0;q<3;q++)if(t[q]!==i)s.add(t[q]);});deg[i+1]=deg[i]+s.size;}
        lisNbo=deg;lisNb=new Int32Array(deg[nv]);
        for(let i=0;i<nv;i++){const s=new Set();vt[i].forEach(function(ti){const t=T[ti];for(let q=0;q<3;q++)if(t[q]!==i)s.add(t[q]);});let k=deg[i];s.forEach(function(j){lisNb[k++]=j;});}
      }
      fields.push(faoScSmoothField(d,lisNb,lisNbo,inside,lisR,g,V));
    }else fields.push(d);
    yield moves;
  }
  // --- 4. anneaux par front -------------------------------------------------
  const margin=step*0.5;
  const covered=new Array(fronts.length).fill(-1); // niveau couvert (mm)
  const interp=function(F,pt){const fa=F[pt.a],fb=F[pt.b];
    if(!(fa<1/0)||!(fb<1/0))return 1/0;
    return fa+(fb-fa)*pt.t;};
  const lenOf=function(pts){let l=0;for(let i=1;i<pts.length;i++)l+=Math.hypot(pts[i].p[0]-pts[i-1].p[0],pts[i].p[1]-pts[i-1].p[1],pts[i].p[2]-pts[i-1].p[2]);return l;};
  // fragments d'iso plus courts que ça (miettes de grille au ras d'un bord)
  // ignorés : une miette ouverte invalidait tout l'anneau (front arrêté)
  const minLoop=Math.max(step*3,2);
  const tolV=step*0.25;
  for(let fi=0;fi<fronts.length;fi++){
    const F=fields[fi];
    const bk=faoScBuckets(T,F,step);
    let fmax=0;for(let i=0;i<nv;i++)if(inside[i]&&F[i]<1/0&&F[i]>fmax)fmax=F[i];
    let ringCount=0;
    for(let k=0;;k++){
      // anneau 0 à 0,1 mm du bord : absorbe les écarts d'interpolation (normale,
      // corde) qui le feraient sortir de la zone de quelques centièmes
      const iso=k===0?Math.min(0.1,step*0.1):k*step;
      if(iso>fmax+1e-9)break;
      const ch=faoScIso(V,N,T,F,iso,bk(iso)).filter(function(c){return lenOf(c.pts)>=minLoop;});
      if(!ch.length)break;
      let valid=true,why=null;
      for(let c=0;c<ch.length&&valid;c++){
        if(!ch[c].closed){valid=false;why=['ouvert'];break;}
        const pts=ch[c].pts;
        for(let j=0;j<pts.length&&valid;j+=2){
          // TERRITOIRE (Voronoi géodésique) : l'anneau reste plus près de
          // son bord que de tout autre — les fronts se rencontrent au milieu.
          for(let gi=0;gi<fronts.length;gi++){
            if(gi===fi)continue;
            const dg=interp(fields[gi],pts[j]);
            if(dg<iso-tolV||dg<margin){valid=false;why=['territoire'];break;}
          }
          if(valid&&!inside[pts[j].a]&&!inside[pts[j].b]&&k>0){valid=false;why=['hors'];}
        }
      }
      // diag : niveau et motif d'arrêt du front
      if(!valid){(diag.stop=diag.stop||[]).push([k,why[0]]);break;}
      ch.forEach(function(c){loops.push({g:fi,lvl:k,iso:iso,pts:c.pts,closed:true});});
      covered[fi]=k*step;
      ringCount++;
      if(ringCount%8===0)yield moves;
    }
    diag.rings.push(ringCount);
  }
  // --- 5. zones restantes : lentilles concentriques ----------------------
  // V0.99.20 : à deux fronts, COUTURE façon Fusion (anneaux coupés + passage sur la ligne
  // de rencontre) au lieu des lentilles et de leurs pointes aller-retour
  couture=fin2&&fronts.length===2;
  {
    const dL=new Float64Array(nv).fill(1/0);
    let any=false;
    for(let i=0;i<nv;i++){
      let m=1/0;
      for(let fi=0;fi<fronts.length;fi++){
        const c=covered[fi]<0?0:covered[fi];
        const v=fields[fi][i]-c;
        if(v<m)m=v;
      }
      dL[i]=m;
      if(inside[i]&&m>0&&m<1/0)any=true;
    }
    if(any){
      // composantes connexes des sommets restants (dL>0) pour Mx par zone
      const comp=new Int32Array(nv).fill(-1);
      const Mx=[],zoneCou=[];
      for(let i=0;i<nv;i++){
        if(comp[i]>=0||!inside[i]||!(dL[i]>0)||!(dL[i]<1/0))continue;
        const id=Mx.length;Mx.push(0);
        const st=[i];comp[i]=id;
        while(st.length){
          const u=st.pop();
          if(dL[u]>Mx[id])Mx[id]=dL[u];
          const tl=vt[u];
          for(let k=0;k<tl.length;k++){const t=T[tl[k]];
            for(let q=0;q<3;q++){const w=t[q];
              if(comp[w]<0&&inside[w]&&dL[w]>0&&dL[w]<1/0){comp[w]=id;st.push(w);}}}
        }
      }
      diag.zonesRest=Mx.length;diag.mx=Mx.map(function(v){return +v.toFixed(2);});
      {// aire de chaque zone (nœuds × maille²) et épaisseur moyenne de reste
        const cnt=new Float64Array(Mx.length),sm=new Float64Array(Mx.length);
        for(let i=0;i<nv;i++)if(comp[i]>=0){cnt[comp[i]]++;sm[comp[i]]+=dL[i];}
        diag.zA=Array.from(cnt).map(function(c){return Math.round(c*g*g);});
        diag.zM=Array.from(sm).map(function(s,i){return +(s/Math.max(1,cnt[i])).toFixed(2);});
        // COUTURE ou LENTILLES, zone par zone, comme Fusion : bande MINCE (épaisseur moyenne
        // de reste ≤ ½ rayon d'outil) → anneaux
        // coupés + couture ; zone ÉPAISSE (coins de la cavité d'exemple, 2,4 mm) →
        // lentilles concentriques (Fusion y fait des lentilles : Exemples/cav.txt).
        sm.forEach(function(s,i){zoneCou[i]=couture&&s/Math.max(1,cnt[i])<=0.5*R;});
        diag.couture=zoneCou.map(function(b){return b?1:0;});}
      // niveaux par zone : Δ = Mx/(n+½), n = ceil(Mx/pas − ½)
      const lv=new Map();
      Mx.forEach(function(mx,id){
        // COUTURE (façon Fusion) : la crête du reste est finie par un passage le long de
        // la ligne de rencontre ; les lentilles ne remplissent que l'écart anneau → crête
        // (niveaux m·Δ, Δ = Mx/(n+1) ≤ pas) — aucune là où le reste est plus mince qu'un pas.
        if(zoneCou[id])return; // zone finie par la couture
        const n=Math.ceil(mx/step-0.5);
        if(n<1)return;
        const dl=mx/(n+0.5);
        for(let m=1;m<=n;m++){const key=(m*dl).toFixed(6);
          if(!lv.has(key))lv.set(key,{iso:m*dl,m:m,zones:new Set()});
          lv.get(key).zones.add(id);}
      });
      const isoList=Array.from(lv.values()).sort(function(a,b){return a.iso-b.iso;});
      // champs décalés (une copie par front) pour l'iso EXACTE du minimum
      const Fs=FsRest=fields.map(function(F,fi){const c=covered[fi]<0?0:covered[fi];
        const G=new Float64Array(nv);for(let i=0;i<nv;i++)G[i]=F[i]-c;return G;});
      // point d'iso dans une zone finie par la couture (un des deux nœuds de son arête)
      const zOk=function(q){const a=comp[q.a],b=comp[q.b];return (a>=0&&zoneCou[a])||(b>=0&&zoneCou[b]);};
      if(couture&&zoneCou.some(Boolean)){
        // ligne de rencontre = iso 0 de (reste du front 0 − reste du front 1), gardée là où
        // il reste de la matière entre les deux derniers anneaux (d_L > 0,2 pas) ; les
        // trous courts (≤ 6 mm, dans la zone) sont franchis au contact plutôt que par une
        // remontée.
        const Gd=new Float64Array(nv);
        for(let i=0;i<nv;i++){const a=Fs[0][i],b=Fs[1][i];Gd[i]=(a<1/0&&b<1/0&&a>-1/0&&b>-1/0)?a-b:1/0;}
        const eps=0.2*step,gapMax=6,minRun=Math.max(2*step,1);
        const chs=faoScIso(V,N,T,Gd,0,null);
        const gSeam=fronts.length+Mx.length+3;
        // ANNEAUX COUPÉS À LA COUTURE (façon Fusion) : au-delà du dernier anneau fermé,
        // chaque front continue ses niveaux k·pas, coupés là où ils passent chez l'autre
        // front (Gd du mauvais signe) — passes ouvertes qui finissent pile sur la ligne de
        // rencontre ; plus aucune lentille.
        for(let fi=0;fi<2;fi++){
          const F=fields[fi],sg=fi===0?1:-1,bkF=faoScBuckets(T,F,step);
          const own=function(q){const a=interp(Fs[0],q),b=interp(Fs[1],q);return sg*(a-b)<=0;};
          for(let k=Math.round(covered[fi]/step)+1;k<100000;k++){
            const iso=k*step;let any2=false;
            faoScIso(V,N,T,F,iso,bkF(iso)).forEach(function(c){
              const P=c.pts,np=P.length;
              const kp=P.map(function(q){return (inside[q.a]||inside[q.b])&&own(q)&&zOk(q);});
              let i=0;
              while(i<np){if(!kp[i]){i++;continue;}let j=i;while(j<np&&kp[j])j++;
                const run=P.slice(i,j);
                // même groupe pour les deux fronts : le bout d'une passe coupée tombe pile
                // sur le début de la passe d'en face (même niveau, même point de couture)
                // → enchaînement en zigzag au contact, sans remontée
                if(lenOf(run)>=minRun){loops.push({g:fronts.length+Mx.length+1,lvl:k,iso:iso,pts:run,closed:c.closed&&i===0&&j===np,rest:1,coupe:1});any2=true;diag.coupes=(diag.coupes||0)+1;}
                i=j;}
            });
            if(!any2)break;
          }
        }
        chs.forEach(function(c){
          const P=c.pts,np=P.length;if(np<3)return;
          const val=P.map(function(q){return Math.min(interp(Fs[0],q),interp(Fs[1],q));});
          const ins=P.map(function(q){return !!(inside[q.a]||inside[q.b])&&zOk(q);});
          const sAt=new Float64Array(np);for(let i=1;i<np;i++)sAt[i]=sAt[i-1]+Math.hypot(P[i].p[0]-P[i-1].p[0],P[i].p[1]-P[i-1].p[1],P[i].p[2]-P[i-1].p[2]);
          const keep=new Uint8Array(np);for(let i=0;i<np;i++)keep[i]=(ins[i]&&val[i]>eps)?1:0;
          // trous courts comblés
          let i=0;
          while(i<np){if(keep[i]){i++;continue;}let j=i;while(j<np&&!keep[j])j++;
            const okGap=i>0&&j<np&&sAt[j]-sAt[i-1]<=gapMax&&ins.slice(i,j).every(Boolean);
            if(okGap)for(let k=i;k<j;k++)keep[k]=2;i=j;}
          let all=true;for(let k=0;k<np;k++)if(!keep[k]){all=false;break;}
          if(all&&c.closed){loops.push({g:gSeam,lvl:0,iso:0,pts:P,closed:true,rest:1,seam:1});diag.seam=(diag.seam||0)+1;return;}
          i=0;
          while(i<np){if(!keep[i]){i++;continue;}let j=i;while(j<np&&keep[j])j++;
            if(sAt[j-1]-sAt[i]>=minRun){loops.push({g:gSeam,lvl:0,iso:0,pts:P.slice(i,j),closed:false,rest:1,seam:1});diag.seam=(diag.seam||0)+1;}
            i=j;}
        });
      }
      // index : le min exact dans un triangle est dans [min des nœuds de dL,
      // min_k max des nœuds de F_k] (il peut DÉPASSER les valeurs aux nœuds)
      const BK=new Map();
      for(let ti=0;ti<T.length;ti++){
        const t=T[ti];
        let lo=Math.min(dL[t[0]],dL[t[1]],dL[t[2]]),hi=1/0;
        for(let k=0;k<Fs.length;k++){const m=Math.max(Fs[k][t[0]],Fs[k][t[1]],Fs[k][t[2]]);if(m<hi)hi=m;}
        if(!(hi<1/0)||!(lo>-1/0))continue;
        if(hi<=0)continue;
        const k0=Math.floor(Math.max(0,lo)/step),k1=Math.floor(hi/step);
        for(let k=k0;k<=k1;k++){let L=BK.get(k);if(!L){L=[];BK.set(k,L);}L.push(ti);}
      }
      const compOf=function(pts){
        for(let i=0;i<pts.length;i+=3){const q=pts[i];
          if(comp[q.a]>=0)return comp[q.a];if(comp[q.b]>=0)return comp[q.b];}
        return -1;
      };
      for(let q=0;q<isoList.length;q++){
        const it=isoList[q];
        const ch=faoScIsoMin(V,T,Fs,it.iso,BK.get(Math.floor(it.iso/step))||[]);
        ch.forEach(function(c){
          // micro-boucles (bosse de champ < quelques mm) : bruit, couvert par
          // les passes voisines — écartées
          if(!c.closed||lenOf(c.pts)<Math.max(4*step,2))return;
          const z=compOf(c.pts);
          if(z>=0&&!it.zones.has(z))return;
          loops.push({g:fronts.length+(z>=0?z:Mx.length),lvl:it.m,iso:it.iso,dl:it.iso/it.m,pts:c.pts,closed:true,rest:1});
          diag.rest++;
        });
        if(q%6===5)yield moves;
      }
    }
  }
  } // ---- fin de la préparation du chef
  let pLeger=null; // aide légère : points des passes du chef, en tableaux (remis en objets passe par passe, à la pose)
  if(LEGER){
    const M=etat.loops;pLeger={ab:M.ab,xyz:M.xyz,deb:[],n:[]};let k=0;
    M.meta.forEach(function(m){const lp=Object.assign({},m);delete lp.n;lp.pts=null;loops.push(lp);pLeger.deb.push(k);pLeger.n.push(m.n);k+=m.n;});
    FsRest=etat.FsRest||null;couture=!!etat.couture;
  }
  const ptsLeger=function(ix){ // points de contact de la passe ix (nœuds a, b de la grille et position)
    const ab=pLeger.ab,xyz=pLeger.xyz,n=pLeger.n[ix],pts=new Array(n);
    for(let q=0,k=pLeger.deb[ix];q<n;q++,k++)pts[q]={a:ab[2*k],b:ab[2*k+1],p:[xyz[3*k],xyz[3*k+1],xyz[3*k+2]]};
    return pts;
  };
  // --- 6. positions outil -------------------------------------------------
  // Point d'iso (sur la surface outil interpolée) → position outil : Z =
  // descente outil exacte au XY du point (la corde de grille passe sous une
  // surface convexe, au-dessus d'une concave). FALAISE (paroi quasi
  // verticale coupée en une seule maille) : la descente au XY interpolé
  // vaut le HAUT de la falaise — on recule alors vers le nœud bas de l'arête
  // jusqu'à ce que l'outil tienne à la cote du point (outil contre la paroi).
  const toolPt=function(q){
    const x=q.p[0],y=q.p[1],zi=q.p[2];
    // maille douce : le point d'iso est déjà sur la surface interpolée
    {const A=V[q.a],B=V[q.b],h=Math.hypot(B[0]-A[0],B[1]-A[1]);
      if(Math.abs(B[2]-A[2])<=4*Math.max(h,g*0.5))return {x:x,y:y,z:zAt(x,y)};}
    const zd=drop.tip(x,y);
    if(!(zd>-1/0))return {x:x,y:y,z:zi};
    if(zd<=zi+0.05)return {x:x,y:y,z:zd};
    const A=V[q.a],B=V[q.b],lo=A[2]<=B[2]?A:B;
    let s0=0,s1=1;
    for(let it=0;it<12;it++){const m=(s0+s1)/2;
      if(drop.tip(x+(lo[0]-x)*m,y+(lo[1]-y)*m)<=zi+0.01)s1=m;else s0=m;}
    const xm=x+(lo[0]-x)*s1,ym=y+(lo[1]-y)*s1;
    return {x:xm,y:ym,z:Math.max(zi,drop.tip(xm,ym)),cliff:1};
  };
  const simplify=function(P,tol){
    // Douglas-Peucker itératif 3D (boucle fermée : extrémités fixes)
    if(P.length<4)return P;
    const keep=new Uint8Array(P.length);keep[0]=1;keep[P.length-1]=1;
    const st=[[0,P.length-1]];
    while(st.length){
      const s=st.pop(),a=s[0],b=s[1];
      if(b<=a+1)continue;
      const A=P[a],B=P[b];
      const ex=B.x-A.x,ey=B.y-A.y,ez=B.z-A.z,l2=ex*ex+ey*ey+ez*ez;
      // V1.41.1 : Math.hypot (lent) seulement pour un point qui peut dépasser le plus éloigné trouvé — les autres sont
      // écartés sur le carré de leur distance, avec une marge mille fois plus large que l'arrondi : même point retenu
      let dm=-1,im=-1,d2m=-1;
      for(let i=a+1;i<b;i++){const p=P[i];
        let u=l2>0?((p.x-A.x)*ex+(p.y-A.y)*ey+(p.z-A.z)*ez)/l2:0;if(u<0)u=0;else if(u>1)u=1;
        const qx=A.x+ex*u-p.x,qy=A.y+ey*u-p.y,qz=A.z+ez*u-p.z;
        if(qx*qx+qy*qy+qz*qz<d2m)continue;
        const d=Math.hypot(qx,qy,qz);
        if(d>dm){dm=d;im=i;d2m=d*d*(1-1e-12);}}
      if(dm>tol){keep[im]=1;st.push([a,im],[im,b]);}
    }
    const out=[];for(let i=0;i<P.length;i++)if(keep[i])out.push(P[i]);
    return out;
  };
  const tol=0.003;
  // Lissage XY d'une boucle fermée : ré-échantillonnage 0,4 mm puis noyau
  // gaussien σ ≈ 0,8 mm (bruit d'interpolation à l'échelle du maillage
  // raffiné, ±0,1-0,3 mm) — la forme (rayon ≫ σ) est conservée ; Z recalculé
  // par descente outil ensuite (jamais de surcoupe).
  // V0.99.20 (Fred, congés R3,3 « tortueux » comparés à Fusion) : lissage EN 3D. Le lissage
  // XY puis descente verticale coupait le virage d'un congé creux vu de dessus : la descente
  // y tombait dans le creux (cran de 0,2 à 0,25 mm à chaque congé, sur chaque anneau), et
  // l'abscisse XY écrasait les parois raides. Ici : abscisse 3D, noyau gaussien σ 0,8 mm sur
  // x, y, z, puis chaque point est reposé sur la surface outil au POINT LE PLUS PROCHE
  // (Gauss-Newton sur la hauteur zAt), Z = zAt (jamais de surcoupe, comme avant).
  const projSurf=function(sx,sy,sz){
    let x=sx,y=sy;const h=Math.max(0.02,g*0.2);
    for(let it=0;it<6;it++){
      const z=zAt(x,y),zx1=zAt(x+h,y),zx0=zAt(x-h,y),zy1=zAt(x,y+h),zy0=zAt(x,y-h);
      if(!(z>-1/0&&zx1>-1/0&&zx0>-1/0&&zy1>-1/0&&zy0>-1/0))break;
      const gx=(zx1-zx0)/(2*h),gy=(zy1-zy0)/(2*h);
      const rx=x-sx,ry=y-sy,rz=z-sz;
      const bx=-(rx+gx*rz),by=-(ry+gy*rz);
      const a11=1+gx*gx,a12=gx*gy,a22=1+gy*gy,det=a11*a22-a12*a12;
      if(!(det>1e-12))break;
      let dx=(a22*bx-a12*by)/det,dy=(a11*by-a12*bx)/det;
      const dl=Math.hypot(dx,dy);if(dl>0.5){dx*=0.5/dl;dy*=0.5/dl;}
      x+=dx;y+=dy;if(dl<1e-4)break;
    }
    return [x,y];
  };
  const smoothLoop3=function(P){
    const n0=P.length-1;
    if(n0<4)return P;
    let Ltot=0;const cum=[0];
    for(let i=1;i<=n0;i++){Ltot+=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y,P[i].z-P[i-1].z);cum.push(Ltot);}
    if(!(Ltot>3))return P;
    const n=Math.max(8,Math.round(Ltot/0.3));
    const R2=[];let k=0;
    for(let j=0;j<n;j++){const sv=Ltot*j/n;
      while(k<n0-1&&cum[k+1]<sv)k++;
      const sl=cum[k+1]-cum[k],u=sl>0?(sv-cum[k])/sl:0;
      R2.push({x:P[k].x+(P[k+1].x-P[k].x)*u,y:P[k].y+(P[k+1].y-P[k].y)*u,z:P[k].z+(P[k+1].z-P[k].z)*u});}
    const dsr=Ltot/n,sig=0.8/dsr,W=Math.min(Math.floor(n/2)-1,Math.ceil(sig*2.5)),w=[];let ws=0;
    for(let q=-W;q<=W;q++){const v=Math.exp(-0.5*q*q/(sig*sig));w.push(v);ws+=v;}
    const out=[];
    for(let j=0;j<n;j++){let x=0,y=0,z=0;
      for(let q=-W;q<=W;q++){const p=R2[((j+q)%n+n)%n],v=w[q+W];x+=p.x*v;y+=p.y*v;z+=p.z*v;}
      x/=ws;y/=ws;z/=ws;
      const pr=projSurf(x,y,z);let X=pr[0],Y=pr[1];
      if(zoneAt&&!zoneAt(X,Y)){X=R2[j].x;Y=R2[j].y;}
      let Z=zAt(X,Y);if(!(Z>-1/0)){X=R2[j].x;Y=R2[j].y;Z=R2[j].z;}
      out.push({x:X,y:Y,z:Z});}
    out.push({x:out[0].x,y:out[0].y,z:out[0].z});
    return out;
  };
  const smoothLoop=function(P){
    if(fin2)return smoothLoop3(P);
    const n0=P.length-1;
    if(n0<4)return P;
    let Ltot=0;const cum=[0];
    for(let i=1;i<=n0;i++){Ltot+=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y);cum.push(Ltot);}
    if(!(Ltot>3))return P;
    const ds=0.4,n=Math.max(8,Math.round(Ltot/ds));
    const R2=[];let k=0;
    for(let j=0;j<n;j++){const sv=Ltot*j/n;
      while(k<n0-1&&cum[k+1]<sv)k++;
      const sl=cum[k+1]-cum[k],u=sl>0?(sv-cum[k])/sl:0;
      R2.push({x:P[k].x+(P[k+1].x-P[k].x)*u,y:P[k].y+(P[k+1].y-P[k].y)*u,z:P[k].z+(P[k+1].z-P[k].z)*u});}
    const dsr=Ltot/n;
    const gauss=function(sigMM){
      const sig=sigMM/dsr,W=Math.min(Math.floor(n/2)-1,Math.ceil(sig*2.5)),w=[];let ws=0;
      for(let q=-W;q<=W;q++){const v=Math.exp(-0.5*q*q/(sig*sig));w.push(v);ws+=v;}
      const o2=new Array(n);
      for(let j=0;j<n;j++){let x=0,y=0;
        for(let q=-W;q<=W;q++){const p=R2[((j+q)%n+n)%n],v=w[q+W];x+=p.x*v;y+=p.y*v;}
        o2[j]={x:x/ws,y:y/ws};}
      return o2;
    };
    // (V0.99.20 : le facteur de lissage de Fred n'agit PAS ici — un lissage XY
    // plus fort des anneaux les fait se croiser sur les flancs raides, où un
    // petit écart à plat est un grand écart en Z : 0,3 m → 1,85 m de passes
    // superposées sur une pièce de Fred. Il lisse le CHAMP de distance, plus haut.)
    const A=gauss(0.8);
    // Lissage ADAPTATIF : une boucle posée sur une arête vive convexe (bord de
    // cavité) voit sa position outil osciller (±0,4 mm, période ~5 mm — un
    // contact sur l'arête = tout un éventail de normales). Là où le bruit
    // résiduel |brut − A| moyen sur ±2 mm dépasse 0,05 mm, on bascule
    // progressivement vers un noyau large (σ 2 mm).
    const res=new Float64Array(n);for(let j=0;j<n;j++)res[j]=Math.hypot(R2[j].x-A[j].x,R2[j].y-A[j].y);
    const Wm=Math.max(1,Math.round(2/dsr));
    const rm=new Float64Array(n);{let acc=0;for(let q=-Wm;q<=Wm;q++)acc+=res[((q%n)+n)%n];
      for(let j=0;j<n;j++){rm[j]=acc/(2*Wm+1);acc+=res[(j+Wm+1)%n]-res[((j-Wm)%n+n)%n];}}
    let noisy=false;for(let j=0;j<n;j++)if(rm[j]>0.05){noisy=true;break;}
    const B=noisy?gauss(2.0):null;
    const out=[];
    for(let j=0;j<n;j++){let x=A[j].x,y=A[j].y;
      if(B){const wB=Math.max(0,Math.min(1,(rm[j]-0.05)/0.1));x=x*(1-wB)+B[j].x*wB;y=y*(1-wB)+B[j].y*wB;}
      // le lissage contracte la boucle vers son centre de courbure : un
      // anneau qui longe un îlot pourrait y entrer — point brut dans ce cas
      if(zoneAt&&!zoneAt(x,y)&&!zoneAt(x+0.05,y)&&!zoneAt(x-0.05,y)&&!zoneAt(x,y+0.05)&&!zoneAt(x,y-0.05)){x=R2[j].x;y=R2[j].y;}
      let z=zAt(x,y);if(!(z>-1/0))z=R2[j].z;
      out.push({x:x,y:y,z:z});}
    out.push({x:out[0].x,y:out[0].y,z:out[0].z});
    return out;
  };
  // Boucle qui touche une falaise (V0.99.20) : elle n'était PAS lissée du tout — or presque
  // tous les anneaux des flancs touchent une paroi raide quelque part (crans à chaque congé).
  // Lissage point par point, sans rééchantillonnage (σ 0,8 mm, abscisse 3D) : point de
  // falaise = contre la paroi, XY gardé, Z adouci (jamais sous la descente outil) ; autre
  // point = lissé en 3D puis reposé au plus proche sur la surface outil, Z = descente.
  const smoothMixed=function(P,open){
    const n=P.length;if(n<5)return P;
    const s=new Float64Array(n);for(let i=1;i<n;i++)s[i]=s[i-1]+Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y,P[i].z-P[i-1].z);
    const L=s[n-1];if(!(L>(open?1:3)))return P;
    const sig=0.8,W=sig*2.5,m=open?n:n-1,out=P.slice();
    for(let i=0;i<m;i++){
      // passe ouverte : extrémités fixes (elles tombent sur la couture), noyau tronqué
      if(open&&(i===0||i===n-1))continue;
      let x=0,y=0,z=0,ws=0;
      for(const dir of [-1,1])for(let k=dir>0?1:0;k<m;k++){
        let j=i+dir*k;
        if(open){if(j<0||j>=n)break;}else j=((j%m)+m)%m;
        let ds=Math.abs(s[j]-s[i]);if(!open)ds=Math.min(ds,L-ds);if(ds>W)break;
        const w=Math.exp(-0.5*ds*ds/(sig*sig));x+=P[j].x*w;y+=P[j].y*w;z+=P[j].z*w;ws+=w;}
      if(!(ws>0))continue;x/=ws;y/=ws;z/=ws;
      if(P[i].cliff){const zd=drop.tip(P[i].x,P[i].y);out[i]={x:P[i].x,y:P[i].y,z:(zd>-1/0&&z<zd)?zd:z,cliff:1};continue;}
      const pr=projSurf(x,y,z);let X=pr[0],Y=pr[1];
      if(zoneAt&&!zoneAt(X,Y)){X=P[i].x;Y=P[i].y;}
      // ne pas glisser dans une falaise : la descente au nouveau XY doit rester douce
      const Z=zAt(X,Y),Zd=drop.tip(X,Y);
      if(!(Z>-1/0)||!(Zd>-1/0)||Zd>Z+0.05){continue;}
      out[i]={x:X,y:Y,z:Z};
    }
    if(!open)out[m]={x:out[0].x,y:out[0].y,z:out[0].z,cliff:out[0].cliff};
    return out;
  };
  // V1.7.7 (Fred, 08/12, SIRAP-14-002, nervures R3,3 : « Il faut que la transition soit plus
  // fluide, comme dans les coins ») : POINTES EN V arrondies. Dans une nervure étroite, les
  // anneaux venus des deux flancs se rejoignent sur l'axe en V aigu (la boule y fait demi-
  // tour sur place) ; dans les grands coins, ils tournent en arc. Chaque V (vu de dessus) est
  // remplacé par une courbe tangente aux deux branches, de rayon au plus ~ρ au sommet.
  // Un arrondi éloigne le sommet de la passe précédente : sur l'axe, l'écart entre deux
  // passes s'ouvre (SIRAP-14-002 : jusqu'à 1 mm, crête de 0,19 mm). Fred (08/12) a choisi
  // « arrondi + axe » : les sommets d'origine des V arrondis, d'anneau en anneau, forment
  // une PASSE D'AXE ajoutée après eux (vAxes, plus bas). L'arrondi ne s'approche jamais à
  // moins d'un demi-pas de la passe précédente (pas de croisement). Z = surface outil
  // (jamais de surcoupe) ; aucun point dans une falaise, hors zone ou sur pente raide.
  const rhoV=Math.max(D/4,faoScLissage(o),step*2);
  // points finaux de chaque niveau (groupe:niveau), grille XY 1 mm, pour la contrainte
  const lvlPts=new Map(),vTips=[];
  const lvlAdd=function(lp,P){if(!lp||!(lp.lvl>=0))return;const key=lp.g+':'+lp.lvl;let G=lvlPts.get(key);
    if(!G){G=new Map();lvlPts.set(key,G);}
    for(let i=0;i<P.length;i++){const p=P[i],k=Math.floor(p.x)*100003+Math.floor(p.y);let c=G.get(k);if(!c)G.set(k,c=[]);c.push(p);}};
  const lvlDist=function(G,p,rmax){let b=1/0;const ci=Math.floor(p.x),cj=Math.floor(p.y),w=Math.ceil(rmax);
    for(let a=-w;a<=w;a++)for(let c=-w;c<=w;c++){const L=G.get((ci+a)*100003+cj+c);if(!L)continue;
      for(let q=0;q<L.length;q++){const r=L[q],d=(r.x-p.x)*(r.x-p.x)+(r.y-p.y)*(r.y-p.y)+(r.z-p.z)*(r.z-p.z);if(d<b)b=d;}}
    return Math.sqrt(b);};
  const roundV=function(P,open,lp){
    const n=P.length;if(n<6||o.vRond===0)return P; // vRond:0 = parcours d'avant (tests)
    // niveau précédent du même groupe : sans lui (bord de zone), pas d'arrondi
    const Gp=(lp&&lp.lvl>0)?lvlPts.get(lp.g+':'+(lp.lvl-1)):null;if(!Gp)return P;
    const m=open?n:n-1; // boucle fermée : dernier = premier
    const s=new Float64Array(n);for(let i=1;i<n;i++)s[i]=s[i-1]+Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y);
    const L=s[n-1];if(!(L>4*rhoV))return P;
    // point à l'abscisse XY sv (boucle : modulo L)
    const at=function(sv){
      if(open){if(sv<=0)return P[0];if(sv>=L)return P[n-1];}else sv=((sv%L)+L)%L;
      let lo=0,hi=n-1;while(hi-lo>1){const md=(lo+hi)>>1;if(s[md]<=sv)lo=md;else hi=md;}
      const u=s[hi]>s[lo]?(sv-s[lo])/(s[hi]-s[lo]):0;
      return {x:P[lo].x+(P[hi].x-P[lo].x)*u,y:P[lo].y+(P[hi].y-P[lo].y)*u};
    };
    const dev=function(i,d){const a=at(s[i]-d),b=P[i],c=at(s[i]+d);
      const ux=b.x-a.x,uy=b.y-a.y,vx=c.x-b.x,vy=c.y-b.y,lu=Math.hypot(ux,uy),lv=Math.hypot(vx,vy);
      if(!(lu>1e-6&&lv>1e-6))return 0;
      return Math.acos(Math.max(-1,Math.min(1,(ux*vx+uy*vy)/(lu*lv))));};
    // déviation sur ±δ : un arc de rayon ρ dévie de 2δ/ρ ; au-delà de 1,3× = virage trop serré
    const dl=Math.min(0.5,rhoV*0.4),thr=1.3*2*dl/rhoV;
    const dv=new Float64Array(m);for(let i=0;i<m;i++)dv[i]=(open&&(s[i]<dl||s[i]>L-dl))?0:(P[i].cliff?0:dev(i,dl));
    const cand=[];
    const dS=function(i,j){const d=Math.abs(s[i]-s[j]);return open?d:Math.min(d,L-d);};
    for(let i=0;i<m;i++){if(!(dv[i]>thr))continue;
      let mx=true;
      for(const dir of [-1,1])for(let k=1;k<m&&mx;k++){let j=i+dir*k;
        if(open){if(j<0||j>=m)break;}else j=((j%m)+m)%m;
        if(dS(i,j)>=rhoV)break;
        if(dv[j]>dv[i]||(dir>0&&dv[j]===dv[i]))mx=false;}
      if(mx)cand.push(i);}
    if(!cand.length)return P;
    const reps=[]; // {s0, s1, pts}
    for(const i of cand){
      // angle des branches mesuré plus loin (2ρ) : déviation totale θ
      const th=dev(i,Math.min(2*rhoV,L/6));if(!(th>0.3))continue;
      let t=Math.min(rhoV*Math.tan(th/2)*1.6,3*rhoV,L/6);
      if(open)t=Math.min(t,s[i]-0.05,L-s[i]-0.05);
      let ok=null;
      const rmax=3*step+2*rhoV;
      const dTip=lvlDist(Gp,P[i],rmax),dLo=Math.min(0.5*step,dTip*0.8);
      if(!(dTip<1/0))continue;
      for(let tr=0;tr<10&&t>0.15;tr++,t*=0.75){
        const A=at(s[i]-t),B=at(s[i]+t),C=P[i];
        const k=Math.max(4,Math.ceil(2*t/0.3)),pts=[];let bad=false;
        for(let q=0;q<=k;q++){const u=q/k,w0=(1-u)*(1-u),w1=2*u*(1-u),w2=u*u;
          const x=w0*A.x+w1*C.x+w2*B.x,y=w0*A.y+w1*C.y+w2*B.y;
          if(zoneAt&&!zoneAt(x,y)){bad=true;break;}
          const Z=zAt(x,y),Zd=drop.tip(x,y);
          if(!(Z>-1/0)||!(Zd>-1/0)||Zd>Z+0.05){bad=true;break;}
          // pente douce seulement (< 35°) : sur une paroi raide, deux passes voisines sont
          // proches vue de dessus, un arrondi XY les croiserait ; le pied d'un congé creux
          // vertical (R3,3 pour une boule R3) reste suivi au plus près
          const hh=0.15,gx=(zAt(x+hh,y)-zAt(x-hh,y))/(2*hh),gy=(zAt(x,y+hh)-zAt(x,y-hh))/(2*hh);
          if(!(gx*gx+gy*gy<0.49)){bad=true;break;}
          if(q===0||q===k)continue;
          const pp={x:x,y:y,z:Math.max(Z,Zd)};
          const dP=lvlDist(Gp,pp,rmax);
          if(dP<dLo){bad=true;break;} // jamais sur la passe précédente (pas de croisement)
          pts.push(pp);}
        if(!bad){ok={s0:s[i]-t,s1:s[i]+t,pts:pts,tip:{x:P[i].x,y:P[i].y,z:P[i].z},arc:[{x:A.x,y:A.y}].concat(pts,[{x:B.x,y:B.y}])};break;}
      }
      if(ok)reps.push(ok);
    }
    if(!reps.length)return P;
    reps.sort(function(a,b){return a.s0-b.s0;});
    // arrondis qui se chevauchent : on garde le premier
    const R2=[];for(const r of reps){const lst=R2[R2.length-1];if(lst&&r.s0<lst.s1)continue;R2.push(r);}
    if(!open&&R2.length>1){const f=R2[0],l=R2[R2.length-1];if(l.s1-L>f.s0)R2.pop();}
    diag.vRonds=(diag.vRonds||0)+R2.length;
    R2.forEach(function(r){vTips.push({x:r.tip.x,y:r.tip.y,z:r.tip.z,g:lp.g,lvl:lp.lvl,arc:r.arc});});
    const inR=function(sv){for(const r of R2){if(sv>r.s0&&sv<r.s1)return r;const w=sv+L,w2=sv-L;
      if(!open&&((w>r.s0&&w<r.s1)||(w2>r.s0&&w2<r.s1)))return r;}return null;};
    const out=[],done=new Set();
    for(let i=0;i<m;i++){const r=inR(s[i]);
      if(!r){out.push(P[i]);continue;}
      if(!done.has(r)){done.add(r);for(const p of r.pts)out.push(p);}}
    if(open)out.push(P[n-1]);
    if(!open){
      // une boucle fermée commence sur son premier point gardé
      out.push({x:out[0].x,y:out[0].y,z:out[0].z,cliff:out[0].cliff});
    }
    return out;
  };
  // V1.7.7 : COURBES INTERMÉDIAIRES — chaque sommet d'origine d'un V arrondi est relié au
  // sommet le plus proche du niveau suivant du même groupe (≤ 2,5 mm ou 4 pas). Deux arcs
  // voisins de même rayon s'écartent près du sommet (SIRAP : jusqu'à 1 mm). Fred (08/12) :
  // « reprendre à l'endroit des manques suivant une courbe // aux 2 à côté » — des courbes
  // moyennes des deux arcs (parallèles à eux), seulement là où un point reste à plus de
  // 0,6 pas de toute passe. Une passe droite sur l'axe (essayée) croisait les arcs : stries.
  // Z = surface outil, jamais dans une falaise, hors zone ou sur pente raide. Passes
  // ouvertes après les anneaux, enchaînées au contact (glissement), départ au plus près.
  const vAxes=function(){
    if(!vTips.length)return;
    const by=new Map();vTips.forEach(function(t,i){t.i=i;const k=t.g+'|'+t.lvl;(by.get(k)||by.set(k,[]).get(k)).push(t);});
    const nxt=new Array(vTips.length).fill(-1),hasPrev=new Uint8Array(vTips.length);
    vTips.forEach(function(t){const L=by.get(t.g+'|'+(t.lvl+1));if(!L)return;let b=-1,bd=Math.max(2.5,4*step);
      L.forEach(function(u){if(hasPrev[u.i])return;const d=Math.hypot(u.x-t.x,u.y-t.y,u.z-t.z);if(d<bd){bd=d;b=u.i;}});
      if(b>=0){nxt[t.i]=b;hasPrev[b]=1;}});
    // toutes les passes déjà calculées, dans une grille 1 mm (points tous les 0,2 mm)
    const H=new Map();
    const hAdd=function(p){const k=Math.floor(p.x)*100003+Math.floor(p.y);let c=H.get(k);if(!c)H.set(k,c=[]);c.push(p);};
    const hPath=function(tp){for(let i=0;i<tp.length;i++){if(i){const p=tp[i-1],q=tp[i],n=Math.ceil(Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z)/0.2);
      for(let k=1;k<n;k++)hAdd({x:p.x+(q.x-p.x)*k/n,y:p.y+(q.y-p.y)*k/n,z:p.z+(q.z-p.z)*k/n});}hAdd(tp[i]);}};
    loops.forEach(function(lp){if(lp.tp)hPath(lp.tp);});
    const hDist=function(p){let b=1/0;const ci=Math.floor(p.x),cj=Math.floor(p.y);
      for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++){const L=H.get((ci+a)*100003+cj+c);if(!L)continue;
        for(let q=0;q<L.length;q++){const r=L[q],d=(r.x-p.x)*(r.x-p.x)+(r.y-p.y)*(r.y-p.y)+(r.z-p.z)*(r.z-p.z);if(d<b)b=d;}}
      return Math.sqrt(b);};
    const need=0.6*step; // un point plus loin que ça de toute passe : il reste une crête à enlever
    let nAx=0;
    // arc ré-échantillonné à N points réguliers (abscisse XY), pour l'apparier à son voisin
    const NA=48;
    const resA=function(arc){const sl=[0];for(let i=1;i<arc.length;i++)sl.push(sl[i-1]+Math.hypot(arc[i].x-arc[i-1].x,arc[i].y-arc[i-1].y));
      const L=sl[sl.length-1],out=[];let k=0;
      for(let j=0;j<=NA;j++){const v=L*j/NA;while(k<arc.length-2&&sl[k+1]<v)k++;const d=sl[k+1]-sl[k],u=d>0?(v-sl[k])/d:0;
        out.push({x:arc[k].x+(arc[k+1].x-arc[k].x)*u,y:arc[k].y+(arc[k+1].y-arc[k].y)*u});}
      return out;};
    const surf=function(x,y){
      if(zoneAt&&!zoneAt(x,y))return null;
      const Z=zAt(x,y),Zd=drop.tip(x,y);
      if(!(Z>-1/0)||!(Zd>-1/0)||Zd>Z+0.05)return null;
      const hh=0.15,gx=(zAt(x+hh,y)-zAt(x-hh,y))/(2*hh),gy=(zAt(x,y+hh)-zAt(x,y-hh))/(2*hh);
      if(!(gx*gx+gy*gy<0.49))return null;
      return {x:x,y:y,z:Math.max(Z,Zd)};};
    // point le plus proche d'un niveau (grille lvlPts), à moins de rmax
    const lvlNear=function(G,p,rmax){let b=rmax*rmax,bp=null;const ci=Math.floor(p.x),cj=Math.floor(p.y),w=Math.ceil(rmax);
      for(let a=-w;a<=w;a++)for(let c=-w;c<=w;c++){const L=G.get((ci+a)*100003+cj+c);if(!L)continue;
        for(let q=0;q<L.length;q++){const r=L[q],d=(r.x-p.x)*(r.x-p.x)+(r.y-p.y)*(r.y-p.y);if(d<b){b=d;bp=r;}}}
      return bp;};
    vTips.forEach(function(t){
      // l'arc et, en face, la passe du niveau d'avant (arrondie ou non) : là où l'écart dépasse
      // ~1,2 pas, n courbes intermédiaires PARALLÈLES aux deux (moyennes point à point)
      const G=lvlPts.get(t.g+':'+(t.lvl-1));if(!G)return;
      const A0=resA(t.arc),rm=Math.max(4,4*rhoV,8*step);
      // en face = le long de la NORMALE de l'arc (côté de la passe d'avant) : la passe d'avant
      // y est coupée au plus près ; les courbes moyennes restent ainsi parallèles aux deux
      const side=(function(){const m=A0[NA>>1],a=A0[(NA>>1)-1],b=A0[(NA>>1)+1],tx=b.x-a.x,ty=b.y-a.y,l=Math.hypot(tx,ty)||1;
        const r=lvlNear(G,m,rm);if(!r)return 0;return ((r.x-m.x)*(-ty/l)+(r.y-m.y)*(tx/l))>0?1:-1;})();
      if(!side)return;
      const A1=A0.map(function(p,q){
        const a=A0[Math.max(0,q-1)],b=A0[Math.min(NA,q+1)],tx=b.x-a.x,ty=b.y-a.y,l=Math.hypot(tx,ty)||1;
        const nx_=-ty/l*side,ny_=tx/l*side;
        let best=1/0,bp=null;const ci=Math.floor(p.x),cj=Math.floor(p.y),w=Math.ceil(rm);
        for(let i2=-w;i2<=w;i2++)for(let j2=-w;j2<=w;j2++){const L=G.get((ci+i2)*100003+cj+j2);if(!L)continue;
          for(let k=0;k<L.length;k++){const r=L[k],dx=r.x-p.x,dy=r.y-p.y,pr=dx*nx_+dy*ny_;if(!(pr>0.02)||pr>rm)continue;
            const cr=Math.abs(dx*ny_-dy*nx_);if(cr>0.35)continue;if(pr<best){best=pr;bp={x:p.x+nx_*pr,y:p.y+ny_*pr,d:pr,nx:nx_,ny:ny_};}}}
        return bp;});
      if(A1.some(function(p){return !p;}))return;
      // lissage de l'ÉCART le long de la normale (grille de points ±0,35 mm) : la passe d'en
      // face reste parallèle à l'arc, le sommet n'est pas tiré vers l'intérieur
      for(let it=0;it<3;it++){const c=A1.map(function(p){return p.d;});
        for(let q=2;q<NA-1;q++){const d=(c[q-2]+c[q-1]+c[q]+c[q+1]+c[q+2])/5;A1[q]={x:A0[q].x+A1[q].nx*d,y:A0[q].y+A1[q].ny*d,d:d,nx:A1[q].nx,ny:A1[q].ny};}}
      const u={lvl:t.lvl};
      let gap=0;for(let q=0;q<=NA;q++){const v=Math.hypot(A0[q].x-A1[q].x,A0[q].y-A1[q].y);if(v>gap)gap=v;}
      const n=Math.min(16,Math.ceil(gap/(1.2*step))-1);if(n<1)return;
      for(let m=1;m<=n;m++){
        const w=m/(n+1);
        const P=A0.map(function(p,q){return surf(p.x+(A1[q].x-p.x)*w,p.y+(A1[q].y-p.y)*w);});
        const use=P.map(function(p){return !!p&&hDist(p)>need;});
        const keep=use.map(function(v,q){if(!P[q])return false;for(let d=-3;d<=3;d++)if(use[q+d])return true;return false;});
        let run=[];
        const flush=function(){
          if(run.length>=3){let l=0;for(let q=1;q<run.length;q++)l+=Math.hypot(run[q].x-run[q-1].x,run[q].y-run[q-1].y,run[q].z-run[q-1].z);
            if(l>=Math.max(0.6,step)){const tp=conform(simplify(run,tol));hPath(tp);
              loops.push({g:t.g,lvl:u.lvl,iso:0,pts:[],closed:false,rest:1,seam:1,coupe:1,axe:1,tp:tp,len:l});nAx++;}}
          run=[];};
        for(let q=0;q<P.length;q++){if(keep[q])run.push(P[q]);else flush();}
        flush();
      }
    });
    diag.vAxes=nAx||undefined;
  };
  // POINTES des restes (façon Fusion : « finir plus pointu »). Une lentille
  // se termine en coin aigu entre deux fronts ; l'offset intérieur d'un coin
  // de demi-angle α recule de Δ/sin α — la boucle n'atteint pas la pointe et
  // laisse un triangle non fini (écart > pas/2 au-delà de pas/(2 sin α)). À
  // chaque coin de la boucle, l'outil file le long de la CRÊTE du champ de
  // reste (ligne de partage, max transverse de d_L) jusqu'à d_L = iso − Δ/2
  // (zone déjà à moins de Δ/2 de la passe extérieure), puis revient : aller-
  // retour pointu, Z = descente outil (jamais de surcoupe).
  const fAt=function(A,x,y){
    const fx=(x-bx0)/g,fy=(y-by0)/g,i=Math.floor(fx),j=Math.floor(fy);
    if(i<0||j<0||i>=nx-1||j>=ny-1)return 1/0;
    const u=fx-i,v=fy-j,a=A[j*nx+i],b=A[j*nx+i+1],c=A[(j+1)*nx+i],d=A[(j+1)*nx+i+1];
    if(((i+j)&1)===0)return u>=v?a+u*(b-a)+v*(d-b):a+v*(c-a)+u*(d-c);
    return u+v<=1?a+u*(b-a)+v*(c-a):d+(1-u)*(c-d)+(1-v)*(b-d);
  };
  const dLAt=function(x,y){
    if(zoneAt&&!zoneAt(x,y))return -1/0;
    const k=Math.round((y-by0)/g)*nx+Math.round((x-bx0)/g);
    if(!(k>=0&&k<nv)||!inside[k])return -1/0;
    let m=1/0;for(let q=0;q<FsRest.length;q++){const v=fAt(FsRest[q],x,y);if(v<m)m=v;}
    return m;
  };
  const spikes=function(P,lp){
    const n=P.length-1;
    if(!FsRest||n<12)return P;
    let Lp=0;for(let i=1;i<=n;i++)Lp+=Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y);
    const w=Math.max(2,Math.round(1/(Lp/n)));
    const at=function(i){return P[((i%n)+n)%n];};
    const turn=new Float64Array(n);
    for(let i=0;i<n;i++){const a=at(i-w),b=at(i),c=at(i+w);
      const ux=b.x-a.x,uy=b.y-a.y,vx=c.x-b.x,vy=c.y-b.y;
      const lu=Math.hypot(ux,uy),lv=Math.hypot(vx,vy);
      turn[i]=lu>1e-9&&lv>1e-9?Math.acos(Math.max(-1,Math.min(1,(ux*vx+uy*vy)/(lu*lv)))):0;}
    const target=lp.iso-lp.dl*0.5,hs=Math.min(0.15,g*0.5),maxL=Math.max(6,lp.dl*12);
    const ins=new Map();
    for(let i=0;i<n;i++){
      if(turn[i]<1.5)continue; // coin < ~86° de déviation : boucle arrondie, pas une pointe
      let mx=true;for(let q=-w;q<=w;q++)if(q&&turn[((i+q)%n+n)%n]>turn[i]){mx=false;break;}
      if(!mx)continue;
      const a=at(i-w),b=at(i),c=at(i+w);
      const l1=Math.hypot(b.x-a.x,b.y-a.y),l2=Math.hypot(c.x-b.x,c.y-b.y);
      let ux=(b.x-a.x)/l1-(c.x-b.x)/l2,uy=(b.y-a.y)/l1-(c.y-b.y)/l2;
      const lu=Math.hypot(ux,uy);if(!(lu>1e-9))continue;ux/=lu;uy/=lu;
      let X=b.x,Y=b.y,cur=dLAt(X,Y);
      if(!(cur>target))continue;
      const out=[];let len=0;
      while(len<maxL){
        const nxx=-uy,nyy=ux;let bv=-1/0,bx=0,by=0;
        for(let q=-2;q<=2;q++){const x=X+ux*hs+nxx*q*hs*0.6,y=Y+uy*hs+nyy*q*hs*0.6;
          const v=dLAt(x,y);if(v>bv){bv=v;bx=x;by=y;}}
        if(!(bv>-1/0)||bv>cur+0.02)break; // hors zone, ou la crête remonte
        const dx=bx-X,dy=by-Y,dl=Math.hypot(dx,dy);
        ux=0.6*ux+0.4*dx/dl;uy=0.6*uy+0.4*dy/dl;const l3=Math.hypot(ux,uy);ux/=l3;uy/=l3;
        X=bx;Y=by;cur=bv;len+=dl;
        out.push([X,Y]);
        if(cur<=target)break;
      }
      if(len<Math.max(0.3,lp.dl*0.5))continue;
      // aller-retour : points tous les ~0,4 mm, Z descente outil
      const sp=[];
      for(let q=2;q<out.length;q+=3)sp.push(out[q]);
      if(sp[sp.length-1]!==out[out.length-1])sp.push(out[out.length-1]);
      const go=sp.map(function(p){let z=zAt(p[0],p[1]);if(!(z>-1/0))z=b.z;return {x:p[0],y:p[1],z:z};});
      ins.set(i,go.concat(go.slice(0,-1).reverse()).concat([{x:b.x,y:b.y,z:b.z}]));
      diag.tips=(diag.tips||0)+1;
    }
    if(!ins.size)return P;
    const R=[];
    for(let i=0;i<=n;i++){R.push(P[i]);const sp=i<n?ins.get(i):null;if(sp)for(let q=0;q<sp.length;q++)R.push(sp[q]);}
    return R;
  };
  // 2026-10-14-012 : CORDES CONFORMES — les points sont sur la surface outil,
  // mais sur une zone convexe (flancs d'une bosse) la corde entre deux points
  // à 0,4 mm passait SOUS la surface (jusqu'à 0,015 mm sur la pointe, 0,024 mm
  // sur la pièce : creux vus en simulation). Chaque segment est contrôlé au
  // quart, à la moitié et aux trois quarts ; il est recoupé tant qu'un point
  // passe sous la descente outil de plus de 2 µm.
  const conform=function(P){
    if(!P||P.length<2)return P;
    const out=[P[0]];
    const zOf=function(x,y,zf){const z=drop.tip(x,y);return z>-1/0?z:zf;};
    const seg=function(a,b,dep){
      let bad=false;
      for(let q=1;q<4&&!bad;q++){const t=q/4,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
        if(zOf(x,y,-1/0)>a.z+(b.z-a.z)*t+0.002)bad=true;}
      if(bad&&dep<6){const mx=(a.x+b.x)/2,my=(a.y+b.y)/2;
        const m={x:mx,y:my,z:Math.max(zOf(mx,my,(a.z+b.z)/2),(a.z+b.z)/2)};
        seg(a,m,dep+1);seg(m,b,dep+1);return;}
      out.push(b);
    };
    for(let i=1;i<P.length;i++)seg(P[i-1],P[i],0);
    return out;
  };
  // V1.7.12 (Fred, 08/12, SIRAP-14-002 : « petites bosses » alignées dans les R3,3 ; « Dans
  // Fusion360, ça ne pose aucun souci », programme 1001.mpf) : avec la boule R3 dans un congé
  // R3,3, le centre de l'outil suit un pli de 0,3 mm de rayon. Une passe qui le traverse en biais
  // y tourne vraiment ; nos points d'iso (grille 0,25 mm) sont exacts, mais le segment droit
  // entre deux d'entre eux passe au-dessus du pli : un angle de ~50° au point suivant, au même
  // endroit d'anneau en anneau. Fusion, sur la même passe et la même surface (écart ±0,02 mm),
  // pose 10 points à 0,02-0,04 mm qui tournent de 6 à 10° chacun. Ici : à chaque angle vif EN
  // 3D (> 20° sur ±0,15 mm), les deux segments voisins reçoivent un point tous les 0,03 mm,
  // reposé AU PLUS PRÈS sur la surface outil exacte (Z = descente outil : jamais de surcoupe ;
  // pas à la verticale ni d'arc vu de dessus : en V1.7.10, un arc XY descendu à la verticale
  // plongeait dans le congé, dents de scie sur les parois raides). Gardé seulement si la passe y
  // tourne alors nettement moins fort (raccords compris), sans sortir de la zone ni bouger un
  // point de plus de 0,12 mm. V1.7.13 : points posés par moitiés successives, deux passages, et
  // à défaut une spline de raccordement (idée de Fred) tangente à la passe de part et d'autre.
  const projEx=function(sx,sy,sz){
    // V1.7.15 : pente par différences avant (3 descentes au lieu de 5), arrêt à 1 µm
    let x=sx,y=sy;const h=0.01;
    for(let it=0;it<8;it++){
      const z=drop.tip(x,y),zx1=drop.tip(x+h,y),zy1=drop.tip(x,y+h);
      if(!(z>-1/0&&zx1>-1/0&&zy1>-1/0))return null;
      const gx=(zx1-z)/h,gy=(zy1-z)/h;
      const rx=x-sx,ry=y-sy,rz=z-sz;
      const bx=-(rx+gx*rz),by=-(ry+gy*rz);
      const a11=1+gx*gx,a12=gx*gy,a22=1+gy*gy,det=a11*a22-a12*a12;
      if(!(det>1e-12))return null;
      let dx=(a22*bx-a12*by)/det,dy=(a11*by-a12*bx)/det;
      const dl=Math.hypot(dx,dy);if(dl>0.1){dx*=0.1/dl;dy*=0.1/dl;}
      x+=dx;y+=dy;if(dl<1e-3)break;
    }
    const z=drop.tip(x,y);return z>-1/0?{x:x,y:y,z:z}:null;
  };
  const coudes3=function(P,open){
    const n=P.length;if(o.coudes===0||n<4)return P;
    const s=new Float64Array(n);for(let i=1;i<n;i++)s[i]=s[i-1]+Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y,P[i].z-P[i-1].z);
    const L=s[n-1];if(!(L>1.5))return P;
    const m=open?n:n-1;
    const at=function(sv){
      if(open){if(sv<=0)return P[0];if(sv>=L)return P[n-1];}else sv=((sv%L)+L)%L;
      let lo=0,hi=n-1;while(hi-lo>1){const md=(lo+hi)>>1;if(s[md]<=sv)lo=md;else hi=md;}
      const u=s[hi]>s[lo]?(sv-s[lo])/(s[hi]-s[lo]):0;
      return {x:P[lo].x+(P[hi].x-P[lo].x)*u,y:P[lo].y+(P[hi].y-P[lo].y)*u,z:P[lo].z+(P[hi].z-P[lo].z)*u};
    };
    const ang=function(i,d){const a=at(s[i]-d),b=P[i],c=at(s[i]+d);
      const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=c.x-b.x,vy=c.y-b.y,vz=c.z-b.z,lu=Math.hypot(ux,uy,uz),lv=Math.hypot(vx,vy,vz);
      if(!(lu>1e-6&&lv>1e-6))return 0;return Math.acos(Math.max(-1,Math.min(1,(ux*vx+uy*vy+uz*vz)/(lu*lv))));};
    const reps=[];let lastS1=-1/0;
    for(let i=1;i<(open?n-1:m);i++){
      if(P[i].cliff||P[i-1].cliff||P[i+1].cliff)continue;
      const th=ang(i,0.15);if(!(th>0.35)||th>2.4)continue;
      // virage max de la passe remplacée, raccords compris
      const virage=function(s0,A,pts,B,s1){
        const sq=[at(s0-0.12),A].concat(pts,[B,at(s1+0.12)]);
        let mx=0;for(let q=1;q<sq.length-1;q++){const a=sq[q-1],b=sq[q],c=sq[q+1];
          const ux=b.x-a.x,uy=b.y-a.y,uz=b.z-a.z,vx=c.x-b.x,vy=c.y-b.y,vz=c.z-b.z,lu=Math.hypot(ux,uy,uz),lv=Math.hypot(vx,vy,vz);
          if(lu<1e-5||lv<1e-5)continue;
          const an=Math.acos(Math.max(-1,Math.min(1,(ux*vx+uy*vy+uz*vz)/(lu*lv))));if(an>mx)mx=an;}
        return mx;};
      const lim=Math.min(0.4,th*0.6);
      let rep=null;
      {const s0=s[i-1],s1=s[i+1];
      if(!(s0<lastS1||s[i]-s0>0.8||s1-s[i]>0.8)){
      // 1) points intermédiaires des deux segments, reposés au plus près sur la surface, par moitiés
      // successives jusqu'à 0,03 mm : chaque point part du milieu de deux points déjà sur la
      // surface, il ne bouge que de peu (même sur un segment de 0,6 mm qui coupe le pli)
      const pts=[];let bad=false;
      const ref=function(a,b,d){
        if(bad||d>6||Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)<=0.03)return;
        const mx_=(a.x+b.x)/2,my_=(a.y+b.y)/2,mz_=(a.z+b.z)/2,p=projEx(mx_,my_,mz_);
        if(!p||Math.hypot(p.x-mx_,p.y-my_,p.z-mz_)>0.12||(zoneAt&&!zoneAt(p.x,p.y))){bad=true;return;}
        ref(a,p,d+1);pts.push(p);ref(p,b,d+1);};
      ref(P[i-1],P[i],0);pts.push({x:P[i].x,y:P[i].y,z:P[i].z});ref(P[i],P[i+1],0);
      if(!bad&&virage(s0,P[i-1],pts,P[i+1],s1)<lim)rep={s0:s0,s1:s1,pts:pts};}}
      if(!rep){
        // 2) (idée de Fred : « une spline de raccordement à ce niveau-là, sur le R3,3 ») : deux coudes
        // proches (30° puis 41° à 0,57 mm, ou plus) → une seule courbe tangente à la passe avant et
        // après le congé (au moins 0,3 mm de chaque côté), chaque point reposé au plus près sur la surface
        let j0=i-1,j1=i+1;
        while(j0>0&&s[i]-s[j0]<0.3)j0--;
        while(j1<(open?n-1:m)&&s[j1]-s[i]<0.3)j1++;
        const s0=s[j0],s1=s[j1];let ok=s0>=lastS1&&s[i]-s0<=1.0&&s1-s[i]<=1.0&&(open||(j0>0&&j1<m));
        for(let j=j0;ok&&j<=j1;j++)if(P[j].cliff)ok=false;
        if(ok){
          const A=P[j0],B=P[j1],a0=at(s0-0.15),b1=at(s1+0.15);
          const nrm=function(x,y,z){const l=Math.hypot(x,y,z)||1;return [x/l,y/l,z/l];};
          const TA=nrm(A.x-a0.x,A.y-a0.y,A.z-a0.z),TB=nrm(b1.x-B.x,b1.y-B.y,b1.z-B.z);
          const Lc=Math.hypot(B.x-A.x,B.y-A.y,B.z-A.z),k=Math.max(6,Math.ceil((s1-s0)/0.03)),pts=[];
          for(let q=1;q<k&&ok;q++){const u=q/k,u2=u*u,u3=u2*u,h00=2*u3-3*u2+1,h10=u3-2*u2+u,h01=-2*u3+3*u2,h11=u3-u2;
            const hx=h00*A.x+h10*Lc*TA[0]+h01*B.x+h11*Lc*TB[0],hy=h00*A.y+h10*Lc*TA[1]+h01*B.y+h11*Lc*TB[1],hz=h00*A.z+h10*Lc*TA[2]+h01*B.z+h11*Lc*TB[2];
            const p=projEx(hx,hy,hz);
            if(!p||Math.hypot(p.x-hx,p.y-hy,p.z-hz)>0.15||(zoneAt&&!zoneAt(p.x,p.y))){ok=false;break;}
            const po=at(s0+(s1-s0)*u);if(Math.hypot(p.x-po.x,p.y-po.y,p.z-po.z)>0.3){ok=false;break;}
            pts.push(p);}
          if(ok&&virage(s0,A,pts,B,s1)<lim){rep={s0:s0,s1:s1,pts:pts};diag.splines=(diag.splines||0)+1;}
        }
      }
      if(!rep)continue;
      reps.push(rep);lastS1=rep.s1;
    }
    if(!reps.length)return P;
    diag.coudes=(diag.coudes||0)+reps.length;
    const out=[];let r=0;
    for(let i=0;i<m;i++){
      const sv=s[i];
      while(r<reps.length&&sv>=reps[r].s1)r++;
      const q=r<reps.length?reps[r]:null;
      if(q&&sv>q.s0){if(!q.done){q.done=1;for(const p of q.pts)out.push(p);}continue;}
      out.push(P[i]);
    }
    if(open)out.push(P[n-1]);else out.push({x:out[0].x,y:out[0].y,z:out[0].z,cliff:out[0].cliff});
    return out;
  };
  // V1.7.14 (Fred, 08/12, SIRAP-14-002 : « une parade que tu n'as pas encore trouvée » → passe
  // crayon) : au fond d'un petit congé (R3,3 avec la boule R3 : pli de 0,3 mm de rayon sur la
  // surface outil), les passes qui le traversent en biais laissent de petits restes ALIGNÉS sur
  // la ligne du fond. Une passe qui suit exactement cette ligne les enlève tous. Fond trouvé sur
  // la grille (pente qui change de plus de ~26° d'un nœud à l'autre, dans le creux, maximum en
  // travers), recalé à 0,02 mm près par la descente outil, lissé, Z = descente outil exacte
  // (jamais de surcoupe). Passes faites en dernier (groupe à part), enchaînées au plus près.
  const crayons=function(){
    if(o.crayon===0||!fin2||kind==='flat')return;
    const DIRS=[[1,0],[0,1],[1,1],[1,-1]];
    const zg=function(i,j){if(i<0||j<0||i>=nx||j>=ny)return -1/0;return V[j*nx+i][2];};
    const A=new Float32Array(nv),Dk=new Int8Array(nv).fill(-1),TH=0.45;
    for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i;if(!inside[k])continue;
      const z0=V[k][2];let best=0,bd=-1;
      for(let d=0;d<4;d++){const di=DIRS[d][0],dj=DIRS[d][1],h=g*Math.hypot(di,dj);
        const zm=zg(i-di,j-dj),zp=zg(i+di,j+dj);if(!(zm>-1/0&&zp>-1/0))continue;
        const an=Math.atan((zp-z0)/h)-Math.atan((z0-zm)/h);if(an>best){best=an;bd=d;}}
      A[k]=best;Dk[k]=bd;}
    const isF=new Uint8Array(nv);
    for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const k=j*nx+i;if(!(A[k]>TH))continue;
      const di=DIRS[Dk[k]][0],dj=DIRS[Dk[k]][1];
      if(A[k]>=A[k-di-dj*nx]&&A[k]>=A[k+di+dj*nx])isF[k]=1;}
    // chaînes de nœuds voisins (8-voisinage), en gardant la direction
    const N8=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]];
    const nbF=function(k){const i=k%nx,j=(k-i)/nx,r=[];for(const d of N8){const ii=i+d[0],jj=j+d[1];if(ii<0||jj<0||ii>=nx||jj>=ny)continue;const q=jj*nx+ii;if(isF[q])r.push(q);}return r;};
    const seen=new Uint8Array(nv),chains=[];
    const walk=function(s){const ch=[s];seen[s]=1;let c=s,pd=null;
      for(;;){let bq=-1,bs=-2;const ci=c%nx,cj=(c-ci)/nx;
        for(const q of nbF(c)){if(seen[q])continue;const qi=q%nx,qj=(q-qi)/nx,dx=qi-ci,dy=qj-cj,l=Math.hypot(dx,dy);
          const sc=pd?(dx*pd[0]+dy*pd[1])/l:0;if(sc>bs){bs=sc;bq=q;}}
        if(bq<0||(pd&&bs<0.2))break;
        const qi=bq%nx,qj=(bq-qi)/nx,l=Math.hypot(qi-ci,qj-cj);pd=[(qi-ci)/l,(qj-cj)/l];
        seen[bq]=1;
        // nœuds du même pli en travers (pli de 2 nœuds de large) : vus, non suivis
        for(const q of nbF(c))if(!seen[q]){const a2=q%nx,b2=(q-a2)/nx;if(Math.abs((a2-ci)*pd[1]-(b2-cj)*pd[0])>0.7&&Math.abs((a2-ci)*pd[0]+(b2-cj)*pd[1])<0.8)seen[q]=1;}
        ch.push(bq);c=bq;}
      return ch;};
    for(let k=0;k<nv;k++){if(!isF[k]||seen[k])continue;
      if(nbF(k).length>1)continue; // départ par un bout
      const ch=walk(k);if(ch.length>=4)chains.push(ch);}
    for(let k=0;k<nv;k++){if(!isF[k]||seen[k])continue;const ch=walk(k);if(ch.length>=4)chains.push(ch);}
    // fond exact : maximum du changement de pente en travers (pas 0,02 mm, ±0,6 nœud)
    const angAt=function(x,y,ux,uy){const h=0.08,z0=drop.tip(x,y),zm=drop.tip(x-ux*h,y-uy*h),zp=drop.tip(x+ux*h,y+uy*h);
      if(!(z0>-1/0&&zm>-1/0&&zp>-1/0))return -1;return Math.atan((zp-z0)/h)-Math.atan((z0-zm)/h);};
    let nC=0;
    chains.forEach(function(ch){
      let P=ch.map(function(k){return {x:V[k][0],y:V[k][1]};});
      // lissage XY de la chaîne (marches de la grille)
      for(let it=0;it<3;it++)P=P.map(function(p,q){if(q===0||q===P.length-1)return p;const a=P[q-1],b=P[q+1];return {x:(a.x+2*p.x+b.x)/4,y:(a.y+2*p.y+b.y)/4};});
      // ré-échantillonnage tous les 0,1 mm puis recalage en travers
      const sl=[0];for(let q=1;q<P.length;q++)sl.push(sl[q-1]+Math.hypot(P[q].x-P[q-1].x,P[q].y-P[q-1].y));
      const Lc=sl[sl.length-1];if(Lc<1.5)return;
      const nS=Math.ceil(Lc/0.1),R2=[];let kk=0;
      for(let s=0;s<=nS;s++){const v=Lc*s/nS;while(kk<P.length-2&&sl[kk+1]<v)kk++;const d=sl[kk+1]-sl[kk],u=d>0?(v-sl[kk])/d:0;
        const x=P[kk].x+(P[kk+1].x-P[kk].x)*u,y=P[kk].y+(P[kk+1].y-P[kk].y)*u;
        const tx=P[kk+1].x-P[kk].x,ty=P[kk+1].y-P[kk].y,tl=Math.hypot(tx,ty)||1,ux=-ty/tl,uy=tx/tl;
        // mêmes points que angAt (pas 0,02, ±0,08), chaque descente calculée une seule fois
        let ba=-1,bw=0;const W=0.6*g,nw=Math.floor(W/0.02+1e-9),zs=new Float64Array(2*nw+9);
        for(let q=0;q<zs.length;q++){const w=(q-nw-4)*0.02;zs[q]=drop.tip(x+ux*w,y+uy*w);}
        for(let q=4;q<zs.length-4;q++){const z0=zs[q],zm=zs[q-4],zp=zs[q+4];if(!(z0>-1/0&&zm>-1/0&&zp>-1/0))continue;
          const a2=Math.atan((zp-z0)/0.08)-Math.atan((z0-zm)/0.08);if(a2>ba){ba=a2;bw=(q-nw-4)*0.02;}}
        R2.push(ba>TH*0.5?{x:x+ux*bw,y:y+uy*bw}:null);}
      // lissage du recalage (le bruit de 0,02 mm ferait des zigzags), puis Z exact
      for(let it=0;it<4;it++)for(let q=1;q<R2.length-1;q++){const a2=R2[q-1],p=R2[q],b=R2[q+1];if(!a2||!p||!b)continue;R2[q]={x:(a2.x+2*p.x+b.x)/4,y:(a2.y+2*p.y+b.y)/4};}
      let run=[];
      const flush=function(){
        if(run.length>=10){const tp=conform(simplify(run,tol));let l=0;for(let q=1;q<tp.length;q++)l+=Math.hypot(tp[q].x-tp[q-1].x,tp[q].y-tp[q-1].y,tp[q].z-tp[q-1].z);
          if(l>=1)loops.push({g:1e9,lvl:0,iso:0,pts:[],closed:false,rest:1,seam:1,coupe:1,crayon:1,tp:tp,len:l}),nC++;}
        run=[];};
      R2.forEach(function(p){
        if(!p){flush();return;}
        const z=drop.tip(p.x,p.y);
        if(!(z>-1/0)||!inWin(z)||(zoneAt&&!zoneAt(p.x,p.y))){flush();return;}
        run.push({x:p.x,y:p.y,z:z});});
      flush();
    });
    diag.crayons=nC||undefined;
  };
  // V1.8.40 (Fred : « un grand moment sans rien entre l'ébauche 3D et la finition 3D », « envoyer
  // les parcours par paquets ») : les passes sont posées en deux temps, indépendants d'une passe à
  // l'autre, sauf l'arrondi des V (roundV : il regarde la passe d'avant) entre les deux.
  const pose=function(lp){ // points d'outil et lissage
    let P=lp.pts.map(toolPt);
    // boucle fermée : dernier = premier exactement, puis lissage (sauf boucle
    // qui longe une falaise : sa position est imposée par la paroi)
    if(lp.closed){P[P.length-1]={x:P[0].x,y:P[0].y,z:P[0].z};
      let cl=false;for(let i=0;i<P.length;i++)if(P[i].cliff){cl=true;break;}
      if(!cl)P=smoothLoop(P);else if(fin2)P=smoothMixed(P);
      if(lp.rest&&!lp.seam&&!lp.coupe)P=spikes(P,lp);} // lentilles seulement (couture : crête déjà parcourue)
    else if(fin2)P=smoothMixed(P,true); // passes coupées (ouvertes) ; la couture suit la crête
    return P;
  };
  const arrondi=function(P,lp){
    if(!fin2)return P;
    if(lp.closed)return (lp.rest&&!lp.seam&&!lp.coupe)?P:roundV(P,false,lp);
    return lp.seam?P:roundV(P,true,lp);
  };
  const acheve=function(P,lp){ // coudes, recoupe et cordes conformes
    if(fin2){const tc0=Date.now();P=coudes3(P,!lp.closed);P=coudes3(P,!lp.closed);diag.msCoudes=(diag.msCoudes||0)+Date.now()-tc0;}
    // sous-échantillonnage de sécurité : segments ≤ 2 mm (Z suit la descente)
    const Q=[P[0]];
    for(let i=1;i<P.length;i++){
      const a=Q[Q.length-1],b=P[i];
      const dl=Math.hypot(b.x-a.x,b.y-a.y);
      if(dl>2){const ns=Math.ceil(dl/1);
        for(let s=1;s<ns;s++){const x=a.x+(b.x-a.x)*s/ns,y=a.y+(b.y-a.y)*s/ns;
          let z=zAt(x,y);if(!(z>-1/0))z=a.z+(b.z-a.z)*s/ns;Q.push({x:x,y:y,z:z});}}
      Q.push(b);
    }
    return {P:P,tp:conform(simplify(Q,tol))};
  };
  // ÉQUIPE : plusieurs workers font la même préparation, puis piochent les passes par paquets
  // (la page distribue, src/88-fao-58). Chaque paquet rend la passe posée ET achevée comme si son
  // V n'était pas arrondi ; le chef refait l'arrondi dans l'ordre et n'achève lui-même que les
  // passes qu'il a changées. Même calcul, même résultat : identique au bit près.
  let faits=null;
  const COMPTES=['tips','coudes','splines','msCoudes'];
  const compte=function(f){ // ce que f ajoute au diagnostic, sans l'y laisser
    const av=COMPTES.map(function(k){const v=diag[k];diag[k]=undefined;return v;}),r=f(),d={};
    COMPTES.forEach(function(k,i){if(diag[k])d[k]=diag[k];if(av[i]===undefined)delete diag[k];else diag[k]=av[i];});
    return {r:r,d:d};
  };
  const ajoute=function(d){for(const k in d)diag[k]=(diag[k]||0)+d[k];};
  const nPasses=loops.length;
  if(faoScEquipe&&nPasses>3){
    if(faoScEquipe.chef&&faoScEquipe.leger){ // V1.39.1 : état pour les aides légères (tableaux : copie rapide)
      let n=0,ok=true;loops.forEach(function(lp){n+=lp.pts.length;});
      const ab=new Int32Array(2*n),xyz=new Float64Array(3*n),meta=[];let k=0;
      loops.forEach(function(lp){const m=Object.assign({},lp);delete m.pts;m.n=lp.pts.length;meta.push(m);
        lp.pts.forEach(function(q){if(!(Number.isInteger(q.a)&&Number.isInteger(q.b)&&q.p))ok=false;else{ab[2*k]=q.a;ab[2*k+1]=q.b;xyz[3*k]=q.p[0];xyz[3*k+1]=q.p[1];xyz[3*k+2]=q.p[2];}k++;});});
      const Vz=new Float64Array(nv);for(let q=0;q<nv;q++)Vz[q]=V[q][2];
      yield {faoEquipe:{q:'pose',etat:ok?{nx:nx,ny:ny,g:g,bx0:bx0,by0:by0,Vz:Vz,plug:plugF,inside:inside,restF:restF,restTh:restTh,FsRest:FsRest,couture:couture,loops:{meta:meta,ab:ab,xyz:xyz}}:null}};
    }
    const unPaquet=function(ix){
      if(ix===nPasses){crayons();const c=loops.splice(nPasses),n=diag.crayons;delete diag.crayons;return {ix:ix,cr:c,n:n};}
      const lp=loops[ix];if(pLeger)lp.pts=ptsLeger(ix);
      const A=compte(function(){return pose(lp);}),B=compte(function(){return acheve(A.r,lp);});
      if(pLeger)lp.pts=null;
      return {ix:ix,P:A.r,dP:A.d,P2:B.r.P,tp:B.r.tp,dC:B.d};
    };
    let som=0,nPts=0;
    if(pLeger){const X=pLeger.xyz;nPts=X.length/3;for(let k=0;k<nPts;k++)som+=X[3*k]*1.7+X[3*k+1]*2.3+X[3*k+2];} // même somme, dans le même ordre
    else loops.forEach(function(lp){lp.pts.forEach(function(q){som+=q.p[0]*1.7+q.p[1]*2.3+q.p[2];});nPts+=lp.pts.length;});
    const sig=nPasses+'|'+nPts+'|'+som,poids=pLeger?pLeger.n.slice():loops.map(function(lp){return lp.pts.length;});
    poids.push(Math.round(nPts*0.1)); // passe crayon
    faits=new Map();let rendu=[];
    for(;;){
      const r=yield {faoEquipe:{q:'lot',sig:sig,poids:poids,rendu:rendu}};
      rendu=[];
      if(!r||!r.lot||!r.lot.length)break;
      for(const ix of r.lot){const x=unPaquet(ix);if(faoScEquipe.chef)faits.set(ix,x);else rendu.push(x);}
    }
    if(!faoScEquipe.chef)return moves;
    const r=yield {faoEquipe:{q:'tout',sig:sig}};
    ((r&&r.res)||[]).forEach(function(x){faits.set(x.ix,x);});
  }
  loops.forEach(function(lp,ix){
    const f=faits&&faits.get(ix);
    let P0;if(f){P0=f.P;ajoute(f.dP);}else P0=pose(lp);
    const P1=arrondi(P0,lp);let C;
    if(f&&P1===P0){C={P:f.P2,tp:f.tp};ajoute(f.dC);}else C=acheve(P1,lp);
    if(!lp.seam)lvlAdd(lp,C.P);
    lp.tp=C.tp;
    let l=0;for(let i=1;i<lp.tp.length;i++)l+=Math.hypot(lp.tp[i].x-lp.tp[i-1].x,lp.tp[i].y-lp.tp[i-1].y,lp.tp[i].z-lp.tp[i-1].z);
    lp.len=l;
  });
  vAxes();
  {const tc0=Date.now();const cr=faits&&faits.get(nPasses);
    if(cr){cr.cr.forEach(function(lp){loops.push(lp);});diag.crayons=cr.n;}else crayons();
    diag.msCrayons=Date.now()-tc0;diag.msAvant=tc0-t0;}
  yield moves;
  // distance au SEGMENT le plus proche (2026-10-14-006 : la distance au
  // sommet le plus proche voyait à 4,5 mm un anneau à 1 mm — Douglas-Peucker
  // ne laisse que les extrémités des droites) ; s = abscisse du projeté
  // depuis le sommet i.
  const near=function(lp,P){
    let bi=0,bd=1/0,bs=0;const tp=lp.tp;
    for(let i=0;i<tp.length-1;i++){const A=tp[i],B=tp[i+1];
      const ex=B.x-A.x,ey=B.y-A.y,ez=B.z-A.z,l2=ex*ex+ey*ey+ez*ez;
      let t=l2>0?((P.x-A.x)*ex+(P.y-A.y)*ey+(P.z-A.z)*ez)/l2:0;if(t<0)t=0;else if(t>1)t=1;
      const dx=A.x+ex*t-P.x,dy=A.y+ey*t-P.y,dz=A.z+ez*t-P.z,d=dx*dx+dy*dy+dz*dz;
      if(d<bd){bd=d;bi=i;bs=t*Math.sqrt(l2);}}
    return {i:bi,d:Math.sqrt(bd),s:bs};
  };
  // Parenté des boucles : B (niveau m+1) est fille de A (niveau m, même
  // groupe) si elle passe à moins de 2,5 pas + R/2 de A. Une boucle n'est
  // DISPONIBLE que si toutes ses mères sont faites : on vide un nid (lentille,
  // anneaux) avant d'aller ailleurs, comme Fusion.
  const parents=loops.map(function(){return [];});
  {
    const byGL=new Map();
    loops.forEach(function(lp,i){const k=lp.g+'|'+lp.lvl;(byGL.get(k)||byGL.set(k,[]).get(k)).push(i);});
    const thr=step*2.5+R*0.5;
    loops.forEach(function(lp,i){
      const L=byGL.get(lp.g+'|'+(lp.lvl-1));if(!L)return;
      const stp=Math.max(1,Math.floor(lp.tp.length/60));
      L.forEach(function(j){
        const A=loops[j];let dmin=1/0;
        for(let q=0;q<lp.tp.length;q+=stp){const r=near(A,lp.tp[q]);if(r.d<dmin)dmin=r.d;if(dmin<=thr)break;}
        if(dmin<=thr)parents[i].push(j);
      });
    });
  }
  // sens : côté usiné à DROITE ; « bidir » alterne d'un anneau à l'autre
  const bidir=(o.sens==='bidir');
  // --- 7. séquences et liaisons ------------------------------------------
  const rE=Math.max(1,Math.min(5,D*0.8)); // rayon des arcs verticaux entrée/sortie
  const adv=Math.max(step,D*0.75);        // avance de la liaison en S
  const dropZ=function(x,y,zMin){let z=drop.tip(x,y);if(!(z>-1/0))z=zMin;return Math.max(z,zMin);};
  const used=new Uint8Array(loops.length);
  // rotation d'une boucle fermée (dernier = premier) : départ à l'abscisse s
  // comptée depuis l'indice i dans le sens de parcours.
  const rotate=function(tp,i,s){
    const n=tp.length-1;
    if(n<2)return tp.slice();
    const out=[];
    if(!(s>0)){
      out.push({x:tp[i].x,y:tp[i].y,z:tp[i].z});
      for(let g=1;g<n;g++)out.push(tp[(i+g)%n]);
      out.push({x:tp[i].x,y:tp[i].y,z:tp[i].z});
      return out;
    }
    let k=i,acc=0,pt=null;
    for(let g=0;g<n;g++){
      const a=tp[k],b=tp[k+1];
      const sl=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);
      if(acc+sl>=s){const u=sl>0?(s-acc)/sl:0;
        pt={x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u,z:a.z+(b.z-a.z)*u};
        // point interpolé sur une corde : relevé par la descente outil (une
        // corde passe sous une surface convexe)
        pt.z=dropZ(pt.x,pt.y,pt.z);
        k=(k+1)%n;break;}
      acc+=sl;k=(k+1)%n;
    }
    if(!pt){pt={x:tp[i].x,y:tp[i].y,z:tp[i].z};k=(i+1)%n;}
    out.push(pt);
    for(let g=0;g<n;g++)out.push(tp[(k+g)%n]);
    out.push({x:pt.x,y:pt.y,z:pt.z});
    return out;
  };
  const tangentAt=function(P,i){
    const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)];
    const l=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)||1;
    return {x:(b.x-a.x)/l,y:(b.y-a.y)/l,z:(b.z-a.z)/l};
  };
  let cur=null;      // position courante
  let curT=null;     // tangente courante
  // V1.3.35 : départ choisi (fraise glissée dans la vue) — sert de position avant la 1re passe (XY)
  const dep=(o.depart&&isFinite(+o.depart.x)&&isFinite(+o.depart.y))?{x:+o.depart.x,y:+o.depart.y}:null;
  const dRef=function(p){return cur?Math.hypot(p.x-cur.x,p.y-cur.y,p.z-cur.z):dep?Math.hypot(p.x-dep.x,p.y-dep.y):0;};
  let first=true;
  const push=function(m){moves.push(m);};
  // arc vertical (quart de cercle) depuis le haut jusqu'au point S, tangent à T
  let prevCoupe=false;
  let rCur=rE; // rayon des arcs de la séquence en cours (couture : petits arcs, façon Fusion)
  const leadIn=function(S,Tn,rr){
    const rE=rr||rCur;
    const lh=Math.hypot(Tn.x,Tn.y)||1,ux=Tn.x/lh,uy=Tn.y/lh;
    const pts=[];
    const nA=Math.max(8,Math.min(32,Math.ceil(rE*3)));
    for(let k=0;k<=nA;k++){
      const th=(k/nA)*Math.PI/2;
      const x=S.x-rE*Math.cos(th)*ux,y=S.y-rE*Math.cos(th)*uy;
      const z=S.z+rE-rE*Math.sin(th);
      pts.push({x:x,y:y,z:k===nA?S.z:dropZ(x,y,z)});
    }
    pts[nA]={x:S.x,y:S.y,z:S.z};
    return pts;
  };
  const leadOut=function(E,Tn,rr){
    const rE=rr||rCur;
    const lh=Math.hypot(Tn.x,Tn.y)||1,ux=Tn.x/lh,uy=Tn.y/lh;
    const pts=[];
    const nA=Math.max(8,Math.min(32,Math.ceil(rE*3)));
    for(let k=1;k<=nA;k++){
      const th=(k/nA)*Math.PI/2;
      const x=E.x+rE*Math.sin(th)*ux,y=E.y+rE*Math.sin(th)*uy;
      const z=E.z+rE-rE*Math.cos(th);
      pts.push({x:x,y:y,z:dropZ(x,y,z)});
    }
    return pts;
  };
  const hopZ=function(A,B){
    // cote de saut local : max de la descente outil sur la droite AB + 5
    const dl=Math.hypot(B.x-A.x,B.y-A.y);
    const n=Math.max(1,Math.ceil(dl/1));
    let zm=Math.max(A.z,B.z);
    for(let k=0;k<=n;k++){const x=A.x+(B.x-A.x)*k/n,y=A.y+(B.y-A.y)*k/n;
      const z=drop.tip(x,y);if(z>zm)zm=z;}
    return Math.max(zm+1,Math.min(secu,zm+5));
  };
  // TRANSITION au contact entre deux traces (2026-10-14-006, demande : « les
  // transitions sont entre 2 traces égales au pas défini, pas plus ! » — le
  // glissement A* du 003 traversait la pièce et laissait des traces) : une
  // fin de séquence ne glisse vers le départ de la suivante que si celui-ci
  // est à <= 1,5 pas et en ligne directe dans la région ; sinon sortie en
  // arc, remontée Z rapide, rapide vers la nouvelle entrée.
  const linkStep=step*1.5;
  const inReg=function(x,y){
    const i=Math.round((x-bx0)/g),j=Math.round((y-by0)/g);
    if(i<0||j<0||i>=nx||j>=ny||!inside[j*nx+i])return false;
    return !zoneAt||zoneAt(x,y);
  };
  const segIn=function(a,b){
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/(g*0.5)));
    for(let k=1;k<n;k++)if(!inReg(a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n))return false;
    return true;
  };
  // points 3D d'un tracé XY : pas 0,4 mm, Z = descente outil ; un segment
  // dont le milieu passe sous la surface est recoupé (falaise : montée
  // quasi verticale, jamais de corde dans la matière)
  const surfPts=function(xy,z0,z1){
    const out=[];
    const zOf=function(x,y,zf){let z=drop.tip(x,y);return z>-1/0?z:zf;};
    const seg=function(a,b,dep){
      const mx=(a.x+b.x)/2,my=(a.y+b.y)/2,zm=zOf(mx,my,(a.z+b.z)/2);
      let over=zm>(a.z+b.z)/2+0.002;
      for(let q=1;q<4&&!over;q+=2){const t=q/4;
        if(zOf(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z)>a.z+(b.z-a.z)*t+0.002)over=true;}
      if(over){
        if(dep<5){const m={x:mx,y:my,z:zm};seg(a,m,dep+1);seg(m,b,dep+1);return;}
        if(b.z>a.z)out.push({x:a.x,y:a.y,z:Math.max(b.z,zm)});
        else out.push({x:b.x,y:b.y,z:Math.max(a.z,zm)});
      }
      out.push(b);
    };
    let prev={x:xy[0][0],y:xy[0][1],z:z0};
    for(let i=1;i<xy.length;i++){
      const a=xy[i-1],b=xy[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.ceil(l/0.4));
      for(let k=1;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,y=a[1]+(b[1]-a[1])*k/n;
        const last=(i===xy.length-1&&k===n);
        const p={x:x,y:y,z:last?z1:zOf(x,y,prev.z)};
        seg(prev,p,0);prev=p;}
    }
    return out;
  };
  const slide=function(A,TA,B,TB,lim){
    if(Math.hypot(B.x-A.x,B.y-A.y,B.z-A.z)>(lim||linkStep))return null;
    if(!segIn([A.x,A.y],[B.x,B.y]))return null;
    const dAB=Math.hypot(B.x-A.x,B.y-A.y);
    let xy=[[A.x,A.y],[B.x,B.y]];
    // raccord tangent (Hermite XY) quand il reste dans la région
    const k0=dAB*0.8;
    const lt0=Math.hypot(TA.x,TA.y)||1,lt1=Math.hypot(TB.x,TB.y)||1;
    const sp=faoSplinePts({x:A.x,y:A.y,z:0},{x:TA.x/lt0*k0,y:TA.y/lt0*k0,z:0},{x:B.x,y:B.y,z:0},{x:TB.x/lt1*k0,y:TB.y/lt1*k0,z:0},Math.max(2,Math.ceil(dAB/0.4)));
    const xs=sp.map(function(p){return [p.x,p.y];});
    let ok=true;for(let q=1;q<xs.length&&ok;q++)if(!inReg(xs[q][0],xs[q][1]))ok=false;
    if(ok)xy=xs;
    return surfPts(xy,A.z,B.z);
  };
  const emitLoop=function(tp){
    for(let i=1;i<tp.length;i++)push({r:0,x:tp[i].x,y:tp[i].y,z:tp[i].z});
  };
  // orientation : côté usiné (champ bas) à droite ⇒ la boucle iso est
  // orientée « haut à gauche » par faoScIso : sens naturel = bon sens.
  let lastSense=1;
  let seqCount=0;
  for(;;){
    // départ d'une séquence : groupe le plus petit restant (fronts du bas
    // vers le haut, puis restes), parmi ses boucles DISPONIBLES (mères
    // faites) : la plus proche de la position courante (au départ du
    // programme : le niveau le plus bas)
    let gmin=1/0;
    for(let i=0;i<loops.length;i++)if(!used[i]&&loops[i].g<gmin)gmin=loops[i].g;
    if(gmin===1/0)break;
    let bi=-1,bd=1/0;
    for(let i=0;i<loops.length;i++){
      if(used[i]||loops[i].g!==gmin)continue;
      let av=true;for(let q=0;q<parents[i].length;q++)if(!used[parents[i][q]]){av=false;break;}
      if(!av)continue;
      // passe ouverte : distance à son DÉBUT (sens de coupe gardé) ; couture : au bout le plus proche
      const L0=loops[i];let d;
      if((cur||dep)&&!L0.closed){const a=L0.tp[0],b=L0.tp[L0.tp.length-1];
        d=dRef(a);
        if(L0.seam)d=Math.min(d,dRef(b));}
      else if(cur)d=near(L0,cur).d;
      else if(dep){d=1/0;const T=L0.tp,st=Math.max(1,Math.floor(T.length/400));for(let k=0;k<T.length;k+=st){const v=dRef(T[k]);if(v<d)d=v;}}
      else d=L0.lvl;
      if(d<bd){bd=d;bi=i;}
    }
    if(bi<0){for(let i=0;i<loops.length;i++)if(!used[i]&&loops[i].g===gmin){bi=i;break;}}
    let lp=loops[bi];used[bi]=1;
    let tp=lp.tp;
    lastSense=1;
    // point de départ : proche de la position courante ET du niveau suivant
    // (une pointe de lentille éloignerait la liaison vers l'anneau suivant)
    let si=0;
    const rNew=(lp.seam||lp.coupe)?Math.min(rE,1.5):rE;
    if(!lp.closed){
      // couture : départ par le bout le plus proche ; passe coupée : sens gardé
      if(lp.seam&&(cur||dep)&&dRef(tp[tp.length-1])<dRef(tp[0]))tp=tp.slice().reverse();
    }else{
      let nxt=null;
      for(let i=0;i<loops.length;i++)if(!used[i]&&loops[i].g===lp.g&&loops[i].lvl===lp.lvl+1){
        if(!nxt)nxt=[];nxt.push(loops[i]);}
      let best=1/0;
      const stp=Math.max(1,Math.floor(tp.length/400));
      for(let i=0;i<tp.length-1;i+=stp){
        let c=dRef(tp[i]);
        if(nxt){let dn=1/0;for(let k=0;k<nxt.length;k++){const r=near(nxt[k],tp[i]);if(r.d<dn)dn=r.d;}
          c+=3*dn;}
        if(c<best){best=c;si=i;}
      }
    }
    if(lp.closed)tp=rotate(tp,si,0);
    const S=tp[0];
    const TS=tangentAt(tp,0);
    const lin=conform(leadIn(S,TS,rNew)); // cordes de l'arc contrôlées (2026-10-14-012)
    // couture : d'une passe coupée à la suivante, glissement le long de la ligne de
    // rencontre (déjà finie) jusqu'à 4 mm plutôt qu'une remontée
    const sl=first?null:slide(cur,curT,S,TS,(lp.coupe&&prevCoupe)?Math.max(linkStep,4):0);
    if(sl){
      for(let k=0;k<sl.length;k++)push({r:0,tr:1,x:sl[k].x,y:sl[k].y,z:sl[k].z});
      diag.slides=(diag.slides||0)+1;
    }else{
      if(first){
        push({r:1,x:lin[0].x,y:lin[0].y,z:secu});
        first=false;
      }else{
        // sortie de la séquence précédente puis saut local
        const lo=conform([cur].concat(leadOut(cur,curT,rCur))).slice(1);
        lo.forEach(function(p){push({r:0,ent:1,x:p.x,y:p.y,z:p.z});});
        const E=lo[lo.length-1];
        const H=hopZ(E,lin[0]);
        if(H>E.z+1e-9)push({r:1,x:E.x,y:E.y,z:H});
        push({r:1,x:lin[0].x,y:lin[0].y,z:H});
        diag.lifts=(diag.lifts||0)+1;
      }
      // descente rapide jusqu'au-dessus de l'arc d'entrée (0,5 mm), puis arc
      const zA=lin[0].z;
      push({r:1,x:lin[0].x,y:lin[0].y,z:zA+0.5});
      for(let k=0;k<lin.length;k++)push({r:0,ent:1,x:lin[k].x,y:lin[k].y,z:lin[k].z});
    }
    emitLoop(tp);
    cur=tp[tp.length-1];curT=tangentAt(tp,tp.length-1);rCur=rNew;prevCoupe=!!lp.coupe;
    if(lp.crayon)diag.seqCrayon=(diag.seqCrayon||0)+1;else seqCount++; // V1.7.14 : passes crayon comptées à part
    // enchaînement : niveau suivant du même groupe, proche → liaison en S
    for(;;){
      let nb=-1,nd=1/0,ni=0,ns=0;
      if(!lp.closed)break; // passes ouvertes : enchaînées par la boucle principale
      for(let i=0;i<loops.length;i++){
        if(used[i]||loops[i].g!==lp.g||loops[i].lvl!==lp.lvl+1||!loops[i].closed)continue;
        const r=near(loops[i],cur);if(r.d<nd){nd=r.d;nb=i;ni=r.i;ns=r.s;}
      }
      // 2026-10-14-006 : transition seulement vers la trace au pas (<= 1,5 pas)
      if(nb<0||nd>linkStep)break;
      const nx=loops[nb];used[nb]=1;
      let tq=nx.tp;
      if(bidir){lastSense=-lastSense;
        if(lastSense<0){tq=tq.slice().reverse();const rr=near({tp:tq},cur);ni=rr.i;ns=rr.s;}}
      // avance raccourcie si la liaison dépasse « 1,5 pas en travers + avance »
      // (anneau lissé sur une paroi raide)
      let a2=Math.min(adv,nx.len*0.2),tr=rotate(tq,ni,ns+a2);
      for(let q=0;q<6&&Math.hypot(tr[0].x-cur.x,tr[0].y-cur.y,tr[0].z-cur.z)>Math.hypot(linkStep,adv);q++){
        a2*=0.75;tr=rotate(tq,ni,ns+a2);}
      const S2=tr[0],T2=tangentAt(tr,0);
      // liaison Hermite XY (tangentes aux 2 boucles), Z = descente outil
      const chord=Math.hypot(S2.x-cur.x,S2.y-cur.y);
      const k0=chord*0.8;
      const P0={x:cur.x,y:cur.y,z:cur.z},P1={x:S2.x,y:S2.y,z:S2.z};
      const lt0=Math.hypot(curT.x,curT.y)||1,lt1=Math.hypot(T2.x,T2.y)||1;
      const sp=faoSplinePts(P0,{x:curT.x/lt0*k0,y:curT.y/lt0*k0,z:0},P1,{x:T2.x/lt1*k0,y:T2.y/lt1*k0,z:0},Math.ceil(chord/0.4));
      const sz=surfPts(sp.map(function(s){return [s.x,s.y];}),P0.z,S2.z);
      for(let k=0;k<sz.length;k++)push({r:0,tr:1,x:sz[k].x,y:sz[k].y,z:sz[k].z});
      emitLoop(tr);
      cur=tr[tr.length-1];curT=tangentAt(tr,tr.length-1);
      lp=nx;
      if(moves.length%4000<200)yield moves;
    }
    yield moves;
  }
  if(cur){
    const lo=conform([cur].concat(leadOut(cur,curT,rCur))).slice(1);
    lo.forEach(function(p){push({r:0,ent:1,x:p.x,y:p.y,z:p.z});});
    const E=lo[lo.length-1];
    if(E.z<secu)push({r:1,x:E.x,y:E.y,z:secu});
  }
  diag.seq=seqCount;
  diag.loops=loops.length;
  diag.ms=Date.now()-t0;
  return moves;
}
function faoGenScallop(mesh,o){
  const it=faoGenScallopIt(mesh,o);
  let r;while(!(r=it.next()).done){}
  return r.value;
}
