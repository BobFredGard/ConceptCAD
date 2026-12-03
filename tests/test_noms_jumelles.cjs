// MORCEAUX JUMEAUX D'UNE FACE COUPÉE : retour de Fred (MERLIN-45-001, 03/12/2026), « Esquisse -> perte ref :
// il faut vraiment regarder pourquoi car ce n'est pas acceptable en production ».
// L'Esquisse 6 (découpe de 0,05) projetait le bord droit du dessus, « e7/flanc|haut#2 ». Relue sur un état
// où ce bord n'existait plus, son nom approché désignait « e7/flanc|haut#1 », le bord GAUCHE, à 39 mm : il
// était pris sans rien dire, nom et milieu réécrits → contour ouvert, découpe vide, et les Esquisses 7, 9
// et 11 posées au fond de la découpe perdaient leurs arêtes.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
let ko=0;
const A=(c,m)=>{if(!c){ko++;console.log('  ✗ '+m);}else console.log('  ✓ '+m);};
(async()=>{
  const {ctx}=loadApp();
  const o=vm.runInContext(String.raw`(()=>{
    const out={};
    const E=(...L)=>{const r=L.map(([nom,mid])=>({nom,mid}));r.alias={};return r;};
    const nom='ex_3/e7/flanc|ex_3/haut#2',M=[15.7,-15,7.9];
    // 1. état de l'esquisse : les deux bords existent → le nom exact
    out.exact=nomsTrouveArete(E(['ex_3/e7/flanc|ex_3/haut#1',[-23.35,-15,7.9]],[nom,[15.7,-15,7.9]]),nom,M);
    // 2. état plus tardif : le bord droit a disparu (découpe de 0,05), seul le gauche reste → perdu, pas la jumelle
    out.jumelle=nomsTrouveArete(E(['ex_3/e7/flanc|ex_3/haut#1',[-23.35,-15,7.9]],['ex_24/bas|ex_3/e7/flanc',[15.7,-15,7.85]]),nom,M);
    // 3. alias (flanc renommé par une extrusion collée) : toujours pas la jumelle
    const L3=E(['ex_18/e13/flanc#1|ex_3/haut#1',[-21.85,-15,7.9]]);L3.alias={'ex_18/e13/flanc':'ex_3/e7/flanc'};
    out.alias=nomsTrouveArete(L3,nom,M);
    // 4. le morceau a été recoupé (« haut#2#1 », « haut#2#2 ») : le plus proche des deux, comme avant
    out.recoupe=nomsTrouveArete(E(['ex_3/e7/flanc|ex_3/haut#2#1',[6,-15,7.9]],['ex_3/e7/flanc|ex_3/haut#2#2',[22,-15,7.9]],['ex_3/e7/flanc|ex_3/haut#1',[-23,-15,7.9]]),nom,M);
    // 5. la face n'est plus coupée (« haut » seul) : reprise même si la pièce a bougé
    out.reunie=nomsTrouveArete(E(['ex_3/e7/flanc|ex_3/haut',[0,-15,7.9]]),nom,M);
    // 6. morceaux renumérotés (un nouveau morceau à gauche) : la jumelle restée PILE à l'endroit mémorisé
    out.renum=nomsTrouveArete(E(['ex_3/e7/flanc|ex_3/haut#1',[-23.35,-15,7.9]],[nom,[-5,-15,7.9]],['ex_3/e7/flanc|ex_3/haut#3',[15.7,-15,7.9]]),nom,M);
    // 7. nom exact qui a seulement bougé (pièce allongée) : il fait foi
    out.bouge=nomsTrouveArete(E(['ex_3/e7/flanc|ex_3/haut#1',[-25,-15,7.9]],[nom,[19.2,-15,7.9]]),nom,M);
    // 8. jumelle à l'endroit mémorisé (moins de 0,5 mm) : reprise
    out.procheJ=nomsTrouveArete(E(['ex_3/e7/flanc|ex_3/haut#1',[15.6,-15,7.9]]),nom,M);
    out.j=[nomsJumelles('a/f|b/h#2','a/f|b/h#1',{}),nomsJumelles('a/f|b/h#2','a/f#1|b/h#2#1',{}),nomsJumelles('a/f|b/h#2','a/f|b/h',{})];
    return out;})()`,ctx);
  console.log('=== Arête projetée sur un morceau de face coupée ===');
  A(o.exact===1,'nom exact retrouvé dans l’état de l’esquisse : '+o.exact);
  A(o.jumelle===-1,'bord droit disparu : jamais raccrochée au bord gauche à 39 mm (perte signalée) : '+o.jumelle);
  A(o.alias===-1,'même à travers un renommage (alias) : '+o.alias);
  A(o.recoupe===1,'morceau recoupé : le plus proche de ses deux morceaux : '+o.recoupe);
  A(o.reunie===0,'face redevenue d’un seul tenant : reprise : '+o.reunie);
  A(o.renum===2,'morceaux renumérotés : la jumelle restée à l’endroit mémorisé l’emporte : '+o.renum);
  A(o.bouge===1,'nom exact qui a seulement bougé : il fait foi : '+o.bouge);
  A(o.procheJ===0,'jumelle à moins de 0,5 mm de l’endroit mémorisé : reprise : '+o.procheJ);
  A(o.j[0]===true&&o.j[1]===false&&o.j[2]===false,'#2 contre #1 = jumelles ; #2 contre #2#1 ou sans numéro = même morceau : '+JSON.stringify(o.j));
  console.log(ko?'ÉCHEC : '+ko:'OK');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
