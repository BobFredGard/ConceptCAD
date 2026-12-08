// FAO — FRAISE DE DÉPART À LA HAUTEUR DE SA FICHE (V1.6.31). Fred, 07/12 : « le diamètre est bon, mais
// pas la hauteur. J'ai le même problème sur les forets aussi » — la fraise glissée au point de départ
// (faoDepSync → faoViewerToolCreate) faisait toujours 30 mm, torique Ø25 Lc 62,5 comprise.
const fs=require('fs'),path=require('path');
const lire=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
const sim=lire('88-fao-70-simulation.js'),dep=lire('89-fao-depart.js');
const fn=(s,n)=>{const i=s.indexOf('function '+n+'(');if(i<0)throw new Error(n+' introuvable');let d=0,j=s.indexOf('{',i);for(let k=j;k<s.length;k++){if(s[k]==='{')d++;else if(s[k]==='}'){d--;if(!d)return s.slice(i,k+1);}}};
let n=0,bad=0;const att=(ok,msg)=>{n++;if(!ok){bad++;console.log('  ✗ '+msg);}};
// faux THREE : on ne lit que les échelles et positions
const V=function(){this.x=1;this.y=1;this.z=1;};V.prototype.set=function(x,y,z){this.x=x;this.y=y;this.z=z;};
const O=function(){this.scale=new V();this.position=new V();this.position.set(0,0,0);this.rotation={x:0};this.userData={};this.ch=[];};
O.prototype.add=function(o){this.ch.push(o);};
const THREE={Group:O,Mesh:O,CylinderGeometry:function(){},MeshPhongMaterial:function(){}};
const mk=new Function('THREE','faoViewerToolFill','faoViewerDetail','faoTipSig',fn(sim,'faoViewerToolBodyMake')+fn(sim,'faoViewerToolCreate')+'return faoViewerToolCreate;');
const create=mk(THREE,function(){},1,function(){return '';});
// 1 : hauteur demandée = hauteur du corps (torique Ø25 Lc 62,5 ; foret Ø6,8 Lc 17), Ø inchangé
[[25,62.5,'bull'],[6.8,17,'drill'],[10,25,'flat'],[40,4.8,'slot']].forEach(function(c){
  const T=create(true,c[2],0,c[0],null,c[1]);
  att(T.H===c[1],c[2]+' Ø'+c[0]+' : T.H = '+T.H+' (attendu '+c[1]+')');
  att(T.body.scale.y===c[1],c[2]+' Ø'+c[0]+' : hauteur du corps '+T.body.scale.y+' (attendu '+c[1]+')');
  att(T.body.scale.x===c[0]&&T.body.scale.z===c[0],c[2]+' Ø'+c[0]+' : diamètre gardé');
  att(T.hold.position.z===c[1]+6,c[2]+' : le mandrin est posé au-dessus du corps');
});
// 2 : sans hauteur (simulation, anciens appels) : 30 mm comme avant
{const T=create(true,'flat',0,10,null);att(T.H===30&&T.body.scale.y===30,'sans hauteur : 30 mm (historique)');
 const U=create(true,'flat',0,10,null,0);att(U.H===30,'hauteur nulle : 30 mm');
 const W=create(false,'flat',0,10,null,40);att(W.H===40&&W.body.scale.y===40&&W.body.position.z===20,'cylindre simple : hauteur demandée, centré à mi-hauteur');}
// 3 : la fraise de départ demande la longueur de coupe de la fiche, et se redessine quand elle change
{const s=fn(dep,'faoDepSync');
 att(/faoToolDims\(t\)\.lc\.v/.test(s),'faoDepSync lit la longueur de coupe de la fiche');
 att(/faoViewerToolCreate\(true,kind,cr,d,tp,lcS\)/.test(s),'faoDepSync passe la hauteur à faoViewerToolCreate');
 att(/const sig=\[[^\]]*\blcS\b/.test(s),'la hauteur fait partie de la signature (fiche modifiée → fraise redessinée)');
 att(/H:T\.H\|\|30/.test(s),'la prise à la souris suit la hauteur réelle');}
// 4 : V1.7.2 — les gorges (dents) montent jusqu'en haut de la longueur de coupe (Fred, 08/12 : Lc 45, dents bien sous 42)
{const span=new Function(fn(sim,'faoFluteSpan')+'return faoFluteSpan;')();
 const fill=fn(sim,'faoViewerToolFill');
 att(/y0\+ySpan\*t/.test(fill),'les gorges suivent faoFluteSpan');
 [[0,45],[0.05,45],[0.2,25]].forEach(function(c){const top=(c[0]+span(c[0])+0.05)*c[1];
  att(Math.abs(top-c[1])<1e-9,'haut des dents '+top.toFixed(2)+' mm pour Lc '+c[1]+' (attendu '+c[1]+')');});
 att(span(0.99)>0,'pointe haute : gorges gardées');}
console.log('test_fao_depart_hauteur : '+(n-bad)+'/'+n);
process.exit(bad?1:0);
