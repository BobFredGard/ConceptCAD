// V1.3.12 : congé 3 faces — « ⇄ Autre solution » (Fred, 30/11 : « comment fait-on pour changer les faces
// adjacentes ? Car on a souvent 2 possibilités ? Un bouton pour proposer toutes les solutions ? »).
// Plot 10 × 12 × 10 sur une semelle : le dessus a deux paires de côtés opposés. Solution 1 (choix automatique,
// les côtés les plus longs) = arrondi R5 d'un flanc de 12 à l'autre ; solution 2 = R6 dans l'autre sens.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
let ko=0;const A=(c,m)=>{if(!c){ko++;console.log('  ✗ '+m);}else console.log('  ✓ '+m);};
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};confirm=function(){return true;};showAll=function(){};applyView=function(){};',ctx);
  const g=await vm.runInContext(String.raw`(async()=>{const out={};
    docResetEmpty();
    const vol=()=>mfInfo().bodies.reduce((s,b)=>s+b.volume,0);
    let r=mfScriptRun([{op:'new',name:'Plot'},{op:'sketch',id:'s',plane:'XY',shapes:[{rect:[-20,-20,20,20]}]},{op:'extrude',id:'x',sketch:'s',distance:2,name:'Semelle'},
      {op:'sketch',id:'n',plane:'XY',offset:2,shapes:[{rect:[-5,-6,5,6]}]},{op:'extrude',id:'y',sketch:'n',distance:10,name:'Plot'}]);
    out.script=r.ok?'ok':r.error;
    out.v0=vol();
    const dessus=sh=>{let best=null;occSubShapes(sh,'TopAbs_FACE').forEach(f=>{const d=t3fDist([0,0,12],[f]);if(d&&(!best||d.d<best.d))best={d:d.d,f};});return best.f;};
    // 1. calcul seul : deux solutions, numérotées, la plus longue paire d'abord
    {const F=occFinalShape();const sh=F.perBody[0].shape;const mid=dessus(sh);
      const s=[0,1,7].map(a=>{const q=occCongeTroisFaces(sh,mid,a);const o={err:q.err||null,r:q.r,alt:q.alt,nAlt:q.nAlt};if(q.shape){o.valide=occCoqueValide(q.shape);occFree(q.shape);}return o;});
      out.calc=s;occCleanup(F,null);}
    // 1 bis. « celle-ci n'était pas logique » : bout d'une plaque 30 × 20 × 5 posée sur une semelle ; le bout
    // s'arrondit en plan (flancs avant / arrière, R10), pas en descendant sur la semelle (coin rentrant)
    {const P=(x,y,z)=>new occt.gp_Pnt_3(x,y,z);
      const box=(a,b)=>new occt.BRepPrimAPI_MakeBox_3(P(...a),P(...b)).Shape();
      const fu=new occt.BRepAlgoAPI_Fuse_3(box([-25,-20,0],[25,20,2]),box([-15,-10,2],[15,10,7]));
      const un=new occt.ShapeUpgrade_UnifySameDomain_2(fu.Shape(),true,true,false);un.Build();const sh=un.Shape();
      let best=null;occSubShapes(sh,'TopAbs_FACE').forEach(f=>{const d=t3fDist([-15,0,4.5],[f]);if(d&&(!best||d.d<best.d))best={d:d.d,f};});
      const q=occCongeTroisFaces(sh,best.f,0);out.bout={err:q.err||null,r:q.r,alt:q.alt,nAlt:q.nAlt,valide:q.shape?occCoqueValide(q.shape):null};
      if(q.shape)occFree(q.shape);}
    // 1 ter. V1.3.15 (MERLIN-39-001, « Impossible de faire un congé 3 faces ! ») : fond d'une rainure 7 × 12,
    // ouverte devant et en haut : les deux parois sont des coins rentrants → fond arrondi R3,5, coins REMPLIS
    {const P=(x,y,z)=>new occt.gp_Pnt_3(x,y,z);
      const box=(a,b)=>new occt.BRepPrimAPI_MakeBox_3(P(...a),P(...b)).Shape();
      const sh=occCut(box([-20,0,0],[20,30,20]),box([-3.5,-1,10],[3.5,12,21]));
      let best=null;occSubShapes(sh,'TopAbs_FACE').forEach(f=>{const d=t3fDist([0,6,10],[f]);if(d&&(!best||d.d<best.d))best={d:d.d,f};});
      const q=occCongeTroisFaces(sh,best.f,0);out.rainure={err:q.err||null,r:q.r,alt:q.alt,nAlt:q.nAlt,creux:q.creux,dv:q.dv,valide:q.shape?occCoqueValide(q.shape):null};
      if(q.shape){const cl=occClassifier(q.shape);const st=p=>{const g=P(...p);cl.Perform(g,1e-7);const s=cl.State()===occt.TopAbs_State.TopAbs_IN;occFree(g);return s;};
        out.rainure.coinPlein=st([-3.4,6,10.1])&&st([3.4,6,10.1]);out.rainure.fondVide=!st([0,6,10.1])&&!st([0,6,13.4]);cl.delete();occFree(q.shape);}}
    // 2. dans la pièce : solution 2 enregistrée sur la face, rejouée, relue
    const F=occFinalShape();const ref=occFaceRefAny(dessus(F.perBody[0].shape));occCleanup(F,null);
    const nf={id:uid('xf'),type:'xfillet',mode3f:true,f3:[JSON.parse(JSON.stringify(ref))],edges:[],visible:true,tangent:false,droit:true};
    nf.name=xFeatName(nf);addFeature(nf);markDirty();rebuild();
    out.v1=vol();out.r1=x3Rayons.get(nf.id);out.sig1=featSig(nf);
    // 3. fenêtre Congé en édition : « ⇄ Autre solution » passe à la solution 2, l'aperçu suit, Enregistrer garde
    enterExactFilletMode(nf);
    out.mode=!!(filModeX&&filModeX.mode3f&&filModeX.f3.length===1);
    out.bouton=!!document.getElementById('x3Autre');
    x3Autre(0);
    out.altUI=filModeX.f3[0].alt;out.nUI=filModeX.f3[0]._nAlt;out.msg=faceEl.textContent;
    out.prev=!!xPrevBody;
    x3Autre(0);out.altRetour=filModeX.f3[0].alt||0;
    x3Autre(0);
    applyExactFillet();await new Promise(r=>setTimeout(r,0));
    markDirty();rebuild();
    const g=doc.features.find(x=>x.type==='xfillet');
    out.altDoc=g.f3[0].alt;out.v2=vol();out.r2=x3Rayons.get(g.id);out.sig2=featSig(g);out.err2=g._err||null;
    const txt=serialise();out.sansSession=!/"_nAlt"/.test(txt);
    docResetEmpty();await deserialise(txt);markDirty();rebuild();
    const h=doc.features.find(x=>x.type==='xfillet');
    out.altRelu=h&&h.f3[0].alt;out.v3=vol();
    return out;})()`,ctx);
  console.log(JSON.stringify(g,(k,v)=>typeof v==='number'?Math.round(v*1e4)/1e4:v));
  console.log('=== Congé 3 faces : autre solution ===');
  const coins=R=>(4*R*R-Math.PI*R*R)/2;
  A(g.script==='ok','pièce faite par script (semelle + plot 10 × 12 × 10)');
  const [c0,c1,c7]=g.calc;
  A(!c0.err&&c0.nAlt===2&&c0.alt===0&&Math.abs(c0.r[0]-5)<1e-4&&c0.valide,'solution 1 (automatique) : R5 entre les côtés longs ('+JSON.stringify(c0)+')');
  A(!c1.err&&c1.alt===1&&Math.abs(c1.r[0]-6)<1e-4&&c1.valide,'solution 2 : R6 dans l’autre sens ('+JSON.stringify(c1)+')');
  const b=g.bout;
  A(!b.err&&b.alt===0&&b.r&&Math.abs(b.r[0]-10)<1e-3&&b.valide,'bout de plaque sur semelle : solution 1 = arrondi en plan R10 (flancs vifs avant / arrière, pas la semelle) ('+JSON.stringify(b)+')');
  const rn=g.rainure;
  A(!rn.err&&rn.creux&&rn.alt===0&&rn.r&&Math.abs(rn.r[0]-3.5)<1e-3&&rn.valide,'fond de rainure : solution 1 = fond arrondi R3,5 entre les deux parois ('+JSON.stringify(rn)+')');
  A(rn.dv!=null&&Math.abs(-rn.dv-coins(3.5)*12)<0.05&&rn.coinPlein&&rn.fondVide,'fond de rainure : coins remplis exactement, fond et milieu restent vides ('+(rn.dv!=null?(-rn.dv).toFixed(3):'')+' / '+(coins(3.5)*12).toFixed(3)+')');
  A(c7.alt===0&&Math.abs(c7.r[0]-5)<1e-4,'numéro de solution hors limites → solution 1');
  A(Math.abs(g.v0-g.v1-coins(5)*12)<0.05,'pièce : solution 1 par défaut ('+(g.v0-g.v1).toFixed(3)+' / '+(coins(5)*12).toFixed(3)+')');
  A(g.mode&&g.bouton,'fenêtre Congé en édition : bouton « ⇄ Autre solution » présent');
  A(g.altUI===1&&g.nUI===2&&/solution 2\/2/.test(g.msg)&&g.prev,'⇄ : solution 2/2, aperçu refait (« '+g.msg+' »)');
  A(g.altRetour===0,'⇄ encore : retour à la solution 1');
  A(g.altDoc===1&&!g.err2&&Math.abs(g.r2[0][0]-6)<1e-4&&Math.abs(g.v0-g.v2-coins(6)*10)<0.05,'Enregistrer : solution 2 gardée et rejouée, R6 ('+(g.v0-g.v2).toFixed(3)+' / '+(coins(6)*10).toFixed(3)+')');
  A(g.sig1!==g.sig2,'l’empreinte change avec la solution (rejeu refait)');
  A(g.sansSession,'le fichier ne garde pas le nombre de solutions (séance seulement)');
  A(g.altRelu===1&&Math.abs(g.v3-g.v2)<1e-6,'réouverture : même solution, même pièce');
  console.log(ko?'ÉCHEC : '+ko:'*** TOUT PASSE ***');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
