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
  sandbox.__b=new Uint8Array(fs.readFileSync(process.env.STEP_FICHIER||path.join(__dirname,'..','Exemples','MERLIN-37-000.step'))); // STEP_FICHIER : essai sur un autre STEP
  if(sandbox.__b.length<2000){console.log('MERLIN-37-000.step absent (pointeur LFS : git lfs checkout)');process.exit(1);}
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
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
    // 5) cohérence après Ctrl+Z
    const fid='imTest';importGeom.set(fid,{srcKey:'impsrc:nouveau',brep:null});
    const fx={id:fid,type:'import',src:{fmt:'step',key:'impsrc:ancien'},_mesh:{}};doc.features.push(fx);
    let relu=0;importRestorePending=()=>{relu++;return Promise.resolve(0);};
    o.coh=importSrcCoherent()===1&&!importGeom.has(fid)&&fx._mesh===null;
    importGeom.set(fid,{srcKey:'impsrc:ancien',brep:null});o.coh2=importSrcCoherent()===0;
    await new Promise(r=>setTimeout(r,5));o.relu2=relu===1;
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
  console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
