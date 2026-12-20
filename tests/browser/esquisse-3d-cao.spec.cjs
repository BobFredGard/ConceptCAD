// Esquisse 3D du mode CAO (V1.21.0, src/56) : la barre d'outils de l'esquisse à plat, dans l'espace. Formes,
// spline et poignée, contraintes, cotes, retouches, arête projetée ; l'outil de l'assemblage ne change pas.
'use strict';
const {test,expect}=require('@playwright/test');

test('Esquisse 3D du mode CAO : outils, contraintes, cotes',async({page})=>{
  const err=[];page.on('pageerror',e=>err.push('pageerror : '+e.message+' '+(e.stack||'').split('\n')[1]));page.on('dialog',d=>d.accept('AB'));page.setDefaultTimeout(20000);
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady===true,null,{timeout:200000});
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
  const S=()=>page.evaluate(()=>{const s=e3List()[0];return s?JSON.parse(JSON.stringify({cao:s.cao,L:s.lines,E:s.ents,R:s.rels,D:s.dims,pts:s.pts,on:!!e3Mode,outil:e3Mode&&e3Mode.outil,pick:e3Mode&&e3Mode.pick,msg:faceEl.textContent})):null;});
  const at=P=>page.evaluate(P=>{const v=new THREE.Vector3(...P).project(camera),r=renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];},P);
  const click=async(P,b)=>{const [x,y]=await at(P);await page.mouse.move(x-3,y);await page.mouse.move(x,y);await page.waitForTimeout(30);await page.mouse.click(x,y,b?{button:b}:{});};
  const o=k=>page.locator('#e3cRuban [data-k='+k+']').click(),plan=k=>page.locator('#e3Bar [data-a=pl][data-k='+k+']').click(),mode=k=>page.locator('#e3Bar [data-a=mode][data-k="'+k+'"]').click();
  const image=n=>page.screenshot({path:'test-results/esq3d-cao-'+n+'.png'}),vue=async(p,t)=>{await page.evaluate(([p,t])=>{camera.position.set(...p);controls.target.set(...t);controls.update();},[p,t]);await page.waitForTimeout(250);};

  // 1. la barre remplace le ruban
  await page.locator('#mfRibbon .mfRb[data-fi="Esquisse/Esquisse 3D"]').click();
  await expect(page.locator('#e3cRuban')).toBeVisible();await expect(page.locator('#mfRibbon')).toBeHidden();
  expect((await S()).cao).toBe(true);await vue([190,-230,170],[20,10,15]);

  // 2. deux lignes dans deux plans, puis un congé R 8 et sa cote
  await click([0,0,0]);await page.keyboard.press('x');await page.keyboard.type('60');await page.keyboard.press('Enter');
  await page.keyboard.press('z');await page.keyboard.type('50');await page.keyboard.press('Enter');await page.keyboard.press('Escape');
  let s=await S();expect(s.L.length).toBe(2);
  await o('fillet');await page.locator('#e3Bar [data-v=len]').fill('8');await image('1');await click([60,0,0]);
  s=await S();expect(s.E.filter(e=>e.t==='arc').length,s.msg).toBe(1);expect(s.D.some(d=>d.t==='rad'&&Math.abs(d.v-8)<1e-9)).toBe(true);

  // 3. spline à travers les plans, partie du haut ; clic droit : fin
  await o('spline');await click([60,0,50]);await plan('XY');await click([40,40,50]);await plan('YZ');await click([40,60,20]);await image('2');
  await page.mouse.click(400,650,{button:'right'});
  s=await S();const sp=s.E.find(e=>e.t==='spline');expect(sp,s.msg).toBeTruthy();expect(sp.pts.length).toBe(3);
  // poignée de tangence sur son 2e point
  await o('select');await click(s.pts[sp.pts[1]]);await page.getByText('Ajouter une poignée de tangence').click();
  s=await S();expect(s.L.filter(l=>l.hd===sp.id).length).toBe(1);await image('3');

  // 4. tangence entre la dernière ligne et la spline
  await page.keyboard.press('Escape');await o('tan');
  const mil=await page.evaluate(id=>{const s=e3List()[0],c=e3cCurve(s,e3cEnt(s,id));return c.at(.75);},sp.id);
  await click([60,0,30]);await click(mil);
  s=await S();expect(s.R.some(r=>r.t==='tan'&&(r.a===sp.id||r.b===sp.id)),s.msg).toBe(true);

  // 5. rectangle, cercle coté par la valeur tapée, oblong, polygone, texte, point
  await page.keyboard.press('Escape');await vue([60,-420,260],[60,20,0]);
  const n0=s.L.length;
  await o('rect');await plan('XY');await click([-80,-60,0]);await page.keyboard.type('40');await page.keyboard.press('Tab');await page.keyboard.type('30');await page.keyboard.press('Enter');
  s=await S();expect(s.L.length,s.msg).toBe(n0+4);expect(s.D.filter(d=>d.t==='len').map(d=>d.v).sort((a,b)=>a-b).slice(-2)).toEqual([30,40]);
  await o('circle');await click([140,-40,0]);await page.keyboard.type('30');await page.keyboard.press('Enter');
  s=await S();expect(s.D.some(d=>d.t==='dia'&&d.v===30),s.msg).toBe(true);const ce=s.E.find(e=>e.t==='circle');
  await o('slot');await click([110,30,0]);await click([150,30,0]);await click([130,40,0]);
  s=await S();expect(s.E.filter(e=>e.t==='arc').length,s.msg).toBe(3);
  await o('polygon');await click([-60,60,0]);await click([-40,60,0]);
  s=await S();expect(s.R.filter(r=>r.t==='onc').length,s.msg).toBe(5);
  await o('cpoint');await click([0,80,0]);await o('text');await click([100,90,0]);await page.waitForTimeout(600);
  s=await S();expect(s.E.filter(e=>e.t==='text').length,s.msg).toBe(1);await image('4');

  // 6. cote à la main sur le cercle changée à 20, décalage, ajuster
  await page.evaluate(id=>{const s=e3List()[0],d=s.dims.find(q=>q.t==='dia');e3Edit('x',c=>e3DimSet(c,d.id,20));e3Refresh();},ce.id);
  expect(await page.evaluate(id=>{const s=e3List()[0];return e3cRay(e3cEnt(s,id),s.pts);},ce.id)).toBeCloseTo(10,3);
  await o('offset');await click([150,-40,0]);await page.keyboard.type('5');await page.keyboard.press('Enter');
  s=await S();expect(s.D.some(d=>d.t==='off'&&d.v===5),s.msg).toBe(true);
  const nl=s.L.length;await o('trim');await click([-60,-60,0]);s=await S();expect(s.L.length,s.msg).toBe(nl-1);
  await page.keyboard.press('Control+z');expect((await S()).L.length).toBe(nl);

  // 7. choisir deux traits puis une contrainte ; effacer
  await o('select');await click([-60,-60,0]);expect((await S()).pick.length).toBe(1);await image('5');await page.keyboard.press('Delete');expect((await S()).L.length).toBe(nl-1);

  // 8. fin, réouverture, puis l'outil de l'assemblage, inchangé
  await page.locator('#e3cRuban [data-k=fin]').click();expect((await S()).on).toBe(false);await expect(page.locator('#mfRibbon')).toBeVisible();await image('6');
  await page.evaluate(()=>e3Open(e3List()[0].id));expect((await S()).outil).toBe('select');await expect(page.locator('#e3cRuban')).toBeVisible();await page.evaluate(()=>e3Close());
  await page.evaluate(()=>e3Open(null));await expect(page.locator('#e3cRuban')).toHaveCount(0);expect(await page.evaluate(()=>!!e3Mode.cao)).toBe(false);await page.evaluate(()=>e3Close());
  expect(err).toEqual([]);
});

test('Esquisse 3D du mode CAO : plan d’une face, arête projetée, intersection',async({page})=>{
  const err=[];page.on('pageerror',e=>err.push('pageerror : '+e.message+' '+(e.stack||'').split('\n')[1]));page.setDefaultTimeout(20000);
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady===true,null,{timeout:200000});
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
  await page.evaluate(()=>{ // cylindre Ø 40 × 30
    const sk={id:'s'+(doc.nextId++),name:'E1',plane:'XY',points:{c:{x:0,y:0}},entities:[{id:'e1',t:'circle',pc:'c',r:20}],constraints:[],dims:[],seq:10,visible:false};doc.sketches.push(sk);
    doc.features.push({id:'f'+(doc.nextId++),name:'Cyl',type:'extrude',sketchId:sk.id,op:'add',distance:30,visible:true});markDirty();rebuild();});
  await page.waitForFunction(()=>builtEngine==='exact'&&rebuildDepth===0&&builtVersion===_docVersion&&!!(occLive&&occLive.shape),null,{timeout:60000});
  await page.evaluate(()=>{$('btnSketch3d').click();camera.position.set(90,-120,110);controls.target.set(0,0,15);controls.update();});await page.waitForTimeout(300);
  const at=P=>page.evaluate(P=>{const v=new THREE.Vector3(...P).project(camera),r=renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];},P);
  const click=async P=>{const [x,y]=await at(P);await page.mouse.move(x-3,y);await page.mouse.move(x,y);await page.waitForTimeout(30);await page.mouse.click(x,y);},o=k=>page.locator('#e3cRuban [data-k='+k+']').click();
  const S=()=>page.evaluate(()=>{const s=e3List()[0];return {E:s.ents,L:s.lines,pts:s.pts,R:s.rels,msg:faceEl.textContent,pl:e3Mode.pl};});
  await o('project');await click([20*Math.cos(-.8),20*Math.sin(-.8),30]);
  let s=await S();expect(s.E.length,s.msg).toBe(1);expect(s.E[0].t).toBe('circle');expect(s.pts[s.E[0].c]).toEqual([0,0,30]);expect(!!(s.E[0].src&&s.E[0].src.n)).toBe(true);
  await page.locator('#e3Bar [data-a=face]').click();await click([5,-5,30]);s=await S();expect(s.pl,s.msg).toBe('FACE');
  await o('rect');await click([-8,-8,30]);await click([6,6,30]);s=await S();expect(s.L.length,s.msg).toBe(4);
  for(const l of s.L)expect(s.pts[l.a][2]).toBeCloseTo(30,6);
  await o('isect');await page.locator('#e3Bar [data-a=mode][data-k=corps]').click();await page.locator('#e3Bar [data-a=pl][data-k=XZ]').click();await click([3,-3,30]);
  s=await S();expect(s.L.length,s.msg).toBeGreaterThan(6);await page.screenshot({path:'test-results/esq3d-cao-piece.png'});
  // la pièce change : l'arête reprise suit
  await page.evaluate(()=>{e3Close();doc.features[0].distance=45;markDirty();rebuild();});await page.waitForFunction(()=>builtEngine==='exact'&&rebuildDepth===0&&builtVersion===_docVersion&&!!(occLive&&occLive.shape),null,{timeout:60000});
  await page.evaluate(()=>{e3Open(e3List()[0].id);});
  const z=await page.evaluate(()=>{const s=e3List()[0];return [s.pts[s.ents[0].c][2],faceEl.textContent];});expect(z[0],z[1]).toBeCloseTo(45,6);
  expect(err).toEqual([]);
});

test('Balayage le long d’une esquisse 3D : créé, modifié, annulé',async({page})=>{
  const err=[];page.on('pageerror',e=>err.push('pageerror : '+e.message+' '+(e.stack||'').split('\n')[1]));page.on('dialog',d=>d.accept());page.setDefaultTimeout(20000);
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady===true,null,{timeout:200000});
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
  await page.evaluate(()=>{ // profil Ø 6 dans le plan YZ, puis chemin 3D : ligne et spline tangente
    doc.sketches.push({id:'skP',name:'Profil',plane:'YZ',origin:[0,0,0],axU:[0,1,0],axV:[0,0,1],axN:[1,0,0],points:{c:{x:0,y:0}},entities:[{id:'e1',t:'circle',pc:'c',r:3}],constraints:[],dims:[],seq:10,visible:true});
    $('btnSketch3d').click();e3Edit('x',c=>{const a=e3AddLine(c,[0,0,0],[40,0,0]),s=e3cSpline(c,[[40,0,0],[70,20,20],[70,60,50]],{});return e3cCon(c,'tan',[a.id,s.id])===true;});e3Close();$('btnSweep').click();});
  const pret=()=>page.waitForFunction(()=>builtEngine==='exact'&&rebuildDepth===0&&builtVersion===_docVersion&&!!(occLive&&occLive.shape),null,{timeout:60000});await pret();
  const V=()=>page.evaluate(()=>{const G=new occt.GProp_GProps_1();occt.BRepGProp.VolumeProperties_1(occLive.shape,G,false,false,false);const m=G.Mass();G.delete();return m/(9*Math.PI)/e3cChaine(e3List()[0]).len;});
  expect(await page.evaluate(()=>doc.features.map(f=>[f.type,f.pathId===e3List()[0].id]))).toEqual([['sweep',true]]);expect(await V()).toBeCloseTo(1,2);
  await page.evaluate(()=>{try{fdynOk();}catch(e){}camera.position.set(180,-200,140);controls.target.set(40,20,20);controls.update();});await page.waitForTimeout(300);await page.screenshot({path:'test-results/esq3d-balayage.png'});
  const v0=await page.evaluate(()=>builtVersion);
  await page.evaluate(()=>{e3Open(e3List()[0].id);e3Edit('long',c=>e3SetLen(c,c.lines[0].id,60));e3Close();});await pret();
  expect(await page.evaluate(()=>builtVersion)).not.toBe(v0);expect(await V()).toBeCloseTo(1,2);
  await page.keyboard.press('Control+z');await page.waitForFunction(()=>Math.abs(e3LineLen(e3List()[0],e3List()[0].lines[0])-40)<1e-6);await pret();expect(await V()).toBeCloseTo(1,2);
  expect(err).toEqual([]);
});
