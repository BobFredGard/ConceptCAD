#!/usr/bin/env node
/* V1.34.0 — liste des fichiers du dossier Exemples pour le site GitHub (pages.yml) :
   node tools/exemples-liste.cjs <dossier> → <dossier>/liste.json = [{nom, octets}], triée par nom.
   Lue par src/97-fichiers-site-exemples.js (Ouvrir / Importer proposent ces fichiers).
   Refuse (code 1) un pointeur Git LFS à la place d'un vrai fichier : le site servirait un exemple illisible. */
'use strict';
const fs=require('fs'),path=require('path');
const dir=process.argv[2]||'Exemples';
const ok=/\.(conceptcad(\.gz)?|minifusion(\.json)?|step|stp|iges|igs|stl)$/i;
const out=[],ptr=[];
for(const nom of fs.readdirSync(dir)){
  const p=path.join(dir,nom);const st=fs.statSync(p);
  if(!st.isFile()||!ok.test(nom))continue;
  if(st.size<300){const t=fs.readFileSync(p,'utf8');if(t.startsWith('version https://git-lfs'))ptr.push(nom);}
  out.push({nom,octets:st.size});
}
if(ptr.length){console.error('Pointeurs Git LFS au lieu des fichiers : '+ptr.join(', '));process.exit(1);}
out.sort((a,b)=>a.nom.localeCompare(b.nom,'fr',{sensitivity:'base',numeric:true}));
fs.writeFileSync(path.join(dir,'liste.json'),JSON.stringify(out,null,1)+'\n');
console.log(out.length+' exemples listés dans '+path.join(dir,'liste.json'));
