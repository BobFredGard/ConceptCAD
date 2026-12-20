// tools/langue-extraire.cjs — relève dans src/ (et l'en-tête HTML) les textes que l'application
// peut afficher, sous la forme attendue par le dictionnaire de langue (src/02-langue-*.js).
// Une phrase assemblée par morceaux ('Rayon '+r+' mm') devient un modèle à trous : « Rayon {} mm ».
//   node tools/langue-extraire.cjs            textes sans traduction anglaise
//   node tools/langue-extraire.cjs --check    idem, échoue (code 1) s'il en reste → garde-fou de npm run ci
//   node tools/langue-extraire.cjs --tout     tous les textes relevés
// Règle (Fred, 20/12/2026) : tout doit être traduit en anglais. Un texte nouveau reçoit sa ligne dans
// src/02-langue-en.js ; s'il est identique en anglais, ou interne (jamais affiché), il va dans tools/langue-identiques.txt.
'use strict';
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const T='\u0001';
const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:'\u00a0',eacute:'é',egrave:'è',agrave:'à',times:'×',deg:'°',rarr:'→',larr:'←',hellip:'…',laquo:'«',raquo:'»',middot:'·',mdash:'—',ndash:'–'};
const deco=s=>s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi,(m,e)=>e[0]==='#'?String.fromCodePoint(/^#x/i.test(e)?parseInt(e.slice(2),16):+e.slice(1)):(ENT[e]||m));
// même découpe qu'à l'exécution (src/02-langue.js, langueCoeur) : espaces regroupés, ponctuation et pictogrammes de bord retirés
function coeur(s){
  return s.replace(/[\s\u00a0\u202f\u2009]+/g,' ').replace(/^[^\p{L}\p{N}\u0001]+/u,'').replace(/[^\p{L}\p{N}\u0001)»%°]+$/u,'');
}
function estTexte(s){
  const lit=s.replace(/\u0001/g,' ');
  if(!/\p{L}{2}/u.test(lit))return false;
  if(/[{};]|=>|\bvar\(|rgba?\(|^#|^https?:|^\.\/|px\b.*px\b|^[MLHVCSQTAZ][\d\s.,-]+/.test(lit)&&!/[éèàêçôùî]/.test(lit))return false;
  if(/^[\w.$-]+$/.test(s)&&!/^[A-Z][a-z]{2,}$/.test(s)&&!/^[A-Z]{4,}$/.test(s))return false; // identifiant
  if(/^[\w\u0001]+([-_.:/#][\w\u0001]+)+$/.test(s))return false;
  return true;
}
function segments(brut,ajoute){
  if(/<\/?[a-z!\u0001]/i.test(brut)){
    brut=brut.replace(/<(style|script)\b[\s\S]*?<\/\1>/gi,'');
    brut.replace(/(?:title|placeholder|aria-label|alt|data-tip)=(["'])([\s\S]*?)\1/gi,(m,q,v)=>{ajoute(v);return m;});
    brut.split(/<[^<>]*>|<[^<>]*$|^[^<>]*>/).forEach(ajoute);
  }else ajoute(brut);
}
function releve(code,origine,sortie){
  const acorn=require('acorn');
  const ast=acorn.parse(code,{ecmaVersion:'latest',allowReturnOutsideFunction:true,locations:true});
  const ajoute=(s,n)=>{
    const ou=origine(n.loc.start.line);if(!ou)return;
    if(/\bgl_(Frag|Pos)|@group|@compute|\buniform \w+|\bvarying \w+|\bvec[234] ?\(|\bvec[234] \w+ ?=|\bu32\b|\b(float|void) \w+\(/.test(s))return; // programme de carte graphique
    if(/\{[\w-]+:[^{}]+\}/.test(s)&&!/<\w/.test(s))return; // feuille de style
    segments(s,x=>{
      const c=coeur(deco(x)).replace(/(\u0001\s*)+/g,m=>/\s$/.test(m)?T+' ':T).trim();
      if(estTexte(c)){const k=c.replace(/\u0001/g,'{}');if(!sortie.has(k))sortie.set(k,ou);}
    });
  };
  const plat=n=>{
    if(n.type==='Literal')return typeof n.value==='string'?[n.value]:[n];
    if(n.type==='TemplateLiteral'){const r=[];n.quasis.forEach((q,i)=>{r.push(q.value.cooked||'');if(n.expressions[i])r.push(...plat(n.expressions[i]));});return r;}
    if(n.type==='BinaryExpression'&&n.operator==='+')return [...plat(n.left),...plat(n.right)];
    return [n];
  };
  const NON=/^(querySelector|querySelectorAll|getElementById|addEventListener|removeEventListener|closest|matches|setAttributeNS|createElement|createElementNS|getContext|getItem|setItem|removeItem|contains|import|require|test|postMessage|\$)$/;
  const visite=n=>{
    if(!n||typeof n.type!=='string')return;
    if(n.type==='Literal'&&typeof n.value!=='string')return;
    if(n.type==='Literal'||n.type==='TemplateLiteral'||(n.type==='BinaryExpression'&&n.operator==='+')){
      const p=plat(n);
      if(p.some(x=>typeof x==='string'))ajoute(p.map(x=>typeof x==='string'?x:T).join(''),n);
      p.forEach(x=>{if(typeof x!=='string')visite(x);});
      return;
    }
    if(n.type==='BinaryExpression'&&/^[!=]==?$/.test(n.operator)){[n.left,n.right].forEach(x=>{if(x.type!=='Literal')visite(x);});return;}
    if(n.type==='SwitchCase'){n.consequent.forEach(visite);return;}
    if(n.type==='CallExpression'){
      const c=n.callee,nom=c.type==='Identifier'?c.name:(c.property&&c.property.name)||'';
      if(NON.test(nom)||(c.object&&c.object.name==='console')){visite(c);n.arguments.forEach(a=>{if(a.type!=='Literal'&&a.type!=='TemplateLiteral'&&a.type!=='BinaryExpression')visite(a);});return;}
    }
    if(n.type==='AssignmentExpression'&&n.left.type==='MemberExpression'&&/^(cssText|className|id|fillStyle|strokeStyle|font)$/.test(n.left.property.name||''))return;
    if(n.type==='Property'){if(n.computed)visite(n.key);visite(n.value);return;}
    for(const k in n){if(k==='loc'||k==='type')continue;const v=n[k];
      if(Array.isArray(v))v.forEach(x=>visite(x));else if(v&&typeof v==='object')visite(v);}
  };
  visite(ast);
}
function tout(){
  const sortie=new Map();
  const html=fs.readFileSync(path.join(ROOT,'ConceptCAD.html'),'utf8');
  const m=html.search(/\r?\n<script>\r?\n/),code=html.slice(m).replace(/^\s*<script>/,'').replace(/<\/script>[\s\S]*$/,x=>'').replace(/\r/g,'');
  segments(html.slice(0,m).replace(/<!--[\s\S]*?-->/g,''),x=>{const c=coeur(deco(x)).trim();if(estTexte(c)&&!sortie.has(c))sortie.set(c,'en-tête');});
  // les fichiers de src/ ne sont pas tous lisibles seuls : on lit le script assemblé, ses bandeaux donnent la provenance
  const ou=[];let f='',l0=0;
  code.split('\n').forEach((l,i)=>{const b=/^\/\* ═{5,} (\S+) — /.exec(l);if(b){f=b[1];l0=i;}ou[i+1]=/^02-langue|^97-auto-tests/.test(f)?'':f+':'+(i-l0);});
  releve(code,l=>ou[l],sortie);
  return sortie;
}
const norme=s=>s.replace(/[\s\u00a0\u202f\u2009]+/g,' ').replace(/’/g,"'").trim();
const IDENT=path.join(__dirname,'langue-identiques.txt');
function connus(){
  const K=new Set();
  fs.readFileSync(path.join(ROOT,'src','02-langue-en.js'),'utf8').split(/\r?\n/).forEach(l=>{const i=l.indexOf('\t');if(i>0)K.add(norme(l.slice(0,i).replace(/\\n/g,' ')));});
  fs.readFileSync(IDENT,'utf8').split(/\r?\n/).forEach(l=>{if(l)K.add(norme(l));});
  return K;
}
// le dictionnaire remplace ` et ${ (interdits dans son texte) : même remplacement avant de comparer
const cle=s=>norme(s.replace(/`/g,"'").replace(/\$\{/g,'$ {'));
function manquants(){const K=connus();return [...tout()].filter(([k])=>!K.has(cle(k)));}
module.exports={tout,coeur,manquants,cle,IDENT};
if(require.main===module){
  if(process.argv.includes('--tout'))for(const [k,v] of tout())console.log(v+'\t'+k);
  else{
    const L=manquants();L.forEach(([k,v])=>console.log(v+'\t'+k));
    if(L.length){
      console.error('✗ langue : '+L.length+' texte(s) sans traduction anglaise.');
      console.error('  Une ligne « français <tab> anglais » dans src/02-langue-en.js ; identique ou interne : tools/langue-identiques.txt.');
      if(process.argv.includes('--check'))process.exit(1);
    }else console.log('✓ langue : tous les textes relevés ont leur traduction anglaise');
  }
}
