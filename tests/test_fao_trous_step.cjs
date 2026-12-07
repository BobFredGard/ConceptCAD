// V1.6.33 : « Usiner sans les perçages » sur une pièce importée (STEP) — src/89-fao-sans-details.js. Noyau réel.
// Fred (07/12) : « un perçage, c'est un perçage depuis ConceptCAD. Il est vrai qu'il faut arriver à faire la différence
// avec un fichier STEP importé. Globalement un trou de diamètre 20 et à partir de 20 sera fait au foret », « 20 »,
// « peut-être mettre une case pour donner une valeur ».
//   1. STEP seul : trous ronds (pointe comprise) jusqu'à Ø20 bouchés ; pion, rainure, trou Ø25 gardés ;
//   2. le champ Ø (30, 5, 0) ; 3. STEP + découpe ronde ConceptCAD : seuls les trous du STEP sont bouchés.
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
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};window.confirm=function(){return true;};showAll=function(){};',ctx);
  const R=await vm.runInContext(`(async()=>{
    const out={fails:[],log:[]};const A=(c,m)=>{if(!c)out.fails.push(m);else out.log.push(m);};
    const vol=sh=>{const G=new occt.GProp_GProps_1();occt.BRepGProp.VolumeProperties_1(sh,G,false,false,false);const v=G.Mass();try{G.delete();}catch(e){}return v;};
    const cut=(a,b)=>{const k=new occt.BRepAlgoAPI_Cut_3(a,b);const v=vol(k.Shape());try{k.delete();}catch(e){}return v;};
    const sk=(id,pts,ents,z)=>({id:id,name:id,plane:'XY',origin:[0,0,z],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:pts,entities:ents,constraints:[],dims:[],seq:30,visible:false});
    // ── pièce faite dans ConceptCAD puis écrite en STEP : bloc 80×40×20 ;
    //    perçage Ø6 borgne 10 mm, pointe 118° (x10) ; perçage Ø8 débouchant (x25) ; trou Ø25 découpé (x50, prof. 8) ;
    //    pion Ø6 sur le dessus (x70) ; rainure oblongue (demi-cercles R3 : pas des trous complets)
    doc.sketches=[sk('s',{a:{x:0,y:0},b:{x:80,y:0},c:{x:80,y:40},d:{x:0,y:40}},[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'c'},{id:'l3',t:'line',p1:'c',p2:'d'},{id:'l4',t:'line',p1:'d',p2:'a'}],0),
      sk('h1',{p:{x:10,y:20}},[{id:'e',t:'cpoint',p:'p',hole:true}],20),
      sk('h2',{p:{x:25,y:20}},[{id:'e',t:'cpoint',p:'p',hole:true}],20),
      sk('c25',{c:{x:50,y:20}},[{id:'e',t:'circle',pc:'c',r:12.5}],20),
      sk('pin',{c:{x:70,y:20}},[{id:'e',t:'circle',pc:'c',r:3}],20),
      sk('ob',{a:{x:20,y:5},b:{x:40,y:5},c:{x:40,y:11},d:{x:20,y:11},m1:{x:20,y:8},m2:{x:40,y:8}},
        [{id:'l1',t:'line',p1:'a',p2:'b'},{id:'a1',t:'arc',pc:'m2',p1:'b',p2:'c'},{id:'l2',t:'line',p1:'c',p2:'d'},{id:'a2',t:'arc',pc:'m1',p1:'d',p2:'a'}],20)];
    doc.features=[{id:'F',type:'extrude',name:'Bloc',sketchId:'s',distance:20,op:'add',visible:true},
      {id:'H1',type:'hole',name:'P1',sketchId:'h1',kind:'simple',d:6,end:'blind',depth:10,tip:118,op:'cut',visible:true},
      {id:'H2',type:'hole',name:'P2',sketchId:'h2',kind:'simple',d:8,end:'through',op:'cut',visible:true},
      {id:'C25',type:'extrude',name:'Trou 25',sketchId:'c25',distance:-8,op:'cut',visible:true},
      {id:'PIN',type:'extrude',name:'Pion',sketchId:'pin',distance:5,op:'add',visible:true},
      {id:'OB',type:'extrude',name:'Rainure',sketchId:'ob',distance:-4,op:'cut',visible:true}];
    doc.bodies=[];delete doc.activeBody;freshHard=true;occCkClear();markDirty();rebuild();
    const V0=vol(occLive.shape);
    A(builtEngine==='exact'&&V0>20000,'0 : pièce de départ construite ('+V0.toFixed(1)+' mm³)');
    const step=occWriteStep([occLive.shape],'/sans_trous.stp','AP214',false);
    // ── 1. STEP ouvert seul : trous bouchés jusqu'à Ø20
    doc.features=[];doc.sketches=[];doc.bodies=[];delete doc.activeBody;freshHard=true;occCkClear();
    await importSTEP({name:'Trous.step',arrayBuffer:async()=>step.buffer.slice(step.byteOffset,step.byteOffset+step.byteLength)});
    try{markDirty();rebuild();}catch(e){}
    const bi=bodies.find(b=>b.kind==='import'||(b.kind==='body'&&b.shape));
    out.log.push('corps après import : '+bodies.map(b=>b.kind).join(','));
    A(!!bi&&!!faoSdForme(bi),'1a : STEP importé : solide exact lu ('+(bi&&bi.kind)+')');
    const VS=vol(faoSdForme(bi));
    A(Math.abs(VS-V0)<0.5,'1b : même volume que la pièce écrite ('+VS.toFixed(1)+')');
    const S=faoSetup();S.ops=[];S.stock={x0:0,y0:0,z0:0,x1:80,y1:40,z1:25};S.bodies='all';
    const fp0=faoSetupFp(S);
    S.sansPercages=true;
    A(faoSdTrouD(S)===20&&/@20/.test(faoSdMode(S)),'1c : Ø limite proposé : 20 mm (mode « '+faoSdMode(S)+' »)');
    const v1=faoCorpsFao(S,bi),R1=faoSdResume(S);
    A(v1!==bi&&!!v1.shape,'1d : la FAO lit une copie du STEP');
    const tip=Math.PI*9*(3/Math.tan(59*Math.PI/180))/3,trous=Math.PI*9*10+tip+Math.PI*16*20,att=V0+trous;
    A(v1.shape&&Math.abs(vol(v1.shape)-att)<1,'1e : Ø6 (avec sa pointe) et Ø8 bouchés, rien d’autre ('+(v1.shape?vol(v1.shape).toFixed(1):'?')+' mm³, attendu '+att.toFixed(1)+')');
    A(R1.bouches===2&&!R1.err,'1f : fiche : 2 trous importés bouchés ('+JSON.stringify({b:R1.bouches,err:R1.err})+')');
    A(v1.shape&&cut(faoSdForme(bi),v1.shape)<1e-3,'1g : la copie contient toute la pièce importée');
    const fp1=faoSetupFp(S);
    A(fp1!==fp0,'1h : autre empreinte du solide');
    // ── 2. le champ Ø
    S.sansTrousD=30;
    const v2=faoCorpsFao(S,bi);
    A(v2.shape&&Math.abs(vol(v2.shape)-(att+Math.PI*12.5*12.5*8))<1,'2a : Ø limite 30 : le trou Ø25 est bouché aussi ('+(v2.shape?vol(v2.shape).toFixed(1):'?')+')');
    A(faoSetupFp(S)!==fp1,'2b : changer le Ø change l’empreinte (parcours à refaire)');
    S.sansTrousD=5;
    A(faoCorpsFao(S,bi)===bi,'2c : Ø limite 5 : aucun trou à boucher, la vraie pièce sert');
    S.sansTrousD=0;
    A(faoSdMode(S)==='P'&&faoCorpsFao(S,bi)===bi,'2d : 0 = aucun trou bouché');
    delete S.sansTrousD;
    {const op=faoOpDefaults('rough3d');op.id='opR';const k1=String(faoOpMovesKey(op,S)).split('|').slice(1).join('|');
     S.sansTrousD=12;const k2=String(faoOpMovesKey(op,S)).split('|').slice(1).join('|');delete S.sansTrousD;
     A(k1===k2,'2e : le Ø n’entre dans la clé d’une opération que par l’empreinte du solide');}
    // ── 3. STEP + fonction ConceptCAD : seuls les trous venus du STEP sont bouchés
    const imp=doc.features.find(f=>f.type==='import');
    doc.sketches.push(sk('hc',{c:{x:40,y:32}},[{id:'e',t:'circle',pc:'c',r:2}],20));
    doc.features.push({id:'CC',type:'extrude',name:'Découpe ronde',sketchId:'hc',distance:-6,op:'cut',visible:true,body:imp&&imp.body});
    freshHard=true;occCkClear();markDirty();rebuild();
    const bb=bodies.find(b=>b.kind==='body'&&b.shape);
    A(!!bb,'3a : STEP + découpe : un corps ConceptCAD ('+bodies.map(b=>b.kind).join(',')+')');
    if(bb){
      const v3=faoCorpsFao(S,bb),R3=faoSdResume(S),VB=vol(bb.shape);
      const d=v3.shape?vol(v3.shape)-VB:-1;
      A(v3!==bb&&Math.abs(d-trous)<1,'3b : trous du STEP bouchés, découpe ronde Ø4 de ConceptCAD gardée (+'+d.toFixed(1)+' mm³, attendu +'+trous.toFixed(1)+')');
      A(R3.bouches===2,'3c : fiche : 2 trous importés bouchés ('+R3.bouches+')');
    }
    return out;
  })()`,ctx);
  R.log.forEach(m=>console.log('  ✓ '+m));
  if(R.fails.length){R.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+R.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
