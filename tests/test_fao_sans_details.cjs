// V1.5.33 : posage « Usiner sans perçages ni chanfreins » (src/89-fao-sans-details.js). Noyau réel.
// Demande de Fred (04/12, MERLIN-45-001) : corps copié avant les perçages et les chanfreins → parcours
// régénérés beaucoup plus vite. La case fait la même chose sans copier le corps à la main :
//   1. la FAO voit une copie sans le perçage ni le chanfrein ; la pièce affichée et le document ne changent pas ;
//   2. l'opération Chanfrein et le contrôle de la pièce lisent la vraie pièce (faoReel) ;
//   3. clé des parcours : changer le perçage ne la change pas ; cocher la case la change ;
//   4. le multicœur reçoit les maillages de la copie ;
//   5. chanfrein sur une arête RENTRANTE (il ajoute de la matière) : la copie contient quand même la vraie pièce.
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
    const rect=(id,w,h)=>({id:id,name:id,plane:'XY',origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:{a:{x:0,y:0},b:{x:w,y:0},c:{x:w,y:h},d:{x:0,y:h}},
      entities:[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'c'},{id:'l3',t:'line',p1:'c',p2:'d'},{id:'l4',t:'line',p1:'d',p2:'a'}],constraints:[],dims:[],seq:9,visible:false});
    // ── pièce : bloc 40×30×10, perçage Ø6 débouchant en (20,15), chanfrein 1 mm sur l'arête du haut y=0
    doc.sketches=[rect('s',40,30),{id:'sH',name:'sH',plane:'XY',origin:[0,0,10],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:{h0:{x:20,y:15}},
      entities:[{id:'e0',t:'cpoint',p:'h0',hole:true}],constraints:[],dims:[],seq:20,visible:false}];
    doc.features=[{id:'F',type:'extrude',name:'Bloc',sketchId:'s',distance:10,op:'add',visible:true},
      {id:'H',type:'hole',name:'Perçage',sketchId:'sH',kind:'simple',d:6,end:'through',op:'cut',visible:true},
      {id:'CH',type:'xfillet',name:'Chanfrein',visible:true,tangent:false,droit:true,chamfer:true,cmode:'eq',
        edges:[{pos:[20,0,10],pos0:[20,0,10],r:1,len:40,seed:1}]}];
    doc.bodies=[];delete doc.activeBody;freshHard=true;occCkClear();markDirty();rebuild();
    const V=vol(occLive.shape),Vatt=12000-Math.PI*9*10-0.5*40;
    A(builtEngine==='exact'&&Math.abs(V-Vatt)<0.5,'0 : pièce exacte avec perçage et chanfrein ('+V.toFixed(2)+' mm³, attendu '+Vatt.toFixed(2)+')');
    const S=faoSetup();S.ops=[];S.stock={x0:0,y0:0,z0:0,x1:40,y1:30,z1:10};
    const b=bodies.find(x=>x.kind==='body');
    const fp0=faoSetupFp(S),m0=faoActiveMesh(S,'mid');
    const dans=m=>m.mesh.v.filter(p=>Math.hypot(p[0]-20,p[1]-15)<3.2).length; // sommets du bord du trou
    A(m0&&dans(m0)>0,'1a : sans la case, la FAO voit le trou ('+(m0&&dans(m0))+' sommets sur sa paroi)');
    const feats0=JSON.stringify(doc.features);
    S.sansDetails=true;
    const m1=faoActiveMesh(S,'mid'),vb=faoCorpsFao(S,b);
    A(vb!==b&&vb.faoSd&&vb.id===b.id,'1b : case cochée : la FAO lit une copie du corps (même identifiant)');
    A(m1&&dans(m1)===0,'1c : plus de trou dans la pièce vue par la FAO ('+(m1&&dans(m1))+' sommets sur la paroi)');
    A(Math.abs(vol(vb.shape)-12000)<0.01,'1d : copie = bloc plein, sans perçage ni chanfrein ('+vol(vb.shape).toFixed(3)+' mm³)');
    A(Math.abs(vol(occLive.shape)-V)<1e-6&&bodies.find(x=>x.kind==='body').shape===b.shape,'1e : la pièce affichée ne change pas');
    A(JSON.stringify(doc.features)===feats0,'1f : les fonctions du document ne sont pas touchées par le rejeu de la copie');
    const R1=faoSdResume(S);
    A(R1.trous===1&&R1.chanfreins===1&&!R1.fusion&&!R1.err,'1g : fiche du posage : 1 perçage, 1 chanfrein ignorés ('+JSON.stringify(R1)+')');
    // ── 2. vraie pièce pour l'opération Chanfrein et le contrôle de la pièce
    const mR=faoReel(function(){return faoActiveMesh(S,'mid');});
    A(mR&&dans(mR)>0,'2a : faoReel : la vraie pièce (trou compris)');
    const ch=faoOpDefaults('chamfer');ch.id='opCh';S.ops.push(ch);
    const kCh=String(faoOpMovesKey(ch,S));
    A(kCh.split('|')[0]===fp0,'2b : clé de l’opération Chanfrein = empreinte de la vraie pièce ('+kCh.slice(0,30)+' / '+fp0+')');
    {let vu=null;const o=faoActiveMesh;faoActiveMesh=function(s,f){const r=o(s,f);vu=r;return r;};
     try{faoGardeOp([{r:1,x:20,y:15,z:20},{r:0,x:20,y:15,z:5},{r:0,x:25,y:15,z:5}],(()=>{const q=faoOpDefaults('rough3d');q.id='opG';return q;})(),S,2,{d:2,kind:'flat'},20);}
     finally{faoActiveMesh=o;}
     A(vu&&dans(vu)>0,'2c : le contrôle de la pièce lit la vraie pièce (passage dans le trou permis)');}
    // ── 3. clés des parcours
    const fp1=faoSetupFp(S);
    A(fp1!==fp0&&/sd/.test(faoFpParts),'3a : case cochée : autre empreinte du solide pour les opérations qui lisent le modèle');
    doc.features[1].d=5;freshHard=true;markDirty();rebuild();
    const fp2=faoSetupFp(S),b2=bodies.find(x=>x.kind==='body');
    A(fp2===fp1,'3b : perçage modifié (Ø6 → Ø5) : empreinte inchangée, les parcours restent valables');
    A(faoCorpsFao(S,b2)===vb,'3c : même copie réutilisée (pas de nouveau rejeu)');
    delete S.sansDetails;
    A(faoSetupFp(S)!==fp0,'3d : sans la case, le perçage modifié change bien l’empreinte');
    S.sansDetails=true;
    // ── 4. multicœur : les workers reçoivent les maillages de la copie
    {const rg=faoOpDefaults('rough3d');rg.id='opR';const C=faoWkCorps([rg],S).find(c=>c.id===b2.id);
     const ref=faoWkAplat(faoMeshFromBodyCached(faoCorpsFao(S,b2))),reel=faoWkAplat(faoMeshFromBodyCached(b2));
     const n=x=>x?JSON.stringify(x).length:0;
     A(C&&n(C.bas)===n(ref)&&n(C.bas)!==n(reel),'4 : maillage envoyé aux workers = celui de la copie ('+n(C&&C.bas)+' / '+n(ref)+', vraie pièce '+n(reel)+')');}
    // ── 6. V1.6.0 : deux cases (Fred : « une pour les Perçages et une autre pour les chanfreins ») — perçage Ø5 ici
    {const fpPC=faoSetupFp(S);delete S.sansDetails;
     S.sansPercages=true;const vP=faoCorpsFao(S,b2),RP=faoSdResume(S),fpP=faoSetupFp(S);
     A(vP!==b2&&Math.abs(vol(vP.shape)-11980)<0.01&&RP.trous===1&&RP.chanfreins===0,'6a : sans les perçages seulement : chanfrein gardé, trou bouché ('+(vP.shape?vol(vP.shape).toFixed(2):'?')+' mm³, attendu 11980)');
     delete S.sansPercages;S.sansChanfreins=true;const vC=faoCorpsFao(S,b2),RC=faoSdResume(S),fpC=faoSetupFp(S);
     const attC=12000-Math.PI*6.25*10;
     A(vC!==b2&&Math.abs(vol(vC.shape)-attC)<0.05&&RC.trous===0&&RC.chanfreins===1,'6b : sans les chanfreins seulement : trou gardé ('+(vC.shape?vol(vC.shape).toFixed(2):'?')+' mm³, attendu '+attC.toFixed(2)+')');
     S.sansPercages=true;const fpBoth=faoSetupFp(S);
     A(new Set([fpP,fpC,fpBoth]).size===3&&fpBoth===fpPC,'6c : une empreinte par réglage ; les deux cases = ancienne case unique');
     A(faoCorpsFao(S,b2)===vb,'6d : les deux cases : même copie que la case unique (pas de nouveau rejeu)');
     delete S.sansPercages;delete S.sansChanfreins;
     A(faoCorpsFao(S,b2)===b2,'6e : aucune case : la vraie pièce');
     S.sansDetails=true;}
    // ── 5. chanfrein sur une arête rentrante : de la matière en plus — la copie la garde
    doc.sketches=[{id:'sL',name:'sL',plane:'XY',origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],
      points:{a:{x:0,y:0},b:{x:40,y:0},c:{x:40,y:10},d:{x:10,y:10},e:{x:10,y:30},f:{x:0,y:30}},
      entities:[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'c'},{id:'l3',t:'line',p1:'c',p2:'d'},{id:'l4',t:'line',p1:'d',p2:'e'},{id:'l5',t:'line',p1:'e',p2:'f'},{id:'l6',t:'line',p1:'f',p2:'a'}],
      constraints:[],dims:[],seq:9,visible:false}];
    doc.features=[{id:'FL',type:'extrude',name:'L',sketchId:'sL',distance:20,op:'add',visible:true},
      {id:'CL',type:'xfillet',name:'Chanfrein rentrant',visible:true,tangent:false,droit:true,chamfer:true,cmode:'eq',
        edges:[{pos:[10,10,10],pos0:[10,10,10],r:2,len:20,seed:1}]}];
    doc.bodies=[];delete doc.activeBody;freshHard=true;occCkClear();markDirty();rebuild();
    const VL=vol(occLive.shape);
    A(VL>600*20+1,'5a : chanfrein dans le coin rentrant : il AJOUTE de la matière ('+VL.toFixed(2)+' mm³ pour 12000 sans lui)');
    const bL=bodies.find(x=>x.kind==='body'),vL=faoCorpsFao(S,bL),RL=faoSdResume(S);
    A(vL!==bL&&vol(vL.shape)>=VL-1e-3,'5b : la copie contient toute la vraie pièce ('+(vL.shape?vol(vL.shape).toFixed(2):'?')+' ≥ '+VL.toFixed(2)+')');
    A(RL.fusion,'5c : la fiche le dit (vraie pièce gardée là où le chanfrein ajoutait de la matière)');
    {const c=new occt.BRepAlgoAPI_Cut_3(occLive.shape,vL.shape);const v=vol(c.Shape());try{c.delete();}catch(e){}
     A(v<1e-3,'5d : vraie pièce − copie = vide ('+v.toExponential(2)+' mm³)');}
    // ── 7. chanfrein rentrant agrandi (2 → 4) : il ajoute plus de matière — copie et parcours périmés
    {const fpA=faoSetupFp(S);
     doc.features[1].edges[0].r=4;freshHard=true;markDirty();rebuild();
     const VL2=vol(occLive.shape),bL2=bodies.find(x=>x.kind==='body'),fpB=faoSetupFp(S),vL2=faoCorpsFao(S,bL2);
     A(VL2>VL+1,'7a : chanfrein rentrant agrandi : encore plus de matière ('+VL2.toFixed(2)+' mm³)');
     A(fpB!==fpA,'7b : l’empreinte change : les parcours calculés sur l’ancienne copie sont à régénérer');
     A(vL2!==vL&&vol(vL2.shape)>=VL2-1e-3,'7c : nouvelle copie, qui contient toute la vraie pièce ('+(vL2.shape?vol(vL2.shape).toFixed(2):'?')+' ≥ '+VL2.toFixed(2)+')');}
    // ── 8. V1.6.23 : après une modification, les simples lectures (clés, périmés, aperçu) ne refont pas la copie
    {const sF=faoSdFaire;let nF=0;faoSdFaire=function(){nF++;return sF.apply(this,arguments);};
     try{
       const fp0=faoSetupFp(S);
       doc.features[1].edges[0].r=3;freshHard=true;markDirty();rebuild();
       const b3=bodies.find(x=>x.kind==='body');nF=0;
       const fp1=faoSetupFp(S);
       const m=faoMeshLecture(S);
       A(nF===0&&!!m,'8a : lecture du maillage (clés des parcours) : la copie n’est pas refaite');
       A(fp1!==fp0,'8b : la clé des parcours suit quand même la modification (empreinte des fonctions de la copie)');
       faoSdLecture++;let r=null;try{r=faoCorpsFao(S,b3);}finally{faoSdLecture--;}
       A(r===b3&&nF===0,'8c : en lecture, le corps rendu est la vraie pièce, sans calcul');
       try{faoStaleScan();}catch(e){}
       A(nF===0,'8d : relevé des opérations périmées : pas de copie');
       const v3=faoCorpsFao(S,b3);
       A(nF===1&&v3!==b3&&!!v3.shape,'8e : premier calcul qui en a besoin : la copie est faite, une fois');
       faoSdLecture++;try{r=faoCorpsFao(S,b3);}finally{faoSdLecture--;}
       A(r===v3&&nF===1,'8f : copie à jour : servie aussi aux lectures');
       A(faoSdLecture===0,'8g : compteur de lecture remis à zéro');
     }finally{faoSdFaire=sF;}}
    return JSON.stringify(out);
  })()`;
  const o=JSON.parse(vm.runInContext(R,ctx));
  o.log.forEach(m=>console.log('  ✓ '+m));
  if(o.fails.length){o.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
