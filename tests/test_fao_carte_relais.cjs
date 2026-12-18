// V1.8.39 : la page est seule à parler à la carte graphique (src/88-fao-59-carte-graphique.js).
// Carte SIMULÉE : on vérifie le relais (une demande à la fois, maillage envoyé une seule fois et
// rendu à l'identique, candidats recalculés par le worker) et les replis en JavaScript
// (carte muette, carte perdue), qui ne doivent jamais bloquer un calcul.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx,sandbox}=loadApp();
  try{ sandbox.navigator.gpu={}; }catch(e){}
  const out=await vm.runInContext(`(async()=>{
    const KO=[];let n=0;const att=(ok,m)=>{n++;if(!ok)KO.push(m);};
    const SERVE=faoGpuServe,DEL=FAO_GPU_DELAI,warn=console.warn;console.warn=function(){};
    const pause=ms=>new Promise(r=>setTimeout(r,ms));
    att(faoGpuMaybe()===true,'carte simulée annoncée');
    const mesh={v:[[0,0,0],[10,0,0.1],[0,10,1/3],[10,10,2]],t:[[0,1,2],[1,3,2]]};
    // deux workers simulés : leurs messages passent par la page, la réponse revient par le relais
    const envois=[];
    const w={postMessage:function(m){ setTimeout(function(){ faoGpuRelaisRecu(m); },0); }};
    self.postMessage=function(m){ envois.push(m); setTimeout(function(){ faoGpuPourWorker(w,m); },0); };
    let actifs=0,pic=0,recu=[];
    faoGpuServe=async function(req){ actifs++;pic=Math.max(pic,actifs);recu.push(req);await pause(5);actifs--;return {faoGpuRes:1,value:new Float32Array([recu.length])}; };
    const R=await Promise.all([1,2,3,4].map(function(i){ return faoGpuRelais({kind:'garde',mesh:mesh,i:i}); }));
    att(pic===1,'une demande à la fois : '+pic);
    att(R.map(function(r){return r.value[0];}).join()==='1,2,3,4','réponses rendues à la bonne demande');
    att(envois.filter(function(m){return !!m.req.mesh.v;}).length===1,'maillage envoyé une seule fois');
    att(JSON.stringify(recu[0].mesh)===JSON.stringify(mesh)&&recu[3].mesh===recu[0].mesh,'maillage rendu à l\\'identique et gardé');
    faoGpuMeshPage.clear();
    const r2=await faoGpuRelais({kind:'garde',mesh:mesh});
    att(r2&&r2.value[0]===5,'maillage oublié par la page : renvoyé, demande servie');
    // candidats bruts : recalcul exact par le worker = descente JavaScript
    const req={kind:'drop',mesh:mesh,tool:'ball',D:6,r:3,L:0.2,x0:1,y0:1,g:2,nx:4,ny:4};
    const S=faoGpuPrepBall(mesh),C=[];
    for(let k=0;k<16;k++){for(let i=0;i<S.nV;i++)C.push(k,0,i);for(let i=0;i<S.nF;i++)C.push(k,1<<5,i);for(let i=0;i<S.nE;i++)C.push(k,2<<5,i);}
    faoGpuServe=async function(q){ att(q.brut===true,'candidats demandés bruts'); return {faoGpuRes:1,value:{brut:1,C:Uint32Array.from(C),nc:C.length/3}}; };
    const z=(await faoGpuRelais(req)).value,D=faoScDropper(mesh,'ball',6,3,0.2);
    let pire=0;for(let k=0;k<16;k++)pire=Math.max(pire,Math.abs(z[k]-D.tip(1+(k%4)*2,1+Math.floor(k/4)*2)));
    att(pire===0,'cotes identiques à la descente JavaScript : écart '+pire);
    // carte muette : repli, et plus aucune demande ensuite
    FAO_GPU_DELAI=40;let appels=0;
    faoGpuServe=function(){ appels++; return new Promise(function(){}); };
    const t0=Date.now(),M=await Promise.all([faoGpuRelais(req),faoGpuRelais(req),faoGpuServeFile(req)]);
    att(M.every(function(x){return x===null;})&&Date.now()-t0<2000,'carte muette : JavaScript, calcul jamais bloqué');
    att(appels===1&&faoGpuMaybe()===false,'carte muette : plus sollicitée ('+appels+' appel)');
    const it=faoGpuAsk(req),s=it.next();
    att(s.done&&s.value===null,'sans carte : le générateur continue en JavaScript');
    faoGpuServe=SERVE;FAO_GPU_DELAI=DEL;console.warn=warn;
    return (n-KO.length)+'/'+n+(KO.length?'\\n  KO '+KO.join('\\n  KO '):'');
  })()`,ctx);
  console.log(out);const ok=!/KO/.test(out);console.log(ok?'OK':'ÉCHEC');process.exit(ok?0:1);
})().catch(e=>{console.error(e);process.exit(1);});
