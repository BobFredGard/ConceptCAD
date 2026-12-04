// FAO — V1.5.1 : Ébauche 3D + FRAISE DE FINITION (Fred, 04/12 : « ajouter une fraise de
// finition et faire la finition après la 1ère partie […] en une seule passe autour des parois
// et fond si nécessaire, ou que les parois si le fond a été usiné à 0 »).
// (1) générateur o.finSeul : un tour des parois au fond, rien au milieu ; fond vidé si finFond ;
// (2) faoFinSync : opération liée juste après l'ébauche, outil de finition, laisse 0, suivie ;
// (3) fiches : choix de la fraise dans l'ébauche, fiche de la liée ; séquence = 2 outils.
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
    // poche 20..80 × 20..60, fond 5, dessus 10
    const BX={x0:-5,y0:-5,x1:105,y1:85};
    const inP=function(m){ return m.x>20.05&&m.x<79.95&&m.y>20.05&&m.y<59.95; };
    const mid=function(m){ return m.x>35&&m.x<65&&m.y>32&&m.y<48; };
    const gen=function(zbot,extra){
      const o={ap:1.5,ae:2,toolD:6,radial:0,axial:0,secu:20,mode:'anneaux',sens:'avalant',entry:'circ'};
      if(extra)for(const k in extra)o[k]=extra[k];
      return faoGenRough3D(PO,BX,10,zbot,o).filter(function(m){return !m.r;});
    };
    // --- 1. parois seules (fond usiné à 0 par l'ébauche)
    const c1=gen(5,{finSeul:true});
    const p1=c1.filter(inP);
    const zs1={};p1.forEach(function(m){ if(m.ent)return; zs1[Math.round(m.z*1000)/1000]=1; });
    const k1=Object.keys(zs1).map(Number);
    A(p1.length>0,'finition seule : passe dans la poche ('+p1.length+' points)');
    A(k1.length===1&&k1[0]===5,'parois seules : une seule cote, au fond (cotes '+k1.join(',')+')');
    A(p1.filter(mid).length===0,'parois seules : rien au milieu du fond ('+p1.filter(mid).length+' points)');
    let mnx=1/0;p1.forEach(function(m){ if(Math.abs(m.z-5)<1e-6&&m.x<mnx)mnx=m.x; });
    A(mnx>=22.99&&mnx<=23.01,'parois seules : contact exact x='+mnx.toFixed(3)+' (20 + 3)');
    const ref=gen(5,null).filter(inP);
    A(p1.length<ref.length/3,'bien moins de passes qu’une ébauche ('+p1.length+' contre '+ref.length+')');
    // --- 2. fond laissé par l'ébauche : le fond est vidé à sa cote
    const c2=gen(5,{finSeul:true,finFond:true}).filter(inP);
    A(c2.filter(function(m){return mid(m)&&Math.abs(m.z-5)<1e-6;}).length>0,'fond laissé : fond vidé à z=5 ('+c2.filter(mid).length+' points au milieu)');
    let mn2=1/0;c2.forEach(function(m){ if(Math.abs(m.z-5)<1e-6&&m.x<mn2)mn2=m.x; });
    A(mn2>=22.99&&mn2<=23.01,'fond laissé : dernière passe au contact des parois x='+mn2.toFixed(3));
    const hz=c2.filter(function(m){return !m.ent&&m.z>5+1e-6;}).length;
    A(hz<=2,'fond laissé : rien d’usiné au-dessus du fond dans la poche (hors départ de descente : '+hz+')');
    // --- 3. liaison avec l'ébauche (faoFinSync)
    const us=faoSetup();
    us.tools.push({id:'TF',num:7,name:'Finition D6',kind:'flat',d:6,cornerR:0,flutes:3,vc:250,fz:0.04});
    const T1=us.tools[0].id;
    const E={id:'eb1',on:true,toolId:T1,type:'rough3d',ztop:10,zbot:0,ap:1.5,ae:2,radial:0.5,axial:0.5,
      minipasses:2,finitParois:true,finitN:1,finitProf:1,arrondi:1,brut:'restant',limit:{mode:'rect',x0:0,y0:0,x1:50,y1:50}};
    const autre={id:'aut',on:true,toolId:T1,type:'facing',z:10};
    us.ops.length=0; us.ops.push(E,autre);
    faoSanitiseOps(us);
    A(us.ops.length===2,'sans fraise de finition : aucune opération ajoutée');
    E.finTool='TF'; faoSanitiseOps(us);
    const C=us.ops[1];
    A(us.ops.length===3&&C&&C.finDe==='eb1'&&us.ops[2]===autre,'fraise choisie : finition liée juste après l’ébauche');
    A(C.toolId==='TF'&&C.type==='rough3d','liée : outil de finition, type ébauche 3D');
    A(C.radial===0&&C.axial===0&&C.minipasses===0&&C.arrondi===0,'liée : laisse 0, ni mini-passes ni arrondi');
    A(!C.finitParois&&!C.brut&&C.finFond===true,'liée : ni finition interne ni brut restant ; fond à finir (Fond 0,5)');
    A(C.limit===E.limit&&C.ztop===10&&C.ap===1.5,'liée : zone et hauteurs de l’ébauche');
    E.ztop=9; E.axial=0; faoSanitiseOps(us);
    A(us.ops[1]===C&&C.ztop===9&&C.finFond===undefined,'ébauche modifiée : la liée suit (Haut 9, fond à 0 → parois seules)');
    us.ops.splice(1,1); us.ops.push(C); faoSanitiseOps(us);
    A(us.ops[1]===C&&us.ops.length===3,'liée déplacée : remise juste après l’ébauche');
    us.ops.push(Object.assign({},C,{id:'copie'})); faoSanitiseOps(us);
    A(us.ops.length===3,'copie de la liée : retirée (une seule finition par ébauche)');
    E.on=false; faoSanitiseOps(us);
    A(C.on===false,'ébauche désactivée : finition désactivée aussi');
    E.on=true; faoSanitiseOps(us);
    const seq=faoOpsSeq(us);
    A(seq.length===3&&seq[1].op===C&&faoToolChanges(seq,us)===3,'séquence : ébauche T'+us.tools[0].num+' → finition T7 → surfaçage ('+faoToolChanges(seq,us)+' groupes d’outil)');
    A(String(faoOpLabel(C,us)).indexOf('Finition de l')===0,'libellé du programme : '+faoOpLabel(C,us));
    A(faoOpMovesKey(E,us)===(function(){ const t=E.finTool; delete E.finTool; const k=faoOpMovesKey(E,us); E.finTool=t; return k; })(),
      'choisir la fraise de finition ne périme pas le parcours de l’ébauche');
    // --- 4. fiches
    const all=function(root){const o=[];(function w(n){(n.children||[]).forEach(function(c){o.push(c);w(c);});})(root);return o;};
    const txt=function(root){return all(root).map(function(n){return String(n.textContent||'');}).join('|');};
    const cE=faoOpCardElement(us,E,0);
    const selF=all(cE).filter(function(n){return /select/i.test(n.tagName||'')&&/Fraise de finition/.test(String(n.title||''));})[0];
    A(!!selF&&selF.value==='TF','fiche ébauche : « Fraise de finition » = '+(selF?selF.value:'introuvable'));
    const cC=faoOpCardElement(us,C,1);
    A(txt(cC).indexOf('Finition de l’ébauche')>=0&&txt(cC).indexOf('Descente ap')<0,'fiche de la liée : finition, sans les réglages de l’ébauche');
    selF.value=''; selF.onchange();
    A(E.finTool===undefined&&us.ops.length===2&&us.ops.indexOf(C)<0,'« Aucune » : la finition liée disparaît');
    E.finTool='TF'; faoSanitiseOps(us);
    const C2=us.ops[1];
    us.ops.splice(0,1); faoSanitiseOps(us);
    A(us.ops.length===1&&us.ops[0]===autre,'ébauche supprimée : sa finition aussi');
    us.tools.push({id:'TX',num:9,name:'x',kind:'flat',d:4});
    const E2=Object.assign({},E,{id:'eb2',finTool:'TX'}); us.ops.unshift(E2); faoSanitiseOps(us);
    us.tools.pop(); faoSanitiseOps(us);
    A(E2.finTool===undefined&&us.ops.length===2,'outil de finition retiré de la liste : finition retirée ('+(C2?'ok':'')+')');
    // --- 5. de bout en bout : corps réel, parcours, programme avec changement d'outil
    const arr=[];PO.t.forEach(function(t){t.forEach(function(k){arr.push(PO.v[k][0],PO.v[k][1],PO.v[k][2]);});});
    bodies.length=0;
    bodies.push({id:'b1',kind:'import',visible:true,mesh:{visible:true,matrixWorld:null,geometry:{attributes:{position:{array:Float32Array.from(arr),count:arr.length/3}},index:null}}});
    const s=faoDefaultSetup(); s.name='FIN';
    s.stock={x0:0,y0:0,z0:0,x1:100,y1:80,z1:10};
    s.tools=[{id:'T1',num:1,name:'D10',kind:'flat',d:10,cornerR:0,flutes:3,vc:250,fz:0.06},
             {id:'T2',num:2,name:'D6',kind:'flat',d:6,cornerR:0,flutes:3,vc:250,fz:0.04}];
    const R={id:'r',on:true,toolId:'T1',type:'rough3d',ztop:10,zbot:5,ap:2.5,ae:5,radial:0.5,axial:0.3,
      entry:'circ',minipasses:0,mode:'anneaux',sens:'avalant',arrondi:0,finTool:'T2',
      limit:{mode:'rect',x0:20,y0:20,x1:80,y1:60}};
    s.ops=[R];
    doc.fao={setups:[s],activeSetupId:s.id};
    faoRoot();
    const F=s.ops[1];
    const mvR=faoOpMoves(R,s).filter(function(m){return !m.r&&inP(m);});
    const mvF=faoOpMoves(F,s).filter(function(m){return !m.r&&inP(m);});
    let mR=1/0,mF=1/0,zF=1/0;
    mvR.forEach(function(m){ if(m.x<mR)mR=m.x; });
    mvF.forEach(function(m){ if(m.x<mF)mF=m.x; if(!m.ent&&m.z<zF)zF=m.z; });
    A(mR>=25.49&&mR<=25.51,'ébauche D10 : parois à 0,5 (x min '+mR.toFixed(3)+')');
    A(mF>=22.99&&mF<=23.01,'finition D6 : parois à 0 (x min '+mF.toFixed(3)+')');
    A(Math.abs(zF-5)<1e-6,'finition D6 : fond à sa cote (z min '+zF+', Fond 0,3 laissé par l’ébauche)');
    const zsF={};mvF.forEach(function(m){ if(!m.ent)zsF[Math.round(m.z*1000)/1000]=(zsF[Math.round(m.z*1000)/1000]||0)+1; });
    A(Object.keys(zsF).filter(function(z){return +z>5&&zsF[z]>2;}).length===0,'finition : une seule cote d’usinage dans la poche ('+JSON.stringify(zsF)+')');
    const g=faoPost(s).code;
    const iT1=g.indexOf('T1 D1'), iT2=g.indexOf('T2 D1'), iF=g.indexOf('Finition de l');
    A(iT1>=0&&iT2>iT1&&iF>iT2,'programme : T1 puis T2 (changement d’outil avant la finition)');
    A(/Finition de l/.test(g),'programme : la finition est annoncée');
    return P;
  })()`,ctx);
  let ko=0;
  out.forEach(function(l){ console.log('  '+(l.indexOf('OK')===0?'✓':'✗')+' '+l.slice(7)); if(l.indexOf('ECHEC')===0)ko++; });
  if(ko){ console.log('\n'+ko+' ECHEC(S)'); process.exit(1); }
  console.log('\nTOUT EST CONFORME');
})().catch(e=>{console.error('FATAL',e);process.exit(1);});
