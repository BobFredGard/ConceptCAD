// Esquisse 3D (V1.10.0, src/55) : le cadre 1000 × 600 × 800 et sa jambe de force, tracés à la souris et au
// clavier, sans esquisse à plat ; annulation, arbre, réouverture, puis bâti de 13 profilés.
'use strict';
const {test,expect}=require('@playwright/test');

test('Esquisse 3D : tracer un cadre et en faire un bâti',async({page})=>{
  const err=[];page.on('pageerror',e=>err.push('pageerror : '+e.message));page.on('dialog',d=>d.accept());page.setDefaultTimeout(30000);
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady===true,null,{timeout:200000});
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
  const S=()=>page.evaluate(()=>{const s=e3List()[0];return s?{n:s.lines.length,p:Object.keys(s.pts).length,from:e3Mode&&e3Mode.from,pl:e3Mode&&e3Mode.pl,ax:e3Mode&&e3Mode.ax,on:!!e3Mode}:{n:-1,on:!!e3Mode};});
  const at=P=>page.evaluate(P=>{const v=new THREE.Vector3(...P).project(camera),r=renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];},P);
  const click=async P=>{const [x,y]=await at(P);await page.mouse.move(x,y);await page.mouse.click(x,y);};
  const plan=k=>page.locator('#e3Bar [data-a=pl][data-k='+k+']').click();
  const tape=async(l,a)=>{await page.keyboard.type(String(l));if(a!=null){await page.keyboard.press('Tab');await page.keyboard.type(String(a));}await page.keyboard.press('Enter');};

  // 1. deux icônes, sans fenêtre de choix : « Esquisse » ouvre à plat, « Esquisse 3D » la 3D ; chacune s'allume
  const ic=n=>page.locator('#mfRibbon .mfRb[data-fi="Esquisse/'+n+'"]');
  await page.screenshot({path:'test-results/esq3d-icones.png',clip:{x:0,y:0,width:760,height:150}});
  // (V1.21.0 : en CAO, l'icône ouvre l'outil complet, voir esquisse-3d-cao ; ici, celui de l'assemblage)
  await page.evaluate(()=>e3Open(null));expect((await S()).on).toBe(true);await expect(ic('Esquisse 3D')).toHaveClass(/mfOn/);
  await ic('Esquisse').click();expect(await page.evaluate(()=>[!!e3Mode,!!skEdit,e3List().length])).toEqual([false,true,0]);
  await page.evaluate(()=>{$('skCancel').click();});await page.waitForFunction(()=>!skEdit);
  await page.evaluate(()=>e3Open(null));
  await page.evaluate(()=>{camera.position.set(1900,-2300,1700);controls.target.set(500,300,400);controls.update();});
  await page.waitForTimeout(200);
  await click([0,0,0]);
  expect((await S()).from).toEqual([0,0,0]);

  // 2. premier montant et cadre du haut au clavier : axe + longueur, puis longueur + angle
  await page.keyboard.press('z');await tape(800);
  await tape(1000,0);await tape(600,90);await tape(1000,180);await tape(600,270);
  let s=await S();expect([s.n,s.p]).toEqual([5,5]);expect(s.from).toEqual([0,0,800]);

  // 3. le petit repère : un clic sur son plan vertical le choisit, et n'ajoute rien
  const pq=await page.evaluate(()=>{const g=e3Tri.userData.planeGroup;g.updateMatrixWorld(true);const v=g.localToWorld(new THREE.Vector3(.5,0,.5)).project(camera),r=renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];});
  await page.mouse.move(...pq);await page.waitForTimeout(80);await page.mouse.click(...pq);
  s=await S();expect(s.pl).toBe('XZ');expect(s.n).toBe(5);
  await page.screenshot({path:'test-results/esq3d-1.png'});

  // 4. montants : fin de suite (clic droit), départ d'un point déjà tracé, axe Z vers le bas
  for(const [x,y] of [[1000,0],[1000,600],[0,600]]){
    await page.mouse.click(...await at([700,900,0]),{button:'right'});
    expect((await S()).from).toBeNull();
    await click([x,y,800]);expect((await S()).from).toEqual([x,y,800]);
    await page.keyboard.press('z');await tape(-800);
  }
  s=await S();expect([s.n,s.p]).toEqual([8,8]);

  // 5. traverses basses à 120 : la hauteur vient d'un trait de construction, les montants restent d'une pièce
  await page.keyboard.press('Escape');await plan('XY');
  await click([0,0,0]);
  await page.locator('#e3Bar [data-a=aux]').click();await page.keyboard.press('z');await tape(120);await page.locator('#e3Bar [data-a=aux]').click();
  await tape(1000,0);await tape(600,90);await tape(1000,180);
  await click([0,0,120]); // la dernière à la souris
  s=await S();expect([s.n,s.p]).toEqual([13,12]);
  // jambe de force, d'un angle à l'autre
  await click([1000,0,800]);
  s=await S();expect([s.n,s.p]).toEqual([14,12]);
  await page.screenshot({path:'test-results/esq3d-2.png'});

  // 6. annuler, rétablir : le tracé reste ouvert et repart du bon bout
  await page.keyboard.press('Control+z');
  s=await S();expect(s.on).toBe(true);expect(s.n).toBe(13);expect(s.from).toEqual([0,0,120]);
  await page.keyboard.press('Control+y');
  expect((await S()).n).toBe(14);

  // 7. les longueurs tapées sont devenues des cotes : 1000 · 600 · 800 · 120 et les trois pieds ; tout est tenu
  const D=()=>page.evaluate(()=>({d:(e3List()[0].dims||[]).map(d=>d.v).sort((a,b)=>a-b),dof:e3StateOf(e3List()[0]).dof,u:docUndoStack.length}));
  const nX=x=>page.evaluate(x=>Object.values(e3List()[0].pts).filter(p=>Math.abs(p[0]-x)<1e-6).length,x);
  const val=t=>page.locator('#e3Dims .e3Dim',{hasText:new RegExp('^'+t+'$')});
  await page.keyboard.press('Escape');
  expect(await D()).toMatchObject({d:[120,600,800,800,800,800,1000],dof:0});
  await page.screenshot({path:'test-results/esq3d-5.png'});
  // clic sur la valeur 1000 : 1200, tout le côté suit et le cadre reste d'équerre
  const clicV=async t=>{const r=await val(t).first().boundingBox();await page.mouse.move(r.x+r.width/2,r.y+r.height/2);await page.mouse.click(r.x+r.width/2,r.y+r.height/2);};
  const cote=async(t,v)=>{await clicV(t);await page.locator('#e3DimInp').fill(String(v));await page.keyboard.press('Enter');};
  await cote('1000',1200);expect([await nX(1200),await nX(0),await nX(1000)]).toEqual([6,6,0]);
  await page.screenshot({path:'test-results/esq3d-6.png'});
  await page.keyboard.press('Control+z');expect([await nX(1000),await nX(1200)]).toEqual([6,0]);
  // refus : rien ne change, pas d'étape d'annulation
  const u0=(await D()).u;await cote('1000','abc');await cote('1000','0');expect([(await D()).u,await nX(1000)]).toEqual([u0,6]);
  // formule
  await page.evaluate(()=>{doc.params=[{name:'larg',expr:'1000',value:1000}];});
  await cote('1000','larg + 50');expect(await nX(1050)).toBe(6);
  await page.evaluate(()=>{doc.params[0].expr='1400';parAfterChange();});expect(await nX(1450)).toBe(6);
  await page.evaluate(()=>{doc.params[0].expr='950';parAfterChange();});expect(await nX(1000)).toBe(6);
  await clicV('ƒx 1000');expect(await page.locator('#e3DimInp').inputValue()).toBe('larg + 50');await page.locator('#e3DimInp').fill('1000');await page.keyboard.press('Enter');
  // outil Cote : angle entre deux lignes, déjà donné par le reste : entre parenthèses
  await page.keyboard.press('Escape');await page.keyboard.press('d');expect(await page.evaluate(()=>e3Mode.tool)).toBe('dim');
  expect(await page.evaluate(()=>/Cote 3D : clique/.test(document.body.innerText))).toBe(false); // l'outil de la pièce reste fermé
  await click([700,0,120]);await click([300,0,324]);
  expect(await val('\\(34,22°\\)').count()).toBe(1);
  await page.screenshot({path:'test-results/esq3d-7.png'});
  await page.keyboard.press('Delete');expect((await D()).d.length).toBe(7);
  // longueur : la ligne, puis un clic à côté
  await click([700,600,800]);await click([700,900,900]);
  expect(await val('\\(1000\\)').count()).toBe(1);await page.keyboard.press('Delete');
  await page.keyboard.press('Escape');expect(await page.evaluate(()=>e3Mode.tool)).toBe(null);
  // un point tenu ne se glisse pas, et n'ajoute pas d'étape
  {const a=await at([1000,600,800]),b=await at([1200,600,800]),u=(await D()).u;await page.mouse.move(...a);await page.mouse.down();await page.mouse.move(...b,{steps:5});await page.mouse.up();
   expect([await nX(1000),(await D()).u]).toEqual([6,u]);}
  // cote 1000 effacée : le côté redevient libre
  await clicV('1000');await page.keyboard.press('Escape');await page.keyboard.press('Delete');
  expect(await D()).toMatchObject({d:[120,600,800,800,800,800],dof:1});

  // relation : même longueur que le petit côté, tout le cadre suit ; puis annuler
  await page.locator('#e3Bar [data-a=tool][data-k=eq]').click();await click([1000,200,800]);await click([400,600,800]);
  expect([await nX(600),(await D()).dof]).toEqual([6,0]);await page.keyboard.press('Control+z');expect(await nX(1000)).toBe(6);
  await page.locator('#e3Bar [data-a=tool][data-k=eq]').click();expect(await page.evaluate(()=>e3Mode.tool)).toBe(null);

  // 7b. glisser un point dans le plan choisi (la vue ne tourne pas), le cadre suit ; puis annuler
  await plan('XY');
  const cam=()=>page.evaluate(()=>camera.position.toArray().map(v=>Math.round(v*100)/100));
  const c0=await cam(),a=await at([1000,600,800]),b=await at([1200,600,800]);
  await page.mouse.move(...a);await page.mouse.down();await page.mouse.move((a[0]+b[0])/2,(a[1]+b[1])/2,{steps:4});await page.mouse.move(...b,{steps:4});await page.mouse.up();
  const bouge=await page.evaluate(()=>Object.values(e3List()[0].pts).find(p=>p[0]>1001));
  expect(bouge).toBeTruthy();expect(bouge[2]).toBe(800);expect(Math.abs(bouge[0]-1200)).toBeLessThanOrEqual(20);expect(await cam()).toEqual(c0);expect(await page.evaluate(()=>new Set(Object.values(e3List()[0].pts).map(p=>p[0])).size)).toBe(2);
  await page.keyboard.press('Control+z');
  expect(await page.evaluate(()=>Object.values(e3List()[0].pts).some(p=>p[0]>1001))).toBe(false);

  // 8. choisir une ligne, changer sa longueur refusée si illisible, l'effacer, annuler
  const m=await at([500,0,120]);await page.mouse.move(...m);await page.mouse.click(...m);
  expect(await page.evaluate(()=>!!e3Mode.selL)).toBe(true);
  await page.keyboard.press('Delete');expect((await S()).n).toBe(13);
  await page.keyboard.press('Control+z');expect((await S()).n).toBe(14);

  // 9. glisser dans le vide tourne la vue
  const v=[450,700];await page.mouse.move(...v);await page.mouse.down();await page.mouse.move(v[0]+60,v[1]+10,{steps:5});await page.mouse.up();
  expect(await cam()).not.toEqual(c0);expect((await S()).n).toBe(14);

  // 10. terminer ; arbre, historique, vue
  await page.locator('#e3Bar [data-a=fin]').click();
  let r=await page.evaluate(()=>({on:!!e3Mode,arbre:/Esquisse 3D 1/.test(document.body.innerText),tl:tlbSteps().map(x=>x.kind),vue:!!scene.getObjectByName('sk_e3_1'),bar:!!document.getElementById('e3Bar'),reste:['e3Stat','e3Hov','e3Triad'].some(n=>scene.getObjectByName(n)),triads:TRIADS.length,sel:sel.kind,v:builtVersion}));
  expect(r).toMatchObject({on:false,arbre:true,tl:['sketch3d'],vue:true,bar:false,reste:false,sel:'sketch3d'});
  await page.screenshot({path:'test-results/esq3d-3.png'});

  // 11. enregistré puis rouvert : identique ; rouverte depuis l'arbre puis refermée sans rien changer
  expect(await page.evaluate(()=>{const t=JSON.stringify(serialiseObj(doc,false)),d=docFromSerial(JSON.parse(t));return JSON.stringify(d.esq3d)===JSON.stringify(doc.esq3d);})).toBe(true);
  await page.evaluate(()=>{e3Open('e3_1');e3Close();});expect((await S()).n).toBe(14);

  // 12. esquisse vide : rien de gardé, pas d'étape d'annulation
  const n0=await page.evaluate(()=>docUndoStack.length);
  await page.evaluate(()=>{sel={kind:null,id:null};e3Open(null);e3Close();});
  expect(await page.evaluate(()=>[e3List().length,docUndoStack.length])).toEqual([1,n0]);

  // 13. bâti depuis le panneau : 13 profilés (le trait de construction ne compte pas)
  const nb=await page.evaluate(()=>{const p=batP({src:'sk',fix:'art',bas:100});const c=batCalc(batSegs(asmActiveComp()||{doc},p),p);return {mem:c.mem.length,ren:c.mem.filter(x=>x.role==='renfort').length,w:c.warns.map(x=>x.txt)};});
  expect([nb.mem,nb.ren]).toEqual([13,1]);
  await page.evaluate(()=>{sel={kind:'sketch3d',id:'e3_1'};renderProps();[...document.querySelectorAll('#props button')].find(b=>/Bâti en profilés/.test(b.textContent)).click();});
  await page.locator('#stdDlg [data-b=go]').click();
  await page.waitForFunction(()=>asm&&asm.comps.some(c=>c.doc&&c.doc.bati&&c.doc.bati.occ.length>13),null,{timeout:120000});
  await page.waitForTimeout(3000);await page.screenshot({path:'test-results/esq3d-4.png'});

  // 14. V1.12.1 : l'esquisse reste dans l'arbre, en Assembler puis entré dans le bâti ; double-clic = rouverte
  await page.locator('#stdDlg [data-b=x]').click();
  const ligne=page.locator('#tree .tnode',{hasText:'Esquisse 3D 1'});
  for(const mode of ['asm','part']){
    if(mode==='part'){await page.locator('#tree .asmModeBtn[data-mode=part]').click();await page.waitForFunction(()=>asmMode==='part'&&asm.path.length===1);}
    expect(await page.evaluate(()=>asmMode)).toBe(mode);await expect(ligne).toHaveCount(1);
    await page.screenshot({path:'test-results/esq3d-arbre-'+mode+'.png'});
    await ligne.dblclick();await page.waitForFunction(()=>e3Mode&&e3Mode.id==='e3_1'&&!asm.path.length);
    await page.evaluate(()=>{e3Close();});await expect(ligne).toHaveCount(1);
    if(mode==='asm')await page.evaluate(()=>{asmEnter();asmSelId=asmActiveComp().occ[0].id;asmNotify();});
  }

  // 15. V1.13.1 : esquisse modifiée puis refermée = le bâti suit ; un Ctrl+Z le rend, l'esquisse reste
  const B=()=>page.evaluate(()=>{const c=asm.comps.find(x=>x.doc&&x.doc.bati);return {L:batRows(batTreeList(c.id)).prof.map(q=>q.L+'x'+q.qty).sort().join(' '),mode:asmMode,path:asm.path.length,snap:c.occ.every(o=>{const q=asmComp(o.comp);return q._snap&&q._snap.items.length>0;}),u:asmUndoStack.length,titre:document.getElementById('docName').textContent===doc.name,msg:faceEl.textContent};});
  const b0=await B();
  await page.evaluate(()=>{e3Open('e3_1');e3Close();});expect((await B()).u).toBe(b0.u);
  await page.evaluate(()=>{e3Open('e3_1');e3Edit('essai',c=>{Object.keys(c.pts).forEach(k=>{if(c.pts[k][0]>900)c.pts[k][0]=1300;});return true;});});
  await page.locator('#e3Bar [data-a=fin]').click();
  let b1=await B();expect(b1.L).not.toBe(b0.L);expect(b1).toMatchObject({mode:'part',path:0,titre:true,snap:true,u:b0.u+1});expect(b1.msg).toMatch(/« Bâti 1 » suit l’esquisse : 13 profilés/);
  await page.waitForTimeout(500);await page.screenshot({path:'test-results/esq3d-suit.png'});
  await page.keyboard.press('Control+z');expect((await B()).L).toBe(b0.L);expect(await nX(1300)).toBe(6);
  await page.keyboard.press('Control+y');expect((await B()).L).toBe(b1.L);
  // quittée par « Assembler » : il suit aussi
  await page.evaluate(()=>{e3Open('e3_1');e3Edit('essai',c=>{Object.keys(c.pts).forEach(k=>{if(c.pts[k][0]>900)c.pts[k][0]=1500;});return true;});asmEnter();});
  await page.waitForFunction(()=>/suit l’esquisse/.test(faceEl.textContent));
  const b2=await B();expect(b2.L).not.toBe(b1.L);expect(b2).toMatchObject({mode:'asm',titre:true,snap:true});
  await page.waitForTimeout(500);await page.screenshot({path:'test-results/esq3d-suit-asm.png'});
  expect(err).toEqual([]);
});
