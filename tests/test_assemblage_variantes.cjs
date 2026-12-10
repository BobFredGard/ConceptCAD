// V1.7.30 : variantes d'affichage d'un assemblage (Fred, 09/12 : « dans la variante 1, la 1ère créée,
// je puisse cacher / voir ce qui m'intéresse, et dans la Variante 2, voir ce qui m'intéresse et pouvoir
// choisir la Variante dans la MEP ! » — « par défaut, Variante 1 »). 48-assemblage-variantes.js :
// Variante 1 d'office, nouvelle variante = copie, bascule = yeux de l'arbre, Ctrl+Z, fichier ;
// PLAN : asmPlanAvec (instances, signature, nomenclature) selon la variante de la vue.
// Modèle seul, sans noyau.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=`(async()=>{
    const ATT=[];const att=(ok,msg)=>{if(!ok)ATT.push(msg);};
    confirm=function(){return true;};
    docResetEmpty();doc.name='Banc';
    asmEnsure();
    const Rt=asmRoot();
    const A=asmNewComp('Bâti'),B=asmNewComp('Roue'),C=asmNewComp('Capot');
    asmActivatePath([]);
    const vis=()=>Rt.occ.map(o=>o.visible!==false?1:0).join('');
    // ── Variante 1 d'office ──
    const V=asmVarsOf();
    att(V&&V.list.length===1&&V.list[0].name==='Variante 1'&&V.active===V.list[0].id,'Variante 1 d office');
    att(JSON.parse(serialise(false)).asm.vars===undefined,'Variante 1 seule : rien de plus dans le fichier');
    // Variante 1 : Capot caché
    C.occ.visible=false;
    att(vis()==='110','V1 : Capot caché');
    // ── Variante 2 : copie, puis Bâti caché et Capot montré ──
    const v2=asmVarNew('Sans bâti');
    att(v2&&asmVarsOf().active===v2.id&&vis()==='110','nouvelle variante : copie de l affichage, active');
    A.occ.visible=false;C.occ.visible=true;
    att(vis()==='011','V2 : Bâti caché, Capot montré');
    // ── bascule ──
    const v1=asmVarsOf().list[0];
    att(asmVarActivate(v1.id)===true&&vis()==='110','retour à V1 : Capot caché ('+vis()+')');
    att(asmVarActivate(v2.id)===true&&vis()==='011','retour à V2 : sa liste gardée ('+vis()+')');
    asmUndo();
    att(asmVarsOf().active===v1.id&&vis()==='110','Ctrl+Z : V1 de nouveau ('+vis()+')');
    asmRedo();
    att(asmVarsOf().active===v2.id&&vis()==='011','Ctrl+Y : V2 de nouveau ('+vis()+')');
    // ── PLAN : instances selon la variante, sans toucher l'arbre ──
    const ids=()=>asmPlanInstances().map(i=>i.comp===A.comp.id?'A':i.comp===B.comp.id?'B':'C').sort().join('');
    att(ids()==='BC','PLAN sans variante : l active (V2)');
    att(asmPlanAvec(v1.id,ids)==='AB','PLAN avec V1 : Bâti + Roue');
    att(asmPlanAvec(v2.id,ids)==='BC','PLAN avec V2 (active) : état vivant');
    att(asmPlanAvec('inconnue',ids)==='BC','variante inconnue : l active');
    att(vis()==='011','PLAN : l arbre n a pas bougé');
    att(asmPlanAvec(v1.id,asmPlanSig)!==asmPlanAvec(v2.id,asmPlanSig),'signatures différentes par variante (vues recalculées)');
    const bom=vid=>asmPlanAvec(vid,()=>asmBomRows('all')).map(r=>r.name).sort().join(',');
    att(bom(v1.id)==='Bâti,Roue'&&bom(v2.id)==='Capot,Roue','nomenclature selon la variante ('+bom(v1.id)+' / '+bom(v2.id)+')');
    // ── fichier ──
    const js=serialise(false),o=JSON.parse(js);
    const sv=o.asm.vars;
    att(sv&&sv.list.length===2&&sv.active===v2.id,'variantes écrites (2, V2 active)');
    att(sv&&sv.list[0].hide.join()===C.occ.id&&sv.list[1].hide.join()===A.occ.id,'listes de chaque variante écrites');
    await deserialise(js,{rebuild:false});
    const W=asmVarsOf();
    att(W.list.length===2&&W.active===v2.id&&W.list[1].name==='Sans bâti','ouverture : variantes relues');
    const Rt2=asmRoot(),vis2=()=>Rt2.occ.map(o=>o.visible!==false?1:0).join('');
    att(vis2()==='011','ouverture : affichage de la variante active');
    att(asmVarActivate(v1.id)===true&&vis2()==='110','ouverture : bascule sur V1');
    // ── renommer, supprimer ──
    att(asmVarRename(v1.id,'Complète')===true&&asmVarById(v1.id).name==='Complète','renommer');
    att(asmVarDelete(v1.id)===true&&asmVarsOf().list.length===1&&asmVarsOf().active===v2.id&&vis2()==='011','supprimer l active : bascule sur l autre ('+vis2()+')');
    att(asmVarDelete(v2.id)===false,'la dernière variante reste');
    asmUndo();
    att(asmVarsOf().list.length===2&&asmVarsOf().active===v1.id&&vis2()==='110','Ctrl+Z : variante supprimée rendue ('+vis2()+')');
    // ── arbre : ligne « 🗂 Variante » ──
    const t=document.createElement('div');asmVarTreeRow(t);
    const row=t.children[0],sel=row&&Array.from(row.children||[]).find(e=>String(e.tagName).toLowerCase()==='select');
    att(row&&row.id==='asmVarTree'&&sel&&sel.children.length===2,'arbre : sélecteur des 2 variantes');
    return ATT;
  })()`;
  let att;
  try{att=await vm.runInContext(R,ctx);}catch(e){console.log('ERREUR',e&&e.stack||e);process.exit(1);}
  if(att.length){console.log('ÉCHEC test_assemblage_variantes :\n - '+att.join('\n - '));process.exit(1);}
  console.log('OK test_assemblage_variantes');
})();
