// V1.15.0 : droite « Charnière » tracée dans l'esquisse 3D, puis bâti avec ses portes, dans le vrai navigateur.
const {test,expect}=require('@playwright/test');
test.use({viewport:{width:1600,height:900}});
test('droite « Charnière », bâti à deux vantaux, écartement par la serrure',async({page})=>{
  test.setTimeout(240000);
  const err=[];page.on('pageerror',e=>err.push(String(e)));
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady,null,{timeout:120000});
  await page.evaluate(()=>{
    const s=e3New(doc),C=[[0,0],[1400,0],[1400,600],[0,600]];
    C.forEach(([x,y],i)=>{const n=C[(i+1)%4];[[[x,y,0],[x,y,1000]],[[x,y,100],[n[0],n[1],100]],[[x,y,1000],[n[0],n[1],1000]]].forEach(l=>e3AddLine(s,l[0],l[1]));});
    doc.esq3d=[s];e3Open(s.id);mfFitAllSafe();
    function mfFitAllSafe(){camera.position.set(700,-2400,1300);controls.target.set(700,300,500);controls.update();}
  });
  const at=p=>page.evaluate(p=>{camera.updateMatrixWorld();const v=new THREE.Vector3(...p).project(camera),r=renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];},p);
  const click=async p=>{const q=await at(p);await page.mouse.move(...q);await page.mouse.click(...q);};
  const S=()=>page.evaluate(()=>{const s=e3Cur();return {n:s.lines.length,h:s.lines.filter(l=>l.hinge).map(l=>[s.pts[l.a],s.pts[l.b]]),aux:e3Mode.aux};});
  // première droite : du bas vers le haut, à côté du montant gauche
  await click([0,0,100]);
  await page.locator('#e3Bar [data-a=aux]').click();await page.keyboard.press('x');await page.keyboard.type('30');await page.keyboard.press('Enter');
  await page.locator('#e3Bar [data-a=hinge]').click();expect((await S()).aux).toBe('h');
  await expect(page.locator('#e3Bar [data-a=hinge]')).toHaveAttribute('aria-pressed','true');await expect(page.locator('#e3Bar [data-a=aux]')).toHaveAttribute('aria-pressed','false');
  await page.keyboard.press('z');await page.keyboard.type('900');await page.keyboard.press('Enter');
  let s=await S();expect(s.h).toEqual([[[30,0,100],[30,0,1000]]]);expect(s.aux).toBe(false);
  await page.keyboard.press('Escape');await page.waitForTimeout(300);await page.screenshot({path:'test-results/portes-1.png'});
  // la seconde : une ligne ordinaire, changée en charnière dans le panneau
  await page.evaluate(()=>{e3Edit('essai',c=>e3AddLine(c,[1370,0,150],[1370,0,950]));const q=e3Cur();e3Mode.selL=q.lines[q.lines.length-1].id;e3Refresh();renderProps();});
  await page.locator('#props .pnl-row',{hasText:'Charnière de porte'}).locator('input').check();
  expect((await S()).h.length).toBe(2);await page.screenshot({path:'test-results/portes-2.png'});
  await page.locator('#e3Bar [data-a=fin]').click();
  // bâti : réglages des portes, deux vantaux
  await page.evaluate(()=>{[...document.querySelectorAll('#props button')].find(b=>/Bâti en profilés/.test(b.textContent)).click();});
  const f=k=>page.locator('#stdDlg [data-k='+k+']');
  await f('ferm').selectOption('bat');await expect(f('ecart')).toHaveAttribute('placeholder','2');await expect(page.locator('#stdDlg .stdPrev')).toContainText('2 mm entre les deux vantaux');
  await f('ferm').selectOption('comp');await f('poig').selectOption('p133');
  await expect(page.locator('#stdDlg .stdPrev')).toContainText('5 mm entre les deux vantaux');await expect(page.locator('#stdDlg .stdPrev')).toContainText('4 charnières, 1 fermeture, 2 poignées');
  await f('ferm').scrollIntoViewIfNeeded();await page.screenshot({path:'test-results/portes-3.png'});
  await page.locator('#stdDlg [data-b=go]').click();
  await page.waitForFunction(()=>asm&&asm.comps.some(c=>c.doc&&c.doc.bati&&asmInstances(c.id).length>40),null,{timeout:120000});
  await page.locator('#stdDlg [data-b=x]').click();await page.evaluate(()=>{asmSelId=null;asmNotify();camera.position.set(100,-1900,1500);controls.target.set(700,200,500);controls.update();});
  await page.waitForTimeout(2500);await page.screenshot({path:'test-results/portes-4.png'});
  await page.evaluate(()=>{camera.position.set(600,-700,900);controls.target.set(720,0,560);controls.update();});await page.waitForTimeout(800);await page.screenshot({path:'test-results/portes-5.png'});
  await page.evaluate(()=>{camera.position.set(-250,-500,1150);controls.target.set(60,0,880);controls.update();});await page.waitForTimeout(800);await page.screenshot({path:'test-results/portes-6.png'});
  expect(err).toEqual([]);
});
