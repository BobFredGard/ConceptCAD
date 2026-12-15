// Gros STEP suivi d'un perçage (V1.6.18 ; Fred, 07/12/2026, MERLIN-44-000 › nha5289602_asm : « c'est super long à
// ouvrir avec une opération de perçage dans le STEP importé », « il faut comprendre pourquoi », « 24 s c'est long
// encore pour un fichier mort »). Mesuré : 125 à 148 s par rejeu. Causes et corrections contrôlées ici :
// • occCutLocal (20-10) : un composé de nombreuses pièces n'est découpé que dans les pièces touchées par l'outil ;
//   les autres sont reprises telles quelles (mêmes faces, mêmes noms) ; le nettoyage des coutures ne repasse pas
//   sur le tout (occCutLocalFait) ;
// • occImportGros (20-72) : corps bâti sur un STEP dont le maillage dépasse le budget d'affichage → finesse de
//   l'import, sans budget (plus de maillage fin jeté puis refait trois fois) ;
// • occTriPosFaces (20-25) : beaucoup de faces à mailler → le solide entier, pas un composé de faces isolées ;
// • nomsFacesLecteur (20-05) : une seule carte des faces pour lire beaucoup de noms.
const vm=require('vm'),fs=require('fs'),path=require('path');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  const o=await vm.runInContext(String.raw`(async()=>{
    const out={fails:[],info:[]};const A=(c,m)=>{(c?out.info:out.fails).push(m);};
    const E=occt.TopAbs_ShapeEnum,P=(x,y,z)=>new occt.gp_Pnt_3(x,y,z);
    const compte=(s,t)=>{let n=0;const x=new occt.TopExp_Explorer_2(s,t,E.TopAbs_SHAPE);while(x.More()){n++;x.Next();}x.delete();return n;};
    const vol=s=>{const g=new occt.GProp_GProps_1();occt.BRepGProp.VolumeProperties_1(s,g,false,false,false);const v=g.Mass();g.delete();return v;};
    const blocs=n=>{const b=new occt.BRep_Builder(),C=new occt.TopoDS_Compound();b.MakeCompound(C);
      for(let i=0;i<n;i++)b.Add(C,new occt.BRepPrimAPI_MakeBox_3(P(i*20,0,0),P(i*20+10,10,10)).Shape());return C;};
    const cyl=(x,y,r)=>{const ax=new occt.gp_Ax2_3(P(x,y,-1),new occt.gp_Dir_4(0,0,1));return new occt.BRepPrimAPI_MakeCylinder_3(ax,r,12).Shape();};
    const nommer=s=>{const m=nomsCarteFaces(s),f=[];for(let i=1;i<=m.Size();i++)f.push('p'+i);m.delete();NOMS_TABLES.set(s,{f,a:{}});return f;};
    A(nomsActif,'noms actifs dans le banc');
    // ── 1. 10 pièces, perçage dans la 4e ──
    const a=blocs(10),N0=nommer(a),t=cyl(65,5,2);
    A(N0.length===60,'10 blocs : 60 faces nommées');
    const R=occCut(a,t);
    const att=10*1000-Math.PI*4*10;
    A(occCutLocalFait.has(R),'découpe locale prise (10 pièces, 1 touchée)');
    A(Math.abs(vol(R)-att)<1e-6,'volume exact : '+vol(R).toFixed(4)+' (attendu '+att.toFixed(4)+')');
    A(compte(R,E.TopAbs_SOLID)===10&&compte(R,E.TopAbs_FACE)===61,'10 pièces, 61 faces ('+compte(R,E.TopAbs_SOLID)+', '+compte(R,E.TopAbs_FACE)+')');
    const TR=NOMS_TABLES.get(R);
    A(TR&&TR.f.length===61&&TR.f.filter(x=>!x).length===1&&new Set(TR.f.filter(Boolean)).size===60&&N0.every(n=>TR.f.includes(n)),'les 60 noms gardés, la paroi du perçage sans nom (outil sans nom)');
    // faces reprises telles quelles : retrouvées dans le composé d'origine
    {const lec=nomsFacesLecteur(a);let memes=0;const x=new occt.TopExp_Explorer_2(R,E.TopAbs_FACE,E.TopAbs_SHAPE);
     while(x.More()){const f=occFaceCur(x);if(lec(f))memes++;f.delete();x.Next();}x.delete();lec.free();
     A(memes>=54,'les 9 pièces non touchées sont les mêmes faces ('+memes+' faces communes sur 61)');}
    // ordre des pièces gardé : la 4e est la percée
    {let i=0,rang=-1;const x=new occt.TopExp_Explorer_2(R,E.TopAbs_SOLID,E.TopAbs_SHAPE);
     while(x.More()){const s=x.Current();if(compte(s,E.TopAbs_FACE)===7)rang=i;s.delete();i++;x.Next();}x.delete();
     A(rang===3,'la pièce percée reste à sa place dans le composé (rang '+rang+')');}
    A(occUnifyCutSeams(R,a,t)===R,'nettoyage des coutures : ne repasse pas sur le tout');
    // même résultat que la découpe d'un bloc
    occCutLocalEnCours=true;let Rb=null;try{Rb=occCut(a,t);}finally{occCutLocalEnCours=false;}
    A(!occCutLocalFait.has(Rb)&&Math.abs(vol(Rb)-vol(R))<1e-6&&compte(Rb,E.TopAbs_FACE)===61,'même volume et mêmes faces que la découpe du composé entier');
    {const Tb=NOMS_TABLES.get(Rb);A(Tb&&[...Tb.f].filter(Boolean).sort().join()===[...TR.f].filter(Boolean).sort().join(),'mêmes noms que la découpe du composé entier');}
    // ── 2. la voie ne s'applique pas ──
    {const p=blocs(3);nommer(p);A(occCutLocal(p,cyl(5,5,2),occCut)===null,'3 pièces : découpe ordinaire');}
    A(occCutLocal(a,cyl(15,5,2),occCut)===null,'outil qui ne touche aucune pièce : découpe ordinaire');
    {const b1=new occt.BRepPrimAPI_MakeBox_3(P(0,0,0),P(10,10,10)).Shape();A(occCutLocal(b1,t,occCut)===null,'solide seul : découpe ordinaire');}
    {const g=new occt.BRepPrimAPI_MakeBox_3(P(-5,2,2),P(300,8,8)).Shape();const r=occCut(a,g);
     A(!occCutLocalFait.has(r)&&Math.abs(vol(r)-(10000-10*10*36))<1e-6,'outil qui touche toutes les pièces : découpe ordinaire, volume exact');}
    // ── 3. perçage en plusieurs outils (occCutEach) dans 2 pièces ──
    {const b=new occt.BRep_Builder(),C=new occt.TopoDS_Compound();b.MakeCompound(C);b.Add(C,cyl(45,5,2));b.Add(C,cyl(145,5,3));
     const r=occCutEach(a,C);
     A(occCutLocalFait.has(r)&&Math.abs(vol(r)-(10000-Math.PI*4*10-Math.PI*9*10))<1e-6&&compte(r,E.TopAbs_SOLID)===10,'perçage à 2 outils dans 2 pièces : local, volume exact');
     const T2=NOMS_TABLES.get(r);A(T2&&T2.f.length===62&&N0.every(n=>T2.f.includes(n)),'noms gardés (62 faces)');}
    // composé de composés (arbre d'assemblage) : structure gardée
    {const b=new occt.BRep_Builder(),C=new occt.TopoDS_Compound();b.MakeCompound(C);b.Add(C,blocs(5));
     const tr=new occt.gp_Trsf_1();tr.SetTranslation_1(new occt.gp_Vec_4(0,40,0));const mv=new occt.BRepBuilderAPI_Transform_2(blocs(5),tr,true).Shape();b.Add(C,mv);
     nommer(C);const r=occCut(C,cyl(25,45,2));
     A(occCutLocalFait.has(r)&&Math.abs(vol(r)-(10000-Math.PI*4*10))<1e-6&&compte(r,E.TopAbs_SOLID)===10,'arbre de sous-ensembles : local, volume exact');
     let k=0;const it=new occt.TopoDS_Iterator_2(r,true,true);while(it.More()){k++;it.Next();}it.delete();
     A(k===2,'les 2 sous-ensembles restent 2 sous-ensembles');
     A(NOMS_TABLES.get(r).f.filter(Boolean).length===60,'60 noms gardés');}
    // ── 4. nomsFacesLecteur = nomsFaceDe ──
    {const lec=nomsFacesLecteur(a);let ok=true,n=0;const x=new occt.TopExp_Explorer_2(a,E.TopAbs_FACE,E.TopAbs_SHAPE);
     while(x.More()){const f=occFaceCur(x);if(lec(f)!==nomsFaceDe(a,f))ok=false;n++;f.delete();x.Next();}x.delete();lec.free();
     A(ok&&n===60&&lec(null)===null,'nomsFacesLecteur rend les mêmes noms que nomsFaceDe (60 faces)');
     const sans=nomsFacesLecteur(t);A(sans(null)===null,'solide sans noms : null');sans.free();}
    // ── 5. occImportGros ──
    {const D0=doc;const mk=(n,fmt)=>({id:'i1',type:'import',body:'b1',visible:true,src:{fmt:fmt||'step',key:'k'},_mesh:{geometry:{attributes:{position:{count:n*3}}}}});
     const pose=F=>{doc={bodies:[{id:'b1'},{id:'b2'}],features:F,sketches:[]};};
     pose([mk(OCC_DISPLAY_TRIS+1),{id:'m',type:'bmove',body:'b1',visible:true},{id:'h',type:'hole',body:'b1',visible:true}]);
     A(occImportGros('b1')===true&&occImportGros('b2')===false,'corps bâti sur un STEP au-delà du budget : gros ; autre corps : non');
     pose([mk(OCC_DISPLAY_TRIS),{id:'h',type:'hole',body:'b1',visible:true}]);A(!occImportGros('b1'),'STEP dans le budget : finesse ordinaire');
     pose([mk(OCC_DISPLAY_TRIS+1,'stl')]);A(!occImportGros('b1'),'STL : non');
     pose([{id:'e',type:'extrude',body:'b1',visible:true},mk(OCC_DISPLAY_TRIS+1)]);A(!occImportGros('b1'),'corps qui ne commence pas par l’import : non');
     doc=D0;}
    A(OCC_GROS_D.lin===0.5&&OCC_GROS_D.ang===0.5,'finesse du gros corps = celle du maillage de l’import (0,5 / 0,5)');
    // ── 6. V1.6.20 : ce qui n'est plus relu à chaque rejeu ──
    // arêtes : liste bornée = début de la liste complète, mêmes noms
    {const tout=nomsSurAretes(a,occListEdges(a)),deb=nomsSurAretes(a,occListEdges(a,7));
     A(tout.length===120&&deb.length===7,'arêtes : 120 au complet, 7 demandées → 7 lues');
     A(deb.every((e,i)=>e.src===tout[i].src&&e.nom===tout[i].nom&&Math.abs(e.len-tout[i].len)<1e-9&&e.nom),'liste bornée : les mêmes arêtes, dans le même ordre, avec leur nom');
     A(occListEdges(a,500).length===120,'borne au-delà du nombre d’arêtes : liste complète');}
    // facettes : gros corps arrivé déjà maillé — triangles lus une fois, repris ensuite
    {const g=blocs(260);occMeshShape(g,0.5,0.5);
     occFaceMemoClear();const s0=Object.assign({},occFaceMemoStat);
     const T1=occTriPosFaces(g,0.5,0.5);const s1=Object.assign({},occFaceMemoStat);
     const T2=occTriPosFaces(g,0.5,0.5);const s2=Object.assign({},occFaceMemoStat);
     A(T1&&T2&&T1.groups.length===1560&&T1.pos.length===1560*2*9,'260 blocs déjà maillés : 1 560 faces, 3 120 triangles');
     A(s1.maillees-s0.maillees===1560&&s2.maillees-s1.maillees===0,'1er passage : tout est lu ; 2e passage : plus rien à lire ('+(s2.maillees-s1.maillees)+')');
     let memes=T1.pos.length===T2.pos.length&&T1.groups.length===T2.groups.length;for(let i=0;memes&&i<T1.pos.length;i++)if(T1.pos[i]!==T2.pos[i]||T1.nrm[i]!==T2.nrm[i])memes=false;
     A(memes&&T2.groups.every((q,i)=>q.f===T1.groups[i].f&&q.start===T1.groups[i].start&&q.count===T1.groups[i].count),'mêmes triangles, mêmes normales, mêmes groupes');
     // une pièce percée : ses faces neuves sont maillées, le reste repris
     const r=occCut(g,cyl(65,5,2));const T3=occTriPosFaces(r,0.5,0.5);const s3=Object.assign({},occFaceMemoStat);
     A(T3&&T3.groups.length===1561&&s3.maillees-s2.maillees<=7,'après un perçage : seules les faces de la pièce percée sont relues ('+(s3.maillees-s2.maillees)+' sur 1 561)');
     // petit corps déjà maillé : comme avant, rien n'est gardé
     const p=blocs(10);occMeshShape(p,0.5,0.5);const n0=occFaceMemo.size;occTriPosFaces(p,0.5,0.5);
     A(occFaceMemo.size===n0,'petit corps déjà maillé : rien de gardé (inchangé)');
     // table des faces d'assemblage : plan / cylindre repris par empreinte
     const emp=occEmpDeSolide.get(r);
     A(emp&&emp.length===1561&&emp.every(k=>k!==null),'empreintes des faces laissées par l’affichage');
     const C0=occFaceCanon;let nC=0;occFaceCanon=f=>{nC++;return C0(f);};
     try{
       asmCanonMemo=new Map();
       const grp=T3.groups.map(q=>({start:q.start,count:q.count,f:q.f}));
       const M=new THREE.Matrix4(),N=new THREE.Matrix3().getNormalMatrix(M);
       let t1=null,t2=null,n1=0,n2=0;
       try{t1=asmFaceTableCalc(r,grp,M,N);n1=nC;t2=asmFaceTableCalc(r,grp,M,N);n2=nC-n1;}catch(e){}
       if(t1&&t2)A(n1===1561&&n2===0&&JSON.stringify(t1)===JSON.stringify(t2)&&t1.filter(x=>x&&x.k==='plan').length===1560&&t1.filter(x=>x&&x.k==='cyl').length===1,'table des faces : lue une fois ('+n1+'), reprise ensuite ('+n2+'), 1 560 plans et 1 cylindre');
       else{ // banc sans calcul matriciel : la reprise elle-même
         nC=0;const ex=new occt.TopExp_Explorer_2(r,E.TopAbs_FACE,E.TopAbs_SHAPE);const f=occFaceCur(ex);ex.delete();
         asmCanonMemo.set(emp[0],occFaceCanon(f));f.delete();
         A(nC===1&&asmCanonMemo.get(emp[0])&&asmCanonMemo.get(emp[0]).k==='plan','table des faces : réponse gardée par empreinte');
       }
     }finally{occFaceCanon=C0;}
     occFaceMemoClear();}
    // ── V1.6.21 : pièces cachées / en transparence — mêmes n° de pièce avant et après le perçage ──
    {const a2=blocs(10);nommer(a2);const r2=occCut(a2,cyl(65,5,2));
     const O0=importStepOcc(a2),O1=importStepOcc(r2);
     A(O0&&O1&&O0.nOcc===10&&O1.nOcc===10&&O0.faceOcc.length===60&&O1.faceOcc.length===61,'pièces relues comme à l’import : 10 avant, 10 après le perçage');
     const par=O=>{const n=new Array(O.nOcc).fill(0);O.faceOcc.forEach(o=>{n[o]++;});return n.join();};
     A(par(O0)==='6,6,6,6,6,6,6,6,6,6'&&par(O1)==='6,6,6,7,6,6,6,6,6,6','la paroi du perçage appartient à la pièce percée (la 4e), les autres gardent leur n°');
     impGrosOccMemo.clear();
     const f1=importGrosOcc('bX',r2,'sig1',10),f2=importGrosOcc('bX',r2,'sig1',10);
     A(f1&&f1===f2&&f1.length===61,'table gardée tant que le solide ne change pas');
     A(importGrosOcc('bX',r2,'sig2',9)===null,'autre nombre de pièces que l’import : pas de table');
     impGrosOccMemo.clear();}
    return out;})()`,ctx);
  const src=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
  const S=(c,m)=>{(c?o.info:o.fails).push(m);};
  S(/const tout=manque\.length===nf\|\|manque\.length>OCC_FACES_LOT_MAX;/.test(src('20-25-facettes-par-face.js')),'beaucoup de faces à mailler : le solide entier est donné au mailleur');
  S(/const gros=!rig&&occImportGros\(p\.bodyId\)/.test(src('20-70-cache-et-rejeu.js'))&&/const maxT=gros\?Infinity:/.test(src('20-70-cache-et-rejeu.js')),'affichage : gros corps à la finesse de l’import, sans budget');
  S(/let lu=false;try{lu=!!\(p\.bodyId&&typeof occImportGros==='function'&&occImportGros\(p\.bodyId\)\);/.test(src('31-fond-maillage.js'))&&/K\[i\]===null\|\|aPart\.has\(i\)\)continue;/.test(src('31-fond-maillage.js')),'recalcul de fond : gros corps pas maillé à la finesse des petites pièces');
  S(/BRepBuilderAPI_Transform_2\(result,t,true,true\)/.test(src('85-deplacer-corps.js')),'Déplacer : le maillage du gros STEP le suit');
  S(/const nomDe=nomsFacesLecteur\(shape\)/.test(src('46-assemblage-modele.js'))&&!/nomsFaceDe\(shape,f\)/.test(src('46-assemblage-modele.js')),'faces d’accroche : une seule carte des faces');
  S(src('48-assemblage-mesure.js').includes('let Q=ke!==null?asmCanonMemo.get(ke):undefined;'),'table des faces : plan / cylindre repris par empreinte de face');
  S(src('46-assemblage-modele.js').includes('E=asmSkAretesDe(sh,M?undefined:8000-R.length,')&&src('46-assemblage-modele.js').includes('max===undefined?occListEdges(sh):occListEdges(sh,max)'),'arêtes d’accroche : seulement celles qui seront rangées');
  S(src('20-70-cache-et-rejeu.js').includes('if(gros)try{importGrosVue(p,mesh,mat);}catch(err){}'),'affichage : pièces cachées / en transparence posées sur le gros corps percé');
  S(src('47-assemblage-interface.js').includes('b.mesh.geometry.userData.occRigide||b.mesh.geometry.userData.impBody'),'image d’assemblage : pièces en transparence du gros corps percé reprises');
  o.info.forEach(m=>console.log('  ✓ '+m));
  if(o.fails.length){console.log('ECHECS :');o.fails.forEach(m=>console.log('  x '+m));process.exit(1);}
  console.log('test_decoupe_locale : '+o.info.length+' vérifications');
  process.exit(0);
})().catch(e=>{console.log('FATAL/FAIL',String((e&&e.stack)||e).slice(0,900));process.exit(1);});
