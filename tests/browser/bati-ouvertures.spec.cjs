// V1.16.0 : icône « Portes » — ouvertures du bâti désignées à la souris, portes inégales, vitres, dans le vrai navigateur.
const {test,expect}=require('@playwright/test');
test.use({viewport:{width:1600,height:900}});
test('icône « Portes » : clic dans une ouverture, deux portes inégales vitrées, vitre fixe, retrait, annulation',async({page})=>{
  test.setTimeout(300000);
  const err=[];page.on('pageerror',e=>err.push(String(e)));
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady,null,{timeout:120000});
  // bâti de 1400 × 600 × 1000, donné par ses dimensions, déplacé dans l'assemblage
  await page.evaluate(()=>{asmEnsure();asmEnter();const ow=batOwner(),r=batApply(ow,{src:'box',L:1400,P:600,H:1000},null);ow.occ.find(o=>o.comp===r.comp.id).fr.o=[200,100,0];asmBuildSnapshots();asmNotify();
    camera.position.set(500,-2300,1500);controls.target.set(900,300,500);controls.update();});
  const at=p=>page.evaluate(p=>{camera.updateMatrixWorld();const v=new THREE.Vector3(...p).project(camera),r=renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];},p);
  const B=()=>page.evaluate(()=>{const c=asm.comps.find(c=>c.doc&&c.doc.bati),b=c.doc.bati,k={};asmInstances(c.id).forEach(i=>{const s=asmComp(i.comp).doc.std;if(s)k[s.cat]=(k[s.cat]||0)+1;});return {baies:b.p.baies.map(x=>[x.type,x.larg,x.vit]),k};});
  await page.locator('.mfRb',{hasText:'Portes'}).first().click();
  await expect(page.locator('#stdDlg .ouvMsg')).toContainText('Cliquez dans une ouverture');
  const f=k=>page.locator('#stdDlg [data-k='+k+']');
  await f('type').selectOption('2');await f('sym').selectOption('');await f('larg').fill('450');await f('larg').press('Tab');await f('vit').selectOption('1');
  await f('ferm').selectOption('comp');await f('poig').selectOption('p133');
  const av=await at([900,122,600]);await page.mouse.move(av[0]-3,av[1]);await page.waitForTimeout(120);await page.mouse.move(...av);await page.waitForTimeout(200);
  expect(await page.evaluate(()=>batOuv.hov&&batOuv.hov.n.map(Math.round).join())).toBe('0,-1,0');
  await page.screenshot({path:'test-results/ouv-1.png'});
  await page.mouse.click(...av);await expect(page.locator('#stdDlg .ouvMsg')).toContainText('✓ Posé',{timeout:120000});
  let b=await B();expect(b.baies).toEqual([['2',450,true]]);expect(b.k.vitre).toBe(2);expect(b.k.rexHinge).toBe(4);expect(b.k.rexLock).toBe(1);expect(b.k.rexHandle).toBe(2);
  await page.waitForTimeout(1500);await page.screenshot({path:'test-results/ouv-2.png'});
  // reprise : largeurs égales
  await f('sym').selectOption('1');await page.locator('#stdDlg [data-b=go]').click();await expect(page.locator('#stdDlg .ouvMsg')).toContainText('Mis à jour',{timeout:120000});
  expect((await B()).baies).toEqual([['2','',true]]);
  // vitre fixe sur le côté gauche
  await page.evaluate(()=>{camera.position.set(-1700,-900,1300);controls.target.set(700,300,500);controls.update();});await page.waitForTimeout(300);
  await page.evaluate(()=>{batOuv.sel=null;batOuv.tout=true;batOuv.draw();});await f('type').selectOption('fixe');
  const cg=await at([222,400,560]);await page.mouse.move(...cg);await page.mouse.click(...cg);await expect(page.locator('#stdDlg .ouvMsg')).toContainText('✓ Posé',{timeout:120000});
  b=await B();expect(b.baies.map(x=>x[0])).toEqual(['2','fixe']);expect(b.k.vitre).toBe(3);
  await page.waitForTimeout(1500);await page.screenshot({path:'test-results/ouv-3.png'});
  // à côté : rien ; puis retrait et annulation
  await page.mouse.click(340,820);await expect(page.locator('#stdDlg .ouvMsg')).toContainText('Cliquez dans une ouverture');expect((await B()).baies.length).toBe(2);
  await page.mouse.click(...cg);await expect(page.locator('#stdDlg .ouvMsg')).toContainText('reprise');
  await page.locator('#stdDlg [data-b=sup]').click();await expect(page.locator('#stdDlg .ouvMsg')).toContainText('Retiré',{timeout:120000});expect((await B()).k.vitre).toBe(2);
  await page.locator('#stdDlg [data-b=x]').click();
  expect(await page.evaluate(()=>[batOuv,!!asmScene.getObjectByName('batOuv')])).toEqual([null,false]);
  await page.keyboard.press('Control+z');await page.waitForTimeout(1500);expect((await B()).k.vitre).toBe(3);
  // fenêtre du bâti : garde les portes
  await page.locator('.mfRb',{hasText:'Bâti'}).first().click();await expect(page.locator('#stdDlg .stdPrev')).toContainText('3 vitres');
  await page.screenshot({path:'test-results/ouv-4.png'});await page.locator('#stdDlg [data-b=list]').click();await expect(page.locator('#stdDlg .batList')).toContainText('Découpes');await page.screenshot({path:'test-results/ouv-5.png'});
  expect(err).toEqual([]);
});
test.describe('téléphone',()=>{
  test.use({viewport:{width:390,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  test('« Portes et vitres » au doigt',async({page})=>{
    test.setTimeout(240000);
    const err=[];page.on('pageerror',e=>{if(!/setPointerCapture/.test(e.message))err.push(e.message);});
    await page.goto('/ConceptCAD.html?mobile=1');
    await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady&&!skEdit&&rebuildDepth===0&&mfmOn,null,{timeout:120000});
    await page.evaluate(()=>{const s=e3New(doc),C=[[0,0],[900,0],[900,600],[0,600]];C.forEach(([x,y],i)=>{const n=C[(i+1)%4];[[[x,y,0],[x,y,1000]],[[x,y,100],[n[0],n[1],100]],[[x,y,1000],[n[0],n[1],1000]]].forEach(l=>e3AddLine(s,l[0],l[1]));});
      doc.esq3d=[s];asmEnsure();batApply(batOwner(),{src:'sk'},null);asmBuildSnapshots();sel={kind:'sketch3d',id:s.id};renderProps();camera.position.set(-900,-2200,1500);controls.target.set(450,300,500);controls.update();document.getElementById('mfmSheet').dataset.h='peek';mfmSheetOpen('props');});
    await page.locator('#props button',{hasText:'Portes et vitres'}).tap();
    await page.locator('#stdDlg [data-k=vit]').selectOption('1');await page.waitForTimeout(400);
    const pts=await page.evaluate(()=>{const top=document.getElementById('stdDlg').getBoundingClientRect().top,r=renderer.domElement.getBoundingClientRect();camera.updateMatrixWorld();
      const at=p=>{const v=new THREE.Vector3(...p).project(camera);return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];};return {top,all:[0,900].flatMap(x=>[0,600].flatMap(y=>[0,1000].map(z=>at([x,y,z])))),c:at([450,0,550])};});
    await page.screenshot({path:'test-results/ouv-tel-0.png'});expect(await page.evaluate(()=>camera.far>camera.position.distanceTo(new THREE.Vector3(450,300,500))+700)).toBe(true); // rien de coupé au loin
    expect(pts.all.every(p=>p[0]>0&&p[0]<390&&p[1]>40&&p[1]<pts.top),JSON.stringify(pts)).toBe(true); // tout le bâti au-dessus de la fenêtre
    await page.touchscreen.tap(...pts.c);await expect(page.locator('#stdDlg .ouvMsg')).toContainText('✓ Posé',{timeout:120000});
    await page.waitForTimeout(800);await page.screenshot({path:'test-results/ouv-tel.png'});
    expect(await page.evaluate(()=>asm.comps.find(c=>c.doc&&c.doc.bati).doc.bati.p.baies.map(b=>[b.type,b.vit,b.n.map(Math.round).join()]))).toEqual([['g',true,'0,-1,0']]);
    expect(err).toEqual([]);
  });
});
