// Langue de l'interface (V1.32.0) dans un vrai navigateur : français par défaut, passage à l'anglais sans
// recharger, aucun texte français oublié dans les trois espaces, relecture des libellés par le code, retour exact au français.
'use strict';
const {test,expect}=require('@playwright/test');
const pret=async page=>{
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady===true,null,{timeout:200000});
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
  await page.evaluate(()=>{const s=document.getElementById('mfSplash');if(s)s.click();});
};
const reste=page=>page.evaluate(()=>{
  const R=new Set(),fr=s=>/[éèàêçôùî]|\b(les|des|du|une|pour|avec|sur|dans|est|aux?|pas|la|et|ou|par)\b/i.test(s);
  langueParcours(document.body,n=>{const p=n.parentNode;if(!/^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName)&&!p.closest('[data-langue="non"]')&&fr(n.data))R.add(n.data.trim());},
    e=>LANGUE_ATTRS.forEach(a=>{const v=langueGetAttr.call(e,a);if(v&&!e.closest('[data-langue="non"]')&&fr(v))R.add('@'+a+' '+v);}));
  return [...R];});
const textes=page=>page.evaluate(()=>{const R=[];document.querySelectorAll('button,label,h4,.panel-title,option').forEach(e=>{const w=document.createTreeWalker(e,4);let t='',n;while((n=w.nextNode()))t+=n.data;R.push(e.id+'|'+t+'|'+(langueGetAttr?langueGetAttr.call(e,'title'):e.getAttribute('title')));});return R;});

test('français par défaut, même avec un navigateur anglais ; rien n’est installé',async({browser})=>{
  const c=await browser.newContext({locale:'en-US'}),page=await c.newPage();
  await page.goto('/ConceptCAD.html');await pret(page);
  expect(await page.evaluate(()=>[langue,!!langueObs,!!langueGetAttr,document.documentElement.lang])).toEqual(['fr',false,false,'fr']);
  await expect(page.locator('#mfLangueBtn')).toHaveText('FR');
  await c.close();
});

test('FR → EN par le bouton, les trois espaces sans français, puis retour exact',async({page})=>{
  const err=[];page.on('pageerror',e=>err.push(e.message));
  await page.goto('/ConceptCAD.html');await pret(page);
  for(const w of ['fao','plan','cao']){await page.evaluate(w=>mfWs(w),w);await page.waitForTimeout(600);}
  const avant=await textes(page);
  await page.locator('#mfLangueBtn').click();
  await page.locator('.mfLangueOpt',{hasText:'English'}).click();
  await expect(page.locator('#mfLangueBtn')).toHaveText('EN');
  await expect(page.locator('#mfSearch')).toHaveAttribute('placeholder',/Search for a command/);
  for(const w of ['fao','plan','cao']){
    await page.evaluate(w=>mfWs(w),w);await page.waitForTimeout(700);
    expect(await reste(page),'espace '+w).toEqual([]);
  }
  // le code qui relit un libellé retrouve le français ; l'écran montre l'anglais
  expect(await page.evaluate(()=>{const b=document.getElementById('mfStRegen');return [b.textContent,b.firstChild.data,b.title,langueGetAttr.call(b,'title')];}))
    .toEqual(['⟳ Régénérer','⟳ Regenerate','Régénérer tout le modèle',expect.stringMatching(/^Regenerate/)]);
  // le document garde ses noms français
  expect(await page.evaluate(()=>JSON.stringify(doc).includes('Corps 1')&&!JSON.stringify(doc).includes('Body 1'))).toBe(true);
  // texte ajouté après coup : traduit avant d'être vu ; option sans valeur : sa valeur reste française
  expect(await page.evaluate(async()=>{const s=document.createElement('select');s.innerHTML='<option>Annuler</option>';document.body.appendChild(s);await new Promise(r=>requestAnimationFrame(r));
    const r=[s.value,s.options[0].firstChild.data];s.remove();return r;})).toEqual(['Annuler','Cancel']);
  // mots à double sens : selon l'endroit
  expect(await page.evaluate(()=>{const R=[];[['Annuler','<b>','mfFiT'],['Annuler','<b>','x'],['Brut','<b>','fao-h'],['Brut','<b>','x'],['Pas','<b>','fao-lab'],['Pas','<b>','x'],['Face','<b>','x']]
    .forEach(([t,,c])=>{const d=document.createElement('div');d.className=c;d.textContent=t;document.body.appendChild(d);R.push(langueIci(t,d));d.remove();});return R;}))
    .toEqual(['Undo','Cancel','Stock','Raw','Step','Pitch','Face']);
  // boîte du navigateur
  const msg=new Promise(r=>page.once('dialog',d=>{r(d.message());d.dismiss();}));
  await page.evaluate(()=>setTimeout(()=>alert('Fichier illisible.'),0));expect(await msg).toBe('Unreadable file.');
  // recherche de commandes en anglais
  await page.locator('#mfSearch').fill('fillet');
  await expect(page.locator('.mfRes button',{hasText:/^Fillet/}).first()).toBeVisible();
  await page.locator('#mfSearch').fill('undo');
  await expect(page.locator('.mfRes button',{hasText:/^Undo$/})).toHaveCount(1);
  await page.locator('#mfSearch').fill('');await page.keyboard.press('Escape');
  await page.evaluate(()=>langueChoisir('fr'));await page.waitForTimeout(700);
  const apres=await textes(page),S=new Set(avant);
  expect(apres.filter(t=>!S.has(t))).toEqual([]);
  expect(err).toEqual([]);
});

test('choix gardé au rechargement, et une pièce se construit en anglais',async({page})=>{
  const err=[];page.on('pageerror',e=>err.push(e.message));
  await page.goto('/ConceptCAD.html');await pret(page);
  await page.evaluate(()=>langueChoisir('en'));
  await page.reload();await pret(page);
  expect(await page.evaluate(()=>[langue,document.documentElement.lang])).toEqual(['en','en']);
  // la fenêtre du plan de construction : « Valider » est retrouvé par le code malgré l'anglais à l'écran
  await page.evaluate(()=>{cgStart('plane');cgRefAccept({k:'o',id:'XY'});});
  const champ=page.locator('#props input[type=text]').first();
  await champ.click();await page.keyboard.press('Control+a');await page.keyboard.type('25');
  expect(await page.evaluate(()=>[...document.querySelectorAll('#props button')].some(b=>/Valider/.test(b.textContent)))).toBe(true);
  await expect(page.locator('#props button',{hasText:'Cancel'})).toHaveCount(1);
  await page.locator('#props button.primary').first().click();
  await page.waitForFunction(()=>!cgMode&&rebuildDepth===0);
  expect(await page.evaluate(()=>doc.cgeo[0].p.d)).toBe(25);
  expect(err).toEqual([]);
});
