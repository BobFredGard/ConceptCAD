// Pool de processus partagé par tests/run.cjs (suite complète) et tests/run-fast.cjs (suite rapide).
//
// Suites lancées EN PARALLÈLE : chaque suite reste un processus isolé (son propre noyau OCCT, sa
// propre application) ; sa sortie est mise en mémoire et affichée d'un bloc quand elle échoue (ou
// toujours avec --verbose), pour que les journaux ne s'entremêlent pas.
//   -j N / --jobs N / TEST_JOBS=N   taille du pool (-j 1 : en série)
//   --verbose                       affiche aussi la sortie des suites vertes
// Les durées de la dernière exécution (tests/.durees.json, non versionné, commun aux deux listes)
// servent à lancer les suites les plus longues en premier : la fin du pool n'attend plus un
// retardataire démarré trop tard.
//
// PARTIES : une entrée « suite:partie » lance `node tests/suite.cjs partie` ; la suite ne fait
// alors qu'une partie de ses contrôles (sans argument, elle fait tout). Une suite listée dans
// PARTIES (ci-dessous) est lancée en morceaux qui tournent en même temps, puis comptée comme UNE
// suite : verte seulement si tous ses morceaux le sont. Les morceaux couvrent ensemble tous les
// contrôles de la suite entière (voir l'en-tête de chaque suite).
//
// CŒURS P / E (Windows, processeur hybride, voir tests/coeurs.cjs) : un étalonnage épinglé trouve
// les cœurs rapides (résultat dans tests/.coeurs.json). Chaque ouvrier est épinglé sur les cœurs P
// ou sur les cœurs E (`start /affinity`) ; un ouvrier libre prend la plus longue suite qu'aucun
// autre ouvrier ne finirait plus tôt (durées gardées en équivalent cœur P). L'écart de vitesse
// P / E se mesure sur les suites elles-mêmes (~1,8) : chaque exécution compare la durée d'une suite
// sur cœur E à sa dernière durée sur cœur P, et la médiane est gardée dans tests/.coeurs.json
// (2 au départ). Processeur homogène, hors Windows ou TEST_AFFINITE=0 : pool homogène.
// TEST_PCORES=0-7 force la liste des cœurs P, TEST_RAPPORT=1.8 l'écart de vitesse.
//
// AVANCEMENT (demande de Fred, 24/11/2026) : chaque ligne donne « [n/N · x % · reste ≈ …] ». Le %
// compte le TEMPS de calcul (durées du dernier passage), pas le nombre de suites : la barquette 120
// pèse autant que des dizaines de petites suites. Une suite en cours compte pour son temps écoulé,
// plafonné à 99 % de son estimation. Sans ligne nouvelle depuis 60 s, une ligne « … en cours »
// redonne l'avancement et les suites qui tournent.
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const { NCPU, masque, lancerProc, tuer, coeursPE, ecrire } = require('./coeurs.cjs');

const PARTIES = {
  test_noms_barquette: ['a', 'b', 'c', 'd', 'e'],
  test_engrenages: ['a', 'b'],
  test_noms_partout: ['4l', 'sauf-4l'],
};
// Suites très longues qui ne tournent QUE sur un cœur P, avec un délai à elles (ms) : sur un cœur E,
// test_barquette_120 (~950 s sur P) dépassait les 20 min et bloquait chaque cpt depuis le 09/11.
// 26/11 : ~38-39 min seule (V1.0.0 comme V1.0.16), plus de 40 min dans ci:full chargé → « livre »
// arrêté ; délai porté à 75 min (Fred : « Yes, do it »). V1.0.18 : 20 modifications suffisent (voir
// l'en-tête de la suite), ~4,5 min seule ; toujours sur cœur P, délai de 30 min.
// V1.23.0 : la Renault 4L de test_noms_partout (~5 min seule) dépassait les 10 min de ci:rapide.
const SUR_P = { test_barquette_120: 30 * 60 * 1000, 'test_noms_partout:4l': 20 * 60 * 1000 };
const DUREES = path.join(__dirname, '.durees.json');
const sec = ms => (ms / 1000).toFixed(1).replace('.', ',') + ' s';

// SUITES : noms (avec « :partie » éventuel) ; titre : préfixe de la ligne finale (« SUITE », « SUITE RAPIDE »)
// surVert(suite) : appelé dès qu'une suite entière est verte (reprise d'une livraison, tests/reprise.cjs)
async function pool(SUITES, { titre, timeout, surVert }) {
  const argv = process.argv.slice(2);
  const VERBOSE = argv.includes('--verbose');
  // CARTE DES TESTS (tests/carte.cjs) : chaque suite note les lignes de src/ qu'elle exécute,
  // pour que tests/run-cible.cjs ne relance ensuite que les suites touchées par une modification.
  // TEST_CARTE=0 : sans relevé. Livrable périmé (src/ modifié sans node build.js) : sans relevé.
  let CARTE = null;
  if (process.env.TEST_CARTE !== '0') {
    try {
      const C = require('./carte.cjs');
      const { D, perime } = C.etatLivrable();
      if (perime) console.log('(carte des tests non relevée : ConceptCAD.html en retard sur ' + perime + ' — lancez node build.js)');
      else CARTE = { C, D, blobs: C.empreintes(D), base: C.tete(), liste: C.listeFichiers(D), maj: {}, part: {} };
    } catch (e) { console.log('(carte des tests non relevée : ' + e.message + ')'); }
  }
  const iJ = argv.findIndex(a => a === '-j' || a === '--jobs');
  // morceaux réellement lancés
  const TACHES = [];
  const tachesDe = {};
  SUITES.forEach(s => {
    const l = PARTIES[s] ? PARTIES[s].map(p => s + ':' + p) : [s];
    tachesDe[s] = l;
    TACHES.push(...l);
  });
  // Taille du pool : un cœur laissé libre, et ~600 Mo de mémoire DISPONIBLE par processus
  // (pic mesuré : ~550 Mo pour une suite qui charge le noyau OCCT). Au-delà, la machine
  // swappe et tout ralentit ; -j N force la valeur.
  const auto = Math.max(1, Math.min(NCPU - 1, Math.floor(os.freemem() / (600 * 1024 ** 2))));
  const JOBS = Math.max(1, parseInt(iJ >= 0 ? argv[iJ + 1] : process.env.TEST_JOBS, 10) || auto);

  const { pcores, ecores, C } = await coeursPE(JOBS);
  let rapport = (C && C.rapportSuites) || 2;
  if (pcores && process.env.TEST_RAPPORT) rapport = +process.env.TEST_RAPPORT || rapport;
  // ouvriers : autant d'ouvriers P que de cœurs P, le reste sur les cœurs E
  const ouvriers = Array.from({ length: Math.min(JOBS, TACHES.length) }, (_, i) => {
    if (!pcores) return { aff: null, vit: 1, libre: 0, P: false };
    const P = i < pcores.length;
    return { aff: masque(P ? pcores : ecores), vit: P ? 1 : rapport, libre: 0, P };
  });

  let anciennes = {};
  try { anciennes = JSON.parse(fs.readFileSync(DUREES, 'utf8')); } catch (e) { /* première exécution : ordre de la liste */ }
  // Durée estimée (équivalent cœur P) ; une suite inconnue passe en tête (elle peut être longue).
  const est = e => anciennes[e] ?? anciennes[e.split(':')[0]] ?? Infinity;
  const file = TACHES.slice().sort((a, b) => est(b) - est(a));

  const res = {};
  const t0 = Date.now();
  let fini = 0;
  // ── avancement (voir l'en-tête) ──
  const estAv = e => { const d = est(e); return isFinite(d) ? d : 10000; }; // suite inconnue : 10 s
  const totalAv = TACHES.reduce((n, e) => n + estAv(e), 0) || 1;
  const enCours = new Map(); // morceau → { debut, vit }
  const duree = ms => { const m = Math.round(ms / 60000); return ms < 60000 ? Math.max(1, Math.round(ms / 1000)) + ' s' : m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0'); };
  let derniere = Date.now();
  function avancement() {
    const now = Date.now();
    let fait = 0, resteEnCours = 0, resteMax = 0;
    TACHES.forEach(e => { if (res[e]) fait += estAv(e); });
    enCours.forEach((r, e) => {
      const d = estAv(e) * r.vit, ecoule = now - r.debut;
      fait += Math.min(ecoule, 0.99 * d) / r.vit;
      const reste = Math.max(d - ecoule, 0);
      resteEnCours += reste; resteMax = Math.max(resteMax, reste);
    });
    const vitMoy = ouvriers.reduce((n, o) => n + o.vit, 0) / ouvriers.length;
    const enFile = file.reduce((n, e) => n + estAv(e) * vitMoy, 0);
    const reste = Math.max(resteMax, (resteEnCours + enFile) / ouvriers.length);
    const pc = Math.min(fini === TACHES.length ? 100 : 99, Math.floor(100 * fait / totalAv));
    return fini + '/' + TACHES.length + ' · ' + pc + ' %' + (fini < TACHES.length ? ' · reste ≈ ' + duree(reste) : '');
  }
  const veille = setInterval(() => {
    if (Date.now() - derniere < 60000 || !enCours.size) return;
    const l = [...enCours.keys()].slice(0, 4).map(e => e + ' (' + duree(Date.now() - enCours.get(e).debut) + ')');
    console.log('… en cours : ' + l.join(', ') + (enCours.size > 4 ? ' et ' + (enCours.size - 4) + ' autre(s)' : '') + '  [' + avancement() + ']');
    derniere = Date.now();
  }, 15000);
  // Choix « au plus tôt fini » : la plus longue suite qu'aucun autre ouvrier (libre plus
  // tard, mais plus rapide) ne finirait avant celui-ci ; à défaut, la plus courte.
  function choisir(w) {
    const now = Date.now();
    const interdit = e => !w.P && pcores && (SUR_P[e] || SUR_P[e.split(':')[0]]) && ouvriers.some(o => o.P);
    for (let i = 0; i < file.length; i++) {
      if (interdit(file[i])) continue;
      const d = est(file[i]);
      if (!isFinite(d)) return file.splice(i, 1)[0];
      const f = now + d * w.vit;
      if (ouvriers.every(o => o === w || Math.max(o.libre, now) + d * o.vit >= f - 1)) return file.splice(i, 1)[0];
    }
    for (let i = file.length - 1; i >= 0; i--) if (!interdit(file[i])) return file.splice(i, 1)[0];
    return null; // ne restent que des suites réservées aux cœurs P : cet ouvrier E s'arrête
  }
  function lancer(e, w) {
    return new Promise(resolve => {
      const [s, partie] = e.split(':');
      const debut = Date.now(), sortie = [];
      enCours.set(e, { debut, vit: w.vit });
      w.libre = debut + (isFinite(est(e)) ? est(e) * w.vit : 0);
      const couv = CARTE ? CARTE.C.dossierCouverture(e) : null;
      const p = lancerProc(path.join(__dirname, s + '.cjs'), partie ? [partie] : [], w.aff,
        couv ? Object.assign({}, process.env, {
          CARTE_COUV: couv,
          NODE_OPTIONS: ((process.env.NODE_OPTIONS || '') + ' --require "' + path.join(__dirname, 'carte-releve.cjs').replace(/\\/g, '/') + '"').trim(),
        }) : null);
      p.stdout.on('data', d => sortie.push(d));
      p.stderr.on('data', d => sortie.push(d));
      const delai = SUR_P[e] || SUR_P[s] || timeout;
      let coupe = false;
      const minuterie = setTimeout(() => { coupe = true; sortie.push(Buffer.from('\n✗ délai dépassé (' + sec(delai) + ')\n')); tuer(p, w.aff); }, delai);
      p.on('close', code => {
        clearTimeout(minuterie);
        const ms = Date.now() - debut, vert = code === 0;
        res[e] = { vert, ms, eq: ms / w.vit, P: w.P, coupe };
        enCours.delete(e);
        if (couv) try { noter(s, e, couv, vert && !coupe); } catch (err) { console.log('(relevé de ' + e + ' perdu : ' + err.message + ')'); }
        if (surVert && (tachesDe[s] || []).length && tachesDe[s].every(t => res[t] && res[t].vert && !res[t].coupe)) try { surVert(s); } catch (err) { console.log('(reprise non notée pour ' + s + ' : ' + err.message + ')'); }
        w.libre = Date.now();
        fini++;
        if (!vert || VERBOSE) {
          console.log('\n──── ' + e + ' ────');
          process.stdout.write(Buffer.concat(sortie));
        }
        console.log((vert ? '✓ ' : '✗ ') + e + ' — ' + sec(ms) + (pcores ? (w.P ? ' (P)' : ' (E)') : '') + '  [' + avancement() + ']');
        derniere = Date.now();
        resolve();
      });
    });
  }
  // Relevé d'une suite (ou d'un morceau) : lignes exécutées par fichier source, avec l'empreinte
  // du fichier vu ; une suite rouge ou coupée sera relancée au prochain tri quoi qu'il arrive.
  function noter(s, e, couv, vert) {
    const P = CARTE.part[s] || (CARTE.part[s] = { reste: TACHES.filter(t => t.split(':')[0] === s).length, f: null, app: false, vert: true });
    try {
      const c = CARTE.C.couverture(couv, CARTE.D);
      if (c) { P.app = true; P.f = CARTE.C.fusionner(P.f, c); }
    } catch (err) { P.vert = false; }
    fs.rmSync(couv, { recursive: true, force: true });
    P.vert = P.vert && vert;
    if (--P.reste) return;
    const f = {};
    if (P.app) for (const k in P.f) f[k] = { b: CARTE.blobs[k], l: P.f[k] };
    CARTE.maj[s] = { base: CARTE.base, tete: CARTE.D.tete, liste: CARTE.liste, date: new Date().toISOString(), vert: P.vert, app: P.app, f: P.app ? f : null };
  }
  async function ouvrier(w) { for (let e; file.length && (e = choisir(w));) await lancer(e, w); }

  console.log(titre + ' : ' + SUITES.length + ' suites' + (TACHES.length > SUITES.length ? ' (' + TACHES.length + ' morceaux)' : '') + ', ' + ouvriers.length + ' en parallèle' +
    (pcores ? ' (cœurs P ' + pcores.join(',') + ' : ' + ouvriers.filter(o => o.P).length + ' ouvriers ; cœurs E : ' +
      ouvriers.filter(o => !o.P).length + ' ouvriers, ' + String(rapport).replace('.', ',') + ' fois plus lents)' : ''));
  await Promise.all(ouvriers.map(ouvrier));
  clearInterval(veille);
  const total = Date.now() - t0;
  const vertS = s => tachesDe[s].every(e => res[e].vert);
  const ko = SUITES.filter(s => !vertS(s));
  const cumul = TACHES.reduce((n, e) => n + res[e].ms, 0);
  // durées fusionnées avec celles déjà connues : la suite rapide n'efface pas celles de la complète
  const durees = Object.assign({}, anciennes);
  // une suite coupée par le délai a duré PLUS que mesuré : ne jamais faire baisser son estimation
  // (sinon elle passait pour plus courte, partait sur un cœur E et se faisait couper de nouveau)
  TACHES.forEach(e => { durees[e] = res[e].coupe ? Math.max(Math.round(res[e].eq), anciennes[e] || 0) : Math.round(res[e].eq); });
  try { fs.writeFileSync(DUREES, JSON.stringify(durees, null, 1)); } catch (e) { console.log('(durées non enregistrées : ' + e.message + ')'); }
  if (CARTE && Object.keys(CARTE.maj).length) {
    try { CARTE.C.ecrireCarte(CARTE.maj); } catch (e) { console.log('(carte des tests non enregistrée : ' + e.message + ')'); }
  }
  if (pcores && C) { // écart P / E appris : dernière durée de chaque suite sur P et sur E
    const mP = C.mesP || {}, mE = C.mesE || {};
    TACHES.forEach(e => { if (res[e].vert) (res[e].P ? mP : mE)[e] = res[e].ms; });
    const r = TACHES.filter(e => mP[e] > 3000 && mE[e] > 3000).map(e => mE[e] / mP[e]).sort((a, b) => a - b);
    Object.assign(C, { mesP: mP, mesE: mE });
    if (r.length >= 3) C.rapportSuites = +r[r.length >> 1].toFixed(2);
    ecrire(C);
    if (r.length >= 3) console.log('Écart P / E mesuré sur ' + r.length + ' suites : ' + String(C.rapportSuites).replace('.', ','));
  }
  console.log('');
  console.log('Plus lentes :');
  TACHES.slice().sort((a, b) => res[b].ms - res[a].ms).slice(0, 10)
    .forEach(e => console.log('  ' + sec(res[e].ms).padStart(9) + '  ' + e + (pcores ? (res[e].P ? ' (P)' : ' (E)') : '')));
  console.log('Durée : ' + sec(total) + ' (cumul des suites ' + sec(cumul) + ', ' + ouvriers.length + ' en parallèle)');
  console.log(titre + ': ' + (SUITES.length - ko.length) + '/' + SUITES.length + ' OK' + (ko.length ? ' — KO: ' + ko.join(', ') : ''));
  process.exit(ko.length ? 1 : 0);
}
module.exports = { pool, PARTIES };
