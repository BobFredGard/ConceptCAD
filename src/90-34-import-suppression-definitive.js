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
   - V1.8.17 : il peut ne rester qu'UNE pièce (le STEP n'a alors plus d'arborescence : sa couleur passe au corps).
     Avant, retirer l'une des deux pièces d'un STEP échouait (« nouveau fichier illisible »).
   - Ctrl+Z revient au fichier complet (importSrcCoherent : l'import est relu depuis son ancienne source),
     tant que la pièce est ouverte ; une fois enregistrée, l'ancienne source n'est plus dans le fichier. */

// Clés « place dans le fichier » de chaque occurrence d'un STEP (null si l'arbre n'est pas reconnu)
function importDefCles(u8,brep){
  const O=importStepOcc(brep,true);if(!O||(!O.oc&&O.nOcc>1))return null;
  const cles=[];const T=importStepTree(u8,O.oc||{o:0},O.nOcc,cles);
  if(!T||cles.echec||cles.length!==O.nOcc||cles.some(k=>typeof k!=='string'))return null;
  return cles;
}
// Nouveau fichier sans les occurrences P (Set d'indices) ; {u8, choix} ou null (rien à retirer)
function importDefIndex(u8){return stTriIndexer({size:u8.length,lire:async(a,b)=>u8.subarray(a,b)});}
async function importDefFichier(u8,cles,P,ix){ // ix : index du fichier déjà fait (importDefIndex)
  ix=ix||await importDefIndex(u8);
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
  ['occCol','occGl','occMat'].forEach(k=>{if(f[k]){f[k]=O(f[k]);if(!Object.keys(f[k]).length)delete f[k];}});
  if(Array.isArray(f.stepCol))f.stepCol=Array.from(C.anc,i=>i>=0&&i<f.stepCol.length?f.stepCol[i]:null);
}
/* V1.8.17 : couleurs à l'écran gardées. Sans couleurs dans le fichier, chaque pièce prend celle de son RANG : en
   retirer une repeignait les suivantes. Et un STEP réduit à une pièce n'a plus de couleur par pièce : le corps la prend. */
function importDefOcc(e){const g=e&&e.mesh&&e.mesh.geometry;return(g&&g.userData&&g.userData.impOcc)||null;}
function importDefCoulBase(d,f){ // couleur du corps qui porte l'import f du document d
  const B=d.bodies||[],k=B.findIndex(b=>b&&b.id===f.body),b=B[Math.max(0,k)];
  if(b&&b.color>0)return b.color;
  try{return d===doc&&b?bodyColorOf(b.id):autoCol(Math.max(0,k));}catch(e){return 0x0a84ff;}
}
function importDefCoul(f,O,i,base){ // couleur affichée de la pièce i (même règle qu'importColorMat)
  const own=importOccColOf(f,O),fc=f.colMode==='file'?importFileColOf(f,O):null;
  if(own&&own[i]!=null)return own[i];
  if(fc)return fc[i]>=0?fc[i]:base;
  if(f.colMode!=='piece'&&f.colMode!=='occ')return base;
  return importCol(new THREE.Color(),f.colMode==='occ'?i:O.occPart[i]).getHex();
}
function importDefRenumCoul(d,f,e,e2,C,P){
  // importDefRenum + couleurs : e = table d'avant, e2 = celle d'après ; d = document de f
  const O=importDefOcc(e),O2=importDefOcc(e2),base=importDefCoulBase(d,f);
  const av=O?Array.from({length:O.nOcc},(_,i)=>importDefCoul(f,O,i,base)):null;
  const gl=O?importOccGlOf(f,O):null,cachee=new Set(f.hidOcc||[]);
  const mt=O?importOccMatOf(f,O):null; // V1.8.31 : avant la renumérotation
  importDefRenum(f,C,P);
  if(!av)return;
  if(O2){C.anc.forEach((i,j)=>{if(i>=0&&importDefCoul(f,O2,j,base)!==av[i])(f.occCol=f.occCol||{})[j]=av[i];});return;}
  // une seule pièce : sa couleur, sa transparence et son œil passent au corps
  const i=C.anc[0],b=(d.bodies||[]).find(x=>x&&x.id===f.body)||(d.bodies||[])[0];
  ['delOcc','hidOcc','occCol','occGl','occMat','stepCol','colMode'].forEach(k=>{delete f[k];});
  if(!b||!(i>=0))return;
  b.color=av[i];if(gl&&gl[i]!=null)b.gl=gl[i];if(mt&&mt[i])b.mat=mt[i]; // V1.8.31 : son matériau aussi
  if(cachee.has(i))(d.bodyVis=d.bodyVis||{})[b.id]=false;
}

/* V1.8.11 (Fred : « c'est super long ! ») — nha5289602_asm, 55 Mo : 69 s dont 67 s à RELIRE le nouveau fichier par
   le noyau. Les pièces gardées sont déjà lues : le nouveau solide est le même composé, sans les retirées (mêmes
   formes, mêmes faces, mêmes triangles, dans le même ordre), les maillages et les arêtes classées sont filtrés.
   Contrôle : l'arbre du NOUVEAU fichier doit se caler sur ce composé avec les mêmes places, dans le même ordre ;
   sinon (cas imprévu) on revient à la relecture complète. */
// Occurrences qui restent dans le nouveau fichier : toutes sauf P, et les solides propres d'une définition gardée
function importDefGarde(cles,P){
  const S=new Map();
  cles.forEach((k,i)=>{const p=k.split('/');let c='';
    p.forEach((x,j)=>{c=j?c+'/'+x:x;let v=S.get(c);if(!v)S.set(c,v={t:0,d:0});v.t++;if(P.has(i))v.d++;});});
  return cles.map((k,i)=>{
    if(!P.has(i))return true;
    const p=k.split('/'),j=p.findIndex(x=>/^p[0-9]+$/.test(x));
    if(j<1)return false;
    const v=S.get(p.slice(0,j).join('/'));
    return !!v&&v.d<v.t; // la définition qui le porte reste (en partie)
  });
}
// Composé sans les occurrences retirées : même parcours qu'importStepOcc (ordre des occurrences et des faces gardé)
function importDefComposeSans(shape,garde,retirees){
  const E=occt.TopAbs_ShapeEnum,bld=new occt.BRep_Builder();
  const typ=s=>{const t=s.ShapeType();return t===E.TopAbs_SOLID?'so':t===E.TopAbs_SHELL?'sh':t===E.TopAbs_FACE?'f':t===E.TopAbs_COMPOUND||t===E.TopAbs_COMPSOLID?'c':'';};
  let k=0;
  const refait=s=>{ // composé d'assemblage → nouveau composé (null s'il ne reste rien)
    const C=new occt.TopoDS_Compound();bld.MakeCompound(C);let n=0;
    const it=new occt.TopoDS_Iterator_2(s,true,true);
    try{while(it.More()){
      const v=it.Value(),t=typ(v);
      if(t==='so'||t==='sh'||t==='f'){const i=k++;if(garde[i]){bld.Add(C,v);n++;}else retirees.push(t==='so'?occt.TopoDS.Solid_1(v):t==='sh'?occt.TopoDS.Shell_1(v):occt.TopoDS.Face_1(v));}
      else if(t==='c'){const c=refait(v);if(c){bld.Add(C,c);n++;try{c.delete();}catch(e){}}}
      else{bld.Add(C,v);n++;} // arête, sommet libres : gardés tels quels
      it.Next();
    }}finally{try{it.delete();}catch(e){}}
    if(!n){try{C.delete();}catch(e){}return null;}
    return C;
  };
  try{return typ(shape)==='c'?refait(shape):null;}finally{try{bld.delete();}catch(e){}}
}
// Maillage filtré : triangles des faces gardées, faces renumérotées
function importDefGeo(g,faceGarde){
  if(!g||!g.attributes||!g.attributes.position)return null;
  const U=g.userData||{},G=U.occGroups;if(!Array.isArray(G))return null;
  const P0=U.impPos0||g.attributes.position.array,N0=g.attributes.normal?g.attributes.normal.array:null;
  const nf=new Int32Array(faceGarde.length);let m=0;for(let i=0;i<faceGarde.length;i++)nf[i]=faceGarde[i]?m++:-1;
  let nt=0;G.forEach(r=>{if(faceGarde[r.f])nt+=r.count;});if(!nt)return null;
  const pos=new Float32Array(nt*9),nrm=N0?new Float32Array(nt*9):null,G2=[];let o=0;
  G.forEach(r=>{if(!faceGarde[r.f])return;
    pos.set(P0.subarray(r.start*9,(r.start+r.count)*9),o*9);if(nrm)nrm.set(N0.subarray(r.start*9,(r.start+r.count)*9),o*9);
    G2.push({f:nf[r.f],start:o,count:r.count});o+=r.count;});
  const h=new THREE.BufferGeometry();
  h.setAttribute('position',new THREE.BufferAttribute(pos,3));if(nrm)h.setAttribute('normal',new THREE.BufferAttribute(nrm,3));
  h.userData.occGroups=G2;
  return h;
}
// Clés « milieu d'arête » (comme occSharpEdgesPlein) des arêtes d'une forme ; filtre = ne garder que celles-là
function importDefMilieux(shape,dans){
  const out=new Set(),k=m=>m[0].toFixed(6)+','+m[1].toFixed(6)+','+m[2].toFixed(6);
  const ex=new occt.TopExp_Explorer_2(shape,occt.TopAbs_ShapeEnum.TopAbs_EDGE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
  try{for(;ex.More();ex.Next()){let e=null,ad=null,p=null;
    try{e=occEdgeCur(ex);ad=new occt.BRepAdaptor_Curve_2(e);const u0=ad.FirstParameter(),u1=ad.LastParameter();
      if(u1>u0){p=ad.Value((u0+u1)/2);const c=k([p.X(),p.Y(),p.Z()]);if(!dans||dans.has(c))out.add(c);}}
    catch(err){}finally{occFree(p);occFree(ad);occFree(e);}}}
  finally{try{ex.delete();}catch(e){}}
  return{S:out,cle:k};
}
// pourquoi la voie rapide a été refusée (journal, tests)
let importDefRaison='';function importDefNon(r){importDefRaison=r;return null;}
// Nouvelle table d'import sans relire le fichier : {entry, cles2} ou null (→ relecture complète)
function importDefEntree(e,P,cles,u8n){
  const O=importStepOcc(e.brep);if(!O||O.nOcc!==cles.length)return importDefNon("occurrences");
  const garde=importDefGarde(cles,P),retirees=[];
  let sh=null,ok=false;
  try{
    sh=importDefComposeSans(e.brep,garde,retirees);if(!sh)return importDefNon("composé vide");
    const O2=importStepOcc(sh,true);const nG=garde.filter(Boolean).length;
    const faceGarde=Array.from(O.faceOcc,i=>garde[i]);
    if(!O2||O2.nOcc!==nG||O2.faceOcc.length!==faceGarde.filter(Boolean).length)return importDefNon("faces ou occurrences");
    const cles2=[];const T2=importStepTree(u8n,O2.oc||{o:0},O2.nOcc,cles2);
    if(!T2||cles2.echec||cles2.length!==nG)return importDefNon("arbre");
    // mêmes places, même ordre
    let j=0;for(let i=0;i<cles.length;i++)if(garde[i]){if(cles2[j]!==cles[i])return importDefNon("places");j++;}
    const g=importDefGeo(e.mesh&&e.mesh.geometry,faceGarde);if(!g)return importDefNon("maillage");
    delete O2.oc;O2.tree=T2;if(O2.nOcc>1)g.userData.impOcc=O2; // une seule pièce : ni arborescence ni couleurs par pièce
    const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:0x0a84ff}));mesh.raycast=importRaycast;
    const entry={mesh};
    if(e.faoGeo){const fg=importDefGeo(e.faoGeo,faceGarde);if(fg)entry.faoGeo=fg;}
    importEdgesProp(entry);entry.brep=sh;
    // arêtes déjà classées : celles des pièces retirées s'en vont (sauf si une pièce gardée a la même)
    if(e._edgesLues&&Array.isArray(e.edges)&&retirees.length){
      const R=new Set();let cle=null;retirees.forEach(r=>{const x=importDefMilieux(r,null);cle=x.cle;x.S.forEach(c=>R.add(c));});
      const K=importDefMilieux(sh,R).S;
      // V1.8.15 : faces voisines (fs) renumérotées — sinon cacher une pièce ne cachait plus ses arêtes
      const nf=new Int32Array(faceGarde.length);{let m=0;for(let i=0;i<faceGarde.length;i++)nf[i]=faceGarde[i]?m++:-1;}
      entry.edges=e.edges.filter(a=>!a||!a.mid||!R.has(cle(a.mid))||K.has(cle(a.mid))).map(a=>{
        if(!a||!Array.isArray(a.fs))return a;
        const fs2=a.fs.map(i=>i>=0&&i<nf.length?nf[i]:-1).filter(i=>i>=0);
        const b=Object.assign({},a);if(fs2.length)b.fs=fs2;else delete b.fs;return b;});
      entry._edgesARanger=true;
    }
    if(Array.isArray(e.stepCol)){const A=[];garde.forEach((x,i)=>{if(x)A.push(e.stepCol[i]);});entry.stepCol=A;}
    else if('stepCol' in e)entry.stepCol=e.stepCol;
    ok=true;
    return{entry,cles2};
  }catch(err){return importDefNon('erreur : '+((err&&err.message)||err));}
  finally{retirees.forEach(r=>{try{r.delete();}catch(e){}});if(!ok&&sh)try{sh.delete();}catch(e){}}
}
// Tables gardées pour Ctrl+Z / Ctrl+Y sans relecture : id de fonction → (clé de source → table)
// V1.35.1 : elle n'était jamais vidée (formes du noyau et maillages gardés toute la session) — une table dont plus
// aucun document ni aucune pile d'annulation ne cite la clé est libérée au rejeu suivant (importSrcMenage, 90-30)
const importDefPile=new Map();
function importDefEmpiler(id,key,entry){
  let m=importDefPile.get(id);if(!m)importDefPile.set(id,m=new Map());
  m.set(key,entry);
}
// Fichier sans les pièces P, et sa table : {u8, key, e, C, rapide} ; null s'il ne resterait rien. ix : facultatif.
async function importDefPreparer(u8,e,cles,P,ix){
  const F=await importDefFichier(u8,cles,P,ix);if(!F)return null;
  const key=importSrcKey(F.u8);
  // V1.8.11 : sans relire le fichier (le plus souvent) ; sinon relecture complète comme en V1.8.10
  let R=null,e2=null,cles2;try{R=importDefEntree(e,P,cles,F.u8);}catch(err){R=null;}
  if(R){e2=R.entry;cles2=R.cles2;}
  else{
    e2=(F.u8.length>=IMPORT_WK_OCTETS?await importStepAPart(F.u8,key):null)||importStepBuild(F.u8);
    cles2=importDefCles(F.u8,e2.brep);
  }
  const C=cles2?importDefCorresp(cles,cles2,P):null;
  if(!C||C.perdues.length){
    try{e2.brep.delete();}catch(err){}
    throw new Error(C?C.perdues.length+' pièce(s) gardée(s) auraient disparu':'nouveau fichier illisible');
  }
  e2.srcKey=key;
  return {u8:F.u8,key,e:e2,C,rapide:!!R};
}
// La fonction import f (document d) passe du fichier de la table e à celui de N (importDefPreparer), sans les pièces P
function importDefPoser(d,f,e,N,P){
  importDefRenumCoul(d,f,e,N.e,N.C,P);
  f.src=Object.assign({},f.src,{key:N.key,size:N.u8.length});
  f.srcV=(f.srcV||0)+1; // signature du rejeu (20-70) : les fonctions suivantes sont recalculées
  importDefTable(f,N.e);
}
function importDefTable(f,e){
  importGeom.set(f.id,e);f._mesh=e.mesh;
  if(e._edgesARanger){delete e._edgesARanger;importEdgesSave(e);}
  importSkRanger(e);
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
  let N=null,ok=false;
  try{
    const u8=await importSrcGet(f.src.key);if(!u8)throw new Error('source du STEP introuvable');
    const cles=importDefCles(u8,e.brep);if(!cles)throw new Error('structure d’assemblage du fichier non reconnue');
    N=await importDefPreparer(u8,e,cles,P);if(!N)throw new Error('il ne resterait aucune pièce');
    let restent=0;P.forEach(i=>{if(N.C.nouv[i]>=0)restent++;});
    if(restent===P.size)throw new Error('ces pièces ne peuvent pas être retirées seules du fichier (sous-ensemble posé ailleurs en entier)');
    // V1.35.1 : réécriture longue, et un autre fichier ouvert (ou un Ctrl+Z) avant la fin — le résultat était posé sans
    // revérifier, dans le mauvais document. Même garde que le sous-composant (90-35), avant et après la dernière attente.
    const meme=()=>{const vu=importFeatFind(fid);return !!vu&&vu.f===f&&vu.d===R.d&&importGeom.get(fid)===e;};
    if(!meme())throw new Error('la pièce a changé pendant le calcul');
    await importSrcPut(N.key,N.u8);
    if(!meme())throw new Error('la pièce a changé pendant le calcul');
    importDefEmpiler(f.id,f.src.key,e);importDefEmpiler(f.id,N.key,N.e); // Ctrl+Z / Ctrl+Y sans relecture
    // prochaine ouverture : solide et maillages repris du poste (comme après une lecture de plus de 3 s) —
    // capturés maintenant, avant que l'affichage ne replie les pièces masquées
    if(N.rapide)try{importGeoGarder(N.key,N.e,Infinity);}catch(err){}
    // V1.8.17 : noms de faces cités par les fonctions suivantes (rang dans le STEP) : ceux des faces gardées ont changé de rang
    // V1.35.1 : les AUTRES composants les citent aussi (plan de construction, « jusqu'à » sur une face de ce STEP : 46,
    // retrouvée par le nom d'abord) — seul le document de l'import était traduit, leur référence partait sur une autre
    // face. Traduits de même, comme pour le sous-composant (90-35), dans la même étape d'annulation (importFeatEdit).
    let cites=[];try{if(typeof asm!=='undefined'&&asm){asmSync();cites=asm.comps.filter(c=>c&&c.doc&&c.doc!==R.d&&importDefNomsDans(c.doc,fid,null));}}catch(err){cites=[];}
    const tr=(cites.length||importDefNomsDans(R.d,fid,null))?importDefNoms(fid,e.brep,[{fid,nouv:N.C.nouv}]):null;
    importFeatEdit(fid,'suppression définitive de pièces de « '+f.name+' »',g=>{importDefPoser(R.d,g,e,N,P);
      if(tr){importDefNomsDans(R.d,fid,tr);cites.forEach(c=>importDefNomsDans(c.doc,fid,tr));}},false,cites.map(c=>c.id));
    ok=true;
    dire('✂ '+(P.size-restent)+' pièce(s) retirée(s) définitivement de « '+f.name+' » — STEP '+stTriMo(u8.length)+' → '+stTriMo(N.u8.length)
      +(restent?' ; '+restent+' restée(s) supprimée(s) temporairement (posées ailleurs en entier)':'')+'  —  Ctrl+Z pour annuler.');
  }catch(err){
    alert('Suppression définitive impossible : '+((err&&err.message)||err)+'.\nLes pièces restent supprimées temporairement.');
  }finally{
    try{regenUiHide();}catch(err){}
    if(!ok&&N&&N.e.brep)try{N.e.brep.delete();}catch(err){}
  }
  return ok;
}
// Annuler / rétablir : la source de la fonction a changé sous la forme lue → relire la bonne
function importSrcCoherent(){
  let n=0;
  const voir=d=>(d&&d.features||[]).forEach(f=>{
    if(!f||f.type!=='import'||!f.src||!f.src.key)return;
    const e=importGeom.get(f.id);
    if(e&&e.srcKey&&e.srcKey!==f.src.key){
      // V1.8.11 : table gardée de la même fonction (Ctrl+Z / Ctrl+Y) → reprise telle quelle, sans relecture
      const m=importDefPile.get(f.id),g=m&&m.get(f.src.key);
      if(g&&g.brep&&g.mesh){importGeom.set(f.id,g);f._mesh=g.mesh;return;}
      importGeom.delete(f.id);f._mesh=null;n++;
    }
  });
  try{voir(doc);if(typeof asm!=='undefined'&&asm)asm.comps.forEach(c=>{if(c&&c.doc&&c.doc!==doc)voir(c.doc);});}catch(e){}
  if(n)setTimeout(()=>{try{importRestorePending({tout:true});}catch(e){}},0);
  return n;
}
