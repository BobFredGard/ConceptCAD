// Esquisse à plat (V1.28.0, src/50-esquisse-7 et 8) : s'accrocher sans « Projeter » aux autres esquisses, à plat et 3D, et aux
// arêtes courbes de la pièce ; les choisir, les coter ; y lâcher un point glissé ; suivi quand la source change.
'use strict';
const {test,expect}=require('@playwright/test');
const at=(page,x,y)=>page.evaluate(([x,y])=>{const r=svg.getBoundingClientRect(),p=w2s(x,y);return [r.left+p[0],r.top+p[1]];},[x,y]);
async function clic(page,x,y,dx,dy){const [a,b]=await at(page,x,y);await page.mouse.move(a+(dx||0)-6,b+(dy||0));await page.mouse.move(a+(dx||0),b+(dy||0));await page.waitForTimeout(40);await page.mouse.click(a+(dx||0),b+(dy||0));await page.waitForTimeout(40);}
const outil=(page,t)=>page.evaluate(t=>{skEscapeToSelect();skTool=t;},t);
const S=page=>page.evaluate(()=>{const s=skEdit||doc.sketches.find(s=>s.id==='sT');return JSON.parse(JSON.stringify({P:s.points,E:s.entities,C:s.constraints,D:s.dims,sel:skSel,selX:skSelX}));});
const pret=page=>page.waitForFunction(()=>builtEngine==='exact'&&rebuildDepth===0&&builtVersion===_docVersion&&!!(occLive&&occLive.shape),null,{timeout:60000});

test('Esquisse à plat : accroche et choix des autres esquisses et des arêtes',async({page})=>{
  const err=[];page.on('pageerror',e=>err.push(e.message+' '+(e.stack||'').split('\n')[1]));page.setDefaultTimeout(20000);
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady===true,null,{timeout:200000});
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
  await page.evaluate(()=>{
    const X={constraints:[],dims:[]},sk=(id,name,o)=>doc.sketches.push(Object.assign({id,name,plane:'XY'},JSON.parse(JSON.stringify(X)),o));
    sk('sC','Base',{points:{c:{x:0,y:0}},entities:[{id:'e1',t:'circle',pc:'c',r:20}],seq:10,visible:false});
    doc.features.push({id:'fC',name:'Cyl',type:'extrude',sketchId:'sC',op:'add',distance:30,visible:true});
    sk('sP','Profil',{points:{a:{x:-70,y:30},b:{x:-40,y:45},c:{x:60,y:30},p:{x:-70,y:-40},q:{x:-50,y:-25},r:{x:-30,y:-45}},
      entities:[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'c1',t:'circle',pc:'c',r:11},{id:'s1',t:'spline',pts:['p','q','r']}],seq:30,visible:true});
    sk('sH','Cachée',{points:{a:{x:60,y:-50},b:{x:80,y:-50}},entities:[{id:'l1',t:'line',p1:'a',p2:'b'}],seq:30,visible:false});
    sk('sT','Tracé',{points:{},entities:[],seq:10,visible:true});
    e3Open(null,true);e3Edit('x',c=>{e3AddLine(c,[40,-30,5],[75,-20,33]);e3cCircle(c,[20,-55,12],[0,0,1],[28,-55,12]);return true;});e3Close();markDirty();rebuild();});
  await pret(page);await page.evaluate(()=>openSketch('sT'));await page.waitForTimeout(900);
  await page.evaluate(()=>{$('skSnap').checked=false;skView.cx=0;skView.cy=0;skView.s=4;skUpdateTols();drawSketch2D();});
  // 1. ligne : bout d'un trait à plat → bout d'un trait 3D → sur la spline
  await outil(page,'line');
  {const [x,y]=await at(page,-40,45);await page.mouse.move(x+9,y-3);await page.mouse.move(x+5,y-3);await page.waitForTimeout(60);
    expect(await page.locator('svg text',{hasText:'point de « Profil »'}).count()).toBe(1);await page.screenshot({path:'test-results/accroche-2d.png'});}
  await clic(page,-40,45,5,-3);await clic(page,75,-20,-5,4);
  const sp=await page.evaluate(()=>{const k=doc.sketches.find(s=>s.id==='sP'),h=skSplineClosest(k,k.entities[2],-58,-28);return [h.x,h.y];});
  await clic(page,...sp,2,2);await page.evaluate(()=>skEscapeToSelect());
  let s=await S(page),L=s.E.filter(e=>e.t==='line'&&!e.construction),m=JSON.stringify(s);expect(L.length,m).toBe(2);
  const pt=id=>[s.P[id].x,s.P[id].y],pres=(A,B,d)=>expect(Math.hypot(A[0]-B[0],A[1]-B[1]),JSON.stringify([A,B])).toBeLessThan(d);
  pres(pt(L[0].p1),[-40,45],1e-6);pres(pt(L[0].p2),[75,-20],1e-6);
  expect(s.E.filter(e=>e.skSrc).map(e=>[e.t,e.skSrc.sk||'3D',!!e.construction])).toEqual([['cpoint','sP',true],['cpoint','3D',true],['spline','sP',true]]);
  expect(s.C.some(c=>c.type==='onspline'&&c.p===L[1].p2),m).toBe(true);
  const ecart=()=>page.evaluate(p=>{const k=doc.sketches.find(s=>s.id==='sP'),q=doc.sketches.find(s=>s.id==='sT').points[p];return skSplineClosest(k,k.entities[2],q.x,q.y).d;},L[1].p2);
  expect(await ecart()).toBeLessThan(.02);
  // ce qui est caché n'attire pas
  expect(await page.evaluate(()=>{skTool='line';const h=skPlHit(skEdit,60,-50);skTool='select';return h;})).toBe(null);
  // 2. Sélection : trait à plat puis (Ctrl) cercle 3D ; un seul Ctrl+Z par élément repris
  const n0=s.E.length;await clic(page,-62,34,0,0);await page.keyboard.down('Control');await clic(page,20,-47);await page.keyboard.up('Control');
  s=await S(page);m=JSON.stringify(s);expect(s.E.length,m).toBe(n0+2);const li=s.E[n0],ci=s.E[n0+1];
  expect([li.t,li.skSrc.ent,ci.t,ci.skSrc.s3!=null,ci.r,s.sel.id===li.id,s.selX.length],m).toEqual(['line','l1','circle',true,8,true,1]);
  await page.keyboard.press('Control+z');expect((await S(page)).E.length).toBe(n0+1);await page.keyboard.press('Control+y');expect((await S(page)).E.length).toBe(n0+2);
  // 3. cote sur un cercle d'une autre esquisse
  await outil(page,'dim');await clic(page,60+11*Math.SQRT1_2,30+11*Math.SQRT1_2);
  s=await S(page);expect(s.E.some(e=>e.t==='circle'&&e.skSrc&&e.skSrc.ent==='c1'),JSON.stringify(s)).toBe(true);await page.keyboard.press('Escape');await page.keyboard.press('Escape');await outil(page,'select');
  // 4. point glissé, lâché sur l'arête ronde de la pièce : il y reste tenu
  await page.evaluate(()=>{skPushUndo();const a=addPoint(skEdit,-30,5),b=addPoint(skEdit,-45,12);skEdit.entities.push({id:'LX',t:'line',p1:a,p2:b});afterEdit();skSel=null;});
  s=await S(page);const A=s.E.find(e=>e.id==='LX').p1;
  {const [x,y]=await at(page,-30,5),[u,v]=await at(page,-20*Math.cos(.3),20*Math.sin(.3));await page.mouse.move(x,y);await page.mouse.down();for(let i=1;i<=10;i++){await page.mouse.move(x+(u-3-x)*i/10,y+(v+1-y)*i/10);await page.waitForTimeout(16);}await page.mouse.up();await page.waitForTimeout(60);}
  s=await S(page);m=JSON.stringify(s);expect(Math.hypot(...pt(A)),m).toBeCloseTo(20,5);expect(s.C.some(c=>c.type==='oncircle'&&c.p===A),m).toBe(true);
  await page.screenshot({path:'test-results/accroche-2d-fin.png'});
  expect(await page.locator('text=quasi-dupliqué').count()).toBe(0); // le bout de « Profil » et son trait, repris tous les deux
  // 5. les sources bougent : tout suit (esquisse à plat, esquisse 3D) ; annuler le geste 3D ramène le tracé
  await page.evaluate(()=>{closeSketch(true);const k=doc.sketches.find(s=>s.id==='sP');k.points.b.y=52;k.points.q.y=-18;markDirty();rebuild();});await pret(page);
  s=await S(page);pres(pt(L[0].p1),[-40,52],1e-5);expect(await ecart()).toBeLessThan(.02);
  await page.evaluate(()=>{docCheckpoint();e3Open(e3List()[0].id);e3Edit('bout',c=>{const l=c.lines[0];c.pts[l.b][0]=82;return true;});e3Close();});await pret(page);
  s=await S(page);pres(pt(L[0].p2),[82,-20],1e-5);
  await page.evaluate(()=>docUndo());await pret(page);s=await S(page);pres(pt(L[0].p2),[75,-20],1e-5);
  // 6. pas de boucle : l'esquisse « Base », qui porte la pièce, ne se voit pas offrir ce qui est posé dessus
  expect(await page.evaluate(()=>{doc.sketches.push({id:'sD',name:'Dessus',plane:'FACE',origin:[0,0,30],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],host:{feat:'fC'},points:{a:{x:0,y:0},b:{x:5,y:5}},entities:[{id:'l',t:'line',p1:'a',p2:'b'}],constraints:[],dims:[],seq:9,visible:true});
    const n=id=>{_skpCache=null;return skpItems(doc.sketches.find(s=>s.id===id)).map(i=>i.S.id);};return [n('sC').includes('sD'),n('sT').includes('sD'),n('sP').includes('sT'),n('sC').includes('sP')];})).toEqual([false,true,false,true]);
  expect(err).toEqual([]);
});
