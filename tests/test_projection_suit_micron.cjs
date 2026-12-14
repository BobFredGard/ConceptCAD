// V1.7.69 (Fred, 14/12, MERLIN-43-004 : « pourquoi le repère 004 n'a pas une seule et même face de chaque côté ? »).
// Bloc passé de 45 à 32 mm : les bords projetés des esquisses posées dessus s'étaient arrêtés à 16,0023 au lieu de 16.
// Une projetée ne se recalait qu'au-delà de 0,02 mm : l'écart de 2,3 µm restait, semelle et montant plus larges que le
// bloc, chaque côté coupé en deux faces. Désormais recalée dès 0,1 µm — et une fois recalée, plus rien ne bouge.
// Banc sans noyau : arêtes de la pièce fournies par un faux solide ({edges}), comme test_liens_perdus.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=`
    const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
    docResetEmpty();doc.name='Banc';
    const ligne=(x0,x1,y)=>{const p=[];for(let i=0;i<=10;i++)p.push([x0+(x1-x0)*i/10,y,0]);return {pts:p,mid:[(x0+x1)/2,y,0]};};
    const cercle=(cx,cy,r,n)=>{const p=[];for(let i=0;i<=n;i++){const a=i/24*Math.PI*2;p.push([cx+r*Math.cos(a),cy+r*Math.sin(a),0]);}return {pts:p,mid:p[Math.floor(n/2)].slice()};};
    const piece={edges:[ligne(-16,16,12),cercle(60,0,4,24),cercle(0,40,5,6)]};
    projEdgesFor=()=>piece.edges; // arêtes vues par l’esquisse : celles du faux solide
    const sk={id:'skA',name:'Esquisse A',plane:'XY',visible:true,origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:{},entities:[],constraints:[],dims:[],seq:1};
    doc.sketches.push(sk);migrateSketch(sk);
    // projetées restées 2,3 µm à côté de leur arête (état du fichier de Fred)
    const L=entById(sk,skProjectCreate(sk,{type:'line',x1:-16.0023,y1:12,x2:16.0023,y2:12,srcMid:[0,12,0]}));
    const C=entById(sk,skProjectCreate(sk,{type:'circle',cx:60.0023,cy:0,r:4.0023,srcMid:piece.edges[1].mid.slice()}));
    const A=entById(sk,skProjectCreate(sk,{type:'arc',cx:0.0023,cy:40,r:5.0023,x1:5.0046,y1:40,x2:0.0023,y2:45.0023,srcMid:piece.edges[2].mid.slice()}));
    const P=sk.points,near=(a,b)=>Math.abs(a-b)<1e-6;
    const ch1=updateAssociativeProjections(sk);
    att(ch1,'1 : l’écart de 2,3 µm est vu comme un changement');
    att(L&&near(P[L.p1].x,-16)&&near(P[L.p2].x,16)||L&&near(P[L.p1].x,16)&&near(P[L.p2].x,-16),'2 : ligne recalée pile sur ±16 ('+(L?P[L.p1].x+' ; '+P[L.p2].x:'absente')+')');
    att(C&&near(P[C.pc].x,60)&&near(C.r,4),'3 : cercle recalé (centre '+(C?P[C.pc].x:'?')+', R '+(C?C.r:'?')+')');
    att(A&&near(P[A.pc].x,0)&&near(A.r,5),'4 : arc recalé (centre '+(A?P[A.pc].x:'?')+', R '+(A?A.r:'?')+')');
    const ch2=updateAssociativeProjections(sk);
    att(!ch2,'5 : une fois recalées, la passe suivante ne change plus rien (pas de rejeu sans fin)');
    ({ok:OK,ko:ATT});
  `;
  let r;try{r=vm.runInContext(R,ctx);}catch(e){console.log('  ✗ banc : '+(e&&e.stack||e));process.exit(1);}
  console.log('=== projetée recalée même à 2,3 µm (MERLIN-43-004) ===');
  r.ok.forEach(m=>console.log('  ✓ '+m));r.ko.forEach(m=>console.log('  ✗ '+m));
  console.log(r.ko.length?'  ÉCHEC : '+r.ko.length:'  OK ('+r.ok.length+')');
  process.exit(r.ko.length?1:0);
})();
