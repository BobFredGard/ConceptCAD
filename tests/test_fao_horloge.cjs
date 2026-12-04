// FAO — V1.5.2 (Fred, 04/12 : « Ajouter une horloge à la place du triangle rouge sur l'opération
// en cours de régénération ») : une opération dont le parcours se calcule (faoRegenCours) montre
// une horloge (.fao-horloge) au lieu du ⚠, dans l'arbre et dans sa fiche ; les autres gardent le ⚠.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const out=vm.runInContext(`(function(){
    const P=[]; const A=(ok,m)=>P.push((ok?'OK   ':'ECHEC')+' : '+m);
    const renderTree=function(){ const t=document.getElementById('faoTree'); if(t&&t.children)t.children.length=0; faoRenderTree(); };
    const walk=function(node,fn){ if(!node)return; fn(node); if(node.children)node.children.forEach(function(c){ walk(c,fn); }); };
    const count=function(root,cls){ let n=0; walk(root,function(x){ if(x.className===cls)n++; }); return n; };
    const s=faoDefaultSetup();
    s.stock={x0:0,y0:0,z0:0,x1:100,y1:80,z1:25};
    s.tools=[{id:'T1',num:1,name:'Fraise D10',kind:'flat',d:10,cornerR:0,flutes:2,vc:250,fz:0.06}];
    s.ops=[{id:'opA',on:true,toolId:'T1',type:'facing',z:25,ae:6},
           {id:'opB',on:true,toolId:'T1',type:'facing',z:24,ae:6}];
    doc.fao={setups:[s],activeSetupId:s.id};
    faoRoot();
    s.ops[0].stale=true; s.ops[1].stale=true;
    renderTree();
    const tree=document.getElementById('faoTree');
    A(count(tree,'stalei')===2&&count(tree,'stalei fao-horloge')===0,'deux opérations à régénérer : deux triangles, aucune horloge');
    faoRegenCours.add(s.ops[0]);
    renderTree();
    A(count(tree,'stalei')===1&&count(tree,'stalei fao-horloge')===1,'opération en calcul : horloge à la place de son triangle, l’autre garde le sien');
    let h=null; walk(tree,function(x){ if(x.className==='stalei fao-horloge')h=x; });
    A(!!h&&String(h.textContent).codePointAt(0)===0x1F550,'horloge : cadran '+(h?h.textContent:'absent'));
    const c=faoOpCardElement(s,s.ops[0],0);
    A(count(c,'stalei fao-horloge')===1,'fiche de l’opération en calcul : horloge');
    s.ops[0].stale=false; renderTree();
    A(count(tree,'stalei fao-horloge')===1,'triangle déjà retiré (⚠ d’une ligne) : horloge quand même');
    faoRegenCours.delete(s.ops[0]); renderTree();
    A(count(tree,'stalei fao-horloge')===0&&count(tree,'stalei')===1,'calcul fini : plus d’horloge');
    faoRegenCours.add(s.ops[1]); faoRegenEnd(); renderTree();
    A(faoRegenCours.size===0,'fin de « Tout régénérer » : aucune horloge oubliée');
    return P;
  })()`,ctx);
  let ko=0;
  out.forEach(function(l){ console.log('  '+(l.indexOf('OK')===0?'✓':'✗')+' '+l.slice(7)); if(l.indexOf('ECHEC')===0)ko++; });
  if(ko){ console.log('\n'+ko+' ECHEC(S)'); process.exit(1); }
  console.log('\nTOUT EST CONFORME');
})().catch(e=>{console.error('FATAL',e);process.exit(1);});
