// Vue en face sans perspective (V1.5.15) et glissades (V1.5.16) : la caméra ne doit jamais rester
// avec l'angle de champ de la vue en face (0,3°) au recul ordinaire — elle se retrouvait DANS la pièce :
//  1. vue de dessus puis « Recadrer » : perspective réglée, toute la pièce devant la caméra ;
//  2. glissade vers une vue en face arrêtée par un geste : la perspective réglée revient ;
//  3. second choix de vue pendant la glissade : même taille à l'écran qu'un choix fait au repos.
'use strict';
const {test,expect}=require('@playwright/test');

async function ouvre(page){
  const err=[];
  page.on('pageerror',e=>err.push('pageerror : '+e.message));
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof renderer!=='undefined'&&renderer&&typeof camera!=='undefined'&&typeof setView==='function'&&typeof viewFlatOff==='function',null,{timeout:120000});
  await page.waitForTimeout(1500);
  return err;
}
// taille à l'écran du plan visé : recul × tangente du demi-angle (invariante d'une vue en face à l'autre)
const etat=()=>({fov:camera.fov,ref:viewFov,d:camera.position.distanceTo(controls.target),
  taille:camera.position.distanceTo(controls.target)*Math.tan(camera.fov*Math.PI/360)});

test('vue de dessus puis Recadrer : la caméra ne tombe pas dans la pièce',async({page})=>{
  const err=await ouvre(page);
  const r=await page.evaluate(async(src)=>{
    const etat=eval(src);
    setView('top');await new Promise(r=>setTimeout(r,1500));
    const face=etat();
    viewFitAll();await new Promise(r=>setTimeout(r,600));
    return {face,apres:etat()};
  },etat.toString());
  expect(err).toEqual([]);
  expect(r.face.fov).toBeLessThan(1);                    // la vue de dessus est bien sans perspective
  expect(Math.abs(r.apres.fov-r.apres.ref)).toBeLessThan(1e-6); // recadrage : perspective réglée
  expect(r.apres.d).toBeGreaterThan(20);                 // recul ordinaire gardé (pas divisé par ~180)
});

test('glissade vers une vue en face arrêtée par un geste : la perspective réglée revient',async({page})=>{
  const err=await ouvre(page);
  const r=await page.evaluate(async(src)=>{
    const etat=eval(src);
    setView('iso');await new Promise(r=>setTimeout(r,1500));
    const repos=etat();
    setView('top');await new Promise(r=>setTimeout(r,430)); // dans la phase d'effacement de la perspective
    const milieu=etat();
    // l'utilisateur prend la main : la caméra bouge hors de la glissade
    camera.position.x+=camera.position.distanceTo(controls.target)*0.05;controls.update();
    await new Promise(r=>setTimeout(r,500));
    return {repos,milieu,apres:etat()};
  },etat.toString());
  expect(err).toEqual([]);
  expect(Math.abs(r.apres.fov-r.apres.ref)).toBeLessThan(1e-6);
  expect(r.apres.taille/r.repos.taille).toBeGreaterThan(0.5);
  expect(r.apres.taille/r.repos.taille).toBeLessThan(2);
});

test('second choix de vue pendant la glissade : même taille à l\'écran',async({page})=>{
  const err=await ouvre(page);
  const r=await page.evaluate(async(src)=>{
    const etat=eval(src);
    setView('iso');await new Promise(r=>setTimeout(r,1500));
    setView('front');await new Promise(r=>setTimeout(r,1500));
    const repos=etat();
    setView('iso');await new Promise(r=>setTimeout(r,1500));
    setView('top');await new Promise(r=>setTimeout(r,430));
    setView('front');await new Promise(r=>setTimeout(r,1500));
    return {repos,apres:etat()};
  },etat.toString());
  expect(err).toEqual([]);
  expect(r.apres.fov).toBeLessThan(1);
  expect(r.apres.taille/r.repos.taille).toBeGreaterThan(0.9);
  expect(r.apres.taille/r.repos.taille).toBeLessThan(1.1);
});
