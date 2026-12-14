// V1.7.71 : CONGÉ PLUS LARGE QUE LA FACE VOISINE, FINI SUR SON ARÊTE (Fred, 14/12, MERLIN-43-004 : « faire un congé
// sur l'arête de gauche, plus grand que 3.5mm, qu'il soit tangent à la face de gauche et vienne finir sur l'arête de
// droite » ; « on part de l'autre arête, dans l'angle » ; « on peut faire les 2 »). Une arête (vive, ou dans l'angle) borde une face étroite (bande de 3,5 mm) : un congé R > 3,5 n'y tient pas, le
// noyau le refusait et l'appli appliquait R3,5, le plus grand qui passe. Ici l'arc est tangent à la grande face et
// passe par l'arête d'en face de la bande : la bande disparaît. Arête vive : matière ôtée ; dans l'angle : angle rempli.
// Coupe plane perpendiculaire à l'arête (P = arête, u = sens de la grande face A, nA sa normale sortante,
// Q = P + w·v l'arête d'en face de la bande B) : centre C = P + t·u − R·nA, |Q − C| = R
//   → t² − 2a·t + w² + 2R·b = 0, a = w·(v·u), b = w·(v·nA) ; t = a + √(a² − w² − 2R·b).
// L'outil (P, T, arc T→Q) est tiré le long de l'arête puis ôté de la pièce. Seulement : arête droite entre deux faces
// planes, convexe, bande rectangulaire (arête d'en face parallèle et aussi longue). Volume ôté contrôlé (aire de la
// coupe × longueur) : sinon rien n'est fait et le chemin habituel (plus grand rayon qui passe) reprend.

// Arête droite de la face f parallèle à d, la plus éloignée de la droite (P, d) : {w, v} ou null.
function cfaBandeFace(f,P,d,s0,s1){
  const E=occSubShapes(f,'TopAbs_EDGE');let best=null;
  try{
    E.forEach(e0=>{
      let ad=null,e=null;
      try{
        e=occt.TopoDS.Edge_1(e0);
        ad=new occt.BRepAdaptor_Curve_2(e);
        if(ad.GetType()!==occt.GeomAbs_CurveType.GeomAbs_Line)return;
        const a=occXyz(ad.Value(ad.FirstParameter())),b=occXyz(ad.Value(ad.LastParameter()));
        const ab=t3fSub(b,a),L=t3fLen(ab);if(L<1e-6)return;
        if(Math.abs(t3fDot(t3fNrm(ab),d))<1-1e-7)return;
        const pa=t3fSub(a,P),q=t3fAdd(pa,d,-t3fDot(pa,d)),w=t3fLen(q);
        if(w<1e-6)return;
        // la bande doit couvrir toute l'arête (rectangle) : sinon l'arc ne finirait pas sur une arête
        const ua=t3fDot(t3fSub(a,P),d),ub=t3fDot(t3fSub(b,P),d);
        const lo=Math.min(ua,ub),hi=Math.max(ua,ub);
        const cover=lo<=s0+1e-4&&hi>=s1-1e-4;
        if(!best||w>best.w)best={w,v:t3fNrm(q),cover};
      }catch(err){}finally{occFree(ad);occFree(e);}
    });
  }finally{occDispose(E);}
  return best;
}
// Outil d'un congé « fini sur l'arête » pour un job {src, r, pts} : {tool, aire, L, tan, fin} ou {err}.
function cfaOutil(base,j,cl){
  const bin=[];
  try{
    const p0=j.pts[0],p1=j.pts[j.pts.length-1],L=t3fLen(t3fSub(p1,p0));
    if(L<1e-4)return{err:'arête trop courte'};
    const d=t3fNrm(t3fSub(p1,p0));
    if(j.pts.some(p=>{const q=t3fSub(p,p0);return t3fLen(t3fAdd(q,d,-t3fDot(q,d)))>1e-5;}))return{err:'arête courbe'};
    const e=occBinPush(bin,occEdgeAt(base,j.src));if(!e)return{err:'arête introuvable'};
    const fl=occEdgeFaces(base,e);fl.forEach(x=>bin.push(x.f));
    if(fl.length!==2||!fl[0].n||!fl[1].n)return{err:'arête sans deux faces'};
    const F=fl.map(x=>{const sd=occSurfDesc(x.f);return{f:x.f,n:x.n,pl:sd.k==='pl'};});
    if(!F[0].pl||!F[1].pl)return{err:'faces non planes'};
    const P=p0,R=j.r;
    F.forEach(x=>{
      x.b=cfaBandeFace(x.f,P,d,0,L);
      // sens dans la face, perpendiculaire à l'arête, qui s'éloigne de l'arête
      let u=t3fNrm(t3fCross(d,x.n));
      if(x.b&&t3fDot(u,x.b.v)<0)u=u.map(c=>-c);
      x.u=x.b?x.b.v:u;x.w=x.b?x.b.w:Infinity;
    });
    // convexe (arête vive) : chaque face part du côté « matière » de l'autre ; rentrante (dans l'angle) : du côté vide.
    // Une face sans bord parallèle prend le sens de l'autre (la coupe est contrôlée plus bas).
    const ref=F.find(x=>x.b);if(!ref)return{err:'aucune face en bande'};
    const autre=F[1-F.indexOf(ref)],sv=t3fDot(ref.u,autre.n);
    if(Math.abs(sv)<1e-6)return{err:'faces dans le prolongement'};
    const vive=sv<0,s=vive?-1:1; // s : côté du centre de l'arc (−1 : dans la matière, +1 : dans le vide)
    if(!autre.b&&t3fDot(autre.u,ref.n)*s<0)autre.u=autre.u.map(c=>-c);
    if(!(t3fDot(F[0].u,F[1].n)*s>1e-6&&t3fDot(F[1].u,F[0].n)*s>1e-6))return{err:'faces incohérentes'};
    // rôles : B = bande plus étroite que R (bord d'en face sur toute la longueur), A = face tangente
    const roles=[[F[0],F[1]],[F[1],F[0]]].map(([A,B])=>{
      if(!B.b||!B.b.cover||!(B.w<R-1e-6))return null;
      const w=B.w,v=B.u,a=w*t3fDot(v,A.u),b=w*t3fDot(v,A.n),disc=a*a-w*w+2*s*R*b;
      if(disc<0)return null;
      const t=a+Math.sqrt(disc);
      if(!(t>0)||t>A.w+1e-6)return null; // le point de tangence doit rester sur la face A
      return{A,B,t,w,v};
    }).filter(Boolean);
    if(!roles.length)return{err:'aucune face assez étroite'};
    roles.sort((x,y)=>y.A.w-x.A.w); // tangent à la face la plus large
    const {A,B,t,w,v}=roles[0];
    // arête vive : l'outil dépasse aux deux bouts (dans le vide, contrôlé par le volume) ; dans l'angle, la matière
    // ajoutée s'arrête pile aux bouts de l'arête (au-delà, elle sortirait de la pièce)
    const m=vive?Math.max(0.5,R):0;
    const P0=t3fAdd(P,d,-m);
    const T=t3fAdd(P0,A.u,t),Q=t3fAdd(P0,v,w),C=t3fAdd(T,A.n,s*R);
    const cT=t3fNrm(t3fSub(T,C)),cQ=t3fNrm(t3fSub(Q,C));
    const th=Math.acos(Math.max(-1,Math.min(1,t3fDot(cT,cQ))));
    if(!(th>1e-6&&th<Math.PI-1e-6))return{err:'arc impossible'};
    const M=t3fAdd(C,t3fNrm(t3fAdd(cT,cQ)),R);
    // l'arc reste du bon côté des deux faces : dans la matière (vive), dans le vide (angle)
    if(s*t3fDot(t3fSub(M,P0),A.n)<-1e-7||s*t3fDot(t3fSub(M,P0),B.n)<-1e-7)return{err:'arc hors de la zone'};
    // la coupe est dans la matière (vive) ou dans le vide (angle) : un point au milieu, à mi-longueur
    const g=t3fAdd(t3fAdd(P0,d,m+L/2),t3fSub(M,P0),0.5);
    {const q=new occt.gp_Pnt_3(g[0],g[1],g[2]);try{cl.Perform(q,1e-7);const dedans=cl.State()===occt.TopAbs_State.TopAbs_IN;
      if(dedans!==vive)return{err:vive?'coupe hors matière':'angle déjà plein'};}finally{occFree(q);}}
    const aire=0.5*t3fLen(t3fCross(t3fSub(T,P0),t3fSub(Q,P0)))-R*R/2*(th-Math.sin(th));
    const Pt=p=>occBinPush(bin,new occt.gp_Pnt_3(p[0],p[1],p[2]));
    const mk=occBinPush(bin,new occt.BRepBuilderAPI_MakeWire_1());
    const seg=(a,b)=>{const me=occBinPush(bin,new occt.BRepBuilderAPI_MakeEdge_3(Pt(a),Pt(b)));mk.Add_1(occBinPush(bin,me.Edge()));};
    seg(P0,T);
    const arc=occBinPush(bin,new occt.GC_MakeArcOfCircle_4(Pt(T),Pt(M),Pt(Q)));
    if(!arc.IsDone())return{err:'arc impossible'};
    const ea=occBinPush(bin,new occt.BRepBuilderAPI_MakeEdge_24(occBinPush(bin,new occt.Handle_Geom_Curve_2(arc.Value().get()))));
    mk.Add_1(occBinPush(bin,ea.Edge()));
    seg(Q,P0);
    mk.Build();if(!mk.IsDone())return{err:'contour impossible'};
    const wire=occBinPush(bin,mk.Wire());
    const fm=occBinPush(bin,new occt.BRepBuilderAPI_MakeFace_15(wire,true));
    fm.Build();if(!fm.IsDone())return{err:'coupe impossible'};
    const Ltot=L+2*m;
    const vec=occBinPush(bin,new occt.gp_Vec_4(d[0]*Ltot,d[1]*Ltot,d[2]*Ltot));
    const pr=occBinPush(bin,new occt.BRepPrimAPI_MakePrism_1(occBinPush(bin,fm.Face()),vec,false,true));
    pr.Build();if(!pr.IsDone())return{err:'outil impossible'};
    return{tool:pr.Shape(),aire,L,wTan:A.w,wFin:w,t,vive};
  }catch(err){return{err:String(err&&err.message||err)};}
  finally{occDispose(bin);}
}
// js = jobs du congé ({src, r, pts, mid}) ; toutes les arêtes doivent s'y prêter. → {shape, notes} ou null.
// `base` n'est pas libéré.
function occCongeFiniArete(base,js){
  if(!js||!js.length)return null;
  const cl=occClassifier(base),outils=[];
  try{
    for(const j of js){const o=cfaOutil(base,j,cl);if(!o.tool){outils.forEach(x=>occFree(x.tool));return null;}o.r=j.r;outils.push(o);}
  }finally{try{cl.delete();}catch(e){}}
  let cur=base;
  const libere=s=>{if(s&&s!==base){try{s.delete();}catch(e){}}};
  try{
    for(const o of outils){
      const v0=occCoqueVolume(cur);
      let nx=null;
      try{nx=o.vive?occCut(cur,o.tool):occUnify(occFuse(cur,o.tool));}catch(e){nx=null;}
      const v1=nx?occCoqueVolume(nx):null;
      const att=o.aire*o.L,dv=v0!=null&&v1!=null?(o.vive?v0-v1:v1-v0):null;
      if(!nx||dv==null||Math.abs(dv-att)>Math.max(1e-3,5e-3*att)||!occCoqueValide(nx)){libere(nx);libere(cur);return null;}
      libere(cur);cur=nx;
    }
  }finally{outils.forEach(x=>occFree(x.tool));}
  const n=v=>String(+(+v).toFixed(2)).replace('.',',');
  const notes=outils.map(o=>`congé R${n(o.r)} plus large que la face de ${n(o.wFin)} mm : tangent à la face voisine, fini sur l’arête d’en face`+(o.vive?'':' (angle rempli)'));
  return{shape:cur,notes};
}
