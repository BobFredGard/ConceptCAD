// Plan modifié dans sa fenêtre : l'esquisse à plat, l'esquisse 3D accrochée et le lissage suivent (V1.31.1, src/56-esquisse-3d-suivi).
// MF_PIECE=<fichier .conceptcad> : même essai sur un fichier donné (plan à 50).
'use strict';
const {test,expect}=require('@playwright/test');
test('Plan changé : esquisse à plat, esquisse 3D et lissage suivent',async({page})=>{
  const err=[];page.on('pageerror',e=>err.push(e.message));page.setDefaultTimeout(20000);
  await page.goto('/ConceptCAD.html');await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady===true,null,{timeout:200000});
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
  if(process.env.MF_PIECE){await page.setInputFiles('#fileProj',process.env.MF_PIECE);await page.waitForFunction(()=>e3List().length===1);}
  else await page.evaluate(()=>{
    const r=mfScriptRun([{op:'sketch',id:'a',name:'Esquisse 1',plane:'XY',offset:0,shapes:[{rect:[-52,-30,52,30]}]}]);if(!r.ok)throw new Error(r.error);
    const pl=cgNew('plane','offset',[{k:'o',id:'XY'}],{d:50},'Plan 1'),b={id:'b',name:'Esquisse 2',plane:'CG',cg:{id:pl.id},visible:true,points:{a:{x:-18,y:-18},b:{x:18,y:-18},c:{x:18,y:18},d:{x:-18,y:18}},constraints:[],dims:[],
      entities:[['a','b'],['b','c'],['c','d'],['d','a']].map((q,i)=>({id:'l'+i,t:'line',p1:q[0],p2:q[1]}))};cgSyncSketch(b);doc.sketches.push(b);
    const s=e3Norm([{id:'e3q',name:'Esquisse 3D 1',seq:50,visible:true,cao:true,pts:{p1:[18,-18,50],p2:[21,-19.5,33.5],p3:[40,-27,21],p4:[52,-30,0]},lines:[],ents:[{id:'e5',t:'spline',pts:['p1','p2','p3','p4']}],rels:[],dims:[],
      reps:[{id:'q16',mode:'mir',src:['e5'],pm:{},pl:'YZ'},{id:'q24',mode:'mir',src:['q16'],pm:{},pl:'XZ'}]}])[0];e3rSuit(s);doc.esq3d=[s];markDirty();rebuild();renderTree();});
  await page.evaluate(()=>{camera.position.set(130,-200,150);controls.target.set(0,0,30);controls.update();
    loftCreate({type:'loft',sketchId:doc.sketches[0].id,secs:[doc.sketches[1].id],guides:[e3List()[0].id],op:'add'});markDirty();rebuild();renderTree();});
  const pret=()=>page.waitForFunction(()=>builtEngine==='exact'&&rebuildDepth===0&&builtVersion===_docVersion&&!!(occLive&&occLive.shape),null,{timeout:60000});
  const haut=()=>page.evaluate(()=>[doc.sketches[1].origin[2],e3List()[0].pts.p1[2],+new THREE.Box3().setFromObject(bodies.find(b=>b.kind==='body'&&!b.ghost).mesh).max.z.toFixed(2),loftCheck(doc.features[0]).msg]);
  await pret();expect(await haut()).toEqual([50,50,50,'']);
  for(const [de,a] of [['50','70'],['70','35']]){
    await page.evaluate(()=>cgEdit(doc.cgeo[0].id));
    const I=page.locator('#props input').filter({visible:true}),n=await I.count();let ok=false;
    for(let i=0;i<n&&!ok;i++)if((await I.nth(i).inputValue())===de){await I.nth(i).fill(a);await I.nth(i).press('Enter');ok=true;}expect(ok).toBe(true);
    await page.locator('#props button').filter({hasText:'Valider'}).click();await pret();
    expect(await haut()).toEqual([+a,+a,+a,'']);await page.screenshot({path:'test-results/suivi-'+a+'.png'});
  }
  await page.evaluate(()=>document.activeElement&&document.activeElement.blur());await page.keyboard.press('Control+z');await pret();expect(await haut()).toEqual([70,70,70,'']);
  await page.keyboard.press('Control+z');await pret();expect(await haut()).toEqual([50,50,50,'']);
  expect(err).toEqual([]);
});
