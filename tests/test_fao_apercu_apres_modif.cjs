// V1.38.7 (Fred, 22/12/2026 : « l'onglet Finition […] quand on clique sur Parois ou Fond, les infos mettent du temps à
// apparaître ») : après un réglage modifié, les tracés ne sont redessinés que s'ils ont changé, et APRÈS le panneau
// (src/88-fao-80-interface.js, faoPrevApresModif). Sans écran (ici), le dessin reste immédiat.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
const out=vm.runInContext(`(function(){
  const KO=[];let n=0;const att=function(c,m){n++;if(!c)KO.push(m);};
  let dessins=0;const vrai=faoRefreshPreview,sigNow=faoPrevSigNow;
  faoRefreshPreview=function(){dessins++;};
  const S=['a',1];faoPrevSigNow=function(){return S.slice();};
  try{
    faoPrevGroup={};faoPrevSig=S.slice();
    faoPrevApresModif();att(dessins===0,'dessin encore juste : redessiné quand même');
    faoPrevSig=['a',2];
    faoPrevApresModif();att(dessins===1,'parcours changés, sans écran : pas redessiné tout de suite ('+dessins+')');
    faoPrevSig=S.slice();faoPrevGroup=null;
    faoPrevApresModif();att(dessins===2,'aucun dessin en place : pas redessiné');
    // avec un écran : le panneau d'abord, les tracés à l'image suivante ; une seconde modification remplace la première
    const file=[];const rafAv=typeof requestAnimationFrame==='undefined'?undefined:requestAnimationFrame,stAv=setTimeout,docAv=document;
    requestAnimationFrame=function(f){file.push(f);};setTimeout=function(f){f();};
    const vis=Object.getOwnPropertyDescriptor(document,'visibilityState');
    Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});
    try{
      faoPrevApresModif();faoPrevApresModif();
      att(dessins===2&&file.length===2,'avec un écran : redessiné avant le panneau ('+dessins+', '+file.length+')');
      file.forEach(function(f){f();});
      att(dessins===3,'avec un écran : un seul dessin pour deux modifications de suite ('+dessins+')');
    }finally{
      requestAnimationFrame=rafAv;setTimeout=stAv;
      if(vis)Object.defineProperty(document,'visibilityState',vis);else delete document.visibilityState;
    }
    att(/faoPrevApresModif\\(\\)/.test(String(faoChanged))&&!/faoRefreshPreview\\(\\)/.test(String(faoChanged)),'faoChanged ne passe plus par le dessin différé');
  }finally{faoRefreshPreview=vrai;faoPrevSigNow=sigNow;}
  return (n-KO.length)+'/'+n+(KO.length?'\\n  KO '+KO.join('\\n  KO '):'');
})()`,ctx);
console.log(out);const ok=!/KO/.test(out);console.log(ok?'OK':'ÉCHEC');process.exit(ok?0:1);
