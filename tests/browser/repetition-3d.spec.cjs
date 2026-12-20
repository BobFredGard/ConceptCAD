// Répétition dans l'esquisse 3D du mode CAO (V1.30.0, src/56-esquisse-3d-repetition) : à la souris et au clavier —
// grille X / Z, motif autour d'une ligne, réglage par double-clic, exemplaire enlevé, glisser, symétrie, balayage.
'use strict';
const {test,expect}=require('@playwright/test');

test('Répétitions dans l’esquisse 3D : grille, motif autour d’un axe, symétrie',async({page})=>{
  const err=[];page.on('pageerror',e=>err.push('pageerror : '+e.message+' '+(e.stack||'').split('\n')[1]));page.setDefaultTimeout(20000);
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady===true,null,{timeout:200000});
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
  const S=()=>page.evaluate(()=>{const s=e3List()[0];return JSON.parse(JSON.stringify({R:s.reps||[],L:s.lines,E:s.ents,D:s.dims,pts:s.pts,outil:e3Mode&&e3Mode.outil,pick:e3Mode&&e3Mode.pick,msg:faceEl.textContent}));});
  const at=P=>page.evaluate(P=>{const v=new THREE.Vector3(...P).project(camera),r=renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];},P);
  const clic=async(P,n)=>{const [x,y]=await at(P);await page.mouse.move(x-3,y);await page.mouse.move(x,y);await page.waitForTimeout(40);await page.mouse.click(x,y,n?{clickCount:n}:{});await page.waitForTimeout(40);};
  const glisse=async(A,B)=>{const [x,y]=await at(A),[u,v]=await at(B);await page.mouse.move(x,y);await page.mouse.down();for(let i=1;i<=8;i++){await page.mouse.move(x+(u-x)*i/8,y+(v-y)*i/8);await page.waitForTimeout(20);}await page.mouse.up();await page.waitForTimeout(60);};
  const champ=k=>page.locator('#e3Bar [data-z=rep] [data-r="'+k+'"]'),mettre=async(k,v)=>{await champ(k).fill(String(v));await page.waitForTimeout(30);};
  const image=n=>page.screenshot({path:'test-results/rep3d-'+n+'.png'}),cop=(s,id)=>s.L.concat(s.E).filter(e=>e.rep===id);
  const pos=(s,e)=>s.pts[e.t==='circle'?e.c:e.a].map(v=>+v.toFixed(3));

  await page.evaluate(()=>{e3Open(null,true);e3Edit('x',c=>{c.seq=50;e3cCircle(c,[40,0,10],[0,1,0],[45,0,10]);e3AddLine(c,[0,0,0],[0,0,60],true);return true;});e3cOutil('select');camera.position.set(160,-330,190);controls.target.set(20,0,20);controls.update();});
  await page.waitForTimeout(300);

  // 1. touche M, un clic sur le cercle, grille 2 (X) × 2 (Z), Entrée
  await page.keyboard.press('m');let s=await S();expect(s.outil).toBe('rep');await expect(champ('lin')).toBeVisible();
  await clic([35,0,10]);await expect(champ('n')).toHaveText('2 copies');
  await mettre('qty',2);await mettre('dist','15');await champ('lin2').click();await champ('dir2z').click();await mettre('qty2',2);await mettre('dist2',20);
  await expect(champ('n')).toHaveText('3 copies');await image('1-apercu');await champ('dist2').press('Enter');
  s=await S();const r1=s.R[0];expect(r1,s.msg).toMatchObject({mode:'lin',copies:1,dist:15,dir:'x',lin2:true,copies2:1,dist2:20,dir2:'z'});
  expect(cop(s,r1.id).map(e=>pos(s,e))).toEqual([[55,0,10],[40,0,30],[55,0,30]]);

  // 2. l'outil reste : clic sur une copie = tout le motif, autour de la ligne de construction
  await clic([60,0,30]);await champ('circ').click();await champ('al').click();await clic([0,0,45]);await mettre('qty',3);await image('2-motif');await champ('ok').click();
  s=await S();const r2=s.R[1];expect(r2,s.msg).toMatchObject({mode:'circ',src:[r1.id],copies:2,angle:360});expect(r2.al).toBe(s.L.find(l=>l.aux).id);expect(cop(s,r2.id).length).toBe(8);
  await page.keyboard.press('Escape');expect((await S()).outil).toBe('select');await expect(champ('lin')).toHaveCount(0);

  // 3. double-clic sur une copie : réglage ; un clic sur une copie l'enlève ; annuler, refaire
  await clic([60,0,10],2);await expect(champ('det')).toBeVisible();await champ('dist').fill('18');await champ('dist').press('Tab');
  s=await S();expect(pos(s,cop(s,r1.id)[0])).toEqual([58,0,10]);expect(cop(s,r2.id).length).toBe(8);
  await clic([63,0,30]);await expect(champ('n')).toHaveText('2 copies · 1 enlevée');s=await S();expect(cop(s,r2.id).length).toBe(6);await image('3-reglage');
  await page.keyboard.press('Control+z');s=await S();expect(cop(s,r2.id).length).toBe(8);await expect(champ('n')).toHaveText('3 copies');
  await page.keyboard.press('Enter');expect((await S()).outil).toBe('select');

  // 4. glisser l'original : tout suit ; glisser une copie : elle reste
  await page.evaluate(()=>{e3Mode.pl='XZ';e3Mode.plMis=true;});
  await glisse([40,0,10],[34,0,14]);s=await S();const c0=s.E.find(e=>!e.rep),p0=pos(s,c0);expect(Math.abs(p0[0]-34),s.msg+JSON.stringify(p0)).toBeLessThan(2);expect(pos(s,cop(s,r1.id)[0])[0]-p0[0]).toBeCloseTo(18,2);expect(cop(s,r2.id).length).toBe(8);
  const q=cop(s,r1.id)[0],pq=pos(s,q);await glisse(pq,[pq[0]+15,0,pq[2]+10]);s=await S();expect(pos(s,s.E.find(e=>e.id===q.id))).toEqual(pq);

  // 5. Suppr sur une copie du motif tourné : cet exemplaire part
  await page.evaluate(()=>{e3Mode.pick=[];camera.position.set(60,-170,110);controls.target.set(10,0,20);controls.update();e3Refresh();});await page.waitForTimeout(250);s=await S();{const e=cop(s,r2.id)[0],P=await page.evaluate(id=>{const s=e3List()[0],c=e3cCurve(s,e3cEnt(s,id));return c.at(.3);},e.id);await clic(P);s=await S();expect(s.pick,s.msg).toEqual([e.id]);await image('4-copie');await page.keyboard.press('Delete');}
  s=await S();expect(cop(s,r2.id).length).toBe(4);

  // 6. copie refusée pour l'ajustement ; panneau : supprimer la répétition
  await page.evaluate(()=>e3cOutil('trim'));{const e=cop(s,r1.id)[0],P=await page.evaluate(id=>{const s=e3List()[0],c=e3cCurve(s,e3cEnt(s,id));return c.at(.3);},e.id);await clic(P);}
  s=await S();expect(s.msg).toContain('sur l’original');expect(cop(s,r1.id).length).toBe(3);
  await page.evaluate(()=>e3cOutil('select'));await page.getByText('Supprimer la répétition').first().click();s=await S();expect([s.R.length,s.E.length],'le motif qui ne répétait que celui-là part avec lui').toEqual([0,1]);
  await page.keyboard.press('Control+z');

  // 7. symétrie d'un demi-chemin : un chemin continu, balayé
  await page.evaluate(()=>{e3Close();doc.esq3d=[];e3Open(null,true);e3Edit('x',c=>{c.seq=10;e3AddLine(c,[0,0,30],[40,0,30]);e3AddLine(c,[40,0,30],[60,25,0]);return true;});e3cOutil('select');camera.position.set(140,-260,200);controls.target.set(0,0,20);controls.update();});
  await page.waitForTimeout(250);await page.keyboard.press('m');await clic([20,0,30]);await champ('mir').click();await expect(champ('n')).toHaveText('1 copie');await image('5-symetrie');await champ('ok').click();
  s=await S();expect(s.R[0],s.msg).toMatchObject({mode:'mir',pl:'YZ'});expect(s.L.length).toBe(4);expect(Object.keys(s.pts).length).toBe(5);
  const ch=await page.evaluate(()=>{const s=e3List()[0];return e3cSuiteDe(s,s.lines[0].id).chain.length;});expect(ch).toBe(4);
  // enregistré, relu : pareil
  const lu=await page.evaluate(()=>{e3Close();const a=JSON.stringify(doc.esq3d),b=e3Norm(JSON.parse(a))[0];return [b.reps.length,b.lines.filter(l=>l.rep).length];});expect(lu).toEqual([1,2]);await image('6-fin');
  expect(err).toEqual([]);
});
