// FAO — V1.5.10 : CORPS FAO « MATIÈRE DE LA PIÈCE » (Fred, 04/12 : « Quand je crée un solide,
// j'aimerais pouvoir m'en servir comme pièce à usiner, pour combler un trou par exemple pour ne pas
// laisser faire tout et n'importe quoi à l'appli »), src/89-fao-murs.js.
// CONTRAT (vraie pièce : bloc 100 × 60 × 20, rainure oblongue x 30→70, largeur 16, 12 de profondeur) :
//  1) sans corps : l'ébauche 3D descend dans la rainure ;
//  2) corps « pièce » PLUS GRAND que la rainure (chevauche la pièce) : union exacte par le noyau —
//     section à Z 10 pleine, plus aucune coupe dans la rainure, la pièce n'est jamais entamée ;
//  3) clé de parcours : change avec le corps, inchangée pour une opération sans modèle (surfaçage) ;
//     corps désactivé = clé et parcours d'origine ;
//  4) un corps « pièce » n'est pas un mur (aucun recoupage, aucune marge) ; rôle gardé au nettoyage,
//     surface refusée ; fiche : Rôle, pas de Marge ; arbre : « (pièce) ».
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  // THREE du harnais = stub : BufferGeometry minimale (maillages FAO lus sur le solide exact)
  const T0=sandbox.THREE;
  class BG{constructor(){this.attributes={};this.userData={};this.index=null;}
    setAttribute(n,a){this.attributes[n]=a;return this;} getAttribute(n){return this.attributes[n];}
    setIndex(i){this.index=i;return this;} computeVertexNormals(){} computeBoundingBox(){} computeBoundingSphere(){} dispose(){}}
  class F32{constructor(a,n){this.array=Float32Array.from(a);this.itemSize=n;this.count=this.array.length/n;}}
  sandbox.THREE=new Proxy({},{get(t,k){if(k==='BufferGeometry')return BG;if(k==='Float32BufferAttribute')return F32;return T0[k];}});
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};',ctx);
  const out=vm.runInContext(`(function(){
    const P=[];const A=(ok,m)=>P.push((ok?'OK   ':'ECHEC')+' : '+m);
    const pts=function(o){const r={};for(const k in o)r[k]={x:o[k][0],y:o[k][1]};return r;};
    const L4=()=>[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'c'},{id:'l3',t:'line',p1:'c',p2:'d'},{id:'l4',t:'line',p1:'d',p2:'a'}];
    doc.sketches=[
      {id:'skA',name:'Bloc',plane:'XY',origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:pts({a:[0,0],b:[100,0],c:[100,60],d:[0,60]}),
        entities:L4(),constraints:[],dims:[],seq:20,visible:false},
      {id:'skR',name:'Rainure',plane:'XY',origin:[0,0,20],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],
        points:pts({c1:[30,30],c2:[70,30],p1:[30,22],p2:[70,22],p3:[70,38],p4:[30,38]}),
        entities:[{id:'m1',t:'line',p1:'p1',p2:'p2'},{id:'k2',t:'arc',pc:'c2',pa:'p2',pb:'p3',r:8},
          {id:'m2',t:'line',p1:'p3',p2:'p4'},{id:'k1',t:'arc',pc:'c1',pa:'p4',pb:'p1',r:8}],constraints:[],dims:[],seq:30,visible:false}];
    doc.features=[{id:'F1',type:'extrude',name:'Bloc',sketchId:'skA',distance:20,op:'add',visible:true},
      {id:'F2',type:'extrude',name:'Rainure',sketchId:'skR',distance:12,flip:true,op:'cut',visible:true}];
    doc.bodies=[];delete doc.activeBody;markDirty();rebuild();
    A(builtEngine==='exact'&&!doc.features.some(f=>f._err),'0 : pièce exacte (bloc + rainure)');
    const S=faoSetup();S.stock={x0:-2,y0:-2,z0:0,x1:102,y1:62,z1:20};
    S.tools=[{id:'T1',num:1,name:'Fraise D6',kind:'flat',d:6,cornerR:0,flutes:3,vc:200,fz:0.05}];
    const op=faoOpDefaults('rough3d');op.id='eb1';op.toolId='T1';op.ztop=20;op.zbot=0;op.ap=4;op.laisse=0;op.radial=0;op.axial=0;
    const fa=faoOpDefaults('facing');fa.id='fa1';fa.toolId='T1';
    S.ops=[op,fa];faoRoot();
    const dans=function(q){return q.x>31&&q.x<69&&q.y>24&&q.y<36;}; // cœur de la rainure
    // --- 1. sans corps
    const k0=faoOpMovesKey(op,S),kf0=faoOpMovesKey(fa,S);
    const mv0=faoOpMoves(op,S);
    const bas0=mv0.filter(q=>!q.r&&dans(q)).reduce((z,q)=>Math.min(z,q.z),1/0);
    A(mv0.length>0&&bas0<9,'1 : sans corps, l ébauche descend dans la rainure (Z mini '+bas0+')');
    // --- 2. corps « pièce » 20..80 × 18..42 (déborde de 2 à 4 mm sur la pièce), Z 0 → 20
    S.sketches=[{id:'fs1',name:'Bouchon',plane:'FACE',fao:S.id,visible:false,origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],
      points:pts({a:[20,18],b:[80,18],c:[80,42],d:[20,42]}),entities:L4(),constraints:[],dims:[],seq:5}];
    S.walls=[{id:'w1',name:'Bouchon',sk:'fs1',a:0,h:20,role:'piece'}];faoRoot();
    A(S.walls[0].role==='piece','2a : rôle gardé au nettoyage');
    A(faoWallsActive(S).length===0&&faoWallsSig(S)===null,'2b : un corps « pièce » n est pas un mur');
    const b=bodies.filter(x=>x&&!x.ghost)[0];
    const E=faoFillEntry(S,b);
    A(!!(E&&E.shape),'2c : union exacte par le noyau');
    const am=faoActiveMesh(S,'mid');
    const seg=am?faoSliceZ(am.mesh,10):[];
    const iv=faoScanIntervals(seg,30);
    A(iv.length===1&&iv[0][0]<0.01&&iv[0][1]>99.99,'2d : section Z 10, Y 30 pleine d un bout à l autre : '+JSON.stringify(iv.map(v=>v.map(x=>+x.toFixed(2)))));
    op.stale=false;
    const k1=faoOpMovesKey(op,S);
    A(k1!==null&&k1!==k0,'3a : la clé de l ébauche change avec le corps');
    A(faoOpMovesKey(fa,S)===kf0,'3b : surfaçage (sans modèle) : clé inchangée');
    const mv1=faoOpMoves(op,S);
    const bas1=mv1.filter(q=>!q.r&&dans(q)).reduce((z,q)=>Math.min(z,q.z),1/0);
    A(mv1.length>0&&!(bas1<19.9),'2e : plus aucune coupe dans la rainure comblée (Z mini '+bas1+')');
    // la pièce n'est jamais entamée : pas de coupe sous Z 20 - r à moins d'un rayon de la boîte de la pièce
    let entame=0;mv1.forEach(q=>{if(!q.r&&q.x>3.05&&q.x<96.95&&q.y>3.05&&q.y<56.95&&q.z<19.9)entame++;});
    A(entame===0,'2f : aucune coupe dans la pièce ni dans le bouchon ('+entame+')');
    // --- 3c. désactivé
    S.walls[0].on=false;faoRoot();
    A(faoOpMovesKey(op,S)===k0,'3c : corps désactivé -> clé d origine');
    delete S.walls[0].on;faoRoot();
    // --- 4. surface refusée, fiche, arbre
    S.walls[0].kind='surface';faoRoot();
    A(S.walls[0].kind===undefined,'4a : un corps « pièce » est toujours un solide');
    const txt=n=>{let t=n.textContent||'';(n.children||[]).forEach(c=>{t+=' '+txt(c);});return t;};
    const Pn=document.createElement('div');faoRenderProps(Pn,{kind:'faoSetup',id:S.id,wall:'w1'});
    const T=txt(Pn);
    A(T.indexOf('Rôle')>=0&&T.indexOf('Matière de la pièce')>=0&&T.indexOf('Marge')<0,'4b : fiche : Rôle, sans Marge');
    const tr=document.getElementById('faoTree');faoRenderTree();
    A(txt(tr).indexOf('(pièce)')>=0,'4c : arbre : « (pièce) »');
    delete S.walls[0].role;faoRoot();
    A(faoWallsActive(S).length===1&&faoFillList(S).length===0,'4d : rôle Mur : redevient un mur');
    return P;
  })()`,ctx);
  console.log('=== FAO : corps « Matière de la pièce » (V1.5.10) ===');
  out.forEach(l=>console.log(l));
  const ko=out.filter(l=>l.indexOf('ECHEC')===0).length;
  console.log(ko?ko+' ECHEC(S)':'TOUT EST CONFORME');
  process.exit(ko?1:0);
})().catch(e=>{console.log('FATAL/FAIL',String((e&&e.stack)||e).slice(0,1400));process.exit(1);});
