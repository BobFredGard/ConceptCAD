// Répétition dans l'esquisse (V1.29.0, src/50-esquisse-99) : à la souris et au clavier — linéaire, grille, motif de motif en
// circulaire, symétrie ; réglage par double-clic, exemplaire enlevé, annuler, fichier rouvert, extrusion.
'use strict';
const {test,expect}=require('@playwright/test');
const at=(page,x,y)=>page.evaluate(([x,y])=>{const r=svg.getBoundingClientRect(),p=w2s(x,y);return [r.left+p[0],r.top+p[1]];},[x,y]);
async function clic(page,x,y,n){const [a,b]=await at(page,x,y);await page.mouse.move(a-6,b);await page.mouse.move(a,b);await page.waitForTimeout(40);await page.mouse.click(a,b,n?{clickCount:n}:undefined);await page.waitForTimeout(60);}
const S=page=>page.evaluate(()=>{const s=skEdit||doc.sketches.find(s=>s.id==='sT');return JSON.parse(JSON.stringify({P:s.points,E:s.entities,D:s.dims,sel:skSel,tool:skTool}));});
const pret=page=>page.waitForFunction(()=>builtEngine==='exact'&&rebuildDepth===0&&builtVersion===_docVersion&&!!(occLive&&occLive.shape),null,{timeout:60000});
const champ=(page,k)=>page.locator('#skRepBar [data-k="'+k+'"]');
const mettre=async(page,k,v)=>{await champ(page,k).fill(String(v));await page.waitForTimeout(30);};
const vol=page=>page.evaluate(()=>Math.abs(occShapeVolume(occLive.shape)));

test('Répétitions dans l’esquisse : grille, motif autour d’un centre, symétrie',async({page})=>{
  const err=[];page.on('pageerror',e=>err.push(e.message+' '+(e.stack||'').split('\n')[1]));page.setDefaultTimeout(20000);
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady===true,null,{timeout:200000});
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
  await page.evaluate(()=>{doc.sketches.push({id:'sT',name:'Tracé',plane:'XY',visible:true,seq:20,
      points:{c:{x:30,y:10},a:{x:-70,y:-60},b:{x:70,y:-60},d:{x:70,y:60},e:{x:-70,y:60}},constraints:[],dims:[{id:'dd',type:'diameter',ent:'e1',value:6}],
      entities:[{id:'e1',t:'circle',pc:'c',r:3},{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'d'},{id:'l3',t:'line',p1:'d',p2:'e'},{id:'l4',t:'line',p1:'e',p2:'a'}]});
    openSketch('sT');});
  await page.waitForTimeout(700);
  await page.evaluate(()=>{$('skSnap').checked=false;skView.cx=0;skView.cy=0;skView.s=4;skUpdateTols();drawSketch2D();});
  const copies=async(id)=>(await S(page)).E.filter(e=>e.rep===id);
  // 1. touche M, un clic sur le cercle, grille 2 × 2, Entrée
  await page.keyboard.press('m');expect((await S(page)).tool).toBe('rep');await expect(page.locator('#skRepBar')).toBeVisible();
  await clic(page,33,10);await expect(champ(page,'n')).toHaveText('2 copies');
  await mettre(page,'qty',2);await mettre(page,'dist','12,5');await champ(page,'lin2').click();await mettre(page,'dist2',12);
  await expect(champ(page,'n')).toHaveText('3 copies');await page.screenshot({path:'test-results/repetition-apercu.png'});
  await champ(page,'dist2').press('Enter');
  let s=await S(page),r1=s.E.find(e=>e.t==='rep');expect(r1,JSON.stringify(s.E)).toMatchObject({copies:1,dist:12.5,copies2:1,dist2:12,lin2:true});
  expect((await copies(r1.id)).map(e=>[s.P[e.pc].x,s.P[e.pc].y])).toEqual([[42.5,10],[30,22],[42.5,22]]);
  // 2. l'outil reste : clic sur une copie = tout le motif, autour de l'origine
  await clic(page,45.5,22);await champ(page,'circ').click();await mettre(page,'qty',4);await page.screenshot({path:'test-results/repetition-motif.png'});await champ(page,'ok').click();
  s=await S(page);const r2=s.E.filter(e=>e.t==='rep')[1];expect(r2).toMatchObject({mode:'circ',src:[r1.id],copies:3,angle:360});expect((await copies(r2.id)).length).toBe(12);
  await page.keyboard.press('Escape');expect((await S(page)).tool).toBe('select');await expect(page.locator('#skRepBar')).toBeHidden();
  // 3. double-clic sur une copie : réglage en direct ; clic sur une copie = enlevée ; Ctrl+Z réglage par réglage
  await clic(page,45.5,10,2);await expect(page.locator('#skRepBar')).toContainText('✎');
  await mettre(page,'dist',15);expect((await copies(r2.id)).length).toBe(12);s=await S(page);expect(s.P[s.E.find(e=>e.rep===r1.id&&e.rk==='1,0').pc].x).toBe(45);
  await clic(page,48,22);await expect(champ(page,'n')).toHaveText('2 copies · 1 enlevée');expect((await copies(r2.id)).length).toBe(9);
  await page.screenshot({path:'test-results/repetition-reglage.png'});
  await page.keyboard.press('Enter');expect((await S(page)).tool).toBe('select');
  const etat=async()=>[(await S(page)).E.find(e=>e.t==='rep').dist,(await copies(r2.id)).length];
  await page.keyboard.press('Control+z');expect(await etat()).toEqual([15,12]);await page.keyboard.press('Control+z');expect(await etat()).toEqual([12.5,12]);
  await page.keyboard.press('Control+y');await page.keyboard.press('Control+y');s=await S(page);expect([s.E.find(e=>e.t==='rep').dist,(await copies(r2.id)).length]).toEqual([15,9]);
  // 4. glisser l'original : tout suit ; glisser une copie : elle reste
  {const [x,y]=await at(page,30,10),[u,v]=await at(page,27,12);await page.mouse.move(x,y);await page.mouse.down();for(let i=1;i<=6;i++)await page.mouse.move(x+(u-x)*i/6,y+(v-y)*i/6);await page.mouse.up();}
  s=await S(page);expect(s.P.c.x).toBeCloseTo(27,0);const c1=s.P[s.E.find(e=>e.rep===r1.id&&e.rk==='1,0').pc];expect(c1.x-s.P.c.x).toBeCloseTo(15,9);
  {const [x,y]=await at(page,c1.x,c1.y);await page.mouse.move(x,y);await page.mouse.down();await page.mouse.move(x+30,y+30,{steps:5});await page.mouse.up();}
  s=await S(page);const c2=s.P[s.E.find(e=>e.rep===r1.id&&e.rk==='1,0').pc];expect([c2.x,c2.y]).toEqual([c1.x,c1.y]);
  // 5. Suppr sur une copie du motif circulaire : cet exemplaire part
  {const e=s.E.find(e=>e.rep===r2.id&&e.rk==='2');await page.keyboard.press('Escape');await clic(page,s.P[e.pc].x+3,s.P[e.pc].y);await page.keyboard.press('Delete');}
  expect((await copies(r2.id)).length).toBe(6);await page.screenshot({path:'test-results/repetition-fin.png'});
  expect(await page.locator('text=quasi-dupliqué').count()).toBe(0);
  // 6. extrusion : 1 + 2 + 6 = 9 trous ; puis une quantité change et la pièce suit ; fichier rouvert
  await page.evaluate(()=>{closeSketch(true);doc.features.push({id:'fT',name:'Plaque',type:'extrude',sketchId:'sT',op:'add',distance:10,visible:true});markDirty();rebuild();});await pret(page);
  expect(await vol(page)).toBeCloseTo((140*120-9*Math.PI*9)*10,1);
  await page.evaluate(id=>{const k=doc.sketches.find(s=>s.id==='sT');skRepRec(k,id).skip=[];solveSketch(k);markDirty();rebuild();},r1.id);await pret(page);
  expect(await vol(page)).toBeCloseTo((140*120-12*Math.PI*9)*10,1);
  // 7. symétrie par un trait choisi, contour entier
  await page.evaluate(()=>{doc.features=[];doc.sketches=[{id:'sT',name:'Demi',plane:'XY',visible:true,seq:20,constraints:[],dims:[],points:{a:{x:10,y:0},b:{x:40,y:0},c:{x:40,y:20},d:{x:10,y:35}},
      entities:[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'c'},{id:'l3',t:'line',p1:'c',p2:'d'},{id:'ax',t:'line',p1:'a',p2:'d',construction:true}]}];openSketch('sT');});
  await page.waitForTimeout(700);await page.evaluate(()=>{$('skSnap').checked=false;skView.cx=0;skView.cy=0;skView.s=5;skUpdateTols();drawSketch2D();});
  await page.locator('#skToolbar [data-tool="rep"]').click();await champ(page,'mir').click();await clic(page,25,0);
  await champ(page,'ax').selectOption('t');await clic(page,10,15);await page.screenshot({path:'test-results/repetition-miroir.png'});await page.keyboard.press('Enter');
  s=await S(page);expect(s.E.filter(e=>e.rep).length,JSON.stringify(s.E)).toBe(3);expect(s.E.find(e=>e.t==='rep').ax).toBe('ax');
  expect(await page.evaluate(()=>{const r=skRegions(skEdit);return[r.length,Math.round(r[0].area)];})).toEqual([1,2*30*20+30*15]);
  expect(err).toEqual([]);
});
