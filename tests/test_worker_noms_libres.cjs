// V1.7.39 : le worker des suppressions de face (src/21) ne reçoit que des FONCTIONS : une fonction qui se met à lire
// une variable de la page (« let occValideVu ») y plante (« is not defined »), alors que tout marche sur la page.
// Toute variable de premier niveau de src/ lue par le code du worker sans y être déclarée doit être connue ici.
const fs=require('fs'),path=require('path'),vm=require('vm');
const S=path.join(__dirname,'..','src');
const {ctx}=require('./appvm.cjs').loadApp();
const src=vm.runInContext('delWkSource()',ctx);
// déclarées par le préambule du worker, homonymes locaux, ou lues derrière un typeof
const CONNUES=new Set(['sel','OCC_BOOL_FUZZY','occBoolReprises','OCC_MESH_SPLIT_FACES','DEL_ISOLE_MAX','DEL_BUDGET_S','DEL_ESSAI_S',
  'DEL_RACCORD_RANGS','EDGE_TOL','delWk','DEL_BREP_PATH','DEL_BIN_PATH','asm','pp','occtMtFils','rd']);
const noms=new Set();
for(const f of fs.readdirSync(S).filter(f=>f.endsWith('.js')))
  for(const m of fs.readFileSync(path.join(S,f),'utf8').matchAll(/^(?:let|const) ([A-Za-z_]\w*)\s*=/gm))noms.add(m[1]);
const nu=src.replace(/\/\*[\s\S]*?\*\//g,'').replace(/\/\/[^\n]*/g,'').replace(/'(?:[^'\\n]|\.)*'/g,"''");
const ko=[...noms].filter(n=>!CONNUES.has(n)&&new RegExp('(?<![.\w$])'+n+'(?![\w$])').test(nu)
  &&!new RegExp('(?:let|const|var|function|,)\s*'+n+'\b').test(nu));
if(ko.length||noms.size<500){console.log('✗ variable(s) de la page lue(s) dans le worker : '+ko.join(', ')+' ('+noms.size+' noms relevés)');process.exit(1);}
console.log('✓ aucune variable de la page lue par le worker ('+noms.size+' noms contrôlés)');
process.exit(0);
