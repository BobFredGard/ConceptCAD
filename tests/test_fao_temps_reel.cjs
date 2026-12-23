// TEMPS D'USINAGE RÉEL (V1.40.0) : rayons à 50 %, reprise de l'avance sur 30 mm ; opération en cours dans l'arbre.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
const r=vm.runInContext(`(function(){
  const out=[];const A=(ok,m)=>out.push((ok?'OK   ':'ECHEC')+' : '+m);
  const pr=(a,b,t)=>Math.abs(a-b)<=(t||1e-9)*Math.max(1,Math.abs(b));
  const o={f:0.5,D:30,A:1000},F=6000,v=F/60; // 100 mm/s
  const T=(M,o2)=>faoTempsMoves(M,F,F,5000,o2||o)*60;
  const g=(x,y,z,p)=>Object.assign({r:0,x:x,y:y,z:z||0},p||{}),dep=(x,y,z)=>({r:1,x:x,y:y,z:z||0});
  const ramp=30/((v/2+v)/2); // 30 mm à accélération constante de 50 à 100 mm/s
  // 1. la règle de Fred
  A(pr(T([dep(0,0),g(200,0)]),2*ramp+140/v),'ligne de 200 : 30 mm pour prendre l’avance, 30 mm pour ralentir, 140 à pleine avance');
  A(pr(T([dep(0,0),g(60,0)]),2*ramp),'ligne de 60 : pleine avance tout juste atteinte');
  const t20=T([dep(0,0),g(20,0)]),vp=Math.sqrt(2500+125*20); // a = (100² − 50²)/60 = 125 mm/s²
  A(vp<v&&pr(t20,2*(vp-50)/125),'ligne de 20 : l’avance n’a pas le temps de monter ('+vp.toFixed(1)+' mm/s sur 100)');
  A(T([dep(0,0),g(50,0),g(100,0),g(200,0)])-T([dep(0,0),g(200,0)])<1e-9,'points alignés : aucun ralentissement');
  // 2. rayons
  const cercle=(R)=>[dep(R,0),g(R,1e-4),{r:0,x:-R,y:0,z:0,arc:{i:-R,j:0,cw:false}}];
  A(pr(T(cercle(10)),Math.PI*10/50,1e-3),'demi-cercle R10 en G3 : à 50 %');
  A(T(cercle(2000))<Math.PI*2000/v*1.02,'R2000 : comme une droite');
  const fac=[dep(10,0)];for(let k=1;k<=180;k++)fac.push(g(10*Math.cos(k*Math.PI/180),10*Math.sin(k*Math.PI/180)));
  A(pr(T(fac),T(cercle(10)),0.02),'le même rayon en petits segments : même temps ('+T(fac).toFixed(3)+' s)');
  const L=[dep(0,0),g(100,0),g(100,100)];
  A(pr(T(L),2*(2*ramp+40/v)),'angle vif : compte comme un rayon');
  A(pr(T([dep(0,0),g(100,0),g(100,2),g(0,2)]),2*(2*ramp+40/v)+T([dep(0,0),g(2,0)]),1e-6),'aller-retour : ralenti à chaque bout');
  const conge=[dep(0,0),g(100,0),{r:0,x:105,y:5,z:0,arc:{i:0,j:5,cw:false}},g(105,105)];
  A(pr(T(conge),2*(2*ramp+40/v)+Math.PI*2.5/50,1e-3),'droite, congé R5, droite : ralenti avant, 50 % dedans, reprise après');
  // 3. inchangés : perçage, réglage 100 %, rapides
  A(pr(T([dep(0,0,10),g(0,0,-10),dep(0,0,10)]),20/v+faoTempsRapide(20,5000/60,1000)),'perçage : avance programmée');
  A(pr(T([dep(0,0,10),g(0,0,0),g(200,0,0)]),10/v+2*ramp+140/v),'plongée droite à l’avance programmée, puis la passe');
  A(pr(T(conge,{f:1,D:30,A:1000}),faoEstimate(conge,F,5000,1000).tmin*60,1e-3),'100 % : l’ancienne estimation');
  A(pr(T(L,{f:0.5,D:0,A:1000}),200/v),'0 mm : reprise immédiate');
  A(pr(faoTempsRapide(100,5000/60,1000),100/(5000/60)+5/60)&&pr(faoTempsRapide(1,5000/60,1000),2*Math.sqrt(1/1000)),'rapides : trapèze, triangle quand ils sont courts');
  const al=T([dep(0,0),g(30,0),g(30,0),g(60,0.0005),g(200,0)]);A(pr(al,2*ramp+140/v,1e-4),'point double et arrondi au µm : sans effet');
  let s=7;const h=()=>(s=(s*16807)%2147483647)/2147483647,Z=[dep(0,0)];for(let k=0;k<3000;k++)Z.push(Object.assign(g(h()*40,h()*40,h()*5),h()<0.1?{r:1}:h()<0.1?{lk:1}:{}));
  const P=Z.map(m=>m),Ls=Z.map((m,i)=>i?faoSegLen(Z[i-1],m):0),Vs=Z.map(m=>m.r?5000:m.lk?9000:F),D=faoTempsTrajet(P,Ls,Vs,o);
  A(D.every((d,i)=>isFinite(d)&&d>=0&&(Z[i].r||d>=Ls[i]*60/Vs[i]-1e-9)&&(Z[i].r||d<=2*Ls[i]*60/Math.min(F,Vs[i])+1e-9)),'3 000 déplacements au hasard : entre 50 et 100 % de l’avance');
  // 4. réglages du posage
  A(faoRayonPct({})===50&&faoRayonPct({rayonPct:0})===50&&faoRayonPct({rayonPct:70})===70&&faoAccDist({})===30&&faoAccDist({accDist:0})===0&&faoAccDist({accDist:-3})===30,'réglages : 50 % et 30 mm par défaut');
  const S=faoSetup();S.stock={x0:0,y0:0,z0:0,x1:100,y1:80,z1:40};S.stockSrc='manual';S.tools=faoDefaultTools();S.holders=[];
  const mk=()=>{S.ops=[{id:'oA',type:'pocket',toolId:'T1',x0:20,y0:20,x1:80,y1:60,ztop:40,zbot:30,ap:5,ae:5},
    {id:'oB',type:'drill',toolId:S.tools[1].id,pts:[[10,10],[90,10]],ztop:40,zbot:25,peck:0},
    {id:'oC',type:'contour',toolId:S.tools[1].id,x0:5,y0:5,x1:95,y1:75,ztop:40,zbot:35,ap:5,arrondi:8},
    {id:'oD',type:'pocket',toolId:'T1',x0:20,y0:20,x1:80,y1:60,ztop:40,zbot:30,ap:5,ae:5}];faoSanitiseOps(S);};mk();
  for(const m of ['fagor8065','siemens630']){
    S.machine=m;delete S.rayonPct;delete S.accDist;
    const k0=faoOpMovesKey(S.ops[0],S),c0=faoPost(S).code,e0=faoStats(S),b0=faoViewerBuild(S);
    S.rayonPct=100;S.accDist=0;
    const e1=faoStats(S),b1=faoViewerBuild(S);
    A(faoOpMovesKey(S.ops[0],S)===k0&&faoPost(S).code===c0,m+' : ni parcours à refaire, ni programme changé');
    A(e0.tmin>e1.tmin*1.05&&b0.T>b1.T*1.05&&e0.cut===e1.cut&&b0.pts.length===b1.pts.length,m+' : estimation '+e1.tmin.toFixed(2)+' → '+e0.tmin.toFixed(2)+' min, simulation '+(b1.T/60).toFixed(2)+' → '+(b0.T/60).toFixed(2));
    A(b0.times[0]===0&&b0.times.every((t,i)=>!i||t>=b0.times[i-1])&&b0.T===b0.times[b0.times.length-1],m+' : temps croissant');
    delete S.rayonPct;delete S.accDist;
    // 5. opération en cours : le programme relu retrouve chaque opération, dans l'ordre
    const p=pupNouveau(S);pupCharger(p,c0,'x');
    const suite=L=>L.filter((q,i)=>q&&q!==L[i-1]).map(q=>q.id).join('');
    A(p.q.opl&&suite(p.q.opl)===suite(b0.po)&&suite(b0.po)==='oAoBoCoD',m+' : opérations suivies au pupitre '+suite(p.q.opl));
    A(p.q.T>e1.tmin*60*0.9&&p.q.vr.every(x=>x>=0&&isFinite(x)),m+' : pupitre '+(p.q.T/60).toFixed(2)+' min');
    A(faoProgOps('G0 X0\\nG1 X5',S).every(x=>x===null),m+' : programme étranger, aucune opération surlignée');
  }
  return out;
})()`,ctx);
r.forEach(l=>console.log(l));
const ko=r.filter(l=>l.startsWith('ECHEC')).length;
console.log(ko?ko+' ECHEC(S)':'TOUT OK ('+r.length+')');
process.exit(ko?1:0);
