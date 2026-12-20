// V1.20.0 — Tôlerie : forme 3D → faces et arêtes au clic → déplié, DXF, vue du plan qui suit la pièce
'use strict';
const fs=require('fs');
const {test,expect}=require('@playwright/test');
test.use({viewport:{width:1600,height:900}});
test('bac en tôle, déplié, DXF et plan',async({page})=>{
  test.setTimeout(240000);
  const err=[];page.on('pageerror',e=>err.push(e.message));
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady,null,{timeout:200000});
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
  const pret=()=>page.waitForFunction(()=>builtEngine==='exact'&&rebuildDepth===0&&builtVersion===_docVersion&&!!(occLive&&occLive.shape),null,{timeout:60000});
  await page.evaluate(()=>{
    newSketch('XY');const sk=skEdit,P=[[0,0],[100,0],[100,80],[0,80]].map(([x,y])=>addPoint(sk,x,y));
    for(let i=0;i<4;i++)sk.entities.push({id:'L'+i,t:'line',p1:P[i],p2:P[(i+1)%4]});
    closeSketch(true);addFeature({id:uid('ex'),type:'extrude',name:'Bloc',sketchId:sk.id,op:'add',distance:30});sel={kind:null,id:null};markDirty();rebuild();
  });
  await pret();
  const vue=z=>page.evaluate(z=>{const c=controls.target;c.set(50,40,15);camera.position.set(50+150,40-170,15+z);camera.lookAt(c);controls.update&&controls.update();camera.updateMatrixWorld();},z);
  const ecran=p=>page.evaluate(p=>{camera.updateMatrixWorld();const r=renderer.domElement.getBoundingClientRect(),v=new THREE.Vector3(...p).project(camera);return{x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height};},p);
  const clic=async p=>{const q=await ecran(p);await page.mouse.move(q.x,q.y);await page.mouse.click(q.x,q.y);};
  // bouton du bandeau, sa fiche
  const bt=page.locator('#mfRibbon .mfRb[data-fi="Modifier/Tôlerie"]');await expect(bt).toBeVisible();await bt.click();
  expect(await page.evaluate(()=>coqueMode&&coqueMode.kind)).toBe('tole');
  await vue(-150);await page.waitForTimeout(400);await clic([50,40,0]);
  await expect.poll(()=>page.evaluate(()=>!!(coqueMode&&coqueMode.base))).toBe(true);
  await vue(150);await page.waitForTimeout(400);await clic([50,40,30]);
  expect(await page.evaluate(()=>[coqueMode.faces.length,coqueMode._aff.err||'',coqueMode._aff.n])).toEqual([1,'',4]);
  await expect(page.locator('#tolFlan')).toHaveText('Déplié : 153,05 × 133,05 mm');
  await page.screenshot({path:'test-results/tole-1.png'});
  // une arête : pliée → fendue → pliée ; l'arête du fond ne peut être fendue que si la face tient ailleurs
  await clic([100,0,15]);
  expect(await page.evaluate(()=>[coqueMode.plies.length,coqueMode._aff.err||'',coqueMode._aff.n])).toEqual([1,'',4]);
  await page.screenshot({path:'test-results/tole-2.png'});
  await page.locator('#props button',{hasText:'Effacer'}).click();
  // rayon trop grand : message, rien d'appliqué
  await page.locator('#tol_ray').fill('40');await page.locator('#tol_ray').press('Tab');
  await expect(page.locator('#tolErr')).toContainText('rayon');await expect(page.locator('#props button.primary')).toBeDisabled();
  await page.locator('#tol_ray').fill('2');await page.locator('#tol_ray').press('Tab');await expect(page.locator('#tolErr')).toHaveCount(0);
  await page.locator('#props button.primary').click();await pret();
  const f=()=>page.evaluate(()=>{const f=doc.features.find(tolEst),r=f&&tolDeplieDe(f);return f&&{nom:f.name,err:f._err||r.err||'',W:r.d&&+r.d.W.toFixed(2),H:r.d&&+r.d.H.toFixed(2),n:r.d&&r.d.contours.length,v:+occShapeVolume(occLive.shape).toFixed(0)};});
  expect(await f()).toEqual({nom:'Tôlerie · ép. 2 mm · R 2',err:'',W:153.05,H:133.05,n:1,v:34186});
  // déplié et DXF
  await expect(bt).toHaveClass(/mfOn/);
  await page.locator('#tolBtnDeplie').click();await expect(page.locator('#tolDlg svg')).toBeVisible();await page.screenshot({path:'test-results/tole-3.png'});
  const [dl]=await Promise.all([page.waitForEvent('download'),page.locator('#tolDlg button',{hasText:'DXF'}).click()]);
  const dxf=fs.readFileSync(await dl.path(),'latin1');expect(dxf).toContain('PLI_BAS');expect(dxf.trim().endsWith('EOF')).toBe(true);
  // mise au plan
  await page.locator('#tolDlg button',{hasText:'Plan du déplié seul'}).click();
  const vp=()=>page.evaluate(()=>doc.mep.sheets.flatMap(s=>s.views).filter(v=>v.dxf&&v.dxf.tole).map(v=>[+v.dxf.bbox.w.toFixed(1),v.dxf.rev]));
  await expect.poll(vp).toEqual([[153,1]]);await expect(page.locator('.mepPli')).toHaveText(Array(4).fill('90° bas R2'));await page.waitForTimeout(1500);await page.screenshot({path:'test-results/tole-4.png'});
  expect(await page.evaluate(()=>doc.mep.sheets.map(s=>s.views.length))).toEqual([1]); // lui uniquement
  // cote posée à la souris entre les deux bords extrêmes
  const bord=q=>page.evaluate(q=>{const v=doc.mep.sheets[0].views[0],E=v.dxf.els.filter(e=>e.t==='L'&&Math.abs(e.x1-e.x2)<1e-6).sort((a,b)=>a.x1-b.x1),e=q?E[E.length-1]:E[0],sv=document.querySelector('.mepPli').ownerSVGElement,p=sv.createSVGPoint();
    p.x=v.x+e.x1*v.scale;p.y=v.y+(e.y1*.7+e.y2*.3)*v.scale;const s=p.matrixTransform(document.querySelector('.mepPli').parentNode.getScreenCTM());return{x:s.x,y:s.y};},q);
  await page.evaluate(()=>mepSetTool('dim'));
  for(const q of [0,1]){const s=await bord(q);await page.mouse.move(s.x,s.y);await page.mouse.click(s.x,s.y);}
  {const s=await bord(0);await page.mouse.move(s.x+180,s.y+160);await page.mouse.click(s.x+180,s.y+160);}
  await page.waitForTimeout(400);await page.screenshot({path:'test-results/tole-6.png'});
  const cote=()=>page.evaluate(()=>[...document.querySelectorAll('.mepDimT')].map(t=>t.textContent.trim()).filter(Boolean));
  expect((await cote()).join()).toContain('153.05');
  await page.evaluate(()=>mepSetTool('select'));
  // la forme change : tôle, déplié et plan suivent
  await page.evaluate(()=>{mfWs('cao');doc.features.find(x=>x.type==='extrude').distance=50;markDirty();rebuild();});await pret();
  expect(await f()).toMatchObject({err:'',W:193.05,H:173.05});
  await page.evaluate(()=>mfWs('plan'));await expect.poll(vp).toEqual([[193,2]]);
  await expect.poll(async()=>(await cote()).join()).toContain('193.05'); // la cote suit

  // planche avec d'autres vues : « seul » rouvre la sienne, « Ajouter » pose à côté des autres ; icône du PLAN
  const deplie=async t=>{await page.locator('#mfRibbon .mfRb[data-fi="Vues/Déplié"]').click();await page.locator('#tolDlg button',{hasText:t}).click();};
  const pl=()=>page.evaluate(()=>[doc.mep.cur,...doc.mep.sheets.map(s=>s.views.length)]);
  await page.evaluate(()=>mepAddSheet());await page.waitForTimeout(500);await page.evaluate(()=>{if(!doc.mep.sheets[1].views.length)mepAddViewStd('front');});
  const n1=(await pl())[2];await deplie('Ajouter à la planche');await expect.poll(pl).toEqual([1,1,n1+1]);
  await page.screenshot({path:'test-results/tole-7.png'});
  await deplie('Plan du déplié seul');await expect.poll(pl).toEqual([0,1,n1+1]);
  await page.evaluate(()=>{doc.mep.sheets.splice(0,1);doc.mep.cur=0;});await deplie('Plan du déplié seul');await expect.poll(pl).toEqual([1,n1+1,1]);
  // un trou ajouté après la tôlerie est dans le déplié
  await page.evaluate(()=>{
    mfWs('cao');newSketch('XY');const sk=skEdit,c=addPoint(sk,50,40);sk.entities.push({id:'C1',t:'circle',pc:c,r:6});closeSketch(true);
    addFeature({id:uid('ex'),type:'extrude',name:'Trou',sketchId:sk.id,op:'cut',distance:5});markDirty();rebuild();});await pret();
  expect(await f()).toMatchObject({err:'',W:193.05,n:2});
  // modifier : les choix reviennent ; Échap laisse tout
  await page.evaluate(()=>enterCoqueMode(doc.features.find(tolEst)));
  await expect.poll(()=>page.evaluate(()=>coqueMode&&coqueMode._aff&&[coqueMode.faces.length,coqueMode.base._ord>=0,coqueMode._aff.err||'',coqueMode._aff.n])).toEqual([1,true,'',4]);
  await page.screenshot({path:'test-results/tole-5.png'});
  await page.keyboard.press('Escape');await pret();expect(await f()).toMatchObject({err:'',W:193.05,n:2});
  // annuler jusqu'avant la tôlerie, puis rétablir
  await page.evaluate(()=>{sel={kind:'feature',id:doc.features.find(tolEst).id};renderProps();});
  await page.locator('#tol_thick').fill('3');await page.locator('#tol_thick').press('Tab');await pret();
  expect((await f()).nom).toBe('Tôlerie · ép. 3 mm · R 2');
  await page.evaluate(()=>document.activeElement.blur());await page.keyboard.press('Control+z');await pret();expect((await f()).nom).toBe('Tôlerie · ép. 2 mm · R 2');
  expect(err).toEqual([]);
});
// V1.24.0 — dents entre parois et fond : arêtes du fond fendues au clic, réglages, déplié, réglage depuis les propriétés
test('dents d’assemblage',async({page})=>{
  test.setTimeout(240000);
  const err=[];page.on('pageerror',e=>err.push(e.message));
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady,null,{timeout:200000});
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
  const pret=()=>page.waitForFunction(()=>builtEngine==='exact'&&rebuildDepth===0&&builtVersion===_docVersion&&!!(occLive&&occLive.shape),null,{timeout:60000});
  await page.evaluate(()=>{
    newSketch('XY');const sk=skEdit,P=[[0,0],[200,0],[200,120],[0,120]].map(([x,y])=>addPoint(sk,x,y));
    for(let i=0;i<4;i++)sk.entities.push({id:'L'+i,t:'line',p1:P[i],p2:P[(i+1)%4]});
    closeSketch(true);addFeature({id:uid('ex'),type:'extrude',name:'Bloc',sketchId:sk.id,op:'add',distance:50});sel={kind:null,id:null};markDirty();rebuild();
  });
  await pret();
  const vue=(x,y,z)=>page.evaluate(([x,y,z])=>{const c=controls.target;c.set(100,60,25);camera.position.set(100+x,60+y,25+z);camera.lookAt(c);controls.update&&controls.update();camera.updateMatrixWorld();},[x,y,z]);
  const clic=async p=>{const q=await page.evaluate(p=>{camera.updateMatrixWorld();const r=renderer.domElement.getBoundingClientRect(),v=new THREE.Vector3(...p).project(camera);return{x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height};},p);await page.mouse.move(q.x,q.y);await page.mouse.click(q.x,q.y);};
  await page.locator('#mfRibbon .mfRb[data-fi="Modifier/Tôlerie"]').click();
  await vue(150,-230,-230);await page.waitForTimeout(400);await clic([100,60,0]);
  await expect.poll(()=>page.evaluate(()=>!!(coqueMode&&coqueMode.base))).toBe(true);
  await vue(150,-230,230);await page.waitForTimeout(400);await clic([100,60,50]);
  await page.locator('#tol_dents').selectOption('1');
  await expect(page.locator('#tolDents')).toContainText('Pas de dents');
  const etat=()=>page.evaluate(()=>[coqueMode._aff.err||'',coqueMode._aff.derr||'',coqueMode._aff.nDents]);
  await clic([100,0,0]); // avant fendu du fond : tenu par un côté, 5 dents de 20 tous les 20
  expect(await etat()).toEqual(['','',5]);
  await page.locator('#tol_dentL').fill('15');await page.locator('#tol_dentL').press('Tab');await page.locator('#tol_dentE').fill('16');await page.locator('#tol_dentE').press('Tab');
  expect(await etat()).toEqual(['','',6]);
  await page.locator('#tol_dentL').fill('2');await page.locator('#tol_dentL').press('Tab');await expect(page.locator('#tol_dentL')).toHaveValue('15'); // trop petit : refusé
  await page.waitForTimeout(300);await page.screenshot({path:'test-results/dents-1.png'});
  await page.locator('#props button.primary').click();await pret();await page.waitForTimeout(500);
  await page.evaluate(()=>{sel={kind:'feature',id:doc.features.find(tolEst).id};renderProps();});
  await expect(page.locator('#tol_dents')).toHaveValue('1');await page.screenshot({path:'test-results/dents-2.png'});
  await page.locator('#tolBtnDeplie').click();await expect(page.locator('#tolDlg svg')).toBeVisible();await page.screenshot({path:'test-results/dents-3.png'});
  await page.locator('#tolDlg button',{hasText:'Fermer'}).click();
  const v=()=>page.evaluate(()=>{const f=doc.features.find(tolEst);return [f._err||'',f.dents,f.dentL,f.dentE,+occShapeVolume(occLive.shape).toFixed(0)];});
  const a=await v();expect(a.slice(0,4)).toEqual(['',1,15,16]);
  await page.locator('#tol_dents').selectOption('0');await pret();const b=await v();expect(b[1]).toBe(0);expect(a[4]).toBeGreaterThan(b[4]);
  await page.evaluate(()=>document.activeElement.blur());await page.keyboard.press('Control+z');await pret();expect(await v()).toEqual(a);
  // modifier la fonction retrouve les dents
  await page.evaluate(()=>enterCoqueMode(doc.features.find(tolEst)));await expect(page.locator('#tol_dentL')).toHaveValue('15');expect((await etat())[2]).toBe(6);await page.keyboard.press('Escape');
  expect(err).toEqual([]);
});
// V1.25.0 — la pièce de Fred (esquisse, coque, tôlerie) : fond détaché, parois en 2, coupe déplacée au clic, onglets, DXF et plans par pièce
test('fond détaché et parois en morceaux',async({page})=>{
  test.setTimeout(240000);
  const err=[];page.on('pageerror',e=>err.push(e.message));
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady,null,{timeout:200000});
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
  const pret=()=>page.waitForFunction(()=>builtEngine==='exact'&&rebuildDepth===0&&builtVersion===_docVersion&&!!(occLive&&occLive.shape),null,{timeout:60000});
  await page.evaluate(()=>{
    newSketch('XY');const sk=skEdit,P=[[-74,-50],[-24,-50],[60,-28],[132,-28],[132,30],[56,30],[-16,54],[-74,54]].map(([x,y])=>addPoint(sk,x,y));
    for(let i=0;i<8;i++)sk.entities.push({id:'L'+i,t:'line',p1:P[i],p2:P[(i+1)%8]});
    closeSketch(true);addFeature({id:uid('ex'),type:'extrude',name:'Bloc',sketchId:sk.id,op:'add',distance:34});markDirty();rebuild();});
  await pret();
  await page.evaluate(()=>{
    const g=(x,z)=>{let r=null;occSubShapes(occLive.shape,'TopAbs_FACE').forEach(h=>{const q=occFaceRef(h);h.delete();if(q&&q.n[0]*x+q.n[2]*z>0.999&&(!z||z>0&&q.pos[2]>20||z<0&&q.pos[2]<1))r=q;});return r;};
    addFeature({id:uid('sh'),type:'xshell',name:'Coque',faces:[g(0,1),g(1,0)],thick:2,visible:true});sel={kind:null,id:null};markDirty();rebuild();});
  await pret();
  const vue=(x,y,z)=>page.evaluate(([x,y,z])=>{const c=controls.target;c.set(29,2,10);camera.position.set(29+x,2+y,10+z);camera.lookAt(c);controls.update&&controls.update();camera.updateMatrixWorld();},[x,y,z]);
  const clic=async p=>{const q=await page.evaluate(p=>{camera.updateMatrixWorld();const r=renderer.domElement.getBoundingClientRect(),v=new THREE.Vector3(...p).project(camera);return{x:r.left+(v.x+1)/2*r.width,y:r.top+(1-v.y)/2*r.height};},p);await page.mouse.move(q.x,q.y);await page.mouse.click(q.x,q.y);};
  await page.locator('#mfRibbon .mfRb[data-fi="Modifier/Tôlerie"]').click();
  await vue(60,-160,190);await page.waitForTimeout(400);await clic([20,5,2]); // le fond, par le dedans
  const etat=()=>page.evaluate(()=>{const A=coqueMode._aff;return [A.err||'',A.derr||'',A.nPieces,A.d&&(A.d.pieces||[A.d]).map(p=>p.plis.length)];});
  await expect.poll(()=>page.evaluate(()=>!!(coqueMode&&coqueMode.base))).toBe(true);
  expect(await etat()).toEqual(['','',1,[7]]);
  await expect(page.locator('#tol_morceaux')).toHaveCount(0);
  await page.locator('#tol_detache').selectOption('1');expect(await etat()).toEqual(['','',2,[0,6]]);
  await expect(page.locator('#tol_dents')).toHaveValue('1');await expect(page.locator('#tol_dentR')).toHaveValue('1');
  await page.locator('#tol_morceaux').selectOption('2');expect((await etat()).slice(0,3)).toEqual(['','',3]);
  await expect(page.locator('#tolFlan')).toContainText('3 pièces : Fond');
  // couper ailleurs : l'arête arrière gauche, au clic ; un bord du fond, lui, ne se plie pas
  await clic([-72,52,20]);const c=await etat();expect(c.slice(0,3)).toEqual(['','',3]);expect(c[3].slice(1).sort()).toEqual([2,3]);
  await clic([29,-34,2]);expect((await etat())[3]).toEqual(c[3]);
  await page.waitForTimeout(300);await page.screenshot({path:'test-results/fond-1.png'});
  await page.locator('#props button.primary').click();await pret();
  await page.evaluate(()=>{sel={kind:'feature',id:doc.features.find(tolEst).id};renderProps();});
  await page.evaluate(()=>{sel={kind:null,id:null};renderTree();});await vue(-40,-190,60);await page.waitForTimeout(600);await page.screenshot({path:'test-results/fond-2.png'});
  await page.evaluate(()=>{sel={kind:'feature',id:doc.features.find(tolEst).id};renderProps();});
  await page.locator('#tolBtnDeplie').click();await expect(page.locator('#tolDlg .ong button')).toHaveText(['Ensemble','Fond','Parois 1','Parois 2']);
  await page.screenshot({path:'test-results/fond-3.png'});
  const dx=async()=>{const [d]=await Promise.all([page.waitForEvent('download'),page.locator('#tolDlg button',{hasText:'DXF'}).click()]);return [d.suggestedFilename(),(fs.readFileSync(await d.path(),'latin1').match(/PLI_(HAUT|BAS)\s+6\s/g)||[]).length];};
  const D0=await dx();expect(D0[1]).toBe(5);
  await page.locator('#tolDlg .ong button',{hasText:'Parois 1'}).click();await expect(page.locator('#tolDlg .ong .on')).toHaveText('Parois 1');
  await page.screenshot({path:'test-results/fond-4.png'});
  const D1=await dx();expect(D1[0]).toContain('Parois1');expect(D1[1]).toBeLessThan(5);
  // une planche par pièce, puis l'ensemble sur la sienne
  await page.locator('#tolDlg .ong button',{hasText:'Ensemble'}).click();await page.locator('#tolDlg button',{hasText:'Un plan par pièce'}).click();
  const pl=()=>page.evaluate(()=>doc.mep.sheets.map(s=>[s.name,s.views.length,s.views[0]&&s.views[0].dxf.piece||0]));
  await expect.poll(pl).toEqual([['Fond',1,1],['Parois 1',1,2],['Parois 2',1,3]]);
  await page.waitForTimeout(800);await page.screenshot({path:'test-results/fond-5.png'});
  await page.locator('#mfRibbon .mfRb[data-fi="Vues/Déplié"]').click();await page.locator('#tolDlg button',{hasText:'Plan du déplié seul'}).click();
  await expect.poll(async()=>(await pl()).length).toBe(4);expect((await pl())[3].slice(1)).toEqual([1,0]);
  await page.waitForTimeout(800);await page.screenshot({path:'test-results/fond-6.png'});
  // la forme change : chaque planche suit ; depuis les propriétés, retour au fond attaché puis annuler
  await page.evaluate(()=>{mfWs('cao');doc.features.find(x=>x.type==='extrude').distance=44;markDirty();rebuild();});await pret();
  await page.evaluate(()=>mfWs('plan'));await expect.poll(()=>page.evaluate(()=>doc.mep.sheets.slice(1,3).map(s=>+s.views[0].dxf.bbox.h.toFixed(1)))).toEqual([43,43]);
  await page.evaluate(()=>{mfWs('cao');sel={kind:'feature',id:doc.features.find(tolEst).id};renderProps();});
  const np=()=>page.evaluate(()=>{const f=doc.features.find(tolEst),r=tolDeplieDe(f);return [f._err||r.err||'',r.d?(r.d.pieces||[r.d]).length:0];});
  expect(await np()).toEqual(['',3]);await page.locator('#tol_morceaux').selectOption('4');await pret();expect(await np()).toEqual(['',5]);
  await page.evaluate(()=>document.activeElement.blur());await page.keyboard.press('Control+z');await pret();expect(await np()).toEqual(['',3]);
  expect(err).toEqual([]);
});
