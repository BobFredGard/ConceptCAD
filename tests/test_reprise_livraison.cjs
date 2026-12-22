// Livraison reprise après un essai rouge (Fred, 22/12/2026) : seuls les essais rouges ou modifiés sont relancés, et tout
// l'est dès que l'application change (tests/reprise.cjs, tests/run.cjs, tests/pool.cjs, tools/essais-navigateur.cjs).
// Essai réel sur un dépôt JETABLE : les vrais lanceurs, trois petites suites et un faux Playwright.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const O = require('../tools/livraison-outils.cjs'), RACINE = path.join(__dirname, '..');
let ko = 0;
const A = (c, m) => { if (!c) { ko++; console.log('  ✗ ' + m); } else console.log('  ✓ ' + m); };
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'cc-reprise-'));
const D = path.join(T, 'depot'), memo = path.join(T, 'memo.json'), journal = path.join(T, 'journal.txt'), faux = path.join(T, 'faux');
const g = (...a) => { const r = spawnSync('git', O.ID.concat(a), { cwd: D, encoding: 'utf8' }); if (r.status) throw new Error('git ' + a.join(' ') + ' : ' + r.stderr); return r.stdout.trim(); };
const ecrire = (f, t) => { fs.mkdirSync(path.dirname(path.join(D, f)), { recursive: true }); fs.writeFileSync(path.join(D, f), t); };
const ranger = () => { g('add', '-A'); g('commit', '-q', '-m', 'x'); };
const suite = (n, code, plus) => ecrire('tests/' + n + '.cjs', "require('fs').appendFileSync(" + JSON.stringify(journal) + ",'" + n + " ');" + (plus || '') + 'process.exit(' + code + ');\n');
const env = { ...process.env, TEST_REPRISE: memo, TEST_CARTE: '0', TEST_AFFINITE: '0', NODE_OPTIONS: '', PATH: faux + path.delimiter + process.env.PATH };
delete env.Path; env.PATH = faux + path.delimiter + (process.env.PATH || process.env.Path);
const jouer = (script, e) => {
  fs.writeFileSync(journal, '');
  const r = spawnSync(process.execPath, [script].concat(/run\.cjs/.test(script) ? ['-j', '2'] : []), { cwd: D, encoding: 'utf8', env: e || env });
  return { code: r.status, vus: fs.readFileSync(journal, 'utf8').trim().split(/\s+/).filter(Boolean).sort().join(' '), texte: r.stdout + r.stderr };
};
const node = e => jouer('tests/run.cjs', e), nav = () => jouer('tools/essais-navigateur.cjs');
try {
  fs.mkdirSync(D); g('init', '-q', '-b', 'main'); g('config', 'core.autocrlf', 'false');
  for (const f of ['tests/reprise.cjs', 'tests/pool.cjs', 'tests/coeurs.cjs', 'tools/essais-navigateur.cjs']) ecrire(f, fs.readFileSync(path.join(RACINE, f)));
  const R = fs.readFileSync(path.join(RACINE, 'tests', 'run.cjs'), 'utf8');
  ecrire('tests/run.cjs', R.replace(/const SUITES = \[[\s\S]*?\r?\n\];/, "const SUITES = ['test_a','test_b','test_c'];"));
  ecrire('.gitignore', 'tests/.durees.json\ntests/.coeurs.json\ntest-results/\n');
  ecrire('ConceptCAD.html', 'v1'); ecrire('tests/browser/un.spec.cjs', '1'); ecrire('tests/browser/deux.spec.cjs', '1');
  suite('test_a', 0); suite('test_b', 1); suite('test_c', 0, "/* s'appuie sur test_a */"); ranger();

  console.log('=== Suites Node ===');
  let r = node();
  A(r.code === 1 && r.vus === 'test_a test_b test_c', 'première fois : tout est lancé, test_b rouge (' + r.vus + ')');
  r = node();
  A(r.code === 1 && r.vus === 'test_b', 'relancée telle quelle : seulement la suite rouge (' + r.vus + ')');
  suite('test_b', 0); ranger(); r = node();
  A(r.code === 0 && r.vus === 'test_b', 'test corrigé : lui seul (' + r.vus + ')');
  r = node();
  A(r.code === 0 && r.vus === '' && /3\/3 OK/.test(r.texte), 'tout vert : rien à relancer, code 0');
  suite('test_a', 0, '/* retouché */'); ranger(); r = node();
  A(r.code === 0 && r.vus === 'test_a test_c', 'suite modifiée : elle et celle qui la nomme (' + r.vus + ')');
  ecrire('ConceptCAD.html', 'v2'); ranger(); r = node();
  A(r.code === 0 && r.vus === 'test_a test_b test_c', 'application changée : tout est relancé');
  r = node({ ...env, TEST_REPRISE: '' });
  A(r.code === 0 && r.vus === 'test_a test_b test_c', 'hors livraison (npm test) : toujours tout');
  const m = JSON.parse(fs.readFileSync(memo, 'utf8')); m.date -= 25 * 3600000; fs.writeFileSync(memo, JSON.stringify(m)); r = node();
  A(r.vus === 'test_a test_b test_c', 'au-delà de 24 h : tout est relancé');

  console.log('=== Essais navigateur (faux Playwright) ===');
  // le faux Playwright note ses arguments ; ROUGES : essais rouges à écrire, passage après passage (« - » : vert, « ! » : panne)
  fs.mkdirSync(faux); const plan = path.join(T, 'plan.json');
  fs.writeFileSync(path.join(faux, 'faux.cjs'), "const fs=require('fs'),a=process.argv.slice(2);const P=" + JSON.stringify(plan) + ",p=JSON.parse(fs.readFileSync(P)),x=p.shift()||'-';fs.writeFileSync(P,JSON.stringify(p));"
    + "const L='test-results/.last-run.json';let d='';if(a.includes('--last-failed'))d='rouges('+JSON.parse(fs.readFileSync(L)).failedTests+')';const s=a.filter(f=>/spec/.test(f)).join('+');"
    + "fs.appendFileSync(" + JSON.stringify(journal) + ",(d||s||'tous')+' ');if(x==='!')process.exit(1);fs.mkdirSync('test-results',{recursive:true});"
    + "fs.writeFileSync(L,JSON.stringify({status:x==='-'?'passed':'failed',failedTests:x==='-'?[]:x.split(',')}));process.exit(x==='-'?0:1);");
  fs.writeFileSync(path.join(faux, 'npx.cmd'), '@"' + process.execPath + '" "' + path.join(faux, 'faux.cjs') + '" %*\r\n');
  fs.writeFileSync(path.join(faux, 'npx'), '#!/bin/sh\nexec "' + process.execPath + '" "' + path.join(faux, 'faux.cjs') + '" "$@"\n', { mode: 0o755 });
  const essai = (...l) => { fs.writeFileSync(plan, JSON.stringify(l)); const q = nav(); return { code: q.code, vus: q.vus }; };
  r = essai('!');
  A(r.code === 1 && r.vus === 'tous', 'panne avant le moindre essai : échec (' + r.vus + ')');
  r = essai('x1,x2', 'x2');
  A(r.code === 1 && r.vus === 'rouges(x1,x2) tous', 'puis tout est rejoué ; rouges rejoués seuls, x2 reste rouge (' + r.vus + ')');
  r = essai('x2');
  A(r.code === 1 && r.vus === 'rouges(x2)', 'relancé : seulement x2 (' + r.vus + ')');
  ecrire('tests/browser/un.spec.cjs', '2'); ranger();
  r = essai('x2');
  A(r.code === 1 && r.vus === 'rouges(x2)', 'x2 encore rouge : arrêt là (' + r.vus + ')');
  r = essai('-', '-');
  A(r.code === 0 && r.vus === 'rouges(x2) un.spec.cjs', 'x2 vert, puis le fichier modifié en entier (' + r.vus + ')');
  r = essai();
  A(r.code === 0 && r.vus === '', 'tout vert : rien à rejouer');
  ecrire('ConceptCAD.html', 'v3'); ranger(); r = essai('-');
  A(r.code === 0 && r.vus === 'tous', 'application changée : tout est rejoué');

  console.log('=== tools/livrer.cjs ===');
  const L = fs.readFileSync(path.join(RACINE, 'tools', 'livrer.cjs'), 'utf8');
  A((L.match(/inherit: true, env \}/g) || []).length === 2 && /TEST_REPRISE: memo/.test(L), 'les deux étapes d\'essais reçoivent le fichier de reprise');
  A(/argv\.includes\('--tout'\)\) fs\.rmSync\(memo/.test(L), '--tout : tous les essais refaits');
} catch (err) { ko++; console.log('  ✗ ' + (err.stack || err)); }
finally { fs.rmSync(T, { recursive: true, force: true, maxRetries: 5 }); }
console.log(ko ? 'ÉCHEC : ' + ko : '*** TOUT PASSE ***');
process.exit(ko ? 1 : 0);
