/* ============ Langue de l'interface (V1.32.0) — français par défaut, anglais au choix ============
   Le code reste écrit en français : seul l'AFFICHAGE est traduit, au moment où un texte arrive dans la page.
   • français : rien n'est installé, rien ne change ;
   • anglais : un observateur remplace les textes, infobulles et invites par leur traduction (02-langue-en.js),
     avant que l'écran soit peint. Le texte français d'origine est gardé : le code qui relit un libellé
     (textContent, title…) retrouve toujours le français, et le retour au français est immédiat.
   Jamais traduits : ce que l'utilisateur saisit, le contenu du fichier (noms compris : « Corps 1 » y reste
   « Corps 1 », il s'affiche « Body 1 »), le G-code, et sur une planche tout ce qui n'est pas un intitulé de l'application.
   Dictionnaire : une ligne « français <tab> anglais », {} = partie variable. Textes manquants : node tools/langue-extraire.cjs */
const LANGUES=[['fr','Français'],['en','English']];
const LANGUE_ATTRS=['title','placeholder','aria-label'];
let langue='fr',langueDico=null,langueObs=null,langueCache=new Map();
let langueGetAttr=null; // lecture brute des attributs (celle du navigateur), une fois langueLecteurs posé
let langueOrig=null; // nœud de texte → {fr,en} ; élément → {attribut:{fr,en}}

/* ---------- traduction d'une phrase ---------- */
function langueNorm(s){return s.replace(/[\s\u00a0\u202f\u2009]+/g,' ').replace(/’/g,"'");}
function langueDicoLire(txt){
  const exact=new Map(),modeles=[],compte=new Map();
  txt.split('\n').forEach(l=>{
    const i=l.indexOf('\t');if(i<1)return;
    const fr=langueNorm(l.slice(0,i).replace(/\\n/g,' ')),en=l.slice(i+1).replace(/\r$/,'').replace(/\\n/g,'\n');
    if(fr.indexOf('{}')<0){exact.set(fr,en);return;}
    const lit=fr.split('{}'),mots=[];
    // mots entiers sûrs : un mot collé à un trou (« copie{} ») peut s'allonger, il ne sert pas de repère
    lit.forEach((t,k)=>{const re=/[\p{L}\p{N}]+/gu;let m;while((m=re.exec(t))){
      if(m[0].length<2||(k>0&&m.index===0)||(k<lit.length-1&&m.index+m[0].length===t.length))continue;
      mots.push(m[0]);compte.set(m[0],(compte.get(m[0])||0)+1);}});
    modeles.push({fr,en,lit,mots,n:(lit.join('').match(/\p{L}/gu)||[]).length,re:null});
  });
  const index=new Map(),libres=[];
  modeles.forEach(p=>{
    if(!p.mots.length){libres.push(p);return;}
    const r=p.mots.reduce((a,b)=>compte.get(b)<compte.get(a)?b:a);
    if(!index.has(r))index.set(r,[]);index.get(r).push(p);
  });
  return {exact,index,libres,n:exact.size+modeles.length};
}
function langueModele(p,s){
  // rapide : tous les morceaux fixes présents, dans l'ordre
  let k=0;for(const t of p.lit){if(!t)continue;k=s.indexOf(t,k);if(k<0)return null;k+=t.length;}
  if(!p.re)p.re=new RegExp('^'+p.lit.map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('([^]*?)')+'$','u');
  const m=p.re.exec(s);return m&&m.slice(1);
}
// terminaison française collée à un mot (« face{} choisie{} ») : un nom anglais prend le pluriel, un participe ou un adjectif rien
const LANGUE_FIN=/^(s|x|e|es|nt|ent|é|ée|és|ées)$/;
const LANGUE_INVAR=/(ed|ble|ive|ing|[^s]s)$|^(exact|hidden|lost|kept|taken|read|done|first|most|here|all|in|on|it|find|retrieve|leave|follow|change|zero)$/i;
function langueRemplir(en,r,v){
  let t='',k=0,i=0,m;const re=/\{(\d*)\}/g;
  while((m=re.exec(en))){
    t+=en.slice(k,m.index);k=re.lastIndex;
    const j=m[1]?+m[1]-1:i++,x=r[j]===undefined?'':r[j],w=/\p{L}+$/u.exec(t);
    if(!w||!LANGUE_FIN.test(v[j]||'')){t+=x;continue;}
    if(!/^[sx]$/.test(v[j])||LANGUE_INVAR.test(w[0]))continue;
    if(/[^aeiou]y$/.test(t))t=t.slice(0,-1)+'ies';else t+=/(s|x|ch|sh)$/.test(t)?'es':'s';
  }
  return t+en.slice(k);
}
// → {t: texte, c: lettres reconnues}
let langueMemo=new Map(); // morceaux déjà traduits (les mêmes reviennent dans beaucoup de messages)
function langueTrad(s,prof){
  let r=langueMemo.get(s);if(r)return r;
  r=langueTradCalc(s,prof);
  if(prof<3){if(langueMemo.size>20000)langueMemo.clear();langueMemo.set(s,r);}
  return r;
}
function langueTradCalc(s,prof){
  const D=langueDico,m=/^([^\p{L}\p{N}]*)([^]*?)([^\p{L}\p{N})»%°]*)$/u.exec(s);
  const av=m[1],co=m[2],ap=m[3],L=x=>(x.match(/\p{L}/gu)||[]).length,n=L(co);
  if(!n)return {t:s,c:0};
  // nom du document : traduit s'il vient de l'application, jamais s'il vient de l'utilisateur (02-langue-noms.js)
  const K=langueNoms(),nt=s.trim();
  if(K.size&&(prof||!D.exact.has(nt))&&prof<6&&nt!==langueNomDico){
    if(K.has(nt))return {t:s.replace(nt,()=>langueNom(nt)),c:n};
    if(K.has(co))return {t:av+langueNom(co)+ap,c:n};
  }
  let e=D.exact.get(co);if(e!==undefined)return {t:av+e+ap,c:n};
  // parenthèse ou guillemet fermant qui n'appartient pas au texte relevé
  const q=/^([^]*?[\p{L}\p{N}.…!?])([)»%°\s]+)$/u.exec(co);
  if(q&&(e=D.exact.get(q[1].replace(/[.…!?]+$/,'')))!==undefined)return {t:av+e+(/[.…!?]+$/.exec(q[1])||[''])[0]+q[2]+ap,c:n};
  if(prof>5)return {t:s,c:0};
  let best={t:s,c:0};
  const cand=D.libres.slice();
  new Set(co.match(/[\p{L}\p{N}]+/gu)||[]).forEach(w=>{const a=D.index.get(w);if(a)cand.push(...a);});
  const tient=[];
  for(const p of cand){
    if(p.n>n)continue;
    let v=langueModele(p,co),a=av,z=ap;
    if(!v&&(av||ap)){v=langueModele(p,s.trim());if(v){a=/^\s*/.exec(s)[0];z=/\s*$/.exec(s)[0];}}
    if(v)tient.push({p,v,a,z});
  }
  tient.sort((x,y)=>y.p.n-x.p.n);
  for(const {p,v,a,z} of tient.slice(0,prof?3:6)){
    let c=p.n,tout=true;
    const r=v.map(x=>{const y=langueTrad(x,prof+1);c+=y.c;if(y.c<L(x))tout=false;return y.t;});
    if(p.n<4&&!tout)continue; // « {} de {} » ne tient que si tout le reste est connu
    const t=langueRemplir(p.en,r,v);
    if(c>best.c)best={t:a+t+z,c};
    if(best.c>=n)return best;
  }
  // plusieurs messages bout à bout : on traduit chaque tronçon
  for(const sep of [/([.!?] +(?=[\p{Lu}(⚠]))/u,/( · | — | \| |\s*→\s*)/,/(\. |: | ; |! |\? )/,/(, | \(|\) )/]){
    const pa=s.split(sep);if(pa.length<3)continue;
    let c=0;const t=pa.map((x,i)=>{if(i%2)return x;const y=langueTrad(x,prof+1);c+=y.c;return y.t;}).join('');
    if(c>best.c)best={t,c};
    if(best.c>=n)break;
  }
  return best;
}
function langueTxt(s){
  // traduction d'un texte affiché ; rend le texte tel quel en français
  if(langue==='fr'||!langueDico||typeof s!=='string'||!/\p{L}{2}/u.test(s))return s;
  if(/^[\s\d.,+\-−×°ØR∅()]*(mm|cm|deg|min|px|kg|Mo|Ko|ms)?[²³]?\s*$/.test(s))return s;
  langueNoms(); // les noms du document ont pu changer
  let t=langueCache.get(s);if(t!==undefined)return t;
  if(s.length>4000)return s;
  t=s.split(/(\n+)/).length>1&&!langueDico.exact.has(langueNorm(s).trim())?langueLignes(s):langueUne(s);
  if(langueCache.size>20000)langueCache.clear();
  langueCache.set(s,t);return t;
}
function langueUne(s){
  const r=langueTrad(langueNorm(s),0);if(!r.c)return s;
  // les guillemets français encadrent les noms : ils suivent la langue du message traduit
  return r.t.replace(/« ?/g,'“').replace(/ ?»/g,'”').replace(/([\p{L}\p{N})”%]) ([:;!?])(?=\s|$)/gu,'$1$2');
}
function langueLignes(s){
  // un message sur plusieurs lignes est d'abord cherché en entier, sinon ligne par ligne
  const n=(s.match(/\p{L}/gu)||[]).length,tot=langueTrad(langueNorm(s),0);
  if(tot.c>=n)return langueUne(s);
  return s.split(/(\n+)/).map((x,i)=>i%2?x:(/\p{L}{2}/u.test(x)?langueUne(x):x)).join('');
}

/* ---------- la page ---------- */
const LANGUE_PLANCHE=/\b(mepTitleText|mepLbl|mepSecBtnTxt|mepVcTxt)\b/;
const LANGUE_ENTETES=/^(IND\.|NOM|MODIFICATION|DÉSIGNATION|MATIÈRE|RÉFÉRENCE|REP\.?|QTÉ\.?|QTE|NB|MASSE|OBSERVATIONS?|INDICE)$/;
// même mot français, autre mot anglais selon l'endroit
const LANGUE_CONTEXTE=[
  ['#mfBrTabs',{'Plan':'Drawing'}],
  ['#mfRibbon .mfPlan',{'Sortie':'Output','Annulé':'Void','Face':'Front','Repère':'Datum'}],
  ['#mfRibbon .mfCao',{'Joint':'O-ring','Ensembles':'Arrange','Modifier':'Modify','Corps':'New body'}],
  ['#mepSide',{'Sortie':'Output','Fin':'Thin'}],
  ['#skToolbar,.mfRes,.mfFiT',{'Annuler':'Undo'}],
  ['#e3Bar,#e3cRuban',{'Fin':'Finish','Face':'Front'}],
  ['#props .pnl-row>label',{'Fin':'End'}],
  ['#mfRibbon .mfFao,#faoTreeWrap,[class^="fao-"]',{'Pas':'Step','Brut':'Stock','Perçage':'Drilling','Entrée':'Lead-in','Sortie':'Lead-out','Droite':'Straight'}],
  ['#mfRibbon .mfTour',{'Reprise':'2nd side'}]
];
const LANGUE_CTX_MOTS=new Set(LANGUE_CONTEXTE.flatMap(x=>Object.keys(x[1])));
function langueIci(v,p){
  if(p&&p.dataset&&p.dataset.en&&v.trim())return p.dataset.en; // cas unique : data-en="…" posé sur l'élément
  if(p&&p.closest&&p.closest('.nm')&&langueNoms().has(langueNorm(v).trim()))return langueNom(v); // ligne de l'arbre
  const m=/^(\s*)(.*?)(\s*▾?\s*)$/.exec(v);
  if(m&&LANGUE_CTX_MOTS.has(m[2])&&p&&p.closest)for(const [sel,T] of LANGUE_CONTEXTE)if(T[m[2]]&&p.closest(sel))return m[1]+T[m[2]]+m[3];
  return langueTxt(v);
}
function langueExclu(p,txt){
  if(!p)return false;
  const g=p.tagName;if(g==='SCRIPT'||g==='STYLE'||g==='TEXTAREA'||g==='style'||g==='script')return true;
  if(p.isContentEditable)return true;
  if(p.closest&&p.closest('[data-langue="non"]'))return true;
  // planche : intitulés de l'application seulement, jamais les textes et valeurs du dessinateur
  const sv=p.ownerSVGElement;
  if(sv&&p.closest('#mepSvg')){
    const cl=(p.getAttribute('class')||'')+' '+((p.parentNode&&p.parentNode.getAttribute&&p.parentNode.getAttribute('class'))||'');
    return !(LANGUE_PLANCHE.test(cl)||(/\bmepRevText\b/.test(cl)&&LANGUE_ENTETES.test(String(txt).trim())));
  }
  return false;
}
function langueNoeud(n){
  const v=n.data,o=langueOrig.get(n);
  if(o&&o.en===v)return;
  if(o)langueOrig.delete(n);
  if(n.parentNode&&n.parentNode.tagName==='STYLE'){ // titres écrits dans la feuille de style (thèmes)
    const c=v.replace(/content:"([^"\\]{3,})"/g,(m,t)=>'content:"'+langueTxt(t)+'"');
    if(c!==v){langueOrig.set(n,{fr:v,en:c});n.data=c;}
    return;
  }
  if(!v||!/\p{L}{2}/u.test(v)||langueExclu(n.parentNode,v))return;
  const p=n.parentNode,t=langueIci(v,p);if(t===v)return;
  // une option sans valeur propre vaut son texte : on fige la valeur française avant de traduire
  if(p&&p.tagName==='OPTION'&&!p.hasAttribute('value'))p.setAttribute('value',v.trim().replace(/\s+/g,' '));
  langueOrig.set(n,{fr:v,en:t});n.data=t;
}
function langueAttr(el,a){
  const v=langueGetAttr.call(el,a); // valeur AFFICHÉE
  let o=langueOrig.get(el);
  if(o&&o[a]&&o[a].en===v)return;
  if(o)delete o[a];
  if(!v||langueExclu(el,v))return;
  const t=langueTxt(v);if(t===v)return;
  if(!o){o={};langueOrig.set(el,o);}
  o[a]={fr:v,en:t};el.setAttribute(a,t);
}
function langueParcours(racine,fTexte,fElem){
  if(racine.nodeType===3){fTexte(racine);return;}
  if(racine.nodeType!==1&&racine.nodeType!==9&&racine.nodeType!==11)return;
  if(racine.nodeType===1)fElem(racine);
  const w=document.createTreeWalker(racine,5);let n;
  while((n=w.nextNode())){if(n.nodeType===3)fTexte(n);else fElem(n);}
}
function langueElem(el){for(const a of LANGUE_ATTRS)if(el.hasAttribute(a))langueAttr(el,a);}
function langueMutations(L){
  for(const m of L){
    if(m.type==='characterData')langueNoeud(m.target);
    else if(m.type==='attributes'){if(m.target.hasAttribute(m.attributeName))langueAttr(m.target,m.attributeName);}
    else m.addedNodes.forEach(n=>{if(n.isConnected)langueParcours(n,langueNoeud,langueElem);});
  }
}
/* Le code relit parfois ce qu'il a affiché (« le bouton qui s'appelle Valider ») : il doit retrouver le français.
   Posé une seule fois, au premier passage à l'anglais ; sans effet sur ce qui n'a pas été traduit. */
function langueLecteurs(){
  if(langueGetAttr)return;
  const gA=Element.prototype.getAttribute,dT=Object.getOwnPropertyDescriptor(Node.prototype,'textContent'),
    dI=Object.getOwnPropertyDescriptor(HTMLElement.prototype,'title');
  langueGetAttr=gA;
  const at=(el,a,v)=>{if(langue==='fr'||v===null)return v;const o=langueOrig.get(el);return o&&o[a]&&o[a].en===v?o[a].fr:v;};
  Element.prototype.getAttribute=function(a){return at(this,a,gA.call(this,a));};
  Object.defineProperty(HTMLElement.prototype,'title',{configurable:true,enumerable:true,set:dI.set,get(){return at(this,'title',dI.get.call(this));}});
  const un=n=>{const o=langueOrig.get(n);return o&&o.en===n.data?o.fr:n.data;};
  Object.defineProperty(Node.prototype,'textContent',{configurable:true,enumerable:true,set:dT.set,get(){
    if(langue==='fr')return dT.get.call(this);
    if(this.nodeType===3)return un(this);
    // le dessin (planche, export DXF) se relit tel qu'il est affiché
    if(this.nodeType!==1||this.ownerSVGElement||!this.firstChild)return dT.get.call(this);
    if(this.firstChild===this.lastChild&&this.firstChild.nodeType===3)return un(this.firstChild);
    const w=document.createTreeWalker(this,4);let s='',n;while((n=w.nextNode()))s+=un(n);return s;
  }});
  // textes peints (cube de vue, règles, film) et boîtes du navigateur
  const C=typeof CanvasRenderingContext2D!=='undefined'&&CanvasRenderingContext2D.prototype;
  if(C)['fillText','strokeText','measureText'].forEach(k=>{const f=C[k];C[k]=function(t,...r){return f.call(this,langue==='fr'?t:langueTxt(String(t)),...r);};});
  ['alert','confirm','prompt'].forEach(k=>{const f=window[k];if(typeof f==='function')window[k]=function(t,...r){return f.call(window,langueTxt(String(t===undefined?'':t)),...r);};});
}
function langueAppliquer(l){
  if(!LANGUES.some(x=>x[0]===l))l='fr';
  if(l===langue)return langue;
  if(langueObs){langueObs.disconnect();langueObs=null;}
  if(langue!=='fr'&&langueOrig){ // retour au français : chaque texte d'origine est remis
    const O=langueOrig;
    langueParcours(document.documentElement,n=>{const o=O.get(n);if(o&&o.en===n.data)n.data=o.fr;},
      el=>{const o=O.get(el);if(o)for(const a in o)if(langueGetAttr.call(el,a)===o[a].en)el.setAttribute(a,o[a].fr);});
  }
  langue=l;langueCache.clear();langueMemo.clear();
  document.documentElement.setAttribute('lang',l);
  if(l!=='fr'){
    langueDico=langueDicoLire(LANGUE_EN);
    langueOrig=new WeakMap();langueLecteurs();
    langueParcours(document.documentElement,langueNoeud,langueElem);
    langueObs=new MutationObserver(langueMutations);
    langueObs.observe(document.documentElement,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:LANGUE_ATTRS});
  }else langueDico=null;
  return langue;
}
function langueChoisir(l){
  langueAppliquer(l);
  try{localStorage.setItem('conceptcad_langue',langue);}catch(e){}
  try{window.dispatchEvent(new Event('conceptcad-langue'));}catch(e){} // ce qui est peint (cube de vue, planche) se redessine
}
// au démarrage : le choix gardé sur ce poste ; sans choix, français (jamais la langue du navigateur)
try{
  if(typeof window!=='undefined'&&typeof MutationObserver==='function'&&document.createTreeWalker&&localStorage.getItem('conceptcad_langue')==='en')langueAppliquer('en');
}catch(e){try{console.warn('[langue]',e);}catch(_){}}
