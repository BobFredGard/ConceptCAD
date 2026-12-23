[ConceptCAD](../../README.md) › [Manuel](README.md) › Développement

# Développement

## Lancer depuis les sources

Il faut Node.js et Git LFS : le dépôt stocke les gros binaires (`occt/v3/*.wasm`, `occt/mt/*.wasm`, `Exemples/*.conceptcad`, `Exemples/*.miniFusion`, `Exemples/*.step`, `Exemples/*.stp`) via **Git LFS**. Après un clone : `git lfs install` puis `git lfs pull --exclude ""`. Sans `--exclude ""`, les deux noyaux (`occt/`, 2 × 43 Mo) et les exemples (`Exemples/`, 12 Mo) restent de simples pointeurs : le fichier `.lfsconfig` les écarte par défaut, parce que les copies automatiques du dépôt public vidaient le quota de téléchargement Git LFS (V1.6.7). Sur un poste de développement, `git config lfs.fetchexclude ""` (une fois, dans le dépôt) lève cette exclusion pour de bon.

```bat
Server.bat
```

`Server.bat` sert le dossier sur `http://localhost:3000` (et sur le réseau local, pour essayer depuis un téléphone : `http://<adresse du PC>:3000/ConceptCAD.html`). Il envoie les en-têtes qui permettent le noyau multicœur. N'importe quel serveur statique convient aussi, avec un seul cœur sans ces en-têtes :

```bash
npx serve . -l 3000
```

## Organisation du dépôt

| Chemin | Rôle |
|---|---|
| `src/*.js` | **Les sources** : 307 fichiers concaténés dans l'ordre alphabétique (noyau, esquisse, fonctions 3D, assemblage, FAO découpée par domaine, mise en plan, rendu, interface téléphone `99-mobile*.js`). C'est ici qu'on travaille. |
| `ConceptCAD.html` | **Livrable généré** par `node build.js`. On n'édite jamais son script à la main. |
| `PostPro/` | Une fiche par machine (`siemens-630.js`, `siemens-1520.js`, `fagor-8065.js`). Nouvelle machine = copier une fiche, la modifier, `npm run build`. |
| `tests/` | 549 suites Node lancées en parallèle (`npm run ci:full`), 369 rapides (`npm run ci`), non-régression des parcours FAO (`npm run parcours`), banc de sûreté (`npm run surete` : contrôle de la pièce, collisions, rapides dans la matière et programme final de chaque opération des exemples ; `-- --dossier <chemin>` pour d'autres pièces), tests de référence (`tests/oracle/`, [docs/oracle.md](../oracle.md)). |
| `tests/browser/` | Playwright dans un vrai Chromium : parcours critiques et Rendu (`npm run test:browser`, seul projet lancé par la CI GitHub, déclenchée à la main) et carte graphique réelle (`npm run test:gpu`, en local). |
| `tools/` | Lint du script concaténé (`npm run lint`), serveur MCP, **captures du README** (`npm run captures`), **fichier autonome** (`npm run autonome`), **cpt** et **livraison** (`npm run cpt`, `npm run livrer`). |
| `occt/`, `threejs/` | Noyau OpenCascade WebAssembly (`occt/v3` : OCCT 8), rendu three.js. |
| `occt-build/` | Fabrication du noyau (Docker) et traducteur des appels : voir `occt-build/README.md`. |
| `docs/` | **Manuel** (`docs/manuel/`), captures du README et du manuel (`docs/captures/`), analyses, tableaux de référence. |

## Ranger une version (« cpt ») et livrer (« livre »)

Depuis le 24/11/2026, deux gestes séparés : un **cpt** range la version dans le dépôt local, sans rien publier ; **livre** publie d'un coup tout ce qui s'est accumulé. Avant, chaque cpt publiait tout (40 min à 1 h, environ 8 fois par jour), surtout en attentes : suite complète, application Mac fabriquée chez GitHub, site en ligne souvent à relancer.

**cpt** (quelques minutes, dans le worktree de la session) :

1. modifier `src/`, puis `node build.js` ;
2. `npm run ci` (build à jour, syntaxe, tests touchés par la modification, lint) : vert ; chaque ligne affiche l’avancement « [n/N · x % · reste ≈ …] », en temps de calcul (durées du dernier passage) et non en nombre de suites, et une ligne « … en cours » le redonne quand rien ne finit pendant une minute ;
3. incrémenter `APP_VER` (`src/00-entete-et-outils.js`), ajouter une entrée au CHANGELOG, mettre à jour la page du manuel concernée (`docs/manuel/`), `node build.js`, puis commit `V0.x.y — …` ;
4. `npm run cpt` (`tools/cpt.cjs`) : vérifie que rien n'est resté hors commit, que main local est déjà contenu dans la branche (sinon `git rebase main` et numéro suivant) et que le numéro est libre, et qu'aucune livraison n'est en cours (sinon arrêt : relancer le cpt quand elle est finie) ; retire du dépôt principal l'essai `ConceptCAD.html` posé pour le test s'il est identique (sinon arrêt : essai d'une autre session) ; avance main dans `D:\ConceptCAD`, que Fred essaie aussitôt sur http://localhost:3000 ; copie main sur la branche `sauvegarde` de GitHub, qui ne publie rien ; signale les Exemples à commiter à part.

**livre** (une fois, quand Fred le dit) : `npm run livrer` (`tools/livrer.cjs`) **dans `D:\ConceptCAD`**, branche main. Il enchaîne : contrôles (rien hors commit, Exemples commités, main de GitHub contenu dans le local, clé de signature, `gh`, `cargo`), `npm run ci:full` puis les essais dans un vrai navigateur (`tools/essais-navigateur.cjs`, V1.35.0 : 4 pages à la fois sur un port libre, les essais rouges rejoués seuls, environ 18 min ; aussi `npm run test:browser:livre`) — rouge = rien n'est publié —, push de main et tag annoté `V0.x.y` (le tag republie le site), fusion de main dans la branche de l'application et fabrication du DMG lancée chez GitHub, installateur Windows (`tauri/construire-windows.cjs`) pendant ce temps, site en ligne (secours `--ref main` jusqu'à 3 fois si le passage du tag échoue, puis lecture de la version en ligne), `ConceptCAD-autonome.html` refait et copié sur `S:\Dropbox\ConceptCAD` (même lien public), DMG récupéré et signé (`tauri/mac/publier-maj.cjs`), release GitHub avec les 5 fichiers, puis contrôle de `latest.json` en ligne (mise à jour des applications installées), et enfin ménage des Releases : seules les 5 plus récentes restent, installateurs compris, **les tags sont tous gardés** (`tools/releases-menage.cjs`, `--essai` pour voir la liste ; règle de Fred du 21/12/2026). Les notes de la release reprennent les titres du CHANGELOG depuis la livraison précédente (`--notes <fichier>` et `--titre` pour les remplacer). `--essai` montre les contrôles et les notes sans rien changer ; `--depuis <étape>` reprend après un échec corrigé. **Après un essai rouge, relancer la livraison ne refait que les essais rouges ou modifiés** (V1.37.2, `tests/reprise.cjs`) : les essais déjà verts depuis moins de 24 h sont gardés tant que rien d'autre n'a changé ; un seul fichier de l'application, d'aide ou de documentation modifié, et tout est relancé. `--tout` refait tout. Une seule livraison à la fois (verrou dans le dossier Git commun). **Le code livré est figé au contrôle** : tag, main poussé, fusion dans l'application et site portent sur ce commit, même si main avance ensuite ; si main bouge pendant les tests, qui tournent dans `D:\ConceptCAD`, la livraison s'arrête avant de rien publier. Un cpt refuse aussi d'avancer main tant que le verrou de livraison est là (V1.1.8 : le 27/11, un cpt pendant les tests de V1.1.5 avait fait poser le tag V1.1.5 sur le code V1.1.6).

**Tests ciblés** : `npm run ci` ne lance que les tests rapides **touchés par la modification** (`tests/run-cible.cjs`). Chaque passage d'une suite note les fonctions de `src/` qu'elle exécute réellement (carte rangée dans `.git/conceptcad-carte-tests.json`, partagée par tous les worktrees) ; au tri suivant, une suite est relancée si une ligne modifiée tombe dans ce qu'elle exécute, si son fichier ou un fichier qu'elle cite a changé, si elle était rouge, ou si elle n'a jamais été relevée. Tout est relancé quand la modification touche tout le monde (code exécuté au chargement, fichier source ajouté ou retiré, noyau `occt/`, `tests/appvm.cjs`…). Un commentaire seul, une fonction ou une constante toute neuve ne relancent rien par eux-mêmes ; le numéro de version (`APP_VER`, `CACHE_VER`, `FORMES_VER`) ne relance que les suites qui le vérifient ; une suite qui lit elle-même un fichier de `src/` n'est relancée que si ce fichier change. Le tri signale le code modifié qu'aucune suite n'exécute (aucun test ne le vérifie). `node tests/run-cible.cjs --liste` montre le tri et ses raisons sans rien lancer ; `npm run test:cible` trie parmi toute la suite ; `npm run ci:rapide` relance toute la suite rapide comme avant.

**Un seul numéro de version** : `APP_VER` = `package.json` = tag Git. `node build.js` recopie la version et les chiffres dans `package.json`, le README, cette page et l'en-tête du CHANGELOG ; `npm run ci` refuse la livraison s'ils sont en retard.

Les captures du README et du manuel sont refaites par `npm run captures` (Chromium sur la carte graphique, exemples Perçages, Crochet et Support Pédale ; les fichiers ne sont jamais réécrits). `npm run captures -- <dossier> rendu` n'en refait qu'une.

---

[← Scripts et pilotage par Claude (MCP)](scripts-mcp.md) · [Sommaire du manuel](README.md)

## Langue de l'interface

**Règle : tout doit être traduit en anglais.** Le code s'écrit en français ; chaque texte affiché, nouveau ou modifié, reçoit sa traduction dans le même travail.

- Une ligne « français, tabulation, anglais » dans `src/02-langue-en.js` ; `{}` remplace une partie variable (`{1}`, `{2}` si l'anglais change l'ordre).
- `npm run langue` liste les textes sans traduction ; `npm run ci` échoue s'il en reste.
- Texte identique en anglais, ou interne et jamais affiché : une ligne dans `tools/langue-identiques.txt`.
- Un mot qui se traduit autrement selon l'endroit : `LANGUE_CONTEXTE`, dans `src/02-langue.js` ; pour un cas unique, `data-en="…"` sur l'élément.
- Un nom que l'application fabrique (fonction, corps, esquisse) : sa forme dans `src/02-langue-noms.js`. Les autres noms du document ne sont jamais traduits, sauf la courte liste de pièces courantes du même fichier.
