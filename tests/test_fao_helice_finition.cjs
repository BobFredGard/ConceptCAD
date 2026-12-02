// FAO — V1.3.18, alésage fraisé en hélice : passe de finition et correcteur d'outil
// (Fred, 02/12 : « Alésage en spirale -> permettre de mettre un correcteur d'outil et une passe
// de finition »). Pur logique (aucun OCCT).
//  - Finition : l'ébauche s'arrête « Finition » mm avant la paroi, une dernière hélice finit au Ø ;
//  - Correcteur : G41 sur une droite dans le vide, arc tangent, hélice, tour au fond, arc de sortie,
//    G40 vers le centre. « Usure » : centre outil programmé ; « Machine » : Ø du trou programmé.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=[
    "const P=[];const p=s=>P.push(String(s));",
    "const ATT=[];let nOK=0;const att=(ok,msg)=>{if(!ok)ATT.push(msg);else nOK++;};",
    "const lignes=c=>c.split(String.fromCharCode(10)).map(l=>l.replace(/^N[0-9]+ /,''));",
    "const mk=function(mach){const j=faoDefaultJob();j.name='Hel';j.machine=mach||'fagor8065';j.stock={x0:-20,y0:-20,z0:-20,x1:20,y1:20,z1:0};",
    "  j.tools=[{id:'T3',num:3,name:'D8',kind:'flat',d:8,cornerR:0,flutes:4,vc:200,fz:0.03}];",
    "  j.ops=[{id:'d1',type:'drill',cycle:'helix',src:'model',toolId:'T3',holeSel:[{d:13,z:0}],",
    "    holes:[{x:0,y:0,d:13,ztop:0,zbot:-8,zSurf:0,through:false,tipAng:0,chD:0}],depthMode:'full',ztop:1,zbot:-8,helixP:2,radial:0}];return j;};",
    "const rad=m=>Math.hypot(m.x,m.y);",
    "const cuts=mv=>mv.filter(m=>!m.r);",
    "const W=(l,k)=>{const m=new RegExp(' '+k+'(-?[0-9.]+)').exec(l||'');return m?+m[1]:NaN;};",
    "const at=(l,J,x,y,z)=>{const O=faoOriginPoint(J);return Math.abs(W(l,'X')+O[0]-x)<2e-3&&Math.abs(W(l,'Y')+O[1]-y)<2e-3&&Math.abs(W(l,'Z')+O[2]-z)<2e-3;};",
    "const ij=(l,i,j)=>Math.abs(W(l,'I')-i)<2e-3&&Math.abs(W(l,'J')-j)<2e-3;",
    // --- 1. sans réglage : parcours inchangé (un seul anneau R 2,5, aucun G41)
    "const J0=mk(),O0=J0.ops[0],M0=faoOpMoves(O0,J0);",
    "att(cuts(M0).filter(m=>m.arc).every(m=>Math.abs(Math.hypot(m.arc.i,m.arc.j)-2.5)<1e-6),'sans finition : arcs au rayon 2,5');",
    "att(!M0.some(m=>m.cmp||m.pgd||m.pgk),'sans réglage : aucun correcteur');",
    "const c0=faoPost(J0).code;att(!/G4[12]/.test(c0),'sans réglage : programme sans G41 / G42');",
    // --- 2. finition 0,2 : ébauche à 2,3, finition à 2,5, entrée et sortie tangentes
    "const J1=mk(),O1=J1.ops[0];O1.helixFin=0.2;const M1=faoOpMoves(O1,J1);",
    "const arcR=cuts(M1).filter(m=>m.arc).map(m=>Math.hypot(m.arc.i,m.arc.j));",
    "att(arcR.some(r=>Math.abs(r-2.3)<1e-6),'finition 0,2 : ébauche au rayon 2,3');",
    "att(arcR.some(r=>Math.abs(r-2.5)<1e-6),'finition 0,2 : finition au rayon 2,5');",
    "att(arcR.some(r=>Math.abs(r-1.25)<1e-6),'finition : arcs d’entrée / sortie de rayon 1,25 (R/2)');",
    "att(cuts(M1).every(m=>rad(m)<=2.5+1e-6),'rien au-delà du rayon 2,5 (paroi Ø13 pour fraise Ø8)');",
    "att(Math.min.apply(null,cuts(M1).map(m=>m.z))>=-8-1e-6,'rien sous le fond −8');",
    "att(M1[M1.length-1].r===1&&M1[M1.length-1].z>=2-1e-6,'finition : remontée finale au-dessus du trou');",
    "const c1=faoPost(J1).code;att(!/G4[12]/.test(c1),'finition sans correcteur : pas de G41');",
    // --- 3. correcteur Usure : G41 / G40, coordonnées = centre outil
    "const J2=mk(),O2=J2.ops[0];O2.helixComp='wear';const M2=faoOpMoves(O2,J2);",
    "const arc2=cuts(M2).filter(m=>m.arc).map(m=>Math.hypot(m.arc.i,m.arc.j));",
    "att(!arc2.some(r=>Math.abs(r-2.3)<1e-6)&&arc2.some(r=>Math.abs(r-2.5)<1e-6),'usure sans finition : une seule hélice au rayon 2,5 (l’anneau extérieur devient la finition)');",
    "const L2=lignes(faoPost(J2).code);",
    "const i41=L2.findIndex(l=>/^G41 G1 /.test(l)),i40=L2.findIndex(l=>/^G40 G1 /.test(l));",
    "att(i41>0&&i40>i41,'usure : G41 G1 puis G40 G1 (vu '+i41+' / '+i40+')');",
    "att(at(L2[i41],J2,1.25,-1.25,0.5),'usure : G41 vers le départ de l’arc d’entrée, dans le vide (vu '+L2[i41]+')');",
    "att(/^G3 /.test(L2[i41+1])&&at(L2[i41+1],J2,2.5,0,0.5)&&ij(L2[i41+1],0,1.25),'usure : arc d’entrée tangent G3 (vu '+L2[i41+1]+')');",
    "att(at(L2[i40],J2,0,0,-8),'usure : G40 vers le centre au fond (vu '+L2[i40]+')');",
    "att(L2.slice(i41+1,i40).every(l=>/^G3 /.test(l)),'usure : rien que des G3 entre G41 et G40');",
    "att(/^G0 /.test(L2[i40+1]),'usure : remontée en rapide après le G40');",
    // --- 4. correcteur Machine : coordonnées au Ø du trou (rayon 6,5), aperçu au centre outil
    "const J3=mk(),O3=J3.ops[0];O3.helixComp='control';O3.helixFin=0.1;const M3=faoOpMoves(O3,J3);",
    "att(cuts(M3).every(m=>rad(m)<=2.5+1e-6),'machine : aperçu / simulation au centre outil (rayon ≤ 2,5)');",
    "const L3=lignes(faoPost(J3).code);",
    "const j41=L3.findIndex(l=>/^G41 G1 /.test(l)),j40=L3.findIndex(l=>/^G40 G1 /.test(l));",
    "att(j41>0&&at(L3[j41],J3,1.25,-5.25,0.5),'machine : G41 vers (1,25 ; −5,25) = arc d’entrée au Ø du trou (vu '+L3[j41]+')');",
    "att(/^G3 /.test(L3[j41+1])&&at(L3[j41+1],J3,6.5,0,0.5)&&ij(L3[j41+1],0,5.25),'machine : arc d’entrée programmé R 5,25 jusqu’à la paroi X6,5 (vu '+L3[j41+1]+')');",
    "const g3=L3.slice(j41+2,j40-1);",
    "const O3p=faoOriginPoint(J3);att(g3.length>4&&g3.every(l=>/^G3 /.test(l)&&Math.abs(Math.hypot(W(l,'X')+O3p[0],W(l,'Y')+O3p[1])-6.5)<2e-3&&Math.abs(Math.hypot(W(l,'I'),W(l,'J'))-6.5)<2e-3),'machine : hélice et tour au fond programmés au rayon 6,5 (Ø13)');",
    "att(/^G3 /.test(L3[j40-1])&&Math.abs(Math.hypot(W(L3[j40-1],'I'),W(L3[j40-1],'J'))-5.25)<2e-3&&Math.abs(Math.hypot(W(L3[j40-1],'X')+O3p[0],W(L3[j40-1],'Y')+O3p[1])-Math.hypot(1.25,5.25))<2e-3,'machine : arc de sortie tangent R 5,25 (vu '+L3[j40-1]+')');",
    "att(at(L3[j40],J3,0,0,-8),'machine : G40 au centre');",
    // --- 5. Siemens : mêmes mots
    "const J4=mk('siemens630'),O4=J4.ops[0];O4.helixComp='wear';const c4=faoPost(J4).code;",
    "att(/\\nG41 G1 /.test(c4)&&/\\nG40 G1 /.test(c4),'Siemens : G41 / G40 écrits');",
    // --- 6. répétition en miroir : G41 devient G42 (sens inversé)
    "const mvX=faoXfMoves(M3,{a:-1,b:0,c:0,d:1,tx:0,ty:0,mir:true});",
    "att(mvX.some(m=>m.cmp==='G42')&&!mvX.some(m=>m.cmp==='G41'),'miroir : G41 → G42');",
    "const dX=mvX.find(m=>m.pgd);att(dX&&Math.abs(dX.pgd[1]+4)<1e-9,'miroir : écart programmé recopié');",
    // --- 7. fiche : champs Finition et Correcteur, résumé
    "const find=function(n,f){if(f(n))return n;const c=n.children||[];for(let i=0;i<c.length;i++){const r=find(c[i],f);if(r)return r;}return null;};",
    "const txt=function(n){let s=n.textContent||'';(n.children||[]).forEach(c=>{s+=' '+txt(c);});return s;};",
    "const dd=document.createElement('div');faoDrillSections(J3,O3,dd);",
    "att(find(dd,n=>n.title&&/Passe de finition/.test(n.title)),'fiche : champ Finition');",
    "att(find(dd,n=>n.title&&/Correcteur d’outil de la dernière hélice/.test(n.title)),'fiche : choix du Correcteur');",
    "att(/finition 0\\.1 au rayon/.test(txt(dd))&&/G41 au Ø du trou/.test(txt(dd)),'fiche : résumé finition + G41 (vu '+txt(dd).slice(0,300)+')');",
    // --- 8. la clé de parcours suit les nouveaux réglages
    "const k0=JSON.stringify(faoOpSig(mk().ops[0])),o5=mk().ops[0];o5.helixFin=0.1;att(JSON.stringify(faoOpSig(o5))!==k0,'clé de parcours : Finition comprise');",
    "if(ATT.length){p('');p('ECHECS ('+ATT.length+') :');ATT.forEach(m=>p('  x '+m));}",
    "else p('TOUT EST CONFORME ('+nOK+')');",
    "return P.join(String.fromCharCode(10));"
  ].join('\n');
  const r=await vm.runInContext('(async()=>{'+R+'})()',ctx,{filename:'fao_helice_finition.js'});
  console.log(r);
  process.exit(/ECHECS|  x /.test(r)?1:0);
})().catch(e=>{console.error('ECHEC',String((e&&e.message)||e).slice(0,500));process.exit(1);});
