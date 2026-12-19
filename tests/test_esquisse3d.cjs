// V1.10.0 : esquisse 3D (src/54-esquisse-3d.js) : modèle, point visé, fichier, annulation, bâti.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
const {ctx}=loadApp();
const R=String.raw`(function(){
  const out={fails:[],log:[]};const A=(c,m,d)=>{if(!c)out.fails.push(m+(d!==undefined?' — '+JSON.stringify(d).slice(0,400):''));else out.log.push(m);};
  const eq=(p,q)=>!!p&&p.length===q.length&&p.every((c,i)=>Math.abs(c-q[i])<1e-6),js=o=>JSON.stringify(o);
  // ── 1. modèle : le cadre 1000 × 600 × 800 et sa jambe de force
  const cadre=()=>{const s=e3New({}),L=(a,b)=>e3AddLine(s,a,b);
    [[0,0],[1000,0],[1000,600],[0,600]].forEach(([x,y],i,T)=>{const n=T[(i+1)%4];L([x,y,0],[x,y,800]);L([x,y,120],[n[0],n[1],120]);L([x,y,800],[n[0],n[1],800]);});
    L([0,0,120],[1000,0,800]);return s;};
  const s=cadre();
  A(s.lines.length===13&&Object.keys(s.pts).length===12,'1 : 13 lignes, 12 points partagés',[s.lines.length,Object.keys(s.pts).length]);
  A(s.lines.filter(l=>l.ax==='z').length===4&&s.lines.filter(l=>!l.ax).length===1,'1b : axes reconnus, une seule ligne inclinée');
  A(e3AddLine(s,[0,0,0],[0,0,0])===null&&e3AddLine(s,[0,0,800],[0,0,0])===null&&s.lines.length===13,'2 : ligne nulle ou déjà là (même à l’envers) : refusée');
  const aux=e3AddLine(s,[0,0,800],[0,0,1000],true);A(e3Segs(s).length===13,'3 : trait de construction ignoré par le bâti');
  e3DelLine(s,aux.id);A(Object.keys(s.pts).length===12,'3b : ligne effacée, son point libre aussi');
  // ── 4. longueur, points réunis
  {const q=e3New({}),a=e3AddLine(q,[0,0,0],[100,0,0]),b=e3AddLine(q,[100,0,0],[100,50,0]);
   A(e3SetLen(q,b.id,80)&&eq(q.pts[b.b],[100,80,0]),'4 : longueur : le bout libre bouge');
   A(e3SetLen(q,a.id,150)&&eq(q.pts[a.a],[0,0,0])&&eq(q.pts[b.b],[150,80,0]),'4b : l’origine ne bouge pas, la ligne suivante suit',q.pts);
   A(!e3SetLen(q,a.id,0)&&!e3SetLen(q,a.id,NaN)&&!e3SetLen(q,a.id,-5),'4c : longueur nulle, négative ou illisible : refusée');
   e3MovePt(q,b.b,q.pts[a.a]);A(q.lines.length===1&&Object.keys(q.pts).length===2,'4d : point amené sur un autre : réunis, ligne en double retirée',q);
   e3MovePt(q,q.lines[0].b,[0,40,0]);A(!q.lines[0].ax,'4e : ligne sortie de son axe : elle n’y est plus notée');}
  // ── 13. cotes : le cadre tenu, tracé comme à l'écran
  const ligne=(q,A,B,len,aux,mid)=>{const l=e3AddLine(q,A,B,aux);e3Attach(q,l,mid);if(len)e3DimAuto(q,l.id);e3DimTidy(q);return l;};
  const tenu=()=>{const s=e3New({});ligne(s,[0,0,0],[0,0,800],1);ligne(s,[0,0,800],[1000,0,800],1);ligne(s,[1000,0,800],[1000,600,800],1);ligne(s,[1000,600,800],[0,600,800],1);ligne(s,[0,600,800],[0,0,800],1);
    [[1000,0],[1000,600],[0,600]].forEach(([x,y])=>ligne(s,[x,y,800],[x,y,0],1));ligne(s,[0,0,0],[0,0,120],1,true);
    ligne(s,[0,0,120],[1000,0,120],1);ligne(s,[1000,0,120],[1000,600,120],1);ligne(s,[1000,600,120],[0,600,120],1);ligne(s,[0,600,120],[0,0,120],1);ligne(s,[0,0,120],[1000,0,800]);return s;};
  {const s=tenu(),st=e3State(s);
   A(s.lines.length===14&&Object.keys(s.pts).length===12,'13 : cadre tracé',[s.lines.length,Object.keys(s.pts).length]);
   A(s.dims.length===7&&st.dof===0,'13b : cotes utiles gardées (800 · 1000 · 600 · 120, et 3 pieds), celles en trop non posées',[s.dims.map(d=>d.v),st.dof,[...st.free]]);
   const top=s.dims.find(d=>d.v===1000),cl=o=>JSON.parse(JSON.stringify(o));
   const r=cl(s);A(e3DimSet(r,top.id,1200),'14 : 1000 → 1200 accepté');
   const V=Object.values(r.pts);A(V.filter(p=>p[0]===1200).length===6&&V.filter(p=>p[0]===0).length===6&&V.every(p=>[0,600].includes(p[1])&&[0,120,800].includes(p[2])),'14b : tout le côté suit, le cadre reste d’équerre',V);
   A(e3DimSet(r,top.id,1000)&&js(r.pts)===js(s.pts),'14c : retour à 1000 : identique');
   const z=s.dims.find(d=>d.v===120);A(e3DimSet(r,z.id,200)&&Object.values(r.pts).filter(p=>p[2]===200).length===4,'14d : hauteur des traverses : les quatre ensemble',Object.values(r.pts));
   const a0=js(r);A(!e3DimSet(r,top.id,0)&&!e3DimSet(r,top.id,-5)&&!e3DimSet(r,top.id,NaN)&&js(r)===a0,'14e : valeur nulle, négative ou illisible : refusée, rien ne change');
   const bot=s.lines.find(l=>l.ax==='x'&&s.pts[l.a][2]===120),x=e3DimNew(r,bot.id,null);A(x.d.ref===true&&x.d.v===1000,'15 : cote en trop : référence',x);
   A(!e3DimSet(r,x.d.id,900),'15b : une référence ne pilote rien');
   A(e3DimNew(r,bot.id,null).old===true,'15c : même cote deux fois : on retrouve la première');
   const jf=s.lines.find(l=>!l.ax),an=e3DimNew(r,bot.id,jf.id);A(an.d.t==='ang'&&an.d.ref&&Math.abs(an.d.v-Math.atan2(600,1000)*180/Math.PI)<1e-6,'15d : angle de la jambe de force, donné par le reste',an);
   const ow2={doc:{sketches:[],esq3d:[r]}},bp=batP({src:'sk'});A(batCalc(batSegs(ow2,bp),bp).mem.length===13,'16 : bâti : toujours 13 profilés');}
  // ── 17. ce qui est libre, écart, distance, angle, relations
  {const q=e3New({}),a=ligne(q,[0,0,0],[300,0,0]),b=ligne(q,[300,0,0],[300,200,0]);
   let st=e3State(q);A(st.dof===2,'17 : deux lignes sur des axes : deux longueurs libres',st.dof);
   const d=e3DimNew(q,a.id,null).d;st=e3State(q);A(st.dof===1&&!st.free.has(a.b)&&st.free.has(b.b),'17b : le bout coté est tenu, l’autre reste libre',[...st.free]);
   const g=e3DimNew(q,q.lines[0].a,b.b).d;A(g.t==='dist'&&!g.ref&&e3DimSet(q,g.id,500)&&eq(q.pts[b.b],[300,400,0]),'17c : distance entre deux points : triangle 300-400-500',q.pts);
   const p0=js(q);A(!e3DimSet(q,g.id,200)&&js(q)===p0,'17d : distance impossible (200 < 300) : refusée, retour exact');}
  {const q=e3New({}),a=ligne(q,[0,0,0],[300,0,0]),b=ligne(q,[0,200,0],[250,200,0]),g=e3DimNew(q,a.id,b.id).d;
   A(g.t==='gap'&&e3DimSet(q,g.id,350)&&eq(q.pts[b.a],[0,350,0])&&eq(q.pts[b.b],[250,350,0]),'18 : écart entre deux parallèles',q.pts);
   A(!!e3DimNew(q,a.id,ligne(q,[300,0,0],[500,0,0]).id).err,'18b : deux lignes bout à bout : pas d’écart, message');
   A(!!e3DimNew(q,a.id,b.a).err,'18c : une ligne et un point : message');}
  {const q=e3New({}),a=ligne(q,[0,0,0],[300,0,0]),b=ligne(q,[0,0,0],[200,0,150]),g=e3DimNew(q,a.id,b.id).d,l0=e3LineLen(q,b);
   A(g.t==='ang'&&Math.abs(g.v-36.869898)<1e-5&&e3DimSet(q,g.id,60)&&Math.abs(e3Meas(q,g)-60)<1e-5&&Math.abs(q.pts[b.b][1])<1e-6,'19 : angle entre deux lignes : 60°, dans le même plan',[g,q.pts]);
   A(!e3DimSet(q,g.id,180),'19b : 180° : refusé');}
  {const q=e3New({}),a=ligne(q,[0,0,0],[300,0,0]),b=ligne(q,[0,100,0],[200,180,40]),c=ligne(q,[0,-100,0],[150,-300,30]);
   A(e3RelAdd(q,'par',a.id,b.id)===true&&e3AxOf(q.pts[b.a],q.pts[b.b])==='x'&&eq(q.pts[a.b],[300,0,0]),'20 : parallèle : la seconde s’aligne',q.pts);
   A(e3RelAdd(q,'perp',a.id,c.id)===true&&Math.abs(q.pts[c.a][0]-q.pts[c.b][0])<1e-4,'20b : perpendiculaire',q.pts);
   A(e3RelAdd(q,'eq',a.id,c.id)===true&&Math.abs(e3LineLen(q,c)-300)<1e-4,'20c : égale',e3LineLen(q,c));
   A(!!e3RelAdd(q,'par',a.id,b.id).err,'20d : déjà parallèle : message');
   const k=js(q);A(!!e3RelAdd(q,'perp',a.id,b.id).err&&js(q.pts)===js(JSON.parse(k).pts),'20e : parallèle ET perpendiculaire : refusé');}
  // ── 21. point glissé, milieu, fichier V1.10.0
  {const s=tenu(),k=Object.keys(s.pts).find(p=>js(s.pts[p])==='[1000,600,800]'),p0=js(s.pts);
   A(e3DragPt(s,k,[1300,700,900])&&js(s.pts)===p0,'21 : point tenu par les cotes : il ne bouge pas',s.pts[k]);
   s.dims=s.dims.filter(d=>d.v!==1000);A(e3DragPt(s,k,[1300,700,900])&&Math.abs(s.pts[k][0]-1300)<1&&s.pts[k][1]===600&&s.pts[k][2]===800,'21b : longueur libérée : il glisse en X, le cadre suit',s.pts);
   A(new Set(Object.values(s.pts).map(p=>p[0])).size===2,'21c : toujours d’équerre');
   const o=Object.keys(s.pts).find(p=>js(s.pts[p])==='[0,0,0]');A(!e3DragPt(s,o,[5,5,5]),'21d : l’origine ne se glisse pas');}
  {const q=e3New({}),a=ligne(q,[0,0,0],[400,0,0]),b=ligne(q,[200,300,0],[200,0,0],0,false,true);
   A(q.rels.length===1&&q.rels[0].t==='mid'&&e3SetLen(q,a.id,600)&&q.pts[b.b][0]===300,'22 : milieu : il y reste',[q.rels,q.pts]);}
  {const old=cadre();A(old.rels===undefined&&js(e3Norm([old]))===js([old]),'23 : fichier V1.10.0 : relu identique');
   const w=JSON.parse(js(old)),l=w.lines.find(x=>x.ax==='x'&&w.pts[x.a][2]===800&&w.pts[x.a][1]===0);
   A(e3SetLen(w,l.id,1200)&&Object.values(w.pts).filter(p=>p[0]===1200).length===6&&w.rels.length>0,'23b : et pourtant d’équerre quand une longueur change',w.pts);}
  {const s=tenu();doc.esq3d=[s];const d=docFromSerial(JSON.parse(js(serialiseObj(doc,false))));A(js(d.esq3d)===js(doc.esq3d),'24 : cotes et relations : aller-retour identique');
   const m=e3Norm([Object.assign(JSON.parse(js(s)),{dims:[{id:'d90',t:'len',a:'zz',v:5},{id:'d91',t:'len',a:s.lines[0].id,v:'x'},{id:'d92',t:'bof',a:s.lines[0].id,v:5},null]})]);A(m[0].dims.length===0,'24b : cotes abîmées écartées',m[0].dims);
   // formule ƒx
   doc.params=[{name:'larg',expr:'1000',value:1000}];const t=s.dims.find(x=>x.v===1000);
   const f=parFxSet(t,'v','larg + 50');A(f.ok&&f.v===1050,'25 : formule lue',f);
   const X=()=>Math.max(...Object.values(s.pts).map(p=>p[0]));
   parApplyAll();A(X()===1050&&t.v===1050,'25b : la formule pilote le cadre',X());
   doc.params[0].expr='1400';parApplyAll();A(X()===1450,'25c : le paramètre change : le cadre suit',X());
   parRename('larg','L1');doc.params[0].name='L1';A(t.expr.v==='L1 + 50','25d : paramètre renommé : formule à jour',t.expr);
   doc.params[0].expr='-200';parApplyAll();A(X()===1450&&t.exprErr&&t.exprErr.v,'25e : valeur impossible : le cadre reste, la cote le dit',[X(),t]);
   doc.params=[];delete doc.esq3d;}
  // ── 26. grand bâti : 20 travées, en temps raisonnable
  {const s=e3New({}),N=20;for(let i=0;i<=N;i++)[0,600].forEach(y=>ligne(s,[i*500,y,0],[i*500,y,800]));
   for(let i=0;i<N;i++)[0,600].forEach(y=>[300,800].forEach(z=>ligne(s,[i*500,y,z],[(i+1)*500,y,z])));for(let i=0;i<=N;i++)ligne(s,[i*500,0,800],[i*500,600,800]);
   const l=s.lines.find(q=>q.ax==='x'),t0=Date.now(),r=e3DimNew(s,l.id,null),t1=Date.now(),ok=e3DimSet(s,r.d.id,700),t2=Date.now();
   out.log.push('26 (temps) : '+s.lines.length+' lignes : pose '+(t1-t0)+' ms, changement '+(t2-t1)+' ms');
   A(ok&&t2-t0<6000,'26 : '+s.lines.length+' lignes : cote posée et changée',[ok,t1-t0,t2-t1]);}
  // ── 5. plans et angles
  A(eq(e3Polar('XY',[10,0,5],100,90),[10,100,5])&&eq(e3Polar('XZ',[0,0,0],100,90),[0,0,100])&&eq(e3Polar('YZ',[0,0,0],100,0),[0,100,0]),'5 : longueur et angle dans chaque plan');
  A(Math.abs(e3Dir('YZ',[0,0,0],[0,-10,10]).ang-135)<1e-9&&Math.abs(e3Dir('XY',[0,0,0],[0,-10,0]).ang-270)<1e-9,'5b : angle relu');
  // ── 6. point visé : vue de dessus, 1 mm par pixel
  const haut=(x,y)=>({o:[x,y,5000],d:[0,0,-1],m:[x,-y],proj:P=>[P[0],-P[1]],mmpx:1});
  const q=e3New({});e3AddLine(q,[0,0,0],[400,0,0]);e3AddLine(q,[400,0,0],[400,300,0]);
  const at=(x,y,o)=>e3Target(q,haut(x,y),Object.assign({from:null,pl:'XY'},o));
  let t=at(396,5);A(t.kind==='pt'&&eq(t.p,[400,0,0]),'6 : bout de ligne',t);
  t=at(203,4);A(t.kind==='mid'&&eq(t.p,[200,0,0]),'6b : milieu',t);
  t=at(104,5);A(t.kind==='line'&&eq(t.p,[104,0,0]),'6c : point d’une ligne',t);
  t=at(252,9,{from:[0,0,0]});A(t.kind==='axis'&&eq(t.p,[250,0,0])&&t.ax==='x','6d : presque sur l’axe : ramené sur l’axe, longueur arrondie',t);
  t=at(252,137,{from:[0,0,0]});A(t.kind==='free'&&eq(t.p,[250,135,0]),'6e : libre, arrondi au pas',t);
  t=at(3,296,{from:[0,0,0]});A(t.kind==='align'&&eq(t.p,[0,300,0])&&t.ax==='y','6f : aligné sur un autre point',t);
  t=at(700,250,{from:[0,0,0],ax:'x'});A(t.kind==='axis'&&eq(t.p,[700,0,0]),'6g : axe imposé',t);
  t=at(401,299,{from:[0,0,0],ax:'y'});A(eq(t.p,[0,300,0])&&t.kind==='align','6h : axe imposé, à la hauteur du point visé',t);
  t=at(700,250,{from:[0,0,0],ax:'z'});A(!!t.err&&!t.p,'6i : axe vu par le bout : message, pas de point',t);
  t=at(300,50,{from:[0,0,0],pl:'XZ'});A(!!t.err&&!t.p,'7 : plan vu par la tranche : message, pas de point à l’infini',t);
  // ── 8. valeurs tapées
  t=at(252,9,{from:[0,0,0],len:333});A(eq(t.p,[333,0,0])&&t.kind==='typed','8 : longueur tapée, direction de la souris',t);
  t=at(-252,9,{from:[0,0,0],len:333});A(eq(t.p,[-333,0,0]),'8b : de l’autre côté',t);
  t=at(252,9,{from:[0,0,0],len:200,ang:30});A(eq(t.p,[173.205081,100,0]),'8c : longueur et angle',t);
  t=at(300,50,{from:[0,0,0],pl:'XZ',len:800,ang:90});A(eq(t.p,[0,0,800])&&t.ax==='z','8d : longueur et angle même dans un plan vu par la tranche',t);
  t=at(700,250,{from:[0,0,0],ax:'z',len:800});A(eq(t.p,[0,0,800]),'8e : axe vu par le bout mais longueur tapée',t);
  t=at(-252,9,{from:[0,0,0],ax:'x',len:333});A(eq(t.p,[-333,0,0]),'8f : axe imposé : du côté de la souris',t);
  t=at(-252,9,{from:[0,0,0],ax:'x',len:333,still:true});A(eq(t.p,[333,0,0]),'8g : souris immobile depuis le départ : sens positif',t);
  // ── 9. fichier
  const vide=js(serialiseObj(doc,false));doc.esq3d=[];A(js(serialiseObj(doc,false))===vide&&vide.indexOf('esq3d')<0,'9 : sans esquisse 3D, fichier inchangé');
  const h0=docHashOf(doc);doc.esq3d=[cadre()];
  A(docHashOf(doc)===h0,'9b : hors de l’empreinte : la pièce n’est pas recalculée');
  const d2=docFromSerial(JSON.parse(js(serialiseObj(doc,false))));
  A(js(d2.esq3d)===js(doc.esq3d),'9c : aller-retour identique');
  A(js(serialiseObj(d2,false))===js(serialiseObj(doc,false)),'9d : réenregistré : même texte');
  const ab=e3Norm([null,{id:'e3_1',pts:{p1:[0,0,0],p2:[1,0,0],p3:[0,'x',0],p4:[0,0,null]},lines:[{id:'l1',a:'p1',b:'p2'},{id:'l2',a:'p1',b:'p3'},{id:'l3',a:'p1',b:'p9'},{id:'l1',a:'p2',b:'p1'},{id:'l4',a:'p1',b:'p1'}]},{id:'e3_1',pts:{},lines:[]},{id:'e3_2'}]);
  A(ab.length===1&&ab[0].lines.length===1&&Object.keys(ab[0].pts).length===2&&ab[0].seq>2,'10 : fichier abîmé : le bon est gardé, le reste écarté',ab);
  A(e3Norm('x')===undefined&&e3Norm([])===undefined,'10b : rien de valable : pas de clé');
  // ── 11. annuler sans recalculer la pièce
  let n=0;const rb=rebuildEdit;rebuildEdit=function(){n++;};
  docPushUndo('ligne 3D');e3AddLine(doc.esq3d[0],[0,0,800],[0,0,1200]);
  docUndo();A(doc.esq3d[0].lines.length===13&&n===0,'11 : Ctrl+Z retire la ligne, sans rejeu',[doc.esq3d[0].lines.length,n]);
  docRedo();A(doc.esq3d[0].lines.length===14&&n===0,'11b : Ctrl+Y la remet, sans rejeu',[doc.esq3d[0].lines.length,n]);
  docUndo();rebuildEdit=rb;
  // ── 12. bâti : 13 lignes, 13 profilés
  const ow={doc};const S=batSketches(ow);
  A(S.length===1&&S[0].n===13&&S[0].sk.name==='Esquisse 3D 1','12 : proposée au bâti avec 13 lignes',S.map(x=>[x.sk.name,x.n]));
  const p=batP({src:'sk',fix:'art'}),c=batCalc(batSegs(ow,p),p);
  A(c.mem.length===13&&c.mem.filter(m=>m.role==='renfort').length===1,'12b : 13 profilés, dont 1 renfort',[c.mem.length,c.warns]);
  p.non=[doc.esq3d[0].id];A(batSegs(ow,p).length===0,'12c : esquisse 3D décochée : ignorée');
  delete doc.esq3d;
  return out;})()`;
let o;try{o=vm.runInContext(R,ctx);}catch(e){console.log('✗ '+(e.stack||e));process.exit(1);}
o.log.forEach(m=>console.log('  ✓ '+m));o.fails.forEach(m=>console.log('  ✗ '+m));
console.log(o.fails.length?'✗ '+o.fails.length+' échec(s)':'✓ esquisse 3D : '+o.log.length+' contrôles');
process.exit(o.fails.length?1:0);
