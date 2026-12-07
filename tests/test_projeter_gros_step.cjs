// V1.6.25 (Fred, 07/12/2026, MERLIN-44-000 : « dans l'assemblage, la pièce 002 ouverte, une esquisse en cours,
// impossible de projeter une arête du STEP » ; « dès que je mets une contrainte entre ces 2 faces, ça lague »).
// 1. La capture d'un composant s'arrête à 8 000 arêtes (nha5289602_asm : 56 575). La suite est lue à la demande
//    sur le solide du STEP d'origine, déplacée comme le corps, sans doubler les arêtes déjà capturées.
// 2. Trois passes de recalage qui ne suffisent pas : la relance automatique attend le prochain geste.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
const R=String.raw`
  const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
  const sHas=occHas,sStale=asmExtStale,sSnaps=asmBuildSnapshots,sRes=asmResolve,sAsm=asm,sT=setTimeout;
  try{
    occHas=function(){return true;};
    // STEP d'origine : 3 arêtes dans la capture (la tête), 9 000 de plus dans le solide
    const brep={faux:1},tout=[];
    for(let i=0;i<9003;i++)tout.push({pts:[[i,0,0],[i,1,0]],mid:[i,0.5,0],nom:'a'+i,fc:[i%7]});
    asmSkMemoOf(brep).e={k:0,E:tout};
    importGeom.set('im1',{brep});
    const doc1={bodies:[{id:'b1',name:'Corps 1'}],features:[
      {id:'im1',type:'import',visible:true,body:'b1',src:{fmt:'step'}},
      {id:'bm1',type:'bmove',visible:true,body:'b1',steps:[{k:'t',v:[0,0,10]}]},
      {id:'ho1',type:'hole',visible:true,body:'b1'}],sketches:[]};
    const tete=[];for(let i=0;i<8000;i++)tete.push({pts:[[i,0,10],[i,1,10]],mid:[i,0.5,10],nom:'a'+i,fc:[1]});
    tete.alias={x:1};
    const c={id:'cp1',name:'STEP',doc:doc1,_snap:{pedges:tete}};
    const A=asmSkPedges(c);
    att(A.length===9003,'capture pleine (8 000) + suite du STEP d’origine : '+A.length+' arêtes offertes');
    att(A[0]===tete[0]&&A.alias===tete.alias,'la capture reste en tête, telle quelle');
    const q=A[9002];att(q&&q.mid[0]===9002&&q.mid[2]===10&&q.pts[1][2]===10&&q.nom==='a9002','suite déplacée comme le corps (Déplacer +10 en Z), nom gardé');
    att(new Set(A.map(e=>e.mid.join(','))).size===A.length,'aucune arête en double');
    att(asmSkPedges(c)===A,'même capture : même liste (rien de relu)');
    // petite pièce : rien de plus
    const p={id:'cp2',name:'P',doc:doc1,_snap:{pedges:tete.slice(0,50)}};
    att(asmSkPedges(p)===p._snap.pedges,'capture sous le plafond : inchangée');
    // solide du STEP pas encore relu : la capture seule, et on réessaie plus tard
    importGeom.delete('im1');
    const c2={id:'cp3',name:'S2',doc:doc1,_snap:{pedges:tete}};
    att(asmSkPedges(c2)===tete&&!c2._snap._tout,'solide pas encore relu : capture seule, non figée');
    importGeom.set('im1',{brep});
    att(asmSkPedges(c2).length===9003,'… puis la suite dès qu’il est là');
    // corps du STEP caché : pas de suite
    const c3={id:'cp4',name:'S3',doc:Object.assign({},doc1,{bodyVis:{b1:false}}),_snap:{pedges:tete}};
    att(asmSkPedges(c3)===tete,'corps du STEP caché : pas de suite');
    importGeom.delete('im1');

    // 2. ronde sans fin : arrêt après trois passes, reprise au geste suivant
    const K={id:'k1',name:'MERLIN-44-003',doc:{cgeo:[],features:[],sketches:[]}};
    asm={comps:[K],active:'x',path:[]};
    let passes=0,poses=0;
    asmExtStale=function(){return [K];};asmBuildSnapshots=function(){passes++;};asmResolve=function(){return false;};
    setTimeout=function(f,ms){poses++;return 0;};
    asmExtRonde=null;
    asmExtSync();
    att(passes===3&&asmExtRonde&&asmExtRonde.noms[0]==='MERLIN-44-003','trois passes sans stabilité : ronde notée (« MERLIN-44-003 »)');
    poses=0;asmExtSyncSoon();
    att(poses===0,'pas de relance automatique ensuite');
    asmExtGeste++;asmExtSyncSoon();
    att(poses===1&&asmExtRonde===null,'nouveau geste de l’utilisateur : la relance reprend');
  }finally{occHas=sHas;asmExtStale=sStale;asmBuildSnapshots=sSnaps;asmResolve=sRes;asm=sAsm;setTimeout=sT;asmExtRonde=null;}
  return {ATT,OK};
`;
const o=vm.runInContext('(function(){'+R+'})()',ctx);
console.log('=== V1.6.25 : projeter une arête d’un gros STEP au-delà de 8 000 — ronde de recalage arrêtée ===');
o.OK.forEach(m=>console.log('  ✓ '+m));
o.ATT.forEach(m=>console.log('  ✗ '+m));
console.log(o.ATT.length?'ÉCHEC : '+o.ATT.length:'OK');
process.exit(o.ATT.length?1:0);
