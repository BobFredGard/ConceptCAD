// V1.7.34 : projetées recalées qui OUVRIRAIENT un contour fermé (Carter Droit, « Esquisse 1 (face) » : deux
// droites recalées plus courtes, l'arc entre elles resté en place → découpe exclue, rainure absente à l'édition
// du congé suivant). Le recalage est annulé, l'esquisse garde sa forme, le lien est signalé.
// Un recalage qui garde le contour fermé passe, lui, normalement.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
const {ctx}=loadApp();
const R=vm.runInContext(`(()=>{
  const P=[],KO=[];const att=(ok,m)=>{P.push((ok?'  ✓ ':'  ✗ ')+m);if(!ok)KO.push(m);};
  const mk=()=>({id:'skT',name:'Esquisse T',
    points:{a:{x:0,y:0},b:{x:10,y:0},c:{x:10,y:10},d:{x:10,y:0},e:{x:10,y:10},f:{x:0,y:0}},
    entities:[{id:'l1',t:'line',p1:'a',p2:'b',proj:true},{id:'l2',t:'line',p1:'d',p2:'c',proj:true},{id:'l3',t:'line',p1:'e',p2:'f',proj:true}],
    constraints:[]});
  const orig=updateAssociativeProjections1;
  try{
    let sk=mk();
    att(projOuverts(sk)===0,'contour de départ fermé');
    // recalage qui raccourcit la 1re droite : bout libre → annulé
    updateAssociativeProjections1=s=>{s.points.b.x=7;return true;};
    NOMS_PERTES_ESQ.clear();
    const ch=projSansOuvrir(sk);
    att(ch===false,'recalage annulé (pas de changement rendu)');
    att(sk.points.b.x===10,'droite gardée à sa longueur : '+sk.points.b.x);
    att(projOuverts(sk)===0,'contour toujours fermé');
    att([...NOMS_PERTES_ESQ.values()].some(m=>/ouvriraient le contour/.test(m)),'lien signalé');
    // recalage qui garde le contour fermé : appliqué
    sk=mk();
    updateAssociativeProjections1=s=>{s.points.b.x=12;s.points.d.x=12;return true;};
    const ch2=projSansOuvrir(sk);
    att(ch2===true&&sk.points.b.x===12,'recalage fermé appliqué');
  }finally{updateAssociativeProjections1=orig;}
  return P.join('\\n')+(KO.length?'\\n*** ÉCHECS : '+KO.length+' ***':'\\n*** TOUT PASSE ***');
})()`,ctx);
console.log(R);
if(/ÉCHECS/.test(R))process.exit(1);
