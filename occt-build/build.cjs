// Fabrique un noyau OCCT (WebAssembly) pour ConceptCAD dans Docker, SANS toucher à occt/.
//   node occt-build/build.cjs v3   → occt-build/out/v3/  (libcascade 3.1, OCCT 8.0.1, API sans suffixes)
//   node occt-build/build.cjs mt   → occt-build/out/mt/  (le même, avec fils : noyau multicœur)
// Puis : node tools/ci-moteur.cjs occt-build/out/v3
// Prérequis : Docker Desktop lancé. Détails : occt-build/README.md.
'use strict';
const fs=require('fs'),path=require('path'),{spawnSync}=require('child_process');

const HERE=__dirname;
const VARIANTES={
  // Fork maintenu (taucad, « libcascade ») : OCCT 8.0.1, Emscripten 6, exceptions WebAssembly natives.
  v3:{
    image:'ghcr.io/taucad/opencascade.js@sha256:d7bf97ada840afb0f0e0f6bba04b1b55dd0d276e1679a3e40c1431a2cf44900b', // single-threaded, 3.1.0
    args:(yml)=>['--config','single-threaded','link','/src/'+yml],
  },
  // Même recette avec fils. La réserve de fils (8) est OCCT_MT_FILS_MAX de src/96 : garder les deux égaux.
  mt:{
    image:'ghcr.io/taucad/opencascade.js@sha256:10b1b3c60c88d090bef61f27f00ad838af233066a8d2e04541557c71599e9373', // multi-threaded, 3.1.0 (V1.7.17 : épinglée comme v3)
    args:(yml)=>['--config','multi-threaded','link','/src/'+yml],
    flags:['-pthread','-sSHARED_MEMORY=1','-sPTHREAD_POOL_SIZE=Math.min(navigator.hardwareConcurrency||4,8)','-sENVIRONMENT=web,worker,node'],
  },
};

function sh(cmd,args,opts={}){
  console.log('> '+cmd+' '+args.join(' '));
  const r=spawnSync(cmd,args,{stdio:opts.capture?['ignore','pipe','inherit']:'inherit',encoding:'utf8',maxBuffer:1<<28});
  if(r.error)throw r.error;
  if(r.status!==0)throw new Error(cmd+' : code '+r.status);
  return r.stdout;
}

// V1.7.17 : copie de BOPAlgo_RemoveFeatures (suppression de faces) renommée CCRemoveFeatures, prise dans
// l'image même, où la découpe des faces prolongées (TrimFace) reçoit enfin le suivi de progression : le
// chronomètre de CCDefeaturing peut l'arrêter (sans cela, 110 s sans un seul contrôle sur Carter Droit).
// Chaque retouche est vérifiée : une image d'OCCT différente arrête la fabrication au lieu d'un noyau faux.
function suppressionInterruptible(v){
  const D='/opencascade.js/deps/OCCT/src/ModelingAlgorithms/TKBO/BOPAlgo/';
  const lire=f=>sh('docker',['run','--rm','--entrypoint','cat',VARIANTES[v].image,D+f],{capture:true});
  const ren=t=>t.replace(/BOPAlgo_RemoveFeatures/g,'CCRemoveFeatures').replace(/\bVectorOfFillGap\b/g,'CCVectorOfFillGap').replace(/\bFillGap\b/g,'CCFillGap');
  const retouche=(t,a,b,nom)=>{const n=typeof a==='string'?t.split(a).length-1:(t.match(new RegExp(a.source,'g'))||[]).length;if(n!==1)throw new Error('CCRemoveFeatures : retouche « '+nom+' » trouvée '+n+' fois');return t.replace(a,b);};
  const h=ren(lire('BOPAlgo_RemoveFeatures.hxx'));
  let c=ren(lire('BOPAlgo_RemoveFeatures.cxx'));
  c=retouche(c,'#include <CCRemoveFeatures.hxx>','','en-tête');
  c=retouche(c,/for \(int i = 1; i <= aNbF && aPS\.More\(\); \+\+i, aPS\.Next\(\)\)(\s*\{[^}]*?)TrimFace\(aFExt, aFOriginal, aFeatureEdgesMap, anEFExtMap, aGFInter\);/,
    (m,corps)=>'for (int i = 1; i <= aNbF && aPS.More(); ++i)'+corps+'TrimFace(aFExt, aFOriginal, aFeatureEdgesMap, anEFExtMap, aGFInter, aPS.Next());','boucle TrimFace');
  c=retouche(c,/(void TrimFace\([^)]*?BOPAlgo_Builder&\s+theGFInter)\)/,(m,d)=>d+', const Message_ProgressRange& theRange)','signature TrimFace');
  c=retouche(c,'aGFTrim.Perform();','aGFTrim.Perform(theRange);','découpe');
  // Journal (CCDefeaturing.SetDebug) : étape où le noyau renonce, faces prolongées et découpées gardées
  c=c.replace(/AddWarning\(new BOPAlgo_AlertUnableToRemoveTheFeature\(theFeature\)\);/g,m=>'{ CC_NOTE("refus"); '+m+' }');
  if((c.match(/CC_NOTE\("refus"\)/g)||[]).length<4)throw new Error('CCRemoveFeatures : renoncements introuvables');
  c=retouche(c,/(const int\s+aNbAF\s*=\s*theAdjFaces\.Extent\(\);)/,(m,d)=>d+' CC_NOTE("voisines reconstruites=" + std::to_string(aNbAF));','compte des voisines');
  c=retouche(c,/(if \(aGFInter\.HasErrors\(\)\)\s*\{)/,(m,d)=>d+' CC_NOTE("intersection des prolongées en erreur");','erreur intersection');
  c=retouche(c,/(if \(aGFTrim\.HasErrors\(\)\)\s*\{)/,(m,d)=>d+' CC_NOTE("découpe en erreur");','erreur découpe');
  c=retouche(c,/(theFaceExtFaceMap\.Add\(aF, aFExt\);)/,(m,d)=>d+' ccAdd(gCCExt, aFExt);','faces prolongées');
  c=retouche(c,/(myFaces\.Add\(theFOriginal, aLFTrimmed\);)/,(m,d)=>d+' for (NCollection_List<TopoDS_Shape>::Iterator itD(aLFTrimmed); itD.More(); itD.Next()) ccAdd(gCCTrim, itD.Value());','faces découpées');
  c=retouche(c,/(if \(aLFTrimmed\.Extent\(\)\)\s*\{\s*\/\/ Remove the internal edges)/,(m,d)=>'if (aLFTrimmed.IsEmpty()) CC_NOTE("découpe vide");\n    '+d,'découpe vide');
  c=retouche(c,/(catch \(Standard_Failure const&\)\s*\{\s*\/\/ Make sure the warning)/,(m,d)=>d.replace('{','{ CC_NOTE("exception dans le comblement");'),'exception comblement');
  c=retouche(c,/(if \(aLSRes\.Extent\(\) != theSolids\.Extent\(\)\))/,(m,d)=>'CC_NOTE("solides valides=" + std::to_string(aLSRes.Extent()) + "/" + std::to_string(theSolids.Extent()));\n  '+d,'compte des solides');
  c=require('./suppression-zone.cjs').retoucher(c,retouche); // V1.7.43 : faces lointaines non croisées
  // V1.8.15 : les trous laissés par des faces séparées sont refermés l'un après l'autre. OCCT les confiait chacun à un
  // fil, alors qu'ils partagent des arêtes de la pièce et y ajoutent des courbes (BRepLib::BuildPCurveForEdgesOnPlane) :
  // deux fils sur la même liste, mémoire abîmée. Dedans, chaque booléen garde tous ses fils.
  c=retouche(c,'BOPTools_Parallel::Perform(myRunParallel, aVFG);','BOPTools_Parallel::Perform(false, aVFG);','trous un par un');
  // V1.7.21 : prolongement des congés borné en angle (voir ccExtendFace) au lieu d'un tour complet
  c=retouche(c,'BRepLib::ExtendFace(aF, anExtLength, true, true, true, true, aFExt);','ccExtendFace(aF, anExtLength, aFExt);','prolongement');
  const prolonge=[
    '#include <BRepAdaptor_Surface.hxx>','#include <BRepLib.hxx>','#include <BRepLib_MakeFace.hxx>','#include <BRep_Tool.hxx>',
    '#include <Geom_Surface.hxx>','#include <TopoDS.hxx>','#include <TopoDS_Face.hxx>','#include <algorithm>','#include <cmath>',
    '// Congé (cylindre, tore, cône, sphère) voisin de la face retirée : BRepLib::ExtendFace le prolonge de la',
    '// longueur de la fonction (≈ 30 mm), soit plus d\'un tour sur un rayon de 2,5 mm. Devenu tube ou anneau',
    '// complet, la découpe ne sait plus quel morceau garder (Carter Droit : 533 mm² de tore gardés pour 44).',
    '// Ici, chaque côté d\'une direction angulaire est borné à gCCAngle (tour du tube) ou gCCAngleMajeur (tour',
    '// principal d\'un tore), et toujours à moins de la moitié de ce qui reste du tour. gCCAngle <= 0 : comme OCCT.',
    'static double gCCAngle = 0, gCCAngleMajeur = 0; // 0 : comme OCCT ; l appli règle par SetAngles (20-30, occDeleteFacesOnce)',
    'static void ccExtendFace(const TopoDS_Face& theF, const double theExt, TopoDS_Face& theOut) {',
    '  BRepAdaptor_Surface aS(theF);',
    '  const GeomAbs_SurfaceType aT = aS.GetType();',
    '  const bool anaPer = (aT == GeomAbs_Cylinder || aT == GeomAbs_Torus || aT == GeomAbs_Cone || aT == GeomAbs_Sphere) && (aS.IsUPeriodic() || aS.IsVPeriodic());',
    '  if (gCCAngle <= 0 || !anaPer) { BRepLib::ExtendFace(theF, theExt, true, true, true, true, theOut); return; }',
    '  Handle(Geom_Surface) aG = aS.GeomSurfaceTransformed();',
    '  double su0, su1, sv0, sv1; aG->Bounds(su0, su1, sv0, sv1);',
    '  double u0 = aS.FirstUParameter(), u1 = aS.LastUParameter(), v0 = aS.FirstVParameter(), v1 = aS.LastVParameter();',
    '  const double ru = aS.UResolution(theExt), rv = aS.VResolution(theExt);',
    '  auto borne = [](bool per, double period, double cap, double a, double b, double res, double lo, double hi, double& na, double& nb) {',
    '    if (per) {',
    '      const double room = period - (b - a);',
    '      if (room <= 1e-9) { na = a; nb = b; return; }',
    '      const double e = std::min(res, std::min(cap, 0.45 * room));',
    '      na = a - e; nb = b + e;',
    '      while (na < lo - 1e-12) { na += period; nb += period; }',
    '    } else { na = std::max(lo, a - res); nb = std::min(hi, b + res); }',
    '  };',
    '  double nu0, nu1, nv0, nv1;',
    '  borne(aS.IsUPeriodic(), aS.IsUPeriodic() ? aS.UPeriod() : 0, aT == GeomAbs_Torus ? gCCAngleMajeur : gCCAngle, u0, u1, ru, su0, su1, nu0, nu1);',
    '  borne(aS.IsVPeriodic(), aS.IsVPeriodic() ? aS.VPeriod() : 0, gCCAngle, v0, v1, rv, sv0, sv1, nv0, nv1);',
    '  BRepLib_MakeFace aMF(aG, nu0, nu1, nv0, nv1, BRep_Tool::Tolerance(theF));',
    '  if (!aMF.IsDone()) { BRepLib::ExtendFace(theF, theExt, true, true, true, true, theOut); return; }',
    '  theOut = TopoDS::Face(aMF.Shape());',
    '  if (theF.Orientation() == TopAbs_REVERSED) theOut.Reverse();',
    '}',''].join('\n');
  const journal='#include <BRep_Builder.hxx>\n#include <TopoDS_Compound.hxx>\n#include <atomic>\n#include <mutex>\n#include <string>\n'+
    'static std::string gCCJournal; static bool gCCDebug = false; static TopoDS_Compound gCCExt, gCCTrim;\n'+
    'static std::mutex gCCVerrou; // V1.8.15 : plusieurs fils écrivent ce journal sur le noyau multicœur\n'+
    '#define CC_NOTE(t) do { if (gCCDebug) { std::lock_guard<std::mutex> ccV(gCCVerrou); gCCJournal += std::string(t) + " (l." + std::to_string(__LINE__) + ") ; "; } } while (0)\n'+
    'static void ccAdd(TopoDS_Compound& c, const TopoDS_Shape& s) { if (!gCCDebug) return; std::lock_guard<std::mutex> ccV(gCCVerrou); if (c.IsNull()) BRep_Builder().MakeCompound(c); BRep_Builder().Add(c, s); }\n';
  return '// ---- CCRemoveFeatures : copie retouchée de BOPAlgo_RemoveFeatures (voir occt-build/build.cjs) ----\n'+journal+require('./suppression-zone.cjs').CODE+prolonge+h+'\n'+c+'\n// ---- fin CCRemoveFeatures ----\n';
}

// V1.7.31 : jonction d'un congé qui finit sur un petit congé existant. Deux sources de ChFi3d prises dans
// l'image, retouchées par conges-jonction.cjs (chaque retouche vérifiée), compilées avec les options du noyau
// (build-wasm.sh de l'image : CMake Release, No_Exception d'OCCT) et remises à leur place dans libTKFillet.a
// juste avant l'édition des liens. Si l'archive était reprise d'un cache, ChFi3d_CCJonction (appelé par
// CCFillet dans conceptcad_extras.cpp) manquerait et l'édition des liens échouerait : pas de noyau faux.
const JONCTION=require('./conges-jonction.cjs');
// V1.8.12 : même procédé pour les intersections qui s'emballent (arret-noyau.cjs). Le fichier inclus
// IntWalk_IWalking.gxx retouché est posé dans le dossier de travail, lu avant celui de l'image (-I/src).
const ARRET=require('./arret-noyau.cjs');
function sourcesRetouchees(work,v){
  const D='/opencascade.js/deps/OCCT/src/ModelingAlgorithms/TKFillet/ChFi3d/';
  const lire=f=>sh('docker',['run','--rm','--entrypoint','cat',VARIANTES[v].image,D+f],{capture:true});
  const fichiers=Object.values(JONCTION.FICHIERS);
  for(const k of Object.keys(JONCTION.FICHIERS)){const f=JONCTION.FICHIERS[k];fs.writeFileSync(path.join(work,'cc_'+f),JONCTION[k](lire(f)));}
  const opts=['-std=c++17','-O3','-DNDEBUG','-DNo_Exception','-DIGNORE_NO_ATOMICS=1','-DOCCT_NO_PLUGINS','-DHAVE_RAPIDJSON','-frtti',
    '-fwasm-exceptions','-DOCJS_EXCEPTIONS_ENABLED=1','-msimd128','-DOCCT_NO_DUMP','-UOCC_CONVERT_SIGNALS',...(v==='mt'?['-pthread']:[]),
    '-I/opencascade.js/build/occt-includes'].join(' ');
  const arret=[];
  for(const [k,r] of Object.entries(ARRET.SOURCES)){
    const f=k.split('/').pop(),src=sh('docker',['run','--rm','--entrypoint','cat',VARIANTES[v].image,'/opencascade.js/deps/OCCT/src/ModelingAlgorithms/'+k],{capture:true});
    fs.writeFileSync(path.join(work,r.lib?'cc_'+f:f),r.t(src));
    if(r.lib)arret.push(`em++ -I/src ${opts} -c cc_${f} -o ${f}.o`,`emar r /opencascade.js/build/occt-libraries/${r.lib} ${f}.o`,`rm -f ${f}.o`);
  }
  fs.writeFileSync(path.join(work,'cc-avant-liens.sh'),['#!/usr/bin/env bash','set -euo pipefail','cd /src',
    ...fichiers.map(f=>`em++ ${opts} -c cc_${f} -o ${f}.o`),
    `emar r /opencascade.js/build/occt-libraries/libTKFillet.a ${fichiers.map(f=>f+'.o').join(' ')}`,
    `rm -f ${fichiers.map(f=>f+'.o').join(' ')}`,
    'echo "jonction des congés : ChFi3d retouché dans libTKFillet.a"',
    ...arret,
    'echo "intersections : arrêt à l\'heure et lignes limitées (libTKGeomAlgo, libTKHLR, libTKBO)"',
    'exec /opencascade.js/scripts/docker-entrypoint.sh "$@"',''].join('\n'));
}

function rendre(work,v){
  let yml=fs.readFileSync(path.join(HERE,'recettes',`conceptcad-v3.yml`),'utf8');
  fs.writeFileSync(path.join(work,'conceptcad_extras.cpp'),suppressionInterruptible(v)+'\n'+fs.readFileSync(path.join(HERE,'extras','conceptcad_extras.cpp'),'utf8'));
  // Liste complète des classes du noyau publié (full.yml de l'image).
  const full=sh('docker',['run','--rm','--entrypoint','cat',VARIANTES[v].image,'/opencascade.js/build-configs/full.yml'],{capture:true});
  const syms=[...full.matchAll(/^\s*- symbol: (\S+)\s*$/gm)].map(m=>m[1]);
  if(syms.length<1000)throw new Error('full.yml illisible ('+syms.length+' classes)');
  yml=yml.replace('  # @BINDINGS@',syms.map(s=>'  - symbol: '+s).join('\n'));
  if(VARIANTES[v].flags)yml=yml.replace('    - -O3',['    - -O3',...VARIANTES[v].flags.map(f=>'    - '+f)].join('\n'));
  fs.writeFileSync(path.join(work,'conceptcad.yml'),yml);
}

function main(){
  const v=process.argv[2];
  if(!VARIANTES[v]){console.error('usage : node occt-build/build.cjs v3|mt');process.exit(2);}
  const work=path.join(HERE,'work',v),out=path.join(HERE,'out',v);
  fs.mkdirSync(work,{recursive:true});fs.mkdirSync(out,{recursive:true});
  sh('docker',['pull',VARIANTES[v].image]);
  rendre(work,v);
  sourcesRetouchees(work,v);
  const t0=Date.now();
  sh('docker',['run','--rm','-v',work+':/src','-w','/src','--entrypoint','bash',VARIANTES[v].image,'/src/cc-avant-liens.sh',...VARIANTES[v].args('conceptcad.yml')]);
  const min=((Date.now()-t0)/60000).toFixed(1);
  // Le résultat (conceptcad.js/.wasm/.d.ts) atterrit à côté de la recette : on le range dans out/.
  // libcascade suffixe parfois le nom par la variante (conceptcad_single.js…).
  for(const f of fs.readdirSync(work))
    if(/^conceptcad.*\.(js|wasm|d\.ts|json|symbols)$/.test(f))fs.renameSync(path.join(work,f),path.join(out,f));
  // la colle sort parfois sans extension (nom de build sans « .js ») : on la renomme
  for(const f of fs.readdirSync(out))if(/^conceptcad[\w-]*$/.test(f))fs.renameSync(path.join(out,f),path.join(out,f+'.js'));
  // table compat-v3.json : signatures OCCT 8 des appels 1.1.1 écrits dans src/ et tests/. La liste de ces
  // appels (sonde-1.1.1.json) a été relevée une fois pour toutes sur opencascade.js 1.1.1 : voir le README.
  sh(process.execPath,[path.join(HERE,'compat-v3.cjs'),path.join(out,'conceptcad_v3.d.ts'),path.join(HERE,'sonde-1.1.1.json'),path.join(out,'compat-v3.json')]);
  const wasm=fs.readdirSync(out).filter(f=>f.endsWith('.wasm')).map(f=>`${f} ${(fs.statSync(path.join(out,f)).size/1e6).toFixed(1)} Mo`);
  const img=sh('docker',['image','inspect','--format','{{index .RepoDigests 0}}',VARIANTES[v].image],{capture:true}).trim();
  fs.writeFileSync(path.join(out,'PROVENANCE.txt'),
    `image : ${img}\nrecette : occt-build/recettes/conceptcad-v3.yml + extras/conceptcad_extras.cpp + conges-jonction.cjs (ChFi3d) + arret-noyau.cjs (intersections)\n`+
    `date : ${new Date().toISOString()}\ndurée : ${min} min\n${wasm.join('\n')}\n`);
  console.log(`\nmoteur ${v} prêt en ${min} min → ${out}\n${wasm.join('\n')}\nessai : node tools/ci-moteur.cjs ${path.relative(process.cwd(),out)}`);
}
try{main();}catch(e){console.error('ÉCHEC : '+e.message);process.exit(1);}
