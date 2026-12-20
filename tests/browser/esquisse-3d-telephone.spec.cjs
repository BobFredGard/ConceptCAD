// Esquisse 3D au doigt (V1.12.0, src/55-esquisse-3d-telephone) : le cadre 1000 × 600 × 800 tracé sur un écran de
// téléphone avec de vrais événements tactiles, coté, puis bâti construit ; la vue tourne toujours au doigt.
'use strict';
const {test,expect}=require('@playwright/test');
test.use({viewport:{width:390,height:780},hasTouch:true,isMobile:true,deviceScaleFactor:2});

test('Esquisse 3D au doigt',async({page})=>{
  const err=[];page.on('pageerror',e=>{if(!/setPointerCapture/.test(e.message))err.push('pageerror : '+e.message);});/* clic rejoué au doigt (pointeur fictif, 99-mobile) : OrbitControls ne peut pas le capturer, voulu */page.on('dialog',d=>d.accept());page.setDefaultTimeout(30000);
  await page.goto('/ConceptCAD.html?mobile=1');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady===true,null,{timeout:200000});
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0&&mfmOn);
  const cdp=await page.context().newCDPSession(page);
  const T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(([x,y],i)=>({x,y,id:i}))});
  const at=P=>page.evaluate(P=>{const v=new THREE.Vector3(...P).project(camera),r=renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];},P);
  const tapXY=async p=>{await T('touchStart',[p]);await T('touchEnd',[]);};
  const tap=async P=>tapXY(await at(P));
  const tire=async(a,b)=>{await T('touchStart',[a]);for(let i=1;i<=6;i++)await T('touchMove',[[a[0]+(b[0]-a[0])*i/6,a[1]+(b[1]-a[1])*i/6]]);await page.waitForTimeout(60);await T('touchEnd',[]);};
  const S=()=>page.evaluate(()=>{const s=e3List()[0];return {on:!!e3Mode,n:s?s.lines.length:-1,p:s?Object.keys(s.pts).length:0,d:s&&s.dims?s.dims.map(d=>d.v).sort((a,b)=>a-b):[],from:e3Mode&&e3Mode.from,dof:s?e3StateOf(s).dof:-1};});
  const bar=(a,k)=>page.locator('#e3Bar [data-a="'+a+'"]'+(k?'[data-k="'+k+'"]':'')).tap();
  const va=async(dir,L)=>{await bar('dir',dir);await page.locator('#e3Bar [data-v=len]').fill(String(L));await bar('put');};
  const nX=x=>page.evaluate(x=>Object.values(e3List()[0].pts).filter(p=>Math.abs(p[0]-x)<1e-6).length,x);
  const cam=()=>page.evaluate(()=>camera.position.toArray().map(v=>Math.round(v*10)/10));

  // 0. Créer → Esquisse 3D, sans fenêtre de choix : l'outil complet du mode CAO (V1.21.0), sa rangée défile au doigt
  await page.locator('#mfmNavCreate').tap();await page.locator('#mfmCreate button',{hasText:/^Esquisse 3D$/}).tap();
  expect(await page.evaluate(()=>!!e3Mode.cao)).toBe(true);await page.locator('#e3cRuban [data-k=circle]').tap();await page.waitForTimeout(200);
  await tap([0,0,0]);await tapXY([250,300]);await page.waitForTimeout(150);await page.screenshot({path:'test-results/esq3d-tel-cao.png'});
  // V1.21.0 : la rangée d'outils élargissait la barre, champs et boutons sortaient de l'écran
  expect(await page.evaluate(()=>[...document.querySelectorAll('#e3Bar .r button,#e3Bar .r input')].filter(q=>q.offsetWidth&&q.getBoundingClientRect().right>innerWidth+1).length)).toBe(0);
  expect(await page.evaluate(()=>e3List()[0].ents.map(e=>e.t))).toEqual(['circle']);
  await page.evaluate(()=>{const id=e3List()[0].id;e3Close();e3Delete([id]);});
  // 1. l'outil de l'assemblage
  await page.evaluate(()=>e3Open(null));
  await page.waitForTimeout(150);await page.screenshot({path:'test-results/esq3d-tel-1.png'});
  expect((await S()).on).toBe(true);
  // tout tient dans la largeur, rien ne se recouvre
  expect(await page.evaluate(()=>[...document.querySelectorAll('#e3Bar button,#e3Bar input,#mfmTop .mfmE3Only')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&b.scrollWidth<=b.clientWidth+1;}))).toBe(true);

  // 2. origine au doigt, puis directions et longueurs ; la vue se recadre toute seule
  await tap([0,0,0]);expect((await S()).from).toEqual([0,0,0]);
  await va('+z',800);await va('+x',1000);await va('+y',600);await va('-x',1000);await va('-y',600);
  let s=await S();expect([s.n,s.p]).toEqual([5,5]);expect(s.from).toEqual([0,0,800]);
  expect(await page.evaluate(()=>{const v=e3V([1000,600,800]).project(camera);return Math.abs(v.x)<1&&Math.abs(v.y)<1;})).toBe(true);
  await page.screenshot({path:'test-results/esq3d-tel-2.png'});

  // 3. « Fin », puis les trois autres montants, depuis les coins déjà tracés
  for(const [x,y] of [[1000,0],[1000,600],[0,600]]){await bar('stop');expect((await S()).from).toBeNull();await tap([x,y,800]);expect((await S()).from).toEqual([x,y,800]);await va('-z',800);}
  s=await S();expect([s.n,s.p]).toEqual([8,8]);

  // 4. toucher le bout termine la suite ; un doigt ailleurs tourne la vue, sans rien tracer
  await tap([0,600,0]);expect((await S()).from).toBeNull();
  const c0=await cam();await tire([60,120],[130,150]);await page.waitForTimeout(500);expect(await cam()).not.toEqual(c0);expect((await S()).n).toBe(8);
  // deux doigts : zoom
  const c1=await cam();await T('touchStart',[[150,300],[250,300]]);for(let i=1;i<=5;i++)await T('touchMove',[[150-4*i,300],[250+4*i,300]]);await T('touchEnd',[]);expect(await cam()).not.toEqual(c1);expect((await S()).n).toBe(8);

  // 5. ligne tirée du doigt : d'un coin à l'autre, posée au lever
  await page.evaluate(()=>mfmFit());await page.waitForTimeout(200);
  await tap([0,0,800]);expect((await S()).from).toEqual([0,0,800]);
  await tire(await at([0,0,800]),await at([1000,0,0]));
  s=await S();expect([s.n,s.p]).toEqual([9,8]);expect(s.from).toEqual([1000,0,0]);
  // appui long : fin de la suite
  const v=await at([1000,0,0]);await T('touchStart',[[v[0]+60,v[1]+40]]);await page.waitForTimeout(700);await T('touchEnd',[]);expect((await S()).from).toBeNull();expect((await S()).n).toBe(9);

  // 6. toucher la valeur 1000 : champ en haut de l'écran ; 1200, tout le côté suit ; flèche : annulé
  expect((await S()).d).toEqual([600,800,800,800,800,1000]);
  const b=await page.locator('#e3Dims .e3Dim',{hasText:/^1000$/}).boundingBox();await tapXY([b.x+b.width/2,b.y+b.height/2]);
  const i=page.locator('#e3DimInp');const ib=await i.boundingBox();expect(ib.y).toBeLessThan(120);
  await page.screenshot({path:'test-results/esq3d-tel-3.png'});
  await i.fill('1200');await page.keyboard.press('Enter');expect(await nX(1200)).toBe(4);
  await page.evaluate(()=>mfClick('btnUndo'));expect(await nX(1000)).toBe(4);

  // 7. outil Cote au doigt : longueur de la jambe de force, puis effacée par 🗑
  await bar('tool','dim');await tap([600,0,320]);await tapXY([200,110]);
  expect((await S()).d.length).toBe(7);expect(await page.evaluate(()=>e3List()[0].dims.slice(-1)[0].ref)).toBe(true);
  await bar('del');expect((await S()).d.length).toBe(6);await bar('tool','dim');
  // un point libre se glisse ; tenu, il reste
  const p0=await page.evaluate(()=>JSON.stringify(e3List()[0].pts));await tire(await at([1000,600,800]),[300,200]);expect(await page.evaluate(()=>JSON.stringify(e3List()[0].pts))).toBe(p0);
  // ligne choisie : le panneau la montre
  await tap([500,600,800]);await page.locator('#mfmE3List').tap();
  expect(await page.locator('#props').innerText()).toMatch(/LIGNE CHOISIE|Ligne choisie/);await page.waitForTimeout(150);
  await page.screenshot({path:'test-results/esq3d-tel-4.png'});await page.locator('#mfmE3List').tap().catch(()=>page.evaluate(()=>mfmSheetClose()));

  // 8. à l'horizontale : tout tient encore
  await page.setViewportSize({width:780,height:390});await page.waitForTimeout(500);await page.evaluate(()=>{mfmSheetClose();mfmFit();});await page.waitForTimeout(200);
  expect(await page.evaluate(()=>[...document.querySelectorAll('#e3Bar button,#e3Bar input')].every(b=>{const r=b.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1;})&&e3Bar.offsetHeight<innerHeight*.4)).toBe(true);
  await page.screenshot({path:'test-results/esq3d-tel-5.png'});
  await page.setViewportSize({width:390,height:780});await page.waitForTimeout(400);

  // 9. terminer : le panneau propose le bâti ; construit au doigt, 9 profilés
  await page.locator('#mfmE3Ok').tap();expect(await page.evaluate(()=>[!!e3Mode,document.body.classList.contains('mf-e3'),!!document.getElementById('e3Bar')])).toEqual([false,false,false]);
  await page.screenshot({path:'test-results/esq3d-tel-6.png'});
  await page.locator('#props button',{hasText:'Bâti en profilés'}).tap();await page.waitForTimeout(400);await page.screenshot({path:'test-results/esq3d-tel-7.png'});
  const r=await page.locator('#stdDlg [data-b=go]').boundingBox();expect(r.x>=0&&r.x+r.width<=391&&r.y+r.height<=780).toBe(true);
  await page.locator('#stdDlg [data-b=go]').tap();
  await page.waitForFunction(()=>asm&&asm.comps.some(c=>c.doc&&c.doc.bati&&c.doc.bati.occ.length>=9),null,{timeout:120000});
  await page.waitForTimeout(2500);await page.screenshot({path:'test-results/esq3d-tel-8.png'});
  // la fenêtre s'est fermée, et tout le bâti est dans l'écran
  expect(await page.evaluate(()=>{const b=new THREE.Box3();asmSceneGet().getObjectByName('asmOcc').traverse(m=>{if(m.isMesh)b.expandByObject(m);});
    const dans=[0,1,2,3,4,5,6,7].every(i=>{const v=new THREE.Vector3(i&1?b.max.x:b.min.x,i&2?b.max.y:b.min.y,i&4?b.max.z:b.min.z).project(camera);return Math.abs(v.x)<=1&&Math.abs(v.y)<=1;});
    return [!document.getElementById('stdDlg'),b.isEmpty(),dans];})).toEqual([true,false,true]);

  // 10. V1.13.1 : une cote changée au doigt, « Terminer » : le bâti suit
  const L=()=>page.evaluate(()=>batRows(batTreeList(asm.comps.find(x=>x.doc&&x.doc.bati).id)).prof.map(q=>q.L+'x'+q.qty).sort().join(' '));const l0=await L();
  await page.evaluate(()=>asmOuvrir([],()=>e3Open(e3List()[0].id)));await page.waitForFunction(()=>!!e3Mode);await page.evaluate(()=>{mfmSheetClose();mfmFit();});await page.waitForTimeout(400);
  const c=await page.locator('#e3Dims .e3Dim',{hasText:/^1000$/}).boundingBox();await tapXY([c.x+c.width/2,c.y+c.height/2]);
  await page.locator('#e3DimInp').fill('1250');await page.keyboard.press('Enter');expect(await nX(1250)).toBe(4);
  await page.locator('#mfmE3Ok').tap();await page.waitForFunction(()=>!e3Mode);expect(await L()).not.toBe(l0);
  await page.waitForTimeout(500);await page.screenshot({path:'test-results/esq3d-tel-9.png'});
  expect(err).toEqual([]);
});
