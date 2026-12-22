[ConceptCAD](../../README.md) › [Manuel](README.md) › RENDU

# RENDU

Une image soignée de la pièce ou de l'assemblage, en **1920×1080 ou 4K**, enregistrée en PNG. L'atelier a sa propre scène : la vue CAO n'est jamais touchée. Ses réglages servent aussi au **rendu direct** de la vue CAO / FAO.
- **Vitrine** (bouton en haut du panneau) : une vue de catalogue en un clic — lumière douce, fond clair en halo, grande ombre floue au sol, sans arêtes. Le réglage **Contact** (Fond et sol) dose cette ombre floue. **Vitrine brillante**, à côté : la même avec des reflets nets sur la pièce et son reflet au sol. **Revenir à mes réglages** rend les vôtres. Les deux existent aussi dans la vue 3D : ⚙ Réglages de vue, liste Environnement.
  - Après une sortie de veille ou un pilote graphique relancé, ombres et reflets se refont d'eux-mêmes (V1.35.1).
- **Deux moteurs**, tous deux sur la carte graphique :
  - **Rapide** : l'image s'affine passe après passe, quelques secondes ;
  - **Lancer de rayons** (three-gpu-pathtracer) : lumière renvoyée, reflets entre pièces, vrai verre ; 128, 512 ou 2048 échantillons pour l'image finale, chargé seulement quand on le choisit.
- **Matériaux** de la bibliothèque commune (aciers, aluminiums usinés ou anodisés, laiton, titane, plastiques, élastomères, peintures, bois, verres), choisis **au clic droit sur chaque pièce** :
  - **couches** : paillettes sous vernis, irisation (titane bleui, peinture nacrée) ;
  - **reliefs procéduraux** : brossé, sablé, moleté, bois ;
  - **patine** par corps : taches de teinte, usure des arêtes vives, salissure des creux, de légère à très usée.
- **Ambiances** générées à la volée (vitrine, studio, studio lumineux, atelier, extérieur, scène noire), ou **image HDRI importée** (`.hdr`, `.exr`) dont le soleil porte l'ombre ; gardée par le navigateur, jamais dans le fichier. Avec **« Reflets » à 0**, une pièce en métal garde un reflet minimum : elle ne devient plus noire (V1.7.64).
- **Fond** : dégradé, uni, transparent (PNG détouré), **studio courbe** ou l'HDRI elle-même.
- **Sol** : miroir, ombre réglable, et **80 supports** à l'échelle réelle, avec galerie de vignettes.
  - Pierre, bois, carrelage, métal, peintures mates, satinées, brillantes et métallisées, textiles, verres dépolis, LED, atelier.
  - Chacun a son reflet, et les LED éclairent la pièce au lancer de rayons.
  - Les mêmes sols s'affichent dans la vue 3D (⚙ → Support).
- **Appareil photo** : focale en mm, ouverture et **profondeur de champ**, mise au point au clic, exposition, rendu des tons ; **vues enregistrées** avec la pièce.
- **Vue CAO / FAO** (⚙ Réglages de vue → Affichage) : **Matériaux réalistes** donne à chaque pièce l’éclat de son matériau et un verre clair qui garde ses reflets ; **Verre déformant** montre ce qui est derrière le verre déformé et teinté par l’épaisseur, comme à travers une vraie vitre (plus lourd pour la carte graphique). Décochées : l’aspect CAO uniforme, verre laiteux qui laisse voir l’intérieur. Une pièce qui quitte le verre (matériau de la fiche ou matériau de rendu du clic droit) redevient opaque aussitôt.
- **Environnement par pièce** : chaque pièce est enregistrée avec son ambiance, son fond, son sol, ses reflets et son support, et les retrouve à l'ouverture ; en assemblage, chaque composant garde le sien.
- **Finition** : débruitage (lancer de rayons), halo, vignettage, grain, contraste, saturation, température ; préréglages Neutre, Photo, Cinéma.
- **Calques séparés** au choix : une archive `.zip` avec l'image finale, le masque, la profondeur, les normales, une couleur par corps et l'ombre seule, prêts pour la retouche.
- **Exporter pour le web** (bas du panneau) : une page 3D à poser dans un site, en un seul fichier qui n'a besoin de rien d'autre.
  - La pièce seule, avec ses matières, la lumière, le fond, l'ombre et la vue de l'atelier. On la tourne et on zoome, à la souris ou au doigt.
  - Déposer le fichier sur le site, puis coller le code affiché sous le bouton (« Copier le code »).
  - À ajouter après le nom du fichier : `?fond=transparent` garde le fond du site, `?rotation=0` arrête la rotation automatique ; les deux : `?fond=transparent&rotation=0`.
  - Différences avec l'image : verres simplifiés, pas de miroir, de support ni de finition (halo, grain…) ; une image HDRI est remplacée par « Studio lumineux ».
  - La page contient la forme de la pièce en triangles : qui l'ouvre peut la récupérer. Les noms des corps n'y sont pas.

---

[← PLAN](plan.md) · [Sommaire du manuel](README.md) · [Souris, clavier et doigts →](raccourcis.md)
