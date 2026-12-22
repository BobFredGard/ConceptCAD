// V0.99.79 : budget mémoire des workers FAO (src/88-fao-58-multicoeur.js, faoWkRemplir0).
// STEP.conceptcad de Fred : « Tout régénérer » relançait la page — 2 ébauches 3D × 8 couches =
// 16 workers dans le même tas JavaScript (≈ 4 Go sous Chrome / Edge / l'appli). La répartition
// compte un poids par calcul lancé et n'en lance pas plus que le budget ; le premier part
// toujours ; toutes les tâches finissent ; l'avancement annonce les cœurs vraiment utilisés.
// Workers SIMULÉS : ils répondent « ko » (ou « memo » pour une couche) après quelques ms —
// le test ne regarde que la répartition, pas les parcours.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx,sandbox}=loadApp();
  sandbox.navigator.hardwareConcurrency=25; // 24 cœurs de travail → 16 workers au plus
  const R=`
    const P=[];const p=s=>P.push(String(s));
    const ATT=[];const att=(ok,msg)=>{if(!ok)ATT.push(msg);};
    const BUD=faoWkBudget;
    const warn=console.warn; console.warn=function(){};
    faoWkUrl=function(){ return 'blob:essai'; };
    faoWkAccepte=function(){ return true; };
    faoWkPrecOps=function(){ return []; };
    const CORPS=[{id:'b1',bas:{v:new Float64Array(3*1024*1024/8),t:new Int32Array(0)}}]; // 3 Mo
    faoWkCorps=function(){ return CORPS; };
    faoWkDocData=function(){ return {}; };
    faoWkBoites=function(){ return null; };
    faoActiveMesh=function(){};
    faoOpMovesKey=function(o){ return 'k:'+o.id; };
    faoOpMovesHit=function(){ return null; };
    const job={id:'s1',ops:[]};
    const ebauche=function(id){ return {id:id,type:'rough3d',ap:1,ztop:20,zbot:0}; };
    const finition=function(id){ return {id:id,type:'geofinish'}; };
    job.ops=[ebauche('r1'),ebauche('r2'),finition('f1'),finition('f2'),finition('f3')];
    const nC=faoWkNivNb(job.ops[0],job);
    att(nC===8,'ébauche 3D découpée en 8 couches sur 24 cœurs : '+nC);
    // V1.35.15 : fraise torique ou boule → un seul calcul (les couches y font perdre du temps) ; fraise plate → couches
    const jobT={id:'s2',tools:[{id:'TP',kind:'flat',d:10,cornerR:0},{id:'TT',kind:'bull',d:20,cornerR:2},{id:'TB',kind:'ball',d:6},{id:'T0',kind:'bull',d:20,cornerR:0}]};
    const nv=function(t){ return faoWkNivNb({id:'x',type:'rough3d',ap:1,ztop:20,zbot:0,toolId:t},jobT); };
    att(nv('TP')===8&&nv('TT')===0&&nv('TB')===0&&nv('T0')===8,'couches par fraise : plate '+nv('TP')+', torique '+nv('TT')+', boule '+nv('TB')+', torique de rayon nul '+nv('T0'));
    FAO_WK_COUCHES_TORIQUE=true; att(nv('TT')===8,'ancien partage remis : torique '+nv('TT')); FAO_WK_COUCHES_TORIQUE=false;
    // V1.38.2 : niveaux indépendants — torique ou boule en Escargot sans brut restant ni faces protégées : couches, au poids « niveau »
    const nvE=function(t,plus){ return faoWkNivNb(Object.assign({id:'x',type:'rough3d',ap:1,ztop:20,zbot:0,toolId:t,mode:'escargot'},plus||{}),jobT); };
    att(nvE('TT')===8&&nvE('TB')===8,'escargot torique / boule : '+nvE('TT')+' / '+nvE('TB'));
    att(nvE('TT',{mode:'anneaux'})===0&&nvE('TT',{finSeul:true})===0&&nvE('TT',{protect:['f1']})===0,'anneaux, finition seule, faces protégées : un seul calcul');
    att(nvE('TT',{brut:'restant'})===0,'brut restant : un seul calcul (V1.38.7)');
    FAO_NIV_INDEP=false; att(nvE('TT')===0,'niveaux enchaînés : un seul calcul'); FAO_NIV_INDEP=true;
    att(faoWkPoids({type:'rough3d',toolId:'TT'},jobT,[],{n:8,i:0})===FAO_WK_POIDS.niveau&&faoWkPoids({type:'rough3d',toolId:'TP'},jobT,[],{n:8,i:0})===FAO_WK_POIDS.couche,'poids par couche : niveau (torique) / couche (plate)');
    // poids : type de calcul + 4 × maillages envoyés (3 Mo ici)
    const pR=faoWkPoids(job.ops[0],job,CORPS),pC=faoWkPoids(job.ops[0],job,CORPS,{n:8,i:0}),pF=faoWkPoids(job.ops[2],job,CORPS);
    att(pR===FAO_WK_POIDS.rough3d+12&&pC===FAO_WK_POIDS.couche+12&&pF===FAO_WK_POIDS.geofinish+12,'poids ébauche '+pR+', couche '+pC+', finition '+pF);
    p('poids : ébauche 3D entière '+pR+' Mo, couche '+pC+' Mo, finition '+pF+' Mo');
    // Workers simulés : chacun compte le poids de sa tâche (lu dans le message reçu)
    let actifs=0,pic=0,lances=0,niv=0,charge=0,picCharge=0;
    Worker=function(){ this.dead=false; };
    Worker.prototype.postMessage=function(m){
      const w=this,op=job.ops.find(function(o){ return o.id===m.opId; });
      const q=faoWkPoids(op,job,CORPS,m.niv);
      actifs++; lances++; if(m.niv)niv++; if(actifs>pic)pic=actifs;
      charge+=q; if(charge>picCharge)picCharge=charge;
      setTimeout(function(){
        actifs--; charge-=q; if(w.dead)return;
        w.onmessage({data:m.niv?{t:'memo',entries:[]}:{t:'ko',err:'simulé'}});
      },5+Math.floor(Math.random()*10));
    };
    Worker.prototype.terminate=function(){ this.dead=true; };
    const essai=async function(budget){
      faoWkBudget=function(){ return budget; };
      actifs=0;pic=0;lances=0;niv=0;charge=0;picCharge=0;
      const annonces=[];
      const n=await faoWkRemplir0(job,job.ops,function(){ return false; },null,function(f,t,c){ annonces.push(c); });
      return {pic:pic,lances:lances,niv:niv,rangees:n,picCharge:picCharge,annonce:annonces[annonces.length-1],total:annonces.length};
    };
    // 1. Budget large : 16 workers à la fois comme avant (2 × 8 couches)
    let r=await essai(1e9);
    p('budget large : '+r.pic+' workers à la fois, '+r.lances+' lancés ('+r.niv+' couches)');
    att(r.pic===16,'budget large : 16 workers à la fois ('+r.pic+')');
    att(r.lances===2*8+2+3&&r.niv===16,'toutes les tâches lancées : 16 couches, 2 calculs finaux, 3 finitions ('+r.lances+')');
    // 2. Budget pour 3 couches : la somme des poids en cours ne le dépasse jamais, tout est lancé
    const B3=3*pC+1;
    r=await essai(B3);
    p('budget '+B3+' Mo : '+r.pic+' workers à la fois (pointe '+r.picCharge+' Mo), '+r.lances+' lancés, cœurs annoncés : '+r.annonce);
    att(r.picCharge<=B3,'budget '+B3+' Mo jamais dépassé ('+r.picCharge+' Mo)');
    att(r.pic>=3&&r.pic<=4,'budget pour 3 couches : 3 ou 4 workers à la fois ('+r.pic+')');
    att(r.lances===21&&r.niv===16,'budget pour 3 couches : toutes les tâches lancées ('+r.lances+')');
    att(r.annonce===r.pic,'avancement : cœurs vraiment utilisés annoncés ('+r.annonce+' pour '+r.pic+'), pas 16');
    // 3. Budget plus petit qu'un seul calcul : un à la fois, rien n'est bloqué
    r=await essai(10);
    p('budget minuscule : '+r.pic+' worker à la fois, '+r.lances+' lancés');
    att(r.pic===1&&r.lances===21,'budget minuscule : un à la fois, tout lancé ('+r.pic+', '+r.lances+')');
    // 4. V1.8.40 (« beaucoup plus long ») : PLAN au travail au lancement, fini peu après — la place
    // est recomptée pendant la répartition : on repart à plusieurs dès qu'il a fini
    faoWkBudget=BUD;
    const H4=hlrWks,OC4=typeof occt!=='undefined'?occt:undefined,PF4=performance;
    const noyau=function(j){ return {w:{terminate:function(){}},job:j,ready:true}; };
    performance={now:function(){ return Date.now(); },memory:{jsHeapSizeLimit:4395630592,usedJSHeapSize:400*1048576}};
    occt={HEAP8:{length:550*1048576}};
    hlrWks=[];for(let i=0;i<16;i++)hlrWks.push(noyau({key:'v'+i}));
    setTimeout(function(){ hlrWks.forEach(function(m){ m.job=null; }); },30);
    const horloge=setInterval(function(){ faoWkRendus=[]; },20); // les 1,5 s de mémoire pas encore rendue, en accéléré
    actifs=0;pic=0;lances=0;niv=0;charge=0;picCharge=0;
    await faoWkRemplir0(job,job.ops,function(){ return false; },null,null);
    p('PLAN au travail au départ, fini après 30 ms : '+pic+' workers à la fois');
    att(pic>=3&&lances===niv+5,'PLAN fini en route : calculs de nouveau en parallèle ('+pic+' à la fois, '+lances+' lancés)');
    clearInterval(horloge);faoWkRendus=[];
    // 5. mémoire large : les noyaux du PLAN au repos restent prêts (pas de redémarrage pour rien)
    hlrWks=[];for(let i=0;i<4;i++)hlrWks.push(noyau(null));
    await faoWkRemplir0(job,[job.ops[2]],function(){ return false; },null,null);
    p('4 noyaux du PLAN au repos, mémoire large : '+hlrWks.length+' gardés');
    att(hlrWks.length===4,'mémoire large : noyaux du PLAN gardés prêts ('+hlrWks.length+')');
    // 6. V1.8.40 (arrêts de l'onglet) : 16 workers du PLAN au repos — arrêtés pour faire la place, et
    // leur mémoire compte encore tant qu'elle n'est pas rendue : pas de rafale de calculs tout de suite
    hlrWks=[];for(let i=0;i<16;i++)hlrWks.push(noyau(null));
    const av=faoWkBudget(400,true).tas;
    faoWkPlace(400,5000);
    const ap=faoWkBudget(400,true).tas;faoWkRendus=[];const fin=faoWkBudget(400,true).tas;
    p('16 workers du PLAN au repos : place '+Math.round(av)+' Mo, '+Math.round(ap)+' juste après leur arrêt, '+Math.round(fin)+' ensuite');
    att(hlrWks.length===0&&ap===av&&fin===av+16*FAO_WK_TAS_NOYAU,'place du PLAN comptée jusqu’à ce qu’elle soit rendue');
    hlrWks=H4;occt=OC4;performance=PF4;
    faoWkBudget=BUD; console.warn=warn;
    return P.join('\\n')+'\\n'+ATT.length+' échec(s)'+(ATT.length?'\\n  - '+ATT.join('\\n  - '):'');
  `;
  const out=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log(out);
  // Budget calculé : 75 % du tas commun (4 Go au plus) moins 1,5 × ce que la page occupe déjà
  const b=vm.runInContext(`(function(){
    performance={memory:{jsHeapSizeLimit:4395630592,usedJSHeapSize:500*1048576}};
    const a=Math.round(faoWkBudget());
    performance={memory:{jsHeapSizeLimit:4395630592,usedJSHeapSize:2500*1048576}};
    const c=Math.round(faoWkBudget());
    performance={};
    const d=Math.round(faoWkBudget());
    return [a,c,d];
  })()`,ctx);
  console.log('budget : page à 500 Mo → '+b[0]+' Mo ; page à 2,5 Go → '+b[1]+' Mo ; sans mesure (Firefox) → '+b[2]+' Mo');
  // V1.8.38 : limite de l'onglet entier (SIRAP-14-002 plantait à 8,2 Go) — noyau de la page et
  // noyaux des workers en vie retirés ; noyaux du PLAN au repos rendus au lancement des calculs
  const o=vm.runInContext(`(function(){
    performance={memory:{jsHeapSizeLimit:4395630592,usedJSHeapSize:500*1048576}};
    const occ0=typeof occt!=='undefined'?occt:undefined;
    occt={HEAP8:{length:460*1048576}};
    const H=hlrWks;
    const faux=function(job){ return {w:{terminate:function(){ this.mort=true; }},job:job,ready:true}; };
    hlrWks=[];for(let i=0;i<16;i++)hlrWks.push(faux(i<2?{key:'v'+i}:null));
    const a=Math.round(faoWkBudget());
    const n=hlrWkLiberer();
    const reste=hlrWks.length,occupes=hlrWks.every(function(me){ return !!me.job; });
    const c=Math.round(faoWkBudget());
    hlrWks=H; occt=occ0; performance={};
    return [a,n,reste,occupes,c];
  })()`,ctx);
  console.log('onglet : noyau de la page 460 Mo + 16 noyaux du PLAN → '+o[0]+' Mo ; '+o[1]+' noyaux au repos rendus, '+o[2]+' au travail gardés → '+o[4]+' Mo');
  let ko=/^[1-9]\d* échec/m.test(out)?1:0;
  if(o[0]!==Math.max(0,Math.round(Math.min(4096*0.75-750-16*150,7000-460-750-16*350)))){ko++;console.log('  KO 16 noyaux du PLAN : '+o[0]);}
  if(o[1]!==14||o[2]!==2||!o[3]){ko++;console.log('  KO noyaux du PLAN au repos : '+o.join(','));}
  if(o[4]!==Math.round(Math.min(4096*0.75-750-2*150,7000-460-750-2*350))){ko++;console.log('  KO budget onglet, 2 noyaux : '+o[4]);}
  if(b[0]!==4096*0.75-750){ko++;console.log('  KO budget page à 500 Mo : '+b[0]);}
  if(b[1]!==0){ko++;console.log('  KO budget page à 2,5 Go (plancher) : '+b[1]);}
  if(b[2]!==4096*0.75-600){ko++;console.log('  KO budget sans mesure : '+b[2]);}
  console.log(ko?'ÉCHEC':'OK');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
