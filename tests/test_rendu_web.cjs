// Atelier RENDU (V1.23.0) : export pour le web (src/98-rendu-web.js) et plan proche de la caméra (98-rendu.js).
//   1. maillage écrit puis relu par un décodeur indépendant : positions, normales, triangles, couleurs et usure ;
//   2. page : une seule fin de script par script, titre échappé, aucune adresse extérieure, réglages lisibles ;
//   3. nom de fichier utilisable comme adresse ;
//   4. plan proche : vue rapprochée d'une voiture, deux surfaces à 1 mm l'une de l'autre restent séparées ;
//   5. aucun source ne contient l'ouverture de commentaire HTML (le navigateur perdrait la fin du script de l'application).
'use strict';
const vm=require('vm'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),lire=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
let ko=0;const att=(ok,m)=>{console.log((ok?'OK  ':'KO  ')+m);if(!ok)ko++;};
const c={console,TextDecoder,TextEncoder};c.window=c;c.self=c;vm.createContext(c);
for(const f of ['threejs/three.min.js','src/98-rendu-reliefs.js','src/98-rendu-surface.js','src/98-rendu-web.js'])vm.runInContext(lire(f),c,{filename:f});
const js98=lire('src/98-rendu.js').replace(/\r/g,''),bout=n=>{const i=js98.indexOf('function '+n+'('),j=js98.indexOf('\n}',i);if(i<0||j<0)throw new Error(n);return js98.slice(i,j+2);};
vm.runInContext(['rdEnvDesc','rdEnvScene','rdNear'].map(bout).join('\n'),c);
// 1. maillage
const X=vm.runInContext(`(()=>{const g=new THREE.SphereGeometry(40,24,16).toNonIndexed();g.translate(1000,-500,20);const n=g.attributes.position.count,C=new Float32Array(n*3),U=new Float32Array(n*2);
  for(let i=0;i<n;i++){C[i*3]=(i%5)/4;C[i*3+1]=.5;U[i*2+1]=(i%3)/2;}
  g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setAttribute('aUse',new THREE.BufferAttribute(U,2));return {g,w:rwGeo(g)};})()`,c);
{
  const {t,o}=X.w,g=X.g.attributes,na=10,n=t.v*na+t.f,L=new Int32Array(n);
  for(let i=0;i<n;i++){const z=o[i]|o[n+i]<<8|o[2*n+i]<<16;L[i]=(z>>>1)^-(z&1);}
  const ch=[];for(let k=0;k<na;k++){let a=0;ch.push(Array.from({length:t.v},(_,i)=>a+=L[k*t.v+i]));}
  let a=0;const ix=Array.from({length:t.f},(_,i)=>a+=L[na*t.v+i]);
  att(o.length===3*n&&t.c===1&&t.u===1,'taille et attributs annoncés');
  att(t.f>0&&t.f<=g.position.count&&ix.every(i=>i>=0&&i<t.v),'triangles valides ('+t.f/3+')');
  // même suite de coins que l'original, aux triangles aplatis des pôles près
  let k=0,dp=0,dn=1,dc=0;
  for(let q=0;q<g.position.count;q+=3){
    const P=[0,1,2].map(j=>[g.position.getX(q+j),g.position.getY(q+j),g.position.getZ(q+j)]),d=(u,v)=>Math.hypot(u[0]-v[0],u[1]-v[1],u[2]-v[2]);
    if(Math.min(d(P[0],P[1]),d(P[1],P[2]),d(P[0],P[2]))<1e-3)continue;
    for(let j=0;j<3;j++){const i=ix[k++],p=[0,1,2].map(e=>t.o[e]+ch[e][i]*t.q);dp=Math.max(dp,d(p,P[j]));
      let x=ch[3][i]/2047,y=ch[4][i]/2047;const z=1-Math.abs(x)-Math.abs(y);if(z<0){const s=x;x=(1-Math.abs(y))*(x>=0?1:-1);y=(1-Math.abs(s))*(y>=0?1:-1);}
      const l=Math.hypot(x,y,z);dn=Math.min(dn,(x*g.normal.getX(q+j)+y*g.normal.getY(q+j)+z*g.normal.getZ(q+j))/l);
      dc=Math.max(dc,Math.abs(ch[5][i]/255-g.color.getX(q+j)),Math.abs(ch[9][i]/255-g.aUse.getY(q+j)));}
  }
  att(k===t.f,'tous les triangles utiles sont là');
  att(dp<0.002,'positions à '+dp.toFixed(5)+' mm près (pièce de 80 mm)');
  att(dn>0.99999,'normales tenues ('+dn.toFixed(6)+')');
  att(dc<0.003,'couleurs et usure tenues');
}
// 2. page
const titre='Pièce <b>"1" & 2</b>';
c.__t=titre;
const page=vm.runInContext(`rwPage(__t,{amb:'vitrine',fond:'#fff',tons:'neutre'},['/* ConceptCAD — three */var a="</script>";var b="<!'+'--";','var c=1;'],'QUJD').join('')`,c);
att((page.match(/<script/g)||[]).length===4&&(page.match(/<\/script>/g)||[]).length===4,'quatre scripts, quatre fins de script');
att(!page.includes('<!'+'--'),'pas d’ouverture de commentaire');
att(!page.includes('<b>')&&page.includes('Pièce &lt;b&gt;&quot;1&quot; &amp; 2'),'titre échappé');
att(!/(src|href)="?https?:/.test(page),'aucune adresse extérieure');
{const s=page.split(/<script[^>]*>/).slice(1).map(x=>x.split('</script>')[0]),code=s[3];let e='';try{new vm.Script(code);}catch(x){e=x.message;}
  att(!e&&code.includes('relShader')&&code.includes('rwVue({"amb":"vitrine"'),'code de la page lisible par le navigateur '+e);}
// 3. noms
att(vm.runInContext('rwFichier("Barquette n° 120 — Évidée")',c)==='barquette-n-120-evidee-3d.html'&&vm.runInContext('rwFichier("")',c)==='piece-3d.html','nom de fichier pour le web');
// 4. plan proche
const N=vm.runInContext(`(()=>{const box=new THREE.Box3(new THREE.Vector3(-540,-790,0),new THREE.Vector3(3150,790,1550)),c=box.getCenter(new THREE.Vector3()),R=box.getSize(new THREE.Vector3()).length()/2;
  const f=d=>{const k=new THREE.PerspectiveCamera(30,16/9,1,1e5);k.position.copy(c).add(new THREE.Vector3(-1,-.9,.35).setLength(d));k.up.set(0,0,1);k.lookAt(c);k.updateMatrixWorld();return rdNear(box,k,R);};
  return [4000,8000,20000,10].map(d=>({d,n:f(d),R}));})()`,c);
for(const {d,n} of N.slice(0,3)){const pas=d*d/(n*16777216);att(n>0&&n<d&&pas<0.1,'recul '+d+' mm : plan proche '+n.toFixed(0)+' mm, écart séparé '+pas.toFixed(4)+' mm');}
att(N[3].n>0,'caméra dans la pièce : plan proche positif');
// 5. sources
{const L=fs.readdirSync(path.join(ROOT,'src')).filter(f=>f.startsWith('98-rendu')&&lire('src/'+f).includes('<!'+'--'));att(!L.length,'aucune ouverture de commentaire HTML dans l’atelier '+L);}
console.log(ko?'*** '+ko+' ÉCHEC(S) ***':'*** TOUT PASSE ***');process.exit(ko?1:0);
