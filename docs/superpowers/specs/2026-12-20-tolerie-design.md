# Tôlerie — conception validée par Fred le 20/12/2026

But : dessiner la forme en 3D, la transformer en tôle pliée, obtenir le déplié (découpe + pliage).

## À l'écran
- Bouton « Tôlerie » (Modifier). 1er clic : la face qui reste à plat. Clics suivants : faces ouvertes (re-clic = gardée).
- Arêtes colorées : pliée / fendue ; un clic sur l'arête inverse. ⇄ « Autre solution ».
- Épaisseur, rayon intérieur, jeu des fentes, facteur K (0,44). L'extérieur ne bouge pas, la matière va vers l'intérieur.
- Forme pleine, ou déjà en tôle (reconnue seule ; plis arrondis repris tels quels).
- « Déplié » : contour, lignes de pli, angles, dimensions ; DXF ; mise au plan. Lu sur la pièce FINIE : un perçage ajouté après y est.
- Tout suit la forme 3D.

## Limites dites à l'écran
Plis droits seulement. Refus, face en cause montrée : double courbure, tôle roulée, recouvrement à plat.
Plus tard : tôles roulées, bords rabattus, pattes.

## Façons envisagées
Pli par pli comme Fusion (plus lourd, loin de l'idée) · **conversion d'une forme (retenu)** · seulement déplier une pièce déjà mince.

## Choix laissés au développement
Fonction rangée comme une coque (`xshell`, `kind:'tole'`) : arbre, annulation, rejeu, répétitions déjà branchés.
Fentes bord à bord, dégagement carré aux angles. DXF R12, calques DECOUPE, PLI_HAUT, PLI_BAS, INFOS.
