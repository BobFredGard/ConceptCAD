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
async function main(argv) {
  const i = argv.indexOf('--pages'), sep = argv.indexOf('--');
  const pages = Math.max(1, Math.min(8, Math.floor(+(i >= 0 ? argv[i + 1] : PAGES_DEFAUT)) || PAGES_DEFAUT));
  const plus = sep >= 0 ? argv.slice(sep + 1) : [];
  const port = await portLibre(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'conceptcad-navigateur-'));
  const env = { ...process.env, MF_PORT: String(port), TEMP: tmp, TMP: tmp };
  const jouer = (n, p) => spawnSync('npx', commande(n, p), { cwd: RACINE, stdio: 'inherit', env, shell: true }).status;
  let code = 1;
  try {
    code = jouer(pages, plus);
    if (code !== 0 && pages > 1) {
      console.log('\n[essais navigateur] des essais sont rouges : ils sont rejoués seuls, un à la fois');
      code = jouer(1, ['--last-failed']);
    }
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) {} }
  console.log(code === 0 ? '\n[essais navigateur] tout est vert' : '\n[essais navigateur] ÉCHEC : des essais restent rouges (liste ci-dessus)');
  return code === 0 ? 0 : 1;
}
if (require.main === module) main(process.argv.slice(2)).then(c => process.exit(c), e => { console.error(e); process.exit(1); });
module.exports = { commande, portLibre, PAGES_DEFAUT };
