// Rendu dans un VRAI navigateur (Chromium, WebGL réel) : les tests VM (test_materiaux)
// ne voient ni les shaders ni les images. Deux parcours sur l'Axe :
//   1. atelier RENDU : ouverture par le bouton, affinage progressif, matériau de rendu
//      choisi au clic droit sur la pièce (la CAO garde le sien), export PNG 1920×1080, Échap ;
//   2. ambiances dans la vue CAO : Studio (fond, reflets, pièce à son apparence de RENDU, relief),
//      clic droit → Matériau de rendu…, verre approché, ombre portée, retour à « Actuel (CAO) ».
// Aucun message d'erreur WebGL (shader qui ne compile pas) n'est toléré.
'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('fs'),path=require('path');

const RACINE=path.join(__dirname,'..','..');
const AXE=path.join(RACINE,'Exemples','Axe.conceptcad');
const REL_ID_SABLE=2; // REL_ID.sable (98-rendu-reliefs)

test.beforeAll(()=>{
  for(const f of ['occt/v3/conceptcad_v3.wasm','Exemples/Axe.conceptcad']){
    // Un .conceptcad compressé peut peser moins de 10 Ko (V0.46.0) : on reconnaît le pointeur à son contenu.
    if(fs.readFileSync(path.join(RACINE,f)).subarray(0,23).toString()==='version https://git-lfs')throw new Error(f+' est un pointeur Git LFS : lancez « git lfs pull ».');
  }
});

// Page prête avec l'Axe ouvert. Erreurs relevées : exceptions, boîtes de dialogue et
// messages de three.js sur la console (programme WebGL invalide, etc.).
async function demarrerAxe(page){
  const err=[];
  page.on('pageerror',e=>err.push('pageerror : '+e.message));
  page.on('dialog',d=>{err.push('dialog : '+d.message());d.dismiss().catch(()=>{});});
  page.on('console',m=>{if(m.type()==='error'&&/THREE|WebGL|shader/i.test(m.text()))err.push('console : '+m.text().slice(0,300));});
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&(occtReady===true||/échec|indisponible/.test(occBaseMsg)),null,{timeout:200000});
  expect(await page.evaluate(()=>occtReady),'noyau OCCT').toBe(true);
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
  await page.setInputFiles('#fileProj',AXE);
  await page.waitForFunction(()=>doc&&doc.name==='Axe'&&builtEngine==='exact'&&bodies.some(b=>b.shape)&&faoSolidSettled(),null,{timeout:120000});
  return err;
}

// Pixels de l'atelier (canvas préservé) : part des pixels qui diffèrent du fond et teinte
// moyenne de ceux-là, sur une grille de 96 × 54.
async function imageAtelier(page){
  return page.evaluate(()=>{
    const W=96,H=54,c=document.createElement('canvas');c.width=W;c.height=H;
    const x=c.getContext('2d');x.drawImage(rd.canvas,0,0,W,H);
    const d=x.getImageData(0,0,W,H).data;
    let n=0,r=0,g=0,b=0;
    for(let i=0;i<W*H;i++){
      const p=i*4,q=(i-i%W)*4; // fond dégradé vertical : référence = bord gauche de la même ligne
      if(Math.abs(d[p]-d[q])+Math.abs(d[p+1]-d[q+1])+Math.abs(d[p+2]-d[q+2])<24)continue;
      n++;r+=d[p];g+=d[p+1];b+=d[p+2];
    }
    return {part:n/(W*H),r:n?r/n:0,g:n?g/n:0,b:n?b/n:0};
  });
}

test('atelier RENDU : affinage, matériau de rendu séparé de la CAO, PNG 1920×1080',async({page})=>{
  const err=await demarrerAxe(page);
  const id=await page.evaluate(()=>bodyIdOfRuntime(bodies.find(b=>!b.ghost&&b.shape)));
  const cao0=await page.evaluate(i=>({mat:bodyMatOf(i),col:bodyColorOf(i)}),id);

  await page.locator('#btnRender').click();
  await expect(page.locator('#rdOverlay')).toBeVisible();
  await expect(page.locator('#rdPanel')).toContainText('Matériaux');
  // l'affinage progresse tout seul (requestAnimationFrame)
  await page.waitForFunction(()=>rd&&rd.acc&&rd.acc.n>=4,null,{timeout:60000});
  const im0=await imageAtelier(page);
  expect(im0.part,'la pièce occupe une part de l’image').toBeGreaterThan(0.03);
  expect(im0.part,'l’image n’est pas uniforme').toBeLessThan(0.9);

  // matériau de rendu : laiton, choisi au clic droit sur la pièce (fenêtre #rdLook, 98-rendu-apparence)
  await expect(page.locator('#rdPanel .rdLookRow')).toHaveCount(1);
  const bx=await page.evaluate(()=>{const b=new THREE.Box3().setFromObject(rd.group),c=b.getCenter(new THREE.Vector3()).project(rd.cam),r=rd.canvas.getBoundingClientRect();
    return {x:r.left+(c.x+1)/2*r.width,y:r.top+(1-c.y)/2*r.height};});
  await page.mouse.click(bx.x,bx.y,{button:'right'});
  await expect(page.locator('#rdLook')).toBeVisible();
  await page.locator('#rdLook select').first().selectOption('laiton');
  await page.waitForFunction(()=>rd&&rd.acc&&rd.acc.n>=4,null,{timeout:60000});
  const look=await page.evaluate(i=>({own:doc.rendu&&doc.rendu.corps&&doc.rendu.corps[i],cao:{mat:bodyMatOf(i),col:bodyColorOf(i)}}),id);
  expect(look.own&&look.own.mat).toBe('laiton');
  expect(look.cao,'la CAO garde son matériau et sa couleur').toEqual(cao0);
  const im1=await imageAtelier(page);
  expect(im1.r-im1.b,'laiton : nettement plus rouge que bleu').toBeGreaterThan(25);
  await expect(page.locator('#rdPanel .rdLookRow')).toContainText('Laiton');
  await page.keyboard.press('Escape'); // ferme d'abord la fenêtre, pas l'atelier
  await expect(page.locator('#rdLook')).toHaveCount(0);
  await expect(page.locator('#rdOverlay')).toBeVisible();

  // export : 4 passes suffisent ici (SwiftShader), au format 1920×1080
  await page.evaluate(()=>{rd.st.ech=4;rd.st.res='1080';});
  const [dl]=await Promise.all([page.waitForEvent('download',{timeout:120000}),page.locator('#rdPanel .rdGo').click()]);
  expect(dl.suggestedFilename()).toBe('Axe - rendu 1920x1080.png');
  const png=fs.readFileSync(await dl.path());
  expect(png.slice(1,4).toString()).toBe('PNG');
  expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([1920,1080]);
  expect(png.length,'image réellement dessinée').toBeGreaterThan(50000);
  await expect(page.locator('#rdPanel')).toContainText('1920×1080 enregistrée');

  // Échap ferme l'atelier ; la vue CAO garde la couleur CAO
  await page.keyboard.press('Escape');
  await expect(page.locator('#rdOverlay')).toHaveCount(0);
  expect(await page.evaluate(()=>rd)).toBeNull();
  expect(err).toEqual([]);
});

// Vue CAO rendue puis relue dans la même tâche (pas besoin de preserveDrawingBuffer) :
// couleur du coin haut gauche (fond) et du centre de la pièce.
async function pixelsVue(page){
  return page.evaluate(()=>{
    vEnvTick();renderer.render(scene,camera);
    const gl=renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,p=new Uint8Array(4);
    gl.readPixels(4,h-5,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);
    return {fond:[p[0],p[1],p[2]],w,h};
  });
}

test('vue CAO : ambiance Studio, apparence de rendu, verre approché, ombre, retour à Actuel',async({page})=>{
  const err=await demarrerAxe(page);
  const id=await page.evaluate(()=>bodyIdOfRuntime(bodies.find(b=>!b.ghost&&b.shape)));
  // V0.17.0 : en ambiance, la vue montre l'apparence de RENDU (« rendu léger ») ; la CAO garde la sienne
  await page.evaluate(i=>setRenderLook(i,'alu-anod-rouge',null),id);
  const fond0=(await pixelsVue(page)).fond;

  await page.locator('#btnSettings').click();
  await page.locator('#optEnv').selectOption('studio');
  await page.waitForFunction(()=>vEnvS.on&&vEnvS.amb==='studio');
  await page.waitForFunction(i=>{const b=bodies.find(q=>bodyIdOfRuntime(q)===i);return b&&b.mesh.material.userData.vEnv;},id);
  const s=await page.evaluate(i=>{
    const b=bodies.find(q=>bodyIdOfRuntime(q)===i),U=b.mesh.material.userData.vEnv.U;
    return {col:U.uEnvCol.value.getHex(),rendu:renderLookOf(i).color,cao:bodyColorOf(i),glass:U.uEnvGlass.value,relT:U.uRelT.value,env:b.mesh.material.envMap===vEnvS.rt.texture,
      fondTex:!!(scene.background&&scene.background.isTexture),sun:!!vEnvS.sun,ombre:b.mesh.castShadow};
  },id);
  expect(s.col,'la pièce prend sa couleur de rendu').toBe(s.rendu);
  expect(s.cao,'la CAO garde la sienne').not.toBe(s.rendu);
  expect(s.relT,'relief du matériau (alu anodisé : sablé)').toBe(REL_ID_SABLE);
  expect(s.env,'reflets de l’ambiance').toBe(true);
  expect(s.fondTex,'fond dégradé de l’ambiance').toBe(true);
  expect(s.glass).toBe(0);
  const fond1=(await pixelsVue(page)).fond;
  expect(fond1.reduce((a,v,i)=>a+Math.abs(v-fond0[i]),0),'le fond change avec l’ambiance').toBeGreaterThan(30);

  // ombre portée : lampe d'ombre, la pièce porte son ombre
  await page.locator('#optShadow').setChecked(true);
  await page.waitForFunction(i=>{const b=bodies.find(q=>bodyIdOfRuntime(q)===i);return vEnvS.sun&&vEnvS.floor&&vEnvS.floor.visible&&b.mesh.castShadow;},id);

  // clic droit sur la pièce → « Matériau de rendu… » → fenêtre d'apparence
  const pc=await page.evaluate(i=>{const b=bodies.find(q=>bodyIdOfRuntime(q)===i),c=new THREE.Box3().setFromObject(b.mesh).getCenter(new THREE.Vector3()).project(camera),
    r=renderer.domElement.getBoundingClientRect();return {x:r.left+(c.x+1)/2*r.width,y:r.top+(1-c.y)/2*r.height};},id);
  await page.mouse.click(pc.x,pc.y,{button:'right'});
  await expect(page.locator('#ctxRdLook')).toBeVisible();
  await page.locator('#ctxRdLook').click();
  await expect(page.locator('#rdLook')).toBeVisible();
  // verre approché (matériau de rendu « verre ») : sans ombre
  await page.locator('#rdLook select').first().selectOption('verre');
  expect(await page.evaluate(i=>renderLookOf(i).mat,id)).toBe('verre');
  await page.waitForFunction(i=>{const b=bodies.find(q=>bodyIdOfRuntime(q)===i);const v=b.mesh.material.userData.vEnv;return v&&v.U.uEnvGlass.value===1&&!b.mesh.castShadow;},id);

  // retour à Actuel (CAO) : matières rendues telles quelles, fond du thème (⚙ refermé par le clic droit : on le rouvre)
  await page.keyboard.press('Escape');
  if(!await page.locator('#optEnv').isVisible())await page.locator('#btnSettings').click();
  await page.locator('#optEnv').selectOption('actuel');
  await page.waitForFunction(()=>!vEnvS.on&&vEnvS.mats.size===0);
  const fin=await page.evaluate(i=>{const b=bodies.find(q=>bodyIdOfRuntime(q)===i);return {patch:!!b.mesh.material.userData.vEnv,fondTex:!!(scene.background&&scene.background.isTexture)};},id);
  expect(fin).toEqual({patch:false,fondTex:false});
  const fond2=(await pixelsVue(page)).fond;
  expect(fond2.reduce((a,v,i)=>a+Math.abs(v-fond0[i]),0),'fond du thème retrouvé').toBeLessThan(12);

  // V0.21.3 : Rendu direct rallumé → un matériau changé s'affiche sans recharger (three reprenait le
  // programme en cache sans nos uniformes : couleur figée sur le GPU jusqu'au Ctrl+R)
  await page.locator('#btnLive').click();
  await page.waitForFunction(i=>{const b=bodies.find(q=>bodyIdOfRuntime(q)===i);return vEnvS.on&&b.mesh.material.userData.vEnv;},id);
  await page.evaluate(i=>setRenderLook(i,'cuivre',null),id);
  const lie=i=>{const m=bodies.find(q=>bodyIdOfRuntime(q)===i).mesh.material,p=renderer.properties.get(m),v=m.userData.vEnv;
    return {lie:!!(v&&p.uniforms&&p.uniforms.uEnvCol===v.U.uEnvCol),gpu:p.uniforms&&p.uniforms.uEnvCol?p.uniforms.uEnvCol.value.getHex():null,cuivre:matDef('cuivre').col,
      U:v?v.U.uEnvCol.value.getHex():null,on:vEnvS.on,vEnv,progs:p.programs?p.programs.size:-1};};
  try{await page.waitForFunction(new Function('i','const r=('+lie+')(i);return r.lie&&r.gpu===r.cuivre;'),id,{timeout:20000});}
  catch(e){throw new Error('uniformes non rebranchés : '+JSON.stringify(await page.evaluate(new Function('i','return ('+lie+')(i);'),id)));}
  await page.locator('#btnLive').click();
  await page.waitForFunction(()=>!vEnvS.on);
  expect(err).toEqual([]);
});

// V1.8.27 — ⚙ « Matériaux réalistes » et « Verre déformant » (98-rendu-vue2-reel) : verre clair à reflets
// ajoutés (vue Actuel et ambiances), aspect CAO rendu à la case décochée, vraie réfraction par une copie
// physique de la forme, métal lisible dans la vue Actuel.
test('vue CAO : matériaux réalistes, verre clair, verre déformant',async({page})=>{
  const err=await demarrerAxe(page);
  const id=await page.evaluate(()=>bodyIdOfRuntime(bodies.find(b=>!b.ghost&&b.shape)));
  const etat=i=>{const me=bodies.find(q=>bodyIdOfRuntime(q)===i).mesh,m=me.material,p=m.userData.mReelP,v=m.userData.vEnv,ch=me.userData.glassPhys;
    return {op:m.opacity,met:m.metalness,glR:p?p.U.uGlR.value:v&&v.U.uGlR?v.U.uGlR.value:-1,cw:m.colorWrite,
      ch:ch?{tr:ch.material.transmission,ior:ch.material.ior,ep:ch.material.thickness}:null};};
  const attendre=(cond)=>page.waitForFunction(new Function('i','const e=('+etat+')(i);return '+cond+';'),id,{timeout:20000});
  await page.evaluate(i=>{setBodyMat(i,'verre');applyBodyStyleLive(i);viewWake();},id);
  await page.locator('#btnSettings').click();
  await expect(page.locator('#optMatReel')).toBeChecked();
  await expect(page.locator('#optVerreRefr')).not.toBeChecked();
  await attendre('e.glR===1&&e.op<0.1&&e.met===0');            // verre clair, reflets ajoutés
  await page.locator('#optMatReel').uncheck();
  await expect(page.locator('#optVerreRefr')).toBeDisabled();
  await attendre('e.glR===-1&&e.op>0.2');                       // aspect CAO : verre laiteux d'avant
  await page.locator('#optMatReel').check();
  await page.locator('#optVerreRefr').check();
  await attendre('e.ch&&e.ch.tr===1&&e.cw===false');           // copie à transmission, corps plus dessiné
  const ep=(await page.evaluate(new Function('i','return ('+etat+')(i);'),id)).ch.ep;
  const dims=await page.evaluate(i=>{const g=bodies.find(q=>bodyIdOfRuntime(q)===i).mesh.geometry;g.computeBoundingBox();const s=g.boundingBox.getSize(new THREE.Vector3());return Math.min(s.x,s.y,s.z);},id);
  expect(ep,'épaisseur du verre = plus petite dimension').toBeCloseTo(Math.max(0.5,dims),3);
  await page.locator('#optEnv').selectOption('studio');           // ambiance : la copie suit, sortie linéaire dans l'image cachée
  await page.waitForFunction(()=>vEnvS.on);
  await attendre('e.ch&&e.cw===false');
  await page.locator('#optEnv').selectOption('actuel');
  await page.waitForFunction(()=>!vEnvS.on);
  await page.locator('#optVerreRefr').uncheck();
  await attendre('!e.ch&&e.cw===true&&e.glR===1');
  // métal dans la vue Actuel : son éclat, sans devenir noir
  await page.evaluate(i=>{setBodyMat(i,'alu-poli');applyBodyStyleLive(i);viewWake();},id);
  await attendre('Math.abs(e.met-0.7)<1e-6');
  await page.locator('#optMatReel').uncheck();
  await attendre('Math.abs(e.met-0.35)<1e-6');                 // aspect CAO uniforme
  await page.locator('#optMatReel').check();
  // V1.8.30 — Fred : « la transparence ne disparaît pas en changeant de matière » : matériau de RENDU (clic
  // droit) verre puis acier dans une ambiance → la pièce redevient opaque, sans toucher aux curseurs
  await page.locator('#optEnv').selectOption('studio');
  await page.waitForFunction(()=>vEnvS.on);
  await page.evaluate(i=>{rdLookSet({id:i},'verre',null,undefined);viewWake();},id);
  await attendre('e.glR===1&&e.op<0.1');
  await page.evaluate(i=>{rdLookSet({id:i},'acier',null,undefined);viewWake();},id);
  await attendre('e.glR===0&&e.op===1');
  await page.evaluate(i=>{rdLookSet({id:i},'verre',null,undefined);viewWake();},id);
  await attendre('e.op<0.1');
  await page.evaluate(i=>{rdLookSet({id:i},null,null,undefined);viewWake();},id); // « Sans matériau »
  await attendre('e.glR===0&&e.op===1');
  await page.locator('#optEnv').selectOption('actuel');
  expect(err).toEqual([]);
});

// V1.23.1 — Vitrine dans la vue 3D : douce (sans miroir) et brillante (avec), lampe et tons de l'atelier, cases et lampes rendues en sortant
test('vue 3D : Vitrine douce et brillante',async({page})=>{
  const err=await demarrerAxe(page);
  const id=await page.evaluate(()=>bodyIdOfRuntime(bodies.find(b=>!b.ghost&&b.shape)));
  await page.locator('#btnSettings').click();
  await page.locator('#optFloor').setChecked(false);await page.locator('#optMirror').setChecked(true);await page.locator('#optShadow').setChecked(false);
  const etat=()=>page.evaluate(i=>{const m=bodies.find(q=>bodyIdOfRuntime(q)===i).mesh.material,v=m.userData.vEnv;
    return {env:vEnv,sol:floorOn,mir:mirrorOn,omb:vShadowOn,hemi:+viewHemi.intensity.toFixed(3),key:+viewKey.intensity.toFixed(3),vit:v?+v.U.uEnvVit.value.toFixed(3):null};},id);
  const avant=await etat();
  await page.locator('#optEnv').selectOption('vitrine');
  await page.waitForFunction(()=>vEnvS.on&&vEnvS.amb==='vitrine'&&vEnvS.mats.size>0&&viewHemi.intensity===0);
  expect(await etat()).toEqual({env:'vitrine',sol:false,mir:false,omb:true,hemi:0,key:1.539,vit:0.871});
  // ombre de contact : grande, floue, visible sous la pièce et nulle au bord de son plan (donc sans bord net)
  await page.waitForFunction(()=>vEnvS.floor&&vEnvS.floor.userData.contact&&vEnvS.floor.userData.contact.plan.visible);
  const ct=await page.evaluate(()=>{const K=vEnvS.floor.userData.contact,N=K.a.width,p=new Uint8Array(N*N*4);renderer.readRenderTargetPixels(K.a,0,0,N,N,p);
    let m=0,bord=0;for(let y=0;y<N;y++)for(let x=0;x<N;x++){const v=p[(y*N+x)*4+3];m=Math.max(m,v);if(!x||!y||x===N-1||y===N-1)bord=Math.max(bord,v);}return {m,bord,op:K.plan.material.opacity};});
  expect(ct.m).toBeGreaterThan(120);expect(ct.bord).toBe(0);expect(ct.op).toBeCloseTo(0.85,3);
  await page.locator('#optEnv').selectOption('vitrineR');
  await page.waitForFunction(()=>vEnvS.amb==='vitrineR');
  await expect.poll(async()=>(await etat()).vit).toBe(0.536);
  expect(await page.evaluate(()=>[floorOn,mirrorOn,vShadowOn,document.getElementById('optMirror').checked].join())).toBe('true,true,true,true');
  await page.locator('#optEnv').selectOption('actuel');
  await page.waitForFunction(()=>!vEnvS.on);
  expect(await page.evaluate(()=>!!(vEnvS.floor&&vEnvS.floor.userData.contact&&vEnvS.floor.userData.contact.plan.visible)),'ombre de contact partie').toBe(false);
  expect(await etat(),'cases et lampes d’avant').toEqual(avant);
  expect(err).toEqual([]);
});
// V1.35.1 — carte graphique perdue puis rendue (pilote relancé, mise en veille) : three.js refait ce qui a des
// données côté programme, pas les images calculées sur la carte (ombre de contact, carte d'ombre, reflets),
// gardées derrière « rien n'a changé » — l'ombre de contact restait vide jusqu'à ce qu'une pièce bouge.
test('vue 3D : Vitrine après perte de la carte graphique',async({page})=>{
  const err=await demarrerAxe(page);
  await page.locator('#btnSettings').click();
  await page.locator('#optEnv').selectOption('vitrine');
  await page.waitForFunction(()=>vEnvS.on&&vEnvS.floor&&vEnvS.floor.userData.contact&&vEnvS.floor.userData.contact.plan.visible);
  const ombre=()=>page.evaluate(()=>{const K=vEnvS.floor&&vEnvS.floor.userData.contact;if(!K)return -1;const N=K.a.width,p=new Uint8Array(N*N*4);renderer.readRenderTargetPixels(K.a,0,0,N,N,p);
    let m=0;for(let i=3;i<p.length;i+=4)m=Math.max(m,p[i]);return m;});
  expect(await ombre()).toBeGreaterThan(120);
  await page.evaluate(()=>{window.__perte=renderer.getContext().getExtension('WEBGL_lose_context');window.__perte.loseContext();});
  await page.waitForFunction(()=>renderer.getContext().isContextLost());
  await page.evaluate(()=>window.__perte.restoreContext());
  await page.waitForFunction(()=>!renderer.getContext().isContextLost());
  await expect.poll(ombre,{timeout:20000,message:'ombre de contact refaite après la perte'}).toBeGreaterThan(120);
  expect(err.filter(t=>!/CONTEXT_LOST|context lost/i.test(t))).toEqual([]);
});
// V1.23.0 — « Vitrine » (aller et retour) et « Exporter pour le web » : la page enregistrée est ouverte seule,
// sans réseau, avec patine usée (attribut aUse, reliefs) et un verre ; elle dessine la pièce et tourne.
test('atelier RENDU : Vitrine et page 3D pour un site',async({page,context})=>{
  const err=await demarrerAxe(page);
  const id=await page.evaluate(()=>bodyIdOfRuntime(bodies.find(b=>!b.ghost&&b.shape)));
  await page.evaluate(i=>setRenderLook(i,'peint-laque',null,{t:'sable',p:'usee'}),id);
  await page.evaluate(()=>rdOpen());
  await page.waitForFunction(()=>rd&&rd.acc&&rd.acc.n>0);
  const avant=await page.evaluate(()=>JSON.stringify(rd.st));
  await page.getByRole('button',{name:'Vitrine',exact:true}).click();
  expect(await page.evaluate(()=>[rd.st.amb,rd.st.tons,rd.st.aretes,rd.st.focale].join())).toBe('vitrine,neutre,non,45');
  await page.getByRole('button',{name:'Vitrine brillante',exact:true}).click(); // V1.23.1 : de l'une à l'autre, sans perdre les réglages d'avant
  expect(await page.evaluate(()=>[rd.st.amb,rd.st.miroir,rd.st.tons].join())).toBe('vitrineR,true,neutre');
  await page.evaluate(()=>{rdClose();rdOpen();}); // fermer l'atelier ne perd pas les réglages d'avant
  await page.getByRole('button',{name:'Revenir à mes réglages'}).click();
  expect(await page.evaluate(()=>JSON.stringify(rd.st)),'réglages rendus').toBe(avant);
  // Vitrine, puis une pièce qui ramène son environnement : tons, exposition et focale reviennent aussi
  expect(await page.evaluate(()=>{const a=Object.assign({},rd.st);rwVitrine();const s=Object.assign({},rd.st);VENV_DOC_KEYS.forEach(k=>{s[k]=a[k];});return JSON.stringify(rwAvant(s))===JSON.stringify(a);}),'environnement d’une autre pièce').toBe(true);
  await page.getByRole('button',{name:'Revenir à mes réglages'}).click();
  await page.getByRole('button',{name:'Vitrine',exact:true}).click();
  await page.waitForFunction(()=>rd.acc.n>=8);
  expect((await imageAtelier(page)).part,'pièce visible en Vitrine').toBeGreaterThan(0.02);
  const [dl]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Exporter pour le web'}).click()]);
  expect(dl.suggestedFilename()).toBe('axe-3d.html');
  await expect(page.getByLabel('Code à coller dans la page du site')).toHaveValue(/^<iframe src="axe-3d\.html"/);
  const html=fs.readFileSync(await dl.path(),'utf8');
  const p2=await context.newPage(),err2=[],dem=[];
  p2.on('pageerror',e=>err2.push(e.message));p2.on('console',m=>{if(m.type()==='error')err2.push(m.text().slice(0,300));});
  p2.on('request',r=>{if(!/^(data|blob):/.test(r.url()))dem.push(r.url());});
  await p2.route('**/axe-3d.html*',r=>r.fulfill({contentType:'text/html; charset=utf-8',body:html}));
  await p2.goto('/axe-3d.html?rotation=0');
  await p2.waitForFunction(()=>window.vue3d&&document.querySelector('#vue.pret'),null,{timeout:60000});
  const part=()=>p2.evaluate(()=>{ // part de pixels couverts par la pièce, lue juste après un dessin
    const {R,S,cam}=vue3d;R.render(S,cam);const c=document.createElement('canvas');c.width=96;c.height=54;const x=c.getContext('2d');x.drawImage(R.domElement,0,0,96,54);
    const d=x.getImageData(0,0,96,54).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>250)n++;return n/(96*54);});
  expect(await part(),'pièce dessinée dans la page').toBeGreaterThan(0.02);
  const p0=await p2.evaluate(()=>vue3d.cam.position.toArray());
  await p2.locator('#vue').focus();await p2.keyboard.press('ArrowRight');
  expect(await p2.evaluate(a=>vue3d.cam.position.distanceTo(new THREE.Vector3(...a)),p0),'la flèche tourne la pièce').toBeGreaterThan(1);
  expect(dem.filter(u=>!/axe-3d\.html|favicon/.test(u)),'aucun autre fichier demandé').toEqual([]);
  expect(err2.filter(t=>!/favicon|404/.test(t))).toEqual([]);
  expect(err).toEqual([]);
});
