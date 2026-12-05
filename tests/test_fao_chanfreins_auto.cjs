// FAO — V1.6.3 : CHANFREINS AUTO (Fred, 05/12 : « reconnaître les chanfreins en automatique, de créer
// l'outil si pas existant et de l'appliquer sur les chanfreins issus de ConceptCAD mais aussi des STEP »,
// « les chanfreins qui s'arrêtent avant les faces verticales », « ébavurer toutes les arêtes possibles /
// visibles suivant Z », « en automatique ! », « avec chemin le plus court et donc par zones »).
// (1) pièce construite : socle 70 × 60 × 20 chanfreiné 1 × 45° sur l'arête avant, contre un bloc 30 × 60 × 35
//     (le chanfrein s'arrête contre la face verticale du bloc) ; lecture : 1 chanfrein, arêtes vives ;
// (2) bouton : opération posée, fraise à chanfreiner Ø6 90° créée ; reprise si elle existe ;
// (3) parcours : pointe à 1,3 sous l'arête, arrêt avant le bloc (la fraise entière ne le touche pas),
//     ébavurage 0,2, enchaînement au plus court ; aucune arête rentrante ;
// (4) vraie pièce MERLIN (chanfreins arrêtés contre des parois) : reconnue et calculée.
const vm=require('vm'),path=require('path');
const {loadApp}=require('./appvm.cjs');
const json=require('./lire-projet.cjs')(path.join(__dirname,'fixtures','merlin_chanfrein_paroi.conceptcad'));
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;sandbox.__json=json;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};window.confirm=function(){return true;};',ctx);
  const out=await vm.runInContext(String.raw`(async()=>{
    const P=[];const A=(ok,m)=>P.push((ok?'OK   ':'ECHEC')+' : '+m);
    const pts=function(o){const r={};for(const k in o)r[k]={x:o[k][0],y:o[k][1]};return r;};
    // profil (y, z) du socle : chanfrein 1 × 1 sur l'arête avant du dessus, extrudé de x 0 à 70
    doc.sketches=[
      {id:'skS',name:'Socle',plane:'YZ',origin:[0,0,0],axU:[0,1,0],axV:[0,0,1],axN:[1,0,0],
        points:pts({a:[0,0],b:[60,0],c:[60,20],d:[1,20],e:[0,19]}),
        entities:[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'c'},{id:'l3',t:'line',p1:'c',p2:'d'},{id:'l4',t:'line',p1:'d',p2:'e'},{id:'l5',t:'line',p1:'e',p2:'a'}],
        constraints:[],dims:[],seq:20,visible:false},
      {id:'skB',name:'Bloc',plane:'XY',origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:pts({a:[70,0],b:[100,0],c:[100,60],d:[70,60]}),
        entities:[{id:'m1',t:'line',p1:'a',p2:'b'},{id:'m2',t:'line',p1:'b',p2:'c'},{id:'m3',t:'line',p1:'c',p2:'d'},{id:'m4',t:'line',p1:'d',p2:'a'}],constraints:[],dims:[],seq:30,visible:false}];
    doc.features=[{id:'F1',type:'extrude',name:'Socle',sketchId:'skS',distance:70,op:'add',visible:true},
      {id:'F2',type:'extrude',name:'Bloc',sketchId:'skB',distance:35,op:'add',visible:true}];
    doc.bodies=[];delete doc.activeBody;freshHard=true;occCkClear();markDirty();rebuild();
    A(builtEngine==='exact'&&!doc.features.some(f=>f._err),'0 : pièce exacte (socle chanfreiné + bloc)');
    // maillage tiré du solide exact (la machine de test n'a pas d'affichage pour le fabriquer)
    const maillage=function(){const T=occTriPos(occLive.shape,0.02,0.2,false),q=T.pos,v=[],t=[];
      for(let i=0;i<q.length;i+=9){const k=v.length;v.push([q[i],q[i+1],q[i+2]],[q[i+3],q[i+4],q[i+5]],[q[i+6],q[i+7],q[i+8]]);t.push([k,k+1,k+2]);}
      const M={v:v,t:t};faoActiveMesh=function(){return {mesh:M,box:faoBoxOfVerts(v)};};return M;};
    maillage();
    const S=faoDefaultSetup();S.stock={x0:0,y0:0,z0:0,x1:100,y1:60,z1:35};S.stockSrc='manual';
    faoRoot().setups=[S];faoRoot().activeSetupId=S.id;S.ops=[];S.tools=[{id:'T1',num:1,name:'Fraise D10',kind:'flat',d:10,cornerR:0,flutes:3,vc:200,fz:0.05}];
    // --- 1. lecture
    const am=faoReel(function(){return faoActiveMesh(S,'mid');});
    A(!!(am&&am.mesh),'1a : maillage de la pièce');
    if(!am)return P;
    const L=faoChaLire(am.mesh,{eb:true,wEb:0.2});
    const chf=L.items.filter(i=>i.k==='chf'),eb=L.items.filter(i=>i.k==='eb');
    P.push('       lu : '+chf.length+' chanfrein(s), '+eb.length+' trajet(s) d’ébavurage, '+JSON.stringify(L.n));
    A(chf.length===1&&Math.abs(chf[0].w-1)<0.01&&Math.abs(chf[0].ang-90)<0.2,'1b : un chanfrein 1 × 45° (outil 90°) : '+chf.map(c=>c.w.toFixed(3)+' à '+c.ang+'°').join(', '));
    const c0=chf[0];
    A(c0&&!c0.closed&&c0.pts.every(p=>Math.abs(p[1])<1e-3&&Math.abs(p[2]-20)<1e-3),'1c : arête vive virtuelle du chanfrein : y 0, z 20 (bas en XY, haut en Z)');
    A(c0&&Math.abs(Math.min(...c0.pts.map(p=>p[0])))<1e-3&&Math.abs(Math.max(...c0.pts.map(p=>p[0]))-70)<1e-3,'1d : de x 0 à x 70 (contre le bloc)');
    // matière à droite de l'avance : arête avant parcourue de x 70 vers x 0
    A(c0&&c0.pts[0][0]>c0.pts[c0.pts.length-1][0],'1e : sens avalant : matière à droite (de x 70 vers x 0)');
    const ebZ=eb.map(i=>i.pts[0][2].toFixed(1)).sort().join(',');
    A(eb.length===2&&eb.some(i=>i.closed&&Math.abs(i.pts[0][2]-35)<1e-3)&&eb.some(i=>!i.closed&&Math.abs(i.pts[0][2]-20)<1e-3),'1f : ébavurage : dessus du bloc (fermé, z 35) et socle gauche + arrière (ouvert, z 20) : '+ebZ);
    const pied=eb.some(i=>i.pts.some(p=>Math.abs(p[0]-70)<1e-3&&p[1]>1.5&&p[1]<58.5&&Math.abs(p[2]-20)<1e-3));
    A(!pied,'1g : pied du bloc (arête rentrante x 70, z 20) : pas ébavuré');
    // --- 2. bouton
    const nT=S.tools.length;
    const made=faoChaNew(S);
    A(made&&made.length===1&&S.ops.length===1&&made[0].auto&&made[0].type==='chamfer','2a : une opération « Chanfreins auto » posée');
    const op=made[0],t=faoToolById(S,op.toolId);
    A(S.tools.length===nT+1&&t.kind==='chamfer'&&t.d<6&&t.d>=3&&t.ang===90&&t.dt===0.5,'2b : fraise à chanfreiner créée, plus petite qu’un Ø6 pour aller plus près du bloc : '+(t&&t.name));
    A(faoOpShortLabel(op)==='Chanfreins auto'&&op.chaEb===true&&op.chaModele===true,'2c : libellé, chanfreins du modèle + ébavurage cochés');
    A(/1 chanfrein\(s\) du modèle, 2 arête\(s\) vive\(s\)/.test(String(faceEl.textContent)),'2d : message : '+faceEl.textContent);
    {const m2=faoChaNew(S);A(m2.length===1&&m2[0]===op&&S.ops.length===1&&S.tools.length===nT+1,'2e : 2e clic : l’opération déjà posée est reprise, pas de double');}
    {S.ops=[];const m2=faoChaNew(S);A(m2.length===1&&m2[0]!==op&&S.tools.length===nT+1&&m2[0].toolId===t.id,'2f : opération retirée puis recréée : la même fraise est reprise');S.ops=[op];}
    {const lb=faoOpLabel(op);A(/^Chanfreins auto \+ ébavurage/.test(lb),'2g : libellé de la carte : '+lb);}
    // --- 3. parcours
    const mv=faoOpMoves(op,S)||[];
    const D=(op.geoDiag||{}).auto||{};
    P.push('       diag : '+JSON.stringify(D)+' · '+mv.length+' mouvements');
    const cut=mv.filter(m=>m&&!m.r&&!m.ent);
    const avant=cut.filter(m=>m.y<0&&m.y>-1&&Math.abs(m.z-18.7)<1e-3);
    A(avant.length>10,'3a : chanfrein : pointe à Z18,7 (20 − 1 − 0,3), axe à 0,55 devant l’arête ('+avant.length+' points)');
    const xm=Math.max(...avant.map(m=>m.x));
    {const xa=70-Math.sqrt(Math.pow(t.d/2+0.02,2)-0.55*0.55);A(Math.abs(xm-xa)<0.1,'3b : arrêt avant le bloc : fin à x '+xm.toFixed(2)+' (attendu '+xa.toFixed(2)+' : le corps Ø'+t.d+' ne touche pas la face x 70)');}
    A(Math.min(...avant.map(m=>m.x))<0.01,'3c : le chanfrein va jusqu’au bout libre (x 0)');
    A(D.chf===1&&D.arrets>=1,'3d : fiche : 1 chanfrein, '+D.arrets+' trajet(s) arrêté(s) avant une paroi');
    const eb35=cut.filter(m=>Math.abs(m.z-(35-0.2-0.3))<1e-3);
    A(eb35.length>8,'3e : ébavurage 0,2 du dessus du bloc : pointe à Z34,5 ('+eb35.length+' points)');
    // l'outil ne descend jamais dans la pièce : aucune pointe à l'intérieur du solide
    const inside=cut.filter(m=>faoChaMat(am.mesh,m.x,m.y,m.z+0.01));
    A(!inside.length,'3f : aucune pointe dans la matière'+(inside.length?' : '+JSON.stringify(inside.slice(0,3)):''));
    A(D.zones>=3&&mv[mv.length-1].r&&mv[mv.length-1].z>=35,'3g : '+D.zones+' trajets, fin au dégagement');
    // ordre au plus court : chaque trajet part du plus proche de la fin du précédent
    {const st=[];let last=null;let sum=0;
      for(let i=0;i<mv.length;i++){const m=mv[i];if(m.r)continue;const p=mv[i-1];if(p&&p.r){if(last)sum+=Math.hypot(m.x-last.x,m.y-last.y);st.push(m);}last=m;}
      P.push('       liaisons : '+sum.toFixed(1)+' mm en tout');
      A(st.length===D.zones,'3h : une entrée par trajet');}
    {const dv=document.createElement('div');faoChamferRows(dv,S,op);const txt=n=>String(n.textContent||n.data||'')+' '+Array.from(n.children||[]).map(txt).join(' ');const tx=txt(dv);
      A(/Reconnaissance automatique/.test(tx)&&/1 chanfrein\(s\) du modèle/.test(tx)&&/arrêté\(s\) avant une paroi/.test(tx)&&/Ébavurer les arêtes vives/.test(tx),'3k : fiche : reconnaissance, chanfreins, arrêts, ébavurage');
      // sélecteur « Arêtes » : à la main ↔ automatique, dans la même opération Chanfrein
      const sels=[];const fs=n=>{if(n.tagName&&String(n.tagName).toLowerCase()==='select')sels.push(n);Array.from(n.children||[]).forEach(fs);};fs(dv);
      const sm=sels.find(s=>Array.from(s.children||[]).some(o=>o.value==='auto'));
      A(sm&&sm.value==='auto'&&/Choisies à la main/.test(txt(sm)),'3l : sélecteur « Arêtes » sur Automatique');
      const om=faoOpDefaults('chamfer');S.ops.push(om);
      const dm=document.createElement('div');faoChamferRows(dm,S,om);const sels2=[];const fs2=n=>{if(n.tagName&&String(n.tagName).toLowerCase()==='select')sels2.push(n);Array.from(n.children||[]).forEach(fs2);};fs2(dm);
      const s2=sels2.find(s=>Array.from(s.children||[]).some(o=>o.value==='auto'));
      A(s2&&s2.value==='main','3m : opération Chanfrein manuelle : le sélecteur propose Automatique');
      if(s2){s2.value='auto';s2.onchange();}
      A(om.auto===true&&om.chaEb===true&&om.chaModele===true&&+om.wEb===0.2&&faoChaAuto(om),'3n : passée en Automatique : chanfreins du modèle + ébavurage 0,2');
      if(s2){s2.value='main';s2.onchange();}
      A(!om.auto&&om.limit&&+om.w>0,'3o : revenue à la main : arêtes choisies, largeur gardée');
      S.ops=S.ops.filter(o=>o!==om);}
    // sans ébavurage
    op.chaEb=false;
    const mv2=faoOpMoves(op,S)||[];
    A(((op.geoDiag||{}).auto||{}).eb===0&&mv2.filter(m=>!m.r&&Math.abs(m.z-34.5)<1e-3).length===0,'3i : ébavurage décoché : seuls les chanfreins');
    op.chaEb=true;
    // V1.6.5 : arêtes déjà chanfreinées par une autre opération Chanfrein (à la main) : pas ébavurées
    {const haut=eb.find(i=>i.closed);
      const om=faoOpDefaults('chamfer');om.z=35;om.w=0.5;om.limit={mode:'chain',loop:haut.pts.map(p=>[p[0],p[1]]),closed:true,nEdges:4,tangent:true,side:'center',extra:0};
      S.ops.unshift(om);
      const mv6=faoOpMoves(op,S)||[],D6=(op.geoDiag||{}).auto||{};
      A(D6.deja===1&&D6.eb===1&&mv6.filter(m=>!m.r&&Math.abs(m.z-34.5)<1e-3).length===0&&mv6.filter(m=>!m.r&&Math.abs(m.z-18.7)<1e-3).length>10,'3p : dessus du bloc chanfreiné à la main : plus ébavuré, le reste oui ('+JSON.stringify({deja:D6.deja,eb:D6.eb})+')');
      {const dv=document.createElement('div');faoChamferRows(dv,S,op);const txt=n=>String(n.textContent||n.data||'')+' '+Array.from(n.children||[]).map(txt).join(' ');
        A(/1 arête\(s\) déjà chanfreinée\(s\)/.test(txt(dv)),'3q : fiche : arête déjà chanfreinée signalée');}
      // une partie seulement (2 côtés sur 4) : le reste du tour est ébavuré
      const xs=haut.pts.map(p=>p[0]),x0=Math.min(...xs),x1=Math.max(...xs),ys=haut.pts.map(p=>p[1]),y0=Math.min(...ys),y1=Math.max(...ys);
      om.limit.loop=[[x0,y1],[x0,y0],[x1,y0]];om.limit.closed=false;
      const mv7=faoOpMoves(op,S)||[];const e7=mv7.filter(m=>!m.r&&Math.abs(m.z-34.5)<1e-3);
      const surPris=e7.filter(m=>(Math.abs(m.x-x0)<0.05&&m.y>y0+1&&m.y<y1-1)||(Math.abs(m.y-y0)<0.05&&m.x>x0+1&&m.x<x1-1));
      A(e7.length>4&&!surPris.length,'3r : 2 côtés chanfreinés à la main : seuls les 2 autres sont ébavurés ('+e7.length+' points)');
      om.hidden=true; // tracé masqué à l'écran : l'opération est toujours usinée, ses arêtes restent sautées
      {const mvh=faoOpMoves(op,S)||[];const eh=mvh.filter(m=>!m.r&&Math.abs(m.z-34.5)<1e-3);
       A(eh.length===e7.length,'3r2 : opération Chanfrein seulement masquée (toujours usinée) : ses arêtes restent sautées');}
      delete om.hidden;om.on=false; // décochée : plus usinée
      const D8=(faoOpMoves(op,S),(op.geoDiag||{}).auto||{});
      A(!D8.deja&&D8.eb===2,'3s : opération Chanfrein décochée (non usinée) : arêtes de nouveau ébavurées');
      S.ops=S.ops.filter(o=>o!==om);}
    // fraise d'un autre angle : le chanfrein à 45° n'est plus pour elle
    const t60=Object.assign({},t,{id:'T60',num:9,ang:60});S.tools.push(t60);op.toolId='T60';
    faoOpMoves(op,S);
    A(((op.geoDiag||{}).auto||{}).chf===0&&((op.geoDiag||{}).auto||{}).autreAngle===1,'3j : fraise 60° : chanfrein 90° laissé (autre opération)');
    op.toolId=t.id;
    // --- 4. vraie pièce MERLIN
    await bundleRestore(__json,{rebuild:false});
    freshHard=true;occCkClear();markDirty();rebuild();
    const M2=maillage();
    const S2=faoDefaultSetup();S2.ops=[];S2.tools=[];
    const bx=faoBoxOfVerts(M2.v);
    S2.stock={x0:bx.x0,y0:bx.y0,z0:bx.z0,x1:bx.x1,y1:bx.y1,z1:bx.z1};S2.stockSrc='manual';
    faoRoot().setups=[S2];faoRoot().activeSetupId=S2.id;
    const t0=Date.now();
    const m3=faoChaNew(S2);
    P.push('       MERLIN : '+faceEl.textContent+' ('+(Date.now()-t0)+' ms)');
    A(m3&&m3.length>=1,'4a : MERLIN : opération(s) posée(s)');
    let nC=0,nArr=0,nMv=0;
    (m3||[]).forEach(o=>{const mm=faoOpMoves(o,S2)||[];nMv+=mm.length;const d=(o.geoDiag||{}).auto||{};nC+=d.chf||0;nArr+=d.arrets||0;
      P.push('       MERLIN '+faoOpShortLabel(o)+' T'+(faoToolById(S2,o.toolId)||{}).num+' : '+JSON.stringify(d));});
    A(nC>=2&&nMv>20,'4b : MERLIN : '+nC+' chanfrein(s) du modèle usinés, '+nMv+' mouvements');
    A(nArr>=1,'4c : MERLIN : '+nArr+' trajet(s) arrêté(s) avant une paroi');
    // --- 5. la même pièce passée par un STEP (relue comme un fichier d'un autre logiciel)
    {const b=occWriteStep([occLive.shape],'/cha.stp','AP214',false);
      occt.FS.writeFile('/cha2.stp',b);const rd=new occt.STEPControl_Reader_1();rd.ReadFile('/cha2.stp');rd.TransferRoots();
      const sh=rd.OneShape();
      const keep=faoHoleShapes;faoHoleShapes=function(){return [sh];};
      let L5=null;try{L5=faoChaLire(faoActiveMesh().mesh,{eb:true,wEb:0.2});}finally{faoHoleShapes=keep;}
      const nC5=L5.items.filter(i=>i.k==='chf').length,nE5=L5.items.length-nC5;
      const L0=faoChaLire(faoActiveMesh().mesh,{eb:true,wEb:0.2}),nC0=L0.items.filter(i=>i.k==='chf').length;
      A(nC5===nC0&&nE5===L0.items.length-nC0&&nC5>=10,'5a : STEP relu : mêmes '+nC5+' chanfreins et '+nE5+' arêtes vives que la pièce ConceptCAD');
      try{rd.delete();}catch(e){}}
    // --- 6. marche basse voisine : bloc qui ne dépasse le socle que de 1 mm. Le cône de la fraise s'élargit
    //        au-dessus de l'arête : il ne doit pas entailler le haut de la marche (contrôle indépendant,
    //        cône entier contre le bloc x ≥ 70, de z 20 à z 21)
    {const rc=function(id,x0,y0,x1,y1){return {id:id,name:id,plane:'XY',origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:pts({a:[x0,y0],b:[x1,y0],c:[x1,y1],d:[x0,y1]}),
        entities:[{id:'m1',t:'line',p1:'a',p2:'b'},{id:'m2',t:'line',p1:'b',p2:'c'},{id:'m3',t:'line',p1:'c',p2:'d'},{id:'m4',t:'line',p1:'d',p2:'a'}],constraints:[],dims:[],seq:30,visible:false};};
      doc.sketches=[rc('s6a',0,0,70,60),rc('s6b',70,0,100,60)];
      doc.features=[{id:'G1',type:'extrude',name:'Socle',sketchId:'s6a',distance:20,op:'add',visible:true},
        {id:'G2',type:'extrude',name:'Marche',sketchId:'s6b',distance:21,op:'add',visible:true}];
      doc.bodies=[];delete doc.activeBody;freshHard=true;occCkClear();markDirty();rebuild();maillage();
      const S6=faoDefaultSetup();S6.stock={x0:0,y0:0,z0:0,x1:100,y1:60,z1:21};S6.stockSrc='manual';
      faoRoot().setups=[S6];faoRoot().activeSetupId=S6.id;S6.ops=[];S6.tools=[];
      const m6=faoChaNew(S6)||[];let pire=0,nb=0;
      m6.forEach(function(o){const T=faoChamferTool(faoToolById(S6,o.toolId)),tn=Math.tan(T.th);
        (faoOpMoves(o,S6)||[]).forEach(function(m){if(m.r||!isFinite(+m.x)||!(m.z<20.5))return;
          // socle : pointe sous z 20 ; rayon du cône en haut de la marche (z 21), distance de l'axe au bloc
          const r=Math.min(T.R,T.rt+(21-m.z)*tn),dx=Math.max(0,70-m.x),dy=Math.max(0,-m.y,m.y-60),e=r-Math.hypot(dx,dy);
          nb++;if(e>pire)pire=e;});});
      A(m6.length>=1&&nb>20&&pire<0.05,'6a : marche de 1 mm contre le socle : le cône de la fraise ne l’entaille pas ('+nb+' points, entrée maxi '+pire.toFixed(3)+' mm)');}
    // --- 7. dépouille : face inclinée à 11,3° (2 mm sur 10) sur une paroi — ce n'est pas un chanfreinage
    {doc.sketches=[{id:'s7',name:'Profil',plane:'YZ',origin:[0,0,0],axU:[0,1,0],axV:[0,0,1],axN:[1,0,0],
        points:pts({a:[0,0],b:[60,0],c:[60,20],d:[2,20],e:[0,10]}),
        entities:[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'c'},{id:'l3',t:'line',p1:'c',p2:'d'},{id:'l4',t:'line',p1:'d',p2:'e'},{id:'l5',t:'line',p1:'e',p2:'a'}],
        constraints:[],dims:[],seq:20,visible:false}];
      doc.features=[{id:'H1',type:'extrude',name:'Dépouillé',sketchId:'s7',distance:70,op:'add',visible:true}];
      doc.bodies=[];delete doc.activeBody;freshHard=true;occCkClear();markDirty();rebuild();maillage();
      const S7=faoDefaultSetup();S7.stock={x0:0,y0:0,z0:0,x1:70,y1:60,z1:20};S7.stockSrc='manual';
      faoRoot().setups=[S7];faoRoot().activeSetupId=S7.id;S7.ops=[];S7.tools=[];
      const L7=faoChaLire(faoActiveMesh().mesh,{eb:true,wEb:0.2});
      A(!L7.items.some(i=>i.k==='chf')&&L7.n.angle===1,'7a : dépouille de 11,3° : pas prise pour un chanfrein, comptée à part ('+JSON.stringify(L7.n)+')');
      const m7=faoChaNew(S7)||[];
      A(S7.tools.every(x=>x.kind!=='chamfer'||(x.ang>=60&&x.ang<=120)),'7b : aucune fraise à chanfreiner d’angle hors 60–120° créée ('+S7.tools.map(x=>x.name).join(', ')+')');
      let zmin=1e9;m7.forEach(function(o){(faoOpMoves(o,S7)||[]).forEach(function(m){if(!m.r&&isFinite(+m.z)&&m.z<zmin)zmin=m.z;});});
      A(zmin>17,'7c : aucun parcours ne descend le long de la dépouille (Z mini '+(zmin<1e8?zmin.toFixed(2):'—')+')');
      faoChaNew(S7);faoChaNew(S7);
      A(S7.ops.length===m7.length,'7d : trois clics : toujours '+m7.length+' opération(s), pas de doublon ('+S7.ops.length+')');}
    return P;})()`,ctx);
  out.forEach(l=>console.log(l));
  const bad=out.filter(l=>/^ECHEC/.test(l));
  console.log(bad.length?'ECHECS : '+bad.length:'TOUT EST CONFORME');
  process.exit(bad.length?1:0);
})().catch(e=>{console.log('FATAL/FAIL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
