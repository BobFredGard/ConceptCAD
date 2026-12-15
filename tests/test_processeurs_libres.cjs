// V1.8.6 (Fred, 15/12 : « garder les 2 derniers processeurs de libre pour ne pas bloquer mon système ») :
// réglage « Processeurs laissés libres » (00 cpuLibres). Les calculs en parallèle (FAO, vues du PLAN,
// perçages, noyau multicœur) n'occupent jamais plus que cœurs − libres, fil principal compris,
// et la FAO et le PLAN se partagent ce qui reste.
const vm = require('vm');
const { loadApp } = require('./appvm.cjs');
const { ctx, sandbox } = loadApp();
let ok = 0, ko = 0;
const v = (c, m) => { if (c) { ok++; console.log('  ✓ ' + m); } else { ko++; console.log('  ✗ ' + m); } };
const R = s => vm.runInContext(s, ctx);
console.log('=== V1.8.6 : processeurs laissés libres ===');
sandbox.navigator.hardwareConcurrency = 24;
const LS = {}; sandbox.localStorage.setItem = (k, x) => { LS[k] = String(x); }; // le banc ne garde rien : on note
v(R('cpuLibres') === 2, '1 : 2 processeurs laissés libres par défaut');
v(R('cpuWkMax()') === 21, '2 : 24 cœurs, 2 libres → 21 workers au plus (+ fil principal = 22)');
R('cpuSetLibres(0)');
v(R('cpuWkMax()') === 23, '3 : 0 libre → 23 workers (comme avant V1.8.6)');
v(LS.minifusion_cpuLibres === '0', '4 : réglage gardé sur le poste');
R('cpuSetLibres(3)');
v(R('cpuLibres') === 0, '5 : valeur hors liste refusée');
R('cpuSetLibres(2)');
// FAO et PLAN se partagent les cœurs
R('faoWkActifs=new Array(15).fill({});hlrWks=[];');
v(R('hlrWkNb()') === 6, '6 : 15 workers FAO au travail → PLAN limité à 6 (' + R('hlrWkNb()') + ')');
R('faoWkActifs=[];hlrWks=new Array(10).fill(0).map(()=>({job:{}}));');
v(R('faoWkNbCoeurs()') === 11, '7 : 10 workers du PLAN occupés → FAO limitée à 11 (' + R('faoWkNbCoeurs()') + ')');
R('hlrWks=[];');
v(R('faoWkNbCoeurs()') === 16 && R('hlrWkNb()') === 16, '8 : seul, chacun garde son plafond de 16');
sandbox.navigator.hardwareConcurrency = 4;
v(R('faoWkNbCoeurs()') === 1 && R('hlrWkNb()') === 1, '9 : 4 cœurs, 2 libres → 1 worker (jamais 0)');
console.log(ko ? 'ÉCHEC : ' + ko : 'OK (' + ok + ')');
process.exit(ko ? 1 : 0);
