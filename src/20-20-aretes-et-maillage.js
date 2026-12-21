function occDiskPrism(sk,Cx,Cy,r,sp){
  // Pastille pleine (cercles isolés) : cercle -> wire -> face -> UN prisme.
  // sp = plage {lo,hi} (ou nombre pour compat) : cercle construit au plan décalé z0=lo,
  // prisme unique de longueur hi-lo → même plage que les contours, sans couture coplanaire.
  const bin=[];
  try{
    const lo=(sp&&typeof sp==='object')?sp.lo:Math.min(0,+sp||0);
    const hi=(sp&&typeof sp==='object')?sp.hi:Math.max(0,+sp||0);
    const len=hi-lo;
    if(!(len>1e-9))throw new Error('prisme pastille vide (course nulle)');
    const{u,v,n}=sketchBasis(sk);
    const OP=w=>lo?[w[0]+n.x*lo,w[1]+n.y*lo,w[2]+n.z*lo]:w;
    const Cw=OP(occW(sk,Cx,Cy));
    const dir=occBinPush(bin,new occt.gp_Dir_4(n.x,n.y,n.z));
    const ax=occBinPush(bin,new occt.gp_Ax2_3(occBinPush(bin,new occt.gp_Pnt_3(Cw[0],Cw[1],Cw[2])),dir));
    const circ=occBinPush(bin,new occt.gp_Circ_2(ax,r));
    const mkW=occBinPush(bin,new occt.BRepBuilderAPI_MakeWire_1());
    // V0.11.5 : UNE arête de cercle fermée (plus 2 demi-arcs) → un seul cylindre, sans jonction
    const m1=occBinPush(bin,new occt.BRepBuilderAPI_MakeEdge_8(circ));m1.Build();
    if(!m1.IsDone())throw new Error('pastille impossible');
    mkW.Add_1(m1.Edge());mkW.Build();
    if(!mkW.IsDone())throw new Error('pastille non fermée');
    const fm=occBinPush(bin,new occt.BRepBuilderAPI_MakeFace_15(mkW.Wire(),true));
    fm.Build();if(!fm.IsDone())throw new Error('face pastille impossible');
    const vec=occBinPush(bin,new occt.gp_Vec_4(n.x*len,n.y*len,n.z*len));
    const pr=occBinPush(bin,new occt.BRepPrimAPI_MakePrism_1(fm.Face(),vec,false,true));
    pr.Build();if(!pr.IsDone())throw new Error('prisme pastille impossible');
    const s=pr.Shape();
    nomsNomme(s,(m,fn)=>{
      occAvec(mkW.Edge(),c=>nomsChaque(pr.Generated(c),y=>{const j=m.FindIndex(y);if(j>0)fn[j-1]='cercle/flanc';}));
      const q=nomsBoutsPrisme(pr),a=m.FindIndex(q[0]),b=m.FindIndex(q[1]);occDispose(q);
      if(a>0)fn[a-1]='bas';if(b>0)fn[b-1]='haut';
    });
    return{shape:s,bin};
  }catch(err){occDispose(bin);throw err;}
}
function rimEdgeJobs(edges,o,n,d,rsTop,rsBot){
  // Arêtes de périmètre (haut/bas) du prisme — axe n depuis origine o, course d
  // (nombre signé OU plage {lo,hi} pour le mode symétrique).
  const jobs=[];
  if(!(rsTop>0||rsBot>0))return jobs;
  const tHi=(d&&typeof d==='object')?d.hi:Math.max(0,d);
  const tLo=(d&&typeof d==='object')?d.lo:Math.min(0,d);
  const tol=0.6;
  for(const e of edges){
    try{
      const p0=e.pts[0],p1=e.pts[e.pts.length-1];
      const ax=p1[0]-p0[0],ay=p1[1]-p0[1],az=p1[2]-p0[2];
      const tn=ax*n.x+ay*n.y+az*n.z,len2=ax*ax+ay*ay+az*az;
      if(len2>0&&Math.abs(tn)>Math.sqrt(len2)*0.7)continue; // arête le long de n (verticale)
      const m=e.mid;
      const t=(m[0]-o.x)*n.x+(m[1]-o.y)*n.y+(m[2]-o.z)*n.z;
      // V0.70.0 : chaque arête va au bord le PLUS PROCHE — sur une plaque de moins de 2×tol, une arête
      // du bas tombait aussi dans la tolérance du haut (aimant fin : la jonction des pôles était arrondie)
      const dHi=Math.abs(t-tHi),dLo=Math.abs(t-tLo);
      if(rsTop>0&&dHi<tol&&dHi<=dLo){jobs.push({src:e.src,r:rsTop,mid:m&&m.slice()});continue;}
      if(rsBot>0&&dLo<tol&&dLo<dHi)jobs.push({src:e.src,r:rsBot,mid:m&&m.slice()});
    }catch(err){}
  }
  return jobs;
}
function xKindOf(f){return f&&f.chamfer?'chamfer':'fillet';}
function xIsChamfer(k){return k==='chamfer';}
function xLabel(k){return xIsChamfer(k)?'Chanfrein exact':'Congé exact';}
function xLabelLow(k){return xIsChamfer(k)?'chanfrein exact':'congé exact';}
function xIcon(k){return xIsChamfer(k)?'⟋':'⤢';}
function xDimPrefix(k){return xIsChamfer(k)?'D':'R';}
function xFeatName(f){if(f&&f.mode3f)return 'Congé 3 faces ('+((f.f3)||[]).length+' face(s))';return xLabel(xKindOf(f))+' ('+((f&&f.edges)||[]).length+' arête(s))';}
/* V0.11.19 : CHANFREIN à deux distances ou distance + angle (idée SolidCraft `solid.chamfer`).
   Champs de la fonction (et du mode de commande filModeX) : cmode 'eq' (défaut, distance égale,
   comme avant) | 'd2' (D1 par arête, D2 = cd2 sur la seconde face) | 'da' (D1 par arête, angle
   cang en degrés entre le chanfrein et la première face) ; cflip inverse la première face.
   Première face = celle des deux qui regarde le plus vers le haut (+Z), à égalité vers +X puis
   +Y : règle stable d'un rejeu à l'autre, l'aperçu montre le résultat et « inverser » l'échange. */
function xChamOpts(f){
  if(!f||!f.chamfer)return null;
  const m=f.cmode==='d2'||f.cmode==='da'?f.cmode:'eq';
  if(m==='eq')return null;
  return{mode:m,d2:+f.cd2>0?+f.cd2:0,ang:+f.cang>0&&+f.cang<90?+f.cang:45,flip:!!f.cflip};
}
function xChamKey(c){return c?c.mode+':'+(+c.d2||0)+':'+(+c.ang||0)+':'+(c.flip?1:0):'eq';}
function xChamLabel(f){
  // Suffixe lisible du mode d'un chanfrein : « D1 × D2 » ou « D1 ∠ 30° »
  const c=xChamOpts(f);if(!c)return '';
  const n=v=>String(+(+v).toFixed(2)).replace('.',',');
  return (c.mode==='d2'?' · D2 '+n(c.d2):' · ∠ '+n(c.ang)+'°')+(c.flip?' ⇄':'');
}
function occEdgeAt(shape,src){
  // Handle de l'arête de rang `src` (rang explorateur TopExp, le même que occListEdges). À libérer.
  const SH=occt.TopAbs_ShapeEnum.TopAbs_SHAPE;
  const ex=new occt.TopExp_Explorer_2(shape,occt.TopAbs_ShapeEnum.TopAbs_EDGE,SH);
  let k=0,out=null;
  while(ex.More()){if(k===src){out=occEdgeCur(ex);break;}k++;ex.Next();}
  try{ex.delete();}catch(e){}
  return out;
}
function occEdgeFaces(shape,edge){
  // Faces qui portent `edge` (au plus 2), avec leur normale SORTANTE au milieu de l'arête
  // (pcurve → UV → normale de surface, signe par l'orientation de la face). Handles des faces
  // à libérer par l'appelant ; n = null si la surface ne donne pas de normale.
  const out=[],bin=[];
  try{
    const SH=occt.TopAbs_ShapeEnum.TopAbs_SHAPE;
    const fx=new occt.TopExp_Explorer_2(shape,occt.TopAbs_ShapeEnum.TopAbs_FACE,SH);bin.push(fx);
    while(fx.More()&&out.length<2){
      const f=occFaceCur(fx);
      let has=false;
      const ee=new occt.TopExp_Explorer_2(f,occt.TopAbs_ShapeEnum.TopAbs_EDGE,SH);bin.push(ee);
      while(ee.More()){if(occAvec(ee.Current(),c=>c.IsSame(edge))){has=true;break;}ee.Next();}
      if(!has){try{f.delete();}catch(e){}fx.Next();continue;}
      let n=null;
      try{
        const g=new occt.BRepAdaptor_Curve2d_2(edge,f);bin.push(g);
        const w0=g.FirstParameter(),w1=g.LastParameter();
        const q=g.Value((w0+w1)/2);bin.push(q);
        const loc=new occt.TopLoc_Location_1();bin.push(loc);
        const s=occt.BRep_Tool.Surface_1(f,loc);bin.push(s);
        n=occSurfNormalAt(s,q.X(),q.Y());
        if(n){
          let rev=false;try{rev=(f.Orientation_1()===occt.TopAbs_Orientation.TopAbs_REVERSED);}catch(e){}
          const L=Math.hypot(n[0],n[1],n[2])||1,sg=rev?-1:1;
          n=[n[0]*sg/L,n[1]*sg/L,n[2]*sg/L];
        }
      }catch(e){n=null;}
      out.push({f,n});fx.Next();
    }
  }catch(e){}
  occDispose(bin);
  return out;
}
function occChamferFirstFace(shape,edge,flip,fn){
  // Première face d'un chanfrein asymétrique (voir xChamOpts) : {f (handle à libérer), n}.
  // `fn` (normale mémorisée par l'arête à la création, transformée avec une répétition) :
  // la face dont la normale s'en rapproche le plus — l'image de la première face de la
  // source, quelle que soit la rotation ou la symétrie de la copie. Sans `fn` : la règle
  // « regarde le plus vers le haut, sinon +X puis +Y ».
  const fl=occEdgeFaces(shape,edge);
  if(!fl.length)return null;
  const byFn=Array.isArray(fn)&&fn.length===3;
  const score=o=>!o.n?[-2,-2,-2]:byFn?[o.n[0]*fn[0]+o.n[1]*fn[1]+o.n[2]*fn[2],0,0]:[o.n[2],o.n[0],o.n[1]];
  const cmp=(a,b)=>{const A=score(a),B=score(b);for(let k=0;k<3;k++){const d=A[k]-B[k];if(Math.abs(d)>1e-6)return d;}return 0;};
  let best=0;for(let i=1;i<fl.length;i++)if(cmp(fl[i],fl[best])>0)best=i;
  const pick=(flip&&fl.length>1)?(best===0?1:0):best;
  fl.forEach((o,i)=>{if(i!==pick){try{o.f.delete();}catch(e){}}});
  return{f:fl[pick].f,n:fl[pick].n};
}
/* V0.11.19 : DÉPOUILLE à angle signé + inversion. L'angle enregistré peut être négatif ;
   `flip` inverse en plus le sens sans toucher à la valeur (une expression ƒx reste liée).
   Angle effectif positif = la pièce se resserre le long de la normale de la face de référence
   (démoulage dans ce sens) ; négatif = elle s'évase (démoulage dans l'autre sens). */
function draftAngleEff(f){return (f&&f.flip?-1:1)*(+(f&&f.angle)||0);}
function draftAngleOk(a){return isFinite(a)&&Math.abs(a)>1e-9&&Math.abs(a)<90;}
// 2026-10-16-015 : congé / chanfrein d'UNE arête SANS suivre la chaîne tangente (OCCT la suit
// toujours) — arête DROITE et CONVEXE entre deux faces : le secteur de matière est mesuré au
// classificateur, l'outil (triangle du coin − disque du congé, ou triangle seul pour un
// chanfrein) est extrudé le long de l'arête en DÉBORDANT devant et derrière, puis soustrait.
// V0.70.3 (vitesse) : secteur de matière autour d'une arête, sondé sur un cercle. D'abord 36 points (10°) ;
// si une zone fait moins de 3 points (secteur étroit, ambigu), on revient aux 180 points d'avant. Les
// bords sont ensuite cherchés par dichotomie (2 tours de plus : même précision qu'avec 180 points).
function occSecteurSonde(inAt){
  for(const N of [36,180]){
    const S=[];for(let k=0;k<N;k++)S.push(inAt(2*Math.PI*k/N));
    if(N===180)return{N,S,it:14};
    let runs=0,court=false,n=1;
    for(let k=1;k<=N;k++){if(S[k%N]===S[(k-1)%N])n++;else{runs++;if(n<3)court=true;n=1;}}
    if(runs===0||(!court&&runs===2))return{N,S,it:16};
  }
}
// V1.3.9 (Fred, 30/11, MERLIN-39-001 : « J'attends un congé tangent aux 2 faces de l'arête ») : section d'un
// congé quand une face de l'arête est un CYLINDRE d'axe parallèle à l'arête (arête de 2 mm entre une face
// plane et un arrondi R4,2 qui s'y coupent à 66°, refusée par le noyau). Dans le plan de section, c'est
// un cercle de rayon r tangent à une droite et à un cercle (ou à deux cercles) : centre C, points de
// tangence T1 (côté d1), T2 (côté d2). → {C,T1,T2,cy1,cy2} ; null : pas de cylindre de ce genre (calcul
// plan) ; false : pas de solution (rayon trop grand pour ce cylindre).
function occCongeSection(shape,A,B,M,t,d1,d2,b,r){
  const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]],add=(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]],mul=(p,k)=>[p[0]*k,p[1]*k,p[2]*k];
  const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2],len=p=>Math.hypot(p[0],p[1],p[2]),nrm=p=>{const l=len(p)||1;return mul(p,1/l);};
  const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
  const axe=(q,cy)=>add(cy.p,mul(cy.a,dot(sub(q,cy.p),cy.a))); // pied sur l'axe
  const cyls=[];
  occSubShapes(shape,'TopAbs_FACE').forEach(f=>{
    const sd=occSurfDesc(f);try{f.delete();}catch(e){}
    if(sd.k!=='cy'||Math.abs(Math.abs(dot(sd.a,t))-1)>1e-7)return;
    const rA=len(sub(A,axe(A,sd))),rB=len(sub(B,axe(B,sd)));
    if(Math.abs(rA-sd.r)>1e-5||Math.abs(rB-sd.r)>1e-5)return;
    const Cc=axe(M,sd);
    if(!cyls.some(c=>len(sub(c.Cc,Cc))<1e-6&&Math.abs(c.Rc-sd.r)<1e-6))cyls.push({Cc,Rc:sd.r});
  });
  if(!cyls.length)return null;
  // à quel côté (d1 ou d2) appartient chaque cylindre : sa tangente en M
  const cote=[null,null];
  cyls.forEach(cy=>{
    const tg=cross(t,nrm(sub(M,cy.Cc))),a1=Math.abs(dot(tg,d1)),a2=Math.abs(dot(tg,d2));
    const k=a1>=a2?0:1;if((k?a2:a1)>0.999&&!cote[k])cote[k]=cy;
  });
  if(!cote[0]&&!cote[1])return null;
  const eps=Math.min(1e-3,r*0.01);
  // contrainte de chaque côté : plan (droite) ou cylindre (cercle décalé de r côté matière)
  const lieu=(k,d)=>{
    const cy=cote[k];
    if(!cy){let n=sub(b,mul(d,dot(b,d)));if(len(n)<1e-9)return null;return {pl:true,d,n:nrm(n)};}
    const dehors=len(sub(add(M,mul(b,eps)),cy.Cc))>cy.Rc; // matière hors du cercle (creux) ou dedans (bosse)
    const Rk=dehors?cy.Rc+r:cy.Rc-r;
    return Rk>1e-9?{pl:false,cy,Rk}:null;
  };
  const L1=lieu(0,d1),L2=lieu(1,d2);
  if(!L1||!L2)return false;
  const ref=add(M,mul(b,r)); // près du coin, côté matière
  let C=null;
  if(L1.pl||L2.pl){
    const P=L1.pl?L1:L2,Q=L1.pl?L2:L1;
    // C = M + d·s + n·r, |C − Cc| = Rk : s² + 2(Q0·d)s + |Q0|² − Rk² = 0
    const Q0=sub(add(M,mul(P.n,r)),Q.cy.Cc),bq=dot(Q0,P.d),cq=dot(Q0,Q0)-Q.Rk*Q.Rk,D=bq*bq-cq;
    if(D<0)return false;
    const ss=[-bq-Math.sqrt(D),-bq+Math.sqrt(D)].filter(s=>s>1e-9).sort((u,v)=>u-v);
    if(!ss.length)return false;
    C=add(add(M,mul(P.d,ss[0])),mul(P.n,r));
  }else{
    // deux cercles décalés : intersection dans le plan de section, la plus proche du coin
    const c1=L1.cy.Cc,c2=sub(L2.cy.Cc,t.map((v,i)=>v*dot(sub(L2.cy.Cc,c1),t)));
    const dd=sub(c2,c1),dl=len(dd);if(dl<1e-9)return false;
    const a=(L1.Rk*L1.Rk-L2.Rk*L2.Rk+dl*dl)/(2*dl),h2=L1.Rk*L1.Rk-a*a;if(h2<0)return false;
    const e=nrm(dd),f=cross(t,e),m=add(c1,mul(e,a)),h=Math.sqrt(h2);
    const S=[add(m,mul(f,h)),sub(m,mul(f,h))].sort((u,v)=>len(sub(u,ref))-len(sub(v,ref)));
    C=S[0];
  }
  if(dot(sub(C,M),b)<=0||len(sub(C,M))>20*r+10)return false; // centre du mauvais côté : pas un congé de ce coin
  const tan=(L,d)=>L.pl?sub(C,mul(L.n,r)):add(L.cy.Cc,mul(nrm(sub(C,L.cy.Cc)),L.cy.Rc));
  const T1=tan(L1,d1),T2=tan(L2,d2);
  // tangence réelle : chaque point de tangence à r du centre, et du côté de sa face (devant le coin)
  if([T1,T2].some(T=>Math.abs(len(sub(T,C))-r)>1e-6))return false;
  if(dot(sub(T1,M),d1)<-1e-9||dot(sub(T2,M),d2)<-1e-9)return false;
  return {C,T1,T2,cy1:L1.pl?null:L1.cy,cy2:L2.pl?null:L2.cy};
}
function occSingleEdgeTool(shape,pts,r,chamfer,cham,firstN,info){
  // cham/firstN (V0.11.19) : chanfrein asymétrique — options xChamOpts et normale sortante de
  // la PREMIÈRE face (celle qui porte D1) ; sans normale utilisable, l'outil renonce (null →
  // repli noyau, qui sait faire).
  if(!pts||pts.length<2||!(r>0))return null;
  if(chamfer&&cham&&!firstN)return null;
  const A=pts[0],B=pts[pts.length-1];
  const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]],add=(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]],mul=(p,k)=>[p[0]*k,p[1]*k,p[2]*k];
  const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2],len=p=>Math.hypot(p[0],p[1],p[2]),nrm=p=>{const l=len(p)||1;return mul(p,1/l);};
  const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
  const L=len(sub(B,A));if(L<1e-6)return null;
  const t=nrm(sub(B,A));
  for(const p of pts){const w=sub(p,A),d=dot(w,t);if(len(sub(w,mul(t,d)))>1e-4*Math.max(1,L))return null;} // arête droite seulement
  const M=mul(add(A,B),0.5);
  const a0=Math.abs(t[0])<0.9?[1,0,0]:[0,1,0];
  const u=nrm(sub(a0,mul(t,dot(a0,t)))),v=cross(t,u);
  const dir=th=>add(mul(u,Math.cos(th)),mul(v,Math.sin(th)));
  const bin=[];
  try{
    const cl=(info&&info.cl)||occClassifier(shape);if(!(info&&info.cl))bin.push(cl); // V0.70.3 : partagé entre les arêtes d'une même pièce
    const IN=occt.TopAbs_State.TopAbs_IN;
    const eps=Math.max(1e-3,Math.min(0.05,r*0.05));
    const inAt=th=>{const q=add(M,mul(dir(th),eps));const P=new occt.gp_Pnt_3(q[0],q[1],q[2]);cl.Perform(P,1e-7);const s=cl.State();try{P.delete();}catch(e){}return s===IN;};
    const SD=occSecteurSonde(inAt),N=SD.N,S=SD.S;
    if(info)info.S=SD; // V0.70.3 : secteur sondé, repris par occSingleEdgeConcave (pas de second sondage)
    // Plus de 56 % du cercle dans la matière : coin intérieur, que cet outil ne traite pas (il exige moins
    // de 180°) — on s'arrête avant de chercher les bords, occSingleEdgeConcavePiece les cherchera.
    if(S.filter(Boolean).length>0.56*N)return null;
    const starts=[];for(let k=0;k<N;k++)if(S[k]&&!S[(k+N-1)%N])starts.push(k);
    if(starts.length!==1)return null; // pas une arête simple entre 2 faces
    let k1=starts[0],k2=k1;while(S[(k2+1)%N]&&((k2+1)%N)!==k1)k2=(k2+1)%N;
    const bis=(lo,hi,want)=>{for(let i=0;i<SD.it;i++){const m=(lo+hi)/2;if(inAt(m)===want)hi=m;else lo=m;}return(lo+hi)/2;};
    const st=2*Math.PI/N;
    const th1=bis(2*Math.PI*k1/N-st,2*Math.PI*k1/N,true); // passage dehors → dedans
    const th2=bis(2*Math.PI*(k2+1)/N,2*Math.PI*k2/N,true); // passage dedans → dehors (côté fin)
    let al=th2-th1;while(al<0)al+=2*Math.PI;while(al>2*Math.PI)al-=2*Math.PI;
    if(!(al>0.05&&al<Math.PI-0.02))return null; // arête concave (ou plate) : repli OCCT
    let d1=dir(th1),d2=dir(th2);
    // Directions EXACTES dans les faces planes qui bordent l'arête : la bissection du
    // classifieur n'est juste qu'à ~1e-4 rad. Le cylindre n'était alors plus tout à fait
    // tangent et la découpe laissait deux languettes de 0,002 mm² le long des lignes de
    // tangence ; le congé ou chanfrein SUIVANT sur ce corps échouait en silence (découpe
    // « réussie », volume inchangé). Face courbe : la bissection reste.
    const snap=d=>{
      let best=null,bd=0.999;
      occSubShapes(shape,'TopAbs_FACE').forEach(f=>{
        const sd=occSurfDesc(f);
        try{f.delete();}catch(e){}
        if(sd.k!=='pl'||Math.abs(dot(sub(A,sd.p),sd.n))>1e-5||Math.abs(dot(sub(B,sd.p),sd.n))>1e-5)return;
        let c=nrm(cross(sd.n,t));if(dot(c,d)<0)c=mul(c,-1);
        if(dot(c,d)>bd){bd=dot(c,d);best=c;}
      });
      return best||d;
    };
    d1=snap(d1);d2=snap(d2);
    al=Math.acos(Math.max(-1,Math.min(1,dot(d1,d2))));
    if(!(al>0.05&&al<Math.PI-0.02))return null;
    const b=nrm(add(d1,d2));
    // V1.3.9 : face CYLINDRIQUE parallèle à l'arête (Fred, MERLIN-39-001 : « J'attends un congé tangent aux 2 faces
    // de l'arête ») — congé tangent au cylindre lui-même, pas à son plan tangent sur l'arête (qui laissait un
    // retour pointu). null : aucune face courbe de ce genre (calcul plan ci-dessous) ; false : pas de solution.
    let fc=null;
    if(!chamfer){fc=occCongeSection(shape,A,B,M,t,d1,d2,b,r);if(fc===false)return null;}
    // V1.3.9 : congé « strict » (repli d'une arête refusée par le noyau) : il doit tenir EN ENTIER sur ses deux
    // faces — un peu au-delà de chaque point de tangence, la face continue (sinon : paroi trop mince, rayon trop grand)
    if(info&&info.strict&&!chamfer){
      const ON=occt.TopAbs_State.TopAbs_ON;
      const surFace=q=>{const G=new occt.gp_Pnt_3(q[0],q[1],q[2]);cl.Perform(G,1e-4);const e=cl.State();try{G.delete();}catch(x){}return e===ON;};
      const e2=Math.max(0.01,r*0.04);
      const au=(T,d,cy)=>{
        if(!cy)return add(T,mul(d,e2));
        const u=nrm(sub(T,cy.Cc));let tg=cross(t,u);if(dot(tg,sub(T,M))<0)tg=mul(tg,-1);
        return add(cy.Cc,mul(nrm(add(sub(T,cy.Cc),mul(tg,e2))),cy.Rc));
      };
      const s0=r/Math.tan(al/2);
      const Ta=fc?fc.T1:add(M,mul(d1,s0)),Tb=fc?fc.T2:add(M,mul(d2,s0));
      if(!surFace(au(Ta,d1,fc&&fc.cy1))||!surFace(au(Tb,d2,fc&&fc.cy2)))return null;
    }
    let s=chamfer?r:r/Math.tan(al/2),s1=s,s2=s;
    if(chamfer&&cham){
      // D1 sur la première face, D2 sur l'autre. Les directions d1/d2 sont DANS les faces :
      // celle de la première face est perpendiculaire à sa normale (produit scalaire ~0).
      const inFirst1=Math.abs(dot(d1,firstN))<Math.abs(dot(d2,firstN));
      let D2=cham.mode==='da'
        ?r*Math.sin(cham.ang*Math.PI/180)/Math.sin(al+cham.ang*Math.PI/180) // loi des sinus (triangle M,T1,T2)
        :cham.d2;
      if(!(D2>0))return null;
      s1=inFirst1?r:D2;s2=inFirst1?D2:r;s=Math.max(s1,s2);
    }
    if(fc)s=Math.max(len(sub(fc.T1,M)),len(sub(fc.T2,M)));
    const T1=fc?fc.T1:add(M,mul(d1,s1)),T2=fc?fc.T2:add(M,mul(d2,s2));
    // Le congé doit tenir sur ses deux faces : point de tangence hors du solide = rayon trop grand.
    // L'outil coupait quand même et rendait un bord tronqué, annoncé réussi (R60 sur un bloc de 20).
    const OUT=occt.TopAbs_State.TopAbs_OUT;
    if([T1,T2].some(q=>{const G=new occt.gp_Pnt_3(q[0],q[1],q[2]);cl.Perform(G,1e-4);const e=cl.State();try{G.delete();}catch(x){}return e===OUT;}))return null;
    const Eo=sub(M,mul(b,0.5*s+0.5)); // sommet du triangle repoussé HORS matière (pas de face coplanaire)
    const o=Math.max(2*s,2),half=L/2+o;
    // Le débordement ne doit traverser que du vide : l'outil dépasse la section du chanfrein (côté Eo),
    // et au bout d'une arête bornée par un mur (fond de rainure) il entaillait la matière du mur.
    // Sondes dans la partie de la section qui est HORS matière le long de l'arête : si l'une tombe
    // dans la matière après le bout, l'outil s'arrête là. La partie M,T1,T2 n'est pas sondée :
    // une face tangente qui continue (arc) doit rester chanfreinée par le débordement.
    const sect=[];
    [T1,T2].forEach(T=>[[.1,.45,.45],[.34,.33,.33],[.1,.8,.1],[.1,.1,.8],[.6,.2,.2]].forEach(w=>{
      sect.push(add(add(mul(Eo,w[0]),mul(T,w[1])),mul(M,w[2])));
    }));
    const libre=(sg,d)=>sect.every(q=>{
      const p=add(q,mul(t,sg*(L/2+d))),G=new occt.gp_Pnt_3(p[0],p[1],p[2]);
      cl.Perform(G,1e-7);const st8=cl.State();try{G.delete();}catch(e){}
      return st8!==IN;
    });
    const portee=sg=>{
      if(!libre(sg,1e-3))return 0;
      const n=8;let lo=1e-3;
      for(let k=1;k<=n;k++){
        const d=o*k/n;
        if(libre(sg,d)){lo=d;continue;}
        let hi=d;for(let i=0;i<10;i++){const m=(lo+hi)/2;if(libre(sg,m))lo=m;else hi=m;}
        return lo;
      }
      return o;
    };
    const oA=portee(-1),oB=portee(1);
    if(info)info.borne=oA<o||oB<o;
    const at0=p=>sub(p,mul(t,L/2+oA));
    const P=p=>{const q=new occt.gp_Pnt_3(p[0],p[1],p[2]);bin.push(q);return q;};
    // face courbe (V1.3.9) : secteur vu du centre du congé, entre ses deux rayons de tangence (le coin et le
    // morceau de face courbe y tiennent), poussé au-delà du coin ; le cercle du congé est retiré ensuite
    let X1=null,X2=null;
    if(fc){const D=len(sub(M,fc.C))*1.5+r;X1=add(T1,mul(nrm(sub(T1,fc.C)),D));X2=add(T2,mul(nrm(sub(T2,fc.C)),D));}
    const poly=fc?new occt.BRepBuilderAPI_MakePolygon_3(P(at0(fc.C)),P(at0(X1)),P(at0(X2)),true)
      :new occt.BRepBuilderAPI_MakePolygon_3(P(at0(Eo)),P(at0(T1)),P(at0(T2)),true);bin.push(poly);
    if(!poly.IsDone())return null;
    const fm=new occt.BRepBuilderAPI_MakeFace_15(poly.Wire(),true);bin.push(fm);if(!fm.IsDone())return null;
    const lgOutil=L+oA+oB;
    const vec=new occt.gp_Vec_4(t[0]*lgOutil,t[1]*lgOutil,t[2]*lgOutil);bin.push(vec);
    const pr=new occt.BRepPrimAPI_MakePrism_1(fm.Face(),vec,false,true);bin.push(pr);pr.Build();if(!pr.IsDone())return null;
    let tool=pr.Shape();
    if(!chamfer){
      const h=r/Math.sin(al/2),C=fc?fc.C:add(M,mul(b,h)),C0=sub(C,mul(t,half+1));
      const dd=new occt.gp_Dir_4(t[0],t[1],t[2]);bin.push(dd);
      const ax=new occt.gp_Ax2_3(P(C0),dd);bin.push(ax);
      const cy=new occt.BRepPrimAPI_MakeCylinder_3(ax,r,2*half+2);bin.push(cy);
      tool=occCut(tool,cy.Shape());
    }
    return tool;
  }catch(e){return null;}
  finally{occDispose(bin);}
}
// V0.70.2 : congé / chanfrein SANS TANGENCE (case « tangentes » décochée) d'une arête droite dans un coin
// intérieur : il file tout droit le long de l'arête et, à ses bouts, continue tout droit jusqu'aux faces
// voisines (sur une arête en bosse, occSingleEdgeTool le fait entrer tout droit dans la matière). Le noyau suit
// toujours la chaîne tangente : sur Barquette 2, le fond plat d'une rainure (bordé de deux arcs
// tangents) arrondissait tout le tour du plancher. Ici on AJOUTE la matière du coin : section du congé
// (triangle M,T1,T2 moins le cercle) tirée le long de l'arête et au-delà de ses bouts, jusqu'à ce que
// la section soit entièrement rentrée dans la matière (les arcs voisins l'arrêtent : la face du congé
// s'élargit en suivant leur courbe). On garde seulement la partie qui tombe dans le vide et touche
// l'arête. Rend le nouveau solide, ou null (le noyau prend le relais).
// V0.70.3 (vitesse) : occSingleEdgeConcavePiece rend seulement le MORCEAU à ajouter (petit solide), contrôlé
// sur lui-même ; occSingleEdgeConcave le soude. Plusieurs arêtes : morceaux soudés en une fois (occFilletRun).
// Avant : volume de toute la pièce calculé 2 fois par essai (0,45 s chacun sur Barquette 2) et 2ᵉ sondage.
function occSingleEdgeConcave(shape,pts,r,chamfer,cham,firstN,S0){
  const m=occSingleEdgeConcavePiece(shape,pts,r,chamfer,cham,firstN,S0);
  if(!m)return null;
  try{return occSouderMorceaux(shape,[m]);}finally{try{m.delete();}catch(e){}}
}
// Soude des morceaux de congé à la pièce : une fusion, une unification, un contrôle. null si refusé.
function occSouderMorceaux(shape,morceaux,sansControle){
  if(!morceaux.length)return null;
  let res=null,outil=null;
  try{
    outil=morceaux.length===1?morceaux[0]:occCompoundOf(morceaux);
    res=occUnify(occFuse(shape,outil));
    const nSol=sh=>{const so=occSubShapes(sh,'TopAbs_SOLID'),n=so.length;occDispose(so);return n;};
    if((sansControle||occCoqueValide(res))&&nSol(res)<=nSol(shape))return res;
  }catch(e){}
  finally{if(outil&&morceaux.length>1){try{outil.delete();}catch(e){}}}
  try{res&&res.delete();}catch(e){}
  return null;
}
/* V1.7.39 (Fred, 09/12 : « travailler localement, dans la zone de modif et pas dans tout le solide ») : petit outil
   découpé par les seules faces de la pièce qui le croisent (Splitter), au lieu de la pièce entière (Carter Droit :
   12 faces au lieu de 2 000, 0,05 s au lieu de 0,33, quatre fois par congé ; même morceau au millionième de mm³).
   → composé de TOUS les morceaux de l'outil, dans la matière comme dehors : à l'appelant de prendre le sien. */
const OCC_LOCAL_FACES=300; // en dessous, la pièce entière est aussi rapide
function occVoisinesPrepare(shape){
  const L=occSubShapes(shape,'TopAbs_FACE');
  if(L.length<OCC_LOCAL_FACES){occDispose(L);return null;}
  return{faces:L,boites:L.map(f=>occFaceBoxLarge(f)),libere(){occDispose(L);}};
}
function occScindeParVoisines(tool,V){
  const bin=[];
  try{
    const B=occFaceBoxLarge(tool);if(!B)return null;
    const L=V.faces.filter((f,i)=>{const q=V.boites[i];return !q||[0,1,2].every(k=>q[0][k]<=B[1][k]&&q[1][k]>=B[0][k]);});
    if(!L.length)return null;
    const la=occBinPush(bin,new occt.TopTools_ListOfShape_1()),lt=occBinPush(bin,new occt.TopTools_ListOfShape_1());
    occAjoute(la,tool);L.forEach(f=>occAjoute(lt,f));
    const sp=occBinPush(bin,new occt.BRepAlgoAPI_Splitter_1());sp.SetArguments(la);sp.SetTools(lt);
    sp.Build(occBinPush(bin,new occt.Message_ProgressRange_1()));
    if(!sp.IsDone())return null;
    const s=sp.Shape();return s&&!s.IsNull()?s:null;
  }catch(e){return null;}finally{occDispose(bin);}
}
function occSingleEdgeConcavePiece(shape,pts,r,chamfer,cham,firstN,S0){
  if(!pts||pts.length<2||!(r>0))return null;
  if(chamfer&&cham&&!firstN)return null;
  const A=pts[0],B=pts[pts.length-1];
  const sub=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]],add=(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]],mul=(p,k)=>[p[0]*k,p[1]*k,p[2]*k];
  const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2],len=p=>Math.hypot(p[0],p[1],p[2]),nrm=p=>{const l=len(p)||1;return mul(p,1/l);};
  const cross=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];
  const L=len(sub(B,A));if(L<1e-6)return null;
  const t=nrm(sub(B,A));
  for(const p of pts){const w=sub(p,A),d=dot(w,t);if(len(sub(w,mul(t,d)))>1e-4*Math.max(1,L))return null;} // arête droite seulement
  const M=mul(add(A,B),0.5);
  const a0=Math.abs(t[0])<0.9?[1,0,0]:[0,1,0];
  const u=nrm(sub(a0,mul(t,dot(a0,t)))),v=cross(t,u);
  const dir=th=>add(mul(u,Math.cos(th)),mul(v,Math.sin(th)));
  const bin=[],jeter=[];let vois;
  try{
    const cl=(S0&&S0.cl)||occClassifier(shape);if(!(S0&&S0.cl))bin.push(cl);
    const IN=occt.TopAbs_State.TopAbs_IN;
    const dedans=q=>{const P=new occt.gp_Pnt_3(q[0],q[1],q[2]);cl.Perform(P,1e-7);const s=cl.State();try{P.delete();}catch(e){}return s===IN;};
    const eps=Math.max(1e-3,Math.min(0.05,r*0.05));
    const inAt=th=>dedans(add(M,mul(dir(th),eps)));
    const SD=S0&&S0.S&&Array.isArray(S0.S.S)?S0.S:occSecteurSonde(inAt),N=SD.N,S=SD.S; // S0 = info d'occSingleEdgeTool
    const starts=[];for(let k=0;k<N;k++)if(!S[k]&&S[(k+N-1)%N])starts.push(k); // début du VIDE
    if(starts.length!==1)return null;
    let k1=starts[0],k2=k1;while(!S[(k2+1)%N]&&((k2+1)%N)!==k1)k2=(k2+1)%N;
    const bis=(lo,hi,want)=>{for(let i=0;i<SD.it;i++){const m=(lo+hi)/2;if(inAt(m)===want)hi=m;else lo=m;}return(lo+hi)/2;};
    const st=2*Math.PI/N;
    const th1=bis(2*Math.PI*k1/N-st,2*Math.PI*k1/N,false); // matière → vide
    const th2=bis(2*Math.PI*(k2+1)/N,2*Math.PI*k2/N,false); // vide → matière
    let d1=dir(th1),d2=dir(th2);
    // V0.99.25 : un côté peut aussi être un CYLINDRE d'axe parallèle à l'arête (sol d'un tube, « Pièce
    // pour fenêtre ») : avant, le congé était posé sur le plan tangent en M → centre trop haut, marche de
    // r²/2R au pied, arête vive (trait noir). cyl = {O (point de l'axe dans le plan de M), R}.
    const perp=w=>sub(w,mul(t,dot(w,t)));
    const snap=d=>{ // direction exacte dans la face plane (voir occSingleEdgeTool) ou tangente au cylindre
      let best=null,bd=0.999,cyl=null;
      occSubShapes(shape,'TopAbs_FACE').forEach(f=>{
        const sd=occSurfDesc(f);
        try{f.delete();}catch(e){}
        let c=null,cy=null;
        if(sd.k==='pl'){
          if(Math.abs(dot(sub(A,sd.p),sd.n))>1e-5||Math.abs(dot(sub(B,sd.p),sd.n))>1e-5)return;
          c=nrm(cross(sd.n,t));
        }else if(sd.k==='cy'&&Math.abs(Math.abs(dot(sd.a,t))-1)<1e-7){
          const rM=perp(sub(M,sd.p));
          if(Math.abs(len(rM)-sd.r)>1e-5||Math.abs(len(perp(sub(A,sd.p)))-sd.r)>1e-5)return;
          c=nrm(cross(t,rM));cy={O:sub(M,rM),R:sd.r,er:nrm(rM)};
        }else return;
        if(dot(c,d)<0)c=mul(c,-1);
        if(dot(c,d)>bd){bd=dot(c,d);best=c;cyl=cy;}
      });
      return {d:best||d,cyl};
    };
    const sn1=snap(d1),sn2=snap(d2);d1=sn1.d;d2=sn2.d;
    const al=Math.acos(Math.max(-1,Math.min(1,dot(d1,d2))));
    if(!(al>0.05&&al<Math.PI-0.02))return null; // pas un coin rentrant franc
    const b=nrm(add(d1,d2)); // bissectrice, vers le vide
    let s1=chamfer?r:r/Math.tan(al/2),s2=s1;
    if(chamfer&&cham){
      const inFirst1=Math.abs(dot(d1,firstN))<Math.abs(dot(d2,firstN));
      const D2=cham.mode==='da'?r*Math.sin(cham.ang*Math.PI/180)/Math.sin(al+cham.ang*Math.PI/180):cham.d2;
      if(!(D2>0))return null;
      s1=inFirst1?r:D2;s2=inFirst1?D2:r;
    }
    let T1=add(M,mul(d1,s1)),T2=add(M,mul(d2,s2));
    let h=chamfer?0:r/Math.sin(al/2),C=add(M,mul(b,h));
    const cyls=[sn1.cyl,sn2.cyl];
    if(cyls[0]||cyls[1]){
      // côté cylindre : pied SUR le cylindre ; congé : centre à r du plan / à R±r de l'axe (Newton dans
      // la section, départ = solution plane). Vide dehors (sol d'un tube) : R+r ; vide dedans : R−r.
      const ds=[d1,d2],ns=[nrm(sub(d2,mul(d1,dot(d1,d2)))),nrm(sub(d1,mul(d2,dot(d1,d2))))];
      const surCyl=(cy,di,si)=>{const ph=2*Math.asin(Math.min(1,si/(2*cy.R)));return add(cy.O,add(mul(cy.er,cy.R*Math.cos(ph)),mul(di,cy.R*Math.sin(ph))));};
      if(chamfer){
        if(cyls[0])T1=surCyl(cyls[0],d1,s1);
        if(cyls[1])T2=surCyl(cyls[1],d2,s2);
      }else{
        const Rc=cyls.map((cy,i)=>cy?cy.R+(dot(ns[i],cy.er)>0?r:-r):0);
        if(Rc.some((x,i)=>cyls[i]&&!(x>1e-6)))return null;
        const fg=(i,Q)=>{const cy=cyls[i];
          if(!cy)return [dot(sub(Q,M),ns[i])-r,ns[i]];
          const w=perp(sub(Q,cy.O));return [len(w)-Rc[i],nrm(w)];};
        let Q=C,ok=false;
        for(let it=0;it<30;it++){
          const [f1,g1]=fg(0,Q),[f2,g2]=fg(1,Q);
          if(Math.abs(f1)<1e-10&&Math.abs(f2)<1e-10){ok=true;break;}
          const a11=dot(g1,u),a12=dot(g1,v),a21=dot(g2,u),a22=dot(g2,v),det=a11*a22-a12*a21;
          if(Math.abs(det)<1e-9)break;
          const x=(-f1*a22+f2*a12)/det,y=(-a11*f2+a21*f1)/det;
          Q=add(Q,add(mul(u,x),mul(v,y)));
        }
        if(!ok||len(sub(Q,C))>0.5*r)return null;
        C=Q;h=len(sub(C,M));
        const pied=(i)=>{const cy=cyls[i];if(!cy)return sub(C,mul(ns[i],r));const w=perp(sub(C,cy.O));return add(cy.O,mul(nrm(w),cy.R));};
        T1=pied(0);T2=pied(1);
      }
      s1=len(sub(T1,M));s2=len(sub(T2,M));
    }
    const s=Math.max(s1,s2);
    const P=p=>{const q=new occt.gp_Pnt_3(p[0],p[1],p[2]);bin.push(q);return q;};
    const Eo=sub(M,mul(b,(cyls[0]||cyls[1]?s:0.5*s)+0.2));// sommet repoussé DANS la matière (pas de face coplanaire)
    const ici=add(M,mul(b,chamfer?0.25*s:Math.min(0.25*s,0.2*(h-r)+1e-3))); // point du coin, dans le vide
    // L'outil déborde des deux bouts ; la pièce le coupe sur les faces voisines. Débord trop court : il
    // reste une face plane au bout (le congé n'atteint pas les faces voisines) → on rallonge.
    // oA / oB : débord côté A (début) et côté B (fin). V0.99.24 : 0 = bout coupé au ras (voir plus bas).
    // → morceau, ou {cA, cB} : côtés encore ouverts au bout de l'outil (null si autre échec)
    const essai=(oA,oB)=>{
      const loc=[],at0=p=>sub(p,mul(t,L/2+oA));
      try{
        const poly=new occt.BRepBuilderAPI_MakePolygon_3(P(at0(Eo)),P(at0(T1)),P(at0(T2)),true);loc.push(poly);
        if(!poly.IsDone())return null;
        const fm=new occt.BRepBuilderAPI_MakeFace_15(poly.Wire(),true);loc.push(fm);if(!fm.IsDone())return null;
        const lg=L+oA+oB;
        const vec=new occt.gp_Vec_4(t[0]*lg,t[1]*lg,t[2]*lg);loc.push(vec);
        const pr=new occt.BRepPrimAPI_MakePrism_1(fm.Face(),vec,false,true);loc.push(pr);pr.Build();if(!pr.IsDone())return null;
        let tool=pr.Shape();jeter.push(tool);
        if(!chamfer){
          const C0=sub(C,mul(t,L/2+oA+1));
          const dd=new occt.gp_Dir_4(t[0],t[1],t[2]);loc.push(dd);
          const ax=new occt.gp_Ax2_3(P(C0),dd);loc.push(ax);
          const cy=new occt.BRepPrimAPI_MakeCylinder_3(ax,r,lg+2);loc.push(cy);
          tool=occCut(tool,cy.Shape());jeter.push(tool);
        }
        // Matière à ajouter = outil hors de la pièce ; seul le morceau qui touche l'arête est gardé
        if(vois===undefined)vois=occVoisinesPrepare(shape);
        const ajout=(vois&&occScindeParVoisines(tool,vois))||occCut(tool,shape);jeter.push(ajout);
        let garde=null;
        const morceaux=occSubShapes(ajout,'TopAbs_SOLID');
        morceaux.forEach(m=>{
          if(!garde){
            const c2=occClassifier(m);
            try{const Q=new occt.gp_Pnt_3(ici[0],ici[1],ici[2]);c2.Perform(Q,1e-7);if(c2.State()===IN)garde=m;try{Q.delete();}catch(e){}}
            finally{try{c2.delete();}catch(e){}}
          }
          jeter.push(m);
        });
        if(!garde)return null;
        // Bout pas encore arrêté par les faces voisines : le morceau garde une face plane d'équerre à
        // l'arête au bout de l'outil → rallonger. Contrôle sur le morceau seul (petit), pas sur la pièce.
        // Un côté coupé au ras (débord 0) garde sa face plane d'équerre : c'est voulu.
        let cA=false,cB=false;
        occSubShapes(garde,'TopAbs_FACE').forEach(f=>{
          const sd=occSurfDesc(f);
          if(sd.k==='pl'&&Math.abs(Math.abs(dot(sd.n,t))-1)<1e-6){
            const x=dot(sub(sd.p,M),t);
            if(oA>0&&Math.abs(x+L/2+oA)<1e-4)cA=true;
            if(oB>0&&Math.abs(x-L/2-oB)<1e-4)cB=true;
          }
          try{f.delete();}catch(e){}
        });
        if(cA||cB)return{cA,cB};
        const vg=occShapeVolume(garde);
        if(!(vg>1e-6))return null;
        jeter.splice(jeter.indexOf(garde),1); // rendu à l'appelant
        return garde;
      }catch(e){return null;}
      finally{occDispose(loc);}
    };
    const o0=Math.max(4*s,3);
    let ouvert=null;
    for(const k of [1,2.5,6]){
      const res=essai(o0*k,o0*k);
      if(res&&!res.cA&&!res.cB)return res;
      ouvert=res||null;
    }
    // V0.99.24 : BOUT LIBRE. L'arête s'arrête sur une face plane d'équerre (bout d'une patte), mais
    // au-delà le coin débouche dans le vide ou sur une face qui continue, tangente : rien n'arrête
    // jamais le congé. Fusion le coupe au ras de cette face de bout ; le noyau le refuse (sommet à
    // 4 arêtes, « Pièce pour fenêtre »). Ici : ce côté coupé au ras, l'autre traité comme avant.
    if(!ouvert)return null;
    const ras=E=>{
      let ok=false;
      occSubShapes(shape,'TopAbs_FACE').forEach(f=>{
        if(!ok){const sd=occSurfDesc(f);ok=sd.k==='pl'&&Math.abs(Math.abs(dot(sd.n,t))-1)<1e-6&&Math.abs(dot(sub(E,sd.p),sd.n))<1e-5;}
        try{f.delete();}catch(e){}
      });
      return ok;
    };
    const libreA=ouvert.cA&&ras(A),libreB=ouvert.cB&&ras(B);
    if((ouvert.cA&&!libreA)||(ouvert.cB&&!libreB))return null;
    for(const k of [1,2.5,6]){
      const res=essai(libreA?0:o0*k,libreB?0:o0*k);
      if(res&&!res.cA&&!res.cB)return res;
    }
    return null; // jamais arrêté net par les faces voisines : le noyau décide
  }catch(e){return null;}
  finally{if(vois)vois.libere();occDispose(bin);jeter.forEach(x=>{try{x.delete();}catch(e){}});}
}
function occAreteSuivie(E,j,memeSolide){
  // Arête d'un travail d'arrondi, retrouvée sur un solide qui a déjà reçu d'autres congés. Son nouveau
  // morceau est posé SUR l'ancienne arête (raccourcie par la voisine, son milieu a bougé) : tous ses
  // points doivent tomber sur l'ancienne. La simple proximité du milieu (3 mm) prenait le bord d'un
  // congé voisin, et l'arrondi partait sur la mauvaise arête. → arête, ou null si elle a disparu.
  if(memeSolide&&j.src!=null){const e=E.find(x=>x.src===j.src);if(e)return e;}
  if(!j.pts||j.pts.length<2)return E.find(e=>j.mid&&Math.hypot(e.mid[0]-j.mid[0],e.mid[1]-j.mid[1],e.mid[2]-j.mid[2])<3.0)||null;
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
  j.pts.forEach(q=>{for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],q[k]-0.6);hi[k]=Math.max(hi[k],q[k]+0.6);}});
  // L'arête est une ligne brisée : sur un arc, sa corde s'écarte de la courbe (flèche ≈ L·angle/8)
  let tol=0.03;
  for(let i=1;i+1<j.pts.length;i++){
    const a=j.pts[i-1],b=j.pts[i],c=j.pts[i+1],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-b[0],c[1]-b[1],c[2]-b[2]];
    const lu=Math.hypot(u[0],u[1],u[2]),lv=Math.hypot(v[0],v[1],v[2]);if(!(lu>0&&lv>0))continue;
    const cs=Math.max(-1,Math.min(1,(u[0]*v[0]+u[1]*v[1]+u[2]*v[2])/(lu*lv)));
    tol=Math.max(tol,0.03+Math.max(lu,lv)*Math.acos(cs)/3);
  }
  tol=Math.min(tol,0.5);
  let best=null;
  for(const e of E){
    // Raccourcie ou rallongée par la voisine : la plus grande partie de ses points reste sur l'ancienne.
    if(!e.pts||!e.pts.length||!(e.len>1e-3))continue;
    const dans=e.pts.filter(q=>q[0]>=lo[0]&&q[0]<=hi[0]&&q[1]>=lo[1]&&q[1]<=hi[1]&&q[2]>=lo[2]&&q[2]<=hi[2]&&occDistPolyligne(q,j.pts)<tol).length;
    if(dans<0.6*e.pts.length)continue;
    if(!best||e.len>best.len)best=e;
  }
  return best;
}
function occDistPolyligne(q,pts){
  let d2=Infinity;
  for(let i=0;i+1<pts.length;i++){
    const a=pts[i],b=pts[i+1],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=u[0]*u[0]+u[1]*u[1]+u[2]*u[2];
    const t=l>0?Math.max(0,Math.min(1,((q[0]-a[0])*u[0]+(q[1]-a[1])*u[1]+(q[2]-a[2])*u[2])/l)):0;
    const x=a[0]+u[0]*t-q[0],y=a[1]+u[1]*t-q[1],z=a[2]+u[2]*t-q[2],v=x*x+y*y+z*z;
    if(v<d2)d2=v;
  }
  return Math.sqrt(d2);
}
function occCongeDeborde(avant,apres,jobs,r){
  // Un arrondi d'UNE arête a-t-il emporté une arête hors sélection ? avant : arêtes du solide avant lui ;
  // apres : solide rendu ; jobs : toute la sélection (tracés d'origine). Une arête voisine est seulement
  // raccourcie par un arrondi : il en reste un morceau. Emportée EN ENTIER alors qu'elle est plus longue que
  // deux rayons et sur le tracé d'aucune arête choisie : le noyau a suivi une chaîne tangente au-delà.
  const traces=(jobs||[]).map(j=>j.pts).filter(p=>p&&p.length>1);
  if(!traces.length)return false; // sélection sans tracé (congé de périmètre) : pas de contrôle
  let E2=null;try{E2=occListEdges(apres);}catch(e){return false;}
  const sur=(q,l,tol)=>l.some(p=>occDistPolyligne(q,p)<tol);
  const reste=E2.map(e=>e.pts).filter(p=>p&&p.length>1);
  return avant.some(e=>{
    if(!e.pts||e.pts.length<2||!(e.len>2*r))return false;
    if(e.pts.filter(q=>sur(q,traces,0.5)).length>=0.6*e.pts.length)return false; // arête choisie
    return !e.pts.some(q=>sur(q,reste,0.05));
  });
}
// V0.99.69 : CONGÉ VARIABLE (demande de Fred : « une valeur de départ et une d'arrivée, et les valeurs de 0
// […] pour faire un cône »). rv = {a: rayon au départ, b: rayon à l'arrivée, p0: point du départ, un bout de
// l'arête cliquée}. Le noyau prend l'arête et sa chaîne tangente (contour) :
//  - arête seule ou chaîne OUVERTE : le rayon va de a à b, linéairement, d'un bout à l'autre du contour,
//    dans le sens départ → arrivée de l'arête cliquée ;
//  - chaîne FERMÉE (tour d'une face aux coins arrondis) : de a à b sur l'arête cliquée, puis retour de b à a
//    sur le reste du tour (une seule rampe sauterait de b à a là où le tour se referme : refusé par le noyau).
// 0 accepté à un bout (pointe), pas aux deux.
function occCongeVariable(mf,h,rv){
  const bin=[];
  try{
    mf.Add_1(h);
    const IC=mf.Contour(h);if(!(IC>0))return false;
    const n=mf.NbEdges(IC);
    const a=Math.max(0,+rv.a||0),b=Math.max(0,+rv.b||0);
    if(!(a>0||b>0))return false;
    const XYZ=p=>[p.X(),p.Y(),p.Z()];
    const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
    const bouts=e=>{
      const r=[];
      const ex=occBinPush(bin,new occt.TopExp_Explorer_2(e,occt.TopAbs_ShapeEnum.TopAbs_VERTEX,occt.TopAbs_ShapeEnum.TopAbs_SHAPE));
      for(;ex.More();ex.Next()){const v=occBinPush(bin,occt.TopoDS.Vertex_1(ex.Current()));const q=XYZ(occBinPush(bin,occt.BRep_Tool.Pnt(v)));if(!r.some(o=>dist(o,q)<1e-7))r.push(q);}
      return r;
    };
    // arêtes du contour dans son ordre, leur longueur, et la place de l'arête cliquée
    const E=[],L=[];let tot=0,ic=0;
    for(let i=1;i<=n;i++){
      const e=occBinPush(bin,mf.Edge(IC,i));E.push(e);
      const g=occBinPush(bin,new occt.GProp_GProps_1());occt.BRepGProp.LinearProperties(e,g,false,false);
      L.push(g.Mass());tot+=g.Mass();
      if(!ic&&e.IsSame(h))ic=i;
    }
    if(!(tot>0))return false;
    if(!ic)ic=1;
    const fV=XYZ(occBinPush(bin,occt.BRep_Tool.Pnt(occBinPush(bin,mf.FirstVertex(IC)))));
    const lV=XYZ(occBinPush(bin,occt.BRep_Tool.Pnt(occBinPush(bin,mf.LastVertex(IC)))));
    const ferme=n>1&&dist(fV,lV)<1e-6;
    // bout de l'arête cliquée par lequel le contour y ENTRE : commun avec l'arête précédente du contour
    const B=bouts(E[ic-1]);
    let entree=null;
    if(B.length>=2){
      const prec=ic>1?E[ic-2]:(ferme?E[n-1]:null),suiv=ic<n?E[ic]:(ferme?E[0]:null);
      const touche=(q,e)=>e&&bouts(e).some(o=>dist(o,q)<1e-6);
      const c=B.filter(q=>touche(q,prec)&&!touche(q,suiv));
      if(c.length===1)entree=c[0];
      else{const c2=B.filter(q=>!touche(q,suiv));if(c2.length===1)entree=c2[0];} // 1re arête d'une chaîne ouverte
      if(!entree)entree=B.reduce((m,q)=>dist(q,fV)<dist(m,fV)?q:m,B[0]); // arête seule : départ du contour
    }
    // le contour entre-t-il dans l'arête par le départ ?
    const parDepart=!(Array.isArray(rv.p0)&&rv.p0.length===3&&entree&&B.length>=2)
      ||dist(entree,rv.p0)<=Math.min.apply(null,B.filter(q=>q!==entree).map(q=>dist(q,rv.p0)));
    let u=parDepart?a:b,w=parDepart?b:a; // valeurs à l'entrée et à la sortie de l'arête cliquée
    if(!ferme){
      let s=0;
      for(let i=1;i<=n;i++){const s1=s+L[i-1];mf.SetRadius(u+(w-u)*s/tot,u+(w-u)*s1/tot,IC,i);s=s1;}
      return true;
    }
    // tour fermé : rampe u → w sur l'arête cliquée, retour w → u sur le reste. Le 0 tombe alors sur un
    // sommet INTÉRIEUR du contour, que le noyau refuse : un centième de rayon à la place (pointe à 0,01 mm près).
    const eps=Math.min(0.01,Math.max(u,w)/100);
    if(!(u>0))u=eps;if(!(w>0))w=eps;
    mf.SetRadius(u,w,IC,ic);
    const reste=tot-L[ic-1];
    let s=0;
    for(let k=1;k<n;k++){
      const i=((ic-1+k)%n)+1,s1=s+L[i-1];
      mf.SetRadius(w+(u-w)*s/reste,w+(u-w)*s1/reste,IC,i);
      s=s1;
    }
    return true;
  }catch(e){return false;}finally{occDispose(bin);}
}
// V1.7.35 (Fred, 09/12, Carter Droit, « en supprimant les 2 triangles après coup ») : congé posé tout droit (morceau
// soudé) dont le bout dépasse d'une face voisine courbe : il finit par de petites faces planes dans le vide de la
// pièce de départ (triangles ; leur plan peut être celui d'une face existante : jugées par leur centre, pas leur plan).
// Elles sont retirées (suppression de faces du noyau : les voisines, le congé d'abord, se prolongent jusqu'à se
// rejoindre). → solide sans elles, valide, ou null (rien à retirer, ou refus).
let occBoutsRestants=0; // bouts en saillie laissés par le dernier occCongeBoutsNets (refus du noyau)
function occCongeBoutsNets(base,cur,jobs){
  occBoutsRestants=0;
  const E0=occListEdges(base),parSrc=new Map(E0.map(e=>[e.src,e]));
  const bouts=[];
  jobs.forEach(j=>{
    let e=parSrc.get(j.src);
    if(!e&&j.mid)e=E0.slice().sort((a,b)=>Math.hypot(a.mid[0]-j.mid[0],a.mid[1]-j.mid[1],a.mid[2]-j.mid[2])-Math.hypot(b.mid[0]-j.mid[0],b.mid[1]-j.mid[1],b.mid[2]-j.mid[2]))[0];
    const P=(e&&e.pts)||j.pts;if(!P||!P.length)return;
    bouts.push({p:P[0],r:j.r},{p:P[P.length-1],r:j.r});
  });
  if(!bouts.length)return null;
  // le vrai classifieur : un point SUR une face existante est « ON », seul « OUT » (dans le vide) est pris
  const CL=new occt.BRepClass3d_SolidClassifier_2(base),OUT=occt.TopAbs_State.TopAbs_OUT;
  const SH=occt.TopAbs_ShapeEnum.TopAbs_SHAPE;
  const faces=(sh,o)=>{
    // petites faces planes de sh autour du bout o, dans le vide de la pièce de départ
    const cles=occFaceKeys(sh),vis=[];let k=0;
    const ex=new occt.TopExp_Explorer_2(sh,occt.TopAbs_ShapeEnum.TopAbs_FACE,SH);
    try{
      while(ex.More()){
        const c=cles[k++];
        if(c&&c[0]==='P'){
          const f=occt.TopoDS.Face_1(ex.Current());
          // V1.7.40 : le centre d'une face est dans sa boîte — celles dont la boîte est loin du bout ne sont pas pesées
          const bx=occFaceBoxLarge(f);
          if(bx&&[0,1,2].some(i=>bx[0][i]>o.p[i]+2*o.r||bx[1][i]<o.p[i]-2*o.r)){try{f.delete();}catch(e){}ex.Next();continue;}
          let pris=false;
          const G=new occt.GProp_GProps_1();
          try{
            occt.BRepGProp.SurfaceProperties_1(f,G,false,false);
            const a=G.Mass(),q=G.CentreOfMass();
            pris=a<2*o.r*o.r&&Math.hypot(q.X()-o.p[0],q.Y()-o.p[1],q.Z()-o.p[2])<2*o.r;
            if(pris){CL.Perform(q,1e-3);pris=CL.State()===OUT;}
            try{q.delete();}catch(e){}
          }catch(e){pris=false;}
          finally{try{G.delete();}catch(e){}}
          if(pris)vis.push(f);else{try{f.delete();}catch(e){}}
        }
        ex.Next();
      }
    }finally{try{ex.delete();}catch(e){}}
    return vis;
  };
  // bout par bout : retirés ensemble, le noyau refaisait parfois les faces d'un bout au lieu de les retirer
  let s=cur,fait=false;
  try{
    for(const o of bouts){
      const vis=faces(s,o);
      if(!vis.length)continue;
      let r=null;
      try{r=occDeleteFacesOnce(s,vis,20);}catch(e){r=null;}
      occDispose(vis);
      if(!r){occBoutsRestants++;continue;}
      const reste=faces(r,o);const ok=!reste.length;occDispose(reste);
      if(!ok){try{r.delete();}catch(e){}occBoutsRestants++;continue;}
      if(s!==cur){try{s.delete();}catch(e){}}
      s=r;fait=true;
    }
  }finally{try{CL.delete();}catch(e){}}
  return fait?s:null;
}
function occFilletRun(base,jobs,warns,chamfer,opts){
  // Arrondi/chanfrein BRep : 1) le lot en une passe (rapide), 2) si Build échoue → ARÊTE PAR ARÊTE
  // sur la shape courante (chaque succès conservé — une arête capricieuse ne fait plus
  // tomber toutes les autres). Les srcs changent après chaque arrondi : relocalisation
  // par le milieu mémorisé (mid). Retourne null si rien n'a pu être arrondi.
  const kindLabel=chamfer?'chanfrein':'arrondi';
  const cham=chamfer&&opts&&opts.cham?opts.cham:null; // V0.11.19 : deux distances / distance + angle
  let valideApres=false; // V1.7.39 : validité de la plaque de jonction contrôlée seulement si elle sert
  let parJonction=false; // V1.7.35 : un bout fermé par la plaque de jonction (CnCrn)
  const mk=(cur,js)=>{
    const bin=[];
    try{
      const want=new Map(js.map(j=>[j.src,j]));
      const SH=occt.TopAbs_ShapeEnum.TopAbs_SHAPE;
      const ex=new occt.TopExp_Explorer_2(cur,occt.TopAbs_ShapeEnum.TopAbs_EDGE,SH);bin.push(ex);
      const hs=[];let k=0;
      while(ex.More()){if(want.has(k)){const h=occEdgeCur(ex);bin.push(h);const w=want.get(k);hs.push({h,r:w.r,fn:w.fn||null,rv:(!chamfer&&w.rv)?w.rv:null});}k++;ex.Next();}
      hs.sort((u,w)=>(u.rv?1:0)-(w.rv?1:0)); // congés variables EN DERNIER : leur loi couvre tout leur contour
      occDispose([ex]);
      if(!hs.length){occDispose(bin);return null;}
      if(chamfer&&!occt.BRepFilletAPI_MakeChamfer){occDispose(bin);return null;}
      let mf=chamfer?new occt.BRepFilletAPI_MakeChamfer(cur):new occt.BRepFilletAPI_MakeFillet(cur,0);bin.push(mf);
      let sansFace=0;
      hs.forEach(o=>{
        if(o.rv){if(!occCongeVariable(mf,o.h,o.rv))mf.Add_2(o.r,o.h);return;}
        if(!cham){mf.Add_2(o.r,o.h);return;}
        // Add_3(D1, D2, arête, face de D1) / AddDA(D1, angle depuis cette face, arête, face)
        const ff=occChamferFirstFace(cur,o.h,cham.flip,o.fn);
        if(!ff){sansFace++;mf.Add_2(o.r,o.h);return;}
        bin.push(ff.f);
        if(cham.mode==='da')mf.AddDA(o.r,cham.ang*Math.PI/180,o.h,ff.f);
        else mf.Add_3(o.r,cham.d2>0?cham.d2:o.r,o.h,ff.f);
      });
      if(sansFace)warns.push('chanfrein : '+sansFace+' arête(s) sans face identifiable — distance égale appliquée');
      // V1.7.31 (Fred, 09/12, Carter Droit, R4,25 : « jonction auto » ; « Ça servira partout ») : congé qui
      // finit sur un petit congé existant. Refusé, et si le noyau a vu un bout « prolongé sur une arête »,
      // il est refait avec la jonction (occt-build/conges-jonction.cjs) : bout fermé par une plaque raccordée
      // à l'obstacle. Seulement après un refus : ce qui passait reste calculé comme avant.
      const J=!chamfer&&occt.CCFillet&&occt.CCFillet.SetJonction?occt.CCFillet:null;
      if(J)J.RazCandidats();
      let ok=false;try{mf.Build();ok=mf.IsDone();}catch(e){ok=false;}
      if(!ok&&J&&J.Candidats()>0){
        const mf2=new occt.BRepFilletAPI_MakeFillet(cur,0);bin.push(mf2);
        hs.forEach(o=>{if(o.rv){if(!occCongeVariable(mf2,o.h,o.rv))mf2.Add_2(o.r,o.h);return;}mf2.Add_2(o.r,o.h);});
        J.SetJonction(true);
        try{mf2.Build();ok=mf2.IsDone();}catch(e){ok=false;}finally{J.SetJonction(false);}
        // résultat de la jonction gardé seulement valide (banc du Carter : 2 bouts sur 5 700 essais rendus invalides)
        if(ok&&!valideApres){let v=false;try{v=occCoqueValide(mf2.Shape());}catch(e){v=false;}ok=v;}
        if(ok){mf=mf2;parJonction=true;}
      }
      if(!ok){occDispose(bin);return null;}
      const s=mf.Shape();nomsApresConge(mf,cur,s,chamfer);occDispose(bin);return s;
    }catch(e){occDispose(bin);return null;}
  };
  const bilan=opts&&opts.bilan;
  // congé variable : le noyau seul sait faire varier le rayon (l'outil « tout droit » est à rayon constant)
  const varJ=!chamfer&&jobs.some(j=>j&&j.rv);
  if(opts&&opts.single&&!varJ){
    // case « tangentes » DÉCOCHÉE : chaque arête seule, sans chaîne tangente
    // V0.70.3 : les morceaux des coins intérieurs s'accumulent et sont soudés EN UNE FOIS (une fusion, une
    // unification, un contrôle de la pièce) ; tant que la pièce ne change pas, ses arêtes ne sont pas relues.
    const nAvert=warns.length;
    let cur=base,E=null,Ecur=null,CL=null,CLcur=null;
    const aretes=()=>{if(Ecur!==cur){E=null;try{E=occListEdges(cur);}catch(e){}Ecur=cur;}return E;};
    const classeur=()=>{if(CLcur!==cur){try{CL&&CL.delete();}catch(e){}CL=occClassifier(cur);CLcur=cur;}return CL;};
    const enAttente=[]; // {m:morceau, j:job}
    let soudKo=[],soudFaits=0,aControler=false;
    const souder=()=>{
      if(!enAttente.length)return;
      // V1.7.40 : soudure contrôlée une seule fois, à la fin, quand rien d'autre ne suit (opts.prudent : comme avant)
      const vite=jobs.length===1&&!chamfer&&!(opts&&opts.prudent);
      let nx=occSouderMorceaux(cur,enAttente.map(x=>x.m),vite);
      if(nx&&vite)aControler=true;
      if(nx){if(cur!==base){try{cur.delete();}catch(e){}}cur=nx;soudFaits+=enAttente.length;}
      else{
        // refus en bloc : un par un, et le noyau pour celui qui ne passe pas
        enAttente.forEach(x=>{
          let n1=occSouderMorceaux(cur,[x.m]);
          if(!n1){
            const ed2=occAreteSuivie(aretes()||[],x.j,cur===base);
            if(ed2){n1=mk(cur,[{src:ed2.src,r:x.j.r,fn:x.j.fn||null}]);if(n1)warns.push(kindLabel+' : arête courbe ou concave — suivi de la chaîne tangente (noyau)');}
          }
          if(n1){if(cur!==base){try{cur.delete();}catch(e){}}cur=n1;soudFaits++;}
          else soudKo.push(x.j);
        });
      }
      enAttente.forEach(x=>{try{x.m.delete();}catch(e){}});enAttente.length=0;
    };
    // → 'fait' | 'attente' (morceau de coin à souder) | 'absorbee' (l'arête a disparu : un congé précédent
    //   l'a prise le long de sa chaîne) | 'perdue' (disparue après une DÉCOUPE d'équerre : elle l'a mordue
    //   sans l'arrondir) | 'ko'
    let decoupe=false;
    const tente=j=>{
      const E=aretes();
      const ed=occAreteSuivie(E||[],j,cur===base);
      if(!ed)return E&&j.pts?(decoupe?'perdue':'absorbee'):'ko';
      let nx=null;
      let firstN=null;
      if(cham){ // normale de la première face pour l'outil asymétrique
        let eh=null,ff=null;
        try{eh=occEdgeAt(cur,ed.src);ff=eh?occChamferFirstFace(cur,eh,cham.flip,j.fn):null;firstN=ff?ff.n:null;}catch(e){firstN=null;}
        try{if(ff&&ff.f)ff.f.delete();}catch(e){}try{if(eh)eh.delete();}catch(e){}
      }
      const info={cl:classeur()};
      const tool=occSingleEdgeTool(cur,ed.pts,j.r,chamfer,cham,firstN,info);
      // Arête concave (coin rentrant) : matière ajoutée dans le coin, arrêtée par les faces voisines
      // (single==='droit' : congés créés ou modifiés depuis V0.70.2 ; les anciens gardent le noyau)
      if(!tool&&opts.single==='droit'){
        let m=null;try{m=occSingleEdgeConcavePiece(cur,ed.pts,j.r,chamfer,cham,firstN,info);}catch(e){m=null;}
        if(m){enAttente.push({m,j});return 'attente';}
      }
      let ed1=ed;
      if(enAttente.length){ // la suite travaille sur la pièce à jour
        souder();
        ed1=occAreteSuivie(aretes()||[],j,false);
        if(!ed1){if(tool){try{tool.delete();}catch(e){}}return decoupe?'perdue':'absorbee';}
      }
      // Arête arrêtée par un mur : l'outil coupe d'équerre, le noyau suit le mur s'il est en biais ou courbe.
      // Pris s'il ne crée qu'une face, sinon il a suivi une chaîne tangente que la case écarte.
      if(tool&&info.borne&&ed1){
        const k=mk(cur,[{src:ed1.src,r:j.r,fn:j.fn||null}]);
        if(k){
          const avant=new Set(occFaceKeys(cur)),nees=occFaceKeys(k).filter(c=>c==='?'||!avant.has(c)).length;
          if(nees<=1&&occCoqueValide(k))nx=k;else{try{k.delete();}catch(e){}}
        }
      }
      let parOutil=false;
      if(tool&&!nx){try{nx=occCut(cur,tool);parOutil=!!nx;}catch(e){nx=null;}}
      if(tool){try{tool.delete();}catch(e){}}
      // Découpe « réussie » qui n'enlève rien (corps abîmé en amont) : repli sur le noyau. V0.70.3 : jugé
      // à l'apparition d'une face neuve, plus aux volumes de toute la pièce (0,45 s chacun sur Barquette 2).
      if(nx){const avant=new Set(occFaceKeys(cur));if(!occFaceKeys(nx).some(c=>c==='?'||!avant.has(c))){try{nx.delete();}catch(e){}nx=null;parOutil=false;}}
      if(parOutil)decoupe=true;
      if(!nx){nx=mk(cur,[{src:ed1.src,r:j.r,fn:j.fn||null}]);if(nx)warns.push(kindLabel+' : arête courbe ou concave — suivi de la chaîne tangente (noyau)');}
      if(!nx)return 'ko';
      if(cur!==base){try{cur.delete();}catch(e){}}
      cur=nx;return 'fait';
    };
    // L'ordre compte (une arête refusée passe souvent quand sa voisine est faite) : on repasse sur
    // les refusées tant qu'il y a du progrès, puis on les tente ENSEMBLE, comme un seul arrondi.
    let file=jobs.slice(),absorbees=0;const perdues=[];
    // Toutes les arêtes tangentes aux choisies sont choisies aussi : le noyau ne peut rien déborder.
    // Faites EN UNE FOIS, elles se raccordent entre elles (comme Fusion) ; une à une, chacune
    // bute sur le congé de la précédente et les courtes sont refusées.
    if(jobs.length>1){
      let k=null;
      try{
        const E0=occListEdges(base),idx=new Map(E0.map((e,i)=>[e.src,i])),choix=new Set(jobs.map(j=>idx.get(j.src)));
        const ferme=jobs.every(j=>xTangentChainOf(E0,idx.get(j.src)).every(i=>choix.has(i)));
        parJonction=false;
        if(ferme)k=mk(base,jobs);
        // V1.7.35 : bout fermé par la plaque de jonction → arêtes une à une, bouts nettoyés ensuite
        if(k&&parJonction&&!chamfer){try{k.delete();}catch(e){}k=null;}
        if(k&&!occCoqueValide(k)){try{k.delete();}catch(e){}k=null;}
      }catch(e){k=null;}
      if(k){if(bilan){bilan.rates=[];bilan.absorbees=0;}return k;}
    }
    for(;;){
      const ko=[];let progres=false;soudKo=[];soudFaits=0;
      for(const j of file){const r=tente(j);if(r==='ko')ko.push(j);else if(r==='perdue')perdues.push(j);else if(r!=='attente'){progres=true;if(r==='absorbee')absorbees++;}}
      souder();
      if(soudFaits)progres=true;
      ko.push(...soudKo);
      file=ko;
      if(!file.length||!progres)break;
    }
    try{CL&&CL.delete();}catch(e){}
    if(file.length>1){
      const E=aretes();
      const lot=[];file.forEach(j=>{const ed=occAreteSuivie(E||[],j,cur===base);if(ed&&!lot.some(l=>l.src===ed.src))lot.push({src:ed.src,r:j.r,fn:j.fn||null,j});});
      const k=lot.length?mk(cur,lot):null;
      if(k){
        if(occCoqueValide(k)){if(cur!==base){try{cur.delete();}catch(e){}}cur=k;file=file.filter(j=>!lot.some(l=>l.j===j));warns.push(kindLabel+' : '+lot.length+' arête(s) refusées une à une, passées ensemble');}
        else{try{k.delete();}catch(e){}}
      }
    }
    const nonFaites=file.concat(perdues);
    if(bilan){bilan.rates=nonFaites.map(j=>j.mid?j.mid.slice():null).filter(Boolean);bilan.absorbees=absorbees;}
    if(nonFaites.length)warns.push(kindLabel+(nonFaites.length===jobs.length?' isolé impossible ('+(chamfer?'distance trop grande ?':'rayon trop grand ?')+')':' impossible sur '+nonFaites.length+'/'+jobs.length+' arête(s)'));
    if(!chamfer&&cur!==base){
      let q=null;try{q=occCongeBoutsNets(base,cur,jobs);}catch(e){q=null;}
      if(!q&&aControler&&!occCoqueValide(cur)){ // soudure invalide : tout est repris avec un contrôle à chaque étape
        try{cur.delete();}catch(e){}warns.length=nAvert;
        return occFilletRun(base,jobs,warns,chamfer,Object.assign({},opts,{prudent:true}));
      }
      if(bilan)bilan.boutsRestants=occBoutsRestants;
      if(q){try{cur.delete();}catch(e){}cur=q;warns.push(kindLabel+' : bouts en saillie retirés, congé prolongé jusqu’aux faces voisines');if(bilan)bilan.boutsNets=true;}
    }
    return cur===base?null:cur;
  }
  valideApres=!chamfer&&!(opts&&(opts.single||opts.lot));
  let s=mk(base,jobs);
  valideApres=false;
  // V1.7.35 (Fred, 09/12, Carter Droit : plaque de jonction « moche » ; congé « tout droit », bouts supprimés à la
  // main = le bon résultat) : bout fermé par la plaque → même congé posé tout droit, bouts nettoyés
  // (occCongeBoutsNets) ; gardé seulement s'il est valide et sans bout en saillie, sinon la plaque reste.
  if(s&&parJonction&&!chamfer&&!(opts&&(opts.single||opts.lot))){
    // sur une COPIE : la soudure des morceaux retouche les tolérances de la pièce d'entrée (opération booléenne),
    // et les congés suivants sur cette pièce étaient refusés (banc : R3 tout droit refusé, puis R4,25 refusé aussi)
    let d=null;const w2=[],b2={};let bc=null;
    try{bc=occShapeCopy(base);d=occFilletRun(bc,jobs,w2,false,Object.assign({},opts,{single:'droit',bilan:b2,bouts:true}));}catch(e){d=null;}
    if(d===bc)d=null;
    try{if(bc)bc.delete();}catch(e){}
    let zd=null;try{const E0=occListEdges(base);zd=occFilletZone(jobs.map(j=>E0.find(e=>e.src===j.src)||j),Math.max.apply(null,jobs.map(j=>j.r||0)));}catch(e){zd=null;}
    // même contrôle local qu’« Appliquer » (occFacesValides) : un résultat jugé déchiré laisse la plaque
    if(d&&b2.boutsNets&&!b2.boutsRestants&&!(b2.rates||[]).length&&occCoqueValide(d)&&(!zd||occFacesValides(d,zd))){try{s.delete();}catch(e){}warns.push(...w2);return d;}
    try{if(d)d.delete();}catch(e){}
    if(!occCoqueValide(s)){try{s.delete();}catch(e){}s=null;parJonction=false;}
  }
  // V1.35.1 : lot seul rendu avec sa plaque de jonction — le calcul complet aurait essayé « tout droit + bouts
  // nets » ci-dessus (V1.7.35) et peut rendre un autre solide : c'est dit à l'appelant (20-60, aperçu rapide)
  if(s&&bilan&&opts.lot&&parJonction)bilan.plaque=true;
  if(s)return s;
  if(opts&&opts.lot)return null; // lot seul (reprise NURBS, voir occFilletNurbs)
  let cur=base,done=0;
  for(const j of jobs){
    if(!j.mid||j.mid.length!==3){warns.push('arête sans repère — '+kindLabel+' abandonné');return cur===base?null:cur;}
    let edges=null;try{edges=occListEdges(cur);}catch(e){}
    const ed=(edges||[]).find(e=>Math.hypot(e.mid[0]-j.mid[0],e.mid[1]-j.mid[1],e.mid[2]-j.mid[2])<3.0);
    if(!ed){warns.push('arête introuvable ('+kindLabel+' isolé)');if(bilan)(bilan.rates=bilan.rates||[]).push(j.mid.slice());continue;}
    let one=mk(cur,[{src:ed.src,r:j.r,fn:j.fn||null,rv:j.rv||null}]);
    // V0.99.24 : refusée par le noyau. 1) L'arête retenue est la PREMIÈRE à moins de 3 mm du milieu : ce
    // peut être une voisine (bord d'un congé R1 à 2,99 mm, « Pièce pour fenêtre ») → la plus proche est
    // essayée. Seulement après un refus : la prendre d'emblée change Barquette 2 (test_rep_nom_ordre).
    // 2) Arête droite d'un coin rentrant, sans voisine tangente (bout libre : la patte s'arrête, la face
    // d'en face continue) : la chaîne tangente se réduit à elle, le congé posé tout droit est donc celui
    // que le noyau aurait fait.
    let edV=ed;
    if(!one){
      let dV=Math.hypot(ed.mid[0]-j.mid[0],ed.mid[1]-j.mid[1],ed.mid[2]-j.mid[2]);
      (edges||[]).forEach(e=>{const d=Math.hypot(e.mid[0]-j.mid[0],e.mid[1]-j.mid[1],e.mid[2]-j.mid[2]);if(d<dV-1e-6){dV=d;edV=e;}});
      if(edV!==ed)one=mk(cur,[{src:edV.src,r:j.r,fn:j.fn||null,rv:j.rv||null}]);
    }
    if(!one&&!cham&&!j.rv){
      try{
        const i=(edges||[]).indexOf(edV);
        if(i>=0&&xTangentChainOf(edges,i).length===1){
          const m=occSingleEdgeConcavePiece(cur,edV.pts,j.r,chamfer,null,null,null);
          if(m){try{one=occSouderMorceaux(cur,[m]);}finally{try{m.delete();}catch(e){}}}
          // V1.3.9 (Fred, 30/11, MERLIN-39-001 : « J'attends un congé tangent aux 2 faces de l'arête ») : arête droite
          // d'un coin SAILLANT, seule dans sa chaîne, refusée par le noyau à tout rayon (2 mm entre une face plane
          // et un arrondi R4,2 qui s'y coupent à 66°) : congé construit, tangent aux deux faces (occCongeSection),
          // en mode strict — il doit tenir en entier sur ses deux faces, sinon l'arête reste refusée.
          if(!one&&!chamfer){
            let cl=null,tool=null;
            try{
              cl=occClassifier(cur);
              tool=occSingleEdgeTool(cur,edV.pts,j.r,false,null,null,{cl,strict:true});
              if(tool){
                const nx=occCut(cur,tool);
                if(nx){const avant=new Set(occFaceKeys(cur));
                  if(occFaceKeys(nx).some(c=>c==='?'||!avant.has(c))&&occCoqueValide(nx))one=nx;else{try{nx.delete();}catch(e){}}}
              }
            }catch(e){one=null;}
            finally{try{tool&&tool.delete();}catch(e){}try{cl&&cl.delete();}catch(e){}}
          }
        }
      }catch(e){one=null;}
    }
    // V0.89.2 : le noyau prolonge de lui-même un arrondi le long des arêtes tangentes. Ici, les congés déjà
    // posés par CETTE fonction ont créé des tangences qui n'existaient pas quand les arêtes ont été choisies :
    // l'arrondi d'un bout d'arête partait faire le tour de la pièce. Refusé s'il emporte en entier une arête
    // qui n'est pas dans la sélection — dit comme une arête non faite, jamais fait en silence.
    if(one&&occCongeDeborde(edges||[],one,jobs,j.r)){
      try{one.delete();}catch(e){}one=null;
      warns.push(kindLabel+' : le noyau le prolongeait sur des arêtes non choisies (tangentes aux congés voisins) — arête laissée vive');
    }
    if(one){if(cur!==base){try{cur.delete();}catch(e){}}cur=one;done++;}
    else{warns.push(kindLabel+' isolé impossible ('+(chamfer?'distance trop grande ?':'rayon trop grand ?')+')');if(bilan)(bilan.rates=bilan.rates||[]).push(j.mid.slice());}
  }
  if(cur===base)return null;
  if(done<jobs.length)warns.push(kindLabel+' partiel : '+done+'/'+jobs.length);
  return cur;
}
function occRimFillets(base,o,n,d,rsTop,rsBot){
  // Congé du périmètre en exact (voie BRep) : arrondi des deux bords du prisme.
  // Échec isolé = jamais de crash : shape d'origine conservée + warning.
  const warns=[];
  if(!(rsTop>0||rsBot>0))return{shape:base,warnings:warns};
  let edges=[];try{edges=occListEdges(base);}catch(e){}
  const jobs=rimEdgeJobs(edges,o,n,d,rsTop,rsBot);
  if(!jobs.length){warns.push('périmètre : arête du contour introuvable');return{shape:base,warnings:warns};}
  const s=occFilletRun(base,jobs,warns);
  if(!s){warns.push('périmètre : arrondi impossible');return{shape:base,warnings:warns};}
  try{base.delete();}catch(e){}
  return{shape:s,warnings:warns};
}
// V0.63.6 : JONCTIONS LIGNE / ARC TANGENTES remises au vrai point de tangence, pour construire le
// solide. Le solveur rend la ligne tangente à 1e-10 mm près, mais le point de jonction glisse alors
// de √(2·r·écart) : 4e-11 mm d'écart, R0,6 → 7 microns le long de la ligne (MERLIN-32-002, rainure dont
// le centre d'arc est posé sur le flanc : la ligne s'arrêtait 7 µm avant le flanc, laissant une face
// cylindrique de 7 µm de large que le chanfrein du fond rendait invalide). L'esquisse enregistrée ne
// bouge pas : copie rendue seulement s'il y a quelque chose à corriger, utilisée seulement par
// occCutSansFaceFine — appliquée partout, elle décalait le contour de la pièce de quelques microns par
// rapport aux esquisses qui le projettent, et créait ailleurs les micro-arêtes qu'elle devait éviter.
function skTangencesExactes(sk){
  const P=(sk&&sk.points)||{},L=((sk&&sk.entities)||[]).filter(e=>e&&!e.construction);
  const degre={};
  L.forEach(e=>[e.p1,e.p2,e.pa,e.pb].forEach(p=>{if(p)degre[p]=(degre[p]||0)+1;}));
  let pts=null;
  L.forEach(a=>{
    if(a.t!=='arc'||!(a.r>0)||a.pa===a.pb)return;
    const C=P[a.pc];if(!C)return;
    [a.pa,a.pb].forEach(pid=>{
      if(degre[pid]!==2)return; // jonction d'une ligne et d'un arc, rien d'autre
      const l=L.find(e=>e.t==='line'&&(e.p1===pid||e.p2===pid));
      const Q=P[pid],R=l&&P[l.p1===pid?l.p2:l.p1];if(!Q||!R)return;
      const n=Math.hypot(Q.x-R.x,Q.y-R.y);if(!(n>1e-6))return;
      const ux=(Q.x-R.x)/n,uy=(Q.y-R.y)/n,t=(C.x-R.x)*ux+(C.y-R.y)*uy;
      const F={x:R.x+ux*t,y:R.y+uy*t},d=Math.hypot(F.x-Q.x,F.y-Q.y);
      // tangente à la tolérance du noyau ; déplacement visible du noyau mais sans effet sur le dessin
      if(Math.abs(Math.hypot(C.x-F.x,C.y-F.y)-a.r)>1e-7||d<=1e-7||d>0.02)return;
      if(!pts)pts=Object.assign({},P);
      pts[pid]=Object.assign({},Q,F);
    });
  });
  return pts?Object.assign({},sk,{points:pts}):sk;
}
function occMicroAretes(shape){
  // Nombre d'arêtes de moins d'un micron : restes d'une découpe, jamais du dessin voulu.
  let n=0;
  const x=new occt.TopExp_Explorer_2(shape,occt.TopAbs_ShapeEnum.TopAbs_EDGE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
  try{
    for(;x.More();x.Next()){
      const G=new occt.GProp_GProps_1();
      try{occAvec(x.Current(),c=>occt.BRepGProp.LinearProperties(c,G,false,false));if(G.Mass()<1e-3)n++;}finally{G.delete();}
    }
  }finally{x.delete();}
  return n;
}
// V0.63.6 : une découpe qui LAISSE des micro-arêtes est refaite avec les tangences exactes de son
// esquisse. Résultat gardé seulement s'il en a moins, s'il est valide et de même volume, sinon null :
// une découpe sans défaut, ou dont l'esquisse n'a rien à corriger, ne change pas d'un atome.
function occCutSansFaceFine(f,avant,coupe){
  try{
    const sk=doc.sketches.find(s=>s.id===f.sketchId);
    if(!sk||skTangencesExactes(sk)===sk)return null;
    const n=occMicroAretes(coupe);
    if(!n||n<=occMicroAretes(avant))return null;
    const r=occShapeOfExtrude(f,{tangencesExactes:true});
    let c=null;
    try{c=occUnifyCutSeams(occCut(avant,r.shape),avant,r.shape);}
    finally{try{r.shape.delete();}catch(e){}occDispose(r.bins);}
    const v0=occCoqueVolume(coupe),v1=occCoqueVolume(c);
    if(occMicroAretes(c)<n&&occCoqueValide(c)&&v0!=null&&v1!=null&&Math.abs(v1-v0)<=1e-3)return c;
    try{c.delete();}catch(e){}
  }catch(e){}
  return null;
}
function occShapeOfExtrude(f,opts){
  // Solide BRep exact d'une extrusion (congés 2D pré-appliqués, trous = découpes).
  const sk=doc.sketches.find(s=>s.id===f.sketchId);
  if(!sk)throw new Error('esquisse introuvable');
  const fils=doc.features.filter(x=>x.type==='fillet'&&x.target===f.id&&x.visible!==false);
  let data=sk;const warns=[];
  let rsTop=0,rsBot=0;
  fils.forEach(fi=>{const rm=fi.rims||(fi.rimTop||fi.rimBot?{top:!!fi.rimTop,bottom:!!fi.rimBot}:null);if(!rm||!(fi.radius>0))return;if(rm.top&&fi.radius>rsTop)rsTop=fi.radius;if(rm.bottom&&fi.radius>rsBot)rsBot=fi.radius;});
  if(fils.length){
    const rf=applyFilletsToSketch(sk,fils);
    warns.push(...rf.warnings);data=rf.sk;
    if(!rf.applied&&!(fils.some(fi=>fi.rims&&(fi.rims.top||fi.rims.bottom)))){/* que des rims : rien en 2D */}
  }
  if(opts&&opts.tangencesExactes)data=skTangencesExactes(data);
  const tr=skTracePick(data,f.profiles); // zones choisies (70-extrusion-profils) ; sans choix = toutes
  // Noms uniques : chaque contour de l'outil est préfixé de la fonction (et du centre pour une pastille)
  const nomme=(r,pre)=>{if(r&&r.shape)nomsPrefixe(r.shape,pre);return r;};
  if(!tr.solids.length&&!tr.circlesOut.length){
    let m=tr.picked===0?'aucune des zones choisies ne se retrouve dans l’esquisse':'profil non fermé';
    if(tr.opens&&tr.opens.length)m+=` (bout ouvert en ${tr.opens[0].x.toFixed(1)}, ${tr.opens[0].y.toFixed(1)})`;
    throw new Error(m);
  }
  const sp=extrudeSpan(f),bins=[];
  const bs=sketchBasis(data);
  const rimApply=(sh)=>{
    if(!(rsTop>0||rsBot>0))return sh;
    const rr=occRimFillets(sh,bs.o,bs.n,sp,rsTop,rsBot);
    warns.push(...rr.warnings);
    return rr.shape;
  };
  const keep=(r,what)=>{
    if(!r||!r.shape||!r.bin)throw new Error(`prisme vide (${what||'contour'} — arête dégénérée, arc aplati ou micro-segment ?)`);
    bins.push(...r.bin);return r.shape;
  };
  let shape=null;
  const fuseIn=(s)=>{if(!shape){shape=s;return;}const nx=occUnify(occFuse(shape,s));try{shape.delete();}catch(e){}try{s.delete();}catch(e){}shape=nx;};
  tr.solids.forEach((sol,si)=>{
    let s;
    if(sol.circle){const Cc=data.points[sol.circle.pc];if(!Cc)throw new Error('zone : centre introuvable');s=keep(nomme(occDiskPrism(data,Cc.x,Cc.y,sol.circle.r,sp),f.id+'/'+sol.circle.id),'zone circulaire');}
    else s=keep(nomme(occSpanPrism(data,tr,sol.chain,sp,sol.area),f.id),'contour '+tr.solids.length);
    s=rimApply(s);
    (sol.holes||[]).forEach(h=>{
      const t=keep(nomme(occSpanPrism(data,tr,h,sp,1),f.id),'trou');
      const c=occCut(s,t);try{s.delete();}catch(e){}try{t.delete();}catch(e){}s=c;
    });
    tr.circleHoles.filter(ch=>ch.solid===si).forEach(ch=>{
      const Cc=data.points[ch.circle.pc];
      if(!Cc)throw new Error('pastille : centre introuvable');
      const t=keep(nomme(occDiskPrism(data,Cc.x,Cc.y,ch.circle.r,sp),f.id+'/'+ch.circle.id),'trou circulaire');
      const c=occCut(s,t);try{s.delete();}catch(e){}try{t.delete();}catch(e){}s=c;
    });
    fuseIn(s);
  });
  tr.circlesOut.forEach(cEnt=>{
    const Cc=data.points[cEnt.pc];
    if(!Cc)throw new Error('pastille : centre introuvable');
    fuseIn(rimApply(keep(nomme(occDiskPrism(data,Cc.x,Cc.y,cEnt.r,sp),f.id+'/'+cEnt.id),'pastille')));
  });
  if(!shape){occDispose(bins);throw new Error('solide vide');}
  // Dépouille d'extrusion (f.draft, degrés signés / plan d'esquisse) : inclinaison des
  // parois de l'outil COMPLET (trous percés, contours fusionnés), pivotée sur le plan
  // d'esquisse — le profil y est exact, il s'évase ou se rétrécit selon le signe.
  // Échec (angle trop fort, parois non adjacentes au plan) : extrusion droite conservée
  // + avertissement, jamais de timeline cassée.
  if(Math.abs(+f.draft||0)>1e-9){
    try{
      const r=occExtrudeDraft(shape,bs,sp,+f.draft);
      shape=r.shape;warns.push(...r.warnings);
    }catch(e){warns.push('dépouille '+f.draft+'° impossible ('+String((e&&e.message)||e).slice(0,120)+') : extrusion droite conservée');}
  }
  return{shape,bins,warnings:warns};
}
function smoothNormals(pos,creaseDeg){
  // Normales lissées sous seuil d'angle (style Fusion) : facettes tangentes interpolées,
  // arêtes vives (> seuil) conservées. Entrée : tableau xyz non indexé. Validé par exécution.
  const nTri=(pos.length/9)|0;
  const fnx=new Float64Array(nTri),fny=new Float64Array(nTri),fnz=new Float64Array(nTri);
  const fok=new Uint8Array(nTri);
  for(let t=0;t<nTri;t++){
    const o=t*9;
    const e1x=pos[o+3]-pos[o],e1y=pos[o+4]-pos[o+1],e1z=pos[o+5]-pos[o+2];
    const e2x=pos[o+6]-pos[o],e2y=pos[o+7]-pos[o+1],e2z=pos[o+8]-pos[o+2];
    const nx=e1y*e2z-e1z*e2y,ny=e1z*e2x-e1x*e2z,nz=e1x*e2y-e1y*e2x;
    const l=Math.hypot(nx,ny,nz);
    if(l>1e-18){fnx[t]=nx/l;fny[t]=ny/l;fnz[t]=nz/l;fok[t]=1;}
  }
  const map=new Map();
  for(let v=0;v<pos.length/3;v++){
    const k=pos[v*3]+','+pos[v*3+1]+','+pos[v*3+2];
    let a=map.get(k);if(!a){a=[];map.set(k,a);}
    a.push((v/3)|0);
  }
  const lim=Math.cos((creaseDeg||35)*Math.PI/180);
  const out=new Float32Array(pos.length);
  for(let t=0;t<nTri;t++)for(let k=0;k<3;k++){
    const v=t*3+k,kk=pos[v*3]+','+pos[v*3+1]+','+pos[v*3+2];
    let ax=0,ay=0,az=0;
    const inc=map.get(kk)||[t];
    for(const t2 of inc){
      if(!fok[t2])continue;
      if(!fok[t]||fnx[t2]*fnx[t]+fny[t2]*fny[t]+fnz[t2]*fnz[t]>=lim){ax+=fnx[t2];ay+=fny[t2];az+=fnz[t2];}
    }
    let l=Math.hypot(ax,ay,az);
    if(!(l>1e-12)){if(fok[t]){ax=fnx[t];ay=fny[t];az=fnz[t];}else{ax=0;ay=0;az=1;}l=1;}
    out[v*3]=ax/l;out[v*3+1]=ay/l;out[v*3+2]=az/l;
  }
  return out;
}
function smoothNormalsAt(pos,creaseDeg,nrm,verts){
  // smoothNormals restreint aux sommets `verts` (les autres prennent nrm) : résultat identique au bit près
  // à smoothNormals + recopie des normales exactes. Les triangles voisins d'un sommet sont pris dans le même
  // ordre (sommets croissants) ; seules les clés des positions candidates sont fabriquées.
  const out=Float32Array.from(nrm);
  const key=v=>pos[v*3]+','+pos[v*3+1]+','+pos[v*3+2];
  const xs=new Set(),want=new Map();
  for(const v of verts){xs.add(pos[v*3]);want.set(key(v),[]);}
  for(let v=0;v<pos.length/3;v++){
    if(!xs.has(pos[v*3]))continue;
    const a=want.get(key(v));if(a)a.push((v/3)|0);
  }
  const fn=new Map();
  const tn=t=>{
    let r=fn.get(t);if(r)return r;
    const o=t*9;
    const e1x=pos[o+3]-pos[o],e1y=pos[o+4]-pos[o+1],e1z=pos[o+5]-pos[o+2];
    const e2x=pos[o+6]-pos[o],e2y=pos[o+7]-pos[o+1],e2z=pos[o+8]-pos[o+2];
    const nx=e1y*e2z-e1z*e2y,ny=e1z*e2x-e1x*e2z,nz=e1x*e2y-e1y*e2x;
    const l=Math.hypot(nx,ny,nz);
    r=l>1e-18?[nx/l,ny/l,nz/l,1]:[0,0,0,0];fn.set(t,r);return r;
  };
  const lim=Math.cos((creaseDeg||35)*Math.PI/180);
  for(const v of verts){
    const t=(v/3)|0,f=tn(t);
    let ax=0,ay=0,az=0;
    for(const t2 of want.get(key(v))||[t]){
      const g=tn(t2);if(!g[3])continue;
      if(!f[3]||g[0]*f[0]+g[1]*f[1]+g[2]*f[2]>=lim){ax+=g[0];ay+=g[1];az+=g[2];}
    }
    let l=Math.hypot(ax,ay,az);
    if(!(l>1e-12)){if(f[3]){ax=f[0];ay=f[1];az=f[2];}else{ax=0;ay=0;az=1;}l=1;}
    out[v*3]=ax/l;out[v*3+1]=ay/l;out[v*3+2]=az/l;
  }
  return out;
}
function occTriNormals(T){
  // V0.11.34 : normales EXACTES de la surface BRep (T.nrm, occTriPos avec wantN) ; à défaut
  // (pas d'UV, point singulier : pôle, sommet de cône), normale lissée de smoothNormals.
  // Le lissage seul mélangeait les triangles des faces VOISINES tangentes : un fond plat
  // prenait l'inclinaison de ses congés au bord, étalée par ses longs triangles = faces « marbrées ».
  // V0.95.10 : normales exactes partout (cas courant) → le lissage, entièrement recouvert, n'est pas calculé
  // (plaque SIRAP-14-003, 90 000 triangles : 190 ms à chaque modification ; résultat identique au bit près)
  const n=T.nrm;
  if(n&&n.length===T.pos.length){
    const manque=[];for(let i=0;i<n.length;i+=3)if(n[i]!==n[i])manque.push(i/3);
    if(!manque.length)return Float32Array.from(n);
    // quelques nœuds sans normale exacte (pointe de perçage, sommet de cône) : lissés EUX SEULS, mêmes
    // calculs et même ordre que smoothNormals (plaque SIRAP-14-003 : 1 224 nœuds sur 270 000)
    if(manque.length*20<n.length/3)return smoothNormalsAt(T.pos,35,n,manque);
  }
  const out=smoothNormals(T.pos,35);
  if(n)for(let i=0;i<out.length;i+=3)if(n[i]===n[i]){out[i]=n[i];out[i+1]=n[i+1];out[i+2]=n[i+2];}
  return out;
}
function occTessellate(shape,defl,ang){
  // BRep -> THREE.BufferGeometry (non indexé, normales exactes de la surface). Validé par exécution.
  const T=occTriPos(shape,defl,ang,true),pos=T.pos;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  try{g.setAttribute('normal',new THREE.Float32BufferAttribute(occTriNormals(T),3));}
  catch(e){g.computeVertexNormals();}
  g.userData.occGroups=T.groups; // triangle -> face BRep (clic-face en mode exact)
  return g;
}
// V0.95.10 : noyau multicœur → faces maillées en parallèle (plaque SIRAP-14-003 : 0,93 → 0,37 s à 8 fils).
// Triangles identiques au bit près au maillage d'un seul fil (vérifié sur 4 pièces, 3 finesses :
// tests/test_maillage_parallele.cjs) : la FAO, qui lit ce maillage, ne voit aucune différence.
function occMeshParallele(){return typeof occtMtFils!=='undefined'&&occtMtFils>1;}
const OCC_MESH_SPLIT_FACES=20000; // au-delà : maillage pièce par pièce (gros assemblages STEP)
function occMeshShape(shape,defl,ang){
  // Maillage du noyau, mailleur libéré (il gardait tout son modèle de travail en mémoire).
  // V0.22.4 — gros assemblage (> OCC_MESH_SPLIT_FACES faces, 2 pièces ou plus) : maillé
  // PIÈCE PAR PIÈCE. D'un bloc, les structures de travail du mailleur s'additionnent :
  // « Moule 73-40 » (73 000 faces) saturait le tas de 2 Go, planches 1 à 32 y montait à 763 Mo
  // (229 Mo en pièces, triangles identiques au bit près). Une pièce = un solide, ou une coque /
  // face hors solide ; ses occurrences partagent leurs faces (IsPartner) : maillée UNE fois.
  // Sous le seuil (pièces natives, petits STEP) : inchangé, d'un bloc.
  const E=occt.TopAbs_ShapeEnum,parts=[];
  try{
    const typ=s=>{const t=s.ShapeType();return t===E.TopAbs_SOLID?'so':t===E.TopAbs_SHELL?'sh':t===E.TopAbs_FACE?'f':t===E.TopAbs_COMPOUND||t===E.TopAbs_COMPSOLID?'c':'';};
    const visit=(s,inSolid)=>{
      const t=typ(s);
      if(t==='so'||((t==='sh'||t==='f')&&!inSolid)){
        const p=t==='so'?occt.TopoDS.Solid_1(s):t==='sh'?occt.TopoDS.Shell_1(s):occt.TopoDS.Face_1(s);
        if(parts.some(q=>{try{return q.IsPartner(p);}catch(e){return false;}})){try{p.delete();}catch(e){}}
        else parts.push(p);
        return; // la pièce entière est maillée : on ne descend pas plus bas
      }
      if(t!=='c')return;
      const it=new occt.TopoDS_Iterator_2(s,true,true);
      try{while(it.More()){visit(it.Value(),inSolid);it.Next();}}finally{try{it.delete();}catch(e){}}
    };
    let split=false;
    if(typ(shape)==='c'){
      let nf=0;const ex=new occt.TopExp_Explorer_2(shape,E.TopAbs_FACE,E.TopAbs_SHAPE);
      while(ex.More()&&nf<=OCC_MESH_SPLIT_FACES){nf++;ex.Next();}
      try{ex.delete();}catch(e){}
      if(nf>OCC_MESH_SPLIT_FACES){visit(shape,false);split=parts.length>=2;}
    }
    if(split){
      for(const p of parts){const m=new occt.BRepMesh_IncrementalMesh_2(p,defl,false,ang,occMeshParallele());try{m.delete();}catch(e){}}
      return;
    }
  }finally{parts.forEach(p=>{try{p.delete();}catch(e){}});}
  const m=new occt.BRepMesh_IncrementalMesh_2(shape,defl,false,ang,occMeshParallele());
  try{m.delete();}catch(e){}
}
function occFacePlane(f){
  let ad=null;
  try{ad=new occt.BRepAdaptor_Surface_2(f,true);return ad.GetType()===occt.GeomAbs_SurfaceType.GeomAbs_Plane;}
  catch(e){return false;}finally{try{ad&&ad.delete();}catch(e){}}
}
function occTriPos(shape,defl,ang,wantN){
  // BRep -> triangles bruts {pos:[x,y,z × 3 par triangle], groups:[{f,start,count}]} (V0.8.2 :
  // aussi pour les rayons des bulles de la mise en plan, qui n'ont pas besoin de THREE)
  // wantN : + nrm (parallèle à pos) = normale sortante exacte au nœud (BRepGProp_Face, orientation
  // de la face comprise), NaN si indisponible — voir occTriNormals.
  defl=defl||0.5;ang=ang||0.5;
  occMeshShape(shape,defl,ang);
  const pos=[],groups=[],nrm=wantN?[]:null;
  let gP=null,gV=null;
  if(wantN){try{gP=new occt.gp_Pnt_1();gV=new occt.gp_Vec_1();}catch(e){gP=gV=null;}}
  let faceOrd=0;
  const SH=occt.TopAbs_ShapeEnum.TopAbs_SHAPE;
  const ex=new occt.TopExp_Explorer_2(shape,occt.TopAbs_ShapeEnum.TopAbs_FACE,SH);
  while(ex.More()){
    const f=occFaceCur(ex);
    const loc=new occt.TopLoc_Location_1();
    const triStart=pos.length/9;
    let h=null; // t = h.get() appartient à h : on ne libère que h
    try{
      h=occt.BRep_Tool.Triangulation(f,loc);
      if(h&&!h.IsNull()){
        const t=h.get(),nt=t.NbTriangles();
        // Orientation_1() rend un objet-enum (identité stricte, pas un nombre).
        // Sans ce flip, les faces REVERSED sont inversées = trous visuels.
        let rev=false;
        try{rev=(f.Orientation_1()===occt.TopAbs_Orientation.TopAbs_REVERSED);}catch(e){rev=false;}
        const trsf=loc.IsIdentity()?null:loc.Transformation();
        // normales exactes par nœud (une fois par nœud, pas par sommet de triangle) ;
        // BRepGProp_Face lit la surface placée (Location de la face) : pas de trsf à appliquer
        let nn=null;
        if(nrm&&gV){
          try{
            if(t.HasUVNodes()){
              const bf=new occt.BRepGProp_Face_2(f,false),nb=t.NbNodes();nn=new Float64Array(nb*3+3);
              // V0.95.10 : face plane → normale constante, lue au premier nœud et recopiée (mêmes bits :
              // la dérivée d'un plan ne dépend pas du point) ; 684 faces de la plaque SIRAP-14-003
              const plan=occFacePlane(f);
              for(let k=1;k<=nb;k++){
                if(plan&&k>1){nn[k*3]=nn[3];nn[k*3+1]=nn[4];nn[k*3+2]=nn[5];continue;}
                const uv=t.UVNode(k);bf.Normal(uv.X(),uv.Y(),gP,gV);try{uv.delete();}catch(e){}
                const x=gV.X(),y=gV.Y(),z=gV.Z(),l=Math.hypot(x,y,z);
                if(l>1e-12){nn[k*3]=x/l;nn[k*3+1]=y/l;nn[k*3+2]=z/l;}else nn[k*3]=NaN;
              }
              try{bf.delete();}catch(e){}
            }
          }catch(e){nn=null;}
        }
        // Nœuds lus UNE fois par face et libérés : Node(), Transformed() et Triangle() rendent
        // des COPIES dans le tas du noyau ; non libérées (3 par triangle), un STEP de 18 Mo
        // (planches 1 à 32) menait le tas à son plafond de 2 Go → import impossible.
        const nb=t.NbNodes(),P=new Float64Array(nb*3+3);
        for(let k=1;k<=nb;k++){
          const p=t.Node(k);
          if(trsf){const q=p.Transformed(trsf);P[k*3]=q.X();P[k*3+1]=q.Y();P[k*3+2]=q.Z();try{q.delete();}catch(e){}}
          else{P[k*3]=p.X();P[k*3+1]=p.Y();P[k*3+2]=p.Z();}
          try{p.delete();}catch(e){}
        }
        for(let i=1;i<=nt;i++){
          const tr=t.Triangle(i);
          let idx=[tr.Value(1),tr.Value(2),tr.Value(3)];
          try{tr.delete();}catch(e){}
          if(rev)idx=[idx[0],idx[2],idx[1]];
          for(const k of idx){
            pos.push(P[k*3],P[k*3+1],P[k*3+2]);
            if(nrm){if(nn)nrm.push(nn[k*3],nn[k*3+1],nn[k*3+2]);else nrm.push(NaN,NaN,NaN);}
          }
        }
        try{if(trsf)trsf.delete();}catch(e){}
      }
    }catch(e){}
    occFree(h);occFree(f);
    try{loc.delete();}catch(e){}
    const triCount=pos.length/9-triStart;
    if(triCount>0)groups.push({f:faceOrd,start:triStart,count:triCount});
    faceOrd++;
    ex.Next();
  }
  try{ex.delete();}catch(e){}
  try{if(gP)gP.delete();if(gV)gV.delete();}catch(e){}
  return nrm?{pos,groups,nrm}:{pos,groups};
}
