// V1.7.18 : copie de répétition posée sur le FLANC d'une fonction hors répétition. À chaque
// régénération (donc à chaque ouverture), la copie perdait sa face puis la retrouvait sous un
// NOUVEAU nom (Face 931 → 932…) : document changé à l'ouverture, image de la pièce périmée,
// reconstruction complète à chaque réouverture (Fred, 08/12, SIRAP-14-002 : « on tourne en rond »).
// Lancé seul : node tests/test_rep_hote_flanc.cjs
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};showAll=function(){};applyView=function(){};',ctx);
  const R=String.raw`
    const rect=(id,o,u,v,n,x0,y0,x1,y1)=>({id,name:id,plane:'FACE',origin:o,axU:u,axV:v,axN:n,visible:false,constraints:[],dims:[],
      points:{a:{x:x0,y:y0},b:{x:x1,y:y0},c:{x:x1,y:y1},d:{x:x0,y:y1}},
      entities:[{id:'e1',t:'line',p1:'a',p2:'b'},{id:'e2',t:'line',p1:'b',p2:'c'},{id:'e3',t:'line',p1:'c',p2:'d'},{id:'e4',t:'line',p1:'d',p2:'a'}]});
    docResetEmpty();doc.name='Banc';
    // plaque 100 × 60 × 20 ; poche carrée sur le flanc avant (y = −30), à x = 20
    const fl=rect('sk_f',[20,-30,10],[1,0,0],[0,0,1],[0,-1,0],-4,-4,4,4);fl.host=null;
    doc.sketches=[rect('sk_p',[0,0,0],[1,0,0],[0,1,0],[0,0,1],-50,-30,50,30),fl];
    doc.bodies=[{id:'b1',name:'Corps',c:null}];doc.bodySeq=2;doc.activeBody='b1';
    doc.features=[{id:'ex_p',type:'extrude',name:'Plaque',sketchId:'sk_p',distance:20,op:'add',visible:true,body:'b1'},
      {id:'ex_f',type:'extrude',name:'Poche',sketchId:'sk_f',distance:-5,op:'cut',visible:true,body:'b1'}];
    ensureBodies();resolveAllSketchHosts();
    const out={src:fl.host?fl.host.feat+'/'+fl.host.tag:null};
    const rp={id:'rp_1',type:'repeat',name:'Symétrie',mode:'mir',copies:2,q:1,plane:'YZ',base:['ex_f'],children:[],visible:true,body:'b1'};
    doc.features.push(rp);
    repGenChildren(rp);resolveAllSketchHosts();
    const cp=()=>{const f=doc.features.find(x=>x.id===rp.children[0]);return f&&doc.sketches.find(s=>s.id===f.sketchId);};
    const h0=cp()&&cp().host;out.copie=h0?{feat:h0.feat,tag:h0.tag,name:h0.name,x:cp().origin[0]}:null;out.n0=doc.entNames.face;
    out.tours=[];
    for(let k=0;k<3;k++){repReparation=true;repGenChildren(rp);repReparation=false;resolveAllSketchHosts();
      const h=cp().host;out.tours.push({name:h&&h.name,feat:h&&h.feat,n:doc.entNames.face});}
    // la source bouge : la copie suit (nouvel ancrage permis)
    fl.origin=[10,-30,10];repGenChildren(rp);resolveAllSketchHosts();
    out.bouge={x:cp().origin[0],feat:cp().host&&cp().host.feat};
    markDirty();rebuild();const FR=occFinalShape(null);out.vol=+occShapeVolume(FR.shape).toFixed(1);try{occCleanup(FR,null);}catch(e){}
    return out;`;
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  let ko=0;const A=(c,m)=>{console.log((c?'  ✓ ':'  ✗ ')+m);if(!c)ko++;};
  console.log('=== Copie de répétition sur un flanc : nom de face stable ===');
  A(o.src==='ex_p/SIDE','esquisse source posée sur le flanc de la plaque ('+o.src+')');
  A(o.copie&&o.copie.feat==='ex_p'&&o.copie.tag==='SIDE'&&Math.abs(o.copie.x+20)<1e-6&&o.copie.name,'copie symétrique posée sur le même flanc, à x = −20 ('+JSON.stringify(o.copie)+')');
  A(o.tours.every(t=>t.name===o.copie.name&&t.feat==='ex_p'&&t.n===o.n0),'3 régénérations (ouvertures) : même face, même nom, aucun nom nouveau ('+o.tours.map(t=>t.name+'/'+t.n).join(', ')+')');
  A(Math.abs(o.bouge.x+10)<1e-6&&o.bouge.feat==='ex_p','la source bouge : la copie suit (x = '+o.bouge.x+')');
  A(Math.abs(o.vol-(100*60*20-2*8*8*5))<0.5,'deux poches creusées (volume '+o.vol+')');
  console.log(ko?'\n*** '+ko+' ÉCHEC(S) ***':'\n*** TOUT PASSE ***');process.exit(ko?1:0);
})().catch(e=>{console.log('FATAL',e);process.exit(1);});
