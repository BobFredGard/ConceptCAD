// FAO — V1.3.19, correction de cote par opération (Fred, 02/12 : « je voudrais pouvoir mettre un
// correcteur par opération en +/- la valeur mesurée (cela peut être +0.02 comme -0.1) ») ; choix de
// Fred : + = la cote grandit de la valeur AU Ø, sur toutes les opérations à paroi.
// Pur logique (aucun OCCT).
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=[
    "const P=[];const p=s=>P.push(String(s));",
    "const ATT=[];let nOK=0;const att=(ok,msg)=>{if(!ok)ATT.push(msg);else nOK++;};",
    "const near=(a,b)=>Math.abs(a-b)<1e-6;",
    "const cuts=mv=>mv.filter(m=>!m.r);",
    "const xs=mv=>cuts(mv).map(m=>m.x);",
    "const mx=a=>Math.max.apply(null,a), mn=a=>Math.min.apply(null,a);",
    "const mk=function(ops){const j=faoDefaultJob();j.name='Cote';j.machine='fagor8065';j.stock={x0:-40,y0:-40,z0:-20,x1:40,y1:40,z1:0};",
    "  j.tools=[{id:'T1',num:1,name:'D8',kind:'flat',d:8,cornerR:0,flutes:4,vc:200,fz:0.03},{id:'T2',num:2,name:'Foret 6',kind:'drill',d:6,ang:118}];",
    "  j.ops=ops;return j;};",
    "const hel=()=>({id:'d1',type:'drill',cycle:'helix',src:'model',toolId:'T1',holeSel:[{d:13,z:0}],",
    "  holes:[{x:0,y:0,d:13,ztop:0,zbot:-8,zSurf:0,through:false,tipAng:0,chD:0}],depthMode:'full',ztop:1,zbot:-8,helixP:2,radial:0});",
    "const arcR=mv=>cuts(mv).filter(m=>m.arc).map(m=>Math.hypot(m.arc.i,m.arc.j));",
    // --- 1. valeurs : bornées, nulles retirées
    "att(faoDCorVal('0.02')===0.02&&faoDCorVal(-0.1)===-0.1&&faoDCorVal(0)===0,'valeurs +0,02 / −0,1 lues, 0 = aucune');",
    // --- 2. alésage en hélice : +0,02 au Ø → dernière hélice au rayon 2,51 ; −0,1 → 2,45
    "let J=mk([hel()]),O=J.ops[0];O.coteCor=0.02;let rs=arcR(faoOpMoves(O,J));",
    "att(rs.some(r=>near(r,2.51))&&!rs.some(r=>near(r,2.5)),'alésage Ø13 / D8, +0,02 : hélice au rayon 2,51 (vu '+rs.slice(0,3).join(', ')+')');",
    "J=mk([hel()]);O=J.ops[0];O.coteCor=-0.1;rs=arcR(faoOpMoves(O,J));",
    "att(rs.some(r=>near(r,2.45)),'alésage, −0,1 : hélice au rayon 2,45');",
    // finition : seule la dernière hélice bouge (ébauche 2,3, finition 2,51)
    "J=mk([hel()]);O=J.ops[0];O.coteCor=0.02;O.helixFin=0.2;rs=arcR(faoOpMoves(O,J));",
    "att(rs.some(r=>near(r,2.3))&&rs.some(r=>near(r,2.51))&&!rs.some(r=>near(r,2.31)),'finition 0,2 : ébauche 2,3 inchangée, finition 2,51');",
    // correcteur Machine : programme au Ø 13,02
    "O.helixComp='control';const L=faoPost(J).code.split(String.fromCharCode(10));const Og=faoOriginPoint(J);",
    "const W=(l,k)=>{const m=new RegExp(' '+k+'(-?[0-9.]+)').exec(l||'');return m?+m[1]:NaN;};",
    "const g=L.filter(l=>/ G3 /.test(' '+l.replace(/^N[0-9]+ /,''))&&Math.abs(Math.hypot(W(l,'I'),W(l,'J'))-6.51)<2e-3);",
    "att(g.length>4,'correcteur Machine : hélice programmée au rayon 6,51 (Ø13,02), '+g.length+' arcs');",
    // --- 3. poche rectangle 0..30 : +0,1 → plus grande de 0,05 par côté
    "const poc=()=>({id:'p1',type:'pocket',x0:-15,y0:-15,x1:15,y1:15,ztop:0,zbot:-5,ap:5,ae:4,toolId:'T1',radial:0,axial:0});",
    "J=mk([poc()]);const p0=xs(faoOpMoves(J.ops[0],J));J=mk([poc()]);J.ops[0].coteCor=0.1;const p1=xs(faoOpMoves(J.ops[0],J));",
    "att(near(mx(p1)-mx(p0),0.05)&&near(mn(p0)-mn(p1),0.05),'poche +0,1 : parois à 0,05 plus loin (vu '+(mx(p1)-mx(p0)).toFixed(4)+')');",
    // --- 4. contour rectangle (extérieur) : +0,1 → plus gros, outil 0,05 plus loin
    "const ctr=()=>({id:'c1',type:'contour',x0:-15,y0:-15,x1:15,y1:15,ztop:0,zbot:-5,ap:5,toolId:'T1',radial:0,axial:0});",
    "J=mk([ctr()]);const c0=xs(faoOpMoves(J.ops[0],J));J=mk([ctr()]);J.ops[0].coteCor=0.1;const c1=xs(faoOpMoves(J.ops[0],J));",
    "att(near(mx(c1)-mx(c0),0.05),'contour rectangle +0,1 : outil 0,05 plus loin de la pièce (vu '+(mx(c1)-mx(c0)).toFixed(4)+')');",
    // --- 5. contour sur arêtes : extérieur plus gros, intérieur plus grand
    "const LOOP=[[-15,-15],[15,-15],[15,15],[-15,15],[-15,-15]];",
    "const prf=s=>({id:'c2',type:'contour',strat:'profil',toolId:'T1',limit:{mode:'chain',loop:LOOP,closed:true,nEdges:4},cside:s,ztop:0,zbot:-5,ap:5,ae:2,nR:1,fin:0,sens:'avalant',overlap:1,sautVide:false,radial:0,axial:0});",
    "const run=(s,c)=>{const j=mk([prf(s)]);if(c)j.ops[0].coteCor=c;return xs(faoOpMoves(j.ops[0],j));};",
    "const e0=run('ext'),e1=run('ext',0.1),i0=run('int'),i1=run('int',0.1);",
    "att(e0.length&&near(mx(e1)-mx(e0),0.05),'profil extérieur +0,1 : outil 0,05 plus loin (vu '+(mx(e1)-mx(e0)).toFixed(4)+')');",
    "att(i0.length&&near(mx(i1)-mx(i0),0.05),'profil intérieur +0,1 : poche plus grande, outil 0,05 plus près de la paroi (vu '+(mx(i1)-mx(i0)).toFixed(4)+')');",
    "const em=run('ext',-0.1);att(near(mx(em)-mx(e0),-0.05),'profil extérieur −0,1 : pièce plus petite');",
    // --- 6. où le réglage existe
    "const t1={kind:'flat',d:8},t2={kind:'drill',d:6};",
    "att(faoCoteCorOk(hel(),t1)&&faoCoteCorOk(poc(),t1)&&faoCoteCorOk(ctr(),t1)&&faoCoteCorOk(prf('ext'),t1),'réglage présent : alésage fraisé, poche, contours');",
    "att(!faoCoteCorOk({type:'drill',cycle:'drill'},t2)&&!faoCoteCorOk({type:'facing'},t1)&&!faoCoteCorOk({type:'rough3d'},t1),'absent : perçage au foret, surfaçage, ébauche 3D');",
    // --- 7. fiche : champ et résumé
    "const find=function(n,f){if(f(n))return n;const c=n.children||[];for(let i=0;i<c.length;i++){const r=find(c[i],f);if(r)return r;}return null;};",
    "const txt=function(n){let s=n.textContent||'';(n.children||[]).forEach(c=>{s+=' '+txt(c);});return s;};",
    "J=mk([hel()]);J.ops[0].coteCor=0.02;const box=faoOpToolSection(J,J.ops[0]);",
    "att(find(box,n=>n.title&&/Correction de la cote mesurée/.test(n.title)),'fiche : champ Correction cote');",
    "att(/cote \\+0\\.02 au Ø · paroi déplacée de 0\\.01 \\(dernière hélice\\)/.test(txt(box)),'fiche : résumé (vu '+txt(box).slice(0,200)+')');",
    // --- 8. fichier relu : valeur gardée, 0 retiré ; clé de parcours
    "const k0=JSON.stringify(faoOpSig(hel())),h5=hel();h5.coteCor=0.02;att(JSON.stringify(faoOpSig(h5))!==k0,'clé de parcours : correction comprise');",
    // --- 9. V1.3.20 : Correction Ø de l'opération (fraise vue plus grosse) sur l'alésage en hélice
    "J=mk([hel()]);O=J.ops[0];O.dCor=0.02;rs=arcR(faoOpMoves(O,J));",
    "att(rs.some(r=>near(r,2.49)),'Correction Ø +0,02 : fraise vue Ø8,02, hélice au rayon 2,49');",
    "O.helixComp='control';const L9=faoPost(J).code.split(String.fromCharCode(10));",
    "const g9=L9.filter(l=>/ G3 /.test(' '+l.replace(/^N[0-9]+ /,''))&&Math.abs(Math.hypot(W(l,'I'),W(l,'J'))-6.49)<2e-3);",
    "att(g9.length>4,'Correction Ø +0,02 + correcteur Machine : programme au rayon 6,49 (Ø12,98), '+g9.length+' arcs');",
    "O.helixComp='wear';const L9w=faoPost(J).code.split(String.fromCharCode(10));",
    "att(L9w.some(l=>/ G3 /.test(' '+l.replace(/^N[0-9]+ /,''))&&Math.abs(Math.hypot(W(l,'I'),W(l,'J'))-2.49)<2e-3),'Correction Ø + correcteur Usure : centre outil au rayon 2,49');",
    "const dd9=document.createElement('div');faoDrillSections(J,O,dd9);",
    "att(find(dd9,n=>n.title&&/Correction du Ø de la fraise pour CETTE opération/.test(n.title)),'fiche de l’alésage : Correction Ø à côté du Correcteur');",
    "if(ATT.length){p('');p('ECHECS ('+ATT.length+') :');ATT.forEach(m=>p('  x '+m));}",
    "else p('TOUT EST CONFORME ('+nOK+')');",
    "return P.join(String.fromCharCode(10));"
  ].join('\n');
  const r=await vm.runInContext('(async()=>{'+R+'})()',ctx,{filename:'fao_correction_cote.js'});
  console.log(r);
  process.exit(/ECHECS|  x /.test(r)?1:0);
})().catch(e=>{console.error('ECHEC',String((e&&e.message)||e).slice(0,500));process.exit(1);});
