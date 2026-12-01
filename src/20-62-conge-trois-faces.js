// V1.3.10 : congé 3 faces (Fred, 30/11 : « On sélectionne celle du milieu et il retrouve automatiquement les
// 2 faces adjacentes et fait un congé unique tangent aux 3 faces » ; « Tout, même gauche »).
// Une boule roule entre les deux flancs en touchant le dessus : à chaque station le long d'un des deux côtés,
// son centre et son rayon sont cherchés (Newton, distances exactes du noyau aux trois groupes de faces) ; les
// sections (arc par les trois points de tangence + polygone au-delà des coins) sont reliées en un outil
// (ThruSections) ôté de la pièce. Nervure droite et régulière : 2 sections suffisent (outil exact).

// ---- petits calculs de vecteurs (préfixe t3f : tout le programme partage une seule portée) ----
function t3fSub(a,b){return[a[0]-b[0],a[1]-b[1],a[2]-b[2]];}
function t3fAdd(a,b,k){k=k==null?1:k;return[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];}
function t3fDot(a,b){return a[0]*b[0]+a[1]*b[1]+a[2]*b[2];}
function t3fCross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
function t3fLen(a){return Math.hypot(a[0],a[1],a[2]);}
function t3fNrm(a){const l=t3fLen(a)||1;return[a[0]/l,a[1]/l,a[2]/l];}

// Contour de la face du milieu, dans l'ordre : [{pts, len, t0, t1, faces:[handles voisins]}]
// (handles à libérer par l'appelant via bin). null si face percée ou arête sans voisine.
function t3fContour(shape,mid,bin){
  {const ws=occSubShapes(mid,'TopAbs_WIRE'),nw=ws.length;occDispose(ws);if(nw!==1)return null;}
  const ow=occBinPush(bin,occt.BRepTools.OuterWire(mid));
  const wx=occBinPush(bin,new occt.BRepTools_WireExplorer_3(ow,mid));
  const out=[];
  for(;wx.More();wx.Next()){
    const e=occBinPush(bin,occEdgeCur(wx));
    try{if(occt.BRep_Tool.Degenerated(e))continue;}catch(err){}
    const ad=occBinPush(bin,new occt.BRepAdaptor_Curve_2(e));
    const a=ad.FirstParameter(),b=ad.LastParameter();
    const lin=ad.GetType()===occt.GeomAbs_CurveType.GeomAbs_Line;
    const n=lin?1:24;
    let pts=[];for(let k=0;k<=n;k++)pts.push(occXyz(ad.Value(a+(b-a)*k/n)));
    let rev=false;try{rev=e.Orientation_1()===occt.TopAbs_Orientation.TopAbs_REVERSED;}catch(err){}
    if(rev)pts.reverse();
    let len=0;for(let k=1;k<pts.length;k++)len+=t3fLen(t3fSub(pts[k],pts[k-1]));
    if(len<1e-7)continue;
    const fl=occEdgeFaces(shape,e);fl.forEach(x=>bin.push(x.f));
    const o=fl.find(x=>!x.f.IsSame(mid));
    if(!o)return null;
    out.push({pts,len,lin,t0:t3fNrm(t3fSub(pts[1],pts[0])),t1:t3fNrm(t3fSub(pts[pts.length-1],pts[pts.length-2])),faces:[o.f]});
  }
  return out;
}
// Côtés du contour : arêtes consécutives qui se suivent sans cassure (< 15°) réunies.
function t3fCotes(ct){
  const n=ct.length;if(!n)return[];
  const lisse=i=>t3fDot(ct[i].t1,ct[(i+1)%n].t0)>Math.cos(15*Math.PI/180);
  let s=-1;for(let i=0;i<n;i++)if(!lisse((i+n-1)%n)){s=i;break;}
  if(s<0)return[{es:ct.slice(),tour:true}];
  const out=[];let cur=null;
  for(let k=0;k<n;k++){
    const i=(s+k)%n;
    if(!cur){cur={es:[]};out.push(cur);}
    cur.es.push(ct[i]);
    if(!lisse(i))cur=null;
  }
  out.forEach(c=>{
    c.len=c.es.reduce((a,e)=>a+e.len,0);
    c.pts=[];c.es.forEach(e=>e.pts.forEach((p,k)=>{if(!c.pts.length||t3fLen(t3fSub(p,c.pts[c.pts.length-1]))>1e-9)c.pts.push(p);}));
    c.faces=[];c.es.forEach(e=>e.faces.forEach(f=>{if(!c.faces.some(g=>g.IsSame(f)))c.faces.push(f);}));
    c.droit=c.es.every(e=>e.lin)&&c.es.every(e=>t3fDot(e.t0,c.es[0].t0)>1-1e-9);
  });
  return out;
}
// Les deux côtés qui portent les flancs : 2 côtés → eux ; 4 et plus → paires de côtés non voisins.
// V1.3.12 (Fred, 30/11 : « on a souvent 2 possibilités » ; « Il faut aussi proposer la plus logique ! ») : toutes
// les paires sont des solutions (bouton ⇄, numéro ref.alt), la plus logique d'abord = celle d'une nervure :
// deux côtés VIFS (arête saillante : « celle-ci n'était pas logique » — le bout d'une plaque posée sur une
// semelle arrondi jusque sur la semelle, coin rentrant pris pour un flanc), qui se font face (parallèles, sens
// opposés), longs par rapport à l'écart qui les sépare. c.vif : posé par t3fCotesVifs (absent = vif).
function t3fPaires(cotes){
  const k=cotes.length;
  if(k===2)return[[cotes[0],cotes[1]]];
  if(k<4)return[];
  const dir=c=>t3fNrm(t3fSub(c.pts[c.pts.length-1],c.pts[0]));
  const mil=c=>t3fPolyAt(c.pts,c.len/2).p;
  const L=[];
  for(let i=0;i<k;i++)for(let j=i+2;j<k;j++){
    if(i===0&&j===k-1)continue;
    const A=cotes[i],B=cotes[j];
    const face=-t3fDot(dir(A),dir(B));                 // 1 = côtés qui se font face
    const w=t3fLen(t3fSub(mil(A),mil(B)))||1e-9;      // écart entre les deux côtés
    const el=Math.min(A.len,B.len)/w;                 // allongement : nervure longue et mince
    // V1.3.13 : deux côtés de même nature — deux arêtes vives (nervure : coins ôtés) ou deux coins rentrants
    // (rainure : coins remplis, MERLIN-39-001) ; un côté vif et un rentrant n'est jamais logique
    const va=A.vif!==false,vb=B.vif!==false;
    const nat=va&&vb?3:(!va&&!vb?2:0);
    L.push({i,j,sc:nat*1e7+(face>0.9?1e6:0)+face*10+el});
  }
  L.sort((a,b)=>(b.sc-a.sc)||(a.i-b.i)||(a.j-b.j));
  return L.map(p=>[cotes[p.i],cotes[p.j]]);
}
// Côté vif (arête saillante) ou coin rentrant : juste au-delà du côté, un peu sous la face du milieu, on est
// hors de la matière si l'arête est vive, dedans si c'est un coin rentrant (la face voisine remonte).
function t3fCotesVifs(cotes,ct,cl){
  const IN=occt.TopAbs_State.TopAbs_IN;
  const dedans=p=>{const q=new occt.gp_Pnt_3(p[0],p[1],p[2]);try{cl.Perform(q,1e-7);return cl.State()===IN;}finally{occFree(q);}};
  const pts=ct.map(e=>e.pts[0]);
  const G=pts.reduce((a,p)=>t3fAdd(a,p,1/pts.length),[0,0,0]);
  cotes.forEach(c=>{
    const m=t3fPolyAt(c.pts,c.len/2),P=m.p,t=m.t;
    const v=t3fSub(G,P),vp=t3fSub(v,t3fAdd([0,0,0],t,t3fDot(v,t)));
    if(t3fLen(vp)<1e-9)return;
    const d=t3fNrm(vp),n=t3fNrm(t3fCross(t,d));
    const eps=Math.max(1e-3,Math.min(0.05,0.02*t3fLen(vp)));
    const Pm=t3fAdd(P,d,eps);
    let nIn=null;
    if(dedans(t3fAdd(Pm,n,-eps)))nIn=n.map(x=>-x);else if(dedans(t3fAdd(Pm,n,eps)))nIn=n;
    if(!nIn)return;
    c.vif=!dedans(t3fAdd(t3fAdd(P,d,-eps),nIn,eps*0.5));
  });
}
function t3fFlancs(cotes){return t3fPaires(cotes)[0]||null;}
// Point d'une polyligne à l'abscisse s, avec sa tangente
function t3fPolyAt(P,s){
  let acc=0;
  for(let k=1;k<P.length;k++){
    const d=t3fLen(t3fSub(P[k],P[k-1]));
    if(acc+d>=s-1e-12||k===P.length-1){const u=d>0?Math.max(0,Math.min(1,(s-acc)/d)):0;return{p:t3fAdd(P[k-1],t3fSub(P[k],P[k-1]),u),t:t3fNrm(t3fSub(P[k],P[k-1]))};}
    acc+=d;
  }
  return{p:P[0],t:[1,0,0]};
}
// Croisement d'une polyligne avec le plan (O, n) le plus proche de O
function t3fPolyPlan(P,O,n){
  let best=null;
  for(let k=1;k<P.length;k++){
    const a=t3fDot(t3fSub(P[k-1],O),n),b=t3fDot(t3fSub(P[k],O),n);
    if((a>0&&b>0)||(a<0&&b<0))continue;
    const u=Math.abs(a-b)<1e-15?0:a/(a-b);
    const q=t3fAdd(P[k-1],t3fSub(P[k],P[k-1]),u),d=t3fLen(t3fSub(q,O));
    if(!best||d<best.d)best={p:q,d};
  }
  if(!best){
    const ends=[P[0],P[P.length-1]].map(p=>({p,a:Math.abs(t3fDot(t3fSub(p,O),n)),d:t3fLen(t3fSub(p,O))})).sort((x,y)=>x.a-y.a);
    if(ends[0].a<0.2*ends[0].d)return ends[0].p;
  }
  return best&&best.p;
}
// Distance d'un point à un groupe de faces : {d, p} (pied le plus proche)
function t3fDist(C,faces){
  const pt=new occt.gp_Pnt_3(C[0],C[1],C[2]),mv=new occt.BRepBuilderAPI_MakeVertex(pt),v=mv.Vertex();
  let best=null;
  try{
    for(const F of faces){
      let x=null;
      try{
        x=new occt.BRepExtrema_DistShapeShape_2(v,F,occt.Extrema_ExtFlag.Extrema_ExtFlag_MIN,occt.Extrema_ExtAlgo.Extrema_ExtAlgo_Grad);
        if(!x.IsDone()||x.NbSolution()<1)continue;
        const d=x.Value();
        if(!best||d<best.d)best={d,p:occXyz(x.PointOnShape2(1))};
      }catch(e){}finally{occFree(x);}
    }
  }finally{occFree(v);occFree(mv);occFree(pt);}
  return best;
}
// Boule tangente aux trois groupes, centre dans le plan (O ; e1, e2) : Newton sur (a, b).
function t3fBoule(O,e1,e2,a0,b0,F1,F2,Fm,w){
  const at=(a,b)=>t3fAdd(t3fAdd(O,e1,a),e2,b);
  const ev=(a,b)=>{const C=at(a,b),d1=t3fDist(C,F1),d2=t3fDist(C,F2),dm=t3fDist(C,Fm);if(!d1||!d2||!dm)return null;return{C,d1,d2,dm,f:[d1.d-dm.d,d2.d-dm.d]};};
  let a=a0,b=b0,cur=ev(a,b);if(!cur)return null;
  const h=Math.max(1e-5,w*1e-4),tol=Math.max(1e-7,w*1e-8);
  for(let it=0;it<30;it++){
    if(Math.abs(cur.f[0])<tol&&Math.abs(cur.f[1])<tol)break;
    const ea=ev(a+h,b),eb=ev(a,b+h);if(!ea||!eb)return null;
    const J=[[(ea.f[0]-cur.f[0])/h,(eb.f[0]-cur.f[0])/h],[(ea.f[1]-cur.f[1])/h,(eb.f[1]-cur.f[1])/h]];
    const det=J[0][0]*J[1][1]-J[0][1]*J[1][0];if(Math.abs(det)<1e-14)return null;
    let da=-( J[1][1]*cur.f[0]-J[0][1]*cur.f[1])/det,db=-(-J[1][0]*cur.f[0]+J[0][0]*cur.f[1])/det;
    const st=Math.hypot(da,db),mx=w*0.5;if(st>mx){da*=mx/st;db*=mx/st;}
    let k=1,nx=null;
    for(;k>1/64;k/=2){nx=ev(a+da*k,b+db*k);if(nx&&Math.hypot(nx.f[0],nx.f[1])<Math.hypot(cur.f[0],cur.f[1]))break;}
    if(!nx)return null;
    a+=da*k;b+=db*k;cur=nx;
  }
  if(Math.abs(cur.f[0])>1e-4*Math.max(1,w)||Math.abs(cur.f[1])>1e-4*Math.max(1,w))return null;
  return{C:cur.C,r:cur.dm.d,T1:cur.d1.p,T2:cur.d2.p,Tm:cur.dm.p};
}
// Section de l'outil : arc T1→Tm→T2, puis polygone qui passe au-delà des deux coins.
// creux (rainure) : la section est le coin à remplir, de l'arc jusqu'un peu derrière les deux coins (ov).
function t3fSectionPts(s,pn,creux){
  const {C,r,T1,T2,Tm}=s;
  const um=t3fNrm(t3fSub(Tm,C));
  const dirFlanc=T=>{const n=t3fNrm(t3fSub(T,C));let t=t3fNrm(t3fCross(pn,n));if(t3fDot(t,t3fSub(Tm,T))<0)t=t.map(x=>-x);return{n,t};};
  const f1=dirFlanc(T1),f2=dirFlanc(T2);
  if(creux){
    const ov=Math.max(0.005,Math.min(0.2,0.1*r));
    const lc=n=>{const phi=Math.acos(Math.max(-1,Math.min(1,t3fDot(n,um))));return Math.min(50*r,r*Math.tan(Math.min(phi,3)/2))+ov;};
    return{T1,Tm,T2,X1:t3fAdd(T1,f1.t,lc(f1.n)),X2:t3fAdd(T2,f2.t,lc(f2.n)),Xm:t3fAdd(Tm,um,ov)};
  }
  const lg=n=>{const phi=Math.acos(Math.max(-1,Math.min(1,t3fDot(n,um))));const ct=Math.tan(Math.max(phi,0.05)/2);return Math.min(50*r,r*1.5/ct+r);};
  const L1=lg(f1.n),L2=lg(f2.n),Lm=Math.max(L1,L2);
  return{T1,Tm,T2,X1:t3fAdd(T1,f1.t,L1),X2:t3fAdd(T2,f2.t,L2),Xm:t3fAdd(Tm,um,Lm)};
}
function t3fFil(q,bin){
  const P=p=>occBinPush(bin,new occt.gp_Pnt_3(p[0],p[1],p[2]));
  const mk=occBinPush(bin,new occt.BRepBuilderAPI_MakeWire_1());
  const arc=occBinPush(bin,new occt.GC_MakeArcOfCircle_4(P(q.T1),P(q.Tm),P(q.T2)));
  if(!arc.IsDone())return null; // trois points alignés : pas d'arc
  const ea=occBinPush(bin,new occt.BRepBuilderAPI_MakeEdge_24(occBinPush(bin,new occt.Handle_Geom_Curve_2(arc.Value().get()))));
  mk.Add_1(occBinPush(bin,ea.Edge()));
  const seg=(a,b)=>{const m=occBinPush(bin,new occt.BRepBuilderAPI_MakeEdge_3(P(a),P(b)));mk.Add_1(occBinPush(bin,m.Edge()));};
  seg(q.T2,q.X2);seg(q.X2,q.Xm);seg(q.Xm,q.X1);seg(q.X1,q.T1);
  mk.Build();if(!mk.IsDone())return null;
  return occBinPush(bin,mk.Wire());
}
function t3fCut(a,b,fz){
  const la=new occt.TopTools_ListOfShape_1(),lt=new occt.TopTools_ListOfShape_1(),c=new occt.BRepAlgoAPI_Cut_1();
  try{
    occAjoute(la,a);occAjoute(lt,b);
    c.SetArguments(la);c.SetTools(lt);c.SetFuzzyValue(fz);c.Build();
    const s=c.IsDone()?c.Shape():null;
    if(!s||s.IsNull())throw new Error('découpe impossible');
    nomsTransmet([a,b],c,s);
    return s;
  }finally{occFree(c);occFree(la);occFree(lt);}
}
function t3fFuse(a,b,fz){
  const la=new occt.TopTools_ListOfShape_1(),lt=new occt.TopTools_ListOfShape_1(),c=new occt.BRepAlgoAPI_Fuse_1();
  try{
    occAjoute(la,a);occAjoute(lt,b);
    c.SetArguments(la);c.SetTools(lt);c.SetFuzzyValue(fz);c.Build();
    const s=c.IsDone()?c.Shape():null;
    if(!s||s.IsNull())throw new Error('ajout impossible');
    nomsTransmet([a,b],c,s);
    return s;
  }finally{occFree(c);occFree(la);occFree(lt);}
}
// → {shape, r:[min,max], n, alt, nAlt} ou {err:'raison', alt, nAlt} ; `mid` = face du milieu (handle, non libéré
// ici) ; `alt` = numéro de la paire de flancs (0 = choix automatique ; hors limites → 0) ; nAlt = paires possibles.
function occCongeTroisFaces(shape,mid,alt){
  const info={alt:0,nAlt:0};
  const r=t3fCongeCalc(shape,mid,alt|0,info);
  if(r){r.alt=info.alt;r.nAlt=info.nAlt;}
  return r;
}
function t3fCongeCalc(shape,mid,alt,info){
  const bin=[];
  try{
    const ct=t3fContour(shape,mid,bin);
    if(!ct)return{err:'face percée ou bord sans face voisine'};
    const cotes=t3fCotes(ct);
    {const c0=occClassifier(shape);try{t3fCotesVifs(cotes,ct,c0);}finally{try{c0.delete();}catch(e){}}}
    const P=t3fPaires(cotes);
    info.nAlt=P.length;info.alt=alt>0&&alt<P.length?alt:0;
    const fl=P[info.alt];
    if(!fl)return{err:'deux côtés opposés introuvables sur la face ('+cotes.length+' côté'+(cotes.length>1?'s':'')+')'};
    const [A,B]=fl;
    const creux=A.vif===false&&B.vif===false; // V1.3.13 : rainure — la boule est dans le vide, les coins sont remplis
    const PA=A.pts,PB=B.pts.slice().reverse();
    const F1=A.faces,F2=B.faces,Fm=[mid];
    const cl=occClassifier(shape),IN=occt.TopAbs_State.TopAbs_IN;
    const dedans=p=>{const q=new occt.gp_Pnt_3(p[0],p[1],p[2]);try{cl.Perform(q,1e-7);return cl.State()===IN;}finally{occFree(q);}};
    try{
      const droit=A.droit&&B.droit&&t3fDot(A.es[0].t0,B.es[0].t0)<-1+1e-9&&occSurfDesc&&(()=>{try{return occSurfDesc(mid).k==='pl';}catch(e){return false;}})();
      const w0=t3fLen(t3fSub(PA[0],PB[0]))||1,LB=B.len;
      const N=droit?2:Math.max(5,Math.min(31,Math.round(Math.max(A.len,LB)/Math.max(w0,1)*3)+1));
      // station u (0..1) : même fraction de longueur sur les deux flancs, pour que les bouts tombent sur les
      // bords du bout de la face même en biais ; le centre de la boule est cherché dans le plan (QA, QB, e2).
      // Les trois points de tangence d'une boule sont sur son cercle de contact : l'arc qui les relie est exact,
      // quel que soit le plan de la station.
      const station=u=>{
        const a=t3fPolyAt(PA,u*A.len),b=t3fPolyAt(PB,u*LB),QA=a.p,QB=b.p;
        const w=t3fLen(t3fSub(QB,QA));if(w<1e-6)return null;
        const tm=t3fNrm(t3fAdd(a.t,b.t)),e1=t3fNrm(t3fSub(QB,QA));
        const e2=t3fNrm(t3fCross(tm,e1));if(!(t3fLen(t3fCross(tm,e1))>1e-6))return null;
        return{QA,QB,t:t3fNrm(t3fCross(e1,e2)),w,e1,e2,O:t3fAdd(QA,t3fSub(QB,QA),0.5)};
      };
      // sens « vers la matière » pris au milieu de la face (aux bouts, les essais tomberaient sur la face du bout)
      const sm=station(0.5);if(!sm)return{err:'flancs introuvables au milieu de la face'};
      let ref=sm.e2;
      if(!dedans(t3fAdd(sm.O,ref,sm.w*0.3))&&dedans(t3fAdd(sm.O,ref,-sm.w*0.3)))ref=ref.map(x=>-x);
      if(creux)ref=ref.map(x=>-x);
      const secs=[];let prev=null;
      for(let i=0;i<N;i++){
        const u=i/(N-1);
        const st=station(u);if(!st)continue;
        const {t,w,e1,O}=st;let e2=st.e2;
        if(t3fDot(e2,prev?prev.e2:ref)<0)e2=e2.map(x=>-x);
        const b0=prev?prev.b*w/prev.w:w*0.5;
        const sol=t3fBoule(O,e1,e2,0,b0,F1,F2,Fm,w);
        if(!sol)return{err:'pas de boule tangente aux trois faces à '+Math.round(u*100)+' % de la longueur'};
        const vers=t.map(x=>x*(t3fDot(t3fSub(sm.O,O),t)>=0?1:-1));
        const cIn=dedans(t3fAdd(sol.C,vers,Math.min(0.05,A.len*0.01)));
        if(creux?cIn:!cIn)return{err:creux?'centre du congé dans la matière':'centre du congé hors de la matière'};
        const b=t3fDot(t3fSub(sol.C,O),e2);
        prev={e2,b,w};
        secs.push({sol,t});
      }
      if(secs.length<2)return{err:'face trop courte'};
      // tangente de la ligne des centres : plan du cercle de contact, sens des prolongements
      secs.forEach((sc,k)=>{
        const a=secs[Math.max(0,k-1)].sol.C,b=secs[Math.min(secs.length-1,k+1)].sol.C,d=t3fSub(b,a);
        sc.ts=t3fLen(d)>1e-9?t3fNrm(d):sc.t;
        if(t3fDot(sc.ts,sc.t)<0&&t3fLen(d)<=1e-9)sc.ts=sc.ts.map(x=>-x);
      });
      // prolongement aux bouts libres (pas de paroi au-delà), pour une découpe franche
      const bout=(sc,sg)=>{
        const {C,r,Tm}=sc.sol,um=t3fNrm(t3fSub(Tm,C));
        const probe=t3fAdd(t3fAdd(Tm,um,-0.3*r),sc.ts,sg*(0.5*r+0.05));
        return dedans(probe)?0:(r+0.5);
      };
      const q0=secs.map(sc=>t3fSectionPts(sc.sol,sc.t,creux));
      const s0=secs[0],s1=secs[secs.length-1];
      const d0=creux?0:bout(s0,-1),d1=creux?0:bout(s1,1);
      const dec=(qq,v)=>{const o={};Object.keys(qq).forEach(k=>o[k]=t3fAdd(qq[k],v));return o;};
      const qExt=q0.slice();
      if(d0)qExt.unshift(dec(q0[0],s0.ts.map(x=>-x*d0)));
      if(d1)qExt.push(dec(q0[q0.length-1],s1.ts.map(x=>x*d1)));
      const outil=q=>{
        const ts=occBinPush(bin,new occt.BRepOffsetAPI_ThruSections(true,droit,1e-6));
        try{ts.CheckCompatibility(false);}catch(e){} // sections faites pareil : ne pas les faire tourner
        for(const qq of q){const w=t3fFil(qq,bin);if(!w)return null;ts.AddWire(w);}
        try{ts.Build();}catch(e){try{ts.Build(new occt.Message_ProgressRange());}catch(e2){}}
        if(!ts.IsDone())return null;
        return occBinPush(bin,ts.Shape());
      };
      const v0=occCoqueVolume(shape);
      const rmin=Math.min(...secs.map(s=>s.sol.r));
      // coins de la face du milieu : un point juste dedans, près de chaque coin, doit être ôté
      const coins=ct.map(e=>e.pts[0]);
      const G=coins.reduce((a,p)=>t3fAdd(a,p,1/coins.length),[0,0,0]);
      const sondes=coins.map(v=>t3fAdd(t3fAdd(v,t3fNrm(t3fSub(G,v)),0.05*rmin),ref,0.03*rmin));
      const fini=r=>{
        const c2=occClassifier(r);
        try{return sondes.every(p=>{const qp=new occt.gp_Pnt_3(p[0],p[1],p[2]);try{c2.Perform(qp,1e-7);return (c2.State()===IN)===creux;}finally{occFree(qp);}});}
        finally{try{c2.delete();}catch(e){}}
      };
      // découpe : l'arrondi effleure les flancs (contact tangent) ; outil arrêté aux bouts, puis prolongé aux
      // bouts libres ; si le résultat ressort mal refermé : découpe tolérante (flou du noyau), puis réparation.
      // Retenu seulement si le solide est valide et que les coins de la face du milieu sont partis.
      let res=null,v1=null,why='arrondi impossible à construire';
      const variantes=(d0||d1)?[q0,qExt]:[q0];
      for(const q of variantes){
        const tool=outil(q);if(!tool)continue;
        const ops=creux?[()=>occFuse(shape,tool),()=>t3fFuse(shape,tool,1e-5),()=>t3fFuse(shape,tool,1e-4)]
          :[()=>occCut(shape,tool),()=>t3fCut(shape,tool,1e-5),()=>t3fCut(shape,tool,1e-4)];
        for(const fn of ops){
          let r=null;try{r=fn();}catch(e){why='découpe impossible';continue;}
          let ok=occCoqueValide(r);
          if(!ok){const fx=occCoqueRepare(r);if(fx&&occCoqueValide(fx)){occFree(r);r=fx;ok=true;}}
          const v=ok?occCoqueVolume(r):null;
          if(ok&&(creux?v>v0+1e-9:v<v0-1e-9)&&fini(r)){res=r;v1=v;break;}
          why=ok?(creux?'coins de la face non remplis':'coins de la face non ôtés'):'résultat invalide';
          occFree(r);
        }
        if(res)break;
      }
      if(!res)return{err:why};
      const rs=secs.map(s=>s.sol.r);
      return{shape:res,r:[Math.min(...rs),Math.max(...rs)],n:secs.length,dv:v0-v1,creux,sec:secs.map(s=>s.sol)};
    }finally{try{cl.delete();}catch(e){}}
  }catch(e){return{err:'erreur du noyau ('+String(e&&e.message||e).slice(0,80)+')'};}
  finally{occDispose(bin);}
}
// Rejeu d'un congé 3 faces (fonction xfillet avec mode3f) : chaque face du milieu retrouvée, puis arrondie.
// → {shape, warnings} comme occApplyXFillets ; rayons trouvés dans x3Rayons (séance seulement : ni dans le fichier
// ni dans l'empreinte du point de contrôle), f._perdues (faces non retrouvées).
const x3Rayons=new Map();
function occApply3F(base,f){
  const warns=[],found=[],rs=[];let cur=base;
  (f.f3||[]).forEach((ref,i)=>{
    let face=null;try{face=occFindFaceAny(cur,ref);}catch(e){face=null;}
    found.push(face?1:null);
    const nm='face '+(i+1);
    if(!face){warns.push(nm+' introuvable près de ('+(ref.pos||[]).map(v=>(+v).toFixed(1)).join(', ')+')');return;}
    let r=null;try{r=occCongeTroisFaces(cur,face,ref.alt|0);}finally{occFree(face);}
    if(!r||r.err){warns.push(nm+' : '+((r&&r.err)||'congé impossible'));return;}
    if(cur!==base)occFree(cur);
    cur=r.shape;rs.push(r.r);
  });
  occNotePerdues(f,found);
  if(f.id){if(rs.length)x3Rayons.set(f.id,rs);else x3Rayons.delete(f.id);}
  if(warns.length)f._err=warns.join(' · ');else delete f._err;
  return{shape:cur,warnings:warns};
}
