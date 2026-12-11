/* ---------- Facettes de la nouvelle pièce préparées pendant le recalcul de fond (V0.99.54) ----------
   Demande de Fred : « maximiser les CPU », suite du recalcul de fond (V0.99.52). La pièce recalculée en
   arrière-plan était ensuite maillée d'un bloc par le rejeu final : SIRAP-14-002 (perçage n°10 modifié),
   1,5 s de maillage d'affichage et 0,8 s de maillage d'outillage FAO, écran figé.
   Ici, dès que le rejeu de préchauffe a fini (31-regen-progression, fondTache), ses faces neuves (empreinte
   absente des facettes gardées, 20-25) sont maillées par paquets, entre deux peintures, l'ancienne pièce
   toujours affichée : à la finesse d'affichage et, s'il y a de la FAO, à celle de l'outillage. Le noyau
   multicœur maille les faces d'un paquet en parallèle (20-20, occMeshParallele). Chaque face est COPIÉE
   sans maillage avant d'être maillée : le solide de préchauffe partage ses faces avec les points de
   contrôle, qui ne doivent jamais perdre ni gagner de triangles ici. Le résultat est rangé comme le fait
   occTriPosFaces (mêmes clés finesse|empreinte, triangles, normales, triangulation et polygones d'arêtes à
   greffer). Le rejeu final trouve alors chaque face déjà faite : il greffe au lieu de mailler.
   Pas d'aller-retour par un worker : un solide relu en BRep binaire ne se maille pas au bit près comme
   l'original (dernière décimale des normales, quelques nœuds), et la FAO garde ses parcours d'après
   l'empreinte de ce maillage. Ici tout est identique au bit près (tests/browser/recalcul-fond.spec).
   ?sansfondmaillage : comme V0.99.53. */
const FOND_MAILLAGE_MIN=24;    // faces neuves : en dessous, le rejeu final les maille sans qu'on le voie
const FOND_MAILLAGE_PAQUET=24; // faces maillées d'un coup (une tranche du fond en fait plusieurs)
let fondMaillageOff=false;
try{fondMaillageOff=/[?&]sansfondmaillage\b/.test(String(location.search||''));}catch(e){}
let fondMaillageDernier=null; // mesure du dernier passage (fondInfo)
function fondMaillagePossible(){
  try{return !fondMaillageOff&&!freshHard&&occFaceMemoDispo();}catch(e){return false;}
}
function fondMaillageFao(){
  // outillage FAO à préparer aussi : seulement s'il y a des opérations (faoLegacyGeo les lira au buildDone)
  try{const r=typeof faoRoot==='function'?faoRoot():null;return !!(r&&(r.setups||[]).some(s=>(s.ops||[]).length));}
  catch(e){return false;}
}
function fondMaillagePrend(FR){
  // FR : rejeu de préchauffe fini (copie du document), appelé AVANT que ses solides soient libérés.
  // → {corps: poignées gardées (mêmes solides), niv: finesses} ou null
  if(!fondMaillagePossible()||!FR)return null;
  const parts=(FR.perBody||[]).filter(p=>p&&p.shape);
  if(!parts.length)return null;
  let D=null;
  try{D=occDisplayDefl(FR.shape||parts[0].shape);}catch(e){return null;}
  const niv=[{lin:D.lin,ang:D.ang}];
  if(fondMaillageFao()){try{const X=occXDefl();if(X.lin!==D.lin||X.ang!==D.ang)niv.push({lin:X.lin,ang:X.ang});}catch(e){}}
  const corps=[],racines=[],lus=[];
  for(const p of parts){
    // V1.6.16 (Fred, 07/12, nha5289602_asm : esquisse fermée, « et à la fermeture aussi ») : STEP seulement
    // déplacé — le rejeu final affiche le maillage de l'IMPORT, déplacé (occRigidGeo) ; ses 21 000 faces
    // étaient maillées ici pour rien (une vingtaine de secondes de calcul par tranches à chaque modification)
    try{if(p.bodyId&&typeof occRigidImport==='function'&&occRigidImport(p.bodyId))continue;}catch(e){}
    // V1.6.18 : gros STEP suivi de fonctions — affiché à la finesse de l'import (occImportGros, 20-72), ses
    // faces gardées d'un rejeu à l'autre : rien à préparer ici à la finesse des petites pièces
    // V1.7.50 (Carter Droit) : mais ses faces DÉJÀ maillées étaient toutes relues d'un bloc par le 1er rejeu
    // final (1 058 faces, 2,8 s d'écran figé) : elles sont lues ici, par paquets (fondMaillageLit)
    let lu=false;try{lu=!!(p.bodyId&&typeof occImportGros==='function'&&occImportGros(p.bodyId));}catch(e){}
    // nouvelle poignée sur le même solide : survit à occCleanup(FR)
    try{const h=p.shape.Oriented(p.shape.Orientation_1());if(h&&!h.IsNull()){corps.push(h);racines.push(occEmpRacine(p.shape));lus.push(lu);}else if(h)h.delete();}catch(e){}
  }
  return corps.length?{corps,racines,lus,niv,aretes:true,t0:performance.now()}:null;
}
function fondFaceNue(f){
  // copie de la face sans aucun maillage (géométrie copiée telle quelle)
  let c=null;
  try{c=new occt.BRepBuilderAPI_Copy_2(f,true,false);const s=c.Shape();return occt.TopoDS.Face_1(s);}
  catch(e){return null;}finally{try{c&&c.delete();}catch(e){}}
}
function* fondMaillageLit(F,K){
  // gros corps : triangles des faces déjà maillées, rangés comme le fait occTriPosFaces (clé « m| », finesse de
  // l'import). Lus sur des copies avec leur maillage : les solides des points de contrôle ne changent pas.
  if(F.length<=OCC_FACES_LOT_MAX)return 0;
  const N=OCC_GROS_D,pre='m|'+N.lin+'|'+N.ang+'|',manque=[],vu=new Set();let n=0;
  for(let i=0;i<F.length;i++){
    if(K[i]===null||vu.has(K[i])||occFaceMemo.has(pre+K[i])||!occFaceMaillee(F[i]))continue;
    vu.add(K[i]);manque.push(i);
  }
  for(let a=0;a<manque.length;a+=FOND_MAILLAGE_PAQUET){
    const copies=[];let C=null,bld=null;
    try{
      bld=new occt.BRep_Builder();C=new occt.TopoDS_Compound();bld.MakeCompound(C);
      for(const i of manque.slice(a,a+FOND_MAILLAGE_PAQUET)){
        let c=null;
        try{c=new occt.BRepBuilderAPI_Copy_2(F[i],true,true);const f=occt.TopoDS.Face_1(c.Shape());bld.Add(C,f);copies.push({i,f,nt:occFaceNbTri(f)});}
        catch(e){}finally{try{c&&c.delete();}catch(e){}}
      }
      const T=occTriPos(C,N.lin,N.ang,true),parOrd=new Map();T.groups.forEach(g=>parOrd.set(g.f,g));
      copies.forEach((x,o)=>{
        const g=parOrd.get(o),k=pre+K[x.i],nt=occFaceNbTri(x.f);
        if(!g||nt<0||nt!==x.nt||nt!==g.count||occFaceMemo.has(k))return; // remaillée ou douteuse : pas gardée
        occFaceMemo.set(k,{p:Float64Array.from(T.pos.slice(g.start*9,(g.start+g.count)*9)),
          n:Float64Array.from(T.nrm.slice(g.start*9,(g.start+g.count)*9)),tri:null,polys:null,g:occFaceMemoGen,nt});n++;
      });
    }catch(e){}
    finally{
      copies.forEach(x=>{try{x.f.delete();}catch(e){}});
      try{C&&C.delete();}catch(e){}try{bld&&bld.delete();}catch(e){}
    }
    yield {};
  }
  return n;
}
function* fondMaillageFait(job){
  // faces neuves maillées par paquets et rangées dans occFaceMemo
  const E=occt.TopAbs_ShapeEnum;
  let F=[],vus=0,ranges=0,neuves=0,pas=0;
  const st={faces:0};
  try{
    // 1. empreintes des faces (une fois pour toutes les finesses)
    const L=[];
    const bouts=[];
    for(const sh of job.corps){
      bouts.push(F.length);
      const ex=new occt.TopExp_Explorer_2(sh,E.TopAbs_FACE,E.TopAbs_SHAPE);
      try{while(ex.More()){F.push(occFaceCur(ex));ex.Next();}}finally{try{ex.delete();}catch(e){}}
    }
    const K=new Array(F.length);
    for(let i=0;i<F.length;i++){
      K[i]=occFaceEmpreinte(F[i]);
      if(++pas%40===0)yield {};
    }
    st.faces=F.length;
    // V1.7.50 : empreintes rangées pour l'affichage qui suit (occEmpDeja, 20-25)
    (job.racines||[]).forEach((r,j)=>{try{occEmpDeSolide.set(r,K.slice(bouts[j],j+1<bouts.length?bouts[j+1]:F.length));}catch(e){}});
    // gros corps : lecture seule, jamais maillés ici
    const aPart=new Set();
    for(let j=0;j<bouts.length;j++)if(job.lus&&job.lus[j]){
      const fin=j+1<bouts.length?bouts[j+1]:F.length;
      for(let i=bouts[j];i<fin;i++)aPart.add(i);
      ranges+=yield* fondMaillageLit(F.slice(bouts[j],fin),K.slice(bouts[j],fin));
    }
    for(const N of job.niv){
      const pre=N.lin+'|'+N.ang+'|';
      // faces à faire : empreinte lisible, absente, une seule fois par empreinte
      const vu=new Set(),manque=[];
      for(let i=0;i<F.length;i++){
        if(K[i]===null||aPart.has(i))continue;
        const k=pre+K[i];
        if(vu.has(k)||occFaceMemo.has(k))continue;
        vu.add(k);manque.push(i);
      }
      vus+=F.length;neuves+=manque.length;
      if(manque.length<(job.min||FOND_MAILLAGE_MIN))continue;
      for(let a=0;a<manque.length;a+=FOND_MAILLAGE_PAQUET){
        const lot=manque.slice(a,a+FOND_MAILLAGE_PAQUET),nues=[];
        let C=null,bld=null;
        try{
          bld=new occt.BRep_Builder();C=new occt.TopoDS_Compound();bld.MakeCompound(C);
          for(const i of lot){const n=fondFaceNue(F[i]);nues.push(n);if(n)bld.Add(C,n);}
          const T=occTriPos(C,N.lin,N.ang,true); // même code que occTriPosFaces pour ses faces manquantes
          const parOrd=new Map();T.groups.forEach(g=>parOrd.set(g.f,g));
          let o=0;
          lot.forEach((i,j)=>{
            const n=nues[j];if(!n)return;
            const g=parOrd.get(o++);
            const k=pre+K[i];
            if(occFaceMemo.has(k))return;
            const e={p:g?Float64Array.from(T.pos.slice(g.start*9,(g.start+g.count)*9)):new Float64Array(0),
                     n:g?Float64Array.from(T.nrm.slice(g.start*9,(g.start+g.count)*9)):new Float64Array(0),
                     tri:null,polys:null,g:occFaceMemoGen};
            const h=occFacePrise(n);
            if(h){e.tri=h.tri;e.polys=h.polys;}
            else if(e.p.length)return; // maillée mais non greffable : pas gardée (comme occTriPosFaces)
            occFaceMemo.set(k,e);ranges++;
          });
        }catch(e){}
        finally{
          nues.forEach(n=>{try{n&&n.delete();}catch(e){}});
          try{C&&C.delete();}catch(e){}try{bld&&bld.delete();}catch(e){}
        }
        yield {};
      }
    }
    // V1.7.54 : arêtes de la pièce classées ici, par tranches (elles l'étaient d'un bloc à l'affichage : 0,8 s à la
    // première modification de Carter Droit après son ouverture)
    if(job.aretes&&typeof edgeMode!=='undefined'&&edgeMode==='on')for(let j=0;j<job.corps.length;j++){
      const h=job.corps[j];
      occEmpDeSolide.set(h,K.slice(bouts[j],j+1<bouts.length?bouts[j+1]:F.length));
      for(const g=occSharpEdgesMemoGen(h);!g.next().done;)yield {};
    }
  }finally{
    F.forEach(f=>{try{f.delete();}catch(e){}});
    job.corps.forEach(h=>{try{h.delete();}catch(e){}});
    fondMaillageDernier={faces:st.faces,neuves,rangees:ranges,niveaux:job.niv.length,ms:Math.round(performance.now()-job.t0)};
  }
}
