// V1.7.29 : congé construit juste par le noyau mais rendu avec le contour d'une face voisine mal rangé
// (Carter Droit, congés qui finissent sur un congé existant du STEP) — réparé par ShapeFix, volume identique,
// noms gardés, au lieu d'être refusé « déchiré » puis recalculé en NURBS (160 s, matière ajoutée).
// Le défaut du Carter (pièce de Fred, hors dépôt) est SIMULÉ : le contrôle local juge invalide le résultat
// brut du noyau, valide sa version réparée.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;alert=function(){};',ctx);
  const R=vm.runInContext(`(()=>{
    const P=[],KO=[];const att=(ok,m)=>{P.push((ok?'  ✓ ':'  ✗ ')+m);if(!ok)KO.push(m);};
    const mk=new occt.BRepPrimAPI_MakeBox_2(20,20,20);const box=mk.Shape();mk.delete();
    const v0=occCoqueVolume(box);
    const E=occListEdges(box),e=E[0];
    const xf={id:'xf1',type:'xfillet',name:'Congé',edges:[{pos:e.mid.slice(),r:2,len:e.len}]};
    // défaut simulé : seul ce qui sort de la réparation est jugé valide (et le solide d'entrée)
    const repares=new WeakSet(),orig=occCoqueRepare,ofv=occFacesValides;
    occCoqueRepare=function(sh){const r=orig(sh);if(r)repares.add(r);return r;};
    const b=occShapeCopy(box);
    occFacesValides=function(sh,zone){return sh===b||repares.has(sh);};
    let r;try{r=occApplyXFillets(b,[xf]);}finally{occCoqueRepare=orig;occFacesValides=ofv;}
    const dv=r&&r.shape?occCoqueVolume(r.shape)-v0:null,att0=-(1-Math.PI/4)*4*20;
    att(!xf._err,'congé accepté (pas d’erreur) : '+(xf._err||''));
    att(dv!=null&&Math.abs(dv-att0)<0.05,'volume du congé R2 exact : '+(dv==null?'?':dv.toFixed(3))+' attendu '+att0.toFixed(3));
    att(!(r.warnings||[]).some(w=>/NURBS|impossible/.test(w)),'ni NURBS ni rayon réduit : '+(r.warnings||[]).join(' ; '));
    att(occCoqueValide(r.shape),'solide valide');
    return P.join('\\n')+(KO.length?'\\n*** ÉCHECS : '+KO.length+' ***':'\\n*** TOUT PASSE ***');
  })()`,ctx);
  console.log(R);
  if(/ÉCHECS/.test(R))process.exit(1);
})().catch(e=>{console.error(e);process.exit(1);});
