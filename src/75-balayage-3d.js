/* ---------- balayage le long d'une esquisse 3D (V1.21.0) ----------
   Le chemin d'un balayage (75-balayage, f.pathId) peut être une esquisse à plat ou une esquisse 3D (54) : lignes, arcs et
   splines bout à bout dans l'espace, ou un cercle seul. Un contour 3D fermé peut aussi être une section de lissage (75-lissage). Ici : lecture du chemin 3D, son fil exact, le repère qui porte le
   profil, et ce qui relie l'esquisse 3D à la fonction (empreinte, rejeu, annulation). */
const swE3=id=>id?e3List().find(s=>s.id===id)||null:null;
const swPathSk=id=>doc.sketches.find(s=>s.id===id)||swE3(id);
const swE3Sig=s=>JSON.stringify([Object.keys(s.pts).sort().map(k=>[k,s.pts[k]]),s.lines.map(l=>[l.a,l.b,l.aux?1:0]),e3cEnts(s)]); // ce qui change le solide
const swPathSig=id=>{const k=doc.sketches.find(s=>s.id===id);if(k)return skSig(k);const s=swE3(id);return s?swE3Sig(s):'?';};
const swE3User=id=>(doc.features||[]).find(f=>f&&skUsedBy(f,id))||null; // balayage (chemin) ou lissage (section)
function swE3Utiles(d){ // esquisses 3D d'un document qui portent un balayage → [[id, empreinte]] ; null s'il n'y en a pas
  const L=(d.esq3d||[]).filter(s=>s&&((d.features||[]).some(f=>f&&skUsedBy(f,s.id))||skpE3Sert(s.id,d))); // ou qu'une esquisse à plat reprend (V1.28.0)
  return L.length?L.map(s=>[s.id,swE3Sig(s)]):null;
}
function swE3Suit(id){ // l'esquisse 3D id vient de changer : la pièce suit si elle porte un balayage
  // V1.35.1 : le suivi (e3sSuivre) ne tournait qu'au rejeu : sans balayage dessus, l'esquisse 3D accrochée à celle-ci restait en place
  // (pour de bon si on enregistrait avant). Il tourne dès qu'on la quitte ; la pièce se refait si une esquisse qui a suivi la porte.
  // Il fait partie de la retouche (docBaseSync) : relevé à part par le filet de l'annulation, le premier Ctrl+Z ne ramenait que l'esquisse qui a suivi.
  let net=false; // rien d'autre n'attend d'être relevé : le suivi (et la pièce refaite) peut rejoindre l'état de référence
  if(!swE3User(id)&&!skpE3Sert(id)){
    const u=JSON.stringify(swE3Utiles(doc));let suivi=false;
    try{docCheckpoint();net=docSnap()===docBase;}catch(e){} // ce qui attendait encore devient d'abord sa propre étape
    try{suivi=e3sSuivre();}catch(e){}
    if(!suivi)return false;
    if(u===JSON.stringify(swE3Utiles(doc))){if(net)try{docBaseSync();}catch(e){}c3Dirty();return false;}
  }
  markDirty();rebuild();if(net)try{docBaseSync();}catch(e){}return true;
}
function swE3Path(s,near){const c=e3cChaine(s,near?[near.x,near.y,near.z]:null);return c.err?c:Object.assign(c,{e3:s});}
function swE3Start(p){ // départ en monde, comme sweepStart3
  const q=p.chain[0],c=e3cCurve(p.e3,q.e),h=1e-6,a=c.at(q.inv?1:0),t=e3Unit(e3Sub(c.at(q.inv?1-h:h),a));return {S:{x:a[0],y:a[1],z:a[2]},T:{x:t[0],y:t[1],z:t[2]}};
}
function swE3Fil(p,bins,cotes){ // fil exact, dans le sens du parcours ; cotes : reçoit ses côtés, pour le nom des faces (lissage)
  const s=p.e3,push=x=>occBinPush(bins,x),P=a=>push(new occt.gp_Pnt_3(a[0],a[1],a[2])),mw=push(new occt.BRepBuilderAPI_MakeWire_1());
  const courbe=c=>push(new occt.BRepBuilderAPI_MakeEdge_24(push(new occt.Handle_Geom_Curve_2(c))));
  p.chain.forEach(({e,inv})=>{
    const b=e3cEnds(e),A=b.length?s.pts[b[inv?1:0]]:null,B=b.length?s.pts[b[inv?0:1]]:null;let me;
    if(e.t==null)me=push(new occt.BRepBuilderAPI_MakeEdge_3(P(A),P(B)));
    else if(e.t==='circle'){const n=e3cNor(e,s.pts),u=e3Unit(e3Sub(s.pts[e.a],s.pts[e.c])),D=v=>push(new occt.gp_Dir_4(v[0],v[1],v[2]));
      me=push(new occt.BRepBuilderAPI_MakeEdge_8(push(new occt.gp_Circ_2(push(new occt.gp_Ax2_2(P(s.pts[e.c]),D(n),D(u))),e3cRay(e,s.pts)))));}
    else if(e.t==='arc'){const g=push(new occt.GC_MakeArcOfCircle_4(P(A),P(s.pts[e.m]),P(B)));if(!g.IsDone())throw new Error('arc du chemin impossible');me=courbe(g.Value().get());}
    else{ // spline : bornée (une courbe fermée l'est aussi, à son départ), parcourue dans le sens du chemin
      const f=e3cFit(s,e),g=e3cSousSpline(s,e,0,1);let pl=g.P,U=g.U;const p0=g.p||f.p;
      if(e.closed)pl[pl.length-1]=pl[0].slice();else{pl[0]=s.pts[b[0]];pl[pl.length-1]=s.pts[b[1]];}
      if(inv){const a=U[0],z=U[U.length-1];pl=pl.slice().reverse();U=U.slice().reverse().map(v=>a+z-v);}
      const T=push(new occt.TColgp_Array1OfPnt_2(1,pl.length));pl.forEach((q,i)=>T.SetValue(i+1,P(q)));
      const km=skBsKnotMults(U),kn=push(new occt.TColStd_Array1OfReal_2(1,km.k.length)),mu=push(new occt.TColStd_Array1OfInteger_2(1,km.k.length));
      km.k.forEach((v,i)=>{kn.SetValue(i+1,v);mu.SetValue(i+1,km.m[i]);});me=courbe(new occt.Geom_BSplineCurve_1(T,kn,mu,p0,false));}
    me.Build();if(!me.IsDone())throw new Error('trait du chemin impossible');
    mw.Add_1(push(me.Edge()));if(cotes)cotes.push({e:push(mw.Edge()),id:e.id});if(!mw.IsDone())throw new Error('deux traits ne se touchent pas');
  });
  return push(mw.Wire());
}
function swE3Repere(p){ // ce qui porte le profil → {n} normale d'un chemin plan ; {discret} courbe gauche ; {} lignes et arcs
  const L=e3cChainePoly(p.e3,p),O=L[0];let n=null,m=1e-6;
  L.forEach(a=>L.forEach((b,j)=>{if(j%3)return;const x=e3Cross(e3Sub(a,O),e3Sub(b,O)),l=e3Len(x);if(l>m){m=l;n=x;}}));
  const spl=p.chain.some(q=>q.e.t==='spline');if(!spl)return {};
  if(!n)return {}; // tout droit
  n=e3Unit(n);return L.every(a=>Math.abs(e3Dot(e3Sub(a,O),n))<1e-4)?{n}:{discret:true};
}
function swE3Clone(s,i,cfg,reuse,skMap){ // répétition : le chemin 3D suit la copie ; jamais montré ni proposé (rep), id gardé d'une régénération à l'autre
  if(!reuse&&skMap[s.id])return skMap[s.id];
  const c=JSON.parse(JSON.stringify(s));c.id=reuse?reuse.id:uid('e3');c.name=s.name+' (rép '+i+')';c.rep=true;c.visible=false;c.rels=[];c.dims=[];delete c.reps;c.lines.concat(c.ents||[]).forEach(e=>{delete e.rep;delete e.rs;delete e.rk;}); // chemin figé, recopié d'un bloc
  c.lines.forEach(l=>{delete l.ax;});e3cEnts(c).forEach(e=>{delete e.nx;});
  Object.keys(c.pts).forEach(k=>{c.pts[k]=repTransformPoint(s.pts[k],i,cfg).map(v=>+v.toFixed(6));});
  if(reuse){Object.keys(reuse).forEach(k=>delete reuse[k]);Object.assign(reuse,c);}else doc.esq3d=e3List().concat([c]);
  skMap[s.id]=c.id;return c.id;
}
function swE3Menage(){ // copies de chemins 3D dont la fonction n'est plus là
  if(!e3List().some(s=>s.rep&&!swE3User(s.id)))return;doc.esq3d=doc.esq3d.filter(s=>!s.rep||swE3User(s.id));if(!doc.esq3d.length)delete doc.esq3d;
}
const e3Vues=()=>e3List().filter(s=>!s.rep); // celles de l'utilisateur
