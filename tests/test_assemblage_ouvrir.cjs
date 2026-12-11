// V1.7.57 (Fred, MERLIN-44-000 : 25 s d'écran figé en entrant dans la pièce du STEP). Contrôles :
//  1. asmDansComp : la pièce à préparer est vue comme ouverte, puis tout est remis, même après une erreur ;
//  2. asmOuvrir : petite pièce → entrée directe ; grosse → l'assemblage reste affiché, on entre à la fin ; un autre geste
//     l'abandonne ; STEP encore lu en fond : attendu ;
//  3. image d'assemblage reprise si la pièce n'a pas changé, refaite sinon.
const vm=require('vm');const {loadApp}=require('./appvm.cjs');
let ko=0;const ok=(c,m)=>{if(!c)ko++;console.log((c?'ok   ':'ÉCHEC ')+m);};
(async()=>{
  const {ctx}=loadApp();
  const r=JSON.parse(await vm.runInContext(`(async()=>{
    const o={},dors=ms=>new Promise(r=>setTimeout(r,ms));
    occHas=()=>true;
    const d1={features:[{id:'e1',type:'extrude',visible:true}],sketches:[],bodies:[]};
    const C={id:'c1',name:'gros',doc:d1,occ:[]},R={id:'c0',name:'asm',doc,occ:[{id:'o1',comp:'c1',name:'gros:1',fr:asmFr0()}]};
    asm={root:'c0',active:'c0',path:[],comps:[R,C]};asmMode='asm';
    const doc0=doc,v0=_docVersion,L0={shape:{}};occLive=L0;dirty=false;
    // 1.
    const vu=asmDansComp(C,['o1'],()=>{markDirty();_docVersion+=5;dirty=true;return [doc===d1,asm.active,asm.path.join(),occRefShape()===null,asmCkPrefix()].join('|');});
    o.vu=vu;const remis=()=>doc===doc0&&asm.active==='c0'&&!asm.path.length&&occLive===L0&&_docVersion===v0&&dirty===false;
    o.remis=remis();try{asmDansComp(C,['o1'],()=>{throw new Error('x');});}catch(e){}o.remisErr=remis();
    // 2.
    const vers=[];asmShow=(p,m)=>{vers.push(p.join('/')+':'+m);return true;};
    regenFrame=()=>dors(2);let suites=0,pas=0,long=0,ferme=0;
    fondTache=function*(){try{for(let i=0;i<long;i++){pas++;if(doc!==d1)throw new Error('pas dans la pièce');yield {fs:[]};}}finally{ferme++;}};
    window.__fondBudget=150;long=3;regenWarmUseful=()=>true;
    asmOuvrir(['o1'],()=>suites++);o.direct=vers.join()==='o1:part'&&suites===1&&pas===3&&remis();
    vers.length=0;pas=0;window.__fondBudget=-1;long=40;
    asmOuvrir(['o1'],()=>suites++);asmOuvrir(['o1']); // double clic répété
    o.attente=!vers.length&&fondEnCours()&&remis();
    await dors(300);o.entre=vers.join()==='o1:part'&&suites===2&&pas===40&&!fondEnCours()&&remis();
    vers.length=0;long=1e9;asmOuvrir(['o1']);await dors(60);_docVersion++;await dors(200);
    o.abandon=!vers.length&&!fondEnCours()&&ferme===3;
    _docVersion=v0;vers.length=0;pas=0;long=2;C._impDiff=true;asmOuvrir(['o1']);await dors(250);o.step0=pas===0&&!vers.length;
    delete C._impDiff;await dors(500);o.step1=pas===2&&vers.join()==='o1:part';
    vers.length=0;long=1e9;window.__fondBudget=-1;pcFichier.set('k',{});const k0=pcCleDe;pcCleDe=()=>'k';asmOuvrir(['o1']);o.image=vers.length===1;pcCleDe=k0;pcFichier.clear();
    vers.length=0;asmOuvrir([]);o.ici=vers.join()===':part';
    // 3.
    let cle='A';asmCacheKey=()=>cle;asmCacheImpReady=()=>true;asmSnapProvisoire=()=>false;builtEngine='exact';asmSkCaptureFaces=()=>[];asmEdgeCapture=()=>null;asmCacheSoon=()=>{};
    let lus=0;asmSkCaptureEdges=()=>{lus++;return ['neuf'];};bodies=[];
    const snap=x=>Object.assign({exact:true,items:[],pedges:['avant'],pfaces:[],hash:'h0',cle:'A'},x);
    R._snap=snap({cached:true});R._snapG={h:'h0',g:{}};asmCaptureActive();
    o.meme=lus===0&&R._snap.pedges[0]==='avant'&&R._snap.cached===true&&R._snapG.h===R._snap.hash&&R._snap.cle==='A';
    cle='B';asmCaptureActive();o.change=lus===1&&R._snap.pedges[0]==='neuf'&&R._snap.cle==='B';
    R._stale=true;asmCaptureActive();o.perime=lus===2;
    // clé du fichier, document réparé à l'ouverture : reprise, mais à ranger sous la nouvelle clé
    R._snap=snap({cached:true,cle:'F'});R._rawKey='F';asmCaptureActive();o.repare=lus===2&&!R._snap.cached&&R._snap.cle==='B';delete R._rawKey;
    R._snap=snap({cle:'B',items:[{bid:'x',geo:{attributes:{position:{count:9}},dispose(){}}}]});asmCaptureActive();o.autre=lus===3; // affichage différent
    // 4. poignée d'un point de contrôle : même racine que lui (empreintes des faces réutilisées)
    const S={Orientation_1:()=>0,Oriented:()=>({IsNull:()=>false})};const h1=occCkPrise(S),h2=occCkPrise(S);o.racine=h1!==h2&&occEmpRacine(h1)===S&&occEmpRacine(h2)===S;
    return JSON.stringify(o);})()`,ctx));
  console.log('     '+JSON.stringify(r));
  ok(r.vu==='true|c1|o1|true|c1§'&&r.remis&&r.remisErr,'pièce préparée à part, rien de changé autour');
  ok(r.direct&&r.ici,'petite pièce : entrée directe');
  ok(r.attente&&r.entre,'grosse pièce : préparée par tranches, puis ouverte une seule fois');
  ok(r.abandon,'autre geste : préparation abandonnée');
  ok(r.step0&&r.step1,'STEP encore lu : attendu');
  ok(r.image,'pièce servie par son image : entrée directe');
  ok(r.meme&&r.change&&r.perime&&r.repare&&r.autre,'image d’assemblage reprise seulement si rien n’a changé');
  ok(r.racine,'empreintes reprises du point de contrôle');
  console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
