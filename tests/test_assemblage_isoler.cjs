// 🎯 Isoler un composant d'assemblage (Fred, 30/11 : « Il faut l'ajouter au menu contextuel sous
// le choix matériau ») : asmIsolate (47) ne garde visible que l'instance choisie (ancêtres compris,
// contenu intact), annulable ; « 👁 Tout afficher » (asmShowAllOcc) réaffiche tout ; la fenêtre du
// clic droit (rdLookIsoRow, 98-rendu-apparence) propose les deux boutons sous le matériau.
// Modèle seul, sans noyau.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=`
    const ATT=[];const att=(ok,msg)=>{if(!ok)ATT.push(msg);};
    confirm=function(){return true;};
    docResetEmpty();doc.name='Banc';
    asmEnsure();
    const Rt=asmRoot();
    const A=asmNewComp('Bâti'),B=asmNewComp('Roue'),C=asmNewComp('Capot');
    // Roue contient deux sous-composants : Moyeu et Jante (Jante masquée exprès)
    asmActivatePath([B.occ.id]);
    const M=asmNewComp('Moyeu'),J=asmNewComp('Jante');J.occ.visible=false;
    asmActivatePath([]);
    const vis=()=>Rt.occ.map(o=>o.visible!==false).join(',')+'|'+B.comp.occ.map(o=>o.visible!==false).join(',');
    att(vis()==='true,true,true|true,false','départ : tout visible sauf la Jante ('+vis()+')');
    att(asmHiddenCount()===1,'départ : 1 occurrence masquée ('+asmHiddenCount()+')');
    // isoler le Moyeu (dans la Roue) : Bâti et Capot masqués, Roue gardée, Jante masquée
    att(asmIsolate([B.occ.id,M.occ.id])===true,'asmIsolate rend true');
    att(vis()==='false,true,false|true,false','Moyeu isolé : seuls Roue et Moyeu restent ('+vis()+')');
    // isoler la Roue : son contenu n'est pas touché (la Jante reste masquée)
    asmUndo();
    att(vis()==='true,true,true|true,false','Ctrl+Z : visibilités d avant ('+vis()+')');
    asmIsolate([B.occ.id]);
    att(vis()==='false,true,false|true,false','Roue isolée : contenu intact ('+vis()+')');
    // tout afficher
    att(asmShowAllOcc()===true&&vis()==='true,true,true|true,true','Tout afficher : tout réapparaît ('+vis()+')');
    att(asmShowAllOcc()===false,'Tout afficher sans rien de masqué : rien à faire');
    asmUndo();
    att(vis()==='false,true,false|true,false','Ctrl+Z après Tout afficher ('+vis()+')');
    // chemins refusés
    att(asmIsolate([])===false&&asmIsolate(['inconnu'])===false&&asmIsolate(null)===false,'chemin vide ou inconnu : refusé');
    // enregistré avec l'assemblage
    const js=JSON.parse(serialise(false));
    const cap=js.asm&&js.asm.comps.find(c=>c.id===Rt.id).occ.find(o=>o.id===C.occ.id);
    att(cap&&cap.visible===false,'masquage enregistré dans le fichier');
    // fenêtre du clic droit : boutons sous le matériau
    const el=(tag,cls,txt)=>{const d=document.createElement(tag);if(cls)d.className=cls;if(txt!=null)d.textContent=txt;return d;};
    const p=document.createElement('div');
    rdLookIsoRow(p,{occ:C.occ.id,bid:'b1',comp:C.comp.id,path:[C.occ.id]},el);
    const row=p.children[0],btn=row&&row.children||[];
    att(row&&/rlIso/.test(row.className)&&btn.length===2&&btn[0].textContent==='🎯 Isoler'&&btn[1].textContent==='👁 Tout afficher',
      'fenêtre : 🎯 Isoler + 👁 Tout afficher ('+btn.map(b=>b.textContent).join(' / ')+')');
    btn[0].onclick();
    att(vis()==='false,false,true|true,false','clic sur 🎯 Isoler : Capot seul ('+vis()+')');
    const p2=document.createElement('div');
    rdLookIsoRow(p2,{id:'b1'},el);
    att(!p2.children.length,'pièce de l atelier (sans chemin) : pas de bouton Isoler');
    ATT;
  `;
  let att;
  try{att=vm.runInContext(R,ctx);}catch(e){console.log('ERREUR',e&&e.stack||e);process.exit(1);}
  if(att.length){console.log('ÉCHEC test_assemblage_isoler :\n - '+att.join('\n - '));process.exit(1);}
  console.log('OK test_assemblage_isoler');
})();
