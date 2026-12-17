// Tests sur la VRAIE carte graphique (projet Playwright « gpu » : Chromium lancé avec
// ANGLE Direct3D 11, voir playwright.config.cjs). Les tests VM (tests/*.cjs) n'ont pas
// de WebGL2 : ils ne voient que les replis en JavaScript. Le projet « chromium » tourne
// sur SwiftShader (GPU émulé par le processeur). Ici les shaders de taille
// (src/88-fao-79) s'exécutent sur le GPU et sont comparés à la taille JavaScript
// (src/88-fao-70), sur le même parcours : les deux doivent donner la même matière.
//   npm run test:gpu
'use strict';
const {test,expect}=require('@playwright/test');
const fs=require('fs'),path=require('path');

const RACINE=path.join(__dirname,'..','..');
const AXE=path.join(RACINE,'Exemples','Axe.conceptcad');

test.beforeAll(()=>{
  for(const f of ['occt/v3/conceptcad_v3.wasm','Exemples/Axe.conceptcad']){
    // Un .conceptcad compressé peut peser moins de 10 Ko (V0.46.0) : on reconnaît le pointeur à son contenu.
    if(fs.readFileSync(path.join(RACINE,f)).subarray(0,23).toString()==='version https://git-lfs')throw new Error(f+' est un pointeur Git LFS : lancez « git lfs pull ».');
  }
});

async function demarrer(page){
  const err=[];
  page.on('pageerror',e=>err.push('pageerror : '+e.message));
  page.on('dialog',d=>{err.push('dialog : '+d.message());d.dismiss().catch(()=>{});});
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&(occtReady===true||/échec|indisponible/.test(occBaseMsg)),null,{timeout:200000});
  expect(await page.evaluate(()=>occtReady),'noyau OCCT').toBe(true);
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
  return err;
}

// Bouton VISIBLE du ruban moderne (les boutons d'origine sont masqués par l'interface).
const ruban=(page,nom)=>page.locator('#mfRibbon button.mfRb:visible',{hasText:nom}).first();

// Carte graphique vue par la page (WEBGL_debug_renderer_info) : « SwiftShader » = émulée.
async function carte(page){
  return page.evaluate(()=>{const gl=renderer.getContext(),e=gl.getExtension('WEBGL_debug_renderer_info');
    return {nom:e?gl.getParameter(e.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),webgl2:renderer.capabilities.isWebGL2};});
}

test('carte graphique réelle : WebGL2, cibles flottantes, rendu et taille GPU disponibles',async({page})=>{
  const err=await demarrer(page);
  const c=await carte(page);
  test.info().annotations.push({type:'GPU',description:c.nom});
  expect(c.webgl2).toBe(true);
  expect(c.nom,'Chromium tourne sur SwiftShader : pas de carte graphique réelle').not.toMatch(/SwiftShader/i);
  const ok=await page.evaluate(()=>({rendu:faoMatterGpuSupported(),fine:faoMatterFine(),taille:faoCarteGOn()}));
  expect(ok).toEqual({rendu:true,fine:true,taille:true});
  expect(err).toEqual([]);
});

test('Axe, surfaçage + finition boule : taille GPU (shaders) = taille JavaScript, cellule par cellule',async({page})=>{
  const err=await demarrer(page);
  await page.setInputFiles('#fileProj',AXE);
  await page.waitForFunction(()=>doc&&doc.name==='Axe'&&builtEngine==='exact'&&bodies.some(b=>b.shape)&&faoSolidSettled(),null,{timeout:120000});
  await page.locator('[data-mfws="fao"]').first().click();
  await ruban(page,'Surfaçage').click();
  await page.waitForFunction(()=>faoDoc().ops.some(o=>o.type==='facing'));
  // Surfaçage 1,5 mm sous le dessus du brut (par défaut il est AU dessus : rien à tailler),
  // puis finition 3D à la fraise boule D8 (T3) : profil d'outil arrondi, cotes variables.
  await page.evaluate(()=>{const s=faoStock(),job=faoDoc();
    job.ops.find(o=>o.type==='facing').z=+(s.z1-1.5).toFixed(3);
    const op=faoOpDefaults('geofinish');op.toolId='T3';op.step=2;job.ops.push(op);});
  await ruban(page,'Régénérer').click();
  await page.waitForFunction(()=>!faoPrevStale&&/FAO : \d+ points de parcours/.test(faceEl.textContent),null,{timeout:120000});
  const R=await page.evaluate(async()=>{
    faoViewerModeSet('reel');
    const z1=faoStock().z1,ops=faoDoc().ops.filter(o=>o.on).map(o=>o.type+':'+faoOpMoves(o,faoDoc()).length);
    if(!faoViewerOpen())return {err:'simulation impossible à ouvrir'};
    const vw=faoVw;vw.t=vw.T; // tout le parcours, rattrapage 0 → T d'un coup
    // 1. GPU : grille neuve, taille par les shaders, hauteurs relues dans la cible flottante
    faoViewerMatterEnable(vw,false);
    if(!vw.cg)return {err:'taille GPU non branchée (vw.gpu='+!!vw.gpu+', vw.rm='+!!vw.rm+')'};
    const M=vw.cg.maps[0],nx=M.m.nx,ny=M.m.ny,gl=renderer.getContext();
    const px=new Float32Array(nx*ny*4),prev=renderer.getRenderTarget();
    renderer.setRenderTarget(M.rt);gl.readBuffer(gl.COLOR_ATTACHMENT0);gl.readPixels(0,0,nx,ny,gl.RGBA,gl.FLOAT,px);renderer.setRenderTarget(prev);
    const hG=new Float32Array(nx*ny);for(let i=0;i<nx*ny;i++)hG[i]=px[i*4];
    // 2. JavaScript : même parcours, taille faoMatterCarveTo
    const on=faoCarteGOn;faoCarteGOn=()=>false;
    let hC;try{faoViewerMatterEnable(vw,false);hC=Float32Array.from(vw.matterGrid.h);}finally{faoCarteGOn=on;}
    if(vw.cg)return {err:'le repli JavaScript a gardé la taille GPU'};
    if(hC.length!==hG.length)return {err:'grilles différentes : '+hC.length+' / '+hG.length};
    // 3. écarts
    let lo=1e9,max=0,n1=0,n10=0,taille=0;
    for(let i=0;i<hC.length;i++){const d=Math.abs(hG[i]-hC[i]);lo=Math.min(lo,hC[i]);if(d>max)max=d;if(d>0.01)n1++;if(d>0.1)n10++;if(hC[i]<z1-1e-3||hG[i]<z1-1e-3)taille++;}
    const res={ops,nx,ny,pas:M.m.pas,cellules:hC.length,taillees:taille,haut:z1,bas:lo,max,n1,n10};
    faoViewerClose();
    return res;
  });
  test.info().annotations.push({type:'écarts',description:JSON.stringify(R)});
  console.log('  GPU vs JS :',JSON.stringify(R));
  expect(R.err,R.err).toBeUndefined();
  expect(R.taillees,'les opérations enlèvent de la matière').toBeGreaterThan(R.cellules*0.05);
  // Le shader lit le profil de l'outil dans une table resserrée vers le bord (faoCarteGProfil),
  // le JavaScript calcule l'arc exact ; reste le float32 du GPU (≈ 1 µm). Avec l'ancienne table
  // régulière de 48 points : 0,2 mm d'écart au bord de la boule, sur 1 % des cellules.
  expect(R.max,'écart maximal GPU / JavaScript').toBeLessThan(0.005);
  expect(R.n1,'cellules à plus de 0,01 mm').toBe(0);
  expect(err).toEqual([]);
});

// Couleur par outil (V1.8.26, demande de Fred : « une couleur par outil, comme le fait Fusion360 », sur la
// matière simulée) : la taille sur la carte graphique range le numéro de l'outil avec chaque coupe
// (src/88-fao-74). Surfaçage (outil 1) puis finition boule T3 (outil 2) : ce que seule la finition
// atteint (sous le surfaçage) porte 2, le reste du surfacé 1 ou 2, le brut jamais touché 0 ; idem
// dans le moteur « lisse » (2e cible 3D). Le rendu lit ces numéros (pixels colorés de la vue).
test('simulation : couleur par outil, numéro de l’outil rangé avec chaque coupe (cartes et lisse)',async({page})=>{
  const err=await demarrer(page);
  await page.setInputFiles('#fileProj',AXE);
  await page.waitForFunction(()=>doc&&doc.name==='Axe'&&builtEngine==='exact'&&bodies.some(b=>b.shape)&&faoSolidSettled(),null,{timeout:120000});
  await page.locator('[data-mfws="fao"]').first().click();
  await ruban(page,'Surfaçage').click();
  await page.waitForFunction(()=>faoDoc().ops.some(o=>o.type==='facing'));
  await page.evaluate(()=>{const s=faoStock(),job=faoDoc();
    job.ops.find(o=>o.type==='facing').z=+(s.z1-1.5).toFixed(3);
    const op=faoOpDefaults('geofinish');op.toolId='T3';op.step=2;job.ops.push(op);});
  await ruban(page,'Régénérer').click();
  await page.waitForFunction(()=>!faoPrevStale&&/FAO : \d+ points de parcours/.test(faceEl.textContent),null,{timeout:120000});
  const R=await page.evaluate(()=>{
    faoViewerModeSet('reel');faoEngineSet('cartes');faoTcSet(true);
    if(!faoViewerOpen())return {err:'simulation impossible à ouvrir'};
    const vw=faoVw,zf=faoDoc().ops.find(o=>o.type==='facing').z,z1=faoStock().z1;vw.t=vw.T;
    const res={outils:(vw.tcList||[]).map(e=>e.id+':'+e.label),legende:!!(faoVwTcLeg&&faoVwTcLeg.style.display!=='none'&&/T3/.test(faoVwTcLeg.textContent))};
    // 1. cartes : hauteur (cible 0) et numéro (B de la cible 2), cellule par cellule
    faoViewerMatterEnable(vw,false);
    if(!vw.cg)return {err:'taille GPU non branchée'};
    const M=vw.cg.maps[0],nx=M.m.nx,ny=M.m.ny,gl=renderer.getContext(),prev=renderer.getRenderTarget();
    const lire=k=>{const px=new Float32Array(nx*ny*4);renderer.setRenderTarget(M.rt);gl.readBuffer(gl.COLOR_ATTACHMENT0+k);gl.readPixels(0,0,nx,ny,gl.RGBA,gl.FLOAT,px);return px;};
    const H=lire(0),W=lire(2);renderer.setRenderTarget(prev);gl.readBuffer(gl.COLOR_ATTACHMENT0);
    const c={0:0,1:0,2:0,autre:0};let sousSurf=0,sousSurf2=0,tailleSans=0,intactAvec=0;
    for(let i=0;i<nx*ny;i++){const h=H[i*4],id=Math.round(W[i*4+2]);c[id in c?id:'autre']++;
      if(h<zf-0.02){sousSurf++;if(id===2)sousSurf2++;}
      if(h<z1-1e-3&&id===0)tailleSans++;if(h>=z1-1e-6&&id!==0)intactAvec++;}
    Object.assign(res,{cartes:c,sousSurf,sousSurf2,tailleSans,intactAvec});
    // 2. lisse : numéros de la 2e cible 3D, toutes les couches
    faoEngineSet('sdf');
    const E=vw.eng;
    if(!E||!E.gpuCut||!E.sc||!E.sc.rtI){res.lisse={err:'taille GPU du moteur lisse non branchée'};}
    else{const n=E.D.n,px=new Uint8Array(n[0]*n[1]*4),l={0:0,1:0,2:0,autre:0};
      for(let k=0;k<n[2];k++){renderer.setRenderTarget(E.sc.rtI,k);gl.readPixels(0,0,n[0],n[1],gl.RGBA,gl.UNSIGNED_BYTE,px);
        for(let i=0;i<n[0]*n[1];i++){const id=px[i*4];l[id in l?id:'autre']++;}}
      renderer.setRenderTarget(prev);res.lisse=l;}
    // 3. rendu : pixels changés par la case « couleur par outil » — vue de dessus (beaucoup), bas du flanc
    //    du brut jamais taillé (rien), pour les trois affichages : colonnes, lisse, lancer de rayons
    const B=faoViewerMatterBox(),C=B.getCenter(new THREE.Vector3()),sz=B.getSize(new THREE.Vector3());
    const img=()=>{renderer.render(scene,camera);const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,p=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,p);return p;};
    const ecart=Z=>{faoTcSet(true);const a=img();faoTcSet(false);const b=img();faoTcSet(true);const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight;
      let r=null;if(Z){const p=[new THREE.Vector3(B.min.x,B.min.y,Z[0]),new THREE.Vector3(B.max.x,B.min.y,Z[1])].map(v=>v.project(camera)).map(v=>[(v.x+1)/2*w,(v.y+1)/2*h]);
        r=[Math.min(p[0][0],p[1][0])+3,Math.max(p[0][0],p[1][0])-3,Math.min(p[0][1],p[1][1])+3,Math.max(p[0][1],p[1][1])-3];}
      let d=0,n=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){if(r&&(x<r[0]||x>r[1]||y<r[2]||y>r[3]))continue;n++;const i=(y*w+x)*4;if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>40)d++;}return {d,n};};
    const vue=(dessus)=>{if(dessus)camera.position.set(C.x,C.y-1,B.max.z+sz.length()*1.5);else camera.position.set(C.x,B.min.y-sz.length()*1.5,B.min.z+sz.z*0.3);
      controls.target.set(C.x,C.y,dessus?C.z:B.min.z+sz.z*0.3);camera.up.set(0,0,1);camera.lookAt(controls.target);camera.updateMatrixWorld();};
    const mesure=()=>{vue(true);const d=ecart();vue(false);return {dessus:d,flanc:ecart([B.min.z,B.min.z+sz.z*0.3])};};
    const vis=[vw.tool,vw.line].filter(Boolean).map(o=>[o,o.visible]);vis.forEach(v=>v[0].visible=false);
    res.vueLisse=mesure();
    faoEngineSet('cartes');res.vueCartes=Object.assign(mesure(),{gpu:!!vw.gpu,cg:!!vw.cg});
    // lancer de rayons (pris quand le parcours a des opérations inclinées) : un axe sur le 1er point suffit
    vw.pts[0].ax=[0,0,1];faoViewerMatterEnable(vw,false);res.vueRm=Object.assign(mesure(),{rm:!!vw.rm,cg:!!vw.cg});vw.pts[0].ax=null;
    vis.forEach(v=>v[0].visible=v[1]);
    res.shaders=(renderer.info.programs||[]).filter(p=>p.diagnostics&&!p.diagnostics.runnable).map(p=>p.name);
    faoViewerClose();res.legendeApres=!!(faoVwTcLeg&&faoVwTcLeg.style.display!=='none');
    return res;
  });
  test.info().annotations.push({type:'couleurs',description:JSON.stringify(R)});
  console.log('  couleur par outil :',JSON.stringify(R));
  expect(R.err,R.err).toBeUndefined();
  expect(R.outils.length,'deux outils en jeu').toBe(2);
  expect(R.legende,'légende affichée avec T3').toBe(true);
  expect(R.cartes.autre,'numéros inconnus').toBe(0);
  expect(R.cartes[1],'cellules du surfaçage').toBeGreaterThan(0);
  expect(R.cartes[2],'cellules de la finition').toBeGreaterThan(0);
  expect(R.sousSurf,'la finition descend sous le surfaçage').toBeGreaterThan(0);
  expect(R.sousSurf2,'sous le surfaçage : toujours la finition').toBe(R.sousSurf);
  expect(R.tailleSans,'cellule taillée sans outil').toBe(0);
  expect(R.intactAvec,'brut intact coloré').toBe(0);
  expect(R.lisse.err,R.lisse.err).toBeUndefined();
  expect(R.lisse[1]>0&&R.lisse[2]>0&&R.lisse.autre===0,'lisse : numéros 1 et 2 rangés').toBe(true);
  expect(R.vueCartes.gpu&&R.vueCartes.cg,'colonnes + taille GPU').toBe(true);
  expect(R.vueRm.rm&&R.vueRm.cg,'lancer de rayons + taille GPU').toBe(true);
  for(const [k,V] of [['lisse',R.vueLisse],['colonnes',R.vueCartes],['lancer de rayons',R.vueRm]]){
    expect(V.dessus.d,k+' : vue de dessus, la case change la vue').toBeGreaterThan(20000);
    expect(V.flanc.n,k+' : bas du flanc vu').toBeGreaterThan(5000);
    expect(V.flanc.d,k+' : bas du flanc du brut (jamais taillé), la case n’y change rien').toBeLessThan(V.flanc.n*0.01);
  }
  expect(R.shaders,'shaders compilés').toEqual([]);
  expect(R.legendeApres,'légende retirée en quittant').toBe(false);
  expect(err).toEqual([]);
});

// Centre de rotation en simulation (V0.69.2, demande de Fred : « mettre le point sur les faces du solide
// et pas du brut ») : la pièce, masquée par la matière, est visée en premier ; hors de la pièce, la
// matière simulée, dont les hauteurs vivent sur la carte graphique (faoViewerMatterHit, src/88-fao-77).
test('simulation : la rotation tourne autour du point visé sur la pièce, sinon sur la matière',async({page})=>{
  const err=await demarrer(page);
  await page.setInputFiles('#fileProj',AXE);
  await page.waitForFunction(()=>doc&&doc.name==='Axe'&&builtEngine==='exact'&&bodies.some(b=>b.shape)&&faoSolidSettled(),null,{timeout:120000});
  await page.locator('[data-mfws="fao"]').first().click();
  await ruban(page,'Surfaçage').click();
  await page.waitForFunction(()=>faoDoc().ops.some(o=>o.type==='facing'));
  await page.evaluate(()=>{const s=faoStock();faoDoc().ops.find(o=>o.type==='facing').z=+(s.z1-1.5).toFixed(3);});
  await ruban(page,'Régénérer').click();
  await page.waitForFunction(()=>!faoPrevStale&&/FAO : \d+ points de parcours/.test(faceEl.textContent),null,{timeout:120000});
  // Tout le parcours joué, caméra de biais sur le brut.
  const V=await page.evaluate(()=>{
    faoViewerModeSet('reel');
    if(!faoViewerOpen())return {err:'simulation impossible à ouvrir'};
    const vw=faoVw;vw.t=vw.T;faoViewerMatterEnable(vw,false);
    if(!vw.cg)return {err:'taille GPU non branchée'};
    const s=faoStock(),B=faoViewerMatterBox(),C=B.getCenter(new THREE.Vector3()),r=renderer.domElement.getBoundingClientRect();
    const ecran=q=>{const n=q.clone().project(camera);return {x:r.left+(n.x+1)/2*r.width,y:r.top+(1-n.y)/2*r.height};};
    camera.position.copy(C).add(new THREE.Vector3(1,-1,1.5).multiplyScalar(B.getSize(new THREE.Vector3()).length()));
    controls.target.copy(C);camera.up.set(0,0,1);camera.lookAt(C);camera.updateMatrixWorld();controls.update();
    const pieces=(vw.hideBodies||[]).map(b=>b.mesh).filter(m=>m&&m.isMesh);
    const surPiece=(x,y)=>{rayc.setFromCamera(new THREE.Vector2(((x-r.left)/r.width)*2-1,-((y-r.top)/r.height)*2+1),camera);
      const H=[];pieces.forEach(m=>{m.updateMatrixWorld();THREE.Mesh.prototype.raycast.call(m,rayc,H);});H.sort((a,b)=>a.distance-b.distance);return H[0]?H[0].point:null;};
    // A : le centre de la pièce, sous la matière ; B : un coin du brut surfacé, hors de la pièce
    const bb=new THREE.Box3();pieces.forEach(m=>bb.expandByObject(m));
    const a=ecran(bb.getCenter(new THREE.Vector3()).setZ(bb.max.z));
    const PB=new THREE.Vector3(s.x0+(s.x1-s.x0)*0.04,s.y0+(s.y1-s.y0)*0.04,s.z1-1.5).applyMatrix4(vw.matter.matrixWorld),b=ecran(PB);
    const hA=viewHitAt(a.x,a.y),pA=surPiece(a.x,a.y),hB=viewHitAt(b.x,b.y),pB=surPiece(b.x,b.y);
    // Même rayon, tailles JavaScript et carte graphique : même point de matière.
    const on=faoCarteGOn;faoCarteGOn=()=>false;let hJ;
    try{faoViewerMatterEnable(vw,false);hJ=viewHitAt(b.x,b.y);}finally{faoCarteGOn=on;}
    faoViewerMatterEnable(vw,false);
    return {a,b,pieces:pieces.length,surA:!!pA,dA:hA&&pA&&hA.distanceTo(pA),horsB:!pB,dB:hB&&hB.distanceTo(PB),dJ:hB&&hJ&&hB.distanceTo(hJ),
      vide:viewHitAt(r.left+4,r.top+4)===null,centre:orbitPivot().distanceTo(C),rendu:!!(vw.rm||vw.gpu)};
  });
  console.log('  pivot simulation :',JSON.stringify(V));
  expect(V.err,V.err).toBeUndefined();
  expect(V.rendu).toBe(true);
  expect(V.pieces,'la pièce masquée pendant la simulation').toBeGreaterThan(0);
  expect(V.surA,'le point A est sur la pièce').toBe(true);
  expect(V.dA,'point visé sur une face de la pièce, pas sur la matière').toBeLessThan(1e-6);
  expect(V.horsB,'le point B est hors de la pièce').toBe(true);
  expect(V.dB,'hors de la pièce : point sur la matière taillée').toBeLessThan(0.6);
  expect(V.dJ,'relu sur la carte graphique = calculé en JavaScript').toBeLessThan(0.05);
  expect(V.vide,'dans le vide : pas de point').toBe(true);
  expect(V.centre,'dans le vide : centre du brut simulé').toBeLessThan(1e-6);
  // Vrai glisser à la souris sur la pièce : le point visé ne bouge pas à l'écran.
  const cam0=await page.evaluate(()=>camera.position.toArray());
  await page.mouse.move(V.a.x,V.a.y);await page.mouse.down();
  await page.mouse.move(V.a.x+60,V.a.y+25,{steps:6});
  const piv=await page.evaluate(()=>_fo&&_fo.P&&_fo.P.toArray());
  await page.waitForTimeout(200);
  await page.screenshot({path:test.info().outputPath('pivot-simulation.png')});
  await page.mouse.up();
  await page.waitForFunction(()=>!_fo);
  const G=await page.evaluate(p=>{const r=renderer.domElement.getBoundingClientRect(),n=new THREE.Vector3(p[0],p[1],p[2]).project(camera);
    return {x:r.left+(n.x+1)/2*r.width,y:r.top+(1-n.y)/2*r.height,cam:camera.position.toArray()};},piv);
  expect(piv,'pivot du glisser').toBeTruthy();
  expect(Math.hypot(G.cam[0]-cam0[0],G.cam[1]-cam0[1],G.cam[2]-cam0[2]),'la vue a tourné').toBeGreaterThan(1);
  expect(Math.hypot(G.x-V.a.x,G.y-V.a.y),'le point visé reste sous la souris de départ').toBeLessThan(3);
  await page.evaluate(()=>faoViewerClose());
  expect(err).toEqual([]);
});

// Atelier RENDU, second moteur (src/98-rendu-rayons.js) : three-gpu-pathtracer sur un three récent,
// empaqueté à part (threejs/rendu-rayons.js) et chargé seulement quand on choisit le moteur.
test('atelier RENDU, « Lancer de rayons » : chargé à la demande, affinage sur le GPU, PNG 1920×1080',async({page})=>{
  const err=await demarrer(page);
  page.on('console',m=>{if(m.type()==='error')err.push('console : '+m.text().slice(0,300));});
  await page.setInputFiles('#fileProj',AXE);
  await page.waitForFunction(()=>doc&&doc.name==='Axe'&&builtEngine==='exact'&&bodies.some(b=>b.shape),null,{timeout:120000});
  await page.evaluate(()=>{try{localStorage.removeItem('minifusion_rendu');}catch(e){}});
  await page.locator('#btnRender').click();
  await page.waitForFunction(()=>rd&&rd.acc&&rd.acc.n>=1);
  expect(await page.evaluate(()=>typeof window.RDPT),'bibliothèque chargée sans être demandée').toBe('undefined');
  await page.locator('#rdPanel .rdSeg button',{hasText:'Lancer de rayons'}).click();
  await page.waitForFunction(()=>rd.rt&&rd.rt.pt&&rd.rt.pt.samples>=32,null,{timeout:180000});
  const R=await page.evaluate(()=>{
    const W=96,H=54,c=document.createElement('canvas');c.width=W;c.height=H;
    const x=c.getContext('2d');x.drawImage(rd.rt.canvas,0,0,W,H);
    const d=x.getImageData(0,0,W,H).data,teintes=new Set();let opaque=0;
    for(let i=0;i<W*H;i++){if(d[i*4+3]>200)opaque++;teintes.add((d[i*4]>>3)+','+(d[i*4+1]>>3)+','+(d[i*4+2]>>3));}
    return {rayons:RDPT.THREE.REVISION,cao:THREE.REVISION,opaque:opaque/(W*H),teintes:teintes.size,visible:rd.rt.canvas.style.visibility};
  });
  test.info().annotations.push({type:'lancer de rayons',description:JSON.stringify(R)});
  expect(R.rayons).toBe('187');
  expect(R.cao,'la CAO et le lancer de rayons sur la même version de three').toBe('187');
  expect(R.visible).toBe('visible');
  expect(R.opaque,'pièce et sol dessinés').toBeGreaterThan(0.05);
  expect(R.teintes,'image ombrée, pas un aplat').toBeGreaterThan(40);
  // couches et patine (V0.13.0) : peinture métallisée usée — paillettes, bandes d'usure, textures périodiques
  const P=await page.evaluate(async()=>{
    rd.srcs.filter(s=>s.id).forEach(s=>setRenderLook(s.id,'peint-metal',null,{p:'usee'}));rdRefresh('objets');
    for(let i=0;i<600&&rd.rt.pt.samples<16;i++)await new Promise(r=>setTimeout(r,100));
    const ms=[];rd.rt.group.traverse(o=>{if(o.isMesh)ms.push(o);});
    return {samples:rd.rt.pt.samples,maillages:ms.length,usure:ms.every(o=>!!o.geometry.attributes.color),
      normales:ms.every(o=>!!o.material.normalMap),aUse:rd.group.children.every(m=>!!m.geometry.attributes.aUse)};
  });
  test.info().annotations.push({type:'patine',description:JSON.stringify(P)});
  expect(P.samples).toBeGreaterThanOrEqual(16);
  expect(P.aUse,'moteur rapide : bandes d’usure (aUse)').toBe(true);
  expect(P.usure&&P.normales,'lancer de rayons : couleurs d’usure et carte de normales (paillettes)').toBe(true);
  expect(P.maillages,'un maillage par plan de projection').toBeGreaterThan(1);
  // scène (V0.14.0) : studio courbe, puis support « tapis de découpe » — les deux moteurs
  const Sc=await page.evaluate(async()=>{
    const att=async()=>{for(let i=0;i<600&&rd.rt.pt.samples<16;i++)await new Promise(r=>setTimeout(r,100));return rd.rt.pt.samples;};
    rd.st.fond='studio';rdRefresh('fond');const s1=await att();
    const st={rapide:!!(rd.studio&&rd.studio.visible&&!rd.disk.visible),rayons:!!rd.rt.studio,s1};
    rd.st.fond='degrade';rd.st.support='tapis';rdRefresh('fond');const s2=await att();
    return Object.assign(st,{sans:!rd.rt.studio&&!rd.studio.visible,tapis:!!rd.rt.floor.material.map&&rd.disk.material.uniforms.uSup.value===1,s2});
  });
  test.info().annotations.push({type:'scène',description:JSON.stringify(Sc)});
  expect(Sc,'studio puis tapis de découpe').toEqual({rapide:true,rayons:true,s1:Sc.s1,sans:true,tapis:true,s2:Sc.s2});
  expect(Math.min(Sc.s1,Sc.s2)).toBeGreaterThanOrEqual(16);
  // finition (V0.15.0) : le vignettage assombrit le coin, le débruitage lisse le grain du fond ; V0.15.2 : le halo se voit
  const Fi=await page.evaluate(()=>{
    const px=()=>{const c=document.createElement('canvas');c.width=96;c.height=54;const x=c.getContext('2d');x.drawImage(rd.rt.canvas,0,0,96,54);return x.getImageData(0,0,96,54).data;};
    const grain=d=>{let s=0;for(let y=40;y<52;y++)for(let x=2;x<20;x++){const o=(y*96+x)*4,q=o+4;s+=Math.abs(d[o]-d[q]);}return s;};
    rd.busy=true;rd.st.support='';rd.st.pDen=0;rtPresent();const a=px();
    rd.st.pVig=1;rtPresent();const v=px();rd.st.pVig=0;rd.st.pHalo=1;rtPresent();const h=px();rd.st.pHalo=0;
    let dh=0;for(let i=0;i<a.length;i+=4)dh+=Math.abs(h[i]-a[i])+Math.abs(h[i+1]-a[i+1])+Math.abs(h[i+2]-a[i+2]);dh/=3*a.length/4;
    rd.st.pDen=1;rtPresent();const d=px();rd.st.pDen=0.5;rtPresent();rd.busy=false;
    return {coin:a[0],coinVig:v[0],halo:+dh.toFixed(2),grainBrut:grain(a),grainDebruite:grain(d)};
  });
  test.info().annotations.push({type:'finition',description:JSON.stringify(Fi)});
  expect(Fi.coinVig,'vignettage').toBeLessThan(Fi.coin-20);
  expect(Fi.halo,'halo : écart moyen à 100 %').toBeGreaterThan(1);
  expect(Fi.grainDebruite,'débruitage').toBeLessThanOrEqual(Fi.grainBrut);
  await page.evaluate(()=>{rd.st.calques=true;rdPanel();});
  await page.evaluate(()=>{rd.st.ech=16;rdPanel();rdFoot();}); // 128 échantillons
  const [dl]=await Promise.all([page.waitForEvent('download',{timeout:180000}),page.locator('#rdPanel .rdGo').click()]);
  expect(dl.suggestedFilename()).toMatch(/1920x1080 \(rayons\) - calques\.zip$/); // calques séparés : beauté + 5 calques
  const zf=test.info().outputPath('calques.zip');await dl.saveAs(zf);
  const zb=fs.readFileSync(zf),noms=[];for(let i=0;i+30<zb.length;i++)if(zb.readUInt32LE(i)===0x04034b50){const n=zb.readUInt16LE(i+26);noms.push(zb.slice(i+30,i+30+n).toString());}
  expect(noms).toEqual(['1 - beaute.png','2 - masque.png','3 - profondeur.png','4 - normales.png','5 - identifiants.png','6 - ombre.png']);
  // retour au moteur rapide : canevas et contexte du lancer de rayons libérés
  await page.locator('#rdPanel .rdSeg button',{hasText:'Rapide'}).click();
  expect(await page.evaluate(()=>!rd.rt&&!document.querySelector('#rdView canvas.rdPT'))).toBe(true);
  await page.keyboard.press('Escape');
  expect(err).toEqual([]);
});

// V1.8.28 (Fred : « le rendu du brut restant est dégradé ») : brut « résultat d'un posage » taillé par le
// moteur « Lisse » sur la carte graphique, champ relu ensuite — même forme que la taille sur le processeur.
test('brut « résultat d’un posage » : taille sur la carte = taille JavaScript, paroi nette, posage retourné',async({page})=>{
  const err=await demarrer(page);
  const r=await page.evaluate(()=>{
    bodies.length=0;
    const tools=[{id:'T1',num:1,name:'D10',kind:'flat',d:10,cornerR:0,flutes:3,vc:250,fz:0.06}];
    const mk=function(id,name,extra){const s=faoDefaultSetup();s.id=id;s.name=name;s.stockSrc='manual';
      s.stock={x0:0,y0:0,z0:0,x1:100,y1:80,z1:20};s.tools=JSON.parse(JSON.stringify(tools));s.ops=[];return Object.assign(s,extra||{});};
    const S1=mk('S1','Dessus'),S2=mk('S2','Retourné',{frame:{flipZ:true}}),th=30*Math.PI/180;
    S1.ops=[{id:'p1',on:true,toolId:'T1',type:'pocket',x0:10,y0:10,x1:50,y1:70,ztop:20,zbot:10,ap:5,ae:5,radial:0,axial:0},
      {id:'f30',on:true,toolId:'T1',type:'facing',frame:{z:[-Math.sin(th),0,Math.cos(th)],x:'+X'},z:-15,ae:6,arrondi:0}];
    doc.fao={setups:[S1,S2],activeSetupId:'S2'};faoSanitiseOps(S1);
    S1.ops.forEach(o=>faoRegenOn(S1,()=>faoOpMoves(o,S1)));
    S2.stockShape='posage';S2.stockFrom='S1';S2.stockSrc='bodies';
    const probe=()=>{faoBpMemo.clear();S2.stock=null;const t=performance.now();faoRegenOn(S2,()=>faoStock());const ms=performance.now()-t;
      const m=faoStockMeshOf(S2),nx=401,ny=321,top=new Float32Array(nx*ny).fill(-1/0),bot=new Float32Array(nx*ny).fill(1/0);
      faoBpRaster(m,0,-80,0.25,nx,ny,top,bot,i=>i*0.25,j=>-80+j*0.25);
      const R=faoBpMemo.get('S1');return {bot,ms:Math.round(ms),gpu:R.gpu,pas:R.pas,at:(x,y)=>bot[Math.round((y+80)/0.25)*nx+Math.round(x/0.25)]};};
    const G=probe();faoBpNoGpu=true;const C=probe();faoBpNoGpu=false;
    // écart hors des arêtes de la poche : une arête vive est arrondie d'environ un pas
    // du champ, et les deux pas diffèrent (carte 0,28 mm, processeur 0,44 mm)
    let loin=0,ou=null;for(let j=0;j<321;j++)for(let i=0;i<401;i++){const k=j*401+i,v=G.bot[k],x=i*0.25,y=80-j*0.25;
      {const qx=Math.abs(x-30)-15,qy=Math.abs(y-40)-25; // poche = rectangle 40 × 60 aux coins de R5 (fraise Ø10)
       const dr=Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-5;if(Math.abs(dr)<1.2)continue;}
      if(x<1.2||x>98.8||y<1.2||y>78.8)continue;
      if(isFinite(v)&&isFinite(C.bot[k])&&Math.abs(v-C.bot[k])>loin){loin=Math.abs(v-C.bot[k]);ou=[i*0.25,-80+j*0.25,v,C.bot[k]];}}
    return {gpu:G.gpu,cpu:C.gpu,msG:G.ms,msC:C.ms,pasG:G.pas,pasC:C.pas,loin,ou,
      fond:G.at(30,-40),dehors:G.at(80,-40),paroiA:G.at(50.25,-40),paroiB:G.at(49.75,-40),plan:G.at(5,-40)};
  });
  console.log('brut résultat d’un posage :',JSON.stringify(r));
  expect(r.gpu,'taille sur la carte graphique').toBe(true);
  expect(r.cpu).toBe(false);
  expect(r.pasG).toBeLessThan(r.pasC);
  expect(Math.abs(r.fond+10)).toBeLessThan(0.05);      // poche du posage 1, dessous une fois retourné
  expect(Math.abs(r.dehors+20)).toBeLessThan(0.01);
  expect(r.paroiA).toBeLessThan(-19.5);                // paroi x = 50 nette : la rampe d'une maille (V1.6.1) donnait ≈ −15 à 0,25 mm
  expect(r.paroiB).toBeGreaterThan(-10.3);
  expect(Math.abs(r.plan-(Math.tan(30*Math.PI/180)*5+2.68)*-1)).toBeLessThan(0.3); // surfaçage incliné 3+2
  expect(r.loin,'carte et processeur : même matière hors des parois').toBeLessThan(0.08);
  expect(err).toEqual([]);
});
