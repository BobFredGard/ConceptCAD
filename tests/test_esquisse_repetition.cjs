// RÉPÉTITION DANS L'ESQUISSE (V1.29.0, src/50-esquisse-99) : linéaire, grille, circulaire, symétrie, motif de motif ;
// copies exactes (arcs, splines à poignée, perçages), qui suivent l'original et entraînent ce qui s'y accroche ;
// contours fermés par symétrie, exemplaires enlevés, congé et coupe repris, formules, détacher, annuler.
'use strict';
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
const {ctx}=loadApp();
const R=function(){
  const P=[],ATT=[],att=(ok,m)=>{if(ok)P.push('  ✓ '+m);else ATT.push(m);};
  const pres=(a,b,e)=>Math.abs(a-b)<(e||1e-6);
  const neuf=(pts,ents,o)=>{const sk=Object.assign({id:'sR'+P.length+ATT.length,name:'R',plane:'XY',visible:true,origin:[0,0,0],points:pts,entities:ents,constraints:[],dims:[],seq:100},o||{});
    ensureSketchBasis(sk);doc.features=[];doc.sketches=[sk];openSketch(sk.id);return sk;};
  const rep=(sk,o)=>{const r=Object.assign({id:skNewEid(sk),t:'rep'},o);sk.entities.push(r);afterEdit();return r;};
  const cop=(sk,r)=>sk.entities.filter(e=>e.rep===r.id),cen=(sk,e)=>{const q=sk.points[e.pc||e.p];return[q.x,q.y];};
  const a=(L,x,y)=>L.some(p=>pres(p[0],x)&&pres(p[1],y));
  const aire=sk=>skRegions(sk).reduce((s,r)=>s+r.area,0);
  let sk=neuf({c:{x:10,y:5}},[{id:'e1',t:'circle',pc:'c',r:3}],{dims:[{id:'d1',type:'diameter',ent:'e1',value:6}]});
  // grille
  let r=rep(sk,{mode:'lin',src:['e1'],copies:3,dist:20,ang:0,lin2:true,copies2:1,dist2:15,ang2:90});
  let L=cop(sk,r).map(e=>cen(sk,e));
  att(L.length===7&&a(L,70,5)&&a(L,10,20)&&a(L,70,20),'grille 4 × 2 : 7 copies à leur place');
  att(skDofInfo(sk).dof===2,'les copies n’ajoutent aucun degré de liberté');
  // l'original bouge et change de taille
  sk.points.c.x=12;sk.dims[0].value=8;solveSketch(sk);L=cop(sk,r);
  att(a(L.map(e=>cen(sk,e)),72,20)&&L.every(e=>pres(e.r,4)),'l’original bouge et change de Ø : toutes les copies suivent');
  const id0=L.map(e=>e.id).join();r.copies=2;solveSketch(sk);r.copies=3;solveSketch(sk);
  att(cop(sk,r).filter(e=>id0.indexOf(e.id)>=0).length>=5,'quantité changée : les copies gardées gardent leur identité');
  // motif de motif : la grille entière tourne autour de l'origine
  let r2=rep(sk,{mode:'circ',src:[r.id],copies:3,angle:360,p:SK_ORIGIN});
  att(cop(sk,r2).length===24&&a(cop(sk,r2).map(e=>cen(sk,e)),-5,12),'motif répété 4 fois autour de l’origine : 24 copies');
  r.copies=1;solveSketch(sk);att(cop(sk,r).length===3&&cop(sk,r2).length===12,'le 1er motif passe à 2 × 2 : le 2ᵉ suit');
  att(Object.keys(sk.points).filter(k=>sk.points[k].rep).length===15,'aucun point oublié derrière');
  r.src=['e1',r2.id];solveSketch(sk);att(r.src.length===1,'une répétition ne peut pas se prendre elle-même comme source');
  // enlever un exemplaire, puis annuler ; supprimer
  let e=cop(sk,r)[0];skSel={kind:'ent',id:e.id};skSelX=[];deleteSkSel();
  att(cop(sk,skRepRec(sk,r.id)).length===2&&cop(sk,skRepRec(sk,r2.id)).length===9,'Suppr sur une copie : son exemplaire part, ici et dans le motif répété');
  skUndoTrans();r=skRepRec(sk,r.id);r2=skRepRec(sk,r2.id);att(cop(sk,r).length===3&&cop(sk,r2).length===12,'annuler le remet');
  skSel={kind:'ent',id:'e1'};deleteSkSel();att(!sk.entities.some(x=>x.rep||x.t==='rep')&&Object.keys(sk.points).length===1,'original supprimé : plus rien ne reste');
  // symétrie d'un demi-contour appuyé sur l'axe : un seul contour fermé
  sk=neuf({a:{x:0,y:0},b:{x:20,y:0},c:{x:20,y:10},d:{x:15,y:15},k:{x:15,y:10},e:{x:0,y:15}},[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'c'},{id:'a1',t:'arc',pc:'k',pa:'c',pb:'d',r:5},{id:'l3',t:'line',p1:'d',p2:'e'}]);
  r=rep(sk,{mode:'mir',src:['l1','l2','a1','l3'],ax:'y'});
  const S0=2*(20*15-(25-Math.PI*25/4));
  att(skRegions(sk).length===1&&pres(aire(sk),S0,.6),'demi-contour en miroir : un seul contour fermé, aire '+aire(sk).toFixed(2)+' / '+S0.toFixed(2));
  att(!(skHealth(sk).opens||[]).length&&!skHealth(sk).dupes.length,'ni bout ouvert, ni point dupliqué');
  // accroche à une copie : le trait suit ; cote sur une copie = référence
  const cb=sk.entities.find(x=>x.rs==='l2');sk.points.z={x:-40,y:3};sk.entities.push({id:'lz',t:'line',p1:cb.p1,p2:'z'});sk.points.b.x=26;solveSketch(sk);
  att(pres(sk.points[entById(sk,'lz').p1].x,-sk.points.b.x),'un trait accroché au coin d’une copie suit l’original');
  sk.points.w={x:-50,y:-8};sk.points.w2={x:-60,y:-8};sk.entities.push({id:'lw',t:'line',p1:'w',p2:'w2'});sk.constraints.push({id:'cw',type:'coincident',a:'w',b:cb.p1});sk.points.b.x=30;solveSketch(sk);
  att(pres(sk.points.w.x,-30,1e-4),'un point coïncident avec une copie aussi, en une seule résolution');
  // congé sur l'original : repris
  const av=skRepIds(sk),c=skFilletCorner(sk,'l1','l2',2);skRepAdopte(sk,['l1','l2'],av);afterEdit();
  att(c.ok&&sk.entities.filter(x=>x.rep&&x.t==='arc').length===2,'congé fait sur l’original : la copie l’a aussi');
  // spline à poignée, perçage, trait de construction, en rotation autour d'un point quelconque
  sk=neuf({a:{x:10,y:0},b:{x:20,y:8},c:{x:30,y:0},h:{x:26,y:10},o:{x:5,y:-5},t:{x:40,y:2}},[{id:'s1',t:'spline',pts:['a','b','c']},{id:'h1',t:'line',construction:true,handle:'s1',p1:'b',p2:'h'},{id:'p0',t:'cpoint',p:'o'},{id:'t1',t:'cpoint',p:'t',hole:true}]);
  r=rep(sk,{mode:'circ',src:['s1','t1'],copies:2,angle:90,p:'o'});
  const c2=cop(sk,r).find(x=>x.t==='spline'&&x.rk==='2'),A=skSplinePoly(sk,entById(sk,'s1')),B=skSplinePoly(sk,c2);
  let ec=0;A.forEach(q=>{const X=5-(q[1]+5),Y=-5+(q[0]-5);ec=Math.max(ec,skPolyDist(X,Y,B));});
  att(ec<1e-6,'spline à poignée recopiée exactement (écart '+ec.toExponential(1)+' mm)');
  att(cop(sk,r).filter(x=>x.t==='cpoint'&&x.hole).length===2,'centres de perçage recopiés comme tels');
  att(!!sk.points.o,'le centre choisi est gardé');
  // motif qui s'enchaîne (dents) : points communs
  sk=neuf({a:{x:0,y:0},b:{x:5,y:4},c:{x:10,y:0}},[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'c'}]);
  r=rep(sk,{mode:'lin',src:['l1','l2'],copies:4,dist:10,ang:0});
  att(Object.keys(sk.points).length===11&&skHealth(sk).opens.length===2,'dents qui se suivent : une seule ligne brisée de 11 points');
  // direction donnée par un trait
  sk.points.u={x:0,y:30};sk.points.v={x:3,y:34};sk.entities.push({id:'ld',t:'line',p1:'u',p2:'v',construction:true});r.dl='ld';solveSketch(sk);
  att(a(Object.keys(sk.points).map(k=>[sk.points[k].x,sk.points[k].y]),24,32),'direction prise sur un trait');
  sk.entities=sk.entities.filter(x=>x.id!=='ld');solveSketch(sk);att(!r.dl&&pres(r.ang,Math.atan2(4,3)*180/Math.PI),'trait supprimé : la direction reste');
  // cotes : original ↔ copie mesure seulement ; copie ↔ autre trait pilote l'autre trait
  sk=neuf({c:{x:10,y:5},z:{x:80,y:5}},[{id:'e1',t:'circle',pc:'c',r:3},{id:'e2',t:'circle',pc:'z',r:2}]);r=rep(sk,{mode:'lin',src:['e1'],copies:2,dist:20,ang:0});
  const k1=cop(sk,r)[0],k9=cop(sk,r)[1];sk.dims.push({id:'d1',type:'distance',a:'c',b:k1.pc,value:20},{id:'d2',type:'diameter',ent:k1.id,value:6},{id:'d3',type:'distance',a:k9.pc,b:'z',value:30});afterEdit();
  att(sk.dims[0].ref&&sk.dims[1].ref&&!sk.dims[2].ref,'cote sur une copie : référence ; de la copie vers un autre trait : pilotante');
  r.dist=25;afterEdit();att(pres(sk.points.c.x,10)&&pres(sk.points.z.x,90,1e-4)&&pres(sk.dims[0].value,25),'pas changé : l’original ne bouge pas, la cote mesure 25, l’autre trait suit');
  att(!skDimToggleRef('d1')&&sk.dims[0].ref,'elle ne peut pas être rendue pilotante');
  skSel={kind:'point',pid:'c'};skSelX=[{kind:'point',pid:k1.pc}];const nc=sk.constraints.length;applyCon('coincident');att(sk.constraints.length===nc,'contrainte original ↔ copie refusée');skSel=null;skSelX=[];
  sk=neuf({a:{x:0,y:0},b:{x:5,y:4}},[{id:'l1',t:'line',p1:'a',p2:'b'}]);r=rep(sk,{mode:'lin',src:['l1'],copies:4,dist:10,ang:0});
  // paramètre
  doc.params=[{id:'p1',name:'N',expr:'6',value:6}];r.expr={qty:'N',dist:'N*2'};parApplyAll();
  att(r.copies===5&&r.dist===12&&new Set(cop(sk,r).map(x=>x.rk)).size===5,'quantité et pas pilotés par un paramètre');doc.params=[];
  // fichier rouvert, détacher
  const js=JSON.stringify(sk),k2=JSON.parse(js);migrateSketch(k2);solveSketch(k2);att(JSON.stringify(k2.points)===JSON.stringify(sk.points)&&k2.entities.length===sk.entities.length,'fichier rouvert : rien ne bouge');
  skRepDetache(sk,r.id);afterEdit();att(!sk.entities.some(x=>x.rep||x.t==='rep')&&sk.entities.filter(x=>x.t==='line').length===6&&!Object.keys(sk.points).some(k=>sk.points[k].rep),'détacher : 6 traits ordinaires');
  // outil : contour entier d'un clic, aperçu, exemplaire enlevé, validation
  sk=neuf({a:{x:0,y:0},b:{x:10,y:0},c:{x:10,y:6},d:{x:0,y:6}},[['a','b'],['b','c'],['c','d'],['d','a']].map((q,i)=>({id:'l'+i,t:'line',p1:q[0],p2:q[1]})));
  skTool='rep';skRepStart([]);skRepClick(sk,5,0);att(skRep.r.src.length===4&&skRep.r.dist===15,'un clic prend le contour ; pas proposé 15');
  skRep.r.copies=3;skRepClick(sk,35,0);att(skRep.r.skip.join()==='2,0','clic sur une copie de l’aperçu : elle est enlevée');
  skRepOk();att(cop(sk,skRepRecs(sk)[0]).length===8&&!sk.entities.some(x=>x.rep==='_rep'),'validée : 2 copies du rectangle');
  skRepClick(sk,20,0);att(skRep.r.src.join()===skRepRecs(sk)[0].id,'clic sur une copie posée : tout le motif est pris');
  skRep.r.mode='mir';skRep.r.ax='x';skRepOk();att(cop(sk,skRepRecs(sk)[1]).length===9,'motif en miroir ('+cop(sk,skRepRecs(sk)[1]).length+' traits ; ceux posés sur l’axe ne doublent pas)');
  // V1.35.0 : réglage d'une répétition posée — une étape d'annulation PAR RÉGLAGE, même faits coup sur coup.
  // Avant : une seule étape pour toute la séance ; les suivantes ne venaient que du filet de l'annulation, 0,3 s
  // après chaque geste — deux réglages plus rapprochés partaient ensemble au premier Ctrl+Z (essai navigateur
  // repetition-2d rouge une fois sur deux).
  {
    sk=neuf({c:{x:30,y:10}},[{id:'e1',t:'circle',pc:'c',r:3}]);
    const q=rep(sk,{mode:'lin',src:['e1'],copies:3,dist:12.5,ang:0}),n=()=>new Set(cop(sk,skRepRec(sk,q.id)).map(x=>x.rk)).size,pas=()=>skRepRec(sk,q.id).dist;
    skUndoStack.length=0;skRedoStack.length=0;
    att(skRepEdit(sk,q.id)&&n()===3&&pas()===12.5,'réglage ouvert : 3 copies au pas de 12,5');
    const champ=(k,v)=>{skRepPush(k);skRep.auto=false;parHolderSet(skRep.r,k,v);skRepChange();}; // ce que fait un champ de la barre à chaque frappe
    champ('dist',1);champ('dist',15); // « 1 » puis « 15 » tapés dans le même champ
    skRepClick(sk,63,10); // clic sur le trait de la 2ᵉ copie (cercle de rayon 3 centré en 60) : enlevée
    att(n()===2&&pas()===15,'pas à 15, puis une copie enlevée ('+n()+' copies, pas '+pas()+')');
    skRepOk();
    skUndoTrans();att(n()===3&&pas()===15,'1er Ctrl+Z : la copie revient, le pas reste à 15 ('+n()+' copies, pas '+pas()+')');
    skUndoTrans();att(n()===3&&pas()===12.5,'2ᵉ Ctrl+Z : le pas revient à 12,5 d’un coup, sans passer par 1 (pas '+pas()+')');
    att(skUndoStack.length===0,'plus rien à annuler ('+skUndoStack.length+' étape(s) en trop)');
    skRedoTrans();skRedoTrans();att(n()===2&&pas()===15,'Ctrl+Y deux fois : tout est refait');
    // clic refusé (dernière copie) : aucune étape vide
    skUndoStack.length=0;skRepEdit(sk,q.id);skRepClick(sk,48,10);const av=skUndoStack.length;skRepClick(sk,78,10);
    att(n()===1&&skUndoStack.length===av,'dernière copie : clic refusé, aucune étape d’annulation vide ('+av+' → '+skUndoStack.length+')');
    skRepOk();
  }
  // V1.35.1 : « Ajuster » cliqué sur une copie — refusé AVANT de prendre une étape d'annulation. Avant : l'étape était prise
  // puis la coupe refusée ; le Ctrl+Z suivant ne faisait rien, et ce qu'on pouvait rétablir était perdu. Vrais clics.
  {
    sk=neuf({a:{x:0,y:0},b:{x:20,y:0},u:{x:10,y:-5},v:{x:10,y:25}},[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'lv',t:'line',p1:'u',p2:'v'}]);
    const q=rep(sk,{mode:'lin',src:['l1'],copies:1,dist:10,ang:90}),lig=()=>sk.entities.filter(x=>x.t==='line').length; // la copie est en y = 10, coupée en x = 10 par le trait vertical
    skView.cx=10;skView.cy=10;skView.s=4;skUpdateTols();
    const C=(wx,wy)=>{const r=svg.getBoundingClientRect(),p=w2s(wx,wy);return [r.left+p[0],r.top+p[1]];};
    const E=(t,p,ex)=>Object.assign({type:t,button:0,buttons:0,shiftKey:false,ctrlKey:false,altKey:false,metaKey:false,detail:1,pointerId:1,clientX:p[0],clientY:p[1],preventDefault(){},stopPropagation(){}},ex||{});
    const clic=(x,y)=>{svg.dispatchEvent(E('pointermove',C(x,y)));svg.dispatchEvent(E('pointerdown',C(x,y),{buttons:1}));svg.dispatchEvent(E('pointerup',C(x,y)));};
    skUndoStack.length=0;skRedoStack.length=0;
    skPushUndo();sk.points.w={x:40,y:40};sk.points.w2={x:50,y:40};sk.entities.push({id:'lw',t:'line',p1:'w',p2:'w2'});afterEdit();skUndoTrans(); // un trait posé puis annulé : une étape à rétablir
    const u0=skUndoStack.length,r0=skRedoStack.length,n0=lig();
    skTool='trim';clic(15,10);
    att(cop(sk,skRepRec(sk,q.id)).length===1&&lig()===n0&&/Copie d’une répétition/.test(skMsg),'Ajuster sur une copie : refusé, avec la raison (« '+skMsg+' »)');
    att(skUndoStack.length===u0&&skRedoStack.length===r0&&r0===1,'… sans étape d’annulation vide ('+u0+' → '+skUndoStack.length+'), et ce qui pouvait être rétabli le reste ('+r0+' → '+skRedoStack.length+')');
    clic(15,0);skTool='select';
    att(skUndoStack.length===u0+1&&pres(Math.max(sk.points[entById(sk,'l1').p1].x,sk.points[entById(sk,'l1').p2].x),10),'Ajuster sur l’original : il est coupé, avec son étape ('+u0+' → '+skUndoStack.length+')');
  }
  if(ATT.length){P.push('ECHECS ('+ATT.length+') :');ATT.forEach(m=>P.push('  ✗ '+m));}else P.push('TOUT EST CONFORME');
  return P.join('\n');
};
const out=vm.runInContext('('+R.toString()+')()',ctx,{filename:'repetition.js'});
console.log(out);process.exit(/ECHECS/.test(out)?1:0);
