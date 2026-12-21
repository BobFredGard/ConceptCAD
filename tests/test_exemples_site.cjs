// Exemples du site GitHub (V1.34.0) : liste refaite par tools/exemples-liste.cjs, choix du site
// (exSiteActif) et taille affichée, sans navigateur. Ouvrir / Importer dans la page ont été essayés à la main.
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm'),os=require('os'),cp=require('child_process');
const racine=path.join(__dirname,'..');
let n=0,ko=0;const ok=(t,c,d)=>{n++;if(!c){ko++;console.log('KO '+t+(d!==undefined?' : '+d:''));}};
// 1) la liste : fichiers retenus, triés, liste.json écrit ; un pointeur Git LFS est refusé
const d=fs.mkdtempSync(path.join(os.tmpdir(),'cc-ex-'));
fs.writeFileSync(path.join(d,'Zèbre.conceptcad'),'{"a":1}');
fs.writeFileSync(path.join(d,'axe.conceptcad'),'{"a":2}');
fs.writeFileSync(path.join(d,'Pièce.step'),'ISO-10303-21;'+'x'.repeat(400));
fs.writeFileSync(path.join(d,'notes.txt'),'rien');
fs.writeFileSync(path.join(d,'vieux.miniFusion.bak'),'rien');
const outil=path.join(racine,'tools','exemples-liste.cjs');
let r=cp.spawnSync(process.execPath,[outil,d],{encoding:'utf8'});
ok('liste : sortie 0',r.status===0,r.stderr);
const L=JSON.parse(fs.readFileSync(path.join(d,'liste.json'),'utf8'));
ok('liste : 3 fichiers retenus, triés sans tenir compte des majuscules',L.map(e=>e.nom).join('|')==='axe.conceptcad|Pièce.step|Zèbre.conceptcad',L.map(e=>e.nom).join('|'));
ok('liste : taille en octets',L[1].octets===413,L[1].octets);
fs.writeFileSync(path.join(d,'Pointeur.conceptcad'),'version https://git-lfs.github.com/spec/v1\noid sha256:00\nsize 12\n');
r=cp.spawnSync(process.execPath,[outil,d],{encoding:'utf8'});
ok('liste : pointeur LFS refusé',r.status===1&&/Pointeur/.test(r.stderr),r.status+' '+r.stderr);
fs.rmSync(d,{recursive:true,force:true});
// 2) le site : github.io ou ?exemples, jamais en fichier local
const code=fs.readFileSync(path.join(racine,'src','97-fichiers-site-exemples.js'),'utf8');
const essai=(loc,lg)=>{const c=vm.createContext({location:loc,langue:lg||'fr',document:{createElement:()=>({}),head:{appendChild(){}}}});
  vm.runInContext(code+';this.actif=exSiteActif();this.T=exTaille;',c);return c;};
ok('site GitHub',essai({protocol:'https:',hostname:'bobfredgard.github.io',search:''}).actif===true);
ok('serveur local sans ?exemples',essai({protocol:'http:',hostname:'localhost',search:''}).actif===false);
ok('serveur local avec ?exemples',essai({protocol:'http:',hostname:'localhost',search:'?exemples'}).actif===true);
ok('fichier autonome',essai({protocol:'file:',hostname:'',search:'?exemples'}).actif===false);
ok('NumPLans',essai({protocol:'https:',hostname:'plans.justet.com',search:''}).actif===false);
ok('application Windows',essai({protocol:'http:',hostname:'tauri.localhost',search:''}).actif===false);
const T=essai({protocol:'https:',hostname:'x.github.io',search:''}).T,TE=essai({protocol:'https:',hostname:'x.github.io',search:''},'en').T;
ok('taille Ko',T(4100)==='4 Ko',T(4100));
ok('taille Mo',T(2831155)==='2,7 Mo',T(2831155));
ok('taille Mo arrondie au-delà de 10',T(22020096)==='21 Mo',T(22020096));
ok('taille en anglais',TE(2831155)==='2.7 MB'&&TE(4100)==='4 KB',TE(2831155)+' '+TE(4100));
// 3) branchements : Ouvrir, Importer, et le site publie la liste
const f97=fs.readFileSync(path.join(racine,'src','97-fichiers-projets.js'),'utf8');
const imp=fs.readFileSync(path.join(racine,'src','90-30-import.js'),'utf8');
const yml=fs.readFileSync(path.join(racine,'.github','workflows','pages.yml'),'utf8');
ok('Ouvrir passe par la fenêtre des exemples',/async function mffOpen\(\)\{[\s\S]{0,200}exFenetre\('ouvrir'\)/.test(f97));
ok('Importer passe par la fenêtre des exemples',/btnImport'\)\.onclick=[^\n]*exFenetre\('import'\)/.test(imp));
ok('import d’un fichier en une fonction',/async function importFichier\(f\)/.test(imp));
ok('le site fait la liste',/node tools\/exemples-liste\.cjs _site\/Exemples/.test(yml));
console.log((ko?'✗':'✓')+' exemples du site : '+(n-ko)+'/'+n);
process.exit(ko?1:0);
