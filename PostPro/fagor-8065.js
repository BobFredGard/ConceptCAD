/* ───────────────────────────────────────────────────────────────────────────
   Machine : Fagor 8065 (3 axes)
   Post-processeur ConceptCAD : UN FICHIER PAR MACHINE dans PostPro/.
   Nouvelle machine : copier ce fichier, changer id / label / réglages, puis
   lancer `npm run build` (le fichier est intégré au livrable ConceptCAD.html).

   Repères dans les modèles de lignes : {T} n° d'outil, {S} vitesse de broche,
   {ZRETR} plan de retrait (repère pièce), {NAME} nom du programme.
   ─────────────────────────────────────────────────────────────────────────── */
faoMachine({
  id: 'fagor8065',               // identifiant enregistré dans les projets : ne pas le changer
  label: 'Fagor 8065',           // nom affiché dans la liste des machines
  kind: 'fagor',                 // dialecte : 'siemens' (840D) ou 'fagor' (8065)
  ext: 'nc',                     // extension du programme exporté
  axes: 3,                       // 3 : aucun axe rotatif commandé (3+2 ignoré, avertissement)
  numbers: { start: 10, step: 5 },  // lignes N10, N15, N20…
  coolant: { flood: 'M08', through: 'M08', off: 'M09' },  // arrosage, centre outil, arrêt
  toolChange: ['T{T} D1 M06'],   // changement d'outil (une ligne par élément)
  spindle: 'S{S} M03',           // mise en rotation
  spindleStop: 'M05',            // arrêt de broche (contrôle de cote : avant l'arrêt du programme)
  ctrlVar0: 150,                 // contrôle de cote : premier paramètre P de correction (P150, P151… ; paramètres globaux P100 à P299)
  end: ['G0 Z{ZRETR}', '#MSG[""]', 'M30'],  // fin : après l'arrêt d'arrosage (efface le message opération)
  hsc: 'auto',                   // HSC G501 / G500 : 'auto' (Automatique) ou 'off' (Arrêt) ; le posage peut le changer
  hscAccel: 60                   // accélération de lissage A du G501 (%, 30 à 200)
});
