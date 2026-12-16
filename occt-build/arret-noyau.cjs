// Arrêt des intersections qui s'emballent (V1.8.12, Fred, 15/12 : « cherche le vrai point fragile »).
//
// Trois calculs internes d'OCCT ne consultaient jamais le chronomètre de CCDefeaturing : une suppression de face
// limitée à 20 s en durait 57 à 425 (bouts d'un congé, occCongeBoutsNets, pièce de test_symetrie_conges) :
//  - face-face   : IntWalk_IWalking suit une ligne pas à pas « tant qu'elle n'est pas arrivée », SANS limite ; si elle
//                  ne repasse pas par son départ, elle empile des points jusqu'aux 4 Go du noyau, qui s'effondre
//                  (« null function or function signature mismatch » : vu avec OCCT 8.0.2) ;
//  - arête-face  : IntTools_BeanFaceIntersector::ComputeLocalized ;
//  - arête-arête : IntTools_EdgeEdge::FindSolutions (courbe très chargée redécoupée sans cesse).
// CC_Controle y lève une erreur quand le temps accordé est passé (CC_FinCalcul, posé par CCDefeaturing dans
// conceptcad_extras.cpp) ou quand une ligne dépasse CC_PointsLimite points. OCCT la rattrape (BOPAlgo_FaceFace,
// BOPAlgo_EdgeFace, BOPAlgo_EdgeEdge) : intersection refusée, comme toute autre erreur. La limite de 100 000 points vaut
// aussi sans chronomètre (fusion, découpe, plan) ; la ligne la plus longue de toute la suite de tests en a 16 177.
// Utilisé par occt-build/build.cjs. Chaque retouche est vérifiée : une source d'OCCT différente arrête la fabrication
// au lieu d'un noyau faux.
'use strict';

function retouche(t, a, b, nom, fois = 1) {
  const n = t.split(a).length - 1;
  if (n !== fois) throw new Error('arrêt du noyau : retouche « ' + nom + ' » trouvée ' + n + ' fois');
  return t.split(a).join(b);
}
const net = t => t.replace(/\r\n/g, '\n');
const DECL = 'void CC_Controle(int thePoints); // ConceptCAD (occt-build/arret-noyau.cjs)\n';
const DEF = `
// ConceptCAD (occt-build/arret-noyau.cjs)
#include <atomic>
#include <chrono>
#include <Standard_Failure.hxx>
std::atomic<double> CC_FinCalcul{0};  // heure limite (s, steady_clock) ; 0 = aucune
std::atomic<int> CC_PointsLimite{100000}; // points d'une ligne d'intersection ; 0 = aucune limite
std::atomic<int> CC_PointsVus{0};     // ligne la plus longue vue
std::atomic<int> CC_Refus{0};         // lignes refusées (trop de points)
void CC_Controle(int thePoints) {
  if (thePoints > CC_PointsVus) CC_PointsVus = thePoints;
  if (CC_PointsLimite > 0 && thePoints > CC_PointsLimite) { ++CC_Refus; throw Standard_Failure("ligne d'intersection sans fin"); }
  if (CC_FinCalcul > 0 && std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count() > CC_FinCalcul)
    throw Standard_Failure("temps ecoule");
}
`;

// Sources retouchées (sous src/ModelingAlgorithms/). lib : archive où remettre l'objet ; sans lib : fichier inclus par les autres
const SOURCES = {
  'TKGeomAlgo/IntWalk/IntWalk_IWalking.gxx': { t: s => DECL + retouche(net(s),
    '      while (!Arrive)\n      {',
    '      while (!Arrive)\n      {\n        CC_Controle(CurrentLine->NbPoints());', 'suivi d\'une ligne', 2) },
  'TKGeomAlgo/IntPatch/IntPatch_TheIWalking_0.cxx': { lib: 'libTKGeomAlgo.a', t: s => retouche(net(s),
    '#include <IntPatch_TheIWalking.hxx>\n', '#include <IntPatch_TheIWalking.hxx>\n' + DEF, 'définitions') },
  'TKHLR/Contap/Contap_TheIWalking_0.cxx': { lib: 'libTKHLR.a', t: net },
  'TKBO/IntTools/IntTools_BeanFaceIntersector.cxx': { lib: 'libTKBO.a', t: s => DECL + retouche(net(s),
    '    for (; anItC.More() && anItS.More(); anItC.Next(), anItS.Next())\n    {\n',
    '    for (; anItC.More() && anItS.More(); anItC.Next(), anItS.Next())\n    {\n      CC_Controle(0);\n', 'arête-face') },
  'TKBO/IntTools/IntTools_EdgeEdge.cxx': { lib: 'libTKBO.a', t: s => DECL + retouche(net(s),
    '  bool    bOut, bStop, bThin;\n  double  aT11, aT12, aT21, aT22;\n',
    '  CC_Controle(0);\n  bool    bOut, bStop, bThin;\n  double  aT11, aT12, aT21, aT22;\n', 'arête-arête') },
};
module.exports = { SOURCES };
