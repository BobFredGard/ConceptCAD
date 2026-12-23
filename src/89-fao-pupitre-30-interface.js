/* ============ PUPITRE SIMULÉ (3/3) : écran et panneau du Fagor 8065 (V1.36.0) et du Siemens 840D (V1.37.0) ============
   D'après la photo du pupitre de Fred (22/12/2026) : bandeau jaune-vert, lignes du programme avec celle en cours
   en jaune, Commande / Actuel / Reste, T D S F, touches F1 à F7 ; panneau : avance 0 à 200 %, broche − / +,
   M01, SINGLE, RESET, marche, arrêt, arrêt d'urgence. Choix de Fred : écran et panneau, pièce en 3D à côté.
   La pièce en 3D est la simulation existante (faoViewerOpen) à qui l'on donne la séquence relue (pupSequence).
   Le temps avance bloc par bloc (pupAvance) : arrêts M00 / M01, bloc à bloc et soucis tombent à la fin du bloc. */
const PUP_AV=[0,2,4,10,20,30,40,50,60,70,80,90,100,110,120,130,140,150,160,170,180,190,200];
// un pupitre par langage : nom affiché, crans de la molette d'avance, paramètres modifiables à l'arrêt
const PUP_CN={
  fagor:{titre:'FAGOR 8065',av:PUP_AV,rond:200,param:'Paramètres P'},
  siemens:{titre:'SINUMERIK 840D',av:[0,2,4,6,8,10,20,30,40,50,60,70,75,80,85,90,95,100,105,110,115,120],rond:120,param:'Paramètres R'}
};
const PUP_NL=11; // lignes de programme à l'écran
let pup=null,pupEl=null,pupR=null;
/* Touche M01 (V1.38.5) : éteinte au premier usage, comme une machine où personne ne l'a activée, puis dernier choix gardé. */
const PUP_M01_CLE='minifusion_pupitre_m01',PUP_M01_DUREE=8; // s réelles d'affichage du message « M01 passé sans arrêt »
function pupM01Garde(){ try{ return localStorage.getItem(PUP_M01_CLE)==='1'; }catch(e){ return false; } }
function pupM01Regle(p,v){ p.m01=!!v; try{ localStorage.setItem(PUP_M01_CLE,v?'1':'0'); }catch(e){} }
function pupNouveau(setup){
  return {setup:setup,cn:pupMachineCn(setup),nom:'',texte:'',R:null,q:null,O:[0,0,0],saisies:{},k:0,t:0,marche:false,etat:'pret',single:false,m01:pupM01Garde(),saut:0,sautLn:-1,
    av:100,br:100,vit:1,soucis:[],ctl:null,def:0,vue:'prog',arret:-1,passes:new Set(),jeton:0,alarme:null,info:'',last:0};
}
/* ----- marche du programme (sans écran : tests) ----- */
function pupCharger(p,texte,nom){
  // nouveau programme : relu en entier, retour au début
  p.texte=String(texte||''); p.nom=nom||p.nom; p.saisies={};
  p.cn=pupLangage(p.texte)||pupMachineCn(p.setup);
  if(PUP_CN[p.cn].av.indexOf(p.av)<0)p.av=100;
  pupRelire(p);
  p.k=0; p.t=0; p.marche=false; p.etat='pret'; p.arret=-1; p.alarme=null; p.passes=new Set(); p.def=0; p.saut=0;
}
function pupRelire(p){
  p.O=faoOriginPoint(p.setup);
  p.R=pupLireCn(p.texte,pupOptions(p.setup,p.saisies),p.cn);
  p.q=pupSequence(p.R,p.setup);
  try{ const L=faoProgOps(p.texte,p.setup); p.q.opl=p.R.P.map(function(a){ return L[a.ln]||null; }); }catch(e){ p.q.opl=null; } // opération surlignée dans l'arbre
  p.soucis=pupTri(p.R.soucis.concat(pupSoucisTrajet(p.R,p.q,p.setup)));
  pupPlaces(p);
}
function pupPlaces(p){
  // bloc où chaque souci se produit : celui qui contient son point, sinon le premier bloc de sa ligne
  const B=p.R.bl; p.halte=new Map();
  const parLigne=new Map(); B.forEach(function(b,k){ if(!parLigne.has(b.ln))parLigne.set(b.ln,k); });
  p.soucis.forEach(function(s){
    let a=0,b=B.length-1;
    while(a<b){ const m=(a+b)>>1; if(B[m].p<s.p)a=m+1; else b=m; }
    s.b=(B[a]&&B[a].ln===s.ln)?a:(parLigne.has(s.ln)?parLigne.get(s.ln):Math.max(0,a));
    if(s.g==='err'&&!p.halte.has(s.b))p.halte.set(s.b,s);
  });
}
function pupMarche(p){
  // bouton vert
  if(!p.R||!p.R.bl.length)return false;
  if(p.etat==='urgence')return false; // RESET d'abord, comme sur la machine
  if(p.etat==='attente')return false; // il faut corriger le paramètre
  if(p.etat==='fin'){ p.k=0; p.t=0; p.passes=new Set(); p.saut=0; p.retour=true; }
  p.marche=true; p.etat='marche'; p.alarme=null; p.def=0; p.arret=-1;
  return true;
}
function pupArret(p,etat){ p.marche=false; p.etat=etat; }
function pupPoint(p,t){
  // position à l'instant t, en cotes du programme : {i (point visé), x, y, z}
  const q=p.q; if(!q||!q.pts.length)return null;
  const i=pupPointA(q,t),b=q.pts[i],a=i?q.pts[i-1]:b,t0=i?q.times[i-1]:0,t1=q.times[i];
  const f=t1>t0?Math.max(0,Math.min(1,(t-t0)/(t1-t0))):1;
  // plan incliné : cotes dans ce plan, comme l'écran de la machine
  return Object.assign({i:i},pupPlanDe(p.R.plans[p.R.P[i].pl||0],{x:a.x+(b.x-a.x)*f-p.O[0],y:a.y+(b.y-a.y)*f-p.O[1],z:a.z+(b.z-a.z)*f-p.O[2]}));
}
function pupAvance(p,dt){
  // avance de dt secondes réelles ; s'arrête à la fin d'un bloc s'il le faut. Rend true si quelque chose a bougé.
  if(!p.marche||!p.R)return false;
  const B=p.R.bl,q=p.q,n=q.pts.length;
  let reste=Math.max(0,+dt||0)*(p.vit||1),garde=0;
  if(p.saut>0)p.saut=Math.max(0,p.saut-Math.max(0,+dt||0));
  while(p.k<B.length&&garde++<200000){
    const b=B[p.k],tb=q.tb[p.k];
    if(tb>p.t+1e-9){
      // la molette agit sur l'avance ; les rapides ne dépassent pas 100 %, une temporisation n'en dépend pas
      const pt=n?q.pts[Math.min(n-1,pupPointA(q,p.t+1e-7))]:null,ib=pt?pupPointA(q,p.t+1e-7):0;
      const at=p.R.P[ib]&&p.R.P[ib].dw>0,v=at?1:(pt&&pt.r?Math.min(100,p.av):p.av)/100;
      if(!(v>0)||reste<=1e-12)return true;
      const cible=Math.min(tb,q.times[ib]>p.t?q.times[ib]:tb),d=(cible-p.t)/v;
      if(d>reste+1e-12){ p.t+=reste*v; return true; }
      p.t=cible; reste-=d;
      if(p.t<tb-1e-9)continue;
    }
    p.k++;
    const s=p.halte.get(p.k-1);
    if(s&&!p.passes.has(p.k-1)){ p.passes.add(p.k-1); p.alarme=s; pupArret(p,'alarme'); }
    if(b.s==='M30'){ pupArret(p,'fin'); return true; }
    if(b.s==='M0'||(b.s==='M1'&&p.m01)){
      const a=p.R.arrets.filter(function(x){ return x.b===p.k-1; })[0];
      p.arret=a?a.n:-1; pupArret(p,'m0'); return true;
    }
    if(b.s==='M1'){ p.saut=PUP_M01_DUREE; p.sautLn=b.ln; } // touche éteinte : passé sans arrêt, et on le dit
    if(!p.marche)return true;
    if(p.single){ pupArret(p,'bloc'); return true; }
  }
  if(p.k>=B.length)pupArret(p,p.R.fin==='attente'?'attente':'fin');
  return true;
}
function pupReset(p){ p.k=0; p.t=0; p.marche=false; p.etat='pret'; p.alarme=null; p.arret=-1; p.passes=new Set(); p.def=0; p.saut=0;
  if(Object.keys(p.saisies).length){ p.saisies={}; pupRelire(p); p.relu=true; } }
function pupAller(p,s){
  // juste avant le souci s
  p.marche=false; p.k=s.b; p.t=s.t!==undefined?Math.min(s.t,p.q.T):(s.b>0?p.q.tb[s.b-1]:0);
  p.passes.add(s.b); p.alarme=s; p.etat='alarme'; p.def=0; p.arret=-1; p.saut=0;
}
function pupSaisir(p,nom,val){
  // paramètre tapé à l'arrêt : la suite du programme est relue avec sa valeur ; le début ne change pas
  if(p.etat!=='m0'&&p.etat!=='attente')return false;
  const a=p.etat==='attente'?p.R.arrets[p.R.arrets.length-1]:p.R.arrets.filter(function(x){ return x.n===p.arret; })[0];
  if(!a||!isFinite(+val))return false;
  Object.keys(p.saisies).forEach(function(n){ if(+n>a.n)delete p.saisies[n]; });
  p.saisies[a.n]=Object.assign({},p.saisies[a.n]); p.saisies[a.n][nom]=+val;
  const k=p.etat==='attente'?a.b+1:p.k;
  pupRelire(p);
  p.k=k; p.t=k>0?p.q.tb[k-1]:0; p.arret=a.n; p.etat='m0'; p.relu=true;
  return true;
}
function pupParams(p){
  // paramètres connus à l'instant présent (dernier arrêt atteint, saisies comprises)
  if(!p.R)return {};
  const A=p.R.arrets.filter(function(a){ return a.b<p.k; }),a=A[A.length-1];
  return a?Object.assign({},a.vars,p.saisies[a.n]||{}):{};
}
/* ----- contrôle dans la matière, par petites tranches : l'écran reste vivant ----- */
async function pupControler(p){
  const j=++p.jeton; p.ctl=0;
  try{
    if(p.q.pts.length>1){
      const I=faoCollisionIt(p.setup,p.q); let r=I.next(),t0=Date.now();
      while(!r.done){
        if(Date.now()-t0>14){ p.ctl=r.value||0; if(p===pup)pupMaj(); await new Promise(function(f){ setTimeout(f,0); }); if(j!==p.jeton)return; t0=Date.now(); }
        r=I.next();
      }
      if(j!==p.jeton)return;
      p.soucis=pupTri(p.soucis.concat(pupSoucisContacts(r.value.hits,p.q)));
      pupPlaces(p);
    }
    p.ctl=1;
  }catch(e){
    if(j!==p.jeton)return;
    p.ctl=1; p.soucis.push({ln:0,g:'err',k:'controle',x:'Contrôle dans la matière impossible : '+((e&&e.message)||e),n:1,p:0,b:0});
  }
  if(p===pup){ pupListe(); pupMaj(); }
}
/* ----- ouverture, fermeture, vue 3D ----- */
let pupAttente=false;
function pupBascule(){ if(pup)pupFermer(); else pupOuvrir(); }
async function pupOuvrir(){
  if(pup||pupAttente)return;
  const setup=faoSetup();
  if(!setup)return;
  if(setup.proc==='tour'){ faoViewerMsg('Pupitre : seul le fraisage est simulé pour l’instant. Choisissez un posage de fraisage.'); return; }
  pupAttente=true;
  try{
    if(faoVw)faoViewerClose();
    pup=pupNouveau(setup);
    pupMonter();
    await pupProgrammePosage();
  }finally{ pupAttente=false; }
}
function pupFermer(){
  if(!pup)return;
  pup.jeton++; pup.marche=false; pup=null;
  try{ if(faoVw&&faoVw.pup)faoViewerClose(); }catch(e){}
  try{ document.body.classList.remove('pup-on'); if(pupEl)pupEl.remove(); }catch(e){}
  pupEl=null; pupR=null;
  try{ window.dispatchEvent(new Event('resize')); }catch(e){}
}
let pupVueRefait=false;
function pupVueFermee(){ if(!pupVueRefait)pupFermer(); } // simulation fermée d'ailleurs (Échap, changement d'espace, autre document)
async function pupProgrammePosage(){
  const p=pup;
  if(faoPrevStale){ pupInfo('Les parcours ne sont plus à jour : cliquez « Tout régénérer », puis F1.'); return; }
  if(!faoSetupActiveOps(p.setup).length){ pupInfo('Aucune opération active dans ce posage : ajoutez-en une, ou ouvrez un programme (F2).'); return; }
  pupInfo('Écriture du programme…');
  await faoViewerPreparer(false);
  if(pup!==p)return;
  let r=null; try{ r=faoPost(p.setup); }catch(e){ pupInfo('Programme impossible à écrire : '+((e&&e.message)||e)); return; }
  pupInstaller(r.code,faoProgName(p.setup.name)+'.'+r.ext);
}
function pupInstaller(texte,nom){
  const p=pup; if(!p)return;
  p.info=''; p.vue='prog';
  try{ pupCharger(p,texte,nom); }catch(e){ pupInfo('Programme illisible : '+((e&&e.message)||e)); return; }
  if(!p.R.P.length)p.info='Aucun déplacement dans ce programme.';
  pupHabille(); pupVueRefaire(); pupListe(); pupMaj(true);
  pupControler(p);
}
function pupVueRefaire(){
  // la simulation 3D prend la séquence relue, et la matière est rejouée jusqu'à l'instant présent
  pupVueRefait=true;
  try{
    if(faoVw)faoViewerClose();
    if(pup&&pup.q&&pup.q.pts.length>1&&pup.q.T>0&&faoViewerOpen(pup.q))pupVue();
  }finally{ pupVueRefait=false; }
}
function pupVue(){
  const vw=faoVw,p=pup; if(!vw||!vw.pup||!p)return;
  if(p.t<vw.t-1e-9)faoViewerStop(); // retour en arrière : la matière repart du brut
  vw.t=Math.min(p.t,vw.T);
  faoViewerApply();
}
function pupBoucle(now){
  const p=pup; if(!p||!p.marche)return;
  const dt=p.last?Math.min(0.25,(now-p.last)/1000):0; p.last=now;
  const E=p.R.etats[(p.R.bl[Math.min(p.k,p.R.bl.length-1)]||{}).e];
  try{ if(faoVw&&faoVw.toolSpin&&E&&E.sens)faoVw.toolSpin.rotation.y-=dt*10*E.sens; }catch(e){}
  pupAvance(p,dt); pupVue(); pupMaj();
  if(p.marche)requestAnimationFrame(pupBoucle);
}
/* ----- commandes ----- */
function pupCmd(c){
  const p=pup; if(!p)return;
  if(c==='marche'){
    const deja=p.marche;
    if(pupMarche(p)){ if(p.vue!=='prog'){ p.vue='prog'; pupListe(); } if(!deja){ p.last=0; if(p.retour){ p.retour=false; pupVue(); } requestAnimationFrame(pupBoucle); } }
  }else if(c==='arret'){ if(p.marche)pupArret(p,'arret'); }
  else if(c==='reset'){ pupReset(p); if(p.relu){ p.relu=false; pupVueRefaire(); pupControler(p); } else pupVue(); pupListe(); }
  else if(c==='urgence'){ if(p.etat==='urgence')pupReset(p); else pupArret(p,'urgence'); pupVue(); }
  else if(c==='single')p.single=!p.single;
  else if(c==='m01')pupM01Regle(p,!p.m01);
  else if(c==='br-'||c==='br+'||c==='br0')p.br=c==='br0'?100:Math.max(50,Math.min(120,p.br+(c==='br+'?10:-10)));
  else if(c==='f1')pupProgrammePosage();
  else if(c==='f2')pupR.fichier.click();
  else if(c==='f3'||c==='f4'||c==='f5'){ const v={f3:'soucis',f4:'param',f5:'courses'}[c]; p.vue=p.vue===v?'prog':v; pupListe(); }
  else if(c==='f6'){ try{ faoVwHideBody=!faoVwHideBody; faoViewerPieceBodyApply(); }catch(e){} }
  else if(c==='fermer'){ pupFermer(); return; }
  pupMaj(true);
}
function pupFichier(f){
  if(!f)return;
  f.text().then(function(t){ if(pup)pupInstaller(t,f.name); },function(){ pupInfo('Fichier illisible : '+f.name); });
}
/* ----- écran ----- */
const PUP_ETATS={pret:'PRÊT',marche:'EN EXÉCUTION',arret:'ARRÊTÉ',bloc:'BLOC TERMINÉ',m0:'ARRÊT PROGRAMME',fin:'TERMINÉ',alarme:'SOUCI',attente:'ATTEND UNE CORRECTION',urgence:'ARRÊT D’URGENCE'};
const PUP_CSS=`
#pupWrap{flex:0 0 clamp(430px,38vw,620px);display:flex;flex-direction:column;gap:8px;min-height:0;overflow:auto;padding:10px;border-radius:12px;background:#22313a;border:1px solid #0d151a;color:#eef2f4;font:13px/1.35 "Segoe UI",Arial,sans-serif;box-sizing:border-box}
#pupWrap *{box-sizing:border-box}
#pupWrap button{font:inherit;cursor:pointer;margin:0;min-width:0;min-height:0;box-shadow:none;text-transform:none;letter-spacing:0}
#pupWrap button:focus-visible,#pupWrap input:focus-visible,#pupWrap [tabindex]:focus-visible{outline:2px solid #7cc4ff;outline-offset:2px}
#pupWrap .tete{display:flex;align-items:center;gap:10px;font-weight:600}
#pupWrap .tete span{flex:1}
#pupWrap .tete button{background:transparent;border:1px solid #60727c;border-radius:6px;color:#eef2f4;padding:3px 10px}
#pupWrap .ecran{background:#0a0a0c;border:10px solid #17191c;border-radius:8px;display:flex;flex-direction:column;flex:1 1 auto;min-height:330px}
#pupWrap .bandeau{display:flex;align-items:center;gap:8px;background:#c3cf17;color:#11150a;padding:5px 8px;font-weight:600}
#pupWrap .bandeau .nom{flex:1;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#pupWrap .bandeau.rouge{background:#c62828;color:#fff}
#pupWrap .msg{background:#4b9fae;color:#fff;text-align:center;padding:2px 8px;min-height:22px;overflow-wrap:anywhere}
#pupWrap .milieu{display:flex;flex:1;min-height:0}
#pupWrap .gauche{flex:1.65;min-width:0;display:flex;flex-direction:column}
#pupWrap .droite{flex:1;min-width:0;background:#a68a9b;color:#fff;display:flex;flex-direction:column}
#pupWrap .droite>div{padding:6px 8px;border-bottom:1px solid rgba(255,255,255,.55);display:grid;grid-template-columns:auto 1fr auto;gap:1px 8px;font-variant-numeric:tabular-nums;color:#1b1218}
#pupWrap .droite>div b{font-weight:600;text-align:right}
#pupWrap .droite>.gm{background:#0a0a0c;color:#fff;display:block;min-height:52px}
#pupWrap .lignes{flex:1;min-height:0;overflow:hidden;font:13px/1.55 Consolas,"Cascadia Mono",monospace;color:#fff;white-space:pre}
#pupWrap .lignes div{padding:0 6px;overflow:hidden;text-overflow:ellipsis;min-height:20px}
#pupWrap .lignes .cours{background:#ffd400;color:#1a1500}
#pupWrap .lignes .err{box-shadow:inset 4px 0 #ff4d4d}
#pupWrap .lignes .att{box-shadow:inset 4px 0 #ffb020}
#pupWrap .nl{background:#6b5562;color:#fff;padding:2px 6px}
#pupWrap .axes{display:grid;grid-template-columns:34px repeat(3,1fr);gap:5px 6px;padding:6px;color:#fff200;font-size:clamp(14px,1.25vw,19px);font-variant-numeric:tabular-nums;text-align:right;align-items:center}
#pupWrap .axes i{font-style:normal;font-size:12px}
#pupWrap .axes u{text-decoration:none;background:#ffee00;color:#222;text-align:center;border-radius:2px}
#pupWrap .panneau{flex:1;overflow:auto;padding:8px;background:#0f1a20;color:#eef2f4;min-height:0}
#pupWrap .panneau p{margin:0 0 8px}
#pupWrap .souci{display:grid;grid-template-columns:auto 1fr;gap:2px 8px;width:100%;text-align:left;background:#1b2a32;border:1px solid #33464f;border-left:4px solid #ffb020;border-radius:5px;color:#fff;padding:6px 8px;margin:0 0 6px!important;white-space:normal}
#pupWrap .souci.err{border-left-color:#ff4d4d}
#pupWrap .souci:hover{background:#25383f}
#pupWrap .souci small{grid-column:2;color:#b9c7ce;font:12px Consolas,monospace;overflow-wrap:anywhere}
#pupWrap .panneau label{display:inline-flex;gap:6px;align-items:center;margin:0 10px 6px 0}
#pupWrap .panneau input{width:90px;background:#fff;color:#111;border:1px solid #60727c;border-radius:4px;padding:3px 6px;font:inherit}
#pupWrap .touches{display:grid;grid-template-columns:repeat(7,1fr);gap:1px;background:#cfe4f5}
#pupWrap .touches button{background:#1d6fb8;color:#fff;border:0;border-radius:0;padding:4px 3px;font-size:11.5px;line-height:1.2;min-height:46px;white-space:normal}
#pupWrap .touches button:hover{background:#2a82d1}
#pupWrap .touches button b{display:block;font-size:10.5px;opacity:.85;font-weight:400}
#pupWrap .touches button.on{background:#0c3f6e;box-shadow:inset 0 -3px #ffd400}
#pupWrap .touches button.rouge{background:#b3261e}
#pupWrap .bas{display:flex;flex-wrap:wrap;gap:10px 8px;align-items:center;justify-content:space-between;background:#1b1d20;border-radius:8px;padding:10px}
#pupWrap .bloc{display:grid;gap:5px;justify-items:center;font-size:11.5px;color:#d5dade}
#pupWrap .rang{display:flex;gap:6px}
#pupWrap .k{background:#e6e2d8;color:#1c1c1c;border:1px solid #000;border-radius:4px;min-width:46px!important;height:36px;padding:0 8px;font-size:11.5px;font-weight:600}
#pupWrap .k:hover{background:#fff}
#pupWrap .k.on{background:#52e06a;box-shadow:0 0 8px #37d957}
#pupWrap .k.vert{background:#18a538;color:#fff;min-width:50px!important}
#pupWrap .k.rouge{background:#d13a34;color:#fff;min-width:50px!important}
#pupWrap .k.vert.on{background:#2ff060;color:#05230c}
#pupWrap .au{width:62px!important;height:62px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#ff6a6a,#c4141f 70%);border:7px solid #f3cf00;color:#fff;font-size:10px;font-weight:700;padding:0}
#pupWrap .au.on{transform:scale(.9);filter:brightness(.75)}
#pupWrap .mol{width:92px;height:92px;touch-action:none;cursor:grab;display:block;border-radius:50%}
#pupWrap .bas input[type=range]{width:92px;accent-color:#ffd400}
#pupWrap.siem{background:#3b4248;border-color:#1d2226}
#pupWrap.siem .ecran{background:#e9ecef;border-color:#c3c7ca}
#pupWrap.siem .bandeau{background:#5d7f9d;color:#fff}
#pupWrap.siem .bandeau.rouge{background:#c62828}
#pupWrap.siem .msg{background:#f3f5f7;color:#14202a;border-bottom:1px solid #9aa7b1}
#pupWrap.siem .lignes{background:#fff;color:#14202a}
#pupWrap.siem .lignes .cours{background:#ffb347;color:#1a1000}
#pupWrap.siem .nl{background:#8fa3b3;color:#0d161d}
#pupWrap.siem .axes{color:#0d2a44;background:#dfe5ea}
#pupWrap.siem .axes u{background:#5d7f9d;color:#fff}
#pupWrap.siem .droite{background:#dfe5ea}
#pupWrap.siem .droite>div{border-bottom-color:#9aa7b1;color:#14202a}
#pupWrap.siem .droite>.gm{background:#c9d3db;color:#14202a}
#pupWrap.siem .touches{background:#7c8890}
#pupWrap.siem .touches button{background:#d3d9de;color:#14202a}
#pupWrap.siem .touches button:hover{background:#eef1f3}
#pupWrap.siem .touches button.on{background:#a9c6e0;box-shadow:inset 0 -3px #e07b00}
#pupWrap.siem .touches button.rouge{background:#b3261e;color:#fff}
body.pup-on #propsWrap,body.pup-on #faoAddBar,body.pup-on #treeWrap{display:none!important}
@media(max-width:900px){.layout:has(#pupWrap){flex-direction:column}#pupWrap{flex:1 1 60%}}
`;
function pupMonter(){
  if(!document.getElementById('pupCss')){ const s=document.createElement('style'); s.id='pupCss'; s.textContent=PUP_CSS; document.head.appendChild(s); }
  const d=document.createElement('section'); d.id='pupWrap'; d.setAttribute('aria-label','Pupitre simulé');
  d.innerHTML='<div class="tete"><span data-r="titre" data-langue="non"></span><em>Pupitre simulé</em><button data-c="fermer" title="Fermer le pupitre (Échap)">✕ Fermer</button></div>'
   +'<div class="ecran"><div class="bandeau" data-r="bandeau"><span data-r="etat"></span><span class="nom" data-r="nom" data-langue="non"></span><span data-r="part"></span></div>'
   +'<div class="msg" data-r="msg" role="status"></div>'
   +'<div class="milieu"><div class="gauche"><div class="lignes" data-r="lignes" data-langue="non" title="Molette : parcourir le programme à l’arrêt"></div><div class="panneau" data-r="panneau" hidden></div>'
   +'<div class="nl">Ligne : <span data-r="nl"></span></div>'
   +'<div class="axes" data-r="axes"><i></i><i>Commande</i><i>Actuel</i><i>Reste</i>'
   +['X','Y','Z'].map(function(a){ return '<u data-langue="non">'+a+'</u><span data-r="c'+a+'"></span><span data-r="a'+a+'"></span><span data-r="r'+a+'"></span>'; }).join('')+'</div></div>'
   +'<div class="droite"><div class="gm" data-r="gm" data-langue="non"></div>'
   +'<div><span>T</span><b data-r="T"></b><span data-r="D"></span><span>L</span><b data-r="L"></b><span>mm</span><span>R</span><b data-r="Ro"></b><span>mm</span></div>'
   +'<div><span>F réel</span><b data-r="Fr"></b><span>mm/min</span><span>F prog</span><b data-r="F"></b><span>mm/min</span><span></span><b data-r="av"></b><span>%</span></div>'
   +'<div><span>S réel</span><b data-r="Sr"></b><span>tr/min</span><span>S prog</span><b data-r="S"></b><span>tr/min</span><span></span><b data-r="br"></b><span>%</span></div>'
   +'<div title="Temps estimé : avance réduite dans les rayons et accélération progressive (réglages du posage, onglet Temps)"><span>Temps</span><b data-r="tps"></b><span></span><span>Total estimé</span><b data-r="tot"></b><span></span></div></div></div>'
   +'<div class="touches">'+[['f1','Programme du posage','Écrit et charge le programme du posage courant'],['f2','Ouvrir un fichier','Ouvrir un programme Fagor ou Siemens du disque (Fusion, retouché à la main…)'],['f3','Soucis','Liste des soucis trouvés : un clic amène la machine juste avant'],
     ['f4','Paramètres P','Paramètres du programme (P du Fagor, R du Siemens), modifiables à un arrêt M00 ou M01'],['f5','Courses','Courses de la machine, pour signaler les dépassements'],['f6','Pièce finie','Montrer ou cacher la pièce finie dans la vue 3D'],['single','Bloc par bloc','S’arrêter après chaque bloc']]
     .map(function(f,i){ return '<button data-c="'+f[0]+'" title="'+f[2]+'"><b data-langue="non">F'+(i+1)+'</b><span>'+f[1]+'</span></button>'; }).join('')+'</div></div>'
   +'<div class="bas"><div class="bloc"><div class="rang"><button class="k" data-c="m01" data-langue="non" title="Arrêt optionnel : allumé, le programme s’arrête aux M01 ; éteint, il les passe sans s’arrêter">M01</button><button class="k" data-c="single" data-langue="non" title="S’arrêter après chaque bloc">SINGLE</button></div>'
   +'<div class="rang"><button class="k" data-c="br-" title="Broche : −10 %">−</button><button class="k" data-c="br0" title="Broche à 100 %" data-r="brk"></button><button class="k" data-c="br+" title="Broche : +10 %">+</button></div><span>Broche</span></div>'
   +'<div class="bloc"><svg class="mol" data-r="mol" viewBox="-50 -50 100 100" tabindex="0" role="slider" aria-label="Avance en %" aria-valuemin="0"></svg><span>Avance <span data-r="avk"></span></span></div>'
   +'<div class="bloc"><input type="range" min="0" max="7" step="1" value="0" data-r="vit" aria-label="Vitesse de la simulation"><span title="Accélère la simulation : ce réglage n’existe pas sur la machine">Simulation <span data-r="vitk"></span></span><button class="k" data-c="reset" data-langue="non" title="Retour au début du programme, brut remis en entier">RESET</button></div>'
   +'<div class="bloc"><div class="rang"><button class="k vert" data-c="marche" title="Départ du programme" aria-label="Départ du programme">I</button><button class="k rouge" data-c="arret" title="Arrêt du programme" aria-label="Arrêt du programme">O</button></div><span>Marche / arrêt</span></div>'
   +'<button class="au" data-c="urgence" title="Arrêt d’urgence ; cliquer de nouveau pour le relâcher">STOP</button></div>'
   +'<input type="file" data-r="fichier" accept=".nc,.txt,.cnc,.pim,.tap,.mpf,.spf,.iso" hidden>';
  const lay=document.querySelector('.layout'); lay.insertBefore(d,lay.firstChild);
  pupEl=d; pupR={}; d.querySelectorAll('[data-r]').forEach(function(e){ pupR[e.dataset.r]=e; });
  document.body.classList.add('pup-on');
  d.addEventListener('click',function(e){ const b=e.target.closest&&e.target.closest('[data-c]'); if(b)pupCmd(b.dataset.c); });
  // Échap ferme (écoute de la simulation) ; les autres touches ne partent pas dans les raccourcis de l'application
  d.addEventListener('keydown',function(e){ if(e.key==='Escape'){ if(!faoVw)pupFermer(); } else e.stopPropagation(); });
  pupR.fichier.onchange=function(){ pupFichier(pupR.fichier.files[0]); pupR.fichier.value=''; };
  d.addEventListener('dragover',function(e){ e.preventDefault(); e.stopPropagation(); });
  d.addEventListener('drop',function(e){ e.preventDefault(); e.stopPropagation(); if(e.dataTransfer)pupFichier(e.dataTransfer.files[0]); });
  pupR.lignes.addEventListener('wheel',function(e){ if(!pup||pup.marche||!pup.R)return; e.preventDefault(); pup.def+=(e.deltaY>0?3:-3); pupMaj(true); },{passive:false});
  pupR.vit.oninput=function(){ if(pup){ pup.vit=[1,2,5,10,20,50,100,500][+pupR.vit.value]||1; pupMaj(true); } };
  pupMolette(); pupHabille();
  try{ window.dispatchEvent(new Event('resize')); }catch(e){}
  pupMaj(true);
}
function pupAv(){ return PUP_CN[pup?pup.cn:'fagor'].av; }
function pupAngle(i){ return -140+280*i/(pupAv().length-1); }
function pupHabille(){
  // titre, couleurs, molette et touche des paramètres du pupitre dont le programme parle le langage
  const p=pup; if(!p||!pupEl||p._cn===p.cn)return;
  p._cn=p.cn; const C=PUP_CN[p.cn];
  pupEl.classList.toggle('siem',p.cn==='siemens');
  pupTxt('titre',C.titre);
  pupEl.querySelector('.touches [data-c="f4"]').lastChild.textContent=C.param;
  pupR.mol.setAttribute('aria-valuemax',C.rond);
  pupMolCadran();
}
function pupMolCadran(){
  const s=pupR.mol,L=pupAv(),cr=function(i,r){ const a=pupAngle(i)*Math.PI/180; return [r*Math.sin(a),-r*Math.cos(a)]; };
  s.innerHTML='<circle r="49" fill="#0d0e10" stroke="#777"/>'+L.map(function(v,i){ const a=cr(i,37); return (L.length>22?(i%2===0||v===100):(i%2===1||v===0||v===120)&&v!==2&&v!==115)?'<text x="'+a[0].toFixed(1)+'" y="'+(a[1]+2.5).toFixed(1)+'" font-size="7.5" fill="#fff" text-anchor="middle">'+v+'</text>':''; }).join('')
    +'<g data-m><circle r="22" fill="#2b2d31" stroke="#666"/><path d="M-3 -10L0 -27L3 -10Z" fill="#fff"/></g>';
}
function pupMolette(){
  const s=pupR.mol;
  const mets=function(i){ if(!pup)return; pup.av=pupAv()[Math.max(0,Math.min(pupAv().length-1,i))]; pupMaj(true); };
  const vise=function(e){ const b=s.getBoundingClientRect(); let a=Math.atan2(e.clientX-b.left-b.width/2,-(e.clientY-b.top-b.height/2))*180/Math.PI;
    a=Math.max(-140,Math.min(140,a)); mets(Math.round((a+140)/280*(pupAv().length-1))); };
  s.addEventListener('pointerdown',function(e){ try{ s.setPointerCapture(e.pointerId); }catch(x){} s._d=1; vise(e); });
  s.addEventListener('pointermove',function(e){ if(s._d)vise(e); });
  ['pointerup','pointercancel'].forEach(function(t){ s.addEventListener(t,function(){ s._d=0; }); });
  s.addEventListener('wheel',function(e){ e.preventDefault(); if(pup)mets(pupAv().indexOf(pup.av)+(e.deltaY<0?1:-1)); },{passive:false});
  s.addEventListener('keydown',function(e){ const k={ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1}[e.key]; if(k&&pup){ e.preventDefault(); mets(pupAv().indexOf(pup.av)+k); } });
}
function pupInfo(t){ if(!pup)return; pup.info=t; pupMaj(true); }
function pupTxt(r,t){ const e=pupR[r]; if(e&&e._t!==t){ e._t=t; e.textContent=t; } }
function pupTemps(s){ s=Math.max(0,Math.floor(+s||0)); const d=function(v){ return (v<10?'0':'')+v; }; return Math.floor(s/3600)+':'+d(Math.floor(s/60)%60)+':'+d(s%60); }
function pupMessage(p){
  // ligne de message de l'écran : ce que l'opérateur doit savoir maintenant
  if(p.info)return p.info;
  if(p.etat==='alarme'&&p.alarme)return '⚠ '+p.alarme.x;
  if(p.etat==='attente')return 'La machine attend une correction : changez le paramètre (F4), puis marche';
  if(p.etat==='urgence')return 'Arrêt d’urgence : RESET pour repartir du début';
  if(p.saut>0&&p.etat!=='m0')return 'M01 passé sans arrêt (ligne '+(p.sautLn+1)+') : touche M01 éteinte';
  const b=p.R&&p.R.bl[Math.max(0,Math.min(p.etat==='m0'?p.k-1:p.k,p.R.bl.length-1))];
  const m=b?p.R.etats[b.e].msg:'';
  return m||(p.etat==='m0'?'Arrêt programmé : bouton vert pour repartir':'');
}
function pupMaj(tout){
  const p=pup; if(!p||!pupR)return;
  const R=p.R,B=R?R.bl:[],k=p.etat==='alarme'&&p.alarme?p.alarme.b:Math.min(p.etat==='m0'?Math.max(0,p.k-1):p.k,B.length-1),b=B[k]; // arrêté : la ligne fautive, ou le M00 / M01
  pupTxt('etat',PUP_ETATS[p.etat]||''); pupTxt('nom',p.nom||'');
  pupTxt('msg',pupMessage(p));
  const rouge=p.etat==='alarme'||p.etat==='urgence'||p.etat==='attente';
  if(pupR.bandeau._r!==rouge){ pupR.bandeau._r=rouge; pupR.bandeau.classList.toggle('rouge',rouge); }
  const T=p.q?p.q.T:0; pupTxt('part',T>0?Math.floor(100*p.t/T)+' %':'');
  pupTxt('tps',pupTemps(p.t)); pupTxt('tot',pupTemps(T));
  if(b){
    // état affiché : celui du bloc en cours, une fois ses mots lus
    const E=R.etats[b.e],q=pupPoint(p,p.t),pt=q?R.P[q.i]:null,c=b.p>=0?pupPlanDe(R.plans[R.P[b.p].pl||0],R.P[b.p]):null,f=function(v){ return v===undefined?'':(Math.abs(v)<0.0005?0:v).toFixed(3); };
    ['X','Y','Z'].forEach(function(A){ const a=A.toLowerCase(); pupTxt('c'+A,c?f(c[a]):'—'); pupTxt('a'+A,c&&q?f(q[a]):'—'); pupTxt('r'+A,c&&q?f(c[a]-q[a]):'—'); });
    pupTxt('nl',(b.ln+1)+' / '+R.lignes.length);
    pupTxt('gm',E.M.join(' ')+'\n'+E.G.join(' '));
    const o=E.T===null?null:pupOutil(p.setup,E.T); let L='';
    if(o)try{ L=faoToolUpper(o,faoHolderById(p.setup,o.holderId)).top.toFixed(3); }catch(e){}
    pupTxt('T',E.T===null?'—':String(E.T)); pupTxt('D','D '+E.D); pupTxt('L',L||'—'); pupTxt('Ro',o?((+o.d||0)/2).toFixed(3):'—');
    const vr=!p.marche||!pt||pt.dw?0:pt.r?faoRapide(p.setup)*Math.min(100,p.av)/100:(p.q.vr[q.i]||pt.f)*p.av/100;
    pupTxt('Fr',vr.toFixed(1)); pupTxt('F',(+E.F||0).toFixed(1)); pupTxt('av',String(p.av));
    pupTxt('Sr',(E.sens?E.S*p.br/100:0).toFixed(0)); pupTxt('S',(+E.S||0).toFixed(0)); pupTxt('br',String(p.br));
    if(p.vue==='prog')pupLignes(p,b.ln);
  }
  if(!tout&&p._ctl===p.ctl&&p._mar===p.marche)return;
  p._ctl=p.ctl; p._mar=p.marche;
  const on=function(c,v){ pupEl.querySelectorAll('[data-c="'+c+'"]').forEach(function(e){ e.classList.toggle('on',!!v); if(c==='m01'||c==='single')e.setAttribute('aria-pressed',v?'true':'false'); }); };
  on('m01',p.m01); on('single',p.single); on('marche',p.marche); on('urgence',p.etat==='urgence');
  on('f3',p.vue==='soucis'); on('f4',p.vue==='param'); on('f5',p.vue==='courses'); on('f6',!faoVwHideBody);
  pupTxt('avk',p.av+' %'); pupTxt('brk',p.br+' %'); pupTxt('vitk','×'+p.vit);
  const g=pupR.mol.querySelector('[data-m]'); if(g)g.setAttribute('transform','rotate('+pupAngle(pupAv().indexOf(p.av)).toFixed(1)+')');
  pupR.mol.setAttribute('aria-valuenow',p.av);
  const f3=pupEl.querySelector('.touches [data-c="f3"]'),nb=p.soucis.length,err=p.soucis.some(function(s){ return s.g==='err'; });
  f3.lastChild.textContent=!R?'Soucis':p.ctl!==null&&p.ctl<1?'Contrôle '+Math.round(100*p.ctl)+' %':nb?nb+(nb>1?' soucis':' souci'):'Aucun souci';
  f3.classList.toggle('rouge',!!R&&err);
}
function pupLignes(p,ln){
  const N=p.R.lignes.length,max=Math.max(0,N-PUP_NL);
  let deb=Math.max(0,Math.min(max,ln-5+p.def)); p.def=deb-Math.max(0,Math.min(max,ln-5));
  const cle=deb+'|'+ln+'|'+p.soucis.length+'|'+p.jeton,el=pupR.lignes; if(el._k===cle)return; el._k=cle;
  if(!p._sl||p._slN!==p.soucis){ p._sl=new Map(); p._slN=p.soucis; p.soucis.forEach(function(s){ if(p._sl.get(s.ln)!=='err')p._sl.set(s.ln,s.g); }); }
  while(el.children.length<PUP_NL)el.appendChild(document.createElement('div'));
  for(let i=0;i<PUP_NL;i++){ const n=deb+i,d=el.children[i]; d.textContent=n<N?p.R.lignes[n]:''; d.className=(n===ln?'cours ':'')+(p._sl.get(n)||''); }
}
function pupListe(){
  // panneaux F3, F4, F5 à la place des lignes du programme
  const p=pup; if(!p||!pupR)return;
  const el=pupR.panneau,prog=p.vue==='prog'; el.hidden=prog; pupR.lignes.style.display=prog?'':'none'; pupR.lignes._k='';
  if(prog)return;
  el.textContent='';
  const ajoute=function(tag,t,cls){ const e=document.createElement(tag); if(t)e.textContent=t; if(cls)e.className=cls; el.appendChild(e); return e; };
  if(p.vue==='soucis'){
    const cc=pupCoursesConnues();
    if(!p.R)ajoute('p','Aucun programme chargé.');
    else if(!p.soucis.length)ajoute('p',p.ctl===1?'Aucun souci trouvé dans ce programme.':'Contrôle en cours…');
    p.soucis.slice(0,300).forEach(function(s){
      const b=ajoute('button','','souci '+s.g); b.title='Amener la machine juste avant';
      const n=document.createElement('b'); n.textContent='Ligne '+(s.ln+1); b.appendChild(n);
      const x=document.createElement('span'); x.textContent=s.x+(s.n>1?' (×'+s.n+')':''); b.appendChild(x);
      const l=document.createElement('small'); l.dataset.langue='non'; l.textContent=(p.R.lignes[s.ln]||'').slice(0,90); b.appendChild(l);
      b.onclick=function(){ pupAller(p,s); p.vue='prog'; pupListe(); pupVue(); pupMaj(true); };
    });
    if(p.soucis.length>300)ajoute('p','Seuls les 300 premiers soucis sont montrés.');
    if(p.R)ajoute('p',cc.length===3?'Courses X, Y et Z contrôlées.':'Courses non contrôlées sur tous les axes : renseignez-les avec F5.');
    if(p.R)ajoute('p','Non contrôlés : étau, brides, table et correcteurs de la machine. Le premier passage à vide reste indispensable.');
    if(p.R&&p.cn==='siemens')ajoute('p','Cotes machine (SUPA) : la fraise est montrée au-dessus de la pièce, sa vraie position n’est pas connue.');
    if(p.R&&p.R.plans.length>1)ajoute('p','Plans inclinés : la pièce reste fixe à l’écran et la fraise s’incline ; sur la machine, c’est le plateau qui tourne.');
    if(p.q&&faoMapsAxes(p.q.pts).length>=FAO_RM_MAX)ajoute('p','Plus de trois orientations inclinées : la matière enlevée n’est montrée que pour les trois premières. Le contrôle, lui, les prend toutes.');
  }else if(p.vue==='param'){
    const V=pupParams(p),N=Object.keys(V),peut=p.etat==='m0'||p.etat==='attente';
    ajoute('p',peut?'Tapez la valeur, puis Entrée : la suite du programme en tient compte.':'Les paramètres se changent pendant un arrêt M00 ou M01 du programme.');
    if(!N.length)ajoute('p',p.k?'Aucun paramètre connu avant le premier arrêt du programme.':'Le programme n’a pas commencé.');
    N.forEach(function(k){
      const l=ajoute('label'),s=document.createElement('span'),i=document.createElement('input'); s.textContent=k; s.dataset.langue='non';
      i.type='text'; i.inputMode='decimal'; i.value=String(V[k]); i.disabled=!peut; i.setAttribute('aria-label',k); l.appendChild(s); l.appendChild(i);
      i.onchange=function(){ const v=parseFloat(i.value.replace(',','.'));
        if(isFinite(v)&&pupSaisir(p,k,v)){ p.relu=false; pupVueRefaire(); pupControler(p); pupListe(); pupMaj(true); } else i.value=String(V[k]); };
    });
  }else{
    const G=pupReglages(); let pretes=null;
    ajoute('p','Limites des axes, en cotes machine (mm). Elles restent sur ce poste.');
    const champ=function(par,t,tab,i){ const l=document.createElement('label'),s=document.createElement('span'),e=document.createElement('input'); s.textContent=t; e.type='text'; e.inputMode='decimal'; e.value=tab[i]===null?'':String(tab[i]);
      e.onchange=function(){ const v=parseFloat(e.value.replace(',','.')); tab[i]=isFinite(v)?v:null; e.value=tab[i]===null?'':String(tab[i]); pupReglagesGarde(G);
        if(p.R){ clearTimeout(pretes); pretes=setTimeout(function(){ if(pup!==p)return; p.soucis=pupTri(p.R.soucis.concat(pupSoucisTrajet(p.R,p.q,p.setup))); pupPlaces(p); pupControler(p); pupMaj(true); },200); } };
      l.appendChild(s); l.appendChild(e); par.appendChild(l); };
    ['x','y','z'].forEach(function(a){ const d=ajoute('div'); champ(d,a.toUpperCase()+' mini',G[a],0); champ(d,a.toUpperCase()+' maxi',G[a],1); });
    ajoute('p','Position machine de l’origine pièce (G54), si vous la connaissez : contrôle exact en X et Y. Sans elle, et toujours en Z, seule la longueur totale du trajet est comparée à la course.');
    const d=ajoute('div'); champ(d,'Origine X',G.o,0); champ(d,'Origine Y',G.o,1);
  }
}
