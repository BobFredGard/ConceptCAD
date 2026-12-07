// V1.6.26 (Fred, 07/12/2026, MERLIN-44-000 : « après avoir enlevé la pièce 003 son repère persiste »,
// « il a fallu fermer puis réouvrir l'assemblage pour qu'il disparaisse »).
// Retirer une occurrence PENDANT qu'on édite sa pièce : son composant était purgé avant qu'on en sorte ;
// asmSync ne trouvait plus le composant actif et donnait le document courant (celui de la pièce retirée)
// à la racine. Le contenu de l'assemblage était remplacé par celui de la pièce : elle restait affichée,
// repères compris, et un enregistrement aurait écrit la pièce à la place de l'assemblage.
// Ici : on remonte au porteur avant de retirer ; la racine garde son document ; Ctrl+Z rend la pièce.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
const R=String.raw`
  const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
  confirm=function(){return true;};
  const FR=(id,name)=>({id,kind:'frame',how:'zx',name,refs:[],p:{},at:null,visible:true,fr:{o:[1,2,3],x:[1,0,0],y:[0,1,0],z:[0,0,1]},st:'ok',msg:''});
  docResetEmpty();doc.name='MERLIN-44-000';
  asmEnsure();
  const Rt=asmRoot(),docRacine=doc;
  const na=asmNewComp('MERLIN-44-001');const nb=asmNewComp('MERLIN-44-003');
  const B=nb.comp,oB=nb.occ;
  // la pièce 003 porte un repère de construction
  asmActivatePath([oB.id]);
  att(doc===B.doc&&asm.active===B.id,'on édite la pièce 003');
  doc.cgeo.push(FR('f3','Repère de 003'));
  const doc003=doc;
  // on la retire pendant qu'on est dedans
  asmDeleteOcc(oB.id);
  att(!asm.comps.some(c=>c.id===B.id),'le composant 003, sans occurrence, est parti');
  att(asm.active===Rt.id&&asm.path.length===0,'on est remonté à l’assemblage');
  att(doc===docRacine,'le document courant est celui de l’assemblage');
  att(asmRoot().doc===docRacine&&asmRoot().doc!==doc003,'la racine garde SON document (pas celui de la pièce retirée)');
  att((asmRoot().doc.cgeo||[]).length===0&&asmRoot().doc.name==='MERLIN-44-000','ni le repère ni le nom de 003 dans l’assemblage');
  att(Rt.occ.length===1&&asmComp(Rt.occ[0].comp).name==='MERLIN-44-001','l’autre pièce est toujours là');
  // fichier : l'assemblage enregistré n'est pas la pièce
  const js=JSON.parse(serialise(false));
  att(js.name==='MERLIN-44-000'&&!(js.cgeo||[]).length,'enregistrement : c’est bien l’assemblage');
  // annuler rend la pièce, avec son repère
  asmUndo();
  const B2=asm.comps.find(c=>c.name==='MERLIN-44-003');
  att(!!B2&&(B2.doc.cgeo||[]).some(k=>k.id==='f3'),'Ctrl+Z : la pièce 003 revient avec son repère');
  // retirer depuis l'assemblage (cas ordinaire) : inchangé
  asmActivatePath([]);
  const oB2=asmRoot().occ.find(o=>o.comp===B2.id);
  asmDeleteOcc(oB2.id);
  att(doc===asmRoot().doc&&!asm.comps.some(c=>c.name==='MERLIN-44-003')&&(doc.cgeo||[]).length===0,'retrait depuis l’assemblage : comme avant');
  // filet : composant actif purgé par une autre voie → la racine reprend son document
  const nc=asmNewComp('MERLIN-44-002');asmActivatePath([nc.occ.id]);
  const docC=doc;asmRoot().occ=asmRoot().occ.filter(o=>o.id!==nc.occ.id);asmPurge();
  att(asm.active===asmRoot().id&&doc===asmRoot().doc&&doc!==docC,'purge du composant actif : retour à la racine, avec son document');
  return {ATT,OK};
`;
const o=vm.runInContext('(function(){'+R+'})()',ctx);
console.log('=== V1.6.26 : retirer la pièce qu’on édite — l’assemblage garde son contenu ===');
o.OK.forEach(m=>console.log('  ✓ '+m));
o.ATT.forEach(m=>console.log('  ✗ '+m));
console.log(o.ATT.length?'ÉCHEC : '+o.ATT.length:'OK');
process.exit(o.ATT.length?1:0);
