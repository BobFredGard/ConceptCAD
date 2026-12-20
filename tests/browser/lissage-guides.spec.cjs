// Guides d'un lissage choisies courbe par courbe dans la vue (V1.31.0, src/75-lissage-guides-choix) :
// deux esquisses à plat et une esquisse 3D à quatre splines séparées.
// MF_PIECE=<fichier .conceptcad> : même essai sur un fichier donné.
'use strict';
const {test,expect}=require('@playwright/test');
test('Lissage : guides choisies courbe par courbe',async({page})=>{
  const err=[];page.on('pageerror',e=>err.push(e.message+' '+(e.stack||'').split('\n')[1]));page.setDefaultTimeout(20000);
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady===true,null,{timeout:200000});
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
  if(process.env.MF_PIECE){await page.setInputFiles('#fileProj',process.env.MF_PIECE);await page.waitForFunction(()=>e3List().length===1);}
  else await page.evaluate(()=>{
    const car=(id,nom,z,x,y)=>({op:'sketch',id,name:nom,plane:'XY',offset:z,shapes:[{rect:[-x,-y,x,y]}]});
    const r=mfScriptRun([car('a','Esquisse 1',0,52,30),car('b','Esquisse 2',50,18,18)]);if(!r.ok)throw new Error(r.error);
    const s=e3Norm([{id:'e3q',name:'Esquisse 3D 1',seq:50,visible:true,cao:true,pts:{p1:[18,-18,50],p2:[21,-19.5,33.5],p3:[40,-27,21],p4:[52,-30,0]},lines:[],ents:[{id:'e5',t:'spline',pts:['p1','p2','p3','p4']}],rels:[],dims:[],
      reps:[{id:'q16',mode:'mir',src:['e5'],pm:{},pl:'YZ'},{id:'q24',mode:'mir',src:['q16'],pm:{},pl:'XZ'}]}])[0];
    e3rSuit(s);doc.esq3d=[s];markDirty();rebuild();renderTree();});
  await page.evaluate(()=>{camera.position.set(110,-170,130);controls.target.set(0,0,22);controls.update();});
  await page.evaluate(()=>askLoft());await page.waitForTimeout(300);
  const T=await page.evaluate(()=>[loftIds(lfNew).length,[...document.querySelectorAll('.lfGuides option')].map(o=>o.textContent)]);
  expect(T).toEqual([2,['＋ ajouter toutes les courbes d’une esquisse…','Esquisse 3D 1']]);
  // milieu de chaque courbe à l'écran
  const mil=k=>page.evaluate(k=>{const g=lgProposables(e3List()[0].id)[k],v=new THREE.Vector3(...lgAt(g,g.m*.45)).project(camera),r=renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];},k);
  const clic=async k=>{const[x,y]=await mil(k);await page.mouse.move(x-5,y);await page.mouse.move(x+1,y);await page.waitForTimeout(60);const m=await page.evaluate(()=>faceEl.textContent);await page.mouse.click(x+1,y);await page.waitForTimeout(60);return m;};
  const etat=()=>page.evaluate(()=>({n:loftGuideRefs(lfNew).length,note:document.querySelector('#props').innerText,bas:faceEl.textContent}));
  await page.locator('.lfGuidePick').click();
  expect(await clic(0)).toContain('clic pour la prendre');expect((await etat()).n).toBe(1);
  expect(await clic(1)).toContain('clic pour la prendre');let s=await etat();expect(s.n).toBe(2);
  expect(s.note).toContain('2 sections, 2 courbes guides');
  const[sx,sy]=await mil(2);await page.mouse.move(sx,sy);await page.waitForTimeout(80);await page.screenshot({path:'test-results/guides-choix.png'});
  expect(await clic(0)).toContain('clic pour la retirer');expect((await etat()).n).toBe(1);
  for(const k of[0,2,3])await clic(k);s=await etat();expect(s.n).toBe(4);expect(s.note).toContain('4 courbes guides');expect(s.note).toContain('courbe 3');
  await page.keyboard.press('Escape');expect(await page.evaluate(()=>[lgPick,!!lfNew,!!scene.getObjectByName('lgPick')])).toEqual([null,true,false]);
  await page.locator('#props button.primary').click();
  await page.waitForFunction(()=>builtEngine==='exact'&&rebuildDepth===0&&builtVersion===_docVersion&&!!(occLive&&occLive.shape),null,{timeout:60000});
  const vol=()=>page.evaluate(()=>{const R=occFinalShape(null),G=new occt.GProp_GProps_1();occt.BRepGProp.VolumeProperties_1(R.shape,G,false,false,false);const m=G.Mass();G.delete();occCleanup(R,null);return [m,R.msgs.length];});
  let v=await vol();expect(v[1]).toBe(0);if(!process.env.MF_PIECE)expect(Math.abs(v[0]-173010)).toBeLessThan(5);
  const ecart=await page.evaluate(()=>{const R=occFinalShape(null);let m=0;lgCourbes(e3List()[0].id).L.forEach(g=>{for(let i=1;i<20;i++){const p=lgAt(g,g.m*i/20),V=new occt.BRepBuilderAPI_MakeVertex(new occt.gp_Pnt_3(p[0],p[1],p[2])).Vertex(),x=new occt.TopExp_Explorer_2(R.shape,occt.TopAbs_ShapeEnum.TopAbs_SHELL,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
    m=Math.max(m,new occt.BRepExtrema_DistShapeShape_2(V,x.Current(),occt.Extrema_ExtFlag.Extrema_ExtFlag_MIN,occt.Extrema_ExtAlgo.Extrema_ExtAlgo_Grad).Value());}});occCleanup(R,null);return m;});
  console.log('volume '+v[0]+', écart aux guides '+ecart);expect(ecart).toBeLessThan(.02);
  await page.screenshot({path:'test-results/guides-piece.png'});
  // pièce faite : on rouvre le lissage et on retire une courbe dans la vue
  await page.evaluate(()=>{sel={kind:'feature',id:doc.features[0].id};renderTree();renderProps();});
  await page.locator('.lfGuidePick').click();await clic(0);await page.waitForFunction(()=>rebuildDepth===0&&builtVersion===_docVersion);await clic(1); // deux voisines
  await page.waitForFunction(()=>rebuildDepth===0&&builtVersion===_docVersion);
  expect(await page.evaluate(()=>[doc.features[0].guides.length,!!lgPick])).toEqual([2,true]);
  expect(Math.abs((await vol())[0]-v[0])).toBeGreaterThan(1);
  await page.locator('.pnl-btns button,.fdyn button').filter({hasText:/OK|✔/}).first().click();
  expect(await page.evaluate(()=>[lgPick,!!scene.getObjectByName('lgPick')])).toEqual([null,false]);
  expect(err).toEqual([]);
});
