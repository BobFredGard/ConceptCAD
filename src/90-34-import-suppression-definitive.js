/* ---------- V1.8.10 : supprimer DÉFINITIVEMENT des pièces d'un STEP importé ----------
   Fred, 15/12 : « on peut supprimer temporairement les sous-ensembles, mais j'aimerais aussi les supprimer
   définitivement ». La suppression de V1.3.40 (f.delOcc) ne fait que les retirer de la vue : le solide exact,
   la FAO et la source rangée dans le .conceptcad restent entiers. Ici le fichier STEP rangé est RÉÉCRIT sans
   elles (même outil que la fenêtre de tri des très gros STEP, 90-31 : stTriSelection / stTriExtraire), puis relu :
   pièce plus légère, rejeu et enregistrement plus rapides.
   - Chaque occurrence a sa place dans le fichier (importStepTree, cles : chemin des NAUO) : couleurs, pièces
     masquées, transparences et suppressions encore temporaires suivent leur pièce dans le nouveau fichier.
   - Une pièce qu'on ne peut pas retirer seule (sous-ensemble posé ailleurs en entier, solide propre d'un
     ensemble) reste supprimée « temporairement », comme avant.
   - Ctrl+Z revient au fichier complet (importSrcCoherent : l'import est relu depuis son ancienne source),
     tant que la pièce est ouverte ; une fois enregistrée, l'ancienne source n'est plus dans le fichier. */

// Clés « place dans le fichier » de chaque occurrence d'un STEP (null si l'arbre n'est pas reconnu)
function importDefCles(u8,brep){
  const O=importStepOcc(brep);if(!O||!O.oc)return null;
  const cles=[];const T=importStepTree(u8,O.oc,O.nOcc,cles);
  if(!T||cles.echec||cles.length!==O.nOcc||cles.some(k=>typeof k!=='string'))return null;
  return cles;
}
// Nouveau fichier sans les occurrences P (Set d'indices) ; {u8, choix} ou null (rien à retirer)
async function importDefFichier(u8,cles,P){
  const ix=await stTriIndexer({size:u8.length,lire:async(a,b)=>u8.subarray(a,b)});
  const A=ix.arbre;
  // total / retirées sous chaque préfixe de clé
  const S=new Map();
  cles.forEach((k,i)=>{const p=k.split('/');let c='';
    p.forEach((x,j)=>{c=j?c+'/'+x:x;let v=S.get(c);if(!v)S.set(c,v={t:0,d:0});v.t++;if(P.has(i))v.d++;});});
  const racines=[...A.noeuds.keys()].filter(pd=>!A.noeuds.get(pd).parents).sort((a,b)=>ix.ids[a]-ix.ids[b]);
  const choix=[];
  const marche=(pd,cle,chemin)=>{
    const v=S.get(cle);
    if(!v||!v.d){choix.push({pd,chemin});return;}
    if(v.d===v.t)return;
    // en partie : ses enfants un à un ; la définition elle-même reste (solides propres) par son chemin
    if(chemin.length)choix.push({pd:-1,chemin});
    const nd=A.noeuds.get(pd);
    if(nd)nd.enfants.forEach(e=>marche(e.pd,cle+'/#'+ix.ids[e.nauo],chemin.concat(e.nauo)));
  };
  racines.forEach((r,i)=>marche(r,'r'+i,[]));
  if(!choix.length)return null;
  const sel=stTriSelection(ix,choix);
  const parts=await stTriExtraire(ix,sel);
  let n=0;parts.forEach(p=>{n+=p.length;});
  const out=new Uint8Array(n);let o=0;parts.forEach(p=>{out.set(p,o);o+=p.length;});
  return{u8:out,choix};
}
// Correspondance ancienne → nouvelle occurrence par la place dans le fichier.
// {nouv:Int32Array(ancien→nouveau|-1), anc:Int32Array(nouveau→ancien), perdues:[anciennes gardées absentes]}
function importDefCorresp(cles,cles2,P){
  const ix2=new Map();cles2.forEach((k,j)=>{if(!ix2.has(k))ix2.set(k,j);});
  const nouv=new Int32Array(cles.length).fill(-1),anc=new Int32Array(cles2.length).fill(-1),perdues=[];
  cles.forEach((k,i)=>{const j=ix2.has(k)?ix2.get(k):-1;nouv[i]=j;if(j>=0)anc[j]=i;else if(!P.has(i))perdues.push(i);});
  return{nouv,anc,perdues};
}
// Champs de la fonction import qui parlent d'occurrences, renumérotés
function importDefRenum(f,C,P){
  const L=a=>Array.isArray(a)?[...new Set(a.map(i=>C.nouv[i]!==undefined?C.nouv[i]:-1).filter(j=>j>=0))].sort((x,y)=>x-y):a;
  const O=o=>{if(!o||typeof o!=='object')return o;const r={};Object.keys(o).forEach(k=>{const j=C.nouv[+k];if(j!==undefined&&j>=0)r[j]=o[k];});return r;};
  // suppressions encore temporaires : les anciennes non retirées + celles retirées qui sont restées dans le fichier
  const D=[...new Set([].concat(Array.isArray(f.delOcc)?f.delOcc:[],[...P]))];
  const D2=L(D);if(D2&&D2.length)f.delOcc=D2;else delete f.delOcc;
  if(f.hidOcc){f.hidOcc=L(f.hidOcc);if(!f.hidOcc.length)delete f.hidOcc;}
  ['occCol','occGl'].forEach(k=>{if(f[k]){f[k]=O(f[k]);if(!Object.keys(f[k]).length)delete f[k];}});
  if(Array.isArray(f.stepCol))f.stepCol=Array.from(C.anc,i=>i>=0&&i<f.stepCol.length?f.stepCol[i]:null);
}

// Commande : occ = occurrences à retirer (null : toutes les supprimées temporairement)
async function importSupprimerDefinitif(fid,occ){
  const R=importFeatFind(fid);if(!R)return false;
  const f=R.f,e=importGeom.get(f.id);
  const dire=t=>{try{faceEl.textContent=t;}catch(err){}};
  if(!f.src||f.src.fmt!=='step'){alert('Suppression définitive : seulement pour un STEP.');return false;}
  if(!e||!e.brep){alert('Le STEP « '+f.name+' » n’est pas encore lu : réessayez dans un instant.');return false;}
  const P=new Set(occ&&occ.length?occ:[...importDelOf(f)]);
  if(!P.size)return false;
  if(!confirm('Supprimer définitivement '+P.size+' pièce(s) de « '+f.name+' » ?\n\n'
    +'Elles sont retirées du fichier STEP rangé dans la pièce : la pièce devient plus légère et plus rapide.\n'
    +'Ctrl+Z peut encore les rendre tant que la pièce reste ouverte ; une fois la pièce enregistrée et fermée, '
    +'il faudra réimporter le STEP d’origine pour les retrouver.'))return false;
  try{regenUiShow('Suppression définitive : réécriture du STEP…');await regenFrame();}catch(err){}
  let e2=null,ok=false;
  try{
    const u8=await importSrcGet(f.src.key);if(!u8)throw new Error('source du STEP introuvable');
    const cles=importDefCles(u8,e.brep);if(!cles)throw new Error('structure d’assemblage du fichier non reconnue');
    const F=await importDefFichier(u8,cles,P);if(!F)throw new Error('il ne resterait aucune pièce');
    const key=importSrcKey(F.u8);
    e2=(F.u8.length>=IMPORT_WK_OCTETS?await importStepAPart(F.u8,key):null)||importStepBuild(F.u8);
    const cles2=importDefCles(F.u8,e2.brep);if(!cles2)throw new Error('nouveau fichier illisible');
    const C=importDefCorresp(cles,cles2,P);
    if(C.perdues.length)throw new Error(C.perdues.length+' pièce(s) gardée(s) auraient disparu');
    let restent=0;P.forEach(i=>{if(C.nouv[i]>=0)restent++;});
    if(restent===P.size)throw new Error('ces pièces ne peuvent pas être retirées seules du fichier (sous-ensemble posé ailleurs en entier)');
    await importSrcPut(key,F.u8);
    e2.srcKey=key;
    const avant=u8.length;
    importFeatEdit(fid,'suppression définitive de pièces de « '+f.name+' »',g=>{
      importDefRenum(g,C,P);
      g.src=Object.assign({},g.src,{key,size:F.u8.length});
      g.srcV=(g.srcV||0)+1; // signature du rejeu (20-70) : les fonctions suivantes sont recalculées
      importGeom.set(g.id,e2);g._mesh=e2.mesh;
      if(e2._edgesARanger){delete e2._edgesARanger;importEdgesSave(e2);}
      importSkRanger(e2);
    });
    ok=true;
    dire('✂ '+(P.size-restent)+' pièce(s) retirée(s) définitivement de « '+f.name+' » — STEP '+stTriMo(avant)+' → '+stTriMo(F.u8.length)
      +(restent?' ; '+restent+' restée(s) supprimée(s) temporairement (posées ailleurs en entier)':'')+'  —  Ctrl+Z pour annuler.');
  }catch(err){
    alert('Suppression définitive impossible : '+((err&&err.message)||err)+'.\nLes pièces restent supprimées temporairement.');
  }finally{
    try{regenUiHide();}catch(err){}
    if(!ok&&e2&&e2.brep)try{e2.brep.delete();}catch(err){}
  }
  return ok;
}
// Annuler / rétablir : la source de la fonction a changé sous la forme lue → relire la bonne
function importSrcCoherent(){
  let n=0;
  const voir=d=>(d&&d.features||[]).forEach(f=>{
    if(!f||f.type!=='import'||!f.src||!f.src.key)return;
    const e=importGeom.get(f.id);
    if(e&&e.srcKey&&e.srcKey!==f.src.key){importGeom.delete(f.id);f._mesh=null;n++;}
  });
  try{voir(doc);if(typeof asm!=='undefined'&&asm)asm.comps.forEach(c=>{if(c&&c.doc&&c.doc!==doc)voir(c.doc);});}catch(e){}
  if(n)setTimeout(()=>{try{importRestorePending({tout:true});}catch(e){}},0);
  return n;
}
