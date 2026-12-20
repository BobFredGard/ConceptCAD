/* ═══════════════════════════════════════════════════════════════════════════
   MAILLAGE (V1.22.0) — une FORME LIBRE tendue sur une cage de points, comme les formes de
   Fusion 360 : on place quelques points, la peau passe en douceur entre eux. Demande de Fred
   (carrosserie de la Renault 4L) : « crée un module de MESH pour créer des surfaces de type MESH ».

   f = {type:'maille', op:'add'|'cut', body,
        pts:[[x,y,z]…]      points de la cage (repère de la pièce, mm),
        faces:[[i,j,k,l]…]  faces de la cage (3 points ou plus ; normale vers l'extérieur),
        plis:[[i,j]…]       arêtes vives : la peau y garde une ligne marquée,
        sym:'XZ'|'YZ'|'XY'  la cage décrit une moitié ; l'autre est son reflet (points du plan communs),
        niv:0…3             affinage de la cage avant de tendre la peau (1 d'office),
        ep:0|mm,            0 = forme pleine ; sinon coque creuse de cette épaisseur
        passe:true}         la peau PASSE par les points (sinon elle est attirée par eux, comme dans Fusion)
   Calcul : subdivision de Catmull-Clark (règles de pli : arête vive = milieu, sommet à deux plis
   = courbe), puis UN carreau bicubique par face (Loop & Schaefer 2008) — exact partout où quatre
   faces se rejoignent, tangent à peu près ailleurs. Les carreaux voisins partagent leurs bords au
   point près : la peau est cousue en solide par le noyau, et se découpe comme toute autre pièce.
   ═══════════════════════════════════════════════════════════════════════════ */
const ML_NIV_MAX=3,ML_FACES_MAX=8000;
let mlNew=null,mlSel=[]; // forme en cours de création ; points choisis de la forme affichée

function mlAxe(sym){return sym==='YZ'?0:sym==='XZ'?1:sym==='XY'?2:-1;}
function mlCle(a,b){return a<b?a+'_'+b:b+'_'+a;}
function mlNiv(f){const n=f.niv==null?1:Math.round(+f.niv);return Math.max(0,Math.min(ML_NIV_MAX,isFinite(n)?n:1));}
function mlName(f){return 'Maillage'+((f.op||'add')==='cut'?' (découpe)':'')+' · '+(f.pts||[]).length+' points';}

// Cage complète : symétrie appliquée → {P:[points], F:[faces], K:Set(arêtes vives), M:[reflet de chaque point]}
function mlCage(f){
  const P=(f.pts||[]).map(p=>[+p[0],+p[1],+p[2]]),F=(f.faces||[]).map(q=>q.map(Number)),K=new Set((f.plis||[]).map(e=>mlCle(+e[0],+e[1])));
  const ax=mlAxe(f.sym);let M=null;
  if(ax>=0){
    const n=P.length;M=new Array(n);
    for(let i=0;i<n;i++){if(Math.abs(P[i][ax])<1e-6){P[i][ax]=0;M[i]=i;}else{const q=P[i].slice();q[ax]=-q[ax];M[i]=P.length;P.push(q);}}
    const nf=F.length;
    for(let i=0;i<nf;i++){if(F[i].every(v=>M[v]===v))throw new Error('la face '+(i+1)+' est couchée dans le plan de symétrie');F.push(F[i].map(v=>M[v]).reverse());}
    Array.from(K).forEach(k=>{const e=k.split('_');K.add(mlCle(M[+e[0]],M[+e[1]]));});
  }
  return{P,F,K,M};
}
// Arêtes de la cage : clé → {a,b,f:[faces]} ; la cage doit être fermée et tournée d'un seul côté
function mlTopo(P,F){
  const E=new Map(),D=new Set();
  F.forEach((q,fi)=>{
    const m=q.length;if(m<3)throw new Error('la face '+(fi+1)+' a moins de trois points');
    for(let i=0;i<m;i++){
      const a=q[i],b=q[(i+1)%m];
      if(!(a>=0&&a<P.length)||a!==Math.round(a))throw new Error('la face '+(fi+1)+' cite un point qui n’existe pas');
      if(a===b)throw new Error('la face '+(fi+1)+' cite deux fois le même point');
      const d=a+'>'+b;if(D.has(d))throw new Error('deux faces tournent en sens contraires le long de l’arête '+(a+1)+' – '+(b+1));D.add(d);
      const k=mlCle(a,b);let e=E.get(k);if(!e){e={a:Math.min(a,b),b:Math.max(a,b),f:[]};E.set(k,e);}e.f.push(fi);
    }
  });
  for(const e of E.values()){
    if(e.f.length===1)throw new Error('cage ouverte : l’arête entre les points '+(e.a+1)+' et '+(e.b+1)+' n’a qu’une face');
    if(e.f.length>2)throw new Error('plus de deux faces sur l’arête '+(e.a+1)+' – '+(e.b+1));
  }
  return E;
}
function mlVoisins(P,F,K){ // par point : ses faces [face, rang] et ses voisins d'arête vive
  const VF=P.map(()=>[]),VK=P.map(()=>[]);
  F.forEach((q,fi)=>q.forEach((v,i)=>VF[v].push([fi,i])));
  K.forEach(k=>{const e=k.split('_'),a=+e[0],b=+e[1];if(VK[a]&&VK[b]){VK[a].push(b);VK[b].push(a);}});
  return{VF,VK};
}
function mlVolume(P,F){let v=0;F.forEach(q=>{const a=P[q[0]];for(let i=1;i<q.length-1;i++){const b=P[q[i]],c=P[q[i+1]];
  v+=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0]);}});return v/6;}
// Un pas de Catmull-Clark, plis compris → cage affinée (toutes ses faces ont quatre côtés)
function mlSubdiv(M){
  const{P,F,K}=M,E=mlTopo(P,F),{VF,VK}=mlVoisins(P,F,K),n=P.length;
  const moy=L=>{const s=[0,0,0];L.forEach(p=>{s[0]+=p[0];s[1]+=p[1];s[2]+=p[2];});return s.map(v=>v/L.length);};
  const FP=F.map(q=>moy(q.map(v=>P[v])));
  const NP=new Array(n),EI=new Map(),NK=new Set();
  const VE=P.map(()=>[]);
  for(const[k,e]of E){
    const mid=moy([P[e.a],P[e.b]]),vif=K.has(k);
    const idx=Math.max(NP.length,n);NP[idx]=vif?mid:moy([P[e.a],P[e.b],FP[e.f[0]],FP[e.f[1]]]);EI.set(k,idx);
    VE[e.a].push(mid);VE[e.b].push(mid);
    if(vif){NK.add(mlCle(e.a,idx));NK.add(mlCle(e.b,idx));}
  }
  for(let v=0;v<n;v++){
    const p=P[v],k=VK[v].length,m=VF[v].length;
    if(!m){NP[v]=p.slice();continue;}
    if(k>=3)NP[v]=p.slice();
    else if(k===2){const a=P[VK[v][0]],b=P[VK[v][1]];NP[v]=[0,1,2].map(i=>(6*p[i]+a[i]+b[i])/8);}
    else{const Q=moy(VF[v].map(x=>FP[x[0]])),R=moy(VE[v]);NP[v]=[0,1,2].map(i=>(Q[i]+2*R[i]+(m-3)*p[i])/m);}
  }
  const f0=NP.length,NF=[];
  F.forEach((q,fi)=>{NP.push(FP[fi]);const m=q.length;
    for(let i=0;i<m;i++)NF.push([q[i],EI.get(mlCle(q[i],q[(i+1)%m])),f0+fi,EI.get(mlCle(q[(i+m-1)%m],q[i]))]);});
  return{P:NP,F:NF,K:NK};
}
// Cage prête à tendre : symétrie, sens des faces, affinage
function mlAffinee(f,dec){
  let M=mlCage(f);
  if(!M.P.length||!M.F.length)throw new Error('la cage est vide');
  mlTopo(M.P,M.F);
  if(mlVolume(M.P,M.F)<0)M.F=M.F.map(q=>q.slice().reverse());
  if(dec)M.P=mlDecale(M.P,M.F,dec);
  if(f.passe)M=mlPasse(M);
  let niv=mlNiv(f);if(!niv&&M.F.some(q=>q.length!==4))niv=1;
  if(M.F.reduce((s,q)=>s+q.length,0)/4*Math.pow(4,niv)>ML_FACES_MAX)throw new Error('cage trop fine pour ce niveau de lissage (plus de '+ML_FACES_MAX+' carreaux)');
  for(let i=0;i<niv;i++)M=mlSubdiv(M);
  return M;
}
// Cage décalée vers l'intérieur de d (le long des normales moyennes) : paroi d'une coque
function mlDecale(P,F,d){
  const N=P.map(()=>[0,0,0]);
  F.forEach(q=>{const n=[0,0,0],m=q.length;
    for(let i=0;i<m;i++){const a=P[q[i]],b=P[q[(i+1)%m]];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1]);}
    const l=Math.hypot(n[0],n[1],n[2])||1;q.forEach(v=>{N[v][0]+=n[0]/l;N[v][1]+=n[1]/l;N[v][2]+=n[2]/l;});});
  return P.map((p,i)=>{const n=N[i],l=Math.hypot(n[0],n[1],n[2])||1;return[p[0]-n[0]/l*d,p[1]-n[1]/l*d,p[2]-n[2]/l*d];});
}
// Carreaux : 16 points de Bézier par face (rangée par rangée), bords communs aux voisins
function mlCoins(P,F,VF,VK){ // points intérieurs de chaque face, et point de la PEAU sous chaque point de la cage
  const B=F.map(q=>{const m=q.length;return q.map((v,i)=>{const n=VF[v].length,p=P[v],a=P[q[(i+1)%m]],b=P[q[(i+m-1)%m]];
    let o=[0,0,0];if(m===4)o=P[q[(i+2)%4]];else{for(let j=2;j<m-1;j++){const t=P[q[(i+j)%m]];o[0]+=t[0];o[1]+=t[1];o[2]+=t[2];}if(m>3)o=o.map(t=>t/(m-3));else o=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];}
    return[0,1,2].map(k=>(n*p[k]+2*a[k]+2*b[k]+o[k])/(n+5));});});
  const C=P.map((p,v)=>{const k=VK[v].length;
    if(k>=3||!VF[v].length)return p.slice();
    if(k===2){const a=P[VK[v][0]],b=P[VK[v][1]];return[0,1,2].map(i=>(4*p[i]+a[i]+b[i])/6);}
    const s=[0,0,0];VF[v].forEach(x=>{const q=B[x[0]][x[1]];s[0]+=q[0];s[1]+=q[1];s[2]+=q[2];});return s.map(t=>t/VF[v].length);});
  return{B,C};
}
// « La peau passe par les points » : cage corrigée pas à pas jusqu'à ce que la peau touche chaque point donné
function mlPasse(M){
  const{F,K}=M,T=M.P,{VF,VK}=mlVoisins(T,F,K);let P=T.map(p=>p.slice());
  for(let it=0;it<60;it++){
    const C=mlCoins(P,F,VF,VK).C;let e=0;
    P=P.map((p,i)=>{const d=[T[i][0]-C[i][0],T[i][1]-C[i][1],T[i][2]-C[i][2]];e=Math.max(e,Math.abs(d[0]),Math.abs(d[1]),Math.abs(d[2]));return[p[0]+d[0],p[1]+d[1],p[2]+d[2]];});
    if(e<1e-4)break;
  }
  return{P,F,K};
}
function mlCarreaux(M){
  const{P,F,K}=M,E=mlTopo(P,F),{VF,VK}=mlVoisins(P,F,K);
  if(F.some(q=>q.length!==4))throw new Error('carreaux : faces à quatre côtés attendues');
  const{B,C}=mlCoins(P,F,VF,VK);
  const bord=(v,w)=>{ // point de bord près de v, sur l'arête v – w
    const k=mlCle(v,w);
    if(K.has(k))return[0,1,2].map(i=>(2*P[v][i]+P[w][i])/3);
    const e=E.get(k),a=B[e.f[0]][F[e.f[0]].indexOf(v)],b=B[e.f[1]][F[e.f[1]].indexOf(v)];
    return[0,1,2].map(i=>(a[i]+b[i])/2);};
  return F.map((q,fi)=>{const[v0,v1,v2,v3]=q,b=B[fi];
    return[C[v0],bord(v0,v1),bord(v1,v0),C[v1], bord(v0,v3),b[0],b[1],bord(v1,v2), bord(v3,v0),b[3],b[2],bord(v2,v1), C[v3],bord(v3,v2),bord(v2,v3),C[v2]];});
}
function mlBezier(N,u,v){ // point d'un carreau
  const b=t=>{const s=1-t;return[s*s*s,3*s*s*t,3*s*t*t,t*t*t];},bu=b(u),bv=b(v),p=[0,0,0];
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){const w=bu[i]*bv[j],q=N[j*4+i];p[0]+=w*q[0];p[1]+=w*q[1];p[2]+=w*q[2];}
  return p;
}
// Peau en triangles (affichage sans noyau, contrôles) : n pas par côté de carreau
function mlTriangles(f,n,dec){
  const Q=mlCarreaux(mlAffinee(f,dec));n=n||4;
  const pos=new Float32Array(Q.length*(n+1)*(n+1)*3),idx=[];let o=0;
  Q.forEach((N,qi)=>{const b=qi*(n+1)*(n+1);
    for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const p=mlBezier(N,i/n,j/n);pos[o++]=p[0];pos[o++]=p[1];pos[o++]=p[2];}
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=b+j*(n+1)+i,c=a+1,d=a+n+1,e=d+1;idx.push(a,c,e,a,e,d);}});
  return{pos,idx,carreaux:Q.length};
}
// Diagnostic commun (panneau, création, noyau) → {ok, msg, n:carreaux}
function mlCheck(f){
  try{
    if(!Array.isArray(f.pts)||f.pts.length<4)return{ok:false,msg:'il faut au moins quatre points'};
    if(f.pts.some(p=>!Array.isArray(p)||p.length<3||p.slice(0,3).some(v=>!isFinite(+v))))return{ok:false,msg:'un point n’a pas ses trois coordonnées'};
    if(!Array.isArray(f.faces)||!f.faces.length)return{ok:false,msg:'la cage n’a aucune face'};
    if(+f.ep<0)return{ok:false,msg:'épaisseur négative'};
    const M=mlAffinee(f);
    if(!(Math.abs(mlVolume(M.P,M.F))>1e-9))return{ok:false,msg:'la cage est plate : elle n’enferme aucun volume'};
    return{ok:true,msg:'',n:M.F.length};
  }catch(e){return{ok:false,msg:String(e&&e.message||e)};}
}
// ── solide EXACT (noyau OCCT) ───────────────────────────────────────────────
function occMlSolide(f,dec,bins){
  const Q=mlCarreaux(mlAffinee(f,dec)),bin=[];
  try{
    const KN=occBinPush(bin,new occt.TColStd_Array1OfReal_2(1,2)),MU=occBinPush(bin,new occt.TColStd_Array1OfInteger_2(1,2));
    KN.SetValue(1,0);KN.SetValue(2,1);MU.SetValue(1,4);MU.SetValue(2,4);
    const pt=occBinPush(bin,new occt.gp_Pnt_1()),faces=[];
    Q.forEach(N=>{
      const A=occBinPush(bin,new occt.NCollection_Array2_gp_Pnt_2(1,4,1,4));
      for(let j=0;j<4;j++)for(let i=0;i<4;i++){const p=N[j*4+i];pt.SetCoord_2(p[0],p[1],p[2]);A.SetValue(i+1,j+1,pt);}
      const S=occBinPush(bin,new occt.Geom_BSplineSurface_1(A,KN,KN,MU,MU,3,3,false,false));
      const mf=occBinPush(bin,new occt.BRepBuilderAPI_MakeFace_14(S,0,1,0,1,1e-7));
      if(!mf.IsDone())throw new Error('carreau de la peau impossible');
      faces.push(occBinPush(bin,mf.Face()));
    });
    for(const tol of [1e-5,1e-4,1e-3]){
      const sew=occBinPush(bin,new occt.BRepBuilderAPI_Sewing(tol,true,true,true,false));
      faces.forEach(x=>sew.Add(x));
      sew.Perform(occBinPush(bin,new occt.Message_ProgressRange_1()));
      if(sew.NbFreeEdges())continue;
      let s=occShapeCopy(occBinPush(bin,sew.SewedShape()));
      if(!s||s.IsNull())continue;
      s=occShellToSolid(s);
      const sol=occSubShapes(s,'TopAbs_SOLID'),nSol=sol.length;occDispose(sol);
      if(nSol!==1){occFree(s);continue;}
      if(occShapeVolume(s)<0){const r=s.Reversed();occFree(s);s=r;}
      return s;
    }
    throw new Error('la peau ne se referme pas');
  }finally{occDispose(bin);}
}
function occShapeOfMaille(f){
  const ck=mlCheck(f);
  if(!ck.ok)throw new Error(ck.msg);
  const bins=[],warns=[];
  let s=null,dedans=null;
  try{
    s=occMlSolide(f,0);
    const ep=+f.ep||0;
    if(ep>0){ // coque : la même cage rentrée de l'épaisseur est retirée
      try{
        dedans=occMlSolide(f,ep);
        if(!(occShapeVolume(dedans)>1e-9)||occShapeVolume(dedans)>=occShapeVolume(s))throw new Error('épaisseur trop forte');
        const r=occCut(s,dedans);
        if(!r||r.IsNull()||!(occShapeVolume(r)>1e-9))throw new Error('creusage impossible');
        occFree(s);s=r;
      }catch(e){warns.push('forme laissée pleine : '+String(e&&e.message||e));}
      finally{occFree(dedans);dedans=null;}
    }
    if(!(occShapeVolume(s)>1e-9))throw new Error('maillage sans volume');
    try{nomsPrefixe(s,f.id);}catch(e){}
    const an=new occt.BRepCheck_Analyzer(s,true);
    try{if(!an.IsValid_2())warns.push('solide douteux : la peau se recoupe (points de la cage trop rapprochés ou croisés ?)');}finally{an.delete();}
    return{shape:s,bins,warnings:warns};
  }catch(e){occFree(s);occFree(dedans);occDispose(bins);throw e;}
}
// ── repli MAILLAGE (sans noyau) : la peau en triangles ─────────────────────
function legacyMailleGeos(f){
  const ck=mlCheck(f);
  if(!ck.ok)throw new Error(ck.msg);
  const T=mlTriangles(f,3),g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(T.pos,3));g.setIndex(T.idx);g.computeVertexNormals();
  return[g];
}
// ── document : signature, cages de départ, création ───────────────────────
function mlSig(f){return JSON.stringify([f.pts,f.faces,f.plis||[],f.sym||'',mlNiv(f),+f.ep||0,f.passe?1:0]);}
// Boîte quadrillée : o={L,l,h (tailles en X, Y, Z), c:[centre], nx,ny,nz, sym} → {pts,faces}
function mlBoite(o){
  const L=+o.L,l=+o.l,h=+o.h,c=o.c||[0,0,0],ax=mlAxe(o.sym);
  if(!(L>0&&l>0&&h>0))throw new Error('boîte : trois tailles positives attendues');
  const N=[o.nx,o.ny,o.nz].map(v=>Math.max(1,Math.min(24,Math.round(+v)||1))),T=[L,l,h];
  const lo=[0,1,2].map(k=>k===ax?0:c[k]-T[k]/2),hi=[0,1,2].map(k=>k===ax?T[k]/2:c[k]+T[k]/2);
  const pts=[],id=new Map(),P=(i,j,k)=>{const key=i+','+j+','+k;let v=id.get(key);
    if(v==null){v=pts.length;id.set(key,v);pts.push([lo[0]+(hi[0]-lo[0])*i/N[0],lo[1]+(hi[1]-lo[1])*j/N[1],lo[2]+(hi[2]-lo[2])*k/N[2]]);}return v;};
  const faces=[];
  for(let a=0;a<3;a++){const b=(a+1)%3,d=(a+2)%3;
    [0,1].forEach(haut=>{
      if(!haut&&a===ax)return; // côté du plan de symétrie : laissé ouvert, le reflet le referme
      for(let u=0;u<N[b];u++)for(let v=0;v<N[d];v++){
        const q=[[u,v],[u+1,v],[u+1,v+1],[u,v+1]].map(([x,y])=>{const t=[0,0,0];t[a]=haut?N[a]:0;t[b]=x;t[d]=y;return P(t[0],t[1],t[2]);});
        faces.push(haut?q:q.reverse());}});}
  return{pts,faces};
}
function mlCreate(o){
  const f={id:uid('ml'),type:'maille',name:'',op:o.op==='cut'?'cut':'add',pts:o.pts.map(p=>[+p[0],+p[1],+p[2]]),faces:o.faces.map(q=>q.map(Number)),visible:true};
  if(Array.isArray(o.plis)&&o.plis.length)f.plis=o.plis.map(e=>[+e[0],+e[1]]);
  if(mlAxe(o.sym)>=0)f.sym=o.sym;
  f.niv=mlNiv(o);if(+o.ep>0)f.ep=+o.ep;if(o.passe)f.passe=true;
  f.name=o.name||mlName(f);
  addFeature(f);
  return f;
}
// ── PANNEAUX ──────────────────────────────────────────────────────────────
function mlNumIn(val,onSet,w,min){
  const i=document.createElement('input');i.type='text';i.inputMode='decimal';i.style.width=(w||62)+'px';
  i.value=String(+(+val).toFixed(3)).replace('.',',');
  const c=()=>{const v=parseFloat(String(i.value).replace(',','.'));if(isFinite(v)&&(min==null||v>=min)&&Math.abs(v-(+val))>1e-9)onSet(v);else i.value=String(+(+val).toFixed(3)).replace('.',',');};
  i.addEventListener('change',c);i.addEventListener('keydown',e=>{if(e.key==='Enter'){c();i.blur();}e.stopPropagation();});
  i.addEventListener('click',e=>e.stopPropagation());
  return i;
}
function mlLigne(L){const d=document.createElement('div');d.style.cssText='display:flex;gap:6px;align-items:center;flex-wrap:wrap';
  L.forEach(x=>{if(typeof x==='string'){const s=document.createElement('span');s.className='pnl-note';s.style.margin='0';s.textContent=x;d.appendChild(s);}else d.appendChild(x);});return d;}
function mlSymSel(v,fn){return extSeg([['','◻','Aucune','La cage décrit toute la forme'],['XZ','◫','Gauche / droite','Moitié + reflet par le plan XZ (Y = 0)'],['YZ','◫','Avant / arrière','Moitié + reflet par le plan YZ (X = 0)'],['XY','⬓','Haut / bas','Moitié + reflet par le plan XY (Z = 0)']],v||'',fn);}
function mlNivSel(v,fn){return extSeg([[0,'▢','Brut','La peau suit la cage telle quelle'],[1,'◔','Doux','Un affinage (d’office)'],[2,'◑','Fin','Deux affinages'],[3,'●','Très fin','Trois affinages — plus lent']].map(x=>[String(x[0]),x[1],x[2],x[3]]),String(v),s=>fn(+s));}
function mlPasseSel(v,fn){return extSeg([['0','◌','Attirée','La peau est attirée par les points, sans les toucher (comme dans Fusion 360)'],['1','◉','Passe par les points','La peau touche chaque point de la cage']],v?'1':'0',s=>fn(s==='1'));}
function askMaille(){
  mlNew={op:'add',L:120,l:80,h:50,nx:2,ny:2,nz:1,sym:'',niv:1,ep:0};
  sel={kind:null,id:null};renderNewMaille();
  try{faceEl.textContent='Maillage : réglez la boîte de départ, puis Créer. Les points se déplacent ensuite dans la vue.';}catch(e){}
}
function renderNewMaille(){
  if(!mlNew)return;
  const p=$('props');p.innerHTML='';const o=mlNew,re=()=>renderNewMaille();
  const h=document.createElement('div');h.className='pnl-h';h.textContent='Maillage (forme libre)';p.appendChild(h);
  fdynSec(p,'Opération',extSeg([['add','➕','Plot','Ajoute de la matière'],['cut','➖','Poche','Retire de la matière']],o.op,v=>{o.op=v;re();}));
  fdynSec(p,'Boîte de départ (X × Y × Z)',mlLigne([mlNumIn(o.L,v=>{o.L=v;re();},58,0.01),'×',mlNumIn(o.l,v=>{o.l=v;re();},58,0.01),'×',mlNumIn(o.h,v=>{o.h=v;re();},58,0.01),'mm']));
  fdynSec(p,'Cases de la cage (X, Y, Z)',mlLigne([mlNumIn(o.nx,v=>{o.nx=Math.round(v);re();},40,1),mlNumIn(o.ny,v=>{o.ny=Math.round(v);re();},40,1),mlNumIn(o.nz,v=>{o.nz=Math.round(v);re();},40,1)]));
  fdynSec(p,'Symétrie',mlSymSel(o.sym,v=>{o.sym=v;re();}));
  fdynSec(p,'Lissage',mlNivSel(o.niv,v=>{o.niv=v;re();}));
  fdynSec(p,'Peau',mlPasseSel(o.passe,v=>{o.passe=v;re();}));
  fdynSec(p,'Épaisseur de coque (0 = forme pleine)',mlLigne([mlNumIn(o.ep,v=>{o.ep=v;re();},58,0),'mm']));
  const n=document.createElement('div');n.className='pnl-note';n.style.marginTop='6px';
  try{const B=mlBoite(o),ck=mlCheck(Object.assign({},o,B));n.textContent=ck.ok?'✓ '+B.pts.length+' points, '+ck.n+' carreaux':'⚠ '+ck.msg;}catch(e){n.textContent='⚠ '+e.message;}
  p.appendChild(n);
  const b=document.createElement('div');b.className='pnl-btns';b.style.marginTop='8px';
  const ok=document.createElement('button');ok.className='primary';ok.textContent='✔ Créer';ok.onclick=mlNewOk;b.appendChild(ok);
  const no=document.createElement('button');no.textContent='✖ Annuler';no.onclick=()=>{mlNew=null;sel={kind:null,id:null};renderProps();};b.appendChild(no);
  p.appendChild(b);
}
function mlNewOk(){
  if(!mlNew)return;
  let B;try{B=mlBoite(mlNew);}catch(e){faceEl.textContent='Maillage : '+e.message;return;}
  const o=Object.assign({},mlNew,B),ck=mlCheck(o);
  if(!ck.ok){faceEl.textContent='Maillage : '+ck.msg;return;}
  const f=mlCreate(o);mlNew=null;mlSel=[];
  ghostHide=f.op==='cut'?f.id:null;
  sel={kind:'feature',id:f.id};
  markDirty();rebuild();renderTree();renderProps();
  faceEl.textContent='Maillage créé : '+f.name+' — cliquez un point de la cage et faites-le glisser.';
}
// Affiner la cage : chaque face devient quatre faces, la forme reste la même
function mlCageAffinee(f){
  const M=mlSubdiv(mlCage(Object.assign({},f,{niv:0}))),ax=mlAxe(f.sym);
  if(ax<0)return{pts:M.P,faces:M.F,plis:Array.from(M.K).map(k=>k.split('_').map(Number))};
  const moy=q=>q.reduce((s,v)=>s+M.P[v][ax],0)/q.length,map=new Map(),pts=[];
  const id=v=>{let i=map.get(v);if(i==null){i=pts.length;map.set(v,i);const p=M.P[v].slice();if(Math.abs(p[ax])<1e-6)p[ax]=0;pts.push(p);}return i;};
  const faces=M.F.filter(q=>moy(q)>1e-9).map(q=>q.map(id));
  const plis=Array.from(M.K).map(k=>k.split('_').map(Number)).filter(e=>map.has(e[0])&&map.has(e[1])).map(e=>[map.get(e[0]),map.get(e[1])]);
  return{pts,faces,plis};
}
// Symétrie changée sur une forme existante → {pts,faces,plis,sym} (ou erreur expliquée)
//  · retirée : le reflet devient de vrais points, la forme ne change pas ;
//  · posée : on garde la moitié du côté positif, la cage doit avoir une ligne de points sur le plan.
function mlSymChange(f,v){
  let pts=f.pts.map(p=>p.slice()),faces=f.faces.map(q=>q.slice()),plis=(f.plis||[]).map(e=>e.slice());
  if(mlAxe(f.sym)>=0){const M=mlCage(f);pts=M.P;faces=M.F;plis=Array.from(M.K).map(k=>k.split('_').map(Number));}
  const ax=mlAxe(v);
  if(ax<0)return{pts,faces,plis,sym:''};
  const nom={0:'X = 0',1:'Y = 0',2:'Z = 0'}[ax],e=1e-6;
  faces.forEach(q=>{if(q.some(i=>pts[i][ax]>e)&&q.some(i=>pts[i][ax]<-e))throw new Error('la cage n’a pas de ligne de points sur le plan '+nom+' : une face le traverse');});
  const garde=faces.filter(q=>q.reduce((t,i)=>t+pts[i][ax],0)/q.length>e);
  if(!garde.length)throw new Error('toute la cage est de l’autre côté du plan '+nom);
  const map=new Map(),P2=[],id=i=>{let j=map.get(i);if(j==null){j=P2.length;map.set(i,j);const p=pts[i].slice();if(Math.abs(p[ax])<=e)p[ax]=0;P2.push(p);}return j;};
  const F2=garde.map(q=>q.map(id));
  const K2=plis.filter(k=>map.has(k[0])&&map.has(k[1])).map(k=>[map.get(k[0]),map.get(k[1])]);
  const o={pts:P2,faces:F2,plis:K2,sym:v},ck=mlCheck(Object.assign({},f,o));
  if(!ck.ok)throw new Error(ck.msg);
  return o;
}
function mlPanel(p,f){
  fdynEnsure(f);
  mlSel=mlSel.filter(i=>i<f.pts.length);
  fdynSec(p,'Opération',extSeg([['add','➕','Plot','Ajoute de la matière'],['cut','➖','Poche','Retire de la matière']],f.op||'add',
    v=>fdynSet('opération de « '+f.name+' »',g=>{g.op=v;ghostHide=v==='cut'?g.id:null;})));
  fdynSec(p,'Symétrie',mlSymSel(f.sym,v=>{
    let o;try{o=mlSymChange(f,v);}catch(e){faceEl.textContent='Symétrie : '+e.message;return;}
    mlSel=[];fdynSet('symétrie de « '+f.name+' »',g=>{g.pts=o.pts;g.faces=o.faces;if(o.plis.length)g.plis=o.plis;else delete g.plis;if(o.sym)g.sym=o.sym;else delete g.sym;});
    faceEl.textContent=o.sym?'Symétrie posée : vous réglez une moitié, l’autre suit.':'Symétrie retirée : les deux côtés se règlent séparément.';}));
  fdynSec(p,'Lissage',mlNivSel(mlNiv(f),v=>fdynSet('lissage de « '+f.name+' »',g=>{g.niv=v;})));
  fdynSec(p,'Peau',mlPasseSel(f.passe,v=>fdynSet('peau de « '+f.name+' »',g=>{if(v)g.passe=true;else delete g.passe;})));
  fdynSec(p,'Épaisseur de coque (0 = forme pleine)',mlLigne([mlNumIn(+f.ep||0,v=>fdynSet('épaisseur de « '+f.name+' »',g=>{if(v>0)g.ep=v;else delete g.ep;}),58,0),'mm']));
  const i0=mlSel[0];
  if(i0!=null){
    const q=f.pts[i0],ax=mlAxe(f.sym),set=(k,v)=>fdynSet('point '+(i0+1)+' de « '+f.name+' »',g=>{g.pts[i0][k]=(k===ax&&Math.abs(q[k])<1e-6)?0:v;});
    fdynSec(p,'Point '+(i0+1)+(mlSel.length>1?' (et point '+(mlSel[1]+1)+')':'')+' — X, Y, Z',mlLigne([0,1,2].map(k=>mlNumIn(q[k],v=>set(k,v),62))));
    if(mlSel.length>1){
      const a=mlSel[0],b=mlSel[1],k=mlCle(a,b),vif=(f.plis||[]).some(e=>mlCle(e[0],e[1])===k),lie=f.faces.some(q=>{const m=q.length;return q.some((v,i)=>mlCle(v,q[(i+1)%m])===k);});
      const bt=document.createElement('button');bt.textContent=vif?'Adoucir l’arête entre ces deux points':'Marquer un pli vif entre ces deux points';bt.disabled=!lie;
      bt.title=lie?'':'Ces deux points ne sont pas reliés par une arête de la cage';
      bt.onclick=()=>fdynSet('pli de « '+f.name+' »',g=>{const L=(g.plis||[]).filter(e=>mlCle(e[0],e[1])!==k);if(!vif)L.push([a,b]);if(L.length)g.plis=L;else delete g.plis;});
      p.appendChild(bt);
    }
  }else{const n=document.createElement('div');n.className='pnl-note';n.textContent='Cliquez un point de la cage dans la vue pour le déplacer (glisser, ou X Y Z ici). Maj + clic : un second point, pour marquer un pli.';p.appendChild(n);}
  const af=document.createElement('button');af.textContent='Affiner la cage (4 × plus de points)';af.style.marginTop='6px';
  af.onclick=()=>{mlSel=[];fdynSet('cage de « '+f.name+' »',g=>{const C=mlCageAffinee(g);g.pts=C.pts;g.faces=C.faces;if(C.plis.length)g.plis=C.plis;else delete g.plis;g.niv=Math.max(0,mlNiv(g)-1);g.name=/^Maillage/.test(g.name)?mlName(g):g.name;});};
  p.appendChild(af);
  const n=document.createElement('div');n.className='pnl-note';n.style.marginTop='6px';
  const ck=mlCheck(f);n.textContent=ck.ok?'✓ '+f.pts.length+' points'+(f.sym?' (moitié + reflet)':'')+', '+ck.n+' carreaux':'⚠ '+ck.msg;p.appendChild(n);
  fdynFoot(p,f);
  mlCageMontre(f);
}
// ── la CAGE dans la vue : points à saisir, arêtes (plis en orange) ─────────
let mlVue=null; // {id, grp, drag}
function mlCageOte(){if(mlVue){try{scene.remove(mlVue.grp);mlVue.grp.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}catch(e){}mlVue=null;}}
function mlCageMontre(f){
  const garde=mlVue&&mlVue.drag;mlCageOte();
  let M;try{M=mlCage(f);}catch(e){return;}
  const grp=new THREE.Group();grp.name='mlCage';grp.renderOrder=999;
  const E=new Map();M.F.forEach(q=>q.forEach((v,i)=>{const w=q[(i+1)%q.length];E.set(mlCle(v,w),[v,w]);}));
  const seg=(vif)=>{const a=[];E.forEach((e,k)=>{if(M.K.has(k)===vif){a.push(...M.P[e[0]],...M.P[e[1]]);}});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(a,3));
    const l=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:vif?0xff8a00:0x4aa3ff,depthTest:false,transparent:true,opacity:vif?1:.75}));l.renderOrder=999;return l;};
  grp.add(seg(false));grp.add(seg(true));
  const n=f.pts.length,pos=[],col=[];
  M.P.forEach((p,i)=>{pos.push(p[0],p[1],p[2]);const s=mlSel.indexOf(i);if(s>=0)col.push(1,.54,0);else if(i<n)col.push(1,1,1);else col.push(.45,.6,.75);});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const pm=new THREE.Points(g,new THREE.PointsMaterial({size:9,sizeAttenuation:false,vertexColors:true,depthTest:false,transparent:true}));pm.renderOrder=1000;grp.add(pm);
  scene.add(grp);mlVue={id:f.id,grp,drag:garde||null};
  
}
function mlFeatVue(){return mlVue?doc.features.find(x=>x.id===mlVue.id&&x.type==='maille'):null;}
function mlPique(e){ // point de la cage sous le pointeur (moins de 11 px) → rang, ou -1
  const f=mlFeatVue();if(!f)return -1;
  const r=renderer.domElement.getBoundingClientRect(),v=new THREE.Vector3();let best=-1,bd=11;
  f.pts.forEach((p,i)=>{v.set(p[0],p[1],p[2]).project(camera);if(v.z<-1||v.z>1)return;
    const d=Math.hypot((v.x+1)/2*r.width+r.left-e.clientX,(1-v.y)/2*r.height+r.top-e.clientY);if(d<bd){bd=d;best=i;}});
  return best;
}
function mlGlisse(e){
  const d=mlVue&&mlVue.drag,f=mlFeatVue();if(!d||!f)return null;
  const r=renderer.domElement.getBoundingClientRect(),ray=new THREE.Raycaster();
  ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);
  const n=new THREE.Vector3();camera.getWorldDirection(n);
  const pl=new THREE.Plane().setFromNormalAndCoplanarPoint(n,new THREE.Vector3(d.p0[0],d.p0[1],d.p0[2])),o=new THREE.Vector3();
  if(!ray.ray.intersectPlane(pl,o))return null;
  const q=[o.x,o.y,o.z],ax=mlAxe(f.sym);if(ax>=0&&Math.abs(d.p0[ax])<1e-6)q[ax]=0; // un point du plan de symétrie y reste
  return q.map(v=>Math.round(v*100)/100);
}
(function(){
  if(typeof window==='undefined'||!window.addEventListener)return;
  const surVue=e=>typeof renderer!=='undefined'&&renderer&&e.target===renderer.domElement;
  window.addEventListener('pointerdown',e=>{
    if(!mlVue||e.button!==0||!surVue(e))return;
    if(!(sel&&sel.kind==='feature'&&sel.id===mlVue.id)){mlCageOte();return;}
    const i=mlPique(e);if(i<0)return;
    e.stopPropagation();e.preventDefault();
    const f=mlFeatVue();
    if(e.shiftKey&&mlSel.length&&mlSel[0]!==i)mlSel=[mlSel[0],i];else mlSel=[i];
    mlVue.drag={i,p0:f.pts[i].slice(),bouge:false,q:null};
    mlCageMontre(f);
  },true);
  window.addEventListener('pointermove',e=>{
    const d=mlVue&&mlVue.drag;if(!d)return;
    e.stopPropagation();e.preventDefault();
    const q=mlGlisse(e),f=mlFeatVue();if(!q||!f)return;
    d.bouge=true;d.q=q;
    const g=Object.assign({},f,{pts:f.pts.map((p,k)=>k===d.i?q:p)});
    const garde=mlVue.drag;mlCageMontre(g);mlVue.id=f.id;mlVue.drag=garde;
    try{faceEl.textContent='Point '+(d.i+1)+' : X '+q[0]+'  Y '+q[1]+'  Z '+q[2];}catch(x){}
  },true);
  window.addEventListener('pointerup',e=>{
    const d=mlVue&&mlVue.drag;if(!d)return;
    mlVue.drag=null;e.stopPropagation();
    const f=mlFeatVue();if(!f)return;
    if(d.bouge&&d.q){const q=d.q,i=d.i;fdynSet('point '+(i+1)+' de « '+f.name+' »',g=>{g.pts[i]=q;});}
    else renderProps();
  },true);
  setInterval(()=>{try{if(mlVue&&!mlVue.drag&&!(sel&&sel.kind==='feature'&&sel.id===mlVue.id))mlCageOte();}catch(e){}},500);
})();
