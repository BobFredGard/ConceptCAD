// V1.3.4 : pièce ouverte seule, recalée sur son assemblage (47-assemblage-seule). Sans noyau : les arêtes
// exactes du socle (_snap.pedges) sont injectées, puis servies par un cache simulé ; les fichiers
// (assemblage, pièce) passent par des liens simulés (asmLinkHandle, asmLinkRef).
// Fred, 30/11 : « Si jamais je bouge B et que A s'en sert, à l'ouverture de A, elle se met à jour ! » ;
// « la copie d'un assemblage et ses pièces, les liens persistent sur le dossier de copie ».
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=`
    const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
    confirm=function(){return true;};alert=function(){};showAll=function(){};applyView=function(){};
    const dort=ms=>new Promise(r=>setTimeout(r,ms));
    const near=(a,b,t)=>Math.abs(a-b)<(t||1e-3);
    const at=(o,x)=>{o.fr={o:x,x:[1,0,0],y:[0,1,0],z:[0,0,1]};};
    docResetEmpty();doc.name='Banc';asmEnsure();
    const Rt=asmRoot();
    const A=asmNewComp('Socle').comp,oA=Rt.occ[0];
    const B=asmNewComp('Capot').comp,oB=Rt.occ[1];
    at(oA,[50,0,0]);at(oB,[0,0,0]);
    const lineY=y=>{const p=[];for(let i=0;i<=10;i++)p.push([2*i,y,10]);return {pts:p,mid:[10,y,10]};};
    const inject=(y,h)=>{A._snap=A._snap||{items:[],edges:null};A._snap.pedges=[lineY(y)];A._snap.hash=h;A._snap.exact=true;};
    inject(0,'h1');
    // capot actif : arête du socle projetée
    asmActivatePath([oB.id]);
    const sk={id:'skc',name:'Esquisse capot',plane:'XY',visible:true,origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:{},entities:[],constraints:[],dims:[],seq:1};
    doc.sketches.push(sk);markDirty();rebuild();inject(0,'h1');
    skView.s=4;
    const pr=projectEdgeAt(sk,60,0.1);
    const p1=addPoint(sk,pr.x1,pr.y1),p2=addPoint(sk,pr.x2,pr.y2);
    sk.entities.push(Object.assign({id:'pl',t:'line',p1,p2,construction:true,proj:true},projNames(pr)));
    sk.constraints.push({id:'f1',type:'fix',p:p1},{id:'f2',type:'fix',p:p2});
    att(pr&&pr.ext,'0 : arête du socle projetée dans le capot');
    asmActivatePath([]);
    // capot = pièce liée (son propre fichier)
    B.link={rel:'Capot.conceptcad',name:'Capot.conceptcad',sig:'s0'};
    // 1. l'assemblage enregistré : le capot retient son assemblage
    const hAsm={name:'Banc.conceptcad'};
    asmLinkRef=async h=>({rel:h.name,key:null});
    const n=await asmCtxNoter(hAsm);
    const C=B.doc.asmCtx;
    att(n===1&&C&&C.rel==='Banc.conceptcad'&&C.comp===B.id&&C.cibles[A.id]==='Socle'&&C.name,'1 : le capot retient l’assemblage, son identifiant et la pièce visée');
    att(!A.doc.asmCtx,'2 : le socle, qui ne vise rien, ne retient rien');
    att(await asmCtxNoter(hAsm)===0,'3 : second enregistrement : rien ne change (source pas réécrite pour rien)');
    const capotTxt=JSON.stringify(serialiseObj(B.doc,false));
    att(JSON.parse(capotTxt).asmCtx&&docFromSerial(JSON.parse(capotTxt)).asmCtx.comp===B.id,'4 : fichier de la pièce : l’assemblage retenu est écrit et relu');
    // le socle bouge dans l'assemblage (X50 → X60), puis l'assemblage est enregistré
    at(oA,[60,0,0]);
    const asmTxt=serialise();
    // cache simulé : l'image du socle (arêtes exactes) rangée sous la clé de son document
    const v=asmCachePack(A._snap);v.v=ASM_CACHE_V;
    const kA=asmCacheKey(A.doc);
    asmCacheIdbOK=()=>true;asmCacheRead=async keys=>{const o={};keys.forEach(k=>{if(k===kA)o[k]=v;});return o;};
    let lu=0;
    const __vraiHandle=asmLinkHandle;
    asmLinkHandle=async(L,ask,mode)=>{
      if(L.link&&L.link.rel==='Banc.conceptcad'){lu++;return {h:{name:'Banc.conceptcad',getFile:async()=>({text:async()=>asmTxt})}};}
      return {why:'introuvable'};
    };
    // 2. le capot ouvert seul
    await mffLoadText(capotTxt,'Capot.conceptcad',null);
    const ent=()=>doc.sketches.find(s=>s.id==='skc').entities.find(e=>e.id==='pl');
    const xs=()=>{const s=doc.sketches.find(x=>x.id==='skc'),e=ent();return [s.points[e.p1].x,s.points[e.p2].x].sort((a,b)=>a-b);};
    att(!asm&&doc.name==='Capot','5 : le capot est ouvert seul');
    for(let i=0;i<80&&!(asmSolo&&asmSolo.etat);i++)await dort(50);
    att(asmSolo&&asmSolo.etat==='maj'&&lu>=1,'6 : l’assemblage est lu et le capot mis à jour ('+(asmSolo&&asmSolo.msg)+')');
    att(/Socle a bougé/.test(asmSolo&&asmSolo.msg||'')&&/Banc/.test(asmSolo.msg),'7 : le message nomme la pièce qui a bougé et l’assemblage');
    let q=xs();
    att(near(q[0],60)&&near(q[1],80),'8 : l’arête projetée suit le socle déplacé (X60 → X80) : '+q.map(x=>x.toFixed(2)).join(' → '));
    att(!asm&&!asmSoloBusy&&doc.name==='Capot'&&!doc.asm,'9 : retour à la pièce seule, sans assemblage');
    await dort(300);
    att(mffModified(),'10 : la pièce mise à jour est à enregistrer (●), même après le « enregistré » d’ouverture');
    att(JSON.parse(serialise()).asm===undefined,'11 : le fichier de la pièce reste une pièce seule');
    const ids=asmSoloIds();
    att(ids&&ids.has('skc')&&asmSoloTag('skc',ids).indexOf('🔗')>=0,'12 : 🔗 sur l’esquisse liée dans l’arbre');
    const L=[];asmSoloTreeLine(L);
    att(L.length===1&&/Mise à jour depuis « Banc »/.test(L[0].kids[0].html),'13 : ligne d’état en tête de l’arbre');
    // 3. rouverte sans changement : à jour, rien ne bouge
    const capot2=JSON.stringify(serialiseObj(doc,false));
    await mffLoadText(capot2,'Capot.conceptcad',null);
    for(let i=0;i<80&&!(asmSolo&&asmSolo.etat);i++)await dort(50);
    q=xs();
    att(asmSolo&&asmSolo.etat==='ok'&&near(q[0],60)&&near(q[1],80),'14 : rouverte : à jour avec l’assemblage, rien ne bouge');
    // 3b. image du socle absente (ni cache ni fichier) : le socle est rejoué le temps de la mise à jour,
    // puis retour à la pièce seule
    asmCacheRead=async()=>({});
    await mffLoadText(capot2,'Capot.conceptcad',null);
    for(let i=0;i<80&&!(asmSolo&&asmSolo.etat);i++)await dort(50);
    att(asmSolo&&asmSolo.etat&&!asm&&!asmSoloBusy&&doc.name==='Capot'&&doc.sketches.some(s=>s.id==='skc'),'14b : socle sans image : rejoué, puis retour à la pièce seule ('+(asmSolo&&asmSolo.etat)+')');
    // 4. assemblage introuvable : la pièce garde ses positions
    asmLinkHandle=async()=>({why:'source introuvable dans le dossier de projets : Banc.conceptcad'});
    await mffLoadText(capot2,'Capot.conceptcad',null);
    for(let i=0;i<80&&!(asmSolo&&asmSolo.etat);i++)await dort(50);
    q=xs();
    att(asmSolo&&asmSolo.etat==='absent'&&/introuvable/.test(asmSolo.msg)&&near(q[0],60)&&near(q[1],80),'15 : assemblage introuvable : positions gardées, message ('+(asmSolo&&asmSolo.msg)+')');
    att(asmSoloTag('skc',asmSoloIds()).indexOf('var(--warn)')>=0,'16 : 🔗 orange quand l’assemblage n’est pas lu');
    // 5. copie vers un dossier : le lien de contexte est un lien comme les autres, relié à la copie
    const o=JSON.parse(capot2);
    const Lk=packLinks(o);
    att(Lk.length===1&&Lk[0].kind==='ctx'&&Lk[0].l===o.asmCtx,'17 : copie : l’assemblage retenu est un lien à reprendre');
    const refs=new Map([[packSrcKey(o.asmCtx),{rel:'Copie/Banc.conceptcad',key:null,name:'Banc.conceptcad',done:true}]]);
    att(packRelink(o,refs,true)===1&&o.asmCtx.rel==='Copie/Banc.conceptcad'&&o.asmCtx.comp===B.id,'18 : la copie de la pièce vise l’assemblage copié');
    // 6. enregistrement de l'assemblage depuis un PC distant (Fred, 30/11 : « 1min après ; toujours rien ») :
    // la question d'autorisation du dossier de projets reste sans réponse — limitée, posée une seule fois
    docResetEmpty();doc.name='Banc2';asmEnsure();
    const R2=asmRoot();const Ls=[1,2,3].map(i=>{const c=asmNewComp('P'+i).comp;c.link={rel:'P'+i+'.conceptcad',name:'P'+i+'.conceptcad',sig:'x',pend:true};return c;});
    asmLinkHandle=__vraiHandle;asmLinkPermMs=150;
    let dem=0;mffFolder={queryPermission:async()=>'prompt',requestPermission:()=>{dem++;return new Promise(()=>{});}};
    let t0=Date.now();await asmLinksWrite({name:'Banc2.conceptcad'});let dt=Date.now()-t0;
    att(dt<2000&&dem===1,'19 : autorisation sans réponse : l’enregistrement continue ('+dt+' ms), une seule question pour 3 pièces');
    dem=0;t0=Date.now();await asmLinksWrite({name:'Banc2.conceptcad',numplans:true});dt=Date.now()-t0;
    att(dem===0&&dt<1000,'20 : enregistrement dans NumPLans : aucune question d’accès au dossier du poste ('+dt+' ms)');
    mffFolder=null;
    return {ATT,OK};
  `;
  const o=await vm.runInContext('(async function(){'+R+'})()',ctx);
  console.log('=== V1.3.4 : pièce ouverte seule, recalée sur son assemblage ===');
  o.OK.forEach(m=>console.log('  ✓ '+m));
  if(o.ATT.length){o.ATT.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.ATT.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
