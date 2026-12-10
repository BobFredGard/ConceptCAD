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
    return P.join(String.fromCharCode(10))+String.fromCharCode(10)+(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');
  })()`,ctx);
  console.log(R);
  if(/ÉCHECS/.test(R))process.exit(1);
})().catch(e=>{console.error(e);process.exit(1);});
