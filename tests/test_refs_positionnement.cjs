// V1.7.41 (Fred, 10/12/2026 : « les pièces standard assemblées ou même des pièces seules ont tendance à
// perdre leurs refs de positionnement » ; MERLIN-44-000, entraxe 180 → 160 : trois vis et deux pièces
// parties sur une autre face, pour toujours). Noyau OCCT réel : plaque 120×60×20, trois lamages Ø11,
// une poche au fond plus proche, une vis sur le fond de chaque lamage (point d'accroche « centre du cercle »).
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};confirm=function(){return true;};',ctx);
  const R=String.raw`
    const out={fails:[],log:[]};const A=(c,m)=>{if(!c)out.fails.push(m);else out.log.push(m);};
    const near=(a,b,t)=>Math.abs(a-b)<(t||1e-6);const nearV=(a,b,t)=>a&&b&&[0,1,2].every(i=>near(a[i],b[i],t));
    const f3=v=>'('+v.map(x=>(+x).toFixed(2)).join(', ')+')';
    const base=(id,z)=>({id,name:id,plane:'XY',origin:[0,0,z||0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],constraints:[],dims:[],seq:20,visible:false});
    const sq=(id,x0,y0,x1,y1,z)=>Object.assign(base(id,z),{points:{a:{x:x0,y:y0},b:{x:x1,y:y0},c:{x:x1,y:y1},d:{x:x0,y:y1}},
      entities:[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'c'},{id:'l3',t:'line',p1:'c',p2:'d'},{id:'l4',t:'line',p1:'d',p2:'a'}]});
    const ci=(id,x,y,r,z)=>Object.assign(base(id,z),{points:{p:{x,y}},entities:[{id:'c1',t:'circle',pc:'p',r}]});
    docResetEmpty();doc.name='Banc';
    doc.sketches=[sq('skA',-60,-30,60,30),ci('s1',-45,0,5.5,12),ci('s2',0,0,5.5,12),ci('s3',45,0,5.5,12),sq('skP',-10,12,30,28,14),ci('skV',100,0,5)];
    doc.bodies=[{id:'b1',name:'Plaque',c:null},{id:'b2',name:'Vis',c:null}];doc.bodySeq=3;doc.activeBody='b1';
    const cut=(id,sk)=>({id,type:'extrude',name:id,sketchId:sk,distance:20,op:'cut',visible:true,body:'b1'});
    doc.features=[{id:'F1',type:'extrude',name:'Plaque',sketchId:'skA',distance:20,op:'add',visible:true,body:'b1'},
      cut('P','skP'),cut('L1','s1'),cut('L2','s2'),cut('L3','s3'),
      {id:'FV',type:'extrude',name:'Vis',sketchId:'skV',distance:30,op:'add',visible:true,body:'b2'}];
    ensureBodies();markDirty();rebuild();
    const res=asmCompsFromBodies(['b1','b2']);markDirty();rebuild();asmBuildSnapshots();
    const S=res.made[0].comp,V=res.made[1].comp,oS=asmCompOccs(S.id)[0],oV=asmCompOccs(V.id)[0],Rt=asmRoot();
    const G=asmSnapGeomOf(S);
    const fond=x=>G.faces.find(F=>F.k==='plane'&&F.n[2]>0.99&&near(F.c[0],x,1e-3)&&near(F.c[1],0,1e-3)&&near(F.c[2],12,1e-3));
    A([-45,0,45].every(x=>fond(x)),'0 : fonds des trois lamages relevés');
    A(!!fond(0).nm,'0b : la face relevée porte son nom unique (« '+fond(0).nm+' »)');
    const vis=[-45,0,45].map((x,i)=>{
      const F=fond(x),it=asmSnapItems(F).find(q=>q.w==='ec')||asmSnapItems(F).find(q=>q.w==='c');
      const o=i?asmNewOccObj(V.id,'Vis:'+(i+1),asmFr0()):oV;if(i)Rt.occ.push(o);
      o.align={src:{path:[],cg:null},dst:{path:[oS.id],cg:null,sn:asmSnapRef(F,it)},flip:false,rz:0,off:[0,0,0]};return o;});
    asmResolve();
    const ox=()=>vis.map(o=>o.fr.o),ou=()=>ox().map(f3).join(' ');
    const at=(L,m)=>A(ox().every((p,i)=>nearV(p,L[i],1e-4)),m+' : vu '+ou());
    const P0=[[-45,0,12],[0,0,12],[45,0,12]];
    at(P0,'1 : une vis au fond de chaque lamage');
    // 2. MERLIN-44 : on revient en arrière dans l'historique de la pièce (lamages pas encore construits)
    const G0=JSON.stringify(vis.map(o=>o.align.dst.sn.f.c));
    asmActivate(S.id);tlMark='L1';markDirty();rebuild();asmSnapSync();asmResolve();
    at(P0,'2 : pièce ouverte, historique ramené avant les lamages : les vis restent');
    A(JSON.stringify(vis.map(o=>o.align.dst.sn.f.c))===G0,'2b : et leurs faces ne sont pas réécrites');
    // entraxe changé pendant ce temps, puis tout est rejoué
    doc.sketches.find(s=>s.id==='s1').points.p.x=-35;doc.sketches.find(s=>s.id==='s3').points.p.x=35;
    markDirty();rebuild();asmSnapSync();
    tlMark=null;markDirty();rebuild();asmActivate(asm.root);asmBuildSnapshots();asmSnapSync();
    const P1=[[-35,0,12],[0,0,12],[35,0,12]];
    at(P1,'3 : entraxe 90 → 70 : les vis suivent leurs lamages');
    // 4. une fonction en échec / masquée : la face manque → rien ne saute, et tout revient
    const editS=fn=>{asmActivate(S.id);fn(doc);markDirty();rebuild();asmActivate(asm.root);asmBuildSnapshots();asmSnapSync();};
    const vue=v=>d=>['L1','L2','L3'].forEach(id=>{d.features.find(f=>f.id===id).visible=v;});
    editS(vue(false));
    at(P1,'4 : lamages supprimés : les vis restent en place');
    A(vis.every(o=>o.st==='warn'),'4b : … avec l’avertissement');
    editS(vue(true));
    at(P1,'5 : lamages revenus : les vis y sont');A(vis.every(o=>o.st==='ok'),'5b : … sans avertissement');
    editS(d=>{d.features.find(f=>f.id==='F1').distance=26;});
    at(P1,'6 : plaque plus épaisse : toujours au fond des lamages');
    // 7. pièce posée au centre du dessus : un trou de plus ne la décale pas
    const top=asmSnapGeomOf(S).faces.filter(F=>F.k==='plane'&&F.n[2]>0.99).sort((a,b)=>b.c[2]-a.c[2])[0];
    vis[0].align.dst.sn=asmSnapRef(top,asmSnapItems(top).find(q=>q.w==='c'));asmResolve();
    const c0=vis[0].fr.o.slice();
    editS(d=>{d.sketches.push(ci('s9',-50,-20,4));d.features.push(Object.assign(cut('T9','s9'),{distance:40}));});
    A(nearV(vis[0].fr.o,c0,1e-6)&&vis[0].st==='ok','7 : centre de face : un perçage de plus ne décale pas la pièce ('+f3(c0)+' → '+f3(vis[0].fr.o)+')');
    // 8. fichier
    const n=asmAlignNorm(JSON.parse(JSON.stringify(vis[1].align)));
    A(n.dst.sn.f.nm===vis[1].align.dst.sn.f.nm&&!!n.dst.sn.f.nm,'8 : le nom de la face est enregistré');
    // 9. assemblage LIÉ dans un autre : la pose des vis suit (elle était oubliée : vis à l'origine)
    const txt=serialise();
    const pose=L=>L.map(o=>f3(o.fr.o)).join(' '),avant=ou();
    docResetEmpty();asm=null;doc.name='Hôte';asmEnsure();
    const L={id:'cpL',kind:'comp',name:'Banc',doc:asmEmptyDoc('Banc'),occ:[],link:{rel:'Banc.conceptcad',name:'Banc.conceptcad',sig:'',base:'',map:{}}};
    asm.comps.push(L);await asmLinkLoad(L,txt);
    asmRoot().occ.push(asmNewOccObj('cpL','Banc:1',asmFr0()));asmResolve();
    const viL=L.occ.filter(o=>o.align);
    A(viL.length===3&&viL.every(o=>o.align.dst.sn)&&pose(viL)===avant,'9 : composant lié : vis en place (vu '+pose(viL)+')');
    const ecrit=asmTreeOfFile(JSON.parse(JSON.stringify(asmSubtreeObj(L))));
    A(ecrit.comps.find(c=>c.id===ecrit.root).occ.filter(o=>o.align&&o.align.dst.sn).length===3,'10 : source réécrite : les poses y sont');
    // 11. assemblage INSÉRÉ
    docResetEmpty();asm=null;doc.name='Hôte 2';asmEnsure();
    await asmInsertText(txt,'Banc.conceptcad');
    const viI=[].concat(...asm.comps.map(c=>c.occ)).filter(o=>o.align);
    A(viI.length===3&&viI.every(o=>o.align.dst.sn)&&pose(viI)===avant,'11 : assemblage inséré : vis en place (vu '+pose(viI)+')');
    return out;
  `;
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log('=== V1.7.41 : références de positionnement ===');
  o.log.forEach(m=>console.log('  ✓ '+m));
  if(o.fails.length){o.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
