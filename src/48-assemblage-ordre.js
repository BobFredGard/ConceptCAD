/* ---------- ordre des composants dans l'arbre (V1.3.8) ----------
   Demande de Fred (30/11) : « déplacer un composant [dans l'arbre] … dans un but de grouper par nom les
   composants » ; choix : « Tri+glisser et un dossier pour tout ce qui est composants dits "Normalisés" ».
   L'ordre de l'arbre = l'ordre des occurrences de chaque porteur (c.occ), enregistré avec le fichier.
   Le changer ne touche ni aux positions ni aux relations : asmResolveIn place les occurrences dans
   l'ordre de leurs DÉPENDANCES, pas dans celui de la liste ; ni à la timeline (48-assemblage-historique) :
   ses étapes visent les occurrences par identifiant — elle est seulement créée AVANT un premier
   réordonnancement (fichier ancien sans timeline : elle se construit dans l'ordre de la liste).
     · asmSortOcc : tri par nom (numéros dans l'ordre : …-002 avant …-010), tout l'arbre sauf les
       composants liés (leur fichier ne change pas pour un ordre d'affichage) ;
     · asmOccMove : glisser une occurrence (ou un groupe ×N) sur une autre du même porteur ;
     · dossier 🔩 Normalisés (42-arbre-modele) : occurrences des pièces du catalogue (doc.std),
       regroupées en fin de liste — affichage seulement, l'ordre reste celui de c.occ. */
let treeStdOpen=new Set(); // dossiers « Normalisés » dépliés (clé = chemin du porteur)
function asmNomCmp(a,b){
  return String(a||'').localeCompare(String(b||''),'fr',{numeric:true,sensitivity:'base'});
}
function asmOrdreProteger(c){
  // timeline construite AVANT de toucher à l'ordre (fichier ancien : sinon bâtie dans le nouvel ordre)
  try{if(typeof asmHistOf==='function')asmHistOf(c);}catch(e){}
}
function asmSortOcc(){
  // → nombre de porteurs dont l'ordre a changé
  if(!asm)return 0;
  const P=asm.comps.filter(c=>c&&!c.link&&Array.isArray(c.occ)&&c.occ.length>1);
  const tri=c=>c.occ.map((o,i)=>({o,i})).sort((a,b)=>asmNomCmp(a.o.name,b.o.name)||a.i-b.i).map(x=>x.o);
  const ch=P.filter(c=>{const s=tri(c);return s.some((o,i)=>o!==c.occ[i]);});
  if(!ch.length)return 0;
  ch.forEach(asmOrdreProteger);
  asmPush('tri des composants par nom');
  ch.forEach(c=>{c.occ=tri(c);});
  asmNotify();
  try{renderTree();}catch(e){}
  return ch.length;
}
function asmOccMove(ids,targetId,after){
  // Occurrences ids (même porteur) placées avant (ou après) targetId → true si l'ordre a changé
  if(!asm||!Array.isArray(ids)||!ids.length||!targetId||ids.indexOf(targetId)>=0)return false;
  const c=asmOccOwner(ids[0]);
  if(!c||c.link||!c.occ.some(o=>o.id===targetId)||!ids.every(id=>c.occ.some(o=>o.id===id)))return false;
  const mov=c.occ.filter(o=>ids.indexOf(o.id)>=0),rest=c.occ.filter(o=>ids.indexOf(o.id)<0);
  const t=rest.findIndex(o=>o.id===targetId);
  const out=rest.slice(0,after?t+1:t).concat(mov,rest.slice(after?t+1:t));
  if(out.every((o,i)=>o===c.occ[i]))return false;
  asmOrdreProteger(c);
  asmPush('ordre des composants');
  c.occ=out;
  asmNotify();
  try{renderTree();}catch(e){}
  return true;
}
function treeDragOcc(ids){
  const c=asm&&asmOccOwner(ids[0]);
  return c&&!c.link?{kind:'occ',id:ids[0],ids:ids.slice(),owner:c.id}:null;
}
function treeDropOcc(ids,base){
  // Ligne d'occurrence (ou groupe ×N) : reçoit une occurrence du même porteur ; base = autre dépôt
  // possible sur la même ligne (corps ou esquisse vers un composant, treeDropComp)
  return {
    accept:D=>{
      if(D&&D.kind==='occ'){const c=asm&&asmOccOwner(ids[0]);return !!c&&D.owner===c.id&&!D.ids.some(id=>ids.indexOf(id)>=0);}
      return !!base&&base.accept(D);
    },
    fn:D=>{
      if(D.kind!=='occ')return base&&base.fn(D);
      const c=asmOccOwner(ids[0]);if(!c)return;
      // vers le bas : après la cible ; vers le haut : avant
      const iS=c.occ.findIndex(o=>o.id===D.ids[0]),iT=c.occ.findIndex(o=>o.id===ids[0]);
      const down=iS>=0&&iS<iT;
      asmOccMove(D.ids,down?ids[ids.length-1]:ids[0],down);
    }
  };
}
function asmCompStd(c){return !!(c&&c.doc&&c.doc.std);}
