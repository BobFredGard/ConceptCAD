// V1.7.52 (Fred, 11/12, Carter Droit : découpe « à travers tout », 2 à 3 s d'écran figé) : dans un rejeu de fond,
// la découpe (extrusion, perçage) est calculée par le worker des congés. Contrôles, avec le VRAI code du worker :
//  1. même solide, mêmes noms que le rejeu de la page, et la page ne refait pas la découpe ;
//  2. refus du worker : calcul sur la page, même résultat ; petite pièce, rejeu de la page : worker pas appelé ;
//  3. suppression de face : noms redonnés par tranches = d'un bloc ; arêtes des projections lues d'avance = les mêmes.
const vm=require('vm'),fs=require('fs'),path=require('path');
const {loadApp}=require('./appvm.cjs');
let ko=0;const ok=(c,m)=>{if(!c)ko++;console.log((c?'ok   ':'ÉCHEC ')+m);};
(async()=>{
  const real=await require('./noyau.cjs').charger();
  let script='';
  fs.readFileSync(process.env.APP_FILE||path.join(__dirname,'..','ConceptCAD.html'),'utf8').replace(/<script[^>]*>([\s\S]*?)<\/script>/g,(m,s)=>{if(s.length>1e5&&s.includes('21-apercu-conge-calcul.js'))script=s;});
  for(const nom of ['Cavité Test','Support Pédale Déportée R1200RT 2011']){
    const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;sandbox.__T=script;
    sandbox.__J=require('./lire-projet.cjs')(path.join(__dirname,'..','Exemples',nom+'.conceptcad'));
    const src=vm.runInContext('apWkSource(__T)',ctx),out=[];
    const sb={console,performance,URL,Date,setTimeout,clearTimeout,Math,JSON,WebAssembly,__real:real,postMessage:m=>out.push(m)};sb.self=sb;
    const cw=vm.createContext(sb);
    vm.runInContext(src+';occt=__real;occtReady=true;self.__wkArme=true;',cw);
    vm.runInContext('occt=__realOcct;occtReady=true;confirm=()=>true;',ctx);
    await vm.runInContext('bundleRestore(__J,{rebuild:false})',ctx);
    sandbox.__travail=async()=>{const m=sandbox.__msgs.shift(),c=m.coupe;
      const d=Object.assign(JSON.parse(JSON.stringify(Object.assign({},m,{brep:null,coupe:null}))),{brep:m.brep,coupe:c?{brep:c.brep,noms:JSON.parse(JSON.stringify(c.noms)),trous:c.trous}:null});
      await cw.onmessage({data:d});return out[out.length-1];};
    const r=JSON.parse(await vm.runInContext(`(async()=>{
      resolveAllSketchHosts();const o={};
      const bilan=F=>JSON.stringify(F.perBody.map(p=>[p.bodyId,occNbSous(p.shape),occCoqueVolume(p.shape).toFixed(6)]));
      const noms=()=>JSON.stringify(occCk.map(c=>nomsDe(c.shape)&&nomsDe(c.shape).f));
      let coupes=0;const uc=occUnifyCutSeams;occUnifyCutSeams=function(...a){coupes++;return uc(...a);};
      occCkClear();coupes=0;let F=occFinalShape(null);o.ref=bilan(F);o.refN=noms();o.coupes=coupes;
      globalThis.__msgs=[];apWkPossible=()=>true;apWkSur.clear();
      apWkFondDemande=()=>false; // congés : sur la page (test_fond_a_part)
      apWkStart=()=>{if(!apWk)apWk={pret:true,job:null,base:null,w:{postMessage:m=>{__msgs.push(m);},terminate(){}}};return apWk;};
      let gros=true;apWkFaces.get=()=>gros?9999:10;
      const errs=[];
      const fond=async(traite)=>{occCkClear();apWk=null;apWkFond=null;coupes=0;let n=0,att=0;
        const g=occFinalShapeGen(null,true);
        for(;;){apWkFondOk=true;let r;try{r=g.next();}finally{apWkFondOk=false;}
          if(r.done)return {F:r.value,n};
          if(r.value&&r.value.attente){att++;if(__msgs.length){n++;await traite();}}
          if(att>500)throw new Error('sans fin');}};
      let R=await fond(async()=>{const m=await __travail();if(m.t!=='fin')errs.push(m.err);apWkMsg(apWk,m);});
      o.errs=errs;o.solide=bilan(R.F)===o.ref;o.noms=noms()===o.refN;o.n=R.n;o.page1=coupes;
      R=await fond(async()=>{const m=__msgs.shift();apWkMsg(apWk,{t:'non',n:m.n,err:'essai'});});
      o.refus=bilan(R.F)===o.ref&&noms()===o.refN&&coupes===o.coupes;
      apWkFondNon.clear();gros=false;__msgs.length=0;R=await fond(async()=>{});o.petite=R.n===0&&__msgs.length===0;
      gros=true;occCkClear();occFinalShape(null);o.rejeu=__msgs.length===0;
      // noms par tranches
      {const s=occCk[occCk.length-1].shape,mk=()=>{const c=occShapeCopy(s),snap=nomsInstantane(s);NOMS_TABLES.delete(c);return [c,snap];};
       const [a,sa]=mk(),[b,sb]=mk();nomsCompleter(a,null,sa);let pas=0;for(const g=nomsCompleterGen(b,null,sb);!g.next().done;)pas++;
       o.pas=pas;o.tranches=!!nomsDe(a)&&JSON.stringify(nomsDe(a))===JSON.stringify(nomsDe(b));}
      // arêtes des projections
      {const sk=(doc.sketches||[]).find(s=>{try{return skConsumerIdx(s)>0;}catch(e){return false;}});
       if(sk){(sk.entities[0]||{}).proj=(sk.entities[0]||{}).proj||{};const m=skConsumerIdx(sk);
        _projEdgePersist.clear();_projEdgeCache=null;const A=JSON.stringify(projEdgesFor(sk));
        _projEdgePersist.clear();_projEdgeCache=null;
        const sf=occStepForce;occStepForce=true;let FR;try{FR=occFinalShape(m);}finally{occStepForce=sf;}
        for(const g=fondProjPrep(FR,m,doc);!g.next().done;);
        o.projRange=_projEdgePersist.size===1;o.proj=JSON.stringify([..._projEdgePersist.values()][0])===A;
       }else o.projRange=o.proj=true;}
      delete o.ref;delete o.refN;return JSON.stringify(o);})()`,ctx));
    console.log('     '+JSON.stringify(r));
    ok(r.n>0&&!r.errs.length,nom+' : '+r.n+' découpe(s) calculée(s) à part');
    ok(r.solide&&r.noms,nom+' : même pièce, mêmes noms');
    ok(r.page1<r.coupes,nom+' : découpes pas refaites sur la page');
    ok(r.refus,nom+' : refus du worker → page, identique');
    ok(r.petite&&r.rejeu,nom+' : petite pièce ou rejeu de la page : sans worker');
    ok(r.tranches,nom+' : noms par tranches identiques');
    ok(r.projRange&&r.proj,nom+' : arêtes des projections lues d’avance, identiques');
  }
  console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
