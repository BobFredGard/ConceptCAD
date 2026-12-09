// V1.7.31 — Jonction d'un congé qui finit sur un petit congé existant (Fred, 09/12, Carter Droit, R4,25 sur
// « Arête 488 » : « je n'ai toujours pas de jonction auto » ; « Ça servira partout »).
//
// OCCT refusait dès que le congé dépassait le rayon de l'obstacle au bout (tore R2,5 + plan) :
//  1. il prolongeait la bande par une « bille qui roule sur une arête » de l'obstacle, puis le remplissage
//     du coin (PerformMoreThreeCorner) cherchait une courbe de l'arête sur une face qui ne la borde pas
//     (« Failed to get p-curve of edge ») ;
//  2. sans ce prolongement, le bout du congé tombe sur une arête qui ne touche pas le sommet : même refus.
// Retouches (actives seulement quand ChFi3d_CCJonction est vrai : l'appli ne l'allume qu'au second essai,
// après un refus — ce qui marchait reste calculé exactement comme avant) :
//  C1    : bout prolongé « sur une arête » retiré, et le coin passe par le remplissage (plaque) ;
//  CnCrn : quand le bout du congé est sur une arête qui prolonge (au-delà d'un sommet Vcom) une arête vive du
//          coin mais ne borde plus la face voisine, on garde l'arête de Vcom entre la face voisine et la face
//          nouvelle de l'obstacle ; la courbe de raccord vers le congé est tracée sur cette face jusqu'au point
//          du bout, sans tangence imposée (G0 : l'arête d'origine y était vive, la tangence à la fois au
//          congé et à la face y est impossible et plissait la plaque).
// Utilisé par occt-build/build.cjs (WebAssembly) et par le banc natif (D:/Temp/chfi). Chaque retouche est
// vérifiée : une source d'OCCT différente arrête la fabrication au lieu d'un noyau faux.
'use strict';

function retouche(t, a, b, nom) {
  const n = t.split(a).length - 1;
  if (n !== 1) throw new Error('jonction des congés : retouche « ' + nom + ' » trouvée ' + n + ' fois');
  return t.replace(a, () => b);
}

function c1(t) {
  t = t.replace(/\r\n/g, '\n');
  t = retouche(t, '#include <Geom_BoundedSurface.hxx>\n',
    '#include <Geom_BoundedSurface.hxx>\n\n' +
    '// ConceptCAD (occt-build/conges-jonction.cjs) : jonction d\'un congé qui finit sur un petit congé existant\n' +
    'bool ChFi3d_CCJonction = false;\n' +
    '// nombre de bouts « prolongés sur une arête » rencontrés drapeau éteint : l\'appli ne refait un congé\n' +
    '// refusé avec la jonction que si ce nombre a bougé (sinon le second essai serait le même que le premier)\n' +
    'int ChFi3d_CCCandidats = 0;\n', 'drapeau');
  t = retouche(t,
    '  // there is only one face at end if FindFace is true and if the face\n',
    '  // ConceptCAD : bout prolongé « sur une arête » (bille qui roule sur l\'arête d\'un obstacle) retiré ;\n' +
    '  // le coin est alors rempli par une plaque (PerformMoreThreeCorner)\n' +
    '  bool ccRetire = false;\n' +
    '  if (!ChFi3d_CCJonction && SeqFil.Length() > 1\n' +
    '      && (SeqFil(num)->IndexOfS1() <= 0 || SeqFil(num)->IndexOfS2() <= 0))\n' +
    '  {\n' +
    '    ChFi3d_CCCandidats++;\n' +
    '  }\n' +
    '  if (ChFi3d_CCJonction && SeqFil.Length() > 1\n' +
    '      && (SeqFil(num)->IndexOfS1() <= 0 || SeqFil(num)->IndexOfS2() <= 0))\n' +
    '  {\n' +
    '    SeqFil.Remove(num);\n' +
    '    num      = ChFi3d_IndexOfSurfData(Vtx, stripe, sens);\n' +
    '    num1     = isfirst ? num + 1 : num - 1;\n' +
    '    reg1     = false;\n' +
    '    reg2     = false;\n' +
    '    ccRetire = true;\n' +
    '  }\n' +
    '  // there is only one face at end if FindFace is true and if the face\n', 'bout prolongé');
  t = retouche(t,
    '  if (!onecorner && (reg1 || reg2) && !couture && state != ChFiDS_OnSame)',
    '  if (!onecorner && (reg1 || reg2 || ccRetire) && !couture && state != ChFiDS_OnSame)', 'plaque');
  return t;
}

function cncrn(t) {
  t = t.replace(/\r\n/g, '\n');
  t = retouche(t, '#include <ChFi3d.hxx>\n',
    '#include <ChFi3d.hxx>\n\n' +
    '// ConceptCAD (occt-build/conges-jonction.cjs)\n' +
    'extern bool ChFi3d_CCJonction;\n\n' +
    '// arête au sommet V bordée par les faces Fa et Fb\n' +
    'static TopoDS_Edge ChFi3d_CCAreteEntre(const ChFiDS_Map&    VE,\n' +
    '                                       const ChFiDS_Map&    EF,\n' +
    '                                       const TopoDS_Vertex& V,\n' +
    '                                       const TopoDS_Shape&  Fa,\n' +
    '                                       const TopoDS_Shape&  Fb)\n' +
    '{\n' +
    '  if (!VE.Contains(V) || Fa.IsNull() || Fb.IsNull())\n' +
    '    return TopoDS_Edge();\n' +
    '  for (NCollection_List<TopoDS_Shape>::Iterator it(VE.FindFromKey(V)); it.More(); it.Next())\n' +
    '  {\n' +
    '    if (!EF.Contains(it.Value()))\n' +
    '      continue;\n' +
    '    bool a = false, b = false;\n' +
    '    for (NCollection_List<TopoDS_Shape>::Iterator jt(EF.FindFromKey(it.Value())); jt.More(); jt.Next())\n' +
    '    {\n' +
    '      if (jt.Value().IsSame(Fa)) a = true;\n' +
    '      if (jt.Value().IsSame(Fb)) b = true;\n' +
    '    }\n' +
    '    if (a && b)\n' +
    '      return TopoDS::Edge(it.Value());\n' +
    '  }\n' +
    '  return TopoDS_Edge();\n' +
    '}\n\n' +
    '// vrai si F n\'est aucune des faces de la liste EF\n' +
    'static bool ChFi3d_CCHorsFaces(const NCollection_List<TopoDS_Shape>& EF, const TopoDS_Shape& F)\n' +
    '{\n' +
    '  if (F.IsNull())\n' +
    '    return false;\n' +
    '  for (NCollection_List<TopoDS_Shape>::Iterator it(EF); it.More(); it.Next())\n' +
    '    if (it.Value().IsSame(F))\n' +
    '      return false;\n' +
    '  return true;\n' +
    '}\n', 'outils');
  t = retouche(t, '  NCollection_Array1<bool>                       isG1(0, size);\n',
    '  NCollection_Array1<bool>                       isG1(0, size);\n' +
    '  // ConceptCAD : arête vive raccordée au sommet Vcom (au-delà duquel est le bout du congé)\n' +
    '  NCollection_Array1<bool>                       viaSommet(0, size);\n' +
    '  NCollection_Array1<TopoDS_Shape>               viaArc(0, size);\n' +
    '  NCollection_Array1<double>                     viaPar(0, size);\n' +
    '  viaSommet.Init(false);\n', 'tableaux');
  // côté cp1 (congé en icplus)
  t = retouche(t,
    '            if (!cp1.Arc().IsSame(Arc) && std::abs(angedg - M_PI) < 0.01)\n' +
    '            {\n' +
    '              Evive.SetValue(ic, cp1.Arc());',
    '            TopoDS_Edge ccE1;\n' +
    '            TopoDS_Face ccF1;\n' +
    '            if (ChFi3d_CCJonction && trouve && !cp1.Arc().IsSame(Arc) && std::abs(angedg - M_PI) < 0.01\n' +
    '                && ChFi3d_CCHorsFaces(myEFMap(cp1.Arc()), Fvive.Value(ic, icmoins))\n' +
    '                && !ChFi3d_CCHorsFaces(myEFMap(cp1.Arc()), Fvive.Value(ic, icplus)))\n' +
    '            {\n' +
    '              ChFi3d_edge_common_faces(myEFMap(cp1.Arc()), F1, F2);\n' +
    '              ccF1 = Fvive.Value(ic, icplus).IsSame(F1) ? F2 : F1;\n' +
    '              ccE1 = ChFi3d_CCAreteEntre(myVEMap, myEFMap, Vcom, Fvive.Value(ic, icmoins), ccF1);\n' +
    '            }\n' +
    '            if (!ccE1.IsNull())\n' +
    '            {\n' +
    '              viaSommet.SetValue(ic, true);\n' +
    '              samedge.SetValue(ic, true);\n' +
    '              viaArc.SetValue(ic, cp1.Arc());\n' +
    '              viaPar.SetValue(ic, cp1.ParameterOnArc());\n' +
    '              Evive.SetValue(ic, ccE1);\n' +
    '              Fvive.SetValue(ic, icplus, ccF1);\n' +
    '              Fvive.SetValue(icplus, ic, ccF1);\n' +
    '              numfa.SetValue(ic, icplus, DStr.AddShape(ccF1));\n' +
    '              numfa.SetValue(icplus, ic, numfa.Value(ic, icplus));\n' +
    '              p.SetValue(ic, icplus, BRep_Tool::Parameter(Vcom, ccE1));\n' +
    '              p.SetValue(ic, icmoins, BRep_Tool::Parameter(Vcom, ccE1));\n' +
    '              i.SetValue(ic, icplus, 1);\n' +
    '            }\n' +
    '            else if (!cp1.Arc().IsSame(Arc) && std::abs(angedg - M_PI) < 0.01)\n' +
    '            {\n' +
    '              Evive.SetValue(ic, cp1.Arc());', 'raccord cp1');
  // côté cp2 (congé en icmoins)
  t = retouche(t,
    '            if (!cp2.Arc().IsSame(Arc) && std::abs(angedg - M_PI) < 0.01)\n' +
    '            {\n' +
    '              Evive.SetValue(ic, cp2.Arc());',
    '            TopoDS_Edge ccE2;\n' +
    '            TopoDS_Face ccF2;\n' +
    '            if (ChFi3d_CCJonction && !viaSommet.Value(ic) && trouve && !cp2.Arc().IsSame(Arc)\n' +
    '                && std::abs(angedg - M_PI) < 0.01\n' +
    '                && ChFi3d_CCHorsFaces(myEFMap(cp2.Arc()), Fvive.Value(ic, icplus))\n' +
    '                && !ChFi3d_CCHorsFaces(myEFMap(cp2.Arc()), Fvive.Value(ic, icmoins)))\n' +
    '            {\n' +
    '              ChFi3d_edge_common_faces(myEFMap(cp2.Arc()), F1, F2);\n' +
    '              ccF2 = Fvive.Value(ic, icmoins).IsSame(F1) ? F2 : F1;\n' +
    '              ccE2 = ChFi3d_CCAreteEntre(myVEMap, myEFMap, Vcom, Fvive.Value(ic, icplus), ccF2);\n' +
    '            }\n' +
    '            if (!ccE2.IsNull())\n' +
    '            {\n' +
    '              viaSommet.SetValue(ic, true);\n' +
    '              samedge.SetValue(ic, true);\n' +
    '              viaArc.SetValue(ic, cp2.Arc());\n' +
    '              viaPar.SetValue(ic, cp2.ParameterOnArc());\n' +
    '              Evive.SetValue(ic, ccE2);\n' +
    '              Fvive.SetValue(ic, icmoins, ccF2);\n' +
    '              Fvive.SetValue(icmoins, ic, ccF2);\n' +
    '              numfa.SetValue(ic, icmoins, DStr.AddShape(ccF2));\n' +
    '              numfa.SetValue(icmoins, ic, numfa.Value(ic, icmoins));\n' +
    '              p.SetValue(ic, icmoins, BRep_Tool::Parameter(Vcom, ccE2));\n' +
    '              p.SetValue(ic, icplus, BRep_Tool::Parameter(Vcom, ccE2));\n' +
    '              i.SetValue(ic, icmoins, 1);\n' +
    '            }\n' +
    '            else if (!viaSommet.Value(ic) && !cp2.Arc().IsSame(Arc) && std::abs(angedg - M_PI) < 0.01)\n' +
    '            {\n' +
    '              Evive.SetValue(ic, cp2.Arc());', 'raccord cp2');
  // décalage des paramètres des arêtes vives : pas pour un raccord au sommet Vcom
  t = retouche(t,
    '        if (sharp.Value(ic))\n' +
    '        {\n' +
    '          BRepAdaptor_Curve C(TopoDS::Edge(Evive.Value(ic)));\n' +
    '          // to pass from 3D distance to a parametric distance',
    '        if (sharp.Value(ic) && viaSommet.Value(ic))\n' +
    '        {\n' +
    '          // ConceptCAD : raccord à Vcom, gardé tel quel\n' +
    '        }\n' +
    '        else if (sharp.Value(ic))\n' +
    '        {\n' +
    '          BRepAdaptor_Curve C(TopoDS::Edge(Evive.Value(ic)));\n' +
    '          // to pass from 3D distance to a parametric distance', 'décalage');
  // retour aux points communs : pas pour un raccord au sommet Vcom
  t = retouche(t,
    '      if (sharp.Value(ic))\n' +
    '      {\n' +
    '        Indices(nedge, ic, icplus, icmoins);\n' +
    '        BRepAdaptor_Curve C(TopoDS::Edge(Evive.Value(ic)));\n' +
    '        PE                    = C.Value(p.Value(ic, icplus));',
    '      if (sharp.Value(ic) && !viaSommet.Value(ic))\n' +
    '      {\n' +
    '        Indices(nedge, ic, icplus, icmoins);\n' +
    '        BRepAdaptor_Curve C(TopoDS::Edge(Evive.Value(ic)));\n' +
    '        PE                    = C.Value(p.Value(ic, icplus));', 'points communs');
  // courbes de raccord : côté congé, le point du bout sur son arête, dans la face nouvelle
  t = retouche(t,
    '        p2d1 = curv2d1->Value(p.Value(ic, icplus));\n',
    '        p2d1 = curv2d1->Value(p.Value(ic, icplus));\n' +
    '        if (!sharp.Value(ic) && viaSommet.Value(icplus))\n' +
    '        {\n' +
    '          curv2d1 = BRep_Tool::CurveOnSurface(TopoDS::Edge(viaArc.Value(icplus)),\n' +
    '                                              TopoDS::Face(Fvive.Value(ic, icplus)),\n' +
    '                                              u1bid,\n' +
    '                                              u2bid);\n' +
    '          if (curv2d1.IsNull())\n' +
    '          {\n' +
    '            throw Standard_ConstructionError("Failed to get p-curve of edge [ConceptCAD 1]");\n' +
    '          }\n' +
    '          p2d1 = curv2d1->Value(viaPar.Value(icplus));\n' +
    '        }\n', 'raccord côté 1');
  t = retouche(t,
    '        p2d2 = curv2d2->Value(p.Value(icplus, ic));\n',
    '        p2d2 = curv2d2->Value(p.Value(icplus, ic));\n' +
    '        if (!sharp.Value(icplus) && viaSommet.Value(ic))\n' +
    '        {\n' +
    '          curv2d2 = BRep_Tool::CurveOnSurface(TopoDS::Edge(viaArc.Value(ic)),\n' +
    '                                              TopoDS::Face(Fvive.Value(ic, icplus)),\n' +
    '                                              u1bid,\n' +
    '                                              u2bid);\n' +
    '          if (curv2d2.IsNull())\n' +
    '          {\n' +
    '            throw Standard_ConstructionError("Failed to get p-curve of edge [ConceptCAD 2]");\n' +
    '          }\n' +
    '          p2d2 = curv2d2->Value(viaPar.Value(ic));\n' +
    '        }\n', 'raccord côté 2');
  // V1.7.32 : courbe de raccord d'un bout au sommet Vcom, projetée sur les faces (Hermite) : ses tangences venaient
  // du sens de l'arête d'origine du coin. Dans le coin symétrique (Carter Droit, rainure jumelle) elle partait
  // hors de la face, sa projection était vide et la plaque perdait ce bord (3 bords au lieu de 4 : plissée,
  // retournée). Pour un raccord au sommet, une tangence opposée au trajet est retournée vers l'autre bout.
  t = retouche(t,
    'static void CurveHermite(const TopOpeBRepDS_DataStructure&                DStr,\n',
    '// ConceptCAD : vrai pendant le calcul de la courbe d\'un raccord au sommet Vcom\n' +
    'static bool ChFi3d_CCHermiteVers = false;\n\n' +
    'static void CurveHermite(const TopOpeBRepDS_DataStructure&                DStr,\n', 'hermite drapeau');
  t = retouche(t,
    '  NCollection_Array1<gp_Pnt> ExtrapPoles(1, size);\n',
    '  if (ChFi3d_CCHermiteVers)\n' +
    '  {\n' +
    '    const gp_XYZ corde = p02.XYZ() - p01.XYZ();\n' +
    '    // seulement une tangence franchement opposée au trajet (perpendiculaire : laissée telle quelle)\n' +
    '    const double lc = corde.Modulus();\n' +
    '    if (lc > 0. && Cont(2).Dot(corde) < -1.e-3 * lc * Cont(2).Modulus())\n' +
    '      Cont(2).Reverse();\n' +
    '    if (lc > 0. && Cont(4).Dot(corde) < -1.e-3 * lc * Cont(4).Modulus())\n' +
    '      Cont(4).Reverse();\n' +
    '  }\n' +
    '  NCollection_Array1<gp_Pnt> ExtrapPoles(1, size);\n', 'hermite sens');
  // V1.7.32 : point où la courbe croise l'arête commune des deux faces : le noyau prend le premier point de
  // rencontre, qui est son départ quand ce départ (Vcom) est un bout de cette arête (coin symétrique) : la
  // face était coupée au sommet. Pour un raccord au sommet : l'arrivée de la courbe projetée, ramenée sur l'arête.
  t = retouche(t,
    '  for (nb = 1; nb <= nbface - 1; nb++)\n' +
    '  {\n' +
    '    BRepAdaptor_Curve C(TopoDS::Edge(Ecom.Value(nb)));\n' +
    '    C.D0(param.Value(nb), p02);\n',
    '  for (nb = 1; nb <= nbface - 1; nb++)\n' +
    '  {\n' +
    '    BRepAdaptor_Curve C(TopoDS::Edge(Ecom.Value(nb)));\n' +
    '    C.D0(param.Value(nb), p02);\n' +
    '    if (ChFi3d_CCHermiteVers && !cproj.Value(nb).IsNull())\n' +
    '    {\n' +
    '      gp_Pnt ccFin;\n' +
    '      cproj.Value(nb)->D0(cproj.Value(nb)->LastParameter(), ccFin);\n' +
    '      Extrema_ExtPC ccExt(ccFin, C);\n' +
    '      if (ccExt.IsDone() && ccExt.NbExt() != 0)\n' +
    '      {\n' +
    '        int ccK = 1;\n' +
    '        for (int k = 2; k <= ccExt.NbExt(); k++)\n' +
    '          if (ccExt.SquareDistance(k) < ccExt.SquareDistance(ccK))\n' +
    '            ccK = k;\n' +
    '        param.ChangeValue(nb) = ccExt.Point(ccK).Parameter();\n' +
    '        continue;\n' +
    '      }\n' +
    '    }\n', 'croisement');
  t = retouche(t,
    '            parcom.Append(para);\n          }\n          CurveHermite(DStr,\n',
    '            parcom.Append(para);\n          }\n' +
    '          ChFi3d_CCHermiteVers = viaSommet.Value(ic) || viaSommet.Value(icplus);\n' +
    '          CurveHermite(DStr,\n', 'hermite appel');
  t = retouche(t,
    '                       parcom,\n                       error);\n          Ecom.Append(Ecom.Value(nbface - 1));\n',
    '                       parcom,\n                       error);\n' +
    '          ChFi3d_CCHermiteVers = false;\n' +
    '          Ecom.Append(Ecom.Value(nbface - 1));\n', 'hermite fin');
  // V1.7.33 : plaque d'un coin avec raccord au sommet Vcom calculée plus finement (3 itérations, 30 points par
  // bord) : un seul passage la laissait plissée contre les faces voisines (Carter Droit R4,25 : 20° contre le
  // rebord arrondi, 6,6° contre le fond → 1,7° et 2,5°). Les autres coins gardent le calcul d'origine.
  t = retouche(t,
    '  int                         degree = 3, nbcurvpnt = 10, nbiter = 1;\n',
    '  int                         degree = 3, nbcurvpnt = 10, nbiter = 1;\n' +
    '  for (int k = 0; k <= size; k++)\n' +
    '    if (viaSommet.Value(k))\n' +
    '    {\n' +
    '      nbcurvpnt = 30;\n' +
    '      nbiter    = 3;\n' +
    '      break;\n' +
    '    }\n', 'plaque fine');
  // courbe projetée sur plusieurs faces : sans tangence le long d'un raccord au sommet Vcom
  t = retouche(t,
    '          Order.SetValue(n3d, 1);\n' +
    '          occ::handle<GeomPlate_CurveConstraint> Cont =\n' +
    '            new GeomPlate_CurveConstraint(HCons, Order.Value(n3d), 10, tolapp3d, angular, 0.1);\n' +
    '          PSurf.Add(Cont);\n' +
    '          TopOpeBRepDS_Curve tcurv3d(cproj, error);',
    '          Order.SetValue(n3d, (viaSommet.Value(ic) || viaSommet.Value(icplus)) ? 0 : 1);\n' +
    '          occ::handle<GeomPlate_CurveConstraint> Cont =\n' +
    '            new GeomPlate_CurveConstraint(HCons, Order.Value(n3d), 10, tolapp3d, angular, 0.1);\n' +
    '          PSurf.Add(Cont);\n' +
    '          TopOpeBRepDS_Curve tcurv3d(cproj, error);', 'ordre projeté');
  return t;
}

module.exports = { c1, cncrn, FICHIERS: { c1: 'ChFi3d_Builder_C1.cxx', cncrn: 'ChFi3d_Builder_CnCrn.cxx' } };

// node occt-build/conges-jonction.cjs <dossier source ChFi3d> <dossier de sortie>
if (require.main === module) {
  const fs = require('fs'), path = require('path');
  const [src, out] = process.argv.slice(2);
  for (const k of ['c1', 'cncrn']) {
    const f = module.exports.FICHIERS[k];
    fs.writeFileSync(path.join(out, f), module.exports[k](fs.readFileSync(path.join(src, f), 'utf8')));
  }
  console.log('jonction des congés : 2 fichiers retouchés');
}
