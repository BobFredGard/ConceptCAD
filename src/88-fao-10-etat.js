/* ----- formats numériques (point décimal, comme les .cps : ascii) ----- */
function faoFmtXYZ(n){ const v=isFinite(+n)?+n:0; return (Math.round(v*1000)/1000).toFixed(3); }
function faoFmtF(n){ const v=isFinite(+n)&&+n>0?+n:100; return (Math.round(v*10)/10).toFixed(1); }
function faoFmtS(n){ const v=isFinite(+n)&&+n>0?+n:1000; return String(Math.round(v)); }
function faoProgName(s){
  // Nom de programme : majuscules, sans espaces (Siemens : 2 lettres mini).
  let t=String(s||'PIECE').toUpperCase().replace(/[^A-Z0-9_]/g,'_').replace(/^_+/,'');
  if(!/^[A-Z_]/.test(t))t='P_'+t;
  if(t.length<2)t=(t+'_X').slice(0,2);
  return t.slice(0,24);
}

/* ----- état : posages (persistés dans doc.fao) ----- */
// Un posage = machine + repère + modèle + brut + bridage + opérations, comme le
// SETUP Fusion (img1). Les outils vivent dans le posage (bibliothèque locale).
// Migration : job plat 31t/31u (name,post,tools,stock,ops) -> posage unique.
function faoStockDefault(){ return {x0:0,y0:0,z0:0,x1:100,y1:80,z1:25}; }
function faoDefaultTools(){
  // Bibliothèque initiale : cylindrique (ébauche/finition 2.5D), boule et
  // torique (finition 3D — rayon de coin stocké). T6 = fraise de la gamme
  // CAV-75-25 (D25 CR2 torique, S8000 F5000/6000) — la gamme de l'atelier
  // (référence CAV-75-25.mpf, hélice R10 = 0.4*D, ap 1-2, ae 8-10).
  return [
    {id:'T1',num:1,name:'Fraise D10',kind:'flat',d:10,cornerR:0,flutes:2,vc:250,fz:0.06},
    {id:'T2',num:2,name:'Fraise D6',kind:'flat',d:6,cornerR:0,flutes:2,vc:250,fz:0.04},
    {id:'T3',num:3,name:'Boule D8',kind:'ball',d:8,cornerR:4,flutes:2,vc:200,fz:0.04},
    {id:'T6',num:6,name:'Torique D25 R2',kind:'bull',d:25,cornerR:2,flutes:2,vc:628,fz:0.18}
  ];
}
let faoUidN=0;
const faoNewId=function(p){ return p+'_'+(++faoUidN)+'_'+Date.now().toString(36); };
function faoDefaultSetup(){
  return {
    id:faoNewId('setup'), name:'POSAGE1', machine:'siemens630', wcs:'G54',
    origin:{preset:'top-X0Y0'}, // préréglages point de bloc ; point pièce cliqué = phase suivante
    bodies:'all', // 'all' ou [ids de corps]
    tools:faoDefaultTools(),
    fixture:{note:'', radial:5, axial:5}, // mémorisé ; non pris en compte dans les parcours (phase suivante)
    coolant:'flood', secu:5, marge:5,
    rapide:5000, // vitesse des G0 (mm/min) — estimation + référence machine
    plungePct:30, // % de l'avance de coupe appliqué à la plongée (F de plongée)
    accel:1000, // accélération machine (mm/s²) — temps rapide réel d/v + v/A
    toolChg:30, // durée d'un changement d'outil (s) ajoutée à l'estimation
    orient:{b:0, c:0}, // indexation 3+2 : B (basculer Y) / C (tourner Z), degrés
    stock:faoStockDefault(), ops:[]
  };
}
function faoDefaultJob(){ return faoDefaultSetup(); } // alias historique (tests)
function faoMigrateSetup(flat){
  // Job plat 31t/31u -> posage : post->machine, outil unique->biblio, ops repris.
  const s=faoDefaultSetup();
  ['name','wcs','coolant','secu','marge','stock','rapide','plungePct'].forEach(function(k){
    if(flat&&flat[k]!==undefined)s[k]=flat[k];
  });
  if(flat&&(flat.machine||flat.post))s.machine=flat.machine||flat.post;
  if(flat&&flat.origin&&flat.origin.preset)s.origin={preset:flat.origin.preset};
  if(flat&&flat.bodies!==undefined)s.bodies=flat.bodies;
  if(flat&&flat.fixture)s.fixture=flat.fixture;
  if(Array.isArray(flat.tools)&&flat.tools.length)s.tools=flat.tools;
  else if(flat&&flat.tool&&isFinite(+flat.tool.d))s.tools=
    [{id:'T1',num:1,name:'Fraise D'+flat.tool.d,kind:'flat',d:+flat.tool.d,cornerR:0,flutes:2,vc:250,fz:0.06}];
  s.ops=Array.isArray(flat.ops)?flat.ops:[];
  faoSanitiseOps(s);
  return s;
}
function faoSanitiseOps(s){
  // V1.2.7 : posage de tournage = son propre modèle (89-fao-tour-10) ; ailleurs, aucune opération de tour
  if(s&&typeof tourIs==='function'&&tourIs(s)){ tourSanitise(s); return; }
  if(s&&Array.isArray(s.ops))for(let i=s.ops.length-1;i>=0;i--)if(s.ops[i]&&/^tour_/.test(String(s.ops[i].type||'')))s.ops.splice(i,1);
  // 2026-10-06-004 : « Débourrage » (pocket3d) SUPPRIMÉ de l'application —
  // les anciennes opérations sont retirées du document à la lecture (migration,
  // comme `strategie`/`laisse`) : plus de fiche, plus de bouton, plus de
  // parcours orphelin dans l'aperçu et le G-code. Suppression EN PLACE :
  // faoRoot() relance cette fonction à chaque appel, un tableau remplacé
  // laisserait les références déjà saisies (opérations, undo) pointer ailleurs.
  const ops=s.ops;
  if(Array.isArray(ops))
    for(let i=ops.length-1;i>=0;i--)
      if(ops[i]&&ops[i].type==='pocket3d')ops.splice(i,1);
  // 2026-10-08-002 : plans de dégagement/retrait (référence + décalage).
  // Forme normalisée sinon SUPPRIMÉE (repli legacy safeZ/retract) ; le mode
  // des remontées n'accepte que 'min5' (défaut) ou 'plan'.
  if(s.planes&&typeof s.planes==='object'){
    const P=s.planes, out={};
    const c=faoPlaneClean(P.clear,'clear'); if(c)out.clear=c;
    const r=faoPlaneClean(P.retr,'retr'); if(r)out.retr=r;
    if(P.mode==='plan'||P.mode==='min5')out.mode=P.mode;
    if(out.clear||out.retr||out.mode)s.planes=out; else delete s.planes;
  }else if(s.planes!==undefined)delete s.planes;
  if(s.liftMin!==undefined&&!(+s.liftMin>0))delete s.liftMin; // V0.61.0 : retrait minimum entre passes (mm)
  if(s.toolOrder!==undefined&&s.toolOrder!=='tool'&&s.toolOrder!=='num')delete s.toolOrder; // V0.99.76 : ordre d'usinage (absent = liste)
  if(s.hsc!==undefined&&s.hsc!=='auto'&&s.hsc!=='off')delete s.hsc; // V0.99.92 : HSC Fagor (absent = fiche machine)
  if(s.hscAccel!==undefined&&!(+s.hscAccel>0))delete s.hscAccel;
  if(s.fixture&&typeof s.fixture==='object'){
    if(!isFinite(+s.fixture.z0))delete s.fixture.z0;
    if(!isFinite(+s.fixture.z1))delete s.fixture.z1;
  }
  // V0.99.96 : correction de Ø (outil, opération) — nombre non nul borné, sinon retirée
  (s.tools||[]).forEach(function(t){ if(t&&t.dCor!==undefined){ const c=faoDCorVal(t.dCor); if(c)t.dCor=c; else delete t.dCor; } });
  (s.ops||[]).forEach(function(op){
    if(op&&op.dCor!==undefined){ const c=faoDCorVal(op.dCor); if(c)op.dCor=c; else delete op.dCor; }
    if(op&&op.coteCor!==undefined){ const c=faoDCorVal(op.coteCor); if(c)op.coteCor=c; else delete op.coteCor; } // V1.3.19
    if(op&&op.helixComp!==undefined&&op.helixComp!=='wear'&&op.helixComp!=='control')delete op.helixComp; // V1.3.18
    if(!op.id)op.id=faoNewId('op');
    if(op.on===undefined)op.on=true;
    faoHtsClean(op); // V0.26.0 : références Haut/Bas
    if(!op.toolId||!(s.tools||[]).some(function(t){return t.id===op.toolId;}))
      op.toolId=(s.tools&&s.tools[0]&&s.tools[0].id)||'T1';
    // 31z : laisse unique -> surépaisseurs radiale (XY) + axiale (fond/Z).
    // La géodésique garde `laisse` (le long de la normale, ni radial ni axial).
    if(op.type!=='geofinish'&&op.type!=='geodesic'&&isFinite(+op.laisse)&&(op.radial===undefined&&op.axial===undefined)){
      op.radial=+op.laisse; op.axial=+op.laisse;
    }
    if(op.type!=='geofinish'&&op.type!=='geodesic')delete op.laisse;
    // 2026-10-13-001 : zone par ESQUISSE — sk (référence) + loop (boucle
    // extraite) doivent TOUJOURS voyager ensemble (jamais de moitié-champ) ;
    // le reste (sk vide en cours de choix) reste toléré comme la chaîne.
    if(op.limit&&op.limit.mode==='sketch'){
      if(typeof op.limit.sk!=='string'||!Array.isArray(op.limit.loop))delete op.limit;
    }else if(op.limit&&op.limit.mode!=='rect'&&op.limit.mode!=='chain')delete op.limit;
    // 2026-10-08-003 : zone INTERIEURE (ilot a ne pas toucher) — meme forme
    // que la zone exterieure, sinon supprimee. Rect : coins reordonnes (jamais
    // d'ilot silencieusement ignore) ; chaine : cote 'out' FORCE (regle outil
    // de l'ilot : dilate de r+marge, on garde le complement).
    if(op.limit2){
      if(op.limit2.mode==='sketch'){
        // 2026-10-13-002 : îlot par ESQUISSE — même contrat que la limite
        // esquisse (boucle re-extraite au rejeu), règle outil out FORCE.
        if(typeof op.limit2.sk!=='string'||!Array.isArray(op.limit2.loop))delete op.limit2;
        else{ if(!isFinite(+op.limit2.extra))op.limit2.extra=0; op.limit2.side='out'; }
      }else if(op.limit2.mode!=='rect'&&op.limit2.mode!=='chain')delete op.limit2;
      else if(op.limit2.mode==='rect'){
        const T=op.limit2, a=+T.x0, b=+T.x1, c=+T.y0, d=+T.y1;
        if(!(isFinite(a)&&isFinite(b)&&isFinite(c)&&isFinite(d)))delete op.limit2;
        else{ T.x0=Math.min(a,b); T.x1=Math.max(a,b); T.y0=Math.min(c,d); T.y1=Math.max(c,d);
              if(!isFinite(+T.extra))T.extra=0; }
      }else{
        if(!isFinite(+op.limit2.extra))op.limit2.extra=0;
        op.limit2.side='out';
      }
    }
    if(op.zlim&&!(op.zlim.anchors&&op.zlim.anchors.length))delete op.zlim;
    // 2026-10-08-002 : plans de l'opération (héritage posage) — forme
    // normalisée, sinon vide -> champ supprimé (héritage retrouvé).
    if(op.planes&&typeof op.planes==='object'){
      const P=op.planes, out={};
      const c=faoPlaneClean(P.clear,'clear'); if(c)out.clear=c;
      const r=faoPlaneClean(P.retr,'retr'); if(r)out.retr=r;
      if(out.clear||out.retr)op.planes=out; else delete op.planes;
    }else if(op.planes!==undefined)delete op.planes;
    // 2026-10-08-004 : mode d'entrée de coupe — seuls auto/helix/ramp/circ
    // survivent (valeur inconnue supprimée → repli du défaut) ; rayon d'entrée
    // invalide supprimé (le défaut Ø/4 est retrouvé à la génération).
    if(op.entry!==undefined&&['auto','helix','ramp','circ'].indexOf(op.entry)<0)delete op.entry;
    if(op.entryR!==undefined){
      if(isFinite(+op.entryR)&&+op.entryR>0)op.entryR=+op.entryR;
      else delete op.entryR;
    }
    // V0.99.88 : plus de pente maxi des rampes (degrés) — rampTour = descente par tour (mm,
    // absent = valeur proposée) ; l'angle d'un ancien fichier est retiré (aucun tour de référence)
    delete op.rampAng; if(op.expr)delete op.expr.rampAng; if(op.pname)delete op.pname.rampAng;
    if(op.rampTour!==undefined){const t=+op.rampTour;if(isFinite(t)&&t>0)op.rampTour=Math.max(0.01,Math.min(100,t));else delete op.rampTour;}
    // 2026-10-03-004 : mode trocoïdal unique — anciennes stratégies et passes
    // fines ap2 retirées du document à la lecture (migration, comme la laisse).
    delete op.strategy; delete op.ap2; delete op.radial2; delete op.axial2;
    // 2026-10-04-002 : mini-passes Z de l'ebauche (0 = off). Valeur nettoyee.
    // 2026-10-07-003 : plafond 9 -> 50 (le generateur plafonne aussi a 50).
    if(op.type==='pocket'&&op.strat!=='adaptive')delete op.strat;
    if(op.type==='contour'&&op.strat!=='profil')delete op.strat;
    if(op.type!=='pocket'&&op.type!=='contour')delete op.strat;
    // 2026-10-14-004 : contour sur profil — champs propres (absents ailleurs)
    if(op.type==='contour'&&op.strat==='profil'){
      if(op.cside!=='ext'&&op.cside!=='int')delete op.cside;
      ['nR','fin','leadR','overlap','tabN','tabW','tabH'].forEach(function(k){if(k in op&&!(isFinite(+op[k])&&+op[k]>=0))delete op[k];});
      // V0.23.18 : descente « Pente » (absent = Paliers, documents inchangés)
      // V0.99.88 : plus d'angle — penteTour = descente par tour (mm, absent = valeur proposée).
      // Ancien fichier en degrés (op.pente) : converti une fois en mm/tour sur le périmètre du profil
      // (périmètre × tan angle ; avec un maxi mm/tour de V0.99.84, le plus petit des deux).
      if(op.descente==='pente'){
        let tt=+op.penteTour;tt=isFinite(tt)&&tt>0?tt:0;
        const a=+op.pente,lp=op.limit&&Array.isArray(op.limit.loop)?op.limit.loop:null;
        if(isFinite(a)&&a>0&&lp&&lp.length>=3){
          let L=0;for(let i=1;i<lp.length;i++)L+=Math.hypot(lp[i][0]-lp[i-1][0],lp[i][1]-lp[i-1][1]);
          const a0=lp[0],a1=lp[lp.length-1];L+=Math.hypot(a0[0]-a1[0],a0[1]-a1[1]);
          const conv=Math.round(L*Math.tan(Math.min(45,a)*Math.PI/180)*100)/100;
          if(conv>0)tt=tt?Math.min(tt,conv):conv;
        }
        if(tt)op.penteTour=Math.max(0.01,Math.min(100,tt));else delete op.penteTour;
      }
      else{delete op.descente;delete op.penteTour;}
      delete op.pente;
      if(op.expr)delete op.expr.pente; if(op.pname)delete op.pname.pente;
      if(op.sautVide!==false)delete op.sautVide; // V0.99.18 : rapide dans le vide (absent = oui)
      // V0.99.85 : fraise 3 tailles — hauteur et décalages de la rainure (absents = défauts)
      if('slotH' in op&&!(isFinite(+op.slotH)&&+op.slotH>0))delete op.slotH;
      ['slotDz','slotDr'].forEach(function(k){if(k in op&&!isFinite(+op[k]))delete op[k];});
      ['cutDir','cutSide','slotThru'].forEach(function(k){delete op[k];});
      // V0.99.89 : entrée droite de la 3 tailles (absent = arc) et ses zones d'entrée / sortie
      if(op.slotLead!=='droite'){delete op.slotLead;delete op.slotLin;delete op.slotLout;}
      else ['slotLin','slotLout'].forEach(function(k){if(k in op&&!(isFinite(+op[k])&&+op[k]>=0))delete op[k];});
    }else if(op.type==='slotcut'){ // V0.99.86 : découpe 3 tailles (src/89-fao-decoupe-3tailles.js)
      if(op.cutDir!=='Y'&&op.cutDir!=='edge')delete op.cutDir;
      if(op.cutSide!=='+'&&op.cutSide!=='both')delete op.cutSide;
      ['nR','fin'].forEach(function(k){if(k in op&&!(isFinite(+op[k])&&+op[k]>=0))delete op[k];});
      if('slotH' in op&&!(isFinite(+op.slotH)&&+op.slotH>0))delete op.slotH;
      if('slotDr' in op&&!isFinite(+op.slotDr))delete op.slotDr;
      ['slotLin','slotLout'].forEach(function(k){if(k in op&&!(isFinite(+op[k])&&+op[k]>=0))delete op[k];});
      if(op.cutDir!=='edge')delete op.limit;
      if(op.slotThru!==true||op.cutDir==='edge')delete op.slotThru; // V0.99.93 : à travers (absent = profondeur)
      ['cside','leadR','overlap','tabN','tabW','tabH','descente','pente','penteTour','c3d','slotDz','slotLead'].forEach(function(k){delete op[k];});
    }else if(op.type==='pocketisl'){ // V1.3.21 : poche à îlots (src/89-fao-poche-ilots.js)
      if(!(isFinite(+op.penteTour)&&+op.penteTour>0))delete op.penteTour;
      ['nZ','nC'].forEach(function(k){if(k in op&&!(isFinite(+op[k])&&+op[k]>=1))delete op[k];});
      ['ae','aeC','piFin','trousMax'].forEach(function(k){if(k in op&&!(isFinite(+op[k])&&+op[k]>=0))delete op[k];});
      if('fin' in op&&!(isFinite(+op.fin)&&+op.fin>0))delete op.fin; // V1.39.0 : onglet Finition (épaisseur des parois)
      if(op.piDir!=='X'&&op.piDir!=='Y')delete op.piDir;
      if(op.piZig!=='uni')delete op.piZig;
      if(op.paliers!==false)delete op.paliers;
      if(op.piReste!==false)delete op.piReste;
      if(op.piVirages!==true)delete op.piVirages; // V1.3.23 : finir les virages (absent = non)
      if(op.piMode!=='droites')delete op.piMode; // V1.3.24 : vidage (absent = suivre les parois)
      ['cside','nR','leadR','overlap','tabN','tabW','tabH','descente','pente','c3d','slotH','slotDz','slotDr','cutDir','cutSide','slotLin','slotLout','slotLead','slotThru'].forEach(function(k){delete op[k];});
    }else if(op.type==='troch'){ // V1.6.34 : trochoïdal (src/89-fao-trochoidale.js)
      if(!(isFinite(+op.penteTour)&&+op.penteTour>0))delete op.penteTour;
      if('nZ' in op&&!(isFinite(+op.nZ)&&+op.nZ>=1))delete op.nZ;
      ['trPas','trRb','trPasMax','trPasMin'].forEach(function(k){if(k in op&&!(isFinite(+op[k])&&+op[k]>0))delete op[k];});
      if('trFin' in op&&!(isFinite(+op.trFin)&&+op.trFin>=0))delete op.trFin;
      if(op.trFinition!==false)delete op.trFinition;
      // V1.35.9 : onglet Finition — tours des parois, paliers en Z, fond laissé par les boucles, pas du fond
      if('trFinN' in op&&!(isFinite(+op.trFinN)&&Math.round(+op.trFinN)>1))delete op.trFinN;
      if('trFinPal' in op&&!(isFinite(+op.trFinPal)&&+op.trFinPal>=1))delete op.trFinPal;
      if('trFondN' in op&&!(isFinite(+op.trFondN)&&Math.round(+op.trFondN)>1))delete op.trFondN; // V1.35.12 : passes du fond
      if(op.trFinApres!==true)delete op.trFinApres; // V1.35.12 : finition après toutes les boucles (absent = après chaque niveau)
      ['trFond','trFondPas'].forEach(function(k){if(k in op&&!(isFinite(+op[k])&&+op[k]>0))delete op[k];});
      if(op.trForme!=='boucles'&&op.trForme!=='cercles')delete op.trForme; // absent = fond de cuve
      ['cside','nR','fin','leadR','overlap','tabN','tabW','tabH','descente','pente','c3d','slotH','slotDz','slotDr','cutDir','cutSide','slotLin','slotLout','slotLead','slotThru'].forEach(function(k){delete op[k];});
    }else if(op.type==='chamfer'){ // V0.7.9 : chanfrein — côté, entrées, recouvrement, largeur, décalage de pointe
      if(op.cside!=='ext'&&op.cside!=='int'&&op.cside!=='auto')delete op.cside;
      ['leadR','overlap','w','tipOff','z'].forEach(function(k){if(k in op&&!(isFinite(+op[k])&&(k==='z'||+op[k]>=0)))delete op[k];});
      ['nR','fin','tabN','tabW','tabH','descente','pente','penteTour','slotH','slotDz','slotDr','cutDir','cutSide','slotLin','slotLout','slotLead','slotThru'].forEach(function(k){delete op[k];});
      if(op.c3d)op.c3d=true; else delete op.c3d; // V0.26.4 : parcours 3D (absent = plan)
    }else ['cside','nR','fin','leadR','overlap','tabN','tabW','tabH','descente','pente','penteTour','c3d','slotH','slotDz','slotDr','cutDir','cutSide','slotLin','slotLout','slotLead','slotThru'].forEach(function(k){delete op[k];});
    if(!(op.type==='contour'&&op.strat==='profil'))delete op.sautVide;
    faoFinNettoie(op); // V1.35.12 : passes et épaisseurs de la finition
    if(!faoSeulOps(op)||(op.seul!=='eb'&&op.seul!=='fin'))delete op.seul; // V1.35.11 : ébauche uniquement / finition uniquement
    // V1.35.10 : contrôle de cote — au contour sur profil seulement ; réglages absents = valeurs proposées
    // V1.35.14 : parois (ctrl) et fond (ctrlF), dans toutes les opérations qui ont l'onglet Finition
    const cOk=faoCtrlOps(op);
    if(cOk&&op.ctrl)op.ctrl=true; else{ delete op.ctrl; delete op.ctrlVar; delete op.ctrlE; }
    if(cOk&&op.ctrlF)op.ctrlF=true; else{ delete op.ctrlF; delete op.ctrlFVar; delete op.ctrlFE; }
    if(!op.finDe){ delete op.ctrlE; delete op.ctrlFE; }
    if(!op.ctrl&&!op.ctrlF){ delete op.ctrlStop; delete op.ctrlMax; delete op.ctrlKeep; }
    else{ if(op.ctrlStop!=='m0')delete op.ctrlStop; if(!op.ctrlKeep)delete op.ctrlKeep; else op.ctrlKeep=true; }
    if(op.type==='rough3d'||faoPocketAdapt(op)){const mp=+op.minipasses;op.minipasses=isFinite(mp)&&mp>0?Math.min(50,Math.round(mp)):0;
      // V0.38.0 : mini-passes « seulement sur les pentes » — absent = partout
      // (documents existants : ni champ ni changement de clé)
      if(op.minipassesMode!=='pentes')delete op.minipassesMode;
      // V0.39.0 : marche maxi (mm) — mode pentes seulement ; absent ou 0 = off
      const mx=+op.marcheMaxi;
      if(op.minipassesMode==='pentes'&&isFinite(mx)&&mx>0)op.marcheMaxi=Math.min(50,Math.max(0.01,Math.round(mx*100)/100));
      else delete op.marcheMaxi;
      // 2026-10-07-001/002 : finition des parois (N contours « Parois » -> 0,
      // sur la DERNIERE passe en profondeur, finitProf cotes vers le haut) —
      // OFF par defaut : ni champ ni effet tant que la case n'est pas cochee
      // (les documents existants restent strictement identiques, sig compris).
      if(op.finitParois){op.finitParois=true;
        const fn=Math.round(+op.finitN);op.finitN=isFinite(fn)&&fn>0?Math.min(9,fn):1;
        const fp=Math.round(+op.finitProf);op.finitProf=isFinite(fp)&&fp>0?Math.min(9,fp):1;}
      else{delete op.finitParois;delete op.finitN;delete op.finitProf;}
      // 2026-10-15-001 : finition du FOND (passe à la cote exacte du fond)
      if(op.finitFond)op.finitFond=true; else delete op.finitFond;
      // 2026-10-22-001 : ordre par région (absent = niveau par niveau)
      if(op.parRegion)op.parRegion=true; else delete op.parRegion;
      // 2026-10-07-005 : 'escargot' (spirale centre -> faces) conserve ;
      // tout autre mode inconnu est purge (absent = conventionnel).
      // 2026-10-08-001 : mode trocoïdal SUPPRIME (tracé peu satisfaisant) :
      // seul 'escargot' subsiste a cote du conventionnel ; un document 'troco'
      // bascule en conventionnel (sig bouge -> regen de l'op seule). La poche
      // d'entree (esquisse) part avec le mode : champ retire partout (les sigs
      // qui la portaient bougent aussi).
      // 2026-10-15-002 : CONVENTIONNEL RETIRÉ (« retire le conventionnel partout et on
      // garde l'escargot partout ») — tout document (absent / 'conv' / autre) passe
      // en escargot à la lecture.
      // V0.23.15 : 2e mode 'anneaux' (Escargot) ; 'escargot' = Trochoïdal.
      // V0.98.0 : 3e mode 'contours' (spirale puis contours parallèles aux îlots, une seule entrée)
      if(op.mode!=='anneaux'&&op.mode!=='contours')op.mode='escargot';
      // V0.97.0 : une seule entrée (Escargot seulement ; absent = anneaux habituels)
      if(op.uneEntree&&op.mode==='anneaux')op.uneEntree=true; else delete op.uneEntree;
      // V1.33.0 : Trochoïdal « paroi finie au passage » (absent = Trochoïdal habituel)
      if(op.paroiPassage&&op.mode==='escargot')op.paroiPassage=true; else delete op.paroiPassage;
      delete op.entree;
      }
    // 2026-10-08-003 : sens de passe — seuls 'avalant' et 'bidir' survivent,
    // et seulement sur l'Ebauche 3D et la finition géodésique (2026-10-13-007 :
    // rétro-ingénierie cav.txt — sens opposé alterné sur Crêtes constantes).
    if(faoContourProfil(op)||op.type==='chamfer'||op.type==='slotcut'||op.type==='pocketisl'||op.type==='troch'){ if(op.sens!=='avalant'&&op.sens!=='opp')delete op.sens; }
    else if((op.type!=='rough3d'&&op.type!=='geofinish'&&op.type!=='geodesic'&&!faoPocketAdapt(op))||(op.sens!=='avalant'&&op.sens!=='bidir'))delete op.sens;
    // 2026-10-13-007 : direction des passes parallèles — 'auto'/'x'/'y'/'ang'
    // sur Crêtes constantes (+ angle fini si 'ang'), absent = auto (axe long).
    if(op.type==='geofinish'){
      // 2026-10-14-003 : Iso-Z supprimé — absent / 'iso' (documents
      // antérieurs) -> Crêtes constantes façon Fusion ; 'départ' (seed) aussi.
      if(op.traj!=='parallel'&&op.traj!=='parois')op.traj='scallop'; // V1.5.4 : Parois
      delete op.seed;
      if(op.pdir!=='x'&&op.pdir!=='y'&&op.pdir!=='ang'&&op.pdir!=='auto')delete op.pdir;
      if(op.pdir==='ang'&&!isFinite(+op.pdirAng))delete op.pdir;
      if(op.pdir!=='ang'&&('pdirAng' in op))delete op.pdirAng;
    }else{ delete op.traj; delete op.pdir; delete op.pdirAng; }
    // 2026-10-14-006 : « Glissement max » retiré (transitions au pas seulement)
    delete op.stayMax;
    // 2026-10-04-004 : finition géodésique — limites Z héritées du brut,
    // garde-fou fraise droite recalculée à chaque dispatch (jamais stockée).
    // 2026-10-21-003 : faces usinables (bleu : Finition, Géodésique) et
    // intouchables (rouge : + Ébauche 3D) — listes {b,f} / {b,all} valides ;
    // absentes ou vides = champ retiré (parcours et clés inchangés).
    if(op.type==='rough3d'||op.type==='geofinish'||op.type==='geodesic'){
      const pr=faoFaceListClean(op.protect);
      if(pr.length)op.protect=pr; else delete op.protect;
      if(!pr.length||!(isFinite(+op.protectM)&&+op.protectM>=0))delete op.protectM;
      if(!pr.length||op.protectFront!==true)delete op.protectFront; // 2026-10-21-007
    }else{ delete op.protect; delete op.protectM; delete op.protectFront; }
    if(op.type==='geofinish'){
      const fb=faoFaceListClean(op.faces);
      if(fb.length)op.faces=fb; else delete op.faces;
    }
    if(op.type!=='geodesic'&&op.type!=='geofinish')delete op.faces;
    if(op.type!=='geodesic'&&op.type!=='geofinish'&&op.type!=='rough3d')delete op.tangent;
    // 2026-10-21-001 : géodésique — faces pilotes {b,f} valides, pas borné
    if(op.type==='geodesic'){
      op.faces=faoFaceListClean(op.faces).filter(function(q){return !q.all;});
      if(!(+op.step>0))op.step=1; else op.step=Math.max(0.05,+op.step);
      op.tangent=op.tangent!==false;
      if(!isFinite(+op.laisse))op.laisse=0; // V1.8.37 : négative permise
    }
    if(op.type==='geofinish'){
      if(!isFinite(+op.ztop))op.ztop=faoStock().z1;
      if(!isFinite(+op.zbot))op.zbot=faoStock().z0;
      delete op.geoBlocked;
    }
  });
  // V0.95.3 : posage gelé = toutes ses opérations OFF, état d'avant mémorisé (88-fao-82)
  faoFinSync(s); // V1.5.1 : finition de l'ébauche 3D à la fraise de finition
  if(typeof faoPatternSanitise==='function')faoPatternSanitise(s); // V0.95.3 : répétitions (89-fao-repetition)
  if(typeof faoStruckSanitise==='function')faoStruckSanitise(s);
}
/* V1.5.1 — ÉBAUCHE 3D + FRAISE DE FINITION (Fred, 04/12 : « ajouter une fraise de finition et
   faire la finition après la 1ère partie […] en une seule passe autour des parois et fond si
   nécessaire, ou que les parois si le fond a été usiné à 0 »).
   L'ébauche porte op.finTool (id de l'outil de finition). Une opération LIÉE (op.finDe = id de
   l'ébauche, type rough3d) est tenue juste après elle : mêmes réglages (zone, hauteurs, entrées,
   intouchables…), outil de finition, matière laissée 0, ni mini-passes ni brut restant ; elle
   ne fait que la finition (faoGenRough3DIt, o.finSeul) : un tour des parois à chaque fond, et
   le fond à sa cote si l'ébauche en a laissé (op.finFond). Opération réelle de la liste :
   G-code (changement d'outil), aperçu, simulation, temps, brut restant la voient sans rien
   de plus. Recopiée à chaque faoRoot : ses réglages ne se changent que dans l'ébauche. */
const FAO_FIN_GARDE={finR:1,finA:1,finAx:1,finTot:1,finBande:1,id:1,on:1,toolId:1,finDe:1,finFond:1,finTool:1,cut:1,stale:1,geoDiag:1,restDiag:1,
  expr:1,pname:1,exprErr:1,hidden:1,nom:1,name:1};
const FAO_FIN_SANS=['seul','finMeme','finFd','trFinApres','finitParois','finitN','finitProf','finitFond','minipassesMode','marcheMaxi','brut','restIgn','restMarge','laisse','geoBlocked'];
/* CONTOUR (profil d'arêtes) + FRAISE DE FINITION (onglet Finition de la fiche) : même principe.
   Passe de finition active = op.fin > 0 (surépaisseur laissée par l'ébauche). Sans op.finTool :
   la même fraise fait la finition en fin d'opération (comme avant). Avec : le contour s'arrête à
   la surépaisseur et l'opération liée fait UN tour à pleine hauteur, à la cote. Ses corrections
   (dCor, coteCor) lui sont propres : ce sont elles qui règlent la cote finie. */
const FAO_FIN_GARDE_CT=Object.assign({},FAO_FIN_GARDE,{dCor:1,coteCor:1});
// V1.35.10 : CONTRÔLE DE COTE du contour (op.ctrl) — passe de mesure, arrêt du programme, dernière passe
// corrigée par une variable de la CN. Actif seulement avec la passe de finition. Voir 89-fao-contour.js
// (les deux passes) et 88-fao-60-postprocesseurs.js (arrêt, variable).
/* V1.35.14 : mesure sur les parois (op.ctrl) ET sur le fond (op.ctrlF), au Contour, au Trochoïdal, à l'Ébauche 3D et
   à la Poche adaptative ; chacune a sa variable (op.ctrlVar, op.ctrlFVar). Une finition d'avant, mêlée à l'ébauche
   (faoFinCfg .vieux), n'a pas de mesure. Opération liée : ctrlE / ctrlFE = ce que laisse la passe de mesure. */
function faoCtrlOps(op){ return !!op&&(faoContourProfil(op)||op.type==='troch'||faoFin3D(op)||faoPocketIsl(op)); }
function faoCtrlOnB(op,bloc){
  const f=bloc==='fond';
  if(!op||!(f?op.ctrlF:op.ctrl)||!faoCtrlOps(op))return false;
  if(op.finDe)return +(f?op.ctrlFE:op.ctrlE)>0;
  const c=faoFinCfg(op),b=c[f?'fond':'murs'];
  return !c.vieux&&b.on&&b.tot>0;
}
function faoCtrlOn(op){ return faoCtrlOnB(op,'murs'); }
function faoCtrlFOn(op){ return faoCtrlOnB(op,'fond'); }
// N passes d'épaisseur égale ; la première est celle de mesure, elle laisse les N − 1 autres (2 au moins)
function faoCtrlEB(op,bloc){
  if(!faoCtrlOnB(op,bloc))return 0;
  if(op.finDe)return +(bloc==='fond'?op.ctrlFE:op.ctrlE);
  const b=faoFinCfg(op)[bloc]; return +(b.tot*(b.n-1)/b.n).toFixed(6);
}
function faoCtrlE(op){ return faoCtrlEB(op,'murs'); }
function faoCtrlFE(op){ return faoCtrlEB(op,'fond'); }
// nombre de passes d'un bloc : au moins 2 avec la mesure
function faoFinNE(op,bloc){
  const f=bloc==='fond',k=op.type==='troch'?(f?'trFondN':'trFinN'):(f?'finFondN':'finMurN');
  return Math.max((f?op.ctrlF:op.ctrl)?2:1,faoFinN(op[k]));
}
function faoCtrlMax(op){ const v=+(op&&op.ctrlMax); return isFinite(v)&&v>0?Math.max(0.01,Math.min(2,v)):0.3; }
function faoCtrlIdx(op,bloc){ const v=Math.round(+(op&&(bloc==='fond'?op.ctrlFVar:op.ctrlVar))); return isFinite(v)&&v>=1?Math.min(40,v):1; }
function faoCtrlLibre(s,op,bloc){
  // plus petit numéro de correction libre du posage (chaque opération contrôlée garde le sien)
  const pris={};((s&&s.ops)||[]).forEach(function(o){ if(!o||o.finDe)return;
    if(o.ctrl&&!(o===op&&bloc!=='fond'))pris[faoCtrlIdx(o)]=1;
    if(o.ctrlF&&!(o===op&&bloc==='fond'))pris[faoCtrlIdx(o,'fond')]=1; });
  let n=1;while(pris[n]&&n<40)n++;
  return n;
}
/* V1.35.11 — ÉBAUCHE UNIQUEMENT / FINITION UNIQUEMENT (Fred, 22/12 : « dans tous les onglets Finition, 2 cases à
   cocher […] l'une annule l'autre […] pouvoir faire l'ébauche ou que la finition », « aucune des 2 cases cochée,
   l'ébauche se fait puis la finition »). op.seul = 'eb' | 'fin' (absent = tout), sur le Contour (profil), le
   Trochoïdal et l'Ébauche 3D. Avec une fraise de finition (opération liée) : l'une des deux opérations sort de
   la séquence (faoOpsSeq) — l'autre garde son parcours, rien à régénérer. Même fraise : le calcul ne sort que
   la partie voulue (88-fao-50, 89-fao-trochoidale). Quand tout se fait, un arrêt optionnel M1 sépare
   l'ébauche de la finition dans le programme (88-fao-60). */
function faoSeulOps(op){ return !!op&&!op.finDe&&(faoContourProfil(op)||op.type==='troch'||faoFin3D(op)||faoPocketIsl(op)); }
/* V1.35.12 — ONGLET FINITION UNIQUE (Fred, 22/12 : « Tous les onglets Finition doivent avoir le même visage » ;
   « faire une finition à l'aveugle en définissant le nb de passe et l'épaisseur par passe, fond et parois » ;
   un réglage pour chacun). faoFinCfg lit, quelle que soit l'opération, ce que montre l'onglet :
   {murs:{on,n,tot}, fond:{on,n,tot}, pal, vieux} — tot = épaisseur laissée par l'ébauche = n × épaisseur par passe.
     Contour      : fin, finMurN, finPaliers · finFondEp, finFondN
     Trochoïdal   : trFin (trFinition false = non), trFinN, trFinPal · trFond, trFondN · trFinApres
     Ébauche 3D (et poche adaptative) : radial, finMurN, finPaliers · axial, finFondN ; toujours une opération liée :
       finTool, ou finMeme (même fraise) ; finMurs false / finFd false = parois / fond non finis.
   vieux : réglage d'avant (finition mêlée à l'ébauche, niveau par niveau) — parcours inchangé tant qu'on n'y touche pas. */
function faoFin3D(op){ return !!op&&(op.type==='rough3d'||(typeof faoPocketAdapt==='function'&&faoPocketAdapt(op))); }
function faoFinN(v){ v=Math.round(+v); return isFinite(v)&&v>=1?Math.min(9,v):1; }
function faoFinCfg(op){
  const pos=function(v){ v=+v; return isFinite(v)&&v>0?v:0; };
  const pal=function(v){ v=Math.round(+v); return isFinite(v)&&v>=1?Math.min(50,v):0; };
  // V1.39.0 : Poche à îlots — mêmes réglages que le Contour (op.fin, finMurN, finFondEp, finFondN, finPaliers)
  if(faoContourProfil(op)||faoPocketIsl(op))return {murs:{on:pos(op.fin)>0,n:faoFinNE(op,'murs'),tot:pos(op.fin)},
    fond:{on:pos(op.finFondEp)>0,n:faoFinNE(op,'fond'),tot:pos(op.finFondEp)},pal:pal(op.finPaliers)||1,vieux:false};
  if(op.type==='troch'){ const f=op.trFin===undefined?0.2:pos(op.trFin),m=op.trFinition!==false;
    return {murs:{on:m,n:faoFinNE(op,'murs'),tot:f},fond:{on:pos(op.trFond)>0,n:faoFinNE(op,'fond'),tot:pos(op.trFond)},pal:pal(op.trFinPal),
      vieux:m&&!op.finTool&&!op.trFinApres&&!(pos(op.trFond)>0)&&!pal(op.trFinPal)}; }
  const RA=faoRA(op),lie=!!op.finTool||!!op.finMeme;
  if(lie)return {murs:{on:op.finMurs!==false,n:faoFinNE(op,'murs'),tot:pos(RA.radial)},
    fond:{on:op.finFd!==false&&pos(RA.axial)>1e-9,n:faoFinNE(op,'fond'),tot:pos(RA.axial)},pal:pal(op.finPaliers)||1,vieux:false};
  return {murs:{on:!!op.finitParois,n:faoFinN(op.finitN),tot:pos(RA.radial)},fond:{on:!!op.finitFond&&pos(RA.axial)>1e-9,n:1,tot:pos(RA.axial)},
    pal:op.finitParois?faoFinN(op.finitProf):1,vieux:!!(op.finitParois||op.finitFond)};
}
// Réglage d'un des blocs de l'onglet : bloc 'murs' | 'fond', v {on, n, tot} (chaque clé facultative)
function faoFinRegle(op,bloc,v){
  const c=faoFinCfg(op),b=Object.assign({},c[bloc],v),sansFx=function(k){ if(op.expr)delete op.expr[k]; if(op.pname)delete op.pname[k]; };
  if(v.on===true&&!(b.tot>0))b.tot=bloc==='murs'?0.2:0.1;
  const tot=b.on?Math.max(0.001,Math.min(5,+(+b.tot).toFixed(4))):0,n=faoFinN(b.n);
  const met=function(k,x,ok){ if(ok)op[k]=x; else delete op[k]; };
  if(faoContourProfil(op)||faoPocketIsl(op)){
    if(bloc==='murs'){ if(faoPocketIsl(op)){ met('fin',tot,tot>0); sansFx('fin'); met('finMurN',n,tot>0&&n>1); } else{ op.fin=tot; sansFx('fin'); met('finMurN',n,n>1); } }
    else{ met('finFondEp',tot,tot>0); met('finFondN',n,tot>0&&n>1); }
  }else if(op.type==='troch'){
    op.trFinApres=true;
    if(bloc==='murs'){ if(b.on){ delete op.trFinition; if(v.tot!==undefined||v.on!==undefined){ op.trFin=tot; sansFx('trFin'); } met('trFinN',n,n>1); } else op.trFinition=false; }
    else{ met('trFond',tot,tot>0); sansFx('trFond'); met('trFondN',n,tot>0&&n>1); if(!(tot>0)){ delete op.trFondPas; sansFx('trFondPas'); } }
  }else{
    faoFinNeuf(op,c);
    if(bloc==='murs'){ op.radial=tot; sansFx('radial'); met('finMurN',n,b.on&&n>1); if(b.on)delete op.finMurs; else op.finMurs=false; }
    else{ op.axial=tot; sansFx('axial'); met('finFondN',n,b.on&&n>1); if(b.on)delete op.finFd; else op.finFd=false; }
    const d=faoFinCfg(op);
    if(!d.murs.on&&!d.fond.on)['finTool','finMeme','finMurs','finFd','finMurN','finFondN','finPaliers','finTrous'].forEach(function(k){ delete op[k]; });
  }
  if(!b.on){ if(bloc==='murs')delete op.ctrl; else delete op.ctrlF; }
  const g=faoFinCfg(op); if(!g.murs.on&&!g.fond.on)delete op.seul; // plus rien à finir : le choix disparaît avec
}
// Ébauche 3D : réglage d'avant (finition mêlée à l'ébauche) ou aucune finition → opération liée, même fraise
function faoFinNeuf(op,c){
  // V1.38.9 : fichier d'avant qui a une fraise de finition ET l'ancienne finition par la fraise d'ébauche — l'onglet ne montre
  // que la première ; dès qu'on y touche, l'ancien réglage caché s'en va (il revenait tout seul quand on décochait tout)
  if(op.finTool||op.finMeme){ ['finitParois','finitN','finitProf','finitFond'].forEach(function(k){ delete op[k]; }); return; }
  op.finMeme=true;
  if(!c.murs.on)op.finMurs=false; else if(c.murs.n>1)op.finMurN=c.murs.n;
  if(!c.fond.on)op.finFd=false;
  if(c.pal>1)op.finPaliers=c.pal;
  ['finitParois','finitN','finitProf','finitFond'].forEach(function(k){ delete op[k]; });
}
function faoFinNettoie(op){
  const ct=faoContourProfil(op)||faoPocketIsl(op),t3=faoFin3D(op); // V1.39.0 : Poche à îlots, mêmes réglages que le Contour
  ['finMurN','finFondN'].forEach(function(k){ if(k in op&&(!(ct||t3)||faoFinN(op[k])<2))delete op[k]; });
  if('finFondEp' in op&&!(ct&&isFinite(+op.finFondEp)&&+op.finFondEp>0))delete op.finFondEp;
  if(!t3||op.finMurs!==false){ if(!(ct&&op.finDe))delete op.finMurs; }
  if(!t3||op.finFd!==false)delete op.finFd;
  if(!t3||op.finDe||op.finMeme!==true)delete op.finMeme;
  if(ct&&'finPaliers' in op&&!(Math.round(+op.finPaliers)>1))delete op.finPaliers;
  if(!op.finDe)['finR','finA','finAx','finTot','finBande'].forEach(function(k){ delete op[k]; });
}
function faoSeul(op){ return (faoSeulOps(op)&&(op.seul==='eb'||op.seul==='fin'))?op.seul:''; }
function faoSeulSaute(job,op){
  if(!op)return false;
  if(op.finDe){ const P=((job&&job.ops)||[]).find(function(q){ return q&&q.id===op.finDe; }); return !!P&&faoSeul(P)==='eb'; }
  return faoSeul(op)==='fin'&&faoFinPere(op);
}
function faoContourFinAutre(op){ return !!(op&&faoContourProfil(op)&&!op.finDe&&op.finTool&&(+op.fin>0||+op.finFondEp>0)); }
/* V1.35.9 — TROCHOÏDAL + FRAISE DE FINITION (onglet Finition de la fiche) : même principe. Il y a une finition
   dès que les parois sont à finir (op.trFinition, absent = oui) ou le fond (op.trFond > 0). Avec op.finTool,
   les boucles s'arrêtent aux surépaisseurs et l'opération liée fait le fond puis les parois (o.finSeul). */
function faoTrochFinAutre(op){ return !!(op&&op.type==='troch'&&!op.finDe&&op.finTool&&(op.trFinition!==false||+op.trFond>0)); }
/* V1.39.0 — POCHE À ÎLOTS + ONGLET FINITION (Fred, 22/12 : « Les poches à îlots mériteraient bien leur onglet
   Finition », « Oui ») : mêmes réglages que le Contour. Le vidage laisse le total des parois (op.fin) et du fond
   (op.finFondEp) ; les passes de finition suivent, par la même fraise ou par l'opération liée (op.finTool). */
function faoPocketIslFinAutre(op){ return !!(op&&faoPocketIsl(op)&&!op.finDe&&op.finTool&&(+op.fin>0||+op.finFondEp>0)); }
function faoFinPere(op){ return !!op&&!op.finDe&&!!op.finTool&&(faoFin3D(op)||faoContourFinAutre(op)||faoTrochFinAutre(op)||faoPocketIslFinAutre(op)); }
function faoFinLiee(op){ return !!op&&!!op.finDe&&(faoFin3D(op)||op.type==='contour'||op.type==='troch'||op.type==='pocketisl'); }
function faoFinSync(s){
  const ops=s&&s.ops;
  if(!Array.isArray(ops)||!ops.length)return;
  const tools={};(s.tools||[]).forEach(function(t){ if(t&&t.id)tools[t.id]=t; });
  const byId={};ops.forEach(function(o){ if(o&&o.id)byId[o.id]=o; });
  const lie={};
  ops.forEach(function(C){ if(C&&!C.finDe&&C.finMeme&&faoFin3D(C))C.finTool=C.toolId; }); // V1.35.12 : même fraise que l'ébauche, elle la suit
  ops.forEach(function(C){ if(C&&C.finTool!==undefined&&((!faoFin3D(C)&&C.type!=='troch'&&!faoContourProfil(C)&&!faoPocketIsl(C))||C.finDe||!tools[C.finTool]||
    ((faoContourProfil(C)||C.type==='troch'||faoPocketIsl(C))&&(C.finTool===C.toolId||faoToolIsSlot(tools[C.finTool])||faoToolIsSlot(tools[C.toolId])))))delete C.finTool; });
  for(let i=0;i<ops.length;i++){
    const C=ops[i];
    if(!C)continue;
    if(!C.finDe){ if(!(C.type==='geofinish'&&C.traj==='parois'))delete C.finFond; continue; } // V1.5.26 : Finition parois
    const P=byId[C.finDe];
    // liée orpheline (ébauche supprimée, plus de fraise de finition) ou en double (copie) : retirée
    if(!P||P===C||!faoFinPere(P)||lie[C.finDe]||C.type!==P.type){ ops.splice(i,1); i--; continue; }
    lie[C.finDe]=C;
  }
  for(let i=0;i<ops.length;i++){
    const P=ops[i];
    if(!faoFinPere(P))continue;
    const ct=P.type==='contour',tr=P.type==='troch',pi=P.type==='pocketisl',garde=(ct||tr||pi)?FAO_FIN_GARDE_CT:FAO_FIN_GARDE;
    let C=lie[P.id];
    if(!C){ C={id:faoNewId('op'),finDe:P.id}; lie[P.id]=C; if((ct||tr)&&P.coteCor)C.coteCor=P.coteCor; } // cote déjà corrigée : reprise
    for(const k in C)if(Object.prototype.hasOwnProperty.call(C,k)&&!garde[k]&&!Object.prototype.hasOwnProperty.call(P,k))delete C[k];
    for(const k in P)if(Object.prototype.hasOwnProperty.call(P,k)&&!garde[k]&&k.charAt(0)!=='_')C[k]=P[k];
    C.type=P.type; C.toolId=P.finTool; C.on=P.on!==false;
    if(ct){ // un seul tour, à pleine hauteur ; « Matière à laisser » reste celle du contour
      C.fin=0; C.nR=1; C.ap=1000;
      { // V1.35.12 : plusieurs passes, fond : épaisseurs et largeur ébauchée (sinon : un seul tour, comme avant)
        const F=faoFinCfg(P),tp=tools[P.toolId],Dp=tp&&+tp.d>0?+tp.d:10,ae=isFinite(+P.ae)&&+P.ae>0?+P.ae:Dp*0.4;
        delete C.finTot; delete C.finBande; delete C.finMurs;
        if(F.murs.n>1||F.fond.on||P.ctrl)C.finTot=F.murs.tot;
        if(F.fond.on){ C.finBande=+(Dp+(Math.max(1,Math.min(20,Math.round(+P.nR)||1))-1)*ae).toFixed(4); if(!F.murs.on)C.finMurs=false; }
      }
      delete C.descente; delete C.penteTour; delete C.finFond;
    }else if(tr||pi){ // mêmes réglages que le Trochoïdal (ou la Poche à îlots) : zone, hauteurs, surépaisseurs finales, tours, paliers, fond
      delete C.finFond; delete C.depart;
    }else{
      const F=faoFinCfg(P);
      if(F.fond.on)C.finFond=true; else delete C.finFond;
      // V1.35.12 : plusieurs passes, ou fond seul : épaisseurs laissées par l'ébauche (faoFin3DIt) ; sinon comme avant
      if(!F.murs.on||F.murs.n>1||(F.fond.on&&F.fond.n>1)){ C.finR=F.murs.tot; C.finA=F.fond.on?F.fond.tot:0; } else{ delete C.finR; delete C.finA; }
      // fond non fini mais laissé par l'ébauche : les tours des parois s'arrêtent au-dessus de cette matière
      if(P.finFd===false&&faoRA(P).axial>1e-9)C.finAx=faoRA(P).axial; else delete C.finAx;
      C.radial=0; C.axial=0; C.minipasses=0; C.arrondi=0;
    }
    FAO_FIN_SANS.forEach(function(k){ delete C[k]; });
    if(faoCtrlOn(P))C.ctrlE=faoCtrlE(P); else{ delete C.ctrlE; delete C.ctrl; } // V1.35.10 / 13 : ce que laisse la passe de mesure
    if(faoCtrlFOn(P))C.ctrlFE=faoCtrlFE(P); else{ delete C.ctrlFE; delete C.ctrlF; }
    if(ops[i+1]!==C){
      const j=ops.indexOf(C);
      if(j>=0){ ops.splice(j,1); if(j<i)i--; }
      ops.splice(i+1,0,C);
    }
    i++; // la liée est juste après : déjà traitée
  }
}
// radial/axial effectifs d'une op (compat 31v : `laisse` vaut les deux).
// V1.8.37 : surépaisseur négative des finitions (Fred : « Surépaisseurs négatives sont-elles possibles ? »
// « pour les passes de finition ») — l'outil réduit garde un rayon d'au moins 0,01 mm : la valeur est
// bornée à −(rc − 0,01) ; rc ≤ 0,01 (fraise droite en 3D) : jamais sous 0
function faoLaisseFin(l,rc){ const v=isFinite(+l)?+l:0; if(v>=0)return v; return (+rc>0.01)?Math.max(v,-(+rc-0.01)):0; }
// plus petite valeur acceptée par la case, selon la fraise de l'opération : '3d' (finitions 3D,
// géodésique) = rayon de bout (boule D/2, torique rayon de coin, droite 0 : pas de négatif) ;
// 'parois' (Finition parois) = D/2, torique D/2 − rayon de coin ; '2d' (contour) = D/2
function faoLaisseMinOp(job,op,mode){
  let t=null;try{t=faoToolById(job,op&&op.toolId);}catch(e){t=null;}
  const D=(t&&isFinite(+t.d)&&+t.d>0)?+t.d:10,kind=(t&&t.kind)||'flat';
  const cr=Math.min(D/2,(t&&isFinite(+t.cornerR))?+t.cornerR:D/2);
  const rc=mode==='3d'?(kind==='ball'?D/2:(kind==='bull'?cr:0)):(mode==='parois'&&kind==='bull'?Math.max(0,D/2-cr):D/2);
  return rc>0.01?-Math.round((rc-0.01)*1000)/1000:0;
}
function faoRA(o){
  const leg=isFinite(+o.laisse)?+o.laisse:0;
  return {
    radial:isFinite(+o.radial)?+o.radial:leg,
    axial:isFinite(+o.axial)?+o.axial:leg
  };
}
function faoRoot(){
  // Racine {setups, activeSetupId} — crée + migre au besoin.
  try{
    if(typeof doc==='undefined')return {setups:[],activeSetupId:null};
    let r=doc.fao;
    if(!r||typeof r!=='object')r={};
    if(!Array.isArray(r.setups)){
      const s=(r.ops||r.stock)?faoMigrateSetup(r):faoDefaultSetup();
      r={setups:[s],activeSetupId:s.id};
      doc.fao=r;
    }
    if(!r.setups.length){
      const s=faoDefaultSetup(); r.setups.push(s); r.activeSetupId=s.id;
    }
    if(!r.activeSetupId||!r.setups.some(function(s){return s.id===r.activeSetupId;}))
      r.activeSetupId=r.setups[0].id;
    r.setups.forEach(faoSanitiseOps);
    faoWallsSanitise(r); // V0.23.20 : esquisses et corps FAO (src/89-fao-murs.js)
    return r;
  }catch(e){ return {setups:[faoDefaultSetup()],activeSetupId:null}; }
}
function faoSetup(id){
  const r=faoRoot();
  for(let i=0;i<r.setups.length;i++)if(r.setups[i].id===(id||r.activeSetupId))return r.setups[i];
  return r.setups[0];
}
function faoDoc(){ return faoSetup(); } // compat : l'ancien "job" = le posage actif
function faoTouch(){
  // Sale MAIS sans rejeu : dirty pour l'autosave, _docVersion inchangé.
  try{ dirty=true; }catch(e){}
  try{ if(typeof refreshParts==='function')refreshParts(); }catch(e){}
  try{ faoRenderTree(); }catch(e){}
  try{ if(typeof docUndoNudge==='function')docUndoNudge(); }catch(e){} // filet d'annulation (45)
}
