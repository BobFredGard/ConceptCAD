// V0.47.2 : « les numéro de version ne sont jamais corectement mis à jour » — README, package.json
// et CHANGELOG doivent suivre APP_VER (tools/docs-version.cjs, appelé par build.js).
const fs=require('fs'),path=require('path');
const {synchroniser,appVer,nbVersions,rangerReadme}=require('../tools/docs-version.cjs');
const ROOT=path.join(__dirname,'..');
const lire=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const ATT=[];const att=(ok,m)=>{console.log((ok?'  ✓ ':'  ✗ ')+m);if(!ok)ATT.push(m);};
const v=appVer();
const r=synchroniser(false);
att(!r.erreurs.length,'1 : tous les passages à tenir à jour existent ('+(r.erreurs.join(' ; ')||'aucune erreur')+')');
att(!r.retards.length,'2 : rien en retard sur '+v+' ('+(r.retards.join(', ')||'aucun')+')');
att(JSON.parse(lire('package.json')).version===v.slice(1),'3 : package.json = APP_VER');
att(lire('README.md').includes('Version actuelle : **'+v+'**'),'4 : README = APP_VER');
att(lire('README.md').includes('renommé en V0.33.0'),'5 : la version historique du README n’est pas touchée');
const c=lire('CHANGELOG.md');
att(c.includes('à `'+v+'`')&&c.includes('## '+v+' - '),'6 : CHANGELOG : en-tête et entrée de '+v);
const nb=nbVersions(c);
att(c.includes('**'+nb+' versions**'),'7 : CHANGELOG : '+nb+' versions annoncées');
// V1.38.10 : une seule nouveauté visible dans le README, les autres repliées automatiquement
{
  const R=lire('README.md'),nl=R.includes('\r\n')?'\r\n':'\n',L=R.split(nl);
  const iV=L.findIndex(l=>/^Version actuelle/.test(l)),iD=L.findIndex(l=>/^<details>/.test(l));
  const vis=L.slice(iV,iD).filter(l=>/^> \*\*V\d/.test(l));
  att(vis.length===1,'8 : README : une seule nouveauté visible ('+vis.length+')');
  const T=['Titre','','Version actuelle : **V9.9.9** · liens','','> **V9.9.9 : neuf** — a','> suite de a','>','> **V9.9.8 : huit** — b','>','> **V9.9.7 : sept** — c','','<details>','<summary><b>Avant</b></summary>','','> **V9.9.6 : six** — d','','</details>','','## Suite'].join('\n');
  const A=rangerReadme(T),a=A.split('\n');
  const d=a.indexOf('<details>');
  att(a.slice(0,d).filter(l=>/^> \*\*V/.test(l)).join('|')==='> **V9.9.9 : neuf** — a'&&a.indexOf('> suite de a')<d,'9 : la première nouveauté reste, entière');
  att(a.slice(d).filter(l=>/^> \*\*V/.test(l)).map(l=>l.slice(4,10)).join(',')==='V9.9.8,V9.9.7,V9.9.6','10 : les autres passent en tête de la partie repliée, dans l’ordre ('+a.slice(d).filter(l=>/^> \*\*V/.test(l)).map(l=>l.slice(4,10)).join(',')+')');
  att(rangerReadme(A)===A,'11 : rangé deux fois = rangé une fois');
  att(A.split('\n').filter(l=>l.trim()&&!/^>\s*$/.test(l)).sort().join('\n')===T.split('\n').filter(l=>l.trim()&&!/^>\s*$/.test(l)).sort().join('\n'),'12 : aucune ligne perdue ni ajoutée');
  att(rangerReadme(T.replace('<details>','<div>'))===null,'13 : README d’une autre forme : signalé, pas abîmé');
  att(rangerReadme(T.replace(/\n/g,'\r\n')).split('\r\n').length===a.length,'14 : fins de ligne Windows gardées');
}
if(ATT.length){console.log('ÉCHEC : '+ATT.length);process.exit(1);}
console.log('OK : documents alignés sur '+v);
