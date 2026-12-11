// V1.7.48 (Fred, Carter Droit : « le carter reste long et lague ») : après l'ouverture d'une pièce gardée, le rejeu de
// fond refaisait les congés sur la page (10 et 16 s d'écran figé). Contrôles :
//  1. rejeu de fond dont les congés sont calculés par le VRAI code du worker : même solide, mêmes noms, mêmes messages
//     que le rejeu de la page, et les congés ne sont pas recalculés sur la page ;
//  2. refus du worker : calcul sur la page, même résultat ; rejeu de la page (pas de fond) : le worker n'est pas appelé ;
//  3. contrôle de la pièce relue (volume face par face), centres de faces mesurés d'avance : mêmes valeurs ;
//  4. la préparation d'une pièce suit celle de la pièce d'avant au lieu d'être oubliée.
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
    sandbox.__travail=async()=>{const m=sandbox.__msgs.shift();await cw.onmessage({data:Object.assign(JSON.parse(JSON.stringify(Object.assign({},m,{brep:null}))),{brep:m.brep})});return out[out.length-1];};
    const r=JSON.parse(await vm.runInContext(`(async()=>{
      resolveAllSketchHosts();const o={};
      const bilan=F=>JSON.stringify(F.perBody.map(p=>[p.bodyId,occNbSous(p.shape),occCoqueVolume(p.shape).toFixed(6),nomsDe(p.shape)])); // noms dits par le point de contrôle
      const noms=()=>JSON.stringify(occCk.map(c=>nomsDe(c.shape)&&nomsDe(c.shape).f));
      occCkClear();let F=occFinalShape(null);o.ref=bilan(F);o.refN=noms();const F0=F;
      o.conges=doc.features.filter(f=>f.type==='xfillet'&&f.visible!==false).length;
      // centres mesurés d'avance
      {const s=F.perBody[0].shape,c=occShapeCopy(s);for(const g=nomsCentresAvance(c);!g.next().done;);
        const cc=occShapeCopy(c),m=nomsCarteFaces(cc),A=NOMS_AVANCE.get(c);let same=A.length===m.Size();
        for(let i=0;same&&i<A.length;i++){const x=nomsFaceCle(m,i+1);same=JSON.stringify(nomsCentre(x))===JSON.stringify(A[i]);x.delete();}o.centres=same;}
      // contrôle de la pièce relue
      bodies=F.perBody.map(p=>({kind:'body',bodyId:p.bodyId,shape:p.shape}));
      o.verif=pcVerifie(F)===true;
      let applis=0;const ap0=occApplyXFillets;occApplyXFillets=function(...a){applis++;return ap0(...a);};
      globalThis.__msgs=[];const env=[];
      apWkPossible=()=>true;apWkSur.clear();
      apWkStart=()=>{if(!apWk)apWk={pret:true,job:null,base:null,w:{postMessage:m=>{__msgs.push(m);},terminate(){}}};return apWk;};
      const fond=async(traite)=>{occCkClear();apWk=null;apWkFond=null;applis=0;let n=0,att=0;
        const g=occFinalShapeGen(null,true);
        for(;;){apWkFondOk=true;let r;try{r=g.next();}finally{apWkFondOk=false;}
          if(r.done)return {F:r.value,n,att};
          if(r.value&&r.value.attente){att++;if(__msgs.length){n++;await traite();}}
          if(att>500)throw new Error('sans fin');}};
      let R=await fond(async()=>{const m=await __travail();apWkMsg(apWk,m);});
      o.fond=bilan(R.F)===o.ref&&noms()===o.refN;o.n=R.n;o.applis=applis;
      R=await fond(async()=>{const m=__msgs.shift();apWkMsg(apWk,{t:'non',n:m.n,err:'essai'});});
      o.refus=bilan(R.F)===o.ref&&noms()===o.refN&&applis===o.conges;
      apWkFondNon.clear();occCkClear();__msgs.length=0;occFinalShape(null);o.page=__msgs.length===0;
      occApplyXFillets=ap0;
      // deux pièces ouvertes coup sur coup
      const vus=[];let fin;pcChauffer=()=>new Promise(r=>{vus.push(vus.length);fin=r;});
      pcApresServi();pcApresServi();const av=vus.length;fin(true);await new Promise(r=>setTimeout(r,20));const ap=vus.length;fin(true);await new Promise(r=>setTimeout(r,20));
      o.suite=av===1&&ap===2&&!pcChauffe;
      delete o.refN;delete o.ref;return JSON.stringify(o);})()`,ctx));
    ok(r.fond,nom+' : rejeu de fond identique, '+r.n+' congés calculés à part');
    ok(r.n===r.conges&&r.applis===0,nom+' : aucun congé recalculé sur la page');
    ok(r.refus,nom+' : refus du worker → calcul sur la page, identique');
    ok(r.page,nom+' : rejeu de la page sans worker');
    ok(r.verif,nom+' : contrôle de la pièce relue');
    ok(r.centres,nom+' : centres mesurés d’avance identiques');
    ok(r.suite,nom+' : préparation enchaînée');
  }
  console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
