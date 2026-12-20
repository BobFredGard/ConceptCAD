# Esquisse 3D du mode CAO — conception (validée par Fred le 20/12/2026 : « Oui, allez-y »)

**Intention** : « garder l'outil Esquisse 3D du mode Assemblage tel quel » et « calquer l'Esquisse 3D du mode CAO
sur l'esquisse 2D actuelle avec toutes les fonctions existantes mais accessibles en 3D, comme les splines et les
contraintes de tangence et autres ». Usage principal supposé : des chemins dans l'espace (tubes, câbles).

## Approches
1. **Agrandir l'outil 3D actuel (retenue)** : contraintes qui tiennent dans l'espace, esquisses à plat non touchées.
2. Assembler des esquisses à plat : pas de vraie spline 3D, ni de tangence d'un plan à l'autre.
3. Convertir l'esquisse à plat en 3D : 47 fichiers concernés, risque pour les pièces existantes.

## Modèle (doc.esq3d, champ ajouté)
- `cao:true` : esquisse du mode CAO (outil complet). Sans lui : outil de l'assemblage, inchangé.
- `ents` : `circle{c,a,b}` · `arc{c,a,b,m}` · `spline{pts,mode,closed,knots,deg}` · `pt{a}` · `text`. Tout est porté par
  des points : le solveur ne connaît que des points. Les droites restent dans `lines`.
- relations et cotes ajoutées : tangence, courbure, coïncident, colinéaire, coaxial, symétrie, fixe, rayon égal,
  point sur courbe ; cotes rayon, diamètre, point-ligne, et distance le long de X, Y, Z.

## Étapes
1. Séparer les deux outils ; spline, arc, cercle, congé, contraintes, cotes.
2. Balayage le long d'une esquisse 3D (la pièce se recalcule quand l'esquisse change).
3. Rectangle, oblong, polygone, ajuster, décalage, chanfrein, projection des arêtes.
4. Texte, intersection.

## À ne pas faire
Changer l'outil de l'assemblage, une esquisse 3D existante, ou le calcul des esquisses à plat.
