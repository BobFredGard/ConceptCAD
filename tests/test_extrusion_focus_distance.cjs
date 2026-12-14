// Extrusion : curseur déjà dans la distance à la création (V1.7.66, src/70-extrusion-dynamique.js extDynPanel) — Fred :
// « mettre le focus sur la valeur de l'extrusion pour taper directement cette valeur sans aller choisir le champ ».
//   1. à la création (extDyn.isNew), le champ Distance reçoit le curseur, valeur sélectionnée (taper la remplace) ;
//   2. une seule fois (extDyn.focusDist) : un panneau redessiné ensuite ne vole pas le curseur ;
//   3. jamais si l'utilisateur est déjà dans un autre champ ; rien en modification d'une extrusion existante.
'use strict';
const fs=require('fs'),path=require('path');
const s=fs.readFileSync(path.join(__dirname,'..','src/70-extrusion-dynamique.js'),'utf8');
const ATT=[],att=(ok,m)=>{if(!ok)ATT.push(m);};
const m=/sec\('Distance',w\);([^]*?)\n  \}/.exec(s),b=m?m[1]:'';
att(!!m,'bloc Distance introuvable dans extDynPanel');
att(/if\(E&&E\.isNew&&!E\.focusDist\)\{E\.focusDist=1;/.test(b),'1-2 : focus seulement à la création, une seule fois');
att(/inp\.focus\(\{preventScroll:true\}\);inp\.select\(\)/.test(b),'1 : champ Distance focalisé et sélectionné');
att(/a!==inp&&\/\^\(INPUT\|TEXTAREA\|SELECT\)\$\/\.test\(a\.tagName\)\)return/.test(b),'3 : un autre champ en cours de saisie garde le curseur');
att(/extDyn=\{id:nf\.id,isNew:true,snap,len\}/.test(s),'extDynNew doit marquer la création (isNew)');
if(ATT.length){console.log('ECHECS ('+ATT.length+') :');ATT.forEach(x=>console.log('  ✗ '+x));}else console.log('TOUT EST CONFORME');
process.exit(ATT.length?1:0);
