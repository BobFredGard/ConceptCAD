// FAO 3D — V1.5.28 : finir par zone (Fred, 04/12, MERLIN-45-001 : « pourquoi ne pas finir par zone ?
// Tu commences à un endroit, puis tu pars faire 2 coins, puis tu reviens au 1er endroit »).
//  1. faoFinParZone : deux endroits éloignés A et B, deux niveaux chacun, donnés entrelacés
//     (A haut, B haut, A bas, B bas) → A haut, A bas, B haut, B bas ; un morceau qui touche
//     un morceau d'avant reste après lui ; toutes les coupes gardées, liaisons au-dessus de la matière ;
//  2. faoPetitsEnRoute : un petit coin (3 mm) placé au milieu d'un niveau, loin du point où il est
//     donné, est fait au passage du grand parcours, au point le plus proche ; un morceau sans coupe
//     (descente puis remontée sur place) est retiré.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=[
    "const ATT=[];const att=(ok,msg)=>{if(!ok)ATT.push(msg);};",
    "const S=25;",
    // morceau : rapide au-dessus, descente, carré de côté c à la cote z autour de (x,y)
    "const piece=function(mv,x,y,z,c,tag){mv.push({r:1,x:x,y:y,z:S});mv.push({r:1,x:x,y:y,z:z+1});mv.push({r:0,x:x,y:y,z:z,ent:1});",
    "  mv.push({r:0,x:x+c,y:y,z:z,tag:tag});mv.push({r:0,x:x+c,y:y+c,z:z,tag:tag});mv.push({r:0,x:x,y:y+c,z:z,tag:tag});mv.push({r:0,x:x,y:y,z:z,tag:tag});};",
    "const tags=function(mv){const o=[];for(let i=0;i<mv.length;i++){const t=mv[i].tag;if(t&&o[o.length-1]!==t)o.push(t);}return o.join(' ');};",
    "const coupe=function(mv){let L=0;for(let i=1;i<mv.length;i++)if(!mv[i].r)L+=Math.hypot(mv[i].x-mv[i-1].x,mv[i].y-mv[i-1].y);return L;};",
    "let mv=[{r:1,x:0,y:0,z:S}];",
    "piece(mv,0,0,10,10,'Ah');piece(mv,100,0,10,10,'Bh');piece(mv,2,2,5,6,'Ab');piece(mv,102,2,5,6,'Bb');mv.push({r:1,x:102,y:2,z:S});",
    "const hAt=function(x,y){return 12;};",
    "const nz=faoFinParZone(mv,6,S,hAt);",
    "att(tags(nz)==='Ah Ab Bh Bb','1 : ordre par zone ('+tags(nz)+')');",
    "att(Math.abs(coupe(nz)-coupe(mv))<1e-6,'1 : coupes gardées ('+coupe(mv).toFixed(1)+' → '+coupe(nz).toFixed(1)+')');",
    // liaison A → B : rapide à 13 (matière 12 + 1), pas au plan de sécurité
    "let hL=null;for(let i=1;i<nz.length;i++){const a=nz[i-1],b=nz[i];if(b.r&&Math.abs(b.x-a.x)>50)hL=b.z;}",
    "att(hL!==null&&Math.abs(hL-13)<1e-6,'1 : liaison au-dessus de la matière ('+hL+')');",
    // un morceau qui touche un morceau d'avant (même endroit, plus bas) reste après lui
    "let m2=[{r:1,x:0,y:0,z:S}];piece(m2,0,0,10,10,'Ah');piece(m2,100,0,10,10,'Bh');piece(m2,104,4,5,4,'Bb');piece(m2,3,3,5,4,'Ab');m2.push({r:1,x:3,y:3,z:S});",
    "const n2=faoFinParZone(m2,6,S,hAt);",
    "att(tags(n2)==='Ah Ab Bh Bb','1 : dépendances respectées ('+tags(n2)+')');",
    // 2. petit coin au milieu d'un niveau : grand tour (0,0)-(60,0)-(60,40)-(0,40), coin en (62,42)
    "let m3=[{r:1,x:0,y:0,z:S}];",
    "m3.push({r:1,x:0,y:0,z:6});m3.push({r:0,x:0,y:0,z:5,ent:1});",
    "m3.push({r:0,x:60,y:0,z:5,tag:'G1'});m3.push({r:0,x:60,y:40,z:5,tag:'G1'});m3.push({r:0,x:30,y:40,z:5,tag:'G1'});",
    "m3.push({r:1,x:30,y:40,z:S});m3.push({r:1,x:30,y:40,z:6});m3.push({r:0,x:30,y:40,z:5,ent:1});m3.push({r:0,x:0,y:40,z:5,tag:'G2'});m3.push({r:0,x:0,y:0,z:5,tag:'G2'});",
    "m3.push({r:1,x:0,y:0,z:S});m3.push({r:1,x:62,y:42,z:S});m3.push({r:1,x:62,y:42,z:6});m3.push({r:0,x:62,y:42,z:5,ent:1});m3.push({r:0,x:62,y:39,z:5,tag:'C'});",
    "m3.push({r:1,x:62,y:39,z:S});m3.push({r:1,x:10,y:10,z:S});m3.push({r:0,x:10,y:10,z:5});m3.push({r:1,x:10,y:10,z:S});",
    "const n3=faoPetitsEnRoute(m3,0,6,S,hAt);",
    "att(tags(n3)==='G1 C G1 G2','2 : coin fait au passage ('+tags(n3)+')');",
    "let ici=-1;for(let i=0;i<n3.length;i++)if(n3[i].tag==='C'){ici=i;break;}",
    "let avant=null;for(let i=ici-1;i>=0;i--)if(!n3[i].r&&n3[i].tag==='G1'){avant=n3[i];break;}",
    "att(avant&&avant.x===60&&avant.y===40,'2 : rattaché au point le plus proche ('+(avant?avant.x+','+avant.y:'-')+')');",
    "let sur=0;for(let i=1;i<n3.length;i++)if(!n3[i].r&&n3[i].x===10&&n3[i].y===10)sur++;",
    "att(sur===0,'2 : plongée sans coupe retirée');",
    "({att:ATT});"
  ].join('\n');
  const r=vm.runInContext(R,ctx);
  if(r.att.length){console.log('KO :\n - '+r.att.join('\n - '));process.exit(1);}
  console.log('OK finir par zone (finition de l\'ébauche) et petits morceaux en route');
  process.exit(0);
})().catch(e=>{console.log('KO',e&&e.stack||e);process.exit(1);});
