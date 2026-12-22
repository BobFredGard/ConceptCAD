# Pupitre simulé — Fagor 8065 d'abord

Demande de Fred (22/12/2026) : « Simulation pupitre Fagor et Siemens », « Pour simuler l'usinage et voir les soucis ».
Photos des deux pupitres fournies ; approche choisie le même jour (« Oui, vas-y »).

## But

Voir les soucis d'un programme avant la machine. La simulation « Usinage » joue les parcours calculés ;
le pupitre joue **le texte du programme**, ligne par ligne : ce que la machine recevra vraiment, y compris
un fichier retouché à la main ou venu de Fusion.

## Approches étudiées

1. Pupitre complet, clavier compris : le plus ressemblant, mais la pièce en 3D devient petite.
2. **Retenue** : écran et panneau du bas, pièce en 3D à côté ; le clavier du PC remplace celui du pupitre.
3. Écran seul avec quelques boutons : le plus rapide à faire, on perd l'impression d'être devant la machine.

## Ce que l'on voit

- Bouton **Pupitre** dans le groupe Simulation du ruban FAO.
- Écran de la photo : barre d'état et nom du programme, lignes avec celle en cours en jaune,
  Commande / Actuel / Reste, fonctions G et M actives, outil, avance, broche, temps de cycle, touches F1 à F7.
- Panneau : molette d'avance 0 à 200 %, broche − / +, M01, SINGLE, RESET, marche, arrêt, arrêt d'urgence ;
  vitesse de simulation en plus (elle n'existe pas sur la machine).
- Liste des soucis, avec leur ligne ; un clic y mène.

## Règles

- Un code que le pupitre ne connaît pas est toujours signalé, jamais ignoré en silence.
- M00 arrête toujours ; M01 seulement si la touche M01 est allumée. À l'arrêt on peut changer un paramètre P
  (P150 du contrôle de cote) : la suite du programme est relue avec la nouvelle valeur.
- Soucis cherchés : rapide dans la matière, collision du porte-outil ou de la queue, broche arrêtée en
  coupe, avance absente, outil absent du posage, arc faux, courses dépassées, passage sous le brut, fin absente.
- Courses non renseignées : l'écran dit « courses non contrôlées ».
- Le temps est une estimation : l'accélération de la machine n'est pas calculée (photo : 3110 réels pour 6000).
- Fluide avec 150 000 lignes.
- Aucun parcours, aucune clé de cache, aucun programme exporté n'est modifié.

## Hors de cette étape

Siemens (fait en V1.37.0, aspect de l'écran à revoir avec une photo allumée), 3+2, tour, étau et brides, clavier, correcteur de rayon G41 / G42
calculé (signalé seulement).

## Construction

- `src/89-fao-pupitre-10-lecteur.js` : lit et exécute le texte Fagor, sans écran. Rend les points, les blocs
  exécutés, les états, les soucis de lecture.
- `src/89-fao-pupitre-20-controle.js` : met ce résultat au format de la simulation (mêmes tableaux que
  `faoViewerBuild`), puis `faoCollisionCheck`, courses et fond du brut.
- `src/89-fao-pupitre-30-interface.js` : écran, panneau, avance dans le temps. La pièce en 3D est la simulation
  existante (`faoViewerOpen`) à qui l'on donne cette séquence.

## Plan

1. Lecteur + `tests/test_fao_pupitre.cjs` : modes, arcs, cycles, paramètres, arrêts, codes inconnus.
2. Contrôle + `tests/test_fao_pupitre.cjs` : le programme écrit par ConceptCAD, relu, redonne le parcours calculé ;
   chaque souci introduit à la main est trouvé à la bonne ligne.
3. Interface, branchement du ruban, traduction anglaise, manuel, journal.
4. Essai dans l'application : programme de la pièce, bloc à bloc, arrêts, souci cliqué, fichier de 150 000 lignes.
