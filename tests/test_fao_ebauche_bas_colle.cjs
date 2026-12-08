// FAO 3D — V1.7.6 : un Bas à moins de 0,01 mm sous un fond réel est ce fond (faoGenRough3DIt,
// sansBasColle). Fred, 08/12, SIRAP-14-002 : « la toute dernière passe de l'ébauche 3D vient
// reprendre, juste sur la poche de 120x40, le fond alors qu'il a déjà été fait ! ». Le Bas, pris
// sur la face du fond (-30,135), était gardé au centième (-30,14) : un niveau de plus pour
// 0,005 mm, qui ne trouvait de matière que dans la poche plus profonde.
// Fixture (colonnes de 10 mm, bloc 100×80×20) : poche x[10,90] y[10,70] fond 10, petite poche
// x[30,70] y[30,50] fond 5 (plus bas que le Bas). Ébauche Escargot D10, ap 7, Fond 0, sans le tri
// des passes à vide (sur cette pièce simple, il effaçait déjà la couche ; sur SIRAP, non).
// Avant V1.7.6 : 249 coupes à 9,995 (ébauche), 195 (finition) ; après : 0.
//  1. Bas 9,995 : aucune coupe à 9,995, la poche est vidée à 10 ;
//  2. Bas 9,98 (0,02 sous le fond) : le niveau 9,98 reste (pas collé au fond) ;
//  3. finition de l'ébauche (finSeul), Bas 9,995 : aucun tour à 9,995.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=[
    "const ATT=[];const att=(ok,msg)=>{if(!ok)ATT.push(msg);};",
    "const C=10,NX=10,NY=8;",
    "const mkMesh=function(hAt){const V=[],T=[],K={};",
    "  const vid=function(x,y,z){const k=x+','+y+','+z;if(K[k]===undefined){K[k]=V.length;V.push([x,y,z]);}return K[k];};",
    "  const quad=function(a,b,c,d){const A=vid.apply(null,a),B=vid.apply(null,b),Cc=vid.apply(null,c),Dd=vid.apply(null,d);T.push([A,B,Cc],[A,Cc,Dd]);};",
    "  const H=function(i,j){if(i<0||j<0||i>=NX||j>=NY)return 0;return hAt(i*C+5,j*C+5);};",
    "  for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const h=H(i,j),x0=i*C,y0=j*C,x1=x0+C,y1=y0+C;",
    "    if(h<=0)continue;",
    "    quad([x0,y0,h],[x1,y0,h],[x1,y1,h],[x0,y1,h]);",
    "    quad([x0,y0,0],[x0,y1,0],[x1,y1,0],[x1,y0,0]);",
    "    let hn=H(i+1,j);if(hn<h)quad([x1,y0,hn],[x1,y1,hn],[x1,y1,h],[x1,y0,h]);",
    "    hn=H(i-1,j);if(hn<h)quad([x0,y1,hn],[x0,y0,hn],[x0,y0,h],[x0,y1,h]);",
    "    hn=H(i,j+1);if(hn<h)quad([x1,y1,hn],[x0,y1,hn],[x0,y1,h],[x1,y1,h]);",
    "    hn=H(i,j-1);if(hn<h)quad([x0,y0,hn],[x1,y0,hn],[x1,y0,h],[x0,y0,h]);}",
    "  return {v:V,t:T};};",
    "const M=mkMesh(function(x,y){if(x>30&&x<70&&y>30&&y<50)return 5;if(x>10&&x<90&&y>10&&y<70)return 10;return 20;});",
    "const BX={x0:0,y0:0,x1:100,y1:80};",
    "const BASE={ap:7,ae:4,toolD:10,radial:0.5,axial:0,secu:25,minipasses:0,entry:'circ',sens:'avalant',mode:'anneaux',stockBox:{x0:0,y0:0,x1:100,y1:80}};",
    "const gen=function(bas,o){const z={};for(const k in BASE)z[k]=BASE[k];if(o)for(const k in o)z[k]=o[k];return faoGenRough3D(M,BX,20,bas,z);};",
    "const cuts=function(mv,Z){let n=0;for(let i=1;i<mv.length;i++){const a=mv[i-1],b=mv[i];",
    "  if(!b.r&&Math.abs(a.z-Z)<1e-6&&Math.abs(b.z-Z)<1e-6)n++;}return n;};",
    "const A=gen(9.995,{sansVide:false});",
    "att(cuts(A,10)>0,'1 : la poche est vidée à 10');",
    "att(cuts(A,9.995)===0,'1 : aucune coupe à 9,995 ('+cuts(A,9.995)+')');",
    "const B=gen(9.98,{sansVide:false});",
    "att(cuts(B,9.98)>0,'2 : Bas 0,02 sous le fond : le niveau 9,98 reste');",
    "const F=gen(9.995,{finSeul:true,radial:0});",
    "att(cuts(F,10)>0,'3 : finition : tour au fond 10');",
    "att(cuts(F,9.995)===0,'3 : finition : aucun tour à 9,995 ('+cuts(F,9.995)+')');",
    "({att:ATT,n:[cuts(A,10),cuts(B,9.98),cuts(F,10)]});"
  ].join('\n');
  const r=vm.runInContext(R,ctx);
  if(r.att.length){console.log('KO :\n - '+r.att.join('\n - '));process.exit(1);}
  console.log('OK Bas collé au fond — pas de niveau de 0,005 mm ('+r.n.join(' / ')+')');
  process.exit(0);
})().catch(e=>{console.log('KO',e&&e.stack||e);process.exit(1);});
