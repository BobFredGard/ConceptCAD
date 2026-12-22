// FAO — FLÈCHES d'entrée et de sortie des parcours (V1.38.6, src/88-fao-62-fleches.js).
// 1. suite écrite à la main : une flèche par descente / montée, bon sens, couleur du trait ;
// 2. deux flèches seulement par opération (début, fin), zone, sortie orange du survol, axe incliné ;
// 3. simulation : flèches repérées par la longueur parcourue, fenêtre du trait.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=[
    "const ATT=[];const att=(ok,msg)=>{if(!ok)ATT.push(msg);};",
    "const J=0xffd60a,V=0x30d158,M=0xff2d92,B=0x2f80ff;",
    "const dit=L=>L.map(f=>(f.d[2]>0?'haut':'bas')+':'+({[J]:'jaune',[V]:'vert',[M]:'magenta',[B]:'bleu'}[f.col]||f.col.toString(16))).join(' ');",
    // approche, plongée, coupe, remontée, transfert, descente rapide, rampe, coupe, arc de sortie, dégagement en avance, remontée
    "const P=[{r:1,x:0,y:0,z:50},{r:1,x:0,y:0,z:5},{r:0,x:0,y:0,z:-2},{r:0,x:20,y:0,z:-2},{r:1,x:20,y:0,z:50},",
    "  {r:1,x:40,y:0,z:50},{r:1,x:40,y:0,z:20},{r:1,x:40,y:0,z:2},{r:0,ent:1,x:45,y:0,z:0},{r:0,ent:1,x:40,y:0,z:-2},{r:0,x:60,y:0,z:-2},",
    "  {r:0,ent:1,x:62,y:2,z:-2},{r:0,x:62,y:2,z:3},{r:1,x:62,y:2,z:50}];",
    "const F=faoFlechesListe(faoFlechesPoints(P),{});",
    "att(dit(F)==='bas:jaune bas:vert haut:magenta bas:jaune bas:vert haut:bleu haut:magenta','suite : '+dit(F));",
    "att(F[0].p[2]===27.5&&F[0].h===45,'approche : flèche au milieu de la descente (vu '+F[0].p+')');",
    "att(F[3].h===48,'deux rapides de suite = une seule flèche');",
    "att(F[4].h===4,'rampe : une seule flèche');",
    // même couleur que le trait de l'aperçu
    "const s=faoSegSplit(P,null);att(s.plg.length/6===4&&s.ret.length/6===2,'aperçu inchangé');",
    // hélice en arcs
    "const H=faoFlechesPoints([{r:1,x:5,y:0,z:1},{r:0,x:5,y:0,z:1},{r:0,ent:1,arc:{i:-5,j:0,cw:0,R:5},x:-5,y:0,z:-1},{r:0,x:20,y:0,z:-1}]);",
    "att(H.length>=4,'arcs développés');",
    "att(dit(faoFlechesListe(H,{}))==='bas:vert','hélice : une flèche verte vers le bas');",
    // remontée juste après un arc : magenta comme son trait, même si l'arc finit à un arrondi près
    "const Q=[{r:0,x:5,y:0,z:0},{r:0,arc:{i:-5,j:0,cw:0,R:5},x:5*Math.cos(2.1)+1e-7,y:5*Math.sin(2.1),z:0}];Q.push({r:1,x:Q[1].x,y:Q[1].y,z:9});",
    "att(dit(faoFlechesListe(faoFlechesPoints(Q),{}))==='haut:magenta'&&faoSegSplit(Q,null).ret.length===6,'remontée après un arc : magenta');",
    "const Z=faoFlechesListe([{r:1,x:0,y:0,z:9},{r:0,ent:1,x:5,y:0,z:0},{r:0,ent:1,x:80,y:0,z:0},{r:0,x:90,y:0,z:0}],{});",
    "att(Z.length===1&&Z[0].p[2]===4.5,'flèche à mi-hauteur, même avec un long bout à plat (vu '+Z[0].p+')');",
    // sortie du survol (orange) en montant
    "const O=faoFlechesListe([{r:0,x:0,y:0,z:0},{r:0,x:9,y:0,z:0},{r:0,ent:1,x:10,y:1,z:2},{r:1,x:10,y:1,z:9}],{sor:0xff9f0a});",
    "att(O.length===2&&O[0].col===0xff9f0a&&O[0].d[2]===1,'survol : sortie orange vers le haut');",
    // zone de l'opération : pas de flèche sur un trait non dessiné, les rapides restent
    "att(dit(faoFlechesListe(P,{clip:function(){}}))==='bas:jaune haut:magenta bas:jaune haut:magenta','zone : seules les flèches des rapides');",
    // axe incliné : « bas » suit l'outil
    "const I=faoFlechesListe([{r:1,x:30,y:0,z:0},{r:1,x:5,y:0,z:0},{r:0,ent:1,x:-1,y:0,z:0},{r:0,x:-1,y:9,z:0},{r:1,x:30,y:9,z:0}],{axe:[1,0,0]});",
    "att(I.length===3&&I[0].d[0]===-1&&I[1].d[0]===-1&&I[2].d[0]===1,'3+2 : sens le long de l\\'outil');",
    // une flèche à la descente du début, une à la remontée de la fin, rien entre les deux
    "const E=L=>dit(faoFlechesBouts(faoFlechesListe(L,{})));",
    "att(E(P)==='bas:jaune haut:magenta','opération : '+E(P));",
    "const FB=faoFlechesBouts(F);att(FB[0]===F[0]&&FB[1]===F[6],'la première descente et la dernière montée');",
    "const D=[{r:1,x:0,y:0,z:5}];for(let z=1;z<=6;z++){D.push({r:0,x:0,y:0,z:-z});D.push({r:1,x:0,y:0,z:5});}",
    "att(E(D)==='bas:vert haut:magenta','perçage débourré : '+E(D));",
    "att(E(P.slice(2))==='haut:magenta','départ dans la coupe : pas de descente fléchée ('+E(P.slice(2))+')');",
    "att(E(P.slice(0,11))==='bas:jaune','fin dans la coupe : pas de montée fléchée ('+E(P.slice(0,11))+')');",
    // simulation
    "const lens=[0];for(let i=1;i<P.length;i++)lens.push(lens[i-1]+Math.hypot(P[i].x-P[i-1].x,P[i].y-P[i-1].y,P[i].z-P[i-1].z));",
    "const S=faoFlechesListe(P,{lens});",
    "att(S.length===7&&S[0].at===22.5&&S.every((f,i)=>!i||f.at>S[i-1].at),'simulation : rangées dans l\\'ordre du parcours');",
    "const saut=lens.slice();for(let i=5;i<saut.length;i++)saut[i]-=20;",
    "att(faoFlechesListe(P,{lens:saut}).length===7,'saut entre deux opérations sans effet sur les flèches');",
    "const po=P.map((q,i)=>i<5?1:2),SB=faoFlechesBouts(S,i=>po[i]);",
    "att(dit(SB)==='bas:jaune haut:magenta bas:jaune haut:magenta','simulation : deux flèches par opération ('+dit(SB)+')');",
    "const u={lo:{value:0},hi:{value:0}};",
    "faoViewerFlechesSuit({lens,fleches:{children:[{material:{uniforms:u}}]}},1,{i:2,f:0.5});",
    "att(u.lo.value===45&&u.hi.value===62,'simulation : même fenêtre que le trait (vu '+u.lo.value+' à '+u.hi.value+')');",
    "const U=faoFlecheForme();att(U.pos.length===U.nrm.length&&U.pos.length%9===0&&Math.max(...U.pos)===0.5&&Math.min(...U.pos)===-0.5,'forme : 1 de long');",
    "ATT.join('\\n');"
  ].join('\n');
  const r=vm.runInContext('(function(){'+R.replace(/ATT\.join\('\\n'\);$/,"return ATT.join('\\n');")+'})()',ctx);
  if(r){console.error('KO test_fao_fleches\n'+r);process.exit(1);}
  console.log('OK test_fao_fleches');process.exit(0);
})().catch(e=>{console.error(e);process.exit(1);});
