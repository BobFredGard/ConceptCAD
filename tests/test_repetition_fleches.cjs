// Flèches ▲▼ des quantités de répétition (V1.7.65, src/40-20-repetitions.js repQtyStep / repQtyArrows) — Fred :
// « ajouter des petites flèches aux quantités pour ajouter ou enlever des quantités ».
//   1. ▲ ajoute 1, ▼ enlève 1, jamais sous 2 (l'original + 1 copie) ;
//   2. une formule (« N*2 ») part de sa valeur ; un nom ƒx (« N = 4 ») est gardé (« N = 5 ») ;
//   3. chaque clic envoie « change » : le panneau applique la quantité comme une saisie au clavier ;
//   4. toutes les quantités passent par repQtyInput (création et modification), la 2ᵉ direction dans une rangée.
'use strict';
const vm=require('vm'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const src=fs.readFileSync(path.join(ROOT,'src/40-20-repetitions.js'),'utf8');
const pick=n=>{const m=new RegExp('function '+n+'\\([^]*?\\n\\}','m').exec(src);if(!m)throw new Error(n+' introuvable');return m[0];};
const par=fs.readFileSync(path.join(ROOT,'src/51-parametres.js'),'utf8');
const c={console,Event:function(t){this.type=t;},Math,
  parFxNum:(s)=>{const v=Function('N','return ('+String(s).replace(/,/g,'.')+')')(3);return{ok:isFinite(v),v};}};
vm.createContext(c);
vm.runInContext(/function parIsNumber[^\n]*/.exec(par)[0]+'\n'+/function repQtyRead[^\n]*/.exec(src)[0]+'\n'+pick('repQtyStep'),c);
const P=[],ATT=[];const p=s=>P.push(String(s)),att=(ok,m)=>{if(!ok)ATT.push(m);};
const champ=v=>{const i={value:v,ev:0,dispatchEvent(e){if(e.type==='change')this.ev++;}};return i;};
const pas=(v,d)=>{const i=champ(v);c.__i=i;vm.runInContext('repQtyStep(__i,'+d+')',c);return i;};
// 1.
let i=pas('3',1);att(i.value==='4'&&i.ev===1,'▲ sur 3 : 4 attendu, lu '+i.value);
i=pas('3',-1);att(i.value==='2'&&i.ev===1,'▼ sur 3 : 2 attendu, lu '+i.value);
i=pas('2',-1);att(i.value==='2'&&i.ev===0,'▼ sur 2 : reste 2 sans rien envoyer, lu '+i.value+' ('+i.ev+' envoi)');
// 2.
i=pas('N*2',1);att(i.value==='7','▲ sur « N*2 » (N = 3) : 7 attendu, lu '+i.value);
i=pas('N = 4',1);att(i.value==='N = 5','▲ sur « N = 4 » : « N = 5 » attendu, lu '+i.value);
i=pas('Q = N+1',-1);att(i.value==='Q = 3','▼ sur « Q = N+1 » : « Q = 3 » attendu, lu '+i.value);
// 4.
att(/function repQtyInput[^]*?i\.after\(repQtyArrows\(i\)\)/.test(src),'repQtyInput ne pose plus les flèches');
const pan=fs.readFileSync(path.join(ROOT,'src/40-40-panneau-repetition.js'),'utf8');
att(/rq2\.appendChild\(c2\)/.test(pan),'2ᵉ direction : la quantité doit être dans une rangée (flèches à côté)');
p('Flèches des quantités : '+(ATT.length?'':'tout conforme'));
if(ATT.length){p('ECHECS ('+ATT.length+') :');ATT.forEach(x=>p('  ✗ '+x));}else p('TOUT EST CONFORME');
console.log(P.join('\n'));process.exit(ATT.length?1:0);
