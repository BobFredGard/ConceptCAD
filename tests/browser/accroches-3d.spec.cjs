// Esquisse 3D du mode CAO (V1.27.0, src/56-esquisse-3d-dehors) : s'accrocher aux autres esquisses et aux arêtes de la
// pièce, les choisir pour une contrainte ou une cote, les reprendre et les suivre ; glisser droite, spline, arc, cercle.
'use strict';
const {test,expect}=require('@playwright/test');
async function ouvre(page,err){
  page.on('pageerror',e=>err.push('pageerror : '+e.message+' '+(e.stack||'').split('\n')[1]));page.setDefaultTimeout(20000);
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&occtReady===true,null,{timeout:200000});
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
}
const at=(page,P)=>page.evaluate(P=>{const v=new THREE.Vector3(...P).project(camera),r=renderer.domElement.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height];},P);
const S=page=>page.evaluate(()=>{const s=e3Cur()||e3List()[0];return JSON.parse(JSON.stringify({L:s.lines,E:s.ents,R:s.rels,D:s.dims,pts:s.pts,msg:faceEl.textContent,pick:e3Mode&&e3Mode.pick,lab:e3Lab&&e3Lab.textContent}));});
const vue=async(page,p,t)=>{await page.evaluate(([p,t])=>{camera.position.set(...p);controls.target.set(...t);controls.update();},[p,t]);await page.waitForTimeout(250);};
const pret=page=>page.waitForFunction(()=>builtEngine==='exact'&&rebuildDepth===0&&builtVersion===_docVersion&&!!(occLive&&occLive.shape),null,{timeout:60000});
const o=(page,k)=>page.locator('#e3cRuban [data-k='+k+']').click();
async function survol(page,P,dx,dy){const [x,y]=await at(page,P);await page.mouse.move(x+(dx||0)-4,y+(dy||0));await page.mouse.move(x+(dx||0),y+(dy||0));await page.waitForTimeout(60);return [x+(dx||0),y+(dy||0)];}
async function clic(page,P,dx,dy){const [x,y]=await survol(page,P,dx,dy);await page.mouse.click(x,y);await page.waitForTimeout(30);}
const proche=(A,B,d)=>A.forEach((v,i)=>expect(v).toBeCloseTo(B[i],d==null?3:d));

test('Esquisse 3D : accroche et choix des autres esquisses et des arêtes',async({page})=>{
  const err=[];await ouvre(page,err);
  await page.evaluate(()=>{
    // cylindre Ø 40 × 30 ; esquisse à plat dans le plan de face ; autre esquisse 3D
    doc.sketches.push({id:'sC',name:'Base',plane:'XY',points:{c:{x:0,y:0}},entities:[{id:'e1',t:'circle',pc:'c',r:20}],constraints:[],dims:[],seq:10,visible:false});
    doc.features.push({id:'fC',name:'Cyl',type:'extrude',sketchId:'sC',op:'add',distance:30,visible:true});
    doc.sketches.push({id:'sP',name:'Profil',plane:'XZ',origin:[0,-60,0],axU:[1,0,0],axV:[0,0,1],axN:[0,-1,0],points:{a:{x:-50,y:10},b:{x:-10,y:37.3},c:{x:30,y:20},d:{x:41,y:20},p:{x:-60,y:-20},q:{x:-40,y:-8},r:{x:-15,y:-22}},
      entities:[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'c1',t:'circle',pc:'c',r:11},{id:'s1',t:'spline',pts:['p','q','r']}],constraints:[],dims:[],seq:30,visible:true});
    doc.sketches.push({id:'sH',name:'Cachée',plane:'XY',points:{a:{x:60,y:-50},b:{x:80,y:-50}},entities:[{id:'l1',t:'line',p1:'a',p2:'b'}],constraints:[],dims:[],seq:30,visible:false});
    e3Open(null,true);e3Edit('x',c=>{e3AddLine(c,[50,-30,5],[70,-30,33]);return true;});e3Close();
    markDirty();rebuild();});
  await pret(page);await page.evaluate(()=>$('btnSketch3d').click());await vue(page,[70,-260,120],[0,-20,10]);
  // 1. ligne : bout d'un trait à plat → bout de l'autre esquisse 3D, 8 pixels à côté
  await survol(page,[-10,-60,37.3],6,4);expect((await S(page)).lab).toContain('Profil');await page.screenshot({path:'test-results/accroche-survol.png'});
  await clic(page,[-10,-60,37.3],6,4);await clic(page,[70,-30,33],-5,5);
  let s=await S(page);expect(s.L.length,s.msg).toBe(1);proche(s.pts[s.L[0].a],[-10,-60,37.3],6);proche(s.pts[s.L[0].b],[70,-30,33],6);
  // à la suite : centre du cercle à plat, puis n'importe où sur la spline, puis sur l'arête ronde de la pièce
  await clic(page,[30,-60,20]);s=await S(page);proche(s.pts[s.L[1].b],[30,-60,20],6);
  const sp=await page.evaluate(()=>{const k=doc.sketches.find(s=>s.id==='sP'),f=skSplineFit(k,k.entities[2]),q=bsEval(f,f.a+(f.b-f.a)*.3,0)[0];return [q[0],-60,q[1]];});
  await clic(page,sp,2,2);s=await S(page);
  expect(await page.evaluate(P=>{const k=doc.sketches.find(s=>s.id==='sP'),h=skSplineClosest(k,k.entities[2],P[0],P[2]);return Math.hypot(h.d,P[1]+60);},s.pts[s.L[2].b]),s.msg).toBeLessThan(.005);
  await clic(page,[20*Math.cos(-1.2),20*Math.sin(-1.2),30],0,2);s=await S(page);expect(s.L.length,s.msg).toBe(4);
  const E=s.pts[s.L[3].b];expect(Math.hypot(E[0],E[1])).toBeCloseTo(20,4);expect(E[2]).toBeCloseTo(30,6);
  // l'arête de derrière, cachée par la pièce, n'attire pas ; l'esquisse cachée non plus
  const loin=await page.evaluate(()=>{const n=(P)=>{const v=e3V(P).project(camera),r=renderer.domElement.getBoundingClientRect(),e={clientX:r.left+(v.x+1)/2*r.width,clientY:r.top+(1-v.y)/2*r.height};const h=e3cDehHit(e);return h&&h.nom;};return [n([20*Math.cos(1.6),20*Math.sin(1.6),0]),n([70,-50,0]),n([20*Math.cos(-1.6),20*Math.sin(-1.6),0])];});
  expect(loin).toEqual([null,null,'arête de la pièce']);
  await page.keyboard.press('Escape');
  // 2. Sélection : l'arête ronde et le trait à plat se choisissent ; cote entre un point et un trait à plat
  await o(page,'select');const ne=s.E.length;
  await survol(page,[20*Math.cos(-2),20*Math.sin(-2),30]);expect((await S(page)).lab).toContain('arête');
  await clic(page,[20*Math.cos(-2),20*Math.sin(-2),30]);s=await S(page);expect(s.E.length,s.msg).toBe(ne+1);const ci=s.E[ne];expect([ci.t,ci.aux,s.pick.length,!!ci.src.n]).toEqual(['circle',true,1,true]);
  await page.keyboard.press('Escape');
  // 3. contrainte : une ligne libre devient parallèle au trait de l'autre esquisse
  const id=await page.evaluate(()=>{e3Edit('x',c=>e3AddLine(c,[-60,-60,60],[-20,-50,80]));e3Refresh();return e3Cur().lines.slice(-1)[0].id;});
  await o(page,'par');await clic(page,[-30,-60,10+27.3/2+2],0,0);await clic(page,[-40,-55,70]);
  s=await S(page);const l=s.L.find(q=>q.id===id),u=s.pts[l.b].map((v,i)=>v-s.pts[l.a][i]);expect(s.R.some(r=>r.t==='par'),s.msg).toBe(true);expect(u[1]).toBeCloseTo(0,4);expect(u[2]/u[0]).toBeCloseTo(27.3/40,5);
  await page.screenshot({path:'test-results/accroche-contrainte.png'});await page.keyboard.press('Escape');
  // 4. Projeter la spline et le cercle à plat ; ils suivent leur esquisse, la pièce aussi
  await o(page,'project');await clic(page,sp);await clic(page,[30-11,-60,20]);
  s=await S(page);const es=s.E.find(e=>e.t==='spline'&&e.src.sk==='sP'),ec=s.E.find(e=>e.t==='circle'&&e.src.sk==='sP');expect(!!es&&!!ec,s.msg).toBe(true);expect(!!es.aux).toBe(false);
  await page.evaluate(()=>{e3Close();const k=doc.sketches.find(s=>s.id==='sP');k.points.c.x=25;k.points.q.y=-2;doc.features[0].distance=44;markDirty();rebuild();});await pret(page);
  await page.evaluate(()=>e3Open(e3List()[1].id));s=await S(page);
  proche(s.pts[s.E.find(e=>e.id===ec.id).c],[25,-60,20],6);expect(s.pts[s.E.find(e=>e.id===es.id).pts[0]][1]).toBeCloseTo(-60,6);
  expect(s.pts[s.E.find(e=>e.id===ci.id).c][2],s.msg).toBeCloseTo(44,6);
  expect(await page.evaluate(id=>{const s=e3Cur(),k=doc.sketches.find(s=>s.id==='sP'),c=e3cCurve(s,e3cEnt(s,id));let m=0;for(let i=0;i<=20;i++){const P=c.at(i/20);m=Math.max(m,skSplineClosest(k,k.entities[2],P[0],P[2]).d);}return m;},es.id)).toBeLessThan(.005);
  // aller-retour du fichier : la source est gardée
  expect(await page.evaluate(()=>{const s=e3Cur();return JSON.stringify(e3Norm([s])[0].ents.map(e=>e.src))===JSON.stringify(s.ents.map(e=>e.src));})).toBe(true);
  // l'outil de l'assemblage reste comme il était
  expect(await page.evaluate(()=>{e3Close();e3Open(null);const r=Object.keys(e3cDehOpt({})).length;e3Close();return r;})).toBe(0);
  expect(err).toEqual([]);
});

test('Esquisse 3D : glisser droite, spline, arc et cercle',async({page})=>{
  const err=[];await ouvre(page,err);
  for(const [nom,cam,k] of [['3D',[120,-200,130],null],['face',[0,-260,0.01],1],['dessus',[0,-0.01,260],2],['droite',[260,0,0.01],0]]){
    const ids=await page.evaluate(()=>{ // formes libres, écartées ; nouvelle esquisse laissée avec l'outil Ligne
      if(e3Mode)e3Close();delete doc.esq3d;e3Open(null,true);let r=[];
      e3Edit('x',c=>{r=[e3AddLine(c,[-70,-20,30],[-20,15,55]),e3cSpline(c,[[-60,0,-40],[-40,12,-25],[-20,-9,-45]],{}),e3cArc(c,[20,20,-20],[35,5,-5],[50,-10,-25]),e3cCircle(c,[40,15,40],[.5,.6,.7],e3cAdd([40,15,40],e3Mul(e3Perp(e3Unit([.5,.6,.7]))[0],14)))].map(e=>e.id);return true;});return r;});
    await vue(page,cam,[0,0,0]);
    for(const id of ids){
      const q=await page.evaluate(id=>{const s=e3Cur(),c=e3cCurve(s,e3cGet(s,id)),X=e3Ray({clientX:0,clientY:0},null),K=Object.values(s.pts).map(X.proj);let P=null,b=0;for(let i=1;i<40;i++){const Q=c.at(i/40),q=X.proj(Q),d=Math.min(...K.map(k=>Math.hypot(k[0]-q[0],k[1]-q[1])));if(d>b){b=d;P=Q;}} // saisi loin des points : c'est le trait que l'on prend
        return {P,p:JSON.stringify(s.pts),f:e3cLen(s,e3cGet(s,id))};},id);
      const [x,y]=await at(page,q.P);await page.mouse.move(x,y);await page.mouse.down();for(let i=1;i<=8;i++){await page.mouse.move(x+i*7,y-i*5);await page.waitForTimeout(16);}await page.mouse.up();await page.waitForTimeout(60);
      const r=await page.evaluate(([id,p])=>{const s=e3Cur(),p0=JSON.parse(p),K=e3cEntPtsL(e3cGet(s,id)),D=K.map(k=>e3Sub(s.pts[k],p0[k]));
        return {D,autres:Object.keys(p0).filter(k=>K.indexOf(k)<0).every(k=>e3Len(e3Sub(p0[k],s.pts[k]))<1e-6),f:e3cLen(s,e3cGet(s,id)),msg:faceEl.textContent,from:e3Mode.from};},[id,q.p]);
      const m=nom+' '+id+' '+JSON.stringify(r);
      expect(Math.hypot(...r.D[0]),m).toBeGreaterThan(5);r.D.forEach(d=>d.forEach((v,i)=>expect(Math.abs(v-r.D[0][i]),m).toBeLessThan(1e-3))); // en entier, sans se déformer
      expect(r.f,m).toBeCloseTo(q.f,3);expect(r.autres,m).toBe(true);expect(r.from,m).toBeNull();if(k!==null)expect(Math.abs(r.D[0][k]),m).toBeLessThan(1e-6); // jamais en profondeur
      const a=await at(page,q.P.map((v,i)=>v+r.D[0][i]));expect(Math.hypot(a[0]-x-56,a[1]-y+40),m).toBeLessThan(14); // sous la souris
    }
  }
  // rectangle coté : le côté saisi emmène toute la forme ; non coté : il s'étire
  for(const cote of [true,false]){
    const r0=await page.evaluate(cote=>{e3Close();delete doc.esq3d;e3Open(null,true);let L=null;e3Edit('x',c=>{const r=e3cForme(c,'rect','coins',[[10,10,0],[60,40,0]],e3Pl('XY'),{});L=r.ids;if(cote){e3DimNew(c,L[0]);e3DimNew(c,L[1]);}return true;});e3cOutil('select');return {L,p:JSON.stringify(e3Cur().pts)};},cote);
    await vue(page,[0,-0.01,260],[0,0,0]);const [x,y]=await at(page,[23,10,0]);await page.mouse.move(x,y);await page.mouse.down();for(let i=1;i<=8;i++){await page.mouse.move(x,y+i*6);await page.waitForTimeout(16);}await page.mouse.up();
    const d=await page.evaluate(p=>{const s=e3Cur(),q=JSON.parse(p);return Object.keys(q).map(k=>e3Sub(s.pts[k],q[k])[1]);},r0.p),n=d.filter(v=>v<-5).length;expect(n,JSON.stringify(d)).toBe(cote?4:2);
  }
  await page.keyboard.press('Control+z');expect(err).toEqual([]);
});
