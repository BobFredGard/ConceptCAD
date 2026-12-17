// V1.8.31 : MATÉRIAU pièce par pièce d'un STEP (Fred, 17/12 : « pouvoir choisir une couleur par pièce et non que
// pour l'assemblage […] qu'elle soit de type CAO ou rendu » ; choix : « Matériau CAO + rendu »).
//  A. f.occMat lu et vérifié ; la pièce prend la couleur du matériau, une couleur choisie à la main l'emporte ;
//  B. importSetOccMat : matériau posé (sa couleur remplace la couleur choisie), retiré (la couleur reste), annulable ;
//  C. image d'assemblage (importMatSplit) : chaque matériau à part, triangles aplatis dans le maillage du corps ;
//     pièces masquées, supprimées ou en verre laissées ;
//  D. suppression définitive : les numéros de pièce suivent ; une seule pièce restante : le corps prend son matériau ;
//  E. gros STEP suivi de fonctions : couleurs reposées sans rejeu d'après la table face → pièce (importGrosColors).
//  G-H. V1.8.32 image d'assemblage repeinte sans rejeu ; I. V1.8.34 pièce ouverte, STEP déplacé : couleurs retrouvées.
// Sans noyau : maillage écrit à la main (3 triangles, 2 pièces), THREE factice du banc.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
const {ctx}=loadApp();
const R=String.raw`
  const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
  asmCtxDraw=function(){};asmDraw=function(){};bodyColorOfImport=function(){return 0x0a84ff;};
  docResetEmpty();
  THREE.Float32BufferAttribute=function(a,n){this.array=a;this.itemSize=n;this.needsUpdate=false;this.clone=function(){return new THREE.Float32BufferAttribute(a.slice(),n);};};
  const geoAttr=o=>{o.getAttribute=function(k){return k==='position'?this.attributes.position:(this.attributes[k]||null);};o.setAttribute=function(k,v){this.attributes[k]=v;};o.deleteAttribute=function(k){delete this.attributes[k];};return o;};
  // pièce 0 : 1 triangle (face 0) ; pièce 1 : 2 triangles (face 1)
  const P=new Float32Array([0,0,0, 1,0,0, 0,1,0,  5,0,0, 6,0,0, 5,1,0,  5,0,1, 6,0,1, 5,1,1]);
  const O={nOcc:2,faceOcc:Int32Array.from([0,1])};
  const g=geoAttr({attributes:{position:{array:P,needsUpdate:false,count:9}},index:null,userData:{occGroups:[{f:0,start:0,count:1},{f:1,start:1,count:2}],impOcc:O}});
  const me={geometry:g,userData:{},children:[],material:{vertexColors:false},
    add(k){this.children.push(k);},remove(k){const i=this.children.indexOf(k);if(i>=0)this.children.splice(i,1);},
    matrixWorld:{elements:[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1]},updateMatrixWorld(){}};
  const f={id:'im_1',type:'import',name:'STEP',visible:true,body:'b1',_mesh:me,src:{fmt:'step',key:'k'}};
  doc.features.push(f);
  const LAITON=matDef('laiton').col,CHROME=matDef('chrome').col;
  // ── A. lecture ──
  f.occMat={1:'laiton',0:'pas-un-materiau',5:'chrome'};
  att(JSON.stringify(importOccMatOf(f,O))==='{"1":"laiton"}','A1 : matériau inconnu ou pièce hors du STEP ignorés');
  att(importOccColOf(f,O)[1]===LAITON&&importOccColOf(f,O)[0]==null,'A2 : la pièce à matériau prend sa couleur');
  f.occCol={1:0x112233};
  att(importOccColOf(f,O)[1]===0x112233,'A3 : une couleur choisie à la main l’emporte (le matériau garde son fini)');
  delete f.occCol;delete f.occMat;
  att(importOccMatOf(f,O)===null&&importOccColOf(f,O)===null,'A4 : rien de choisi : rien');
  // ── B. choix depuis le menu (pièce active : sans rejeu si possible) ──
  let rj=0;const sRb=rebuild;rebuild=function(){rj++;};
  f.occCol={1:0x445566};
  const nU=(typeof docUndoStack!=='undefined'?docUndoStack.length:null);
  att(importSetOccMat(f.id,[1],'laiton')===true&&f.occMat&&f.occMat[1]==='laiton'&&!f.occCol,'B1 : matériau posé, sa couleur remplace la couleur choisie');
  att(nU==null||docUndoStack.length===nU+1,'B2 : une étape d’annulation');
  att(importSetOccMat(f.id,[0],'xxx')===false&&!f.occMat[0],'B3 : matériau inconnu refusé');
  importSetOccMat(f.id,[0,1],'chrome');
  att(f.occMat[0]==='chrome'&&f.occMat[1]==='chrome','B4 : sous-ensemble : toutes ses pièces');
  importSetOccMat(f.id,[0],null);
  att(f.occMat[1]==='chrome'&&f.occMat[0]==null&&f.occCol&&f.occCol[0]===CHROME,'B5 : matériau retiré : la pièce garde sa couleur');
  importSetOccMat(f.id,[1],null);
  att(!f.occMat,'B6 : plus aucun matériau : le champ disparaît (fichier inchangé)');
  delete f.occCol;rebuild=sRb;
  // ── C. image d'assemblage ──
  const clone=()=>{const Q=Float32Array.from(P);for(let i=0;i<Q.length;i+=3)Q[i]+=100;
    return geoAttr({attributes:{position:{array:Q,needsUpdate:false}},index:null,userData:{}});};
  const b={kind:'import',ref:f.id,id:f.id,mesh:me};
  f.occMat={1:'laiton'};
  {const gc=clone(),Q=gc.attributes.position.array,out=importMatSplit(b,gc);
    att(out.length===1&&out[0].mk==='laiton'&&out[0].col===LAITON,'C1 : une pièce à matériau, à part, avec sa couleur');
    att(out[0].L.length===1&&out[0].L[0].f===1&&out[0].L[0].count===2&&out[0].nt===3,'C2 : ses 2 triangles (face de la pièce 1)');
    att(Q[9]===Q[12]&&Q[9]===Q[15]&&Q[18]===Q[21]&&gc.attributes.position.needsUpdate===true,'C3 : aplatis dans le maillage du corps (pas dessinés deux fois)');
    att(Q[0]===100&&Q[3]===101,'C4 : l’autre pièce n’est pas touchée');}
  f.occMat={0:'laiton',1:'laiton'};f.occCol={1:0x00ff00};
  att(importMatSplit(b,clone()).length===2,'C5 : même matériau, couleurs différentes : deux maillages (une apparence chacun)');
  f.occMat={1:'laiton'};delete f.occCol;
  f.occGl={1:0.4};att(importMatSplit(b,clone()).length===0,'C6 : pièce en verre : laissée à la transparence');delete f.occGl;
  f.hidOcc=[1];att(importMatSplit(b,clone()).length===0,'C7 : pièce masquée : rien');delete f.hidOcc;
  f.delOcc=[1];att(importMatSplit(b,clone()).length===0,'C8 : pièce supprimée : rien');delete f.delOcc;
  delete f.occMat;att(importMatSplit(b,clone()).length===0,'C9 : sans matériau : rien (corps inchangé)');
  // ── D. suppression définitive (90-34) ──
  {const f2={occMat:{0:'chrome',1:'laiton'},occCol:{1:0x123456}};
    importDefRenum(f2,{nouv:[-1,0],anc:Int32Array.from([1])},new Set());
    att(JSON.stringify(f2.occMat)==='{"0":"laiton"}'&&f2.occCol[0]===0x123456,'D1 : numéros de pièce renumérotés');
    const d={bodies:[{id:'b9',color:0}]},f3={body:'b9',occMat:{0:'chrome',1:'laiton'}};
    const e={mesh:{geometry:{userData:{impOcc:O}}}};
    importDefRenumCoul(d,f3,e,null,{nouv:[-1,0],anc:Int32Array.from([1])},new Set([0]));
    att(d.bodies[0].mat==='laiton'&&d.bodies[0].color===LAITON&&!f3.occMat,'D2 : une seule pièce restante : le corps prend son matériau et sa couleur');}
  // ── E. gros STEP suivi de fonctions : couleurs reposées sur place ──
  {const sCol=THREE.Color;THREE.Color=function(){this.r=0;this.g=0;this.b=0;}; // couleur lisible (THREE factice)
    THREE.Color.prototype.setHex=function(h){this.r=((h>>16)&255)/255;this.g=((h>>8)&255)/255;this.b=(h&255)/255;return this;};
    THREE.Color.prototype.setRGB=function(r,g,b){this.r=r;this.g=g;this.b=b;return this;};
    THREE.Color.prototype.getHex=function(){return (Math.round(this.r*255)<<16)|(Math.round(this.g*255)<<8)|Math.round(this.b*255);};
    const pos={array:P,needsUpdate:false,count:9};
    const hg=geoAttr({attributes:{position:pos},index:null,userData:{occGroups:[{f:0,start:0,count:1},{f:1,start:1,count:2},{f:2,start:3,count:0}],impOcc:{nOcc:2,faceOcc:Int32Array.from([0,1,-1])}}});
    const mat={vertexColors:false,color:{h:0,setHex(x){this.h=x;}},needsUpdate:false};
    f.occMat={1:'laiton'};
    importGrosColors(f,hg,mat);
    const C=hg.attributes.color;
    const hex=t=>{const c=new THREE.Color();c.setRGB(C.array[t*9],C.array[t*9+1],C.array[t*9+2]);return c.getHex();};
    att(C&&mat.vertexColors===true&&mat.color.h===0xffffff,'E1 : couleurs par sommet posées, matière en blanc');
    const h1=hex(1),h0=hex(0);
    att(h1===LAITON&&h0===0x0a84ff,'E2 : la pièce à matériau a sa couleur, l’autre celle du corps');
    delete f.occMat;importGrosColors(f,hg,mat);
    att(!hg.attributes.color&&mat.vertexColors===false&&mat.color.h===0x0a84ff,'E3 : plus rien de choisi : couleur unique du corps');
    THREE.Color=sCol;}
  // ── F. menu de la pièce ──
  {let err='';try{importPieceMenu(10,10,f.id,[1],'Vis:1');}catch(e){err=String(e);}
    att(!err&&/piecemat/.test(String(importPieceMenu))&&/importSetOccMat/.test(String(importPieceMenu)),'F1 : le menu de la pièce propose son matériau '+err);
    att(/_mat/.test(String(ctxPieceBtnSync)),'F2 : le menu de la vue 3D aussi');}
  // ── G. V1.8.32 : image d'assemblage repeinte sans rejeu (asmSnapRepeindre, 47-assemblage-repeindre) ──
  {const sBG=THREE.BufferGeometry,sCol=THREE.Color;
    THREE.BufferGeometry=function(){this.attributes={};this.index=null;this.userData={};};
    Object.assign(THREE.BufferGeometry.prototype,{setAttribute(k,v){this.attributes[k]=v;},getAttribute(k){return this.attributes[k]||null;},
      deleteAttribute(k){delete this.attributes[k];},computeVertexNormals(){},dispose(){this._lib=true;}});
    THREE.Float32BufferAttribute=function(a,n){this.array=Float32Array.from(a);this.itemSize=n;this.count=this.array.length/n;}; // copie, comme three
    THREE.Color=function(){this.r=0;this.g=0;this.b=0;};
    THREE.Color.prototype.setHex=function(h){this.r=((h>>16)&255)/255;this.g=((h>>8)&255)/255;this.b=(h&255)/255;return this;};
    const mkG=(pos,col)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));if(col)g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g;};
    const cd={features:[],bodies:[{id:'b1',color:0x808080}]};
    const fc={id:'im_9',type:'import',name:'STEP9',visible:true,body:'b1'};cd.features.push(fc);
    const c={id:'cp_9',doc:cd};const sAsm=asm,sCS=asmCacheSoon,sCK=asmCacheKey;
    asm={comps:[c],active:'x'};asmCacheSoon=function(){};asmCacheKey=function(){return 'cle2';};
    // corps de 3 triangles : pièce 0 (triangle 0), pièce 1 (triangles 1-2) ; la pièce 1 est déjà à part (laiton)
    const flatP=Float32Array.from(P);for(let q=9;q<27;q+=9){flatP[q+3]=flatP[q+6]=flatP[q];flatP[q+4]=flatP[q+7]=flatP[q+1];flatP[q+5]=flatP[q+8]=flatP[q+2];}
    const B={geo:mkG(flatP,new Float32Array(27)),vc:true,color:0xffffff,gl:1,bid:'b1',grp:null,fg:null,imp:{fid:'im_9',k:1,G:Int32Array.from([0,1,0, 1,2,1]),nOcc:2,occPart:Int32Array.from([0,1])}};
    const S={geo:mkG(P.slice(9),new Float32Array(18)),vc:false,color:LAITON,gl:1,bid:'b1',cm:'laiton',imp:{fid:'im_9',of:1,L0:Int32Array.from([1,2])}};
    const autre={geo:mkG(new Float32Array(9)),vc:false,color:1};
    c._snap={items:[autre,B,S],cle:'cle1',cached:true};c._stale=true;
    fc.occMat={0:'chrome'};fc.occCol={1:0x00ff00}; // la pièce 0 devient chrome, la pièce 1 perd son laiton et devient verte
    const ok=asmSnapRepeindre(c,'im_9'),it=c._snap.items;
    att(ok===true&&!c._stale&&c._snap.cle==='cle2'&&!c._snap.cached,'G1 : repeinte sans rejeu, clé d’image à jour, image à ranger');
    att(it.length===3&&it[0]===autre&&it[2].cm==='chrome'&&it[2].color===CHROME&&it[2].vc===false,'G2 : la pièce 0 à part, en chrome ; l’autre maillage intact');
    const P2=it[1].geo.attributes.position.array,C2=it[1].geo.attributes.color.array;
    att(P2[9]===5&&P2[12]===6&&P2[21]===6&&P2[0]===P2[3]&&P2[0]===P2[6],'G3 : la pièce 1 recousue dans le corps (forme d’origine), la pièce 0 aplatie');
    att(C2[9]===0&&C2[10]===1&&C2[11]===0,'G4 : la pièce 1 peinte en vert');
    att(S.geo._lib&&B.geo._lib&&!autre.geo._lib,'G5 : anciens maillages libérés');
    att(it[2].imp.of===it[1].imp.k&&it[2].imp.L0[0]===0&&it[2].imp.L0[1]===1,'G6 : de quoi repeindre encore');
    fc.occGl={1:0.4};
    att(asmSnapRepeindre(c,'im_9')&&c._snap.items.length===4&&c._snap.items.some(x=>x.gl===0.4),'G7 : transparence : la pièce passe en verre à part');
    delete fc.occGl;delete fc.occMat;delete fc.occCol;
    att(asmSnapRepeindre(c,'im_9')&&c._snap.items.length===2,'G8 : plus rien de choisi : le corps seul');
    c._snap.items[1].imp=undefined;
    att(asmSnapRepeindre(c,'im_9')===false,'G9 : image sans métadonnée (ancien cache) : refus, l’appelant rejoue');
    asm=sAsm;asmCacheSoon=sCS;asmCacheKey=sCK;THREE.BufferGeometry=sBG;THREE.Color=sCol;}
  // ── H. Ctrl+Z : seule l'apparence change ──
  {const a={name:'x',features:[{id:'i',type:'import',occCol:{1:5},_mesh:{}} ,{id:'e',type:'extrude',d:3}]};
    const b={name:'x',features:[{id:'i',type:'import',occMat:{1:'laiton'}},{id:'e',type:'extrude',d:3}]};
    att(JSON.stringify(asmApparenceSeule(a,b))==='["i"]','H1 : seule l’apparence change : la fonction touchée');
    b.features[1].d=4;att(asmApparenceSeule(a,b)===null,'H2 : autre chose change : rejeu');}
  {const n=asmImpNorm({fid:'f',k:3,G:[0,1,0],nOcc:1,occPart:[0]}),m=asmImpNorm({fid:'f',of:3,L0:[0,1]});
    att(n&&n.G instanceof Int32Array&&m&&m.L0.length===2&&asmImpNorm({fid:'f',k:1,G:[0,1],nOcc:1})===null,'H3 : métadonnées relues du cache vérifiées');}
  // ── I. V1.8.34 : pièce ouverte, STEP déplacé : couleur cherchée à la place d'origine du STEP ──
  {const fI={id:'im_I',type:'import',visible:true,body:'bI'},mv={id:'mv_I',type:'bmove',visible:true,body:'bI',steps:[{k:'t',v:[100,0,0]}]};
    const sDoc=doc.features;doc.features=[fI,mv];const sTl=tlReplayCount;tlReplayCount=function(){return null;};
    const inv=importBodyMoveInv(fI,'bI'),p=inv&&inv({x:105,y:1,z:2});
    att(p&&Math.abs(p.x-5)<1e-9&&p.y===1&&p.z===2,'I1 : point du corps déplacé ramené sur le maillage du STEP');
    mv.steps=[{k:'t',v:[100,0,0]},{k:'t',v:[0,0,7]}];const q=importBodyMoveInv(fI,'bI')({x:100,y:0,z:7});
    att(Math.abs(q.x)<1e-9&&Math.abs(q.z)<1e-9,'I2 : étapes composées');
    att(importBodyMoveInv(fI,'autre')===null,'I3 : Déplacer d’un autre corps : rien');
    doc.features=[mv,fI];att(importBodyMoveInv(fI,'bI')===null,'I4 : Déplacer avant l’import : rien');
    doc.features=sDoc;tlReplayCount=sTl;}
  return {ATT,OK};
`;
const o=vm.runInContext('(function(){'+R+'})()',ctx);
console.log('=== V1.8.31 / V1.8.32 : matériau pièce par pièce d’un STEP, image repeinte sans rejeu ===');
o.OK.forEach(m=>console.log('  ✓ '+m));
o.ATT.forEach(m=>console.log('  ✗ '+m));
console.log(o.ATT.length?'ÉCHEC : '+o.ATT.length:'OK');
process.exit(o.ATT.length?1:0);
