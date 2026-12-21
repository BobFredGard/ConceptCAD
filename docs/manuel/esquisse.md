[ConceptCAD](../../README.md) › [Manuel](README.md) › Esquisse

# Esquisse

![Crochet : extrusion, congés, perçages fraisés](../captures/cao-crochet.png)

- **Tracé guidé** :
  - accroche aux points, milieux et centres ;
  - inférences H / V, ⟂, tangente, **parallèle** et **prolongement** d'une ligne (guide tracé, contrainte posée au clic) ; un trait qui s'arrête **sur** un cercle ou un arc (projeté ou non) y est seulement accroché, jamais rendu tangent : il reste où on l'a posé ;
  - un point glissé s'accroche aux points, milieux, lignes et cercles, et la **contrainte est posée au lâcher** ;
  - longueur et angle tapés pendant le tracé.
- **Outils**, avec **plusieurs façons de tracer choisies dans un bandeau** :
  - **ligne** ;
  - **rectangle** : 2 coins, centre et coin, 3 points en biais ; chaque coin cliqué sur un point, un milieu, un sommet ou une arête (de l’esquisse ou du solide) y reste accroché, et une cote que ces accroches rendent inutile est posée en référence (grise, entre parenthèses) ;
  - **cercle** : centre et rayon, 2 points, 3 points, tangent à 2 ou 3 traits ;
  - **arc** : centre et 2 points, 3 points, tangent à 1 ou 2 traits (touche `A`) ;
  - **oblong en 3 clics** : 2 centres, 2 extrémités ou centre et écartement, puis le rayon ; cotes posées au 3e clic (touche `B`) ;
  - **oblong en arc** (rainure circulaire à bouts arrondis : 3 points ou centre) et **secteur** (portion d'anneau à bouts droits), cotés à la création ;
  - **polygone régulier** : nombre de côtés et Ø intérieur tangent aux côtés (touche `G`) ;
  - **texte**, avec **toutes les polices de l'ordinateur** (ou un fichier `.ttf`, `.otf`, `.ttc` choisi, gardé pour les fois suivantes) : style, hauteur des majuscules, angle, espacement, interligne, alignement, **miroir** (moules, tampons) ; les lettres sont de vraies courbes, prêtes à **extruder en relief ou en creux** comme tout profil, les contre-formes (intérieur du O, du A…) se choisissent à part ; **double-clic** sur une lettre du texte pour le modifier (texte, police, taille…) ; son point de départ se glisse, se cote et se contraint, le texte suit ; le fichier garde les lettres, il se rouvre même sans la police ;
  - **spline** ;
  - **points** de construction et de perçage (perçage = rond orange, point ordinaire = carré) ;
  - **projection associative** d'arêtes (recalée sur son arête au micron près : un bord projeté ne reste jamais quelques millièmes à côté, V1.7.69), **intersection** du plan avec des faces ou un corps ;
  - congé, chanfrein, ajustement ;
  - **décalage 2D comme Fusion** : un clic prend le trait ou toute sa chaîne tangente, aperçu à 3 mm du côté proposé, inverser, des deux côtés ; la copie n'est jamais en construction.
- **Répétition** (`M`, V1.29.0) : recopie des formes dans l'esquisse. Un clic prend le contour entier (bouton *Contour entier* éteint : un trait à la fois), l'aperçu orange suit les réglages, `Entrée` pose la répétition.
  - **Linéaire** : direction horizontale, verticale, à un angle ou celle d'un trait ; **+ 2ᵉ direction** pour une grille. **Circulaire** : autour de l'origine ou d'un centre choisi (🎯), 360° = tour complet réparti. **Symétrie** : axe vertical, horizontal ou trait choisi ; un demi-contour appuyé sur l'axe donne un seul contour fermé. La quantité compte l'original, et les champs acceptent les formules ƒx.
  - **Répétitions multiples** : avec l'outil, cliquez une copie déjà posée : tout son motif est repris. Une grille peut ainsi tourner autour d'un centre, puis passer en miroir.
  - Les copies **suivent l'original** (déplacement, cotes, congé, ajustement). Elles ne se contraignent pas et ne se glissent pas, mais on peut s'y accrocher et en partir pour coter le reste du dessin. Une cote entre l'original et sa copie mesure seulement : le pas se règle dans la répétition.
  - **Double-clic sur une copie** (ou ✎ du panneau) : régler. Dans le réglage, un clic sur une copie l'enlève, un clic sur sa trace rouge la remet. `Ctrl+Z` défait un réglage à la fois (V1.35.0). `Suppr` sur une copie enlève cet exemplaire ; supprimer l'original supprime tout. **🔓 Détacher** rend les copies indépendantes.

  ![Une grille de quatre cercles répétée six fois autour du centre : aperçu orange et barre de réglages](../captures/esquisse-repetition.png)

- **Clic long = choisir sous le clic** (comme Fusion) : quand plusieurs éléments se chevauchent, un appui d'une demi-seconde sans bouger ouvre la liste des points, traits et cotes sous le curseur ; le survol (ou ↑ ↓) allume l'élément, un clic sur sa ligne ou `Entrée` le sélectionne, `Échap` ferme ; `Ctrl` pendant l'appui l'ajoute à la sélection.
- **Repères visuels** : le bouton de l'outil ou de la fonction en cours reste allumé tant qu'elle est active, dans l'esquisse comme dans le ruban. Une contrainte ou une cote cliquée dans le panneau surligne en jaune ce qu'elle vise.
- **Projection d'arêtes** : aussi celles des autres composants. Une projetée reste fixe et ne bouge qu'avec son arête source — courbes comprises : une arête courbe projetée (bord d'un balayage) suit son arête à 0,01 mm près et s'y recale quand la pièce change ; un point rendu coïncident avec elle vient s'y coller ; ajustée, elle reste entière en construction et le tronçon gardé devient une droite posée dessus.
- **Arêtes du solide sans projeter** : elles s'allument au survol (bouts en carrés) et servent directement au tracé et à la cote, projetées d'office et associatives. Les arêtes **courbes** se prennent sur toute leur longueur (V1.28.0).
- **Autres esquisses sans projeter** (V1.28.0) : points, milieux et traits des autres esquisses visibles, à plat ou 3D, s'allument au survol, avec le nom de l'esquisse. Un clic les reprend en construction, en traçant, en cotant ou avec l'outil Sélection (`Ctrl` pour en ajouter) ; ils suivent ensuite leur source.
  - **Point glissé** : lâché sur une arête de la pièce ou sur un trait d'une autre esquisse, il y reste tenu.
  - À égalité, l'arête de la pièce l'emporte. Une esquisse cachée n'accroche pas : montrez-la avec son œil dans l'arbre.
  - Une esquisse posée sur une face faite après celle que vous modifiez n'est pas proposée : la pièce dépendrait d'elle-même.
  - Arêtes des **autres pièces** d'un assemblage : toujours avec **⧉ Projeter**.
  - Sont concernés : les arêtes du solide situées dans le plan de l'esquisse (trait plein), celles hors du plan vues en projection (tiretés), leurs sommets, milieux, centres et croisements, et les points où une arête traverse le plan.
  - Sans outil actif, un clic les sélectionne comme une entité d'esquisse (`Ctrl` pour ajouter).
- **Projeter d'une esquisse à une autre** : avec **⧉ Projeter**, les autres esquisses visibles, à plat ou 3D, s'affichent en bleu ; un clic reprend un point, une ligne, un cercle, un arc ou une courbe, qui suit ensuite sa source (sur un plan incliné, un cercle devient une ellipse). Avec **⧉ Projeter**, le clic projette au relâcher ; un appui d'une demi-seconde sans bouger ouvre la liste de tout ce qui est sous le clic (arêtes de la pièce, des autres pièces de l'assemblage, traits des autres esquisses), pour atteindre une arête cachée sous une autre.
- **Projeter une face** : avec **⧉ Projeter**, cliquez au milieu d'une face (de la pièce ou d'une autre pièce de l'assemblage) : tout son contour est projeté d'un coup, bord extérieur et trous, chaque trait lié à sa source. Au survol, le contour s'allume en orange. Sur un bord (à quelques pixels près), c'est l'arête seule qui est prise. L'appui long propose aussi les faces sous le clic (« Face (14 arêtes) »). Une arête déjà projetée n'est pas doublée. Esquisse vue en 3D de biais : arêtes et faces sont prises là où vous les voyez.
- **Arête supprimée plus loin** (V1.34.2) : une projetée garde l'arête qu'elle voyait à la place où l'esquisse a été créée. Supprimer ensuite le trou ou le congé qui a servi à la placer (STEP importé que l'on nettoie) ne rend pas l'esquisse rouge, même quand un perçage plus loin utilise ses points.
- **Points dans la vue 3D** (V1.34.2) : les points d'une esquisse visible se voient aussi en 3D — centre de perçage en cercle et croix orange, point ordinaire en petite croix — tant que l'esquisse est visible (le perçage la cache).
- **Liens perdus (comme Fusion)** : quand une esquisse perd sa face, ou qu'une arête projetée, une reprise d'une autre esquisse ou une intersection n'a plus de source, une fenêtre « ⚠ Liens perdus » les liste (elle s'ouvre avec l'esquisse ; sinon double-clic sur le ⚠ de l'arbre ou de la timeline). Survoler une ligne allume l'élément. Pour chacun :
  - **Réattribuer** : la fenêtre se cache, cliquez la nouvelle arête dans la vue (appui long = liste) ; l'élément s'y pose en gardant ses contraintes et ses cotes, puis la fenêtre revient. Pour la face : cliquez la nouvelle face. `Échap` revient à la liste ;
  - **Garder** : accepte l'arête la plus proche trouvée d'office (« à vérifier ») ;
  - **Couper** : plus de lien, l'élément reste en place comme une ligne fixe ; la face devient un plan figé ;
  - **Supprimer** : retire l'élément (la fenêtre dit quelles cotes et contraintes partent avec).
  - En bas : **Couper tous les liens**, **Supprimer les éléments perdus**, **Plus tard**. Tout s'annule par `Ctrl+Z`.
- **Traits d'esquisse épais en 3D** : les esquisses visibles se lisent aussi à travers les solides, en plus fin pour la partie cachée.
- **Splines** par points de passage ou par points de contrôle, ouvertes ou fermées : poignées de tangence cotables, **tangence** et **courbure continue (G2)** avec une ligne, un arc ou une autre spline, **peigne de courbure** ; ajustement, jonction en T, décalage, intersection et projection en splines.
- **Trait d'axe (⟲)** : une ligne passée en axe de rotation reste un trait mixte et donne ses cotes en Ø ; si ses deux bouts ferment le contour, elle en devient un côté et sert à la fois de bord du profil et d'axe à la **révolution**.
- **13 contraintes** (horizontal, vertical, parallèle, perpendiculaire, colinéaire, égal, symétrie, tangence, coaxial, milieu, fixe, coïncident, construction) et **cotes pilotées** (longueur, Ø, rayon, distance, angle, entraxe).
- **Cotation souple** :
  - la valeur se tape pendant la pose (Entrée pose) ;
  - le texte se glisse avec sa ligne de cote ;
  - **double-clic sur le chiffre, la ligne de cote, ses flèches ou ses lignes de rappel** (ou la ligne d'attache d'un rayon) pour la modifier de suite ;
  - clic de l'outil Cote sur une cote existante pour la modifier ;
  - cote de **référence** à la demande (clic droit) ;
  - nom d'une autre cote inséré d'un clic pendant la saisie (`d1`, `d2`…) ;
  - unités dans les expressions (`2 cm + 3`, `1 in`) ;
  - la barre d'état nomme ce qui détermine déjà une cote redondante.
- **Cotes d'ordonnées** (outil **Ordonnées**, à côté de Cote) : bandeau **X / Y** en haut à gauche ; cliquez le **zéro** (point, extrémité, centre d'un cercle), puis chaque point à coter ; **Entrée** finit la famille (l'outil reste), **Échap** finit et revient à la Sélection. Toutes les valeurs d'une famille restent **alignées**, « 0 » au zéro ; glisser une valeur déplace toute la famille. Chaque valeur pilote comme une cote ordinaire (double-clic pour la changer) et passe en référence si elle est en trop. Elles passent sur la pièce (cotes 3D) puis dans la mise en plan.
- **Solveur** qui bouge l'esquisse le moins possible :
  - une cote impossible est refusée, et la barre d'état dit pourquoi ;
  - une cote d'angle reste tenue quand une ligne change de sens en repassant par son sommet ;
  - degrés de liberté réels : esquisse bleue (sous-contrainte) ou blanche (totalement contrainte).
  - ce qui est **blanc ne se glisse pas** à la souris (point, droite, arc, cercle) : il reste sélectionné, rien ne bouge (V1.7.59).
- **Vue d'esquisse** à plat ou dans la vue 3D courante, pièce en transparence, orbite au clic-molette comme en 3D, touche `N` pour revenir à plat ; **jamais de perspective** : inclinée, l'esquisse garde des traits aussi épais qu'à plat (esquisse, construction et pièce bien distincts), pastilles et textes restent droits ; à l'ouverture, la vue **glisse** de la vue 3D jusqu'à l'esquisse à plat, et à la sortie de l'esquisse jusqu'à la vue 3D (de même avec `N` et le cube de vue) ; une esquisse vue presque par la tranche (à plus de 75°) s'ouvre toujours à plat, et **Cadrer** la remet de face ; le cadrage suit le tracé (le centre d'un arc n'en fait pas partie) ; la liste **Esquisses** de l'arborescence suit l'ordre de la timeline (chaque esquisse juste avant la fonction qui l'utilise) ; **Projeter** une arête presque droite exportée en arc géant (STEP de Creo…) donne une ligne ; la roue ⚙ porte les réglages de l'esquisse (Grille 1 mm, À plat, Effacer tout).
- **Paramètres nommés**, **expressions ƒx** (aussi dans les commandes, avec `pi`) et **configurations** (tables de variantes).
  - Dès la 1re lettre, une **liste propose les paramètres** (Entrée insère le nom sans valider le champ).
  - **Conditions** `if(L > 100 ; 5 ; 3)` et **arrondis au pas** `roundmoins(x ; 0,5)`, `roundplus(x ; 5)`.
  - **Clic sur ƒx** : mini-liste des paramètres dans le bandeau de droite, où chaque valeur se **modifie sur place** (nombre ou formule ; Entrée valide, Échap annule). **Clic droit** : liste complète.
  - Les cotes des copies d'une répétition n'y figurent pas : elles suivent l'esquisse d'origine, seule listée (V0.99.21).
  - Une valeur tapée reste acquise, quelle que soit la façon de quitter le champ : Tab va au champ suivant, et le clic qui suit (Valider, une case, l'arbre) agit du premier coup.
  - **La formule reste dans le champ** (`pas_SM_chaud*2`, `nb+1`) et la valeur **suit les paramètres**, en CAO comme en FAO et dans le plan, et dans la valeur d'une **cote 3D** (voir [Cotes 3D](cotes-3d.md#paramètres-et-formules-ƒx)). Taper un nombre retire la formule. La fiche d'un repère validé montre chaque valeur avec sa formule.
- **Paramètre mesuré entre 2 faces** : il **vaut la mesure et suit la pièce** (écart de plans parallèles, entraxe, axe ↔ face, sinon distance mini).
  - Pour le créer : bouton **« + Mesure »** de la fenêtre ƒx Paramètres, puis un clic sur chaque face.
  - Ou, après une mesure `Ctrl+clic` sur 2 faces : bouton **« Créer un paramètre »**, ou petit **ƒx** collé à la cote verte de la vue 3D, qui le crée d'un clic.
  - Il ne se règle pas à la main, mais sert dans les autres valeurs (`Ecart1/2`), qui suivent.
  - 👁 montre les 2 faces et la cote ; ⚠ si une face disparaît.

## Esquisse 3D du mode CAO

V1.21.0. L'icône **Esquisse 3D** du mode CAO ouvre les outils de l'esquisse à plat, utilisables dans l'espace. L'outil simple, pour les bâtis, reste dans la catégorie « Profilés et bâtis » de l'assemblage ([plus bas](#esquisse-3d)). Une esquisse 3D se rouvre toujours avec l'outil qui l'a faite.

- **Le plan** : **Dessus**, **Face** ou **Droite**, dans la petite barre ou sur le repère au bout du tracé. **Sur une face** prend celui d'une face de la pièce. On peut en changer entre deux points.
- **Tracer** : ligne, rectangle, oblong, cercle, polygone, arc, spline, texte, point. Les variantes (2 points, 3 points, tangent…) sont dans la petite barre, avec les valeurs à taper : une valeur tapée devient une cote.
- **Spline** : points de passage ou points de contrôle, dans des plans différents. Clic droit ou `Entrée` pour finir, clic sur le premier point pour la fermer. Choisissez un de ses points pour lui ajouter une **poignée de tangence**.
- **S'accrocher à ce qui existe** (V1.27.0) : extrémités, milieux, centres et traits des **autres esquisses** visibles, à plat ou 3D, et **arêtes de la pièce**. Le trait visé s'allume et son nom s'affiche à côté de la souris.
  - Une esquisse cachée n'accroche pas : montrez-la avec son œil dans l'arbre. Une arête cachée derrière la pièce non plus.
  - **Le tracé suit** (V1.31.1) : un point posé sur un point ou un milieu d'une autre esquisse se déplace avec lui quand le plan ou les cotes de cette esquisse changent. Les points de passage, les tangentes et les répétitions suivent, puis le lissage ou le balayage. Glissez le point ailleurs pour le décrocher. Une accroche n'importe où sur un trait, ou sur la pièce, donne seulement la position du moment : pour suivre, passez par **Projeter**.
  - **Choisir** un de ces éléments, pour une cote, une contrainte ou avec l'outil Sélection, le reprend dans l'esquisse en trait de construction fixe. Il suit sa source quand on rouvre l'esquisse.
  - En assemblage, les arêtes des autres pièces s'accrochent et se reprennent aussi, là où elles sont : elles ne suivent pas.
- **Contraintes** : choisissez les éléments puis la contrainte, ou l'inverse. Coïncident, suivant X, Y ou Z, parallèle, perpendiculaire, colinéaire, égal, symétrie, fixe, **tangence**, **courbure**, coaxial, milieu. Elles tiennent entre deux plans différents. Le panneau du trait choisi les montre ; la croix libère.
- **Cotes** (`D`) : longueur, distance (directe ou le long de X, Y, Z), point à ligne, écart, angle, rayon, diamètre, décalage. Formules ƒx comme partout.
- **Retoucher** : ajuster, décalage (traits d'un même plan), congé, chanfrein. Outil **Sélection** : glissez un point ou un trait.
  - La cote d'un **décalage** pilote toute la chaîne décalée, y compris après enregistrement et réouverture (V1.35.0).
  - Un point **Fixe 🔒** ne se glisse pas : retirez « Fixe » pour le déplacer (V1.35.0).
- **Déplacer un trait** (V1.27.0) : glissez une ligne, une spline, un arc ou un cercle, il se déplace en entier comme dans l'esquisse à plat. Cela marche aussi avec un outil de tracé, tant que rien n'est commencé.
  - Le déplacement se fait dans le plan que vous avez choisi ; sinon dans celui de la forme, ou celui que l'on voit le mieux. Le bandeau dit lequel.
  - Contraintes et cotes tiennent. Un cercle dont le centre est fixe change de rayon.
- **Répétition** (`M`, V1.30.0) : même conduite que dans l'esquisse à plat. Cliquez les formes, réglez dans la petite barre, l'aperçu orange suit, `Entrée` pose la répétition.
  - **Linéaire** : le long de X, Y, Z ou d'une ligne ; **+ 2ᵉ direction** pour une grille. **Circulaire** : autour d'un axe X, Y ou Z passant par l'origine ou par un point choisi, ou autour d'une ligne du tracé. **Symétrie** : plan Dessus, Face ou Droite, passant par l'origine ou par un point choisi, ou plan d'une face de la pièce ; un demi-tracé qui touche le plan devient un seul trait continu.
  - **Répétitions multiples** : avec l'outil, cliquez une copie déjà posée, tout son motif est repris.
  - Les copies **suivent l'original** et servent comme les autres traits, en balayage, en lissage ou pour un bâti. Congé, chanfrein et ajustement se font sur l'original. Une copie ne se glisse pas, mais on peut s'y accrocher.
  - **Double-clic sur une copie** : régler ; un clic sur une copie l'enlève ou la remet. `Suppr` enlève cet exemplaire. **🔓 Détacher** rend les copies indépendantes.
  - Le plan pris sur une face garde la place qu'elle avait au moment du clic.
- **Projeter** reprend une arête de la pièce, ou un trait ou un point d'une autre esquisse, là où il est ; il suit sa source quand on rouvre l'esquisse. **Intersection** pose la coupe d'une face ou de la pièce par le plan choisi ; elle ne suit pas la pièce.
- **Ensuite** : chemin d'un [balayage](fonctions-3d.md), section d'un lissage, ou lignes d'un bâti. La pièce se refait à la fermeture de l'esquisse.
- **Pas repris de l'esquisse à plat** : centre de perçage et cotes ordonnées.

## Esquisse 3D

V1.10.0, cotes en V1.11.0, au doigt en V1.12.0 (voir [Téléphone et tablette](telephone.md)). Des lignes dans l'espace, sans plan de départ, pour dessiner un [bâti en profilés](assemblage.md) d'un seul coup.

- **Ouvrir** : icône **Esquisse 3D** de la catégorie « Profilés et bâtis », en « Assembler » (V1.17.3). **Esquisse** ouvre l'esquisse à plat : sur le plan ou la face sélectionné, sinon sur le plan du dessus.
- **Tracer** : cliquez l'origine ou un point déjà tracé, puis le point suivant. La vue tourne comme d'habitude.
  - Un petit repère suit le bout de la ligne : un clic sur un de ses trois plans (dessus, face, droite) choisit le plan des points suivants.
  - Au clavier : une longueur, `Tab`, un angle, `Entrée`. `X`, `Y` ou `Z` suit un axe, du côté de la souris ; souris immobile, dans le sens positif. Une longueur négative part de l'autre côté.
  - Accroches : points, milieux, n'importe quel point d'une ligne, alignement sur un autre point.
- **Cotes qui tiennent** : une longueur tapée pendant le tracé devient une cote. Outil **Cote** (`D`) pour en ajouter :
  - une ligne puis un clic à côté : sa longueur ; deux points : leur distance ; deux lignes : leur écart si elles sont parallèles, sinon leur angle.
  - Cliquez une valeur pour la changer, glissez-la pour la déplacer, `Suppr` l'efface. Tout le cadre suit et reste d'équerre.
  - La valeur peut être une formule (`larg/2 + 30`) ou un nom (`larg = 1000`), comme partout dans le logiciel.
  - Entre parenthèses : les autres cotes la donnent déjà, elle ne commande rien. Une valeur impossible est refusée et rien ne change.
- **Relations** : **∥** parallèle, **⊥** perpendiculaire, **=** même longueur. Cliquez la ligne modèle, puis celle qui doit suivre. Une ligne tracée le long d'un axe y reste. Le panneau de la ligne choisie montre ce qui la tient ; la croix libère.
- **Couleurs** : blanc, la ligne est tenue ; bleu, elle peut encore bouger.
- **Modifier** : un point se glisse dans le plan choisi, sans jamais défaire une cote. Un clic sur une ligne la choisit : longueur, trait de construction, effacer. Un second clic en fait partir une autre ligne.
- **Retrouver** : l'esquisse 3D est dans l'arbre et dans l'historique ; double-clic pour la rouvrir. Depuis la V1.12.1, l'arbre la montre aussi en « Assembler » et quand vous êtes entré dans le bâti : le double-clic y ramène et l'ouvre. Elle ne recalcule jamais la pièce.
- **Hauteur d'une traverse** : tracez un trait de **construction** de cette hauteur au pied du montant, puis partez de son bout. Le montant reste d'une seule pièce.
- **Charnière** (V1.15.0) : bouton de la barre pour tracer une droite entre le montant fixe et celui de la porte ; elle est violette, en tirets. Sa distance au montant n'a pas à être juste : le [bâti](assemblage.md) la calcule. Une ligne déjà tracée devient une charnière dans le panneau.
  - Tracez ensuite le contour de la porte à l'intérieur de l'ouverture, sans toucher les lignes du cadre. Il peut partir d'un bout de la charnière : le montant de la porte de ce côté est alors ajouté.
  - Sans contour, la porte remplit l'ouverture. Deux droites, une près de chaque montant : deux vantaux.
- **Le bâti suit** (V1.13.1) : à la fermeture de l'esquisse 3D, le [bâti](assemblage.md) fait de ses lignes est recalculé. `Ctrl+Z` annule cette mise à jour. Une nouvelle esquisse n'entre pas toute seule dans un bâti existant : cochez-la dans « Bâti en profilés ».
- **Limites** : le bâti suit à la fermeture de l'esquisse, pas au changement d'un paramètre ƒx tant qu'elle n'est pas rouverte puis refermée ; pas d'accroche aux pièces déjà posées. Un fichier réenregistré par une version plus ancienne perd son esquisse 3D (le bâti reste).

---

[← Téléphone et tablette](telephone.md) · [Sommaire du manuel](README.md) · [Fonctions 3D →](fonctions-3d.md)
