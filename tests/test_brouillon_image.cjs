// V1.7.50 (Fred, 11/12) : 1. redémarrage avec une pièce modifiée non enregistrée : image du brouillon servie (plus de
// recalcul complet), seulement pour le texte exact du brouillon ; 2. gros STEP gardé sur le poste : même solide, mêmes
// maillages, deux au plus ; 3. suppression de face : la pièce n'est redessinée qu'une fois, au résultat.
const vm=require('vm'),fs=require('fs'),path=require('path');
const {loadApp}=require('./appvm.cjs');
let ko=0;const ok=(c,m)=>{if(!c)ko++;console.log((c?'ok   ':'ÉCHEC ')+m);};
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;
  sandbox.__J=require('./lire-projet.cjs')(path.join(__dirname,'..','Exemples','Support Pédale Déportée R1200RT 2011.conceptcad'));
  vm.runInContext('occt=__realOcct;occtReady=true;confirm=()=>true;',ctx);
  await vm.runInContext('bundleRestore(__J,{rebuild:false})',ctx);
  const r=JSON.parse(await vm.runInContext(`(async()=>{
    const o={},K=new Map();
    const clone=v=>ArrayBuffer.isView(v)?v.slice():Array.isArray(v)?v.map(clone):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).map(k=>[k,clone(v[k])])):v;
    idbGet=async k=>clone(K.get(k));idbSet=async(k,v)=>{K.set(k,clone(v));};idbDel=async k=>{K.delete(k);};
    pcIdbOK=()=>true;pcLire=async()=>null;let base=null;
    const F0=occFinalShape(null);
    const bilan=F=>JSON.stringify(F.perBody.map(p=>[p.bodyId,occNbSous(p.shape),occCoqueVolume(p.shape).toFixed(6),nomsDe(p.shape)]));
    o.ref=bilan(F0);
    // capture fabriquée : géométries fictives des bancs (pas de THREE réel)
    pcCapture=(cle,bin)=>{base=cle;return {v:PC_V,cle,D:null,corps:F0.perBody.map(p=>({bodyId:p.bodyId,sig:p.sig,bin,brep:bin?occBinWrite(p.shape):occBrepWrite(p.shape),noms:nomsDe(p.shape),mesh:{lin:1,ang:1,lin1:1,ang1:1,maxT:1,tris:1,geo:null}})),ghosts:[],msgs:[],imports:[],pertes:[],champs:{f:{},s:{}},delwk:[]};};
    pcGeoDe=()=>null;
    o.ecrit=await pcBrouillonEcrire();o.deux=await pcBrouillonEcrire(); // même pièce : pas récrite
    const b=K.get('pfinbrouillon'),txt=autosaveTxt;o.cles=[...K.keys()].join(',');o.bin=b.e.corps[0].bin===true;
    // redémarrage
    const reprise=async t=>{pcServi=null;pcBrouillonLu(t);await deserialise(t,{rebuild:false});const s=await pcPreparer();return s;};
    // clé du document relu différente de celle de l'image (retouches de l'ouverture) : c'est le texte qui décide
    K.get('pfinbrouillon').e.cle='pfin:autre';
    o.servi=await reprise(txt);
    o.egal=o.servi&&bilan(pcFR())===o.ref;
    o.autre=await reprise(txt.replace(/"name":"/,'"name":"x '));
    pcBrouillonTxt=null;pcServi=null;await deserialise(txt,{rebuild:false});o.sans=await pcPreparer(); // fichier ouvert : jamais l'image du brouillon
    K.get('pfinbrouillon').formes='vieux';o.vieux=await reprise(txt);
    // STEP gardé
    const S=F0.perBody[0].shape;occTriPos(S,0.5,0.5,false);
    const geo=n=>({attributes:{position:{array:Float32Array.from([1,2,n]),itemSize:3}},userData:{occGroups:[{f:0,start:0,count:1}],impGrid:1}});
    globalThis.indexedDB=globalThis.indexedDB||{};importGeoDe=x=>x;
    const att=async()=>{for(let i=0;i<5;i++)await new Promise(r=>setTimeout(r,1));};
    o.court=importGeoGarder('court',{brep:S,mesh:{geometry:geo(0)}},100)===false;
    for(const k of ['a','b','c']){importGeoGarder('impsrc:'+k,{brep:S,mesh:{geometry:geo(3)},faoGeo:geo(4)},9000);await att();await new Promise(r=>setTimeout(r,3));}
    o.deuxMax=[...K.keys()].filter(k=>/^impgeo:/.test(k)).length;
    const e=await importGeoLire('impsrc:c');
    o.step=!!e&&occNbSous(e.brep)===occNbSous(S)&&occCoqueVolume(e.brep)===occCoqueVolume(S);
    const P=occTriPos(S,0.5,0.5,false).pos,Q=e?occTriPos(e.brep,0.5,0.5,false).pos:[];
    o.tri=P.length===Q.length&&P.every((x,i)=>x===Q[i]);
    o.perdu=await importGeoLire('impsrc:a')===null;
    K.get('impgeo:impsrc:c:'+FORMES_VER).nf='1/1';o.faux=await importGeoLire('impsrc:c')===null;
    // suppression de face
    let nReb=0,appel=null,dits=0;rebuild=()=>{nReb++;};renderTree=renderProps=()=>{};
    rebuildEdit=f=>{appel=f;};let fond=true;fondEnCours=()=>fond;
    const f=doc.features[0];f.faces=f.faces||[];
    delFaceRejeu([f],()=>{dits++;});o.attend=nReb===0&&dits===0&&/calcul en cours/.test(faceEl.textContent);
    fond=false;appel();o.dit=dits===1;
    delFaceRejeu([{id:'retiree'}],()=>{dits++;});appel();o.retiree=dits===1;
    const ap=String(delFaceApply);o.edition=!/[^.]rebuild\\(\\)/.test(ap);
    // le rejeu de fond rend la main dès qu'une suppression part au calcul
    delete o.ref;return JSON.stringify(o);})()`,ctx));
  ok(r.ecrit&&!r.deux&&r.bin,'image du brouillon écrite une fois par état, en binaire');
  ok(r.servi&&r.egal,'redémarrage : image servie, même solide, mêmes noms');
  ok(!r.autre,'autre brouillon : image refusée');
  ok(!r.sans,'fichier ouvert : jamais l’image du brouillon');
  ok(!r.vieux,'calcul changé de version : image refusée');
  ok(r.court,'petit STEP : pas gardé');
  ok(r.deuxMax===2&&r.perdu,'deux STEP gardés au plus');
  ok(r.step&&r.tri,'STEP relu du poste : même solide, mêmes triangles');
  ok(r.faux,'STEP gardé douteux : refusé');
  ok(r.attend&&r.dit,'suppression de face : rien de redessiné avant le résultat');
  ok(r.retiree,'suppression annulée entre-temps : pas de message');
  ok(r.edition,'édition d’une suppression : pas de double recalcul');
  if(ko)console.log(JSON.stringify(r).slice(0,900));
  console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
