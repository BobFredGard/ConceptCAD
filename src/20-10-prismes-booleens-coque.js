/* ----- congés 3D (arêtes verticales) : sélection en 3D, insertion paramétrique dans l'esquisse ----- */
function chainNodesOf(chain){
  const nodes=[chain[0].from];
  chain.forEach(st=>{const ed=st.ed;nodes.push(ed.a===st.from?ed.b:ed.a);});
  return nodes;
}
function pip(pt,ring){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const xi=ring[i][0],yi=ring[i][1],xj=ring[j][0],yj=ring[j][1];
    if(((yi>pt[1])!==(yj>pt[1]))&&(pt[0]<(xj-xi)*(pt[1]-yi)/(yj-yi)+xi))inside=!inside;
  }
  return inside;
}
let filSeq=1;
function insertSketchFillet(data,fx,fy,r,fxPid){
  // fxPid (id de point d'esquisse) = nommage persistant : le coin suit les éditions.
  // Sans pid (anciens projets), repli sur la proximité 0.5 mm.
  const tr=skLoopTrace(data);
  for(const L of tr.loops){
    const ch=L.chain,nodes=chainNodesOf(ch),m=nodes.length-1;
    if(m<2)continue;
    for(let i=0;i<m;i++){
      const pid=nodes[i],V=data.points[pid];
      if(!V)continue;
      if(fxPid){if(pid!==fxPid)continue;}
      else if(Math.hypot(V.x-fx,V.y-fy)>0.5)continue;
      const pPrev=nodes[(i-1+m)%m],pNext=nodes[(i+1)%m];
      const eIn=ch[(i-1+m)%m].ed,eOut=ch[i].ed;
      if(eIn.kind!=='line'||eOut.kind!=='line')return{ok:false,warn:'coin sur arc : ignoré'};
      const A=data.points[pPrev],B=data.points[pNext];
      // Même math que l'outil interactif (filletCornerGeom, 50) : un seul calcul de coin.
      const g=filletCornerGeom(A,V,B,r);
      if(!g.ok)return{ok:false,warn:g.warn};
      const rEff=g.rEff;
      const T1x=g.T1.x,T1y=g.T1.y,T2x=g.T2.x,T2y=g.T2.y;
      const C1=[g.C1.x,g.C1.y],C2=[g.C2.x,g.C2.y];
      const rings=tr.loops.map(c2=>chainNodesOf(c2.chain).slice(0,-1).map(p=>{const q=data.points[p];return[q.x,q.y];}));
      const in1=rings.reduce((s,rg)=>s+(pip(C1,rg)?1:0),0)%2===1;
      const in2=rings.reduce((s,rg)=>s+(pip(C2,rg)?1:0),0)%2===1;
      const C=in1?C1:(in2?C2:null);
      if(!C)return{ok:false,warn:'côté matière indéterminé'};
      const idT1='fc'+(filSeq++)+'a',idT2='fc'+(filSeq++)+'b',idC='fc'+(filSeq++)+'c',idA='fc'+(filSeq++)+'e';
      data.points[idT1]={x:T1x,y:T1y};data.points[idT2]={x:T2x,y:T2y};data.points[idC]={x:C[0],y:C[1]};
      const entIn=eIn.e,entOut=eOut.e;
      if(entIn.p1===pid)entIn.p1=idT1;else entIn.p2=idT1;
      if(entOut.p1===pid)entOut.p1=idT2;else entOut.p2=idT2;
      // arcAngles() renvoie toujours le CCW pa→pb : on ordonne pa/pb pour que
      // cet intervalle soit le petit arc (<180°, celui qui fait face au coin).
      // Sinon, selon le sens de la boucle (CW/CCW), on obtenait le grand arc
      // complémentaire (270° au lieu de 90°) : le « filet à l'envers ».
      let pa=idT1,pb=idT2;
      {
        const b1=Math.atan2(T1y-C[1],T1x-C[0]),b2=Math.atan2(T2y-C[1],T2x-C[0]);
        let d=(b2-b1)%(Math.PI*2);if(d<=0)d+=Math.PI*2;
        if(d>Math.PI){pa=idT2;pb=idT1;}
      }
      data.entities.push({id:idA,t:'arc',pc:idC,pa,pb,r:rEff});
      return{ok:true,rApplied:rEff};
    }
  }
  return{ok:false,warn:'arête introuvable (esquisse modifiée ?)'};
}
 function applyFilletsToSketch(sk,fils){
   const clone={points:JSON.parse(JSON.stringify(sk.points||{})),entities:JSON.parse(JSON.stringify(sk.entities||[])),
     plane:sk.plane,origin:sk.origin?[sk.origin[0],sk.origin[1],sk.origin[2]]:[0,0,0],
     axU:sk.axU&&sk.axU.slice(),axV:sk.axV&&sk.axV.slice(),axN:sk.axN&&sk.axN.slice()};
   const warnings=[],done=[];
   for(const f of fils){
     if(!(f.radius>0)){warnings.push('Congé : rayon invalide, ignoré.');continue;}
     for(const c of (f.corners||[])){
       // Rebranchement : ancien projet sans pid, ou pid orphelin (point GC) →
       // rattache le coin au point d'esquisse le plus proche (suit les cotes ensuite).
       if(!c.pid||!sk.points[c.pid]){
         let best=null,bd=1e9;
         Object.keys(sk.points||{}).forEach(pid=>{const p=sk.points[pid];if(!p)return;
           const d=Math.hypot(p.x-c.x,p.y-c.y);if(d<bd){bd=d;best=pid;}});
         if(best)c.pid=best;
       }
       if(c.pid&&done.some(a=>a.pid===c.pid))continue;
       if(!c.pid&&done.some(a=>Math.hypot(a.x-c.x,a.y-c.y)<0.5))continue;
       const res=insertSketchFillet(clone,c.x,c.y,f.radius,c.pid);
       if(res.ok){
         done.push({x:c.x,y:c.y,pid:c.pid,rApplied:res.rApplied||f.radius});
         if(res.rApplied&&res.rApplied<f.radius-1e-6)warnings.push('Congé R'+f.radius+' → R'+res.rApplied.toFixed(2)+' en ('+c.x+', '+c.y+') : rayon plafonné (coin presque tangent)');
       } else warnings.push('Congé R'+f.radius+' en ('+c.x+', '+c.y+') : '+res.warn);
     }
   }
   return{sk:clone,warnings,applied:done.length,radii:done};
 }
/* ================= noyau exact OCCT : prismes BRep + booléens + tessellation =================
   Validé par exécution : MakeEdge_3/ gp_Circ_2+MakeEdge_10 / MakeWire_1 / MakeFace_15 /
   MakePrism_1 / Fuse_3 / Cut_3 / MakeFillet+Add_2 / IncrementalMesh_2 / Triangulation. */
function occHas(){return occtReady&&occt;}
// PILE DU NOYAU : une erreur C++ qui remonte jusqu'à JavaScript ne redescend pas le pointeur de pile
// du noyau, seul un rattrapage côté C++ le fait. La pile (8 Mo) s'use donc d'autant à chaque erreur
// rattrapée ici, puis déborde sur les données du noyau, sans message : plus aucun solide, jusqu'au
// rechargement. Mesuré sur Barquette : 80 Ko perdus par modification, solide perdu à la 107e.
// Remise au plus haut déjà vu (la pile descend) avant un calcul : aucun appel au noyau n'est alors
// en cours, le noyau n'appelant jamais le code de l'application.
function occPileRemettre(){
  try{
    const sp=occt.stackSave();
    if(!(occt._pileHaut>=sp))occt._pileHaut=sp;
    else if(sp<occt._pileHaut)occt.stackRestore(occt._pileHaut);
  }catch(e){}
}
function occBinPush(bin,h){if(h)bin.push(h);return h;}
function occDispose(list){(list||[]).forEach(h=>{try{h.delete();}catch(e){}});}
// V0.64.3 : le noyau rend une COPIE à chaque appel qui rend un objet (Current, FindKey, Corner…, Direction…), à
// libérer une par une : rien ne le fait à notre place. Une copie de forme oubliée garde aussi en vie la géométrie
// et le maillage qu'elle désigne, même une fois le solide supprimé. Vérifié par test_fuite_noyau.
function occFree(h){try{if(h&&h.delete)h.delete();}catch(e){}}
function occCastLibre(c,cast){try{return cast(c);}finally{occFree(c);}} // transtypage : la source part, le résultat reste
function occFaceCur(x){return occCastLibre(x.Current(),c=>occt.TopoDS.Face_1(c));}
function occEdgeCur(x){return occCastLibre(x.Current(),c=>occt.TopoDS.Edge_1(c));}
function occSolidCur(x){return occCastLibre(x.Current(),c=>occt.TopoDS.Solid_1(c));}
function occShellCur(x){return occCastLibre(x.Current(),c=>occt.TopoDS.Shell_1(c));}
function occXyz(p){try{return[p.X(),p.Y(),p.Z()];}finally{occFree(p);}} // lit un point / une direction, puis le libère
function occAvec(h,fn){try{return fn(h);}finally{occFree(h);}} // prête h à fn le temps de l'appel
// Append rend une COPIE de la forme ajoutée. Oubliée, elle garde en vie tout le solide, sa géométrie et son
// maillage : Barquette perdait ainsi 0,45 Mo par modification. Toujours ajouter à une liste par cette aide.
function occAjoute(liste,s){occFree(liste.Append_1(s));}
function occClassifier(shape){
  // Point dedans / dehors RAPIDE (V0.44.1) : même usage que BRepClass3d_SolidClassifier_2
  // (Perform(p,tol), State(), delete()). Sous OCCT 8 le classifieur coûte ~22 ms par point sur un
  // corps fileté (hélices), contre ~0,5 ms pour une parité de rayon (IntCurvesFace) — même verdict
  // mesuré. Deux rayons obliques : s'ils ne sont pas d'accord (rayon qui frôle une arête), ou si le
  // point est sur une face, le vrai classifieur tranche.
  let I=null,cl=null,st=null;
  const D=[[0.5773,0.5774,0.5773],[-0.2673,0.5345,0.8018]];
  const slow=(p,tol)=>{if(!cl)cl=new occt.BRepClass3d_SolidClassifier_2(shape);cl.Perform(p,tol);return cl.State();};
  const ray=(p,d,tol)=>{
    const dd=new occt.gp_Dir_4(d[0],d[1],d[2]),L=new occt.gp_Lin_3(p,dd);
    try{
      I.Perform_1(L,-tol,1e7);if(!I.IsDone())return -1;
      let c=0;for(let k=1;k<=I.NbPnt();k++){const w=I.WParameter(k);if(w<=tol)return -1;c++;}
      return c&1;
    }finally{try{L.delete();}catch(e){}try{dd.delete();}catch(e){}}
  };
  return{
    Perform(p,tol){
      const t=Math.max(+tol||0,1e-7);
      try{
        if(!I){I=new occt.IntCurvesFace_ShapeIntersector();I.Load(shape,1e-6);}
        const a=ray(p,D[0],t),b=a<0?-1:ray(p,D[1],t);
        if(a>=0&&a===b){st=a?occt.TopAbs_State.TopAbs_IN:occt.TopAbs_State.TopAbs_OUT;return;}
      }catch(e){}
      st=slow(p,tol);
    },
    State(){return st;},
    delete(){try{if(I)I.delete();}catch(e){}try{if(cl)cl.delete();}catch(e){}I=cl=null;}
  };
}
function occW(sk,x,y){ // sketch 2D -> monde
  const{u,v,n,o}=sketchBasis(sk);
  return[o.x+u.x*x+v.x*y,o.y+u.y*x+v.y*y,o.z+u.z*x+v.z*y];
}
function occWireFromChain(sk,tr,chain,bin,z0,cotes){
  // cotes (facultatif, noms uniques) : reçoit {e:arête du contour,id:entité d'esquisse}
  // Construit un TopoDS_Wire fermé en coords monde depuis une chaîne skLoopTrace.
  // Sens préservé (arcs CW via .Reversed()). Jette une Error en cas d'échec.
  // z0 = décalage du plan de construction le long de n (prisme décalé : plage [lo,hi]).
  const TAU=Math.PI*2,norm=t=>((t%TAU)+TAU)%TAU;
  const{u,v,n}=sketchBasis(sk);
  // Repère droit ou MIRROIR (gaucher) ? Une esquisse miroir (symétrie) garde les mêmes
  // coords 2D mais son repère est gaucher : axU×axV opposé à +n. Le sens trigo 2D y
  // tourne alors à l'envers autour de +n — il faut en tenir compte pour les arcs.
  let gaucher=false;
  try{
    const cx=u.y*v.z-u.z*v.y,cy=u.z*v.x-u.x*v.z,cz=u.x*v.y-u.y*v.x;
    gaucher=(cx*n.x+cy*n.y+cz*n.z)<0;
  }catch(e){}
  const dz=z0||0;
  const OP=w=>dz?[w[0]+n.x*dz,w[1]+n.y*dz,w[2]+n.z*dz]:w;
  const dir=occBinPush(bin,new occt.gp_Dir_4(n.x,n.y,n.z));
  const PW=(x,y)=>{const w=OP(occW(sk,x,y));return occBinPush(bin,new occt.gp_Pnt_3(w[0],w[1],w[2]));};
  const nodes=chainNodesOf(chain);
  const ferme=nodes.length>2&&nodes[0]===nodes[nodes.length-1];
  const projOnCirc=(Cw,r,a)=>{const w=OP(occW(sk,Cw.x+r*Math.cos(a),Cw.y+r*Math.sin(a)));return occBinPush(bin,new occt.gp_Pnt_3(w[0],w[1],w[2]));};
  // V0.99.95 : sommet pid tel que l'arc de l'étape k le pose (projeté sur son cercle, comme plus bas) ;
  // null si l'étape n'est pas un arc ouvert. Indices bouclés seulement sur un contour fermé.
  const surArc=(k,pid)=>{
    if(k<0||k>=chain.length){if(!ferme)return null;k=(k+chain.length)%chain.length;}
    const ed=chain[k].ed;if(!ed||ed.kind==='line'||ed.kind==='spline')return null;
    const a=ed.e,Cc=a&&tr.pts[a.pc],P=tr.pts[pid];if(!Cc||!P||!(a.r>0))return null;
    const an=arcAngles(sk,a);if(!an||Math.abs(an.a2-an.a1-TAU)<1e-6)return null;
    const t=Math.atan2(P.y-Cc.y,P.x-Cc.x);
    return projOnCirc(Cc,a.r,t);
  };
  // colle = false : construction d'origine. true : les bouts d'une ligne voisine d'un arc sont posés
  // EXACTEMENT sur le bout de l'arc. Sans cela, une esquisse dont l'arc n'a pas tout à fait le rayon de
  // ses extrémités (arc R accroché à un cercle projeté de rayon R − 3e-7) laissait un écart à peine
  // au-dessus de la tolérance du noyau (1e-7) : MakeWire écartait l'arc SANS ERREUR, le contour restait
  // ouvert, et l'extrusion donnait un solide faux qui effaçait la pièce entière.
  // colle = 'points' (V1.7.59, Fred, 12/12 : oblong circulaire qui ne s'extrudait pas) : chaque arc passe EXACTEMENT
  // par les points de l'esquisse (arc par trois points : départ, milieu sur son cercle, arrivée). Deux arcs bout à bout
  // dont les contraintes se contredisent de quelques dix-millièmes (arcs tangents sur des projections) posaient chacun
  // le point commun sur son propre cercle : écart bien au-dessus de la tolérance du noyau, contour refusé.
  const bati=colle=>{
  const mkW=occBinPush(bin,new occt.BRepBuilderAPI_MakeWire_1());
  let rates=0; // arêtes que MakeWire n'a pas pu raccrocher (Add sans erreur levée)
  // MakeWire recopie l'arête pour partager les sommets : on retient celle du contour
  const noteCote=ed=>{if(cotes&&ed&&ed.e&&ed.e.id!=null)cotes.push({e:occBinPush(bin,mkW.Edge()),id:ed.e.id});};
  const ajoute=(e,ed)=>{mkW.Add_1(e);if(!mkW.IsDone())rates++;noteCote(ed);};
  for(let i=0;i<nodes.length-1;i++){
    const st=chain[i],ed=st.ed;
    const toId=(ed.a===st.from)?ed.b:ed.a;
    if(ed.kind==='line'){
      const A=tr.pts[st.from],B=tr.pts[toId];
      if(!A||!B)throw new Error('ligne incomplète');
      const pa=(colle===true&&surArc(i-1,st.from))||PW(A.x,A.y),pb=(colle===true&&surArc(i+1,toId))||PW(B.x,B.y);
      const me=occBinPush(bin,new occt.BRepBuilderAPI_MakeEdge_3(pa,pb));
      me.Build();if(!me.IsDone())throw new Error('arête ligne impossible');
      ajoute(occBinPush(bin,me.Edge()),ed);
    }else if(ed.kind==='spline'){
      // 2026-10-29 : spline d'esquisse = B-spline EXACTE (mêmes pôles et nœuds que le dessin 2D, 50-esquisse-6),
      // pôles posés dans le plan par la même application affine que les lignes : bouts identiques aux voisines
      const bs=ed.bs;if(!bs||!bs.P||bs.P.length<(bs.p||SK_SPL_DEG)+1)throw new Error('spline invalide');
      const poles=occBinPush(bin,new occt.TColgp_Array1OfPnt_2(1,bs.P.length));
      bs.P.forEach((q,i)=>poles.SetValue(i+1,PW(q[0],q[1])));
      const km=skBsKnotMults(bs.U);
      const kn=occBinPush(bin,new occt.TColStd_Array1OfReal_2(1,km.k.length)),mu=occBinPush(bin,new occt.TColStd_Array1OfInteger_2(1,km.k.length));
      km.k.forEach((v,i)=>{kn.SetValue(i+1,v);mu.SetValue(i+1,km.m[i]);});
      const h=occBinPush(bin,new occt.Handle_Geom_Curve_2(new occt.Geom_BSplineCurve_1(poles,kn,mu,bs.p||SK_SPL_DEG,false))); // la poignée possède la courbe
      const me=occBinPush(bin,new occt.BRepBuilderAPI_MakeEdge_24(h));
      me.Build();if(!me.IsDone())throw new Error('arête spline impossible');
      let e=occBinPush(bin,me.Edge());if(ed.a!==st.from)e=occBinPush(bin,occCastLibre(e.Reversed(),c=>occt.TopoDS.Edge_1(c)));
      ajoute(e,ed);
    }else{
      const a=ed.e,Cc=tr.pts[a.pc];
      const an=arcAngles(sk,a);if(!an||!Cc)throw new Error('arc invalide');
      const Cw=OP(occW(sk,Cc.x,Cc.y));
      // Sens du cercle : en repère gaucher (esquisse miroir), le trigo 2D tourne à
      // l'envers autour de +n. Construire le cercle autour de +n y faisait passer les
      // arcs du mauvais côté (constaté : slot miroir amputé de ses extrémités R4 —
      // outil large de 52 au lieu de 60). On oriente donc le cercle selon le repère.
      const dirC=gaucher?occBinPush(bin,new occt.gp_Dir_4(-n.x,-n.y,-n.z)):dir;
      const ax=occBinPush(bin,new occt.gp_Ax2_3(occBinPush(bin,new occt.gp_Pnt_3(Cw[0],Cw[1],Cw[2])),dirC));
      const circ=occBinPush(bin,new occt.gp_Circ_2(ax,a.r));
      const Pf=tr.pts[st.from],Pt=tr.pts[toId];
      const aF=Math.atan2(Pf.y-Cc.y,Pf.x-Cc.x),aT=Math.atan2(Pt.y-Cc.y,Pt.x-Cc.x);
      const dEnt=an.a2-an.a1;
      if(Math.abs(dEnt-TAU)<1e-6){
        // V0.11.5 : cercle complet = UNE arête fermée (et non 2 moitiés) → le prisme a UN
        // cylindre, sans arête de jonction ; sa projection en esquisse est un seul cercle.
        const m1=occBinPush(bin,new occt.BRepBuilderAPI_MakeEdge_8(circ));m1.Build();
        if(!m1.IsDone())throw new Error('cercle complet impossible');
        ajoute(m1.Edge(),ed);
        continue;
      }
      // Sens réel : le départ coïncide-t-il avec a1 (sens CCW de l'entité) ou a2 (retour CW) ?
      // (Comparer des distances seules est ambigu pour les demi-cercles : π dans les 2 sens.)
      const dA1=Math.min(norm(aF-an.a1),TAU-norm(aF-an.a1));
      const dA2=Math.min(norm(aF-(an.a2-TAU)),TAU-norm(aF-(an.a2-TAU)));
      let ccw=dA1<=dA2;
      if(colle==='points'){
        const dl=ccw?norm(aT-aF):-norm(aF-aT),am=aF+dl/2;
        if(!(Math.abs(dl)>1e-9))throw new Error('arc aplati');
        const arc=occBinPush(bin,new occt.GC_MakeArcOfCircle_4(PW(Pf.x,Pf.y),projOnCirc(Cc,a.r,am),PW(Pt.x,Pt.y)));
        if(!arc.IsDone())throw new Error('arête arc impossible');
        const me=occBinPush(bin,new occt.BRepBuilderAPI_MakeEdge_24(occBinPush(bin,new occt.Handle_Geom_Curve_2(arc.Value().get()))));
        me.Build();if(!me.IsDone())throw new Error('arête arc impossible');
        ajoute(occBinPush(bin,me.Edge()),ed);continue;
      }
      let P1,P2,rev=false;
      if(ccw){P1=projOnCirc(Cc,a.r,aF);P2=projOnCirc(Cc,a.r,aT);}
      else{P1=projOnCirc(Cc,a.r,aT);P2=projOnCirc(Cc,a.r,aF);rev=true;}
      const me=occBinPush(bin,new occt.BRepBuilderAPI_MakeEdge_10(circ,P1,P2));
      me.Build();if(!me.IsDone())throw new Error('arête arc impossible');
      // Note : .Reversed() rend un TopoDS_Shape -> recast obligatoire en TopoDS_Edge.
      let e=occBinPush(bin,me.Edge());if(rev)e=occBinPush(bin,occCastLibre(e.Reversed(),c=>occt.TopoDS.Edge_1(c)));
      ajoute(e,ed);
    }
  }
  mkW.Build();if(!mkW.IsDone())throw new Error('contour non fermé (wire)');
  const w=mkW.Wire();
  // le dernier trait peut se raccrocher par un seul bout : le contour reste ouvert au point de départ
  if(ferme&&!rates)try{if(!occt.BRep_Tool.IsClosed(w))rates++;}catch(e){}
  return{w,rates};
  };
  const c0=cotes?cotes.length:0;
  let r0=null,e0=null;
  try{r0=bati(false);}catch(e){e0=e;} // dernier trait écarté : MakeWire refuse tout le contour
  if(r0&&!r0.rates)return r0.w;
  // Un trait écarté : nouvel essai, lignes collées aux arcs. Gardé seulement s'il raccroche TOUT ;
  // sinon contour d'origine (comportement inchangé : même contour, ou même erreur) et ses noms.
  const noms0=cotes?cotes.splice(c0):[];
  try{
    const r1=bati(true);
    if(!r1.rates){if(r0)occFree(r0.w);return r1.w;}
    occFree(r1.w);
  }catch(e){}
  if(cotes)cotes.length=c0;
  try{
    const r2=bati('points');
    if(!r2.rates){if(r0)occFree(r0.w);return r2.w;}
    occFree(r2.w);
  }catch(e){}
  if(cotes){cotes.length=c0;cotes.push(...noms0);}
  if(e0)throw e0;
  return r0.w;
}
function occPrismOfChain(sk,tr,chain,distance,area,z0){
  // Face plane au plan z0 (contour CCW autour de +n) puis prisme de longueur distance
  // vers +n : distance>0 toujours (la plage [lo,hi] est gérée par z0=lo, longueur hi-lo).
  const bin=[];
  try{
    const cotes=[];
    let w=occWireFromChain(sk,tr,chain,bin,z0,cotes);
    if(area<0){const w0=w;w=occCastLibre(w0.Reversed(),c=>occt.TopoDS.Wire_1(c));occFree(w0);}
    const fm=occBinPush(bin,new occt.BRepBuilderAPI_MakeFace_15(w,true));
    fm.Build();if(!fm.IsDone())throw new Error('face impossible');
    const{u,v,n}=sketchBasis(sk);
    const vec=occBinPush(bin,new occt.gp_Vec_4(n.x*distance,n.y*distance,n.z*distance));
    const pr=occBinPush(bin,new occt.BRepPrimAPI_MakePrism_1(occBinPush(bin,fm.Face()),vec,false,true));
    pr.Build();if(!pr.IsDone())throw new Error('prisme impossible');
    const s=pr.Shape();
    nomsPrismeFaces(pr,s,cotes);
    try{w.delete();}catch(e){}
    return{shape:s,bin};
  }catch(err){occDispose(bin);throw err;}
}
function extrudeSpan(f){
  // Plage [lo,hi] le long de la normale d'esquisse (0 = plan). f.mid = symétrique/miroir
  // (distance = course TOTALE, prisme de -|d|/2 à +|d|/2) ; sinon distance signée classique.
  // far = sens de la flèche d'extrusion (1 = +n). Toute la géométrie (prismes, rims,
  // plans d'ancrage, hôtes de faces) passe par cette fonction.
  // A travers tout : l'outil ne couvre QUE l'étendue réelle du solide projetée sur l'axe
  // (pas tout l'espace) — repli sur une grande course si aucun solide n'est encore résolu.
  const THROUGH=1e4;
  // (même miroir f.flip que ci-dessous — factorisé pour ne pas diverger)
  const flipSp=(r,unres)=>{
    let sp={lo:r.lo,hi:r.hi,far:1};
    if(unres)sp.unres=true;
    if(f&&f.flip)sp={lo:-sp.hi,hi:-sp.lo,far:-sp.far,unres:sp.unres};
    return sp;
  };
  if(f&&f.through){
    let r=null;
    if(f.sketchId){
      const sk=doc.sketches.find(s=>s.id===f.sketchId);
      if(sk){try{const B=sketchBasis(sk);r=throughPartRange(B);}catch(e){}}
    }
    if(r)return flipSp(r);
    const h=THROUGH/2;
    // unres : aucun solide disponible pour mesurer l'étendue réelle — les appelants qui
    // ANCRENT une géométrie (hôtes de faces) doivent alors NE PAS bouger (sinon l'origine
    // part à ±5000mm et le rejeu suivant la « répare » → rejeu imbriqué inutile).
    return flipSp({lo:-h,hi:h},true);
  }
  const raw=(f&&f.distance!==undefined&&f.distance!==null&&isFinite(+f.distance))?+f.distance:10;
  let sp;
  if(f&&f.mid){const h=Math.abs(raw)/2;sp={lo:-h,hi:h,far:raw<0?-1:1};}
  else sp={lo:Math.min(0,raw),hi:Math.max(0,raw),far:raw<0?-1:1};
  // Inversion du sens (f.flip) : miroir géométrique pur de la course par rapport au plan
  // d'esquisse — l'opération (Plot = ajout, Poche = retrait) est INCHANGÉE, seul le côté
  // change. Tout passe par ici (prismes, rims, ancrages, hôtes), donc tout suit ensemble.
  if(f&&f.flip)sp={lo:-sp.hi,hi:-sp.lo,far:-sp.far};
  return sp;
}
let lastSolidBodies=[];
// Solide déjà reconstruit dans le rejeu EN COURS (voie exacte) : c'est la seule référence
// fide��le. Avant, l'étendue était mesurée sur les corps AFFICHÉS, c'est-à-dire ceux de
// l'ÉDITION PRÉCÉDENTE : après avoir changé la hauteur d'une base, l'outil d'une découpe
// « à travers tout » se retrouvait hors du solide et la découpe disparaissait (il fallait
// alors un « Hard » pour revenir — le réservoir vidé et le repli s activait).
let occThroughBase=null;
function occSpanFromShape(shape,B){
  // Boîte englobante du solide exact projetée sur l'axe de l'esquisse.
  if(!shape||!B)return null;
  try{
    const box=new occt.Bnd_Box_1();
    let a,b;
    try{occt.BRepBndLib.Add(shape,box,true);a=occXyz(box.CornerMin());b=occXyz(box.CornerMax());}finally{occFree(box);}
    // Les 8 coins : deux coins opposés ne suffisent que si l'axe penche vers (+,+,+). Barquette,
    // Ø30 incliné à 20° au coin de la pièce : les copies de la symétrie double (axe (−,+,+)…)
    // recevaient un outil trop court, qui enlevait 0 à 1923 mm³ au lieu de 7475.
    const xs=[a[0],b[0]],ys=[a[1],b[1]],zs=[a[2],b[2]];
    let mn=Infinity,mx=-Infinity;
    for(const x of xs)for(const y of ys)for(const z of zs){
      const d=(x-B.o.x)*B.n.x+(y-B.o.y)*B.n.y+(z-B.o.z)*B.n.z;
      if(d<mn)mn=d;if(d>mx)mx=d;
    }
    if(!(mx>mn&&isFinite(mn)&&isFinite(mx)))return null;
    const m=Math.max(1,(mx-mn)*0.01);
    return{lo:mn-m,hi:mx+m};
  }catch(e){return null;}
}
function throughPartRange(B){
  // Projection de la pièce sur l'axe de l'esquisse : le prisme « à travers tout » s'arrête
  // aux limites réelles du solide (+marge), il ne traverse plus tout l'espace disponible.
  // Corps affichés courants, puis corps du dernier rebuild réussi (les anciens meshes ne
  // sont libérés qu'après le commit du nouveau — leur lecture reste sûre pendant la
  // construction de la géométrie où bodies vient d'être vidé).
  if(!B)return null;
  // 1) le solide du rejeu en cours (fideèle, sans historique)
  const live=occSpanFromShape(occThroughBase,B);
  if(live)return live;
  // 2) repli : les corps affichés (repli du moteur maillage, sans BRep disponible)
  const pool=bodies&&bodies.length?bodies:lastSolidBodies;
  let mn=Infinity,mx=-Infinity;
  for(const b of pool){
    if(b.ghost||!b.mesh||!b.mesh.geometry)continue;
    const pos=b.mesh.geometry.attributes&&b.mesh.geometry.attributes.position;
    if(!pos||pos.count<3)continue;
    try{b.mesh.updateMatrixWorld();}catch(e){}
    const m=b.mesh.matrixWorld,e=m&&m.elements||null;
    for(let i=0;i<pos.count;i++){
      const vx=pos.getX(i),vy=pos.getY(i),vz=pos.getZ(i);
      let wx=vx,wy=vy,wz=vz;
      if(e){
        wx=e[12]+e[0]*vx+e[4]*vy+e[8]*vz;
        wy=e[13]+e[1]*vx+e[5]*vy+e[9]*vz;
        wz=e[14]+e[2]*vx+e[6]*vy+e[10]*vz;
      }
      const d=(wx-B.o.x)*B.n.x+(wy-B.o.y)*B.n.y+(wz-B.o.z)*B.n.z;
      if(d<mn)mn=d;if(d>mx)mx=d;
    }
  }
  if(!(mx>mn&&isFinite(mn)&&isFinite(mx)))return null;
  const m=Math.max(1,(mx-mn)*0.01);
  return{lo:mn-m,hi:mx+m};
}
function occSpanPrism(sk,tr,chain,sp,area){
  // Prisme UNIQUE sur la plage {lo,hi} : face construite au plan décalé z0=lo le long de n,
  // puis un seul prisme de longueur hi-lo vers +n. Pas de fusion de deux prismes → aucune
  // couture coplanaire au plan médian : en Extrusion Miroir chaque face verticale reste
  // UNE face (comme en un seul côté), et le trou/découpe en plage couvrante aussi.
  const len=sp.hi-sp.lo;
  if(!(len>1e-9))throw new Error('prisme vide (course nulle)');
  return occPrismOfChain(sk,tr,chain,len,area,sp.lo);
}
// Ces constructeurs à deux solides calculent déjà le booléen : un Build() de plus le refait en entier.
function occFuse(a,b){
  const f=new occt.BRepAlgoAPI_Fuse_3(a,b);
  const ok=f.IsDone();const s=ok?f.Shape():null;
  if(s)nomsTransmet([a,b],f,s);
  try{f.delete();}catch(e){}
  if(!ok||!s)throw new Error('fusion impossible');
  return occBoolVerifie('fuse',a,b,s);
}
/* V1.7.24 : opération booléenne au résultat IMPOSSIBLE, refaite avec une petite tolérance (fuzzy).
   Fred (08/12, Carter Droit) : l'extrusion de l'Esquisse 1 « n'arrive pas à se soustraire », ni
   Combiner/Soustraire. L'outil s'arrête pile sur une face du carter importé (STEP, tolérances
   jusqu'à 0,02 mm) : le noyau se trompait de côté — découpe = la partie COMMUNE (45 694 mm³ au lieu
   de 500 255), fusion = l'outil seul, commun = vide. Contrôle par boîtes seulement (rapide) :
   - découpe : le résultat ne peut reculer d'un côté de la pièce que si l'outil y arrive ;
   - fusion : le résultat contient les boîtes des deux.
   Tolérance 0,001 mm puis 0,01 ; le premier résultat plausible est gardé, sinon celui d'origine. */
const OCC_BOOL_FUZZY=[1e-3,1e-2];
let occBoolReprises=0; // diagnostic, tests
function occBoolBoite(sh){
  const b=new occt.Bnd_Box_1();
  try{occt.BRepBndLib.Add(sh,b,true);if(b.IsVoid())return null;return occXyz(b.CornerMin()).concat(occXyz(b.CornerMax()));}
  catch(e){return null;}finally{try{b.delete();}catch(e){}}
}
function occBoolAbsurde(kind,A,T,R,m){
  // A, T, R : boîtes de la pièce, de l'outil, du résultat (null = vide)
  if(!A)return false;
  if(kind==='cut'){
    if(!R){if(!T)return true;for(let i=0;i<3;i++){if(T[i]>A[i]+m||T[i+3]<A[i+3]-m)return true;}return false;}
    for(let i=0;i<3;i++){
      if(R[i]<A[i]-m||R[i+3]>A[i+3]+m)return true;               // déborde de la pièce
      // recule d'un côté (d) alors que l'outil n'y arrive pas (écart g) : impossible. Écart jugé au
      // regard du recul (boîtes des triangles gonflées de quelques mm sur un STEP).
      const dMin=R[i]-A[i],gMin=T?T[i]-A[i]:Infinity;
      if(dMin>m&&gMin>m&&gMin>0.5*dMin)return true;
      const dMax=A[i+3]-R[i+3],gMax=T?A[i+3]-T[i+3]:Infinity;
      if(dMax>m&&gMax>m&&gMax>0.5*dMax)return true;
    }
    return false;
  }
  if(kind==='fuse'){
    if(!R)return true;
    for(const X of [A,T]){if(!X)continue;for(let i=0;i<3;i++){if(R[i]>X[i]+m||R[i+3]<X[i+3]-m)return true;}}
    return false;
  }
  return false;
}
function occBoolFuzzy(kind,a,b,fz,glue){
  const c=kind==='cut'?new occt.BRepAlgoAPI_Cut_1():new occt.BRepAlgoAPI_Fuse_1();
  const L1=new occt.TopTools_ListOfShape_1(),L2=new occt.TopTools_ListOfShape_1();
  try{
    occAjoute(L1,a);occAjoute(L2,b);c.SetArguments(L1);c.SetTools(L2);if(fz)c.SetFuzzyValue(fz);
    if(glue&&occt.BOPAlgo_GlueEnum)c.SetGlue(occt.BOPAlgo_GlueEnum[glue]);
    const pr=new occt.Message_ProgressRange_1();try{c.Build(pr);}finally{try{pr.delete();}catch(e){}}
    if(!c.IsDone())return null;
    const s=c.Shape();if(s)nomsTransmet([a,b],c,s);
    return s;
  }finally{try{c.delete();}catch(e){}try{L1.delete();}catch(e){}try{L2.delete();}catch(e){}}
}
/* V1.7.67 (Fred, 14/12, MERLIN-43-002 : « pièce qui disparaît au dernier perçage ou à la répétition ») : contrôle
   par le VOLUME. Un lamage Ø14 tangent à la paroi d'un bossage (contact sur une ligne) laissait un solide jugé valide
   mais qui trompait le noyau ensuite : chaque fusion rendait un volume faux (+6 000 mm³, boîte juste), puis la
   découpe du perçage suivant rendait une pièce VIDE. Volume rendu impossible → refait (tolérance, puis collage
   « GlueFull », qui donne la bonne fusion ici) ; une reprise n'est gardée que plausible ET valide.
   Coût : seules les faces qui CHANGENT sont pesées — chaque face apporte au volume sa part (prisme vers l'origine,
   BRepGProp_Vinert sur le domaine de la face) ; les faces gardées telles quelles s'annulent entre avant et après.
   Une face gardée mais RETOURNÉE compte aussi : c'est l'erreur de MERLIN (6 faces gardées à l'envers = +6 105 mm³).
   Peser la pièce entière doublait le rejeu d'une pièce à congés (Cavité Test : 0,57 → 1,17 s). */
function occBoolPart(f,P0){
  const fc=occt.TopoDS.Face_1(f),v=new occt.BRepGProp_Vinert(),F=new occt.BRepGProp_Face_2(fc,false),D=new occt.BRepGProp_Domain();
  try{v.SetLocation(P0);D.Init(fc);v.Perform(F,D);return v.Mass();}
  finally{[v,F,D,fc].forEach(x=>{try{x.delete();}catch(e){}});}
}
function occBoolEcart(a,s){
  // volume(s) − volume(a) par les seules faces qui diffèrent ; null si la table du noyau manque
  const MAP=occt.NCollection_IndexedMap_TopoDS_Shape_TopTools_ShapeMapHasher;if(!MAP)return null;
  const ma=new MAP(),P0=new occt.gp_Pnt_3(0,0,0);
  const fa=occSubShapes(a,'TopAbs_FACE'),fs=occSubShapes(s,'TopAbs_FACE');
  try{
    const parIdx=[];fa.forEach(x=>{const i=ma.Add(x);if(!parIdx[i])parIdx[i]=x;}); // même face (au sens près) → même indice
    const vue=[];let d=0,abs=0;
    const compte=(x,sg)=>{const v=occBoolPart(x,P0);d+=sg*v;abs+=Math.abs(v);};
    fs.forEach(x=>{
      const i=ma.FindIndex(x);
      if(!i){compte(x,1);return;}                       // face neuve
      vue[i]=true;
      if(!parIdx[i].IsEqual(x)){compte(x,1);compte(parIdx[i],-1);} // gardée mais retournée
    });
    parIdx.forEach((x,i)=>{if(x&&!vue[i])compte(x,-1);}); // face disparue
    return {d,abs};
  }finally{occDispose(fa);occDispose(fs);[ma,P0].forEach(x=>{try{x.delete();}catch(e){}});}
}
function occBoolVolAbsurde(kind,a,s,vb){
  // écart de volume impossible pour ce booléen (union : de 0 à +outil ; découpe : de −outil à 0)
  const E=occBoolEcart(a,s);if(!E)return false;
  if(!isFinite(E.d))return true;
  const tol=2e-3*(E.abs+vb)+1e-2;
  if(kind==='cut')return E.d>tol||E.d<-vb-tol;
  if(kind==='fuse')return E.d<-tol||E.d>vb+tol;
  return false;
}
function occBoolVerifie(kind,a,b,s,perce){
  try{
    const A=occBoolBoite(a),T=occBoolBoite(b);
    const tailles=(A?[A[3]-A[0],A[4]-A[1],A[5]-A[2]]:[0]).concat(T?[T[3]-T[0],T[4]-T[1],T[5]-T[2]]:[0]);
    const m=Math.max(0.5,0.01*Math.max(...tailles)); // boîtes à peu près (triangles) : seuls les résultats grossièrement faux sont visés
    if(!occBoolAbsurde(kind,A,T,occBoolBoite(s),m)){
      let vb;
      try{vb=Math.abs(occShapeVolume(b));if(!occBoolVolAbsurde(kind,a,s,vb))return s;}catch(e){return s;}
      // volume impossible : tolérances, puis collage ; reprise gardée si plausible ET valide
      for(const [fz,glue] of OCC_BOOL_FUZZY.map(x=>[x,null]).concat([[0,'BOPAlgo_GlueFull'],[0,'BOPAlgo_GlueShift']])){
        let r=null;try{r=occBoolFuzzy(kind,a,b,fz,glue);}catch(e){r=null;}
        let ok=false;
        if(r&&!occBoolAbsurde(kind,A,T,occBoolBoite(r),m)){try{ok=!occBoolVolAbsurde(kind,a,r,vb)&&occSolideValide(r);}catch(e){ok=false;}}
        if(ok){occBoolReprises++;try{s.delete();}catch(e){}return r;}
        try{r&&r.delete();}catch(e){}
      }
      return s;
    }
    // V1.7.69 : boîte « impossible » à confirmer par le volume. Les faces hélicoïdales d'un filet modélisé ont des
    // boîtes larges (le résultat semblait déborder de 1,3 mm sous la pièce) : depuis que occCutKids est contrôlé
    // (V1.7.67), la découpe juste du filet était refaite avec 0,01 mm de tolérance, qui effaçait sa crête
    // (test_filet_modele 11b). Volume plausible → résultat gardé ; volume non mesurable → règle des boîtes seule.
    // Perçages seulement (perce) : ailleurs la reprise à tolérance reste due (test_symetrie_conges bloquait sans elle).
    if(perce)try{const vb=Math.abs(occShapeVolume(b)),E=occBoolEcart(a,s);if(E&&isFinite(E.d)&&!occBoolVolAbsurde(kind,a,s,vb))return s;}catch(e){}
    for(const fz of OCC_BOOL_FUZZY){
      let r=null;try{r=occBoolFuzzy(kind,a,b,fz);}catch(e){r=null;}
      if(r&&!occBoolAbsurde(kind,A,T,occBoolBoite(r),m)){occBoolReprises++;try{s.delete();}catch(e){}return r;}
      try{r&&r.delete();}catch(e){}
    }
  }catch(e){}
  return s;
}
function occSansMiettes(s){
  // Une fusion peut laisser, à côté du vrai solide, des solides de volume nul (Barquette, renfort
  // posé pile sur une face : 2 miettes). La fusion suivante, sur ce composé, rendait un volume nul
  // et la pièce s'effondrait. Les vrais corps séparés sont gardés. s est supprimé si remplacé.
  const so=occSubShapes(s,'TopAbs_SOLID');
  // Le solide qui a le plus de faces n'est pas pesé : c'est la pièce, et son volume est de loin le plus long à
  // calculer (Barquette : 0,4 s pour 314 faces). Les autres le sont tous.
  let iPiece=0,nPiece=-1;
  if(so.length>1)so.forEach((x,i)=>{const f=occSubShapes(x,'TopAbs_FACE');if(f.length>nPiece){nPiece=f.length;iPiece=i;}occDispose(f);});
  const ok=so.length>1?so.filter((x,i)=>i===iPiece||Math.abs(occShapeVolume(x))>=OCC_MIETTE_MM3):so;
  if(so.length<2||ok.length===so.length||!ok.length){occDispose(so);return s;}
  const res=ok.length===1?ok[0]:occCompoundOf(ok);
  nomsTransmet([s],{},res); // mêmes faces : elles gardent leurs noms
  so.forEach(x=>{if(x!==res)try{x.delete();}catch(e){}});
  try{s.delete();}catch(e){}
  return res;
}
const OCC_MIETTE_MM3=0.01;
/* V1.6.18 (Fred, 07/12, nha5289602_asm : perçage dans un gros STEP, « 24 s c'est long encore pour un fichier
   mort ») : DÉCOUPE LOCALE. Le solide d'un STEP d'assemblage est un composé de pièces (110 ici, 21 800 faces) ;
   un perçage n'en touche qu'une ou deux, mais la découpe passait le composé entier au noyau (6 s), le nettoyage
   des coutures refaisait ensuite TOUTES les faces (38 s) et leur maillage était perdu (72 s à refaire).
   Ici, seules les pièces dont la boîte touche l'outil sont découpées (et nettoyées) ; les autres sont reprises
   telles quelles, à leur place dans le composé, avec leurs noms et leur maillage.
   Rend null quand la voie ne s'applique pas (pas un composé d'au moins OCC_CUT_LOCAL_MIN pièces, rien de touché,
   tout touché) : l'appelant découpe comme avant. */
const OCC_CUT_LOCAL_MIN=8;
let occCutLocalEnCours=false;
const occCutLocalFait=new WeakSet(); // résultats déjà nettoyés pièce par pièce (occUnifyCutSeams n'y repasse pas)
function occCutLocal(a,b,cutFn){
  if(occCutLocalEnCours||!a||!b)return null;
  const CP=occt.TopAbs_ShapeEnum.TopAbs_COMPOUND;
  try{if(a.ShapeType()!==CP)return null;}catch(e){return null;}
  const bin=[],faits=[];let lecA=null,bld=null,ok=false;
  try{
    const enfants=s=>{const L=[];const it=new occt.TopoDS_Iterator_2(s,true,true);try{for(;it.More();it.Next()){const k=it.Value();bin.push(k);L.push(k);}}finally{occFree(it);}return L;};
    // arbre des pièces : {s, kids|null}
    let nFeuilles=0;
    const arbre=s=>{if(s.ShapeType()!==CP){nFeuilles++;return {s,kids:null};}return {s,kids:enfants(s).map(arbre)};};
    const A=arbre(a);
    if(nFeuilles<OCC_CUT_LOCAL_MIN)return null;
    const box=occShapeBox(b,1e-3);
    const touche=s=>{const q=occShapeBox(s,1e-3);for(let i=0;i<3;i++)if(q[1][i]<box[0][i]||q[0][i]>box[1][i])return false;return true;};
    let nTouche=0;
    const marque=n=>{if(n.kids){n.t=false;n.kids.forEach(k=>{if(marque(k))n.t=true;});}else{n.t=touche(n.s);if(n.t)nTouche++;}return n.t;};
    marque(A);
    if(!nTouche||nTouche===nFeuilles)return null;
    const Ta=nomsActif?NOMS_TABLES.get(a):null;
    if(Ta)lecA=nomsFacesLecteur(a);
    bld=new occt.BRep_Builder();
    const refait=n=>{
      if(!n.t)return n.s;
      if(n.kids){const C=new occt.TopoDS_Compound();bin.push(C);bld.MakeCompound(C);n.kids.forEach(k=>bld.Add(C,refait(k)));return C;}
      // pièce touchée : ses noms (lus sur le composé), découpe ordinaire, coutures nettoyées sur elle seule
      if(Ta){let m=null;try{m=nomsCarteFaces(n.s);const f=[];if(m)for(let i=1,N=m.Size();i<=N;i++)f.push(occAvec(m.FindKey(i),lecA));NOMS_TABLES.set(n.s,{f,a:Ta.a||{}});}finally{occFree(m);}}
      let r=cutFn(n.s,b);
      r=occUnifyCutSeams(r,n.s,b);
      bin.push(r);faits.push(r);
      return r;
    };
    occCutLocalEnCours=true;
    let R=null;
    try{R=refait(A);}finally{occCutLocalEnCours=false;}
    // noms du résultat : faces reprises → leur nom dans a ; faces des pièces découpées → leur table
    if(Ta){
      const lecs=faits.filter(r=>NOMS_TABLES.get(r)).map(r=>nomsFacesLecteur(r));let m=null;
      try{
        m=nomsCarteFaces(R);const f=[];
        if(m)for(let i=1,N=m.Size();i<=N;i++)f.push(occAvec(m.FindKey(i),x=>{let n=lecA(x);for(let k=0;!n&&k<lecs.length;k++)n=lecs[k](x);return n||null;}));
        const al=Object.assign({},Ta.a||{});faits.forEach(r=>{const t=NOMS_TABLES.get(r);if(t&&t.a)Object.assign(al,t.a);});
        NOMS_TABLES.set(R,{f,a:al});
      }finally{occFree(m);lecs.forEach(l=>l.free());}
    }
    const i=bin.indexOf(R);if(i>=0)bin.splice(i,1); // le résultat reste à l'appelant
    occCutLocalFait.add(R);ok=true;
    return R;
  }catch(e){occCutLocalEnCours=false;return null;}
  finally{if(lecA)lecA.free();occFree(bld);occDispose(bin);}
}
function occCut(a,b){
  // V1.7.0 : le worker des filets (21, delWkSource) reçoit occCut sans occCutLocal — ReferenceError, filets jamais creusés
  // depuis V1.6.18 (test_filet_tache_fond, vu au ci:full de la livraison) : découpe locale seulement là où elle existe
  const L=typeof occCutLocal==='function'?occCutLocal(a,b,occCut):null;if(L)return L;
  const c=new occt.BRepAlgoAPI_Cut_3(a,b);
  const ok=c.IsDone();const s=ok?c.Shape():null;
  if(s)nomsTransmet([a,b],c,s);
  try{c.delete();}catch(e){}
  if(!ok||!s)throw new Error('découpe impossible');
  return occBoolVerifie('cut',a,b,s); // V1.7.24 : résultat impossible → refait avec tolérance
}
// V0.21.16 : découpe par un COMPOSÉ dont les solides se chevauchent (perçage : fût + gorge
// du filet modélisé). Un composé passé comme outil unique doit être sans auto-interférence :
// sinon le cœur du trou restait en 2ᵉ solide. Chaque enfant devient un outil de la liste,
// le noyau les traite toujours en UNE passe.
// Composé dont TOUS les enfants sont des composés = ÉTAPES découpées l'une après l'autre
// (filet modélisé : avant-trou, puis filet, puis tête — src/76, occShapeOfHole).
function occCutEach(a,b){
  const CP=occt.TopAbs_ShapeEnum.TopAbs_COMPOUND;
  if(!b||b.ShapeType()!==CP)return occCut(a,b);
  const kids=[];
  const it=new occt.TopoDS_Iterator_2(b,true,true);
  try{for(;it.More();it.Next())kids.push(it.Value());}finally{try{it.delete();}catch(e){}}
  try{return occCutKids(a,b,kids);}finally{occDispose(kids);}
}
function occCutKids(a,b,kids){
  const CP=occt.TopAbs_ShapeEnum.TopAbs_COMPOUND;
  if(kids.length&&kids.every(k=>k.ShapeType()===CP)){
    let r=a;
    kids.forEach(k=>{const n=occCutEach(r,k);if(r!==a){try{r.delete();}catch(e){}}r=n;});
    return r;
  }
  const L=typeof occCutLocal==='function'?occCutLocal(a,b,(x,o)=>occCutKids(x,o,kids)):null;if(L)return L; // V1.6.18 (V1.7.0 : absente du worker) : gros composé → pièces touchées seulement
  const la=new occt.TopTools_ListOfShape_1(),lt=new occt.TopTools_ListOfShape_1(),c=new occt.BRepAlgoAPI_Cut_1();
  try{
    occAjoute(la,a);kids.forEach(k=>occAjoute(lt,k));
    // outils de perçage orientés par construction : le contrôle « solide retourné »
    // (une classification complète contre les faces du filet) est superflu
    c.SetArguments(la);c.SetTools(lt);c.SetCheckInverted(false);c.Build();
    const s=c.IsDone()?c.Shape():null;
    if(!s||s.IsNull())throw new Error('découpe impossible');
    nomsTransmet([a,b],c,s); // b : le composé porte les noms, ses enfants non
    return occBoolVerifie('cut',a,b,s,true); // V1.7.67 : volume impossible → refait (perçage sur une pièce piégée) ; V1.7.70 : boîte confirmée par le volume
  }finally{try{c.delete();}catch(e){}try{la.delete();}catch(e){}try{lt.delete();}catch(e){}}
}
function occCommon(a,b){
  const c=new occt.BRepAlgoAPI_Common_3(a,b);
  const ok=c.IsDone();const s=ok?c.Shape():null;
  if(s)nomsTransmet([a,b],c,s);
  try{c.delete();}catch(e){}
  if(!ok||!s)throw new Error('intersection impossible');
  return s;
}
// 2026-10-16-009 : COMBINER des corps (union / soustraction / intersection), comme Fusion.
function occBodyOfFeat(f){return (f&&f.body&&doc.bodies.some(e=>e.id===f.body))?f.body:(doc.bodies[0]&&doc.bodies[0].id);}
// V0.15.12 : DÉCOUPE MULTI-CORPS. Une découpe (poche, perçage, révolution en retrait) peut viser,
// en plus de son corps, d'autres corps (f.cutBodies) : elle est alors rejouée dans chacun, à sa
// place dans la timeline — comme « Objets à découper » de Fusion.
function occIsCutFeat(f){return !!f&&(f.type==='hole'||((f.type==='extrude'||f.type==='revolve'||f.type==='sweep'||f.type==='loft'||f.type==='maille')&&(f.op||'add')==='cut'));}
function occCutExtraBodies(f){
  if(!occIsCutFeat(f)||!Array.isArray(f.cutBodies))return [];
  const own=occBodyOfFeat(f);
  return f.cutBodies.filter((b,i,a)=>b!==own&&a.indexOf(b)===i&&doc.bodies.some(e=>e.id===b));
}
// V0.15.12 : ANTÉRIORITÉ DES CORPS. Un corps « naît » avec sa première fonction dans la
// timeline (corps d'une répétition « Nouveau corps », d'une extrusion « Nouveau corps », d'une
// scission…). Marqueur reculé avant cette naissance : le corps n'existe pas encore, on ne
// peut donc pas y créer de fonction. Un corps sans aucune fonction (créé vide) existe toujours.
function bodyBornAt(bid,idx){
  const L=doc.features||[];
  const owns=f=>f&&(f.body===bid||occNewBodies(f).indexOf(bid)>=0||occCutExtraBodies(f).indexOf(bid)>=0);
  const first=L.findIndex(owns);
  if(first<0)return true;
  return idx==null||idx<0||first<idx;
}
function bodyBirthFallback(bid,idx){
  // Corps où travailler quand `bid` n'est pas encore né à l'index `idx` : le corps SOURCE
  // d'une répétition « Nouveau corps » (en remontant la chaîne), sinon le corps de la
  // dernière fonction rejouée, sinon le premier corps né.
  const born=b=>!!b&&doc.bodies.some(e=>e.id===b)&&bodyBornAt(b,idx);
  let cur=bid;
  for(let k=0;k<8&&cur&&!born(cur);k++){
    const rp=(doc.features||[]).find(r=>r&&r.type==='repeat'&&r.bodyMap&&Object.keys(r.bodyMap).some(q=>r.bodyMap[q]===cur));
    if(!rp)break;
    const key=Object.keys(rp.bodyMap).find(q=>rp.bodyMap[q]===cur);
    cur=key?key.split('@')[0]:null;
  }
  if(born(cur))return cur;
  const L=(doc.features||[]).slice(0,idx==null||idx<0?undefined:idx);
  for(let i=L.length-1;i>=0;i--){const b=occBodyOfFeat(L[i]);if(born(b))return b;}
  const e=doc.bodies.find(x=>born(x.id));
  return e?e.id:(doc.bodies[0]&&doc.bodies[0].id);
}
function occSplitNewBody(f){
  // Corps NEUF né d'une scission de corps (xsplit mode 'body'), ou null : la fonction est
  // rejouée dans son corps (côté gardé) ET en tête du corps neuf (l'autre côté).
  // Échelle « Nouveau corps » (bscale copy, 85-echelle-corps) : même mécanique, le corps
  // source reste tel quel et la copie mise à l'échelle naît dans le corps neuf.
  if(!f||!f.newBody||!((f.type==='xsplit'&&f.mode==='body')||(f.type==='bscale'&&f.copy)||f.type==='bcopy'))return null; // bcopy : 85-copier-corps
  return (f.newBody!==occBodyOfFeat(f)&&doc.bodies.some(e=>e.id===f.newBody))?f.newBody:null;
}
function occNewBodies(f){
  // TOUS les corps neufs nés d'une fonction : le corps de occSplitNewBody, plus — copie en
  // symétrie par 2 plans sans union (85-copier-corps) — les corps des deux autres copies.
  const nb=occSplitNewBody(f);if(!nb)return [];
  const L=[nb];
  if(f.type==='bcopy'&&Array.isArray(f.newBodies))f.newBodies.forEach(b=>{if(b&&L.indexOf(b)<0&&b!==occBodyOfFeat(f)&&doc.bodies.some(e=>e.id===b))L.push(b);});
  return L;
}
function occCombinePrefix(f,tb){
  // fonctions du corps outil tb AVANT la combinaison f (timeline visible)
  const vis=doc.features.filter(x=>x.visible!==false&&!(occSkipFeat&&x.id===occSkipFeat));
  const i=vis.indexOf(f);
  return vis.slice(0,i<0?vis.length:i).filter(x=>x.type!=='repeat'&&(occBodyOfFeat(x)===tb||occNewBodies(x).indexOf(tb)>=0||occCutExtraBodies(x).indexOf(tb)>=0));
}
function occCombineTool(f,tb,bin){
  const list=occCombinePrefix(f,tb);if(!list.length)return null;
  // V0.47.0 : corps outil fait d'un seul import (STEP, corps dérivé) : il entre aussi dans la
  // chaîne exacte, sinon « corps outil vide » et la soustraction ne faisait rien
  const sf=occStepForce;occStepForce=true;
  let r;try{r=occReplayBody(tb,list);}finally{occStepForce=sf;}
  bin.push(...(r.bin||[]));(r.itemShapes||[]).forEach(s=>{if(s&&s!==r.shape)bin.push(s);});
  return r.shape||null;
}
function occUnify(s){
  // Uniformise une fusion additive (ShapeUpgrade_UnifySameDomain) : les faces coplanaires
  // voisines sont recollées → plus de couture horizontale quand un solide est "Uni" par
  // l'option Additif (empilement de deux fonctions, pastilles jointives…). Idempotent,
  // n'efface les arêtes réelles que si elles sont superflues, jamais d'exception :
  // en cas d'échec la shape d'origine est rendue telle quelle. Sa propre shape (s) est
  // supprimée si l'unification en produit une nouvelle.
  if(!s||!occtReady||!occt||!occt.ShapeUpgrade_UnifySameDomain_2)return s;
  let u=null,keep=[];
  try{
    u=new occt.ShapeUpgrade_UnifySameDomain_2(s,true,true,false);
    keep=occUnifyKeepEdges(s);
    keep.forEach(e=>u.KeepShape(e));
    u.Build();
    const r=u.Shape();
    if(r&&r!==s){nomsApresUnify(u,s,r);try{s.delete();}catch(e){}return r;}
    return s;
  }catch(e){
    return s;
  }finally{
    try{if(u)u.delete();}catch(e){}
    occDispose(keep);
  }
}
function occSolideValide(s){
  // BRepCheck complet : vrai si la forme est valide (faux aussi si l'analyse elle-même échoue)
  let c=null;try{c=new occt.BRepCheck_Analyzer(s,true);return !!c.IsValid_2();}catch(e){return false;}finally{try{c&&c.delete();}catch(e){}}
}
function occUnifyKeepEdges(s){
  // GARDE-FOU (2026-10-27) : UnifySameDomain BOUCLE SANS FIN (wasm figé, > 60 s) quand il
  // recolle deux faces de révolution du même domaine mais de paramétrage incompatible : axe
  // de sens opposé (deux révolutions de 90° qui se touchent par leur face d'extrémité, l'une
  // autour de +Y, l'autre autour de −Y) ou repère indirect (symétrie d'une révolution
  // partielle). Les arêtes communes à ces paires sont rendues ici pour KeepShape : les deux
  // faces restent séparées (une couture de plus), tout le reste est uni normalement.
  // Paires sûres (même sens, même main) : rien. Jamais d'exception : [] en cas d'échec.
  const out=[];
  if(!occt.BRepAdaptor_Surface_2||!occt.GeomAbs_SurfaceType)return out;
  const T=occt.GeomAbs_SurfaceType,E=occt.TopAbs_ShapeEnum,bin=[];
  const v3=p=>[p.X(),p.Y(),p.Z()];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const tol=1e-6;
  try{
    const R=[];
    const ex=occBinPush(bin,new occt.TopExp_Explorer_2(s,E.TopAbs_FACE,E.TopAbs_SHAPE));
    for(;ex.More();ex.Next()){
      const f=occBinPush(bin,occFaceCur(ex));
      const ad=occBinPush(bin,new occt.BRepAdaptor_Surface_2(f,true));
      const t=ad.GetType();let g=null,k='',sig=[];
      if(t===T.GeomAbs_Cylinder){g=occBinPush(bin,ad.Cylinder());k='cyl';sig=[g.Radius()];}
      else if(t===T.GeomAbs_Cone){g=occBinPush(bin,ad.Cone());k='cone';sig=v3(occBinPush(bin,g.Apex())).concat([Math.abs(g.SemiAngle())]);}
      else if(t===T.GeomAbs_Sphere){g=occBinPush(bin,ad.Sphere());k='sph';sig=[g.Radius()];}
      else if(t===T.GeomAbs_Torus){g=occBinPush(bin,ad.Torus());k='tor';sig=[g.MajorRadius(),g.MinorRadius()];}
      if(!g)continue;
      const ax=occBinPush(bin,g.Position());
      R.push({f,k,sig,P:v3(occBinPush(bin,ax.Location())),D:v3(occBinPush(bin,ax.Direction())),direct:!!ax.Direct()});
    }
    for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){
      const a=R[i],b=R[j];
      if(a.k!==b.k||a.sig.length!==b.sig.length||a.sig.some((x,n)=>Math.abs(x-b.sig[n])>tol))continue;
      const c=dot(a.D,b.D);
      if(Math.abs(Math.abs(c)-1)>1e-9)continue; // axes non parallèles : pas le même domaine
      const w=sub(b.P,a.P);
      if(a.k==='sph'||a.k==='tor'?Math.hypot(...w)>tol:Math.hypot(...crs(w,a.D))>tol)continue; // axes non confondus
      if(c>0&&a.direct===b.direct)continue; // paramétrages compatibles : UnifySameDomain s'en sort
      const ea=occBinPush(bin,new occt.TopExp_Explorer_2(a.f,E.TopAbs_EDGE,E.TopAbs_SHAPE));
      for(;ea.More();ea.Next()){
        const e=occBinPush(bin,ea.Current());let com=false;
        const eb=occBinPush(bin,new occt.TopExp_Explorer_2(b.f,E.TopAbs_EDGE,E.TopAbs_SHAPE));
        for(;eb.More()&&!com;eb.Next())com=occAvec(eb.Current(),x=>e.IsSame(x));
        if(com&&!out.some(x=>x.IsSame(e)))out.push(occt.TopoDS.Edge_1(e));
      }
    }
  }catch(e){}finally{occDispose(bin);}
  return out;
}
/* ---------- découpe : recoller les faces coplanaires qu'elle a créées (V0.11.28) ----------
   Une découpe dont le fond (ou une paroi) tombe PILE dans le plan d'une face existante
   scinde cette face : encoche taillée sous un bossage jusqu'au dessus du bloc → le fond de
   l'encoche restait une « mini surface » à part du dessus (Exemples/test suppr). Les découpes
   ne passent pas par occUnify, qui effacerait aussi les coutures d'esquisse (point de scission
   d'un profil, cf. test_conge_fond_poche) et les scissions de face voulues. Ici on ne retire
   QUE les coutures planes nées de la découpe : une arête entre deux faces du même plan qui
   n'était couture ni du solide d'avant ni de l'outil. Toutes les autres arêtes sont gardées. */
function occShapeBox(s,m){
  const b=new occt.Bnd_Box_1();
  try{occt.BRepBndLib.Add(s,b,true);const a=occXyz(b.CornerMin()),z=occXyz(b.CornerMax());
    return [[a[0]-m,a[1]-m,a[2]-m],[z[0]+m,z[1]+m,z[2]+m]];}
  finally{try{b.delete();}catch(e){}}
}
function occPlaneSeams(s,box,withPts){
  // Coutures planes de s : arêtes communes à deux faces planes de même normale sortante et
  // même cote. Seules les faces qui touchent `box` sont lues (la découpe est locale).
  // Retourne {seams:[{e,mid,pts?}],bin} : l'appelant libère bin (les handles e y vivent).
  const out=[],bin=[];
  const E=occt.TopAbs_ShapeEnum,T=occt.GeomAbs_SurfaceType;
  const hit=b=>{for(let i=0;i<3;i++){if(b.pos[i]+b.dim[i]/2<box[0][i]||b.pos[i]-b.dim[i]/2>box[1][i])return false;}return true;};
  try{
    const buckets=new Map(),ouvs=new Map();let fi=0;
    const ex=occBinPush(bin,new occt.TopExp_Explorer_2(s,E.TopAbs_FACE,E.TopAbs_SHAPE));
    for(;ex.More();ex.Next(),fi++){
      const f=occBinPush(bin,occFaceCur(ex));
      if(box){
        // V1.4.3 : boîte rapide d'abord (contient l'exacte) : hors de `box` → écartée sans boîte exacte
        const L=occFaceBoxLarge(f);
        if(L&&!hit({pos:[0,1,2].map(i=>(L[0][i]+L[1][i])/2),dim:[0,1,2].map(i=>L[1][i]-L[0][i])}))continue;
        const b=occFaceBox(f);if(!b||!hit(b))continue;
      }
      const ad=occBinPush(bin,new occt.BRepAdaptor_Surface_2(f,true));
      const ty=ad.GetType();
      let n=null,d=0,cy=null;
      if(ty===T.GeomAbs_Plane){
        n=occFaceOutNormal(f);if(!n)continue;
        const L=occBinPush(bin,occBinPush(bin,ad.Plane()).Location());
        d=n[0]*L.X()+n[1]*L.Y()+n[2]*L.Z();
      }else if(ty===T.GeomAbs_Cylinder){
        // V1.3.45 (MERLIN-45-001, faces 23/62 et 24/65) : paroi de découpe qui prolonge PILE un congé
        // (même cylindre) — la couture au niveau de l'ancien dessus restait, deux faces au lieu d'une
        const g=occBinPush(bin,ad.Cylinder()),ax=occBinPush(bin,g.Position());
        const P=occBinPush(bin,ax.Location()),D=occBinPush(bin,ax.Direction());
        cy={r:g.Radius(),P:[P.X(),P.Y(),P.Z()],D:[D.X(),D.Y(),D.Z()],direct:!!ax.Direct(),rev:f.Orientation_1()===occt.TopAbs_Orientation.TopAbs_REVERSED,
          ouv:ad.LastUParameter()-ad.FirstUParameter()}; // V1.4.0 : angle couvert par la face
      }else continue;
      const ee=occBinPush(bin,new occt.TopExp_Explorer_2(f,E.TopAbs_EDGE,E.TopAbs_SHAPE));
      for(;ee.More();ee.Next()){
        const e=occBinPush(bin,occEdgeCur(ee));
        const c=occBinPush(bin,new occt.BRepAdaptor_Curve_2(e));
        const u0=c.FirstParameter(),u1=c.LastParameter();
        const m=occBinPush(bin,c.Value((u0+u1)/2));
        const rec={e,fi,n,d,cy,mid:[m.X(),m.Y(),m.Z()]};
        const k=rec.mid.map(v=>v.toFixed(3)).join(',');
        const bk=buckets.get(k);
        if(!bk){buckets.set(k,[rec]);continue;}
        const twin=bk.find(o=>o.fi!==fi&&o.e.IsSame(e));
        if(twin&&occMemeDomaine(twin,rec,cy&&c.GetType()===occt.GeomAbs_CurveType.GeomAbs_Circle)&&!out.includes(twin)){
          if(withPts){
            // 2N+1 points : les impairs mesurent la flèche des cordes (couture courbe)
            twin.pts=[];const N=32;
            for(let i=0;i<=2*N;i++){const p=occBinPush(bin,c.Value(u0+(u1-u0)*i/(2*N)));twin.pts.push([p.X(),p.Y(),p.Z()]);}
          }
          if(twin.cy&&cy&&c.GetType()===occt.GeomAbs_CurveType.GeomAbs_Circle){
            const A=twin.cy,h=(twin.mid[0]-A.P[0])*A.D[0]+(twin.mid[1]-A.P[1])*A.D[1]+(twin.mid[2]-A.P[2])*A.D[2];
            twin.cer={fa:twin.fi,fb:fi,ang:Math.abs(u1-u0),h:h.toFixed(4)};
          }
          out.push(twin);
        }
        bk.push(rec);
      }
      if(cy)ouvs.set(fi,cy.ouv);
    }
    // V1.4.0 (test_conge_bout_libre) : cylindres empilés recollés par un cercle seulement si, à cette
    // hauteur, chaque face est bordée sur TOUT son tour par l'autre cylindre (deux demi-bossages sur une
    // paroi de poche entière : oui ; fond d'une fenêtre de 160° sur le tube entier : non, la face en
    // encoche obtenue recevait du noyau un congé faux, −298 mm³ et « valide »).
    const tour=new Map();
    out.forEach(o=>{if(!o.cer)return;[o.cer.fa,o.cer.fb].forEach(f=>{const k=f+'|'+o.cer.h;tour.set(k,(tour.get(k)||0)+o.cer.ang);});});
    const complet=(f,h)=>{const u=ouvs.get(f);return u==null||(tour.get(f+'|'+h)||0)>=u-1e-6;};
    for(let i=out.length-1;i>=0;i--){const o=out[i].cer;if(o&&!(complet(o.fa,o.h)&&complet(o.fb,o.h)))out.splice(i,1);}
  }catch(e){}
  return{seams:out,bin};
}
function occMemeDomaine(a,b,cercle){
  // deux faces de part et d'autre d'une arête : même plan (même normale sortante, même cote) ou
  // même cylindre (rayon, axe confondu). Paramétrage incompatible (axe opposé, repère indirect :
  // congé d'un bossage au-dessus, paroi de découpe en dessous) : seulement si la couture est un
  // CERCLE — cylindres empilés, UnifySameDomain les recolle. Couture le long de l'axe : il peut
  // boucler sans fin (occUnifyKeepEdges), la couture reste.
  if(a.n&&b.n)return a.n[0]*b.n[0]+a.n[1]*b.n[1]+a.n[2]*b.n[2]>1-1e-9&&Math.abs(a.d-b.d)<1e-6;
  const A=a.cy,B=b.cy;if(!A||!B)return false;
  if(Math.abs(A.r-B.r)>1e-6)return false;
  const c=A.D[0]*B.D[0]+A.D[1]*B.D[1]+A.D[2]*B.D[2];if(Math.abs(c)<1-1e-9)return false;
  const w=[B.P[0]-A.P[0],B.P[1]-A.P[1],B.P[2]-A.P[2]];
  const x=[w[1]*A.D[2]-w[2]*A.D[1],w[2]*A.D[0]-w[0]*A.D[2],w[0]*A.D[1]-w[1]*A.D[0]];
  if(Math.hypot(x[0],x[1],x[2])>1e-6)return false;
  return (c>0&&A.direct===B.direct&&A.rev===B.rev)||!!cercle;
}
function occOnSeam(p,pts){
  // p est-il sur la polyligne pts (cordes paires, tolérance = flèche mesurée + 1e-4 mm) ?
  for(let i=0;i+2<pts.length;i+=2){
    const a=pts[i],b=pts[i+2],h=pts[i+1];
    const ab=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l2=ab[0]*ab[0]+ab[1]*ab[1]+ab[2]*ab[2];
    const dSeg=q=>{let t=l2>0?((q[0]-a[0])*ab[0]+(q[1]-a[1])*ab[1]+(q[2]-a[2])*ab[2])/l2:0;t=Math.max(0,Math.min(1,t));
      return Math.hypot(q[0]-a[0]-ab[0]*t,q[1]-a[1]-ab[1]*t,q[2]-a[2]-ab[2]*t);};
    if(dSeg(p)<=1e-4+1.5*dSeg(h))return true;
  }
  return false;
}
function occUnifyCutSeams(res,prev,tool){
  // res = occCut(prev,tool). Rend res sans ses coutures planes parasites (res est supprimée
  // si une forme neuve est rendue). Jamais d'exception : en cas de doute, res telle quelle.
  if(!res||!prev||!tool||!occt.ShapeUpgrade_UnifySameDomain_2)return res;
  if(occCutLocalFait.has(res))return res; // V1.6.18 : découpe locale — déjà nettoyée pièce par pièce
  const bin=[];let u=null;
  try{
    const box=occShapeBox(tool,1e-3);
    const R=occPlaneSeams(res,box,false);bin.push(...R.bin);
    if(!R.seams.length)return res;
    const P=occPlaneSeams(prev,box,true),Q=occPlaneSeams(tool,null,true);
    const refs=P.seams.concat(Q.seams).map(x=>x.pts);
    occDispose(P.bin);occDispose(Q.bin);
    const drop=R.seams.filter(r=>!refs.some(pts=>occOnSeam(r.mid,pts)));
    if(!drop.length)return res;
    u=new occt.ShapeUpgrade_UnifySameDomain_2(res,true,true,false);
    const E=occt.TopAbs_ShapeEnum;
    // Cylindres à recoller : leur couture de fermeture (trait le long de l'axe, intérieur à UNE face)
    // n'est pas gardée — gardée, elle empêchait le recollage ; le noyau en refait une
    const fermes=[];
    if(drop.some(r=>r.cy)&&occt.BRep_Tool&&typeof occt.BRep_Tool.IsClosed==='function'){
      const xf=occBinPush(bin,new occt.TopExp_Explorer_2(res,E.TopAbs_FACE,E.TopAbs_SHAPE));
      for(;xf.More();xf.Next()){
        const f=occBinPush(bin,occFaceCur(xf));
        const xe=occBinPush(bin,new occt.TopExp_Explorer_2(f,E.TopAbs_EDGE,E.TopAbs_SHAPE));
        for(;xe.More();xe.Next()){const e=occBinPush(bin,occEdgeCur(xe));try{if(occt.BRep_Tool.IsClosed(e,f))fermes.push(e);}catch(x){}}
      }
    }
    // V1.7.38 (Fred, 09/12 : « beaucoup trop long ») : arêtes à retirer rangées dans une table du noyau —
    // la comparaison une à une (IsSame) coûtait 6,6 s sur Carter Droit (11 000 arêtes × coutures fermées)
    const MAP=occt.NCollection_Map_TopoDS_Shape_TopTools_ShapeMapHasher;
    const sans=MAP?occBinPush(bin,new MAP()):null;
    if(sans){drop.forEach(r=>sans.Add(r.e));fermes.forEach(x=>sans.Add(x));}
    const ex=occBinPush(bin,new occt.TopExp_Explorer_2(res,E.TopAbs_EDGE,E.TopAbs_SHAPE));
    for(;ex.More();ex.Next()){
      const e=ex.Current();
      const garde=sans?!sans.Contains(e):(!drop.some(r=>r.e.IsSame(e))&&!fermes.some(x=>x.IsSame(e)));
      if(garde)u.KeepShape(occBinPush(bin,occt.TopoDS.Edge_1(e)));
      try{e.delete();}catch(x){}
    }
    u.Build();
    const r=u.Shape();
    if(!r||r.IsNull()||r===res)return res;
    nomsApresUnify(u,res,r);
    try{res.delete();}catch(e){}
    return r;
  }catch(e){
    return res;
  }finally{
    try{if(u)u.delete();}catch(e){}
    occDispose(bin);
  }
}

// ---------- Coque (évidage paroi mince) ----------
// Évider = creuser le solide en ne gardant qu'une PAROI d'épaisseur donnée, en
// retirant les faces d'ouverture (ex. le dessus d'une boîte → un bac ouvert).
// Noyau : BRepOffsetAPI_MakeThickSolid(S, facesARetirer, -épaisseur, tol, …).
// L'ancienne version utilisait BRepBuilderAPI_MakeShell — qui assemble une coque
// à partir de FACES, pas la conversion solide→évidé : son ctor exigeait 2 params
// (« invalid number of parameters (1) ») et l'opération n'avait aucun sens ici.
function shellName(f){
  if(f&&f.kind==='tole')return tolName(f); // tôlerie (87-tolerie)
  if(f&&f.kind==='souffle')return soufName(f); // coque soufflée (87-coque-souffle)
  const t=String(Math.round((+f.thick||0)*100)/100).replace('.',',');
  return `Coque ${t} mm · ${(f.faces||[]).length} face(s) retirée(s)`;
}
function occCoqueNommer(result,mk,brut){
  // Paroi intérieure : née de la face extérieure qu'elle double (« nom/int »)
  try{
    const T=nomsDe(result),mS=T?nomsCarteFaces(result):null;
    if(mS)try{
      nomsTransmet([result],mk,brut,{nais:(m,f)=>{
        for(let i=1;i<=mS.Size();i++){
          const nom=T.f[i-1];if(!nom)continue;
          occAvec(mS.FindKey(i),c=>nomsChaque(mk.Generated(c),y=>{const j=m.FindIndex(y);if(j>0&&!f[j-1])f[j-1]=nom+'/int';}));
        }
      }});
    }finally{try{mS.delete();}catch(e){}}
  }catch(e){}
}
const COQUE_BORD=0.2; // part de la paroi qui peut manquer au ras d'une ouverture et être prolongée droit (occCoqueSimple)
function occCoqueParois(result,faces,bin){
  // Peau sans les faces retirées, si elle est lisse partout (aucune arête vive entre ses faces) et les
  // ouvertures planes → {S:[faces gardées], plans:[{o,n}]} ; sinon null
  const dur=faces.map(f=>occBinPush(bin,occt.TopoDS.Face_1(f))),plans=[];
  for(const f of dur){
    const a=occBinPush(bin,new occt.BRepAdaptor_Surface_2(f,true));
    if(a.GetType()!==occt.GeomAbs_SurfaceType.GeomAbs_Plane)return null;
    const P=occBinPush(bin,a.Plane()),o=occXyz(P.Location()),n=occBinPush(bin,occBinPush(bin,P.Axis()).Direction());
    const k=f.Orientation_1()===occt.TopAbs_Orientation.TopAbs_REVERSED?-1:1;
    plans.push({o,n:[k*n.X(),k*n.Y(),k*n.Z()]}); // n : vers l'extérieur
  }
  const S=[];occSubShapes(result,'TopAbs_FACE').forEach(g=>{occBinPush(bin,g);if(!dur.some(f=>f.IsSame(g)))S.push(occBinPush(bin,occt.TopoDS.Face_1(g)));});
  dur.forEach((f,i)=>{plans[i].ar=occSubShapes(f,'TopAbs_EDGE');plans[i].ar.forEach(x=>occBinPush(bin,x));});
  return S.length&&occTangentChainIdx(S,[0]).length===S.length?{S,dur,plans}:null;
}
function occCoqueSimple(result,W,thick){
  /* Peau lisse doublée face à face (MakeThickSolidBySimple) : aucun calcul de jonction, donc rien à refuser. Mais le
     bord de chaque ouverture y suit la normale de la peau : de travers dès que la peau penche. On ne garde donc que la
     paroi intérieure, prolongée au-delà de chaque ouverture et recoupée par les seules faces d'ouverture (pas par toute
     la peau, toute proche : 9 s) : bords exactement dans leur plan.
     → {shape, ecart} (ecart : mm de paroi au ras des ouvertures, là où elle a été prolongée) ou null */
  const bin=[],P=x=>occBinPush(bin,x);
  try{
    const B=P(new occt.BRep_Builder()),Sh=P(new occt.TopoDS_Shell());
    B.MakeShell(Sh);W.S.forEach(f=>B.Add(Sh,f));
    const mk=P(new occt.BRepOffsetAPI_MakeThickSolid());
    mk.MakeThickSolidBySimple(Sh,-Math.abs(thick));
    if(!mk.IsDone())return null;
    const brut=P(mk.Shape()),int=[],bords=W.plans.map(()=>[]);
    for(const g of occSubShapes(brut,'TopAbs_FACE')){
      P(g);if(W.S.some(f=>f.IsSame(g)))continue;
      const L=occSubShapes(g,'TopAbs_EDGE').map(P),i=W.plans.findIndex(q=>q.ar.some(a=>L.some(x=>x.IsSame(a))));
      if(i<0)int.push({g,L});else bords[i].push(...L);
    }
    if(int.length!==W.S.length)return null;
    const outil=int.map(f=>({g:P(occt.TopoDS.Face_1(f.g)),de:f}));
    let manque=0;
    for(let i=0;i<W.plans.length;i++){
      const q=W.plans[i],bout=bords[i].filter(x=>int.some(f=>f.L.some(y=>y.IsSame(x))));
      if(!bout.length)return null;
      let m=0;
      for(const x of bout){
        const c=P(new occt.BRepAdaptor_Curve_2(P(occt.TopoDS.Edge_1(x)))),a=c.FirstParameter(),b=c.LastParameter();
        for(let k=0;k<=16;k++)m=Math.max(m,occAvec(c.Value(a+(b-a)*k/16),p=>-(q.n[0]*(p.X()-q.o[0])+q.n[1]*(p.Y()-q.o[1])+q.n[2]*(p.Z()-q.o[2]))));
      }
      if(m>COQUE_BORD*thick)return null;
      manque=Math.max(manque,m);
      const C=P(new occt.TopoDS_Compound());B.MakeCompound(C);bout.forEach(x=>B.Add(C,x));
      const h=m*1.5+0.5,pr=P(new occt.BRepPrimAPI_MakePrism_1(C,P(new occt.gp_Vec_4(q.n[0]*h,q.n[1]*h,q.n[2]*h)),false,true));
      for(const g of occSubShapes(P(pr.Shape()),'TopAbs_FACE').map(P)){
        // prolongement : même matière que la face intérieure qu'il continue (arête commune parcourue à l'envers)
        let de=null,sens=false;
        for(const z of occSubShapes(g,'TopAbs_EDGE').map(P))for(const f of int){const y=de?null:f.L.find(y=>y.IsSame(z));if(y){de=f;sens=y.Orientation_1()===z.Orientation_1();}}
        if(!de)return null;
        outil.push({g:P(occt.TopoDS.Face_1(sens?P(g.Reversed()):g)),de,suite:true});
      }
    }
    const A=P(new occt.TopTools_ListOfShape_1());
    const bloc=P(new occt.TopoDS_Shell());B.MakeShell(bloc);outil.forEach(o=>B.Add(bloc,o.g)); // d'un bloc : ses faces ne se recoupent pas entre elles
    W.dur.forEach(f=>occAjoute(A,f));occAjoute(A,bloc);
    const gf=P(new occt.BRepAlgoAPI_BuilderAlgo_1());
    gf.SetArguments(A);gf.Build(P(new occt.Message_ProgressRange_1()));
    if(!gf.IsDone())return null;
    const morceaux=f=>{const L=nomsListe(gf.Modified(f)).map(P);return(L.length?L:[f]).map(x=>P(occt.TopoDS.Face_1(x)));};
    const T=nomsDe(result),mS=T?P(nomsCarteFaces(result)):null,nom=f=>{const k=mS?mS.FindIndex(f):0;return k>0?T.f[k-1]:null;};
    const mur=P(new occt.TopoDS_Shell()),noms=[];B.MakeShell(mur);
    const pose=(f,n)=>{B.Add(mur,f);if(n)noms.push({f,n});};
    W.S.forEach(f=>pose(f,nom(f)));
    for(let i=0;i<W.dur.length;i++){ // anneau : le morceau de l'ouverture qui touche la peau
      const L=morceaux(W.dur[i]).filter(g=>occSubShapes(g,'TopAbs_EDGE').map(P).some(x=>W.plans[i].ar.some(a=>a.IsSame(x))));
      if(L.length!==1)return null;
      pose(L[0],nom(W.dur[i]));
    }
    const dedans=g=>{ // morceau du côté de la pièce ; une lamelle d'un millième se juge à sa moyenne
      const som=W.plans.map(()=>0);let sort=false;
      for(const x of occSubShapes(g,'TopAbs_EDGE').map(P)){
        const c=P(new occt.BRepAdaptor_Curve_2(P(occt.TopoDS.Edge_1(x)))),a=c.FirstParameter(),b=c.LastParameter();
        for(let k=0;k<=8;k++)occAvec(c.Value(a+(b-a)*k/8),p=>W.plans.forEach((q,i)=>{
          const d=q.n[0]*(p.X()-q.o[0])+q.n[1]*(p.Y()-q.o[1])+q.n[2]*(p.Z()-q.o[2]);som[i]+=d;if(d>1e-3)sort=true;}));
      }
      return !sort&&som.every(v=>v<0);
    };
    outil.forEach(o=>{const n=nom(W.S[int.indexOf(o.de)]);morceaux(o.g).filter(dedans).forEach((g,k)=>pose(g,n&&n+'/int'+(o.suite?'/bord':'')+(k?'#'+(k+1):'')));});
    const ms=P(new occt.BRepBuilderAPI_MakeSolid_1());ms.Add(mur);
    const so=P(ms.Solid());
    if(T)nomsNomme(so,(m,f)=>noms.forEach(q=>{const k=m.FindIndex(q.f);if(k>0)f[k-1]=q.n;}));
    const out=occShapeCopy(so);
    if(out&&!out.IsNull()&&occCoqueValide(out)&&occCoqueEvidage(result,out,thick))return{shape:out,ecart:manque*manque/thick};
    try{if(out)out.delete();}catch(e){}
    return null;
  }finally{occDispose(bin);}
}
function occCoqueThick(result,faces,thick,join,inter,tol){
  // Cœur MakeThickSolid partagé par toutes les recettes : join/inter paramétrables
  // (Arc direct, Intersection, …). `faces` = handles OCCT résolus, `thick` > 0 en mm.
  const bin=[];
  try{
    const L=occBinPush(bin,new occt.TopTools_ListOfShape_1());
    for(const f of faces)occAjoute(L,occBinPush(bin,occt.TopoDS.Face_1(f)));
    let mk;
    if(occt.BRepOffsetAPI_MakeThickSolid_2){
      mk=occBinPush(bin,new occt.BRepOffsetAPI_MakeThickSolid_2(
        result,L,-Math.abs(thick),tol||0.01,join,inter,false,join,false));
    }else{ // OCCT ≥ 7.6 (noyau recompilé, occt-build/) : constructeur vide + MakeThickSolidByJoin
      mk=occBinPush(bin,new occt.BRepOffsetAPI_MakeThickSolid());
      mk.MakeThickSolidByJoin(result,L,-Math.abs(thick),tol||0.01,occt.BRepOffset_Mode.BRepOffset_Skin,
        inter,false,join,false,occBinPush(bin,new occt.Message_ProgressRange_1()));
    }
    mk.Build();
    let done=false;
    try{done=!!mk.IsDone();}catch(e){}
    if(!done)throw new Error('évidage refusé par le moteur (paroi trop épaisse ? ouverture mal placée ?)');
    const brut=mk.Shape();
    occCoqueNommer(result,mk,brut);
    const out=occShapeCopy(brut);
    if(!out||out.IsNull()){try{if(out)out.delete();}catch(e){}throw new Error('solide évidé vide');}
    return out;
  }finally{occDispose(bin);}
}
function occCoqueOnce(result,faces,thick){
  // Recette « directe » (Arc) seule — aperçus et cas simples. Les appels qui
  // doivent supporter dépouille/congés passent par occCoqueRecettes (chaîne).
  return {shape:occCoqueThick(result,faces,thick,occt.GeomAbs_JoinType.GeomAbs_Arc,false)};
}
function occCoqueBBox(sh){
  // AddOptimal = boîte PRÉCISE (le Add conservateur gonfle les pôles BSpline et
  // ferait passer des junk pour du gabarit). Filet d'échec conservateur si indispo.
  const b=new occt.Bnd_Box_1();
  try{occt.BRepBndLib.AddOptimal(sh,b,true,false);}
  catch(e){try{occt.BRepBndLib.AddOptimal(sh,b);}catch(e2){try{b.delete();}catch(e){}return null;}}
  try{
    const o=occXyz(b.CornerMin()).concat(occXyz(b.CornerMax()));
    try{b.delete();}catch(e){}
    return o;
  }catch(e){try{b.delete();}catch(e2){}return null;}
}
function occCoqueVolume(sh){
  try{
    const G=new occt.GProp_GProps_1();
    occt.BRepGProp.VolumeProperties_1(sh,G,false,false,false);
    const v=G.Mass();
    try{G.delete();}catch(e){}
    return v;
  }catch(e){return null;}
}
function occCoqueNFaces(sh){
  let n=0;
  try{
    const x=new occt.TopExp_Explorer_2(sh,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
    while(x.More()){n++;x.Next();}
    x.delete();
  }catch(e){}
  return n;
}
function occCoqueEvidage(base,out,thick){
  // Vrai évidage ? Le moteur rend parfois IsDone=true avec un résultat NON
  // évidé (dessus conservé, face parasite qui explose hors gabarit) — c'était le
  // bug « la coque ne marche pas toujours ». Trois critères mesurés (sondages) :
  //  · bbox serrée autour de la base, ±(2+2×paroi) — attrape le junk hors gabarit ;
  //  · ≥ +2 faces — l'évidage crée parois internes + rebord (un junk n'en crée pas) ;
  //  · volume < 0.5×base — junk ≈ 105 % de la base, évidage « partiel » ≈ 72 %,
  //    évidage réel 7..13 % : 0.5 discrimine nettement les trois familles.
  try{
    const b=occCoqueBBox(base),o=occCoqueBBox(out);
    if(!b||!o)return false;
    const m=2+2*Math.abs(+thick||0);
    for(let i=0;i<3;i++)if(o[i]<b[i]-m)return false;
    for(let i=3;i<6;i++)if(o[i]>b[i]+m)return false;
    if(occCoqueNFaces(out)-occCoqueNFaces(base)<2)return false;
    const v0=occCoqueVolume(base),v1=occCoqueVolume(out);
    if(!(typeof v0==="number"&&typeof v1==="number"))return false;
    return v1>0&&v1<v0*0.5;
  }catch(e){return false;}
}
function occCoqueValide(sh){
  if(sh&&sh===occCoqueValide.vu)return true; // V1.7.39 : dernier solide déjà trouvé valide par une suppression de faces (0,35 s sur Carter Droit)
  try{
    const a=new occt.BRepCheck_Analyzer(sh,true);
    const v=a.IsValid_1(sh);
    try{a.delete();}catch(e){}
    return !!v;
  }catch(e){return false;}
}
function occCoqueRepare(sh){
  // ShapeFix : le résultat de conversion Arc peut être GÉOMÉTRIQUEMENT juste et
  // topologiquement invalide (3 faces/35) — le fix répare sans bouger les cotes.
  try{
    const h=new occt.Handle_Message_ProgressIndicator_1();
    const fx=new occt.ShapeFix_Shape_2(sh);
    fx.Perform(h);
    const s2=fx.Shape();
    let c=null;
    if(s2&&!s2.IsNull())c=occShapeCopy(s2);
    try{fx.delete();}catch(e){}
    try{h.delete();}catch(e){}
    return c;
  }catch(e){return null;}
}
function occCoqueRecettes(result,entries,thick){
  // Chaîne de recettes d'évidage, acceptées UNIQUEMENT après validation :
  //   1. Arc direct            — cas simples (boîte, dépouille nulle) : inchangé ;
  //      peau lisse sans arête vive (lissage et ses congés, V1.31.2) : Arc à 0,001 mm, car à 0,01 le moteur
  //      se perd sur les congés d'une peau libre ; puis la peau doublée face à face (occCoqueSimple) ;
  //   2. Intersection (jI)     — dépouille simple sans congé ;
  //   3. ConvertToBSpline+Arc  — arcs non maniables sur les surfaces de dépouille
  //      (convertir les extrusions en BSpline rend l'offset Arc calculable),
  //      suivie de ShapeFix si la topologie ressort invalide.
  // entries = [{fr,h}] : refs durables (recette 3 re-résout les refs sur la forme
  // convertie — les handles de `result` n'y sont pas valables) + handles résolus.
  const Arc=occt.GeomAbs_JoinType.GeomAbs_Arc;
  const I=occt.GeomAbs_JoinType.GeomAbs_Intersection;
  const essai=(shape,faces,join,inter,tol)=>{
    const out=occCoqueThick(shape,faces,thick,join,inter,tol);
    if(!occCoqueEvidage(result,out,thick)){try{out.delete();}catch(e){}return null;}
    if(occCoqueValide(out))return out;
    const fix=occCoqueRepare(out);
    if(fix&&occCoqueValide(fix)&&occCoqueEvidage(result,fix,thick)){
      nomsMemeRangs(out,fix); // la réparation garde l'ordre des faces
      try{out.delete();}catch(e){}
      return fix;
    }
    try{if(fix)fix.delete();}catch(e){}
    if(tol){try{out.delete();}catch(e){}return null;} // essai de plus : seulement s'il est sain
    return out;
  };
  const hs=entries.map(e=>e.h).filter(Boolean);
  let errA=null;
  try{
    const r=essai(result,hs,Arc,false);
    if(r)return{shape:r};
  }catch(e){errA=e;}
  const bin=[];
  try{
    const W=occCoqueParois(result,hs,bin);
    if(W){
      let r=null;try{r=essai(result,hs,Arc,false,0.001);}catch(e){}
      if(r)return{shape:r};
      r=occCoqueSimple(result,W,thick);if(r)return r;
    }
  }catch(e){}finally{occDispose(bin);}
  try{
    const r=essai(result,hs,I,true);
    if(r)return{shape:r};
  }catch(e){if(!errA)errA=e;}
  try{
    if(occt.ShapeCustom&&occt.ShapeCustom.ConvertToBSpline){
      const cv=occt.ShapeCustom.ConvertToBSpline(result,true,false,false,false);
      if(cv&&!cv.IsNull()){
        try{
          const fc=[];
          for(const e of entries){
            try{const h=occFindFace(cv,e.fr);if(h)fc.push(h);}catch(e2){}
          }
          if(fc.length){
            try{
              const r=essai(cv,fc,Arc,false);
              if(r)return{shape:r};
            }finally{fc.forEach(g=>{try{g.delete();}catch(e2){}});}
          }
        }finally{try{cv.delete();}catch(e){}}
      }else{try{if(cv)cv.delete();}catch(e){}}
    }
  }catch(e){if(!errA)errA=e;}
  throw errA||new Error('évidage refusé par le moteur (paroi trop épaisse ? ouverture mal placée ?)');
}
function occApplyCoque(result,f){
  // Rejoue l'évidage. Retourne {shape,warnings} comme occApplyDraft/occApplyMoveFace.
  // Les refs durables `f.faces` ne sont JAMAIS écrasées (même règle que le
  // dépouillage : des handles dans le document casseraient les rejeux suivants).
  if(f.kind==='tole')return occApplyTole(result,f); // tôlerie (87-tolerie)
  if(f.kind==='souffle')return occApplySouffle(result,f); // coque soufflée (87-coque-souffle)
  const warnings=[];
  const t=+f.thick||0;
  if(!(t>1e-9))return{shape:result,warnings:['épaisseur nulle — aucune coque']};
  if(!(f.faces||[]).length)return{shape:result,warnings:['aucune face à retirer (ouverture) — la coque resterait fermée et invisible']};
  const total=(f.faces||[]).length;
  const entries=occNotePerdues(f,(f.faces||[]).map(fr=>{try{const h=occFindFace(result,fr);return h?{fr:fr,h:h}:null;}catch(e){return null;}})).filter(Boolean);
  const miss=total-entries.length;
  if(!entries.length){
    f._m={m:0,t:total};
    return{shape:result,warnings:[`aucune des ${total} face(s) à retirer n'est retrouvée — la pièce a changé`]};
  }
  if(miss)warnings.push(`${miss} face(s) à retirer introuvable(s) sur la pièce courante`);
  f._m={m:entries.length,t:total};
  const freeHs=list=>list.forEach(e=>{try{if(e&&e.h)e.h.delete();}catch(e2){}});
  const run=list=>{
    if(!list.length)throw new Error('aucune face retrouvable');
    return occCoqueRecettes(result,list,t);
  };
  const dropShape=s=>{try{if(s&&s.shape)s.shape.delete();}catch(e){}};
  let r=null,echec=null;
  try{r=run(entries);}catch(e){echec=e;}
  if(!r){
    // Isolation : comme le dépouillage, on cherche quelles faces le moteur refuse.
    const garde=[];
    for(const e of entries){
      try{const tst=run(garde.concat([e]));dropShape(tst);garde.push(e);}catch(e2){/* écartée */}
    }
    if(!garde.length){
      freeHs(entries);
      const m=echec&&echec.message||echec;
      return{shape:result,warnings:[`coque impossible — ${m}. Essayez une paroi plus fine ou une autre face d'ouverture.`],fatal:true};
    }
    r=run(garde);
    f._m={m:garde.length,t:total};
    warnings.push(`coque partielle : ${garde.length}/${total} face(s) retirée(s), `+
      `${total-garde.length} écartée(s) par le moteur`);
  }
  if(r.ecart>0.02)warnings.push('paroi tenue à '+r.ecart.toFixed(2).replace('.',',')+' mm près au ras des ouvertures');
  try{
    const s=occPlisReparer(r.shape,warnings,'coque'); // V0.76.2 : paroi intérieure repliée (vrille)
    let out=s;
    try{out=occUnify(s);}catch(e){}
    if(out!==s){try{s.delete();}catch(e){}}
    freeHs(entries);
    try{result.delete();}catch(e){}
    return{shape:out,warnings};
  }catch(e){
    freeHs(entries);
    return{shape:result,warnings:[`coque impossible (${(e&&e.message)||e})`],fatal:true};
  }
}
