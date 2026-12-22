// V1.7.39 : l'aperçu d'un congé calcule la fonction que « OK » créera et son résultat est repris au rejeu.
// Contrôle : même volume, mêmes faces et arêtes, mêmes noms et messages qu'un « OK » calculé sans aperçu ; et rien
// n'est repris si un réglage a changé entre l'aperçu et la validation. Essai sur une pièce d'exemple.
const vm=require('vm'),path=require('path');
const {loadApp}=require('./appvm.cjs');
const json=require('./lire-projet.cjs')(path.join(__dirname,'..','Exemples','Cavité Test.conceptcad'));
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;sandbox.__J=json;
  vm.runInContext('occt=__realOcct;occtReady=true;confirm=()=>true;',ctx);
  const R=await vm.runInContext(`(async()=>{
    const P=[];let ko=0;const ok=(c,m)=>{if(!c)ko++;P.push('  '+(c?'✓':'✗')+' '+m);};
    await bundleRestore(__J,{rebuild:false});resolveAllSketchHosts();
    const i=doc.features.map(f=>f.type).lastIndexOf('xfillet');doc.features=doc.features.slice(0,i+1);const f=doc.features[i];
    const neuf=()=>{const g=JSON.parse(JSON.stringify(f,(k,v)=>(k&&k[0]==='_')?undefined:v));g.id='neuf1';return g;};
    const bid=f.body||doc.bodies[0].id;
    const go=()=>{const F=occFinalShape(null);const p=F.perBody.find(q=>q.bodyId===bid);
      const r={e:occCoqueVolume(p.shape).toFixed(4)+' '+occNbSous(p.shape)+' '+JSON.stringify(nomsDe(p.shape))+JSON.stringify(F.msgs||[]),sig:p.sig};occCleanup(F,null);return r;};
    const sans=()=>{occCkClear();doc.features.splice(i,1);return go().sig;};
    sans();doc.features.splice(i,0,neuf());const direct=go().e;
    let sig=sans();let A=occApercuCalcule(sig,neuf());
    ok(!!(A&&A.shape),'aperçu calculé');if(A&&A.shape)A.shape.delete();
    doc.features.splice(i,0,neuf());const repris=go().e;
    ok(occApercuMemo===null,'résultat de l’aperçu repris par le rejeu');
    ok(direct===repris,'même pièce que sans aperçu (volume, faces, noms, messages)');
    sig=sans();A=occApercuCalcule(sig,neuf());if(A&&A.shape)A.shape.delete();
    const g=neuf();g.edges.forEach(e=>{e.r=e.r*0.5;});doc.features.splice(i,0,g);const autre=go().e;
    ok(occApercuMemo!==null&&autre!==direct,'rayon changé depuis l’aperçu : recalculé, rien de repris');
    occApercuOublie();
    // V1.35.1 : le NOM de chaque arête (référence durable, cherchée d'abord au rejeu) est écrit par le calcul sur
    // la fonction. Repris de l'aperçu, il doit revenir sur la vraie fonction comme après un rejeu direct — la
    // fonction que « OK » crée n'en porte pas encore (mkEdges, 80).
    const sansNom=()=>{const g=neuf();g.edges.forEach(e=>{delete e.nom;});return g;};
    sans();doc.features.splice(i,0,sansNom());go();
    const nomsDirect=doc.features[i].edges.map(e=>e.nom||null);
    sig=sans();A=occApercuCalcule(sig,sansNom());if(A&&A.shape)A.shape.delete();
    doc.features.splice(i,0,sansNom());go();
    const nomsRepris=doc.features[i].edges.map(e=>e.nom||null);
    ok(occApercuMemo===null,'fonction sans nom d’arête : résultat de l’aperçu repris');
    ok(nomsDirect.length>0&&nomsDirect.every(n=>!!n),'rejeu direct : chaque arête reçoit son nom ('+nomsDirect.filter(n=>!!n).length+'/'+nomsDirect.length+')');
    ok(JSON.stringify(nomsRepris)===JSON.stringify(nomsDirect),'repris de l’aperçu : mêmes noms d’arêtes qu’au rejeu direct ('+nomsRepris.filter(n=>!!n).length+'/'+nomsRepris.length+' présents)');
    occApercuOublie();
    // Dans le navigateur, « OK » est d'abord calculé sur une COPIE du document (recalcul de fond, 31 rebuildEdit) ;
    // le rejeu final du vrai document ne fait que relire le point de contrôle : le nom doit arriver jusqu'à lui,
    // que le congé vienne de l'aperçu ou qu'il soit calculé pendant ce recalcul.
    const fond=()=>{const T=fondTache(tlReplayCount());for(let n=0;n<100000&&!T.next().done;n++);};
    for(const apercu of [true,false]){
      sig=sans();occApercuOublie();
      if(apercu){A=occApercuCalcule(sig,sansNom());if(A&&A.shape)A.shape.delete();}
      doc.features.splice(i,0,sansNom());fond();
      if(apercu)ok(occApercuMemo===null,'recalcul de fond sur une copie du document : résultat de l’aperçu repris');
      let nCalc=0;const ap=occApplyXFillets;occApplyXFillets=function(...a){nCalc++;return ap.apply(this,a);};
      try{go();}finally{occApplyXFillets=ap;}
      const nomsFond=doc.features[i].edges.map(e=>e.nom||null);
      ok(nCalc===0,'rejeu final du vrai document : point de contrôle relu, rien de recalculé');
      ok(JSON.stringify(nomsFond)===JSON.stringify(nomsDirect),'… et les noms d’arêtes sont sur le vrai document ('+(apercu?'congé venu de l’aperçu':'congé calculé pendant le recalcul de fond')+', '+nomsFond.filter(n=>!!n).length+'/'+nomsFond.length+' présents)');
    }
    occApercuOublie();
    // V1.35.1 : clés que le calcul à part a refusées (apWkFondNon, 21) — chacune porte toute l'empreinte du début du
    // fil ; elles ne s'entassent plus (pas plus que de points de contrôle) et partent avec les points de contrôle.
    const maxCk=occCkMax(),nRefus=maxCk+40;
    for(let k=0;k<nRefus;k++)apWkFondFini('refus'+k,null);
    ok(apWkFondNon.size<=maxCk&&apWkFondNon.has('refus'+(nRefus-1))&&!apWkFondNon.has('refus0'),'clés refusées par le calcul à part : '+apWkFondNon.size+' gardées sur '+nRefus+' ('+maxCk+' au plus, les plus récentes)');
    occCkClear();
    ok(apWkFondNon.size===0,'… et oubliées quand les points de contrôle sont vidés ('+apWkFondNon.size+' restantes)');
    return P.join(String.fromCharCode(10))+String.fromCharCode(10)+(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');
  })()`,ctx);
  console.log(R);
  if(/ÉCHECS/.test(R))process.exit(1);
})().catch(e=>{console.error(e);process.exit(1);});
