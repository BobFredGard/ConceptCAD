// Essais dans un vrai navigateur, pour la livraison (V1.35.0, passe de vérification du 21/12/2026).
// `npm run test:browser` ne tournait jamais tout seul : ni au cpt (trop long), ni au « livre ». Un essai y échouait
// une fois sur deux sans que personne le voie (deux réglages d'une répétition d'esquisse faits à moins de 0,3 s
// d'écart partaient ensemble au premier Ctrl+Z).
//   node tools/essais-navigateur.cjs             tous les essais, 4 pages à la fois, puis les rouges rejoués seuls
//   node tools/essais-navigateur.cjs --pages 1   un à la fois (comme npm run test:browser)
//   node tools/essais-navigateur.cjs -- <args>   arguments en plus pour Playwright (un fichier d'essai, -g …)
// - port libre choisi ici : jamais le serveur d'une autre copie du dépôt (reuseExistingServer du réglage) ;
// - profils de Chromium dans un dossier à part, retiré à la fin (ils remplissaient le Temp de C:) ;
// - un essai rouge parmi plusieurs pages peut n'être qu'un essai gêné par ses voisins : il est rejoué seul,
//   et le code de sortie n'est en échec que s'il reste rouge.
// - livraison reprise après un échec (TEST_REPRISE, tests/reprise.cjs) : seuls les essais restés rouges et les fichiers
//   d'essai modifiés sont rejoués, si rien d'autre n'a changé.
// Mesuré le 21/12/2026 (106 essais, PC fixe) : 17 min 30 à 4 pages, dont 3 essais rejoués seuls, contre 29 min 30 un à la fois.
'use strict';
const { spawnSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path'), net = require('net');
const RACINE = path.resolve(__dirname, '..');
const PAGES_DEFAUT = 4;

function commande(pages, plus) {
  return ['playwright', 'test', '-c', 'tests/browser/playwright.config.cjs', '--workers', String(pages)].concat(plus || []);
}
function portLibre() {
  return new Promise((ok, ko) => {
    const s = net.createServer(); s.unref(); s.on('error', ko);
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); });
  });
}
const DERNIER = path.join(RACINE, 'test-results', '.last-run.json'); // écrit par Playwright à la fin de chaque passage
const rougesDuDernier = () => { try { const d = JSON.parse(fs.readFileSync(DERNIER, 'utf8')); return d.status === 'failed' ? d.failedTests || [] : []; } catch (e) { return []; } };
async function main(argv) {
  const i = argv.indexOf('--pages'), sep = argv.indexOf('--');
  const pages = Math.max(1, Math.min(8, Math.floor(+(i >= 0 ? argv[i + 1] : PAGES_DEFAUT)) || PAGES_DEFAUT));
  const plus = sep >= 0 ? argv.slice(sep + 1) : [];
  const R = plus.length ? null : require('../tests/reprise.cjs').ouvrir();
  const suite = R && require('../tests/reprise.cjs').navAJouer(R.nav, R.specs);
  if (suite && !suite.rouges.length && !suite.fichiers.length) { console.log('[essais navigateur] déjà verts sur ce même code : rien à rejouer'); return 0; }
  const port = await portLibre(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'conceptcad-navigateur-'));
  const env = { ...process.env, MF_PORT: String(port), TEMP: tmp, TMP: tmp };
  const jouer = (n, p) => spawnSync('npx', commande(n, p), { cwd: RACINE, stdio: 'inherit', env, shell: true }).status;
  let code = 1;
  try {
    const passe = (n, p) => {
      fs.rmSync(DERNIER, { force: true }); // la liste d'un passage plus ancien ne doit pas servir
      let c = jouer(n, p);
      if (c !== 0 && n > 1 && rougesDuDernier().length) {
        console.log('\n[essais navigateur] des essais sont rouges : ils sont rejoués seuls, un à la fois');
        c = jouer(1, ['--last-failed']);
      }
      return c;
    };
    if (suite) {
      console.log('[essais navigateur] reprise : ' + suite.rouges.length + ' essai(s) resté(s) rouge(s), ' + suite.fichiers.length + ' fichier(s) d\'essai modifié(s)');
      code = 0;
      let specs = R.nav.specs;
      if (suite.rouges.length) {
        fs.mkdirSync(path.dirname(DERNIER), { recursive: true });
        fs.writeFileSync(DERNIER, JSON.stringify({ status: 'failed', failedTests: suite.rouges }));
        code = jouer(1, ['--last-failed', '--pass-with-no-tests']); // essai renommé ou retiré : son fichier est rejoué ci-dessous
      }
      if (code === 0 && suite.fichiers.length) { specs = R.specs; code = passe(pages, suite.fichiers); }
      const rouges = code === 0 ? [] : rougesDuDernier();
      if (code === 0) R.noterNav({ vert: true, specs: R.specs });
      else if (rouges.length) R.noterNav({ vert: false, specs, rouges });
    } else {
      code = passe(pages, plus);
      const rouges = code === 0 ? [] : rougesDuDernier();
      if (R && (code === 0 || rouges.length)) R.noterNav({ vert: code === 0, specs: R.specs, rouges });
    }
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {} }
  console.log(code === 0 ? '\n[essais navigateur] tout est vert' : '\n[essais navigateur] ÉCHEC : des essais restent rouges (liste ci-dessus)');
  return code === 0 ? 0 : 1;
}
if (require.main === module) main(process.argv.slice(2)).then(c => process.exit(c), e => { console.error(e); process.exit(1); });
module.exports = { commande, portLibre, PAGES_DEFAUT };
