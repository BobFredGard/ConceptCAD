// ConceptCAD — liaisons écrites à la main, ajoutées au noyau OCCT recompilé.
// Compilé tel quel par les deux chaînes :
//   opencascade.js 2.x  → `mainBuild.additionalBindCode` (texte injecté par occt-build/build.cjs)
//   libcascade 3.x      → `mainBuild.additionalBindFiles`
// Tout passe par des types simples (nombres, booléens, std::string) ou des classes que le
// noyau expose déjà (TopoDS_Shape, TopoDS_Face, TopTools_ListOfShape), pour ne dépendre
// ni du générateur de liaisons ni de ses conventions de nommage (_1, _2…).
//
// CCFaceOffset — BRepOffset_MakeOffset avec décalage par face (SetOffsetOnFace).
//   Absent des noyaux publiés : la liaison automatique de la classe échoue sur
//   GetAnalyse() (déclarée, jamais définie dans OCCT). On n'expose que l'utile.
//   Usage JS : const o=new oc.CCFaceOffset(); o.Init(solide,0,1e-6,true,false,0,false);
//              o.SetFace(face,2.5); o.MakeOffset(); if(o.IsDone()) o.Shape()
// CCText — conversions UTF-8 ⇄ TCollection_ExtendedString (noms XCAF accentués).
// CCStatic — Interface_Static (schéma STEP AP242, unités…) par chaînes.
// CCDefeaturing — BRepAlgoAPI_Defeaturing (suppression de faces) avec un CHRONOMÈTRE (V1.7.17) : le
//   noyau s'arrête proprement au-delà de SetTimeLimit secondes (il se demande « dois-je m'arrêter ? »
//   tout au long du calcul : UserBreak du Message_ProgressIndicator). Sans lui, un seul calcul pouvait
//   tenir le noyau plusieurs minutes (Carter Droit : 163 s pour un congé rentrant, puis refus).
//   Calcul fait par CCRemoveFeatures, copie de BOPAlgo_RemoveFeatures où la découpe des faces prolongées
//   (TrimFace) est elle aussi suivie : sans cela 110 s sans un contrôle (occt-build/build.cjs la fabrique).
//   Usage JS : const d=new oc.CCDefeaturing(); d.SetShape(s); d.AddFace(f); d.SetTimeLimit(6);
//              d.SetToFillHistory(false); if(d.Build()) d.Shape(); else d.Interrupted() / d.Message()

#include <emscripten/bind.h>
#include <string>
#include <vector>

#include <Standard_Version.hxx>
#include <Standard_Failure.hxx>
#include <TopoDS_Shape.hxx>
#include <TopoDS_Face.hxx>
#include <TopTools_ListOfShape.hxx>
#include <GeomAbs_JoinType.hxx>
#include <BRepOffset_Mode.hxx>
#include <BRepOffset_MakeOffset.hxx>
#include <TCollection_ExtendedString.hxx>
#include <TCollection_AsciiString.hxx>
#include <Interface_Static.hxx>
#include <BRepAlgoAPI_Defeaturing.hxx>
#include <Message_ProgressIndicator.hxx>
#include <Message_ProgressRange.hxx>
#include <Message_ProgressScope.hxx>
#include <atomic>
#include <chrono>
#include <mutex>

class CCFaceOffset {
public:
  CCFaceOffset() {}

  // join : 0 = arc (GeomAbs_Arc), 2 = intersection (GeomAbs_Intersection)
  void Init(const TopoDS_Shape& s, double offset, double tol, bool intersection,
            bool selfInter, int join, bool removeIntEdges) {
    myMaker.Initialize(s, offset, tol, BRepOffset_Skin, intersection ? Standard_True : Standard_False,
                       selfInter ? Standard_True : Standard_False,
                       join == 2 ? GeomAbs_Intersection : GeomAbs_Arc,
                       Standard_False, removeIntEdges ? Standard_True : Standard_False);
    myMsg.clear();
  }
  void SetFace(const TopoDS_Face& f, double off) { myMaker.SetOffsetOnFace(f, off); }
  void AllowLinearization(bool on) { myMaker.AllowLinearization(on ? Standard_True : Standard_False); }

  // Rend vrai si le calcul a abouti ; une exception OCCT est rattrapée ici (message dans Message()).
  bool MakeOffset() { return run(false); }
  bool MakeThickSolid() { return run(true); }

  bool IsDone() const { return myMaker.IsDone() == Standard_True; }
  int Error() const { return (int)myMaker.Error(); }
  std::string Message() const { return myMsg; }
  TopoDS_Shape Shape() const { return myMaker.Shape(); }
  // Historique : ce que devient une face / arête de départ.
  TopTools_ListOfShape Modified(const TopoDS_Shape& s) { return myMaker.Modified(s); }
  TopTools_ListOfShape Generated(const TopoDS_Shape& s) { return myMaker.Generated(s); }

private:
  bool run(bool thick) {
    try {
      if (thick) myMaker.MakeThickSolid(); else myMaker.MakeOffsetShape();
    } catch (const Standard_Failure& e) {
#if OCC_VERSION_HEX >= 0x080000 // OCCT 8 : Standard_Failure dérive de std::exception
      myMsg = std::string(e.ExceptionType()) + ": " + (e.what() ? e.what() : "");
#else
      myMsg = std::string(e.DynamicType()->Name()) + ": " + (e.GetMessageString() ? e.GetMessageString() : "");
#endif
      return false;
    } catch (...) {
      myMsg = "exception C++";
      return false;
    }
    return myMaker.IsDone() == Standard_True;
  }
  BRepOffset_MakeOffset myMaker;
  std::string myMsg;
};

class CCText {
public:
  static TCollection_ExtendedString ToExtended(const std::string& utf8) {
    return TCollection_ExtendedString(utf8.c_str(), Standard_True);
  }
  static std::string FromExtended(const TCollection_ExtendedString& s) {
    std::vector<char> buf(s.LengthOfCString() + 1, 0);
    Standard_PCharacter p = buf.data();
    s.ToUTF8CString(p);
    return std::string(buf.data());
  }
};

class CCStatic {
public:
  static bool SetCVal(const std::string& name, const std::string& val) {
    return Interface_Static::SetCVal(name.c_str(), val.c_str()) == Standard_True;
  }
  static bool SetIVal(const std::string& name, int val) {
    return Interface_Static::SetIVal(name.c_str(), val) == Standard_True;
  }
  static std::string CVal(const std::string& name) {
    Standard_CString v = Interface_Static::CVal(name.c_str());
    return v ? std::string(v) : std::string();
  }
};

// V1.7.31 : jonction d'un congé qui finit sur un petit congé existant (retouches d'OCCT ChFi3d faites par
// occt-build/conges-jonction.cjs). Éteinte par défaut ; l'appli l'allume pour le second essai d'un congé refusé.
extern bool ChFi3d_CCJonction;
extern int ChFi3d_CCCandidats;
class CCFillet {
public:
  static void SetJonction(bool on) { ChFi3d_CCJonction = on; }
  static bool Jonction() { return ChFi3d_CCJonction; }
  // bouts « prolongés sur une arête » vus depuis la dernière remise à zéro (drapeau éteint)
  static int Candidats() { return ChFi3d_CCCandidats; }
  static void RazCandidats() { ChFi3d_CCCandidats = 0; }
};

// Chronomètre : répond « arrête-toi » au noyau une fois le temps écoulé (0 = jamais).
// V1.8.15 : sur le noyau multicœur, TOUS les fils appellent UserBreak en même temps. Il notait le nom de l'étape dans
// des textes partagés, sans verrou : deux fils à la fois abîmaient la mémoire du noyau, et la pièce revenait vide un
// peu plus loin (« memory access out of bounds », environ 1 suppression de face sur 1 000, PC chargé). Le relevé des
// étapes (Trace) n'est donc tenu que sur demande (CCDefeaturing.SetDebug), sous verrou ; le reste est atomique.
class CCChrono : public Message_ProgressIndicator {
public:
  explicit CCChrono(double limitSec, bool releve = false)
      : myLast(0), myMaxGap(0), myChecks(0), myLimit(limitSec), myT0(std::chrono::steady_clock::now()),
        myReleve(releve), myBroke(false) {}
  Standard_Boolean UserBreak() override {
    if (myReleve) note(nullptr);
    if (!myBroke && myLimit > 0 && ecoule() > myLimit) myBroke = true;
    return myBroke ? Standard_True : Standard_False;
  }
  void Show(const Message_ProgressScope& sc, const Standard_Boolean) override {
    if (!myReleve) return;
    std::string n;
    for (const Message_ProgressScope* p = &sc; p; p = p->Parent())
      if (p->Name()) n = std::string(p->Name()) + (n.empty() ? "" : " > " + n);
    note(&n);
  }
  bool Broke() const { return myBroke; }
  // Relevé (SetDebug) : plus long passage sans contrôle (s) et étapes avant / après
  std::string Trace() const {
    if (!myReleve) return "";
    std::lock_guard<std::mutex> verrou(myVerrou);
    return std::to_string(myMaxGap) + " s sans controle entre [" + myGapFrom + "] et [" + myGapTo +
           "], " + std::to_string(myChecks) + " controles";
  }
private:
  double ecoule() const { return std::chrono::duration<double>(std::chrono::steady_clock::now() - myT0).count(); }
  void note(const std::string* name) {
    std::lock_guard<std::mutex> verrou(myVerrou);
    const double t = ecoule();
    const std::string nm = name ? *name : myLastName;
    if (t - myLast > myMaxGap) { myMaxGap = t - myLast; myGapFrom = myLastName; myGapTo = nm; }
    myLast = t; myLastName = nm; ++myChecks;
  }
  mutable std::mutex myVerrou; // protège le relevé seulement
  double myLast, myMaxGap;
  long myChecks;
  std::string myLastName, myGapFrom, myGapTo;
  const double myLimit;
  const std::chrono::steady_clock::time_point myT0;
  const bool myReleve;
  std::atomic<bool> myBroke;
};

// Heure limite et lignes trop longues (V1.8.12) : définies dans IntPatch_TheIWalking_0.cxx retouché par
// occt-build/arret-noyau.cjs. Sans elles, trois calculs d'intersection ne consultaient jamais le chronomètre
// (425 s pour une limite de 20), et l'un pouvait remplir les 4 Go du noyau.
extern std::atomic<double> CC_FinCalcul;
extern std::atomic<int> CC_PointsLimite, CC_PointsVus, CC_Refus;
struct CCFinCalcul { // heure limite du calcul en cours, retirée à la sortie même sur une erreur
  explicit CCFinCalcul(double s) {
    CC_FinCalcul = s > 0 ? std::chrono::duration<double>(std::chrono::steady_clock::now().time_since_epoch()).count() + s : 0;
  }
  ~CCFinCalcul() { CC_FinCalcul = 0; }
};
// CCArret — bancs et tests : ligne d'intersection la plus longue vue, lignes refusées, limite (0 = aucune)
class CCArret {
public:
  static int PointsVus() { return CC_PointsVus; }
  static int Refus() { return CC_Refus; }
  static void Raz() { CC_PointsVus = 0; CC_Refus = 0; }
  static int PointsLimite() { return CC_PointsLimite; }
  static void SetPointsLimite(int n) { CC_PointsLimite = n; }
};

class CCDefeaturing {
public:
  CCDefeaturing() : myLimit(0), myInterrupted(false), myElapsed(0), myDone(false), myDebug(false) {}
  void SetShape(const TopoDS_Shape& s) { myAlgo.SetShape(s); myDone = false; }
  void AddFace(const TopoDS_Shape& f) { myAlgo.AddFaceToRemove(f); }
  void SetToFillHistory(bool on) { myAlgo.SetToFillHistory(on ? Standard_True : Standard_False); }
  void SetTimeLimit(double sec) { myLimit = sec; }
  // Journal de mise au point : étape où le noyau renonce, faces prolongées et découpées (V1.7.21)
  void SetDebug(bool on) { myDebug = on; }
  // Bornes d'angle du prolongement des congés (rad ; 0 = prolongement d'origine d'OCCT), réglage global
  static void SetAngles(double tube, double majeur) { gCCAngle = tube; gCCAngleMajeur = majeur; }
  // V1.7.43 : faces lointaines non croisées (vrai par défaut ; faux : bancs, comme OCCT) ; nombre au dernier appel
  static void SetZone(bool on) { gCCZone = on; }
  static int ZoneLoin() { return gCCZoneLoin; }
  std::string Journal() const { return myJournal; }
  TopoDS_Shape DebugExtended() const { return myExt; }
  TopoDS_Shape DebugTrimmed() const { return myTrim; }
  // Vrai si le solide est rendu ; faux sur refus, exception ou temps écoulé (Interrupted()).
  bool Build() {
    myMsg.clear();
    myInterrupted = false;
    const auto t0 = std::chrono::steady_clock::now();
    Handle(CCChrono) chrono = new CCChrono(myLimit, myDebug);
    CCFinCalcul fin(myLimit); // V1.8.12 : les intersections s'arrêtent aussi à l'heure
    myDone = false;
    gCCDebug = myDebug; gCCJournal.clear(); gCCExt.Nullify(); gCCTrim.Nullify();
    try {
      myAlgo.Perform(chrono->Start());
      myDone = !myAlgo.HasErrors();
    } catch (const Standard_Failure& e) {
#if OCC_VERSION_HEX >= 0x080000
      myMsg = std::string(e.ExceptionType()) + ": " + (e.what() ? e.what() : "");
#else
      myMsg = std::string(e.DynamicType()->Name()) + ": " + (e.GetMessageString() ? e.GetMessageString() : "");
#endif
    } catch (...) {
      myMsg = "exception C++";
    }
    myElapsed = std::chrono::duration<double>(std::chrono::steady_clock::now() - t0).count();
    myInterrupted = chrono->Broke();
    myTrace = chrono->Trace();
    myJournal = gCCJournal; myExt = gCCExt; myTrim = gCCTrim;
    gCCDebug = false; gCCJournal.clear(); gCCExt.Nullify(); gCCTrim.Nullify();
    return myMsg.empty() && !myInterrupted && myDone;
  }
  bool IsDone() const { return myDone && !myInterrupted; }
  bool Interrupted() const { return myInterrupted; }
  double Elapsed() const { return myElapsed; }
  std::string Message() const { return myMsg; }
  std::string Trace() const { return myTrace; }
  TopoDS_Shape Shape() { return myAlgo.Shape(); }
  TopTools_ListOfShape Modified(const TopoDS_Shape& s) { return myAlgo.Modified(s); }
  TopTools_ListOfShape Generated(const TopoDS_Shape& s) { return myAlgo.Generated(s); }
  bool IsDeleted(const TopoDS_Shape& s) { return myAlgo.IsDeleted(s) == Standard_True; }
private:
  CCRemoveFeatures myAlgo; // copie retouchée de BOPAlgo_RemoveFeatures, préfixée par occt-build/build.cjs
  double myLimit;
  bool myInterrupted;
  double myElapsed;
  std::string myMsg;
  std::string myTrace;
  bool myDone;
  bool myDebug;
  std::string myJournal;
  TopoDS_Shape myExt, myTrim;
};

EMSCRIPTEN_BINDINGS(conceptcad_extras) {
  emscripten::class_<CCFaceOffset>("CCFaceOffset")
    .constructor<>()
    .function("Init", &CCFaceOffset::Init)
    .function("SetFace", &CCFaceOffset::SetFace)
    .function("AllowLinearization", &CCFaceOffset::AllowLinearization)
    .function("MakeOffset", &CCFaceOffset::MakeOffset)
    .function("MakeThickSolid", &CCFaceOffset::MakeThickSolid)
    .function("IsDone", &CCFaceOffset::IsDone)
    .function("Error", &CCFaceOffset::Error)
    .function("Message", &CCFaceOffset::Message)
    .function("Shape", &CCFaceOffset::Shape)
    .function("Modified", &CCFaceOffset::Modified)
    .function("Generated", &CCFaceOffset::Generated);
  emscripten::class_<CCArret>("CCArret")
    .class_function("PointsVus", &CCArret::PointsVus)
    .class_function("Refus", &CCArret::Refus)
    .class_function("Raz", &CCArret::Raz)
    .class_function("PointsLimite", &CCArret::PointsLimite)
    .class_function("SetPointsLimite", &CCArret::SetPointsLimite);

  emscripten::class_<CCDefeaturing>("CCDefeaturing")
    .constructor<>()
    .function("SetShape", &CCDefeaturing::SetShape)
    .function("AddFace", &CCDefeaturing::AddFace)
    .function("SetToFillHistory", &CCDefeaturing::SetToFillHistory)
    .function("SetTimeLimit", &CCDefeaturing::SetTimeLimit)
    .function("Build", &CCDefeaturing::Build)
    .function("IsDone", &CCDefeaturing::IsDone)
    .function("Interrupted", &CCDefeaturing::Interrupted)
    .function("Elapsed", &CCDefeaturing::Elapsed)
    .function("Message", &CCDefeaturing::Message)
    .function("Trace", &CCDefeaturing::Trace)
    .function("SetDebug", &CCDefeaturing::SetDebug)
    .class_function("SetAngles", &CCDefeaturing::SetAngles)
    .class_function("SetZone", &CCDefeaturing::SetZone)
    .class_function("ZoneLoin", &CCDefeaturing::ZoneLoin)
    .function("Journal", &CCDefeaturing::Journal)
    .function("DebugExtended", &CCDefeaturing::DebugExtended)
    .function("DebugTrimmed", &CCDefeaturing::DebugTrimmed)
    .function("Shape", &CCDefeaturing::Shape)
    .function("Modified", &CCDefeaturing::Modified)
    .function("Generated", &CCDefeaturing::Generated)
    .function("IsDeleted", &CCDefeaturing::IsDeleted);
  emscripten::class_<CCText>("CCText")
    .class_function("ToExtended", &CCText::ToExtended)
    .class_function("FromExtended", &CCText::FromExtended);
  emscripten::class_<CCFillet>("CCFillet")
    .class_function("SetJonction", &CCFillet::SetJonction)
    .class_function("Jonction", &CCFillet::Jonction)
    .class_function("Candidats", &CCFillet::Candidats)
    .class_function("RazCandidats", &CCFillet::RazCandidats);
  emscripten::class_<CCStatic>("CCStatic")
    .class_function("SetCVal", &CCStatic::SetCVal)
    .class_function("SetIVal", &CCStatic::SetIVal)
    .class_function("CVal", &CCStatic::CVal);
}
