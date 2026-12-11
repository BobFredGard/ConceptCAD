// V1.7.36 : image de la pièce dans le fichier — les résultats des suppressions de face (delwk) de plus d'1 Mo
// n'y partent plus (Carter Droit : 5 copies de toute la pièce, 72 Mo compressés sur 100 ; fichier 102 → ~30 Mo).
// Contrôle : gros résultats retirés (toutes leurs clés), petits gardés, entrée d'origine intacte ; et le contrôle
// de fond qui attend ces calculs vérifie bien la pièce affichée (sinon une image périmée restait à l'écran).
const vm=require('vm'),fs=require('fs'),path=require('path');
const {loadApp}=require('./appvm.cjs');
const {ctx}=loadApp();
const R=vm.runInContext(`(()=>{
  const P=[],KO=[];const att=(ok,m)=>{P.push((ok?'  ✓ ':'  ✗ ')+m);if(!ok)KO.push(m);};
  const gros=new Uint8Array(2000),petit=new Uint8Array([1,2,3]);
  const e={cle:'pfin:x',corps:[],delwk:[['k1',{brep:gros,bin:true}],['k2',{brep:gros,bin:true}],['k3',{brep:petit,bin:false}]]};
  const e2=pcAllegerFichier(e,1000);
  att(e2!==e,'entrée allégée rendue à part');
  att(e2.delwk.length===1&&e2.delwk[0][0]==='k3','gros résultat retiré sous ses deux clés, petit gardé');
  att(e.delwk.length===3,'entrée d’origine intacte');
  const e3=pcAllegerFichier({delwk:[['k',{brep:petit}]]},1000);
  att(e3.delwk.length===1,'rien de gros : rien retiré');
  return P.join('\\n')+(KO.length?'\\n*** ÉCHECS : '+KO.length+' ***':'\\n*** TOUT PASSE ***');
})()`,ctx);
// le contrôle après les calculs de fond conclut (pcVerifie → pcPerimee)
const src=fs.readFileSync(path.join(__dirname,'..','src','20-75-piece-gardee.js'),'utf8');
const corps=src.slice(src.indexOf('async function pcPrechauffeApres'),src.indexOf('async function pcChauffer'));
const ok2=/pcVerifie(?:Gen)?\(FR\)/.test(corps)&&/pcPerimee\(\)/.test(corps)&&/pcPrechauffeApres\(stale,tour\+1\)/.test(corps);
console.log(R+'\n'+(ok2?'  ✓ ':'  ✗ ')+'contrôle de la pièce affichée après les calculs de fond (suppressions en chaîne comprises)');
if(/ÉCHECS/.test(R)||!ok2)process.exit(1);
