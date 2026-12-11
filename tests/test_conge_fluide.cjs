// V1.7.54 (Fred, 11/12, « Traite tout », Carter Droit) : valider ou rouvrir un congé ne fige plus l'écran. Contrôles :
//  1. rouvrir une fonction reprend les points de contrôle déjà calculés (la clé ne dépend plus de occSkipFeat), et la
//     pièce obtenue est celle d'un rejeu complet sans la fonction ;
//  2. congé calculé sur le solide brut de l'étape d'avant = calculé sur le point de contrôle copié ;
//  3. arête sans ancre : celle trouvée sur la copie de travail est posée sur le vrai document ;
//  4. une attente par suppression de face ; préparation par tranches refusée hors navigateur (banc de test).
const vm=require('vm'),path=require('path');
const {loadApp}=require('./appvm.cjs');
let ko=0;const ok=(c,m)=>{if(!c)ko++;console.log((c?'ok   ':'ÉCHEC ')+m);};
(async()=>{
  const real=await require('./noyau.cjs').charger();
  for(const nom of ['Cavité Test','Support Pédale Déportée R1200RT 2011']){
    const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;
    sandbox.__J=require('./lire-projet.cjs')(path.join(__dirname,'..','Exemples',nom+'.conceptcad'));
    vm.runInContext('occt=__realOcct;occtReady=true;confirm=()=>true;',ctx);
    await vm.runInContext('bundleRestore(__J,{rebuild:false})',ctx);
    const r=JSON.parse(await vm.runInContext(`(async()=>{
      resolveAllSketchHosts();const o={};
      const bilan=F=>JSON.stringify(F.perBody.map(p=>[p.bodyId,occNbSous(p.shape),occCoqueVolume(p.shape).toFixed(6),nomsDe(p.shape)&&nomsDe(p.shape).f]));
      const xs=doc.features.filter(f=>f.type==='xfillet'&&f.visible!==false),f=xs[xs.length-1];
      const avant=doc.features.filter(x=>x.visible!==false).indexOf(f);
      // référence : rejeu complet jusqu'avant la fonction
      occCkClear();occSkipFeat=null;
      const complet=bilan(occFinalShape(null));
      occCkClear();occSkipFeat=f.id;const ref=bilan(occFinalShape(null)),refA=bilan(occFinalShape(avant));occSkipFeat=null;
      occCkClear();occFinalShape(null);
      let n=0;const ap=occApplyXFillets;occApplyXFillets=function(...a){n++;return ap.apply(this,a);};
      occSkipFeat=f.id;const rA=bilan(occFinalShape(avant));o.nA=n;const rT=bilan(occFinalShape(null));occSkipFeat=null;
      o.memeA=rA===refA;o.memeT=rT===ref;
      n=0;o.retour=bilan(occFinalShape(null))===complet&&n===0;
      occApplyXFillets=ap;
      // 2. solide de départ brut ou copié
      {const i=doc.features.filter(x=>x.visible!==false).indexOf(xs[0]);occCkClear();
       const F1=bilan(occFinalShape(i+1));            // rejeu d'un bloc
       occCkClear();occFinalShape(i);const F2=bilan(occFinalShape(i+1)); // départ du point de contrôle
       o.brut=F1===F2;}
      // 3. ancres
      {const c=JSON.parse(JSON.stringify(doc)),g=c.features.find(x=>x.id===f.id),e0=f.edges[0],a0=e0.anchor;
       e0.anchor=null;e0.pos0=[1,2,3];g.edges[0].pos0=[1,2,3];g.edges[0].anchor={t:'p',id:'z'};
       fondAncres(c);o.ancre=!!e0.anchor&&e0.anchor.id==='z';
       e0.anchor={t:'p',id:'mien'};fondAncres(c);o.garde=e0.anchor.id==='mien';
       e0.anchor=null;e0.pos0=[9,9,9];fondAncres(c);o.autre=e0.anchor===null;e0.anchor=a0;}
      // 4.
      const d0=doc;doc={features:[1,2,3,4,5].map(i=>({id:'d'+i,type:'xdelface'}))};o.attentes=regenReprisesMax()>=5;doc=d0;
      let app=0;o.banc=fondAvantEdition(f,()=>{app++;})===false&&app===0;
      return JSON.stringify(o);})()`,ctx));
    console.log('     '+JSON.stringify(r));
    ok(r.nA===0,nom+' : fonction rouverte, aucun congé recalculé');
    ok(r.memeA&&r.memeT,nom+' : même pièce qu’un rejeu complet sans la fonction');
    ok(r.retour,nom+' : retour à la pièce complète sans recalcul');
    ok(r.brut,nom+' : solide brut ou copié, même congé');
    ok(r.ancre&&r.garde&&r.autre,nom+' : ancres reportées');
    ok(r.attentes&&r.banc,nom+' : attentes, banc de test');
  }
  console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
