// V1.3.10 : congé 3 faces (20-62-conge-trois-faces) — Fred, 30/11 : « On sélectionne celle du milieu et il
// retrouve automatiquement les 2 faces adjacentes et fait un congé unique tangent aux 3 faces » ;
// « Tout, même gauche ». Nervure droite (demi-cercle exact R = épaisseur/2), nervure dépouillée (rayon qui
// varie), nervure courbe (couronne), nervure qui finit contre une paroi (pas de découpe dans la paroi).
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
let ko=0;const A=(c,m)=>{if(!c){ko++;console.log('  ✗ '+m);}else console.log('  ✓ '+m);};
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};confirm=function(){return true;};showAll=function(){};applyView=function(){};',ctx);
  const o=await vm.runInContext(`(()=>{const out={};
    const P=(x,y,z)=>new occt.gp_Pnt_3(x,y,z);
    const box=(a,b)=>new occt.BRepPrimAPI_MakeBox_3(P(...a),P(...b)).Shape();
    const fuse=(a,b)=>{const f=new occt.BRepAlgoAPI_Fuse_3(a,b);const s=f.Shape();const u=new occt.ShapeUpgrade_UnifySameDomain_2(s,true,true,false);u.Build();return u.Shape();};
    const faceNear=(sh,p,n)=>{const F=occSubShapes(sh,'TopAbs_FACE');let best=null;
      F.forEach(f=>{const d=t3fDist(p,[f]);if(d&&(!best||d.d<best.d))best={d:d.d,f};});return best.f;};
    const essai=(nom,sh,p)=>{
      const mid=faceNear(sh,p);const t0=Date.now();
      const r=occCongeTroisFaces(sh,mid);
      const x={nom,ms:Date.now()-t0,err:r.err||null};
      if(r.shape){x.r=r.r;x.n=r.n;x.dv=r.dv;x.valide=occCoqueValide(r.shape);
        x.faces=occSubShapes(r.shape,'TopAbs_FACE').length;
        x.vives=occListEdges(r.shape).filter(e=>e.sharp&&e.pts.some(q=>q[2]>9.9)).length;
        x.sec=r.sec.map(s=>({C:s.C,r:s.r}));x.zmax=null;
        const LE=occListEdges(r.shape);x.zmax=Math.max(...LE.flatMap(e=>e.pts.map(q=>q[2])));}
      return x;
    };
    // 1. nervure droite 4 mm d'épaisseur, 10 de haut, 30 de long, sur une semelle
    const base=box([-20,-5,0],[20,35,2]);
    const rib=fuse(base,box([-2,0,0],[2,30,10]));
    out.droit=essai('droite',rib,[0,15,10]);
    // 2. nervure qui finit contre une paroi (y=30..33, haute de 20)
    const ribW=fuse(rib,box([-20,30,0],[20,33,20]));
    out.paroi=essai('paroi',ribW,[0,15,10]);out.paroiV0=occCoqueVolume(ribW);
    // 3. nervure dépouillée : 6 mm en pied, 3 mm en tête (prisme d'un trapèze)
    const tr=(()=>{const mk=new occt.BRepBuilderAPI_MakePolygon_1();[[-3,0,0],[3,0,0],[1.5,0,10],[-1.5,0,10]].forEach(q=>mk.Add_1(P(...q)));mk.Close();
      const f=new occt.BRepBuilderAPI_MakeFace_15(mk.Wire(),true).Face();return new occt.BRepPrimAPI_MakePrism_1(f,new occt.gp_Vec_4(0,30,0),false,true).Shape();})();
    out.depouille=essai('dépouille',fuse(base,tr),[0,15,10]);
    // 4. nervure courbe : couronne R20..R24, haute de 10, sur 90°
    const cour=(()=>{const ax=new occt.gp_Ax2_3(P(0,0,0),new occt.gp_Dir_4(0,0,1));
      const a=new occt.BRepPrimAPI_MakeCylinder_4(ax,24,10,Math.PI/2).Shape(),b=new occt.BRepPrimAPI_MakeCylinder_4(ax,20,10,Math.PI/2).Shape();return occCut(a,b);})();
    out.courbe=essai('courbe',cour,[22*Math.SQRT1_2,22*Math.SQRT1_2,10]);
    // 5. nervure qui s'amincit en plan (6 mm → 2 mm sur 30) : rayon qui varie le long de la nervure (forme gauche)
    const amin=(()=>{const mk=new occt.BRepBuilderAPI_MakePolygon_1();[[-3,0,0],[3,0,0],[1,30,0],[-1,30,0]].forEach(q=>mk.Add_1(P(...q)));mk.Close();
      const f=new occt.BRepBuilderAPI_MakeFace_15(mk.Wire(),true).Face();return new occt.BRepPrimAPI_MakePrism_1(f,new occt.gp_Vec_4(0,0,10),false,true).Shape();})();
    out.aminci=essai('aminci',fuse(base,amin),[0,15,10]);
    return out;})()`,ctx);
  // 6. la fonction dans une pièce : création, rejeu, enregistrement, réouverture, nervure rehaussée
  const g=await vm.runInContext(String.raw`(async()=>{const out={};
    docResetEmpty();
    const vol=()=>mfInfo().bodies.reduce((s,b)=>s+b.volume,0);
    let r=mfScriptRun([{op:'new',name:'Nervure'},{op:'sketch',id:'s',plane:'XY',shapes:[{rect:[-20,-5,20,35]}]},{op:'extrude',id:'x',sketch:'s',distance:2,name:'Semelle'},
      {op:'sketch',id:'n',plane:'XY',offset:2,shapes:[{rect:[-2,0,2,30]}]},{op:'extrude',id:'y',sketch:'n',distance:8,name:'Nervure'}]);
    out.script=r.ok?'ok':r.error;
    out.v0=vol();
    const F=occFinalShape();const sh=F.perBody[0].shape;
    let best=null;occSubShapes(sh,'TopAbs_FACE').forEach(f=>{const d=t3fDist([0,15,10],[f]);if(d&&(!best||d.d<best.d))best={d:d.d,f};});
    const ref=occFaceRefAny(best.f);occCleanup(F,null);
    const nf={id:uid('xf'),type:'xfillet',mode3f:true,f3:[JSON.parse(JSON.stringify(ref))],edges:[],visible:true,tangent:false,droit:true};
    nf.name=xFeatName(nf);out.nom=nf.name;
    addFeature(nf);markDirty();rebuild();
    out.v1=vol();out.err=nf._err||null;out.r3=x3Rayons.get(nf.id)||null;
    out.info=x3Info(nf);
    // enregistrement puis réouverture
    const txt=serialise();
    out.sansSession=!/"_r3"|"_bid"|"_perdues"|"_err"/.test(txt)&&!/_r3/.test(featSig(nf));
    docResetEmpty();await deserialise(txt);markDirty();rebuild();
    const g=doc.features.find(x=>x.type==='xfillet');
    out.relu=!!(g&&g.mode3f&&g.f3&&g.f3.length===1);
    out.v2=vol();
    // nervure rehaussée de 8 à 12 : la face du dessus est retrouvée, l'arrondi suit
    r=mfScriptRun([{op:'set',feature:'Nervure',distance:12}]);
    out.set=r.ok?'ok':r.error;
    out.v3=vol();out.err3=g?(g._err||null):"pas de fonction";out.types=doc.features.map(x=>x.type).join(",");
    // pas répétable, signature qui change avec la face
    out.rep=g?repCanFeature(g.id):null;
    return out;})()`,ctx);
  console.log(JSON.stringify(g));
  const coins=(16-4*Math.PI)/2*30;
  A(g.script==='ok','pièce faite par script (semelle + nervure 4 × 30 × 8)');
  A(Math.abs(g.v0-g.v1-coins)<0.05&&!g.err,'fonction « '+g.nom+' » : les 2 coins ôtés au rejeu ('+(g.v0-g.v1).toFixed(4)+' / '+coins.toFixed(4)+')');
  A(g.r3&&Math.abs(g.r3[0][0]-2)<1e-4,'rayon trouvé tout seul : R2 (« '+g.info+' »)');
  A(g.sansSession,'le fichier et l’empreinte du point de contrôle ne gardent rien de la séance (rayons, corps cliqué)');
  A(g.relu&&Math.abs(g.v2-g.v1)<1e-6,'réouverture : même pièce ('+g.v2.toFixed(4)+')');
  A(g.set==='ok'&&!g.err3&&Math.abs((g.v0+4*30*4)-g.v3-coins)<0.05,'nervure rehaussée à 12 : face retrouvée, arrondi refait ('+(g.err3||'')+')');
  A(g.rep===false,'congé 3 faces : pas proposé dans les répétitions (pas encore transformable)');
  console.log(JSON.stringify(o,(k,v)=>typeof v==='number'?Math.round(v*1e4)/1e4:v));
  console.log('=== Congé 3 faces ===');
  const d=o.droit;
  A(!d.err,'droite : congé fait ('+(d.err||'')+', '+d.ms+' ms)');
  A(d.r&&Math.abs(d.r[0]-2)<1e-4&&Math.abs(d.r[1]-2)<1e-4,'droite : rayon = demi-épaisseur 2 mm ('+(d.r&&d.r.join('/'))+')');
  A(d.valide,'droite : solide valide');
  A(d.zmax!=null&&Math.abs(d.zmax-10)<1e-3,'droite : hauteur gardée 10 mm (sommet de l’arrondi) — '+d.zmax);
  A(d.dv!=null&&Math.abs(d.dv-(16-4*Math.PI)/2*30)<0.05,'droite : matière ôtée = 2 coins exacts ('+d.dv+' / '+((16-4*Math.PI)/2*30).toFixed(4)+')');
  A(d.vives===0,'droite : aucune arête vive en haut ('+d.vives+')');
  const p=o.paroi;
  A(!p.err&&p.valide,'paroi : congé fait, solide valide ('+(p.err||'')+')');
  A(p.dv!=null&&Math.abs(p.dv-(16-4*Math.PI)/2*30)<0.05,'paroi : la paroi n’est pas entamée ('+p.dv+')');
  const t=o.depouille;
  A(!t.err&&t.valide,'dépouille : congé fait, solide valide ('+(t.err||'')+', '+t.ms+' ms)');
  A(t.r&&t.r[0]>1&&t.r[1]<2,'dépouille : rayon entre 1 et 2 ('+(t.r&&t.r.join('/'))+')');
  const c=o.courbe;
  A(!c.err&&c.valide,'courbe : congé fait, solide valide ('+(c.err||'')+', '+c.ms+' ms)');
  A(c.r&&Math.abs(c.r[0]-2)<0.01&&Math.abs(c.r[1]-2)<0.01,'courbe : rayon 2 tout du long ('+(c.r&&c.r.join('/'))+')');
  A(c.zmax!=null&&Math.abs(c.zmax-10)<0.02,'courbe : hauteur gardée ('+c.zmax+')');
  A(c.dv!=null&&Math.abs(c.dv-(16-4*Math.PI)/2*Math.PI/2*22)<0.05,'courbe : matière ôtée = coins exacts ('+c.dv+')');
  A(c.vives===0,'courbe : aucune arête vive en haut');
  const m=o.aminci;
  A(!m.err&&m.valide,'aminci : congé fait, solide valide ('+(m.err||'')+', '+m.ms+' ms, '+m.n+' sections)');
  A(m.r&&Math.abs(m.r[1]-3*Math.cos(Math.atan(2/30)))<0.05&&m.r[0]<1.1&&m.r[0]>0.9,'aminci : rayon de 3 à 1 mm ('+(m.r&&m.r.map(v=>v.toFixed(3)).join(' → '))+')');
  A(m.zmax!=null&&Math.abs(m.zmax-10)<0.01&&m.vives===0,'aminci : hauteur gardée, aucune arête vive en haut ('+m.zmax+', '+m.vives+')');
  console.log(ko?'ÉCHEC : '+ko:'*** TOUT PASSE ***');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
