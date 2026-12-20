[ConceptCAD](../../README.md) › [Manuel](README.md) › Souris, clavier et doigts

# Souris, clavier et doigts

**Souris et clavier (PC)**

| | Vue 3D | Esquisse | Esquisse 3D |
|---|---|---|---|
| Clic gauche | sélection (et la fonction qui a créé la face) | dessin, sélection | poser un point, choisir une ligne ou une valeur |
| `Ctrl+clic` | mesure seule, partout (CAO, FAO, assemblage, fonction ouverte), sans rien sélectionner ; aussi depuis un plan du repère (XY, XZ, YZ) ou un plan créé vers une face ou un cylindre — en assemblage, les plans créés des pièces apparaissent tant que `Ctrl` est tenu ; à partir de 3 faces, sélection pour `Suppr` | multi-sélection | depuis le bout : tirer une ligne ; sur un point : le déplacer ; ailleurs : tourner la vue |
| Glisser gauche | **en Assembler (V1.7.44) : attrape la pièce et la déplace** selon ses degrés de liberté, `Échap` annule ; ailleurs : rotation autour du point visé ; sur une pièce lourde aussi, elle s'arrête dès qu'on lâche (V1.0.9) | dessin, déplacement d'entités, sélection au cadre | pincer = zoom, glisser = déplacement |
| Clic-molette glissé | rotation | rotation autour du dessin | sans effet |
| `Ctrl` + molette enfoncée, clic droit glissé | déplacement : le point saisi reste sous le curseur, rien ne glisse après le lâcher (V1.0.8) | déplacement | fin de la suite de lignes |
| Clic droit furtif (V1.8.2, relâché en moins de 0,35 s) | **fonction ouverte** : la valide (comme ✔ Appliquer / ✔ Créer / OK) ; **hors fonction** : relance la dernière fonction utilisée (extrusion, congé, perçage, plan de construction…) | menu contextuel / annuler l'action |
| Clic droit tenu | menu contextuel (matériau de rendu, masquer, isoler…) ; aussi au clic furtif quand il n'y a rien à valider ni à relancer | — |
| Molette | zoom vers le curseur ; dans le vide, vers la pièce la plus proche du curseur, sans foncer dessus (V1.0.8) ; même vitesse sur une pièce lourde | zoom sous le curseur |
| Clavier | `Ctrl+K` commandes, `A` retour en Assembler (depuis une pièce de l'assemblage), `Suppr` supprimer, `Ctrl+Z` / `Ctrl+Y`, `Ctrl+C` / `Ctrl+V` (FAO) | `N` à plat, `Échap` fin d'outil, `F1`–`F12` contraintes, `L` `C` `R` `B` `P` `T` `D` `F` `O` outils, `H` perçage, `X` construction, `I` intersection |

**Esquisse 3D (V1.10.0)**

| Geste | Effet |
|---|---|
| Clic | point de départ, puis point suivant ; sur un plan du petit repère : choisit ce plan |
| `X` `Y` `Z` | suivre un axe (la même touche l'enlève) |
| Chiffres, `Tab`, `Entrée` | longueur, angle, valider |
| Glisser un point | le déplace dans le plan choisi ; dans le vide, la vue tourne |
| `Échap` ou clic droit | fin de la suite de lignes ; `Échap` encore : ferme l'esquisse |
| `D` | outil Cote (V1.11.0) |
| Clic sur une valeur, la glisser | la changer, la déplacer |
| `Suppr` | efface la ligne ou la cote choisie |
| `L` `R` `B` `C` `G` `A` `S` `P` `I` `T` `O` `F` `D` | outils du mode CAO, mêmes touches qu'à plat (V1.21.0) |

**Doigts (interface téléphone)**

| | Vue 3D | Esquisse |
|---|---|---|
| Tap | sélection, et tous les choix dans la vue (arêtes, faces…) | outil de tracé : point posé ; Sélection : sélectionner |
| Glisser 1 doigt | rotation autour du point touché | outil de tracé : viser, point posé au lever ; Sélection : déplacer ou cadre |
| 2 doigts | pincer = zoom, glisser = déplacement | pincer = zoom, glisser = déplacement (rien n'est posé) |
| Double tap | cadrer toute la pièce | coter une entité, éditer une cote |
| Appui long | menu de la pièce ; dans l'arbre, menu de la ligne | menu de la sélection, ou fin du tracé en cours |

---

[← RENDU](rendu.md) · [Sommaire du manuel](README.md) · [Scripts et pilotage par Claude (MCP) →](scripts-mcp.md)
