// V1.17.3 — catégorie « Profilés et bâtis » : ses icônes, seulement en Assembler ; Esquisse 3D passe en Modéliser
const {test,expect}=require('@playwright/test');
test.use({viewport:{width:1600,height:900}});
test('catégorie « Profilés et bâtis » du bandeau',async({page})=>{
  test.setTimeout(200000);
  await page.addInitScript(()=>localStorage.setItem('minifusion_rbpins',JSON.stringify({'Composants/Portes':0})));
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady,null,{timeout:120000});
  const G=page.locator('#mfRibbon .mfGrp',{has:page.locator('.mfRb[data-fi="Profilés et bâtis/Bâti"]')}),ic=n=>G.locator('.mfRb[data-fi="Profilés et bâtis/'+n+'"]');
  await expect(G).toBeHidden();
  await page.evaluate(()=>{asmEnsure();asmEnter();});
  await expect(G).toBeVisible();await expect(ic('Profilés')).toBeVisible();await expect(ic('Bâti')).toBeVisible();
  await expect(ic('Portes')).toBeHidden(); // rangée dans la liste avant la V1.17.3 : elle y reste
  await page.evaluate(()=>mfRbPinSet('Profilés et bâtis/Portes',true));await expect(ic('Portes')).toBeVisible();
  expect(await page.evaluate(()=>[...document.querySelectorAll('#mfRibbon .mfGrp')].filter(g=>g.offsetParent).map(g=>g.querySelector('.mfGrpT').textContent).join())).toBe('Composants,Profilés et bâtis');
  await expect(page.locator('#mfRibbon .mfRb[data-fi^="Composants/Bâti"]')).toHaveCount(0);
  await page.screenshot({path:'test-results/cat-1.png'});
  await page.setViewportSize({width:1280,height:800});await page.waitForTimeout(300);await page.screenshot({path:'test-results/cat-2.png'});await page.setViewportSize({width:1600,height:900});
  await ic('Bâti').click();await expect.poll(()=>page.evaluate(()=>(document.getElementById('stdDlg')||{dataset:{}}).dataset.grp)).toBe('bati');
  await page.reload();await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady,null,{timeout:120000});
  await page.evaluate(()=>{asmEnsure();asmEnter();});await ic('Esquisse 3D').click();
  await expect.poll(()=>page.evaluate(()=>!!e3Mode&&asmMode)).toBe('part');await expect(G).toBeHidden();
});
test.describe('téléphone',()=>{
  test.use({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  test('la catégorie au doigt',async({page})=>{
    test.setTimeout(200000);await page.goto('/ConceptCAD.html');
    await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady,null,{timeout:120000});
    await page.evaluate(()=>{asmEnsure();asmEnter();});await page.waitForTimeout(500);await page.screenshot({path:'test-results/cat-3.png'});
  });
});
