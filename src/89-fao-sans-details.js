/* ----- « Usiner sans perçages ni chanfreins » (V1.5.33), « sans les poches » (V1.6.32) -----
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
// V1.6.32 : « Usiner sans les poches » (job.sansPoches) — le mode porte aussi les découpes ignorées : 'PC#id1,id2'
function faoSdMode(job){
  if(!job)return '';
  const P=!!(job.sansPercages||job.sansDetails),C=!!(job.sansChanfreins||job.sansDetails);
  let K='';
  if(job.sansPoches){ const L=faoSdPochesIds(job); if(L.length)K='#'+L.join(','); }
  const D=P?faoSdTrouD(job):0;
  return (P?'P':'')+(C?'C':'')+(D>0?'@'+D:'')+K;
}
// V1.6.33 : Ø limite des trous ronds d'une pièce importée (STEP) bouchés avec « Usiner sans les perçages »
// (Fred, 07/12 : « Globalement un trou de diamètre 20 et à partir de 20 sera fait au foret », « peut-être mettre
// une case pour donner une valeur ») — job.sansTrousD, 20 par défaut, 0 = aucun
function faoSdTrouD(job){
  const v=job&&job.sansTrousD!=null&&job.sansTrousD!==''?+job.sansTrousD:20;
  return isFinite(v)&&v>0?+v.toFixed(3):0;
}
// Mode lu : {P, C, K:Set des découpes ignorées}
let faoSdMLast=null;
function faoSdM(m){
  m=m||'';
  if(faoSdMLast&&faoSdMLast.m===m)return faoSdMLast;
  const i=m.indexOf('#'),t=i<0?m:m.slice(0,i),a=t.indexOf('@');
  faoSdMLast={m:m,P:t.indexOf('P')>=0,C:t.indexOf('C')>=0,D:a<0?0:(+t.slice(a+1)||0),K:new Set(i<0?[]:m.slice(i+1).split(','))};
  return faoSdMLast;
}
function faoSdExclu(f,m){
  if(!f)return false;
  const M=faoSdM(m);
  return (f.type==='hole'&&M.P)||(f.type==='xfillet'&&!!f.chamfer&&M.C)||(M.K.size>0&&M.K.has(f.id)&&faoSdEstPoche(f));
}
/* ----- « Usiner sans les poches » (V1.6.32) -----
   Demande de Fred (07/12, SIRAP-14-002) : « On va ajouter "Usiner sans les poches" pour passer par-dessus comme
   les trous », « La liste c'est bien, mais […] cela ne concerne que la poche qui appartient et commence au plan
   de fin ». Une poche = une Découpe (extrusion qui enlève). La fiche du posage en donne la liste : cochée = ignorée
   pour le calcul (la fraise passe par-dessus). Sans choix de l'utilisateur, est cochée la découpe qui COMMENCE AU
   FOND d'une autre découpe et qui s'y trouve (job.poches[id] = true/false : le choix fait). Les copies d'une
   répétition suivent leur découpe d'origine. Retirer une découpe ne fait qu'ajouter de la matière : la copie
   contient toujours la vraie pièce (contrôlé quand même dans faoSdFaire). */
function faoSdEstPoche(f){ return !!f&&f.type==='extrude'&&f.op==='cut'&&f.visible!==false; }
// Découpe d'origine d'une copie de répétition (elle-même sinon)
function faoSdPocheRacine(f,L){
  let g=f,n=0;
  while(g&&g._src&&n++<50){ const s=L.find(function(x){return x&&x.id===g._src;}); if(!s||!faoSdEstPoche(s))break; g=s; }
  return g||f;
}
// Repère d'une découpe : origine, normale, étendue de son esquisse, cote du fond le long de la normale
function faoSdPocheGeo(f){
  const sk=(doc.sketches||[]).find(function(s){return s.id===f.sketchId;});
  if(!sk)return null;
  let o=sk.origin,u=sk.axU,v=sk.axV,n=sk.axN;
  if(!o||!u||!v||!n){ try{ const B=sketchBasis(sk);o=[B.o.x,B.o.y,B.o.z];u=[B.u.x,B.u.y,B.u.z];v=[B.v.x,B.v.y,B.v.z];n=[B.n.x,B.n.y,B.n.z]; }catch(e){ return null; } }
  const lo=[1e30,1e30,1e30],hi=[-1e30,-1e30,-1e30];let nb=0;
  const seen={};
  (sk.entities||[]).forEach(function(e){ if(!e||e.construction||e.proj)return;
    [e.p1,e.p2,e.pc,e.p].forEach(function(id){ const q=id&&!seen[id]&&sk.points&&sk.points[id]; if(!q)return; seen[id]=1;
      // cercle : son centre seul ne dit pas sa taille — le rayon élargit l'étendue
      const r=(e.t==='circle'&&isFinite(+e.r))?+e.r:0;
      for(let k=0;k<3;k++){ const c=o[k]+u[k]*q.x+v[k]*q.y,d=r*(Math.abs(u[k])+Math.abs(v[k])); if(c-d<lo[k])lo[k]=c-d; if(c+d>hi[k])hi[k]=c+d; }
      nb++; }); });
  if(!nb)return null;
  let fond=null;
  if(!f.through&&!f.mid){ try{ const sp=extrudeSpan(f); fond=sp.far>0?sp.hi:sp.lo; }catch(e){} }
  return {o:o,n:n,lo:lo,hi:hi,fond:fond};
}
// Proposée d'office : la découpe commence au fond d'une autre découpe, dans son étendue
function faoSdPocheAuto(f,L){
  const A=faoSdPocheGeo(f);
  if(!A)return false;
  const c=[(A.lo[0]+A.hi[0])/2,(A.lo[1]+A.hi[1])/2,(A.lo[2]+A.hi[2])/2];
  for(let i=0;i<L.length;i++){
    const g=L[i];
    if(g===f||!faoSdEstPoche(g))continue;
    const B=faoSdPocheGeo(g);
    if(!B||B.fond==null||Math.abs(B.fond)<1e-6)continue;
    const dn=A.n[0]*B.n[0]+A.n[1]*B.n[1]+A.n[2]*B.n[2];
    if(Math.abs(Math.abs(dn)-1)>1e-4)continue;
    const h=(A.o[0]-B.o[0])*B.n[0]+(A.o[1]-B.o[1])*B.n[1]+(A.o[2]-B.o[2])*B.n[2];
    if(Math.abs(h-B.fond)>0.01)continue;
    // « qui appartient » : le milieu de la découpe est dans l'étendue de l'autre (hors axe de la normale)
    let dedans=true;
    for(let k=0;k<3;k++){ if(Math.abs(B.n[k])>0.99)continue; if(c[k]<B.lo[k]-0.01||c[k]>B.hi[k]+0.01)dedans=false; }
    if(dedans)return true;
  }
  return false;
}
// Lignes de la fiche du posage : une par découpe d'origine -> [{f, ids, n, on, auto}]
function faoSdPochesListe(job){
  const L=(typeof tlActiveList==='function'?tlActiveList():doc.features)||[];
  const only=(job&&Array.isArray(job.bodies))?job.bodies:null;
  const b0=doc.bodies&&doc.bodies[0]&&doc.bodies[0].id;
  const out=[],par={};
  L.forEach(function(f){
    if(!faoSdEstPoche(f))return;
    if(only){ const b=(f.body&&doc.bodies.some(function(e){return e.id===f.body;}))?f.body:b0; if(only.indexOf(b)<0)return; }
    const r=faoSdPocheRacine(f,L);
    let E=par[r.id];
    if(!E){ const ch=job&&job.poches&&Object.prototype.hasOwnProperty.call(job.poches,r.id)?!!job.poches[r.id]:null;
      const auto=faoSdPocheAuto(r,L);
      E=par[r.id]={f:r,ids:[],n:0,auto:auto,on:ch===null?auto:ch}; out.push(E); }
    E.ids.push(f.id);E.n++;
  });
  return out;
}
function faoSdPochesIds(job){
  const ids=[];
  try{ faoSdPochesListe(job).forEach(function(E){ if(E.on)Array.prototype.push.apply(ids,E.ids); }); }catch(e){}
  return ids.sort();
}
// Survol d'une ligne de la liste : la découpe (et ses copies) encadrée dans la vue
let faoSdPocheHov=null;
function faoSdPocheMontre(ids){
  try{ if(faoSdPocheHov){ scene.remove(faoSdPocheHov); faoSdPocheHov.traverse(function(o){ try{ if(o.geometry)o.geometry.dispose(); if(o.material)o.material.dispose(); }catch(e){} }); } }catch(e){}
  faoSdPocheHov=null;
  if(!ids||!ids.length||typeof scene==='undefined'||!scene||typeof THREE==='undefined'||!THREE.Box3Helper)return;
  try{
    const g=new THREE.Group();g.name='faoSdPoche';
    ids.forEach(function(id){
      const f=(doc.features||[]).find(function(x){return x.id===id;}),G=f&&faoSdPocheGeo(f);
      if(!G)return;
      let sp={lo:-1,hi:0};try{ sp=extrudeSpan(f); }catch(e){}
      const a=G.lo.slice(),b=G.hi.slice();
      for(let k=0;k<3;k++){ const x=G.n[k]*sp.lo,y=G.n[k]*sp.hi; a[k]+=Math.min(x,y,0); b[k]+=Math.max(x,y,0); }
      const h=new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(a[0],a[1],a[2]),new THREE.Vector3(b[0],b[1],b[2])),0xff7a00);
      h.material.depthTest=false;h.renderOrder=1000;h.raycast=function(){};g.add(h);
    });
    scene.add(g);faoSdPocheHov=g;
    if(typeof mirrorDirty!=='undefined')mirrorDirty=true;
  }catch(e){ faoSdPocheHov=null; }
}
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
  let M0=faoSdSigMemo&&faoSdSigMemo.get(b);
  if(M0&&Object.prototype.hasOwnProperty.call(M0,m))return M0[m];
  let s=null;
  try{
    const M=faoSdM(m);
    if(b.kind==='import'){
      // V1.6.33 : STEP seul (sans fonction) — seuls ses trous ronds sont bouchés
      const f=M.P&&M.D>0&&(doc.features||[]).find(function(x){return x&&x.id===(b.ref||b.id);});
      if(f){ const t='imp|'+b.id+'|'+FORMES_VER+'|'+featSig(f)+'@'+M.D;
        let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619);}
        s=(h>>>0).toString(36)+'_i'; }
      if(faoSdSigMemo){ if(!M0){M0={};faoSdSigMemo.set(b,M0);} M0[m]=s; }
      return s;
    }
    const Q=faoSdListe(b.id,m),imp=M.P&&M.D>0?faoSdImports(Q.all):[];
    if(Q.exclu.length||imp.length){
      const t=(typeof asmCkPrefix==='function'?asmCkPrefix():'')+b.id+'|'+FORMES_VER+'|'+Q.all.map(featSig).join(';')
        // chanfreins retirés : sur une arête rentrante ils AJOUTENT de la matière, que la copie reprend
        // de la vraie pièce (union) — les modifier doit donc périmer la copie et les parcours
        +'#'+Q.exclu.filter(function(f){return f.type==='xfillet';}).map(featSig).join(';')
        +(imp.length?'@'+M.D:''); // trous du STEP bouchés jusqu'à ce Ø
      let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619);}
      s=(h>>>0).toString(36)+'_'+Q.all.length+'-'+Q.exclu.length;
    }
  }catch(e){ s=null; }
  if(faoSdSigMemo){ if(!M0){M0={};faoSdSigMemo.set(b,M0);} M0[m]=s; }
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
  if(!faoSdOn(job)||!b||!faoSdForme(b))return b;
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
  if(b.kind==='import'){
    // V1.6.33 : STEP seul — sa forme, trous ronds bouchés
    const info={trous:0,chanfreins:0,poches:0,bouches:0,fusion:false,msgs:[],ms:0,shape:null,bins:[]};
    const S0=faoSdForme(b),M=faoSdM(m);
    let r=null;
    try{ r=faoSdBoucher(S0,M.D,null); }catch(e){ info.err='trous du STEP non bouchés : '+String((e&&e.message)||e); }
    if(r&&r.n){ info.shape=r.shape; info.bouches=r.n; }
    info.ms=Date.now()-t0; return info;
  }
  const Q=faoSdListe(b.id,m);
  const info={trous:Q.exclu.filter(function(f){return f.type==='hole';}).length,
    chanfreins:Q.exclu.filter(function(f){return f.type==='xfillet';}).length,
    poches:Q.exclu.filter(function(f){return f.type==='extrude';}).length,fusion:false,msgs:[],ms:0,shape:null,bins:[]};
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
  // V1.6.33 : trous ronds venus d'un STEP importé (faces nommées par la fonction d'import) bouchés jusqu'au Ø choisi
  {const M=faoSdM(m),imp=M.P&&M.D>0?faoSdImports(Q.all):[];
   if(imp.length){
     try{ const B=faoSdBoucher(S,M.D,imp.map(function(f){return f.id+'/';}));
       if(B&&B.n){ info.bins.push(S); S=B.shape; info.bouches=B.n; } }
     catch(e){ info.msgs.push('trous du STEP non bouchés : '+String((e&&e.message)||e)); }
   }}
  // la copie doit contenir la vraie pièce (chanfrein sur une arête rentrante : de la matière en plus)
  // (aussi quand le rejeu sans les détails a signalé un défaut : une fonction appuyée sur un perçage retiré)
  // (aussi sans les poches, V1.6.32 : une fonction posée sur une découpe retirée peut se refaire autrement)
  if(info.chanfreins||info.poches||info.bouches||info.msgs.length){
    const P=b.shapeFao||b.shape;
    try{
      const c=new occt.BRepAlgoAPI_Cut_3(P,S);info.bins.push(c);
      let v=0;
      if(c.IsDone()){ const rs=c.Shape();info.bins.push(rs);v=occShapeVolume(rs); } else v=1;
      if(v>1e-3){
        const u=new occt.BRepAlgoAPI_Fuse_3(S,P);info.bins.push(u);
        if(!u.IsDone())throw new Error('union');
        // V1.35.1 : la forme rendue par la fusion est une copie du noyau, à libérer (elle restait en vie à chaque fois)
        const uf=u.Shape();info.bins.push(uf);
        const us=occShapeCopy(uf);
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
  const out={trous:0,chanfreins:0,poches:0,bouches:0,fusion:false,err:null,msgs:[],calcule:false};
  try{
    const only=(job&&Array.isArray(job.bodies))?job.bodies:null;
    (bodies||[]).forEach(function(b){
      if(!b||b.ghost||(b.kind!=='body'&&b.kind!=='import')||b.visible===false)return;
      if(only&&only.indexOf(b.id)<0)return;
      const m=faoSdMode(job),Q=faoSdListe(b.id,m);
      out.trous+=Q.exclu.filter(function(f){return f.type==='hole';}).length;
      out.chanfreins+=Q.exclu.filter(function(f){return f.type==='xfillet';}).length;
      out.poches+=Q.exclu.filter(function(f){return f.type==='extrude';}).length;
      const E=faoSdMemo.get(b.id+'|'+m);
      if(E&&E.b===b&&E.info){ out.calcule=true; if(E.info.fusion)out.fusion=true; out.bouches+=E.info.bouches||0; if(E.info.err)out.err=E.info.err;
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
/* ----- Trous d'un STEP importé (V1.6.33) -----
   Fred (07/12) : « un perçage, c'est un perçage depuis ConceptCAD. Il est vrai qu'il faut arriver à faire la
   différence avec un fichier STEP importé. Globalement un trou de diamètre 20 et à partir de 20 sera fait au
   foret », « peut-être mettre une case pour donner une valeur ». Un STEP n'a pas de fonctions Perçage : avec
   « Usiner sans les perçages », ses trous ronds (cylindre complet, matière autour) jusqu'au Ø choisi sont
   bouchés dans la copie lue par la FAO — pointe de foret comprise. Dans un corps qui a aussi des fonctions
   ConceptCAD, seuls les trous dont les faces viennent de l'import (nom « im_…/ ») le sont : une découpe ronde
   faite dans ConceptCAD n'est pas un perçage. Un bouchon ne fait qu'ajouter de la matière. */
function faoSdImports(L){ return (L||[]).filter(function(f){return f&&f.type==='import';}); }
// Solide exact d'un corps (STEP seul : le solide de l'import, repère du maillage affiché)
function faoSdForme(b){
  if(!b)return null;
  if(b.kind==='body')return b.shape||null;
  if(b.kind==='import'){ try{ const e=(typeof importGeom!=='undefined')?importGeom.get(b.ref||b.id):null; return (e&&e.brep)||null; }catch(e){ return null; } }
  return null;
}
// Trous ronds de S jusqu'au Ø D -> [{p:[x,y,z] base, d:[dx,dy,dz], r, h}] ; prefixes : noms de faces admis (null = tous)
function faoSdTrousRonds(S,D,prefixes){
  const T=occt.GeomAbs_SurfaceType,REV=occt.TopAbs_Orientation.TopAbs_REVERSED;
  const nom=prefixes&&typeof nomsFacesLecteur==='function'?nomsFacesLecteur(S):null;
  const G=new Map(),cones=[];
  let ex=null;
  try{
    ex=new occt.TopExp_Explorer_2(S,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
    while(ex.More()){
      let f=null,ad=null;const tmp=[];
      try{
        f=occFaceCur(ex);
        ad=new occt.BRepAdaptor_Surface_2(f,true);
        const ty=ad.GetType();
        if(ty===T.GeomAbs_Cylinder||ty===T.GeomAbs_Cone){
          let ok=true;
          if(prefixes){ const n=nom?nom(f):null; ok=!!n&&prefixes.some(function(p){return n.indexOf(p)===0;}); }
          if(ok&&ty===T.GeomAbs_Cylinder){
            const c=ad.Cylinder(),ax=c.Axis(),L=ax.Location(),Dd=ax.Direction(),P3=c.Position();tmp.push(c,ax,L,Dd,P3);
            const r=c.Radius();
            if(2*r<=D+1e-6){
              let d=[Dd.X(),Dd.Y(),Dd.Z()];const sg=(d[2]<-1e-9||(Math.abs(d[2])<=1e-9&&(d[1]<-1e-9||(Math.abs(d[1])<=1e-9&&d[0]<0))))?-1:1;
              d=d.map(function(v){return v*sg;});
              const l=[L.X(),L.Y(),L.Z()],tl=l[0]*d[0]+l[1]*d[1]+l[2]*d[2],q=[l[0]-tl*d[0],l[1]-tl*d[1],l[2]-tl*d[2]];
              const key=q.map(function(v){return v.toFixed(2);}).join(',')+'|'+d.map(function(v){return v.toFixed(3);}).join(',')+'|'+r.toFixed(3);
              const t1=tl+sg*ad.FirstVParameter(),t2=tl+sg*ad.LastVParameter();
              let g=G.get(key);if(!g){g={q:q,d:d,r:r,lo:1/0,hi:-1/0,u:0,trou:0,pion:0};G.set(key,g);}
              g.lo=Math.min(g.lo,t1,t2);g.hi=Math.max(g.hi,t1,t2);g.u+=Math.abs(ad.LastUParameter()-ad.FirstUParameter());
              // côté de la matière lu sur la face (comme faoHolesDetect0) : repère direct + face retournée = trou
              if(P3.Direct()===(f.Orientation_1()===REV))g.trou++;else g.pion++;
            }
          }else if(ok){
            const c=ad.Cone(),ax=c.Axis(),Dd=ax.Direction(),A=c.Apex();tmp.push(c,ax,Dd,A);
            cones.push({a:[A.X(),A.Y(),A.Z()],d:[Dd.X(),Dd.Y(),Dd.Z()]});
          }
        }
      }catch(e){}
      finally{ tmp.forEach(function(x){try{x.delete();}catch(e){}}); try{ad&&ad.delete();}catch(e){} try{f&&f.delete();}catch(e){} }
      ex.Next();
    }
  }finally{ try{ex&&ex.delete();}catch(e){} if(nom&&nom.free)nom.free(); }
  const out=[];
  G.forEach(function(g){
    if(g.u<2*Math.PI-0.05||g.trou<=g.pion||!(g.hi>g.lo))return; // cylindre complet, matière autour
    let lo=g.lo,hi=g.hi;
    // pointe de foret : cône coaxial dont la pointe est juste au-delà d'un bout
    cones.forEach(function(c){
      if(Math.abs(Math.abs(c.d[0]*g.d[0]+c.d[1]*g.d[1]+c.d[2]*g.d[2])-1)>1e-4)return;
      const t=c.a[0]*g.d[0]+c.a[1]*g.d[1]+c.a[2]*g.d[2],o=[c.a[0]-t*g.d[0]-g.q[0],c.a[1]-t*g.d[1]-g.q[1],c.a[2]-t*g.d[2]-g.q[2]];
      if(Math.hypot(o[0],o[1],o[2])>0.01)return;
      if(t<lo&&t>=lo-1.5*g.r)lo=t; else if(t>hi&&t<=hi+1.5*g.r)hi=t;
    });
    out.push({p:[g.q[0]+lo*g.d[0],g.q[1]+lo*g.d[1],g.q[2]+lo*g.d[2]],d:g.d,r:g.r,h:hi-lo});
  });
  return out;
}
// Bouche les trous ronds de S (Ø ≤ D) : {shape, n} — shape neuve (S n'est pas libérée), n = trous bouchés
function faoSdBoucher(S,D,prefixes){
  if(!S||!(D>0))return null;
  const L=faoSdTrousRonds(S,D,prefixes);
  if(!L.length)return {shape:null,n:0};
  const bin=[],cyl=[];
  try{
    L.forEach(function(t){
      const P=new occt.gp_Pnt_3(t.p[0],t.p[1],t.p[2]),Dd=new occt.gp_Dir_4(t.d[0],t.d[1],t.d[2]);bin.push(P,Dd);
      const ax=new occt.gp_Ax2_3(P,Dd);bin.push(ax);
      const mk=new occt.BRepPrimAPI_MakeCylinder_3(ax,t.r+0.002,t.h);bin.push(mk); // un rien plus large : pas de faces confondues
      cyl.push(mk.Shape());
    });
    let tool=cyl.length===1?cyl[0]:occCompoundOf(cyl);
    if(tool!==cyl[0])bin.push(tool);
    const u=new occt.BRepAlgoAPI_Fuse_3(S,tool);bin.push(u);
    if(!u.IsDone())throw new Error('union');
    const uf=u.Shape();bin.push(uf); // V1.35.1 : copie du noyau à libérer, comme les autres (oubliée jusque-là)
    let r=occShapeCopy(uf);
    if(!r)throw new Error('union');
    r=occUnify(r);
    return {shape:r,n:L.length};
  }finally{ occDispose(cyl); occDispose(bin); }
}
