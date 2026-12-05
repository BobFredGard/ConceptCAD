// FAO 3D — V1.6.8 : quatre défauts de sûreté des parcours trouvés à la passe de vérification du 05/12
// (Fred : « Oui, corrige »).
//  1. Ébauche sans passe à vide (faoRoughSansVide.filtre) : la remontée d'un morceau inutile lisait la
//     carte de la matière en FIN de niveau — rapide à z+1 à travers ce qui n'est coupé que plus tard.
//  2. Finition, trous ignorés : rentrée en rapide jusqu'à la cote contre la surépaisseur
//     (faoFinRentreesEnAvance : rapide jusqu'à 1 mm au-dessus de la matière, le reste en avance).
//  3. faoClipMovesPoly : dégagement en rapide EN BIAIS depuis la cote de coupe.
//  4. faoFinSansRedite : un tour n'est « déjà fait » par un tour plus bas que si la fraise, depuis ce
//     tour plus bas, monte jusqu'au HAUT de la bande du niveau (L.top), pas seulement jusqu'à sa cote.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const out=vm.runInContext(`(function(){
    const P=[]; const A=(ok,m)=>P.push((ok?'OK   ':'ECHEC')+' : '+m);
    // ---------- 3. dégagement vertical
    (function(){
      const mv=[{r:1,x:0,y:0,z:10},{r:1,x:0,y:0,z:-2},{r:0,x:30,y:0,z:-2},{r:0,x:30,y:10,z:-2}];
      const nm=faoClipMovesPoly(mv,null,0,10,0.5,function(x,y){return !(x>10&&x<20);});
      let biais=0,coupeDans=0;
      for(let k=1;k<nm.length;k++){const a=nm[k-1],b=nm[k];
        if(b.r&&Math.abs(b.z-a.z)>1e-6&&Math.hypot(b.x-a.x,b.y-a.y)>1e-6)biais++;
        if(!b.r&&((a.x+b.x)/2>10.2&&(a.x+b.x)/2<19.8))coupeDans++;}
      A(biais===0,'3a : aucun rapide en biais après le recoupage ('+biais+')');
      A(coupeDans===0,'3b : aucune coupe dans la zone retirée ('+coupeDans+')');
      const f=nm[nm.length-1];
      A(Math.abs(f.x-30)<1e-9&&Math.abs(f.y-10)<1e-9&&Math.abs(f.z+2)<1e-9,'3c : le parcours finit au même point');
    })();
    // ---------- 2. rentrée en avance
    (function(){
      A(typeof faoFinRentreesEnAvance==='function','2a : faoFinRentreesEnAvance existe');
      if(typeof faoFinRentreesEnAvance!=='function')return;
      const mv=[{r:1,x:0,y:0,z:30},{r:1,x:0,y:0,z:5},{r:0,x:10,y:0,z:5},{r:1,x:10,y:0,z:30},{r:1,x:20,y:0,z:30},{r:1,x:20,y:0,z:5},{r:0,x:30,y:0,z:5},{r:1,x:30,y:0,z:30}];
      // matière (surépaisseur de la paroi) jusqu'à 12 sous la fraise au point de rentrée x=20 ; rien en x=0
      const cap=function(x,y){return x>15?12:-1e9;};
      const nm=faoFinRentreesEnAvance(mv.map(function(m){return Object.assign({},m);}),cap);
      let bas=1/0;for(let k=1;k<nm.length;k++){const a=nm[k-1],b=nm[k];if(b.r&&b.z<a.z-1e-9&&Math.abs(b.x-20)<1e-9)bas=Math.min(bas,b.z);}
      A(bas>=13-1e-9&&bas<1/0,'2b : rapide de rentrée arrêté 1 mm au-dessus de la matière (Z '+bas+')');
      const d=nm.filter(function(m){return !m.r&&m.ent&&Math.abs(m.x-20)<1e-9&&Math.abs(m.z-5)<1e-9;});
      A(d.length===1,'2c : fin de descente en avance jusqu’à la cote ('+d.length+')');
      const lib=nm.filter(function(m){return m.r&&Math.abs(m.x)<1e-9&&Math.abs(m.z-6)<1e-9;});
      A(lib.length===1,'2d : point libre : rapide jusqu’à 1 mm de la cote, puis avance ('+lib.length+')');
      const nm2=faoFinRentreesEnAvance(mv.map(function(m){return Object.assign({},m);}),null);
      A(!nm2.some(function(m,k){return k>0&&m.r&&m.z<nm2[k-1].z-1e-9;}),'2e : hauteur de matière inconnue : toute la descente en avance');
    })();
    // ---------- 4. tour de finition gardé si la fraise est trop courte
    (function(){
      const tour=function(z){return [{r:1,x:0,y:0,z:30},{r:1,x:0,y:0,z:z},{r:0,x:40,y:0,z:z},{r:0,x:40,y:30,z:z},{r:0,x:0,y:30,z:z},{r:0,x:0,y:0,z:z},{r:1,x:0,y:0,z:30}];};
      const essai=function(lc){const mv=[{r:1,x:0,y:0,z:30}].concat(tour(10),tour(0)),ch=[1,8];
        faoFinSansRedite(mv,ch,[{z:10,top:20,fin:1},{z:0,top:10,fin:1}],30,lc,null,null);
        return mv.filter(function(m){return !m.r&&Math.abs(m.z-10)<1e-6;}).length;};
      A(essai(12)===4,'4a : paroi de 20, fraise de 12 utiles : le tour à 10 est gardé ('+essai(12)+' coupes)');
      A(essai(25)===0,'4b : fraise de 25 utiles : le tour à 10 est retiré, celui du bas fait tout ('+essai(25)+')');
      A(essai(1/0)===0,'4c : longueur de coupe inconnue : comme avant ('+essai(1/0)+')');
    })();
    // ---------- 1. remontée au-dessus de la matière pas encore coupée
    (function(){
      const M={v:[[-20,-20,0],[80,-20,0],[80,70,0],[-20,70,0]],t:[[0,1,2],[0,2,3]]};
      const sv=faoRoughSansVide(M,{x0:-20,y0:-20,x1:80,y1:70},10,0,10,null);
      A(!!sv,'1a : carte créée');if(!sv)return;
      const z=5,mv=[{r:1,x:0,y:0,z:30},{r:1,x:0,y:0,z:11},{r:0,ent:1,x:0,y:0,z:z},
        {r:0,x:50,y:0,z:z},{r:0,x:50,y:40,z:z},{r:0,x:0,y:40,z:z},      // U : utile
        {r:0,x:50,y:40,z:z},{r:0,x:50,y:0,z:z},{r:0,x:0,y:0,z:z},       // retour par le même chemin : inutile
        {r:0,x:0,y:40,z:z},{r:0,x:-5,y:40,z:z},{r:0,x:-5,y:0,z:z},{r:0,x:5,y:0,z:z},{r:0,x:5,y:40,z:z},{r:0,x:5,y:41,z:z},{r:0,x:-5,y:41,z:z},{r:0,x:-5,y:-1,z:z},{r:0,x:5,y:-1,z:z}]; // la barre du U et ses voisines, coupées APRÈS
      const gain=sv.filtre(mv,2,z,0.1,4.9,30,2,false);
      A(gain>100,'1b : le retour inutile est retiré ('+gain.toFixed(0)+' mm)');
      let bas=1/0;
      for(let k=1;k<mv.length;k++){const a=mv[k-1],b=mv[k];
        if(b.r&&Math.abs(a.z-b.z)<1e-6&&Math.abs(a.x)<1e-6&&Math.abs(b.x)<1e-6&&Math.abs(a.y-b.y)>30)bas=Math.min(bas,b.z);}
      A(bas>=11-1e-6&&bas<1/0,'1c : traversée en rapide au-dessus de la matière encore là (brut à 10) : Z '+bas);
      // avec « une seule entrée » : pas de glissement droit à la cote à travers la matière pleine
      const sv2=faoRoughSansVide(M,{x0:-20,y0:-20,x1:80,y1:70},10,0,10,null);
      const mv2=[{r:1,x:0,y:0,z:30},{r:1,x:0,y:0,z:11},{r:0,ent:1,x:0,y:0,z:z},
        {r:0,x:50,y:0,z:z},{r:0,x:50,y:40,z:z},{r:0,x:0,y:40,z:z},{r:0,x:50,y:40,z:z},{r:0,x:50,y:0,z:z},{r:0,x:0,y:0,z:z},{r:0,x:0,y:40,z:z},{r:0,x:-5,y:40,z:z},{r:0,x:-5,y:0,z:z},{r:0,x:5,y:0,z:z},{r:0,x:5,y:40,z:z},{r:0,x:5,y:41,z:z},{r:0,x:-5,y:41,z:z},{r:0,x:-5,y:-1,z:z},{r:0,x:5,y:-1,z:z}];
      sv2.filtre(mv2,2,z,0.1,4.9,30,2,true);
      let droit=0;for(let k=1;k<mv2.length;k++){const a=mv2[k-1],b=mv2[k];
        if(!b.r&&Math.abs(a.x)<1e-6&&Math.abs(b.x)<1e-6&&Math.abs(a.y-40)<1e-6&&Math.abs(b.y)<1e-6)droit++;}
      A(droit===0,'1d : une seule entrée : pas de traversée droite à la cote dans la matière pleine ('+droit+')');
    })();
    return P;
  })()`,ctx);
  let bad=0;out.forEach(l=>{console.log(l);if(l.startsWith('ECHEC'))bad++;});
  console.log(bad?'✗ '+bad+' échec(s)':'✓ test_fao_parcours_surete');
  process.exit(bad?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
