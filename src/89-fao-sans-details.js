/* ----- « Usiner sans perçages ni chanfreins » (V1.5.33) -----
   Demande de Fred (04/12, MERLIN-45-001) : il avait copié le corps avant les perçages et les
   chanfreins pour en faire le modèle du posage — « la régénération des parcours d'outils va super
   vite ». Case du posage (job.sansDetails) : les opérations qui lisent le modèle (ébauche 3D,
   finitions, géodésique, contour sur profil, poche à îlots…) travaillent sur une COPIE de la pièce
   refaite sans les perçages (fonctions Perçage) ni les chanfreins exacts. La pièce affichée ne change
   pas. Ne changent pas non plus :
   • les perçages de la FAO (trous lus sur la vraie pièce, src/89-fao-percage.js) ;
   • l'opération Chanfrein (elle cherche les chanfreins : vraie pièce) ;
   • le contrôle de la pièce (src/88-fao-72-garde-piece.js) : toujours sur la vraie pièce.
   Sûreté : un perçage enlève toujours de la matière ; un chanfrein presque toujours, mais pas sur une
   arête rentrante (il en ajoute). La copie doit CONTENIR la vraie pièce : on retire la copie à la vraie
   pièce et, s'il reste de la matière, la vraie pièce est ajoutée à la copie (union). Fonction qui
   dépend d'un perçage ou d'un chanfrein retiré et ne se refait plus : signalée dans le posage.
   Clé des parcours : empreinte des fonctions de la copie (featSig, comme les points de contrôle du
   rejeu) — changer un perçage ne recalcule plus les parcours qui ne le voient pas. */
let faoReelProf=0; // > 0 : la vraie pièce (opération Chanfrein, contrôle de la pièce)
function faoReel(fn){ faoReelProf++; try{ return fn(); }finally{ faoReelProf--; } }
// V1.6.0 : deux cases (Fred : « mettre 2 cases, une pour les Perçages et une autre pour les chanfreins ») —
// job.sansPercages, job.sansChanfreins ; job.sansDetails (V1.5.33) = les deux. Mode : 'P', 'C' ou 'PC' ('' = rien).
function faoSdMode(job){
  if(!job)return '';
  const P=!!(job.sansPercages||job.sansDetails),C=!!(job.sansChanfreins||job.sansDetails);
  return (P?'P':'')+(C?'C':'');
}
function faoSdExclu(f,m){ return !!f&&((f.type==='hole'&&m.indexOf('P')>=0)||(f.type==='xfillet'&&!!f.chamfer&&m.indexOf('C')>=0)); }
function faoSdOn(job){ return !faoReelProf&&!!faoSdMode(job); }
// Fonctions rejouées du corps `bid` (même partage que occFinalShapeGen) -> {all, exclu}
function faoSdListe(bid,m){
  const L=(typeof tlActiveList==='function'?tlActiveList():doc.features)||[];
  const b0=doc.bodies&&doc.bodies[0]&&doc.bodies[0].id;
  const all=[],exclu=[];
  L.forEach(function(f){
    if(!f||f.visible===false||(typeof occSkipFeat!=='undefined'&&occSkipFeat&&f.id===occSkipFeat))return;
    const b=(f.body&&doc.bodies.some(function(e){return e.id===f.body;}))?f.body:b0;
    let dans=b===bid;
    if(!dans)try{ dans=occNewBodies(f).indexOf(bid)>=0||occCutExtraBodies(f).indexOf(bid)>=0; }catch(e){}
    if(!dans)return;
    (faoSdExclu(f,m)?exclu:all).push(f);
  });
  return {all:all,exclu:exclu};
}
// Empreinte de la copie d'un corps (null : rien à retirer, la vraie pièce sert telle quelle)
const faoSdSigMemo=(typeof WeakMap==='function')?new WeakMap():null;
function faoSdSig(b,m){
  let M=faoSdSigMemo&&faoSdSigMemo.get(b);
  if(M&&Object.prototype.hasOwnProperty.call(M,m))return M[m];
  let s=null;
  try{
    const Q=faoSdListe(b.id,m);
    if(Q.exclu.length){
      const t=(typeof asmCkPrefix==='function'?asmCkPrefix():'')+b.id+'|'+FORMES_VER+'|'+Q.all.map(featSig).join(';')
        // chanfreins retirés : sur une arête rentrante ils AJOUTENT de la matière, que la copie reprend
        // de la vraie pièce (union) — les modifier doit donc périmer la copie et les parcours
        +'#'+Q.exclu.filter(function(f){return f.type!=='hole';}).map(featSig).join(';');
      let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619);}
      s=(h>>>0).toString(36)+'_'+Q.all.length+'-'+Q.exclu.length;
    }
  }catch(e){ s=null; }
  if(faoSdSigMemo){ if(!M){M={};faoSdSigMemo.set(b,M);} M[m]=s; }
  return s;
}
// Copies gardées : une par corps et par mode {b, sig, vb, bins, info}
const faoSdMemo=new Map();
function faoSdFree(E){
  if(!E)return;
  const vb=E.vb;
  if(vb){ ['_faoGeo','_faoGeoFine','_faoGeoMid'].forEach(function(k){ try{ if(vb[k]&&vb[k].dispose)vb[k].dispose(); }catch(e){} vb[k]=null; });
    try{ if(vb.shape)vb.shape.delete(); }catch(e){} vb.shape=null; }
  occDispose(E.bins);E.bins=[];
}
function faoSdClear(){ faoSdMemo.forEach(faoSdFree); faoSdMemo.clear(); }
/* V1.6.23 (Fred, 07/12, MERLIN-45-000 : « Oui, repousse-le ») : la copie était refaite (2 s sur MERLIN-45-001)
   après chaque modification de la pièce, même en modélisation — par les simples lectures de la FAO qui suivent
   un rejeu (clés des parcours, opérations périmées, aperçu), qui appellent faoActiveMesh seulement pour que
   les maillages des corps existent. Or la clé d'un parcours ne lit pas la copie mais l'empreinte de ses
   fonctions (faoSdSig) : ces lectures passent par faoMeshLecture, qui ne refait pas la copie. Elle l'est au
   premier calcul qui en a besoin (génération d'un parcours, simulation). */
let faoSdLecture=0;
function faoMeshLecture(job){ faoSdLecture++; try{ return faoActiveMesh(job); }catch(e){ return null; }finally{ faoSdLecture--; } }
// Corps vu par la FAO pour ce posage : la copie simplifiée, ou b lui-même
function faoCorpsFao(job,b){
  // worker du multicœur : corps reçus sans solide -> b (ses maillages sont déjà ceux de la copie)
  if(!faoSdOn(job)||!b||b.kind!=='body'||!b.shape)return b;
  const m=faoSdMode(job),sig=faoSdSig(b,m),K=b.id+'|'+m;
  if(!sig)return b;
  let E=faoSdMemo.get(K);
  if(E&&E.sig===sig){
    if(E.b!==b){ E.b=b; if(E.vb)E.vb.mesh={matrixWorld:b.mesh&&b.mesh.matrixWorld}; }
    return E.vb||b;
  }
  if(faoSdLecture)return b; // V1.6.23 : simple lecture (clés, périmés, aperçu) — la copie attend le calcul d'un parcours
  if(E){ faoSdFree(E); faoSdMemo.delete(K); }
  E={b:b,sig:sig,vb:null,bins:[],info:faoSdFaire(b,m)};
  if(E.info.shape){
    E.vb={id:b.id,name:b.name,kind:'body',shape:E.info.shape,shapeFao:null,visible:b.visible,ghost:false,
      cached:b.cached,sig:b.sig?b.sig+'|sd':null,bodyId:b.bodyId,mesh:{matrixWorld:b.mesh&&b.mesh.matrixWorld},faoSd:1};
    E.bins=E.info.bins||[];
  }
  delete E.info.shape;delete E.info.bins;
  faoSdMemo.set(K,E);
  return E.vb||b;
}
// Rejoue le corps sans les perçages ni les chanfreins -> {shape, bins, trous, chanfreins, fusion, msgs, ms, err}
function faoSdFaire(b,m){
  const t0=Date.now();
  const Q=faoSdListe(b.id,m);
  const info={trous:Q.exclu.filter(function(f){return f.type==='hole';}).length,
    chanfreins:Q.exclu.filter(function(f){return f.type!=='hole';}).length,fusion:false,msgs:[],ms:0,shape:null,bins:[]};
  // copies : le rejeu réécrit des champs des fonctions (ancres d'arêtes, taux) — jamais celles du document
  let L=null;
  try{ L=JSON.parse(JSON.stringify(Q.all)); }catch(e){ info.err='copie des fonctions impossible';return info; }
  const skip=occThreadSkip;occThreadSkip=true; // filets modélisés : jamais dans la FAO
  let r=null;
  try{ r=occDrain(occReplayBodyGen(b.id,L)); }catch(e){ r=null;info.err=String((e&&e.message)||e); }
  finally{ occThreadSkip=skip; }
  if(!r||!r.shape){ if(r){ occDispose(r.bin);occDispose(r.itemShapes);occDispose(r.ghostShapes);if(r.preThr)try{r.preThr.delete();}catch(e){} }
    info.err=info.err||'pièce simplifiée vide';info.ms=Date.now()-t0;return info; }
  info.bins=[].concat(r.bin||[],r.itemShapes||[],r.ghostShapes||[]);
  if(r.preThr)info.bins.push(r.preThr);
  info.msgs=(r.msgs||[]).slice(0,6);
  let S=r.shape;
  // la copie doit contenir la vraie pièce (chanfrein sur une arête rentrante : de la matière en plus)
  // (aussi quand le rejeu sans les détails a signalé un défaut : une fonction appuyée sur un perçage retiré)
  if(info.chanfreins||info.msgs.length){
    const P=b.shapeFao||b.shape;
    try{
      const c=new occt.BRepAlgoAPI_Cut_3(P,S);info.bins.push(c);
      let v=0;
      if(c.IsDone()){ const rs=c.Shape();info.bins.push(rs);v=occShapeVolume(rs); } else v=1;
      if(v>1e-3){
        const u=new occt.BRepAlgoAPI_Fuse_3(S,P);info.bins.push(u);
        if(!u.IsDone())throw new Error('union');
        const us=occShapeCopy(u.Shape());
        if(!us)throw new Error('union');
        info.bins.push(S);S=us;info.fusion=true;
      }
    }catch(e){
      // contrôle impossible : la vraie pièce sert (jamais une copie qui pourrait manquer de matière)
      info.bins.push(S);occDispose(info.bins);info.bins=[];
      info.err='contrôle de la pièce simplifiée impossible — pièce complète utilisée';info.ms=Date.now()-t0;return info;
    }
  }
  info.shape=S;info.ms=Date.now()-t0;
  return info;
}
// Pour la fiche du posage : ce qui est retiré, sur les corps usinés
function faoSdResume(job){
  const out={trous:0,chanfreins:0,fusion:false,err:null,msgs:[],calcule:false};
  try{
    const only=(job&&Array.isArray(job.bodies))?job.bodies:null;
    (bodies||[]).forEach(function(b){
      if(!b||b.ghost||b.kind!=='body'||b.visible===false)return;
      if(only&&only.indexOf(b.id)<0)return;
      const m=faoSdMode(job),Q=faoSdListe(b.id,m);
      out.trous+=Q.exclu.filter(function(f){return f.type==='hole';}).length;
      out.chanfreins+=Q.exclu.filter(function(f){return f.type!=='hole';}).length;
      const E=faoSdMemo.get(b.id+'|'+m);
      if(E&&E.b===b&&E.info){ out.calcule=true; if(E.info.fusion)out.fusion=true; if(E.info.err)out.err=E.info.err;
        out.msgs=out.msgs.concat(E.info.msgs||[]); }
    });
  }catch(e){}
  return out;
}
// Même chose, pour les listes de TOUS les corps (multicœur) : seulement ceux que le posage usine
function faoCorpsPour(job,b){
  const only=(job&&Array.isArray(job.bodies))?job.bodies:null;
  return (only&&b&&only.indexOf(b.id)<0)?b:faoCorpsFao(job,b);
}
