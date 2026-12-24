# ConceptCAD

**CAO paramétrique, assemblage, FAO, mise en plan et rendu, dans le navigateur.** Sur PC comme sur téléphone : rien à installer, pas de compte. En français ou en **anglais**.

*Also in English: click the **FR / EN** button at the top right of the app.*

[![▶ Lancer ConceptCAD dans le navigateur](https://img.shields.io/badge/%E2%96%B6%20Lancer%20ConceptCAD-dans%20le%20navigateur-2ea44f?style=for-the-badge)](https://bobfredgard.github.io/ConceptCAD/)

*Plusieurs thèmes au choix*
<img width="3840" height="3240" alt="1" src="https://github.com/user-attachments/assets/e00ddd64-ab90-471a-9af4-16695fe8a17c" />

[![⬇ Version autonome, sans Internet](https://img.shields.io/badge/%E2%AC%87%20Version%20autonome-sans%20Internet-1f6feb?style=for-the-badge)](https://www.dropbox.com/scl/fi/sne7f5a9y8dr659b2xrow/ConceptCAD-autonome.html?rlkey=fgd0w1r5816ake50vxtd4fnuj&dl=0)
[![⬇ Application Windows](https://img.shields.io/badge/%E2%AC%87%20Application-Windows-1f6feb?style=for-the-badge)](https://github.com/BobFredGard/ConceptCAD/releases/latest/download/ConceptCAD-Windows-setup.exe)
[![⬇ Application Mac](https://img.shields.io/badge/%E2%AC%87%20Application-Mac-1f6feb?style=for-the-badge)](https://github.com/BobFredGard/ConceptCAD/releases/latest/download/ConceptCAD-Mac.dmg)

Ou installez-le depuis le site, dans Chrome ou Edge : icône d’installation de la barre du haut (ou de la barre d’adresse). Il a sa fenêtre et son icône, et il marche sans Internet ([Démarrage](docs/manuel/demarrage.md#installer-depuis-le-site)).

Version actuelle : **V1.41.4** · [Nouveautés](CHANGELOG.md) · [Manuel](docs/manuel/README.md) · [Exemples](Exemples)

> **V1.41.4 : pièce préparée pour la FAO dès l'ouverture** — la préparation qui retardait le premier « Tout régénérer » démarre dès l'ouverture de la pièce, et la ligne d'état annonce « pièce prête pour le calcul des parcours ».

<details>
<summary><b>Nouveautés des versions précédentes</b> (cliquer pour déplier)</summary>

> **V1.41.3 : première régénération FAO plus courte** — après l'ouverture d'une pièce, le premier « Tout régénérer » attendait 5 à 6 s la préparation de la pièce avant de lancer ses calculs. Cette préparation se fait maintenant dès l'entrée dans l'atelier FAO. Les parcours sont les mêmes.
>
> **V1.41.2 : chronomètre des régénérations FAO** — après « Tout régénérer » ou la régénération d'une seule opération, la ligne d'état en bas de l'écran affiche le temps passé, du clic au tracé final.
>
> **V1.41.1 : « Tout régénérer » plus court sur les grandes pièces** — les contours qui suivent une Finition 3D préparent leur calcul pendant qu'elle tourne encore, au lieu d'attendre qu'elle ait fini ; la Finition 3D elle-même se calcule plus vite et occupe plus de cœurs. Sur une grande pièce : environ 38 → 31 s. Les parcours sont strictement les mêmes, rien à régénérer.
>
> **V1.41.0 : Finition 3D jusqu'à l'arête partout, décalages dans l'onglet Finition** — en brut restant, la mince épaisseur laissée par l'ébauche contre une paroi est vue où qu'elle tombe : la boule ne s'arrête plus avant l'arête d'un seul côté. Et sans passe de finition, l'onglet Finition permet de laisser une épaisseur sur les parois et sur le fond.
>
> **V1.40.2 : temps d'usinage, hélices et spirales à pleine avance** — le ralentissement estimé ne vaut plus qu'à l'entrée d'un rayon, après une droite ou une longue courbe ; une hélice ou une spirale continue garde l'avance indiquée. Les programmes ne changent pas.
>
> **V1.40.1 : ouverture d'une grande pièce moins gourmande** — la recherche des trous à percer ne réveille plus seize cœurs pour un tiers de seconde de calcul : la pointe de mémoire à l'ouverture passe de 8 Go à 4 Go sur une grande pièce, sans rien perdre en temps.
>
> **V1.40.0 : temps d'usinage plus proche de la réalité, opération en cours éclairée** — l'estimation, la simulation et le pupitre ralentissent maintenant l'avance de moitié dans les rayons et la font remonter progressivement sur 30 mm (deux réglages dans l'onglet Temps du posage). Pendant la simulation, l'opération en cours est surlignée en orange dans l'arbre. Les programmes ne changent pas.
>
> **V1.39.1 : Finition 3D plus rapide sur plusieurs cœurs** — les cœurs qui aident reçoivent la préparation du premier au lieu de la refaire : ils sont prêts en même temps que lui, pèsent trois fois moins en mémoire et sont jusqu'à sept. Sur une grande pièce, la finition passe de 20 s à 15 s ; sur une pièce moyenne, de 6 s à 4 s. Le parcours est strictement le même.
>
> **V1.39.0 : onglet Finition pour la poche à îlots** — parois et fond en nombre de passes × épaisseur, fraise de finition, mesure avant la dernière passe, ébauche seule ou finition seule : le même onglet que le Contour, le Trochoïdal et l'Ébauche 3D.
>
> **V1.38.9 : programme Siemens et contrôle de cote** — en plan incliné, la broche ne redescend plus au début du programme avant le premier outil ; la correction mesurée suit bien les deux parois de l'angle de départ d'un contour fermé.
>
> **V1.38.6 et V1.38.8 : flèches d'entrée et de sortie sur les parcours** — deux flèches 3D par opération : vers le bas quand l'outil descend au début, vers le haut quand il la quitte, de la couleur de leur trait ; dans la simulation, chaque trait a une couleur nette ([FAO](docs/manuel/fao.md#simulation-32-et-g-code)).
>
> **V1.38.7 : les réglages d'usinage répondent tout de suite** — dans l'onglet Finition comme ailleurs, le panneau s'affiche avant le redessin des tracés. Correction d'un défaut des V1.38.2 à V1.38.4 : une finition liée à une ébauche 3D calculée avec ces versions est à régénérer.
>
> **V1.38.5 : touche M01 comme sur la machine** — aux pupitres Fagor et Siemens, l'arrêt optionnel est éteint au premier usage, puis votre choix est gardé ; un M01 passé sans arrêt est signalé à l'écran ([FAO](docs/manuel/fao.md#pupitre-simulé-fagor-et-siemens)).
>
> **V1.38.3 : application Mac fabriquée sur notre Mac** — la livraison ne dépend plus de la file d'attente de GitHub ; l'application elle-même ne change pas.
>
> **V1.38.2 et V1.38.4 : ébauche 3D, un cœur par niveau** — avec une fraise torique ou boule en Escargot, chaque niveau est calculé par un cœur différent : 20 à 30 % de temps en moins, même parcours ([FAO](docs/manuel/fao.md)).
>
> **V1.38.1 : approche plus sûre en incliné** — au Siemens 3+2, après un pivotement du plateau, la fraise va droit au-dessus de l'entrée au lieu de repasser par la fin de l'opération précédente.
>
> **V1.38.0 : plans inclinés au pupitre Siemens** — les programmes 3+2 (CYCLE800) sont montrés et contrôlés : la fraise s'incline autour de la pièce, rapides dans la matière et collisions sont signalés à leur ligne ([FAO](docs/manuel/fao.md#pupitre-simulé-fagor-et-siemens)).
>
> **V1.37.1 : approche plus sûre au Siemens** — après chaque changement d'outil, la fraise se place en X Y tout en haut, puis descend droit en Z au plan de sécurité, en fraisage comme en perçage.
>
> **V1.37.0 : pupitre Siemens simulé** — sur un posage Siemens, FAO → **Pupitre** ouvre un écran 840D : programmes de ConceptCAD et de Fusion, paramètres R modifiables à l'arrêt, et des pièges propres au Siemens signalés, comme une longueur d'outil oubliée (D0) ([FAO](docs/manuel/fao.md#pupitre-simulé-fagor-et-siemens)).
>
> **V1.36.0 : pupitre Fagor simulé** — FAO → **Pupitre** : l'écran et les boutons du Fagor 8065 à côté de la pièce. Il joue **le vrai programme, ligne par ligne**, celui de ConceptCAD ou un fichier du disque, et signale les soucis avant la machine : rapide dans la matière, broche arrêtée, outil absent, code inconnu, course dépassée ([FAO](docs/manuel/fao.md#pupitre-simulé-fagor-et-siemens)).
>
> **V1.35.14 : mesurer et corriger, sur les parois et sur le fond** — au Contour, au Trochoïdal, à l'Ébauche 3D et à la Poche adaptative : après la première passe de finition, **le programme s'arrête**, vous mesurez, vous entrez l'écart dans une variable de la machine, et les passes suivantes en tiennent compte. **Une variable pour les parois, une autre pour le fond**. Et le dernier tour de la **Poche adaptative** finit bien toute la paroi ([FAO](docs/manuel/fao.md)).
>
> **V1.35.12 : un seul onglet Finition** — le même pour le Contour, le Trochoïdal, l'Ébauche 3D et la Poche adaptative : ébauche puis finition, ou l'une des deux ; la fraise de finition ; puis **les parois et le fond, chacun avec son nombre de passes et l'épaisseur par passe**. L'ébauche laisse d'elle-même ce qu'il faut ([FAO](docs/manuel/fao.md)).
>
> **V1.34 et V1.35 : thèmes cartoon et grande passe de vérification.** Deux thèmes **cartoon** (Feutre noir, Bande dessinée), clairs ou sombres. Puis une passe complète sur l'application : usinage plus sûr (plus de rapide dans la matière en **Trochoïdal** et en **Géodésique**, contrôle des collisions juste pour les forets), **coque de Maillage** à la bonne épaisseur, **déplié de tôle** fiable, cotes de plan qui ne changent plus d'arête, mémoire des gros STEP rendue. **V1.35.5** finit la liste : un seul `Ctrl+Z` après une modification de paramètre sur une grosse pièce, `Ctrl+Y` gardé après une répétition d'assemblage abandonnée, peau du Maillage qui touche vraiment ses points, message clair quand on clique un chant en tôlerie, taraud dessiné comme un vrai taraud ([Nouveautés](CHANGELOG.md)).
>
> **V1.35.13 et V1.35.15 : ébauche 3D deux fois plus courte à calculer** — « Tout régénérer » sur une grande pièce : 100 → 47 s, avec exactement les mêmes parcours ([FAO](docs/manuel/fao.md)).
>
> **V1.35.10 et V1.35.11 : contrôle de cote, ébauche ou finition seule** — Contour : la finition en deux tours ; après le premier, **le programme s'arrête** (M1, ou M0 au choix), vous mesurez, vous entrez l'écart dans **une variable de la machine** (R50 Siemens, P150 Fagor), et le dernier tour se fait avec cette correction, qui peut être gardée pour une série. Onglets Finition du Contour, du Trochoïdal et de l'Ébauche 3D : choix **Ébauche seule** / **Finition seule**, et un **arrêt optionnel M1** entre les deux quand tout se fait ([FAO](docs/manuel/fao.md)).
>
> **V1.35.9 : Trochoïdal, onglet Finition** — parois en un ou plusieurs tours, **fond repris à la cote**, paliers en Z, et une **fraise de finition** au choix (opération « Finition du trochoïdal » juste après) ([FAO](docs/manuel/fao.md)).
>
> **V1.35.7 : Trochoïdal « paroi finie au passage » d'un seul trait, coins compris** — la fraise attaque par la paroi, fait l'arc, puis longe l'autre paroi, sans revenir sur ses pas ; dans un coin, elle suit la paroi une seule fois ([FAO](docs/manuel/fao.md)).
>
> **V1.26 à V1.32 : en anglais, et des esquisses plus rapides à tracer.** Toute l'interface passe en **anglais** d'un clic, et le français reste la langue de départ. Dans l'esquisse à plat comme en 3D : **répétitions** en ligne, en grille, autour d'un centre ou en miroir, et accroches aux arêtes de la pièce et aux autres esquisses. L'esquisse 3D suit les esquisses où elle est accrochée, et le **lissage** se guide avec des courbes choisies une par une ([Esquisse](docs/manuel/esquisse.md), [Fonctions 3D](docs/manuel/fonctions-3d.md)).
>
> **V1.33 : Ébauche 3D, Trochoïdal « paroi finie au passage »** — comme dans Fusion, chaque passe qui débourre finit la paroi qu'elle touche, sans tour complet à la fin du niveau ([FAO](docs/manuel/fao.md)).

> **V1.14 à V1.25 : tôlerie, formes libres, portes et page 3D.** La forme 3D devient une **tôle pliée** avec son déplié, un **lissage** relie plusieurs sections, un **maillage** donne des formes libres. Le bâti en profilés reçoit ses **portes**, ses **vitres** et son plateau. Au RENDU : la **Vitrine** et la **page 3D** à poser sur un site ([Tôlerie](#tôlerie-et-dépliés), [Fonctions 3D](docs/manuel/fonctions-3d.md), [RENDU](docs/manuel/rendu.md)).

> **V1.12.0 : l'esquisse 3D, pour tracer un bâti dans l'espace.** On trace les lignes directement en 3D, un petit repère à trois plans au bout de chaque ligne, on les cote, et chaque ligne devient un profilé Rexroth ou FlexLink, avec équerres, pieds et liste de coupe. Une cote change : le cadre suit. Sur PC comme au doigt sur téléphone ([Esquisse 3D](#esquisse-3d-et-bâtis-en-profilés)).

> **V1.6 à V1.9 : usinage et gros fichiers.** Opération **Trochoïdal** à pleine profondeur, **chanfreins auto**, brut repris d'un autre posage, finition et ébauche 3D aidées par la **carte graphique** ; très gros STEP triés avant l'import, congés et suppressions de faces plus rapides, cotes du plan qui retrouvent leurs références ([FAO](docs/manuel/fao.md), [Assemblage](docs/manuel/assemblage.md)).

> **V1.5.0 : les grands assemblages s’ouvrent et se mettent en plan vite.** Les images des pièces sont retrouvées à chaque ouverture, avec leurs formes exactes : plus de pièces rejouées. La vue d’un assemblage se calcule pièce par pièce sur tous les cœurs, et les vues du plan sont gardées dans le fichier : le PLAN s’affiche aussitôt si rien n’a changé. Une barre défile pendant l’ouverture d’un gros fichier. Sur un assemblage de 161 pièces : ouverture 49 s → 1,3 s, PLAN 82 s → instantané après enregistrement. Et aussi : chanfrein contre une paroi sans trou, arêtes d’un congé ou d’un chanfrein bien visibles en modification ([Assemblage](docs/manuel/assemblage.md), [Plan](docs/manuel/plan.md)).

> **V1.4.0 : des chanfreins comme usinés, des mesures justes partout.** Un chanfrein qui bute sur une paroi s’arrête là où la fraise à chanfreiner se dégage, avec l’empreinte de la fraise au bout ; les chanfreins restent en vraies surfaces (plans, cônes), donc les mesures perpendiculaires aux faces marchent aussi en assemblage et sur un STEP. Et aussi : projeter une face entière dans une esquisse, gros STEP rapides en assemblage, perçage montré en rouge avec son outil, filetage à la fraise des trous taraudés, point de départ choisi en faisant glisser la fraise ([Fonctions 3D](docs/manuel/fonctions-3d.md), [FAO](docs/manuel/fao.md)).

> **V1.3.0 : le tournage.** Posage Tour dans la FAO : dressage, chariotage, finition, perçage, intérieur, gorges, filetage, tronçonnage, reprise de la 2e face et perçages hors axe à l’axe C, avec les programmes Fagor 8065 et Siemens 840D ; onglets Fraisage / Tournage dans le ruban FAO ([FAO](docs/manuel/fao.md)).
>
> **V1.2.0 : quatre interfaces du futur.** Habitacle, Table holographique, Plan vivant et Goutte : quatre allures et dispositions nouvelles pour toute l’application (CAO, FAO, assemblage, PLAN), au choix dans le menu 🎨 › Interfaces du futur ([Apparence](docs/manuel/interface.md)).
>
> **V1.1.0 : les cotes 3D et la cotation automatique.** Chaque fonction pose ses cotes sur la pièce, et chaque cote pilote la pièce ([Cotation automatique](#cotes-3d-et-cotation-automatique)).

> **V1.0.0, la première version stable.** Les programmes d'usinage ont été essayés sur une vraie machine, une **Fagor 8065**. Les dernières versions n'ont corrigé que de tous petits défauts relevés pendant ces essais.

</details>

## De l'idée à la pièce usinée

Un seul logiciel et un seul fichier `.conceptcad` pour tout le parcours :
1. **CAO** : dessiner la pièce ;
2. **Assemblage** : la monter avec les autres ;
3. **FAO** : l'usiner ;
4. **PLAN** : la mettre en plan ;
5. **RENDU** : en faire une belle image.

Une cote change : le solide, les parcours d'outil et les plans suivent.

## Les menus

![Le ruban de l'espace CAO, avec la liste « Créer » ouverte : chaque fonction, son raccourci et son épingle](docs/captures/cao-menus.png)

- **Bandeau du haut** :
  - les quatre espaces **CAO**, **FAO**, **PLAN** et **RENDU** ;
  - annuler, rétablir et les fichiers (nouveau, ouvrir, récents, enregistrer, dossier de projets) ;
  - la **recherche de commandes** (`Ctrl+K`), **Régénérer**, le nom du document et la version ;
  - les couleurs 🎨 et la **langue FR / EN**.
- **Ruban** propre à chaque espace, rangé en groupes comme dans Fusion 360 :
  - le **nom d'un groupe** (Créer ▾, Modifier ▾…) ouvre la liste de toutes ses fonctions, avec leur raccourci clavier ;
  - l'**épingle 📌** choisit celles qui restent aussi dans le ruban.
- **Arborescence** à gauche (Modèle, Usinage, Plan), **panneau Paramètres** flottant à droite, **timeline** en bas de la vue 3D.

| Espace | Groupes du ruban |
|---|---|
| **CAO** | Esquisse · Créer · Construire · Modifier · Ensembles · Fichier · Composants · Profilés et bâtis |
| **Assemblage** (bouton Assembler) | Modéliser · Composant · Occurrence · Relations · Répétition · Inspecter · Depuis corps · Normalisés · Profilés · Bâti · Aimants · Insérer |
| **FAO** | Mode (Fraisage / Tournage) · Posage · Limites · Opérations ou Tournage · Simulation · Calcul · Export |
| **PLAN** | Planches · Vues · Dessin · Cotes · Filigrane · Tolérances · Axes · Sortie |
| **RENDU** | Atelier en plein écran : moteur, ambiance, fond et sol, appareil photo, image finale |

Autres repères :
- **Partout** :
  - **Ctrl+Z / Ctrl+Y** annule et rétablit dans tous les espaces ;
  - un **clic long** liste tout ce qui est sous la souris, même caché.
- **Recalcul** : il se fait en arrière-plan, et la vue continue de tourner.
- **Langue** : français ou **anglais**, changée sur le champ et gardée pour la fois suivante. Les fichiers sont les mêmes dans les deux langues ; le manuel est en français.
- **Apparence** :
  - **cinq thèmes** de couleurs, **quatre interfaces du futur** (Habitacle, Table holographique, Plan vivant, Goutte) et **quatre thèmes cartoon** (feutre noir et bande dessinée, clairs ou sombres : la pièce peinte puis repassée au feutre) ;
  - **quatre styles d'icônes** ;
  - des **fiches illustrées** qui s'animent au survol des icônes.

![La même interface en anglais : plaque à perçages, arbre et ruban traduits](docs/captures/interface-anglais.png)

Manuel : [Interface](docs/manuel/interface.md) · [Souris, clavier et doigts](docs/manuel/raccourcis.md)

## CAO

![Espace CAO : plaque à perçages taraudés, lamés et fraisés](docs/captures/cao-percages.png)

- **Esquisses** contraintes et cotées : le bandeau de choix guide le tracé, comme dans Fusion 360. On y trouve lignes, rectangles, cercles, arcs tangents, oblongs, splines et **texte** (toutes les polices). Le tracé s'accroche aux **arêtes de la pièce** et aux **autres esquisses**, à plat ou 3D, sans passer par Projeter (V1.28.0). Des formes s'y **répètent**, à plat comme en 3D ([voir plus bas](#répétitions-dans-les-esquisses)).
- **Esquisse 3D** : les outils de l'esquisse à plat, dans l'espace (V1.21.0) : lignes, arcs, cercles, **splines**, congés, contraintes (tangence, courbure, symétrie…) et cotes. Elle s'accroche aux **arêtes de la pièce** et aux **autres esquisses**, et ses traits se glissent à la souris (V1.27.0) ; quand ces esquisses changent, elle suit (V1.31.1). Elle sert de chemin à un **balayage** ou de section à un **lissage**. En assemblage, l'outil simple pour un bâti en profilés ([voir plus bas](#esquisse-3d-et-bâtis-en-profilés)).
- **Maillage** (forme libre, V1.22.0) : une peau lisse tendue sur une cage de points que l'on déplace dans la vue, comme les formes de Fusion 360. Symétrie, plis vifs, coque creuse ; le résultat est un vrai solide, qui se perce et se découpe comme les autres.
- **Paramètres et formules** (ƒx) dans tous les champs : CAO, FAO et plan.
- **Fonctions à historique** :
  - extrusion, révolution, balayage et **lissage** guidé par des courbes ([voir plus bas](#lissage-et-courbes-guides)) ;
  - **perçages** lisses, lamés, fraisés et taraudés, aussi sur un cylindre ;
  - rainure de clavette et **gorge de joint torique** automatiques ;
  - **congés exacts**, à rayon constant ou variable, **congé 3 faces** (le dessus d'une nervure devient un arrondi), et chanfreins ; un chanfrein qui bute sur une paroi s'arrête où la **fraise à chanfreiner** se dégage, comme usiné ;
  - **tôlerie** : la forme 3D devient une tôle pliée, avec son déplié (DXF ou vue du plan), des dents d'assemblage et un fond détaché en option ([voir plus bas](#tôlerie-et-dépliés)) ;
  - coque, dépouille, filetage, scission, déplacement ou suppression de faces ;
  - **répétitions** linéaires, en grille, circulaires, en symétrie ou suivant un profil.
- **Géométrie de construction** : plans, axes, points, repères.
- **Mesure** entre faces, plans et axes, perpendiculaire aux faces même sur une pièce importée en STEP ou passée en surfaces libres.
- **Timeline** façon Fusion 360 : on glisse une fonction, on revient en arrière, et la pièce se recalcule en arrière-plan.
- **Cotes 3D pilotantes**, comme dans Inventor : on cote sur la pièce, la cote change l'esquisse, l'extrusion ou le perçage ; tolérances, références, cercles de trous à la norme ISO, et reprise dans la mise en plan.
- **La pièce qui propose** : après chaque fonction, la suite probable en une touche (« Même congé R4 sur les 3 autres coins », « Arrondir les 4 coins de la poche · R3 »), ou une demande écrite (« 4 trous M6 à 10 du bord »).
- **Lentilles** : une loupe posée sur la pièce montre, dessous seulement, l'intérieur, les passes de la FAO, le trait coté ou la vraie matière.
- **Échanges de fichiers** :
  - import **STEP**, **IGES** et STL ;
  - export STEP, STL, OBJ et **FreeCAD** ;
  - assemblage complet vers un dossier.

Manuel : [Esquisse](docs/manuel/esquisse.md) · [Fonctions 3D](docs/manuel/fonctions-3d.md) · [Cotes 3D](docs/manuel/cotes-3d.md) · [La pièce qui propose](docs/manuel/piece-propose.md) · [Lentilles](docs/manuel/lentilles.md) · [Fichiers](docs/manuel/fichiers.md)

## Cotes 3D et cotation automatique

![L'exemple Perçages avec ses 19 cotes 3D posées automatiquement : hauteurs, entraxes, Ø de perçage, trous avec profondeur, lamage et filetage, congé et chanfrein](docs/captures/cotes3d-piece.png)

- **Cotation automatique** : à chaque nouvelle fonction, ses cotes se posent toutes seules sur la pièce — hauteur d'une extrusion, trou entier d'un perçage (« 6× Ø9 ↧15 EQS / ⌵Ø18,4 × 90° »), rayon d'un congé, Ø de perçage et angles d'une répétition circulaire, cotes reprises de l'esquisse. Sur une pièce déjà faite : clic droit sur une fonction → « 📐 Poser ses cotes 3D ».
- **Les cotes pilotent la pièce**, comme dans Inventor : double-clic sur la valeur, on tape un autre nombre, l'esquisse ou la fonction change et la pièce glisse vers sa nouvelle forme. Entre parenthèses : cote de référence, qui ne pilote rien.
- **Tout ce que fait la mise en plan**, sur la 3D : tolérances, références A / B, rugosité, cadres de tolérance géométrique, cote encadrée ou d'inspection, cercles de trous à la norme ISO (EQS, ⌖ Localisation).
- **Sur le plan**, un clic (« Cotes 3D ») : les cotes arrivent dans les vues où elles se lisent, rangées sans se chevaucher.

![La même bride sur le plan : cotation de perçage complète avec EQS, cadre ⌖ Ø0.1 A B, Ø de perçage et angles encadrés](docs/captures/cotes3d-plan.png)

Manuel : [Cotes 3D](docs/manuel/cotes-3d.md)

## Répétitions dans les esquisses

![Esquisse à plat : une grille de quatre cercles répétée six fois autour du centre, avec l'aperçu orange et la barre de réglages](docs/captures/esquisse-repetition.png)

- **En ligne, en grille, autour d'un centre ou en miroir** : touche `M`, un clic sur la forme, et l'aperçu orange suit les réglages. `Entrée` pose la répétition.
- **Répétitions multiples** : un clic sur une copie reprend tout son motif. Une grille peut tourner autour d'un centre, puis passer en miroir.
- **Les copies suivent l'original** : une cote, un congé ou un déplacement, et toutes changent. La quantité et le pas acceptent les formules ƒx.
- **Retouches** : double-clic sur une copie pour changer les réglages, et on enlève ou remet un exemplaire d'un clic.
- **Dans l'esquisse 3D aussi** : suivant X, Y, Z ou une ligne, autour d'un axe, ou de l'autre côté d'un plan ou d'une face.

Manuel : [Esquisse](docs/manuel/esquisse.md)

## Lissage et courbes guides

![Lissage d'une trémie : deux sections rectangulaires reliées par quatre courbes guides, vertes dans la vue](docs/captures/lissage-guides.png)

- **Relier des sections** : une forme lisse tendue entre deux contours fermés ou plus, dessinés sur des plans différents ; en matière ou en découpe.
- **Courbes guides** : la surface suit des lignes, des arcs ou des splines d'une section à l'autre. Une seule tire un côté ; quatre pilotent toute la forme.
- **Choisies une par une** dans la vue : orange = disponible, vert = prise. Une même esquisse, à plat ou 3D, peut en porter plusieurs.
- **Tout suit** : une section ou une guide change, la forme se recalcule.

Manuel : [Fonctions 3D](docs/manuel/fonctions-3d.md)

## Tôlerie et dépliés

![Le déplié d'un bac en tôle : contour, lignes de pli avec angle et rayon, dimensions du flan](docs/captures/tolerie-deplie.png)

- **De la forme pleine à la tôle** : on clique la face qui reste à plat et les faces à laisser ouvertes ; épaisseur, rayon de pli et jeu des fentes au choix.
- **Déplié** : la tôle à plat avec ses lignes de pli, ses angles et ses dimensions, en **DXF** pour la découpe ou sur un **plan**, seul ou avec les autres vues.
- **À souder** : dents d'assemblage le long des bords, fond détaché, parois en plusieurs morceaux ; chaque morceau a son déplié.
- **Une tôle importée en STEP** est reconnue, avec son épaisseur, et se déplie aussi.

Plis droits seulement : pas de formes embouties ni de tôles roulées.

Manuel : [Fonctions 3D](docs/manuel/fonctions-3d.md) · [PLAN](docs/manuel/plan.md)

## Esquisse 3D et bâtis en profilés

![Esquisse 3D d'un bâti : lignes dans l'espace, cotes, et la longueur passée de 1000 à 1200](docs/captures/esquisse3d.png)

- **Tracer dans l'espace** (bouton Esquisse, puis **3D**) : on choisit le plan dessus, face ou droite au bout de la ligne, ou on suit un axe ; on clique, ou on tape une longueur et un angle.
- **Coter** : longueur, distance, écart suivant un axe, angle ; parallèle, perpendiculaire, même longueur ; formules ƒx. Une valeur change, le reste du cadre suit.
- **Construire** : **Bâti en profilés** pose un profilé sur chaque ligne, avec les équerres, les pieds et les raccords articulés des lignes inclinées.
- **Deux marques** : **Bosch Rexroth** et **FlexLink** (34 profilés et 171 accessoires).
- **Portes** : une droite « Charnière » entre deux montants, et la porte se place toute seule, avec ses charnières, sa serrure, sa poignée et les bons jeux. Ou l'icône « Portes » : un clic dans une ouverture du bâti. Un ou deux vantaux, égaux ou non, Rexroth et FlexLink.
- **Plateau** : posé d'un clic sur le dessus du bâti, épaisseur et débord au choix ; il suit le contour et les changements du bâti.
- **Vitres** : plexiglas ou polycarbonate dans les rainures, coins découpés autour des équerres, dimensions dans la liste de coupe. Portes et vitres sont dans l'arbre : matière et options pour une porte ou pour tout le bâti.
- **Liste de coupe** à enregistrer, longueurs et masse des profilés.

Le contrôle porte sur la géométrie, pas sur la résistance. Le bâti suit tout seul quand on ferme l'esquisse 3D modifiée.

Manuel : [Esquisse](docs/manuel/esquisse.md) · [Assemblage](docs/manuel/assemblage.md)

## Assemblage

<img width="1920" height="1080" alt="1" src="https://github.com/user-attachments/assets/0b4f3081-757d-484e-b730-92943895d7a7" />
<img width="1920" height="1080" alt="image" src="https://github.com/user-attachments/assets/e775dd9d-c943-4608-9c59-574f40386ff3" />

- **Tout est composant**, comme dans Fusion 360 : pièces, sous-ensembles, fichiers liés ou dérivés, à n'importe quelle profondeur.
- **Attraper une pièce** au clic gauche : elle suit la souris, dans la limite de ses liaisons, et les pièces liées bougent avec elle.
- **Isoler** un composant, ou garder plusieurs **variantes d'affichage**, choisies vue par vue dans la mise en plan.
- **Relations entre faces** : face contre face, cylindre dans cylindre, tangente, angle, parallèle. Elles sont gardées dans un historique d'étapes qu'on peut modifier.
- **Dessiner d'après les autres pièces** :
  - projeter leurs arêtes, ou une face entière d'un clic, dans une esquisse ;
  - extruder ou percer **jusqu'à** une de leurs faces, arêtes ou sommets, avec un décalage + / −.
- **Normalisés**, posés d'un clic dans tous les trous identiques :
  - vis ISO et ANSI, **vis épaulées**, bouchons, goupilles, clavettes, rondelles ;
  - douilles Ensat, joints toriques, quadrilobes et racleurs ;
  - **engrenages** à vraie développante : roue, couronne, crémaillère, paire au bon entraxe.
- **Gros STEP** insérés sans long blocage ; pour les très gros, une fenêtre avec maquette 3D fait choisir ce qu'on garde avant l'import. Pièces masquées, colorées, transparentes ou supprimées depuis l'arbre.
- **Profilés aluminium** Rexroth et FlexLink, leurs accessoires, et **bâti** construit d'un coup depuis des dimensions ou une [esquisse 3D](#esquisse-3d-et-bâtis-en-profilés).
- **Aimants** réels avec leurs lignes de champ.
- **Liaisons animées**, interférences, masse et centre de gravité.

Manuel : [Assemblage](docs/manuel/assemblage.md)

## FAO

![Espace FAO : programme complet taillé dans le brut, avec l'outil réel](docs/captures/fao-simulation.png)
<img width="1920" height="1080" alt="1" src="https://github.com/user-attachments/assets/de37d709-c522-429b-97ca-d59a566261c9" />
<img width="1920" height="1080" alt="2" src="https://github.com/user-attachments/assets/62479a0a-4410-4c53-a308-43f16214ff06" />

- **Posages** : repère d'usinage sur un des 27 points du brut ou du modèle. Brut en boîte, en cylindre, en vrai corps, ou **résultat d'un autre posage**. Usinage **3+2**.
- **Opérations** :
  - Surfaçage, Contour, Découpe 3 tailles et Chanfrein, avec les **chanfreins auto** ;
  - **Poches-îlots** : vide une poche autour de ses îlots en suivant les parois, avec une seule entrée par niveau ;
  - **Trochoïdal** : poches et rainures à pleine profondeur ;
  - **Fraisage auto** : ébauche et finitions posées en un clic, un outil par opération ;
  - **Perçage**, avec la gamme automatique des trous reconnus sur le modèle, une profondeur à la pointe, le volume de l'outil montré en rouge, et le **filetage à la fraise** des trous taraudés ;
  - **Ébauche 3D** (Escargot, Contours, brut restant), **Finition 3D** à crêtes constantes, **Finition parois** et Géodésique ;
  - **Répétition** d'opérations.
- **Sans les détails** : une case pour usiner comme si les perçages, les chanfreins ou certaines poches n'existaient pas.
- **Brut restant** : une opération n'enlève que la matière laissée par les précédentes.
- **À la bonne cote** : on tape l'écart mesuré sur la pièce, et l'opération se corrige.
- **Point de départ** choisi en faisant glisser la fraise sur la pièce.
- **Liaisons soignées** :
  - entrées et sorties en arc ;
  - congés en **G2 / G3** ;
  - la fraise reste en bas d'un niveau à l'autre ;
  - plus de rapides dans le vide.
- **Simulation** de la matière enlevée, avec l'outil réel et le vrai brut, une couleur par outil, contrôle des collisions et temps estimé. Chaque passe est aussi **vérifiée contre la forme de la pièce** à la fin du calcul.
- **G-code Siemens 840D et Fagor 8065**, avec usinage grande vitesse HSC sur la Fagor. Les essais sur machine ont été faits sur une **Fagor 8065**.
- **Tournage** (onglet Tournage du ruban FAO) : profil lu sur le modèle, dressage, chariotage, finition, perçage, alésage, gorges, filetage, tronçonnage, reprise de la 2e face, perçages hors axe à l'axe C ; simulation de la barre, programmes Fagor 8065 T et Siemens 840D T.
- Les calculs se répartissent sur **les cœurs du processeur**, et la **carte graphique** aide l'ébauche et la finition 3D (Chrome et Edge, carte compatible).

Manuel : [FAO](docs/manuel/fao.md)

## PLAN

<img width="1920" height="1080" alt="3" src="https://github.com/user-attachments/assets/91c1d94c-f159-4308-b191-a6ce34b57b77" />

- **Planches** A4 à A0, cartouche dessiné, nomenclature.
- **Vues aux arêtes exactes**, calculées sur plusieurs cœurs : face, projections, ISO, caméra, auxiliaire, **coupe** (même brisée), détail, coupe locale. On peut aussi importer un DXF.
- **Cotes qui suivent la pièce** : Ø, longueurs, angles, perçages cotés automatiquement, ordonnées, notes. Le bout d'une cote se glisse pour la raccrocher ailleurs.
- **Assemblages** : bulles automatiques, colonnes de la nomenclature au choix, une hachure par pièce.
- **Tolérances et marques** :
  - tolérances géométriques ISO 1101 et références ISO 5459 ;
  - états de surface ;
  - filigranes « Bon pour fabrication » ou « Annulé ».
- **Sorties** PDF, DXF, SVG et impression.

Manuel : [PLAN](docs/manuel/plan.md)

## RENDU

<img width="1920" height="1080" alt="4" src="https://github.com/user-attachments/assets/a29a75e0-584c-488b-aac4-f0fd58b119f9" />

- Images réalistes en 1920×1080 ou en 4K.
- **Deux moteurs** : rapide, ou lancer de rayons (reflets entre pièces, vrai verre).
- Matériaux choisis au clic droit sur chaque pièce, reliefs (brossé, sablé, moleté), patine, ambiances, 80 sols, appareil photo réglable.
- **Page 3D pour un site** : la pièce et ses matières dans un seul fichier, à poser dans une page web.
- **Rendu direct** : la vue CAO ou FAO prend les matériaux de l'atelier, en temps réel.
- **Vitrine**, douce ou brillante avec reflets : dans l'atelier en un clic, et en direct dans la vue 3D.

Manuel : [RENDU](docs/manuel/rendu.md)

## Faire dessiner par l'IA

Branché sur Claude (MCP), ConceptCAD dessine la pièce qu'on lui décrit, par exemple « une bride 80 × 50 × 12, congés R6, quatre trous lamés M6 ». Il se sert des mêmes fonctions que vous : tout reste modifiable à la souris, et un seul `Ctrl+Z` annule la demande.

Manuel : [Scripts et pilotage par Claude (MCP)](docs/manuel/scripts-mcp.md)

## Sur téléphone et tablette

<p>
<img src="docs/captures/telephone-esquisse3d.png" width="260" alt="Esquisse 3D au doigt : directions, longueur et plans dans la barre du bas">
<img src="docs/captures/telephone-bati.png" width="260" alt="Le bâti en profilés construit depuis l'esquisse 3D, sur téléphone">
</p>

Sur un petit écran tactile, ConceptCAD passe tout seul en **interface téléphone** :
- vue 3D plein écran ;
- panneau translucide ;
- gestes au doigt : pincer pour zoomer, glisser à deux doigts pour déplacer ;
- **esquisse 3D** et bâti en profilés au doigt.

C'est le même fichier `.conceptcad` que sur PC.

Manuel : [Téléphone et tablette](docs/manuel/telephone.md)

## Choisir sa version

C'est le même logiciel partout, et les fichiers passent d'une version à l'autre.

| Version | Pour qui | Lien |
|---|---|---|
| **En ligne** | Essayer tout de suite, sur PC ou téléphone | [Ouvrir ConceptCAD](https://bobfredgard.github.io/ConceptCAD/) |
| **Autonome** | PC sans Internet : un seul fichier, ouvert par double-clic | [Télécharger](https://www.dropbox.com/scl/fi/sne7f5a9y8dr659b2xrow/ConceptCAD-autonome.html?rlkey=fgd0w1r5816ake50vxtd4fnuj&dl=0) (≈ 28 Mo) |
| **Windows** | Vraies fenêtres Ouvrir et Enregistrer, double-clic sur un fichier | [Installateur](https://github.com/BobFredGard/ConceptCAD/releases/latest/download/ConceptCAD-Windows-setup.exe) (≈ 25 Mo) |
| **Mac** | macOS 12 ou plus récent | [DMG](https://github.com/BobFredGard/ConceptCAD/releases/latest/download/ConceptCAD-Mac.dmg) (≈ 50 Mo) |

Les applications Windows et Mac proposent d'elles-mêmes la mise à jour quand une nouvelle version sort. Elles ne sont pas signées : le système peut afficher un avertissement au premier lancement. Détails et points pas encore vérifiés : [Démarrage](docs/manuel/demarrage.md).

## Premiers pas

1. [Lancer ConceptCAD](https://bobfredgard.github.io/ConceptCAD/). Le premier lancement télécharge le noyau de calcul (≈ 43 Mo, de préférence en Wi-Fi).
2. Cliquer **Ouvrir** (`Ctrl+O`) : la fenêtre propose les pièces du dossier Exemples.
3. Choisir **Perçages** : une plaque usinée complète, avec sa planche. Elle s'ouvre en lecture seule : on peut tout essayer, l'exemple n'est jamais modifié.
4. Passer d'un espace à l'autre dans le bandeau du haut : **CAO**, **FAO**, **PLAN**, **RENDU**.
5. Cliquer le nom d'un groupe du ruban (**Créer ▾**, **Opérations ▾**…) pour voir toutes ses fonctions.
6. Modifier un paramètre (bouton **ƒx**) et regarder la pièce, les parcours et la planche suivre.

Les autres exemples sont dans la même fenêtre : Crochet, Support Pédale, Axe, Engrenages, Cavité Usinage, Malaxeur Retard, Découpe 3 tailles, Renault 4L… Pour essayer l'import, **Importer** propose de même les fichiers STEP du dossier [Exemples](Exemples). Le bouton « Ouvrir un fichier de mon PC… » ouvre vos propres pièces.

## Le manuel

| Pour démarrer | Concevoir | Fabriquer et montrer | Aller plus loin |
|---|---|---|---|
| [Démarrage](docs/manuel/demarrage.md) | [Esquisse](docs/manuel/esquisse.md) | [FAO](docs/manuel/fao.md) | [Scripts et MCP](docs/manuel/scripts-mcp.md) |
| [Interface](docs/manuel/interface.md) | [Fonctions 3D](docs/manuel/fonctions-3d.md) | [PLAN](docs/manuel/plan.md) | [Développement](docs/manuel/developpement.md) |
| [Téléphone et tablette](docs/manuel/telephone.md) | [Assemblage](docs/manuel/assemblage.md) | [RENDU](docs/manuel/rendu.md) | [Journal des modifications](CHANGELOG.md) |
| [Souris, clavier et doigts](docs/manuel/raccourcis.md) | [Fichiers](docs/manuel/fichiers.md) | | |

## Sous le capot

- **Noyau géométrique exact** : OpenCascade 8, compilé en WebAssembly par nos soins. Il est multicœur quand le navigateur et le PC le permettent.
- **Affichage** : three.js. La simulation, le rendu et une partie des calculs d'usinage 3D tournent sur la carte graphique (NVIDIA, AMD, Apple).
- **Calculs FAO et mise en plan** répartis sur tous les cœurs du processeur.
- Pour lancer depuis les sources, comprendre le dépôt ou livrer une version : [Développement](docs/manuel/developpement.md).

## Licences

- Code : **gratuit, mais vente et usage commercial seulement avec l'accord de l'auteur** — licence [PolyForm Noncommercial 1.0.0](LICENSE.md). Usage personnel, apprentissage, essais, écoles, associations : libres. Pour un usage commercial, contactez l'auteur par GitHub.
- Depuis le 21/12/2026, cette licence vaut pour **toutes les versions**, anciennes comprises ; la licence ISC des versions précédentes ne vaut que pour les copies obtenues avant cette date.
- `threejs/` : three.js 0.187 (empaqueté en script classique par `tools/three-entree.mjs`) et OrbitControls sous **MIT**, CSG.js.
- `threejs/rendu-rayons.js` : three.js (même version, copie isolée), three-mesh-bvh, three-gpu-pathtracer et fflate, sous **MIT**.
- `occt/` : OpenCascade Technology sous **LGPL**.

---

*Anciennement **MiniFusion** (renommé en V0.33.0).*
