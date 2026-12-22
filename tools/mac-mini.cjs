// Fabrique l'application Mac sur le Mac mini de Fred, depuis le PC, par SSH (Fred, 22/12/2026 : « mon mac
// mini est toujours allumé, donc il devient le principal »). Le Mac de GitHub (application-mac.yml) n'est
// plus que le secours : sa file d'attente a bloqué deux livraisons le même jour (« aucun Mac libre »).
//   node tools/mac-mini.cjs <worktree de l'application>            fabrique, puis rapporte le DMG et la mise à jour
//   node tools/mac-mini.cjs <worktree de l'application> --poser    les pose dans « publication », signe, complète latest.json
// Le code fabriqué est le commit en tête du worktree de l'application (git archive : rien hors commit) ; les
// noyaux (Git LFS) sont envoyés à part. Sur le Mac tout reste dans ~/conceptcad-outils (Node, Rust, tauri-cli :
// installés le 22/12 avec l'accord de Fred) ; le dossier « target » est gardé d'une fois sur l'autre.
// Contrôles sur le Mac : deux puces dans le programme (lipo), signature (codesign), version du DMG, programme
// présent dans l'archive de mise à jour. L'application n'est pas lancée (pas d'écran par SSH), contrairement au
// passage GitHub. La clé secrète de mise à jour ne quitte pas le PC : la signature se fait ici.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const { spawn, spawnSync } = require('child_process');

const HOTE = process.env.CC_MAC_MINI || 'fred@mac-mini-de-m4';
const SSH = ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', '-o', 'ServerAliveInterval=30', HOTE];
const OUTILS = '$HOME/conceptcad-outils', FAB = OUTILS + '/fabrication', SORTIE = OUTILS + '/sortie', VERROU = OUTILS + '/verrou';
const ENV = 'export RUSTUP_HOME=' + OUTILS + '/rustup CARGO_HOME=' + OUTILS + '/cargo CARGO_HTTP_MULTIPLEXING=false'
  + ' PATH=' + OUTILS + '/node/bin:' + OUTILS + '/cargo/bin:$PATH';
const CONTENU = ['ConceptCAD.html', 'package.json', 'threejs', 'tauri', 'occt'];
const FICHIERS = ['ConceptCAD-Mac.dmg', 'ConceptCAD.app.tar.gz'];
const TAR = 'ConceptCAD-Mac-maj.tar.gz';
const CLE = path.join(os.homedir(), '.tauri', 'conceptcad-maj.key');

class Echec extends Error {}
const echec = m => { throw new Echec(m); };
const sha256 = f => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const git = (args, cwd) => {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) echec('git ' + args.join(' ') + ' : ' + (r.stderr || '').trim());
  return r.stdout.trim();
};
// Commande sur le Mac ; le texte rendu, ou l'échec avec ce que le Mac a répondu.
function mac(cmd, { delai = 60000, voir = false } = {}) {
  const r = spawnSync('ssh', SSH.concat(['bash -lc ' + JSON.stringify('set -e; ' + cmd)]),
    { encoding: 'utf8', timeout: delai, maxBuffer: 1 << 26, stdio: voir ? ['ignore', 'inherit', 'inherit'] : 'pipe' });
  if (r.error) echec('Mac mini injoignable (' + HOTE + ') : ' + r.error.message);
  if (r.status !== 0) echec('sur le Mac mini : ' + cmd.slice(0, 90) + '… — ' + ((r.stderr || '') + (r.stdout || '')).trim().slice(-600));
  return voir ? '' : (r.stdout || '').trim();
}
// Un flux du PC vers une commande du Mac (archive du code, fichier d'un noyau), sans passer par un fichier.
function versMac(source, cmd, delai) {
  return new Promise((ok, ko) => {
    const s = spawn('ssh', SSH.concat([cmd]), { stdio: ['pipe', 'ignore', 'pipe'] });
    let err = ''; s.stderr.on('data', d => { err += d; });
    const t = setTimeout(() => { s.kill(); ko(new Echec('envoi au Mac mini trop long')); }, delai);
    s.on('error', e => { clearTimeout(t); ko(new Echec('Mac mini injoignable : ' + e.message)); });
    s.on('close', c => { clearTimeout(t); c === 0 ? ok() : ko(new Echec('envoi au Mac mini refusé (ssh ' + c + ') : ' + err.trim().slice(-300))); });
    s.stdin.on('error', () => {});
    source.on('error', e => ko(new Echec('lecture impossible : ' + e.message)));
    source.pipe(s.stdin);
  });
}
function duMac(distant, local, delai) {
  return new Promise((ok, ko) => {
    const s = spawn('ssh', SSH.concat(['cat ' + distant]), { stdio: ['ignore', 'pipe', 'pipe'] });
    const f = fs.createWriteStream(local);
    let err = ''; s.stderr.on('data', d => { err += d; });
    const t = setTimeout(() => { s.kill(); ko(new Echec('retour du Mac mini trop long')); }, delai);
    s.stdout.pipe(f);
    let code = null, ecrit = false;
    const fin = () => { if (code === null || !ecrit) return; clearTimeout(t); code === 0 ? ok() : ko(new Echec('retour refusé (ssh ' + code + ') : ' + err.trim().slice(-300))); };
    s.on('error', e => { clearTimeout(t); ko(new Echec('Mac mini injoignable : ' + e.message)); });
    f.on('error', e => { clearTimeout(t); s.kill(); ko(new Echec('écriture impossible : ' + e.message)); });
    s.on('close', c => { code = c === null ? -1 : c; fin(); });
    f.on('close', () => { ecrit = true; fin(); });
  });
}

const dossierRecu = (appli, sha) => path.join(appli, 'tauri', 'src-tauri', 'target', 'release', 'bundle', 'mac-mini', sha);
// Fabrication déjà rapportée pour ce commit ? (les deux fichiers et leur empreinte, écrits en dernier)
function pret(appli, sha) {
  const d = dossierRecu(appli, sha), m = path.join(d, 'pret.json');
  if (!fs.existsSync(m)) return null;
  try {
    const j = JSON.parse(fs.readFileSync(m, 'utf8'));
    return FICHIERS.every(n => fs.existsSync(path.join(d, n)) && sha256(path.join(d, n)) === j.sha256[n]) ? d : null;
  } catch (e) { return null; }
}

async function fabriquer(appli) {
  const sha = git(['rev-parse', 'HEAD'], appli);
  const version = JSON.parse(git(['show', 'HEAD:package.json'], appli)).version;
  if (pret(appli, sha)) { console.log('✓ Mac mini : V' + version + ' déjà fabriquée pour ' + sha.slice(0, 9)); return dossierRecu(appli, sha); }
  const t0 = Date.now(), min = () => ((Date.now() - t0) / 60000).toFixed(1) + ' min';
  // noyaux : vrais fichiers du worktree (dans git archive ce ne sont que des pointeurs LFS)
  const noyaux = git(['lfs', 'ls-files', '-n'], appli).split(/\r?\n/).filter(n => n.startsWith('occt/'));
  for (const n of noyaux) if (!(fs.statSync(path.join(appli, n)).size > 1e6)) echec('noyau absent du worktree de l\'application (pointeur LFS) : ' + n);

  mac('test -x ' + OUTILS + '/cargo/bin/cargo && test -x ' + OUTILS + '/node/bin/node', { delai: 20000 });
  // une seule fabrication à la fois sur le Mac ; un verrou de plus de 40 min est celui d'une fabrication morte
  mac('find ' + VERROU + ' -maxdepth 0 -mmin +40 -exec rmdir {} \\; 2>/dev/null || true; mkdir ' + VERROU
    + ' 2>/dev/null || { echo "fabrication déjà en cours sur le Mac mini" >&2; exit 1; }', { delai: 20000 });
  try {
    // dossier remis à neuf, « target » gardé (compilation reprise là où elle en était)
    mac('mkdir -p ' + FAB + '/tauri/src-tauri/target; rm -rf ' + OUTILS + '/cible; mv ' + FAB + '/tauri/src-tauri/target ' + OUTILS + '/cible; rm -rf ' + FAB + ' ' + SORTIE + '; mkdir -p ' + FAB + ' ' + SORTIE);
    const envoyer = async () => {
      const arch = spawn('git', ['-c', 'core.autocrlf=false', '-c', 'core.eol=lf', 'archive', sha].concat(CONTENU), { cwd: appli, stdio: ['ignore', 'pipe', 'inherit'] });
      const finGit = new Promise(r => { arch.on('close', r); arch.on('error', () => r(-1)); });
      await versMac(arch.stdout, 'tar xf - -C ' + FAB, 10 * 60000);
      const c = await finGit;
      if (c !== 0) echec('git archive en échec (' + c + ') : code envoyé incomplet');
    };
    try { await envoyer(); }
    catch (e) {
      if (!(e instanceof Echec)) throw e;
      console.log('Mac mini : ' + e.message + ' — second essai');
      mac('rm -rf ' + FAB + ' && mkdir -p ' + FAB);
      await envoyer();
    }
    for (const n of noyaux) await versMac(fs.createReadStream(path.join(appli, n)), 'cat > ' + FAB + '/' + n, 10 * 60000);
    const somme = mac('cd ' + FAB + ' && shasum -a 256 ' + noyaux.join(' '));
    for (const n of noyaux) if (!somme.includes(sha256(path.join(appli, n)))) echec('noyau abîmé pendant l\'envoi : ' + n);
    mac('mv ' + OUTILS + '/cible ' + FAB + '/tauri/src-tauri/target');
    console.log('Mac mini : code ' + sha.slice(0, 9) + ' (V' + version + ') envoyé en ' + min() + ', compilation…');

    mac(ENV + '; cd ' + FAB + ' && node tauri/preparer.cjs && cd tauri/src-tauri && rm -rf target/universal-apple-darwin/release/bundle'
      + ' && cargo tauri build --config tauri.mac.json --target universal-apple-darwin > ' + OUTILS + '/fabrication.log 2>&1'
      + ' || { tail -30 ' + OUTILS + '/fabrication.log >&2; exit 1; }', { delai: 30 * 60000 });
    // mêmes étapes et contrôles que application-mac.yml, sauf le lancement de l'application
    const dmg = mac('cd ' + FAB + '/tauri/src-tauri/target/universal-apple-darwin/release/bundle/dmg && ls *.dmg');
    if (dmg.split(/\n/).length !== 1 || !dmg.includes('_' + version + '_')) echec('DMG inattendu pour la version ' + version + ' : ' + dmg);
    mac('cd ' + SORTIE + ' && cp ' + FAB + '/tauri/src-tauri/target/universal-apple-darwin/release/bundle/dmg/' + dmg + ' ConceptCAD-Mac.dmg'
      + ' && (hdiutil detach /tmp/cc-maj-mini >/dev/null 2>&1 || true) && hdiutil attach ConceptCAD-Mac.dmg -mountpoint /tmp/cc-maj-mini -nobrowse >/dev/null'
      + ' && COPYFILE_DISABLE=1 tar czf ConceptCAD.app.tar.gz -C /tmp/cc-maj-mini ConceptCAD.app'
      + ' && lipo -archs /tmp/cc-maj-mini/ConceptCAD.app/Contents/MacOS/ConceptCAD > archs.txt'
      + ' && codesign --verify --deep /tmp/cc-maj-mini/ConceptCAD.app'
      + ' && /usr/libexec/PlistBuddy -c "Print :CFBundleShortVersionString" /tmp/cc-maj-mini/ConceptCAD.app/Contents/Info.plist > version.txt'
      + ' && hdiutil detach /tmp/cc-maj-mini >/dev/null'
      + ' && tar tzf ConceptCAD.app.tar.gz | grep -qx ConceptCAD.app/Contents/MacOS/ConceptCAD', { delai: 10 * 60000 });
    const archs = mac('cat ' + SORTIE + '/archs.txt'), vApp = mac('cat ' + SORTIE + '/version.txt');
    if (!/x86_64/.test(archs) || !/arm64/.test(archs)) echec('le programme n\'a pas les deux puces (Apple et Intel) : ' + archs);
    if (vApp !== version) echec('l\'application fabriquée annonce ' + vApp + ', et non ' + version);

    const d = dossierRecu(appli, sha);
    fs.rmSync(path.dirname(d), { recursive: true, force: true });
    fs.mkdirSync(d, { recursive: true });
    const sommes = mac('cd ' + SORTIE + ' && shasum -a 256 ' + FICHIERS.join(' ')), j = { version, sha, sha256: {} };
    for (const n of FICHIERS) {
      await duMac(SORTIE + '/' + n, path.join(d, n), 15 * 60000);
      j.sha256[n] = sha256(path.join(d, n));
      if (!sommes.includes(j.sha256[n] + '  ' + n)) echec('fichier abîmé au retour du Mac mini : ' + n);
    }
    fs.writeFileSync(path.join(d, 'pret.json'), JSON.stringify(j, null, 2));
    console.log('✓ Mac mini : application V' + version + ' fabriquée et rapportée en ' + min() + ' (' + archs + ') : ' + d);
    return d;
  } finally {
    try { mac('rmdir ' + VERROU + ' 2>/dev/null || true', { delai: 20000 }); } catch (e) {}
  }
}

// Pose la fabrication du Mac mini dans « publication », comme tauri/mac/publier-maj.cjs le fait pour celle de GitHub.
function poser(appli) {
  const sha = git(['rev-parse', 'HEAD'], appli), d = pret(appli, sha);
  if (!d) echec('aucune fabrication du Mac mini pour ' + sha.slice(0, 9));
  const version = JSON.parse(fs.readFileSync(path.join(appli, 'package.json'), 'utf8')).version;
  if (JSON.parse(fs.readFileSync(path.join(d, 'pret.json'), 'utf8')).version !== version) echec('fabrication du Mac mini d\'une autre version que ' + version);
  if (!fs.existsSync(CLE)) echec('clé secrète absente : ' + CLE);
  const sortie = path.join(appli, 'tauri', 'src-tauri', 'target', 'release', 'bundle', 'publication');
  fs.mkdirSync(sortie, { recursive: true });
  fs.copyFileSync(path.join(d, 'ConceptCAD-Mac.dmg'), path.join(sortie, 'ConceptCAD-Mac.dmg'));
  const tar = path.join(sortie, TAR);
  fs.copyFileSync(path.join(d, 'ConceptCAD.app.tar.gz'), tar);
  fs.rmSync(tar + '.sig', { force: true });
  const r = spawnSync('cargo', ['tauri', 'signer', 'sign', '-f', CLE, '-p', '""', tar], { cwd: path.join(appli, 'tauri', 'src-tauri'), stdio: ['ignore', 'ignore', 'inherit'], shell: true });
  if (r.status !== 0 || !fs.existsSync(tar + '.sig')) echec('signature de la mise à jour impossible');
  const signature = fs.readFileSync(tar + '.sig', 'utf8');
  const annonce = path.join(sortie, 'latest.json');
  if (fs.existsSync(annonce)) {
    const a = JSON.parse(fs.readFileSync(annonce, 'utf8'));
    if (a.version !== version) echec('latest.json annonce ' + a.version + ', et non ' + version);
    for (const p of ['darwin-aarch64', 'darwin-x86_64'])
      a.platforms[p] = { signature, url: 'https://github.com/BobFredGard/ConceptCAD/releases/download/V' + version + '/' + TAR };
    fs.writeFileSync(annonce, JSON.stringify(a, null, 2));
  }
  console.log('✓ Mac prêt pour V' + version + ' (fabriqué sur le Mac mini) : ' + sortie);
}

module.exports = { fabriquer, poser, pret, dossierRecu, Echec, HOTE };

if (require.main === module) {
  const a = process.argv.slice(2), appli = a.find(x => !x.startsWith('--'));
  if (!appli || !fs.existsSync(path.join(appli, 'tauri'))) { console.error('usage : node tools/mac-mini.cjs <worktree de l\'application> [--poser]'); process.exit(2); }
  (async () => { a.includes('--poser') ? poser(path.resolve(appli)) : await fabriquer(path.resolve(appli)); })()
    .catch(e => { console.error('✗ Mac mini : ' + (e instanceof Echec ? e.message : e.stack)); process.exit(1); });
}
