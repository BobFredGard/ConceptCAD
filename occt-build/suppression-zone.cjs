'use strict';
/* V1.7.43 (Fred, 10/12 : « 2/3 secondes MAX », « travailler localement, dans la zone de modif ») : suppression de faces.
   Pour refermer le solide, le noyau croisait les voisines prolongées avec TOUTES les faces dont la boîte touche la leur.
   Carter Droit : un grand cylindre contre deux filetages (B-splines) situés à 50 mm, 0,57 s perdues à chaque fois.
   Une face de la pièce ne peut être touchée que par la partie NEUVE d'une voisine (près des faces retirées) : le reste
   de la voisine existait déjà, sans la couper. Les faces sans sommet commun avec la zone et dont la boîte est hors de
   la partie neuve ne sont donc plus croisées. Elles restent dans la construction du solide : même résultat. */
const ENTETES=['atomic','BOPAlgo_PaveFiller.hxx','BOPAlgo_MakerVolume.hxx','BOPAlgo_BuilderSolid.hxx','TopoDS_Iterator.hxx','TopoDS_Solid.hxx','TopoDS_Shell.hxx','BRep_Builder.hxx','BOPDS_DS.hxx','BOPDS_Iterator.hxx','BOPDS_Pair.hxx','BRepAdaptor_Curve.hxx','BRepBndLib.hxx','Bnd_Box.hxx',
  'NCollection_IndexedMap.hxx','NCollection_IndexedDataMap.hxx','NCollection_List.hxx','TopExp.hxx','TopExp_Explorer.hxx','TopTools_ShapeMapHasher.hxx','TopoDS.hxx','TopoDS_Edge.hxx','BRep_Tool.hxx','GeomAPI_ProjectPointOnCurve.hxx','chrono','vector'];
const CODE=ENTETES.map(f=>'#include <'+f+'>').join('\n')+`
static bool gCCZone = true; // CCDefeaturing.SetZone
static std::atomic<int> gCCZoneLoin{0}; // faces laissées de côté au dernier appel (bancs)
typedef NCollection_IndexedMap<TopoDS_Shape, TopTools_ShapeMapHasher> CCMap;
class CCIterator : public BOPDS_Iterator {
public:
  CCIterator(const occ::handle<NCollection_BaseAllocator>& a, const CCMap* loin, const CCMap* bord) : BOPDS_Iterator(a), myLoin(loin), myBord(bord) {}
protected:
  void Intersect(const occ::handle<IntTools_Context>& c, const bool obb, const double fz) override {
    BOPDS_Iterator::Intersect(c, obb, fz);
    for (int i = 0; i < myLists.Length(); ++i) {
      std::vector<BOPDS_Pair> garde;
      for (int k = 0; k < myLists(i).Length(); ++k) {
        int n1 = 0, n2 = 0;
        myLists(i).Value(k).Indices(n1, n2);
        if (myLoin->Contains(myDS->ShapeInfo(n1).Shape()) || myLoin->Contains(myDS->ShapeInfo(n2).Shape())) continue;
        const TopoDS_Shape &s1 = myDS->ShapeInfo(n1).Shape(), &s2 = myDS->ShapeInfo(n2).Shape();
        // face mitoyenne loin de la zone : ses arêtes se recollent à celles de la voisine, la face n'est pas croisée
        if ((s1.ShapeType() == TopAbs_FACE || s2.ShapeType() == TopAbs_FACE) && (myBord->Contains(s1) || myBord->Contains(s2))) continue;
        garde.push_back(myLists(i).Value(k));
      }
      if ((int)garde.size() == myLists(i).Length()) continue;
      myLists(i).Clear();
      for (const BOPDS_Pair& p : garde) myLists(i).Append(p);
    }
  }
private:
  const CCMap* myLoin;
  const CCMap* myBord;
};
class CCPaveFiller : public BOPAlgo_PaveFiller {
public:
  CCMap Loin, Bord;
protected:
  void Init(const Message_ProgressRange& r) override {
    BOPAlgo_PaveFiller::Init(r);
    if (HasErrors() || Loin.IsEmpty()) return;
    delete myIterator;
    myIterator = new CCIterator(myAllocator, &Loin, &Bord);
    myIterator->SetRunParallel(myRunParallel);
    myIterator->SetDS(myDS);
    myIterator->Prepare(myContext, myUseOBB, myFuzzyValue);
  }
  // Faces mitoyennes : jamais croisées, mais leurs arêtes ont été recollées ; marquées « touchées », le noyau
  // les refait avec ces arêtes (sinon la pièce ne se referme pas)
  void PerformFF(const Message_ProgressRange& r) override {
    for (int i = 0; i < myDS->NbSourceShapes(); ++i)
      if (myDS->ShapeInfo(i).ShapeType() == TopAbs_FACE && Bord.Contains(myDS->ShapeInfo(i).Shape())) myDS->ChangeFaceInfo(i);
    BOPAlgo_PaveFiller::PerformFF(r);
  }
};
// Enveloppes fermées seules, sans chercher lesquelles sont pleines ou creuses
class CCEnveloppes : public BOPAlgo_BuilderSolid {
protected:
  void PerformAreas(const Message_ProgressRange&) override {}
  void PerformInternalShapes(const Message_ProgressRange&) override {}
};
// Volume refermé. Le noyau vérifiait plusieurs fois « dedans ou dehors » sur toutes les faces (0,8 s sur 2 000).
// Inutile quand il n'y a qu'une enveloppe, dans ses deux sens : le bon sens est celui des faces intactes.
class CCMakerVolume : public BOPAlgo_MakerVolume {
public:
  const CCMap* Loin = nullptr;
  bool Court = false;
protected:
  bool Enveloppe(NCollection_List<TopoDS_Shape>& lsr) {
    if (!Loin || Loin->IsEmpty() || !myAvoidInternalShapes) return false;
    CCEnveloppes env;
    env.SetShapes(myFaces);
    env.SetAvoidInternalShapes(true);
    env.Perform();
    if (env.HasErrors() || env.Loops().Extent() != 2) return false;
    const TopoDS_Shape s[2] = { env.Loops().First(), env.Loops().Last() };
    int n[2] = { 0, 0 }, bons[2] = { 0, 0 }, loins = 0;
    CCMap m[2];
    for (int i = 0; i < 2; ++i) {
      if (s[i].ShapeType() != TopAbs_SHELL || !BRep_Tool::IsClosed(s[i])) return false;
      for (TopoDS_Iterator it(s[i]); it.More(); it.Next()) {
        ++n[i];
        m[i].Add(it.Value());
        const int k = Loin->FindIndex(it.Value());
        if (k > 0 && (*Loin)(k).Orientation() == it.Value().Orientation()) ++bons[i];
      }
      if (m[i].Extent() != n[i]) return false;
    }
    for (int k = 1; k <= Loin->Extent(); ++k) if ((*Loin)(k).ShapeType() == TopAbs_FACE) ++loins;
    if (n[0] != n[1] || !loins) return false;
    for (int k = 1; k <= n[0]; ++k) if (!m[1].Contains(m[0](k))) return false;
    const int bon = bons[0] == loins ? 0 : bons[1] == loins ? 1 : -1;
    if (bon < 0 || bons[1 - bon] != 0) return false;
    TopoDS_Solid so;
    BRep_Builder bb;
    bb.MakeSolid(so);
    bb.Add(so, s[bon]);
    lsr.Append(so);
    return true;
  }
  // Copie de BOPAlgo_MakerVolume::PerformInternal1 (OCCT 8.0.1), l'enveloppe essayée avant les solides
  void PerformInternal1(const BOPAlgo_PaveFiller& f, const Message_ProgressRange& r) override {
    myPaveFiller = (BOPAlgo_PaveFiller*)&f;
    myDS = myPaveFiller->PDS();
    myContext = myPaveFiller->Context();
    CheckData(); if (HasErrors()) return;
    Prepare(); if (HasErrors()) return;
    Message_ProgressScope ps(r, "Building volumes", 100);
    if (myIntersect) {
      FillImagesVertices(ps.Next(5)); if (HasErrors()) return;
      FillImagesEdges(ps.Next(5)); if (HasErrors()) return;
      FillImagesContainers(TopAbs_WIRE, ps.Next(5)); if (HasErrors()) return;
      FillImagesFaces(ps.Next(30)); if (HasErrors()) return;
    }
    CollectFaces(); if (HasErrors()) return;
    NCollection_List<TopoDS_Shape> lsr;
    Court = Enveloppe(lsr);
    if (!Court) {
      NCollection_Map<TopoDS_Shape, TopTools_ShapeMapHasher> boite;
      MakeBox(boite);
      BuildSolids(lsr, ps.Next(40)); if (HasErrors()) return;
      RemoveBox(lsr, boite);
    }
    FillInternalShapes(lsr);
    BuildShape(lsr);
    PrepareHistory(ps.Next(10)); if (HasErrors()) return;
    PostTreat(ps.Next(5));
  }
};
// Arête d'origine d'une voisine : sert à reconnaître les bouts d'arête qui n'ont pas bougé
struct CCArete {
  occ::handle<Geom_Curve> c; double a = 0, b = 0; Bnd_Box boite; gp_Pnt p0, p1;
  bool Porte(const gp_Pnt& p) const {
    if (boite.IsOut(p)) return false;
    if (p.SquareDistance(p0) < 1e-6 || p.SquareDistance(p1) < 1e-6) return true;
    GeomAPI_ProjectPointOnCurve q(p, c, a, b);
    return q.NbPoints() > 0 && q.LowerDistance() < 1e-3;
  }
};
// Faces (et leurs arêtes et sommets propres) que les voisines prolongées ne peuvent pas toucher
static void ccLoin(const CCMap& gardees, const TopoDS_Shape& retirees,
                   const NCollection_IndexedDataMap<TopoDS_Shape, NCollection_List<TopoDS_Shape>, TopTools_ShapeMapHasher>& voisines, CCMap& loin, CCMap& bord) {
  gCCZoneLoin = 0;
  if (!gCCZone || gardees.Extent() < 100) return;
  CCMap sommets;
  TopExp::MapShapes(retirees, TopAbs_VERTEX, sommets);
  Bnd_Box zone;
  BRepBndLib::Add(retirees, zone);
  for (int i = 1; i <= voisines.Extent(); ++i) {
    TopExp::MapShapes(voisines.FindKey(i), TopAbs_VERTEX, sommets);
    std::vector<CCArete> avant;
    CCMap ea;
    TopExp::MapShapes(voisines.FindKey(i), TopAbs_EDGE, ea);
    for (int k = 1; k <= ea.Extent(); ++k) {
      const TopoDS_Edge& e = TopoDS::Edge(ea(k));
      CCArete x;
      if (BRep_Tool::Degenerated(e)) continue;
      x.c = BRep_Tool::Curve(e, x.a, x.b);
      if (x.c.IsNull()) continue;
      BRepBndLib::Add(e, x.boite);
      x.boite.Enlarge(1e-2);
      x.p0 = x.c->Value(x.a);
      x.p1 = x.c->Value(x.b);
      avant.push_back(x);
    }
    bool ancree = false;
    const int N = 24;
    for (NCollection_List<TopoDS_Shape>::Iterator it(voisines(i)); it.More(); it.Next()) {
      CCMap en;
      TopExp::MapShapes(it.Value(), TopAbs_EDGE, en);
      for (int k = 1; k <= en.Extent(); ++k) {
        const TopoDS_Edge& e = TopoDS::Edge(en(k));
        double a = 0, b = 0;
        if (BRep_Tool::Degenerated(e)) continue;
        const occ::handle<Geom_Curve> c = BRep_Tool::Curve(e, a, b);
        if (c.IsNull()) { BRepBndLib::Add(e, zone); continue; }
        gp_Pnt pav;
        bool vav = false;
        for (int q = 0; q <= N; ++q) {
          const gp_Pnt p = c->Value(a + (b - a) * q / N);
          bool vieux = false;
          for (size_t z = 0; z < avant.size() && !vieux; ++z) vieux = avant[z].Porte(p);
          if (!vieux) { zone.Add(p); if (q && vav) zone.Add(pav); }
          else if (q && !vav) zone.Add(p);
          if (vieux && q && vav) ancree = true;
          pav = p;
          vav = vieux;
        }
      }
    }
    if (!ancree) return; // voisine toute neuve : rien n'est écarté
  }
  if (zone.IsVoid()) return;
  zone.Enlarge(1. + 0.25 * std::sqrt(zone.SquareExtent()));
  std::vector<TopoDS_Shape> ecartees, mitoyennes;
  CCMap proches;
  for (int i = 1; i <= gardees.Extent(); ++i) {
    const TopoDS_Shape& f = gardees(i);
    Bnd_Box b;
    BRepBndLib::Add(f, b);
    if (b.IsVoid() || !b.IsOut(zone)) { TopExp::MapShapes(f, proches); continue; }
    bool touche = false;
    for (TopExp_Explorer x(f, TopAbs_VERTEX); !touche && x.More(); x.Next()) touche = sommets.Contains(x.Current());
    // arête fermée (un seul sommet) : il faut aussi la croiser avec l'arête recopiée de la voisine, comme les autres
    (touche ? mitoyennes : ecartees).push_back(f);
  }
  gCCZoneLoin = (int)ecartees.size();
  CCMap autour; // sous-formes des mitoyennes : jamais laissées de côté par une face lointaine qui les partage
  for (const TopoDS_Shape& f : mitoyennes) TopExp::MapShapes(f, autour);
  for (int k = 1; k <= autour.Extent(); ++k) if (!proches.Contains(autour(k))) bord.Add(autour(k));
  for (const TopoDS_Shape& f : ecartees) {
    CCMap s;
    TopExp::MapShapes(f, s);
    for (int k = 1; k <= s.Extent(); ++k) if (!proches.Contains(s(k)) && !autour.Contains(s(k))) loin.Add(s(k));
  }
}
`;
module.exports={CODE,
  retoucher(c,retouche){
    c=retouche(c,'  BOPAlgo_MakerVolume aMV;\n','  CCPaveFiller ccPF; // avant aMV : il s\'en sert jusqu\'à la fin\n  if (bFuseShapes) ccLoin(aFacesToBeKept, theFeature, theAdjFaces, ccPF.Loin, ccPF.Bord);\n  CCMakerVolume aMV;\n  aMV.Loin = &ccPF.Loin;\n','zone');
    return retouche(c,'  aMV.Perform(aPS.Next(90));',`  if (ccPF.Loin.IsEmpty()) aMV.Perform(aPS.Next(90));
  else {
    ccPF.SetArguments(aMV.Arguments());
    ccPF.SetRunParallel(myRunParallel);
    ccPF.SetFuzzyValue(aMV.FuzzyValue());
    ccPF.SetNonDestructive(true);
    const auto ccT0 = std::chrono::steady_clock::now();
    ccPF.Perform(aPS.Next(80));
    const auto ccT1 = std::chrono::steady_clock::now();
    aMV.PerformWithFiller(ccPF, aPS.Next(10));
    const auto ccT2 = std::chrono::steady_clock::now();
    CC_NOTE("croisement " + std::to_string(std::chrono::duration<double, std::milli>(ccT1 - ccT0).count()) + " ms, volume " + std::to_string(std::chrono::duration<double, std::milli>(ccT2 - ccT1).count()) + (aMV.Court ? " ms, enveloppe" : " ms"));
    // le solide ne se referme pas : on recommence avec toutes les faces, comme OCCT
    if (aMV.HasErrors() || !TopExp_Explorer(aMV.Shape(), TopAbs_SOLID).More()) aMV.Loin = nullptr, aMV.Perform(aPS.Next(10));
  }`,'croisement');
  }};
