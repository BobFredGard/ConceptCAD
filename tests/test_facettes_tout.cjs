// V1.7.58 (Fred : « gagner encore quelques dixièmes » en entrant dans la pièce du gros STEP de MERLIN-44-000) :
//  1. occTriPosFaces : gros corps (plus de OCC_FACES_LOT_MAX faces) repris en bloc la fois suivante — mêmes
//     triangles, mêmes normales, faces arrivées sans maillage greffées comme avant ; reprise refusée dès qu'une
//     entrée gardée manque ;
//  2. importBodyColors : couleurs reprises pour les mêmes triangles et les mêmes réglages, refaites sinon.
const vm=require('vm');const {loadApp}=require('./appvm.cjs');
let ko=0;const ok=(c,m)=>{if(!c)ko++;console.log((c?'ok   ':'ÉCHEC ')+m);};
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  const r=JSON.parse(vm.runInContext(String.raw`(()=>{
    const o={},E=occt.TopAbs_ShapeEnum,P=(x,y,z)=>new occt.gp_Pnt_3(x,y,z);
    const b=new occt.BRep_Builder(),C=new occt.TopoDS_Compound();b.MakeCompound(C);
    for(let i=0;i<300;i++){const s=new occt.BRepPrimAPI_MakeBox_3(P((i%20)*20,Math.floor(i/20)*20,0),P((i%20)*20+10,Math.floor(i/20)*20+10,10)).Shape();occMeshShape(s,0.5,0.5);b.Add(C,s);}
    b.Add(C,new occt.BRepPrimAPI_MakeCylinder_1(3,8).Shape()); // arrivée sans maillage : greffée
    let repris=0;const f0=occFacesToutRepris;occFacesToutRepris=function(){const x=f0.apply(this,arguments);if(x)repris++;return x;};
    const tri=()=>{const c=occShapeCopy(C),T=occTriPosFaces(c,0.5,0.5);
      const F=[],x=new occt.TopExp_Explorer_2(c,E.TopAbs_FACE,E.TopAbs_SHAPE);while(x.More()){F.push(occFaceCur(x));x.Next();}x.delete();
      T.nonMaillees=F.filter(f=>!occFaceMaillee(f)).length;T.nf=F.length;F.forEach(f=>f.delete());c.delete();return T;};
    const meme=(A,B)=>A.pos.length===B.pos.length&&A.pos.every((v,i)=>v===B.pos[i])&&A.nrm.every((v,i)=>v===B.nrm[i]||(v!==v&&B.nrm[i]!==B.nrm[i]))&&JSON.stringify(A.groups)===JSON.stringify(B.groups);
    const T1=tri(),T2=tri(),T3=tri();
    o.nf=T1.nf;o.r3=repris;o.tout=!!T2.tout&&T3.tout===T2.tout;o.meme=meme(T1,T2)&&meme(T2,T3);o.maillees=T1.nonMaillees+T2.nonMaillees+T3.nonMaillees;
    o.greffe=T2.tout.nv.length; // faces du cylindre : arrivées sans maillage
    // entrée gardée disparue : reprise refusée, même résultat
    occFaceMemo.delete(T2.tout.cles[T2.tout.cles.length-1]);const T4=tri();o.refus=repris===1&&meme(T3,T4)&&T4.nonMaillees===0;
    const T5=tri();o.r5=repris===2&&meme(T3,T5);
    // finesse différente : pas de reprise
    {const c=occShapeCopy(C);occTriPosFaces(c,0.25,0.5);c.delete();o.finesse=repris===2;}
    // 2. couleurs
    let lus=0;importTriGrid=()=>({});importTriNear=()=>{lus++;return 0;};
    const f={id:'i1',type:'import',visible:true,colMode:'piece',_mesh:{geometry:{uuid:'u1',userData:{impOcc:{faceOcc:[0],occPart:[0],nOcc:1}}}}};
    doc.bodies=[{id:'b1'}];doc.features=[f];
    THREE.Float32BufferAttribute=function(a,n){this.array=a;this.itemSize=n;};
    THREE.Vector3=function(){this.set=(x,y,z)=>{this.x=x;this.y=y;this.z=z;return this;};};
    THREE.Color=function(h){this.setHex=v=>{this.r=(v>>16&255)/255;this.g=(v>>8&255)/255;this.b=(v&255)/255;return this;};this.setHex(typeof h==='number'?h:0x8899aa);};
    const geo=()=>({attributes:{position:{array:new Float32Array(18)}},userData:{occGroups:[{f:0,start:0,count:1},{f:1,start:1,count:1}],occFacesTout:T2.tout},setAttribute(n,a){this.attributes[n]=a;}});
    const g1=geo(),g2=geo(),g3=geo(),g4=geo();
    const c1=importBodyColors(g1,'b1',0.5),n1=lus,c2=importBodyColors(g2,'b1',0.5),n2=lus;
    o.coul=c1&&c2&&n1===2&&n2===2&&JSON.stringify(Array.from(g1.attributes.color.array))===JSON.stringify(Array.from(g2.attributes.color.array))&&g1.attributes.color.array!==g2.attributes.color.array;
    f.colMode='occ';importBodyColors(g3,'b1',0.5);o.coulRefaite=lus===4;
    delete g4.userData.occFacesTout;importBodyColors(g4,'b1',0.5);o.sansTout=lus===6;
    return JSON.stringify(o);})()`,ctx));
  console.log('     '+JSON.stringify(r));
  ok(r.nf>1500&&r.tout&&r.r3===1,'gros corps repris en bloc la 3e fois (la 2e garde la liste)');
  ok(r.meme&&r.maillees===0,'mêmes triangles et normales, solide entièrement maillé');
  ok(r.greffe===3,'faces arrivées sans maillage greffées comme avant');
  ok(r.refus&&r.r5,'entrée gardée disparue : reprise refusée, puis reprise de nouveau');
  ok(r.finesse,'autre finesse : pas de reprise');
  ok(r.coul&&r.coulRefaite&&r.sansTout,'couleurs du STEP reprises seulement si rien n’a changé');
  console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
