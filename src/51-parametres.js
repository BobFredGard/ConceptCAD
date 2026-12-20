/* ---------- paramètres utilisateur & cotes nommées (2026-10-16-002) ----------
   Comme Fusion 360 :
   • dans la saisie d'une cote, « R_cong = 5 » NOMME la cote (nom choisi par l'utilisateur) ;
   • une autre cote peut valoir « R_cong », « R_cong*2 », « (L - 2*R_cong)/3 »… (ƒx) ;
   • des paramètres libres (doc.params : nom + expression) se gèrent dans la fenêtre ƒx.
   Unités : celles AFFICHÉES par la cote (mm, Ø pour une cote de diamètre ou depuis un
   axe, degrés pour un angle). sin/cos/tan en degrés. Décimale « 12,5 » acceptée ;
   arguments séparés par « ; » (ou « , » suivi d'un espace).
   V0.35.4 : condition if(test ; alors ; sinon) — test avec < > <= >= == != (ou <>), and( ) / or( ) / not( ),
   seule la branche retenue est évaluée ; roundmoins / roundplus (x ; pas) : arrondi inférieur /
   supérieur au multiple du pas (1 par défaut) ; round(x ; pas) au plus proche. Noms de fonctions
   sans casse (« RoundPlus », « IF », « Si »).
   Une cote nommée sert de paramètre partout (toutes esquisses) ; modifier sa valeur
   met à jour les cotes qui en dépendent, dans toutes les esquisses, puis le modèle. */
const parStep=(f,x,p)=>{p=Math.abs(p==null?1:p);if(!(p>0))throw new Error('pas d’arrondi nul');const q=x/p,r=Math.round(q);return(Math.abs(q-r)<1e-9?r:f(q))*p;};
const PAR_FN={sqrt:Math.sqrt,abs:Math.abs,min:Math.min,max:Math.max,floor:Math.floor,ceil:Math.ceil,
  round:(x,p)=>parStep(Math.round,x,p),roundmoins:(x,p)=>parStep(Math.floor,x,p),roundplus:(x,p)=>parStep(Math.ceil,x,p),
  and:(...a)=>a.every(Boolean)?1:0,or:(...a)=>a.some(Boolean)?1:0,not:x=>x?0:1,
  sin:x=>Math.sin(x*Math.PI/180),cos:x=>Math.cos(x*Math.PI/180),tan:x=>Math.tan(x*Math.PI/180),
  asin:x=>Math.asin(x)*180/Math.PI,acos:x=>Math.acos(x)*180/Math.PI,atan:x=>Math.atan(x)*180/Math.PI};
const PAR_CONST={pi:Math.PI,PI:Math.PI};
const PAR_ID=/^[A-Za-z_][A-Za-z0-9_]*$/;
function parEval(src,lookup){
  // descente récursive : + - * / ^ ( ) fonctions, noms → lookup(nom)
  let s=String(src==null?'':src).trim().replace(/(\d),(\d)/g,'$1.$2').replace(/\s*(mm|°|deg)\s*$/i,'');
  let i=0,dry=0; // dry > 0 : branche non retenue d'un if — lue (syntaxe) mais sans erreur de calcul
  const sp=()=>{while(i<s.length&&/\s/.test(s[i]))i++;};
  const err=m=>{throw new Error(m);};
  const cmp=()=>{let v=expr();for(;;){sp();const m=/^(<=|>=|==|!=|<>|<|>|=(?!=))/.exec(s.slice(i));if(!m)return v;i+=m[0].length;const w=expr(),o=m[0];
    v=(o==='<'?v<w:o==='>'?v>w:o==='<='?v<=w+1e-9:o==='>='?v>=w-1e-9:(o==='=='||o==='=')?Math.abs(v-w)<1e-9:Math.abs(v-w)>=1e-9)?1:0;}};
  const expr=()=>{let v=term();for(;;){sp();const c=s[i];if(c==='+'){i++;v+=term();}else if(c==='-'){i++;v-=term();}else return v;}};
  const term=()=>{let v=unary();for(;;){sp();const c=s[i];if(c==='*'){i++;v*=unary();}else if(c==='/'){i++;const d=unary();if(d===0){if(dry){v=0;continue;}err('division par zéro');}v/=d;}else return v;}};
  const unary=()=>{sp();if(s[i]==='-'){i++;return -unary();}if(s[i]==='+'){i++;return unary();}return pow();};
  const pow=()=>{const b=atom();sp();if(s[i]==='^'){i++;return Math.pow(b,unary());}return b;};
  const atom=()=>{
    sp();const c=s[i];
    if(c==='('){i++;const v=cmp();sp();if(s[i]!==')')err('« ) » manquante');i++;return v;}
    const mN=/^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(s.slice(i));
    if(mN){i+=mN[0].length;let v=parseFloat(mN[0]);
      // V0.11.23 : unité collée au nombre (« 2 cm + 3 », « 1 in », « 1.5 rad ») — mm, cm, m, in / ", ° / deg, rad.
      // Avant : seul « mm » en fin d'expression était toléré (« 5 mm + 3 » refusé).
      const mU=/^\s*(mm|cm|m|in|"|°|deg|rad)(?![A-Za-z0-9_])/.exec(s.slice(i));
      if(mU){i+=mU[0].length;const u=mU[1];v*=u==='cm'?10:u==='m'?1000:(u==='in'||u==='"')?25.4:u==='rad'?180/Math.PI:1;}
      return v;}
    const mI=/^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i));
    if(mI){
      const nm=mI[0];i+=nm.length;sp();
      if(s[i]==='('){
        const ln=nm.toLowerCase();
        if(ln==='if'||ln==='si'){ // if(test ; alors ; sinon) : la branche écartée est lue sans être calculée
          i++;const t=cmp();sp();if(s[i]!==';'&&s[i]!==',')err('if(test ; alors ; sinon) : « ; » manquant');i++;
          if(!t)dry++;const a=cmp();if(!t)dry--;sp();
          if(s[i]!==';'&&s[i]!==',')err('if(test ; alors ; sinon) : « sinon » manquant');i++;
          if(t)dry++;const b=cmp();if(t)dry--;sp();
          if(s[i]!==')')err('« ) » manquante');i++;return t?a:b;
        }
        const f=Object.prototype.hasOwnProperty.call(PAR_FN,ln)?PAR_FN[ln]:null;if(!f)err('fonction inconnue « '+nm+' »');
        i++;const args=[];sp();
        if(s[i]!==')'){for(;;){args.push(cmp());sp();if(s[i]===';'||s[i]===','){i++;continue;}break;}}
        sp();if(s[i]!==')')err('« ) » manquante');i++;
        if(dry){try{return f.apply(null,args);}catch(e){return 0;}}
        return f.apply(null,args);
      }
      if(Object.prototype.hasOwnProperty.call(PAR_CONST,nm))return PAR_CONST[nm];
      if(dry){try{return lookup(nm);}catch(e){return 0;}}
      return lookup(nm);
    }
    err(i>=s.length?'expression incomplète':'caractère inattendu « '+c+' »');
  };
  if(!s)err('expression vide');
  const v=cmp();sp();
  if(i<s.length)err('caractère inattendu « '+s[i]+' »');
  if(!isFinite(v))err('résultat non fini');
  return v;
}
function parIsNumber(t){return /^\s*[+-]?(\d+([.,]\d*)?|[.,]\d+)\s*$/.test(String(t));}
function parDimUser(d){return d.type==='angle'?d.value*180/Math.PI:(d.dia?2*d.value:d.value);}
function parDimFromUser(d,f){return d.type==='angle'?f*Math.PI/180:(d.dia?f/2:f);}
function parAll(){
  const m=new Map();
  // V0.47.0 : paramètres venus d'un autre fichier (52-derivee) ; un nom local l'emporte
  (doc.derive||[]).forEach(L=>(L.params||[]).forEach(p=>{if(p&&p.name)m.set(p.name,{kind:'dparam',p,L});}));
  (doc.params||[]).forEach(p=>{if(p&&p.name)m.set(p.name,{kind:'param',p});});
  (doc.sketches||[]).forEach(sk=>(sk.dims||[]).forEach(d=>{if(d&&d.name)m.set(d.name,{kind:'dim',d,sk});}));
  parHolders().forEach(({h,f})=>{if(h.pname)Object.keys(h.pname).forEach(k=>{const nm=h.pname[k];if(nm)m.set(nm,{kind:'feat',h,k,f});});});
  return m;
}
// 2026-10-16-008 : valeurs des FONCTIONS 3D (distance d'extrusion, Ø et profondeurs de perçage,
// rayons de congé, angles…) : h.expr[clé] = expression, h.pname[clé] = nom. Porteurs : la
// fonction, son taraudage (f.thread) et chaque arête d'un congé / chanfrein exact (f.edges[i]).
function parHolders(){
  const out=[];
  (doc.features||[]).forEach(f=>{if(!f||f.repeatId)return;out.push({h:f,f}); // instances de répétition : elles suivent leur source
    if(f.thread&&typeof f.thread==='object')out.push({h:f.thread,f});
    (Array.isArray(f.edges)?f.edges:[]).forEach(s=>{if(s&&typeof s==='object')out.push({h:s,f});});});
  // géométrie de construction : distances, angles, décalages (cg.p) — 78-construction-modele.js
  (doc.cgeo||[]).forEach(c=>{if(c&&c.p&&typeof c.p==='object')out.push({h:c.p,f:c});});
  // V0.95.0 : FAO (posages, opérations, zones, bridage) et mise en plan — tout objet qui PORTE une
  // formule ou un nom ƒx (h.expr / h.pname) est un porteur ; f = posage (FAO) ou l'objet lui-même.
  const fx=(o,f,kind,d)=>{
    if(!o||typeof o!=='object'||d>7)return;
    if(Array.isArray(o)){if(!o.length||o.length>2000||typeof o[0]!=='object')return;o.forEach(x=>fx(x,f,kind,d+1));return;}
    if((o.expr&&typeof o.expr==='object')||(o.pname&&typeof o.pname==='object'))out.push({h:o,f:f||o,kind});
    for(const k in o){if(k[0]==='_'||k==='expr'||k==='pname'||k==='exprErr')continue;const v=o[k];if(v&&typeof v==='object')fx(v,f,kind,d+1);}
  };
  (doc.sketches||[]).forEach(s=>(s.entities||[]).forEach(e=>{if(e&&e.t==='rep')out.push({h:e,f:s,kind:'skrep'});})); // répétitions d'esquisse (50-esquisse-99)
  // valeurs rangées plus bas dans une fonction (étapes de « Déplacer un corps », placement d'un perçage…) :
  // kind vide = valeur de fonction (nom et répétitions à jour, rejeu)
  (doc.features||[]).forEach(f=>{if(!f||f.repeatId)return;
    for(const k in f){if(k[0]==='_'||k==='edges'||k==='thread'||k==='expr'||k==='pname'||k==='exprErr'||k==='brep'||k==='children')continue;const v=f[k];if(v&&typeof v==='object')fx(v,f,null,1);}});
  try{if(doc.fao&&Array.isArray(doc.fao.setups))doc.fao.setups.forEach(s=>fx(s,s,'fao',0));}catch(e){}
  try{if(doc.fao&&typeof doc.fao==='object')for(const k in doc.fao)if(k!=='setups'&&k[0]!=='_')fx(doc.fao[k],null,'fao',1);}catch(e){} // corps et esquisses FAO (murs)…
  try{if(doc.mep&&typeof doc.mep==='object')fx(doc.mep,null,'mep',0);}catch(e){}
  try{(doc.esq3d||[]).forEach(s=>fx(s,s,'e3',0));}catch(e){} // cotes des esquisses 3D (54-esquisse-3d-solveur)
  return out;
}
// Copie d'un objet sans ses formules (expr / pname / exprErr) : les clés de cache FAO n'en dépendent pas
// (une formule qui donne la même valeur ne périme aucun parcours). Rendu tel quel s'il n'en porte pas.
function parSansFx(v){
  if(!v||typeof v!=='object'||Array.isArray(v)||!(v.expr||v.pname||v.exprErr))return v;
  const o={};for(const k in v)if(k!=='expr'&&k!=='pname'&&k!=='exprErr')o[k]=v[k];return o;
}
// V0.31.1 : QUANTITÉS (nombres sans unité). Un paramètre n'a pas d'unité : c'est la fonction
// qui la donne. Clé virtuelle « qty » = quantité affichée, original compris, rangée dans
// h.copies (= quantité − 1) ; arrondie à l'entier, au moins 2.
const PAR_QTY={qty:'copies',qty2:'copies2'};
function parHolderKey(k){return PAR_QTY[k]||k;}
function parHolderVal(h,k){
  if(PAR_QTY[k])return repMaxCopies(h[PAR_QTY[k]])+1;
  const v=+h[k];return k==='distance'?Math.abs(v):v;}
function parHolderSet(h,k,v){
  if(PAR_QTY[k]){
    const n=Math.round(v);if(!(n>=2))throw new Error('quantité < 2 ('+(+(+v).toFixed(4))+')');
    const c=repMaxCopies(n-1),rk=PAR_QTY[k];
    if((+h[rk]||1)!==c){h[rk]=c;return true;}
    return false;
  }
  // distance d'extrusion : la saisie est une COURSE (positive), le sens reste celui choisi
  if(k==='distance'){const sg=(+h[k]<0)?-1:1;v=sg*Math.abs(v);}
  if(Math.abs((+h[k]||0)-v)>1e-9){h[k]=v;return true;}
  return false;
}
const parPending=new Set(); // esquisses dont une cote a changé, à résoudre (survit aux évaluations intermédiaires)
function parResolve(){
  // Évalue paramètres et cotes ƒx (ordre de dépendance, cycles détectés). Une cote dont
  // l'expression échoue garde sa dernière valeur et porte d.exprErr (⚠ à l'écran).
  (doc.sketches||[]).forEach(skValsNote); // valeur de départ des cotes, avant que les expressions les changent
  const m=parAll(),val=new Map(),busy=new Set(),changed=new Set();
  const get=nm=>{
    if(val.has(nm))return val.get(nm);
    const e=m.get(nm);if(!e)throw new Error('« '+nm+' » inconnu');
    if(e.kind==='dparam'){const dv=+e.p.value;if(!isFinite(dv))throw new Error('« '+nm+' » sans valeur');val.set(nm,dv);return dv;}
    if(busy.has(nm))throw new Error('référence circulaire (« '+nm+' »)');
    busy.add(nm);let v;
    try{
      const ex=e.kind==='param'?e.p.expr:(e.kind==='feat'?(e.h.expr&&e.h.expr[e.k]):e.d.expr);
      v=(ex!=null&&String(ex).trim()!=='')?parEval(ex,get):(e.kind==='param'?+e.p.value:(e.kind==='feat'?parHolderVal(e.h,e.k):parDimUser(e.d)));
    }finally{busy.delete(nm);}
    if(!isFinite(v))throw new Error('« '+nm+' » sans valeur');
    val.set(nm,v);return v;
  };
  (doc.params||[]).forEach(p=>{if(!p)return;try{p.value=p.name?get(p.name):parEval(p.expr,get);delete p.err;}catch(e){p.err=e.message;}});
  (doc.sketches||[]).forEach(sk=>(sk.dims||[]).forEach(d=>{
    if(!d||d.ref||d.expr==null||String(d.expr).trim()==='')return;
    try{
      const v=d.name?get(d.name):parEval(d.expr,get);
      if(!(v>0)||(d.type==='angle'&&v>=180))throw new Error('valeur hors domaine ('+(+v.toFixed(4))+')');
      const nv=parDimFromUser(d,v);
      if(Math.abs(nv-d.value)>1e-9){d.value=nv;changed.add(sk);parPending.add(sk);}
      delete d.exprErr;
    }catch(e){d.exprErr=e.message;}
  }));
  let featChanged=false;const kinds=new Set();
  parHolders().forEach(({h,f,kind})=>{
    if(!h.expr)return;
    Object.keys(h.expr).forEach(k=>{
      const ex=h.expr[k];if(ex==null||String(ex).trim()===''){delete h.expr[k];return;}
      try{
        const nm=h.pname&&h.pname[k];
        const v=nm?get(nm):parEval(ex,get);
        if(!isFinite(v))throw new Error('valeur non finie');
        if(parHolderSet(h,k,v)){if(kind==='skrep'){changed.add(f);parPending.add(f);}else if(kind)kinds.add(kind);else{featChanged=true;f._fxDirty=1;}}
        if(h.exprErr)delete h.exprErr[k];
      }catch(err){h.exprErr=h.exprErr||{};h.exprErr[k]=err.message;}
    });
  });
  return{changed:[...changed],get,featChanged,kinds};
}
function parApplyAll(){
  // Réévalue tout et résout les esquisses dont une cote a changé (y compris l'esquisse ouverte).
  const r=parResolve();
  const todo=[...parPending];parPending.clear();
  todo.forEach(sk=>{if((doc.sketches||[]).indexOf(sk)>=0){try{solveSketch(sk);}catch(e){}}});
  // fonctions 3D dont une valeur ƒx a changé : nom à jour + instances de répétition resynchronisées
  (doc.features||[]).forEach(f=>{if(!f||!f._fxDirty)return;delete f._fxDirty;
    // V1.1.2 : un Perçage piloté par un paramètre ou une cote 3D garde un nom juste (« Ø7 lamé Ø14 »)
    try{const nm=({extrude:typeof extName==='function'?extName:null,revolve:typeof revolveName==='function'?revolveName:null,xmove:typeof mvName==='function'?mvName:null,xdraft:typeof draftName==='function'?draftName:null,hole:typeof holeName==='function'&&!f.kw?holeName:null})[f.type];if(nm)f.name=nm(f);}catch(e){}
    try{if(typeof repSyncForFeature==='function'&&!f.repeatId)repSyncForFeature(f);}catch(e){}});
  // V0.95.0 : une valeur FAO ou de mise en plan liée à un paramètre a changé : brut, parcours périmés, feuille
  if(r.kinds&&r.kinds.has('fao')){try{if(typeof faoStock==='function')faoStock();}catch(e){}try{if(typeof faoChanged==='function')faoChanged();}catch(e){}}
  try{const E=e3List().filter(e3FxSolve);if(E.length){c3Dirty();if(E.some(s=>swE3User(s.id)))r.featChanged=true;sk3dRedessine();if(e3Mode)e3Refresh();}}catch(e){} // esquisses 3D : le tracé suit
  if(r.kinds&&r.kinds.has('mep')){try{if(typeof window!=='undefined'&&typeof window.mepFxRedraw==='function')window.mepFxRedraw();}catch(e){}}
  return r;
}
function parNameCheck(nm,selfDim,selfParam,selfH,selfK){
  if(!PAR_ID.test(nm))return'Nom invalide « '+nm+' » : lettres, chiffres, _ (sans espace ni accent, pas de chiffre en tête).';
  if(PAR_FN[nm]||Object.prototype.hasOwnProperty.call(PAR_CONST,nm))return'« '+nm+' » est réservé (fonction / constante).';
  const e=parAll().get(nm);
  // selfH._fxOf : porteur provisoire d'une commande en cours d'ÉDITION (copie de la fonction éditée)
  if(e&&!((e.kind==='dim'&&e.d===selfDim)||(e.kind==='param'&&e.p===selfParam)||(e.kind==='feat'&&((e.h===selfH&&e.k===selfK)||(selfH&&selfH._fxOf===e.h&&e.k===((selfH._fxKeys&&selfH._fxKeys[selfK])||selfK))))))return'Le nom « '+nm+' » est déjà utilisé.';
  return true;
}
function parRename(oldN,newN){
  try{if(typeof cfgRename==='function')cfgRename(oldN,newN);}catch(e){} // V0.8.4 : colonne de configuration
  // renomme partout dans les expressions (mot entier)
  if(!oldN||!newN||oldN===newN)return;
  const re=new RegExp('\\b'+oldN+'\\b','g');
  (doc.params||[]).forEach(p=>{if(p&&p.expr)p.expr=String(p.expr).replace(re,newN);});
  (doc.sketches||[]).forEach(sk=>(sk.dims||[]).forEach(d=>{if(d&&d.expr)d.expr=String(d.expr).replace(re,newN);}));
  parHolders().forEach(({h})=>{if(h.expr)Object.keys(h.expr).forEach(k=>{h.expr[k]=String(h.expr[k]).replace(re,newN);});});
  try{if(typeof c3FxRename==='function')c3FxRename(re,oldN,newN);}catch(e){} // V1.1.2 : formules tapées sur les cotes 3D (92)
}
function parFxSet(h,k,txt){
  // Saisie « [nom =] valeur|expression » sur une valeur de fonction 3D. Retour {ok,v}|{ok:false,msg}.
  // ok + v : la valeur numérique à appliquer (le code de la fonction l'applique lui-même).
  const s=String(txt==null?'':txt).trim();
  const mm=/^([A-Za-z_][A-Za-z0-9_]*)\s*=(?!=)\s*(.*)$/.exec(s);
  const name=mm?mm[1]:null,expr=(mm?mm[2]:s).trim();
  if(!expr)return{ok:false,msg:'Valeur vide.'};
  if(name){const ok=parNameCheck(name,null,null,h,k);if(ok!==true)return{ok:false,msg:ok};}
  const oldN=h.pname&&h.pname[k],oldE=h.expr&&h.expr[k];
  const restore=()=>{if(oldN!==undefined){h.pname=h.pname||{};h.pname[k]=oldN;}else if(h.pname)delete h.pname[k];
    if(oldE!==undefined){h.expr=h.expr||{};h.expr[k]=oldE;}else if(h.expr)delete h.expr[k];if(h.exprErr)delete h.exprErr[k];};
  if(name&&oldN&&name!==oldN)parRename(oldN,name);
  if(name){h.pname=h.pname||{};h.pname[k]=name;}
  if(parIsNumber(expr)){if(h.expr)delete h.expr[k];return{ok:true,v:parseFloat(expr.replace(',','.'))};}
  h.expr=h.expr||{};h.expr[k]=expr;
  const rk=parHolderKey(k),before=h[rk];
  // porteur hors document (commande en cours de création : congé, coque, répétition…) :
  // parResolve ne le voit pas, l'expression est évaluée ici avec les valeurs du document
  const inDoc=parHolders().some(x=>x.h===h);
  let v=NaN;
  try{const R=parResolve();if(!inDoc){v=parEval(expr,R.get);if(!isFinite(v))throw new Error('valeur non finie');}}
  catch(e){h.exprErr=h.exprErr||{};h.exprErr[k]=e.message;}
  if(h.exprErr&&h.exprErr[k]){const msg=h.exprErr[k];if(name&&oldN&&name!==oldN)parRename(name,oldN);restore();h[rk]=before;return{ok:false,msg:'Expression : '+msg};}
  if(inDoc)v=parHolderVal(h,k);
  else if(PAR_QTY[k]){const n=Math.round(v);if(!(n>=2)){if(name&&oldN&&name!==oldN)parRename(name,oldN);restore();return{ok:false,msg:'Expression : quantité < 2 ('+(+v.toFixed(4))+')'};}v=n;}
  h[rk]=before; // le code de la fonction applique la valeur (contrôles, nom, rejeu)
  return{ok:true,v};
}
function parFxCopy(src,dst,keys){
  // Reporte expression / nom ƒx d'un porteur provisoire (état d'une commande) vers la fonction
  // créée ou éditée. keys : ['angle'] ou {cléSource:cléCible}. Une valeur saisie en clair efface.
  if(!src||!dst)return dst;
  const M=Array.isArray(keys)?Object.fromEntries(keys.map(k=>[k,k])):keys;
  Object.keys(M).forEach(a=>{const b=M[a];
    const ex=src.expr&&src.expr[a],nm=src.pname&&src.pname[a];
    if(ex){dst.expr=dst.expr||{};dst.expr[b]=ex;}else if(dst.expr){delete dst.expr[b];if(!Object.keys(dst.expr).length)delete dst.expr;}
    if(nm){dst.pname=dst.pname||{};dst.pname[b]=nm;}
    if(dst.exprErr)delete dst.exprErr[b];});
  return dst;
}
function parFxFrom(f,dst,keys){
  // Inverse de parFxCopy : une commande ouverte en ÉDITION reprend les expressions de la fonction
  // (le champ affiche « nom = expression ») ; dst._fxOf évite que son propre nom soit « déjà utilisé ».
  if(!f||!dst)return dst;
  const M=Array.isArray(keys)?Object.fromEntries(keys.map(k=>[k,k])):keys;
  delete dst.expr;delete dst.pname;
  Object.keys(M).forEach(b=>{const a=M[b];
    if(f.expr&&f.expr[a]){dst.expr=dst.expr||{};dst.expr[b]=f.expr[a];}
    if(f.pname&&f.pname[a]){dst.pname=dst.pname||{};dst.pname[b]=f.pname[a];}});
  dst._fxOf=f;dst._fxKeys=M;
  return dst;
}
function parValueNow(nm){
  // valeur ACTUELLE d'un nom (sans réévaluer le document)
  const e=parAll().get(nm);if(!e)throw new Error('« '+nm+' » inconnu');
  if(e.kind==='dparam')return +e.p.value;
  if(e.kind==='param')return(e.p.value!=null&&isFinite(+e.p.value))?+e.p.value:parEval(e.p.expr,parValueNow);
  return e.kind==='feat'?parHolderVal(e.h,e.k):parDimUser(e.d);
}
function parFxNum(txt,h,k){
  // Lecture d'une saisie numérique : nombre, expression (L/2 + 3) ou, avec un porteur h/k,
  // « nom = expression » mémorisé comme parFx. Retour {ok,v}|{ok:false,msg}.
  const s=String(txt==null?'':txt).trim().replace(/\s*(mm|°|deg)\s*$/i,'');
  if(parIsNumber(s)){if(h&&h.expr&&h.expr[k])delete h.expr[k];return{ok:true,v:parseFloat(s.replace(',','.'))};}
  if(h)return parFxSet(h,k,s);
  if(/^\s*[A-Za-z_][A-Za-z0-9_]*\s*=(?!=)/.test(s))return{ok:false,msg:'« nom = valeur » : nommer n’est possible que sur une valeur de fonction.'};
  try{return{ok:true,v:parEval(s,parValueNow)};}catch(e){return{ok:false,msg:e.message};}
}
function parFx(inp,h,k,opt){
  // Branche un champ numérique de fonction 3D sur ƒx : appelé JUSTE APRÈS la création du champ
  // (avant ses propres gestionnaires) — une expression / « nom = » est mémorisée puis remplacée
  // par sa valeur numérique, que le gestionnaire existant applique comme d'habitude.
  if(!inp||!h)return inp;
  // V0.95.0 : partout, la formule reste affichée dans le champ après sa validation (opt.keep===false : non)
  if(!(opt&&opt.keep===false))inp._fxKeep=1;
  inp._parFx=1; // le filet global (parFxGlobal) laisse ce champ à son gestionnaire ƒx
  const ex=h.expr&&h.expr[k],nm=h.pname&&h.pname[k];
  if(ex||nm){inp.value=(nm?nm+' = ':'')+(ex||String(+parHolderVal(h,k).toFixed(4)).replace('.',','));
    inp.style.width=Math.max(parseInt(inp.style.width)||70,Math.min(240,8*inp.value.length+20))+'px';}
  inp.title=(inp.title?inp.title+' — ':'')+'ƒx : valeur, expression (L/2 + 3) ou « nom = valeur » pour la nommer';
  if(h.exprErr&&h.exprErr[k])inp.style.borderColor='#ff9f0a';
  const go=()=>{
    const s=String(inp.value).trim();
    if(inp._fxDone===s){
      // formule déjà appliquée et réaffichée (Entrée, sortie du champ) : les gestionnaires du champ qui
      // suivent lisent la VALEUR, jamais le texte (parseFloat(« 2*L ») donnerait 2), puis la formule revient
      if(inp._fxKeep&&inp._fxNumTxt!=null&&!parIsNumber(s)){const t=inp._fxNumTxt;inp.value=t;
        setTimeout(()=>{if(inp.isConnected&&inp.value===t){inp.value=s;}},0);}
      return;
    }
    if(parIsNumber(s)){if(h.expr&&h.expr[k]){delete h.expr[k];}inp._fxDone=s;return;}
    const r=parFxSet(h,k,s);
    if(!r.ok){try{faceEl.textContent='ƒx : '+r.msg;}catch(e){}inp.value=String(+parHolderVal(h,k).toFixed(4)).replace('.',',');inp._fxDone=inp.value;return;}
    inp.value=String(+r.v.toFixed(12)).replace('.',',');inp._fxDone=inp.value;inp._fxNumTxt=inp.value;
    // inp._fxKeep (les panneaux relisent leurs valeurs dans leur état, pas dans le champ) : une fois la valeur appliquée par le gestionnaire du champ, la formule reprend sa
    // place à l'écran (avant : le résultat « 4,51 » restait affiché, la formule semblait perdue).
    if(inp._fxKeep&&((h.expr&&h.expr[k])||(h.pname&&h.pname[k]))){
      const show=(h.pname&&h.pname[k]?h.pname[k]+' = ':'')+((h.expr&&h.expr[k])||inp.value),num=inp.value;
      setTimeout(()=>{if(!inp.isConnected||inp.value!==num)return;inp.value=show;inp._fxDone=show;
        inp.style.width=Math.max(parseInt(inp.style.width)||70,Math.min(240,8*show.length+20))+'px';},0);
    }
    try{faceEl.textContent='ƒx : '+(h.pname&&h.pname[k]?h.pname[k]+' = ':'')+(h.expr&&h.expr[k]?h.expr[k]+' → ':'')+(+r.v.toFixed(4));}catch(e){}
  };
  inp.addEventListener('change',go);
  // Traverser le champ sans rien y changer ne fait rien (avant : « Dist = 30 » devenait « 30 » à l'écran).
  const base=inp.value;
  inp.addEventListener('blur',()=>{if(inp.value!==base)go();});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter')go();});
  return inp;
}
function parDimInputText(d){
  // texte proposé dans la saisie : « nom = expression » / « nom = valeur » / expression / valeur
  const base=d.type==='angle'?String(+(d.value*180/Math.PI).toFixed(2)):String(+(+(d.dia?2*d.value:d.value)).toFixed(4));
  const rhs=(d.expr!=null&&String(d.expr).trim()!=='')?String(d.expr):base;
  return (d.name?d.name+' = ':'')+rhs;
}
function parDimCommit(sk,d,txt){
  // Applique une saisie « [nom =] valeur|expression » à la cote d. Retour {ok,nv}|{ok:false,msg}.
  const s=String(txt==null?'':txt).trim();
  const mm=/^([A-Za-z_][A-Za-z0-9_]*)\s*=(?!=)\s*(.*)$/.exec(s);
  const name=mm?mm[1]:null,expr=(mm?mm[2]:s).trim().replace(/^[ØøR∠]\s*(?=[\d.,(-])/,''); // V0.11.23 : « Ø20 », « R5 », « ∠45 » acceptés tels qu'affichés
  if(!expr)return{ok:false,msg:'Valeur vide.'};
  if(name){const ok=parNameCheck(name,d,null);if(ok!==true)return{ok:false,msg:ok};}
  const old={name:d.name,expr:d.expr,value:d.value};
  const restore=()=>{if(old.name!==undefined)d.name=old.name;else delete d.name;if(old.expr!==undefined)d.expr=old.expr;else delete d.expr;d.value=old.value;delete d.exprErr;};
  if(name&&old.name&&name!==old.name)parRename(old.name,name);
  if(name)d.name=name;
  let f;
  if(parIsNumber(expr)){f=parseFloat(expr.replace(',','.'));delete d.expr;}
  else{
    d.expr=expr;
    try{parResolve();}catch(e){d.exprErr=e.message;}
    if(d.exprErr){const msg=d.exprErr;if(name&&old.name&&name!==old.name)parRename(name,old.name);restore();return{ok:false,msg:'Expression : '+msg};}
    f=parDimUser(d);
  }
  if(!isFinite(f)||f<=0||(d.type==='angle'&&f>=180)){if(name&&old.name&&name!==old.name)parRename(name,old.name);restore();return{ok:false,msg:'Valeur invalide.'};}
  return{ok:true,nv:parDimFromUser(d,f)};
}
function parDecor(id,str){
  // étiquette : « nom=valeur », « ƒx valeur », ⚠ si l'expression ne s'évalue plus
  const sk=(typeof skEdit!=='undefined')?skEdit:null;
  const d=sk&&(sk.dims||[]).find(x=>x.id===id);if(!d)return str;
  if(d.exprErr)str='⚠'+str;
  if(d.name)return d.name+'='+str;
  if(d.expr!=null&&String(d.expr).trim()!=='')return'ƒx '+str;
  return str;
}

/* ---------- réglage d'une valeur, commun à la liste complète et à la mini-liste (V0.47.1) ----------
   Retour : true, ou le message qui explique le refus (la valeur reste alors inchangée). */
function parSetParam(p,ex){
  if(p&&p.mes)return'« '+p.name+' » est une mesure entre 2 faces : sa valeur suit la pièce.';
  if(!ex)return'Expression vide.';
  const o=p.expr;p.expr=ex;parResolve();
  if(p.err){const m=p.err;p.expr=o;parResolve();return'Expression : '+m;}
  return true;
}
function parSetDim(sk,d,ex){
  // Une cote change la géométrie : l'esquisse est résolue, et une valeur impossible est refusée
  // comme dans l'esquisse (avant : une valeur chiffrée ne déplaçait rien tant que l'esquisse n'était pas rouverte).
  const ouverte=(typeof skEdit!=='undefined')&&skEdit===sk;
  const avant=ouverte?null:JSON.stringify({points:sk.points,entities:sk.entities,dims:sk.dims});
  const resOk=ouverte?true:skResid(sk)<=SK_OK_RES;
  if(ouverte)skPushUndo();
  const r=parDimCommit(sk,d,ex);
  if(!r.ok){if(ouverte){skUndoStack.pop();skUndoBtn();}return r.msg;}
  d.value=r.nv;
  if(ouverte)return skSolveOrRevert(sk,'Cote')?true:'Cote impossible : l’esquisse garde sa forme.';
  solveSketch(sk);
  if(resOk&&skResid(sk)>SK_OK_RES){
    const b=JSON.parse(avant);sk.points=b.points;sk.entities=b.entities;sk.dims=b.dims;parPending.delete(sk);
    return'Cote impossible : l’esquisse garde sa forme.';
  }
  return true;
}
function parSetFeat(h,k,f,ex){
  const oE=h.expr&&h.expr[k];
  const r=parFxSet(h,k,ex);if(!r.ok)return r.msg;
  try{if(parHolderSet(h,k,r.v))f._fxDirty=1;} // nom de la fonction et répétitions suivent (parApplyAll)
  catch(e){if(oE!==undefined){h.expr=h.expr||{};h.expr[k]=oE;}return e.message;}
  return true;
}
/* ---------- fenêtre ƒx Paramètres ---------- */
let parRebuildMs=-1; // durée du dernier recalcul : la pièce mérite-t-elle un message ?
function parAfterChange(barre){
  // barre : valeur changée à la main (fenêtre ƒx, mini-liste). Sur une pièce lourde, le bandeau de
  // régénération (31) est peint AVANT le rejeu, qui reste d'un seul bloc : la préchauffe par tranches
  // coûterait ici 5 fois le temps (Barquette : 24 s au lieu de 5 s, mesuré). Le solide n'est alors à
  // jour qu'à la fin de la promesse rendue ; les dérivées, qui le lisent au retour, n'indiquent pas barre.
  parApplyAll();
  // V0.87.0 : champs de l'assemblage liés à un paramètre (48-assemblage-fx) — pièces replacées, répétitions refaites
  try{if(typeof asm!=='undefined'&&asm&&typeof asmFxSync==='function'&&asmFxSync()){asmResolve();asmNotify();}}catch(e){}
  try{parMiniSoon();}catch(e){}
  try{if(typeof skEdit!=='undefined'&&skEdit){drawSketch2D();renderSkPanel();}}catch(e){}
  try{markDirty();}catch(e){}
  const lourd=parRebuildMs>=0?parRebuildMs>=REGEN_SHOW_MS:(doc.features||[]).length>20;
  // V0.99.52 : recalcul de fond (31, rebuildEdit) — l'ancienne pièce reste affichée, l'écran libre
  if(barre&&lourd&&typeof fondPossible==='function'&&fondPossible())return new Promise(r=>rebuildEdit(r));
  if(barre&&lourd&&regenWarmUseful())return parRebuildBandeau();
  parRebuildMesure();
}
function parRebuildMesure(){
  const t=performance.now();
  try{rebuild();}catch(e){}
  parRebuildMs=performance.now()-t;
}
async function parRebuildBandeau(){
  // Avant le premier rejeu, le voile retient clics et touches ; le filet d'annulation part 300 ms
  // après la modification, donc après ce rejeu qui démarre à la peinture suivante.
  regenUiShow('Modification du paramètre');
  regenUiSet(0,0,'calcul en cours…','');
  try{await regenFrame();parRebuildMesure();}finally{regenUiHide();}
}
function openParamsDlg(){
  let ov=document.getElementById('parDlg');if(ov)ov.remove();
  if(!Array.isArray(doc.params))doc.params=[];
  try{parResolve();}catch(e){}
  ov=document.createElement('div');ov.id='parDlg';
  ov.style.cssText='position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center';
  const box=document.createElement('div');
  box.style.cssText='background:#1c1c20;color:#e8e8ea;border:1px solid #3a3a40;border-radius:10px;padding:14px 16px;min-width:560px;max-width:92vw;max-height:80vh;overflow:auto;font-size:13px;box-shadow:0 14px 40px rgba(0,0,0,.6)';
  ov.appendChild(box);
  const render=()=>{
    box.innerHTML='';
    const h=document.createElement('div');h.innerHTML='<b style="font-size:15px">ƒx Paramètres</b><div style="opacity:.7;margin:4px 0 10px">Nommez une cote en tapant « nom = valeur » dans sa saisie ; utilisez le nom dans d’autres cotes (« nom*2 », « (L-2*nom)/3 »). Angles en degrés. Un paramètre n’a pas d’unité : c’est le champ qui la donne (mm, °, ou nombre pour une quantité, arrondie à l’entier). « + Mesure » : un paramètre qui vaut la distance entre 2 faces cliquées et suit la pièce.</div>';
    box.appendChild(h);
    const tbl=document.createElement('table');tbl.style.cssText='border-collapse:collapse;width:100%';
    tbl.innerHTML='<tr style="text-align:left;opacity:.7"><th style="padding:3px 6px">Nom</th><th style="padding:3px 6px">Expression</th><th style="padding:3px 6px">Valeur</th><th style="padding:3px 6px">Origine</th><th></th></tr>';
    const inpCss='background:#101012;color:#fff;border:1px solid #3a3a40;border-radius:5px;padding:3px 6px;width:100%;box-sizing:border-box';
    const row=(o)=>{
      const tr=document.createElement('tr');
      const td=()=>{const t=document.createElement('td');t.style.padding='3px 6px';tr.appendChild(t);return t;};
      const n=document.createElement('input');n.value=o.name||'';n.style.cssText=inpCss;n.placeholder='nom';td().appendChild(n);
      const x=document.createElement('input');x.value=o.expr;x.style.cssText=inpCss;x.dataset.fxac='';td().appendChild(x);
      if(o.ro){n.disabled=true;x.disabled=true;n.style.opacity=x.style.opacity='.6';} // V0.47.0 : paramètre dérivé, modifiable seulement dans sa source
      if(o.roExpr){x.disabled=true;x.style.opacity='.75';x.title=o.roExpr;} // V0.87.0 : mesure entre 2 faces — la pièce donne la valeur
      const v=td();v.textContent=o.err?('⚠ '+o.err):(isFinite(o.val)?String(+o.val.toFixed(12)).replace('.',',')+(o.unit||''):'');if(o.err)v.style.color='#ff9f0a';
      td().textContent=o.origin;
      const del=td();
      if(o.show){const b=document.createElement('button');b.textContent='👁';b.title='Montrer les 2 faces et la mesure dans la vue 3D';b.onclick=()=>{ov.remove();o.show();};del.appendChild(b);}
      if(o.del){const b=document.createElement('button');b.textContent='🗑';b.title='Supprimer';b.onclick=()=>{o.del();parAfterChange(true);render();};del.appendChild(b);}
      if(o.unused){tr.style.opacity='.5';tr.title='Paramètre dérivé que rien n’utilise dans ce modèle';}
      if(o.ro){tbl.appendChild(tr);return;}
      n.onchange=()=>{const r=o.rename(n.value.trim());if(r!==true){alert(r);n.value=o.name||'';return;}parAfterChange(true);render();};
      x.onchange=()=>{const r=o.setExpr(x.value.trim());if(r!==true){alert(r);x.value=o.expr;return;}parAfterChange(true);render();};
      tbl.appendChild(tr);
    };
    // 18/11 : dérivés non utilisés grisés (« non utilisé ») ; 🧹 dans la section Dérivées les retire tous
    const usedD=(doc.derive||[]).length&&typeof derUsedNames==='function'?derUsedNames():null;
    (doc.derive||[]).forEach(L=>(L.params||[]).forEach(p=>{const nu=!!usedD&&!usedD.has(p.name);row({name:p.name,expr:String(+(+p.value).toFixed(12)).replace('.',','),val:+p.value,err:p.miss?'disparu de la source':null,origin:'🔗 '+L.name+(nu?' · non utilisé':''),ro:true,unused:nu,
      del:()=>{L.params=L.params.filter(q=>q!==p);L.auto=false;}});}));
    (doc.params||[]).forEach(p=>row(p.mes?{name:p.name,expr:'📏 '+parMesLibelle(p),val:+p.value,unit:' mm',err:p.mesErr||null,origin:'Mesure',
      roExpr:'Mesure entre 2 faces : la valeur suit la pièce (non modifiable). 👁 pour la voir.',show:()=>parMesShow(p),
      rename:nm=>{if(!nm)return'Nom requis.';const ok=parNameCheck(nm,null,p);if(ok!==true)return ok;parRename(p.name,nm);p.name=nm;return true;},
      setExpr:()=>true,
      del:()=>{doc.params=doc.params.filter(q=>q!==p);}}:{name:p.name,expr:String(p.expr==null?'':p.expr),val:p.value,err:p.err,origin:'Paramètre',
      rename:nm=>{if(!nm)return'Nom requis.';const ok=parNameCheck(nm,null,p);if(ok!==true)return ok;parRename(p.name,nm);p.name=nm;return true;},
      setExpr:ex=>parSetParam(p,ex),
      del:()=>{doc.params=doc.params.filter(q=>q!==p);}}));
    // Esquisses copiées par une répétition (« … (rép i) ») : leurs cotes suivent la source,
    // les lister répétait chaque cote nommée autant de fois qu'il y a d'instances.
    (doc.sketches||[]).forEach(sk=>!repCloneSkName(sk)&&(sk.dims||[]).forEach(d=>{
      if(!d||(!d.name&&(d.expr==null||String(d.expr).trim()==='')))return;
      const unit=d.type==='angle'?'°':(d.dia||d.type==='diameter'?' (Ø)':'');
      row({name:d.name,expr:(d.expr!=null&&String(d.expr).trim()!=='')?String(d.expr):String(+parDimUser(d).toFixed(4)),val:parDimUser(d),unit,err:d.exprErr,origin:(sk.name||sk.id)+' · cote',
        rename:nm=>{if(!nm){delete d.name;return true;}const ok=parNameCheck(nm,d,null);if(ok!==true)return ok;parRename(d.name,nm);d.name=nm;return true;},
        setExpr:ex=>parSetDim(sk,d,ex)});
    }));
    // valeurs de fonctions 3D nommées ou en expression
    const featLbl={v:'cote',distance:'distance',draft:'dépouille',angle:'angle',dist:'distance',thick:'épaisseur',radius:'rayon',r:'rayon',d:'Ø',depth:'profondeur',cbD:'Ø lamage',cbH:'prof. lamage',csD:'Ø fraisure',stD:'Ø avant-trou',stH:'prof. avant-trou',len:'longueur filetée',qty:'quantité',qty2:'quantité 2'};
    parHolders().forEach(({h,f})=>{
      const ks=new Set([...Object.keys(h.expr||{}),...Object.keys(h.pname||{})]);
      ks.forEach(k=>{
        if(!(h.expr&&h.expr[k])&&!(h.pname&&h.pname[k]))return;
        row({name:h.pname&&h.pname[k],expr:(h.expr&&h.expr[k])?String(h.expr[k]):String(+parHolderVal(h,k).toFixed(4)),val:parHolderVal(h,k),unit:/angle|draft/.test(k)?'°':'',err:h.exprErr&&h.exprErr[k],origin:(f.name||f.id)+' · '+(featLbl[k]||k),
          rename:nm=>{if(!nm){if(h.pname)delete h.pname[k];return true;}const ok=parNameCheck(nm,null,null,h,k);if(ok!==true)return ok;const o=h.pname&&h.pname[k];if(o)parRename(o,nm);h.pname=h.pname||{};h.pname[k]=nm;return true;},
          setExpr:ex=>parSetFeat(h,k,f,ex)});
      });
    });
    box.appendChild(tbl);
    // constantes toujours disponibles (lecture seule) : pi à 12 décimales
    const cst=document.createElement('div');cst.className='parConst';cst.style.cssText='margin-top:8px;opacity:.85';
    cst.innerHTML='<b>Constantes</b> (toujours disponibles) : <code>pi</code> = '+PAR_CONST.pi.toFixed(12).replace('.',',')+' — ex. « pi*D », « 2*pi*R », « D*pi/4 ».<br><b>Conditions</b> : <code>if(L &gt; 100 ; 5 ; 3)</code> — comparaisons &lt; &gt; &lt;= &gt;= == != , <code>and( ; )</code> <code>or( ; )</code> <code>not( )</code>. <b>Arrondis</b> au pas : <code>roundmoins(x ; 0,5)</code> <code>roundplus(x ; 5)</code> <code>round(x ; 0,1)</code>.';
    box.appendChild(cst);
    try{cfgSection(box,render);}catch(e){} // V0.8.4 : configurations (52-configurations)
    try{derDlgSection(box,render);}catch(e){} // V0.47.0 : fichiers dont celui-ci dérive (52-derivee)
    const bar=document.createElement('div');bar.style.cssText='display:flex;gap:8px;justify-content:flex-end;margin-top:12px';
    const add=document.createElement('button');add.textContent='+ Paramètre';
    add.onclick=()=>{let k=1;while(parAll().has('P'+k))k++;doc.params.push({name:'P'+k,expr:'10',value:10});parAfterChange();render();};
    const mes=document.createElement('button');mes.textContent='+ Mesure';
    mes.title='Paramètre qui vaut la distance entre 2 faces de la pièce (cliquées dans la vue 3D) et la suit quand elle change';
    mes.onclick=()=>parMesPickStart();
    const close=document.createElement('button');close.textContent='Fermer';close.onclick=()=>ov.remove();
    bar.appendChild(mes);bar.appendChild(add);bar.appendChild(close);box.appendChild(bar);
  };
  render();
  ov._render=render; // une mesure recalculée après un rejeu rafraîchit la fenêtre ouverte (51-parametres-mesure)
  ov.addEventListener('mousedown',e=>{if(e.target===ov)ov.remove();});
  ov.addEventListener('keydown',e=>{if(e.key==='Escape'){ov.remove();}e.stopPropagation();});
  document.body.appendChild(ov);
}
/* ---------- ƒx partout (V0.11.15) ----------
   Filet global : tout champ NUMÉRIQUE de l'interface (FAO, assemblage, mise en plan, outils…)
   accepte une expression à la validation (Entrée / sortie du champ) : « L + 2 », « P1*3 »,
   « (L - 2*R)/3 », « 12,5 / 4 »… Elle est remplacée par sa valeur AVANT le gestionnaire du champ
   (écoute en phase de capture), qui applique un nombre comme d'habitude. Valeur figée : seuls les
   champs branchés par parFx (fonctions 3D et commandes qui les créent) gardent le lien.
   Champ numérique = champ texte dont la valeur à l'entrée était un nombre, ou inputMode décimal. */
function parFxEligible(t){
  if(!t||t.tagName!=='INPUT'||t._parFx||t.readOnly||t.disabled)return false;
  if(t.type!=='text'&&t.type!=='')return false;
  if(t.dataset&&t.dataset.nofx!=null)return false;
  try{if(t.closest&&t.closest('#parDlg,#parMini'))return false;}catch(e){} // expressions gardées telles quelles
  return true;
}
function parNumKeys(i){
  // champ texte décimal qui remplace un type=number : ↑ / ↓ ajoutent / retirent le pas (i.step, défaut 1)
  if(!i||!i.addEventListener)return i;
  i.addEventListener('keydown',e=>{
    if(e.key!=='ArrowUp'&&e.key!=='ArrowDown')return;
    const v=parseFloat(String(i.value).replace(',','.'));if(!isFinite(v))return;
    const st=Math.abs(parseFloat(i.step))||1;let n=v+(e.key==='ArrowUp'?st:-st);
    const lo=parseFloat(i.min),hi=parseFloat(i.max); // bornes d'un ancien type=number
    if(isFinite(lo)&&n<lo)n=lo;if(isFinite(hi)&&n>hi)n=hi;
    i.value=String(+n.toFixed(6));e.preventDefault();
    try{i.dispatchEvent(new Event('change',{bubbles:true}));}catch(e2){}
  });
  return i;
}
function parFxNumeric(t){return t.inputMode==='decimal'||t.inputMode==='numeric'||parIsNumber(t._fxPrev);}
/* V0.95.0 : parFxBind(champ, porteur, clé) — branchement universel, à poser n'importe quand (même après
   les gestionnaires du champ) : le filet global, qui passe AVANT eux (phase de capture), mémorise la
   formule ou « nom = » sur h[k] (h.expr / h.pname, recalculés quand un paramètre change), donne la VALEUR
   aux gestionnaires du champ, puis réaffiche la formule. Une valeur chiffrée retire la formule. */
function parFxBind(i,h,k){
  if(!i||!h||k==null||typeof h!=='object'||Array.isArray(h))return i;
  try{parFxNumField(i);}catch(e){} // un type=number refuse le texte d'une formule
  i._fxH=h;i._fxK=k;
  const ex=h.expr&&h.expr[k],nm=h.pname&&h.pname[k];
  if(ex||nm){i.value=(nm?nm+' = ':'')+(ex||String(+parHolderVal(h,k).toFixed(4)).replace('.',','));i._fxShow=i.value;
    i.style.width=Math.max(parseInt(i.style.width)||60,Math.min(240,8*i.value.length+20))+'px';}
  if(h.exprErr&&h.exprErr[k])i.style.borderColor='#ff9f0a';
  i.title=(i.title?i.title+' — ':'')+'ƒx : valeur, formule (L/2 + 3) ou « nom = valeur » ; la formule reste dans le champ';
  return i;
}
function parFxBound(e,t){
  // champ lié par parFxBind : true si traité (le reste du filet global ne s'applique pas)
  const h=t._fxH,k=t._fxK,s=String(t.value).trim();
  if(!s)return true;
  const later=(num,show)=>{t.value=num;t._fxLast=num;
    setTimeout(()=>{if(t.isConnected&&t.value===num){t.value=show;t._fxShow=show;
      t.style.width=Math.max(parseInt(t.style.width)||60,Math.min(240,8*show.length+20))+'px';}},0);};
  if(s===t._fxShow&&t._fxLast!=null){later(t._fxLast,s);return true;} // formule déjà appliquée (Entrée puis sortie du champ)
  if(parIsNumber(s)){if(s!==t._fxLast){if(h.expr)delete h.expr[k];if(h.exprErr)delete h.exprErr[k];t._fxShow=null;}return true;}
  if(s===t._fxLast)return true;
  const r=parFxSet(h,k,s);
  if(!r.ok){t.value=t._fxPrev!=null?t._fxPrev:String(+parHolderVal(h,k).toFixed(4));try{faceEl.textContent='ƒx : '+r.msg+' — valeur inchangée.';}catch(e2){}return true;}
  const num=String(+r.v.toFixed(12));
  const show=(h.pname&&h.pname[k]?h.pname[k]+' = ':'')+((h.expr&&h.expr[k])||num.replace('.',','));
  later(num,show);
  try{faceEl.textContent='ƒx : '+(h.pname&&h.pname[k]?h.pname[k]+' = ':'')+(h.expr&&h.expr[k]?h.expr[k]+' → ':'')+(+r.v.toFixed(4));}catch(e2){}
  try{t.dispatchEvent(new Event('input',{bubbles:true}));}catch(e2){}
  return true;
}
function parFxGlobal(e){
  const t=e.target;
  if(e.type==='keydown'&&e.key!=='Enter')return;
  if(t&&t._fxH&&t.tagName==='INPUT'&&!t._parFx){parFxBound(e,t);return;}
  if(!parFxEligible(t)||!parFxNumeric(t))return;
  const s=String(t.value).trim();
  if(!s||parIsNumber(s)||s===t._fxLast||/^\s*[A-Za-z_][A-Za-z0-9_]*\s*=(?!=)/.test(s))return; // « nom = … » : réservé aux champs parFx / cotes
  if(!/[A-Za-z_(+*\/^<>=!-]/.test(s.replace(/^\s*-/,'')))return;
  let v;
  try{v=parEval(s,parValueNow);}
  catch(err){
    // nom inconnu, parenthèse… : ne JAMAIS laisser parseFloat lire « 2*X » comme 2
    if(/[A-Za-z_]/.test(s)||/[+*\/^]/.test(s)){
      if(t._fxPrev!=null)t.value=t._fxPrev;
      try{faceEl.textContent='ƒx : '+err.message+' — valeur inchangée.';}catch(e2){}
    }
    return;
  }
  const out=String(+v.toFixed(12)); // 12 décimales (pi = 3.141592653590) ; point décimal : certains champs lisent parseFloat(valeur) brut
  t.value=out;t._fxLast=out;
  try{faceEl.textContent='ƒx : '+s+' → '+(+v.toFixed(4));}catch(e2){}
  try{t.dispatchEvent(new Event('input',{bubbles:true}));}catch(e2){} // champs à l'écoute de « input »
}
// V0.31.1 : ƒx dans TOUS les champs — un type=number refuse les lettres (« P1*2 » impossible) :
// chaque champ numérique ajouté à la page devient un champ texte décimal (data-fxnum pour les
// styles), ↑ / ↓ gardent le pas et les bornes. Le gestionnaire du champ reçoit toujours un nombre.
function parFxNumField(i){
  if(!i||i._fxNum||i.type!=='number')return;
  if(i.dataset&&i.dataset.nofx!=null)return;
  i._fxNum=1;
  const st=String(i.step||''),int=!st||st==='any'?false:/^\d+$/.test(st);
  try{i.type='text';}catch(e){return;}
  i.inputMode=int?'numeric':'decimal';i.setAttribute('data-fxnum','');parNumKeys(i);
}
function parFxNumScan(root){
  if(!root||root.nodeType!==1)return;
  if(root.tagName==='INPUT'){parFxNumField(root);return;}
  if(root.querySelectorAll)root.querySelectorAll('input[type=number]').forEach(parFxNumField);
}
try{
  if(typeof MutationObserver!=='undefined'&&document.documentElement){
    new MutationObserver(ms=>{for(const m of ms)m.addedNodes.forEach(parFxNumScan);})
      .observe(document.documentElement,{childList:true,subtree:true});
    parFxNumScan(document.documentElement);
  }
}catch(e){}
try{
  document.addEventListener('focusin',e=>{const t=e.target;if(t&&t.type==='number')parFxNumField(t);if(parFxEligible(t)){t._fxPrev=t.value;t._fxLast=null;}},true);
  document.addEventListener('keydown',parFxGlobal,true);
  document.addEventListener('change',parFxGlobal,true);
}catch(e){}
/* ---------- clic perdu juste après une saisie ----------
   Quitter un champ en cliquant ailleurs enregistre sa valeur PENDANT l'appui de la souris ; bien des panneaux
   se redessinent alors : le bouton pressé disparaît, son remplaçant identique n'a pas reçu l'appui et le clic
   se perd (Valider à cliquer deux fois, Inverser pas coché, référence de l'arbre pas prise, champ suivant pas
   activé). Si c'est bien ce qui s'est passé, le clic est rejoué sur le remplaçant : même type, même texte,
   sous la souris — sinon rien. */
let saisieClic=null;
function saisieClicRejoue(e){
  const P=saisieClic;saisieClic=null;
  if(!P||!P.chg||!P.t||P.t.isConnected)return;
  const o=P.t,n=document.elementFromPoint(e.clientX,e.clientY);
  if(!n||n.tagName!==o.tagName||n.type!==o.type||n.textContent.trim()!==o.textContent.trim())return;
  if(n.tagName==='SELECT')return;
  if(n.tagName==='TEXTAREA'||(n.tagName==='INPUT'&&n.type==='text')){n.focus();n.select();return;}
  n.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,button:0,clientX:e.clientX,clientY:e.clientY,ctrlKey:e.ctrlKey,shiftKey:e.shiftKey,metaKey:e.metaKey}));
}
/* Même cause au clavier : Tab enregistre le champ, le panneau se redessine et le curseur repart du haut — ce qui
   était tapé ensuite (Y, Z d'un point…) se perdait. Le curseur va au champ voulu, à la même place dans le panneau. */
const SAISIE_FOCUS='input:not([disabled]),select:not([disabled]),textarea:not([disabled]),button:not([disabled])';
function saisieTab(e){
  const t=e.target;
  if(e.key!=='Tab'||!t||!/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName))return;
  const pas=e.shiftKey?-1:1,L=[];
  for(let a=t.parentElement;a&&a!==document.body;a=a.parentElement){
    const F=[...a.querySelectorAll(SAISIE_FOCUS)],s=F[F.indexOf(t)+pas];
    L.push({a,i:F.indexOf(t)+pas,tag:s&&s.tagName,type:s&&s.type});
  }
  setTimeout(()=>{
    if(t.isConnected)return; // panneau pas redessiné : le navigateur a fait le bon geste
    const R=L.find(x=>x.a.isConnected);if(!R||!R.tag)return;
    const n=R.a.querySelectorAll(SAISIE_FOCUS)[R.i];
    if(!n||n.tagName!==R.tag||n.type!==R.type)return;
    n.focus();if(n.select&&n.tagName!=='SELECT'&&n.tagName!=='BUTTON')n.select();
  },0);
}
try{
  document.addEventListener('pointerdown',e=>{saisieClic=e.button===0?{t:e.target,chg:false}:null;},true);
  document.addEventListener('change',()=>{if(saisieClic)saisieClic.chg=true;},true);
  document.addEventListener('mouseup',saisieClicRejoue,true);
  document.addEventListener('keydown',saisieTab,true);
}catch(e){}
/* ---------- ƒx : liste des paramètres pendant la frappe (V0.35.4) ----------
   Dans tout champ ƒx (cote d'esquisse, valeur de fonction 3D, champ numérique, expression de la
   fenêtre Paramètres), dès la 1re lettre d'un nom, une liste propose les paramètres, cotes
   nommées, constantes et fonctions qui commencent (puis contiennent) ce qui est tapé.
   ↑ / ↓ choisissent, Entrée ou Tab insère le nom SANS valider le champ, Échap ferme la liste.
   On continue l'expression (« L + », nouveau nom, Entrée pour l'insérer) puis Entrée valide.
   Écoute sur window en capture : passe avant le filet global ƒx et les gestionnaires du champ. */
let parAcBox=null,parAcInp=null,parAcItems=[],parAcSel=0,parAcTok=null;
function parAcField(t){
  if(!t||t.tagName!=='INPUT'||t.readOnly||t.disabled)return false;
  if(t.type!=='text'&&t.type!=='')return false;
  if(t.dataset&&t.dataset.nofx!=null)return false;
  if(t.dataset&&t.dataset.fxac!=null)return true;
  try{if(t.closest&&t.closest('#parDlg'))return false;}catch(e){} // colonne « Nom » : pas de liste
  return !!t._parFx||parFxNumeric(t);
}
function parAcToken(t){
  // nom en cours de frappe juste avant le curseur ; ignoré après un chiffre (unité « 5mm »)
  const c=t.selectionStart,s=String(t.value);if(c==null||c!==t.selectionEnd)return null;
  const m=/[A-Za-z_][A-Za-z0-9_]*$/.exec(s.slice(0,c));if(!m)return null;
  const a=c-m[0].length;if(a>0&&/[0-9.,]/.test(s[a-1]))return null;
  const e=/^[A-Za-z0-9_]*/.exec(s.slice(c))[0].length;
  return{a,b:c+e,w:m[0]};
}
function parAcList(w){
  const lw=w.toLowerCase(),out=[];
  const fmt=v=>isFinite(v)?String(+(+v).toFixed(4)).replace('.',','):'';
  parAll().forEach((e,nm)=>{let v=NaN;try{v=parValueNow(nm);}catch(x){}
    out.push({nm,ins:nm,info:fmt(v),kind:e.kind==='param'?'paramètre':e.kind==='dparam'?'dérivé':e.kind==='dim'?'cote':'fonction 3D'});});
  out.push({nm:'pi',ins:'pi',info:fmt(Math.PI),kind:'constante'});
  out.push({nm:'if( ; ; )',ins:'if(',info:'test ; alors ; sinon',kind:'condition',fn:'if'});
  Object.keys(PAR_FN).forEach(f=>out.push({nm:f+'( )',ins:f+'(',info:/^round/.test(f)?'x ; pas':'',kind:'fonction',fn:f}));
  const key=o=>(o.fn||o.nm).toLowerCase();
  const rk=o=>key(o)===lw?0:key(o).startsWith(lw)?1:2; // exact, puis commence par, puis contient
  const r=out.filter(o=>key(o).includes(lw));
  r.sort((p,q)=>rk(p)-rk(q)||(p.fn?1:0)-(q.fn?1:0)||key(p).localeCompare(key(q)));
  if(r.length===1&&r[0].ins===w)return[]; // nom déjà complet, seul candidat : Entrée valide le champ
  return r.slice(0,12);
}
function parAcClose(){if(parAcBox){parAcBox.remove();parAcBox=null;}parAcInp=null;parAcItems=[];parAcTok=null;}
function parAcDraw(){
  const t=parAcInp;if(!t)return;
  if(!parAcBox){parAcBox=document.createElement('div');parAcBox.id='parAc';
    parAcBox.style.cssText='position:fixed;z-index:9500;background:#1c1c20;color:#e8e8ea;border:1px solid #0a84ff;border-radius:6px;padding:3px 0;font-size:12px;min-width:170px;max-height:260px;overflow:auto;box-shadow:0 8px 24px rgba(0,0,0,.55)';
    parAcBox.addEventListener('mousedown',e=>{e.preventDefault();e.stopPropagation();const r=e.target.closest('[data-i]');if(r)parAcPick(+r.dataset.i);}); // le champ garde le focus
    document.body.appendChild(parAcBox);}
  parAcBox.innerHTML='';
  parAcItems.forEach((o,i)=>{const r=document.createElement('div');r.dataset.i=i;
    r.style.cssText='display:flex;gap:10px;justify-content:space-between;padding:2px 8px;cursor:pointer;white-space:nowrap'+(i===parAcSel?';background:#0a84ff;color:#fff':'');
    const a=document.createElement('span');a.textContent=o.nm;a.style.fontFamily='monospace';
    const b=document.createElement('span');b.textContent=(o.info?o.info+' · ':'')+o.kind;b.style.opacity='.7';
    r.appendChild(a);r.appendChild(b);parAcBox.appendChild(r);
    if(i===parAcSel)setTimeout(()=>{try{r.scrollIntoView({block:'nearest'});}catch(e){}},0);});
  const q=t.getBoundingClientRect(),h=Math.min(260,parAcItems.length*19+8);
  parAcBox.style.left=Math.max(4,Math.min(q.left,innerWidth-200))+'px';
  parAcBox.style.top=(q.bottom+2+h>innerHeight?Math.max(4,q.top-2-h):q.bottom+2)+'px';
}
function parAcUpdate(t){
  const k=parAcField(t)?parAcToken(t):null;
  const L=k?parAcList(k.w):[];
  if(!L.length){parAcClose();return;}
  parAcInp=t;parAcTok=k;parAcItems=L;parAcSel=0;parAcDraw();
}
function parAcPick(i){
  const t=parAcInp,k=parAcTok,o=parAcItems[i];if(!t||!k||!o)return;
  const s=String(t.value);t.value=s.slice(0,k.a)+o.ins+s.slice(k.b);
  const c=k.a+o.ins.length;try{t.setSelectionRange(c,c);}catch(e){}
  const w=parseInt(t.style.width);if(w&&t.style.position==='absolute')t.style.width=Math.max(w,Math.min(320,8*t.value.length+24))+'px'; // saisie de cote
  parAcClose();try{t.focus();}catch(e){}
}
try{
  document.addEventListener('input',e=>parAcUpdate(e.target),true);
  window.addEventListener('keydown',e=>{
    if(!parAcBox||e.target!==parAcInp)return;
    const n=parAcItems.length,stop=()=>{e.preventDefault();e.stopImmediatePropagation();};
    if(e.key==='ArrowDown'){stop();parAcSel=(parAcSel+1)%n;parAcDraw();}
    else if(e.key==='ArrowUp'){stop();parAcSel=(parAcSel-1+n)%n;parAcDraw();}
    else if(e.key==='Enter'||e.key==='Tab'){stop();parAcPick(parAcSel);}
    else if(e.key==='Escape'){stop();parAcClose();}
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight'||e.key==='Home'||e.key==='End')parAcClose();
  },true);
  document.addEventListener('focusout',e=>{if(e.target===parAcInp)parAcClose();},true);
  window.addEventListener('scroll',()=>{if(parAcBox)parAcClose();},true);
}catch(e){}
// V0.47.0 : clic = mini-liste du bandeau de droite (52-derivee) ; clic droit = liste complète.
// _ctx : le bouton du ruban moderne (97) reprend le même clic droit.
function parBtn(n){
  n.onclick=()=>parMiniToggle();
  n._ctx=()=>openParamsDlg();
  n.addEventListener('contextmenu',e=>{e.preventDefault();e.stopPropagation();openParamsDlg();});
}
// boutons ƒx : bandeau principal (après Perçage / Extrusion) et barre d'esquisse (avant ↩)
(function(){
  try{
    if(!document.getElementById('btnParams')){
      const ref=document.getElementById('btnHole')||document.getElementById('btnExtrude');
      if(ref&&ref.parentNode){const n=document.createElement('button');n.id='btnParams';n.textContent='ƒx Paramètres';
        n.title='Paramètres — clic : mini-liste dans le bandeau de droite ; clic droit : liste complète.';
        ref.parentNode.insertBefore(n,ref.nextSibling);parBtn(n);}
    }
    if(!document.getElementById('skParams')){
      const u=document.getElementById('skUndo');
      if(u&&u.parentNode){const n=document.createElement('button');n.id='skParams';n.textContent='ƒx';
        n.title='Paramètres — clic : mini-liste à droite ; clic droit : liste complète';u.parentNode.insertBefore(n,u);parBtn(n);}
    }
  }catch(e){}
})();
