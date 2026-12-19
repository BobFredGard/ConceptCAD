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
   A(e3SetLen(q,a.id,150)&&eq(q.pts[a.a],[-50,0,0])&&eq(q.pts[a.b],[100,0,0]),'4b : le coin partagé ne bouge pas, le bout libre oui');
   A(!e3SetLen(q,a.id,0)&&!e3SetLen(q,a.id,NaN)&&!e3SetLen(q,a.id,-5),'4c : longueur nulle, négative ou illisible : refusée');
   e3MovePt(q,b.b,q.pts[a.a]);A(q.lines.length===1&&Object.keys(q.pts).length===2,'4d : point amené sur un autre : réunis, ligne en double retirée',q);
   e3MovePt(q,q.lines[0].b,[0,40,0]);A(!q.lines[0].ax,'4e : ligne sortie de son axe : elle n’y est plus notée');}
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
