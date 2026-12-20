// V1.31.1 : une esquisse 3D suit les esquisses auxquelles elle est accrochée (src/56-esquisse-3d-suivi.js).
// Plan décalé, cote de l'esquisse à plat, annulation, point décroché, tracé d'un bloc, rejeu de fond, trait repris.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
let ko=0;const A=(c,m)=>{if(!c)ko++;console.log((c?'  ✓ ':'  ✗ ')+m);};
const eg=(p,q,t)=>!!p&&p.every((v,i)=>Math.abs(v-q[i])<(t||1e-5));
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  const o=JSON.parse(vm.runInContext('('+function(){
    const out={},rj=()=>{markDirty();rebuild();},c=x=>JSON.parse(JSON.stringify(x));
    const depart=()=>{
      const r=mfScriptRun([{op:'new',name:'t'},{op:'sketch',id:'a',name:'a',plane:'XY',offset:0,shapes:[{rect:[-52,-30,52,30]}]}]);if(!r.ok)throw new Error(r.error);
      const pl=cgNew('plane','offset',[{k:'o',id:'XY'}],{d:50},'Plan 1'),b={id:'b',name:'b',plane:'CG',cg:{id:pl.id},points:{a:{x:-18,y:-18},b:{x:18,y:-18},c:{x:18,y:18},d:{x:-18,y:18}},constraints:[],dims:[],
        entities:[['a','b'],['b','c'],['c','d'],['d','a']].map((q,i)=>({id:'l'+i,t:'line',p1:q[0],p2:q[1]}))};
      cgSyncSketch(b);doc.sketches.push(b);
      const s=e3Norm([{id:'e3q',name:'G',seq:60,visible:true,cao:true,pts:{p1:[18,-18,50],p2:[21,-19.5,33.5],p3:[40,-27,21],p4:[52,-30,0],p6:[52,-30,-12],p8:[18,-18,67],p10:[52,-30,-8.124039],p13:[18,-18,55.09902]},
        lines:[{id:'l7',a:'p4',b:'p6',aux:true,ax:'z'},{id:'l9',a:'p1',b:'p8',aux:true,ax:'z'},{id:'l11',a:'p4',b:'p10',aux:true,hd:'e5'},{id:'l14',a:'p1',b:'p13',aux:true,hd:'e5'}],ents:[{id:'e5',t:'spline',pts:['p1','p2','p3','p4']}],rels:[{id:'r1',t:'tan',a:'e5',b:'l9',p:'p1'},{id:'r2',t:'tan',a:'e5',b:'l7',p:'p4'}],dims:[],
        reps:[{id:'q16',mode:'mir',src:['e5'],pm:{},pl:'YZ'},{id:'q24',mode:'mir',src:['q16'],pm:{},pl:'XZ'}]}])[0];
      e3rSuit(s);doc.esq3d=[s];rj();return pl;};
    const S=()=>e3Get('e3q');
    const pl=depart();loftCreate({type:'loft',sketchId:doc.sketches[0].id,secs:['b'],guides:['e3q'],op:'add'});rj();
    const v=()=>{const R=occFinalShape(null),r=[R.msgs.join(),0];if(R.shape){const G=new occt.GProp_GProps_1();occt.BRepGProp.VolumeProperties_1(R.shape,G,false,false,false);r[1]=G.Mass();G.delete();occCleanup(R,null);}return r;};
    const p0=JSON.stringify(S().pts);rj();out.stable=p0===JSON.stringify(S().pts);out.v50=v();
    out.hash=[docSnap().indexOf('E3S')<0,Object.keys(S()).filter(k=>/suiv|lien/i.test(k)).length];
    docPushUndo('plan');pl.p.d=70;rj();out.h70=c(S().pts);out.chk70=loftCheck(doc.features[0]).msg;out.v70=v();
    out.copies=lgCourbes('e3q').L.map(g=>lgAt(g,0)[2]);
    docUndo();out.annule=JSON.stringify(S().pts)===p0;rj();out.annule2=JSON.stringify(S().pts)===p0;
    docRedo();rj();out.refait=c(S().pts.p1);docUndo();rj();
    const P=doc.cgeo[0];P.p.d=30;rj();out.h30=c(S().pts);out.chk30=loftCheck(doc.features[0]).msg;P.p.d=50;rj();out.retour=c(S().pts);
    // l'esquisse à plat s'élargit : les quatre coins suivent
    const B=doc.sketches.find(s=>s.id==='b');[['a',-22,-20],['b',22,-20],['c',22,20],['d',-22,20]].forEach(q=>{B.points[q[0]]={x:q[1],y:q[2]};});rj();out.large=c(S().pts.p1);out.chkL=loftCheck(doc.features[0]).msg;
    // rejeu de fond : la copie du document suit, sans toucher au vrai, qui suit ensuite
    P.p.d=64;markDirty();const C=fondClone();fondAvec(C,()=>rebuildHotes());out.fond=[C.esq3d[0].pts.p1[2],S().pts.p1[2]];rebuild();out.fond.push(S().pts.p1[2]);
    // point décroché : il reste où on l'a mis
    S().rels=[];S().pts.p1=[30,-18,60];rj();const lib=c(S().pts.p1);P.p.d=80;rj();out.libre=[lib,c(S().pts.p1)];
    // accroché d'un seul côté : d'un bloc ; tenu par une esquisse immobile : il reste ; milieu de trait ; esquisse 3D suivie par une autre
    const pk=depart();const n=(id,pts,lines)=>e3Norm([{id,name:id,seq:20,visible:true,cao:true,pts,lines,ents:[],rels:[],dims:[]}])[0];
    doc.esq3d=[n('u',{a:[18,18,50],b:[18,18,90],c:[40,18,90]},[{id:'1',a:'a',b:'b'},{id:'2',a:'b',b:'c'}]),n('w',{a:[40,18,90],b:[60,60,95]},[{id:'1',a:'a',b:'b'}]),
      n('m',{a:[0,-18,50],b:[52,30,0],c:[80,30,0]},[{id:'1',a:'a',b:'b'},{id:'2',a:'b',b:'c'}]),n('z',{a:[70,70,50],b:[70,90,50]},[{id:'1',a:'a',b:'b'}])];rj();
    doc.cgeo[0].p.d=60;rj();out.bloc=['u','w','m','z'].map(i=>c(e3Get(i).pts));
    // trait repris d'une esquisse à plat : il se recale au rejeu
    const t=n('t',{},[]);e3cFixe(t,{k:'line',a:[-18,-18,60],b:[18,-18,60]},false,{sk:'b',e:'l0'});doc.esq3d=[t];rj();doc.cgeo[0].p.d=75;rj();out.repris=Object.values(e3Get('t').pts).map(p=>p[2]);
    // cotes qui l'empêchent : l'esquisse reste entière, et c'est dit
    const k=n('k',{a:[18,18,75],b:[52,30,0]},[{id:'1',a:'a',b:'b'}]);k.dims=[{id:'d1',t:'len',a:'1',v:e3Len(e3Sub(k.pts.a,k.pts.b))}];doc.esq3d=[k];rj();doc.cgeo[0].p.d=95;rj();out.ko=[c(e3Get('k').pts.a),faceEl.textContent];
    return JSON.stringify(out);
  }.toString()+')()',ctx));
  A(o.stable&&o.hash.join()==='true,0','sans changement rien ne bouge, rien de plus dans le fichier');
  A(eg(o.h70.p1,[18,-18,70])&&eg(o.h70.p4,[52,-30,0]),'plan 50 → 70 : le bout haut suit, le bout bas reste : '+o.h70.p1+' | '+o.h70.p4);
  A(eg(o.h70.p8,[18,-18,87])&&eg(o.h70.p6,[52,-30,-12])&&o.h70.p2[2]>33.6&&o.h70.p2[2]<70&&o.h70.p3[2]>21,'tangentes et points de passage : '+[o.h70.p8,o.h70.p2,o.h70.p3].join(' | '));
  A(o.copies.every(z=>Math.abs(z-70)<1e-4||Math.abs(z)<1e-4),'les trois copies suivent : '+o.copies);
  A(!o.chk70&&!o.v70[0]&&o.v70[1]>o.v50[1]*1.2,'la pièce suit : '+o.v50+' → '+o.v70+' '+o.chk70);
  A(o.annule&&o.annule2&&eg(o.refait,[18,-18,70]),'annuler, rétablir : '+[o.annule,o.annule2,o.refait]);
  A(eg(o.h30.p1,[18,-18,30])&&!o.chk30,'plan plus bas qu’un point de passage : la courbe reste montante '+o.h30.p2+' '+o.chk30);
  A(['p1','p2','p3','p4','p8'].every(k=>eg(o.retour[k],JSON.parse(JSON.stringify({p1:[18,-18,50],p2:[21,-19.5,33.5],p3:[40,-27,21],p4:[52,-30,0],p8:[18,-18,67]}))[k],2e-5)),'retour à 50 : tracé retrouvé '+o.retour.p2+' | '+o.retour.p3);
  A(eg(o.large,[22,-20,50])&&!o.chkL,'esquisse à plat élargie : '+o.large+' '+o.chkL);
  A(eg(o.fond,[64,50,64]),'rejeu de fond : copie, vrai avant, vrai après '+o.fond);
  A(eg(o.libre[0],[30,-18,60])&&eg(o.libre[0],o.libre[1]),'point décroché : il reste '+o.libre[1]);
  const [u,w,m,z]=o.bloc;
  A(eg(u.a,[18,18,60])&&eg(u.b,[18,18,100])&&eg(u.c,[40,18,100]),'tenu d’un seul côté : d’un bloc '+[u.b,u.c].join(' | '));
  A(eg(w.a,[40,18,100])&&eg(w.b,[60,60,105]),'une esquisse 3D suit celle d’avant : '+w.a);
  A(eg(m.a,[0,-18,60])&&eg(m.b,[52,30,0])&&eg(m.c,[80,30,0]),'milieu d’un trait suivi, coin de l’esquisse immobile tenu : '+[m.a,m.b,m.c].join(' | '));
  A(eg(z.a,[70,70,50])&&eg(z.b,[70,90,50]),'non accrochée : rien ne bouge');
  A(o.repris.every(v=>Math.abs(v-75)<1e-5),'trait repris recalé au rejeu : '+o.repris);
  A(eg(o.ko[0],[18,18,75])&&/ne peut pas suivre/.test(o.ko[1]),'cote bloquante : '+o.ko);
  console.log(ko?'✗ '+ko+' échec(s)':'✓ suivi des esquisses 3D : tout est bon');process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
