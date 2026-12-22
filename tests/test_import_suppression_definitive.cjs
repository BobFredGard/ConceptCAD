// V1.8.10 (Fred, 15/12 : « supprimer définitivement » les sous-ensembles d'un STEP importé) — 90-34.
// Avec le VRAI noyau, sur Exemples/MERLIN-37-000.step :
//  1) chaque occurrence a sa place dans le fichier (clés NAUO), toutes différentes ;
//  2) un sous-ensemble retiré : nouveau fichier plus petit, relu par le noyau, ses pièces absentes,
//     toutes les autres présentes, à la même place (boîtes à 0,01 mm) ;
//  3) couleurs, pièces masquées, transparences et suppressions encore temporaires suivent leur pièce ;
//  4) une seule pièce retirée au fond d'un sous-ensemble : le reste du sous-ensemble reste ;
//  4b) chaque sous-ensemble retiré tour à tour ;
//  5) Ctrl+Z : la fonction qui a retrouvé son ancienne source fait relire l'import (importSrcCoherent).
const vm=require('vm'),fs=require('fs'),path=require('path');
const {loadApp}=require('./appvm.cjs');
let ko=0;const ok=(c,m)=>{if(!c)ko++;console.log((c?'ok   ':'ÉCHEC ')+m);};
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;
  sandbox.__b=new Uint8Array(fs.readFileSync(process.env.STEP_FICHIER||path.join(__dirname,'fixtures','MERLIN-37-000.step'))); // STEP_FICHIER : essai sur un autre STEP
  if(sandbox.__b.length<2000){console.log('MERLIN-37-000.step absent (pointeur LFS : git lfs checkout)');process.exit(1);}
  vm.runInContext('occt=__realOcct;occtReady=true;var __al=[];window.alert=alert=function(m){__al.push(String(m));};window.confirm=confirm=function(){return true;};asmDraw=asmFit=function(){};',ctx);
  // maillages réels (le harnais n'a qu'un THREE de façade) : la voie sans relecture filtre les triangles
  vm.runInContext(`
    THREE.BufferAttribute=function(a,n){this.array=a;this.itemSize=n;this.count=a.length/n;this.clone=()=>new THREE.BufferAttribute(a.slice(),n);};
    THREE.Float32BufferAttribute=function(a,n){return new THREE.BufferAttribute(Float32Array.from(a),n);};
    THREE.BufferGeometry=function(){this.attributes={};this.userData={};
      this.setAttribute=(k,v)=>{this.attributes[k]=v;return this;};this.getAttribute=k=>this.attributes[k];
      this.clone=()=>{const g=new THREE.BufferGeometry();for(const k in this.attributes)g.attributes[k]=this.attributes[k].clone();g.userData=Object.assign({},this.userData);return g;};
      this.dispose=()=>{};this.computeBoundingBox=()=>{};this.computeBoundingSphere=()=>{};};
    THREE.Mesh=function(g,m){this.geometry=g;this.material=m;this.isMesh=true;this.userData={};};`,ctx);
  const r=JSON.parse(await vm.runInContext(`(async()=>{
    const o={},u8=new Uint8Array(__b),E=occt.TopAbs_ShapeEnum;
    // boîte de chaque occurrence (faces dans l'ordre de importStepOcc.faceOcc)
    const boites=(sh,O)=>{const B=[];const ex=new occt.TopExp_Explorer_2(sh,E.TopAbs_FACE,E.TopAbs_SHAPE);let k=0;
      for(;ex.More();ex.Next(),k++){const i=O.faceOcc[k];const b=new occt.Bnd_Box_1();occt.BRepBndLib.Add(ex.Current(),b,false);
        const a=b.CornerMin(),c=b.CornerMax();const v=[a.X(),a.Y(),a.Z(),c.X(),c.Y(),c.Z()];b.delete();
        if(!B[i])B[i]=v;else for(let j=0;j<3;j++){B[i][j]=Math.min(B[i][j],v[j]);B[i][j+3]=Math.max(B[i][j+3],v[j+3]);}}
      ex.delete();return B.map(v=>v.map(x=>x.toFixed(2)).join(','));};
    const e=importStepBuild(u8),O=importStepOcc(e.brep),T=importStepTree(u8,O.oc,O.nOcc);
    const cles=importDefCles(u8,e.brep);
    o.n=O.nOcc;o.cles=!!cles&&cles.length===O.nOcc&&new Set(cles).size===O.nOcc;
    const B0=boites(e.brep,O);
    // 2) le plus gros sous-ensemble qui n'est pas tout
    const ens=[];const voir=n=>n.k.forEach(c=>{if(c.k.length&&c.o.length<O.nOcc)ens.push(c);voir(c);});voir(T);
    ens.sort((a,b)=>b.o.length-a.o.length);
    const S=ens[0];o.ens=S?S.n+' ('+S.o.length+')':null;
    const P=new Set(S.o);
    const F=await importDefFichier(u8,cles,P);
    o.plusPetit=F.u8.length<u8.length;o.taille=[u8.length,F.u8.length];
    const e2=importStepBuild(F.u8),O2=importStepOcc(e2.brep),cles2=importDefCles(F.u8,e2.brep);
    o.n2=O2?O2.nOcc:0;o.relu=!!cles2;
    const C=importDefCorresp(cles,cles2,P);
    o.perdues=C.perdues.length;o.retirees=[...P].every(i=>C.nouv[i]<0);o.compte=o.n2===o.n-P.size;
    const B2=boites(e2.brep,O2);
    o.places=cles.every((k,i)=>P.has(i)||B0[i]===B2[C.nouv[i]]);
    // 3) champs renumérotés
    const garde=[...Array(o.n).keys()].filter(i=>!P.has(i));
    const g1=garde[0],g2=garde[garde.length-1],x=[...P][0];
    const f={delOcc:[x,g2],hidOcc:[g1,x],occCol:{[g1]:0xff0000,[x]:0x00ff00},occGl:{[g2]:0.5},stepCol:cles.map((k,i)=>'c'+i)};
    importDefRenum(f,C,P);
    o.renum=JSON.stringify(f.delOcc)===JSON.stringify([C.nouv[g2]])&&JSON.stringify(f.hidOcc)===JSON.stringify([C.nouv[g1]])
      &&f.occCol[C.nouv[g1]]===0xff0000&&Object.keys(f.occCol).length===1&&f.occGl[C.nouv[g2]]===0.5
      &&f.stepCol.length===o.n2&&f.stepCol.every((c,j)=>c==='c'+C.anc[j]);
    // 4) une seule pièce au fond d'un sous-ensemble
    const p1=S.o[0];
    const F1=await importDefFichier(u8,cles,new Set([p1]));
    const e3=importStepBuild(F1.u8),O3=importStepOcc(e3.brep),cles3=importDefCles(F1.u8,e3.brep);
    const C3=importDefCorresp(cles,cles3,new Set([p1]));
    // la pièce peut être réutilisée ailleurs en entier : alors elle reste (suppression temporaire)
    o.une={n3:O3.nOcc,perdues:C3.perdues.length,retiree:C3.nouv[p1]<0};
    const B3=boites(e3.brep,O3);o.une.places=cles.every((k,i)=>i===p1||C3.nouv[i]<0||B0[i]===B3[C3.nouv[i]]);
    // 4b) chaque sous-ensemble retiré tour à tour : rien d'autre ne bouge ni ne disparaît
    o.tous=[];void e.edges; // arêtes classées : la voie rapide les filtre
    // V1.8.15 : arête → places des pièces de ses faces voisines (fs), clé = milieu
    const aretesPieces=(E,O,K)=>{const m=new Map();(E||[]).forEach(a=>{if(!a||!a.mid||!Array.isArray(a.fs))return;
      m.set(a.mid.map(v=>v.toFixed(4)).join(','),[...new Set(a.fs.map(i=>K[O.faceOcc[i]]))].sort().join('|'));});return m;};
    for(const X of ens){const Px=new Set(X.o),Fx=await importDefFichier(u8,cles,Px),ex=importStepBuild(Fx.u8),Ox=importStepOcc(ex.brep),cx=importDefCles(Fx.u8,ex.brep);
      const Cx=importDefCorresp(cles,cx,Px),Bx=boites(ex.brep,Ox);
      // formes portées par un ensemble lui-même (« /p ») : parties avec lui ; s’il reste, elles restent (suppression temporaire)
      const propre=i=>cles[i].split("/").some(x=>/^p[0-9]+$/.test(x));
      const okx=Cx.perdues.length===0&&cles.every((k,i)=>Px.has(i)?(Cx.nouv[i]<0||(propre(i)&&B0[i]===Bx[Cx.nouv[i]])):B0[i]===Bx[Cx.nouv[i]]);o.tous.push(okx);
      // V1.8.11 : sans relecture — mêmes places, mêmes boîtes, mêmes triangles FAO que le fichier relu
      const Rx=importDefEntree(e,Px,cles,Fx.u8);
      const nt=g=>g&&g.attributes&&g.attributes.position?g.attributes.position.array.length:-1;
      let okr=!!Rx&&JSON.stringify(Rx.cles2)===JSON.stringify(cx);
      if(okr){const Or=importStepOcc(Rx.entry.brep),Br=boites(Rx.entry.brep,Or);const Mr=aretesPieces(Rx.entry.edges,Or,Rx.cles2),Mx=aretesPieces(ex.edges,Ox,cx);let nA=0,dA=0;Mr.forEach((v,k)=>{if(Mx.has(k)){nA++;if(Mx.get(k)!==v)dA++;}});
        if(!o.ar)o.ar=[];o.ar.push(nA+'/'+dA);
        okr=nA>0&&dA===0&&JSON.stringify(Br)===JSON.stringify(Bx)&&nt(Rx.entry.faoGeo)===nt(ex.faoGeo)&&Rx.entry.mesh.geometry.userData.impOcc.nOcc===Ox.nOcc;}
      o.rapide=(o.rapide||"")+(okr?"✓":"✗");if(!okr&&!o.dr){o.dr={R:!!Rx,why:importDefRaison,c:Rx&&[Rx.cles2.length,cx.length,Rx.cles2.slice(0,4),cx.slice(0,4)],fao:Rx&&[nt(Rx.entry.faoGeo),nt(ex.faoGeo)]};}if(Rx)try{Rx.entry.brep.delete();}catch(err){}
      if(!okx)(o.detail=o.detail||[]).push({n:X.n,cles:X.o.map(i=>cles[i]),perdues:Cx.perdues.map(i=>cles[i]),restent:[...Px].filter(i=>Cx.nouv[i]>=0).map(i=>cles[i]),bouge:cles.map((k,i)=>!Px.has(i)&&Cx.nouv[i]>=0&&B0[i]!==Bx[Cx.nouv[i]]?[k,B0[i],Bx[Cx.nouv[i]]]:null).filter(Boolean)});try{ex.brep.delete();}catch(err){}}
    // 4c) V1.35.1 (revue : « sur la voie rapide, le STEP réécrit n'est jamais relu par le noyau ») — ce qui est AFFICHÉ
    //     sans relecture contre le fichier relu, FACE PAR FACE : même nombre de pièces et de faces, chaque face dans la
    //     même pièce (rang), à la même place (boîte du maillage à 0,02 mm). Les deux côtés d'un partage en sous-composant
    //     (un ensemble / tout sauf lui, une pièce / tout sauf elle) et un sous-ensemble vidé de ses enfants qui garde ses
    //     solides propres (ses repères de pose deviennent orphelins : 90-31).
    {const parFace=g=>{const U=g.userData||{},p=U.impPos0||g.attributes.position.array,R=[];
        (U.occGroups||[]).forEach(r=>{const b=R[r.f]||(R[r.f]=[1e9,1e9,1e9,-1e9,-1e9,-1e9]);
          for(let k=r.start*9,z=(r.start+r.count)*9;k<z;k++){const j=k%3;if(p[k]<b[j])b[j]=p[k];if(p[k]>b[3+j])b[3+j]=p[k];}});return R;};
      const tout=[...Array(o.n).keys()],sauf=A=>new Set(tout.filter(i=>!A.has(i)));
      const L=[['tout sauf le plus gros sous-ensemble',sauf(P)],['une pièce',new Set([p1])],['tout sauf une pièce',sauf(new Set([p1]))]];
      {const pref=new Set();cles.forEach(k=>{const q=k.split('/');for(let j=2;j<q.length;j++)pref.add(q.slice(0,j).join('/'));});
        pref.forEach(Q=>{const pr=tout.filter(i=>cles[i].startsWith(Q+'/p')),en=tout.filter(i=>cles[i].startsWith(Q+'/#'));
          if(pr.length&&en.length)L.push(['enfants de '+Q+' retirés, solides propres gardés',new Set(en)]);});}
      o.aff=[];
      for(const [nom,Px] of L){
        const Fx=await importDefFichier(u8,cles,Px),Rx=Fx?importDefEntree(e,Px,cles,Fx.u8):null,ex=Fx?importStepBuild(Fx.u8):null;
        const c={nom,rapide:!!Rx};o.aff.push(c);
        if(Rx&&ex){const a=parFace(Rx.entry.mesh.geometry),z=parFace(ex.mesh.geometry),Oa=importDefOcc(Rx.entry),Oz=importDefOcc(ex);let ec=0;
          c.faces=[a.length,z.length];c.pieces=[Oa?Oa.nOcc:1,Oz?Oz.nOcc:1];
          c.rang=!!Oa===!!Oz&&(!Oa||(Oa.faceOcc.length===Oz.faceOcc.length&&Array.from(Oa.faceOcc).every((v,k)=>v===Oz.faceOcc[k])));
          if(a.length===z.length)a.forEach((v,k)=>{for(let q=0;q<6;q++)ec=Math.max(ec,Math.abs(v[q]-z[k][q]));});else ec=-1;
          c.ecart=+ec.toFixed(4);}
        if(Rx)try{Rx.entry.brep.delete();}catch(err){}
        if(ex)try{ex.brep.delete();}catch(err){}}}
    // 5) cohérence après Ctrl+Z
    const fid='imTest';importGeom.set(fid,{srcKey:'impsrc:nouveau',brep:null});
    const fx={id:fid,type:'import',src:{fmt:'step',key:'impsrc:ancien'},_mesh:{}};doc.features.push(fx);
    const irp0=importRestorePending;
    let relu=0;importRestorePending=()=>{relu++;return Promise.resolve(0);};
    o.coh=importSrcCoherent()===1&&!importGeom.has(fid)&&fx._mesh===null;
    importGeom.set(fid,{srcKey:'impsrc:ancien',brep:null});o.coh2=importSrcCoherent()===0;
    await new Promise(r=>setTimeout(r,5));o.relu2=relu===1;
    // 6) V1.35.1 : mémoire rendue — la commande entière, puis Ctrl+Z / Ctrl+Y, puis une entrée devenue inatteignable,
    //    puis le document remplacé. Le poste (IndexedDB) est remplacé par une table : la copie rangée y reste.
    importGeom.delete(fid);importRestorePending=irp0;
    const mem=new Map(),gI=idbGet,sI=idbSet;idbGet=async k=>mem.get(k);idbSet=async(k,v)=>{mem.set(k,v);};
    const vide=()=>{docResetEmpty();docUndoStack.length=0;docRedoStack.length=0;markDirty();rebuild();importHydrate();};
    const neuf=async()=>{vide();__al.length=0;const x=importStepBuild(u8);importAttach('Ensemble','step',u8,x,'Ensemble.step');
      await new Promise(r=>setTimeout(r,5));return doc.features[0];}; // 5 ms : la copie du poste est écrite
    const nPile=()=>{let n=0;importDefPile.forEach(m=>{n+=m.size;});return n;};
    const mort=x=>{try{return !!x.brep.isDeleted();}catch(err){return 'err';}};
    try{
      let f6=await neuf();const id6=f6.id,k0=f6.src.key;
      const okd=await importSupprimerDefinitif(id6,S.o);
      const k1=doc.features[0].src.key,M6=importDefPile.get(id6),eA=M6&&M6.get(k0),eB=M6&&M6.get(k1);
      o.m1={ok:okd===true,al:[...__al],cles:k1!==k0,pile:nPile(),src:importSrc.has(k0)&&importSrc.has(k1),table:importGeom.get(id6)===eB};
      // Ctrl+Z / Ctrl+Y : servis par les tables gardées, sans relecture
      let rel6=0;importRestorePending=function(){rel6++;return irp0.apply(this,arguments);};
      docUndo();importHydrate();const z1=doc.features[0].src.key===k0&&importGeom.get(id6)===eA&&!mort(eA)&&!mort(eB);
      docRedo();importHydrate();const y1=doc.features[0].src.key===k1&&importGeom.get(id6)===eB&&!mort(eA)&&!mort(eB);
      await new Promise(r=>setTimeout(r,5));
      o.m2={z:z1,y:y1,relu:rel6,pile:nPile(),src:importSrc.has(k0)&&importSrc.has(k1)};
      // entrée que ni Annuler ni Rétablir n'atteint plus : Ctrl+Z, puis une autre modification (« rétablir » est vidé)
      docUndo();docPushUndo('autre');doc.features[0].name='Ensemble bis';markDirty();rebuild();importHydrate();
      o.m3={pile:nPile(),garde:!!importDefPile.get(id6)&&importDefPile.get(id6).has(k0),A:mort(eA),B:mort(eB),k0:importSrc.has(k0),k1:importSrc.has(k1),table:importGeom.get(id6)===eA};
      // le même fichier rouvert sans avoir enregistré une 2e suppression : même identifiant de fonction, source d'avant —
      // la table en place est d'abord remplacée (importSrcCoherent), puis libérée ; elle ne reste nulle part
      {const avant=docSnap(),ok2=await importSupprimerDefinitif(id6,S.o),k2=doc.features[0].src.key,eC=importGeom.get(id6);
        docResetEmpty();const d=JSON.parse(avant);Object.keys(d).forEach(k=>{doc[k]=d[k];});docUndoStack.length=0;docRedoStack.length=0;
        markDirty();importHydrate();rebuild();importHydrate();
        o.m3b={ok:ok2===true&&k2!==k0&&eC!==eA,table:importGeom.get(id6)===eA,A:mort(eA),C:mort(eC),pile:nPile(),k2:importSrc.has(k2),cle:doc.features[0].src.key===k0};}
      // document remplacé (ouverture d'un autre fichier : espace vidé, piles d'annulation vidées)
      vide();
      o.m4={pile:importDefPile.size,A:mort(eA),k0:importSrc.has(k0),k1:importSrc.has(k1),table:importGeom.size};
      // la copie du poste reste : la source se relit encore
      const rl=await importSrcGet(k0);o.m5=!!rl&&rl.length===u8.length;
      // garde-fous : une source posée mais pas encore citée par un document (ouverture en cours) n'est pas retirée…
      vide();await importSrcPut('impsrc:attente_3',new Uint8Array(3));importHydrate();rebuild();importHydrate();
      o.m6=importSrc.has('impsrc:attente_3');importSrc.delete('impsrc:attente_3');
      // … ni une source sans copie sûre sur le poste (écriture refusée : la mémoire est alors la seule copie)
      idbSet=async()=>{throw new Error('plein');};mem.clear();
      f6=await neuf();const k7=f6.src.key;vide();
      o.m7=importSrc.has(k7);importSrc.delete(k7);
      // 7) V1.35.1 : le document change PENDANT la réécriture (le même fichier est rouvert avant la fin : même
      //    identifiant de fonction, autre document) → rien n'est posé, ni dans l'ancien ni dans le nouveau
      idbGet=async k=>mem.get(k);idbSet=async(k,v)=>{mem.set(k,v);};
      f6=await neuf();const id8=f6.id,k8=f6.src.key,prep=importDefPreparer;let autre=null;
      importDefPreparer=async function(){const N=await prep.apply(this,arguments);
        const g=JSON.parse(JSON.stringify(f6,(k,v)=>k&&k[0]==='_'?undefined:v)),e8=importStepBuild(u8);e8.srcKey=k8;
        docResetEmpty();docUndoStack.length=0;docRedoStack.length=0;doc.features.push(g);importGeom.set(g.id,e8);g._mesh=e8.mesh;autre={g,e8,N};
        return N;};
      __al.length=0;let z8=null;
      try{z8=await importSupprimerDefinitif(id8,S.o);}finally{importDefPreparer=prep;}
      o.g={z:z8,posee:!!autre&&doc.features[0]===autre.g&&autre.g.src.key===k8&&!autre.g.srcV&&!autre.g.delOcc&&importGeom.get(id8)===autre.e8,
        al:[...__al],pile:nPile(),annul:docUndoStack.length,libre:!!autre&&!!autre.N&&mort(autre.N.e)};
      vide();
    }catch(err){o.m6e=String((err&&err.stack)||err).slice(0,600);}
    finally{idbGet=gI;idbSet=sI;importRestorePending=irp0;}
    return JSON.stringify(o);})()`,ctx));
  console.log('     '+JSON.stringify(r));
  ok(r.cles,'chaque occurrence a sa place dans le fichier ('+r.n+')');
  ok(!!r.ens&&r.plusPetit&&r.relu,'sous-ensemble « '+r.ens+' » retiré : fichier '+r.taille.join(' → ')+' octets, relu par le noyau');
  ok(r.retirees&&r.perdues===0&&r.compte,'ses pièces absentes, toutes les autres présentes ('+r.n+' → '+r.n2+')');
  ok(r.places,'pièces gardées à la même place (boîtes à 0,01 mm)');
  ok(r.renum,'couleurs, masquées, transparences, suppressions temporaires : suivent leur pièce');
  ok(r.une.perdues===0&&r.une.places&&(r.une.retiree?r.une.n3===r.n-1:r.une.n3===r.n),'une seule pièce au fond d’un sous-ensemble : le reste reste ('+JSON.stringify(r.une)+')');
  ok(r.tous.length>=2&&r.tous.every(Boolean),'chaque sous-ensemble retiré tour à tour : le reste en place, formes propres d’un ensemble laissées ('+r.tous.map(x=>x?'✓':'✗').join('')+')');
  ok(/^✓+$/.test(r.rapide||''),'sans relecture : même résultat que le fichier relu (places, boîtes, triangles, arêtes et leurs pièces), pour chaque sous-ensemble ('+r.rapide+' ; arêtes comparées/écarts '+(r.ar||[]).join(' ')+')');
  ok(r.coh&&r.coh2&&r.relu2,'Ctrl+Z : l’import revenu à son ancienne source est relu');
  // V1.35.1 : mémoire rendue
  const m1=r.m1||{},m2=r.m2||{},m3=r.m3||{},m4=r.m4||{};
  if(r.m6e)console.log('     ERREUR partie 6 : '+r.m6e);
  ok(m1.ok&&m1.cles&&m1.pile===2&&m1.src&&m1.table,'commande entière : STEP réécrit, deux tables gardées pour Ctrl+Z / Ctrl+Y '+JSON.stringify(m1));
  ok(m2.z&&m2.y&&m2.relu===0&&m2.pile===2&&m2.src,'Ctrl+Z puis Ctrl+Y : tables reprises sans relecture, rien de libéré '+JSON.stringify(m2));
  ok(m3.pile===1&&m3.garde&&m3.A===false&&m3.B===true&&m3.k0&&!m3.k1&&m3.table,'entrée que ni Annuler ni Rétablir n’atteint plus : sa forme du noyau libérée, ses octets rendus, l’autre intacte '+JSON.stringify(m3));
  {const b=r.m3b||{};ok(b.ok&&b.cle&&b.table&&b.A===false&&b.C===true&&b.pile===1&&!b.k2,'même fichier rouvert sans enregistrer la suppression : la table d’avant reprise, celle de la suppression libérée '+JSON.stringify(b));}
  ok(m4.pile===0&&m4.A===true&&!m4.k0&&!m4.k1&&m4.table===0,'document remplacé : plus aucune table gardée, formes du noyau libérées, octets des sources rendus '+JSON.stringify(m4));
  ok(r.m5===true,'la copie rangée sur le poste reste : la source se relit encore');
  {const A=r.aff||[],R=A.filter(c=>c.rapide);
    ok(A.length>=3&&R.length>=3&&R.every(c=>c.faces[0]===c.faces[1]&&c.pieces[0]===c.pieces[1]&&c.rang&&c.ecart>=0&&c.ecart<0.02),
      'V1.35.1 — affiché sans relecture = fichier réécrit relu par le noyau, face par face ('+A.map(c=>c.nom+' : '+(c.rapide?c.pieces[0]+' pièce(s), '+c.faces[0]+' faces, écart '+c.ecart+' mm'+(c.rang?'':', RANGS DIFFÉRENTS'):'relu de toute façon')).join(' ; ')+')');}
  {const g=r.g||{};ok(g.z===false&&g.posee&&g.pile===0&&g.annul===0&&g.libre===true&&(g.al||[]).some(m=>/changé pendant/.test(m)),'document changé pendant la réécriture : rien n’est posé (ni fonction, ni table, ni étape d’annulation), l’utilisateur est prévenu '+JSON.stringify(g));}
  ok(r.m6===true&&r.m7===true,'garde-fous : source posée mais pas encore citée, ou sans copie sûre sur le poste : gardée en mémoire ('+r.m6+', '+r.m7+')');
  console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
