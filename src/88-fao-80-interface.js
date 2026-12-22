/* ================= interface (bouton + panneau flottant) ================= */
// 2026-10-14-004 : POCHE 2.5D ADAPTATIVE — géométrie = arêtes du modèle (bord
// de la poche, op.limit chaîne, outil entier dedans), vidage par le moteur de
// l'Ébauche 3D (pelage au petit pas, hélices, trochoïdes dans les goulets,
// fonds détectés, îlots = matière du solide). op.strat='adaptive' ; une poche
// sans ce champ (documents antérieurs) reste la poche RECTANGLE historique.
// Fiche poche adaptative : section « Bord de la poche » (sélection d'arêtes).
function faoPocketGeoRows(d,setup,op){
  d.appendChild(faoH('Bord de la poche'));
  const L=(op.limit&&op.limit.mode==='chain')?op.limit:null;
  const has=!!(L&&(L.loop||[]).length>=3);
  const rc=faoRow();
  const info=document.createElement('span'); info.className='fao-meta';
  info.textContent=has
    ?(L.nEdges||'?')+' arête(s), boucle '+(L.closed?'fermée':'refermée')+' · fond détecté '+op.zbot
    :'aucun bord — cliquez les arêtes du bord de la poche';
  rc.appendChild(info);
  const bs=document.createElement('button'); bs.textContent=has?'Re-sélectionner':'Sélectionner le bord';
  bs.style.fontSize='.72rem';
  bs.title='Cliquez les arêtes qui entourent la poche (bord haut ou fond) : la poche est vidée à l’intérieur, outil entier dedans, jusqu’au fond. Les bossages intérieurs sont des îlots automatiques (matière du solide).';
  bs.onclick=function(){
    if(!op.limit||op.limit.mode!=='chain')op.limit={mode:'chain',loop:[],closed:false,nEdges:0,tangent:true,side:'in',extra:0};
    faoChainStart(setup.id,op.id);
  };
  rc.appendChild(bs);
  d.appendChild(rc);
  if(L&&L.stale){
    const ws=document.createElement('div'); ws.className='fao-alert';
    ws.textContent='⚠ Modèle modifié : arêtes du bord non retrouvées — boucle inchangée (obsolète), re-sélectionnez le bord.';
    d.appendChild(ws);
  }
}
// Fond de poche : Z le plus bas du solide sous la boucle (sommets et centres
// de triangles dedans, outil entier dedans), borné au brut ; aucun triangle
// (poche débouchante) -> bas du brut.
function faoPocketFloor(mesh,loop,zMin){
  // Fond de poche : la plus basse des faces quasi horizontales tournées vers le haut, sous la
  // boucle ET VUES DU DESSUS (aucune matière au-dessus) — une facette de paroi d'un trou
  // transversal, cachée dans la matière, n'est pas un fond (repère 3+2 : trous verticaux du
  // posage vus de côté).
  const V=mesh.v;
  let lx0=1/0,ly0=1/0,lx1=-1/0,ly1=-1/0;
  (loop||[]).forEach(function(p){if(p[0]<lx0)lx0=p[0];if(p[0]>lx1)lx1=p[0];if(p[1]<ly0)ly0=p[1];if(p[1]>ly1)ly1=p[1];});
  let top=null,g=1,nx=0,ny=0;
  if(lx1>lx0&&ly1>ly0){
    g=Math.max(0.2,Math.hypot(lx1-lx0,ly1-ly0)/300);
    nx=Math.ceil((lx1-lx0)/g)+1;ny=Math.ceil((ly1-ly0)/g)+1;top=new Float32Array(nx*ny).fill(-1/0);
    for(let i=0;i<mesh.t.length;i++){
      const T=mesh.t[i],A=V[T[0]],B=V[T[1]],C=V[T[2]];
      const d=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);if(Math.abs(d)<1e-12)continue;
      const i0=Math.max(0,Math.floor((Math.min(A[0],B[0],C[0])-lx0)/g)),i1=Math.min(nx-1,Math.ceil((Math.max(A[0],B[0],C[0])-lx0)/g));
      const j0=Math.max(0,Math.floor((Math.min(A[1],B[1],C[1])-ly0)/g)),j1=Math.min(ny-1,Math.ceil((Math.max(A[1],B[1],C[1])-ly0)/g));
      for(let j=j0;j<=j1;j++)for(let k=i0;k<=i1;k++){const x=lx0+k*g,y=ly0+j*g;
        const l1=((B[1]-C[1])*(x-C[0])+(C[0]-B[0])*(y-C[1]))/d,l2=((C[1]-A[1])*(x-C[0])+(A[0]-C[0])*(y-C[1]))/d,l3=1-l1-l2;
        if(l1<-1e-9||l2<-1e-9||l3<-1e-9)continue;const z=l1*A[2]+l2*B[2]+l3*C[2];const q=j*nx+k;if(z>top[q])top[q]=z;}
    }
  }
  const seen=function(x,y,z){ // rien au-dessus de (x,y,z) ?
    if(!top)return true;const k=Math.round((x-lx0)/g),j=Math.round((y-ly0)/g);
    if(k<0||j<0||k>=nx||j>=ny)return true;const h=top[j*nx+k];return !(h>z+0.05);
  };
  let zf=1/0;
  for(let i=0;i<mesh.t.length;i++){
    const t=mesh.t[i],A=V[t[0]],B=V[t[1]],C=V[t[2]];
    const cx=(A[0]+B[0]+C[0])/3,cy=(A[1]+B[1]+C[1])/3,cz=(A[2]+B[2]+C[2])/3;
    if(cz>=zf||!faoPointInPoly(cx,cy,loop))continue;
    // face quasi horizontale tournée vers le haut = fond
    const ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],wx=C[0]-A[0],wy=C[1]-A[1],wz=C[2]-A[2];
    const nz=ux*wy-uy*wx,nl=Math.hypot(uy*wz-uz*wy,uz*wx-ux*wz,nz);
    if(!(nl>0)||nz/nl<0.98)continue;
    if(cz>=zMin-1e-9&&seen(cx,cy,cz))zf=cz;
  }
  return zf<1/0?Math.round(zf*1000)/1000:zMin;
}
function faoPocketAdapt(op){ return !!(op&&op.type==='pocket'&&op.strat==='adaptive'); }
// Opérations calculées sur le MAILLAGE du solide (clé de cache liée au solide).
function faoMeshOp(op){ return !!(op&&(op.type==='rough3d'||op.type==='geofinish'||op.type==='geodesic'||faoPocketAdapt(op)||
  (typeof faoContourProfil==='function'&&faoContourProfil(op))||op.type==='chamfer'||op.type==='slotcut'||op.type==='pocketisl'||op.type==='troch')); }
function faoOpDefaults(type){
  const s=faoStock(); const job=faoDoc();
  const tool=(job.tools&&job.tools[0])||{id:'T1',d:10};
  const cx=(s.x0+s.x1)/2, cy=(s.y0+s.y1)/2;
  const base={id:faoNewId('op'), on:true, toolId:tool.id, radial:0, axial:0};
  const D=isFinite(+tool.d)?+tool.d:10;
  if(type==='facing')return Object.assign({},base,{type:'facing', z:s.z1, ae:+(D*0.6).toFixed(2), arrondi:0});
  if(type==='pocket')return Object.assign({},base,{type:'pocket',strat:'adaptive',
    // bord = chaîne d'arêtes à sélectionner (outil entier dans la poche)
    limit:{mode:'chain',loop:[],closed:false,nEdges:0,tangent:true,side:'in',extra:0},
    ztop:s.z1, zbot:s.z0, ap:+Math.max(1,D).toFixed(2), ae:+(D*0.2).toFixed(2),
    radial:0.3, axial:0.2, finitParois:true, finitN:1, finitProf:1,
    entry:'circ', sens:'avalant', arrondi:0, mode:'escargot'});
  if(type==='contour')return Object.assign({},base,{type:'contour',strat:'profil',
    // profil = chaîne d'arêtes (bas de la paroi) ; côté auto, avalant
    limit:{mode:'chain',loop:[],closed:false,nEdges:0,tangent:true,side:'center',extra:0},
    ztop:s.z1, zbot:s.z0, ap:+Math.max(1,D).toFixed(2), ae:+(D*0.4).toFixed(2), nR:1, fin:0.2,
    radial:0, axial:0, sens:'avalant', overlap:1, tabN:0, tabW:5, tabH:2, arrondi:0});
  if(type==='drill'){
    // 2026-10-15-011 : trous RECONNUS sur le modèle (aucun par défaut — plus de trou
    // fantôme au centre du brut sur toute sa hauteur), foret de la bibliothèque.
    const dr=(job.tools||[]).find(function(t){return t.kind==='drill';});
    return Object.assign({},base,{type:'drill',toolId:dr?dr.id:base.toolId,src:'model',holeSel:[],holes:[],
      cycle:'drill',depthMode:'full',brk:1,order:'auto',peck:0,dwell:0,
      pts:[], ztop:s.z1, zbot:s.z0});
  }
  if(type==='rough3d')return Object.assign({},base,{type:'rough3d',
    ztop:s.z1, zbot:s.z0, ap:5, ae:+(D*0.6).toFixed(2),
    radial:0.5, axial:0.5,
    // 2026-10-08-004 : entrée circulaire (arc tangent) par défaut à la
    // création — 'auto' garde l'hélice/plongée historique des anciens docs.
    entry:'circ', minipasses:0,
    // 2026-10-22-001 : finir une région avant la suivante (faoRegionOrder)
    parRegion:true,
    // V0.23.15 : ESCARGOT (anneaux autour des îlots) à la création ; les
    // documents existants ('escargot') restent en Trochoïdal.
    mode:'anneaux',
    // 2026-10-08-003 : sens de passe — 'avalant' (defaut a la creation) =
    // sens de coupe CONSTANT : aucune chaine retournee, la passe suit toujours
    // le meme sens d'avance (les dents attaquent la matiere de la meme facon,
    // cf. sens de rotation de la fraise). Absent = legacy 'bidir' (retournement
    // vers l'extremite la plus proche, documents anteriurs inchanges).
    sens:'avalant',
    arrondi:+(Math.min(2,D*0.25)).toFixed(2)});
  if(type==='geofinish')return Object.assign({},base,{type:'geofinish',
    step:1, laisse:0, entry:'circ', ztop:s.z1, zbot:s.z0,
    // 2026-10-14-001 : Crêtes constantes façon Fusion par défaut, sens unique
    // avalant (cav.txt relu anneau par anneau : 30 + 24 anneaux, TOUS dans le
    // même sens par front — la lecture « sens alterné » du 007 était fausse).
    traj:'scallop', sens:'avalant'});
  // V1.5.26 (Fred, 04/12 : « crée moi une opération "Finition parois" qui reprend exactement ce que fait
  // "Finition de l'ébauche" ») : Finition, trajectoire Parois — un tour des parois à chaque fond, à la
  // cote, sans redite ni tour sans paroi, trous ignorés, entrée en arc (même générateur, finition seule)
  if(type==='geofinishpar')return Object.assign({},base,{type:'geofinish',
    traj:'parois', laisse:0, radial:0, axial:0, entry:'circ', ztop:s.z1, zbot:s.z0, sens:'avalant'});
  // 2026-10-21-001 : GÉODÉSIQUE — faces pilotes à choisir dans la vue (ensemble
  // de faces tangentes), pas mesuré sur la surface, glissement au contact.
  if(type==='geodesic')return Object.assign({},base,{type:'geodesic',
    faces:[], tangent:true, step:+Math.max(0.2,Math.min(1,D*0.05)).toFixed(2), laisse:0, sens:'avalant'});
  // Type retiré (2026-10-06-004 : pocket3d) ou inconnu -> null : pas de fiche,
  // pas d'opération fantôme. Seule la barre « + Usinage » crée des opérations.
  // V0.7.9 : CHANFREIN — chaîne d'arêtes du haut, largeur, décalage de pointe (src/89-fao-chanfrein.js)
  if(type==='chamfer'){
    const ct=(job.tools||[]).find(function(t){return t&&(t.kind==='chamfer'||t.kind==='spot');});
    return Object.assign({},base,{type:'chamfer',toolId:ct?ct.id:base.toolId,
      limit:{mode:'chain',loop:[],closed:false,nEdges:0,tangent:true,side:'center',extra:0},
      w:0.5,tipOff:0.3,cside:'auto',sens:'avalant',overlap:1});
  }
  // V0.99.86 : DÉCOUPE 3 TAILLES — selon X / Y ou le long d'une arête (src/89-fao-decoupe-3tailles.js)
  if(type==='slotcut'){
    const st=(job.tools||[]).find(function(t){return t&&t.kind==='slot';});
    return Object.assign({},base,{type:'slotcut',toolId:st?st.id:base.toolId,
      ztop:s.z1, zbot:Math.round((s.z0+s.z1)/2*10)/10, nR:1, ae:2, fin:0, sens:'avalant'});
  }
  // V1.3.21 : POCHE À ÎLOTS — passes droites, tour des îlots, reprise, une seule fraise (src/89-fao-poche-ilots.js)
  if(type==='pocketisl'){
    const fl=(job.tools||[]).filter(function(t){return t&&(t.kind==='flat'||!t.kind)&&+t.d>0;});
    const ft=fl.find(function(t){return +t.d===8;})||fl[0];
    return Object.assign({},base,{type:'pocketisl',toolId:ft?ft.id:base.toolId,
      limit:{mode:'chain',loop:[],closed:false,nEdges:0,tangent:true,side:'center',extra:0},
      ztop:s.z1, zbot:s.z0, nZ:2, radial:0, axial:0, sens:'avalant'});
  }
  // V1.6.34 : TROCHOÏDAL — poche ou rainure à pleine profondeur, par boucles (src/89-fao-trochoidale.js)
  if(type==='troch'){
    const fl=(job.tools||[]).filter(function(t){return t&&(t.kind==='flat'||!t.kind)&&+t.d>0;});
    const ft=fl.find(function(t){return +t.d===8;})||fl[0];
    return Object.assign({},base,{type:'troch',toolId:ft?ft.id:base.toolId,
      limit:{mode:'chain',loop:[],closed:false,nEdges:0,tangent:true,side:'center',extra:0},
      ztop:s.z1, zbot:s.z0, radial:0, axial:0, sens:'avalant'});
  }
  if(['facing','pocket','contour','drill','rough3d','geofinish','geodesic'].indexOf(type)<0)return null;
  return Object.assign({},base,{type:type});
}
// Les 6 usinages et leur libellé court — source unique des boutons « + » de
// l'arbre FAO (l'ordre est contractuel : les tests cliquent par index).
function faoAddOpsSpec(){
  // V0.7.9 : la Poche (redondante avec l'Ébauche 3D) cède sa place au Chanfrein ; les poches des
  // fichiers existants restent lisibles et calculées
  return [['facing','+ Surfaçage'],['chamfer','+ Chanfrein'],['contour','+ Contour'],['slotcut','+ Découpe 3 tailles'],
    ['drill','+ Perçage'],['pocketisl','+ Poches-îlots'],['troch','+ Trochoïdal'],['geofinishpar','+ Finition parois'],['rough3d','+ Ébauche 3D'],['geofinish','+ Finition 3D'],['geodesic','+ Géodésique'],
    ['pattern','+ Répétition'],['gamme3d','⚙ Fraisage auto'],['chamfauto','⚙ Chanfreins auto']]; // V1.6.3 : src/89-fao-chanfreins-auto.js // V0.95.3 : src/89-fao-repetition.js ; V1.5.7 : src/89-fao-gamme-3d.js
  // V1.5.26 : Finition parois = la finition de l'ébauche en opération seule (Finition, trajectoire Parois)
}
/* ================= interface FAO : arbre + fiches panneau droit ================= */
// Arbre FAO dédié (overlay dans la vue 3D) : posages > opérations, état on/off,
// badge outil. La fiche du posage / de l'op sélectionnée s'affiche dans le
// panneau droit (#props), comme toute fonction dessin (hook dans renderProps).
function faoH(t){ const h=document.createElement('div');
  h.className='fao-h'; h.textContent=t; return h; }
function faoRow(){ const d=document.createElement('div');
  d.className='fao-row'; return d; }
function faoLab(t){ const s=document.createElement('span');
  s.className='fao-lab'; s.textContent=t; return s; }
// 2026-10-22-007 : MISE EN LIGNE des fiches (retour : « une présentation soignée,
// la même que le panneau Plan, car c'est l'anarchie ») — chaque rangée
// « libellé + champ » devient UNE ligne par réglage : libellé à gauche, champ(s)
// alignés à droite, unité juste après le champ ; case à cocher À DROITE de son
// libellé ; plusieurs réglages tassés sur une rangée = plusieurs lignes. Les
// éléments sont DÉPLACÉS (jamais clonés) : leurs gestionnaires restent branchés.
// Rangées non reconnues (en-tête d'opération, boutons seuls…) : intactes.
function faoTidyRows(root){
  if(!root||!root.querySelectorAll)return;
  const isEl=function(e){return !!(e&&e.nodeType===1);};
  const has=function(e,c){return isEl(e)&&e.classList&&e.classList.contains(c);};
  const isLab=function(e){return isEl(e)&&e.tagName==='SPAN'&&has(e,'fao-lab');};
  const isCtl=function(e){return isEl(e)&&/^(INPUT|SELECT|BUTTON|TEXTAREA)$/.test(e.tagName);};
  const isCb=function(e){return isCtl(e)&&e.tagName==='INPUT'&&e.type==='checkbox';};
  const isChk=function(e){return isEl(e)&&e.tagName==='LABEL'&&has(e,'fao-check');};
  Array.prototype.slice.call(root.querySelectorAll('.fao-row')).forEach(function(row){
    if(has(row,'fao-line')||!row.parentNode)return;
    Array.prototype.slice.call(row.children).forEach(function(c){
      if(has(c,'fao-pair')){while(c.firstChild)row.insertBefore(c.firstChild,c);row.removeChild(c);}});
    const ch=[];
    for(let n=row.firstChild;n;n=n.nextSibling){
      if(n.nodeType===3){if(n.textContent.trim())return;continue;}
      if(n.nodeType===1)ch.push(n);
    }
    const f=ch[0];
    if(!f||!(isLab(f)||isChk(f)||(isCb(f)&&isLab(ch[1]))))return;
    const groups=[];let g=null;
    for(let i=0;i<ch.length;i++){const e=ch[i];
      if(isChk(e)){g={chk:e,ctl:[]};groups.push(g);continue;}
      if(has(e,'fao-help')){groups.push({help:e});g=null;continue;}
      if(isCb(e)&&isLab(ch[i+1])){g={lab:ch[i+1],ctl:[e]};groups.push(g);i++;continue;}
      // un libellé suivi d'un champ ouvre un réglage ; sinon c'est l'unité du précédent
      if(isLab(e)&&(!g||g.help||isCtl(ch[i+1]))){g={lab:e,ctl:[]};groups.push(g);continue;}
      if(!g||g.help){g={lab:null,ctl:[]};groups.push(g);}
      g.ctl.push(e);
    }
    const par=row.parentNode;
    groups.forEach(function(q){
      if(q.help){par.insertBefore(q.help,row);return;}
      const ln=document.createElement('div');ln.className='fao-row fao-line';
      if(row.style&&row.style.cssText)ln.style.cssText=row.style.cssText;
      if(row.title)ln.title=row.title;
      if(q.chk){ln.classList.add('fao-line-chk');ln.appendChild(q.chk);q.ctl.forEach(function(e){ln.appendChild(e);});}
      else{
        if(q.lab)ln.appendChild(q.lab);
        const c=document.createElement('span');c.className='fao-ctl';
        q.ctl.forEach(function(e){c.appendChild(e);});
        if(q.ctl.length)ln.appendChild(c);
      }
      par.insertBefore(ln,row);
    });
    par.removeChild(row);
  });
}
function faoSnapshot(title){
  // Instantané du document AVANT mutation — même discipline que le modèle dessin
  // (45-annuler-document.js) : Ctrl+Z revient à l'état FAO précédent. Le titre du
  // widget (infobulle) devient le libellé dans le bouton « Annuler ».
  try{
    if(typeof docPushUndo==='function')
      docPushUndo('FAO : '+(title?String(title).slice(0,48):'modification'));
  }catch(e){}
}
function faoAllOps(){
  // Toutes les operations de TOUS les posages (modifier un outil peut perimier
  // les parcours d'un posage qui n'est pas actif).
  try{
    const r=faoRoot(), out=[];
    (r.setups||[]).forEach(function(s){ ((s&&s.ops)||[]).forEach(function(o){ if(o)out.push(o); }); });
    return out;
  }catch(e){ return []; }
}
function faoStaleCount(){ let n=0; faoAllOps().forEach(function(o){ if(o&&o.stale===true)n++; }); return n; }
function faoStaleScan(){
  // EXACT : une operation est "a regenerer" quand sa cle de cache ne correspond
  // plus a l'entree memorisee (outil, parametres, brut, maillage). C'est ce test
  // qui empeche la regeneration eager : tant qu'une operation est perimee,
  // faoOpMoves renvoie l'ancien trace et l'icone ! s'affiche dans l'arbre.
  let n=0;
  try{ faoBpSyncAll(); }catch(e){} // V1.6.1 : bruts « résultat d'un posage » d'abord (leur empreinte entre dans les clés)
  try{
    const r=faoRoot();
    (r.setups||[]).forEach(function(s){
      ((s&&s.ops)||[]).forEach(function(o){
        if(!o)return;
        if(s.proc==='tour'){ o.stale=false; return; } // V1.2.7 : parcours de tour toujours à jour (calculés à la demande)
        if(faoIsPattern(o)){ o.stale=false; return; } // V0.95.3 : répétition = copies des sources, rien à générer
        // V0.99.46 : opération désactivée (○, ou posage gelé) = aucun parcours à produire : pas de ⚠.
        // Réactivée, faoChanged refait ce relevé et pose le triangle si son parcours manque.
        if(o.on===false){ o.stale=false; return; }
        // Prima le maillage AVANT la cle (comme faoOpMoves) : la 1re lecture
        // d'une ebauche 3D incremente faoBodyGen.
        if(faoMeshOp(o)){ faoMeshLecture(s); }
        // 2026-10-15-011 : perçage = instantané → régénéré sur place, jamais « ⚠ ».
        if(o.type==='drill'){ try{ o.stale=false; faoOpMoves(o,s); }catch(e){} }
        const ck=faoOpMovesKey(o,s), ch=faoOpMovesHit(o);
        const st=(ck!==null)&&!(ch&&ch.key===ck);
        o.stale=st;
        if(st)n++;
      });
    });
  }catch(e){}
  return n;
}
function faoStaleClear(){ faoAllOps().forEach(function(o){ if(o&&o.stale===true)o.stale=false; }); }
function faoStaleWhy(op,job){
  // Pourquoi CETTE ligne est-elle marquée ⚠ ? Trois causes tres differentes
  // (aucune trace / tampon d'ancien moteur / autre cle = le SOLIDE a bouge), et
  // sans cela l'utilisateur ne peut pas trancher — « 1 operation sans parcours »
  // ne dit pas SI la trace existe dans le cache.
  try{
    if(!faoSolidSettled())return 'Rejeu exact en cours : le corps affiche vient du cache local (sans solide). La lecture et la generation attendent la fin du rejeu — quelques secondes.';
    if(faoMovesPending())return 'Lecture du cache en cours : la reponse s affiche dans un instant.';
    const ck=faoOpMovesKey(op,job);
    if(ck===null)return 'Solide ou maillage indisponible : aucune cle de cache possible pour l instant.';
    const ch=faoOpMovesHit(op);
    if(!ch){
      const w=faoMovesWhyGet(job,op);
      if(w&&w.why==='version')return 'Trace conservee mais ecrite par une version ANTERIEURE du moteur ('+w.ver+') : a regenerer une fois, puis re-enregistrer.';
      if(w&&w.why==='cle')return 'Trace conservee sous une AUTRE cle ('+(w.n||0)+' points) : '
        +(w.d||'outil, parametres ou SOLIDE modifies depuis la generation.')
        +' Cette operation n a pas pu etre servie telle quelle depuis le cache.'
        +' Remede : « Tout regenerer » une fois, puis re-enregistrer le fichier'
        +' — la trace reste ensuite valable tant que le solide ne change pas.';
      if(w&&w.why==='absente')return 'Aucune trace enregistree pour cette operation (jamais generate ici, ou cache purge).';
      if(w&&w.why==='format')return 'Entree de cache illisible : a regenerer une fois.';
      return 'Aucune trace enregistree pour cette operation sur cette machine (jamais generate ici).';
    }
    if(ch.key!==ck)return 'Trace en memoire sous une autre cle : '+faoKeyDiff(ch.key,ck)+'.';
    return '';
  }catch(e){ return ''; }
}
function faoOpMovesPurge(){
  // Purge COMPLETE du cache : la prochaine lecture recalcule CHAQUE operation.
  try{ faoOpMovesMap=new WeakMap(); }catch(e){}
}
function faoRegenOp(setupId,opId){
  // Clic sur le triangle ⚠ (arbre OU fiche) : régénérer CETTE opération
  // uniquement — les autres gardent leur tracé, qu'elles soient à jour ou non.
  try{
    const r=faoRoot(); let s=null,o=null;
    (r.setups||[]).forEach(function(x){
      ((x&&x.ops)||[]).forEach(function(q){ if(q&&q.id===opId){ s=x; o=q; } });
    });
    if(!o)return 0;
    o.stale=false;             // débloque le recalcul (clé ≠ cache)
    const mv=faoOpMoves(o,s);
    faoRefreshPreview();       // redessine : cette op est fraîche, les autres servent l'ancien tracé
    if(faoStaleCount()===0)faoPrevStale=false;
    faoRefreshFaoUI();         // arbre (triangle retiré) + fiche + bouton
    return mv?mv.length:0;
  }catch(e){ return 0; }
}
// V1.5.4 : trajectoire « Parois » de la Finition
const FAO_TRAJ_PAROIS=['parois','Parois · contours et îlots','Finition des parois : un tour du contour et des îlots à chaque fond, en un ou plusieurs paliers en Z ; contours complets ou seulement les manques.'];
function faoGeoTrajOpts(){ return [['scallop','Crêtes constantes · offsets des bords'],['parallel','Parallèle · passes 3D'],FAO_TRAJ_PAROIS]; }
function faoRestRows(d,setup,op){
  // V0.99.0 : BRUT de départ — celui du posage, ou ce qu'il reste après les opérations
  // précédentes (usinage de reprise, src/88-fao-57-brut-restant.js). V0.99.1 : finition aussi,
  // avec une marge pour aller un peu plus loin que la matière restante.
  // V1.5.13 : poche à îlots aussi (Fred, 04/12 : « Poches à îlots, j'aimerais l'option "Brut restant" »)
  const pi=op.type==='pocketisl'||op.type==='troch'; // V1.6.34 : trochoïdal aussi
  const p25=faoRestPost(op); // V1.5.14 : surfaçage, poche, contour, chanfrein
  const fin=op.type!=='rough3d'&&!pi&&!p25;
  d.appendChild(faoH('Brut'));
  const rB=faoRow();
  const setRest=function(v){ if(v==='restant')op.brut='restant'; else{ delete op.brut; delete op.restIgn; delete op.restMarge; } try{renderProps();}catch(e){} };
  if(fin&&faoParoisOn(op)){
    // V1.5.4 (Fred : « elle peut être complète ou juste finir les manques ») : contours complets,
    // ou seulement là où il reste de la matière (petits rayons qu'une fraise plus grosse n'a pas faits)
    rB.appendChild(faoLab('Parois'));
    rB.appendChild(faoSel([
      ['posage','Contours complets','Tous les contours de la zone, îlots compris : un tour complet à chaque palier.'],
      ['restant','Seulement les manques','Les opérations actives placées avant celle-ci sont rejouées : la fraise ne repasse que là où il reste de la matière (coins et petits rayons qu’une fraise plus grosse n’a pas atteints), plus la marge.']],
      faoRestOn(op)?'restant':'posage',
      function(v){ faoSnapshot('parois'); setRest(v); faoChanged(); },
      'Contours complets, ou finition des manques laissés par les opérations précédentes.'));
    d.appendChild(rB);
  }else if(fin||pi||p25){
    // V0.99.3 (demande de Fred) : une finition ne « part » pas d'un brut — elle passe partout,
    // ou seulement là où il reste de la matière. Une simple case, pas un choix de départ.
    const cbR=document.createElement('input'); cbR.type='checkbox'; cbR.checked=faoRestOn(op);
    cbR.title=p25?('Brut restant : les opérations actives placées avant celle-ci dans le posage (3+2 compris) sont rejouées ; '+
      'seules les passes qui enlèvent encore de la matière sont gardées (plus la marge) ; ailleurs, la fraise passe par-dessus en rapide. '+
      'Case vide : toutes les passes, comme si rien n’avait encore été usiné.'):pi?('Brut restant : les opérations actives placées avant celle-ci dans le posage (3+2 compris) sont rejouées ; '+
      'la poche ne vide que la matière qui reste (coins, recoins et canaux qu’une fraise plus grosse n’a pas atteints) et ne refait les tours des parois et des îlots que là où il reste quelque chose. '+
      'Case vide : la poche part du brut du posage.'):'Brut restant : les opérations actives placées avant celle-ci dans le posage (3+2 compris) sont rejouées ; '+
      'la finition ne passe que là où il reste de la matière (congés et recoins qu’une fraise plus grosse n’a pas atteints, crêtes trop hautes), plus la marge. '+
      'Case vide : la finition passe sur toute la zone.';
    cbR.onchange=function(){ faoSnapshot('brut restant'); setRest(cbR.checked?'restant':'posage'); faoChanged(); };
    rB.appendChild(cbR);
    rB.appendChild(faoLab('Brut restant (opérations précédentes)'));
    d.appendChild(rB);
  }else{
  rB.appendChild(faoLab('Départ'));
  rB.appendChild(faoSel([
    ['posage','Brut du posage',fin?'La finition passe sur toute la zone, comme si rien n’avait encore été usiné.'
      :'L’ébauche part du brut du posage (boîte, cylindre ou corps), comme si rien n’avait encore été usiné.'],
    ['restant','Brut restant (opérations précédentes)','Usinage de reprise : les opérations actives placées avant celle-ci dans le posage (3+2 compris) sont rejouées ; '+
      (fin?'la finition ne passe que là où il reste de la matière (congés et recoins qu’une fraise plus grosse n’a pas atteints, crêtes trop hautes), plus la marge.'
        :'l’ébauche ne passe que là où il reste de la matière (coins et recoins qu’une fraise plus grosse n’a pas atteints, marches laissées par un pas plus grand).')]],
    faoRestOn(op)?'restant':'posage',
    setRest,
    'Brut de départ de l’opération'));
  d.appendChild(rB);
  }
  if(!faoRestOn(op))return;
  const rI=faoRow();
  rI.appendChild(faoLab('Ignorer moins de'));
  rI.appendChild(faoNum(faoRestIgnore(op),function(v){ op.restIgn=Math.max(0,Math.min(5,v)); },44,0.05,
    (pi||p25)?'Épaisseur de matière restante (mm) que l’opération ne va pas chercher : plus mince, elle est vue comme déjà vidée. '+String(FAO_REST_IGN_PI).replace('.',',')+' mm par défaut.':
    fin?'Épaisseur de matière restante (mm) que la finition ne va pas chercher : les crêtes plus basses que cela, laissées par la finition précédente, ne déclenchent pas de passe. '+String(FAO_REST_IGN_FIN).replace('.',',')+' mm par défaut.'
      :'Épaisseur de matière restante (mm) que l’ébauche ne va pas chercher : la surépaisseur laissée par l’opération précédente le long des parois et des fonds ne déclenche pas de passe. 0,25 mm par défaut.'));
  rI.appendChild(faoLab('mm'));
  if(fin||p25){
    rI.appendChild(faoLab('Marge'));
    rI.appendChild(faoNum(faoRestMarge(op),function(v){ op.restMarge=Math.max(0,Math.min(50,v)); },44,0.5,
      'Les passes continuent sur cette longueur (mm) de part et d’autre de la matière restante, pour se raccorder en douceur à la surface déjà finie. '+String(FAO_REST_MARGE).replace('.',',')+' mm par défaut.'));
    rI.appendChild(faoLab('mm'));
  }
  d.appendChild(rI);
  const nPrev=(function(){ try{ return faoRestPrev(setup,op).length; }catch(e){ return 0; } })();
  const di=op.restDiag;
  d.appendChild(faoHelp(nPrev?('Matière enlevée par '+nPrev+' opération'+(nPrev>1?'s':'')+' précédente'+(nPrev>1?'s':'')+' du posage'+
      (faoToolOrder(setup)!=='list'?' (ordre d’usinage par outil)':'')+
      (di&&di.tilt?(' (dont '+di.tilt+' en 3+2)'):'')+' : seule la matière qui reste est usinée.'+
      (di&&isFinite(+di.ms)?(' Carte calculée en '+(di.ms/1000).toFixed(1).replace('.',',')+' s, maille '+String(di.pas).replace('.',',')+' mm.'):'')+
      ((fin||p25)&&di&&isFinite(+di.garde)?(' Passes gardées : '+di.garde+' % de la longueur.'):'')+
      (fin&&di&&isFinite(+di.ign)&&+di.ign>faoRestIgnore(op)+1e-6?(' « Ignorer moins de » appliqué : '+String(di.ign).replace('.',',')+' mm (au moins le quart de la maille de la carte : plus fin, l’imprécision de la carte relancerait des passes partout).'):''))
    :'Aucune opération active avant celle-ci dans le posage : le brut restant est le brut du posage.'));
}
async function faoRegenOpStream(setupId,opId){
  // V0.99.0 (demande de Fred) : le triangle ⚠ redessine SON opération au fur et à
  // mesure, comme « Tout régénérer ». L'ancien tracé de l'opération disparaît
  // d'abord (les autres restent), puis chaque niveau calculé apparaît ; le rendu
  // canonique (lecture seule) remplace enfin les traits provisoires. Hors du posage
  // affiché, opération masquée ou 2.5D (instantanée) : chemin synchrone.
  // V0.99.46 : « Tout régénérer » en cours la calcule déjà — ne pas l'interrompre.
  if(typeof faoRegenAttente!=='undefined'&&faoRegenAttente)return 0;
  let s=null,o=null;
  try{
    (faoRoot().setups||[]).forEach(function(x){
      ((x&&x.ops)||[]).forEach(function(q){ if(q&&q.id===opId){ s=x; o=q; } });
    });
  }catch(e){}
  if(!o)return 0;
  const job=faoDoc();
  if(s!==job||o.hidden===true||!faoPrevOn||!faoMeshOp(o)
    ||typeof THREE==='undefined'||typeof scene==='undefined'||!scene)return faoRegenOp(setupId,opId);
  const tok=++faoStreamTok;
  o.stale=false;             // débloque le recalcul (clé ≠ cache)
  // V0.99.71 : état relevé AVANT de masquer (relevé après, il valait toujours true : l'opération
  // restait masquée, et le ⚠ suivant prenait le chemin synchrone qui fige l'affichage — constat de Fred)
  const hid0=o.hidden; // undefined ou false : la ligne était affichée
  faoRegenCours.add(o);      // V1.5.2 : horloge à la place du triangle pendant le calcul
  o.hidden=true;             // dessin de départ SANS l'ancien tracé de cette opération
  try{ faoRefreshPreview(); }finally{ if(hid0===undefined)delete o.hidden; else o.hidden=hid0; }
  try{ faoRefreshFaoUI(); }catch(e){} // triangle retiré tout de suite
  const g=faoPrevGroup;
  if(g)faoPrevStreamG=g; // « Masquer » pendant le calcul : éteint les traits provisoires (faoPrevToggleFast)
  try{ if(g&&faoPrevOps){ const e=faoPrevOps.get(o); if(e){ e.parts=[]; e.src=[]; } } }catch(e){} // jamais l'ancien tracé sous le nouveau (survol compris)
  const dit=function(t){ try{ if(typeof faceEl!=='undefined'&&faceEl)faceEl.textContent=t; }catch(e){} };
  dit('FAO : génération de « '+faoOpShortLabel(o)+' »…');
  let n=0;
  try{
    const st={n:0,prev:null};
    // V0.99.71 (constat de Fred : « l'affichage est bloqué pendant la régénération ») : comme
    // « Tout régénérer », l'opération est d'abord calculée sur un autre cœur (src/88-fao-58),
    // tracé dessiné au fur et à mesure ; le flux ci-dessous ne fait plus que relire le cache.
    // Worker impossible ou en échec : calcul habituel sur le fil principal, inchangé.
    try{
      if(typeof faoWkRemplir==='function'){
        await faoWkRemplir(job,[o],function(){ return tok!==faoStreamTok; },function(op,delta){
          if(op!==o||tok!==faoStreamTok||!g||g!==faoPrevGroup||!delta||!delta.length)return;
          const sp=faoSegSplit(delta,faoSegClipper(o,job),st.prev); st.prev=sp.prev; faoPrevAdd(faoPrevOpGroup(o,g),sp);
        },function(k,total,coeurs){
          if(!k)dit('FAO : génération de « '+faoOpShortLabel(o)+' » sur un autre cœur…');
        });
      }
    }catch(e){}
    if(tok!==faoStreamTok){ faoRegenCours.delete(o); return 0; }
    const mv=await faoOpMovesStream(o,job,function(marr){
      if(tok!==faoStreamTok||!g||g!==faoPrevGroup||!marr||marr.length<=st.n)return;
      const delta=marr.slice(st.n); st.n=marr.length;
      try{ const sp=faoSegSplit(delta,faoSegClipper(o,job),st.prev); st.prev=sp.prev; faoPrevAdd(faoPrevOpGroup(o,g),sp); }catch(e){}
    });
    n=mv?mv.length:0;
  }catch(e){
    try{ if(typeof console!=='undefined'&&console&&console.log)console.log('faoRegenOpStream',e); }catch(e2){}
  }
  faoRegenCours.delete(o);
  if(tok!==faoStreamTok){ faoRegenTick(); return 0; } // un autre rafraîchissement a pris la main
  faoRefreshPreview();       // canonique : cette op est fraîche, les autres servent l'ancien tracé
  if(faoStaleCount()===0)faoPrevStale=false;
  faoRefreshFaoUI();
  dit('FAO : « '+faoOpShortLabel(o)+' » régénérée, '+n+' points de parcours.');
  return n;
}
function faoStaleUI(){
  // Reflète faoPrevStale sur le bouton « Tout régénérer » et sur l'export.
  try{
    let bg=faoGenBtnEl;
    if(!bg&&(typeof document!=='undefined'&&document))bg=document.getElementById('faoGenBtn');
    if(bg){
      const n=faoStaleCount();
      bg.textContent=faoPrevStale
        ? (String.fromCharCode(0x26a0)+' Tout régénérer'+(n?' ('+n+')':''))
        : 'Tout régénérer';
      if(bg.classList&&bg.classList.toggle)bg.classList.toggle('fao-stale',!!faoPrevStale);
      bg.title=faoPrevStale
        ? ((n?(n+' opération(s) à régénérer — son triangle ⚠ ne régénère qu’elle. ')
             :'')
           +'Ce bouton régénère toutes les opérations des posages non gelés puis ré-affiche les traces'
           +' (les traces masquées ligne par ligne le RESTENT).')
        : ('Régénère toutes les opérations des posages non gelés (même celles à jour) puis RÉ-AFFICHE toutes'
           +' les traces — les traces masquées ligne par ligne ne le sont pas :'
           +' masquez-les à la main, ligne par ligne.');
    }
    let be=faoExportBtnEl;
    if(!be&&(typeof document!=='undefined'&&document))be=document.getElementById('faoExportBtn');
    if(be){
      be.disabled=!!faoPrevStale;
      be.title=faoPrevStale
        ?'Export bloqué : aperçu périmé. Cliquez d’abord sur « Tout régénérer ».'
        :'Exporte un programme par posage actif (non gelé) : G-code Siemens 840D ou Fagor 8065 (.mpf / .nc). Clic droit sur un posage = son G-code seul.';
    }
  }catch(e){}
}
function faoChanged(){
  // Pendant la lecture du cache, aucun verdict n'est fiable : la memoire est vide,
  // tout parait « perime » alors que rien ne l'est (et l'apercu recalculerait tout).
  // On tranchera apres la lecture — cf. faoMovesDone().
  const attend=faoMovesPending();
  if(attend)faoPrevWanted='full';
  else faoStaleScan();            // 1) qui doit être regeneré -> icônes !
  faoTouch();
  if(!attend)faoRefreshPreview(); // 2) redraw : sert l'ancien trace pour les perimes
  // V0.99.46 : périmé seulement si un parcours manque vraiment (avant : TOUJOURS, d'où
  // « ⚠ Tout régénérer » et export bloqué après un gel, un ●/○, un renommage…)
  faoPrevStale=attend?true:!faoPrevAllReady();
  faoRefreshFaoUI();
  faoStaleUI();
  try{ if(typeof faoDrillVolSync==='function')faoDrillVolSync(); }catch(e){} // V1.3.47 : réglages du perçage → volume redessiné
}
function faoPrevAllReady(){
  // Vrai si chaque opération active des posages non gelés (ce que l'export écrit) a son
  // parcours en mémoire avec sa clé exacte — aucun calcul ici. Aucune opération : vrai.
  try{
    if(faoStaleCount()>0)return false;
    const L=faoRegenSetups();
    for(let i=0;i<L.length;i++){
      const s=L[i];
      if(!faoRegenOn(s,function(){ return faoMovesAllReady(s); }))return false;
    }
    return true;
  }catch(e){ return false; }
}
function faoVisibleChanged(){
  // OEIL « Masquer / Afficher » : champ PUREMENT AFFICHAGE (ignore par faoOpSig, le
  // G-code ne change pas, l'export reste valide, aucun triangle). On DESSINE ce qui
  // est deja en memoire : ouvrir un document puis masquer une operation ne doit
  // JAMAIS declencher la regeneration des trajectoires (~90 s sur l'ebauche 3D).
  faoTouch();
  if(faoMovesPending()){
    if(!faoPrevWanted)faoPrevWanted='lecture'; // redraw en fin de lecture
    faoRefreshFaoUI();
    return;
  }
  // V0.99.46 : le dessin en place vaut encore -> on allume / éteint le sous-groupe de
  // l'opération (instantané) ; sinon redessin complet en lecture seule, comme avant.
  let n=faoPrevToggleFast();
  if(n<0)n=faoRefreshPreview(true);
  faoRefreshFaoUI();
  try{
    if(faoPrevMissing>0&&typeof faceEl!=='undefined'&&faceEl){
      let why='';
      try{
        const job=faoDoc();
        const ops=faoActiveOps(job).filter(function(o){ return !o||!o.hidden; });
        for(let i=0;i<ops.length;i++){
          const ck=faoOpMovesKey(ops[i],job), ch=faoOpMovesHit(ops[i]);
          if(ck!==null&&!(ch&&ch.key===ck)){ why=faoMovesWhyShort(job,ops[i]); if(why)break; }
        }
      }catch(e){}
      faceEl.textContent='FAO : '+faoPrevMissing+' operation(s) sans parcours en memoire'
        +' ('+n+' points affiches)'
        +(why?' — '+why:'')
        +' — « Tout régénérer » pour les produire.';
    }
    else if(n>0&&typeof faceEl!=='undefined'&&faceEl)
      faceEl.textContent='FAO : '+n+' points de parcours.';
  }catch(e){}
}
function faoReset(){
  // « Nouveau modèle » : la FAO repart de zéro — mode lecture fermé, fenêtre outils
  // fermée, traces retirées de la scène, posages et opérations remis au défaut.
  try{ if(typeof faoVw!=='undefined'&&faoVw)faoViewerClose(); }catch(e){}
  try{ if(typeof faoToolsWin!=='undefined'&&faoToolsWin)faoToolsWindowClose(); }catch(e){}
  try{ if(typeof doc!=='undefined'&&doc)delete doc.fao; }catch(e){} // faoRoot() recrée un posage propre
  try{ if(typeof sel!=='undefined'&&sel&&(sel.kind==='faoSetup'||sel.kind==='faoOp'))sel={kind:null,id:null}; }catch(e){}
  try{ faoViewerBtnUpdate(); }catch(e){}
  try{ faoChanged(); }catch(e){} // traces (0 pt désormais) + arbre + fiche
  // Rien à valider : sans opération active, un bouton « ⚠ Tout régénérer » ment
  // (il n'y a rien à générer) — le bouton revient au vert dès l'ouverture.
  try{
    if(!faoActiveOps(faoDoc()).length){ faoPrevStale=false; faoStaleUI(); }
  }catch(e){}
}
function faoNum(val,fn,w,step,title,h,k){
  // V0.11.15 : champ TEXTE décimal (un type=number refuse « L/2 ») — ƒx global, ↑/↓ = pas
  const i=document.createElement('input'); i.type='text'; i.inputMode='decimal'; i.className='fao-in fao-num';
  // valeur affichée arrondie (1,000000001 → 1) : jamais de chiffres parasites
  i.value=(typeof val==='number'&&isFinite(val))?String(+val.toFixed(4)):val;
  if(step)i.step=step;
  if(title)i.title=title;
  // V0.95.0 : champ lié à une valeur (h[k]) — formule ou paramètre gardés dans le champ et dans le
  // fichier, recalculés quand un paramètre change (51-parametres) ; branché AVANT le gestionnaire
  if(h&&k&&typeof parFx==='function')parFx(i,h,k,{keep:1});
  i.onchange=function(){ const v=parseFloat(String(i.value).replace(',','.')); if(isFinite(v)){ faoSnapshot(title); fn(v); faoChanged(); } };
  parNumKeys(i);
  return i; }
function faoNumFx(h,k,val,fn,w,step,title){ return faoNum(val,fn,w,step,title,h,k); }
function faoTxt(val,fn,w,title){
  const i=document.createElement('input'); i.type='text'; i.className='fao-in';
  i.value=val;
  if(title)i.title=title;
  i.onchange=function(){ faoSnapshot(title); fn(i.value); faoChanged(); };
  return i; }
function faoSel(opts,val,fn,title){
  const s=document.createElement('select'); s.className='fao-sel';
  opts.forEach(function(o){ const op=document.createElement('option');
    op.value=o[0]; op.textContent=o[1]; if(o[2])op.title=o[2]; s.appendChild(op); });
  s.value=val;
  if(title)s.title=title;
  s.onchange=function(){ faoSnapshot(title); fn(s.value); faoChanged(); };
  return s; }
function faoMini(t,fn,title){
  const b=document.createElement('button'); b.className='fao-mini'; b.textContent=t;
  if(title)b.title=title;
  b.onclick=function(){ faoSnapshot(title||('bouton « '+t+' »')); fn(); faoChanged(); };
  return b; }
function faoHelp(t){
  // Ligne d'aide sous un groupe de champs (néophytes : quoi mettre et pourquoi).
  const n=document.createElement('div');
  n.className='fao-help';
  n.textContent=t; return n; }
/* 2026-10-08-004 : lignes « Entrée » + « R entrée » communes aux fiches
   Poche / Contour / Ébauche 3D / Finition : sélection du mode (circ par
   défaut) et rayon du cercle d'entrée (défaut Ø/4). */
function faoEntryRows(rp,op,D){
  rp.appendChild(faoLab('Entrée'));
  rp.appendChild(faoSel([
    ['circ','Cercle · arc tangent','Rapide sur place, descente en Z à l\'ancre, arc tangent sur la passe — défaut.'],
    ['auto','Auto · hélice si possible','Hélice quand le vide fait ≥ 2×Ø, sinon rampe.'],
    ['helix','Hélice · descente circulaire','Creuse sa place en tournant : il faut un vide d\'au moins 2×Ø.'],
    ['ramp','Rampe · descente en biais','Descend en avançant le long de la passe : passe partout, plus lent.']],
    op.entry||'circ',function(v){op.entry=v;},
    'Manière de plonger dans la matière — jamais de plongée verticale.'));
  const dE=(isFinite(+D)&&+D>0)?+D:10;
  rp.appendChild(faoLab('Rayon d\'entrée'));
  rp.appendChild(faoNum(isFinite(+op.entryR)&&+op.entryR>0?+op.entryR:+(dE/4).toFixed(2),function(v){
    if(isFinite(v)&&v>0)op.entryR=v; else delete op.entryR;
  },44,0.1,
  'Rayon du cercle d\'entrée (mm) : le centre du cercle se place à ce rayon de l\'ancre, l\'arc arrive en tangence sur la passe. Défaut Ø/4 de l\'outil ; 0 = défaut.'));
  // V0.99.7 (« régler les valeurs de rampe, d'hélice, de rayon d'entrée pour chaque opération ») :
  // 0 = automatique (valeurs d'avant) ; lues pendant le calcul par faoEntryCfg / faoEntryCur
  const set=function(k,lo,hi){return function(v){if(isFinite(v)&&v>=lo&&v<=hi)op[k]=v;else delete op[k];};};
  const cur=function(k,lo,hi){const x=+op[k];return (isFinite(x)&&x>=lo&&x<=hi)?x:0;};
  // V0.99.88 (« tu proposes les valeurs que tu aurais mis en automatique et on peut les changer ») :
  // le champ montre la valeur proposée ; vide ou 0 = y revenir
  rp.appendChild(faoLab('Hélice : descente / tour'));
  rp.appendChild(faoNum(cur('helixPas',0.05,50)||+faoPasTourAuto(dE).toFixed(2),set('helixPas',0.05,50),44,0.1,
  'Descente de l\'hélice d\'entrée à chaque tour (mm). Valeur proposée : 10 % du Ø de l\'outil, 0,5 mm au moins ; changez-la à volonté (vide ou 0 = revenir à la valeur proposée).'));
  rp.appendChild(faoLab('Hélice : rayon maxi'));
  rp.appendChild(faoNum(cur('helixR',0.1,500),set('helixR',0.1,500),44,0.1,
  'Rayon maxi de l\'hélice d\'entrée (mm). Le logiciel prend la plus grande hélice qui tient dans la place libre ; ce réglage la limite (jamais plus grande que la place). 0 = automatique.'));
  // V0.99.88 : plus de pente maxi (°) — les rampes descendent en zigzag, X mm par aller-retour
  rp.appendChild(faoLab('Rampe : descente / tour'));
  rp.appendChild(faoNum(cur('rampTour',0.01,100)||+faoPasTourAuto(dE).toFixed(2),set('rampTour',0.01,100),44,0.1,
  'Descente des rampes à chaque tour (mm). Une rampe fait des allers-retours sur le début de sa passe (2 × Ø au plus) : '+
  'un aller-retour = un tour. Elle finit à son point de départ, à la cote, et la passe repart de là. '+
  'Valeur proposée : 10 % du Ø de l\'outil, 0,5 mm au moins ; changez-la à volonté (vide ou 0 = revenir à la valeur proposée).'));
}
/* 2026-10-08-003 : infos de mode en menu CONTEXTUEL — la fiche reste lisible
   (les blocs d'aide « trop en place » ont été retirés) : clic droit sur le
   select Mode de l'Ébauche 3D = popup avec le texte du mode CHOISI. Fermeture
   sur clic extérieur, Échap, ou changement de mode (voir le wrapper du select). */
let faoInfoBox=null, faoInfoOff=null;
function faoModeInfoClose(){
  if(faoInfoOff){ try{faoInfoOff();}catch(e){} faoInfoOff=null; }
  if(faoInfoBox){
    try{ faoInfoBox.remove(); }catch(e){}
    // Le harnais de test stub remove() : on désactive aussi la classe pour que
    // « popup fermé » soit observable partout (inoffensif côté navigateur).
    try{ faoInfoBox.className='fao-ctx-off'; }catch(e){}
    faoInfoBox=null;
  }
}
function faoModeInfoShow(x,y,text){
  faoModeInfoClose();
  const b=document.createElement('div');
  b.className='fao-ctx';
  b.textContent=text;
  try{ b.style.left=Math.max(4,x)+'px'; b.style.top=Math.max(4,y)+'px'; }catch(e){}
  try{ document.body.appendChild(b); }catch(e){ return; }
  faoInfoBox=b;
  try{
    const away=function(e){
      if(faoInfoBox&&e&&e.target&&faoInfoBox.contains&&faoInfoBox.contains(e.target))return;
      faoModeInfoClose();
    };
    const key=function(e){ if(!e||e.key==='Escape'||e.keyCode===27)faoModeInfoClose(); };
    window.addEventListener('pointerdown',away);
    window.addEventListener('keydown',key);
    faoInfoOff=function(){
      try{ window.removeEventListener('pointerdown',away); }catch(e){}
      try{ window.removeEventListener('keydown',key); }catch(e){}
    };
  }catch(e){}
}
function faoCard(){
  const d=document.createElement('div');
  d.className='fao-card';
  return d; }
function faoRefreshFaoUI(){
  try{ faoRenderTree(); }catch(e){}
  try{
    if(typeof sel!=='undefined'&&sel&&sel.kind&&(sel.kind==='faoSetup'||sel.kind==='faoOp')
      &&typeof renderProps==='function')renderProps();
  }catch(e){}
  faoStaleUI();
}
let faoTreeWrapEl=null; // ref réelle du panneau arbre FAO (la lecture par id est ambiguë sous stub)
let faoAddBarEl=null;   // barre des 7 +usinage posée sur la vue 3D
let faoWrapEl=null;     // colonne de droite #faoWrap : barre des +usinage + panneau FAO
let faoFolded=false;    // panneau FAO rabattu sur sa droite (persisté en localStorage)
let faoCntEl=null;      // contenu .fao-cnt (ref réelle pour le repli programmatique)
let faoTogEl=null;      // onglet #faoToggle (ref réelle : lecture par id ambiguë sous stub)
function faoFoldSet(f){ // replier/déplier SANS toucher à localStorage (clic manuel = persistance)
  if(!faoTreeWrapEl||!faoCntEl||!faoTogEl)return;
  faoFolded=!!f;
  try{faoCntEl.style.display=faoFolded?'none':'';}catch(e){}
  try{faoTreeWrapEl.classList.toggle('folded',faoFolded);}catch(e){}
  faoTogEl.textContent=faoFolded?'❮':'❯';
  faoTogEl.title=faoFolded?'Déplier le panneau FAO':'Rabattre le panneau FAO sur la droite';
  if(faoAddBarEl)faoAddBarEl.style.display=faoFolded?'none':'';
  try{viewCenterShift();}catch(e){} // V0.2.5 : le pivot suit la zone visible
}
function faoInitUI(){
  if(typeof document==='undefined')return;
  try{
    if(typeof window!=='undefined'&&window.addEventListener&&!faoVwEsc){
      faoVwEsc=true; // une seule fois
      window.addEventListener('keydown',function(e){
        if(e.key!=='Escape')return;
        if(faoToolsWin){ faoToolsWindowClose(); return; } // fenêtre outils d'abord
        if(faoVw){
          faoViewerClose();
          faoViewerMsg('FAO : mode lecture usinage quitté (Échap) — traces ré-affichées.');
        }
      });
    }
    // 7 boutons d'ajout : sur la vue 3D (même pilule que #viewbar), posés sur la
    // colonne de droite AU-DESSUS du panneau FAO — masqués dès que ce panneau est
    // rabattu. Le panneau FAO coule lui-même sous la barre dans la même colonne.
    if(!faoAddBarEl){
      const barHost=document.getElementById('vpwrap')||document.body;
      if(barHost){
        // colonne de droite #faoWrap : barre des +usinage puis panneau FAO
        let col=null;
        const sib=barHost.children||[];
        for(let i=0;i<sib.length;i++){ if(sib[i]&&sib[i].id==='faoWrap'){col=sib[i];break;} }
        if(!col){ col=document.createElement('div'); col.id='faoWrap'; barHost.appendChild(col); }
        faoWrapEl=col;
        const bar=document.createElement('div');
        bar.id='faoAddBar';
        bar.className='fao-addbar'; // pilule : meme panneau que #viewbar (faoUiCss)
        const lab=document.createElement('span');
        lab.className='fao-addlab';
        lab.textContent='+ Usinage';
        lab.title='Ajouter une opération d’usinage au posage courant — sa fiche s’ouvre dans le panneau de droite.';
        bar.appendChild(lab);
        faoAddOpsSpec().forEach(function(a){
          const nm=a[1].replace(/^\+ /,'');
          const b=document.createElement('button');
          b.textContent=nm;
          b.title='Ajouter une opération « '+nm+' » au posage courant (puis sa fiche s’ouvre à droite)';
          b.onclick=function(){
            if(a[0]==='pattern'){ faoPatternNew(); return; } // reprend les opérations sélectionnées
            if(a[0]==='gamme3d'){ faoG3New(faoSetup()); return; } // V1.5.7 : ébauche, reprise, finitions, un outil chacune
            if(a[0]==='chamfauto'){ faoChaNew(faoSetup()); return; } // V1.6.3 : chanfreins reconnus + ébavurage
            try{
              if(faoSetup().proc==='tour'){ faoViewerMsg('Posage tour : les opérations de fraisage vont dans un posage de fraisage — choisissez-en un dans l’arbre FAO.'); return; }
              const op=faoOpDefaults(a[0]);
              if(!op)return;
              const s=faoSetup();
              faoSnapshot('nouvelle opération « '+nm+' »');
              s.ops.push(op);
              // V0.33.2 : Perçage sur des trous sélectionnés → gamme posée d'office
              const g=op.type==='drill'&&typeof faoDrillFromSel==='function'?faoDrillFromSel(s,op):null;
              faoChanged();
              faoSelectOp(s.id,(g&&g.length?g[0]:op).id);
            }catch(e){}
          };
          bar.appendChild(b);
        });
        col.appendChild(bar);
        faoAddBarEl=bar;
      }
    }
    if(!faoTreeWrapEl){
      const host=faoWrapEl||document.getElementById('vpwrap')||document.body;
      const w=document.createElement('div');
      w.id='faoTreeWrap'; // habillage entièrement en CSS injecté (faoUiCss)
      // onglet de repli — procédé identique à l'arbre des corps (src/95-toolbar.js)
      const tog=document.createElement('button');
      tog.id='faoToggle';
      tog.textContent='❯';
      tog.title='Rabattre le panneau FAO sur la droite';
      w.appendChild(tog);
      const cnt=document.createElement('div');
      cnt.className='fao-cnt';
      w.appendChild(cnt);
      const t=document.createElement('div');
      t.className='fao-title';
      t.textContent='FAO · posages';
      cnt.appendChild(t);
      const tree=document.createElement('div'); tree.id='faoTree'; cnt.appendChild(tree);
      const grp=function(label){ const g=document.createElement('div'); g.className='fao-h'; g.textContent=label; return g; };
      const row=function(){ const d=document.createElement('div'); d.className='fao-actions'; return d; };
      // Les 7 +usinage vivent sur la vue 3D (faoAddBar) ; ici les ACTIONS du
      // posage, regroupées sous un libellé qui dit ce que le bouton fait.
      // V0.23.27 : en interface moderne ces actions sont dans le bandeau
      // supérieur (qui clique ces boutons) — masquées par CSS (.fao-dup).
      const dup=function(e){ e.className=(e.className?e.className+' ':'')+'fao-dup'; return e; };
      cnt.appendChild(dup(grp('Posage')));
      const r1=dup(row());
      const add=document.createElement('button'); add.textContent='+ Posage';
      add.title='Nouveau posage (machine, origine, brut propres).';
      add.onclick=function(){
        try{
          const r=faoRoot();
          faoSnapshot('nouveau posage');
          const s=faoDefaultSetup(); s.name='POSAGE'+(r.setups.length+1);
          r.setups.push(s); r.activeSetupId=s.id;
          faoChanged();
        }catch(e){}
      };
      r1.appendChild(add);
      // V1.2.7 : posage de tournage (tour 2 axes)
      const addT=document.createElement('button'); addT.id='faoTourBtn'; addT.textContent='+ Posage tour';
      addT.title='Nouveau posage de tournage : la pièce tourne autour de son axe, outils de tour, programme Fagor 8065 T ou Siemens 840D T.';
      addT.onclick=function(){ tourNewSetup(); };
      r1.appendChild(addT);
      const tw=document.createElement('button'); tw.id='faoToolsBtn'; tw.textContent='Outils';
      tw.title='Bibliothèque d\'outils du posage : fenêtre flottante (Échap ou ✕ pour fermer).';
      tw.onclick=function(){ faoToolsWindowToggle(); };
      r1.appendChild(tw);
      // V0.23.20 : copier / coller (88-fao-81-copier-coller.js) — mêmes actions que Ctrl+C / Ctrl+V
      const bc=document.createElement('button'); bc.id='faoCopyBtn'; bc.textContent='Copier';
      bc.title='Copier les opérations sélectionnées (Ctrl+clic / Maj+clic pour en prendre plusieurs) ou le posage sélectionné en entier — Ctrl+C.';
      bc.onclick=function(){ if(!faoCopy())faoClipMsg('sélectionnez une ou plusieurs opérations, ou un posage, avant de copier.'); };
      r1.appendChild(bc);
      const bv=document.createElement('button'); bv.id='faoPasteBtn'; bv.textContent='Coller';
      bv.title='Coller : des opérations dans le posage actif (après l’opération sélectionnée), un posage après le posage actif — Ctrl+V.';
      bv.onclick=function(){ faoPasteBtn(); };
      r1.appendChild(bv);
      cnt.appendChild(r1);
      cnt.appendChild(dup(grp('Exécution')));
      const r2=dup(row());
      const bvw=document.createElement('button'); bvw.id='faoVwBtn';
      bvw.textContent=faoVw?'■ Quitter l\'usinage':'▶ Usinage';
      bvw.title='Viewer d\'usinage : cache les traces, anime l\'outil le long du parcours (Échap pour sortir).';
      bvw.onclick=function(){ faoViewerToggleSansGel(); };
      faoVwBtn=bvw;
      r2.appendChild(bvw);
      // 2026-10-13-003 : cycle d'affichage des rapides (tous / fondus /
      // masqués) — recoloration seule, aucune régénération. État persisté.
      try{ const rv=localStorage.getItem('minifusion_faoRap');
        if(rv==='fondu'||rv==='masque')faoViewerRap=rv; }catch(e){}
      const brap=document.createElement('button'); brap.id='faoRapBtn';
      brap.textContent=faoViewerRapLabel(faoViewerRap);
      brap.title='Rapides (jaune) et remontées (magenta) : ✓ bien visibles — ~ fondus (8 %, contexte sans bruit) — ✕ masqués (coupe et entrées seules).';
      brap.onclick=function(){ faoViewerRapNext(); };
      faoVwRapBtn=brap;
      r2.appendChild(brap);
      cnt.appendChild(r2);
      // Tout régénérer : en bas d'Exécution, toujours visible — régénère TOUTES
      // les trajectoires ; les traces masquées ligne par ligne le RESTENT masquées.
      const bg=document.createElement('button'); bg.id='faoGenBtn'; faoGenBtnEl=bg;
      bg.className='fao-gen fao-dup';
      bg.textContent='Tout régénérer';
      bg.title='Régénère les trajectoires de tous les posages non gelés (même celles à jour) ;'
        +' les posages gelés et les opérations désactivées gardent les leurs. Les traces'
        +' masquées ligne par ligne le restent — masquez-les à la main.';
      bg.onclick=function(){
        // 2026-10-09-005 : flux progressif — les courbes apparaissent pendant
        // la génération (le bouton est grisé le temps du calcul).
        if(bg.disabled)return;
        bg.disabled=true;
        const done=function(){ try{ bg.disabled=false; }catch(e){} };
        try{
          Promise.resolve(faoPreviewGenerateAsync()).then(function(){
            try{ faoRefreshFaoUI(); }catch(e){}
            done();
          },function(e){
            try{ if(typeof console!=='undefined'&&console&&console.log)console.log('regen',e); }catch(e2){}
            try{ faoRefreshFaoUI(); }catch(e){}
            done();
          });
        }catch(e){ done(); }
      };
      cnt.appendChild(bg);
      cnt.appendChild(dup(grp('Export')));
      const r4=dup(row());
      const be=document.createElement('button'); be.id='faoExportBtn'; faoExportBtnEl=be; be.className='primary'; be.textContent='Exporter G-code';
      be.title='Exporte un programme par posage actif (non gelé) : G-code Siemens 840D ou Fagor 8065 (.mpf / .nc). Clic droit sur un posage = son G-code seul.';
      be.onclick=function(){ faoExport(); };
      r4.appendChild(be);
      cnt.appendChild(r4);
      faoViewerBtnUpdate();
      // Refs du repli programmatique (session d'esquisse) posées AVANT la
      // restauration initiale, qui passe par fold() → faoFoldSet.
      faoTreeWrapEl=w;faoCntEl=cnt;faoTogEl=tog;
      // Repli : contenu masqué, onglet seul au bord droit, barre 3D masquée —
      // état persisté comme l'arbre des corps (clic de l'onglet seul).
      const fold=function(){
        faoFoldSet(!faoFolded);
        try{ localStorage.setItem('minifusion_faoFolded',faoFolded?'1':'0'); }catch(e){}
      };
      tog.onclick=fold;
      try{ if(localStorage.getItem('minifusion_faoFolded')==='1')fold(); }catch(e){}
      host.appendChild(w);
    }
    faoRenderTree();
  }catch(e){}
}
function faoRenderTree(){
  let tree=null;
  try{ tree=document.getElementById('faoTree'); }catch(e){ return; }
  try{ if(typeof mfFaoProcSync==="function")mfFaoProcSync(); }catch(e){} // V1.2.7 : ruban FAO en mode Fraisage ou Tournage, selon le posage actif
  if(!tree)return;
  // V0.99.86 : lignes refaites -> le survol en cours s'arrête (il reprend au prochain mouvement de souris)
  try{ if(typeof faoSurvolFin==='function')faoSurvolFin(); }catch(e){}
  try{
    tree.innerHTML='';
    const r=faoRoot();
    const isSel=function(kind,id){ try{
      return typeof sel!=='undefined'&&sel&&sel.kind===kind&&sel.id===id;
    }catch(e){ return false; } };
    r.setups.forEach(function(s,si){
      const h=document.createElement('div');
      const struck=typeof faoSetupStruck==='function'&&faoSetupStruck(s);
      h.className='fao-setup'+(isSel('faoSetup',s.id)?' sel':'')+(struck?' struck':'');
      // ▼/▶ : replie les opérations de CE posage — l'état (s.open) est dans le
      // document, donc enregistré/chargé avec la sauvegarde. Déplié par défaut.
      const open=s.open!==false;
      const tri=document.createElement('span');
      tri.className='fao-tri';
      tri.textContent=open?'▼':'▶';
      tri.title=open?'Replier les opérations de ce posage':'Déplier les opérations de ce posage';
      tri.onclick=function(ev){
        try{ if(ev&&ev.stopPropagation)ev.stopPropagation(); }catch(e){}
        s.open=!open;
        faoTouch(); // champ purement UI : persiste dans doc.fao + re-rend l'arbre, sans rien recalculer
      };
      h.appendChild(tri);
      const sl=document.createElement('span');
      sl.textContent=(s.proc==='tour'?'⊙ ':'▤ ')+s.name+' · '+(s.proc==='tour'&&typeof tourPostOf==='function'?tourPostOf(s).label:(FAO_POSTS[s.machine||s.post]?FAO_POSTS[s.machine||s.post].label:s.machine))
        +(faoOrientOn(s)?(' · 3+2 B'+faoOrient(s).b+' C'+faoOrient(s).c):'')
        +({tool:' · par outil',num:' · par n° d’outil'}[faoToolOrder(s)]||''); // V0.99.76
      h.appendChild(sl);
      h.title='Clic = fiche du posage dans le panneau droit'
        +(open?'':' · opérations repliées (clic sur la flèche pour les rouvrir)');
      if(struck)h.title='Posage GELÉ : ses opérations sont désactivées (clic droit → « Dégeler » rend à chacune son état d’avant) · '+h.title;
      h.title+=' · Clic droit = menu du posage (G-code de ce posage, geler, copier)';
      h.onclick=function(){ faoSelectSetup(s.id); };
      h.oncontextmenu=function(ev){ try{ ev.preventDefault(); ev.stopPropagation(); }catch(e){}
        faoSelectSetup(s.id); if(typeof faoSetupCtx==='function')faoSetupCtx(ev.clientX,ev.clientY,s.id); };
      tree.appendChild(h);
      if(open)faoWallsTree(tree,s,isSel); // V0.23.20 : esquisses et corps FAO du posage
      if(open)(s.ops||[]).forEach(function(op,i){
        // ●/○ = ACTIVÉE (entre dans le G-code) — indépendant de « Masquer » : une
        // opération désactivée est absente du programme, une opération masquée
        // est dans le programme mais ses TRACES ne s'affichent pas en 3D.
        const hid=op.hidden===true;
        const off=op.on===false;
        const d=document.createElement('div');
        d.className='fao-op'+(isSel('faoOp',op.id)||faoMultiHas(s.id,op.id)?' sel':'')
          +(off?' isoff':'')+(hid?' ishid':'')+(struck?' struck':'');
        d.title='Clic = fiche dans le panneau droit · double-clic sur le nom = renommer · Ctrl+clic / Maj+clic = plusieurs opérations (Ctrl+C / Ctrl+V, Suppr = supprimer, Ctrl+Z = rétablir)'
          +(hid?' — traces masquées dans la 3D (opération toujours active)':'');
        // V1.35.11 : « Ébauche uniquement » / « Finition uniquement » — l'opération écartée reste dans la liste, estompée
        if(!off&&faoSeulSaute(s,op)){ d.style.opacity='0.55'; d.title='Hors du programme : « Ébauche uniquement » ou « Finition uniquement » est cochée dans l’onglet Finition.'; }
        const eye=document.createElement('span');
        eye.textContent=off?'○':'●';
        eye.className='eye '+(off?'off':'on');
        eye.title='Activer / désactiver (entre dans le G-code)';
        if(struck)eye.title='Posage gelé : dégelez-le (clic droit sur le posage) pour activer ou désactiver cette opération';
        eye.onclick=function(ev){ try{ if(ev&&ev.stopPropagation)ev.stopPropagation(); }catch(e){}
          if(struck){ faoClipMsg('posage « '+s.name+' » gelé — clic droit sur le posage → « Dégeler » d’abord.'); return; }
          faoSnapshot('activer/désactiver « '+faoOpShortLabel(op)+' »');
          op.on=!(op.on!==false); faoChanged(); };
        const lb=document.createElement('span'); lb.className='lb';
        const own=faoPatternOwner(s,op); // V0.99.73 : une répétition peut être répétée
        lb.textContent=(i+1)+'. '+faoOpShortLabel(op)+(own?(' ↻'+(s.ops.indexOf(own)+1)):'');
        lb.ondblclick=function(ev){ try{ ev.stopPropagation(); ev.preventDefault(); }catch(e){}
          if(struck){ faoClipMsg('posage « '+s.name+' » gelé — clic droit sur le posage → « Dégeler » d’abord.'); return; }
          faoOpRenameInline(lb,op,(i+1)+'. '); }; // V1.5.20 : renommer
        if(own)lb.title='Répétée par la répétition n° '+(s.ops.indexOf(own)+1)+' : usinée à la place de la répétition, sur toutes ses copies';
        const tool=faoToolById(s,op.toolId);
        const badge=document.createElement('span');
        badge.className='badge';
        badge.textContent=faoIsPattern(op)?('['+(op.srcs||[]).length+' op.]'):('[T'+(tool.num||'?')+']');
        // Masquer / Afficher : traces d'UNE opération, à l'extrême droite (l'œil
        // d'activation reste le premier enfant : ordre contractuel des tests).
        const mb=document.createElement('span');
        mb.className='hbtn'+(hid?' on':'');
        mb.textContent=hid?'Afficher':'Masquer';
        mb.title=hid
          ?'Ré-afficher les traces de cette opération dans la 3D (le G-code n a jamais changé)'
          :'Masquer UNIQUEMENT les traces de cette opération dans la 3D — l opération reste active et exportée';
        mb.onclick=function(ev){ try{ if(ev&&ev.stopPropagation)ev.stopPropagation(); }catch(e){}
          faoSnapshot((hid?'ré-afficher':'masquer')+' les traces de « '+faoOpShortLabel(op)+' »');
          op.hidden=!hid; faoVisibleChanged(); };
        d.appendChild(eye); d.appendChild(lb); d.appendChild(badge);
        if(faoEnCours(op))d.appendChild(faoHorlogeEl('Parcours de cette opération en cours de calcul…')); // V1.5.2
        else if(op.stale===true){
          const sk=document.createElement('span');
          sk.className='stalei';
          sk.textContent=String.fromCharCode(0x26a0);
          const enCours=typeof faoRegenAttente!=='undefined'&&faoRegenAttente&&faoRegenAttente.has(op);
          if(enCours){
            // « Tout régénérer » en cours : le triangle reste jusqu'à la fin de CETTE opération
            sk.title='Parcours en cours de calcul (Tout régénérer) : le triangle disparaîtra quand cette opération sera finie.';
            sk.style.opacity='0.6';
            sk.onclick=function(ev){ try{ if(ev&&ev.stopPropagation)ev.stopPropagation(); }catch(e){} };
          }else{
          const why=faoStaleWhy(op,s);
          sk.title='Parcours à régénérer : CETTE opération a changé. Clic = ne régénérer'
            +' que cette opération (le bouton « Tout régénérer » régénère tout).'
            +(why?(' '+why):'');
          sk.onclick=function(ev){
            try{ if(ev&&ev.stopPropagation)ev.stopPropagation(); }catch(e){}
            faoRegenOpStream(s.id,op.id);
          };
          }
          d.appendChild(sk);
        }
        d.appendChild(mb);
        d.onclick=function(ev){
          // V1.5.25 : le 1er clic redessine l'arbre (faoSelectOp) — le navigateur n'émet alors jamais
          // « dblclick » sur la ligne (Fred : « J'ai beau faire double clic, mais rien ! ») : deux clics
          // sur la même opération en moins de 0,5 s = renommer
          const t=Date.now(),dbl=!(ev&&(ev.ctrlKey||ev.metaKey||ev.shiftKey))&&faoOpClic.id===op.id&&t-faoOpClic.t<500;
          faoOpClic={id:dbl?null:op.id,t:t};
          if(dbl&&lb.contains(ev.target)){ lb.ondblclick(ev); return; }
          if(faoMultiClick(ev,s,op))return; faoSelectOp(s.id,op.id); };
        // V0.99.86 (demande de Fred) : survol = l'opération seule en couleurs dans la vue,
        // même masquée ; les autres en gris le temps du survol (src/88-fao-61-survol.js)
        d.onmouseenter=function(){ faoSurvolPrevoir(op,d); };
        d.onmouseleave=function(){ faoSurvolFin(); };
        tree.appendChild(d);
      });
    });
  }catch(e){}
  try{ faoWalls3D(); }catch(e){} // V0.23.20 : corps et esquisses FAO dans la vue
  try{ if(typeof mfFaoArbreSync==='function')mfFaoArbreSync(tree); }catch(e){} // V1.1.13 : habillage des interfaces du futur (97-interface-themes-futur)
}
/* V1.5.20 (Fred, 04/12 : « Il faut pouvoir renommer une opération ») : op.name = nom choisi par
   l'utilisateur ; vide = nom automatique (faoOpAutoLabel). Il remplace le nom dans l'arbre, la fiche,
   le bouton Annuler et les commentaires du programme (faoOpLabel) ; sans effet sur le parcours
   (exclu de faoOpSig). Renommer : double-clic dans l'arbre, ou champ « Nom » de la fiche. */
function faoOpNomSet(op,v){
  const n=String(v==null?'':v).replace(/[\r\n\t]+/g,' ').trim().slice(0,64);
  if(n&&n!==faoOpAutoLabel(op))op.name=n;else delete op.name;
}
function faoOpNomRow(op){
  const r=faoRow();
  r.appendChild(faoLab('Nom'));
  const t=faoTxt(op.name||'',function(v){ faoOpNomSet(op,v); },0,'renommer l’opération');
  t.placeholder=faoOpAutoLabel(op);
  t.title='Nom de l’opération (arbre, programme) — vide = nom automatique « '+faoOpAutoLabel(op)+' ». Aussi : double-clic sur l’opération dans l’arbre.';
  t.style.flex='1';
  r.appendChild(t);
  return r;
}
let faoOpClic={id:null,t:0}; // V1.5.25 : dernier clic sur une opération de l'arbre (double-clic = renommer)
function faoOpRenameInline(lb,op,prefix){
  // éditeur en place dans la ligne de l'arbre : Entrée = garder, Échap = annuler, vide = nom automatique
  if(!lb||lb.querySelector('input'))return;
  const inp=document.createElement('input');inp.type='text';inp.className='fao-in fao-rename';
  inp.value=faoOpShortLabel(op);inp.placeholder=faoOpAutoLabel(op);
  inp.style.cssText='width:calc(100% - 2.5em);font:inherit;padding:0 3px;';
  lb.textContent=prefix;lb.appendChild(inp);
  let fini=false;
  const fin=function(ok){
    if(fini)return;fini=true;
    const v=inp.value,av=op.name||'';
    if(ok){const n=String(v).replace(/[\r\n\t]+/g,' ').trim();
      const nv=(n&&n!==faoOpAutoLabel(op))?n.slice(0,64):'';
      if(nv!==av){faoSnapshot('renommer « '+faoOpShortLabel(op)+' »');faoOpNomSet(op,v);faoChanged();return;}}
    faoRenderTree();
  };
  ['click','dblclick','mousedown'].forEach(function(k){inp.addEventListener(k,function(e){e.stopPropagation();});});
  inp.onkeydown=function(e){e.stopPropagation();if(e.key==='Enter'){e.preventDefault();fin(true);}else if(e.key==='Escape'){e.preventDefault();fin(false);}};
  inp.onblur=function(){fin(true);};
  inp.focus();inp.select();
}
function faoOpShortLabel(op){
  if(op&&typeof op.name==='string'&&op.name.trim())return op.name.trim(); // V1.5.20 : nom choisi
  return faoOpAutoLabel(op);
}
function faoOpAutoLabel(op){
  if(faoIsPattern(op)){ try{ return faoPatternLabel(faoSetupOfOp(op),op); }catch(e){ return 'Répétition'; } }
  if(typeof tourOpIs==='function'&&tourOpIs(op))return tourOpLabel(op);
  const n={facing:'Surfaçage',pocket:'Poche',chamfer:'Chanfrein',contour:'Contour',slotcut:'Découpe 3 tailles',pocketisl:'Poche à îlots',troch:'Trochoïdal',drill:'Perçage',
    rough3d:'Ébauche 3D',geofinish:'Finition 3D',geodesic:'Géodésique'}[op.type]||op.type;
  if(op.type==='rough3d'&&op.finDe)return 'Finition de l’ébauche'; // V1.5.1 : opération liée
  if(op.type==='contour'&&op.finDe)return 'Finition du contour'; // liée à un Contour
  if(op.type==='troch'&&op.finDe)return 'Finition du trochoïdal'; // V1.35.9 : liée à un Trochoïdal
  if(op.type==='chamfer'&&op.auto)return op.chaModele===false?'Ébavurage':'Chanfreins auto'; // V1.6.3
  if(op.g3&&FAO_G3_NOMS[op.g3]&&op.type===(op.g3==='eb'||op.g3==='rep'?'rough3d':'geofinish'))return FAO_G3_NOMS[op.g3]; // V1.5.7 : gamme 3D
  if(op.type==='geofinish'&&op.traj==='parois')return 'Finition parois'; // V1.5.26
  if(op.type==='drill'){
    // 2026-10-15-013 : libellé selon le cycle et les trous (« Taraudage M8 (4) »).
    if(op.src!=='model')return n+' ('+(op.pts||[]).length+')';
    const H=op.holes||[],c=op.cycle||'drill';
    const fr=function(v){return String(+(+v).toFixed(2)).replace('.',',');};
    const rm=H.find(function(x){return x.ream;});
    if(c==='spot')return (op.gRole==='fraisure'?'Fraisure':'Pointage')+' ('+H.length+')';
    if(c==='cskball')return 'Fraisure boule ('+H.length+')'; // V1.8.25
    if(c==='ream')return 'Alésage'+(H.length?' Ø'+fr(H[0].d):'')+(rm?' '+rm.ream.tol:'')+' ('+H.length+')';
    if(c==='helix'&&rm)return 'Alésage fraisé Ø'+fr(H[0].d)+' '+rm.ream.tol+' ('+H.length+')';
    if(op.gRole==='pretrou')return 'Pré-trou d’alésage'+(H.length?' Ø'+fr(H[0].d):'')+' ('+H.length+')';
    if(c==='helix')return 'Lamage fraisé'+(H.length?' Ø'+fr(H[0].d):'')+' ('+H.length+')';
    if(c==='thmill'){const h=H.find(function(x){return x.thread;});return 'Filetage fraisé'+(h&&typeof holeThreadLabel==='function'?' '+holeThreadLabel(h.thread):'')+' ('+H.length+')';} // V1.3.34
    if(c==='tap'){const h=H.find(function(x){return x.thread;});return 'Taraudage'+(h&&typeof holeThreadLabel==='function'?' '+holeThreadLabel(h.thread):'')+' ('+H.length+')';}
    return n+(H.length?' Ø'+fr(H[0].d):'')+' ('+H.length+')';
  }
  return n;
}
function faoSelectSetup(id){
  try{
    if(typeof mfCloseMenus==='function')mfCloseMenus();
    const r=faoRoot(); r.activeSetupId=id;
    sel={kind:'faoSetup',id:id}; faoMulti=[];
    if(typeof renderTree==='function')renderTree();
    if(typeof renderProps==='function')renderProps();
    faoRenderTree();
  }catch(e){}
}
function faoSelectOp(setupId,opId){
  try{
    if(typeof mfCloseMenus==='function')mfCloseMenus();
    const r=faoRoot(); r.activeSetupId=setupId;
    sel={kind:'faoOp',id:opId,setup:setupId}; faoMulti=[];
    if(typeof renderTree==='function')renderTree();
    if(typeof renderProps==='function')renderProps();
    faoRenderTree();
  }catch(e){}
}
/* ----- bibliothèque d'outils : src/89-fao-outils.js (faoToolsElement, 2026-10-15-010) ----- */
/* ----- fenêtre flottante : bibliothèque d'outils du posage actif ----- */
let faoToolsWin=null, faoToolsWinX=null, faoToolsWinBody=null, faoToolsWinT=null;
function faoToolsWindowOpen(){
  // Fenêtre dédiée (au lieu de faire défiler la fiche posage) : créée à la volée,
  // contenu RECONSTRUIT à chaque ouverture (setup actif du moment), fermable ✕ / Échap.
  // Refs globales (pattern viewer) — jamais de relecture par id.
  try{
    if(!faoToolsWin){
      const host=(document.getElementById('vpwrap')||document.body);
      const w=document.createElement('div'); w.id='faoToolsWin';
      w.className='fao-win fao-toolwin'; // grande fenêtre : liste à gauche, fiche à droite (2026-10-15-010)
      const h=document.createElement('div');
      h.className='fao-win-h';
      const ht=document.createElement('div'); ht.id='faoToolsWinT';
      ht.className='fao-win-t';
      h.appendChild(ht);
      const xb=document.createElement('button'); xb.id='faoToolsWinX'; xb.textContent='✕';
      xb.className='fao-win-x'; xb.title='Fermer la fenêtre (Échap aussi)';
      xb.onclick=function(){ faoToolsWindowClose(); };
      h.appendChild(xb);
      w.appendChild(h);
      const body=document.createElement('div'); body.id='faoToolsWinBody';
      w.appendChild(body);
      host.appendChild(w);
      faoToolsWin=w; faoToolsWinX=xb; faoToolsWinBody=body; faoToolsWinT=ht;
    }
    const setup=faoSetup();
    if(faoToolsWinT)faoToolsWinT.textContent='Bibliothèque d’outils · '+((setup&&setup.name)||'posage');
    if(faoToolsWinBody){ faoToolsWinBody.innerHTML=''; faoToolsWinBody.appendChild(faoToolsElement(setup)); }
    faoToolsWin.style.display='block';
    return true;
  }catch(e){ faoViewerMsg('Outils : '+((e&&e.message)||e)); return false; }
}
function faoToolsWindowClose(){
  const w=faoToolsWin;
  try{ if(w&&w.parentNode)w.parentNode.removeChild(w); }catch(e){}
  try{ if(w)w.style.display='none'; }catch(e){}
  faoToolsWin=null; faoToolsWinX=null; faoToolsWinBody=null; faoToolsWinT=null;
}
function faoToolsWindowToggle(){
  try{ const s=faoSetup(); if(s&&s.proc==='tour'){ faoSelectSetup(s.id); return false; } }catch(e){} // tour : outils dans la fiche du posage
  if(faoToolsWin){ faoToolsWindowClose(); return false; }
  return faoToolsWindowOpen();
}
/* ----- fiche d'opération (élément réutilisable) ----- */
function faoToolOpts(setup){
  return (setup.tools||[]).map(function(t){
    const sf=faoToolSF(t,setup);
    return [t.id,'T'+t.num+' '+t.name+' (S'+sf.s+' F'+sf.f+')']; });
}
/* ----- plans de dégagement/retrait : rangées « référence + décalage » ----- */
// 2026-10-08-002 — composants partagés fiche posage / fiche opération.
function faoPlaneRefOpts(allowRetract,allowMM){
  const o=[];
  if(allowRetract)o.push(['retrait','Hauteur de retrait']);
  for(let i=0;i<FAO_PLANE_REFS.length;i++){
    const r=FAO_PLANE_REFS[i][0];
    if(!allowMM&&(r==='max'||r==='min'))continue;
    o.push([FAO_PLANE_REFS[i][0],FAO_PLANE_REFS[i][1]]);
  }
  return o;
}
function faoPlaneSet(owner,which,pl){
  // Écrit SEULEMENT le plan touché (l'autre reste hérité du posage). Écriture
  // pure : le widget appelant (faoSel/faoNum/faoMini) prend déjà le snapshot
  // d'annulation et appelle faoChanged(). Sur le posage, l'ancien champ
  // absolu (safeZ/retract) devient redondant : supprimé (une seule source).
  owner.planes=owner.planes||{};
  owner.planes[which]=pl;
  if(owner.ops!==undefined&&owner.stock!==undefined){
    if(which==='clear')delete owner.safeZ;
    if(which==='retr')delete owner.retract;
  }
}
function faoPlaneRow(which,label,pl,job,op,tgt){
  // tgt={setupId,opId} pour le picking « face ». Conteneur = ligne principale
  // (+ 2 lignes de sous-références pour max/min) + valeur résolue à droite.
  const owner=op||job;
  const isMM=(pl.ref==='max'||pl.ref==='min');
  const set=function(np){ faoPlaneSet(owner,which,np); };
  const z=faoPlaneZ(pl,op,job,0);
  const tip='Référence « '+label+' » : valeur = Z de la référence + décalage '+
    '(mm), toujours ramenée au-dessus du dessus du brut.';
  const box=document.createElement('div');
  const row=faoRow();
  row.appendChild(faoLab(label));
  row.appendChild(faoSel(faoPlaneRefOpts(which==='clear',true),pl.ref,function(v){
    if(v===pl.ref)return;
    if(v==='max'||v==='min'){
      const s1=(pl.ref==='max'||pl.ref==='min')?pl.s1:
        {ref:pl.ref,dz:isFinite(+pl.dz)?+pl.dz:0,fz:pl.fz};
      const s2=(pl.ref==='max'||pl.ref==='min')?pl.s2:{ref:'brutHaut',dz:0};
      set({ref:v,s1:s1,s2:s2});
    }else{
      const s=(pl.ref==='max'||pl.ref==='min')?(pl.s1||{ref:'brutHaut',dz:0}):pl;
      const np={ref:v,dz:isFinite(+s.dz)?+s.dz:0};
      if(v==='face')np.fz=isFinite(+s.fz)?+s.fz:
        (isFinite(z)?Math.round((z-np.dz)*100)/100:0);
      set(np);
    }
  },tip));
  if(!isMM){
    row.appendChild(faoNumFx(pl,'dz',isFinite(+pl.dz)?+pl.dz:0,function(v){
      set(Object.assign({},pl,{dz:v}));
    },48,0.5,'Décalage « '+label+' » (mm, ±) ajouté à la référence.'));
    if(pl.ref==='face')row.appendChild(faoMini('Sélect.',function(){
      faoZPlaneStart({setupId:tgt.setupId,opId:tgt.opId,which:which,slot:null});
    },'Cliquer la face de référence dans la vue 3D (Échap annule).'));
  }
  // 2026-10-16-020 : valeur affichée relative à l'origine du posage (Z0), ou de l'opération à repère propre
  const zR=(function(){ try{ const s=faoSetup(tgt.setupId); const o=tgt.opId?(s.ops||[]).filter(function(x){return x.id===tgt.opId;})[0]:null;
    return z-((o&&faoOpFrame(s,o))?0:faoOriginPoint(s)[2]); }catch(e){ return z; } })();
  row.appendChild(faoLab('= '+(isFinite(zR)?zR.toFixed(2):'—')));
  box.appendChild(row);
  if(isMM){
    [[1,pl.s1||{ref:'brutHaut',dz:0}],[2,pl.s2||{ref:'brutHaut',dz:0}]].forEach(function(pr){
      const slot=pr[0], s=pr[1];
      const r2=faoRow();
      r2.appendChild(faoLab('· '+(slot===1?'1re':'2e')));
      r2.appendChild(faoSel(faoPlaneRefOpts(false,false),s.ref,function(v){
        if(v===s.ref)return;
        const ns={ref:v,dz:isFinite(+s.dz)?+s.dz:0};
        if(v==='face')ns.fz=isFinite(+s.fz)?+s.fz:0;
        const np=Object.assign({},pl);
        np[slot===1?'s1':'s2']=ns;
        set(np);
      },'Sous-référence '+(slot===1?'1re':'2e')+' « '+label+' » (base du plus/bas des deux).'));
      r2.appendChild(faoNumFx(s,'dz',isFinite(+s.dz)?+s.dz:0,function(v){
        const np=Object.assign({},pl);
        np[slot===1?'s1':'s2']=Object.assign({},s,{dz:v});
        set(np);
      },48,0.5,'Décalage de la sous-référence.'));
      if(s.ref==='face')r2.appendChild(faoMini('Sélect.',function(){
        faoZPlaneStart({setupId:tgt.setupId,opId:tgt.opId,which:which,slot:slot});
      },'Cliquer la face de référence (Échap annule).'));
      box.appendChild(r2);
    });
  }
  return box;
}
function faoHtRow(which,label,setup,op){
  // V0.26.0 : Haut / Bas de la zone — « Valeur saisie » (historique) ou une
  // référence + décalage (brut, modèle, bridage, face cliquée).
  const key=(which==='top')?'ztop':'zbot';
  const pl=(op.hts&&op.hts[which])||null;
  const cur=op.zlim?'aretes':(pl?pl.ref:'val');
  const opts=[['val','Valeur saisie']];
  FAO_PLANE_REFS.forEach(function(r){ if(r[0]!=='max'&&r[0]!=='min'&&r[0]!=='origine')opts.push(r); });
  if(op.zlim)opts.push(['aretes','Arêtes du modèle (lien)']);
  const row=faoRow();
  row.appendChild(faoLab(label));
  row.appendChild(faoSel(opts,cur,function(v){
    if(v===cur||v==='aretes')return;
    faoZlimBreak(op);
    const H=Object.assign({},op.hts||{});
    if(v==='val')delete H[which];
    else{
      const np={ref:v,dz:pl&&isFinite(+pl.dz)?+pl.dz:0};
      if(v==='face'){
        np.fz=isFinite(+op[key])?+op[key]-np.dz:0;
        setTimeout(function(){ faoZPlaneStart({setupId:setup.id,opId:op.id,which:which,slot:null}); },0);
      }
      H[which]=np;
    }
    if(H.top||H.bot)op.hts=H; else delete op.hts;
    faoHtsSync(op,faoOpView(setup,op));
  },(which==='top'?'Dessus de la zone usinée : rien n’est usiné au-dessus.':
    'Fond de la zone usinée : l’outil ne descend jamais plus bas (hors surépaisseur).')));
  if(cur==='val'||cur==='aretes'){
    row.appendChild(faoNum(faoDsp(op,op[key],2),function(v){ faoZlimBreak(op); op[key]=faoInp(op,v,2); },56,null,
      label+' (mm, repère de l’opération). Édité à la main : casse le lien avec les arêtes.'));
  }else{
    row.appendChild(faoLab('Décalage'));
    row.appendChild(faoNumFx(pl,'dz',isFinite(+pl.dz)?+pl.dz:0,function(v){
      op.hts=Object.assign({},op.hts); op.hts[which]=Object.assign({},pl,{dz:v});
      faoHtsSync(op,faoOpView(setup,op));
    },48,0.5,'Décalage (mm, ±) ajouté à la référence — négatif : plus bas.'));
    if(pl.ref==='face')row.appendChild(faoMini('Sélect.',function(){
      faoZPlaneStart({setupId:setup.id,opId:op.id,which:which,slot:null});
    },'Cliquer la face de référence dans la vue 3D (Échap annule).'));
    row.appendChild(faoLab('= '+(isFinite(+op[key])?(+faoDsp(op,op[key],2)).toFixed(2):'—')));
  }
  return row;
}
function faoPlanesCard(setup,op){
  // Section « Hauteurs » de la fiche opération (V0.26.0 : un seul onglet) :
  // dégagement, retrait (héritage posage > op > legacy), puis Haut / Bas.
  const box=document.createElement('div');
  box.appendChild(faoH('Hauteurs (mm)'));
  const eff=faoPlaneEff(setup,op);
  const tgt={setupId:setup.id,opId:op.id};
  if(faoHtsOps(op))faoHtsSync(op,faoOpView(setup,op));
  box.appendChild(faoPlaneRow('clear','Dégagement',eff.clear,setup,op,tgt));
  box.appendChild(faoPlaneRow('retr','Retrait',eff.retr,setup,op,tgt));
  if(faoHtsOps(op)){
    const slot=faoContourSlotOp(op,setup); // V0.99.85 : fraise 3 tailles — hauteur de rainure dans la fiche Contour
    const cut=faoSlotCut(op); // V0.99.86 : découpe 3 tailles — Bas = plan de coupe
    if(cut)box.appendChild(faoHelp(op.slotThru===true&&op.cutDir!=='edge' // V0.99.93 : à travers
      ?'Plan de coupe = DESSUS du disque, la face qui reste sous la pièce (référence + décalage, ou une face cliquée ; ex. Bas du modèle − 1 = 1 mm de surépaisseur). Haut : non utilisé — la découpe descend de sa hauteur sous ce plan (onglet Zone).'
      :'Plan de coupe = dessous du disque (référence + décalage, ou une face cliquée). Haut : non utilisé — la découpe monte de sa hauteur (onglet Zone).'));
    else if(slot)box.appendChild(faoHelp('Haut : non utilisé par la fraise 3 tailles — la rainure monte de sa hauteur (fiche Contour) au-dessus du Bas.'));
    else box.appendChild(faoHtRow('top','Haut',setup,op));
    box.appendChild(faoHtRow('bot',cut?'Plan de coupe':'Bas',setup,op));
    if(op.type==='rough3d'||faoPocketAdapt(op)){
      const rz=faoRow();
      if(op.zlim){
        const bz=document.createElement('span'); bz.className='fao-meta';
        bz.textContent='Haut/Bas liés à '+(op.zlim.nEdges||'?')+' arête(s)'+(op.zlim.stale?' ⚠':'');
        bz.title='Haut/Bas suivent ces arêtes à chaque rejeu du modèle.';
        rz.appendChild(bz);
        rz.appendChild(faoMini('Retirer le lien',function(){ faoZlimBreak(op); },
          'Retirer le lien avec les arêtes (valeurs conservées, redeviennent éditables).'));
      }else{
        rz.appendChild(faoMini('Limiter Z (arêtes)',function(){ faoZlimStart(setup.id,op.id); },
          'Sélectionner des arêtes du modèle pour fixer le haut et le bas de la zone.'));
      }
      box.appendChild(rz);
      if(op.zlim&&op.zlim.stale){
        const wz=document.createElement('div'); wz.className='fao-note';
        wz.textContent='⚠ Modèle modifié : arêtes de limite Z non retrouvées — valeurs inchangées. Re-sélectionnez les arêtes.';
        box.appendChild(wz);
      }
    }
    // garde-fous : l'ordre Dégagement ≥ Retrait ≥ Haut > Bas
    const zc=faoClearAbs(op,setup), zr=faoRetractAbs(op,setup);
    const zt=+op.ztop, zb=+op.zbot, w=[], own=!!faoOpFrame(setup,op);
    if(!slot&&!cut&&isFinite(zt)&&isFinite(zb)&&!(zt>zb))w.push('le Haut doit être au-dessus du Bas');
    if(!own&&isFinite(zr)&&isFinite(zt)&&zr<zt-1e-6)w.push('le Retrait est sous le Haut de la zone');
    if(isFinite(zc)&&isFinite(zr)&&zc<zr-1e-6)w.push('le Dégagement est sous le Retrait');
    if(w.length){
      const a=document.createElement('div'); a.className='fao-alert';
      a.textContent='⚠ '+w.join(' ; ')+'.';
      box.appendChild(a);
    }
  }
  // V1.5.29 : contrôle de la pièce (src/88-fao-72-garde-piece.js) — passages qui entraient dans la pièce
  if(op.garde&&(op.garde.n||op.garde.nr)&&!op.stale){
    const g=op.garde,a=document.createElement('div'); a.className='fao-alert';
    const q=[],ou=(g.at?', en X '+g.at[0]+' Y '+g.at[1]+' Z '+g.at[2]:''),jq=String(g.d).replace('.',',')+' mm';
    if(g.signale){
      a.textContent='⚠ Contrôle de la pièce : la fraise entre dans la pièce ('+(g.n+g.nr)+' passage(s), jusqu’à '+jq+ou+
        '). Parcours gardé (opération réglée par des cotes) : vérifiez les cotes, ou le modèle si cette forme n’y est pas dessinée.';
    }else{
      if(g.n)q.push(g.n+' passage(s) de coupe retiré(s)');if(g.nr)q.push(g.nr+' rapide(s) relevé(s)');
      a.textContent='⚠ Contrôle de la pièce : '+q.join(', ')+' — la fraise serait entrée dans la pièce (jusqu’à '+jq+ou+
        '). Remplacé(s) par un passage au plan de retrait : la pièce n’est pas entamée, la matière non coupée reste au brut restant.';}
    box.appendChild(a);
  }
  if(eff.ownClear||eff.ownRetr){
    const rh=faoRow();
    rh.appendChild(faoMini('Hériter du posage',function(){
      if(!op.planes)return;
      delete op.planes.clear; delete op.planes.retr;
      if(!op.planes.clear&&!op.planes.retr)delete op.planes;
    },'Revenir aux plans du posage pour cette opération.'));
    box.appendChild(rh);
  }
  box.appendChild(faoHelp(
    'Dégagement = position avant le travail, changement d’outil et rotation du plateau ; '+
    'Retrait = rapides entre les passes (hérités du posage tant que '+
    'non modifiés). Haut / Bas = tranche usinée, jamais dépassée : référence + décalage, '+
    'ou une face cliquée.'));
  return box;
}
/* 2026-10-14-011 : FICHE EN ONGLETS (retour : « menus pas top, zones texte
   illisibles à cause des flèches, indications pas assez claires, peut-être
   mettre des onglets par type d'informations »). Les sections de la fiche
   (titres faoH) sont rangées dans des onglets — Réglages, Zone, Hauteurs,
   Passes, Entrées, Matière, Attaches — ; l'en-tête (outil, ordre) et la
   ligne de bilan restent visibles. Chaque onglet a une ligne d'aide qui
   explique le champ survolé ou en cours de saisie (son infobulle). Onglet
   choisi mémorisé par opération. */
const faoTabSel={};
const FAO_TAB_ORDER=['Réglages','Outil','Zone','Hauteurs','Passes','Finition','Entrées','Matière','Attaches','Repère'];
const FAO_TAB_HELP={
  'Réglages':'Paramètres principaux de l’opération. Survolez un champ pour son explication.',
  'Repère':'Orientation de l’outil pour CETTE opération (3+2). Par défaut : le repère du posage.',
  'Outil':'Outil de l’opération, vitesse de rotation et avances. Grisé = valeur de la fiche outil ; une valeur saisie ici ne vaut que pour cette opération.',
  'Zone':'Où usiner : tout le brut, un rectangle, des arêtes du modèle ou une esquisse — et ce qu’il faut épargner.',
  'Hauteurs':'Dégagement, Retrait, puis Haut et Bas de la zone usinée : chacun depuis le brut, le modèle ou une face cliquée, plus un décalage.',
  'Passes':'Descente par niveau, pas latéral et manière de vider.',
  'Finition':'Finition des parois et du fond, et la fraise qui la fait.',
  'Entrées':'Comment l’outil entre dans la matière.',
  'Matière':'Surépaisseur laissée pour l’opération suivante (mm) ; ébauche 3D, finition et géodésique : brut de départ (celui du posage, ou le brut restant après les opérations précédentes).',
  'Attaches':'Ponts de matière pour tenir la pièce en détourage traversant.'};
// V0.99.86 : aide propre à la découpe 3 tailles (src/89-fao-decoupe-3tailles.js)
const FAO_TAB_HELP_CUT={
  'Zone':'Sens de la découpe (X, Y ou une arête), côté de la pièce, profondeur depuis sa face ou à travers (tronçonner), et hauteur de la découpe.',
  'Hauteurs':'Dégagement, Retrait, puis le plan de coupe (dessous du disque ; dessus en « à travers ») : depuis le brut, le modèle ou une face cliquée, plus un décalage.',
  'Entrées':'Le disque descend hors de la pièce, entre tout droit et ressort tout droit : longueur des zones d’entrée et de sortie.'};
function faoTabHelp(n,op){ return (op&&op.type==='slotcut'&&FAO_TAB_HELP_CUT[n])||FAO_TAB_HELP[n]||''; }
function faoTabOf(t){
  t=String(t||'').toLowerCase().replace(/\s*\(.*$/,'').trim();
  const M=[['outil','Outil'],['trous','Zone'],['hauteur','Hauteurs'],['vidage','Passes'],['passes','Passes'],['finition','Finition'],['côté et sens','Passes'],
    ['trajectoire','Entrées'],['plans','Hauteurs'],['entrée','Entrées'],['matière','Matière'],
    ['attaches','Attaches'],['brut','Matière'],['repère','Repère'],['zone','Zone'],['bord de la poche','Zone'],['profil','Zone']];
  for(let i=0;i<M.length;i++)if(t.indexOf(M[i][0])===0)return M[i][1];
  return null;
}
function faoCardTabs(d,op){
  const kids=Array.prototype.slice.call(d.children||[]);
  if(kids.length<3)return null;
  const foot=kids[kids.length-1],mid=kids.slice(1,-1);
  const groups={};let cur='Réglages';
  const isH=function(el){return !!(el&&el.className==='fao-h');};
  mid.forEach(function(el){
    let h=isH(el)?el:null;
    if(!h&&el.children&&el.children[0]&&isH(el.children[0]))h=el.children[0];
    if(h){const t=faoTabOf(h.textContent);if(t)cur=t;}
    (groups[cur]||(groups[cur]=[])).push(el);
  });
  // un onglet qui ne contient qu'un titre (section vide) est retiré
  const names=FAO_TAB_ORDER.filter(function(n){
    return groups[n]&&groups[n].some(function(el){return !isH(el);});});
  if(names.length<2)return null;
  // carte NEUVE (appendChild seul : déplace les éléments, marche partout)
  const nd=faoCard();
  try{ if(d.style&&d.style.opacity)nd.style.opacity=d.style.opacity; }catch(e){}
  nd.appendChild(kids[0]);
  const bar=document.createElement('div');bar.className='fao-tabs';
  const panes={},btns={};
  const sel=(op&&faoTabSel[op.id]&&names.indexOf(faoTabSel[op.id])>=0)?faoTabSel[op.id]:names[0];
  const show=function(n){
    names.forEach(function(k){panes[k].style.display=(k===n)?'':'none';btns[k].className='fao-tab'+(k===n?' on':'');});
    if(op)faoTabSel[op.id]=n;
  };
  names.forEach(function(n){
    const b=document.createElement('button');b.className='fao-tab';b.textContent=n;b.title=faoTabHelp(n,op)||n;
    b.onclick=function(){show(n);};
    bar.appendChild(b);btns[n]=b;
    const p=document.createElement('div');p.className='fao-pane';
    // les titres de section restent (ils portent l'unité, ex. « Passes (mm) »)
    groups[n].forEach(function(el){p.appendChild(el);});
    // libellé + champ : jamais séparés au retour à la ligne (panneau étroit)
    Array.prototype.slice.call(p.querySelectorAll?p.querySelectorAll('.fao-row'):[]).forEach(function(row){
      const ch=Array.prototype.slice.call(row.children||[]);
      for(let q=0;q+1<ch.length;q++){
        if(ch[q].className!=='fao-lab')continue;
        const nx=ch[q+1];if(!nx||nx.className==='fao-lab')continue;
        const pr=document.createElement('span');pr.className='fao-pair';
        row.insertBefore(pr,ch[q]);pr.appendChild(ch[q]);pr.appendChild(nx);q++;
      }
    });
    const tip=document.createElement('div');tip.className='fao-tip';tip.textContent=faoTabHelp(n,op);
    const say=function(e){let t=e&&e.target;for(let q=0;q<4&&t&&t!==p;q++){if(t.title){tip.textContent=t.title;return;}t=t.parentNode;}};
    try{p.addEventListener('mouseover',say);p.addEventListener('focusin',say);
      p.addEventListener('mouseleave',function(){tip.textContent=faoTabHelp(n,op);});}catch(e){}
    p.appendChild(tip);
    panes[n]=p;
  });
  nd.appendChild(bar);
  names.forEach(function(n){nd.appendChild(panes[n]);});
  nd.appendChild(foot);
  show(sel);
  return nd;
}
// 2026-10-22-008 : ONGLETS DE LA FICHE POSAGE (« est-ce que l'on peut mettre des
// onglets au menu posage ? ») — mêmes onglets que la fiche d'opération : une
// section (titre .fao-h) = un onglet ; le titre « Posage · nom » reste en tête,
// l'estimation et la note du bas restent visibles sous les onglets. Onglet
// choisi mémorisé par posage (faoTabSel).
function faoSetupTabs(p,setup){
  const kids=Array.prototype.slice.call(p.children||[]);
  if(kids.length<4)return;
  const MAP=[['posage','Général'],['repère','Repère'],['modèle','Modèle'],['brut','Brut'],['plans','Plans'],['gamme','Perçage'],['machine','Temps']];
  const nameOf=function(t){t=String(t||'').toLowerCase();for(let i=0;i<MAP.length;i++)if(t.indexOf(MAP[i][0])===0)return MAP[i][1];return null;};
  const isH=function(el){return !!(el&&el.className==='fao-h');};
  const groups={},names=[],foot=[];let cur=null,inFoot=false;
  const title=isH(kids[0])?kids[0]:null;
  kids.forEach(function(el,i){
    if(el===title)return;
    if(!inFoot&&el.classList&&el.classList.contains('fao-stats'))inFoot=true;
    if(inFoot){foot.push(el);return;}
    if(isH(el)){const n=nameOf(el.textContent);if(n){cur=n;if(!groups[n]){groups[n]=[];names.push(n);}}}
    if(i===1&&!cur){cur='Général';groups[cur]=[];names.push(cur);}
    if(!cur){cur='Général';if(!groups[cur]){groups[cur]=[];names.push(cur);}}
    groups[cur].push(el);
  });
  if(names.length<2)return;
  const sel=(faoTabSel[setup.id]&&names.indexOf(faoTabSel[setup.id])>=0)?faoTabSel[setup.id]:names[0];
  const bar=document.createElement('div');bar.className='fao-tabs';
  const panes={},btns={};
  const show=function(n){names.forEach(function(k){panes[k].style.display=(k===n)?'':'none';btns[k].className='fao-tab'+(k===n?' on':'');});faoTabSel[setup.id]=n;};
  names.forEach(function(n){
    const b=document.createElement('button');b.className='fao-tab';b.textContent=n;b.onclick=function(){show(n);};
    bar.appendChild(b);btns[n]=b;
    const pn=document.createElement('div');pn.className='fao-pane';
    groups[n].forEach(function(el){pn.appendChild(el);});
    panes[n]=pn;
  });
  if(title)p.insertBefore(bar,title.nextSibling);else p.insertBefore(bar,p.firstChild);
  let at=bar.nextSibling;
  names.forEach(function(n){p.insertBefore(panes[n],at);});
  foot.forEach(function(el){p.appendChild(el);});
  show(sel);
}
// V1.5.1 : fiche de la finition liée à une Ébauche 3D ou à un Contour (op.finDe, faoFinSync) — ses
// réglages viennent de cette opération ; ici : la fraise de finition, ses vitesses, le temps.
function faoFinCardElement(setup,op,i){
  const d=faoCard();
  if(op.on===false)d.style.opacity='0.55';
  const P=(setup.ops||[]).find(function(o){ return o&&o.id===op.finDe; });
  const ct=op.type==='contour',tr=op.type==='troch';
  const r=faoRow();
  const tt=document.createElement('span');
  tt.className='fao-opnum';
  tt.textContent=(i+1)+'. ↳ '+faoOpShortLabel(op); // V1.5.20 : nom choisi
  r.appendChild(tt);
  r.appendChild(faoSel(faoToolOpts(setup),op.toolId,function(v){ if(P)P.finTool=v; op.toolId=v; delete op.cut; faoFinSync(setup); },
    ct?'Fraise de finition du contour':(tr?'Fraise de finition du trochoïdal':'Fraise de finition de l’ébauche 3D')));
  if(faoEnCours(op))r.appendChild(faoHorlogeEl('Parcours de cette opération en cours de calcul…')); // V1.5.2
  else if(op.stale===true){
    const w=document.createElement('span');
    w.textContent=String.fromCharCode(0x26a0);
    w.style.cssText='color:#ff453a;font-weight:700;cursor:pointer;';
    w.title='Parcours à régénérer : clic = ne régénérer que cette opération.';
    w.onclick=function(){ faoRegenOpStream(setup.id,op.id); };
    r.appendChild(w);
  }
  r.appendChild(faoMini('✕',function(){ if(P)delete P.finTool; faoFinSync(setup); },ct?'Retirer cette opération : la finition se fait avec la fraise du contour':tr?'Retirer cette opération : la finition se fait avec la fraise du trochoïdal':'Retirer la finition de l’ébauche (plus de fraise de finition)'));
  d.appendChild(r);
  d.appendChild(faoOpNomRow(op)); // V1.5.20
  const pi=P?(setup.ops.indexOf(P)+1):0;
  if(ct)d.appendChild(faoHelp('Faite après le contour'+(pi?' n° '+pi:'')+', avec cette fraise : un seul tour à pleine hauteur, qui enlève la surépaisseur'+
    (P&&+P.fin>0?' de '+String(+P.fin).replace('.',',')+' mm':'')+'. Profil, hauteurs, entrées : se règlent dans le contour.'));
  else if(tr){const Ct=faoTrCfg(P||op,10,+op.ztop-+op.zbot);
    const np=pi?' n° '+pi:'';
    if(Ct.fond>0&&Ct.finPass)d.appendChild(faoHelp('Faite après le trochoïdal'+np+', avec cette fraise : le fond à sa cote, par des tours qui s’élargissent du milieu vers les parois, puis les parois à la cote ('+Ct.finN+' tour(s)). Zone, hauteurs, surépaisseurs : se règlent dans le trochoïdal, onglet Finition.'));
    else if(Ct.fond>0)d.appendChild(faoHelp('Faite après le trochoïdal'+np+', avec cette fraise : le fond à sa cote, par des tours qui s’élargissent du milieu vers les parois. Zone, hauteurs, surépaisseurs : se règlent dans le trochoïdal, onglet Finition.'));
    else d.appendChild(faoHelp('Faite après le trochoïdal'+np+', avec cette fraise : les parois à la cote ('+Ct.finN+' tour(s)). Zone, hauteurs, surépaisseurs : se règlent dans le trochoïdal, onglet Finition.'));}
  else d.appendChild(faoHelp('Faite après l’ébauche'+(pi?' n° '+pi:'')+', avec cette fraise : un seul tour des parois à chaque fond'+
    (op.finFond?', et le fond à sa cote (l’ébauche en a laissé)':' (fond déjà usiné à la cote par l’ébauche)')+
    ', matière laissée 0. Zone, hauteurs, entrées : ceux de l’ébauche — se règlent dans l’ébauche.'));
  try{ d.appendChild(faoOpToolSection(setup,op)); }catch(e){}
  const sf=faoOpCutting(op,setup);
  const rr=faoRow();
  const rs=document.createElement('span');
  rs.className='fao-meta';
  const mv=faoMovesStat(op,setup);
  if(!mv)rs.textContent='S'+sf.s+' F'+sf.f+(faoMovesPending()?' · chargement du parcours…':' · pas de parcours en mémoire — « Tout régénérer »');
  else{ const ee=faoEstimate(mv,sf.f,faoRapide(setup),faoAccel(setup));
    rs.textContent='S'+sf.s+' F'+sf.f+' · '+mv.length+' pts · ≈'+ee.tmin.toFixed(1)+' min'; }
  rr.appendChild(rs);
  d.appendChild(rr);
  return d;
}
function faoOpCardElement(setup,op,i){
  if(faoFinLiee(op))return faoFinCardElement(setup,op,i);
  const d=faoCard();
  if(op.on===false)d.style.opacity='0.55';
  const typeName={facing:'Surfaçage',pocket:'Poche',chamfer:'Chanfrein',contour:'Contour',slotcut:'Découpe 3 tailles',pocketisl:'Poche à îlots',troch:'Trochoïdal',drill:'Perçage',
    rough3d:'Ébauche 3D',geofinish:'Finition 3D',geodesic:'Géodésique'};
  const r=faoRow();
  const cb=document.createElement('input'); cb.type='checkbox'; cb.checked=op.on!==false;
  cb.title='Décocher = ignorer cette opération (aperçu, temps, G-code)';
  cb.onchange=function(){ faoSnapshot('activer/désactiver « '+(typeName[op.type]||op.type)+' »');
    op.on=cb.checked; faoChanged(); };
  r.appendChild(cb);
  const tt=document.createElement('span');
  tt.className='fao-opnum';
  tt.textContent=(i+1)+'. '+(op.name||faoChaAuto(op)?faoOpShortLabel(op):(faoParoisOn(op)?'Finition parois':(typeName[op.type]||op.type))); // V1.5.20 : nom choisi ; V1.5.26 : Finition parois
  r.appendChild(tt);
  r.appendChild(faoSel(faoToolOpts(setup),op.toolId,function(v){ op.toolId=v; delete op.cut; },
    'Outil de cette opération — en changer reprend les vitesses et avances de sa fiche (onglet Outil)'));
  if(faoEnCours(op))r.appendChild(faoHorlogeEl('Parcours de cette opération en cours de calcul…')); // V1.5.2
  else if(op.stale===true){
    const w=document.createElement('span');
    w.textContent=String.fromCharCode(0x26a0);
    w.style.cssText='color:#ff453a;font-weight:700;cursor:pointer;';
    const why=faoStaleWhy(op,setup);
    w.title='Parcours à régénérer : CETTE opération a changé. Clic = ne régénérer'
      +' que cette opération (le bouton « Tout régénérer » régénère tout).'
      +(why?(' '+why):'');
    w.onclick=function(){ faoRegenOpStream(setup.id,op.id); };
    r.appendChild(w);
  }
  // une finition liée reste collée à son opération : on passe par-dessus les deux d'un coup
  r.appendChild(faoMini('↑',function(){ if(i>0){ const n=setup.ops[i-1].finDe&&i>1?2:1; setup.ops.splice(i,1); setup.ops.splice(i-n,0,op); } },
    'Remonter cette opération (usinée plus tôt)'));
  r.appendChild(faoMini('↓',function(){ const n=setup.ops[i+1]&&setup.ops[i+1].finDe===op.id?2:1; if(i+n<setup.ops.length){ setup.ops.splice(i,1); setup.ops.splice(i+n,0,op); } },
    'Descendre cette opération (usinée plus tard)'));
  r.appendChild(faoMini('✕',function(){ setup.ops.splice(i,1); },'Supprimer cette opération'));
  d.appendChild(r);
  d.appendChild(faoOpNomRow(op)); // V1.5.20
  const rp=faoRow();
  let geoNote=null;
  const rect4=function(){
    rp.appendChild(faoLab('X')); rp.appendChild(faoNum(faoDsp(op,op.x0,0),function(v){op.x0=faoInp(op,v,0);},56));
    rp.appendChild(faoLab('Y')); rp.appendChild(faoNum(faoDsp(op,op.y0,1),function(v){op.y0=faoInp(op,v,1);},56));
    rp.appendChild(faoLab('→')); rp.appendChild(faoNum(faoDsp(op,op.x1,0),function(v){op.x1=faoInp(op,v,0);},56));
    rp.appendChild(faoNum(faoDsp(op,op.y1,1),function(v){op.y1=faoInp(op,v,1);},56));
  };
  if(op.type==='facing'){
    rp.appendChild(faoLab('Z')); rp.appendChild(faoNum(faoDsp(op,op.z,2),function(v){op.z=faoInp(op,v,2);},60));
    // SEUL paramètre de recouvrement XY : l'écart (ae). Le nombre de lignes est
    // affiché en lecture seule à droite. Un ancien document piloté par « Passes »
    // (np≥2) est lu tel quel (écart affiché = H/(np−1)) ; saisir l'écart bascule
    // définitivement en pilotage par écart (op.np=null).
    const stF=faoFacingStockDir(faoOpView(setup,op).stock||faoStock(),faoFacingDir(op)); // largeur à couvrir, vue dans le sens d'usinage
    const tF=faoToolById(setup,op.toolId);
    const dF=(tF&&isFinite(+tF.d)&&+tF.d>0)?+tF.d:10;
    const npOn=isFinite(+op.np)&&+op.np>=2;
    const aeShow=npOn?(faoFacingAe(stF,dF,+op.np)||op.ae):op.ae;
    const nbShow=npOn?Math.round(+op.np):faoFacingCount(stF,dF,op.ae);
    rp.appendChild(faoLab('Écart'));
    rp.appendChild(faoNumFx(op,'ae',isFinite(+aeShow)?Math.round(+aeShow*1000)/1000:aeShow,function(v){
      op.ae=Math.max(0.5,v);
      op.np=null; // ancien doc « Passes » → bascule en pilotage par écart
    },48,0.5,'Recouvrement du fraiseur : distance entre deux passes — SEUL paramètre de recouvrement XY (le nombre de lignes résultant est affiché en lecture seule à droite). Quand la fraise est au moins aussi large que le brut, une seule ligne au milieu suffit. Sur un ancien document piloté par « Passes », saisir l\'écart bascule définitivement en pilotage par écart.'));
    rp.appendChild(faoLab(nbShow+' ligne'+(nbShow>1?'s':'')));
    // Passes en Z (par brut) : ébauche du dessus du brut (Z1) à la cote Z en N
    // passes égales — l'ap est CALCULÉ (Z1−Z)/N et affiché en lecture seule.
    const npzShow=(isFinite(+op.npz)&&+op.npz>=2)?Math.round(+op.npz):1;
    const finEpNow=op.finPasse?(isFinite(+op.finEp)&&+op.finEp>0?+op.finEp:0.3):0; // l'ébauche s'arrête au-dessus de la finition
    const apZShow=faoFacingAp(stF,(isFinite(+op.z)?+op.z:stF.z1)+faoRA(op).axial+finEpNow,npzShow);
    rp.appendChild(faoLab('pz'));
    rp.appendChild(faoNum(npzShow,function(v){
      const n=Math.round(v);
      op.npz=(n>=2)?n:null; // 1 passe = mode historique (coupe unique à la cote Z)
    },40,1,'Passes en Z du surfaçage : l\'ébauche descend du dessus du brut (Z1) jusqu\'à la cote Z en N passes égales, le pas ap = (Z1−Z)/N est calculé automatiquement. 1 = passe unique (mode historique).'));
    rp.appendChild(faoLab(apZShow!=null?('ap '+apZShow):'ap —'));
    rp.appendChild(faoLab('laisse Z')); rp.appendChild(faoNumFx(op,'axial',faoRA(op).axial,function(v){op.axial=Math.max(0,v);},48,0.1));
    rp.appendChild(faoLab('Arrondi')); rp.appendChild(faoNumFx(op,'arrondi',isFinite(+op.arrondi)?+op.arrondi:0,function(v){op.arrondi=Math.max(0,v);},48,0.5));
    // Rappel du réglage de POSAGE « Sortie » (même champ que la fiche du posage) :
    // on le voit et le règle là où l'on paramètre la passe — dépassement XY du
    // demi-tour + retrait Z (voir infobulle).
    rp.appendChild(faoLab('Sortie'));
    rp.appendChild(faoNumFx(setup,'secu',isFinite(+setup.secu)?+setup.secu:5,function(v){ setup.secu=Math.max(0,v); },44,0.5,
      'Sortie de pièce (mm hors matière — réglage du POSAGE, commun à toutes les opérations) : (1) dépassement XY en bout de ligne — l’outil sort de la pièce avant son demi-tour, (2) hauteur de calcul des parcours et des cycles de perçage en mode « Retrait minimum ». Généralement 5 à 10.'));
    // Passe de finition : l'ébauche laisse une épaisseur, enlevée ensuite en N passes fines
    // (dernière à la cote Z), au choix toujours dans le même sens. Décochée : parcours inchangé.
    geoNote=(function(){
      const box=document.createElement('div');
      // Sens d'usinage des lignes : X, Y, ou la direction d'une face / arête cliquée ; « Inverser » le retourne.
      const rD=faoRow();
      rD.appendChild(faoLab('Sens d’usinage'));
      const isPk=Array.isArray(op.dir);
      const optsD=[['x','X'],['y','Y']];
      if(isPk)optsD.push(['pk',(op.dirSrc||'Face / arête')+' · '+(+(Math.atan2(+op.dir[1],+op.dir[0])*180/Math.PI).toFixed(1))+'°']);
      rD.appendChild(faoSel(optsD,isPk?'pk':(op.dir==='y'?'y':'x'),function(v){
        if(v==='pk')return;
        if(v==='y')op.dir='y'; else delete op.dir;
        delete op.dirSrc;
      },'Direction des lignes d’usinage : le long de X, le long de Y, ou la direction donnée par une face ou une arête (bouton « Face / arête »).'));
      rD.appendChild(faoMini('Face / arête',function(){ faoFacingDirPickStart(setup.id,op.id); },
        'Cliquez dans la vue : arête droite = sa direction ; face plane = sa normale sortante (l’outil avance perpendiculairement à cette face) ; face cylindrique = son axe.'));
      const cbI=document.createElement('input'); cbI.type='checkbox'; cbI.checked=!!op.dirInv;
      cbI.onchange=function(){ faoSnapshot('inverser le sens d’usinage');
        if(cbI.checked)op.dirInv=true; else delete op.dirInv;
        faoChanged(); };
      const lbI=document.createElement('label'); lbI.className='fao-check'; lbI.appendChild(cbI); lbI.appendChild(document.createTextNode('Inverser'));
      lbI.title='Inverser le sens : les lignes sont parcourues dans l’autre sens (en finition « toujours dans le même sens », l’outil coupe dans le sens opposé).';
      rD.appendChild(lbI);
      box.appendChild(rD);
      if(faoFacingDirPick&&faoFacingDirPick.opId===op.id){
        const w=document.createElement('div'); w.className='fao-alert';
        w.textContent='Cliquez une arête droite ou une face dans la vue pour le sens d’usinage (Échap annule).';
        box.appendChild(w);
      }
      const rF=faoRow();
      const cbF=document.createElement('input'); cbF.type='checkbox'; cbF.checked=!!op.finPasse;
      cbF.title='Passe de finition : l’ébauche s’arrête au-dessus de la cote Z en laissant une épaisseur, puis une ou plusieurs passes fines l’enlèvent, la dernière exactement à la cote Z.';
      cbF.onchange=function(){ faoSnapshot('passe de finition');
        if(cbF.checked){ op.finPasse=true; if(!(+op.finEp>0))op.finEp=0.3; if(!(+op.finN>=1))op.finN=1; } else delete op.finPasse;
        faoChanged(); };
      rF.appendChild(cbF);
      rF.appendChild(faoLab('Passe de finition'));
      if(op.finPasse){
        rF.appendChild(faoLab('Épaisseur'));
        rF.appendChild(faoNumFx(op,'finEp',isFinite(+op.finEp)&&+op.finEp>0?+op.finEp:0.3,function(v){op.finEp=Math.max(0.01,v);},48,0.1,
          'Épaisseur laissée par l’ébauche pour la finition (mm). Elle est partagée en parts égales entre les passes de finition.'));
        rF.appendChild(faoLab('Passes'));
        rF.appendChild(faoNumFx(op,'finN',isFinite(+op.finN)&&+op.finN>=1?Math.round(+op.finN):1,function(v){op.finN=Math.max(1,Math.min(20,Math.round(v)));},36,1,
          'Nombre de passes de finition : l’épaisseur est enlevée en autant de passes égales, la dernière à la cote Z.'));
        const cbU=document.createElement('input'); cbU.type='checkbox'; cbU.checked=!!op.finUni;
        cbU.title='Toujours dans le même sens : chaque ligne de finition est usinée dans la même direction (X croissant) ; l’outil remonte et revient en rapide au lieu de repartir en va-et-vient. Plus long, mais un état de surface régulier.';
        cbU.onchange=function(){ faoSnapshot('finition dans le même sens');
          if(cbU.checked)op.finUni=true; else delete op.finUni;
          faoChanged(); };
        rF.appendChild(cbU);
        rF.appendChild(faoLab('Toujours dans le même sens'));
      }
      box.appendChild(rF);
      return box;
    })();
  }else if(op.type==='chamfer'){
    faoChamferRows(d,setup,op); // src/89-fao-chanfrein.js
  }else if(op.type==='slotcut'){
    faoSlotCutRows(d,setup,op); // src/89-fao-decoupe-3tailles.js
  }else if(op.type==='pocketisl'){
    faoPocketIslRows(d,setup,op); // src/89-fao-poche-ilots.js
    faoRestRows(d,setup,op); // V1.5.13 : brut restant
  }else if(op.type==='troch'){
    faoTrochRows(d,setup,op); // V1.6.34 : src/89-fao-trochoidale.js
    faoRestRows(d,setup,op);
  }else if(faoContourProfil(op)){
    faoContourRows(d,setup,op);
  }else if((op.type==='pocket'&&!faoPocketAdapt(op))||op.type==='contour'){
    rect4(); // Haut / Bas : onglet Hauteurs (faoPlanesCard)
    rp.appendChild(faoLab('Descente ap')); rp.appendChild(faoNumFx(op,'ap',op.ap,function(v){op.ap=Math.max(0.5,v);},48));
    if(op.type==='pocket'){ rp.appendChild(faoLab('Pas latéral')); rp.appendChild(faoNumFx(op,'ae',op.ae,function(v){op.ae=Math.max(0.5,v);},48)); }
    // V1.8.37 : contour (passe de finition) — surépaisseur négative permise, au plus le rayon de la fraise
    const lmC=op.type==='contour'?faoLaisseMinOp(setup,op,'2d'):0;
    rp.appendChild(faoLab('Parois')); rp.appendChild(faoNumFx(op,'radial',faoRA(op).radial,function(v){op.radial=Math.max(lmC,v);},44,0.1,lmC<0?'Surépaisseur laissée sur les parois (mm). Négative : la fraise va au-delà de la cote (jusqu’à '+lmC+' mm).':undefined));
    rp.appendChild(faoLab('Fond')); rp.appendChild(faoNumFx(op,'axial',faoRA(op).axial,function(v){op.axial=Math.max(lmC,v);},44,0.1,lmC<0?'Surépaisseur au-dessus du Bas (mm). Négative : sous le Bas (jusqu’à '+lmC+' mm).':undefined));
    rp.appendChild(faoLab('Arrondi')); rp.appendChild(faoNumFx(op,'arrondi',isFinite(+op.arrondi)?+op.arrondi:0,function(v){op.arrondi=Math.max(0,v);},48,0.5));
    faoEntryRows(rp,op,(function(){const t=faoToolById(setup,op.toolId);
      return t&&+t.d>0?+t.d:10;})());
  }else if(op.type==='rough3d'||faoPocketAdapt(op)){
    if(faoPocketAdapt(op))faoPocketGeoRows(d,setup,op);
    // --- fiche Ébauche 3D : sections titrées pour les néophytes.
    // Chaque champ porte son nom complet + infobulle ; le mode unique et
    // l'entrée sont expliqués en une ligne, avec garde-fous chiffrés.
    const toolD=(function(){ const t=faoToolById(setup,op.toolId);
      return (isFinite(+t.d)&&+t.d>0)?+t.d:10; })();
    const aeNow=isFinite(+op.ae)&&+op.ae>0?+op.ae:toolD*0.6;
    const apNow=isFinite(+op.ap)&&+op.ap>0?+op.ap:5;
    // V0.99.0 : BRUT de départ — celui du posage, ou ce qu'il reste après les opérations
    // précédentes (usinage de reprise, src/88-fao-57-brut-restant.js)
    if(op.type==='rough3d')faoRestRows(d,setup,op);
    // Haut / Bas (+ lien d'arêtes) : onglet Hauteurs (faoPlanesCard)
    d.appendChild(faoH('Vidage'));
    const rM=faoRow();
    rM.appendChild(faoLab('Mode'));
    // V0.23.15 : deux modes — TROCHOÏDAL (valeur historique 'escargot' :
    // spirale puis demi-anneaux par côté) et ESCARGOT ('anneaux' : spirale puis
    // anneaux parallèles aux bords, qui tournent autour des îlots).
    const modeSel=faoSelAnim([ // V0.99.8 : étiquette animée au survol (src/88-fao-83)
      ['anneaux','Escargot · tourne autour des îlots','Spirale au centre de la zone, puis anneaux parallèles aux bords espacés de ae, du centre vers les faces : '+
        'dès qu’un îlot est présent, les anneaux l’entourent puis rejoignent ceux de la paroi. Chaque niveau est fini en entier (brut et brut restant : '+
        'l’air n’est pas usiné) ; la dernière passe suit les faces du solide.'],
      ['escargot','Trochoïdal · demi-anneaux par côté','Spirale au centre jusqu’aux murs les plus proches, puis demi-anneaux circulaires d’un côté puis de l’autre ; '+
        'la dernière passe de chaque niveau suit les faces du solide (au contact réel de l’outil torique ou boule).'],
      // V1.33.0 (Fred, 21/12 : « Dans Fusion, la 1ère passe […] vient finir la paroi directement ») : variante à valider
      ['paroi','Trochoïdal · paroi finie au passage','Comme le Trochoïdal, mais chaque demi-anneau qui touche une paroi la longe aussitôt, à la surépaisseur Parois : '+
        'la paroi est finie pendant le débourrage, sans tour complet à la fin du niveau. La fraise attaque par la paroi, fait l’arc, puis longe l’autre paroi, d’un seul trait. Seuls les bouts de paroi qu’aucun anneau n’a pu longer sont repris à la fin. Les mini-passes ne changent pas.'],
      // V0.98.0 : CONTOURS — une seule descente en spirale, puis passes parallèles
      // aux îlots et aux parois, pilotées par la matière réellement restante
      ['contours','Contours · une entrée, suit les îlots','Une seule descente par niveau, en hélice au centre (aucune si la zone donne sur le vide : entrée à plat par l’extérieur), spirale pour ouvrir, '+
        'puis passes parallèles aux îlots et aux parois, espacées de ae. La fraise suit la carte de la matière réellement restante : elle ne coupe que là où il reste du brut, '+
        'jamais plus que ae, passe partout et glisse à la cote dans le déjà-vidé d’un morceau à l’autre ; le niveau n’est fini que quand plus rien n’est accessible.']],
      (op.mode==='anneaux'||op.mode==='contours')?op.mode:(op.paroiPassage?'paroi':'escargot'),
      function(v){ op.mode=(v==='anneaux'||v==='contours')?v:'escargot'; if(op.mode!=='anneaux')delete op.uneEntree;
        if(v==='paroi')op.paroiPassage=true; else delete op.paroiPassage; },
      'Mode de vidage de l’ébauche 3D');
    rM.appendChild(modeSel);
    d.appendChild(rM);
    // V0.97.0 : ESCARGOT À UNE SEULE ENTRÉE — une hélice par niveau au centre,
    // puis un front qui s'élargit depuis ce point (spirale continue tant
    // qu'aucun mur ne la coupe), liaisons à la cote dans le déjà-vidé.
    if(op.mode==='anneaux'){
      const rU=faoRow();
      const cbU=document.createElement('input'); cbU.type='checkbox'; cbU.checked=!!op.uneEntree;
      cbU.title='Une seule entrée par niveau : une hélice au centre de la zone (aucune si la zone donne sur le vide : entrée à plat par l’extérieur), puis la fraise vide toute la surface en escargot depuis ce point, en contournant murs et îlots. '+
        'Les passages d’un morceau à l’autre glissent à la cote dans la zone déjà vidée ; la fraise ne se relève que si aucun passage dégagé n’existe.';
      cbU.onchange=function(){ faoSnapshot('une seule entrée');
        if(cbU.checked)op.uneEntree=true; else delete op.uneEntree;
        faoChanged(); };
      rU.appendChild(cbU);
      rU.appendChild(faoLab('Une seule entrée (hélice unique)'));
      d.appendChild(rU);
    }
    // 2026-10-08-003 : SENS DE PASSE — 'avalant' = sens de coupe constant
    // (aucune chaine retournée : les dents attaquent la matière de la même
    // façon sur tous les morceaux — sens de rotation de la fraise) ; défaut à
    // la création. 'bidir' = ancien comportement (retournement vers
    // l'extrémité la plus proche, triangles courts en fin de passe).
    // Document ancien sans champ = effectivement bidirectionnel → on affiche
    // 'bidir' (la valeur réelle) plutôt que le défaut d'usine.
    const rS=faoRow();
    rS.appendChild(faoLab('Sens'));
    rS.appendChild(faoSel([
      ['avalant','Sens unique · avalant','Toutes les passes coupent vers le même côté (dents attaquant la matière du même sens, comme la rotation de la fraise) : enchaînement au plus proche SANS retournement, retour rapide à vide en fin de passe. Défaut à la création (2026-10-08-003).'],
      ['bidir','Bidirectionnel','Chaque passe retourne vers l’extrémité la plus proche de la précédente (moins de trajet à vide, mais le sens de coupe alterne — lecture des documents antérieurs, comportement historique).']],
      (op.sens==='avalant')?'avalant':'bidir',
      function(v){ if(v==='avalant')op.sens='avalant'; else op.sens='bidir'; },
      'Sens de passe de l’ébauche 3D — avalant (sens de coupe constant) ou bidirectionnel (retournement vers l’extrémité la plus proche).'));
    d.appendChild(rS);
    d.appendChild(faoH('Passes (mm)'));
    const rP=faoRow();
    rP.appendChild(faoLab('Descente ap')); rP.appendChild(faoNumFx(op,'ap',op.ap,function(v){op.ap=Math.max(0.5,v);},48,0.5,
      'Descente : hauteur usinée par niveau (Maximum Stepdown).'));
    rP.appendChild(faoLab('Pas latéral ae')); rP.appendChild(faoNumFx(op,'ae',op.ae,function(v){op.ae=Math.max(0.5,v);},48,
      'Pas latéral : distance entre deux passes voisines (Stepover).'));
    rP.appendChild(faoLab('Mini-passes')); rP.appendChild(faoNumFx(op,'minipasses',op.minipasses||0,function(v){op.minipasses=Math.max(0,Math.min(50,Math.round(v)));},40,1,
      'Mini-passes Z par niveau : contour des parois entre deux plans (0 = off, 1 à 50). Profondeur k·ap/(nb+1) sous le plan du dessus, décalage radial décroissant.'));
    d.appendChild(rP);
    // V0.38.0 : mini-passes « seulement sur les pentes » (absent = partout)
    if(+op.minipasses>0){
      const rMp=faoRow();
      rMp.appendChild(faoLab('Mini-passes sur'));
      rMp.appendChild(faoSel([
        ['partout','Toutes les parois','Chaque mini-passe fait le tour de toutes les parois de la tranche, verticales comprises (comportement historique).'],
        ['pentes','Pentes seulement','Chaque mini-passe ne reprend que les morceaux de paroi où le niveau du dessous a laissé une marche (chanfreins, dépouilles, pentes) ; les parois verticales sont sautées.']],
        op.minipassesMode==='pentes'?'pentes':'partout',
        function(v){ if(v==='pentes')op.minipassesMode='pentes'; else delete op.minipassesMode; },
        'Où faire les mini-passes : toutes les parois, ou seulement là où il reste de la matière en escalier.'));
      // V0.39.0 : marche maxi — le nombre de mini-passes devient un maximum
      if(op.minipassesMode==='pentes'){
        rMp.appendChild(faoLab('Marche maxi'));
        rMp.appendChild(faoNum(+op.marcheMaxi>0?+op.marcheMaxi:0,function(v){if(v>0)op.marcheMaxi=Math.min(50,v);else delete op.marcheMaxi;},44,0.1,
          'Épaisseur de matière (mm, mesurée à l’horizontale) qu’on accepte de laisser en escalier sur une paroi. 0 = off. Les mini-passes deviennent un MAXIMUM : là où la paroi est presque verticale (marche plus petite que ce réglage sur tout le niveau), aucune ; plus la pente est douce, plus il en reste.'));
      }
      d.appendChild(rMp);
    }
    d.appendChild(faoHelp(
      'ae = '+(aeNow/toolD).toFixed(2)+'×Ø, ap = '+(apNow/toolD).toFixed(2)+'×Ø (outil Ø '+toolD+').'));
    d.appendChild(faoH('Matière à laisser (mm)'));
    const rR=faoRow();
    rR.appendChild(faoLab('Parois')); rR.appendChild(faoNumFx(op,'radial',faoRA(op).radial,function(v){op.radial=Math.max(0,v);},44,0.1,
      'Surépaisseur sur les côtés : l’ébauche s’arrête à cette distance des parois (la finition l’enlèvera).'));
    rR.appendChild(faoLab('Fond')); rR.appendChild(faoNumFx(op,'axial',faoRA(op).axial,function(v){op.axial=Math.max(0,v);},44,0.1,
      'Surépaisseur sur le fond : l’ébauche s’arrête à cette hauteur au-dessus du fond.'));
    d.appendChild(rR);
    d.appendChild(faoH('Finition')); // onglet Finition (comme le Contour) : parois, fond, fraise de finition
    // 2026-10-07-001 : FINITION DES PAROIS — N contours « Parois » → 0 par
    // niveau. Case OFF par défaut : aucun document existant ne bouge ; tant que
    // la case est cochée, le sig de l'op change → parcours périmé → rejeu.
    const rFi=faoRow();
    const cbFi=document.createElement('input'); cbFi.type='checkbox'; cbFi.checked=!!op.finitParois;
    cbFi.title='Finir les parois : sur la dernière passe en profondeur, N contours enlèvent la matière laissée « Parois » jusqu’à 0 (dernier à la cote théorique). Décochée = ébauche seule.';
    cbFi.onchange=function(){ faoSnapshot('finir les parois');
      if(cbFi.checked){ op.finitParois=true; if(!isFinite(+op.finitN))op.finitN=1;
        if(!isFinite(+op.finitProf))op.finitProf=1; }
      else{ delete op.finitParois; delete op.finitN; delete op.finitProf; }
      faoChanged(); };
    rFi.appendChild(cbFi);
    rFi.appendChild(faoLab('Finir parois'));
    const numFi=faoNumFx(op,'finitN',isFinite(+op.finitN)?Math.round(+op.finitN):1,function(v){
      op.finitN=Math.max(1,Math.min(9,Math.round(v)));},36,1,
      'Passes de finition des parois : de « Parois » à 0, réparties régulièrement (1 = directement à 0).');
    numFi.disabled=!op.finitParois;
    numFi.title='Nombre de contours de finition — cochez « Finir parois » pour le régler.';
    rFi.appendChild(numFi);
    rFi.appendChild(faoLab('passes'));
    d.appendChild(rFi);
    // 2026-10-15-001 : FINIR LE FOND — avec une surépaisseur « Fond » > 0, une
    // passe à la cote exacte du fond enlève la laisse ; la finition des parois
    // (dernière passe latérale) se fait à cette même hauteur.
    const rFf=faoRow();
    const cbFf=document.createElement('input'); cbFf.type='checkbox'; cbFf.checked=!!op.finitFond;
    cbFf.title='Finir le fond : avec une surépaisseur « Fond » > 0, une dernière passe à la cote exacte du fond enlève la laisse (et la finition des parois se fait à cette hauteur). Sans effet si Fond = 0.';
    cbFf.onchange=function(){ faoSnapshot('finir le fond');
      if(cbFf.checked)op.finitFond=true; else delete op.finitFond;
      faoChanged(); };
    rFf.appendChild(cbFf);
    rFf.appendChild(faoLab('Finir le fond'));
    d.appendChild(rFf);
    // V1.5.1 : FRAISE DE FINITION — après toute l'ébauche, une finition liée avec cette fraise
    // (faoFinSync) : un tour des parois à chaque fond, le fond si l'ébauche en a laissé.
    if(op.type==='rough3d'){
      const rFt=faoRow();
      rFt.appendChild(faoLab('Fraise de finition'));
      rFt.appendChild(faoSel([['','Aucune']].concat(faoToolOpts(setup)),op.finTool||'',function(v){
        if(v)op.finTool=v; else delete op.finTool; faoFinSync(setup); },
        'Fraise de finition : après toute l’ébauche, elle fait un seul tour des parois à chaque fond (matière laissée 0), et le fond si « Fond » > 0. Aucune = ébauche seule.'));
      d.appendChild(rFt);
      if(op.finTool){ // V1.5.3 : trous ignorés par la finition (absent = oui)
        const rTr=faoRow();
        const cbT=document.createElement('input'); cbT.type='checkbox'; cbT.checked=faoFinTrous(op);
        cbT.title='La finition ne fait pas le tour des trous (cavités rondes) : seulement les parois, le contour et les îlots. Décochée : elle fait aussi le tour des trous.';
        cbT.onchange=function(){ faoSnapshot('finition : ignorer les trous');
          if(cbT.checked)delete op.finTrous; else op.finTrous=false; faoFinSync(setup); faoChanged(); };
        rTr.appendChild(cbT);
        rTr.appendChild(faoLab('Finition : ignorer les trous'));
        // V1.5.4 : paliers en Z de la finition (1 = une passe au fond de chaque paroi)
        rTr.appendChild(faoLab('Paliers en Z'));
        rTr.appendChild(faoNum(Math.max(1,Math.round(+op.finPaliers)||1),function(v){ v=Math.max(1,Math.min(50,Math.round(v)||1)); if(v>1)op.finPaliers=v; else delete op.finPaliers; faoFinSync(setup); },40,1,
          'Nombre de passes en Z sur la hauteur de chaque paroi : 1 = une seule passe au fond, 2 = deux passes (mi-hauteur puis fond)…'));
        d.appendChild(rTr);
      }
      if(op.finTool)d.appendChild(faoHelp('Finition après l’ébauche avec cette fraise : un tour des parois à chaque fond'+
        (faoRA(op).axial>1e-9?' + le fond (Fond = '+faoRA(op).axial+' mm laissé)':' (fond à 0 : parois seules)')+
        ' — opération suivante de la liste.'));
    }
    if(op.type==='rough3d'&&(op.finitParois||op.finitFond||op.finTool))faoSeulRows(d,setup,op,!!op.finTool); // V1.35.11 : ébauche uniquement / finition uniquement
    // 2026-10-07-002 : PROFONDEURS DE FINITION — la « dernière passe » ne
    // racle la colonne que sur la hauteur de DENT ; mur > dent = N cotes
    // (haut-bas)/N vers le haut. 1 par defaut = comportement unique (documents
    // existants inchangés). Grise tant que Finir parois est décochée.
    const rZp=faoRow();
    rZp.appendChild(faoLab('Profondeurs'));
    const numZp=faoNumFx(op,'finitProf',isFinite(+op.finitProf)?Math.round(+op.finitProf):1,function(v){
      op.finitProf=Math.max(1,Math.min(9,Math.round(v)));},36,1,
      'Profondeurs de finition : 1 = dernière passe seule (fraise à dent haute), N = la séquence se répète vers le haut, écartés de hauteur du mur / N (dent ≥ écart).');
    numZp.disabled=!op.finitParois;
    rZp.appendChild(numZp);
    rZp.appendChild(faoLab('cotes'));
    d.appendChild(rZp);
    const npz=isFinite(+op.finitProf)?Math.max(1,Math.min(9,Math.round(+op.finitProf))):1;
    if(op.finitParois)d.appendChild(faoHelp(
      'Finition : '+Math.round(op.finitN)+' contour(s) × '+npz+' profondeur(s) sur la DERNIÈRE passe en profondeur '+
      '(écart = hauteur du mur / '+npz+' — dent ≥ écart ; 1 = la dent couvre le mur seule) — '+
      Math.round(op.finitN)+'×'+npz+'× plus de calcul de région sur ces cotes seulement.'));
    d.appendChild(faoH('Trajectoire'));
    // 2026-10-22-001 : FINIR UNE RÉGION AVANT L'AUTRE — dès que la zone se
    // sépare en régions indépendantes, chacune est finie jusqu'en bas avant la
    // suivante (au lieu de passer d'un côté à l'autre à chaque niveau).
    const rRg=faoRow();
    const cbRg=document.createElement('input'); cbRg.type='checkbox'; cbRg.checked=!!op.parRegion;
    cbRg.title='Finir une région avant l’autre : dès que la zone se sépare en régions indépendantes (aucune matière commune), chaque région est usinée jusqu’en bas avant de passer à la suivante. Décochée = niveau par niveau, d’un côté à l’autre.';
    cbRg.onchange=function(){ faoSnapshot('ordre par région');
      if(cbRg.checked)op.parRegion=true; else delete op.parRegion;
      faoChanged(); };
    rRg.appendChild(cbRg);
    rRg.appendChild(faoLab('Finir une région avant l’autre'));
    d.appendChild(rRg);
    const rT2=faoRow();
    rT2.appendChild(faoLab('Arrondi')); rT2.appendChild(faoNumFx(op,'arrondi',isFinite(+op.arrondi)?+op.arrondi:0,function(v){op.arrondi=Math.max(0,v);},48,0.5,
      'Rayon d’arrondi des angles vifs (sort en G2/G3, trajectoire fluide). 0 = angles vifs.'));
    faoEntryRows(rT2,op,toolD);
    d.appendChild(rT2);
  }else if(op.type==='geofinish'&&faoParoisOn(op)){
    // V1.5.4 : Finition « Parois » — tours des parois, du contour et des îlots, à chaque fond
    // (src/88-fao-90-ebauche3d.js, finition seule), paliers en Z, trous ignorés
    d.appendChild(faoH('Passes'));
    const gP=faoRow();
    gP.appendChild(faoLab('Trajectoire'));
    gP.appendChild(faoSel(faoGeoTrajOpts(),'parois',function(v){ faoSnapshot('trajectoire'); op.traj=v; try{renderProps();}catch(e){} faoChanged(); },
      'Type de trajectoire — Parois = finition des contours et des îlots.'));
    gP.appendChild(faoLab('Paliers en Z'));
    gP.appendChild(faoNum(Math.max(1,Math.round(+op.finPaliers)||1),function(v){ v=Math.max(1,Math.min(50,Math.round(v)||1)); if(v>1)op.finPaliers=v; else delete op.finPaliers; },40,1,
      'Nombre de passes en Z sur la hauteur de chaque paroi : 1 = une seule passe au fond, 2 = deux passes (mi-hauteur puis fond)…'));
    gP.appendChild(faoLab('Sens'));
    gP.appendChild(faoSel([
      ['avalant','Avalant','Coupe en avalant (matière à gauche de la fraise).'],
      ['bidir','Opposé','Coupe en opposition.']],
      (op.sens==='bidir')?'bidir':'avalant',
      function(v){ op.sens=(v==='bidir')?'bidir':'avalant'; },'Sens de coupe le long des parois.'));
    d.appendChild(gP);
    const gT=faoRow();
    const cbT=document.createElement('input'); cbT.type='checkbox'; cbT.checked=faoFinTrous(op);
    cbT.title='Les trous ronds (perçages, alésages) sont ignorés : seulement les parois, le contour et les îlots. Décochée : la fraise fait aussi le tour des trous.';
    cbT.onchange=function(){ faoSnapshot('ignorer les trous'); if(cbT.checked)delete op.finTrous; else op.finTrous=false; faoChanged(); };
    gT.appendChild(cbT);
    gT.appendChild(faoLab('Ignorer les trous'));
    d.appendChild(gT);
    // V1.5.26 : comme la finition de l'ébauche — parois seules, ou parois + fond (fond laissé par l'ébauche)
    if(!faoRestOn(op)){
      const gF=faoRow();
      const cbF=document.createElement('input'); cbF.type='checkbox'; cbF.checked=!!op.finFond;
      cbF.title='Les fonds sont aussi vidés à leur cote (quand l’ébauche y a laissé de la matière) ; la dernière passe suit les parois. Décochée : seulement les parois.';
      cbF.onchange=function(){ faoSnapshot('finir les fonds'); if(cbF.checked)op.finFond=true; else delete op.finFond; faoChanged(); };
      gF.appendChild(cbF);
      gF.appendChild(faoLab('Finir aussi les fonds'));
      d.appendChild(gF);
    }
    d.appendChild(faoHelp('Un tour des parois à chaque fond (îlots compris), seulement là où il y a une paroi verticale à finir et sans refaire un tour déjà fait plus bas ; descente dans la matière déjà enlevée et entrée en arc de cercle.'));
    d.appendChild(faoH('Entrées'));
    const gE=faoRow();
    faoEntryRows(gE,op,(function(){const t=faoToolById(setup,op.toolId);return t&&+t.d>0?+t.d:8;})());
    d.appendChild(gE);
    faoRestRows(d,setup,op);
    d.appendChild(faoH('Matière à laisser (mm)'));
    const gM=faoRow();
    gM.appendChild(faoLab('Surépaisseur')); gM.appendChild(faoNumFx(op,'laisse',op.laisse,function(v){op.laisse=Math.max(faoLaisseMinOp(setup,op,'parois'),v);},48,0.1,'Matière laissée sur les parois (mm). 0 = à la cote. Négative : la fraise va au-delà de la cote (jusqu’à '+faoLaisseMinOp(setup,op,'parois')+' mm avec cette fraise).'));
    d.appendChild(gM);
  }else if(op.type==='geofinish'){
    // 2026-10-14-011 : fiche en sections (onglets) — Hauteurs, Passes, Entrées, Matière
    d.appendChild(faoH('Passes'));
    const gP=faoRow();
    gP.appendChild(faoLab('Pas')); gP.appendChild(faoNumFx(op,'step',op.step,function(v){op.step=Math.max(0.2,v);},52,0.5,'Écart entre deux passes voisines, mesuré sur la surface (mm). Plus il est petit, plus les crêtes sont basses.'));
    // V0.99.20 (Fred) : facteur de lissage des passes (crêtes constantes)
    if(op.traj!=='parallel'){
      gP.appendChild(faoLab('Lissage'));
      gP.appendChild(faoNumFx(op,'lissage',faoScLissage(op),function(v){ op.lissage=Math.max(0,Math.min(10,v)); },44,0.5,
        'Facteur de lissage des passes (0 à 10, environ le rayon en mm) : 0 = passes d’origine ; plus grand = les pointes en V des passes s’arrondissent. Les passes ne se croisent jamais ; la profondeur reste calculée sur la pièce (jamais de surcoupe) ; l’écart entre deux passes s’élargit un peu là où elles sont arrondies.'));
    }
    d.appendChild(gP);
    const gE=faoRow();
    // 2026-10-04-009 : entrée identique à l'ébauche 3D — hélice réservée si un
    // ébauche 3D est active avant (sinon rampe). 2026-10-08-004 : circ par
    // défaut (même règle : sans ébauche avant, faoGeoEntryMode retombe rampe).
    faoEntryRows(gE,op,(function(){const t=faoToolById(setup,op.toolId);
      return t&&+t.d>0?+t.d:8;})());
    // 2026-10-13-007 : SENS DE PASSE (rétro-ingénierie cav.txt : passes 2/3 en
    // sens opposé) — 'bidir' (défaut) = alternance du sens de coupe à surcoût
    // borné ; 'avalant' = proximité sans alternance, ordre haut→bas. Document
    // ancien sans champ = bidir (comportement réel).
    gP.appendChild(faoLab('Sens'));
    gP.appendChild(faoSel([
      ['bidir','Bidirectionnel · sens opposé','Chaque passe alterne le sens de coupe par rapport à la précédente (moins de trajet à vide, enchaînement au plus proche en sens inverse).'],
      ['avalant','Sens unique · avalant','Toutes les passes dans le même sens, avalant (côté déjà usiné à droite, matière à gauche — comme Fusion 360 en Crêtes constantes). Défaut à la création.']],
      (op.sens==='avalant')?'avalant':'bidir',
      function(v){ if(v==='avalant')op.sens='avalant'; else op.sens='bidir'; },
      'Sens de coupe des passes — sens unique avalant par défaut (façon Fusion 360).'));
    // 2026-10-13-007 : TRAJECTOIRE (rétro-ingénierie cav.txt + visu Fusion
    // « passes bleues ») — 'iso' (défaut, documents anciens) = niveaux
    // horizontaux + anneaux plateaux ; 'parallel' = passes 3D parallèles à
    // pas constant le long de l'axe long, continues à travers boss et parois.
    gP.appendChild(faoLab('Trajectoire'));
    gP.appendChild(faoSel([
      ['scallop','Crêtes constantes · offsets des bords','Façon Fusion 360 : anneaux FERMÉS à distance constante SUR la surface, depuis chaque bord de la zone (îlot, contour), qui se rencontrent à mi-chemin ; les restes sont finis en boucles concentriques. Liaisons en S au contact, aucune surcoupe (descente outil). Défaut à la création.'],
      ['parallel','Parallèle · passes 3D','Passes 3D parallèles à espacement constant le long de l’axe long de la pièce : chaque passe suit la surface en Z, continue à travers boss et parois, façon Fusion 360.'],
      FAO_TRAJ_PAROIS],
      (op.traj==='parallel')?'parallel':'scallop',
      function(v){ if(v==='parois'){ faoSnapshot('trajectoire'); op.traj='parois'; try{renderProps();}catch(e){} faoChanged(); return; }
        op.traj=(v==='parallel')?'parallel':'scallop'; pdShow(); },
      'Type de trajectoire — parallèle = passes 3D continues façon Fusion 360.'));
    // 2026-10-13-007 : DIRECTION des passes (mode Parallèle) — Auto (axe long
    // de la pièce), X, Y, ou Angle libre en degrés depuis X (0 = X, 90 = Y).
    // Pour aligner sur une arête/face : lire son angle dans l'esquisse ou
    // l'arbre et le saisir ici (la sélection géométrique directe viendra).
    // Direction/Angle n'ont de sens qu'en Parallèle : masqués en Crêtes constantes.
    const pdEls=[];
    const pdShow=function(){ pdEls.forEach(function(e){ e.style.display=(op.traj==='parallel')?'':'none'; }); };
    pdEls.push(gP.appendChild(faoLab('Direction')));
    const pdSel=faoSel([
      ['auto','Auto · axe long','Passes le long du plus grand côté de la pièce (choix automatique).'],
      ['x','X','Passes parallèles à l’axe X.'],
      ['y','Y','Passes parallèles à l’axe Y.'],
      ['ang','Angle…','Angle libre en degrés depuis X (champ suivant).']],
      (op.pdir==='x'||op.pdir==='y'||op.pdir==='ang')?op.pdir:'auto',
      function(v){ if(v==='x'||v==='y'||v==='ang'){op.pdir=v;if(v==='ang'&&!isFinite(+op.pdirAng))op.pdirAng=0;} else {delete op.pdir;delete op.pdirAng;} },
      'Direction des passes — actif en trajectoire Parallèle.');
    pdEls.push(gP.appendChild(pdSel));
    pdEls.push(gP.appendChild(faoLab('Angle°')));
    pdEls.push(gP.appendChild(faoNumFx(op,'pdirAng',isFinite(+op.pdirAng)?+op.pdirAng:0,function(v){op.pdirAng=v;if(op.pdir!=='ang'){op.pdir='ang';pdSel.value='ang';}},52,1,
      'Angle des passes en degrés depuis X (0 = X, 90 = Y). Saisir bascule en mode Angle.')));
    pdShow();
    // V0.99.3 (Fred) : « Ignorer les trous » — crêtes constantes seulement. Chaque
    // petit trou était un bord de la zone : anneaux autour, remontées, et au-delà de 12 bords
    // des bandes oubliées. Bouchés, la boule passe par-dessus (src/89-fao-cretes.js).
    if(op.traj!=='parallel'){
      const gT=faoRow();
      const cbT=document.createElement('input'); cbT.type='checkbox'; cbT.checked=faoHoleMax(op)>0; // V0.99.5 : coché par défaut
      cbT.title='Les trous de la zone (perçages, alésages…) sont traités comme bouchés : la boule passe par-dessus au niveau du fond, sans tourner autour ni y plonger. Les trous plus grands que le diamètre indiqué restent des bords de la zone.';
      cbT.onchange=function(){ faoSnapshot('ignorer les trous'); op.holeMax=cbT.checked?10:0; faoChanged(); };
      gT.appendChild(cbT);
      gT.appendChild(faoLab('Ignorer les trous'));
      if(faoHoleMax(op)>0){
        gT.appendChild(faoLab('jusqu’à Ø'));
        gT.appendChild(faoNumFx(op,'holeMax',faoHoleMax(op),function(v){ op.holeMax=Math.max(0.5,Math.min(500,v)); },44,1,
          'Diamètre maximal (mm) des trous ignorés. 10 mm par défaut.'));
        gT.appendChild(faoLab('mm'));
      }
      d.appendChild(gT);
    }
    // 2026-10-04-004 : limites Z (au-delà, relief non fini) + garde-fou fraise droite.
    d.appendChild(faoH('Entrées'));
    d.appendChild(gE);
    faoRestRows(d,setup,op); // V0.99.1 : brut restant aussi en finition
    d.appendChild(faoH('Matière à laisser (mm)'));
    const gM=faoRow();
    gM.appendChild(faoLab('Surépaisseur')); gM.appendChild(faoNumFx(op,'laisse',op.laisse,function(v){op.laisse=Math.max(faoLaisseMinOp(setup,op,'3d'),v);},48,0.1,'Matière laissée sur toute la surface (mm). 0 = à la cote. Négative : la fraise creuse sous la surface (au plus le rayon de bout : '+faoLaisseMinOp(setup,op,'3d')+' mm avec cette fraise ; fraise droite : pas de négatif).'));
    d.appendChild(gM);
    const tG=faoToolById(setup,op.toolId);
    if(tG&&tG.kind==='flat'){
      geoNote=document.createElement('div'); geoNote.className='fao-note';
      geoNote.textContent=op.geoBlocked
        ? '⚠ Fraise droite refusée : le modèle n\'est pas horizontal (pente > 8°). Utilisez une boule ou une torique.'
        : 'Fraise droite : finition réservée aux faces horizontales — le reste du modèle n\'est pas usiné.';
    }
    // 2026-10-13-007 : DIAG embarqué (fond nu : quelle phase est morte ?) —
    // zones par famille + chaînes, plan détecté ou non.
    if(op.geoDiag){
      const gd=op.geoDiag;
      const gdEl=document.createElement('div'); gdEl.className='fao-meta';
      if(gd.fronts!==undefined)
        gdEl.textContent='Diag : '+gd.fronts+' bord(s)'+(gd.holes?(' · '+gd.holes+' trou(s) ignoré(s)'):'')+' · anneaux '+(gd.rings||[]).join('/')+' · '+(gd.rest||0)+' boucles de reste · '+(gd.seq||0)+' séquence(s) · '+(gd.slides||0)+' glissement(s) · '+(gd.lifts||0)+' remontée(s) · '+(gd.tips||0)+' pointe(s) · '+(gd.ms||0)+' ms';
      else
      gdEl.textContent='Diag : '+gd.chains+' chaînes ('+gd.slope+' pentes · '+gd.plate+' plateaux · '+gd.par+' // · '+gd.rest+' restes)'+(gd.flat?'':' · ⚠ aucun plan détecté');
      d.appendChild(gdEl);
    }
  }else if(op.type==='geodesic'){
    // 2026-10-21-001 : faces pilotes, pas, sens, surépaisseur (src/89-fao-geodesique.js)
    faoGeoFiche(d,setup,op);
  }else if(op.type==='drill'){
    // 2026-10-15-011 : cycle, profondeur, ordre + trous du modèle (src/89-fao-percage.js)
    faoDrillSections(setup,op,d);
  }
  // 2026-10-21-003 : faces usinables (bleu) / intouchables (rouge) — src/89-fao-faces.js
  try{ faoFaceListsFiche(d,setup,op); }catch(e){}
  if(rp.children.length)d.appendChild(rp); // vide pour l'Ébauche 3D (sections propres)
  if(geoNote)d.appendChild(geoNote);
  // V1.5.14 (Fred, 04/12 : « Le brut restant est important dans pas mal d'opérations » ; « Toutes les quatre »)
  if(faoRestPost(op))faoRestRows(d,setup,op);
  // 2026-10-08-002 : plans de l'opération (dégagement / retrait), hérités du
  // posage tant que non modifiés — avant la zone (les plans cadrent tout).
  d.appendChild(faoPlanesCard(setup,op));
  // Limite d'usinage (tout, rectangle, chaîne d'arêtes, ou esquisse).
  // 2026-10-21-001 : la géodésique n'a pas de zone — ses faces pilotes la font.
  if(op.type!=='geodesic'){
  d.appendChild(faoH('Zone'));
  const rl=faoRow();
  const limMode=op.limit?(op.limit.mode||'all'):'all';
  rl.appendChild(faoLab('Zone'));
  rl.appendChild(faoSel([['all','Tout usiner'],['rect','Rectangle'],['chain','Chaîne d\'arêtes'],['sketch','Esquisse']],limMode,function(v){
    if(v==='rect'){
      const s=faoOpView(setup,op).stock||faoStock(); // repère 3+2 : brut vu par l'opération
      op.limit={mode:'rect',x0:s.x0,y0:s.y0,x1:s.x1,y1:s.y1,side:'center',extra:0};
    }else if(v==='chain'){
      const old=op.limit&&op.limit.mode==='chain'?op.limit:null;
      op.limit=old||{mode:'chain',loop:[],closed:false,nEdges:0,tangent:true,side:'center',extra:0};
      faoChainStart(setup.id,op.id);
    }else if(v==='sketch'){
      // 2026-10-13-001 : zone par esquisse — pas de sélection 3D : la boucle
      // est extraite du contour (faoSketchLoop) dès l'esquisse choisie ci-dessous.
      const old=op.limit&&op.limit.mode==='sketch'?op.limit:null;
      op.limit=old||{mode:'sketch',sk:'',loop:[],closed:true,side:'center',extra:0};
    }else delete op.limit;
  },'Zone usinée : tout le brut, un rectangle, l’intérieur d’une chaîne d’arêtes, ou le contour d’une esquisse.'));
  if(limMode==='rect'&&op.limit){
    const L=op.limit;
    rl.appendChild(faoNum(faoDsp(op,L.x0,0),function(v){L.x0=faoInp(op,v,0);},52,null,'Rectangle : coin X mini (mm)'));
    rl.appendChild(faoNum(faoDsp(op,L.y0,1),function(v){L.y0=faoInp(op,v,1);},52,null,'Rectangle : coin Y mini (mm)'));
    rl.appendChild(faoNum(faoDsp(op,L.x1,0),function(v){L.x1=faoInp(op,v,0);},52,null,'Rectangle : coin X maxi (mm)'));
    rl.appendChild(faoNum(faoDsp(op,L.y1,1),function(v){L.y1=faoInp(op,v,1);},52,null,'Rectangle : coin Y maxi (mm)'));
  }
  const geoOwn=faoPocketAdapt(op)||faoContourProfil(op)||op.type==='chamfer'||op.type==='slotcut'; // bord / profil / arêtes : section propre
  if(!geoOwn&&!(op.type==='drill'&&op.src==='model'))d.appendChild(rl); // trous du modèle : pas de zone
  if(limMode==='chain'&&op.limit&&!geoOwn){
    const rc=faoRow();
    const hasLoop=(op.limit.loop||[]).length>=3;
    const info=document.createElement('span');
    info.className='fao-meta';
    info.textContent=hasLoop
      ?(op.limit.nEdges||'?')+' arêtes, boucle '+(op.limit.closed?'fermée':'refermée')
        +(op.limit.tangent?' (tangentes)':'')+' · '+op.limit.loop.length+' pts'
      :'aucune boucle — sélectionnez des arêtes';
    rc.appendChild(info);
    const bs=document.createElement('button'); bs.textContent=hasLoop?'Re-sélectionner':'Sélectionner';
    bs.style.fontSize='.72rem';
    bs.onclick=function(){ faoChainStart(setup.id,op.id); };
    rc.appendChild(bs);
    d.appendChild(rc);
    if(op.limit.stale){
      const ws=document.createElement('div');
      ws.className='fao-alert';
      ws.textContent='⚠ Modèle modifié : arêtes non retrouvées — boucle inchangée (obsolète), re-sélectionnez la chaîne.';
      d.appendChild(ws);
    }
  }
  if(limMode==='sketch'&&op.limit){
    // 2026-10-13-001 : choix de l'esquisse de la zone — la boucle est extraite
    // AU CHOIX (faoSketchLoop) puis RE-EXTRAPOLÉE à chaque rejeu (faoSketchReplay).
    const L=op.limit;
    const rsk=faoRow();
    rsk.appendChild(faoLab('Esquisse'));
    const skOpts=[['','— choisir une esquisse —','Contour fermé (traits forts) ou cercle seul, plan horizontal, sans îlot ni trou.']];
    ((typeof doc!=='undefined'&&doc&&doc.sketches)||[]).concat(faoSkList(setup)).forEach(function(s){
      skOpts.push([s.id,s.name+' · '+sketchFaceLabel(s),(s.entities||[]).length+' traits']);
    });
    rsk.appendChild(faoSel(skOpts,L.sk||'',function(v){
      L.sk=v||'';
      const w=L.sk?faoSketchLoop(L.sk):null;
      if(w&&w.length>=3){ L.loop=w; L.closed=true; L.stale=false; }
      else L.loop=[];
    },'Esquisse de la zone : contour extérieur unique en vue XY, plan horizontal, sans îlot ni trou. Re-extraite à chaque rejeu.'));
    d.appendChild(rsk);
    const hasLoopS=(L.loop||[]).length>=3;
    const infoS=document.createElement('div');
    if(hasLoopS){
      infoS.className='fao-help';
      infoS.textContent='Boucle de '+L.loop.length+' pts — re-extraite à chaque rejeu (éditer l’esquisse met la zone à jour).';
    }else{
      infoS.className='fao-alert';
      infoS.textContent=L.sk
        ?'⚠ Esquisse absente ou inutilisable (plan non horizontal, contours multiples, îlot ou trou, cercle avec d’autres traits) — zone NON appliquée.'
        :'Aucune esquisse choisie — zone NON appliquée.';
    }
    d.appendChild(infoS);
    if(L.stale&&hasLoopS){
      const ws=document.createElement('div');
      ws.className='fao-alert';
      ws.textContent='⚠ Esquisse supprimée ou devenue inutilisable — boucle inchangée (obsolète) : re-choisissez une esquisse.';
      d.appendChild(ws);
    }
  }
  if((limMode==='rect'||limMode==='chain'||limMode==='sketch')&&op.limit&&!faoContourProfil(op)&&op.type!=='chamfer'&&op.type!=='slotcut'){
    const rs=faoRow();
    rs.appendChild(faoLab('Outil'));
    rs.appendChild(faoSel([
      ['center','Centre dedans','Le centre de l’outil reste dans la zone.'],
      ['in','Outil dedans','L’outil entier reste dans la zone (retrait d’un rayon).'],
      ['out','Tout couvrir','La zone est entièrement balayée, l’outil déborde d’un rayon.']],
      op.limit.side||'center',function(v){op.limit.side=v;},
      'Position de l’outil par rapport au bord de la zone.'));
    rs.appendChild(faoLab('Marge'));
    rs.appendChild(faoNumFx(op.limit,'extra',op.limit.extra||0,function(v){op.limit.extra=v;},44,0.5,
      'Élargit (+) ou rétrécit (−) la zone en mm.'));
    d.appendChild(rs);
  }
  // 2026-10-08-003 : ZONE INTÉRIEURE (îlot à préserver) — on usine ENTRE la
  // zone extérieure et cet îlot. Règle outil fixée « hors de l'îlot » (side
  // 'out' interne) : la Marge ajoute de la distance entre l'outil et l'îlot.
  const rl2=faoRow();
  const lim2Mode=op.limit2?(op.limit2.mode||'rect'):'none';
  rl2.appendChild(faoLab('Zone int.'));
  rl2.appendChild(faoSel([
    ['none','Aucune','Pas de zone intérieure : toute la matière de la zone extérieure est usinée.'],
    ['rect','Rectangle (îlot)','Rectangle à NE PAS usiner — l\'outil reste à un rayon + marge du contour.'],
    ['chain','Chaîne d\'arêtes','Îlot délimité par des arêtes du modèle — même règle outil, re-suivi à chaque rejeu.'],
    ['sketch','Esquisse','Îlot délimité par un contour d\'esquisse — re-extrait à chaque rejeu.']],
    lim2Mode,function(v){
      if(v==='rect'){
        const s=faoOpView(setup,op).stock||faoStock(); // repère 3+2 : brut vu par l'opération
        const cx=((+s.x0)+(+s.x1))/2, cy=((+s.y0)+(+s.y1))/2;
        const w=Math.max(2,Math.min((+s.x1)-(+s.x0),(+s.y1)-(+s.y0))*0.15);
        op.limit2={mode:'rect',x0:Math.round((cx-w)*100)/100,y0:Math.round((cy-w)*100)/100,
          x1:Math.round((cx+w)*100)/100,y1:Math.round((cy+w)*100)/100,extra:0};
      }else if(v==='chain'){
        const old=op.limit2&&op.limit2.mode==='chain'?op.limit2:null;
        op.limit2=old||{mode:'chain',loop:[],closed:false,nEdges:0,tangent:true,side:'out',extra:0};
        faoChainStart(setup.id,op.id,'chain2');
      }else if(v==='sketch'){
        // 2026-10-13-002 : îlot par esquisse — on garde l'ancien choix d'esquisse
        // si on y revenait, sinon on repart d'une îlot vide (jamais deviné).
        const old=op.limit2&&op.limit2.mode==='sketch'?op.limit2:null;
        op.limit2=old||{mode:'sketch',sk:'',loop:[],closed:true,side:'out',extra:0};
      }else delete op.limit2;
    },
    'Zone intérieure (îlot) : matière à NE PAS toucher — l\'ébauche usine entre les deux zones.'));
  if(lim2Mode==='rect'&&op.limit2){
    const L2=op.limit2;
    rl2.appendChild(faoNum(faoDsp(op,L2.x0,0),function(v){L2.x0=faoInp(op,v,0);},52,null,'Îlot : coin X mini (mm)'));
    rl2.appendChild(faoNum(faoDsp(op,L2.y0,1),function(v){L2.y0=faoInp(op,v,1);},52,null,'Îlot : coin Y mini (mm)'));
    rl2.appendChild(faoNum(faoDsp(op,L2.x1,0),function(v){L2.x1=faoInp(op,v,0);},52,null,'Îlot : coin X maxi (mm)'));
    rl2.appendChild(faoNum(faoDsp(op,L2.y1,1),function(v){L2.y1=faoInp(op,v,1);},52,null,'Îlot : coin Y maxi (mm)'));
  }
  if(!faoContourProfil(op)&&op.type!=='chamfer'&&op.type!=='slotcut'&&!(op.type==='drill'&&op.src==='model'))d.appendChild(rl2); // trous du modèle, chanfrein : ni zone ni îlot
  if(lim2Mode==='chain'&&op.limit2){
    const rc2=document.createElement('div');
    rc2.className='fao-row';
    const hasLoop2=(op.limit2.loop||[]).length>=3;
    const info2=document.createElement('span');
    info2.className='fao-meta';
    info2.textContent=hasLoop2
      ?('îlot : '+(op.limit2.nEdges||'?')+' arêtes, boucle '+(op.limit2.closed?'fermée':'refermée')
        +' · '+op.limit2.loop.length+' pts')
      :'aucune boucle — sélectionnez les arêtes de l\'îlot';
    rc2.appendChild(info2);
    const bs2=document.createElement('button'); bs2.textContent=hasLoop2?'Re-sélectionner':'Sélectionner';
    bs2.style.fontSize='.72rem';
    bs2.onclick=function(){ faoChainStart(setup.id,op.id,'chain2'); };
    rc2.appendChild(bs2);
    d.appendChild(rc2);
    if(op.limit2.stale){
      const ws2=document.createElement('div');
      ws2.className='fao-alert';
      ws2.textContent='⚠ Modèle modifié : arêtes de l\'îlot non retrouvées — boucle inchangée (obsolète), re-sélectionnez.';
      d.appendChild(ws2);
    }
  }
  if(lim2Mode==='sketch'&&op.limit2){
    // 2026-10-13-002 : îlot par ESQUISSE — miroir de la limite esquisse :
    // boucle extraite au choix, re-extrapée à chaque rejeu (faoSketchReplay).
    const L2=op.limit2;
    const rsk2=document.createElement('div');
    rsk2.className='fao-row';
    rsk2.appendChild(faoLab('Esquisse'));
    const skOpts2=[['','— choisir une esquisse —','Contour fermé (traits forts) ou cercle seul, plan horizontal, sans îlot ni trou.']];
    ((typeof doc!=='undefined'&&doc&&doc.sketches)||[]).concat(faoSkList(setup)).forEach(function(s){
      skOpts2.push([s.id,s.name+' · '+sketchFaceLabel(s),(s.entities||[]).length+' traits']);
    });
    rsk2.appendChild(faoSel(skOpts2,L2.sk||'',function(v){
      L2.sk=v||'';
      const w=L2.sk?faoSketchLoop(L2.sk):null;
      if(w&&w.length>=3){ L2.loop=w; L2.closed=true; L2.stale=false; }
      else L2.loop=[];
    },'Esquisse de l\'îlot : contour extérieur unique en vue XY, plan horizontal, sans îlot ni trou. Re-extraite à chaque rejeu.'));
    d.appendChild(rsk2);
    const hasLoopS2=(L2.loop||[]).length>=3;
    const infoS2=document.createElement('div');
    if(hasLoopS2){
      infoS2.className='fao-help';
      infoS2.textContent='Îlot : boucle de '+L2.loop.length+' pts — re-extraite à chaque rejeu (éditer l’esquisse met l’îlot à jour).';
    }else{
      infoS2.className='fao-alert';
      infoS2.textContent=L2.sk
        ?'⚠ Esquisse absente ou inutilisable (plan non horizontal, contours multiples, îlot ou trou, cercle avec d’autres traits) — îlot NON appliqué.'
        :'Aucune esquisse choisie — îlot NON appliqué.';
    }
    d.appendChild(infoS2);
    if(L2.stale&&hasLoopS2){
      const wsS2=document.createElement('div');
      wsS2.className='fao-alert';
      wsS2.textContent='⚠ Esquisse supprimée ou devenue inutilisable — boucle inchangée (obsolète) : re-choisissez une esquisse.';
      d.appendChild(wsS2);
    }
  }
  if(op.limit2&&lim2Mode!=='none'){
    const rs2=faoRow();
    rs2.appendChild(faoLab('Marge'));
    rs2.appendChild(faoNumFx(op.limit2,'extra',op.limit2.extra||0,function(v){op.limit2.extra=v;},44,0.5,
      'Distance supplémentaire (+) entre l\'outil et l\'îlot, en mm.'));
    d.appendChild(rs2);
  }
  } // fin zone (hors géodésique)
  // 2026-10-15-010 : onglet « Outil » (vitesse, avances, portée) — avant le bilan.
  try{ d.appendChild(faoOpToolSection(setup,op)); }catch(e){}
  const sf=faoOpCutting(op,setup);
  const rr=faoRow();
  const rs=document.createElement('span');
  rs.className='fao-meta';
  // Ouvrir une operation ne doit PAS la recalculer : le cache est lu (IDB ou
  // memoire). Lecture en cours -> « … » qui se remplit tout seul ; cache lu mais
  // parcours absent -> on le DIT, on ne lance pas ~90 s derriere un clic de fiche.
  const mv=faoMovesStat(op,setup);
  if(!mv){
    if(faoMovesPending()){
      rs.textContent='S'+sf.s+' F'+sf.f+' · chargement du parcours…';
      faoMovesPreloadSoon();
    }else{
      rs.textContent='S'+sf.s+' F'+sf.f+' · pas de parcours en mémoire — « Tout régénérer »';
    }
  }else{
    const ee=faoEstimate(mv,sf.f,faoRapide(setup),faoAccel(setup));
    // V0.99.77 : opération répétée — temps d'une copie × nombre de copies usinées
    const kc=(function(){ try{ return faoOpsSeq(setup).filter(function(E){ return E.op===op; }).length; }catch(e){ return 1; } })();
    rs.textContent='S'+sf.s+' F'+sf.f+' · '+mv.length+' pts · ≈'+ee.tmin.toFixed(1)+' min'
      +(kc>1?(' × '+kc+' copies = ≈'+(ee.tmin*kc).toFixed(1)+' min'):'');
  }
  rr.appendChild(rs);
  try{ faoDepartRows(d,setup,op); }catch(e){} // V1.3.35 : point de départ (fraise glissée dans la vue)
  try{ faoOpFrameRows(d,setup,op); }catch(e){} // 2026-10-16-020 : repère propre (3+2) de l'opération
  d.appendChild(rr);
  try{ const tc=faoCardTabs(d,op); if(tc)return tc; }catch(e){}
  return d;
}
/* ----- fiche du posage ----- */
function faoSetupFiche(p,setup){
  const stock=faoStock();
  p.appendChild(faoH('Posage · '+setup.name));
  const rN=faoRow();
  rN.appendChild(faoLab('Nom'));
  rN.appendChild(faoTxt(setup.name,function(v){ setup.name=faoProgName(v)||setup.name; },120));
  if(faoRoot().setups.length>1)
    rN.appendChild(faoMini('Supprimer',function(){
      const r=faoRoot();
      r.setups=r.setups.filter(function(s){return s.id!==setup.id;});
      r.activeSetupId=(r.setups[0]||{}).id||null;
      try{ sel={kind:null,id:null}; }catch(e){}
    }));
  p.appendChild(rN);
  const rM=faoRow();
  rM.appendChild(faoLab('Machine'));
  rM.appendChild(faoSel(Object.keys(FAO_POSTS).map(function(k){return [k,FAO_POSTS[k].label];}),
    setup.machine||'siemens630',function(v){ setup.machine=v; }));
  rM.appendChild(faoLab('Origine '+(setup.wcs||'G54')));
  rM.appendChild(faoSel([['G54','G54'],['G55','G55'],['G56','G56'],['G57','G57'],['G58','G58'],['G59','G59']],
    setup.wcs||'G54',function(v){ setup.wcs=v; }));
  p.appendChild(rM);
  // V0.99.92 : usinage grande vitesse HSC du Fagor (G501 / G500), comme le post Fusion
  const PMh=FAO_POSTS[setup.machine||setup.post];
  if(PMh&&PMh.kind==='fagor'){
    const R=faoHscReglage(setup,PMh);
    const rH=faoRow();
    rH.appendChild(faoLab('Usinage grande vitesse HSC'));
    rH.appendChild(faoSel([
      ['auto','Automatique','G501 au début de chaque opération de fraisage, G500 avant un changement d’outil, un perçage et la fin du programme.'],
      ['off','Arrêt','Aucun G501 / G500 dans le programme.']],
      R.on?'auto':'off',function(v){ setup.hsc=v; },
      'Use HSC high speed machining (post Fusion Fagor) : lissage de trajectoire G501 de la CN Fagor.'));
    p.appendChild(rH);
    if(R.on){
      const rA=faoRow();
      rA.appendChild(faoLab('Accélération de lissage'));
      rA.appendChild(faoNumFx(setup,'hscAccel',R.accel,function(v){ if(v>0)setup.hscAccel=Math.max(30,Math.min(200,v)); },48,5,
        'Smoothing contouring acceleration : pourcentage d’accélération du G501 (mot A), de 30 à 200 %. 60 par défaut.'));
      rA.appendChild(faoLab('%'));
      p.appendChild(rA);
      p.appendChild(faoHelp('G501 A'+(+R.accel.toFixed(2))+' E… J100 M1 au début de chaque opération de fraisage : E = tolérance × 1,2 comme Fusion (0,12 en ébauche 3D et poche adaptative, 0,012 ailleurs). G500 avant un changement d’outil, un perçage et la fin du programme.'));
    }
  }
  // 2026-10-16-017 : origine = un des 27 points cardinaux (clic dans la vue) du brut ou du modèle
  const rO=faoRow();
  const spO=faoOriginSpec(setup);
  rO.appendChild(faoLab('Origine sur'));
  rO.appendChild(faoSel([['stock','Brut'],['model','Modèle']],spO.src,
    function(v){ setup.origin={pt:faoOriginSpec(setup).pt,src:v}; },
    'Boîte dont les points cardinaux servent d’origine : le brut (avec ses marges) ou le modèle usiné.'));
  rO.appendChild(faoLab('· '+faoCardLabel(spO.pt)));
  p.appendChild(rO);
  const rOp=faoRow();
  [['Dessus X0Y0',[0,0,1]],['Dessus centre',[0.5,0.5,1]],['Centre',[0.5,0.5,0.5]],['Dessous X0Y0',[0,0,0]]].forEach(function(q){
    rOp.appendChild(faoMini(q[0],function(){ setup.origin={pt:q[1].slice(),src:faoOriginSpec(setup).src}; },'Origine : '+faoCardLabel(q[1])));
  });
  p.appendChild(rOp);
  p.appendChild(faoHelp('Ou cliquez l’un des points blancs de la vue (coins, milieux d’arêtes, centres de faces, centre). Le repère du posage s’y place ; le G-code est relatif à ce point.'));
  faoOrderRows(p,setup); // V0.99.76 : ordre d'usinage (liste, par outil, par numéro d'outil)
  faoFrameRows(p,setup); // 2026-10-16-019 : orientation Z / X du repère du posage
  // Indexation 3+2 (table C + B) — {0,0} = usinage 3 axes strictement inchangé.
  // 2026-10-16-020 : le 3+2 se règle désormais PAR OPÉRATION (onglet Repère) ; la ligne
  // du posage ne reste visible que pour un ancien document qui en porte un.
  const r32=faoRow();
  const O=faoOrient(setup);
  if(O.b!==0||O.c!==0){
  r32.appendChild(faoLab('3+2 B'));
  r32.appendChild(faoNum(O.b,function(v){ setup.orient={b:Math.round(v*1000)/1000,c:faoOrient(setup).c}; },
    44,5,"Bascule de table autour de Y (degrés). 0 = usinage 3 axes. Non nul : Siemens = TRAORI(1) + positionnement B/C (XYZ restent repère pièce) ; Fagor 8065 = machine 3 axes : indexation ignorée à l'export (aucun B/C, alerte)."));
  r32.appendChild(faoLab('C'));
  r32.appendChild(faoNum(O.c,function(v){ setup.orient={b:faoOrient(setup).b,c:Math.round(v*1000)/1000}; },
    44,5,"Rotation de table autour de Z (degrés) — indexation de la pièce dans le plan d'usinage."));
  r32.appendChild(faoLab('°'));
  r32.appendChild(faoMini('3 axes',function(){ setup.orient={b:0,c:0}; },
    'Remise à plat : annule l\'indexation 3+2 (B=0, C=0).'));
  p.appendChild(r32);
  p.appendChild(faoHelp('Ancien réglage 3+2 du posage (orientation par défaut de ses opérations). Le 3+2 se règle maintenant par opération : onglet « Repère » de l’opération. « 3 axes » le retire.'));
  }
  const PM=FAO_POSTS[setup.machine||setup.post]||{};
  if(PM.axes===3&&(O.b!==0||O.c!==0)){
    const w32=document.createElement('div');
    w32.className='fao-alert';
    w32.textContent='⚠ '+PM.label+' = machine 3 axes : cette indexation 3+2 sera IGNORÉE à l\'export (programme émis à plat, aucun B/C).';
    p.appendChild(w32);
  }
  // Modèle : corps à usiner
  p.appendChild(faoH('Modèle à usiner'));
  const rB=faoRow();
  let bl=[];
  try{ bl=(typeof bodies!=='undefined'&&bodies?bodies:[]).filter(function(b){return b&&!b.ghost;}); }catch(e){}
  if(!bl.length)rB.appendChild(faoLab('Aucun corps (tout le brut).'));
  else{
    rB.className='mf-pick-list'; // V0.99.78 : une ligne par corps (hors faoTidyRows)
    const all=setup.bodies==='all';
    const cbs=[]; // 2026-10-22-007 : cases gardées en main (faoTidyRows éclate la rangée)
    bl.forEach(function(b){
      const cb=document.createElement('input'); cb.type='checkbox'; cbs.push(cb);
      cb.checked=all||(Array.isArray(setup.bodies)&&setup.bodies.indexOf(b.id)>=0);
      const nm=(b.name||b.id)+'';
      // V0.99.78 : liste compacte (une ligne par corps, case à gauche), comme les autres listes
      const lb=mfPickRow(cb,nm,'',{title:'Usiner « '+nm+' » dans ce posage'});
      cb.onchange=function(){
        faoSnapshot('corps modélisés du posage');
        const checked=[];
        try{
          cbs.forEach(function(x,i){
            if(x.checked&&bl[i])checked.push(bl[i].id); });
        }catch(e){}
        setup.bodies=(checked.length===bl.length)?'all':checked;
        faoChanged();
      };
      rB.appendChild(lb);
    });
  }
  p.appendChild(rB);
  // V1.5.33 : usiner une copie de la pièce sans perçages ni chanfreins (src/89-fao-sans-details.js)
  // V1.6.0 : deux cases — perçages, chanfreins (Fred, 04/12)
  if(bl.some(function(b){return b.kind==='body'||b.kind==='import';})){ // V1.6.33 : STEP seul compris
    const md=faoSdMode(setup),MD=faoSdM(md);
    const tCom='Les opérations qui suivent la forme (ébauche 3D, finitions, poche à îlots, contour sur profil…) calculent sur une copie de la pièce '+
      'refaite sans eux : beaucoup plus rapide. La pièce affichée ne change pas ; les perçages, l’opération Chanfrein et le '+
      'contrôle de la pièce lisent toujours la vraie pièce. La copie contient toujours toute la vraie pièce.';
    const caseSd=function(coche,champ,texte,quoi){
      const r=faoRow();
      const cb=document.createElement('input'); cb.type='checkbox'; cb.checked=coche;
      const t='Usiner sans '+quoi+'. '+tCom; cb.title=t;
      cb.onchange=function(){ faoSnapshot(texte.toLowerCase());
        // ancienne case unique (V1.5.33) : remplacée par les deux réglages
        if(setup.sansDetails){ delete setup.sansDetails; setup.sansPercages=true; setup.sansChanfreins=true; }
        if(cb.checked)setup[champ]=true; else delete setup[champ];
        faoChanged(); };
      r.appendChild(mfPickRow(cb,texte,'',{title:t}));
      p.appendChild(r);
    };
    caseSd(MD.P,'sansPercages','Usiner sans les perçages','les perçages (fonctions Perçage)');
    // V1.6.33 : trous ronds d'un STEP importé bouchés jusqu'à ce Ø (Fred, 07/12 : « peut-être mettre une case pour donner une valeur »)
    if(MD.P){
      const rD=faoRow();rD.style.marginLeft='18px';
      const tD='Pièce importée (STEP) : elle n’a pas de fonctions Perçage. Ses trous ronds jusqu’à ce Ø sont bouchés pour le calcul '+
        '(au-delà, ils sont usinés à la fraise). Les trous faits dans ConceptCAD ne comptent que s’ils viennent d’une fonction Perçage. 0 = aucun.';
      rD.appendChild(faoLab('Trous importés jusqu’à Ø'));
      rD.appendChild(faoNum(faoSdTrouD(setup),function(v){ setup.sansTrousD=Math.max(0,Math.min(200,v)); },44,1,tD));
      rD.title=tD;
      p.appendChild(rD);
    }
    caseSd(MD.C,'sansChanfreins','Usiner sans les chanfreins','les chanfreins');
    // V1.6.32 : « Usiner sans les poches » — la fraise passe par-dessus les découpes cochées (Fred, 07/12)
    caseSd(!!setup.sansPoches,'sansPoches','Usiner sans les poches','les poches cochées dans la liste (découpes) : la fraise passe par-dessus, comme pour les trous');
    if(setup.sansPoches){
      const PL=faoSdPochesListe(setup);
      const bx=document.createElement('div'); bx.className='mf-pick-list'; bx.style.marginLeft='18px';
      if(!PL.length){ const n0=document.createElement('div'); n0.className='fao-note'; n0.textContent='Aucune découpe dans la pièce.'; bx.appendChild(n0); }
      PL.forEach(function(E){
        const cb=document.createElement('input'); cb.type='checkbox'; cb.checked=E.on;
        const t='Cochée : la fraise passe par-dessus cette poche. Décochée : la poche reste dans le modèle à usiner.'+
          (E.auto?' Proposée d’office : elle commence au fond d’une autre poche.':'')+' Survolez la ligne pour la voir encadrée sur la pièce.';
        const lb=mfPickRow(cb,(E.f.name||E.f.id)+'',E.n>1?'×'+E.n:'',{title:t});
        cb.onchange=function(){ faoSnapshot('poches ignorées du posage');
          if(!setup.poches)setup.poches={};
          setup.poches[E.f.id]=cb.checked;
          faoSdPocheMontre(null);
          faoChanged(); };
        lb.onmouseenter=function(){ faoSdPocheMontre(E.ids); };
        lb.onmouseleave=function(){ faoSdPocheMontre(null); };
        bx.appendChild(lb);
      });
      p.appendChild(bx);
    }
    if(md||setup.sansPoches){
      const R=faoSdResume(setup),P=MD.P,C=MD.C;
      const L=[];if(P)L.push(R.trous+' perçage(s)');if(P&&R.bouches)L.push(R.bouches+' trou(s) importé(s) bouché(s)');if(C)L.push(R.chanfreins+' chanfrein(s)');if(setup.sansPoches)L.push(R.poches+' poche(s)');
      const n=document.createElement('div');
      n.className=R.err?'fao-alert':'fao-note';
      n.textContent=R.err?('⚠ '+R.err):
        (!R.trous&&!R.chanfreins&&!R.poches&&!R.bouches?'Rien à retirer du modèle : la pièce complète sert.':
        ('Ignorés pour le calcul : '+L.join(', ')+
        (R.fusion?' — un chanfrein ajoutait de la matière : la vraie pièce y est gardée.':'.')+
        (R.msgs.length?' Fonctions non refaites sur la copie : '+R.msgs.slice(0,3).join(' ; '):'')));
      p.appendChild(n);
    }
  }
  // Brut + bridage
  p.appendChild(faoH('Brut · bridage'));
  // 2026-10-16-018 : forme du brut — boîte, cylindre ou modèle (un corps EST le brut)
  const shpS=faoStockShape(setup);
  const rShp=faoRow();
  rShp.appendChild(faoLab('Forme'));
  // V1.6.1 : « Résultat d'un posage » — la matière laissée par un autre posage (src/89-fao-brut-posage.js)
  const bpC=faoBpCandidates(setup);
  const shpL=[['box','Boîte'],['cyl','Cylindre'],['solid','Modèle (corps)']];
  if(bpC.length||shpS==='posage')shpL.push(['posage','Résultat d’un posage']);
  rShp.appendChild(faoSel(shpL,shpS,function(v){
    if(v==='posage'){
      faoSnapshot('brut = résultat d’un posage');
      if(setup.stockShape==='solid')faoStockBodyRestore(setup);
      if(setup.stockFrom==null||!bpC.some(function(s){return s.id===setup.stockFrom;})){
        // le posage juste au-dessus dans la liste, sinon le premier possible
        const L=faoRoot().setups||[],i=L.indexOf(setup);let pk=null;
        for(let k=i-1;k>=0&&!pk;k--)if(bpC.indexOf(L[k])>=0)pk=L[k];
        setup.stockFrom=(pk||bpC[0]||{}).id;
      }
      setup.stockShape='posage'; setup.stockSrc='bodies';
      faoStock(); faoChanged();
      if(typeof renderProps==='function')renderProps();
      return;
    }
    if(setup.stockShape==='posage'&&setup.stock){ delete setup.stock.solid; delete setup.stock.posage; delete setup.stock.sig; }
    if(v==='solid'){
      setup.stockShape='solid';
      let id=setup.stockBody;
      if(id==null){const f=(typeof bodies!=='undefined'&&bodies?bodies:[]).filter(function(b){return b&&!b.ghost&&b.mesh;})[0];id=f?f.id:null;}
      if(id!=null)faoStockBodySet(id,setup);
    }else{
      if(setup.stockShape==='solid'){ faoStockBodyRestore(setup); setup.stockSrc='bodies'; }
      setup.stockShape=v;
    }
    faoStock();
    if(typeof renderProps==='function')renderProps();
  },'Boîte (modèle + marges), cylindre (barre ronde : axe, Ø et longueur auto ou saisis), modèle : un corps du document EST le brut (brut de fonderie, ébauche importée), ou résultat d’un posage : la matière laissée par les opérations d’un autre posage (pièce retournée…).'));
  p.appendChild(rShp);
  if(shpS==='posage'){
    const rPo=faoRow();
    rPo.appendChild(faoLab('Brut ='));
    if(bpC.length)rPo.appendChild(faoSel(bpC.map(function(s){return [s.id,'résultat de « '+(s.name||s.id)+' »'];}),
      setup.stockFrom!=null?setup.stockFrom:bpC[0].id,function(v){
        faoSnapshot('brut = résultat d’un posage');
        const q=bpC.filter(function(s){return String(s.id)===String(v);})[0];
        setup.stockFrom=q?q.id:v; faoStock(); faoChanged();
        if(typeof renderProps==='function')renderProps();
      },'Posage dont la matière restante (toutes ses opérations actives, dans leur ordre d’usinage) est le brut de celui-ci, vue dans la position de ce posage.'));
    else rPo.appendChild(faoLab('aucun autre posage de fraisage'));
    p.appendChild(rPo);
    const I=faoBpInfo(setup),nI=document.createElement('div');
    nI.className=(I.err||I.vide)?'fao-alert':'fao-note';
    nI.textContent=I.err?('⚠ '+I.err):I.vide?'⚠ Plus aucune matière dans le résultat de « '+I.nom+' » : brut gardé tel quel.':
      ('Matière laissée par « '+I.nom+' » : '+I.n+' opération'+(I.n>1?'s':'')+' rejouée'+(I.n>1?'s':'')+' (moteur « Lisse »'+(I.gpu?', carte graphique':'')+', pas '+String(I.pas).replace('.',',')+' mm, '+I.ms+' ms).'+
      (I.manque?' ⚠ '+I.manque+' opération'+(I.manque>1?'s':'')+' de ce posage sans parcours à jour : « Tout régénérer » pour en tenir compte.':''));
    p.appendChild(nI);
  }
  if(shpS==='cyl'){
    const rCy=faoRow();
    const scy=(setup.stock&&setup.stock.cyl)||null;
    rCy.appendChild(faoLab('Axe'));
    rCy.appendChild(faoSel([['z','Z'],['x','X'],['y','Y']],setup.cylAxis||'z',function(v){ setup.cylAxis=v; faoStock(); },
      'Axe du cylindre (repère pièce).'));
    rCy.appendChild(faoLab('Ø'));
    rCy.appendChild(faoNumFx(setup,'cylD',isFinite(+setup.cylD)&&+setup.cylD>0?+setup.cylD:(scy?+(2*scy.r).toFixed(3):0),function(v){ setup.cylD=v>0?v:0; faoStock(); },48,1,
      'Diamètre du brut (mm). 0 = automatique : cercle circonscrit au modèle + marge XY.'));
    rCy.appendChild(faoLab('L'));
    const Lc=scy?(scy.axis==='x'?setup.stock.x1-setup.stock.x0:scy.axis==='y'?setup.stock.y1-setup.stock.y0:setup.stock.z1-setup.stock.z0):0;
    rCy.appendChild(faoNumFx(setup,'cylL',isFinite(+setup.cylL)&&+setup.cylL>0?+setup.cylL:+Lc.toFixed(3),function(v){ setup.cylL=v>0?v:0; faoStock(); },48,1,
      'Longueur du brut (mm). 0 = automatique : modèle + surépaisseurs (Z+/Z− pour un axe Z, marge XY aux deux bouts sinon). Saisie : axe Z = dessus conservé, axe X/Y = milieu conservé.'));
    rCy.appendChild(faoMini('Auto',function(){ setup.cylD=0; setup.cylL=0; faoStock(); },'Ø et longueur recalculés depuis le modèle et les marges.'));
    p.appendChild(rCy);
  }
  if(shpS==='solid'){
    const rSo=faoRow();
    rSo.appendChild(faoLab('Brut ='));
    const bL=(typeof bodies!=='undefined'&&bodies?bodies:[]).filter(function(b){return b&&!b.ghost&&b.mesh;});
    if(bL.length)rSo.appendChild(faoSel(bL.map(function(b){return [b.id,String(b.name||b.id)];}),
      setup.stockBody!=null?setup.stockBody:bL[0].id,function(v){ faoStockBodySet(v,setup); faoStock(); },
      'Corps qui EST le brut (forme réelle, sans marge) — masqué dans la vue dès choisi, l’œil de l’arbre le réaffiche.'));
    else rSo.appendChild(faoLab('aucun corps'));
    p.appendChild(rSo);
  }
  // Source de la boîte : tous les corps (défaut), un seul corps, ou saisie manuelle.
  const modeS=(setup.stockSrc==='body'||setup.stockSrc==='manual')?setup.stockSrc:'bodies';
  const rSrc=faoRow();
  rSrc.appendChild(faoLab('Source'));
  rSrc.appendChild(faoSel([['bodies','Tous les corps'],['body','Corps choisi'],['manual','Manuel']],
    modeS,function(v){
      if(v==='manual'){ faoStock(); faoStockBodyRestore(setup); setup.stockSrc='manual'; } // fige la boîte courante
      else if(v==='body'){
        let id=setup.stockBody;
        if(id==null){
          const first=(typeof bodies!=='undefined'&&bodies?bodies:[])
            .filter(function(b){return b&&!b.ghost&&b.mesh;})[0];
          id=first?first.id:null;
        }
        if(id!=null)faoStockBodySet(id,setup); // désigne + masque le corps choisi
        else{ setup.stockSrc='body'; setup.stockBody=null; faoStock(); }
      }
      else{ // bodies
        faoStockBodyRestore(setup); // ré-affiche le corps qu'on avait masqué
        setup.stockSrc='bodies';
        faoStock();
      }
      if(typeof renderProps==='function')renderProps();
    },
    'D’où vient la boîte du brut : bbox des corps visibles (défaut), bbox d’un seul corps (barreau importé à côté du brut — masqué dans la vue dès choisi, l’œil de l’arbre le réaffiche) ou boîte saisie à la main.'));
  const solLike=shpS==='solid'||shpS==='posage'; // V1.6.1 : forme réelle, ni source ni marge
  if(!solLike)p.appendChild(rSrc);
  if(modeS==='body'&&!solLike){
    const rBd=faoRow();
    rBd.appendChild(faoLab('Brut ='));
    const bList=(typeof bodies!=='undefined'&&bodies?bodies:[])
      .filter(function(b){return b&&!b.ghost&&b.mesh;});
    if(bList.length){
      rBd.appendChild(faoSel(bList.map(function(b){return [b.id,String(b.name||b.id)];}),
        setup.stockBody!=null?setup.stockBody:bList[0].id,
        function(v){ faoStockBodySet(v,setup); },
        'Corps dont la boîte englobante (+ marge) sert de brut. Dès choisi, il est masqué dans la vue (œil de l’arbre pour le revoir).'));
    }else{
      const nb=document.createElement('span');
      nb.className='fao-empty';
      nb.textContent='aucun corps visible — brut resté par défaut';
      rBd.appendChild(nb);
    }
    p.appendChild(rBd);
  }
  if(modeS==='manual'){
    const sM=(setup.stock&&[setup.stock.x0,setup.stock.y0,setup.stock.z0,
      setup.stock.x1,setup.stock.y1,setup.stock.z1].every(isFinite))?setup.stock:faoStock();
    const rM1=faoRow(), rM2=faoRow();
    const mkM=function(k,lab,rr){
      rr.appendChild(faoLab(lab));
      rr.appendChild(faoNumFx(sM===setup.stock?setup.stock:null,k,isFinite(+sM[k])?+sM[k]:0,function(v){
        setup.stock=setup.stock||{}; setup.stock[k]=v;
      },44));
    };
    mkM('x0','X0',rM1); mkM('y0','Y0',rM1); mkM('z0','Z0',rM1);
    mkM('x1','X1',rM2); mkM('y1','Y1',rM2); mkM('z1','Z1',rM2);
    p.appendChild(rM1); p.appendChild(rM2);
    const nM=document.createElement('div');
    nM.className='fao-help';
    nM.textContent='Boîte manuelle (repère monde) — jamais recalculée automatiquement.';
    p.appendChild(nM);
  }
  const rS=faoRow();
  const OGs=faoOriginPoint(setup); // cotes du brut relatives à l'origine du posage (Z0)
  const fx=function(v,i){ return (+v-OGs[i]).toFixed(0); };
  rS.appendChild(faoLab('Brut '+fx(stock.x0,0)+','+fx(stock.y0,1)+','+fx(stock.z0,2)
    +' → '+fx(stock.x1,0)+','+fx(stock.y1,1)+','+fx(stock.z1,2)));
  if(modeS!=='manual')rS.appendChild(faoMini('MAJ brut',function(){ faoStock(); }));
  p.appendChild(rS);
  if(modeS!=='manual'&&!solLike){
    const rMg=faoRow();
    rMg.appendChild(faoLab('Marge XY'));
    rMg.appendChild(faoNumFx(setup,'marge',setup.marge,function(v){ setup.marge=Math.max(0,v); faoStock(); },40,1,
      'Surépaisseur du brut autour du modèle, en X et en Y (mm).'));
    p.appendChild(rMg);
    const rMz=faoRow(); // 2e ligne : la fiche est étroite, Z− passait seul à la ligne
    rMz.appendChild(faoLab('Surép. Z+'));
    rMz.appendChild(faoNumFx(setup,'margeZp',isFinite(+setup.margeZp)?+setup.margeZp:0,function(v){ setup.margeZp=Math.max(0,v); faoStock(); },40,0.5,
      'Surépaisseur du brut AU-DESSUS du modèle (mm) — matière à surfacer.'));
    rMz.appendChild(faoLab('Z−'));
    rMz.appendChild(faoNumFx(setup,'margeZm',isFinite(+setup.margeZm)?+setup.margeZm:0,function(v){ setup.margeZm=Math.max(0,v); faoStock(); },40,0.5,
      'Surépaisseur du brut AU-DESSOUS du modèle (mm) — talon / prise d’étau.'));
    p.appendChild(rMz);
  }
  const rF=faoRow();
  rF.appendChild(faoLab('Bridage'));
  rF.appendChild(faoTxt((setup.fixture&&setup.fixture.note)||'',function(v){
    setup.fixture=setup.fixture||{}; setup.fixture.note=String(v).slice(0,80); },110));
  rF.appendChild(faoLab('Dégagement radial'));
  rF.appendChild(faoNumFx(setup.fixture||null,'radial',setup.fixture?setup.fixture.radial:5,function(v){
    setup.fixture=setup.fixture||{}; setup.fixture.radial=Math.max(0,v); },44));
  rF.appendChild(faoLab('Dégagement axial'));
  rF.appendChild(faoNumFx(setup.fixture||null,'axial',setup.fixture?setup.fixture.axial:5,function(v){
    setup.fixture=setup.fixture||{}; setup.fixture.axial=Math.max(0,v); },44));
  p.appendChild(rF);
  // Bornes Z du bridage : références « Haut/Bas du bridage » des plans
  // (2026-10-08-002). Défaut = fond/dessus du brut (non stocké tant qu'édité).
  const rFZ=faoRow();
  rFZ.appendChild(faoLab('Bridage Z bas'));
  rFZ.appendChild(faoNumFx(setup.fixture||null,'z0',isFinite(+setup.fixture.z0)?+setup.fixture.z0:stock.z0,function(v){
    setup.fixture=setup.fixture||{}; setup.fixture.z0=v; },44,1,
    'Bas du bridage (mm, repère monde) — référence « Bas du bridage » des plans. Défaut = fond du brut.'));
  rFZ.appendChild(faoLab('Bridage Z haut'));
  rFZ.appendChild(faoNumFx(setup.fixture||null,'z1',isFinite(+setup.fixture.z1)?+setup.fixture.z1:stock.z1,function(v){
    setup.fixture=setup.fixture||{}; setup.fixture.z1=v; },44,1,
    'Haut du bridage (mm, repère monde) — référence « Haut du bridage » des plans. Défaut = dessus du brut.'));
  p.appendChild(rFZ);
  const nF=document.createElement('div');
  nF.className='fao-help';
  nF.textContent='Bridage mémorisé (phase suivante : évitement dans les parcours).';
  p.appendChild(nF);
  p.appendChild(faoH('Plans · sortie')); // 2026-10-22-008 : onglet « Plans »
  const rC=faoRow();
  rC.appendChild(faoLab('Sortie'));
  rC.appendChild(faoNumFx(setup,'secu',setup.secu,function(v){ setup.secu=Math.max(0,v); },48,0.5,
    "Sortie de pièce (mm hors matière) : (1) dépassement XY en bout de ligne — l'outil sort de la pièce de cette valeur avant son demi-tour, (2) hauteur de calcul des parcours et des cycles de perçage en mode « Retrait minimum ». Généralement 5 à 10."));
  rC.appendChild(faoLab('Arrosage'));
  rC.appendChild(faoSel([['flood','M7/M08'],['through','M8'],['off','arrêt']],setup.coolant||'flood',
    function(v){ setup.coolant=v; }));
  p.appendChild(rC);
  // 2026-10-08-002 : plans de référence (Fusion360) + mode des remontées —
  // remplace les anciens champs absolus « Retrait » et « Plan Z ».
  const effP=faoPlaneEff(setup,null);
  const tgtP={setupId:setup.id,opId:null};
  p.appendChild(faoPlaneRow('clear','Dégagement',effP.clear,setup,null,tgtP));
  p.appendChild(faoPlaneRow('retr','Retrait',effP.retr,setup,null,tgtP));
  const rMd=faoRow();
  rMd.appendChild(faoLab('Remontées'));
  rMd.appendChild(faoSel([
    ['min5','Retrait minimum','Entre deux passes, l’outil ne monte que de la valeur choisie au-dessus de la matière qu’il survole, sans dépasser le plan de retrait.'],
    ['plan','Toujours plan de retrait','Entre deux passes, l’outil monte toujours au plan de retrait : plus haut et plus lent, mais simple à vérifier.']],
    effP.mode,function(v){ setup.planes=setup.planes||{}; setup.planes.mode=v; },
    'Remontées entre deux passes : retrait minimum (valeur au choix) OU toujours le plan de retrait.'));
  if(effP.mode!=='plan'){
    rMd.appendChild(faoNumFx(setup,'liftMin',faoLiftMin(setup),function(v){ if(v>0)setup.liftMin=v; },48,0.5,
      'Retrait minimum (mm) : hauteur de la remontée entre deux passes, au-dessus de la matière survolée. Le plan de retrait reste le plafond.'));
    rMd.appendChild(faoLab('mm'));
  }
  p.appendChild(rMd);
  p.appendChild(faoHelp(
    'Plans en mm par référence (« depuis ») + décalage. Dégagement = position avant le travail, '+
    'changement d\'outil et rotation du plateau. Retrait = rapides entre les passes. Opérations : héritent de ces valeurs '+
    'tant qu\'elles ne les touchent pas ; tout plan reste ≥ dessus du brut.'));
  // V0.99.9 : gamme automatique des perçages — réglée AVANT de sélectionner les trous
  p.appendChild(faoH('Gamme de perçage automatique'));
  if(typeof faoDrillCfgRows==='function')p.appendChild(faoDrillCfgRows(setup));
  p.appendChild(faoH('Machine · temps')); // 2026-10-22-008 : onglet « Temps »
  const rV=faoRow();
  rV.appendChild(faoLab('Rapide G0'));
  rV.appendChild(faoNumFx(setup,'rapide',faoRapide(setup),function(v){ setup.rapide=Math.max(1,Math.round(v)); },
    56,100,'Vitesse des déplacements en mode rapide (mm/min) — employée pour l\'estimation des temps.'));
  rV.appendChild(faoLab('Plongée'));
  rV.appendChild(faoNumFx(setup,'plungePct',faoPlungePct(setup),function(v){ setup.plungePct=Math.min(100,Math.max(1,v)); },
    36,100,"Pourcentage de l'avance de coupe appliqué à la plongée (F de plongée des G1 Z)."));
  rV.appendChild(faoLab('% de F'));
  const rA=faoRow();
  rA.appendChild(faoLab('Accélération'));
  rA.appendChild(faoNumFx(setup,'accel',faoAccel(setup),function(v){ setup.accel=Math.max(100,Math.round(v)); },
    44,100,"Accélération de la machine (mm/s²) — le temps des rapides vaut d/v + v/A, un rapide court coûte plus que sa longueur."));
  rA.appendChild(faoLab('mm/s²'));
  rA.appendChild(faoLab('Changement d’outil'));
  rA.appendChild(faoNumFx(setup,'toolChg',faoToolChg(setup),function(v){ setup.toolChg=Math.max(0,Math.round(v)); },
    40,5,"Durée d'un changement d'outil (secondes) ajoutée à l'estimation pour chaque changement de groupe outil."));
  rA.appendChild(faoLab('s'));
  p.appendChild(rV);
  p.appendChild(rA);
  // La fiche reste LA configuration du posage. Les usinages, l'export, les
  // outils, + Posage, ▶ Usinage et « Tout régénérer » vivent dans l'arbre FAO
  // (faoInitUI) : on ne promène plus la même action à deux endroits.
  const st=document.createElement('div');
  st.className='fao-stats';
  st.textContent=faoStatsText();
  p.appendChild(st);
  const note=document.createElement('div');
  note.className='fao-note';
  note.textContent='3 axes : G0/G1, G2/G3 (arrondis) + cycles de perçage (CYCLE81/G81). Validez toujours le 1er programme en simulation / à vide sur la CN.';
  p.appendChild(note);
}
/* ----- dispatcher panneau droit ----- */
function faoRenderProps(p,s){
  try{ faoMovesPreloadSoon(); }catch(e){} // foin-et-oubli : le cache se remplit pendant qu'on regarde
  try{
    p.innerHTML='';
    try{ p.className='col fao-panel'; }catch(e){}
    const r=faoRoot();
    let setup=null, op=null, idx=-1;
    if(s.kind==='faoSetup'){
      setup=r.setups.filter(function(x){return x.id===s.id;})[0]||null;
    }else{
      setup=r.setups.filter(function(x){return x.id===(s.setup||r.activeSetupId);})[0]||faoSetup();
      if(setup)(setup.ops||[]).forEach(function(o,i){ if(o.id===s.id){op=o;idx=i;} });
    }
    if(!setup){ const d=document.createElement('div'); d.textContent='Posage introuvable.'; p.appendChild(d); return; }
    if(setup.proc==='tour'){ // V1.2.7 : fiches du tour
      if(op)tourOpFiche(p,setup,op,idx); else tourSetupFiche(p,setup);
      faoTidyRows(p); return;
    }
    if(typeof faoChainMode!=='undefined'&&faoChainMode&&op&&
       faoChainMode.setupId===setup.id&&faoChainMode.opId===op.id){
      faoChainPanel(p,setup,op);
      return;
    }
    const wall=(!op&&s.wall)?faoWallList(setup).filter(function(w){return w.id===s.wall;})[0]:null;
    if(wall){ faoWallFiche(p,setup,wall); faoTidyRows(p); return; } // V0.23.20 : corps FAO
    if(op&&faoIsPattern(op)){ faoPatternFiche(p,setup,op,idx); faoTidyRows(p); return; } // V0.95.1
    if(op){
      p.appendChild(faoH('Opération · '+setup.name));
      p.appendChild(faoOpCardElement(setup,op,idx));
      const back=faoRow();
      const bb=document.createElement('button'); bb.textContent='← Posage '+setup.name; bb.style.fontSize='.72rem';
      bb.onclick=function(){ faoSelectSetup(setup.id); };
      back.appendChild(bb);
      p.appendChild(back);
    }else{
      faoSetupFiche(p,setup);
      faoSetupTabs(p,setup); // 2026-10-22-008 : onglets du posage
    }
    faoTidyRows(p); // 2026-10-22-007 : même présentation que le panneau Plan
  }catch(e){}
}

function faoStatsGroups(job){
  // Groupes d'outils SANS toucher aux parcours : faoJobMoves() calcule les absents,
  // et une estimation affichée n'a pas le droit de produire une trajectoire.
  // V0.99.76 : groupes de la séquence réelle (répétitions développées, ordre par outil).
  try{ return faoToolChanges(faoOpsSeq(job),job); }catch(e){ return 0; }
}
function faoStats(job){
  if(job&&job.proc==='tour'&&typeof tourStats==='function')return tourStats(job);
  // Estimation complète du posage : temps de coupe + rapides (accélération
  // machine) + changements d'outil (nb de groupes outil - 1) × durée unitaire.
  // V0.99.77 (constat du 24/11 : l'ébauche répétée 6 fois de STEP.conceptcad comptait une fois,
  // ≈ 82 min annoncées pour 5 h 27 de simulation) : chaque opération compte autant de fois
  // qu'elle est usinée — copies des répétitions (faoOpsSeq). Une copie déplacée, tournée ou
  // en miroir a les mêmes longueurs : temps d'une copie × nombre de copies.
  let cut=0, rap=0, tm=0, n=0, nc=0, wait=false, missing=0;
  const nb=new Map(); let seqOk=false;
  try{ faoOpsSeq(job).forEach(function(E){ if(E&&E.op)nb.set(E.op,(nb.get(E.op)||0)+1); }); seqOk=true; }catch(e){}
  faoActiveOps(job).forEach(function(op){
    const k=seqOk?(nb.get(op)||0):1;
    if(!k)return; // jamais usinée (hors séquence)
    const sf=faoOpCutting(op,job); // avance + rapide de CETTE opération
    const mv=faoMovesStat(op,job); // lecture d'abord : une stats ne recalcule rien
    if(!mv){ if(faoMovesPending())wait=true; else missing++; return; }
    const e=faoEstimate(mv,sf.f,sf.rapid,faoAccel(job));
    cut+=e.cut*k; rap+=e.rap*k; tm+=e.tmin*k; n++; nc+=k;
  });
  if(wait)return {n:0, copies:0, cut:0, rap:0, groups:0, tchg:0, tmin:0, pending:true};
  const groups=faoStatsGroups(job);
  const tchg=Math.max(0,groups-1)*(faoToolChg(job)/60);
  return {n:n, copies:nc, cut:cut, rap:rap, groups:groups, tchg:tchg, tmin:tm+tchg, missing:missing};
}
function faoStatsText(){
  try{
    const s=faoStats(faoDoc());
    if(s.pending)return 'Estimation : chargement du parcours…';
    const base=s.n+' op'+(s.copies>s.n?' ('+s.copies+' avec les répétitions)':'')+' · coupe '+(s.cut/1000).toFixed(1)+' m · rapides '
      +(s.rap/1000).toFixed(1)+' m · ≈'+s.tmin.toFixed(1)+' min';
    if(s.missing){
      let why='';
      try{
        const job=faoDoc();
        const ops=faoActiveOps(job).filter(function(o){ return !o||!o.hidden; });
        for(let i=0;i<ops.length;i++){
          const ck=faoOpMovesKey(ops[i],job), ch=faoOpMovesHit(ops[i]);
          if(ck!==null&&!(ch&&ch.key===ck)){ why=faoMovesWhyShort(job,ops[i]); if(why)break; }
        }
      }catch(e){}
      return 'Estimation partielle : '+base+' — '+s.missing
        +' opération(s) sans parcours en mémoire'+(why?' ('+why+')':'')
        +', « Tout régénérer » pour les produire.';
    }
    return base;
  }catch(e){ return ''; }
}
function faoExport(){
  try{
    if(faoPrevStale){
      try{ faceEl.textContent='FAO : export bloqu\u00e9 — aper\u00e7u p\u00e9rim\u00e9, cliquez \u00ab Tout r\u00e9g\u00e9rer \u00bb d\u2019abord.'; }catch(e){}
      try{ if(typeof console!=='undefined'&&console&&console.warn)console.warn('FAO : export bloqu\u00e9 — aper\u00e7u p\u00e9rim\u00e9.'); }catch(e){}
      faoStaleUI();
      return;
    }
    // V0.95.3 : TOUS les posages non gelés qui ont au moins une opération active
    // (un fichier par posage) ; le menu du posage exporte le sien seul (88-fao-82).
    const list=faoRoot().setups.filter(function(s){ return faoSetupActiveOps(s).length>0; });
    if(!list.length){ try{ faceEl.textContent='FAO : aucune opération active à exporter (posages gelés ou opérations désactivées).'; }catch(e){} return; }
    faoExportSetups(list);
  }catch(e){}
}
