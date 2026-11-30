// V1.3.8 : ordre des composants dans l'arbre d'assemblage (48-assemblage-ordre) — tri par nom, glisser,
// dossier 🔩 Normalisés. Fred (30/11) : « déplacer un composant … lui et ses relations associées […]
// dans un but de grouper par nom » ; « Tri+glisser et un dossier pour tout ce qui est composants dits
// "Normalisés" » ; « si cela impacte la time line aussi ? » → non : positions, relations et timeline intactes.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=`
    const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
    confirm=function(){return true;};alert=function(){};
    const FR=(id,name,fr)=>({id,kind:'frame',how:'zx',name,refs:[],p:{},at:null,visible:true,fr,st:'ok',msg:''});
    const near=(a,b)=>a.every((v,i)=>Math.abs(v-b[i])<1e-6);
    docResetEmpty();doc.name='MERLIN-39-000';asmEnsure();
    const Rt=asmRoot();
    const nA=asmNewComp('MERLIN-39-010'),A=nA.comp,oA=nA.occ;
    const nV=asmNewComp('Vis M6'),V=nV.comp,oV=nV.occ;V.doc.std={fam:'vis',d:6};
    const nB=asmNewComp('MERLIN-39-002'),B=nB.comp,oB=nB.occ;
    asmActivatePath([oA.id]);doc.cgeo.push(FR('fa2','Repère A2',{o:[10,0,0],x:[1,0,0],y:[0,0,1],z:[0,-1,0]}));
    asmActivatePath([oB.id]);doc.cgeo.push(FR('fb','Repère B',{o:[0,0,5],x:[1,0,0],y:[0,1,0],z:[0,0,1]}));
    asmActivatePath([]);
    // B (relation) s'appuie sur A, placé AVANT lui dans la liste
    oB.align={src:{path:[],cg:'fb'},dst:{path:[oA.id],cg:'fa2'},flip:false,rz:0,off:[0,0,0]};
    asmResolve();asmNotify();
    const W=()=>asmCompose(oB.fr,asmRelFrame(oB.comp,{path:[],cg:'fb'})).o;
    att(near(W(),[10,0,0]),'0 : B posé sur A');
    const noms=()=>Rt.occ.map(o=>o.name).join(' | ');
    const ordre0=noms(),hist0=JSON.stringify(Rt.hist.map(s=>s.key));
    // 1. tri par nom
    asmUndoStack.length=0;
    att(asmSortOcc()===1,'1 : tri : la racine change d’ordre');
    att(noms()==='MERLIN-39-002:1 | MERLIN-39-010:1 | Vis M6:1','2 : rangés par nom, numéros dans l’ordre ('+noms()+')');
    att(JSON.stringify(Rt.hist.map(s=>s.key))===hist0,'3 : timeline inchangée');
    asmResolve();
    att(near(W(),[10,0,0])&&oB.st==='ok','4 : relation intacte, B toujours sur A');
    // A bouge : B (maintenant AVANT A dans la liste) le suit quand même
    oA.fr={o:[0,50,0],x:[1,0,0],y:[0,1,0],z:[0,0,1]};asmResolve();
    att(near(W(),[10,50,0]),'5 : A déplacé : B suit (placement selon les dépendances, pas selon l’ordre)');
    att(asmUndoStack.length===1&&/tri/.test(asmUndoStack[0].label),'6 : une étape d’annulation');
    att(asmSortOcc()===0,'7 : déjà rangés : rien à faire');
    asmNotify();const hist1=JSON.stringify(Rt.hist.map(s=>s.key)); // + l’étape « déplacement » de A (geste de l’étape 5)
    // 2. glisser : la vis avant MERLIN-39-002, puis MERLIN-39-002 vers le bas (après la vis… puis après 010)
    att(asmOccMove([oV.id],oB.id,false)&&noms()==='Vis M6:1 | MERLIN-39-002:1 | MERLIN-39-010:1','8 : glisser la vis avant 002 ('+noms()+')');
    const dB=treeDropOcc([oA.id]);
    att(dB.accept(treeDragOcc([oB.id])),'9 : dépôt accepté entre frères');
    dB.fn(treeDragOcc([oB.id]));
    att(noms()==='Vis M6:1 | MERLIN-39-010:1 | MERLIN-39-002:1','10 : glissé vers le bas : après la cible ('+noms()+')');
    treeDropOcc([oV.id]).fn(treeDragOcc([oB.id]));
    att(noms()==='MERLIN-39-002:1 | Vis M6:1 | MERLIN-39-010:1','11 : glissé vers le haut : avant la cible ('+noms()+')');
    att(JSON.stringify(Rt.hist.map(s=>s.key))===hist1,'12 : timeline toujours inchangée après les glisser');
    att(!treeDropOcc([oA.id]).accept({kind:'occ',ids:['x'],owner:'autre'}),'13 : pas de dépôt depuis un autre porteur');
    // 3. annuler
    asmUndo();asmUndo();asmUndo();asmUndo();
    att(noms()===ordre0,'14 : Ctrl+Z : ordre d’origine ('+noms()+')');
    // 4. composant lié : son contenu ne se réordonne pas (son fichier ne change pas pour ça)
    Rt.link={rel:'x'};att(treeDragOcc([oA.id])===null&&!asmOccMove([oV.id],oA.id,false),'15 : porteur lié : pas de glisser');delete Rt.link;
    // 5. fichier ancien sans timeline : construite AVANT le tri, dans l'ordre d'origine
    delete Rt.hist;asmSortOcc();
    att(Rt.hist.filter(s=>s.k==='ins').map(s=>asmOcc(s.occ).name).join(' | ')===ordre0,'16 : timeline d’un fichier ancien : ordre d’origine gardé');
    // 6. arbre : bouton A→Z, glisser sur les lignes, dossier Normalisés
    asmTreeOpen=true;treeStdOpen=new Set();
    let L=[];treeComps(L,null);
    const html=L.map(r=>r.html||'');
    att(html.some(h=>/class="srt/.test(h)&&/A→Z/.test(h)),'17 : bouton A→Z sur la ligne Composants');
    att(html.some(h=>/🔩/.test(h)&&/Normalisés/.test(h)&&/\\(1\\)/.test(h)),'18 : dossier 🔩 Normalisés (1)');
    att(!html.some(h=>/Vis M6:1/.test(h)),'19 : dossier replié : la vis n’est pas listée');
    const iS=html.findIndex(h=>/Normalisés/.test(h)),iA=html.findIndex(h=>/MERLIN-39-010:1/.test(h));
    att(iS>iA&&iA>0,'20 : dossier en fin de liste');
    att(L.filter(r=>r.drag&&r.drag.kind==='occ').length===2,'21 : lignes de composants glissables');
    treeStdOpen.add('/#std');L=[];treeComps(L,null);
    const rV=L.find(r=>/Vis M6:1/.test(r.html||''));
    const lS=L.find(r=>/Normalisés/.test(r.html||''));
    att(rV&&lS&&rV.lvl===lS.lvl+1,'22 : déplié : la vis sous le dossier');
    // sélection dans le dossier : il s'ouvre de lui-même
    treeStdOpen=new Set();asmSelId=oV.id;L=[];treeComps(L,null);
    att(L.some(r=>/Vis M6:1/.test(r.html||'')),'23 : vis sélectionnée : dossier ouvert');
    asmSelId=null;
    // le fichier garde l'ordre
    const o=JSON.parse(serialise());
    att((o.asm||o.doc&&o.doc.asm).comps.find(c=>c.id===Rt.id).occ.map(q=>q.name).join(' | ')===noms(),'24 : ordre enregistré dans le fichier');
    return {ATT,OK};
  `;
  const o=await vm.runInContext('(async function(){'+R+'})()',ctx);
  console.log('=== V1.3.8 : ordre des composants dans l’arbre ===');
  o.OK.forEach(m=>console.log('  ✓ '+m));
  if(o.ATT.length){o.ATT.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.ATT.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
