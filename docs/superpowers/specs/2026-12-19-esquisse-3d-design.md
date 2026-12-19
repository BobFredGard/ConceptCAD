# Mode 3D de l'esquisse — description validée par Fred le 19/12/2026

L'esquisse gagne un mode 3D : on trace les axes d'un bâti dans l'espace, on les cote, chaque ligne pleine devient un profilé. Avant, un bâti hors d'une boîte demandait une esquisse à plat par face.

## À l'écran
- Bouton Esquisse, rien de sélectionné : « À plat » ou « 3D ». La vue reste en 3D et tourne comme d'habitude.
- Premier point : l'origine ou un point déjà tracé. Au bout de la ligne, petit repère à trois plans (dessus, face, droite) : un clic choisit le plan du point suivant, gardé jusqu'au prochain changement.
- Point suivant : clic, ou longueur, Tab, angle, Entrée. X, Y, Z imposent un axe.
- Accroches : bouts, milieux, point d'une ligne, alignement sur les axes.
- Un point se glisse dans le plan choisi. Suppr efface, Ctrl+Z annule, Échap finit le tracé.
- Dans l'arbre et dans l'historique comme une autre ; double-clic = rouvrir.

## Cotes (étape 3)
Même outil Cote : une ligne = longueur, deux parallèles = écart, deux sécantes = angle, deux points = distance. La cote TIENT sa valeur ; en trop = référence grise entre parenthèses ; impossible = refusée, retour à l'état d'avant ; formules ƒx ; une ligne tracée sur un axe y reste ; parallèle, perpendiculaire, égal ; bleu = du jeu, blanc = tout est tenu.

## Bâti
Les esquisses 3D s'ajoutent aux esquisses à plat comme source. Trait de construction ignoré. « Mettre à jour » après changement.

## Ce qui ne change pas
Esquisses à plat et fichiers existants intacts : lignes 3D rangées à part (`doc.esq3d`). Une version plus ancienne perd l'esquisse 3D si elle réenregistre le fichier ; le bâti reste.

## Façons envisagées
Outil à part réservé au bâti (second outil à apprendre) · **mode 3D dans l'esquisse, rangé à part (retenu)** · toutes les esquisses en 3D (tout le logiciel à reprendre).

## Choix validés
PC d'abord, téléphone en dernier (étape 4). Pas d'accroche aux pièces déjà posées dans cette version. Plus tard : arcs, tubes et balayages, projections, profilé ligne par ligne.

## Réussi si
Le cadre 1000 × 600 × 800 et sa jambe de force se trace sans esquisse à plat et donne 13 profilés ; passer 1000 à 1200 garde l'équerrage (étape 3) ; fichier rouvert identique ; pièces et bâtis existants inchangés.
