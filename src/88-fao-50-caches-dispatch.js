/* ----- cache de parcours + de maillage -----
   Une même opération était recalculée 6 à 8 fois PAR INTERACTION souris
   (arbre, aperçu, fiche, stats, temps, viewer…) — pour l'ébauche 3D cela
   coûtait 6 × 76 s de gel. Le maillage OCCT et les moves sont donc mis en
   cache, invalidés par la clé ci-dessous.
   Clé = génér. de corps maillés + opération + posage, SANS les champs
   purement UI (hidden / on / geoBlocked / limit.stale / open) : replier,
   sélectionner, afficher/masquer une trace = HIT instantané. */
let faoOpMovesMap=null, faoBodyMeshMap=null, faoBodyMeshFn=null, faoBodyGen=0;
function faoOpMovesHit(op){ try{ return faoOpMovesMap?faoOpMovesMap.get(op):null; }catch(e){ return null; } }
function faoOpMovesStore(op,key,mv){
  try{ if(!faoOpMovesMap)faoOpMovesMap=new WeakMap();
       faoOpMovesMap.set(op,{key:key,mv:mv}); }catch(e){}
}
function faoOpSig(op){
  const o={};
  const skip={name:1,hidden:1,on:1,geoBlocked:1,geoDiag:1,restDiag:1,garde:1,stale:1,cut:1,tangent:1,expr:1,pname:1,exprErr:1,finTool:1,ctrlStop:1,ctrlVar:1,ctrlFVar:1,ctrlMax:1,ctrlKeep:1}; // ctrl… : arrêt, variable et limite du contrôle de cote (V1.35.10) — écrits par le programme, aucun effet sur le tracé // finTool : outil de l'opération liée (V1.5.1), sans effet sur l'ébauche // expr / pname : formules ƒx (V0.95.0) — seule la valeur compte // cut : vitesses/avances (2026-10-15-010) — aucun effet sur le tracé ; tangent : aide à la saisie des faces (2026-10-21-003)
  try{
    for(const k in op){
      if(!Object.prototype.hasOwnProperty.call(op,k)||skip[k])continue;
      const v=op[k];
      if(k==='limit'&&v&&typeof v==='object'){
        const L={};
        for(const kk in v) if(Object.prototype.hasOwnProperty.call(v,kk)&&kk!=='stale'&&kk!=='missing'&&kk!=='expr'&&kk!=='pname'&&kk!=='exprErr')L[kk]=v[kk];
        o.limit=L;
      }else if(k==='limit2'&&v&&typeof v==='object'){
        // 2026-10-08-003 : zone interieure — mêmes règles que la zone
        // extérieure : les drapeaux transitaires ne changent jamais la clé.
        const L2={};
        for(const kk in v) if(Object.prototype.hasOwnProperty.call(v,kk)&&kk!=='stale'&&kk!=='missing'&&kk!=='expr'&&kk!=='pname'&&kk!=='exprErr')L2[kk]=v[kk];
        o.limit2=L2;
      }else if((k==='faces'||k==='protect')&&Array.isArray(v)){
        // le nom d'une face choisie (89) ne change pas le parcours : hors de la clé
        o[k]=v.map(function(q){if(!q||!q.nom)return q;const c=Object.assign({},q);delete c.nom;return c;});
      }else o[k]=typeof parSansFx==='function'?parSansFx(v):v;
    }
  }catch(e){ return op; }
  // 2026-10-21-007 : version du traitement des faces rouges — seules les
  // opérations À intouchables changent de parcours (chaînes densifiées sous la
  // zone 3D, volume « devant la face ») : elles seules sont à régénérer, pas
  // tout le cache (CACHE_VER inchangé).
  // V1.5.3 : passes posées pile sur un fond calculées 0,001 au-dessus (dessus de palier usiné) —
  // seules les ébauches qui en ont (Fond 0, finir le fond, finition liée) sont à régénérer
  if(op&&op.type==='rough3d'&&(op.finDe||op.finitFond||!(faoRA(op).axial>1e-9)))o._fondV=1;
  if(faoContourFinAutre(op))o._finAutre=1; // contour : la finition part dans l'opération liée (autre fraise)
  if(faoTrochFinAutre(op))o._finAutre=1; // V1.35.9 : trochoïdal, idem
  if(faoPocketIslFinAutre(op))o._finAutre=1; // V1.39.0 : poche à îlots, idem
  if(faoFinPere(op)){ delete o.ctrl; delete o.ctrlF; } // V1.35.14 : mesure faite par l'opération liée
  // V1.38.9 : sauf réglage d'avant resté dans le fichier (parois ou fond finis par la fraise d'ébauche) : là le parcours en dépend
  if(faoFinPere(op)&&!(op.finitParois||op.finitFond))delete o.seul; // V1.35.11 : avec une fraise de finition, « uniquement » ne change que la séquence
  // V1.38.9 : finition 3D avec mesure du fond — la correction maxi sert à repérer les pieds de paroi (faoCtrlEtiquettes3D)
  if(op&&op.finDe&&faoFin3D(op)&&faoCtrlFOn(op)&&Math.abs(faoCtrlMax(op)-0.3)>1e-9)o._ctrlMax=faoCtrlMax(op);
  // V1.35.12 : passes de finition faites par l'opération liée : hors de la clé de l'ébauche
  if(op&&!op.finDe&&(faoFin3D(op)||faoContourFinAutre(op)||faoPocketIslFinAutre(op)))['finMurN','finFondN','finMurs','finFd','finMeme','finPaliers'].forEach(function(k){ delete o[k]; });
  if(op&&!op.finDe&&!faoParoisOn(op)&&!faoContourProfil(op)){ delete o.finTrous; delete o.finPaliers; } // V1.5.3 / V1.5.4 : réglages de la finition seulement
  if(Array.isArray(op&&op.protect)&&op.protect.length)o._redV=3; // 2026-10-22-006 : volume « devant » borné (peau du corps-brut, hauteur de la face)
  // V0.99.20 : finition en crêtes constantes refaite (lissage 3D, couture façon Fusion) —
  // seules ces opérations sont à régénérer (CACHE_VER inchangé)
  if(op&&op.type==='geofinish'&&op.traj==='scallop'&&!(op.finFusion===0||op.finFusion==='0'))o._scV=2;
  // V1.6.5 : ébavurage auto — arêtes des autres opérations Chanfrein du posage sautées
  if(op&&op.type==='chamfer'&&op.auto&&typeof faoChaDejaSig==='function'){const s=faoChaDejaSig(op);if(s&&s!=='[]')o._deja=s;}
  // V1.6.6 : chanfreins auto — cône contrôlé sur toute sa hauteur, angles 60–120°, bord de poche ronde :
  // seules ces opérations sont à régénérer (CACHE_VER inchangé)
  if(op&&op.type==='chamfer'&&op.auto)o._chaV=2;
  // V1.7.4 : retours dans le vide étiquetés (Trochoïdal) — seules ces opérations sont à régénérer
  // V1.35.1 : retours à l'avance de coupe là où la fraise toucherait encore de la matière — idem (3)
  if(op&&op.type==='troch')o._trV=3;
  return o;
}
let faoMovesFpMap=null;
let faoFpParts=''; // derniere liste hachee par faoSetupFp : id:empreinte_nb par corps // WeakMap (maillage deja memoise) -> empreinte du contenu
function faoMeshFp(mm){
  // Empreinte CONTENUE du maillage d'un corps — identique d'une session a l'autre,
  // contrairement a faoBodyGen (compteur de session, repasse a 0 au F5). Quantification
  // a 0,001 mm : absorbe les ecarts d'arrondi entre deux executions du meme solide.
  // INDEPENDANTE DE L'ORDRE : deux rejeux du meme solide enumerent les faces autrement
  // (les positions de reference des filtres derivent de 1e-9 entre deux enregistrements
  //  -> meme contour, autre ordre de triangles). Hacher la sequence classait les memes
  // points dans un autre ordre = autre cle = « cache perdu a chaque rafraichissement »
  // alors que le solide ne bougeait pas d'un cheveu (sonde : empreinte TRIEE identique
  // sur les deux etats, empreinte sequentielle differente).
  if(!mm||!mm.v||!mm.v.length)return '0';
  if(!faoMovesFpMap){ try{ faoMovesFpMap=new WeakMap(); }catch(e){ faoMovesFpMap=null; } }
  if(faoMovesFpMap){ const e=faoMovesFpMap.get(mm); if(e)return e; }
  const v=mm.v, t=new Array(v.length);
  for(let i=0;i<v.length;i++){
    const p=v[i];
    t[i]=(Math.round(((p&&+p[0])||0)*1000)|0)+','+(Math.round(((p&&+p[1])||0)*1000)|0)+','+(Math.round(((p&&+p[2])||0)*1000)|0);
  }
  t.sort();
  const s=t.join('|');
  let h=2166136261;
  for(let i=0;i<s.length;i++){ h^=s.charCodeAt(i); h=Math.imul(h,16777619); }
  const fp=(h>>>0).toString(36)+'_'+v.length;
  if(faoMovesFpMap){ try{ faoMovesFpMap.set(mm,fp); }catch(e){} }
  return fp;
}
function faoSetupFp(job){
  // Solide machine par CE posage (corps reels du document, filtres comme faoActiveMesh).
  // 'nb' = pas encore de maillage (document non reconstruit) : la lecture differee
  // reessaiera plutot que de memoriser une cle fausse.
  try{
    if(typeof bodies==='undefined'||!bodies||!bodies.length)return 'nb';
    const only=(job&&Array.isArray(job.bodies))?job.bodies:null;
    const parts=[],diag=[];
    for(let bi=0;bi<bodies.length;bi++){
      const b=bodies[bi];
      if(!b||b.ghost||b.visible===false)continue;
      if(only&&only.indexOf(b.id)<0)continue;
      const mm=faoMeshFromBodyCached(b);
      if(!mm)continue;
      // V1.5.33 : posage « sans perçages ni chanfreins » — empreinte des fonctions de la copie
      // (src/89-fao-sans-details.js) : la copie n'est refaite qu'au calcul d'un parcours
      const sd=(faoSdOn(job)&&faoSdForme(b))?faoSdSig(b,faoSdMode(job)):null; // V1.6.33 : STEP seul compris
      if(sd){ parts.push('sd'+sd); diag.push(String(b.id)+':sd'+sd); continue; }
      // Le hash porte la GEOMETRIE seule : l'identite du corps n'entre dans aucune
      // trajectoire (faoActiveMesh fusionne les maillages visibles, sans id). Un id
      // qui bouge entre deux sessions rendait la cle fausse alors que le solide et
      // le parcours étaient identiques. L'id reste dans la liste DIAGNOSTIC.
      const fp=faoMeshFp(mm);
      parts.push(fp);
      diag.push(String(b.id)+':'+fp);
    }
    if(!parts.length){ faoFpParts=''; return 'nb'; }
    const str=parts.join('|');
    faoFpParts=diag.join('|');
    let h=2166136261;
    for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}
    return (h>>>0).toString(36)+'_'+parts.length+faoFrameSig(job); // repère orienté : autre solide
  }catch(e){ return 'x'; }
}
function faoOpMovesKey(op,job){
  try{
    // Normalisation AVANT hachage : faoRoot() le fait a chaque acces, mais une
    // cle calculee hors de cette voie (migration, appel direct) voyait un op
    // SANS minipasses/laisse puis un op AVEC -> « cle differente » a chaque
    // ouverture alors que RIEN n'avait bouge. Idempotent : aucun effet de bord.
    // repère propre (3+2) : la clé est TOUJOURS celle du posage vu par l'opération — qu'on la
    // calcule avec le posage (lecture du cache, F5, contrôles) ou pendant le calcul (faoOpJob)
    try{ if(op&&op.frame&&!(job&&job.__opJob===op)&&typeof faoOpFrame==='function'){ const fr=faoOpFrame(job,op); if(fr)job=faoOpJob(job,op,fr); } }catch(e){}
    // V0.26.0 : Haut/Bas suivant une référence (brut, modèle, face) — résolus AVANT la
    // signature : un brut modifié déplace ztop/zbot, donc la clé
    try{ faoHtsSync(op,job); }catch(e){}
    const inh=!!(job&&job.__opJob);
    // champs du VRAI posage, dans SON ordre (nettoyage compris : jamais sur le posage vu par
    // l'opération, qui en garderait une copie et changerait l'ordre de la clé d'une session à l'autre)
    const base=inh?Object.getPrototypeOf(job):job;
    if(base&&Array.isArray(base.ops))faoSanitiseOps(base);
    const js={};
    for(const k in base){
      if(!Object.prototype.hasOwnProperty.call(base,k)||k==='ops'||k==='open')continue;
      if(k==='name'||k==='id')continue; // libelle / identifiant : jamais une trajectoire
      if(k==='sansDetails'||k==='sansPercages'||k==='sansChanfreins'||k==='sansPoches'||k==='poches'||k==='sansTrousD')continue; // V1.5.33 : dans l'empreinte du solide (faoSetupFp) — seules les opérations qui lisent le modèle changent
      if(k==='liftMin')continue; // V0.61.0 : appliqué après le calcul (faoOpLinks), aucun parcours à refaire
      if(k==='rayonPct'||k==='accDist')continue; // V1.40.0 : estimation du temps seulement (src/88-fao-63-temps.js)
      if(k==='holeInfo')continue; // nature des trous d'un STEP (taraudé…) : aucun effet sur les tracés
      if(k==='struck'||k==='struckOn')continue; // V0.99.40 : posage gelé — aucun tracé ne change (gel = triangles partout, avant)
      if(k==='toolOrder')continue; // V0.99.76 : ordre d'usinage — seules les opérations qui lisent les précédentes en dépendent (ci-dessous)
      if(k==='sketches'||k==='walls')continue; // V0.23.20 : esquisses/corps FAO -> géométrie seule (ci-dessous)
      if(k==='expr'||k==='pname'||k==='exprErr')continue; // formules ƒx (V0.95.0) : seule la valeur compte
      js[k]=typeof parSansFx==='function'?parSansFx(job[k]):job[k]; // posage vu par l'opération : son brut (repère de l'opération)
    }
    if(inh){ js.stock=job.stock; js.opFrame=job.frame; js.originZero=true; }
    // V0.23.20 : corps FAO actifs (murs) — empreinte de leur prisme ; absent sans corps
    // (clés des documents sans murs inchangées)
    const wsig=faoWallsSig(job); if(wsig)js.walls=wsig;
    // V1.5.10 : corps FAO « Matière de la pièce » (ajoutés au modèle) ; absent sans eux
    if(faoMeshOp(op)){ const fsig=faoFillSig(job); if(fsig)js.fill=fsig; }
    // Seul l'outil de CETTE operation influence ses parcours : modifier T3 ne
    // doit pas rendre perimes les traces des operations qui tournent en T1.
    // 2026-10-15-010 : sous-ensemble HISTORIQUE de la fiche (faoToolKeyObj) — les champs
    // ajoutés (longueurs, avances…) ne changent aucune trajectoire et ne périment rien.
    if(js&&js.tools)js.tools=[faoToolKeyObj(faoToolById(job,op&&op.toolId))];
    // Une operation ne depend QUE d'elle-meme, de son outil, du brut/du maillage
    // (faoBodyGen) — ET, pour la GEOFINITION uniquement, des operations qui la
    // PRECEDENT (faoGeoHasRrough lit leur type et leur etat actif). Tout le reste
    // ne change rien a SES tracés : modifier une autre operation ne la marquait
    // deja pas ... sauf avant, ou la cle embarquait la signature de TOUTES les
    // operations — d'ou un triangle sur tout le posage pour une seule modif.
    let dep=null;
    if(op&&op.type==='geofinish'){
      const ops=(job&&job.ops)||[];
      let idx=-1;
      for(let i=0;i<ops.length;i++){ const q=ops[i];
        if(q===op||(op.id&&q&&q.id===op.id)){ idx=i; break; } }
      // V0.95.3 : une répétition ne touche aucun parcours (clés des documents sans répétition inchangées)
      dep=idx<0?['absent']:ops.slice(0,idx+1).filter(function(q){ return !faoIsPattern(q); }).map(function(q){
        return [q&&q.id,q&&q.type,q&&q.on!==false?1:0];
      });
      // V0.99.76 : ordre par outil — l'ébauche peut passer après la finition (ou avant) :
      // marquée seulement si la réponse change (entrée de la finition, faoGeoHasRrough)
      if(faoToolOrder(job)!=='list'){
        const hs=faoGeoHasRrough(job,op);
        if(hs!==faoGeoHasRroughListe(job,op))dep=['ordre-ebauche',hs?1:0,dep];
      }
    }
    // V0.99.3 : crêtes constantes — tous les fronts (plus 12 au plus) : seules ces finitions
    // sont à refaire (CACHE_VER inchangé : les autres opérations gardent leurs parcours)
    if(op&&op.type==='geofinish'&&op.traj==='scallop')dep=['cretes-fronts','trous-10',dep]; // V0.99.5 : trous ignorés par défaut
    // V0.99.6 : ébauche Contours — croisement des passes de paroi aux coupures, limite à 0,01 mm près :
    // seules ces ébauches sont à refaire (CACHE_VER inchangé)
    if(op&&op.type==='rough3d'&&op.mode==='contours')dep=['contours-croise','couloirs',dep]; // V0.99.7 : couloirs étroits = chaînes exactes
    // V0.99.7 : rampe le long d'une paroi reprise à la cote (Trochoïdal, Escargot, Contours)
    if(op&&op.type==='rough3d'&&(op.mode==='escargot'||op.mode==='anneaux'||op.mode==='contours'))dep=['rampe-reprise',dep];
    // V1.35.4 : paroi finie au passage — entrée par le bout de la paroi (paroi, arc, paroi d'un trait) :
    // seules ces ébauches sont à refaire (PARCOURS_VER inchangé)
    if(op&&op.type==='rough3d'&&op.paroiPassage)dep=['paroi-coin',dep];
    // V0.99.72 : « Finir une région avant la suivante » dans une zone — une coupe hors zone ne relie
    // plus les poches (faoRegionOrder) : seules ces ébauches sont à refaire (CACHE_VER inchangé)
    if(op&&op.type==='rough3d'&&op.parRegion&&(op.limit||op.limit2))dep=['region-zone',dep];
    // V0.99.90 : surfaçage — une seule ligne quand la fraise couvre toute la largeur du brut :
    // seuls ces surfaçages sont à refaire (CACHE_VER inchangé)
    if(faoFacingUneOp(op,job))dep=['ligne-unique',dep];
    // V1.8.24 : surfaçage piloté par l'écart — plus de ligne sur la face déjà usinée : seuls ces
    // surfaçages sont à refaire (PARCOURS_VER inchangé)
    else if(op&&op.type==='facing'&&!(isFinite(+op.np)&&Math.floor(+op.np)>=2))dep=['sans-ligne-vide',dep];
    // V0.99.18 : contour — rapide dans le vide : dépend du brut et des opérations qui le précèdent
    if(faoContourVideOn(op)){ const rd=faoRestDep(op,job); if(rd===null)return null; dep=dep?['vide',rd,dep]:['vide',rd]; }
    // V0.99.85 : contour à la fraise 3 tailles — descente à côté de la matière restante (brut, opérations précédentes)
    if(faoContourProfil(op)&&faoToolIsSlot(faoToolById(job,op.toolId))){ const rd=faoRestDep(op,job); if(rd===null)return null; dep=['3tailles',rd]; }
    // V0.99.86 : découpe 3 tailles — entrée et sortie contrôlées sur la matière restante
    if(faoSlotCut(op)){ const rd=faoRestDep(op,job); if(rd===null)return null; dep=['decoupe3t',rd]; }
    // V1.5.3 : finition de l'ébauche — entrées dans la matière déjà enlevée (opérations précédentes)
    if(op&&((faoFin3D(op)&&op.finDe)||faoParoisOn(op))){ const rd=faoRestDep(op,job); if(rd===null)return null; dep=dep?['finAir',rd,dep]:['finAir',rd]; }
    // V1.5.26 : finition des parois — seulement le long des parois verticales (faoFinParoiFn) :
    // seules ces finitions sont à refaire (CACHE_VER inchangé)
    if(op&&((faoFin3D(op)&&op.finDe)||faoParoisOn(op)))dep=['paroi-verticale',dep];
    // V0.99.0 : BRUT RESTANT — l'ébauche dépend des parcours des opérations qui la précèdent
    if(faoRestOn(op)){ const rd=faoRestDep(op,job); if(rd===null)return null; dep=dep?['restant',rd,dep]:['restant',rd];
      // V0.99.5 : crêtes constantes en brut restant = zone intérieure (plus de découpe après)
      if(op.type==='geofinish'&&op.traj==='scallop')dep=['restant-zone',dep];
      // V1.41.0 : languettes plus minces qu'une maille vues au pied des parois (faoRestFins) — seules ces opérations sont à refaire
      if(faoRestFin(op)||faoRestPost(op))dep=['languettes',dep]; }
    // V0.99.96 : profils (contour, chanfrein, contour 3 tailles) — congés en G2 / G3 : seules ces
    // opérations sont à refaire (CACHE_VER inchangé)
    if(op&&(faoContourProfil(op)||op.type==='chamfer'))dep=['arcs-g2g3',dep];
    // V0.99.97 : contour sur profil — même entrée à chaque niveau, la fraise reste en bas entre
    // les niveaux, approche droit sur la vraie entrée (seuls ces contours sont à refaire)
    if(op&&faoContourProfil(op))dep=['entree-niveaux-v1',dep]; // V1.0.0 : passage entre niveaux dans le vide
    // V1.35.0 : Trochoïdal / Poche à îlots — brut plus haut que l'opération, sans surfaçage actif avant :
    // la première entrée part du brut (faoBrutDessus). Marque absente sinon : les parcours calculés
    // avec un surfaçage avant, ou sur un brut à hauteur, gardent leur clé (PARCOURS_VER inchangé).
    if(op&&(op.type==='troch'||op.type==='pocketisl')&&faoBrutDessus(op,job)>+op.ztop+0.01)dep=['depuis-brut',dep];
    // V1.35.9 : finition du trochoïdal par une autre fraise — dépend de la fraise des boucles (ce qu'elles ont vidé)
    if(op&&op.type==='troch'&&op.finDe){ const e=faoTrochEb(op,job); dep=['troch-fin',e?[e.D,e.radial,e.pas,e.fin]:0,dep]; }
    // V1.35.2 : géodésique — ses descentes en rapide s'arrêtent au-dessus de la matière laissée par les opérations
    // d'avant (faoPlongeesSurBrut) : elle en dépend même hors « brut restant ». Seules ces opérations sont à refaire.
    if(op&&op.type==='geodesic'){ let rd=null; if(!faoRestOn(op)){ try{ rd=faoRestDep(op,job); }catch(e){ rd=null; } } dep=['plongee-brut',rd,dep]; }
    // V1.35.0 : finition de l'ébauche / des parois — la longueur de coupe de la fraise retire des tours
    // de paroi (faoFinSansRedite, finLc). Saisie sur la fiche, elle entre dans la clé ; non saisie, elle
    // se déduit du Ø (déjà dans la clé) : rien n'est ajouté, ces parcours gardent leur clé.
    if(op&&((faoFin3D(op)&&op.finDe)||faoParoisOn(op))){ const tl=faoToolById(job,op.toolId),lc=tl?+tl.lc:NaN; if(isFinite(lc)&&lc>0)dep=['lc',lc,dep]; }
    let body='0'; // hors ebauche 3D/geofinition : aucun dependence au solide
    if(faoMeshOp(op)){
      // V1.5.33 : l'opération Chanfrein lit la vraie pièce (posage « sans perçages ni chanfreins »)
      const fp=op.type==='chamfer'?faoReel(function(){return faoSetupFp(job);}):faoSetupFp(job);
      // Solide pas encore construit ('nb') ou ilegitime ('x') : AUCUNE cle possible.
      // Une clé « nb|… » ne pouvait matcher aucune entrée (la lecture l'écartait déjà)
      // mais elle rendait st true -> triangle rouge pose DES l'ouverture, avant meme
      // que le solide existe — et il ne retombait jamais.
      if(fp==='nb'||fp==='x')return null;
      body=fp;
    }
    return body+'|'+JSON.stringify([faoOpSig(op),js,dep]);
  }catch(e){ return null; } // non sérialisable -> pas de cache (toujours juste)
}
function faoMeshFromBodyCached(b){
  if(faoBodyMeshFn!==faoMeshFromBody){
    faoBodyMeshFn=faoMeshFromBody;
    try{ faoBodyMeshMap=new WeakMap(); }catch(e){ faoBodyMeshMap=null; }
    faoBodyGen++;
  }
  if(faoBodyMeshMap){ const e=faoBodyMeshMap.get(b); if(e)return e; }
  let m=null;
  try{ m=faoMeshFromBody(b); }catch(e){ m=null; }
  if(m&&faoBodyMeshMap){ try{ faoBodyMeshMap.set(b,m); faoBodyGen++; }catch(e){} }
  return m;
}
/* ----- cache persistant des parcours (IndexedDB) -----
   Objectif : ne plus RECALCULER les trajectoires a chaque ouverture (l'ebauche 3D
   du document reel coute ~90 s). On ne met PAS les parcours dans le MODÈLE
   (71 Ko) : 286 000 points = 7,9 Mo, et l'autosave tient dans 5 Mo de localStorage.
   Une entree PAR operation, reecrite a chaque generation -> stockage borne.
   L'entree n'est servie que si sa cle est EXACTEMENT celle du moment present et si
   la VERSION DU CODE est la meme : sinon on recalcule, comme avant. */
let faoMovesWritten=null; // Set idbKey|cle -> deja ecrit dans cette session
let faoMovesWhy=null;     // Map idbKey -> {why:'absente'|'format'|'version'|'cle',...}
let faoBundleWantReport=false; // un .miniFusion vient d'etre ouvert : dire ce qu'il contient
function faoKeyDiff(a,b){
  // Deux cles de parcours differentes : POURQUOI ? « cle differente » ne disait
  // rien (solide ? outil ? parametres ?) et la moitie du diagnostic restait a
  // faire a la main. Compare d'abord l'empreinte du solide, puis chaque
  // composante du JSON : le motif remonte mot pour mot dans l'infobulle du ⚠.
  try{
    if(a===b)return '';
    const pa=String(a==null?'':a).split('|'), pb=String(b==null?'':b).split('|');
    const fa=pa.shift(), fb=pb.shift();
    if(fa!==fb)return 'empreinte du SOLIDE differente ('+(fa||'vide')+' -> '+(fb||'vide')+')';
    let ja=null,jb=null;
    try{ ja=JSON.parse(pa.join('|')); }catch(e){}
    try{ jb=JSON.parse(pb.join('|')); }catch(e){}
    if(!Array.isArray(ja)||!Array.isArray(jb))return 'cle differente';
    const d=[];
    const one=function(x,y,lab){
      if(JSON.stringify(x)===JSON.stringify(y))return;
      if(!x||!y||typeof x!=='object'||typeof y!=='object'){ d.push(lab); return; }
      const ks={};
      Object.keys(x).forEach(function(k){ks[k]=1;});
      Object.keys(y).forEach(function(k){ks[k]=1;});
      Object.keys(ks).forEach(function(k){
        let sx='',sy='';
        try{ sx=JSON.stringify(x[k]); }catch(e){ sx='?'; }
        try{ sy=JSON.stringify(y[k]); }catch(e){ sy='?'; }
        if(sx!==sy)d.push(lab+k);
      });
    };
    one(ja[0],jb[0],'operation.');
    one(ja[1],jb[1],'posage.');
    one(ja[2],jb[2],'dependance.');
    if(!d.length)return 'cle differente';
    return d.slice(0,6).join(', ')+(d.length>6?' …':'');
  }catch(e){ return 'cle differente'; }
}
function faoPartsDiff(a,b){
  // Compare la liste des corps haches, corps par corps : « empreinte du solide
  // differente » ne disait pas SIQUEL corps ni SI c'etaient les memes sommets.
  // meme nombre de sommets + autre hash => les coordonnees ont bouge (matrixWorld,
  // rejeu, jitter OCCT) ; nombre different => le maillage lui-meme a change.
  try{
    if(!a||!b)return '';
    const M=function(s){
      const m={};
      String(s).split('|').forEach(function(p){
        const i=p.indexOf(':'); if(i<0)return;
        const id=p.slice(0,i), fp=p.slice(i+1), j=fp.lastIndexOf('_');
        m[id]={fp:fp,n:j<0?0:+fp.slice(j+1)};
      });
      return m;
    };
    const X=M(a), Y=M(b), d=[];
    for(const id in X){
      if(!(id in Y)){ d.push('corps '+id+' disparu'); continue; }
      if(X[id].fp===Y[id].fp)continue;
      if(X[id].n&&Y[id].n&&X[id].n!==Y[id].n)
        d.push('corps '+id+' : '+X[id].n+' -> '+Y[id].n+' sommets');
      else
        d.push('corps '+id+' : memes sommets, coordonnees differentes ('
          +X[id].fp.split('_')[0]+' -> '+Y[id].fp.split('_')[0]+')');
    }
    for(const id in Y){ if(!(id in X))d.push('corps '+id+' apparue'); }
    if(!d.length)return '';
    return d.slice(0,3).join(' ; ')+(d.length>3?' …':'');
  }catch(e){ return ''; }
}
function faoMovesWhySet(k,why,info){
  // Pourquoi une entree du cache a-t-elle ete REJETEE a la lecture ? Sans cela,
  // « 1 operation sans parcours en memoire » ne dit jamais si la trace n'existe
  // pas, si elle vient d'un ancien moteur, ou si sa cle (donc le SOLIDE) a bouge.
  try{
    if(!k)return;
    if(!faoMovesWhy)faoMovesWhy=new Map();
    if(!why){ faoMovesWhy.delete(k); return; }
    const e={why:why};
    if(info)for(const kk in info)e[kk]=info[kk];
    faoMovesWhy.set(k,e);
  }catch(e){}
}
function faoMovesWhyGet(job,op){
  try{ return (faoMovesWhy&&faoMovesWhy.get(faoMovesIdbKey(job,op)))||null; }
  catch(e){ return null; }
}
function faoMovesWhyShort(job,op){
  // Forme COURTE, pour la barre d'etat (le detail complet est dans l'infobulle du ⚠).
  const w=faoMovesWhyGet(job,op);
  if(!w)return '';
  if(w.why==='version')return 'trace ecrite par un ancien moteur ('+w.ver+')';
  if(w.why==='cle')return w.d||'cle differente : outil / parametres / SOLIDE modifies';
  if(w.why==='absente')return 'jamais generate ici (ou cache purge)';
  if(w.why==='format')return 'entree de cache illisible';
  return '';
}
let faoMovesPreloading=false, faoMovesPreloaded=false;
// Reessais : a l'ouverture le solide n'existe pas encore (restoreViewCache +
// rejeu exact). Sans reprise automatique, la lecture s'arretait sur « nb » et le
// premier clic recyclait tout le calcul (90 s) alors que rien n'etait perime.
let faoMovesRetry=0, faoMovesRetryT=null;
function faoMovesIdbKey(job,op){
  return 'faoMoves:'+((job&&job.id)||'_')+':'+((op&&op.id)||'_');
}
function faoSolidSettled(){
  // Le corps affiche vient-il du REJEU exact, ou du REPLI D'IMAGE ?
  // restoreViewCache() remet des corps « cached » SANS shape : la FAO lit alors le
  // maillage d'affichage (l'interception « corps blindés » exige b.shape). Le rejeu
  // exact remplace ensuite ces corps par des corps kind:'body' AVEC shape ->
  // AUTRE source, AUTRE empreinte. Generer pendant cette fenetre ecrivait une entree
  // maudite : valable 3 secondes, rouge des l'ouverture suivante — cas exact de
  // « l'Ébauche 3D perd son cache a chaque refresh ».
  // Tant que c'est faux : on ne lit pas, on n'ecrit pas, on ne genere pas.
  try{
    // V0.99.51 : trous débouchants en calcul sur les workers (89-fao-percage) : perçages pas encore à jour
    if(typeof faoTrousAttente!=='undefined'&&faoTrousAttente>0)return false;
    // V0.99.52 : recalcul de fond en cours (31) : la pièce affichée n'est pas encore celle du document
    if(typeof fondEnCours==='function'&&fondEnCours())return false;
    if(typeof bodies==='undefined'||!bodies||!bodies.length)return true;
    for(let i=0;i<bodies.length;i++){
      const b=bodies[i];
      if(!b||b.ghost||b.visible===false)continue;
      if(b.cached===true&&!b.shape)return false;
    }
    return true;
  }catch(e){ return true; }
}
let faoRegenWhenSettled=false; // « Tout régénérer » pressé pendant le rejeu
function faoRegenFlush(){
  try{
    try{ if(!faoRegenWhenSettled&&typeof faoMaillagesAvance==='function')faoMaillagesAvance(); }catch(e){} // V1.41.3
    if(!faoRegenWhenSettled)return;
    if(!faoSolidSettled())return;
    faoRegenWhenSettled=false;
    faoPreviewGenerate();
  }catch(e){}
}
function faoMovesReady(){
  // Hors navigateur (harnais de tests) ou IDB indisponible : simplemente desactive.
  try{ return !!(typeof indexedDB!=='undefined'&&indexedDB&&
                 typeof idbSet==='function'&&typeof idbGet==='function'); }
  catch(e){ return false; }
}
function faoMovesReset(){
  // Nouveau document : l'ecriture doit repartir, et la lecture differeree aussi.
  try{ if(faoMovesWritten&&faoMovesWritten.clear)faoMovesWritten.clear(); }catch(e){}
  try{ if(faoMovesWhy&&faoMovesWhy.clear)faoMovesWhy.clear(); }catch(e){}
  try{ if(faoMovesRetryT){ clearTimeout(faoMovesRetryT); faoMovesRetryT=null; } }catch(e){}
  faoMovesPreloading=false;
  faoMovesPreloaded=false;
  faoMovesRetry=0;
  faoMovesFpSeen=null; // aucun solide lu pour ce document : la prochaine lecture compte
}
function faoMovesEngSig(job){
  // Ce qui NE se voit pas dans la cle mais change l'empreinte du solide : le
  // moteur (exact vs repli maillage), l'identite et le TYPE des corps visibles
  // (kind:'body' -> geometrie d'outillage occXDefl, sinon maillage d'affichage).
  // Rangee dans l'entree, elle permet de dire « le solide a change de source »
  // plutot que « cle differente » quand c'est exactement le cas.
  try{
    if(typeof bodies==='undefined'||!bodies)return '';
    const only=(job&&Array.isArray(job.bodies))?job.bodies:null;
    const L=[];
    for(let i=0;i<bodies.length;i++){
      const b=bodies[i];
      if(!b||b.ghost||b.visible===false)continue;
      if(only&&only.indexOf(b.id)<0)continue;
      L.push(b.id+'#'+(b.kind||'?')+(b._faoGeo?'*':''));
    }
    return (typeof builtEngine==='string'?builtEngine:'?')+'|'+L.join(',');
  }catch(e){ return ''; }
}
function faoMovesSave(job,op,key,mv){
  // Ecriture ASYNCHRONE et sans effet de bord : une panne d'IndexedDB ne bloque
  // ni l'apercu ni l'export (on recalcule simplement, comme aujourd'hui).
  try{
    if(!faoMovesReady()||!key||!mv)return;
    if(!faoSolidSettled())return; // clé calculée sur le repli : elle ne vaudra plus
    if(!faoMovesWritten)faoMovesWritten=new Set();
    const k=faoMovesIdbKey(job,op);
    const tag=k+'|'+key;
    if(faoMovesWritten.has(tag))return;
    faoMovesWritten.add(tag);
    Promise.resolve(idbSet(k,{v:1,ver:PARCOURS_VER,k:key,n:mv.length,at:Date.now(),
      e:faoMovesEngSig(job),p:faoFpParts,mv:mv}))
      .catch(function(){});
  }catch(e){}
}
/* ----- le solide bouge : les CLES de l'ebauche 3D bougent avec lui -----
   Seules les operations rough3d/geofinish embarquent faoSetupFp dans leur cle —
   d'ou « le Surfaçage passe toujours, l'Ébauche 3D jamais ». Au F5 la premiere
   lecture se fait sur le REPLI MAILLAGE (le noyau OCCT exact n'a pas encore boote) :
   autre empreinte, entree rejetee, triangle rouge. Quand le solide exact arrive,
   il faut RELIRE — sans quoi la lecture, deja « prete », ne regardait plus rien. */
let faoMovesFpSeen=null; // {posageId: faoSetupFp} du solide utilise a la derniere lecture
let faoBundleAlt=null;   // V0.99.40 : parcours du fichier ouvert NON écrits (plus anciens que ceux du navigateur)
function faoMovesSolidFp(){
  // Empreinte des solides qui entrent dans une CLE de parcours (seuls ces types
  // dependent du maillage : le Surfaçage, lui, ne voit jamais bouger sa clé).
  const o={};
  try{
    const r=faoRoot();
    ((r&&r.setups)||[]).forEach(function(s){
      if(!s)return;
      const ops=s.ops||[];
      for(let i=0;i<ops.length;i++){
        // toute opération calculée sur le maillage (poche adaptative et contour profil compris :
        // sans eux, leur parcours n'était jamais relu au F5 une fois le solide exact arrivé)
        if(ops[i]&&faoMeshOp(ops[i])){ o[s.id]=faoSetupFp(s); return; }
      }
    });
  }catch(e){}
  return o;
}
function faoMovesFpDiffers(snap){
  try{
    const cur=faoMovesSolidFp();
    for(const id in cur){ if(!snap||snap[id]!==cur[id])return true; }
    for(const id in snap){ if(!(id in cur))return true; }
  }catch(e){}
  return false;
}
function faoMovesSolidChanged(){
  // Depuis la derniere lecture, le solide a change (repli maillage -> OCCT exact,
  // import, edition du parametrique) : les cles de l'ebauche 3D ne valent plus.
  try{ if(!faoMovesReady())return false; return faoMovesFpDiffers(faoMovesFpSeen); }
  catch(e){ return false; }
}
async function faoMovesPreload(){
  // Rechauffe le cache MEMOIRE depuis IndexedDB : les parcours deja calcules par la
  // meme version sont SERVIS, pas recalcules. Renvoie le nombre d'operations restaurees.
  let n=0, pending=false;
  const snap=faoMovesSolidFp(); // solide tel qu'il est QUAND ON COMMENCE a lire
  try{
    if(!faoMovesReady())return 0;
    if(!faoSolidSettled())return 0; // rejeu en cours : on relira quand le solide sera la
    const r=faoRoot(); const setups=(r&&r.setups)||[];
    for(let si=0;si<setups.length;si++){
      const s=setups[si]; if(!s)continue;
      const ops=s.ops||[];
      for(let oi=0;oi<ops.length;oi++){
        const op=ops[oi]; if(!op)continue;
        if(faoMeshOp(op)){
          faoMeshLecture(s); // V1.6.23 : sans refaire la copie « sans perçages ni chanfreins »
          // Solide pas encore construit : on ne valide RIEN et on reessiera plus tard.
          if(faoSetupFp(s)==='nb'){ pending=true; continue; }
        }
        const ck=faoOpMovesKey(op,s); if(!ck)continue;
        const curParts=faoFpParts; // figee tout de suite : l'await plus bas cede le fil
        const idk=faoMovesIdbKey(s,op);
        const ch=faoOpMovesHit(op);
        if(ch&&ch.key===ck){ faoMovesWhySet(idk,null); continue; } // deja en memoire
        let val=null;
        try{ val=await idbGet(idk); }catch(e){ val=null; }
        // V0.99.40 : parcours du fichier ouvert gardé en réserve (bundleStoreCaches) — servi s'il
        // correspond au document alors que celui du navigateur, plus récent, ne correspond pas
        try{
          const alt=faoBundleAlt&&faoBundleAlt.get(idk);
          if(alt&&alt.v===1&&Array.isArray(alt.mv)&&alt.k===ck&&parcoursVerOK(alt.ver)&&!(val&&val.k===ck)){
            val=alt; Promise.resolve(idbSet(idk,alt)).catch(function(){});
          }
        }catch(e){}
        if(!val){ faoMovesWhySet(idk,'absente'); continue; }
        const nb=(val.n||(val.mv&&val.mv.length)||0);
        if(val.v!==1){ faoMovesWhySet(idk,'format',{ver:val.ver}); continue; }
        if(!parcoursVerOK(val.ver)){ faoMovesWhySet(idk,'version',{ver:val.ver,n:nb}); continue; }
        if(!Array.isArray(val.mv)){ faoMovesWhySet(idk,'format',{ver:val.ver,n:nb}); continue; }
        if(val.k!==ck){
          const eng=faoMovesEngSig(s);
          let d=faoKeyDiff(val.k,ck);
          const per=val.p?faoPartsDiff(val.p,curParts):'';
          if(per)d=per+' ; '+d;
          if(val.e&&eng&&val.e!==eng)d='source du solide changee ('
            +val.e+' -> '+eng+') ; '+d;
          d+=' | corps actuels : '+(curParts||'?')+' ; ecrits : '+(val.p||'sans detail');
          faoMovesWhySet(idk,'cle',{ver:val.ver,k:val.k,n:nb,e:val.e,d:d}); continue; }
        faoMovesWhySet(idk,null);
        faoOpMovesStore(op,ck,val.mv); n++;
      }
    }
    if(!pending){
      faoMovesFpSeen=snap;
      faoMovesPreloaded=true; faoMovesRetry=0; faoMovesDone();
      // Le solide a bouge PENDANT la lecture : les cles utilisees ne valent plus —
      // on relit une fois (plutot que de laisser un triangle rouge injustifie).
      try{
        if(faoMovesFpDiffers(snap))
          setTimeout(function(){ try{ faoMovesPreloadSoon(true); }catch(e){} },0);
      }catch(e){}
    }
  }catch(e){}
  return n;
}
function faoMovesPending(){
  // Lecture IndexedDB en cours : un AFFICHAGE (nb de points, temps, stats) ne doit
  // JAMAIS servir de pretexte a un calcul — on attend, on n'invente pas.
  try{ return !!(faoMovesReady()&&!faoMovesPreloaded); }catch(e){ return false; }
}
function faoActiveOps(job){
  if(job&&job.proc==='tour')return []; // V1.2.7 : le tour a ses parcours à lui (tourOpGen), jamais ceux du fraisage
  // Operations qui comptent : desactivees (on=false) exclues, partout
  // (apercu, stats, validation) — un lanceur desactive n'a pas de parcours a servir.
  return ((job&&job.ops)||[]).filter(function(o){return o&&o.on!==false&&!faoIsPattern(o);}); // répétition : aucun parcours propre
}
function faoMovesAllReady(job){
  // Vrai seulement si CHAQUE operation active a sa trace EN MEMOIRE avec sa cle
  // exacte (outil + parametres + brut + maillage) : l'apercu peut alors etre dessine
  // et VALIDE sans le moindre calcul. 0 operation = rien a valider (faux).
  try{
    const ops=faoActiveOps(job);
    if(!ops.length)return false;
    for(let i=0;i<ops.length;i++){
      const o=ops[i];
      if(faoMeshOp(o)){ faoMeshLecture(job); }
      const ck=faoOpMovesKey(o,job);
      if(ck===null)return false;              // solide pas encore construit
      const ch=faoOpMovesHit(o);
      if(!(ch&&ch.key===ck))return false;
    }
    return true;
  }catch(e){ return false; }
}
function faoMovesDone(){
  // Fin de lecture : 1) ACCES IMMEDIAT — si CHAQUE parcours est deja en memoire
  // (ouverture d'un fichier bien genere), on DESSINE tout de suite et l'apercu est
  // VALIDE : le bouton passe au vert sans rien presser et l'export s'ouvre. Aucun
  // calcul : le cache est lu, jamais recalcule. 2) Les modifications arrivees
  // PENDANT l'attente sont tranchees ici (l'oeil « Masquer » n'en est pas une).
  try{
    const w=faoPrevWanted; faoPrevWanted=false;
    const job=faoDoc();
    const nops=faoActiveOps(job).length;
    if(!w){
      if(nops)try{ faoStaleScan(); }catch(e){}  // qui est servi par la memoire ?
      const pret=nops?faoMovesAllReady(job):true;
      // On DESSINE des le premier dessin disponible, meme partiel : à l'ouverture
      // les traces presents doivent apparaitre tout de suite, sinon chaque ligne
      // dit « Masquer » alors que RIEN n'est affiche. Les absentes sont comptees
      // (faoPrevMissing) et l'apercu reste non valide tant qu'une seule manque.
      if(nops&&faoPrevOn)try{ faoRefreshPreview(); }catch(e){}
      faoPrevStale=!pret;                      // 0 operation : rien a valider
      try{ faoStaleUI(); }catch(e){}
    }else if(w==='full'){
      try{ faoStaleScan(); }catch(e){}
      try{ faoRefreshPreview(); }catch(e){}
      faoPrevStale=!faoPrevAllReady();         // une modif a eu lieu pendant l'attente : périmé si un parcours manque
      try{ faoStaleUI(); }catch(e){}
    }else if(w==='lecture'){
      try{ faoRefreshPreview(true); }catch(e){}
    }
    if(faoBundleWantReport&&faoMovesReady()&&!faoMovesPending()){
      faoBundleWantReport=false;
      try{ if(typeof bundleReport==='function')bundleReport(); }catch(e){}
    }
    try{ faoRegenFlush(); }catch(e){}
    // triangles ⚠ de l'arbre : redessinés après CHAQUE lecture (une relecture au F5, solide exact
    // arrivé, laissait « à régénérer » des parcours pourtant retrouvés)
    try{ if(typeof faoRenderTree==='function')faoRenderTree(); }catch(e){}
    const a=(typeof document!=='undefined'&&document)?document.activeElement:null;
    if(a&&(a.tagName==='INPUT'||a.tagName==='TEXTAREA'||a.isContentEditable))return;
    if(typeof sel==='undefined'||!sel||!(sel.kind==='faoOp'||sel.kind==='faoSetup'))return;
    if(typeof renderProps==='function')renderProps();
    if(typeof faoRefreshFaoUI==='function')faoRefreshFaoUI();
  }catch(e){}
}
function faoMovesPreloadSoon(force){
  // Declencheur foin-et-oubli (l'init, l'ouverture de document) : une seule course
  // a la fois, et on RESSAIE toutes les 400 ms tant que le solide n'existe pas —
  // sans quoi la lecture s'arretait sur « nb » et le 1er clic recalculait tout.
  // force = le solide vient d'etre construit : repartir meme si on avait abandonne.
  try{
    if(!faoMovesReady())return;
    if(force){ try{ if(faoMovesRetryT){ clearTimeout(faoMovesRetryT); faoMovesRetryT=null; } }catch(e){}
      faoMovesPreloading=false; faoMovesPreloaded=false; faoMovesRetry=0; }
    if(faoMovesPreloading||faoMovesPreloaded)return;
    if(faoMovesRetryT)return; // une reprise est deja programmee
    faoMovesPreloading=true;
    Promise.resolve(faoMovesPreload()).then(function(){
      faoMovesPreloading=false;
      if(faoMovesPreloaded){ faoMovesRetry=0; return; } // faoMovesDone : fait par le prechargeur
      // Solide pas encore la : on retente, jusqu'a ce que les maillages arrivent.
      if(faoMovesRetry<75){ faoMovesRetry++;
        faoMovesRetryT=setTimeout(function(){
          try{ faoMovesRetryT=null; }catch(e){}
          faoMovesPreloadSoon();
        },400);
      }else{ faoMovesPreloaded=true; faoMovesRetry=0; faoMovesDone(); } // on n'attend plus
    }, function(){ faoMovesPreloading=false; });
  }catch(e){ faoMovesPreloading=false; }
}
/* ----- lecture SANS calcul : affichage = cache uniquement -----
   Un affichage (nombre de points, temps, stats, stats du posage) ne doit jamais
   declencher une regeneration : tant que le cache IndexedDB est en lecture on
   renvoie « rien » et le panneau affiche « … » — il se remplit tout seul. */
function faoOpMovesTry(op,job){
  try{
    // repère propre (3+2) : parcours mémorisé dans le repère de l'opération → ramené dans le posage
    let fr=null;try{fr=(op&&op.frame&&!(job&&job.__opJob)&&typeof faoOpFrame==='function')?faoOpFrame(job,op):null;}catch(e){fr=null;}
    if(fr){
      const jo=faoOpJob(job,op,fr),k=faoFrameCur;faoFrameCur=fr;let r=null;
      try{r=faoOpMovesTry(op,jo);}finally{faoFrameCur=k;}
      return r===null||r===undefined?r:faoMovesOpToPos(r,fr);
    }
    if(faoMeshOp(op)){ faoMeshLecture(job); }
    const ck=faoOpMovesKey(op,job);
    if(ck===null)return null;
    const ch=faoOpMovesHit(op);
    const secu=faoZoneSecu(op,job);
    if(ch&&ch.key===ck)return faoZoneServe(ch,op,job,secu);
    if(ch&&op&&op.stale===true)return faoZoneServe(ch,op,job,secu); // perime : on affiche l'ancien trace
    return null;
  }catch(e){ return null; }
}
function faoMovesStat(op,job){
  // 1) trace deja en memoire -> tel quel. 2) lecture en cours -> null (« … »).
  // 3) cache persistant DISPONIBLE mais entree absente -> null : on ne recalcule
  //    PAS au passage. Cliquer sur le nom d'une operation n'est pas un ordre de
  //    generation : l'etat le dit (« pas de parcours ») et le bouton ⚠ / « Générer
  //    + aperçu » produit. 4) aucun cache du tout (IndexedDB absent) : on calcule,
  //    comme avant — il n'y a rien d'autre pour servir l'affichage.
  // 2026-10-15-011 : un perçage se calcule en une fraction de ms — toujours À JOUR,
  // produit sur place (jamais l'ancien tracé d'une opération périmée, jamais
  // « pas de parcours, Tout régénérer »). faoOpMoves relit le cache si la clé colle.
  if(op&&op.type==='drill'){ try{ return faoOpMoves(op,job); }catch(e){ return null; } }
  const mv=faoOpMovesTry(op,job);
  if(mv)return mv;
  if(faoMovesPending())return null;
  if(faoMovesReady())return null;
  return faoOpMoves(op,job);
}

/* ----- dispatch : une op -> moves (outil de sa fiche + limite rect) ----- */
// 2026-10-09-005 : corps en générateur (faoOpMovesIt) — l'ébauche 3D cède le
// fil après chaque niveau (yield* faoGenRough3DIt) pour le dessin progressif.
// faoOpMoves() = drain SYNCHRONE strictement équivalent (appels classiques,
// tests, G-code, estimation, aperçu canonique) ; faoOpMovesStream() = flux.
function* faoOpMovesIt0(op,job){
  if((job&&job.proc==='tour')||(op&&/^tour_/.test(String(op.type||''))))return [];
  // (2026-10-16-020 : appelé par faoOpMovesIt, qui gère le repère PROPRE d'une opération)
  // Prime le maillage AVANT la clé : faoSetupFp lit les maillages des corps, il
  // faut qu'ils existent avant de calculer la clé (sinon 'nb' = clé fausse).
  if(faoMeshOp(op)){ try{ faoActiveMesh(job); }catch(e){} }
  // secu = dégagement RELATIF au-dessus du brut (jamais dans la matière).
  // Calculé AVANT les retours cache : la purge des excursions hors zone
  // (faoZoneServe) en a besoin pour rebrancher les jonctions.
  const secu=faoZoneSecu(op,job);
  const ck=faoOpMovesKey(op,job);
  if(ck!==null){
    const ch=faoOpMovesHit(op);
    if(ch&&ch.key===ck)return faoZoneServe(ch,op,job,secu);
    // PERIME : on sert l'ancien trace tant que « Generer + apercu » n'a pas ete
    // presse — une modification ne bouge RIEN a l'ecran d'elle-meme.
    // (sauf le perçage : instantané, toujours recalculé à jour — 2026-10-15-011)
    if(ch&&op&&op.stale===true&&op.type!=='drill')return faoZoneServe(ch,op,job,secu);
  }
  const tool=faoToolById(job,op&&op.toolId);
  // V0.99.96 : Ø de calcul = Ø de la fiche + correction (outil + opération, fraises cylindriques et
  // toriques — src/89-fao-outils.js faoOpToolD) ; sans correction : Ø de la fiche, comme avant
  const D=faoOpToolD(op,tool);
  const sortie=(isFinite(+((job||{}).secu))?+job.secu:5);
  const base={toolD:D, secu:secu, sortie:sortie};
  // V1.8.37 : Finition parois — la case « Surépaisseur » (op.laisse) est la laisse des parois ; elle
  // n'arrivait pas au calcul (op.radial, resté à 0) ; négative permise
  const RA=faoParoisOn(op)?{radial:faoLaisseFin(op.laisse,D/2),axial:0}:faoRA(op||{});
  // V1.3.19 : correction de cote (+ = la cote grandit, au Ø) — paroi déplacée de la moitié
  const CC=(typeof faoOpCoteCor==='function')?faoOpCoteCor(op,tool)/2:0;
  let mv=[];
  if(!op||!op.type)return [];
  // V0.99.85 : la fraise 3 tailles ne coupe qu'en Contour sur profil (src/89-fao-contour-3tailles.js)
  if(faoToolIsSlot(tool)&&!faoContourProfil(op)&&!faoSlotCut(op))return []; // V0.99.86 : et en Découpe 3 tailles
  if(op.type==='facing')mv=faoGenFacing(job.stock||faoStockDefault(),
    {toolD:D, ae:isFinite(+op.ae)?+op.ae:D*0.6, np:isFinite(+op.np)?+op.np:0,
     npz:isFinite(+op.npz)?+op.npz:0, sortie:sortie,
     dir:op.dir, dirInv:!!op.dirInv,
     fin:!!op.finPasse, finEp:isFinite(+op.finEp)?+op.finEp:0.3, finN:isFinite(+op.finN)?+op.finN:1, finUni:!!op.finUni,
     z:(isFinite(+op.z)?+op.z:(job.stock||{}).z1)+RA.axial, secu:secu, depart:faoOpDepart(op)});
  else if(op.type==='pocket'&&!faoPocketAdapt(op))mv=faoGenPocket({x0:+op.x0,y0:+op.y0,x1:+op.x1,y1:+op.y1},
    +op.ztop,+op.zbot,Object.assign({},base,{ap:+op.ap,ae:isFinite(+op.ae)?+op.ae:D*0.5,
      radial:RA.radial-CC,axial:RA.axial, // V1.3.19 : poche plus grande si la cote grandit
      // 2026-10-08-004 : entrée circulaire par défaut (rayon d'entrée op.).
      entry:op.entry||'circ',entryR:op.entryR,
      // V1.5.31 : côté de la poche au bord du brut → entrée par l'extérieur
      stockBox:(job.stock&&faoStockValid(job.stock)&&faoStockShape(job)==='box'&&!op.frame)?job.stock:null}));
  else if(op.type==='pocketisl')mv=faoPocketIslMoves(op,job,base); // V1.3.21 : src/89-fao-poche-ilots.js
  else if(op.type==='troch')mv=faoTrochMoves(op,job,base); // V1.6.34 : src/89-fao-trochoidale.js
  else if(op.type==='slotcut')mv=faoSlotCutMoves(op,job,base); // V0.99.86 : src/89-fao-decoupe-3tailles.js
  else if(op.type==='chamfer'){ // src/89-fao-chanfrein.js
    let am=null;
    try{ am=faoReel(function(){return faoActiveMesh(job,'mid');}); }catch(e){ am=null; } // V1.5.33 : vraie pièce
    mv=faoGenChamfer(am&&am.mesh,op,job,secu);
  }
  else if(faoContourProfil(op)){
    let am=null;
    try{ am=faoActiveMesh(job,'mid'); }catch(e){ am=null; } // 2026-10-22-009 : maillage intermédiaire
    const L=op.limit;
    if(L&&(L.mode==='chain'||L.mode==='sketch')&&(L.loop||[]).length>=3&&faoToolIsSlot(tool)){
      // V0.99.85 : fraise 3 tailles — rainure taillée par le côté (src/89-fao-contour-3tailles.js)
      const g=faoToolDims(tool),ms=am&&am.mesh;
      let ob=null;try{ ob=faoSlotObstacles(op,job,ms,D/2,g.dDeg.v/2); }catch(e){ ob=null; }
      mv=faoGenContourSlot(ms,L.loop,Object.assign({},base,{
        zbot:+op.zbot,ap:+op.ap,ae:op.ae,nR:op.nR,fin:op.fin,
        radial:RA.radial,axial:RA.axial,side:op.cside,sens:op.sens==='opp'?'opp':'climb',
        leadR:op.leadR,overlap:op.overlap,ep:g.lc.v,rn:g.dDeg.v/2,
        slotH:op.slotH,dz:op.slotDz,dr:op.slotDr,
        lead:op.slotLead,lin:op.slotLin,lout:op.slotLout, // V0.99.89 : entrée droite
        clear:ob?ob.clear:null,neckTop:ob?ob.neckTop:null,part:ob?ob.part:null,depart:faoOpDepart(op)})); // V0.99.91 : pièce seule ; V1.3.35 : départ
      if(mv&&mv.length&&mv.arcC){ try{ mv=faoFitArcsMoves(mv,mv.arcC); }catch(e){} } // V0.99.96 : G2 / G3
      try{ if(mv&&mv.diag)op.geoDiag=mv.diag; }catch(e){}
    }
    else if(L&&(L.mode==='chain'||L.mode==='sketch')&&(L.loop||[]).length>=3){
      // V1.35.11 : ébauche uniquement (pas de tour de finition) / finition uniquement (ce seul tour, à pleine hauteur)
      const su=faoSeul(op),suF=su==='fin'&&!faoContourFinAutre(op)&&(+op.fin>0||+op.finFondEp>0);
      const finT=op.finDe?(+op.finTot||0):(+op.fin||0),tlC=faoToolById(job,op.toolId); // V1.35.12 : passes des parois et du fond
      mv=faoGenContourProfil(am&&am.mesh,L.loop,Object.assign({},base,{
        ztop:+op.ztop,zbot:+op.zbot,ap:+op.ap,ae:op.ae,nR:op.nR,fin:finT,finN:faoFinNE(op,'murs'),finPal:op.finPaliers,finMurs:op.finDe?op.finMurs!==false:finT>0,
        fond:op.finFondEp,fondN:faoFinNE(op,'fond'),bande:op.finBande,finSeul:!!op.finDe||suF,
        plat:(tlC&&tlC.kind==='ball')?0:D-2*Math.min(D/2,Math.max(0,(tlC&&tlC.kind==='bull')?(+tlC.cornerR||0):0)),
        radial:RA.radial,axial:RA.axial,side:op.cside,sens:op.sens==='opp'?'opp':'climb',
        leadR:op.leadR,overlap:op.overlap,tabN:op.tabN,tabW:op.tabW,tabH:op.tabH,
        descente:op.descente,penteTour:op.penteTour,finAutre:faoContourFinAutre(op)||su==='eb',cote:CC,depart:faoOpDepart(op),
        ctrl:faoCtrlOn(op)&&su!=='eb',ctrlF:faoCtrlFOn(op)&&su!=='eb'})); // V1.35.10 : contrôle de cote
      const arcC=mv&&mv.arcC; // V0.99.96 : centres des arcs (congés, coins, entrées)
      // V0.99.18 : fraise dans le vide (hors brut, ou matière déjà enlevée par les opérations
      // précédentes) -> rapide jusqu'au prochain point d'entrée en matière
      if(faoContourVideOn(op)&&mv&&mv.length){
        const dg=mv.diag;
        try{ const mat=faoContourMatFn(op,job,D,RA.radial,finT);
          if(mat){ mv=faoContourTrimAir(mv,mat,D); if(dg){ dg.vide=mv.vide; mv.diag=dg; } } }catch(e){}
      }
      // V0.99.96 : congés en G2 / G3 (src/89-fao-arcs.js), après le saut du vide (qui découpe en droites)
      if(arcC&&mv&&mv.length){ try{ mv=faoFitArcsMoves(mv,arcC); }catch(e){} }
      try{ if(mv&&mv.diag)op.geoDiag=mv.diag; }catch(e){}
    }
  }
  else if(op.type==='contour')mv=faoGenContour({x0:+op.x0,y0:+op.y0,x1:+op.x1,y1:+op.y1},
    +op.ztop,+op.zbot,Object.assign({},base,{ap:+op.ap,radial:RA.radial+CC,axial:RA.axial, // V1.3.19 : contour extérieur plus gros
      entry:op.entry||'circ',entryR:op.entryR}));
  else if(op.type==='drill'&&op.cycle==='cskball')mv=faoGenCskBallPlan(faoCskBallPlan(op,job),D,op,secu); // V1.8.25 : fraisure à la fraise boule
  else if(op.type==='drill'&&op.cycle==='thmill')mv=faoGenThMillPlan(faoDrillPlan(op,job),D,op,secu,tool,tool&&+tool.d); // V1.3.34 : filetage à la fraise
  else if(op.type==='drill')mv=(op.cycle==='helix')?faoGenHelixPlan(faoDrillPlan(op,job),D,op,secu,tool&&+tool.d):faoGenDrillPlan(faoDrillPlan(op,job),secu,op); // trous du modèle ou XY (src/89-fao-percage.js) ; helix = fraisage
  // V1.5.4 : Finition « Parois » = tours de l'ébauche 3D en finition seule (faoParoisOn)
  else if(op.type==='rough3d'||faoPocketAdapt(op)||faoParoisOn(op)){
    const par=faoParoisOn(op);
    let am=null;
    try{ am=faoActiveMesh(job,'mid'); }catch(e){ am=null; } // 2026-10-22-009 : maillage intermédiaire
    // 2026-10-21-003 : intouchables — solides rouges = obstacles du modèle ;
    // faces/solides rouges = cote de pointe minimale (outil gonflé de la marge)
    let protTip=null;
    if(op.type==='rough3d'&&Array.isArray(op.protect)&&op.protect.length&&am&&am.mesh){
      try{ const rb=faoProtectBodiesMesh(job,op); if(rb)am={mesh:faoMeshConcat(am.mesh,rb),box:am.box}; }catch(e){}
      try{ protTip=faoProtectTip(job,op,faoToolById(job,op.toolId)||{d:D},faoRA(op).radial,true,am.mesh); }catch(e){ protTip=null; }
    }
    // V0.23.20 : corps FAO (murs) — dans le modèle et dans la cote de pointe minimale
    if(am&&am.mesh){
      try{ const wm=faoWallsMesh(job); if(wm){ am={mesh:faoMeshConcat(am.mesh,wm),box:am.box};
        protTip=faoTipMax(protTip,faoWallTip(job,D,RA.radial)); } }catch(e){}
    }
    // bulge supprimé : la sonde (A/B) montrait une garde identique avec ou
    // sans compensation parent — l'arrondi tangent reste hors mur (≥0.48).
    const brutTop=(job&&job.stock&&isFinite(+job.stock.z1))?+job.stock.z1:null;
    // Fix 2 (2026-10-10-001) : la limite d'op (lim/lim2) est injectée EN
    // GÉNÉRATION — le clip final restait en filet et jetait 43 % des points
    // générés sur la pièce réelle (61 276 moves + 9,2 s de clipPoly).
    const zctx=faoZoneCtx(faoFinLimJeu(op),job);
    // Poche adaptative SANS bord sélectionné : rien (jamais tout le brut).
    const pkNoGeo=faoPocketAdapt(op)&&!(zctx&&zctx.chain);
    const RS=(am&&am.mesh&&!pkNoGeo)?faoRoughStock(op,job,D,RA.radial):{top:null,raw:null};
    if(am&&am.mesh&&!pkNoGeo)mv=yield* faoFin3DIt(op,am.mesh,am.box,+op.ztop,+op.zbot,
      {ap:par?Math.max(1,D):+op.ap,ae:isFinite(+op.ae)?+op.ae:D*0.6,toolD:D,
       // 2026-10-14-007 : forme de l'outil (passe torique)
       kind:(faoToolById(job,op.toolId)||{}).kind,cornerR:(faoToolById(job,op.toolId)||{}).cornerR,
       radial:RA.radial,axial:RA.axial,
       minipasses:isFinite(+op.minipasses)?+op.minipasses:0,
       minipassesMode:op.minipassesMode, // V0.38.0 : 'pentes' = seulement où il reste une marche
       marcheMaxi:op.marcheMaxi,         // V0.39.0 : marche maxi (mm), mode pentes
       finitParois:!!op.finitParois&&faoSeul(op)!=='eb',finitN:op.finitN,finitProf:op.finitProf,
       finitFond:!!op.finitFond&&faoSeul(op)!=='eb', // V1.35.11 : ébauche uniquement
       // V1.5.1 : finition de l'ébauche à la fraise de finition (opération liée, faoFinSync)
       finSeul:(faoFin3D(op)&&!!op.finDe)||par,finFond:!!op.finFond&&(!par||!faoRestOn(op)),finTrous:faoFinTrous(op),finPaliers:op.finPaliers,finAx:op.finDe?op.finAx:0,finLc:(function(){try{const t=faoToolById(job,op.toolId);return t?faoToolDims(t).lc.v:null;}catch(e){return null;}})(),finAirAt:faoFinAir(op,job,D),
        // 2026-10-08-004 : entrée CIRC par défaut (doc sans champ = arc
        // tangent, repli hélice/rampe si pas d'ancre ; 'auto' = legacy).
        entry:op.entry||'circ',entryR:op.entryR,brutTop:brutTop,secu:secu,
        // 2026-10-21-002 : boîte du brut — élargit le domaine d'usinage quand
        // le brut déborde de la pièce (bande des flancs jamais usinée avant)
        stockBox:(job&&job.stock&&faoStockValid&&faoStockValid(job.stock))?job.stock:null,
        protectTip:protTip,
        // 2026-10-21-010 : brut = corps — dessus réel dilaté du rayon d'outil
        // V0.99.0 : + brut restant (opérations précédentes, 3+2 compris) — src/88-fao-57-brut-restant.js
        stockTopAt:RS.top,
        // 2026-10-22-003 : dessus NON dilaté (entrées par l'extérieur, à plat)
        stockRawAt:RS.raw,
        zoneAt:zctx?zctx.at:null,
        zoneBoxes:zctx?zctx.boxes:null,
        // 2026-10-11-005 : la limite voyage avec la zone — le REPÈRE de
        // génération (faoLoopAxis) suit l'axe de la chaîne (poche oblique).
        limit:op.limit,
        // 2026-10-07-005 : mode de vidage — 'escargot' = spirale centre ->
        // faces (faoSpiralLevel) ; absent = conventionnel (documents anciens).
        // 2026-10-08-001 : la poche d'entree (o.poly) a disparu avec le mode
        // trocoïdal.
        // 2026-10-08-002 : remPlan = remontées « toujours plan de retrait »
        // (posage.planes.mode) : les liaisons tiennent secu (le plan) au lieu
        // de remonter à 5 mm au-dessus de la matière (mode 'min5').
        remPlan:!!(job&&job.planes&&job.planes.mode==='plan'),
        // 2026-10-22-001 : finir une région avant la suivante (faoRegionOrder)
        parRegion:!!op.parRegion,
        // V0.23.15 : 'anneaux' = Escargot (anneaux autour des îlots) ; sinon
        // 'escargot' = Trochoïdal (valeur historique, documents existants)
        mode:(op.mode==='anneaux'||op.mode==='contours')?op.mode:'escargot',
        // V0.97.0 : Escargot à une seule entrée (hélice unique par niveau)
        uneEntree:op.mode==='anneaux'&&!!op.uneEntree,paroiDirecte:op.mode!=='anneaux'&&op.mode!=='contours'&&!!op.paroiPassage, // V1.33.0 : paroi finie au passage
        sansVide:op.sansVide!==false,enRoute:op.enRoute!==false, // V1.5.27 : faoRoughSansVide (false = témoin des tests)
        // 2026-10-08-003 : sens de passe — 'avalant' = sens de coupe constant
        // (aucune chaine retournee) ; absent/'bidir' = legacy (retournement
        // vers l'extremite la plus proche).
        sens:op.sens,
        depart:faoOpDepart(op)}); // V1.3.35 : départ choisi
    // V0.99.0 : brut restant — longs tronçons sans matière restante -> liaisons
    if(!par&&faoRestOn(op)&&RS.top&&mv&&mv.length)mv=faoRestTrimAir(mv,RS.top,D);
    // V1.5.4 : Parois « seulement les manques » — passes gardées là où il reste de la matière (+ marge)
    if(par&&faoRestOn(op)&&mv&&mv.length)mv=faoRestFinishOp(mv,op,job,D,faoToolById(job,op.toolId)||{d:D,kind:'flat'},secu);
    // 2026-10-21-003 : rapides au-dessus des intouchables -> plan de dégagement
    if(protTip&&mv&&mv.length)mv=faoProtectRapids(mv,protTip,secu);
  }
  else if(op.type==='geofinish'){
    let am=null;
    try{ am=faoActiveMesh(job,true); }catch(e){ am=null; } // 2026-10-14-009 : maillage fin (congés)
    // 2026-10-21-003 : faces usinables (bleu) / intouchables (rouge)
    let faceOk=null;
    if(am&&am.mesh&&((Array.isArray(op.protect)&&op.protect.length)||(Array.isArray(op.faces)&&op.faces.length))){
      try{ const rb=faoProtectBodiesMesh(job,op); if(rb)am={mesh:faoMeshConcat(am.mesh,rb),box:am.box}; }catch(e){}
      try{ faceOk=faoFaceOkAt(job,op,am.mesh,faoToolById(job,op.toolId)||{d:D},+op.laisse||0); }catch(e){ faceOk=null; }
    }
    if(am&&am.mesh){
      const tool=faoToolById(job,op.toolId);
      // 2026-10-12-002 : yield* — la finition cède le fil par chaîne/zone
      // (aperçu progressif au flux, comme l'ébauche 3D 005).
      // 2026-10-13-001 : zoneAt injectée — la limite d'op borne le MASQUE du
      // champ géodésique (faces hors zone exclues) ; sans cela, zbot bas +
      // parois du maillage = passes qui descendent sous la face limitée.
      const zctx0=faoZoneCtx(op,job);
      // V0.23.20 : corps FAO — aucune position d'outil à leur contact
      const far=faoWallFarAt(job,D);
      if(far)faceOk=faceOk?(function(f0){return function(x,y){return far(x,y)&&f0(x,y);};})(faceOk):far;
      const zctx=faceOk?{at:(zctx0&&zctx0.at)?function(x,y){return zctx0.at(x,y)&&faceOk(x,y);}:faceOk}:zctx0;
      // 2026-10-14-001 : trajectoire 'scallop' = CRÊTES CONSTANTES façon
      // Fusion 360 (offsets géodésiques depuis les bords de la zone, lentilles
      // dans les restes, descente outil sans surcoupe) — src/89-fao-cretes.js.
      // V0.99.5 (Fred) : crêtes constantes en brut restant — la zone du brut restant est la
      // LIMITE INTÉRIEURE du calcul (passes continues autour de la matière), plus de découpe après
      // V1.8.40 : demandé par le générateur au moment où il en a besoin (restPret) — la descente
      // d'outil sur toute la pièce, avant, se fait pendant que l'ébauche se termine
      let RZ=null;
      const zoneReste=function(){
        try{ const M=faoRestMap(op,job,D,0);
          if(M){ const ign=Math.max(faoRestIgnore(op),0.25*M.pas);
            RZ={eng:faoRestEngFn(M,tool,D,ign,true),marge:faoRestMarge(op),diag:{n:M.n,tilt:M.tilt,ms:M.ms,pas:+M.pas.toFixed(3),garde:100,ign:+ign.toFixed(3),zone:1}}; }
        }catch(e){ RZ=null; }
        return RZ;
      };
      const clipR0=(tool&&tool.kind!=='flat')?0.002:D; // V1.3.35 : même règle que le recoupage de la limite
      if(op.traj==='scallop')mv=yield* faoGenScallopIt(am.mesh,
        {step:isFinite(+op.step)?+op.step:1,toolD:D,kind:tool.kind,
         cornerR:tool.cornerR,laisse:+op.laisse||0,secu:secu,
         ztop:op.ztop,zbot:op.zbot,sens:op.sens,
         // V0.99.3 : « Ignorer les trous » (Ø max, mm) ; V0.99.5 : coché par défaut (Fred)
         holeMax:faoHoleMax(op),
         lissage:op.lissage,finFusion:op.finFusion,
         restPret:faoRestOn(op)?zoneReste:null,
         zoneAt:zctx?zctx.at:null,depart:faoOpDepart(op)});
      else mv=yield* faoGenGeoFinishIt(am.mesh,
        {step:isFinite(+op.step)?+op.step:1,toolD:D,kind:tool.kind,
         cornerR:tool.cornerR,laisse:+op.laisse||0,secu:secu,
         ztop:op.ztop,zbot:op.zbot,
         // 2026-10-13-007 : sens de passe (rétro-ingénierie cav.txt) —
         // 'bidir' (défaut, absent inclus) = alternance du sens de coupe ;
         // 'avalant' = proximité sans alternance, ordre haut→bas.
         sens:op.sens,
         // 2026-10-13-007 : direction des passes parallèles — 'auto' (axe
         // long), 'x', 'y', 'ang' (angle op.pdirAng, degrés depuis X).
         pdir:op.pdir,pdirAng:op.pdirAng,
         // 2026-10-08-004 : entrée CIRC par défaut (doc sans champ = arc tangent ;
         // sans ébauche 3D amont, faoGeoEntryMode retombe sur la rampe).
         entry:op.entry||'circ',entryR:op.entryR,hasRrough:faoGeoHasRrough(job,op),
         zoneAt:zctx?zctx.at:null,depart:faoOpDepart(op),departIn:faoOpDepart(op)?faoDepartIn(op,clipR0):null});
      // parallèle : le masque de faces ne voit que les centres de facettes —
      // passes recoupées EXACTEMENT au prédicat bleu/rouge (ré-entrée par le haut)
      if(faceOk&&op.traj!=='scallop'&&mv.length)mv=faoClipMovesPoly(mv,null,0,secu,1,faceOk);
      // V0.99.1 : brut restant — seules les passes qui enlèvent encore de la matière (+ marge)
      if(RZ){ try{ op.restDiag=RZ.diag; }catch(e){} }
      else if(faoRestOn(op)&&mv&&mv.length)mv=faoRestFinishOp(mv,op,job,D,tool,secu);
      op.geoBlocked=(tool.kind==='flat'&&!mv.length);
      // 2026-10-13-007 : diag embarqué (fond nu : quelle phase est morte ?) —
      // lu par la fiche op. Stashé AVANT le clip (qui reconstruit les tableaux).
      try{ if(mv&&mv.diag)op.geoDiag=mv.diag; else delete op.geoDiag; }catch(e){}
    }else op.geoBlocked=false;
  }
  // 2026-10-21-001 : GÉODÉSIQUE — passes à distance constante SUR les faces
  // pilotes choisies (op.faces), descente outil sur tout le modèle du posage
  // (aucune pénétration), glissement au contact — src/89-fao-geodesique.js.
  else if(op.type==='geodesic'){
    let am=null,drive=null;
    try{ am=faoActiveMesh(job,true); }catch(e){ am=null; }
    try{ drive=faoGeoDrive(job,op); }catch(e){ drive=null; }
    // 2026-10-21-003 : intouchables — solides rouges = obstacles, faces et
    // solides rouges = descente de l'outil gonflé de la marge
    let red=null;
    if(am&&am.mesh&&Array.isArray(op.protect)&&op.protect.length){
      try{ const rb=faoProtectBodiesMesh(job,op); if(rb)am={mesh:faoMeshConcat(am.mesh,rb),box:am.box}; }catch(e){}
      try{ const tl=faoToolById(job,op.toolId)||{d:D,kind:'ball'};red=faoProtectFn(job,op,tl.kind||'ball',+tl.d||D,tl.cornerR,+op.laisse||0,am.mesh); }catch(e){ red=null; }
    }
    // V0.23.20 : corps FAO (murs) — dans le modèle et dans la descente
    if(am&&am.mesh){
      try{ const wm=faoWallsMesh(job); if(wm){ am={mesh:faoMeshConcat(am.mesh,wm),box:am.box};
        red=faoTipMax(red,faoWallTip(job,D,+op.laisse||0)); } }catch(e){}
    }
    if(am&&am.mesh&&drive){
      const tool=faoToolById(job,op.toolId);
      mv=yield* faoGenGeodesicIt(am.mesh,drive,
        {step:isFinite(+op.step)?+op.step:1,toolD:D,kind:tool.kind,
         cornerR:tool.cornerR,laisse:+op.laisse||0,secu:secu,sens:op.sens,
         protectFn:red,depart:faoOpDepart(op)});
      try{ if(mv&&mv.diag)op.geoDiag=mv.diag; else delete op.geoDiag; }catch(e){}
      // V0.99.2 : brut restant — seules les passes qui enlèvent encore de la matière (+ marge)
      if(faoRestOn(op)&&mv&&mv.length)mv=faoRestFinishOp(mv,op,job,D,tool,secu);
      // V1.35.2 : descentes en rapide arrêtées au-dessus de la matière laissée par les opérations d'avant
      if(mv&&mv.length){ let Mb=null; try{ Mb=faoRestMap(op,job,D,0); }catch(e){ Mb=null; } if(Mb)mv=faoPlongeesSurBrut(mv,Mb,tool,D); }
    }else{ try{ op.geoDiag={nofaces:!drive?1:0}; }catch(e){} }
  }
  // V1.3.35 : poche et contour rectangulaires — départ choisi : demi-tour vers le coin le plus proche
  // (sens de coupe gardé) ; les autres générateurs partent d'eux-mêmes au plus près (src/89-fao-depart.js)
  if(faoOpDepart(op)&&mv&&mv.length&&((op.type==='pocket'&&!faoPocketAdapt(op))||(op.type==='contour'&&!faoContourProfil(op))))
    mv=faoMovesRectDepart(mv,faoOpDepart(op),(+op.x0+ +op.x1)/2,(+op.y0+ +op.y1)/2,true);
  // Limite : rect (Liang-Barsky rapide) ou chaîne d'arêtes (clip impair).
  // Phase suivante : chaîne d'arêtes multiples, faces.
  const lim=faoFinLimJeu(op).limit;
  // 2026-10-08-003 : zone intérieure (îlot) — clip en COMPLÉMENT, après
  // l'extérieur (les deux se composent en intersection).
  const lim2=op.limit2;
  // 2026-10-13-006 : rayon de clip — géofinish boule/torique : la pointe
  // (contact) peut atteindre la limite (r≈0) ; plat : arête = limite (r=D/2).
  const clipR=(op.type==='geofinish'&&tool&&tool.kind!=='flat')?0.001:D/2;
  // 2026-10-14-001 : Crêtes constantes 'scallop' — la zone est déjà la
  // RÉGION du générateur (bord exact par dichotomie) ; le re-clip couperait
  // les arcs d'entrée/sortie tangents au bord et réinjecterait des remontées.
  const zoneDone=faoZoneDone(op);
  if(zoneDone){}
  else if(lim&&lim.mode==='rect'&&mv.length){
    const R=faoEffLimit(op,clipR*2);
    if(R)mv=faoClipMovesXY(mv,R,secu);
  }else if(lim&&(lim.mode==='chain'||lim.mode==='sketch')&&lim.loop&&lim.loop.length>=3&&mv.length){
    // V0.99.6 : ébauche Contours — le générateur tient déjà la limite (zoneAt) ; le re-clip exact coupait
    // des bouts de passe qui la dépassaient de quelques centièmes (coins de la limite) : une remontée
    // + rapide à chaque fois pour un saut de 0,6 mm (SIRAP-14-002 : 20 → 13 remontées). 0,01 mm de jeu.
    mv=faoClipMovesPoly(mv,lim,(op.type==='rough3d'&&op.mode==='contours')?clipR-0.01:clipR,secu,2);
  }
  if(lim2&&mv.length&&!zoneDone){
    if(lim2.mode==='rect'){
      const R2=faoLimit2R(lim2,D);
      if(R2)mv=faoClipMovesXY(mv,R2,secu,true);
    }else if((lim2.mode==='chain'||lim2.mode==='sketch')&&lim2.loop&&lim2.loop.length>=3){
      // 2026-10-13-007 : îlot = garantie D/2 (zone protégée), pas clipR.
      mv=faoClipMovesPoly(mv,lim2,D/2,secu,2,
        function(x,y){ return !faoLimInside(x,y,lim2,D/2); });
    }
  }
  // Arrondi des coins (trajectoires circulaires) : ébauche 3D + 2.5D
  // (surfaçage/poche/contour). 0 = angles vifs.
  if(op&&isFinite(+op.arrondi)&&+op.arrondi>0&&mv.length&&
     (op.type==='rough3d'||op.type==='facing'||op.type==='pocket'||op.type==='contour'))
    mv=faoRoundMoves(mv,+op.arrondi);
  // ZONE = frontière inviolable pendant le travail : garde-fou de coupe posé
  // EN DERNIER (faoRoundMoves crée ses arcs APRÈS le clip — un arrondi pouvait
  // dépasser la frontière). Les rapides, eux, traversent librement.
  // 2026-10-08-003 : l'îlot intérieur compte comme une zone (ctx composé).
  if((lim||lim2)&&mv.length&&!zoneDone)mv=faoZoneCuts(mv,faoFinLimJeu(op),job,secu);
  if(op&&op.type==='rough3d'&&mv.length)
    mv=faoFastDrops(mv,D,tool.kind==='ball'?D/2:Math.min(D/2,Math.max(0,+tool.cornerR||0)),
      (job&&job.stock&&faoStockValid&&faoStockValid(job.stock))?job.stock:null);
  // V0.23.20 : corps FAO = murs infranchissables, en TOUT dernier (après arrondis,
  // zones et descentes) : coupes recoupées, rapides relevés au-dessus des corps
  // V1.5.14 : brut restant du surfaçage, de la poche, du contour et du chanfrein (Fred, 04/12) —
  // seules les passes qui enlèvent encore de la matière laissée par les opérations précédentes
  if(faoRestOn(op)&&faoRestPost(op)&&mv.length)mv=faoRestFinishOp(mv,op,job,D,tool||{d:D,kind:'flat'},secu);
  if(mv.length)mv=faoWallsApply(mv,op,job,D,secu);
  // V1.5.29 : contrôle de la pièce — aucune coupe ni aucun rapide dans la pièce (src/88-fao-72-garde-piece.js)
  // (couche d'un calcul réparti : son parcours n'est pas gardé, le contrôle est fait par l'assemblage)
  if(mv.length&&!faoNivPart)mv=yield* faoGardeOpIt(mv,op,job,D,tool,secu); // essai WebGPU : la carte peut y répondre
  if(mv.length&&op&&op.finDe&&faoFin3D(op))faoCtrlEtiquettes3D(mv,op); // V1.35.14 : après toutes les recoupes
  if(ck!==null)faoOpMovesStore(op,ck,mv);
  if(ck!==null)faoMovesSave(job,op,ck,mv); // persistance : prochaine ouverture = lecture
  if(op){ try{ op.stale=false; }catch(e){} } // generation fraiche
  return mv;
}
function faoOpMoves(op,job){
  // Drain SYNCHRONE : identique (au résultat près) à l'ancienne fonction.
  const it=faoOpMovesIt(op,job);
  let r; while(!(r=it.next()).done){}
  return r.value;
}
function faoYieldUI(){
  // Cède la main au navigateur (rAF) entre deux niveaux de l'ébauche, pour
  // que les courbes dessinées soient visibles — repli setTimeout / micro-tâche
  // (harnais de tests : rAF no-op -> la garde temporisée débloque le flux).
  // Jamais bloquant : premier arrivé gagne, le reste est sans effet.
  return new Promise(function(res){
    let done=false;
    const fin=function(){ if(done)return; done=true; res(); };
    try{
      if(typeof requestAnimationFrame==='function'){
        requestAnimationFrame(fin);
        if(typeof setTimeout==='function')setTimeout(fin,50); else fin();
      }else if(typeof setTimeout==='function')setTimeout(fin,0);
      else fin();
    }catch(e){ fin(); }
  });
}
function faoOpMovesStream(op,job,onChunk){
  // Même corps que faoOpMoves, mais en FLUX : à chaque yield (niveau de
  // l'ébauche 3D), on passe le fragment au dessinateur puis on rend la main
  // au navigateur. Renvoie une Promise<moves> — résultat final identique à la
  // version synchrone (le corps ne dépend pas du découpage des yields).
  const it=faoOpMovesIt(op,job);
  return (async function(){
    let r=it.next();
    while(!r.done){
      // V1.8.39 : demande de carte graphique (faoGpuAsk) — réponse, ou null = JavaScript
      if(faoGpuIsAsk(r.value)){ r=it.next(await faoGpuServeFile(r.value.faoGpu)); continue; }
      if(onChunk){ try{ onChunk(r.value); }catch(e){} }
      await faoYieldUI();
      r=it.next();
    }
    return r.value;
  })();
}
function faoJobMoves(job){
  // Regroupe par outil (changement d'outil si l'id change). Les ops
  // désactivées (on=false) sont ignorées partout (aperçu, temps, G-code).
  const out=[]; let cur=null;
  // V0.95.3 : répétitions développées (faoOpsSeq, src/89-fao-repetition.js)
  faoOpsSeq(job).forEach(function(E){
    const op=E.op;
    const tool=faoToolById(job,op&&op.toolId);
    const sf=faoOpCutting(op,job); // conditions de CETTE opération (fiche ou surcharge)
    const key=tool.id+'|'+tool.d;
    if(!cur||cur.key!==key){
      cur={key:key, tool:{id:tool.id,num:tool.num,name:tool.name,d:tool.d,
        s:sf.s, f:sf.f, plunge:sf.plunge}, blocks:[]};
      out.push(cur);
    }
    cur.blocks.push({op:op,moves:faoXfMoves(faoOpMoves(op,job),E.xf),cut:sf,xf:E.xf,k:E.k,n:E.n});
  });
  return out;
}

/* ----- estimation : longueurs + temps ----- */
/* ----- arcs G2/G3 : longueur, subdivision (aperçu), arrondi des coins ----- */
// Move circulaire : {r:0, x,y,z, arc:{i,j,cw}} — i,j = centre RELATIF au point
// de départ (IJK incrémental, accepté par 840D comme 8065, balayage < 180°).
function faoSegLen(p0,m){
  if(!m.arc)return Math.hypot(m.x-p0.x,m.y-p0.y,m.z-p0.z);
  const r=Math.hypot(m.arc.i,m.arc.j);
  if(!(r>1e-9))return Math.hypot(m.x-p0.x,m.y-p0.y,m.z-p0.z);
  // Centre = point de DÉPART + IJK (incrémental départ, comme les CN).
  const cx=p0.x+m.arc.i, cy=p0.y+m.arc.j;
  let a0=Math.atan2(p0.y-cy,p0.x-cx);
  let a1=Math.atan2(m.y-cy,m.x-cx);
  let sw=a1-a0;
  if(m.arc.cw){ while(sw>=0)sw-=2*Math.PI; }
  else{ while(sw<=0)sw+=2*Math.PI; }
  return Math.abs(sw)*r;
}
function faoArcSegs(p0,m,maxStep){
  // Subdivision d'arc pour l'aperçu/visionneuse : ADAPTATIVE (sagitta
  // ≤ 0.05 mm) — un grand rayon est découpé bien au-delà de 5° pour que
  // le cercle reste un cercle à l'écran ; les petits rayons gardent 5°.
  const pts=[];
  if(!m.arc)return pts;
  const r=Math.hypot(m.arc.i,m.arc.j);
  if(!(r>1e-9))return pts;
  const cx=p0.x+m.arc.i, cy=p0.y+m.arc.j;
  let a0=Math.atan2(p0.y-cy,p0.x-cx), a1=Math.atan2(m.y-cy,m.x-cx);
  let sw=a1-a0;
  if(m.arc.cw){ while(sw>=0)sw-=2*Math.PI; }
  else{ while(sw<=0)sw+=2*Math.PI; }
  const sag=0.05; // écart de corde max (mm)
  const dth0=Math.PI/36; // 5° : plafond angulaire historique
  let dth=dth0;
  if(r>sag){
    const c=1-sag/r;
    const d=2*Math.acos(c>1?1:(c<-1?-1:c)); // sagitta : dth = 2·acos(1−sag/r)
    if(isFinite(d)&&d>0&&d<dth)dth=d;
  }
  const n=Math.max(2,Math.min(1024,Math.ceil(Math.abs(sw)/dth)));  for(let i=1;i<=n;i++){
    const a=a0+sw*i/n;
    pts.push([cx+r*Math.cos(a),cy+r*Math.sin(a),p0.z+(m.z-p0.z)*i/n]);
  }
  return pts;
}
function faoRoundPath(pts,radius,keep){
  // Remplace chaque coin (changement de direction 1°..179°) par un arc
  // tangent de rayon donné. Retourne des moves {r:0} (droites + arcs).
  // keep(p) : coin gardé vif (point de plongée ultérieure, faoRoundMoves).
  const out=[];
  const R=isFinite(+radius)&&+radius>0?+radius:0;
  if(!(R>0)||!pts||pts.length<3)return (pts||[]).map(function(p){return {r:0,x:p.x,y:p.y,z:p.z};});
  const P=pts.map(function(p){return {x:+p.x,y:+p.y,z:+p.z};});
  out.push({r:0,x:P[0].x,y:P[0].y,z:P[0].z});
  for(let i=1;i+1<P.length;i++){
    const a=P[i-1], b=P[i], c=P[i+1];
    if(Math.abs(b.z-a.z)>1e-9||Math.abs(c.z-b.z)>1e-9||(keep&&keep(b))){
      out.push({r:0,x:b.x,y:b.y,z:b.z}); // pas d'arc hors plan : on garde le coin
      continue;
    }
    const vix=b.x-a.x, viy=b.y-a.y, li=Math.hypot(vix,viy);
    const vox=c.x-b.x, voy=c.y-b.y, lo=Math.hypot(vox, voy);
    if(li<1e-9||lo<1e-9){ out.push({r:0,x:b.x,y:b.y,z:b.z}); continue; }
    const ux=vix/li, uy=viy/li, vx=vox/lo, vy=voy/lo;
    const dot=Math.max(-1,Math.min(1,ux*vx+uy*vy));
    const theta=Math.acos(dot); // angle de braquage
    if(!(theta>0.017&&theta<3.124)){ out.push({r:0,x:b.x,y:b.y,z:b.z}); continue; }
    let t=R*Math.tan(theta/2); // distance tangente : R·tan(θ/2)
    // V1.5.5 (Fred, 04/12, MERLIN-45-001 : « il reste de la matière sur l'ébauche 3D ») : coin
    // aigu (aller-retour en épingle) — R·tan(θ/2) devenait immense et l'arc coupait la moitié de
    // la passe (8 mm sur 17,5) : le bout qui devait enlever une aiguille de matière disparaissait.
    // L'outil s'écarte du coin de t·tan(θ/4) ; plafonné à l'écart d'un coin à 90° (R·(√2−1)).
    if(theta>Math.PI/2)t=Math.min(t,R*(Math.SQRT2-1)/Math.tan(theta/4));
    t=Math.min(t,li/2,lo/2);
    const rr=t/Math.tan(theta/2); // rayon effectif ≤ R (exact si non clampé)
    const ax=b.x-ux*t, ay=b.y-uy*t, bx=b.x+vx*t, by=b.y+vy*t;
    const cross=ux*vy-uy*vx;
    const sgn=cross>0?1:-1; // virage à gauche (CCW) : centre à gauche
    let nx=-uy*sgn, ny=ux*sgn;
    const cx=ax+nx*rr, cy=ay+ny*rr;
    // Vérifie la tangence à la sortie (garde contre les cas limites).
    if(Math.abs(Math.hypot(bx-cx,by-cy)-rr)>Math.max(1e-6,rr*1e-3)){
      out.push({r:0,x:b.x,y:b.y,z:b.z}); continue;
    }
    out.push({r:0,x:ax,y:ay,z:b.z});
    out.push({r:0,x:bx,y:by,z:b.z,arc:{i:cx-ax,j:cy-ay,cw:sgn<0}});
  }
  const last=P[P.length-1];
  out.push({r:0,x:last.x,y:last.y,z:last.z});
  return out;
}
function faoRoundMoves(moves,radius){
  // Arrondit les passages coupés, passe par passe (les rapides coupent).
  // 10-09-004 : les SÉQUENCES D'ENTRÉE (ent — hélice, rampe, plongée d'entrée)
  // coupent aussi le run et passent telles quelles : ni la géométrie de
  // l'entrée (une hélice arrondie au rayon d'arrondi n'est plus l'entrée
  // calculée), ni son étiquette bleue ne doivent changer. Seules les coupes
  // de parcours sont arrondies.
  const R=isFinite(+radius)&&+radius>0?+radius:0;
  if(!(R>0))return moves;
  // V0.23.16 : chaque passage commence à la POSITION COURANTE (dernier move
  // émis : fin d'entrée, d'arc ou de rapide), jamais émise une 2e fois. Avant,
  // le 1er point du passage était pris pour la position courante et omis : un
  // passage qui suivait une entrée en arc perdait son premier coin (MERLIN-23-001 :
  // diagonale de 60 mm à travers le brut au lieu du tour du cadre).
  // V0.23.24 : un coin où l'outil REPLONGE plus tard à la verticale (entrée
  // validée à la génération parce que l'outil y était déjà passé à la cote)
  // reste vif : arrondi, l'outil n'y passait plus et la plongée tombait dans
  // la matière (MERLIN-23-001 : 3 mm au bord du brut, niveaux 4 / 1,7 / 0).
  const kp=function(x,y,z){return x.toFixed(3)+','+y.toFixed(3)+','+z.toFixed(3);};
  const plunge=new Set();
  (moves||[]).forEach(function(m,i){const a=i>0?moves[i-1]:null;
    if(a&&m.ent&&!m.r&&!m.arc&&Math.abs(a.x-m.x)<1e-9&&Math.abs(a.y-m.y)<1e-9&&a.z>m.z+1e-6)plunge.add(kp(m.x,m.y,m.z));});
  const keep=plunge.size?function(p){return plunge.has(kp(p.x,p.y,p.z));}:null;
  const out=[]; let run=[];
  const flush=function(){
    if(run.length>=3){
      const rounded=faoRoundPath(run,R,keep);
      for(let i=1;i<rounded.length;i++)out.push(rounded[i]);
    }else{
      for(let i=1;i<run.length;i++)out.push({r:0,x:run[i].x,y:run[i].y,z:run[i].z});
    }
    run=[];
  };
  (moves||[]).forEach(function(m){
    if(m.r||m.arc||m.ent){ flush(); out.push(m); return; }
    if(!run.length){const c=out.length?out[out.length-1]:null;run.push(c?{x:c.x,y:c.y,z:c.z}:{x:m.x,y:m.y,z:m.z});
      if(!c){out.push({r:0,x:m.x,y:m.y,z:m.z});return;}}
    run.push({x:m.x,y:m.y,z:m.z});
  });
  flush();
  return out;
}
// V0.23.14 : DESCENTE RAPIDE AU-DESSUS DU DÉJÀ-USINÉ (ébauche 3D). Une entrée
// qui arrive en rapide à la hauteur de liaison puis descend à la verticale en
// avance (r:0) : si le disque de l'outil (+0,25 mm) est entièrement balayé par
// des coupes antérieures à cote ≤ z (faoPlungeClear, sur le parcours FINAL,
// arrondi des coins compris), la colonne est vide au-dessus de z+rc (rc =
// rayon de coin : une coupe torique/boule laisse jusqu'à rc de matière sous le
// bord de l'outil) — rapide jusqu'à z+rc+1, puis la fin en avance.
// MERLIN-23-001 : 2 082 descentes de 7 à 10 mm en avance plongée dans le vide.
// V0.23.25 : sinon, avec la boîte du brut (stock, même repère que le parcours),
// rapide jusqu'à 1 mm (+ rc) au-dessus du brut RESTANT sous le disque (+0,25 mm) :
// carte des hauteurs de la boîte abaissée par les coupes déjà émises (rayon
// réduit d'une maille, les opérations précédentes ignorées : prudente).
// MERLIN-23-001 en Trochoïdal : 5,4 m de descentes en avance dans l'air.
function faoFastDrops(mv,D,rc,stock){
  const out=[],up=1+(rc>0?rc:0);
  const S=(stock&&[stock.x0,stock.y0,stock.x1,stock.y1,stock.z1].every(function(v){return isFinite(+v);})&&
    +stock.x1>+stock.x0&&+stock.y1>+stock.y0)?stock:null;
  let top=null,gx0=0,gy0=0,nx=0,ny=0,g=1,stampAt=null,topAt=null;
  if(S){
    const R=D/2;g=Math.max(0.5,D/20);
    gx0=+S.x0-R-2*g;gy0=+S.y0-R-2*g;
    nx=Math.ceil((+S.x1-+S.x0+2*R+4*g)/g)+1;ny=Math.ceil((+S.y1-+S.y0+2*R+4*g)/g)+1;
    if(nx*ny<=4e6){
      top=new Float32Array(nx*ny).fill(-Infinity);
      for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const x=gx0+i*g,y=gy0+j*g;
        if(x>=+S.x0-g&&x<=+S.x1+g&&y>=+S.y0-g&&y<=+S.y1+g)top[j*nx+i]=+S.z1;}
      const disk=function(r){const n=Math.ceil(r/g),o=[];
        for(let dj=-n;dj<=n;dj++)for(let di=-n;di<=n;di++)if((di*di+dj*dj)*g*g<=r*r)o.push([di,dj]);return o;};
      const cut=disk(Math.max(0,R-g)),probe=disk(R+0.25+g);
      // hors de la grille (brut + marge) : pas de brut
      stampAt=function(x,y,z){const i=Math.round((x-gx0)/g),j=Math.round((y-gy0)/g);
        for(let k=0;k<cut.length;k++){const ii=i+cut[k][0],jj=j+cut[k][1];
          if(ii<0||jj<0||ii>=nx||jj>=ny)continue;const q=jj*nx+ii;if(top[q]>z)top[q]=z;}};
      topAt=function(x,y){const i=Math.round((x-gx0)/g),j=Math.round((y-gy0)/g);let m=-Infinity;
        for(let k=0;k<probe.length;k++){const ii=i+probe[k][0],jj=j+probe[k][1];
          if(ii<0||jj<0||ii>=nx||jj>=ny)continue;const v=top[jj*nx+ii];if(v>m)m=v;}
        return m;};
    }
  }
  // coupe a→b dans la carte (arcs subdivisés ; pas ≤ une maille)
  const stamp=function(a,b){
    const P=b.arc?faoArcSegs(a,b,g):[[b.x,b.y,b.z]];
    let px=a.x,py=a.y,pz=a.z;
    for(let k=0;k<P.length;k++){const qx=P[k][0],qy=P[k][1],qz=P[k][2];
      const n=Math.max(1,Math.ceil(Math.hypot(qx-px,qy-py)/g));
      for(let s=1;s<=n;s++){const t=s/n;stampAt(px+(qx-px)*t,py+(qy-py)*t,Math.max(pz,qz));}
      px=qx;py=qy;pz=qz;}
  };
  for(let i=0;i<mv.length;i++){
    const b=mv[i],a=out.length?out[out.length-1]:null;
    if(a&&a.r&&!b.r&&!b.arc&&Math.abs(a.x-b.x)<1e-9&&Math.abs(a.y-b.y)<1e-9&&a.z>b.z+up+1e-6){
      let zr=null;
      if(faoPlungeClear(b.x,b.y,out,b.z,D,null,0.25))zr=b.z+up;
      else if(topAt){const t=topAt(b.x,b.y);if(t<Infinity)zr=Math.max(b.z,t)+up;}
      if(zr!==null&&a.z>zr+0.5)out.push({r:1,x:b.x,y:b.y,z:Math.round(zr*1000)/1000});
    }
    if(stampAt&&a&&!b.r)stamp(out[out.length-1],b);
    out.push(b);
  }
  return out;
}
function faoEstimate(moves,fCut,fRap,accel){
  const fc=isFinite(+fCut)&&+fCut>0?+fCut:1200;
  const fr=isFinite(+fRap)&&+fRap>0?+fRap:5000;
  const A=isFinite(+accel)&&+accel>0?+accel:1000;
  let cut=0, rap=0, nr=0, prev=null;
  (moves||[]).forEach(function(m){
    if(prev!==null){
      const d=faoSegLen(prev,m);
      if(m.r){ rap+=d; nr++; } else cut+=d;
    }
    prev=m;
  });
  // Temps rapide réel : d/v + v/A (trapèze : la décélération « paie » l'accélération).
  // v en mm/s = fr/60, A en mm/s² -> v/A en secondes, converti en minutes.
  const tmin=cut/fc+rap/fr+nr*(fr/60)/A/60;
  return {cut:cut, rap:rap, nr:nr, tmin:tmin};
}

/* ----- origine pièce (point de bloc sur le brut, préréglages) ----- */
// Le G-code est exprimé RELATIF à ce point (= position du G54 sur la machine).
// Phase suivante : point pièce cliqué + orientation (3+2).
function faoOriginPoint(setup){
  // 2026-10-16-017 : l'un des 27 points cardinaux du brut ou du modèle (src/89-fao-posage-repere) ;
  // les préréglages historiques {preset} se lisent comme leurs points équivalents.
  const s=(setup&&setup.stock)||faoStockDefault();
  const sp=faoOriginSpec(setup);
  const B=(sp.src==='model'&&faoModelBox(setup))||s;
  return faoBoxPt(B,sp.pt);
}
function faoOriginLabel(setup){
  const sp=faoOriginSpec(setup);
  const t=faoCardLabel(sp.pt);
  return sp.src==='model'?'modèle · '+t:t;
}
/* ----- plans : retrait (absolu, auto = dessus + 25) ----- */
// 2026-10-08-002 : le plan de dégagement/retrait se règle par RÉFÉRENCE
// (`setup.planes` / `op.planes`) ; les anciens champs absolus `retract` /
// `safeZ` restent le repli des documents qui n'ont jamais touché les plans.
function faoRetractZ(setup){
  if(setup&&setup.planes&&setup.planes.retr){
    const z=faoPlaneZ(setup.planes.retr,null,setup,0);
    if(isFinite(z))return z;
  }
  if(setup&&isFinite(+setup.retract))return +setup.retract;
  const s=(setup&&setup.stock)||faoStockDefault();
  return (isFinite(+s.z1)?+s.z1:0)+25;
}
/* ----- plan de sécurité / dégagement : 100 mm au-dessus de la pièce ----- */
// V0.61.0 : plan de l'approche de chaque opération, du changement d'outil, de la
// rotation du plateau et de la fin de programme. Les rapides ENTRE LES PASSES
// suivent le Retrait (faoOpLinks, src/88-fao-55-liaisons.js).
function faoSafeZ(job){
  if(job&&job.planes&&job.planes.clear){
    const z=faoPlaneZ(job.planes.clear,null,job,0);
    if(isFinite(z))return z;
  }
  if(job&&isFinite(+job.safeZ)&&+job.safeZ>-1e9)return +job.safeZ;
  const s=(job&&job.stock)||faoStockDefault();
  return (isFinite(+s.z1)?+s.z1:0)+100; // le brut contient la pièce
}
function faoSafeAhead(prev,m,safe){
  // Points à inserrer AVANT le rapide m (m est ensuite émis tel quel : il devient
  // la plongée verticale au bon XY). null = m peut partir directement.
  if(!m||!m.r)return null;
  if(!prev)return (m.z<safe-1e-9)?[{r:1,x:m.x,y:m.y,z:safe}]:null;
  if(Math.hypot(m.x-prev.x,m.y-prev.y)<=1e-9)return null; // pur axe Z : retrait déjà fait
  if(prev.z>=safe-1e-9&&m.z>=safe-1e-9)return null;       // tout se passe au plan
  const ins=[];
  if(prev.z<safe-1e-9)ins.push({r:1,x:prev.x,y:prev.y,z:safe}); // retrait sur place
  if(m.z<safe-1e-9)ins.push({r:1,x:m.x,y:m.y,z:safe});          // translation au plan
  return ins;
}
function faoSeqSafe(job,seule){
  if(job&&job.proc==='tour')return [];
  // Séquence complète du posage [{op,moves}] avec rapides normalisés au plan de
  // sécurité DE CHAQUE OPÉRATION (2026-10-08-002 : plans par opération, hérités
  // du posage). Source unique partagée par l'aperçu, le visionneuse et le G-code.
  // seule=true : LECTURE SEULE — un parcours absent de la memoire est IGNORE
  // (absent:true), jamais calcule : afficher/masquer une trace ne regenerate rien.
  // V0.99.48 : séquence déjà faite par un worker juste avant (faoWkSeq) — servie une seule fois
  if(typeof faoSeqPre!=='undefined'&&faoSeqPre){
    const P=faoSeqPre; faoSeqPre=null;
    if(P.job===job&&!seule)return P.res;
  }
  const res=[]; let prev=null;
  const opsOn=((job&&job.ops)||[]).filter(function(op){return op&&op.on!==false&&!faoIsPattern(op);});
  // V0.61.0 : retrait minimum = carte de la matière restante (src/88-fao-55-liaisons.js)
  let ctx=null;
  if(!(job&&job.planes&&job.planes.mode==='plan')&&opsOn.length){
    ctx=faoLinkCtx(job,opsOn);
    if(ctx)ctx.lift=faoLiftMin(job);
  }
  let keyPrev=null;
  // V0.95.3 : séquence développée — copies des répétitions (moves transformés)
  faoOpsSeq(job).forEach(function(E){
    const op=E.op;
    // V0.94.9 : CHANGEMENT D'OUTIL (même clé que faoJobMoves) — la machine part au point de
    // changement puis revient : l'approche va droit au-dessus de l'entrée, jamais d'abord à
    // l'XY où l'outil précédent a fini (G0 inutile après le M6). L'outil précédent remonte
    // sur place à son dégagement : `tail`, dessiné par l'aperçu et le visionneuse (le post
    // écrit déjà son G0 Z avant le changement).
    const tk=(function(){const t=faoToolById(job,op&&op.toolId);return t?t.id+'|'+t.d:'';})();
    if(keyPrev!==null&&tk!==keyPrev&&prev){
      const last=res.length?res[res.length-1]:null;
      const zc=last&&last.op?faoClearAbs(last.op,job):NaN;
      if(last&&!last.absent&&isFinite(zc)&&zc>+prev.z+1e-9)last.tail=[{r:1,x:+prev.x,y:+prev.y,z:zc}];
      prev=null;
    }
    keyPrev=tk;
    let mv=null;
    if(seule){
      mv=faoOpMovesTry(op,job);
      if(mv===null){ res.push({op:op,moves:[],absent:true,xf:E.xf}); return; }
    }else mv=faoOpMoves(op,job)||[];
    mv=faoXfMoves(mv,E.xf);
    // repère propre (3+2) : dégagements le long du Z de L'OPÉRATION (src/89-fao-posage-repere.js)
    const fr=(function(){try{return faoOpFrame(job,op);}catch(e){return null;}})();
    if(fr&&mv.length){const q=faoSeqSafeOp(job,op,fr,mv,prev);prev=q.prev;res.push({op:op,moves:q.out,xf:E.xf});return;}
    const out=faoOpLinks(job,op,mv,prev,ctx);
    if(out.length)prev=out[out.length-1];
    // Perçage émis en cycle dialecte : la machine repose au plan du cycle
    // (plan de retrait de l'opération = RTP), sous le plan de sécurité.
    if(op.type==='drill'&&mv.length){
      prev={x:mv[mv.length-1].x,y:mv[mv.length-1].y,z:faoZoneSecu(op,job)};
    }
    res.push({op:op,moves:out,xf:E.xf});
  });
  return res;
}
