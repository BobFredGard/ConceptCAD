// V1.18.0 — commande « Plateau » : pose, débord, arbre, panneau, retrait ; téléphone
const {test,expect}=require('@playwright/test');
const pret=async page=>{await page.goto('/ConceptCAD.html');await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady,null,{timeout:120000});
  await page.evaluate(()=>{asmEnsure();asmEnter();batApply(batOwner(),{src:'box',L:1400,P:700,H:900},null);asmBuildSnapshots();asmNotify();asmFit();});};
const nom=page=>page.evaluate(()=>{const c=asm.comps.find(c=>c.doc.bati),o=c.occ.find(o=>batEstPlateau(asmComp(o.comp)));return o?asmComp(o.comp).name:'';});
test.describe('PC',()=>{
  test.use({viewport:{width:1600,height:900}});
  test('plateau posé, réglé, retiré',async({page})=>{
    test.setTimeout(200000);await pret(page);
    await page.locator('#mfRibbon .mfRb[data-fi="Profilés et bâtis/Plateau"]').click();
    await page.locator('#stdDlg [data-b=go]').click();await expect.poll(()=>nom(page)).toBe('Plateau 1400 × 700 × 30');
    await page.locator('#stdDlg [data-k=plaBord]').selectOption('1');await page.locator('#stdDlg [data-k=plaDeb]').fill('50');await page.locator('#stdDlg [data-k=plaDeb]').press('Tab');
    await page.locator('#stdDlg [data-b=go]').click();await expect.poll(()=>nom(page)).toBe('Plateau 1500 × 800 × 30');
    await page.waitForTimeout(700);await page.screenshot({path:'test-results/pla-1.png'});
    await page.locator('#stdDlg [data-b=x]').click();
    await page.evaluate(()=>{asmSelId=null;asmNotify();});await page.waitForTimeout(500);await page.screenshot({path:'test-results/pla-0.png'});
    // dans l'arbre : sa ligne, sous le bâti ; un clic montre ses réglages
    await page.evaluate(()=>{const c=asm.comps.find(c=>c.doc.bati);asmShow([asmRoot().occ[0].id],'asm');});
    await page.locator('.tnode',{hasText:'Plateau 1500'}).first().click();
    await expect(page.locator('#props [data-k=plaEp]')).toHaveValue('30');await page.waitForTimeout(500);await page.screenshot({path:'test-results/pla-2.png'});
    await page.locator('#props [data-k=plaEp]').fill('40');await page.locator('#props [data-k=plaEp]').press('Tab');await expect.poll(()=>nom(page)).toBe('Plateau 1500 × 800 × 40');
    await page.locator('#props [data-k=plaBord]').selectOption('');await expect.poll(()=>nom(page)).toBe('Plateau 1400 × 700 × 40');
    page.on('dialog',d=>d.accept());await page.locator('#props button',{hasText:'Retirer'}).click();await expect.poll(()=>nom(page)).toBe('');
  });
});
test.describe('téléphone',()=>{
  test.use({viewport:{width:390,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:2});
  test('plateau au doigt, depuis la fiche de l’esquisse 3D',async({page})=>{
    test.setTimeout(200000);await page.goto('/ConceptCAD.html?mobile=1');
    await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady&&!skEdit&&rebuildDepth===0&&mfmOn,null,{timeout:120000});
    await page.evaluate(()=>{const s=e3New(doc),C=[[0,0],[900,0],[900,600],[0,600]];C.forEach(([x,y],i)=>{const n=C[(i+1)%4];[[[x,y,0],[x,y,800]],[[x,y,100],[n[0],n[1],100]],[[x,y,800],[n[0],n[1],800]]].forEach(l=>e3AddLine(s,l[0],l[1]));});
      doc.esq3d=[s];asmEnsure();batApply(batOwner(),{src:'sk'},null);asmBuildSnapshots();sel={kind:'sketch3d',id:s.id};renderProps();camera.position.set(-900,-2200,1500);controls.target.set(450,300,500);controls.update();document.getElementById('mfmSheet').dataset.h='peek';mfmSheetOpen('props');});
    await page.locator('#props button',{hasText:'Plateau'}).tap();await page.waitForTimeout(400);await page.screenshot({path:'test-results/pla-3.png'});
    await page.locator('#stdDlg [data-b=go]').tap();await expect.poll(()=>nom(page)).toBe('Plateau 945 × 645 × 30');await expect(page.locator('#stdDlg')).toHaveCount(0);
    await page.waitForTimeout(700);await page.screenshot({path:'test-results/pla-4.png'});
  });
});
