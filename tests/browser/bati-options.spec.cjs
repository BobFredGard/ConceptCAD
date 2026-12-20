// V1.17.0 : portes et vitres dans l'arbre ; matière et options par porte ou pour tout le bâti, dans le vrai navigateur.
const {test,expect}=require('@playwright/test');
test.use({viewport:{width:1600,height:900}});
test('porte et vitre choisies dans l’arbre, options propres, tout le bâti, retrait',async({page})=>{
  test.setTimeout(300000);
  const err=[];page.on('pageerror',e=>err.push(String(e)));
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady,null,{timeout:120000});
  await page.evaluate(()=>{asmEnsure();asmEnter();const ow=batOwner(),r=batApply(ow,{src:'box',L:1400,P:600,H:1000,ferm:'comp',poig:'p133'},null),B=r.comp.doc.bati;
    const L=batOuvCadre(batSegs(ow,B.p),B.p),O=n=>L.find(q=>asmV.dot(q.n,n)>.99),p=batP(B.p);p.baies=[batBaieIci(O([0,-1,0]),{type:'2',vit:true}),batBaieIci(O([-1,0,0]),{type:'fixe'})];
    batApply(ow,p,r.comp.id,[]);asmBuildSnapshots();asmNotify();camera.position.set(-900,-2300,1500);controls.target.set(600,300,500);controls.update();});
  const V=()=>page.evaluate(()=>asmInstances(asm.comps.find(c=>c.doc.bati).id).map(i=>asmComp(i.comp)).filter(batEstVitre).map(x=>x.doc.std.st.mat).sort().join());
  const node=t=>page.locator('#tree .tnode',{hasText:t}).first();
  // bâti : choisi dans l'arbre, ses portes sont dans l'arbre et dans le panneau
  await node('Bâti 1:1').click();await expect(page.locator('#props')).toContainText('🚪 Porte 1:1');await expect(page.locator('#props')).toContainText('🪟 Vitre');
  await expect(node('Porte 1:1')).toBeVisible();await expect(node('Vitres')).toBeVisible();await page.screenshot({path:'test-results/opt-1.png'});
  // porte : un clic dans l'arbre
  await node('Porte 1:1').click();await expect(page.locator('#props')).toContainText('se règlent ensemble');
  await page.waitForTimeout(800);await page.screenshot({path:'test-results/opt-2.png'});
  await page.locator('#props [data-k=vmat]').selectOption('fume');await expect.poll(V,{timeout:120000}).toBe('fume,fume,pmma');
  expect(await page.evaluate(()=>asmOcc(asmSelId).name)).toBe('Porte 1:1');await page.waitForTimeout(1500);await page.screenshot({path:'test-results/opt-3.png'});
  // vitre enlevée puis remise depuis le panneau de la porte : la matière choisie est gardée
  await page.locator('#props [data-k=vit]').selectOption('');await expect.poll(V,{timeout:120000}).toBe('pmma');await page.waitForTimeout(600);await page.screenshot({path:'test-results/opt-6.png'});
  await page.locator('#props [data-k=vit]').selectOption('1');await expect.poll(V,{timeout:120000}).toBe('fume,fume,pmma');
  // équerres de la porte : cachées d'office, extérieures au choix, puis retour
  const EQ=()=>page.evaluate(()=>asm.comps.filter(c=>c.doc.porte).map(d=>d.occ.filter(o=>{const s=asmComp(o.comp).doc.std;return s&&s.cat==='rexBrk';}).length).join());
  await expect(page.locator('#props [data-k=peq]')).toHaveValue('int');const eq0=await EQ();
  await page.locator('#props [data-k=peq]').selectOption('une');await expect.poll(EQ,{timeout:120000}).not.toBe(eq0);await page.waitForTimeout(600);await page.screenshot({path:'test-results/opt-7.png'});
  await page.locator('#props [data-k=peq]').selectOption('int');await expect.poll(EQ,{timeout:120000}).toBe(eq0);
  // options de la porte : fenêtre sur la bonne ouverture, réglée pour ces portes seulement
  await page.locator('#props button',{hasText:'Options de la porte'}).click();
  const f=k=>page.locator('#stdDlg [data-k='+k+']');await expect(f('type')).toHaveValue('2');await expect(f('tout')).toHaveValue('');await expect(f('vmat')).toHaveValue('fume');
  await f('poig').selectOption('p195');await page.locator('#stdDlg [data-b=go]').click();await expect(page.locator('#stdDlg .ouvMsg')).toContainText('Mis à jour',{timeout:120000});
  expect(await page.evaluate(()=>{const p=asm.comps.find(c=>c.doc.bati).doc.bati.p;return [p.poig,p.baies[0].o.poig,p.baies[0].o.vmat];})).toEqual(['p133','p195','fume']);
  await page.waitForTimeout(1200);await page.screenshot({path:'test-results/opt-4.png'});
  await page.locator('#stdDlg [data-b=raz]').click();await expect(f('poig')).toHaveValue('p133');await page.locator('#stdDlg [data-b=x]').click(); // pas validé : rien ne change
  expect(await V()).toBe('fume,fume,pmma');
  // vitre fixe : tout le bâti
  await node('Bâti 1:1').click();await page.locator('#props button',{hasText:'🪟 Vitre'}).click();await page.waitForTimeout(500);await page.screenshot({path:'test-results/opt-5.png'});
  await page.locator('#props [data-k=tout]').selectOption('1');await page.locator('#props [data-k=vmat]').selectOption('pc');await expect.poll(V,{timeout:120000}).toBe('pc,pc,pc');
  await expect(page.locator('#props button',{hasText:'Options de la vitre'})).toBeVisible();
  // retrait de la vitre fixe, puis annulation
  page.on('dialog',d=>d.accept());await page.locator('#props button',{hasText:'Retirer'}).click();await expect.poll(V,{timeout:120000}).toBe('pc,pc');
  await page.keyboard.press('Control+z');await expect.poll(V,{timeout:120000}).toBe('pc,pc,pc');
  // clic dans la vue, à l'intérieur du bâti : la porte
  await page.evaluate(()=>{const r=asm.comps.find(c=>c.id===asm.root),b=r.occ[0].id;asmShow([b],'asm',null);});await page.waitForTimeout(600);
  const at=await page.evaluate(()=>{camera.updateMatrixWorld();const v=new THREE.Vector3(350,0,600).project(camera),r=renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];});
  await page.mouse.click(...at);await page.waitForTimeout(400);expect(await page.evaluate(()=>asmSelId&&asmOcc(asmSelId).name)).toBe('Porte 1:1');
  expect(err).toEqual([]);
});
