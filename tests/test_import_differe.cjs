// V1.7.55 (Fred, 11/12, assemblage avec un STEP de 75 Mo) : l'assemblage s'affiche sans attendre le STEP d'une pièce
// dont l'image est gardée ; il est relu ensuite, en fond. Contrôles :
//  1. pièce servie par son image → différée ; sans image, périmée, dérivée ou visée sans faces gardées → non ;
//  2. première passe : rien de lu ; relecture de fond : lu, marque levée ; pièce ouverte entre-temps → redessinée ;
//  3. image jamais remplacée par celle d'une pièce dont le STEP n'est pas relu ; besoin immédiat servi ;
//  4. une image de 1,8 million de sommets est gardée.
const vm=require('vm');const {loadApp}=require('./appvm.cjs');
let ko=0;const ok=(c,m)=>{if(!c)ko++;console.log((c?'ok   ':'ÉCHEC ')+m);};
(async()=>{
  const {ctx}=loadApp();
  const r=JSON.parse(await vm.runInContext(`(async()=>{
    const o={};occHas=()=>true;
    const f={id:'im1',type:'import',name:'gros',visible:true,src:{key:'impsrc:x',fmt:'step'}};
    const d1={features:[f],sketches:[],bodies:[]},snap=()=>({cached:true,exact:true,hash:'h',items:[],pedges:[]});
    const C={id:'c1',doc:d1,occ:[],_snap:snap()},R={id:'c0',doc,occ:[],_snap:{exact:true}};
    asm={root:'c0',active:'c0',path:[],comps:[R,C]};
    let uses=[];asmSnapUses=()=>uses;
    o.oui=importDiffere(C);
    C._snap=null;o.sans=importDiffere(C);C._snap=snap();
    C._stale=true;o.per=importDiffere(C);delete C._stale;
    d1.derive=[{id:'l'}];o.der=importDiffere(C);delete d1.derive;
    uses=[{comp:'c1'}];o.vise=importDiffere(C);C._snapG={h:'h',g:{}};o.visegarde=importDiffere(C);delete C._snapG;uses=[];
    o.actif=importDiffere(R);
    let lus=0,reb=0;
    importSrcGet=async()=>new Uint8Array(9);importGeoLire=async()=>null;importEdgesLoad=importSkLoad=async()=>{};
    importStepAPart=async()=>null;importStepBuild=()=>{lus++;return {mesh:{},brep:{delete(){}}};};
    asmCacheFill=async()=>0;asmBuildSnapshots=()=>{};rebuild=()=>{reb++;};
    await importRestorePending({sansRejeu:true});o.differe=lus===0&&C._impDiff===true;
    await importRestorePending({tout:true,sansRejeu:true});o.fond=lus===1&&importGeom.has('im1')&&!('_impDiff' in C)&&reb===0&&!_importRestoring;
    importGeom.delete('im1');delete f._mesh;C._snap=null;lus=0;
    await importRestorePending({sansRejeu:true});o.sansImage=lus===1;
    // pièce ouverte pendant la relecture
    importGeom.delete('im1');delete f._mesh;C._snap=snap();
    const doc0=doc;importGeoLire=async()=>{doc=d1;asm.active='c1';return null;};
    await importRestorePending({tout:true,sansRejeu:true});o.redessine=reb===1;importGeoLire=async()=>null;
    // image gardée tant que le STEP manque
    importGeom.delete('im1');delete f._mesh;C._impDiff=true;const s0=C._snap;asmCaptureActive();o.image=C._snap===s0;
    doc=doc0;asm.active='c0';
    importSrc.set('impsrc:x',new Uint8Array(9));o.poser=importPoserTout(d1)===1&&importGeom.has('im1')&&importPoserTout(d1)===0;
    importGeom.delete('im1');
    const g={attributes:{position:{array:new Float32Array(3),count:1800000}},index:null};
    o.grand=!!asmCachePack({exact:true,items:[{geo:g}]});
    return JSON.stringify(o);})()`,ctx));
  console.log('     '+JSON.stringify(r));
  ok(r.oui&&r.visegarde&&!r.sans&&!r.per&&!r.der&&!r.vise&&!r.actif,'pièces à différer');
  ok(r.differe&&r.fond&&r.sansImage,'relecture différée, puis faite en fond');
  ok(r.redessine,'pièce ouverte pendant la relecture : redessinée');
  ok(r.image&&r.poser,'image gardée, besoin immédiat servi');
  ok(r.grand,'grosse image gardée');
  console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
