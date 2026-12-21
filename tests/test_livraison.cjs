// V0.99.75 : « cpt » local et « livre » séparés (demande de Fred du 24/11/2026). Contrôle de
// tools/livraison-outils.cjs (versions, CHANGELOG, notes de release) et de tools/cpt.cjs sur un dépôt
// JETABLE (dépôt « GitHub » nu, dépôt principal sur main, worktree de session) : la version est rangée
// dans main local sans tag ni push de main, la copie « sauvegarde » suit, l'essai ConceptCAD.html
// identique est retiré, un essai différent, un numéro déjà pris ou main avancé arrêtent tout ; une livraison en
// cours aussi (V1.1.8), et tools/livrer.cjs livre le code contrôlé même si main avance.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const O = require('../tools/livraison-outils.cjs');
let ko = 0;
const A = (c, m) => { if (!c) { ko++; console.log('  ✗ ' + m); } else console.log('  ✓ ' + m); };

console.log('=== Versions, CHANGELOG, notes ===');
A(O.cmpVersions('V0.99.9', 'V0.99.10') < 0 && O.cmpVersions('V0.99.100', 'V0.99.99') > 0 && O.cmpVersions('V0.99.7', '0.99.7') === 0, 'V0.99.9 < V0.99.10 < V0.99.100');
const CL = '# Journal\n\n## V0.99.9 - Neuf\n\ntexte\n\n## V0.99.10 - Dix\n\n## V0.99.11 — Onze (demande de Fred : « oui »)\n\n## V0.99.12 - Douze\n';
const e = O.entreesChangelog(CL, 'V0.99.9', 'V0.99.11');
A(e.map(x => x.v).join() === 'V0.99.10,V0.99.11', 'entrées après la précédente livraison, jusqu\'à la version livrée : ' + e.map(x => x.v));
A(O.entreesChangelog(CL, null, 'V0.99.9').length === 1, 'sans livraison précédente : tout jusqu\'à la version');
const n1 = O.notesRelease(e.slice(0, 1), 'V0.99.10'), n2 = O.notesRelease(e, 'V0.99.11');
A(n1.titre === 'V0.99.10 — Dix' && n1.notes.startsWith('**Nouveau :** Dix\n\nWindows : ConceptCAD-Windows-setup.exe'), 'une version : son titre, puis le bloc des installateurs');
A(n2.titre === 'V0.99.11 — 2 nouveautés' && n2.notes.split('\n- ').length === 3 && n2.notes.includes('(V0.99.10)'), 'plusieurs versions : une ligne chacune');
A(O.avecPied(n1.notes) === n1.notes && O.avecPied('Texte simple').endsWith('d\'elles-mêmes.'), 'bloc des installateurs ajouté une seule fois (notes écrites à la main comprises)');
A(O.court('a '.repeat(100), 20).length <= 20 && O.court('court') === 'court', 'titres longs raccourcis');
A(O.appVer("const APP_VER='V0.99.11';") === 'V0.99.11', 'APP_VER lu');

console.log('=== Ménage des Releases : 5 gardées, tags jamais supprimés (Fred, 21/12/2026) ===');
{
  const M = require('../tools/releases-menage.cjs');
  const rel = (t, d, l) => ({ tagName: t, publishedAt: '2026-12-' + d + 'T10:00:00Z', isLatest: !!l });
  const liste = [rel('V1.1', '01'), rel('V1.7', '07'), rel('V1.3', '03'), rel('V1.8', '08', true), rel('V1.2', '02'), rel('V1.6', '06'), rel('V1.5', '05'), rel('V1.4', '04')];
  A(M.GARDER === 5 && M.aSupprimer(liste).join() === 'V1.3,V1.2,V1.1', 'au-delà des 5 plus récentes (par date) : ' + M.aSupprimer(liste));
  A(M.aSupprimer(liste.slice(0, 4)).length === 0, '5 Releases ou moins : rien à supprimer');
  A(!M.aSupprimer([rel('V2', '01', true), rel('V3', '09')], 1).includes('V2'), 'la Release « latest » n\'est jamais supprimée');
  A(!M.aSupprimer([rel('V2', '01'), rel('V3', '09')], 1, 'V2').includes('V2'), 'la version qu\'on vient de livrer n\'est jamais supprimée');
  const S = fs.readFileSync(path.join(__dirname, '..', 'tools', 'releases-menage.cjs'), 'utf8');
  A(!/cleanup-tag/.test(S.replace(/\/\/.*$/mg, '')), 'suppression sans --cleanup-tag : les tags restent');
  const L0 = fs.readFileSync(path.join(__dirname, '..', 'tools', 'livrer.cjs'), 'utf8');
  A(/'verif', 'menage'\]/.test(L0) && /releases-menage\.cjs'\)\.menage\(\{ courante: ctx\.V/.test(L0), 'livrer.cjs fait le ménage après la vérification en ligne');
}

console.log('=== Essais dans un vrai navigateur à la livraison (V1.35.0, passe de vérification du 21/12/2026) ===');
{
  // avant : ni le cpt ni le « livre » ne les lançaient ; un essai y échouait une fois sur deux sans que personne le voie
  let N = null; try { N = require('../tools/essais-navigateur.cjs'); } catch (e) {}
  A(!!N && N.commande(4).join(' ') === 'playwright test -c tests/browser/playwright.config.cjs --workers 4', 'tous les essais, 4 pages à la fois');
  A(!!N && N.commande(1, ['--last-failed']).slice(-3).join(' ') === '--workers 1 --last-failed', 'essais rouges rejoués seuls, un à la fois, avant d\'arrêter');
  const L1 = fs.readFileSync(path.join(__dirname, '..', 'tools', 'livrer.cjs'), 'utf8');
  const i = L1.indexOf("'ci:full'"), j = L1.lastIndexOf('essais-navigateur.cjs'), k = L1.indexOf('async git()');
  A(i > 0 && j > i && j < k, 'livrer.cjs : essais navigateur après la suite complète, avant toute publication');
  const P = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
  A(/essais-navigateur\.cjs/.test(P.scripts['test:browser:livre'] || ''), 'npm run test:browser:livre lance la même chose à la main');
}

console.log('=== tools/livrer.cjs : le code contrôlé est figé (V1.1.8) ===');
// 27/11 : un cpt (V1.1.6) pendant les tests de la livraison de V1.1.5 → tag V1.1.5 posé sur la tête de main (code V1.1.6)
const L = fs.readFileSync(path.join(__dirname, '..', 'tools', 'livrer.cjs'), 'utf8');
A(/ctx\.sha = git\(\['rev-parse', 'main'\], R\)/.test(L) && /'\^\{\}'/.test(L), 'code contrôlé figé au contrôle (reprise après le tag : commit du tag sur GitHub)');
A(/main a bougé pendant les tests/.test(L) && /rien n\\'est publié/.test(L), 'main qui bouge pendant les tests : arrêt avant toute publication');
A(/git\(\['tag', '-a', V, '-m', ctx\.titre, S\], R\)/.test(L) && /S \+ ':refs\/heads\/main'/.test(L) && !/git\(\['push', '-q', 'origin', 'main'\]/.test(L),
  'tag et main poussé : le code contrôlé, jamais la tête de main du moment');
A(/'--is-ancestor', S, 'HEAD'/.test(L) && /'Merge ' \+ V, S\]/.test(L) && !/'Merge ' \+ V, 'main'\]/.test(L), 'application : fusion du code contrôlé, pas de main');
A(/const sha = ctx\.sha;/.test(L) && /'--ref', ref\]/.test(L), 'site : passage du code contrôlé ; secours sur le tag si main a avancé');
A(/O\.livraisonEnCours\(ctx\.racine\)/.test(L) && /verrou = O\.verrouLivraison\(ctx\.racine\)/.test(L), 'verrou commun avec tools/cpt.cjs');
A(/O\.livraisonEnCours\(M\.path\)/.test(fs.readFileSync(path.join(__dirname, '..', 'tools', 'cpt.cjs'), 'utf8')), 'tools/cpt.cjs regarde le verrou avant d\'avancer main');

console.log('=== tools/cpt.cjs sur un dépôt jetable ===');
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-livraison-'));
const g = (cwd, ...a) => { const r = spawnSync('git', O.ID.concat(a), { cwd, encoding: 'utf8' }); if (r.status) throw new Error('git ' + a.join(' ') + ' : ' + r.stderr); return r.stdout.trim(); };
const ecrire = (dir, v, extra) => {
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'essai', version: v.slice(1) }) + '\n');
  fs.writeFileSync(path.join(dir, 'ConceptCAD.html'), "<script>const APP_VER='" + v + "';" + (extra || '') + '</script>\n');
  fs.appendFileSync(path.join(dir, 'CHANGELOG.md'), '\n## ' + v + ' - Essai ' + v + '\n');
};
const cpt = cwd => spawnSync(process.execPath, [path.join(__dirname, '..', 'tools', 'cpt.cjs')], { cwd, encoding: 'utf8' });
try {
  const NU = path.join(T, 'github.git'), M = path.join(T, 'principal'), W = path.join(T, 'session');
  g(T, 'init', '-q', '--bare', '-b', 'main', NU);
  g(T, 'init', '-q', '-b', 'main', M);
  g(M, 'config', 'core.autocrlf', 'false');
  fs.writeFileSync(path.join(M, 'CHANGELOG.md'), '# Journal\n');
  ecrire(M, 'V0.99.72');
  g(M, 'add', '-A'); g(M, 'commit', '-q', '-m', 'V0.99.72'); g(M, 'tag', '-a', 'V0.99.72', '-m', 'V0.99.72');
  g(M, 'remote', 'add', 'origin', NU); g(M, 'push', '-q', 'origin', 'main', 'refs/tags/V0.99.72');
  g(M, 'worktree', 'add', '-q', '-b', 'session', W);

  // numéro déjà pris
  let r = cpt(W);
  A(r.status === 1 && /déjà pris/.test(r.stderr), 'numéro de main repris : arrêt (' + r.stderr.trim().split('\n')[0] + ')');
  // modification oubliée hors commit
  ecrire(W, 'V0.99.73');
  r = cpt(W);
  A(r.status === 1 && /non commitées/.test(r.stderr), 'modifications hors commit : arrêt');
  g(W, 'commit', '-q', '-am', 'V0.99.73 — essai');
  // essai différent posé pour Fred par une autre session
  fs.writeFileSync(path.join(M, 'ConceptCAD.html'), "<script>const APP_VER='V0.99.80';</script>\n");
  r = cpt(W);
  A(r.status === 1 && /autre session/.test(r.stderr) && g(M, 'rev-parse', 'main') === g(M, 'rev-parse', 'V0.99.72^{commit}'), 'essai d\'une autre session dans le dépôt principal : arrêt, main intact');
  // V1.1.8 : livraison en cours (verrou commun à tous les worktrees) → le cpt n'avance pas main
  const VL = O.verrouLivraison(M);
  A(VL === O.verrouLivraison(W), 'verrou de livraison commun au dépôt principal et aux worktrees');
  fs.writeFileSync(VL, 'V0.99.72, processus 1, essai');
  fs.copyFileSync(path.join(W, 'ConceptCAD.html'), path.join(M, 'ConceptCAD.html'));
  r = cpt(W);
  A(r.status === 1 && /livraison en cours/.test(r.stderr) && g(M, 'rev-parse', 'main') === g(M, 'rev-parse', 'V0.99.72^{commit}'),
    'livraison en cours : cpt arrêté, main intact (' + r.stderr.trim().split('\n')[0].slice(0, 90) + '…)');
  // verrou de plus de 3 h (livraison tuée) : ignoré
  const vieux = (Date.now() - 4 * 3600000) / 1000;
  fs.utimesSync(VL, vieux, vieux);
  A(O.livraisonEnCours(M) === null && O.livraisonEnCours(W) === null, 'verrou de plus de 3 h ignoré');
  fs.rmSync(VL, { force: true });
  A(O.livraisonEnCours(M) === null, 'sans verrou : aucune livraison en cours');
  // essai identique à la version rangée : retiré puis avance
  fs.copyFileSync(path.join(W, 'ConceptCAD.html'), path.join(M, 'ConceptCAD.html'));
  r = cpt(W);
  A(r.status === 0, 'cpt V0.99.73 : ' + (r.stdout + r.stderr).trim().split('\n').join(' | '));
  A(g(M, 'rev-parse', 'main') === g(W, 'rev-parse', 'HEAD') && !g(M, 'status', '--porcelain'), 'main local = la version rangée, dépôt principal propre');
  A(O.appVerFichier(path.join(M, 'ConceptCAD.html')) === 'V0.99.73', 'ConceptCAD.html du dépôt principal en V0.99.73');
  A(g(NU, 'rev-parse', 'main') === g(M, 'rev-parse', 'V0.99.72^{commit}'), 'main de GitHub inchangé (rien de publié)');
  A(g(NU, 'rev-parse', 'sauvegarde') === g(M, 'rev-parse', 'main'), 'copie de sauvegarde sur GitHub = main local');
  A(g(NU, 'tag') === 'V0.99.72' && g(M, 'tag') === 'V0.99.72', 'aucun tag créé');
  A(/En attente de « livre » depuis V0\.99\.72 : V0\.99\.73/.test(r.stdout), 'versions en attente de « livre » annoncées');
  // une autre session range V0.99.74 avant celle-ci : rebase demandé
  const W2 = path.join(T, 'session2');
  g(M, 'worktree', 'add', '-q', '-b', 'session2', W2, 'V0.99.72');
  ecrire(W2, 'V0.99.74'); g(W2, 'commit', '-q', '-am', 'V0.99.74');
  r = cpt(W2);
  A(r.status === 1 && /rebase main/.test(r.stderr), 'main a avancé : rebase demandé');
} catch (err) { ko++; console.log('  ✗ ' + err.message); }
finally { fs.rmSync(T, { recursive: true, force: true }); }

console.log(ko ? 'ÉCHEC : ' + ko : '*** TOUT PASSE ***');
process.exit(ko ? 1 : 0);
