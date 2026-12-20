/* ============ Langue de l'interface : les noms du document (V1.32.2) ============
   Un nom fabriqué par l'application (« Corps 1 », « Extrusion Esquisse 1 20mm », « Perçage Taraudé M6 débouchant tout ×4 »)
   s'affiche en anglais ; un nom donné par l'utilisateur ou venu d'un fichier (« Plaque de base ») reste tel quel,
   où qu'il paraisse : arbre, messages, infobulles, listes. Le fichier, lui, n'est jamais modifié. */
const LANGUE_NOM_NUM={'Corps':'Body','Esquisse':'Sketch','Esquisse 3D':'3D sketch','Plan':'Plane','Axe':'Axis','Point':'Point','Repère':'Frame',
  'Planche':'Sheet','Posage':'Setup','Composant':'Component','Variante':'Variant','Aimant':'Magnet','Vue':'View','Répétition':'Pattern','Relation':'Relation','Bâti':'Frame'};
const LANGUE_NOM_FIXE={'face':'face','cible supprimée':'deleted target','autre pièce':'other part','Sans titre':'Untitled','Esquisse':'Sketch','Esquisse 3D':'3D sketch','Composant':'Component','Extrusion':'Extrusion','Révolution':'Revolve','Balayage':'Sweep','Lissage':'Loft'};
// noms sans partie donnée par l'utilisateur : le dictionnaire les connaît
const LANGUE_NOM_DICO=new RegExp('^('+[
  '(Circulaire|Linéaire( 2 directions)?|Symétrie( double| \\+ Linéaire( \\+ Symétrie)?)?|Suivant un profil)$',
  '(Congé|Chanfrein) exact \\(','Congé (R[\\d.,]+|3 faces) \\(','Dépouillage [−-]?\\d','Coque [\\d.,]+ mm','Coque soufflée ·','Peau soufflée ','Tôlerie · ','Maillage ','Filetage \\S*\\d',
  'Déplacement de (face|\\d+ faces) ','Suppression de (face$|\\d+ faces$)','Rainure de clavette','Gorge de ','Logement de racleur','Scinder (le corps|la face|\\d+ faces) · (face|plan) ',
  '(Déplacer|Retirer) « ','Échelle [\\d.,]','Copie (de|en symétrie) ','Symétrie \\S+ (de )?« ','Alésage et rainure$','Denture$',
  'Engrenage m\\d','Couronne m\\d','Crémaillère m\\d','Goupille (conique )?ISO','Bouchon DIN','Clavette \\d','Six pans creux \\d','Profilé \\S*\\d','Pied (articulé|de réglage) ','Équerre (intérieure )?\\d',
  'Couvre-rainure ','Cache (d\'équerre )?\\d','Écrou (coulissant|marteau|pivotant|à embase)','Boulon à tête marteau','Charnière (alu|double|dégondable|inox|polyamide|porte lourde|réglable)',
  'Serrure (Compact|Multi Use|de porte|en coffre)','Poignée (étrier|de sécurité)','Loqueteau '].join('|')+')','u');
// noms de pièces courants, reconnus en entier seulement (Fred : « Base Plate c'est mieux non ? ») ; sans la casse
const LANGUE_NOM_PIECES=new Map(`plaque de base=base plate|plaque=plate|platine=mounting plate|semelle=sole plate|base=base|socle=base|embase=base|support=support|bâti=frame|châssis=chassis
|couvercle=cover|capot=cover|carter=housing|boîtier=housing|boîte=box|bride=flange|équerre=bracket|patte=lug|axe=shaft|arbre=shaft|goupille=pin|entretoise=spacer|rondelle=washer|écrou=nut|vis=screw
|bague=ring|anneau=ring|douille=bushing|palier=bearing block|roulement=bearing|poulie=pulley|engrenage=gear|engrenages=gears|pignon=pinion|roue=wheel|couronne=ring gear|crémaillère=rack|moyeu=hub
|levier=lever|bras=arm|poignée=handle|manche=handle|crochet=hook|ressort=spring|joint=seal|bouchon=plug|piston=piston|cylindre=cylinder|tige=rod|bielle=connecting rod|came=cam|galet=roller
|mors=jaw|cale=shim|butée=stop|glissière=slide|rail=rail|tube=tube|barre=bar|cornière=angle bar|tôle=sheet metal|cadre=frame|pied=foot|moule=mold|noyau=core|empreinte=cavity|cavité=cavity|barquette=tray
|nervure=rib|bossage=boss|poche=pocket|rainure=groove|alésage=bore|perçages=holes|profil=profile|contour=outline|brut=stock|finie=finished part|assemblage=assembly`.replace(/\r?\n/g,'').split('|').map(x=>x.split('=')));
function langueNomPiece(s){
  const e=LANGUE_NOM_PIECES.get(s.toLowerCase());if(!e)return null;
  if(s.length>1&&s===s.toUpperCase())return e.toUpperCase();
  const T=s.split(' ').length>1&&/ \p{Lu}/u.test(s); // « Plaque de Base » → « Base Plate »
  return T?e.replace(/(^| )\p{L}/gu,x=>x.toUpperCase()):/^\p{Lu}/u.test(s)?e[0].toUpperCase()+e.slice(1):e;
}
const LANGUE_PERCAGE=[[/\bTaraudé /,'tapped '],[/ lamé /,' counterbored '],[/ fraisé /,' countersunk '],[/ débouchant tout\b/,' through all'],[/ débouchant\b/,' through'],[/ jusqu'à la face\b/,' up to face'],[/ fond plat\b/,' flat bottom']];
function langueNomPercage(t){
  const r=LANGUE_PERCAGE.reduce((x,[a,b])=>x.replace(a,b),' '+t).trim();
  // un mot inconnu : ce n'est pas un nom de l'application
  return /\p{L}{4,}/u.test(r.replace(/\b(tapped|counterbored|countersunk|through|flat bottom|up to face|normal)\b/g,''))?null:r;
}
let langueNomDico=null; // nom en cours de lecture dans le dictionnaire : ne pas le reprendre comme nom
function langueNomAuto(s){ // → nom anglais, null si ce n'est pas un nom de l'application
  const N=langueNom,c=x=>x?'(cut) ':'';let m;
  if(LANGUE_NOM_FIXE[s])return LANGUE_NOM_FIXE[s];
  const pc=langueNomPiece(s);if(pc)return pc;
  if((m=/^(.+) (\d+)$/.exec(s))&&LANGUE_NOM_NUM[m[1]])return LANGUE_NOM_NUM[m[1]]+' '+m[2];
  if((m=/^Perçage (.+) ×(\d+)$/.exec(s))){const t=langueNomPercage(m[1]);return t&&'Hole '+t+' ×'+m[2];}
  if((m=/^Alésé (Ø.+) ×(\d+)$/.exec(s))){const t=langueNomPercage(m[1]);return t&&'Reamed '+t+' ×'+m[2];}
  if((m=/^(Extrusion|Découpe) (.+?)(?: → (.+?))?( [±+−-]?[\d.,]+(?:mm)?)?( ⇄)?( ∠[−-]?[\d.,]+°)?$/.exec(s))&&(m[3]||m[4]))
    return (m[1]==='Découpe'?'Cut ':'Extrusion ')+N(m[2])+(m[3]?' → '+N(m[3]):'')+(m[4]||'')+(m[5]||'')+(m[6]||'');
  if((m=/^Révolution (\(découpe\) )?(.+) (\d+°)$/.exec(s)))return 'Revolve '+c(m[1])+N(m[2])+' '+m[3];
  if((m=/^Balayage (\(découpe\) )?(.+?) le long de (.+)$/.exec(s)))return 'Sweep '+c(m[1])+N(m[2])+' along '+N(m[3]);
  if((m=/^Déplacement de (face|\d+ faces) ([+−-]?[\d.,]+ mm)$/.exec(s)))return 'Move '+m[1]+' '+m[2];
  if((m=/^((?:Engrenage|Couronne|Crémaillère) m.+) rainure ([\d.,]+×[\d.,]+(?::\d+)?)$/.exec(s)))return N(m[1])+' keyway '+m[2];
  if((m=/^Lissage (\(découpe\) )?· (\d+) sections(, guidé)?$/.exec(s)))return 'Loft '+c(m[1])+'· '+m[2]+' sections'+(m[3]?', guided':'');
  if((m=/^([⊕⊖⊗]) (Union|Soustraction|Intersection) : (.*) → (.+)$/.exec(s)))return m[1]+' '+(m[2]==='Soustraction'?'Subtraction':m[2])+': '+m[3].split(', ').map(N).join(', ')+' → '+N(m[4]);
  if((m=/^Symétrie (\S+) « (.+) »$/.exec(s)))return 'Mirror '+m[1]+' « '+N(m[2])+' »';
  if(LANGUE_NOM_DICO.test(s)){const a=langueNomDico;langueNomDico=s;try{const r=langueTradCalc(s,1);return r.c?r.t:null;}finally{langueNomDico=a;}}
  // nom suivi d'une marque de l'application : répétition, copie, face, numéro
  if((m=/^(.+) \((rép|copie|face)( \d+)?\)$/.exec(s)))return N(m[1])+' ('+{'rép':'pat','copie':'copy','face':'face'}[m[2]]+(m[3]||'')+')';
  if((m=/^(.+)( \(\d+\)|:\d+)$/.exec(s)))return N(m[1])+m[2];
  return null;
}
function langueNom(s){
  if(langueNorm(s).trim()===langueNomFichier)return s; // nom du fichier ouvert : jamais traduit
  const r=langueNomAuto(langueNorm(s));return r===null||r===undefined?s:r.replace(/« ?/g,'“').replace(/ ?»/g,'”');
}

/* Les noms du document ouvert, relus au plus toutes les 0,4 s ; s'ils changent, les traductions gardées sont refaites. */
let langueNomFichier='',langueNomsL=new Set(),langueNomsT=0,langueNomsSig='';
function langueNoms(){
  const t=Date.now();if(t-langueNomsT<400)return langueNomsL;langueNomsT=t;
  const S=new Set(),vus=new Set(),un=x=>{if(x&&typeof x.name==='string'&&/\p{L}{2}/u.test(x.name))S.add(langueNorm(x.name).trim());};
  const lire=d=>{
    if(!d||vus.has(d))return;vus.add(d);un(d);
    [d.bodies,d.features,d.sketches,d.cgeo,d.esq3d,d.mep&&d.mep.sheets].forEach(L=>{if(Array.isArray(L))L.forEach(un);});
    const F=d.fao&&d.fao.setups;if(Array.isArray(F))F.forEach(p=>{un(p);if(p&&Array.isArray(p.ops))p.ops.forEach(un);});
  };
  try{if(typeof doc!=='undefined')lire(doc);}catch(e){}
  try{if(typeof asm!=='undefined'&&asm&&asm.comps)asm.comps.forEach(c=>{un(c);lire(c.doc);(c.occ||[]).forEach(un);});}catch(e){}
  let fi='';try{fi=langueNorm(doc.name||'').trim();}catch(e){}if(fi==='Sans titre')fi='';
  const sig=fi+'\n\n'+[...S].join('\n');
  if(sig!==langueNomsSig){langueNomsSig=sig;langueNomsL=S;langueNomFichier=fi;langueCache.clear();langueMemo.clear();}
  return langueNomsL;
}
