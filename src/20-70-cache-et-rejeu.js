function occCleanup(FR,keepShape){
  if(!FR)return;
  occDispose(FR.bin);
  // Au rebuild, le solide d'un corps fait d'une seule extrusion EST son item : il est affiché
  // (b.shape), donc gardé, sinon mesures et faces exactes échouent dès qu'il y a deux corps.
  const affiches=new Set(keepShape?(FR.perBody||[]).map(p=>p.shape):[]);
  (FR.itemShapes||[]).forEach(s=>{if(s!==keepShape&&!affiches.has(s)){try{s.delete();}catch(e){}}});
  if(FR.shape&&FR.shape!==keepShape){try{FR.shape.delete();}catch(e){}}
  if(FR.shapeFao){try{FR.shapeFao.delete();}catch(e){}}
  (FR.preThr||[]).forEach(p=>{try{p.shape.delete();}catch(e){}});
  // Rejeux jetables (projections, export : keepShape==null) : les solides par corps
  // partent aussi, sinon chaque passe upto fuit ses solides. Au rebuild (keep = occLive),
  // ce sont eux qui sont AFFICHÉS : on n'y touche jamais (b.shape les référence).
  if(!keepShape)(FR.perBody||[]).forEach(p=>{try{if(p.shape&&p.shape!==FR.shape)p.shape.delete();}catch(e){}});
}
/* ---------- cache de rejeu : solide accumulé en « points de contrôle » ----------
   Mesuré sur le noyau exact : une fusion costs 67-170 ms, une COPIE du solide
   accumulé 1-4 ms (30 a 80x moins cher). On memorise donc le solide tel qu'il est
   apres chaque fonction. Si le DEBUT de la timeline est inchange, on repart de la
   derniere copie correspondante et on ne refait QUE les fusions a partir de la
   modification — exactement le principe « reconstruire a partir de la modification ».
   Les cles sont des signatures de prefixe cumulatives : un seul octet de difference
   invalide tout ce qui suit, donc aucune geometrie perimee ne peut etre reutilisee. */
let occCk=[]; // [{key,shape}] du plus ancien au plus recent
let occCkWarn={}; // avertissements de congé par point de contrôle (mêmes entrées = mêmes messages)
let occCkDelM={}; // V0.99.65 : bilan d'une suppression de face (_m) par point de contrôle
// V0.16.0 : relevé pos/len des arêtes d'un congé exact tel qu'au point de contrôle. Il n'est plus
// dans la clé (featSig) : un point de contrôle retrouvé le RESTITUE, comme un recalcul l'aurait
// rafraîchi (retour à une valeur précédente : relevé de cet état-là, pas du dernier rejeu).
let occCkEdges={};
let occProjPass=0; // 0 = rejeu principal ; >=1 = passe de projection imbriquée (rebuild(pass))
// Limite adaptative : 8 points de contrôle sur une timeline de 13 fonctions évacuaient les
// prÉfixes (les projections upto<13 ne trouvaient JAMAIS leur point de contrôle → rejeu
// complet 4 fois par reconstruction). On couvre toute la timeline, bornée pour la mémoire.
function occCkMax(){
  const n=(((typeof doc!=='undefined')&&doc&&doc.features)?doc.features.length:0)+2;
  // 2026-10-16-003 : 3 × la timeline (bornée) — après une modification, l'ancien ET le nouveau
  // préfixe coexistent pendant les passes de projection ; à 1 × ils s'évinçaient mutuellement.
  // V0.99.53 : plafond porté de 120 à occCkPiece : deux versions complètes de la timeline restent (revenir à la
  // valeur d'avant, annuler) — à 120, la plaque SIRAP-14-003 (109 fonctions) n'en gardait qu'une : retour à la
  // valeur précédente = tout recalculé. 3 × la timeline suffit (5 × : +30 Mo de tas sur la barquette, rien de
  // plus de gardé d'utile). Tas du noyau au-delà de OCC_CK_HEAP : plafond d'avant.
  let lim=occCkPiece;
  try{if(occt&&occt.HEAP8&&occt.HEAP8.length>OCC_CK_HEAP)lim=120;}catch(e){}
  const base=Math.max(8,Math.min(3*n,lim));
  // V0.29.0 : assemblage — la file est commune à tous les composants (clés préfixées, asmCkPrefix)
  // mais bornée par la timeline de la pièce OUVERTE : une petite pièce évinçait les points de
  // contrôle de toutes les autres, et revenir dans une grosse pièce la rejouait en entier
  // (1,1 à 1,7 s → 0,2 s gardée). Plafond large tant que le tas du noyau reste raisonnable.
  try{
    if(typeof asm!=='undefined'&&asm&&asm.comps&&asm.comps.length>1&&!(occt&&occt.HEAP8&&occt.HEAP8.length>OCC_CK_HEAP))return Math.max(base,OCC_CK_ASM);
  }catch(e){}
  return base;
}
let occCkPiece=360;            // points de contrôle gardés pour une pièce, au plus (V0.99.53, 120 avant)
const OCC_CK_ASM=200;          // points de contrôle gardés en assemblage (toutes pièces confondues)
const OCC_CK_HEAP=1536*1048576; // au-delà de 1,5 Go de tas du noyau : retour à la borne d'une pièce
function occNbSous(sh){
  // « faces/arêtes » d'une forme (V1.7.26) : compare deux solides sans les analyser
  const E=occt.TopAbs_ShapeEnum,n=[0,0];
  [E.TopAbs_FACE,E.TopAbs_EDGE].forEach((t,i)=>{const ex=new occt.TopExp_Explorer_2(sh,t,E.TopAbs_SHAPE);try{for(;ex.More();ex.Next())n[i]++;}finally{ex.delete();}});
  return n.join('/');
}
function occShapeCopy(sh){
  // le constructeur de copie garde la copie et ses tables : le libérer, sinon ~200 Ko restent à chaque point de contrôle
  let c=null;
  try{c=new occt.BRepBuilderAPI_Copy_2(sh,true,true);const r=nomsPartage(sh,c.Shape());
    try{if(typeof OCC_COPIE_DE!=='undefined')OCC_COPIE_DE.set(r,OCC_COPIE_DE.get(sh)||sh);}catch(e){} // V1.7.26 : mêmes arêtes que l'original
    return r;}catch(e){return null;}
  finally{try{c&&c.delete();}catch(e){}}
}
// 2026-10-16-003 : cache des OUTILS (prisme d'extrusion / révolution / perçage) par clé de
// préfixe — la même que les points de contrôle. Sur un point de contrôle trouvé, l'outil
// était quand même reconstruit (fusion des profils ≈ 45 % d'un rejeu « sans changement »).
let occToolCk=new Map(); // ckKey → {shape, warnings, thr}
let occThreadSkip=false; // V0.21.19 : rejeu partiel en cours — filets modélisés sautés
function occToolCkGet(key){
  if(freshHard&&!(occProjPass>=1))return null;
  const t=occToolCk.get(key);if(!t)return null;
  occToolCk.delete(key);occToolCk.set(key,t); // fraîcheur
  const sh=occShapeCopy(t.shape);if(!sh)return null;
  return {shape:sh,bins:[],warnings:t.warnings.slice(),thr:t.thr?occShapeCopy(t.thr):null,hn:t.hn||null};
}
function occToolCkPut(key,r){
  if(freshHard&&!(occProjPass>=1))return;
  if(!r||!r.shape||occToolCk.has(key))return;
  const cp=occShapeCopy(r.shape);if(!cp)return;
  occToolCk.set(key,{shape:cp,warnings:(r.warnings||[]).slice(),thr:r.thr?occShapeCopy(r.thr):null,hn:r.hn||null}); // hn : trous d'un perçage normal (76-percage-normal)
  while(occToolCk.size>occCkMax()){const k=occToolCk.keys().next().value;const o=occToolCk.get(k);occToolCk.delete(k);try{o.shape.delete();}catch(e){}try{if(o.thr)o.thr.delete();}catch(e){}}
}
function occCkClear(){
  for(const c of occCk){try{c.shape.delete();}catch(e){}}
  occCk=[];occCkWarn={};occCkEdges={};occCkDelM={};
  occToolCk.forEach(o=>{try{o.shape.delete();}catch(e){}try{if(o.thr)o.thr.delete();}catch(e){}});occToolCk=new Map();
  try{occFantomeMemo.forEach(o=>{try{o.dispose&&o.dispose();}catch(e){}});occFantomeMemo=new Map();}catch(e){}
  try{apWkFondNon.clear();}catch(e){} // V1.35.1 : refus du calcul à part (21) oubliés avec les points de contrôle qu'ils visent
}
function skSig(sk){
  // Signature numerique d'une esquisse : base (position + axes), points, entites,
  // contraintes, cotes. MarcheArithmetique directe — pas de JSON.stringify (40x moins cher).
  let h=2166136261;
  const mix=v=>{h^=(+v||0)|0;h=Math.imul(h,16777619);};
  // ARRONDI (pas troncature `|0`) : une cote ronde portée par le solveur à ±1e-9 près
  // (−10,999999999 / −11,000000001) tombait de part et d'autre d'un entier → signature
  // instable, point de contrôle raté et tout l'aval rejoué.
  mix(sk.seq);
  const u=sk.axU||[1,0,0],v=sk.axV||[0,1,0],w=sk.axN||[0,0,1],o=sk.origin||[0,0,0];
  for(let i=0;i<3;i++){mix(Math.round(+u[i]*1e6));mix(Math.round(+v[i]*1e6));mix(Math.round(+w[i]*1e6));mix(Math.round(+o[i]*1e6));}
  // Seul le PROFIL compte : construction et références 3D ne participent jamais au solide
  // (extrusion, ancrages) — les projeter ne doit donc pas invalider les points de contrôle.
  const C=sk.constraints||[],D=sk.dims||[],P=sk.points||{};
  const E=(sk.entities||[]).filter(e=>!skHorsProfil(sk,e));
  const used=new Set();
  for(const e of E){used.add(e.p1);used.add(e.p2);used.add(e.pc);used.add(e.pa);used.add(e.pb);used.add(e.p);
    if(e.t==='spline')skSplineAllPids(sk,e).forEach(p=>used.add(p));} // points et poignées d'une spline : oubliés, la pièce ne suivait pas
  mix(E.length);mix(C.length);mix(D.length);
  const K=Object.keys(P).filter(k=>used.has(k));mix(K.length);
  for(const k of K){
    for(let i=0;i<k.length;i++)mix(k.charCodeAt(i));
    const p=P[k]||{};mix(Math.round(+p.x*1000));mix(Math.round(+p.y*1000));
  }
  for(const e of E){mix(e.t?e.t.length:0);mix(Math.round(+e.r*1000));mix(e.p1?e.p1.length:0);mix(e.p2?e.p2.length:0);if(e.t==='spline'){mix((e.pts||[]).length);mix(e.closed?1:0);mix(e.mode==='ctrl'?1:0);}}
  for(const c of C)mix(c.type?c.type.length:0);
  return (h>>>0).toString(36);
}
function featSig(f){
  // Signature COMPLÈTE des entrées dont dépend le solide : toute propriété lue par
  // extrudeSpan / occShapeOfExtrude / occApplyXFillets doit y figurer, sinon le cache
  // pourrait réutiliser un solide périmé.(paramètres d'extrusion, à travers tout, congés
  // et rims 2D rattachés, arêtes et rayon des chanfreins/congés exacts, répétitions).
  // flip (sens inversé) et draft (dépouille d'extrusion) modifient le prisme : sans eux
  // dans la signature, basculer le sens ou l'angle réutiliserait le solide périmé.
  let s=f.type+'|'+(f.op||'add')+'|'+(+f.distance||0)+'|'+(f.mid?1:0)+'|'+(f.visible!==false?1:0)+'|'+(f.through?1:0)+'|'+(f.upto?JSON.stringify(f.upto):'')+'|'+(f.flip?1:0)+'|'+(+f.draft||0)+'|b'+(f.body||'');
  if(f.type==='import'&&f.srcV)s+='|v'+f.srcV+'|k'+((f.src&&f.src.key)||''); // V1.8.10 : STEP réécrit (suppression définitive)
  if(f.type==='import'&&f.delOcc&&f.delOcc.length)s+='|x'+f.delOcc.join('.'); // V1.8.17 : pièces du STEP supprimées
  if(f.type==='import'&&f.derive)s+='|k'+((f.src&&f.src.key)||''); // corps dérivé (52) : sa forme suit la source
  // V0.47.0 : import pas encore restauré (ouverture, F5 : le noyau rejoue avant importRestorePending).
  // Sans cette marque, une combinaison dont il est l'outil gardait en mémoire son résultat SANS
  // l'outil, repris tel quel une fois l'import revenu : la soustraction disparaissait.
  if(f.type==='import'&&!(typeof importGeom!=='undefined'&&(importGeom.get(f.id)||{}).brep))s+='|!';
  if(f.type==='hole'){
    // Perçage : esquisse (centres) + tous les paramètres qui façonnent l'outil de découpe.
    const skH=doc.sketches.find(x=>x.id===f.sketchId);
    s+='|'+f.sketchId+'|'+(skH?skSig(skH):'?')+'|'+JSON.stringify([f.kind,f.d,f.thread||null,f.cbD,f.cbH,f.csD,f.csA,f.end,f.depth,f.tip,!!f.flip,f.uptoPlane||null].concat(f.kind==='ream'?[f.reamD,f.reamH,f.pilot,f.reamOff]:(f.kind==='step'?[f.stD,f.stH,f.stTip]:[])));
    if(f.place)s+='|pl'+JSON.stringify([f.place,f.d]); // perçage normal à une face (76-percage-normal)
    if(skH)(skH.entities||[]).forEach(e=>{if(e&&e.t==='cpoint'&&e.hole){const Q=skH.points[e.p];if(Q)s+=';h'+Q.x.toFixed(4)+','+Q.y.toFixed(4);}});
  }
  if(f.type==='xthread'){
    // Filetage (76-filetage) : axe visé, taille, pas, sens, longueur, départ, filet modélisé ou non
    s+='|'+JSON.stringify([f.cyl||null,f.size,+f.p||0,!!f.lh,!!f.model,+f.clear||0,f.lenMode||'full',+f.len||0,!!f.flip]);
  }
  if(f.type==='gear')s+='|'+JSON.stringify(gearSig(f)); // Engrenage (76-engrenage) : ses réglages font tout le solide
  if(f.type==='sweep'){
    // Balayage (75-balayage) : profil ET chemin — éditer l'un ou l'autre change le solide
    const sk=doc.sketches.find(x=>x.id===f.sketchId);
    s+='|'+f.sketchId+'|'+(sk?skSig(sk):'?')+'|pa'+f.pathId+'|'+swPathSig(f.pathId); // chemin à plat ou 3D (75-balayage-3d)
  }
  if(f.type==='maille')s+='|'+mlSig(f); // Maillage (75-maillage) : sa cage fait tout le solide
  if(f.type==='loft')s+='|'+(f.ruled?1:0)+loftIds(f).map(id=>'|'+id+'|'+swPathSig(id)).join('')+loftGuideRefs(f).map(r=>'|g'+r+'|'+swPathSig(lgRefId(r))).join(''); // Lissage (75-lissage) : toutes ses sections, ses guides
  if(f.type==='extrude'||f.type==='revolve'){
    s+='|'+f.sketchId;
    const sk=doc.sketches.find(x=>x.id===f.sketchId);s+='|'+(sk?skSig(sk):'?');
    if(f.type==='revolve')s+='|ax'+JSON.stringify(f.axis||null)+'|an'+(+f.angle||360);
    // Congés 2D et rims rattachés à CETTE extrusion (ils modifient son prisme)
    (doc.features||[]).forEach(x=>{
      if(x.type!=='fillet'||x.target!==f.id||x.visible===false)return;
      s+=';fill'+(+x.radius||0)+(x.rimTop?1:0)+(x.rimBot?1:0)+JSON.stringify(x.rims||null);
    });
  }else if(f.type==='xfillet'){
    // Le RAYON et l'ANCRE font partie de la géométrie : sans eux, changer le rayon d'un
    // congé laissait la signature inchangée et le point de contrôle réappliquait l'ancien
    // solide (le congé nouveau n'apparaissait pas). `pos`/`len` sont rafraîchis par
    // occApplyXFillets à chaque appariage réussi, donc ils décrivent l'arête réellement
    // résolue ; l'ancre décrit le ciblage (même position, arête voisine possible).
    // tangent (chaîne déduite à chaque rejeu) et seed (arête germe) changent la GÉOMÉTRIE
    // appliquée : les mettre dans la signature force le cache à rejouer quand on décoche
    // « arêtes tangentes » ou qu'on change de germe — sinon le solide périmé persiste.
    // V0.11.19 : mode du chanfrein (deux distances / angle / inversion) = géométrie aussi.
    // V1.3.10 : congé 3 faces — faces du milieu (sans leur nom, ajouté au rejeu)
    if(f.mode3f)s+='|3f'+JSON.stringify((f.f3||[]).map(r=>{const k=[r.pos,r.n||null,r.dim||null,r.st||null,r.anchor||null];if(r.alt)k.push(r.alt);return k;}));
    s+='|'+(f.chamfer?1:0)+'|'+(f.chamfer?xChamKey(xChamOpts(f)):'')+'|'+(f.tangent?1:0)+(f.droit?'d':'')+'|'+((f.edges||[]).map(e=>
      // 2026-10-16-008 : position d'ORIGINE figée (pos0) et non le relevé pos/len rafraîchi à
      // chaque appariement — sinon la signature changeait APRÈS chaque rejeu (point de contrôle
      // jamais retrouvé). Un changement en amont change déjà le préfixe : aucune fraîcheur perdue.
      (+e.r||0)+(e.seed?'s':'')+(Array.isArray(e.fn)?'n'+e.fn.map(x=>(+x).toFixed(2)).join(','):'')+'@'+(e.pos0||e.pos||[]).map(x=>(+x).toFixed(3)).join(',')
      +((e.anchor)?('#'+e.anchor.t+(e.anchor.sk||'')+(e.anchor.id||'')+'z'+(e.anchor.z||0)+'s'+(e.anchor.side||0)+'d'+(e.anchor.dist||0)+'f'+(e.anchor.far||0)):'')).join(';'));
  }else if(f.type==='combine'){
    // mode + historique COMPLET des corps outils jusqu'à la combinaison
    s+='|'+(f.mode||'union')+'|'+(f.keep?1:0)+'|'+(f.tools||[]).map(t=>t+':'+occCombinePrefix(f,t).map(featSig).join(',')).join('/');
  }else if(f.type==='xmove'){
    // La DISTANCE fait partie de la géométrie, et la face visée par sa référence durable
    // (centre + normale + dimensions) : sans elle, changer la distance d'un déplacement
    // laisserait la signature inchangée et le point de contrôle réappliquerait l'ancien.
    s+='|d'+(+f.dist||0)+'@'+JSON.stringify(mvRefs(f).map(r=>r.st&&!r.n?[r.pos,r.st,r.dim]:[r.pos,r.n,r.dim]))+(f.tangent?'|t':'');
  }else if(f.type==='bmove'){
    // Déplacer un corps : ses étapes (translations, rotations, point à point) font la géométrie
    s+='|'+JSON.stringify(f.steps||[]);
  }else if(f.type==='bscale'||f.type==='bcopy'){ // bcopy = copie sans échelle (85-copier-corps)
    // Échelle : centre, facteur(s) et, en copie, l'historique du corps source (comme xsplit)
    s+='|'+JSON.stringify([f.o||[0,0,0],bsFactors(f),f.copy?1:0]);
    if(f.type==='bcopy')s+=bcSig(f); // symétrie 1 ou 2 plans, union (85-copier-corps) ; vide en copie simple
    if(occSplitNewBody(f))s+='|src:'+occCombinePrefix(f,occBodyOfFeat(f)).map(featSig).join(',');
  }else if(f.type==='bmirror'){
    s+='|'+bmirPlane(f);
  }else if(f.type==='xdelface'){
    s+='|'+((f.faces||[]).map(r=>JSON.stringify([r.pos,r.n||r.st,r.dim])).join(';'));
  }else if(f.type==='xsplit'){
    // Plan RÉSOLU (un plan de construction peut bouger sans que la fonction change) et,
    // pour le corps neuf, l'historique du corps source jusqu'à la scission (comme combine).
    const P=splitPlaneOf(f);
    s+='|'+P.o.map(v=>(+v).toFixed(4)).join(',')+'/'+P.n.map(v=>(+v).toFixed(6)).join(',');
    if(occSplitNewBody(f))s+='|src:'+occCombinePrefix(f,occBodyOfFeat(f)).map(featSig).join(',');
  }else if(f.type==='xdraft'){
    // L'ANGLE fait partie de la géométrie, ainsi que la face de référence (plan neutre)
    // et les faces visées (références durables pos/n/dim). Sans elles, changer l'angle
    // laissait la signature inchangée et le point de contrôle réappliquait l'ancien
    // solide — la dépouille semblait « valide » mais restait invisible (Pièce 7).
    const q=r=>r?((r.pos||[]).map(v=>(+v).toFixed(2)).join(',')+'/'+(r.n||[]).map(v=>(+v).toFixed(3)).join(',')+'/'+(r.dim||[]).map(v=>(+v).toFixed(2)).join(',')):'?';
    s+='|a'+draftAngleEff(f)+'@'+q(f.ref)+'|'+((f.faces||[]).map(q).join(';')); // V0.11.19 : angle signé + flip
  }else if(f.type==='xshell'){
    // L'ÉPAISSEUR et les faces RETIRÉES (ouvertures) font partie de la géométrie :
    // sans elles le cache réappliquerait l'ancien évidage après un changement.
    const q=r=>r?((r.pos||[]).map(v=>(+v).toFixed(2)).join(',')+'/'+(r.n||[]).map(v=>(+v).toFixed(3)).join(',')+'/'+(r.dim||[]).map(v=>(+v).toFixed(2)).join(',')):'?';
    s+='|t'+(+f.thick||0)+'|'+((f.faces||[]).map(q).join(';'));
    if(f.kind==='tole')s+='|tole'+tolSig(f);
    if(f.kind==='souffle')s+='|souffle'+soufSig(f); // distance, creux enjambés, sens, bloc plein, pas
  }else if(f.type==='repeat'){
    s+='|'+(f.base||[]).join(',')+'|'+(+f.copies||1)+'|'+(+f.dist||0)+'|'+(+f.angle||0)+'|'+(f.axis||f.plane||'')+'|'+JSON.stringify(f.planeN||null)+'|'+(f.plane2||'')+'|'+JSON.stringify(f.planeN2||null)
      +'|'+JSON.stringify(f.dir||null)+'|'+(f.lin2?[f.axis2,JSON.stringify(f.dir2||null),+f.copies2||1,+f.dist2||0].join(','):'')+(f.mlin?'|ml'+(f.plane||''):''); // 2ᵉ direction (grille) ; symétrie + linéaire
  }
  // Filet (2026-10-02-011) : la fonction ENTIÈRE entre dans la signature — toute
  // propriété, connue ou future, invalide le suffixe dès qu'elle bouge, donc jamais
  // de solide périmé réutilisé si un champ se rajoute au moteur. Exclus :
  // _mesh/_m (état dérivé vivant, non géométrique — _mesh est une référence THREE
  // non sérialisable), name/open (affichage pur : replier un nœud ou renommer ne
  // change pas le solide et invaliderait tout). _calc : suppression au worker (21), état
  // dérivé lui aussi — dans la clé, la réponse du worker ne serait jamais retrouvée. _rate (V0.77.0) :
  // bilan des arêtes non faites d'un congé, résultat du calcul : mémorisé avec le point de contrôle.
  // V0.16.0 : congé exact — le relevé pos/len, rafraîchi à chaque appariement (bruit ~1e-9),
  // est exclu du filet quand pos0 le fige : il y rentrait par la fonction entière et changeait la
  // clé après chaque rejeu (point de contrôle raté, tout l'aval rejoué sans changement).
  const jf={};for(const k in f){if(k==='name'||k==='open'||k==='_m'||k==='_mesh'||k==='_calc'||k==='_rate'||k==='_perdues')continue;jf[k]=f[k];} // _perdues : faces non retrouvées (bilan du calcul, comme _m)
  if(f.type==='xfillet'&&Array.isArray(f.edges))jf.edges=f.edges.map(e=>{if(!e||typeof e!=='object')return e;const q=Object.assign({},e);if(q.pos0)delete q.pos;delete q.len;return q;});
  s+='|j'+JSON.stringify(jf,nomsSansCles);
  return s;
}
/* V1.7.39 (Fred, 09/12, Carter Droit : « beaucoup trop long comme réaction » ; « il faut trouver LA solution ») :
   l'aperçu d'un congé ou d'un chanfrein (80) calcule la fonction avec le MÊME code que le rejeu (occApplyXFillets
   + noms), sur le même point de contrôle d'entrée ; son résultat est gardé ici. À la validation, le rejeu le reprend
   s'il s'agit exactement de la même fonction sur la même entrée (clé du point de contrôle + réglages, sans
   identifiant ni noms). Une seule place ; la moindre différence = calcul normal. */
let occApercuMemo=null; // {cle, shape, warnings, champs}
let occApercuEnCours=false; // calcul d'aperçu : un refus n'est pas suivi de la recherche d'un rayon qui passe (20-60)
// V1.35.1 : le congé validé était différent selon le chemin. L'aperçu d'une grosse pièce prend un raccourci (20-60 :
// une seule passe, plaque de jonction gardée) ; son résultat était repris à « OK » et par les rejeux de fond, alors
// que le rejeu direct pose des bouts nets (V1.7.35). Remède : ce résultat-là est marqué « rapide » et n'est plus
// repris ; un calcul fait à part POUR le rejeu (rejeu de fond, 21) ne prend pas le raccourci.
let occApercuPourRejeu=false;
function occApercuCanon(v){
  if(Array.isArray(v))return v.map(occApercuCanon);
  if(v&&typeof v==='object'){const o={};Object.keys(v).sort().forEach(k=>{o[k]=occApercuCanon(v[k]);});return o;}
  return v;
}
function occApercuSig(f){
  const jf={};for(const k in f){if(k==='id'||k==='name'||k==='open'||k[0]==='_')continue;jf[k]=f[k];}
  if(Array.isArray(f.edges))jf.edges=f.edges.map(e=>{if(!e||typeof e!=='object')return e;const q=Object.assign({},e);delete q.name;delete q.len;if(q.pos0)delete q.pos;return q;});
  return JSON.stringify(occApercuCanon(JSON.parse(JSON.stringify(jf,nomsSansCles))));
}
function occApercuOublie(){if(occApercuMemo){try{occApercuMemo.shape.delete();}catch(e){}occApercuMemo=null;}}
const OCC_APERCU_CHAMPS=['_m','_miss','_err','_adj','_rate'];
function occApercuChamps(f){
  // ce que le calcul écrit sur la fonction (arêtes recalées, ancres, noms, bilans)
  // V1.35.1 : le nom de l'arête (se.nom, 20-60) n'était pas rapporté : un congé validé après son aperçu restait
  // sans référence durable et se cherchait par ancre et position, comme dans un vieux document. Il revient ici.
  const c={edges:(f.edges||[]).map(e=>e?JSON.parse(JSON.stringify({pos:e.pos,len:e.len,anchor:e.anchor,nom:e.nom})):null)};
  OCC_APERCU_CHAMPS.forEach(k=>{if(f[k]!==undefined)c[k]=JSON.parse(JSON.stringify(f[k]));});
  return c;
}
function occApercuPoseChamps(f,c){
  (f.edges||[]).forEach((e,i)=>{const q=c.edges[i];if(e&&q)['pos','len','anchor','nom'].forEach(k=>{if(q[k]!==undefined&&q[k]!==null)e[k]=JSON.parse(JSON.stringify(q[k]));});});
  OCC_APERCU_CHAMPS.forEach(k=>{if(c[k]!==undefined)f[k]=JSON.parse(JSON.stringify(c[k]));else delete f[k];});
}
function occApercuCalcule(cleEntree,f,pourRejeu){
  // f (hors document) calculée comme au rejeu, depuis le point de contrôle cleEntree.
  // → {shape (à libérer par l'appelant) | null, warnings, err} ; null : pas de point de contrôle, calcul impossible
  // pourRejeu (V1.35.1) : résultat destiné à être repris par un rejeu de fond → calcul complet, sans raccourci
  const ck=cleEntree?occCkGet(cleEntree):null;if(!ck)return null;
  const cle=cleEntree+'§'+occApercuSig(f);
  if(occApercuMemo&&occApercuMemo.cle===cle&&!(pourRejeu&&occApercuMemo.rapide)){const g=occShapeCopy(occApercuMemo.shape);if(g)return {shape:g,warnings:occApercuMemo.warnings.slice(),err:null};}
  const pertes=NOMS_PERTES;NOMS_PERTES=[];
  let r=null,cp=null;
  try{
    cp=nomsPartage(ck,occShapeCopy(ck));if(!cp)return null;
    occApercuEnCours=true;occApercuPourRejeu=!!pourRejeu;
    try{r=occApplyXFillets(cp,[f]);}finally{occApercuEnCours=false;occApercuPourRejeu=false;}
    if(!r||!r.shape||r.shape===cp){return {shape:null,warnings:(r&&r.warnings)||[],err:f._err||null};}
    // V1.7.40 : les noms qui manquent sont complétés à la reprise (OK), pas pendant l'aperçu (0,75 s sur Carter Droit)
    // noms perdus pendant le calcul : le rejeu les dira, rien n'est gardé
    if(!NOMS_PERTES.length){occApercuOublie();const g=nomsPartage(r.shape,occShapeCopy(r.shape));if(g){occApercuMemo={cle,shape:g,warnings:r.warnings.slice(),champs:occApercuChamps(f)};if(r.rapide)occApercuMemo.rapide=true;}}
    return {shape:r.shape,warnings:r.warnings,err:null};
  }catch(e){return null;}
  finally{NOMS_PERTES=pertes;if(cp&&(!r||r.shape===cp)){try{cp.delete();}catch(e){}}}
}
function occCkGet(key){
  // V0.95.10 : un point de contrôle RELU remonte en fin de file (le plus frais). Avant, seule l'écriture le
  // rafraîchissait : les étapes du début de la timeline, relues à chaque rejeu mais jamais réécrites, étaient
  // les plus anciennes de la file et partaient les premières dès que quelques modifications avaient ajouté
  // leurs variantes. Plaque SIRAP-14-003 (109 fonctions) : après 3 modifications, toute la pièce était
  // recalculée depuis le début (14,6 s au lieu de 6,3 s pour la même modification).
  for(let i=occCk.length-1;i>=0;i--)if(occCk[i].key===key){
    const c=occCk[i];
    if(i<occCk.length-1){occCk.splice(i,1);occCk.push(c);}
    return c.shape;
  }
  return null;
}
function occCkPut(key,mkShape){
  // Mode frais (2026-10-02-014) : le rejeu principal (pass 0) ne MÉMORISE rien —
  // fraîcheur absolue et copie BRep (1 à 4 ms) économisée à chaque fonction. Seules
  // les passes de projection imbriquées (rebuild(pass>=1)) posent leurs points de
  // contrôle : elles rejouent un préfixe déjà stabilisé par le rejeu courant.
  if(freshHard&&!(occProjPass>=1))return;
  const mk=(typeof mkShape==='function')?mkShape:null;
  const i=occCk.findIndex(c=>c.key===key);
  if(i>=0){
    // Déjà mémorisé : on GARDE l'existant, on remonte sa fraîcheur (fin de file = à évacuer
    // en dernier). (Ne comparer qu'à la dernière clé laissait les doublons gonfler la file
    // et évacuer les vrais points de contrôle.) La copie n'est même plus fabriquée.
    const old=occCk[i];occCk.splice(i,1);occCk.push(old);
    if(!mk&&mkShape){try{mkShape.delete();}catch(e){}}
    return;
  }
  const shape=mk?mk():mkShape;
  if(!shape)return;
  occCk.push({key,shape});
  while(occCk.length>occCkMax()){const old=occCk.shift();try{old.shape.delete();}catch(e){}delete occCkEdges[old.key];}
}
// V0.23.26 : occPrefixTap(bid,f,solide) — observateur du rejeu (occFaceCreator, 90) : appelé après
// CHAQUE fonction du rejeu de premier niveau (pas celui d'un corps outil de combinaison), solide
// accumulé à ce point de la timeline, prêté (ne pas le garder ni le libérer).
let occPrefixTap=null,occReplayNest=0;
function occReplayBody(bid,list){
  occReplayNest++;
  try{return occReplayBodyIn(bid,list);}finally{occReplayNest--;}
}
// V0.42.0 : le rejeu est un GÉNÉRATEUR qui rend la main avant chaque fonction ({bid,fs}).
// La voie synchrone (occReplayBodyIn, occFinalShape) le vide d'une traite : même code, même
// ordre, même résultat. La régénération avec barre de progression (31) le vide par tranches.
function occDrain(g){for(;;){const r=g.next();if(r.done)return r.value;}}
function* occNestGen(g){
  // occReplayNest +1 SEULEMENT pendant que le rejeu du corps calcule (pas pendant qu'il attend
  // entre deux tranches : un rejeu synchrone glissé dans l'intervalle reste de premier niveau).
  for(;;){
    let r;occReplayNest++;
    try{r=g.next();}finally{occReplayNest--;}
    if(r.done)return r.value;
    yield r.value;
  }
}
function occReplayBodyIn(bid,list){return occDrain(occReplayBodyGen(bid,list));}
// V0.89.5 : les fantômes (maillage des outils de découpe, montrés à la sélection) ne servent qu'au rejeu
// d'AFFICHAGE (occRebuild). Les rejeux partiels des plans de construction, des projections et des références
// d'esquisse les maillaient aussi, à chaque fois, pour les jeter (barquette d'exemple : 17 ms par rejeu).
let occFantomesVoulus=false;
// Maillage d'un fantôme gardé par la clé de son outil (la même que occToolCk : mêmes entrées, même outil) :
// il était refait à chaque reconstruction, même sans changement (Perçages : ~35 ms). Une copie est rendue,
// l'original reste ici. Jeté avec les points de contrôle.
let occFantomeMemo=new Map();
function occFantomeGeo(key,mk){
  if(freshHard&&!(occProjPass>=1))return mk();
  const m=occFantomeMemo.get(key);
  if(m){try{const c=m.clone();if(c&&c.attributes&&c.attributes.position){occFantomeMemo.delete(key);occFantomeMemo.set(key,m);return c;}}catch(e){}}
  const g=mk();
  try{const c=g&&g.clone();if(c&&c.attributes&&c.attributes.position&&c.attributes.position.count>0){occFantomeMemo.set(key,c);
    while(occFantomeMemo.size>Math.max(60,2*occCkMax())){const k=occFantomeMemo.keys().next().value;const o=occFantomeMemo.get(k);occFantomeMemo.delete(k);try{o.dispose&&o.dispose();}catch(e){}}}}catch(e){}
  return g;
}
// V0.89.5 : étape gardée EMPRUNTÉE — nouvelle poignée sur le même solide que le point de contrôle (aucune
// géométrie copiée, quelques microsecondes), avec ses noms. La libérer ne touche pas au point de contrôle ;
// s'il est évincé entre-temps, la poignée garde le solide en vie. Marquée : occReplayBodyGen en fait une vraie
// copie avant de s'en servir.
const occEmprunts=new WeakSet();
// types de fonction qui ont une branche dans le rejeu d'un corps (les autres ne lisent pas le solide)
const OCC_TYPES_REJEU={xfillet:1,xmove:1,xdelface:1,bmove:1,bscale:1,bcopy:1,bmirror:1,xsplit:1,xdraft:1,xshell:1,xthread:1,gear:1,import:1,combine:1,extrude:1,revolve:1,sweep:1,loft:1,maille:1,hole:1};
function occCkPrise(ck){
  if(!ck)return null;
  try{
    const h=ck.Oriented(ck.Orientation_1?ck.Orientation_1():ck.Orientation());
    if(h&&!h.IsNull()){occEmprunts.add(h);/* V1.7.57 : même solide, mêmes arêtes et empreintes */try{OCC_COPIE_DE.set(h,OCC_COPIE_DE.get(ck)||ck);}catch(e){}return nomsPartage(ck,h);}
    try{if(h)h.delete();}catch(e){}
  }catch(e){}
  return occShapeCopy(ck);
}
function* occReplayBodyGen(bid,list){
  // Rejeu ISOLÉ d'un corps : mêmes règles que l'ancien rejeu global (ordre timeline,
  // Fuse/Cut, congés/déplacements/dépouilles/coques entrelacés, cache par points de
  // contrôle), mais l'accumulateur ne voit QUE les fonctions du corps — une découpe du
  // corps A ne retire jamais de matière au corps B (Fusion). Les clés de cache sont
  // préfixées du corps : deux corps aux signatures identiques ne se partagent rien.
  const bin=[],itemShapes=[],imports=[];let result=null;const msgs=[],ghostShapes=[];
  // V1.7.54 : plus la fonction en cours d'édition (occSkipFeat), absente de la liste donc des signatures : rouvrir un
  // congé oubliait tous les points de contrôle et refaisait la pièce entière (Carter Droit : 10 s d'écran figé).
  let ckKey=asmCkPrefix()+bid+'||'; // signature cumulée du préfixe — SANS marqueur upto :
  // ALL et UPn parcourent les MÊMES préfixes cumulatifs ; un marqueur dans la clé privait
  // les projections (upto<n) de tous les points de contrôle posés par le rejeu complet.
  const items=[]; // extrudes réussies, dans l'ordre (affichage nA/nC)
  const threads=[]; // V0.21.19 : filets modélisés (vides filetés), creusés en fin de rejeu
  // Un import SEUL reste affiché comme avant (son mesh, son nom dans Pièces) ;
  // dès qu'AU MOINS une autre fonction coexiste dans le corps, il entre dans la
  // chaîne exacte et devient le volume à unir / soustraire.
  // Outil de face ouvert sur un STEP seul (occStepForce) : il entre aussi dans la chaîne.
  const importSeul=!occStepForce&&!list.some(f=>f&&f.type!=='import');
  // V0.89.5 : ÉTAPES GARDÉES EMPRUNTÉES. Chaque étape reprise d'un point de contrôle en faisait une copie
  // entière, jetée dès l'étape suivante si elle était reprise aussi : n copies du solide pour un rejeu sans
  // changement, et autant avant la fonction modifiée (barquette d'exemple : 41 ms sur 97). L'étape reprise est
  // maintenant une simple poignée sur le solide gardé (occCkPrise) ; la vraie copie n'est faite (aMoi) qu'au
  // moment où une étape S'EN SERT : étape à calculer, outil à construire, filetage, observateur, fin du corps.
  // Le solide gardé n'est donc jamais passé à une opération du noyau, exactement comme avant.
  const aMoi=()=>{
    if(!result||!occEmprunts.has(result))return;
    const c=occShapeCopy(result);
    if(c){try{result.delete();}catch(e){}result=c;}
    else occEmprunts.delete(result); // copie impossible : gardé tel quel (comme une étape sans point de contrôle)
  };
  const outilDe=(f,cle)=>{ // solide d'une extrusion, révolution, balayage ou perçage (gardé, occToolCk)
    let r=occToolCkGet(cle);
    if(!r){r=(f.type==='revolve')?occShapeOfRevolve(f):(f.type==='sweep'?occShapeOfSweep(f):f.type==='loft'?occShapeOfLoft(f):f.type==='maille'?occShapeOfMaille(f):(f.type==='hole'?occShapeOfHole(f):occShapeOfExtrude(f)));occToolCkPut(cle,r);}
    return r;
  };
  let suiteF=null; // fin d'une étape, à jouer par tranches (rejeu de fond)
  const step=f=>{
    const ckPre=ckKey; // clé du solide d'entrée de cette fonction (worker de suppression, 21)
    ckKey+=featSig(f)+';';
    // fonctions sans branche ci-dessous (répétition, retrait de corps…) : le solide n'est pas lu, pas de copie
    // idem pour une échelle / copie « nouveau corps » rejouée dans le corps SOURCE (elle n'y fait rien)
    const ailleurs=(f.type==='bscale'||f.type==='bcopy')&&(()=>{const nbs=occNewBodies(f);return !!nbs[0]&&nbs.indexOf(bid)<0;})();
    if(result&&occEmprunts.has(result)&&OCC_TYPES_REJEU[f.type]&&!ailleurs){const outil=f.type==='extrude'||f.type==='revolve'||f.type==='sweep'||f.type==='loft'||f.type==='maille'||f.type==='hole';
      if(!occCkGet(ckKey)||(outil&&!occToolCk.has(ckKey)))aMoi();}
    if(f.type==='xfillet'){
      if(!result){msgs.push(`${f.name} : aucun volume à congédier — ignoré`);return;}
      // Préfixe inchangé : ce congé exact est déjà appliqué dans la copie mémorisée —
      // solide ET avertissements réutilisés sans rejouer l'opération (6 congés ≈ 30 ms/pièce).
      const ckX=occCkGet(ckKey);
      const cpX=occCkPrise(ckX);
      if(cpX){
        try{result.delete();}catch(e){}result=cpX;
        const w=occCkWarn[ckKey];if(w&&w.length)msgs.push(...w.map(x=>`${f.name} : ${x}`));
        const sv=occCkEdges[ckKey];
        // V1.35.1 : le nom de l'arête revient aussi (seulement s'il manque, comme au calcul) — dans le navigateur le
        // congé est calculé sur une copie du document (recalcul de fond, 31) et le vrai document ne passe qu'ici
        if(sv&&Array.isArray(f.edges)&&sv.length===f.edges.length)f.edges.forEach((e,i)=>{if(e&&sv[i]){if(sv[i].pos)e.pos=sv[i].pos.slice();if(sv[i].len!=null)e.len=sv[i].len;if(sv[i].nom&&!e.nom)e.nom=sv[i].nom;}});
        if(sv&&sv.rate)f._rate=JSON.parse(JSON.stringify(sv.rate));else delete f._rate;
        return;
      }
      // V1.7.39 : même fonction, même entrée que l'aperçu qui vient d'être montré → son résultat
      const cA=ckPre+'§'+occApercuSig(f);
      // V1.35.1 : un aperçu « rapide » (plaque gardée, bouts nets non essayés) n'est pas repris : calcul complet
      const mA=occApercuMemo&&occApercuMemo.cle===cA&&!occApercuMemo.rapide?occApercuMemo:typeof apWkFondPrend==='function'?apWkFondPrend(cA):null; // V1.7.48 : ou calculé à part pour ce rejeu de fond
      const snapX=nomsInstantane(result); // reprise NURBS : pas d'historique du noyau
      let r;
      if(mA){if(mA===occApercuMemo)occApercuMemo=null;occApercuPoseChamps(f,mA.champs);try{result.delete();}catch(e){}r={shape:mA.shape,warnings:mA.warnings};}
      else{
        // V1.7.54 : le congé part d'une COPIE du solide de l'étape d'avant, comme dans le worker et comme en édition
        // (point de contrôle copié). Sur le solide brut, le noyau peut rendre un autre congé (Carter Droit, rejeu
        // complet sans worker : 1 976 faces au lieu de 1 986) : la pièce dépendait du chemin de calcul.
        const c=occShapeCopy(result);if(c&&c!==result){try{result.delete();}catch(e){}result=c;}
        r=occApplyXFillets(result,[f]);
      }
      // V0.89.2 : une arête sans ancre (copie de répétition dont la source est ancrée hors de la
      // répétition) reçoit la sienne PENDANT ce calcul : l'empreinte du congé change. Le point de
      // contrôle est rangé sous l'empreinte d'après, celle que le rejeu suivant recalculera — sinon
      // il ne le retrouvait pas et refaisait ce congé et tout l'aval pour le même résultat
      // (barquette d'exemple : 1,9 s au lieu de 0,07 s au rejeu qui suit une ouverture).
      {const sigX=ckPre+featSig(f)+';';if(sigX!==ckKey)ckKey=sigX;}
      result=r.shape;msgs.push(...r.warnings.map(w=>`${f.name} : ${w}`));
      const finX=()=>{
        if(r.warnings.length)occCkWarn[ckKey]=r.warnings.slice();else delete occCkWarn[ckKey];
        occCkEdges[ckKey]=(f.edges||[]).map(e=>e?{pos:Array.isArray(e.pos)?e.pos.slice():null,len:e.len!=null?e.len:null,nom:e.nom||null}:null); // V1.35.1 : nom
        if(f._rate)occCkEdges[ckKey].rate=JSON.parse(JSON.stringify(f._rate));
        occCkPut(ckKey,()=>occShapeCopy(result));
      };
      // V1.7.54 : rejeu de fond — noms des faces redonnés par tranches (0,75 s sur Carter Droit)
      if(typeof apWkFondOk!=='undefined'&&apWkFondOk){suiteF=function*(){yield* nomsCompleterGen(result,null,snapX);yield;finX();};return;}
      nomsCompleter(result,null,snapX);
      finX();
      return;
    }
    if(f.type==='xmove'||f.type==='xdelface'||f.type==='bmove'){
      if(!result){msgs.push(`${f.name} : aucun volume à `+(f.type==='bmove'?'déplacer':'déformer')+` — ignoré`);return;}
      // V0.99.65 : faces de la suppression, allumées quand la fonction est sélectionnée (comme l'outil d'une découpe)
      if(f.type==='xdelface'&&occFantomesVoulus){
        try{const gg=occFantomeGeo(ckKey+'|faces',()=>occDelFacesGeo(result,f));if(gg)ghostShapes.push({geo:gg,orphan:false,fid:f.id,col:0xff9f0a});}catch(e){}
      }
      const ckM=occCkGet(ckKey);
      const cpM=occCkPrise(ckM);
      if(cpM){
        try{result.delete();}catch(e){}result=cpM;
        const w=occCkWarn[ckKey];if(w&&w.length)msgs.push(...w.map(x=>`${f.name} : ${x}`));
        // V0.99.65 : suppression reprise du point de contrôle (après la réponse du worker) : plus « ⏳ », bilan rendu
        if(f.type==='xdelface'){delete f._calc;const m=occCkDelM[ckKey];if(m)f._m=Object.assign({},m);}
        return;
      }
      // suppression (dans le worker), décalage : pas d'historique. V1.7.16 : photo de la suppression prise seulement
      // quand son résultat est là (pas pendant qu'elle part au worker : 8 s d'écran figé pour rien sur Carter Droit)
      let snapM=f.type==='xmove'?nomsInstantane(result):null;
      const r=f.type==='xmove'?occApplyMoveFace(result,f):f.type==='bmove'?occApplyBodyMove(result,f):occApplyDeleteFaces(result,f,ckKey,ckPre,()=>{snapM=nomsInstantane(result);}); // bmove : 85-deplacer-corps
      const finM=()=>{
        if(r.warnings.length)occCkWarn[ckKey]=r.warnings.slice();else delete occCkWarn[ckKey];
        if(f.type==='xdelface'&&f._m)occCkDelM[ckKey]=Object.assign({},f._m);
        occCkPut(ckKey,()=>occShapeCopy(result));
      };
      if(!r.pending&&snapM){
        // V1.7.52 : rejeu de fond — la main est rendue pendant que les faces reprennent leurs noms (0,6 à 0,9 s)
        if(typeof apWkFondOk!=='undefined'&&apWkFondOk){
          result=r.shape;msgs.push(...r.warnings.map(w=>`${f.name} : ${w}`));
          const snap=snapM;suiteF=function*(){yield* nomsCompleterGen(result,null,snap);yield;finM();};
          return;
        }
        nomsCompleter(r.shape,null,snapM);
      }
      result=r.shape;msgs.push(...r.warnings.map(w=>`${f.name} : ${w}`));
      // Suppression partie au worker : corps affiché SANS elle, et rien de mémorisé en aval
      // sous une clé qui la supposerait faite (même marque que le STEP en cours de restauration).
      if(r.pending){ckKey+=DEL_WK_MARK+f.id+';';return;}
      finM();
      return;
    }
    if(f.type==='bscale'||f.type==='bcopy'){ // bcopy : copie de corps (85-copier-corps), facteur 1
      // Échelle (85-echelle-corps) : corps modifié sur place, ou — « Nouveau corps » — copie
      // du corps source mise à l'échelle dans le corps neuf (le source n'est pas touché).
      const nbs=occNewBodies(f),nb=nbs[0]||null;
      if(nb&&nbs.indexOf(bid)<0)return;
      const neuf=nbs.indexOf(bid)>=0;
      const ckS=occCkGet(ckKey);
      const cpS=occCkPrise(ckS);
      if(cpS){
        if(result)try{result.delete();}catch(e){}result=cpS;
        const w=occCkWarn[ckKey];if(w&&w.length)msgs.push(...w.map(x=>f.name+' : '+x));
        return;
      }
      let src=result;
      if(neuf){
        if(result){msgs.push(f.name+' : fonctions du corps neuf placées avant '+(f.type==='bcopy'?'la copie':'l’échelle')+' — ignorées');try{result.delete();}catch(e){}result=null;}
        try{src=occCombineTool(f,occBodyOfFeat(f),bin);}catch(err){src=null;msgs.push(f.name+' : corps source illisible ('+err.message+')');}
      }
      if(!src){msgs.push(f.name+' : aucun volume à '+(f.type==='bcopy'?'copier':'mettre à l’échelle')+' — ignoré');return;}
      const r=f.type==='bcopy'?occApplyBodyCopy(src,f,nbs.indexOf(bid)):occApplyBodyScale(src,f);
      result=r.shape;msgs.push(...r.warnings.map(w=>f.name+' : '+w));
      if(r.warnings.length)occCkWarn[ckKey]=r.warnings.slice();else delete occCkWarn[ckKey];
      if(result)occCkPut(ckKey,()=>occShapeCopy(result));
      return;
    }
    if(f.type==='bmirror'){
      // Symétrie du corps (85-symetrie-corps) : le corps tel qu'il est ici, réuni à son miroir
      const ckM=occCkGet(ckKey);
      const cpM=occCkPrise(ckM);
      if(cpM){
        if(result)try{result.delete();}catch(e){}result=cpM;
        const w=occCkWarn[ckKey];if(w&&w.length)msgs.push(...w.map(x=>f.name+' : '+x));
        return;
      }
      if(!result){msgs.push(f.name+' : aucun volume à copier — ignoré');return;}
      const r=occApplyBodyMirror(result,f);
      result=r.shape;msgs.push(...r.warnings.map(w=>f.name+' : '+w));
      if(r.warnings.length)occCkWarn[ckKey]=r.warnings.slice();else delete occCkWarn[ckKey];
      if(result)occCkPut(ckKey,()=>occShapeCopy(result));
      return;
    }
    if(f.type==='xsplit'){
      // Scinder : côté gardé dans le corps de la fonction ; en tête du corps NEUF (mode
      // corps), l'autre côté du corps source tel qu'il est à cet endroit de la timeline.
      const neuf=occSplitNewBody(f)===bid;
      const ckP=occCkGet(ckKey);
      const cpP=occCkPrise(ckP);
      if(cpP){
        if(result)try{result.delete();}catch(e){}result=cpP;
        const w=occCkWarn[ckKey];if(w&&w.length)msgs.push(...w.map(x=>`${f.name} : ${x}`));
        return;
      }
      let src=result;
      if(neuf){
        if(result){msgs.push(`${f.name} : fonctions du corps neuf placées avant la scission — ignorées`);try{result.delete();}catch(e){}result=null;}
        try{src=occCombineTool(f,occBodyOfFeat(f),bin);}catch(err){src=null;msgs.push(`${f.name} : corps source illisible (${err.message})`);}
      }
      if(!src){if(!neuf)msgs.push(`${f.name} : aucun volume à scinder — ignoré`);return;}
      const r=occApplySplit(src,f,neuf?'pos':'neg');
      result=r.shape;
      const w=neuf?(r.fatal?r.warnings:[]):r.warnings; // le corps d'origine porte déjà les avertissements
      msgs.push(...w.map(x=>`${f.name} : ${x}`));
      if(w.length)occCkWarn[ckKey]=w.slice();else delete occCkWarn[ckKey];
      if(result)occCkPut(ckKey,()=>occShapeCopy(result));
      return;
    }
    if(f.type==='xdraft'){
      // Dépouillage (angle de démoulage) : sans cette branche la fonction était
      // silencieusement SAUTÉE par le `return` générique ci-dessous — l'arbre
      // l'affichait « valide » (4 faces, pas d'erreur) mais le solide restait
      // inchangé (Pièce 7). Même pattern que xmove : cache + warnings.
      if(!result){msgs.push(`${f.name} : aucun volume à dépouiller — ignoré`);return;}
      const ckD=occCkGet(ckKey);
      const cpD=occCkPrise(ckD);
      // alerte « paroi amincie » portée par la fonction (⚠ dans l'arbre, note du panneau),
      // relue aussi depuis le cache : le point de contrôle ne rejoue pas la dépouille
      const minceDe=w=>{const m=(w||[]).find(x=>/amincie|rétréci|se rejoignent/.test(x));if(m)f._thin=m;else delete f._thin;};
      if(cpD){
        try{result.delete();}catch(e){}result=cpD;
        const w=occCkWarn[ckKey];if(w&&w.length)msgs.push(...w.map(x=>`${f.name} : ${x}`));
        minceDe(w);
        return;
      }
      const snapD=nomsInstantane(result);
      const r=occApplyDraft(result,f);
      nomsCompleter(r.shape,null,snapD);
      minceDe(r.warnings);
      result=r.shape;msgs.push(...r.warnings.map(w=>`${f.name} : ${w}`));
      if(r.warnings.length)occCkWarn[ckKey]=r.warnings.slice();else delete occCkWarn[ckKey];
      occCkPut(ckKey,()=>occShapeCopy(result));
      return;
    }
    if(f.type==='xshell'){
      // Coque (évidage paroi mince) : même pattern que dépouillage/déplacement —
      // cache par point de contrôle + warnings. Sans cette branche la fonction
      // serait silencieusement sautée par le `return` générique ci-dessous.
      if(!result){msgs.push(`${f.name} : aucun volume à évider — ignoré`);return;}
      const ckS=occCkGet(ckKey);
      const cpS=occCkPrise(ckS);
      if(cpS){
        try{result.delete();}catch(e){}result=cpS;
        const w=occCkWarn[ckKey];if(w&&w.length)msgs.push(...w.map(x=>`${f.name} : ${x}`));
        return;
      }
      const snapC=nomsInstantane(result); // recette BSpline, réparation : pas d'historique
      const r=occApplyCoque(result,f);
      // V1.35.1 : la tôlerie note sur la fonction ce que son calcul a trouvé (_base, _pieces, _ep, _err) : son empreinte change.
      // Point de contrôle rangé sous l'empreinte d'après, comme les congés (V0.89.2) — sinon le rejeu suivant refaisait la tôlerie
      // et tout l'aval, et un solide repris plus tard pouvait l'être avec les notes d'un autre (déplié sans ses parois).
      {const sigS=ckPre+featSig(f)+';';if(sigS!==ckKey)ckKey=sigS;}
      nomsCompleter(r.shape,null,snapC);
      result=r.shape;msgs.push(...r.warnings.map(w=>`${f.name} : ${w}`));
      if(r.warnings.length)occCkWarn[ckKey]=r.warnings.slice();else delete occCkWarn[ckKey];
      occCkPut(ckKey,()=>occShapeCopy(result));
      return;
    }
    if(f.type==='xthread'){
      // Filetage (76-filetage) : solide inchangé ; le vide fileté (filet modélisé) rejoint ceux
      // des taraudages, creusés en fin de rejeu. Clé = préfixe : résolution mémorisée.
      threadReplayStep(f,result,ckKey,msgs,threads,bid,bin);
      return;
    }
    if(f.type==='gear'){
      // Engrenage (76-engrenage) : solide construit d'après ses réglages, point de contrôle comme les autres
      const ckG=occCkGet(ckKey);
      const cpG=occCkPrise(ckG);
      if(cpG){if(result)try{result.delete();}catch(e){}result=cpG;delete f._err;return;}
      let gs=null;
      try{gs=gearSolid(f,bin);}catch(err){f._err=String(err.message||err);msgs.push(`${f.name} : ${f._err}`);return;}
      delete f._err;
      if(result){const uG=occUnify(occFuse(result,gs));try{result.delete();}catch(e){}try{gs.delete();}catch(e){}result=uG;}
      else result=gs;
      occCkPut(ckKey,()=>occShapeCopy(result));
      return;
    }
    let shape=null;
    if(f.type==='import'){
      // UNI / SOUSTRACTION avec un STEP importé : la voie exacte ne rejouait que
      // extrude/revolve — le STEP n'entraît JAMAIS dans l'accumulateur, donc
      // « Uni » restait deux pièces affichées côte à côte et « Soustraction »
      // tombait dans le vide (« découpe dans le vide — ignorée »).
      if(importSeul)return; // seul : affichage d'origine (mesh + nom du fichier)
      const e=(typeof importGeom!=='undefined')?importGeom.get(f.id):null;
      const bp=e&&e.brep;
      if(!bp){
        // 2026-10-26 : la clé des points de contrôle ne disait pas si le STEP était là. Au
        // rechargement (Ctrl+R), le noyau rejoue AVANT importRestorePending : les points
        // mémorisés SANS le STEP étaient ensuite repris tels quels, une fois le STEP
        // restauré → seule l'opération restait affichée. Marque d'absence dans la clé.
        ckKey+='!'+f.id+';';
        msgs.push(`${f.name} : `+(f.src&&f.src.fmt!=='stl'?'STEP en cours de restauration':'solide exact indisponible (import STL) — combinaison réservée au repli maillage'));
        return;
      }
      // V1.6.16 : import en tête de corps déjà gardé (point de contrôle de cette étape) — repris par une
      // poignée (occCkPrise), comme les autres étapes : plus de copie du STEP ni de noms refaits à chaque
      // rejeu (nha5289602_asm : 0,65 s par rejeu, jetés dès que l'étape suivante est reprise aussi)
      if(!result){const cp0=occCkPrise(occCkGet(ckKey));if(cp0){imports.push(f.id);result=cp0;return;}}
      // V1.8.17 : une pièce du STEP « supprimée temporairement » (f.delOcc) revenait dans le solide dès qu'une
      // fonction suivait l'import (perçage, échelle…) : copie sans elle, les autres faces gardent leur nom
      shape=(f.delOcc&&f.delOcc.length?importRejeuSans(f,bp):null)||occShapeCopy(bp); // COPIE : la table reste propriétaire de son BRep
      if(!shape){msgs.push(`${f.name} : copie exacte impossible — ignoré`);return;}
      if(NOMS_AVANCE.has(bp)&&!nomsDe(shape))NOMS_AVANCE.set(shape,NOMS_AVANCE.get(bp));
      nomsCompleter(shape,f.id,null); // fichier figé : l'ordre géométrique est stable
      imports.push(f.id);
      if(!result){result=shape;occCkPut(ckKey,()=>occShapeCopy(result));return;}
      // Mêmes règles qu'une fonction additive (ci-dessous) : point de contrôle
      // avant de refaire la fusion la plus coûteuse.
      const ckI=occCkGet(ckKey);
      const cpI=occCkPrise(ckI);
      if(cpI){try{result.delete();}catch(e2){}try{shape.delete();}catch(e2){}result=cpI;return;}
      const uI=occUnify(occFuse(result,shape));
      try{result.delete();}catch(e2){}try{shape.delete();}catch(e2){}
      result=uI;
      occCkPut(ckKey,()=>occShapeCopy(result));
      return;
    }
    if(f.type==='combine'){
      if(!result){msgs.push(`${f.name} : corps cible vide — ignoré`);return;}
      const ckB=occCkGet(ckKey);const cpB=occCkPrise(ckB);
      if(cpB){try{result.delete();}catch(e){}result=cpB;return;}
      let r2=result;
      (f.tools||[]).forEach(tb=>{
        if(tb===bid)return;
        let ts=null;try{ts=occCombineTool(f,tb,bin);}catch(err){msgs.push(`${f.name} : corps outil illisible (${err.message})`);}
        if(!ts){msgs.push(`${f.name} : corps outil vide à cet endroit de la timeline`);return;}
        // V0.47.2 : un outil sans solide ne retire rien : on le dit au lieu de ne rien faire en silence
        {const so=occSubShapes(ts,'TopAbs_SOLID');if(!so.length)msgs.push(`${f.name} : le corps outil n’est pas un volume fermé — la combinaison risque de rester sans effet`);occDispose(so);}
        try{
          const n=f.mode==='cut'?occCut(r2,ts):(f.mode==='intersect'?occCommon(r2,ts):occUnify(occFuse(r2,ts)));
          try{r2.delete();}catch(e){}r2=n;
        }catch(err){msgs.push(`${f.name} : ${err.message}`);}
        try{ts.delete();}catch(e){}
      });
      result=r2;
      occCkPut(ckKey,()=>occShapeCopy(result));
      return;
    }
    if(f.type!=='extrude'&&f.type!=='revolve'&&f.type!=='sweep'&&f.type!=='loft'&&f.type!=='maille'&&f.type!=='hole')return; // sweep : 75-balayage ; hole : fonction Perçage (src/76), toujours une découpe
    // Pour une découpe « à travers tout », l'étendue se mesure sur le solide DÉJÀ reconstruit
    // (tout ce qui précède dans la timeline) — jamais sur l'affichage de l'édition précédente.
    occThroughBase=(((f.type==='extrude'&&f.through)||f.type==='hole')&&result)?result:null; // perçage : débouchant / prochaine face
    const xtra=occBodyOfFeat(f)!==bid; // découpe rejouée dans un corps visé en plus : un seul fantôme (celui de son corps)
    try{
      const r=outilDe(f,ckKey);
      if(r.hn&&typeof hnRun!=='undefined')hnRun.set(f.id,r.hn); // perçage normal : trous trouvés, même repris du cache
      bin.push(...r.bins);itemShapes.push(r.shape);
      if(r.thr)threads.push({f,thr:r.thr});
      if(r.warnings.length)msgs.push(...r.warnings.map(w=>`${f.name} : ${w}`));
      shape=r.shape;if(!xtra)items.push({f,shape});
    }catch(err){
      // Isolation : UNE esquisse fautive ne fait plus basculer tout le solide en maillage.
      msgs.push(`${f.name} : exclu de l'exact (${err.message})`);
      try{
        const gl=(f.type==='revolve')?legacyRevolveGeos(f,msgs):(f.type==='sweep'?legacySweepGeos(f,msgs):f.type==='loft'?legacyLoftGeos(f):f.type==='maille'?legacyMailleGeos(f):(f.type==='hole'?legacyHoleGeos(f,msgs):legacyPrismGeos(f,msgs)));
        gl.forEach(g=>ghostShapes.push({geo:g,orphan:true,inexact:f.name,fid:f.id}));
      }catch(e2){msgs.push(`${f.name} : même le maillage échoue (${e2.message})`);}
      return;
    }
    const op=(f.type==='hole')?'cut':(f.op||'add');
    if(op==='cut'){
      // Fantôme tessellé AVANT delete (use-after-delete = crash + repli fantôme).
      // Filet hélicoïdal : le fantôme est un simple aperçu → maillage plus grossier
      // (2× plus rapide), la géométrie exacte et le solide final ne changent pas.
      const ghostGeo=xtra||!occFantomesVoulus?null:(()=>{try{return occFantomeGeo(ckKey,()=>f.type==='hole'?occTessellate(shape,1,0.8):occTessellate(shape,0.5));}catch(e){msgs.push(`${f.name} : outil illisible`);return null;}})();
      if(!result){if(!xtra){msgs.push(`${f.name} : découpe dans le vide — ignorée`);if(ghostGeo)ghostShapes.push({geo:ghostGeo,orphan:true,fid:f.id});}return;}
      if(ghostGeo&&!xtra)ghostShapes.push({geo:ghostGeo,orphan:false,fid:f.id});
      // Préfixe inchangé : le solide accumulé contient DÉJÀ cette découpe → on saute le
      // booléen (le plus coûteux) et on adopte la copie mémorisée.
      const ckC=occCkGet(ckKey);
      const cpC=occCkPrise(ckC);
      if(cpC){try{result.delete();}catch(e){}result=cpC;return;}
      const mC=typeof apWkFondPrend==='function'?apWkFondPrend(ckKey+'§coupe'):null; // V1.7.52 : calculée à part pour ce rejeu de fond
      let c=mC?mC.shape:occUnifyCutSeams((f.type==='hole'?occCutEach:occCut)(result,shape),result,shape); // fond pile sur une face : pas de mini surface
      if(f.type==='extrude'){const c2=occCutSansFaceFine(f,result,c);if(c2){try{c.delete();}catch(e){}c=c2;}} // V0.63.6 : pas de face de quelques microns
      try{result.delete();}catch(e){}try{shape.delete();}catch(e){}
      result=c;
    }else{
      if(!result){result=shape;occCkPut(ckKey,()=>occShapeCopy(result));return;}
      // Préfixe inchangé : la fusion est déjà faite dans la copie mémorisée.
      const ckA=occCkGet(ckKey);
      const cpA=occCkPrise(ckA);
      if(cpA){try{result.delete();}catch(e){}result=cpA;return;}
      // Union additive "Uni" : unification des faces coplanaires (pas de couture au
      // passage d'une fonction à l'autre — face verticale = UNE face, pas 2).
      const u=occSansMiettes(occUnify(occFuse(result,shape)));
      try{result.delete();}catch(e){}try{shape.delete();}catch(e){}
      result=u;
    }
    occCkPut(ckKey,()=>occShapeCopy(result)); // point de contrôle pour le rejeu suivant
  };
  // V0.30.1 : copies CONSÉCUTIVES d'une même répétition (extrusion / perçage, même opération,
  // corps de la fonction) → UN SEUL booléen à outils multiples au lieu de N booléens enchaînés
  // sur une pièce de plus en plus percée (24 perçages : 1,4 s → voir CHANGELOG). Clé du point de
  // contrôle = la même que le rejeu une à une (préfixe cumulé) : rien d'autre ne change en aval.
  // Le moindre souci (outil illisible, composé à étapes, booléen refusé) → rejeu une à une.
  const batchLen=i=>{
    const f=list[i];if(!f||!f.repeatId||!result)return 1;
    const opOf=g=>g.type==='hole'?'cut':g.type==='extrude'?(g.op||'add'):null;
    const op=opOf(f);if(op!=='cut'&&op!=='add')return 1;
    let n=0;
    while(i+n<list.length){const g=list[i+n];if(g.repeatId!==f.repeatId||opOf(g)!==op||occBodyOfFeat(g)!==bid||g.visible===false)break;n++;}
    return n;
  };
  const kidBin=[]; // enfants lus des composés : libérés à la fin du groupe
  const kidsOf=s=>{
    const CP=occt.TopAbs_ShapeEnum.TopAbs_COMPOUND;
    if(s.ShapeType()!==CP)return [s];
    const out=[];const it=new occt.TopoDS_Iterator_2(s,true,true);
    try{for(;it.More();it.Next())out.push(it.Value());}finally{try{it.delete();}catch(e){}}
    kidBin.push(...out);
    if(out.some(k=>k.ShapeType()===CP))return null; // composé à étapes (filet modélisé) : une à une
    return out;
  };
  const batch=run=>{try{return batchIn(run);}finally{occDispose(kidBin);kidBin.length=0;}};
  const batchIn=run=>{
    const keys=[];let key=ckKey;run.forEach(g=>{key+=featSig(g)+';';keys.push(key);});
    if(!occCkGet(key)||keys.some(k=>!occToolCk.has(k)))aMoi(); // V0.89.5 : le lot se sert du solide
    const cut=run[0].type==='hole'||(run[0].op||'add')==='cut';
    const rs=[],tools=[];
    const drop=()=>rs.forEach(r=>{try{r.shape.delete();}catch(e){}occDispose(r.bins);try{if(r.thr)r.thr.delete();}catch(e){}});
    try{
      occThroughBase=cut?result:null; // « à travers tout » : mesuré sur la pièce avant les copies
      for(let k=0;k<run.length;k++){
        const g=run[k];
        let r=occToolCkGet(keys[k]);
        if(!r){r=g.type==='hole'?occShapeOfHole(g):occShapeOfExtrude(g);occToolCkPut(keys[k],r);}
        rs.push(r);
        const kk=kidsOf(r.shape);if(!kk){drop();return false;}
        tools.push(...kk);
      }
    }catch(err){drop();return false;}
    let next=null;const ck=occCkGet(key);
    if(ck)next=occCkPrise(ck);
    if(!next){
      const la=new occt.TopTools_ListOfShape_1(),lt=new occt.TopTools_ListOfShape_1();
      const c=cut?new occt.BRepAlgoAPI_Cut_1():new occt.BRepAlgoAPI_Fuse_1();
      try{
        occAjoute(la,result);tools.forEach(t=>occAjoute(lt,t));
        c.SetArguments(la);c.SetTools(lt);if(cut)c.SetCheckInverted(false);c.Build();
        const s=c.IsDone()?c.Shape():null;
        if(!s||s.IsNull())throw new Error('booléen groupé refusé');
        nomsTransmet([result,...rs.map(r=>r.shape)],c,s); // l'outil entier : ses enfants ne portent pas les noms
        if(cut){const all=occCompoundOf(rs.map(r=>r.shape));next=occUnifyCutSeams(s,result,all);if(rs.length>1)try{all.delete();}catch(e){}}
        else next=occUnify(s);
      }catch(err){drop();return false;}
      finally{try{c.delete();}catch(e){}try{la.delete();}catch(e){}try{lt.delete();}catch(e){}}
    }
    // succès : mêmes traces que le rejeu une à une (fantômes, éléments, filets, avertissements).
    // Fantôme : une extrusion simple (ni « à travers tout », ni « jusqu'à ») copiée est l'outil de
    // sa source déplacé avec son esquisse — maillage du premier recopié par la matrice
    // (repère d'esquisse de la copie × inverse de celui du premier) au lieu d'un maillage noyau
    // par copie (≈ 8 ms chacun). Symétrie (repère indirect) : maillée normalement.
    let g0=null;
    const basisM=g=>{
      const sk=doc.sketches.find(s=>s.id===g.sketchId);if(!sk)return null;
      const b=sketchBasis(sk),M=new THREE.Matrix4().makeBasis(b.u,b.v,b.n);M.setPosition(b.o);
      return M.determinant()>0?M:null;
    };
    run.forEach((g,k)=>{
      const r=rs[k];
      bin.push(...r.bins);itemShapes.push(r.shape);items.push({f:g,shape:r.shape});
      if(r.thr)threads.push({f:g,thr:r.thr});
      if(r.warnings.length)msgs.push(...r.warnings.map(w=>`${g.name} : ${w}`));
      if(!cut||!occFantomesVoulus)return;
      try{
        const M=g.type==='extrude'&&!g.through&&!g.upto&&g._src?basisM(g):null;
        let gg=null;
        if(M&&g0&&g0.src===g._src){gg=g0.geo.clone();gg.applyMatrix4(new THREE.Matrix4().multiplyMatrices(M,g0.inv));}
        else{
          gg=occFantomeGeo(keys[k],()=>g.type==='hole'?occTessellate(r.shape,1,0.8):occTessellate(r.shape,0.5));
          if(M&&gg)g0={geo:gg,inv:M.clone().invert(),src:g._src};
        }
        if(gg)ghostShapes.push({geo:gg,orphan:false,fid:g.id});
      }catch(e){msgs.push(`${g.name} : outil illisible`);}
    });
    try{result.delete();}catch(e){}result=next;ckKey=key;
    if(!ck)occCkPut(ckKey,()=>occShapeCopy(result));
    return true;
  };
  const tap=occPrefixTap&&occReplayNest===1?occPrefixTap:null;
  for(let i=0;i<list.length;){
    const n=tap?1:batchLen(i);
    const vy={bid,fs:list.slice(i,i+n)}; // régénération par tranches (31) : fonction(s) sur le point d'être calculée(s)
    // sonde du recalcul de fond (V0.99.52) : clé du point de contrôle qui suivra (lot compris), pour s'arrêter AVANT de calculer
    if(occRefSonde){let k=ckKey;vy.fs.forEach(g=>{k+=featSig(g)+';';});vy.cle=k;}
    yield vy;
    // V1.7.48 : rejeu de fond — congé d'une grosse pièce calculé à part (21-apercu-conge-calcul), sans figer la vue
    if(n===1&&result&&list[i].type==='xfillet'&&typeof apWkFondDemande==='function')while(apWkFondDemande(ckKey,list[i],result))yield {bid,fs:vy.fs,attente:true};
    // V1.7.52 : idem pour une découpe (extrusion ou perçage) : 2 à 3 s d'écran figé sur Carter Droit
    if(n===1&&result&&(list[i].type==='hole'||(list[i].type==='extrude'&&list[i].op==='cut'))&&typeof apWkFondCoupe==='function'&&apWkFondOk){
      const g=list[i],ck=ckKey+featSig(g)+';';
      while(apWkFondCoupe(ckKey,ck,g,result,()=>{
        if(!occToolCk.has(ck))aMoi();
        const tb=occThroughBase;occThroughBase=(g.type==='hole'||g.through)?result:null;
        try{return outilDe(g,ck);}finally{occThroughBase=tb;}
      }))yield {bid,fs:vy.fs,attente:true};
    }
    if(n>1&&batch(list.slice(i,i+n))){nomsCompleter(result,list[i].id,null);i+=n;continue;}
    const f=list[i++];
    if(f.type==='import'&&!importSeul&&typeof apWkFondOk!=='undefined'&&apWkFondOk){ // V1.7.48 : rejeu de fond
      const e=importGeom.get(f.id),bp=e&&e.brep;
      if(bp&&!occCkGet(ckKey+featSig(f)+';'))for(const g=nomsCentresAvance(bp);!g.next().done;)yield {bid,fs:[]};
    }
    NOMS_PERTES=[];
    step(f);
    if(suiteF){const g=suiteF();suiteF=null;const pp=NOMS_PERTES;let fini=false;try{for(;!g.next().done;){yield {bid,fs:[]};}fini=true;}finally{if(!fini)try{g.return();}catch(e){}NOMS_PERTES=pp;}}
    // V1.7.50 : suppression de face partie au calcul — la main est rendue tout de suite : le fond (31) attend la réponse
    // au lieu de finir (recousage, affichage) un solide provisoire quand c'est la dernière fonction
    if(f.type==='xdelface'&&f._calc&&typeof apWkFondOk!=='undefined'&&apWkFondOk)yield {bid,fs:[]};
    if(result&&typeof apWkFondOk!=='undefined'&&apWkFondOk){const pp=NOMS_PERTES;for(const g=nomsCentresVides(result);!g.next().done;)yield {bid,fs:[]};NOMS_PERTES=pp;}
    nomsCompleter(result,f.id,null); // aucune face sans nom, quelle que soit la fonction
    const perdu=nomsPerteLue();
    if(perdu.length){
      const w=[...new Set(perdu)];
      msgs.push(...w.map(x=>`${f.name} : ${x}`));
      occCkWarn[ckKey]=[...new Set((occCkWarn[ckKey]||[]).concat(w))];
    }
    if(tap){aMoi();try{tap(bid,f,result);}catch(e){}} // l'observateur reçoit un solide à nous
  }
  // V0.21.19 : filets modélisés creusés EN DERNIER, en une seule découpe (src/76,
  // occShapeOfHole) : dans l'arbre, chaque perçage n'a laissé qu'un avant-trou lisse,
  // et les fonctions suivantes n'ont jamais vu les faces hélicoïdales.
  // Rejeu partiel (références d'esquisse, occFinalShape(upto)) : inutile, filets sautés.
  // V0.21.19 : en navigateur, le calcul part dans le worker de calcul (src/21, thrWkAsk) :
  // le corps est affiché tout de suite SANS les filets (= filet cosmétique), puis repris
  // quand le worker répond. preThr : corps sans filets, gardé pour la FAO.
  aMoi(); // V0.89.5 : fin du corps — ce qui est rendu (maillé, recousu, fileté) est toujours une copie à nous
  let preThr=null;
  const thrOn=!!(threads.length&&result&&!occThreadSkip);
  // Recousage des coutures de congé (occFinalShape) fait AVANT les filets : après, il
  // reconstruirait aussi leurs centaines de faces et jetterait le maillage du worker.
  if(thrOn&&occUnifyAfterFillets(list)){try{const u=occUnify(occShapeCopy(result));if(u&&u!==result){try{result.delete();}catch(e){}result=u;}}catch(e){}}
  if(thrOn){
    const ckT=ckKey+'|filets;';
    const names=threads.map(x=>x.f.name).join(', ');
    const ckF=occCkGet(ckT);
    const cpF=ckF?occShapeCopy(ckF):null;
    if(cpF){preThr=result;result=cpF;}
    else{
      try{
        const voids=occCompoundOf(threads.map(x=>x.thr));
        // maillage d'affichage fait AUSSI par le worker (voyage avec le BRep) : à la réponse,
        // le fil principal n'a plus à trianguler les centaines de faces du filet
        let D=null;try{D=occDisplayDefl(result);}catch(e){}
        const w=(typeof thrWkAsk==='function')?thrWkAsk(ckT,result,voids,threads.map(x=>x.f.id),D):{res:null};
        if(w.pending){
          occThrPending=true;
          msgs.push(`${names} : filets modélisés en calcul… (pièce affichée avec le filet cosmétique)`);
        }else{
          const t=w.res?w.res.r:occThrCut(result,voids);
          if(w.res&&w.res.err)throw new Error(w.res.err);
          preThr=result;result=t;
          occCkPut(ckT,()=>occShapeCopy(result));
        }
      }catch(err){msgs.push(`${names} : filet modélisé impossible (${err.message})`);}
    }
  }
  // V0.89.2 : empreinte du corps rendu — mêmes entrées, même solide (c'est le contrat des points de
  // contrôle). Les filets modélisés se creusent après la dernière clé : dits à part.
  return{shape:result,preThr,unified:thrOn,ghostShapes,msgs,bin,itemShapes,items,imports,sig:ckKey+(preThr?'|filets':'')};
}
// congé exact dans le corps, sans scission de face : coutures à recoudre (occFinalShape)
function occUnifyAfterFillets(list){
  return (list||[]).some(f=>f.type==='xfillet')&&!(list||[]).some(f=>f.type==='xsplit'&&f.mode!=='body');
}
// Vides filetés (src/76) découpés du corps. Exécuté sur le thread principal (Node, pas
// de worker) OU dans le worker (sérialisé par delWkSource, src/21). base n'est pas modifiée.
function occThrCut(base,voids){
  return occCutEach(base,voids);
}
let occThrPending=false; // un filet modélisé attend le worker (filet cosmétique affiché)
function occFinalShape(upto){return occDrain(occFinalShapeGen(upto));}
function* occFinalShapeGen(upto,warm){
  // warm (31, préchauffe de la régénération) : filets modélisés sautés — le rejeu final les fait.
  // Partition par corps (ordre de première apparition dans la timeline), rejeu isolé
  // par corps, puis composé GRATUIT pour occLive (picking, ancrages, overlay, aperçu
  // et export continuent de voir l'ensemble, inchangés).
  // upto = indice exclusif (rejeu partiel pour références d'esquisse) ; null = tout.
  // Retourne {shape, perBody:[{bodyId,shape}], ghostShapes, msgs, bin, itemShapes, items}.
  ensureBodies();
  const feats=doc.features.filter(f=>f.visible!==false);
  const list=(upto==null?feats:feats.slice(0,upto)).filter(f=>!(occSkipFeat&&f.id===occSkipFeat));
  const order=[],byBody={};
  list.forEach(f=>{
    const b=(f.body&&doc.bodies.some(e=>e.id===f.body))?f.body:doc.bodies[0].id;
    if(!byBody[b]){byBody[b]=[];order.push(b);}
    byBody[b].push(f);
    // scission de corps : l'autre côté naît dans le corps neuf ; copie en symétrie : 1 à 3 corps neufs
    occNewBodies(f).forEach(nb=>{if(!byBody[nb]){byBody[nb]=[];order.push(nb);}byBody[nb].push(f);});
    occCutExtraBodies(f).forEach(xb=>{if(!byBody[xb]){byBody[xb]=[];order.push(xb);}byBody[xb].push(f);}); // découpe multi-corps
  });
  const perBody=[],bin=[],itemShapes=[],ghostShapes=[],msgs=[],items=[],imports=[];
  // corps OUTILS consommés par une combinaison (sans « garder ») : plus affichés
  const consumed=new Set();list.forEach(f=>{if(f.type==='combine'&&!f.keep)(f.tools||[]).forEach(t=>consumed.add(t));});
  // « Retirer » (bremove, comme Fusion 360) : le corps disparaît à partir de cette étape ;
  // marqueur reculé avant elle, il revient. Rien n'est effacé du document.
  list.forEach(f=>{if(f.type==='bremove'&&f.body)consumed.add(f.body);});
  // rejeu partiel = la liste s'arrête avant la fin (références d'esquisse) ; le rejeu
  // complet passe aussi un upto (marqueur de la timeline) : seule la longueur compte
  const partial=list.length<feats.filter(f=>!(occSkipFeat&&f.id===occSkipFeat)).length;
  occThreadSkip=partial||!!occPrefixTap||!!warm; // reposé à chaque appel : jamais d'état périmé (observateur : filets inutiles)
  if(!partial&&!occPrefixTap&&!warm)occThrPending=false;
  const preThr=[]; // {bodyId, shape} : corps SANS filets modélisés (FAO)
  for(const bid of order){
    if(consumed.has(bid))continue;
    const r=yield* occNestGen(occReplayBodyGen(bid,byBody[bid]));
    if(r.shape){
      let sh=r.shape;
      // 2026-10-19 : quand un congé/chanfrein exact a été appliqué, recoudre les faces de MÊME
      // surface qu'il a pu scinder (surtout via le repli ARÊTE PAR ARÊTE quand le lot OCCT
      // échoue) : une face voisine — ou le congé — restait coupée en DEUX par une couture
      // parasite. occUnify est celui des fusions additives. PAS d'unify sans congé : les
      // coutures d'esquisse (scission d'une face à un point du profil) restent cliquables —
      // notamment comme ancre d'un congé (cf. test_conge_fond_poche).
      // Une face SCINDÉE (xsplit 'face') serait recousue : pas d'unify dans ce corps.
      if(!r.unified&&occUnifyAfterFillets(byBody[bid])){
        // V0.89.3 : recousage gardé comme un point de contrôle (clé = empreinte du corps) : il était refait
        // à chaque rejeu, même sans changement (barquette d'exemple : 32 ms sur 129).
        const kU=r.sig?r.sig+'|recousu;':null;
        const ckU=kU?occCkGet(kU):null,cpU=ckU?occShapeCopy(ckU):null;
        if(cpU){try{sh.delete();}catch(e){}sh=cpU;}
        else{
          // V1.3.49 : recousage gardé seulement s'il reste valide (MERLIN-45-001 : chanfrein exact sur
          // plans et cylindres, le recousage rendait 3 faces invalides autour d'un cône de chanfrein)
          // V1.7.26 : rien de recousu (mêmes nombres de faces et d'arêtes) → solide d'origine gardé, sans le contrôle
          // complet de tout le corps (Carter Droit, 2 000 faces : 0,3 s à chaque modification d'un congé)
          try{const u=occUnify(occShapeCopy(sh));if(u&&u!==sh&&occNbSous(u)===occNbSous(sh)){try{u.delete();}catch(e){}}
            else if(u&&u!==sh){if(occSolideValide(u)||!occSolideValide(sh)){try{sh.delete();}catch(e){}sh=u;}else{try{u.delete();}catch(e){}}}}catch(e){}
          if(kU)occCkPut(kU,()=>occShapeCopy(sh));
        }
      }
      perBody.push({bodyId:bid,shape:sh,sig:r.sig||null});
      if(r.preThr)preThr.push({bodyId:bid,shape:r.preThr});
    }else if(r.preThr){try{r.preThr.delete();}catch(e){}}
    bin.push(...r.bin);itemShapes.push(...r.itemShapes);
    ghostShapes.push(...r.ghostShapes);msgs.push(...r.msgs);items.push(...r.items);
    imports.push(...r.imports); // imports entrés dans la chaîne exacte (affichés par le corps)
  }
  const shape=nomsCompose(perBody.map(p=>p.shape),occCompoundOf(perBody.map(p=>p.shape)),perBody.map(p=>p.bodyId));
  // pièce SANS filets modélisés (FAO : le taraud fait le filet) — seulement s'il y en a
  const shapeFao=preThr.length?occCompoundOf(perBody.map(p=>{const q=preThr.find(x=>x.bodyId===p.bodyId);return q?q.shape:p.shape;})):null;
  return{shape,shapeFao,preThr,perBody,ghostShapes,msgs,bin,itemShapes,items,imports};
}
function legacyPrismGeos(f,warnArr){
  // Prisme maillage (monde) d'une extrusion — même construction que la voie repli. Jette si profil vide.
  const sk=doc.sketches.find(s=>s.id===f.sketchId);if(!sk)throw new Error('esquisse introuvable');
  const fils=doc.features.filter(x=>x.type==='fillet'&&x.target===f.id&&x.visible!==false);
  let built=sketchShape(sk,f.profiles);
  if(fils.length){
    const rf=applyFilletsToSketch(sk,fils);
    if(warnArr)warnArr.push(...rf.warnings.map(w=>`${f.name} : ${w}`));
    built=sketchShape(rf.sk,f.profiles);
  }
  if(!built.shapes.length){
    let m=`Esquisse ${sk.name} : contour non fermé`;
    const ends=(built.opens||[]).slice(0,3).map(o=>`(${o.x.toFixed(1)}, ${o.y.toFixed(1)})`);
    if(ends.length)m+=` — bouts ouverts : ${ends.join(' · ')}`;
    throw new Error(m);
  }
  const{u,v,n,o}=sketchBasis(sk);
  const m=new THREE.Matrix4().makeBasis(u,v,n);m.setPosition(o);
  let bevelR=0;fils.forEach(fi=>{const r=fi.rims||(fi.rimTop||fi.rimBot?{top:!!fi.rimTop,bottom:!!fi.rimBot}:null);if(r&&(r.top&&r.bottom)&&fi.radius>bevelR)bevelR=fi.radius;});
  // simple face = pas de bevel symétrique : l'indépendant haut OU bas se fait en exact OCCT (⤢)
  const sp=Object.assign({},extrudeSpan(f));
  // V0.9.3 : DÉCOUPE EN MAILLAGE — l'outil posé pile sur la face hôte (esquisse sur la
  // face du dessus) a des faces coplanaires à celles du corps : le CSG (BSP) ne sait pas
  // trancher et rend un solide cassé (Cavité Test en file:// : bloc absent, parois de
  // poche seules). L'outil dépasse de 0,01 mm du côté du plan d'esquisse ; la profondeur
  // de la découpe est inchangée.
  if((f.op||'add')==='cut'){const eps=0.01;if(Math.abs(sp.hi)<1e-9)sp.hi=eps;if(Math.abs(sp.lo)<1e-9)sp.lo=-eps;}
  const len=Math.max(1e-6,sp.hi-sp.lo);
  if(bevelR>0){bevelR=Math.min(bevelR,len/2.2,8);if(bevelR<0.05)bevelR=0;}
  const geos=[];
  // V0.9.3 : CONTOUR NETTOYÉ — le dernier point d'un contour arc/droite retombait à
  // ~1e-15 mm du premier (Cavité Test, coins R8) : 8 triangles d'aire nulle dans le
  // prisme, sur lesquels le CSG (BSP) se perd — découpe rendue comme un solide cassé.
  // Points consécutifs confondus (< 1e-6 mm) retirés, contour et trous redessinés en
  // polylignes à la même finesse que ExtrudeGeometry (curveSegments 48).
  const clean=function(pts){
    const out=[];
    for(const q of pts)if(!out.length||Math.hypot(q.x-out[out.length-1].x,q.y-out[out.length-1].y)>1e-6)out.push(q);
    while(out.length>2&&Math.hypot(out[0].x-out[out.length-1].x,out[0].y-out[out.length-1].y)<=1e-6)out.pop();
    return out;};
  built.shapes=built.shapes.map(function(s0){
    if(typeof s0.extractPoints!=='function')return s0; // stub du banc VM
    const ex=s0.extractPoints(48),s=new THREE.Shape(clean(ex.shape));
    ex.holes.forEach(function(h){s.holes.push(new THREE.Path(clean(h)));});
    return s;});
  built.shapes.forEach(shape=>{
    const g=bevelR>0
      ?new THREE.ExtrudeGeometry(shape,{depth:Math.max(0.5,len-bevelR),bevelEnabled:true,bevelThickness:bevelR,bevelSize:Math.max(0.05,bevelR*0.9),bevelSegments:4,curveSegments:48})
      :new THREE.ExtrudeGeometry(shape,{depth:len,bevelEnabled:false,curveSegments:48});
    g.translate(0,0,sp.lo); // plage [lo,hi] (symétrique = -h..+h ; négatif = lo<0, hi=0)
    g.applyMatrix4(m);
    geos.push(g);
  });
  return geos;
}
function occSolidBox(sh){
  // Boîte + diagonale d'un solide (pour les tolérances relatives), ou null.
  try{
    const box=new occt.Bnd_Box_1();occt.BRepBndLib.Add(sh,box,true);
    const a=occXyz(box.CornerMin()),b=occXyz(box.CornerMax());
    const r={c:[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],
      dg:Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])};
    try{box.delete();}catch(e){}
    return r;
  }catch(e){return null;}
}
function occBodyOfMesh(mesh){
  // Corps exact affiché par son mesh (multi-corps : chaque mesh a ses propres
  // ordinaux de faces — on résout toujours sur le SOLIDE DU CORPS, jamais sur
  // le composé occLive dont les ordinaux globaux diffèrent dès qu'il y a 2 corps).
  if(!mesh)return null;
  const bd=bodies.find(b=>b.mesh===mesh);
  return (bd&&bd.kind==='body'&&bd.shape)?bd:null;
}
function occFaceOfHit(mesh,fi){
  // Face BRep d'un triangle cliqué : {face, ord, bd}. La face retournée est un
  // handle neuf — à l'appelant de la supprimer après occFaceRef (comme occFaceAt).
  // Un import STEP SEUL n'entre pas dans la chaîne exacte (occReplayBody : importSeul)
  // mais son BRep (importGeom.brep) est celui que la chaîne copiera dès qu'une fonction
  // le rejoint dans son corps, et son maillage porte occGroups : on résout la face dessus
  // (même repère : le mesh d'un import n'est jamais transformé).
  let bd=occBodyOfMesh(mesh),shape=bd&&bd.shape;
  if(!bd&&mesh){
    const bi=bodies.find(b=>b.mesh===mesh&&b.kind==='import');
    const e=bi&&typeof importGeom!=='undefined'?importGeom.get(bi.ref||bi.id):null;
    if(e&&e.brep){bd=bi;shape=e.brep;}
  }
  if(!bd||fi===undefined||fi===null)return null;
  try{
    const groups=mesh.geometry.userData.occGroups||[];
    const g=groups.find(g=>fi>=g.start&&fi<g.start+g.count);
    if(!g)return null;
    const face=occFaceAt(shape,g.f);
    if(!face)return null;
    return {face:face,ord:g.f,bd:bd};
  }catch(e){return null;}
}
// Outils de face (congé/chanfrein, déplacement, dépouille, coque) sur un STEP SEUL : hors
// chaîne exacte (importSeul), occLive restait null et chaque outil refusait d'entrer
// (« solide exact indisponible »). Le temps du mode, l'import entre dans la chaîne
// (occStepForce) : arêtes, faces et aperçus voient son BRep comme une pièce native. À la
// sortie, s'il est resté seul (annulation), il retrouve son affichage d'origine — la FAO
// d'un STEP seul (faoGeo) n'est donc pas touchée ; la fonction créée, elle, l'y garde.
let occStepForce=false;
function occLoneStep(){
  // Un corps dont toutes les fonctions visibles sont des imports, dont un avec son BRep.
  // Au marqueur de la timeline : seules les fonctions rejouées comptent (marqueur posé juste
  // après l'import d'une barquette suivie d'une échelle : aucun outil de face ne s'ouvrait).
  const by={},b0=(doc.bodies&&doc.bodies[0]&&doc.bodies[0].id)||'';
  (typeof tlActiveList==='function'?tlActiveList():(doc.features||[])).forEach(f=>{if(!f||f.visible===false||(occSkipFeat&&f.id===occSkipFeat))return;const b=f.body||b0;(by[b]=by[b]||[]).push(f);});
  return Object.keys(by).some(b=>by[b].every(f=>f.type==='import')&&by[b].some(f=>{
    const e=(typeof importGeom!=='undefined')?importGeom.get(f.id):null;return !!(e&&e.brep);}));
}
/* V0.99.41 : ARÊTES, POINTS ET FACES D'UN IMPORT SEUL pour les références (demande de Fred : « peu
   importe le type d'import, il nous faut pouvoir choisir des arêtes, des points ou des faces d'un
   élément importé »). Un import seul dans son corps reste affiché par son maillage, hors de la chaîne
   exacte : occLive était vide, et une esquisse posée dessus ne projetait rien, les autres composants
   d'un assemblage ne voyaient ni ses arêtes ni ses faces (_snap.pedges / pfaces). Les références lisent
   maintenant occRefShape() : le solide affiché, sinon les imports seuls (composé gardé tant qu'ils ne
   changent pas) ; et les rejeux partiels des références (occFinalShapeRef) y font entrer l'import. */
let _occLoneRef=null; // {doc, key, shape}
function occRefShape(){
  // V1.6.30 : solide affiché d'un AUTRE composant (on vient de changer de pièce, le rejeu n'a pas encore eu lieu) :
  // aucune référence ne s'y lit — le rejeu qui suit les relit sur le bon solide (46 asmActivate)
  if(occLive&&occLive.autre)return null;
  if(occLive&&occLive.shape)return occLive.shape;
  if(typeof occHas!=='function'||!occHas()||typeof importLoneShapes!=='function')return null;
  let key='';
  try{key=(doc.features||[]).filter(f=>f&&f.type==='import'&&f.visible!==false).map(f=>{const e=importGeom.get(f.id);
    return f.id+':'+(f.body||'')+':'+((f.src&&f.src.key)||'')+':'+(e&&e.brep?1:0)+':'+(f.hidOcc||[]).join('.')+':'+(f.delOcc||[]).join('.');}).join('|');}catch(e){key='';}
  if(_occLoneRef&&_occLoneRef.doc===doc&&_occLoneRef.key===key)return _occLoneRef.shape;
  occRefShapeFree();
  if(!key||!occLoneStep())return null;
  let sh=null;
  try{const L=importLoneShapes(null,null).map(p=>p.shape);sh=occCompoundOf(L);if(L.length>1)L.forEach(s=>{try{s.delete();}catch(e){}});}catch(e){sh=null;}
  if(sh)_occLoneRef={doc,key,shape:sh};
  return sh;
}
function occRefShapeFree(){
  if(_occLoneRef){try{_occLoneRef.shape.delete();}catch(e){}_occLoneRef=null;}
}
// V0.99.52 : sonde du recalcul de fond (31, fondSonde). Pendant qu'elle est posée, un rejeu partiel qui
// calcule au-delà de `limite` ms est abandonné (ce qui est fait reste gardé) : il rend null et note son
// préfixe dans `manque`, que le fond calcule ensuite par tranches. Les suivants rendent null aussitôt.
let occRefSonde=null;
function occFinalShapeRef(upto){
  // Rejeu partiel pour une référence : un import seul y entre (comme pour un outil de face)
  const sf=occStepForce;occStepForce=true;
  try{
    const S=occRefSonde;
    if(!S)return occFinalShape(upto);
    if(S.manque!=null)return null;
    const t=performance.now(),g=occFinalShapeGen(upto);
    for(;;){
      const r=g.next();
      if(r.done)return r.value;
      // étape sans point de contrôle (elle serait calculée ici) ou déjà trop de temps passé : abandon
      const v=r.value,ko=!S.cleOff&&v&&v.cle&&v.fs&&v.fs.some(f=>OCC_TYPES_REJEU[f.type])&&!occCk.some(c=>c.key===v.cle);
      if(ko||performance.now()-t>S.limite){try{g.return();}catch(e){}S.manque=upto;return null;}
    }
  }finally{occStepForce=sf;}
}
function occExactForTool(again){
  // Solide exact prêt pour un outil de face : recalcul paresseux, STEP seul compris.
  // again : rejouer quand même (édition : occSkipFeat vient de changer — sans la fonction
  // éditée, un STEP peut redevenir seul).
  if(!again&&occLive&&occLive.shape)return true;
  if(!occHas())return false;
  if(occLoneStep())occStepForce=true;
  try{rebuild();}catch(e){}
  if(occLive&&occLive.shape)return true;
  if(occStepForce){occStepForce=false;try{rebuild();}catch(e){}}
  return false;
}
function occStepForceEnd(){
  // Appelé à la sortie de chaque mode. Différé : un mode qui en remplace un autre (ou la
  // validation qui rejoue juste après) garde le STEP dans la chaîne sans rejeu inutile.
  if(!occStepForce)return;
  setTimeout(()=>{
    if(!occStepForce)return;
    try{if((typeof filModeX!=='undefined'&&filModeX)||(typeof mvMode!=='undefined'&&mvMode)||
      (typeof draftMode!=='undefined'&&draftMode)||(typeof coqueMode!=='undefined'&&coqueMode)||(typeof splitMode!=='undefined'&&splitMode))return;}catch(e){}
    occStepForce=false;
    if(occLoneStep()){try{rebuild();renderTree();}catch(e){}}
  },0);
}
function bodyEntry(id){
  // Fiche persistée d'un corps (nom/couleur/centroïde) : la créer si besoin.
  if(!doc.bodies)doc.bodies=[];
  let e=doc.bodies.find(x=>x.id===id);
  if(!e){e={id:id,name:id,c:null};doc.bodies.push(e);}
  return e;
}
function ensureBodies(){
  // Normalise les corps CONTENEURS (vrais conteneurs façon Fusion, pas des étiquettes
  // dérivées) : au moins un corps, compteur et actif valides, chaque fonction rangée
  // dans un corps existant. Idempotent — appelé au rebuild et au chargement, donc les
  // anciens documents (sans corps ni f.body) migrent tout seuls vers « Corps 1 ».
  if(!doc.bodies)doc.bodies=[];
  doc.bodies=doc.bodies.filter(e=>e&&typeof e.id==='string');
  if(!(doc.bodySeq>0)){
    let mx=0;
    doc.bodies.forEach(e=>{const m=/^b(\d+)$/.exec(e.id||'');if(m)mx=Math.max(mx,+m[1]);});
    (doc.features||[]).forEach(f=>{const m=/^b(\d+)$/.exec(f.body||'');if(m)mx=Math.max(mx,+m[1]);});
    doc.bodySeq=mx+1;
  }
  if(!doc.bodies.length){
    const n=doc.bodySeq++;
    doc.bodies.push({id:'b'+n,name:'Corps '+n,c:null});
  }
  const ids=new Set(doc.bodies.map(e=>e.id));
  (doc.features||[]).forEach(f=>{if(!f||typeof f!=='object')return;if(!ids.has(f.body))f.body=doc.bodies[0].id;});
  if(!ids.has(doc.activeBody))doc.activeBody=doc.bodies[0].id;
  // Migration « la couleur et la transparence vivent dans le CORPS » : l'ancien
  // modèle portait f.color / f.opacity sur la FONCTION (+ une teinte pièce globale).
  // On les reporte sur la fiche du corps puis on les SUPPRIME — une seule source
  // pour le panneau du corps, le clic-droit et le rendu, quel que soit le moteur
  // (exact ou maillage). Idempotent : rejoué à chaque rejeu, sans effet ensuite.
  try{
    (doc.features||[]).forEach(f=>{
      if(!f)return;
      if(f.color>0||(f.opacity>0&&f.opacity<1)){
        const e=bodyEntry(ids.has(f.body)?f.body:doc.bodies[0].id);
        if(e){
          if(f.color>0&&!(e.color>0))e.color=f.color;
          if(f.opacity>0&&f.opacity<1&&!(e.op>0))e.op=Math.round(f.opacity*1000)/1000;
        }
      }
      if(f.color>0)delete f.color;
      if(f.opacity!==undefined)delete f.opacity;
    });
    if(doc.tint>0){ // teinte pièce : reportée sur chaque corps déjà colorié, puis retirée
      const t=doc.tint;
      doc.bodies.forEach(e=>{if(e&&!(e.color>0))e.color=t;});
      delete doc.tint;
    }
  }catch(err){}
  return doc.bodies;
}
function ensureActiveBody(){
  // Corps de destination des NOUVELLES fonctions : l'actif s'il existe, sinon le
  // premier (jamais de fonction orpheline, même après un undo exotique).
  try{
    ensureBodies();
    if(!doc.bodies.some(e=>e.id===doc.activeBody))doc.activeBody=doc.bodies[0].id;
    // V0.15.12 : marqueur reculé avant la naissance du corps actif → son corps d'origine
    try{tlSyncActiveBody();}catch(e){}
    return doc.activeBody;
  }catch(e){return 'b1';}
}
function occCompoundOf(shapes){
  // Composé SANS booléen (gratuit : ~0 ms contre ~100 ms par fuse) pour occLive :
  // picking d'arêtes, ancrages, overlay et aperçu continuent de voir l'ensemble.
  // Les handles partagent les TShapes (compteur OCCT) : suppression habituelle.
  const list=(shapes||[]).filter(Boolean);
  if(!list.length)return null;
  if(list.length===1)return list[0];
  try{
    const comp=new occt.TopoDS_Compound();
    const bd=new occt.TopoDS_Builder();
    bd.MakeCompound(comp);
    list.forEach(s=>{try{bd.Add(comp,s);}catch(e){}});
    try{bd.delete();}catch(e){}
    return comp;
  }catch(e){}
  // Repli : fusions en chaîne (une union de disjoints rend le même composé).
  try{
    let acc=occShapeCopy(list[0]);
    for(let i=1;i<list.length;i++){const u=occFuse(acc,list[i]);try{acc.delete();}catch(e){}acc=u;}
    return acc;
  }catch(e){return list[0];}
}
// V0.89.2 : FACETTES D'AFFICHAGE GARDÉES PAR CORPS. Chaque reconstruction refaisait le maillage de
// tous les corps, même intacts (barquette d'exemple : 0,28 s sur 0,54 s d'un rejeu sans changement).
// Le rejeu rend l'empreinte de chaque corps (sig) : même empreinte et même finesse demandée → copie
// des facettes gardées, sans repasser par le noyau. Empreinte différente, finesse différente ou
// budget de triangles plus serré : maillage refait comme avant. Jeté par le rafraîchissement dur.
let occMeshMemo=new Map(); // id du corps → {sig,lin,ang,lin1,ang1,maxT,tris,geo}
function occMeshMemoClear(){try{occFaceMemoClear();}catch(e){}occMeshMemo.forEach(m=>{try{m.geo.dispose&&m.geo.dispose();}catch(e){}});occMeshMemo=new Map();}
function occMeshMemoGet(p,D,maxT){
  if(freshHard||!p||!p.sig)return null;
  const m=occMeshMemo.get(p.bodyId);
  if(!m||m.sig!==p.sig||m.lin!==D.lin||m.ang!==D.ang)return null;
  // finesse dégradée par le budget de triangles : seulement si le budget est le même
  const degrade=m.lin1!==m.lin||m.ang1!==m.ang;
  if(degrade?m.maxT!==maxT:(m.tris>maxT))return null;
  let g=null;
  try{g=m.geo.clone();}catch(e){return null;}
  if(!g||!g.attributes||!g.attributes.position)return null;
  D.lin=m.lin1;D.ang=m.ang1;
  return g;
}
function occMeshMemoPut(p,g,lin0,ang0,D,maxT){
  if(freshHard||!p||!p.sig||!g)return;
  const old=occMeshMemo.get(p.bodyId);
  if(old){try{old.geo.dispose&&old.geo.dispose();}catch(e){}occMeshMemo.delete(p.bodyId);}
  let c=null,tris=0;
  try{c=g.clone();tris=(g.attributes.position.count/3)|0;}catch(e){return;}
  if(!c||!c.attributes||!c.attributes.position||!(tris>0))return;
  occMeshMemo.set(p.bodyId,{sig:p.sig,lin:lin0,ang:ang0,lin1:D.lin,ang1:D.ang,maxT,tris,geo:c});
}
function occRebuild(){
  // Retourne true si la voie exacte a abouti (même partiellement), false pour repli maillage.
  occDropLive();
  let FR=null;
  try{
    const _tr=performance.now();
    // V0.94.6 : pièce finie gardée sur ce poste (20-75), servie une fois à l'ouverture
    try{if(pcServi)FR=pcFR();}catch(e){FR=null;}
    occFantomesVoulus=true; // seul ce rejeu affiche les outils de découpe
    if(!FR)try{FR=occFinalShape(tlReplayCount());}finally{occFantomesVoulus=false;}
    occFantomesVoulus=false;
    phAdd('replay',performance.now()-_tr);
    const _ts=performance.now();
    // UN mesh PAR CORPS, rejoué isolément : l'id affiché EST l'id du corps (stable,
    // persisté - plus aucun rapprochement par centroïdes). occLive garde le COMPOSÉ :
    // congés, ancrages, picking d'arêtes, overlay et cache voient l'ensemble, inchangés.
    const parts=(FR.perBody||[]).filter(p=>p&&p.shape);
    // Déflection d'AFFICHAGE commune au natif et aux imports (même ombrage) et bornée
    // en triangles : occXDefl() — la référence FAO — n'intervient PAS ici, intentionnellement.
    // Pièce servie : celle de son maillage gardé (la boîte d'un solide relu peut différer d'un poil).
    const D=FR.D?{lin:FR.D.lin,ang:FR.D.ang}:occDisplayDefl(FR.shape||(parts[0]&&parts[0].shape)||null);
    // ce que la pièce gardée doit reprendre hors des corps (20-75, pcCapture)
    pcDernier={ver:_docVersion,D:{lin:D.lin,ang:D.ang},msgs:(FR.msgs||[]).slice(),imports:(FR.imports||[]).slice(),
      ghosts:(FR.ghostShapes||[]).map(g=>({geo:g.geo,orphan:!!g.orphan,fid:g.fid||null,inexact:g.inexact||null,col:g.col||null}))};
    let trisTot=0;
    for(const id of [...occMeshMemo.keys()])if(!parts.some(p=>p.bodyId===id)){try{occMeshMemo.get(id).geo.dispose();}catch(e){}occMeshMemo.delete(id);}
    if(parts.length){
      parts.forEach(p=>{
        const e=bodyEntry(p.bodyId);
        let g=null;
        const rig=occRigidImport(p.bodyId); // V1.3.44 : STEP seulement déplacé → son maillage, déplacé (20-72)
        const gros=!rig&&occImportGros(p.bodyId); // V1.6.18 : gros STEP suivi de fonctions → finesse de l'import, sans budget (20-72)
        const Dg=D;
        return (D=>{ // D : finesse de CE corps
        const maxT=gros?Infinity:Math.max(1,OCC_DISPLAY_TRIS-trisTot),lin0=D.lin,ang0=D.ang;
        if(rig){occRigidOf.set(p.shape,rig);if(parts.length===1&&FR.shape)occRigidOf.set(FR.shape,rig);}
        const repris=rig?null:occMeshMemoGet(p,D,maxT); // V0.89.2 : corps inchangé → facettes du rejeu précédent
        try{
          g=repris;
          if(!g&&rig)try{g=occRigidGeo(rig);}catch(err){g=null;}
          // V0.96.1 : facettes gardées face par face (20-25) — seules les faces neuves ou modifiées sont maillées ;
          // le solide ressort entièrement maillé, comme par l'ancien chemin
          if(!g)g=occTessellateFaces(p.shape,D,maxT);
          if(!g)g=occTessellateBudget(p.shape,D,maxT);
          if(!g)g=occTessellate(p.shape,D.lin,D.ang);
        }catch(err){FR.msgs.push(e.name+' : maillage impossible, ignoré');return;}
        if(!repris&&!(g.userData&&g.userData.occRigide))occMeshMemoPut(p,g,lin0,ang0,D,maxT);
        // Compteur d'attributs parfois illisible (harnais Node, geometry exotique) :
        // ce n'est PAS une géométrie vide — on affiche quand même, plutôt que de
        // faire échouer tout le rebuild exact et de basculer sur le moteur maillage.
        let tris=0,lit=true;
        try{tris=(g.attributes.position.count/3)|0;}catch(err){lit=false;}
        if(!gros)trisTot+=lit?tris:0; // budget global : dépassement ⇒ D muté grossier pour les corps suivants
        if(lit&&!(tris>0)){try{g.dispose&&g.dispose();}catch(err){}return;}
        try{const info=occSolidBox(p.shape);if(info)e.c=info.c;}catch(err){}
        const col=bodyColorOf(e.id); // fiche du corps : couleur unique (plus de couleur par fonction)
        const mat=new THREE.MeshStandardMaterial({color:col,metalness:.35,roughness:.4,clippingPlanes:clipPlane?[clipPlane]:null});
        if(g.userData&&g.userData.occRigide){if(g.getAttribute('color'))mat.vertexColors=true;} // couleurs de l'import, déplacées
        else try{if(typeof importBodyColors==='function'&&importBodyColors(g,e.id,D.lin))mat.vertexColors=true;}catch(err){} // STEP multicolore dans le corps (90)
        applyBodyStyle(mat,e.id); // + transparence du corps (100 % = opaque, inchangé)
        const mesh=new THREE.Mesh(g,mat);mesh.userData.bid=e.id;scene.add(mesh);
        if(rig&&g.userData&&g.userData.occRigide)occRigidGlass(rig,mesh,mat); // V1.6.14 : ses pièces en transparence
        if(gros)try{importGrosVue(p,mesh,mat);}catch(err){} // V1.6.21 : pièces cachées / en transparence du gros STEP suivi de fonctions (90-30)
        const vis=!doc.bodyVis||!Object.prototype.hasOwnProperty.call(doc.bodyVis,e.id)?true:!!doc.bodyVis[e.id];
        mesh.visible=vis;
        const pre=(FR.preThr||[]).find(x=>x.bodyId===p.bodyId); // corps sans filets modélisés (FAO)
        bodies.push({id:e.id,name:e.name+' · '+(lit?tris.toLocaleString('fr'):'?')+' tris',mesh,color:col,visible:vis,kind:'body',ref:null,bodyId:e.id,shape:p.shape,sig:p.sig||null,shapeFao:pre?pre.shape:null});
        })(gros?{lin:OCC_GROS_D.lin,ang:OCC_GROS_D.ang}:Dg);
      });
      try{occFaceMemoPurge();}catch(err){}
      if(!bodies.some(b=>b.kind==='body'))faceEl.textContent+=(faceEl.textContent?'\n':'')+'Solide exact vide (tout a été découpé).';
      if(FR.shape){occLive={shape:FR.shape,shapeFao:FR.shapeFao||null,preThr:FR.preThr||[]};FR.shape=null;FR.shapeFao=null;FR.preThr=null;
        // V0.89.3 : empreinte du composé (tous les corps qui le forment) — null si l'un d'eux n'en a pas
        occLive.sig=!freshHard&&parts.every(p=>p.sig)?parts.map(p=>p.bodyId+''+p.sig).join(''):null;} // conservé pour le picking d'arêtes
      // V0.79.1 : solide calculé SANS un import encore en restauration (ouverture) : ses arêtes ne
      // servent pas à raccrocher les projetées (50-esquisse-1, projEdgesFor)
      if(occLive)try{occLive.incomplet=typeof projImportsEnAttente==='function'&&projImportsEnAttente();}catch(err){}
      try{faoFacesSuivre();}catch(err){}
    }
    FR.ghostShapes.forEach((gh,i)=>{
      try{
        if(!gh.geo)return;
        const mat=ghostMaterial(gh.col||(gh.inexact?0xff9f0a:0xff453a));
        const mesh=new THREE.Mesh(gh.geo,mat);mesh.userData.bid='occghost_'+i;mesh.raycast=()=>{};mesh.visible=false;mesh.renderOrder=20;
        scene.add(mesh);
        // Fantôme masqué par défaut (sinon il dépasse là où un congé a rajouté de la matière).
        // Visible quand sa découpe est sélectionnée, ou via 👁 dans Pièces.
        bodies.push({id:'occghost_'+i,name:gh.inexact?`⚠ ${gh.inexact} (maillage — exclu de l'exact)`:gh.col?'⌫ Faces supprimées':'🔧 Outil '+(gh.orphan?'(orphelin)':'(découpe)'),mesh,color:0xff453a,visible:false,kind:'ghost',ref:gh.fid||null,ghost:true});
      }catch(e){FR.msgs.push('fantôme illisible, ignoré');}
    });
    // Imports mesh : affichés tels quels SAUF s'ils sont entrés dans la chaîne exacte
    // (ils SONT alors le corps : un second affichage montrerait le solide deux fois).
    const consommes=new Set(FR.imports||[]);
    // V0.47.0 : corps outil consommé par Combiner : son import ne s'affiche plus
    const manges=new Set(),visT=doc.features.filter(f=>f.visible!==false),nT=tlReplayCount();(nT==null?visT:visT.slice(0,nT)).forEach(f=>{if(f.type==='combine'&&!f.keep)(f.tools||[]).forEach(t=>manges.add(t));});
    doc.features.filter(f=>f.visible!==false&&f.type==='import'&&f._mesh).forEach(f=>{
      if(consommes.has(f.id)||manges.has(f.body)){try{scene.remove(f._mesh);}catch(e){}return;}
      const col=bodyColorOf(f.body); // l'import appartient à un corps : SA couleur
      f._mesh.material=applyBodyStyle(importColorMat(f,FreshMat(col)),f.body);scene.add(f._mesh);
      bodies.push({id:f.id,name:f.name,mesh:f._mesh,color:col,visible:true,kind:'import',ref:f.id,bodyId:f.body||null});
    });
    occCleanup(FR,(occLive&&occLive.shape)||null);
    if(NOMS_PERTES_ESQ.size)FR.msgs.push(...NOMS_PERTES_ESQ.values());
    if(FR.msgs.length)faceEl.textContent+=(faceEl.textContent?'\n':'')+FR.msgs.slice(0,4).join('\n');
    phAdd('mesh',performance.now()-_ts);
    return true;
  }catch(e){
    try{if(FR)occCleanup(FR,null);}catch(_){}
    occDropLive();
    faceEl.textContent+=(faceEl.textContent?'\n':'')+'OCCT : '+e.message;
    return false;
  }
}
function projRefreshRerun(pass){
  // Projections associatives : si une esquisse a bougé après rejeu, le solide est rejoué
  // aussitôt (garde : une seule passe imbriquée — jamais de récursion infinie).
  // AVANT de rejouer : les projections ne déplacent que des entités de CONSTRUCTION (hors
  // profil) — on compare donc les entrées du solide. Signature identique = le second rejeu
  // reconstruirait exactement le même volume : c'était ~la moitié du temps de rebuild.
  const sigOf=()=>{let s='';const F=(doc&&doc.features)||[];for(let i=0;i<F.length;i++){if(F[i].visible!==false)s+=featSig(F[i])+';';}return s;};
  const s0=sigOf();
  let ch=false;
  const _tp=performance.now();
  try{ch=updateAllProjections();}catch(e){}
  // V1.6.28 : découpes « jusqu'à une face » — cible relue par son nom sur la pièce refaite (70 extUptoRelire)
  try{if(typeof extUptoRelire==='function'&&extUptoRelire())ch=true;}catch(e){}
  phAdd('proj',performance.now()-_tp);
  if(!ch)return false;
  try{if(typeof cgResolveAll==='function'&&cgResolveAll())resolveAllSketchHosts();e3sSuivre();}catch(e){} // plans posés sur ce qui vient de bouger
  if(sigOf()===s0){
    // Projeté recalé sans effet sur le profil : on ne rejoue pas, mais on persiste les
    // nouvelles coordonnées et on redessine l'esquisse ouverte (tracé 2D non rafraîchi).
    try{autosave();}catch(e){}
    try{if(typeof skEdit!=='undefined'&&skEdit)drawSketch2D();}catch(e){}
    try{sk3dRedessine();}catch(e){} // V1.6.30 : tracé 3D des esquisses visibles repris à leur nouvelle place
    // V1.6.36 : zone d'usinage faite de projetées de CONSTRUCTION (Trochoïdal.conceptcad) — pas de rejeu, donc pas de
    // buildDone : la zone gardait l'ancien contour. Relue ici.
    try{if(typeof faoSketchReplay==='function')faoSketchReplay();}catch(e){}
    return false;
  }
  if((pass||0)<REGEN_MAX_PASS){ try{rebuild((pass||0)+1);}catch(e){} return true; }
  try{autosave();}catch(e){} // coordonnées déjà écrites : au moins les persister
  try{faceEl.textContent+=(faceEl.textContent?'\n':'')+'⚠ Régénération : le modèle ne s’est pas stabilisé en '+REGEN_MAX_PASS+' passes (référence circulaire ?).';}catch(e){}
  return false;
}
