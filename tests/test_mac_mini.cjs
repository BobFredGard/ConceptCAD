// Application Mac fabriquée sur le Mac mini de Fred (22/12/2026 : « mon mac mini est toujours allumé, donc il devient
// le principal ») : tools/mac-mini.cjs, branché dans tools/livrer.cjs, GitHub en secours. Sans Mac ni réseau : on
// contrôle ce qui décide qu'une fabrication rapportée est bonne, et l'ordre des essais dans la livraison.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), crypto = require('crypto');
const MINI = require('../tools/mac-mini.cjs');
let ko = 0;
const A = (c, m) => { if (!c) { ko++; console.log('  ✗ ' + m); } else console.log('  ✓ ' + m); };
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-mac-mini-'));
try {
  const sha = 'a'.repeat(40), d = MINI.dossierRecu(T, sha), h = b => crypto.createHash('sha256').update(b).digest('hex');
  A(d.startsWith(path.join(T, 'tauri', 'src-tauri', 'target')) && d.endsWith(sha), 'fabrication rangée par commit, sous target (hors Git)');
  A(MINI.pret(T, sha) === null, 'rien de rapporté : pas prêt');
  fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'ConceptCAD-Mac.dmg'), 'dmg');
  fs.writeFileSync(path.join(d, 'ConceptCAD.app.tar.gz'), 'tar');
  A(MINI.pret(T, sha) === null, 'fichiers sans leur fiche (retour interrompu) : pas prêt');
  fs.writeFileSync(path.join(d, 'pret.json'), JSON.stringify({ version: '1.0.0', sha, sha256: { 'ConceptCAD-Mac.dmg': h('dmg'), 'ConceptCAD.app.tar.gz': h('tar') } }));
  A(MINI.pret(T, sha) === d, 'les deux fichiers et leurs empreintes : prêt');
  A(MINI.pret(T, 'b'.repeat(40)) === null, 'autre commit : pas prêt');
  fs.writeFileSync(path.join(d, 'ConceptCAD.app.tar.gz'), 'abîmé');
  A(MINI.pret(T, sha) === null, 'fichier changé depuis : pas prêt');
  fs.writeFileSync(path.join(d, 'pret.json'), '{');
  A(MINI.pret(T, sha) === null, 'fiche illisible : pas prêt');
  let refus = false; try { MINI.poser(T); } catch (e) { refus = e instanceof MINI.Echec || /git/.test(e.message); }
  A(refus, 'rien à poser sans fabrication : refus');

  const L = fs.readFileSync(path.join(__dirname, '..', 'tools', 'livrer.cjs'), 'utf8'), M = fs.readFileSync(path.join(__dirname, '..', 'tools', 'mac-mini.cjs'), 'utf8');
  const mac = L.slice(L.indexOf('  async mac() {'), L.indexOf('  async release() {'));
  A(mac.indexOf('MINI.fabriquer') > 0 && mac.indexOf('MINI.fabriquer') < mac.indexOf('githubMacLancer'), 'livraison : le Mac mini d\'abord, GitHub ensuite');
  A(/if \(MINI\.pret\(W, sha\)\) \{ MINI\.poser\(W\); return; \}/.test(mac) && /publier-maj\.cjs/.test(mac), 'livraison : chaque voie pose ses fichiers');
  A(/e instanceof MINI\.Echec\)\) throw e/.test(mac), 'livraison : un échec du Mac mini mène au secours, une erreur de programme arrête');
  const lancer = L.slice(L.indexOf("  async 'mac-lancer'() {"), L.indexOf('  async windows() {'));
  A(/detached: true/.test(lancer) && lancer.indexOf('mac-mini.cjs') < lancer.indexOf('githubMacLancer'), 'livraison : fabrication lancée à part sur le Mac mini, GitHub s\'il ne répond pas');
  A(/conceptcad-maj\.key/.test(M) && !/scp|cat [^']*conceptcad-maj/.test(M), 'la clé secrète de mise à jour n\'est jamais envoyée au Mac');
  A(/git', \['-c', 'core\.autocrlf=false', '-c', 'core\.eol=lf', 'archive', sha\]/.test(M), 'code envoyé : le commit, rien hors commit');
  A(/lipo -archs/.test(M) && /codesign --verify/.test(M) && /x86_64/.test(M) && /arm64/.test(M), 'contrôles sur le Mac : deux puces, signature');
} catch (err) { ko++; console.log('  ✗ ' + (err.stack || err)); }
finally { fs.rmSync(T, { recursive: true, force: true, maxRetries: 5 }); }
console.log(ko ? 'ÉCHEC : ' + ko : '*** TOUT PASSE ***');
process.exit(ko ? 1 : 0);
