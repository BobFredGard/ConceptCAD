// FAO — V1.5.4 : Finition, trajectoire « Parois » (Fred, 04/12 : « elle peut être complète ou
// juste finir les manques […] faire les contours complets et les finitions des finitions (plus
// petits rayons) » ; « définir des paliers, 1 = 1 passe, 2 = 2 passes, toujours en Z »).
// (1) contours complets à la cote, un palier ; (2) 2 paliers en Z ; (3) seulement les manques :
// la petite fraise ne repasse qu'aux coins laissés par la plus grosse ; (4) fiche ; (5) la
// finition de l'ébauche a aussi ses paliers.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const out=vm.runInContext(`(function(){
    const P=[]; const A=(ok,m)=>P.push((ok?'OK   ':'ECHEC')+' : '+m);
    const V=[[0,0,0],[100,0,0],[100,80,0],[0,80,0],
             [0,0,10],[100,0,10],[100,80,10],[0,80,10],
             [20,20,5],[80,20,5],[80,60,5],[20,60,5],
             [20,20,10],[80,20,10],[80,60,10],[20,60,10],
             [0,20,10],[100,20,10],[100,60,10],[0,60,10]];
    const T=[[0,2,1],[0,3,2],
             [0,1,5],[0,5,4],[2,3,7],[2,7,6],
             [0,4,16],[0,16,19],[0,19,7],[0,7,3],
             [1,2,6],[1,6,18],[1,18,17],[1,17,5],
             [4,5,17],[4,17,13],[4,13,12],[4,12,16],
             [6,7,19],[6,19,15],[6,15,14],[6,14,18],
             [16,12,15],[16,15,19],[13,17,18],[13,18,14],
             [8,9,10],[8,10,11],
             [8,13,9],[8,12,13],[10,15,11],[10,14,15],
             [8,11,15],[8,15,12],[9,13,14],[9,14,10]];
    const PO={v:V,t:T};
    const inP=function(m){ return m.x>20.05&&m.x<79.95&&m.y>20.05&&m.y<59.95; };
    const arr=[];PO.t.forEach(function(t){t.forEach(function(k){arr.push(PO.v[k][0],PO.v[k][1],PO.v[k][2]);});});
    bodies.length=0;
    bodies.push({id:'b1',kind:'import',visible:true,mesh:{visible:true,matrixWorld:null,geometry:{attributes:{position:{array:Float32Array.from(arr),count:arr.length/3}},index:null}}});
    const s=faoDefaultSetup(); s.name='PAR';
    s.stock={x0:0,y0:0,z0:0,x1:100,y1:80,z1:10};
    s.tools=[{id:'T1',num:1,name:'D10',kind:'flat',d:10,cornerR:0,flutes:3,vc:250,fz:0.06},
             {id:'T2',num:2,name:'D6',kind:'flat',d:6,cornerR:0,flutes:3,vc:250,fz:0.04},
             {id:'T3',num:3,name:'D2',kind:'flat',d:2,cornerR:0,flutes:3,vc:250,fz:0.02}];
    const lim={mode:'rect',x0:20,y0:20,x1:80,y1:60};
    const R={id:'r',on:true,toolId:'T1',type:'rough3d',ztop:10,zbot:5,ap:2.5,ae:5,radial:0,axial:0,
      entry:'circ',minipasses:0,mode:'anneaux',sens:'avalant',arrondi:0,limit:lim};
    const G={id:'g',on:true,toolId:'T2',type:'geofinish',traj:'parois',ztop:10,zbot:5,laisse:0,sens:'avalant',entry:'circ',limit:lim};
    s.ops=[R,G];
    doc.fao={setups:[s],activeSetupId:s.id};
    faoRoot();
    const cut=function(op){ return faoOpMoves(op,s).filter(function(m){return !m.r&&inP(m);}); };
    const zsOf=function(L){ const z={}; L.forEach(function(m){ if(!m.ent)z[Math.round(m.z*1000)/1000]=(z[Math.round(m.z*1000)/1000]||0)+1; }); return z; };
    // --- 1. contours complets
    const g1=cut(G);
    const z1=zsOf(g1);
    let mn=1/0,mx=-1/0;g1.forEach(function(m){ if(m.x<mn)mn=m.x; if(m.x>mx)mx=m.x; });
    A(g1.length>0&&Object.keys(z1).length===1&&z1[5]>0,'parois complètes : un tour au fond z=5 ('+JSON.stringify(z1)+')');
    A(mn>=22.99&&mn<=23.01&&mx>=76.99&&mx<=77.01,'parois complètes : au contact x '+mn.toFixed(3)+' … '+mx.toFixed(3)+' (20+3, 80−3)');
    A(g1.filter(function(m){return m.x>35&&m.x<65&&m.y>32&&m.y<48;}).length===0,'parois : rien au milieu du fond');
    // --- 2. paliers
    G.finPaliers=2;
    const z2=zsOf(cut(G));
    A(z2[7.5]>0&&z2[5]>0&&Object.keys(z2).length===2,'2 paliers : passes à 7,5 puis 5 ('+JSON.stringify(z2)+')');
    G.finPaliers=3;
    const z3=Object.keys(zsOf(cut(G))).map(Number).sort();
    A(z3.length===3&&Math.abs(z3[0]-5)<1e-6&&Math.abs(z3[1]-6.667)<0.01&&Math.abs(z3[2]-8.333)<0.01,'3 paliers : '+z3.join(' / '));
    delete G.finPaliers;
    // --- 3. seulement les manques : D2 après D6 (coins vifs : matière laissée par le rayon 3)
    const H={id:'h',on:true,toolId:'T3',type:'geofinish',traj:'parois',ztop:10,zbot:5,laisse:0,sens:'avalant',entry:'circ',limit:lim,brut:'restant'};
    s.ops.push(H); faoRoot();
    const h=cut(H);
    const corner=function(m){ return Math.min(Math.hypot(m.x-20,m.y-20),Math.hypot(m.x-80,m.y-20),Math.hypot(m.x-80,m.y-60),Math.hypot(m.x-20,m.y-60)); };
    const far=h.filter(function(m){return corner(m)>3+faoRestMarge(H)+1.5;}).length;
    let lenH=0;const mvH=faoOpMoves(H,s);for(let i=1;i<mvH.length;i++)if(!mvH[i].r)lenH+=Math.hypot(mvH[i].x-mvH[i-1].x,mvH[i].y-mvH[i-1].y);
    delete H.brut; faoRoot();
    let lenC=0;const mvC=faoOpMoves(H,s);for(let i=1;i<mvC.length;i++)if(!mvC[i].r)lenC+=Math.hypot(mvC[i].x-mvC[i-1].x,mvC[i].y-mvC[i-1].y);
    H.brut='restant'; faoRoot();
    A(h.length>0,'seulement les manques : la D2 passe dans les coins ('+h.length+' points)');
    A(far===0,'seulement les manques : rien loin des coins ('+far+' points)');
    A(lenH<lenC*0.5,'seulement les manques : '+lenH.toFixed(0)+' mm coupés contre '+lenC.toFixed(0)+' en contours complets');
    // --- 4. fiche
    const all=function(root){const o=[];(function w(n){(n.children||[]).forEach(function(c){o.push(c);w(c);});})(root);return o;};
    const txt=function(root){return all(root).map(function(n){return String(n.textContent||'');}).join('|');};
    const cH=faoOpCardElement(s,H,2);
    const tx=txt(cH);
    A(tx.indexOf('Paliers en Z')>=0&&tx.indexOf('Ignorer les trous')>=0&&tx.indexOf('Seulement les manques')>=0,'fiche Parois : paliers, trous, contours complets / seulement les manques');
    A(tx.indexOf('Lissage')<0&&tx.indexOf('Direction')<0,'fiche Parois : sans les réglages des crêtes ni du parallèle');
    const k0=faoOpMovesKey(G,s); G.finPaliers=2; const k1=faoOpMovesKey(G,s); G.finTrous=false; const k2=faoOpMovesKey(G,s); delete G.finPaliers; delete G.finTrous;
    A(k0!==k1&&k1!==k2,'paliers et trous changent le parcours (clé)');
    // --- 5. finition de l'ébauche : paliers aussi
    R.finTool='T2'; R.finPaliers=2; faoRoot();
    const C=s.ops[1];
    A(C&&C.finDe==='r'&&C.finPaliers===2,'finition de l’ébauche : paliers copiés ('+(C&&C.finPaliers)+')');
    const zc=zsOf(cut(C));
    A(zc[7.5]>0&&zc[5]>0,'finition de l’ébauche : 2 paliers ('+JSON.stringify(zc)+')');
    const kR0=faoOpMovesKey(R,s); delete R.finPaliers; const kR1=faoOpMovesKey(R,s);
    A(kR0===kR1,'les paliers ne périment pas l’ébauche elle-même');
    delete R.finTool; faoRoot();
    // --- 6. V1.5.26 (Fred : « Une paroi, c'est vertical ») : poche à flancs en pente (45°) —
    // au fond, la fraise ne touche la pièce qu'à la cote du fond : aucun tour gardé
    const setMesh=function(M){const a=[];M.t.forEach(function(t){t.forEach(function(k){a.push(M.v[k][0],M.v[k][1],M.v[k][2]);});});
      bodies[0]={id:'b1',kind:'import',visible:true,mesh:{visible:true,matrixWorld:null,geometry:{attributes:{position:{array:Float32Array.from(a),count:a.length/3}},index:null}}};};
    const VP=V.map(function(p){return p.slice();});VP[8]=[25,25,5];VP[9]=[75,25,5];VP[10]=[75,55,5];VP[11]=[25,55,5];
    setMesh({v:VP,t:T});
    const gp=cut(G);
    A(gp.length===0,'flancs en pente : aucun tour de paroi ('+gp.length+' points)');
    setMesh(PO);
    A(cut(G).length>0,'flancs verticaux : le tour revient');
    // --- 7. opération « Finition parois » (Fred : « qui reprend exactement ce que fait "Finition de l'ébauche" »)
    const sp=faoAddOpsSpec();
    A(sp.some(function(a){return a[0]==='geofinishpar'&&a[1]==='+ Finition parois';}),'bouton « + Finition parois »');
    const FP=faoOpDefaults('geofinishpar');
    A(FP&&FP.type==='geofinish'&&FP.traj==='parois'&&FP.laisse===0&&FP.entry==='circ'&&FP.sens==='avalant','Finition parois : Finition, trajectoire Parois, à la cote, entrée en arc');
    A(faoOpShortLabel(FP)==='Finition parois','libellé « Finition parois »');
    FP.id='fp';FP.toolId='T2';FP.ztop=10;FP.zbot=5;FP.limit=lim;s.ops=[R,FP];faoRoot();
    const fp0=cut(FP);
    A(fp0.length>0&&fp0.filter(function(m){return m.x>35&&m.x<65&&m.y>32&&m.y<48;}).length===0,'Finition parois : les parois seules');
    const kF0=faoOpMovesKey(FP,s);
    FP.finFond=true;faoRoot();
    A(FP.finFond===true,'« Finir aussi les fonds » gardé');
    A(faoOpMovesKey(FP,s)!==kF0&&cut(FP).filter(function(m){return m.x>35&&m.x<65&&m.y>32&&m.y<48;}).length>0,'« Finir aussi les fonds » : le fond est vidé');
    A(txt(faoOpCardElement(s,FP,1)).indexOf('Finir aussi les fonds')>=0,'fiche : case « Finir aussi les fonds »');
    return P;
  })()`,ctx);
  let ko=0;
  out.forEach(function(l){ console.log('  '+(l.indexOf('OK')===0?'✓':'✗')+' '+l.slice(7)); if(l.indexOf('ECHEC')===0)ko++; });
  if(ko){ console.log('\n'+ko+' ECHEC(S)'); process.exit(1); }
  console.log('\nTOUT EST CONFORME');
})().catch(e=>{console.error('FATAL',e);process.exit(1);});
