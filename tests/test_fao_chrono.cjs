// CHRONOMÈTRE DES RÉGÉNÉRATIONS FAO (V1.41.2, demande de Fred : « un chronomètre à chaque déclenchement
// de régénération, globale ou unitaire ») : écriture de la durée et traductions.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
const r=vm.runInContext(`(function(){
  const out=[];const A=(ok,m)=>out.push((ok?'OK   ':'ECHEC')+' : '+m);
  A(faoChronoTxt(3456)==='3,46 s','moins de 10 s : au centième ('+faoChronoTxt(3456)+')');
  A(faoChronoTxt(34550)==='34,5 s'||faoChronoTxt(34550)==='34,6 s','moins d’une minute : au dixième ('+faoChronoTxt(34550)+')');
  A(faoChronoTxt(63000)==='1 min 03 s','au-delà : minutes et secondes ('+faoChronoTxt(63000)+')');
  A(faoChronoTxt(-5)==='0,00 s','durée négative ramenée à zéro');
  A(typeof faoChronoDernier!=='undefined','faoChronoDernier existe');
  const src=String(faoPreviewGenerateAsync)+String(faoRegenOpStream);
  A(/points de parcours, tout régénéré en /.test(src)&&/régénérée en /.test(src),'les deux régénérations écrivent leur durée');
  return out;
})()`,ctx);
const fs=require('fs'),path=require('path');
const en=fs.readFileSync(path.join(__dirname,'..','src','02-langue-en.js'),'utf8');
r.push((/FAO : \{\} points de parcours, tout régénéré en \{\}\t/.test(en)?'OK   ':'ECHEC')+' : traduction de la régénération globale');
r.push((/FAO : « \{\} » régénérée en \{\}, \{\} points de parcours\t/.test(en)?'OK   ':'ECHEC')+' : traduction de la régénération d’une opération');
r.forEach(l=>console.log(l));
const ko=r.filter(l=>/^ECHEC/.test(l)).length;
console.log(ko?ko+' ÉCHEC(S)':'TOUT EST CONFORME ('+r.length+' contrôles)');
process.exit(ko?1:0);
