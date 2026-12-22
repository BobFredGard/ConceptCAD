// FAO — V1.35.11 : onglets Finition, cases « Ébauche uniquement » / « Finition uniquement » (Fred, 22/12 :
// « l'une annule l'autre », « aucune des 2 cases cochée, l'ébauche se fait puis la finition », « le M1 est
// toujours actif »).
//  1. Contour, même fraise : aucune case = ébauche puis tour de finition, séparés par un arrêt optionnel M1
//     (remontée, arrosage et broche coupés puis relancés) ; ébauche seule = pas de tour à la cote, pas de M1 ;
//     finition seule = le seul tour à la cote, à pleine hauteur ;
//  2. la fiche : deux cases, l'une décoche l'autre ;
//  3. Contour, autre fraise : l'une des deux opérations sort de la séquence, sans rien régénérer ; M1 avant le
//     changement d'outil quand les deux se font ;
//  4. contrôle de cote : pas de M1 en double ; ébauche seule : ni arrêt ni variable ;
//  5. Ébauche 3D : fraise de finition (même fraise ou non), ébauche seule sans « Finir parois » ;
//  6. Trochoïdal (calcul direct) : boucles seules, finition seule, repère de la finition à part.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};window.confirm=function(){return true;};',ctx);
  const r=vm.runInContext(`(function(){
    const P=[]; const A=(ok,m)=>P.push((ok?'OK   ':'ECHEC')+' : '+m);
    const mkBox=function(x0,x1,y0,y1,z0,z1){return {v:[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],t:[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[2,3,7],[2,7,6],[0,4,7],[0,7,3],[1,2,6],[1,6,5]]};};
    const merge=function(){const o={v:[],t:[]};for(let a=0;a<arguments.length;a++){const B=arguments[a],off=o.v.length;o.v=o.v.concat(B.v);o.t=o.t.concat(B.t.map(function(t){return [t[0]+off,t[1]+off,t[2]+off];}));}return o;};
    const BOSS=merge(mkBox(0,100,0,60,0,5),mkBox(30,70,20,40,5,20));
    const loopB=[[30,20],[70,20],[70,40],[30,40],[30,20]];
    const keepAM=faoActiveMesh;faoActiveMesh=function(){return {mesh:BOSS,box:{x0:0,y0:0,x1:100,y1:60}};};
    const arr=[];BOSS.t.forEach(function(t){t.forEach(function(k){arr.push(BOSS.v[k][0],BOSS.v[k][1],BOSS.v[k][2]);});});
    bodies.length=0;
    bodies.push({id:'b1',kind:'import',visible:true,mesh:{visible:true,matrixWorld:null,geometry:{attributes:{position:{array:Float32Array.from(arr),count:arr.length/3}},index:null}}});
    try{
      const s=faoDefaultSetup();s.name='SEUL';s.machine='siemens630';
      s.stock={x0:0,y0:0,z0:0,x1:100,y1:60,z1:20};
      s.tools=[{id:'T1',num:1,name:'D6',kind:'flat',d:6,cornerR:0,flutes:3,vc:250,fz:0.04},
               {id:'T2',num:2,name:'D4',kind:'flat',d:4,cornerR:0,flutes:3,vc:250,fz:0.03}];
      const c=faoOpDefaults('contour');c.id='c1';c.on=true;c.toolId='T1';
      c.limit={mode:'chain',loop:loopB,closed:true,nEdges:4,tangent:true,side:'center',extra:0};
      c.ztop=20;c.zbot=5;c.ap=6;c.nR=1;c.fin=0.2;c.radial=0;c.axial=0;
      s.ops=[c];doc.fao={setups:[s],activeSetupId:s.id};faoSanitiseOps(s);
      const mv=function(op){op.stale=false;return faoOpMoves(op,s);};
      const dRect=function(x,y){const dx=Math.max(30-x,0,x-70),dy=Math.max(20-y,0,y-40);return Math.hypot(dx,dy);};
      const jeu=function(L,D){let b=1/0;L.forEach(function(m){if(!m.r&&!m.ent)b=Math.min(b,dRect(m.x,m.y)-D/2);});return b;};
      const zs=function(L){const o=[];L.forEach(function(m){if(!m.r&&!m.ent&&o.indexOf(+m.z.toFixed(3))<0)o.push(+m.z.toFixed(3));});return o;};
      const lignes=function(){return faoPost(s).code.split('\\n');};
      // --- 1. même fraise
      const mT=mv(c),nT=mT.filter(function(m){return !m.r;}).length;
      A(Math.abs(jeu(mT,6))<0.005&&mT.some(function(m){return m.fi;}),'aucune case : ébauche puis finition, à la cote ('+jeu(mT,6).toFixed(3)+')');
      A(mT.filter(function(m){return m.fi;}).every(function(m){return !m.r;})&&Math.abs(jeu(mT.filter(function(m){return !m.fi;}),6)-0.2)<0.005,'le tour de finition est repéré, lui seul va à la cote');
      let G=lignes();
      const iM1=G.indexOf('M1'),iM5=G.lastIndexOf('M5',iM1);
      A(iM1>0&&G.indexOf('M1',iM1+1)<0&&G.indexOf('M0')<0,'programme : un seul M1, aucun M0 ('+iM1+')');
      A(iM5===iM1-1&&/^G0 Z/.test(G.slice(iM5-3,iM5).join('|').split('|').find(function(l){return /^G0 Z/.test(l);})||''),'M1 : remontée, broche arrêtée juste avant ('+G.slice(iM1-4,iM1+3).join(' / ')+')');
      A(/^S\\d+ M3$/.test(G[iM1+1]),'M1 : broche relancée juste après ('+G[iM1+1]+')');
      A(G.slice(iM1+1).some(function(l){return /^G1 /.test(l);}),'M1 : la finition suit');
      const kT=faoOpSig?JSON.stringify(faoOpSig(c,s)):'';
      c.seul='eb';faoSanitiseOps(s);
      const mE=mv(c);
      A(Math.abs(jeu(mE,6)-0.2)<0.005&&!mE.some(function(m){return m.fi;}),'ébauche uniquement : reste la surépaisseur ('+jeu(mE,6).toFixed(3)+'), aucun tour de finition');
      G=lignes();A(G.indexOf('M1')<0,'ébauche uniquement : pas de M1');
      A(JSON.stringify(faoOpSig(c,s))!==kT,'même fraise : la case régénère le parcours');
      c.seul='fin';faoSanitiseOps(s);
      const mF=mv(c);
      A(Math.abs(jeu(mF,6))<0.005&&zs(mF).length===1&&zs(mF)[0]===5,'finition uniquement : un seul tour, au fond, à la cote ('+jeu(mF,6).toFixed(3)+', Z '+zs(mF).join(' ')+')');
      A(mF.filter(function(m){return !m.r;}).length<nT,'finition uniquement : moins de mouvements que le tout');
      G=lignes();A(G.indexOf('M1')<0,'finition uniquement : pas de M1');
      // --- 2. la fiche
      const all=function(root){const out=[];(function w(n){out.push(n);(n.children||[]).forEach(w);})(root);return out;};
      const fiche=function(op){return faoOpCardElement(s,op,s.ops.indexOf(op));};
      const cases=function(op){const L=all(fiche(op)).filter(function(n){return n.tagName==='INPUT'&&n.type==='radio';});
        const q=function(re){return L.find(function(n){return re.test(n.title||'');});};
        return {tout:q(/puis la finition/),eb:q(/ne fait que l’ébauche/),fin:q(/ne fait que la finition/)};};
      let K=cases(c);
      A(!!K.eb&&!!K.fin&&!K.eb.checked&&K.fin.checked,'fiche du contour : trois choix, « Finition seule » coché');
      K.eb.checked=true;K.eb.onchange();K=cases(c);
      A(c.seul==='eb'&&K.eb.checked&&!K.fin.checked,'« Ébauche seule » : un seul choix à la fois');
      K.tout.checked=true;K.tout.onchange();K=cases(c);
      A(c.seul===undefined&&K.tout.checked&&!K.eb.checked&&!K.fin.checked,'« Ébauche puis finition » : réglage par défaut');
      // --- 3. autre fraise
      c.finTool='T2';faoSanitiseOps(s);
      const L=s.ops.find(function(o){return o.finDe==='c1';});
      A(!!L&&L.toolId==='T2','autre fraise : opération liée');
      mv(c);mv(L);
      const k0=JSON.stringify(faoOpSig(c,s)),kL0=JSON.stringify(faoOpSig(L,s));
      const seq=function(){return faoOpsSeq(s).map(function(E){return E.op.id;}).join(',');};
      A(seq()==='c1,'+L.id,'aucune case : les deux opérations ('+seq()+')');
      G=lignes();
      const jM1=G.indexOf('M1'),jT=G.findIndex(function(l,i){return i>jM1&&/^T/.test(l);});
      A(jM1>0&&G.indexOf('M1',jM1+1)<0&&G[jM1-1]==='M5'&&jT>jM1,'autre fraise : M1 avant le changement d’outil ('+G.slice(jM1-2,jM1+3).join(' / ')+')');
      c.seul='eb';faoSanitiseOps(s);
      A(seq()==='c1','ébauche uniquement : la finition liée sort du programme ('+seq()+')');
      A(JSON.stringify(faoOpSig(c,s))===k0&&JSON.stringify(faoOpSig(L,s))===kL0&&!L.seul,'autre fraise : rien à régénérer, la liée ne reçoit pas la case');
      G=lignes();A(G.indexOf('M1')<0&&!G.some(function(l){return /^T2\\b/.test(l)||/"?D4"?/.test(l)&&/^T/.test(l);}),'ébauche uniquement : ni M1 ni fraise de finition');
      c.seul='fin';faoSanitiseOps(s);
      A(seq()===L.id,'finition uniquement : l’ébauche sort du programme ('+seq()+')');
      G=lignes();A(G.indexOf('M1')<0&&G.some(function(l){return /^G1 /.test(l);}),'finition uniquement : pas de M1, la finition est écrite');
      // --- 4. contrôle de cote
      delete c.seul;delete c.finTool;c.ctrl=true;c.ctrlVar=1;faoSanitiseOps(s);mv(c);
      G=lignes();
      A(G.filter(function(l){return l==='M1';}).length===1&&G.some(function(l){return /R50/.test(l);}),'contrôle de cote : un seul M1, celui de la mesure');
      c.seul='eb';faoSanitiseOps(s);mv(c);
      const pe=faoPost(s);
      A(!/R50|M1\\b|M0\\b/.test(pe.code)&&pe.warns.length===0,'contrôle + ébauche uniquement : ni arrêt ni variable ('+pe.warns.join(' | ')+')');
      c.seul='fin';faoSanitiseOps(s);const mC=mv(c);
      A(mC.some(function(m){return m.ctl===1;})&&mC.some(function(m){return Math.abs(m.ctl)===2;})&&/R50/.test(faoPost(s).code),'contrôle + finition uniquement : passe de mesure, arrêt, dernière passe');
      // --- 5. Ébauche 3D
      const e=faoOpDefaults('rough3d');e.id='e1';e.on=true;e.toolId='T1';e.ztop=20;e.zbot=5;e.ap=5;e.radial=0.3;e.axial=0;e.finTool='T2';
      s.ops=[e];faoSanitiseOps(s);
      const E2=s.ops.find(function(o){return o.finDe==='e1';});
      A(!!E2,'ébauche 3D : finition liée');
      A(seq()==='e1,'+E2.id,'ébauche 3D, aucune case : les deux');
      e.seul='eb';faoSanitiseOps(s);A(seq()==='e1','ébauche 3D, ébauche uniquement ('+seq()+')');
      e.seul='fin';faoSanitiseOps(s);A(seq()===E2.id,'ébauche 3D, finition uniquement ('+seq()+')');
      delete e.seul;e.finTool='T1';faoSanitiseOps(s);
      const E3=s.ops.find(function(o){return o.finDe==='e1';});
      A(!!E3&&E3.toolId==='T1','ébauche 3D : la fraise de finition peut être la même');
      mv(e);mv(E3);G=lignes();
      A(G.filter(function(l){return l==='M1';}).length===1&&G[G.indexOf('M1')-1]==='M5'&&/^S\\d+ M3$/.test(G[G.indexOf('M1')+1]),'ébauche 3D, même fraise : M1 entre les deux, broche arrêtée puis relancée');
      delete e.finTool;e.finitParois=true;e.finitN=1;faoSanitiseOps(s);
      const cut=function(L){return L.filter(function(m){return !m.r;}).length;};
      const a1=cut(mv(e));e.seul='eb';faoSanitiseOps(s);const a2=cut(mv(e));
      A(a2>0&&a2<a1,'ébauche 3D, « Finir parois » + ébauche uniquement : la finition des parois est retirée ('+a2+' < '+a1+')');
      e.seul='fin';faoSanitiseOps(s);A(seq()==='e1','réglage d’avant, « finition uniquement » ne retire rien');
      delete e.seul;K=cases(e);K.fin.checked=true;K.fin.onchange();faoSanitiseOps(s);
      const E4=s.ops.find(function(o){return o.finDe==='e1';});
      A(!!E4&&e.finMeme===true&&!e.finitParois&&E4.toolId==='T1'&&seq()===E4.id,'réglage d’avant : « Finition seule » passe à la nouvelle manière et ne garde que la finition ('+seq()+')');
      // --- 6. Trochoïdal, calcul direct
      const box=function(x0,y0,z0,x1,y1,z1){return new occt.BRepPrimAPI_MakeBox_3(new occt.gp_Pnt_3(x0,y0,z0),new occt.gp_Pnt_3(x1,y1,z1)).Shape();};
      const cu=new occt.BRepAlgoAPI_Cut_3(box(0,0,0,80,40,20),box(15,5,10,65,35,21));cu.Build();const S=cu.Shape();
      const PK=merge(mkBox(0,80,0,40,0,10),mkBox(0,15,0,40,10,20),mkBox(65,80,0,40,10,20),mkBox(15,65,0,5,10,20),mkBox(15,65,35,40,10,20));
      const run=function(cfg,extra){return faoGenTroch(PK,Object.assign({toolD:8,secu:30,ztop:20,zbot:10,radial:0,axial:0,loop:[[15,5],[65,5],[65,35],[15,35]],side:'center',extra:0,frame:null,
        shapes:[S],stockBox:{x0:0,y0:0,z0:0,x1:80,y1:40,z1:20},cfg:faoTrCfg(cfg||{},8,10)},extra||{}));};
      const boucles=function(L){return L.filter(function(m){return m.arc&&m.arc.troch;}).length;};
      const T0=run({trFond:0.1}),T1=run({trFond:0.1},{finAutre:true}),T2=run({trFond:0.1},{finSeul:true,eb:{D:8,radial:0,pas:faoTrCfg({trFond:0.1},8,10).pas,fin:faoTrCfg({trFond:0.1},8,10).fin}});
      const fi0=T0.filter(function(m){return m.fi;}).length;
      A(boucles(T0)>0&&fi0>0&&T0.findIndex(function(m){return m.fi;})>T0.reduce(function(a,m,i){return (m.arc&&m.arc.troch)?i:a;},-1),'trochoïdal, tout : boucles puis finition repérée ('+boucles(T0)+' boucles, '+fi0+' mouvements de finition)');
      A(boucles(T1)===boucles(T0)&&!T1.some(function(m){return m.fi;})&&cut(T1)<cut(T0),'trochoïdal, ébauche uniquement : les boucles seules');
      A(boucles(T2)===0&&cut(T2)>0&&!T2.some(function(m){return m.fi;})&&T2.some(function(m){return !m.r&&Math.abs(m.z-10)<1e-6;}),'trochoïdal, finition uniquement : aucune boucle, la finition va au fond');
      A(!run({}).some(function(m){return m.fi;}),'trochoïdal, finition niveau par niveau : aucun repère (pas d’arrêt au milieu)');
      const tr=faoOpDefaults('troch');tr.id='t1';tr.toolId='T1';tr.finTool='T2';s.ops=[tr];faoSanitiseOps(s);
      const TL=s.ops.find(function(o){return o.finDe==='t1';});
      tr.seul='fin';faoSanitiseOps(s);
      A(!!TL&&seq()===TL.id&&!TL.seul,'trochoïdal, autre fraise, finition uniquement : seule la liée reste ('+seq()+')');
      tr.seul='n’importe quoi';faoSanitiseOps(s);A(tr.seul===undefined,'valeur inconnue : retirée');
    }catch(err){P.push('ECHEC : exception '+(err&&err.stack||err));}
    faoActiveMesh=keepAM;
    return P;
  })()`,ctx);
  let bad=0;r.forEach(function(l){if(/^ECHEC/.test(l))bad++;console.log(l);});
  console.log(bad?('\n'+bad+' ECHEC(S)'):('\nTOUT OK ('+r.length+')'));
  process.exit(bad?1:0);
})();
