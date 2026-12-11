let occLive=null; // solide BRep affiché conservé pour le picking d'arêtes exact
function occDropLive(){if(occLive){try{occLive.shape.delete();}catch(e){}
  try{if(occLive.shapeFao)occLive.shapeFao.delete();}catch(e){}
  (occLive.preThr||[]).forEach(p=>{try{p.shape.delete();}catch(e){}});occLive=null;}}
/* ---------- déplacement d'une face (push/pull) ----------
   Principe retenu après mesure : on ne cherche pas la primitive « déplacement » du noyau
   (BRepFeat_MakeDPrism existe mais sa signature Web est ambiguë et son résultat peut être
   vide), on fait ce que fait l'utilisateur avec deux opérations que le moteur maîtrise déjà
   et qui sont vérifiées : extruder la face le long de sa normale SORTANTE, puis FUSIONNER
   (la face sort) ou SOUSTRAIRE (la face rentre). Mesuré sur une boîte 100x60x40 :
   +10 sur +X -> 110x60x40, -10 -> 90x60x40, +15 sur +Y -> 100x75x40. */

function occFaceOutNormal(f){
  // Normale SORTANTE d'une face d'un solide. La normale géométrique de BRepAdaptor ne suffit
  // pas : sur une boîte, les deux faces opposées ont la MÊME normale géométrique, et c'est
  // l'orientation de la face qui dit laquelle pointe dehors. Orientation_1() renvoie un objet
  // enum : la comparaison doit être une identité stricte, pas une comparaison de texte.
  try{
    const ad=new occt.BRepAdaptor_Surface_2(f,true);
    let n=null;
    try{
      const gt=ad.GetType();
      if(gt===occt.GeomAbs_SurfaceType.GeomAbs_Plane){
        const q=ad.Plane(),a=q.Axis();n=occXyz(a.Direction());occFree(a);occFree(q);
      }else if(gt===occt.GeomAbs_SurfaceType.GeomAbs_Cylinder){
        const q=ad.Cylinder(),a=q.Axis();n=occXyz(a.Direction());occFree(a);occFree(q);
      }
    }catch(e){}
    if(!n){try{ad.delete();}catch(e){}return null;}
    let rev=false;
    try{rev=(f.Orientation_1()===occt.TopAbs_Orientation.TopAbs_REVERSED);}catch(e){}
    try{ad.delete();}catch(e){}
    const s=rev?-1:1;
    const L=Math.hypot(n[0],n[1],n[2]);
    if(!(L>1e-9))return null;
    return [n[0]*s/L,n[1]*s/L,n[2]*s/L];
  }catch(e){return null;}
}
function occFaceBox(f){
  // Centre et dimensions d'une face : la signature qui permet de la retrouver au rejeu.
  // V0.99.65 : face SANS triangles (solide neuf d'un rejeu, d'une suppression, d'un worker) → boîte
  // EXACTE (AddOptimal). Le Add classique y gonfle les pôles des surfaces libres (STEP) : la même
  // face paraissait décalée de 2 à 3 mm par rapport à la boîte mémorisée au clic (faite sur les
  // triangles), et la suppression de face ne la retrouvait plus (constat de Fred, STEP.conceptcad).
  try{
    const b=new occt.Bnd_Box_1();
    const tri=typeof occFaceMaillee!=='function'||occFaceMaillee(f); // 20-25
    // V1.7.16 : boîte exacte d'une face déjà mesurée (même empreinte) reprise de la mémoire
    const cle=tri||typeof occFaceEmpreinte!=='function'?null:occBoiteCle(occFaceEmpreinte(f));
    const vu=cle&&OCC_BOITES.get(cle);
    if(vu){b.delete();OCC_BOITES.delete(cle);OCC_BOITES.set(cle,vu);return{pos:vu.pos.slice(),dim:vu.dim.slice()};}
    if(tri)occt.BRepBndLib.Add(f,b,true);
    else{try{occt.BRepBndLib.AddOptimal(f,b,false,false);}catch(e){occt.BRepBndLib.Add(f,b,true);}}
    const a=occXyz(b.CornerMin()),z=occXyz(b.CornerMax());
    const out={pos:[(a[0]+z[0])/2,(a[1]+z[1])/2,(a[2]+z[2])/2],dim:[z[0]-a[0],z[1]-a[1],z[2]-a[2]]};
    b.delete();
    if(cle){OCC_BOITES.set(cle,{pos:out.pos.slice(),dim:out.dim.slice()});if(OCC_BOITES.size>OCC_BOITES_MAX)OCC_BOITES.delete(OCC_BOITES.keys().next().value);}
    return out;
  }catch(e){return null;}
}
/* V1.7.16 — boîtes exactes gardées (Carter Droit, Fred : « la suppression calcule longtemps pour des fois
   rien supprimer »). La boîte exacte d'une face sans triangles (AddOptimal) coûte ~4 ms, 26 ms pour une
   surface libre de STEP ; les noms d'une suppression de face (photo de l'entrée, puis noms rendus à la
   sortie) la demandaient pour chacune des 2 155 faces, deux fois : 25 s d'écran figé pour 3 s de calcul.
   Une face que l'opération n'a pas touchée a la même géométrie avant et après : sa boîte est reprise par
   son EMPREINTE, celle des facettes gardées (20-25 : surface, bornes, tolérance, points de la surface et de
   chaque arête du contour). Une face retouchée change d'empreinte : boîte recalculée. Même résultat. */
const OCC_BOITES=new Map(),OCC_BOITES_MAX=60000;
function occBoiteCle(e){
  // empreinte (longue) → clé courte : deux hachages de 32 bits + longueur (une collision ≈ 1e-10 pour 60 000 faces).
  // Nombres à 12 chiffres : le solide rendu par le worker (BRep texte, 15 chiffres) diffère au 1e-15 près.
  if(!e)return null;
  e=e.split(';').map(t=>{const v=+t;return t!==''&&isFinite(v)&&/[.e]/.test(t)?(Math.abs(v)<1e-9?'0':v.toPrecision(12)):t;}).join(';');
  let a=2166136261,b=5381;
  for(let i=0;i<e.length;i++){const c=e.charCodeAt(i);a=Math.imul(a^c,16777619);b=(Math.imul(b,33)^c)|0;}
  return (a>>>0).toString(36)+'.'+(b>>>0).toString(36)+'.'+e.length;
}
function occFaceBoxLarge(f){
  // V1.4.3 : boîte RAPIDE qui contient la boîte exacte d'occFaceBox ([min, max]) ; null si illisible.
  // Pour écarter d'avance les faces hors jeu, jamais pour mesurer : la boîte exacte (AddOptimal)
  // d'une face sans triangles coûte ~1 ms, et les recherches la demandaient pour CHAQUE face du
  // solide (SIRAP-14-002 rejoué : 41 704 boîtes, 37 s). Add sans triangles prend les pôles des
  // surfaces (enveloppe) plus la tolérance ; avec triangles, comme occFaceBox. Marge de sûreté
  // en plus : jamais plus petite que la boîte exacte.
  try{
    const b=new occt.Bnd_Box_1();
    try{
      occt.BRepBndLib.Add(f,b,true);
      if(b.IsVoid())return null;
      const a=occXyz(b.CornerMin()),z=occXyz(b.CornerMax());
      const m=0.05+1e-4*Math.max(z[0]-a[0],z[1]-a[1],z[2]-a[2]);
      return [[a[0]-m,a[1]-m,a[2]-m],[z[0]+m,z[1]+m,z[2]+m]];
    }finally{b.delete();}
  }catch(e){return null;}
}
function occBoxDist(L,p){
  // distance du point p à la boîte L ([min, max]) : 0 dedans
  let s=0;
  for(let k=0;k<3;k++){const d=p[k]<L[0][k]?L[0][k]-p[k]:p[k]>L[1][k]?p[k]-L[1][k]:0;s+=d*d;}
  return Math.sqrt(s);
}
function occFaceRef(f){
  const n=occFaceOutNormal(f),b=occFaceBox(f);
  if(!n||!b)return null;
  return {pos:b.pos.map(v=>+v.toFixed(3)),dim:b.dim.map(v=>+v.toFixed(3)),n:n.map(v=>+v.toFixed(4))};
}
/* V1.7.47 (Fred, Carter Droit : « le carter reste long et lague ») : l'étendue d'une extrusion « à travers tout » se
   mesure sur toute la pièce (10 ms) ; la recherche d'une face la remesurait pour chaque candidate (482 → 5 s), deux
   fois après chaque modification dès qu'une cote 3D avait perdu ses faces. Une mesure par recherche suffit. */
let ANCRE_ETENDUES=null; // esquisse → étendues, le temps d'une recherche
function faceAnchorScore(c,ref){
  // Cohérence d'une face candidate avec l'ancre d'esquisse mémorisée : la face est-elle
  // (encore) celle que l'ancre désigne ? Test en 2D esquisse (insensible aux découpes
  // qui scindent en hauteur), comme xAnchorMatch — mais pour un CENTRE DE FACE, pas un
  // milieu d'arête. Score (plus petit = mieux) ou null si incohérent.
  try{
    const a=ref.anchor;if(!a)return null;
    const s=doc.sketches.find(k=>k.id===a.sk);if(!s)return null;
    let B;try{B=sketchBasis(s);}catch(e){return null;}
    const dx=c.b.pos[0]-B.o.x,dy=c.b.pos[1]-B.o.y,dz=c.b.pos[2]-B.o.z;
    const q=[dx*B.u.x+dy*B.u.y+dz*B.u.z,dx*B.v.x+dy*B.v.y+dz*B.v.z,dx*B.n.x+dy*B.n.y+dz*B.n.z];
    // Antériorité : la face doit appartenir à la tranche COURANTE de son extrusion
    // (suit les changements de hauteur — c'est tout l'objet de cette passe).
    let spans=ANCRE_ETENDUES&&ANCRE_ETENDUES.get(a.sk);
    if(!spans){
      spans=(doc.features||[]).filter(f=>f.type==='extrude'&&f.sketchId===a.sk&&f.visible!==false).map(f=>extrudeSpan(f));
      if(ANCRE_ETENDUES)ANCRE_ETENDUES.set(a.sk,spans);
    }
    if(spans.length&&!spans.some(d=>q[2]>=d.lo-1.5&&q[2]<=d.hi+1.5))return null;
    const P=s.points||{};
    if(a.t==='p'){
      const p=P[a.id];if(!p)return null;
      if(Math.hypot(q[0]-p.x,q[1]-p.y)>5.0)return null;
    }else{
      const e=(s.entities||[]).find(k=>k.id===a.id);
      if(!e||e.construction||e.ref)return null;
      let d2=1e18;
      if(e.t==='line'){const A0=P[e.p1],B0=P[e.p2];if(!A0||!B0)return null;d2=distSeg2(q[0],q[1],A0.x,A0.y,B0.x,B0.y);}
      else if(e.t==='circle'||e.t==='arc'){
        const C=P[e.pc];if(!C||!(e.r>0))return null;
        if(e.t==='arc'){const an=arcAngles(s,e);if(!an)return null;
          const TAU=Math.PI*2,rel=((Math.atan2(q[1]-C.y,q[0]-C.x)-an.a1)%TAU+TAU)%TAU;
          if(rel>an.a2-an.a1+0.05)return null;}
        d2=Math.abs(Math.hypot(q[0]-C.x,q[1]-C.y)-e.r);
      }else return null;
      if(d2>5.0)return null;
    }
    const dd=Math.abs(c.b.dim[0]-ref.dim[0])+Math.abs(c.b.dim[1]-ref.dim[1])+Math.abs(c.b.dim[2]-ref.dim[2]);
    if(dd>Math.max(2.0,0.35*(Math.abs(ref.dim[0])+Math.abs(ref.dim[1])+Math.abs(ref.dim[2]))))return null;
    const d=Math.hypot(c.b.pos[0]-ref.pos[0],c.b.pos[1]-ref.pos[1],c.b.pos[2]-ref.pos[2]);
    return 0.15*dd+0.02*d;
  }catch(e){return null;}
}
function occFindFace(shape,ref){
  // Retrouve sur le solide courant la face décrite par ref (centre + normale + dimensions).
  // Une sélection d'une seule face se fait d'un clic : 2 mm suffisent à la délimiter, et la
  // normale doit rester compatible (sinon on déplacerait la face d'en face).
  // Comme les congés : 2 passes avant de conclure (le triangle ⚠ n'arrive qu'après).
  // Passe 0 : ancre absente (anciens projets) → recalée sur ref.pos, comme les congés.
  // Passe 1 (antériorité/suivi) : cohérence d'ancre, puis identité normale+dims sans
  //   ambiguïté — suit les éditions amont (ex. hauteur d'extrusion changée) même quand
  //   le centre a bougé de loin.
  // Passe 2 (proximité) : comportement historique, couperet 2,5 mm.
  if(!shape||!ref)return null;
  // Le nom d'abord (20-05) : la position n'est que le repli, et le moyen de nommer une référence neuve
  const parNom=nomsRefFace(shape,ref);if(parNom)return parNom;
  const g=occFindFace0(shape,ref);
  nomsRefNote(shape,ref,g);
  return g;
}
function occFindFace0(shape,ref){
  const et0=ANCRE_ETENDUES;ANCRE_ETENDUES=new Map();
  try{return occFindFace1(shape,ref);}finally{ANCRE_ETENDUES=et0;}
}
function occFindFace1(shape,ref){
  if(!ref.anchor){try{const a0=xAnchorFor(ref.pos);if(a0)ref.anchor=a0;}catch(e){}}
  const SH=occt.TopAbs_ShapeEnum.TopAbs_SHAPE;
  const ex=new occt.TopExp_Explorer_2(shape,occt.TopAbs_ShapeEnum.TopAbs_FACE,SH);
  const cands=[];
  while(ex.More()){
    const f=occFaceCur(ex);
    // V1.4.3 : normale d'abord, boîte exacte seulement pour les faces bien orientées (même tri qu'avant)
    const n=occFaceOutNormal(f);
    const dot=n?n[0]*ref.n[0]+n[1]*ref.n[1]+n[2]*ref.n[2]:-2;
    const b=n&&dot>=0.9?occFaceBox(f):null;
    if(b&&n){
      cands.push({f,b,n});
    }else if(n&&dot<0.9){try{f.delete();}catch(e){}}
    else occFree(f);
    ex.Next();
  }
  try{ex.delete();}catch(e){}
  const drop=c=>{try{c.f.delete();}catch(e){}};
  const ddOf=c=>Math.abs(c.b.dim[0]-ref.dim[0])+Math.abs(c.b.dim[1]-ref.dim[1])+Math.abs(c.b.dim[2]-ref.dim[2]);
  // Passe 1a : cohérence d'ancre (précis, suit les esquisses).
  if(ref.anchor){
    let best=null,bs=1e18;
    for(const c of cands){
      const s=faceAnchorScore(c,ref);
      if(s==null)continue;
      if(s<bs){bs=s;best=c;}
    }
    if(best){cands.forEach(c=>{if(c!==best)drop(c);});return best.f;}
  }
  // Passe 1b : identité sans ambiguïté (normale déjà filtrée + dims proches + un seul
  // candidat) — couvre les grandes faces loin de toute entité d'esquisse, dont l'ancre
  // est introuvable, après de gros déplacements.
  {
    const uniq=cands.filter(c=>{
      for(let i=0;i<3;i++){if(Math.abs(c.b.dim[i]-ref.dim[i])>Math.max(1.5,0.25*Math.abs(ref.dim[i])))return false;}
      return true;
    });
    if(uniq.length===1){const w=uniq[0];cands.forEach(c=>{if(c!==w)drop(c);});return w.f;}
  }
  // Passe 2 (proximité, comportement historique inchangé).
  let best=null,bn=-2;
  for(const c of cands){
    const d=Math.hypot(c.b.pos[0]-ref.pos[0],c.b.pos[1]-ref.pos[1],c.b.pos[2]-ref.pos[2]);
    const sc=d+0.1*ddOf(c);
    if(sc<bn||best===null){if(sc<1e5){bn=sc;best=c;}}
  }
  cands.forEach(c=>{if(!best||c!==best)drop(c);});
  if(best&&bn>2.5){drop(best);return null;} // trop loin : on préfère échouer que viser une autre face
  return best?best.f:null;
}
/* ---------- déplacement de face façon « Appuyer/Tirer » (V0.34.0) ----------
   Une face déplacée garde ses LIMITES sur les faces voisines : une voisine inclinée
   (dépouille, chanfrein) est prolongée ou rognée jusqu'à la face déplacée, au lieu d'une
   marche verticale ; une face cylindrique change de RAYON (même axe) au lieu d'être
   extrudée le long de son axe, et un cône coaxial à son extrémité (pointe de foret,
   fraisure) suit le nouveau rayon. Mesuré (volumes exacts) : tronc de pyramide ±10,
   chanfrein ±5, trou débouchant Ø10 → Ø6 / Ø14, bossage R10 → R13 / R7, trou borgne à
   pointe 118° et fraisure 90° agrandis et réduits, dessus en L, bossage à dessus incliné. */
function occDot3(u,v){return u[0]*v[0]+u[1]*v[1]+u[2]*v[2];}
function occSub3(u,v){return [u[0]-v[0],u[1]-v[1],u[2]-v[2]];}
function occCross3(u,v){return [u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];}
function occSurfDesc(f){
  // Surface porteuse d'une face, pour dire si deux faces sont « sur la même surface » :
  // plan {k:'pl',n,p} ; cylindre {k:'cy',a,p,r,X,Y,direct,u0..v1} ; cône {k:'co',a,apex,semi}.
  let ad=null;
  try{
    ad=new occt.BRepAdaptor_Surface_2(f,true);
    const T=occt.GeomAbs_SurfaceType,gt=ad.GetType();
    const V=occXyz;
    if(gt===T.GeomAbs_Plane){
      const pl=ad.Plane(),ax=pl.Axis();
      try{return {k:'pl',n:V(ax.Direction()),p:V(ax.Location())};}finally{occFree(ax);occFree(pl);}
    }
    if(gt===T.GeomAbs_Cylinder){
      const cy=ad.Cylinder(),pos=cy.Position();
      try{return {k:'cy',a:V(pos.Direction()),p:V(pos.Location()),r:cy.Radius(),X:V(pos.XDirection()),Y:V(pos.YDirection()),direct:pos.Direct(),
        u0:ad.FirstUParameter(),u1:ad.LastUParameter(),v0:ad.FirstVParameter(),v1:ad.LastVParameter()};}finally{occFree(pos);occFree(cy);}
    }
    if(gt===T.GeomAbs_Cone){
      const co=ad.Cone(),pc=co.Position();
      try{return {k:'co',a:V(pc.Direction()),apex:V(co.Apex()),semi:co.SemiAngle()};}finally{occFree(pc);occFree(co);}
    }
    return {k:'?'};
  }catch(e){return {k:'?'};}
  finally{try{if(ad)ad.delete();}catch(e){}}
}
function occSameSurf(a,b){
  const tol=1e-4;
  if(!a||!b||a.k!==b.k)return false;
  if(a.k==='pl')return Math.abs(Math.abs(occDot3(a.n,b.n))-1)<1e-7&&Math.abs(occDot3(occSub3(b.p,a.p),a.n))<tol;
  if(a.k==='cy'){
    if(Math.abs(Math.abs(occDot3(a.a,b.a))-1)>1e-7||Math.abs(a.r-b.r)>tol)return false;
    const w=occSub3(b.p,a.p),t=occDot3(w,a.a);
    return Math.hypot(w[0]-t*a.a[0],w[1]-t*a.a[1],w[2]-t*a.a[2])<tol;
  }
  return false;
}
function occSubShapes(sh,kind){
  const out=[];
  const ex=new occt.TopExp_Explorer_2(sh,occt.TopAbs_ShapeEnum[kind],occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
  while(ex.More()){out.push(kind==='TopAbs_FACE'?occFaceCur(ex):ex.Current());ex.Next();}
  try{ex.delete();}catch(e){}
  return out;
}
function occFacesTouching(faces,group){
  // Faces de `faces` (hors `group`) qui partagent une arête avec une face de `group`.
  const ge=[];group.forEach(g=>occSubShapes(g,'TopAbs_EDGE').forEach(e=>ge.push(e)));
  const out=faces.filter(f=>{
    if(group.some(g=>g.IsSame(f)))return false;
    const fe=occSubShapes(f,'TopAbs_EDGE');
    const ok=fe.some(e=>ge.some(x=>x.IsSame(e)));
    occDispose(fe);return ok;
  });
  occDispose(ge);
  return out;
}
function occMoveFaceRuledTool(shape,face,n,dist){
  // Outil d'un déplacement de face PLANE dont les voisines sont inclinées ET tangentes entre
  // elles (V0.40.1, Barquette : coins arrondis d'une extrusion à dépouille), cas où la reprise
  // par Defeaturing échoue. Le contour de la face est relevé de |dist| le long de u =
  // n·signe(dist), chaque bord suivant le prolongement EXACT de sa voisine :
  // - surface d'extrusion (coin d'une dépouille DraftAngle = cylindre OBLIQUE, pas un cône)
  //   ou cylindre : bord translaté le long de la génératrice ;
  // - cône : bord mis à l'échelle depuis le sommet ;
  // - plan : segment entre les sommets relevés de ses deux voisins (deux plans voisins :
  //   sommet relevé le long de leur droite commune).
  // L'outil est le volume fermé entre l'ancien et le nouveau contour (parois cousues).
  // Retourne l'outil (à libérer) ou null : face à trou, voisine d'un autre type (B-spline,
  // congé tangent à la face), génératrice parallèle à la face, sommets incohérents.
  const L=Math.abs(dist),sg=dist>0?1:-1,u=n.map(x=>x*sg);
  const bin=[];
  const V3=p=>[p.X(),p.Y(),p.Z()];
  const add=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
  try{
    {const ws=occSubShapes(face,'TopAbs_WIRE'),nw=ws.length;occDispose(ws);if(nw!==1)return null;}
    const T=occt.GeomAbs_SurfaceType;
    const ow=occBinPush(bin,occt.BRepTools.OuterWire(face));
    const wx=occBinPush(bin,new occt.BRepTools_WireExplorer_3(ow,face));
    const it=[];
    for(;wx.More();wx.Next()){
      const e=occBinPush(bin,occEdgeCur(wx));
      const v0=V3(occBinPush(bin,occt.BRep_Tool.Pnt(occBinPush(bin,wx.CurrentVertex()))));
      const fl=occEdgeFaces(shape,e);fl.forEach(x=>bin.push(x.f));
      const o=fl.find(x=>!x.f.IsSame(face));
      if(!o)return null;
      const ad=occBinPush(bin,new occt.BRepAdaptor_Surface_2(o.f,true)),gt=ad.GetType();
      let r;
      if(gt===T.GeomAbs_Plane){
        const ca=occBinPush(bin,new occt.BRepAdaptor_Curve_2(e));
        if(ca.GetType()!==occt.GeomAbs_CurveType.GeomAbs_Line)return null;
        r={k:'pl',n:V3(occBinPush(bin,occBinPush(bin,occBinPush(bin,ad.Plane()).Axis()).Direction()))};
      }else if(gt===T.GeomAbs_SurfaceOfExtrusion||gt===T.GeomAbs_Cylinder){
        let d=V3(occBinPush(bin,gt===T.GeomAbs_Cylinder?occBinPush(bin,occBinPush(bin,ad.Cylinder()).Axis()).Direction():ad.Direction()));
        const du=occDot3(d,u);
        if(Math.abs(du)<1e-3)return null;
        r={k:'tr',d:d.map(x=>x*L/du),dv:L/du,f:o.f}; // relève exactement de L le long de u
      }else if(gt===T.GeomAbs_Cone){
        r={k:'ap',a:V3(occBinPush(bin,occBinPush(bin,ad.Cone()).Apex()))};
      }else return null;
      it.push({e,v0,r});
    }
    const N=it.length;
    if(N<2)return null;
    // Relèvement d'un sommet par la règle d'une voisine (null pour un plan seul).
    const lift=(r,v)=>{
      if(r.k==='tr')return add(v,r.d,1);
      if(r.k==='ap'){const w=occSub3(v,r.a),wu=occDot3(w,u);if(Math.abs(wu)<1e-6)return null;return add(r.a,w,1+L/wu);}
      return null;
    };
    const tolV=Math.max(1e-4,L*1e-5);
    const V1=[];
    for(let k=0;k<N;k++){
      const a=it[(k+N-1)%N].r,b=it[k].r,v=it[k].v0;
      const c=[lift(a,v),lift(b,v)].filter(Boolean);
      let q;
      if(c.length){
        if(c.length===2&&Math.hypot(...occSub3(c[0],c[1]))>tolV)return null;
        q=c[0];
      }else{
        // deux plans : droite commune (ou, plans parallèles, ligne de plus grande pente)
        let d=[a.n[1]*b.n[2]-a.n[2]*b.n[1],a.n[2]*b.n[0]-a.n[0]*b.n[2],a.n[0]*b.n[1]-a.n[1]*b.n[0]];
        if(Math.hypot(...d)<1e-6)d=add(u,a.n,-occDot3(u,a.n));
        const du=occDot3(d,u);
        if(Math.abs(du)<1e-3)return null;
        q=add(v,d,L/du);
      }
      V1.push(q);
    }
    // Parois construites sur la géométrie de leur voisine (un outil réglé ThruSections ne
    // donne que des B-splines, que l'unification ne recolle pas aux parois d'origine) :
    // plan → face plane, extrusion/cylindre → prisme de l'arête, cône → face réglée.
    const P3=q=>occBinPush(bin,new occt.gp_Pnt_3(q[0],q[1],q[2]));
    const sew=occBinPush(bin,new occt.BRepBuilderAPI_Sewing(Math.max(1e-5,tolV),true,true,true,false));
    sew.Add(face);
    const mw=occBinPush(bin,new occt.BRepBuilderAPI_MakeWire_1());
    for(let k=0;k<N;k++){
      const {e,r}=it[k],p0=V1[k],p1=V1[(k+1)%N];
      let ne,side;
      if(r.k==='pl'){
        ne=occBinPush(bin,new occt.BRepBuilderAPI_MakeEdge_3(P3(p0),P3(p1))).Edge();
        const pg=occBinPush(bin,new occt.BRepBuilderAPI_MakePolygon_1());
        [it[k].v0,it[(k+1)%N].v0,p1,p0].forEach(q=>pg.Add_1(P3(q)));pg.Close();
        const mf=occBinPush(bin,new occt.BRepBuilderAPI_MakeFace_15(occBinPush(bin,pg.Wire()),true));
        if(!mf.IsDone())return null;
        side=mf.Face();
      }else{
        const t=occBinPush(bin,new occt.gp_Trsf_1());
        if(r.k==='tr')t.SetTranslation_1(occBinPush(bin,new occt.gp_Vec_4(r.d[0],r.d[1],r.d[2])));
        else t.SetScale(P3(r.a),1+L/occDot3(occSub3(it[k].v0,r.a),u));
        const tb=occBinPush(bin,new occt.BRepBuilderAPI_Transform_2(e,t,true));
        ne=occCastLibre(tb.Shape(),c=>occt.TopoDS.Edge_1(c));
        if(r.k==='tr'){
          // Sur la SURFACE MÊME de la voisine (rectangle UV : arête iso-V, V le long de la
          // génératrice unitaire) : l'unification la recolle alors à la voisine, sans couture.
          try{
            const loc=occBinPush(bin,new occt.TopLoc_Location_1());
            const hs=occBinPush(bin,occt.BRep_Tool.Surface_1(r.f,loc));
            const g=occBinPush(bin,new occt.BRepAdaptor_Curve2d_2(e,r.f));
            const q0=occBinPush(bin,g.Value(g.FirstParameter())),q1=occBinPush(bin,g.Value(g.LastParameter()));
            if(loc.IsIdentity()&&Math.abs(q0.Y()-q1.Y())<1e-9){
              const v0=q0.Y(),v1=v0+r.dv;
              const mf=occBinPush(bin,new occt.BRepBuilderAPI_MakeFace_14(hs,Math.min(q0.X(),q1.X()),Math.max(q0.X(),q1.X()),Math.min(v0,v1),Math.max(v0,v1),1e-7));
              if(mf.IsDone())side=mf.Face();
            }
          }catch(x){side=null;}
          if(!side)side=occBinPush(bin,new occt.BRepPrimAPI_MakePrism_1(e,occBinPush(bin,new occt.gp_Vec_4(r.d[0],r.d[1],r.d[2])),false,true)).Shape();
        }else side=occt.BRepFill.Face(e,ne);
      }
      bin.push(ne);bin.push(side);
      mw.Add_1(ne);
      if(!mw.IsDone())return null;
      sew.Add(side);
    }
    const mf1=occBinPush(bin,new occt.BRepBuilderAPI_MakeFace_15(occBinPush(bin,mw.Wire()),true));
    if(!mf1.IsDone())return null;
    sew.Add(occBinPush(bin,mf1.Face()));
    sew.Perform(occBinPush(bin,new occt.Handle_Message_ProgressIndicator_1()));
    if(sew.NbFreeEdges()>0)return null;
    const ex=occBinPush(bin,new occt.TopExp_Explorer_2(occBinPush(bin,sew.SewedShape()),occt.TopAbs_ShapeEnum.TopAbs_SHELL,occt.TopAbs_ShapeEnum.TopAbs_SHAPE));
    if(!ex.More())return null;
    const ms=occBinPush(bin,new occt.BRepBuilderAPI_MakeSolid_1());
    ms.Add(occBinPush(bin,occShellCur(ex)));
    let out=occBinPush(bin,ms.Solid());
    const gp=occBinPush(bin,new occt.GProp_GProps_1());occt.BRepGProp.VolumeProperties_1(out,gp,false,false,false);
    if(gp.Mass()<0)out=occBinPush(bin,out.Reversed());
    // copie SANS dupliquer la géométrie : les coins gardent la surface de leur voisine
    {const cb=occBinPush(bin,new occt.BRepBuilderAPI_Copy_2(out,false,false));out=cb.Shape();}
    if(!out||out.IsNull()||!occCoqueValide(out)){try{if(out)out.delete();}catch(e){}return null;}
    return out;
  }finally{occDispose(bin);}
}
function occMoveFaceOnce(shape,face,dist,warn){
  // Déplace UNE face de `dist` mm le long de sa normale sortante, ses limites SUIVANT les
  // faces voisines. dist > 0 : la face avance (matière ajoutée), dist < 0 : elle rentre.
  // Plan → plan parallèle ; cylindre → même axe, rayon ± dist (un alésage qui avance
  // RÉTRÉCIT, un arbre qui avance GROSSIT).
  // Méthode : un outil brut (prisme de la face, ou anneau entre l'ancien et le nouveau
  // rayon) est ajouté/retiré ; ses faces latérales qui ne prolongent AUCUNE voisine
  // d'origine sont ensuite retirées par BRepAlgoAPI_Defeaturing (occDeleteFacesOnce), qui
  // prolonge les voisines jusqu'à la face déplacée. Échec de cette reprise (voisine
  // tangente : congé) → résultat brut, bord droit, avec une alerte dans `warn`.
  const L=Math.abs(dist);
  if(!(L>1e-9))return occShapeCopy(shape);
  const sd=occSurfDesc(face);
  const bin=[],tmp=[];
  const all=occSubShapes(shape,'TopAbs_FACE');tmp.push(...all);
  const nomFace=nomsFaceDe(shape,face); // la face déplacée garde son nom : la nouvelle naît de l'outil
  try{
    let tool,nd;
    const group=[face];
    if(sd.k==='cy'){
      // Toutes les faces du même cylindre reliées à la face cliquée (un trou est souvent
      // fait de deux demi-cylindres) bougent ensemble.
      for(let grown=true;grown;){
        grown=false;
        occFacesTouching(all,group).forEach(f=>{if(occSameSurf(occSurfDesc(f),sd)){group.push(f);grown=true;}});
      }
      const ds=group.map(occSurfDesc);
      let du=0,v0=1e18,v1=-1e18;ds.forEach(d=>{du+=d.u1-d.u0;v0=Math.min(v0,d.v0);v1=Math.max(v1,d.v1);});
      if(!(v1-v0>1e-9))throw new Error('cylindre sans hauteur');
      // Normale sortante : radiale vers l'extérieur pour un repère direct et une face non
      // inversée (arbre, bossage), vers l'axe sinon (alésage).
      const rev=face.Orientation_1()===occt.TopAbs_Orientation.TopAbs_REVERSED;
      const sOut=(sd.direct?1:-1)*(rev?-1:1);
      const r2=sd.r+sOut*dist;
      if(!(r2>1e-6))throw new Error(`le rayon deviendrait nul ou négatif (${r2.toFixed(3)} mm)`);
      // Extrémité bordée par un CÔNE coaxial (pointe de foret, fraisure, chanfrein de
      // bossage) : l'anneau est prolongé au-delà, puis rogné par le cône prolongé — le
      // cône suit alors le nouveau rayon au lieu de laisser une marche.
      const vm=(v0+v1)/2,clips=[];
      occFacesTouching(all,group).forEach(f=>{
        const c=occSurfDesc(f);
        if(c.k!=='co'||Math.abs(Math.abs(occDot3(c.a,sd.a))-1)>1e-7)return;
        const w=occSub3(c.apex,sd.p),ta=occDot3(w,sd.a);
        if(Math.hypot(w[0]-ta*sd.a[0],w[1]-ta*sd.a[1],w[2]-ta*sd.a[2])>1e-4)return;
        const tg=Math.tan(Math.abs(c.semi));if(!(tg>1e-6))return;
        const o=c.a.map(x=>x*(c.semi>0?1:-1)); // sens d'ouverture du cône
        const b=occBoxMinMax(f),tc=occDot3(occSub3(b.lo.map((x,i)=>(x+b.hi[i])/2),sd.p),sd.a);
        const E=(Math.max(sd.r,r2)+L)/tg+L;
        if(tc>vm)v1+=E;else v0-=E;
        const rho=(vm-ta)*occDot3(o,sd.a)*tg; // rayon du cône prolongé à mi-hauteur de la face
        clips.push({apex:c.apex,ta,o,tg,inside:rho>sd.r});
      });
      // Anneau (ou secteur d'anneau pour un cylindre partiel) dans le repère du cylindre.
      const full=du>=2*Math.PI-1e-6;
      const u0=full?0:sd.u0,ang=full?2*Math.PI:(sd.u1-sd.u0);
      const X=[0,1,2].map(i=>Math.cos(u0)*sd.X[i]+Math.sin(u0)*sd.Y[i]);
      const D=[sd.X[1]*sd.Y[2]-sd.X[2]*sd.Y[1],sd.X[2]*sd.Y[0]-sd.X[0]*sd.Y[2],sd.X[0]*sd.Y[1]-sd.X[1]*sd.Y[0]];
      const H=v1-v0,vb=occDot3(D,sd.a)>0?v0:v1;
      const O=[0,1,2].map(i=>sd.p[i]+sd.a[i]*vb);
      const ax=occBinPush(bin,new occt.gp_Ax2_2(occBinPush(bin,new occt.gp_Pnt_3(O[0],O[1],O[2])),
        occBinPush(bin,new occt.gp_Dir_4(D[0],D[1],D[2])),occBinPush(bin,new occt.gp_Dir_4(X[0],X[1],X[2]))));
      const cyl=r=>occBinPush(bin,occBinPush(bin,new occt.BRepPrimAPI_MakeCylinder_4(ax,r,H,ang)).Shape());
      tool=occCut(cyl(Math.max(sd.r,r2)),cyl(Math.min(sd.r,r2)));
      clips.forEach(c=>{
        const far=Math.max(Math.abs(c.ta-v0),Math.abs(c.ta-v1))+10;
        const cax=occBinPush(bin,new occt.gp_Ax2_3(occBinPush(bin,new occt.gp_Pnt_3(c.apex[0],c.apex[1],c.apex[2])),occBinPush(bin,new occt.gp_Dir_4(c.o[0],c.o[1],c.o[2]))));
        const cs=occBinPush(bin,occBinPush(bin,new occt.BRepPrimAPI_MakeCone_3(cax,0,far*c.tg,far)).Shape());
        const t2=c.inside?occCommon(tool,cs):occCut(tool,cs);
        try{tool.delete();}catch(e){}
        tool=t2;
      });
      nd=Object.assign({},sd,{r:r2});
    }else{
      const n=occFaceOutNormal(face);
      if(!n||sd.k!=='pl')throw new Error('face non plane/cylindrique');
      // Le prisme part du CÔTÉ DE LA DISTANCE : vers l'extérieur si la face avance, vers
      // l'intérieur si elle rentre. Extruder toujours vers l'extérieur et soustraire ne retire
      // aucune matière (le prisme est alors dans le vide) : le solide restait inchangé.
      const vec=occBinPush(bin,new occt.gp_Vec_4(n[0]*dist,n[1]*dist,n[2]*dist));
      const pr=occBinPush(bin,new occt.BRepPrimAPI_MakePrism_1(face,vec,false,true));
      tool=pr.Shape();
      nd={k:'pl',n,p:[0,1,2].map(i=>sd.p[i]+n[i]*dist)};
    }
    bin.push(tool);
    const out=dist>0?occFuse(shape,tool):occCut(shape,tool);
    // Un déplacement doit laisser UN corps, comme une addition : sans unification, la
    // fusion conserve les faces coplanaires du prisme et de la pièce d'origine (10 faces au
    // lieu de 6 sur une simple boîte), ce qui se voit : coutures, arêtes parasites, impression
    // de plusieurs morceaux. occUnify recolle les faces coplanaires — c'est déjà ce que fait
    // le chemin « add » d'une extrusion. Garde-fou : sur un raccord conique (fraisure
    // réduite), l'unification rend un solide invalide alors que la fusion brute est saine —
    // on garde alors la fusion brute.
    let res=out;
    try{
      const u=occUnify(occShapeCopy(out));
      if(u&&!u.IsNull()&&(occCoqueValide(u)||!occCoqueValide(out))){try{out.delete();}catch(e){}res=u;}
      else if(u)try{u.delete();}catch(e){}
    }catch(e){}
    if(!res||res.IsNull())throw new Error('opération de déplacement impossible');
    nomsFaceSurSurface(res,nomFace,nd);
    // Reprise des limites : faces du résultat portées par une surface latérale de l'outil
    // qui ne prolonge aucune voisine d'origine (ou par la surface d'origine de la face :
    // un reste exposé est un débord de l'outil), et contenues dans l'outil.
    const nbF=occFacesTouching(all,group);
    const nb=nbF.map(occSurfDesc);
    const toolF=occSubShapes(tool,'TopAbs_FACE');tmp.push(...toolF);
    const sides=toolF.map(occSurfDesc).filter(d=>!occSameSurf(d,nd)&&!nb.some(x=>occSameSurf(x,d)));
    sides.push(sd);
    const tb=occBoxMinMax(tool),e=1e-3;
    const inTool=b=>b&&b.lo.every((v,i)=>v>=tb.lo[i]-e)&&b.hi.every((v,i)=>v<=tb.hi[i]+e);
    const resF=occSubShapes(res,'TopAbs_FACE');tmp.push(...resF);
    const extra=resF.filter(f=>sides.some(x=>occSameSurf(x,occSurfDesc(f)))&&inTool(occBoxMinMax(f)));
    if(!extra.length)return res;
    try{
      const snap=nomsInstantane(res);
      const fx=occDeleteFacesOnce(res,extra);
      nomsCompleter(fx,null,snap);
      try{res.delete();}catch(e2){}
      return fx;
    }catch(e2){
      // Voisines tangentes entre elles (coins arrondis d'une extrusion à dépouille) : leurs
      // surfaces prolongées ne se coupent pas franchement et la reprise échoue. Repli : outil
      // réglé dont chaque bord suit le prolongement exact de sa voisine.
      if(sd.k==='pl'){
        let dt=null;
        try{dt=occMoveFaceRuledTool(shape,face,nd.n,dist);}catch(e3){dt=null;}
        if(dt){
          try{
            const o2=dist>0?occFuse(shape,dt):occCut(shape,dt);
            let r2=o2;
            try{
              // copie sans dupliquer la géométrie : une surface partagée par la voisine et le
              // prolongement de son coin permet à l'unification de les recoller
              const cb=new occt.BRepBuilderAPI_Copy_2(o2,false,false),cs=nomsPartage(o2,cb.Shape());try{cb.delete();}catch(e){}
              const u=occUnify(cs);
              if(u&&!u.IsNull()&&(occCoqueValide(u)||!occCoqueValide(o2))){try{o2.delete();}catch(e){}r2=u;}
              else if(u)try{u.delete();}catch(e){}
            }catch(e){}
            if(r2&&!r2.IsNull()&&occCoqueValide(r2)){nomsFaceSurSurface(r2,nomFace,nd);try{res.delete();}catch(e){}return r2;}
            try{if(r2)r2.delete();}catch(e){}
          }catch(e3){}
          finally{try{dt.delete();}catch(e){}}
        }
      }
      if(warn)warn.push(`bord de la face non prolongé le long des voisines (${(e2&&e2.message)||e2} — congé tangent ?) : bord droit conservé`);
      return res;
    }
  }finally{
    occDispose(bin);occDispose(tmp);
  }
}
function mvRefs(f){
  // Faces visées par un déplacement : `faces` (multi-sélection, V0.21.6) ou l'ancienne
  // référence unique `ref` (documents antérieurs).
  if(f&&Array.isArray(f.faces)&&f.faces.length)return f.faces;
  return (f&&f.ref)?[f.ref]:[];
}
function occFaceTrack(face){
  // Signature de SUIVI d'une face entre deux déplacements successifs : déplacer une face
  // prolonge ou rogne ses voisines (centre et dimensions changent), mais une face plane
  // reste dans SON plan. On mémorise donc normale + plan + boîte d'origine.
  const n=occFaceOutNormal(face),b=occFaceBox(face);
  if(!n||!b)return null;
  const t={n,pos:b.pos,dim:b.dim,plane:false,d:0};
  try{
    const ad=new occt.BRepAdaptor_Surface_2(face,true);
    try{
      if(ad.GetType()===occt.GeomAbs_SurfaceType.GeomAbs_Plane){
        const l=occAvec(ad.Plane(),q=>occXyz(q.Location()));
        t.plane=true;t.d=n[0]*l[0]+n[1]*l[1]+n[2]*l[2];
      }
    }finally{try{ad.delete();}catch(e){}}
  }catch(e){}
  return t;
}
function occFindFaceTracked(shape,t){
  // Retrouve, après le déplacement d'une AUTRE face, la face suivie par occFaceTrack :
  // même normale, même plan (faces planes), et la boîte la plus proche du centre d'origine
  // (contenu = 0). Rien au-delà de 2,5 mm : on préfère échouer que viser une autre face.
  const ex=new occt.TopExp_Explorer_2(shape,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
  let best=null,bs=1e18;
  while(ex.More()){
    const f=occFaceCur(ex);ex.Next();
    let ok=false,sc=1e18;
    const n=occFaceOutNormal(f);
    if(n&&n[0]*t.n[0]+n[1]*t.n[1]+n[2]*t.n[2]>=0.999){
      const c=occFaceTrack(f);
      if(c&&(!t.plane||(c.plane&&Math.abs(c.d-t.d)<0.01))){
        let out=0;
        for(let i=0;i<3;i++){
          const lo=c.pos[i]-c.dim[i]/2,hi=c.pos[i]+c.dim[i]/2;
          const e=Math.max(0,lo-t.pos[i],t.pos[i]-hi);out+=e*e;
        }
        const dc=Math.hypot(c.pos[0]-t.pos[0],c.pos[1]-t.pos[1],c.pos[2]-t.pos[2]);
        sc=Math.sqrt(out)+1e-3*dc;
        ok=Math.sqrt(out)<=2.5;
      }
    }
    if(ok&&sc<bs){if(best)try{best.delete();}catch(e){}best=f;bs=sc;}
    else try{f.delete();}catch(e){}
  }
  try{ex.delete();}catch(e){}
  return best;
}
/* ---------- faces tangentes + décalage par le noyau (V0.45.1) ----------
   Fonction Face, case « Faces tangentes » : la face cliquée entraîne toutes celles qui la
   prolongent sans arête vive (parois, coins arrondis, congés, fond d'une poche). Ces faces,
   de n'importe quel type, sont décalées par BRepOffset_MakeOffset face par face (liaison
   maison CCFaceOffset, noyau OCCT 8 seulement) : décalage nul ailleurs, voisines prolongées
   ou rognées (jointure « intersection »). Barquette, intérieur (17 faces : 8 parois dont 4
   coins obliques, 8 congés du fond dont 4 B-splines, le fond) : +1 mm → +39 839 mm³ pour
   40 401 mm² de surface, en 0,25 s. Le noyau rend les faces non analytiques voisines en
   « surface décalée de 0 » (même géométrie) et un solide parfois invalide : ShapeFix le
   répare sans bouger les cotes. */
function occHasFaceOffset(){return !!(occt&&occt.CCFaceOffset);}
function occEdgeTangent(e,f1,f2){
  // Arête lisse entre f1 et f2 ? Drapeau du noyau d'abord ; s'il dit « vive » (souvent à
  // tort : coins d'une dépouille, congé sur congé), écart des normales mesuré à 25/50/75 %
  // de l'arête, comme occSharpEdges.
  try{if(occt.BRep_Tool.Continuity_1(e,f1,f2)!==occt.GeomAbs_Shape.GeomAbs_C0)return true;}catch(err){}
  const bin=[];
  try{
    const g1=occBinPush(bin,new occt.BRepAdaptor_Curve2d_2(e,f1)),g2=occBinPush(bin,new occt.BRepAdaptor_Curve2d_2(e,f2));
    const s1=occBinPush(bin,occt.BRep_Tool.Surface_1(f1,occBinPush(bin,new occt.TopLoc_Location_1())));
    const s2=occBinPush(bin,occt.BRep_Tool.Surface_1(f2,occBinPush(bin,new occt.TopLoc_Location_1())));
    const w0=g1.FirstParameter(),w1=g1.LastParameter();
    if(!(w1>w0))return false;
    for(const p of [0.25,0.5,0.75]){
      const q1=occBinPush(bin,g1.Value(w0+(w1-w0)*p)),q2=occBinPush(bin,g2.Value(w0+(w1-w0)*p));
      const n1=occSurfNormalAt(s1,q1.X(),q1.Y()),n2=occSurfNormalAt(s2,q2.X(),q2.Y());
      if(!n1||!n2)return false;
      const d=occDot3(n1,n2)/(Math.hypot(n1[0],n1[1],n1[2])||1)/(Math.hypot(n2[0],n2[1],n2[2])||1);
      const th=Math.acos(Math.max(-1,Math.min(1,d)))*180/Math.PI;
      if(Math.min(th,180-th)>=3)return false;
    }
    return true;
  }catch(err){return false;}
  finally{occDispose(bin);}
}
function occTangentChainIdx(faces,seeds){
  // Rangs (dans `faces`, les faces d'un solide dans l'ordre de l'explorateur) des faces
  // reliées aux germes par des arêtes tangentes, germes compris, triés.
  const edges=faces.map(()=>[]),bucket=new Map(),tmp=[];
  faces.forEach((f,i)=>{
    occSubShapes(f,'TopAbs_EDGE').forEach(e0=>{
      tmp.push(e0);
      try{
        const e=occt.TopoDS.Edge_1(e0);tmp.push(e);
        const ad=new occt.BRepAdaptor_Curve_2(e);
        const m=ad.Value((ad.FirstParameter()+ad.LastParameter())/2);
        const k=[m.X(),m.Y(),m.Z()].map(v=>Math.round(v*1e3)).join(',');
        try{m.delete();ad.delete();}catch(err){}
        edges[i].push({e,k});
        if(!bucket.has(k))bucket.set(k,[]);
        bucket.get(k).push({i,e});
      }catch(err){}
    });
  });
  const inChain=new Set(seeds.filter(i=>i>=0&&i<faces.length)),todo=[...inChain],seen=new Map();
  try{
    while(todo.length){
      const i=todo.pop();
      for(const a of edges[i]){
        for(const b of bucket.get(a.k)||[]){
          if(b.i===i||inChain.has(b.i)||!b.e.IsSame(a.e))continue;
          const pk=Math.min(i,b.i)+'/'+Math.max(i,b.i)+'/'+a.k;
          if(!seen.has(pk))seen.set(pk,occEdgeTangent(a.e,faces[i],faces[b.i]));
          if(seen.get(pk)){inChain.add(b.i);todo.push(b.i);}
        }
      }
    }
  }finally{occDispose(tmp);}
  return [...inChain].sort((a,b)=>a-b);
}
function occTangentChainOrds(shape,ords){
  const faces=occSubShapes(shape,'TopAbs_FACE');
  try{return occTangentChainIdx(faces,ords);}finally{occDispose(faces);}
}
function occShapeVolume(sh){
  const g=new occt.GProp_GProps_1();
  try{occt.BRepGProp.VolumeProperties_1(sh,g,false,false,false);return g.Mass();}
  finally{try{g.delete();}catch(e){}}
}
function occFaceArea(f){
  const g=new occt.GProp_GProps_1();
  try{occt.BRepGProp.SurfaceProperties_1(f,g,false,false);return g.Mass();}
  finally{try{g.delete();}catch(e){}}
}
function occShellToSolid(r){
  // V0.47.2 : le décalage du noyau peut rendre une COQUE fermée au lieu d'un solide. Elle a l'air
  // saine (valide, volume calculable), mais un outil sans solide ne retire rien : la soustraction
  // ne faisait rien, sans le dire. Retourne un solide (r est libéré) ou r tel quel s'il en a déjà un.
  const sol=occSubShapes(r,'TopAbs_SOLID');
  const nSol=sol.length;occDispose(sol);
  if(nSol)return r;
  const sh=occSubShapes(r,'TopAbs_SHELL');
  try{
    if(sh.length!==1)return r;
    const ms=new occt.BRepBuilderAPI_MakeSolid_1();
    let out=null;
    try{
      occAvec(occt.TopoDS.Shell_1(sh[0]),c=>ms.Add(c));
      const so=ms.Solid(),re=occShapeVolume(so)<0?so.Reversed():null;
      out=occShapeCopy(re||so);
      occFree(re);occFree(so);
    }finally{try{ms.delete();}catch(e){}}
    if(!out||out.IsNull()||!occCoqueValide(out))return r;
    try{r.delete();}catch(e){}
    return out;
  }finally{occDispose(sh);}
}
// ---------- Plis des faces décalées (V0.76.2) ----------
// Une face décalée de d est une surface « offset » de la face d'origine. Là où celle-ci est plus
// courbée que 1/d (rayon de courbure < d du côté du décalage), la surface décalée se retourne et
// se replie : une voile qui « vrille » hors de la pièce, alors que le solide reste valide et que
// le contrôle du volume passe. Cas typique : le bout d'un congé laissé par le noyau, petite face
// libre au bord ondulé (rayons de quelques centièmes de mm), décalée de quelques mm.
// Repérage : la normale de la surface décalée, mesurée par différences, s'oppose à celle de la
// surface d'origine au même (u,v). Réparation : la face repliée est rebouchée par une surface lisse
// tendue sur ses bords (justes, eux), tangente aux faces voisines, puis la pièce est recousue.
function occPlisFace(f){
  // → true si la face est une face décalée qui se replie quelque part.
  const bin=[];
  try{
    const hs=occBinPush(bin,occt.BRep_Tool.Surface_2(f)),S=hs.get();
    if(!S||occAvec(S.DynamicType(),t=>t.Name())!=='Geom_OffsetSurface')return false;
    const hb=occBinPush(bin,S.BasisSurface()),B=hb.get();
    const ad=occBinPush(bin,new occt.BRepAdaptor_Surface_2(f,true));
    const u0=ad.FirstUParameter(),u1=ad.LastUParameter(),v0=ad.FirstVParameter(),v1=ad.LastVParameter();
    if(!(u1>u0&&v1>v0))return false;
    let cls=null;
    try{cls=occBinPush(bin,new occt.IntTools_FClass2d(f,1e-7));}catch(e){cls=null;}
    const IN=occt.TopAbs_State.TopAbs_IN;
    const P=(G,u,v)=>occXyz(G.Value(u,v));
    const N=24,hu=(u1-u0)*1e-4,hv=(v1-v0)*1e-4;
    let bad=0;
    for(let a=0;a<=N;a++){
      for(let c=0;c<=N;c++){
        const u=u0+(u1-u0)*(1e-4+(1-2e-4)*a/N),v=v0+(v1-v0)*(1e-4+(1-2e-4)*c/N);
        if(cls){
          const q=new occt.gp_Pnt2d_3(u,v);
          let st;try{st=cls.Perform(q,false);}finally{try{q.delete();}catch(e){}}
          if(st!==IN)continue;
        }
        const no=occCross3(occSub3(P(S,u+hu,v),P(S,u-hu,v)),occSub3(P(S,u,v+hv),P(S,u,v-hv)));
        const nb=occCross3(occSub3(P(B,u+hu,v),P(B,u-hu,v)),occSub3(P(B,u,v+hv),P(B,u,v-hv)));
        if(occDot3(no,nb)<=0)bad++;
      }
    }
    return bad>0;
  }catch(e){return false;}
  finally{occDispose(bin);}
}
function occPlisRebouche(f,faces){
  // Surface lisse sur les bords de `f` (courbes refaites à neuf : celles de la face décalée ne se
  // laissent pas reprendre par le remplissage), TANGENTE à chaque face voisine (`faces` : toutes les
  // faces de la pièce) : points du bord pris sur la voisine, ordre G1. Sans tangence, le raccord
  // devenait une arête vive et la surface, tirée par des points proches du pli, bosselée (retour du
  // 09/11). Repli : bords seuls (C0). → face neuve (à libérer) ou null.
  const bin=[];
  const voisine=e=>{
    for(const h of faces){
      if(h.IsSame(f))continue;
      const es=occSubShapes(h,'TopAbs_EDGE');
      const ok=es.some(x=>x.IsSame(e));occDispose(es);
      if(ok)return h;
    }
    return null;
  };
  const essai=tangent=>{
    const mk=occBinPush(bin,new occt.BRepOffsetAPI_MakeFilling(3,15,2,false,1e-5,1e-4,1e-2,0.1,8,9));
    const es=occSubShapes(f,'TopAbs_EDGE');bin.push(...es);
    for(const e0 of es){
      const e=occBinPush(bin,occt.TopoDS.Edge_1(e0));
      if(occt.BRep_Tool.Degenerated(e))continue;
      const ad=occBinPush(bin,new occt.BRepAdaptor_Curve_2(e));
      const a=ad.FirstParameter(),c=ad.LastParameter(),n=24;
      const arr=occBinPush(bin,new occt.TColgp_Array1OfPnt_2(1,n+1));
      for(let k=0;k<=n;k++)occAvec(ad.Value(a+(c-a)*k/n),p=>arr.SetValue(k+1,p));
      const api=occBinPush(bin,new occt.GeomAPI_PointsToBSpline_2(arr,3,8,occt.GeomAbs_Shape.GeomAbs_C2,1e-6));
      const me=occBinPush(bin,new occt.BRepBuilderAPI_MakeEdge_24(occBinPush(bin,api.Curve())));
      mk.Add(occBinPush(bin,me.Edge()),occt.GeomAbs_Shape.GeomAbs_C0,true);
      if(!tangent)continue;
      const vh=voisine(e);if(!vh)continue;
      const V=occBinPush(bin,occt.TopoDS.Face_1(vh));
      const g=occBinPush(bin,new occt.BRepAdaptor_Curve2d_2(e,V));
      const a2=g.FirstParameter(),c2=g.LastParameter();
      for(let k=1;k<6;k++){const q=occBinPush(bin,g.Value(a2+(c2-a2)*k/6));mk.Add(q.X(),q.Y(),V,occt.GeomAbs_Shape.GeomAbs_G1);}
    }
    mk.Build();
    if(!mk.IsDone())return null;
    const nf=occShapeCopy(occBinPush(bin,mk.Shape()));
    if(!nf||nf.IsNull())return null;
    return nf;
  };
  try{
    try{const r=essai(true);if(r)return r;}catch(e){}
    try{return essai(false);}catch(e){return null;}
  }finally{occDispose(bin);}
}
function occPlisReparer(r,warnings,mot){
  mot=mot||'décalage';
  // Repère les faces décalées repliées de `r` et les rebouche. Rend `r` (inchangé) ou la pièce
  // réparée (`r` libéré). Une réparation qui ne donne pas un solide valide est abandonnée.
  const faces=occSubShapes(r,'TopAbs_FACE'),bin=[];
  try{
    const plis=new Set();
    faces.forEach((h,i)=>{if(occAvec(occt.TopoDS.Face_1(h),f=>occPlisFace(f)))plis.add(i);});
    if(!plis.size)return r;
    const neuves=new Map();
    for(const i of plis){
      const nf=occAvec(occt.TopoDS.Face_1(faces[i]),f=>occPlisRebouche(f,faces));
      if(!nf){warnings.push(mot+' : une face trop courbe pour cette distance se replie (vrille), réparation impossible');return r;}
      neuves.set(i,occBinPush(bin,nf));
    }
    for(const tol of [1e-4,1e-3,1e-2]){
      const sew=occBinPush(bin,new occt.BRepBuilderAPI_Sewing(tol,true,true,true,false));
      faces.forEach((h,i)=>sew.Add(neuves.get(i)||h));
      sew.Perform(occBinPush(bin,new occt.Message_ProgressRange_1()));
      if(sew.NbFreeEdges())continue;
      let s=occShapeCopy(occBinPush(bin,sew.SewedShape()));
      if(!s||s.IsNull())continue;
      s=occShellToSolid(s);
      const sol=occSubShapes(s,'TopAbs_SOLID'),nSol=sol.length;occDispose(sol);
      if(nSol!==1||!occCoqueValide(s)){occFree(s);continue;}
      occFree(r);
      warnings.push(`${mot} : ${plis.size} face(s) trop courbe(s) pour cette distance se repliaient — remplacée(s) par une surface lisse`);
      return s;
    }
    warnings.push(mot+' : une face trop courbe pour cette distance se replie (vrille), réparation impossible');
    return r;
  }catch(e){return r;}
  finally{occDispose(faces);occDispose(bin);}
}
function occOffsetFaces(shape,faces,dist,warnings,opt){
  opt=opt||{};
  // Décale `faces` (handles sur `shape`) de `dist` mm le long de la normale sortante, par le
  // noyau. Retourne la nouvelle forme, ou null (raison dans `warnings`). Contrôle du volume :
  // le noyau entraîne de lui-même les faces tangentes aux faces décalées ; la matière gagnée
  // (ou perdue) doit avoir le signe de `dist` et valoir à peu près l'aire de cette chaîne
  // × |dist| — sinon le résultat est refusé (solide retourné, faces mêlées…).
  const all=occSubShapes(shape,'TopAbs_FACE');
  let r=null;
  try{
    const idx=all.map((h,i)=>faces.some(f=>f.IsSame(h))?i:-1).filter(i=>i>=0);
    const area=occTangentChainIdx(all,idx).reduce((s,i)=>s+occFaceArea(all[i]),0);
    const o=new occt.CCFaceOffset();
    try{
      o.Init(shape,0,1e-6,opt.inter!==false,false,opt.join==null?2:opt.join,false);
      faces.forEach(f=>o.SetFace(f,dist));
      if(!o.MakeOffset()){warnings.push('décalage refusé par le noyau ('+(o.Message()||'erreur '+o.Error())+')');return null;}
      r=o.Shape();
    }finally{try{o.delete();}catch(e){}}
    if(!r||r.IsNull()){warnings.push('décalage : résultat vide');return null;}
    if(!occCoqueValide(r)){
      const fx=occCoqueRepare(r);
      try{r.delete();}catch(e){}
      r=fx;
      if(!r||!occCoqueValide(r)){warnings.push('décalage : solide invalide, même réparé');if(r)try{r.delete();}catch(e){}return null;}
    }
    r=occShellToSolid(r);
    r=occPlisReparer(r,warnings);
    const dv=occShapeVolume(r)-occShapeVolume(shape),ev=area*dist,q=ev?dv/ev:0;
    if(!(q>0.25&&q<4)){
      warnings.push(`décalage incohérent (volume ${dv>=0?'+':''}${dv.toFixed(0)} mm³ pour ${ev>=0?'+':''}${ev.toFixed(0)} attendus)`);
      try{r.delete();}catch(e){}
      return null;
    }
    return r;
  }finally{occDispose(all);}
}
function occApplyMoveFace(result,f){
  // Rejoue le déplacement d'une ou plusieurs faces. Retourne {shape,warnings} comme
  // occApplyXFillets. Les faces sont TOUTES retrouvées sur le solide d'entrée, puis
  // déplacées l'une après l'autre (même distance) : chacune est re-suivie sur le solide
  // déjà modifié (occFindFaceTracked) — deux faces voisines avancées ensemble donnent
  // ainsi un coin plein, pas une encoche entre deux prismes.
  // V0.45.1 : « Faces tangentes » (f.tangent) ou face ni plane ni cylindrique → toutes les
  // faces d'un coup par le noyau (occOffsetFaces), si le noyau sait le faire.
  const warnings=[];
  const dist=+f.dist||0;
  const refs=mvRefs(f);
  const lab=r=>'('+(r.pos||[]).map(v=>(+v).toFixed(1)).join(', ')+')';
  const found=refs.map(r=>{try{return r.n?occFindFace(result,r):occFindFaceAny(result,r);}catch(e){return null;}});
  const trk=found.map(h=>h?occFaceTrack(h):null);
  const drop=()=>found.forEach(h=>{if(h)try{h.delete();}catch(e){}});
  found.forEach((h,i)=>{if(!h)warnings.push(`face introuvable près de ${lab(refs[i])} — la pièce a changé`);});
  occNotePerdues(f,found); // ⚠ de l'arbre, « 🎯 Remplacer » de l'édition
  if(!found.some(Boolean)){drop();return {shape:result,warnings};}
  if(!dist){drop();return {shape:result,warnings:['distance nulle — aucun déplacement']};}
  let repli=null; // alerte du repli (faces tangentes laissées), dite seulement si la face a bougé
  {
    // Chaîne tangente : les faces ajoutées qui ne sont que l'autre moitié d'un même cylindre
    // (ou d'un même plan) ne comptent pas — ce cas reste au calcul historique.
    const all=occSubShapes(result,'TopAbs_FACE');
    let chain=[];
    try{
      const seeds=all.map((h,i)=>found.some(x=>x&&x.IsSame(h))?i:-1).filter(i=>i>=0);
      chain=f.tangent?occTangentChainIdx(all,seeds).map(i=>all[i]):seeds.map(i=>all[i]);
      const sd=found.filter(Boolean).map(occSurfDesc);
      const plain=sd.every(d=>d.k==='pl'||d.k==='cy')&&chain.every(h=>{const d=occSurfDesc(h);return sd.some(x=>occSameSurf(x,d));});
      if(!plain){
        if(!occHasFaceOffset()){
          if(!sd.every(d=>d.k==='pl'||d.k==='cy')){drop();return {shape:result,warnings:warnings.concat(['face ni plane ni cylindrique : décalage indisponible avec ce noyau (noyau OCCT 8 requis)']),fatal:true};}
          warnings.push('faces tangentes : décalage indisponible avec ce noyau — seules les faces cliquées bougent');
        }else{
          const wk=[];
          const r=occOffsetFaces(result,chain,dist,wk);
          if(r){
            drop();
            try{result.delete();}catch(e){}
            return {shape:r,warnings:warnings.concat(wk)};
          }
          // V0.94.3 — repli : le décalage du noyau porte sur TOUT le solide, et un seul endroit
          // délicat ailleurs dans la pièce suffit à le faire échouer (Support Pédale : 24 essais
          // sur 28 refusés, « résultat vide », « no parameter on edge »). La pièce restait alors
          // intacte : la fonction existait dans la timeline sans rien changer. Faces cliquées
          // planes ou cylindriques : on les pousse par le calcul historique (bords prolongés le
          // long des voisines), qui réussit dans ces cas ; seules les faces tangentes restent.
          if(!sd.every(d=>d.k==='pl'||d.k==='cy')){drop();return {shape:result,warnings:warnings.concat(wk),fatal:true};}
          if(chain.length>found.filter(Boolean).length)
            repli=('faces tangentes (congés, arrondis) non entraînées — le noyau a refusé de les décaler ('+(wk[0]||'raison inconnue')+') : seule'+(refs.length>1?'s les faces cliquées ont':' la face cliquée a')+' bougé');
        }
      }
    }finally{occDispose(all);}
  }
  let cur=result;
  try{
    // Un cylindre bouge en entier (ses demi-faces ensemble) : une 2ᵉ face cliquée sur le
    // MÊME cylindre est sautée, sinon son rayon changerait deux fois.
    const sds=found.map(h=>h?occSurfDesc(h):null);
    for(let i=0;i<found.length;i++){
      if(!found[i])continue;
      if(sds[i].k==='cy'&&sds.slice(0,i).some((d,j)=>found[j]&&occSameSurf(d,sds[i])))continue;
      let face=found[i],own=false;
      if(cur!==result){
        face=trk[i]?occFindFaceTracked(cur,trk[i]):null;own=true;
        if(!face){warnings.push(`face ${lab(refs[i])} perdue après le déplacement des précédentes`);continue;}
      }
      let s;
      try{s=occMoveFaceOnce(cur,face,dist,warnings);}
      finally{if(own)try{face.delete();}catch(e){}}
      if(cur!==result)try{cur.delete();}catch(e){}
      cur=s;
    }
  }catch(e){
    if(cur!==result)try{cur.delete();}catch(e2){}
    drop();
    return {shape:result,warnings:warnings.concat([`déplacement impossible (${(e&&e.message)||e})`]),fatal:true};
  }
  drop();
  if(cur!==result){try{result.delete();}catch(e){}if(repli)warnings.unshift(repli);}
  return {shape:cur,warnings};
}
function occBlendOfFace(face,shape,bodyId){
  // Congé ou chanfrein (fonction xfillet) qui a fait `face` : « Déplacer une face » change
  // alors sa TAILLE au lieu de pousser la face (comme Appuyer/Tirer de Fusion 360).
  // Les arêtes d'un congé ne sont gardées que par leur milieu d'arête VIVE d'origine (e.pos,
  // rafraîchi à chaque rejeu) : on les reconnaît par la géométrie.
  // Congé : face courbe de même rayon (cylindre, petit rayon d'un tore), l'arête vive à moins
  // de 2 r (r (1/sin(φ/2) − 1) pour un dièdre φ : 0,41 r à 90°). Chaîne tangente : les faces
  // voisines de même rayon sont parcourues jusqu'à celle qui borde une arête mémorisée.
  // Chanfrein : face plane qui ne contient pas l'arête vive (les deux voisines la contiennent)
  // et dont le pied de la perpendiculaire tombe dans la face.
  // → {feat, idx:[entrées], r, cham} ou null.
  const feats=tlActiveList().filter(f=>f.type==='xfillet'&&f.visible!==false&&Array.isArray(f.edges)&&
    (!bodyId||occBodyOfFeat(f)===bodyId));
  if(!feats.length||!face)return null;
  const T=occt.GeomAbs_SurfaceType;
  const blendR=f=>{
    let ad=null;
    try{
      ad=new occt.BRepAdaptor_Surface_2(f,true);
      const gt=ad.GetType();
      if(gt===T.GeomAbs_Plane){const ax=ad.Plane().Axis(),d=ax.Direction(),l=ax.Location();return {pl:true,n:[d.X(),d.Y(),d.Z()],p:[l.X(),l.Y(),l.Z()]};}
      if(gt===T.GeomAbs_Cylinder)return {r:ad.Cylinder().Radius()};
      if(gt===T.GeomAbs_Torus)return {r:ad.Torus().MinorRadius()};
      return {r:null}; // surface libre d'un congé de coin : rayon non lisible
    }catch(e){return null;}
    finally{try{if(ad)ad.delete();}catch(e){}}
  };
  const bin=[];
  const dist=(f,p)=>{
    const g=new occt.gp_Pnt_3(p[0],p[1],p[2]);bin.push(g);
    const v=new occt.BRepBuilderAPI_MakeVertex(g);bin.push(v);
    const vx=v.Vertex();bin.push(vx);
    const d=occFaceDist(vx,f);return d?d.d:1e18;
  };
  const test=(f,s)=>{
    let best=null;
    feats.forEach(F=>{
      const cham=!!F.chamfer;
      if(cham!==!!s.pl)return;
      F.edges.forEach((e,i)=>{
        if(!e||!Array.isArray(e.pos))return;
        const r=+e.r||+F.radius||0;if(!(r>0))return;
        let sc;
        if(cham){
          const dp=Math.abs(occDot3(occSub3(e.pos,s.p),s.n));
          if(dp<0.1*r||dp>1.5*Math.max(r,+F.cd2||0))return;
          const df=dist(f,e.pos);
          if(Math.abs(df-dp)>0.02*r+1e-3)return;
          sc=Math.abs(df-dp)/r;
        }else{
          if(s.r!=null&&Math.abs(s.r-r)>1e-3*Math.max(1,r))return;
          const df=dist(f,e.pos);
          if(df>2*r)return;
          sc=df/r;
        }
        if(!best||sc<best.sc)best={sc,F,i,r};
      });
    });
    return best;
  };
  try{
    const s0=blendR(face);if(!s0)return null;
    let hit=test(face,s0);
    if(!hit&&!s0.pl&&shape){
      // Chaîne tangente : de proche en proche par les faces courbes de même rayon.
      const all=occSubShapes(shape,'TopAbs_FACE');bin.push(...all);
      const me=all.find(f=>f.IsSame(face));
      if(me){
        const group=[me];
        for(let k=0;k<40&&!hit;k++){
          const nx=occFacesTouching(all,group).filter(f=>{const s=blendR(f);return s&&!s.pl&&(s.r==null||s0.r==null||Math.abs(s.r-s0.r)<1e-3*Math.max(1,s0.r));});
          if(!nx.length)break;
          for(const f of nx){group.push(f);hit=test(f,blendR(f));if(hit)break;}
        }
      }
    }
    if(!hit)return null;
    // Entrées en double (même arête, rayon égal) : toutes changent ensemble.
    const P=hit.F.edges[hit.i].pos;
    const idx=hit.F.edges.map((e,i)=>(e&&Array.isArray(e.pos)&&Math.hypot(e.pos[0]-P[0],e.pos[1]-P[1],e.pos[2]-P[2])<=0.75&&Math.abs((+e.r||+hit.F.radius||0)-hit.r)<1e-9)?i:-1).filter(i=>i>=0);
    return {feat:hit.F.id,idx,r:hit.r,cham:!!hit.F.chamfer};
  }catch(e){return null;}
  finally{occDispose(bin);}
}
/* ---------- suppression de faces (touche Suppr, façon Fusion) ----------
   BRepAlgoAPI_Defeaturing retire les faces visées et PROLONGE les faces voisines jusqu'à
   ce qu'elles se rejoignent : un congé supprimé redonne l'arête vive, un trou supprimé
   rebouche la face qui le portait. Mesuré : boîte 100x60x40 congée R10 sur une arête
   verticale, congé supprimé → 6 faces, 240 000 mm³ (la boîte d'origine, au mm³ près). */
function occSurfKind(f){
  try{
    const ad=new occt.BRepAdaptor_Surface_2(f,true);
    const gt=ad.GetType();try{ad.delete();}catch(e){}
    const T=occt.GeomAbs_SurfaceType;
    for(const k in T){if(T[k]===gt)return k.replace('GeomAbs_','');}
  }catch(e){}
  return '?';
}
function occFaceRefAny(f){
  // Référence durable de N'IMPORTE quelle face : celle du déplacement (plan/cylindre :
  // centre + normale + dimensions, suivie par les ancres d'esquisse), sinon centre +
  // dimensions + type de surface (tores et surfaces libres des congés de coin).
  const r=occFaceRef(f);if(r){r.st=occSurfKind(f);return r;}
  const b=occFaceBox(f);if(!b)return null;
  return {pos:b.pos.map(v=>+v.toFixed(3)),dim:b.dim.map(v=>+v.toFixed(3)),st:occSurfKind(f)};
}
function occNotePerdues(f,found){
  // Rangs des faces non retrouvées au dernier rejeu (f._perdues, non enregistré) : l'arbre met ⚠
  // et l'édition propose « 🎯 Remplacer » sur ces faces-là seulement. Rend found tel quel.
  const L=[];(found||[]).forEach((h,i)=>{if(!h)L.push(i);});
  if(L.length)f._perdues=L;else delete f._perdues;
  return found;
}
function refPerdue(f,i,r){
  // Face i de la fonction f perdue ? Le dernier rejeu le dit (f._perdues) ; sinon (fonction lue
  // dans le cache à l'ouverture) : la face n'est pas sur le solide affiché.
  if(f&&Array.isArray(f._perdues))return f._perdues.indexOf(i)>=0;
  return !!(r&&r._ord<0);
}
function remplacerBtn(arme,onclick){
  // Bouton « 🎯 Remplacer » d'un élément perdu, dans les listes des éditions (faces, arêtes)
  const b=document.createElement('button');
  b.textContent=arme?'🎯 Cliquez…':'🎯 Remplacer';
  b.title=arme?'Le prochain clic dans la vue 3D remplace cet élément perdu (re-clic ici = annuler)'
    :'Remplacer cet élément perdu par celui que vous cliquerez dans la vue 3D, à la même place';
  if(arme)b.style.outline='2px solid var(--warn)';
  b.onclick=e=>{e.stopPropagation();onclick();};
  return b;
}
function occFindFaceAny(shape,ref){
  if(!shape||!ref)return null;
  const parNom=nomsRefFace(shape,ref);
  if(parNom){
    // V0.99.65 : nom retenu au clic sur une pièce calculée autrement (constat de Fred, STEP.conceptcad :
    // « ~16 » pour deux faces voisines) → le nom désigne une AUTRE face. Une face au même centre et aux
    // mêmes dimensions (à 0,02 mm près) l'emporte alors sur le nom, quand la face nommée est à plus de 0,1 mm.
    if(!occFaceCalee(parNom,ref,0.1)){
      const ex=occFaceExacte(shape,ref);
      if(ex&&!ex.IsSame(parNom)){try{parNom.delete();}catch(e){}return ex;}
      if(ex)try{ex.delete();}catch(e){}
    }
    return parNom;
  }
  let g=null;const et0=ANCRE_ETENDUES;ANCRE_ETENDUES=new Map();
  try{g=occFindFaceAny0(shape,ref);}finally{ANCRE_ETENDUES=et0;}
  nomsRefNote(shape,ref,g);
  return g;
}
function occFaceCalee(f,ref,tol){
  // La face a-t-elle exactement le centre et les dimensions de la référence (arrondis au millième) ?
  if(!Array.isArray(ref.pos)||!Array.isArray(ref.dim))return true; // rien pour en juger
  const b=occFaceBox(f);if(!b)return true;
  const t=tol||0.02; // boîte du clic (triangles) contre boîte exacte : quelques millièmes d'écart
  for(let k=0;k<3;k++)if(Math.abs(b.pos[k]-ref.pos[k])>t||Math.abs(b.dim[k]-ref.dim[k])>t)return false;
  return true;
}
function occFaceExacte(shape,ref){
  // Face du solide calée exactement sur la référence (même type de surface) ; null s'il n'y en a pas UNE seule.
  if(!Array.isArray(ref.pos)||!Array.isArray(ref.dim))return null;
  const ex=new occt.TopExp_Explorer_2(shape,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
  let r=null,n=0;
  // V1.7.16 : calée à 0,02 mm près → sa boîte exacte va jusqu'aux bords de la référence à 0,03 mm près ; la boîte
  // RAPIDE (qui la contient) doit donc y aller aussi. Les autres faces sont écartées sans boîte exacte (Carter
  // Droit : 7 s par surface libre visée, 269 boîtes de surfaces libres à 26 ms)
  const rlo=ref.pos.map((v,k)=>v-ref.dim[k]/2),rhi=ref.pos.map((v,k)=>v+ref.dim[k]/2);
  const horsJeu=f=>{const L=occFaceBoxLarge(f);if(!L)return false;for(let k=0;k<3;k++)if(L[0][k]>rlo[k]+0.031||L[1][k]<rhi[k]-0.031)return true;return false;};
  try{
    for(;ex.More();ex.Next()){
      const f=occFaceCur(ex);let keep=false;
      try{if((!ref.st||occSurfKind(f)===ref.st)&&!horsJeu(f)&&occFaceCalee(f,ref)){if(!r||!f.IsSame(r)){n++;if(!r){r=f;keep=true;}}}}catch(e){}
      if(!keep)try{f.delete();}catch(e){}
    }
  }finally{try{ex.delete();}catch(e){}}
  if(n!==1&&r){try{r.delete();}catch(e){}return null;}
  return r;
}
function occFindFaceAny0(shape,ref){
  if(ref.n){
    const h=occFindFace0(shape,ref);
    if(h||!ref.anchor)return h;
    // Repli : une extrusion amont a changé de hauteur, la face visée a donc changé de
    // dimensions et occFindFace la refuse. L'ancre d'esquisse suffit alors : même type de
    // surface, même normale, la face la mieux placée par rapport à son entité d'esquisse
    // (les dimensions de la candidate remplacent celles mémorisées).
    const SH=occt.TopAbs_ShapeEnum.TopAbs_SHAPE;
    const ex=new occt.TopExp_Explorer_2(shape,occt.TopAbs_ShapeEnum.TopAbs_FACE,SH);
    let best=null,bs=1e18;
    while(ex.More()){
      const f=occFaceCur(ex);
      let keep=false;
      try{
        // V1.4.3 : boîte exacte seulement après les tris bon marché (normale, type de surface)
        const n=occFaceOutNormal(f);
        const b=n&&n[0]*ref.n[0]+n[1]*ref.n[1]+n[2]*ref.n[2]>=0.9&&(!ref.st||occSurfKind(f)===ref.st)?occFaceBox(f):null;
        if(n&&b){
          const s=faceAnchorScore({f,b,n},Object.assign({},ref,{dim:b.dim}));
          if(s!=null&&s<bs){if(best)try{best.delete();}catch(e){}best=f;bs=s;keep=true;}
        }
      }catch(e){}
      if(!keep)try{f.delete();}catch(e){}
      ex.Next();
    }
    try{ex.delete();}catch(e){}
    return best;
  }
  // Face courbe quelconque : même type de surface, la plus proche (centre + dimensions),
  // à 2,5 mm au plus — on préfère échouer que retirer une autre face.
  const SH=occt.TopAbs_ShapeEnum.TopAbs_SHAPE;
  const ex=new occt.TopExp_Explorer_2(shape,occt.TopAbs_ShapeEnum.TopAbs_FACE,SH);
  let best=null,bs=1e18;
  while(ex.More()){
    const f=occFaceCur(ex);
    let keep=false;
    if(!ref.st||occSurfKind(f)===ref.st){
      // V1.4.3 : la note sc vaut au moins la distance du centre exact, qui est dans la boîte rapide :
      // face écartée sans boîte exacte si elle ne peut battre ni la meilleure ni le seuil de 2,5 mm
      const L=Array.isArray(ref.pos)?occFaceBoxLarge(f):null;
      const lb=L?occBoxDist(L,ref.pos):0;
      const b=lb>2.5||lb>=bs?null:occFaceBox(f);
      if(b){
        const d=Math.hypot(b.pos[0]-ref.pos[0],b.pos[1]-ref.pos[1],b.pos[2]-ref.pos[2]);
        const dd=Math.abs(b.dim[0]-ref.dim[0])+Math.abs(b.dim[1]-ref.dim[1])+Math.abs(b.dim[2]-ref.dim[2]);
        const sc=d+0.1*dd;
        if(sc<bs){if(best)try{best.delete();}catch(e){}best=f;bs=sc;keep=true;}
      }
    }
    if(!keep)try{f.delete();}catch(e){}
    ex.Next();
  }
  try{ex.delete();}catch(e){}
  if(best&&bs>2.5){try{best.delete();}catch(e){}return null;}
  return best;
}
function occDeleteFacesOnce(shape,faces,lim){
  // V1.7.21 : refus du noyau → nouvel essai avec les congés voisins prolongés d'un angle borné
  // (CCDefeaturing.SetAngles, ccExtendFace dans occt-build/build.cjs). OCCT prolonge un congé de la
  // longueur de la fonction : plus d'un tour sur un petit rayon, tube ou anneau complet, et la découpe
  // garde les mauvais morceaux (Carter Droit : congé rentrant R4,25 refusé, accepté ainsi). En second
  // seulement : sur la platine STEP (22 faces), l'angle borné rend un solide invalide là où OCCT réussit
  if(!(occt.CCDefeaturing&&occt.CCDefeaturing.SetAngles))return occDeleteFacesOnce1(shape,faces,lim);
  const SA=(a,b)=>occt.CCDefeaturing.SetAngles(a,b); // appel lié : une fonction de classe embind veut son `this`
  const t0=Date.now();
  try{SA(0,0);return occDeleteFacesOnce1(shape,faces,lim);}
  catch(e){
    if(e&&e.trop)throw e;
    const reste=lim>0?lim-(Date.now()-t0)/1000:0;
    if(lim>0&&reste<0.3)throw e;
    try{SA(Math.PI/6,Math.PI/2);return occDeleteFacesOnce1(shape,faces,reste);}
    catch(e2){throw e2&&e2.trop?e2:e;}
    finally{SA(0,0);}
  }
}
function occDeleteFacesOnce1(shape,faces,lim){
  // Retire `faces` (handles sur `shape`) et referme le solide par prolongement des voisines.
  // V1.7.17 : lim (s, 0 = sans limite) — noyau qui s'arrête de lui-même (CCDefeaturing, chronomètre
  // consulté par l'algorithme d'OCCT) ; au-delà, erreur marquée .trop au lieu d'un calcul sans fin
  const cc=!!occt.CCDefeaturing;
  if(!cc&&!occt.BRepAlgoAPI_Defeaturing)throw new Error('suppression de face absente de ce noyau');
  const d=cc?new occt.CCDefeaturing():new occt.BRepAlgoAPI_Defeaturing();
  try{
    d.SetShape(shape);
    faces.forEach(h=>cc?d.AddFace(h):d.AddFaceToRemove(h));
    try{d.SetToFillHistory(false);}catch(e){}
    if(cc){
      d.SetTimeLimit(lim>0?lim:0);
      d.Build();
      if(d.Interrupted()){const e=new Error(`le noyau n'a pas trouvé en ${Math.round(d.Elapsed())} s comment refermer le solide`);e.trop=true;throw e;}
    }else d.Build();
    if(!d.IsDone())throw new Error('les faces voisines ne se rejoignent pas');
    let r=d.Shape();
    if(!r||r.IsNull())throw new Error('résultat vide');
    // Une face que le noyau ne sait pas retirer est GARDÉE sans erreur (IsDone reste vrai) :
    // on vérifie qu'aucune face visée ne subsiste, sinon l'isolation la désignera.
    const SH=occt.TopAbs_ShapeEnum.TopAbs_SHAPE;
    const ex=new occt.TopExp_Explorer_2(r,occt.TopAbs_ShapeEnum.TopAbs_FACE,SH);
    let reste=false;
    while(ex.More()&&!reste){if(occAvec(ex.Current(),c=>faces.some(h=>c.IsSame(h))))reste=true;ex.Next();}
    try{ex.delete();}catch(e){}
    if(reste){try{r.delete();}catch(e){}throw new Error('les faces voisines ne se rejoignent pas');}
    r=occUnify(r);
    if(!occCoqueValide(r)){try{r.delete();}catch(e){}throw new Error('solide résultant invalide');}
    // V0.15.4 : garde-fou « part en vrille ». Le noyau referme parfois le solide en
    // prolongeant une voisine très loin (pointe de plusieurs centaines de mm hors de la
    // pièce) et rend IsDone vrai. Un prolongement légitime (congé → arête vive, chanfrein
    // → coin) reste près des faces retirées : la boîte du résultat doit tenir dans celle
    // de la pièce ∪ celle des faces retirées élargie de leur plus grande dimension.
    // V1.7.16 : boîtes SANS les triangles des deux côtés. La pièce affichée porte son maillage (boîte serrée), le
    // résultat n'en a pas (boîte des pôles, plus large) : Carter Droit, +6 mm « hors de la pièce » pour une
    // suppression juste, refusée puis reprise par le bouchon et face par face (8 s, ou rien au bout du délai)
    const bx=s=>occBoxMinMax(s,true);
    const sort=occDelFaceDebord(bx(shape),bx(r),faces.map(bx));
    if(sort>0.05){
      try{r.delete();}catch(e){}
      throw new Error(`les faces voisines partent hors de la pièce (+${sort.toFixed(0)} mm) — ajoutez aussi les faces voisines à la suppression`);
    }
    occCoqueValide.vu=r; // sur la fonction : le worker de 21 ne copie que les fonctions, pas les variables
    return r;
  }finally{try{d.delete();}catch(e){}}
}
function occDelFaceDebord(B,R,Fs){
  // Débord (mm) du résultat R hors de la zone permise : pièce d'origine B ∪ boîte des faces
  // retirées élargie de leur plus grande dimension. Boîtes {lo,hi} ; 0 si rien à reprocher.
  const F=(Fs||[]).filter(Boolean).reduce((a,b)=>a?{lo:a.lo.map((v,i)=>Math.min(v,b.lo[i])),hi:a.hi.map((v,i)=>Math.max(v,b.hi[i]))}:b,null);
  if(!B||!R||!F)return 0;
  const m=Math.max(1,...F.hi.map((v,i)=>v-F.lo[i]));
  let sort=0;
  for(let i=0;i<3;i++)sort=Math.max(sort,Math.min(B.lo[i],F.lo[i]-m)-R.lo[i],R.hi[i]-Math.max(B.hi[i],F.hi[i]+m));
  return sort;
}
function occBoxMinMax(sh,sansTri){
  // Boîte englobante {lo:[x,y,z], hi:[x,y,z]} d'une forme, ou null. sansTri : géométrie seule, triangles
  // d'affichage ignorés (deux formes, l'une maillée et l'autre non, se comparent alors à égalité)
  try{
    const box=new occt.Bnd_Box_1();occt.BRepBndLib.Add(sh,box,!sansTri);
    const r={lo:occXyz(box.CornerMin()),hi:occXyz(box.CornerMax())};
    try{box.delete();}catch(e){}
    return r;
  }catch(e){return null;}
}
const DEL_ISOLE_MAX=6;
// V1.7.17 : budget total d'une suppression (s) et limite d'un essai ; le worker l'ajuste à son délai (21)
let DEL_BUDGET_S=15;
const DEL_ESSAI_S=8;
function delRefMeme(a,b){
  // Deux références désignent-elles la même face (même genre, centre et dimensions à 0,02 mm près) ?
  if(!a||!b||a.st!==b.st||!Array.isArray(a.pos)||!Array.isArray(b.pos)||!Array.isArray(a.dim)||!Array.isArray(b.dim))return false;
  for(let k=0;k<3;k++)if(Math.abs(a.pos[k]-b.pos[k])>0.02||Math.abs(a.dim[k]-b.dim[k])>0.02)return false;
  return true;
}
function delDejaRefs(f){
  // V1.7.53 (Fred, « test platine » : « pertes faces à la suppression ») : faces qu'une suppression PRÉCÉDENTE du
  // même corps a déjà retirées. Reprises dans la suppression suivante, elles passaient pour perdues (⚠), et la
  // recherche par dimensions en prenait une AUTRE (83 mm plus loin) : 22 faces refusées après 15 s. Une suppression
  // qui n'a pas tout retiré (f._m) ne compte pas : ses faces peuvent être encore là.
  const L=(typeof doc!=='undefined'&&doc&&doc.features)||[],i=L.findIndex(x=>x&&x.id===f.id),R=[];
  for(let j=0;j<i;j++){
    const g=L[j];
    if(!g||g.type!=='xdelface'||g.visible===false||(g.body||null)!==(f.body||null)||(occSkipFeat&&g.id===occSkipFeat))continue;
    if(g._m&&g._m.m<g._m.t)continue;
    R.push(...(g.faces||[]));
  }
  return R;
}
function delDeja(shape,ref,refs){
  // La face de ref a-t-elle été retirée avant (refs : delDejaRefs) ? Non si elle est encore sur le solide.
  if(!refs.length||!refs.some(r=>delRefMeme(r,ref)))return false;
  let h=null;try{h=occFaceExacte(shape,ref);}catch(e){}
  if(h){try{h.delete();}catch(e){}return false;}
  return true;
}
function occApplyDeleteFaces(result,f,ckKey,ckPre,avant){
  // avant() : appelé quand la suppression va être appliquée (pas « en cours »), `result` encore intact
  // Rejoue la suppression. Retourne {shape,warnings} comme occApplyCoque : les faces sont
  // retrouvées par référence durable, et celles que le noyau refuse sont écartées une à
  // une (isolation) plutôt que de tout perdre. ckKey (rejeu) : clé du point de contrôle,
  // qui permet d'envoyer le calcul au worker ; {pending:true} tant qu'il n'a pas répondu.
  // ckPre : clé du solide d'ENTRÉE (préfixe du rejeu avant cette fonction).
  delete f._calc;
  const warnings=[];
  const total=(f.faces||[]).length;
  if(!total)return{shape:result,warnings:['aucune face à supprimer']};
  const dRefs=delDejaRefs(f),deja=new Set();
  const hs=occNotePerdues(f,(f.faces||[]).map((fr,i)=>{
    try{if(delDeja(result,fr,dRefs)){deja.add(i);return null;}return occFindFaceAny(result,fr);}catch(e){return null;}})).filter(Boolean);
  // faces déjà retirées par une suppression précédente : ni perdues, ni à refaire
  if(deja.size&&f._perdues){f._perdues=f._perdues.filter(i=>!deja.has(i));if(!f._perdues.length)delete f._perdues;}
  if(deja.size===total){f._m={m:total,t:total};return{shape:result,warnings};}
  // V0.99.65 : deux références sur la MÊME face → une seule fois au noyau (le doublon faisait tout
  // refuser, puis la reprise face par face n'en gardait qu'une partie)
  let nDup=0;for(let i=hs.length-1;i>0;i--){if(hs.slice(0,i).some(h=>h.IsSame(hs[i]))){try{hs[i].delete();}catch(e){}hs.splice(i,1);nDup++;}}
  const free=()=>hs.forEach(h=>{try{h.delete();}catch(e){}});
  nDup+=deja.size;
  f._m={m:hs.length+nDup,t:total};
  if(!hs.length)return{shape:result,warnings:[`aucune des ${total} face(s) n'est retrouvée — la pièce a changé`]};
  if(hs.length+nDup<total)warnings.push(`${total-hs.length-nDup} face(s) introuvable(s) sur la pièce courante`);
  // V0.15.9 : calcul dans le worker quand il existe (21-suppression-face-calcul) — l'interface
  // ne gèle plus et un calcul sans fin est abandonné au délai. Sans worker : ici même.
  let res=null;
  if(ckKey&&delWkUsable()){
    const a=delWkAsk(ckKey,result,hs,f.id,ckPre);
    if(a.pending){
      free();delete f._m;f._calc=true;
      return{shape:result,warnings:warnings.concat([a.msg]),pending:true};
    }
    res=a.res;
  }
  if(typeof avant==='function')try{avant();}catch(e){}
  if(!res)res=occDelFacesTry(result,hs);
  free();
  warnings.push(...res.warnings);
  if(!res.r){
    f._m={m:0,t:total};
    return{shape:result,warnings:[`suppression impossible — ${res.err}`].concat(warnings),fatal:true};
  }
  if(res.kept<hs.length){f._m={m:res.kept+nDup,t:total};warnings.push(`suppression partielle : ${res.kept}/${total} face(s), ${hs.length-res.kept} refusée(s) par le noyau`);}
  try{result.delete();}catch(e){}
  return{shape:res.r,warnings};
}
function occDelFacesGeo(shape,f){
  // V0.99.65 (demande de Fred : « quand je sélectionne la fonction dans l'arbre ou la timeline, que les
  // faces s'illuminent, celles choisies pour la fonction ») : maillage des faces visées, prises sur le
  // solide D'ENTRÉE (elles n'existent plus après). Copie SANS triangles maillée à part : le solide
  // d'entrée (point de contrôle partagé) garde exactement ses triangles d'affichage.
  const hs=(f.faces||[]).map(r=>{try{return occFindFaceAny(shape,Object.assign({},r));}catch(e){return null;}}).filter(Boolean);
  if(!hs.length)return null;
  let bld=null,C=null,cp=null,nue=null;
  try{
    bld=new occt.BRep_Builder();C=new occt.TopoDS_Compound();bld.MakeCompound(C);
    hs.forEach(h=>bld.Add(C,h));
    cp=new occt.BRepBuilderAPI_Copy_2(C,true,false);nue=cp.Shape();
    return occTessellate(nue,0.05,0.3);
  }catch(e){return null;}
  finally{hs.forEach(h=>{try{h.delete();}catch(e){}});[nue,cp,C,bld].forEach(o=>{try{o&&o.delete();}catch(e){}});}
}
function occDelFacesTry(result,hs){
  // Cœur commun au thread principal et au worker (sérialisé tel quel par delWkSource : ni
  // variable extérieure autre que occt / DEL_ISOLE_MAX, ni fonction hors de sa liste).
  // → {r: solide ou null, kept: nb de faces retirées, err: message d'échec, warnings}
  const warnings=[];
  let r=null,echec=null,kept=hs.length,coupe=false;
  // V1.7.17 : chaque essai est borné par le noyau lui-même (budget partagé) ; arrêté → on passe à la suite
  const t0=Date.now(),reste=()=>DEL_BUDGET_S-(Date.now()-t0)/1000;
  // V0.99.58 : refus du noyau → trou rebouché par un bouchon (occDelReboucher), voir plus bas
  const essai=(set,part)=>{
    const lim=Math.min(DEL_ESSAI_S,reste(),part>0?part:Infinity);
    if(lim<0.3){coupe=true;const e=new Error('temps de calcul écoulé');e.trop=true;throw e;}
    try{return occDeleteFacesOnce(result,set,lim);}
    catch(e){
      if(e&&e.trop)coupe=true;
      if(reste()<0.3)throw e;
      try{return occDelReboucher(result,set);}catch(e2){throw e;}
    }
  };
  // V0.99.65 : congés de raccord qui bordent les faces choisies, retirés avec elles d'abord (constat de
  // Fred, rainure de la platine STEP : « l'idée est de les enlever, puis rapprocher les faces restantes et
  // de les coudre ») — laissés en place, ils ne se raccordent plus à rien : le noyau cherchait 73 s puis
  // refusait ; avec eux, 1 s. Sans succès : les faces choisies seules, comme avant.
  let rac=[];
  try{rac=occDelRaccords(result,hs);}catch(e){rac=[];}
  try{
    if(rac.length){
      try{r=essai(hs.concat(rac));warnings.push(`${rac.length} congé(s) de raccord retiré(s) avec elles`);}catch(e){r=null;}
    }
  }finally{occDispose(rac);}
  if(!r)try{r=essai(hs);}catch(e){echec=e;}
  // Reprise face par face : N+1 suppressions complètes de plus. Sur une grosse pièce, une
  // seule coûte déjà de 0,4 s à plusieurs minutes (Defeaturing OCCT, mesuré V0.15.7) :
  // au-delà de DEL_ISOLE_MAX faces, refus direct plutôt qu'une attente interminable.
  if(!r&&hs.length>DEL_ISOLE_MAX)warnings.push(`pas de reprise face par face au-delà de ${DEL_ISOLE_MAX} faces (trop longue) — supprimez-les en plusieurs fois`);
  if(!r&&hs.length>1&&hs.length<=DEL_ISOLE_MAX){
    // V1.7.21 : temps restant partagé entre les faces encore à essayer (Carter Droit : la 1re face, sans issue,
    // prenait tout et le congé qui passait, essayé en dernier, n'avait plus rien) ; le dernier solide réussi
    // EST celui de `garde` : gardé au lieu d'être recalculé à la fin
    // Petites faces d'abord : en général les plus rapides, et un essai lancé ne s'arrête qu'à la prochaine
    // étape suivie du noyau (jusqu'à 7 s de plus sur Carter Droit)
    const garde=[];let dernier=null;
    const aire=new Map(hs.map(h=>{let a=0;try{a=occFaceArea(h);}catch(e){}return[h,a];}));
    hs.slice().sort((a,b)=>aire.get(a)-aire.get(b)).forEach((h,i)=>{
      if(reste()<0.3){coupe=true;return;}
      try{const t=essai(garde.concat([h]),reste()/(hs.length-i));if(dernier)try{dernier.delete();}catch(e){}dernier=t;garde.push(h);}catch(e){}
    });
    if(dernier){r=dernier;kept=garde.length;}
  }
  if(coupe)warnings.push(`certains essais arrêtés faute de temps (le noyau ne trouvait pas) — essayez les faces séparément ou ajoutez leurs voisines`);
  return{r,kept:r?kept:0,err:r?null:String((echec&&echec.message)||echec),warnings};
}
const DEL_RACCORD_RANGS=2;
function occDelRaccords(shape,hs){
  // Faces de raccord des faces retirées hs : courbes (jamais un plan), reliées à la zone par une arête
  // LISSE, pas plus grandes que la zone (1,2 × sa plus grande dimension : les grandes faces de la pièce
  // restent) ; rang par rang (congé, puis congé de congé). Poignées neuves, à libérer.
  const all=occSubShapes(shape,'TopAbs_FACE');
  const out=[];
  const aretes=f=>{const L=[];const ex=new occt.TopExp_Explorer_2(f,occt.TopAbs_ShapeEnum.TopAbs_EDGE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
    try{for(;ex.More();ex.Next())L.push(occEdgeCur(ex));}finally{try{ex.delete();}catch(e){}}return L;}; // arêtes typées (occEdgeTangent)
  try{
    let lo=[1e18,1e18,1e18],hi=[-1e18,-1e18,-1e18];
    hs.forEach(h=>{const b=occBoxMinMax(h);if(b)for(let i=0;i<3;i++){lo[i]=Math.min(lo[i],b.lo[i]);hi[i]=Math.max(hi[i],b.hi[i]);}});
    const D=Math.max(...hi.map((v,i)=>v-lo[i]));
    if(!(D>0&&D<1e17))return out;
    const zone=hs.slice();
    const dans=h=>zone.some(x=>x.IsSame(h));
    for(let rang=1;rang<=DEL_RACCORD_RANGS;rang++){
      const ze=[];zone.forEach(z=>aretes(z).forEach(e=>ze.push({e,z})));
      const neuf=[];
      try{
        for(const h of all){
          if(dans(h)||out.includes(h))continue;
          if(occSurfKind(h)==='Plane')continue;
          const b=occBoxMinMax(h);if(!b||Math.max(...b.hi.map((v,i)=>v-b.lo[i]))>1.2*D)continue;
          const E=aretes(h);
          try{if(E.some(e=>ze.some(x=>x.e.IsSame(e)&&occEdgeTangent(e,h,x.z))))neuf.push(h);}
          finally{occDispose(E);}
        }
      }finally{occDispose(ze.map(x=>x.e));}
      if(!neuf.length)break;
      out.push(...neuf);zone.push(...neuf);
    }
    return out;
  }finally{occDispose(all.filter(h=>!out.includes(h)));}
}
/* ---------- trou rebouché par un bouchon (V0.99.58) ----------
   Constat de Fred (platine perforée, suppr.conceptcad) : « quand on veut enlever un trou qui
   englobe plusieurs surfaces, cela devient compliqué ». Le trou débouche sur un plat ET un
   arrondi (jusqu'à 4 faces : plans, cylindres, surfaces libres) : BRepAlgoAPI_Defeaturing doit
   prolonger ces 4 faces jusqu'à ce qu'elles se rejoignent dans le trou, et refuse (ou part hors
   de la pièce). Repli, trou cylindrique seulement :
   1. le trou est ÉLARGI dans la matière (cylindre C de rayon R = 1,5 r au plus r + 1 mm) ;
   2. C est découpé par les SURFACES prolongées des faces de la pièce qu'il touche (les vraies :
      plan, arrondi, surface libre — pli compris) ; les morceaux dont le flanc (rayon R) est
      dans la matière forment le bouchon, ajouté à la pièce élargie.
   Pièce élargie et bouchon viennent du même cylindre C : ils se recollent sans peine. Repli quand
   une surface libre ne se prolonge pas jusque-là (occDelBouchonLisse) : seulement si chaque
   ouverture est sur un seul plan (couvercle plan) ; sinon refus net. Essais
   écartés : surface lisse tendue sur le bord du trou (bosse en pointe là où le trou coupe un
   pli, « Pas cool », Fred) ; bouchon du rayon du trou (paroi sur paroi : la fusion ne collait
   rien, +0,001 mm³ au lieu de 38). Sérialisé dans le worker de la suppression. */
function occDelReboucher(shape,hs){
  // → solide rebouché (neuf, `shape` intact) ; lève une erreur sinon
  const bin=[],all=occSubShapes(shape,'TopAbs_FACE');bin.push(...all);
  const isDel=h=>hs.some(x=>x.IsSame(h));
  const kept=all.filter(h=>!isDel(h));
  const aretes=new Map(); // face → ses arêtes (chargées une fois)
  const ar=h=>{let a=aretes.get(h);if(!a){a=occSubShapes(h,'TopAbs_EDGE');bin.push(...a);aretes.set(h,a);}return a;};
  let r=null,cur=shape;
  const remplace=n=>{if(cur!==shape)occFree(cur);cur=n;};
  try{
    // groupes de faces retirées reliées par une arête : un bouchon par trou
    const grp=hs.map((h,i)=>i);
    const find=i=>grp[i]===i?i:(grp[i]=find(grp[i]));
    for(let i=0;i<hs.length;i++)for(let j=i+1;j<hs.length;j++)
      if(ar(hs[i]).some(e=>ar(hs[j]).some(x=>x.IsSame(e))))grp[find(i)]=find(j);
    const groupes=new Map();hs.forEach((h,i)=>{const g=find(i);if(!groupes.has(g))groupes.set(g,[]);groupes.get(g).push(h);});
    let attendu=0; // volume du bouchon − matière retirée à l'élargissement = gain attendu
    for(const G of groupes.values()){
      // A. découpe exacte par les surfaces voisines prolongées ; contrôle sur ce trou seul
      let fait=null,att=0;
      try{
        const b=occDelBouchon(shape,G,kept,ar,bin);
        const va=occShapeVolume(cur);
        let c=occCut(cur,b.cyl);
        att=-(va-occShapeVolume(c));
        // morceaux soudés entre eux d'abord, puis unifiés : ajoutés un à un, le solide était
        // invalide (essai : dessus plan + congé tangent, morceau de 0,5 mm³ entre les deux surfaces)
        let pl=occShapeCopy(b.pieces[0]);
        for(let i=1;i<b.pieces.length;i++){const n=occFuse(pl,b.pieces[i]);occFree(pl);pl=n;}
        pl=occUnify(pl);
        att+=Math.abs(occShapeVolume(pl));
        try{const n=occFuse(c,pl);occFree(c);c=n;}finally{occFree(pl);}
        const g=occShapeVolume(c)-va;
        if(g>1e-6&&Math.abs(g-att)<=0.01*Math.abs(att)+1e-4&&occCoqueValide(c))fait=c;else occFree(c);
      }catch(e){fait=null;}
      // B. sinon (surface libre qui ne se prolonge pas jusqu'au trou) : surface tendue sur le bord
      if(!fait){
        const plug=occDelBouchonLisse(G,kept,ar,bin);
        att=Math.abs(occShapeVolume(plug));
        fait=occFuse(cur,plug);
      }
      attendu+=att;remplace(fait);
    }
    r=occUnify(cur);cur=shape;
    if(!occCoqueValide(r))throw new Error('solide rebouché invalide');
    const so=occSubShapes(r,'TopAbs_SOLID'),ns=so.length;occDispose(so);
    const dv=occShapeVolume(r)-occShapeVolume(shape);
    if(ns!==1||!(dv>1e-6)||Math.abs(dv-attendu)>0.01*Math.abs(attendu)+1e-4)throw new Error('bouchon mal recollé');
    {const bx=s=>occBoxMinMax(s,true);if(occDelFaceDebord(bx(shape),bx(r),hs.map(bx))>0.05)throw new Error('bouchon hors de la pièce');} // V1.7.16 : sans triangles, comme occDeleteFacesOnce
    const out=r;r=null;
    return out;
  }finally{
    if(cur!==shape)occFree(cur);
    if(r)occFree(r);
    occDispose(bin);
  }
}
function occFaceCreuse(h){
  // Paroi de trou : face cylindrique ou conique dont la normale SORTANTE (hors matière) pointe
  // vers l'axe. Mesurée au milieu de la face (différences finies, orientation de la face).
  // → {o, d, r, span} (axe, rayon ; r=0 pour un cône ; span : angle couvert par un cylindre, en radians) ou null
  const bin=[];
  try{
    const f=occBinPush(bin,occt.TopoDS.Face_1(h));
    const ad=occBinPush(bin,new occt.BRepAdaptor_Surface_2(f,true));
    const T=occt.GeomAbs_SurfaceType,gt=ad.GetType();
    let ax=null,rr=0,span=0;
    if(gt===T.GeomAbs_Cylinder){const c=occBinPush(bin,ad.Cylinder());ax=occBinPush(bin,c.Axis());rr=c.Radius();span=Math.min(2*Math.PI,ad.LastUParameter()-ad.FirstUParameter());}
    else if(gt===T.GeomAbs_Cone)ax=occBinPush(bin,occBinPush(bin,ad.Cone()).Axis());
    if(!ax)return null;
    const o=occXyz(occBinPush(bin,ax.Location())),d=occXyz(occBinPush(bin,ax.Direction()));
    const u=(ad.FirstUParameter()+ad.LastUParameter())/2,v=(ad.FirstVParameter()+ad.LastVParameter())/2;
    const hu=1e-4*Math.max(1e-6,ad.LastUParameter()-ad.FirstUParameter()),hv=1e-4*Math.max(1e-6,ad.LastVParameter()-ad.FirstVParameter());
    const P=(a,b)=>occXyz(occBinPush(bin,ad.Value(a,b)));
    let n=occCross3(occSub3(P(u+hu,v),P(u-hu,v)),occSub3(P(u,v+hv),P(u,v-hv)));
    if(f.Orientation_1()===occt.TopAbs_Orientation.TopAbs_REVERSED)n=n.map(x=>-x);
    const p=P(u,v),w=occSub3(p,o),t=occDot3(w,d),rad=[w[0]-t*d[0],w[1]-t*d[1],w[2]-t*d[2]];
    return occDot3(n,rad)<0?{o,d,r:rr,span}:null;
  }catch(e){return null;}
  finally{occDispose(bin);}
}
function occDelBouchon(shape,G,kept,ar,bin){
  // Trou `G` (faces de `shape`) → {cyl : cylindre élargi à retirer, pieces : morceaux du bouchon}
  const W=G.map(h=>occFaceCreuse(h)).filter(c=>c&&c.r>0);
  if(!W.length)throw new Error('pas un trou'); // dessus d'un prisme, congé : refusés comme avant
  const {o,d,r}=W[0];
  // V1.7.16 : un TROU fait le tour (ses parois de même axe et même rayon couvrent au moins 3/8 de tour) ; un congé
  // rentrant n'en fait qu'un quart. Carter Droit : congé R2,5 pris pour un trou, la découpe du bouchon par les
  // surfaces voisines prolongées tenait le noyau 100 à 190 s pour échouer (la suppression partait au délai : rien)
  const tour=W.filter(c=>Math.abs(Math.abs(occDot3(c.d,d))-1)<1e-6&&Math.abs(c.r-r)<1e-4&&(()=>{const w=occSub3(c.o,o),t=occDot3(w,d);
    return Math.hypot(w[0]-t*d[0],w[1]-t*d[1],w[2]-t*d[2])<1e-4;})()).reduce((a,c)=>a+(c.span||0),0);
  if(tour<0.75*Math.PI)throw new Error('pas un trou (paroi ouverte)');
  const R=r+Math.min(0.5*r,1);
  // étendue du trou le long de l'axe, élargie
  let t0=1e18,t1=-1e18;
  for(const h of G){
    const B=occBoxMinMax(h);if(!B)continue;
    for(let i=0;i<8;i++){
      const p=[i&1?B.hi[0]:B.lo[0],i&2?B.hi[1]:B.lo[1],i&4?B.hi[2]:B.lo[2]];
      const t=occDot3(occSub3(p,o),d);t0=Math.min(t0,t);t1=Math.max(t1,t);
    }
  }
  const m=2*R+0.5*(t1-t0);t0-=m;t1+=m;
  const base=[o[0]+t0*d[0],o[1]+t0*d[1],o[2]+t0*d[2]];
  const ax2=occBinPush(bin,new occt.gp_Ax2_3(occBinPush(bin,new occt.gp_Pnt_3(base[0],base[1],base[2])),occBinPush(bin,new occt.gp_Dir_4(d[0],d[1],d[2]))));
  const cyl=occBinPush(bin,occBinPush(bin,new occt.BRepPrimAPI_MakeCylinder_3(ax2,R,t1-t0)).Shape());
  const CB=occBoxMinMax(cyl);
  // faces de la pièce que le cylindre touche (hors trou) : leurs surfaces découpent le bouchon
  // (voisines par une arête d'abord : une grande face percée de 200 trous échappe à la mesure de distance)
  const touche=[];
  for(const h of G)for(const e of ar(h)){
    const k=kept.find(k=>!touche.some(x=>x.IsSame(k))&&ar(k).some(x=>x.IsSame(e)));
    if(k)touche.push(k);
  }
  for(const k of kept){
    if(touche.some(x=>x.IsSame(k)))continue;
    const b=occBoxMinMax(k);
    if(!b||[0,1,2].some(i=>b.hi[i]<CB.lo[i]-1e-6||b.lo[i]>CB.hi[i]+1e-6))continue;
    const x=occBinPush(bin,new occt.BRepExtrema_DistShapeShape_2(k,cyl,occt.Extrema_ExtFlag.Extrema_ExtFlag_MIN,occt.Extrema_ExtAlgo.Extrema_ExtAlgo_Grad));
    if(x.IsDone()&&x.NbSolution()>0&&x.Value()<1e-6)touche.push(k);
  }
  if(!touche.length)throw new Error('trou sans ouverture');
  if(touche.length>24)throw new Error('trou trop entouré');
  // surfaces prolongées, bornées autour du cylindre (sommets de sa boîte élargie de R)
  const coins=[];
  for(let i=0;i<8;i++)coins.push([i&1?CB.hi[0]+R:CB.lo[0]-R,i&2?CB.hi[1]+R:CB.lo[1]-R,i&4?CB.hi[2]+R:CB.lo[2]-R]);
  const outils=[];
  for(const k of touche){
    try{
      const F=occBinPush(bin,occt.TopoDS.Face_1(k));
      const S=occBinPush(bin,occt.BRep_Tool.Surface_2(F));
      const GA=occBinPush(bin,new occt.GeomAdaptor_Surface_2(S));
      const sas=occBinPush(bin,new occt.ShapeAnalysis_Surface(S));
      let u0=1e18,u1=-1e18,v0=1e18,v1=-1e18;
      for(const c of coins){
        const q=occBinPush(bin,sas.ValueOfUV(occBinPush(bin,new occt.gp_Pnt_3(c[0],c[1],c[2])),1e-6));
        u0=Math.min(u0,q.X());u1=Math.max(u1,q.X());v0=Math.min(v0,q.Y());v1=Math.max(v1,q.Y());
      }
      const du=0.1*(u1-u0)+1e-6,dv=0.1*(v1-v0)+1e-6;u0-=du;u1+=du;v0-=dv;v1+=dv;
      // Surface bornée (surface libre de la platine, arrêtée avant le trou) : la projection bute
      // sur son bord ; elle est PROLONGÉE au-delà (le noyau évalue hors du domaine, dans le
      // prolongement du dernier carreau) de 3 R — de quoi traverser le trou élargi, pas plus (au-delà
      // le prolongement s'égare et la découpe est refusée) —, converti en paramètre par la vitesse
      // de la surface à ce bord. GeomLib.ExtendSurfByLength : inutilisable dans ce build.
      const Lm=3*R;
      const vit=(enU,t,w)=>{
        const h=1e-4*Math.max(1e-9,enU?GA.LastUParameter()-GA.FirstUParameter():GA.LastVParameter()-GA.FirstVParameter());
        const a=occXyz(occBinPush(bin,enU?GA.Value(t,w):GA.Value(w,t))),b=occXyz(occBinPush(bin,enU?GA.Value(t+h,w):GA.Value(w,t+h)));
        return Math.max(1e-9,Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/h);
      };
      const lim=(enU,a,b,lo,hi,per,w)=>{
        if(per)return b-a>per*0.5?[lo,lo+per]:[a,b]; // surface fermée (cylindre) : au plus un tour
        const e=1e-7*Math.max(1,Math.abs(hi-lo));
        if(isFinite(lo)&&a<=lo+e+0.1*(b-a))a=Math.min(a,lo-Lm/vit(enU,lo,w));
        if(isFinite(hi)&&b>=hi-e-0.1*(b-a))b=Math.max(b,hi+Lm/vit(enU,hi,w));
        return[a,b];
      };
      const um=(Math.max(u0,GA.FirstUParameter())+Math.min(u1,GA.LastUParameter()))/2,vm=(Math.max(v0,GA.FirstVParameter())+Math.min(v1,GA.LastVParameter()))/2;
      const U=lim(true,u0,u1,GA.FirstUParameter(),GA.LastUParameter(),GA.IsUPeriodic()?GA.UPeriod():0,vm);
      const V=lim(false,v0,v1,GA.FirstVParameter(),GA.LastVParameter(),GA.IsVPeriodic()?GA.VPeriod():0,um);
      if(!(U[1]>U[0]&&V[1]>V[0]))continue;
      const mf=occBinPush(bin,new occt.BRepBuilderAPI_MakeFace(S,U[0],U[1],V[0],V[1],1e-7));
      if(mf.IsDone())outils.push(occBinPush(bin,mf.Face()));
    }catch(e){}
  }
  if(!outils.length)throw new Error('faces voisines non prolongeables');
  const sp=occBinPush(bin,occSplitRun(cyl,outils));
  // morceaux dont le flanc (rayon R) est dans la matière de la pièce
  const pieces=[];
  const so=occSubShapes(sp,'TopAbs_SOLID');bin.push(...so);
  const cl=occBinPush(bin,new occt.BRepClass3d_SolidClassifier_2(shape));
  const IN=occt.TopAbs_State.TopAbs_IN;
  for(const s of so){
    const p=occDelFlancPoint(s,o,d,R);
    if(!p)continue;
    const q=occBinPush(bin,new occt.gp_Pnt_3(p[0],p[1],p[2]));
    cl.Perform(q,1e-7);
    if(cl.State()===IN)pieces.push(s);
  }
  if(!pieces.length)throw new Error('bouchon vide');
  return{cyl,pieces};
}
function occDelBouchonLisse(G,kept,ar,bin){
  // Repli : faces du trou + un couvercle PLAN par ouverture (ouverture sur un seul plan), cousus en solide.
  const bords=[];
  for(const h of G)for(const e of ar(h)){
    if(bords.some(b=>b.e.IsSame(e)))continue;
    const nb=kept.find(k=>ar(k).some(x=>x.IsSame(e)));
    if(nb)bords.push({e:occBinPush(bin,occt.TopoDS.Edge_1(e)),nb});
  }
  if(!bords.length)throw new Error('trou sans ouverture');
  const vs=bords.map(b=>[occt.TopExp.FirstVertex(b.e,false),occt.TopExp.LastVertex(b.e,false)]);
  vs.forEach(v=>bin.push(...v));
  const grp=bords.map((b,i)=>i);
  const find=i=>grp[i]===i?i:(grp[i]=find(grp[i]));
  for(let i=0;i<bords.length;i++)for(let j=i+1;j<bords.length;j++)
    if(vs[i].some(a=>vs[j].some(c=>a.IsSame(c))))grp[find(i)]=find(j);
  const contours=new Map();bords.forEach((b,i)=>{const g=find(i);if(!contours.has(g))contours.set(g,[]);contours.get(g).push(b);});
  const couvercles=[];
  for(const L of contours.values()){
    let p=null;
    if(L.every(b=>b.nb.IsSame(L[0].nb))&&occSurfKind(L[0].nb)==='Plane'){
      try{
        const mw=occBinPush(bin,new occt.BRepBuilderAPI_MakeWire_1());
        const reste=L.slice();
        for(let tour=0;reste.length&&tour<=L.length;tour++){
          for(let i=0;i<reste.length;i++){mw.Add_1(reste[i].e);if(mw.IsDone()){reste.splice(i,1);break;}}
        }
        if(!reste.length){
          const fm=occBinPush(bin,new occt.BRepBuilderAPI_MakeFace_15(occBinPush(bin,mw.Wire()),true));
          if(fm.IsDone())p=occBinPush(bin,fm.Face());
        }
      }catch(e){p=null;}
    }
    // ouverture courbe ou à cheval sur plusieurs faces : refus net. Une surface tendue sur le bord
    // y faisait une bosse en pointe (tangente aux voisines) ou une selle (sans tangence) — « Pas
    // cool », puis « C'est pire » (Fred, trou à cheval sur une arête vive de la platine)
    if(!p)throw new Error('ouverture du trou impossible à couvrir');
    couvercles.push(p);
  }
  for(const tol of [1e-4,1e-3,1e-2]){
    const sew=occBinPush(bin,new occt.BRepBuilderAPI_Sewing(tol,true,true,true,false));
    G.forEach(h=>sew.Add(h));couvercles.forEach(p=>sew.Add(p));
    sew.Perform(occBinPush(bin,new occt.Message_ProgressRange_1()));
    if(sew.NbFreeEdges())continue;
    const s0=sew.SewedShape();
    if(!s0||s0.IsNull()){occFree(s0);continue;}
    const s=occShellToSolid(s0);
    bin.push(s);
    const so=occSubShapes(s,'TopAbs_SOLID'),n=so.length;occDispose(so);
    if(n===1&&occCoqueValide(s))return s;
  }
  throw new Error('bouchon du trou impossible à fermer');
}
function occDelFlancPoint(s,o,d,r){
  // Point À L'INTÉRIEUR d'une face de `s` posée sur le cylindre (axe o,d ; rayon r), ou null.
  const bin=[];
  try{
    const fs=occSubShapes(s,'TopAbs_FACE');bin.push(...fs);
    const IN=occt.TopAbs_State.TopAbs_IN;
    for(const f of fs){
      const ad=occBinPush(bin,new occt.BRepAdaptor_Surface_2(f,true));
      if(ad.GetType()!==occt.GeomAbs_SurfaceType.GeomAbs_Cylinder)continue;
      const u0=ad.FirstUParameter(),u1=ad.LastUParameter(),v0=ad.FirstVParameter(),v1=ad.LastVParameter();
      const cls=occBinPush(bin,new occt.IntTools_FClass2d(f,1e-7));
      for(let a=1;a<8;a++)for(let c=1;c<8;c++){
        const u=u0+(u1-u0)*a/8,v=v0+(v1-v0)*c/8;
        const q=occBinPush(bin,new occt.gp_Pnt2d_3(u,v));
        if(cls.Perform(q,false)!==IN)continue;
        const p=occXyz(occBinPush(bin,ad.Value(u,v)));
        const w=occSub3(p,o),t=occDot3(w,d);
        if(Math.abs(Math.hypot(w[0]-t*d[0],w[1]-t*d[1],w[2]-t*d[2])-r)<1e-5)return p;
      }
    }
    return null;
  }catch(e){return null;}
  finally{occDispose(bin);}
}
/* ---------- scinder par un plan : faces ou corps (V0.11.5) ----------
   {type:'xsplit', mode:'face'|'body', body, pl:{src,cg?,o?,n?}, off, flip, faces?, newBody?}
   • Faces : chaque face visée (référence durable occFaceRefAny) est coupée par sa ligne
     d'intersection avec le plan (BRepAlgoAPI_Section) ; le Splitter imprime ces arêtes
     sur le solide, qui reste UN solide (faces voisines recousues, volume inchangé).
   • Corps : le Splitter coupe le solide par une grande face plane ; les morceaux du côté
     opposé à la normale restent dans le corps, ceux du côté de la normale vont dans le
     corps neuf `newBody` (« Inverser » échange les côtés). Mesuré : boîte 100x60x40
     coupée à X=30 → 72 000 + 168 000 mm³. */
