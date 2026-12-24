/* Dictionnaire anglais de l’interface : « français <tab> anglais », une phrase par ligne, {} = partie variable
   ({1}, {2}… quand l’anglais change l’ordre). Lu par 02-langue.js, seulement quand l’anglais est choisi. */
const LANGUE_EN=String.raw`
Cliquer pour passer	Click to skip
Vide le brouillon de session (une copie est gardée), le cache d'affichage et le cache du noyau 3D, puis redémarre sur un document vide. Préférences, fichiers récents et copies de sauvegarde conservés. Aussi : adresse terminée par ?vide	Clears the session draft (a copy is kept), the display cache and the 3D kernel cache, then restarts on an empty document. Preferences, recent files and backup copies are kept. Also: address ending in ?vide
Nouvelle esquisse — sur la face sélectionnée si une face est sélectionnée, sinon sur le plan XY (double-clic sur un plan de l'arborescence = esquisse dessus)	New sketch — on the selected face if a face is selected, otherwise on the XY plane (double-click a plane in the tree = sketch on it)
Nouvelle esquisse 3D : des lignes dans l'espace, pour un bâti en profilés	New 3D sketch: lines in space, for a profile frame
Extruder une esquisse — raccourci E (sens, étendue et distance dans les propriétés ; flèche )	Extrude a sketch — shortcut E (direction, extent and distance in the properties; arrow )
Congé exact OCCT : toutes les arêtes cliquables, rayon par arête (repli maillage si noyau indisponible)	Exact OCCT fillet: all edges selectable, radius per edge (mesh fallback if kernel unavailable)
Chanfrein exact OCCT : toutes les arêtes cliquables, distance par arête	Exact OCCT chamfer: all edges selectable, distance per edge
Répétition linéaire/circulaire/symétrie : Ctrl+clic dans l'arbre pour choisir les fonctions	Linear/circular pattern/mirror: Ctrl+click in the tree to choose the features
Déplacer une face le long de sa normale sortante : distance positive, la face avance ; négative, elle rentre	Move a face along its outward normal: positive distance, the face moves out; negative, it moves in
Créer une coque (shell) à partir du solide exact	Create a shell from the exact solid
Importer STEP / IGES / STL	Import STEP / IGES / STL
Exporter STEP (OCCT si dispo)	Export STEP (OCCT if available)
Exporter STL maillage	Export STL mesh
Exporter OBJ maillage	Export OBJ mesh
Exporter au format natif FreeCAD (.FCStd)	Export to native FreeCAD format (.FCStd)
Nouveau modèle (réinitialise tout)	New model (resets everything)
Sauvegarder (local)	Save (local)
Sauver sous… (.conceptcad)	Save as… (.conceptcad)
Ouvrir un projet	Open a project
Replier / déplier l'arborescence	Collapse / expand the tree
Vue isométrique (F5)	Isometric view (F5)
Vue de dessus	Top view
Vue de face	Front view
Vue de droite	Right view
Cadrer toute la pièce	Fit the whole part
Réglages de visualisation	Display settings
Disque sous la pièce, à la couleur du thème (ou de l'ambiance de rendu)	Disc under the part, in the theme color (or the render environment)
Reflet de la pièce au sol, avec ou sans disque	Reflection of the part on the ground, with or without disc
Sans arêtes : ombrage pur · Avec arêtes : vives noires, tangentes gris clair	Without edges: pure shading · With edges: sharp edges black, tangent edges light gray
Processeurs que les calculs en parallèle (usinage, vues du plan, perçages, noyau) n'occupent jamais : le reste de l'ordinateur garde de quoi répondre pendant un long calcul. 0 = tout utiliser	Processors that parallel computations (machining, drawing views, holes, kernel) never use: the rest of the computer keeps enough to respond during a long computation. 0 = use all
Icônes du ruban, de la barre rapide et des outils d'esquisse (les libellés gardent leur taille)	Icons of the ribbon, the quick bar and the sketch tools (labels keep their size)
Contrainte : Z reste en haut de l'écran · Libre : la pièce tourne dans tous les sens (tour complet, par-dessus et par-dessous)	Constrained: Z stays at the top of the screen · Free: the part rotates in every direction (full turn, over and under)
Effet de perspective = angle de champ de la caméra : à gauche presque orthographique, à droite fuyantes marquées. La pièce garde sa taille à l'écran. Double-clic : 50° par défaut	Perspective effect = camera field of view: to the left almost orthographic, to the right strong vanishing. The part keeps its size on screen. Double-click: 50° by default
Plan de coupe perpendiculaire à cet axe	Section plane perpendicular to this axis
Position du plan de coupe le long de l'axe	Position of the section plane along the axis
Position du plan de coupe en mm (Entrée pour appliquer)	Position of the section plane in mm (Enter to apply)
Remplit les faces coupées à la couleur du corps (sinon on voit l'intérieur creux de la peau)	Fills the cut faces with the body color (otherwise you see the hollow inside of the skin)
Sélectionner / déplacer les points (Suppr = effacer)	Select / move points (Del = erase)
Ligne : clic 1 = départ, clic 2 = arrivée → sélection auto	Line: click 1 = start, click 2 = end → auto select
Rectangle : clic 1 = 1er coin, clic 2 = 2e coin (Ctrl/Cmd = centre) · cotes auto	Rectangle: click 1 = 1st corner, click 2 = 2nd corner (Ctrl/Cmd = center) · auto dimensions
Oblong / rainure : clic 1 = 1er coin, clic 2 = 2e coin (Ctrl/Cmd = centre) · cotes auto	Slot: click 1 = 1st corner, click 2 = 2nd corner (Ctrl/Cmd = center) · auto dimensions
Cercle : clic 1 = centre, clic 2 = point du Ø	Circle: click 1 = center, click 2 = point on the Ø
Arc : centre, début, fin (3 clics)	Arc: center, start, end (3 clicks)
Point de construction	Construction point
Centre de perçage : point dédié aux trous (fonction 3D « Perçage » : simple, lamage, fraisure, taraudé)	Hole center: point dedicated to holes (3D feature “Hole”: simple, counterbore, countersink, tapped)
Projeter arête 3D → construction (ligne / cercle + centre) pour coter	Project 3D edge → construction (line / circle + center) to dimension
Cote : ligne=longueur, cercle=Ø, arc=rayon, 2 points=distance · Ctrl/Cmd+clic 2 lignes = angle (sécantes) ou entraxe (//), pilotés	Dimension: line=length, circle=Ø, arc=radius, 2 points=distance · Ctrl/Cmd+click 2 lines = angle (intersecting) or center distance (//), driven
Ajuster (trim) : cliquez le tronçon à retirer entre 2 intersections	Trim: click the segment to remove between 2 intersections
Horizontal : lignes sélectionnées	Horizontal: selected lines
Vertical : lignes sélectionnées	Vertical: selected lines
Parallèle : 2 lignes	Parallel: 2 lines
Perpendiculaire : 2 lignes	Perpendicular: 2 lines
Colinéaire : 2 lignes portées par la même droite	Collinear: 2 lines on the same straight line
Égal : 2 lignes ou 2 cercles/arcs	Equal: 2 lines or 2 circles/arcs
Symétrie : 2 lignes + axe (3ᵉ ligne sélectionnée) — miroir	Mirror: 2 lines + axis (3rd selected line) — mirror
Fixe : point / ligne / cercle sélectionné	Fix: selected point / line / circle
Tangence : 1 ligne + 1 cercle/arc, ou 2 cercles	Tangent: 1 line + 1 circle/arc, or 2 circles
Coaxial : 2 cercles/arcs — mêmes centres (concentriques)	Concentric: 2 circles/arcs — same centers
Coïncident : 2 points (confondus), 1 point + 1 ligne (le point glisse sur toute la droite, prolongement compris) ou 1 point + 1 cercle/arc	Coincident: 2 points (merged), 1 point + 1 line (the point slides along the whole line, extension included) or 1 point + 1 circle/arc
Milieu : 2 lignes (milieux égaux) ou 1 point + 1 ligne (point au centre) — sans couper la ligne	Midpoint: 2 lines (equal midpoints) or 1 point + 1 line (point at the center) — without splitting the line
Construction : hors profil, trait discontinu (touche X)	Construction: outside the profile, dashed line (X key)
Zoom + (ou molette)	Zoom in (or wheel)
Zoom - (ou molette)	Zoom out (or wheel)
Cadrer l'esquisse	Fit the sketch
Vue 3D inclinée — orbite : clic-molette glissé, ou cube de vue · N = à plat	Tilted 3D view — orbit: middle-click drag, or view cube · N = flat
Coché : l'esquisse s'ouvre à plat, face choisie devant · Décoché : la vue 3D courante est gardée (N = à plat)	Checked: the sketch opens flat, chosen face in front · Unchecked: the current 3D view is kept (N = flat)
Afficher / masquer la grille (état mémorisé)	Show / hide the grid (state remembered)
Afficher/masquer les arêtes du solide projetées (repère)	Show/hide the projected edges of the solid (reference)
Annuler (Ctrl+Z)	Undo (Ctrl+Z)
Rétablir (Ctrl+Y)	Redo (Ctrl+Y)
Régénérer tout le modèle (Ctrl+Maj+R)	Regenerate the whole model (Ctrl+Shift+R)
Rejoue la batterie de non-régression (esquisse)	Replays the regression test suite (sketch)
Replier / déplier les paramètres	Collapse / expand the parameters
Met la vue en face de ce plan, sans perspective — elle revient dès qu'on tourne	Faces the view to this plane, without perspective — it returns as soon as you rotate
Met la vue en face de cette face, sans perspective — elle revient dès qu'on tourne	Faces the view to this face, without perspective — it returns as soon as you rotate
Couleur du corps (la même partout)	Body color (the same everywhere)
Transparence du corps (identique au panneau)	Body transparency (same as the panel)
Transparence du corps	Body transparency
ConceptCAD — CAO · FAO · Mise en plan	ConceptCAD — CAD · CAM · Drawing
CAO · FAO · Mise en plan	CAD · CAM · Drawing
Chargement du noyau 3D	Loading the 3D kernel
Cliquer ou Échap pour passer	Click or Esc to skip
Vider le cache	Clear the cache
et démarrer à vide	and start empty
Esquisse	Sketch
Esquisse 3D	3D sketch
Congé	Fillet
Chanfrein	Chamfer
Répétition	Pattern
Déplacer une face	Move face
Coque	Shell
Importer	Import
Nouveau	New
Sauver	Save
Sous	As
Ouvrir	Open
Clic	Click
Ctrl/Cmd+clic	Ctrl/Cmd+click
2e face / arête : mesure	2nd face / edge: measure
Shift+clic	Shift+click
Ø exact	exact Ø
Molette	Wheel
Clic droit	Right-click
menu pièce	part menu
Ctrl+clic droit	Ctrl+right-click
Alt+double-clic	Alt+double-click
Échap	Esc
effacer sélection	clear selection
Arborescence	Tree
Sans titre	Untitled
Clic = sélectionner · double-clic = éditer · clic droit = menu (renommer / temps / supprimer)	Click = select · double-click = edit · right-click = menu (rename / time / delete)
Dessus	Top
Face	Face
Droite	Right
Tout afficher	Show all
Vues	Views
Affichage	Display
Miroir	Mirror
Arêtes	Edges
Masquées	Hidden
Vives noires / tangentes grises	Sharp black / tangent gray
Repère (axes XYZ)	Axes (XYZ)
Inverser le zoom	Invert zoom
Processeurs laissés libres	Processors left free
0 (tout utiliser)	0 (use all)
Taille des icônes	Icon size
Petite	Small
Normale	Normal
Grande	Large
Très grande	Very large
Orbite	Orbit
Contrainte (Z en haut)	Constrained (Z up)
Libre (tous les sens)	Free (all directions)
Coupe	Section
Activer la coupe	Enable section
Inverser côté	Flip side
Remplir la coupe	Fill section
Afficher le plan	Show plane
Grille 1 mm	1 mm grid
À plat	Flat
Effacer tout	Clear all
Abandonner	Abandon
Terminer	Finish
Santé	Health
Sélection	Selection
Cliquez une entité (outil ➤)	Click an entity (tool ➤)
Contraintes	Constraints
Cotes	Dimensions
Clic 1 = 1er point, clic 2 = 2e point → sélection auto. Molette = zoom · clic-molette = déplacer la vue · Clic droit / Échap = annuler	Click 1 = 1st point, click 2 = 2nd point → auto select. Wheel = zoom · middle-click = pan · Right-click / Esc = cancel
Paramètres	Parameters
Sélectionnez une esquisse / extrusion / corps dans l'arbre	Select a sketch / extrusion / body in the tree
Mesure	Measure
Clic face 1, puis Ctrl+clic face 2	Click face 1, then Ctrl+click face 2
État	Status
OCCT : chargement	OCCT: loading
Code en mémoire	Code in memory
si ce numéro n'est pas à jour, le navigateur sert une copie en cache	if this number is not up to date, the browser is serving a cached copy
Ctrl+Maj+R	Ctrl+Shift+R
rechargement forcé)	forced reload)
État des Contraintes	Constraint status
Régénérer	Regenerate
Regarder	Look at
Renommer	Rename
Afficher / masquer	Show / hide
Éditer l'esquisse	Edit sketch
Bloquer le temps à ce point	Roll back to this point
Fin : rejouer tout	End: replay all
Supprimer	Delete
Pièce	Part
Masquer	Hide
Isoler	Isolate
Cote / Contrainte	Dimension / Constraint
Arête	Edge
Projetée	Projected
OCCT : état inconnu	OCCT: unknown status
OCCT : prêt — prismes exacts, booléens Fuse/Cut, congés toutes arêtes, STEP	OCCT: ready — exact prisms, Fuse/Cut booleans, fillets on all edges, STEP
OCCT : chargé mais incomplet — repli sur maillage (CSG)	OCCT: loaded but incomplete — falling back to mesh (CSG)
Multicœur : {} cœurs	Multicore: {} cores
Noyau prêt — recalcul exact	Kernel ready — exact recompute
Recalcul exact du modèle	Exact recompute of the model
XY · bleu · plan horizontal (vue de dessus)	XY · blue · horizontal plane (top view)
XZ · vert · plan vertical face à vous (Y vers l'arrière)	XZ · green · vertical plane facing you (Y toward the back)
côté	side
YZ · orange · plan vertical de côté	YZ · orange · vertical side plane
Journal d'erreurs ConceptCAD	ConceptCAD error log
Exporté le : {}	Exported on: {}
Version en cours : {}	Current version: {}
Erreurs différentes : {}	Distinct errors: {}
Première : {}	First: {}
Dernière : {}	Last: {}
Derniers boutons : {}	Last buttons: {}
Pile	Stack
Erreur inconnue	Unknown error
Journal d'erreurs	Error log
Enregistrer	Save
Copier	Copy
Vider	Clear
Reste sur cet ordinateur : rien n'est envoyé. Contient les messages d'erreur et les derniers boutons cliqués, jamais votre pièce	Stays on this computer: nothing is sent. Contains the error messages and the last buttons clicked, never your part
erreurs différentes notées. Dernière	distinct errors logged. Last
erreur notée	error logged
Aucune erreur notée	No errors logged
Fichier enregistré	File saved
Copié	Copied
Copie refusée par le navigateur : utilisez Enregistrer	Copy refused by the browser: use Save
Journal vidé	Log cleared
Revenir à plat, face de l'esquisse devant, vue orthogonale (touche N)	Return to flat view, sketch face in front, orthogonal view (N key)
Vue 3D inclinée en perspective — orbite : clic-molette glissé, ou cube de vue · N = à plat	Tilted 3D perspective view — orbit: middle-click drag, or view cube · N = flat
Aciers et fontes	Steels and cast irons
Aluminium	Aluminum
Métaux non ferreux	Non-ferrous metals
Plastiques	Plastics
Élastomères	Elastomers
Peintures	Paints
Bois	Wood
Verres et transparents	Glass and transparents
Acier usiné	Machined steel
Acier poli	Polished steel
Inox brossé	Brushed stainless steel
Inox poli miroir	Mirror-polished stainless steel
Acier bruni (noir)	Blackened steel (black)
Acier zingué	Zinc-plated steel
Fonte	Cast iron
Aluminium usiné	Machined aluminum
Aluminium poli	Polished aluminum
Aluminium microbillé	Bead-blasted aluminum
Alu anodisé naturel	Natural anodized aluminum
Alu anodisé noir	Black anodized aluminum
Alu anodisé rouge	Red anodized aluminum
Alu anodisé bleu	Blue anodized aluminum
Alu anodisé or	Gold anodized aluminum
Alu anodisé gris titane	Titanium gray anodized aluminum
Laiton	Brass
Cuivre	Copper
Titane	Titanium
Titane bleui (irisé)	Heat-blued titanium (iridescent)
ABS noir	Black ABS
ABS blanc	White ABS
ABS gris	Gray ABS
PLA mat (impression 3D)	Matte PLA (3D printing)
PLA brillant	Glossy PLA
Polyéthylène HD	HD polyethylene
Caoutchouc noir	Black rubber
TPU souple	Flexible TPU
Peinture mate	Matte paint
Peinture satinée	Satin paint
Laque brillante	Glossy lacquer
Peinture métallisée	Metallic paint
Peinture pailletée (gros grains)	Glitter paint (coarse grain)
Peinture nacrée	Pearlescent paint
Poudre époxy texturée	Textured epoxy powder
Hêtre	Beech
Chêne	Oak
Noyer verni	Varnished walnut
Verre	Glass
Verre dépoli	Frosted glass
PMMA (plexiglas)	PMMA (Plexiglas)
Polycarbonate fumé	Smoked polycarbonate
Aucun	None
congé	fillet
la face d'origine n'existe plus{} — recherche par position	the original face no longer exists{} — searching by position
près de {}	near {}
coin sur arc : ignoré	corner on arc: ignored
côté matière indéterminé	material side undetermined
arête introuvable (esquisse modifiée ?)	edge not found (sketch modified?)
Congé : rayon invalide, ignoré	Fillet: invalid radius, ignored
Congé R{} → R{} en ({}, {}) : rayon plafonné (coin presque tangent)	Fillet R{} → R{} at ({}, {}): radius capped (nearly tangent corner)
Congé R{} en ({}, {}) : {}	Fillet R{} at ({}, {}): {}
ligne incomplète	incomplete line
arête ligne impossible	line edge impossible
spline invalide	invalid spline
arête spline impossible	spline edge impossible
arc invalide	invalid arc
cercle complet impossible	full circle impossible
arc aplati	flattened arc
arête arc impossible	arc edge impossible
contour non fermé (wire)	open contour (wire)
prisme impossible	prism impossible
prisme vide (course nulle)	empty prism (zero travel)
fusion impossible	union impossible
découpe impossible	cut impossible
Coque {} mm · {} face(s) retirée(s)	Shell {} mm · {} face(s) removed
évidage refusé par le moteur (paroi trop épaisse ? ouverture mal placée ?)	hollowing refused by the engine (wall too thick? opening misplaced?)
solide évidé vide	empty hollowed solid
épaisseur nulle — aucune coque	zero thickness — no shell
aucune face à retirer (ouverture) — la coque resterait fermée et invisible	no face to remove (opening) — the shell would stay closed and invisible
aucune des {} face(s) à retirer n'est retrouvée — la pièce a changé	none of the {} face(s) to remove can be found — the part has changed
{} face(s) à retirer introuvable(s) sur la pièce courante	{} face(s) to remove not found on the current part
aucune face retrouvable	no face can be found
coque impossible — {}. Essayez une paroi plus fine ou une autre face d'ouverture	shell impossible — {}. Try a thinner wall or another opening face
coque partielle : {}/{} face(s) retirée(s), {} écartée(s) par le moteur	partial shell: {}/{} face(s) removed, {} rejected by the engine
coque impossible ({})	shell impossible ({})
prisme pastille vide (course nulle)	empty disc prism (zero travel)
pastille impossible	disc impossible
pastille non fermée	open disc
face pastille impossible	disc face impossible
prisme pastille impossible	disc prism impossible
Chanfrein exact	Exact chamfer
Congé exact	Exact fillet
chanfrein exact	exact chamfer
congé exact	exact fillet
Congé 3 faces ({} face(s))	3-face fillet ({} face(s))
{} ({} arête(s))	{} ({} edge(s))
chanfrein : {} arête(s) sans face identifiable — distance égale appliquée	chamfer: {} edge(s) with no identifiable face — equal distance applied
{} : arête courbe ou concave — suivi de la chaîne tangente (noyau)	{}: curved or concave edge — following the tangent chain (kernel)
{} : {} arête(s) refusées une à une, passées ensemble	{}: {} edge(s) refused one by one, applied together
isolé impossible ({})	isolated impossible ({})
distance trop grande	distance too large
rayon trop grand	radius too large
impossible sur {}/{} arête(s)	impossible on {}/{} edge(s)
{} : bouts en saillie retirés, congé prolongé jusqu'aux faces voisines	{}: protruding ends removed, fillet extended to the neighboring faces
arête sans repère — {} abandonné	edge without reference — {} abandoned
arête introuvable ({} isolé)	edge not found ({} isolated)
{} : le noyau le prolongeait sur des arêtes non choisies (tangentes aux congés voisins) — arête laissée vive	{}: the kernel extended it onto unselected edges (tangent to neighboring fillets) — edge left sharp
{} isolé impossible ({})	{} isolated impossible ({})
périmètre : arête du contour introuvable	perimeter: contour edge not found
périmètre : arrondi impossible	perimeter: rounding impossible
esquisse introuvable	sketch not found
aucune des zones choisies ne se retrouve dans l'esquisse	none of the chosen zones can be found in the sketch
profil non fermé	profile not closed
bout ouvert en {}, {})	open end at {}, {})
prisme vide ({} — arête dégénérée, arc aplati ou micro-segment ?)	empty prism ({} — degenerate edge, flattened arc or micro-segment?)
zone : centre introuvable	zone: center not found
zone circulaire	circular zone
pastille : centre introuvable	disc: center not found
trou circulaire	circular hole
solide vide	empty solid
dépouille {}° impossible ({}) : extrusion droite conservée	{}° draft impossible ({}): straight extrusion kept
couture sans second polygone	seam without second polygon
cylindre sans hauteur	cylinder without height
le rayon deviendrait nul ou négatif ({} mm)	the radius would become zero or negative ({} mm)
face non plane/cylindrique	face neither planar nor cylindrical
opération de déplacement impossible	move operation impossible
bord de la face non prolongé le long des voisines ({} — congé tangent ?) : bord droit conservé	face edge not extended along the neighbors ({} — tangent fillet?): straight edge kept
décalage	offset
{} : une face trop courbe pour cette distance se replie (vrille), réparation impossible	{}: a face too curved for this distance folds over (twists), repair impossible
{} : {} face(s) trop courbe(s) pour cette distance se repliaient — remplacée(s) par une surface lisse	{}: {} face(s) too curved for this distance were folding over — replaced by a smooth surface
décalage refusé par le noyau ({})	offset refused by the kernel ({})
décalage : résultat vide	offset: empty result
décalage : solide invalide, même réparé	offset: invalid solid, even after repair
décalage incohérent (volume {} mm³ pour {} attendus)	inconsistent offset (volume {} mm³ instead of {} expected)
face introuvable près de {} — la pièce a changé	face not found near {} — the part has changed
distance nulle — aucun déplacement	zero distance — no move
face ni plane ni cylindrique : décalage indisponible avec ce noyau (noyau OCCT 8 requis)	face neither planar nor cylindrical: offset unavailable with this kernel (OCCT 8 kernel required)
faces tangentes : décalage indisponible avec ce noyau — seules les faces cliquées bougent	tangent faces: offset unavailable with this kernel — only the clicked faces move
faces tangentes (congés, arrondis) non entraînées — le noyau a refusé de les décaler ({}) : seule{} bougé	tangent faces (fillets, rounds) not carried along — the kernel refused to offset them ({}): only {} moved
raison inconnue	unknown reason
s les faces cliquées ont	the clicked faces
la face cliquée a	the clicked face
face {} perdue après le déplacement des précédentes	face {} lost after moving the previous ones
déplacement impossible ({})	move impossible ({})
Cliquez	Click
Remplacer	Replace
Le prochain clic dans la vue 3D remplace cet élément perdu (re-clic ici = annuler)	The next click in the 3D view replaces this lost item (click here again = cancel)
Remplacer cet élément perdu par celui que vous cliquerez dans la vue 3D, à la même place	Replace this lost item with the one you click in the 3D view, at the same place
suppression de face absente de ce noyau	face deletion not available in this kernel
le noyau n'a pas trouvé en {} s comment refermer le solide	the kernel did not find how to close the solid within {} s
les faces voisines ne se rejoignent pas	the neighboring faces do not meet
résultat vide	empty result
solide résultant invalide	resulting solid invalid
les faces voisines partent hors de la pièce (+{} mm) — ajoutez aussi les faces voisines à la suppression	the neighboring faces extend outside the part (+{} mm) — also add the neighboring faces to the deletion
aucune face à supprimer	no face to delete
aucune des {} face(s) n'est retrouvée — la pièce a changé	none of the {} face(s) can be found — the part has changed
{} face(s) introuvable(s) sur la pièce courante	{} face(s) not found on the current part
suppression impossible — {}	deletion impossible — {}
suppression partielle : {}/{} face(s), {} refusée(s) par le noyau	partial deletion: {}/{} face(s), {} refused by the kernel
temps de calcul écoulé	computation time elapsed
{} congé(s) de raccord retiré(s) avec elles	{} blend fillet(s) removed with them
pas de reprise face par face au-delà de {} faces (trop longue) — supprimez-les en plusieurs fois	no face-by-face retry beyond {} faces (too long) — delete them in several steps
certains essais arrêtés faute de temps (le noyau ne trouvait pas) — essayez les faces séparément ou ajoutez leurs voisines	some attempts stopped for lack of time (the kernel did not find) — try the faces separately or add their neighbors
solide rebouché invalide	capped solid invalid
bouchon mal recollé	cap badly re-glued
bouchon hors de la pièce	cap outside the part
pas un trou	not a hole
pas un trou (paroi ouverte)	not a hole (open wall)
trou sans ouverture	hole without opening
trou trop entouré	hole too enclosed
faces voisines non prolongeables	neighboring faces cannot be extended
bouchon vide	empty cap
ouverture du trou impossible à couvrir	hole opening cannot be covered
bouchon du trou impossible à fermer	hole cap cannot be closed
découpe refusée par le noyau	cut refused by the kernel
boîte du solide illisible	solid bounding box unreadable
plan de coupe invalide	invalid cutting plane
scission impossible — {}	split impossible — {}
le plan ne coupe pas le corps	the plane does not cut the body
aucune face à scinder	no face to split
le plan ne coupe aucune des faces choisies	the plane cuts none of the chosen faces
{} face(s) non traversée(s) par le plan	{} face(s) not crossed by the plane
aucune des {} face(s) ne touche le plan neutre	none of the {} face(s) touches the neutral plane
aucune face à dépouiller	no face to draft
dépouille refusée par le moteur	draft refused by the engine
solide dépouillé vide	empty drafted solid
près de ({})	near ({})
{} — vérifiez la face de référence (plan neutre) ou le sens de l'angle ; les congés posés ensuite sur cette paroi risquent d'échouer	{} — check the reference face (neutral plane) or the angle direction; fillets applied afterward on this wall may fail
les faces dépouillées se rejoignent : {} de {} mm réduit{} à zéro{}	the drafted faces meet: {} of {} mm reduced{} to zero{}
{} de {} à {} mm{}	{} from {} to {} mm{}
paroi amincie	thinned wall
passage rétréci	narrowed passage
aucune paroi latérale à dépouiller	no side wall to draft
{} face(s) ne touchent pas le plan d'esquisse — non dépouillées	{} face(s) do not touch the sketch plane — not drafted
angle nul — aucune dépouille	zero angle — no draft
face de référence ou faces à dépouiller manquantes	reference face or faces to draft missing
face de référence introuvable près de ({}) — ni suivi d'ancre, ni proximité : re-sélectionnez-la (bouton « Changer la référence »)	reference face not found near ({}) — neither anchor tracking nor proximity: select it again (“Change reference” button)
face de référence non plane/cylindrique	reference face not planar/cylindrical
face de référence illisible	reference face unreadable
aucune des {} face(s) visée(s) n'est retrouvée	none of the {} target face(s) can be found
{} face(s) visée(s) introuvable(s) sur la pièce courante	{} target face(s) not found on the current part
le moteur de dépouille a refusé la géométrie (code {})	the draft engine refused the geometry (code {})
dépouille impossible — {}. Vérifiez que chaque face retenue touche encore le plan neutre	draft impossible — {}. Check that each chosen face still touches the neutral plane
dépouillage partiel : {}/{} face(s) appliquée(s), {} écartée(s) par le moteur	partial draft: {}/{} face(s) applied, {} rejected by the engine
{} face(s) non dépouillée(s) — elle(s) ne touche(nt) pas le plan neutre : {}	{} face(s) not drafted — they do not touch the neutral plane: {}
dépouille impossible ({})	draft impossible ({})
{} : aucune arête détectée	{}: no edge detected
{} : {} doublon(s) fusionné(s)	{}: {} duplicate(s) merged
{} : l'arête d'origine n'existe plus près de {} — recherche par position	{}: the original edge no longer exists near {} — searching by position
congé {} : ancre d'esquisse divergente ignorée (pointait {} mm du clic) — arête sélectionnée rétablie	fillet {}: diverging sketch anchor ignored (pointed {} mm from the click) — selected edge restored
boucle de {} arête(s) retrouvée par signature (z≈{}, {})	loop of {} edge(s) found by signature (z≈{}, {})
{} : arête introuvable près de ({}) — géométrie modifiée ? (re-sélectionnez la boucle)	{}: edge not found near ({}) — geometry modified? (select the loop again)
{} : {} refusé par le noyau sur les surfaces exactes — calculé en NURBS	{}: {} refused by the kernel on exact surfaces — computed as NURBS
{} dans un bloc autour des arêtes, recollé au corps (faces de ce bloc en NURBS et scindées à son bord : esquisse sur ces faces et reconnaissance FAO peuvent en souffrir)	{} in a block around the edges, glued back to the body (faces of this block in NURBS and split at its border: sketching on these faces and CAM recognition may suffer)
{} sur une copie du corps entier (faces de ce corps en NURBS à partir d'ici : esquisse sur face plane, reconnaissance FAO et cotes de cercles en aval peuvent ne plus fonctionner)	{} on a copy of the whole body (faces of this body in NURBS from here on: sketching on planar faces, CAM recognition and circle dimensions downstream may stop working)
refusé par le calcul rapide : OK tentera les reprises longues	refused by the fast computation: OK will try the long retries
sur une arête de {} mm	on an edge of {} mm
paroi de {} mm seulement près de ({}) — une opération précédente l'a-t-elle amincie (dépouille…)	wall of only {} mm near ({}) — did a previous operation thin it (draft…)
{} impossible ici{} — appliqué {}, le plus grand qui passe	{} impossible here{} — applied {}, the largest that works
le noyau rend un solide déchiré)	the kernel returns a torn solid)
le noyau rend un solide déchiré (faces invalides), refusé	the kernel returns a torn solid (invalid faces), refused
{} impossible sur {} arête(s){} — {}	{} impossible on {} edge(s){} — {}
{} ou faces déjà consommées par un autre congé	{} or faces already consumed by another fillet
ESSAYEZ {} (vérifié)	TRY {} (verified)
Aucun rayon testé ne passe	No tested radius works
arête trop courte, aucun rayon testé ne passe	edge too short, no tested radius works
{} impossible{} — essayez {} (vérifié)	{} impossible{} — try {} (verified)
{} impossible{} — arête trop courte ou faces déjà consommées par un autre congé	{} impossible{} — edge too short or faces already consumed by another fillet
paroi de {} mm seulement près de {} pour un rayon de {}	wall of only {} mm near {} for a radius of {}
{} : rayon trop grand pour cette épaisseur	{}: radius too large for this thickness
{} NON FAIT sur {}/{} arête(s), près de {}	{} NOT DONE on {}/{} edge(s), near {}
booléen impossible	boolean impossible
chanfrein arrêté avant la paroi (sortie de fraise Ø{}) près de {}	chamfer stopped before the wall (cutter runout Ø{}) near {}
ajout impossible	addition impossible
face percée ou bord sans face voisine	face with a hole or edge without a neighboring face
deux côtés opposés introuvables sur la face ({} côté{})	two opposite sides not found on the face ({} side{})
flancs introuvables au milieu de la face	flanks not found in the middle of the face
pas de boule tangente aux trois faces à {} % de la longueur	no ball tangent to the three faces at {} % of the length
centre du congé dans la matière	fillet center inside the material
centre du congé hors de la matière	fillet center outside the material
face trop courte	face too short
arrondi impossible à construire	round impossible to build
coins de la face non remplis	face corners not filled
coins de la face non ôtés	face corners not removed
résultat invalide	invalid result
erreur du noyau ({})	kernel error ({})
{} introuvable près de ({})	{} not found near ({})
congé impossible	fillet impossible
arête trop courte	edge too short
arête courbe	curved edge
arête introuvable	edge not found
arête sans deux faces	edge without two faces
faces non planes	faces not planar
aucune face en bande	no strip face
faces dans le prolongement	faces in line with each other
faces incohérentes	inconsistent faces
aucune face assez étroite	no face narrow enough
arc hors de la zone	arc outside the zone
coupe hors matière	cut outside the material
angle déjà plein	corner already filled
coupe impossible	cut impossible
outil impossible	tool impossible
congé R{} plus large que la face de {} mm : tangent à la face voisine, fini sur l'arête d'en face{}	Fillet R{} wider than the {} mm face: tangent to the neighboring face, finished on the opposite edge{}
angle rempli)	corner filled)
{} : aucun volume à congédier — ignoré	{}: no volume to fillet — ignored
{} : aucun volume à {} — ignoré	{}: no volume to {} — ignored
déplacer	move
déformer	deform
{} : fonctions du corps neuf placées avant {} — ignorées	{}: features of the new body placed before {} — ignored
la copie	the copy
l'échelle	the scale
{} : corps source illisible ({})	{}: source body unreadable ({})
mettre à l'échelle	scale
{} : aucun volume à copier — ignoré	{}: no volume to copy — ignored
{} : fonctions du corps neuf placées avant la scission — ignorées	{}: features of the new body placed before the split — ignored
{} : aucun volume à scinder — ignoré	{}: no volume to split — ignored
{} : aucun volume à dépouiller — ignoré	{}: no volume to draft — ignored
{} : aucun volume à évider — ignoré	{}: no volume to hollow — ignored
STEP en cours de restauration	STEP being restored
solide exact indisponible (import STL) — combinaison réservée au repli maillage	exact solid unavailable (STL import) — combine reserved for the mesh fallback
{} : copie exacte impossible — ignoré	{}: exact copy impossible — ignored
{} : corps cible vide — ignoré	{}: target body empty — ignored
{} : corps outil illisible ({})	{}: tool body unreadable ({})
{} : corps outil vide à cet endroit de la timeline	{}: tool body empty at this point of the timeline
{} : le corps outil n'est pas un volume fermé — la combinaison risque de rester sans effet	{}: the tool body is not a closed volume — the combine may have no effect
{} : exclu de l'exact ({})	{}: excluded from exact ({})
{} : même le maillage échoue ({})	{}: even the mesh fails ({})
{} : outil illisible	{}: tool unreadable
{} : découpe dans le vide — ignorée	{}: cut in empty space — ignored
booléen groupé refusé	grouped boolean refused
{} : filets modélisés en calcul… (pièce affichée avec le filet cosmétique)	{}: modeled threads being computed… (part shown with the cosmetic thread)
{} : filet modélisé impossible ({})	{}: modeled thread impossible ({})
Esquisse {} : contour non fermé	Sketch {}: open contour
bouts ouverts : {}	open ends: {}
{} : maillage impossible, ignoré	{}: mesh impossible, ignored
{}Solide exact vide (tout a été découpé)	{}Exact solid empty (everything was cut away)
{} (maillage — exclu de l'exact)	{} (mesh — excluded from exact)
Faces supprimées	Faces deleted
découpe)	cut)
fantôme illisible, ignoré	ghost unreadable, ignored
{}⚠ Régénération : le modèle ne s'est pas stabilisé en {} passes (référence circulaire ?)	{}⚠ Regeneration: the model did not stabilize in {} passes (circular reference?)
tableau inconnu	unknown array
Map/Set : pas de place dans le fichier	Map/Set: no room in the file
image abîmée	damaged image
attente de la fin du calcul de la pièce	waiting for the part computation to finish
corps {} / {} fonctions {} marqueur {}	body {} / {} features {} marker {}
corps {} absent	body {} missing
{} : faces {} / {}, arêtes {} / {}	{}: faces {} / {}, edges {} / {}
{}Pièce gardée périmée : recalculée	{}Kept part outdated: recomputed
{}Pièce relue telle qu'elle était (rien n'a changé depuis la dernière fois)	{}Part reloaded as it was (nothing changed since last time)
piège {}	trap {}
pièce absente	part missing
noms perdus	names lost
calcul impossible	computation impossible
erreur du worker	worker error
démarrage trop long	startup too long
écriture BRep refusée	BRep write refused
lecture BRep refusée	BRep read refused
écriture BRep binaire refusée	binary BRep write refused
lecture BRep binaire refusée	binary BRep read refused
face introuvable après transfert au worker	face not found after transfer to the worker
démarrage du noyau de calcul trop long	computation kernel startup too long
calcul des filets arrêté après {} s	thread computation stopped after {} s
le noyau ne sait pas supprimer ces faces en un temps raisonnable (calcul arrêté après {} s){}	the kernel cannot delete these faces in a reasonable time (computation stopped after {} s){}
essayez-les séparément	try them separately
le noyau s'est arrêté pendant le calcul ({})	the kernel stopped during the computation ({})
résultat illisible	unreadable result
calcul en cours… (corps affiché sans la suppression)	computing… (body shown without the deletion)
en attente de la suppression précédente	waiting for the previous deletion
Filets modélisés : {}	Modeled threads: {}
Filets modélisés : calculés en {} s	Modeled threads: computed in {} s
Suppression de face : {} (voir ⚠ dans l'arbre, Ctrl+Z pour annuler)	Face deletion: {} (see ⚠ in the tree, Ctrl+Z to undo)
Suppression de face : calcul terminé en {} s	Face deletion: computation finished in {} s
{} » n'existe pas encore à cet instant de la timeline (il naît plus loin) : avancez le marqueur après sa création pour y travailler. Ici, travaillez dans son corps d'origine (puis cochez la fonction dans les sources de la répétition pour la reporter sur les copies)	{}” does not exist yet at this point of the timeline (it is created later): move the marker forward after its creation to work on it. Here, work in its original body (then check the feature in the pattern's sources to carry it over to the copies)
création de « {} »	creation of “{}”
Chargement du noyau — la pièce s'affiche ensuite	Loading the kernel — the part is displayed afterward
{}[Rejeu] reconstruction interrompue (rejeu non borné) — rechargez la page	{}[Replay] rebuild interrupted (unbounded replay) — reload the page
{}Rebuild interrompu ({}) — dernier état valide conservé	{}Rebuild interrupted ({}) — last valid state kept
maillage (repli exact impossible — voir Mesure)	mesh (exact fallback impossible — see Measure)
{}OCCT : repli sur le moteur maillage pour ce rebuild	{}OCCT: falling back to the mesh engine for this rebuild
maillage (OCCT absent)	mesh (OCCT missing)
révolution impossible	revolve impossible
balayage impossible	sweep impossible
lissage impossible	loft impossible
maillage impossible	mesh impossible
{} : {} — {}. Ouvrez l'esquisse : les bouts ouverts sont en rouge, bouton « Refermer »	{}: {} — {}. Open the sketch: the open ends are in red, “Close” button
Import illisible : {}	Unreadable import: {}
{}Un corps importé a perdu sa géométrie au retour d'annulation — réimportez le fichier	{}An imported body lost its geometry on undo — import the file again
{} : soustraction dans le vide — ignorée (ajoutez d'abord un volume additif)	{}: subtraction in empty space — ignored (add an additive volume first)
{} : booléen impossible ({})	{}: boolean impossible ({})
Solide combiné ({}➕ {}➖)	Combined solid ({}➕ {}➖)
{}Combiné impossible : {}	{}Combine impossible: {}
{}Soustraction : le solide est vide (tout a été retiré)	{}Subtraction: the solid is empty (everything was removed)
{}Découpe demandée mais moteur CSG absent (threejs/CSG.js manquant)	{}Cut requested but CSG engine missing (threejs/CSG.js missing)
Rebuild] échec critique	Rebuild] critical failure
Suppression de face (calcul de fond)	Face deletion (background computation)
Affichage du modèle	Displaying the model
Recalcul en arrière-plan	Background recompute
esquisses projetées	projected sketches
Préparation de « {} »	Preparing “{}”
Régénération	Regeneration
esquisse guide introuvable	guide sketch not found
l'esquisse guide n'a ni ligne, ni arc, ni spline	the guide sketch has no line, arc or spline
point de départ introuvable dans l'esquisse guide	start point not found in the guide sketch
le point de départ n'est pas sur la courbe guide (écart {} mm)	the start point is not on the guide curve (gap {} mm)
le pas × (quantité − 1) dépasse un tour : des exemplaires se superposent	the step × (quantity − 1) exceeds one turn: some instances overlap
aucune longueur dans ce sens : inversez le sens ou partez de l'autre extrémité	no length in this direction: reverse the direction or start from the other end
{} exemplaire(s) au-delà de l'extrémité de la courbe : abandonné(s)	{} instance(s) beyond the end of the curve: dropped
Extrémité A {}	End A {}
Extrémité B {}	End B {}
Milieu de ligne {}	Line midpoint {}
Découpe	Cut
Plot	Boss
Perçage alésé · Ø{}	Reamed hole · Ø{}
Double perçage · Ø{} ↧{} + Ø{}	Double hole · Ø{} ↧{} + Ø{}
Perçage · Ø{}	Hole · Ø{}
taraudé {}	tapped {}
{} · {} arête(s){}	{} · {} edge(s){}
Déplacement de face · {} mm	Face move · {} mm
Déplacer un corps · {} étape(s)	Move a body · {} step(s)
Corps retiré à partir de cette étape	Body removed from this step on
Copie du corps « {} » tel qu'il est à cette étape	Copy of body “{}” as it is at this step
Suppression · {} face(s)	Deletion · {} face(s)
Dépouillage · {}° · {} face(s)	Draft · {}° · {} face(s)
Coque · {} mm · {} face(s) retirée(s)	Shell · {} mm · {} face(s) removed
{} · {} instance(s) — le motif entier (sources + instances) est recopié	{} · {} instance(s) — the whole pattern (sources + instances) is copied
C'est la répétition modifiée elle-même	This is the modified pattern itself
{} » ne se répète pas (instance, perçage normal ou fonction non répétable)	{}” does not repeat (instance, regular hole or non-repeatable feature)
{} » est placée après la répétition : seules les fonctions antérieures se répètent	{}” is placed after the pattern: only earlier features repeat
Cliquez les fonctions dans la timeline : clic = ajouter, reclic = retirer	Click the features in the timeline: click = add, click again = remove
Choix des fonctions terminé	Feature selection finished
Fonctions à répéter — {} choisie(s)	Features to repeat — {} chosen
Terminer le choix	Finish selection
Choisir dans la timeline	Choose in the timeline
Choisir les fonctions répétées en cliquant dans la timeline (en bas de la vue)	Choose the repeated features by clicking in the timeline (at the bottom of the view)
Cliquez les fonctions dans la	Click the features in the
en bas) : clic = ajouter, reclic = retirer. Elles y sont	at the bottom): click = add, click again = remove. They are
entourées de vert	outlined in green
Les fonctions répétées sont	The repeated features are
dans la timeline	in the timeline
Aucune fonction choisie	No feature chosen
Placée APRÈS la répétition : une répétition ne doit répéter que des fonctions antérieures — retirez-la	Placed AFTER the pattern: a pattern must only repeat earlier features — remove it
Retirer « {} » de la répétition	Remove “{}” from the pattern
Répétition : mise à jour impossible ({})	Pattern: update impossible ({})
{}« {} » {} la répétition ({} fonction(s))	{}“{}” {} the pattern ({} feature(s))
ajoutée à	added to
retirée de	removed from
Aucune fonction répétable en amont (extrusion, révolution, balayage, perçage, congé, chanfrein, dépouille, déplacement ou suppression de face, répétition placés avant la répétition)	No repeatable feature upstream (extrusion, revolve, sweep, hole, fillet, chamfer, draft, face move or deletion, pattern placed before the pattern)
Répétition : cliquez les fonctions à répéter dans la timeline (en bas, entourées de vert), puis Appliquer. Astuce : la repetition est depliee dans l arbre et ses sources sont marquees	Pattern: click the features to repeat in the timeline (at the bottom, outlined in green), then Apply. Tip: the pattern is expanded in the tree and its sources are marked
Colonne {} (1ʳᵉ direction), rangée {} (2ᵉ direction)	Column {} (1st direction), row {} (2nd direction)
Exemplaire n° {} (l'original est le n° 1)	Copy no. {} (the original is no. 1)
Symétrie + Linéaire + Symétrie	Mirror + Linear + Mirror
Symétrie + Linéaire	Mirror + Linear
Symétrie double	Double mirror
Linéaire 2 directions	Linear 2 directions
Symétrie	Mirror
Circulaire	Circular
Suivant un profil	Along a path
Linéaire	Linear
esquisse guide introuvable — choisissez-en une	guide sketch not found — choose one
Longueur de la courbe : {} mm · {} · pas {} mm{}	Curve length: {} mm · {} · step {} mm{}
fermée	closed
{} (rép {})	{} (pat {})
Fonction	Feature
Corps	Body
Ajouter une quantité (+1)	Add a quantity (+1)
Enlever une quantité (−1, au moins 2)	Remove a quantity (−1, at least 2)
Nouveau corps VIDE : les fonctions suivantes naîtront dedans (il devient le corps actif)	New EMPTY body: the following features will be created in it (it becomes the active body)
Corps visés	Target bodies
Son corps seul — « {} »	Its own body only — “{}”
La découpe ne retire de la matière qu'à son corps	The cut removes material only from its own body
Tous les corps visibles ({})	All visible bodies ({})
La découpe traverse chaque corps visible à cet instant de la timeline	The cut goes through every body visible at this point of the timeline
Sélection : {}	Selection: {}
Seulement « {} »	Only “{}”
La fonction passe dans « {} » (et ne touche plus « {} »)	The feature moves into “{}” (and no longer touches “{}”)
Plusieurs corps sont visibles : choisir sur lesquels la découpe s'applique	Several bodies are visible: choose which ones the cut applies to
corps visés par « {} »	bodies targeted by “{}”
{} » découpe maintenant « {} » seulement	{}” now cuts only “{}”
{} » découpe les {} corps visibles	{}” now cuts the {} visible bodies
{} » ne découpe plus que « {} »	{}” now cuts only “{}”
{} » est la source d'une répétition « nouveau corps » : la changer de corps recréerait ses exemplaires	{}” is the source of a “new body” pattern: changing its body would recreate its copies
Corps modifié par cette fonction	Body modified by this feature
création d'un corps	body creation
{} » créé et ACTIF (●) : esquissez puis extrudez — la fonction naîtra dedans	{}” created and ACTIVE (●): sketch then extrude — the feature will be created in it
Déplacement refusé : {}	Move refused: {}
Déjà en tête / en fin de corps — rien à décaler	Already at the start / end of the body — nothing to shift
déplacement de « {} »	move of “{}”
Supprimer « {} »{} ? Les autres corps sont conservés	Delete “{}”{}? The other bodies are kept
et ses {} fonction(s)	and its {} feature(s)
suppression de « {} »	deletion of “{}”
{} » est déjà retiré à cet instant de la timeline	{}” is already removed at this point of the timeline
Retirer « {} »	Remove “{}”
{} » retiré à partir de cette étape (timeline) : supprimez l'étape pour le faire revenir	{}” removed from this step on (timeline): delete the step to bring it back
Retirer (timeline)	Remove (timeline)
Comme Fusion 360 : ajoute une étape « Retirer » dans la timeline — le corps disparaît à partir de là, sans rien effacer	Like Fusion 360: adds a “Remove” step in the timeline — the body disappears from there on, nothing is erased
{} élément(s) sélectionné(s) — Suppr pour supprimer, Échap pour désélectionner	{} item(s) selected — Del to delete, Esc to deselect
Sélection vidée	Selection cleared
Supprimer « {} »	Delete “{}”
{} esquisse(s)	{} sketch(es)
{} élément(s) de construction	{} construction item(s)
{} fonction(s)	{} feature(s)
{} fonction(s) en dépendent : elles seront supprimées aussi	{} feature(s) depend on them: they will be deleted too
{} esquisse(s) sont posées sur ses faces : elles resteront, sans hôte	{} sketch(es) are placed on its faces: they will stay, without a host
suppression de {} élément(s)	deletion of {} item(s)
Supprimé : {} — Ctrl+Z pour annuler	Deleted: {} — Ctrl+Z to undo
arête	edge
axe du cercle	circle axis
axe de l'arc	arc axis
Sélectionnez d'abord une face (clic dans la vue)	Select a face first (click in the view)
Sélectionnez d'abord une face ou une arête (clic dans la vue)	Select a face or an edge first (click in the view)
inverser la direction de « {} »	reverse the direction of “{}”
direction de « {} »	direction of “{}”
{} : {} sélectionnée	{}: {} selected
2ᵉ direction	2nd direction
Plan	Plane
Répétition : cliquez au moins une fonction à répéter dans la timeline (en bas de la vue)	Pattern: click at least one feature to repeat in the timeline (at the bottom of the view)
Répétition suivant un profil : choisissez l'esquisse guide	Pattern along a path: choose the guide sketch
Répétition : {} fonction(s) copiée(s) — « {} » — à l'édition, « 🎯 Choisir dans la timeline » change les fonctions répétées	Pattern: {} feature(s) copied — “{}” — when editing, “🎯 Choose in the timeline” changes the repeated features
Unir	Join
Les copies s'unissent au corps de leur source (un seul solide)	The copies join the body of their source (a single solid)
Nouveau corps	New body
Chaque exemplaire devient un corps séparé (un par exemplaire et par corps source)	Each copy becomes a separate body (one per copy and per source body)
Annuler le choix	Cancel selection
Choisir dans la vue	Choose in the view
Choisir le départ à la souris : cliquez un point orange de la courbe guide dans la vue (Échap pour annuler)	Choose the start with the mouse: click an orange point of the guide curve in the view (Esc to cancel)
Choix du départ annulé	Start selection canceled
Aucune esquisse ne contient de ligne, d'arc ou de spline : dessinez la courbe guide (ou projetez des arêtes du 3D) dans une esquisse, avec un point sur la courbe pour le départ	No sketch contains a line, arc or spline: draw the guide curve (or project 3D edges) in a sketch, with a point on the curve for the start
Esquisse qui porte la courbe guide (lignes, arcs, splines, arêtes projetées)	Sketch holding the guide curve (lines, arcs, splines, projected edges)
Courbe guide	Guide curve
départ actuel)	current start)
Point d'accroche de l'original : point d'esquisse sur la courbe, extrémité (courbe ouverte), sommet ou milieu d'une ligne	Anchor point of the original: sketch point on the curve, end (open curve), vertex or midpoint of a line
Départ	Start
Réparti sur la longueur	Spread over the length
Pas imposé	Fixed step
Espacement	Spacing
Pas le long de la courbe (mm)	Step along the curve (mm)
Fixe (translation)	Fixed (translation)
Suit la tangente	Follows the tangent
Fixe : les copies restent parallèles à l'original · Suit la tangente : elles tournent avec la courbe	Fixed: the copies stay parallel to the original · Follows the tangent: they turn with the curve
Inverser le sens	Reverse direction
Parcourir la courbe dans l'autre sens (utile avec un pas imposé, ou si le départ n'est pas une extrémité)	Travel the curve the other way (useful with a fixed step, or if the start is not an end)
Sens	Direction
Courbe fermée : le départ est aussi l'arrivée — la dernière copie s'arrête un pas avant. Courbe ouverte : de l'extrémité de départ à l'autre. Quantité = original compris	Closed curve: the start is also the end — the last copy stops one step before. Open curve: from the start end to the other. Quantity = original included
Exemplaires à enlever	Copies to remove
Afficher une case à cocher sous chaque copie, dans la vue 3D (réglage retenu)	Show a checkbox under each copy, in the 3D view (setting remembered)
Cases dans la vue 3D	Checkboxes in the 3D view
{} enlevé(s) sur {}	{} removed out of {}
{}n° 1 = l'original (toujours gardé). Les autres exemplaires ne bougent pas	{}No. 1 = the original (always kept). The other copies do not move
Colonne·rangée	Column·row
Choisissez les fonctions à répéter en les	Choose the features to repeat by
cliquant dans la timeline	clicking in the timeline
en bas de la vue) : elles s'y entourent de vert	at the bottom of the view): they are outlined in green there
Aperçu rouge	Red preview
les fonctions choisies, recopiées comme elles le seront (volume ajouté ou enlevé, faces des congés et dépouilles) — pour contrôler le plan, l'axe ou le pas avant de valider. Une répétition choisie recopie son motif entier	the chosen features, copied as they will be (volume added or removed, fillet and draft faces) — to check the plane, axis or step before confirming. A chosen pattern copies its entire motif
Quantité, original compris (6 = l'original + 5 copies)	Quantity, original included (6 = the original + 5 copies)
Face / arête	Face / edge
Face sélectionnée → plan	Selected face → plane
Face / arête sélectionnée → direction	Selected face / edge → direction
Plan de symétrie : normale de la face sélectionnée	Mirror plane: normal of the selected face
Direction de l'arête sélectionnée (axe d'un cercle ou d'un arc), sinon normale de la face sélectionnée	Direction of the selected edge (axis of a circle or arc), otherwise normal of the selected face
Ajouter une étape Linéaire : l'opération et son image sont répétées en ligne (puis reprises par la 2ᵉ symétrie si elle est cochée)	Add a Linear step: the operation and its image are repeated in a line (then taken up by the 2nd mirror if checked)
Direction de l'étape Linéaire	Direction of the Linear step
Arête / face → direction	Edge / face → direction
Direction de l'arête sélectionnée, sinon normale de la face sélectionnée	Direction of the selected edge, otherwise normal of the selected face
Quantité	Quantity
Quantité en ligne, original compris (3 = l'original + 2 copies)	Quantity in the line, original included (3 = the original + 2 copies)
Ajouter un 2ᵉ plan : la 1ʳᵉ symétrie est comprise dans la 2ᵉ, ainsi que l'opération initiale	Add a 2nd plane: the 1st mirror is included in the 2nd, as is the initial operation
Symétrie (2ᵉ plan)	Mirror (2nd plane)
2ᵉ plan (symétrie double)	2nd plane (double mirror)
2ᵉ plan de symétrie	2nd mirror plane
Face → 2ᵉ plan	Face → 2nd plane
Prend la normale de la face sélectionnée comme 2ᵉ plan	Takes the normal of the selected face as the 2nd plane
Ajouter une 2ᵉ direction : la ligne de la 1ʳᵉ direction est répétée le long de la 2ᵉ (grille)	Add a 2nd direction: the line of the 1st direction is repeated along the 2nd (grid)
2ᵉ direction (grille)	2nd direction (grid)
Axe de la 2ᵉ direction	Axis of the 2nd direction
Quantité dans la 2ᵉ direction, original compris	Quantity in the 2nd direction, original included
Face / arête → 2ᵉ direction	Face / edge → 2nd direction
Prend la direction de l'arête sélectionnée (axe d'un cercle) ou la normale de la face sélectionnée	Takes the direction of the selected edge (axis of a circle) or the normal of the selected face
Opération	Operation
Angle total (°)	Total angle (°)
Appliquer	Apply
Quitter	Exit
exemplaires enlevés de « {} »	copies removed from “{}”
Exemplaire enlevé — décochez sa case pour le remettre	Copy removed — uncheck its box to restore it
Exemplaire remis	Copy restored
{} — cochez pour l'enlever, décochez pour le remettre	{} — check to remove, uncheck to restore
Esquisse supprimée	Sketch deleted
plan {} · {} entités	plane {} · {} entities
Liens perdus	Lost links
Éditer	Edit
Changer de face	Change face
Extruder	Extrude
Fonction supprimée	Feature deleted
Fonction verrouillée	Feature locked
est exclue du rejeu : le marqueur temps s'arrête avant elle	is excluded from the replay: the time marker stops before it
Lever le marqueur	Lift the marker
est retiré à partir de cette étape de la timeline. Rien n'est effacé : supprimez cette étape (ou reculez le marqueur avant elle) pour le faire revenir	is removed from this step of the timeline on. Nothing is erased: delete this step (or move the marker back before it) to bring it back
Déplacement de face	Face move
Face visée : centre ({}) mm, normale ({})	Target face: center ({}) mm, normal ({})
{} faces visées : {} mm	{} target faces: {} mm
face(s) perdue(s) — « 📐 Re-sélectionner » puis cliquez la face qui la remplace	face(s) lost — “📐 Reselect” then click the face that replaces it
Positif : la face avance. Négatif : elle rentre. 0 : la fonction ne fait rien	Positive: the face moves out. Negative: it moves in. 0: the feature does nothing
Re-sélectionner	Reselect
Dépouillage	Draft
face(s) retrouvée(s) — {} perdue(s) : re-sélectionnez les faces, puis cliquez celle qui remplace la face perdue	face(s) found — {} lost: reselect the faces, then click the one that replaces the lost face
Les faces sont retrouvées à chaque rejeu par leur position et leur normale	The faces are found again at each replay by their position and normal
Face de référence (plan neutre) : centre ({}) mm	Reference face (neutral plane): center ({}) mm
Angle hors bornes : −90 < a < 90°, non nul (négatif = sens inversé)	Angle out of range: −90 < a < 90°, non-zero (negative = reversed direction)
Angle de démoulage : chaque face retenue pivote de cet angle autour de sa ligne d'intersection avec le plan neutre. Sens effectif {}° : la pièce {} le long de la normale du plan neutre	Draft angle: each chosen face rotates by this angle around its line of intersection with the neutral plane. Effective direction {}°: the part {} along the neutral plane normal
se resserre	tapers in
s'évase	flares out
Re-sélectionner les faces	Reselect the faces
Coque (évidage)	Shell (hollowing)
{} face(s) retirée(s)	{} face(s) removed
Ouverture(s) : {}	Opening(s): {}
La paroi doit être strictement positive	The wall must be strictly positive
Paroi (mm)	Wall (mm)
L'intérieur est creusé de cette épaisseur sous chaque face conservée	The inside is hollowed out by this thickness under each kept face
Suppression de face	Face deletion
face(s) supprimée(s) — {} perdue(s) ou refusée(s) : « ⌫ Modifier les faces », puis cliquez celle qui remplace la face perdue	face(s) deleted — {} lost or refused: “⌫ Edit faces”, then click the one that replaces the lost face
Face(s) retirée(s) : {}	Face(s) removed: {}
Les faces voisines sont prolongées jusqu'à se rejoindre (congé → arête vive, trou → rebouché). Pour revenir en arrière : Ctrl+Z ou supprimer cette fonction	The neighboring faces are extended until they meet (fillet → sharp edge, hole → filled). To go back: Ctrl+Z or delete this feature
Modifier les faces	Edit faces
Congé R{} · {} verticale(s)	Fillet R{} · {} vertical edge(s)
Congé 3 faces · {} face(s)	3-face fillet · {} face(s)
Perçage	Hole
Révolution	Revolve
Balayage	Sweep
Lissage	Loft
Maillage	Mesh
Combiner	Combine
arêtes retrouvées — {} perdue(s)	edges found — {} lost
Introuvables, près de : {}	Not found, near: {}
La pièce a bougé depuis la sélection. Modifiez le congé (double-clic) : l'arête perdue attend celle qui la remplace, et en reprend la taille	The part has moved since the selection. Edit the fillet (double-click): the lost edge waits for its replacement and takes over its size
Non fait sur {}/{}	Not done on {}/{}
arête(s) : le noyau les refuse ou les ignore	edge(s): the kernel refuses or ignores them
Près de : {}	Near: {}
{} · {} copie(s) · {} instance(s)	{} · {} copy(ies) · {} instance(s)
sources de « {} »	sources of “{}”
Prendre la direction de la sélection dans la vue : arête droite (sa direction), cercle ou arc (son axe), sinon face (sa normale)	Take the direction of the selection in the view: straight edge (its direction), circle or arc (its axis), otherwise face (its normal)
type de « {} »	type of “{}”
opération de « {} »	operation of “{}”
{} corps créé(s) — un par exemplaire{}	{} body(ies) created — one per copy{}
renommer, colorer ou combiner chacun dans l'arbre	rename, color or combine each in the tree
Aucune source n'ajoute de matière (découpe, congé, dépouille…) : les corps créés restent vides. Cochez aussi l'extrusion de base, ou choisissez « Unir »	No source adds material (cut, fillet, draft…): the created bodies stay empty. Also check the base extrusion, or choose “Join”
Rétablir {} exemplaire(s) supprimé(s)	Restore {} removed copy(ies)
exemplaires de « {} » rétablis	copies of “{}” restored
profil de « {} »	profile of “{}”
Prendre le plan de la face sélectionnée dans la vue (sa normale)	Take the plane of the face selected in the view (its normal)
Inverser la direction	Reverse direction
étape Linéaire de « {} »	Linear step of “{}”
direction linéaire	linear direction
quantité linéaire	linear quantity
distance linéaire	linear distance
2ᵉ plan (double)	2nd plane (double)
2ᵉ plan de « {} »	2nd plane of “{}”
2ᵉ plan	2nd plane
Prendre le 2ᵉ plan de la face sélectionnée dans la vue (sa normale)	Take the 2nd plane from the face selected in the view (its normal)
Les deux plans sont identiques : la 2ᵉ passe est sans effet	The two planes are identical: the 2nd pass has no effect
sélectionnez une arête (ou une face) dans la vue, puis cliquez 🎯 — la direction devient « Face / arête ». ⇄ : sens opposé	select an edge (or a face) in the view, then click 🎯 — the direction becomes “Face / edge”. ⇄: opposite direction
2ᵉ direction de « {} »	2nd direction of “{}”
2ᵉ axe	2nd axis
Inverser la 2ᵉ direction	Reverse the 2nd direction
Quantité 2	Quantity 2
Grille {} × {} = {} exemplaires, original compris{}	Grid {} × {} = {} copies, original included{}
limité à {} copies	limited to {} copies
Congé R{} ({} arête(s))	Fillet R{} ({} edge(s))
Rayon (mm)	Radius (mm)
{}/{} arêtes retrouvées	{}/{} edges found
{}/{} arêtes retrouvées — cliquez « Modifier la sélection »	{}/{} edges found — click “Edit selection”
Arête {}	Edge {}
arête ancrée	anchored edge
{} de cette arête	{} of this edge
Rayon	Radius
Retirer	Remove
Distance égale	Equal distance
Deux distances	Two distances
Angle du chanfrein : 0 < a < 90°	Chamfer angle: 0 < a < 90°
Distance 2 : valeur strictement positive	Distance 2: strictly positive value
Inverser les faces	Swap faces
{} Première face : celle qui regarde le plus vers le haut, sinon vers +X puis +Y	{} First face: the one facing most upward, otherwise toward +X then +Y
D1 (distance par arête) sur la première face, angle entre le chanfrein et cette face	D1 (distance per edge) on the first face, angle between the chamfer and this face
D1 (distance par arête) sur la première face, D2 sur l'autre	D1 (distance per edge) on the first face, D2 on the other
Modifier la sélection	Edit selection
{} de « {} »	{} of “{}”
corps vide — esquissez puis extrudez	empty body — sketch then extrude
Corps non reconstruit	Body not rebuilt
Activer ce corps	Activate this body
{} » ACTIF : les nouvelles fonctions naîtront dedans	{}” ACTIVE: new features will be created in it
Axe {} de l'origine	Origin {} axis
Référence des constructions : plan à un angle, axe, repère	Construction reference: plane at an angle, axis, coordinate system
Plan normal à cet axe	Plane normal to this axis
Esquisse sur ce plan	Sketch on this plane
Plan décalé	Offset plane
Sélectionnez un plan / esquisse / fonction / corps dans l'arbre	Select a plane / sketch / feature / body in the tree
Matériau	Material
Matériau du corps : sa couleur à l'écran, sa masse estimée et son aspect dans l'atelier RENDU	Body material: its color on screen, its estimated mass and its look in the RENDER workshop
Masse ≈ {} ({} g/cm³ · {} cm³)	Mass ≈ {} ({} g/cm³ · {} cm³)
Couleur du corps	Body color
Couleur de CE corps — la même dans l'arbre, au clic-droit et à l'écran	Color of THIS body — the same in the tree, in the right-click menu and on screen
Intensité	Intensity
100 % = opaque · on voit au travers SANS que la pièce perde son éclat	100 % = opaque · you see through WITHOUT the part losing its shine
Transparence	Transparency
0 % = opaque · on voit au travers de la pièce : poches, perçages, arêtes cachées	0 % = opaque · you see through the part: pockets, holes, hidden edges
{} · esquisse	{} · sketch
Cette esquisse n'est utilisée par aucune fonction : rien à répéter	This sketch is not used by any feature: nothing to repeat
pas encore créé)	not created yet)
retiré)	removed)
masqué)	hidden)
Marqueur au début du fil	Marker at the start of the timeline
Marqueur une fonction plus tôt	Marker one feature earlier
Marqueur une fonction plus tard	Marker one feature later
Marqueur en fin de fil (tout rejouer)	Marker at the end of the timeline (replay everything)
Film de construction : rejouer l'historique en plein écran, une fonction à la fois (98-film)	Construction movie: replay the history full screen, one feature at a time (98-film)
Corps actif : les nouvelles fonctions naîtront dedans	Active body: new features will be created in it
Corps actif	Active body
Déplacement impossible ici : une fonction reste dans son corps, une répétition se déplace en bloc	Move impossible here: a feature stays in its body, a pattern moves as a block
Répétée{}	Repeated{}
clic = la retirer	click = remove it
Peut être répétée — clic = l'ajouter	Can be repeated — click = add it
Ne peut pas être répétée ici	Cannot be repeated here
Marqueur temps — glisser pour rejouer jusqu'à une autre étape (au-delà : grisé, hors rejeu)	Time marker — drag to replay up to another step (beyond: grayed out, not replayed)
Marqueur temps (fin du fil) — glisser vers la gauche pour revenir en arrière dans l'historique	Time marker (end of timeline) — drag left to go back in the history
{} : double-clic pour les réparer	{}: double-click to repair them
face ou arête perdue : double-clic pour la resélectionner	lost face or edge: double-click to reselect it
à vérifier (résultat incomplet)	to check (incomplete result)
{} Clic = sélectionner · double-clic = {}	{} Click = select · double-click = {}
hors rejeu (au-delà du marqueur)	not replayed (beyond the marker)
masqué	hidden
modifier l'esquisse	edit the sketch
éditer	edit
glisser = réordonner dans le corps (avec son esquisse)	drag = reorder within the body (with its sketch)
glisser = déplacer avec sa fonction	drag = move with its feature
Fil vide — créez une esquisse puis une extrusion	Empty timeline — create a sketch then an extrusion
Départ : cliquez un point orange de la courbe guide — Échap pour annuler	Start: click an orange point of the guide curve — Esc to cancel
Départ : {} · {} — clic pour le prendre	Start: {} · {} — click to take it
Départ : aucune courbe guide avec un point proposable (dessinez la courbe, avec un point dessus, dans une esquisse)	Start: no guide curve with a selectable point (draw the curve, with a point on it, in a sketch)
Départ : cliquez un point orange de la courbe guide (point d'esquisse, extrémité, sommet, milieu de ligne) — Échap pour annuler	Start: click an orange point of the guide curve (sketch point, end, vertex, line midpoint) — Esc to cancel
Départ : aucun point de la courbe guide sous le curseur — cliquez un point orange (Échap pour annuler)	Start: no guide curve point under the cursor — click an orange point (Esc to cancel)
Départ : {} · {}	Start: {} · {}
Nom du document	Document name
Rechercher dans l'arbre (nom, type…)	Search the tree (name, type…)
Rechercher dans l'arbre	Search the tree
Aucun résultat pour « {} »	No results for “{}”
Repères du composant : cibles d'un alignement · clic sur un repère = la vue tourne autour	Component coordinate systems: alignment targets · click a coordinate system = the view rotates around it
Déplier / replier	Expand / collapse
Repères	Coordinate systems
Origine de « {} »	Origin of “{}”
Repère du composant : cible d'un alignement · clic = la vue tourne autour	Component coordinate system: alignment target · click = the view rotates around it
Repère de construction du composant : cible d'un alignement · clic = la vue tourne autour	Component construction coordinate system: alignment target · click = the view rotates around it
Aucun composant : « Nouveau composant » ou « Insérer »	No component: “New component” or “Insert”
Antériorité : {} — déplacez l'une ou l'autre pour rétablir l'ordre	Precedence: {} — move one or the other to restore the order
Monter dans le corps	Move up in the body
Descendre dans le corps	Move down in the body
{}Clic = sélectionner · Ctrl+clic = ajouter au lot · Shift+clic = plage · Suppr = supprimer · double-clic = modifier l'esquisse · 👁 = afficher/masquer	{}Click = select · Ctrl+click = add to batch · Shift+click = range · Del = delete · double-click = edit the sketch · 👁 = show/hide
Clic = sélectionner · Ctrl+clic = ajouter au lot · Shift+clic = plage · double-clic = éditer congé/chanfrein exact · 👁 = afficher/masquer · ▲▼ = décaler dans le corps	Click = select · Ctrl+click = add to batch · Shift+click = range · double-click = edit exact fillet/chamfer · 👁 = show/hide · ▲▼ = shift within the body
Origine	Origin
Repère de l'origine · Z↑ haut · Y arrière	Origin coordinate system · Z↑ up · Y back
Repère de l'origine : point central, axes X/Y/Z et 3 plans cliquables (un clic sur un plan le sélectionne) · 👁 = montrer/masquer	Origin coordinate system: center point, X/Y/Z axes and 3 clickable planes (one click on a plane selects it) · 👁 = show/hide
Afficher / masquer le repère	Show / hide the coordinate system
Repère	Coordinate system
X Y Z + plans	X Y Z + planes
Repère de l'origine : cliquez un de ses 3 petits plans dans la vue pour le sélectionner (esquisse dessus, référence)	Origin coordinate system: click one of its 3 small planes in the view to select it (sketch on it, reference)
Clic = sélectionner · double-clic = esquisse dessus · 👁 = montrer/masquer · {}	Click = select · double-click = sketch on it · 👁 = show/hide · {}
Afficher / masquer le plan	Show / hide the plane
arrière	back
Axe {} de l'origine — référence d'un plan à un angle, d'un axe, d'un repère	Origin {} axis — reference for an angled plane, an axis, a coordinate system
Esquisses de la pièce	Part sketches
{} : double-clic pour les réparer (fenêtre des liens perdus)	{}: double-click to repair them (lost links window)
Clic = rejouer toute la timeline (lever le marqueur)	Click = replay the whole timeline (lift the marker)
Temps bloqué avant « {} »	Time frozen before “{}”
fonction(s) rejouée(s)	feature(s) replayed
fonction supprimée)	feature deleted)
Rejouer tout	Replay all
Corps 1	Body 1
marqueur ici — {} fonction(s) masquée(s) sous le marqueur	marker here — {} feature(s) hidden below the marker
Déplier / replier les fonctions copiées	Expand / collapse the copied features
Monter dans le corps (bloc entier)	Move up in the body (whole block)
Descendre dans le corps (bloc entier)	Move down in the body (whole block)
Opération Nouveau corps : un corps par exemplaire	New body operation: one body per copy
Aucune source choisie	No source chosen
Clic = sélectionner · ▶/▼ = montrer/masquer les fonctions copiées · ▲▼ = décaler le bloc dans le corps{}	Click = select · ▶/▼ = show/hide the copied features · ▲▼ = shift the block within the body{}
AUCUNE source : la répétition ne produit rien	NO source: the pattern produces nothing
Instance n°{} de la répétition — clic = sélectionner la répétition · Ctrl+clic = ajouter au lot à supprimer	Pattern instance no. {} — click = select the pattern · Ctrl+click = add to the batch to delete
Source de la répétition sélectionnée	Source of the selected pattern
Déplier / replier l'arborescence du STEP	Expand / collapse the STEP tree
Déplier / replier les fonctions du corps	Expand / collapse the body features
Ce corps naît plus loin dans la timeline : il n'existe pas encore au marqueur	This body is created later in the timeline: it does not exist yet at the marker
pas encore créé	not created yet
Corps créé par la répétition « {} » (opération Nouveau corps)	Body created by the pattern “{}” (New body operation)
Rejeu ACTIF : toutes les fonctions de ce corps sont recalculées — cliquer pour les EXCLURE (le corps reste visible)	Replay ON: all features of this body are recomputed — click to EXCLUDE them (the body stays visible)
Rejeu ÉTEINT : toutes les fonctions de ce corps sont exclues (grisées) — cliquer pour les inclure	Replay OFF: all features of this body are excluded (grayed out) — click to include them
Corps visible dans la 3D — cliquer pour le CACHER (il reste dans le rejeu et l'export)	Body visible in 3D — click to HIDE it (it stays in the replay and the export)
Corps masqué dans la 3D (vue seule) — cliquer pour l'AFFICHER. Aucune fonction n'est touchée	Body hidden in 3D (view only) — click to SHOW it. No feature is touched
{}Clic = sélectionner et ACTIVER (les nouvelles fonctions naîtront dans « {} ») · ▶/▼ = replier · ⏻ = rejeu (inclure/exclure ses fonctions du recalcul) · 👁 = vue 3D seule · clic droit = renommer / supprimer · ➕ additif / ➖ découpe	{}Click = select and ACTIVATE (new features will be created in “{}”) · ▶/▼ = collapse · ⏻ = replay (include/exclude its features from the recompute) · 👁 = 3D view only · right-click = rename / delete · ➕ additive / ➖ cut
Corps absent du résultat à partir de « {} » : reculez le marqueur avant cette étape pour le retrouver	Body absent from the result from “{}” on: move the marker back before this step to find it again
Pièce en cours de modélisation	Part being modeled
Afficher / masquer le contenu (lecture seule)	Show / hide the content (read-only)
Composant racine (le fichier) · double-clic = le modéliser	Root component (the file) · double-click = model it
Fixée	Fixed
Instance de répétition : position imposée par sa source	Pattern instance: position imposed by its source
Liaison	Joint
Alignée sur un repère (rigide)	Aligned to a coordinate system (rigid)
Rigide	Rigid
Relations entre faces : {}	Face relations: {}
Clic = sélectionner · Ctrl+clic = ajouter au lot · Shift+clic = plage · Suppr = supprimer le lot · double-clic = modéliser · ▶ = contenu · clic droit = menu	Click = select · Ctrl+click = add to batch · Shift+click = range · Del = delete the batch · double-click = model · ▶ = content · right-click = menu
Double-clic = modéliser ce composant · ▶ = contenu	Double-click = model this component · ▶ = content
visibilité	visibility
Modéliser ce composant	Model this component
Placer ses composants	Place its components
Déplacer	Move
Nouvelle occurrence	New instance
Modifier la répétition	Edit the pattern
Libérer	Release
Fixer	Fix
Renommer le composant	Rename the component
Modifier la pièce normalisée	Edit the standard part
le lot ({})	the batch ({})
Afficher / masquer les occurrences	Show / hide the instances
Afficher / masquer toutes les occurrences	Show / hide all instances
{} fixée(s)	{} fixed
{} liée(s) / alignée(s)	{} joined / aligned
{} occurrences de « {} » · ▶ = les détailler · Ctrl+clic = toutes au lot · 👁 = toutes · double-clic = modéliser le composant	{} instances of “{}” · ▶ = expand them · Ctrl+click = all to batch · 👁 = all · double-click = model the component
Normalisés	Standard parts
Pièces du catalogue normalisé (vis, écrous, rondelles…)	Standard catalog parts (screws, nuts, washers…)
toutes les pièces normalisées	all standard parts
Profilés	Profiles
Profilés alu et leurs accessoires	Aluminum profiles and their accessories
tous les profilés	all profiles
Vitres	Panels
Vitres du bâti : un clic pour changer leur matière	Frame panels: one click to change their material
toutes les vitres	all panels
Aimants	Magnets
Aimants permanents	Permanent magnets
tous les aimants	all magnets
Afficher / masquer {}	Show / hide {}
{} · ▶ = les détailler · 👁 = toutes	{} · ▶ = expand them · 👁 = all
{} occurrence(s) de {} composant(s) sous la racine · glisser un composant sur un autre pour le déplacer (positions, relations et timeline inchangées)	{} instance(s) of {} component(s) under the root · drag a component onto another to move it (positions, relations and timeline unchanged)
Composants	Components
Trier les composants par nom (…-002 avant …-010) — positions, relations et timeline inchangées · Ctrl+Z pour revenir	Sort the components by name (…-002 before …-010) — positions, relations and timeline unchanged · Ctrl+Z to undo
Composants déjà rangés par nom	Components already sorted by name
Vérifier les sources	Check sources
{} composant(s) lié(s){}	{} linked component(s){}
Clic = vérifier les sources sur le disque (et autoriser l'accès au dossier de projets)	Click = check the sources on disk (and allow access to the projects folder)
Répétitions	Patterns
Répétitions de composants · clic sur une ligne = la modifier (mode Placer)	Component patterns · click a row = edit it (Place mode)
{} de {} dans « {} » : {} instance(s) · clic = modifier · clic droit = menu	{} of {} in “{}”: {} instance(s) · click = edit · right-click = menu
Modifier	Edit
Supprimer la répétition	Delete the pattern
{} — double-clic = modifier l'esquisse	{} — double-click = edit the sketch
{} » : double-clic pour la modifier	{}”: double-click to edit it
Lecture seule : double-clic pour modéliser « {} »	Read-only: double-click to model “{}”
Lecture seule — double-clic = modéliser « {} »{}	Read-only — double-click = model “{}”{}
et sélectionner cette fonction	and select this feature
Esquisses	Sketches
Liaisons	Joints
Occurrences placées par une liaison ou un alignement · clic sur une ligne = la piloter (mode Placer)	Instances placed by a joint or an alignment · click a row = drive it (Place mode)
telle que construite	as built
{} de « {} » → {} · clic = la piloter (mode Placer) · Ctrl+clic = ajouter au lot · Shift+clic = plage	{} of “{}” → {} · click = drive it (Place mode) · Ctrl+click = add to batch · Shift+click = range
Alignement	Alignment
{} » vise des faces ou arêtes de son corps : elle ne change pas de corps (seules extrusion, révolution et perçage le peuvent)	{}” targets faces or edges of its body: it does not change body (only extrusion, revolve and hole can)
{} » vers « {} »	{}” to “{}”
{} » s'applique maintenant à « {} »	{}” now applies to “{}”
Rien à déplacer	Nothing to move
source de la répétition	pattern source
face portant la courbe guide « {} »	face carrying the guide curve “{}”
fonction visée	target feature
cible « jusqu'à »	“up to” target
face portant l'esquisse « {} »	face carrying the sketch “{}”
déplacement de la face portant l'esquisse « {} »	move of the face carrying the sketch “{}”
plan de construction « {} » de l'esquisse « {} »	construction plane “{}” of the sketch “{}”
face portant l'esquisse « {} », projetée dans « {} »	face carrying the sketch “{}”, projected into “{}”
faces ou arêtes créées par « {} »	faces or edges created by “{}”
{} » doit rester après « {} » ({})	{}” must stay after “{}” ({})
{} » ({}) est placée APRÈS	{}” ({}) is placed AFTER
opération	operation
Rien à annuler	Nothing to undo
Annulation impossible (instantané illisible)	Undo impossible (snapshot unreadable)
Annulé : {}	Undone: {}
{} étape(s) restante(s))	{} step(s) left)
plus rien à annuler	nothing left to undo
Rien à rétablir	Nothing to redo
Rétablissement impossible (instantané illisible)	Redo impossible (snapshot unreadable)
Rétabli : {}	Redone: {}
paroi tenue à {} mm près au ras des ouvertures	wall held within {} mm next to the openings
Annuler	Cancel
Annuler le dernier tracé (Ctrl+Z)	Undo the last stroke (Ctrl+Z)
Rétablir ({})	Redo ({})
Rétablir	Redo
Rétablir le tracé (Ctrl+Y)	Redo the stroke (Ctrl+Y)
Annuler : {} (Ctrl+Z)	Undo: {} (Ctrl+Z)
Rétablir : {} (Ctrl+Y)	Redo: {} (Ctrl+Y)
Annuler la dernière modification du modèle (Ctrl+Z)	Undo the last model change (Ctrl+Z)
Rétablir la modification annulée (Ctrl+Y)	Redo the undone change (Ctrl+Y)
Clic = sélectionner · Ctrl+clic = ajouter au lot · Shift+clic = plage · Suppr = supprimer le lot · Ctrl+Z = annuler · double-clic = éditer · clic droit = menu (renommer / temps / supprimer)	Click = select · Ctrl+click = add to batch · Shift+click = range · Del = delete the batch · Ctrl+Z = undo · double-click = edit · right-click = menu (rename / time / delete)
Sélection multiple annulée	Multiple selection canceled
Composant	Component
Racine	Root
Point d'accroche	Snap point
Pivot	Revolute
Glissière	Slider
Pivot glissant	Cylindrical
Rotule	Ball
Translation X	X translation
Translation Y	Y translation
Translation Z	Z translation
Rotation X	X rotation
Rotation Y	Y rotation
Rotation Z	Z rotation
la cible est dans l'occurrence elle-même	the target is in the instance itself
point d'accroche introuvable (« {} » : la face a disparu ?) — position mémorisée	snap point not found (“{}”: has the face disappeared?) — position remembered
repère du composant introuvable	component coordinate system not found
repère cible introuvable	target coordinate system not found
{} : position mémorisée	{}: position remembered
alignement circulaire	circular alignment
relations circulaires	circular relations
nouveau composant	new component
nouvelle occurrence	new instance
Assemblage	Assembly
références circulaires entre composants : position mémorisée	circular references between components: position remembered
Références circulaires entre {} : recalcul arrêté, positions gardées	Circular references between {}: recompute stopped, positions kept
Rotation de la vue autour de « {} » (clic à nouveau ou Échap : autour des pièces)	View rotation around “{}” (click again or Esc: around the parts)
Rotation de la vue autour des pièces	View rotation around the parts
Fermez d'abord l'esquisse	Close the sketch first
Placer les composants de « {} » : clic = sélectionner · double-clic = modéliser{}	Place the components of “{}”: click = select · double-click = model{}
Échap = remonter	Esc = go up
Modéliser « {} »{}	Model “{}”{}
le reste de l'assemblage est autour. « Placer » pour déplacer ses composants	the rest of the assembly is around it. “Place” to move its components
lecture du STEP	reading the STEP
Composant isolé — clic droit › 👁 Tout afficher (ou Ctrl+Z) pour revenir	Component isolated — right-click › 👁 Show all (or Ctrl+Z) to go back
tout afficher	show all
{} — composant « {} »{} Double-clic = modéliser ce composant	{} — component “{}”{} Double-click = model this component
fixée	fixed
alignée	aligned
Aucun composant ici	No component here
{} composants sélectionnés — Suppr pour supprimer, Échap pour désélectionner	{} components selected — Del to delete, Esc to deselect
Nouveau composant « {} » dans « {} » : créez une esquisse. « Placer » pour le positionner	New component “{}” in “{}”: create a sketch. “Place” to position it
Nouvelle occurrence : sélectionnez d'abord le composant à répéter (mode Placer)	New instance: first select the component to repeat (Place mode)
Occurrence {} ajoutée (décalée en X). Placez-la, ou alignez un repère	Instance {} added (offset in X). Place it, or align a coordinate system
libérer	release
Supprimer l'occurrence « {} » ?{}	Delete the instance “{}”?{}
C'est la dernière du composant « {} » : il sera supprimé avec ses sous-composants (Ctrl+Z pour annuler)	It is the last one of the component “{}”: it will be deleted with its subcomponents (Ctrl+Z to undo)
Supprimer {} occurrences ? · {}	Delete {} instances? · {}
Dernières occurrences de : {} — ces composants seront supprimés avec leurs sous-composants (Ctrl+Z pour annuler)	Last instances of: {} — these components will be deleted with their subcomponents (Ctrl+Z to undo)
suppression de {} occurrences	deletion of {} instances
Nom du composant (toutes ses occurrences)	Component name (all its instances)
Composant actif	Active component
Placer les composants de « {} »	Place the components of “{}”
Modéliser « {} » (sortir de l'édition de la pièce)	Model “{}” (leave part editing)
Modéliser	Model
Modéliser la pièce : esquisses, fonctions, corps (en mode Placer : la pièce sélectionnée)	Model the part: sketches, features, bodies (in Place mode: the selected part)
Assembler	Assemble
Placer les pièces dans l'assemblage : déplacer, aligner, liaisons (depuis une pièce sans sous-composants : l'assemblage qui la contient, elle sélectionnée)	Place the parts in the assembly: move, align, joints (from a part without subcomponents: the assembly that contains it, with it selected)
{} · placer ses composants	{} · place its components
{} composant(s) placé(s) ici, {} composant(s) dans le fichier. Cliquez un composant (vue ou arbre) ; double-clic = le modéliser	{} component(s) placed here, {} component(s) in the file. Click a component (view or tree); double-click = model it
Nouveau composant	New component
Insérer	Insert
Modéliser « {} »	Model “{}”
Remonter	Go up
Enregistrer les images des pièces dans le fichier (ouverture rapide sur un autre poste, fichier plus lourd)	Save the part images in the file (fast opening on another computer, larger file)
{} composants sélectionnés	{} components selected
Ctrl+clic dans l'arbre = ajouter / retirer · Shift+clic = plage · Suppr = supprimer le lot · Échap = désélectionner	Ctrl+click in the tree = add / remove · Shift+click = range · Del = delete the batch · Esc = deselect
Afficher	Show
Répéter le lot	Repeat the batch
Composant « {} » · {} occurrence(s){}	Component “{}” · {} instance(s){}
{} sous-composant(s)	{} subcomponent(s)
Lié à {}	Linked to {}
modifié ici (écrit à l'enregistrement)	modified here (written on save)
Fait partie d'un composant lié	Part of a linked component
Position : {} · Z : {}	Position: {} · Z: {}
Occurrence	Instance
Lecture impossible : {}	Read impossible: {}
Tri impossible : {}. Le fichier entier peut quand même être importé ({}) : la lecture sera longue	Sorting impossible: {}. The whole file can still be imported ({}): reading will take a long time
Importer tout le fichier	Import the whole file
{} arête(s) choisie(s) à la main introuvable(s) sur la pièce courante	{} hand-picked edge(s) not found on the current part
une pièce n’est plus retrouvée, la tôle a été modifiée après la tôlerie : le déplié serait incomplet	a part can no longer be found, the sheet was changed after the sheet metal feature: the flat pattern would be incomplete
Fichier illisible	Unreadable file
Ce n'est pas un projet ConceptCAD	This is not a ConceptCAD project
Ce fichier semble déjà présent dans l'assemblage (mêmes fonctions). Le réinsérer crée un composant INDÉPENDANT, dont les parcours FAO partagent leur cache avec l'autre. Pour répéter le même composant, utilisez plutôt « Occurrence ». Insérer quand même	This file already seems to be in the assembly (same features). Reinserting it creates an INDEPENDENT component, whose CAM toolpaths share their cache with the other one. To repeat the same component, use “Instance” instead. Insert anyway
insérer « {} »	insert “{}”
Inséré : « {} » ({} composant(s)) dans « {} ». Placez-le ou alignez un repère	Inserted: “{}” ({} component(s)) in “{}”. Place it or align a coordinate system
{} » s'appuie sur {} de l'assemblage « {} ». Autoriser la lecture de l'assemblage pour la mettre à jour	{}” relies on {} of the assembly “{}”. Allow reading the assembly to update it
La pièce	The part
d'autres pièces	other parts
Autoriser et mettre à jour	Allow and update
Plus tard	Later
lecture non autorisée	read not allowed
lecture impossible	read impossible
{} » s'appuie sur d'autres pièces, mais ne sait pas encore de quel assemblage : enregistrez une fois l'assemblage pour qu'elle le retienne. Ses liens restent tels quels	{}” relies on other parts, but does not know yet which assembly: save the assembly once so it remembers it. Its links stay as they are
liens vers {} gardés tels quels	links to {} kept as they are
les autres pièces	the other parts
Assemblage « {} » non lu{} Clic sur 🔗 en tête de l'arbre pour mettre à jour	Assembly “{}” not read{} Click 🔗 at the top of the tree to update
Assemblage « {} » introuvable ({}){}	Assembly “{}” not found ({}){}
Assemblage « {} » illisible{}	Assembly “{}” unreadable{}
{} » n'est plus un assemblage{}	{}” is no longer an assembly{}
{} » ne fait plus partie de l'assemblage « {} »{}	{}” is no longer part of the assembly “{}”{}
{} » n'a plus d'instance dans l'assemblage « {} »{}	{}” no longer has an instance in the assembly “{}”{}
Les pièces visées par « {} » ne sont plus dans l'assemblage « {} »{}	The parts targeted by “{}” are no longer in the assembly “{}”{}
pièce non retrouvée après le rejeu des pièces visées	part not found after replaying the targeted parts
ont bougé	moved
a bougé	moved
ont changé	changed
a changé	changed
Pièce « {} » mise à jour depuis l'assemblage « {} » : {}. À enregistrer	Part “{}” updated from the assembly “{}”: {}. To be saved
Pièce « {} » à jour avec l'assemblage « {} »{}	Part “{}” up to date with the assembly “{}”{}
Arêtes ou faces d'autres pièces : assemblage {}non lu, gardées telles quelles	Edges or faces of other parts: assembly {}not read, kept as they are
Arêtes ou faces d'autres pièces ({}){}	Edges or faces of other parts ({}){}
lues dans l'assemblage « {} »	read from the assembly “{}”
Assemblage inconnu	Unknown assembly
Mise à jour depuis « {} »	Update from “{}”
À jour avec « {} »	Up to date with “{}”
{} » non lu	{}” not read
Lecture de « {} »	Reading “{}”
{}Clic = relire l'assemblage et mettre la pièce à jour	{}Click = reread the assembly and update the part
fichier illisible	unreadable file
ce n'est pas un projet ConceptCAD	this is not a ConceptCAD project
accès au fichier source à autoriser	access to the source file must be allowed
accès au dossier de projets à autoriser	access to the projects folder must be allowed
source introuvable dans le dossier de projets : {}	source not found in the projects folder: {}
source introuvable (lien mémorisé sur un autre ordinateur ?)	source not found (link remembered on another computer?)
dossier de projets non choisi : lien « {} » non vérifié	projects folder not chosen: link “{}” not checked
source inconnue	unknown source
{} » a changé sur le disque ET ici. Garder vos modifications (la source sera écrasée au prochain enregistrement), prendre la source (vos modifications sont perdues), ou rompre le lien	{}” changed on disk AND here. Keep your changes (the source will be overwritten on next save), take the source (your changes are lost), or break the link
Garder les miennes	Keep mine
Prendre la source	Take the source
Rompre le lien	Break the link
modifié ici : la source sera réécrite à l'enregistrement	modified here: the source will be rewritten on save
Mis à jour depuis le disque : {}	Updated from disk: {}
Liens non vérifiés : {}	Unverified links: {}
non vérifié	unverified
Choisir le dossier de projets	Choose the projects folder
Autoriser l'accès	Allow access
Désigner les fichiers sources	Specify source files
Fermer	Close
Composants liés non mis à jour :{}	Linked components not updated:{}
{}Les sources sont cherchées dans le dossier de projets, qui n'est pas encore choisi dans ce navigateur (chaque adresse du site garde le sien)	{}Sources are looked up in the projects folder, which is not yet chosen in this browser (each site address keeps its own)
{}Les composants liés demandent Chrome ou Edge	{}Linked components require Chrome or Edge
Désigner le fichier source de « {} » ({})	Specify the source file of “{}” ({})
Choisir le fichier	Choose the file
Passer	Skip
Arrêter	Stop
pièce liée « {} »	linked part “{}”
La source de « {} » a aussi changé sur le disque depuis la dernière vérification. L'écraser avec vos modifications	The source of “{}” has also changed on disk since the last check. Overwrite it with your changes
Écraser la source	Overwrite source
Ne pas l'écrire	Do not write it
{} (non écrite)	{} (not written)
Sources non écrites : • {} L'assemblage garde vos modifications ; elles seront écrites au prochain enregistrement	Sources not written: • {} The assembly keeps your changes; they will be written on the next save
Les composants liés demandent Chrome ou Edge (accès aux fichiers)	Linked components require Chrome or Edge (file access)
{} » est déjà lié : nouvelle occurrence {}	{}” is already linked: new instance {}
lier « {} »	link “{}”
Lien impossible : {}	Link failed: {}
Lié : « {} »{}. Modifiable ici : la source est réécrite à l'enregistrement	Linked: “{}”{}. Editable here: the source is rewritten on save
hors du dossier de projets : lien valable sur cet ordinateur)	outside the projects folder: link valid on this computer)
Extraction impossible : {}	Extraction failed: {}
Extraire vers un fichier demande Chrome ou Edge	Extracting to a file requires Chrome or Edge
la racine ne s'extrait pas	the root cannot be extracted
{} » est déjà lié à {}	{}” is already linked to {}
{} » fait partie d'un composant lié : extrayez plutôt celui-ci	{}” is part of a linked component: extract that one instead
{} sert aussi ailleurs dans l'assemblage	{} is also used elsewhere in the assembly
extraire « {} »	extract “{}”
Écriture impossible : {}	Write failed: {}
{} » extrait vers {} : c'est maintenant un composant lié	{}” extracted to {}: it is now a linked component
Le contenu de « {} » (et de ses sous-composants) sera remplacé par celui de {}, auquel il sera lié. Ses occurrences gardent leur place. Continuer	The contents of “{}” (and its subcomponents) will be replaced with those of {}, to which it will be linked. Its instances keep their position. Continue
remplacer « {} » par un lien	replace “{}” with a link
{} » est maintenant lié à {}	{}” is now linked to {}
{} » relié à {}	{}” relinked to {}
Insérer {}	Insert {}
Lier (modifiable ici, la source suit)	Link (editable here, the source follows)
Copier (indépendant)	Copy (independent)
Partie d'un composant lié	Part of a linked component
Modifié ici : la source sera réécrite à l'enregistrement	Modified here: the source will be rewritten on save
Mettre à jour les liens	Update links
Relier la source	Relink source
rompre le lien	break link
Extraire vers un fichier	Extract to a file
Remplacer par un lien	Replace with a link
axial (parallèle à la hauteur)	axial (parallel to the height)
1,1 kg	1.1 kg
1,2 kg	1.2 kg
1,5 kg	1.5 kg
1,6 kg	1.6 kg
1,4 kg	1.4 kg
1,7 kg	1.7 kg
1,3 kg	1.3 kg
1,8 kg	1.8 kg
2,6 kg	2.6 kg
2,5 kg	2.5 kg
2,7 kg	2.7 kg
2,3 kg	2.3 kg
3,3 kg	3.3 kg
diamétral (parallèle au diamètre)	diametral (parallel to the diameter)
3,9 kg	3.9 kg
4,4 kg	4.4 kg
4,1 kg	4.1 kg
2,4 kg	2.4 kg
3,1 kg	3.1 kg
3,6 kg	3.6 kg
1,9 kg	1.9 kg
4,8 kg	4.8 kg
5,3 kg	5.3 kg
5,6 kg	5.6 kg
3,2 kg	3.2 kg
3,7 kg	3.7 kg
4,5 kg	4.5 kg
6,2 kg	6.2 kg
8,2 kg	8.2 kg
5,7 kg	5.7 kg
2,9 kg	2.9 kg
3,4 kg	3.4 kg
4,3 kg	4.3 kg
6,4 kg	6.4 kg
7,5 kg	7.5 kg
8,4 kg	8.4 kg
9,3 kg	9.3 kg
5,5 kg	5.5 kg
8,3 kg	8.3 kg
6,7 kg	6.7 kg
4,7 kg	4.7 kg
4,9 kg	4.9 kg
le long d'une arête	along an edge
3,8 kg	3.8 kg
6,3 kg	6.3 kg
Dans le sens de la hauteur	Along the height
2,1 kg	2.1 kg
2,2 kg	2.2 kg
2,8 kg	2.8 kg
Dans le sens de la longueur	Along the length
7,6 kg	7.6 kg
9,8 kg	9.8 kg
6,5 kg	6.5 kg
4,2 kg	4.2 kg
8,8 kg	8.8 kg
9,5 kg	9.5 kg
5,1 kg	5.1 kg
7,2 kg	7.2 kg
9,4 kg	9.4 kg
8,6 kg	8.6 kg
axial (parallèle à la hauteur), pôle nord du côté fraisé	axial (parallel to the height), north pole on the countersunk side
axial (parallèle à la hauteur), pôle sud du côté fraisé	axial (parallel to the height), south pole on the countersunk side
Dans le sens de la hauteur, pôle nord du côté fraisé (supposé)	Along the height, north pole on the countersunk side (assumed)
5,2 kg	5.2 kg
6,8 kg	6.8 kg
Disque / cylindre	Disc / cylinder
Pavé	Block
Anneau	Ring
Cône tronqué	Truncated cone
Disque à visser (fraisé)	Screw-mount disc (countersunk)
Pavé à visser (fraisé)	Screw-mount block (countersunk)
NdFeB (néodyme)	NdFeB (neodymium)
Toutes	All
diamétral	diametral
2 trous fraisés	2 countersunk holes
trou fraisé	countersunk hole
{} côté fraisé	{} countersunk side
Article introuvable dans le catalogue	Item not found in the catalog
Pôle sud	South pole
Pôle nord	North pole
Profil pôle {}	Pole {} profile
Pôle {}	Pole {}
Contour pôle {}	Pole {} contour
Congé R{} (pôle {})	Fillet R{} (pole {})
Trou fraisé {} (pôle {})	Countersunk hole {} (pole {})
{} · Br {} à {} T · {} · force {} · {} · champ calculé {} mT	{} · Br {} to {} T · {} · force {} · {} · computed field {} mT
non indiquée	not specified
{} °C maxi	{} °C max
température non indiquée	temperature not specified
au milieu du flanc nord	at the middle of the north flank
sur la face nord, à mi-largeur	on the north face, at mid-width
au centre de la face nord	at the center of the north face
{} les lignes de champ de « {} »	{} the field lines of “{}”
non indiqué	not specified
Article	Item
Matière	Material
Rémanence Br	Remanence Br
Coercivité HcB	Coercivity HcB
Coercivité HcJ	Coercivity HcJ
Énergie (BH)max	Energy (BH)max
Force d'adhérence	Holding force
Température maxi	Max temperature
Aimantation	Magnetization
Champ face nord	North face field
{} mT (calculé)	{} mT (computed)
Masquer les lignes de champ	Hide field lines
Afficher les lignes de champ	Show field lines
ℹ️ Caractéristiques	ℹ️ Properties
Champ calculé pour l'aimant seul dans l'air, à Br moyen. L'acier voisin et la température n'y entrent pas	Field computed for the magnet alone in air, at average Br. Nearby steel and temperature are not taken into account
Apparence	Appearance
début de l'axe	axis start
milieu de l'axe	axis midpoint
fin de l'axe	axis end
milieu d'arête	edge midpoint
extrémité d'arête	edge endpoint
centre du cercle	circle center
centre de l'arc	arc center
Face plane	Planar face
Points d'accroche : noyau exact indisponible	Snap points: exact kernel unavailable
Cette face n'a pas de points d'accroche (ni plane, ni cylindrique) — utilisez une arête circulaire voisine ou un repère	This face has no snap points (neither planar nor cylindrical) — use a neighboring circular edge or a coordinate system
{} : {} points d'accroche — cliquez-en un dans la vue	{}: {} snap points — click one in the view
Apparence (assemblage)	Appearance (assembly)
intensité	intensity
Comme le bouton « Arêtes »	Same as the “Edges” button
Toujours	Always
Jamais	Never
arêtes	edges
Appliquer à toutes les occurrences de « {} »	Apply to all instances of “{}”
Par défaut	Default
Intensité et transparence des corps ; arêtes selon le bouton	Intensity and transparency of bodies; edges per the button
Vaut pour ce qu'elle contient, en mode Placer comme en mode Modéliser (autour de la pièce). La couleur reste celle des corps, la même partout	Applies to what it contains, in Place mode as in Model mode (around the part). The color stays that of the bodies, the same everywhere
apparence de rendu	render appearance
{} » est fixée : libérez-la (📌 Libérer) pour la déplacer	{}” is fixed: release it (📌 Release) to move it
{} » est une instance de répétition : déplacez la pièce d'origine	{}” is a pattern instance: move the original part
{} » est entièrement tenue par ses liaisons : elle n'a plus aucun degré de liberté	{}” is fully held by its joints: it has no degrees of freedom left
Clic gauche : attraper une pièce. Pour tourner la vue : molette enfoncée	Left-click: grab a part. To rotate the view: press the mouse wheel
déplacer « {} »	move “{}”
{} : {} mm (Échap = annuler)	{}: {} mm (Esc = cancel)
déplacée selon ses degrés de liberté (Échap = annuler)	moved along its degrees of freedom (Esc = cancel)
arrêtée par les relations	stopped by the constraints
Déplacement annulé	Move canceled
valeur non finie	non-finite value
Valeur, expression (L/2 + 3) ou paramètre — le lien est gardé	Value, expression (L/2 + 3) or parameter — the link is kept
{} — dernière valeur gardée	{} — last value kept
ƒx : {} — valeur inchangée	ƒx: {} — value unchanged
ƒx : {} → {} (lien gardé)	ƒx: {} → {} (link kept)
Insertion	Insert
Relation	Constraint
Déplacement	Move
Assemblage revu à l'étape {} / {} — vue seulement : toute modification revient en fin d'historique	Assembly reviewed at step {} / {} — view only: any change goes back to the end of history
Répétition {}	Pattern {}
Déplacement {}	Move {}
Supprimé : {} (Ctrl+Z pour annuler)	Deleted: {} (Ctrl+Z to undo)
Supprimer l'étape « {} » ? (Ctrl+Z pour annuler)	Delete step “{}”? (Ctrl+Z to undo)
Modifier la relation	Edit the constraint
Modifier la liaison	Edit the joint
Sélectionner la pièce	Select the part
la relation	the constraint
la liaison	the joint
la répétition	the pattern
la pièce	the part
Marqueur au début de l'assemblage	Marker at the start of the assembly
Marqueur une étape plus tôt	Marker one step earlier
Marqueur une étape plus tard	Marker one step later
Marqueur en fin d'historique (assemblage réel)	Marker at the end of history (actual assembly)
Marqueur — glisser pour revoir l'assemblage à une autre étape (au-delà : grisé) · double-clic = fin	Marker — drag to review the assembly at another step (beyond: grayed out) · double-click = end
Marqueur (fin) — glisser vers la gauche pour revoir l'assemblage étape par étape	Marker (end) — drag left to review the assembly step by step
{}. {} · clic droit = modifier / supprimer	{}. {} · right-click = edit / delete
au-delà du marqueur	beyond the marker
Clic = modifier	Click = edit
Clic = sélectionner la pièce	Click = select the part
Suppr = supprimer	Del = delete
Aucune étape — insérez un composant, puis posez-le (Relations, Aligner…)	No steps — insert a component, then position it (Constraints, Align…)
{} étape(s)	{} step(s)
{} » : faces exactes indisponibles (noyau exact requis, rejouez ce composant)	{}”: exact faces unavailable (exact kernel required, replay this component)
Axe de face	Face axis
Cercle	Circle
face non plane d'une autre pièce : choisissez une face plane, une arête ou un sommet	non-planar face of another part: choose a planar face, an edge or a vertex
Jusqu'à : cliquez une face, ou une face plane, une arête, un sommet d'une autre pièce	Up to: click a face, or a planar face, an edge, a vertex of another part
Jusqu'à : {} — cliquez pour la choisir	Up to: {} — click to select it
Jusqu'à : {}	Up to: {}
Mesure effacée	Measurement cleared
pièce	part
tri des composants par nom	sort components by name
ordre des composants	component order
{} » est une instance de répétition : sa position suit la source	{}” is a pattern instance: its position follows the source
{} » est liée : seuls ses degrés de liberté se pilotent (manipulateur ou curseurs)	{}” is linked: only its degrees of freedom can be driven (manipulator or sliders)
{} » est alignée (rigide) : supprimez la liaison pour la déplacer librement	{}” is aligned (rigid): delete the joint to move it freely
Déplacer « {} » : flèches = translation, anneaux = rotation (pas 1 mm / 5°, Maj = libre), ou Position X / Y / Z dans le panneau	Move “{}”: arrows = translate, rings = rotate (step 1 mm / 5°, Shift = free), or Position X / Y / Z in the panel
{} : {} (Maj = libre)	{}: {} (Shift = free)
{} : {} mm (Maj = libre)	{}: {} mm (Shift = free)
{} : rotation {}° (Maj = libre)	{}: rotation {}° (Shift = free)
tourner « {} »	rotate “{}”
Telle que construite	As built
Retourner	Flip
Décalage {} (mm)	Offset {} (mm)
Intervertir l'extrémité	Swap the end
L'autre extrémité de la goupille vient sur l'arête du cylindre	The other end of the pin lands on the cylinder edge
Capturer la position	Capture position
Cette position devient la position de repos de la liaison	This position becomes the joint's rest position
capturer la position	capture position
Revenir à la position de repos	Return to rest position
rétablir la position	restore position
Animer	Animate
Piloter la liaison entre ses limites (sinon sur un tour / ±50 mm)	Drive the joint between its limits (otherwise over one turn / ±50 mm)
Supprimer la liaison	Delete the joint
L'occurrence garde sa position actuelle et redevient libre	The instance keeps its current position and becomes free again
supprimer la liaison	delete the joint
Fixée : libérez-la pour la déplacer	Fixed: release it to move it
Tourner l'occurrence autour de l'axe {} de l'assemblage, passant par son origine	Rotate the instance about the assembly {} axis, through its origin
Depuis la position de départ{}	From the start position{}
les directions tenues par les relations ne bougent pas)	directions held by constraints do not move)
Position de départ	Start position
position de départ	start position
Manipulateur : flèches = déplacer, anneaux = tourner (pas 1 mm / 5°, Maj = libre)	Manipulator: arrows = move, rings = rotate (step 1 mm / 5°, Shift = free)
Poser la pièce face contre face, cylindre dans cylindre, tangente, angle… (comme Fusion)	Place the part face to face, cylinder in cylinder, tangent, angle… (as in Fusion)
Aligner un repère	Align a coordinate system
Liaison telle que construite	Joint as built
Une liaison à la position actuelle (pivot, glissière…), autour d'un axe de l'occurrence	A joint at the current position (revolute, slider…), about an axis of the instance
Occurrence fixée : libérez-la pour l'aligner	Instance is fixed: release it to align it
Instance de répétition : sa position suit la source — alignez plutôt la source	Pattern instance: its position follows the source — align the source instead
Aligner « {} » : choisissez le repère du composant à poser — clic sur une triade, ou sur une face pour ses points d'accroche	Align “{}”: choose the coordinate system of the component to place — click a triad, or a face for its snap points
Cliquez une triade (repère) ou une face (points d'accroche), ou choisissez dans le panneau	Click a triad (coordinate system) or a face (snap points), or choose in the panel
Aligner : choisissez maintenant la cible — repère, ou face (points d'accroche) du composant actif ou d'un autre composant	Align: now choose the target — coordinate system, or face (snap points) of the active component or another component
Aligner : réglez retourner / rotation / décalage puis	Align: set flip / rotation / offset then
Aligner : choisissez les deux repères	Align: choose the two coordinate systems
aligner « {} »	align “{}”
{} alignée{}. Elle suivra les repères si les composants changent	{} aligned{}. It will follow the coordinate systems if the components change
Aligner « {} »	Align “{}”
Points d'accroche — {} : {} points, cliquez-en un dans la vue	Snap points — {}: {} points, click one in the view
1. Repère du composant à poser (ou clic sur une de ses faces : points d'accroche)	1. Coordinate system of the component to place (or click one of its faces: snap points)
2. Repère cible (ou clic sur une face : points d'accroche)	2. Target coordinate system (or click a face: snap points)
Retourner (Z opposés)	Flip (opposite Zs)
Rotation autour de Z (°)	Rotation about Z (°)
Valider	Confirm
piloter « {} »	drive “{}”
{} (vide = libre)	{} (empty = free)
Limite haute	Upper limit
Limite basse	Lower limit
animer « {} »	animate “{}”
Animation de « {} » ({}) — ■ ou Échap pour arrêter	Animation of “{}” ({}) — ■ or Esc to stop
axe {} de l'occurrence	{} axis of the instance
liaison telle que construite	joint as built
Liaison {} à la position actuelle : faites-la jouer au manipulateur ou au curseur	Joint {} at the current position: drive it with the manipulator or the slider
Coïncidente	Coincident
Parallèle	Parallel
Tangente	Tangent
une relation vise l'occurrence elle-même	a constraint targets the instance itself
{} introuvable dans « {} » (la face a disparu ?) — position mémorisée	{} not found in “{}” (has the face disappeared?) — position remembered
géométrie de la pièce	part geometry
géométrie cible	target geometry
relations incompatibles (écart restant {}) — vérifiez les décalages ou supprimez une relation	incompatible constraints (remaining gap {}) — check the offsets or delete a constraint
Relations : insérez d'abord au moins deux composants (📥 Insérer, ➕ Nouveau composant)	Constraints: first insert at least two components (📥 Insert, ➕ New component)
Relations : cliquez une face, une arête ou un sommet (ou un plan de repère) de la pièce à déplacer, puis où la poser	Constraints: click a face, an edge or a vertex (or a coordinate system plane) of the part to move, then where to place it
aucune pièce	no part
{} » est fixée	{}” is fixed
{} » est une instance de répétition (elle suit sa source)	{}” is a pattern instance (it follows its source)
{} » est tenue par une liaison (supprimez-la d'abord)	{}” is held by a joint (delete it first)
Relations : cliquez maintenant la face, l'arête, le sommet (ou le plan) où poser la pièce	Constraints: now click the face, edge, vertex (or plane) where to place the part
Relations : {} — réglez le décalage, Inverser, ou ＋ pour une autre relation, puis OK	Constraints: {} — set the offset, Flip, or ＋ for another constraint, then OK
Relations : noyau exact indisponible (faces non lues)	Constraints: exact kernel unavailable (faces not read)
Relations : cette face n'est ni plane ni cylindrique — choisissez une autre face, une de ses arêtes, un sommet ou un plan de repère	Constraints: this face is neither planar nor cylindrical — choose another face, one of its edges, a vertex or a coordinate system plane
Relations : plan milieu — cliquez deux faces PLANES parallèles	Constraints: midplane — click two parallel PLANAR faces
Relations : plan milieu — cliquez maintenant la 2e face, parallèle à la première (même pièce)	Constraints: midplane — now click the 2nd face, parallel to the first (same part)
Relations : plan milieu — la 2e face doit être parallèle à la première	Constraints: midplane — the 2nd face must be parallel to the first
Relations : plan milieu — choisissez une AUTRE face, parallèle à la première	Constraints: midplane — choose ANOTHER face, parallel to the first
Relations : cliquez une face plane ou cylindrique, une arête, un sommet ou un plan de repère	Constraints: click a planar or cylindrical face, an edge, a vertex or a coordinate system plane
Relations : choisissez d'abord une face de la pièce à DÉPLACER (le composant actif lui-même ne bouge pas)	Constraints: first choose a face of the part to MOVE (the active component itself does not move)
Supprimer la liaison et poser cette face	Delete the joint and place this face
Libérer la pièce et poser cette face	Release the part and place this face
Relations : {} — choisissez d'abord une face de l'autre pièce	Constraints: {} — first choose a face of the other part
Relations : les deux faces sont choisies — × pour en changer une, ou ＋ pour une nouvelle relation	Constraints: both faces are chosen — × to change one, or ＋ for a new constraint
Relations : cette face est sur la pièce déplacée — choisissez la face où la poser (autre pièce ou repère)	Constraints: this face is on the moved part — choose the face to place it on (other part or coordinate system)
Relations : cible choisie — cliquez maintenant la face de « {} »	Constraints: target chosen — now click the face of “{}”
Relations : cliquez une face de « {} »	Constraints: click a face of “{}”
Relations : choisissez les deux faces avant d'ajouter une relation	Constraints: choose both faces before adding a constraint
Relations : {} relation(s). Cliquez deux faces pour une autre, ou OK	Constraints: {} constraint(s). Click two faces for another one, or OK
relations de « {} »	constraints of “{}”
{} » : {}. Elle suivra les faces si les pièces changent	{}”: {}. It will follow the faces if the parts change
{} relation(s){}	{} constraint(s){}
{} degré(s) de liberté restant(s)	{} degree(s) of freedom remaining
aucune relation	no constraints
{} · Plan milieu (2 faces)	{} · Midplane (2 faces)
{} · Sommet	{} · Vertex
Arête droite	Straight edge
Créer les relations{}	Create the constraints{}
Face contre face (Inverser = affleurant), cylindre dans cylindre, axe dans un plan ; point sur point, sur une face ou une arête ; cercle sur cercle ou dans un plan	Face to face (Flip = flush), cylinder in cylinder, axis in a plane; point on point, on a face or an edge; circle on circle or in a plane
Angle entre les deux faces (normales) ou les deux axes	Angle between the two faces (normals) or the two axes
Faces ou axes parallèles, sans imposer la distance	Parallel faces or axes, without imposing the distance
Cylindre tangent à une face plane ou à un autre cylindre (Inverser = de l'autre côté / intérieur)	Cylinder tangent to a planar face or to another cylinder (Flip = other side / inside)
pas pour cette géométrie	not for this geometry
cliquez une face, une arête ou un sommet de la pièce à déplacer	click a face, an edge or a vertex of the part to move
cliquez où la poser (face, arête, sommet)	click where to place it (face, edge, vertex)
Choisir une autre face	Choose another face
Plan milieu	Midplane
Plan à mi-chemin entre deux faces planes parallèles : cliquez les deux faces	Plane halfway between two parallel planar faces: click both faces
Relations : plan milieu — cliquez deux faces planes parallèles de {}	Constraints: midplane — click two parallel planar faces of {}
la pièce à déplacer	the part to move
la cible	the target
Relations : plan milieu retiré — un clic = une face	Constraints: midplane removed — one click = one face
Pièce déplacée	Moved part
Cible	Target
Décalage (mm)	Offset (mm)
Inverser	Flip
Retourner la pièce : en vis-à-vis ↔ affleurant, de l'autre côté, sens de l'axe	Flip the part: facing ↔ flush, other side, axis direction
Ajouter une relation	Add a constraint
Garder cette relation et en créer une autre sur la même pièce	Keep this constraint and create another on the same part
Relations de la pièce	Part constraints
clic = modifier	click = edit
Clic = modifier cette relation	Click = edit this constraint
Supprimer cette relation	Delete this constraint
Degrés de liberté restants : {} — après OK, le manipulateur déplace la pièce le long de ce qui reste libre	Remaining degrees of freedom: {} — after OK, the manipulator moves the part along what is still free
Pièce entièrement positionnée (aucun degré de liberté restant)	Part fully positioned (no degrees of freedom remaining)
Déplacer la pièce (depuis le début de la commande ; les directions tenues par les relations ne bougent pas)	Move the part (from the start of the command; directions held by constraints do not move)
Plans des repères	Coordinate system planes
Montrer les plans XY, XZ, YZ de l'origine et des repères (cliquables comme des faces)	Show the XY, XZ, YZ planes of the origin and coordinate systems (clickable like faces)
{} relation(s) : {}	{} constraint(s): {}
{} degré(s) de liberté restant(s) (manipulateur)	{} degree(s) of freedom remaining (manipulator)
entièrement positionnée	fully positioned
Modifier les relations	Edit constraints
Supprimer les relations	Delete constraints
La pièce garde sa position actuelle et redevient libre	The part keeps its current position and becomes free again
supprimer les relations	delete constraints
esquisse guide introuvable dans « {} »	guide sketch not found in “{}”
repère de référence introuvable : instances laissées en place	reference coordinate system not found: instances left in place
Répétition : sélectionnez d'abord une ou plusieurs occurrences (une instance de répétition ne se répète pas : modifiez sa répétition)	Pattern: first select one or more instances (a pattern instance is not patterned: edit its pattern)
répétition	pattern
Répétition de {} occurrence(s) : type, direction, quantité et pas dans le panneau (aperçu en direct) · ✓ OK pour garder · Échap pour annuler	Pattern of {} instance(s): type, direction, quantity and spacing in the panel (live preview) · ✓ OK to keep · Esc to cancel
Répétition : cliquez d'abord l'occurrence à répéter (Ctrl+clic pour un lot), puis « Répétition »	Pattern: first click the instance to pattern (Ctrl+click for a batch), then “Pattern”
modifier « {} »	edit “{}”
{} » est une instance de cette répétition : cliquez une source pour la retirer	{}” is an instance of this pattern: click a source to remove it
{} » est une instance d'une autre répétition : elle ne se répète pas	{}” is an instance of another pattern: it is not patterned
{} » est la seule source : une répétition garde au moins un composant (🗑 Supprimer pour l'enlever)	{}” is the only source: a pattern keeps at least one component (🗑 Delete to remove it)
{} · {} composant(s) répété(s) · cliquez un autre composant pour l'ajouter ou le retirer	{} · {} patterned component(s) · click another component to add or remove it
{} » retiré	{}” removed
{} » ajouté	{}” added
Répétition annulée	Pattern canceled
Supprimer « {} » ? Ses {} instance(s) partent, les sources restent (Ctrl+Z pour annuler)	Delete “{}”? Its {} instance(s) go away, the sources stay (Ctrl+Z to undo)
supprimer « {} »	delete “{}”
YZ (normale X)	YZ (normal X)
XZ (normale Y)	XZ (normal Y)
XY (normale Z)	XY (normal Z)
Composants répétés ({})	Patterned components ({})
Retirer de la répétition	Remove from pattern
Cliquez un composant (vue ou arbre) pour l'ajouter ou le retirer · {} instance(s){}	Click a component (view or tree) to add or remove it · {} instance(s){}
en miroir)	mirrored)
Référence	Reference
Aucune esquisse de « {} » ne contient de ligne, d'arc ou de spline : en mode Modéliser, dessinez la courbe guide (ou projetez des arêtes des composants) en la faisant passer par le centre de la pièce à répéter	No sketch of “{}” contains a line, an arc or a spline: in Model mode, draw the guide curve (or project component edges) so that it passes through the center of the part to pattern
La pièce suit la courbe depuis le départ (tracez la courbe par son centre). Courbe fermée : la dernière instance s'arrête un pas avant le départ. Quantité = original compris	The part follows the curve from the start (draw the curve through its center). Closed curve: the last instance stops one step before the start. Quantity = original included
Pas (mm)	Spacing (mm)
Pas 2 (mm)	Spacing 2 (mm)
Pas négatif = sens inverse. Quantité = original compris	Negative spacing = opposite direction. Quantity = original included
Autour de l'axe passant par l'origine de la référence · 360° = tour complet réparti	About the axis through the origin of the reference · 360° = full turn, evenly distributed
Plan 2	Plane 2
Vraie symétrie : la pièce est en miroir (un filetage à droite devient à gauche)	True mirror: the part is mirrored (a right-hand thread becomes left-hand)
Rétablir {} instance(s) supprimée(s)	Restore {} deleted instance(s)
Revenir à l'état d'avant (Échap)	Go back to the previous state (Esc)
Supprimer la répétition (les sources restent)	Delete the pattern (sources stay)
Instance de « {} »{} : position imposée par la répétition — elle suit sa source	Instance of “{}”{}: position imposed by the pattern — it follows its source
Variante 1	Variant 1
variante « {} »	variant “{}”
{} — masquez / montrez les composants avec l'œil de l'arbre	{} — hide / show components with the tree eye icon
nouvelle variante	new variant
renommer la variante	rename variant
supprimer la variante	delete variant
Variantes d'affichage de l'assemblage : chacune garde ses composants montrés / cachés (œil de l'arbre). Choisies vue par vue dans le PLAN	Assembly display variants: each keeps its components shown / hidden (tree eye icon). Chosen view by view in the DRAWING
Variante	Variant
Nouvelle variante (copie de l'affichage actuel)	New variant (copy of the current display)
Nom de la nouvelle variante	Name of the new variant
Renommer la variante	Rename variant
Nom de la variante	Variant name
Supprimer la variante	Delete variant
Supprimer la variante « {} »	Delete variant “{}”
{} combine avec le corps {} qui reste	{} combines with body {} which stays
{} s'appuie sur {}, qui reste	{} relies on {}, which stays
{} combine avec un corps qui part	{} combines with a body that goes away
{}, qui reste, utilise {}	{}, which stays, uses {}
composants depuis {} corps	components from {} bodies
composant depuis « {} »	component from “{}”
composant cible invalide	invalid target component
déplacer vers « {} »	move to “{}”
Composants depuis les corps : modélisez d'abord le composant qui porte les corps	Components from bodies: first model the component that holds the bodies
Aucun corps avec des fonctions à transformer en composant	No body with features to turn into a component
Créer un composant pour chacun des {} corps	Create a component for each of the {} bodies
Non converti(s) : {}	Not converted: {}
{} composant(s) créé(s) depuis les corps ({}), à la même place. Double-clic pour les modéliser, « Placer » pour les déplacer	{} component(s) created from bodies ({}), in the same place. Double-click to model them, “Place” to move them
{} » n'est pas placé comme ce composant : la géométrie gardera ses coordonnées, donc se retrouvera décalée dans l'assemblage. Continuer	{}” is not placed like this component: the geometry will keep its coordinates, so it will end up offset in the assembly. Continue
Déplacement impossible : • {}	Move failed: • {}
{} vers « {} » ({} fonction(s), {} esquisse(s){})	{} to “{}” ({} feature(s), {} sketch(es){})
Corps déplacé	Body moved
Esquisse déplacée	Sketch moved
Créer un composant depuis ce corps	Create a component from this body
Le corps et tout ce qui le construit passent dans un composant neuf, à la même place	The body and everything that builds it move into a new component, in the same place
Déplacer vers un composant	Move to a component
Vers un composant existant (ou neuf), avec tout ce qui le construit	To an existing (or new) component, with everything that builds it
Acier	Steel
Inox	Stainless steel
Bois (chêne)	Wood (oak)
L'inspection demande le noyau exact (OCCT), pas encore prêt	Inspection requires the exact kernel (OCCT), not ready yet
Inspection : formes exactes, masses, interférences	Inspection: exact shapes, masses, interferences
Inspection : {} corps, {} kg, {}	Inspection: {} bodies, {} kg, {}
{} interférence(s) (en rouge)	{} interference(s) (in red)
aucune interférence	no interference
Propriétés physiques	Physical properties
Total : {} cm³ · {} kg · centre de gravité ({}) mm (sphère jaune)	Total: {} cm³ · {} kg · center of gravity ({}) mm (yellow sphere)
matière de « {} »	material of “{}”
Matière · {}	Material · {}
Interférences ({})	Interferences ({})
Aucun volume commun entre deux corps	No common volume between two bodies
Relancer	Rerun
ISO 7089 — plate, série normale	ISO 7089 — plain, normal series
ISO 7090 — plate chanfreinée, série normale	ISO 7090 — plain chamfered, normal series
ISO 7092 — plate, série étroite	ISO 7092 — plain, small series
ISO 7093-1 — plate, série large	ISO 7093-1 — plain, large series
DIN 127 B — Grower (élastique fendue)	DIN 127 B — Grower (split spring)
ANSI B18.22.1 Type A — série N (étroite)	ANSI B18.22.1 Type A — N series (narrow)
ANSI B18.22.1 Type A — série W (large)	ANSI B18.22.1 Type A — W series (wide)
ANSI B18.21.1 — Lock washer (élastique fendue)	ANSI B18.21.1 — Lock washer (split spring)
Douille Ensat 302 {}	Ensat 302 insert {}
Douille autotaraudeuse à fente de coupe (norme d'usine Ensat 302 : pas de norme ISO ni ANSI) · taraudage {} · corps fileté {} · L {} · perçage conseillé Ø{} à {} · trou borgne ≥ {}	Self-tapping insert with cutting slot (Ensat 302 factory standard: no ISO or ANSI standard) · thread {} · threaded body {} · L {} · recommended drill Ø{} to {} · blind hole ≥ {}
{} · pas {} · {} · k {} · clé {} · L {}	{} · pitch {} · {} · k {} · key {} · L {}
Vis à tête fraisée six pans creux, fraisure 90°	Hex socket countersunk head screw, 90° countersink
Vis à tête cylindrique six pans creux	Hex socket cap screw
Ø tête	Head Ø
tête comprise)	head included)
sous tête)	under head)
{} · {} filets/pouce · Ø {} mm · L {} mm{}	{} · {} threads/inch · Ø {} mm · L {} mm{}
Flat head socket cap screw, fraisure 82°	Flat head socket cap screw, 82° countersink
Bouchon DIN 908 {}	DIN 908 plug {}
Bouchon à collerette, six pans creux, filet cylindrique {} (ISO 228) · Ø collerette {} · k {} · filetée {} · clé {}	Flanged plug, hex socket, {} parallel thread (ISO 228) · flange Ø {} · k {} · threaded length {} · key {}
Bouchon conique six pans creux, sans collerette{} · Ø {} · L {} · clé {}	Tapered plug, hex socket, no flange{} · Ø {} · L {} · key {}
Dryseal, conicité 1:16, dimensions de catalogue)	Dryseal, 1:16 taper, catalog dimensions)
ISO 7-1, conicité 1:16)	ISO 7-1, 1:16 taper)
Goupille élastique ISO 8752	ISO 8752 spring pin
Goupille élastique fendue · épaisseur {} · fente {} · Ø {} · L {}	Slotted spring pin · thickness {} · slot {} · Ø {} · L {}
Goupille conique ISO 2339 {}	ISO 2339 taper pin {}
Goupille conique 1:50 · Ø petit bout {} · Ø gros bout {} · L {}	1:50 taper pin · small end Ø {} · large end Ø {} · L {}
Goupille ISO 8734	ISO 8734 pin
Goupille cylindrique trempée, rectifiée (m6) · un bout chanfreiné, un bout bombé · Ø {} · L {}	Hardened, ground cylindrical pin (m6) · one end chamfered, one end domed · Ø {} · L {}
Goupille ISO 2338 {}	ISO 2338 pin {}
Goupille cylindrique non trempée (m6) · chanfreins {} · Ø {} · L {}	Unhardened cylindrical pin (m6) · chamfers {} · Ø {} · L {}
Clavette parallèle forme {} · arbre Ø {} à {} · rainure arbre t1 {} · moyeu t2 {}	Parallel key form {} · shaft Ø {} to {} · shaft keyway t1 {} · hub t2 {}
bouts ronds)	round ends)
bouts droits)	square ends)
un bout rond)	one round end)
Ø int. {} · Ø ext. {} · épaisseur {}	Inner Ø {} · outer Ø {} · thickness {}
Rondelle Grower	Grower washer
Rondelle élastique fendue, section rectangulaire (modélisée à plat, coupe {}){}	Split spring washer, rectangular section (modeled flat, cut {}){}
Rondelle	Washer
Rondelle plate chanfreinée	Chamfered flat washer
Rondelle plate	Flat washer
dent amincie de {} mm (jeu de paire)	tooth thinned by {} mm (pair backlash)
Crémaillère {}	Rack {}
Pas {} · longueur {} · hauteur totale {} · ligne de référence à {} mm du sommet des dents{}	Pitch {} · length {} · total height {} · reference line {} mm from the tooth tips{}
module apparent {}	transverse module {}
{}Ø primitif {} · Ø de tête {} · Ø de pied {} · Ø de base {} · pas {} mm{}	{}Pitch Ø {} · tip Ø {} · root Ø {} · base Ø {} · pitch {} mm{}
Module apparent {} · main {}	Transverse module {} · {} hand
Paire	Pair
Pignon et couronne	Pinion and ring gear
Pignon et crémaillère	Pinion and rack
Hauteur de l'axe du pignon {} mm au-dessus de la ligne de référence	Pinion axis height {} mm above the reference line
Entraxe {} mm	Center distance {} mm
{} · angle de fonctionnement {}°{}	{} · operating angle {}°{}
pignon main {}, {} main {}	pinion {} hand, {} {} hand
crémaillère	rack
Vis ISO	ISO screws
CHC — ISO 4762 (tête cylindrique)	CHC — ISO 4762 (socket head)
FHC — ISO 10642 (tête fraisée 90°)	FHC — ISO 10642 (90° countersunk head)
Taille	Size
gros (M)	coarse (M)
Longueur (mm)	Length (mm)
Filet	Thread
Cosmétique (spirale dessinée)	Cosmetic (drawn helix)
Modélisé (profil ISO, impression 3D)	Modeled (ISO profile, 3D printing)
Vis ANSI	ANSI screws
SHCS — tête cylindrique (B18.3)	SHCS — socket head (B18.3)
FHCS — tête fraisée 82° (B18.3)	FHCS — 82° countersunk head (B18.3)
Filetage	Thread
UNC — {} filets/pouce	UNC — {} threads/inch
UNF — {} filets/pouce	UNF — {} threads/inch
Longueur (po)	Length (in)
Vis épaulées	Shoulder screws
Bouchons gaz	Pipe plugs
DIN 906 — conique R (sans collerette)	DIN 906 — tapered R (no flange)
DIN 908 — cylindrique G, à collerette	DIN 908 — cylindrical G, flanged
NPTF — conique (ANSI)	NPTF — tapered (ANSI)
{}" — {} filets/pouce	{}" — {} threads/inch
{} — {} filets/pouce	{} — {} threads/inch
Goupilles	Pins
Norme	Standard
ISO 2338 — cylindrique m6	ISO 2338 — cylindrical m6
ISO 8734 — cylindrique trempée	ISO 8734 — hardened cylindrical
ISO 2339 — conique 1:50	ISO 2339 — 1:50 taper
ISO 8752 — élastique fendue	ISO 8752 — slotted spring
ANSI B18.8.2 — dowel pin trempée	ANSI B18.8.2 — hardened dowel pin
ANSI B18.8.2 — spring pin fendue	ANSI B18.8.2 — slotted spring pin
Diamètre	Diameter
Longueur	Length
Clavettes	Keys
Forme	Form
B — bouts droits	B — square ends
b × h (arbre)	b × h (shaft)
{} × {} (arbre Ø {} à {})	{} × {} (shaft Ø {} to {})
Joints toriques et quadrilobes	O-rings and quad-rings
Torique (O-ring)	O-ring
Quadrilobe (X-ring, Quad-Ring)	Quad-ring (X-ring, Quad-Ring)
Section d2	Cross-section d2
Ø intérieur d1 (mm)	Inner diameter d1 (mm)
Joints racleurs (ISO 6195 A)	Wiper seals (ISO 6195 A)
Tige d (mm)	Rod d (mm)
Rondelles	Washers
Taille (vis)	Size (screw)
Douilles autotaraudeuses	Self-tapping inserts
Série	Series
Ensat 302 — métrique (taraudage M, 6H)	Ensat 302 — metric (M thread, 6H)
Ensat 302 — pouces (taraudage UNC / UNF)	Ensat 302 — inch (UNC / UNF thread)
Taraudage	Tapped thread
{} — corps Ø{} × {}, L {}	{} — body Ø{} × {}, L {}
Filetage intérieur	Internal thread
Engrenages	Gears
Denture	Teeth
Extérieure (roue)	External (wheel)
Intérieure (couronne)	Internal (ring gear)
Crémaillère	Rack
Nombre de dents	Number of teeth
Angle de pression	Pressure angle
20° (usuel)	20° (standard)
Angle d'hélice β (0 = denture droite)	Helix angle β (0 = spur teeth)
Sens de l'hélice	Helix hand
Main droite	Right hand
Main gauche	Left hand
pas d'hélice)	no helix pitch)
Déport x (en modules, 0 = aucun)	Profile shift x (in modules, 0 = none)
Largeur (mm)	Width (mm)
Hauteur du corps sous les dents (mm, 0 = automatique)	Body height under the teeth (mm, 0 = automatic)
Ø extérieur de la couronne (mm, 0 = automatique)	Ring gear outer Ø (mm, 0 = automatic)
Alésage Ø (mm, 0 = roue pleine)	Bore Ø (mm, 0 = solid wheel)
Rainure de clavette	Keyway
Sans rainure	No keyway
pas d'alésage)	no bore)
ISO 773 : largeur {}, profondeur {} (clavette {}×{})	ISO 773: width {}, depth {} (key {}×{})
Paire d'engrenages	Gear pair
Le pignon engrène avec	The pinion meshes with
Une roue extérieure	An external wheel
Une couronne intérieure	An internal ring gear
Une crémaillère	A rack
Dents du pignon	Pinion teeth
Dents de l'autre pièce	Teeth of the other part
Sens d'hélice du pignon (l'autre pièce s'en déduit)	Pinion helix hand (the other part follows)
Déport du pignon (en modules)	Pinion profile shift (in modules)
Déport de l'autre pièce (en modules)	Profile shift of the other part (in modules)
Jeu entre flancs (mm, 0 = aucun)	Backlash (mm, 0 = none)
Alésage du pignon Ø (mm, 0 = plein)	Pinion bore Ø (mm, 0 = solid)
Alésage de la roue Ø (mm, 0 = pleine)	Wheel bore Ø (mm, 0 = solid)
Nuance	Grade
Profil	Profile
Six pans creux	Hex socket
Six pans creux {}	Hex socket {}
Fente	Slot
Fente de coupe	Cutting slot
Taraudage {} débouchant{}	Tapped hole {} through{}
fraisé Ø{}	countersunk Ø{}
Clavette	Key
Section	Cross-section
Profilé	Profile
Alésages	Bores
Alésages{}	Bores{}
Aimant	Magnet
Alésage	Bore
Alésage et rainure	Bore and keyway
normalisé « {} »	standard part “{}”
{} » dans « {} ». Placez-la, ou alignez un point d'accroche	{}” in “{}”. Place it, or align a snap point
Inséré	Inserted
{} » insérée : dents logées, au bon entraxe. Les deux pièces restent libres : déplacez-les ensemble	{}” inserted: teeth meshed, at the right center distance. The two parts stay free: move them together
En face du trou suivant (sinon au centre)	Facing the next hole (otherwise at the center)
Au centre de l'oblong	At the center of the slot
normalisé « {} » sur {} oblong(s)	standard part “{}” on {} slot(s)
Centre de la goupille	Pin center
Extrémité de la goupille	Pin end
Selon le clic : arête la plus proche	Per click: nearest edge
Arête haute (entrée)	Top edge (entry)
Arête basse (fond)	Bottom edge (bottom)
Milieu du cylindre	Middle of the cylinder
intervertir l'extrémité	swap the end
normalisé « {} » sur {} trou(s)	standard part “{}” on {} hole(s)
une occurrence)	an instance)
Centre de face (milieu de la rainure)	Face center (middle of the keyway)
Centre du cercle (bout le plus proche du clic)	Circle center (end nearest the click)
normalisé « {} » dans {} rainure(s)	standard part “{}” in {} keyway(s)
Cette pièce ne se pose pas dans un trou	This part cannot be placed in a hole
La pose sur des trous lit la forme exacte : noyau OCCT pas encore prêt	Placing on holes reads the exact shape: OCCT kernel not ready yet
{} » : cliquez le FOND d'une rainure — les rainures identiques de la pièce la recevront aussi. Échap = annuler	{}”: click the BOTTOM of a keyway — identical keyways of the part will receive it too. Esc = cancel
{} » : cliquez un trou (sa paroi) ou un oblong — tous les trous ou oblongs identiques de la pièce la recevront. Échap = annuler	{}”: click a hole (its wall) or a slot — all identical holes or slots of the part will receive it. Esc = cancel
{} » : cliquez un trou (sa paroi) — tous les trous identiques de la pièce le recevront. Échap = annuler	{}”: click a hole (its wall) — all identical holes of the part will receive it. Esc = cancel
Pose sur des trous annulée	Placement on holes canceled
au centre	at the center
en face du trou suivant	facing the next hole
{} en face du trou suivant, {} au centre (pas de trou dessous)	{} facing the next hole, {} at the center (no hole below)
au centre (pas de trou dessous)	at the center (no hole below)
{} » posée sur {} oblong(s) {} × {} de « {} », {}, liaison rigide	{}” placed on {} slot(s) {} × {} of “{}”, {}, rigid joint
Pose impossible sur cet oblong	Cannot place on this slot
largeur de rainure {} ≠ b {}	keyway width {} ≠ b {}
clavette plus longue que la rainure ({})	key longer than the keyway ({})
contre le bout rond	against the round end
{} » posée dans {} rainure(s) {} × {} de « {} », {}, liaison rigide.{}	{}” placed in {} keyway(s) {} × {} of “{}”, {}, rigid joint.{}
Pose impossible dans cette rainure	Cannot place in this keyway
lamés	counterbored
fraisés	countersunk
extrémité	end
au milieu du cylindre	at the middle of the cylinder
sur l'arête haute	on the top edge
sur l'arête basse	on the bottom edge
{} — « ⇄ Intervertir l'extrémité » pour l'autre bout	{} — “⇄ Swap the end” for the other end
goupille hors du cylindre)	pin outside the cylinder)
goupille dans le cylindre)	pin inside the cylinder)
{} » posé sur {} trou(s) {} Ø{} de « {} »{}, liaison rigide (suit la pièce)	{}” placed on {} hole(s) {} Ø{} of “{}”{}, rigid joint (follows the part)
en appui sur l'épaulement	resting on the shoulder
Pose impossible sur ce trou	Cannot place on this hole
Pas de rainure ici : cliquez le fond plat d'une rainure (bouts ronds ou droits). Échap = annuler	No keyway here: click the flat bottom of a keyway (round or square ends). Esc = cancel
Pas de trou ici : cliquez la paroi d'un trou (simple, lamé ou fraisé){}. Échap = annuler	No hole here: click the wall of a hole (plain, counterbored or countersunk){}. Esc = cancel
ou un oblong	or a slot
Composants normalisés	Standard components
Profilés et accessoires	Profiles and accessories
Ce composant n'est pas une pièce normalisée (ou ses réglages sont illisibles)	This component is not a standard part (or its settings are unreadable)
Fermer (Échap)	Close (Esc)
Marque	Brand
Toutes les occurrences	All instances
Celle-ci seulement	This one only
Cliquez un trou dans la vue : tous les trous identiques (simple, lamé, fraisé) reçoivent la pièce, en liaison rigide	Click a hole in the view: all identical holes (plain, counterbored, countersunk) receive the part, with a rigid joint
Sur des trous	On holes
Modification impossible	Cannot modify
Déjà cette pièce	Already this part
{} occurrence(s) → {}	{} instance(s) → {}
Pièce normalisée modifiée : {} occurrence(s) → « {} » (liaisons gardées). Ctrl+Z pour annuler	Standard part modified: {} instance(s) → “{}” (joints kept). Ctrl+Z to undo
Modifier « {} »	Modify “{}”
Toutes les occurrences ({})	All instances ({})
Attacher par (Dans une rainure)	Attach by (In a keyway)
Attacher par (Sur des trous)	Attach by (On holes)
Sur quelle arête du cylindre cliqué	On which edge of the clicked cylinder
Intervertir l'extrémité — goupille {}	Swap the end — pin {}
hors du cylindre	outside the cylinder
dans le cylindre	inside the cylinder
L'autre extrémité de la goupille vient sur l'arête. Les goupilles que vous venez de poser se retournent tout de suite ; les prochaines suivront	The other end of the pin lands on the edge. Pins you just placed flip right away; the next ones will follow
extrémité intervertie sur {} goupille(s)	end swapped on {} pin(s)
Extrémité intervertie sur {} goupille(s) : l'autre bout est sur l'arête. Ctrl+Z pour annuler	End swapped on {} pin(s): the other end is on the edge. Ctrl+Z to undo
Sur un oblong (Sur des trous / oblongs)	On a slot (On holes / slots)
Contrôle de la géométrie seulement, pas de la résistance	Geometry check only, not strength
Dans une rainure	In a keyway
Sur des trous / oblongs	On holes / slots
Cliquez le fond d'une rainure : la clavette s'y pose (centre de face ou centre du cercle), les rainures identiques aussi, en liaison rigide	Click the bottom of a keyway: the key is placed there (face center or circle center), identical keyways too, with a rigid joint
Cliquez le fond d'une rainure	Click the bottom of a keyway
Cliquez un trou ou un oblong dans la vue	Click a hole or a slot in the view
Cliquez un trou dans la vue	Click a hole in the view
Insertion impossible ici	Cannot insert here
{} : les deux pièces sont posées	{}: both parts are placed
{} inséré	{} inserted
Rainure 6 — trame 20	Slot 6 — 20 grid
Rainure 8 — trame 30	Slot 8 — 30 grid
Rainure 10 — trame 40	Slot 10 — 40 grid
Rainure 10 — trame 45	Slot 10 — 45 grid
Rainure 10 — trame 45 (lourde)	Slot 10 — 45 grid (heavy)
Rainure 10 — trame 50	Slot 10 — 50 grid
Rainure 10 — trame 60	Slot 10 — 60 grid
Plus long que le profilé du catalogue ({} mm) : il faudra deux longueurs	Longer than the catalog profile ({} mm): two lengths will be needed
Trop court pour ces coupes d'angle : il faut plus de {} mm	Too short for these angle cuts: at least {} mm needed
{} × {} (réf. {})	{} × {} (ref. {})
Profilé {}	Profile {}
{} (longueur hors tout, de pointe à pointe)	{} (overall length, tip to tip)
{} · section {} × {} · réf. {} / L · {} kg/m → {} kg · longueur maxi {} mm	{} · section {} × {} · ref. {} / L · {} kg/m → {} kg · max length {} mm
section simplifiée (rainures et alésages aux cotes, intérieur plein)	simplified section (slots and bores to size, solid interior)
Profilés Rexroth	Rexroth profiles
Rainure et trame	Slot and grid
Longueur coupée L (mm)	Cut length L (mm)
Coupe du premier bout (°, 0 = d'équerre)	Cut at the first end (°, 0 = square)
Coupe de l'autre bout (°, 0 = d'équerre)	Cut at the other end (°, 0 = square)
Coupes inclinées	Angled cuts
Dans la hauteur de la section	In the section height
Dans la largeur de la section	In the section width
gris signal (RAL 7004)	signal gray (RAL 7004)
noir (RAL 9005)	black (RAL 9005)
gris clair (RAL 7035)	light gray (RAL 7035)
rouge (RAL 3020)	red (RAL 3020)
jaune (RAL 1023)	yellow (RAL 1023)
vert (RAL 6032)	green (RAL 6032)
bleu (RAL 5010)	blue (RAL 5010)
aluminium anodisé naturel	natural anodized aluminum
Polypropylène	Polypropylene
Rainure 6	Slot 6
Rainure 8	Slot 8
Rainure 10	Slot 10
Kit avec visserie	Kit with hardware
Kit designLINE (peint) avec visserie	designLINE kit (painted) with hardware
Kit rainure 8 / rainure 10	Slot 8 / slot 10 kit
Kit designLINE rainure 8 / rainure 10	designLINE slot 8 / slot 10 kit
Équerre seule	Bracket only
Équerre	Bracket
Intérieur	Interior
Lumières	Slots
Équerre {} (réf. {})	Bracket {} (ref. {})
Équerre {}	Bracket {}
Équerre {}, rainure {} · jambes {} × {}, largeur {}, épaisseur {} · {} · réf. {}	Bracket {}, slot {} · legs {} × {}, width {}, thickness {} · {} · ref. {}
visserie du kit non dessinée)	kit hardware not drawn)
son cache : onglet « Caches »	its cover: “Covers” tab
sans cache au catalogue	no cover in the catalog
Aile horizontale	Horizontal flange
Aile verticale	Vertical flange
Aile dans le montant	Flange in the upright
Équerre intérieure {} (réf. {})	Interior bracket {} (ref. {})
Équerre intérieure {}	Interior bracket {}
Se cache dans les rainures : montant rainure {}, traverse rainure {} · {} × {} mm · vis de pression {} fournies (non dessinées){} · réf. {}	Hides in the slots: upright slot {}, cross member slot {} · {} × {} mm · {} set screws supplied (not drawn){} · ref. {}
modèle R : sous la traverse	R model: under the cross member
au-dessus de la traverse	above the cross member
Écrou marteau (se tourne dans la rainure)	Hammer nut (turns in the slot)
Écrou marteau	Hammer nut
Écrou coulissant (entre par le bout du profilé)	Sliding nut (enters from the profile end)
Écrou coulissant	Sliding nut
Écrou pivotant (se pose n'importe où)	Pivoting nut (can be placed anywhere)
Écrou pivotant	Pivoting nut
Écrou pivotant à ressort (tient en place)	Spring-loaded pivoting nut (stays in place)
Écrou pivotant à ressort	Spring-loaded pivoting nut
Boulon à tête marteau	Hammer-head bolt
Écrou à embase (pour boulon à tête marteau)	Flange nut (for hammer-head bolt)
Écrou à embase	Flange nut
réf. {}	ref. {}
{}, rainure {} (réf. {})	{}, slot {} (ref. {})
Tête marteau	Hammer head
Carré	Square
Se glisse et se tourne d'un quart de tour dans la rainure {} · filetée {} mm · dépasse de {} mm de la face du profilé{}	Slides in and turns a quarter turn in slot {} · threaded {} mm · protrudes {} mm from the profile face{}
Six pans	Hexagon
Embase Ø{}, clé de {}, hauteur {}	Flange Ø{}, {} wrench, height {}
{} · taraudé {} · {} · hauteur {} dont col {}, longueur {} · le dessus se place à {} mm sous la face du profilé{}	{} · tapped {} · {} · height {} of which neck {}, length {} · the top sits {} mm below the profile face{}
acier zingué	zinc-plated steel
Couvre-rainure {} × {}, {} (réf. {})	Slot cover {} × {}, {} (ref. {})
Couvre-rainure {} × {}	Slot cover {} × {}
Ferme la rainure {}, affleurant · {} · vendu en longueurs de {} mm, coupé à {} · réf. {}	Closes slot {}, flush · {} · sold in lengths of {} mm, cut to {} · ref. {}
Vendu en longueurs de {} mm : il en faudra plusieurs	Sold in lengths of {} mm: several will be needed
Cache d'équerre {}, {} (réf. {})	Bracket cover {}, {} (ref. {})
Cache d'équerre {}	Bracket cover {}
Cache	Cover
Se clipse sur l'équerre {} (même point d'origine) · hors tout {} × {} · {} · réf. {}	Clips onto bracket {} (same origin point) · overall {} × {} · {} · ref. {}
Passage	Pass-through
Cache {}, {} (réf. {})	Cover {}, {} (ref. {})
avec trou	with hole
Ferme le bout du profilé {} · {} · épaisseur {} mm (estimée) · réf. {}	Closes the end of profile {} · {} · thickness {} mm (estimated) · ref. {}
passage pour un pied	opening for a foot
Contre-écrou	Locknut
Pied de réglage {} × {} (réf. {})	Leveling foot {} × {} (ref. {})
Pied de réglage {} × {}	Leveling foot {} × {}
Pied monté, base Ø{}, hauteur totale {} · se visse dans l'alésage central taraudé {} · réf. {}	Mounted foot, base Ø{}, total height {} · screws into the tapped central bore {} · ref. {}
Pied articulé {} × {}, semelle Ø{} (réf. {} + {})	Swivel foot {} × {}, base Ø{} (ref. {} + {})
Pied articulé {} × {} Ø{}	Swivel foot {} × {} Ø{}
Tige {} × {} (réf. {}) et semelle articulée Ø{} en {} (réf. {}) · réglage {} mm, articulation 10° · se visse dans l'alésage central taraudé {}	Rod {} × {} (ref. {}) and swivel base Ø{} in {} (ref. {}) · adjustment {} mm, 10° articulation · screws into the tapped central bore {}
polyamide noir	black polyamide
zamak noir	black zamak
30x30 verrouillable	30x30 lockable
40x40 à levier (support)	40x40 lever (bracket)
40x40 verrouillable	40x40 lockable
45x45 à levier (support)	45x45 lever (bracket)
45x45 verrouillable	45x45 lockable
45x45 zamak, axe à 38 mm	45x45 zamak, axis at 38 mm
Bras	Arm
Bras extérieur	Outer arm
Bras intérieur	Inner arm
Tête	Head
Raccord articulé {}	Articulated connector {}
{} à {}° (réf. {})	{} at {}° (ref. {})
{}, rainure {} · réglé à {}° (0 = profilés dans le prolongement, 90 = d'équerre) · {} · axe à {} mm de chaque profilé · {} · visserie fournie (non dessinée){} · réf. {}	{}, slot {} · set to {}° (0 = profiles in line, 90 = square) · {} · axis {} mm from each profile · {} · hardware supplied (not drawn){} · ref. {}
denture par crans de {}°	teeth in {}° steps
angle libre, graduation de 15°	free angle, 15° graduation
tarauder M12 le bout du profilé	tap the profile end M12
percer Ø11 au bout du profilé, connecteur 3 842 555 590 à ajouter	drill Ø11 at the profile end, add connector 3 842 555 590
vis autotaraudeuse au bout du profilé, aucun usinage	self-tapping screw at the profile end, no machining
levier de serrage en option : réf. {}	optional clamping lever: ref. {}
Équerres	Brackets
Rainure	Slot
Fourniture	Supply
Équerres intérieures	Interior brackets
Rainures (traverse / montant)	Slots (cross member / upright)
sous la traverse	under the cross member
Raccords articulés	Articulated connectors
Raccord	Connector
Angle (°) : 0 = en ligne, 90 = d'équerre	Angle (°): 0 = in line, 90 = square
Angle, par crans : 0 = en ligne, 90 = d'équerre	Angle, in steps: 0 = in line, 90 = square
Finition	Finish
designLINE (peint)	designLINE (painted)
Écrous et boulons	Nuts and bolts
Caches	Covers
De bout de profilé	Profile end
De bout de profilé, avec trou	Profile end, with hole
D'équerre	Bracket
Couleur	Color
Pieds	Feet
Pied	Foot
Articulé : tige + semelle	Swivel: rod + base
Monté, petit modèle	Mounted, small model
Modèle	Model
Tige	Rod
{} × {} (réglage {} mm)	{} × {} (adjustment {} mm)
Semelle	Base
Tige acier, semelle zamak noir	Steel rod, black zamak base
Tige acier, semelle polyamide	Steel rod, polyamide base
Tout inox	All stainless steel
{} » à jour. Ctrl+Z pour annuler.{}	{}” up to date. Ctrl+Z to undo.{}
Rien à poser	Nothing to place
Retirer le plateau ? Ctrl+Z pour annuler	Remove the tabletop? Ctrl+Z to undo
{} » vient d'une droite « Charnière » de l'esquisse 3D : effacez cette droite, le bâti suivra	{}” comes from a “Hinge” line in the 3D sketch: delete that line, the frame will follow
Enlever la vitre de « {} »{}	Remove the panel from “{}”{}
et de l'autre vantail)	and from the other leaf)
Retirer « {} » ?{} Ctrl+Z pour annuler	Remove “{}”?{} Ctrl+Z to undo
Les deux portes de cette ouverture partent ensemble	Both doors of this opening go away together
Modifier le bâti	Edit the frame
Portes et vitres	Doors and panels
Plateau	Tabletop
Portes, vitres et plateau : un clic pour voir et changer leurs options	Doors, panels and tabletop: one click to see and change their options
{} × {} mm, profilé {} · {} · {} · {}	{} × {} mm, profile {} · {} · {} · {}
{} charnières	{} hinges
sans fermeture	no latch
poignée {}	handle {}
sans poignée	no handle
vitrée	with panel
sans vitre	no panel
Les deux portes de cette ouverture se règlent ensemble	Both doors of this opening are set together
S'applique à	Applies to
Ces deux portes	These two doors
Cette porte	This door
Cette vitre	This panel
Tout le bâti	Whole frame
Vitre	Panel
Sans	None
Avec, dans les rainures	With, in the slots
Fermeture	Latch
Poignée	Handle
Matière de la vitre	Panel material
Épaisseur	Thickness
Options de la porte	Door options
Options de la vitre	Panel options
Voir la porte	View the door
Voir le bâti	View the frame
Ses pièces	Its parts
Rien ne peut être posé dans cette ouverture	Nothing can be placed in this opening
Cliquez dans une ouverture du bâti (contours bleus)	Click an opening of the frame (blue outlines)
Ouverture reprise : changez ses réglages puis « Mettre à jour ».{}	Opening reopened: change its settings then “Update”.{}
Cette porte est tracée dans l'esquisse 3D : c'est là qu'elle se déplace ou s'efface	This door is drawn in the 3D sketch: that is where it is moved or erased
Posé. Cliquez une autre ouverture, ou changez les réglages de celle-ci	Placed. Click another opening, or change the settings of this one
Profilé des portes	Door profile
Équerres des portes	Door brackets
Charnières	Hinges
Charnières par porte	Hinges per door
Automatique (3 au-delà de 1850 mm)	Automatic (3 above 1850 mm)
Écartement côté fermeture, ou entre deux vantaux (mm ; vide = {})	Spacing on the latch side, or between two leaves (mm; empty = {})
celui de la fermeture	that of the latch
celui des charnières	that of the hinges
Charnières et poignées	Hinges and handles
À l'extérieur du bâti	Outside the frame
À l'intérieur	Inside
Contour que j'ai tracé	Contour I drew
Ajusté au cadre, avec les bons jeux	Fitted to the frame, with the right clearances
Gardé comme dessiné, sauf côté charnières	Kept as drawn, except on the hinge side
Vitre des portes tracées	Panel of the drawn doors
Matière des vitres	Panel material
Épaisseur des vitres (mm)	Panel thickness (mm)
{} — profil de bordure {}	{} — border profile {}
Jeu des découpes autour des équerres (mm)	Cutout clearance around brackets (mm)
Créez d'abord le bâti, puis « Portes »	First create the frame, then “Doors”
Changez ses réglages puis « Mettre à jour »	Change its settings then “Update”
Mettre à jour	Update
Bâti	Frame
Dans l'ouverture choisie	In the chosen opening
À poser dans l'ouverture	To place in the opening
Largeurs	Widths
Égales	Equal
Différentes	Different
Largeur de la porte de gauche, vue de l'extérieur (mm)	Left door width, seen from outside (mm)
Vitre dans la porte	Panel in the door
Les réglages suivants valent pour	The following settings apply to
Cette vitre seulement	This panel only
Ces deux portes seulement	These two doors only
Cette porte seulement	This door only
Reprendre les réglages du bâti	Reuse the frame settings
Mis à jour	Updated
Retiré	Removed
découpé	cut out
à la découpe	at the cutout
Hors tout {} × {} mm, épaisseur {} · {} kg en hêtre · fixation sur le bâti à prévoir	Overall {} × {} mm, thickness {} · {} kg in beech · frame fastening to be planned
Plateaux	Tabletops
Épaisseur (mm)	Thickness (mm)
Plateau non posé : aucune traverse horizontale en haut du bâti	Tabletop not placed: no horizontal cross member at the top of the frame
Dessus du bâti en biais : le plateau suit son contour extérieur, sans creux	Frame top is slanted: the tabletop follows its outer contour, with no recess
Une porte s'ouvre par le dessus du bâti : le plateau la recouvre	A door opens through the top of the frame: the tabletop covers it
Des profilés montent plus haut que le plateau : il faut l'entailler autour d'eux	Profiles rise higher than the tabletop: it must be notched around them
Bord du plateau	Tabletop edge
Au ras du bâti, sans débord	Flush with the frame, no overhang
Déborde tout autour	Overhangs all around
Débord de chaque côté (mm)	Overhang on each side (mm)
Il suit le bâti : si vous le redimensionnez, le plateau suit	It follows the frame: if you resize it, the tabletop follows
Créez d'abord le bâti, puis « Plateau »	First create the frame, then “Tabletop”
Changez ses réglages, puis « Mettre à jour »	Change its settings, then “Update”
Le plateau couvre tout le dessus du bâti	The tabletop covers the whole top of the frame
Poser le plateau	Place the tabletop
Plateau retiré	Tabletop removed
{} Ctrl+Z pour annuler	{} Ctrl+Z to undo
Intérieures, cachées dans les rainures	Interior, hidden in the slots
Extérieures, une par angle	Exterior, one per corner
Extérieures, deux par angle si la place le permet	Exterior, two per corner if space allows
Une droite « Charnière » n'a aucun profilé parallèle à moins de {} mm : tracez-la le long du montant qui porte la porte	A “Hinge” line has no parallel profile within {} mm: draw it along the upright that carries the door
Une droite « Charnière » est posée sur le montant lui-même : tracez-la juste à côté, du côté de la porte	A “Hinge” line sits on the upright itself: draw it just beside it, on the door side
Une droite « Charnière » est au milieu de deux montants du cadre : rapprochez-la de celui qui porte la porte	A “Hinge” line is midway between two frame uprights: move it closer to the one that carries the door
Le contour d'une porte n'a pas de largeur	A door contour has no width
Le contour d'une porte n'est pas dans un seul plan avec sa charnière	A door contour is not in a single plane with its hinge
Une porte n'a pas de montant en face de sa charnière : tracez son contour dans l'esquisse 3D	A door has no upright opposite its hinge: draw its contour in the 3D sketch
L'ouverture d'une porte est trop petite pour ces profilés, ou la droite « Charnière » est du mauvais côté du montant	A door opening is too small for these profiles, or the “Hinge” line is on the wrong side of the upright
Porte {} : une seule charnière, pas la place pour deux	Door {}: only one hinge, no room for two
Porte {} : fermeture non posée, il n'y a rien en face à {} mm	Door {}: latch not placed, nothing opposite at {} mm
Porte {} : le montant en face n'est pas à fleur de la porte, la fermeture est à vérifier	Door {}: the upright opposite is not flush with the door, check the latch
Porte {} : pas la place pour la poignée	Door {}: no room for the handle
Porte {} : {} × {} mm, {}. Jeu de {} mm côté charnières{}	Door {}: {} × {} mm, {}. {} mm clearance on the hinge side{}
d'après votre contour	from your contour
elle remplit l'ouverture	it fills the opening
mm entre les deux vantaux	mm between the two leaves
mm côté fermeture	mm on the latch side
s découpés	s cut out
Découpe hors tout {} × {} mm, épaisseur {} · {} kg · logée dans la rainure, prise de {} mm de chaque côté{} · profil de bordure réf. {} · à mettre en place pendant le montage du cadre{}	Overall cutout {} × {} mm, thickness {} · {} kg · seated in the slot, {} mm engagement on each side{} · border profile ref. {} · to be fitted while assembling the frame{}
estimée d'après la rainure, absente du catalogue)	estimated from the slot, not in the catalog)
bas gauche	bottom left
bas droite	bottom right
haut droite	top right
haut gauche	top left
Largeur hors tout (mm)	Overall width (mm)
Hauteur hors tout (mm)	Overall height (mm)
Une porte, charnières à gauche	One door, hinges on the left
Une porte, charnières à droite	One door, hinges on the right
Deux portes	Two doors
Une vitre fixe, sans porte	A fixed panel, no door
Une ouverture équipée avec « Portes » n'existe plus dans ce bâti : sa {} n'est pas posée	An opening fitted with “Doors” no longer exists in this frame: its {} is not placed
Une ouverture a déjà une droite « Charnière » de l'esquisse 3D : c'est elle qui donne la porte	An opening already has a “Hinge” line from the 3D sketch: that defines the door
Deux portes ne tiennent pas dans une ouverture de {} mm avec ces largeurs : il faut au moins {} mm par porte	Two doors do not fit in a {} mm opening with these widths: at least {} mm per door is needed
Vitre fixe	Fixed panel
{} : vitre non posée, un des profilés n'a pas de rainure de ce côté	{}: panel not placed, one of the profiles has no slot on this side
{} : vitre non posée, les rainures des quatre profilés ne sont pas en face	{}: panel not placed, the slots of the four profiles do not line up
{} : vitre non posée, les équerres prennent toute la place	{}: panel not placed, the brackets take all the room
{} vitre(s) dans les rainures{}. Elles se mettent en place pendant le montage des cadres.{}	{} panel(s) in the slots{}. They are fitted while assembling the frames.{}
{} coin(s) découpé(s) pour les équerres	{} corner(s) cut out for the brackets
Prise dans la rainure estimée d'après la rainure : à vérifier avant de couper	Engagement in the slot estimated from the slot: check before cutting
Cadre trop petit pour ces profilés	Frame too small for these profiles
Bâti — bas	Frame — bottom
Bâti — haut	Frame — top
Bâti — étage {}	Frame — level {}
Bâti — montants {}	Frame — uprights {}
{} ligne(s) tracée(s) en double : comptée(s) une seule fois	{} line(s) drawn twice: counted only once
Le raccord articulé se visse dans l'alésage central : choisissez un renfort XCBM 44, le {} n'en a pas	The articulated connector screws into the central bore: choose an XCBM 44 reinforcement, the {} has none
Un renfort n'est pas à un angle de la denture (crans de {}°) : raccord articulé simple posé à la place	A reinforcement is not at a tooth angle ({}° steps): simple articulated connector placed instead
Deux profilés se suivent bout à bout : prévoyez une jonction entre eux, ou tracez une seule ligne	Two profiles follow end to end: plan a joint between them, or draw a single line
Raccord articulé impossible à une extrémité (pas de rainure en face, pas la place, ou section trop grande) : coupe en biais, fixation à ajouter	Articulated connector impossible at one end (no slot opposite, no room, or section too large): angled cut, fastening to be added
Une ligne inclinée arrive dans un angle (ou sous un angle trop fermé) : elle est coupée d'équerre avant le contact, son raccord reste à faire	A sloped line arrives in a corner (or at too sharp an angle): it is cut square before contact, its connector remains to be done
Une ligne est trop courte une fois les profilés coupés : elle est ignorée	A line is too short once the profiles are cut: it is ignored
Un profilé dépasse la longueur maxi du catalogue ({} mm) : il faudra le faire en deux	A profile exceeds the catalog max length ({} mm): it will need to be made in two
{} chevauchement(s) de profilés (en rouge) : des lignes passent trop près l'une de l'autre sans se toucher	{} profile overlap(s) (in red): lines pass too close to each other without touching
{} raccord(s) articulé(s) touchent une autre pièce : éloignez le renfort de l'angle	{} articulated connector(s) touch another part: move the reinforcement away from the corner
{} équerre(s) intérieure(s), cachée(s) dans la rainure, là où la porte prend la place	{} interior bracket(s), hidden in the slot, where the door takes the space
{} jonction(s) sans équerre : pas la place, ou pas de rainure en face.{}	{} joint(s) without bracket: no room, or no slot opposite.{}
Autour d'une porte, il faut une fixation qui ne dépasse pas dans l'ouverture	Around a door, a fastening that does not protrude into the opening is needed
{} montant(s) sans pied : pas d'alésage au centre de cette section, il faut une plaque de base	{} upright(s) without foot: no bore at the center of this section, a base plate is needed
Aucun pied posé : aucun montant ne descend jusqu'en bas (traverse basse à 0, ou montage « traverses d'un seul tenant »)	No foot placed: no upright goes down to the bottom (bottom cross member at 0, or “one-piece cross members” assembly)
Pas de cache au catalogue pour le profilé {}	No cover in the catalog for profile {}
Contour du plateau {} × {} (X × Y depuis son centre) : {}	Tabletop contour {} × {} (X × Y from its center): {}
Découpes (largeur × hauteur, depuis le coin) de la vitre {} × {} : {}	Cutouts (width × height, from the corner) of panel {} × {}: {}
À tarauder {} : un bout (alésage central) de {} montant(s), pour les pieds	To tap {}: one end (central bore) of {} upright(s), for the feet
À tarauder M12 : {} bout(s) de renfort, pour les raccords articulés	To tap M12: {} reinforcement end(s), for articulated connectors
À tarauder M8 : {} bout(s) de renfort, pour les supports articulés	To tap M8: {} reinforcement end(s), for articulated supports
Visserie FlexLink à commander en plus : {}	FlexLink hardware to order in addition: {}
À percer Ø11 : {} bout(s) de renfort, avec un connecteur 3 842 555 590 chacun (à ajouter à la commande)	To drill Ø11: {} reinforcement end(s), with a 3 842 555 590 connector each (to add to the order)
Profil de bordure des vitres, réf. {} : {} m, à couper sur place	Panel border profile, ref. {}: {} m, to cut on site
d'équerre	square
parallèles)	parallel)
opposées)	opposite)
Désignation	Description
Coupes	Cuts
Masse (kg)	Mass (kg)
Total profilés	Total profiles
bâti	frame
mise à jour du bâti	frame update
Bâti {}	Frame {}
aucun profilé possible	no possible profile
{} » suit l'esquisse : {} profilé{}	“{}” follows the sketch: {} profile{}
à vérifier dans « Bâti en profilés »	to check in “Profile frame”
{} » garde sa forme d'avant : {}	“{}” keeps its previous shape: {}
Ctrl+Z pour annuler	Ctrl+Z to undo
Aperçu du bâti	Frame preview
Qté	Qty
Accessoire	Accessory
{} Bâti en profilés	{} Profile frame
Tableur (CSV)	Spreadsheet (CSV)
Liste de coupe	Cut list
Nouveau bâti	New frame
Squelette	Skeleton
Cadre donné par ses dimensions	Frame given by its dimensions
Lignes de mes esquisses	Lines from my sketches
Longueur hors tout, selon X (mm)	Overall length, along X (mm)
Profondeur hors tout, selon Y (mm)	Overall depth, along Y (mm)
Hauteur hors tout, sans les pieds (mm)	Overall height, without feet (mm)
Dessous de la traverse basse à (mm, 0 = en bas)	Underside of the bottom cross member at (mm, 0 = at the bottom)
Étages intermédiaires	Intermediate levels
Montants intermédiaires, avant et arrière	Intermediate uprights, front and back
La mise à jour redessine les esquisses de ce cadre. Pour garder vos retouches, choisissez « Lignes de mes esquisses »	Updating redraws the sketches of this frame. To keep your edits, choose “Lines from my sketches”
Aucune ligne dans ce composant. En mode « Modéliser », tracez l'axe des profilés : « Esquisse 3D » pour tout le bâti d'un coup, ou des esquisses à plat. Puis revenez ici. 1 ligne = 1 profilé	No line in this component. In “Model” mode, draw the profile axes: “3D Sketch” for the whole frame at once, or flat sketches. Then come back here. 1 line = 1 profile
{} — {} ligne(s)	{} — {} line(s)
Montants	Uprights
Grand côté des montants	Long side of the uprights
Selon Y	Along Y
Selon X	Along X
Traverses	Cross members
Renforts inclinés	Sloped reinforcements
Fixation des lignes inclinées	Fastening of sloped lines
Raccords articulés, réglés à l'angle de la ligne	Articulated connectors, set to the line angle
Raccords articulés verrouillables (crans de {}°)	Lockable articulated connectors ({}° steps)
Coupe en biais, fixation à ajouter	Angled cut, fastening to be added
Portes : une par droite « Charnière » de l'esquisse 3D	Doors: one per “Hinge” line of the 3D sketch
{} ouverture(s) équipée(s) avec la commande « Portes » : elle les change une à une	{} opening(s) fitted with the “Doors” command: it changes them one by one
{} ouverture(s) ou porte(s) gardent leurs propres réglages (commande « Portes »)	{} opening(s) or door(s) keep their own settings (“Doors” command)
Aux angles	At the corners
Montants d'un seul tenant	One-piece uprights
Traverses d'un seul tenant	One-piece cross members
Une par jonction	One per joint
Deux par jonction (dessus et dessous), si la place le permet	Two per joint (above and below), if space allows
Modèle d'équerre	Bracket model
Pieds réglables	Adjustable feet
Sous les montants	Under the uprights
Caches aux bouts visibles	Covers on visible ends
Avec	With
Gris	Gray
Noirs	Black
Plateau sur le dessus	Tabletop on top
profilé	profile
équerre	bracket
raccords articulés	articulated connectors
raccord articulé	articulated connector
charnière	hinge
poignée	handle
{} m de profilé · {} kg de profilé	{} m of profile · {} kg of profile
Réglages	Settings
Créer le bâti	Create the frame
Liste de coupe - {}.csv	Cut list - {}.csv
Liste enregistrée	List saved
{} » créé	{}” created
{} » à jour	{}” up to date
{} » : {} profilés. Modifiez les lignes ou les réglages puis « Mettre à jour ». Ctrl+Z pour annuler	{}”: {} profiles. Edit the lines or settings then “Update”. Ctrl+Z to undo
XC — rainure 11, trame 44	XC — slot 11, 44 grid
XF — rainure 7,2, trame 30	XF — slot 7.2, 30 grid
XD — rainure 5,6, trame 22	XD — slot 5.6, 22 grid
petit profilé	small profile
d'angle arrondi	rounded corner
d'angle, rainure de panneau 2 mm	corner, 2 mm panel slot
3 rainures	3 slots
2 rainures voisines	2 adjacent slots
2 rainures opposées	2 opposite slots
de cloison, arrondi	partition, rounded
de cloison, 3 rainures	partition, 3 slots
de cloison, 2 rainures	partition, 2 slots
{} · section {} × {} · réf. {} · {} kg/m{} → {} kg{}	{} · section {} × {} · ref. {} · {} kg/m{} → {} kg{}
Système XC, rainure 11	XC system, slot 11
barre de 3 m)	3 m bar)
L = longueur ; barre de 3 m : réf. {}, longueur 3030)	L = length; 3 m bar: ref. {}, length 3030)
estimée : absente du catalogue)	estimated: not in the catalog)
section simplifiée : contour, rainures et alésages{}	simplified section: contour, slots and bores{}
relevés sur le dessin	measured from the drawing
aux cotes	to size
Profilés FlexLink	FlexLink profiles
Système	System
XC — trame 44	XC — 44 grid
XF — trame 30	XF — 30 grid
XD — trame 22	XD — 22 grid
Polyéthylène UHMW	UHMW polyethylene
Caoutchouc EPDM	EPDM rubber
Polyester thermoplastique	Thermoplastic polyester
Trous	Holes
Platine	Base plate
Bossage	Boss
Dégagements	Clearances
Passages vis M6	M6 screw clearance holes
Écrou	Nut
Fourreau	Sleeve
Goussets	Gussets
Logement du profilé	Profile seat
Trous de scellement	Anchor holes
Entre les branches	Between the legs
Logement	Housing
Cylindre	Cylinder
Barrette	Bar
Charnons	Knuckles
Axe Ø6	Pin Ø6
Aile	Flange
Trièdre	Trihedron
Équerre 42×42×38	Bracket 42×42×38
Équerre 80×80×38	Bracket 80×80×38
Équerre 80×42×38	Bracket 80×42×38
Équerre 124×80×38	Bracket 124×80×38
Équerre 42×42×82	Bracket 42×42×82
Équerre 80×80×82	Bracket 80×80×82
Équerre 24×33×22	Bracket 24×33×22
Équerre filée 90×40×80	Extruded bracket 90×40×80
Équerre filée 80×40×40	Extruded bracket 80×40×40
Support fixe à 45°	Fixed 45° support
Trou	Hole
Tronçon de 44 mm du profilé à 45° ; ses trous de vis ne sont pas cotés, ni dessinés	44 mm section of the 45° profile; its screw holes are neither dimensioned nor drawn
Platine de liaison 44×100	Connecting plate 44×100
Profilé de 44 × 44, sauf XCBL 44	44 × 44 profile, except XCBL 44
Platine de liaison 44×120	Connecting plate 44×120
Profilé XCBM 44×64	XCBM 44×64 profile
Platine de liaison 64×100	Connecting plate 64×100
Platine de liaison 64×120	Connecting plate 64×120
Profilé XCBM 64	XCBM 64 profile
Platine de liaison 44×145	Connecting plate 44×145
Profilé XCBM 44×88	XCBM 44×88 profile
Platine de liaison 88×100	Connecting plate 88×100
Platine de liaison 88×145	Connecting plate 88×145
Profilé XCBM 88	XCBM 88 profile
Équerre 28×28×26	Bracket 28×28×26
Équerre de coin à trois directions	Three-way corner bracket
épaisseur	thickness
Équerre de coin plate 70×70	Flat corner bracket 70×70
Visserie fournie ; taraudage M6 à l'angle	Hardware supplied; M6 tapping at the corner
Connecteur de cloison 30×30×35	Partition connector 30×30×35
Connecteur	Connector
Trou M6	M6 hole
Trou latéral	Side hole
perçages	drilled holes
Visserie fournie	Hardware supplied
Platine de liaison 30×70	Connecting plate 30×70
Équerre 20×20×20	Bracket 20×20×20
lumières	slots
Connecteur de cloison 22×22×25	Partition connector 22×22×25
Trou M5	M5 hole
Équerre intérieure 90° à collet, 33×33	Interior 90° bracket with collar, 33×33
Trou M8	M8 hole
collet de 8	8 collar
Cachée dans les rainures, vis de pression fournies	Hidden in the slots, set screws supplied
Équerre intérieure 90° double	Double interior 90° bracket
Deux tôles de 3, visserie fournie	Two 3 mm plates, hardware supplied
Équerre intérieure 90° 28×28	Interior 90° bracket 28×28
Lumière	Slot
Équerre intérieure 45°	Interior 45° bracket
Trou de l'aile inclinée non dessiné	Hole of the inclined flange not drawn
Équerre intérieure 90° 39×26	Interior 90° bracket 39×26
Collet	Collar
Vis de pression fournie	Set screw supplied
Éclisse d'angle 90° 40×40	90° corner splice plate 40×40
Éclisse	Splice plate
Trous M8	M8 holes
Vis de pression fournies	Set screws supplied
Éclisse d'angle 45°	45° corner splice plate
Éclisse droite 76	Straight splice plate 76
Éclisse droite 140	Straight splice plate 140
Vis de pression M8 fournies	M8 set screws supplied
Connecteur parallèle 75	Parallel connector 75
Mors	Jaws
forme des mors	jaw shape
Lie deux profilés rainure contre rainure	Joins two profiles slot against slot
Connecteur de rainure Ø12	Slot connector Ø12
vis et écrou	screw and nut
Étrier de fixation 44	Mounting clamp 44
Perçage du profilé Ø18,25 (gabarit XCAD 10/18)	Profile drilling Ø18.25 (XCAD 10/18 jig)
Étrier de fixation 64	Mounting clamp 64
Étrier de fixation 88	Mounting clamp 88
Étrier de fixation 30	Mounting clamp 30
Perçage du profilé Ø12,2 (gabarit XFAD 12)	Profile drilling Ø12.2 (XFAD 12 jig)
Étrier de fixation 60	Mounting clamp 60
Éclisse d'angle 90° 20×20	90° corner splice plate 20×20
épaisseur et filetage	thickness and thread
Éclisse droite 40	Straight splice plate 40
Support articulé réglable 44	Adjustable articulated support 44
Se bloque à l'angle voulu · côté rainure : 2 MLC6S 8×14 et 2 XCAN 8 ; en bout : MLC6S 8×30	Locks at the desired angle · slot side: 2 MLC6S 8×14 and 2 XCAN 8; at the end: MLC6S 8×30
Articulation 44	Articulated joint 44
Tourne librement · côté rainure : 2 MLC6S 8×14 et 2 XCAN 8 ; en bout : MLC6S 8×30	Turns freely · slot side: 2 MLC6S 8×14 and 2 XCAN 8; at the end: MLC6S 8×30
Articulation filée 75, rainure contre rainure	Extruded articulated joint 75, slot against slot
Moitié basse	Lower half
Moitié haute	Upper half
axe et perçages	pin and holes
Écrou de rainure M8	M8 slot nut
Écrou de rainure M6	M6 slot nut
Écrou de rainure M5	M5 slot nut
Barrette de rainure 500	Slot bar 500
À percer et tarauder où l'on veut	Drill and tap wherever you want
Rondelle de rainure 20×20	Slot washer 20×20
Kit avec un bouchon pour trou Ø10	Kit with one plug for Ø10 hole
Barrette-rondelle 20×64	Washer bar 20×64
Kit avec deux bouchons pour trou Ø10	Kit with two plugs for Ø10 hole
Écrou carré 20 M6	Square nut 20 M6
Écrou carré 20 M8	Square nut 20 M8
Gabarit de perçage Ø10 et Ø18	Drilling jig Ø10 and Ø18
détails	details
Pour les étriers XCAF (Ø18,25) et les rondelles XCAQ (Ø10)	For XCAF clamps (Ø18.25) and XCAQ washers (Ø10)
Canon de perçage Ø12,2	Drill bushing Ø12.2
Canon	Bushing
Se monte dans le gabarit XCAD 10/18	Fits in the XCAD 10/18 jig
largeur et hauteur	width and height
Gabarit de perçage Ø12,2	Drilling jig Ø12.2
Pour les étriers XFAF	For XFAF clamps
Cache 44×44	Cover 44×44
Cache 44×64	Cover 44×64
Cache 64×64	Cover 64×64
Cache 44×88	Cover 44×88
Cache 88×88	Cover 88×88
Cache 44×132	Cover 44×132
Cache 88×132	Cover 88×132
Cache 15×44	Cover 15×44
Cache 24×24	Cover 24×24
Cache 24×34	Cover 24×34
Cache 24×44	Cover 24×44
Cache à 45°	45° cover
Cache d'angle arrondi 44	Rounded corner cover 44
Cache d'angle arrondi 49	Rounded corner cover 49
Cache de profilé de guidage	Guide profile cover
Couvre-rainure alu	Aluminum slot cover
Couvre-rainure PVC	PVC slot cover
Couvre-rainure PVC gris, en rouleau	Gray PVC slot cover, in roll
Cache 30×30	Cover 30×30
Cache 30×60	Cover 30×60
Cache 30×30 de cloison	Partition cover 30×30
Cache d'équerre de coin	Corner bracket cover
Pour l'équerre XFFA 30 C	For bracket XFFA 30 C
Cache d'équerre de coin, cloison	Corner bracket cover, partition
Pour l'équerre XFFA 30 C avec des profilés XFEB	For bracket XFFA 30 C with XFEB profiles
Couvre-rainure PVC gris	Gray PVC slot cover
Cache 22×22	Cover 22×22
Cache 22×22 de cloison	Partition cover 22×22
Pied réglable M8 Ø40	Leveling foot M8 Ø40
Charge maxi 12 000 N	Max load 12 000 N
forme de la base	base shape
Pied réglable M8 Ø47	Leveling foot M8 Ø47
Charge maxi 400 N	Max load 400 N
Pied réglable M12 Ø68	Leveling foot M12 Ø68
Charge maxi 2 500 N	Max load 2 500 N
Pied réglable M12 à patte 95×60	Leveling foot M12 with tab 95×60
Trou Ø9	Hole Ø9
Charge maxi 15 000 N	Max load 15 000 N
Pied réglable M16 Ø60	Adjustable foot M16 Ø60
Pied à rotule M20 pour pied à branches	Ball-joint foot M20 for multi-leg foot
Pour XEFG 64 et 70 · charge maxi 500 N	For XEFG 64 and 70 · max load 500 N
diamètre de la base	base diameter
Semelle antivibratoire Ø79	Anti-vibration pad Ø79
Pour le pied XLFS 20 P	For foot XLFS 20 P
Platine d'extrémité 44×44 M8	End plate 44×44 M8
Pour XCBL 44	For XCBL 44
diamètre du bossage	boss diameter
Platine d'extrémité 44×44 M12	End plate 44×44 M12
Platine d'extrémité 44×64 M12	End plate 44×64 M12
Platine d'extrémité 64×64 M12	End plate 64×64 M12
Platine d'extrémité 44×88 M12	End plate 44×88 M12
Platine d'extrémité 88×88 M12	End plate 88×88 M12
Platine d'extrémité d'angle 49 M16	Corner end plate 49 M16
Trou M16	M16 hole
Passages	Openings
Pour XCBR 49	For XCBR 49
Plaque de pied 100×100 pour 44×44	Base plate 100×100 for 44×44
Moment maxi 50 N·m · vissée par 1 MF6S 8×30 ou 4 MF6S 6×30	Max moment 50 N·m · fastened with 1 MF6S 8×30 or 4 MF6S 6×30
Plaque de pied 145×145 pour 88×88	Base plate 145×145 for 88×88
Moment maxi 200 N·m · vissée par 4 MF6S 8×30 ou 4 MF6S 6×30	Max moment 200 N·m · fastened with 4 MF6S 8×30 or 4 MF6S 6×30
Pied à sceller 130×130 pour 44×44	Anchor foot 130×130 for 44×44
Moment maxi 250 N·m · fixation fournie	Max moment 250 N·m · fastening supplied
parois et goussets	walls and gussets
Pied à sceller 210×210 pour 64×64	Anchor foot 210×210 for 64×64
Moment maxi 750 N·m · fixation fournie	Max moment 750 N·m · fastening supplied
Pied à sceller 260×260 pour 88×88	Anchor foot 260×260 for 88×88
Moment maxi 1 500 N·m · fixation fournie	Max moment 1,500 N·m · fastening supplied
Pied à trois branches pour 64×64	Three-leg foot for 64×64
Charge maxi 800 N · rayon 200 mm · vis et brides fournies	Max load 800 N · radius 200 mm · screws and clamps supplied
forme des branches	leg shape
Pied à deux branches pour 64×64	Two-leg foot for 64×64
Charge maxi 800 N · envergure 400 mm · vis et brides fournies	Max load 800 N · span 400 mm · screws and clamps supplied
Pied à trois branches pour tube XEFU 500	Three-leg foot for tube XEFU 500
Tube de réglage en hauteur 500	Height-adjustment tube 500
Pour XEFG 70 T ; un profilé de 64 coulisse dedans · manettes fournies, non dessinées	For XEFG 70 T; a 64 profile slides inside · handles supplied, not drawn
épaisseur du tube	tube thickness
Patte de fixation au sol 170	Floor mounting bracket 170
Patte	Bracket
Trous Ø9	Ø9 holes
Trou Ø11	Ø11 hole
Visserie côté profilé fournie	Hardware for profile side supplied
Roulette pivotante Ø80	Swivel caster Ø80
Charge maxi 600 N · écrou XCAN 8 ou platine M12 · fixation fournie	Max load 600 N · nut XCAN 8 or plate M12 · fastening supplied
toutes les cotes sauf le diamètre 80	all dimensions except the 80 diameter
Roulette pivotante à frein Ø80	Swivel caster with brake Ø80
Pied réglable M6 Ø30	Adjustable foot M6 Ø30
Hauteur sous profilé 28 à 36 mm · charge maxi 400 N	Height under profile 28 to 36 mm · max load 400 N
Patte de fixation au sol 95	Floor mounting bracket 95
Trous Ø7	Ø7 holes
Trou Ø7	Ø7 hole
Pied réglable M5 Ø40	Adjustable foot M5 Ø40
Hauteur sous profilé 21 à 30 mm · charge maxi 250 N	Height under profile 21 to 30 mm · max load 250 N
Profilé de rive pour panneau de 6	Edge profile for 6 panel
À percer Ø6,5 tous les 150 à 300 mm · MF6S 6×16 et XCAN 6	Drill Ø6.5 every 150 to 300 mm · MF6S 6×16 and XCAN 6
forme intérieure	inner shape
Profilé intermédiaire pour panneau	Intermediate profile for panel
Profilé pour panneau de 2	Profile for 2 panel
À percer Ø6,5 · MF6S 6×14 et XCAN 6	Drill Ø6.5 · MF6S 6×14 and XCAN 6
Profilé de porte coulissante	Sliding door profile
MLC6S 6×12 et XCAN 6	MLC6S 6×12 and XCAN 6
Bande de glissement de porte coulissante	Sliding door glide strip
Joint de porte coulissante, panneaux de 4 à 5	Sliding door seal, 4 to 5 panels
Joint de bordure, panneau de 5 à 6	Edge seal, 5 to 6 panel
Joint de grillage de 4 à 5	Mesh seal 4 to 5
Joint caoutchouc, panneau de 4 à 6	Rubber seal, 4 to 6 panel
Multibloc de panneau	Panel multi-block
Bloc	Block
Bride et vis fournies	Clamp and screws supplied
Charnière polyamide 88×38	Polyamide hinge 88×38
Ailes	Leaves
Charnon	Knuckle
Kit de charnière XC sur XC	Hinge kit XC on XC
Jeu de 4 mm entre profilés · visserie fournie	4 mm gap between profiles · hardware supplied
Poignée 160	Handle 160
Entraxe 128 · convient aussi aux systèmes XF et XD · plaque d'adaptation XC fournie, non dessinée	Center distance 128 · also fits XF and XD systems · XC adapter plate supplied, not drawn
Kit verrou à bille XC sur XC	Ball latch kit XC on XC
Verrou à bille et visserie fournis, non dessinés	Ball latch and hardware supplied, not drawn
Kit verrou à bille XC sur XC, large	Ball latch kit XC on XC, wide
Support d'interrupteur XC sur XC	Switch bracket XC on XC
Pour Schmersal AZ 15/16-B1 ou Guardmaster Trojan 5 (non fournis)	For Schmersal AZ 15/16-B1 or Guardmaster Trojan 5 (not supplied)
Support d'interrupteur XC ou XF sur XC	Switch bracket XC or XF on XC
Goulotte 22×22	Cable duct 22×22
Se clipse dans une rainure XC	Clips into an XC groove
Goulotte 44×44	Cable duct 44×44
Couvercle : XCCC 44	Cover: XCCC 44
Goulotte 44×88	Cable duct 44×88
Couvercle : XCCC 88	Cover: XCCC 88
Goulotte 88×88	Cable duct 88×88
Goulotte 88×88 cloisonnée	Cable duct 88×88, divided
Couvercle de goulotte 44	Cable duct cover 44
Couvercle de goulotte 88	Cable duct cover 88
Coude de goulotte 88×88 à 45°	Cable duct elbow 88×88 at 45°
Avec 2 adaptateurs 5116441, non dessinés	With 2 adapters 5116441, not drawn
Coude de goulotte 88×88 à 90°	Cable duct elbow 88×88 at 90°
Té de goulotte 88×88	Cable duct tee 88×88
Avec 3 adaptateurs 5116441, non dessinés	With 3 adapters 5116441, not drawn
Joint de bordure, panneau de 4 à 5	Edge seal, 4 to 5 panel
Joint de grillage de 2 à 3	Mesh seal 2 to 3
Multibloc de panneau M6	Panel multi-block M6
Écrou carré M6 fourni	M6 square nut supplied
Kit de charnière XF sur XF	Hinge kit XF on XF
Kit de charnière XF sur XC	Hinge kit XF on XC
Kit verrou à bille XF sur XF	Ball latch kit XF on XF
Kit verrou à bille XF sur XC	Ball latch kit XF on XC
Support d'interrupteur XF sur XF	Switch bracket XF on XF
Joint de bordure, panneau de 3	Edge seal, 3 panel
Joint de grillage de 3 à 4	Mesh seal 3 to 4
Multibloc de panneau M5	Panel multi-block M5
Écrou carré M5 fourni · hauteur totale 22	M5 square nut supplied · total height 22
Kit de charnière XD sur XD	Hinge kit XD on XD
Profilé de guidage	Guide profile
MF6S 6×12 et XCAN 6	MF6S 6×12 and XCAN 6
Patin de profilé de guidage 52	Guide profile slider 52
Pour XCLP	For XCLP
Patin réglable de profilé de guidage 80	Adjustable guide profile slider 80
Pour XCLP · garnitures polyéthylène	For XCLP · polyethylene pads
Coulisseau de rainure	Groove slider
Coulisseau	Slider
Glisse entre deux rainures XC · vis de pression fournie	Slides between two XC grooves · set screw supplied
Galet Ø48	Roller Ø48
Roulement et entretoise compris	Bearing and spacer included
Galet à joue Ø48 / Ø58	Flanged roller Ø48 / Ø58
Chape de galet 44	Roller clevis 44
Chape	Clevis
Passage du galet	Roller opening
Axe Ø8	Ø8 pin
Axe à 42 mm, galet à 71 mm sous le profilé · MC6S 8×14 et XCAN 8, ou MC6S 8×30 en bout	Pin at 42 mm, roller at 71 mm below the profile · MC6S 8×14 and XCAN 8, or MC6S 8×30 at the end
Chariot de poutre linéaire 250	Linear beam carriage 250
Embouts à ressorts, feutres et huile fournis	Spring end caps, felts and oil supplied
gorges des arbres	shaft grooves
Chariot de poutre linéaire 300	Linear beam carriage 300
Poutre linéaire 88×88	Linear beam 88×88
Pour arbres XCLJ 10×3 · caches : 2 XCBE 88	For XCLJ 10×3 shafts · covers: 2 XCBE 88
détails de la section	section details
Poutre linéaire 68×88	Linear beam 68×88
Pour arbres XDLJ 6×3 · caches : 2 XCBE 44×88 et 2 XCBE 15×44	For XDLJ 6×3 shafts · covers: 2 XCBE 44×88 and 2 XCBE 15×44
Adaptateur de poutre linéaire	Linear beam adapter
Pour profilé XC de 64 ou 88 et arbres XCLJ 10×3	For XC profile 64 or 88 and XCLJ 10×3 shafts
Arbre acier Ø10	Steel shaft Ø10
Arbre acier Ø6	Steel shaft Ø6
Plaque	Plate
Glisse entre deux rainures XF · vis et écrous fournis	Slides between two XF grooves · screws and nuts supplied
Roue Ø80	Wheel Ø80
Passage de la roue	Wheel opening
Trou M12	M12 hole
Pédale de frein	Brake pedal
Coude	Elbow
Té	Tee
Patin	Slider
Chariot	Carriage
Équerres et platines	Brackets and plates
Liaisons cachées	Concealed connections
Articulations	Joints
Écrous	Nuts
Cloisons et portes	Partitions and doors
Guidages	Guides
Arbre	Shaft
{} (réf. {})	{} (ref. {})
Système {} · réf. {}	{} system · ref. {}
barre de 3 m (longueur 3030) ou coupé de 30 à 3000 mm	3 m bar (length 3030) or cut from 30 to 3000 mm
vendu en longueur de {} mm	sold in lengths of {} mm
visserie à part : {}	hardware sold separately: {}
vendu par {}	sold per {}
lot de {}	pack of {}
non coté au catalogue, estimé d'après le dessin : {}	not dimensioned in the catalog, estimated from the drawing: {}
Conditionnement	Packaging
Lot de {}	Pack of {}
Charnière alu	Aluminum hinge
Dégondable LIFTOFF	LIFTOFF lift-off
Charnière dégondable	Lift-off hinge
Charnière polyamide	Polyamide hinge
Inox, profilé de 20	Stainless steel, 20 profile
Charnière inox	Stainless steel hinge
Double, polyamide (deux portes sur un montant)	Double, polyamide (two doors on one post)
Charnière double	Double hinge
Porte lourde, dégondable	Heavy door, lift-off
Charnière porte lourde	Heavy door hinge
Porte lourde, réglable	Heavy door, adjustable
Charnière réglable	Adjustable hinge
Joint de charnon	Knuckle seal
Charnière	Hinge
se dégonde vers le haut, modèle {}	lifts off upward, model {}
montant fixe au milieu (x = 0), une porte de chaque côté	fixed post in the middle (x = 0), one door on each side
épaisseur des ailes, diamètre du charnon	leaf thickness, knuckle diameter
Aile basse	Lower leaf
Aile haute	Upper leaf
se dégonde vers le haut · vis cachées sous un capot	lifts off upward · screws hidden under a cover
épaisseur des ailes	leaf thickness
Aile à lumières	Slotted leaf
{} · jeu {} mm entre les profilés{} · {} N par charnière{} · visserie fournie (non dessinée){} · réf. {}	{} · {} mm gap between profiles{} · {} N per hinge{} · hardware supplied (not drawn){} · ref. {}
Profilés de 30 à 50	Profiles 30 to 50
Profilés de {}	Profiles {}
réglable de 6 à 20	adjustable from 6 to 20
axe au milieu	pin in the middle
Étrier 112 mm, rainure 6	U-handle 112 mm, groove 6
Poignée étrier 112	U-handle 112
entraxe 89,9 · à commander : 2 coulisseaux M3 et 2 vis M3×8	center distance 89.9 · to order: 2 M3 sliders and 2 M3×8 screws
Étrier 133 mm, rainure 8 ou 10	U-handle 133 mm, groove 8 or 10
Poignée étrier 133	U-handle 133
Étrier 195 mm, rainure 8 ou 10	U-handle 195 mm, groove 8 or 10
Poignée étrier 195	U-handle 195
Poignée de sécurité, tube Ø28, rainure 10	Safety handle, Ø28 tube, groove 10
Poignée de sécurité	Safety handle
évite de se coincer les doigts · entraxe 200, longueur 235 · visserie fournie (non dessinée)	prevents pinched fingers · center distance 200, length 235 · hardware supplied (not drawn)
forme des supports	support shape
section de la barre	bar section
forme de l'arche	arch shape
Logements de vis	Screw recesses
entraxe {}, hauteur {} · à commander : 2 écrous marteau M6 et 2 vis M6{}	center distance {}, height {} · to order: 2 M6 T-nuts and 2 M6 screws{}
version antistatique	antistatic version
{}, {} (réf. {})	{}, {} (ref. {})
{} · {} · non coté au catalogue, estimé d'après le dessin : {} · réf. {}	{} · {} · not dimensioned in the catalog, estimated from the drawing: {} · ref. {}
Col de poignée	Handle neck
Serrure à béquille, profilés 30 et 45	Lever lock, profiles 30 and 45
Serrure à béquille	Lever lock
battante ou coulissante	hinged or sliding
Boîtier	Housing
forme de la béquille	lever shape
Serrure à clé double panneton, profilés 30 et 45	Double-bit key lock, profiles 30 and 45
Serrure à clé double panneton	Double-bit key lock
Barillet	Cylinder
diamètre du barillet	cylinder diameter
Serrure à loquet 30×90, cadre 30x30WG	Latch lock 30×90, frame 30x30WG
Serrure à loquet 30x90	Latch lock 30x90
se visse contre le flanc du profilé	screws onto the side of the profile
Loquet	Latch
Serrure pour porte coulissante EcoSafe	Lock for EcoSafe sliding door
Serrure de porte coulissante	Sliding door lock
Gâche	Strike plate
Serrure	Lock
partage entre gâche et serrure, forme de la béquille	shared between strike plate and lock, lever shape
Serrure pour porte battante, entraxe 40, 45 ou 50	Lock for hinged door, center distance 40, 45 or 50
Serrure de porte battante	Hinged door lock
se verrouille en claquant · percer les profilés à Ø6,4	locks by slamming · drill the profiles to Ø6.4
forme du capot	cover shape
Serrure « Multi Use » à béquille	"Multi Use" lever lock
Serrure Multi Use	Multi Use lock
sans usinage des profilés	no machining of the profiles
Serrure « Multi Use » à clé double panneton	"Multi Use" double-bit key lock
Serrure Multi Use à clé double panneton	Multi Use double-bit key lock
Empreinte	Recess
diamètre de l'empreinte	recess diameter
Serrure « Compact » pour porte battante	"Compact" lock for hinged door
Serrure Compact	Compact lock
sans usinage des profilés · ouverture de secours de l'intérieur en option	no machining of the profiles · optional emergency release from inside
Ouverture de secours pour serrure « Compact »	Emergency release for "Compact" lock
Ouverture de secours	Emergency release
bouton poussoir rouge, déverrouille de l'intérieur	red push button, unlocks from inside
Bouton	Button
diamètre du bouton	button diameter
Serrure en coffre, béquille des deux côtés	Mortise lock, lever on both sides
Serrure en coffre	Mortise lock
prévue pour un cylindre du commerce 27,5/27,5 (non fourni)	designed for a standard 27.5/27.5 cylinder (not supplied)
Coffre	Case
Passage de cylindre	Cylinder opening
contour du coffre, place de la béquille et du cylindre	case outline, position of the lever and cylinder
Serrure à larder, profilé de 45 et plus	Mortise lock, profile 45 and up
Serrure à larder	Mortise lock
profilé à fraiser · prévue pour un cylindre du commerce 35/35 (non fourni) · béquilles à part	profile to be milled · designed for a standard 35/35 cylinder (not supplied) · levers sold separately
Têtière	Faceplate
Pêne demi-tour	Latch bolt
Pêne dormant	Deadbolt
Carré de béquille	Lever spindle
contour du coffre, place des pênes	case outline, position of the bolts
Béquilles pour serrure à larder	Levers for mortise lock
Béquilles	Levers
dessinées pour un profilé de 45 ; rosaces de cylindre fournies, non dessinées	drawn for a 45 profile; cylinder roses supplied, not drawn
Rosace	Rose
Pommeau	Knob
forme des béquilles	lever shape
Loqueteau à bille	Ball catch
retient la porte avec 40 N · toutes rainures · vis et écrous à commander	holds the door with 40 N · all grooves · screws and nuts to order
Platine gauche	Left plate
Rouleau	Roller
Platine droite	Right plate
Fourche	Fork
forme du bras	arm shape
Loqueteau à double bille avec capot, rainure 10	Double ball catch with cover, groove 10
Loqueteau à double bille	Double ball catch
retient la porte avec 40 N · entraxe des montants 30 à 55 · loqueteau caché sous le capot, non dessiné	holds the door with 40 N · post center distance 30 to 55 · catch hidden under the cover, not drawn
Capot	Cover
Loqueteau magnétique, rainure 8 ou 10	Magnetic catch, groove 8 or 10
Loqueteau magnétique 8/10	Magnetic catch 8/10
retient la porte avec 40 N · contreplaque 14×41×2 fournie, non dessinée · vis et écrous à commander	holds the door with 40 N · strike plate 14×41×2 supplied, not drawn · screws and nuts to order
épaisseur de la platine, largeur de l'aimant	plate thickness, magnet width
Loqueteau magnétique, rainure 6	Magnetic catch, groove 6
Loqueteau magnétique 6	Magnetic catch 6
retient la porte avec 20 N · contreplaque, équerre et visserie fournies, non dessinées	holds the door with 20 N · strike plate, bracket and hardware supplied, not drawn
épaisseur de la platine, lumières	plate thickness, slots
Clés différentes d'une serrure à l'autre	Different keys for each lock
Toutes les serrures avec la même clé	All locks with the same key
Clé double panneton	Double-bit key
Bouton rouge	Red button
Porte battante	Hinged door
Porte coulissante	Sliding door
Sans cylindre ni béquilles	Without cylinder or levers
Béquille des deux côtés	Lever on both sides
Béquille et pommeau	Lever and knob
Gris signal (RAL 7004)	Signal gray (RAL 7004)
Noir, antistatique	Black, antistatic
Avec capot	With cover
Avec contreplaque	With strike plate
même clé	same key
porte coulissante	sliding door
porte battante	hinged door
des deux côtés	on both sides
et pommeau	and knob
{} · {} · réf. {}	{} · {} · ref. {}
jeu de {} mm entre les profilés	{} mm gap between profiles
visserie fournie (non dessinée)	hardware supplied (not drawn)
Profilés (côté fixe / porte, ou l'inverse)	Profiles (fixed side / door, or the reverse)
1 ou $2	1 or $2
Gauche	Left
Poignées	Handles
Serrures et loqueteaux	Locks and catches
Ø{} × {} — {} (réf. {})	Ø{} × {} — {} (ref. {})
Vis épaulée Ø{}×{} ({})	Shoulder screw Ø{}×{} ({})
Vis épaulée six pans creux, {} · épaulement Ø{} × {} · filetage {}, l2 {} · tête Ø{} × {} · clé {}	Hex socket shoulder screw, {} · shoulder Ø{} × {} · thread {}, l2 {} · head Ø{} × {} · wrench {}
inox A2	A2 stainless steel
acier 12.9	12.9 steel
31-52 — épaulement h8	31-52 — h8 shoulder
31-53 — épaulement f9	31-53 — f9 shoulder
Acier classe 12.9	Class 12.9 steel
Inox A2	A2 stainless steel
{} — épaulement Ø{}	{} — shoulder Ø{}
Longueur de l'épaulement (mm)	Shoulder length (mm)
module invalide	invalid module
il faut au moins une dent	at least one tooth is required
angle de pression invalide	invalid pressure angle
largeur invalide	invalid width
angle d'hélice invalide	invalid helix angle
jeu trop grand : la dent n'a plus de sommet	clearance too large: the tooth has no tip left
il faut au moins 6 dents	at least 6 teeth are required
déport trop grand : il ne reste plus de flanc	offset too large: no flank is left
creux en pointe : le fond de dent n'a plus de largeur, augmentez le déport	pointed root: the tooth root has no width left, increase the offset
dent en pointe : son sommet n'a plus de largeur, augmentez le déport	pointed tooth: its tip has no width left, increase the offset
Ø extérieur trop petit : il atteint le pied de dent (Ø {})	Outside Ø too small: it reaches the tooth root (Ø {})
déport trop négatif : le cercle de pied disparaît	offset too negative: the root circle disappears
dent en pointe : son sommet n'a plus de largeur, réduisez le déport	pointed tooth: its tip has no width left, reduce the offset
creux trop étroit : le pied de dent ne se raccorde pas	root too narrow: the tooth root does not blend in
sous-coupe : le pied de dent ne rejoint pas le flanc	undercut: the tooth root does not meet the flank
il ne reste plus de flanc : sous-coupe totale ou déport excessif	no flank left: full undercut or excessive offset
alésage plus petit que sa rainure	bore smaller than its keyway
alésage trop grand : {} le pied de dent	bore too large: {} the tooth root
sa rainure atteint	its keyway reaches
il atteint	it reaches
Paroi sous la rainure	Wall under the keyway
Paroi sous les dents	Wall under the teeth
{} mince : {} mm (repère usuel : au moins 2 modules, soit {} mm)	{} thin: {} mm (usual guideline: at least 2 modules, i.e. {} mm)
Roue plus étroite ({} mm) que la rainure ({} mm) : la pose automatique de la clavette se trompera de sens	Gear narrower ({} mm) than the keyway ({} mm): automatic key placement will get the direction wrong
Corps mince : {} mm sous les dents (repère usuel : au moins 2 modules, soit {} mm)	Thin body: {} mm under the teeth (usual guideline: at least 2 modules, i.e. {} mm)
Corps sous les dents : {} mm	Body under the teeth: {} mm
Recouvrement ε_β : {} (dents en prise sur la largeur, en plus du rapport de conduite)	Overlap ε_β: {} (teeth in mesh across the width, in addition to the contact ratio)
Dents raccourcies : la tête descendrait sous le cercle de base, où la développante n'existe pas. Tête ramenée à Ø {}. Il faudrait plus de dents ou un déport x ≤ {}	Shortened teeth: the tip would drop below the base circle, where the involute does not exist. Tip brought back to Ø {}. More teeth or an offset x ≤ {} would be needed
Tête de dent très fine ({} mm) : fragile à cet endroit. Augmentez le déport ou ajoutez des dents	Very thin tooth tip ({} mm): fragile there. Increase the offset or add teeth
Épaisseur en tête de dent : {} mm	Tooth tip thickness: {} mm
Couronne mince : {} mm sous les dents (repère usuel : au moins 2 modules, soit {} mm)	Thin ring: {} mm under the teeth (usual guideline: at least 2 modules, i.e. {} mm)
Couronne sous les dents : {} mm	Ring under the teeth: {} mm
Pied de dent en arc simple : la forme réelle dépend de l'outil-pignon	Simple-arc tooth root: the actual shape depends on the pinion cutter
Sous-coupe : le pied de dent est creusé par l'outil, la dent est affaiblie. Déport conseillé : x ≥ {}	Undercut: the tooth root is cut away by the tool, the tooth is weakened. Recommended offset: x ≥ {}
Pas de sous-coupe	No undercut
Tête de dent très fine ({} mm) : fragile à cet endroit. Réduisez le déport ou ajoutez des dents	Very thin tooth tip ({} mm): fragile there. Reduce the offset or add teeth
la couronne doit avoir plus de dents que le pignon	the ring gear must have more teeth than the pinion
déports trop négatifs : les roues ne peuvent plus se rapprocher autant	offsets too negative: the gears can no longer move that close together
Couronne	Ring gear
Roue	Gear
Rapport de conduite {}, sous 1 : les dents se lâchent avant que la suivante prenne le relais	Contact ratio {}, below 1: the teeth disengage before the next one takes over
Rapport de conduite faible : {} (repère usuel : au moins 1,2)	Low contact ratio: {} (usual guideline: at least 1.2)
Rapport de conduite : {}	Contact ratio: {}
total avec le recouvrement : {})	total with the overlap: {})
Interférence : {}. Il faut un déport, plus de dents ou un plus grand angle de pression	Interference: {}. An offset, more teeth or a larger pressure angle is needed
la tête de la roue attaque le pied du pignon	the gear tip cuts into the pinion root
la tête du pignon attaque le pied de la roue	the pinion tip cuts into the gear root
la tête de la couronne attaque le pied du pignon	the ring gear tip cuts into the pinion root
la tête du pignon dépasse le flanc de la couronne	the pinion tip extends past the ring gear flank
Couronne et pignon trop proches : {} dents d'écart (repère usuel : au moins 10), les têtes risquent de se toucher hors de la ligne d'action	Ring gear and pinion too close: {} teeth apart (usual guideline: at least 10), the tips may touch outside the line of action
la tête de la crémaillère attaque le pied du pignon	the rack tip cuts into the pinion root
Pas d'interférence sur la ligne d'action	No interference on the line of action
Têtes raccourcies pour garder le jeu au fond de dent{}	Tips shortened to keep the clearance at the tooth root{}
pignon : {} mm)	pinion: {} mm)
Jeu nul : les flancs se touchent des deux côtés. Prévoyez un jeu pour une pièce réelle	Zero backlash: the flanks touch on both sides. Allow some backlash for a real part
Contrôle géométrique seulement : la résistance des dents n'est pas calculée	Geometric check only: tooth strength is not calculated
Perpendiculaire	Perpendicular
Colinéaire	Collinear
Égal	Equal
Fixe	Fixed
Tangence	Tangent
Coaxial	Concentric
Coïncident	Coincident
Milieu	Midpoint
Point sur ligne	Point on line
Point sur courbe	Point on curve
Courbure (G2)	Curvature (G2)
Décalage égal	Equal offset
XY du posage	setup XY
plan figé @({})	frozen plane @({})
face nommée	named face
Esquisse : choisissez un plan (ou un plan de repère), pas un {}	Sketch: choose a plane (or a coordinate system plane), not a {}
Esquisse : « {} » n'est pas résolu ({})	Sketch: "{}" is not resolved ({})
référence perdue	reference lost
Esquisse {} posée sur {} — elle suivra le plan s'il bouge	Sketch {} placed on {} — it will follow the plane if it moves
normale illisible	unreadable normal
Esquisse sur face : cliquez d'abord une face (clic simple), puis re-cliquez « Esquisse »	Sketch on face: first click a face (single click), then click "Sketch" again
Esquisse sur face : {}	Sketch on face: {}
Esquisse {} (face)	Sketch {} (face)
Esquisse {} posée sur {} (normale {},{},{}) · origine {} (repère projeté). Dessinez puis extrudez le long de la normale	Sketch {} placed on {} (normal {},{},{}) · origin {} (projected coordinate system). Draw, then extrude along the normal
{} : sa face porteuse n'existe plus{} — plan gardé	{}: its supporting face no longer exists{} — plane kept
{} : sa face porteuse a tourné — plan gardé	{}: its supporting face has rotated — plane kept
{} : l'arête projetée n'existe plus près de {} — recherche par position	{}: the projected edge no longer exists near {} — searching by position
{} : arête projetée revenue sur {} (elle était partie sur sa jumelle « {} ») — contour refermé, à vérifier	{}: projected edge back on {} (it had moved to its twin "{}") — profile closed again, please check
{} : les arêtes projetées ont changé sur la pièce et ouvriraient le contour — esquisse gardée telle quelle, à vérifier	{}: the projected edges have changed on the part and would open the profile — sketch kept as is, please check
référence : solide fini (esquisse non consommée)	reference: finished solid (sketch not consumed)
référence : état avant « {} »	reference: state before "{}"
référence : solide fini (rejeu partiel impossible)	reference: finished solid (partial replay impossible)
{} cote(s) d'entraxe entre lignes non parallèles changée(s) en cote(s) d'angle (valeur mesurée)	{} center-distance dimension(s) between non-parallel lines changed to angle dimension(s) (measured value)
Esquisse — {} (plan {})	Sketch — {} (plane {})
esquisse « {} »	sketch "{}"
{} en défaut de {} mm	{} off by {} mm
plus de 100	more than 100
la ligne {} serait réduite à un point — contraintes en conflit	line {} would collapse to a point — conflicting constraints
{} impossible{} : esquisse laissée telle quelle	{} impossible{}: sketch left as is
Accroche impossible ici (contraintes en conflit) — point déplacé sans contrainte	Snap impossible here (conflicting constraints) — point moved without constraint
Points coïncidents ⌾ (lâcher sur un point)	Coincident points ⌾ (release on a point)
Point au milieu ⊕ de la ligne (lâcher sur le milieu)	Point at the midpoint ⊕ of the line (release on the midpoint)
Point sur la ligne (lâcher sur la ligne)	Point on the line (release on the line)
Point sur le cercle (lâcher sur le cercle)	Point on the circle (release on the circle)
Point sur la spline (lâcher sur la spline)	Point on the spline (release on the spline)
Valeur invalide	Invalid value
Déplacez le curseur pour définir la longueur, puis tapez l'angle	Move the cursor to set the length, then type the angle
Ligne {} mm créée (cote dynamique)	Line {} mm created (dynamic dimension)
coin dégénéré	degenerate corner
coin trop tangent — pas de place pour le rayon	corner too tangent — no room for the radius
rayon invalide	invalid radius
coin droit (180°) — rien à arrondir	straight corner (180°) — nothing to round
Congé/chanfrein : sélectionnez 2 lignes droites	Fillet/chamfer: select 2 straight lines
Sélectionnez 2 lignes distinctes	Select 2 distinct lines
Les 2 lignes doivent se toucher (coin commun)	The 2 lines must touch (shared corner)
Coin partagé avec une autre entité — congé/chanfrein impossible ici	Corner shared with another entity — fillet/chamfer impossible here
Congé : coin illisible	Fillet: unreadable corner
Congé : {}	Fillet: {}
essayez un rayon plus petit	try a smaller radius
Congé R{}	Fillet R{}
plafonné pour tenir)	capped to fit)
Chanfrein : coin illisible	Chamfer: unreadable corner
Chanfrein : segment trop court	Chamfer: segment too short
Chanfrein {} mm{}	Chamfer {} mm{}
plafonné au segment)	capped to the segment)
Congé : sélectionnez des lignes qui forment un coin (2 ou plus)	Fillet: select lines that form a corner (2 or more)
Congé impossible	Fillet impossible
{} congé(s) R{} — une seule cote pilote (double-clic pour la modifier)	{} fillet(s) R{} — a single driving dimension (double-click to edit it)
Chanfrein : sélectionnez exactement 2 lignes	Chamfer: select exactly 2 lines
{} — retrait modifiable (double-clic la cote)	{} — setback editable (double-click the dimension)
Décalage : distance ≥ 0,001 mm requise	Offset: distance ≥ 0.001 mm required
Décalage : sélectionnez lignes, cercles ou arcs	Offset: select lines, circles or arcs
Décalage impossible (arcs trop petits ou joints non résolus)	Offset impossible (arcs too small or joints not resolved)
Décalage ±{} mm : {} copiée(s){}	Offset ±{} mm: {} copied{}
en {} chaîne(s)	in {} chain(s)
{} joint(s) non raccordé(s)	{} joint(s) not connected
sur la droite	on the line
Tab angle/longueur · Entrée OK · Échap annule	Tab angle/length · Enter OK · Esc cancels
Glisser pour déplacer · double-clic pour modifier	Drag to move · double-click to edit
Glisser = déplacer · double-clic = modifier	Drag = move · double-click = edit
Une cote de RÉFÉRENCE mesure sans piloter : elle ne sert pas de paramètre	A REFERENCE dimension measures without driving: it is not used as a parameter
{} » inséré dans la saisie — Entrée pour valider	{}" inserted in the input — Enter to confirm
Cote de RÉFÉRENCE (sur-contrainte) : elle mesure sans piloter — retirez une contrainte ou une cote pour la rendre pilotante	REFERENCE dimension (over-constrained): it measures without driving — remove a constraint or a dimension to make it driving
Cote PILOTANTE (= {}) — double-clic pour changer la valeur	DRIVING dimension (= {}) — double-click to change the value
Cote de RÉFÉRENCE : elle mesure sans piloter — clic droit pour la rendre pilotante	REFERENCE dimension: it measures without driving — right-click to make it driving
Texte de la cote replacé	Dimension text repositioned
Cote posée	Dimension placed
Cote redevenue PILOTANTE	Dimension is DRIVING again
Nouvel angle (degrés) — « nom = valeur » pour la nommer	New angle (degrees) — "name = value" to name it
Nouvelle valeur (mm) — « nom = valeur » pour la nommer, ou une expression	New value (mm) — "name = value" to name it, or an expression
Cote	Dimension
Valeur, expression (ƒx), « nom = valeur » pour nommer la cote — clic sur une autre cote : insère son nom	Value, expression (ƒx), "name = value" to name the dimension — click another dimension: inserts its name
Cote nommée « {} » — utilisable dans les autres cotes (ƒx)	Dimension named "{}" — usable in other dimensions (ƒx)
1re cote : l'esquisse entière est mise à l'échelle ×{} (proportions gardées)	1st dimension: the whole sketch is scaled ×{} (proportions kept)
Sur-contrainte probable (résidu {} mm — voir lignes rouges)	Probably over-constrained (residual {} mm — see red lines)
Sous-contrainte · résidu {} mm	Under-constrained · residual {} mm
Entièrement contrainte	Fully constrained
Sous-contrainte ({} libertés)	Under-constrained ({} degrees of freedom)
{} entités · {} contraintes · {} cotes	{} entities · {} constraints · {} dimensions
{} bout(s) ouvert(s)	{} open end(s)
{} trou(s)	{} hole(s)
perçage	hole
Point {} sur {}	Point {} on {}
Milieu : {} au centre de {}	Midpoint: {} at the center of {}
Milieux égaux {} / {}	Equal midpoints {} / {}
Ordonnée {}	Ordinate {}
Point ↔ ligne = {}	Point ↔ line = {}
Valeur	Value
Entité supprimée	Entity deleted
{}Ligne{} · L={} mm	{}Line{} · L={} mm
référence 3D)	3D reference)
{}Cercle{} · Ø={} mm	{}Circle{} · Ø={} mm
Spline par points de contrôle{} · {} pôles — clic droit : peigne de courbure	Control-point spline{} · {} poles — right-click: curvature comb
Spline{} · {} points de passage{} — clic droit sur un point : poignée de tangence	Spline{} · {} fit points{} — right-click a point: tangent handle
{} poignée(s)	{} handle(s)
Centre de perçage (fonction 3D « Perçage »)	Hole center (3D "Hole" feature)
Point supprimé	Point deleted
Origine (0,0) — point fixe permanent ⌖ (ancre de cotes et de centres)	Origin (0,0) — permanent fixed point ⌖ (anchor for dimensions and centers)
Voir listes ci-dessous (✕ pour retirer)	See lists below (✕ to remove)
Cliquez une entité (outil ➤). Ctrl/Cmd = multi-sélection	Click an entity (➤ tool). Ctrl/Cmd = multi-select
Voir	View
Écart {} mm en ({}, {})	Gap {} mm at ({}, {})
Refermer	Close
{} point(s) quasi-dupliqué(s)	{} nearly duplicate point(s)
Fusionner	Merge
{} entité(s) dégénérée(s)	{} degenerate entity(ies)
Croisement en ({}, {})	Crossing at ({}, {})
Aucune	None
Fixe d'une projection : elle suit son arête source — supprimez la projection pour la libérer	Fixed by a projection: it follows its source edge — delete the projection to free it
Aucune — outil	None — tool
Cote de référence (mesure seulement) — rendre pilotante	Reference dimension (measures only) — make driving
Rendre cote de référence (mesure seulement)	Make reference dimension (measures only)
Sélectionnez une ligne, un cercle, un arc ou une spline (➤), puis basculez en construction (X)	Select a line, circle, arc or spline (➤), then switch to construction (X)
Géométrie de construction ⇄ — trait discontinu, hors profil	Construction geometry ⇄ — dashed line, outside the profile
Géométrie normale ⇄ — participe au profil	Normal geometry ⇄ — part of the profile
Copie d'une répétition : posez la contrainte sur l'original, la copie suit	Copy from a pattern: apply the constraint to the original, the copy follows
Coïncidence déjà posée	Coincidence already applied
Ce point est déjà une extrémité de la ligne	This point is already an endpoint of the line
Point déjà sur cette ligne	Point already on this line
Ce point est le centre : utilisez Coaxial ou déplacez-le	This point is the center: use Concentric or move it
Point déjà sur ce cercle	Point already on this circle
Ce point appartient déjà à la spline	This point already belongs to the spline
Point déjà sur cette spline	Point already on this spline
Coïncident : sélectionnez 2 points, ou 1 point + 1 ligne (il glissera sur toute la droite), ou 1 point + 1 cercle/arc (Ctrl/Cmd+clic pour le 2ᵉ)	Coincident: select 2 points, or 1 point + 1 line (it will slide along the whole line), or 1 point + 1 circle/arc (Ctrl/Cmd+click for the 2nd)
Contrainte	Constraint
Points coïncidents	Coincident points
Point sur la droite ⌖ — il peut glisser au-delà du segment	Point on the line ⌖ — it can slide beyond the segment
Point sur la courbe	Point on the curve
Sélectionnez d'abord une ou plusieurs lignes (outil ➤)	First select one or more lines (➤ tool)
Égal : sélectionnez exactement 2 lignes ou 2 cercles/arcs	Equal: select exactly 2 lines or 2 circles/arcs
Égal : types incompatibles	Equal: incompatible types
Courbure (G2) : sélectionnez une spline + une ligne, un cercle, un arc ou une spline	Curvature (G2): select a spline + a line, circle, arc or spline
Courbure (G2) : joignez d'abord la spline à l'autre courbe (point commun, F1)	Curvature (G2): first join the spline to the other curve (shared point, F1)
Courbure G2	G2 curvature
Tangence spline : joignez d'abord la spline à l'autre courbe (point commun, F1)	Spline tangent: first join the spline to the other curve (shared point, F1)
Spline tangente ⦾ — la poignée suit la tangente ; sa longueur règle la tension	Tangent spline ⦾ — the handle follows the tangent; its length sets the tension
Tangence : sélectionnez 1 ligne + 1 cercle/arc (ou 2 cercles)	Tangent: select 1 line + 1 circle/arc (or 2 circles)
Tangence : ligne↔cercle ou cercle↔cercle uniquement	Tangent: line↔circle or circle↔circle only
Coaxial : sélectionnez exactement 2 cercles ou arcs	Concentric: select exactly 2 circles or arcs
Ces deux courbes ont déjà le même centre (coaxiales ⌾)	These two curves already share the same center (concentric ⌾)
Coaxialité déjà posée	Concentricity already applied
{} : sélectionnez exactement 2 lignes	{}: select exactly 2 lines
Parallèle déjà posée	Parallel already applied
Perpendiculaire déjà posée	Perpendicular already applied
implicite par ─/│ : non ajoutée (déjà acquise)	implied by ─/│: not added (already satisfied)
Colinéaire : sélectionnez exactement 2 lignes	Collinear: select exactly 2 lines
Colinéaire : 2 lignes distinctes	Collinear: 2 distinct lines
Colinéaire déjà posée	Collinear already applied
Colinéaire impossible : ces lignes sont perpendiculaires (⟂ posée)	Collinear impossible: these lines are perpendicular (⟂ applied)
Colinéaire — les 2 lignes portées par la même droite	Collinear — the 2 lines lie on the same line
Symétrie : sélectionnez 3 lignes — 2 à symétriser + l'axe (la ligne de construction, ou la dernière cliquée)	Mirror: select 3 lines — 2 to mirror + the axis (the construction line, or the last one clicked)
Symétrie : 3 lignes distinctes requises	Mirror: 3 distinct lines required
Symétrie déjà posée	Mirror already applied
Origine (0,0) : déjà fixe	Origin (0,0): already fixed
Fixe : sélectionnez un point, une ligne ou un cercle	Fixed: select a point, a line or a circle
Milieu : sélectionnez 2 lignes distinctes	Midpoint: select 2 distinct lines
Milieux égaux déjà posés	Equal midpoints already applied
Milieux égaux ⊕ — les 2 lignes se centrent l'une sur l'autre	Equal midpoints ⊕ — the 2 lines center on each other
Point au milieu déjà posé	Midpoint already applied
Point au milieu de la ligne ⊕ — la ligne reste entière	Point at the midpoint ⊕ of the line — the line stays whole
Milieu ⊕ : sélectionnez 2 lignes (milieux égaux) ou 1 point + 1 ligne (point au centre)	Midpoint ⊕: select 2 lines (equal midpoints) or 1 point + 1 line (point at the center)
Rien à supprimer — sélectionnez (fenêtre, Ctrl/Cmd+clic)	Nothing to delete — select (window, Ctrl/Cmd+click)
{} élément(s) supprimé(s) — Ctrl+Z pour annuler	{} item(s) deleted — Ctrl+Z to undo
L'origine (0,0) est permanente — gardée	The origin (0,0) is permanent — kept
Annulé	Undone
Rétabli	Redone
centre↔ligne	center↔line
colinéaire	collinear
parallèle	parallel
égal	equal
symétrie	mirror
coïncident	coincident
décalage égal	equal offset
tangence spline	spline tangent
courbure G2	G2 curvature
point sur spline	point on spline
point sur {}	point on {}
point sur ligne	point on line
milieux égaux	equal midpoints
Cote sur une copie : elle mesure sans piloter — réglez la répétition (double-clic sur la copie) ou cotez l'original	Dimension on a copy: it measures without driving — set the pattern (double-click the copy) or dimension the original
Cote en sur-contrainte → cote de RÉFÉRENCE (grise, entre parenthèses) : elle mesure sans piloter{}	Over-constrained dimension → REFERENCE dimension (gray, in parentheses): it measures without driving{}
déjà déterminée par {}	already determined by {}
Cote PILOTANTE — cliquez (vide) pour poser	DRIVING dimension — click (empty space) to place
Rien à refermer	Nothing to close
Refermer : points introuvables	Close: points not found
Bouts refermés	Ends closed
Axe de rotation ⟲ — les cotes depuis cet axe sont en Ø	Axis of rotation ⟲ — dimensions from this axis are in Ø
Ligne normale (axe retiré)	Normal line (axis removed)
Tout effacer	Clear all
Converti en ⟂ centre↔ligne = {} — cliquez (vide) pour poser	Converted to ⟂ center↔line = {} — click (empty space) to place
Converti en entraxe ⇔ {} (lignes {}° d'écart) — cliquez pour poser	Converted to center distance ⇔ {} (lines {}° apart) — click to place
Converti en angle ∠{}° — déplacez (rayon) puis cliquez	Converted to angle ∠{}° — move (radius) then click
Converti en distance centres ⟷ {} — cliquez pour poser	Converted to distance between centers ⟷ {} — click to place
Converti en entraxe centres ⟷ {} — cliquez pour poser	Converted to center distance ⟷ {} — click to place
Cote déjà existante — sélectionnée (pas de doublon)	Dimension already exists — selected (no duplicate)
Cote entraxe créée{} — déplacez puis cliquez pour poser	Center distance dimension created{} — move then click to place
dont 3D)	including 3D)
Cote angle créée ∠{}° — déplacez (rayon) puis cliquez pour poser	Angle dimension created ∠{}° — move (radius) then click to place
Cote paire : 1re ligne 3D sélectionnée (violet) → cliquez la 2ᵉ ligne	Pair dimension: 1st 3D line selected (purple) → click the 2nd line
Cote paire : cliquez la 2ᵉ ligne (angle si sécantes, entraxe si //). Re-clic = longueur	Pair dimension: click the 2nd line (angle if intersecting, center distance if parallel). Click again = length
Cote distance — déplacez puis cliquez pour poser	Distance dimension — move then click to place
Cote distance : cliquez un second point	Distance dimension: click a second point
Cote longueur — déplacez puis cliquez pour poser	Length dimension — move then click to place
Cote Ø — cliquez un 2ᵉ cercle (entraxe) ou une ligne (dist. centre), ou posez (vide)	Ø dimension — click a 2nd circle (center distance) or a line (center distance), or place (empty space)
Cote R — cliquez un 2ᵉ cercle (entraxe) ou une ligne (dist. centre), ou posez (vide)	R dimension — click a 2nd circle (center distance) or a line (center distance), or place (empty space)
Référence 3D projetée → ligne de construction créée (fixe). Sélectionnez-la pour coter (Ctrl/Cmd+2 lignes)	3D reference projected → construction line created (fixed). Select it to dimension (Ctrl/Cmd + 2 lines)
Cote : ligne=longueur, cercle=Ø, arc=R, 2 points=distance · Ctrl/Cmd+clic 2 lignes = angle/entraxe · étiquettes déplaçables au glisser	Dimension: line=length, circle=Ø, arc=R, 2 points=distance · Ctrl/Cmd+click 2 lines = angle/center distance · labels can be dragged
Spline invalide	Invalid spline
Aucune intersection : rien à ajuster	No intersection: nothing to trim
Spline retirée	Spline removed
Spline fermée : il faut deux intersections pour ajuster	Closed spline: two intersections are needed to trim
Rien à ajuster ici	Nothing to trim here
Spline ajustée ✂ ({} morceau{} exact{}, en points de contrôle)	Spline trimmed ✂ ({} piece{} exact{}, as control points)
Décalage impossible	Offset impossible
Courbure (G2) déjà posée	Curvature (G2) already applied
Tangence spline : choisissez une autre courbe	Spline tangent: choose another curve
Tangence spline : le point n'est pas un point de passage de la spline	Spline tangent: the point is not a fit point of the spline
Spline par points de contrôle : tangence à son premier ou dernier pôle seulement (les autres ne sont pas sur la courbe)	Control-point spline: tangent only at its first or last pole (the others are not on the curve)
Tangence déjà posée	Tangent already applied
Tangence entre splines : elles doivent partager ce point (joignez-les d'abord, F1)	Tangent between splines: they must share this point (join them first, F1)
Tangence spline : ligne, cercle, arc ou spline	Spline tangent: line, circle, arc or spline
Tangence spline : poignée impossible	Spline tangent: handle impossible
pôles	poles
points de passage	fit points
Spline : cliquez au moins 2 {}	Spline: click at least 2 {}
Spline : points confondus — rien de créé	Spline: coincident points — nothing created
Spline {}créée ({}){} Cliquez pour une nouvelle spline	Spline {}created ({}){} Click for a new spline
{} bout(s) tangent(s)	{} tangent end(s)
Glissez les pôles pour modeler la courbe	Drag the poles to shape the curve
Glissez les points ; clic droit sur un point : poignée de tangence	Drag the points; right-click a point: tangent handle
Spline : {} — clic = suivant · double-clic / Entrée / clic droit = fin · clic sur le 1er = fermée	Spline: {} — click = next · double-click / Enter / right-click = finish · click the 1st = closed
pôle(s)	pole(s)
point de « {} »	point of "{}"
trait de « {} »	line of "{}"
milieu, « {} »	midpoint, "{}"
Point tenu sur ce trait	Point held on this line
Point au milieu de ce trait	Point at the midpoint of this line
Point tenu ici	Point held here
{} (projeté en construction)	{} (projected as construction)
Origine de la pièce	Part origin
repère	coordinate system
son repère n'existe plus	its coordinate system no longer exists
Polygone créé — cliquez le centre du suivant (Échap = fin)	Polygon created — click the center of the next (Esc = finish)
Polygone : centre posé — cliquez pour orienter (Entrée = un côté à plat en haut)	Polygon: center placed — click to orient (Enter = one side flat at the top)
Polygone : centre posé — cliquez le milieu d'un côté, ou tapez le Ø intérieur	Polygon: center placed — click the middle of a side, or type the inscribed Ø
Polygone : indiquez le Ø intérieur	Polygon: enter the inscribed Ø
Polygone : cliquez pour orienter, ou Entrée (un côté à plat en haut)	Polygon: click to orient, or Enter (one side flat at the top)
Côtés	Sides
Nombre de côtés ({} à {})	Number of sides ({} to {})
Ø intérieur	Inscribed Ø
Ø du cercle tangent aux côtés (sur-plats) — vide : à la souris	Ø of the circle tangent to the sides (across flats) — empty: with the mouse
à la souris	with the mouse
{} côtés · ⌀{}	{} sides · ⌀{}
Courbe	Curve
Ligne	Line
{} de « {} » déjà projeté(e) ici	{} of "{}" already projected here
Élément trop court pour être projeté	Element too short to be projected
{} de « {} » projeté(e) en construction : suit son esquisse	{} of "{}" projected as construction: follows its sketch
{} : {} — {} ; elle reste figée à sa dernière place	{}: {} — {}; it stays frozen at its last position
son esquisse source n'existe plus	its source sketch no longer exists
son point source n'existe plus	its source point no longer exists
son élément source n'existe plus	its source element no longer exists
sa source n'a plus la même forme vue depuis ce plan	its source no longer has the same shape seen from this plane
2 centres	2 centers
Cliquez les 2 centres des demi-cercles, puis le rayon	Click the 2 arc centers, then the radius
2 extrémités	2 endpoints
Cliquez les 2 points extrêmes des demi-cercles, puis le rayon	Click the 2 outermost points of the arcs, then the radius
Centre	Center
Cliquez le milieu, l'écartement (un centre de demi-cercle), puis le rayon	Click the middle, the offset (one arc center), then the radius
Oblong : cliquez le 1er centre	Slot: click the 1st center
Oblong : cliquez le 2e centre	Slot: click the 2nd center
Oblong : cliquez le 1er point extrême	Slot: click the 1st endpoint
Oblong : cliquez le 2e point extrême	Slot: click the 2nd endpoint
Oblong : cliquez le milieu	Slot: click the middle
Oblong : cliquez un centre de demi-cercle (l'écartement)	Slot: click an arc center (the offset)
Oblong : cliquez pour le rayon	Slot: click for the radius
Oblong : rayon trop grand pour cette longueur — visez plus près de l'axe	Slot: radius too large for this length — aim closer to the axis
Oblong : éloignez le curseur de l'axe pour donner le rayon	Slot: move the cursor away from the axis to set the radius
Oblong créé, cotes posées — {} du suivant (Échap = fin)	Slot created, dimensions placed — {} for the next (Esc = finish)
Oblong : c	Slot: c
Oblong : forme impossible avec ces points	Slot: shape impossible with these points
Oblong par	Slot by
Rectangle par	Rectangle by
2 coins	2 corners
Cliquez 2 coins opposés	Click 2 opposite corners
Centre et coin	Center and corner
Cliquez le centre, puis un coin	Click the center, then a corner
Cliquez les 2 bouts d'un côté, dans n'importe quelle direction, puis la largeur	Click the 2 ends of a side, in any direction, then the width
Cercle par	Circle by
Centre et rayon	Center and radius
Cliquez le centre, puis un point du tour	Click the center, then a point on the circumference
Cliquez les 2 bouts d'un diamètre	Click the 2 ends of a diameter
Cliquez 3 points du tour	Click 3 points on the circumference
Cliquez 2 traits, puis un 3e trait ou le vide pour la taille	Click 2 lines, then a 3rd line or empty space for the size
Arc par	Arc by
Centre et 2 points	Center and 2 points
Cliquez le centre, le départ, puis l'arrivée	Click the center, the start, then the end
Cliquez le départ, l'arrivée, puis un point de passage	Click the start, the end, then a point on the arc
Cliquez un trait, du côté du bout d'où partir, puis l'arrivée ; ou 2 traits, puis la taille	Click a line, on the side of the end to start from, then the end; or 2 lines, then the size
Rectangle : cliquez le 1er coin	Rectangle: click the 1st corner
Rectangle : cliquez le centre	Rectangle: click the center
Rectangle : cliquez le début d'un côté	Rectangle: click the start of a side
Rectangle : cliquez la fin de ce côté	Rectangle: click the end of this side
Rectangle : cliquez pour la largeur	Rectangle: click for the width
Cercle : cliquez le centre	Circle: click the center
Cercle : cliquez le 1er bout du diamètre	Circle: click the 1st end of the diameter
Cercle : cliquez le 2e bout du diamètre	Circle: click the 2nd end of the diameter
Cercle : cliquez le 1er point du tour	Circle: click the 1st point on the circumference
Cercle : cliquez le 2e point	Circle: click the 2nd point
Cercle : cliquez le 3e point	Circle: click the 3rd point
Cercle : cliquez le 1er trait touché	Circle: click the 1st line to touch
Cercle : cliquez le 2e trait touché	Circle: click the 2nd line to touch
Cercle : cliquez un 3e trait, ou dans le vide pour la taille	Circle: click a 3rd line, or empty space for the size
Arc : cliquez le centre	Arc: click the center
Arc : cliquez le départ	Arc: click the start
Arc : cliquez l'arrivée	Arc: click the end
Arc : cliquez un point de passage	Arc: click a point on the arc
Arc : cliquez un trait, du côté du bout d'où partir (sur un cercle : à l'endroit voulu)	Arc: click a line, on the side of the end to start from (on a circle: at the desired spot)
Arc : cliquez l'arrivée, ou un 2e trait à toucher	Arc: click the end, or a 2nd line to touch
Arc : cliquez pour la taille	Arc: click for the size
{} (une ligne, un cercle ou un arc)	{} (a line, a circle or an arc)
Rectangle : éloignez le curseur du côté pour donner la largeur	Rectangle: move the cursor away from the side to set the width
Arc : aucun arc ne touche ces traits ici — déplacez le curseur	Arc: no arc touches these lines here — move the cursor
Arc : visez hors du prolongement du trait	Arc: aim off the extension of the line
Cercle : aucun cercle ne touche ces traits ici — déplacez le curseur	Circle: no circle touches these lines here — move the cursor
{} : ces points sont alignés ou confondus — visez ailleurs	{}: these points are aligned or coincident — aim elsewhere
{} créé — {} pour le suivant (Échap = fin)	{} created — {} for the next (Esc = finish)
{} : forme impossible avec ces points	{}: shape impossible with these points
{} (un autre trait)	{} (another line)
Arc 3 points	3-point arc
Cliquez le départ, l'arrivée, un point de passage, puis la largeur	Click the start, the end, a point on the arc, then the width
Arc par centre	Arc by center
Cliquez le centre de l'arc, le départ, l'arrivée, puis la largeur	Click the arc center, the start, the end, then the width
Secteur	Sector
Cliquez le centre, un 1er coin, l'arrivée, puis le 2e rayon	Click the center, a 1st corner, the end, then the 2nd radius
Oblong en arc : cliquez le départ (centre du 1er bout)	Arc slot: click the start (center of the 1st end)
Oblong en arc : cliquez l'arrivée (centre du 2e bout)	Arc slot: click the end (center of the 2nd end)
Oblong en arc : cliquez un point de passage de l'arc	Arc slot: click a point on the arc
Oblong en arc : cliquez pour la largeur	Arc slot: click for the width
Oblong en arc : cliquez le centre de l'arc	Arc slot: click the arc center
Oblong en arc : tournez jusqu'à l'arrivée et cliquez	Arc slot: rotate to the end and click
Secteur : cliquez le centre	Sector: click the center
Secteur : cliquez un 1er coin	Sector: click a 1st corner
Secteur : tournez jusqu'à l'arrivée et cliquez	Sector: rotate to the end and click
Secteur : cliquez pour le 2e rayon	Sector: click for the 2nd radius
Oblong en arc : ces 3 points sont alignés — visez ailleurs	Arc slot: these 3 points are aligned — aim elsewhere
Secteur : éloignez le curseur du 1er rayon	Sector: move the cursor away from the 1st radius
Oblong en arc : largeur nulle ou plus grande que le rayon — visez ailleurs	Arc slot: width is zero or larger than the radius — aim elsewhere
{}, cotes posées — {} du suivant (Échap = fin)	{}, dimensions placed — {} for the next (Esc = finish)
Secteur créé	Sector created
Oblong en arc créé	Arc slot created
Oblong en arc : forme impossible avec ces points	Arc slot: shape impossible with these points
R {} · {} · largeur {}	R {} · {} · width {}
Décalage	Offset
Chaîne tangente	Tangent chain
Un clic prend tous les traits qui se suivent en tangence (double-clic : toujours la chaîne)	One click takes all the lines that follow each other tangentially (double-click: always the chain)
Distance du décalage (mm) — Entrée valide	Offset distance (mm) — Enter to confirm
Passer la copie de l'autre côté (ou cliquez dans le vide du côté voulu)	Flip the copy to the other side (or click in the empty space on the desired side)
Des deux côtés	Both sides
Une copie de chaque côté de la référence (miroir)	One copy on each side of the reference (mirror)
Valider le décalage (Entrée) — l'outil reste actif	Confirm the offset (Enter) — the tool stays active
Vider la sélection (Échap)	Clear the selection (Esc)
Décalage : cliquez une ligne, un arc, un cercle ou une spline{} — Ctrl = ajouter / retirer, double-clic = chaîne tangente	Offset: click a line, arc, circle or spline{} — Ctrl = add / remove, double-click = tangent chain
la chaîne tangente est prise d'un coup)	the tangent chain is taken in one go)
Décalage : {} trait(s) — tapez la distance, ⇄ Inverser ou cliquez du côté voulu, puis Entrée / ✓ (Ctrl+clic = ajouter / retirer, Échap = vider)	Offset: {} line(s) — type the distance, ⇄ Flip or click on the desired side, then Enter / ✓ (Ctrl+click = add / remove, Esc = clear)
Décalage de {} mm{} : {} copie(s){} — cote modifiable (double-clic). Cliquez le trait suivant	Offset of {} mm{}: {} copy(ies){} — editable dimension (double-click). Click the next line
spline : copie approchée à 0,005 mm, non associative{})	spline: copy approximated to 0.005 mm, not associative{})
elle se recoupe	it intersects itself
Changer de face : fermez d'abord l'esquisse ouverte	Change face: first close the open sketch
Cliquez la nouvelle face dans la vue 3D. Le dessin garde ses cotes, posé sur cette face	Click the new face in the 3D view. The drawing keeps its dimensions, placed on this face
Changer de face : {}	Change face: {}
Changer de face : cliquez une face de la pièce (Échap annule)	Change face: click a face of the part (Esc cancels)
{} » posée sur {} : elle suivra cette face	{}" placed on {}: it will follow this face
Changer de face : annulé	Change face: canceled
son plan de construction n'existe plus	its construction plane no longer exists
sa face porteuse a disparu	its supporting face has disappeared
aucune face porteuse retrouvée : son plan reste figé	no supporting face found: its plane stays frozen
fichier de police trop court	font file too short
CFF sans dictionnaire	CFF without dictionary
charstrings de type {} non lues	charstrings of type {} not read
sous-programmes trop imbriqués	subroutines nested too deeply
police du web (WOFF) : choisissez le fichier .ttf ou .otf	web font (WOFF): choose the .ttf or .otf file
tables de police manquantes	font tables missing
police variable OpenType (CFF2) non lue	OpenType variable font (CFF2) not read
police sans contours	font without outlines
Texte	Text
Police refusée — {}	Font rejected — {}
Police « {} » ajoutée	Font "{}" added
Police déjà connue	Font already known
Texte : le navigateur ne donne pas les polices de l'ordinateur (autorisation « Polices » refusée pour ce site) — autorisez-la, ou « 📂 Police… » pour choisir un fichier .ttf / .otf	Text: the browser does not provide the computer's fonts ("Fonts" permission denied for this site) — allow it, or use "📂 Font…" to choose a .ttf / .otf file
Texte : ce navigateur ne donne pas accès aux polices installées — « 📂 Police… » pour choisir un fichier .ttf / .otf / .ttc (Windows : C:\Windows\Fonts ; Mac : /Library/Fonts)	Text: this browser does not give access to installed fonts — use "📂 Font…" to choose a .ttf / .otf / .ttc file (Windows: C:\Windows\Fonts; Mac: /Library/Fonts)
Texte : réglez-le dans le bandeau — Entrée ou ✓ pour finir, double-clic sur un texte pour le modifier	Text: set it in the banner — Enter or ✓ to finish, double-click a text to edit it
Texte : cliquez où commence la ligne (ancre, sur la ligne de base)	Text: click where the line starts (anchor, on the baseline)
Texte : lecture des polices de l'ordinateur	Text: reading the computer's fonts
Police illisible : {}	Unreadable font: {}
Texte : tapez d'abord le texte dans le bandeau	Text: first type the text in the banner
Texte posé ({} traits){} — réglez-le, puis Entrée	Text placed ({} strokes){} — adjust it, then Enter
{} caractère(s) absent(s) de la police	{} character(s) missing from the font
Police « {} » absente de cet ordinateur — choisissez-en une autre (📂 Police…)	Font "{}" not found on this computer — choose another (📂 Font…)
Texte : {} traits{} — Entrée pour finir	Text: {} strokes{} — Enter to finish
Texte terminé	Text finished
Modification du texte — Entrée ou ✓ pour finir	Editing text — Enter or ✓ to finish
Texte à écrire — Maj+Entrée : nouvelle ligne	Text to write — Shift+Enter: new line
Police	Font
Toutes les polices de l'ordinateur (la liste se tape au clavier)	All the computer's fonts (type to search the list)
Normal, gras, italique… selon la police	Regular, bold, italic… depending on the font
Hauteur	Height
Hauteur des majuscules, en mm	Capital letter height, in mm
Angle de la ligne de base, en degrés (sens trigonométrique)	Baseline angle, in degrees (counterclockwise)
Espace	Spacing
Espace ajouté entre les lettres, en mm (négatif : resserré)	Space added between letters, in mm (negative: tighter)
Interligne	Line spacing
Interligne : 1 = normal, 1,5 = une ligne et demie	Line spacing: 1 = normal, 1.5 = one and a half lines
Aligné	Aligned
Position du texte par rapport au point d'ancrage	Text position relative to the anchor point
Texte retourné (lecture dans un miroir) : moules, tampons, gravure au dos	Mirrored text (reads in a mirror): molds, stamps, engraving on the back
Choisir un fichier de police (.ttf, .otf, .ttc) — gardé pour les prochaines fois	Choose a font file (.ttf, .otf, .ttc) — remembered for next time
Terminer le texte (Entrée)	Finish the text (Enter)
aucune police — 📂)	no font — 📂)
police en lecture	font loading
aucune police	no font
un cercle	a circle
un arc	an arc
un point	a point
une courbe	a curve
une arête droite	a straight edge
Élément	Element
son arête n'existe plus — raccrochée à la plus proche	its edge no longer exists — reattached to the nearest one
figée	frozen
Plan de construction	Construction plane
Face porteuse	Supporting face
{} élément{} sans source	{} item{} without source
{} arête{} à vérifier	{} edge{} to check
n'est plus dans l'assemblage	is no longer in the assembly
{} : {} — sa pièce n'est plus dans l'assemblage ; elle reste figée	{}: {} — its part is no longer in the assembly; it stays frozen
{} : {} — {} ; elle reste figée	{}: {} — {}; it stays frozen
arête gardée	edge kept
{} » gardée sur l'arête où elle se trouve	{}" kept on the edge where it lies
plan figé	frozen plane
{} » : plan figé à sa place, il ne suit plus aucune face	{}": plane frozen in place, it no longer follows any face
lien coupé	link cut
{} » : lien coupé — elle reste à sa place, fixée (📌), et ne suit plus rien	{}": link cut — it stays in place, fixed (📌), and no longer follows anything
Supprimer « {} » ? {} accrochée(s) à elle partiront aussi	Delete "{}"? {} attached to it will go too
élément supprimé	element deleted
{} » supprimée{} — Ctrl+Z pour revenir	{}" deleted{} — Ctrl+Z to undo
Couper les {} lien(s) perdu(s) de « {} » ? Les éléments restent à leur place, fixés, et ne suivent plus la pièce	Cut the {} lost link(s) of "{}"? The elements stay in place, fixed, and no longer follow the part
liens coupés	links cut
{} lien(s) coupé(s) dans « {} »	{} link(s) cut in "{}"
Supprimer les {} élément(s) perdu(s) de « {} » ?{}	Delete the {} lost element(s) of "{}"?{}
{} partiront aussi	{} will go too
éléments supprimés	elements deleted
{} élément(s) supprimé(s) dans « {} »{} — Ctrl+Z pour revenir	{} element(s) deleted in "{}"{} — Ctrl+Z to undo
Réattribuer la face	Reassign the face
Cliquez la nouvelle face dans la vue 3D. Le dessin garde ses cotes	Click the new face in the 3D view. The drawing keeps its dimensions
revient à la liste des liens perdus	returns to the list of lost links
Réattribuer « {} »	Reassign "{}"
{}cliquez {} de la pièce ou d'une autre esquisse (appui long = liste) — Échap revient à la liste	{}click {} on the part or on another sketch (long press = list) — Esc returns to the list
{}il faut {}, pas {}	{}{} required, not {}
cet élément	this element
{}clic pour la poser sur {}	{}click to place it on {}
cet élément de « {} »	this element of "{}"
cette arête de « {} »	this edge of "{}"
cette arête	this edge
rien sous le clic — cliquez	nothing under the click — click
{} » réattribuée : elle suit maintenant sa nouvelle source	{}" reassigned: it now follows its new source
Réattribuer : annulé	Reassign: canceled
{} » : aucun lien perdu	{}": no lost links
{} » : tous les liens perdus sont réglés	{}": all lost links are resolved
Liens perdus — « {} »	Lost links — "{}"
Fermer (le ⚠ de l'arbre la rouvre)	Close (the ⚠ in the tree reopens it)
{} élément{} ne retrouve{} plus {} face ou {} arête. Survolez une ligne pour la voir	{} item{} no longer find{} {} face or {} edge. Hover a line to see it
à vérifier	to check
Réattribuer	Reassign
Cliquer la nouvelle face dans la vue 3D (la fenêtre se cache le temps du choix)	Click the new face in the 3D view (the window hides while you choose)
Cliquer la nouvelle arête dans l'esquisse — appui long = liste (la fenêtre se cache le temps du choix). Cotes et contraintes restent	Click the new edge in the sketch — long press = list (the window hides while you choose). Dimensions and constraints stay
Garder	Keep
L'arête où elle s'est raccrochée est la bonne : la garder	The edge it reattached to is the right one: keep it
Couper	Cut
Le plan reste où il est et ne suit plus aucune face	The plane stays where it is and no longer follows any face
L'élément reste à sa place, fixé (📌), et ne suit plus rien	The element stays in place, fixed (📌), and no longer follows anything
Supprimer l'élément{}	Delete the element{}
{} partiront avec lui)	{} will go with it)
Couper tous les liens	Cut all links
Tous les éléments restent à leur place et ne suivent plus la pièce	All elements stay in place and no longer follow the part
Supprimer les éléments perdus	Delete the lost elements
Supprimer tous les éléments de la liste (pas la face)	Delete all the elements in the list (not the face)
Fermer — le ⚠ de l'arbre et de la timeline la rouvre	Close — the ⚠ in the tree and the timeline reopens it
Ordonnées en	Ordinates in
Positions le long de X depuis le zéro	Positions along X from the zero
Positions le long de Y depuis le zéro	Positions along Y from the zero
Ordonnées X : cliquez le zéro (point, extrémité, centre de cercle)	X ordinates: click the zero (point, endpoint, circle center)
Ordonnées Y : cliquez le zéro (point, extrémité, centre de cercle)	Y ordinates: click the zero (point, endpoint, circle center)
Ordonnées : cliquez un point, une extrémité ou un cercle	Ordinates: click a point, an endpoint or a circle
Ordonnées {} : zéro posé — cliquez les points à coter (Entrée ou Échap pour finir)	{} ordinates: zero placed — click the points to dimension (Enter or Esc to finish)
Ce point a déjà son ordonnée depuis ce zéro	This point already has its ordinate from this zero
Ordonnée {} = {} — point suivant, ou Entrée / Échap pour finir	Ordinate {} = {} — next point, or Enter / Esc to finish
Ordonnées : cliquez le zéro, puis les points — toutes les positions en X (ou en Y) depuis un même zéro, valeurs alignées ; Entrée pour finir	Ordinates: click the zero, then the points — all positions in X (or Y) from the same zero, values aligned; Enter to finish
Répétition circulaire	Circular pattern
Répétition 2 directions	2-direction pattern
Répétition linéaire	Linear pattern
Centre de la répétition : cliquez un point, un cercle, un arc, ou n'importe où dans le dessin	Pattern center: click a point, a circle, an arc, or anywhere in the drawing
{} : cliquez un trait droit (de l'esquisse ou de la pièce)	{}: click a straight line (of the sketch or the part)
Axe de symétrie	Mirror axis
Répétition : cliquez les formes à répéter{}. Une copie déjà posée = tout son motif	Pattern: click the shapes to repeat{}. An existing copy = its whole pattern
le contour entier est pris d'un coup)	the whole outline is taken in one go)
{} : cliquez une forme pour l'ajouter ou la retirer, {} pour l'enlever ou la remettre — {}	{}: click a shape to add or remove it, {} to remove or restore it — {}
une copie	a copy
une copie orange	an orange copy
Entrée pour finir	Enter to finish
Entrée / ✓ pour valider	Enter / ✓ to confirm
Ce point est une copie de cette répétition	This point is a copy from this pattern
Ce trait est une copie de cette répétition	This line is a copy from this pattern
C'est la dernière copie : supprimez plutôt la répétition	This is the last copy: delete the pattern instead
Cette forme vient déjà de cette répétition : elle ne peut pas en être la source	This shape already comes from this pattern: it cannot be its source
Il faut au moins une forme à répéter	At least one shape to repeat is required
{} » réglée	{}" set
Répétition : donnez un pas différent de 0	Pattern: give a spacing other than 0
{} » : {} copie(s), elles suivent l'original. Cliquez une copie pour répéter tout ce motif ; double-clic dessus (outil Sélection) pour le régler	{}": {} copy(ies), they follow the original. Click a copy to repeat this whole pattern; double-click it (Select tool) to set it
Copies à pas régulier, dans une ou deux directions	Evenly spaced copies, in one or two directions
Copies réparties autour d'un centre	Copies spread around a center
Image dans un miroir	Mirror image
Contour entier	Whole outline
Un clic prend tous les traits qui se touchent ; éteint : un trait à la fois	One click takes all the lines that touch each other; off: one line at a time
Sens dans lequel partent les copies	Direction in which the copies go
Horizontale	Horizontal
Verticale	Vertical
Trait	Line
Angle de la direction, en degrés	Direction angle, in degrees
Nombre d'exemplaires, original compris	Number of instances, original included
Distance d'un exemplaire au suivant, en mm (négatif : de l'autre côté)	Distance from one instance to the next, in mm (negative: the other way)
Partir dans l'autre sens	Go the other way
Grille : des rangées dans une 2ᵉ direction	Grid: rows in a 2nd direction
Choisir le centre (l'origine au départ)	Choose the center (the origin by default)
Angle total	Total angle
360 = tour complet, réparti ; moins : de la première à la dernière	360 = full turn, evenly spread; less: from the first to the last
Ligne du miroir	Mirror line
Vertical (origine)	Vertical (origin)
Horizontal (origine)	Horizontal (origin)
Terminer (Entrée)	Finish (Enter)
Poser la répétition (Entrée) — l'outil reste actif	Apply the pattern (Enter) — the tool stays active
Détacher	Detach
Les copies deviennent des traits ordinaires, qui ne suivent plus l'original	The copies become ordinary lines that no longer follow the original
Copies détachées : elles ne suivent plus l'original	Copies detached: they no longer follow the original
Recommencer le choix (Échap)	Restart the selection (Esc)
cliquez dans le dessin	click in the drawing
{} enlevée{}	{} removed{}
cliquez une forme	click a shape
Copie : elle suit l'original (Suppr : enlève cet exemplaire)	Copy: it follows the original (Del: removes this instance)
Répétitions de l'esquisse	Sketch patterns
{} · {} copie(s)	{} · {} copy(ies)
Régler (double-clic sur une copie)	Set (double-click a copy)
plans parallèles	parallel planes
axe ↔ face	axis ↔ face
distance mini	min distance
distance impossible à calculer	distance cannot be calculated
noyau exact indisponible	exact kernel unavailable
la 1re face ({}) n'existe plus	the 1st face ({}) no longer exists
la 2e face ({}) n'existe plus	the 2nd face ({}) no longer exists
mesure impossible	measurement impossible
Entraxe	Center distance
Ecart	Gap
paramètre mesuré	measured parameter
Mesure entre 2 faces : le noyau exact (OCCT) est requis	Measurement between 2 faces: the exact kernel (OCCT) is required
Paramètre mesuré : cliquez la 1re face (Échap pour annuler)	Measured parameter: click the 1st face (Esc to cancel)
Paramètre mesuré : aucune face sous le curseur — cliquez une face de la pièce (Échap pour annuler)	Measured parameter: no face under the cursor — click a face of the part (Esc to cancel)
Paramètre mesuré : face illisible (seules les faces des corps de la pièce se mesurent)	Measured parameter: unreadable face (only faces of the part's bodies can be measured)
Paramètre mesuré : {} choisie — cliquez la 2e face (Échap pour annuler)	Measured parameter: {} chosen — click the 2nd face (Esc to cancel)
1re face introuvable	1st face not found
c'est la même face — cliquez-en une autre	it is the same face — click another one
Paramètre mesuré : {}	Measured parameter: {}
Paramètre « {} » = {} mm ({}). Il suit la pièce ; utilisez son nom dans une autre valeur (« {}/2 »)	Parameter "{}" = {} mm ({}). It follows the part; use its name in another value ("{}/2")
même face	same face
ƒx Créer un paramètre ({})	ƒx Create a parameter ({})
Paramètre qui VAUT cette mesure ({}) et suit la pièce quand elle change	Parameter EQUAL to this measurement ({}) that follows the part when it changes
Paramètre « {} » = {} mm ({}) — il suit la pièce (fenêtre ƒx Paramètres pour le renommer)	Parameter "{}" = {} mm ({}) — it follows the part (ƒx Parameters window to rename it)
{} — clic : créer le paramètre	{} — click: create the parameter
{}⚠ Paramètre mesuré : la pièce change ce qu'il mesure (la valeur ne se stabilise pas) — arrêt après 3 rejeux	{}⚠ Measured parameter: the part changes what it measures (the value does not settle) — stopped after 3 replays
pas d'arrondi nul	no zero rounding
division par zéro	division by zero
fonction inconnue « {} »	unknown function "{}"
expression incomplète	incomplete expression
caractère inattendu « {} »	unexpected character "{}"
expression vide	empty expression
résultat non fini	non-finite result
quantité < 2 ({})	quantity < 2 ({})
{} » inconnu	{}" unknown
{} » sans valeur	{}" has no value
référence circulaire (« {} »)	circular reference ("{}")
valeur hors domaine ({})	value out of range ({})
Nom invalide « {} » : lettres, chiffres, _ (sans espace ni accent, pas de chiffre en tête)	Invalid name "{}": letters, digits, _ (no spaces or accents, no leading digit)
{} » est réservé (fonction / constante)	{}" is reserved (function / constant)
Le nom « {} » est déjà utilisé	The name "{}" is already used
Valeur vide	Empty value
Expression : quantité < 2 ({})	Expression: quantity < 2 ({})
nom = valeur » : nommer n'est possible que sur une valeur de fonction	name = value": naming is only possible on a feature value
{}ƒx : valeur, expression (L/2 + 3) ou « nom = valeur » pour la nommer	{}ƒx: value, expression (L/2 + 3) or "name = value" to name it
{} » est une mesure entre 2 faces : sa valeur suit la pièce	{}" is a measurement between 2 faces: its value follows the part
Expression vide	Empty expression
Cote impossible : l'esquisse garde sa forme	Dimension impossible: the sketch keeps its shape
Modification du paramètre	Parameter change
calcul en cours	calculating
ƒx Paramètres	ƒx Parameters
Nommez une cote en tapant « nom = valeur » dans sa saisie ; utilisez le nom dans d'autres cotes (« nom*2 », « (L-2*nom)/3 »). Angles en degrés. Un paramètre n'a pas d'unité : c'est le champ qui la donne (mm, °, ou nombre pour une quantité, arrondie à l'entier). « + Mesure » : un paramètre qui vaut la distance entre 2 faces cliquées et suit la pièce	Name a dimension by typing "name = value" in its input; use the name in other dimensions ("name*2", "(L-2*name)/3"). Angles in degrees. A parameter has no unit: the field provides it (mm, °, or a number for a quantity, rounded to the integer). "+ Measurement": a parameter equal to the distance between 2 clicked faces that follows the part
Montrer les 2 faces et la mesure dans la vue 3D	Show the 2 faces and the measurement in the 3D view
Paramètre dérivé que rien n'utilise dans ce modèle	Derived parameter that nothing uses in this model
disparu de la source	gone from the source
non utilisé	unused
Mesure entre 2 faces : la valeur suit la pièce (non modifiable). 👁 pour la voir	Measurement between 2 faces: the value follows the part (not editable). 👁 to see it
Nom requis	Name required
Paramètre	Parameter
{} · cote	{} · dimension
dépouille	draft
Ø lamage	counterbore Ø
prof. lamage	counterbore depth
Ø fraisure	countersink Ø
Ø avant-trou	pilot hole Ø
prof. avant-trou	pilot hole depth
longueur filetée	threaded length
quantité	quantity
quantité 2	quantity 2
Constantes	Constants
toujours disponibles)	always available)
{} — ex. « pi*D », « 2*pi*R », « D*pi/4 »	{} — e.g. "pi*D", "2*pi*R", "D*pi/4"
Arrondis	Rounding
au pas	to step
Paramètre qui vaut la distance entre 2 faces de la pièce (cliquées dans la vue 3D) et la suit quand elle change	Parameter equal to the distance between 2 faces of the part (clicked in the 3D view) that follows it when it changes
paramètre	parameter
dérivé	derived
fonction 3D	3D feature
Paramètres — clic : mini-liste dans le bandeau de droite ; clic droit : liste complète	Parameters — click: mini-list in the right banner; right-click: full list
Paramètres — clic : mini-liste à droite ; clic droit : liste complète	Parameters — click: mini-list on the right; right-click: full list
configuration introuvable	configuration not found
configuration « {} »	configuration "{}"
Configuration « {} »{}	Configuration "{}"{}
absent(s) du modèle : {}	missing from the model: {}
une ligne par variante : valeurs des paramètres, fonctions supprimées ; ◉ = active	one row per variant: parameter values, suppressed features; ◉ = active
Retirer la colonne	Remove the column
Supprimées	Suppressed
Activer cette configuration	Activate this configuration
Fonctions supprimées dans cette variante	Features suppressed in this variant
Supprimer la configuration	Delete the configuration
Nouvelle variante = l'état actuel du modèle	New variant = the current state of the model
Colonne	Column
Mémoriser l'état actuel	Store the current state
Les valeurs actuelles du modèle et les fonctions masquées deviennent celles de la configuration active	The model's current values and hidden features become those of the active configuration
Aucune fonction	No feature
corps disparu(s) de la source : {} (dernière forme gardée)	bodies gone from the source: {} (last shape kept)
paramètre(s) disparu(s) de la source : {} (dernière valeur gardée)	parameter(s) gone from the source: {} (last value kept)
noyau de calcul pas encore prêt	computation kernel not ready yet
Dérivée mise à jour depuis : {}	Derived part updated from: {}
Dérivées à vérifier :{}	Derived parts to check:{}
non vérifiée	not checked
retirer {} paramètre(s) dérivé(s) non utilisé(s)	remove {} unused derived parameter(s)
{} paramètre(s) dérivé(s) non utilisé(s) retiré(s) : {}	{} unused derived parameter(s) removed: {}
rompre la dérivée « {} »	break derived part "{}"
le noyau de calcul n'est pas encore prêt	the computation kernel is not ready yet
dériver depuis « {} »	derive from "{}"
{} (dérivé)	{} (derived)
Dérivé de {} : {} paramètre(s), {} corps.{}	Derived from {}: {} parameter(s), {} bodies.{}
Pour soustraire : Combiner → Soustraction, avec ce corps comme outil	To subtract: Combine → Subtract, with this body as the tool
Sans solide : {}	No solid: {}
Dériver	Derive
Depuis {}. Le lien va dans un seul sens : ce que vous ferez ici ne change pas la source	From {}. The link goes one way: what you do here does not change the source
Tout cocher	Check all
Tout décocher	Uncheck all
Ce fichier n'a ni paramètre nommé ni corps à dériver	This file has no named parameter or body to derive
Un fichier ne peut pas dériver de lui-même	A file cannot derive from itself
Dérivée impossible : {}	Derived part impossible: {}
Dérivé de {} — {}. Suit la source ; les fonctions ajoutées ici à ce corps sont gardées	Derived from {} — {}. Follows the source; features added here to this body are kept
Ce corps garde sa forme actuelle et ne suit plus la source	This body keeps its current shape and no longer follows the source
Dérivées	Derived parts
{} paramètre(s) utilisé(s) sur {}	{} parameter(s) used out of {}
Retirer les {} non utilisés	Remove the {} unused
Non utilisés : {}. Ils restent dans la source ; « + Dériver depuis un fichier… » les reprend	Unused: {}. They stay in the source; "+ Derive from a file…" brings them back
Vérifier maintenant	Check now
Rompre	Break
Les valeurs deviennent des paramètres d'ici, les corps gardent leur forme	The values become parameters of this file, the bodies keep their shape
Dériver depuis un fichier	Derive from a file
Dérivé de {}	Derived from {}
à modifier dans ce fichier	to edit in this file
non utilisé dans ce modèle (liste complète : 🧹 pour retirer)	not used in this model (full list: 🧹 to remove)
Mesure : {} — suit la pièce, non modifiable	Measurement: {} — follows the part, not editable
de référence (mesurée, non modifiable)	reference (measured, not editable)
Aucun paramètre. Clic droit sur ƒx : liste complète	No parameters. Right-click ƒx: full list
Vérifier les fichiers sources (Dérivée)	Check the source files (Derived part)
Nouveau paramètre = distance entre 2 faces cliquées ; il suit la pièce	New parameter = distance between 2 clicked faces; it follows the part
Liste complète (clic droit sur ƒx)	Full list (right-click ƒx)
Dériver : paramètres et corps d'un autre fichier, qui suivent ce fichier quand il change	Derive: parameters and bodies from another file, which follow this file when it changes
{} : vecteur nul	{}: zero vector
{} : "+X", "-Y", "Z"… ou [x,y,z] attendu	{}: "+X", "-Y", "Z"… or [x,y,z] expected
noyau exact indisponible : arêtes et faces non listables	exact kernel unavailable: edges and faces cannot be listed
{} : « {} » inconnu (top, bottom, left, right, front, back, all)	{}: "{}" unknown (top, bottom, left, right, front, back, all)
{} : face {} inexistante (0 à {})	{}: face {} does not exist (0 to {})
{} : sélecteur attendu	{}: selector expected
{} : aucune face ne répond à {}	{}: no face matches {}
{} : la pièce n'a pas changé (valeur trop grande, ou rien à enlever ici ?)	{}: the part did not change (value too large, or nothing to remove here?)
non fait sur {}/{} arête(s), le noyau les refuse	not done on {}/{} edge(s), the kernel rejects them
{} : « {} » inconnu	{}: "{}" unknown
{} : arête {} inexistante (0 à {})	{}: edge {} does not exist (0 to {})
{} : aucune arête ne répond à {}	{}: no edge matches {}
les éléments choisis appartiennent à plusieurs corps ({}) : une fonction par corps	the chosen elements belong to several bodies ({}): one feature per body
set : esquisse « {} » introuvable	set: sketch "{}" not found
set : cote {} inexistante dans « {} » ({} cote(s), voir info)	set: dimension {} does not exist in "{}" ({} dimension(s), see info)
set : « {} » ne se résout plus avec cette cote ({})	set: "{}" no longer resolves with this dimension ({})
contraintes en conflit	conflicting constraints
set : fonction « {} » introuvable	set: feature "{}" not found
set : la fonction « {} » ({}) ne se modifie pas par script	set: feature "{}" ({}) cannot be changed by script
set : « {} » inconnu pour {} (champs : {})	set: "{}" unknown for {} (fields: {})
set : {} > 0 attendu	set: {} > 0 expected
set : count ≥ 2 attendu (source comprise)	set: count ≥ 2 expected (source included)
{} : {} > 0 attendu	{}: {} > 0 expected
{} : « edges » attendu (sélecteur d'arêtes)	{}: "edges" expected (edge selector)
shell : épaisseur > 0 attendue	shell: thickness > 0 expected
shell : « faces » attendu (faces retirées, l'ouverture)	shell: "faces" expected (removed faces, the opening)
hole : esquisse « {} » introuvable	hole: sketch "{}" not found
hole : l'esquisse « {} » n'a aucun centre de perçage ({"hole":[x,y]} dans shapes)	hole: sketch "{}" has no hole center ({"hole":[x,y]} in shapes)
hole : kind simple, cbore ou csink	hole: kind simple, cbore or csink
hole : Ø d > 0 attendu	hole: Ø d > 0 expected
hole : profondeur > 0 attendue	hole: depth > 0 expected
hole : « depth » (mm) ou "through":true attendu	hole: "depth" (mm) or "through":true expected
hole : lamage Ø > Ø du trou attendu	hole: counterbore Ø > hole Ø expected
hole : fraisure Ø > Ø du trou attendu	hole: countersink Ø > hole Ø expected
pattern : type linear, circular ou mirror	pattern: type linear, circular or mirror
pattern : fonction « {} » introuvable	pattern: feature "{}" not found
pattern : « {} » ({}) ne se répète pas	pattern: "{}" ({}) cannot be patterned
pattern : count ≥ 2 attendu (source comprise)	pattern: count ≥ 2 expected (source included)
pattern : axe X, Y ou Z	pattern: axis X, Y or Z
pattern : plan XY, XZ ou YZ	pattern: plane XY, XZ or YZ
mirror : corps « {} » introuvable	mirror: body "{}" not found
mirror : plan XY, XZ ou YZ	mirror: plane XY, XZ or YZ
{} : nombre attendu ({})	{}: number expected ({})
forme {} : objet attendu	shape {}: object expected
forme {} : rectangle plat	shape {}: flat rectangle
forme {} : rayon > 0 attendu	shape {}: radius > 0 expected
forme {} : au moins 3 sommets	shape {}: at least 3 vertices
forme {} : rect, circle, poly, line ou hole attendu	shape {}: rect, circle, poly, line or hole expected
JSON illisible : {}	Unreadable JSON: {}
liste de commandes attendue	list of commands expected
op inconnue ({}) — {}	unknown op ({}) — {}
param : nom invalide	param: invalid name
sketch : plan XY, XZ ou YZ	sketch: plane XY, XZ or YZ
{} : esquisse « {} » introuvable	{}: sketch "{}" not found
extrude : distance non nulle attendue	extrude: non-zero distance expected
revolve : axe X, Y ou Z	revolve: axis X, Y or Z
loft : esquisse « {} » introuvable	loft: sketch "{}" not found
config : « {} » introuvable	config: "{}" not found
script ({} commande(s))	script ({} command(s))
Script : {} commande(s) exécutée(s)	Script: {} command(s) executed
Script JSON	JSON script
Liste de commandes {op, …} : {}. Le script est défait en entier à la première erreur ; une seule étape d'annulation	List of commands {op, …}: {}. The whole script is undone at the first error; a single undo step
Exécuter	Run
pont : adresse locale seulement (ws://127.0.0.1)	bridge: local address only (ws://127.0.0.1)
Piloté par le serveur local ({})	Driven by the local server ({})
Pilotage terminé	Remote control ended
La télécommande de l'IA ne répond pas. Elle se lance avec une conversation Claude où ConceptCAD est branché (manuel : Scripts et pilotage par Claude). Ouvrez une conversation, demandez quelque chose sur ConceptCAD, puis recliquez la prise	The AI remote control is not responding. It starts with a Claude conversation where ConceptCAD is connected (manual: Scripts and control by Claude). Open a conversation, ask something about ConceptCAD, then click the plug again
Télécommande de l'IA introuvable ({})	AI remote control not found ({})
Pilotage par l'IA : connecté ({} demande(s)) — cliquer pour couper	AI control: connected ({} request(s)) — click to disconnect
Pilotage par l'IA : connexion	AI control: connecting
Pilotage par l'IA (MCP) : relier ConceptCAD au serveur local	AI control (MCP): connect ConceptCAD to the local server
Pilotage : connecté ({})	Control: connected ({})
Pilotage : connexion	Control: connecting
Pilotage (MCP)	Control (MCP)
Exécuter une liste de commandes JSON sur le document	Run a list of JSON commands on the document
Relier la page au serveur local de pilotage (tools/mcp-conceptcad.cjs, serveur MCP) — 127.0.0.1 seulement	Connect the page to the local control server (tools/mcp-conceptcad.cjs, MCP server) — 127.0.0.1 only
Le long de X	Along X
Le long de Y	Along Y
Le long de Z	Along Z
Choisissez des lignes, ou un cercle ou un arc (son axe)	Choose lines, or a circle or an arc (its axis)
Choisissez deux lignes	Choose two lines
Choisissez deux lignes, ou deux cercles ou arcs	Choose two lines, or two circles or arcs
Choisissez deux cercles ou arcs	Choose two circles or arcs
Choisissez deux traits, pas un point	Choose two lines, not a point
Choisissez deux traits	Choose two lines
La courbure demande au moins une spline	Curvature requires at least one spline
Deux droites : utilisez « Colinéaire »	Two straight lines: use "Collinear"
Choisissez deux éléments	Choose two elements
Choisissez un point, et une ligne ou un arc	Choose a point, and a line or an arc
Choisissez deux points, ou un point et un trait	Choose two points, or a point and a line
Choisissez deux points, deux lignes ou deux cercles, puis la ligne d'axe	Choose two points, two lines or two circles, then the axis line
Contrainte inconnue	Unknown constraint
C'est déjà le même point	It is already the same point
Ces points ne peuvent pas se confondre	These points cannot coincide
Impossible avec les autres cotes et contraintes	Impossible with the other dimensions and constraints
Il manque un élément	An element is missing
Le milieu se prend sur une ligne ou un arc	The midpoint is taken on a line or an arc
Ce point appartient déjà à ce trait	This point already belongs to this line
Les deux traits doivent se toucher : posez d'abord « Coïncident » entre leurs bouts	The two lines must touch: first apply "Coincident" between their ends
C'est déjà le cas : rien à ajouter	Already the case: nothing to add
Une spline se cote par ses points ou ses poignées	A spline is dimensioned by its points or handles
Ce point est un bout de la ligne : pas de distance à coter	This point is an endpoint of the line: no distance to dimension
Même centre : pas de distance à coter	Same center: no distance to dimension
Choisissez deux lignes qui partent du même point	Choose two lines starting from the same point
Ces deux lignes sont alignées	These two lines are aligned
Valeur illisible	Unreadable value
Valeur trop grande pour ces lignes	Value too large for these lines
Congé impossible ici	Fillet impossible here
{} » est vide (aucun trait hors construction)	{}" is empty (no non-construction line)
un cercle ou une spline fermée doit être seul dans « {} »	a circle or a closed spline must be alone in "{}"
le tracé se ramifie en ({}) — il faut une chaîne continue, sans embranchement	the path branches at ({}) — a continuous chain without branching is required
le tracé est en {} morceaux — reliez les bouts (« Coïncident ») ou passez les autres traits en construction	the path is in {} pieces — join the ends ("Coincident") or switch the other lines to construction
le tracé est en plusieurs morceaux ({} trait(s) non relié(s))	the path is in several pieces ({} unconnected line(s))
le centre	the center
un point du tour	a point on the circumference
un bout du diamètre	one end of the diameter
l'autre bout	the other end
le 1er point du tour	the 1st point on the circumference
le 2e point	the 2nd point
le 3e point	the 3rd point
le 1er trait touché	the 1st line touched
le 2e trait touché	the 2nd line touched
un 3e trait, ou le vide pour la taille	a 3rd line, or empty space for the size
le départ	the start
l'arrivée	the end
un point de passage	a point on the arc
le bout d'un trait	the end of a line
le 1er coin	the 1st corner
le coin opposé	the opposite corner
un coin	a corner
un bout d'un côté	one end of a side
l'autre bout de ce côté	the other end of this side
la largeur	the width
Oblong	Slot
le 1er centre	the 1st center
le 2e centre	the 2nd center
un bout	an end
le milieu	the middle
un centre de demi-cercle	an arc center
Polygone	Polygon
Par un sommet	By a vertex
un sommet	a vertex
Par un côté	By a side
le milieu d'un côté	the middle of a side
Points de passage	Fit points
Points de contrôle	Control points
un point de contrôle	a control point
l'endroit du point	the point location
le début du texte	the start of the text
Ces trois points sont alignés	These three points are aligned
Cliquez d'abord deux traits différents	First click two different lines
Un cercle tangent se pose sur des lignes, des cercles ou des arcs	A tangent circle is placed on lines, circles or arcs
Cliquez plus loin des traits pour donner la taille	Click farther from the lines to set the size
Pas de cercle tangent ici : ces traits sont-ils dans un même plan	No tangent circle here: are these lines in the same plane
Cercle trop petit	Circle too small
Arc impossible ici	Arc not possible here
Cliquez d'abord le bout d'un trait : l'arc part dans son prolongement	Click the end of a line first: the arc starts in its continuation
Tout droit : pas d'arc. Cliquez à côté du prolongement	Straight: no arc. Click beside the continuation
Rectangle trop petit	Rectangle too small
Un côté de ce rectangle existe déjà	One side of this rectangle already exists
Oblong impossible dans ce plan : choisissez-en un autre	Slot not possible in this plane: choose another
Largeur nulle	Zero width
Trop large pour cette longueur	Too wide for this length
Oblong impossible ici	Slot not possible here
Polygone trop petit	Polygon too small
Un côté de ce polygone existe déjà	One side of this polygon already exists
Il faut au moins deux points différents	At least two different points are required
Il y a déjà un point ici	There is already a point here
Texte vide	Empty text
Outil inconnu	Unknown tool
Cliquez un trait	Click a line
Morceau trop petit	Piece too small
Distance illisible	Distance unreadable
Le décalage demande des traits dans un même plan	Offset requires lines in the same plane
Décalage trop grand : un arc disparaîtrait	Offset too large: an arc would disappear
Décalage impossible ici : il ne reste pas de coin	Offset not possible here: no corner is left
Décalage trop grand : un côté disparaîtrait	Offset too large: a side would disappear
Décalage impossible ici	Offset not possible here
Copie d'une répétition : faites-le sur l'original, les copies suivent	Copy of a pattern: do it on the original, the copies follow
Cliquez deux points, une ligne ou deux lignes	Click two points, a line or two lines
Cliquez deux points, ou deux lignes	Click two points, or two lines
Ces deux lignes sont dans le prolongement l'une de l'autre : pas d'écart à coter	These two lines are in line with each other: no gap to dimension
Cliquez une autre ligne	Click another line
Impossible : tout est déjà tenu par les autres cotes et relations	Not possible: everything is already held by the other dimensions and constraints
Impossible avec les autres cotes et relations	Not possible with the other dimensions and constraints
valeur impossible avec les autres cotes ({})	value not possible with the other dimensions ({})
Esquisse 3D {}	3D sketch {}
L'axe {} est vu par le bout : tournez la vue	Axis {} is seen end-on: rotate the view
Ce plan est vu par la tranche : tournez la vue ou choisissez un autre plan	This plane is seen edge-on: rotate the view or choose another plane
Égale	Equal
Donnée par les autres cotes et relations	Given by the other dimensions and constraints
Clic : changer la valeur · glisser : la déplacer{}	Click: change the value · drag: move it{}
cote 3D déplacée	3D dimension moved
Cote entre parenthèses : les autres cotes et relations la donnent déjà. Pour la changer, modifiez l'une d'elles. Suppr l'efface	Dimension in parentheses: the other dimensions and constraints already give it. To change it, edit one of them. Del deletes it
Valeur, formule (L/2 + 30) ou « nom = valeur »	Value, formula (L/2 + 30) or “name = value”
Cote refusée. {}	Dimension rejected. {}
cote 3D	3D dimension
Impossible : {} ne va pas avec les autres cotes et relations. Rien n'a changé	Not possible: {} does not fit with the other dimensions and constraints. Nothing changed
Une cote doit être plus grande que zéro	A dimension must be greater than zero
Cote : {}. Le tracé suit	Dimension: {}. The sketch follows
suppression d'une cote 3D	delete a 3D dimension
Cote effacée — Ctrl+Z pour annuler	Dimension deleted — Ctrl+Z to undo
Cliquez un point pour en faire partir une ligne	Click a point to start a line from it
Cote : cliquez deux points, deux lignes, ou une ligne puis un endroit libre à côté	Dimension: click two points, two lines, or a line then a free spot beside it
{} : cliquez la ligne qui sert de modèle, puis celle qui doit suivre	{}: click the reference line, then the one that must follow
Cliquez une ligne, ailleurs qu'à son bout	Click a line, not at its end
{} : cliquez la ligne qui doit suivre	{}: click the line that must follow
relation 3D	3D constraint
{} : c'est tenu. Cliquez deux autres lignes, ou Échap	{}: it is held. Click two other lines, or Esc
Cliquez un point ou une ligne	Click a point or a line
Cliquez à côté pour poser sa longueur, ou une autre ligne pour l'écart ou l'angle	Click beside it to place its length, or another line for the gap or angle
Cliquez le second point	Click the second point
Lignes bleues : encore libres ({} mouvement{}). Les blanches sont tenues	Blue lines: still free ({} movement{}). White ones are held
Tout est tenu par les cotes et relations	Everything is held by the dimensions and constraints
Cote choisie	Selected dimension
Distance entre deux points	Distance between two points
Écart entre deux lignes	Gap between two lines
Changer	Change
Effacer la cote	Delete dimension
Le long de l'axe {}	Along axis {}
à une autre ligne	to another line
Un point tenu	A fixed point
Un bout tenu	A fixed end
au milieu	at the midpoint
d'une autre ligne	of another line
une autre ligne	another line
Tenue par	Held by
Libérer : {}	Release: {}
relation 3D libérée	3D constraint released
esquisse 3D · {}	3D sketch · {}
esquisse 3D · {} ligne{}	3D sketch · {} line{}
Passez d'abord en « Modéliser » pour tracer	Switch to “Model” first to draw
Terminez d'abord la fonction en cours	Finish the current feature first
esquisse 3D	3D sketch
Esquisse 3D : cliquez l'origine pour commencer, ou choisissez un outil	3D sketch: click the origin to start, or choose a tool
Esquisse 3D : cliquez l'origine pour commencer. La vue tourne comme d'habitude	3D sketch: click the origin to start. The view rotates as usual
{} » : cliquez un point pour en faire partir une ligne, ou une ligne pour la modifier	{}”: click a point to start a line from it, or a line to edit it
Esquisse 3D vide : rien n'est gardé	Empty 3D sketch: nothing is kept
{} » : {} ligne{}. « Bâti en profilés » pose un profilé sur chacune	{}”: {} line{}. “Profile frame” places a profile on each
{} » s'en sert comme chemin et ne pourra plus se faire	{}” uses it as a path and can no longer be done
suppression de {}	delete {}
Nouveau nom	New name
Longueur ou angle illisible	Length or angle unreadable
ligne 3D	3D line
Longueur nulle : pas de ligne	Zero length: no line
Cette ligne existe déjà : le tracé repart de son autre bout	This line already exists: the sketch resumes from its other end
{} mm. Cliquez le point suivant, ou tapez une longueur. Clic droit ou Échap : fin de cette suite de lignes	{} mm. Click the next point, or type a length. Right-click or Esc: end of this line chain
Charnière posée. Tracez le contour de la porte à partir de ce point, ou arrêtez-vous là : la porte remplira l'ouverture	Hinge placed. Sketch the door outline from this point, or stop here: the door will fill the opening
Plan « {} » pour les points suivants	Plane “{}” for the next points
Cliquez d'abord le point de départ	Click the start point first
Ligne de {} mm : sa longueur se change dans le panneau, Suppr l'efface, D pose une cote. Recliquez dessus pour en faire partir une autre	Line of {} mm: change its length in the panel, Del deletes it, D places a dimension. Click it again to start another from it
Départ posé. Choisissez un plan sur le petit repère, puis cliquez le point suivant ; ou tapez une longueur, Tab, un angle, Entrée. X, Y, Z : le long d'un axe	Start placed. Choose a plane on the small gizmo, then click the next point; or type a length, Tab, an angle, Enter. X, Y, Z: along an axis
déplacement d'un point 3D	move a 3D point
Déplacement dans le plan « {} »	Move in plane “{}”
de la face	of the face
Ce point est sur l'origine : il ne bouge pas	This point is on the origin: it does not move
Ce point est tenu par les cotes et relations : changez une cote, ou libérez la ligne dans le panneau	This point is held by the dimensions and constraints: change a dimension, or release the line in the panel
Cliquez un autre point de départ, ou « Terminer » (Échap)	Click another start point, or “Finish” (Esc)
suppression d'une ligne 3D	delete a 3D line
Ligne effacée — Ctrl+Z pour annuler	Line deleted — Ctrl+Z to undo
sur la ligne	on the line
aligné	aligned
Plan « Face » pour les points suivants	Plane “Front” for the next points
Plan « Face »	Plane “Front”
Plan de symétrie « Face »	Mirror plane “Front”
Plan « {} »	Plane “{}”
Longueur en mm, puis Entrée	Length in mm, then Enter
Angle dans le plan choisi, en degrés	Angle in the chosen plane, in degrees
Fermer l'esquisse 3D (Échap)	Close the 3D sketch (Esc)
Plan des points suivants (aussi sur le petit repère)	Plane of the next points (also on the small gizmo)
Le long de l'axe {} (touche {})	Along axis {} (key {})
Trait de construction : repère de tracé, sans profilé	Construction line: sketch guide, no profile
Charnière d'une porte : une droite entre le montant fixe et celui de la porte	Door hinge: a straight line between the fixed post and the door post
Cote : deux points, une ligne ou deux lignes (touche D)	Dimension: two points, a line or two lines (key D)
Parallèle : la seconde ligne suit la première	Parallel: the second line follows the first
Perpendiculaire : la seconde ligne suit la première	Perpendicular: the second line follows the first
Même longueur : la seconde ligne suit la première	Equal length: the second line follows the first
Charnière : tracez une droite le long du montant fixe, du côté de la porte. Sa distance exacte n'a pas d'importance : le bâti la calcule d'après la charnière	Hinge: sketch a straight line along the fixed post, on the door side. Its exact distance does not matter: the frame calculates it from the hinge
Bâti en profilés	Profile frame
{} ligne{} · {} m{}	{} line{} · {} m{}
{} charnière{}	{} hinge{}
{} de construction	{} construction
Départ : l'origine ou un point déjà tracé. Puis un clic, ou une longueur, Tab, un angle, Entrée	Start: the origin or a point already drawn. Then a click, or a length, Tab, an angle, Enter
Un point se glisse dans le plan choisi. Un clic sur une ligne la choisit. D : poser une cote	A point can be dragged in the chosen plane. Clicking a line selects it. D: place a dimension
Ligne choisie	Selected line
longueur d'une ligne 3D	length of a 3D line
Longueur refusée : {}	Length rejected: {}
Ligne : {} mm	Line: {} mm
trait de construction	construction line
Charnière de porte	Door hinge
droite charnière	hinge line
Effacer la ligne	Delete line
tirez depuis ce point, ou choisissez une direction et une longueur en bas	drag from this point, or choose a direction and a length below
Fin » termine cette suite de lignes	End” finishes this line chain
ou donnez une longueur en bas	or give a length below
Puis touchez le point suivant, ou donnez une direction et une longueur en bas	Then tap the next point, or give a direction and a length below
l'efface	deletes it
La flèche du haut annule	The arrow at the top undoes
Cote » pose une cote	Dim” places a dimension
ou retouchez le bouton	or tap the button again
Toucher une ligne la choisit	Tapping a line selects it
Touchez	Tap
Long	Len
Poser	Place
Dans le sens de {}	In the direction of {}
Dans le sens opposé à {}	In the direction opposite to {}
Plan des points suivants	Plane of the next points
Trait de construction : sans profilé	Construction line: no profile
Charn	Hinge
Charnière d'une porte : une droite entre les deux montants	Door hinge: a straight line between the two posts
Deux points, une ligne ou deux lignes	Two points, a line or two lines
Même longueur	Equal length
Fin de cette suite de lignes	End of this line chain
Effacer la ligne ou la cote choisie	Delete the selected line or dimension
Donnez une longueur, ou touchez le point suivant dans la vue	Give a length, or tap the next point in the view
Cadrer	Fit
Ligne ou cote choisie	Selected line or dimension
Choisir des points et des traits, les glisser (Échap)	Select points and lines, drag them (Esc)
Lignes à la suite, dans l'espace	Connected lines, in space
Rectangle dans le plan choisi	Rectangle in the chosen plane
Oblong dans le plan choisi	Slot in the chosen plane
Polygone régulier	Regular polygon
Arc de cercle	Arc
Courbe libre dans l'espace : points de passage ou de contrôle	Free-form curve in space: through or control points
Texte posé sur le plan choisi	Text placed on the chosen plane
Projeter	Project
Reprendre une arête de la pièce, ou un trait ou un point d'une autre esquisse, là où il est	Reuse an edge of the part, or a line or point of another sketch, where it is
Coupe d'une face ou de la pièce par le plan choisi	Section of a face or of the part by the chosen plane
Cote : un trait, deux points, un point et une ligne, deux lignes (touche D)	Dimension: a line, two points, a point and a line, two lines (key D)
Ajuster	Trim
Enlever le morceau cliqué, jusqu'aux traits qui le coupent	Remove the clicked piece, up to the lines that cut it
Copie parallèle de traits dans un même plan	Parallel copy of lines in the same plane
Recopier des formes : en ligne, en grille, autour d'un axe ou de l'autre côté d'un plan (touche M)	Copy shapes: linear, grid, around an axis or across a plane (key M)
Chanfrein entre deux lignes	Chamfer between two lines
Arc tangent entre deux lignes	Tangent arc between two lines
Deux points, ou un point sur un trait	Two points, or a point on a line
Suivant X	Along X
Ligne, ou axe d'un cercle, le long de X	Line, or circle axis, along X
Suivant Y	Along Y
Ligne, ou axe d'un cercle, le long de Y	Line, or circle axis, along Y
Suivant Z	Along Z
Ligne, ou axe d'un cercle, le long de Z	Line, or circle axis, along Z
Deux lignes parallèles	Two parallel lines
Perpend	Perp
Deux lignes perpendiculaires	Two perpendicular lines
Deux lignes dans le prolongement l'une de l'autre	Two lines in line with each other
Même longueur, ou même rayon	Equal length, or equal radius
Deux éléments, puis la ligne d'axe	Two elements, then the axis line
Bloque des points ou des traits	Fixes points or lines
Deux traits qui se suivent sans cassure, ou une ligne et un cercle	Two lines that follow each other without a break, or a line and a circle
Courbure	Curvature
Spline qui continue un trait avec la même courbure (G2)	Spline that continues a line with the same curvature (G2)
Deux cercles ou arcs sur le même axe	Two circles or arcs on the same axis
Point au milieu d'une ligne ou d'un arc	Point at the middle of a line or an arc
Trait de construction	Construction line
Cliquez une arête, ou un trait ou un point d'une autre esquisse	Click an edge, or a line or point of another sketch
Rien à reprendre ici : ni pièce, ni autre esquisse affichée	Nothing to reuse here: no part, no other sketch shown
Repris : {}. Il est fixe. « Projeter » de nouveau pour un autre, ou Échap	Reused: {}. It is fixed. “Project” again for another, or Esc
Déjà dans l'esquisse	Already in the sketch
arêtes mises à jour	edges updated
{} arête{} reprise{} recalée{} sur la pièce ou sur son esquisse	{} edge{} reused{} realigned{} on the part or on its sketch
La pièce a changé, mais les cotes empêchent de recaler les arêtes reprises	The part changed, but the dimensions prevent realigning the reused edges
Le plan de coupe passe par ce point. Cliquez maintenant {}	The section plane passes through this point. Now click {}
une face	a face
Cliquez {} ; ou d'abord un point du tracé, par où passera le plan	Click {}; or first a point of the sketch, through which the plane will pass
Cette pièce n'a pas de forme exacte : pas d'intersection	This part has no exact shape: no intersection
Le plan « {} » ne coupe pas {} ici. Cliquez un point du tracé pour le déplacer, ou choisissez un autre plan	Plane “{}” does not cut {} here. Click a point of the sketch to move it, or choose another plane
cette face	this face
{} trait{} d'intersection posé{}, fixe{}	{} intersection line{} placed{}, fixed{}
Cette intersection est déjà dans l'esquisse	This intersection is already in the sketch
Cliquez une face : elle donne le plan	Click a face: it gives the plane
à enlever	to remove
sur le trait	on the line
le point suivant{}	the next point{}
Clic droit ou Entrée : fin ; clic sur le 1er point : courbe fermée. Le plan peut changer d'un point à l'autre	Right-click or Enter: end; click the 1st point: closed curve. The plane can change from one point to the next
Cliquez des points ou des traits, puis une contrainte. Les arêtes et les autres esquisses se choisissent aussi. Glissez un point ou un trait pour le déplacer	Click points or lines, then a constraint. Edges and other sketches can be selected too. Drag a point or a line to move it
Ligne : cliquez le départ, puis les points suivants. Clic droit : fin	Line: click the start, then the next points. Right-click: end
Cote : cliquez un trait puis à côté, deux points, deux lignes, ou un point et une ligne	Dimension: click a line then beside it, two points, two lines, or a point and a line
Ajuster : cliquez le morceau à enlever	Trim: click the piece to remove
Décalage : cliquez le côté et la distance, ou tapez-la puis Entrée	Offset: click the side and the distance, or type it then Enter
Décalage : cliquez un trait ; ceux qui le suivent viennent avec lui	Offset: click a line; those that follow it come with it
Congé : cliquez un coin, ou deux lignes	Fillet: click a corner, or two lines
Chanfrein : cliquez un coin, ou deux lignes	Chamfer: click a corner, or two lines
Projeter : cliquez une arête, ou un trait ou un point d'une autre esquisse	Project: click an edge, or a line or point of another sketch
Intersection : cliquez {} ; un point du tracé déplace le plan de coupe	Intersect: click {}; a point of the sketch moves the section plane
choisissez {}, puis la ligne d'axe	choose {}, then the axis line
le second élément	the second element
deux points, deux lignes ou deux cercles	two points, two lines or two circles
cliquez la ligne d'axe	click the axis line
les points ou les traits à bloquer	the points or lines to fix
une ligne, un cercle ou un arc	a line, a circle or an arc
cliquez le second élément	click the second element
cliquez deux éléments ; {}	click two elements; {}
le premier sert de modèle	the first is the reference
contrainte 3D	3D constraint
{} : c'est tenu	{}: it is held
Impossible ici	Not possible here
Repris comme repère, en construction : {}. Ajoutez un autre élément, puis une contrainte ou une cote ; Suppr l'efface	Reused as a reference, in construction: {}. Add another element, then a constraint or a dimension; Del deletes it
Cliquez le morceau à enlever	Click the piece to remove
{} Cliquez un autre morceau, ou Échap	{} Click another piece, or Esc
Trait effacé : rien ne le coupait	Line deleted: nothing cut it
Ajusté	Trimmed
Cliquez un coin où deux lignes se rejoignent	Click a corner where two lines meet
Cliquez la seconde ligne	Click the second line
congé 3D	3D fillet
chanfrein 3D	3D chamfer
{} posé	{} placed
Congé R {}	Fillet R {}
Chanfrein {} mm	Chamfer {} mm
Point illisible	Point unreadable
Cliquez un autre endroit	Click somewhere else
Cliquez un second point, ou une ligne	Click a second point, or a line
Cliquez à côté pour son {}, ou un autre élément pour la distance	Click beside it for its {}, or another element for the distance
diamètre	diameter
Cliquez à côté pour sa longueur, ou un autre élément	Click beside it for its length, or another element
Ce plan est vu par la tranche : tournez la vue	This plane is seen edge-on: rotate the view
décalage 3D	3D offset
Décalage de {} mm	Offset of {} mm
Cliquez une face de la pièce	Click a face of the part
Le plan est celui de cette face. {}	The plane is that of this face. {}
suppression 3D	3D delete
Effacé — Ctrl+Z pour annuler	Deleted — Ctrl+Z to undo
Copie d'une répétition : elle suit l'original. Double-clic pour la régler, Suppr pour enlever cet exemplaire	Copy of a pattern: it follows the original. Double-click to adjust it, Del to remove this instance
Finir	Finish
Terminer la courbe	Finish the curve
Refermer la courbe sur son premier point	Close the curve on its first point
Sur face	On face
Prendre le plan d'une face de la pièce	Take the plane of a face of the part
Fin du tracé, ou rien de choisi	End of sketch, or nothing selected
Effacer ce qui est choisi	Delete the selection
Sur une face	On a face
Point suivant le long de l'axe {} (touche {})	Next point along axis {} (key {})
Terminer la courbe (Entrée ou clic droit)	Finish the curve (Enter or right-click)
Cliquez une face de la pièce : elle donne le plan des points suivants	Click a face of the part: it gives the plane of the next points
Il faut au moins trois points pour fermer la courbe	At least three points are needed to close the curve
Donnez une valeur, ou touchez le point suivant dans la vue	Give a value, or tap the next point in the view
Largeur	Width
Une face	One face
Toute la pièce	Whole part
Point sur une ligne	Point on a line
Même rayon	Equal radius
Point sur un cercle	Point on a circle
Point sur une spline	Point on a spline
En bleu : encore libre ({} mouvement{}). En blanc : tenu	Blue: still free ({} movement{}). White: held
Tout est tenu par les cotes et contraintes	Everything is held by the dimensions and constraints
Distance d'un point à une ligne	Distance from a point to a line
Distance le long de X	Distance along X
Distance le long de Y	Distance along Y
Distance le long de Z	Distance along Z
Mesurée	Measured
Directe	Direct
de Y	of Y
de Z	of Z
sens d'une cote 3D	direction of a 3D dimension
Les deux points sont à la même hauteur dans cette direction : rien à coter	Both points are at the same height in this direction: nothing to dimension
Répétition : cliquez les formes, réglez dans la petite barre, puis Entrée. Une copie suit toujours son original	Pattern: click the shapes, adjust in the small bar, then Enter. A copy always follows its original
Mettre à jour les arêtes reprises	Update reused edges
Arêtes reprises mises à jour	Reused edges updated
Rien à mettre à jour	Nothing to update
Poignée de tangence	Tangent handle
{} éléments choisis	{} elements selected
Enlever cet exemplaire	Remove this instance
Valeur refusée : {}	Value rejected: {}
Retirer la poignée de tangence	Remove the tangent handle
Ajouter une poignée de tangence	Add a tangent handle
poignée de spline	spline handle
Glissez le bout de la poignée pour orienter la courbe ; elle se cote et reçoit des contraintes	Drag the end of the handle to orient the curve; it can be dimensioned and constrained
Diamètre (mm)	Diameter (mm)
rayon 3D	3D radius
Longueur {} mm · {}	Length {} mm · {}
points de contrôle	control points
{} points de passage	{} through points
Rouvrir la courbe	Reopen the curve
Fermer la courbe	Close the curve
spline fermée	closed spline
Choisissez un de ses points pour lui donner une poignée de tangence	Select one of its points to give it a tangent handle
texte 3D	3D text
Hauteur (mm)	Height (mm)
Plan perpendiculaire à {}	Plane perpendicular to {}
contrainte 3D libérée	3D constraint released
Effacer	Delete
arête de {}	edge of {}
sommet de {}	vertex of {}
centre d'une arête ronde	center of a round edge
milieu d'une arête	midpoint of an edge
trait de {}	line of {}
point de {}	point of {}
point repris	reused point
arête projetée	projected edge
Cliquez un point par où passe le plan de symétrie	Click a point the mirror plane passes through
Cliquez un point de l'axe : bout, centre d'un cercle, point de la pièce	Click a point on the axis: end, circle center, point of the part
Cliquez la ligne qui sert d'axe	Click the line that serves as the axis
Cliquez une ligne : elle donne la direction	Click a line: it gives the direction
Cliquez une ligne : elle donne la 2ᵉ direction	Click a line: it gives the 2nd direction
Cliquez une face de la pièce : elle donne le plan de symétrie	Click a face of the part: it gives the mirror plane
tout ce qui se touche est pris d'un coup)	everything that touches is taken at once)
{} : cliquez une forme pour l'ajouter ou la retirer{} — {}	{}: click a shape to add or remove it{} — {}
une copie pour l'enlever ou la remettre	a copy to remove or restore it
Entrée ou ✓ pour valider	Enter or ✓ to confirm
réglage d'une répétition 3D	3D pattern setting
Réglage impossible avec les autres cotes et contraintes	Setting not possible with the other dimensions and constraints
C'est une copie de cette répétition : elle ne peut pas la guider	This is a copy of this pattern: it cannot guide it
C'est la dernière copie : effacez plutôt la répétition	This is the last copy: delete the pattern instead
répétition 3D	3D pattern
Répétition impossible ici	Pattern not possible here
{} » : {} copie{} qui sui{} l'original. Cliquez une copie pour répéter tout ce motif ; double-clic dessus (Sélection) pour le régler	{}”: {} copy{} that follow{} the original. Click a copy to repeat this whole pattern; double-click it (Select) to adjust it
Cliquez une face	Click a face
remettre cette copie	restore this copy
enlever cette copie	remove this copy
cliquez dans la vue	click in the view
Copies réparties autour d'un axe	Copies spread around an axis
Image de l'autre côté d'un plan	Mirror image across a plane
Direction : axe {}	Direction: axis {}
Direction prise sur une ligne	Direction taken from a line
Axe parallèle à {}	Axis parallel to {}
Une ligne sert d'axe	A line serves as the axis
Point par où passe l'axe (l'origine au départ)	Point the axis passes through (the origin by default)
Plan de symétrie « {} »	Mirror plane “{}”
Plan pris sur une face de la pièce	Plane taken from a face of the part
Passe par	Passes through
Point par où passe le plan (l'origine au départ)	Point the plane passes through (the origin by default)
copies détachées	detached copies
Recommencer le choix, puis quitter (Échap)	Start the selection over, then quit (Esc)
Copie	Copy
Elle suit l'original. Suppr enlève cet exemplaire ; double-clic dessus : régler	It follows the original. Del removes this instance; double-click it to adjust
Régler	Adjust
répétition supprimée	pattern deleted
{} » ne peut pas suivre : ses cotes ou ses contraintes l'en empêchent	{}” cannot follow: its dimensions or constraints prevent it
Copie d'une répétition : ajustez l'original, ou double-clic sur la copie puis « Détacher »	Copy of a pattern: trim the original, or double-click the copy then “Detach”
Projection : elle suit son arête source, elle ne s'ajuste pas (elle sert de limite aux autres)	Projection: it follows its source edge, it is not trimmed (it serves as a limit for the others)
Entité de construction : repère de positionnement, rien à ajuster	Construction entity: positioning guide, nothing to trim
Ligne invalide	Invalid line
Ligne dégénérée	Degenerate line
Ligne retirée	Line removed
Ligne ajustée	Line trimmed
Tronçon retiré	Segment removed
Cercle invalide	Invalid circle
Il faut au moins 2 intersections pour ajuster un cercle	At least 2 intersections are needed to trim a circle
Arc restant trop petit	Remaining arc too small
Cercle ajusté en arc ✂ (cotes Ø conservées)	Circle trimmed to an arc ✂ (Ø dimensions kept)
Arc invalide	Invalid arc
Arc scindé	Arc split
Arc ajusté	Arc trimmed
Ajuster : lignes, arcs, cercles et splines uniquement	Trim: lines, arcs, circles and splines only
Placement annulé	Placement canceled
Action annulée	Action canceled
Copie d'une répétition : elle suit l'original — double-clic pour la régler, Suppr pour enlever cet exemplaire	Copy of a pattern: it follows the original — double-click to adjust it, Del to remove this instance
Entité fixée 🔒 — retirez « Fixe » pour la déplacer	Entity fixed 🔒 — remove “Fixed” to move it
Entièrement contraint (blanc) : rien ne bouge. Retirez une contrainte ou une cote pour le déplacer	Fully constrained (white): nothing moves. Remove a constraint or a dimension to move it
Cote créée — double-clic sur la valeur pour l'éditer	Dimension created — double-click the value to edit it
Centre « {} » projeté : point de construction fixe, qui suit le repère	Center “{}” projected: fixed construction point, which follows the origin
Projeter : noyau OCCT requis et solide visible	Project: OCCT kernel required and solid visible
Aucune arête ni face 3D à cet endroit	No 3D edge or face at this spot
Face déjà projetée : toutes ses arêtes sont là	Face already projected: all its edges are there
Face : aucune arête projetable	Face: no projectable edge
de « {} » (suit ce composant)	of “{}” (follows this component)
Face{} projetée en construction : {} arête{}	Face{} projected as construction: {} edge{}
{} déjà là)	{} already there)
Arête courbe trop courte pour être projetée	Curved edge too short to be projected
Cercle{} projeté en construction (centre fixe)	Circle{} projected as construction (fixed center)
Arc{} projeté en construction (fixe)	Arc{} projected as construction (fixed)
Courbe{} projetée en construction : spline aux points fixés (non suivie au rejeu)	Curve{} projected as construction: spline through fixed points (not followed on replay)
Arête{} projetée en construction (fixe)	Edge{} projected as construction (fixed)
1er point armé — déplacez puis 2e clic (ou tapez une longueur + Entrée)	1st point armed — move, then 2nd click (or type a length + Enter)
Centre de perçage posé — cotez-le, puis fonction 3D « Perçage »	Hole center placed — dimension it, then 3D “Hole” feature
Arc : cliquez le point de départ	Arc: click the start point
Arc : départ trop près du centre	Arc: start too close to the center
Arc : cliquez le point final	Arc: click the end point
Arc créé — cliquez le centre du suivant (Échap = fin)	Arc created — click the center of the next one (Esc = end)
Coïncident : cliquez une extrémité existante (carrés)	Coincident: click an existing endpoint (squares)
Coïncident : cliquez la 2ᵉ extrémité à fusionner	Coincident: click the 2nd endpoint to merge
Points fusionnés	Points merged
{} : cliquez une ligne droite	{}: click a straight line
Congé ⦾ : 1ʳᵉ arête ✓ — cliquez la 2ᵉ (coin commun)	Fillet ⦾: 1st edge ✓ — click the 2nd (shared corner)
Chanfrein ◣ : 1ʳᵉ arête ✓ — cliquez la 2ᵉ (coin commun)	Chamfer ◣: 1st edge ✓ — click the 2nd (shared corner)
Même ligne — cliquez une autre ligne	Same line — click another line
lié au 1er (une seule cote pilote tous les coins de la passe ; Échap = nouvelle passe)	linked to the 1st (a single dimension drives all the corners of the pass; Esc = new pass)
Ajuster : cliquez un tronçon de ligne, d'arc, de cercle ou de spline près d'une intersection	Trim: click a segment of a line, arc, circle or spline near an intersection
Centre « {} » — clic pour le projeter (point fixe qui suit le repère)	Center “{}” — click to project it (fixed point that follows the origin)
Face{} ({} arête{}) — clic pour projeter tout son contour en construction (appui long : choisir)	Face{} ({} edge{}) — click to project its whole outline as construction (long press: select)
de « {} »	of “{}”
{} de « {} » (suit cette esquisse) — clic pour projeter en construction	{} of “{}” (follows this sketch) — click to project as construction
{} — clic pour projeter en construction	{} — click to project as construction
Survolez une arête 3D (même hors plan) ou le tracé bleu d'une autre esquisse visible — il s'illumine en orange	Hover over a 3D edge (even out of plane) or the blue outline of another visible sketch — it lights up orange
Point fixé 🔒 — retirez « Fixe » pour le déplacer	Point fixed 🔒 — remove “Fixed” to move it
Ø = {} — 2e clic pour valider	Ø = {} — 2nd click to confirm
Entité déplacée	Entity moved
{} entité(s) sélectionnée(s) — Ctrl/Cmd+clic pour ajouter	{} entity(ies) selected — Ctrl/Cmd+click to add
Point de départ annulé — recliquez pour recommencer	Start point canceled — click again to start over
Point de départ armé — déplacez puis 2e clic	Start point armed — move, then 2nd click
Ligne créée — la suivante part de son extrémité (clic = ligne suivante · Échap / clic droit = fin)	Line created — the next one starts from its endpoint (click = next line · Esc / right-click = end)
Contour refermé — cliquez un nouveau point de départ (Échap = fin)	Outline closed — click a new start point (Esc = end)
Rectangle{} : 1er point armé — déplacez puis 2e clic	Rectangle{}: 1st point armed — move, then 2nd click
depuis le centre)	from the center)
Rectangle créé, cotes posées — {} du suivant (Échap = fin)	Rectangle created, dimensions placed — {} of the next (Esc = end)
Cercle : centre armé — déplacez puis 2e clic pour valider le Ø	Circle: center armed — move, then 2nd click to confirm the Ø
Cercle créé{} — cliquez le centre du suivant (Échap = fin)	Circle created{} — click the center of the next one (Esc = end)
cote posée	dimension placed
Sélection (➤)	Select (➤)
F2 : sélectionnez une ou plusieurs lignes (H si plutôt horizontale, V si plutôt verticale)	F2: select one or more lines (H if mostly horizontal, V if mostly vertical)
{} contrainte(s) H/V posée(s) (F2)	{} H/V constraint(s) placed (F2)
F2 : déjà horizontale(s) / verticale(s)	F2: already horizontal / vertical
Points fusionnés ⌖ (F1)	Points merged ⌖ (F1)
F1 : point + ligne / cercle, ou 2 points	F1: point + line / circle, or 2 points
Point posé sur {} (F1)	Point placed on {} (F1)
la ligne	the line
le cercle	the circle
Coïncident (F1) : cliquez 2 extrémités à fusionner — ou sélectionnez 2 points / point + ligne puis F1	Coincident (F1): click 2 endpoints to merge — or select 2 points / point + line then F1
Distance points	Distance between points
Distance point	Point distance
Distance centres	Distance between centers
Géométrie	Geometry
Décaler	Offset
référence)	reference)
Modifier la valeur	Edit value
Rendre PILOTANTE	Make DRIVING
Rendre RÉFÉRENCE (mesure seulement)	Make REFERENCE (measure only)
Replacer le texte	Reposition text
Géométrie normale (X)	Normal geometry (X)
Poignée de tangence (direction + tension)	Tangent handle (direction + tension)
Poignée retirée : la courbe redevient libre en ce point	Handle removed: the curve is free again at this point
Poignée posée : glissez son bout (losange violet) pour orienter la tangente et régler la tension — cotable comme une ligne	Handle placed: drag its end (purple diamond) to orient the tangent and adjust the tension — can be dimensioned like a line
Coïncident (point sur la spline)	Coincident (point on the spline)
Masquer le peigne de courbure	Hide the curvature comb
Peigne de courbure	Curvature comb
Courbure continue (G2)	Continuous curvature (G2)
Retirer l'axe de rotation	Remove the rotation axis
Axe de rotation	Rotation axis
Centre à l'origine	Center at origin
Centre fixé à l'origine	Center fixed at the origin
Origine 0,0 — point fixe permanent)	Origin 0,0 — permanent fixed point)
Fixer à l'origine	Fix at origin
Point fixé à l'origine	Point fixed at the origin
Angle trop proche de 0°/180° — non cotable	Angle too close to 0°/180° — cannot be dimensioned
Cote angle ∠{}° posée	Angle dimension ∠{}° placed
Milieux égaux (2 lignes)	Equal midpoints (2 lines)
Congé (arc tangent + R)	Fillet (tangent arc + R)
Chanfrein (coupe + cote)	Chamfer (cut + dimension)
Décaler ({} mm, auto)	Offset ({} mm, auto)
{} — cote modifiable (double-clic)	{} — editable dimension (double-click)
Congé sur tous les coins (une seule cote R)	Fillet on all corners (a single R dimension)
Distance point–ligne	Point–line distance
Coïncident (point sur la droite)	Coincident (point on the line)
Milieu (point au centre)	Midpoint (point at the center)
Coïncident (point sur {})	Coincident (point on {})
l'arc	the arc
Coïncident centre–point	Coincident center–point
Centre et point coïncidents	Center and point coincident
Symétrie (2 + axe)	Mirror (2 + axis)
Coaxial (concentriques)	Coaxial (concentric)
Projeter arête 3D (violet) → clic simple sur violet	Project 3D edge (purple) → single click on purple
sélectionnez 1–2 entités : ligne, point, cercle, arc, ou 3D violet)	select 1–2 entities: line, point, circle, arc, or 3D purple)
Congé (F) : cliquez 2 lignes en coin → arc tangent + cote R (double-clic pour modifier)	Fillet (F): click 2 lines at a corner → tangent arc + R dimension (double-click to edit)
Chanfrein (H) : cliquez 2 lignes en coin → coupe + cote (double-clic pour modifier)	Chamfer (H): click 2 lines at a corner → cut + dimension (double-click to edit)
Décalage (O) : cliquez un trait (ou sa chaîne tangente), aperçu à 3 mm du côté proposé — tapez la distance, ⇄ Inverser, Des deux côtés, puis Entrée · la copie n'est jamais en construction	Offset (O): click a line (or its tangent chain), preview at 3 mm on the suggested side — type the distance, ⇄ Flip, Both sides, then Enter · the copy is never construction
Répétition (M) : cliquez les formes à répéter — linéaire dans une ou deux directions, circulaire ou symétrie ; les copies suivent l'original, et un motif se répète à son tour · double-clic sur une copie pour la régler	Pattern (M): click the shapes to repeat — linear in one or two directions, circular or mirror; copies follow the original, and a pattern can itself be repeated · double-click a copy to adjust it
Spline (S) : cliquez les points de passage — double-clic / Entrée / clic droit = fin, clic sur le 1er point = fermée · clic droit sur un point : poignée de tangence	Spline (S): click the through points — double-click / Enter / right-click = end, click the 1st point = closed · right-click a point: tangent handle
Spline par points de contrôle (Maj+S) : cliquez les pôles — la courbe part du 1er, finit au dernier et suit le polygone · double-clic / Entrée / clic droit = fin, clic sur le 1er pôle = fermée	Control point spline (Shift+S): click the poles — the curve starts at the 1st, ends at the last and follows the polygon · double-click / Enter / right-click = end, click the 1st pole = closed
Texte : cliquez où commence la ligne, réglez texte, police (toutes celles de l'ordinateur), hauteur, angle dans le bandeau · double-clic sur un texte pour le modifier · extrudez-le comme tout profil	Text: click where the line starts, set text, font (any installed on the computer), height, angle in the banner · double-click a text to edit it · extrude it like any profile
Polygone régulier (G) : réglez le nombre de côtés et le Ø intérieur (tangent aux côtés), cliquez le centre, puis cliquez pour orienter — Ø vide : à la souris	Regular polygon (G): set the number of sides and the inner Ø (tangent to the sides), click the center, then click to orient — empty Ø: with the mouse
sa source ne coupe plus le plan	its source no longer cuts the plane
sa section n'a plus la même forme	its section no longer has the same shape
maillage (figé)	mesh (frozen)
corps entier	whole body
tous les corps	all bodies
Intersection ⨯ : la sélection ne coupe pas le plan d'esquisse	Intersect ⨯: the selection does not cut the sketch plane
Intersection ⨯ : aucune courbe exploitable	Intersect ⨯: no usable curve
Intersection ⨯ : {} courbe{} créée{}	Intersect ⨯: {} curve{} created{}
géométrie normale)	normal geometry)
en construction	in construction
section du MAILLAGE (sans noyau exact : approchée, ne suit pas le modèle)	MESH section (without exact kernel: approximate, does not follow the model)
elles suivent le modèle au rejeu	they follow the model on replay
Intersection : aucun corps ne coupe ce plan{}	Intersect: no body cuts this plane{}
sans noyau exact : section du maillage affiché)	without exact kernel: section of the displayed mesh)
Intersection : survolez une courbe de section (bleu clair) — clic : la face · Maj+clic : le corps entier · Ctrl+clic : plusieurs faces{}	Intersect: hover a section curve (light blue) — click: the face · Shift+click: the whole body · Ctrl+click: several faces{}
{} retenue{}, Entrée valide)	{} selected{}, Enter confirms)
Corps entier{} — clic pour créer ses courbes d'intersection avec le plan	Whole body{} — click to create its intersection curves with the plane
maillage, sans noyau)	mesh, no kernel)
Face{} — clic : intersection de {} · Ctrl+clic : ajouter/retirer · Maj : corps entier	Face{} — click: intersection of {} · Ctrl+click: add/remove · Shift: whole body
la sélection + cette face	the selection + this face
Intersection : aucune courbe de section ici — survolez le trait bleu clair d'une face qui coupe le plan	Intersect: no section curve here — hover the light blue line of a face that cuts the plane
Intersection : {} face{} retenue{} — Entrée (ou clic simple) pour créer, Échap annule	Intersect: {} face{} selected{} — Enter (or single click) to create, Esc cancels
Intersection : aucune face retenue (Ctrl+clic sur les courbes de section)	Intersect: no face selected (Ctrl+click on the section curves)
Intersection : corps introuvable dans la vue	Intersect: body not found in the view
Intersection : ce corps ne coupe pas le plan d'esquisse	Intersect: this body does not cut the sketch plane
Créer l'intersection des {} face{} retenue{} (Entrée)	Create the intersection of the {} face{}{} selected (Enter)
Corps entier sous le curseur	Whole body under the cursor
Tous les corps coupés par le plan	All bodies cut by the plane
{} Créer en géométrie normale (profil)	{} Create as normal geometry (profile)
Intersection ⨯ : courbes créées en {}	Intersect ⨯: curves created as {}
géométrie normale (profil)	normal geometry (profile)
Vider la sélection	Clear selection
Intersection (I) : courbes du plan d'esquisse avec des faces (clic, Ctrl+clic = plusieurs) ou un corps entier (Maj+clic, ou corps dans l'arbre) — suivent le modèle	Intersect (I): curves of the sketch plane with faces (click, Ctrl+click = several) or a whole body (Shift+click, or body in the tree) — they follow the model
Extrusion : tirez la flèche ou tapez la distance, puis OK (Échap = annuler)	Extrusion: drag the arrow or type the distance, then OK (Esc = cancel)
modification de « {} »	edit “{}”
Extrusion validée	Extrusion confirmed
Extrusion annulée	Extrusion canceled
Modifications annulées	Changes canceled
Aperçu : la pièce montrée EST le résultat. Tirez la flèche ou tapez la distance	Preview: the part shown IS the result. Drag the arrow or type the distance
Extruder une autre esquisse	Extrude another sketch
Ajoute de la matière (bossage)	Adds material (boss)
Poche	Pocket
Retire de la matière	Removes material
Solide séparé	Separate solid
Un côté	One side
Depuis le plan de l'esquisse, d'un seul côté	From the sketch plane, on one side only
Symétrique	Symmetric
De part et d'autre du plan (la distance est la course totale)	On both sides of the plane (the distance is the total stroke)
inverser « {} »	flip “{}”
Étendue	Extent
Une distance donnée	A given distance
Jusqu'à la face	Up to face
S'arrête sur une face du corps cible{}	Stops on a face of the target body{}
ou sur une face plane, une arête, un sommet d'une autre pièce de l'assemblage	or on a planar face, an edge, a vertex of another part of the assembly
À travers tout	Through all
Traverse tout le solide	Goes through the whole solid
Jusqu'à la face : aucune fonction ANTÉRIEURE — créez d'abord un volume	Up to face: no PRIOR feature — create a volume first
étendue de « {} »	extent of “{}”
Jusqu'à : cliquez une face dans la vue{} (autant de fois que voulu)	Up to: click a face in the view{} (as many times as you like)
ou une face plane, une arête, un sommet d'une autre pièce	or a planar face, an edge, a vertex of another part
{} introuvable — {} gardés	{} not found — {} kept
face choisie — {}	face selected — {}
cliquez une cible dans la vue	click a target in the view
Un clic sur une autre {}	A click on another {}
face, ou sur une face, une arête, un sommet d'une autre pièce, la remplace	face, or on a face, an edge, a vertex of another part, replaces it
face la remplace	face replaces it
la fonction va plus loin que la cible ; − : elle s'arrête avant (par exemple +1 ou -1)	the feature goes beyond the target; − : it stops before (for example +1 or -1)
Décalage refusé : la fonction repartirait de l'autre côté de l'esquisse	Offset rejected: the feature would restart on the other side of the sketch
décalage de « {} »	offset of “{}”
mm (+ plus loin, − avant)	mm (+ further, − before)
distance de « {} »	distance of “{}”
course totale)	total stroke)
Dépouille (°)	Draft (°)
Angle signé / plan d'esquisse. 0 = parois droites	Signed angle / sketch plane. 0 = straight walls
dépouille de « {} »	draft of “{}”
Retirer cette extrusion	Remove this extrusion
Revenir aux valeurs d'avant	Revert to previous values
Zone trop fine pour être choisie	Region too thin to be selected
Extrusion : il faut au moins une zone — choisissez-en une autre avant de retirer celle-ci	Extrusion: at least one region is required — select another before removing this one
zones de « {} »	regions of “{}”
Extrusion : {} zone{} sur {}. Cliquez une zone pour l'ajouter ou la retirer	Extrusion: {} region{} of {}. Click a region to add or remove it
aucune zone fermée dans l'esquisse	no closed region in the sketch
{} zone{} sur {}	{} region{} of {}
{} zone{} perdue{}	{} region{} lost{}
Cliquez une zone bleue dans la vue pour l'ajouter ou la retirer de cette extrusion	Click a blue region in the view to add or remove it from this extrusion
Revenir au choix automatique : toute la matière de l'esquisse (trous compris)	Back to automatic selection: all the material of the sketch (holes included)
Créez d'abord une esquisse	Create a sketch first
Nouvelle extrusion — Esquisse : {}	New extrusion — Sketch: {}
Plot — ajoute de la matière (bossage)	Boss — adds material
Poche — retire de la matière	Pocket — removes material
Nouveau corps — solide séparé	New body — separate solid
Le signe de la distance découle de ce choix : le champ reste toujours positif	The sign of the distance follows from this choice: the field always stays positive
Profondeur de la poche	Pocket depth
Hauteur du plot	Boss height
Étendue « Jusqu'à la face » / « À travers tout » : réglable dans les propriétés de la fonction	“Up to face” / “Through all” extent: adjustable in the feature properties
Créer	Create
autre pièce	another part
cible supprimée	target deleted
Jusqu'à la face : cliquez sur une face d'un corps{}	Up to face: click a face of a body{}
Jusqu'à la face : aucune fonction ANTÉRIEURE — créez d'abord un volume avant cette extrusion	Up to face: no PRIOR feature — create a volume before this extrusion first
le décalage ({} mm) ferait repartir de l'autre côté de l'esquisse	the offset ({} mm) would restart on the other side of the sketch
cible non utilisable (parallèle au sens d'extrusion, ou dans le plan de l'esquisse)	target not usable (parallel to the extrusion direction, or in the sketch plane)
Jusqu'à : {} — choisissez-en une autre	Up to: {} — choose another
cible de « {} »	target of “{}”
Jusqu'à {} : {} mm ({}). Cliquez une autre cible pour changer	Up to {}: {} mm ({}). Click another target to change
la face	the face
{} validée	{} confirmed
Création annulée	Creation canceled
Retirer cette fonction	Remove this feature
Révolution : tournez la poignée ou tapez l'angle, puis OK (Échap = annuler)	Revolve: rotate the handle or type the angle, then OK (Esc = cancel)
Aperçu : la pièce montrée EST le résultat. Tournez la poignée ou tapez l'angle	Preview: the part shown IS the result. Rotate the handle or type the angle
Faire tourner une autre esquisse	Revolve another sketch
Ajoute de la matière	Adds material
axe X	X axis
axe Y	Y axis
axe Z	Z axis
axe de « {} »	axis of “{}”
Tour complet	Full turn
angle de « {} »	angle of “{}”
axe « {} » — rayon {} à {} mm	axis “{}” — radius {} at {} mm
Profondeur alésage	Bore depth
Profondeur	Depth
l'élément choisi	the selected element
{} » n'est pas validée	{}” is not confirmed
Validez-la ou annulez ses modifications avant de passer à {}	Confirm it or cancel its changes before going to {}
Rester	Stay
Annuler les modifications	Cancel changes
Valider et continuer	Confirm and continue
arc du chemin impossible	path arc not possible
trait du chemin impossible	path line not possible
deux traits ne se touchent pas	two lines do not touch
Balayage (découpe)	Sweep (cut)
le long de {}	along {}
esquisse du chemin introuvable	path sketch not found
le chemin est vide (aucune ligne, arc ni spline hors construction dans « {} »)	the path is empty (no line, arc or spline outside construction in “{}”)
un cercle ne sert de chemin que seul dans son esquisse	a circle serves as a path only alone in its sketch
chemin : cercle dégénéré	path: degenerate circle
chemin : lignes, arcs ou splines dégénérés	path: degenerate lines, arcs or splines
le chemin se ramifie en ({} ; {}) — il faut UNE chaîne continue, sans embranchement	the path branches at ({} ; {}) — it must be ONE continuous chain, without branches
le chemin est en {} morceaux — reliez les bouts (coïncidence) ou passez les autres traits en construction	the path is in {} pieces — connect the ends (coincident) or turn the other lines into construction
le chemin est en plusieurs morceaux ({} trait(s) non relié(s))	the path is in several pieces ({} unconnected line(s))
esquisse du profil introuvable	profile sketch not found
aucun chemin choisi	no path selected
le chemin doit être dans une AUTRE esquisse que le profil	the path must be in a DIFFERENT sketch than the profile
profil non fermé (bouts ouverts en rouge dans l'esquisse)	profile not closed (open ends in red in the sketch)
le chemin part DANS le plan du profil — dessinez le profil sur un plan qui coupe le chemin (plan de construction « normal à un axe » au bout du chemin, par exemple)	the path starts IN the profile plane — draw the profile on a plane that cuts the path (a construction plane “normal to an axis” at the end of the path, for example)
le départ du chemin est à {} mm du plan du profil : le solide part du profil, décalé d'autant	the path start is {} mm from the profile plane: the solid starts from the profile, offset by that much
le profil est loin du chemin ({} mm)	the profile is far from the path ({} mm)
le chemin coupe le profil très en biais ({}° de la normale) : section écrasée	the path cuts the profile at a steep angle ({}° from the normal): flattened section
chemin impossible	path not possible
chemin circulaire impossible	circular path not possible
balayage impossible (rayon du chemin plus petit que le profil ?)	sweep not possible (path radius smaller than the profile?)
balayage : le solide ne se ferme pas	sweep: the solid does not close
cercle du profil impossible	profile circle not possible
solide douteux : le profil se recoupe le long du chemin (virage trop serré ?)	dubious solid: the profile intersects itself along the path (turn too tight?)
chemin trop court	path too short
{} : aperçu maillage sans les trous du profil	{}: mesh preview without the profile holes
balayage vide	empty sweep
Balayage : il faut deux esquisses — le PROFIL (fermé, à plat) et le CHEMIN (lignes, arcs et splines bout à bout), dans une autre esquisse, à plat ou 3D	Sweep: two sketches are needed — the PROFILE (closed, flat) and the PATH (lines, arcs and splines end to end), in another sketch, flat or 3D
Balayage : vérifiez le profil et le chemin, puis OK (Échap = annuler)	Sweep: check the profile and the path, then OK (Esc = cancel)
chemin {}, longueur {} mm{}	path {}, length {} mm{}
{} de {} trait(s)	{} of {} line(s)
fermé	closed
Plot — ajoute de la matière	Boss — adds material
Profil (fermé)	Profile (closed)
Chemin	Path
Balayage créé : {}	Sweep created: {}
Aperçu : la pièce montrée EST le résultat. Changez le profil, le chemin ou l'opération au besoin	Preview: the part shown IS the result. Change the profile, the path or the operation as needed
chemin de « {} »	path of “{}”
clic pour la retirer	click to remove it
clic pour la prendre	click to take it
Guides : cliquez les courbes à suivre ({} prise{}) — Échap pour finir	Rails: click the curves to follow ({} taken{}) — Esc to finish
Guides : aucune courbe ouverte dans les esquisses affichées	Rails: no open curve in the displayed sketches
Cliquer les courbes à suivre, une par une, dans la vue 3D	Click the curves to follow, one by one, in the 3D view
Choix des guides terminé	Rail selection finished
esquisse d'une guide introuvable	rail sketch not found
une courbe guide n'existe plus dans « {} »	a rail curve no longer exists in “{}”
la guide « {} » est fermée — il faut une courbe ouverte	rail “{}” is closed — an open curve is required
la guide « {} » est vide (aucune ligne, arc ni spline hors construction)	rail “{}” is empty (no line, arc or spline outside construction)
{} » n'est pas plane : avec des guides, toutes les sections doivent l'être	{}” is not planar: with rails, all sections must be
la surface droite ne suit pas de guides — choisissez « Lisse »	the ruled surface does not follow rails — choose “Smooth”
une section ne peut pas servir aussi de guide	a section cannot also serve as a rail
la même guide est choisie deux fois	the same rail is selected twice
la guide {} ne touche pas la section « {} » (écart {})	rail {} does not touch section “{}” (gap {})
la guide {} ne passe pas par les sections dans leur ordre	rail {} does not pass through the sections in their order
la guide {} a un angle vif entre les sections — arrondissez-le (congé ou spline)	rail {} has a sharp angle between sections — round it (fillet or spline)
la guide {} revient en arrière entre « {} » et « {} »	rail {} doubles back between “{}” and “{}”
les guides {} et {} touchent « {} » au même point	rails {} and {} touch “{}” at the same point
les guides se croisent entre « {} » et « {} »	the rails cross between “{}” and “{}”
section intermédiaire impossible	intermediate section not possible
section intermédiaire ouverte	intermediate section open
Lissage {}· {} sections{}	Loft {}· {} sections{}
guidé	guided
la section « {} » n'est pas fermée	section “{}” is not closed
esquisse d'une section introuvable	section sketch not found
la section « {} » a plusieurs contours — un seul contour fermé par section	section “{}” has several outlines — a single closed outline per section
il faut au moins deux sections (deux esquisses)	at least two sections (two sketches) are required
la même esquisse sert deux fois de section	the same sketch is used twice as a section
{} » n'est pas plane : elle ne peut pas être la première ou la dernière section	{}” is not planar: it cannot be the first or the last section
{} » et « {} » sont dans le même plan	{}” and “{}” are in the same plane
la peau s'écarte des guides de {} par endroits	the skin deviates from the rails by {} in places
cercle de section impossible	section circle not possible
lissage impossible entre ces sections	loft not possible between these sections
lissage vide	empty loft
lissage sans volume	loft without volume
solide douteux : la surface se recoupe entre deux sections (sections trop différentes ou trop proches ?)	dubious solid: the surface intersects itself between two sections (sections too different or too close?)
Lissage : il faut au moins deux esquisses fermées (les SECTIONS), sur des plans différents — par exemple des plans de construction décalés	Loft: at least two closed sketches (the SECTIONS) are required, on different planes — for example offset construction planes
Lissage : choisissez les sections dans l'ordre, puis Créer	Loft: select the sections in order, then Create
Passer cette section avant la précédente	Move this section before the previous one
Retirer cette section	Remove this section
ajouter une section	add a section
{} courbes	{} curves
Retirer cette guide	Remove this rail
ajouter toutes les courbes d'une esquisse	add all the curves of a sketch
Aucune courbe ouverte : dessinez-la dans une autre esquisse, en touchant chaque section	No open curve: draw it in another sketch, touching each section
Lisse (suit les guides)	Smooth (follows the rails)
Lisse	Smooth
Surface continue qui passe par toutes les sections	Continuous surface through all the sections
Droit	Ruled
Faces droites d'une section à la suivante	Straight faces from one section to the next
{} courbe{} guide{}	{} guide curve{}{}
Sections (dans l'ordre)	Sections (in order)
Courbes guides (facultatif)	Rail curves (optional)
Lissage créé : {}	Loft created: {}
Lissage : il faut au moins deux sections	Loft: at least two sections are required
sections de « {} »	sections of “{}”
guides de « {} »	rails of “{}”
surface de « {} »	surface of “{}”
Maillage{} · {} points	Mesh{} · {} points
la face {} est couchée dans le plan de symétrie	face {} lies flat in the mirror plane
la face {} a moins de trois points	face {} has fewer than three points
la face {} cite un point qui n'existe pas	face {} cites a point that does not exist
la face {} cite deux fois le même point	face {} cites the same point twice
deux faces tournent en sens contraires le long de l'arête {} – {}	two faces turn in opposite directions along edge {} – {}
cage ouverte : l'arête entre les points {} et {} n'a qu'une face	open cage: the edge between points {} and {} has only one face
plus de deux faces sur l'arête {} – {}	more than two faces on edge {} – {}
la cage est vide	the cage is empty
cage trop fine pour ce niveau de lissage (plus de {} carreaux)	cage too fine for this smoothing level (more than {} patches)
carreaux : faces à quatre côtés attendues	patches: four-sided faces expected
il faut au moins quatre points	at least four points are required
un point n'a pas ses trois coordonnées	a point does not have its three coordinates
la cage n'a aucune face	the cage has no face
épaisseur négative	negative thickness
la cage est plate : elle n'enferme aucun volume	the cage is flat: it encloses no volume
carreau de la peau impossible	skin patch not possible
la peau ne se referme pas	the skin does not close
épaisseur trop forte	thickness too large
creusage impossible	hollowing not possible
forme laissée pleine : {}	shape left solid: {}
maillage sans volume	mesh without volume
solide douteux : la peau se recoupe (points de la cage trop rapprochés ou croisés ?)	dubious solid: the skin intersects itself (cage points too close together or crossed?)
boîte : trois tailles positives attendues	box: three positive sizes expected
La cage décrit toute la forme	The cage describes the whole shape
Gauche / droite	Left / right
Moitié + reflet par le plan XZ (Y = 0)	Half + reflection across the XZ plane (Y = 0)
Avant / arrière	Front / back
Moitié + reflet par le plan YZ (X = 0)	Half + reflection across the YZ plane (X = 0)
Haut / bas	Top / bottom
Moitié + reflet par le plan XY (Z = 0)	Half + reflection across the XY plane (Z = 0)
Brut	Raw
La peau suit la cage telle quelle	The skin follows the cage as is
Doux	Soft
Un affinage (d'office)	One refinement (default)
Deux affinages	Two refinements
Très fin	Very fine
Trois affinages — plus lent	Three refinements — slower
Attirée	Attracted
La peau est attirée par les points, sans les toucher (comme dans Fusion 360)	The skin is attracted by the points, without touching them (as in Fusion 360)
Passe par les points	Through the points
La peau touche chaque point de la cage	The skin touches each point of the cage
Maillage : réglez la boîte de départ, puis Créer. Les points se déplacent ensuite dans la vue	Mesh: set the starting box, then Create. The points can then be moved in the view
Maillage (forme libre)	Mesh (free-form)
Boîte de départ (X × Y × Z)	Starting box (X × Y × Z)
Cases de la cage (X, Y, Z)	Cage cells (X, Y, Z)
Peau	Skin
Épaisseur de coque (0 = forme pleine)	Shell thickness (0 = solid shape)
{} points, {} carreaux	{} points, {} patches
Maillage créé : {} — cliquez un point de la cage et faites-le glisser	Mesh created: {} — click a cage point and drag it
la cage n'a pas de ligne de points sur le plan {} : une face le traverse	the cage has no row of points on plane {}: a face crosses it
toute la cage est de l'autre côté du plan {}	the whole cage is on the other side of plane {}
Symétrie : {}	Mirror: {}
symétrie de « {} »	mirror of “{}”
Symétrie posée : vous réglez une moitié, l'autre suit	Mirror applied: you adjust one half, the other follows
Symétrie retirée : les deux côtés se règlent séparément	Mirror removed: the two sides are adjusted separately
lissage de « {} »	loft of “{}”
peau de « {} »	skin of “{}”
épaisseur de « {} »	thickness of “{}”
point {} de « {} »	point {} of “{}”
et point {})	and point {})
Adoucir l'arête entre ces deux points	Soften the edge between these two points
Marquer un pli vif entre ces deux points	Mark a sharp crease between these two points
Ces deux points ne sont pas reliés par une arête de la cage	These two points are not joined by an edge of the cage
pli de « {} »	crease of “{}”
Cliquez un point de la cage dans la vue pour le déplacer (glisser, ou X Y Z ici). Maj + clic : un second point, pour marquer un pli	Click a cage point in the view to move it (drag, or X Y Z here). Shift + click: a second point, to mark a crease
Affiner la cage (4 × plus de points)	Refine the cage (4 × more points)
cage de « {} »	cage of “{}”
{} points{}, {} carreaux	{} points{}, {} patches
moitié + reflet)	half + reflection)
Point {} : X {} Y {} Z {}	Point {}: X {} Y {} Z {}
axe : ligne introuvable dans cette esquisse	axis: line not found in this sketch
axe : extrémités manquantes	axis: missing endpoints
axe : ligne dégénérée	axis: degenerate line
axe : direction dégénérée	axis: degenerate direction
ligne de construction	construction line
axe {} : il ne passe pas par le plan de l'esquisse	axis {}: it does not pass through the sketch plane
axe système {}	system axis {}
aucun axe défini	no axis defined
Révolution (découpe)	Revolve (cut)
le profil est de part et d'autre de son axe — une révolution à 360° s'auto-intersecte. Décalez le profil d'un seul côté, ou changez d'axe	the profile is on both sides of its axis — a 360° revolve self-intersects. Offset the profile to one side, or change the axis
le profil est sur son axe (aire nulle) — rien à révolutionner	the profile is on its axis (zero area) — nothing to revolve
révolution impossible (profil auto-intersecté ?)	revolve not possible (self-intersecting profile?)
contour de révolution vide	empty revolve outline
Révolution 360° — Esquisse : {}	360° revolve — Sketch: {}
Axe de révolution	Revolve axis
axe système X	system axis X
axe système Y	system axis Y
axe système Z	system axis Z
axe « {} » — profil d'un seul côté, rayon {} à {} mm	axis “{}” — profile on one side only, radius {} at {} mm
Révolution : {}	Revolve: {}
Révolution créée : {}	Revolve created: {}
Révolution : esquisse changée ({})	Revolve: sketch changed ({})
Esquisse de révolution	Revolve sketch
Fermée, bouts ronds	Closed, round ends
Fermée, bouts droits	Closed, square ends
Débouchante d'un côté	Open on one side
Toute la longueur	Full length
Ø {} hors d'ISO 773 (6 à 130) : cotes à vérifier	Ø {} outside ISO 773 (6 to 130): check the dimensions
Plan de la clavette {}	Key plane {}
Esquisse {} (corps de clavette)	Sketch {} (key body)
rainure plus large que le cylindre	keyway wider than the cylinder
rainure plus profonde que le rayon	keyway deeper than the radius
moyeu trop mince : la rainure le traverse	hub too thin: the keyway goes through it
clavette plus longue que le cylindre	key longer than the cylinder
la rainure dépasse du cylindre	the keyway extends beyond the cylinder
clavette plus large que la rainure	key wider than the keyway
clavette plus longue que la rainure	key longer than the keyway
Rainure de clavette {} × {} ({} Ø{})	Keyway {} × {} ({} Ø{})
alésage	bore
Plan de clavette {}	Key plane {}
plan tangent impossible	tangent plane not possible
Esquisse {} (clavette)	Sketch {} (key)
cotes de rainure impossibles	keyway dimensions not possible
Clavette : {} reconnu, cotes ISO 773 appliquées. Réglez au besoin, puis OK (Échap = annuler)	Key: {} recognized, ISO 773 dimensions applied. Adjust as needed, then OK (Esc = cancel)
Clavette : le noyau exact doit être chargé	Key: the exact kernel must be loaded
Clavette : cliquez un ARBRE (face extérieure) ou un ALÉSAGE (face intérieure) — Échap pour annuler	Key: click a SHAFT (outer face) or a BORE (inner face) — Esc to cancel
Reprendre la largeur de la rainure	Reuse the keyway width
Reprendre la hauteur ISO 773	Reuse the ISO 773 height
Reprendre la longueur de la série ISO	Reuse the ISO series length
Reprendre la longueur de la rainure	Reuse the keyway length
Plan de la clavette introuvable	Key plane not found
ISO 773 : clavette {} × {}, rainure {}	ISO 773: key {} × {}, keyway {}
cotes modifiées	dimensions changed
Reprendre la largeur ISO 773	Reuse the ISO 773 width
Profondeur (mm)	Depth (mm)
Reprendre la profondeur ISO 773	Reuse the ISO 773 depth
Reprendre la longueur de la série ISO, adaptée au cylindre	Reuse the ISO series length, adapted to the cylinder
Bout ouvert	Open end
Déboucher de l'autre côté du cylindre	Break through on the other side of the cylinder
Crée la clavette comme un corps séparé de la pièce, posée au fond de la rainure	Creates the key as a separate body from the part, placed at the bottom of the keyway
Clavette (corps séparé)	Key (separate body)
Une cote saisie ne suit plus le Ø ; ↺ ou un champ vidé la rend automatique	A typed dimension no longer follows the Ø; ↺ or an emptied field makes it automatic again
Rainure de cette clavette introuvable	Keyway of this key not found
Régler la rainure	Adjust the keyway
Forme, largeur, profondeur et position de la rainure	Shape, width, depth and position of the keyway
arête de denture impossible	tooth edge not possible
contour de denture non fermé	tooth outline not closed
hélice de la denture impossible	tooth helix not possible
balayage de la denture hélicoïdale impossible	helical tooth sweep not possible
denture hélicoïdale : le solide ne se ferme pas	helical teeth: the solid does not close
base de couronne impossible	ring gear base not possible
extrusion de la couronne impossible	ring gear extrusion not possible
couronne non fermée ({} arêtes libres)	ring gear not closed ({} free edges)
coque de couronne introuvable	ring gear shell not found
face de crémaillère impossible	rack face not possible
extrusion de la crémaillère impossible	rack extrusion not possible
coupe des bouts de la crémaillère impossible	rack end cut not possible
face de denture impossible	tooth face not possible
extrusion de la denture impossible	tooth extrusion not possible
Couronne à denture intérieure	Internal ring gear
Engrenage	Gear
Dents	Teeth
Inclinaison	Helix angle
Hauteur totale	Total height
Module normal	Normal module
Hélice	Helix
Module apparent	Transverse module
Déport x	Profile shift x
Ø primitif	Pitch Ø
Ø de tête	Tip Ø
Ø de pied	Root Ø
Ø de base	Base Ø
Ø extérieur	Outside Ø
Pour changer cette roue : en assemblage, clic droit sur la pièce → « Modifier la pièce normalisée… »	To change this gear: in an assembly, right-click the part → “Edit standard part…”
toute la face)	whole face)
face de l'axe non définie	axis face not defined
face cylindrique Ø{} introuvable	cylindrical face Ø{} not found
hélice impossible	helix not possible
bouchon de filet impossible	thread cap not possible
filet non fermé ({} arêtes libres)	thread not closed ({} free edges)
coque de filet introuvable	thread shell not found
taille de filet inconnue ({})	unknown thread size ({})
profil de filet impossible sur Ø{}	thread profile not possible on Ø{}
Ø de l'axe {} éloigné du Ø nominal {} du {}	Axis Ø {} far from nominal Ø {} of {}
filet modélisé ignoré : longueur filetée trop courte	modeled thread ignored: threaded length too short
filet modélisé impossible (axe lisse) : {}	modeled thread not possible (smooth shaft): {}
filet {}cosmétique seulement (profil non modélisé)	Thread {}cosmetic only (profile not modeled)
aucun bout libre : le filet part du bout de la face et s'y arrête net	no free end: the thread starts at the end of the face and stops abruptly there
{} : aucun axe à fileter — ignoré	{}: no shaft to thread — ignored
noyau exact requis	exact kernel required
face introuvable	face not found
choisissez une face CYLINDRIQUE (l'axe à fileter)	choose a CYLINDRICAL face (the shaft to thread)
c'est un trou : son taraudage se règle dans la fonction Perçage	this is a hole: its tapping is set in the Hole feature
Filetage : le noyau exact n'est pas prêt	Thread: the exact kernel is not ready
Filetage : cliquez la face cylindrique de l'axe à fileter — Échap pour annuler	Thread: click the cylindrical face of the shaft to thread — Esc to cancel
Filetage : aucune face sous le curseur	Thread: no face under the cursor
filetage : face	thread: face
Filetage : nouvelle face retenue	Thread: new face selected
Filetage {} : réglez la taille, la longueur et le type de filet.{}	Thread {}: set the size, the length and the thread type.{}
Ø de l'axe éloigné des tailles normalisées)	shaft Ø far from the standard sizes)
Au Ø de l'axe	At the shaft Ø
Métrique ISO	ISO Metric
ANSI UNC (gros)	ANSI UNC (coarse)
ANSI UNF (fin)	ANSI UNF (fine)
Gaz G — cylindrique (ISO 228)	Pipe G — parallel (ISO 228)
Sens du filet	Thread direction
À droite	Right-hand
À gauche (LH)	Left-hand (LH)
Longueur filetée	Threaded length
Toute la face	Whole face
Longueur filetée effective : {} mm	Effective threaded length: {} mm
Bout libre (auto)	Free end (auto)
Autre bout	Other end
Cosmétique (spirale dessinée, axe lisse)	Cosmetic (drawn spiral, smooth shaft)
Modélisé — profil ISO dans le corps	Modeled — ISO profile in the body
Jeu (Ø mm, impression 3D)	Clearance (Ø mm, 3D printing)
{} : Ø majeur {} (crête) / Ø mineur {} (racine), pas {} mm. Noyau exact requis	{}: major Ø {} (crest) / minor Ø {} (root), pitch {} mm. Exact kernel required
ASME B1.1 (profil 60°)	ASME B1.1 (60° profile)
Filet gaz (55°) : cosmétique seulement	Pipe thread (55°): cosmetic only
Changer la face	Change the face
Arbre (gorge dans l'arbre)	Shaft (groove in the shaft)
Alésage (gorge dans l'alésage)	Bore (groove in the bore)
Joint quadrilobe	Quad-ring seal
Joint racleur	Wiper seal
Joint torique	O-ring
Logement de racleur	Wiper housing
Gorge de {}	Groove of {}
cylindre introuvable	cylinder not found
un racleur se loge dans un ALÉSAGE (la tige y coulisse) : cliquez l'alésage du palier ou du nez de vérin	a wiper sits in a BORE (the rod slides in it): click the bore of the bearing or cylinder nose
alésage trop petit : tige de 4 mm au moins	bore too small: rod of at least 4 mm
tige Ø {} plus grande que l'alésage Ø {}	rod Ø {} larger than bore Ø {}
alésage Ø {} ≥ Ø {} de la lèvre de retenue : le racleur n'est pas tenu	bore Ø {} ≥ Ø {} of the retaining lip: the wiper is not held
alésage Ø {} bien plus grand que la tige Ø {}	bore Ø {} much larger than rod Ø {}
logement plus long que l'alésage (longueur {})	housing longer than the bore (length {})
paroi trop mince : la gorge traverse	wall too thin: the groove goes through
la gorge dépasse du cylindre (longueur {})	the groove extends beyond the cylinder (length {})
arbre trop petit pour cette section	shaft too small for this section
joint trop petit : son Ø extérieur {} ne touche pas le fond Ø {}	seal too small: its outside Ø {} does not touch the bottom Ø {}
joint trop grand : d1 {} > Ø du fond {}	seal too large: d1 {} > bottom Ø {}
{} de {} % : au-delà de l'usage ({})	{} of {} %: beyond normal use ({})
étirement	stretch
cette face n'a pas de bord circulaire : choisissez une arête (⌖) ou saisissez un Ø d'appui	this face has no circular edge: choose an edge (⌖) or enter a seating Ø
face plane introuvable	planar face not found
arête choisie introuvable (la pièce a changé) : Ø automatique	selected edge not found (the part changed): automatic Ø
l'arête choisie n'est pas parallèle à la face	the selected edge is not parallel to the face
Ø d'appui manquant	Seating Ø missing
aucun joint normalisé proche : Ø moyen {} pour {} visé	no standard seal nearby: mean Ø {} for {} targeted
joint trop grand pour la paroi intérieure Ø {}	seal too large for the inner wall Ø {}
joint trop petit : son Ø ext. {} ne touche pas la paroi Ø {}	seal too small: its outside Ø {} does not touch the wall Ø {}
écart de {} % avec la paroi d'appui : au-delà de l'usage (1 à 3 %)	{} % gap with the seating wall: beyond normal use (1 to 3 %)
Ø d'appui trop petit pour cette section	seating Ø too small for this section
la gorge sort de la face (Ø {} à {}) : choisissez un autre joint ou un autre Ø	the groove leaves the face (Ø {} to {}): choose another seal or another Ø
Joint torique : cliquez une ARÊTE CIRCULAIRE — son Ø devient le Ø d'appui du joint, son centre celui de la gorge (Échap = annuler)	O-ring: click a CIRCULAR EDGE — its Ø becomes the seating Ø of the seal, its center that of the groove (Esc = cancel)
Joint torique : {}	O-ring: {}
aucune arête circulaire sous le curseur	no circular edge under the cursor
arête retenue, Ø {}	edge selected, Ø {}
joint torique : arête d'appui	O-ring: seating edge
Logement de racleur {} (alésage Ø{})	Wiper housing {} (bore Ø{})
alésage Ø	bore Ø
AS568 (quadrilobe)	AS568 (quad-ring)
AS568-{} · Ø int. {} · section {} · Ø ext. {} · origine au centre, plan médian XY	AS568-{} · inner Ø {} · section {} · outer Ø {} · origin at center, mid-plane XY
Caoutchouc NBR	NBR rubber
joint torique	O-ring
Repère de joint torique {}	O-ring marker {}
repère impossible	marker not possible
gorge de joint torique	O-ring groove
cotes de gorge impossibles	groove dimensions not possible
Joint torique : {} reconnu, gorge ISO 3601 et joint posés. Réglez au besoin, puis OK (Échap = annuler)	O-ring: {} recognized, ISO 3601 groove and seal placed. Adjust as needed, then OK (Esc = cancel)
face plane	planar face
Joint torique : face illisible (noyau exact requis)	O-ring: face unreadable (exact kernel required)
Joint torique : cliquez un arbre, un alésage ou une face plane ronde	O-ring: click a shaft, a bore or a round planar face
Joint torique : aucune face sous le curseur	O-ring: no face under the cursor
Joint torique : le noyau exact doit être chargé	O-ring: the exact kernel must be loaded
Joint torique : cliquez un ARBRE, un ALÉSAGE ou une FACE PLANE ronde (bride, couvercle) — Échap pour annuler	O-ring: click a SHAFT, a BORE or a round PLANAR FACE (flange, cover) — Esc to cancel
Repère du joint introuvable	Seal marker not found
Type de joint	Seal type
Racleur de tige (ISO 6195 type A)	Rod wiper (ISO 6195 type A)
Alésage Ø	Bore Ø
{} — joint {} ({}) · gorge {} × {}	{} — seal {} ({}) · groove {} × {}
Joint dans la gorge	Seal in the groove
Centré (même jeu des deux côtés)	Centered (same clearance on both sides)
Contre une paroi (côté pression)	Against a wall (pressure side)
Pression	Pressure
Intérieure (joint contre la paroi extérieure)	Internal (seal against the outer wall)
Extérieure (joint contre la paroi intérieure)	External (seal against the inner wall)
Choisir une arête circulaire : son Ø devient le Ø d'appui, son centre celui de la gorge	Select a circular edge: its Ø becomes the seating Ø, its center that of the groove
Ø automatique (d'après la face)	Automatic Ø (from the face)
Ø d'appui du joint (mm)	Seal seating Ø (mm)
Ø du joint visé (mm)	Targeted seal Ø (mm)
Ø pris sur l'arête {} : il la suit si la pièce change	Ø taken from edge {}: it follows it if the part changes
Ø saisi	Entered Ø
Vide = automatique. Saisissez un Ø ou ⌖ pour le prendre sur une arête : la paroi {} de la gorge s'y pose, le joint est choisi pour s'y appuyer	Empty = automatic. Enter a Ø or ⌖ to take it from an edge: the {} wall of the groove sits on it, the seal is chosen to rest on it
intérieure	inner
extérieure	outer
Vide = automatique. Saisissez un Ø ou ⌖ pour le prendre sur une arête : le joint normalisé le plus proche (Ø moyen) est choisi, la gorge se centre sur lui	Empty = automatic. Enter a Ø or ⌖ to take it from an edge: the closest standard seal (mean Ø) is chosen, the groove is centered on it
Usage	Use
Statique	Static
Dynamique (piston, tige qui coulisse)	Dynamic (piston, sliding rod)
Joint d1 × d2	Seal d1 × d2
Largeur de gorge (mm)	Groove width (mm)
Reprendre la largeur ISO 3601-2	Reuse the ISO 3601-2 width
Reprendre la profondeur ISO 3601-2	Reuse the ISO 3601-2 depth
Au milieu du cylindre	At the middle of the cylinder
Position depuis le bout (mm)	Position from the end (mm)
Pose le joint torique comme un corps séparé de la pièce, dans la gorge	Places the O-ring as a separate body from the part, in the groove
Joint (corps séparé)	Seal (separate body)
Gorge et joint suivent le Ø de la pièce. Une cote saisie ne suit plus la norme ; ↺ ou un champ vidé la rend automatique	Groove and seal follow the part Ø. A typed dimension no longer follows the standard; ↺ or an emptied field makes it automatic again
Gorge de ce joint introuvable	Groove of this seal not found
{} — racleur de tige ISO 6195 type A (tige × Ø logement × largeur, mm)	{} — rod wiper ISO 6195 type A (rod × housing Ø × width, mm)
{} — {} (Ø int. × section, mm)	{} — {} (inner Ø × section, mm)
Régler la gorge	Adjust the groove
Section, joint, cotes et position de la gorge	Section, seal, dimensions and position of the groove
Alésage Ø {} — racleur tige Ø {} · logement Ø {} × {}, lèvre de retenue Ø {} sur {} (ISO 6195 type A)	Bore Ø {} — rod wiper Ø {} · housing Ø {} × {}, retaining lip Ø {} on {} (ISO 6195 type A)
Tige d	Rod d
Entrée de la tige	Rod entry
Au début de l'alésage	At the start of the bore
À la fin de l'alésage	At the end of the bore
Largeur de gorge L1 (mm)	Groove width L1 (mm)
Reprendre la cote ISO 6195	Reuse the ISO 6195 dimension
Profondeur S (mm)	Depth S (mm)
Pose le racleur comme un corps séparé, dans son logement	Places the wiper as a separate body, in its housing
joint racleur	wiper seal
Racleur (corps séparé)	Wiper (separate body)
Le logement est creusé à l'entrée de l'alésage : la lèvre de retenue (Ø D2) tient le racleur, sa lèvre dépasse de la face et serre la tige. Forme du racleur indicative (chaque fabricant a la sienne), cotes du logement selon la norme	The housing is cut at the entrance of the bore: the retaining lip (Ø D2) holds the wiper, its lip protrudes from the face and grips the rod. Wiper shape is indicative (each manufacturer has its own), housing dimensions per the standard
Joint racleur {}	Wiper seal {}
Tige Ø {} · logement Ø {} × {} · lèvre de retenue Ø {} · longueur posée ≤ {} · origine sur l'axe au dos du talon, lèvre vers +Z	Rod Ø {} · housing Ø {} × {} · retaining lip Ø {} · installed length ≤ {} · origin on the axis at the back of the heel, lip toward +Z
Polyuréthane	Polyurethane
face illisible (noyau exact requis)	face unreadable (exact kernel required)
cliquez une face CYLINDRIQUE	click a CYLINDRICAL face
face illisible	face unreadable
point cliqué sur l'axe	point clicked on the axis
cliquez la face EXTÉRIEURE du cylindre (l'intérieur d'un alésage n'est pas pris en charge)	click the OUTER face of the cylinder (the inside of a bore is not supported)
Plan tangent {}	Tangent plane {}
Perçage : {}	Hole: {}
Esquisse {} (cylindre)	Sketch {} (cylinder)
Perçage sur cylindre : réglez la direction et la cote dans le panneau, puis OK (Échap = annuler)	Hole on cylinder: set the direction and the dimension in the panel, then OK (Esc = cancel)
Perçage : cliquez un CYLINDRE de la pièce, ou placez d'abord des centres dans une esquisse (outil ⊕) — Échap pour annuler	Hole: click a CYLINDER of the part, or first place centers in a sketch (⊕ tool) — Esc to cancel
référence illisible	reference unreadable
cette référence appartient au trou ou à une fonction plus récente : choisissez-en une qui existait avant	this reference belongs to the hole or to a later feature: choose one that existed before
aucune face sous le curseur	no face under the cursor
rien de reconnu ici	nothing recognized here
perçage : référence de cote	hole: dimension reference
choisissez un axe, une arête droite ou une face plane	choose an axis, a straight edge or a planar face
direction parallèle à l'axe du cylindre	direction parallel to the cylinder axis
perçage : direction	hole: direction
référence retenue — tapez la cote voulue	reference selected — type the desired dimension
direction retenue	direction selected
{} : {} — Échap pour annuler	{}: {} — Esc to cancel
cliquez un axe, une arête droite ou une face plane (direction du trou)	click an axis, a straight edge or a planar face (hole direction)
cliquez une face, une arête ou un sommet (référence de la cote)	click a face, an edge or a vertex (dimension reference)
{} : position	{}: position
Position sur le cylindre	Position on the cylinder
Angle libre	Free angle
Face ou arête	Face or edge
{} : direction	{}: direction
Choisir la face, l'arête ou le sommet depuis lequel la cote est mesurée	Select the face, edge or vertex the dimension is measured from
Mesurer depuis le milieu du cylindre (le trou ne bouge pas)	Measure from the middle of the cylinder (the hole does not move)
{} : référence de cote	{}: dimension reference
Cote depuis	Dimension from
Cote (mm)	Dimension (mm)
Passer de l'autre côté de la référence	Go to the other side of the reference
Décalage latéral (mm)	Lateral offset (mm)
La profondeur se compte depuis le sommet du cylindre (plan tangent)	Depth is measured from the top of the cylinder (tangent plane)
Ø{} × {} (fond vers {}){}	Ø{} × {} (bottom toward {}){}
déjà percé au fond	already drilled at the bottom
chemin hors matière	path outside the material
perçage normal : aucune pièce avant cette fonction	normal drilling: no part before this feature
face du congé introuvable — la pièce a changé, choisissez-la de nouveau	fillet face not found — the part changed, select it again
aucun trou borgne{} sous la face choisie	no blind hole{} under the selected face
{} trou(s) enlevé(s) à la main	{} hole(s) removed by hand
Perçage normal Ø{}	Normal drilling Ø{}
Perçage normal : noyau exact requis (attendez la fin du chargement)	Normal drilling: exact kernel required (wait for loading to finish)
Perçage normal : cliquez la FACE (congé…) sous laquelle sont les trous borgnes — Échap pour annuler	Normal drilling: click the FACE (fillet…) under which the blind holes are — Esc to cancel
Perçage normal : aucune face sous le curseur	Normal drilling: no face under the cursor
Perçage normal : face illisible (noyau exact requis)	Normal drilling: face unreadable (exact kernel required)
perçage normal : faces	normal drilling: faces
Perçage normal : {} face(s) — cliquez d'autres faces pour en ajouter ou en retirer, Échap pour finir	Normal drilling: {} face(s) — click other faces to add or remove them, Esc to finish
Perçage normal : aucun trou borgne dont le fond est sous cette face (à moins de {} mm, dans la matière). Essayez une autre face	Normal drilling: no blind hole whose bottom is under this face (within {} mm, in the material). Try another face
perçage normal	normal drilling
Perçage normal : {} trou(s) {} trouvé(s) — décochez ceux à ne pas percer, réglez le Ø, puis OK	Normal drilling: {} hole(s) {} found — uncheck those not to drill, set the Ø, then OK
Perçage normal à une face	Normal drilling to a face
Chaque trou part perpendiculairement à la face et vise le centre du fond (cercle avant le cône) d'un trou borgne	Each hole starts perpendicular to the face and aims at the center of the bottom (circle before the cone) of a blind hole
Ø du perçage	Drilling Ø
Choisir les faces	Select faces
Cliquez des faces dans la vue : un clic ajoute la face, un autre clic la retire	Click faces in the view: one click adds the face, another click removes it
Perçage normal : cliquez des faces pour en ajouter ou en retirer — Échap pour finir	Normal drilling: click faces to add or remove them — Esc to finish
Face introuvable : la pièce a changé, choisissez-la de nouveau	Face not found: the part changed, select it again
Tous les trous borgnes	All blind holes
perçage normal : trous visés	normal drilling: targeted holes
Trous visés	Targeted holes
Distance maxi	Max distance
{} trou(s) percé(s){}. Une case sous chaque trou dans la vue : décochée = pas de perçage	{} hole(s) drilled{}. A checkbox under each hole in the view: unchecked = no drilling
{} enlevé(s)	{} removed
{} ignoré(s) (déjà percés au fond ou chemin hors matière)	{} ignored (already drilled at the bottom or path outside the material)
Remettre tous les trous	Restore all holes
perçage normal : trous remis	normal drilling: holes restored
perçage normal : trou remis	normal drilling: hole restored
perçage normal : trou enlevé	normal drilling: hole removed
Percé — décochez pour ne pas percer ce trou	Drilled — uncheck to skip this hole
Enlevé — cochez pour le percer	Removed — check to drill it
Ignoré : {}	Ignored: {}
{} ({} filets/po{})	{} ({} threads/in{})
Alésé Ø{} ×{}	Bored Ø{} ×{}
fond plat	flat bottom
débouchant	through
Taraudé {}	Tapped {}
lamé Ø{}	counterbored Ø{}
débouchant tout	through all
jusqu'à la face	up to face
Perçage {} ×{}	Hole {} ×{}
aucun centre de perçage dans l'esquisse (outil ⊕)	no hole center in the sketch (⊕ tool)
fin « jusqu'à la face » : face non choisie ou parallèle à l'axe — profondeur saisie utilisée	“up to face” end: face not selected or parallel to the axis — typed depth used
fin « débouchant » : aucune sortie de matière trouvée — profondeur saisie utilisée	“through” end: no material exit found — typed depth used
longueur filetée « jusqu'à la face » : face non choisie	“up to face” threaded length: face not selected
filet modélisé impossible (trou lisse) : {}	modeled thread not possible (plain hole): {}
filet modélisé ignoré : trou trop court pour le filet	modeled thread ignored: hole too short for the thread
filet modélisé ignoré : longueur filetée inférieure à un pas	modeled thread ignored: threaded length less than one pitch
aucun corps d'outil de perçage	no drilling tool body
perçage normal : noyau exact requis	normal drilling: exact kernel required
filet modélisé : noyau exact requis — trou lisse en attendant	modeled thread: exact kernel required — plain hole in the meantime
aucun centre de perçage	no hole center
Perçage : cliquez une face PLANE de la pièce{} ({}) — Échap pour annuler	Hole: click a PLANAR face of the part{} ({}) — Esc to cancel
fin du filetage	end of thread
fin du trou	end of hole
Perçage : cible de l'autre pièce illisible	Hole: target of the other part unreadable
Perçage : {} est derrière le début du trou (ou parallèle à son axe) — choisissez-en une autre, ou inversez le sens	Hole: {} is behind the start of the hole (or parallel to its axis) — choose another, or reverse the direction
Perçage : aucune face sous le curseur	Hole: no face under the cursor
Perçage : choisissez une face PLANE	Hole: choose a PLANAR face
perçage : face	hole: face
Perçage : {} retenue	Hole: {} selected
{} introuvable — dernière position gardée	{} not found — last position kept
le trou va plus loin que la face ; − : il s'arrête avant (par exemple +1 ou -1)	the hole goes beyond the face; − : it stops before (for example +1 or -1)
perçage : décalage	hole: offset
Perçage : placez d'abord des CENTRES DE PERÇAGE dans une esquisse (outil ⊕ de la barre d'esquisse), puis sélectionnez-la	Hole: first place HOLE CENTERS in a sketch (⊕ tool of the sketch bar), then select it
Perçage : tirez la flèche ou tapez la profondeur, réglez le type, puis OK (Échap = annuler)	Hole: drag the arrow or type the depth, set the type, then OK (Esc = cancel)
{} centre(s) dans « {} »{}	{} center(s) in “{}”{}
ajoutez-en avec l'outil ⊕ de l'esquisse	add some with the ⊕ tool of the sketch
Trou cylindrique	Cylindrical hole
Lamage	Counterbore
Lamage pour tête de vis	Counterbore for screw head
Fraisure	Countersink
Fraisure conique	Conical countersink
Double perçage : un trou dans un trou (avant-trou Ø D sur une profondeur, puis trou Ø d)	Double drilling: a hole within a hole (pilot hole Ø D to a depth, then hole Ø d)
Alésé	Bored
Trou alésé à fond plat, tolérance ISO (H7…)	Flat-bottom bored hole, ISO tolerance (H7…)
Vers la matière (auto)	Toward the material (auto)
Inversé	Reversed
Éditer l'esquisse (centres)	Edit the sketch (centers)
Aucun (trou lisse)	None (plain hole)
Gaz Rc — conique (ISO 7)	Pipe Rc — tapered (ISO 7)
NPT — conique (ANSI)	NPT — tapered (ANSI)
Vis CHC	Socket head screw
ISO 4762 (métrique)	ISO 4762 (metric)
ANSI B18.3 (pouces)	ANSI B18.3 (inch)
{} : Ø{} / fraisure Ø{} × {}° (tête −{})	{}: Ø{} / countersink Ø{} × {}° (head −{})
Vis FHC	Flat head socket screw
ISO 10642 (métrique, 90°)	ISO 10642 (metric, 90°)
ANSI B18.3 (pouces, 82°)	ANSI B18.3 (inch, 82°)
Ø du trou	Hole Ø
Débouchant tout (à travers)	Through all
Prochaine face	Next face
Sélectionner la face	Select the face
Filet {}cosmétique seulement (profil non modélisé) ; Ø de perçage du taraud selon les tables usuelles	Thread {}cosmetic only (profile not modeled); tap drill Ø per usual tables
Cosmétique (dessin seul, trou lisse)	Cosmetic (drawing only, plain hole)
{} : Ø mineur {} (crête) / Ø majeur {} (racine), pas {} mm — {} spire(s). Noyau exact requis	{}: minor Ø {} (crest) / major Ø {} (root), pitch {} mm — {} turn(s). Exact kernel required
Profondeur lamage	Counterbore depth
Prof. avant-trou (plein Ø)	Pilot hole depth (full Ø)
Fond avant-trou	Pilot hole bottom
Pointe 140°	140° point
Pointe 118°	118° point
Pointe 135°	135° point
Pointe 90°	90° point
Fond plat	Flat bottom
Le Ø de l'avant-trou doit dépasser le Ø du trou (ramené à Ø{})	The pilot hole Ø must exceed the hole Ø (reduced to Ø{})
Borgne	Blind
Profondeur donnée (flèche dans la vue)	Given depth (arrow in the view)
S'arrête sur une face choisie{}	Stops on a selected face{}
Débouchant	Through
Jusqu'à la prochaine face	Up to the next face
Tout	All
Traverse tout	Goes through everything
Profondeur (plein Ø)	Depth (full Ø)
Fond	Bottom
Alésage fond plat seul	Flat-bottom bore only
perçage non débouchant	blind hole
perçage débouchant	through hole
Alésage débouchant	Through bore
Ø alésage	Bore Ø
Tolérance (écart)	Tolerance (deviation)
Qualité (IT)	Grade (IT)
Ø{} : {} … {} mm — écrit d'office dans la cotation de perçage (mise en plan)	Ø{}: {} … {} mm — automatically written in the hole callout (drawing)
Classe {} non définie pour Ø{} (ISO 286 : Ø ≤ 500 mm, certaines lettres seulement au-delà de 10 / 24 mm)	Class {} not defined for Ø{} (ISO 286: Ø ≤ 500 mm, some letters only beyond 10 / 24 mm)
Alésage débouchant : traverse toute la pièce	Through bore: goes through the whole part
Fond plat. L'avant-trou d'usinage n'est pas modélisé	Flat bottom. The machining pilot hole is not modeled
Ø perçage	Drill Ø
Ø alésage − 0,5 ({})	Bore Ø − 0.5 ({})
Ø alésage − 1 ({})	Bore Ø − 1 ({})
Autre écart	Other deviation
Libre	Free
Jeu sur le Ø	Clearance on the Ø
Prof. perçage (plein Ø)	Drilling depth (full Ø)
Fond du perçage	Drilling bottom
Union (joindre)	Union (join)
Soustraction (couper)	Subtract (cut)
Intersection (garder le commun)	Intersect (keep the common part)
Combiner : il faut au moins 2 corps (Création solide → Nouveau corps, ou extrusion « Nouveau corps »)	Combine: at least 2 bodies are required (Solid creation → New body, or extrusion “New body”)
Combiner des corps	Combine bodies
Le corps CIBLE reçoit le résultat ; le corps OUTIL est consommé sauf si « garder » est coché	The TARGET body receives the result; the TOOL body is consumed unless “keep” is checked
Corps cible	Target body
Corps outil	Tool body
Garder le corps outil	Keep tool body
Combiner des corps : union, soustraction ou intersection	Combine bodies: union, subtraction or intersection
Décalage X	Offset X
Décalage Y	Offset Y
Décalage Z	Offset Z
Rotation autour de Z	Rotation about Z
Décalé	Offset
Plan ou face	Plane or face
À un angle	At an angle
Par 3 points	Through 3 points
Médian	Midplane
Plan 1	Plane 1
Normal à un axe	Normal to an axis
Perpendiculaire à une courbe	Perpendicular to a curve
Droite, arc ou spline	Line, arc or spline
Position (0 début → 1 fin)	Position (0 start → 1 end)
Tangent à un cylindre	Tangent to a cylinder
Face cylindrique	Cylindrical face
Référence de cote	Dimension reference
Angle autour de l'axe	Angle around the axis
Cote depuis la référence	Dimension from the reference
Décalage latéral	Lateral offset
Depuis un autre composant	From another component
Arête, cylindre ou axe	Edge, cylinder or axis
Arête droite, cylindre ou axe	Straight edge, cylinder or axis
Par 2 points	By 2 points
Intersection de 2 plans	Intersection of 2 planes
Normal à un plan	Normal to a plane
Sommet, centre ou point d'esquisse	Vertex, center or sketch point
Coordonnées	Coordinates
Repère (origine si vide)	Coordinate system (origin if empty)
Intersection axe / plan	Axis / plane intersection
Origine, Z et X	Origin, Z and X
Direction Z	Z direction
Direction X	X direction
Sur un plan ou une face	On a plane or face
Point sur X	Point on X
Point dans XY	Point in XY
Milieu nord	North midpoint
Milieu sud	South midpoint
Milieu est	East midpoint
Milieu ouest	West midpoint
Coin nord-est	Northeast corner
Coin nord-ouest	Northwest corner
Coin sud-est	Southeast corner
Coin sud-ouest	Southwest corner
direction nulle	zero direction
X parallèle à Z : X remplacé	X parallel to Z: X replaced
type inconnu : {}	unknown type: {}
méthode inconnue : {}	unknown method: {}
un plan	a plane
un axe	an axis
un repère	a coordinate system
une direction (arête, axe, face ou plan)	a direction (edge, axis, face or plane)
référence {} manquante	reference {} missing
référence {} supprimée ou non résolue	reference {} deleted or unresolved
pièce ouverte seule : position lue dans l'assemblage « {} »	part opened alone: position read from assembly “{}”
référence {} : {}	reference {}: {}
référence {} : face de l'autre composant introuvable — position mémorisée	reference {}: face of the other component not found — position kept
référence {} : arête de l'autre composant introuvable — position mémorisée	reference {}: edge of the other component not found — position kept
noyau exact indisponible : position mémorisée	exact kernel unavailable: position kept
référence {} introuvable — la pièce a changé	reference {} not found — the part has changed
référence {} : ce n'est pas {}	reference {}: this is not {}
courbe vide	empty curve
courbe de longueur nulle	zero-length curve
référence externe introuvable : position mémorisée	external reference not found: position kept
axe non contenu dans le plan : rotation autour de l'axe quand même	axis not contained in the plane: rotating around the axis anyway
points alignés : aucun plan unique	collinear points: no unique plane
plans non parallèles : pas de plan médian	planes not parallel: no mid-plane
position hors de [0 ; 1] : ramenée au bout	position outside [0 ; 1]: clamped to the end
points confondus	coincident points
plans parallèles : pas d'intersection	parallel planes: no intersection
axe parallèle au plan : pas d'intersection	axis parallel to the plane: no intersection
origine et point sur X confondus	origin and point on X coincide
points alignés : plan XY indéfini	collinear points: XY plane undefined
face parallèle à l'axe du cylindre : cote impossible	face parallel to the cylinder axis: dimension impossible
référence de cote inutilisable	unusable dimension reference
{} introuvable — la pièce a changé	{} not found — the part has changed
choisissez une face cylindrique	choose a cylindrical face
la direction doit être un axe, une arête droite ou une face plane	the direction must be an axis, a straight edge or a planar face
référence de cote	dimension reference
décalage latéral plus grand que le rayon : le trou manque le cylindre	lateral offset larger than the radius: the hole misses the cylinder
référence à un élément créé après	reference to an element created later
l'arête d'origine n'existe plus près de {} — recherche par position	the original edge no longer exists near {} — searching by position
Repère — origine : {} de la face. {}✓ Valider	Coordinate system — origin: {} of the face. {}✓ Confirm
Cliquez une arête, une face ou un plan pour la direction X (facultatif), ou	Click an edge, face or plane for the X direction (optional), or
Bouton « Esquisse » (ou double-clic dans l'arbre) pour dessiner dessus	“Sketch” button (or double-click in the tree) to draw on it
Plan XY	XY plane
Plan XZ	XZ plane
Plan YZ	YZ plane
Axe X	X axis
Axe Y	Y axis
Axe Z	Z axis
Repère — cliquez un des 9 points de la face pour l'origine, puis une arête, une face ou un plan pour la direction X (facultatif) — ✓ Valider, Échap annule	Coordinate system — click one of the 9 points of the face for the origin, then an edge, face or plane for the X direction (optional) — ✓ Confirm, Esc cancels
{} — {} : cliquez {} — Échap annule	{} — {}: click {} — Esc cancels
réglez les valeurs puis ✓ Valider (Échap annule)	set the values then ✓ Confirm (Esc cancels)
références incomplètes	incomplete references
un plan d'origine, un plan de construction ou une face plane	an origin plane, a construction plane or a planar face
un axe (origine, construction), une arête droite ou une face cylindrique	an axis (origin, construction), a straight edge or a cylindrical face
l'origine, un point, un sommet, le centre d'une arête circulaire	the origin, a point, a vertex, the center of a circular edge
un repère (ou l'origine)	a coordinate system (or the origin)
une arête droite ou un axe (X le suit), une face plane, un plan ou le plan d'un autre repère (X lui est perpendiculaire)	a straight edge or an axis (X follows it), a planar face, a plane or the plane of another coordinate system (X is perpendicular to it)
une arête (droite, arc, spline) ou une courbe d'une esquisse affichée	an edge (straight, arc, spline) or a curve of a visible sketch
une référence	a reference
Construction : annulé	Construction: canceled
Construction incomplète : {}	Construction incomplete: {}
références manquantes	missing references
Un élément ne peut pas se référencer lui-même	An element cannot reference itself
{} » est évalué après : choisissez une référence antérieure	{}” is evaluated later: choose an earlier reference
{} : ce n'est pas {}. Cliquez {}	{}: this is not {}. Click {}
Rien de reconnu ici — cliquez {}	Nothing recognized here — click {}
Plan du cercle · {}	Circle plane · {}
Axe du cercle	Circle axis
Saisie interrompue — ✓ pour valider, Annuler pour abandonner	Input interrupted — ✓ to confirm, Cancel to abandon
supprimé)	deleted)
Sommet	Vertex
plan {} du repère	{} plane of the coordinate system
Origine sur la face : {}	Origin on the face: {}
élément visé introuvable)	target element not found)
figer « {} »	freeze “{}”
libérer « {} »	release “{}”
Figer (ne suit plus)	Freeze (no longer follows)
Valeur liée aux paramètres ƒx : elle suit leurs changements	Value linked to the ƒx parameters: it follows their changes
normale Z	normal Z
Esquisse dessus	Sketch on it
Méthode	Method
Cliquer puis désigner dans la vue ou dans l'arbre : {}	Click then pick in the view or in the tree: {}
Centre, milieux des côtés et coins du rectangle qui englobe la face, aligné sur X et Y du repère. Cliquez aussi un des 9 points dans la vue	Center, side midpoints and corners of the rectangle enclosing the face, aligned with the coordinate system's X and Y. You can also click one of the 9 points in the view
Origine sur la face	Origin on the face
Élément visé	Target element
Associatif : suit l'autre composant quand il change ou se déplace (« Figer » ensuite pour l'arrêter)	Associative: follows the other component when it changes or moves (then “Freeze” to stop it)
Inverser Z	Flip Z
Inverser la normale	Flip normal
Inverser X	Flip X
{} esquisse(s) (laissées en place, plan figé)	{} sketch(es) (left in place, plane frozen)
{} élément(s) de construction (figés, ⚠)	{} construction element(s) (frozen, ⚠)
Supprimer « {} » ?{}	Delete “{}”?{}
Il est utilisé par {}	It is used by {}
Plans, axes, points et repères de construction	Construction planes, axes, points and coordinate systems
Clic = sélectionner · Ctrl / Shift+clic = lot · double-clic = {} · clic droit = modifier, renommer, supprimer	Click = select · Ctrl / Shift+click = batch · double-click = {} · right-click = edit, rename, delete
esquisse dessus	sketch on it
Congé 3 faces : {} face(s) du milieu, arrondies d'un flanc à l'autre{} — le rayon est trouvé tout seul (moitié de l'épaisseur sur une nervure droite)	3-face fillet: {} middle face(s), rounded from one side to the other{} — the radius is found automatically (half the thickness on a straight rib)
Congé sur arêtes	Fillet on edges
Congé 3 faces (face du milieu)	3-face fillet (middle face)
Congé 3 faces : cliquez le dessus d'une nervure ou le fond d'une rainure ; ses deux flancs sont trouvés tout seuls et la face devient un arrondi tangent aux trois faces	3-face fillet: click the top of a rib or the bottom of a groove; its two sides are found automatically and the face becomes a round tangent to the three faces
Congé 3 faces : cliquez la face du milieu (le dessus d'une nervure) — ses deux voisines sont trouvées toutes seules	3-face fillet: click the middle face (the top of a rib) — its two neighbors are found automatically
Congé exact : cliquez des arêtes vives	Exact fillet: click sharp edges
Clic sur une face = l'ajouter / la retirer. Les deux faces qui la bordent de part et d'autre sont trouvées toutes seules ; l'arrondi touche les trois faces, son rayon suit l'épaisseur (nervure dépouillée, amincie ou courbe comprises)	Click a face = add / remove it. The two faces bordering it on either side are found automatically; the round touches all three faces, its radius follows the thickness (including drafted, thinned or curved ribs)
Aperçu : la pièce telle qu'elle sera, l'arrondi en orange	Preview: the part as it will be, the round in orange
Aperçu impossible — {}	Preview impossible — {}
Aperçu en cours	Preview in progress
Aucune face choisie	No face chosen
Face du milieu · ({})	Middle face · ({})
Autre solution : prendre l'autre paire de faces voisines (l'aperçu suit)	Alternative: take the other pair of neighboring faces (the preview follows)
Autre solution	Alternative
Prendre l'autre paire de faces voisines pour la dernière face choisie (⇄ sur une ligne pour une autre face)	Take the other pair of neighboring faces for the last chosen face (⇄ on a row for another face)
Congé 3 faces : cliquez la face du milieu (le dessus d'une nervure)	3-face fillet: click the middle face (the top of a rib)
Congé 3 faces : face illisible ici	3-face fillet: face unreadable here
Congé 3 faces : face retirée — {} face(s)	3-face fillet: face removed — {} face(s)
Congé 3 faces : impossible sur cette face — {}	3-face fillet: impossible on this face — {}
Congé 3 faces : face {} — arrondi {} d'un flanc à l'autre{}. « Appliquer » valide	3-face fillet: face {} — round {} from one side to the other{}. “Apply” confirms
solution {}/{} — « ⇄ Autre solution » pour une autre paire de faces voisines)	solution {}/{} — “⇄ Alternative” for another pair of neighboring faces)
la plus logique	the most logical
Congé 3 faces : pièce pas prête	3-face fillet: part not ready
Congé 3 faces : face {} introuvable	3-face fillet: face {} not found
Congé 3 faces : face {} — {}	3-face fillet: face {} — {}
les autres paires de faces voisines ne donnent pas de congé	the other pairs of neighboring faces give no fillet
une seule solution (la face n'a que deux côtés opposés)	only one solution (the face has only two opposite sides)
Congé 3 faces : face {} — solution {}/{}, arrondi {}	3-face fillet: face {} — solution {}/{}, round {}
aperçu impossible	preview impossible
Congé 3 faces : {}	3-face fillet: {}
Congé 3 faces : cliquez au moins une face du milieu	3-face fillet: click at least one middle face
Congé 3 faces : mise à jour enregistrée ({} face(s))	3-face fillet: update saved ({} face(s))
Congé 3 faces appliqué ({} face(s))	3-face fillet applied ({} face(s))
{} : {} mm — tapez la nouvelle valeur	{}: {} mm — type the new value
Congé : sélectionnez d'abord un corps extrudé (ou son extrusion dans l'arbre)	Fillet: first select an extruded body (or its extrusion in the tree)
Congé : extrusion introuvable	Fillet: extrusion not found
Congé : cliquez N'IMPORTE QUELLE arête — verticale = congé de coin, horizontale haut/bas = arrondi · clic face haute/basse = tout le périmètre · Échap = quitter	Fillet: click ANY edge — vertical = corner fillet, horizontal top/bottom = round · click top/bottom face = whole perimeter · Esc = quit
{} : solide exact indisponible (OCCT non chargé ou aucun volume)	{}: exact solid unavailable (OCCT not loaded or no volume)
{} : recalcul du solide	{}: recomputing the solid
{} : recalcul impossible	{}: recompute impossible
{} : listage des arêtes impossible ({})	{}: listing the edges impossible ({})
{} : aucune arête vive (que du tangentiel lisse)	{}: no sharp edge (only smooth tangent ones)
Édition « {} » : ✕ = retirer · ligne survolée ou cliquée = son arête en rouge · arête/face 3D = ajouter · {} arêtes · « Enregistrer » valide, Échap/Annuler restitue	Editing “{}”: ✕ = remove · hovered or clicked row = its edge in red · 3D edge/face = add · {} edges · “Save” confirms, Esc/Cancel restores
{} : cliquez des arêtes vives ({}, affichées noires — les grises sont des raccords lisses, non arrondissables) ou une face (toute sa boucle) · {} par arête · aperçu avant de valider · Échap = quitter	{}: click sharp edges ({}, shown black — gray ones are smooth blends, not roundable) or a face (its whole loop) · {} per edge · preview before confirming · Esc = quit
Arête perdue	Lost edge
près de ({}) mm, {}	near ({}) mm, {}
Cliquez l'arête qui la remplace dans la vue 3D : elle reprend sa taille. ✕ dans la liste la retire	Click the edge that replaces it in the 3D view: it takes over its size. ✕ in the list removes it
le noyau rend un solide déchiré (faces invalides)	the kernel returns a torn solid (invalid faces)
{} : aperçu en calcul… vous pouvez tourner la vue, changer une valeur ou valider	{}: preview computing… you can rotate the view, change a value or confirm
max vérifié : {} ; réduisez {}	verified max: {}; reduce {}
la distance	the distance
le rayon	the radius
max vérifié	verified max
aucun {} testé ne passe (arête trop courte ou faces déjà {} ?)	no {} tested works (edge too short or faces already {}?)
réglage	setting
chanfreinées	chamfered
congées	filleted
{} : aperçu prêt — OK pour valider	{}: preview ready — OK to confirm
{} (aperçu) : {}	{} (preview): {}
Aperçu (non validé)	Preview (not confirmed)
{} : affichage impossible ({})	{}: display impossible ({})
{} : boucle de {} arête(s) {} · {} au total	{}: loop of {} edge(s) {} · {} in total
retirée	removed
ajoutée	added
{} : boucle de {} arête(s) {} (géométrique) · {} au total	{}: loop of {} edge(s) {} (geometric) · {} in total
{} : arête TANGENTE (raccord lisse, grise) — les deux faces se rejoignent en douceur, il n'y a rien à {} ici ; cliquez une arête vive (noire) ou une face (= toute sa boucle)	{}: TANGENT edge (smooth blend, gray) — the two faces join smoothly, there is nothing to {} here; click a sharp edge (black) or a face (= its whole loop)
{} : cliquez une arête vive (noire · jaune au survol) ou une face (= toute sa boucle).{}	{}: click a sharp edge (black · yellow on hover) or a face (= its whole loop).{}
Les arêtes tangentes à celle cliquée sont ajoutées automatiquement	Edges tangent to the clicked one are added automatically
Clic = ajouter / retirer une arête	Click = add / remove an edge
{} : arête remplacée — {} arête(s) retenue(s)	{}: edge replaced — {} edge(s) kept
{} retenues dont {} cliquée(s) + tangentes)	{} kept, including {} clicked + tangent)
{} : {} arête(s) sélectionnée(s){}	{}: {} edge(s) selected{}
{} : sélection impossible ({})	{}: selection impossible ({})
{} : arêtes tangentes {} · {} arête(s)	{}: tangent edges {} · {} edge(s)
ajoutées automatiquement	added automatically
désactivées	disabled
Édition — {} · {} arête(s) retenue(s) · {} arêtes vives{} · ✕ = retirer, ligne survolée ou cliquée = son arête en rouge, arête/face 3D = ajouter	Editing — {} · {} edge(s) kept · {} sharp edges{} · ✕ = remove, hovered or clicked row = its edge in red, 3D edge/face = add
{} grises (raccords lisses, non arrondissables)	{} gray (smooth blends, not roundable)
{} OCCT (surfaces analytiques, lisses) · {} · {} arêtes vives{}	{} OCCT (analytic, smooth surfaces) · {} · {} sharp edges{}
{} arête(s)	{} edge(s)
Cliquez une arête en 3D (noire · jaune au survol) — les grises sont des raccords lisses, impossibles à arrondir	Click an edge in 3D (black · yellow on hover) — gray ones are smooth blends, impossible to round
{} grises	{} gray
{}⤢ Congé 3 faces · {}	{}⤢ 3-face fillet · {}
Édition	Editing
Cliquez la face du milieu (dessus d'une nervure) : ses deux voisines sont trouvées toutes seules	Click the middle face (top of a rib): its two neighbors are found automatically
{} par défaut (mm)	{} default (mm)
Rayon de départ	Start radius
Variable (départ → arrivée)	Variable (start → end)
Rayon d'arrivée par défaut (mm)	Default end radius (mm)
Le rayon passe du départ (point vert) à l'arrivée le long de l'arête et de ses tangentes. 0 permis à un bout : le congé finit en pointe (cône). ⇄ échange les deux valeurs	The radius goes from the start (green point) to the end along the edge and its tangents. 0 allowed at one end: the fillet ends in a point (cone). ⇄ swaps the two values
Contre une paroi	Against a wall
Sortie de fraise	Cutter run-out
Le chanfrein va jusqu'à la paroi (raccord calculé par le noyau)	The chamfer runs up to the wall (blend computed by the kernel)
Le chanfrein s'arrête où une fraise à chanfreiner Ø{} (90°) ne touche plus la paroi, et garde l'empreinte de la fraise	The chamfer stops where a Ø{} (90°) chamfer mill no longer touches the wall, and keeps the mill's footprint
Inverser les faces (D1 sur l'autre face)	Swap faces (D1 on the other face)
D1 (distance par arête) sur la première face, angle mesuré entre le chanfrein et cette face	D1 (distance per edge) on the first face, angle measured between the chamfer and this face
Coché : le calcul suit la chaîne tangente de chaque arête choisie. Décoché : pas de recherche de tangences. Dans les 2 cas, seules les arêtes cliquées sont sélectionnées (clic = ajouter / retirer)	Checked: the computation follows the tangent chain of each chosen edge. Unchecked: no tangency search. In both cases, only the clicked edges are selected (click = add / remove)
ajoutées automatiquement (germes en jaune)	added automatically (seeds in yellow)
désactivées (clic = ajouter / retirer une arête)	disabled (click = add / remove an edge)
Arêtes tangentes ajoutées automatiquement	Tangent edges added automatically
Clic = une arête (le {} suit sa chaîne tangente) · clic sur une arête choisie = la retirer	Click = one edge (the {} follows its tangent chain) · click a chosen edge = remove it
Clic = ajouter / retirer une arête, sans recherche de tangences : le {} file tout droit le long de l'arête et continue tout droit à ses bouts, jusqu'aux faces voisines (coin intérieur) ou dans la matière (arête en bosse). Une arête courbe suit encore sa chaîne tangente (limite du noyau)	Click = add / remove an edge, without tangency search: the {} runs straight along the edge and continues straight at its ends, up to the neighboring faces (inside corner) or into the material (protruding edge). A curved edge still follows its tangent chain (kernel limitation)
{} arête(s) cliquée(s){}	{} edge(s) clicked{}
{} retenues après propagation tangente	{} kept after tangent propagation
aucune propagation	no propagation
Aperçu : la pièce telle qu'elle sera, les nouvelles faces en orange	Preview: the part as it will be, the new faces in orange
Aperçu indisponible (noyau exact indisponible ou arête sans diagnostic)	Preview unavailable (exact kernel unavailable or edge without diagnosis)
Arêtes issues des découpes incluses — tout est cliquable	Edges from the cuts included — everything is clickable
{} · {} · L {} mm{} · ({}) — survol ou clic = son arête en rouge · ✕ = retirer	{} · {} · L {} mm{} · ({}) — hover or click = its edge in red · ✕ = remove
Congé variable : rayon ≥ 0, et pas 0 aux deux bouts	Variable fillet: radius ≥ 0, and not 0 at both ends
Rayon au départ (point vert)	Radius at start (green point)
Échanger départ et arrivée	Swap start and end
Rayon à l'arrivée	Radius at end
{} : sélectionnez au moins une arête	{}: select at least one edge
{} : calcul en cours… validé dès qu'il est prêt	{}: computing… confirmed as soon as it is ready
{} : {} invalide	{}: {} invalid
{} : mise à jour enregistrée ({} arête(s))	{}: update saved ({} edge(s))
Congé : {} arête(s) verticale(s) + périmètre {}	Fillet: {} vertical edge(s) + perimeter {}
Congé : périmètre {} (arrondi bevel)	Fillet: perimeter {} (bevel round)
sélectionné	selected
retiré	removed
Congé : cette face n'appartient pas au corps sélectionné	Fillet: this face does not belong to the selected body
Congé : face {} → périmètre {} · exact = arêtes vives, maillage = bevel symétrique si les deux	Fillet: face {} → perimeter {} · exact = sharp edges, mesh = symmetric bevel if both
haut+bas)	top+bottom)
Congé : {} coin(s) ajouté(s) via la face latérale	Fillet: {} corner(s) added via the side face
Congé sur	Fillet on
{} · verticales = congé esquisse · horizontales = arrondi bevel (haut+bas liés)	{} · vertical = sketch fillet · horizontal = bevel round (top+bottom linked)
{} verticale(s)	{} vertical
périmètre {} (arrondi)	perimeter {} (round)
Cliquez N'importe quelle arête en 3D	Click ANY edge in 3D
Cliquez des arêtes ou une face dans la vue 3D	Click edges or a face in the 3D view
Arête verticale ({}, {}) — clic = retirer	Vertical edge ({}, {}) — click = remove
Périmètre {}	Perimeter {}
haut+bas	top+bottom
{} (arrondi R{}) — clic = retirer	{} (round R{}) — click = remove
Congé : esquisse introuvable	Fillet: sketch not found
Congé : rayon invalide	Fillet: invalid radius
Congé : sélectionnez au moins une arête (verticale ou périmètre haut/bas)	Fillet: select at least one edge (vertical or top/bottom perimeter)
Congé impossible : {}	Fillet impossible: {}
profil non fermé après congé	profile not closed after fillet
Congé impossible : le profil ne se referme pas	Fillet impossible: the profile does not close
Bout ouvert en ({}, {})	Open end at ({}, {})
Congé R{} ({} arête(s){})	Fillet R{} ({} edge(s){})
dont périmètre	including perimeter
Congé appliqué : {}	Fillet applied: {}
Congé R{} appliqué sur {} arête(s)	Fillet R{} applied on {} edge(s)
plan supprimé	plane deleted
Plan YZ (X → −X)	YZ plane (X → −X)
Plan XZ (Y → −Y)	XZ plane (Y → −Y)
Plan XY (Z → −Z)	XY plane (Z → −Z)
Copie de {}	Copy of {}
Symétrie {} de {} (unie)	{} mirror of {} (joined)
Copie en symétrie {} de {}	{} mirrored copy of {}
symétrie {}	{} mirror
copie en miroir vide	empty mirror copy
plan de symétrie introuvable (plan de construction supprimé ?) — rien n'est fait	mirror plane not found (construction plane deleted?) — nothing done
réunion vide	empty union
symétrie impossible ({})	mirror impossible ({})
Copier : aucun corps	Copy: no body
Copier : « {} » est vide (ou pas encore créé, ou retiré) à cet instant de la timeline	Copy: “{}” is empty (or not yet created, or removed) at this point of the timeline
{} » : copie de « {} » telle qu'elle est à cette étape de la timeline. Symétrie et union : dans le panneau	{}”: copy of “{}” as it is at this timeline step. Mirror and union: in the panel
Copier un corps	Copy a body
Corps copié	Copied body
corps copié	copied body
En place (corps neuf)	In place (new body)
Symétrie par 1 plan	Mirror by 1 plane
Symétrie par 2 plans	Mirror by 2 planes
type de copie	copy type
plan de la symétrie	mirror plane
2e plan de la symétrie	2nd mirror plane
union de la symétrie	mirror union
symétrie en corps séparés	mirror as separate bodies
Unir au corps	Join to body
Coché : les copies en miroir sont réunies au corps copié — aucun corps neuf, un seul corps. Décoché : chaque copie est un corps neuf	Checked: the mirrored copies are joined to the copied body — no new body, a single body. Unchecked: each copy is a new body
{} » et {} sont réunis en un seul corps : aucun corps neuf. Tout ce qui précède dans le corps est pris, combinaisons et congés compris	{}” and {} are joined into a single body: no new body. Everything that precedes in the body is taken, including combinations and fillets
ses 3 copies en miroir	its 3 mirrored copies
sa copie en miroir	its mirrored copy
{}. {} « {} » tel qu'il est à CETTE étape : ce qui lui est ajouté plus loin dans la timeline n'y entre pas	{}. {} “{}” as it is at THIS step: what is added to it later in the timeline is not included
Les copies sont dans	The copies are in
La copie est dans	The copy is in
Elles reprennent	They take over
Elle reprend	It takes over
Déplacer {}	Move {}
Déplacer la copie	Move the copy
Ajoute une étape « Déplacer » sur « {} »	Adds a “Move” step on “{}”
Copier (timeline)	Copy (timeline)
Ajoute une étape « Copie » dans la timeline : un corps neuf, copie du corps tel qu'il est à cet instant	Adds a “Copy” step to the timeline: a new body, a copy of the body as it is at this point
Copie du corps actif à l'instant du marqueur de la timeline (étape « Copie », corps neuf)	Copy of the active body at the timeline marker (“Copy” step, new body)
Déplacer une ou plusieurs faces le long de leur normale sortante : distance positive, la face avance ; négative, elle rentre	Move one or more faces along their outward normal: positive distance, the face moves out; negative, it moves in
Déplacement {} mm	Move {} mm
de {} faces	of {} faces
de face	of face
Face perdue	Lost face
près de ({}) mm	near ({}) mm
Cliquez la face qui la remplace dans la vue 3D. ✕ dans la liste la retire	Click the face that replaces it in the 3D view. ✕ in the list removes it
{}Cliquez les faces à déplacer (re-clic = retirer), réglez la distance puis	{}Click the faces to move (click again = remove), set the distance then
Entrée	Enter
Édition du déplacement de face	Editing the face move
{} face(s) retenue(s)	{} face(s) kept
Déplacement de face : solide exact indisponible (OCCT non chargé ou aucun volume)	Face move: exact solid unavailable (OCCT not loaded or no volume)
Déplacement de face : recalcul impossible	Face move: recompute impossible
Déplacement de face : annulé	Face move: canceled
Déplacement de face : cliquez une face {}du solide exact	Face move: click a face {}of the exact solid
plane ou cylindrique	planar or cylindrical
Face de « {} » : réglez sa {} puis	Face of “{}”: set its {} then
Un autre clic choisit une autre face	Another click chooses another face
taille (rayon)	size (radius)
Taille du {}	Size of the {}
Face de « {} »{} : sa taille change dans la fonction elle-même	Face of “{}”{}: its size changes in the feature itself
{} arêtes)	{} edges)
{} invalide : un nombre positif	{} invalid: a positive number
Déplacer la face quand même	Move the face anyway
Pousser cette face le long de sa normale, sans toucher au {}	Push this face along its normal, without touching the {}
{}Centre ({}) mm{}	{}Center ({}) mm{}
Retirer cette face	Remove this face
Cliquez une ou plusieurs faces dans la vue 3D	Click one or more faces in the 3D view
Distance invalide (ex. 5 ou -3)	Invalid distance (e.g. 5 or -3)
Faces tangentes	Tangent faces
Chaque face cliquée entraîne toutes celles qui la prolongent sans arête vive (parois, coins arrondis, congés, fond d'une poche)	Each clicked face drags along all those that continue it without a sharp edge (walls, rounded corners, fillets, pocket floor)
Chaque face se déplace le long de sa normale sortante : positif, elle avance ; négatif, elle rentre. Ses bords suivent les faces voisines (une dépouille ou un chanfrein se prolonge). Une face cylindrique change de rayon : un arbre qui avance grossit, un trou qui avance rétrécit.{}	Each face moves along its outward normal: positive, it moves out; negative, it moves in. Its edges follow the neighboring faces (a draft or a chamfer is extended). A cylindrical face changes radius: a shaft that moves out grows, a hole that moves out shrinks.{}
Faces courbes et chaînes tangentes (intérieur d'une poche, congés compris) sont décalées d'un bloc	Curved faces and tangent chains (inside of a pocket, fillets included) are offset as a block
Congé : fonction introuvable	Fillet: feature not found
taille de « {} »	size of “{}”
Déplacement de face : retenez au moins une face	Face move: keep at least one face
édition de « {} »	editing “{}”
Déplacement de face mis à jour : {}	Face move updated: {}
Déplacement de face : fonction introuvable	Face move: feature not found
Déplacement de face créé : {}. Distance modifiable dans ses propriétés	Face move created: {}. Distance editable in its properties
Centre de la boîte	Center of the box
Milieu de la face	Face midpoint
Milieu de l'arête	Edge midpoint
Coin	Corner
Centre de gravité	Center of gravity
{} (Maj = libre, Échap = annuler)	{} (Shift = free, Esc = cancel)
Déplacer suivant {} : {} mm	Move along {}: {} mm
Tourner autour de {} : {}°	Rotate around {}: {}°
Déplacer : geste annulé	Move: gesture canceled
déplacement suivant {}	move along {}
Déplacé de {} mm suivant {}	Moved by {} mm along {}
rotation autour de {}	rotation around {}
{} (repère)	{} (coordinate system)
Tourné de {}° autour de {}	Rotated by {}° around {}
position du repère (« {} »)	coordinate system position (“{}”)
Repère posé sur « {} » — tirez une flèche ou un anneau, ou cliquez-les pour une valeur	Coordinate system placed on “{}” — drag an arrow or a ring, or click them for a value
Déplacer suivant {} (mm)	Move along {} (mm)
Tourner autour de {} (°)	Rotate around {} (°)
{} : tapez la valeur puis Entrée (Échap = fermer)	{}: type the value then Enter (Esc = close)
Distance suivant	Distance along
Angle autour de	Angle around
Posé sur {}	Placed on {}
le centre de gravité	the center of gravity
Placer le repère	Place the coordinate system
Sur un point cardinal du corps (centre, faces, arêtes, coins) ou un point d'une face — aussi : clic sur la boule blanche du repère	On a cardinal point of the body (center, faces, edges, corners) or a point of a face — also: click the white ball of the coordinate system
Remettre le repère au centre de gravité du corps	Put the coordinate system back at the body's center of gravity
Déplacer (mm)	Move (mm)
{} — Entrée = appliquer	{} — Enter = apply
Dans la vue : tirez une flèche (pas 1 mm) ou un anneau (pas 5°), Maj = libre ; un simple clic dessus = taper une valeur	In the view: drag an arrow (1 mm step) or a ring (5° step), Shift = free; a simple click on it = type a value
Échelle	Scale
Déplacer « {} »	Move “{}”
aucune étape — le corps reste en place	no step — the body stays in place
transformation vide	empty transformation
Centre de « {} »	Center of “{}”
{} (centre du corps)	{} (body center)
Axe du cylindre Ø{}	Cylinder axis Ø{}
Normale de la face	Face normal
Axe du cercle Ø{}	Circle axis Ø{}
Déplacer : aucun corps	Move: no body
Déplacer : « {} » est vide	Move: “{}” is empty
Déplacer « {} » : ajoutez une translation, une rotation ou un point à point dans le panneau	Move “{}”: add a translation, a rotation or a point-to-point in the panel
étape de déplacement	move step
le point de départ	the start point
le point d'arrivée	the end point
l'axe de rotation	the rotation axis
la direction	the direction
le centre de l'échelle	the scale center
l'emplacement du repère	the coordinate system location
Points cardinaux de « {} »	Cardinal points of “{}”
{} : choisissez {} — {}, ou dans le panneau. Échap = annuler	{}: choose {} — {}, or in the panel. Esc = cancel
cliquez un point cardinal du corps, ou une face pour ses points	click a cardinal point of the body, or a face for its points
clic sur une face pour ses {}	click a face for its {}
{} : saisie annulée	{}: input canceled
Point à point : {} → {} (Δ {} mm)	Point to point: {} → {} (Δ {} mm)
{} dans le panneau	{} in the panel
Rotation de 90° autour de « {} » — réglez l'angle	90° rotation around “{}” — set the angle
Translation de 10 mm suivant « {} » — réglez la distance	10 mm translation along “{}” — set the distance
{} : {} — clic = choisir	{}: {} — click = choose
{} : cliquez une face plane ou cylindrique d'un corps exact, ou choisissez dans le panneau	{}: click a planar or cylindrical face of an exact body, or choose in the panel
{} : {} — cliquez une pastille (ou dans le panneau)	{}: {} — click a marker (or in the panel)
{} axe(s)	{} axis(es)
Déplacer un corps	Move a body
corps déplacé	moved body
Aucune étape : le corps reste en place	No step: the body stays in place
Suivant « {} »	Along “{}”
Rotation autour de « {} »	Rotation around “{}”
Monter l'étape	Move step up
ordre des étapes	step order
Supprimer l'étape	Delete step
suppression d'étape	step deletion
Axe par {}, direction {}	Axis by {}, direction {}
Ajouter	Add
Translation X Y Z	XYZ translation
Décalage libre en X, Y, Z	Free offset in X, Y, Z
Suivant une direction	Along a direction
Une distance le long d'un axe, d'une arête, d'une normale ou d'un axe de cylindre	A distance along an axis, an edge, a normal or a cylinder axis
Rotation autour d'un axe choisi	Rotation around a chosen axis
Point à point	Point to point
D'un point (centre de la pièce, d'un cercle…) à un autre (origine, repère…)	From one point (center of the part, of a circle…) to another (origin, coordinate system…)
Bilan : origine de la pièce → {} mm	Summary: part origin → {} mm
Départ : {}	Start: {}
Axes de référence	Reference axes
Points de référence	Reference points
Ou cliquez une face dans la vue	Or click a face in the view
Translation, rotation autour d'un axe, point à point (fonction de la timeline)	Translation, rotation around an axis, point to point (timeline feature)
Déplacer le corps actif : translation, rotation autour d'un axe, point à point (pose d'un STEP importé)	Move the active body: translation, rotation around an axis, point to point (placing an imported STEP)
pouce → mm (× 25,4)	inch → mm (× 25.4)
mm → pouce (÷ 25,4)	mm → inch (÷ 25.4)
Échelle {} « {} »{}	Scale {} “{}”{}
facteur nul ou négatif — le corps reste tel quel	zero or negative factor — the body is left as is
transformation refusée	transformation refused
mise à l'échelle impossible ({})	scaling impossible ({})
Échelle : aucun corps	Scale: no body
Échelle : « {} » est vide	Scale: “{}” is empty
Échelle « {} » : réglez le facteur et le centre (origine, point, centre du corps) dans le panneau	Scale “{}”: set the factor and the center (origin, point, body center) in the panel
centre de l'échelle	scale center
Échelle : centre = {}	Scale: center = {}
échelle en nouveau corps	scale as new body
échelle sur le corps	scale on the body
Échelle : le facteur doit être strictement positif	Scale: the factor must be strictly positive
Échelle / homothétie	Scale
corps mis à l'échelle	scaled body
Modifier le corps	Modify the body
Nouveau corps (copie)	New body (copy)
Résultat	Result
Uniforme (homothétie)	Uniform
Non uniforme (X, Y, Z)	Non-uniform (X, Y, Z)
type d'échelle	scale type
Facteur	Factor
facteur d'échelle	scale factor
Non uniforme : les cylindres deviennent elliptiques (surfaces B-spline)	Non-uniform: cylinders become elliptical (B-spline surfaces)
Centre = origine du repère	Center = coordinate system origin
Centre du corps	Body center
Centre de gravité du corps	Body center of gravity
Choisir un point	Choose a point
Point de construction, repère, ou point d'accroche d'une face (coin, centre de cercle…)	Construction point, coordinate system, or snap point of a face (corner, circle center…)
Échelle / homothétie du corps, centre au choix (fonction de la timeline)	Scale of the body, center of your choice (timeline feature)
Échelle / homothétie du corps actif : facteur uniforme ou X, Y, Z ; centre = origine, point ou centre du corps	Scale of the active body: uniform factor or X, Y, Z; center = origin, point or body center
Scinder	Split
Scinder par un plan : couper des faces (le solide reste entier) ou couper un corps en deux	Split by a plane: cut faces (the solid stays whole) or cut a body in two
plan de construction supprimé	construction plane deleted
Scinder le corps · {}	Split the body · {}
Scinder : solide exact indisponible (OCCT non chargé)	Split: exact solid unavailable (OCCT not loaded)
Scinder : recalcul impossible	Split: recompute impossible
Édition de la scission	Editing the split
Cliquez une	Click a
elle devient le plan de coupe	it becomes the cutting plane
Cliquez les	Click the
faces à couper	faces to cut
re-clic = retirer), choisissez le plan, puis	click again = remove), choose the plane, then
Cliquez le	Click the
corps à couper	body to cut
ou choisissez-le), choisissez le plan, puis	or choose it), choose the plane, then
Scinder : cliquez une face du solide exact	Split: click a face of the exact solid
Scinder : cette face n'est pas plane — choisissez une face plane pour le plan de coupe	Split: this face is not planar — choose a planar face for the cutting plane
Corps à couper : {}. Choisissez le plan puis Appliquer	Body to cut: {}. Choose the plane then Apply
Faces d'un autre corps : la sélection repart de ce corps	Faces of another body: the selection restarts from this body
Plan XY (origine)	XY plane (origin)
Plan XZ (origine)	XZ plane (origin)
Plan YZ (origine)	YZ plane (origin)
Face plane (cliquée)	Planar face (clicked)
Scinder par un plan	Split by a plane
Couper des faces : le solide reste entier	Cut faces: the solid stays whole
Couper un corps en deux corps	Cut a body into two bodies
Face introuvable	Face not found
Cliquez dans la vue 3D les faces à couper (toutes sur le même corps)	Click the faces to cut in the 3D view (all on the same body)
Corps à couper	Body to cut
Cliquez une face plane	Click a planar face
Choisir une face plane	Choose a planar face
Le côté vers lequel pointe la flèche bleue part dans un corps neuf ; l'autre reste dans {}	The side the blue arrow points to goes into a new body; the other stays in {}
Chaque face reçoit une arête le long du plan ; le solide reste entier	Each face gets an edge along the plane; the solid stays whole
Scinder : cliquez au moins une face à couper	Split: click at least one face to cut
Scinder : choisissez le corps à couper	Split: choose the body to cut
Scinder : choisissez le plan de coupe	Split: choose the cutting plane
Scission mise à jour : {}	Split updated: {}
Scinder : le plan ne coupe pas ce qui est visé — voir ⚠ dans l'arbre (Ctrl+Z pour annuler)	Split: the plane does not cut what is targeted — see ⚠ in the tree (Ctrl+Z to undo)
Corps scindé : l'autre côté est dans « {} »	Body split: the other side is in “{}”
{} : faces coupées	{}: faces cut
Scinder le corps	Split the body
Scinder des faces	Split faces
{}/{} face(s) coupée(s)	{}/{} face(s) cut
Corps coupé	Body cut
autre côté	other side
{} face(s) de	{} face(s) of
plan de « {} »	plane of “{}”
inversion de « {} »	flip of “{}”
Modifier (faces, corps, plan)	Edit (faces, body, plane)
Suppression de {} face(s) : calcul en cours… La pièce reste affichée sans la suppression, abandon au bout de {} s	Deleting {} face(s): computing… The part stays displayed without the deletion, giving up after {} s
Suppression de {} faces	Deleting {} faces
Suppression de face : solide exact indisponible (OCCT non chargé ou aucun volume)	Face deletion: exact solid unavailable (OCCT not loaded or no volume)
{} face(s) déjà en cours de suppression : la pièce sera redessinée à la fin du calcul	{} face(s) already being deleted: the part will be redrawn when the computation ends
Suppression de face : sélectionnez une face d'un solide exact (les maillages STL ne se modifient pas)	Face deletion: select a face of an exact solid (STL meshes cannot be modified)
Suppression de {} face(s) : calcul en cours… La pièce reste affichée sans la suppression, abandon au bout de {} s. Ctrl+Z pour annuler	Deleting {} face(s): computing… The part stays displayed without the deletion, giving up after {} s. Ctrl+Z to undo
Suppression de face : le noyau n'a pas pu refermer le solide pour {} fonction(s) — voir ⚠ dans l'arbre (Ctrl+Z pour annuler)	Face deletion: the kernel could not close the solid again for {} feature(s) — see ⚠ in the tree (Ctrl+Z to undo)
{} face(s) supprimée(s) — les faces voisines ont été prolongées.{} Ctrl+Z pour annuler	{} face(s) deleted — the neighboring faces were extended.{} Ctrl+Z to undo
{} face(s) ignorée(s) : hors solide exact)	{} face(s) ignored: outside the exact solid)
Retirer cette suppression de face	Remove this face deletion
Garder cette suppression et fermer (Entrée)	Keep this deletion and close (Enter)
validée, calcul en cours	confirmed, computing
validée	confirmed
annulation de « {} »	undo of “{}”
Suppression de face annulée	Face deletion canceled
Symétrie {} « {} »	{} mirror “{}”
Symétrie : aucun corps	Mirror: no body
Symétrie : « {} » est vide	Mirror: “{}” is empty
Symétrie « {} » : choisissez le plan dans le panneau	Mirror “{}”: choose the plane in the panel
Symétrie du corps	Body mirror
corps de la symétrie	mirror body
Le corps et sa copie en miroir sont réunis. Tout ce qui précède dans le corps est pris, combinaisons et congés compris	The body and its mirrored copy are joined. Everything that precedes in the body is taken, including combinations and fillets
Copie le corps en miroir et le réunit à lui-même (fonction de la timeline)	Mirrors the body and joins it to itself (timeline feature)
Symétrie du corps actif : copie en miroir réunie au corps, toute son histoire comprise	Mirror of the active body: mirrored copy joined to the body, its whole history included
Dépouiller des faces autour d'un plan de référence (angle de démoulage)	Draft faces around a reference plane (pull angle)
Dépouillage {}° · {} face(s)	Draft {}° · {} face(s)
Sens effectif : {}° — la pièce {} en s'éloignant du plan neutre le long de sa normale (flèche jaune)	Effective direction: {}° — the part {} moving away from the neutral plane along its normal (yellow arrow)
Aperçu dépouille (non validé)	Draft preview (not confirmed)
Dépouillage : solide exact indisponible (OCCT non chargé ou aucun volume)	Draft: exact solid unavailable (OCCT not loaded or no volume)
Dépouillage : recalcul du solide	Draft: recomputing the solid
Dépouillage : recalcul impossible	Draft: recompute impossible
Édition « {} »	Editing “{}”
Re-cliquez les faces à dépouiller pour en ajouter ou en retirer, puis	Click the faces to draft again to add or remove them, then
cliquez la	click the
face de référence	reference face
le plan neutre, qui reste fixe)	the neutral plane, which stays fixed)
Puis les	Then the
faces à dépouiller	faces to draft
re-clic = retirer)	click again = remove)
Saisissez l'angle puis	Enter the angle then
Dépouillage : cliquez une face du solide exact	Draft: click a face of the exact solid
face de référence posée{}. Cliquez maintenant les	reference face set{}. Now click the
{} face(s) identique(s) retirée(s) des faces à dépouiller)	{} identical face(s) removed from the faces to draft)
C'est déjà la face de référence : elle reste fixe	It is already the reference face: it stays fixed
Cette face est parallèle au plan neutre et ne le touche pas : le dépouillage y serait dégénéré. Choisissez une face qui part du plan de référence	This face is parallel to the neutral plane and does not touch it: the draft would be degenerate. Choose a face that starts from the reference plane
{} face(s) à dépouiller retenue(s){} — saisissez l'angle puis Appliquer	{} face(s) to draft kept{} — enter the angle then Apply
dont {} tangente(s))	including {} tangent)
{} voisine(s) écartée(s) (référence ou parallèle au neutre)	{} neighbor(s) discarded (reference or parallel to the neutral plane)
Aucune face retenue : cliquez les faces à dépouiller, ou	No face kept: click the faces to draft, or
pour annuler	to cancel
Édition du dépouillage	Editing the draft
Dépouillage (angle de démoulage)	Draft (pull angle)
Cliquez la face de référence dans la vue 3D : c'est le plan neutre, la seule qui ne bouge pas	Click the reference face in the 3D view: it is the neutral plane, the only one that does not move
Plan neutre (face de référence) : centre ({}) mm, normale ({}).{}	Neutral plane (reference face): center ({}) mm, normal ({}).{}
Introuvable sur le solide actuel — re-cliquez-la	Not found on the current solid — click it again
Changer la référence	Change the reference
Re-cliquer la face de référence (plan neutre) dans la vue 3D	Click the reference face (neutral plane) again in the 3D view
Dépouillage : cliquez la nouvelle face de référence (les faces déjà retenues sont conservées)	Draft: click the new reference face (faces already kept are preserved)
{} face(s) mémorisée(s) illisible(s) écartée(s) au chargement	{} unreadable stored face(s) discarded on load
{}/{} face(s) retrouvée(s) sur le solide actuel — les ⚠ ci-dessous n'y sont plus, re-cliquez-les	{}/{} face(s) found on the current solid — the ⚠ below are gone, click them again
{}Centre ({}) mm	{}Center ({}) mm
Face introuvable sur le solide actuel	Face not found on the current solid
En cliquant une face, ajouter aussi ses voisines reliées par des arêtes lisses	When clicking a face, also add its neighbors connected by smooth edges
Angle invalide : il doit être compris entre −90 et 90° (exclus), non nul — un angle négatif inverse le sens	Invalid angle: it must be between −90 and 90° (excluded), nonzero — a negative angle reverses the direction
Inverser le sens de démoulage	Reverse the pull direction
Chaque face retenue doit TOUCHER le plan neutre : elle pivote de cet angle autour de sa ligne d'intersection avec lui, pour ne plus coincer au démontage du moule. Une face parallèle au plan neutre est refusée (pivot dégénéré)	Each kept face must TOUCH the neutral plane: it pivots by this angle around its line of intersection with it, so it no longer jams when the mold is opened. A face parallel to the neutral plane is refused (degenerate pivot)
Dépouillage : cliquez d'abord la face de référence	Draft: first click the reference face
Dépouillage : retenez au moins une face à dépouiller	Draft: keep at least one face to draft
Dépouillage : angle hors bornes (−90 ; 90), non nul	Draft: angle out of range (−90 ; 90), nonzero
Dépouillage mis à jour : {}	Draft updated: {}
Dépouillage créé : {}. Modifiez l'angle dans ses propriétés, ou re-sélectionnez les faces	Draft created: {}. Change the angle in its properties, or reselect the faces
Normale (1 mm)	Normal (1 mm)
Fine (0,5 mm, plus lent)	Fine (0.5 mm, slower)
Coque soufflée · paroi {} mm · creux de {} mm enjambés	Blown shell · wall {} mm · {} mm hollows spanned
Peau soufflée {} mm · creux de {} mm enjambés{}	Blown skin {} mm · {} mm hollows spanned{}
bloc plein	solid block
aucune peau (distance trop faible ?)	no skin (distance too small?)
bord de la peau impossible	skin edge impossible
arête du bord impossible	edge of the rim impossible
face de la peau impossible	skin face impossible
îlot du creux impossible	hollow island impossible
face du dessus impossible	top face impossible
aucun creux (pièce trop mince pour cette paroi ?)	no hollow (part too thin for this wall?)
face poussée impossible à percer	pushed face impossible to pierce
peau non refermée	skin not closed
la face poussée doit être plane	the pushed face must be planar
distance nulle	zero distance
la face poussée est percée : choisissez une face pleine	the pushed face is pierced: choose a solid face
aucune face poussée — choisissez la face d'où part le souffle	no pushed face — choose the face the blow starts from
la face poussée n'est plus retrouvée — la pièce a changé, re-choisissez-la	the pushed face is no longer found — the part has changed, choose it again
coque : la pièce doit rester sous le plan de la face poussée, sans trou dans cette face — essayez « Bloc plein »)	shell: the part must stay below the plane of the pushed face, with no hole in that face — try “Solid block”)
coque soufflée impossible — {}	blown shell impossible — {}
{}Face poussée : centre ({}) mm — re-cliquez pour en changer	{}Pushed face: center ({}) mm — click again to change it
Cliquez la face plane d'où part le souffle (par ex. le dessus de la barquette)	Click the planar face the blow starts from (e.g. the top of the tray)
Vers l'intérieur (creuser)	Inward (hollow out)
Vers l'extérieur (peau autour)	Outward (skin around)
La face s'enfonce dans la pièce jusqu'à la distance de l'extérieur, qui reste tel quel	The face sinks into the part down to the distance from the outside, which stays as is
Une peau lisse se forme autour de la pièce, à la distance donnée	A smooth skin forms around the part, at the given distance
Valeur invalide : strictement positive (ex. 5)	Invalid value: strictly positive (e.g. 5)
Creux enjambés (mm)	Hollows spanned (mm)
Largeur invalide : 0 ou plus (ex. 20)	Invalid width: 0 or more (e.g. 20)
La face poussée descend dans la pièce et s'arrête partout à cette distance de l'extérieur. Creux enjambés = force du souffle : la face ne descend pas dans les poches plus étroites que cette largeur (petit = elle suit tout, grand = elle reste tendue)	The pushed face sinks into the part and stops everywhere at this distance from the outside. Hollows spanned = blow strength: the face does not sink into pockets narrower than this width (small = it follows everything, large = it stays taut)
Creux enjambés = force du souffle : les creux plus étroits que cette largeur sont enjambés, les plus larges suivis et arrondis. Petit = peau plaquée, grand = peau tendue, 0 = parallèle exacte	Hollows spanned = blow strength: hollows narrower than this width are spanned, wider ones are followed and rounded. Small = skin hugging, large = taut skin, 0 = exact parallel
Lissage (mm)	Smoothing (mm)
Lissage invalide : de 0 à 20 mm (ex. 3)	Invalid smoothing: 0 to 20 mm (e.g. 3)
Lissage = arrondit les plis pour une surface plus douce ; la paroi ne descend jamais sous la valeur demandée (elle peut gagner quelques dixièmes). 0 = sans lissage	Smoothing = rounds the folds for a softer surface; the wall never goes below the requested value (it may gain a few tenths). 0 = no smoothing
Précision	Accuracy
Coque (pièce creusée)	Shell (hollowed part)
Bloc plein	Solid block
Le calcul se fait vu depuis la face poussée (pas sous les contre-dépouilles). Aperçu au pas de 2 mm. Précision normale : distance tenue à quelques dixièmes sur les parois en pente, ±1,2 mm le long d'une paroi verticale ; fine : moitié moins, calcul environ 4 fois plus long	The computation is done as seen from the pushed face (not under undercuts). Preview at 2 mm step. Normal accuracy: distance held to a few tenths on sloped walls, ±1.2 mm along a vertical wall; fine: half that, computation about 4 times longer
Coque soufflée : cliquez d'abord la face d'où part le souffle	Blown shell: first click the face the blow starts from
Coque soufflée : distance hors bornes (> 0)	Blown shell: distance out of range (> 0)
Coque soufflée : voir ⚠ dans l'arbre	Blown shell: see ⚠ in the tree
Coque soufflée mise à jour : {}	Blown shell updated: {}
Coque soufflée : fonction introuvable	Blown shell: feature not found
Coque soufflée créée : {}. Réglages modifiables dans ses propriétés	Blown shell created: {}. Settings editable in its properties
Coque soufflée	Blown shell
la face poussée n'est plus retrouvée : re-choisissez-la	the pushed face is no longer found: choose it again
Face poussée : centre ({}) mm	Pushed face: center ({}) mm
sens de la poussée	push direction
Pousser la face	Push the face
précision	accuracy
coque creuse	hollow shell
Coché : pièce et peau ne font qu'un bloc. Décoché : la coque seule, la pièce creusée dedans	Checked: part and skin form a single block. Unchecked: the shell alone, the part hollowed inside
La face poussée descend dans la pièce jusqu'à la paroi demandée de l'extérieur, qui reste tel quel. Creux enjambés = force du souffle : petit, elle suit tout ; grand, elle reste tendue	The pushed face sinks into the part down to the requested wall from the outside, which stays as is. Hollows spanned = blow strength: small, it follows everything; large, it stays taut
Creux enjambés = force du souffle : petit, la peau est plaquée et descend dans les creux ; grand, elle reste tendue et passe par-dessus	Hollows spanned = blow strength: small, the skin hugs and sinks into the hollows; large, it stays taut and passes over them
Changer la face poussée	Change the pushed face
Évider le solide (paroi mince) : retirez des faces, gardez une épaisseur	Hollow out the solid (thin wall): remove faces, keep a thickness
Coque soufflée : {}	Blown shell: {}
Aperçu coque (non validé)	Shell preview (not confirmed)
Coque : solide exact indisponible (OCCT non chargé ou aucun volume)	Shell: exact solid unavailable (OCCT not loaded or no volume)
Coque : recalcul du solide	Shell: recomputing the solid
Coque : recalcul impossible	Shell: recompute impossible
Cliquez d'autres faces à supprimer (re-clic = retirer), puis	Click other faces to delete (click again = remove), then
Prendre un autre outil valide aussi	Taking another tool also confirms
Re-cliquez les faces à retirer pour en ajouter ou en retirer, ajustez l'épaisseur, puis	Click the faces to remove again to add or remove them, adjust the thickness, then
faces à retirer	faces to remove
les ouvertures — re-clic = retirer), saisissez l	the openings — click again = remove), enter the
de paroi puis	of the wall, then
{} : cliquez une face du solide exact	{}: click a face of the exact solid
{} face(s) à supprimer — Valider (Entrée) ou Échap pour annuler	{} face(s) to delete — Confirm (Enter) or Esc to cancel
Aucune face retenue : cliquez les faces à supprimer, ou Échap pour annuler	No face kept: click the faces to delete, or Esc to cancel
Face poussée choisie — réglez distance et creux enjambés, puis Appliquer	Pushed face chosen — set the distance and hollows spanned, then Apply
Cliquez la face plane d'où part le souffle	Click the planar face the blow starts from
{} face(s) à retirer retenue(s) — saisissez l'épaisseur puis Appliquer	{} face(s) to remove kept — enter the thickness then Apply
Aucune face retenue : cliquez les faces à retirer (les ouvertures), ou Échap pour annuler	No face kept: click the faces to remove (the openings), or Esc to cancel
Édition de la suppression de face	Editing the face deletion
Édition de la coque	Editing the shell
Évidage	Hollowing
Soufflée	Blown
Creuser la pièce : paroi d'épaisseur constante à l'intérieur	Hollow out the part: constant-thickness wall inside
Peau lisse autour de la pièce, comme une feuille soufflée sur elle depuis une face	Smooth skin around the part, like a sheet blown over it from a face
Cliquez la	Click the
d'où part le souffle, réglez la	the blow starts from, set the
et les	and the
creux enjambés	hollows spanned
{}Centre ({}) mm — {}	{}Center ({}) mm — {}
sera supprimée	will be deleted
sera retirée (ouverture)	will be removed (opening)
Cliquez les faces à supprimer dans la vue 3D	Click the faces to delete in the 3D view
Cliquez les faces à retirer dans la vue 3D : ce sont les ouvertures du bac/boîtier	Click the faces to remove in the 3D view: they are the openings of the tray/housing
Les faces voisines sont prolongées jusqu'à se rejoindre. Si elles partent hors de la pièce, ajoutez aussi ces voisines à la suppression	The neighboring faces are extended until they meet. If they run out of the part, also add these neighbors to the deletion
Épaisseur invalide : strictement positive (ex. 2)	Invalid thickness: strictly positive (e.g. 2)
L'intérieur est creusé de cette épaisseur sous chaque face conservée. Une paroi plus épaisse que la plus petite dimension de la pièce est refusée par le moteur	The inside is hollowed by this thickness under each kept face. A wall thicker than the smallest dimension of the part is refused by the engine
Coque : retenez au moins une face à retirer (l'ouverture)	Shell: keep at least one face to remove (the opening)
Coque : épaisseur hors bornes (> 0)	Shell: thickness out of range (> 0)
Coque mise à jour : {}	Shell updated: {}
Coque créée : {}. Épaisseur modifiable dans ses propriétés, ou re-sélectionnez les faces	Shell created: {}. Thickness editable in its properties, or reselect the faces
Suppression de face : retenez au moins une face (ou supprimez la fonction dans l'arbre)	Face deletion: keep at least one face (or delete the feature in the tree)
{} : calcul en cours… (abandon au bout de {} s)	{}: computing… (giving up after {} s)
Suppression de face : le noyau n'a pas pu refermer le solide — voir ⚠ dans l'arbre (Ctrl+Z pour annuler)	Face deletion: the kernel could not close the solid again — see ⚠ in the tree (Ctrl+Z to undo)
{} : mise à jour enregistrée	{}: update saved
Suppression de face : fonction introuvable	Face deletion: feature not found
aucune face plane	no planar face
des pièces séparées ont été réunies après la tôlerie : dépliez avant de les souder	separate parts were joined after the sheet metal: flatten before welding them
Parois	Walls
la tôle est refermée sur elle-même : fendez une arête	the sheet is closed on itself: split an edge
une fois à plat, deux morceaux se recouvrent : fendez une autre arête	once flat, two pieces overlap: split another edge
contour introuvable	outline not found
contour du déplié ouvert	flat pattern outline open
{}Ep. {} mm - flan {} - K {}	{}Thk. {} mm - blank {} - K {}
solide non calculé : cliquez « Régénérer »	solid not computed: click “Regenerate”
Déplié : la pièce n'a pas de tôlerie. Faites-la d'abord en CAO (Modifier → Tôlerie)	Flat pattern: the part has no sheet metal. Make it first in CAD (Modify → Sheet metal)
Déplié	Flat pattern
Tôlerie	Sheet metal
Plis	Bends
Facteur K	K factor
Bleu	Blue
pli vers vous	bend toward you
pli vers l'arrière (vu du côté de la face choisie)	bend toward the back (seen from the chosen face side)
Pièces	Parts
Flan	Blank
Déplié impossible	Flat pattern impossible
Ensemble	Whole
Déplié exporté : {}	Flat pattern exported: {}
Fichier pour la découpe : contour, trous et lignes de pli sur des calques séparés	File for cutting: outline, holes and bend lines on separate layers
Plan du déplié seul	Flat pattern drawing only
Ce dessin uniquement, sur sa propre planche ; il suit la pièce	This drawing only, on its own sheet; it follows the part
Un plan par pièce	One drawing per part
Une planche pour chaque pièce	One sheet for each part
Ajouter à la planche	Add to the sheet
Ajoute le déplié à la planche en cours, avec les autres vues ; il suit la pièce	Adds the flat pattern to the current sheet, with the other views; it follows the part
Transformer la forme 3D en tôle pliée, et obtenir son déplié	Turn the 3D shape into bent sheet metal, and get its flat pattern
faces à laisser ouvertes	faces to leave open
re-clic = gardée). Un clic sur une	click again = kept). A click on a
la plie (bleu) ou la fend (orange)	bends it (blue) or splits it (orange)
face qui reste à plat	face that stays flat
le fond)	the bottom)
Aperçu tôlerie (non validé)	Sheet metal preview (not confirmed)
Tôlerie : cliquez une face de la pièce	Sheet metal: click a face of the part
Tôlerie : la face qui reste à plat doit être plane	Sheet metal: the face that stays flat must be planar
Tôlerie : cette face est sur un autre corps	Sheet metal: this face is on another body
C'est la face qui reste à plat. Bouton « Changer » dans le panneau pour en choisir une autre	This is the face that stays flat. “Change” button in the panel to choose another
Le fond est détaché : ce bord ne peut pas être plié. « Fond : attaché aux parois » pour le plier	The bottom is detached: this edge cannot be bent. “Bottom: attached to walls” to bend it
Arête laissée {} : {}	Edge left {}: {}
pliée	bent
Tôlerie : {}	Sheet metal: {}
Parois et fond	Walls and bottom
Toutes les fentes	All splits
Longueur dents (mm)	Tab length (mm)
Longueur de dent invalide : 5 ou plus (15 à 20 le plus souvent)	Invalid tab length: 5 or more (15 to 20 most often)
Écart des dents (mm)	Tab spacing (mm)
Écart invalide : 5 ou plus (15 à 20 le plus souvent)	Invalid spacing: 5 or more (15 to 20 most often)
Attaché : le fond tient aux parois par au moins un pli. Détaché : le fond est une pièce à part, tout son tour est fendu	Attached: the bottom is held to the walls by at least one bend. Detached: the bottom is a separate part, its whole perimeter is split
Attaché aux parois	Attached to walls
Détaché (à part)	Detached (separate)
Parois en	Walls in
Nombre de pièces pour les parois. La coupe est placée pour des pièces de tailles proches ; cliquez une arête pour couper ailleurs	Number of parts for the walls. The cut is placed for parts of similar sizes; click an edge to cut elsewhere
Dents d'assemblage	Assembly tabs
Les bords fendus s'emboîtent : les dents de l'un entrent dans les creux de l'autre, avec le jeu des fentes tout autour. Les pièces se placent seules avant soudure	The split edges interlock: the tabs of one go into the notches of the other, with the split clearance all around. The parts position themselves before welding
Retrait soudure (mm)	Weld setback (mm)
Retrait invalide : entre 0 et l'épaisseur (demi-épaisseur le plus souvent)	Invalid setback: between 0 and the thickness (half the thickness most often)
Épaisseur invalide : plus grande que 0 (ex. 2)	Invalid thickness: greater than 0 (e.g. 2)
Rayon intérieur (mm)	Inside radius (mm)
Rayon invalide : 0 ou plus (ex. 2)	Invalid radius: 0 or more (e.g. 2)
Jeu des fentes (mm)	Split clearance (mm)
Jeu invalide : 0 ou plus (ex. 0,2)	Invalid clearance: 0 or more (e.g. 0.2)
Facteur K invalide : entre 0 et 1 (0,44 le plus souvent)	Invalid K factor: between 0 and 1 (0.44 most often)
Place de la ligne qui ne s'allonge pas au pliage, dans l'épaisseur : 0,44 pour la plupart des tôles pliées à la presse. Ne change que le déplié	Position of the line that does not lengthen when bending, within the thickness: 0.44 for most press-brake sheet. Only changes the flat pattern
Écart laissé entre deux bords fendus, et autour de chaque dent d'assemblage	Gap left between two split edges, and around each assembly tab
Le bout de toutes les dents s'arrête en retrait du dehors de l'autre tôle, pour loger le cordon de soudure. Demi-épaisseur si vous n'y touchez pas	The tip of all tabs stops set back from the outside of the other sheet, to hold the weld bead. Half the thickness if you do not touch it
Édition de la tôlerie	Editing the sheet metal
1. Cliquez la face qui reste à plat (le fond de la pièce)	1. Click the face that stays flat (the bottom of the part)
{}Face à plat	{}Flat face
Choisir une autre face à plat	Choose another flat face
Faces ouvertes : {}	Open faces: {}
Garder toutes les faces	Keep all faces
Plis : {} · arêtes fendues : {}	Bends: {} · split edges: {}
Montrer une autre façon de plier la pièce	Show another way to bend the part
Arêtes choisies à la main : {}	Edges chosen by hand: {}
Revenir au choix automatique	Back to automatic choice
Pièce déjà en tôle{}	Part already sheet metal{}
Coché : la pièce est déjà mince, on garde son épaisseur. Décoché : on la traite comme une forme pleine	Checked: the part is already thin, its thickness is kept. Unchecked: it is treated as a solid shape
Bleu = plié, orange = fendu, rouge = ouvert. L'extérieur de la pièce ne bouge pas	Blue = bent, orange = split, red = open. The outside of the part does not move
Tôlerie : cliquez d'abord la face qui reste à plat	Sheet metal: first click the face that stays flat
Tôlerie : fonction introuvable	Sheet metal: feature not found
Tôlerie faite. « Déplié » dans le panneau montre la tôle à plat	Sheet metal done. “Flat pattern” in the panel shows the sheet flat
une face choisie n'est plus retrouvée : « Faces et arêtes » pour la reprendre	a chosen face is no longer found: “Faces and edges” to take it again
Pièce déjà en tôle de {} mm	Part already sheet metal, {} mm
Faces et arêtes	Faces and edges
Voir la tôle à plat, l'exporter en DXF ou la mettre au plan	See the sheet flat, export it as DXF or put it in the drawing
Reprendre la face à plat, les faces ouvertes, les arêtes pliées et fendues	Take back the flat face, the open faces, the bent and split edges
Tôlerie · ép. {} mm · R {}	Sheet metal · thk. {} mm · R {}
cette face n'est ni plane ni un pli droit : cliquez-la pour la laisser ouverte	this face is neither planar nor a straight bend: click it to leave it open
cette face arrondie ne mène à aucune face plane (tôle roulée, pas encore dépliable) : laissez-la ouverte	this rounded face leads to no planar face (rolled sheet, not yet flattenable): leave it open
cette face courbe ne se déplie pas : cliquez-la pour la laisser ouverte	this curved face cannot be flattened: click it to leave it open
cette face courbe n'est pas un pli entre deux faces planes : cliquez-la pour la laisser ouverte	this curved face is not a bend between two planar faces: click it to leave it open
une face ne tient plus à rien : gardez au moins un pli pour elle	a face is no longer attached to anything: keep at least one bend for it
pas la place de plier {} : réduisez le rayon ou l'épaisseur	no room to bend {}: reduce the radius or the thickness
contour trop petit pour ce pli : réduisez le rayon ou l'épaisseur	outline too small for this bend: reduce the radius or the thickness
la face qui reste à plat n'est pas retrouvée : cliquez-la à nouveau	the face that stays flat is not found: click it again
la face qui reste à plat doit être plane	the face that stays flat must be planar
cette face est un chant (l'épaisseur de la tôle) : cliquez une grande face de la pièce	this face is an edge face (the sheet thickness): click a large face of the part
épaisseur nulle	zero thickness
la face qui reste à plat ne peut pas être ouverte	the face that stays flat cannot be open
les dents demandent un jeu : 0,2 mm le plus souvent	the tabs need a clearance: 0.2 mm most often
pli trop fermé entre ces deux faces	bend too tight between these two faces
un trou est trop près d'un pli ou d'une fente : éloignez-le, ou percez-le après la tôlerie	a hole is too close to a bend or a split: move it away, or drill it after the sheet metal
pas la place de plier entre ces deux faces : réduisez le rayon ou l'épaisseur	no room to bend between these two faces: reduce the radius or the thickness
l'arrondi de ce pli (R {}) est plus petit que l'épaisseur	the round of this bend (R {}) is smaller than the thickness
contour de tôle ouvert	sheet outline open
face de tôle impossible	sheet face impossible
épaisseur de tôle impossible	sheet thickness impossible
une fois à plat, deux morceaux se recouvrent : fendez une autre arête ou laissez une face ouverte	once flat, two pieces overlap: split another edge or leave a face open
ce pli arrondi est percé ou découpé : percez-le après la tôlerie	this rounded bend is pierced or cut: drill it after the sheet metal
les volets se touchent une fois pliés : augmentez le jeu des fentes ou réduisez le rayon	the flaps touch each other once bent: increase the split clearance or reduce the radius
{} face(s) ouverte(s) introuvable(s) sur la pièce courante	{} open face(s) not found on the current part
tôlerie impossible — {}	sheet metal impossible — {}
Fraise D10	End mill D10
Fraise D6	End mill D6
Boule D8	Ball D8
Torique D25 R2	Bull nose D25 R2
Fraise D{}	End mill D{}
Fraise 3 tailles	Side cutter
Boule	Ball end mill
Torique	Bull nose
Foret	Drill
Foret à pointer	Spot drill
Foret à centrer	Center drill
Taraud	Tap
Alésoir	Reamer
Fraise à chanfreiner	Chamfer mill
Fraise à fileter	Thread mill
Cylindrique	Cylindrical
corps choisi comme brut	body chosen as stock
Haut du brut	Stock top
Fond du brut	Stock bottom
Haut du modèle	Model top
Bas du modèle	Model bottom
Haut du bridage	Clamping top
Bas du bridage	Clamping bottom
Sélection (face)	Selection (face)
Origine (absolue)	Origin (absolute)
Le plus élevé des deux	The higher of the two
Le plus bas des deux	The lower of the two
empreinte du SOLIDE differente ({} -> {})	SOLID fingerprint different ({} -> {})
cle differente	different key
corps {} disparu	body {} gone
corps {} : {} -> {} sommets	body {}: {} -> {} vertices
corps {} : memes sommets, coordonnees differentes ({} -> {})	body {}: same vertices, different coordinates ({} -> {})
corps {} apparue	body {} appeared
trace ecrite par un ancien moteur ({})	toolpath written by an old engine ({})
cle differente : outil / parametres / SOLIDE modifies	different key: tool / parameters / SOLID modified
jamais generate ici (ou cache purge)	never generated here (or cache purged)
entree de cache illisible	unreadable cache entry
sans detail	no detail
modèle · {}	model · {}
multicœur] {} indisponible	multicore] {} unavailable
posage introuvable	setup not found
opération introuvable	operation not found
aucun parcours rangé	no toolpath stored
opération inconnue	unknown operation
carte muette	GPU silent
carte perdue : {}	GPU lost: {}
{} move(s) de coupe sous le brut (Zmin {} < fond du brut {})	{} cutting move(s) below the stock (Zmin {} < stock bottom {})
3+2 (B{} C{}) : {} = machine 3 axes — indexation IGNORÉE : B/C non commandés, programme émis en 3 axes (la pièce ne sera PAS inclinée). Remettre 3 axes ou exporter sur Siemens	3+2 (B{} C{}): {} = 3-axis machine — indexing IGNORED: B/C not commanded, program output in 3 axes (the part will NOT be tilted). Switch back to 3 axes or export to Siemens
CONTRÔLE DE LA PIÈCE — la fraise entre dans la pièce : {}	PART CHECK — the cutter enters the part: {}
{} opération(s) : limite « chaîne »/« esquisse »/îlot/Z obsolète (arêtes du modèle non retrouvées ou esquisse modifiée) — re-sélectionner / re-choisir avant export	{} operation(s): “chain”/“sketch”/island/Z limit obsolete (model edges not found or sketch modified) — reselect / rechoose before export
{} - ConceptCAD FAO {} - {} - {})	{} - ConceptCAD CAM {} - {} - {})
ConceptCAD FAO {} — {} — {}	ConceptCAD CAM {} — {} — {}
3+2 : B{} C{} demandé — machine 3 axes : B/C NON commandés, usinage à plat (voir avertissement)	3+2: B{} C{} requested — 3-axis machine: B/C NOT commanded, flat machining (see warning)
OUTIL T{} D{} S{} F{}	TOOL T{} D{} S{} F{}
3+2 : B{} C{} demandé — machine 3 axes : B/C NON commandés	3+2: B{} C{} requested — 3-axis machine: B/C NOT commanded
Repère d'opération incliné : {} = machine 3 axes — orientation B/C ignorée à l'export	Tilted operation coordinate system: {} = 3-axis machine — B/C orientation ignored on export
désactivée)	disabled)
îlot]{}	island]{}
Surfaçage Z={}	Facing Z={}
Poche adaptative {} -> {}	Adaptive pocket {} -> {}
{} arêtes	{} edges
bord à sélectionner)	edge to select)
ébavurage	deburring
arêtes à sélectionner)	edges to select)
Contour 3 tailles {}rainure {} -> {}	Side cutter contour {}slot {} -> {}
profil à sélectionner)	profile to select)
Finition du contour	Contour finishing
Perçage {} trou(s) {} -> {}	Drilling {} hole(s) {} -> {}
Finition de l'ébauche 3D {} -> {}	3D roughing finish {} -> {}
parois + fond	walls + floor
Ébauche 3D {} -> {} ap {}	3D roughing {} -> {} ap {}
Finition pas {}	Finishing step {}
Géodésique pas {} ({}){}	Geodesic step {} ({}){}
faces à choisir	faces to choose
Parcours en cours de calcul	Toolpath being computed
FAO : le solide exact n'est pas encore en place (rejeu en cours) — régénération automatique à la fin du rejeu	CAM: the exact solid is not in place yet (replay in progress) — automatic regeneration when the replay ends
FAO : {} points de parcours.{}	CAM: {} toolpath points.{}
Aucune trajectoire	No toolpath
FAO : génération sur {} cœur{}, {}/{} opération{} terminée{}	CAM: generating on {} core{}, {}/{} operation{} done{}
FAO : génération {}/{}	CAM: generating {}/{}
FAO : posage « {} » ({}/{}), {}	CAM: setup “{}” ({}/{}), {}
{}/{} opération{} sur {} cœur{}	{}/{} operation{} on {} core{}
génération {}/{}	generating {}/{}
FAO : affichage	CAM: display
Fagor 8065 T (tour)	Fagor 8065 T (lathe)
Siemens 840D T (tour)	Siemens 840D T (lathe)
masquée	hidden
Entrée (rampe, hélice, plongée)	Lead-in (ramp, helix, plunge)
Sortie	Lead-out
Liaison au contact	Contact link
Retour à l'avance de liaison	Return to link feed
Rapide	Rapid
Remontée	Retract
Autres opérations	Other operations
Rapides	Rapids
FAO : matière simulée en {}	CAM: material simulated in {}
Quitter l'usinage	Exit machining
Usinage	Machining
Mode lecture usinage actif : sortir du mode (aussi Échap ou ✕ de la barre) — ré-affiche les traces, retire l'outil, le brut et la matière	Machining playback mode active: leave the mode (also Esc or ✕ of the bar) — shows the paths again, removes the tool, stock and material
Viewer d'usinage : cache les traces, fait apparaître le brut, anime l'outil le long du parcours — barre ▶ ⏸ ⏹ ✕ en bas de la vue (Échap pour sortir)	Machining viewer: hides the paths, shows the stock, animates the tool along the toolpath — ▶ ⏸ ⏹ ✕ bar at the bottom of the view (Esc to exit)
matière	material
réel	real
Rendu « lisse » : physique réelle (profil de fraise, carve R2, brut au corps) + surface DOUCE (heightfield continu, nœuds moyennés) — clic = revenir au rendu « réel »	“Smooth” render: real physics (cutter profile, R2 carve, body stock) + SOFT surface (continuous heightfield, averaged nodes) — click = back to “real” render
Rendu « forme réelle » : profil de fraise (torique/boule), carve au rayon d'arête (arrondi R2 au bas des parois), surface NETTE aux cotes exactes et brut au corps réel — clic = basculer vers « lisse »	“Real shape” render: cutter profile (bull nose/ball), carve at the edge radius (R2 round at the bottom of walls), SHARP surface at exact dimensions and stock at the real body — click = switch to “smooth”
FAO : rendu {}	CAM: render {}
forme réelle — surface NETTE aux cotes exactes	real shape — SHARP surface at exact dimensions
lisse — physique réelle + surface DOUCE (heightfield)	smooth — real physics + SOFT surface (heightfield)
simple historique	simple history
FAO : finesse du détail = {} (grille {} colonnes, outil {} segments)	CAM: detail fineness = {} ({} column grid, tool {} segments)
FAO : aucune trajectoire à jouer — vérifiez le brut et activez au moins une opération	CAM: no toolpath to play — check the stock and enable at least one operation
Usinage : ouverture impossible ({})	Machining: cannot open ({})
FAO : mode lecture usinage quitté — traces ré-affichées, outil et brut retirés	CAM: machining playback mode exited — paths shown again, tool and stock removed
FAO : lecture usinage en cours (Échap ou ✕ pour sortir).{}	CAM: machining playback in progress (Esc or ✕ to exit).{}
FAO : régénération en cours — la lecture démarre dès qu'elle est finie	CAM: regeneration in progress — playback starts as soon as it is done
FAO : calcul du parcours sur un autre cœur avant la lecture	CAM: computing the toolpath on another core before playback
FAO : calcul avant la lecture, {}/{} opération{} sur {} cœur{}	CAM: computing before playback, {}/{} operation{} on {} core{}
Lecture — en fin de parcours : pause automatique	Playback — at the end of the toolpath: automatic pause
Stop : revient au début du parcours	Stop: back to the start of the toolpath
Quitter le mode lecture : ré-affiche les traces, retire l'outil, le brut et la matière (Échap aussi)	Exit playback mode: shows the paths again, removes the tool, stock and material (Esc too)
FAO : mode lecture usinage quitté	CAM: machining playback mode exited
Contrôle des collisions : rejoue tout le posage et cherche où le porte-outil (ou une queue plus grosse que l'outil) entre dans la matière. Un repère rouge marque chaque contact ; recliquer amène la simulation au contact suivant	Collision check: replays the whole setup and looks for where the tool holder (or a shank larger than the tool) enters the material. A red marker shows each contact; click again to bring the simulation to the next contact
Matière usinée ON : la matière disparaît sous l'outil (toggle)	Machined material ON: the material disappears under the tool (toggle)
Finesse du détail : grille de matière + maillage de l'outil (bas = rapide, haut = fin)	Detail fineness: material grid + tool mesh (low = fast, high = fine)
Aspect de la matière simulée : beige (historique) ou aluminium	Look of the simulated material: beige (history) or aluminum
Moteur de simulation de la matière : cartes de hauteurs (défaut), tri-dexel ou champ de distance (essai, palier 3)	Material simulation engine: height maps (default), tri-dexel or distance field (trial, stage 3)
couleur par outil	color by tool
Couleur par outil : chaque surface taillée prend la couleur de l'outil qui l'a taillée en dernier ; la matière jamais touchée garde son aspect. Légende en bas à gauche	Color by tool: each cut surface takes the color of the tool that cut it last; material never touched keeps its look. Legend at the bottom left
corps pièce	part bodies
Corps de pièce : masque les corps 3D pendant la lecture — le brut (boîte ou fantôme) et la matière restent visibles (case cochée)	Part bodies: hides the 3D bodies during playback — the stock (box or ghost) and material stay visible (box checked)
corps outil	tool body
Corps de l'outil : masque le mandrin gris au-dessus de la fraise — la fraise seule reste visible	Tool body: hides the gray holder above the cutter — the cutter alone stays visible
Brut d'origine : masque le fantôme jaune translucide du brut — la matière usinée reste visible	Original stock: hides the translucent yellow ghost of the stock — the machined material stays visible
Vitesse de lecture (× temps réel)	Playback speed (× real time)
Collisions : aucune — le porte-outil et la queue ne touchent jamais la matière, aucun rapide dans la matière	Collisions: none — the tool holder and shank never touch the material, no rapid in the material
n° {} « {} » T{} : {} dans la matière de {} mm{}	no. {} “{}” T{}: {} in the material by {} mm{}
en rapide)	in rapid)
inclinée, à confirmer)	tilted, to be confirmed)
Collision sur {} opération(s) — {}	Collision on {} operation(s) — {}
Collisions : contrôle du porte-outil en cours	Collisions: tool holder check in progress
recliquez pour aller au contact	click again to go to the contact
Collision {}/{} — opération n° {} « {} » : {} entre dans la matière ({} mm au pire)	Collision {}/{} — operation no. {} “{}”: {} enters the material ({} mm at worst)
le porte-outil	the tool holder
la fraise (en rapide)	the cutter (in rapid)
la queue	the shank
Collisions : contrôle impossible ({})	Collisions: check impossible ({})
0 collision	0 collisions
n° {} « {} » : {} dans la pièce (jusqu'à {} mm{})	no. {} “{}”: {} in the part (up to {} mm{})
copie de répétition	pattern copy
{} passage(s) de coupe	{} cutting pass(es)
{} rapide(s) ou liaison(s)	{} rapid(s) or link(s)
en X{} Y{} Z{}	at X{} Y{} Z{}
Couleur par outil	Color by tool
FAO : moteur {}	CAM: engine {}
Simulation, moteur {} : pas {} mm, {} k {}, {}, taille {} s + maillage {} s, ~{} Mo	Simulation, engine {}: step {} mm, {} k {}, {}, size {} s + mesh {} s, ~{} MB
échantillons	samples
taille et rendu GPU	size and GPU render
rendu GPU{}	GPU render{}
{} k facettes)	{} k facets)
lancer de rayons)	ray casting)
Bord de la poche	Pocket boundary
{} arête(s), boucle {} · fond détecté {}	{} edge(s), loop {} · floor detected {}
refermée	closed
aucun bord — cliquez les arêtes du bord de la poche	no boundary — click the edges of the pocket boundary
Sélectionner le bord	Select the boundary
Cliquez les arêtes qui entourent la poche (bord haut ou fond) : la poche est vidée à l'intérieur, outil entier dedans, jusqu'au fond. Les bossages intérieurs sont des îlots automatiques (matière du solide)	Click the edges surrounding the pocket (top edge or floor): the pocket is cleared inside, full tool inside, down to the floor. Inner bosses are automatic islands (solid material)
Modèle modifié : arêtes du bord non retrouvées — boucle inchangée (obsolète), re-sélectionnez le bord	Model modified: boundary edges not found — loop unchanged (obsolete), reselect the boundary
Surfaçage	Facing
Découpe 3 tailles	Side cutter cut
Poches-îlots	Pocket-islands
Trochoïdal	Trochoidal
Finition parois	Wall finishing
Ébauche 3D	3D roughing
Finition 3D	3D finishing
Géodésique	Geodesic
Fraisage auto	Auto milling
Chanfreins auto	Auto chamfers
Rejeu exact en cours : le corps affiche vient du cache local (sans solide). La lecture et la generation attendent la fin du rejeu — quelques secondes	Exact replay in progress: the displayed body comes from the local cache (no solid). Playback and generation wait for the replay to finish — a few seconds
Lecture du cache en cours : la reponse s affiche dans un instant	Cache read in progress: the answer will appear in a moment
Solide ou maillage indisponible : aucune cle de cache possible pour l instant	Solid or mesh unavailable: no cache key possible for now
Trace conservee mais ecrite par une version ANTERIEURE du moteur ({}) : a regenerer une fois, puis re-enregistrer	Toolpath kept but written by an EARLIER version of the engine ({}): regenerate once, then save again
Trace conservee sous une AUTRE cle ({} points) : {} Cette operation n a pas pu etre servie telle quelle depuis le cache. Remede : « Tout regenerer » une fois, puis re-enregistrer le fichier — la trace reste ensuite valable tant que le solide ne change pas	Toolpath kept under ANOTHER key ({} points): {} This operation could not be served as is from the cache. Remedy: “Regenerate all” once, then save the file again — the toolpath then stays valid as long as the solid does not change
outil, parametres ou SOLIDE modifies depuis la generation	tool, parameters or SOLID modified since generation
Aucune trace enregistree pour cette operation (jamais generate ici, ou cache purge)	No toolpath saved for this operation (never generated here, or cache purged)
Entree de cache illisible : a regenerer une fois	Unreadable cache entry: regenerate once
Aucune trace enregistree pour cette operation sur cette machine (jamais generate ici)	No toolpath saved for this operation on this machine (never generated here)
Trace en memoire sous une autre cle : {}	Toolpath in memory under another key: {}
Parois · contours et îlots	Walls · contours and islands
Finition des parois : un tour du contour et des îlots à chaque fond, en un ou plusieurs paliers en Z ; contours complets ou seulement les manques	Wall finishing: one lap of the contour and islands at each floor, in one or more Z levels; full contours or only the missed areas
Crêtes constantes · offsets des bords	Constant scallop · edge offsets
Parallèle · passes 3D	Parallel · 3D passes
Contours complets	Full contours
Tous les contours de la zone, îlots compris : un tour complet à chaque palier	All the contours of the zone, islands included: a full lap at each level
Seulement les manques	Only missed areas
Les opérations actives placées avant celle-ci sont rejouées : la fraise ne repasse que là où il reste de la matière (coins et petits rayons qu'une fraise plus grosse n'a pas atteints), plus la marge	The active operations placed before this one are replayed: the cutter only passes where material remains (corners and small radii that a larger cutter did not reach), plus the margin
Contours complets, ou finition des manques laissés par les opérations précédentes	Full contours, or finishing of the areas left by previous operations
Brut restant : les opérations actives placées avant celle-ci dans le posage (3+2 compris) sont rejouées ; seules les passes qui enlèvent encore de la matière sont gardées (plus la marge) ; ailleurs, la fraise passe par-dessus en rapide. Case vide : toutes les passes, comme si rien n'avait encore été usiné	Rest stock: the active operations placed before this one in the setup (3+2 included) are replayed; only the passes that still remove material are kept (plus the margin); elsewhere, the cutter passes over in rapid. Box unchecked: all passes, as if nothing had been machined yet
Brut restant : les opérations actives placées avant celle-ci dans le posage (3+2 compris) sont rejouées ; la poche ne vide que la matière qui reste (coins, recoins et canaux qu'une fraise plus grosse n'a pas atteints) et ne refait les tours des parois et des îlots que là où il reste quelque chose. Case vide : la poche part du brut du posage	Rest stock: the active operations placed before this one in the setup (3+2 included) are replayed; the pocket only clears the material that remains (corners, recesses and channels that a larger cutter did not reach) and only redoes the wall and island laps where something remains. Box unchecked: the pocket starts from the setup stock
Brut restant : les opérations actives placées avant celle-ci dans le posage (3+2 compris) sont rejouées ; la finition ne passe que là où il reste de la matière (congés et recoins qu'une fraise plus grosse n'a pas atteints, crêtes trop hautes), plus la marge. Case vide : la finition passe sur toute la zone	Rest stock: the active operations placed before this one in the setup (3+2 included) are replayed; finishing only passes where material remains (fillets and recesses that a larger cutter did not reach, scallops too high), plus the margin. Box unchecked: finishing passes over the whole zone
brut restant	rest stock
Brut restant (opérations précédentes)	Rest stock (previous operations)
Brut du posage	Setup stock
La finition passe sur toute la zone, comme si rien n'avait encore été usiné	Finishing passes over the whole zone, as if nothing had been machined yet
L'ébauche part du brut du posage (boîte, cylindre ou corps), comme si rien n'avait encore été usiné	Roughing starts from the setup stock (box, cylinder or body), as if nothing had been machined yet
Usinage de reprise : les opérations actives placées avant celle-ci dans le posage (3+2 compris) sont rejouées ; {}	Rest machining: the active operations placed before this one in the setup (3+2 included) are replayed; {}
la finition ne passe que là où il reste de la matière (congés et recoins qu'une fraise plus grosse n'a pas atteints, crêtes trop hautes), plus la marge	finishing only passes where material remains (fillets and recesses that a larger cutter did not reach, scallops too high), plus the margin
l'ébauche ne passe que là où il reste de la matière (coins et recoins qu'une fraise plus grosse n'a pas atteints, marches laissées par un pas plus grand)	roughing only passes where material remains (corners and recesses that a larger cutter did not reach, steps left by a larger stepover)
Brut de départ de l'opération	Operation start stock
Ignorer moins de	Ignore less than
Épaisseur de matière restante (mm) que l'opération ne va pas chercher : plus mince, elle est vue comme déjà vidée. {} mm par défaut	Thickness of remaining material (mm) that the operation will not go after: thinner, it is seen as already cleared. {} mm by default
Épaisseur de matière restante (mm) que la finition ne va pas chercher : les crêtes plus basses que cela, laissées par la finition précédente, ne déclenchent pas de passe. {} mm par défaut	Thickness of remaining material (mm) that finishing will not go after: ridges lower than this, left by the previous finishing, do not trigger a pass. {} mm by default
Épaisseur de matière restante (mm) que l'ébauche ne va pas chercher : la surépaisseur laissée par l'opération précédente le long des parois et des fonds ne déclenche pas de passe. 0,25 mm par défaut	Thickness of remaining material (mm) that roughing will not go after: the stock left by the previous operation along walls and floors does not trigger a pass. 0.25 mm by default
Marge	Margin
Les passes continuent sur cette longueur (mm) de part et d'autre de la matière restante, pour se raccorder en douceur à la surface déjà finie. {} mm par défaut	Passes continue over this length (mm) on either side of the remaining material, to blend smoothly into the already finished surface. {} mm by default
Matière enlevée par {} opération{} précédente{} du posage{} : seule la matière qui reste est usinée.{}	Material removed by {} operation{} (previous{}) in the setup{}: only the remaining material is machined.{}
ordre d'usinage par outil)	machining order by tool)
dont {} en 3+2)	of which {} in 3+2)
Carte calculée en {} s, maille {} mm	Map computed in {} s, grid {} mm
Passes gardées : {} % de la longueur	Passes kept: {} % of the length
Ignorer moins de » appliqué : {} mm (au moins le quart de la maille de la carte : plus fin, l'imprécision de la carte relancerait des passes partout)	Ignore less than" applied: {} mm (at least a quarter of the map grid: any finer, the map inaccuracy would restart passes everywhere)
Aucune opération active avant celle-ci dans le posage : le brut restant est le brut du posage	No active operation before this one in the setup: the rest stock is the setup stock
FAO : génération de « {} »	CAM: generating “{}”
FAO : génération de « {} » sur un autre cœur	CAM: generating “{}” on another core
FAO : « {} » régénérée, {} points de parcours	CAM: “{}” regenerated, {} toolpath points
FAO : « {} » régénérée en {}, {} points de parcours	CAM: “{}” regenerated in {}, {} toolpath points
FAO : {} points de parcours, tout régénéré en {}	CAM: {} toolpath points, all regenerated in {}
{} min {} s	{} min {} s
FAO : pièce prête pour le calcul des parcours ({})	CAM: part ready for toolpath calculation ({})
{} Tout régénérer{}	{} Regenerate all{}
Tout régénérer	Regenerate all
{}Ce bouton régénère toutes les opérations des posages non gelés puis ré-affiche les traces (les traces masquées ligne par ligne le RESTENT)	{}This button regenerates all operations of the unfrozen setups, then shows the traces again (traces hidden line by line STAY hidden)
{} opération(s) à régénérer — son triangle ⚠ ne régénère qu'elle	{} operation(s) to regenerate — its ⚠ triangle regenerates only that one
Régénère toutes les opérations des posages non gelés (même celles à jour) puis RÉ-AFFICHE toutes les traces — les traces masquées ligne par ligne ne le sont pas : masquez-les à la main, ligne par ligne	Regenerates all operations of the unfrozen setups (even up-to-date ones), then SHOWS all traces again — traces hidden line by line are not affected: hide them by hand, line by line
Export bloqué : aperçu périmé. Cliquez d'abord sur « Tout régénérer »	Export blocked: preview out of date. Click “Regenerate all” first
Exporte un programme par posage actif (non gelé) : G-code Siemens 840D ou Fagor 8065 (.mpf / .nc). Clic droit sur un posage = son G-code seul	Exports one program per active (unfrozen) setup: Siemens 840D or Fagor 8065 G-code (.mpf / .nc). Right-click a setup = its G-code only
FAO : {} operation(s) sans parcours en memoire ({} points affiches){} — « Tout régénérer » pour les produire	CAM: {} operation(s) without toolpath in memory ({} points shown){} — “Regenerate all” to produce them
FAO : {} points de parcours	CAM: {} toolpath points
bouton « {} »	“{}” button
Cercle · arc tangent	Circle · tangent arc
Rapide sur place, descente en Z à l'ancre, arc tangent sur la passe — défaut	Rapid in place, plunge in Z at the anchor, tangent arc onto the pass — default
Auto · hélice si possible	Auto · helix if possible
Hélice quand le vide fait ≥ 2×Ø, sinon rampe	Helix when the free space is ≥ 2×Ø, otherwise ramp
Hélice · descente circulaire	Helix · circular plunge
Creuse sa place en tournant : il faut un vide d'au moins 2×Ø	Digs its own room while turning: needs a free space of at least 2×Ø
Rampe · descente en biais	Ramp · angled plunge
Descend en avançant le long de la passe : passe partout, plus lent	Descends while advancing along the pass: fits anywhere, slower
Manière de plonger dans la matière — jamais de plongée verticale	How to plunge into the material — never a vertical plunge
Rayon d'entrée	Entry radius
Rayon du cercle d'entrée (mm) : le centre du cercle se place à ce rayon de l'ancre, l'arc arrive en tangence sur la passe. Défaut Ø/4 de l'outil ; 0 = défaut	Radius of the entry circle (mm): the circle center is placed at this radius from the anchor, the arc joins the pass tangentially. Default tool Ø/4; 0 = default
Hélice : descente / tour	Helix: descent / turn
Descente de l'hélice d'entrée à chaque tour (mm). Valeur proposée : 10 % du Ø de l'outil, 0,5 mm au moins ; changez-la à volonté (vide ou 0 = revenir à la valeur proposée)	Descent of the entry helix per turn (mm). Suggested value: 10% of the tool Ø, 0.5 mm at least; change it freely (empty or 0 = back to the suggested value)
Hélice : rayon maxi	Helix: max radius
Rayon maxi de l'hélice d'entrée (mm). Le logiciel prend la plus grande hélice qui tient dans la place libre ; ce réglage la limite (jamais plus grande que la place). 0 = automatique	Maximum radius of the entry helix (mm). The software takes the largest helix that fits in the free space; this setting limits it (never larger than the space). 0 = automatic
Rampe : descente / tour	Ramp: descent / turn
Descente des rampes à chaque tour (mm). Une rampe fait des allers-retours sur le début de sa passe (2 × Ø au plus) : un aller-retour = un tour. Elle finit à son point de départ, à la cote, et la passe repart de là. Valeur proposée : 10 % du Ø de l'outil, 0,5 mm au moins ; changez-la à volonté (vide ou 0 = revenir à la valeur proposée)	Descent of ramps per turn (mm). A ramp goes back and forth over the start of its pass (2 × Ø at most): one back-and-forth = one turn. It ends at its start point, at depth, and the pass resumes from there. Suggested value: 10% of the tool Ø, 0.5 mm at least; change it freely (empty or 0 = back to the suggested value)
Déplier le panneau FAO	Expand the CAM panel
Rabattre le panneau FAO sur la droite	Collapse the CAM panel to the right
FAO : mode lecture usinage quitté (Échap) — traces ré-affichées	CAM: machining playback mode exited (Esc) — traces shown again
Ajouter une opération d'usinage au posage courant — sa fiche s'ouvre dans le panneau de droite	Add a machining operation to the current setup — its card opens in the right panel
Ajouter une opération « {} » au posage courant (puis sa fiche s'ouvre à droite)	Add a “{}” operation to the current setup (its card then opens on the right)
Posage tour : les opérations de fraisage vont dans un posage de fraisage — choisissez-en un dans l'arbre FAO	Lathe setup: milling operations go into a milling setup — choose one in the CAM tree
nouvelle opération « {} »	new “{}” operation
FAO · posages	CAM · setups
Posage	Setup
Nouveau posage (machine, origine, brut propres)	New setup (own machine, origin, stock)
nouveau posage	new setup
Posage tour	Lathe setup
Nouveau posage de tournage : la pièce tourne autour de son axe, outils de tour, programme Fagor 8065 T ou Siemens 840D T	New turning setup: the part rotates around its axis, lathe tools, Fagor 8065 T or Siemens 840D T program
Outils	Tools
Bibliothèque d'outils du posage : fenêtre flottante (Échap ou ✕ pour fermer)	Setup tool library: floating window (Esc or ✕ to close)
Copier les opérations sélectionnées (Ctrl+clic / Maj+clic pour en prendre plusieurs) ou le posage sélectionné en entier — Ctrl+C	Copy the selected operations (Ctrl+click / Shift+click to take several) or the whole selected setup — Ctrl+C
sélectionnez une ou plusieurs opérations, ou un posage, avant de copier	select one or more operations, or a setup, before copying
Coller	Paste
Coller : des opérations dans le posage actif (après l'opération sélectionnée), un posage après le posage actif — Ctrl+V	Paste: operations into the active setup (after the selected operation), a setup after the active setup — Ctrl+V
Exécution	Run
Viewer d'usinage : cache les traces, anime l'outil le long du parcours (Échap pour sortir)	Machining viewer: hides the traces, animates the tool along the toolpath (Esc to exit)
Rapides (jaune) et remontées (magenta) : ✓ bien visibles — ~ fondus (8 %, contexte sans bruit) — ✕ masqués (coupe et entrées seules)	Rapids (yellow) and retracts (magenta): ✓ clearly visible — ~ faded (8%, context without noise) — ✕ hidden (cutting and entries only)
Régénère les trajectoires de tous les posages non gelés (même celles à jour) ; les posages gelés et les opérations désactivées gardent les leurs. Les traces masquées ligne par ligne le restent — masquez-les à la main	Regenerates the toolpaths of all unfrozen setups (even up-to-date ones); frozen setups and disabled operations keep theirs. Traces hidden line by line stay hidden — hide them by hand
Exporter G-code	Export G-code
Replier les opérations de ce posage	Collapse the operations of this setup
Déplier les opérations de ce posage	Expand the operations of this setup
par outil	by tool
par n° d'outil	by tool no.
Clic = fiche du posage dans le panneau droit{}	Click = setup card in the right panel{}
opérations repliées (clic sur la flèche pour les rouvrir)	operations collapsed (click the arrow to reopen them)
Posage GELÉ : ses opérations sont désactivées (clic droit → « Dégeler » rend à chacune son état d'avant) · {}	FROZEN setup: its operations are disabled (right-click → “Unfreeze” gives each one back its previous state) · {}
Clic droit = menu du posage (G-code de ce posage, geler, copier)	Right-click = setup menu (this setup's G-code, freeze, copy)
Clic = fiche dans le panneau droit · double-clic sur le nom = renommer · Ctrl+clic / Maj+clic = plusieurs opérations (Ctrl+C / Ctrl+V, Suppr = supprimer, Ctrl+Z = rétablir){}	Click = card in the right panel · double-click the name = rename · Ctrl+click / Shift+click = several operations (Ctrl+C / Ctrl+V, Del = delete, Ctrl+Z = undo){}
traces masquées dans la 3D (opération toujours active)	traces hidden in 3D (operation still active)
Activer / désactiver (entre dans le G-code)	Enable / disable (included in the G-code)
Posage gelé : dégelez-le (clic droit sur le posage) pour activer ou désactiver cette opération	Frozen setup: unfreeze it (right-click the setup) to enable or disable this operation
posage « {} » gelé — clic droit sur le posage → « Dégeler » d'abord	setup “{}” frozen — right-click the setup → “Unfreeze” first
activer/désactiver « {} »	enable/disable “{}”
Répétée par la répétition n° {} : usinée à la place de la répétition, sur toutes ses copies	Repeated by pattern no. {}: machined in place of the pattern, on all its copies
Ré-afficher les traces de cette opération dans la 3D (le G-code n a jamais changé)	Show this operation's traces in 3D again (the G-code has never changed)
Masquer UNIQUEMENT les traces de cette opération dans la 3D — l opération reste active et exportée	Hide ONLY this operation's traces in 3D — the operation stays active and exported
{} les traces de « {} »	{} the traces of “{}”
ré-afficher	show again
Parcours de cette opération en cours de calcul	Toolpath of this operation being computed
Parcours en cours de calcul (Tout régénérer) : le triangle disparaîtra quand cette opération sera finie	Toolpath being computed (Regenerate all): the triangle will disappear when this operation is done
Parcours à régénérer : CETTE opération a changé. Clic = ne régénérer que cette opération (le bouton « Tout régénérer » régénère tout).{}	Toolpath to regenerate: THIS operation has changed. Click = regenerate only this operation (the “Regenerate all” button regenerates everything).{}
renommer l'opération	rename the operation
Nom de l'opération (arbre, programme) — vide = nom automatique « {} ». Aussi : double-clic sur l'opération dans l'arbre	Operation name (tree, program) — empty = automatic name “{}”. Also: double-click the operation in the tree
renommer « {} »	rename “{}”
Poche à îlots	Pocket with islands
Finition de l'ébauche	Roughing finish
Ébavurage	Deburring
Pointage	Spot drilling
Fraisure boule ({})	Ball countersink ({})
Alésage{} ({})	Bore{} ({})
Alésage fraisé Ø{} ({})	Milled bore Ø{} ({})
Pré-trou d'alésage{} ({})	Bore pilot hole{} ({})
Lamage fraisé{} ({})	Milled counterbore{} ({})
Filetage fraisé{} ({})	Milled thread{} ({})
Fermer la fenêtre (Échap aussi)	Close the window (Esc also)
Bibliothèque d'outils · {}	Tool library · {}
Hauteur de retrait	Retract height
Référence « {} » : valeur = Z de la référence + décalage (mm), toujours ramenée au-dessus du dessus du brut	Reference “{}”: value = reference Z + offset (mm), always brought back above the top of the stock
Décalage « {} » (mm, ±) ajouté à la référence	Offset “{}” (mm, ±) added to the reference
Sélect	Select
Cliquer la face de référence dans la vue 3D (Échap annule)	Click the reference face in the 3D view (Esc cancels)
Sous-référence {} « {} » (base du plus/bas des deux)	Sub-reference {} “{}” (base of the higher/lower of the two)
Décalage de la sous-référence	Sub-reference offset
Cliquer la face de référence (Échap annule)	Click the reference face (Esc cancels)
Valeur saisie	Entered value
Arêtes du modèle (lien)	Model edges (link)
Dessus de la zone usinée : rien n'est usiné au-dessus	Top of the machined zone: nothing is machined above it
Fond de la zone usinée : l'outil ne descend jamais plus bas (hors surépaisseur)	Bottom of the machined zone: the tool never goes lower (excluding stock to leave)
{} (mm, repère de l'opération). Édité à la main : casse le lien avec les arêtes	{} (mm, operation coordinate system). Edited by hand: breaks the link with the edges
Décalage (mm, ±) ajouté à la référence — négatif : plus bas	Offset (mm, ±) added to the reference — negative: lower
Hauteurs (mm)	Heights (mm)
Dégagement	Clearance
Retrait	Retract
Plan de coupe = DESSUS du disque, la face qui reste sous la pièce (référence + décalage, ou une face cliquée ; ex. Bas du modèle − 1 = 1 mm de surépaisseur). Haut : non utilisé — la découpe descend de sa hauteur sous ce plan (onglet Zone)	Cutting plane = TOP of the disc, the face that stays under the part (reference + offset, or a clicked face; e.g. Model bottom − 1 = 1 mm stock to leave). Top: not used — the cut goes down by its height under this plane (Zone tab)
Plan de coupe = dessous du disque (référence + décalage, ou une face cliquée). Haut : non utilisé — la découpe monte de sa hauteur (onglet Zone)	Cutting plane = bottom of the disc (reference + offset, or a clicked face). Top: not used — the cut goes up by its height (Zone tab)
Haut : non utilisé par la fraise 3 tailles — la rainure monte de sa hauteur (fiche Contour) au-dessus du Bas	Top: not used by the slotting cutter — the slot rises by its height (Contour card) above the Bottom
Haut	Top
Plan de coupe	Cutting plane
Haut/Bas liés à {} arête(s){}	Top/Bottom linked to {} edge(s){}
Haut/Bas suivent ces arêtes à chaque rejeu du modèle	Top/Bottom follow these edges at each model replay
Retirer le lien	Remove the link
Retirer le lien avec les arêtes (valeurs conservées, redeviennent éditables)	Remove the link with the edges (values kept, editable again)
Limiter Z (arêtes)	Limit Z (edges)
Sélectionner des arêtes du modèle pour fixer le haut et le bas de la zone	Select model edges to set the top and bottom of the zone
Modèle modifié : arêtes de limite Z non retrouvées — valeurs inchangées. Re-sélectionnez les arêtes	Model modified: Z limit edges not found — values unchanged. Select the edges again
le Haut doit être au-dessus du Bas	the Top must be above the Bottom
le Retrait est sous le Haut de la zone	the Retract is below the Top of the zone
le Dégagement est sous le Retrait	the Clearance is below the Retract
en X {} Y {} Z {}	at X {} Y {} Z {}
Contrôle de la pièce : la fraise entre dans la pièce ({} passage(s), jusqu'à {}). Parcours gardé (opération réglée par des cotes) : vérifiez les cotes, ou le modèle si cette forme n'y est pas dessinée	Part check: the cutter enters the part ({} pass(es), down to {}). Toolpath kept (operation set by dimensions): check the dimensions, or the model if this shape is not drawn there
{} passage(s) de coupe retiré(s)	{} cutting pass(es) removed
{} rapide(s) relevé(s)	{} rapid(s) raised
Contrôle de la pièce : {} — la fraise serait entrée dans la pièce (jusqu'à {}). Remplacé(s) par un passage au plan de retrait : la pièce n'est pas entamée, la matière non coupée reste au brut restant	Part check: {} — the cutter would have entered the part (down to {}). Replaced by a pass at the retract plane: the part is not cut, the uncut material stays in the rest stock
Hériter du posage	Inherit from setup
Revenir aux plans du posage pour cette opération	Go back to the setup planes for this operation
Dégagement = position avant le travail, changement d'outil et rotation du plateau ; Retrait = rapides entre les passes (hérités du posage tant que non modifiés). Haut / Bas = tranche usinée, jamais dépassée : référence + décalage, ou une face cliquée	Clearance = position before the work, tool change and table rotation; Retract = rapids between passes (inherited from the setup as long as not modified). Top / Bottom = machined slice, never exceeded: reference + offset, or a clicked face
Outil	Tool
Hauteurs	Heights
Entrées	Entries
Attaches	Tabs
Paramètres principaux de l'opération. Survolez un champ pour son explication	Main parameters of the operation. Hover a field for its explanation
Orientation de l'outil pour CETTE opération (3+2). Par défaut : le repère du posage	Tool orientation for THIS operation (3+2). Default: the setup coordinate system
Outil de l'opération, vitesse de rotation et avances. Grisé = valeur de la fiche outil ; une valeur saisie ici ne vaut que pour cette opération	Operation tool, spindle speed and feeds. Grayed = tool card value; a value entered here applies only to this operation
Où usiner : tout le brut, un rectangle, des arêtes du modèle ou une esquisse — et ce qu'il faut épargner	Where to machine: the whole stock, a rectangle, model edges or a sketch — and what to spare
Dégagement, Retrait, puis Haut et Bas de la zone usinée : chacun depuis le brut, le modèle ou une face cliquée, plus un décalage	Clearance, Retract, then Top and Bottom of the machined zone: each from the stock, the model or a clicked face, plus an offset
Descente par niveau, pas latéral et manière de vider	Stepdown per level, stepover and how to clear
Finition des parois et du fond, et la fraise qui la fait	Finishing of the walls and of the floor, and the cutter that does it
Comment l'outil entre dans la matière	How the tool enters the material
Surépaisseur laissée pour l'opération suivante (mm) ; ébauche 3D, finition et géodésique : brut de départ (celui du posage, ou le brut restant après les opérations précédentes)	Stock to leave for the next operation (mm); 3D roughing, finishing and geodesic: starting stock (the setup stock, or the rest stock after the previous operations)
Ponts de matière pour tenir la pièce en détourage traversant	Material bridges to hold the part in through cutting
Sens de la découpe (X, Y ou une arête), côté de la pièce, profondeur depuis sa face ou à travers (tronçonner), et hauteur de la découpe	Cut direction (X, Y or an edge), side of the part, depth from its face or through (cut-off), and cut height
Dégagement, Retrait, puis le plan de coupe (dessous du disque ; dessus en « à travers ») : depuis le brut, le modèle ou une face cliquée, plus un décalage	Clearance, Retract, then the cutting plane (bottom of the disc; top in “through”): from the stock, the model or a clicked face, plus an offset
Le disque descend hors de la pièce, entre tout droit et ressort tout droit : longueur des zones d'entrée et de sortie	The disc comes down outside the part, enters straight and exits straight: length of the entry and exit zones
côté et sens	side and direction
entrée	entry
bord de la poche	pocket edge
Général	General
modèle	model
Plans	Planes
Temps	Time
Fraise de finition du contour	Contour finishing cutter
Fraise de finition de l'ébauche 3D	3D roughing finishing cutter
Parcours à régénérer : clic = ne régénérer que cette opération	Toolpath to regenerate: click = regenerate only this operation
Retirer cette opération : la finition se fait avec la fraise du contour	Remove this operation: finishing is done with the contour cutter
Retirer la finition de l'ébauche (plus de fraise de finition)	Remove the roughing finish (no more finishing cutter)
Faite après le contour{}, avec cette fraise : un seul tour à pleine hauteur, qui enlève la surépaisseur{}. Profil, hauteurs, entrées : se règlent dans le contour	Done after the contour{}, with this cutter: a single full-height turn that removes the stock to leave{}. Profile, heights, entries: set in the contour
de {} mm	of {} mm
Faite après l'ébauche{}, avec cette fraise : un seul tour des parois à chaque fond{}, matière laissée 0. Zone, hauteurs, entrées : ceux de l'ébauche — se règlent dans l'ébauche	Done after the roughing{}, with this cutter: a single turn of the walls at each floor{}, material left 0. Zone, heights, entries: those of the roughing — set in the roughing
et le fond à sa cote (l'ébauche en a laissé)	and the floor at its depth (the roughing left some)
fond déjà usiné à la cote par l'ébauche)	floor already machined to depth by the roughing)
chargement du parcours	loading the toolpath
pas de parcours en mémoire — « Tout régénérer »	no toolpath in memory — “Regenerate all”
Décocher = ignorer cette opération (aperçu, temps, G-code)	Uncheck = ignore this operation (preview, time, G-code)
Outil de cette opération — en changer reprend les vitesses et avances de sa fiche (onglet Outil)	Tool of this operation — changing it takes the speeds and feeds of its card (Tool tab)
Remonter cette opération (usinée plus tôt)	Move this operation up (machined earlier)
Descendre cette opération (usinée plus tard)	Move this operation down (machined later)
Supprimer cette opération	Delete this operation
Écart	Gap
Recouvrement du fraiseur : distance entre deux passes — SEUL paramètre de recouvrement XY (le nombre de lignes résultant est affiché en lecture seule à droite). Quand la fraise est au moins aussi large que le brut, une seule ligne au milieu suffit. Sur un ancien document piloté par « Passes », saisir l'écart bascule définitivement en pilotage par écart	Cutter overlap: distance between two passes — the ONLY XY overlap parameter (the resulting number of lines is shown read-only on the right). When the cutter is at least as wide as the stock, a single line in the middle is enough. On an old document driven by “Passes”, entering the gap permanently switches to gap control
Passes en Z du surfaçage : l'ébauche descend du dessus du brut (Z1) jusqu'à la cote Z en N passes égales, le pas ap = (Z1−Z)/N est calculé automatiquement. 1 = passe unique (mode historique)	Facing Z passes: roughing descends from the top of the stock (Z1) to depth Z in N equal passes, the step ap = (Z1−Z)/N is computed automatically. 1 = single pass (legacy mode)
laisse Z	leave Z
Arrondi	Rounding
Sortie de pièce (mm hors matière — réglage du POSAGE, commun à toutes les opérations) : (1) dépassement XY en bout de ligne — l'outil sort de la pièce avant son demi-tour, (2) hauteur de calcul des parcours et des cycles de perçage en mode « Retrait minimum ». Généralement 5 à 10	Part exit (mm outside the material — SETUP setting, common to all operations): (1) XY overrun at the end of a line — the tool leaves the part before turning back, (2) computation height of toolpaths and drilling cycles in “Minimum retract” mode. Generally 5 to 10
Sens d'usinage	Machining direction
Direction des lignes d'usinage : le long de X, le long de Y, ou la direction donnée par une face ou une arête (bouton « Face / arête »)	Direction of machining lines: along X, along Y, or the direction given by a face or an edge (“Face / edge” button)
Cliquez dans la vue : arête droite = sa direction ; face plane = sa normale sortante (l'outil avance perpendiculairement à cette face) ; face cylindrique = son axe	Click in the view: straight edge = its direction; planar face = its outward normal (the tool advances perpendicular to this face); cylindrical face = its axis
inverser le sens d'usinage	reverse the machining direction
Inverser le sens : les lignes sont parcourues dans l'autre sens (en finition « toujours dans le même sens », l'outil coupe dans le sens opposé)	Reverse the direction: lines are traveled the other way (in “always the same direction” finishing, the tool cuts in the opposite direction)
Cliquez une arête droite ou une face dans la vue pour le sens d'usinage (Échap annule)	Click a straight edge or a face in the view for the machining direction (Esc cancels)
Passe de finition : l'ébauche s'arrête au-dessus de la cote Z en laissant une épaisseur, puis une ou plusieurs passes fines l'enlèvent, la dernière exactement à la cote Z	Finishing pass: roughing stops above depth Z leaving a thickness, then one or more fine passes remove it, the last exactly at depth Z
passe de finition	finishing pass
Passe de finition	Finishing pass
Épaisseur laissée par l'ébauche pour la finition (mm). Elle est partagée en parts égales entre les passes de finition	Thickness left by roughing for finishing (mm). It is split into equal parts between the finishing passes
Nombre de passes de finition : l'épaisseur est enlevée en autant de passes égales, la dernière à la cote Z	Number of finishing passes: the thickness is removed in as many equal passes, the last at depth Z
Toujours dans le même sens : chaque ligne de finition est usinée dans la même direction (X croissant) ; l'outil remonte et revient en rapide au lieu de repartir en va-et-vient. Plus long, mais un état de surface régulier	Always the same direction: each finishing line is machined in the same direction (increasing X); the tool retracts and returns in rapid instead of going back and forth. Longer, but a regular surface finish
finition dans le même sens	finishing in the same direction
Toujours dans le même sens	Always the same direction
Descente ap	Stepdown ap
Pas latéral	Stepover
Surépaisseur laissée sur les parois (mm). Négative : la fraise va au-delà de la cote (jusqu'à {} mm)	Stock left on the walls (mm). Negative: the cutter goes beyond the dimension (down to {} mm)
Surépaisseur au-dessus du Bas (mm). Négative : sous le Bas (jusqu'à {} mm)	Stock above the Bottom (mm). Negative: below the Bottom (down to {} mm)
Vidage	Clearing
Escargot · tourne autour des îlots	Snail · goes around islands
Spirale au centre de la zone, puis anneaux parallèles aux bords espacés de ae, du centre vers les faces : dès qu'un îlot est présent, les anneaux l'entourent puis rejoignent ceux de la paroi. Chaque niveau est fini en entier (brut et brut restant : l'air n'est pas usiné) ; la dernière passe suit les faces du solide	Spiral at the center of the zone, then rings parallel to the edges spaced by ae, from the center toward the faces: as soon as an island is present, rings go around it then join those of the wall. Each level is fully finished (stock and rest stock: air is not machined); the last pass follows the faces of the solid
Trochoïdal · demi-anneaux par côté	Trochoidal · half rings per side
Spirale au centre jusqu'aux murs les plus proches, puis demi-anneaux circulaires d'un côté puis de l'autre ; la dernière passe de chaque niveau suit les faces du solide (au contact réel de l'outil torique ou boule)	Spiral at the center up to the nearest walls, then circular half rings on one side then the other; the last pass of each level follows the faces of the solid (at the real contact of the bull nose or ball tool)
Trochoïdal · paroi finie au passage	Trochoidal · wall finished on the way
Comme le Trochoïdal, mais chaque demi-anneau qui touche une paroi la longe aussitôt, à la surépaisseur Parois : la paroi est finie pendant le débourrage, sans tour complet à la fin du niveau. La fraise attaque par la paroi, fait l'arc, puis longe l'autre paroi, d'un seul trait. Seuls les bouts de paroi qu'aucun anneau n'a pu longer sont repris à la fin. Les mini-passes ne changent pas	Like Trochoidal, but each half ring that reaches a wall follows it right away, at the Walls stock allowance: the wall is finished during the clearing, with no full lap at the end of the level. The cutter starts along the wall, cuts the arc, then follows the other wall, in one stroke. Only the wall pieces no ring could follow are done at the end. Mini-passes are unchanged.
Contours · une entrée, suit les îlots	Contours · single entry, follows islands
Une seule descente par niveau, en hélice au centre (aucune si la zone donne sur le vide : entrée à plat par l'extérieur), spirale pour ouvrir, puis passes parallèles aux îlots et aux parois, espacées de ae. La fraise suit la carte de la matière réellement restante : elle ne coupe que là où il reste du brut, jamais plus que ae, passe partout et glisse à la cote dans le déjà-vidé d'un morceau à l'autre ; le niveau n'est fini que quand plus rien n'est accessible	A single plunge per level, as a helix at the center (none if the zone opens onto free space: flat entry from outside), spiral to open, then passes parallel to islands and walls, spaced by ae. The cutter follows the map of the material actually remaining: it cuts only where stock remains, never more than ae, fits anywhere and slides at depth in the already cleared area from one piece to the next; the level is finished only when nothing more is reachable
Mode de vidage de l'ébauche 3D	3D roughing clearing mode
Une seule entrée par niveau : une hélice au centre de la zone (aucune si la zone donne sur le vide : entrée à plat par l'extérieur), puis la fraise vide toute la surface en escargot depuis ce point, en contournant murs et îlots. Les passages d'un morceau à l'autre glissent à la cote dans la zone déjà vidée ; la fraise ne se relève que si aucun passage dégagé n'existe	A single entry per level: a helix at the center of the zone (none if the zone opens onto free space: flat entry from outside), then the cutter clears the whole surface in a snail pattern from that point, going around walls and islands. Moves from one piece to the next slide at depth in the already cleared zone; the cutter lifts only if no clear path exists
une seule entrée	single entry
Une seule entrée (hélice unique)	Single entry (single helix)
Sens unique · avalant	One direction · climb
Toutes les passes coupent vers le même côté (dents attaquant la matière du même sens, comme la rotation de la fraise) : enchaînement au plus proche SANS retournement, retour rapide à vide en fin de passe. Défaut à la création (2026-10-08-003)	All passes cut toward the same side (teeth biting into the material in the same direction, like the cutter rotation): nearest-neighbor chaining WITHOUT turnaround, rapid return without cutting at the end of the pass. Default at creation (2026-10-08-003)
Bidirectionnel	Bidirectional
Chaque passe retourne vers l'extrémité la plus proche de la précédente (moins de trajet à vide, mais le sens de coupe alterne — lecture des documents antérieurs, comportement historique)	Each pass returns toward the end nearest to the previous one (less non-cutting travel, but the cutting direction alternates — reading of earlier documents, legacy behavior)
Sens de passe de l'ébauche 3D — avalant (sens de coupe constant) ou bidirectionnel (retournement vers l'extrémité la plus proche)	3D roughing pass direction — climb (constant cutting direction) or bidirectional (turnaround toward the nearest end)
Descente : hauteur usinée par niveau (Maximum Stepdown)	Stepdown: height machined per level (Maximum Stepdown)
Pas latéral ae	Stepover ae
Pas latéral : distance entre deux passes voisines (Stepover)	Stepover: distance between two neighboring passes (Stepover)
Mini-passes Z par niveau : contour des parois entre deux plans (0 = off, 1 à 50). Profondeur k·ap/(nb+1) sous le plan du dessus, décalage radial décroissant	Z mini-passes per level: wall contour between two planes (0 = off, 1 to 50). Depth k·ap/(nb+1) under the top plane, decreasing radial offset
Mini-passes sur	Mini-passes on
Toutes les parois	All walls
Chaque mini-passe fait le tour de toutes les parois de la tranche, verticales comprises (comportement historique)	Each mini-pass goes around all walls of the slice, vertical ones included (legacy behavior)
Pentes seulement	Slopes only
Chaque mini-passe ne reprend que les morceaux de paroi où le niveau du dessous a laissé une marche (chanfreins, dépouilles, pentes) ; les parois verticales sont sautées	Each mini-pass only retakes the wall pieces where the level below left a step (chamfers, drafts, slopes); vertical walls are skipped
Où faire les mini-passes : toutes les parois, ou seulement là où il reste de la matière en escalier	Where to make mini-passes: all walls, or only where stair-stepped material remains
Marche maxi	Max step
Épaisseur de matière (mm, mesurée à l'horizontale) qu'on accepte de laisser en escalier sur une paroi. 0 = off. Les mini-passes deviennent un MAXIMUM : là où la paroi est presque verticale (marche plus petite que ce réglage sur tout le niveau), aucune ; plus la pente est douce, plus il en reste	Thickness of material (mm, measured horizontally) accepted as a stair step left on a wall. 0 = off. Mini-passes become a MAXIMUM: where the wall is almost vertical (step smaller than this setting over the whole level), none; the gentler the slope, the more remain
ae = {}×Ø, ap = {}×Ø (outil Ø {})	ae = {}×Ø, ap = {}×Ø (tool Ø {})
Matière à laisser (mm)	Stock to leave (mm)
Surépaisseur sur les côtés : l'ébauche s'arrête à cette distance des parois (la finition l'enlèvera)	Stock on the sides: roughing stops at this distance from the walls (finishing will remove it)
Surépaisseur sur le fond : l'ébauche s'arrête à cette hauteur au-dessus du fond	Stock on the floor: roughing stops at this height above the floor
Finir les parois : sur la dernière passe en profondeur, N contours enlèvent la matière laissée « Parois » jusqu'à 0 (dernier à la cote théorique). Décochée = ébauche seule	Finish walls: on the last pass in depth, N contours remove the material left on “Walls” down to 0 (last one at the theoretical dimension). Unchecked = roughing only
finir les parois	finish walls
Finir parois	Finish walls
Passes de finition des parois : de « Parois » à 0, réparties régulièrement (1 = directement à 0)	Wall finishing passes: from “Walls” to 0, evenly spread (1 = straight to 0)
Nombre de contours de finition — cochez « Finir parois » pour le régler	Number of finishing contours — check “Finish walls” to set it
Finir le fond : avec une surépaisseur « Fond » > 0, une dernière passe à la cote exacte du fond enlève la laisse (et la finition des parois se fait à cette hauteur). Sans effet si Fond = 0	Finish the floor: with a “Floor” stock > 0, a last pass at the exact floor depth removes what was left (and wall finishing is done at this height). No effect if Floor = 0
finir le fond	finish the floor
Finir le fond	Finish the floor
Fraise de finition	Finishing cutter
Fraise de finition : après toute l'ébauche, elle fait un seul tour des parois à chaque fond (matière laissée 0), et le fond si « Fond » > 0. Aucune = ébauche seule	Finishing cutter: after all the roughing, it makes a single turn of the walls at each floor (material left 0), and the floor if “Floor” > 0. None = roughing only
La finition ne fait pas le tour des trous (cavités rondes) : seulement les parois, le contour et les îlots. Décochée : elle fait aussi le tour des trous	Finishing does not go around holes (round cavities): only walls, contour and islands. Unchecked: it also goes around holes
finition : ignorer les trous	finishing: ignore holes
Finition : ignorer les trous	Finishing: ignore holes
Paliers en Z	Z steps
Nombre de passes en Z sur la hauteur de chaque paroi : 1 = une seule passe au fond, 2 = deux passes (mi-hauteur puis fond)	Number of Z passes over the height of each wall: 1 = a single pass to the floor, 2 = two passes (mid-height then floor)
Finition après l'ébauche avec cette fraise : un tour des parois à chaque fond{} — opération suivante de la liste	Finishing after roughing with this cutter: one turn of the walls at each floor{} — next operation in the list
le fond (Fond = {} mm laissé)	the floor (Floor = {} mm left)
fond à 0 : parois seules)	floor at 0: walls only)
Profondeurs	Depths
Profondeurs de finition : 1 = dernière passe seule (fraise à dent haute), N = la séquence se répète vers le haut, écartés de hauteur du mur / N (dent ≥ écart)	Finishing depths: 1 = last pass only (high-tooth cutter), N = the sequence repeats upward, spaced by wall height / N (tooth ≥ spacing)
Finition : {} contour(s) × {} profondeur(s) sur la DERNIÈRE passe en profondeur (écart = hauteur du mur / {} — dent ≥ écart ; 1 = la dent couvre le mur seule) — {}×{}× plus de calcul de région sur ces cotes seulement	Finishing: {} contour(s) × {} depth(s) on the LAST pass in depth (spacing = wall height / {} — tooth ≥ spacing; 1 = the tooth covers the wall alone) — {}×{}× more region computation on these dimensions only
Trajectoire	Toolpath
Finir une région avant l'autre : dès que la zone se sépare en régions indépendantes (aucune matière commune), chaque région est usinée jusqu'en bas avant de passer à la suivante. Décochée = niveau par niveau, d'un côté à l'autre	Finish one region before the other: as soon as the zone splits into independent regions (no common material), each region is machined to the bottom before moving to the next. Unchecked = level by level, from one side to the other
ordre par région	order by region
Finir une région avant l'autre	Finish one region before the other
Rayon d'arrondi des angles vifs (sort en G2/G3, trajectoire fluide). 0 = angles vifs	Rounding radius of sharp corners (outputs G2/G3, smooth toolpath). 0 = sharp corners
Type de trajectoire — Parois = finition des contours et des îlots	Toolpath type — Walls = finishing of contours and islands
Avalant	Climb
Coupe en avalant (matière à gauche de la fraise)	Climb cutting (material to the left of the cutter)
Opposé	Conventional
Coupe en opposition	Conventional cutting
Sens de coupe le long des parois	Cutting direction along the walls
Les trous ronds (perçages, alésages) sont ignorés : seulement les parois, le contour et les îlots. Décochée : la fraise fait aussi le tour des trous	Round holes (drilling, boring) are ignored: only walls, contour and islands. Unchecked: the cutter also goes around holes
ignorer les trous	ignore holes
Ignorer les trous	Ignore holes
Les fonds sont aussi vidés à leur cote (quand l'ébauche y a laissé de la matière) ; la dernière passe suit les parois. Décochée : seulement les parois	Floors are also cleared at their depth (when roughing left material there); the last pass follows the walls. Unchecked: walls only
finir les fonds	finish floors
Finir aussi les fonds	Finish floors too
Un tour des parois à chaque fond (îlots compris), seulement là où il y a une paroi verticale à finir et sans refaire un tour déjà fait plus bas ; descente dans la matière déjà enlevée et entrée en arc de cercle	One turn of the walls at each floor (islands included), only where a vertical wall needs finishing and without redoing a turn already made lower down; descent into the already removed material and circular arc entry
Surépaisseur	Stock to leave
Matière laissée sur les parois (mm). 0 = à la cote. Négative : la fraise va au-delà de la cote (jusqu'à {} mm avec cette fraise)	Material left on the walls (mm). 0 = to dimension. Negative: the cutter goes beyond the dimension (down to {} mm with this cutter)
Écart entre deux passes voisines, mesuré sur la surface (mm). Plus il est petit, plus les crêtes sont basses	Gap between two neighboring passes, measured on the surface (mm). The smaller it is, the lower the cusps
Facteur de lissage des passes (0 à 10, environ le rayon en mm) : 0 = passes d'origine ; plus grand = les pointes en V des passes s'arrondissent. Les passes ne se croisent jamais ; la profondeur reste calculée sur la pièce (jamais de surcoupe) ; l'écart entre deux passes s'élargit un peu là où elles sont arrondies	Pass smoothing factor (0 to 10, about the radius in mm): 0 = original passes; larger = the V-shaped tips of the passes become rounded. Passes never cross; depth is still computed on the part (never gouging); the gap between two passes widens slightly where they are rounded
Bidirectionnel · sens opposé	Bidirectional · opposite direction
Chaque passe alterne le sens de coupe par rapport à la précédente (moins de trajet à vide, enchaînement au plus proche en sens inverse)	Each pass alternates the cutting direction relative to the previous one (less non-cutting travel, nearest-neighbor chaining in reverse direction)
Toutes les passes dans le même sens, avalant (côté déjà usiné à droite, matière à gauche — comme Fusion 360 en Crêtes constantes). Défaut à la création	All passes in the same direction, climb (already machined side on the right, material on the left — like Fusion 360 in Constant Cusp). Default at creation
Sens de coupe des passes — sens unique avalant par défaut (façon Fusion 360)	Cutting direction of the passes — one-direction climb by default (Fusion 360 style)
Façon Fusion 360 : anneaux FERMÉS à distance constante SUR la surface, depuis chaque bord de la zone (îlot, contour), qui se rencontrent à mi-chemin ; les restes sont finis en boucles concentriques. Liaisons en S au contact, aucune surcoupe (descente outil). Défaut à la création	Fusion 360 style: CLOSED rings at constant distance ON the surface, from each edge of the zone (island, contour), meeting halfway; leftovers are finished in concentric loops. S-shaped links on contact, no gouging (tool plunge). Default at creation
Passes 3D parallèles à espacement constant le long de l'axe long de la pièce : chaque passe suit la surface en Z, continue à travers boss et parois, façon Fusion 360	Parallel 3D passes at constant spacing along the long axis of the part: each pass follows the surface in Z, continuing across bosses and walls, Fusion 360 style
Type de trajectoire — parallèle = passes 3D continues façon Fusion 360	Toolpath type — parallel = continuous 3D passes, Fusion 360 style
Auto · axe long	Auto · long axis
Passes le long du plus grand côté de la pièce (choix automatique)	Passes along the longest side of the part (automatic choice)
Passes parallèles à l'axe X	Passes parallel to the X axis
Passes parallèles à l'axe Y	Passes parallel to the Y axis
Angle libre en degrés depuis X (champ suivant)	Free angle in degrees from X (next field)
Direction des passes — actif en trajectoire Parallèle	Pass direction — active with the Parallel toolpath
Angle des passes en degrés depuis X (0 = X, 90 = Y). Saisir bascule en mode Angle	Pass angle in degrees from X (0 = X, 90 = Y). Typing switches to Angle mode
Les trous de la zone (perçages, alésages…) sont traités comme bouchés : la boule passe par-dessus au niveau du fond, sans tourner autour ni y plonger. Les trous plus grands que le diamètre indiqué restent des bords de la zone	Holes in the zone (drilled holes, bores…) are treated as plugged: the ball passes over them at floor level, without going around or plunging into them. Holes larger than the given diameter remain edges of the zone
jusqu'à Ø	up to Ø
Diamètre maximal (mm) des trous ignorés. 10 mm par défaut	Maximum diameter (mm) of ignored holes. 10 mm by default
Matière laissée sur toute la surface (mm). 0 = à la cote. Négative : la fraise creuse sous la surface (au plus le rayon de bout : {} mm avec cette fraise ; fraise droite : pas de négatif)	Material left on the whole surface (mm). 0 = to dimension. Negative: the cutter digs below the surface (at most the corner radius: {} mm with this cutter; flat end mill: no negative)
Fraise droite refusée : le modèle n'est pas horizontal (pente > 8°). Utilisez une boule ou une torique	Flat end mill refused: the model is not horizontal (slope > 8°). Use a ball or bull nose
Fraise droite : finition réservée aux faces horizontales — le reste du modèle n'est pas usiné	Flat end mill: finishing limited to horizontal faces — the rest of the model is not machined
Diag : {} bord(s){} · anneaux {} · {} boucles de reste · {} séquence(s) · {} glissement(s) · {} remontée(s) · {} pointe(s) · {} ms	Diag: {} edge(s){} · rings {} · {} leftover loops · {} sequence(s) · {} slide(s) · {} retract(s) · {} tip(s) · {} ms
{} trou(s) ignoré(s)	{} hole(s) ignored
Diag : {} chaînes ({} pentes · {} plateaux · {} // · {} restes){}	Diag: {} chains ({} slopes · {} flats · {} // · {} leftovers){}
aucun plan détecté	no plane detected
Tout usiner	Machine everything
Chaîne d'arêtes	Edge chain
Zone usinée : tout le brut, un rectangle, l'intérieur d'une chaîne d'arêtes, ou le contour d'une esquisse	Machined zone: the whole stock, a rectangle, the inside of an edge chain, or the outline of a sketch
Rectangle : coin X mini (mm)	Rectangle: min X corner (mm)
Rectangle : coin Y mini (mm)	Rectangle: min Y corner (mm)
Rectangle : coin X maxi (mm)	Rectangle: max X corner (mm)
Rectangle : coin Y maxi (mm)	Rectangle: max Y corner (mm)
{} arêtes, boucle {} · {} pts	{} edges, loop {} · {} pts
aucune boucle — sélectionnez des arêtes	no loop — select edges
Sélectionner	Select
Modèle modifié : arêtes non retrouvées — boucle inchangée (obsolète), re-sélectionnez la chaîne	Model modified: edges not found — loop unchanged (obsolete), select the chain again
choisir une esquisse	choose a sketch
Contour fermé (traits forts) ou cercle seul, plan horizontal, sans îlot ni trou	Closed outline (bold lines) or a lone circle, horizontal plane, no island or hole
{} traits	{} lines
Esquisse de la zone : contour extérieur unique en vue XY, plan horizontal, sans îlot ni trou. Re-extraite à chaque rejeu	Zone sketch: single outer outline in XY view, horizontal plane, no island or hole. Re-extracted at each replay
Boucle de {} pts — re-extraite à chaque rejeu (éditer l'esquisse met la zone à jour)	Loop of {} pts — re-extracted at each replay (editing the sketch updates the zone)
Esquisse absente ou inutilisable (plan non horizontal, contours multiples, îlot ou trou, cercle avec d'autres traits) — zone NON appliquée	Sketch missing or unusable (non-horizontal plane, multiple outlines, island or hole, circle with other lines) — zone NOT applied
Aucune esquisse choisie — zone NON appliquée	No sketch chosen — zone NOT applied
Esquisse supprimée ou devenue inutilisable — boucle inchangée (obsolète) : re-choisissez une esquisse	Sketch deleted or no longer usable — loop unchanged (obsolete): choose a sketch again
Centre dedans	Center inside
Le centre de l'outil reste dans la zone	The tool center stays inside the zone
Outil dedans	Tool inside
L'outil entier reste dans la zone (retrait d'un rayon)	The whole tool stays inside the zone (offset by one radius)
Tout couvrir	Cover all
La zone est entièrement balayée, l'outil déborde d'un rayon	The zone is fully swept, the tool overhangs by one radius
Position de l'outil par rapport au bord de la zone	Tool position relative to the zone edge
Élargit (+) ou rétrécit (−) la zone en mm	Grows (+) or shrinks (−) the zone in mm
Zone int	Inner zone
Pas de zone intérieure : toute la matière de la zone extérieure est usinée	No inner zone: all the material of the outer zone is machined
Rectangle (îlot)	Rectangle (island)
Rectangle à NE PAS usiner — l'outil reste à un rayon + marge du contour	Rectangle to NOT machine — the tool stays one radius + margin from the outline
Îlot délimité par des arêtes du modèle — même règle outil, re-suivi à chaque rejeu	Island bounded by model edges — same tool rule, re-followed at each replay
Îlot délimité par un contour d'esquisse — re-extrait à chaque rejeu	Island bounded by a sketch outline — re-extracted at each replay
Zone intérieure (îlot) : matière à NE PAS toucher — l'ébauche usine entre les deux zones	Inner zone (island): material NOT to touch — roughing machines between the two zones
Îlot : coin X mini (mm)	Island: min X corner (mm)
Îlot : coin Y mini (mm)	Island: min Y corner (mm)
Îlot : coin X maxi (mm)	Island: max X corner (mm)
Îlot : coin Y maxi (mm)	Island: max Y corner (mm)
îlot : {} arêtes, boucle {} · {} pts	island: {} edges, loop {} · {} pts
aucune boucle — sélectionnez les arêtes de l'îlot	no loop — select the island edges
Modèle modifié : arêtes de l'îlot non retrouvées — boucle inchangée (obsolète), re-sélectionnez	Model modified: island edges not found — loop unchanged (obsolete), select again
Esquisse de l'îlot : contour extérieur unique en vue XY, plan horizontal, sans îlot ni trou. Re-extraite à chaque rejeu	Island sketch: single outer outline in XY view, horizontal plane, no island or hole. Re-extracted at each replay
Îlot : boucle de {} pts — re-extraite à chaque rejeu (éditer l'esquisse met l'îlot à jour)	Island: loop of {} pts — re-extracted at each replay (editing the sketch updates the island)
Esquisse absente ou inutilisable (plan non horizontal, contours multiples, îlot ou trou, cercle avec d'autres traits) — îlot NON appliqué	Sketch missing or unusable (non-horizontal plane, multiple outlines, island or hole, circle with other lines) — island NOT applied
Aucune esquisse choisie — îlot NON appliqué	No sketch chosen — island NOT applied
Distance supplémentaire (+) entre l'outil et l'îlot, en mm	Additional distance (+) between the tool and the island, in mm
S{} F{} · pas de parcours en mémoire — « Tout régénérer »	S{} F{} · no toolpath in memory — “Regenerate all”
Usinage grande vitesse HSC	HSC high-speed machining
Automatique	Automatic
G501 au début de chaque opération de fraisage, G500 avant un changement d'outil, un perçage et la fin du programme	G501 at the start of each milling operation, G500 before a tool change, a drilling and the end of the program
Arrêt	Off
Aucun G501 / G500 dans le programme	No G501 / G500 in the program
Use HSC high speed machining (post Fusion Fagor) : lissage de trajectoire G501 de la CN Fagor	Use HSC high speed machining (Fusion Fagor post): G501 toolpath smoothing of the Fagor CNC
Accélération de lissage	Smoothing acceleration
Smoothing contouring acceleration : pourcentage d'accélération du G501 (mot A), de 30 à 200 %. 60 par défaut	Smoothing contouring acceleration: G501 acceleration percentage (A word), from 30 to 200 %. 60 by default
G501 A{} E… J100 M1 au début de chaque opération de fraisage : E = tolérance × 1,2 comme Fusion (0,12 en ébauche 3D et poche adaptative, 0,012 ailleurs). G500 avant un changement d'outil, un perçage et la fin du programme	G501 A{} E… J100 M1 at the start of each milling operation: E = tolerance × 1.2 like Fusion (0.12 in 3D roughing and adaptive pocket, 0.012 elsewhere). G500 before a tool change, a drilling and the end of the program
Origine sur	Origin on
Boîte dont les points cardinaux servent d'origine : le brut (avec ses marges) ou le modèle usiné	Box whose cardinal points serve as origin: the stock (with its margins) or the machined model
Dessus X0Y0	Top X0Y0
Dessus centre	Top center
Dessous X0Y0	Bottom X0Y0
Ou cliquez l'un des points blancs de la vue (coins, milieux d'arêtes, centres de faces, centre). Le repère du posage s'y place ; le G-code est relatif à ce point	Or click one of the white points in the view (corners, edge midpoints, face centers, center). The setup coordinate system is placed there; the G-code is relative to this point
Bascule de table autour de Y (degrés). 0 = usinage 3 axes. Non nul : Siemens = TRAORI(1) + positionnement B/C (XYZ restent repère pièce) ; Fagor 8065 = machine 3 axes : indexation ignorée à l'export (aucun B/C, alerte)	Table tilt around Y (degrees). 0 = 3-axis machining. Non-zero: Siemens = TRAORI(1) + B/C positioning (XYZ stay in part coordinates); Fagor 8065 = 3-axis machine: indexing ignored at export (no B/C, warning)
Rotation de table autour de Z (degrés) — indexation de la pièce dans le plan d'usinage	Table rotation around Z (degrees) — indexing of the part in the machining plane
Remise à plat : annule l'indexation 3+2 (B=0, C=0)	Reset to flat: cancels the 3+2 indexing (B=0, C=0)
Ancien réglage 3+2 du posage (orientation par défaut de ses opérations). Le 3+2 se règle maintenant par opération : onglet « Repère » de l'opération. « 3 axes » le retire	Old 3+2 setting of the setup (default orientation of its operations). 3+2 is now set per operation: “Coordinate system” tab of the operation. “3 axes” removes it
{} = machine 3 axes : cette indexation 3+2 sera IGNORÉE à l'export (programme émis à plat, aucun B/C)	{} = 3-axis machine: this 3+2 indexing will be IGNORED at export (program output flat, no B/C)
Modèle à usiner	Model to machine
Aucun corps (tout le brut)	No body (whole stock)
Usiner « {} » dans ce posage	Machine “{}” in this setup
corps modélisés du posage	modeled bodies of the setup
Les opérations qui suivent la forme (ébauche 3D, finitions, poche à îlots, contour sur profil…) calculent sur une copie de la pièce refaite sans eux : beaucoup plus rapide. La pièce affichée ne change pas ; les perçages, l'opération Chanfrein et le contrôle de la pièce lisent toujours la vraie pièce. La copie contient toujours toute la vraie pièce	Operations that follow the shape (3D roughing, finishing, pocket with islands, contour on profile…) compute on a copy of the part rebuilt without them: much faster. The displayed part does not change; drilling, the Chamfer operation and the part check always read the real part. The copy always contains the whole real part
Usiner sans {}. {}	Machine without {}. {}
Usiner sans les perçages	Machine without holes
les perçages (fonctions Perçage)	holes (Hole features)
Pièce importée (STEP) : elle n'a pas de fonctions Perçage. Ses trous ronds jusqu'à ce Ø sont bouchés pour le calcul (au-delà, ils sont usinés à la fraise). Les trous faits dans ConceptCAD ne comptent que s'ils viennent d'une fonction Perçage. 0 = aucun	Imported part (STEP): it has no Hole features. Its round holes up to this Ø are plugged for the computation (above that, they are machined with the cutter). Holes made in ConceptCAD only count if they come from a Hole feature. 0 = none
Trous importés jusqu'à Ø	Imported holes up to Ø
Usiner sans les chanfreins	Machine without chamfers
les chanfreins	chamfers
Usiner sans les poches	Machine without pockets
les poches cochées dans la liste (découpes) : la fraise passe par-dessus, comme pour les trous	the pockets checked in the list (cuts): the cutter passes over them, as for holes
Aucune découpe dans la pièce	No cut in the part
Cochée : la fraise passe par-dessus cette poche. Décochée : la poche reste dans le modèle à usiner.{} Survolez la ligne pour la voir encadrée sur la pièce	Checked: the cutter passes over this pocket. Unchecked: the pocket stays in the model to machine.{} Hover the row to see it outlined on the part
Proposée d'office : elle commence au fond d'une autre poche	Suggested automatically: it starts at the bottom of another pocket
poches ignorées du posage	pockets ignored by the setup
{} perçage(s)	{} hole(s)
{} trou(s) importé(s) bouché(s)	{} imported hole(s) plugged
{} chanfrein(s)	{} chamfer(s)
{} poche(s)	{} pocket(s)
Rien à retirer du modèle : la pièce complète sert	Nothing to remove from the model: the complete part is used
Ignorés pour le calcul : {}	Ignored for the computation: {}
un chanfrein ajoutait de la matière : la vraie pièce y est gardée	a chamfer was adding material: the real part is kept there
Fonctions non refaites sur la copie : {}	Features not redone on the copy: {}
Brut · bridage	Stock · workholding
Boîte	Box
Modèle (corps)	Model (body)
Résultat d'un posage	Result of a setup
brut = résultat d'un posage	stock = result of a setup
Boîte (modèle + marges), cylindre (barre ronde : axe, Ø et longueur auto ou saisis), modèle : un corps du document EST le brut (brut de fonderie, ébauche importée), ou résultat d'un posage : la matière laissée par les opérations d'un autre posage (pièce retournée…)	Box (model + margins), cylinder (round bar: axis, Ø and length automatic or entered), model: a body of the document IS the stock (cast stock, imported rough part), or result of a setup: the material left by the operations of another setup (flipped part…)
résultat de « {} »	result of “{}”
Posage dont la matière restante (toutes ses opérations actives, dans leur ordre d'usinage) est le brut de celui-ci, vue dans la position de ce posage	Setup whose remaining material (all its active operations, in their machining order) is the stock of this one, seen in the position of this setup
aucun autre posage de fraisage	no other milling setup
Plus aucune matière dans le résultat de « {} » : brut gardé tel quel	No material left in the result of “{}”: stock kept as is
Matière laissée par « {} » : {} opération{} rejouée{} (moteur « Lisse »{}, pas {} mm, {} ms).{}	Material left by “{}”: {} operation{} replayed{} (“Smooth” engine{}, step {} mm, {} ms).{}
carte graphique	graphics card
{} opération{} de ce posage sans parcours à jour : « Tout régénérer » pour en tenir compte	{} operation{} of this setup without an up-to-date toolpath: “Regenerate all” to take them into account
Axe du cylindre (repère pièce)	Cylinder axis (part coordinates)
Diamètre du brut (mm). 0 = automatique : cercle circonscrit au modèle + marge XY	Stock diameter (mm). 0 = automatic: circle circumscribing the model + XY margin
Longueur du brut (mm). 0 = automatique : modèle + surépaisseurs (Z+/Z− pour un axe Z, marge XY aux deux bouts sinon). Saisie : axe Z = dessus conservé, axe X/Y = milieu conservé	Stock length (mm). 0 = automatic: model + stock allowances (Z+/Z− for a Z axis, XY margin at both ends otherwise). When entered: Z axis = top kept, X/Y axis = middle kept
Ø et longueur recalculés depuis le modèle et les marges	Ø and length recomputed from the model and the margins
Corps qui EST le brut (forme réelle, sans marge) — masqué dans la vue dès choisi, l'œil de l'arbre le réaffiche	Body that IS the stock (real shape, no margin) — hidden in the view once chosen, the tree eye shows it again
aucun corps	no body
Tous les corps	All bodies
Corps choisi	Chosen body
Manuel	Manual
D'où vient la boîte du brut : bbox des corps visibles (défaut), bbox d'un seul corps (barreau importé à côté du brut — masqué dans la vue dès choisi, l'œil de l'arbre le réaffiche) ou boîte saisie à la main	Where the stock box comes from: bbox of the visible bodies (default), bbox of a single body (bar imported next to the stock — hidden in the view once chosen, the tree eye shows it again) or a box entered by hand
Corps dont la boîte englobante (+ marge) sert de brut. Dès choisi, il est masqué dans la vue (œil de l'arbre pour le revoir)	Body whose bounding box (+ margin) serves as stock. Once chosen, it is hidden in the view (tree eye to see it again)
aucun corps visible — brut resté par défaut	no visible body — stock left at default
Boîte manuelle (repère monde) — jamais recalculée automatiquement	Manual box (world coordinates) — never recomputed automatically
MAJ brut	Update stock
Marge XY	XY margin
Surépaisseur du brut autour du modèle, en X et en Y (mm)	Stock allowance around the model, in X and Y (mm)
Surép. Z	Z allow.
Surépaisseur du brut AU-DESSUS du modèle (mm) — matière à surfacer	Stock allowance ABOVE the model (mm) — material to face
Surépaisseur du brut AU-DESSOUS du modèle (mm) — talon / prise d'étau	Stock allowance BELOW the model (mm) — tab / vise grip
Bridage	Workholding
Dégagement radial	Radial clearance
Dégagement axial	Axial clearance
Bridage Z bas	Workholding Z bottom
Bas du bridage (mm, repère monde) — référence « Bas du bridage » des plans. Défaut = fond du brut	Bottom of the workholding (mm, world coordinates) — “Workholding bottom” reference of the planes. Default = stock bottom
Bridage Z haut	Workholding Z top
Haut du bridage (mm, repère monde) — référence « Haut du bridage » des plans. Défaut = dessus du brut	Top of the workholding (mm, world coordinates) — “Workholding top” reference of the planes. Default = stock top
Bridage mémorisé (phase suivante : évitement dans les parcours)	Workholding saved (next phase: avoidance in toolpaths)
Plans · sortie	Planes · exit
Sortie de pièce (mm hors matière) : (1) dépassement XY en bout de ligne — l'outil sort de la pièce de cette valeur avant son demi-tour, (2) hauteur de calcul des parcours et des cycles de perçage en mode « Retrait minimum ». Généralement 5 à 10	Part exit (mm outside the material): (1) XY overrun at the end of a line — the tool leaves the part by this value before turning back, (2) computation height of toolpaths and drilling cycles in “Minimum retract” mode. Generally 5 to 10
Arrosage	Coolant
arrêt	off
Remontées	Retracts
Retrait minimum	Minimum retract
Entre deux passes, l'outil ne monte que de la valeur choisie au-dessus de la matière qu'il survole, sans dépasser le plan de retrait	Between two passes, the tool rises only by the chosen value above the material it flies over, without exceeding the retract plane
Toujours plan de retrait	Always retract plane
Entre deux passes, l'outil monte toujours au plan de retrait : plus haut et plus lent, mais simple à vérifier	Between two passes, the tool always rises to the retract plane: higher and slower, but simple to check
Remontées entre deux passes : retrait minimum (valeur au choix) OU toujours le plan de retrait	Retracts between two passes: minimum retract (value of your choice) OR always the retract plane
Retrait minimum (mm) : hauteur de la remontée entre deux passes, au-dessus de la matière survolée. Le plan de retrait reste le plafond	Minimum retract (mm): height of the lift between two passes, above the material flown over. The retract plane remains the ceiling
Plans en mm par référence (« depuis ») + décalage. Dégagement = position avant le travail, changement d'outil et rotation du plateau. Retrait = rapides entre les passes. Opérations : héritent de ces valeurs tant qu'elles ne les touchent pas ; tout plan reste ≥ dessus du brut	Planes in mm by reference (“from”) + offset. Clearance = position before the work, tool change and table rotation. Retract = rapids between passes. Operations: inherit these values as long as they do not touch them; every plane stays ≥ top of the stock
Gamme de perçage automatique	Automatic drilling process plan
Machine · temps	Machine · time
Rapide G0	Rapid G0
Vitesse des déplacements en mode rapide (mm/min) — employée pour l'estimation des temps	Speed of rapid moves (mm/min) — used for time estimation
Plongée	Plunge
Pourcentage de l'avance de coupe appliqué à la plongée (F de plongée des G1 Z)	Percentage of the cutting feed applied to the plunge (plunge F of G1 Z)
de F	of F
Accélération	Acceleration
Accélération de la machine (mm/s²) — le temps des rapides vaut d/v + v/A, un rapide court coûte plus que sa longueur	Machine acceleration (mm/s²) — rapid time is d/v + v/A, a short rapid costs more than its length
Changement d'outil	Tool change
Durée d'un changement d'outil (secondes) ajoutée à l'estimation pour chaque changement de groupe outil	Duration of a tool change (seconds) added to the estimate for each tool group change
3 axes : G0/G1, G2/G3 (arrondis) + cycles de perçage (CYCLE81/G81). Validez toujours le 1er programme en simulation / à vide sur la CN	3 axes: G0/G1, G2/G3 (arcs) + drilling cycles (CYCLE81/G81). Always validate the first program in simulation / dry run on the CNC
Posage introuvable	Setup not found
Opération · {}	Operation · {}
Estimation : chargement du parcours	Estimate: loading the toolpath
{} op{} · coupe {} m · rapides {} m · ≈{} min	{} op{} · cutting {} m · rapids {} m · ≈{} min
{} avec les répétitions)	{} with patterns)
Estimation partielle : {} — {} opération(s) sans parcours en mémoire{}, « Tout régénérer » pour les produire	Partial estimate: {} — {} operation(s) without toolpath in memory{}, “Regenerate all” to produce them
FAO : export bloqué — aperçu périmé, cliquez « Tout régérer » d'abord	CAM: export blocked — preview out of date, click “Regenerate all” first
FAO : aucune opération active à exporter (posages gelés ou opérations désactivées)	CAM: no active operation to export (frozen setups or disabled operations)
presse-papiers FAO vide — copiez d'abord des opérations ou un posage	CAM clipboard empty — copy operations or a setup first
posage « {} » copié ({} opération(s)) — Ctrl+V pour le coller	setup “{}” copied ({} operation(s)) — Ctrl+V to paste it
{} opération(s) copiée(s) — Ctrl+V pour coller dans le posage actif	{} operation(s) copied — Ctrl+V to paste into the active setup
coller le posage « {} »	paste setup “{}”
posage « {} » collé ({} opération(s)) — « Tout régénérer » pour ses parcours	setup “{}” pasted ({} operation(s)) — “Regenerate all” for its toolpaths
coller {} opération(s)	paste {} operation(s)
{} opération(s) collée(s) dans « {} » — « Tout régénérer » ou ⚠ pour leurs parcours	{} operation(s) pasted into “{}” — “Regenerate all” or ⚠ for their toolpaths
supprimer {} opérations	delete {} operations
{} opération(s) supprimée(s) — Ctrl+Z pour les rétablir	{} operation(s) deleted — Ctrl+Z to restore them
{} le posage « {} »	{} the setup “{}”
dégeler	unfreeze
posage « {} » gelé : ses {} opération(s) sont désactivées (état de chacune mémorisé)	setup “{}” frozen: its {} operation(s) are disabled (state of each one saved)
posage « {} » dégelé : chaque opération retrouve son état d'avant	setup “{}” unfrozen: each operation gets its previous state back
{} programmes exportés{}	{} programs exported{}
dans « {} »	in “{}”
enregistré ({} blocs)	saved ({} blocks)
FAO : export du G-code annulé	CAM: G-code export canceled
Programme G-code (.{})	G-code program (.{})
posage « {} » gelé — dégelez-le pour exporter son G-code	setup “{}” frozen — unfreeze it to export its G-code
posage « {} » : aucune opération active à exporter	setup “{}”: no active operation to export
G-code de ce posage	G-code of this setup
Posage gelé : dégelez-le d'abord	Frozen setup: unfreeze it first
Aperçu périmé : « Tout régénérer » d'abord	Preview out of date: “Regenerate all” first
Exporte le programme de CE posage seulement	Exports the program of THIS setup only
Dégeler le posage	Unfreeze the setup
Geler le posage	Freeze the setup
Réactive le posage : chaque opération retrouve son état d'avant (● ou ○)	Reactivates the setup: each operation gets its previous state back (● or ○)
Désactive le posage et toutes ses opérations (aperçu, temps, G-code) ; l'état de chacune est retenu pour le dégel	Disables the setup and all its operations (preview, time, G-code); the state of each is kept for unfreezing
Copier le posage	Copy the setup
Copie le posage entier avec ses opérations et ses outils — Ctrl+V pour le coller	Copies the whole setup with its operations and tools — Ctrl+V to paste it
Dupliquer le posage	Duplicate the setup
Copie et colle tout de suite le posage entier, juste après lui	Copies and pastes the whole setup right away, just after it
à vide	dry run
Plan : fermez l'esquisse d'abord	Plane: close the sketch first
Plan : quittez le mode en cours d'abord	Plane: exit the current mode first
Plan : aucun corps à cliquer	Plane: no body to click
Plan : poste introuvable	Plane: workstation not found
Plan 3+2 : cliquez une FACE SORTANTE de la pièce (Échap annule)	3+2 plane: click an OUTWARD FACE of the part (Esc cancels)
Plan : impossible ({})	Plane: not possible ({})
Plan : aucune face touchée, réessayez	Plane: no face hit, try again
Plan : face illisible, réessayez	Plane: unreadable face, try again
Plan : face tournée vers le BAS — pièce à retourner (non appliquée)	Plane: face pointing DOWN — part must be flipped (not applied)
Plan : poste introuvable, annulé	Plane: workstation not found, canceled
plan sur la pièce	plane on the part
Plan : B {}° · C {}° appliqués — vérifiez le sens de rotation de votre machine	Plane: B {}° · C {}° applied — check your machine's rotation direction
Plan : cliquez la FACE de référence (Z retenu = point cliqué, Échap annule)	Plane: click the reference FACE (Z kept = clicked point, Esc cancels)
Plan : opération introuvable, annulé	Plane: operation not found, canceled
{} sur face (Z {})	{} on face (Z {})
{} de la zone : face retenue à Z {} mm	{} of the zone: face kept at Z {} mm
plan face (Z {})	plane face (Z {})
Plan : face retenue à Z {} mm — valeur résolue à jour dans la fiche	Plane: face kept at Z {} mm — resolved value up to date in the card
Limite Z	Z limit
Chaîne (îlot)	Chain (island)
Chaîne	Chain
{} : fermez l'esquisse d'abord	{}: close the sketch first
{} : quittez le mode en cours d'abord	{}: exit the current mode first
{} : aucune arête listable	{}: no selectable edge
{} : opération introuvable	{}: operation not found
{} déjà retenue(s), un clic les retire	{} already selected, one click removes them
Limite Z : cliquez les arêtes des hauteurs ({} listées){} · OK valide, Échap annule	Z limit: click the height edges ({} listed){} · OK confirms, Esc cancels
{} : cliquez des arêtes ({} listées){} · tangentes auto {} · OK valide, Échap annule	{}: click edges ({} listed){} · auto tangents {} · OK confirms, Esc cancels
Chaîne : impossible ({})	Chain: not possible ({})
Chaîne : affichage impossible ({})	Chain: display not possible ({})
{} : cliquez une arête bleue.{}	{}: click a blue edge.{}
Les tangentes sont ajoutées automatiquement	Tangents are added automatically
Une seule arête par clic	One edge per click
{} : {} arête(s){}	{}: {} edge(s){}
Sélection impossible ({})	Selection not possible ({})
Limite Z : sélection d'arêtes	Z limit: edge selection
Zone intérieure : chaîne d'arêtes (îlot)	Inner zone: edge chain (island)
Limite : chaîne d'arêtes	Limit: edge chain
{} arête(s) — une ou plusieurs en haut, une ou plusieurs en bas : Ztop = Zmax, Zbot = Zmin	{} edge(s) — one or more at the top, one or more at the bottom: Ztop = Zmax, Zbot = Zmin
{} arête(s) retenue(s){}	{} edge(s) selected{}
dont {} cliquée(s) + tangentes	of which {} clicked + tangents
Arêtes tangentes auto	Auto tangent edges
OK · appliquer la limite Z	OK · apply the Z limit
OK · utiliser comme îlot	OK · use as island
OK · utiliser comme limite	OK · use as limit
{} : annulée, limite inchangée	{}: canceled, limit unchanged
Haut et bas sont re-suivis à chaque rejeu (ancres des germes) ; éditer un champ casse le lien, une arête perdue met la fiche en alerte (valeurs gardées)	Top and bottom are re-followed at each replay (seed anchors); editing a field breaks the link, a lost edge puts the card in warning (values kept)
Îlot à préserver : l'ébauche usine HORS de cette boucle (outil au moins à un rayon + marge du contour — règle outil fixée, pas de choix de côté). Re-suivi automatique à chaque rejeu comme la zone extérieure	Island to preserve: roughing machines OUTSIDE this loop (tool at least one radius + margin from the outline — fixed tool rule, no side choice). Automatically re-followed at each replay like the outer zone
La boucle est re-suie automatiquement à chaque rejeu (ancres des germes) ; si les arêtes ont trop bougé, la fiche passe en alerte. Chaîne ouverte : refermée d'office en segment droit	The loop is re-followed automatically at each replay (seed anchors); if the edges moved too much, the card goes into warning. Open chain: automatically closed with a straight segment
{} : aucune arête — limite inchangée	{}: no edge — limit unchanged
Limite Z : sélection invalide (haut > bas requis) — inchangée	Z limit: invalid selection (top > bottom required) — unchanged
limite Z par arêtes	Z limit by edges
Limite Z : haut {} → bas {} ({} arêtes) enregistrée	Z limit: top {} → bottom {} ({} edges) saved
{} : boucle dégénérée — limite inchangée	{}: degenerate loop — limit unchanged
zone intérieure en chaîne	inner zone as chain
limite en chaîne	limit as chain
{} : {} ({} arêtes) enregistrée	{}: {} ({} edges) saved
îlot	island
{} : validation impossible ({})	{}: confirmation not possible ({})
Posage source introuvable : choisissez-en un	Source setup not found: choose one
FAO : posage « {} » (brut du posage affiché), génération {}/{}	CAM: setup “{}” (setup stock shown), generation {}/{}
outil trop petit : le contact haut du chanfrein est à Ø{}, l'outil fait Ø{}	tool too small: the top contact of the chamfer is at Ø{}, the tool is Ø{}
Fraise à chanfreiner D6 90°	Chamfer mill D6 90°
Arêtes à chanfreiner	Edges to chamfer
{} arête(s), boucle {}	{} edge(s), loop {}
en 3D, Z {} → {}	in 3D, Z {} → {}
à l'EXTÉRIEUR (arête de bossage)	on the OUTSIDE (boss edge)
à l'INTÉRIEUR (arête de poche / de trou)	on the INSIDE (pocket / hole edge)
aucune arête — cliquez les arêtes du HAUT à chanfreiner	no edge — click the TOP edges to chamfer
Sélectionner les arêtes	Select edges
Cliquez les arêtes du haut de la paroi à chanfreiner (contour d'un bossage, bord d'une poche ou d'un trou). La cote de l'arête est prise sur la sélection	Click the top edges of the wall to chamfer (outline of a boss, edge of a pocket or hole). The edge dimension is taken from the selection
Largeur du chanfrein sur la face du dessus (mm). La hauteur sur la paroi suit l'angle de l'outil (90° : égale à la largeur)	Chamfer width on the top face (mm). The height on the wall follows the tool angle (90°: equal to the width)
Décalage de pointe	Tip offset
La pointe descend de cette valeur sous le chanfrein : le flanc coupe, pas la pointe (fragile). 0,2 à 0,5 mm	The tip goes down by this value below the chamfer: the flank cuts, not the (fragile) tip. 0.2 to 0.5 mm
Côté	Side
Auto (matière)	Auto (material)
Extérieur	Outside
Côté de l'outil par rapport aux arêtes : déduit de la matière par défaut	Tool side relative to the edges: deduced from the material by default
Opposition	Conventional
Sens de coupe	Cutting direction
Parcours	Toolpath
Plan · Z fixe	Plane · fixed Z
Une passe à plat, à la cote de l'arête la plus haute	A flat pass at the dimension of the highest edge
3D · suit l'arête	3D · follows the edge
La pointe suit le Z de l'arête point par point (dessus en pente, bord gauche) ; l'axe de l'outil reste vertical (3 axes)	The tip follows the edge Z point by point (sloped top, left edge); the tool axis stays vertical (3 axes)
Chanfrein plan ou 3D	Flat or 3D chamfer
Arêtes non planes (Z {} → {}) : choisissez « 3D » pour que le chanfrein suive l'arête	Non-planar edges (Z {} → {}): choose “3D” so that the chamfer follows the edge
Arêtes planes : le parcours 3D est identique au parcours plan	Planar edges: the 3D toolpath is identical to the flat toolpath
L'outil T{} ({}) n'a pas de cône : choisissez une fraise à chanfreiner ou un foret à pointer	Tool T{} ({}) has no cone: choose a chamfer mill or a spot drill
Créer une fraise à chanfreiner Ø6 90°	Create a Ø6 90° chamfer mill
outil de chanfrein	chamfer tool
Ajoute à la liste d'outils une fraise à chanfreiner Ø6 à 90° (pointe Ø0,5) et l'affecte à cette opération	Adds a Ø6 90° chamfer mill (tip Ø0.5) to the tool list and assigns it to this operation
Ø de pointe	Tip Ø
Diamètre du méplat au bout de la fraise à chanfreiner T{} (0 = pointe vive). C'est la valeur de la fiche de l'outil : la changer ici la change pour toutes ses opérations	Diameter of the flat at the end of chamfer mill T{} (0 = sharp tip). This is the value of the tool card: changing it here changes it for all its operations
fiche de l'outil T{}	card of tool T{}
méplat au bout	flat at the end
pointe vive	sharp tip
{}Outil {}°{} : chanfrein {} × {} mm ; pointe {}, axe à {} mm de l'arête ; contact haut sur Ø{}. Le Z est celui du BOUT de l'outil{}, là où la CN mesure sa longueur	{}Tool {}°{}: chamfer {} × {} mm; tip {}, axis {} mm from the edge; top contact on Ø{}. The Z is that of the TIP of the tool{}, where the CNC measures its length
{} mm sous l'arête (parcours 3D, axe outil en Z)	{} mm below the edge (3D toolpath, tool axis in Z)
méplat Ø{})	flat Ø{})
Si la pointe réelle de T{} est vive, mettez Ø de pointe = 0 : avec Ø{} déclaré, le flanc passe {} mm trop loin et le chanfrein ne ferait que {} mm au lieu de {}	If the real tip of T{} is sharp, set Tip Ø = 0: with Ø{} declared, the flank passes {} mm too far and the chamfer would be only {} mm instead of {}
Fraise à chanfreiner D{}°	Chamfer mill D{}°
Posage tour : les chanfreins auto vont dans un posage de fraisage — choisissez-en un dans l'arbre FAO	Lathe setup: auto chamfers go into a milling setup — choose one in the CAM tree
Chanfreins auto : aucun chanfrein ni arête vive visible d'en haut dans ce posage{}	Auto chamfers: no chamfer or sharp edge visible from above in this setup{}
bords de trous laissés aux perçages)	hole edges left to drilling)
chanfreins auto	auto chamfers
T{} (opération déjà posée)	T{} (operation already placed)
créée)	created)
Chanfreins auto : {} chanfrein(s) du modèle, {} arête(s) vive(s) à ébavurer{} — {}	Auto chamfers: {} chamfer(s) of the model, {} sharp edge(s) to deburr{} — {}
{} bord(s) de trou laissé(s) aux perçages	{} hole edge(s) left to drilling
{} fraisure(s) laissée(s) aux perçages	{} countersink(s) left to drilling
{} face(s) inclinée(s) hors {}–{}° laissée(s) de côté (dépouille, cône)	{} inclined face(s) outside {}–{}° left aside (draft, cone)
Choisies à la main	Chosen by hand
Vous cliquez les arêtes du haut à chanfreiner	You click the top edges to chamfer
Automatique (toute la pièce)	Automatic (whole part)
Tous les chanfreins dessinés et, si coché, toutes les arêtes vives visibles d'en haut : trouvés seuls, pièce ConceptCAD ou STEP	All drawn chamfers and, if checked, all sharp edges visible from above: found automatically, ConceptCAD or STEP part
Arêtes choisies à la main, ou reconnues automatiquement sur toute la pièce (chanfreins dessinés + ébavurage)	Edges chosen by hand, or recognized automatically on the whole part (drawn chamfers + deburring)
Reconnaissance automatique	Automatic recognition
{} chanfrein(s) du modèle, {} arête(s) vive(s) ébavurée(s), {} trajet(s) enchaînés au plus court{}	{} chamfer(s) of the model, {} sharp edge(s) deburred, {} path(s) chained shortest-first{}
{} petit(s) trou(s) en plongée	{} small hole(s) plunged
{} arrêté(s) avant une paroi : {} mm que la fraise Ø{} n'atteint pas (une fraise plus petite irait plus près)	{} stopped before a wall: {} mm that the Ø{} cutter does not reach (a smaller cutter would go closer)
{} arête(s) déjà chanfreinée(s) par une autre opération Chanfrein : sautée(s)	{} edge(s) already chamfered by another Chamfer operation: skipped
{} chanfrein(s) d'un autre angle : autre opération	{} chamfer(s) of another angle: another operation
bords de trous et fraisures : laissés aux perçages	hole edges and countersinks: left to drilling
{} trop large(s) pour l'outil	{} too wide for the tool
Chanfreins et arêtes vives relus sur la pièce à chaque calcul (pièce ConceptCAD ou STEP)	Chamfers and sharp edges re-read on the part at each computation (ConceptCAD or STEP part)
Chanfreins du modèle	Model chamfers
Usine les chanfreins dessinés sur la pièce (même angle que la fraise), lus sur la forme : pièce ConceptCAD ou STEP	Machines the chamfers drawn on the part (same angle as the cutter), read from the shape: ConceptCAD or STEP part
Ébavurer les arêtes vives	Deburr sharp edges
Casse toutes les arêtes vives saillantes visibles d'en haut (dessus / paroi verticale), sauf les bords de trous (pointage des perçages)	Breaks all protruding sharp edges visible from above (top / vertical wall), except hole edges (spot drilling of holes)
Largeur du chanfrein d'ébavurage (mm)	Deburring chamfer width (mm)
L'outil T{} n'a pas de cône : choisissez une fraise à chanfreiner	Tool T{} has no cone: choose a chamfer mill
Fraise T{} à {}° : chanfreins du modèle à {}° seulement ; les autres angles ont leur opération	Cutter T{} at {}°: model chamfers at {}° only; other angles have their own operation
Fraise 3 tailles : la rainure ne se voit qu'avec « moteur : lisse »	3-flute cutter: the slot only shows with “engine: smooth”
Rainure (fraise 3 tailles)	Slot (slotting cutter)
Hauteur de la rainure au-dessus du Bas (défaut : l'épaisseur du disque, {} mm = une seule passe)	Slot height above the Bottom (default: the disc thickness, {} mm = a single pass)
décalage en hauteur	height offset
Monte (+) ou descend (−) la rainure par rapport au Bas (l'arête la plus basse du contour)	Raises (+) or lowers (−) the slot relative to the Bottom (the lowest edge of the contour)
décalage dans la paroi	wall offset
Décale la fraise par rapport au contour : + = elle entre plus loin dans la matière (rainure creusée dans une paroi droite), − = elle reste en retrait	Offsets the cutter relative to the contour: + = it goes deeper into the material (slot cut into a straight wall), − = it stays back
{} passe(s) en hauteur · disque Ø{} × {} · profondeur sans que le col frotte : {} mm{}	{} pass(es) in height · disc Ø{} × {} · depth without the neck rubbing: {} mm{}
Rainure de Z {} à Z {}	Slot from Z {} to Z {}
décalée de {} mm dans la paroi	offset by {} mm into the wall
à l'EXTÉRIEUR (bossage)	on the OUTSIDE (boss)
à l'INTÉRIEUR (poche)	on the INSIDE (pocket)
aucun contour — cliquez les arêtes du contour à rainurer (Bas = la plus basse)	no contour — click the edges of the contour to slot (Bottom = the lowest)
aucun profil — cliquez les arêtes du BAS de la paroi	no profile — click the BOTTOM edges of the wall
Sélectionner le profil	Select the profile
Cliquez les arêtes du bas de la paroi à contourner : Bas = cette arête, Haut = dessus du brut. Le côté de l'outil est déduit de la matière	Click the bottom edges of the wall to go around: Bottom = this edge, Top = top of the stock. The tool side is deduced from the material
Modèle modifié : arêtes du profil non retrouvées — boucle inchangée (obsolète), re-sélectionnez le profil	Model modified: profile edges not found — loop unchanged (obsolete), select the profile again
Descente	Descent
Paliers	Steps
Niveaux successifs espacés de ap : un tour à plat par niveau	Successive levels spaced by ap: one flat turn per level
Rampe	Ramp
Attaque en haut du contour puis descente en hélice le long du profil, d'un nombre de mm à chaque tour, jusqu'au plan final (Bas) parcouru à plat	Entry at the top of the contour then helical descent along the profile, by a number of mm per turn, down to the final plane (Bottom) traveled flat
Descente en Z : par paliers ou en rampe continue le long du profil	Z descent: by steps or in a continuous ramp along the profile
descente / tour	descent / turn
Descente à chaque tour du contour (mm). Valeur proposée : 10 % du Ø de l'outil, 0,5 mm au moins ; changez-la à volonté (vide ou 0 = revenir à la valeur proposée)	Descent per turn of the contour (mm). Suggested value: 10% of the tool Ø, 0.5 mm at least; change it freely (empty or 0 = back to the suggested value)
{} tour{} jusqu'au Bas	{} turn{} down to the Bottom
Passe la plus proche de la paroi, au dernier calcul	Pass closest to the wall, at the last computation
pas Z	Z step
Pas entre deux passes en hauteur, au plus l'épaisseur du disque ({} mm) : les passes vont du haut de la rainure vers le Bas	Step between two passes in height, at most the disc thickness ({} mm): passes go from the top of the slot toward the Bottom
Descente par passe en Z	Descent per Z pass
Passes latérales (ébauche) : de la plus éloignée vers la paroi, écartées de ae	Lateral passes (roughing): from the farthest toward the wall, spaced by ae
Écart entre deux passes latérales	Gap between two lateral passes
Finition (mm)	Finishing (mm)
Passe de finition : l'ébauche laisse une surépaisseur sur la paroi, enlevée ensuite par un seul tour{}	Finishing pass: roughing leaves stock on the wall, removed afterwards by a single turn{}
à pleine hauteur	at full height
Épaisseur laissée sur la paroi par l'ébauche et enlevée par la passe de finition (0 = plus de passe de finition)	Thickness left on the wall by roughing and removed by the finishing pass (0 = no more finishing pass)
Même fraise	Same cutter
Fraise de finition : une autre fraise fait la passe dans une opération « Finition du contour », juste après celle-ci (changement d'outil). Même fraise : la passe se fait à la fin de cette opération	Finishing cutter: another cutter does the pass in a “Contour finishing” operation, right after this one (tool change). Same cutter: the pass is done at the end of this operation
Un tour à pleine hauteur avec cette fraise : opération suivante de la liste	One full-height turn with this cutter: next operation in the list
Côté et sens	Side and direction
Auto · selon la matière	Auto · by material
Bossage : outil à l'extérieur ; poche : outil à l'intérieur (section du solide à mi-hauteur)	Boss: tool outside; pocket: tool inside (solid section at mid-height)
Outil à l'extérieur du profil	Tool outside the profile
Outil à l'intérieur du profil	Tool inside the profile
Côté de l'outil par rapport au profil	Tool side relative to the profile
Matière à droite de l'avance (broche M3) : meilleur état de surface	Material on the right of the feed (spindle M3): best surface finish
Matière à gauche de l'avance	Material on the left of the feed
Entrée / sortie	Lead-in / lead-out
Approche droite puis quart de cercle tangent au contour, et de même à la sortie	Straight approach then quarter circle tangent to the contour, and likewise at the exit
Tout droit, sans arc : dans le prolongement de la passe (zones d'entrée et de sortie) là où la place le permet, sinon perpendiculaire au contour	Straight, without arc: in line with the pass (entry and exit zones) where space allows, otherwise perpendicular to the contour
Forme de l'entrée et de la sortie du disque	Shape of the disc entry and exit
Rayon des quarts de cercle tangents d'entrée et de sortie, côté libre	Radius of the tangent entry and exit quarter circles, free side
Entrée perpendiculaire seulement : longueur parcourue au-delà du point de départ avant la sortie. Dans le prolongement, le tour revient exactement au départ	Perpendicular entry only: length traveled beyond the start point before exiting. In line, the turn returns exactly to the start
Longueur parcourue au-delà du point de départ avant la sortie (pas de marque)	Length traveled beyond the start point before exiting (no mark)
zone d'entrée	entry zone
Distance entre le bord de la matière (la pièce, ou le brut qui dépasse : le disque le traverse) et le centre du disque quand il descend, dans le prolongement (défaut : rayon + 10 = {} mm)	Distance between the edge of the material (the part, or overhanging stock: the disc goes through it) and the disc center when it descends, in line (default: radius + 10 = {} mm)
zone de sortie	exit zone
Distance entre le bord de la matière (la pièce, ou le brut qui dépasse : le disque le traverse) et le centre du disque quand il remonte, dans le prolongement (défaut : rayon + 10 = {} mm)	Distance between the edge of the material (the part, or overhanging stock: the disc goes through it) and the disc center when it rises, in line (default: radius + 10 = {} mm)
{} passe(s) entrée et sortie dans le prolongement	{} pass(es) entry and exit in line
{} passe(s) perpendiculaire(s) : pas de place dans le prolongement (allongez ou raccourcissez les zones, ou départ à un coin saillant)	{} perpendicular pass(es): no room in line (lengthen or shorten the zones, or start at a protruding corner)
traverse jusqu'à {} mm de brut avant la pièce	goes through up to {} mm of stock before the part
Là où la fraise ne touche aucune matière (hors du brut, ou matière déjà enlevée par les opérations précédentes du posage), elle remonte et va en rapide jusqu'au prochain point d'entrée en matière, au lieu de parcourir le vide en avance	Where the cutter touches no material (outside the stock, or material already removed by the previous operations of the setup), it lifts and rapids to the next entry point into the material, instead of traveling through empty space at feed
rapide dans le vide	rapid through air
Rapide dans le vide	Rapid through air
{} saut(s){}	{} jump(s){}
{} passe(s) dans le vide retirée(s)	{} pass(es) through air removed
Ponts de matière laissés pour tenir la pièce en détourage traversant (0 = aucun), répartis sur le profil	Material bridges left to hold the part in through cutting (0 = none), spread over the profile
Largeur d'une attache le long du profil	Width of a tab along the profile
Hauteur de l'attache au-dessus du Bas	Height of the tab above the Bottom
Surépaisseur laissée sur la paroi (0 = à la cote ; négative : au-delà de la cote, jusqu'à {} mm)	Stock left on the wall (0 = to dimension; negative: beyond the dimension, down to {} mm)
Surépaisseur au-dessus du Bas (négative : sous le Bas, jusqu'à {} mm)	Stock above the Bottom (negative: below the Bottom, down to {} mm)
le long de {} arête(s)	along {} edge(s)
arête à sélectionner)	edge to select)
côté {}	side {}
Découpe 3 tailles {} Z {} -> {}	Slotting cut {} Z {} -> {}
à travers	through
Zone de découpe	Cut zone
Choisissez une fraise 3 tailles dans l'onglet Outil (Outils → type « Fraise 3 tailles ») : cette opération ne sert qu'avec elle	Choose a slotting cutter in the Tool tab (Tools → type “Slotting cutter”): this operation is only used with it
Trajet	Path
Le disque avance selon X et vient tout seul sur la face de la pièce du côté choisi	The disc advances along X and comes by itself onto the part face on the chosen side
Le disque avance selon Y et vient tout seul sur la face de la pièce du côté choisi	The disc advances along Y and comes by itself onto the part face on the chosen side
Le long d'une arête	Along an edge
Une arête droite (ou une suite d'arêtes) cliquée sur le modèle : le disque la suit, la matière est du côté où la pièce se trouve	A straight edge (or a series of edges) clicked on the model: the disc follows it, the material is on the side where the part is
Direction de la découpe	Cut direction
Face de la pièce du côté {} négatif	Part face on the negative {} side
Face de la pièce du côté {} positif	Part face on the positive {} side
Les deux	Both
Une découpe de chaque côté : la première finie, puis la seconde	One cut on each side: the first finished, then the second
Face de la pièce attaquée par le disque	Part face attacked by the disc
aucune arête — cliquez l'arête à suivre	no edge — click the edge to follow
Modèle modifié : arête non retrouvée — trajet inchangé (obsolète), re-sélectionnez l'arête	Model modified: edge not found — path unchanged (obsolete), select the edge again
Le disque entre dans la face de la pièce de la profondeur donnée ; le plan de coupe est le dessous du disque	The disc enters the part face by the given depth; the cutting plane is the bottom of the disc
Tronçonner : le disque traverse toute la matière (pièce et brut) et ressort de l'autre côté ; le plan de coupe est le dessus du disque (la face qui reste sous la pièce)	Cut-off: the disc goes through all the material (part and stock) and exits on the other side; the cutting plane is the top of the disc (the face that stays under the part)
Profondeur donnée, ou à travers (tronçonner)	Given depth, or through (cut-off)
Décale la fraise par rapport à l'arête : + = elle entre plus loin dans la matière, − = elle reste en retrait (0 = jusqu'à l'arête)	Offsets the cutter relative to the edge: + = it goes deeper into the material, − = it stays back (0 = up to the edge)
Profondeur de la découpe depuis la face la plus avancée de la pièce (mm) : le disque vient tout seul sur la face, puis entre de cette valeur. Au plus {} mm avant que le col frotte	Cut depth from the most advanced face of the part (mm): the disc comes by itself onto the face, then enters by this value. At most {} mm before the neck rubs
{} (défaut : l'épaisseur du disque, {} mm = une seule passe)	{} (default: the disc thickness, {} mm = a single pass)
Hauteur de la découpe sous le plan de coupe	Cut height below the cutting plane
Hauteur de la découpe au-dessus du plan de coupe	Cut height above the cutting plane
{} passe(s) en hauteur · disque Ø{} × {} · col Ø{} : {} mm de profondeur au plus	{} pass(es) in height · disc Ø{} × {} · neck Ø{}: {} mm depth at most
Découpe de Z {} à Z {}	Cut from Z {} to Z {}
plan de coupe = dessus du disque, onglet Hauteurs)	cutting plane = top of the disc, Heights tab)
plan de coupe : Bas, onglet Hauteurs)	cutting plane: Bottom, Heights tab)
face {} à {}, de {} à {}	face {} at {}, from {} to {}
à travers : {} mm de matière (+ 1 mm de sortie)	through: {} mm of material (+ 1 mm exit)
Aucune arête : cliquez l'arête à suivre	No edge: click the edge to follow
Ni pièce ni brut sous le plan de coupe : vérifiez le plan de coupe dans l'onglet Hauteurs	Neither part nor stock under the cutting plane: check the cutting plane in the Heights tab
Aucune pièce à la hauteur de la découpe : vérifiez le plan de coupe (Bas) dans l'onglet Hauteurs. Pour couper sous la pièce (tronçonner) : profondeur « à travers »	No part at the cut height: check the cutting plane (Bottom) in the Heights tab. To cut under the part (cut-off): “through” depth
Matière trop large pour la traverser d'un seul côté avec ce disque (au plus son rayon, {} mm) : coupez des deux côtés (Côté : Les deux) ou prenez un plus grand disque	Material too wide to go through from one side with this disc (at most its radius, {} mm): cut from both sides (Side: Both) or take a larger disc
Profondeur plus grande que le rayon du disque : la fraise est ramenée sur la face	Depth greater than the disc radius: the cutter is brought back onto the face
Pas entre deux passes en hauteur, au plus l'épaisseur du disque ({} mm) : les passes vont du haut de la découpe vers le plan de coupe	Step between two passes in height, at most the disc thickness ({} mm): passes go from the top of the cut toward the cutting plane
Passes latérales : de la moins profonde à la plus profonde, écartées de ae	Lateral passes: from the shallowest to the deepest, spaced by ae
Épaisseur laissée par les passes puis enlevée par une passe de finition à la profondeur finale (0 = pas de passe séparée)	Thickness left by the passes then removed by a finishing pass at the final depth (0 = no separate pass)
Sens de coupe : il fixe le bout par lequel le disque entre	Cutting direction: it sets the end where the disc enters
Distance entre le bord de la matière (la pièce, ou le brut qui dépasse) et le centre du disque à son départ (mm) : il descend là, puis entre tout droit en coupant le brut. Défaut : rayon + 10 = {} mm (10 mm de jour)	Distance between the edge of the material (the part, or overhanging stock) and the disc center at its start (mm): it descends there, then enters straight cutting the stock. Default: radius + 10 = {} mm (10 mm of clearance)
Distance entre le bord de la matière (la pièce, ou le brut qui dépasse) et le centre du disque à l'arrivée (mm) : il sort tout droit jusque-là, puis remonte. Défaut : rayon + 10 = {} mm	Distance between the edge of the material (the part, or overhanging stock) and the disc center at the end (mm): it exits straight to there, then rises. Default: radius + 10 = {} mm
Entrée et sortie droites, dans le prolongement de la passe : pas d'arc. Le disque descend et remonte seulement dehors, hors du brut : il traverse le brut qui dépasse de la pièce (matière à couper)	Straight entry and exit, in line with the pass: no arc. The disc descends and rises only outside, off the stock: it goes through the stock overhanging the part (material to cut)
Surépaisseur laissée au fond de la découpe (0 = à la cote)	Stock left at the bottom of the cut (0 = to dimension)
Surépaisseur laissée sur le dessus et le dessous de la découpe	Stock left on the top and bottom of the cut
Entrée : point de départ	Entry: start point
Point choisi en faisant glisser la fraise dans la vue (repère de l'opération)	Point chosen by dragging the cutter in the view (operation coordinate system)
Le parcours choisit lui-même son départ	The toolpath chooses its own start
départ automatique	automatic start
Faites glisser la fraise (ou le foret) affichée dans la vue jusqu'à l'endroit où l'usinage doit commencer : elle y reste, et le parcours part du point le plus proche	Drag the cutter (or drill) shown in the view to where machining should begin: it stays there, and the toolpath starts from the nearest point
départ de l'opération	operation start
Usinage « {} » : une face choisie n'existe plus	Machining “{}”: a chosen face no longer exists
{} : cliquez les faces (un clic sur une face choisie la retire){} — Échap ou « Terminer » pour finir	{}: click faces (a click on a chosen face removes it){} — Esc or “Finish” to end
Faces INTOUCHABLES (rouge)	UNTOUCHABLE faces (red)
Faces USINABLES (bleu)	MACHINABLE faces (blue)
Maj+clic = tout le solide	Shift+click = whole solid
solide « {} » {}	solid “{}” {}
ajouté	added
avec {} face(s) tangente(s)	with {} tangent face(s)
Aucune face ici — cliquez sur le modèle	No face here — click on the model
faces intouchables	untouchable faces
faces usinables	machinable faces
{} — {} élément(s). Parcours à régénérer	{} — {} item(s). Toolpath to regenerate
Intouchables	Untouchable
Usinables	Machinable
{} élément{}	{} item{}
Fermer la saisie	Close the input
Cliquez les faces que la fraise ne doit JAMAIS toucher (Maj+clic : tout le solide, ex. étau, bride)	Click the faces the cutter must NEVER touch (Shift+click: whole solid, e.g. vise, clamp)
Cliquez les faces à usiner : seules elles sont finies	Click the faces to machine: only they are finished
Vider la liste	Clear the list
faces tangentes	tangent faces
Un clic choisit aussi les faces raccordées en tangence (ensemble de faces tangentes, comme Fusion 360)	A click also selects the faces joined in tangency (set of tangent faces, like Fusion 360)
Distance minimale entre l'outil et les faces intouchables (mm)	Minimum distance between the tool and the untouchable faces (mm)
interdire devant la face	forbid in front of the face
Aucune passe DEVANT les faces rouges : le volume entre chaque face rouge et le bord du brut, le long de sa normale, est interdit (le brut y reste). Sans la case : l'outil peut usiner jusqu'à la marge de la face	No pass IN FRONT of the red faces: the volume between each red face and the stock edge, along its normal, is forbidden (the stock stays there). Without the box: the tool can machine up to the face margin
Interdire devant la face	Forbid in front of the face
Choisissez les faces usinables (bleu) : les passes les suivent à distance constante mesurée sur la surface, de leurs bords vers le centre	Choose the machinable faces (blue): passes follow them at constant distance measured on the surface, from their edges toward the center
Reprise d'ébauche	Rest roughing
Finition des parois	Wall finishing
Parois · manques	Walls · missed areas
Fraise plate	Flat end mill
Fraise torique	Bull nose mill
Fraise boule	Ball end mill
Boule D{}	Ball D{}
Torique D{} R{}	Bull nose D{} R{}
Débourrage de toute la pièce, matière laissée sur parois et fonds	Roughing of the whole part, material left on walls and floors
Fraise plus petite, seulement là où l'ébauche a laissé de la matière (coins serrés)	Smaller cutter, only where roughing left material (tight corners)
Juste après l'ébauche : un tour des parois à chaque fond (et le fond s'il en reste), sans refaire les tours déjà faits plus bas	Right after roughing: one turn of the walls at each floor (and the floor if some remains), without redoing turns already made lower down
Fonds et formes, crêtes constantes	Floors and shapes, constant cusp
Petite fraise, seulement les coins que la fraise de finition n'atteint pas	Small cutter, only the corners the finishing cutter does not reach
plus petit coin intérieur R{}	smallest inside corner R{}
aucun coin intérieur arrondi	no rounded inside corner
formes gauches	warped shapes
congés de fond R{}	floor fillets R{}
formes inclinées	inclined shapes
fonds plats	flat floors
parois jusqu'à {} mm	walls up to {} mm
Pièce lue : {}. Un outil par opération : pris dans la bibliothèque, ou créé avec les cotes ci-dessous. Les perçages ne sont pas touchés	Part read: {}. One tool per operation: taken from the library, or created with the dimensions below. Holes are not touched
Créer : {} (neuf)	Create: {} (new)
Matière laissée par l'ébauche	Material left by roughing
mm, sur les parois (et sur les fonds si la finition de l'ébauche est décochée)	mm, on the walls (and on the floors if roughing finish is unchecked)
Matière laissée sur les fonds	Material left on the floors
mm — 0 : l'ébauche fait les fonds à la cote, la finition de l'ébauche ne fait que les parois ; plus de 0 : elle fait les parois et le fond	mm — 0: roughing makes the floors to dimension, roughing finish only does the walls; more than 0: it does the walls and the floor
Paliers de la finition	Finishing steps
1 = une passe à chaque fond (sans refaire les tours déjà faits plus bas), 2 = deux passes en Z… (la fraise des manques a les siens, selon son Ø)	1 = one pass at each floor (without redoing turns already made lower down), 2 = two Z passes… (the cutter for missed areas has its own, depending on its Ø)
Créer la gamme	Create the process plan
Posage tour : le fraisage auto va dans un posage de fraisage — choisissez-en un dans l'arbre FAO	Lathe setup: auto milling goes into a milling setup — choose one in the CAM tree
fraisage auto	auto milling
Fraisage auto créé : {}	Auto milling created: {}
Fraisage auto : choisissez ou créez l'outil de chaque opération, puis « Créer la gamme »	Auto milling: choose or create the tool for each operation, then “Create the process plan”
Écart entre deux passes voisines, mesuré sur la surface (mm). Hauteur de crête ≈ pas²/(8·R)	Gap between two neighboring passes, measured on the surface (mm). Cusp height ≈ step²/(8·R)
Toutes les boucles dans le même sens (côté déjà usiné à droite)	All loops in the same direction (already machined side on the right)
Alterné	Alternating
Le sens s'inverse d'une boucle à la suivante (comme la Géodésique de Fusion 360)	The direction reverses from one loop to the next (like Fusion 360 Geodesic)
Sens de coupe des boucles	Loop cutting direction
Matière laissée sur les faces choisies (mm). 0 = à la cote. Négative : la fraise creuse sous les faces (au plus le rayon de bout : {} mm avec cette fraise)	Stock left on the selected faces (mm). 0 = on size. Negative: the cutter digs below the faces (at most the corner radius: {} mm with this cutter)
Fraise droite refusée : la géodésique demande une fraise boule ou torique (contact ponctuel)	Flat end mill rejected: geodesic requires a ball or bull nose end mill (point contact)
Diag : aucune face exploitable (faces à choisir, ou modèle absent)	Diag: no usable face (faces to select, or model missing)
Diag : {} niveau(x) · {} passe(s) dont {} de reste · {} glissement(s) au contact · {} remontée(s) · {} ms	Diag: {} level(s) · {} pass(es) including {} rest · {} slide(s) on contact · {} retract(s) · {} ms
nouvelle esquisse FAO	new CAM sketch
Esquisse FAO {}	CAM sketch {}
supprimer une esquisse FAO	delete a CAM sketch
Corps FAO : dessinez d'abord une esquisse FAO (contour fermé) — ruban « Esquisse »	CAM body: first draw a CAM sketch (closed profile) — "Sketch" ribbon
nouveau corps FAO	new CAM body
Corps FAO {}	CAM body {}
Corps FAO : l'esquisse « {} » n'a pas de contour fermé — corps vide	CAM body: sketch "{}" has no closed profile — empty body
supprimer un corps FAO	delete a CAM body
prisme vide	empty prism
découpe	cut
Esquisses propres à la FAO (plan XY du posage) — jamais visibles en CAO ni en mise en plan	CAM-only sketches (setup XY plane) — never visible in CAD or in the drawing
Nouvelle esquisse FAO (plan XY du posage)	New CAM sketch (setup XY plane)
Clic = modifier l'esquisse	Click = edit the sketch
Afficher / masquer l'esquisse dans la vue	Show / hide the sketch in the view
{} · {} traits	{} · {} lines
Nouveau corps FAO depuis cette esquisse	New CAM body from this sketch
Supprimer l'esquisse (et ses corps)	Delete the sketch (and its bodies)
Corps FAO : murs infranchissables (étau, brides, zones interdites) ou matière ajoutée à la pièce (trou comblé) — rôle dans la fiche du corps	CAM body: impassable walls (vise, clamps, no-go zones) or material added to the part (filled hole) — role in the body card
Nouveau corps FAO : extrusion de la dernière esquisse FAO	New CAM body: extrusion of the last CAM sketch
Clic = fiche du corps	Click = body card
Activer / désactiver le corps (un corps désactivé n'arrête plus l'outil)	Enable / disable the body (a disabled body no longer stops the tool)
pièce)	part)
Corps FAO · {}	CAM body · {}
esquisse du corps	body sketch
Esquisse FAO extrudée (contours fermés, trous et cercles compris)	Extruded CAM sketch (closed profiles, holes and circles included)
Ouvrir l'esquisse dans l'éditeur	Open the sketch in the editor
Rôle	Role
L'outil ne touche jamais le corps (étau, brides, zone interdite)	The tool never touches the body (vise, clamps, no-go zone)
Matière de la pièce	Part material
Le corps s'ajoute à la pièce usinée : trou comblé, forme complétée — les opérations l'usinent comme la pièce	The body is added to the machined part: filled hole, completed shape — operations machine it like the part
rôle du corps	body role
Mur infranchissable, ou matière ajoutée à la pièce à usiner	Impassable wall, or material added to the part to machine
Solide	Solid
Prisme des contours fermés de l'esquisse	Prism of the sketch's closed profiles
Parois sans épaisseur le long de chaque trait (même ouvert) ; hauteur 0 : surface plane des contours fermés	Zero-thickness walls along each line (even open); height 0: flat surface of the closed profiles
type du corps	body type
Solide (volume) ou surface simple (paroi, plancher)	Solid (volume) or simple surface (wall, floor)
Départ Z	Start Z
Cote de départ le long de la normale de l'esquisse (Z du posage), mm	Start dimension along the sketch normal (setup Z), mm
Hauteur de l'extrusion (mm) — négative : vers le bas ; 0 (surface) : surface plane à la cote de départ	Extrusion height (mm) — negative: downward; 0 (surface): flat surface at the start dimension
Distance minimale entre l'outil (flanc et pointe) et le corps, mm	Minimum distance between the tool (flank and tip) and the body, mm
Actif	Active
Surface vide : aucun trait fort (hauteur 0 : aucun contour fermé)	Empty surface: no strong line (height 0: no closed profile)
Corps vide : l'esquisse n'a aucun contour fermé (traits forts) — type Surface pour des traits ouverts	Empty body: the sketch has no closed profile (strong lines) — use Surface type for open lines
Matière de la pièce pour TOUTES les opérations du posage qui lisent le modèle (ébauche 3D, finitions, géodésique, contour sur profil, chanfrein…) : le corps est réuni à la pièce, un trou comblé n'est plus usiné. Pour combler un trou, dessinez son contour (même Ø) et montez jusqu'à la face à reconstituer. Perçages inchangés. Visible seulement en FAO	Part material for ALL setup operations that read the model (3D roughing, finishing, geodesic, profile contour, chamfer…): the body is merged with the part, a filled hole is no longer machined. To fill a hole, draw its outline (same Ø) and extrude up to the face to rebuild. Drilling unchanged. Visible in CAM only
Mur infranchissable pour TOUTES les opérations du posage : l'outil ne touche jamais le corps (ou la surface) gonflé de la marge — coupes reprises par le haut, rapides relevés au-dessus, trous retirés. Visible seulement en FAO	Impassable wall for ALL setup operations: the tool never touches the body (or surface) inflated by the margin — cuts resumed from above, rapids lifted above it, holes removed. Visible in CAM only
Supprimer ce corps (l'esquisse reste)	Delete this body (the sketch stays)
Retour à la fiche du posage	Back to the setup card
ce fichier n'est pas un catalogue d'outils ConceptCAD	this file is not a ConceptCAD tool catalog
aucune série d'outils utilisable dans ce catalogue	no usable tool series in this catalog
Fabricant	Manufacturer
catalogue « {} » chargé : {} série(s), {} outil(s)	catalog "{}" loaded: {} series, {} tool(s)
catalogue : chargement impossible ({})	catalog: cannot load ({})
Catalogue d'outils	Tool catalog
Charger un catalogue	Load a catalog
Ajouter le fichier .cccatalogue d'un fabricant (gardé dans ce navigateur, pas dans la pièce)	Add a manufacturer's .cccatalogue file (kept in this browser, not in the part)
Aucun catalogue chargé. Un catalogue est un fichier « .cccatalogue » par fabricant : ses séries de fraises, forets et tarauds, avec les conditions de coupe par matière. Chargez-en un pour choisir un outil et l'insérer dans la bibliothèque	No catalog loaded. A catalog is one ".cccatalogue" file per manufacturer: its series of end mills, drills and taps, with cutting conditions per material. Load one to pick a tool and insert it into the library
Matière usinée	Machined material
Dans la fourchette du fabricant	Within the manufacturer's range
Bas (prudent)	Low (cautious)
{} · {} référence(s){}	{} · {} reference(s){}
aucune condition de coupe dans le catalogue : valeurs par défaut à corriger	no cutting conditions in the catalog: default values to correct
Insérer ({})	Insert ({})
Coupe {} · queue Ø{} · longueur {}	Cut {} · shank Ø{} · length {}
{} dents	{} teeth
Ø hors tableau : avance à saisir	Ø outside the table: enter feed
f {} mm/tr	f {} mm/rev
Retirer ce catalogue	Remove this catalog
Oublier le catalogue de ce fabricant dans ce navigateur (les outils déjà insérés restent)	Forget this manufacturer's catalog in this browser (tools already inserted stay)
insérer {} outil(s) du catalogue	insert {} tool(s) from the catalog
{} outil(s) du catalogue {} inséré(s){} : {}	{} tool(s) from catalog {} inserted{}: {}
conditions pour « {} »	conditions for "{}"
fichier illisible (ce n'est pas un fichier d'outils ConceptCAD)	unreadable file (not a ConceptCAD tool file)
ce fichier ne contient pas d'outils ConceptCAD	this file contains no ConceptCAD tools
aucun outil utilisable dans ce fichier	no usable tool in this file
aucun outil à exporter	no tool to export
{} outil(s) exporté(s) : {}	{} tool(s) exported: {}
avec {} porte-outil(s))	with {} tool holder(s))
export des outils impossible : {}	tool export failed: {}
aucun outil importé	no tool imported
importer {} outil(s)	import {} tool(s)
{} outil(s) importé(s) : {}	{} tool(s) imported: {}
import des outils — {}	tool import — {}
import des outils — fichier illisible	tool import — unreadable file
import des outils impossible : {}	tool import failed: {}
Importer des outils	Import tools
{} outils dans le fichier. Cochez ceux à ajouter à « {} »	{} tools in the file. Check those to add to "{}"
Importer les {}	Import the {}
déjà présent	already present
Vitesse de rotation de la broche	Spindle rotation speed
F travail	Cutting F
Avance de coupe (mm/min) : passes, contours, balayages	Cutting feed (mm/min): passes, contours, sweeps
F plongée	Plunge F
Avance de la 1re descente après un rapide (mm/min), et des cycles de perçage	Feed of the 1st descent after a rapid (mm/min), and of drilling cycles
F entrée	Lead-in F
Avance des mouvements d'entrée : rampe, hélice, arc d'approche (mm/min)	Feed of lead-in moves: ramp, helix, approach arc (mm/min)
F remontée	Retract F
Avance des remontées en G1 (sortie de matière en Z, mm/min)	Feed of G1 retracts (leaving material in Z, mm/min)
Vitesse des déplacements rapides (mm/min) — sert à l'estimation du temps ; la machine fait ses G0 à sa propre vitesse	Rapid move speed (mm/min) — used for the time estimate; the machine makes its G0 moves at its own speed
60° · pas {}	60° · pitch {}
ép	thk
Ldég {}	Lclr {}
rainure ≤ {} mm de profondeur (col Ø{})	groove ≤ {} mm deep (neck Ø{})
Ajouter un outil (fraise Ø10 par défaut)	Add a tool (Ø10 end mill by default)
nouvel outil	new tool
Dupliquer	Duplicate
Copier l'outil sélectionné	Copy the selected tool
dupliquer l'outil	duplicate the tool
Supprimer l'outil (impossible s'il est utilisé par une opération ou s'il est le dernier)	Delete the tool (not possible if used by an operation or if it is the last one)
Outil T{} utilisé par {} opération(s) : changez-leur d'outil avant de le supprimer	Tool T{} is used by {} operation(s): change their tool before deleting it
supprimer l'outil	delete the tool
Exporter l'outil	Export the tool
Enregistrer la fiche de l'outil sélectionné (avec son porte-outil) dans un fichier .ccoutils	Save the selected tool's card (with its tool holder) to a .ccoutils file
Tout exporter	Export all
Enregistrer tous les outils de ce posage dans un seul fichier .ccoutils	Save all tools of this setup in a single .ccoutils file
Catalogue	Catalog
Catalogues des fabricants : choisir une fraise, un foret ou un taraud, la matière usinée, et l'insérer avec ses conditions de coupe	Manufacturer catalogs: pick an end mill, drill or tap, the machined material, and insert it with its cutting conditions
Ajouter des outils depuis un fichier .ccoutils : s'il en contient plusieurs, vous choisissez lesquels	Add tools from a .ccoutils file: if it contains several, you choose which ones
Aucun outil	No tool
Numéro, nom, type et matière de l'outil	Tool number, name, type and material
Diamètres et longueurs de l'outil	Tool diameters and lengths
Vitesse de coupe, avances : valeurs par défaut des opérations	Cutting speed, feeds: default values of operations
Porte-outil monté sur cet outil, catalogue standard	Tool holder mounted on this tool, standard catalog
Numéro d'outil (T) dans le magasin	Tool number (T) in the magazine
numéro d'outil	tool number
nom d'outil	tool name
type d'outil	tool type
Carbure	Carbide
Carbure revêtu	Coated carbide
ARS / HSS	HSS
Plaquettes	Inserts
matière d'outil	tool material
Géométrie (mm) — valeurs grisées = défaut calculé, à préciser	Geometry (mm) — grayed values = calculated default, to be specified
Ø pilote d1	Pilot Ø d1
Ø coupe	Cutting Ø
Ø outil	Tool Ø
Diamètre de coupe	Cutting diameter
Rayon de coin	Corner radius
rayon de coin	corner radius
Rayon du coin torique	Bull nose corner radius
Correction du Ø pour le calcul des parcours (mm, + ou −), par exemple −0,035 pour une D10 qui mesure 9,965. + : la fraise est vue plus grosse, il reste plus de matière sur les parois ; − : elle est vue plus petite, elle en enlève plus. Vaut pour toutes les opérations de cet outil ; chaque opération peut en ajouter une autre (onglet Outil)	Ø correction for toolpath calculation (mm, + or −), e.g. −0.035 for a D10 measuring 9.965. +: the cutter is seen as larger, more material is left on the walls; −: it is seen as smaller, it removes more. Applies to all operations of this tool; each operation can add another (Tool tab)
correction de Ø	Ø correction
filet du taraud	tap thread
Sens du filet taillé : à gauche, la broche tourne en sens inverse (M4) à l'entrée et repart en M3 à la sortie	Direction of the cut thread: left-hand, the spindle turns in reverse (M4) on entry and back in M3 on exit
sens du taraud	tap direction
Rangées de dents	Rows of teeth
rangées de dents	rows of teeth
Nombre de dents en hauteur : 1 = mono-dent (tous les pas, une hélice continue sur toute la longueur) ; plusieurs = multi-dents d'un seul pas (un tour d'hélice par tronçon, bien plus rapide)	Number of teeth in height: 1 = single tooth (all pitches, one continuous helix over the full length); several = multi-tooth of a single pitch (one helix turn per section, much faster)
Pas des dents	Tooth pitch
pas de la fraise à fileter	thread mill pitch
Pas du profil de la fraise multi-dents (mm) : il doit être celui du filet	Profile pitch of the multi-tooth cutter (mm): it must be the thread pitch
Angle de pointe	Point angle
angle de pointe	point angle
Angle de pointe du pilote (°) : 118 (DIN 333) — le cône de centrage fait 60°	Pilot point angle (°): 118 (DIN 333) — the centering cone is 60°
Angle de pointe du foret (°) : 140 (défaut) / 135 / 118 ; foret à pointer 90 (ou 120)	Drill point angle (°): 140 (default) / 135 / 118; spot drill 90 (or 120)
Ø corps d2	Body Ø d2
Ø du corps	Body Ø
Diamètre du corps (fin du cône 60°) — défaut DIN 333 forme A	Body diameter (end of the 60° cone) — default DIN 333 form A
Long. pilote	Pilot length
longueur du pilote	pilot length
Longueur du pilote d1 depuis la pointe jusqu'au début du cône 60° — défaut DIN 333 forme A	Length of pilot d1 from the tip to the start of the 60° cone — default DIN 333 form A
angle de la fraise à chanfreiner	chamfer mill angle
Angle inclus du cône (°) : 90 pour un chanfrein à 45°, 60, 120	Included angle of the cone (°): 90 for a 45° chamfer, 60, 120
Diamètre du méplat en bout de la fraise à chanfreiner (0 = pointe vive). Le Z du chanfrein est donné au bout de l'outil : un Ø de pointe plus grand que le vrai donne un chanfrein plus petit	Diameter of the flat at the tip of the chamfer mill (0 = sharp point). The chamfer Z is given at the tool tip: a tip Ø larger than the real one gives a smaller chamfer
nombre de dents	number of teeth
Nombre de dents (sert au calcul de F = fz × z × S)	Number of teeth (used to calculate F = fz × z × S)
Long. de coupe Lc	Cutting length Lc
longueur de coupe	cutting length
Épaisseur du disque : hauteur de rainure taillée en une passe	Disc thickness: height of the groove cut in one pass
Longueur de la partie coupante (hélices) depuis le bout	Length of the cutting part (flutes) from the tip
Ø du col	Neck Ø
Ø dégagement	Clearance Ø
Ø de dégagement	Clearance Ø
Diamètre du col qui porte le disque : la rainure peut avoir au plus (Ø coupe − Ø col) / 2 de profondeur sans que le col frotte	Diameter of the neck carrying the disc: the groove can be at most (cutting Ø − neck Ø) / 2 deep without the neck rubbing
Diamètre du col au-dessus de la coupe (≤ Ø coupe) : permet de plonger plus profond que Lc sans frotter	Neck diameter above the cutting part (≤ cutting Ø): allows plunging deeper than Lc without rubbing
Long. utile	Usable length
Long. dégagée	Relieved length
longueur dégagée	relieved length
Longueur depuis le bas du disque jusqu'au début de la queue : hauteur de pièce que le col peut longer	Length from the bottom of the disc to the start of the shank: part height the neck can run along
Longueur depuis le bout jusqu'au début de la queue (profondeur atteignable sans que la queue frotte)	Length from the tip to the start of the shank (reachable depth without the shank rubbing)
Ø queue	Shank Ø
Ø de queue	Shank Ø
Diamètre de la queue (serrage)	Shank diameter (clamping)
Cône vers la queue	Taper to shank
Longueur du cône qui raccorde l'outil à sa queue plus grosse (mm le long de l'axe). 0 = épaulement droit	Length of the taper joining the tool to its larger shank (mm along the axis). 0 = straight shoulder
cône vers la queue	taper to shank
Long. sous mandrin	Length below chuck
longueur sous mandrin	length below chuck
Longueur qui dépasse du porte-outil (sortie d'outil) : profondeur maximale avant collision du mandrin	Length protruding from the tool holder (tool stick-out): maximum depth before chuck collision
Long. totale	Overall length
longueur totale	overall length
Longueur totale de l'outil	Overall length of the tool
Ø mandrin	Chuck Ø
Ø du porte-outil	Tool holder Ø
Diamètre du porte-outil / mandrin au nez	Diameter of the tool holder / chuck at the nose
Conditions de coupe — valeurs par défaut des opérations	Cutting conditions — default values of operations
Vitesse de coupe (m/min) — S = Vc × 1000 / (π × Ø)	Cutting speed (m/min) — S = Vc × 1000 / (π × Ø)
Vitesse de rotation (tr/min) — saisir S recalcule Vc	Rotation speed (rpm) — entering S recalculates Vc
F = pas × S = {} × {} = {} mm/min (imposée par le filet)	F = pitch × S = {} × {} = {} mm/min (imposed by the thread)
f par tour	f per rev
avance par tour	feed per rev
Avance par tour du foret (mm/tr) — F = f × S	Feed per revolution of the drill (mm/rev) — F = f × S
F perçage	Drilling F
F (via f/tr)	F (via f/rev)
Avance de perçage (mm/min) — saisir F recalcule f/tr	Drilling feed (mm/min) — entering F recalculates f/rev
Avance par dent (mm) — F = fz × dents × S	Feed per tooth (mm) — F = fz × teeth × S
Avance de coupe (mm/min) — saisir F recalcule fz	Cutting feed (mm/min) — entering F recalculates fz
Avance de plongée (mm/min). Défaut : {} % de F travail (posage)	Plunge feed (mm/min). Default: {} % of cutting F (setup)
Avance des entrées : rampe, hélice, arc d'approche (mm/min). Défaut : F travail	Feed of lead-ins: ramp, helix, approach arc (mm/min). Default: cutting F
Avance des remontées en G1 (mm/min). Défaut : F travail	Feed of G1 retracts (mm/min). Default: cutting F
Vitesse des rapides pour l'estimation du temps (mm/min). Défaut : celle du posage	Rapid speed for the time estimate (mm/min). Default: the setup's
Avances par défaut	Default feeds
Remet F plongée / entrée / remontée / rapide sur leurs valeurs calculées	Resets plunge / lead-in / retract / rapid F to their calculated values
avances par défaut	default feeds
Outil et conditions de coupe	Tool and cutting conditions
Outil de l'opération — en changer reprend les vitesses et avances de SA fiche	Operation tool — changing it takes the speeds and feeds from ITS card
Fiche	Card
Ouvrir la fiche de cet outil dans la bibliothèque	Open this tool's card in the library
{} Ø{} · {} dents · {} · sous mandrin {} mm · Vc {} m/min	{} Ø{} · {} teeth · {} · below chuck {} mm · Vc {} m/min
épaisseur {} · col Ø{}	thickness {} · neck Ø{}
Correction du Ø pour CETTE opération (mm, + ou −), ajoutée à celle de la fiche de l'outil. + : la fraise est vue plus grosse, il reste plus de matière sur les parois ; − : elle est vue plus petite, elle en enlève plus (une paroi extérieure sort plus petite, un alésage plus grand)	Ø correction for THIS operation (mm, + or −), added to the one on the tool card. +: the cutter is seen as larger, more material is left on the walls; −: it is seen as smaller, it removes more (an outside wall comes out smaller, a bore larger)
Ø de calcul {} ({})	Calculation Ø {} ({})
Ø de calcul {} (aucune correction)	Calculation Ø {} (no correction)
Correction cote	Dimension correction
Correction de la cote mesurée pour CETTE opération (mm au Ø, + ou −). + : la cote grandit — alésage et poche plus grands, contour extérieur plus gros ; − : elle diminue. Exemple : alésage Ø10 mesuré 9,98 → +0,02. La paroi se déplace de la moitié de la valeur ; en alésage fraisé, seule la dernière hélice bouge	Correction of the measured dimension for THIS operation (mm on Ø, + or −). +: the dimension grows — bigger bore and pocket, bigger outside contour; −: it shrinks. Example: Ø10 bore measured 9.98 → +0.02. The wall moves by half the value; in milled bores, only the last helix moves
cote {} au Ø · paroi déplacée de {}	dimension {} on Ø · wall moved by {}
dernière passe : filet plus {})	last pass: thread {})
serré	tighter
dernière hélice)	last helix)
aucune correction	no correction
La fraise 3 tailles ne sert qu'en Contour (profil d'arêtes) et en Découpe 3 tailles : cette opération ne produit aucun parcours avec elle	The side-and-face cutter is only used in Contour (edge profile) and Side-and-face cut: this operation produces no toolpath with it
{} — modifié ici, il ne vaut que pour cette opération (la fiche outil reste inchangée)	{} — changed here, it applies only to this operation (the tool card stays unchanged)
Revenir à la valeur de la fiche outil	Revert to the tool card value
Profondeur usinée {} mm > longueur sous mandrin {} mm : COLLISION du mandrin — sortez l'outil ou changez d'outil	Machined depth {} mm > length below chuck {} mm: chuck COLLISION — extend the tool or change tool
Profondeur usinée {} mm > longueur dégagée {} mm : la queue (Ø{}) frotte sur les parois	Machined depth {} mm > relieved length {} mm: the shank (Ø{}) rubs on the walls
Profondeur usinée {} mm > longueur de coupe {} mm : vérifiez que le col dégagé (Ø{}) passe	Machined depth {} mm > cutting length {} mm: check that the relieved neck (Ø{}) clears
Brut restant : les opérations actives placées avant celle-ci dans le posage (3+2 compris, perçages exceptés) sont rejouées ; chaque trou part du dessus de la matière qui reste à cet endroit (plus haut si la face n'est pas encore surfacée, plus bas si une poche l'a déjà vidée). Le fond reste celui de la pièce finie. La case suit sur toute la gamme de ces trous. Case vide : départ sur le dessus du trou de la pièce finie	Rest stock: the active operations placed before this one in the setup (3+2 included, drilling excepted) are replayed; each hole starts from the top of the material remaining at that spot (higher if the face is not yet faced, lower if a pocket has already emptied it). The bottom stays that of the finished part. The checkbox applies to the whole range of these holes. Unchecked: start on the top of the hole in the finished part
Départ des trous sur la matière laissée par {} opération{} précédente{} ; fond sur la pièce finie	Hole start on the material left by {} previous operation{}{}; bottom on the finished part
Aucune opération de fraisage avant celle-ci : départ sur le dessus du brut du posage, fond sur la pièce finie	No milling operation before this one: start on the top of the setup stock, bottom on the finished part
{} plus haut que la pièce finie	{} higher than the finished part
{} plus bas (matière déjà enlevée)	{} lower (material already removed)
{} sans matière, non percé{}	{} no material, not drilled{}
Ø{} borgne : pointe à {} mm (modèle CAO : {} mm)	Ø{} blind: tip at {} mm (CAD model: {} mm)
{} mm {} que le modèle	{} mm {} than the model
plus profond	deeper
moins profond	shallower
foret à {}°, pointe dessinée à {}° : le plein Ø s'arrête {} mm {} que le dessin	drill at {}°, tip drawn at {}°: the full Ø stops {} mm {} than the drawing
plus haut	higher
plus bas	lower
Alésoir D{}	Reamer D{}
Foret à pointer D10	Center drill D10
Foret D{}	Drill D{}
Gamme automatique : outil de pointage (ou aucun) — pris pour tous les trous (lisses, taraudés, lamés, fraisés, alésés)	Automatic range: spot drill (or none) — used for all holes (plain, tapped, counterbored, countersunk, reamed)
Finition alésage	Bore finishing
Fraise (hélicoïdal)	End mill (helical)
Gamme automatique : un trou alésé est pré-percé puis fini à l'alésoir (cycle d'alésage) ou à la fraise (interpolation hélicoïdale)	Automatic range: a reamed hole is pre-drilled then finished with a reamer (boring cycle) or an end mill (helical interpolation)
Fraise boule (hélice sur le cône)	Ball end mill (helix on the cone)
Gamme automatique : outil des fraisures (même angle que la fraisure, Ø ≥ Ø de fraisure + 1), passé après le perçage	Automatic range: countersink tool (same angle as the countersink, Ø ≥ countersink Ø + 1), run after drilling
Gamme automatique : trous taraudés au taraud (cycle de taraudage rigide) ou à la fraise à fileter (hélice, un tour par pas)	Automatic range: tapped holes with a tap (rigid tapping cycle) or a thread mill (helix, one turn per pitch)
Départ des trous	Hole start
Pièce finie	Finished part
Brut restant	Rest stock
Gamme automatique : chaque trou part du dessus du trou sur la pièce finie, ou du dessus de la matière qui reste après les opérations placées avant (face pas encore surfacée, poche déjà vidée). Le fond reste celui de la pièce finie	Automatic range: each hole starts from the top of the hole on the finished part, or from the top of the material remaining after the preceding operations (face not yet faced, pocket already emptied). The bottom stays that of the finished part
Foret à centrer A2,5	Center drill A2.5
Foret à pointer D{}°	Spot drill D{}°
pas de fraisure	no countersink
boule trop grosse pour le trou	ball too large for the hole
trou trop peu profond pour la boule	hole too shallow for the ball
Fraise boule D{}	Ball end mill D{}
Perçage : cliquez un trou dans la vue — tous les trous de même Ø et même départ sont pris (re-clic = retirer). Échap pour finir	Drilling: click a hole in the view — all holes with the same Ø and same start are taken (click again = remove). Esc to finish
Perçage : ce n'est pas un trou vertical reconnu	Drilling: not a recognized vertical hole
sélection de trous	hole selection
Perçage : Ø{} ≠ Ø de cette opération → nouvelle opération Perçage ({} trou(s), T{})	Drilling: Ø{} ≠ Ø of this operation → new Drilling operation ({} hole(s), T{})
créé	created
Perçage : {} trou(s) sélectionné(s)	Drilling: {} hole(s) selected
Outil créé : T{} (bibliothèque)	Tool created: T{} (library)
Outil : T{}	Tool: T{}
Pointage (centrage)	Spotting (centering)
Perçage simple	Simple drilling
Débourrage (dégagement total)	Peck drilling (full retract)
Filetage à la fraise	Thread milling
Alésage (alésoir)	Boring (reamer)
Fraisage hélicoïdal (lamage, alésage)	Helical milling (counterbore, bore)
Fraisure à la fraise boule	Countersink with ball end mill
Pointage : G81/CYCLE81 à faible profondeur · Simple : G81 (G82 si temporisation) · Débourrage : G83/CYCLE83 remontée complète · Brise-copeaux : petit recul à chaque passe · Alésage : G85/CYCLE85, entrée et sortie en avance	Spotting: G81/CYCLE81 at shallow depth · Simple: G81 (G82 if dwell) · Peck: G83/CYCLE83 full retract · Chip break: small retract each pass · Boring: G85/CYCLE85, feed in and out
Profondeur de chaque passe (mm)	Depth of each pass (mm)
Tempo	Dwell
Temporisation au fond (s) — 0 = aucune	Dwell at the bottom (s) — 0 = none
Pas d'hélice	Helix pitch
Descente par tour (mm). Valeur proposée : 10 % du Ø de la fraise, 0,5 mm au moins ; changez-la à volonté (vide ou 0 = revenir à la valeur proposée)	Descent per turn (mm). Suggested value: 10 % of the cutter Ø, at least 0.5 mm; change it freely (empty or 0 = back to the suggested value)
Matière laissée sur la paroi du trou (mm, au rayon) pour la finition : alésoir, outil à aléser ou passe de finition. 0 = trou fraisé à la cote	Stock left on the hole wall (mm, on radius) for finishing: reamer, boring tool or finishing pass. 0 = hole milled to size
Passe de finition : matière (mm, au rayon) laissée par l'ébauche puis enlevée par une dernière hélice, avec entrée et sortie tangentes. 0 = pas de passe de finition	Finishing pass: stock (mm, on radius) left by roughing then removed by a last helix, with tangent lead-in and lead-out. 0 = no finishing pass
Correcteur	Offset
Usure (G41)	Wear (G41)
Correcteur d'outil de la dernière hélice (finition) — Aucun : centre de la fraise programmé, sans G41 · Usure : G41, trajectoire au centre de la fraise, la CN ne corrige que l'usure (rayon de la table = écart, 0 au départ) · Machine : G41, trajectoire au Ø du trou, la CN décale du rayon de la table d'outils. Entrée G41 et sortie G40 dans le trou, en ligne droite puis arc tangent	Tool offset of the last helix (finishing) — None: cutter center programmed, no G41 · Wear: G41, path at the cutter center, the CNC only corrects wear (table radius = deviation, 0 at start) · Machine: G41, path at the hole Ø, the CNC offsets by the tool table radius. G41 lead-in and G40 lead-out inside the hole, straight line then tangent arc
Correction du Ø de la fraise pour CETTE opération (mm, + ou −), sans toucher au correcteur de la machine. + : la fraise est vue plus grosse, l'alésage sort plus petit ; − : vue plus petite, l'alésage sort plus grand. Même valeur que « Correction Ø » de l'onglet Outil, ajoutée à celle de la fiche de l'outil	Cutter Ø correction for THIS operation (mm, + or −), without touching the machine offset. +: the cutter is seen as larger, the bore comes out smaller; −: seen as smaller, the bore comes out larger. Same value as "Ø correction" in the Tool tab, added to the one on the tool card
fraise Ø{} dans Ø{} · rayon de trajectoire {} · pas {}	cutter Ø{} in Ø{} · path radius {} · pitch {}
laisse {} à la paroi (fraisé à Ø{})	leaves {} on the wall (milled at Ø{})
plusieurs anneaux	several rings
finition {} au rayon	finishing {} on radius
G41 au Ø du trou (rayon dans la table)	G41 at hole Ø (radius in table)
G41 usure (centre de la fraise)	G41 wear (cutter center)
fraise Ø{} trop grosse pour Ø{}	cutter Ø{} too large for Ø{}
avec {} laissé à la paroi	with {} left on the wall
Longueur taraudée depuis le dessus (mm) — 0 = longueur de la fonction Perçage, sinon profondeur du trou − 2 pas	Tapped length from the top (mm) — 0 = length of the Hole feature, otherwise hole depth − 2 pitches
filet {} · F = pas × S	thread {} · F = pitch × S
aucun trou fileté sélectionné (fonction Perçage taraudée, ou « Taraudé M… » choisi dans la liste)	no threaded hole selected (tapped Hole feature, or "Tapped M…" chosen in the list)
Le taraud T{} ({}) ne correspond pas au filet {}	Tap T{} ({}) does not match thread {}
alésage Ø{} · entrée et sortie en avance (G85 / CYCLE85){}	bore Ø{} · feed in and out (G85 / CYCLE85){}
alésoir Ø{}	reamer Ø{}
aucun trou	no hole
Crête	Scallop
Hauteur de crête laissée sur le cône entre deux tours de l'hélice (mm) : la montée par tour en découle, selon le Ø de la boule. Vide ou 0 = {} mm	Scallop height left on the cone between two helix turns (mm): the rise per turn follows from it, depending on the ball Ø. Empty or 0 = {} mm
aucun trou fraisé sélectionné	no countersunk hole selected
l'outil doit être une fraise boule	the tool must be a ball end mill
boule Ø{} · fraisure Ø{} × {}° · du bas vers le haut : {} tours, montée {} mm par tour	ball Ø{} · countersink Ø{} × {}° · from bottom to top: {} turns, rise {} mm per turn
Ø pointage	Spotting Ø
Ø du chanfrein laissé par le foret à pointer / à centrer (0 = chanfrein du modèle, sinon Ø du trou + 0,4)	Ø of the chamfer left by the spot / center drill (0 = chamfer of the model, otherwise hole Ø + 0.4)
Profondeur pointe	Tip depth
Profondeur de la POINTE du foret sous le dessus du trou (mm) — vide = automatique : la pointe du foret sur la pointe du modèle CAO	Depth of the drill TIP below the top of the hole (mm) — empty = automatic: the drill tip on the tip of the CAD model
imposée	forced
Revenir à la profondeur automatique (modèle CAO)	Back to automatic depth (CAD model)
Débouchage	Breakthrough
Trous traversants : le plein Ø sort de cette valeur sous la pièce (mm)	Through holes: the full Ø exits by this value below the part (mm)
Ordre	Order
Plus court	Shortest
Ordre de passage des trous	Order in which holes are visited
L'outil T{} n'est pas un foret ({}) — choisissez des trous : le foret du bon Ø est pris ou créé	Tool T{} is not a drill ({}) — choose holes: the drill of the right Ø is taken or created
Trous du modèle	Model holes
Coordonnées XY	XY coordinates
Trous reconnus sur la pièce, ou points saisis	Holes recognized on the part, or entered points
Gamme	Process
Crée la gamme des trous sélectionnés : pointage → perçage (un Ø par opération, débourrage si profond) → taraudage des trous filetés (taraud ou fraise à fileter)	Creates the process for the selected holes: spotting → drilling (one Ø per operation, peck if deep) → tapping of threaded holes (tap or thread mill)
Cliquer un trou de la pièce : tous les trous de même Ø et même départ	Click a hole on the part: all holes with the same Ø and same start
Aucun trou vertical reconnu sur le modèle (noyau exact requis)	No vertical hole recognized on the model (exact kernel required)
sous avant-trou Ø{}	under pilot hole Ø{}
taraudé {} (fonction Perçage)	tapped {} (Hole feature)
lamage (fonction Perçage)	counterbore (Hole feature)
avant-trou d'un double perçage (fonction Perçage)	pilot hole of a double drilling (Hole feature)
alésé	reamed
alésé {} (fonction Perçage)	reamed {} (Hole feature)
déb	peck
Pièce importée (STEP) : la nature du trou n'est pas dans la géométrie — indiquez s'il est taraudé (Ø mesuré compatible avec le taraud) ou alésé	Imported part (STEP): the nature of the hole is not in the geometry — indicate whether it is tapped (measured Ø compatible with the tap) or reamed
Sens du filet : à gauche (LH) → taraud à gauche, broche inversée pendant le taraudage	Thread direction: left (LH) → left-hand tap, spindle reversed during tapping
Points X,Y séparés par « ; »	X,Y points separated by ";"
Trou lisse	Plain hole
Alésé {}	Reamed {}
Lamage (fraisé)	Counterbore (milled)
vis FHC {})	FHC screw {})
Automatique (bibliothèque)	Automatic (library)
Sans pointage	No spotting
Gamme de perçage	Drilling process
{} trou(s) sélectionné(s){}. Choisissez les outils, la gamme est créée ensuite (pointage, perçage, fraisure, lamage, alésage, taraudage)	{} hole(s) selected{}. Choose the tools, the process is created next (spotting, drilling, countersink, counterbore, boring, tapping)
{} orientations du plateau (3+2)	{} table orientations (3+2)
Outil de pointage de tous les trous (ou aucun)	Spotting tool for all holes (or none)
Finition des alésages	Bore finishing
Après le pré-trou : alésoir (entrée et sortie en avance) ou fraise en hélice	After the pilot hole: reamer (feed in and out) or helical end mill
Fraisures	Countersinks
Foret à pointer ou fraise à chanfreiner du même angle, ou fraise boule qui remonte le cône en hélice, après le perçage	Spot drill or chamfer mill of the same angle, or ball end mill climbing the cone in a helix, after drilling
Taraudages	Tapping
Taraud (taraudage rigide) ou fraise à fileter (hélice)	Tap (rigid tapping) or thread mill (helix)
Pièce importée : la forme ne dit pas si un trou est taraudé ou alésé. Indiquez la nature de chaque groupe	Imported part: the shape does not say whether a hole is tapped or reamed. Indicate the nature of each group
sous lamage Ø{}	under counterbore Ø{}
gamme de perçage	drilling process
Gamme de perçage : choisissez les outils, puis « Créer la gamme »	Drilling process: choose the tools, then "Create process"
Gamme créée sur {} orientations du plateau (3+2) : {} opérations, {} outil(s), chaque outil d'un seul tenant — le programme dégage et pivote entre deux orientations	Process created on {} table orientations (3+2): {} operations, {} tool(s), each tool in one piece — the program retracts and rotates between two orientations
Repère 3+2 : Z = axe des trous ({}) — réglez X dans l'onglet Repère de chaque opération	3+2 coordinate system: Z = hole axis ({}) — set X in the Coordinate system tab of each operation
Gamme : sélectionnez d'abord des trous	Process: select holes first
Alésage fraisé	Milled bore
Pré-trou d'alésage	Boring pilot hole
Perçage (débourrage)	Drilling (peck)
Lamage fraisé	Milled counterbore
Fraisure (boule)	Countersink (ball)
Gamme créée : {}	Process created: {}
Petit trou du double perçage (Ø{}) laissé pour l'autre côté	Small hole of the double drilling (Ø{}) left for the other side
Gamme : rien à usiner de ce côté	Process: nothing to machine on this side
Fraise à fileter D{} pas {}	Thread mill D{} pitch {}
Longueur filetée depuis le dessus (mm) — 0 = longueur de la fonction Perçage, sinon profondeur du trou − 2 pas	Threaded length from the top (mm) — 0 = length of the Hole feature, otherwise hole depth − 2 pitches
Passes radiales : la profondeur du filet est prise en plusieurs fois, régulièrement, du Ø mineur au Ø nominal (2 ou 3 pour un gros pas ou une matière dure). 1 = filet fait en une passe	Radial passes: the thread depth is taken in several steps, evenly, from the minor Ø to the nominal Ø (2 or 3 for a coarse pitch or a hard material). 1 = thread made in one pass
Correcteur d'outil de la dernière passe — Aucun : centre de la fraise programmé · Usure : G41, trajectoire au centre de la fraise, la CN ne corrige que l'usure (filet trop serré au tampon : rayon négatif dans la table) · Machine : G41, trajectoire au Ø nominal, la CN décale du rayon de la table d'outils. Entrée G41 et sortie G40 dans le trou	Tool offset of the last pass — None: cutter center programmed · Wear: G41, path at the cutter center, the CNC only corrects wear (thread too tight on the plug gauge: negative radius in the table) · Machine: G41, path at the nominal Ø, the CNC offsets by the tool table radius. G41 lead-in and G40 lead-out inside the hole
Correction du Ø de la fraise à fileter pour CETTE opération (mm, + ou −), sans toucher au correcteur de la machine. + : la fraise est vue plus grosse, le filet sort plus serré ; − : vue plus petite, le filet sort plus grand. Même valeur que « Correction Ø » de l'onglet Outil, ajoutée à celle de la fiche de l'outil	Thread mill Ø correction for THIS operation (mm, + or −), without touching the machine offset. +: the cutter is seen as larger, the thread comes out tighter; −: seen as smaller, the thread comes out looser. Same value as "Ø correction" in the Tool tab, added to the one on the tool card
filet {} conique : pas de filetage à la fraise (taraud)	tapered thread {}: no thread milling (tap)
T{} n'est pas une fraise à fileter	T{} is not a thread mill
fraise Ø{} trop grosse : elle doit entrer dans le Ø mineur {} du {}	cutter Ø{} too large: it must fit in the minor Ø {} of the {}
{} · Ø{} · G3 {} · F centre × {}	{} · Ø{} · G3 {} · F center × {}
Fraise Ø{} · rayon de trajectoire {} · en avalant (G3) {} · avance de la fiche ramenée au centre de la fraise : × (Ø{} − Ø{}) / Ø{} = × {}	Cutter Ø{} · path radius {} · climb (G3) {} · card feed brought back to the cutter center: × (Ø{} − Ø{}) / Ø{} = × {}
{} rangées de dents de pas {} : un tour d'hélice par tronçon	{} rows of teeth of pitch {}: one helix turn per section
mono-dent : une hélice continue sur toute la longueur	single tooth: one continuous helix over the full length
de haut en bas (filet à gauche)	top to bottom (left-hand thread)
de bas en haut (filet à droite)	bottom to top (right-hand thread)
La fraise T{} a des dents de pas {} : le filet {} demande le pas {}	Cutter T{} has teeth of pitch {}: thread {} requires pitch {}
Poche à îlots {} -> {} · {} passe(s) en Z	Island pocket {} -> {} · {} Z pass(es)
Passes en Z	Z passes
Nombre	Number
Nombre de passes en Z entre le Haut et le Bas (onglet Hauteurs) : la profondeur est partagée en parts égales	Number of Z passes between Top and Bottom (Heights tab): the depth is split into equal parts
soit {} mm par passe	i.e. {} mm per pass
Paliers aux fonds plats	Flat bottom levels
Ajoute une passe exactement à la hauteur de chaque fond plat trouvé dans la zone (marche, palier) : il est usiné à sa cote, sans reste	Adds a pass exactly at the height of each flat bottom found in the area (step, ledge): it is machined to size, with no leftover
1 · Vidage	1 · Clearing
Stratégie	Strategy
Suivre les parois	Follow walls
Tours parallèles aux parois, du milieu des canaux vers les parois, autour de chaque îlot (les parois qui se raccordent en tangence sont suivies d'un seul trait) ; pas latéral entre deux tours	Passes parallel to the walls, from the middle of the channels toward the walls, around each island (walls joined tangentially are followed in a single stroke); lateral step between two turns
Passes droites	Straight passes
Passes droites selon X et Y dans les parties droites, puis tours des îlots	Straight passes along X and Y in the straight parts, then island loops
Façon de vider la poche	Way of clearing the pocket
Écart entre deux passes voisines (mm) : dans un canal à peine plus large que la fraise, une seule passe au milieu	Spacing between two neighboring passes (mm): in a channel barely wider than the cutter, a single pass in the middle
Auto (X et Y)	Auto (X and Y)
Chaque partie droite de la poche est usinée dans son sens long : canaux selon X tirés selon X, canaux selon Y tirés selon Y	Each straight part of the pocket is machined along its long direction: channels along X cut along X, channels along Y cut along Y
Toutes les passes droites selon X	All straight passes along X
Toutes les passes droites selon Y	All straight passes along Y
Sens des passes droites	Straight pass direction
Les passes droites voisines s'enchaînent dans un sens puis dans l'autre, sans remonter	Neighboring straight passes are chained in one direction then the other, without retracting
Même sens	Same direction
Chaque passe droite dans le même sens : remontée et retour entre deux passes	Each straight pass in the same direction: retract and return between two passes
Enchaînement des passes droites	Straight pass linking
Finir les virages	Finish the turns
Au bout d'une passe droite qui arrive sur un rayon, la fraise suit le milieu du canal dans le virage au lieu de s'arrêter. Inutile quand le canal fait moins de 2 Ø : les deux tours de paroi vident déjà le virage (sur la Cavité 4S-25 : 1,2 min de plus)	At the end of a straight pass reaching a radius, the cutter follows the middle of the channel through the turn instead of stopping. Useless when the channel is under 2 Ø: the two wall loops already clear the turn (on Cavity 4S-25: 1.2 min more)
2 · Tour des îlots et des parois	2 · Island and wall loops
Nombre de passes autour de chaque îlot et le long des parois ; la dernière est à la cote	Number of passes around each island and along the walls; the last one is on size
écart	spacing
Écart entre deux contours (mm)	Spacing between two contours (mm)
Laissé aux contours	Left to contours
Épaisseur que les passes droites laissent le long des parois et des îlots (mm) : le contour l'enlève, à vitesse de coupe régulière	Thickness that the straight passes leave along walls and islands (mm): the contour removes it at a steady cutting speed
3 · Reprise et trous	3 · Rest and holes
Reprendre ce qui reste	Machine what remains
Après les passes droites et les contours, reprend avec la même fraise tout ce qu'elle peut encore atteindre (coins, parties larges en courbe)	After the straight passes and contours, machines with the same cutter everything it can still reach (corners, wide curved parts)
Trous ignorés jusqu'à Ø	Holes ignored up to Ø
Les trous ne sont jamais usinés ni contournés par la poche : ceux qui s'ouvrent sous le fond n'existent pas pour elle, ceux qui s'ouvrent plus haut dans la zone sont bouchés jusqu'à ce Ø (0 = aucun)	Holes are never machined or bypassed by the pocket: those opening below the bottom do not exist for it, those opening higher in the area are plugged up to this Ø (0 = none)
Ouvertures traversantes ignorées	Through openings ignored
Comme un trou : une ouverture qui traverse toute la pièce n'est ni vidée ni contournée, la poche s'arrête à son bord. Décochée : elle est vidée comme le reste de la zone	Like a hole: an opening running through the whole part is neither cleared nor bypassed, the pocket stops at its edge. Unchecked: it is cleared like the rest of the area
Descente par tour	Descent per turn
Pas de l'hélice d'entrée, au plus près du centre de la zone (mm par tour) ; si aucune hélice n'entre, rampe en va-et-vient sur la passe (mm par aller-retour). Là où la matière est déjà vidée, l'outil descend droit	Pitch of the lead-in helix, as close as possible to the center of the area (mm per turn); if no helix fits, back-and-forth ramp on the pass (mm per round trip). Where material is already cleared, the tool plunges straight down
Surépaisseur laissée sur les parois et les îlots (mm)	Stock left on walls and islands (mm)
Surépaisseur laissée au fond (mm)	Stock left on the floor (mm)
Matière à droite de l'avance (fraise qui tourne à droite)	Material to the right of the feed (cutter rotating clockwise)
Sens inverse	Reverse direction
Sens des contours	Contour direction
{} niveau(x) : Z {} — {} contour(s), {} reprise(s) ; {} rampe(s), {} descente(s) dans l'air vidé{}	{} level(s): Z {} — {} contour(s), {} rest pass(es); {} ramp(s), {} descent(s) in cleared air{}
{} tour(s) le long des parois	{} loop(s) along the walls
{} passe(s) droite(s) en {} bande(s)	{} straight pass(es) in {} band(s)
{} hélice(s)	{} helix(es)
section exacte du solide	exact section of the solid
section du maillage	mesh section
{} trou(s) bouché(s)	{} hole(s) plugged
brut restant : {} mm² déjà vidés{}	rest stock: {} mm² already cleared{}
{} tour(s) de paroi sans matière sautés	{} wall loop(s) without material skipped
Chanfrein d'entrée	Lead-in chamfer
Cône	Cone
Porte-outil {}	Tool holder {}
nez Ø{}, haut. {}	nose Ø{}, ht. {}
Porte-pince ER	ER collet chuck
Frettage	Shrink fit
{} × {} (écrou Ø{})	{} × {} (nut Ø{})
Frettage Ø{} × {} (nez Ø{})	Shrink fit Ø{} × {} (nose Ø{})
Porte-outil — du nez vers la broche	Tool holder — from nose to spindle
Porte-outil monté sur cet outil. « Générique » = simple cylindre au Ø mandrin de la fiche	Tool holder mounted on this tool. "Generic" = a simple cylinder at the chuck Ø of the card
Générique (Ø mandrin)	Generic (chuck Ø)
porte-outil de l'outil	tool holder of the tool
Créer un porte-outil et le monter sur cet outil	Create a tool holder and mount it on this tool
nouveau porte-outil	new tool holder
Copier ce porte-outil pour en faire une variante	Copy this tool holder to make a variant
dupliquer le porte-outil	duplicate the tool holder
Supprimer ce porte-outil : les outils qui le portent reviennent au porte-outil générique	Delete this tool holder: tools carrying it revert to the generic tool holder
supprimer le porte-outil	delete the tool holder
Cône de broche de la machine : donne la collerette des porte-outils du catalogue	Machine spindle taper: gives the flange of catalog tool holders
Catalogue de porte-outils standard (porte-pinces ER, frettage, Weldon). Cotes indicatives des séries courantes : une fois inséré, le porte-outil se corrige comme les autres d'après le catalogue de votre fabricant	Standard tool holder catalog (ER collet chucks, shrink fit, Weldon). Indicative dimensions of common series: once inserted, the tool holder can be corrected like the others from your manufacturer's catalog
Du catalogue standard	From the standard catalog
Pour une queue Ø{}	For a shank Ø{}
Autres références	Other references
porte-outil du catalogue	catalog tool holder
nom du porte-outil	tool holder name
Monté sur {} outils : le modifier les change tous (« Dupliquer » pour une variante)	Mounted on {} tools: changing it changes them all ("Duplicate" for a variant)
Forme de ce tronçon	Shape of this section
forme du tronçon	section shape
Diamètre du cylindre	Cylinder diameter
Hauteur du cylindre	Cylinder height
Ø nez	Nose Ø
Diamètre du cône côté outil	Cone diameter on the tool side
Ø broche	Spindle Ø
Diamètre du cône côté broche	Cone diameter on the spindle side
Hauteur du cône	Cone height
Longueur du chanfreiné le long de l'axe — il entame le tronçon suivant	Length of the chamfered part along the axis — it cuts into the next section
Angle du chanfrein par rapport à l'axe (45° par défaut)	Chamfer angle relative to the axis (45° by default)
ordre des tronçons	section order
Rapprocher ce tronçon du nez	Move this section closer to the nose
Rapprocher ce tronçon de la broche	Move this section closer to the spindle
Retirer ce tronçon	Remove this section
retirer le tronçon	remove the section
Ajouter un chanfrein au nez (il entame le tronçon qui le suit)	Add a chamfer at the nose (it cuts into the section that follows)
ajouter un chanfrein d'entrée	add a lead-in chamfer
Ajouter un cône côté broche	Add a cone on the spindle side
ajouter un cône	add a cone
Ajouter un cylindre côté broche	Add a cylinder on the spindle side
ajouter un cylindre	add a cylinder
Ce porte-outil n'a encore ni cône ni cylindre : ajoutez-en un pour le voir sur le schéma	This tool holder has no cone or cylinder yet: add one to see it in the diagram
origine du posage	setup origin
Axe {} du posage : cliquez une FACE plane (sa normale sortante), une face cylindrique (son axe) ou une ARÊTE droite (sa direction) — Échap annule	Setup {} axis: click a planar FACE (its outward normal), a cylindrical face (its axis) or a straight EDGE (its direction) — Esc cancels
axe du cylindre	cylinder axis
normale de la face	face normal
Axe du posage : rien de reconnu ici — cliquez une face ou une arête droite	Setup axis: nothing recognized here — click a face or a straight edge
de l'opération	of the operation
du posage	of the setup
Axe {} = {}. Parcours à régénérer	{} axis = {}. Toolpaths to regenerate
Sens d'usinage : cliquez une ARÊTE droite (sa direction), une FACE plane (sa normale sortante) ou une face cylindrique (son axe) — Échap annule	Machining direction: click a straight EDGE (its direction), a planar FACE (its outward normal) or a cylindrical face (its axis) — Esc cancels
Axe de cylindre	Cylinder axis
Sens d'usinage : rien de reconnu ici — cliquez une arête droite ou une face	Machining direction: nothing recognized here — click a straight edge or a face
Sens d'usinage : cette direction est le long de l'outil — choisissez une arête ou une face de côté, pas le dessus	Machining direction: this direction is along the tool — choose a side edge or face, not the top
sens d'usinage du surfaçage	facing machining direction
Sens d'usinage = {} ({}° par rapport à X). Parcours à régénérer	Machining direction = {} ({}° from X). Toolpaths to regenerate
Repère du posage	Setup coordinate system
Direction de l'axe {} du posage, prise sur un axe du repère d'origine	Direction of setup axis {}, taken from an axis of the origin coordinate system
Cliquez dans la vue : face plane = sa normale sortante, face cylindrique = son axe, arête droite = sa direction	Click in the view: planar face = its outward normal, cylindrical face = its axis, straight edge = its direction
{}Toutes les opérations du posage sont calculées dans ce repère (outil le long de son Z) ; le G-code est relatif à son origine	{}All setup operations are calculated in this coordinate system (tool along its Z); the G-code is relative to its origin
Repère du posage = repère de la pièce	Setup coordinate system = part coordinate system
Repère orienté : Z posage = ({})	Oriented coordinate system: setup Z = ({})
Cliquez une face ou une arête dans la vue pour l'axe {} (Échap annule)	Click a face or an edge in the view for axis {} (Esc cancels)
Rotation autour de	Rotation around
Axe de rotation : X du repère {} (X+ : sens direct, Y vers Z ; X− : sens inverse)	Rotation axis: X of coordinate system {} (X+: positive direction, Y toward Z; X−: reverse direction)
Angle de rotation du repère {} autour de son axe X (degrés), appliqué après le choix des axes Z et X	Rotation angle of coordinate system {} around its X axis (degrees), applied after the Z and X axes are chosen
Repère de l'opération	Operation coordinate system
Celui du posage	That of the setup
Propre (3+2)	Own (3+2)
Par défaut l'opération travaille dans le repère du posage. « Propre » : l'outil est orienté selon le Z choisi (indexation 3+2)	By default the operation works in the setup coordinate system. "Own": the tool is oriented along the chosen Z (3+2 indexing)
Repère du posage : outil le long de son Z, G-code relatif à son origine	Setup coordinate system: tool along its Z, G-code relative to its origin
{} posage	{} setup
Axe {} de l'opération, pris sur un axe du repère du POSAGE	Operation axis {}, taken from an axis of the SETUP coordinate system
{}Calcul dans ce repère ; G-code en coordonnées du posage, outil orienté (TRAORI)	{}Calculation in this coordinate system; G-code in setup coordinates, tool oriented (TRAORI)
Orientation outil : B {}° · C {}° (table C+B) — vérifiez les sens de rotation de votre machine	Tool orientation: B {}° · C {}° (C+B table) — check the rotation directions of your machine
Même orientation que le posage	Same orientation as the setup
Z tourné vers le bas : pièce à retourner	Z pointing down: part to flip
Rectangulaire	Rectangular
Autres origines	Other origins
miroir Y={}	mirror Y={}
miroir X={}	mirror X={}
Ordre de la liste	List order
Les opérations sont usinées dans l'ordre de l'arbre (répétitions à leur place)	Operations are machined in tree order (patterns in place)
Par outil	By tool
Ordre d'apparition : chaque outil fait toutes ses opérations là où il sert pour la première fois — le moins de changements d'outil	Order of appearance: each tool does all its operations where it is first used — the fewest tool changes
Par numéro d'outil	By tool number
T1, T2, T3… : les outils passent par numéro croissant, quel que soit l'ordre de l'arbre	T1, T2, T3…: tools go by ascending number, whatever the tree order
Ordre d'usinage	Machining order
Ordre des opérations dans l'aperçu, ▶ Usinage, le temps estimé et le G-code. Par outil : toutes les opérations d'un même outil à la suite ; chaque opération répétée garde toutes ses copies à la suite	Order of operations in the preview, ▶ Machining, the estimated time and the G-code. By tool: all operations of the same tool in a row; each repeated operation keeps all its copies in a row
{} changement{} d'outil	{} tool change{}
Ordre réel : {} — {}	Actual order: {} — {}
au lieu de {} dans l'ordre de la liste	instead of {} in list order
Des opérations changent de place : vérifiez que l'ordre reste possible (ébauche avant finition, pointage avant perçage, perçage avant taraudage). Le brut restant suit cet ordre	Some operations change place: check that the order remains possible (roughing before finishing, spotting before drilling, drilling before tapping). Rest stock follows this order
Répétition {} ×{}	Pattern {} ×{}
nouvelle répétition	new pattern
Répétition · {}	Pattern · {}
Décocher = répétition ignorée : ses opérations ne sont plus copiées que par la répétition qui la contient	Uncheck = pattern ignored: its operations are only copied by the pattern that contains it
Décocher = répétition ignorée : les opérations sources sont usinées une seule fois, à leur place	Uncheck = pattern ignored: the source operations are machined only once, in place
activer/désactiver la répétition	enable/disable the pattern
Remonter la répétition (usinée plus tôt)	Move the pattern up (machined earlier)
Descendre la répétition (usinée plus tard)	Move the pattern down (machined later)
Supprimer la répétition (les sources sont de nouveau usinées une fois, à leur place)	Delete the pattern (the sources are machined once again, in place)
Rectangulaire : copies en lignes et colonnes · Circulaire : autour d'un centre · Symétrie : copie miroir · Autres origines : mêmes parcours dans G55, G56	Rectangular: copies in rows and columns · Circular: around a center · Mirror: mirrored copy · Other origins: same toolpaths in G55, G56
Nombre de copies en X (original compris)	Number of copies in X (original included)
Pas en X (mm, négatif = vers −X)	Step in X (mm, negative = toward −X)
Nombre de copies en Y (original compris)	Number of copies in Y (original included)
Pas en Y (mm, négatif = vers −Y)	Step in Y (mm, negative = toward −Y)
Nombre de copies (original compris)	Number of copies (original included)
Angle total (°) : 360 = tour complet réparti, sinon de la 1re à la dernière copie	Total angle (°): 360 = full turn evenly spread, otherwise from the 1st to the last copy
Centre X	Center X
Centre de rotation X (repère du posage)	Rotation center X (setup coordinate system)
Centre de rotation Y (repère du posage)	Rotation center Y (setup coordinate system)
X = constante	X = constant
Y = constante	Y = constant
Plan de symétrie, perpendiculaire à X ou à Y	Mirror plane, perpendicular to X or Y
Position du plan de symétrie (mm, repère du posage)	Mirror plane position (mm, setup coordinate system)
La copie miroir inverse le sens de coupe (avalant ↔ opposition), comme dans Fusion 360	The mirrored copy reverses the cutting direction (climb ↔ conventional), as in Fusion 360
Origines	Origins
origines de la répétition	pattern origins
Refaire les parcours dans l'origine {}	Redo the toolpaths in origin {}
Le programme usine d'abord dans {} (origine du posage), puis refait les mêmes parcours dans chaque origine cochée — à régler sur la CN	The program first machines in {} (setup origin), then redoes the same toolpaths in each checked origin — to be set on the CNC
Opérations répétées	Repeated operations
Aucune opération dans ce posage	No operation in this setup
opérations de la répétition	pattern operations
Désactivée (○ dans l'arbre)	Disabled (○ in the tree)
Déjà dans la répétition n° {}	Already in pattern no. {}
Répéter cette répétition : toutes ses copies sont refaites sur chaque copie de celle-ci	Repeat this pattern: all its copies are redone on each copy of this one
Repère propre (3+2) : seul l'original est usiné, pas de copie déplacée	Own coordinate system (3+2): only the original is machined, no moved copy
Répéter cette opération	Repeat this operation
Rép	Pat
{} opération(s) × {} copies (original compris) — usinées opération par opération : chacune sur toutes les copies avant la suivante	{} operation(s) × {} copies (original included) — machined operation by operation: each on all copies before the next
Cochez les opérations à répéter (ou sélectionnez-les par Ctrl+clic dans l'arbre avant de créer la répétition)	Check the operations to repeat (or select them with Ctrl+click in the tree before creating the pattern)
Dans la répétition n° {} : ses opérations sont faites {} fois en tout, à la place de la répétition n° {} dans la liste	In pattern no. {}: its operations are done {} times in all, in place of pattern no. {} in the list
Répétition n° {} désactivée : ses opérations ne sont copiées que par celle-ci	Pattern no. {} disabled: its operations are only copied by this one
Répétition n° {} ({}) refaite sur chaque copie : {} copies de chacune de ses opérations	Pattern no. {} ({}) redone on each copy: {} copies of each of its operations
Limité à {} copies par opération	Limited to {} copies per operation
trous du STEP non bouchés : {}	STEP holes not plugged: {}
copie des fonctions impossible	cannot copy features
pièce simplifiée vide	simplified part empty
contrôle de la pièce simplifiée impossible — pièce complète utilisée	cannot check the simplified part — full part used
Dressage	Facing
Chariotage	Turning
Perçage en bout	End drilling
Tronçonnage	Parting
Gorge	Groove
Perçage axe C	C-axis drilling
Chariotage intérieur	Internal turning
Alésage (finition)	Boring (finishing)
Gorge intérieure	Internal groove
Tournage	Turning
Ébauche CNMG 120408	Roughing CNMG 120408
Finition DNMG 110404	Finishing DNMG 110404
Foret Ø10	Drill Ø10
Tronçonnage 3 mm	Parting 3 mm
Plaquette	Insert
Barre d'alésage	Boring bar
Foret motorisé	Live drill
Foret Ø8	Drill Ø8
Tronçonnage 2 mm	Parting 2 mm
Barre d'alésage DCMT 070204	Boring bar DCMT 070204
Gorge 2 mm	Groove 2 mm
Gorge intérieure 2 mm	Internal groove 2 mm
Foret motorisé radial Ø6	Radial live drill Ø6
Foret motorisé axial Ø6	Axial live drill Ø6
Filetage extérieur 60°	External thread 60°
Filetage intérieur 60°	Internal thread 60°
Plaquette VNMG 160404	Insert VNMG 160404
aucun corps à tourner	no body to turn
corps sans maillage	body without mesh
pièce pas entièrement de révolution : {} mm de longueur où elle dépasse de la coupe — le tournage s'arrête à sa forme réelle	part not fully revolved: {} mm of length where it protrudes from the section — turning stops at its actual shape
coupe exacte incohérente avec le maillage : profil pris sur le maillage	exact section inconsistent with the mesh: profile taken from the mesh
percé depuis l'arrière : à faire en reprise	drilled from the back: do it in the second-side operation
trou décalé de {} mm de l'axe : demande un axe Y	hole offset by {} mm from the axis: requires a Y axis
perçage vers l'extérieur	outward drilling
trou incliné : demande un axe B	inclined hole: requires a B axis
lamage non fait	counterbore not done
fraisure non faite	countersink not done
étage non fait	step not done
{}profondeur prise sur la fiche du trou	{}depth taken from the hole card
Foret motorisé {} Ø{}	Live drill {} Ø{}
outil de dressage : prendre une plaquette	facing tool: pick an insert
{} passe{} de {} mm jusqu'à Z{}	{} cut{} of {} mm down to Z{}
profil introuvable	profile not found
pas d'alésage dans la pièce (axe plein à l'avant)	no bore in the part (solid axis at the front)
intérieur : profil exact requis (noyau)	internal: exact profile required (kernel)
intérieur : percer d'abord (Perçage en bout avant cette opération)	internal: drill first (End drilling before this operation)
trou percé sur {} mm seulement : intérieur arrêté là	hole drilled over only {} mm: internal stopped there
barre pour Ø{} mini dans un trou Ø{}	bar for min. Ø{} in a hole Ø{}
chariotage intérieur : choisir une barre d'alésage	internal turning: choose a boring bar
chariotage : choisir une plaquette	turning: pick an insert
rien à charioter	nothing to turn
creux trop raides pour cette plaquette sur {} mm : matière laissée (outil plus pointu à prévoir)	recesses too steep for this insert over {} mm: material left (sharper tool to plan)
{} niveau{} de {} mm, {} passe{}, laisse {} / {} mm	{} level{} of {} mm, {} cut{}, leaves {} / {} mm
passe de profil	profile pass
alésage : choisir une barre d'alésage	boring: choose a boring bar
finition : choisir une plaquette	finishing: pick an insert
creux trop raides pour cette plaquette sur {} mm : la finition passe au-dessus (matière laissée)	recesses too steep for this insert over {} mm: finishing passes over it (material left)
{} droite{}, {} arc{} (G2/G3){}	{} line{}, {} arc{} (G2/G3){}
laisse {} mm	leaves {} mm
profil du maillage	mesh profile
perçage : choisir un foret	drilling: choose a drill
trou débouchant	through hole
trou du modèle	model hole
foret Ø{} pour un trou Ø{}	drill Ø{} for a hole Ø{}
par défaut	default
le foret atteint le mandrin	the drill reaches the chuck
Ø{}, profondeur {} mm{} ({}), pointe à Z{}	Ø{}, depth {} mm{} ({}), tip at Z{}
au Ø plein	at full Ø
à la pointe	at the tip
{} débourrages	{} pecks
tronçonnage : choisir une lame de tronçonnage	parting: choose a parting blade
la lame touche le mandrin : sortir la barre davantage	the blade touches the chuck: extend the bar further
profondeur de coupe {} mm > profondeur utile de la lame ({} mm)	cutting depth {} mm > usable blade depth ({} mm)
coupe à Z{} (coin avant de la lame, largeur {} mm) jusqu'à Ø{}	cut at Z{} (front corner of the blade, width {} mm) down to Ø{}
pas de plaquette de finition {} pour situer les gorges	no finishing insert {} to locate the grooves
gorge : choisir un outil à gorge {}	groove: choose a {} grooving tool
intérieur	internal
extérieur	external
aucune gorge : la finition atteint tout le profil	no groove: finishing reaches the whole profile
gorge de {} mm plus étroite que l'outil ({} mm) à Z{}	groove of {} mm narrower than the tool ({} mm) at Z{}
gorge de {} mm de profondeur > profondeur utile de l'outil ({} mm)	groove of {} mm depth > usable tool depth ({} mm)
{} gorge{} ({}), {} plongée{}	{} groove{} ({}), {} plunge{}
passe de fond	bottom pass
filetage : choisir un outil à fileter {}	threading: choose a {} threading tool
filet {} commencé côté mandrin : à faire en reprise (posage retourné)	thread {} started on the chuck side: do it in the second-side operation (flipped setup)
pas de filet {} dans l'axe du tour : saisir le filet	no thread {} in the lathe axis: enter the thread
intérieur (trou taraudé)	internal (tapped hole)
extérieur (fonction Filetage)	external (Thread feature)
outil pour Ø{} mini dans un trou Ø{}	tool for min. Ø{} in a hole Ø{}
filet à gauche : broche inversée	left-hand thread: spindle reversed
le filet va jusqu'au mandrin	the thread goes to the chuck
{}, pas {}, Z{} → {}, profondeur {} mm en {} passe{}	{}, pitch {}, Z{} → {}, depth {} mm in {} cut{}
{} à vide	{} air cut
{}creux repris par la gorge	{}recess taken up by the groove
pas de pièce	no part
cocher « Outils tournants (axe C) » dans la fiche du posage : le tour doit avoir un axe C et des outils motorisés	check "Live tools (C axis)" in the setup card: the lathe must have a C axis and live tools
choisir un foret motorisé {}	choose a {} live drill
aucun trou {} dans le modèle (fonction Perçage)	no {} hole in the model (Hole feature)
axial hors de l'axe	axial off-axis
aucun trou Ø{} : trous {} Ø{}	no hole Ø{}: {} holes Ø{}
trou Ø{} à C{} : {}	hole Ø{} at C{}: {}
taraudage {} non fait (perçage seul)	{} tapping not done (drilling only)
trous radiaux Ø{} déjà percés au posage {}	radial holes Ø{} already drilled in setup {}
foret Ø{} pour des trous Ø{}	drill Ø{} for holes Ø{}
{} trou{} Ø{}, C {}°{}	{} hole{} Ø{}, C {}°{}
Tournage : X en diametre, origine {} = face avant de la piece finie, sur l axe )	Turning: X in diameter, origin {} = front face of the finished part, on the axis )
Brut D{} sortie {} mm, face avant a Z{} )	Stock D{} stick-out {} mm, front face at Z{} )
ConceptCAD FAO {} - {} - {}	ConceptCAD CAM {} - {} - {}
Tournage : X en diametre, origine {} = face avant de la piece finie, sur l axe	Turning: X in diameter, origin {} = front face of the finished part, on the axis
Brut D{} sortie {} mm, face avant a Z{}	Stock D{} stick-out {} mm, front face at Z{}
axe C et outil tournant broche {} - a valider sur la machine	C axis and live tool spindle {} - to be validated on the machine
cycle de filetage : X Z debut, Q R fin en diametre, I profondeur au rayon, B 1re passe, C pas, A angle de penetration - a valider sur la machine	threading cycle: X Z start, Q R end in diameter, I depth on radius, B 1st pass, C pitch, A infeed angle - to be validated on the machine
nouveau posage tour	new lathe setup
perçage axe C	C-axis drilling
gamme de tournage complète	complete turning process
reprise de la 2e face	second-side operation
Posage tour · {}	Lathe setup · {}
Supprimer ce posage	Delete this setup
Commande du tour	Lathe control
Origine pièce	Part origin
Origine du programme : sur l'axe, à la face avant de la pièce finie (côté opposé au mandrin). X en diamètre	Program origin: on the axis, at the front face of the finished part (side opposite the chuck). X in diameter
X du modèle	Model X
Y du modèle	Model Y
Z du modèle	Model Z
Axe de la pièce autour duquel elle tourne	Axis of the part around which it rotates
Retourne la pièce : l'autre bout devient la face avant	Flips the part: the other end becomes the front face
Pièce Ø{} × {} mm · axe {} · profil {}	Part Ø{} × {} mm · axis {} · profile {}
inversé)	reversed)
exact ({} éléments)	exact ({} elements)
pris sur le maillage	taken from the mesh
alésage Ø{}	bore Ø{}
sur {} mm	over {} mm
intérieur Ø{} à Ø{}	internal Ø{} to Ø{}
Reprise de la 2e face	Second-side operation
Brut = la pièce sortie du posage {}, retournée dans le mandrin et tenue sur la partie déjà tournée	Stock = the part coming out of setup {}, flipped in the chuck and held on the already turned portion
Surépaisseur sur la face	Stock on the face
Matière laissée derrière la pièce au tronçonnage du premier posage, enlevée ici par le dressage à la longueur	Material left behind the part when parting in the first setup, removed here by facing to length
Longueur tenue	Held length
Longueur de la pièce serrée dans les mors (côté déjà tourné)	Length of the part clamped in the jaws (already turned side)
Pièce Ø{} maxi, face à reprendre à Z{}, mors à Z{}	Part Ø{} max, face to rework at Z{}, jaws at Z{}
trou Ø{} déjà fait	hole Ø{} already made
posage d'origine sans simulation possible : brut inconnu	original setup cannot be simulated: stock unknown
Ø du brut	Stock Ø
Diamètre de la barre (0 = Ø de la pièce arrondi au mm, + 2 mm)	Bar diameter (0 = part Ø rounded to the mm, + 2 mm)
Surépaisseur en bout	End stock to leave
Matière devant la face avant de la pièce, enlevée par le dressage	Material in front of the part's front face, removed by facing
Sortie du mandrin	Chuck stick-out
Longueur de barre qui dépasse des mors (0 = longueur de la pièce + 15 mm)	Length of bar protruding from the jaws (0 = part length + 15 mm)
Barre Ø{}, mors du mandrin à Z{}	Bar Ø{}, chuck jaws at Z{}
Broche et déplacements	Spindle and moves
Vitesse maxi	Max speed
Limite de broche en vitesse de coupe constante (G192 S / LIMS=)	Spindle limit at constant surface speed (G192 S / LIMS=)
Sens de broche	Spindle direction
Sens de rotation de la broche pour ces outils	Spindle rotation direction for these tools
Inverser G2 / G3	Swap G2 / G3
Arcs vus Z à droite, X en haut (outil au-dessus de l'axe) ; à cocher si la machine les voit dans l'autre sens	Arcs seen with Z to the right, X up (tool above the axis); check if the machine sees them the other way
Au-dessus du brut (sur le rayon) pour les rapides	Above the stock (on radius) for rapids
Devant la face du brut pour les approches	In front of the stock face for approaches
Changement d'outil X	Tool change X
Point de changement d'outil : X en diamètre	Tool change point: X in diameter
Point de changement d'outil : Z	Tool change point: Z
Vitesse des G0 (estimation du temps)	G0 speed (time estimate)
Arrosage (M08 / M09)	Coolant (M08 / M09)
Outils tournants (axe C)	Live tools (C axis)
Le tour a un axe C et des outils motorisés	The lathe has a C axis and live tools
Permet les perçages hors de l'axe : broche positionnée en angle (axe C), foret motorisé radial ou axial	Allows off-axis drilling: spindle positioned by angle (C axis), radial or axial live drill
Trous hors axe du modèle : {}	Off-axis holes of the model: {}
{} impossible{} ici)	{} not possible{} here)
Aucun trou hors axe dans le modèle (fonction Perçage)	No off-axis hole in the model (Hole feature)
N° de broche de l'outil tournant	Live tool spindle no.
Numéro de la broche motorisée dans la commande (souvent 2 ; voir le manuel du tour) : N du Fagor, M2= / S2= du Siemens	Number of the driven spindle in the control (often 2; see the lathe manual): N on Fagor, M2= / S2= on Siemens
Vitesse maxi outil tournant	Live tool max speed
Régime maxi de la broche motorisée	Maximum speed of the driven spindle
Inverser le sens de C	Reverse C direction
Angles écrits 360 − C : à cocher si la machine tourne C dans l'autre sens	Angles written 360 − C: check if the machine turns C the other way
C = 0 : côté du profil dessiné (direction U du modèle). Les lignes de l'axe C et de l'outil tournant se règlent dans la fiche de la machine (PostPro). À valider sur la machine	C = 0: side of the drawn profile (model U direction). The C axis and live tool lines are set in the machine card (PostPro). To be validated on the machine
Gorge int	ID groove
Filetage int	ID thread
Foret motorisé radial	Radial live drill
Foret motorisé axial	Axial live drill
Ajouter un outil de tour	Add a lathe tool
Opérations	Operations
Ajouter « {} » à ce posage	Add "{}" to this setup
Trous hors de l'axe (radiaux ou axiaux) au foret motorisé : un perçage par sens et par Ø (active l'axe C du posage)	Off-axis holes (radial or axial) with a live drill: one drilling per direction and per Ø (enables the setup's C axis)
Gamme complète	Complete process
Dressage, chariotage, finition, gorges et filet extérieurs, perçage, intérieur (ébauche, alésage, gorges, filet), tronçonnage : ce que la pièce demande, dans cet ordre	Facing, turning, finishing, external grooves and thread, drilling, internal (roughing, boring, grooves, thread), parting: what the part requires, in this order
Reprise 2e face	Second side
Nouveau posage : la pièce tronçonnée, retournée dans le mandrin, pour usiner l'autre bout (brut = résultat de ce posage)	New setup: the parted part, flipped in the chuck, to machine the other end (stock = result of this setup)
Fait tourner la barre et enlève la matière opération par opération (Échap pour sortir)	Spins the bar and removes material operation by operation (Esc to exit)
Exporter le programme	Export the program
Programme CN de ce posage ({})	NC program of this setup ({})
{} op · coupe {} m · rapides {} m · ≈{} min	{} op · cut {} m · rapids {} m · ≈{} min
Tour 2 axes : G0 / G1 / G2 / G3, filetage G86 (Fagor) ou G33 (Siemens), X en diamètre. Point programmé : coin théorique de la plaquette ou de la barre, pointe du foret et de l'outil à fileter, coin avant de la lame. Validez toujours le premier programme à vide sur la machine	2-axis lathe: G0 / G1 / G2 / G3, threading G86 (Fagor) or G33 (Siemens), X in diameter. Programmed point: theoretical corner of the insert or bar, tip of the drill and threading tool, front corner of the blade. Always validate the first program dry on the machine
Numéro d'outil (tourelle) et de correcteur	Tool number (turret) and offset
Nom de l'outil	Tool name
Supprimer cet outil	Delete this tool
Rayon de bec de la plaquette	Insert nose radius
Angle de la plaquette (80 : C, 55 : D, 35 : V)	Insert angle (80: C, 55: D, 35: V)
Angle d'attaque de l'arête principale (95 : épaulement à angle droit)	Lead angle of the main edge (95: square shoulder)
Longueur d'arête de coupe	Cutting edge length
Diamètre du foret	Drill diameter
Radial : le foret vise l'axe du tour ; axial : parallèle à l'axe, sur la face	Radial: the drill aims at the lathe axis; axial: parallel to the axis, on the face
Largeur de la lame	Blade width
prof. utile	usable depth
Profondeur maximale de coupe de la lame	Maximum cutting depth of the blade
Largeur de la plaquette à gorge	Grooving insert width
Profondeur maximale de gorge	Maximum groove depth
r coin	corner r
Rayon des deux coins de la plaquette	Radius of the two corners of the insert
Angle du filet (60 : métrique ISO)	Thread angle (60: ISO metric)
Ø mini	Min. Ø
Plus petit trou où la barre passe	Smallest hole the bar passes through
Vitesse de coupe (m/min)	Cutting speed (m/min)
Avance par tour (mm/tr)	Feed per revolution (mm/rev)
avance = pas du filet	feed = thread pitch
Décocher = ignorer cette opération (aperçu, temps, programme)	Uncheck = ignore this operation (preview, time, program)
Outil de cette opération	Tool of this operation
Usinée plus tôt	Machined earlier
Usinée plus tard	Machined later
Profondeur par passe	Depth per pass
Épaisseur enlevée à chaque passe de dressage	Thickness removed on each facing pass
Laisse sur la face	Leave on the face
Matière laissée devant Z0 pour une reprise	Material left in front of Z0 for a second-side operation
Profondeur de passe sur le rayon	Depth of cut on radius
Laisse radiale	Radial stock
Matière laissée sur les diamètres pour la finition (sur le rayon)	Material left on the diameters for finishing (on radius)
Laisse axiale	Axial stock
Matière laissée sur les faces pour la finition	Material left on the faces for finishing
Passe de profil à la fin	Profile pass at the end
Une passe le long du profil enlève les marches laissées entre les passes	A pass along the profile removes the steps left between passes
Limite arrière dans l'alésage (par défaut : le fond, ou 1 mm derrière la pièce si débouchant)	Rear limit in the bore (default: the bottom, or 1 mm behind the part if through)
Limite arrière de la pointe (par défaut 1 mm derrière la pièce)	Rear limit of the tip (default 1 mm behind the part)
Laisse	Stock
0 = à la cote	0 = on size
Depuis la face avant (0 = celle de l'alésage du modèle)	From the front face (0 = that of the model bore)
Profondeur au Ø plein	Depth at full Ø
Coché : la profondeur est celle du Ø plein, la pointe va plus loin ; décoché : profondeur à la pointe	Checked: the depth is that of the full Ø, the tip goes further; unchecked: depth at the tip
Débourrage tous les	Peck every
0 = d'un trait ; sinon le foret ressort à chaque fois pour vider les copeaux	0 = in one stroke; otherwise the drill retracts each time to clear chips
Position du coin avant de la lame (par défaut la face arrière de la pièce)	Position of the front corner of the blade (default the back face of the part)
Jusqu'au Ø	Down to Ø
0 = jusqu'au trou percé de part en part, sinon jusqu'au centre (la pièce tombe)	0 = until the hole is drilled through, otherwise to the center (the part falls)
Brise-copeau tous les	Chip break every
0 = d'un trait	0 = in one stroke
Gorges trouvées seules : là où la plaquette de finition {} laisse de la matière	Grooves found automatically: where the finishing insert {} leaves material
Matière laissée sur le fond et les parois (0 = à la cote)	Material left on the bottom and walls (0 = on size)
Passe de fond	Bottom pass
Les plongées s'arrêtent à cette distance du fond, une passe le long du fond le termine (0 = plongées seules)	Plunges stop at this distance from the bottom, a pass along the bottom finishes it (0 = plunges only)
radiaux (vers l'axe)	radial (toward the axis)
axiaux (sur la face)	axial (on the face)
Sens des trous percés par cette opération	Direction of the holes drilled by this operation
celui du foret	that of the drill
Ø des trous du modèle percés ici	Ø of the model holes drilled here
Le posage n'a pas d'axe C : cochez « Outils tournants (axe C) » dans sa fiche	The setup has no C axis: check "Live tools (C axis)" in its card
côté mandrin)	chuck side)
Saisi ici	Entered here
Filet pris sur le modèle (fonction Filetage, trou taraudé) ou saisi	Thread taken from the model (Thread feature, tapped hole) or entered
Ø nominal	Nominal Ø
Ø du filet (M10 : 10)	Thread Ø (M10: 10)
Pas du filet	Thread pitch
Z de début	Start Z
Bout libre du filet, côté face avant	Free end of the thread, front face side
Fin du filet, côté mandrin	End of the thread, chuck side
Filet à gauche	Left-hand thread
Broche inversée	Spindle reversed
Nombre de passes de coupe, à section constante (0 = une passe par 0,1 mm de profondeur, 3 au moins)	Number of cutting passes, constant section (0 = one pass per 0.1 mm of depth, at least 3)
Passes à vide	Spring passes
Passes répétées au fond, sans prise de passe	Passes repeated at the bottom, without infeed
Angle de pénétration	Infeed angle
Cycle G86 du Fagor (A) : pénétration le long du flanc ; les passes G33 du Siemens pénètrent en radial	Fagor G86 cycle (A): infeed along the flank; Siemens G33 passes infeed radially
Vitesse de coupe (m/min) de cette opération	Cutting speed (m/min) of this operation
Avance (mm/tr) de cette opération	Feed (mm/rev) of this operation
mm/tr du foret (G94 en mm/min)	drill mm/rev (G94 in mm/min)
avance = pas, broche constante (G97)	feed = pitch, constant spindle (G97)
Reprendre les conditions de coupe de l'outil	Use the tool's cutting conditions
{} mouvements · coupe {} m · ≈{} min	{} moves · cut {} m · ≈{} min
Tournage : choisissez un posage tour	Turning: choose a lathe setup
Tournage : aucune trajectoire à simuler — ajoutez une opération	Turning: no toolpath to simulate — add an operation
Tournage : simulation en cours (Échap ou ✕ pour sortir)	Turning: simulation running (Esc or ✕ to exit)
Simulation tour : {}	Lathe simulation: {}
Lecture	Play
Retour au début	Back to start
Avancer / reculer dans le programme	Step forward / back in the program
Vitesse de lecture	Playback speed
Quitter la simulation (Échap aussi)	Exit the simulation (Esc too)
{} rapide{} dans la matière	{} rapid{} in material
Trochoïdal {} -> {} · {} passe(s) en Z	Trochoidal {} -> {} · {} Z pass(es)
Nombre de passes en Z entre le Haut et le Bas (onglet Hauteurs). Le trochoïdal travaille à pleine profondeur : une seule passe tant que la hauteur ne dépasse pas 2 × le Ø de la fraise, davantage au-delà (valeur proposée). 0 ou vide = valeur proposée	Number of Z passes between Top and Bottom (Heights tab). Trochoidal works at full depth: a single pass as long as the height does not exceed 2 × the cutter Ø, more beyond (suggested value). 0 or empty = suggested value
soit {} mm par passe{}	i.e. {} mm per pass{}
proposé : 2 × Ø au plus)	suggested: 2 × Ø at most)
plus de 2 × Ø	more than 2 × Ø
Vidage en boucles	Loop clearing
Pas entre boucles	Step between loops
Avance d'une boucle à la suivante (mm) : c'est le plus que la fraise mord de côté. Proposé : 10 % du Ø. Conseillé : 10 % au plus, jamais plus de 20 %	Advance from one loop to the next (mm): this is the most the cutter bites sideways. Suggested: 10 % of Ø. Recommended: 10 % at most, never more than 20 %
au-dessus de 20 %	above 20 %
Prise mini	Min. engagement
Dans un virage, la passe tourne avec la rainure : côté intérieur du virage, elle avance moins que le pas, jamais moins que cette valeur (mm). Proposé : 30 % du pas	In a turn, the pass rotates with the slot: on the inner side of the turn it advances less than the step, never less than this value (mm). Suggested: 30 % of the step
Le plus que la fraise mord de côté (mm) : côté extérieur d'un virage, la passe avance plus que le pas, jamais plus que cette valeur. Proposé : 1,5 × le pas. Un virage plus serré se prend sur plusieurs passes	The most the cutter bites sideways (mm): on the outer side of a turn, the pass advances more than the step, never more than this value. Suggested: 1.5 × the step. A tighter turn is taken in several passes
{} % du Ø au plus	{} % of Ø at most
Forme des passes	Pass shape
Fond de cuve	Bathtub
La fraise travaille d'une paroi à l'autre : elle entre par un petit rayon le long d'une paroi, traverse par un grand rayon, sort par un petit rayon le long de l'autre paroi, puis revient dans le vide et avance d'un pas. Les passages étroits et les restes se font en boucles rondes	The cutter works from one wall to the other: it enters on a small radius along one wall, crosses on a large radius, exits on a small radius along the other wall, then returns through the empty area and advances one step. Narrow passages and leftovers are done in round loops
Grands cercles	Large circles
Comme le fond de cuve, mais d'un seul grand arc : la fraise part d'une paroi et arrive sur l'autre, son propre rayon fait les coins, puis elle revient dans le vide et avance d'un pas	Like the bathtub, but with a single large arc: the cutter starts from one wall and arrives at the other, its own radius makes the corners, then it returns through the empty area and advances one step
Petites boucles	Small loops
Des boucles rondes de rayon choisi, en traits côte à côte : la fraise reste toujours près de la matière (comme dans une rainure étroite)	Round loops of a chosen radius, in strokes side by side: the cutter always stays close to the material (as in a narrow slot)
Dessin de chaque passe. Dans une rainure à peine plus large que la fraise, les trois formes donnent les mêmes boucles rondes	Shape of each pass. In a slot barely wider than the cutter, the three shapes give the same round loops
Rayon de boucle	Loop radius
Plus grand rayon des boucles, mesuré au centre de la fraise (mm). Un trait de boucles ouvre une rainure large de Ø + 2 × ce rayon ; dans un passage plus étroit, les boucles rétrécissent d'elles-mêmes pour rester à distance des parois. Proposé : la moitié du Ø (la fraise fait alors la moitié de la largeur ouverte)	Largest loop radius, measured at the cutter center (mm). A stroke of loops opens a slot of width Ø + 2 × this radius; in a narrower passage, the loops shrink on their own to stay away from the walls. Suggested: half the Ø (the cutter then does half the opened width)
trait large de {} mm	stroke {} mm wide
Boucles en sens trigonométrique : matière à droite de l'avance (fraise qui tourne à droite)	Loops counterclockwise: material to the right of the feed (cutter rotating clockwise)
Sens des boucles et du tour de finition	Direction of the loops and the finishing loop
Finir les parois	Finish the walls
Après les boucles, un tour le long des parois à la cote, à pleine profondeur : il efface les petites crêtes laissées entre deux boucles. Décochée : les boucles vont jusqu'à la cote (crêtes laissées)	After the loops, a turn along the walls at size, at full depth: it erases the small ridges left between two loops. Unchecked: the loops go to size (ridges left)
Laissé par les boucles	Left by the loops
Épaisseur que les boucles laissent le long des parois (mm) : le tour de finition l'enlève	Thickness that the loops leave along the walls (mm): the finishing turn removes it
Surépaisseur laissée sur les parois à la fin de l'opération (mm)	Stock left on the walls at the end of the operation (mm)
Pas de l'hélice d'entrée (mm par tour). Elle ne sert que dans une poche fermée : dès que la zone donne sur le vide (bord du brut, matière déjà enlevée en « brut restant »), la fraise descend dehors et entre de côté	Pitch of the lead-in helix (mm per turn). It is only used in a closed pocket: as soon as the area opens onto empty space (stock edge, material already removed in "rest stock"), the cutter plunges outside and enters from the side
Retours dans le vide	Returns through empty space
Retour	Return
À l'avance de coupe	At cutting feed
G1 à l'avance de coupe — couleur des liaisons au contact	G1 at cutting feed — color of contact links
À l'avance de liaison	At link feed
G1 à l'avance de liaison, plus rapide que la coupe — couleur violette. Proposé	G1 at link feed, faster than cutting — purple color. Suggested
En rapide (G0)	Rapid (G0)
G0 au fond de la poche — couleur des rapides. Le plus court, mais une machine qui ne va pas droit en rapide peut toucher une paroi	G0 at the pocket bottom — color of rapids. The shortest, but a machine that does not go straight in rapid may touch a wall
Après chaque passe, la fraise revient au départ de la suivante en restant au fond, là où tout est déjà vidé	After each pass, the cutter returns to the start of the next one staying at the bottom, where everything is already cleared
Avance de liaison	Link feed
Avance des retours dans le vide (mm/min). Proposé : 3 × l'avance de coupe, sans dépasser la vitesse des rapides du posage	Feed of returns through empty space (mm/min). Suggested: 3 × the cutting feed, without exceeding the setup's rapid speed
{} niveau(x) : Z {} — {} passe(s){}, en {} trait(s), {} remontée(s) · prise de côté {} mm au plus{}	{} level(s): Z {} — {} pass(es){}, in {} stroke(s), {} retract(s) · side engagement {} mm at most{}
dont {} en fond de cuve	including {} in bathtub
{} tour(s) de finition	{} finishing loop(s)
{} entrée(s) par l'extérieur	{} entry(ies) from outside
Congé : chaîne tangente 2D {} coin(s) sélectionnée	Fillet: 2D tangent chain, {} corner(s) selected
Vers un objet : annulé	To an object: cancelled
Plan : annulé	Plane: cancelled
Axe du posage : annulé	Setup axis: cancelled
Sens d'usinage : annulé	Machining direction: cancelled
Saisie des faces terminée	Face selection finished
Paramètre mesuré : annulé	Measured parameter: cancelled
Perçage normal : annulé	Normal drilling: cancelled
Perçage normal : choix des faces terminé	Normal drilling: face selection finished
Clavette : annulée	Key: cancelled
Joint torique : annulé	O-ring: cancelled
Perçage : sélection de face annulée	Hole: face selection cancelled
Filetage : sélection de face annulée	Thread: face selection cancelled
DROITE · longueur {} mm	LINE · length {} mm
{} : {} Ctrl/Cmd+clic une 2e arête : distance perpendiculaire, angle ou entraxe	{}: {} Ctrl/Cmd+click a 2nd edge: perpendicular distance, angle or center distance
Créée par : {}	Created by: {}
Arêtes parallèles : {} mm (perpendiculaire) · angle {}°	Parallel edges: {} mm (perpendicular) · angle {}°
Arêtes non parallèles : angle {}° · distance mini ≈ {} mm	Non-parallel edges: angle {}° · min. distance ≈ {} mm
Cercles COAXIAUX : écart des plans {} mm	COAXIAL circles: plane offset {} mm
Entraxe : {} mm	Center distance: {} mm
Centre ↔ droite : {} mm (perpendiculaire) · Ø={}	Center ↔ line: {} mm (perpendicular) · Ø={}
Distance mini entre arêtes ≈ {} mm	Min. distance between edges ≈ {} mm
plan « {} »	plane "{}"
Plan « {} » (construction)	Plane "{}" (construction)
Plan {} (repère)	Plane {} (coordinate system)
{} Ctrl+clic une face ou une arête : distance, axe ou angle depuis ce plan	{} Ctrl+click a face or an edge: distance, axis or angle from this plane
Arête ↔ {}	Edge ↔ {}
repère)	coordinate system)
{}Droite parallèle au plan : {} mm	{}Line parallel to the plane: {} mm
{}Angle droite/plan : {}° · extrémités à {} et {} mm	{}Line/plane angle: {}° · ends at {} and {} mm
{}Centre ↔ plan : {} mm{} · Ø={}	{}Center ↔ plane: {} mm{} · Ø={}
cercle parallèle au plan)	circle parallel to the plane)
{}Distance mini ≈ {} mm	{}Min. distance ≈ {} mm
Plan {} — {} Bouton « Esquisse » (ou double-clic dans l'arbre) pour dessiner dessus	Plane {} — {} "Sketch" button (or double-click in the tree) to draw on it
Aucune face — cliquez sur un corps	No face — click a body
{} : {} Aire ≈ {} Ctrl+clic une 2e face (entraxe auto si cylindres){}	{}: {} Area ≈ {} Ctrl+click a 2nd face (auto center distance if cylinders){}
Bouton « Esquisse » pour esquisser dessus	"Sketch" button to sketch on it
Face d'un autre composant : elle ne peut pas entrer dans la sélection de faces	Face of another component: it cannot enter the face selection
{}Distance points ≈ {} mm{}	{}Point distance ≈ {} mm{}
Entraxe/Ø exacts : noyau OCCT requis — page en http://)	Exact center distance/Ø: OCCT kernel required — serve the page over http://)
Distance points ≈ {} mm	Point distance ≈ {} mm
{} faces sélectionnées{}. Ctrl+clic sur une face sélectionnée pour la retirer · 2 faces = mesure	{} faces selected{}. Ctrl+click a selected face to remove it · 2 faces = measurement
Suppr pour les supprimer	Del to delete them
Point cliqué ↔ {} : {} mm	Clicked point ↔ {}: {} mm
Entraxe : {} mm{} · {} · angle axes={}°	Center distance: {} mm{} · {} · axis angle={}°
axes quasi-parallèles)	nearly parallel axes)
Axe↔face	Axis↔face
axe ⊥ plan)	axis ⊥ plane)
axe ⊥ face)	axis ⊥ face)
axe parallèle au plan)	axis parallel to the plane)
angle axe/plan={}°)	axis/plane angle={}°)
Face parallèle au {} : {} mm	Face parallel to {}: {} mm
Faces parallèles : {} mm (angle {}°)	Parallel faces: {} mm (angle {}°)
Face inclinée sur le {} : angle={}° · point cliqué à {} mm du plan	Face inclined to {}: angle={}° · clicked point {} mm from the plane
Faces non parallèles : angle={}° · dist. points={} mm	Non-parallel faces: angle={}° · point dist.={} mm
Cylindre exact : {} Axe={}, {}, {} · centre=({}, {}, {}) Ctrl+clic un 2e cylindre = entraxe · Ctrl+clic un plan = cote axe↔face	Exact cylinder: {} Axis={}, {}, {} · center=({}, {}, {}) Ctrl+click a 2nd cylinder = center distance · Ctrl+click a plane = axis↔face dimension
Arête/solide : {} Ø approx (boîte englobante) ≈ {} mm {}	Edge/solid: {} Approx. Ø (bounding box) ≈ {} mm {}
Cliquez une face cylindrique pour l'Ø exact.)	Click a cylindrical face for the exact Ø.)
Ø exact et entraxes : noyau OCCT requis — page en http://)	Exact Ø and center distances: OCCT kernel required — serve the page over http://)
CYLINDRE R{}	CYLINDER R{}
{} (clic droit){}	{} (right-click){}
Extrémité	Endpoint
Centre de perçage	Hole center
{}projetée	{}projected
Sous le clic — {} éléments	Under the click — {} items
Face ({} arête{})	Face ({} edge{})
cette pièce{}	this part{}
pièce « {} »	part "{}"
référence	reference
à {} mm du plan	{} mm from the plane
dans le plan	in the plane
Projeter — {} éléments sous le clic{}	Project — {} items under the click{}
dont {} d'autres pièces)	including {} from other parts)
Projeter : rien de projeté	Project: nothing projected
derrière	behind
cachée	hidden
STEP {} « {} » exporté dans « {} » ({} Ko)	STEP {} "{}" exported to "{}" ({} KB)
OCCT indisponible (chargement en cours ou échec — servez la page en http://)	OCCT unavailable (loading or failed — serve the page over http://)
solide exact du STEP indisponible (réimportez le fichier)	exact STEP solid unavailable (re-import the file)
Export STEP « {} »	STEP export "{}"
Fichier STEP	STEP file
Export STEP « {} » : pré-test	STEP export "{}": pre-test
pré-test impossible	pre-test impossible
pièce introuvable dans le solide du STEP	part not found in the STEP solid
Export STEP « {} » : {}	STEP export "{}": {}
Export STEP de « {} » impossible : {}	STEP export of "{}" failed: {}
{} — pièce {}	{} — part {}
Géométrie exacte de SEULEMENT cette pièce du STEP (placement d'assemblage gardé)	Exact geometry of ONLY this STEP part (assembly placement kept)
Choisir la couleur de cette pièce du STEP (affichage seul, Ctrl+Z pour annuler) — reprise en assemblage	Choose the color of this STEP part (display only, Ctrl+Z to undo) — carried into assembly
Matériau de cette pièce du STEP : sa couleur et son aspect en vue réaliste et au RENDU (Ctrl+Z pour annuler)	Material of this STEP part: its color and look in realistic view and in RENDER (Ctrl+Z to undo)
Couleur de « {} »	Color of "{}"
Matériau de « {} »	Material of "{}"
Sous-composant depuis « {} »	Subcomponent from "{}"
Exporter la pièce « {} » en STEP	Export part "{}" to STEP
Exporter {} en STEP	Export {} to STEP
ce sous-ensemble	this subassembly
cette pièce	this part
Géométrie exacte de SEULEMENT {} (placement d'assemblage gardé)	Exact geometry of ONLY {} (assembly placement kept)
ces {} pièces	these {} parts
Couleur de {}	Color of {}
Choisir sa couleur (affichage seul, enregistrée, Ctrl+Z pour annuler) — reprise en assemblage	Choose its color (display only, saved, Ctrl+Z to undo) — carried into assembly
Couleur automatique	Automatic color
Retire la couleur choisie : celle du coloriage du STEP, ou du corps	Removes the chosen color: that of the STEP coloring, or of the body
Matériau de {} : sa couleur et son aspect (métal, plastique, verre…) en vue réaliste et au RENDU. Ctrl+Z pour annuler	Material of {}: its color and look (metal, plastic, glass…) in realistic view and in RENDER. Ctrl+Z to undo
Matériau de « {} » : {} — Ctrl+Z pour annuler	Material of "{}": {} — Ctrl+Z to undo
Transparence de {} dans l'assemblage (Ctrl+Z pour annuler)	Transparency of {} in the assembly (Ctrl+Z to undo)
Créer un sous-composant	Create a subcomponent
ce sous-ensemble ({} pièces)	this subassembly ({} parts)
Retire {} du STEP (vue, assemblage, exports). Ctrl+Z ou « ♻ rétablir » en bas de l'arborescence pour les retrouver	Removes {} from the STEP (view, assembly, exports). Ctrl+Z or "♻ restore" at the bottom of the tree to get them back
ces pièces	these parts
{} » supprimé du STEP — Ctrl+Z pour annuler	{}” removed from the STEP — Ctrl+Z to undo
Supprimer définitivement	Delete permanently
Retire {} du fichier STEP rangé dans la pièce : plus léger, plus rapide. Ctrl+Z possible tant que la pièce reste ouverte	Removes {} from the STEP file stored in the part: lighter, faster. Ctrl+Z possible as long as the part stays open
rien à exporter : aucune fonction visible de ce corps dans le rejeu (⏻ éteint ?)	nothing to export: no visible feature of this body in the replay (⏻ turned off?)
Exporter ce corps en STEP	Export this body to STEP
Géométrie exacte (OCCT) de SEULEMENT ce corps : téléchargement du fichier .step	Exact geometry (OCCT) of ONLY this body: downloads the .step file
Transparence (on voit l'intérieur, identique au panneau)	Transparency (shows the inside, same as the panel)
Intensité du corps	Body intensity
Intensité (estompe la pièce sur le fond)	Intensity (fades the part into the background)
Intensité du corps (estompe la pièce sur le fond)	Body intensity (fades the part into the background)
Fichier Parasolid (X_T) : format fermé de Siemens, illisible par le noyau libre. Réexportez la pièce en STEP (ou IGES) depuis le logiciel d'origine — SolidWorks, NX, Solid Edge… savent tous le faire	Parasolid file (X_T): Siemens closed format, unreadable by the open kernel. Re-export the part as STEP (or IGES) from the original software — SolidWorks, NX, Solid Edge… can all do it
Importer « {} »	Import “{}”
Nouveau corps dans la pièce	New body in the part
Pièce à assembler (nouveau composant)	Part to assemble (new component)
Moteur STEP (OCCT) pas encore chargé — réessayez dans quelques secondes	STEP engine (OCCT) not loaded yet — try again in a few seconds
Importé comme pièce à assembler : « {} » dans « {} ». Placez-la ou alignez un repère · double-clic = modéliser	Imported as a part to assemble: “{}” in “{}”. Place it or align a coordinate system · double-click = model
Rebrancher « {} » sur l'import manquant « {} » ? (usinages et opérations qui le visent conservés) Annuler = l'ajouter comme nouvel import	Reconnect “{}” to the missing import “{}”? (machining and operations that target it are kept) Cancel = add it as a new import
réimport {}	reimport {}
STL illisible	Unreadable STL
{} import(s) restauré(s)	{} import(s) restored
Import(s) sans source : {} — réimportez le fichier (même nom : il se rebranche sur la fonction existante)	Import(s) without source: {} — reimport the file (same name: it reconnects to the existing feature)
Moteur STEP (OCCT) pas encore chargé — réessayez dans quelques secondes (page servie en http:// de préférence). En attendant : import STL OK, extrusions OK	STEP engine (OCCT) not loaded yet — try again in a few seconds (page preferably served over http://). Meanwhile: STL import OK, extrusions OK
ce fichier .igs ne ressemble pas à un IGES (lignes de 80 caractères)	this .igs file does not look like an IGES (80-character lines)
Lecture du fichier {}	Reading file {}
{} : import abandonné, la pièce a changé pendant la lecture	{}: import aborted, the part changed during reading
{} importé : {}	{} imported: {}
{} surface(s) non fermée(s), gardée(s) en surfaces	{} unclosed surface(s), kept as surfaces
{} solide(s) et	{} solid(s) and
faces cousues en {} solide(s)	faces sewn into {} solid(s)
Import {} impossible : {}	Import of {} failed: {}
erreur interne du noyau OCCT (mémoire insuffisante ?) — rechargez la page (F5) puis réessayez	internal OCCT kernel error (out of memory?) — reload the page (F5) then try again
aucun solide transférable	no transferable solid
fichier vide	empty file
tessellation vide	empty tessellation
Sous-ensemble {}	Subassembly {}
{} » est encore lu en fond : la retouche s'affichera dès qu'il est prêt	{}” is still being read in the background: the edit will show as soon as it is ready
{} de pièces de « {} »	{} of parts of “{}”
{} des pièces de « {} »	{} of the parts of “{}”
{} du STEP « {} » · 👁 = afficher / masquer · clic droit = couleur, supprimer, exporter	{} of STEP “{}” · 👁 = show / hide · right-click = color, delete, export
Sous-ensemble · {} pièce(s)	Subassembly · {} part(s)
{} masquée(s)	{} hidden
Pièces supprimées de ce STEP · clic = les rétablir toutes (Ctrl+Z aussi)	Parts deleted from this STEP · click = restore them all (Ctrl+Z too)
{} pièce(s) supprimée(s) · rétablir	{} part(s) deleted · restore
Retirer ces pièces du fichier STEP rangé dans la pièce : plus léger, plus rapide (Ctrl+Z possible tant que la pièce est ouverte)	Remove these parts from the STEP file stored in the part: lighter, faster (Ctrl+Z possible while the part is open)
les supprimer définitivement	delete them permanently
transparence de pièces de « {} »	transparency of parts of “{}”
couleur de pièce de « {} »	part color of “{}”
matériau de pièce de « {} »	part material of “{}”
Couleur de « {} » changée (Ctrl+Z pour annuler)	Color of “{}” changed (Ctrl+Z to undo)
Couleurs du fichier	File colors
Les couleurs enregistrées dans le STEP (pièces sans couleur : celle du corps)	Colors saved in the STEP (parts without a color use the body color)
Une seule couleur : celle du corps qui contient l'import	A single color: that of the body containing the import
Une couleur par pièce ({})	One color per part ({})
Les occurrences d'une même pièce partagent leur couleur	Instances of the same part share their color
Une couleur par occurrence ({})	One color per instance ({})
Chaque solide du fichier a sa propre couleur	Each solid in the file has its own color
Ce fichier ne contient pas de couleurs lisibles (ou sa source n'est plus disponible)	This file has no readable colors (or its source is no longer available)
couleurs de « {} »	colors of “{}”
Couleurs	Colors
{} occurrences · {} pièce(s) distincte(s).{} Couleur d'une seule pièce : clic droit sur elle (vue 3D ou arborescence) → 🎨 Couleur.{}	{} instances · {} distinct part(s).{} Color of a single part: right-click it (3D view or tree) → 🎨 Color.{}
Une pièce répétée = plusieurs occurrences	A repeated part = several instances
{} couleur(s) choisie(s) à la main	{} color(s) picked by hand
fichier STEP sans section DATA	STEP file without a DATA section
remplacé	replaced
fil de lecture arrêté	reading thread stopped
Chercher un nom	Search for a name
Maquette 3D en préparation	3D preview being prepared
Importer la sélection	Import selection
{} » est très gros ({}). Choisissez les sous-ensembles à importer : seuls ceux-là seront lus, à leur place dans la machine	{}” is very large ({}). Choose the subassemblies to import: only those will be read, in their place in the machine
Lecture de l'arborescence	Reading the tree
{} pièce{}	{} part{}
Affichage de la maquette	Preview display
Molette vers l'avant	Wheel forward
Points + arêtes	Points + edges
Molette avant : s'éloigner	Wheel forward: zoom out
Molette avant : se rapprocher	Wheel forward: zoom in
noyau arrêté	kernel stopped
délai dépassé	timed out
Vraie forme de « {} » : calcul	True shape of “{}”: computing
{} » est trop gros pour sa vraie forme ({}) : arêtes seulement. Choisissez un sous-ensemble plus petit	{}” is too large for its true shape ({}): edges only. Choose a smaller subassembly
noyau indisponible sur ce poste	kernel unavailable on this machine
Vraie forme impossible : {}	True shape not possible: {}
Maquette 3D en préparation… {} %	3D preview being prepared… {} %
Pas de forme à montrer dans ce fichier	No shape to show in this file
Vue 3D indisponible sur ce poste	3D view unavailable on this machine
Arêtes en préparation… {} %	Edges being prepared… {} %
Arêtes indisponibles : {}	Edges unavailable: {}
Maquette impossible : {}	Preview not possible: {}
Rien de coché	Nothing checked
Calcul de la taille	Computing size
{} pièce{} — extrait d'environ {}	{} part{} — extract of about {}
trop lourd pour être lu, décochez des sous-ensembles	too heavy to read, uncheck some subassemblies
la lecture sera longue	reading will take a long time
Calcul impossible : {}	Computation not possible: {}
Préparation de l'extrait ({})	Preparing the extract ({})
{} (extrait).stp	{} (extract).stp
aucun ensemble trouvé dans le fichier	no assembly found in the file
{} pièces posées, {} pièces et sous-ensembles différents. Cochez ce que vous voulez garder	{} parts placed, {} different parts and subassemblies. Check what you want to keep
Glisser : tourner · Clic droit : déplacer · Molette : zoom · Clic : vraie forme · Double-clic : cadrer	Drag: rotate · Right-click: pan · Wheel: zoom · Click: true shape · Double-click: fit
composé vide	empty compound
faces ou occurrences	faces or instances
{} pièce(s) gardée(s) auraient disparu	{} kept part(s) would have disappeared
nouveau fichier illisible	new file unreadable
Suppression définitive : seulement pour un STEP	Permanent deletion: only for a STEP
Le STEP « {} » n'est pas encore lu : réessayez dans un instant	STEP “{}” is not read yet: try again in a moment
Supprimer définitivement {} pièce(s) de « {} » ? Elles sont retirées du fichier STEP rangé dans la pièce : la pièce devient plus légère et plus rapide. Ctrl+Z peut encore les rendre tant que la pièce reste ouverte ; une fois la pièce enregistrée et fermée, il faudra réimporter le STEP d'origine pour les retrouver	Permanently delete {} part(s) from “{}”? They are removed from the STEP file stored in the part: the part becomes lighter and faster. Ctrl+Z can still bring them back while the part stays open; once the part is saved and closed, you will need to reimport the original STEP to get them back
Suppression définitive : réécriture du STEP	Permanent deletion: rewriting the STEP
source du STEP introuvable	STEP source not found
structure d'assemblage du fichier non reconnue	assembly structure of the file not recognized
il ne resterait aucune pièce	no part would remain
ces pièces ne peuvent pas être retirées seules du fichier (sous-ensemble posé ailleurs en entier)	these parts cannot be removed alone from the file (subassembly placed elsewhere as a whole)
suppression définitive de pièces de « {} »	permanent deletion of parts of “{}”
{} pièce(s) retirée(s) définitivement de « {} » — STEP {} → {} — Ctrl+Z pour annuler	{} part(s) permanently removed from “{}” — STEP {} → {} — Ctrl+Z to undo
{} restée(s) supprimée(s) temporairement (posées ailleurs en entier)	{} remain(s) temporarily deleted (placed elsewhere as a whole)
Suppression définitive impossible : {}. Les pièces restent supprimées temporairement	Permanent deletion not possible: {}. The parts stay temporarily deleted
La sort du STEP et en fait un composant, enfant de celui-ci, à la même place : elle peut alors recevoir des relations et des liaisons (Ctrl+Z pour annuler)	Takes it out of the STEP and makes it a component, child of this one, in the same place: it can then receive constraints and joints (Ctrl+Z to undo)
Pièce du STEP « {} »{}	Part of STEP “{}”{}
c'est déjà un composant à elle seule	it is already a component by itself
clic droit = en faire un composant	right-click = make it a component
Modélisez d'abord le composant qui porte le STEP	First model the component that holds the STEP
{} » est un composant, à la même place : 🧲 Relations… ou 🔗 pour le contraindre — Ctrl+Z pour annuler	{}” is a component, in the same place: 🧲 Constraints… or 🔗 to constrain it — Ctrl+Z to undo
Pièce de STEP	STEP part
Ce corps porte aussi : {}. Ces fonctions restent sur « {} » : la pièce sortie du STEP n'en gardera pas la trace. Continuer	This body also carries: {}. These features stay on “{}”: the part taken out of the STEP will not keep their trace. Continue
Sous-composant : partage du STEP	Subcomponent: STEP sharing
copie du solide impossible	solid copy not possible
la pièce a changé pendant le calcul	the part changed during computation
composant introuvable	component not found
sous-composant « {} » depuis un STEP	subcomponent “{}” from a STEP
sous-composant] affichage	subcomponent] display
{} » est un composant de « {} », à la même place : 🧲 Relations… ou 🔗 pour le contraindre — Ctrl+Z pour annuler	{}” is a component of “{}”, in the same place: 🧲 Constraints… or 🔗 to constrain it — Ctrl+Z to undo
Sous-composant impossible : {}. Rien n'a été modifié	Subcomponent not possible: {}. Nothing was changed
Export {} annulé	Export of {} cancelled
AP203 : produit introuvable dans le STEP	AP203: product not found in the STEP
AP203 : fin de section DATA introuvable	AP203: end of DATA section not found
courbes 2D : section DATA introuvable	2D curves: DATA section not found
courbes 2D : référence morte dans #{}	2D curves: dead reference in #{}
sans courbes 2D	without 2D curves
Format du fichier	File format
Export STEP	STEP export
Recommandé : lu par tous les logiciels récents	Recommended: read by all recent software
Pour les logiciels plus anciens ou exigeant l'AP203	For older software or software requiring AP203
Sans courbes 2D	Without 2D curves
Pour les vieux logiciels : arêtes en 3D seulement, fichier plus léger	For old software: 3D edges only, lighter file
transfert {} impossible ({})	transfer of {} not possible ({})
transfert {} refusé par le noyau	transfer of {} refused by the kernel
écriture impossible ({}) — voir console F12 [OCCT-FS	write not possible ({}) — see F12 console [OCCT-FS
écriture refusée par le noyau — voir console F12 [OCCT-FS	write refused by the kernel — see F12 console [OCCT-FS
fichier retrouvé ailleurs ({}) mais illisible	file found elsewhere ({}) but unreadable
fichier non créé ({}) — console F12 : [OCCT-FS	file not created ({}) — F12 console: [OCCT-FS
lecture du fichier interne impossible ({})	internal file read not possible ({})
FS interne inscriptible ? NON ({})	Internal FS writable? NO ({})
FS lecture impossible ({})	FS read not possible ({})
FS lecture incohérente	FS read inconsistent
Write boîte refusé par le noyau	Box write refused by the kernel
Write boîte OK mais fichier absent (traversée des noms rompue — rechargez la page)	Box write OK but file missing (name traversal broken — reload the page)
boîte écrite mais vide	box written but empty
pré-test OK	pre-test OK
boîte témoin : {}	test box: {}
Export STEP exact nécessite OCCT (chargement en cours ou échec — servez la page en http://). Export STL/OBJ dispo	Exact STEP export requires OCCT (loading or failed — serve the page over http://). STL/OBJ export available
Export STEP : pré-test	STEP export: pre-test
Export STEP impossible : {}	STEP export not possible: {}
Export STEP : {}	STEP export: {}
Solide vide, rien à exporter	Empty solid, nothing to export
STEP {} exact exporté dans « {} » ({} Ko)	Exact STEP {} exported to “{}” ({} KB)
{} solides	{} solids
Attention : pièce(s) sans solide exact, absentes du fichier STEP : {}	Warning: part(s) without an exact solid, missing from the STEP file: {}
Rien à exporter (que des outils de découpe ?)	Nothing to export (only cutting tools?)
Maillage STL	STL mesh
Maillage OBJ	OBJ mesh
{} exporté dans « {} »	{} exported to “{}”
Export {} impossible : {}	Export of {} not possible: {}
moins de 5 mT	less than 5 mT
5 à 20 mT	5 to 20 mT
20 à 50 mT	20 to 50 mT
50 à 100 mT	50 to 100 mT
100 à 300 mT	100 to 300 mT
plus de 300 mT	more than 300 mT
Écrit par ConceptCAD	Written by ConceptCAD
{}) — du pôle sud vers le pôle nord	{}) — from the south pole to the north pole
Direction de l'aimantation dans le repère du fichier	Magnetization direction in the file coordinate system
Lignes de champ	Field lines
Champ additionné de {} aimant(s), calculé par ConceptCAD : aimants seuls dans l'air, à Br moyen ; l'acier voisin et la température n'y entrent pas. Sens des flèches : du nord vers le sud à l'extérieur des aimants	Field summed from {} magnet(s), computed by ConceptCAD: magnets alone in air, at mean Br; neighboring steel and temperature are not included. Arrow direction: from north to south outside the magnets
Champ	Field
Comment ces lignes ont été calculées	How these lines were computed
rien de visible à exporter	nothing visible to export
L'export FreeCAD a besoin du noyau OCCT (chargement en cours ou échec). Réessayez dans quelques secondes	FreeCAD export needs the OCCT kernel (loading or failed). Try again in a few seconds
Document FreeCAD	FreeCAD document
Export FreeCAD : préparation	FreeCAD export: preparing
FreeCAD exporté dans « {} » : {} objet(s){} ({} Ko)	FreeCAD exported to “{}”: {} object(s){} ({} KB)
{} aimant(s) et {} lignes de champ	{} magnet(s) and {} field lines
Export FreeCAD : {}	FreeCAD export: {}
Export FreeCAD impossible : {}	FreeCAD export not possible: {}
Grossier	Coarse
Fichier léger, facettes visibles	Light file, visible facets
Bon compromis pour l'impression 3D	Good compromise for 3D printing
Cercles et congés très lisses, fichier lourd	Very smooth circles and fillets, heavy file
Personnalisé	Custom
Tolérance et angle au choix	Tolerance and angle of your choice
Export STL — aperçu du fichier	STL export — file preview
Calcul des triangles	Computing triangles
Glisser : tourner · molette : zoomer sur un trou ou un congé · clic droit : déplacer. Ce qui est affiché est exactement ce qui sera écrit	Drag: rotate · wheel: zoom in on a hole or fillet · right-click: pan. What is shown is exactly what will be written
Finesse du maillage	Mesh fineness
Distance maximale entre un triangle et la vraie surface	Maximum distance between a triangle and the true surface
Angle maximal entre deux facettes voisines d'une surface courbe	Maximum angle between two neighboring facets of a curved surface
Écart max (mm)	Max deviation (mm)
Angle max (°)	Max angle (°)
Afficher les triangles	Show triangles
Exporter le STL	Export STL
Aperçu indisponible (WebGL refusé) — les chiffres restent justes	Preview unavailable (WebGL refused) — the numbers remain correct
Calcul	Computing
Maillage impossible : {}	Meshing not possible: {}
Écart max à la vraie forme : {} mm	Max deviation from the true shape: {} mm
Côtés d'un cercle : {}	Sides of a circle: {}
Sans forme exacte, maillage affiché repris : {}	Without exact shape, displayed mesh reused: {}
Trop de triangles pour tracer leurs arêtes dans l'aperçu	Too many triangles to draw their edges in the preview
Export STL impossible : {}	STL export not possible: {}
STL exporté dans « {} » : {} triangles ({}, écart {} mm)	STL exported to “{}”: {} triangles ({}, deviation {} mm)
lecture de « {} »	reading “{}”
source de dérivée	derived part source
pièce liée	linked part
{} « {} » (lecture impossible)	{} “{}” (unreadable)
programmes CN : « {} » ({}/{})	CNC programs: “{}” ({}/{})
Assemblage → dossier : {}	Assembly → folder: {}
préparation	preparing
annulé	cancelled
Programmes CN	CNC programs
Programmes CN/{}	CNC programs/{}
Le dossier « {} » contient déjà {} de ces fichiers : • {} Les remplacer	The folder “{}” already contains {} of these files: • {} Replace them
copie de « {} »	copy of “{}”
copie de l'assemblage	copy of the assembly
programmes CN : lecture des pièces usinées (peut prendre une minute)	CNC programs: reading the machined parts (may take a minute)
programmes CN ({})	CNC programs ({})
Programmes CN/{}/{}	CNC programs/{}/{}
écriture des programmes CN	writing the CNC programs
{}copié dans « {} » : {}, {} pièce(s) liée(s), {} programme(s) CN{}	{}copied to “{}”: {}, {} linked part(s), {} CNC program(s){}
l'assemblage	the assembly
pas l'assemblage	not the assembly
{} gardée(s) (lien vers l'original)	{} kept (link to the original)
{} pièce(s) source(s) de dérivée	{} derived part source(s)
{} échec(s)	{} failure(s)
Copié dans « {} »{}	Copied to “{}”{}
pièce : {}	part: {}
pièce source de dérivée : {}	derived part source: {}
Gardées telles quelles (leur nom ne commence pas par « {} ») : la copie les lie aux originaux	Kept as is (their name does not start with “{}”): the copy links them to the originals
Programmes non calculés (ouvrir la pièce, « Tout régénérer », puis recommencer)	Programs not computed (open the part, “Regenerate all”, then try again)
Non copié	Not copied
Le dossier choisi est hors du dossier de projets : sur cet ordinateur, la copie de l'assemblage ouvre les copies des pièces. Sur un autre poste, choisir ce dossier comme dossier de projets	The chosen folder is outside the projects folder: on this computer, the assembly copy opens the part copies. On another machine, choose this folder as the projects folder
Copier vers un dossier demande Chrome ou Edge (accès aux fichiers)	Copying to a folder requires Chrome or Edge (file access)
Dossier impossible : {}	Folder not possible: {}
Copie vers « {} »	Copy to “{}”
Copie impossible : {}	Copy not possible: {}
Copie vers « {} ». Remplacer le début des noms des fichiers (pour copier dans le dossier des originaux)	Copy to “{}”. Replace the beginning of the file names (to copy into the originals folder)
Début	Beginning
ex. MERLIN-39	e.g. MERLIN-39
Devient	Becomes
vide : mêmes noms	empty: same names
Ajouter le numéro (ex. « {}40 »), ou tout effacer pour garder les mêmes noms	Add the number (e.g. “{}40”), or clear everything to keep the same names
{} » → « {} » ; les pièces qui ne commencent pas par « {} » restent liées aux originaux	{}” → “{}”; parts that do not start with “{}” stay linked to the originals
Mêmes noms : à copier dans un dossier dédié (les originaux ne sont jamais remplacés)	Same names: copy into a dedicated folder (originals are never replaced)
Copier l'assemblage, toutes ses pièces liées, les pièces sources de ses dérivées et leurs programmes CN dans un dossier	Copy the assembly, all its linked parts, the source parts of its derived parts and their CNC programs into a folder
Assemblage → dossier	Assembly → folder
cache — image affichée, rejeu exact en cours ({})	cache — image displayed, exact replay in progress ({})
Pièce affichée depuis le cache local — le solide exact est rejoué juste après (nécessaire pour les congés, les esquisses sur face et la sélection de faces)	Part displayed from the local cache — the exact solid is replayed right after (needed for fillets, sketches on faces and face selection)
{} import(s) enregistré(s) sans leur fichier (ancien format) : {}. Réimportez le STEP/STL (même nom, ou confirmez le rebranchement) : il reprend la fonction existante, usinages conservés. Puis ré-enregistrez	{} import(s) saved without their file (old format): {}. Reimport the STEP/STL (same name, or confirm the reconnection): it takes over the existing feature, machining kept. Then save again
parcours FAO	CAM toolpaths
fichiers importés	imported files
délai	timeout
images des composants	component images
image de la pièce	part image
FAO : fichier ouvert — {} opération(s) sans parcours{} — « Tout régénérer » une fois, puis re-enregistrer le fichier	CAM: file opened — {} operation(s) without toolpath{} — “Regenerate all” once, then save the file again
valide dans les {} trajectoires embarquées	valid in the {} embedded toolpaths
0 trajectoire embarquée : ancien format)	0 embedded toolpaths: old format)
Sauvé dans {} (document + trajectoires)	Saved in {} (document + toolpaths)
Sauvé en local (navigateur) sous « {} ». Utilisez « Sous… » pour un fichier dédié	Saved locally (browser) as “{}”. Use “Save as…” for a dedicated file
Sauvegarde impossible : {}	Save not possible: {}
ConceptCAD (document + trajectoires)	ConceptCAD (document + toolpaths)
Sauvé sous {} (document + trajectoires)	Saved as {} (document + toolpaths)
Projet illisible : {}	Unreadable project: {}
Sauver sous… (.conceptcad : document + trajectoires)	Save as… (.conceptcad: document + toolpaths)
Ouvrir un projet (.conceptcad, ou ancien .miniFusion / .minifusion.json)	Open a project (.conceptcad, or old .miniFusion / .minifusion.json)
voir l'intérieur de la pièce	see the inside of the part
passes, outil et temps de coupe ici	passes, tool and cutting time here
la pièce au trait, cotée	the part in line view, dimensioned
Rendu	Render
la matière réelle : métal, reflets	the real material: metal, reflections
aucun parcours	no toolpath
rien ici	nothing here
aucune arête	no edge
rien à coter ici	nothing to dimension here
sans matériau	no material
Lentille Coupe — glisser : déplacer · molette sur le cercle : plus ou moins profond (Maj : finement) · double-clic : coupe au milieu	Section lens — drag: move · wheel on the circle: deeper or shallower (Shift: fine) · double-click: section at the middle
Lentille Rendu — chaque corps dans sa matière de rendu (clic droit sur un corps : apparence de rendu), avec les reflets de l'ambiance de la fenêtre RENDU ; l'étiquette nomme la matière sous le centre — glisser : déplacer	Render lens — each body in its render material (right-click a body: render appearance), with the reflections of the RENDER window environment; the label names the material under the center — drag: move
Lentille Plan — la pièce au trait (arêtes cachées en pointillés) et les cotes de la zone : Ø et R des cercles, longueurs des arêtes droites entières sous la loupe — glisser : déplacer	Drawing lens — the part in line view (hidden edges dashed) and the dimensions of the area: Ø and R of circles, lengths of whole straight edges under the lens — drag: move
Lentille FAO — passes déjà calculées, fraise de l'opération qui coupe le plus ici, temps de coupe des passes sous la loupe (avances des opérations, rapides non comptés) — glisser : déplacer	CAM lens — passes already computed, cutter of the operation that cuts most here, cutting time of the passes under the lens (operation feeds, rapids not counted) — drag: move
Retirer la lentille	Remove the lens
Agrandir ou réduire la lentille	Enlarge or shrink the lens
Agrandir / réduire	Enlarge / shrink
{}Lentille FAO — passes déjà calculées, fraise de l'opération qui coupe le plus ici, temps de coupe des passes sous la loupe (avances des opérations, rapides non comptés) — glisser : déplacer	{}CAM lens — passes already computed, cutter of the operation that cuts most here, cutting time of the passes under the lens (operation feeds, rapids not counted) — drag: move
Ici surtout : {}	Mostly here: {}
4 lentilles au plus	4 lenses at most
les {} lentilles	the {} lenses
la lentille	the lens
Lentilles : une loupe posée sur la pièce, un autre regard dessous — Coupe (l'intérieur), FAO (passes, outil, temps de coupe ici), Plan (la pièce au trait, cotée) ou Rendu (la matière réelle) ; le reste de la vue ne bouge pas	Lenses: a magnifier placed on the part, another look underneath — Section (the inside), CAM (passes, tool, cutting time here), Drawing (the part in line view, dimensioned) or Render (the real material); the rest of the view does not move
Lentilles	Lenses
Rectitude	Straightness
Planéité	Flatness
Circularité	Circularity
Cylindricité	Cylindricity
Forme d'une ligne	Line profile
Forme d'une surface	Surface profile
Parallélisme	Parallelism
Perpendicularité	Perpendicularity
Localisation	Position
Coaxialité	Coaxiality
Battement circulaire	Circular runout
Battement total	Total runout
Enlèvement de matière exigé	Material removal required
Tout procédé	Any process
Enlèvement interdit	Material removal prohibited
Angle illisible{}	Unreadable angle{}
Ø de perçage : ce trou n'est pas dans une répétition circulaire	Drilling Ø: this hole is not in a circular pattern
Le Ø de perçage de cette répétition est déjà coté	The drilling Ø of this pattern is already dimensioned
Ø de perçage : {}	Drilling Ø: {}
Ø de perçage {} — pilote {}	Drilling Ø {} — driving {}
le trou est sur un axe du cercle (0°, donné par le trait d'axe)	the hole is on an axis of the circle (0°, given by the centerline)
Angle depuis l'axe : ce trou n'est pas dans une répétition circulaire	Angle from the axis: this hole is not in a circular pattern
L'angle depuis l'axe de ce cercle de trous est déjà coté	The angle from the axis of this hole circle is already dimensioned
Angle depuis l'axe : {}	Angle from the axis: {}
Angle {}° depuis l'axe horizontal — pilote {}	Angle {}° from the horizontal axis — driving {}
Localisation : ce n'est plus un cercle de trous	Position: this is no longer a hole circle
cercle de trous illisible	unreadable hole circle
Localisation ISO du cercle de trous	ISO position of the hole circle
Localisation ISO : {} ; ⌖ Ø0,1 {} sur les trous ; Ø de perçage{} encadrés	ISO position: {}; ⌖ Ø0.1 {} on the holes; drilling Ø{} boxed
référence {} (face d'entrée)	datum {} (entry face)
pas de face d'entrée plane	no flat entry face
{} (cylindre centré sur l'axe)	{} (cylinder centered on the axis)
et angles	and angles
Double-clic : changer	Double-click: change
Une tolérance de forme ne prend pas de référence	A form tolerance takes no datum
Il faut une référence (A, B…)	A datum (A, B…) is required
Valeur de la zone manquante	Zone value missing
{}sommet	{}vertex
arête en arc	arc edge
arête circulaire	circular edge
intérieur de la coque)	inside of the shell)
face de fin	end face
face de départ	start face
Ø de perçage · {}	Drilling Ø · {}
R · congé	R · fillet
Référence {} · {}	Datum {} · {}
Rugosité · {}	Roughness · {}
le cylindre ({}) n'existe plus	the cylinder ({}) no longer exists
la face n'est plus un cylindre	the face is no longer a cylinder
les deux faces ne sont plus parallèles	the two faces are no longer parallel
le chanfrein ({}) n'existe plus	the chamfer ({}) no longer exists
la face du chanfrein n'est plus plane	the chamfer face is no longer flat
les faces voisines du chanfrein sont introuvables	the neighboring faces of the chamfer cannot be found
les faces du chanfrein sont parallèles	the chamfer faces are parallel
largeur du chanfrein illisible	unreadable chamfer width
chanfrein dégénéré	degenerate chamfer
l'arête ({}) n'existe plus	the edge ({}) no longer exists
l'arête n'est plus circulaire	the edge is no longer circular
une arête se cote avec une autre arête	an edge is dimensioned with another edge
les deux arêtes se touchent	the two edges touch
ces deux arêtes ne sont pas parallèles	these two edges are not parallel
ces deux cercles n'ont pas des axes parallèles	these two circles do not have parallel axes
la face ({}) n'existe plus	the face ({}) no longer exists
les faces ne sont plus planes	the faces are no longer flat
les deux faces sont devenues parallèles	the two faces have become parallel
le réglage piloté n'existe plus	the driven setting no longer exists
arête du congé introuvable	fillet edge not found
2e distance	2nd distance
angle du chanfrein	chamfer angle
pas 2	step 2
nombre 2	count 2
angle de fraisure	countersink angle
prof. alésage	bore depth
arête {}	edge {}
Ajouter la cote du rayon (centre ↔ origine) à {}	Add the radius dimension (center ↔ origin) to {}
Ajouter la cote d'entraxe à {}	Add the center distance dimension to {}
la pièce ne se reconstruit pas	the part does not rebuild
ce réglage ne change pas cette cote	this setting does not change this dimension
la cote n'atteint pas {} (la pièce ne suit pas ce réglage de façon régulière)	the dimension does not reach {} (the part does not follow this setting smoothly)
cote de référence : elle suit la pièce	reference dimension: it follows the part
tape une valeur positive	enter a positive value
Cote 3D {}	3D dimension {}
la pièce ne se reconstruit pas avec ce réglage	the part does not rebuild with this setting
la pièce a changé ailleurs : la cote ne suit plus sa formule, retape-la pour recaler	the part changed elsewhere: the dimension no longer follows its formula, retype it to resync
valeur vide	empty value
formule : valeur non finie	formula: non-finite value
le nom « {} » est déjà utilisé	the name “{}” is already in use
Formule non gardée : cette cote ne suit pas son réglage de façon proportionnelle (valeur {} appliquée)	Formula not kept: this dimension does not follow its setting proportionally (value {} applied)
Cote 3D ƒx {}	3D dimension ƒx {}
Formule non gardée : {} (valeur {} appliquée)	Formula not kept: {} (value {} applied)
la pièce ne se reconstruit pas avec cette formule	the part does not rebuild with this formula
la cote ne suit pas son réglage de façon proportionnelle	the dimension does not follow its setting proportionally
Refusé : {}	Refused: {}
paramètre « {} »	parameter “{}”
ce n'est plus un trou de Perçage	this is no longer a Hole feature hole
Perçage {}	Hole {}
la valeur ne prend pas	the value is not accepted
réglage introuvable	setting not found
nom de la cote	dimension name
ƒx : nombre, paramètre (L), formule (L/2 + 3) ou « nom = valeur » pour la nommer ; la formule est gardée	ƒx: number, parameter (L), formula (L/2 + 3) or “name = value” to name it; the formula is kept
Cote 3D	3D dimension
Supprimer la cote 3D	Delete the 3D dimension
centres introuvables	centers not found
centres confondus	coincident centers
les deux centres sont déjà placés par d'autres cotes de l'esquisse : choisis l'une d'elles	both centers are already placed by other sketch dimensions: choose one of them
essai impossible	test not possible
Cote du rayon ajoutée à l'esquisse	Radius dimension added to the sketch
Cote d'entraxe ajoutée à l'esquisse	Center distance dimension added to the sketch
Cote 3D pilotante	3D driving dimension
Cote 3D : le noyau exact (OCCT) est requis	3D dimension: the exact kernel (OCCT) is required
Cote 3D : c'est la même arête, clique-en une autre	3D dimension: this is the same edge, click another one
1re arête introuvable	1st edge not found
Cote 3D : {}	3D dimension: {}
Cote 3D : clique une face, une arête ou un sommet de la pièce	3D dimension: click a face, an edge or a vertex of the part
Cote 3D : face illisible	3D dimension: unreadable face
Cote 3D : clique une face ou une arête de la pièce	3D dimension: click a face or an edge of the part
Cote 3D : face illisible (seules les faces des corps de la pièce se cotent)	3D dimension: unreadable face (only faces of the part's bodies can be dimensioned)
Cote 3D : c'est la même face, clique-en une autre	3D dimension: this is the same face, click another one
Cote 3D : ces deux faces ne sont pas parallèles — choisis deux faces face à face, deux plans pour un angle, deux cylindres ou un cylindre et une face	3D dimension: these two faces are not parallel — choose two opposite faces, two planes for an angle, two cylinders or a cylinder and a face
Cette cote existe déjà	This dimension already exists
Référence {} posée — la lettre se change dans sa carte	Datum {} placed — change the letter in its card
Rugosité posée — paramètre, valeur et procédé dans sa carte	Roughness placed — parameter, value and process in its card
Cote de référence : elle suit la pièce	Reference dimension: it follows the part
la cote {} passe en référence	dimension {} becomes a reference
Propriétés de la cote 3D	3D dimension properties
Qu'est-ce qui bouge	What moves
Cette cote pilotera	This dimension will drive
Tout ce qui la change est déjà coté	Everything that changes it is already dimensioned
Rien ne pilote cette cote	Nothing drives this dimension
À la place de {}	Instead of {}
Cote de référence	Reference dimension
Coter l'angle du trou autour de l'axe de la répétition circulaire, depuis cette face (sa normale ; ↻ dans la carte : le long de la face)	Dimension the angle of the hole around the circular pattern axis, from this face (its normal; ↻ in the card: along the face)
Angle depuis la face	Angle from the face
Coter l'angle entre ces deux trous autour de l'axe de la répétition circulaire, au lieu de leur entraxe	Dimension the angle between these two holes around the circular pattern axis, instead of their center distance
Garder telle quelle (Échap)	Keep as is (Esc)
Ordonnées depuis {} : clique chaque face ou trou à coter	Ordinates from {}: click each face or hole to dimension
Cote 3D : clique une face, un cylindre ou un trou	3D dimension: click a face, a cylinder or a hole
puis une face, une arête ou un autre sommet	then a face, an edge or another vertex
puis une arête, une face ou un sommet	then an edge, a face or a vertex
puis la deuxième face (ou une arête, un sommet)	then the second face (or an edge, a vertex)
Coter le chanfrein	Dimension the chamfer
Coter le rayon	Dimension the radius
Coter le Ø	Dimension the Ø
Ø du cercle de perçage des trous de cette répétition circulaire : cercle d'axe et traits d'axe de tous les trous	Ø of the drilling circle of the holes of this circular pattern: axis circle and centerlines of all the holes
Angle de ce trou autour de l'axe de la répétition, depuis l'axe horizontal (↻ dans la carte : depuis l'axe vertical)	Angle of this hole around the pattern axis, from the horizontal axis (↻ in the card: from the vertical axis)
Ø de perçage	Drilling Ø
Angle depuis l'axe	Angle from the axis
Cotes d'ordonnées : cette face (ou ce trou) est le zéro ; cliquez ensuite chaque face ou trou à coter	Ordinate dimensions: this face (or hole) is the zero; then click each face or hole to dimension
Ordonnées	Ordinates
Référence (ISO 5459) posée sur cette face	Datum (ISO 5459) placed on this face
État de surface (ISO 1302) de cette face	Surface finish (ISO 1302) of this face
Référence {}	Datum {}
Rugosité	Roughness
Terminer (Échap)	Finish (Esc)
de référence	reference
Cote 3D : clique la pièce, pas une cote	3D dimension: click the part, not a dimension
Déplacer la cote 3D	Move the 3D dimension
Tourner la cote 3D	Rotate the 3D dimension
Cote de référence : elle suit la pièce. Passe-la en « Pilotante » pour la changer	Reference dimension: it follows the part. Switch it to “Driving” to change it
Nouvelle valeur de la cote	New dimension value
la pièce ne se reconstruit pas avec cette valeur	the part does not rebuild with this value
Pilotante	Driving
De référence	Reference
Pilote	Driver
Mesure seulement : elle suit la pièce	Measure only: it follows the part
Le trou ({})	The hole ({})
Chaque valeur pilote la fonction Perçage. Double-clic sur un nombre de la cote : même chose	Each value drives the Hole feature. Double-click a number of the dimension: same thing
Présentation	Display
d1, Épaisseur	d1, Thickness
Nom = valeur	Name = value
Encadrée (théoriquement exacte)	Boxed (basic dimension)
D'inspection	Inspection
ex. A1, CTRL	e.g. A1, CTRL
Libellé	Label
Taux	Rate
Cote théoriquement exacte (ISO 1101) : la tolérance vient du cadre de tolérance géométrique, pas de la cote	Basic dimension (ISO 1101): the tolerance comes from the geometric tolerance frame, not from the dimension
Cote à contrôler : libellé, valeur et taux de contrôle dans l'ovale	Dimension to inspect: label, value and inspection rate in the oval
Même affichage (valeur / nom) pour toutes les cotes 3D	Same display (value / name) for all 3D dimensions
Afficher ainsi toutes les cotes	Display all dimensions this way
Original compris	Original included
Nombre 2	Count 2
Pas 2	Step 2
Tolérance	Tolerance
Auto (Perçage : {})	Auto (Hole: {})
symétrique	symmetric
Classe ISO 286	ISO 286 class
Trou alésé : la tolérance s'écrit sur le Ø{} de l'alésage.{}	Reamed hole: the tolerance is written on the Ø{} of the bore.{}
Classe {}, prise dans la fonction Perçage	Class {}, taken from the Hole feature
écarts {} / {} mm	deviations {} / {} mm
Classe	Class
Écarts {} / {} mm	Deviations {} / {} mm
Ajustement : la classe seule est écrite	Fit: only the class is written
Classe inconnue	Unknown class
ex. 2	e.g. 2
Avant	Before
Après	After
Tolérance géométrique	Geometric tolerance
Caractéristique	Characteristic
Modificateur	Modifier
Retirer ce cadre	Remove this frame
Cadre de tolérance	Tolerance frame
à usiner à	to machine at
milieu de la tolérance	middle of the tolerance
cote nominale	nominal dimension
Références A (face d'entrée des trous) et B (alésage ou cylindre centré sur l'axe), cadre ⌖ Ø0,1 A B sur le Ø des trous, Ø de perçage et angles encadrés (théoriquement exacts)	Datums A (entry face of the holes) and B (bore or cylinder centered on the axis), frame ⌖ Ø0.1 A B on the Ø of the holes, drilling Ø and angles boxed (basic)
Cercle de trous (ISO)	Hole circle (ISO)
Localisation ISO	ISO position
Ø du cercle de perçage : cercle d'axe et traits d'axe de tous les trous	Ø of the drilling circle: axis circle and centerlines of all the holes
Angle d'un trou depuis l'axe horizontal du cercle de trous	Angle of a hole from the horizontal axis of the hole circle
Trous répartis sur un tour complet : « EQS » derrière leur Ø ; l'angle du pas est de référence (le nombre de trous le fixe)	Holes spread over a full turn: “EQS” after their Ø; the pitch angle is a reference (the number of holes sets it)
Glisser la cote pour la placer{}	Drag the dimension to place it{}
autour du cercle de perçage	around the drilling circle
autour du trou	around the hole
plus près ou plus loin de l'arête	closer to or farther from the edge
plus loin, ou le long de la face	farther, or along the face
Coter l'angle supplémentaire (180° − angle)	Dimension the supplementary angle (180° − angle)
La cote passe sur la face voisine	The dimension moves to the neighboring face
Depuis l'axe horizontal	From the horizontal axis
Depuis l'axe vertical	From the vertical axis
Depuis la normale	From the normal
Le long de la face	Along the face
Supplémentaire	Supplementary
Autre côté	Other side
Autre face	Other face
Cote déportée : trait en biais, palier et texte	Offset dimension: slanted line, landing and text
Cote couchée dans le plan du cercle : trait {} et flèches sur le bord	Dimension lying in the plane of the circle: {} line and arrows on the edge
de rayon	radius
de diamètre	diameter
Déportée	Offset
Dans le plan	In plane
Ce qui bouge	What moves
Lettre	Letter
Une autre référence porte déjà la lettre {}	Another datum already has the letter {}
Référence ISO 5459 : les cadres de tolérance des cotes 3D s'y rapportent (A, B, C)	ISO 5459 datum: the tolerance frames of the 3D dimensions refer to it (A, B, C)
Valeur µm	Value µm
Procédé	Process
ex. rectifié	e.g. ground
Glisser pour la déplacer sur sa face ; elle reste accrochée à la face	Drag to move it on its face; it stays attached to the face
affichage des cotes	dimension display
présentation de la cote	dimension presentation
cadre de tolérance	tolerance frame
rugosité	roughness
tolérance	tolerance
Classe ISO 286 inconnue : « {} »	Unknown ISO 286 class: “{}”
répétition « {} »	pattern “{}”
valeur illisible	unreadable value
{} de la répétition : {}	{} of the pattern: {}
cote d'inspection	inspection dimension
affichage de la cote	dimension display
Le nom « {} » est déjà pris par une autre cote	The name “{}” is already used by another dimension
Paramètre « {} » renommé « {} »	Parameter “{}” renamed “{}”
{} les cotes 3D (Maj+D)	{} the 3D dimensions (Shift+D)
Montrer	Show
Cacher	Hide
Cacher cette cote	Hide this dimension
Montrer cette cote	Show this dimension
Cacher les cotes de « {} » ({})	Hide the dimensions of “{}” ({})
Cacher toutes les cotes ({})	Hide all dimensions ({})
Montrer toutes les cotes ({} cachée{})	Show all dimensions ({} hidden{})
Supprimer la cote	Delete the dimension
{}Cotes 3D posées à chaque création	{}3D dimensions placed at each creation
Les nouvelles fonctions recevront leurs cotes 3D	New features will receive their 3D dimensions
Plus de cotes 3D automatiques (les cotes posées restent)	No more automatic 3D dimensions (placed ones stay)
Poser les cotes 3D qui manquent	Place the missing 3D dimensions
Poser ses cotes 3D	Place its 3D dimensions
{} cote{} 3D posée{}	{} 3D dimension{} placed{}
Rien ne manque : les cotes 3D de « {} » sont toutes posées	Nothing missing: the 3D dimensions of “{}” are all placed
Aucune cote 3D à poser pour « {} »	No 3D dimension to place for “{}”
Cacher ses cotes 3D	Hide its 3D dimensions
Montrer ses cotes 3D	Show its 3D dimensions
Cote 3D (D) : coter sur la pièce — la cote pilote l'esquisse ou la fonction, avec tolérances et cadres de la mise en plan	3D dimension (D): dimension on the part — the dimension drives the sketch or the feature, with tolerances and frames of the drawing
Montrer les cotes 3D (Maj+D)	Show the 3D dimensions (Shift+D)
origine de l'esquisse	sketch origin
zéro de l'esquisse	sketch zero
sens de mesure inconnu	unknown measurement direction
la face n'est ni plane ni un trou	the face is neither flat nor a hole
la face n'est plus perpendiculaire à la mesure	the face is no longer perpendicular to the measurement
Ordonnées : clique une face ou un trou de la pièce	Ordinates: click a face or a hole of the part
Ordonnées : face illisible	Ordinates: unreadable face
le zéro est introuvable	zero not found
c'est le zéro — clique une autre face	this is the zero — click another face
une face plane ou un trou seulement	a flat face or a hole only
le zéro doit être une face plane ou un trou	the zero must be a flat face or a hole
sens de mesure introuvable	measurement direction not found
cette face n'est pas perpendiculaire à la mesure	this face is not perpendicular to the measurement
l'axe de ce trou n'est pas perpendiculaire à la mesure	the axis of this hole is not perpendicular to the measurement
Ordonnées : {}	Ordinates: {}
Ordonnées : cette face est déjà cotée	Ordinates: this face is already dimensioned
Ordonnée {} — clique la suivante (Échap pour finir)	Ordinate {} — click the next one (Esc to finish)
le sommet ({}) n'existe plus	the vertex ({}) no longer exists
la face n'est ni plane ni cylindrique	the face is neither flat nor cylindrical
l'arête n'est pas parallèle à la face	the edge is not parallel to the face
l'arête n'est pas parallèle à l'axe du cylindre	the edge is not parallel to the cylinder axis
le cercle n'est ni parallèle ni perpendiculaire à la face	the circle is neither parallel nor perpendicular to the face
le cercle et le cylindre n'ont pas des axes parallèles	the circle and the cylinder do not have parallel axes
ces deux éléments ne se cotent pas ensemble	these two elements cannot be dimensioned together
deux faces : choisis-les sans arête ni sommet	two faces: choose them without an edge or vertex
les deux éléments se touchent	the two elements touch
Cote 3D : c'est le même élément, clique-en un autre	3D dimension: this is the same element, click another one
la répétition circulaire n'existe plus	the circular pattern no longer exists
un élément est sur l'axe de la répétition	an element is on the pattern axis
le trou ({}) n'existe plus	the hole ({}) no longer exists
ce n'est plus un trou	this is no longer a hole
le trou est sur l'axe de la répétition	the hole is on the pattern axis
le coin	the corner
arête verticale	vertical edge
arêtes verticales	vertical edges
l'arête verticale	the vertical edge
arête du fond	bottom edge
arêtes du fond	bottom edges
l'arête du fond	the bottom edge
arête du bord	rim edge
arêtes du bord	rim edges
l'arête du bord	the rim edge
arête courbe du fond	curved bottom edge
arêtes courbes du fond	curved bottom edges
l'arête courbe du fond	the curved bottom edge
arêtes courbes	curved edges
l'arête courbe	the curved edge
le trou	the hole
l'arête	the edge
congé R{}	fillet R{}
Même {} sur {}	Same {} on {}
les {} autres {}	the {} other {}
l'autre {}	the other {}
Tu viens de le poser sur {} de {} : {}	You just placed it on {} of {}: {}
les {} autres sont pareils	the other {} are the same
l'autre est pareil	the other one is the same
{} semblables	{} similar
Les mêmes arêtes ailleurs sur la pièce : {}	The same edges elsewhere on the part: {}
Arrondir {} de {} · R{}	Round {} of {} · R{}
les {} coins	the {} corners
Comme les coins de {}	Like the corners of {}
ta plus petite fraise (Ø{}) y passe	your smallest cutter (Ø{}) fits
Une fraise ne fait pas de coin vif : ta plus petite (Ø{}) laissera R{} dans ces coins	A cutter cannot make a sharp corner: your smallest (Ø{}) will leave R{} in these corners
{} sur {} de {}	{} on {} of {}
Comme tu l'as fait sur {}	As you did on {}
les {} arêtes verticales	the {} vertical edges
Une arête vive blesse et s'abîme{}	A sharp edge cuts and wears{}
au rayon de ton dernier congé	at the radius of your last fillet
à l'entrée des {} trous	at the entry of the {} holes
à l'entrée du trou	at the entry of the hole
sur les {} arêtes du {}	on the {} edges of the {}
sur l'arête du {}	on the edge of the {}
Chanfrein {} de {}	Chamfer {} of {}
Casser les angles vifs{}	Break the sharp corners{}
le trou s'ouvre sans bavure, la vis entre droit	the hole opens without burrs, the screw goes in straight
rien ne coupe, rien ne s'abîme	nothing cuts, nothing wears
Congé R{} au pied de {} ({} arête{})	Fillet R{} at the foot of {} ({} edge{})
Un congé au pied renforce {} et évite l'angle vif où la pièce casse	A fillet at the foot strengthens {} and avoids the sharp corner where the part breaks
Lecture de la pièce impossible : {}	Reading the part failed: {}
Fait : {} · Ctrl+Z pour revenir	Done: {} · Ctrl+Z to undo
4 trous M6 à 10 du bord	4 M6 holes 10 from the edge
2 trous Ø8 traversants	2 Ø8 through holes
congés R2 sur les arêtes extérieures	R2 fillets on the outer edges
chanfrein 0,5 sur le dessus	0.5 chamfer on the top
congés dans les coins intérieurs	fillets in the inner corners
Écris ce que tu veux faire	Write what you want to do
Filetage « {} » inconnu (M3, M4, M5, M6, M8, M10…)	Unknown thread “{}” (M3, M4, M5, M6, M8, M10…)
Quel Ø ou quel filetage ? Par exemple « 4 trous Ø8 » ou « 2 taraudages M6 »	Which Ø or which thread? For example “4 Ø8 holes” or “2 M6 tapped holes”
Entre 1 et 24 trous à la fois	Between 1 and 24 holes at a time
Rayon > 0 attendu	Radius > 0 expected
Distance > 0 attendue	Distance > 0 expected
Je ne sais pas encore faire « {} ». Je comprends les trous, taraudages, congés et chanfreins	I do not know how to do “{}” yet. I understand holes, tapped holes, fillets and chamfers
en cercle Ø{}	in a Ø{} circle
en ligne au milieu	in a line in the middle
aux coins	at the corners
au milieu des côtés	in the middle of the sides
en diagonale	diagonally
au milieu des petits côtés	in the middle of the short sides
3 × 2 le long des bords	3 × 2 along the edges
aux coins et au milieu des côtés	at the corners and in the middle of the sides
Pas encore de pièce	No part yet
Je pose les trous sur le dessus (+Z) seulement pour l'instant	For now I only place holes on the top (+Z)
Pas de face plane sur le dessus de la pièce	No flat face on the top of the part
Profondeur {} : la pièce ne fait que {} d'épaisseur ici (écris « traversant »)	Depth {}: the part is only {} thick here (write “through”)
à {} du bord	at {} from the edge
Pas la place pour {} sur le dessus{} : essaie un autre nombre{}	No room for {} on the top{}: try another number{}
autour du centre	around the center
ou une autre distance	or another distance
dans les	in the
coins intérieurs	inner corners
le coin intérieur	the inner corner
sur les	on the
arêtes extérieures	outer edges
l'arête extérieure	the outer edge
arêtes vives du dessus	sharp edges of the top
l'arête vive du dessus	the sharp edge of the top
arêtes vives	sharp edges
l'arête vive	the sharp edge
Chanfrein {} × 45°	Chamfer {} × 45°
Congés R{}	Fillets R{}
le rayon de ta fraise Ø{}	the radius of your Ø{} cutter
{} arête{}	{} edge{}
Aucune arête vive {} : rien à faire ici	No sharp edge {}: nothing to do here
dans les coins intérieurs	in the inner corners
extérieure dans l'axe de l'outil	outer, in the tool axis
sur le dessus	on the top
Aucune arête vive sur la pièce	No sharp edge on the part
supprimée	deleted
et {} autre{}	and {} other{}
identique pour l'instant	identical for now
A est gardée de côté : modifie la pièce, c'est la variante B	A is kept aside: modify the part, that is variant B
Variante {} affichée	Variant {} displayed
Variante {} gardée, {} oubliée	Variant {} kept, {} discarded
{} — variante {}.conceptcad	{} — variant {}.conceptcad
Enregistrement annulé : les deux variantes restent ici	Save cancelled: both variants stay here
Variante {} non enregistrée : {}	Variant {} not saved: {}
Variante {} gardée ici, variante {} enregistrée dans « {} »	Variant {} kept here, variant {} saved in “{}”
affichée	displayed
de côté	aside
Montrer la variante {}	Show variant {}
La variante affichée reste dans ce document ; l'autre est enregistrée dans son propre fichier	The displayed variant stays in this document; the other is saved in its own file
Deux variantes	Two variants
Tu modifies la variante affichée ; l'autre reste de côté	You edit the displayed variant; the other stays aside
Garder A	Keep A
Garder B	Keep B
Ta demande	Your request
Je regarde la pièce	I am looking at the part
Aucun placement possible	No placement possible
Les placements sont dessinés sur la pièce · {} ou un clic pour en choisir un · Échap pour fermer	Placements are drawn on the part · {} or a click to pick one · Esc to close
Échap pour fermer	Esc to close
Ne plus le proposer pour cette fonction (Échap)	Stop suggesting it for this feature (Esc)
Ensuite	Next
Non merci	No thanks
Survole une proposition pour la voir sur la pièce · {} ou un clic pour la faire	Hover a suggestion to see it on the part · {} or a click to apply it
Fais une fonction : je te proposerai la suite ici	Make a feature: I will suggest what comes next here
Proposer la suite	Suggest what comes next
Après chaque fonction, ce que tu ferais probablement ensuite, en bas de la vue	After each feature, what you would probably do next, at the bottom of the view
Écrire une demande	Write a request
4 trous M6 à 10 du bord », « congés R2 dans les coins »	4 M6 holes 10 from the edge”, “R2 fillets in the corners
Essayer une variante	Try a variant
Déjà en cours : garde A ou B dans la carte à droite	Already in progress: keep A or B in the card on the right
Garde la pièce de côté (A) pour la comparer à ce que tu vas changer (B)	Keep the part aside (A) to compare it with what you are about to change (B)
La suite probable	The likely next step
Variantes	Variants
Demande écrite	Written request
Écris ce que tu veux : 4 trous M6 à 10 du bord, congés R2	Write what you want: 4 M6 holes 10 from the edge, R2 fillets
La pièce qui propose : la suite probable après chaque fonction, une demande écrite, une variante à comparer	The suggesting part: the likely next step after each feature, a written request, a variant to compare
La pièce qui propose	The suggesting part
Révolution 360° : le profil de l'esquisse pivote autour d'un axe (ligne de construction de l'esquisse ou axe système X/Y/Z)	360° revolve: the sketch profile rotates around an axis (sketch construction line or X/Y/Z system axis)
Balayage : le profil fermé d'une esquisse suit le chemin (lignes, arcs et splines bout à bout) d'une autre esquisse — tube, main courante, rainure	Sweep: the closed profile of a sketch follows the path (lines, arcs and splines end to end) of another sketch — tube, handrail, groove
Lissage : une forme tendue entre plusieurs contours fermés (les sections) dessinés sur des plans différents — capot, coque, trémie carré → rond	Loft: a shape stretched between several closed contours (the sections) drawn on different planes — hood, shell, hopper square → round
Perçage : trous sur les CENTRES DE PERÇAGE (⊕) de l'esquisse sélectionnée — simple, lamage, fraisure, taraudé ISO, borgne ou débouchant. Reconnu par l'opération FAO Perçage	Hole: holes on the DRILLING CENTERS (⊕) of the selected sketch — simple, counterbore, countersink, ISO tapped, blind or through. Recognized by the CAM Drilling operation
Rainure de clavette automatique : cliquez un arbre ou un alésage, le Ø donne les cotes ISO 773, et la clavette se pose comme un corps séparé. Le tout suit le Ø si la pièce change	Automatic keyway: click a shaft or a bore, the Ø gives the ISO 773 dimensions, and the key is placed as a separate body. Everything follows the Ø if the part changes
Gorge de joint torique automatique : cliquez un arbre, un alésage ou une face plane ronde ; le Ø donne la gorge ISO 3601-2 et le joint ISO 3601-1 (AS568), posé comme un corps séparé. Le tout suit le Ø	Automatic O-ring groove: click a shaft, a bore or a round flat face; the Ø gives the ISO 3601-2 groove and the ISO 3601-1 seal (AS568), placed as a separate body. Everything follows the Ø
Perçage normal	Normal hole
Perçage normal à une face : cliquez une face (un congé…) ; chaque trou borgne dont le fond est dessous reçoit un trou perpendiculaire à la face, qui vise le centre de son fond. Tous les trous identiques sont trouvés d'office	Hole normal to a face: click a face (a fillet…); each blind hole whose bottom is below gets a hole perpendicular to the face, aimed at the center of its bottom. All identical holes are found automatically
Filetage d'un axe : cliquez la face cylindrique — métrique ISO, UNC/UNF, gaz G ; filet cosmétique ou modélisé	Thread on an axis: click the cylindrical face — ISO metric, UNC/UNF, G pipe; cosmetic or modeled thread
Maillage : une forme libre tendue sur une cage de points, que l'on déplace dans la vue — carrosserie, coque, poignée, galet	Mesh: a freeform shape stretched over a cage of points that you move in the view — body panel, shell, handle, roller
Régénération du modèle	Model regeneration
Régénérer] {}	Regenerate] {}
Régénérer tout le modèle : répare le document, réaligne les symétries/répétitions, jette les caches et rejoue jusqu'à stabilisation (projections, faces porteuses), puis contrôle esquisses, fonctions et corps. Raccourci : Ctrl+Maj+R	Regenerate the whole model: repairs the document, realigns mirrors/patterns, discards caches and replays until stable (projections, supporting faces), then checks sketches, features and bodies. Shortcut: Ctrl+Shift+R
Rafraîchissement dur : caches jetés ({} point(s) de contrôle), rejeu complet	Hard refresh: caches discarded ({} checkpoint(s)), full replay
Code {} — rafraîchissement dur terminé en {} ms	Code {} — hard refresh finished in {} ms
caches jetés : {} point(s) de contrôle du rejeu, empreinte, affichage	caches discarded: {} replay checkpoint(s), fingerprint, display
modèle : {} fonction(s), {} esquisse(s)	model: {} feature(s), {} sketch(es)
affichage : {} corps, ≈{} triangles (avant : ≈{})	display: {} bodies, ≈{} triangles (before: ≈{})
aucun corps affiché — le modèle est vide ou toutes les fonctions sont masquées	no body displayed — the model is empty or all features are hidden
phases : repGen {} ms · purge {} · hôtes/solveur {} · rejeu exact {} · tessellation/scène {} · repli maillage {} · projections {} · divers {} · affichage {}	phases: repGen {} ms · purge {} · hosts/solver {} · exact replay {} · tessellation/scene {} · mesh fallback {} · projections {} · misc {} · display {}
{} calculs en parallèle au plus sur {} processeurs{}	{} computations in parallel at most on {} processors{}
noyau : à la prochaine ouverture)	kernel: at next opening)
{} calculs en parallèle au plus sur {} processeurs	{} computations in parallel at most on {} processors
Nouveau modèle ? Le document courant non sauvé sera perdu	New model? The current unsaved document will be lost
Nouveau modèle. Créez une esquisse	New model. Create a sketch
Déplier l'arborescence	Expand the tree
Replier l'arborescence	Collapse the tree
Déplier les paramètres	Expand the parameters
Replier les paramètres	Collapse the parameters
Esquisse — contraintes	Sketch — constraints
Coïncidence (2 points · point + ligne / cercle)	Coincident (2 points · point + line / circle)
Horizontale ou verticale selon l'inclinaison	Horizontal or vertical depending on the slope
Égalité	Equal
Concentricité	Concentric
Symétrie (2 lignes + axe)	Symmetric (2 lines + axis)
Blocage	Lock
Construction ↔ profil	Construction ↔ profile
Menu : contraintes, congé, axe de rotation	Menu: constraints, fillet, rotation axis
Esquisse — tracé et cotes	Sketch — drawing and dimensions
Ligne · cercle · rectangle · oblong	Line · circle · rectangle · slot
Polygone régulier : nombre de côtés + Ø intérieur tangent aux côtés	Regular polygon: number of sides + inscribed Ø tangent to the sides
Projection · intersection (faces / corps ∩ plan)	Project · intersect (faces / bodies ∩ plane)
Ajuster · cote	Trim · dimension
Congé · décalage	Fillet · offset
Le 2e clic enchaîne la ligne suivante	The 2nd click chains the next line
Spline : clics = points de passage · double-clic / Entrée = fin · 1er point = fermée	Spline: clicks = fit points · double-click / Enter = finish · 1st point = closed
Maj+S	Shift+S
Spline par points de contrôle (pôles, polygone en pointillé)	Control point spline (poles, dotted polygon)
Clic droit sur un point de spline	Right-click on a spline point
Spline + courbe, clic droit	Spline + curve, right-click
Tangence · courbure continue (G2) · peigne de courbure	Tangent · continuous curvature (G2) · curvature comb
Ajuster (T) sur une spline	Trim (T) on a spline
Retire le tronçon cliqué ; les morceaux gardés sont exacts (points de contrôle)	Removes the clicked segment; the kept pieces are exact (control points)
Rectangle par le centre	Center rectangle
Ctrl/Cmd + clic	Ctrl/Cmd + click
Multi-sélection	Multi-select
Chiffres pendant une ligne	Digits while drawing a line
Longueur saisie (Tab = angle)	Typed length (Tab = angle)
Double-clic sur une cote	Double-click on a dimension
nom = valeur	name = value
Nommer une cote (ex. Longueur = 80)	Name a dimension (e.g. Length = 80)
Expression ƒx (cotes nommées, paramètres)	ƒx expression (named dimensions, parameters)
Cote grise (…)	Gray dimension (…)
Cote de référence : double-clic pour la rendre pilotante	Reference dimension: double-click to make it driving
Congé, plusieurs coins	Fillet, several corners
Une seule cote R pilote toute la passe	A single R dimension drives the whole pass
Annuler · rétablir	Undo · redo
Termine l'outil, retour à la sélection	Ends the tool, back to selection
3D — fonctions	3D — features
Congés	Fillets
Chanfreins	Chamfers
Vue isométrique complète	Full isometric view
Paramètres, cotes et valeurs nommées	Parameters, dimensions and named values
Champs des fonctions	Feature fields
Valeur, expression (L/10) ou « nom = valeur » : extrusion, perçage, congé, dépouille	Value, expression (L/10) or “name = value”: extrusion, hole, fillet, draft
3D — sélection et mesure	3D — selection and measurement
Face (ou arête présélectionnée en orange)	Face (or edge preselected in orange)
Mesure, partout (CAO, FAO, assemblage, fonction ouverte) sans rien sélectionner : 1re puis 2e face ou arête (entraxe, distance ⟂, angle)	Measure, everywhere (CAD, CAM, assembly, open feature) with nothing selected: 1st then 2nd face or edge (center distance, ⟂ distance, angle)
Shift + clic	Shift + click
Tourner	Rotate
Ctrl + clic droit	Ctrl + right-click
Recentrer	Recenter
Assembler : glisser gauche	Assemble: left drag
Attraper une pièce et la déplacer selon ses degrés de liberté (la vue tourne à la molette enfoncée)	Grab a part and move it along its degrees of freedom (the view rotates with the wheel pressed)
Alt + double-clic	Alt + double-click
Menu pièce	Part menu
Suppr	Del
Supprime la ou les faces sélectionnées : les voisines se rejoignent (congé → arête vive, trou rebouché)	Deletes the selected face(s): neighbors join up (fillet → sharp edge, hole filled)
Effacer la sélection	Clear the selection
Couleurs d'esquisse	Sketch colors
Entité libre (sous-contrainte)	Free entity (under-constrained)
Blanc	White
Entité entièrement déterminée	Fully defined entity
Vert	Green
Cote pilotante	Driving dimension
Gris (entre parenthèses)	Gray (in parentheses)
Cote de référence (mesure seulement)	Reference dimension (measure only)
Sélection · axe de rotation	Selection · rotation axis
Aide — raccourcis et astuces	Help — shortcuts and tips
F1 (hors esquisse) ou « ? » rouvrent cette aide · Échap ou clic hors de la fenêtre pour fermer	F1 (outside a sketch) or “?” reopen this help · Esc or click outside the window to close
Aide	Help
Raccourcis clavier et informations utiles (F1 hors esquisse, ou « ? »)	Keyboard shortcuts and useful information (F1 outside a sketch, or “?”)
Version (= tag Git)	Version (= Git tag)
Création solide	Solid creation
Créer du volume : extrusion, révolution, balayage, perçage, nouveau corps	Create volume: extrusion, revolve, sweep, hole, new body
Extrusion (E)	Extrude (E)
Révolution (R)	Revolve (R)
Balayage (profil le long d'un chemin)	Sweep (profile along a path)
Lissage (forme tendue entre plusieurs sections)	Loft (shape stretched between several sections)
Maillage (forme libre tendue sur une cage de points)	Mesh (freeform shape stretched over a cage of points)
Perçage (H)	Hole (H)
Perçage normal à une face (vise le fond des trous borgnes)	Hole normal to a face (aims at the bottom of blind holes)
Rainure de clavette automatique (arbre ou alésage)	Automatic keyway (shaft or bore)
Gorge de joint torique automatique (arbre, alésage ou face plane)	Automatic O-ring groove (shaft, bore or flat face)
Nouveau corps vide	New empty body
Copier un corps à l'instant du marqueur (étape « Copie » de la timeline)	Copy a body at the marker time (“Copy” step of the timeline)
Modifier le solide	Modify the solid
Fonctions qui modifient le solide existant	Features that modify the existing solid
Congé — rayon par arête	Fillet — radius per edge
Chanfrein — distance par arête	Chamfer — distance per edge
Tôlerie — forme 3D en tôle pliée, et son déplié	Sheet metal — 3D bent-sheet shape, and its flat pattern
Filetage d'un axe (vis, tige filetée)	Thread on an axis (screw, threaded rod)
Scinder (faces ou corps) par un plan	Split (faces or bodies) by a plane
Ensembles	Sets
Répétition (linéaire, circulaire, symétrie) (M)	Pattern (linear, circular, mirror) (M)
Combiner des corps (union, soustraction, intersection)	Combine bodies (union, subtract, intersect)
Déplacer un corps (translation, rotation, point à point)	Move a body (translation, rotation, point to point)
Échelle / homothétie d'un corps (centre : origine, point, centre du corps)	Scale a body (center: origin, point, body center)
Symétrie d'un corps entier : copie en miroir réunie au corps	Mirror a whole body: mirrored copy joined to the body
Paramètres (cotes et valeurs nommées)	Parameters (dimensions and named values)
Fichier	File
Importer une pièce, ou l'exporter dans un format	Import a part, or export it in a format
Importer une pièce (STEP / STL)	Import a part (STEP / STL)
Dériver d'un autre fichier (paramètres, corps)	Derive from another file (parameters, bodies)
Exporter	Export
STEP — géométrie exacte	STEP — exact geometry
STL — maillage	STL — mesh
OBJ — maillage	OBJ — mesh
FreeCAD — fichier natif (aimants avec lignes de champ)	FreeCAD — native file (magnets with field lines)
Assemblage complet → dossier (pièces liées, sources des dérivées et programmes CN)	Full assembly → folder (linked parts, derived part sources and CNC programs)
Projet	Project
Nouveau modèle, sauvegarde, ouverture	New model, save, open
Nouveau modèle	New model
Sauvegarder	Save
Sauvegarder sous	Save as
Un seul cœur (demandé par l'adresse)	Single core (requested by the address)
Un seul cœur : multicœur à la prochaine ouverture	Single core: multicore at next opening
Un seul cœur : ce serveur ne permet pas le multicœur	Single core: this server does not allow multicore
Un seul cœur : PC trop juste pour le multicœur	Single core: PC too limited for multicore
Un seul cœur : processeurs laissés libres au système	Single core: processors left free for the system
traducteur v3 introuvable	translator v3 not found
table v3 introuvable	table v3 not found
ConceptCAD ne peut pas démarrer par double-clic	ConceptCAD cannot start by double-click
Le navigateur interdit à ce fichier de charger le noyau de calcul 3D. Vos pièces ne risquent rien. Trois façons d'ouvrir ConceptCAD	The browser forbids this file from loading the 3D computation kernel. Your parts are safe. Three ways to open ConceptCAD
Sans Internet	Without Internet
par double-clic	by double-click
Le télécharger	Download it
Depuis ce dossier	From this folder
puis ouvrez	then open
En ligne	Online
OCCT : noyau indisponible en double-clic. Ouvrez ConceptCAD-autonome.html, ou lancez Server.bat puis http://localhost:3000	OCCT: kernel unavailable by double-click. Open ConceptCAD-autonome.html, or run Server.bat then http://localhost:3000
délai dépassé {}	timed out {}
chargement JS noyau (0,1 Mo)	loading kernel JS (0.1 MB)
chargement JS	loading JS
factory absente (import vide ?)	factory missing (empty import?)
chargement du traducteur	loading the translator
JS noyau OK, compilation wasm (~43 Mo, ~10-60 s) — interface momentanément figée	Kernel JS OK, compiling wasm (~43 MB, ~10-60 s) — interface temporarily frozen
compilation wasm	compiling wasm
Un seul cœur : noyau multicœur non chargé	Single core: multicore kernel not loaded
OCCT : prêt en {} s — vérification	OCCT: ready in {} s — checking
OCCT : échec démarrage ({}) — repli maillage. Vérifiez {} (43 Mo attendus)	OCCT: startup failed ({}) — mesh fallback. Check {} (43 MB expected)
Projet ConceptCAD	ConceptCAD project
Pas encore de fichier sur le disque	No file on disk yet
modifications non enregistrées	unsaved changes
enregistré	saved
Enregistrer les modifications de « {} »	Save changes to “{}”
Ne pas enregistrer	Don't save
{}Elle reste ouverte : rien n'est perdu	{}It stays open: nothing is lost
La pièce n'a pas été enregistrée	The part was not saved
{} : aucune réponse après {} s	{}: no response after {} s
en {} s{})	in {} s{})
le plus long : {}, {} s	longest: {}, {} s
Non joints (mémoire du navigateur occupée, ils se recalculent) : {}	Not joined (browser memory busy, they will be recomputed): {}
préparation du fichier	preparing the file
fichier compressé : ce navigateur ne sait pas le décompresser	compressed file: this browser cannot decompress it
Autorisation d'écrire dans « {} » : répondez à la question du navigateur (en haut de la fenêtre)	Permission to write to “{}”: answer the browser prompt (at the top of the window)
le fichier	the file
autorisation du navigateur	browser permission
contenu vide	empty content
contenu illisible ({})	unreadable content ({})
contenu illisible	unreadable content
copie de secours sur le disque	backup copy on disk
dossier de projets	projects folder
copie de secours	backup copy
ouverture du fichier en écriture	opening the file for writing
écriture du fichier	writing the file
fin de l'écriture	end of writing
enregistrement annulé : {} — le fichier sur le disque n'a pas été touché	save cancelled: {} — the file on disk was not touched
lecture de la version précédente	reading the previous version
lecture du fichier	reading the file
envoi à NumPLans	sending to NumPLans
écriture sur le disque	writing to disk
{} octets au lieu de {}	{} bytes instead of {}
contenu relu différent	re-read content differs
version précédente remise	previous version restored
Copie de secours illisible : {}	Backup copy unreadable: {}
Copie de secours ouverte ({}) — Ctrl+S pour la remettre dans {}	Backup copy opened ({}) — Ctrl+S to put it back in {}
Aucune copie de secours pour ce fichier	No backup copy for this file
Un enregistrement est encore en cours : celui-ci suit dès qu'il se termine	A save is still in progress: this one follows as soon as it ends
Enregistrement de {}	Saving {}
le navigateur n'a pas donné l'autorisation d'écrire dans ce fichier	the browser did not grant permission to write to this file
version précédente : {}	previous version: {}
Enregistré dans {}.{}	Saved to {}.{}
Enregistrement dans {} impossible{} ({}) — choisissez où enregistrer	Saving to {} not possible{} ({}) — choose where to save
à l'étape « {} »	at step “{}”
Choisissez où enregistrer « {} »	Choose where to save “{}”
Le navigateur n'a pas laissé écrire dans « {} ». Choisissez où enregistrer la pièce{}	The browser did not allow writing to “{}”. Choose where to save the part{}
même dossier, même nom : acceptez de remplacer le fichier)	same folder, same name: accept replacing the file)
Choisir où enregistrer	Choose where to save
Enregistrement annulé : la pièce n'a pas été enregistrée	Save cancelled: the part was not saved
Enregistré sous {}.{}	Saved as {}.{}
Enregistrer sous : {}	Save as: {}
Enregistrement impossible : {}	Save not possible: {}
{} » enregistré dans les téléchargements	{}” saved to downloads
{} — le modèle ouvert n'a pas été remplacé	{} — the open model was not replaced
permission refusée	permission denied
compression illisible	unreadable compression
Ouverture impossible : {}	Open failed: {}
vide (0 octet)	empty (0 bytes)
abîmé ({}, {} octets)	damaged ({}, {} bytes)
{} Aucune copie de secours lisible pour ce fichier. Le modèle ouvert n'a pas été remplacé	{} No readable backup copy for this file. The open model was not replaced
{} Ouvrir la copie de secours ({}) ? Ctrl+S la remettra dans le fichier	{} Open the backup copy ({})? Ctrl+S will put it back in the file
Ouvrir la copie	Open the copy
Copie de secours ouverte — « {} » était {} ; Ctrl+S pour la remettre dans le fichier	Backup copy opened — “{}” was {}; Ctrl+S to put it back in the file
abîmé	damaged
Aucun fichier récent	No recent file
Le dossier de projets demande Chrome ou Edge (API d'accès aux fichiers)	The projects folder requires Chrome or Edge (file access API)
Dossier de projets	Projects folder
Changer de dossier	Change folder
Choisir un dossier	Choose a folder
Enregistrer ici	Save here
Enregistrer la pièce courante dans ce dossier	Save the current part in this folder
Nom du fichier	File name
Choisissez le dossier où vous rangez vos pièces : la liste de ses projets apparaîtra ici (double-clic pour ouvrir)	Choose the folder where you keep your parts: the list of its projects will appear here (double-click to open)
Permission nécessaire : cliquez « Changer de dossier… » ou rouvrez ce panneau	Permission needed: click “Change folder…” or reopen this panel
Aucun projet (.conceptcad ou .miniFusion) dans ce dossier	No project (.conceptcad or .miniFusion) in this folder
Double-clic : ouvrir	Double-click: open
Ouvrir récent	Open recent
Fichiers ouverts ou enregistrés récemment	Recently opened or saved files
Explorer le dossier où vous rangez vos pièces	Browse the folder where you keep your parts
Copie de secours	Backup copy
Version précédente du fichier, gardée à chaque enregistrement (.bak à côté du fichier dans le dossier de projets, et dans le navigateur)	Previous version of the file, kept at each save (.bak next to the file in the projects folder, and in the browser)
Vos clics	Your clicks
Revient en arrière : la dernière action est défaite, comme si elle n'avait pas eu lieu	Goes back: the last action is undone, as if it had never happened
Dernière action	Last action
Annulée	Undone
Refait l'action que vous venez d'annuler	Redoes the action you just undid
Refaite	Redone
Nouveau projet	New project
Ouvre une page blanche pour commencer une nouvelle pièce	Opens a blank page to start a new part
Projet en cours	Current project
Projet vide	Empty project
Reprend une pièce enregistrée sur votre ordinateur	Reopens a part saved on your computer
Votre fichier	Your file
Dans l'application	In the app
Montre les derniers fichiers utilisés, pour les rouvrir en un clic	Shows the last files used, to reopen them in one click
Crochet	Hook
Vous cliquez	You click
Derniers fichiers	Last files
Garde votre travail dans son fichier, pour le retrouver plus tard	Keeps your work in its file, to find it later
Votre travail	Your work
Dans le fichier	In the file
Enregistrer sous	Save as
Crée une copie sous un autre nom ou à un autre endroit. L'original ne bouge pas	Creates a copy under another name or in another place. The original does not change
Ctrl+Maj+S	Ctrl+Shift+S
Un fichier	One file
Une copie en plus	An extra copy
Choisit le dossier où sont rangées vos pièces et les affiche toutes au même endroit	Chooses the folder where your parts are stored and shows them all in one place
Votre dossier	Your folder
Tous vos projets	All your projects
Espace CAO	CAD workspace
Pour dessiner et modéliser la pièce en 3D	To draw and model the part in 3D
Un dessin	A drawing
Une pièce 3D	A 3D part
Espace FAO	CAM workspace
Pour préparer l'usinage : la machine reçoit le chemin que doit suivre l'outil	To prepare machining: the machine receives the path the tool must follow
Le chemin de l'outil	The tool path
Espace PLAN	DRAWING workspace
Pour faire le plan à imprimer : vues de la pièce, cotes et cartouche	To make the drawing to print: part views, dimensions and title block
La pièce 3D	The 3D part
Le plan coté	The dimensioned drawing
Crée une belle image réaliste de la pièce : matière, lumière et décor	Creates a nice realistic image of the part: material, light and scenery
Le modèle	The model
L'image réaliste	The realistic image
Commence un dessin à plat sur un plan ou une face. C'est le point de départ de presque toute pièce	Starts a flat drawing on a plane or a face. This is the starting point of almost every part
Choisissez un plan ou une face	Choose a plane or a face
Dessinez : lignes, cercles	Draw: lines, circles
Validez pour revenir en 3D	Confirm to go back to 3D
Esquisse/Esquisse 3D	Sketch/3D Sketch
Dessine dans l'espace avec les outils de l'esquisse : lignes, arcs, splines, contraintes et cotes. Sert de chemin à un balayage	Draws in space with the sketch tools: lines, arcs, splines, constraints and dimensions. Serves as a sweep path
Choisissez un outil et un plan, ou une face	Choose a tool and a plane, or a face
Terminez, puis « Balayage »	Finish, then “Sweep”
Profilés et bâtis/Esquisse 3D	Profiles and frames/3D Sketch
Trace des lignes dans l'espace, sans plan de départ. Chaque ligne peut devenir un profilé de bâti	Draws lines in space, with no starting plane. Each line can become a frame profile
Cliquez l'origine, puis le point suivant	Click the origin, then the next point
Terminez, puis « Bâti en profilés »	Finish, then “Profile frame”
Créer/Extrusion	Create/Extrusion
Donne de l'épaisseur à un dessin fermé : il monte (ou creuse) tout droit, comme une pâte qui sort d'un moule	Gives thickness to a closed drawing: it rises (or cuts) straight, like dough coming out of a mold
Sélectionnez une esquisse fermée	Select a closed sketch
Réglez la hauteur	Set the height
Créer/Révolution	Create/Revolve
Fait tourner un profil autour d'un axe pour créer une forme ronde, comme un vase sur un tour de potier	Rotates a profile around an axis to create a round shape, like a vase on a potter's wheel
Sélectionnez le profil	Select the profile
Choisissez l'axe de rotation	Choose the rotation axis
Créer/Balayage	Create/Sweep
Fait glisser un profil fermé le long d'un chemin : tube, main courante, rainure	Slides a closed profile along a path: tube, handrail, groove
Choisissez le profil fermé	Choose the closed profile
Choisissez le chemin (une autre esquisse)	Choose the path (another sketch)
Créer/Maillage	Create/Mesh
Forme libre : une peau lisse tendue sur une cage de points, comme les formes de Fusion 360 — carrosserie, coque, galet	Freeform: a smooth skin stretched over a cage of points, like Fusion 360 forms — body panel, shell, roller
Réglez la boîte de départ, puis Créer	Set the starting box, then Create
Faites glisser les points de la cage	Drag the cage points
Maj + clic : un pli vif entre deux points	Shift + click: a sharp crease between two points
Créer/Lissage	Create/Loft
Tend une forme entre plusieurs contours fermés posés sur des plans différents : capot, coque, trémie	Stretches a shape between several closed contours placed on different planes: hood, shell, hopper
Dessinez une section par plan	Draw one section per plane
Choisissez les sections dans l'ordre	Choose the sections in order
Ajoutez des courbes guides pour piloter le galbe (facultatif)	Add guide curves to drive the curvature (optional)
Lisse ou droit, puis Créer	Smooth or straight, then Create
Créer/Perçage	Create/Hole
Fait des trous propres sur les centres de perçage de l'esquisse : simple, lamé, fraisé ou taraudé	Makes clean holes on the sketch drilling centers: simple, counterbored, countersunk or tapped
Placez des centres dans une esquisse et sélectionnez-la, ou cliquez un cylindre de la pièce	Place centers in a sketch and select it, or click a cylinder of the part
Cliquez Perçage	Click Hole
Choisissez le type de trou ; sur un cylindre, réglez sa direction et sa cote	Choose the hole type; on a cylinder, set its direction and dimension
Créer/Normal	Create/Normal
Perce à angle droit d'une face (un congé…) vers le fond de chaque trou borgne qui est dessous. Tous les trous identiques sont trouvés d'un coup	Drills at a right angle to a face (a fillet…) toward the bottom of each blind hole below it. All identical holes are found at once
Cliquez Normal	Click Normal
Cliquez la face : les trous borgnes dessous sont trouvés	Click the face: the blind holes below are found
Décochez ceux à ne pas percer, réglez le Ø, puis OK	Uncheck those not to drill, set the Ø, then OK
Créer/Clavette	Create/Key
Creuse la rainure d'une clavette dans un arbre ou un alésage, aux cotes ISO 773 de son diamètre, et y pose la clavette comme un corps séparé. Si le diamètre change, tout suit	Cuts the keyway of a key in a shaft or a bore, to the ISO 773 dimensions of its diameter, and places the key as a separate body. If the diameter changes, everything follows
Cliquez Clavette	Click Key
Cliquez le cylindre : face extérieure pour un arbre, intérieure pour un alésage	Click the cylinder: outer face for a shaft, inner for a bore
Réglez la forme, la longueur et la position, puis OK	Set the shape, length and position, then OK
Créer/Joint	Create/Seal
Gorge de joint torique	O-ring groove
Creuse la gorge d'un joint torique dans un arbre, un alésage ou une face plane ronde, aux cotes ISO 3601-2, et y pose le joint ISO 3601-1 (AS568) qui convient, comme un corps séparé. Si le diamètre change, tout suit	Cuts the O-ring groove in a shaft, a bore or a round flat face, to ISO 3601-2 dimensions, and places the matching ISO 3601-1 (AS568) seal as a separate body. If the diameter changes, everything follows
Cliquez Joint	Click Seal
Cliquez l'arbre, l'alésage ou la face plane	Click the shaft, the bore or the flat face
Réglez la section, le joint et la position, puis OK	Set the cross-section, the seal and the position, then OK
Créer/Corps	Create/Body
Corps vide	Empty body
Démarre une nouvelle pièce séparée, VIDE, dans le même fichier : rien n'est copié. Ce que vous créez ensuite ira dedans	Starts a new, separate, EMPTY part in the same file: nothing is copied. What you create next goes inside
Cliquez Corps : un corps vide apparaît dans l'arbre, il devient le corps actif	Click Body: an empty body appears in the tree and becomes the active body
Dessinez et extrudez : la matière naît dans ce corps	Draw and extrude: the material is born in this body
Créer/Copier	Create/Copy
Reproduit la pièce telle qu'elle est à l'endroit du marqueur de la timeline : en place, ou en miroir d'un ou de deux plans. Les copies sont des corps neufs, ou — « Unir au corps » — sont réunies à la pièce pour n'en faire qu'une	Reproduces the part as it is at the timeline marker: in place, or mirrored in one or two planes. The copies are new bodies, or — “Join to body” — are merged into the part to make just one
Sélectionnez le corps (ou il prend le corps actif)	Select the body (or it takes the active body)
Placez le marqueur de la timeline au bon moment	Place the timeline marker at the right moment
Cliquez Copier, puis choisissez dans le panneau : en place, symétrie 1 ou 2 plans, unir ou non	Click Copy, then choose in the panel: in place, 1 or 2 plane mirror, join or not
Une pièce	One part
Copiée en miroir	Mirrored copy
Ajoute un plan « invisible » pour dessiner là où il n'y a pas de face : décalé, en biais, par 3 points	Adds an “invisible” plane to draw where there is no face: offset, angled, by 3 points
Axe de construction	Construction axis
Ajoute une droite de repère : pour tourner ou répéter autour d'elle	Adds a reference line: to rotate or pattern around it
Ajoute un point de repère : un sommet, un centre, ou des coordonnées précises	Adds a reference point: a vertex, a center, or precise coordinates
Construire/Repère	Construct/Coordinate system
Repère de construction	Construction coordinate system
Pose une origine et trois directions (X, Y, Z) à l'endroit que vous voulez sur la pièce	Places an origin and three directions (X, Y, Z) wherever you want on the part
Modifier/Congé	Modify/Fillet
Arrondit une arête vive de la pièce	Rounds a sharp edge of the part
Cliquez l'arête	Click the edge
Réglez le rayon	Set the radius
Casse une arête vive par une coupe en biais	Breaks a sharp edge with an angled cut
Réglez la taille	Set the size
Pousse ou tire une face de la pièce : la pièce s'allonge ou se raccourcit	Pushes or pulls a face of the part: the part gets longer or shorter
Cliquez la face	Click the face
Donnez la distance (négative : elle rentre)	Enter the distance (negative: it goes in)
Modifier/Dépouille	Modify/Draft
Dépouille	Draft
Incline les faces de la pièce pour qu'elle sorte facilement d'un moule	Tilts the faces of the part so it comes out of a mold easily
Choisissez les faces	Choose the faces
Réglez l'angle	Set the angle
Évide la pièce pour n'en garder qu'une paroi d'épaisseur régulière, comme une boîte	Hollows out the part to keep only a wall of even thickness, like a box
Cliquez la face à ouvrir	Click the face to open
Réglez l'épaisseur	Set the thickness
Modifier/Tôlerie	Modify/Sheet metal
Transforme la forme 3D en tôle pliée, et donne son déplié : dimensions, lignes de pli, fichier DXF	Turns the 3D shape into bent sheet metal, and gives its flat pattern: dimensions, bend lines, DXF file
Cliquez la face qui reste à plat	Click the face that stays flat
Cliquez les faces à laisser ouvertes	Click the faces to leave open
Réglez l'épaisseur et le rayon	Set the thickness and the radius
La forme	The shape
Le déplié	The flat pattern
Ajoute un filet de vis sur un axe rond : métrique, UNC/UNF ou gaz	Adds a screw thread on a round axis: metric, UNC/UNF or G pipe
Cliquez la face cylindrique	Click the cylindrical face
Choisissez le filet	Choose the thread
Coupe avec un plan : soit les faces seules, soit la pièce en deux morceaux	Cuts with a plane: either the faces only, or the part into two pieces
Choisissez un plan	Choose a plane
Choisissez ce qu'il faut couper	Choose what to cut
Ensembles/Répétition	Sets/Pattern
Copie une fonction ou une pièce plusieurs fois : en ligne, en grille, en cercle, ou en miroir	Copies a feature or a part several times: in a line, in a grid, in a circle, or mirrored
Choisissez ce qu'il faut répéter	Choose what to repeat
Réglez le nombre et l'écart	Set the count and the spacing
Réunit deux pièces en une, retire l'une de l'autre, ou garde seulement leur partie commune	Joins two parts into one, removes one from the other, or keeps only their common part
Choisissez la pièce à garder	Choose the part to keep
Choisissez l'outil	Choose the tool
Union, soustraction ou intersection	Union, subtract or intersect
Deux pièces	Two parts
Une seule (union)	Just one (union)
Ensembles/Déplacer	Sets/Move
Change la place de la pièce : translation, rotation ou point à point. Pratique pour poser un STEP importé	Changes the position of the part: translation, rotation or point to point. Handy for placing an imported STEP
Ensembles/Symétrie	Sets/Mirror
Complète la pièce par son reflet dans un plan : la moitié devient la pièce entière, en un seul corps, avec tout ce qu'elle contient déjà	Completes the part with its reflection in a plane: the half becomes the whole part, in a single body, with everything it already contains
Partez de la moitié ou du quart	Start from the half or the quarter
Choisissez le plan	Choose the plane
une seule pièce	a single part
La moitié	The half
Pièce entière	Whole part
Ensembles/Échelle	Sets/Scale
Agrandit ou réduit la pièce, de façon égale ou différente selon X, Y et Z	Enlarges or shrinks the part, equally or differently along X, Y and Z
Choisissez le facteur	Choose the factor
Choisissez le centre	Choose the center
Ensembles/Paramètres	Sets/Parameters
Donne un nom à une dimension. Changez sa valeur à un seul endroit : toute la pièce suit	Gives a name to a dimension. Change its value in one place only: the whole part follows
Clic : liste courte	Click: short list
Clic droit : liste complète	Right-click: full list
Ajoute une pièce venant d'un autre logiciel, au format STEP ou STL	Adds a part coming from other software, in STEP or STL format
Choisissez le fichier	Choose the file
Le fichier	The file
Fichier/Dériver	File/Derive
Reprend les paramètres et les corps d'un autre fichier. S'il change, ceux-ci suivent, et vous pouvez toujours les modifier ici	Takes the parameters and bodies of another file. If it changes, they follow, and you can still modify them here
Choisissez le fichier source	Choose the source file
Cochez ce qu'il faut reprendre	Check what to take
Autre fichier	Other file
Lié dans ce fichier	Linked in this file
Exporter en {}	Export to {}
Crée un fichier STEP précis, que les autres logiciels de CAO savent ouvrir	Creates an accurate STEP file that other CAD software can open
Crée un fichier STL fait de petits triangles, pour l'impression 3D par exemple	Creates an STL file made of small triangles, for 3D printing for example
Crée un fichier OBJ fait de petits triangles, pour la 3D et l'animation	Creates an OBJ file made of small triangles, for 3D and animation
Exporter en FreeCAD	Export to FreeCAD
Crée un fichier FreeCAD précis, corps et couleurs compris. Les aimants y gardent leurs caractéristiques et leurs lignes de champ	Creates an accurate FreeCAD file, bodies and colors included. Magnets keep their characteristics and field lines
Dossier	Folder
Assemblage complet vers un dossier	Full assembly to a folder
Copie l'assemblage, toutes ses pièces liées et leurs programmes CN dans le dossier de votre choix. Les copies s'ouvrent entre elles	Copies the assembly, all its linked parts and their CNC programs to the folder of your choice. The copies open each other
Choisissez le dossier	Choose the folder
PIÈCE	PART
Assemblage et pièces	Assembly and parts
Le dossier	The folder
Assembler / Modéliser	Assemble / Model
Passe de la pièce à l'assemblage : on place les pièces les unes par rapport aux autres. Un nouveau clic revient à la pièce	Switches from the part to the assembly: place the parts relative to each other. Click again to return to the part
Pièces séparées	Separate parts
Pièces assemblées	Assembled parts
Pièce {}	Part {}
Ajoute une nouvelle pièce vide dans l'assemblage, et vous y entrez aussitôt pour la dessiner	Adds a new empty part to the assembly, and you enter it right away to draw it
Ajoute un exemplaire de plus de la même pièce. Modifiez-en un : tous changent	Adds one more instance of the same part. Edit one: all change
Sélectionnez le composant	Select the component
Composants/Répétition	Components/Pattern
Répéter une occurrence	Pattern an instance
Multiplie une pièce de l'assemblage : en ligne, en grille, en cercle ou en miroir	Multiplies a part of the assembly: in a line, a grid, a circle or a mirror
Sélectionnez l'occurrence	Select the instance
Mesurer	Measure
Mesure entre deux pièces : distance, entraxe ou angle	Measures between two parts: distance, center distance or angle
Cliquez une face de l'autre pièce	Click a face of the other part
Échap pour finir	Esc to finish
19,0 mm	19.0 mm
Créer les relations	Create joints
Pose une pièce sur une autre : face contre face, cylindre dans un trou, tangente, angle — aussi sur les plans des repères	Places one part on another: face against face, cylinder in a hole, tangent, angle — also on the coordinate system planes
Cliquez une face de la pièce à déplacer	Click a face of the part to move
Cliquez la face où la poser	Click the face to place it on
Réglez le décalage, Inverser, puis OK	Set the offset, Flip, then OK
Deux faces	Two faces
Posées l'une contre l'autre	Placed against each other
Inspecter	Inspect
Trouve les pièces qui se touchent ou se chevauchent, et donne les masses et le centre de gravité	Finds parts that touch or overlap, and gives the masses and the center of gravity
L'assemblage	The assembly
Chevauchement	Overlap
Composants/Depuis corps	Components/From bodies
Composants depuis corps	Components from bodies
Transforme les corps d'une même pièce en composants, sans rien redessiner	Turns the bodies of a single part into components, without redrawing anything
Sélectionnez un corps, ou aucun pour tous	Select a body, or none for all
Corps d'une pièce	Bodies of a part
Composants/Normalisés	Components/Standard parts
Pièces normalisées	Standard parts
Insère des pièces toutes prêtes : vis, bouchons, goupilles, clavettes, engrenages. Une paire d'engrenages se pose calée, au bon entraxe	Inserts ready-made parts: screws, plugs, pins, keys, gears. A pair of gears is placed meshed, at the right center distance
Choisissez la famille	Choose the family
Choisissez la taille	Choose the size
Vis CHC M6	M6 socket head screw
Goupille	Pin
Le catalogue	The catalog
Votre pièce	Your part
Profilés et bâtis/Profilés	Profiles and frames/Profiles
Profilés aluminium	Aluminum profiles
Insère un profilé Rexroth (rainures 6, 8 ou 10) coupé à la longueur voulue, avec sa référence de commande et sa masse	Inserts a Rexroth profile (slots 6, 8 or 10) cut to the desired length, with its order reference and mass
Choisissez la rainure et le profilé	Choose the slot and the profile
Tapez la longueur	Enter the length
Votre profilé	Your profile
Profilés et bâtis/Bâti	Profiles and frames/Frame
Vos lignes d'esquisse deviennent un bâti : profilés coupés à longueur, équerres aux angles, pieds, caches et liste de coupe. Ou donnez seulement les dimensions du cadre	Your sketch lines become a frame: profiles cut to length, brackets at the corners, feet, caps and cut list. Or just give the dimensions of the frame
Cadre par dimensions, ou vos lignes	Frame by dimensions, or your lines
Choisissez profilé et équerres	Choose the profile and brackets
Vos lignes	Your lines
Votre bâti	Your frame
Profilés et bâtis/Plateau	Profiles and frames/Tabletop
Plateau du bâti	Frame tabletop
Pose un plateau sur tout le dessus du bâti, en suivant son contour. Si le bâti change, le plateau suit	Places a tabletop over the whole top of the frame, following its outline. If the frame changes, the tabletop follows
Au ras du bâti, ou avec un débord	Flush with the frame, or with an overhang
Avec plateau	With tabletop
Profilés et bâtis/Portes	Profiles and frames/Doors
Portes et vitres du bâti	Frame doors and panels
Place une porte dans une ouverture du bâti, avec ses charnières, sa fermeture et sa poignée. Une ou deux portes, égales ou non, avec ou sans vitre ; ou une vitre seule	Places a door in an opening of the frame, with its hinges, latch and handle. One or two doors, equal or not, with or without a panel; or a panel alone
Choisissez une porte, deux portes ou une vitre	Choose one door, two doors or a panel
Cliquez dans une ouverture du bâti	Click in an opening of the frame
Cliquez-la de nouveau pour la changer	Click it again to change it
L'ouverture	The opening
Les portes	The doors
Insère un aimant réel du catalogue, avec ses caractéristiques. Un clic droit sur l'aimant affiche ou masque ses lignes de champ, calculées pour l'aimant seul dans l'air	Inserts a real magnet from the catalog, with its characteristics. Right-click the magnet to show or hide its field lines, computed for the magnet alone in air
Choisissez la forme et l'article	Choose the shape and the item
Clic droit : lignes de champ	Right-click: field lines
Pavé 20 × 10 × 5	Block 20 × 10 × 5
Anneau Ø10/4	Ring Ø10/4
Votre aimant	Your magnet
Composants/Insérer	Components/Insert
Insérer un fichier	Insert a file
Ajoute une pièce d'un autre fichier à l'assemblage : liée (elle suit le fichier) ou copiée	Adds a part from another file to the assembly: linked (it follows the file) or copied
Lié ou copié	Linked or copied
Dans l'assemblage	In the assembly
Décrit comment la pièce est tenue dans la machine et où se trouve le point zéro de l'usinage	Describes how the part is held in the machine and where the machining zero point is
La matière	The material
Tenue, avec son zéro	Held, with its zero
Fraisage	Milling
Le ruban montre les icônes de la fraiseuse : posages, opérations de fraisage, limites. Choisir un posage de fraisage y revient tout seul	The ribbon shows the milling machine icons: setups, milling operations, limits. Choosing a milling setup returns here by itself
Les fraises	The end mills
En fraisage	In milling
Le ruban montre les icônes du tour : dressage, chariotage, finition, perçage, gorges, filetage, axe C. Choisir un posage tour y revient tout seul	The ribbon shows the lathe icons: facing, turning, finishing, drilling, grooves, threading, C axis. Choosing a lathe setup returns here by itself
La barre	The bar
En tournage	In turning
Posage/Posage tour	Setup/Lathe setup
La pièce tourne dans le mandrin autour de son axe ; le profil est lu tout seul sur le modèle	The part turns in the chuck around its axis; the profile is read automatically from the model
X en Ø · Z0 en bout	X in Ø · Z0 at the end
Le profil à tourner	The profile to turn
La plaquette descend le long de la face avant : la barre est mise à longueur, face plane	The insert moves down along the front face: the bar is cut to length, face flat
Bout brut	Raw end
Face dressée	Faced face
Enlève le gros de la matière en passes le long de l'axe, en laissant un peu pour la finition	Removes most of the material in passes along the axis, leaving a little for finishing
Barre brute	Raw bar
Passes d'ébauche	Roughing passes
Une passe le long du profil exact, arcs compris, pour la cote et l'état de surface	One pass along the exact profile, arcs included, for the dimension and surface finish
Après chariotage	After turning
Profil fini	Finished profile
Tournage/Perçage	Turning/Drilling
Un foret entre dans l'axe par la face avant	A drill enters on the axis through the front face
Face pleine	Solid face
Trou dans l'axe	Hole on the axis
Tournage/Alésage	Turning/Boring
Une barre d'alésage entre dans le trou percé et tourne sa paroi : ébauche, puis finition à la cote	A boring bar enters the drilled hole and turns its wall: roughing, then finishing to size
Trou percé	Drilled hole
Paroi alésée	Bored wall
Là où la plaquette de finition ne passe pas, l'outil à gorge plonge, puis termine le fond	Where the finishing insert cannot reach, the grooving tool plunges, then finishes the bottom
Après finition	After finishing
Gorge creusée	Groove cut
Le filet du modèle (pas, Ø, longueur) est tourné en plusieurs passes, broche à vitesse constante	The thread of the model (pitch, Ø, length) is turned in several passes, with the spindle at constant speed
Diamètre tourné	Turned diameter
Tournage/Perçage axe C	Turning/C-axis drilling
La broche s'arrête à l'angle du trou (axe C) et un foret motorisé perce hors de l'axe : radial ou sur la face	The spindle stops at the hole angle (C axis) and a live drill drills off-axis: radial or on the face
Pièce tournée	Turned part
Trou radial	Radial hole
La pièce tronçonnée est retournée dans le mandrin, tenue sur la partie déjà faite, pour usiner l'autre bout	The parted part is flipped in the chuck, held on the part already done, to machine the other end
1er côté fait	1st side done
Pièce retournée	Flipped part
Tournage/Tronçonnage	Turning/Parting
Une lame plongée jusqu'au centre sépare la pièce finie de la barre	A blade plunged to the center separates the finished part from the bar
Pièce sur la barre	Part on the bar
Pièce séparée	Separated part
La liste des fraises et forets disponibles : forme, diamètre, vitesses	The list of available end mills and drills: shape, diameter, speeds
3 dents	3 flutes
6000 tr/min	6000 rpm
Bibliothèque	Library
Fiche d'un outil	Tool card
Esquisse d'usinage	Machining sketch
Dessine une zone interdite ou utile, visible seulement en FAO	Draws a forbidden or useful zone, visible only in CAM
Dessinez sur le plan du posage	Draw on the setup plane
Mur interdit	Forbidden wall
Transforme la dernière esquisse FAO en mur : aucun outil n'a le droit de le traverser. Idéal pour protéger une bride	Turns the last CAM sketch into a wall: no tool may cross it. Ideal for protecting a clamp
Opérations/Surfaçage	Operations/Facing
Aplanit le dessus de la pièce : l'outil passe en allers-retours, en retirant une fine couche	Flattens the top of the part: the tool makes back-and-forth passes, removing a thin layer
Dessus brut	Raw top
Dessus plan	Flat top
Opérations/Chanfrein	Operations/Chamfer
Chanfrein d'usinage	Machining chamfer
Casse les arêtes vives avec un outil en pointe, le long du contour choisi	Breaks sharp edges with a pointed tool, along the chosen contour
Choisissez les arêtes	Choose the edges
Opérations/Contour	Operations/Contour
L'outil suit le tour de la pièce pour couper ses flancs à la bonne forme	The tool follows the outline of the part to cut its sides to the right shape
Choisissez le contour	Choose the contour
Opérations/Découpe 3 tailles	Operations/Slitting saw
Un disque entre tout droit dans le flanc de la pièce et le taille d'un bout à l'autre : selon X, selon Y ou le long d'une arête	A disc goes straight into the side of the part and cuts it from end to end: along X, along Y or along an edge
Choisissez le sens et le côté	Choose the direction and the side
Plan de coupe + profondeur	Cutting plane + depth
Le sens choisi	The chosen direction
La découpe tirée tout droit	The cut pulled straight
Opérations/Poches-îlots	Operations/Pockets-islands
Vide une poche fermée autour de ses îlots avec une seule fraise : passes droites d'abord, puis le tour des îlots et des parois, puis ce qui reste. Les trous ne sont pas usinés	Clears a closed pocket around its islands with a single end mill: straight passes first, then around the islands and walls, then what remains. Holes are not machined
Choisissez le bord de la poche	Choose the pocket edge
Nombre de passes en Z	Number of passes in Z
Le bord de la poche	The pocket edge
Passes droites puis tour de l'îlot	Straight passes then around the island
Opérations/Trochoïdal	Operations/Trochoidal
Vide une poche ou une rainure à pleine profondeur : la fraise ne mord qu'un peu de matière à chaque passe. Trois formes de passe au choix : fond de cuve (d'une paroi à l'autre : petit rayon, grand rayon, petit rayon), grands cercles ou petites boucles. Elle entre par l'extérieur quand la zone donne sur le vide, puis finit les parois d'un tour	Clears a pocket or slot at full depth: the end mill bites only a little material on each pass. Three pass shapes to choose from: bowl (from wall to wall: small radius, large radius, small radius), large circles or small loops. It enters from the outside when the area opens onto empty space, then finishes the walls in one lap
Choisissez le bord de la poche ou de la rainure	Choose the edge of the pocket or slot
Pas entre boucles (10 % du Ø)	Step between loops (10% of Ø)
Forme des passes : fond de cuve, grands cercles, petites boucles	Pass shape: bowl, large circles, small loops
Le bord de la zone	The edge of the area
Des boucles, à pleine profondeur	Loops, at full depth
Opérations/Perçage	Operations/Drilling
Perçage d'usinage	Machining drilling
Perce les trous de la pièce : l'outil descend à chaque position. Les trous sont repris de vos fonctions Perçage	Drills the holes of the part: the tool descends at each position. The holes are taken from your Hole features
Sélectionnez les trous	Select the holes
Opérations/Ébauche 3D	Operations/3D roughing
Enlève vite le gros de la matière, couche après couche, en laissant un peu à finir	Quickly removes most of the material, layer after layer, leaving a little to finish
Le bloc de matière	The block of material
Couches enlevées	Layers removed
Opérations/Finition 3D	Operations/3D finishing
Passe finement sur toute la forme pour une surface lisse et précise	Passes finely over the whole shape for a smooth, accurate surface
Après ébauche	After roughing
Surface finie	Finished surface
Opérations/Finition parois	Operations/Wall finishing
Un tour à la cote le long de chaque paroi verticale, à chaque fond, îlots compris : les pentes et les trous sont laissés, un tour déjà fait plus bas n'est pas refait	One lap to size along each vertical wall, at each floor, islands included: slopes and holes are left, a lap already done lower down is not redone
Parois finies	Finished walls
Opérations/Géodésique	Operations/Geodesic
Finition dont les passes suivent la surface à partir de ses bords, à écart régulier, même sur une forme gauche	Finishing whose passes follow the surface from its edges, at a regular spacing, even on a warped shape
Automatique/Fraisage auto	Automatic/Auto milling
Pose d'un coup l'ébauche, la reprise, la finition 3D et la finition des parois, un outil dédié à chacune : outils choisis ou créés dans la fenêtre	Places roughing, rest machining, 3D finishing and wall finishing in one go, with a dedicated tool for each: tools chosen or created in the window
Pièce ébauchée et finie	Roughed and finished part
Automatique/Chanfreins auto	Automatic/Auto chamfers
Trouve tout seul les chanfreins dessinés (pièce ConceptCAD ou STEP) et casse les arêtes vives visibles d'en haut, zone par zone ; la fraise à chanfreiner est reprise ou créée	Finds the drawn chamfers by itself (ConceptCAD or STEP part) and breaks the sharp edges visible from above, zone by zone; the chamfer mill is reused or created
Arêtes vives et chanfreins dessinés	Sharp edges and drawn chamfers
Chanfreins usinés	Machined chamfers
Opérations/Répétition	Operations/Pattern
Refait les opérations choisies sur plusieurs copies : en lignes et colonnes, en cercle, en miroir ou dans d'autres origines (G55…)	Repeats the chosen operations on several copies: in rows and columns, in a circle, mirrored or in other origins (G55…)
Sélectionnez les opérations (Ctrl+clic)	Select the operations (Ctrl+click)
Une opération	One operation
Ses copies	Its copies
Simulation d'usinage	Machining simulation
Montre en film l'outil qui creuse la matière, pour vérifier avant de lancer la machine	Shows a movie of the tool cutting the material, to check before running the machine
lecture, ⏸ pause, ⏹ arrêt	play, ⏸ pause, ⏹ stop
Échap pour sortir	Esc to exit
Vous lancez	You start
L'usinage défile	The machining plays
Déplacements rapides	Rapid moves
Montre, atténue ou masque les trajets rouges : ceux où l'outil se déplace sans couper	Shows, dims or hides the red paths: those where the tool moves without cutting
Trois états : tous, fondus, masqués	Three states: all, faded, hidden
Avec les rapides	With rapids
Masqués	Hidden
Calcul/Régénérer	Calculate/Regenerate
Recalcule les parcours d'outil de tous les posages non gelés d'après la pièce actuelle et les réaffiche	Recalculates the toolpaths of all unfrozen setups from the current part and redisplays them
Parcours à refaire	Toolpaths to redo
Parcours à jour	Toolpaths up to date
Écrit le programme que la machine va lire : Siemens 840D ou Fagor 8065	Writes the program the machine will read: Siemens 840D or Fagor 8065
Le parcours	The toolpath
Le programme	The program
Nouvelle planche	New sheet
Ajoute une feuille vierge au plan	Adds a blank sheet to the drawing
Dupliquer la planche	Duplicate the sheet
Crée une copie de la feuille avec tout son contenu	Creates a copy of the sheet with all its content
Cartouche	Title block
Le pavé d'informations du plan : titre, matière, échelle, traitements	The drawing's information block: title, material, scale, treatments
Support moteur	Motor bracket
Échelle 1:2	Scale 1:2
La planche	The sheet
Le cartouche	The title block
Pose la première vue de la pièce sur la feuille	Places the first view of the part on the sheet
Cliquez pour la placer	Click to place it
Sa vue à plat	Its flat view
Depuis une vue, crée celles de droite, de gauche, de dessus ou de dessous, bien alignées	From a view, creates the right, left, top or bottom ones, properly aligned
Sélectionnez une vue	Select a view
Déplacez la souris puis cliquez	Move the mouse then click
Vue isométrique	Isometric view
Pose une vue en perspective de la pièce, pour la comprendre d'un coup d'œil	Places a perspective view of the part, to understand it at a glance
Sur le plan	On the drawing
Vues/Caméra	Views/Camera
Vue caméra	Camera view
Pose sur le plan la pièce exactement comme vous la regardez en 3D	Places the part on the drawing exactly as you see it in 3D
Votre point de vue	Your viewpoint
Vue auxiliaire	Auxiliary view
Montre en vraie grandeur une face inclinée, regardée bien en face	Shows an inclined face in true size, seen straight on
Cliquez une arête inclinée	Click an inclined edge
Placez la vue	Place the view
Montre l'intérieur de la pièce, comme coupée par un trait. La matière coupée est hachurée	Shows the inside of the part, as if cut by a line. The cut material is hatched
Cliquez les points du trait	Click the points of the line
Validez (✓ ou Entrée)	Confirm (✓ or Enter)
Vues/Détail	Views/Detail
Vue de détail	Detail view
Agrandit une petite zone du plan pour la lire mieux	Enlarges a small area of the drawing to read it better
Cliquez le centre	Click the center
Vues/Coupe locale	Views/Broken-out section
Coupe locale	Broken-out section
Arrache une partie de la vue pour voir dedans à cet endroit seulement	Tears away part of the view to see inside at that spot only
Dessinez une forme fermée sur la vue	Draw a closed shape on the view
Choisissez l'arête du plan de coupe	Choose the edge of the section plane
Vues/Déplié	Views/Flat pattern
Met au plan la tôle à plat, seule sur sa feuille ou avec les autres vues. Elle suit la pièce	Puts the flat sheet metal part on the drawing, alone on its sheet or with the other views. It follows the part
Vérifiez le déplié	Check the flat pattern
Choisissez : seul, ou sur la planche en cours	Choose: alone, or on the current sheet
La tôle pliée	The bent sheet metal part
Le déplié au plan	The flat pattern on the drawing
Importer un DXF	Import a DXF
Pose un dessin DXF sur la feuille comme une vue. On peut le coter et s'y accrocher	Places a DXF drawing on the sheet like a view. You can dimension it and snap to it
Une vue du plan	A view of the drawing
Trace des traits sur le plan, à la suite les uns des autres	Draws lines on the drawing, one after another
Cliquez chaque point	Click each point
Échap pour terminer	Esc to finish
Trace un rectangle à partir de deux coins opposés	Draws a rectangle from two opposite corners
Trace un cercle : le centre et un point du tour, 2 points d'un diamètre, 3 points du tour, ou tangent à 2 ou 3 traits. Choisissez dans le bandeau en haut à gauche	Draws a circle: the center and a point on the circumference, 2 points of a diameter, 3 points on the circumference, or tangent to 2 or 3 lines. Choose in the banner at the top left
Trace un morceau de cercle : le centre et 2 points, 3 points, dans le prolongement d'un trait existant, ou tangent à 2 traits. Choisissez dans le bandeau en haut à gauche	Draws an arc: the center and 2 points, 3 points, as a continuation of an existing line, or tangent to 2 lines. Choose in the banner at the top left
Pose un point de repère sur le plan	Places a reference point on the drawing
Efface un morceau de trait en le cliquant, jusqu'au croisement suivant	Erases a piece of a line when you click it, up to the next intersection
Clic sur le morceau	Click the segment
Écrit un texte libre ou un champ automatique : matière, traitements	Writes free text or an automatic field: material, treatments
Matière : Alu	Material: Alu
Écrit une dimension sur le plan : longueur, distance, diamètre ou angle	Writes a dimension on the drawing: length, distance, diameter or angle
Cliquez ce qu'il faut coter	Click what to dimension
Placez la cote	Place the dimension
Cotes/Perçage	Dimensions/Hole
Cote de perçage	Hole dimension
Note tout ce qu'il faut savoir sur un trou : diamètre, lamage, fraisure, taraudage	Notes everything to know about a hole: diameter, counterbore, countersink, tapping
Cliquez le trou	Click the hole
Cotes/Perçages auto	Dimensions/Auto holes
Perçages automatiques	Automatic holes
Cote d'un coup tous les trous de la vue ou de la planche. « 3× » s'ils sont identiques	Dimensions all the holes of the view or sheet at once. “3×” if they are identical
Cotes/Égalités	Dimensions/Equalities
Cotes d'égalité	Equality dimensions
Montre qu'une forme est symétrique : 2 cotes à points marquées « = » de part et d'autre de l'axe, sous chaque cote coupée en son milieu par un axe	Shows that a shape is symmetric: 2 dotted dimensions marked “=” on either side of the axis, under each dimension cut at its middle by an axis
Note à flèche	Leader note
Écrit un texte avec une flèche qui pointe un endroit précis	Writes text with an arrow pointing at a precise spot
Cliquez la pointe	Click the tip
Placez et écrivez le texte	Place and write the text
Ébavurer	Deburr
Cotes/Cotes 3D	Dimensions/3D dimensions
Cotes 3D	3D dimensions
Met sur le plan toutes les cotes 3D de la pièce, ou les retire toutes. Supprimez ensuite celles que vous ne gardez pas	Puts all the part's 3D dimensions on the drawing, or removes them all. Then delete the ones you do not keep
Toutes d'un coup	All at once
Suppr sur celles en trop	Del on the extra ones
Cotes/Ordonnées X	Dimensions/X ordinates
Ordonnées en X	X ordinates
Donne toutes les positions depuis un même zéro, le long de X. Les valeurs restent alignées	Gives all positions from a single zero, along X. The values stay aligned
Cliquez le zéro	Click the zero
Cliquez les points	Click the points
Cotes/Ordonnées Y	Dimensions/Y ordinates
Ordonnées en Y	Y ordinates
Donne toutes les positions depuis un même zéro, le long de Y. Les valeurs restent alignées	Gives all positions from a single zero, along Y. The values stay aligned
Axes d'un trou	Hole centerlines
Dessine la croix d'axes au centre des trous cliqués	Draws the centerline cross at the center of the clicked holes
Cliquez les trous	Click the holes
Cercle d'axes	Center circle
Dessine le cercle qui passe par le centre de trous répartis en rond	Draws the circle that passes through the centers of holes arranged in a ring
Axes/Symétrie	Axes/Symmetry
Dessine l'axe au milieu de deux éléments identiques	Draws the axis between two identical elements
Cliquez les deux éléments	Click the two elements
Tolérances/Tolérance	Tolerances/Tolerance
Pose un cadre de tolérance ISO 1101 (planéité, perpendicularité, localisation…) avec sa flèche sur une arête, ou sous la valeur d'une cote	Places an ISO 1101 tolerance frame (flatness, perpendicularity, position…) with its arrow on an edge, or under a dimension value
Cliquez l'arête (ou une cote)	Click the edge (or a dimension)
Placez le cadre	Place the frame
Tolérances/Référence	Tolerances/Datum
Pose une lettre de référence ISO 5459 (A, B, C…) : triangle sur une arête, ou au bout d'une cote pour un axe ou un plan médian	Places an ISO 5459 datum letter (A, B, C…): triangle on an edge, or at the end of a dimension for an axis or a median plane
Placez la lettre	Place the letter
Ra 1,6	Ra 1.6
Tolérances/Rugosité	Tolerances/Roughness
Pose le symbole d'état de surface sur une arête, du côté hors matière, avec sa valeur (Ra 1,6…) lisible du bas ou de la droite du plan. Un côté qui se lirait à l'envers passe par une ligne de repère	Places the surface finish symbol on an edge, on the side away from the material, with its value (Ra 1.6…) readable from the bottom or the right of the drawing. A side that would read upside down goes through a leader line
Cliquez l'arête de la surface	Click the edge of the surface
Cliquez du côté hors matière	Click on the side away from the material
Bon pour fab	Approved for mfg
BON POUR FAB	APPROVED FOR MFG
BON POUR FABRICATION »	APPROVED FOR MANUFACTURING”
ANNULÉ	CANCELED
ANNULÉ »	CANCELED”
Plan interne	Internal drawing
PLAN INTERNE	INTERNAL DRAWING
PLAN INTERNE »	INTERNAL DRAWING”
Autre	Other
le texte de votre choix (« / » passe à la ligne)	the text of your choice (“/” starts a new line)
Filigrane	Watermark
Écrit {} en grandes lettres transparentes sur la planche, en travers. Glissez-le ; angle, taille, 1 ou 2 lignes, couleur et opacité dans le panneau	Writes {} in large transparent letters across the sheet. Drag it; angle, size, 1 or 2 lines, color and opacity in the panel
Cliquez le bouton	Click the button
Glissez-le où vous voulez	Drag it where you want
Crée une image vectorielle de la planche, nette à toutes les tailles	Creates a vector image of the sheet, sharp at any size
Crée un fichier DXF pour les logiciels de dessin, avec des calques (contours, cotes, axes…)	Creates a DXF file for drawing software, with layers (outlines, dimensions, axes…)
Crée un PDF au format exact de la planche : choisissez « Enregistrer au format PDF »	Creates a PDF at the exact sheet size: choose “Save as PDF”
Imprimer	Print
Envoie la planche à l'imprimante	Sends the sheet to the printer
Sur papier	On paper
Choisit et déplace ce qui est dessiné. Suppr efface	Selects and moves what is drawn. Del erases
Cliquez un élément	Click an element
Glissez un point pour le déplacer	Drag a point to move it
Vous attrapez	You grab
Vous déplacez	You move
Trace un trait entre deux points. Le deuxième clic enchaîne le trait suivant	Draws a line between two points. The second click chains the next line
Cliquez le départ	Click the start
Cliquez l'arrivée	Click the end
Trace un rectangle : 2 coins opposés, le centre et un coin, ou 3 points pour un rectangle en biais. Choisissez dans le bandeau en haut à gauche	Draws a rectangle: 2 opposite corners, the center and a corner, or 3 points for a tilted rectangle. Choose in the banner at the top left
Trou allongé en 3 clics : 2 centres, 2 extrémités ou le centre et l'écartement, puis le rayon. Les cotes se posent au 3e clic	Slot in 3 clicks: 2 centers, 2 ends or the center and the spacing, then the radius. Dimensions are placed at the 3rd click
Trace un cercle : le centre, puis un point du tour	Draws a circle: the center, then a point on the circumference
Trace un polygone régulier : pentagone, 6 pans ou plus. Réglez le nombre de côtés et le Ø intérieur, celui du cercle qui touche chaque côté	Draws a regular polygon: pentagon, 6 sides or more. Set the number of sides and the inscribed Ø, that of the circle touching each side
Réglez les côtés et le Ø intérieur	Set the sides and the inscribed Ø
Cliquez le centre, puis l'orientation	Click the center, then the orientation
Le cercle intérieur	The inscribed circle
Les côtés lui sont tangents	The sides are tangent to it
Écrit un texte avec n'importe quelle police de l'ordinateur. Ses lettres sont des profils : extrudez-les en relief ou en creux, gravez-les. Double-clic sur le texte pour le modifier	Writes text with any font on the computer. Its letters are profiles: extrude them raised or recessed, engrave them. Double-click the text to edit it
Cliquez où commence la ligne	Click where the line starts
Réglez texte, police, hauteur, angle	Set text, font, height, angle
Le point de départ	The starting point
Le texte, prêt à extruder	The text, ready to extrude
Trace un morceau de cercle : le centre, le départ, l'arrivée	Draws an arc: the center, the start, the end
Courbe libre	Spline
Trace une courbe souple qui passe par tous vos points	Draws a smooth curve that passes through all your points
Cliquez les points de passage	Click the points to pass through
Double-clic ou Entrée pour finir	Double-click or Enter to finish
Courbe par pôles	Control-point spline
Trace une courbe douce attirée par vos points, sans passer forcément dessus	Draws a smooth curve pulled by your points, without necessarily passing through them
Cliquez les points de contrôle	Click the control points
Pose un point de repère, utile pour accrocher ou coter	Places a reference point, useful for snapping or dimensioning
Marque l'emplacement d'un trou. La fonction Perçage fera ensuite le trou à cet endroit	Marks the location of a hole. The Hole feature will then make the hole at that spot
Recopie une arête de la pièce 3D, ou un point, une ligne ou une courbe d'une autre esquisse visible, sur votre dessin, pour vous appuyer dessus ou la coter	Copies an edge of the 3D part, or a point, line or curve of another visible sketch, onto your drawing, to rely on it or dimension it
Cliquez l'arête ou le tracé bleu	Click the edge or the blue path
L'arête en 3D	The edge in 3D
Sur l'esquisse	On the sketch
Trace la ligne où le plan du dessin coupe la pièce. Elle suit le modèle s'il change	Draws the line where the drawing plane cuts the part. It follows the model if it changes
Cliquez des faces, ou Maj+clic pour un corps	Click faces, or Shift+click for a body
Le plan coupe	The plane cuts
La ligne obtenue	The resulting line
Impose une dimension : le dessin se met à la bonne taille tout seul	Imposes a dimension: the drawing resizes itself to the right size
Cliquez l'élément	Click the element
Tapez la valeur	Enter the value
Efface le morceau de trait que vous cliquez, jusqu'au croisement suivant	Erases the piece of line you click, up to the next intersection
Trace une copie parallèle, à une distance donnée	Draws a parallel copy, at a given distance
Sélectionnez les traits	Select the lines
Cliquez le côté voulu	Click the desired side
Recopie des formes à pas régulier, dans une ou deux directions, autour d'un centre ou en miroir. Les copies suivent l'original. Un motif se répète à son tour	Copies shapes at a regular step, in one or two directions, around a center or mirrored. The copies follow the original. A pattern can itself be repeated
Cliquez les formes à répéter	Click the shapes to repeat
Réglez le pas et la quantité, puis Entrée	Set the step and the quantity, then Enter
Coupe un coin de votre dessin en biais	Cuts a corner of your drawing at an angle
Cliquez les deux traits du coin	Click the two lines of the corner
Arrondit un coin de votre dessin	Rounds a corner of your drawing
Met un trait bien à plat	Makes a line perfectly horizontal
Sélectionnez le trait	Select the line
Met un trait bien droit, debout	Makes a line perfectly straight, vertical
Rend deux traits parallèles : ils gardent toujours le même écart	Makes two lines parallel: they always keep the same spacing
Sélectionnez les 2 traits	Select the 2 lines
Met deux traits à angle droit	Puts two lines at a right angle
Aligne deux traits sur une même droite	Aligns two lines on the same straight line
Donne la même taille à deux traits ou deux cercles	Gives the same size to two lines or two circles
Sélectionnez les 2 éléments	Select the 2 elements
Place deux traits en miroir de part et d'autre d'un axe	Places two lines as mirror images on either side of an axis
Puis l'axe	Then the axis
Bloque un élément à sa place : plus rien ne pourra le déplacer	Locks an element in place: nothing can move it anymore
Sélectionnez l'élément	Select the element
Fait se toucher un trait et un cercle en un seul point, sans casser la courbe	Makes a line and a circle touch at a single point, without breaking the curve
Sélectionnez le trait et le cercle	Select the line and the circle
Donne le même centre à deux cercles	Gives the same center to two circles
Sélectionnez les 2 cercles	Select the 2 circles
Colle un point sur un autre point, une ligne ou un cercle	Glues a point onto another point, a line or a circle
Place un point exactement au milieu d'un trait	Places a point exactly at the middle of a line
Sélectionnez le point et le trait	Select the point and the line
Change un trait en simple repère, en pointillé. Il aide à dessiner mais ne compte pas dans la forme	Turns a line into a simple dotted guide. It helps drawing but does not count in the shape
Recentre le dessin pour le voir en entier	Recenters the drawing to see it whole
Vue inclinée	Tilted view
Incline la vue pendant que vous dessinez, pour voir le dessin avec la pièce en 3D. N revient à plat	Tilts the view while you draw, to see the drawing with the 3D part. N returns to flat
Incliné	Tilted
Grille	Grid
Affiche ou masque le quadrillage derrière le dessin	Shows or hides the grid behind the drawing
Arêtes du solide	Solid edges
Affiche ou masque les contours de la pièce derrière le dessin, comme repères	Shows or hides the outlines of the part behind the drawing, as references
Affichées	Shown
Voir et changer les valeurs nommées de la pièce, sans quitter le dessin	View and change the part's named values, without leaving the drawing
Couleurs et icônes	Colors and icons
Change les couleurs de l'application et le style des icônes	Changes the application colors and the icon style
Thème sombre	Dark theme
Thème clair	Light theme
Replie la liste des fonctions sur le côté pour laisser plus de place à la pièce	Collapses the feature list to the side to leave more room for the part
Replié	Collapsed
Panneau d'usinage	Machining panel
Replie la liste des usinages sur le côté pour laisser plus de place à la pièce	Collapses the machining list to the side to leave more room for the part
Ouvre l'atelier qui crée une image réaliste : matières, ambiance, appareil photo	Opens the workshop that creates a realistic image: materials, ambience, camera
Rendu direct	Live render
Affiche la vue de travail avec les vraies lumières, reflets et matières. On continue à travailler dessus	Shows the working view with real lights, reflections and materials. You keep working on it
Clic droit sur une pièce : sa matière	Right-click a part: its material
Vue normale	Normal view
Vue réaliste	Realistic view
Réglages de la vue	View settings
Sol, reflets, arêtes, taille des icônes, perspective, coupe… et ces fiches au survol	Floor, reflections, edges, icon size, perspective, section… and these cards on hover
Fiches au survol	Hover cards
La vue	The view
Ses réglages	Its settings
Vue d'ensemble	Fit all
Remet la pièce en vue isométrique et la cadre en entier	Puts the part back in isometric view and frames it entirely
Mode d'orbite	Orbit mode
Contrainte : le haut reste en haut. Libre : la pièce tourne dans tous les sens	Constrained: the top stays on top. Free: the part rotates in every direction
Recalcule tout le modèle et le contrôle, si quelque chose paraît ne pas être à jour	Recalculates the whole model and the check, if something seems out of date
Pas à jour	Out of date
Recalculé	Recalculated
Début de l'historique	Start of history
Revient au tout début de la construction de la pièce	Goes back to the very beginning of the part's construction
Étape précédente	Previous step
Remonte le temps d'une étape : la pièce s'affiche comme elle était alors	Goes back in time one step: the part is shown as it was then
Étape suivante	Next step
Avance d'une étape dans la construction de la pièce	Moves forward one step in the part's construction
Fin de l'historique	End of history
Revient à la pièce complète, toutes étapes appliquées	Returns to the complete part, all steps applied
Film de construction	Construction movie
Rejoue en plein écran toute la construction de la pièce, étape par étape	Replays the whole construction of the part full screen, step by step
Le film démarre	The movie starts
La pièce se construit	The part is built
Ajouter un posage	Add a setup
Ajoute une nouvelle façon de tenir la pièce, pour usiner une autre face	Adds a new way of holding the part, to machine another face
Supprimer la planche	Delete the sheet
Retire la feuille du plan, avec tout ce qu'elle contient	Removes the sheet from the drawing, with everything it contains
Au survol d'une icône : une image avant / après et une phrase simple. Décoché : l'infobulle habituelle	On hover over an icon: a before/after image and a simple sentence. Unchecked: the usual tooltip
Fiches illustrées au survol	Illustrated hover cards
Au trait (actuel)	Line (current)
Couleurs par famille	Colors by family
Dessinées en volume	Drawn in 3D
Délire	Wild
Nuit (actuel)	Night (current)
Atelier	Workshop
Clair	Light
Contraste élevé	High contrast
Habitacle	Cockpit
Table holographique	Holographic table
Plan vivant	Living drawing
Goutte	Drop
Couleurs et icônes de l'interface	Interface colors and icons
Bulle d'actions près de la souris	Action bubble near the mouse
Disposition de la maquette	Mockup layout
Thème	Theme
Interfaces du futur	Interfaces of the future
Icônes	Icons
Commande indisponible ici ({})	Command not available here ({})
Construire	Construct
Plan de construction : décalé, à un angle, par 3 points, médian, normal à un axe	Construction plane: offset, at an angle, by 3 points, midplane, normal to an axis
Axe de construction : arête, cylindre, 2 points, intersection de plans, normal à un plan	Construction axis: edge, cylinder, 2 points, plane intersection, normal to a plane
Point de construction : sommet, centre, coordonnées, intersection axe / plan	Construction point: vertex, center, coordinates, axis / plane intersection
Repère de construction : origine + Z + X, sur un plan ou une face, par 3 points	Construction coordinate system: origin + Z + X, on a plane or a face, by 3 points
Toutes les fonctions « {} » : les lancer, voir leur raccourci, choisir celles affichées dans le bandeau (📌)	All “{}” features: run them, see their shortcut, choose those shown in the ribbon (📌)
Modéliser le composant actif ↔ placer ses composants	Model the active component ↔ place its components
Nouveau composant dans le composant actif (on entre aussitôt dedans)	New component in the active component (you enter it right away)
Nouvelle occurrence du composant sélectionné	New instance of the selected component
Créer les relations : face contre face, cylindre dans cylindre, tangente, angle, parallèle — aussi sur les plans des repères	Create joints: face against face, cylinder in cylinder, tangent, angle, parallel — also on the coordinate system planes
Répéter l'occurrence sélectionnée (ou le lot) : linéaire, 2 directions, circulaire, symétrie	Pattern the selected instance (or the batch): linear, 2 directions, circular, mirror
Interférences entre corps / composants, masses (matière par composant) et centre de gravité	Interferences between bodies / components, masses (material per component) and center of gravity
Depuis corps	From bodies
Créer un composant depuis le corps sélectionné (ou depuis chaque corps) : la pièce multicorps devient un assemblage, sans rien remodéliser	Create a component from the selected body (or from each body): the multi-body part becomes an assembly, without remodeling anything
Vis ISO / ANSI (CHC, FHC, pas au choix), vis épaulées, bouchons gaz six pans creux, goupilles, clavettes ISO, joints, rondelles, douilles, engrenages et paires d'engrenages : insérés comme composants du composant actif	ISO / ANSI screws (socket head, countersunk head, pitch of your choice), shoulder screws, hex socket pipe plugs, pins, ISO keys, seals, washers, bushings, gears and gear pairs: inserted as components of the active component
Bibliothèque d'aimants permanents (disques, cylindres, cubes, pavés, anneaux, cônes ; aimantation axiale ou diamétrale), articles réels avec leurs caractéristiques. Clic droit sur un aimant posé : afficher ou masquer ses lignes de champ	Library of permanent magnets (discs, cylinders, cubes, blocks, rings, cones; axial or diametral magnetization), real items with their characteristics. Right-click a placed magnet: show or hide its field lines
Insérer un fichier .conceptcad (ou .miniFusion) comme composant du composant actif : lié (modifiable ici, la source suit) ou copié	Insert a .conceptcad (or .miniFusion) file as a component of the active component: linked (editable here, the source follows) or copied
Profilés et bâtis	Profiles and frames
Tracer le squelette du bâti : des lignes dans l'espace, qui deviendront des profilés (passe en « Modéliser »)	Draw the frame skeleton: lines in space, which will become profiles (switches to “Model”)
Profilés aluminium Rexroth (rainures 6, 8, 10 ; trames 20 à 60) coupés à longueur, avec leur référence de commande : insérés comme composants du composant actif	Rexroth aluminum profiles (slots 6, 8, 10; grids 20 to 60) cut to length, with their order reference: inserted as components of the active component
Bâti en profilés : vos lignes d'esquisse (ou un cadre donné par ses dimensions) deviennent des profilés coupés à longueur, avec équerres, pieds, caches et liste de coupe	Profile frame: your sketch lines (or a frame given by its dimensions) become profiles cut to length, with brackets, feet, caps and cut list
Portes	Doors
Portes et vitres du bâti : cliquez dans une ouverture, la porte s'y place avec ses charnières, sa fermeture et sa poignée. Une ou deux portes, largeurs égales ou différentes, avec ou sans vitre	Frame doors and panels: click in an opening, the door is placed there with its hinges, latch and handle. One or two doors, equal or different widths, with or without a panel
Plateau sur le dessus du bâti : il en suit le contour. Épaisseur, et débord ou non	Tabletop on top of the frame: it follows its outline. Thickness, and overhang or not
Fraisage : posages de fraiseuse, opérations 2D / 3D, limites	Milling: mill setups, 2D / 3D operations, limits
Tournage : posages de tour, dressage, chariotage, finition, perçage, gorges, filetage, axe C	Turning: lathe setups, facing, turning, finishing, drilling, grooves, threading, C axis
Ajouter un posage de fraisage	Add a milling setup
Ajouter un posage de tournage (tour 2 axes) : la pièce tourne autour de son axe	Add a turning setup (2-axis lathe): the part turns around its axis
Dressage de la face avant : la barre est mise à longueur	Facing of the front face: the bar is cut to length
Ébauche du profil, passe après passe le long de l'axe, en laissant la surépaisseur de finition	Roughing of the profile, pass after pass along the axis, leaving the finishing stock
Une passe le long du profil exact de la pièce (droites et arcs)	One pass along the exact profile of the part (lines and arcs)
Perçage dans l'axe, en bout de pièce	Drilling on the axis, at the end of the part
Sépare la pièce finie de la barre	Separates the finished part from the bar
Intérieur à la barre d'alésage : ébauche puis finition de la paroi du trou (perçage ajouté avant s'il manque)	Inside with the boring bar: roughing then finishing of the hole wall (drilling added first if missing)
Gorges extérieures ou intérieures, trouvées seules là où la finition ne passe pas	External or internal grooves, found automatically where the finishing cannot reach
Filet pris sur le modèle (fonction Filetage, trou taraudé) : pas, Ø et longueur	Thread taken from the model (Thread feature, tapped hole): pitch, Ø and length
Trous hors de l'axe (radiaux ou axiaux) au foret motorisé, broche positionnée en angle (axe C)	Off-axis holes (radial or axial) with a live drill, spindle positioned at an angle (C axis)
Reprise	Rest machining
Reprise de la 2e face : la pièce tronçonnée, retournée dans le mandrin, pour usiner l'autre bout	Rest machining of the 2nd face: the parted part, flipped in the chuck, to machine the other end
Limites	Limits
Nouvelle esquisse FAO sur le plan XY du posage (visible seulement en FAO)	New CAM sketch on the setup's XY plane (visible only in CAM)
Corps FAO : extrusion de la dernière esquisse FAO — mur infranchissable pour toutes les opérations du posage	CAM body: extrusion of the last CAM sketch — impassable wall for all the setup's operations
Ajouter « {} » au posage courant	Add “{}” to the current setup
Fraisage automatique : ébauche, reprise, finition 3D et finition des parois de toute la pièce, un outil dédié à chacune (choisi ou créé dans la fenêtre). Les perçages ont leur propre gamme	Automatic milling: roughing, rest machining, 3D finishing and wall finishing of the whole part, a dedicated tool for each (chosen or created in the window). Holes have their own process plan
Chanfreins automatiques : chanfreins dessinés sur la pièce (ConceptCAD ou STEP) et ébavurage des arêtes vives visibles d'en haut, enchaînés zone par zone ; fraise à chanfreiner reprise ou créée	Automatic chamfers: chamfers drawn on the part (ConceptCAD or STEP) and deburring of the sharp edges visible from above, chained zone by zone; chamfer mill reused or created
Planches	Sheets
Nouvelle	New
Ajouter une planche	Add a sheet
Dessiner / éditer le cartouche (esquisse contrainte, champs matière, TTS, TTH…)	Draw / edit the title block (constrained sketch, material fields, TTS, TTH…)
Vue de base (face)	Base view (front)
Projections de la vue sélectionnée : déplacez la souris (droite, gauche, dessus, dessous ; diagonale = ISO) et cliquez — enchaînable, Échap termine	Projections of the selected view: move the mouse (right, left, top, bottom; diagonal = ISO) and click — can be chained, Esc ends
Axonométrie isométrique	Isometric axonometry
Caméra	Camera
Vue depuis la caméra 3D actuelle	View from the current 3D camera
Auxiliaire	Auxiliary
Vue auxiliaire : cliquez une arête inclinée, puis placez la vue perpendiculairement	Auxiliary view: click an inclined edge, then place the view perpendicularly
Vue en coupe : points de la ligne sur une vue (2, ou plus pour une coupe brisée à l'équerre), ✓ / Entrée pour valider, ↶ / Retour arrière pour reculer, puis placez la vue (le côté donne le sens du regard)	Section view: points of the line on a view (2, or more for a right-angle offset section), ✓ / Enter to confirm, ↶ / Backspace to go back, then place the view (the side gives the viewing direction)
Détail	Detail
Vue de détail : centre, rayon, puis placement	Detail view: center, radius, then placement
Coupe locale (arrachement) : points d'une forme libre fermée sur une vue (1er point ou Entrée pour fermer), puis l'arête qui place le plan de coupe — le plan suit l'arête quand la pièce change	Broken-out section: points of a closed freeform shape on a view (1st point or Enter to close), then the edge that places the section plane — the plane follows the edge when the part changes
Déplié d'une tôlerie : seul sur sa planche, ou ajouté à la planche en cours	Flat pattern of a sheet metal part: alone on its sheet, or added to the current sheet
Importer un DXF comme vue : on peut la coter, y accrocher lignes, cercles, axes	Import a DXF as a view: you can dimension it and snap lines, circles, axes to it
Dessin	Drawing
Ligne enchaînée (Échap termine)	Chained line (Esc ends)
Arc : centre, départ, arrivée	Arc: center, start, end
Texte libre ou champ (matière, TTS, TTH…)	Free text or field (material, TTS, TTH…)
Outil cote unique : Ø, longueur, distance, angle	Single dimension tool: Ø, length, distance, angle
Cotation perçage : Ø, lamage, fraisure, taraudage	Hole dimensioning: Ø, counterbore, countersink, tapping
Perçages auto	Auto holes
Coter toutes les fonctions Perçage (n× si plusieurs trous) — vue sélectionnée, sinon toute la planche	Dimension all the Hole features (n× if several holes) — selected view, otherwise the whole sheet
Les cotes 3D de la pièce dans la vue sélectionnée (sans vue choisie : toute la planche) ; de nouveau : retirées de cette vue seulement. Clic droit sur une vue : la même chose pour cette vue. Supprimez ensuite celles que vous ne gardez pas	The part's 3D dimensions in the selected view (with no view chosen: the whole sheet); again: removed from this view only. Right-click a view: the same for that view. Then delete the ones you do not keep
Égalités	Equalities
Cotes d'égalité « = » : chaque cote coupée en son milieu par un axe de symétrie reçoit 2 cotes à points marquées « = » (bord → axe → bord) — cote sélectionnée, sinon vue sélectionnée, sinon toute la planche	“=” equality dimensions: each dimension cut at its middle by a symmetry axis gets 2 dotted dimensions marked “=” (edge → axis → edge) — selected dimension, otherwise selected view, otherwise the whole sheet
Note à flèche : cliquez la pointe, placez le texte, saisissez-le (texte libre, plusieurs lignes)	Leader note: click the tip, place the text, type it (free text, several lines)
Ordonnées X	X ordinates
Cotation d'ordonnées suivant X : origine « 0 », puis les points — valeurs alignées qui se déplacent ensemble (Entrée termine)	Ordinate dimensioning along X: origin “0”, then the points — aligned values that move together (Enter ends)
Ordonnées Y	Y ordinates
Cotation d'ordonnées suivant Y : origine « 0 », puis les points — valeurs alignées qui se déplacent ensemble (Entrée termine)	Ordinate dimensioning along Y: origin “0”, then the points — aligned values that move together (Enter ends)
Filigrane « BON POUR FABRICATION » au centre de la planche, en diagonale : glissez-le, réglez angle, taille, couleur et opacité dans le panneau	“APPROVED FOR MANUFACTURING” watermark at the center of the sheet, diagonally: drag it, set angle, size, color and opacity in the panel
Filigrane « ANNULÉ » au centre de la planche, en diagonale	“CANCELED” watermark at the center of the sheet, diagonally
Filigrane « PLAN INTERNE » au centre de la planche, en diagonale	“INTERNAL DRAWING” watermark at the center of the sheet, diagonally
Filigrane avec le texte de votre choix	Watermark with the text of your choice
Tolérances	Tolerances
Tolérance géométrique ISO 1101 : cliquez une arête (pointe de la flèche) puis placez le cadre — ou cliquez une cote pour mettre le cadre sous sa valeur	ISO 1101 geometric tolerance: click an edge (arrow tip) then place the frame — or click a dimension to put the frame under its value
Référence ISO 5459 (A, B, C…) : cliquez une arête puis placez la lettre — ou cliquez une cote pour un axe ou un plan médian	ISO 5459 datum (A, B, C…): click an edge then place the letter — or click a dimension for an axis or a median plane
État de surface (rugosité) : cliquez l'arête de la surface, puis le côté hors matière — symbole perpendiculaire à l'arête, valeur « Ra 1,6 » lisible du bas ou de la droite	Surface finish (roughness): click the edge of the surface, then the side away from the material — symbol perpendicular to the edge, “Ra 1.6” value readable from the bottom or the right
Axes (trou) : croix d'axes des trous cliqués	Axes (hole): centerline cross of the clicked holes
Axes (cercle) : cercle primitif des trous répartis	Axes (circle): pitch circle of the arranged holes
Axes (symétrie) : axe de symétrie entre deux éléments	Axes (symmetry): symmetry axis between two elements
Exporter la planche en SVG	Export the sheet as SVG
Exporter la planche en DXF R12 (calques CONTOUR, CACHE, AXE, COTES, CADRE…)	Export the sheet as DXF R12 (layers CONTOUR, HIDDEN, AXIS, DIMS, FRAME…)
PDF vectoriel au format exact de la planche (« Enregistrer au format PDF »)	Vector PDF at the exact sheet size (“Save as PDF”)
Imprimer la planche	Print the sheet
Filigrane/Plan interne	Watermark/Internal drawing
Affichée dans le bandeau — cliquer pour la ranger seulement dans cette liste	Shown in the ribbon — click to keep it only in this list
Seulement dans cette liste — cliquer pour l'afficher aussi dans le bandeau	Only in this list — click to show it in the ribbon too
icône affichée dans le bandeau · raccourcis non modifiables pour l'instant	icon shown in the ribbon · shortcuts not editable for now
FAO : rendez d'abord une pièce active (double-clic dans l'arbre → « Modéliser »)	CAM: first make a part active (double-click in the tree → “Model”)
Régénérer le modèle	Regenerate the model
Tout afficher (cadrer)	Show all (fit)
Vue iso	Iso view
Rendu (image réaliste)	Render (realistic image)
Film de construction (rejouer l'historique)	Construction movie (replay the history)
film vidéo animation historique timeline	movie video animation history timeline
Thème : {}	Theme: {}
Interface classique	Classic interface
Rechercher une commande… Ctrl+K	Search for a command… Ctrl+K
gelé	frozen
clic droit = menu du posage	right-click = setup menu
Régénérer tout le modèle	Regenerate the whole model
Noyau	Kernel
Noyau OCCT 8.0.1 · {}	OCCT 8.0.1 kernel · {}
multicœur {} cœurs	multicore {} cores
non enregistré	unsaved
Orbite LIBRE : la pièce tourne dans tous les sens — cliquer pour l'orbite contrainte (Z en haut)	FREE orbit: the part rotates in every direction — click for constrained orbit (Z up)
Orbite contrainte : Z reste en haut — cliquer pour l'orbite libre (tour complet)	Constrained orbit: Z stays up — click for free orbit (full turn)
Vue iso (tout afficher)	Iso view (show all)
ARRIÈRE	BACK
Param	Params
Réglages de la vue 3D	3D view settings
Menu ⚙ habituel : affichage, orbite, perspective, coupe	Usual ⚙ menu: display, orbit, perspective, section
Modélisation : esquisses, solides	Modeling: sketches, solids
Usinage : posages, opérations, simulation, G-code	Machining: setups, operations, simulation, G-code
Mise en plan : planches, vues projetées, cotes, dessin 2D	Drawing: sheets, projected views, dimensions, 2D drawing
Rendu : image réaliste 1920×1080 — matériaux, ambiances, appareil photo	Render: realistic 1920×1080 image — materials, ambiences, camera
Ouvrir… (Ctrl+O)	Open… (Ctrl+O)
Enregistrer (Ctrl+S)	Save (Ctrl+S)
Enregistrer sous… (Ctrl+Maj+S)	Save as… (Ctrl+Shift+S)
Pilotage par l'IA (MCP)	AI control (MCP)
Installer ConceptCAD	Install ConceptCAD
La tige de la pièce	The part stem
La tige de l'assemblage	The assembly stem
La tige ou l'arbre	The stem or the tree
L'historique en tige : une fonction par bourgeon, la plus ancienne en bas	The history as a stem: one feature per bud, the oldest at the bottom
L'arbre du modèle : origine, corps, esquisses, paramètres	The model tree: origin, bodies, sketches, parameters
la suite	the rest
Toutes les commandes du PLAN, dans une goutte	All the DRAWING commands, in a drop
Toutes les commandes {}, dans une goutte	All {} commands, in a drop
assemblé jusqu'ici	assembled so far
glisser la pousse pour avancer	drag the shoot to advance
de l'assemblage	of the assembly
de la FAO	of CAM
{} jusqu'à une face	{} up to a face
congé 3 faces · {} face{}	3-face fillet · {} face{}
dépouille {}°	draft {}°
répétition{}	pattern{}
linéaire	linear
rejouée jusqu'ici	replayed so far
Toutes les commandes de la CAO, dans une goutte	All the CAD commands, in a drop
du PLAN	of the DRAWING
de la CAO	of CAD
La goutte : toutes les commandes {}	The drop: all {} commands
La suite	The rest
Toutes les commandes {}	All {} commands
Toutes les commandes	All commands
Revenir aux groupes	Back to groups
Ctrl+K : chercher une commande	Ctrl+K: search for a command
Angle de dépouille	Draft angle
Valeur donnée par une formule : « Modifier » pour la changer	Value given by a formula: “Edit” to change it
Nouvelle valeur puis Entrée	New value then Enter
Une valeur positive, en {}	A positive value, in {}
réglage indisponible	setting unavailable
Goutte : {} de « {} »	Drop: {} of “{}”
{} de « {} » : {}	{} of “{}”: {}
Face cylindrique{}	Cylindrical face{}
face courbe	curved face
droite · {} mm	line · {} mm
Arête{}	Edge{}
Esquisse ici	Sketch here
Déplacer la face	Move face
Évider (coque)	Hollow out (shell)
Coter	Dimension
Fileter	Thread
La goutte : actions à cet endroit	The drop: actions at this spot
Ne plus montrer	Don't show again
Bulle de la Goutte coupée — 🎨 › « Bulle d'actions » pour la remettre	Drop bubble turned off — 🎨 › “Action bubble” to bring it back
{} matières	{} materials
alu par défaut	default aluminum
Masse des corps affichés{} Anneau : remplissage de la boîte englobante, {} %	Mass of the displayed bodies{} Ring: bounding box fill, {} %
aluminium quand le corps n'a pas de matière)	aluminum when the body has no material)
opérations	operations
Opérations de tous les posages Anneau : parcours à jour, {} sur {} opération(s) active(s)	Operations of all setups Ring: toolpaths up to date, {} of {} active operation(s)
pièces	parts
étape	step
Pièces placées dans « {} » Anneau : étapes rejouées (glisser la pousse de la frise)	Parts placed in “{}” Ring: steps replayed (drag the shoot of the timeline)
Planche affichée, ses vues et ses cotes Anneau : rang de la planche	Sheet shown, its views and dimensions Ring: sheet number
ESPACE CAO · PIÈCE	CAD SPACE · PART
ESPACE FAO · USINAGE	CAM SPACE · MACHINING
ESPACE PLAN · MISE EN PLAN	DRAWING SPACE · DRAWING
modifiée	modified
enregistrée	saved
Posages	Setups
Frise des opérations	Operations timeline
Posage « {} » : sa fiche	Setup “{}”: its card
désactivée	disabled
parcours à régénérer	toolpaths to regenerate
SOUS LE CURSEUR	UNDER THE CURSOR
HISTOIRE DE LA PIÈCE	PART HISTORY
HISTOIRE DE L'ASSEMBLAGE	ASSEMBLY HISTORY
Sans nom	Untitled
Espace en cours	Current workspace
Aller dans l'espace {}	Go to the {} workspace
Glisser pour changer la valeur	Drag to change the value
Valeur donnée par une formule : double-clic sur la tranche pour la changer	Value given by a formula: double-click the slice to change it
Nouvelle valeur puis Entrée — ou glisser la poignée le long de l'arc	New value then Enter — or drag the handle along the arc
Table : {} de « {} »	Table: {} of “{}”
L'histoire ou l'arbre	The history or the tree
Histoire	History
L'histoire de la pièce : une tranche par fonction, la plus ancienne en bas	The part history: one slice per feature, the oldest at the bottom
L'histoire (pile de tranches) ou l'arbre — pièce, assemblage ou usinage	The history (stack of slices) or the tree — part, assembly or machining
Espaces de travail	Workspaces
Commandes de l'espace	Workspace commands
FRISE DES FONCTIONS — COTE DE CHAÎNE	FEATURE TIMELINE — CHAIN DIMENSION
FRISE DE L'ASSEMBLAGE	ASSEMBLY TIMELINE
RÉGLAGE	SETTING
aucune fonction	no feature
clic : choisir · double-clic : modifier	click: select · double-click: edit
OPÉRATION	OPERATION
aucune opération	no operation
clic : sa fiche	click: its card
QTÉ	QTY
clic : choisir la pièce	click: select the part
aucune planche	no sheet
clic : afficher la planche	click: show the sheet
ÉTAPE	STEP
sans matière	no material
Valeur donnée par une formule : double-clic dans la frise pour la changer	Value given by a formula: double-click in the timeline to change it
Plan vivant : {} de « {} »	Living drawing: {} of “{}”
cotation (calque {})	dimensioning (layer {})
cote tournée	rotated dimension
cote angulaire / ordonnée	angular / ordinate dimension
POLYLINE 3D	3D POLYLINE
cotation (bloc {})	dimensioning (block {})
Ouverture de la pièce	Opening the part
Prêt	Ready
Calcul de la pièce	Calculating the part
Supprimer une face	Delete face
Déplacer le corps	Move body
Retirer le corps	Remove body
Copier le corps	Copy body
Enlèvement · {}	Removal · {}
Film déjà en cours	Movie already running
Le film de construction se lance depuis l'espace CAO	The construction movie starts from the CAD workspace
Fermez l'esquisse avant de lancer le film	Close the sketch before starting the movie
Fil vide : rien à rejouer — créez une esquisse puis une extrusion	Empty history: nothing to replay — create a sketch then an extrusion
Enregistrer le film en vidéo (WebM, légendes incrustées)	Save the movie as a video (WebM, embedded captions)
Pause (Espace)	Pause (Space)
Arrêter (Échap)	Stop (Esc)
Échap = arrêter · Espace = pause	Esc = stop · Space = pause
{} fonction{} · {} corps	{} feature{} · {} body(ies)
Terminé	Done
construite en {} étape{} · ConceptCAD {}	built in {} step{} · ConceptCAD {}
Film enregistré : {}	Movie saved: {}
Film de construction arrêté	Construction movie stopped
Fin du film de construction	End of the construction movie
Enregistrement vidéo indisponible dans ce navigateur	Video recording not available in this browser
Enregistrement vidéo indisponible (captureStream)	Video recording not available (captureStream)
Enregistrement vidéo : {}	Video recording: {}
{} — film de construction.webm	{} — construction movie.webm
Arrêter l'enregistrement	Stop recording
Dessous	Bottom
Côté droit	Right side
Côté gauche	Left side
Arrière	Back
Planche	Sheet
ConceptCAD — Plan	ConceptCAD — Drawing
maillage (perspective)	mesh (perspective)
la pièce a changé	the part changed
repère de la timeline déplacé	timeline marker moved
fonction sautée	feature skipped
lecture STEP	STEP reading
corps montrés ou cachés	bodies shown or hidden
en plus	extra
forme exacte {}prête (corps {})	exact shape {}ready (body {})
pas encore	not yet
maillage du corps {} différent ({} → {})	mesh of body {} different ({} → {})
vues du fichier non reprises : {}	views from the file not reused: {}
empreinte différente	different fingerprint
vue {} absente du fichier	view {} missing from the file
réglage de la vue {} changé	setting of view {} changed
pas de vues enregistrées dans le fichier	no views saved in the file
vues du fichier faites par une version plus ancienne du calcul	views in the file made by an older version of the calculation
Préparation des pièces de l'assemblage	Preparing the assembly parts
Mise à jour du plan… ({} vue{} sur {} cœur{})	Updating the drawing… ({} view{} on {} core{})
nouvelle vue	new view
DXF : aucun élément géométrique lisible dans « {} »	DXF: no readable geometric element in “{}”
ignorés : {}	ignored: {}
cotes du DXF	DXF dimensions
DXF « {} » importé : {} élément(s), {} × {} mm{}	DXF “{}” imported: {} element(s), {} × {} mm{}
{} cote(s) reprise(s) en cotes du plan	{} dimension(s) converted to drawing dimensions
{} non reprise(s))	{} not converted)
cette pièce n'existe plus dans la tôlerie	this part no longer exists in the sheet metal
Déplié {}	Flat pattern {}
Déplié impossible : {}	Flat pattern impossible: {}
Planche du déplié, à jour	Flat pattern sheet, up to date
Déplié ajouté : {} × {} mm. Il suit la pièce	Flat pattern added: {} × {} mm. It follows the part
Déplié non mis à jour : {}	Flat pattern not updated: {}
DXF remplacé	DXF replaced
DXF de la vue remplacé par « {} » ({} élément(s)){}. Les cotes gardent leurs n° d'éléments	View DXF replaced by “{}” ({} element(s)){}. Dimensions keep their element numbers
Projection inconnue : {}	Unknown projection: {}
Sélectionnez d'abord la vue mère à projeter	Select the parent view to project first
placement vue projetée	projected view placement
Vue projetée « {} » ({}) — 1er angle, alignée sur la mère	Projected view “{}” ({}) — first angle, aligned to the parent
échelle	scale
Échelle {} — {} vue(s) liée(s) (projections, coupes) à la même échelle que la vue mère	Scale {} — {} linked view(s) (projections, sections) at the same scale as the parent view
orientation de vue	view orientation
placement des projections	projection placement
Vue « {} » : orientation {} — projections mises à jour	View “{}”: orientation {} — projections updated
rotation de vue ↺ 90°	view rotation ↺ 90°
rotation de vue ↻ 90°	view rotation ↻ 90°
Vue « {} » tournée de 90° {}	View “{}” rotated 90° {}
à gauche (↺)	counterclockwise (↺)
à droite (↻)	clockwise (↻)
{} au total	{} in total
orientation d'origine	original orientation
Sélectionnez une FACE inclinée dans la 3D, puis retentez « Auxiliaire »	Select an inclined FACE in 3D, then try “Auxiliary” again
Normale de face illisible — retentez après sélection	Face normal unreadable — try again after selecting
placement vue auxiliaire	auxiliary view placement
Vue auxiliaire « {} » créée — direction de la face sélectionnée	Auxiliary view “{}” created — direction of the selected face
Sélectionnez d'abord la vue parente de la coupe	Select the section's parent view first
Coupe : cliquez les DEUX points de la ligne de coupe sur la vue « {} »	Section: click the TWO points of the section line on view “{}”
Coupe : les deux points sont confondus	Section: the two points coincide
Coupe {}-{} posée — glisser contraint sur sa ligne de rappel. Tirer sur la ligne de coupe la brise jusqu'au centre / à la ligne visé(e)	Section {}-{} placed — drag constrained to its reference line. Pulling on the section line breaks it up to the targeted center / line
Coupe : la ligne est parallèle au regard	Section: the line is parallel to the viewing direction
placement vue en coupe	section view placement
Coupe {}-{} créée	Section {}-{} created
Sélectionnez d'abord la vue parente du détail	Select the detail's parent view first
Détail : cliquez le CENTRE du cercle de détail, puis le rayon	Detail: click the CENTER of the detail circle, then the radius
placement vue de détail	detail view placement
Détail {} ({} Ø) créé	Detail {} (Ø {}) created
Ø du détail	Detail Ø
Détail {} : Ø {} mm	Detail {}: Ø {} mm
suppression de vue	view deletion
rejeu des vues	views replay
nouvelle planche	new sheet
duplication de planche	sheet duplication
Il faut garder au moins une planche	At least one sheet must be kept
Supprimer « {} » et toutes ses vues	Delete “{}” and all its views
suppression de planche	sheet deletion
sombre (écran seulement — export et impression sur papier blanc)	dark (screen only — export and printing on white paper)
ÉCHELLE	SCALE
DESSINÉ PAR	DRAWN BY
MATIÈRE	MATERIAL
TOL. GÉNÉRALES	GEN. TOL.
Perçages : rien à coter (aucun perçage vu de bout{}, ou déjà cotés)	Holes: nothing to dimension (no hole seen end-on{}, or already dimensioned)
dans cette vue	in this view
cotes de perçage auto	auto hole dimensions
{} cote(s) de perçage posée(s) — glissez une étiquette pour l'ajuster	{} hole dimension(s) placed — drag a label to adjust it
Détail {}	Detail {}
Bulle : cliquez une pièce dans une vue « Assemblage »	Balloon: click a part in an “Assembly” view
Bulle : aucune pièce de l'assemblage sous le clic	Balloon: no assembly part under the click
Bulle : cette pièce n'est pas dans la nomenclature (niveau choisi)	Balloon: this part is not in the BOM (chosen level)
Bulle {} ({}) ajoutée — glissez-la pour la placer	Balloon {} ({}) added — drag it to place it
RÉFÉRENCE	REFERENCE
DÉSIGNATION	DESCRIPTION
Texte libre	Free text
Nom du projet	Project name
N° DE PLAN	DRAWING NO.
N° de plan	Drawing no.
ex. MF-0012	e.g. MF-0012
SOCIÉTÉ	COMPANY
Société	Company
Client	Customer
QUANTITÉ	QUANTITY
ex. 10	e.g. 10
Dessiné par	Drawn by
VÉRIFIÉ PAR	CHECKED BY
Vérifié par	Checked by
ex. EN AW-2017 / S235	e.g. EN AW-2017 / S235
ex. anodisation noire	e.g. black anodizing
TTH (thermique)	TTH (thermal)
ex. trempe + revenu 45 HRC	e.g. quench + temper 45 HRC
Tol. générales	Gen. tol.
ÉTAT DE SURFACE	SURFACE FINISH
État de surface	Surface finish
ex. Ra 1,6	e.g. Ra 1.6
Masse	Mass
ex. 0,35 kg	e.g. 0.35 kg
CHAMP PERSO	CUSTOM FIELD
RÉV	REV
Note appl	Appl. note
Vérifié	Checked
Approuvé	Approved
CuZn39Pb3 (laiton)	CuZn39Pb3 (brass)
Anodisation naturelle	Natural anodizing
Anodisation noire	Black anodizing
Anodisation dure	Hard anodizing
Zingage blanc	White zinc plating
Zingage noir	Black zinc plating
Nickelage chimique	Electroless nickel plating
Brunissage	Burnishing
Peinture époxy	Epoxy paint
Trempe + revenu	Quench + temper
Cémentation + trempe	Case hardening + quench
Nitruration	Nitriding
Recuit de détente	Stress relief annealing
Trempe par induction	Induction hardening
Ra 0,8	Ra 0.8
Ra 3,2	Ra 3.2
Ra 6,3	Ra 6.3
BON POUR FABRICATION	APPROVED FOR MANUFACTURING
Texte du filigrane (« / » pour passer à la ligne)	Watermark text (“/” for a new line)
suppression esquisse	sketch deletion
Fusionne 2 points	Merge 2 points
Ligne(s) horizontale(s), ou 2 points à même hauteur	Horizontal line(s), or 2 points at the same height
Ligne(s) verticale(s), ou 2 points alignés verticalement	Vertical line(s), or 2 points vertically aligned
Lignes parallèles à la première sélectionnée	Lines parallel to the first selected
Perpendic	Perpend
2 lignes perpendiculaires	2 perpendicular lines
Mêmes longueurs (lignes) ou mêmes rayons (cercles)	Equal lengths (lines) or equal radii (circles)
Point au milieu de la ligne	Point at line midpoint
Sur ligne	On line
Point(s) sur la ligne (prolongée)	Point(s) on the (extended) line
Sur cercle	On circle
Point(s) sur le cercle	Point(s) on the circle
Ligne tangente au cercle	Line tangent to circle
Concentrique	Concentric
Cercles de même centre	Circles with the same center
Bloque les points sélectionnés à leur position	Locks the selected points in position
Cote pilotante : 2 points, longueur d'une ligne, point↔ligne ou 2 lignes parallèles	Driving dimension: 2 points, line length, point↔line or 2 parallel lines
Dist. horiz	Horiz. dist
Cote pilotante horizontale (2 points ou une ligne)	Horizontal driving dimension (2 points or a line)
Dist. vert	Vert. dist
Cote pilotante verticale (2 points ou une ligne)	Vertical driving dimension (2 points or a line)
Cote pilotante de rayon	Radius driving dimension
Cote pilotante d'angle entre 2 lignes	Angle driving dimension between 2 lines
Rayons égaux	Equal radii
Distance horizontale	Horizontal distance
Distance verticale	Vertical distance
Contrainte « {} » : sélection inadaptée	Constraint “{}”: unsuitable selection
Contrainte « {} » refusée : incompatible ou redondante avec les contraintes existantes	Constraint “{}” rejected: incompatible or redundant with existing constraints
Contrainte « {} » posée	Constraint “{}” applied
cote pilotante	driving dimension
Valeur impossible avec les autres contraintes — non appliquée	Value not possible with the other constraints — not applied
suppression de la sélection	delete selection
Supprimé : {}	Deleted: {}
{} vue(s)	{} view(s)
{} cote(s)	{} dimension(s)
{} élément(s) d'esquisse	{} sketch element(s)
Aligner {} cote(s) : cliquez la cote de RÉFÉRENCE (Échap pour annuler)	Align {} dimension(s): click the REFERENCE dimension (Esc to cancel)
Supprimer toute la sélection (Suppr)	Delete the whole selection (Del)
Désélectionner	Deselect
Aligner sur une cote	Align to a dimension
Pose la ligne de chaque cote sélectionnée (parallèle) sur celle d'une cote de référence : cliquez-la ensuite	Places the line of each selected dimension (parallel) on that of a reference dimension: click it next
Cadre de gauche à droite : éléments entièrement dedans. De droite à gauche : tout ce qui touche le cadre. Maj : ajouter. Maj/Ctrl + clic sur une cote : l'ajoute ou la retire	Left-to-right window: elements fully inside. Right-to-left: everything touching the window. Shift: add. Shift/Ctrl + click on a dimension: adds or removes it
Projection : cliquez la vue mère	Projection: click the parent view
Projection : déplacez la souris autour de la vue (droite/gauche/dessus/dessous, diagonale = ISO) et cliquez. Échap termine	Projection: move the mouse around the view (right/left/top/bottom, diagonal = ISO) and click. Esc to finish
Coupe : cliquez le 1er point de la ligne de coupe sur une vue	Section: click the 1st point of the section line on a view
Coupe : cliquez le point suivant (Maj = sans alignement H/V) — ✓ / Entrée valide la ligne, ↶ / Retour arrière enlève le dernier point	Section: click the next point (Shift = no H/V alignment) — ✓ / Enter confirms the line, ↶ / Backspace removes the last point
Coupe : placez la vue — le côté de la souris donne le sens du regard. Échap annule	Section: place the view — the mouse side sets the viewing direction. Esc cancels
Détail : cliquez le centre de la zone à agrandir	Detail: click the center of the area to enlarge
Détail : cliquez pour fixer le rayon	Detail: click to set the radius
Détail : placez la vue de détail	Detail: place the detail view
Auxiliaire : cliquez une arête inclinée d'une vue	Auxiliary: click an inclined edge of a view
Auxiliaire : placez la vue de part ou d'autre de l'arête. Échap annule	Auxiliary: place the view on either side of the edge. Esc cancels
Coupe locale : cliquez dans une vue le 1er point de la forme	Local section: click the 1st point of the shape in a view
Coupe locale : points suivants de la forme — cliquez le 1er point ou Entrée pour la fermer (3 points au moins), Retour arrière enlève le dernier	Local section: next points of the shape — click the 1st point or Enter to close it (at least 3 points), Backspace removes the last
Coupe locale : cliquez l'arête de la vue qui place le plan de coupe (parallèle à la vue, à la profondeur de l'arête). Échap annule	Local section: click the view edge that places the section plane (parallel to the view, at the edge depth). Esc cancels
Commande annulée	Command canceled
Enlever le dernier point (Retour arrière)	Remove last point (Backspace)
Valider la ligne de coupe (Entrée)	Confirm section line (Enter)
Coupe : dernier point enlevé ({} restant{})	Section: last point removed ({} remaining{})
Coupe : il faut au moins 2 points	Section: at least 2 points are required
Coupe : la ligne doit finir par un tronçon parallèle au 1er — ajoutez un point (ou ↶)	Section: the line must end with a segment parallel to the 1st — add a point (or ↶)
Coupe locale : il faut au moins 3 points	Local section: at least 3 points are required
arête de la coupe locale	local section edge
coupe locale	local section
Coupe locale {} : plan à la profondeur de l'arête choisie — il la suit quand la pièce change	Local section {}: plane at the depth of the chosen edge — it follows it when the part changes
replacée	replaced
créée	created
suppression coupe locale	delete local section
Coupe locale supprimée (Ctrl+Z pour la rétablir)	Local section deleted (Ctrl+Z to restore it)
Coupe locale : 3 points au moins — Suppr supprime la coupe entière	Local section: at least 3 points — Del deletes the whole section
coupe locale : point retiré	local section: point removed
Coupe locale : point retiré	Local section: point removed
Coupe locale : tirez le point{} — Maj + clic retire un point, Suppr supprime la coupe	Local section: drag the point{} — Shift + click removes a point, Del deletes the section
Coupe locale sélectionnée : tirez ses points (ou la forme pour en ajouter un), Suppr la supprime, clic droit pour le menu	Local section selected: drag its points (or the shape to add one), Del deletes it, right-click for the menu
coupe locale : point ajouté	local section: point added
coupe locale : forme	local section: shape
Coupe locale : forme modifiée	Local section: shape modified
Retirer ce point	Remove this point
Arête du plan	Plane edge
Supprimer la coupe locale	Delete local section
Coupe locale n° {}	Local section #{}
Coupe locale : cliquez dans une vue	Local section: click in a view
Coupe locale : choisissez une vue orthogonale complète (pas une coupe, un détail, une vue DXF, oblique ou en perspective)	Local section: choose a complete orthogonal view (not a section, a detail, a DXF view, oblique or perspective)
Coupe locale : cliquez une arête de la pièce dans cette vue (projetée par le noyau exact)	Local section: click a part edge in this view (projected by the exact kernel)
Projection : cliquez sur une vue	Projection: click a view
Projection : éloignez la souris de la vue mère pour choisir le sens	Projection: move the mouse away from the parent view to choose the direction
Vue « {} » posée — autre projection, ou Échap	View “{}” placed — another projection, or Esc
Coupe : cliquez sur une vue (ou un trait d'axe)	Section: click a view (or a centerline)
Coupe : choisissez une vue complète (pas un détail)	Section: choose a complete view (not a detail)
Coupe : le tronçon doit avancer dans le sens du 1er	Section: the segment must go in the direction of the 1st
Coupe : tronçon trop court	Section: segment too short
Coupe : {} points — point suivant (à l'équerre), ✓ / Entrée valide, ↶ / Retour arrière	Section: {} points — next point (at right angle), ✓ / Enter confirms, ↶ / Backspace
Détail : cliquez dans une vue	Detail: click in a view
Détail : rayon trop petit	Detail: radius too small
Auxiliaire : cliquez une ARÊTE droite (inclinée) d'une vue	Auxiliary: click a straight (inclined) EDGE of a view
Vue auxiliaire « {} » posée, perpendiculaire à l'arête — glisser contraint sur sa ligne de rappel	Auxiliary view “{}” placed, perpendicular to the edge — dragging is constrained to its projection line
Standard (esquisse)	Standard (sketch)
cartouche en esquisse	title block in sketch
Édition du cartouche : outils Ligne, Rectangle, Cercle, Arc, Texte/Champ ; sélectionnez pour contraindre. Échap ou « Terminer » pour sortir	Title block editing: Line, Rectangle, Circle, Arc, Text/Field tools; select to constrain. Esc or “Finish” to exit
Cartouche enregistré sur la planche	Title block saved on the sheet
Cartouche de la planche	Sheet title block
Aucun cartouche à exporter	No title block to export
{} cartouche(s) exporté(s) : {}	{} title block(s) exported: {}
Fichier de cartouches illisible	Unreadable title block file
Ce fichier ne contient pas de cartouche ConceptCAD	This file does not contain a ConceptCAD title block
cartouche extérieur	external title block
Cartouche « {} » chargé et appliqué à la planche (ajouté à la bibliothèque)	Title block “{}” loaded and applied to the sheet (added to the library)
{} cartouche(s) chargé(s) dans la bibliothèque	{} title block(s) loaded into the library
hors série)	non-standard)
Hauteur des majuscules h, série ISO 3098 (rapport √2) — épaisseur du trait d'écriture ≈ h/10	Capital letter height h, ISO 3098 series (√2 ratio) — lettering line thickness ≈ h/10
Arrondi de la valeur affichée (0 = nombre entier). La pièce n'est pas modifiée	Rounding of the displayed value (0 = whole number). The part is not modified
Sélection / déplacement (Maj+clic : ajouter)	Select / move (Shift+click: add)
Ligne (enchaînée, Échap termine)	Line (chained, Esc ends)
Texte ou champ	Text or field
Zone du logo (2 coins)	Logo area (2 corners)
Glyphes H, V, ∥, ⊥, =, M	Glyphs H, V, ∥, ⊥, =, M
Cotes pilotantes (distances, rayons, angles)	Driving dimensions (distances, radii, angles)
Textes	Texts
Cotes et contraintes de placement des textes (sinon visibles à la sélection du texte)	Dimensions and placement constraints of the texts (otherwise visible when the text is selected)
{} : {} — un élément sélectionné garde les siennes	{}: {} — a selected element keeps its own
Hauteur h (mm)	Height h (mm)
Cartouche — esquisse	Title block — sketch
Esquisse de planche	Sheet sketch
Sélection ({})	Selection ({})
point du trait	line point
point du cercle	circle point
Lié à la vue ({})	Linked to the view ({})
trait d'axe)	centerline)
Détacher de la vue	Detach from view
esquisse : détacher de la vue	sketch: detach from view
Le point garde sa position mais ne suit plus la vue	The point keeps its position but no longer follows the view
Sélectionner cette cote	Select this dimension
Écrivez ce que vous voulez ; « / » passe à la ligne suivante (ex. BON POUR / FABRICATION)	Write whatever you want; “/” starts a new line (e.g. APPROVED FOR / MANUFACTURING)
Lignes	Lines
1 ligne	1 line
Tout le texte sur une seule ligne	All the text on a single line
2 lignes	2 lines
Texte trop long : coupé en deux lignes à l'espace le plus proche du milieu, lettres agrandies	Text too long: split in two lines at the space closest to the middle, enlarged letters
Nom du champ	Field name
Largeur maxi (mm)	Max width (mm)
Largeur maximale (mm) — 0 = libre ; au-delà, le texte est tronqué (…)	Maximum width (mm) — 0 = free; beyond it, the text is truncated (…)
Graisse	Weight
Texte maigre	Light text
Texte gras	Bold text
Ancrage	Anchor
début	start
Inclinaison du texte en degrés, sens inverse des aiguilles d'une montre (0 = horizontal)	Text angle in degrees, counterclockwise (0 = horizontal)
Diagonale	Diagonal
Taille h (mm)	Size h (mm)
Hauteur des lettres sur la planche (mm), libre	Letter height on the sheet (mm), free
Taille qui couvre les deux tiers de la planche dans cette direction	Size that covers two thirds of the sheet in this direction
Rouge	Red
Noir	Black
Opacité	Opacity
Cotes pilotantes	Driving dimensions
Supprimer la sélection (Suppr)	Delete selection (Del)
Terminer l'édition du cartouche	Finish title block editing
Maj+clic : ajouter à la sélection. Glisser un point ou un trait : l'esquisse suit ses contraintes. Une cote se pose à la valeur actuelle, puis se modifie ici	Shift+click: add to selection. Drag a point or a line: the sketch follows its constraints. A dimension is placed at the current value, then edited here
Style des nouveaux éléments	Style of new elements
style du trait	line style
Épais	Thick
Trait {} de la planche (réglages « Traits »)	Sheet {} line (“Lines” settings)
épais	thick
Épaisseur libre en mm papier — vide : Fin / Épais	Free thickness in paper mm — empty: Thin / Thick
Continu	Continuous
Interrompu	Dashed
Mixte	Chain
Trait interrompu (caché)	Dashed line (hidden)
Trait mixte (axe)	Chain line (center)
Trait continu	Continuous line
Élément de construction : pointillé en édition, invisible sur la planche, à l'impression et à l'export	Construction element: dotted while editing, invisible on the sheet, when printing and exporting
Couleur du trait (et des textes) — gardée à l'export PDF / SVG en mode « Couleur »	Line (and text) color — kept in PDF / SVG export in “Color” mode
Couleur du thème (encre de la planche)	Theme color (sheet ink)
Édition du cartouche	Title block editing
Origine (croix) = coin bas-droit intérieur du cadre : le cartouche garde ses cotes sur tous les formats. Hauteur actuelle : {} mm, largeur : {} mm	Origin (cross) = inner bottom-right corner of the frame: the title block keeps its dimensions on all sizes. Current height: {} mm, width: {} mm
{} contrainte(s), {} élément(s). Cliquez un élément pour le contraindre ; les champs ({MATIÈRE}, {TTS}, {TTH}…) prennent les valeurs de la planche	{} constraint(s), {} element(s). Click an element to constrain it; fields ({MATIÈRE}, {TTS}, {TTH}…) take the sheet values
Quitter l'édition (Échap)	Exit editing (Esc)
Repartir du Standard	Start over from Standard
Remplacer le cartouche par le modèle Standard (annulable)	Replace the title block with the Standard template (undoable)
cartouche standard	standard title block
Recrée l'esquisse du cartouche Standard	Recreates the Standard title block sketch
Écran (fin)	Screen (thin)
ISO 128 — 0,7 / 0,35	ISO 128 — 0.7 / 0.35
ISO 128 — 0,5 / 0,25	ISO 128 — 0.5 / 0.25
format manuel	manual size
Nom de la planche	Sheet name
renommer planche	rename sheet
Réglages du plan enregistrés par défaut : repris à chaque session et par chaque nouveau plan	Drawing settings saved as default: used in each session and by each new drawing
Réglages par défaut : enregistrement impossible	Default settings: cannot save
{} - paramètres plan.mfplan	{} - drawing settings.mfplan
Paramètres plan exportés : {}	Drawing settings exported: {}
Fichier de paramètres illisible	Unreadable settings file
Ce fichier ne contient pas de paramètres plan ConceptCAD	This file does not contain ConceptCAD drawing settings
Paramètres plan importés{} — appliqués à ce projet et à la session	Drawing settings imported{} — applied to this project and to the session
{} cartouche(s) dans la bibliothèque)	{} title block(s) in the library)
DÉTAIL {} ({})	DETAIL {} ({})
Usage général (ISO 128-50)	General use (ISO 128-50)
Acier — traits doubles	Steel — double lines
Cuivre, bronze — trait + tireté	Copper, bronze — line + dashed
Alliages légers — quadrillé	Light alloys — grid
Plastique, caoutchouc — tireté	Plastic, rubber — dashed
Plein (section mince)	Solid (thin section)
Hachures des coupes	Section hatching
Motif	Pattern
couleur du thème	theme color
Une hachure par pièce (angle alterné)	One hatch per part (alternating angle)
Hachures : {} — toutes les coupes	Hatching: {} — all sections
{}° · échelle {}	{}° · scale {}
Ø{} déb	Ø{} thru
Fraisure Ø{} x {}°	Countersink Ø{} x {}°
Entrée : valider · Maj + Entrée : nouvelle ligne · Échap : annuler	Enter: confirm · Shift + Enter: new line · Esc: cancel
texte de note	note text
Ordonnées : cliquez dans une vue	Ordinates: click in a view
accrochage {}, clic droit pour changer	snap {}, right-click to change
clic droit : accrochage	right-click: snap
cotation d'ordonnées	ordinate dimensioning
Ordonnées {} : origine « 0 » posée — cliquez les points à coter (Maj + clic : cote de référence){} (Entrée ou Échap pour terminer)	Ordinates {}: “0” origin placed — click the points to dimension (Shift + click: reference dimension){} (Enter or Esc to finish)
Ordonnées : les points doivent être dans la vue de l'origine	Ordinates: the points must be in the origin view
point d'ordonnée de référence	reference ordinate point
point d'ordonnée	ordinate point
Ordonnées {} : {} point(s){} (Entrée ou Échap pour terminer)	Ordinates {}: {} point(s){} (Enter or Esc to finish)
le dernier en cote de référence	the last as reference dimension
point d'ordonnée supprimé	ordinate point deleted
Point d'ordonnée supprimé ({} restant(s))	Ordinate point deleted ({} remaining)
cote d'ordonnée de référence	reference ordinate dimension
cote d'ordonnée normale	normal ordinate dimension
Cote de référence : la valeur s'écrit entre parenthèses	Reference dimension: the value is written in parentheses
Cote normale : sans parenthèses	Normal dimension: without parentheses
Origine « 0 » : elle ne peut pas être une cote de référence	“0” origin: it cannot be a reference dimension
Cote d'ordonnée {}	Ordinate dimension {}
{}Cote de référence (entre parenthèses)	{}Reference dimension (in parentheses)
Supprimer ce point	Delete this point
Cet oblong a déjà ses 2 centres et son axe	This slot already has its 2 centers and its axis
axe d'oblong	slot axis
Oblong : 2 centres et axe créés (ils suivent le modèle) — cotez depuis ces centres	Slot: 2 centers and axis created (they follow the model) — dimension from these centers
Cet oblong en arc a déjà son axe et ses centres	This arc slot already has its axis and centers
axe d'oblong en arc	arc slot axis
Oblong en arc : axe courbe, centre de l'arc et centres des bouts créés (ils suivent le modèle)	Arc slot: curved axis, arc center and end centers created (they follow the model)
Coaxialité, concentricité	Coaxiality, concentricity
Battement	Runout
maximum de matière	maximum material
minimum de matière	least material
exigence de l'enveloppe	envelope requirement
zone de tolérance projetée	projected tolerance zone
état libre	free state
CZ zone commune	CZ common zone
Tolérance : {} cadres empilés au plus	Tolerance: {} stacked frames at most
cadre de tolérance empilé	stacked tolerance frame
{}ᵉ cadre ajouté sous le précédent — réglez-le dans le panneau	{}th frame added below the previous one — set it in the panel
Ajouter un cadre en dessous ({}ᵉ)	Add a frame below ({}th)
Supprimer ce cadre{}	Delete this frame{}
et ceux du dessous)	and those below)
suppression tolérance	delete tolerance
Tolérance géométrique{}	Geometric tolerance{}
tolérance géométrique	geometric tolerance
référence {}	datum {}
Rugosité posée — paramètre, valeur et symbole dans le panneau. Cliquez une autre arête pour la suivante	Roughness placed — parameter, value and symbol in the panel. Click another edge for the next one
Cadre posé — réglez le symbole, la valeur et les références dans le panneau	Frame placed — set the symbol, value and datums in the panel
Référence {} posée — la suivante sera {}	Datum {} placed — the next one will be {}
Cette cote a déjà un cadre de tolérance	This dimension already has a tolerance frame
Cette cote porte déjà une référence	This dimension already carries a datum
tolérance sur une cote	tolerance on a dimension
référence {} sur une cote	datum {} on a dimension
Cadre placé sous la cote (il la suit) — réglez-le dans le panneau	Frame placed under the dimension (it follows it) — set it in the panel
Référence {} sur la cote : l'axe ou le plan médian de l'élément coté	Datum {} on the dimension: the axis or median plane of the dimensioned feature
Rugosité : cliquez l'arête de la surface, puis le côté où poser le symbole (hors matière)	Roughness: click the edge of the surface, then the side where to place the symbol (outside the material)
Tolérance : cliquez une arête (pointe de la flèche) ou une cote	Tolerance: click an edge (arrow tip) or a dimension
Référence : cliquez une arête ou une cote	Datum: click an edge or a dimension
Rugosité : déplacez la souris du côté hors matière de l'arête et cliquez (loin de l'arête : ligne de repère) — Échap annule	Roughness: move the mouse to the outside-material side of the edge and click (far from the edge: leader line) — Esc cancels
Tolérance : cliquez pour placer le cadre (Échap annule)	Tolerance: click to place the frame (Esc cancels)
Référence {} : cliquez pour placer la lettre (Échap annule)	Datum {}: click to place the letter (Esc cancels)
Tolérance géométrique (ISO 1101)	Geometric tolerance (ISO 1101)
Référence (ISO 5459)	Datum (ISO 5459)
Accroché à une cote : {}	Snapped to a dimension: {}
le cadre reste sous sa valeur	the frame stays under its value
le triangle prolonge sa ligne de cote	the triangle extends its dimension line
La cote porteuse a été supprimée	The carrying dimension was deleted
Cadre {} / {} de la pile — glisser un cadre déplace toute la pile	Frame {} / {} of the stack — dragging a frame moves the whole stack
lettre de référence	datum letter
La lettre {} sert déjà à une autre référence	The letter {} is already used for another datum
ISO 5459 déconseille I, O et Q (confondus avec 1 et 0)	ISO 5459 advises against I, O and Q (confused with 1 and 0)
symbole de tolérance	tolerance symbol
zone cylindrique Ø	cylindrical zone Ø
valeur de tolérance	tolerance value
Tolérance (mm)	Tolerance (mm)
référence du cadre	frame datum
{} référence	{} datum
{} : une référence est obligatoire (ISO 1101)	{}: a datum is required (ISO 1101)
Référence {} absente du plan : posez-la avec l'outil Référence	Datum {} missing from the drawing: place it with the Datum tool
Tolérance de forme : pas de référence	Form tolerance: no datum
Cadre en dessous ({}ᵉ)	Frame below ({}th)
Empiler un autre cadre de tolérance sous celui-ci (3 au plus)	Stack another tolerance frame under this one (3 at most)
Enlèvement de matière exigé (usinage)	Material removal required (machining)
Enlèvement de matière interdit	Material removal prohibited
État de surface (rugosité)	Surface finish (roughness)
paramètre de rugosité	roughness parameter
valeur de rugosité	roughness value
Valeur (µm)	Value (µm)
procédé	process
Symbole	Symbol
procédé de fabrication	manufacturing process
Procédé (facultatif)	Process (optional)
ligne de repère	leader line
Ligne de repère	Leader line
{}Le symbole se tient du côté de l'arête où vous l'avez posé (hors matière) ; glissez-le de l'autre côté pour le retourner, ou loin de l'arête pour une ligne de repère. La valeur se lit du bas ou de la droite du plan	{}The symbol stays on the side of the edge where you placed it (outside the material); drag it to the other side to flip it, or away from the edge for a leader line. The value reads from the bottom or the right of the drawing
Symbole porté par une ligne de repère : de ce côté de l'arête il se lirait à l'envers (ou il a été éloigné de l'arête)	Symbol carried by a leader line: on this side of the edge it would read upside down (or it was moved away from the edge)
suppression rugosité	delete roughness
Ajuster : cliquez le tronçon de ligne à retirer	Trim: click the line segment to remove
Ajuster : tronçon retiré	Trim: segment removed
Ajuster : aucune intersection — ligne entière retirée	Trim: no intersection — whole line removed
Écart entre cotes : {} mm (aucune cote 3D sur la planche)	Gap between dimensions: {} mm (no 3D dimension on the sheet)
cotes 3D rangées	3D dimensions arranged
{} cote(s) 3D rangée(s), écart {} mm	{} 3D dimension(s) arranged, gap {} mm
Cotes 3D : la pièce n'en a aucune (onglet CAO, outil Cote 3D)	3D dimensions: the part has none (CAD tab, 3D Dimension tool)
dans la vue {}	in view {}
{} déjà dans une autre vue (une cote ne va que dans une vue)	{} already in another view (a dimension goes in one view only)
Cotes 3D{} : aucune à reprendre{}	3D dimensions{}: none to retrieve{}
{} ne se lisent pas en vraie grandeur {}	{} cannot be read in true size {}
dans les vues de la planche	in the sheet views
déjà reprises)	already retrieved)
cotes 3D reprises	3D dimensions retrieved
{} ne s'y lisent pas en vraie grandeur	{} cannot be read in true size there
{} Ø répété(s) déjà indiqué(s) (« n× »)	{} repeated Ø already indicated (“n×”)
de cette vue (les autres vues ne bougent pas)	of this view (the other views do not change)
Cotes 3D : aucune {}	3D dimensions: none {}
sur la planche	on the sheet
cotes 3D retirées	3D dimensions removed
{} cote(s) 3D retirée(s){}. « Cotes 3D » les remet	{} 3D dimension(s) removed{}. “3D Dimensions” brings them back
de la vue {} (les autres vues gardent les leurs)	of view {} (the other views keep theirs)
Cotes 3D manquantes dans cette vue	Missing 3D dimensions in this view
Cotes 3D dans cette vue	3D dimensions in this view
Retirer les cotes 3D de cette vue ({})	Remove the 3D dimensions from this view ({})
Glissez ce bout sur une arête, un cercle ou un axe : la cote s'y raccroche. Lâché ailleurs : rien ne change	Drag this end onto an edge, a circle or an axis: the dimension attaches to it. Released elsewhere: nothing changes
Déposez le bout sur une arête, un cercle ou un axe	Drop the end on an edge, a circle or an axis
Le bout reste dans sa vue : déposez-le sur un élément de la même vue	The end stays in its view: drop it on an element of the same view
Déposez la cotation sur un cercle ou un trait de perçage	Drop the dimensioning on a circle or a hole line
Déposez la cote sur un cercle ou un arc	Drop the dimension on a circle or an arc
Ce n'est pas un perçage : la cotation de perçage reste où elle était	This is not a hole: the hole dimensioning stays where it was
Une longueur se pose sur une arête droite	A length goes on a straight edge
Un angle se pose sur une arête droite ou un axe	An angle goes on a straight edge or an axis
Relâchez : la cote se raccroche ici	Release: the dimension reattaches here
cote réattribuée	dimension reassigned
Cote raccrochée{}	Dimension reattached{}
un autre bout vise encore un élément disparu)	another end still targets a missing element)
Rien n'a changé	Nothing changed
Ordonnées : cliquez les points à AJOUTER au groupe sélectionné (Entrée ou Échap pour terminer)	Ordinates: click the points to ADD to the selected group (Enter or Esc to finish)
2 entités — cliquez pour poser la cote (clic droit : R/Ø, Échap annule)	2 entities — click to place the dimension (right-click: R/Ø, Esc cancels)
Cote : cliquez une 2ᵉ entité ou posez la cote (clic droit : R/Ø, Échap annule)	Dimension: click a 2nd entity or place the dimension (right-click: R/Ø, Esc cancels)
Cote : sélectionnez 1 arête/cercle (ou 2 pour angle/entraxe)	Dimension: select 1 edge/circle (or 2 for angle/center distance)
Perçage : cliquez pour placer l'étiquette (Échap annule)	Hole: click to place the label (Esc cancels)
Perçage : ce tracé ne correspond pas à une fonction Perçage	Hole: this outline does not match a Hole feature
Sélection : clic = entité · clic sur cote = la déplacer · glisser = déplacer la vue · Suppr = effacer	Select: click = entity · click on dimension = move it · drag = move the view · Del = delete
Ligne : cliquez le départ, puis l'arrivée (snap auto). Échap pour annuler	Line: click the start, then the end (auto snap). Esc to cancel
Rectangle : clic 1 = coin, clic 2 = opposé	Rectangle: click 1 = corner, click 2 = opposite
Cercle : centre + un point du rayon	Circle: center + a point on the radius
Arc 3 points : centre, départ, arrivée	3-point arc: center, start, end
Point : cliquez pour placer	Point: click to place
Ajuster : cliquez le tronçon à couper entre 2 intersections	Trim: click the segment to cut between 2 intersections
Cote : cliquez une arête/cercle · 2ᵉ entité pour distance/angle · cliquez pour poser · clic droit : accrochage (extrémité, milieu, extrême X/Y, intersection)	Dimension: click an edge/circle · 2nd entity for distance/angle · click to place · right-click: snap (endpoint, midpoint, X/Y extreme, intersection)
Perçage : cliquez le trou, de bout (cercle) ou de côté (paroi, axe, fond), puis posez l'étiquette	Hole: click the hole, end-on (circle) or from the side (wall, axis, bottom), then place the label
Axes : cliquez un trou, un cercle, un arc, un oblong ou le contour d'une forme de révolution (ou Alignement / Cercle / Libre dans le panneau)	Axes: click a hole, a circle, an arc, a slot or the outline of a revolved shape (or Alignment / Circle / Free in the panel)
Coupe : 2 clics sur la ligne de coupe	Section: 2 clicks on the section line
Détail : centre + rayon	Detail: center + radius
Tolérance : cliquez une arête (pointe de la flèche) puis placez le cadre — ou cliquez une cote pour mettre le cadre sous sa valeur	Tolerance: click an edge (arrow tip) then place the frame — or click a dimension to put the frame under its value
Rugosité : cliquez l'arête de la surface, puis le côté hors matière où poser le symbole (loin de l'arête : ligne de repère)	Roughness: click the edge of the surface, then the outside-material side where to place the symbol (far from the edge: leader line)
Référence {} : cliquez une arête puis placez la lettre — ou cliquez une cote (axe ou plan médian de l'élément coté)	Datum {}: click an edge then place the letter — or click a dimension (axis or median plane of the dimensioned feature)
Alignement : {} trou(s) sélectionné(s) — cliquez encore ou Entrée pour créer	Alignment: {} hole(s) selected — click more or Enter to create
Cercle de perçage : {} trou(s) sélectionné(s) — cliquez encore ou Entrée pour créer	Bolt circle: {} hole(s) selected — click more or Enter to create
Axe libre : cliquez le départ puis l'arrivée	Free axis: click the start then the end
Axe de symétrie : cliquez la 2ᵉ droite	Symmetry axis: click the 2nd line
Axe de symétrie : cliquez 2 droites (parallèles : axe médian ; sécantes : bissectrice)	Symmetry axis: click 2 lines (parallel: median axis; intersecting: bisector)
Axe : cliquez un trou, un cercle, un arc, un oblong ou le contour d'une forme de révolution	Axis: click a hole, a circle, an arc, a slot or the outline of a revolved shape
Axe : vue introuvable	Axis: view not found
Axe : sélectionnez les trous dans la même vue	Axis: select the holes in the same view
Alignement : sélectionnez au moins 2 trous	Alignment: select at least 2 holes
Alignement : les centres ne sont pas alignés	Alignment: the centers are not aligned
axe aligné	aligned axis
Axe commun créé sur {} trous	Common axis created on {} holes
Cercle de perçage : sélectionnez au moins 3 trous	Bolt circle: select at least 3 holes
Cercle de perçage : les centres ne sont pas sur un même cercle	Bolt circle: the centers are not on the same circle
cercle de perçage	bolt circle
Cercle de perçage créé sur {} trous	Bolt circle created on {} holes
Axe libre : points confondus	Free axis: coincident points
axe libre	free axis
Axe libre créé	Free axis created
Axe de symétrie : cliquez une droite d'une vue	Symmetry axis: click a line in a view
Axe de symétrie : les 2 droites doivent être dans la même vue	Symmetry axis: the 2 lines must be in the same view
Axe de symétrie : cliquez une AUTRE droite	Symmetry axis: click ANOTHER line
Axe de symétrie : droites dégénérées	Symmetry axis: degenerate lines
axe de symétrie	symmetry axis
Axe de symétrie créé — tirez ses extrémités pour l'allonger	Symmetry axis created — drag its ends to extend it
Axe libre : cliquez dans une vue	Free axis: click in a view
Axe libre : cliquez le 2ᵉ point	Free axis: click the 2nd point
Axe libre : les 2 points doivent être dans la même vue	Free axis: the 2 points must be in the same view
Axe : cliquez un cercle, un arc, un oblong ou le contour d'une forme de révolution	Axis: click a circle, an arc, a slot or the outline of a revolved shape
axe de perçage	hole axis
Axe de trou créé	Hole axis created
Axe créé{}	Axis created{}
sur la forme de révolution (suit le modèle)	on the revolved shape (follows the model)
sur le cercle	on the circle
Cassure : glissez pour dégager la valeur (Ctrl + clic sans glisser : la retire)	Break: drag to clear the value (Ctrl + click without dragging: removes it)
Planche entière	Whole sheet
Aligner : cliquez une COTE de référence (Échap pour annuler)	Align: click a reference DIMENSION (Esc to cancel)
alignement de cotes	dimension alignment
{} cote(s) alignée(s) sur la référence{}	{} dimension(s) aligned to the reference{}
{} ignorée(s) (non parallèle(s))	{} ignored (not parallel)
Aligner : aucune cote parallèle à la référence	Align: no dimension parallel to the reference
{} cote(s) sélectionnée(s)	{} dimension(s) selected
Détail {} : glissez la lettre où vous voulez	Detail {}: drag the letter wherever you want
Détail {} : tirez le bord du cercle pour changer son Ø	Detail {}: drag the circle edge to change its Ø
ligne de coupe : brisure retirée	section line: bend removed
Ligne de coupe {} : brisure retirée	Section line {}: bend removed
Ligne de coupe : aucune brisure à retirer	Section line: no bend to remove
bulle ajoutée	balloon added
Coupe : cliquez sur la vue parente	Section: click the parent view
Coupe : 2ᵉ point de la ligne de coupe	Section: 2nd point of the section line
Détail : cliquez sur la vue parente	Detail: click the parent view
Détail : cliquez un 2ᵉ point pour le rayon	Detail: click a 2nd point for the radius
Perçage : cliquez un trou, vu de bout (cercle, arc) ou de côté (paroi, axe, fond)	Hole: click a hole, seen end-on (circle, arc) or from the side (wall, axis, bottom)
Note : cliquez la pointe de la flèche dans une vue	Note: click the arrow tip in a view
Note : cliquez pour placer le texte (Échap annule)	Note: click to place the text (Esc cancels)
Ligne : cliquez le point suivant	Line: click the next point
Cliquez le 2ᵉ point	Click the 2nd point
Ligne enchaînée — clic suivant, ou Échap / clic droit pour terminer	Chained line — next click, or Esc / right-click to finish
Arc : cliquez le point d'arrivée	Arc: click the end point
zone logo	logo area
Plan : déplacement esquisse	Drawing: sketch move
Élément tenu par ses cotes ou ses fixations : modifiez la cote (sélectionnez-la) pour le déplacer	Element held by its dimensions or fixings: edit the dimension (select it) to move it
Ligne de coupe {} : marche déplacée	Section line {}: step moved
Ligne de coupe {} : {}	Section line {}: {}
accrochée {}	snapped {}
au centre du perçage	to the hole center
au trait d'axe	to the centerline
à l'arête	to the edge
position libre (aucun centre ni ligne visé)	free position (no center or line targeted)
relâchez pour briser (Ctrl)	release to bend (Ctrl)
tronçon déplacé	segment moved
Plan : flèche de coupe	Drawing: section arrow
Flèche de coupe {} : décalage {} mm le long du trait	Section arrow {}: offset {} mm along the line
Plan : lettre de détail	Drawing: detail letter
Détail {} : Ø {} mm — relâchez pour valider	Detail {}: Ø {} mm — release to confirm
Plan : bulle	Drawing: balloon
Plan : titre de vue	Drawing: view title
Titre de vue : {}, écart {} mm (centré sur l'axe de la vue)	View title: {}, gap {} mm (centered on the view axis)
Plan : déplacement vue	Drawing: view move
Plan : longueur axe	Drawing: axis length
Plan : déplacement cote	Drawing: dimension move
longueur axe	axis length
cassure d'ordonnée	ordinate break
déplacement cote	dimension move
cassure retirée	break removed
Cassure retirée	Break removed
ligne de coupe : brisure	section line: bend
Ligne de coupe {} : brisure ajoutée — tirez le morceau pour le placer	Section line {}: bend added — drag the piece to place it
Ligne de coupe : rien à briser ici	Section line: nothing to bend here
ligne de coupe : marche	section line: step
ligne de coupe : tronçon	section line: segment
flèche de coupe	section arrow
titre de vue	view title
lettre de détail	detail letter
{} : {} élément(s) ajouté(s) à la sélection	{}: {} element(s) added to the selection
Fenêtre	Window
déplacement esquisse	sketch move
déplacement vue	view move
Texte de cote (vide = calculé)	Dimension text (empty = calculated)
texte cote	dimension text
Libellé de la vue	View label
libellé vue	view label
Cotation d'ordonnées terminée	Ordinate dimensioning finished
Bulle terminé	Balloon finished
Alignement annulé	Alignment canceled
suppression bulle	delete balloon
suppression cote	delete dimension
suppression axe	delete axis
Sélection vide	Empty selection
trait normal	normal line
{} élément(s) {}	{} element(s) {}
en construction (invisibles hors édition)	in construction (invisible outside editing)
angle rentrant	reflex angle
angle saillant	convex angle
Angle rentrant (360° − θ) — double-clic pour revenir	Reflex angle (360° − θ) — double-click to go back
Angle saillant	Convex angle
sens des flèches	arrow direction
Flèches vers l'extérieur	Arrows outside
Flèches vers l'intérieur	Arrows inside
{} : cliquez pour poser	{}: click to place
Cote R	R dimension
{} — clic droit pour passer en {}	{} — right-click to switch to {}
Cote Ø à une flèche	Single-arrow Ø dimension
Cote Ø complète	Full Ø dimension
Cote horizontale (X)	Horizontal dimension (X)
Cote verticale (Y)	Vertical dimension (Y)
Cote alignée	Aligned dimension
{} — clic droit pour changer l'orientation	{} — right-click to change the orientation
Cote en cours	Dimension in progress
Accrochage	Snap
Rayon (R)	Radius (R)
Diamètre (Ø)	Diameter (Ø)
Ø complet (2 flèches)	Full Ø (2 arrows)
Ø à une flèche (comme R)	Single-arrow Ø (like R)
Alignée (A)	Aligned (A)
Horizontale (X)	Horizontal (X)
Verticale (Y)	Vertical (Y)
Flèches intérieures	Inside arrows
Flèches extérieures	Outside arrows
Retirer les cotes « = »	Remove “=” dimensions
Cotes d'égalité « = » de part et d'autre de l'axe	Equality “=” dimensions on both sides of the axis
Tracé terminé	Outline finished
Cote : cette entité ne peut pas être cotée seule	Dimension: this entity cannot be dimensioned alone
{} : cliquez une 2ᵉ entité ou posez la cote (Échap annule)	{}: click a 2nd entity or place the dimension (Esc cancels)
Cote : ces 2 entités ne peuvent pas être cotées ensemble	Dimension: these 2 entities cannot be dimensioned together
2 entités — cliquez pour poser la cote (clic droit : R/Ø)	2 entities — click to place the dimension (right-click: R/Ø)
2 entités maximum pour une cote	2 entities maximum for a dimension
Sélection : {} entité(s) — bouton Cote pour coter	Selection: {} entity(ies) — Dimension button to dimension
Cote annulée : vue supprimée	Dimension canceled: view deleted
Cote posée — glissez n'importe quel trait rouge ou l'étiquette pour la déplacer	Dimension placed — drag any red line or the label to move it
Distance : cliquez le 2ᵉ point (accrochage {}, clic droit pour changer)	Distance: click the 2nd point (snap {}, right-click to change)
Cote : cliquez une arête ou un cercle projeté	Dimension: click a projected edge or circle
Distance : cliquez le 2ᵉ point	Distance: click the 2nd point
Distance : les 2 points doivent être dans la même vue	Distance: the 2 points must be in the same view
Distance : encore un clic pour placer la cote	Distance: one more click to place the dimension
cote distance	distance dimension
cote angle	angle dimension
Cote angulaire posée	Angular dimension placed
cote longueur	length dimension
Point extrême suivant X	Extreme point along X
Point extrême suivant Y	Extreme point along Y
Intersection (même prolongée)	Intersection (even extended)
les points à coter	the points to dimension
l'origine « 0 »	the “0” origin
Ordonnées — intersection : cliquez une ligne ou un cercle, puis une 2ᵉ ; leur croisement donne {} (clic droit pour changer)	Ordinates — intersection: click a line or a circle, then a 2nd; their crossing gives {} (right-click to change)
Ordonnées — accrochage {} : cliquez {} (clic droit pour changer)	Ordinates — snap {}: click {} (right-click to change)
Ordonnées — accrochage automatique	Ordinates — automatic snap
Intersection ({} point) : cliquez une ligne ou un cercle, puis une 2ᵉ (clic droit pour changer)	Intersection ({} point): click a line or a circle, then a 2nd (right-click to change)
Accrochage {} : cliquez le {} point{} (clic droit pour changer)	Snap {}: click the {} point{} (right-click to change)
cote perpendiculaire à la droite)	dimension perpendicular to the line)
Accrochage automatique	Automatic snap
Accrochage {} : aucun point sous le curseur	Snap {}: no point under the cursor
Intersection : cliquez une ligne ou un cercle	Intersection: click a line or a circle
Intersection : cliquez la 2ᵉ ligne ou le cercle (Échap annule l'intersection)	Intersection: click the 2nd line or the circle (Esc cancels the intersection)
Intersection : les 2 entités doivent être dans la même vue	Intersection: the 2 entities must be in the same view
Intersection : cliquez une AUTRE ligne ou un cercle	Intersection: click ANOTHER line or a circle
Intersection : ces 2 entités ne se coupent pas, même prolongées — cliquez-en une autre	Intersection: these 2 entities do not intersect, even extended — click another one
Intersection annulée : cliquez une ligne ou un cercle (clic droit pour un autre accrochage)	Intersection canceled: click a line or a circle (right-click for another snap)
Distance : la droite et le point doivent être dans la même vue	Distance: the line and the point must be in the same view
Distance : ce point est sur la droite — choisissez-en un autre	Distance: this point is on the line — choose another one
Distance droite → point : cliquez pour placer la cote	Line → point distance: click to place the dimension
Chaîne de cotes : cliquez le point suivant (clic droit : accrochage, Échap termine)	Dimension chain: click the next point (right-click: snap, Esc finishes)
Chaîne de cotes : le point doit être dans la même vue	Dimension chain: the point must be in the same view
Chaîne de cotes : cote nulle dans cette direction — cliquez un autre point	Dimension chain: zero dimension in this direction — click another point
cote en chaîne	chain dimension
Chaîne de cotes : {} cote{} — cliquez le point suivant (Échap termine)	Dimension chain: {} dimension{} — click the next point (Esc finishes)
Chaîne de cotes terminée{}	Dimension chain finished{}
{} cote{} alignée{}	{} dimension{} aligned{}
Égalités : déjà posées	Equalities: already placed
Égalités : cette cote n'est pas coupée en son milieu par un trait d'axe parallèle à ses rappels — tracez d'abord l'axe de symétrie (Axes → Symétrie)	Equalities: this dimension is not cut at its middle by a centerline parallel to its extension lines — draw the symmetry axis first (Axes → Symmetry)
Égalités : aucune cote symétrique par rapport à un trait d'axe{} — tracez d'abord l'axe de symétrie (Axes → Symétrie)	Equalities: no dimension symmetric about a centerline{} — draw the symmetry axis first (Axes → Symmetry)
cotes d'égalité	equality dimensions
{} cotes symétriques : {} cotes « = » posées — glissez-en une, sa voisine suit	{} symmetric dimensions: {} “=” dimensions placed — drag one, its neighbor follows
2 cotes « = » posées de part et d'autre de l'axe — glissez-en une, sa voisine suit	2 “=” dimensions placed on both sides of the axis — drag one, its neighbor follows
retrait des cotes d'égalité	remove equality dimensions
Cotes « = » retirées	“=” dimensions removed
Paramètres — Plan	Settings — Drawing
Format de la planche : H = horizontal (paysage), V = vertical (portrait)	Sheet format: H = horizontal (landscape), V = vertical (portrait)
Cadre	Frame
Marge gauche (mm)	Left margin (mm)
Marge droite (mm)	Right margin (mm)
Marge haute (mm)	Top margin (mm)
Marge basse (mm)	Bottom margin (mm)
Trait du cadre (mm)	Frame line (mm)
Liseré intérieur	Inner border
Repères de centrage	Centering marks
Zones de repérage	Grid reference zones
Coins de coupe	Trimming marks
Couleur du cadre	Frame color
Couleur des repères	Marks color
Encre de la planche	Sheet ink
Cadre par défaut	Default frame
Cadre par défaut retiré	Default frame removed
Ce cadre sera celui des nouvelles planches	This frame will be used for new sheets
Utiliser ce cadre pour les nouvelles planches (ce navigateur)	Use this frame for new sheets (this browser)
Papier (écran)	Paper (screen)
Sombre	Dark
Planche sombre et traits clairs pour le confort à l'écran — export et impression restent sur papier blanc	Dark sheet with light lines for screen comfort — export and printing stay on white paper
Planche blanche	White sheet
Export PDF / SVG	PDF / SVG export
Tout en noir sur blanc (ISO), couleurs d'entités comprises	All black on white (ISO), including entity colors
Garder les couleurs : cotes, axes, traits colorés (papier blanc)	Keep colors: dimensions, axes, colored lines (white paper)
Règles en mm	Rulers in mm
Traits	Lines
Trait épais (mm)	Thick line (mm)
Trait fin (mm)	Thin line (mm)
Trait caché (mm)	Hidden line (mm)
Lignes de cote (mm)	Dimension lines (mm)
Lignes de rappel (mm)	Extension lines (mm)
Épaisseur des lignes de rappel (et d'attache des cotes ordonnées) — vide : comme les lignes de cote	Thickness of extension lines (and attachment lines of ordinate dimensions) — empty: same as dimension lines
Axes de trous (mm)	Hole axes (mm)
Épaisseur des axes et des croix de centre des trous — vide : trait fin (croix 0,62)	Thickness of hole axes and center crosses — empty: thin line (cross 0.62)
Auteur	Author
tolérances générales	general tolerances
Choisir	Choose
Image du cartouche (réduite à 240 px)	Title block image (reduced to 240 px)
Retirer le logo	Remove logo
{} (cette planche)	{} (this sheet)
modèle de cartouche	title block template
Charger un cartouche	Load a title block
Charger un cartouche extérieur (fichier .mfcartouche, ex. un dossier partagé) : ajouté à la bibliothèque et appliqué à cette planche — un modèle du même nom est remplacé	Load an external title block (.mfcartouche file, e.g. from a shared folder): added to the library and applied to this sheet — a template of the same name is replaced
Enregistrer les modèles de cartouche (bibliothèque + celui de cette planche) dans un fichier .mfcartouche	Save the title block templates (library + this sheet's) to a .mfcartouche file
{} point(s) du cartouche sont hors de la feuille (solveur parti au loin) : ils sont ignorés pour la hauteur du cartouche	{} title block point(s) are off the sheet (solver ran away): they are ignored for the title block height
Supprimer les éléments hors feuille	Delete off-sheet elements
cartouche : éléments hors feuille	title block: off-sheet elements
Supprime ces points, leurs lignes et leurs contraintes (annulable)	Deletes these points, their lines and their constraints (undoable)
Éditer le cartouche	Edit title block
Dessiner le cartouche	Draw title block
Lignes, rectangles, textes et champs (matière, TTS, TTH…), contraintes et cotes pilotantes	Lines, rectangles, texts and fields (material, TTS, TTH…), constraints and driving dimensions
Nom du modèle de cartouche (bibliothèque de ce navigateur)	Title block template name (library of this browser)
Mon cartouche	My title block
Modèle « {} » enregistré (traits, textes, logo et valeurs des champs)	Template “{}” saved (lines, texts, logo and field values)
Ajouter ce cartouche à la bibliothèque — traits, textes, logo et valeurs des champs : réutilisable dans toutes les pièces	Add this title block to the library — lines, texts, logo and field values: reusable in all parts
Modèle des nouvelles planches	Template for new sheets
Retirer de la bibliothèque	Remove from library
Retirer « {} » de la bibliothèque ? La planche garde son cartouche	Remove “{}” from the library? The sheet keeps its title block
Révisions	Revisions
Indices des révisions : lettres ou chiffres (renumérote les révisions existantes)	Revision indices: letters or numbers (renumbers existing revisions)
indices des révisions	revision indices
révision	revision
Indice	Index
Supprimer la révision	Delete revision
Nom de la personne qui a modifié le plan	Name of the person who modified the drawing
Modification	Change
Révision	Revision
Ajouter une ligne au tableau des révisions	Add a row to the revision table
tableau des révisions	revision table
Largeur totale (mm)	Total width (mm)
Largeur totale du tableau des révisions — vide : automatique	Total width of the revision table — empty: automatic
révisions alignées sur le cartouche	revisions aligned with the title block
Même largeur que le cartouche (aligné à droite sur le cadre)	Same width as the title block (right-aligned on the frame)
Trait (mm)	Line (mm)
Épaisseur des traits du tableau des révisions	Line thickness of the revision table
Nomenclature	Bill of materials
Contenu	Content
Corps du composant	Component body
Composants (1er niveau)	Components (1st level)
Composants (tous niveaux)	Components (all levels)
Pièces seules	Single parts
Vue des bulles	Balloon view
Vue « Assemblage » qui reçoit les bulles automatiques	“Assembly” view that receives the automatic balloons
vue des bulles	balloon view
Bulles automatiques	Automatic balloons
{} bulle(s) sur la vue « {} » — glissez-en une pour la placer	{} balloon(s) on view “{}” — drag one to place it
Bulles : aucune vue « Assemblage » sur la planche (panneau de la vue : Corps → Assemblage)	Balloons: no “Assembly” view on the sheet (view panel: Body → Assembly)
Une bulle par ligne de la nomenclature, sur la vue choisie{} — remplace les bulles de la planche	One balloon per bill of materials row, on the chosen view{} — replaces the sheet balloons
vue « Assemblage »)	“Assembly” view)
Effacer les bulles	Clear balloons
Retire toutes les bulles de la planche	Removes all balloons from the sheet
Bulle (actif)	Balloon (active)
Bulle	Balloon
Bulle : cliquez une pièce dans une vue « Assemblage » (Échap pour finir)	Balloon: click a part in an “Assembly” view (Esc to finish)
Ajoute une bulle sur la pièce cliquée ; une bulle se glisse, Suppr la retire	Adds a balloon on the clicked part; a balloon can be dragged, Del removes it
Colonnes	Columns
Afficher la colonne « {} » dans le tableau	Show the “{}” column in the table
colonnes de la nomenclature	bill of materials columns
Dessin 2D	2D drawing
Sélection / déplacement	Select / move
Ajuster (trim)	Trim
Cote (outil unique)	Dimension (single tool)
Cotation perçage (Ø, lamage, fraisure, taraudage)	Hole dimensioning (Ø, counterbore, countersink, tapping)
Traits d'axe (trou, alignement, cercle, libre)	Centerlines (hole, alignment, circle, free)
Note à flèche : pointe, puis texte libre souligné	Arrow note: tip, then free underlined text
Cotation d'ordonnées suivant X : origine « 0 » puis les points	Ordinate dimensioning along X: “0” origin then the points
Cotation d'ordonnées suivant Y : origine « 0 » puis les points	Ordinate dimensioning along Y: “0” origin then the points
Tolérance géométrique ISO 1101 : flèche sur une arête puis cadre, ou cadre sous une cote	ISO 1101 geometric tolerance: arrow on an edge then frame, or frame under a dimension
Référence ISO 5459 (A, B, C…) : triangle sur une arête, ou sur une cote pour un axe / plan médian	ISO 5459 datum (A, B, C…): triangle on an edge, or on a dimension for an axis / median plane
État de surface : symbole sur l'arête, du côté hors matière, avec Ra / Rz et la valeur	Surface finish: symbol on the edge, on the outside-material side, with Ra / Rz and the value
Coter les perçages	Dimension holes
Étiquette automatique de chaque fonction Perçage (n× si plusieurs trous) — vue sélectionnée, sinon toute la planche	Automatic label for each Hole feature (n× if several holes) — selected view, otherwise the whole sheet
Cotes 3D : toutes	3D dimensions: all
Toutes les cotes 3D de la pièce qui se lisent en vraie grandeur dans la vue sélectionnée (sans vue choisie : toute la planche). Les autres vues ne bougent pas. Clic droit sur une vue : la même chose pour cette vue	All 3D dimensions of the part that read in true size in the selected view (no view chosen: whole sheet). The other views do not change. Right-click on a view: the same for that view
Retire les cotes reprises de la 3D de la vue sélectionnée (sans vue choisie : de toute la planche)	Removes the dimensions retrieved from 3D from the selected view (no view chosen: from the whole sheet)
Écart entre cotes (mm)	Gap between dimensions (mm)
Écart entre deux étages de cotes 3D reprises (le 1er étage est à cet écart + 2 mm de la pièce). Changer la valeur range de nouveau les cotes 3D de la planche	Gap between two tiers of retrieved 3D dimensions (the 1st tier is at this gap + 2 mm from the part). Changing the value rearranges the sheet 3D dimensions again
Écriture (ISO 3098)	Lettering (ISO 3098)
Repères, titres de vue	Balloons, view titles
Nouveaux textes	New texts
Écriture : {} h = {} mm	Lettering: {} h = {} mm
Valeurs ISO (3,5 / 5 / 3,5)	ISO values (3.5 / 5 / 3.5)
Écriture : valeurs ISO usuelles	Lettering: usual ISO values
Cotes et textes 3,5 mm, repères et titres de vue 5 mm	Dimensions and texts 3.5 mm, balloons and view titles 5 mm
h = hauteur des majuscules. Série ISO 3098 : 1,8 · 2,5 · 3,5 · 5 · 7 · 10 · 14 · 20 (rapport √2). Cotes et notes : 3,5 usuel, 2,5 mini (1,8 toléré en A4). Repères de coupe et titres de vue : un cran au-dessus. Même hauteur pour toutes les cotes d'un dessin	h = capital letter height. ISO 3098 series: 1.8 · 2.5 · 3.5 · 5 · 7 · 10 · 14 · 20 (√2 ratio). Dimensions and notes: 3.5 usual, 2.5 minimum (1.8 tolerated on A4). Section marks and view titles: one step up. Same height for all dimensions of a drawing
Cotation	Dimensioning
thème	theme
Hauteur des majuscules des cotes (mm) — série ISO 3098 : 2,5 · 3,5 · 5 · 7 ; toute valeur de 1,8 à 20 est acceptée	Capital letter height of dimensions (mm) — ISO 3098 series: 2.5 · 3.5 · 5 · 7; any value from 1.8 to 20 is accepted
Cotes : hauteur du texte = {} mm	Dimensions: text height = {} mm
Hauteur du texte (mm)	Text height (mm)
Angle des flèches	Arrow angle
Longueur des flèches	Arrow length
Précision (par défaut)	Precision (default)
Cotes : précision par défaut réglée. Les cotes réglées une par une gardent la leur	Dimensions: default precision set. Dimensions set one by one keep theirs
Précision des cotes qui n'ont pas la leur (les angles restent à 0.1 par défaut)	Precision of dimensions that have none of their own (angles stay at 0.1 by default)
Réinitialiser	Reset
Style de cotation réinitialisé	Dimension style reset
Rétablir la hauteur, la couleur et les flèches par défaut	Restore the default height, color and arrows
Tous les réglages du plan (écriture, cotes, traits, export, papier, cadre et cartouche par défaut) sont enregistrés avec la pièce (.conceptcad) et gardés pour la session. Ouvrir une pièce reprend ses réglages. « Sauvegarder par défaut » : ces réglages sont repris à chaque nouvelle session et par chaque nouveau plan (une pièce qui a déjà les siens les garde)	All drawing settings (lettering, dimensions, lines, export, paper, default frame and title block) are saved with the part (.conceptcad) and kept for the session. Opening a part restores its settings. “Save as default”: these settings are used in each new session and by each new drawing (a part that already has its own keeps them)
Sauvegarder par défaut	Save as default
Mémoriser tous les réglages actuels du plan comme réglages par défaut de ce navigateur : nouvelles sessions et nouveaux plans	Remember all current drawing settings as the default settings of this browser: new sessions and new drawings
Appliquer les défauts	Apply defaults
Réglages par défaut appliqués à ce plan	Default settings applied to this drawing
Remplacer les réglages de ce plan par les réglages par défaut	Replace this drawing's settings with the default settings
Aucun réglage par défaut enregistré	No default settings saved
Sauvegarder les paramètres plan (+ bibliothèque de cartouches) dans un fichier .mfplan	Save the drawing settings (+ title block library) to a .mfplan file
Charger des paramètres plan depuis un fichier .mfplan (appliqués au projet et à la session)	Load drawing settings from a .mfplan file (applied to the project and to the session)
{} grille	{} grid
Grille 10 mm	10 mm grid
Inverser le sens du zoom de la molette (haut = avant ou arrière)	Reverse the wheel zoom direction (up = in or out)
Zoom arrière	Zoom out
Tout la feuille	Whole sheet
Zoom avant	Zoom in
Rejeter	Detach
Toutes les vues rejetées	All views detached
Rejeter toutes les vues	Detach all views
PDF vectoriel au format exact de la planche (via « Enregistrer au format PDF »)	Vector PDF at the exact sheet size (via “Save as PDF”)
{} vue(s) · {} cote(s) · outil actif : {}	{} view(s) · {} dimension(s) · active tool: {}
sélection	selection
cotation perçage	hole dimensioning
Vue DXF	DXF view
libellé	label
Diamètre du cercle de détail en vraie grandeur (mm) — on peut aussi tirer le bord du cercle sur la vue mère	Diameter of the detail circle in true size (mm) — you can also drag the circle edge on the parent view
Ø illisible : tapez un nombre positif, par exemple 12,5	Unreadable Ø: type a positive number, for example 12.5
Ø du cercle (mm)	Circle Ø (mm)
Lettre en place	Reset letter
Remet la lettre du détail à sa place par défaut (en haut à droite du cercle)	Puts the detail letter back to its default place (top right of the circle)
Sur la vue mère : glissez la lettre où vous voulez, tirez le bord du cercle pour changer son Ø	On the parent view: drag the letter wherever you want, drag the circle edge to change its Ø
Brisure	Bend
Ajoute une marche à l'équerre au milieu du dernier tronçon (la fin de la ligne est décalée)	Adds a right-angle step in the middle of the last segment (the end of the line is offset)
brisure ajoutée	bend added
Retire la dernière marche : la fin revient sur le plan précédent	Removes the last step: the end goes back to the previous plane
brisure retirée	bend removed
Liens : {} / {} plan(s) accroché(s) à un centre de perçage, un trait d'axe ou une arête — la ligne suit la pièce. Tirer sur un tronçon le déplace (il s'accroche au centre ou à la ligne visé(e)). Ctrl + clic : brise au curseur (Ctrl + tirer : place le morceau). Maj + clic : enlève la brisure la plus proche. Une marche glisse le long de la ligne	Links: {} / {} plane(s) attached to a hole center, a centerline or an edge — the line follows the part. Dragging a segment moves it (it snaps to the targeted center or line). Ctrl + click: bends at the cursor (Ctrl + drag: places the piece). Shift + click: removes the nearest bend. A step slides along the line
Échelle de votre choix : 3:4, 1:6, 2:3, 1/7 ou 0,75	Scale of your choice: 3:4, 1:6, 2:3, 1/7 or 0.75
Échelle illisible : tapez par exemple 3:4, 1:6 ou 0,75	Unreadable scale: type for example 3:4, 1:6 or 0.75
Remplacer le DXF	Replace DXF
Charger un autre DXF dans cette vue (cotes et position gardées)	Load another DXF in this view (dimensions and position kept)
{} élément(s), {} × {} mm (vraie grandeur){}. Cotes, axes, perçages et esquisse de planche (lignes, cercles…) s'y accrochent comme sur une vue projetée ; Détail possible	{} element(s), {} × {} mm (true size){}. Dimensions, axes, holes and sheet sketch (lines, circles…) snap to it as on a projected view; Detail possible
Assemblée	Assembled
Assemblage (avec les composants)	Assembly (with components)
Comme la vue mère ({})	Same as the parent view ({})
Celle de l'arbre ({})	The tree's ({})
Composants montrés dans cette vue : variante d'affichage de l'assemblage (🗂 Variante dans l'arbre). Les vues projetées, coupes et détails suivent leur vue mère sauf autre choix	Components shown in this view: display variant of the assembly (🗂 Variant in the tree). Projected views, sections and details follow their parent view unless set otherwise
Une bulle par ligne de la nomenclature, sur cette vue — remplace les bulles de la planche	One balloon per bill of materials row, on this view — replaces the sheet balloons
Cochez d'abord la nomenclature des composants (panneau de la planche : Nomenclature, Contenu « Composants »)	First check the components bill of materials (sheet panel: Bill of materials, Content “Components”)
{} bulle(s) sur la vue « {} » — glissez-en une pour la placer, Suppr la retire	{} balloon(s) on view “{}” — drag one to place it, Del removes it
Retire les bulles de cette vue	Removes the balloons from this view
Fil de fer (tout)	Wireframe (all)
Cachées supprimées	Hidden removed
Cachées en pointillé	Hidden dashed
Ombrage (faces)	Shaded (faces)
Rendu 3D (image)	3D render (image)
Rendu de la vue depuis la 3D (couleurs et transparence des corps)	Render of the view from 3D (body colors and transparency)
Rendu réaliste	Realistic render
Image de la vue comme le Rendu direct : ambiance et reflets de la fenêtre RENDU, matériau de rendu de chaque pièce (clic droit sur une pièce en 3D) — arêtes par-dessus	View image like the Live render: ambience and reflections of the RENDER window, render material of each part (right-click a part in 3D) — edges on top
Reflet de la pièce sous elle-même, estompé vers le bas (sans sol ni ombre)	Reflection of the part under itself, faded downward (no floor or shadow)
Plan de coupe parallèle à la vue, à la profondeur de l'arête choisie{}	Section plane parallel to the view, at the depth of the chosen edge{}
{} mm le long de la direction de vue)	{} mm along the view direction)
L'arête du plan n'est plus retrouvée : le dernier plan connu est gardé — « Arête… » pour en choisir une autre	The plane edge can no longer be found: the last known plane is kept — “Edge…” to choose another
clic : sélectionner la forme pour tirer ses points	click: select the shape to drag its points
Choisir une autre arête pour placer le plan de coupe	Choose another edge to place the section plane
Supprimer cette coupe locale	Delete this local section
Coupes locales	Local sections
Direction d'observation de la vue principale ; ses projections (dessus, côtés…) sont recalculées et replacées	Viewing direction of the main view; its projections (top, sides…) are recalculated and repositioned
Tourner la vue de 90° dans le sens inverse des aiguilles d'une montre	Rotate the view 90° counterclockwise
Tourner la vue de 90° dans le sens des aiguilles d'une montre	Rotate the view 90° clockwise
{} — cotes, axes, lignes de coupe et détails suivent ; les projections sont recalculées	{} — dimensions, axes, section lines and details follow; projections are recalculated
Orthogonale	Orthographic
Perspective (comme la 3D)	Perspective (like 3D)
Oblique (cavalière)	Oblique (cavalier)
Angle de champ de la perspective (°) : plus il est grand, plus les fuyantes convergent (la vue 3D : {})	Perspective field angle (°): the larger it is, the more the receding lines converge (the 3D view: {})
Fuyante (angle °)	Receding (angle °)
Perspective comme la vue 3D : le plan passant par le centre de la pièce reste en vraie grandeur. Arêtes exactes, parties cachées calculées sur le maillage ; les axes automatiques et les filetages conventionnels ne s'appliquent pas	Perspective like the 3D view: the plane through the part center stays in true size. Exact edges, hidden parts computed on the mesh; automatic axes and conventional threads do not apply
Angle fuyante (°)	Receding angle (°)
Angle des fuyantes depuis l'horizontale (cavalière : 45° ; 30° ou 60° possibles)	Angle of the receding lines from the horizontal (cavalier: 45°; 30° or 60° possible)
Coef. fuyante	Receding factor
Coefficient de réduction des fuyantes (0,5 usuel ; 1 = cavalière vraie grandeur)	Reduction factor of the receding lines (0.5 usual; 1 = true-size cavalier)
Arêtes tangentielles	Tangent edges
HLR exact	Exact HLR
HLR exact OCCT	Exact HLR OCCT
Inverser (flip)	Flip
Axes des perçages	Hole axes
Croix ISO 15786 dans les trous vus de dessus, axes 04.1 et alignements ; oblongs repérés par leurs 2 centres	ISO 15786 crosses in holes seen from above, 04.1 axes and alignments; slots marked by their 2 centers
Cercles de perçage	Bolt circles
Cercle primitif 04.1 et axes radiaux des répartitions circulaires	04.1 pitch circle and radial axes of circular patterns
Effacer les axes manuels ({})	Clear manual axes ({})
suppression axes manuels	delete manual axes
Axes manuels	Manual axes
Réafficher ({})	Show again ({})
Remet les axes automatiques supprimés (croix de centre, axes de trou…)	Restores the deleted automatic axes (center crosses, hole axes…)
axes réaffichés	axes shown again
Axes supprimés	Axes deleted
alignement vue	view alignment
Alignée sur la mère	Aligned to the parent
Vue rejetée	View detached
Plan de coupe : normale {}	Section plane: normal {}
Détail ×{}	Detail ×{}
1er angle — glissement contraint, échelle liée à la mère	1st angle — constrained drag, scale linked to the parent
rendu réaliste : image du Rendu direct (réglages RENDU) + arêtes	realistic render: Live render image (RENDER settings) + edges
rendu 3D : image de la vue + arêtes, transparence par corps	3D render: view image + edges, transparency per body
ombrage : couleur et transparence des corps reprises	shading: body color and transparency retained
Axe automatique	Automatic axis
Tirez une extrémité pour l'allonger ou le raccourcir · Suppr le supprime · norme ISO 128-2 (04.1)	Drag an end to lengthen or shorten it · Del deletes it · ISO 128-2 standard (04.1)
Longueur d'origine	Original length
longueur axe d'origine	original axis length
Axe de cercle	Circle axis
Axe de trou	Hole axis
Axe d'oblong	Slot axis
Axe commun	Common axis
Cercle de perçage	Bolt circle
Axe de symétrie (figé)	Symmetry axis (fixed)
Axe libre	Free axis
{} · norme ISO 128-2 (04.1)	{} · ISO 128-2 standard (04.1)
Tracé libre	Free outline
2 centres de l'oblong — suivent ses modifications	2 slot centers — follow its changes
Entre 2 droites — suit leurs déplacements	Between 2 lines — follows their moves
Forme de révolution du modèle — suit ses modifications	Revolved shape of the model — follows its changes
Cercle de la vue — suit ses déplacements	View circle — follows its moves
{} cercle(s)	{} circle(s)
Annule l'allongement des traits de cet axe	Cancels the lengthening of this axis's lines
Tous les axes manuels	All manual axes
tolérance sur	tolerance on
Ø de l'étiquette après lequel s'écrit la tolérance	Label Ø after which the tolerance is written
Alésage (A … ZC)	Hole (A … ZC)
Arbre (a … zc)	Shaft (a … zc)
Ajustement	Fit
type de classe	class type
qualité	grade
ex. H7	e.g. H7
ex. H7 ou H7/g6	e.g. H7 or H7/g6
Classe ISO 286 inconnue : « {} »{}	Unknown ISO 286 class: “{}”{}
perçage : alésage, majuscules A … ZC)	hole: bore, capital letters A … ZC)
Saisie	Input
Cotation perçage	Hole dimensioning
Cotation d'ordonnées {}	Ordinate dimensioning {}
Les valeurs en orange visent un élément qui n'existe plus dans la pièce : elles gardent leur dernière place. À retirer (clic dessus, Suppr), ou à reposer sur un autre élément	Values in orange target an element that no longer exists in the part: they keep their last place. Remove them (click, Del), or reattach them to another element
L'élément coté n'existe plus dans la pièce : la cote garde sa dernière place et sa dernière valeur. À supprimer, ou à reposer sur un autre élément	The dimensioned element no longer exists in the part: the dimension keeps its last place and value. Delete it, or reattach it to another element
{} Double-clic ou « Texte… » pour le modifier ; glisser pour déplacer le texte	{} Double-click or “Text…” to edit it; drag to move the text
Modifier le texte (plusieurs lignes possibles)	Edit text (several lines possible)
{} point(s) depuis l'origine « 0 ». Glisser une valeur ou un trait : tout le groupe se déplace ; cliquer une valeur la désigne	{} point(s) from the “0” origin. Drag a value or a line: the whole group moves; click a value to select it
Ajouter des valeurs à ce groupe : cliquez les points, Entrée termine (aussi : groupe sélectionné + outil Ordonnées)	Add values to this group: click the points, Enter finishes (also: selected group + Ordinates tool)
Dernier	Last
point d'ordonnée retiré	ordinate point removed
Retirer le dernier point coté	Remove the last dimensioned point
Point désigné : {} (Suppr pour le retirer)	Selected point: {} (Del to remove it)
Retire la valeur désignée du groupe (Suppr)	Removes the selected value from the group (Del)
Valeur entre parenthèses, donnée pour information (aussi : clic droit sur la valeur, Maj + clic à la pose)	Value in parentheses, given for information (also: right-click the value, Shift + click when placing)
Origine « 0 » désignée : supprimez le groupe pour la retirer	“0” origin selected: delete the group to remove it
précision de la cote	dimension precision
ex. 2x	e.g. 2x
texte avant	text before
Texte avant	Text before
ex. THRU	e.g. THRU
texte après	text after
Texte après	Text after
Flèches	Arrows
décalage texte	text offset
Décalage texte (mm)	Text offset (mm)
Centrer	Center
centrage texte	text centering
Export PDF / SVG / impression : {}	PDF / SVG export / printing: {}
noir sur blanc	black on white
en couleur (cotes, axes et traits colorés gardés)	in color (dimensions, axes and colored lines kept)
SVG exporté : {}	SVG exported: {}
Export SVG impossible : {}	SVG export failed: {}
DXF exporté : {} ({} entités, calques CONTOUR/CACHE/AXE/COTES…)	DXF exported: {} ({} entities, layers CONTOUR/CACHE/AXE/COTES…)
Export DXF impossible : {}	DXF export failed: {}
Aperçu de la planche	Sheet preview
PDF : choisissez « Enregistrer au format PDF » comme imprimante (format {}, marges : aucune, échelle 100 %)	PDF: choose “Save as PDF” as the printer (size {}, margins: none, scale 100%)
Impression impossible : {}	Printing failed: {}
PDF : choisissez « Enregistrer au format PDF » comme imprimante (format {}, marges : aucune)	PDF: choose “Save as PDF” as the printer (size {}, margins: none)
Impression lancée	Printing started
Télécharger PDF	Download PDF
Aperçu {} : {} — Échap pour fermer	Preview {}: {} — Esc to close
Mise à jour du plan	Drawing update
Espace PLAN — planches, vues, cotes. {}	DRAWING workspace — sheets, views, dimensions. {}
Même apparence pour toutes les occurrences de ce composant	Same appearance for all instances of this component
Reprendre l'apparence de la pièce	Use the part's appearance
Reprendre le matériau et la couleur de la CAO	Use the material and color from CAD
Coché : matériau, couleur, relief, patine et ↺ s'appliquent à toutes les occurrences de ce composant	Checked: material, color, bump, patina and ↺ apply to all instances of this component
Toutes les occurrences de « {} » ({})	All instances of “{}” ({})
Sans matériau	No material
Couleur de rendu (la pièce CAO garde la sienne)	Render color (the CAD part keeps its own)
Apparence de RENDU, enregistrée avec {} : atelier RENDU et ambiances de la vue (⚙ → Environnement). La CAO garde sa couleur	RENDER appearance, saved with {}: RENDER workshop and view ambiences (⚙ → Environment). CAD keeps its color
Ne garder à l'écran que ce composant (les autres sont masqués, comme avec l'œil de l'arbre)	Keep only this component on screen (the others are hidden, as with the tree eye)
Réafficher tous les composants masqués	Show all hidden components again
Aucune pièce à l'écran	No part on screen
Matériau, couleur, relief et patine de « {} »	Material, color, bump and patina of “{}”
Clic droit sur une pièce dans l'image (ou sur sa ligne) : matériau, couleur, relief, patine. • = apparence propre au rendu	Right-click a part in the image (or on its row): material, color, bump, patina. • = render-specific appearance
Matériau de rendu	Render material
Matériau, couleur, relief et patine de rendu de cette pièce (atelier RENDU et ambiances de la vue)	Render material, color, bump and patina of this part (RENDER workshop and view ambiences)
{} - calques.zip	{} - layers.zip
2 - masque.png	2 - mask.png
3 - profondeur.png	3 - depth.png
5 - identifiants.png	5 - ids.png
6 - ombre.png	6 - shadow.png
bibliothèque vide	empty library
{} introuvable	{} not found
Lancer de rayons : préparation du calcul (la première fois : jusqu'à 30 s)	Ray tracing: preparing the computation (the first time: up to 30 s)
Lancer de rayons : {} / {} échantillons{}	Ray tracing: {} / {} samples{}
Chargement du moteur « Lancer de rayons »	Loading the “Ray tracing” engine
Lancer de rayons indisponible : {}	Ray tracing unavailable: {}
Lancer de rayons indisponible : WebGL 2 refusé	Ray tracing unavailable: WebGL 2 denied
Lancer de rayons prêt ({} corps, scène préparée en {} s)	Ray tracing ready ({} bodies, scene prepared in {} s)
Lancer de rayons impossible : {}	Ray tracing failed: {}
Calcul en cours	Computing
reste {} s	{} s left
image vide	empty image
{} - rendu {}x{} (rayons)	{} - render {}x{} (rays)
{}×{} échantillons en {} s ({} Mo)	{}×{} samples in {} s ({} MB)
Calques	Layers
enregistrés	saved
Rendu impossible : {}	Render failed: {}
Rendre et enregistrer le PNG	Render and save PNG
Selon le matériau	By material
Brossé	Brushed
Sablé / microbillé	Sandblasted / bead-blasted
Moleté	Knurled
Veinage bois	Wood grain
Grain (plastique, peinture)	Grain (plastic, paint)
Stries d'usinage	Machining marks
Couches d'impression 3D	3D print layers
Béton	Concrete
Pierre et béton	Stone and concrete
Marbre	Marble
Plateau de bois	Wooden board
Tapis de découpe	Cutting mat
HDRI « {} » : {} × {}	HDRI “{}”: {} × {}
soleil repéré (lampe du moteur rapide)	sun detected (fast engine light)
sans soleil marqué	no sun marked
HDRI illisible : {}	Unreadable HDRI: {}
Béton sombre	Dark concrete
Marbre noir	Black marble
Ardoise	Slate
Granit	Granite
Granit noir (marbre de contrôle)	Black granite (surface plate)
Travertin	Travertine
Sable	Sand
Asphalte	Asphalt
Noyer	Walnut
Chêne clair	Light oak
Établi en hêtre	Beech workbench
Wengé	Wenge
Parquet à chevrons	Herringbone parquet
Brique	Brick
Carrelage et construction	Tiles and construction
Carrelage métro	Subway tile
Damier noir et blanc	Black and white checkerboard
Carreaux de ciment	Cement tiles
Tôle larmée	Diamond plate
Métal	Metal
Acier brossé	Brushed steel
Laiton brossé	Brushed brass
Cuivre brossé	Brushed copper
Tôle perforée	Perforated sheet
Peinture mate noire	Matte black paint
Peinture mate blanche	Matte white paint
Peinture mate rouge	Matte red paint
Peinture mate vert sauge	Matte sage green paint
Peinture mate bleu nuit	Matte midnight blue paint
Peinture satinée anthracite	Satin anthracite paint
Peinture satinée crème	Satin cream paint
Laque noire brillante	Glossy black lacquer
Laque blanche brillante	Glossy white lacquer
Laque rouge brillante	Glossy red lacquer
Laque bleue brillante	Glossy blue lacquer
Peinture métallisée argent	Silver metallic paint
Peinture métallisée graphite	Graphite metallic paint
Peinture métallisée bleue	Blue metallic paint
Peinture métallisée rouge	Red metallic paint
Peinture pailletée or	Gold glitter paint
Peinture nacrée blanche	Pearl white paint
Peinture nacrée violette	Pearl purple paint
Peinture martelée	Hammered paint
Peinture craquelée	Crackle paint
Sol époxy d'atelier	Epoxy workshop floor
Feutre gris	Gray felt
Toile de lin	Linen canvas
Toile de jute	Jute canvas
Velours rouge	Red velvet
Velours noir	Black velvet
Velours bleu roi	Royal blue velvet
Soie ivoire	Ivory silk
Écossais	Tartan
Moquette	Carpet
Cuir noir	Black leather
Cuir fauve	Tan leather
Tissu de carbone	Carbon fabric
Verres dépolis	Frosted glasses
Verre dépoli bleuté	Bluish frosted glass
Verre dépoli fumé	Smoked frosted glass
Verre givré	Frosted glass
Verre strié	Ribbed glass
Matrice de LED blanches	White LED matrix
Matrice de LED RVB	RGB LED matrix
Matrice de LED bleues	Blue LED matrix
Matrice de LED ambre	Amber LED matrix
Bandeaux de LED	LED strips
Dalle lumineuse	Light panel
Néons en grille	Neon grid
Tapis caoutchouc strié	Ribbed rubber mat
Papier millimétré	Graph paper
Plan bleu	Blueprint
Carton kraft	Kraft cardboard
Liège	Cork
Voir tous les sols	See all floors
Sans matière	No material
Patine : propre	Patina: clean
Patine : aucune (aspect CAO)	Patina: none (CAD look)
Patine : légère	Patina: light
Patine : usée	Patina: worn
Patine : très usée	Patina: heavily worn
Actuel (CAO)	Current (CAD)
Rendu direct (réglages RENDU)	Live render (RENDER settings)
Vitrine (douce)	Showcase (soft)
Vitrine brillante (reflets)	Glossy showcase (reflections)
Studio lumineux	Bright studio
Scène noire	Black scene
Environnement	Environment
Actuel : fond du thème · Vitrine : la vue de catalogue de l'atelier RENDU, douce, ou brillante avec reflets nets et miroir au sol · ambiances : « rendu léger » pour travailler — éclairage et reflets de l'atelier RENDU, matériaux, reliefs et patine de rendu de chaque pièce (clic droit sur une pièce → Matériau de rendu…) — espaces CAO et FAO	Current: theme background · Showcase: the catalog view of the RENDER workshop, soft, or glossy with sharp reflections and a floor mirror · ambiences: “light render” for working — lighting and reflections of the RENDER workshop, render materials, bumps and patina of each part (right-click a part → Render material…) — CAD and CAM spaces
Rendu direct : la vue rendue comme dans l'atelier RENDU (lumière, reflets, fond, matériaux et reliefs de chaque pièce) — fond et ambiance réglés dans la fenêtre RENDU · clic droit sur une pièce : son matériau	Live render: the view rendered as in the RENDER workshop (light, reflections, background, materials and bumps of each part) — background and ambience set in the RENDER window · right-click a part: its material
Matière du sol, à l'échelle réelle : pierre, bois, carrelage, métal, peintures, textiles, verres dépolis, LED… — le même sol dans la fenêtre RENDU	Floor material, at real scale: stone, wood, tile, metal, paints, textiles, frosted glass, LED… — the same floor in the RENDER window
Ombre portée de la pièce sur le sol (espace CAO)	Cast shadow of the part on the floor (CAD space)
Ombre	Shadow
Matériaux réalistes	Realistic materials
Chaque pièce avec l'éclat de son matériau (métal, plastique, vernis) et un verre clair avec ses reflets — décoché : aspect CAO uniforme, verre laiteux qui laisse voir l'intérieur	Each part with the shine of its material (metal, plastic, varnish) and clear glass with its reflections — unchecked: uniform CAD look, milky glass that shows the inside
Verre déformant	Distorting glass
Vraie réfraction : ce qui est derrière le verre apparaît déformé et teinté par l'épaisseur, comme à travers une vitre épaisse — plus lourd pour la carte graphique	True refraction: what is behind the glass appears distorted and tinted by the thickness, as through thick glass — heavier for the graphics card
maillage trop lourd pour une page web	mesh too heavy for a web page
Préparation : {} %	Preparing: {} %
rien à montrer	nothing to show
La vue 3D n'est pas disponible sur cet appareil	The 3D view is not available on this device
Cliquez sur la vue pour zoomer	Click the view to zoom
La vue 3D n'a pas pu s'ouvrir sur ce navigateur	The 3D view could not be opened in this browser
{} en 3D	{} in 3D
{} en trois dimensions. Glisser ou utiliser les flèches pour tourner, plus et moins pour zoomer	{} in three dimensions. Drag or use the arrows to rotate, plus and minus to zoom
{} — vue 3D	{} — 3D view
Chargement	Loading
Préparation	Preparing
Page 3D impossible : {}	3D page failed: {}
Exporter pour le web	Export for the web
Une page 3D à poser dans un site : la pièce seule, ses matières et ces réglages. On peut la tourner et zoomer, sans ConceptCAD	A 3D page to put on a website: the part alone, its materials and these settings. It can be rotated and zoomed, without ConceptCAD
Page enregistrée : {} ({} Mo). Déposez-la sur le site et collez ce code dans la page :{}	Page saved: {} ({} MB). Put it on the site and paste this code into the page:{}
Image HDRI remplacée par « Studio lumineux ».)	HDRI image replaced by “Bright studio”.)
Code à coller dans la page du site	Code to paste into the site page
Copier le code	Copy code
Code copié	Code copied
Vitrine (catalogue, page web)	Showcase (catalog, web page)
Vitrine brillante (reflets nets)	Glossy showcase (sharp reflections)
Atelier (lumière chaude)	Workshop (warm light)
Extérieur (ciel)	Outdoor (sky)
Scène noire (contre-jour)	Black scene (backlight)
vue de rendu enregistrée	render view saved
Vue {} » enregistrée avec la pièce	View {}” saved with the part
vue de rendu supprimée	render view deleted
{} » supprimée	{}” deleted
f/{} · net à {} mm	f/{} · sharp at {} mm
Calcul : {} % ({} / {} passes)	Computing: {} % ({} / {} passes)
{} - rendu {}x{}	{} - render {}x{}
{}×{} passes en {} s ({} Mo)	{}×{} passes in {} s ({} MB)
Mise au point à {} mm	Focus at {} mm
Mise au point à {} mm — choisissez une ouverture (f/…) pour voir le flou	Focus at {} mm — choose an aperture (f/…) to see the blur
Moteur	Engine
Ambiance	Ambience
Fond et sol	Background and floor
Appareil photo	Camera
Vues enregistrées	Saved views
Matériaux et reliefs	Materials and bumps
Paramètres — Rendu	Settings — Render
Revenir à la modélisation (Échap)	Back to modeling (Esc)
Vitrine	Showcase
Vue de catalogue en un clic : lumière douce, fond clair, ombre au sol, sans arêtes (98-rendu-web)	One-click catalog view: soft light, light background, floor shadow, no edges (98-rendu-web)
Vitrine brillante	Glossy showcase
La même, avec des reflets nets sur la pièce et son miroir au sol	The same, with sharp reflections on the part and its floor mirror
Revenir à mes réglages	Back to my settings
Remet les réglages d'avant Vitrine	Restores the settings from before Showcase
Rastérisation affinée : image presque immédiate	Refined rasterization: almost immediate image
Lancer de rayons	Ray tracing
Suit la lumière de rebond en rebond : reflets entre pièces, ombres de contact, verre réfracté — plus lent	Follows the light bounce after bounce: reflections between parts, contact shadows, refracted glass — slower
Sans arêtes CAO. Pendant un glisser, l'aperçu rapide reprend la main	No CAD edges. During a drag, the fast preview takes over
Image HDRI : {}	HDRI image: {}
Autre image HDRI	Other HDRI image
Importer une image HDRI	Import an HDRI image
Panorama .hdr ou .exr (Poly Haven…) : lumière, reflets et, au choix, fond de l'image ; « Lampe » règle son soleil	.hdr or .exr panorama (Poly Haven…): light, reflections and, optionally, the image background; “Lamp” sets its sun
Reflets	Reflections
Lampe	Lamp
Douceur	Softness
Taille de la lampe : pénombre de l'ombre, calculée passe après passe	Lamp size: shadow penumbra, computed pass after pass
Exposition	Exposure
Tons	Tones
Doux (Reinhard)	Soft (Reinhard)
Cinéon	Cineon
Neutre (linéaire)	Neutral (linear)
Vitrine (couleurs fidèles)	Showcase (true colors)
Dégradé	Gradient
Clair au centre, plus sombre vers les bords	Light in the center, darker toward the edges
Fond courbe de photographe (sol, gorge et mur d'un seul tenant), couleur du sol	Photographer's curved backdrop (floor, cove and wall in one piece), floor color
L'image HDRI derrière la pièce	The HDRI image behind the part
Transparent : PNG détouré	Transparent: cut-out PNG
Haut du dégradé	Gradient top
Centre du halo	Halo center
Couleur du fond	Background color
Bords	Edges
Bas du dégradé	Gradient bottom
Bleu nuit	Midnight blue
Couleur du fond courbe	Curved backdrop color
Brillant	Glossy
Fond verni : la pièce s'y reflète	Varnished background: the part reflects in it
Disque sous la pièce, bords fondus dans le fond	Disc under the part, edges fading into the background
Couleur du sol (par défaut : bas du fond)	Floor color (default: bottom of the background)
Ombre portée sur le sol	Cast shadow on the floor
Matière du sol, à l'échelle réelle : pierre, bois, carrelage, métal, peintures, textiles, verres dépolis, LED… — le même sol dans la vue 3D	Floor material, at real scale: stone, wood, tile, metal, paints, textiles, frosted glass, LED… — the same floor in the 3D view
Grande ombre floue sous la pièce, plus foncée là où elle touche le sol	Large soft shadow under the part, darker where it touches the floor
Comme la CAO : vives noires, tangentes grises	Like CAD: black silhouette edges, gray tangents
Focale	Focal length
Ouverture	Aperture
Tout net	All sharp
Profondeur de champ : plus le nombre est petit, plus le flou est fort (diamètre de la pupille = focale / ouverture)	Depth of field: the smaller the number, the stronger the blur (pupil diameter = focal length / aperture)
Sur la cible	On target
Mise au point	Focus
Cliquez sur la pièce (sans glisser) pour y placer la mise au point	Click on the part (without dragging) to place the focus there
Clic sur la pièce : mise au point à cet endroit (visible avec une ouverture f/…)	Click on the part: focus at that spot (visible with an aperture f/…)
Cadrer la pièce	Frame the part
Reprendre la vue CAO	Use the CAD view
Aller à cette vue (focale {} mm)	Go to this view (focal length {} mm)
Aucune vue enregistrée	No saved view
Enregistrer la vue	Save view
Position, cible et focale, enregistrées avec la pièce	Position, target and focal length, saved with the part
Débruitage	Denoising
Lisse le grain du lancer de rayons sans flouter les contours (filtre bilatéral)	Smooths the ray tracing grain without blurring the outlines (bilateral filter)
La lumière des reflets intenses déborde autour d'eux	The light of intense reflections spills around them
Vignettage	Vignetting
Assombrit les bords de l'image	Darkens the edges of the image
Grain de film, plus marqué dans les tons moyens	Film grain, stronger in the midtones
Contraste	Contrast
Température	Temperature
Balance des blancs : bleutée ou chaude	White balance: bluish or warm
Neutre	Neutral
Halo léger, vignettage, grain fin, un peu de contraste	Light halo, vignetting, fine grain, a little contrast
Cinéma	Cinema
Contraste fort, couleurs chaudes, vignettage marqué	Strong contrast, warm colors, pronounced vignetting
Qualité	Quality
Brouillon	Draft
Bonne	Good
Haute	High
{} échantillons	{} samples
Échantillons par pixel : moins de grain, surtout dans les ombres et le verre	Samples per pixel: less grain, especially in shadows and glass
Nombre de passes moyennées : bords, ombres douces et profondeur de champ plus lisses	Number of averaged passes: smoother edges, soft shadows and depth of field
{} Le fond transparent (onglet Fond et sol) donne un PNG détouré	{} The transparent background (Background and floor tab) gives a cut-out PNG
Échantillons : {} brouillon · {} bonne · {} haute	Samples: {} draft · {} good · {} high
Passes : 16 brouillon · 64 bonne · 256 haute	Passes: 16 draft · 64 good · 256 high
Calques séparés (.zip)	Separate layers (.zip)
Pour la retouche : beauté, masque, profondeur, normales, identifiants des corps, ombre seule	For retouching: beauty, mask, depth, normals, body IDs, shadow only
Archive .zip : beauté, masque, profondeur, normales, identifiants des corps, ombre — même cadrage	.zip archive: beauty, mask, depth, normals, body IDs, shadow — same framing
détouré	cut-out
Relief calculé sur la surface (sans image)	Bump computed on the surface (no image)
Direction du motif (axes de la pièce)	Pattern direction (part axes)
Échelle du motif (mm)	Pattern scale (mm)
Patine : variation de teinte et de rugosité, usure des arêtes (la peinture laisse voir le métal), salissure des creux	Patina: variation in hue and roughness, edge wear (paint shows the metal), dirt in recesses
Terminez l'esquisse avant d'ouvrir le rendu	Finish the sketch before opening the render
Glisser ou clic molette : tourner · clic droit : déplacer · clic droit sur une pièce : son matériau · molette : avancer / reculer · clic : mise au point — le cadre est l'image finale (16:9)	Drag or middle-click: rotate · right-click: pan · right-click a part: its material · wheel: move forward / back · click: focus — the frame is the final image (16:9)
Rendu indisponible : WebGL refusé par le navigateur	Render unavailable: WebGL denied by the browser
Rendu : image réaliste 1920×1080 (matériaux, ambiance, appareil photo)	Render: realistic 1920×1080 image (materials, ambience, camera)
Installer ConceptCAD comme un logiciel : sa fenêtre, son icône, et il marche sans Internet{}	Install ConceptCAD like a program: its own window, its icon, and it works without Internet{}
copie hors ligne prête)	offline copy ready)
ConceptCAD est installé : il s'ouvre depuis son icône, même sans Internet	ConceptCAD is installed: it opens from its icon, even without Internet
Sans Internet : ConceptCAD tourne sur la copie gardée sur cet ordinateur	Offline: ConceptCAD is running on the copy kept on this computer
Le démarrage précédent n'a pas abouti	The previous startup did not complete
Le brouillon local n'a pas été rouvert (il bloquait peut-être l'application). Vous pouvez l'enregistrer dans un fichier, le rouvrir quand même, ou repartir d'un document vide. Sauvegarde automatique suspendue jusqu'à votre choix	The local draft was not reopened (it may have been blocking the application). You can save it to a file, reopen it anyway, or start over from an empty document. Autosave is suspended until you choose
Enregistrer le brouillon	Save the draft
Aucun brouillon local	No local draft
Brouillon {}.conceptcad	Draft {}.conceptcad
Brouillon illisible : {}	Unreadable draft: {}
Rouvrir quand même	Reopen anyway
Brouillon local rouvert	Local draft reopened
Document vide	Empty document
Démarrage précédent interrompu : brouillon non rouvert	Previous startup interrupted: draft not reopened
Brouillon local restauré	Local draft restored
Brouillon local restauré (grand fichier)	Local draft restored (large file)
Ouverture du brouillon	Opening the draft
Contraintes et cotes	Constraints and dimensions
Maintenir pour voir la pièce	Hold to see the part
Isométrique	Isometric
{}Orbite libre	{}Free orbit
Partager / envoyer	Share / send
Interface bureau	Desktop interface
Interface téléphone	Phone interface
Sol	Ground
Axe	Axis
{} · Moteur : {}	{} · Engine: {}
Couleur {}	Color {}
Navigateur : {}	Browser: {}
Type : {}	Type: {}
Version : {}	Version: {}
Fois : {}	Times: {}
Message : {}	Message: {}
Lieu : {}	Location: {}
Vue	View
{} partiel : {}/{}	{} partial: {}/{}
erreur {}	error {}
{} impossible — {}	{} not possible — {}
Corps {}	Body {}
Outil {}	Tool {}
orphelin)	orphan)
{}OCCT : {}	{}OCCT: {}
{} : volume {} / {}	{}: volume {} / {}
{} copie{})	{} copy{})
esquisse : {}	sketch: {}
courbe {}	curve {}
Sommet {}	Vertex {}
{}De	{}From
Supprimer {} ? · {}	Delete {}? · {}
{} (toutes)	{} (all)
Plan {}	Plane {}
Axe {}	Axis {}
Esquisses ({})	Sketches ({})
{} · {} traits{}	{} · {} lines{}
Sources : {}	Sources: {}
sources : {}	sources: {}
Corps — {}	Body — {}
Supprimer{}	Delete{}
Annuler ({})	Undo ({})
Composant {}	Component {}
{} relu{})	{} re-read{})
Extraire : {}	Extract: {}
Aimant {}	Magnet {}
Cylindre Ø{}	Cylinder Ø{}
Insertion {}	Insert {}
Liaison {} — {}	Joint {} — {}
Relation {} — {}	Constraint {} — {}
supprimer {}	delete {}
Supprimer {}	Delete {}
Sommet · {}	Vertex · {}
Liaisons ({})	Joints ({})
Relation {}	Constraint {}
{} · {} plan {}	{} · {} plane {}
Cercle Ø{}	Circle Ø{}
Nom	Name
Variante {}	Variant {}
{} » (racine)	{}” (root)
{} ∩ {} : {} mm³	{} ∩ {}: {} mm³
fin)	fine)
gros)	coarse)
Bouchon {}	Plug {}
Clavette {}	Key {}
Couronne {}	Ring gear {}
rainure {}×{}	keyway {}×{}
clavette {}×{}	key {}×{}
Engrenage {}	Gear {}
rapport {}	ratio {}
Pas	Pitch
Ø {} (logement {})	Ø {} (groove {})
{} — corps Ø{} × {}	{} — body Ø{} × {}
Filetage {}	Thread {}
Coupe {}°	Cut {}°
coupes {}° / {}°	cuts {}° / {}°
lourde)	heavy)
Trou {}	Hole {}
Col	Neck
Cache {}	Cover {}
Platine {}	Plate {}
{} × {}, base Ø{}	{} × {}, Ø{} base
Impossible : {}	Not possible: {}
{} — jeu {}	{} — clearance {}
Plateau {} × {} × {}	Tabletop {} × {} × {}
{} coin{}	{} corner{}
Vitre {} × {} × {}	Panel {} × {} × {}
Porte {}	Door {}
cache : {}	cover: {}
Vis	Screw
de {}	of {}
porte {}	door {}
{} : {} mm	{}: {} mm
{} : {} mm)	{}: {} mm)
Pignon : {}	Pinion: {}
Esquisse {}	Sketch {}
{} / {} en {}	{} / {} in {}
{} / {} | axe {}	{} / {} | axis {}
origine)	origin)
Contours : {}	Contours: {}
trous : {}	holes: {}
{} (absente)	{} (missing)
{} de	{} of
{} cote{}	{} dimension{}
{} contrainte{}	{} constraint{}
avec {}	with {}
{} copie{}	{} copy{}
Expression : {}	Expression: {}
{} · cote{}	{} · dimension{}
param : {}	param: {}
param {} : {}	param {}: {}
mesh : {}	mesh: {}
loft : {}	loft: {}
config : {}	config: {}
commande {} : {}	command {}: {}
Supprimer {} ?{}	Delete {}?{}
axe {}	axis {}
Fin	Fine
{} : cliquez {}	{}: click {}
cliquez {}	click {}
{} trait{}	{} line{}
Longueur {}	Length {}
Suivant {}	Next {}
milieu, {}	midpoint, {}
{} · {} copie{}	{} · {} copy{}
Cote {}	Dimension {}
Entraxe (//)	Center distance (//)
chemin : {}	path: {}
profil)	profile)
Balayage : {}	Sweep: {}
Guide : {}	Guide: {}
guide : {}	guide: {}
courbe {})	curve {})
section : {}	section: {}
Lissage : {}	Loft: {}
Maillage : {}	Mesh: {}
Clavette {} × {} × {}	Key {} × {} × {}
Clavette : {}	Key: {}
{}° main {}	{}° hand {}
Filetage : {}	Thread: {}
Axe Ø{}	Axis Ø{}
Esquisse {} ({})	Sketch {} ({})
arbre Ø	shaft Ø
Ø int. {})	Inner Ø {})
Arbre Ø	Shaft Ø
Automatique ({})	Automatic ({})
Suivant +{}	Next +{}
Suivant −{}	Next −{}
{} trou{}	{} hole{}
{}×{} (fin)	{}×{} (fine)
{} (pas {})	{} (pitch {})
{} : Ø{} / lamage Ø{} × {}	{}: Ø{} / counterbore Ø{} × {}
Ø taraud {}	Tap Ø {}
Cas	Case
plan {}	plane {}
{} (racine)	{} (root)
Centre · {}	Center · {}
Courbe · {}	Curve · {}
Depuis : {}	From: {}
Origine : {}	Origin: {}
Nouveau {}	New {}
facultatif)	optional)
sol. {}/{}	solids {}/{}
Verticale ({}, {})	Vertical ({}, {})
{} (copie)	{} (copy)
{} tangente{}	{} tangent{}
{} : {} → {} mm	{}: {} → {} mm
Tourner (°)	Rotate (°)
{} (origine)	{} (origin)
Choisir {}	Choose {}
copie)	copy)
Facteur {}	Factor {}
facteur {}	factor {}
Scinder {} · {}	Split {} · {}
{} · centre ({})	{} · center ({})
Corps : {}	Body: {}
libres {}	free {}
refus {}	rejected {}
Parois {}	Walls {}
PIECE	PART
maillage {}	mesh {}
{} - origine {})	{} - origin {})
ATTENTION : {}	WARNING: {}
Origine {} : {} ({},{},{})	Origin {}: {} ({},{},{})
copie {}/{}	copy {}/{}
{} intouchable{}	{} untouchable{}
{} usinable{}	{} machinable{}
Usinage : {}	Machining: {}
moteur : {}	engine: {}
FAO : {}	CAM: {}
POSAGE{}	SETUP{}
Taraudage{} ({})	Tapping{} ({})
Outils : {}	Tools: {}
Bas	Bottom
{} ligne{}	{} line{}
tangentes)	tangents)
Posage · {}	Setup · {}
Origine {}	Origin {}
Brut {},{},{} → {},{},{}	Stock {},{},{} → {},{},{}
Posage {}	Setup {}
outil {}	tool {}
pointe Ø{}	tip Ø{}
selon {}	by {}
prof. {}	depth {}
Corps ({})	Bodies ({})
Mur	Wall
catalogue — {}	catalog — {}
source : {}	source: {}
pas {}	step {}
Outils {}	Tools {}
Importer ({})	Import ({})
{} · nez Ø{}	{} · nose Ø{}
mandrin Ø{}	chuck Ø{}
Correction Ø	Ø correction
Taraud {}	Tap {}
Trous : {}	Holes: {}
fraisure Ø{} : {}	countersink Ø{}: {}
pointe {}°	point {}°
chanfrein Ø{}	chamfer Ø{}
lamage Ø{}	counterbore Ø{}
Fraisure Ø{}	Countersink Ø{}
Frettage Ø{} × {}	Shrink-fit Ø{} × {}
Origine {} : {}	Origin {}: {}
inverser {}	reverse {}
Foret Ø{}	Drill Ø{}
profil : {}	profile: {}
calcul : {}	computation: {}
TOUR{}	LATHE{}
filet{}	thread{}
introuvable)	not found)
Oui	Yes
Non	No
{} % du Ø{}	{} % of Ø{}
CERCLE	CIRCLE
COURBE	CURVE
PLAN	DRAWING
entraxe {}	center distance {}
{} : {} mm{}	{}: {} mm{}
Axe ↔ {}	Axis ↔ {}
CYLINDRE Ø{}	CYLINDER Ø{}
cylindre Ø{}	cylinder Ø{}
droite {}	line {}
Solide {}	Solid {}
COMPLEXE	COMPLEX
{} Mo	{} MB
erreur : {}	error: {}
Fichier .{}	File .{}
Champ {}	Field {}
Forme{}	Shape{}
Apparence{}	Appearance{}
Groupe{}	Group{}
{} Ko	{} KB
assemblage ({})	assembly ({})
assemblage : {}	assembly: {}
programme : {}	program: {}
Ouverture — {}	Opening — {}
Retirer {}	Remove {}
Localisation : {}	Location: {}
Chanfrein · {}	Chamfer · {}
{} ↔ axe {}	{} ↔ axis {}
formule : {}	formula: {}
Pilote {}.{}	Driver {}.{}
Pilote {} › {}	Driver {} › {}
Pilote {}	Driver {}
pilote {}	driver {}
chanfrein {}	chamfer {}
{} de {}	{} of {}
les {}	the {}
Chanfrein {}	Chamfer {}
Quel Ø	Which Ø
taraudage{}	tapping{}
trou{} Ø{}	hole{} Ø{}
profondeur {}	depth {}
lamage Ø	counterbore Ø
sans {}	without {}
ERREUR : {}	ERROR: {}
OCCT : {}	OCCT: {}
Fichier : {}	File: {}
relecture : {}	reload: {}
Ouvert : {}	Opened: {}
{} » est {}	{}” is {}
CONFIDENTIEL	CONFIDENTIAL
FAO · {}	CAM · {}
Posage {} — {}	Setup {} — {}
DROITE	RIGHT
GAUCHE	LEFT
DESSUS	TOP
DESSOUS	BOTTOM
Vue {}	View {}
RENDU	RENDER
{} commande{}	{} command{}
cercle Ø	circle Ø
HISTORIQUE	HISTORY
ASSEMBLAGE	ASSEMBLY
MASSE	MASS
USINAGE	MACHINING
PLANCHE	SHEET
ASSEMBLAGE · {}	ASSEMBLY · {}
{} : {} commande{}	{}: {} command{}
Planche {}	Sheet {}
FONCTION	FEATURE
OUTIL	TOOL
POSAGE	SETUP
RELATION	CONSTRAINT
COTE	DIMENSION
MASSE {}	MASS {}
Plan : {}	Drawing: {}
corps {}	body {}
Ouverte : {}	Opened: {}
Papier {}	Paper {}
PROJET	PROJECT
INDICE	REVISION
Coupe {}-{}	Section {}-{}
TEXTE	TEXT
CHAMP	FIELD
FILIGRANE	WATERMARK
contrainte {}	constraint {}
{} — vue {}	{} — view {}
Cotes ({})	Dimensions ({})
Ancrage : {}	Anchor: {}
COUPE {}-{}	SECTION {}-{}
Lamage Ø{} ↧{}	Counterbore Ø{} ↧{}
cadre {} / {}	frame {} / {}
redevenu(s) normal(aux)	back to normal
Cote Ø	Dimension Ø
cote {}	dimension {}
Ind	Rev
Coupe {}	Section {}
Brisures ({})	Breaks ({})
Bulles{}	Balloons{}
Sur	On
TANGENTE	TANGENT
CACHE	HIDDEN
COTES	DIMENSIONS
HACHURES	HATCHING
CADRE	FRAME
CARTOUCHE	TITLE BLOCK
ESQUISSE	SKETCH
FILETAGE	THREAD
Calcul : {} % ({} / {})	Computing: {} % ({} / {})
Uni	Plain
Affinage : {} / {}	Refinement: {} / {}
Relief : {}	Relief: {}
Brouillon : {}	Draft: {}
Corps: {} ({} visibles) · Tris≈{} · {}	Bodies: {} ({} visible) · Tris≈{} · {}
non sauvé	not saved
sauvé	saved
Pièce gardée illisible ({}) — recalcul complet	Stored part unreadable ({}) — full recompute
Image de la pièce : {} résultat(s) de suppression de face laissé(s) hors du fichier (−{} Mo bruts), recalculé(s) en fond à l'ouverture	Part image: {} face-deletion result(s) left out of the file (−{} MB raw), recomputed in the background on opening
Enregistrement : fin du calcul attendue pour joindre l'image de la pièce	Saving: waiting for the computation to finish to attach the part image
Pièce gardée périmée (elle ne correspond plus au calcul de cette version) — recalculée	Stored part out of date (it no longer matches this version's computation) — recomputed
Mise à jour depuis l'assemblage : {}	Updated from the assembly: {}
{} passe(s) sans entrée par le côté : rien ne laisse descendre le disque à côté de la pièce (usinez d'abord l'extérieur, ou prenez un disque plus petit)	{} pass(es) without side entry: nothing lets the disc go down beside the part (machine the outside first, or use a smaller disc)
Le col (Ø{}) frotte la matière au-dessus de la rainure (jusqu'à {} mm) : rainure trop profonde pour cette fraise (maxi {} mm), ou brut pas encore enlevé autour de la pièce	The neck (Ø{}) rubs the material above the groove (up to {} mm): groove too deep for this cutter (max {} mm), or stock not yet removed around the part
Disque plus épais que la rainure : il taille {} mm plus haut que demandé	Disc thicker than the groove: it cuts {} mm higher than requested
Décalage dans la paroi plus grand que le rayon du disque : la fraise est ramenée sur le contour	Offset into the wall larger than the disc radius: the cutter is brought back onto the contour
{} passe(s) où le disque descend ou remonte dans la matière : quelque chose gêne là où il descend (autre partie de la pièce, bridage…) : changez la longueur de la zone d'entrée ou de sortie (onglet Entrées)	{} pass(es) where the disc goes down or up in material: something is in the way where it descends (another area of the part, clamping…): change the length of the entry or exit zone (Entries tab)
Le col (Ø{}) frotte la matière au-dessus de la découpe (jusqu'à {} mm) : profondeur trop grande pour cette fraise (maxi {} mm), ou trop de brut à traverser devant la pièce	The neck (Ø{}) rubs the material above the cut (up to {} mm): depth too large for this cutter (max {} mm), or too much stock to go through in front of the part
Disque plus épais que la découpe : il taille {} mm plus haut que demandé	Disc thicker than the cut: it cuts {} mm higher than requested
Profondeur 0 : le disque touche la pièce sans la tailler	Depth 0: the disc touches the part without cutting it
Choisissez la zone de la poche dans l'onglet Géométrie (Zone : chaîne d'arêtes du bord de la poche, esquisse ou rectangle)	Choose the pocket area in the Geometry tab (Area: edge chain of the pocket border, sketch or rectangle)
Aucune zone : rien à usiner	No area: nothing to machine
{} niveau(x) où la fraise Ø{} n'entre nulle part : poche trop étroite pour elle	{} level(s) where the Ø{} cutter fits nowhere: pocket too narrow for it
Matière que la fraise Ø{} ne peut pas atteindre au fond (coins plus serrés que son rayon, passages trop étroits) : {} mm² — prendre une fraise plus petite en reprise	Material the Ø{} cutter cannot reach at the floor (corners tighter than its radius, passages too narrow): {} mm² — use a smaller cutter for rest machining
Choisissez la zone dans l'onglet Géométrie (Zone : chaîne d'arêtes du bord de la poche ou de la rainure, esquisse ou rectangle)	Choose the area in the Geometry tab (Area: edge chain of the pocket or slot border, sketch or rectangle)
{} niveau(x) où la fraise Ø{} n'entre nulle part : passage trop étroit pour elle	{} level(s) where the Ø{} cutter fits nowhere: passage too narrow for it
Aucune boucle : pas assez de place autour de la fraise Ø{} (il faut au moins {} mm de large) — prendre une fraise plus petite	No loop: not enough room around the Ø{} cutter (at least {} mm wide needed) — use a smaller cutter
Fraise Ø{} à plus de 70 % de la largeur à ouvrir : les copeaux s'évacuent mal. Conseillé : une fraise de 50 à 70 % de la largeur de la rainure	Ø{} cutter over 70% of the width to open: chips evacuate poorly. Recommended: a cutter 50 to 70% of the slot width
Matière que les boucles n'ont pas atteinte (coins serrés) : {} mm² — une reprise en « brut restant » avec une fraise plus petite la trouvera	Material the loops did not reach (tight corners): {} mm² — a “rest stock” operation with a smaller cutter will find it
Calcul arrêté après 2 minutes : le parcours peut être incomplet. Réduisez la zone ou augmentez la prise de côté, puis régénérez	Calculation stopped after 2 minutes: the toolpath may be incomplete. Reduce the area or increase the stepover, then regenerate
Le nom de l'assemblage « {} » ne commence pas par « {} » : rien n'est copié. Indiquer le début de son nom, ou laisser vide pour garder les mêmes noms	The assembly name “{}” does not start with “{}”: nothing is copied. Enter the start of its name, or leave empty to keep the same names
Ces fichiers sont les originaux : ils ne seront pas remplacés. • {} Choisir un autre dossier, ou indiquer un nouveau début de nom (« {} » → autre nom)	These files are the originals: they will not be replaced. • {} Choose another folder, or enter a new name prefix (“{}” → other name)
Document réparé : {} instance(s) en double, {} instance(s) orpheline(s), {} esquisse(s) d'instance abandonnée(s), {} répétition(s) plafonnée(s) à {} copies	Document repaired: {} duplicate instance(s), {} orphan instance(s), {} abandoned instance sketch(es), {} pattern(s) capped at {} copies
Document réparé : {} esquisse(s) vide(s) retirée(s) du fil	Document repaired: {} empty sketch(es) removed from the timeline
Nom de congé/chanfrein réaligné sur la géométrie réelle : {} fonction(s) (des arêtes avaient été perdues)	Fillet/chamfer name realigned with the actual geometry: {} feature(s) (edges had been lost)
Antériorité : {} lien(s) vers une fonction placée plus loin — {}	Precedence: {} link(s) to a feature placed later — {}
Enregistrement : {} non joint ({})	Saving: {} not attached ({})
Enregistrement : {} ms — {}	Saving: {} ms — {}
PLAN : {}	DRAWING: {}
Affichage restauré depuis le cache — rejeu exact en cours	Display restored from the cache — exact replay in progress
Prêt. Esquisse → Extrusion → Export. Même navigation que le viewer	Ready. Sketch → Extrude → Export. Same navigation as the viewer
La tige de l'usinage	The machining stem
HISTOIRE DE L'USINAGE	MACHINING HISTORY
LES PLANCHES	THE SHEETS
FRISE DES OPÉRATIONS	OPERATION TIMELINE
Extrusion	Extrusion
Congé {}	Fillet {}
Balayage {}	Sweep {}
Lissage {}	Loft {}
Coque {}	Shell {}
Dépouille {}	Draft {}
Révolution {}	Revolve {}
Symétrie {}	Mirror {}
Assemblage {}	Assembly {}
Feuille {}	Sheet {}
Copie {}	Copy {}
Combiner {}	Combine {}
Scinder {}	Split {}
Configuration {}	Configuration {}
Ébauche {}	Roughing {}
Finition {}	Finishing {}
Poche {}	Pocket {}
Surfaçage {}	Facing {}
Vue dessus	Top view
Vue dessous	Bottom view
Vue droite	Right view
Vue gauche	Left view
Vue face	Front view
Vue arrière	Back view
FACE	FRONT
IND	REV
NOM	NAME
MODIFICATION	CHANGE
QTE	QTY
REP	ITEM
OBSERVATIONS	REMARKS
CAO	CAD
FAO	CAM
encre	ink
paysage	landscape
Classique	Classic
classique	classic
{} paysage	{} landscape
A3 paysage	A3 landscape
A4 paysage	A4 landscape
brut	stock
outil	tool
outils	tools
pas	step
jeu	clearance
filet	thread
corps	body
copie	copy
cote	dimension
cotes	dimensions
coupe	cut
vue	view
vues	views
plan	plane
plans	planes
trou	hole
trous	holes
ligne	line
lignes	lines
cercle	circle
cercles	circles
courbe	curve
courbes	curves
centre	center
centres	centers
coin	corner
coins	corners
bord	edge
milieu	midpoint
sommets	vertices
esquisse	sketch
lamage	counterbore
chanfrein	chamfer
chanfreins	chamfers
conge	fillet
coque	shell
balayage	sweep
lissage	loft
maillage	mesh
rainure	groove
gorge	groove
rainures	grooves
clavette	key
joint	O-ring
tige	rod
axe	axis
droite	right
gauche	left
haut	top
bas	bottom
dessus	top
dessous	bottom
avant	front
sans	without
avec	with
aucun	none
aucune	none
tous	all
toutes	all
tout	all
autre	other
autres	others
nouveau	new
neuf	new
choisir	choose
choix	choice
masquer	hide
masque	hidden
afficher	show
ajouter	add
supprimer	delete
retirer	remove
remplacer	replace
copier	copy
coller	paste
annuler	cancel
annule	canceled
confirmer	confirm
fermer	close
ouvrir	open
enregistrer	save
renommer	rename
modifier	edit
figer	freeze
fixe	fixed
libre	free
libres	free
verre	glass
bois	wood
cuir	leather
laiton	brass
cuivre	copper
acier	steel
inox	stainless steel
aluminium	aluminum
alu	aluminum
titane	titanium
noir	black
blanc	white
rouge	red
vert	green
bleu	blue
jaune	yellow
gris	gray
sable	sand
froide	cold
chaude	warm
lourd	heavy
lourde	heavy
gros	coarse
fin	fine
grossier	coarse
moyen	medium
moyenne	medium
rapide	rapid
avance	feed
fraisage	milling
tournage	turning
tourner	rotate
usinable	machinable
ébauche	roughing
finition	finishing
reprise	rest machining
poche	pocket
poches	pockets
paroi	wall
parois	walls
fond	floor
flanc	flank
brouillon	draft
matiere	material
Matiere	Material
masse	mass
valeur	value
valeurs	values
formule	formula
largeur	width
longueur	length
hauteur	height
profondeur	depth
rayon	radius
rayons	radii
nombre	number
quantite	quantity
variante	variant
fichier	file
fichiers	files
dossier	folder
illisible	unreadable
introuvable	not found
invalide	invalid
inconnu	unknown
inconnue	unknown
partiel	partial
importer	import
exporter	export
tableau	table
vitre	panel
vitres	panels
porte	door
portes	doors
plateau	tabletop
traverse	cross member
traverses	cross members
pieds	feet
pied	foot
serrage	clamping
jauge	thickness
sens	direction
inverse	reversed
inverser	reverse
tangente	tangent
tangentes	tangents
relation	constraint
relations	constraints
contrainte	constraint
contraintes	constraints
liaison	joint
posage	setup
posages	setups
composant	component
occurrence	instance
occurrences	instances
assemblage	assembly
fonction	feature
fonctions	features
piece	part
morceau	piece
morceaux	pieces
solide	solid
solides	solids
automatique	automatic
manuel	manual
usuel	usual
selon	along
puis	then
depuis	from
entre	between
sur	on
dans	in
lu	read
attente	waiting
absente	missing
absent	missing
droit	straight
court	short
plein	full
vide	empty
ouvert	open
ouverte	open
fixes	fixed
visibles	visible
geler	freeze
bride	clamp
nord	north
sud	south
est	east
ouest	west
nuit	night
Aligner	Align
Arrondir	Round
Bouchon	Plug
Brisures	Breaks
Continuer	Continue
Depuis	From
Enregistrement	Saving
Extraire	Extract
Fait	Done
Fois	Times
Fonctions	Features
Goulotte	Trunking
Hachures	Hatching
Lieu	Location
Navigateur	Browser
Ouvert	Open
Ouverte	Open
Papier	Paper
Pignon	Pinion
Pointe	Tip
Porte	Door
Propre	Clean
Rapport	Ratio
Rebrancher	Reattach
Repris	Reused
Retire	Removes
Seulement	Only
Suivant	Next
Usiner	Machine
Affinage	Refinement
Aire	Area
COPIE	COPY
COUPE	SECTION
PIGNON	PINION
PANNEAU	PANEL
PLATEAU	TABLETOP
ERREUR	ERROR
VUE	VIEW
Liens	Links
Plan de coupe global sur les corps visibles ; le curseur couvre l'emprise des corps sur l'axe choisi	Global section plane on visible bodies; the slider covers the extent of the bodies along the chosen axis
OCCT: prêt — prismes exacts, booléens Fuse/Cut, congés toutes arêtes, STEP	OCCT: ready — exact prisms, Fuse/Cut booleans, fillets on all edges, STEP
prêt	ready
valeur, formule (L/2 + 3) ou « nom = valeur » ; la formule reste dans le champ	value, formula (L/2 + 3) or “name = value”; the formula stays in the field
ƒx : valeur, formule (L/2 + 3) ou « nom = valeur » ; la formule reste dans le champ	ƒx: value, formula (L/2 + 3) or “name = value”; the formula stays in the field
Marge 20 mm à gauche (reliure), 10 mm ailleurs, trait 0,7 mm, zones, centrage, coins de coupe	20 mm margin on the left (binding), 10 mm elsewhere, 0.7 mm line, zones, centering, trimming marks
Marges 12 mm, liseré intérieur	12 mm margins, inner border
Largeur totale du tableau des révisions	Total width of the revision table
vide : automatique	empty: automatic
Longueur = {}	Length = {}
Entraxe = {}	Center distance = {}
Cotes : {} = {}	Dimensions: {} = {}
ERREUR] {}	ERROR] {}
limite]{}	limit]{}
{} radiaux	{} radial
{} axiaux	{} axial
en cercle	in a circle
Profilés et bâtis/{}	Profiles and frames/{}
{} arêtes choisies	{} edges selected
{} arête choisie	{} edge selected
exemple, lecture seule	example, read-only
le site a répondu {}	the site answered {}
Importer un exemple	Import an example
Ouvrir un exemple	Open an example
Fichiers STEP du dossier Exemples de ConceptCAD, pour essayer l’import	STEP files from the ConceptCAD Examples folder, to try importing
Pièces du dossier Exemples de ConceptCAD, en lecture seule : vous pouvez les modifier pour essayer, Ctrl+S les enregistre sur votre PC	Parts from the ConceptCAD Examples folder, read-only: you can change them to try things out, Ctrl+S saves them on your PC
Importer un fichier de mon PC	Import a file from my PC
Ouvrir un fichier de mon PC	Open a file from my PC
Lecture de la liste des exemples	Reading the list of examples
Aucun exemple de ce genre sur le site	No example of this kind on the site
La liste des exemples est introuvable sur le site	The list of examples cannot be found on the site
Clic : importer	Click: import
Clic : ouvrir	Click: open
Ouverture de l’exemple « {} »	Opening the example “{}”
Exemple « {} » ouvert en lecture seule : Ctrl+S l’enregistre sur votre PC	Example “{}” opened read-only: Ctrl+S saves it on your PC
Lecture de l’exemple « {} »	Reading the example “{}”
Import impossible : {}	Import failed: {}
Style cartoon	Cartoon style
Feutre noir	Black marker
Bande dessinée	Comic book
Pièce peinte en aplats puis repassée au feutre : feutre noir, ou bande dessinée (ombre en trame de points), sur fond clair ou sombre — environnement « Actuel »	Part painted in flat tones then outlined with a marker: black marker, or comic book (halftone-dot shading), on a light or dark background — “Current” environment
Cartoon	Cartoon
Feutre noir — sombre	Black marker — dark
Bande dessinée — sombre	Comic book — dark
Finition du trochoïdal	Trochoidal finishing
Finition du trochoïdal {} -> {}	Trochoidal finishing {} -> {}
Fraise de finition du trochoïdal	Trochoidal finishing cutter
Retirer cette opération : la finition se fait avec la fraise du trochoïdal	Remove this operation: finishing is done with the trochoidal cutter
Finition de la poche à îlots {} -> {}	Island pocket finishing {} -> {}
Fraise de finition de la poche à îlots	Island pocket finishing cutter
Retirer cette opération : la finition se fait avec la fraise de la poche	Remove this operation: finishing is done with the pocket cutter
Faite après le trochoïdal{}, avec cette fraise : le fond à sa cote, par des tours qui s'élargissent du milieu vers les parois, puis les parois à la cote ({} tour(s)). Zone, hauteurs, surépaisseurs : se règlent dans le trochoïdal, onglet Finition	Done after the trochoidal{}, with this cutter: the floor to size, by turns widening from the middle to the walls, then the walls to size ({} turn(s)). Zone, heights, stock to leave: set in the trochoidal, Finishing tab
Faite après le trochoïdal{}, avec cette fraise : le fond à sa cote, par des tours qui s'élargissent du milieu vers les parois. Zone, hauteurs, surépaisseurs : se règlent dans le trochoïdal, onglet Finition	Done after the trochoidal{}, with this cutter: the floor to size, by turns widening from the middle to the walls. Zone, heights, stock to leave: set in the trochoidal, Finishing tab
Faite après le trochoïdal{}, avec cette fraise : les parois à la cote ({} tour(s)). Zone, hauteurs, surépaisseurs : se règlent dans le trochoïdal, onglet Finition	Done after the trochoidal{}, with this cutter: the walls to size ({} turn(s)). Zone, heights, stock to leave: set in the trochoidal, Finishing tab
Après les boucles, un tour le long des parois à la cote : il efface les petites crêtes laissées entre deux boucles. Décochée : les boucles vont jusqu'à la cote (crêtes laissées)	After the loops, one turn along the walls to size: it removes the small scallops left between two loops. Unchecked: the loops go to size (scallops left)
Tours	Turns
Nombre de tours de finition des parois : l'épaisseur laissée par les boucles est partagée entre eux, le dernier est à la cote. 1 = un seul tour	Number of wall finishing turns: the stock left by the loops is shared between them, the last one is to size. 1 = a single turn
Nombre de passes en Z de la finition des parois, entre le Haut et le Bas : 1 = un tour à pleine hauteur, 2 = mi-hauteur puis le fond… 0 ou vide = valeur proposée : après chaque passe en Z des boucles ; avec une autre fraise, 2 × son Ø au plus par palier. Une valeur saisie : toutes les boucles d'abord, la finition ensuite	Number of Z passes of the wall finishing, between Top and Bottom: 1 = one full-height turn, 2 = mid-height then the floor… 0 or empty = suggested value: after each Z pass of the loops; with another cutter, at most 2 × its Ø per step. With a value entered: all the loops first, finishing afterwards
proposé : 2 × Ø au plus	suggested: 2 × Ø at most
proposé : comme les boucles	suggested: same as the loops
Les boucles s'arrêtent un peu au-dessus du fond ; la finition le reprend ensuite à la cote, par des tours qui s'élargissent du milieu vers les parois, avant de finir les parois. Décochée : les boucles vont jusqu'au fond	The loops stop slightly above the floor; finishing then takes it to size, by turns widening from the middle to the walls, before finishing the walls. Unchecked: the loops go down to the floor
Épaisseur que les boucles laissent au fond (mm) : la finition du fond l'enlève. 0 = le fond est fait par les boucles	Stock the loops leave on the floor (mm): floor finishing removes it. 0 = the floor is done by the loops
Pas du fond	Floor stepover
Écart entre deux tours de la finition du fond (mm). Proposé : 60 % du plat de la fraise qui fait la finition ; jamais plus de 90 %. 0 ou vide = valeur proposée	Distance between two turns of the floor finishing (mm). Suggested: 60 % of the flat of the finishing cutter; never more than 90 %. 0 or empty = suggested value
Fraise de finition : une autre fraise fait la finition dans une opération « Finition du trochoïdal », juste après celle-ci (changement d'outil). Même fraise : la finition se fait dans cette opération	Finishing cutter: another cutter does the finishing in a “Trochoidal finishing” operation, right after this one (tool change). Same cutter: finishing is done in this operation
Les boucles s'arrêtent aux épaisseurs laissées ; cette fraise fait ensuite le fond, puis les parois : opération suivante de la liste	The loops stop at the stock left; this cutter then does the floor, then the walls: next operation in the list
Les boucles s'arrêtent à l'épaisseur laissée au fond ; cette fraise fait ensuite le fond : opération suivante de la liste	The loops stop at the stock left on the floor; this cutter then does the floor: next operation in the list
Les boucles s'arrêtent à l'épaisseur laissée aux parois ; cette fraise fait ensuite les parois : opération suivante de la liste	The loops stop at the stock left on the walls; this cutter then does the walls: next operation in the list
Reste à la fin · Parois	Left at the end · Walls
Surépaisseur laissée sur les parois à la fin de l'opération, finition comprise (mm). 0 = parois à la cote	Stock left on the walls at the end of the operation, finishing included (mm). 0 = walls to size
Surépaisseur laissée au fond à la fin de l'opération, finition comprise (mm). 0 = fond à la cote	Stock left on the floor at the end of the operation, finishing included (mm). 0 = floor to size
{} tour(s) de finition du fond	{} floor finishing turn(s)
Contrôle de cote : la variable {} sert à deux opérations — donnez un numéro différent à chacune	Dimension check: variable {} is used by two operations — give each a different number
CONTROLE DE COTE : {} = correction de la derniere passe, en mm par paroi, + = enlever plus, maxi {} - {}	DIMENSION CHECK: {} = last pass correction, in mm per wall, + = remove more, max {} - {}
VALEUR GARDEE, non remise a zero	VALUE KEPT, not reset to zero
Contrôle de cote : pas écrit pour une opération en plan incliné — les deux passes de finition s’enchaînent sans arrêt ni variable	Dimension check: not written for an operation in a tilted plane — the two finishing passes follow each other with no stop and no variable
Contrôle de cote : la finition se fait en deux tours égaux. Après le premier, la fraise remonte, la broche s’arrête et le programme attend : vous mesurez la pièce, vous entrez l’écart dans une variable de la machine, puis Départ cycle — le dernier tour se fait avec cette correction	Dimension check: finishing is done in two equal laps. After the first, the cutter lifts, the spindle stops and the program waits: you measure the part, enter the deviation in a machine variable, then Cycle start — the last lap runs with that correction
contrôle de cote	dimension check
Contrôle de cote avant le dernier tour	Dimension check before the last lap
Toujours (M0)	Always (M0)
Le programme s’arrête à chaque pièce	The program stops at every part
Si demandé (M1)	On request (M1)
Le programme ne s’arrête que si « arrêt optionnel » est enclenché au pupitre : première pièce, puis de temps en temps	The program stops only if “optional stop” is switched on at the panel: first part, then now and then
Arrêt du programme avant le dernier tour	Program stop before the last lap
correction n°	correction no.
Rang de la variable de correction : chaque opération contrôlée du programme a le sien. La variable de la machine est rappelée dessous	Rank of the correction variable: each checked operation of the program has its own. The machine variable is shown below
correction maxi	max correction
Plus grande correction acceptée, en plus ou en moins (mm par paroi). Au-delà, le programme s’arrête de nouveau et demande de corriger la variable : une faute de frappe ne part jamais dans la pièce	Largest accepted correction, plus or minus (mm per wall). Beyond it, the program stops again and asks to correct the variable: a typing mistake never goes into the part
Série de pièces identiques : la variable n’est pas remise à zéro au début du programme, la correction de la pièce précédente sert à la suivante. Décoché : chaque lancement repart de zéro	Batch of identical parts: the variable is not reset to zero at program start, the previous part’s correction is used for the next one. Unticked: every run starts from zero
correction gardée	correction kept
Garder la correction d’une pièce à l’autre	Keep the correction from one part to the next
Variable {} de la machine, en mm par paroi : + enlève plus de matière, − en laisse. Le premier tour laisse {} mm sur la paroi ; le dernier en enlève autant, plus la correction	Machine variable {}, in mm per wall: + removes more material, − leaves some. The first lap leaves {} mm on the wall; the last removes as much, plus the correction
Correction gardée : remettez {} à zéro à la main quand vous changez de fraise ou de pièce	Correction kept: reset {} to zero by hand when you change cutter or part
Décoché : arrêt optionnel M1 — la machine ne s’arrête que si « arrêt optionnel » est enclenché au pupitre (première pièce, puis de temps en temps). Coché : M0 — le programme s’arrête à chaque pièce	Unticked: optional stop M1 — the machine only stops when “optional stop” is switched on at the control panel (first part, then now and then). Ticked: M0 — the program stops at every part
arrêt M0	M0 stop
M0 (arrêt à chaque pièce)	M0 (stop at every part)
Ébauche uniquement	Roughing only
Le programme ne fait que l’ébauche : elle s’arrête à la surépaisseur, la finition n’est pas écrite. Décocher les deux cases : l’ébauche se fait, puis la finition	The program only does the roughing: it stops at the stock allowance, the finishing is not written. Untick both boxes: roughing is done, then finishing
Finition uniquement	Finishing only
Le programme ne fait que la finition (l’ébauche a déjà été faite). Décocher les deux cases : l’ébauche se fait, puis la finition	The program only does the finishing (the roughing has already been done). Untick both boxes: roughing is done, then finishing
Finition uniquement : choisissez d’abord une fraise de finition (ce peut être la même fraise)	Finishing only: first choose a finishing cutter (it can be the same cutter)
Aucune des deux : l’ébauche se fait, puis la finition. Un arrêt optionnel M1 les sépare dans le programme (il n’agit que si « arrêt optionnel » est enclenché au pupitre)	Neither: roughing is done, then finishing. An optional stop M1 separates them in the program (it only acts when “optional stop” is switched on at the control panel)
Hors du programme : « Ébauche uniquement » ou « Finition uniquement » est cochée dans l’onglet Finition	Left out of the program: “Roughing only” or “Finishing only” is ticked in the Finishing tab
Finition de la poche {} -> {}	Pocket finishing {} -> {}
Finition de la poche	Pocket finishing
Ce que fait le programme, la fraise de finition, puis les passes des parois et du fond : l’ébauche laisse d’elle-même leur épaisseur	What the program does, the finishing cutter, then the wall and floor passes: roughing leaves their thickness by itself
Faite après l’opération{}. Zone, hauteurs, passes et épaisseurs se règlent dans cette opération, onglet Finition	Done after operation{}. Area, heights, passes and thicknesses are set in that operation, Finishing tab
Même valeur que dans l’onglet Finition : ce que l’ébauche laisse, enlevé ensuite par la finition	Same value as in the Finishing tab: what roughing leaves, then removed by finishing
Décalage sur les parois sans passe de finition (mm) : épaisseur laissée sur la pièce, 0 = à la cote. Même valeur que « Matière à laisser »	Wall offset without a finishing pass (mm): thickness left on the part, 0 = to size. Same value as “Stock to leave”
Décalage sur le fond sans passe de finition (mm) : épaisseur laissée sur la pièce, 0 = à la cote. Même valeur que « Matière à laisser »	Floor offset without a finishing pass (mm): thickness left on the part, 0 = to size. Same value as “Stock to leave”
laisser	leave
Surépaisseur sur les côtés : l’ébauche s’arrête à cette distance des parois	Allowance on the sides: roughing stops at this distance from the walls
Contrôle de cote : au moins deux passes. Après la première, la fraise remonte, la broche s’arrête et le programme attend : vous mesurez la pièce, vous entrez l’écart dans une variable de la machine, puis Départ cycle — les passes suivantes se font avec cette correction	Size check: at least two passes. After the first, the cutter retracts, the spindle stops and the program waits: you measure the part, enter the deviation in a machine variable, then Cycle start — the following passes use this correction
Mesure après la 1re passe	Measure after the 1st pass
Variable {} de la machine, en mm par paroi : + enlève plus de matière, − en laisse. La 1re passe laisse {} mm sur la paroi ; la suite en enlève autant, plus la correction	Machine variable {}, in mm per wall: + removes more material, − leaves some. The 1st pass leaves {} mm on the wall; the rest removes as much, plus the correction
Ébauche puis finition	Roughing then finishing
Le programme fait l’ébauche, puis la finition. Un arrêt optionnel M1 les sépare : il n’agit que si « arrêt optionnel » est enclenché au pupitre	The program does roughing, then finishing. An optional stop M1 separates them: it only acts when “optional stop” is switched on at the control panel
Ébauche seule	Roughing only
Le programme ne fait que l’ébauche : elle laisse l’épaisseur de la finition, qui n’est pas écrite	The program only does roughing: it leaves the finishing thickness, and finishing is not written
Finition seule	Finishing only
Le programme ne fait que la finition : l’ébauche a déjà été faite	The program only does finishing: roughing has already been done
Fraise de finition. Une autre fraise : la finition est l’opération suivante de la liste, avec un changement d’outil. Même fraise : pas de changement d’outil	Finishing cutter. Another cutter: finishing is the next operation in the list, with a tool change. Same cutter: no tool change
1 passe de	1 pass of
Nombre de passes de finition, toutes de la même épaisseur ; la dernière est à la cote	Number of finishing passes, all of the same thickness; the last one is to size
passes de	passes of
passe de	pass of
Épaisseur enlevée à chaque passe (mm). L’ébauche laisse d’elle-même le total : nombre de passes × épaisseur	Thickness removed by each pass (mm). Roughing leaves the total by itself: number of passes × thickness
l’ébauche laisse {}	roughing leaves {}
Finir les parois : des tours à la cote, après l’ébauche. Décochée : l’ébauche va jusqu’à la cote	Finish the walls: laps to size, after roughing. Unticked: roughing goes to size
Chaque passe des parois est faite en autant de hauteurs : 1 = un tour à pleine hauteur, 2 = mi-hauteur puis le fond…{}	Each wall pass is done at that many heights: 1 = one lap at full height, 2 = mid-height then the bottom…{}
0 = valeur proposée : comme les boucles ; avec une autre fraise, 2 × son Ø au plus	0 = suggested value: same as the loops; with another cutter, at most 2 × its Ø
Les trous ronds sont ignorés : seulement les parois, le contour et les îlots. Décochée : la fraise fait aussi le tour des trous	Round holes are ignored: only the walls, the contour and the islands. Unticked: the cutter also goes around the holes
Finir le fond : il est repris à la cote après l’ébauche, avant les parois. Décochée : l’ébauche va jusqu’au fond	Finish the floor: it is taken to size after roughing, before the walls. Unticked: roughing goes down to the floor
Finir le fond : la fraise reprend le fond à la cote sur toute la largeur ébauchée le long du profil, avant les parois. Décochée : l’ébauche va jusqu’au Bas	Finish the floor: the cutter takes the floor to size over the whole roughed width along the profile, before the walls. Unticked: roughing goes down to the Bottom
Opération réglée avec une version d’avant : la finition est faite au fil de l’ébauche, sans arrêt M1 entre les deux. Dès que vous changez un réglage ici, elle se fait après toute l’ébauche	Operation set with an earlier version: finishing is done along with roughing, with no M1 stop between them. As soon as you change a setting here, it is done after all the roughing
fond, {}	floor, {}
parois, {}	walls, {}
un tour à la cote	one lap to size
Hors du programme : « Ébauche seule » ou « Finition seule » est choisi dans l’onglet Finition	Left out of the program: “Roughing only” or “Finishing only” is selected in the Finishing tab
Contrôle de cote : la variable {} sert deux fois — donnez un numéro différent à chaque correction	Size check: variable {} is used twice — give each correction a different number
Contrôle de cote : pas écrit pour une opération en plan incliné — les passes de finition s’enchaînent sans arrêt ni variable	Size check: not written for an operation on a tilted plane — the finishing passes follow on with no stop and no variable
{} : au moins deux passes. Après la première, la fraise remonte, la broche s’arrête et le programme attend : vous mesurez la pièce, vous entrez l’écart dans une variable de la machine, puis Départ cycle — les passes suivantes se font avec cette correction	{}: at least two passes. After the first one, the cutter retracts, the spindle stops and the program waits: you measure the part, enter the difference in a machine variable, then press Cycle start — the next passes are cut with that correction
Contrôle du fond	Floor check
Contrôle de cote	Size check
Rang de la variable de correction : chaque mesure du programme a la sienne. La variable de la machine est rappelée dessous	Number of the correction variable: each measurement in the program has its own. The machine variable is shown below
Arrêt de mesure	Measuring stop
Plus grande correction acceptée, en plus ou en moins (mm). Au-delà, le programme s’arrête de nouveau et demande de corriger la variable : une faute de frappe ne part jamais dans la pièce	Largest correction accepted, plus or minus (mm). Beyond it, the program stops again and asks you to fix the variable: a typing mistake never reaches the part
Parois : variable {} de la machine, en mm par paroi. + enlève plus de matière, − en laisse. La 1re passe laisse {} mm sur la paroi	Walls: machine variable {}, in mm per wall. + removes more material, − leaves some. The 1st pass leaves {} mm on the wall
Fond : variable {} de la machine, en mm en Z. + descend plus bas, − reste plus haut. La 1re passe laisse {} mm au fond	Floor: machine variable {}, in mm in Z. + goes lower, − stays higher. The 1st pass leaves {} mm on the floor
Correction gardée : remettez la variable à zéro à la main quand vous changez de fraise ou de pièce	Correction kept: reset the variable to zero by hand when you change the cutter or the part
G{} ({}) : pas encore simulé, la suite peut différer de la machine	G{} ({}): not simulated yet, what follows may differ from the machine
G{} : code inconnu du pupitre	G{}: code unknown to the panel
M{} : fonction propre à la machine, pas simulée	M{}: machine-specific function, not simulated
Axe {} commandé : cette machine a trois axes, le mouvement n’est pas simulé	Axis {} commanded: this machine has three axes, the move is not simulated
Paramètre pas compris : P{}	Parameter not understood: P{}
Pupitre simulé Fagor 8065 ou Siemens 840D : joue le vrai programme ligne par ligne (celui du posage, ou un fichier) et signale les soucis avant la machine	Simulated Fagor 8065 or Siemens 840D panel: plays the real program line by line (the setup’s, or a file) and reports problems before the machine does
Joue le vrai programme Fagor ou Siemens ligne par ligne, comme sur la machine, et signale les soucis avant de lancer	Plays the real Fagor or Siemens program line by line, as on the machine, and reports problems before you start
Déplacement avec D0 : la longueur de l’outil n’est pas prise en compte (il manque D1)	Move with D0: the tool length is not taken into account (D1 is missing)
Hélice à plusieurs tours (TURN) : un seul tour est simulé	Multi-turn helix (TURN): only one turn is simulated
arc par un point	arc through a point
angle de droite	line angle
coordonnées polaires	polar coordinates
position fixe	fixed position
décalage programmé	programmed offset
approche douce	soft approach
arc par son angle	arc by its angle
taraudage avec compensation	tapping with compensating chuck
Cycle de perçage sans position X Y connue	Drilling cycle without a known X Y position
{} : plan de retour, plan de référence ou profondeur absent	{}: return plane, reference plane or depth missing
{} : plans dans le mauvais ordre (retour, référence, fond) — la machine s’arrête en alarme	{}: planes in the wrong order (return, reference, bottom) — the machine stops with an alarm
{} : première profondeur nulle	{}: first depth is zero
CYCLE84 sans pas de filetage	CYCLE84 without a thread pitch
CYCLE84 avec brise-copeaux : simulé en une seule passe	CYCLE84 with chip breaking: simulated in one pass
Sous-programme {} : absent de ce fichier, pas simulé — la suite peut différer de la machine	Subprogram {}: not in this file, not simulated — what follows may differ from the machine
{} ({}) : pas encore simulé, la suite peut différer de la machine	{} ({}): not simulated yet, what follows may differ from the machine
G500 : origine pièce annulée, les cotes partent de l’origine de base de la machine	G500: part origin cancelled, coordinates start from the machine’s base origin
Programme en pouces ({})	Program in inches ({})
G96 : vitesse de coupe constante, pas simulée	G96: constant cutting speed, not simulated
{} : code inconnu du pupitre	{}: code unknown to the panel
Axe {} incliné : pas encore simulé, le trajet n’est ni montré ni contrôlé jusqu’au retour à plat	Axis {} tilted: not simulated yet, the path is neither shown nor checked until it returns to flat
H{} : fonction propre à la machine, pas simulée	H{}: machine-specific function, not simulated
{} : autre broche, pas simulée	{}: other spindle, not simulated
Axe {} : pas simulé	Axis {}: not simulated
Parenthèse pas fermée : {}	Unclosed parenthesis: {}
TRAORI : les mouvements sont montrés outil vertical	TRAORI: moves are shown with a vertical tool
Variable de la machine {} : inconnue du pupitre	Machine variable {}: unknown to the panel
Décalage {} : pris en compte ; l’écran montre les cotes depuis l’origine pièce	{} offset: taken into account; the screen shows coordinates from the part origin
G4 sans durée (F ou S)	G4 without a duration (F or S)
Déplacement machine en X Y (SUPA) sans remontée : la fraise est encore à Z{}, sous le dessus du brut	Machine move in X Y (SUPA) without retracting: the cutter is still at Z{}, below the top of the stock
Descente en Z dans le même bloc que X Y, en revenant d’une position machine (SUPA) : la fraise arrive en biais, attention aux brides et à l’étau	Z descent in the same block as X Y, coming back from a machine position (SUPA): the cutter arrives at an angle, watch the clamps and the vice
Traversée en X Y après la descente en Z, en revenant d’une position machine (SUPA) : attention aux brides et à l’étau	Crossing in X Y after the Z descent, coming back from a machine position (SUPA): watch the clamps and the vice
CYCLE800 en mode {} : écriture des angles pas encore simulée, le trajet n’est ni montré ni contrôlé jusqu’au prochain plan	CYCLE800 in mode {}: this way of writing the angles is not simulated yet, the path is neither shown nor checked until the next plane
CYCLE800 avec _DIR 0 : le plateau ne tourne pas, il manque −1 ou 1	CYCLE800 with _DIR 0: the table does not turn, −1 or 1 is missing
Pivotement du plateau (CYCLE800) sans remonter la fraise : elle est à Z{}, la pièce ou le bridage peuvent la toucher	Table swivel (CYCLE800) without retracting the cutter: it is at Z{}, the part or the clamping may hit it
Courses non contrôlées sur les plans inclinés : les axes de la machine n’y suivent plus X Y Z	Travels not checked on tilted planes: the machine axes no longer follow X Y Z there
Plans inclinés : la pièce reste fixe à l’écran et la fraise s’incline ; sur la machine, c’est le plateau qui tourne	Tilted planes: the part stays still on screen and the cutter tilts; on the machine, the table turns
Plus de trois orientations inclinées : la matière enlevée n’est montrée que pour les trois premières. Le contrôle, lui, les prend toutes	More than three tilted orientations: removed material is shown only for the first three. The check covers all of them
Mot K sans effet dans un arc du plan G17	Word K has no effect in a G17 arc
Saut vers {} : étiquette introuvable	Jump to {}: label not found
IF sans ENDIF	IF without ENDIF
ELSE sans ENDIF	ELSE without ENDIF
WHILE sans ENDWHILE	WHILE without ENDWHILE
Boucle FOR pas comprise : {}	FOR loop not understood: {}
Répétition d’une partie du programme (REPEAT étiquette) : pas simulée	Program section repeat (REPEAT label): not simulated
Déclaration DEF pas comprise : {}	DEF declaration not understood: {}
{} : pas simulé, la suite peut différer de la machine	{}: not simulated, what follows may differ from the machine
Programme Siemens, mais ce posage est réglé sur une machine Fagor	Siemens program, but this setup is set to a Fagor machine
Programme Fagor, mais ce posage est réglé sur une machine Siemens	Fagor program, but this setup is set to a Siemens machine
Le brut écrit dans le programme n’est pas celui du posage (écart {} mm) : le contrôle prend celui du posage	The stock written in the program is not the setup’s (difference {} mm): the check uses the setup’s
Paramètres R	R parameters
Ouvrir un programme Fagor ou Siemens du disque (Fusion, retouché à la main…)	Open a Fagor or Siemens program from disk (Fusion, edited by hand…)
Paramètres du programme (P du Fagor, R du Siemens), modifiables à un arrêt M00 ou M01	Program parameters (P on Fagor, R on Siemens), editable at an M00 or M01 stop
Cotes machine (SUPA) : la fraise est montrée au-dessus de la pièce, sa vraie position n’est pas connue	Machine coordinates (SUPA): the cutter is shown above the part, its real position is not known
Mot {} : inconnu du pupitre	Word {}: unknown to the panel
M06 sans numéro d’outil T	M06 without a T tool number
G4 sans durée K	G4 without a K duration
Réglage R ou Q du cycle G{} : pas simulé	R or Q setting of cycle G{}: not simulated
Position machine (G53) : la fraise est montrée au-dessus de la pièce	Machine position (G53): the cutter is shown above the part
Mot {} sans effet dans un déplacement droit	Word {} has no effect in a straight move
Le programme se termine sans M30	The program ends without M30
Pas de brut dans ce posage : les rapides et les collisions ne sont pas contrôlés	No stock in this setup: rapids and collisions are not checked
Outil T{} absent des outils du posage : simulé comme une fraise de 10 mm	Tool T{} is not in the setup’s tools: simulated as a 10 mm cutter
L’outil passe {} mm sous le brut : attention à la table ou à l’étau	The tool goes {} mm below the stock: watch the table or the vice
Course {} dépassée de {} mm	{} travel exceeded by {} mm
Course {} trop courte : le programme demande {} mm, la machine en a {}	{} travel too short: the program needs {} mm, the machine has {}
Rapide dans la matière : la fraise y entre de {} mm en G0	Rapid into material: the cutter goes {} mm deep in G0
Collision : le porte-outil entre de {} mm dans la matière	Collision: the tool holder goes {} mm into the material
Collision : la queue de l’outil entre de {} mm dans la matière	Collision: the tool shank goes {} mm into the material
Contrôle dans la matière impossible : {}	Material check impossible: {}
Pupitre : seul le fraisage est simulé pour l’instant. Choisissez un posage de fraisage	Control panel: only milling is simulated for now. Choose a milling setup
Les parcours ne sont plus à jour : cliquez « Tout régénérer », puis F1	The toolpaths are out of date: click “Regenerate all”, then F1
Aucune opération active dans ce posage : ajoutez-en une, ou ouvrez un programme (F2)	No active operation in this setup: add one, or open a program (F2)
Écriture du programme	Writing the program
Programme impossible à écrire : {}	The program cannot be written: {}
Programme illisible : {}	Unreadable program: {}
Aucun déplacement dans ce programme	No move in this program
Fichier illisible : {}	Unreadable file: {}
PRÊT	READY
EN EXÉCUTION	RUNNING
ARRÊTÉ	STOPPED
BLOC TERMINÉ	BLOCK DONE
ARRÊT PROGRAMME	PROGRAM STOP
TERMINÉ	FINISHED
SOUCI	PROBLEM
ATTEND UNE CORRECTION	WAITING FOR A CORRECTION
ARRÊT D’URGENCE	EMERGENCY STOP
Pupitre simulé	Simulated control panel
Fermer le pupitre (Échap)	Close the panel (Esc)
Molette : parcourir le programme à l’arrêt	Wheel: scroll through the program while stopped
Temps estimé : avance réduite dans les rayons et accélération progressive (réglages du posage, onglet Temps)	Estimated time: feed reduced in radii and progressive acceleration (setup settings, Time tab)
Avance en rayon	Feed in radii
Reprise après rayon	Recovery after radius
Vitesse réelle à l'entrée d'un rayon ou dans un angle, après une droite ou une longue courbe, en % de l'avance programmée. Une hélice ou une spirale continue garde l'avance indiquée. Sert seulement au temps estimé et à la simulation : le programme ne change pas. 100 = aucun ralentissement	Actual speed at the start of a radius or in a corner, after a straight or a long curve, as % of the programmed feed. A continuous helix or spiral keeps the programmed feed. Only used for the estimated time and the simulation: the program does not change. 100 = no slowdown
Distance (mm) pour retrouver la pleine avance après un rayon, et pour ralentir avant le suivant. Sert seulement au temps estimé et à la simulation. 0 = immédiat	Distance (mm) to regain full feed after a radius, and to slow down before the next one. Only used for the estimated time and the simulation. 0 = immediate
Arrêt optionnel : allumé, le programme s’arrête aux M01 ; éteint, il les passe sans s’arrêter	Optional stop: when lit, the program stops at each M01; when off, it runs through them without stopping
M01 passé sans arrêt (ligne {}) : touche M01 éteinte	M01 passed without stopping (line {}): M01 key is off
S’arrêter après chaque bloc	Stop after each block
Broche : −10 %	Spindle: −10%
Broche à 100 %	Spindle at 100%
Broche : +10 %	Spindle: +10%
Avance en %	Feed in %
Vitesse de la simulation	Simulation speed
Accélère la simulation : ce réglage n’existe pas sur la machine	Speeds up the simulation: this setting does not exist on the machine
Retour au début du programme, brut remis en entier	Back to the start of the program, stock made whole again
Départ du programme	Program start
Arrêt du programme	Program stop
Arrêt d’urgence ; cliquer de nouveau pour le relâcher	Emergency stop; click again to release it
Commande	Command
Actuel	Actual
Reste	To go
F réel	F actual
S réel	S actual
Total estimé	Estimated total
Broche	Spindle
Avance	Feed
Marche / arrêt	Start / stop
Programme du posage	Setup program
Écrit et charge le programme du posage courant	Writes and loads the current setup’s program
Ouvrir un fichier	Open a file
Soucis	Problems
Liste des soucis trouvés : un clic amène la machine juste avant	List of problems found: a click takes the machine to just before
Paramètres P	P parameters
Courses	Travels
Courses de la machine, pour signaler les dépassements	Machine travels, to report overruns
Montrer ou cacher la pièce finie dans la vue 3D	Show or hide the finished part in the 3D view
Bloc par bloc	Single block
La machine attend une correction : changez le paramètre (F4), puis marche	The machine is waiting for a correction: change the parameter (F4), then start
Arrêt d’urgence : RESET pour repartir du début	Emergency stop: RESET to restart from the beginning
Arrêt programmé : bouton vert pour repartir	Programmed stop: green button to continue
Contrôle {} %	Checking {}%
Aucun souci	No problem
Aucun programme chargé	No program loaded
Aucun souci trouvé dans ce programme	No problem found in this program
Contrôle en cours	Checking
{} soucis	{} problems
{} souci	{} problem
Amener la machine juste avant	Take the machine to just before
Ligne {}	Line {}
Seuls les 300 premiers soucis sont montrés	Only the first 300 problems are shown
Courses X, Y et Z contrôlées	X, Y and Z travels checked
Courses non contrôlées sur tous les axes : renseignez-les avec F5	Travels not checked on every axis: fill them in with F5
Non contrôlés : étau, brides, table et correcteurs de la machine. Le premier passage à vide reste indispensable	Not checked: vice, clamps, table and machine offsets. A first dry run is still essential
Tapez la valeur, puis Entrée : la suite du programme en tient compte	Type the value, then Enter: the rest of the program uses it
Les paramètres se changent pendant un arrêt M00 ou M01 du programme	Parameters are changed during an M00 or M01 stop of the program
Aucun paramètre connu avant le premier arrêt du programme	No parameter known before the first program stop
Le programme n’a pas commencé	The program has not started
Limites des axes, en cotes machine (mm). Elles restent sur ce poste	Axis limits, in machine coordinates (mm). They stay on this computer
{} mini	{} min
{} maxi	{} max
Position machine de l’origine pièce (G54), si vous la connaissez : contrôle exact en X et Y. Sans elle, et toujours en Z, seule la longueur totale du trajet est comparée à la course	Machine position of the part origin (G54), if you know it: exact check in X and Y. Without it, and always in Z, only the total length of the travel is compared
Origine X	X origin
Origine Y	Y origin
Pupitre	Control panel
Le premier déplacement est en avance : point de départ inconnu	The first move is a feed move: unknown start point
Arc dans le plan G{} : non simulé, tracé en ligne droite	Arc in plane G{}: not simulated, drawn as a straight line
Arc sans point de départ connu	Arc without a known start point
Arc impossible : le rayon R est trop petit pour rejoindre le point d’arrivée (ou départ et arrivée confondus)	Impossible arc: radius R is too small to reach the end point (or start and end are the same)
Arc sans centre I J ni rayon R	Arc without an I J centre or R radius
Hélice à plusieurs tours (pas K) : un seul tour est simulé	Multi-turn helix (pitch K): only one turn is simulated
Arc de rayon nul	Zero-radius arc
Arc faux : {} mm de rayon au départ, {} mm à l’arrivée	Wrong arc: {} mm radius at the start, {} mm at the end
Cycle G{} sans profondeur I	Cycle G{} without an I depth
Programme arrêté : la boucle ne finit pas	Program stopped: the loop never ends
Bloc optionnel « / » : exécuté ici ; sur la machine, il dépend de la touche de saut de bloc	Optional block “/”: executed here; on the machine it depends on the block skip key
Instruction #{} : pas simulée	Instruction #{}: not simulated
Condition pas comprise : {}	Condition not understood: {}
WHILE sans $ENDWHILE	WHILE without $ENDWHILE
La machine attend une correction ici : les valeurs actuelles ne la laissent pas continuer	The machine is waiting for a correction here: the current values do not let it continue
IF sans $ENDIF	IF without $ENDIF
ELSE sans $ENDIF	ELSE without $ENDIF
Calcul pas compris : {}	Calculation not understood: {}
Texte pas compris : {}	Text not understood: {}
Valeur pas comprise : {}	Value not understood: {}
Plusieurs origines ({}) : toutes montrées sur la même pièce	Several origins ({}): all shown on the same part
Programme en pouces (G70)	Program in inches (G70)
G82 : perçage à pas variable sur la 8065, simulé en une seule passe	G82: variable-peck drilling on the 8065, simulated in a single pass
souci {}	problem {}
arc tangent	tangent arc
arc par trois points	three-point arc
miroir en X	X mirror
miroir en Y	Y mirror
miroir en Z	Z mirror
origine polaire	polar origin
arrondi d’angle	corner rounding
entrée tangente	tangential entry
sortie tangente	tangential exit
chanfrein d’angle	corner chamfer
rotation du repère	coordinate rotation
recherche des origines	reference search
présélection d’origine	origin preset
avance en temps	time-based feed
activation du correcteur	offset activation
cycle d’alésage	boring cycle
cycle de poche rectangulaire	rectangular pocket cycle
cycle de poche circulaire	circular pocket cycle
perçage multiple	multiple drilling
cycle de fraisage de trou	hole milling cycle
cycle de filetage	threading cycle
centre d’arc absolu	absolute arc centre
Avance par tour (G95) sans vitesse de broche	Feed per revolution (G95) without spindle speed
Déplacement en avance sans F : la machine s’arrête en alarme	Feed move without F: the machine stops with an alarm
Coupe sans outil appelé (T… M06)	Cutting without a called tool (T… M06)
Coupe broche arrêtée : il manque M03 (ou M04)	Cutting with the spindle stopped: M03 (or M04) is missing
Coupe avec une vitesse de broche nulle (S)	Cutting with zero spindle speed (S)
Correcteur de rayon G{} : trajet montré comme programmé, sans la correction de la table d’outils	Radius compensation G{}: path shown as programmed, without the tool table correction
Déplacement en X Y avant toute cote Z : la hauteur de départ n’est pas connue	X Y move before any Z value: the start height is unknown
Instruction $ {} : pas simulée, la suite peut différer de la machine	Instruction $ {}: not simulated, what follows may differ from the machine
Joue le vrai programme ligne par ligne, comme sur la machine, et signale les soucis avant de lancer	Plays the real program line by line, as on the machine, and reports problems before you start
F1 : programme du posage, F2 : un fichier	F1: the setup’s program, F2: a file
Bouton vert : départ	Green button: start
Joué à l’écran	Played on screen
`;
