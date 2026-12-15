// V1.3.40 : STEP à plusieurs pièces inséré dans un assemblage, modifié SANS entrer dans sa pièce
// (Fred, 03/12 : « pouvoir cacher / montrer les sous-composants ou pièces et changer leur couleur »,
// « supprimer des composants inutiles », « et transparence aussi »). Noyau OCCT réel : trois boîtes
// écrites en un STEP, importées comme « pièce à assembler » ; depuis la racine (mode Placer), l'arbre
// de l'assemblage montre les pièces ; 👁, couleur, transparence et suppression visent la fonction du
// composant (annulation de l'assemblage) ; supprimées = hors arborescence et hors export STEP.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  if(typeof sandbox.btoa!=='function')sandbox.btoa=globalThis.btoa;
  if(typeof sandbox.atob!=='function')sandbox.atob=globalThis.atob;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};window.confirm=function(){return true;};confirm=window.confirm;showAll=function(){};applyView=function(){};',ctx);
  const R=String.raw`
    const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
    asmCtxDraw=function(){};asmDraw=function(){};asmFit=function(){};asmFill=function(){}; // pas de vue 3D réelle ici
    docResetEmpty();doc.name='Banc';markDirty();rebuild();
    asmEnsure();asmActivatePath([]);
    // trois boîtes dans un même STEP (trois solides : trois pièces)
    const mk=(x,dx)=>new occt.BRepPrimAPI_MakeBox_2(new occt.gp_Pnt_3(x,0,0),dx,10,10);
    const B=[mk(0,10),mk(20,5),mk(40,8)];B.forEach(b=>b.Build());
    const u8=Uint8Array.from(occWriteStep(B.map(b=>b.Shape()),'/__trois.stp','AP214',false));
    try{B.forEach(b=>b.delete());occt.FS.unlink('/__trois.stp');}catch(e){}
    asmMode='asm';
    const ok=await importAsComponent({name:'trois.step',arrayBuffer:async()=>u8.buffer});
    occt=__realOcct;occtReady=true;
    const C=asm.comps.find(c=>c.name==='trois'),f=C&&C.doc.features.find(x=>x.type==='import');
    att(ok&&f&&asm.active!==C.id,'0 : STEP importé comme composant, la racine reste active');
    // harnais : THREE factice, la table pièce ← face du maillage n'y survit pas — on la repose depuis le solide
    {const e0=importGeom.get(f.id),g=e0.mesh.geometry;g.userData=g.userData||{};
      if(!g.userData.impOcc){const O=importStepOcc(e0.brep);O.tree=importStepTree(u8,O.oc,O.nOcc);delete O.oc;g.userData.impOcc=O;}
      if(!f._mesh)f._mesh=e0.mesh;}
    const T=f&&importTreeOf(f);
    att(T&&T.o.length===3,'1 : arborescence du STEP lisible depuis l’assemblage ('+(T?T.o.length:0)+' pièces)');
    const R0=importFeatFind(f.id);
    att(R0&&R0.c===C&&R0.f===f,'2 : la fonction est retrouvée dans le document du composant');
    // arbre de l'assemblage : les pièces sous l'occurrence
    const o=asmCompOccs(C.id)[0];treeInstOpen.add(o.id);
    const L=[];treeCompContent(L,{path:[o.id],comp:C.id},C,3);
    att(L.length===3&&L.every(r=>/🧊/.test(r.html)),'3 : treeCompContent montre les 3 pièces ('+L.length+' lignes)');
    // 👁 masquer la 1re pièce : annulation de l'assemblage, image refaite
    const nU=asmUndoStack.length;
    importHideSet(f,[0],true);
    att(JSON.stringify(f.hidOcc)==='[0]'&&asmUndoStack.length===nU+1,'4 : masquer → f.hidOcc=[0], une étape d’annulation d’assemblage');
    att(asm.active!==C.id,'5 : retour à la racine après la retouche');
    importSetOccCol(f.id,[1],0x112233);
    const fc=()=>asmComp(C.id).doc.features.find(x=>x.type==='import');
    att(fc().occCol&&fc().occCol[1]===0x112233,'6 : couleur de la 2e pièce');
    importSetOccGl(f.id,[2],0.4);
    att(fc().occGl&&fc().occGl[2]===0.4,'7 : transparence de la 3e pièce (verre 0,4)');
    importSetOccGl(f.id,[2],null);
    att(!fc().occGl,'8 : transparence retirée');
    importDelSet(f.id,[1],true);
    att(JSON.stringify(fc().delOcc)==='[1]','9 : 2e pièce supprimée');
    const L2=[];treeCompContent(L2,{path:[o.id],comp:C.id},C,3);
    att(L2.filter(r=>/🧊/.test(r.html)).length===2&&L2.some(r=>/♻/.test(r.html)),'10 : arborescence sans la pièce supprimée, ligne ♻ rétablir');
    // export STEP : sans la pièce supprimée (ni la masquée)
    const e=importGeom.get(f.id);let n=-1;
    try{const sh=importVisibleShape(fc(),e.brep);const ex=new occt.TopExp_Explorer_2(sh,occt.TopAbs_ShapeEnum.TopAbs_SOLID,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);n=0;while(ex.More()){n++;ex.Next();}ex.delete();sh.delete();}catch(err){n=-2;}
    att(n===1,'11 : export STEP sans pièce supprimée ni masquée ('+n+' solide(s))');
    // V1.8.5 (Fred, MERLIN-43-000) : pièce rejouée sans être ouverte (PLAN d'assemblage) — pas d'affichage
    // (f._mesh) : les pièces supprimées restaient dans la forme projetée
    {const fz=Object.assign({},fc());delete fz._mesh;let m=-1;
      try{const sh=importVisibleShape(fz,e.brep);const ex=new occt.TopExp_Explorer_2(sh,occt.TopAbs_ShapeEnum.TopAbs_SOLID,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);m=0;while(ex.More()){m++;ex.Next();}ex.delete();sh.delete();}catch(err){m=-2;}
      att(m===1,'11b : sans affichage (pièce pas ouverte), toujours sans pièce supprimée ni masquée ('+m+' solide(s))');
      const b=new Uint8Array(32);
      att(!asmExactBOK([{id:'b1',b}])&&asmExactBOK([{id:'b1',b,ev:ASM_EXACTB_V}]),'11c : formes exactes gardées avant V1.8.5 refusées (rejouées)');}
    // annuler / rétablir
    asmUndo();
    att(!fc().delOcc,'12 : Ctrl+Z rend la pièce supprimée');
    asmRedo();
    att(JSON.stringify(fc().delOcc)==='[1]','13 : Ctrl+Y la resupprime');
    importDelSet(f.id,null,false);
    att(!fc().delOcc,'14 : « rétablir » rend toutes les pièces');
    // la clé d'image change avec les retouches (image d'assemblage refaite à l'ouverture)
    const k1=asmCacheKey(asmComp(C.id).doc);importDelSet(f.id,[0],true);const k2=asmCacheKey(asmComp(C.id).doc);
    att(k1&&k2&&k1!==k2,'15 : la clé d’image du composant suit les suppressions');
    // V1.3.41 : arêtes et faces exactes d'un STEP resté tel quel lues UNE fois (gardées avec son solide) —
    // chaque rejeu de la pièce STEP ouverte les relisait (5,8 s sur le STEP de Fred)
    {const brep=occShapeCopy(importGeom.get(f.id).brep),lsh=asmSkLiveShapes,nsa=nomsSurAretes,ofa=occFaceRefAny;let nA=0,nF=0;
      asmSkLiveShapes=()=>[brep];
      nomsSurAretes=function(){nA++;return nsa.apply(this,arguments);};occFaceRefAny=function(){nF++;return ofa.apply(this,arguments);};
      let e1,f1,e2,f2,nA1,nF1;
      try{e1=asmSkCaptureEdges();f1=asmSkCaptureFaces();nA1=nA;nF1=nF;e2=asmSkCaptureEdges();f2=asmSkCaptureFaces();}
      finally{asmSkLiveShapes=lsh;nomsSurAretes=nsa;occFaceRefAny=ofa;try{brep.delete();}catch(e){}}
      att(e1&&e1.length===36&&f1&&f1.length===18&&nA1===1&&nF1===18,'17 : 1re capture : 36 arêtes, 18 faces lues ('+(e1&&e1.length)+', '+(f1&&f1.length)+' ; lectures '+nA1+' / '+nF1+')');
      att(nA===nA1&&nF===nF1&&JSON.stringify(e2)===JSON.stringify(e1)&&JSON.stringify(f2)===JSON.stringify(f1),'18 : 2e capture identique, sans relecture ('+(nA-nA1)+' / '+(nF-nF1)+')');}
    // V1.3.43 : arêtes classées, arêtes et faces exactes rangées sur le poste avec la source du STEP,
    // relues à la réouverture (11 s + 6 s sur le STEP de Fred à chaque ouverture du fichier)
    {const mem=new Map(),gI=idbGet,sI=idbSet;idbGet=async k=>mem.get(k);idbSet=async(k,v)=>{mem.set(k,v);};
      try{
        const e0=importGeom.get(f.id);
        att(e0.srcKey===f.src.key,'19 : la source du STEP est notée sur sa géométrie');
        const brep=occShapeCopy(e0.brep),e1={srcKey:e0.srcKey,brep,edges:undefined};
        const E=e0.edges;importEdgesSave(e0);await new Promise(r=>setTimeout(r,0));
        const ok=await importEdgesLoad(e1);
        att(ok&&e1.edges&&E&&e1.edges.length===E.length&&JSON.stringify(e1.edges[0])===JSON.stringify(E[0]),'20 : arêtes classées rangées puis relues sans calcul ('+(E&&E.length)+')');
        const lsh=asmSkLiveShapes;asmSkLiveShapes=()=>[e0.brep];asmSkMemo.delete(e0.brep);
        let r1,f1;try{r1=asmSkCaptureEdges();f1=asmSkCaptureFaces();}finally{asmSkLiveShapes=lsh;}
        await new Promise(r=>setTimeout(r,0));
        const nsa=nomsSurAretes,ofa=occFaceRefAny;let n=0;nomsSurAretes=function(){n++;return nsa.apply(this,arguments);};occFaceRefAny=function(){n++;return ofa.apply(this,arguments);};
        let r2,f2;
        try{await importSkLoad(e1);asmSkLiveShapes=()=>[brep];r2=asmSkCaptureEdges();f2=asmSkCaptureFaces();}
        finally{asmSkLiveShapes=lsh;nomsSurAretes=nsa;occFaceRefAny=ofa;try{brep.delete();}catch(err){}}
        att(n===0&&JSON.stringify(r2)===JSON.stringify(r1)&&JSON.stringify(f2)===JSON.stringify(f1),'21 : arêtes et faces exactes relues du poste pour un solide neuf ('+n+' lecture(s))');
      }finally{idbGet=gI;idbSet=sI;}}
    // signature d'un composant fait seulement de STEP : arêtes et faces exactes reprises de son image
    asmMode='part';asmActivatePath([o.id]);
    const sg=asmImpSig();
    att(typeof sg==='string'&&sg.indexOf(f.src.key)>0,'22 : signature d’un composant STEP seul');
    asmActivatePath([]);asmMode='asm';
    att(asmImpSig()===null,'23 : pas de signature pour une pièce dessinée (racine)');
    // enregistré avec le composant
    const s=asmSerial();const cs=s&&s.comps.find(c=>c.id===C.id);
    const sf=cs&&cs.doc&&JSON.parse(JSON.stringify(cs.doc)).features.find(x=>x.type==='import');
    att(sf&&JSON.stringify(sf.delOcc)==='[0]'&&sf.occCol&&sf.occCol[1]===0x112233,'16 : suppressions et couleurs enregistrées avec l’assemblage');
    return {ATT,OK};
  `;
  const o=await vm.runInContext('(async function(){'+R+'})()',ctx);
  console.log('=== V1.3.40 : STEP inséré, modifié depuis l’assemblage ===');
  o.OK.forEach(m=>console.log('  ✓ '+m));
  o.ATT.forEach(m=>console.log('  ✗ '+m));
  console.log(o.ATT.length?'ÉCHEC : '+o.ATT.length:'OK');
  process.exit(o.ATT.length?1:0);
})().catch(e=>{console.log('  ✗ exception : '+(e&&e.stack||e));process.exit(1);});
