// V1.21.0 : balayage le long d'une esquisse 3D (src/75-balayage-3d.js), noyau OCCT réel. Volume = section × longueur.
const vm=require('vm');
// V1.35.1 : objets du noyau suivis de leur création à leur libération (comme test_fuite_noyau), le temps du dernier cas seulement
const vivants=new Map();let actif=false;
globalThis.FinalizationRegistry=class{register(o,i,j){if(actif)vivants.set(j,new Error().stack);}unregister(j){vivants.delete(j);}};
const {loadApp}=require('./appvm.cjs');
let ko=0;const A=(c,m)=>{if(!c)ko++;console.log((c?'  ✓ ':'  ✗ ')+m);};
(async()=>{
  const real=await require('./noyau.cjs').charger({colle:s=>s.replace(/[\w$]+\.Eb&&([\w$]+)\.register\(/,'$1.register(')}),{ctx,sandbox}=loadApp();sandbox.__realOcct=real;vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  sandbox.dit=m=>process.env.VOIR&&console.log('   …'+m);
  const o=await vm.runInContext(`(async()=>{
    const out={};let k=0;const reset=()=>{doc.sketches=[];doc.features=[];doc.esq3d=[];occCkClear();};
    const E=()=>{const s={id:'e'+(++k),name:'Esquisse 3D '+k,visible:true,cao:true,pts:{},lines:[],ents:[],rels:[],dims:[],seq:1};doc.esq3d.push(s);return s;};
    // profil rond ou carré, normal au départ du chemin
    const prof=(s,f)=>{const st=swE3Start(swE3Path(s,null)),n=[st.T.x,st.T.y,st.T.z],[u]=e3Perp(n),v=e3Cross(n,u),p={id:'p'+(++k),name:'P',plane:'FACE',origin:[st.S.x,st.S.y,st.S.z],axU:u,axV:v,axN:n,points:{},entities:[],constraints:[],dims:[],visible:true};f(p);doc.sketches.push(p);return p;};
    const rond=r=>p=>{p.points.c={x:0,y:0};p.entities.push({id:'C',t:'circle',pc:'c',r});};
    const carre=a=>p=>{[[-a,-a],[a,-a],[a,a],[-a,a]].forEach((q,i)=>{p.points['q'+i]={x:q[0],y:q[1]};p.entities.push({id:'L'+i,t:'line',p1:'q'+i,p2:'q'+(i+1)%4});});};
    const vol=s=>{const G=new occt.GProp_GProps_1();occt.BRepGProp.VolumeProperties_1(s,G,false,false,false);const m=G.Mass();G.delete();return m;};
    const run=(nom,s,f)=>{dit(nom);const p=prof(s,f),q={id:'sw'+(++k),type:'sweep',name:'B',sketchId:p.id,pathId:s.id,op:'add',visible:true};
      try{const r=occShapeOfSweep(q),L=sweepPath2D(s).len;out[nom]={v:vol(r.shape),L,w:r.warnings};occDispose(r.bins);r.shape.delete();}catch(e){out[nom]={err:String(e&&e.message||e)};}return q;};
    reset();let s=E();e3AddLine(s,[0,0,0],[50,0,0]);e3AddLine(s,[50,0,0],[50,40,0]);e3AddLine(s,[50,40,0],[50,40,30]);run('coins',s,carre(4));
    s=E();let a=e3AddLine(s,[0,0,0],[50,0,0]),b=e3AddLine(s,[50,0,0],[50,40,0]),c=e3AddLine(s,[50,40,0],[50,40,30]);e3cFillet(s,a.id,b.id,12);e3cFillet(s,b.id,c.id,10);run('tube',s,rond(3));run('tubeCarre',s,carre(2));
    s=E();e3cSpline(s,[[0,0,0],[30,10,0],[50,40,20],[40,70,60]],{});run('spline',s,rond(3));run('splineCarre',s,carre(2));
    s=E();e3cSpline(s,[[0,0,0],[30,10,0],[60,-10,0],[90,0,0]],{});run('plane',s,carre(2));
    s=E();a=e3AddLine(s,[0,0,0],[30,0,0]);let e=e3cSpline(s,[[30,0,0],[55,10,15],[60,40,40]],{});out.tan=e3cCon(s,'tan',[a.id,e.id]);run('mixte',s,rond(3));
    s=E();e3cSpline(s,[[30,0,0],[0,30,8],[-30,0,0],[0,-30,8]],{closed:true});run('fermee',s,rond(2));
    s=E();e3cCircle(s,[0,0,0],[0,1,0],[30,0,0]);run('cercle',s,rond(3));
    s=E();e3AddLine(s,[0,0,0],[30,0,0]);e3AddLine(s,[30,0,0],[60,0,0]);e3AddLine(s,[30,0,0],[30,30,0]);out.fourche=sweepPath2D(s);
    // dans la pièce : empreinte, rejeu, annulation
    dit('document');reset();s=E();e3AddLine(s,[0,0,0],[0,0,40]);const f=run('droit',s,rond(5));doc.features=[f];
    const h0=docHashSrc(doc),g0=featSig(f),n0=docSnap();e3SetLen(s,s.lines[0].id,60);out.hash=docHashSrc(doc)!==h0;out.sig=featSig(f)!==g0;out.only=docSnapE3Only(JSON.parse(n0));
    s.name='autre';const h1=docHashSrc(doc);s.visible=false;out.hash2=docHashSrc(doc)===h1;
    const R=occFinalShape(null);out.doc=R.shape&&vol(R.shape);out.nom=sweepName(f);out.def=sweepDefaultPath(f.sketchId)===s.id;
    const o2=E();e3AddLine(o2,[0,0,0],[9,0,0]);const n1=docSnap();e3SetLen(o2,o2.lines[0].id,12);out.only2=docSnapE3Only(JSON.parse(n1));
    try{out.mail=legacySweepGeos(f,[]).length;}catch(e){out.mail=String(e.message);}
    // répétition : le chemin 3D suit la copie, sans paraître dans l'arbre ; il suit aussi une modification
    dit('répétition');reset();s=E();e3AddLine(s,[0,0,0],[30,0,0]);e3AddLine(s,[30,0,0],[30,0,40]);const g=run('src',s,rond(3));g.body=null;const rp={id:'rp1',type:'repeat',name:'R',q:1,base:[g.id],children:[],visible:true,mode:'lin',copies:1,dist:50,axis:'Y'};doc.features=[g,rp];
    repGenChildren(rp);const it=doc.features.find(f=>f.repeatId===rp.id),cp=it&&swE3(it.pathId);out.rep=[!!cp&&cp.id!==s.id,cp&&Object.values(cp.pts).every(p=>Math.abs(p[1]-50)<1e-6),e3Vues().length,it&&sweepCheck(it).ok];
    const id0=cp&&cp.id;e3SetLen(s,s.lines[1].id,60);repGenChildren(rp);out.rep2=[it.pathId===id0,Math.max(...Object.values(swE3(id0).pts).map(p=>p[2])),e3List().length];
    // enregistré puis relu : copie, courbes et liens gardés
    e3cFixe(s,{k:'line',a:[0,9,0],b:[5,9,0]},true,{n:'x/y'});s.at=null;const tri=o=>JSON.stringify(o,(k,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((r,q)=>{r[q]=v[q];return r;},{}):v),L=e3Norm(JSON.parse(JSON.stringify(doc.esq3d)));out.relu=L.length===2&&tri(L[0])===tri(s)||JSON.stringify([L[0],s]);out.relu2=L[1].rep===true;
    repRemoveRepeat(rp);out.rep3=e3List().length;
    // lissage : carré à plat, contour 3D incliné (gauche) au milieu, cercle 3D en haut
    dit('lissage');reset();const Z={u:[1,0,0],v:[0,1,0],n:[0,0,1]},bas=E(),mil=E(),ha=E();e3cForme(bas,'rect','centre',[[0,0,0],[10,10,0]],Z);e3cForme(ha,'rect','centre',[[0,0,40],[10,10,40]],Z);
    const lo=(a,r)=>{const f={id:'lf'+(++k),type:'loft',name:'L',sketchId:a[0].id,secs:a.slice(1).map(x=>x.id),op:'add',visible:true};if(r)f.ruled=true;try{const R=occShapeOfLoft(f),v=vol(R.shape);occDispose(R.bins);R.shape.delete();return {v,w:R.warnings,m:legacyLoftGeos(f).length,s:featSig(f)};}catch(e){return {err:String(e&&e.message||e)};}};
    out.l1=lo([bas,ha],true);const c2=E();e3cCircle(c2,[0,0,60],[0,0,1],[8,0,60]);out.l2=lo([bas,ha,c2]);
    [[-12,-12,20],[12,-12,24],[12,12,20],[-12,12,24]].forEach((p,i,L)=>e3AddLine(mil,p,L[(i+1)%4]));out.l3=lo([bas,mil,ha],true);out.l4=lo([bas,mil]);out.l5=loftLibres().length;
    return out;})()`,ctx);
  const pi=Math.PI,near=(x,S,t)=>x&&!x.err&&Math.abs(x.v/(S*x.L)-1)<(t||2e-3)&&!x.w.length;
  if(process.env.VOIR)console.log(JSON.stringify(o));
  A(near(o.coins,64),'coins vifs dans trois directions : onglet');A(near(o.tube,9*pi)&&near(o.tubeCarre,16),'tube plié, congés dans deux plans');
  A(near(o.spline,9*pi)&&near(o.splineCarre,16,5e-3),'spline gauche, profil rond et carré');A(near(o.plane,16),'spline dans un plan');
  A(o.tan===true&&near(o.mixte,9*pi),'ligne puis spline tangente');A(near(o.fermee,4*pi),'spline fermée gauche');A(near(o.cercle,9*pi),'cercle');
  A(/ramifie/.test(o.fourche.err),'embranchement refusé : « '+o.fourche.err+' »');
  A(o.hash&&o.sig&&o.only===false&&o.hash2&&o.only2===true,'empreinte et annulation suivent le chemin, pas son nom ni les autres esquisses 3D');
  A(Math.abs(o.doc-25*pi*60)<1&&/Esquisse 3D|autre/.test(o.nom)&&o.def,'pièce refaite à la nouvelle longueur ; « '+o.nom+' »');A(o.mail===1,'repli maillage');
  A(JSON.stringify(o.rep)==='[true,true,1,true]'&&JSON.stringify(o.rep2)==='[true,60,2]'&&o.rep3===1,'répétition : le chemin 3D est copié, mis à jour puis retiré '+JSON.stringify([o.rep,o.rep2,o.rep3]));
  A(Math.abs(o.l1.v-16000)<1e-3&&o.l1.m===1&&o.l2.v>16000&&!o.l2.w.length&&o.l3.v>16000&&/plane/.test(o.l4.err)&&o.l5===4,'lissage entre contours 3D '+JSON.stringify([o.l1.v,o.l2.v||o.l2.err,o.l3.v||o.l3.err,o.l4.err,o.l5]));
  A(o.relu===true&&o.relu2,'fichier relu à l’identique '+(o.relu===true?'':o.relu));
  // V1.35.1 : fil d'un chemin 3D à deux arcs fait 20 fois : aucun objet du noyau ne reste. Garde-fou, pas une correction : avec OCCT 8 les
  // poignées sont transparentes (g.Value(), .get() et Handle_Geom_Curve_2 rendent le même objet), l'arc part donc avec le bac de swE3Fil.
  actif=true;const t=new real.gp_Pnt_1(),vu=vivants.size===1;t.delete();const rendu=vivants.size===0;
  const arcs=vm.runInContext(`(()=>{doc.sketches=[];doc.features=[];doc.esq3d=[];const s={id:'ef',name:'F',visible:true,cao:true,pts:{},lines:[],ents:[],rels:[],dims:[],seq:1};doc.esq3d.push(s);
    const a=e3AddLine(s,[0,0,0],[50,0,0]),b=e3AddLine(s,[50,0,0],[50,40,0]),c=e3AddLine(s,[50,40,0],[50,40,30]);e3cFillet(s,a.id,b.id,12);e3cFillet(s,b.id,c.id,10);
    const p=swE3Path(s,null);for(let i=0;i<20;i++){const bins=[];swE3Fil(p,bins);occDispose(bins);}return p.chain.filter(q=>q.e.t==='arc').length;})()`,ctx);
  actif=false;const reste=[...vivants.values()].filter(st=>/ConceptCAD\.html/.test(st)).length;
  A(vu&&rendu&&arcs===2&&reste===0,'fil d’un chemin à '+arcs+' arcs fait 20 fois : '+reste+' objet(s) du noyau oublié(s) (mouchard '+(vu&&rendu?'actif':'AVEUGLE')+')');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
