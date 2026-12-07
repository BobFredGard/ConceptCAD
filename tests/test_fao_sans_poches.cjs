// V1.6.32 : posage « Usiner sans les poches » (src/89-fao-sans-details.js). Noyau réel.
// Demande de Fred (07/12, SIRAP-14-002) : « On va ajouter "Usiner sans les poches" pour passer par-dessus comme les trous »,
// « La liste c'est bien, mais […] cela ne concerne que la poche qui appartient et commence au plan de fin ».
//   1. liste des découpes ; cochée d'office : celle qui commence au fond d'une autre ; la FAO lit une copie sans elle ;
//   2. clé des parcours : modifier une poche ignorée ne la change pas ;
//   3. le choix fait dans la liste ; 4. avec les autres cases ; 5. rien d'autre qu'une découpe n'est retiré.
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
  const R=`(function(){
    const out={fails:[],log:[]};const A=(c,m)=>{if(!c)out.fails.push(m);else out.log.push(m);};
    const vol=sh=>{const G=new occt.GProp_GProps_1();occt.BRepGProp.VolumeProperties_1(sh,G,false,false,false);const v=G.Mass();try{G.delete();}catch(e){}return v;};
    const rect=(id,x0,y0,x1,y1,z)=>({id:id,name:id,plane:'XY',origin:[0,0,z],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:{a:{x:x0,y:y0},b:{x:x1,y:y0},c:{x:x1,y:y1},d:{x:x0,y:y1}},
      entities:[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'c'},{id:'l3',t:'line',p1:'c',p2:'d'},{id:'l4',t:'line',p1:'d',p2:'a'}],constraints:[],dims:[],seq:9,visible:false});
    // ── pièce : bloc 40×30×10 ; grande poche A (30×20, −4, fond z=6) ; petite poche B (10×10, −3) qui commence
    //    au fond de A, et sa copie B2 (4×4) ; découpe C (3×3, −2) sur le dessus, hors de A
    doc.sketches=[rect('s',0,0,40,30,0),rect('sA',5,5,35,25,10),rect('sB',15,10,25,20,6),rect('sB2',6,6,10,10,6),rect('sC',36,1,39,4,10)];
    doc.features=[{id:'F',type:'extrude',name:'Bloc',sketchId:'s',distance:10,op:'add',visible:true},
      {id:'A',type:'extrude',name:'Grande poche',sketchId:'sA',distance:-4,op:'cut',visible:true},
      {id:'B',type:'extrude',name:'Petite poche',sketchId:'sB',distance:-3,op:'cut',visible:true},
      {id:'B2',type:'extrude',name:'Petite poche',sketchId:'sB2',distance:-3,op:'cut',visible:true,_src:'B'},
      {id:'C',type:'extrude',name:'Découpe du bord',sketchId:'sC',distance:-2,op:'cut',visible:true}];
    doc.bodies=[];delete doc.activeBody;freshHard=true;occCkClear();markDirty();rebuild();
    const V=vol(occLive.shape),Vatt=12000-2400-300-48-18;
    A(builtEngine==='exact'&&Math.abs(V-Vatt)<0.5,'0 : pièce exacte avec ses 4 découpes ('+V.toFixed(2)+' mm³, attendu '+Vatt+')');
    const S=faoSetup();S.ops=[];S.stock={x0:0,y0:0,z0:0,x1:40,y1:30,z1:10};
    const b=bodies.find(x=>x.kind==='body');
    const fp0=faoSetupFp(S),feats0=JSON.stringify(doc.features);
    const sous=m=>m.mesh.v.filter(p=>p[2]<5.9&&p[2]>0.1).length; // sommets sous le fond de la grande poche
    A(sous(faoActiveMesh(S,'mid'))>0,'1a : sans la case, la FAO voit les petites poches ('+sous(faoActiveMesh(S,'mid'))+' sommets sous le fond)');
    // ── 1. la case : liste des découpes, celle qui commence au fond d'une autre proposée d'office
    S.sansPoches=true;
    const PL=faoSdPochesListe(S);
    A(PL.length===3&&PL.map(e=>e.f.id).join()==='A,B,C','1b : la liste : une ligne par découpe d’origine ('+PL.map(e=>e.f.id+'×'+e.n).join(' ')+')');
    A(PL[1].n===2&&PL[1].ids.join()==='B,B2','1c : la copie de répétition suit sa découpe (Petite poche ×2)');
    A(!PL[0].on&&PL[1].on&&PL[1].auto&&!PL[2].on,'1d : cochée d’office : seulement la poche qui commence au fond d’une autre');
    const m1=faoActiveMesh(S,'mid'),vb=faoCorpsFao(S,b);
    A(vb!==b&&vb.faoSd&&vb.id===b.id,'1e : la FAO lit une copie du corps');
    A(Math.abs(vol(vb.shape)-(Vatt+348))<0.01,'1f : copie = pièce sans les petites poches ('+vol(vb.shape).toFixed(2)+' mm³, attendu '+(Vatt+348)+')');
    A(sous(m1)===0,'1g : plus rien sous le fond de la grande poche : la fraise passe par-dessus ('+sous(m1)+' sommets)');
    A(Math.abs(vol(occLive.shape)-V)<1e-6&&JSON.stringify(doc.features)===feats0,'1h : la pièce affichée et ses fonctions ne changent pas');
    const R1=faoSdResume(S);
    A(R1.poches===2&&R1.trous===0&&R1.chanfreins===0&&!R1.err,'1i : fiche du posage : 2 poches ignorées ('+JSON.stringify(R1)+')');
    {const c=new occt.BRepAlgoAPI_Cut_3(occLive.shape,vb.shape);const v=vol(c.Shape());try{c.delete();}catch(e){}
     A(v<1e-3,'1j : vraie pièce − copie = vide ('+v.toExponential(2)+' mm³)');}
    A(sous(faoReel(function(){return faoActiveMesh(S,'mid');}))>0,'1k : faoReel (contrôle de la pièce) : la vraie pièce, poches comprises');
    // ── 2. clés des parcours
    const fp1=faoSetupFp(S);
    A(fp1!==fp0,'2a : case cochée : autre empreinte du solide');
    doc.features[2].distance=-2;freshHard=true;markDirty();rebuild();
    const b2=bodies.find(x=>x.kind==='body');
    A(faoSetupFp(S)===fp1,'2b : poche ignorée modifiée (−3 → −2) : empreinte inchangée, les parcours restent valables');
    A(faoCorpsFao(S,b2)===vb,'2c : même copie réutilisée');
    doc.features[4].distance=-1;freshHard=true;markDirty();rebuild();
    const b3=bodies.find(x=>x.kind==='body');
    A(faoSetupFp(S)!==fp1,'2d : découpe gardée modifiée : l’empreinte change');
    {const op=faoOpDefaults('rough3d');op.id='opR';const k1=String(faoOpMovesKey(op,S)).split('|').slice(1).join('|');
     delete S.sansPoches;const k0=String(faoOpMovesKey(op,S)).split('|').slice(1).join('|');S.sansPoches=true;
     A(k1===k0,'2e : la case n’entre dans la clé d’une opération que par l’empreinte du solide');}
    // ── 3. le choix dans la liste
    S.poches={B:false};
    A(faoSdMode(S)===''&&faoCorpsFao(S,b3)===b3,'3a : petite poche décochée : plus rien à ignorer, la vraie pièce sert');
    S.poches={A:true,B:true,C:true};
    const vT=faoCorpsFao(S,b3);
    A(vT!==b3&&Math.abs(vol(vT.shape)-12000)<0.01,'3b : tout coché : bloc plein ('+(vT.shape?vol(vT.shape).toFixed(2):'?')+' mm³)');
    S.poches={A:true,B:false};
    const vA=faoCorpsFao(S,b3),VR=vol(b3.shape);
    A(vA!==b3&&vol(vA.shape)>=VR-1e-3,'3c : grande poche seule cochée : la copie contient toute la vraie pièce ('+(vA.shape?vol(vA.shape).toFixed(2):'?')+' ≥ '+VR.toFixed(2)+')');
    {const L=faoSdPochesListe(S);A(L[0].on&&!L[1].on&&!L[2].on&&L[1].auto,'3d : la liste suit le choix fait (et garde la proposition d’office en mémoire)');}
    // ── 4. avec les autres cases : un seul mode, les modes lus
    S.poches={};S.sansPercages=true;
    {const M=faoSdM(faoSdMode(S));A(M.P&&!M.C&&M.K.has('B')&&M.K.has('B2')&&M.K.size===2,'4a : perçages + poches : mode « '+faoSdMode(S)+' »');}
    delete S.sansPercages;delete S.sansPoches;
    A(faoSdMode(S)===''&&faoCorpsFao(S,b3)===b3,'4b : aucune case : la vraie pièce');
    // ── 5. une découpe cachée, une extrusion qui ajoute, un identifiant qui contient P ou C : jamais des poches
    A(!faoSdExclu({id:'C',type:'extrude',op:'add'},'#C')&&!faoSdExclu({id:'C',type:'hole'},'#C')&&!faoSdExclu({id:'P',type:'xfillet',chamfer:true},'#P'),'5 : seules les découpes de la liste sont retirées');
    return JSON.stringify(out);
  })()`;
  const o=JSON.parse(vm.runInContext(R,ctx));
  o.log.forEach(m=>console.log('  ✓ '+m));
  if(o.fails.length){o.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});

