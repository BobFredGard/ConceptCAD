// Reflet minimum des métaux (V1.7.64, src/12-materiaux.js matEnvInt) — Fred, MERLIN-43-002 en « Aluminium usiné »
// presque noire : « Reflets » à 0 dans la fenêtre RENDU éteignait tout métal (il ne montre que ce qu'il reflète).
//   1. un métal garde au moins MAT_REFLET_MIN × métal, même avec « Reflets » à 0 ; un plastique suit le réglage ;
//   2. au-dessus du minimum, le réglage « Reflets » est respecté tel quel ;
//   3. la vue 3D (vEnvApply) et la fenêtre RENDU (rdMaterial, rdApplyCam) passent bien par matEnvInt.
'use strict';
const vm=require('vm'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const c={console};vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(ROOT,'src/12-materiaux.js'),'utf8'),c,{filename:'12-materiaux.js'});
const P=[],ATT=[];const p=s=>P.push(String(s)),att=(ok,m)=>{if(!ok)ATT.push(m);};
const r=vm.runInContext(`({alu:matEnvInt(matDef('alu').metal,0),noir:matEnvInt(matDef('alu-anod-noir').metal,0),
  abs:matEnvInt(matDef('abs-noir').metal,0),cao:matEnvInt(0.15,0),fort:matEnvInt(1,2),moyen:matEnvInt(1,0.3),
  vide:matEnvInt(1,undefined),plast1:matEnvInt(0,1.4),min:MAT_REFLET_MIN})`,c);
p('Reflets 0 : alu '+r.alu+', alu anodisé noir '+r.noir+', ABS noir '+r.abs+', sans matériau '+r.cao.toFixed(3));
// 1.
att(r.alu>=0.5,'alu avec « Reflets » à 0 : reflet '+r.alu+' (noir à l’écran)');
att(Math.abs(r.noir-r.min*0.75)<1e-9,'alu anodisé noir : minimum proportionnel au métal attendu');
att(r.abs===0,'ABS noir (pas un métal) : doit suivre « Reflets » = 0');
att(r.cao>0&&r.cao<0.2,'sans matériau (métal 0,15) : petit minimum attendu');
// 2.
att(r.fort===2&&r.moyen===r.min&&r.plast1===1.4,'au-dessus du minimum, « Reflets » doit être respecté');
att(r.vide===1,'réglage absent : 1 attendu');
// 3.
const vue=fs.readFileSync(path.join(ROOT,'src/98-rendu-vue.js'),'utf8'),rdu=fs.readFileSync(path.join(ROOT,'src/98-rendu.js'),'utf8');
att(/mat\.envMapIntensity=matEnvInt\(U\.uEnvMet\.value,C\.int\)/.test(vue),'vue 3D (vEnvApply) : matEnvInt non appliqué');
att(/envMapIntensity:matEnvInt\(d\?d\.metal:0\.15,rd\.st\.envInt\)/.test(rdu),'fenêtre RENDU (rdMaterial) : matEnvInt non appliqué');
att(/o\.material\.envMapIntensity=matEnvInt\(o\.material\.metalness,st\.envInt\)/.test(rdu),'fenêtre RENDU (rdApplyCam) : matEnvInt non appliqué');
att(!/envMapIntensity=(C\.int|st\.envInt);/.test(vue+rdu.replace(/m\.roughness=st\.miroir\?0\.35:0\.9;m\.envMapIntensity=st\.envInt;/,'')),'un reflet de corps sans minimum reste');
if(ATT.length){p('');p('ECHECS ('+ATT.length+') :');ATT.forEach(x=>p('  ✗ '+x));}else{p('');p('TOUT EST CONFORME');}
console.log(P.join('\n'));
process.exit(ATT.length?1:0);
