// Ménage des Releases GitHub : ne garder que les plus récentes (règle de Fred du 21/12/2026 :
// « oui supprime les installateurs. On peut garder les 5 derniers à chaque fois ! »).
// Les tags ne sont JAMAIS supprimés : seule la page de la Release et ses installateurs partent.
// La mise à jour automatique des applications ne lit que releases/latest.
//   node tools/releases-menage.cjs            supprime au-delà des 5 plus récentes
//   node tools/releases-menage.cjs --essai    liste seulement ce qui serait supprimé
//   --garder <n>                              nombre de Releases gardées (5 par défaut)
// Appelé par tools/livrer.cjs (étape « menage ») à chaque « livre ».
'use strict';
const { execFileSync } = require('child_process');

const DEPOT = 'BobFredGard/ConceptCAD';
const GARDER = 5;

// Releases à supprimer : tout ce qui dépasse les `garder` plus récentes (date de publication).
// La Release marquée « latest » et `courante` (la version qu'on vient de livrer) ne partent jamais.
function aSupprimer(liste, garder = GARDER, courante = null) {
  const triee = liste.slice().sort((a, b) => String(b.publishedAt).localeCompare(String(a.publishedAt)));
  return triee.slice(Math.max(1, garder))
    .filter(r => !r.isLatest && r.tagName !== courante)
    .map(r => r.tagName);
}

function menage({ garder = GARDER, courante = null, essai = false, cwd } = {}) {
  const gh = args => execFileSync('gh', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const liste = JSON.parse(gh(['release', 'list', '--repo', DEPOT, '--limit', '1000', '--json', 'tagName,isLatest,publishedAt']));
  const parties = aSupprimer(liste, garder, courante);
  const ratees = [];
  for (const t of parties) {
    if (essai) continue;
    try { gh(['release', 'delete', t, '--repo', DEPOT, '--yes']); } catch { ratees.push(t); }  // sans --cleanup-tag : le tag reste
  }
  return { total: liste.length, parties, ratees };
}

module.exports = { aSupprimer, menage, GARDER };

if (require.main === module) {
  const argv = process.argv.slice(2);
  const i = argv.indexOf('--garder');
  const garder = i >= 0 ? Math.max(1, parseInt(argv[i + 1], 10) || GARDER) : GARDER;
  const essai = argv.includes('--essai');
  const r = menage({ garder, essai });
  console.log((essai ? '(essai) ' : '') + r.total + ' Releases, ' + garder + ' gardées ; ' +
    (essai ? 'à supprimer' : 'supprimées') + ' : ' + (r.parties.length ? r.parties.join(', ') : 'aucune') +
    (r.ratees.length ? '\n✗ non supprimées : ' + r.ratees.join(', ') : ''));
  if (r.ratees.length) process.exitCode = 1;
}
