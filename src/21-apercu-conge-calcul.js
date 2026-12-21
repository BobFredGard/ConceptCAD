/* ---------- aperçu d'un congé / chanfrein calculé à part (V1.7.47) ----------
   Fred, 10/12, Carter Droit : « faire en sorte que ce soit fluide pour l'opérateur ». L'aperçu d'un congé se
   calculait sur la page : 4 à 12 s d'écran figé sur une grosse pièce. Il part dans un worker qui a son propre
   noyau : la vue tourne, on change le rayon ou on annule pendant le calcul.
   • Le worker exécute le code de la page (sections 20-*, occApercuCalcule), sans copie à entretenir : même
     fonction, même solide d'entrée (BRep binaire exact), mêmes noms de faces. Même résultat.
   • Ce qu'il n'a pas (document, écran, reste de l'appli) est un piège (faoWkPrelude, 88-fao-58) : s'en servir
     annule le résultat et l'aperçu se calcule sur la page, comme avant.
   • Le résultat est rangé dans occApercuMemo : l'aperçu puis « OK » le reprennent par le chemin habituel.
   • Petite pièce (OCC_LOCAL_FACES faces au plus) : calcul sur la page, plus rapide qu'un aller-retour.
   • Pas de worker, démarrage raté : calcul sur la page. */
const AP_WK_SECTION=/^20-(05|10|20|25|30|40|60|62|63|70)/;
let apWk=null;       // {w, pret, job:{cle,n}, base, boot}
let apWkOff=null;    // raison de l'abandon (démarrage impossible)
let apWkCode;        // adresse du code du worker ; null : indisponible
let apWkAttente=null;// {cle, sig, f} : demande en attente du démarrage
let apWkRepos=null;
let apWkN=0;
const apWkSur=new Set();    // clés à calculer sur la page (piège, nom perdu…)
let apWkVue=null;            // {cle, rang, neuf, pos, nrm, gr} : dessin du dernier résultat
let apWkEchec=null;         // {cle, warnings, err} : dernier refus rendu
function apWkMain(){
  // Fin du worker (sérialisé, jamais appelé sur la page)
  let base=null,baseCle=null,baseNoms=null,baseVue=null;
  const listeFaces=function(s){const E=occt.TopAbs_ShapeEnum,F=[],ex=new occt.TopExp_Explorer_2(s,E.TopAbs_FACE,E.TopAbs_SHAPE);
    while(ex.More()){F.push(occFaceCur(ex));ex.Next();}ex.delete();return F;};
  const empreintes=function(s){const F=listeFaces(s),K=F.map(occFaceEmpreinte);F.forEach(x=>x.delete());return K;};
  const preparer=function(){
    // faces de la pièce affichée : empreinte → rang, et clés de surface (faces nouvelles en orange)
    if(baseVue)return;
    const M=new Map();empreintes(base).forEach((k,i)=>{if(k!==null&&!M.has(k))M.set(k,i);});
    baseVue={M,cles:new Set(occFaceKeys(base))};
  };
  const vue=function(s,lin,ang){
    // ce que la page doit dessiner : rang de la face reprise de l'écran (−1 : neuve), triangles des faces neuves
    preparer();
    const neuf=Uint8Array.from(occFaceKeys(s).map(k=>k==='?'||!baseVue.cles.has(k)?1:0));
    const F=listeFaces(s),rang=new Int32Array(F.length);
    const C=new occt.TopoDS_Compound(),bld=new occt.BRep_Builder();bld.MakeCompound(C);
    try{
      const ou=[];
      F.forEach((x,i)=>{const k=occFaceEmpreinte(x),j=k===null?undefined:baseVue.M.get(k);rang[i]=j===undefined?-1:j;if(j===undefined){bld.Add(C,x);ou.push(i);}});
      let pos=new Float32Array(0),nrm=new Float32Array(0),gr=[];
      if(ou.length){const T=occTriPos(C,lin,ang,true);pos=Float32Array.from(T.pos);nrm=Float32Array.from(occTriNormals(T));gr=T.groups.map(g=>({f:ou[g.f],start:g.start,count:g.count}));}
      return {rang,neuf,pos,nrm,gr};
    }finally{F.forEach(x=>x.delete());try{C.delete();}catch(e){}try{bld.delete();}catch(e){}}
  };
  occCkGet=function(){return base;};
  extrudeSpan=function(f){if(!f||!f.apSpan)self.__wkTouche('extrudeSpan');return Object.assign({},f.apSpan);}; // étendue mesurée sur la page (corps affichés)
  self.onmessage=async function(ev){
    const m=ev.data||{};
    const ko=e=>self.postMessage({t:'ko',n:m.n,err:String((e&&e.message)||e)});
    if(m.t==='boot'){
      try{
        if(m.emb){const U=k=>URL.createObjectURL(m.emb[k]);m.js=U('js');m.wasm=U('wasm');m.compat=U('compat');m.table=U('table');}
        const fac=(await occtV3Compat(m.compat,m.table))((await import(m.js)).default);
        let mod=m.mod||null;
        occt=await fac({locateFile:()=>m.wasm,instantiateWasm(info,recv){
          (async()=>{
            if(!mod){try{mod=await WebAssembly.compileStreaming(fetch(m.wasm));}
              catch(e){const r=await fetch(m.wasm);mod=await WebAssembly.compile(await r.arrayBuffer());}}
            recv(await WebAssembly.instantiate(mod,info),mod);
          })().catch(ko);
          return {};
        }});
        occtReady=true;
        self.__wkArme=true;
        try{self.postMessage({t:'pret',mod});}catch(e){self.postMessage({t:'pret'});}
      }catch(e){ko(e);}
      return;
    }
    if(m.t==='step'){ // V1.7.54 : lecture d'un fichier STEP (90-30, importStepAPart)
      try{
        occPileRemettre();self.__wkPiege=null;
        const v=importStepMesures(m.u8);
        if(self.__wkPiege)throw new Error('piège '+self.__wkPiege);
        const tr=[v.bin.buffer];[v.g,v.f].forEach(x=>{if(x)for(const k in x.at)if(tr.indexOf(x.at[k].a.buffer)<0)tr.push(x.at[k].a.buffer);});
        self.postMessage({t:'step',v},tr);
      }catch(e){self.postMessage({t:'non',n:m.n,err:String((e&&e.message)||e)});}
      return;
    }
    if(m.t==='forme'){ // V1.8.14 : vraie forme d'un nœud de la fenêtre de tri d'un très gros STEP (90-33)
      try{
        occPileRemettre();self.__wkPiege=null;
        const v=stTriForme(m.u8);
        if(self.__wkPiege)throw new Error('piège '+self.__wkPiege);
        self.postMessage({t:'forme',n:m.n,pos:v.pos,nrm:v.nrm},[v.pos.buffer,v.nrm.buffer]);
      }catch(e){self.postMessage({t:'non',n:m.n,err:String((e&&e.message)||e)});}
      return;
    }
    if(m.t!=='job')return;
    self.postMessage({t:'debut',n:m.n});
    const t0=Date.now();
    try{
      occPileRemettre();
      self.__wkPiege=null;
      if(m.brep){
        if(base)try{base.delete();}catch(e){}
        base=null;base=occBinRead(m.brep);baseCle=m.sig;baseNoms=m.noms;baseVue=null;
      }
      if(!base||baseCle!==m.sig)throw new Error('pièce absente');
      if(baseNoms)NOMS_TABLES.set(base,JSON.parse(JSON.stringify(baseNoms)));
      occApercuOublie();
      // esquisses et extrusions seulement (ancres des arêtes) ; toute autre lecture du document est un piège
      doc=new Proxy(m.doc,{get:function(t,k){if(typeof k==='symbol'||k in t)return t[k];self.__wkTouche('doc.'+k);}});
      if(m.coupe){
        const outil=occBinRead(m.coupe.brep),piece=occShapeCopy(base);
        if(m.coupe.noms)NOMS_TABLES.set(outil,m.coupe.noms);
        NOMS_PERTES=[];
        const c=occUnifyCutSeams((m.coupe.trous?occCutEach:occCut)(piece,outil),piece,outil);
        if(self.__wkPiege)throw new Error('piège '+self.__wkPiege);
        if(NOMS_PERTES.length)throw new Error('noms perdus');
        const r={t:'fin',n:m.n,warnings:[],err:null,noms:NOMS_TABLES.get(c)||null,brep:occBinWrite(c)};
        [c,piece,outil].forEach(x=>{try{x.delete();}catch(e){}});
        r.ms=Date.now()-t0;
        self.postMessage(r,[r.brep.buffer]);
        return;
      }
      const f=m.f;
      const R=occApercuCalcule(m.sig,f,!!m.fond); // V1.35.1 : rejeu de fond → calcul complet (20-70)
      if(self.__wkPiege)throw new Error('piège '+self.__wkPiege);
      if(!R)throw new Error('calcul impossible');
      const r={t:'fin',n:m.n,cle:m.sig+'§'+m.fs,warnings:R.warnings||[],err:R.err||null,ms:Date.now()-t0};
      if(R.shape){
        if(!occApercuMemo)throw new Error('noms perdus'); // le rejeu les dira : calcul sur la page
        r.champs=occApercuMemo.champs;
        r.rapide=!!occApercuMemo.rapide; // V1.35.1 : aperçu rapide, à ne pas reprendre à la validation
        r.noms=NOMS_TABLES.get(occApercuMemo.shape)||null;
        r.brep=occBinWrite(occApercuMemo.shape);
        try{R.shape.delete();}catch(e){}
        if(!m.fond)try{r.vue=vue(occApercuMemo.shape,m.lin,m.ang);}catch(e){r.vue=null;r.vueErr=String(e&&e.stack||e);}
        if(self.__wkPiege){r.vueErr=self.__wkPiege;self.__wkPiege=null;r.vue=null;}
        r.ms=Date.now()-t0;
      }
      self.postMessage(r,(r.brep?[r.brep.buffer]:[]).concat(r.vue?[r.vue.rang.buffer,r.vue.neuf.buffer,r.vue.pos.buffer,r.vue.nrm.buffer]:[]));
    }catch(e){self.postMessage({t:'non',n:m.n,err:String((e&&e.message)||e),piege:self.__wkPiege});}
  };
}
function apWkSource(texte){
  // Code complet du worker, tiré du script de la page
  const d=faoWkDecoupe(texte,AP_WK_SECTION);
  const nd=faoWkNoms(d.dedans),nh=faoWkNoms(d.dehors);
  const fns=[sketchBasis,planeBasis,arcAngles,occtV3Compat,xTangentChainOf,occFaceKeys,occBinRead,occBinWrite,
    importIsIges,importReadShape,importStepOcc,importStepMesures,importStepMesuresDe,importStepColors,importStepACouleurs,importLireStepCouleurs,importStepColorsDe,asmSkAretesDe,asmSkFacesDe,stTriForme]; // V1.8.34 : lecture unique d’un STEP coloré // V1.8.14 : vraie forme (fenêtre de tri) // V1.8.8 : couleurs et références d'assemblage lues dans le worker
  const pris=new Set(nd.fn.concat(nd.val,fns.map(f=>f.name),['occt','occtReady','doc','THREE','DEL_BIN_PATH','occtMtFils']));
  const L=['('+faoWkPrelude+')();','var occt=null,occtReady=false,doc=null,occtMtFils=0,DEL_BIN_PATH='+JSON.stringify(DEL_BIN_PATH)+';',
    // repères d'esquisse : vecteurs simples (x, y, z), le reste est un piège
    'function ApWkV3(x,y,z){this.x=x;this.y=y;this.z=z;}\nvar THREE=new Proxy({Vector3:ApWkV3},{get:function(t,k){if(k in t)return t[k];self.__wkTouche("THREE."+String(k));}});'];
  nh.fn.forEach(n=>{if(!pris.has(n)){pris.add(n);L.push('function '+n+'(){self.__wkTouche('+JSON.stringify(n)+');}');}});
  nh.val.concat(['document','window','localStorage','sessionStorage','requestAnimationFrame']).forEach(n=>{
    if(!pris.has(n)){pris.add(n);L.push('var '+n+'=self.__wkFaux('+JSON.stringify(n)+',false);');}
  });
  return L.join('\n')+'\n'+d.dedans+'\n'+fns.map(String).join('\n')+'\n('+apWkMain+')();\n';
}
function apWkUrl(){
  if(apWkCode!==undefined)return apWkCode;
  apWkCode=null;
  try{
    if(typeof Worker!=='function'||typeof Blob!=='function')return null;
    const S=document.getElementsByTagName('script');
    for(let i=0;i<S.length;i++){
      const t=S[i].textContent||'';
      if(t.length>1e5&&t.indexOf('21-apercu-conge-calcul.js')>=0){apWkCode=URL.createObjectURL(new Blob([apWkSource(t)],{type:'text/javascript'}));break;}
    }
  }catch(e){apWkCode=null;}
  return apWkCode;
}
const apWkFaces=new WeakMap();
function apWkGrosse(shape){
  // pièce assez grosse pour valoir l'aller-retour
  let n=apWkFaces.get(shape);
  if(n===undefined){try{const F=occSubShapes(shape,'TopAbs_FACE');n=F.length;occDispose(F);}catch(e){n=0;}apWkFaces.set(shape,n);}
  return n>OCC_LOCAL_FACES;
}
function apWkPossible(shape){
  try{return !apWkOff&&!!shape&&!!(occt.BinTools&&occt.BinTools.Write&&occt.BinTools.Read)&&delWkUsable()&&apWkGrosse(shape)&&!!apWkUrl();}
  catch(e){return false;}
}
function apWkBoot(){
  return {t:'boot',emb:window.__EMB?window.__EMB.blobs:null,js:occtFileUrl(OCCT_FILES.js),wasm:occtFileUrl(OCCT_FILES.wasm),mod:delWkMod,
    compat:occtFileUrl(OCCT_FILES.compat),table:occtFileUrl(OCCT_FILES.table)};
}
function apWkStart(){
  clearTimeout(apWkRepos);apWkRepos=null;
  if(apWk)return apWk;
  const me={w:new Worker(apWkUrl()),pret:false,job:null,base:null,boot:null};
  apWk=me;
  me.w.onmessage=ev=>apWkMsg(me,ev.data||{});
  me.w.onerror=ev=>{try{ev.preventDefault();}catch(e){}apWkPanne(me,(ev&&ev.message)||'erreur du worker');};
  me.boot=setTimeout(()=>apWkPanne(me,'démarrage trop long'),180000);
  const msg=apWkBoot();
  try{me.w.postMessage(msg);}catch(e){msg.mod=null;me.w.postMessage(msg);}
  return me;
}
function apWkArret(){
  // le noyau ne s'interrompt pas : on arrête le worker entier
  const me=apWk;apWk=null;apWkAttente=null;
  if(!me)return;
  try{clearTimeout(me.boot);}catch(e){}
  try{me.w.terminate();}catch(e){}
}
/* V1.7.48 — le même calcul pour les rejeux de fond (ouverture d'une pièce gardée, recalcul après une modification).
   Fred, Carter Droit : « le carter reste long et lague » : après l'ouverture, les congés du fil étaient refaits sur la
   page (10 s et 8 s figées). Le rejeu de fond (apWkFondOk posé pendant chaque pas) attend ici la réponse du worker, en
   rendant la main ; son résultat est repris par le rejeu comme celui d'un aperçu. Refus, panne, petite pièce : sur la page. */
let apWkFondOk=false;       // posé par le rejeu de fond, le temps d'un pas
let apWkFond=null;          // demande {cle, sig, fs, f, doc}
const apWkFondNon=new Set();// clés à calculer sur la page
const apWkFondRes=new Map();// clé → {cle, shape, warnings, champs}
function apWkFondDemande(sig,f,shape){
  // rejeu de fond, congé ou chanfrein sur le point d'être calculé → true : attendre encore
  if(!apWkFondOk||apWkOff)return false;
  try{
    if(occCkGet(sig+featSig(f)+';'))return false;
    const fs=occApercuSig(f),cle=sig+'§'+fs;
    // V1.35.1 : un aperçu « rapide » ne vaut pas résultat → le calcul complet est demandé au worker
    if(apWkSur.has(cle)||apWkFondNon.has(cle)||apWkFondRes.has(cle)||(occApercuMemo&&occApercuMemo.cle===cle&&!occApercuMemo.rapide))return false;
    if(!(apWkFond&&apWkFond.cle===cle)){
      if(!occCkGet(sig)||!apWkPossible(shape))return false;
      if(apWk&&apWk.job&&apWk.job.fond){const u=apWkAttente;apWkArret();apWkAttente=u;} // demande d'avant, plus utile
      apWkFond={cle,sig,fs,f:JSON.parse(JSON.stringify(f)),doc:apWkDoc(),lin:0.5,ang:0.5};
    }
    apWkStart();
    if(!apWk.job)apWkEnvoi();
    return !!apWkFond;
  }catch(e){apWkFond=null;return false;}
}
/* V1.7.52 — même chemin pour une découpe (extrusion, perçage) : la page construit l'outil (ms), le worker fait le
   booléen et le nettoyage des coutures (2 à 3 s sur Carter Droit), l'étape du rejeu reprend le solide (20-70). */
const AP_WK_COUPE_FACES=800; // en dessous, l'aller-retour coûte plus que le calcul
function apWkFondCoupe(sig,ck,f,shape,outil){
  if(!apWkFondOk||apWkOff)return false;
  let r=null;
  try{
    const cle=ck+'§coupe';
    if(occCkGet(ck)||apWkFondNon.has(cle)||apWkFondRes.has(cle))return false;
    if(!(apWkFond&&apWkFond.cle===cle)){
      if(!occCkGet(sig)||!apWkPossible(shape)||!(apWkFaces.get(shape)>AP_WK_COUPE_FACES))return false;
      r=outil();if(!r||!r.shape)return false;
      if(apWk&&apWk.job&&apWk.job.fond){const u=apWkAttente;apWkArret();apWkAttente=u;}
      apWkFond={cle,sig,fs:'coupe',f:null,doc:{},lin:0.5,ang:0.5,coupe:{brep:occBinWrite(r.shape),noms:nomsDe(r.shape),trous:f.type==='hole'}};
    }
    apWkStart();
    if(!apWk.job)apWkEnvoi();
    return !!apWkFond;
  }catch(e){apWkFond=null;return false;}
  finally{if(r){try{r.shape&&r.shape.delete();}catch(e){}occDispose(r.bins||[]);try{r.thr&&r.thr.delete();}catch(e){}}}
}
function apWkFondPrend(cle){const m=apWkFondRes.get(cle);if(m)apWkFondRes.delete(cle);return m||null;}
function apWkFondFini(cle,m){
  if(apWkFond&&apWkFond.cle===cle)apWkFond=null;
  // V1.35.1 : ces clés (toute l'empreinte du début du fil) s'entassaient pour la session ; pas plus que de points de contrôle
  if(!m){apWkFondNon.add(cle);while(apWkFondNon.size>occCkMax())apWkFondNon.delete(apWkFondNon.values().next().value);return;}
  apWkFondRes.set(cle,m);
  while(apWkFondRes.size>2){const k=apWkFondRes.keys().next().value;try{apWkFondRes.get(k).shape.delete();}catch(e){}apWkFondRes.delete(k);}
}
function apWkLibere(){clearTimeout(apWkRepos);apWkRepos=setTimeout(()=>{if(!filModeX&&!(apWk&&apWk.job))apWkArret();},60000);}
function apWkFinMode(){
  // sortie de la commande : calcul en cours abandonné, worker au repos libéré au bout d'une minute
  apWkAttente=null;apWkEchec=null;apWkVue=null;apWkSur.clear();
  if(!apWk)return;
  if(apWk.job&&!apWk.job.fond){apWkArret();return;}
  apWkLibere();
}
function apWkPrepare(shape){
  // entrée dans la commande : le noyau du worker démarre pendant que l'on choisit les arêtes
  try{if(apWkPossible(shape))apWkStart();}catch(e){apWkOff=String(e);}
}
function apWkEnCours(){return !!(apWkAttente||(apWk&&apWk.job&&!apWk.job.fond));}
function apWkAsk(sig,f,shape,bodyId){
  // → null : à calculer sur la page (ou déjà prêt) ; {attente:true} ; {echec}
  if(!apWkPossible(shape))return null;
  const fs=occApercuSig(f),cle=sig+'§'+fs;
  if(apWkSur.has(cle))return null;
  if(occApercuMemo&&occApercuMemo.cle===cle){apWkAbandon(cle);return null;} // prêt
  if(apWkEchec&&apWkEchec.cle===cle)return {echec:apWkEchec};
  if((apWkAttente&&apWkAttente.cle===cle)||(apWk&&apWk.job&&!apWk.job.fond&&apWk.job.cle===cle))return {attente:true};
  if(!occCkGet(sig))return null;
  apWkAbandon(cle);
  if(filModeX)filModeX._okAttente=false; // réglage changé : un « OK » d'avant ne vaut plus
  const mm=occMeshMemo.get(bodyId);
  apWkAttente={cle,sig,fs,lin:(mm&&mm.lin1)||0.5,ang:(mm&&mm.ang1)||0.5,f:JSON.parse(JSON.stringify(f))};
  try{apWkStart();}catch(e){apWkOff=String((e&&e.message)||e);apWkAttente=null;return null;}
  if(!apWkEnvoi())return null;
  return {attente:true};
}
function apWkAbandon(cle){
  // un autre réglage est demandé : le calcul en cours ne sert plus
  if(apWkAttente&&apWkAttente.cle!==cle)apWkAttente=null;
  if(apWk&&apWk.job&&!apWk.job.fond&&apWk.job.cle!==cle)apWkArret();
}
function apWkDoc(){
  return JSON.parse(JSON.stringify({sketches:doc.sketches||[],
    fao:{setups:((doc.fao&&doc.fao.setups)||[]).map(s=>({tools:((s&&s.tools)||[]).filter(x=>x&&x.kind==='chamfer').map(x=>({kind:'chamfer',d:x.d,dt:x.dt}))}))}, // fraises à chanfreiner
    features:(doc.features||[]).filter(f=>f.type==='extrude').map(f=>Object.assign({},f,{apSpan:extrudeSpan(f)}))},(k,v)=>(k&&k[0]==='_')?undefined:v));
}
function apWkEnvoi(){
  const a=apWkAttente||apWkFond,fond=!apWkAttente;
  if(!a||!apWk||!apWk.pret||apWk.job)return true;
  if(!fond)apWkAttente=null;
  const msg={t:'job',fond,n:++apWkN,sig:a.sig,fs:a.fs,f:a.f,lin:a.lin,ang:a.ang,doc:a.doc||apWkDoc(),coupe:a.coupe||null};
  try{
    if(apWk.base!==a.sig){
      const ck=occCkGet(a.sig);if(!ck){if(fond){apWkFondFini(a.cle,null);return true;}return false;}
      msg.brep=occBinWrite(ck);msg.noms=nomsDe(ck);
    }
    apWk.w.postMessage(msg,msg.brep?[msg.brep.buffer]:[]);
  }catch(e){if(fond){apWkFondFini(a.cle,null);return true;}apWkSur.add(a.cle);return false;}
  apWk.base=a.sig;apWk.job={n:msg.n,cle:a.cle,fond};
  return true;
}
function apWkSuite(cle,okPossible){
  // résultat connu : l'aperçu se met à jour ; « OK » cliqué pendant le calcul est appliqué maintenant
  if(!filModeX)return;
  filModeX._wkCle=null;
  const ok=filModeX._okAttente;filModeX._okAttente=false;
  xPreviewUpdate();
  if(ok&&okPossible&&filModeX&&!apWkEnCours())applyExactFillet();
  else if(ok&&apWkEnCours()&&filModeX)filModeX._okAttente=true;
}
function apWkMsg(me,m){
  if(me!==apWk)return;
  if(m.t==='pret'){
    me.pret=true;clearTimeout(me.boot);if(m.mod&&!delWkMod)delWkMod=m.mod;
    if(!apWkEnvoi()&&filModeX)apWkSuite(null,true);
    return;
  }
  if(m.t==='ko'){apWkPanne(me,m.err);return;}
  if(!me.job||m.n!==me.job.n)return;
  if(m.t==='debut')return;
  const cle=me.job.cle,fond=me.job.fond;me.job=null;
  if(fond){
    let s=null;
    if(m.t==='fin'&&m.brep){try{s=occBinRead(m.brep);}catch(e){s=null;}}
    if(s&&m.noms)NOMS_TABLES.set(s,m.noms);
    if(m.t==='non'){me.base=/absente/.test(String(m.err))?null:me.base;try{console.warn('[Recalcul] calcul repris sur la page : '+m.err);}catch(e){}}
    apWkFondFini(cle,s?{cle,shape:s,warnings:m.warnings,champs:m.champs}:null);
    apWkEnvoi();if(!me.job)apWkLibere();
    return;
  }
  if(m.t==='non'){
    try{console.warn('[Aperçu] calcul repris sur la page : '+m.err);}catch(e){}
    apWkSur.add(cle);me.base=/absente/.test(String(m.err))?null:me.base;
    apWkSuite(cle,true);
    return;
  }
  if(m.t==='fin'){
    let s=null;
    if(m.brep){
      try{s=occBinRead(m.brep);}catch(e){s=null;}
      if(!s)apWkSur.add(cle);
      else{
        if(m.noms)NOMS_TABLES.set(s,m.noms);
        occApercuOublie();occApercuMemo={cle,shape:s,warnings:m.warnings,champs:m.champs};if(m.rapide)occApercuMemo.rapide=true;
        apWkVue=m.vue?Object.assign({cle},m.vue):null;
      }
    }else apWkEchec={cle,warnings:m.warnings,err:m.err};
    apWkSuite(cle,!!s);
  }
  if(apWk&&apWkFond)apWkEnvoi();
}
function apWkPanne(me,why){
  if(me!==apWk)return;
  const j=me.job||apWkAttente;
  if(me.job&&me.job.fond){const u=apWkAttente;apWkArret();apWkAttente=u;apWkFondFini(j.cle,null);
    if(u){try{apWkStart();}catch(e){apWkAttente=null;apWkSur.add(u.cle);apWkSuite(u.cle,true);}}
    return;}
  apWkArret();
  if(!me.pret){apWkOff=String(why||'?');try{console.warn('[Aperçu] worker indisponible ('+apWkOff+') — calcul sur la page');}catch(e){}}
  else if(j)apWkSur.add(j.cle); // le noyau du worker a planté sur ce calcul
  if(j)apWkSuite(j.cle,true);
}
function apWkDessin(sig,f,geo){
  // → {g, neuf} : géométrie de l'aperçu montée avec les triangles déjà à l'écran (geo, corps de départ) et ceux des
  // faces neuves ; null : rien pour ce réglage → l'ancien dessin (pièce entière remaillée, 4,5 s sur Carter Droit)
  const V=apWkVue;
  try{
    if(!V||V.cle!==sig+'§'+occApercuSig(f)||!geo||geo.index)return null;
    const P=geo.getAttribute('position').array,N=geo.getAttribute('normal').array,gr=new Map();
    ((geo.userData&&geo.userData.occGroups)||[]).forEach(g=>gr.set(g.f,g));
    const neuve=new Map();V.gr.forEach(g=>neuve.set(g.f,g));
    const src=[];let n=0;
    for(let i=0;i<V.rang.length;i++){
      const j=V.rang[i],g=j<0?neuve.get(i):gr.get(j);
      if(!g){if(j>=0)return null;continue;} // face de l'écran introuvable : ancien dessin
      src.push([g,j<0,i,n]);n+=g.count;
    }
    const p=new Float32Array(n*9),q=new Float32Array(n*9),groups=[];
    src.forEach(([g,nv,i,o])=>{
      p.set((nv?V.pos:P).subarray(g.start*9,(g.start+g.count)*9),o*9);
      q.set((nv?V.nrm:N).subarray(g.start*9,(g.start+g.count)*9),o*9);
      groups.push({f:i,start:o,count:g.count});
    });
    const G=new THREE.BufferGeometry();
    G.setAttribute('position',new THREE.BufferAttribute(p,3));
    G.setAttribute('normal',new THREE.BufferAttribute(q,3));
    G.userData.occGroups=groups;
    return {g:G,neuf:V.neuf};
  }catch(e){return null;}
}
