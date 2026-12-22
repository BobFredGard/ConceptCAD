// V1.7.31 : congé qui finit sur un petit congé existant (Fred, 09/12, Carter Droit, R4,25 sur « Arête 488 » :
// « je n'ai toujours pas de jonction auto » ; « Ça servira partout »). Le noyau d'origine refusait dès que le
// rayon dépassait celui du rebord au bout (R2,5) ; le noyau retouché (occt-build/conges-jonction.cjs) ferme le
// bout par une plaque raccordée au rebord, au second essai seulement (CCFillet.SetJonction).
// Pièce : coin de 16 mm (18 faces, fixtures/conge-jonction-coin.brep) — paroi et fond d'une rainure courbe,
// le fond remonte en douceur vers un rebord arrondi R2,5 ; l'arête paroi/fond finit sur ce rebord.
// V1.7.32 : le coin symétrique de la rainure jumelle (Fred : « celui de droite presque parfaitement mais pas celui
// de gauche » ; « Il faut que la réparation soit universelle ! ») : fixtures/conge-jonction-jumeau.brep (28 faces).
// La courbe de raccord y partait hors de la face (tangence prise dans le sens de l'arête d'origine) et coupait la
// face plane au sommet : plaque plissée, solide invalide.
const vm=require('vm'),fs=require('fs'),path=require('path');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  sandbox.__breps=['conge-jonction-coin.brep','conge-jonction-jumeau.brep'].map(n=>new Uint8Array(fs.readFileSync(path.join(__dirname,'fixtures',n))));
  vm.runInContext('occt=__realOcct;occtReady=true;alert=function(){};',ctx);
  // V1.35.1 : le VRAI code du worker des congés, dans un second contexte (comme test_fond_a_part)
  let script='';
  fs.readFileSync(process.env.APP_FILE||path.join(__dirname,'..','ConceptCAD.html'),'utf8').replace(/<script[^>]*>([\s\S]*?)<\/script>/g,(m,s)=>{if(s.length>1e5&&s.includes('21-apercu-conge-calcul.js'))script=s;});
  sandbox.__T=script;
  const src=vm.runInContext('apWkSource(__T)',ctx),out=[];
  const sb={console,performance,URL,Date,setTimeout,clearTimeout,Math,JSON,WebAssembly,__real:real,postMessage:m=>out.push(m)};sb.self=sb;
  const cw=vm.createContext(sb);
  vm.runInContext(src+';occt=__real;occtReady=true;self.__wkArme=true;',cw);
  sandbox.__travail=async()=>{const m=sandbox.__msgs.shift();await cw.onmessage({data:Object.assign(JSON.parse(JSON.stringify(Object.assign({},m,{brep:null}))),{brep:m.brep})});return out[out.length-1];};
  const R=await vm.runInContext(`(async()=>{
    const P=[],KO=[];const att=(ok,m)=>{P.push((ok?'  ✓ ':'  ✗ ')+m);if(!ok)KO.push(m);};
    const J=occt.CCFillet;
    att(!!(J&&J.SetJonction&&J.Candidats),'noyau avec la jonction des congés (CCFillet)');
    if(!J)return P.join('\\n')+'\\n*** ÉCHECS : 1 ***';
    const CAS=[{nom:'coin',M:[36.1846,31.5,18.7413]},{nom:'coin symétrique',M:[34.4135,31.5,-21.8236]}];
    CAS.forEach((cas,ic)=>{
    P.push(' — '+cas.nom);
    const s=occBrepRead(__breps[ic]);
    att(occCoqueValide(s),'coin d’essai valide');
    const v0=occCoqueVolume(s);
    const E=occListEdges(s),M=cas.M;
    const d=e=>Math.hypot(e.mid[0]-M[0],e.mid[1]-M[1],e.mid[2]-M[2]);
    const e=E.slice().sort((a,b)=>d(a)-d(b))[0];
    att(e&&d(e)<0.01,'arête paroi/fond trouvée');
    // 1) noyau d'origine (jonction éteinte) : refus, avec un bout « prolongé sur une arête » signalé
    {
      const h=occEdgeAt(s,e.src),mf=new occt.BRepFilletAPI_MakeFillet(s,0);
      J.SetJonction(false);J.RazCandidats();mf.Add_2(4.25,h);
      let ok=false;try{mf.Build();ok=mf.IsDone();}catch(x){ok=false;}
      att(!ok,'R4,25 refusé par le calcul d’origine (sinon la pièce d’essai ne teste plus rien)');
      att(J.Candidats()>0,'bout prolongé sur une arête signalé ('+J.Candidats()+')');
      try{mf.delete();}catch(x){}try{h.delete();}catch(x){}
    }
    // 2) par l'appli : second essai avec la jonction
    for(const [r,vMin,vMax] of [[2.4,13,17],[3,19,24],[4.25,30,37]]){
      const w=[];let sh=null;
      try{sh=occFilletRun(s,[{src:e.src,r,mid:e.mid.slice()}],w,false,{});}catch(x){sh=null;}
      const dv=sh?occCoqueVolume(sh)-v0:null;
      att(!!sh,'R'+r+' : congé fait');
      att(sh&&occCoqueValide(sh),'R'+r+' : solide valide');
      att(dv!=null&&dv>vMin&&dv<vMax,'R'+r+' : matière ajoutée '+(dv==null?'?':dv.toFixed(2))+' mm³ (entre '+vMin+' et '+vMax+')');
      att(!J.Jonction(),'R'+r+' : jonction éteinte après le calcul');
      try{sh&&sh.delete();}catch(x){}
    }
    try{s.delete();}catch(x){}
    });
    // V1.35.1 : le congé VALIDÉ ne dépend pas du chemin de calcul. Aperçu d'une grosse pièce (plus de 300 faces,
    // plus de 2 arêtes) : le calcul rapide garde la plaque de jonction sans essayer « tout droit + bouts nets »
    // (V1.7.35). Ce résultat était repris tel quel à « OK » et par les rejeux de fond : 343 faces avec la plaque,
    // 340 pour le même document rejoué directement. Pièce : le coin, un bloc derrière lui (il arrête le congé posé
    // tout droit) et 64 bossages (339 faces) ; congé R4,25 sur l'arête paroi/fond et deux arêtes du bloc.
    P.push(' — même congé, validé après l’aperçu ou rejoué directement (grosse pièce)');
    {
      const boite=(lo,hi)=>{const a=new occt.gp_Pnt_3(lo[0],lo[1],lo[2]),b=new occt.gp_Pnt_3(hi[0],hi[1],hi[2]),m=new occt.BRepPrimAPI_MakeBox_3(a,b),s=m.Shape();[a,b,m].forEach(x=>x.delete());return s;};
      const coin=occBrepRead(__breps[0]),bloc=boite([20,40,5],[50,52,35]);
      const bosses=[];for(let i=0;i<8;i++)for(let k=0;k<8;k++)bosses.push(boite([22+3.5*i,51.5,7+3.5*k],[24+3.5*i,53,9+3.5*k]));
      const lot=occCompoundOf(bosses);
      const piece=occUnify(occFuse(occUnify(occFuse(coin,bloc)),lot));
      const nF=+occNbSous(piece).split('/')[0];
      att(occCoqueValide(piece)&&nF>OCC_LOCAL_FACES,'pièce d’essai valide, '+nF+' faces (plus de '+OCC_LOCAL_FACES+')');
      const E=occListEdges(piece);
      const pres=M=>{const d=e=>Math.hypot(e.mid[0]-M[0],e.mid[1]-M[1],e.mid[2]-M[2]),e=E.slice().sort((a,b)=>d(a)-d(b))[0];return e&&d(e)<0.01?e:null;};
      const choix=[pres(CAS[0].M),pres([50,46,35]),pres([50,46,5])];
      att(choix.every(e=>!!e),'arête paroi/fond et deux arêtes du bloc trouvées');
      importGeom.set('im1',{brep:piece});
      const neuf=()=>({id:'xf1',type:'xfillet',name:'Congé',visible:true,tangent:true,droit:true,body:'b1',
        edges:choix.map(e=>({pos:e.mid.slice(),pos0:e.mid.slice(),r:4.25,len:+e.len.toFixed(3),anchor:null,name:null,seed:1}))});
      const import1=()=>({id:'im1',type:'import',name:'coin',visible:true,body:'b1',src:{fmt:'step'}});
      doc.sketches=[];doc.bodies=[{id:'b1',name:'Corps 1'}];
      const sf=occStepForce;occStepForce=true; // STEP seul : rejoué aussi, comme pendant la commande Congé
      try{
        const go=()=>{const F=occFinalShape(null),p=F.perBody.find(q=>q.bodyId==='b1');
          const r={e:occNbSous(p.shape)+' faces/arêtes, '+occCoqueVolume(p.shape).toFixed(3)+' mm³',noms:JSON.stringify(nomsDe(p.shape))+JSON.stringify(F.msgs||[]),ok:occCoqueValide(p.shape),sig:p.sig};
          occCleanup(F,null);return r;};
        const sans=()=>{occCkClear();occApercuOublie();doc.features=[import1()];return go().sig;};
        sans();doc.features.push(neuf());const direct=go();
        att(direct.ok,'rejeu direct : solide valide ('+direct.e+')');
        const nomsAr=()=>JSON.stringify(doc.features[1].edges.map(e=>e.nom||null)),arDirect=nomsAr();
        // 1) aperçu (calcul rapide) puis « OK »
        let sig=sans(),A=occApercuCalcule(sig,neuf());
        att(!!(A&&A.shape),'aperçu calculé'+(A&&A.shape?' ('+occNbSous(A.shape)+')':''));
        if(A&&A.shape)A.shape.delete();
        att(!!(occApercuMemo&&occApercuMemo.rapide),'aperçu resté sur le calcul rapide (plaque gardée, bouts nets non essayés) et marqué comme tel');
        doc.features.push(neuf());const apres=go();
        att(apres.e===direct.e,'validé après l’aperçu : même solide qu’au rejeu direct ('+apres.e+' / '+direct.e+')');
        att(apres.noms===direct.noms,'… mêmes noms de faces et mêmes messages');
        // 2) rejeu de fond : le même calcul fait à part (worker) pour être repris par le rejeu → calcul complet
        sig=sans();A=occApercuCalcule(sig,neuf(),true);
        if(A&&A.shape)A.shape.delete();
        att(!!occApercuMemo&&!occApercuMemo.rapide,'calcul à part pour un rejeu de fond : complet, donc repris');
        doc.features.push(neuf());const fond=go();
        att(occApercuMemo===null,'… son résultat est repris par le rejeu');
        att(fond.e===direct.e,'rejeu de fond : même solide qu’au rejeu direct ('+fond.e+' / '+direct.e+')');
        att(fond.noms===direct.noms,'… mêmes noms de faces et mêmes messages');
        // 3) les deux mêmes parcours, le congé calculé par le VRAI code du worker (aperçu, puis rejeu de fond qui
        // attend sa réponse) : la page ne recalcule rien, et le solide est celui du rejeu direct
        let applis=0;const ap0=occApplyXFillets,wk0=[apWkPossible,apWkStart];
        occApplyXFillets=function(...a){applis++;return ap0(...a);};
        globalThis.__msgs=[];apWkPossible=()=>true;apWkSur.clear();
        apWkStart=()=>{if(!apWk)apWk={pret:true,job:null,base:null,w:{postMessage:m=>{__msgs.push(m);},terminate(){}}};return apWk;};
        const fondWk=async()=>{applis=0;let n=0,tours=0,rapide=null;const g=occFinalShapeGen(null,true);
          for(;;){apWkFondOk=true;let r;try{r=g.next();}finally{apWkFondOk=false;}
            if(r.done){const F=r.value,p=F.perBody.find(q=>q.bodyId==='b1');
              const o={e:occNbSous(p.shape)+' faces/arêtes, '+occCoqueVolume(p.shape).toFixed(3)+' mm³',noms:JSON.stringify(nomsDe(p.shape))+JSON.stringify(F.msgs||[]),n,applis,rapide};
              occCleanup(F,null);return o;}
            if(r.value&&r.value.attente&&__msgs.length){n++;const m=await __travail();rapide=!!m.rapide;apWkMsg(apWk,m);}
            if(++tours>2000)throw new Error('rejeu de fond sans fin');}};
        try{
          sans();apWk=null;apWkFond=null;__msgs.length=0;doc.features.push(neuf());
          let W=await fondWk();
          att(W.n===1&&W.applis===0&&W.rapide===false,'rejeu de fond, congé calculé par le worker : calcul complet, rien de refait sur la page ('+W.n+' demande, '+W.applis+' calcul sur la page)');
          att(W.e===direct.e&&W.noms===direct.noms,'… même solide, mêmes noms de faces et mêmes messages qu’au rejeu direct ('+W.e+')');
          att(nomsAr()===arDirect,'… et mêmes noms d’arêtes retenus sur la fonction');
          sig=sans();apWk=null;apWkFond=null;__msgs.length=0;
          const fa=neuf(),fsA=occApercuSig(fa),cle=sig+'§'+fsA;
          apWkStart();apWkAttente={cle,sig,fs:fsA,f:JSON.parse(JSON.stringify(fa)),lin:0.1,ang:0.3,doc:null};apWkEnvoi();
          const mA=await __travail();apWkMsg(apWk,mA);
          att(mA.t==='fin'&&mA.rapide===true&&!!occApercuMemo&&occApercuMemo.cle===cle&&occApercuMemo.rapide===true,'aperçu calculé par le worker : rapide, et dit comme tel à la page');
          doc.features.push(neuf());W=await fondWk();
          att(W.n===1&&W.applis===0&&W.rapide===false,'… puis « OK » : le rejeu de fond redemande le calcul complet au worker ('+W.n+' demande, '+W.applis+' calcul sur la page)');
          att(W.e===direct.e&&W.noms===direct.noms,'… même solide, mêmes noms de faces et mêmes messages qu’au rejeu direct ('+W.e+')');
        }finally{occApplyXFillets=ap0;apWkPossible=wk0[0];apWkStart=wk0[1];apWk=null;apWkFond=null;apWkAttente=null;apWkSur.clear();apWkFondNon.clear();}
      }finally{occStepForce=sf;occApercuOublie();occCkClear();importGeom.delete('im1');doc.features=[];doc.bodies=[];
        [piece,lot,bloc,coin].concat(bosses).forEach(x=>{try{x.delete();}catch(e){}});}
    }
    return P.join('\\n')+(KO.length?'\\n*** ÉCHECS : '+KO.length+' ***':'\\n*** TOUT PASSE ***');
  })()`,ctx);
  console.log(R);
  if(/ÉCHECS/.test(R))process.exit(1);
})().catch(e=>{console.error(e);process.exit(1);});
