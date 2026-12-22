[ConceptCAD](../../README.md) › [Manuel](README.md) › PLAN

# PLAN

![Planche A4 du Crochet : vues, cotes, perçages, vue 3D](../captures/plan-crochet.png)

Le retour dans le Plan est immédiat tant que la géométrie de la pièce n’a pas changé, et Ctrl+Z / Ctrl+Y sur un geste de plan ne recalculent ni la pièce ni les vues. Le recalage automatique des cotes sur la pièce modifiée ne compte pas comme une étape : un seul Ctrl+Z ramène la pièce, ses vues et ses cotes.

La planche reste fluide même chargée : pendant la molette ou le panoramique, l'image est déplacée par la carte graphique, puis redessinée nette dès que le geste s'arrête. Le survol d'une vue ne redessine que son cadre.

## Planches

- **Formats** A4 à A0, paysage ou portrait, ou format manuel ; plusieurs planches en onglets.
- **Cadre** réglable (préréglages Justet, ISO 5457, Classique), **cartouche** dessiné en esquisse contrainte et éditable avec logo, **nomenclature** et tableau des révisions ; le **cartouche d'entreprise** peut venir d'un modèle externe, gardé hors du dépôt.
  - **Nomenclature au-dessus d'un cartouche dessiné** : son bord gauche suit le trait du cartouche, pas le cadre ; une mention écrite entre les deux (texte de confidentialité vertical) reste lisible. Une colonne **RÉFÉRENCE** s'ajoute après QTÉ dès qu'une pièce a une référence (titre fourni par le serveur de plans, ex. « RÉF. JUSTET ») ; la désignation et la matière se resserrent, le tableau garde sa largeur. Un texte trop long pour sa case est resserré pour y tenir. Une matière inconnue laisse la case vide (V0.99.80).
  - **Colonnes au choix** : sous « Nomenclature », une case par colonne (QTÉ, référence, désignation, matière, dimensions) ; une colonne décochée disparaît et le tableau se resserre d'autant. REP. reste toujours : les bulles renvoient à son numéro.
- **Écriture ISO 3098** et paramètres du plan enregistrés par projet (`.mfplan`).
- **Paramètres et formules** dans les champs de la planche (format, cadre, révisions, tolérances, textes) : la formule reste affichée et la valeur suit les paramètres.

## Vues

- **Face, projection, ISO, caméra, auxiliaire, coupe et détail**, par corps ou en assemblage (une hachure par pièce, bulles automatiques).
  - **Bulles sur la vue de son choix** : cliquer une vue « Assemblage » puis « Bulles automatiques » dans son panneau (« Effacer » retire les siennes) ; dans le panneau de la planche, la liste « Vue des bulles » fait le même choix quand il y a plusieurs vues Assemblage. Une bulle par ligne de la nomenclature : celles d'avant sont remplacées.
  - **Variante par vue** (V1.7.30) : dans le panneau d'une vue « Assemblage », la liste **Variante** choisit les composants montrés (🗂 Variantes de l'arbre d'assemblage). Par défaut, une vue de base suit la variante active de l'arbre, et une vue projetée, une coupe ou un détail suit sa vue mère ; on peut leur en donner une autre. La nomenclature de la planche suit la variante de la première vue « Assemblage » ; les bulles, celle de leur vue.
  - **Bulle glissée calée** sur le centre d'une autre bulle (même hauteur ou même verticale), avec un repère bleu en pointillé pendant le déplacement ; Maj enfoncée : placement libre.
  - **Assemblage** : à l'ouverture d'une planche vide, une seule vue de face de tout l'assemblage, avec tous ses composants (V0.94.8). Une pièce seule reçoit toujours face, dessus et côté.
- **Orientation de la vue principale** : Face, Arrière, Côté gauche, Côté droit, Dessus, Dessous ; les projections suivent.
- **Échelle d'une vue** : de 5:1 à 1:10, dont 3:4, 1:6 et 1:8 ; **Autre…** pour taper l'échelle de son choix (2:3, 1/7, 0,75). Le cartouche l'écrit en fraction (3:4, et non 1:1.33) (V0.95.7). Les projections, coupes et vues auxiliaires suivent l'échelle de leur vue mère, en gardant leur écart ; changée sur une fille, l'échelle s'applique à toute la famille ; un détail garde son agrandissement (V1.6.29).
- **Rotation d'une vue de 90°**, à gauche (↺) ou à droite (↻) : elle tourne sur place avec ses cotes, axes, lignes de coupe et détails ; les projections sont recalculées et réalignées.
- **Arêtes exactes** du noyau (HLR OCCT), y compris pour un STEP importé.
  - **Arêtes cachées** (« cachées en pointillé ») : seules celles qui ne sont pas recouvertes par un trait visible sont dessinées (V0.97.1) ; sans cachées choisies, elles ne sont pas extraites du calcul.
  - **Assemblage rapide** : chaque pièce n'est préparée qu'une fois, quel que soit son nombre d'occurrences (V0.97.1).
  - **Grand assemblage calculé pièce par pièce** (8 pièces ou plus) : chaque pièce est projetée seule, sur tous les cœurs, puis cachée là où une autre passe devant ; même dessin. SIRAP-14-000 : 36 s → 3 s (V1.4.4).
  - **Vues gardées dans le fichier** : à l'enregistrement, les vues calculées partent avec la pièce ; à l'ouverture, le PLAN s'affiche aussitôt si rien n'a changé depuis, sinon la vue est recalculée (V1.4.4). Les vues rendues (rendu 3D, rendu réaliste, perspective) sont gardées avec leur image depuis V1.7.18. Depuis V1.7.21, une pièce à répétitions rouverte retrouve aussi ses vues : ses copies recréées avec les mêmes réglages ne passent plus pour une pièce changée. Depuis V1.7.22, quand le plan se recalcule quand même, la raison est écrite sous « Mise à jour du plan… ».
  - **Formes exactes des pièces gardées avec leurs images** : le PLAN d'un assemblage ne rejoue plus les pièces avant de calculer ; le sablier apparaît dès le clic si une pièce doit encore être préparée. SIRAP-14-000 : 20 s → 1 s avant le calcul (V1.4.5).
  - **Calcul sur plusieurs cœurs** : quand la planche est lourde, chaque vue est calculée sur son propre cœur du processeur, toutes en même temps ; l'écran reste utilisable pendant « Mise à jour du plan… » et les vues sont exactement les mêmes. Barquette SIRAP-14-001 : écran figé 11,6 s → 0,1 s ; Cavité Usinage (9 vues) : 1,2 s → 0,2 s. Une petite planche reste calculée directement, plus vite qu'un cœur ne démarre (V0.99.50).
  - **Tangentes grises comme dans la 3D**, dans les vues comme dans les coupes (même les raccords que le noyau croit vifs).
  - Perspective et cavalière.
  - **Rendu réaliste** des vues au choix ; en assemblage, chaque pièce avec son matériau et sa texture de rendu.
- **Détail d'une coupe** : coupé et hachuré comme sa vue mère, hachures arrêtées au cercle du détail.
- **Cercle de détail réglable** : Ø modifiable dans le panneau du détail ou en tirant le bord du cercle sur la vue mère ; lettre glissée où l'on veut (trait de rappel quand elle s'éloigne, bouton « Lettre en place » pour la remettre). Les cercles et arcs coupés par le détail restent de vrais arcs, cotables.
- **Ligne de coupe** droite ou brisée (ISO 128-44), **hachures** (ISO 128-50), **filetages** (ISO 6410), **axes** (ISO 128-2) étirables et cotables ; nom de vue affiché seulement sur les coupes et détails.
- **Coupe locale** : contour libre plus une arête du plan, modifiable ou supprimable (double-clic sur ses hachures) ; les filetages coupés y sont représentés comme dans une vue en coupe.
- **Filetages extérieurs** (fonction Filetage, filet cosmétique) : fond de filet en trait fin gris, comme les trous taraudés — 2 traits de côté, du chanfrein à la fin du filet, et 3/4 de cercle vu du bout libre ; trait fort de fin de filetage si le filet s’arrête avant le bout de la face. Une cote Ø du cylindre fileté s’écrit « M4 » (pas fin, filet à gauche, classe « M4-6g ») (V1.0.16).
- **Déplié d'une tôlerie** (V1.20.0) : icône **Déplié** du groupe Vues (ou bouton Déplié du panneau de la tôlerie). **Plan du déplié seul** : lui uniquement, sur sa propre planche. **Ajouter à la planche** : avec les autres vues ; angle et rayon écrits sur chaque pli. La vue suit la pièce : elle est refaite à l'ouverture du plan.
- **Import DXF** : un dessin DXF (lignes, arcs, polylignes, splines, blocs) devient une vue de la planche.

## Cotation et sorties

- **Cote** unique (longueur, distance, Ø, rayon, angle) avec **accrochages** imposés (extrémité, milieu, extrême X / Y, intersection), **cotation en chaîne** depuis une ligne de rappel, cotes d'angle sur les quatre secteurs, texte collé à l'arc et déplaçable.
  - Un **cercle ou un arc cliqué donne son centre** : distance, chaîne et ordonnées partent du centre du trou, pas du point cliqué sur le bord.
- **Oblongs** repérés par leurs 2 centres : un clic de l'outil Axes pose les centres et l'axe ; entraxe et position sont cotés depuis les centres, et suivis quand la pièce change.
- **Rainures circulaires** (oblong en arc vu de face) : un clic pose l'arc d'axe, les traits vers les centres des bouts et la croix du centre ; les cotes s'accrochent aux centres des bouts. Un bout entamé par une autre forme (rainure qui le traverse) est reconnu quand même (V1.7.62). Une cote de rayon sur l'arc d'axe reste perpendiculaire à l'arc, même texte posé au-delà de son bout : l'arc est alors prolongé en trait fin jusqu'à la flèche.
  - Un Ø sur un arc incomplet (bout de rainure) n'a qu'une flèche, et son trait dépasse le centre (ISO 129-1).
  - Au clic droit, un Ø se dessine **complet (2 flèches)** ou **à une flèche, comme un rayon** ; le texte, les flèches et le centre restent sur une seule droite.
  - L'**arc d'axe se cote en rayon ou en diamètre**, et ses **2 traits en angle**.
  - **Flèches d'un angle à l'extérieur** (petit angle) : double-clic sur une flèche, clic droit sur la cote ou bouton « Flèches » du panneau ; la valeur et le texte ne bougent pas (V1.7.9).
- **Esquisse de planche** : l'outil Cote vise aussi ses lignes, cercles et arcs (en trait d'axe ou non) ; la cote suit le tracé.
- **Traits d'origine d'un axe**, soulignés en jaune orangé : cercle d'un trou vu de bout, parois vu de côté, génératrices, bouts et courbes de sortie d'un cylindre, 2 droites d'un axe de symétrie, trous d'un alignement ou d'un cercle de perçage, bouts et côtés d'un oblong.
  - **À la création**, avec l'outil Axes : ce que prendra le clic s'allume dès le survol ; l'axe créé garde ses traits allumés tant que l'outil reste ouvert (V1.0.11). La 1re droite d'un axe de symétrie et les trous déjà choisis restent allumés. En mode Symétrie, toute l'arête s'allume, même faite de plusieurs morceaux (V1.0.15).
  - **Après** : un trait d'axe sélectionné rallume ses traits d'origine (V1.0.10).
  - Ce soulignement ne sort jamais à l'export.
- **Supprimer un axe automatique** (croix du centre d’un cercle, axe de trou) : Suppr ; sur un axe posé à la main, Suppr sur sa croix de centre ne retire que la croix. « Réafficher » dans le panneau de la vue les rend.
- **Tolérances géométriques ISO 1101** (les 14 caractéristiques, Ø, modificateurs Ⓜ Ⓛ Ⓔ Ⓟ Ⓕ CZ, jusqu’à 3 références) et **références ISO 5459** (A, B, C…, sans I, O, Q) : cadre à flèche sur une arête ou sous la valeur d’une cote, triangle sur une arête ou au bout d’une cote (axe, plan médian) ; ils suivent la pièce et partent avec leur cote. La flèche du cadre arrive perpendiculaire à l’élément visé (arête droite ou oblique, cercle le long du rayon), avec un coude si besoin ; le cadre se saisit n’importe où dans sa boîte et s’écarte aussi loin qu’on veut de la vue (V1.0.13). **Cadres empilés** : clic droit sur un cadre → « Ajouter un cadre en dessous » (ou bouton « + Cadre en dessous » du panneau), 3 cadres au plus, chacun réglé à part ; glisser un cadre déplace toute la pile, Suppr du 1er la retire (V1.0.15).
- **Rugosité** (état de surface, ISO 21920-1 / ex-ISO 1302) : symbole posé sur l'arête du côté hors matière, perpendiculaire à elle.
  - Valeur « Ra 3,2 » (Ra, Rz…) sous le trait de la branche longue, lisible du bas ou de la droite du plan.
  - Si ce côté se lirait à l'envers (dessous d'une arête, droite d'une arête verticale), ou si on l'éloigne, le symbole passe par une ligne de repère à flèche.
  - Usinage exigé, tout procédé ou enlèvement interdit, procédé facultatif.
- **Filigranes** : « BON POUR FABRICATION », « ANNULÉ », « PLAN INTERNE » ou texte libre, en grandes lettres transparentes au centre de la planche, en diagonale ; on le glisse, on règle angle, taille, 1 ou 2 lignes, couleur et opacité. Il sort en SVG, PDF, impression et DXF.
- **Tolérances ISO 286** (toutes les classes, alésages A … ZC et arbres a … zc, IT01 … IT18, ajustements) ; les cotes sont associatives et **suivent une modification du 3D**, même grande : chaque arête cotée est reconnue par son nom, pas par sa place.
  - les traits d'axe aussi : un axe vu de côté est reconnu par le perçage ou le cylindre qu'il porte, une cotation de perçage reste sur son trou (V1.8.18) ;
  - **cote en orange** (à l'écran seulement, jamais à l'export ni à l'impression) : l'élément coté n'existe plus dans la pièce. La cote garde sa dernière place et sa dernière valeur ; à supprimer, ou à reposer sur un autre élément. Pour les ordonnées, seules les valeurs concernées passent en orange.
  - Depuis V1.35.1, une cote dont l'arête a disparu (une rainure supprimée parmi plusieurs identiques) passe en orange au lieu de sauter sur la rainure voisine avec une autre valeur. Un bout de cote glissé puis lâché dans le vide revient à sa place.
  - **En anglais**, les textes que vous tapez (texte libre, cartouche dessiné, noms de coupe et de détail) ne sont pas traduits (V1.35.1).
  - **raccrocher un bout de cote** : sélectionnez la cote, une pastille apparaît sur chaque bout (orange s'il est perdu). Glissez-la sur une arête, un cercle ou un axe de la même vue : la cote s'y raccroche et garde sa place, son texte et sa tolérance. Lâchée ailleurs, rien ne change. Marche pour toutes les cotes.
  - **cote entre deux traits parallèles** : entre deux traits verticaux elle est horizontale, entre deux traits horizontaux elle est verticale, et elle le reste quand le 3D change (ses bouts peuvent glisser le long des traits sans la pencher).
- **Perçages** cotés depuis la fonction Perçage :
  - « Perçages auto » cote toute la planche ; la tolérance d'un alésé s'y écrit d'office ;
  - **tolérance sur le Ø de son choix** : quand l'étiquette a plusieurs Ø (lamage, fraisure, avant-trou, alésé), la liste « Sur » place la tolérance après le trou ou après le lamage (« Lamage Ø15 H7 (+0.018 / 0) ») ;
  - un trou coupé par une autre fonction reste reconnu ;
  - l'outil Perçage cote le trou dans toutes les vues : vu de bout, de côté ou en biais, en coupe comme avec les traits cachés.
  - la ligne de rappel arrive sur le trait souligné un peu avant le texte, jamais collée au premier caractère (perçages, notes à flèche, Ø et R) (V1.8.4).
- **Égalités** (groupe Cotes) : montre qu’une forme est symétrique. Chaque cote coupée en son milieu par un trait d’axe parallèle à ses rappels reçoit 2 cotes alignées « bord → axe → bord », avec un **point au lieu de chaque flèche** et « **=** » au lieu du chiffre. Cote sélectionnée, sinon vue sélectionnée, sinon toute la planche ; aussi au clic droit d’une cote (« Cotes d’égalité »). Elles se posent entre la pièce et la cote s’il y a la place, sinon au-delà, sur une ligne libre ; glisser l’une déplace l’autre, Suppr ou « Retirer les cotes « = » » enlève les deux ; le point du milieu suit l’axe, les bords suivent la pièce. Sans axe au milieu, rien n’est posé : tracer d’abord l’axe de symétrie (Axes → Symétrie) (V1.0.14). La place entre la pièce et la cote tient compte de tout ce qui dépasse vers la cote (lobes d’une forme de travers) (V1.6.10). Sur une cote alignée de travers, les 2 cotes « = » restent parallèles à elle (V1.6.11).
- **Ordonnées X / Y** (avec cassure), notes à flèche.
- **Lignes de rappel hors de la pièce** : un point coté au milieu d'une arête qui longe le rappel (bord extérieur) fait partir le rappel du bout de l'arête, avec son petit vide, au lieu de doubler l'arête ; vaut pour toutes les cotes et les ordonnées (V1.6.9). Point coté hors arête (cote 3D prise au milieu d'une face, sous un congé ou un tenon) : le rappel rejoint l'arête plus loin sur la même ligne, si elle s'arrête avant la ligne de cote (V1.6.11). Une arête déplacée de loin par la 3D (hauteur d’extrusion changée) est retrouvée : la cote suit, rappels droits (V1.6.12).
- **Intersection de deux traits d'axe** (clic droit → Intersection, ou automatique) : le point reste au croisement des axes, même entouré d'arêtes parallèles, et suit les axes s'ils bougent (V1.6.9).
- **Cotes 3D** (groupe Cotes) : reprend les cotes posées sur la pièce 3D dans la vue choisie (sans vue choisie : toute la planche) ; nouveau clic : retirées de cette vue ; clic droit sur une vue : la même chose pour elle ; on supprime ensuite celles qu'on ne garde pas ; chaque cote ne va que dans une vue, elles sont rangées sans se chevaucher (écart réglable) et suivent la pièce. Voir [Cotes 3D](cotes-3d.md) (V1.0.20).
  - **Clic droit** pendant la pose : mêmes accrochages imposés que l'outil Cote (extrémité, milieu, centre, point extrême X / Y, intersection même prolongée), pour l'origine « 0 » comme pour les points ; le choix reste jusqu'à ce qu'on en change, Échap n'annule qu'une intersection en cours (V1.0.12).
  - **Cote de référence** pour une seule valeur, écrite entre parenthèses : Maj + clic à la pose, clic droit sur la valeur (« Cote de référence », « Supprimer ce point »), ou la case du panneau quand la valeur est désignée. L'origine « 0 » ne l'est jamais (V1.0.12).
  - Le texte d'une valeur s'attrape comme sa ligne d'attache : clic pour la désigner, clic droit pour son menu.
- **Sens d'une cote au curseur** : horizontale, verticale ou alignée selon la position de la souris ; entre deux points presque à la même hauteur, la cote reste horizontale (alignée au clic droit). Entre **deux droites parallèles**, la cote donne leur écart, perpendiculaire à elles, même quand elles sont un peu penchées (horizontale ou verticale au clic droit) (V1.7.8).
- **Précision des cotes** au choix : 0, 0.1, 0.01 ou 0.001, cote par cote ou par défaut pour tout le plan.
- **Hauteur du texte** des cotes, avec flèches et tolérances proportionnelles (écarts au niveau de la valeur, quel que soit le sens de la cote) ; épaisseur des lignes d'attache et des axes de trous ; **Sauvegarder par défaut** / **Appliquer les défauts**.
- **Dessin 2D** sur la planche avec contraintes. Un **point** posé seul (outil Point) reste sur le plan en petite croix : il se sélectionne pour le déplacer ou le supprimer, et les cotes s'y accrochent (V1.6.9).
- **Sorties** : SVG, **DXF R12** par calques, **PDF** au format exact, impression (dans une fenêtre dédiée), en couleur ou tout en noir.

---

[← FAO](fao.md) · [Sommaire du manuel](README.md) · [RENDU →](rendu.md)
