// V1.34.2 (Fred, 21/12, « STEP Test ») : « l'esquisse 2 est faite avant la suppression du trou et de ses arêtes qui
// ont servi à positionner un point de perçage. Comme l'esquisse est faite avant, elle ne devrait pas être rouge quand
// je supprime après ses arêtes guides. Le point de perçage dans l'esquisse n'est pas visible dans le 3D. J'aimerais
// qu'il le soit le temps de s'en servir pour le perçage ! »
// Banc sans noyau : arêtes du solide vu et de la place de création fournies par de faux solides.
//   1. arête source absente du solide vu, présente à la place de l'esquisse : la projetée y reste, pas de ⚠ ;
//   2. arête source présente dans le solide vu : la place de création n'est même pas lue (rien ne change) ;
//   3. esquisse créée à la fin du fil : pas de place plus ancienne ;
//   4. esquisse consommée plus loin (le perçage) : la place de création compte encore ;
//   5. points d'une esquisse visible dessinés en 3D (centre de perçage + point ordinaire).
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=`
    const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
    const near=(a,b,t)=>Math.abs(a-b)<(t||1e-6);
    docResetEmpty();doc.name='Banc';
    const cercle=(cx,cy,r,nom)=>{const p=[];for(let i=0;i<=24;i++){const a=i/24*Math.PI*2;p.push([cx+r*Math.cos(a),cy+r*Math.sin(a),0]);}return {pts:p,mid:[cx+r,cy,0],nom};};
    doc.features.push({id:'fA',type:'import',name:'Import',visible:true},{id:'fB',type:'xdelface',name:'Suppr 1',visible:true},{id:'fC',type:'xdelface',name:'Suppr trou',visible:true});
    const sk={id:'skP',name:'Esquisse 2',plane:'XY',visible:true,origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:{},entities:[],constraints:[],dims:[],seq:1,at:'fB'};
    doc.sketches.push(sk);migrateSketch(sk);
    const cid=skProjectCreate(sk,{type:'circle',cx:7,cy:-19.5,r:5.6,srcMid:[12.6,-19.5,0]});
    const C=entById(sk,cid);C.srcNom='A/~16|A/~34';
    const pid=addPoint(sk,7,-19.5);sk.entities.push({id:'eH',t:'cpoint',p:pid,hole:true});
    sk.constraints.push({id:skNewEid(sk),type:'coincident',p:pid,b:C.pc});
    solveSketch(sk);
    // solide vu (fin du fil) : le trou est parti, une autre arête ronde plus loin ; place de création : le trou est là
    const vu=[cercle(15,14,4,'A/~16|A/~40')],place=[cercle(7,-19.5,5.6,'A/~16|A/~34'),cercle(15,14,4,'A/~16|A/~40')];
    const _occHas=occHas,_pef=projEdgesFor,_pep=projEdgesPlace;
    let lu=0;
    occHas=()=>true;projEdgesFor=()=>vu;projEdgesPlace=()=>{lu++;return place;};
    // ── 1 ──
    att(skPlaceIdx(sk)===2,'1 : place de création : après « Suppr 1 » (2 fonctions avant elle) — '+skPlaceIdx(sk));
    updateAssociativeProjections(sk);
    const Q=sk.points[C.pc];
    att(near(Q.x,7)&&near(Q.y,-19.5)&&near(C.r,5.6),'2 : la projetée reste sur l’arête du trou supprimé plus loin ('+Q.x.toFixed(2)+', '+Q.y.toFixed(2)+', R'+C.r.toFixed(2)+')');
    att(!NOMS_PERTES_ESQ.has('skP/'+cid)&&lpResume(sk)===null,'3 : pas de ⚠ « à vérifier » ('+lpResume(sk)+')');
    att(near(sk.points[pid].x,7)&&near(sk.points[pid].y,-19.5),'4 : le centre de perçage reste au centre du trou');
    // ── 2 ──
    vu.push(cercle(7,-19.5,5.6,'A/~16|A/~34'));lu=0;
    att(projSourceAnterieure(sk,C)===undefined&&lu===0,'5 : arête encore dans le solide vu : la place de création n’est pas lue');
    vu.pop();
    // ── 3 ──
    sk.at='fC';
    att(skPlaceIdx(sk)===-1&&projSourceAnterieure(sk,C)===undefined,'6 : esquisse créée à la fin du fil : pas de place plus ancienne');
    // sans place connue (fichier ancien)
    delete sk.at;
    att(skPlaceIdx(sk)===-1,'7 : esquisse sans place enregistrée : comme avant');
    sk.at='fB';
    // ── 4 ── perçage qui consomme l'esquisse, après la suppression du trou
    doc.features.push({id:'hP',type:'hole',name:'Perçage',visible:true,sketchId:'skP'});
    att(skConsumerIdx(sk)===3&&skPlaceIdx(sk)===2,'8 : consommée par le perçage (rang 3) : sa place de création (2) compte encore');
    C.r=4;Q.x=15;Q.y=14;solveSketch(sk); // raccrochée par erreur (fichier d'avant) : elle revient sur son trou
    updateAssociativeProjections(sk);
    att(near(Q.x,7)&&near(Q.y,-19.5)&&near(C.r,5.6)&&lpResume(sk)===null,'9 : projetée raccrochée ailleurs : elle revient sur son arête, sans ⚠');
    doc.features.pop();
    occHas=_occHas;projEdgesFor=_pef;projEdgesPlace=_pep;
    // ── 5 ── points dessinés dans la vue 3D
    const grp={children:[],add(o){this.children.push(o);}};
    const appels=[];const to3=(x,y)=>{appels.push([x,y]);return new THREE.Vector3(x,y,0);};
    sk.entities.push({id:'eN',t:'cpoint',p:addPoint(sk,1,2)});
    sk3dPoints(grp,sk,to3);
    const pts=grp.children.filter(o=>o&&o.isPoints);
    att(pts.length===2,'10 : deux marques dans la vue 3D (centre de perçage, point ordinaire) — '+pts.length);
    att(appels.length===2&&near(appels[0][0],7)&&near(appels[0][1],-19.5),'11 : la marque du perçage est au centre du trou');
    return {ATT,OK};
  `;
  const o=await vm.runInContext('(async function(){'+R+'})()',ctx);
  console.log('=== V1.34.2 : projetée cherchée à la place de son esquisse, points en 3D ===');
  o.OK.forEach(m=>console.log('  ✓ '+m));
  if(o.ATT.length){o.ATT.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.ATT.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
  process.exit(0);
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
