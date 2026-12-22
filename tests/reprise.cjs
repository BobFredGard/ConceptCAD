// Reprise d'une livraison arrêtée par un essai rouge (Fred, 22/12/2026 : « pourquoi ne pas reprendre que le test qui
// plante au lieu de tous !? », « il faut le faire car c'est une perte de temps si cela n'impacte rien d'autre »).
// tools/livrer.cjs donne le fichier de reprise dans TEST_REPRISE (dossier Git commun) ; sans cette variable, rien ne change.
// Un essai déjà vert n'est pas relancé tant que RIEN de ce qu'il voit n'a changé :
//   • commun : empreinte de tous les fichiers suivis du commit, sauf les essais eux-mêmes (tests/test_*.cjs et
//     tests/browser/*.spec.cjs). Une ligne de l'application, un document, un outil ou une aide des tests qui change
//     → tout est relancé ;
//   • par suite : son fichier, les autres suites qu'elle nomme, et toutes si elle lit des dossiers (readdirSync).
// Au-delà de 24 h, tout est relancé.
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto'), { execFileSync } = require('child_process');
const RACINE = path.join(__dirname, '..');
const DELAI = 24 * 3600000;
const SUITE = /^tests\/(test_\w+)\.cjs$/, SPEC = /^tests\/browser\/([^/]+\.spec\.cjs)$/;
const hache = t => crypto.createHash('sha256').update(t).digest('hex');

// lignes « mode type empreinte<TAB>chemin » de git ls-tree → { commun, suites: {nom: empreinte}, specs: {fichier: empreinte} }
function trier(lignes) {
  const communs = [], suites = {}, specs = {};
  for (const l of lignes) {
    const [m, f] = l.split('\t'); if (!f) continue;
    const b = m.split(' ')[2]; let r;
    if ((r = SUITE.exec(f))) suites[r[1]] = b; else if ((r = SPEC.exec(f))) specs[r[1]] = b; else communs.push(b + ' ' + f);
  }
  return { commun: hache(communs.sort().join('\n')), suites, specs };
}
function signature(nom, texte, suites) {
  const l = [nom + ' ' + suites[nom]];
  const cites = /readdirSync/.test(texte) ? Object.keys(suites) : [...new Set(texte.match(/test_\w+/g) || [])];
  cites.sort().forEach(s => { if (s !== nom && suites[s]) l.push(s + ' ' + suites[s]); });
  return hache(l.join('\n'));
}

function ouvrir(fichier = process.env.TEST_REPRISE, racine = RACINE) {
  if (!fichier) return null;
  const E = trier(execFileSync('git', ['-c', 'core.quotepath=off', 'ls-tree', '-r', 'HEAD'], { cwd: racine, encoding: 'utf8', maxBuffer: 1 << 26 }).split(/\r?\n/));
  let M = null;
  try { M = JSON.parse(fs.readFileSync(fichier, 'utf8')); } catch (e) { /* première fois */ }
  if (!M || M.commun !== E.commun || !(Date.now() - M.date < DELAI)) M = { commun: E.commun, date: Date.now(), verts: {}, nav: null };
  const ecrire = () => { fs.writeFileSync(fichier + '.tmp', JSON.stringify(M)); fs.renameSync(fichier + '.tmp', fichier); };
  const sig = {};
  const signer = s => sig[s] || (sig[s] = E.suites[s] ? signature(s, fs.readFileSync(path.join(racine, 'tests', s + '.cjs'), 'utf8'), E.suites) : null);
  return {
    specs: E.specs,
    dejaVert: s => !!M.verts[s] && M.verts[s] === signer(s),
    noter(s) { if (signer(s)) { M.verts[s] = signer(s); ecrire(); } },
    get nav() { return M.nav; },
    noterNav(n) { M.nav = n; ecrire(); },
  };
}
// Essais du navigateur à jouer : null = tous ; sinon { rouges: restés rouges la dernière fois, fichiers: modifiés depuis }
function navAJouer(nav, specs) {
  if (!nav) return null;
  return { rouges: nav.vert ? [] : nav.rouges, fichiers: Object.keys(specs).filter(f => specs[f] !== nav.specs[f]) };
}
module.exports = { ouvrir, trier, signature, navAJouer };
