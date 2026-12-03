// V1.3.45 : RECTANGLE 2 coins / centre et coin — le 2e clic s'accroche comme le 1er (Fred, 03/12 : « il faut garder
// les coïncidences créées et rendre les non pilotables le cas échéant »). Avant : le 2e coin était un point posé
// sans lien (sommet, milieu ou arête du solide ignorés, milieu d'un trait pris pour « sur le trait »), et la
// cote de largeur restait pilotante. Noyau OCCT réel, boîte 100×60×40, esquisse sur le dessus ; vrais clics.
const vm=require('vm');const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};window.confirm=function(){return true;};',ctx);
  const r=vm.runInContext(`(function(){const OK=[],KO=[];const A=(c,m)=>{(c?OK:KO).push(m);};
    const box=()=>new occt.BRepPrimAPI_MakeBox_2(new occt.gp_Pnt_3(10,10,0),100,60,40).Shape();
    const C=(wx,wy)=>{const r=svg.getBoundingClientRect();const p=w2s(wx,wy);return [r.left+p[0],r.top+p[1]];};
    const E=(t,p,ex)=>Object.assign({type:t,button:0,buttons:0,shiftKey:false,ctrlKey:false,altKey:false,metaKey:false,detail:1,pointerId:1,clientX:p[0],clientY:p[1],preventDefault(){},stopPropagation(){}},ex||{});
    const clic=(x,y)=>{svg.dispatchEvent(E("pointermove",C(x,y)));svg.dispatchEvent(E("pointerdown",C(x,y),{buttons:1}));svg.dispatchEvent(E("pointerup",C(x,y)));};
    const ouvre=(id,sk)=>{ensureSketchBasis(sk);doc.sketches=[sk];doc.features=[];openSketch(sk.id);skView.s=4;skUpdateTols();return skEdit;};
    const surFace=id=>{occLive={shape:box()};return ouvre(id,{id,name:'P',plane:'FACE',origin:[0,0,40],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],entities:[],points:{},constraints:[],dims:[],seq:1,visible:true});};
    const trace=(sk,mode,a,b)=>{skTraceMode.rect=mode;skTool='rect';clic(a[0],a[1]);clic(b[0],b[1]);skTool='select';skTraceMode.rect='coins';return sk;};
    const typ=(sk,t)=>sk.constraints.filter(c=>c.type===t).length;
    const refs=sk=>sk.dims.filter(d=>d.ref).length,pil=sk=>sk.dims.filter(d=>!d.ref).length;
    const sain=sk=>skDofInfo(sk).dof===0&&(skAudit(sk).residual||0)<1e-6;
    const coin=(sk,x,y)=>Object.keys(sk.points).find(k=>Math.hypot(sk.points[k].x-x,sk.points[k].y-y)<1e-6);
    // 1. sommet → sommet opposé du solide : 2 coins tenus, les 2 cotes en référence
    let sk=trace(surFace('s1'),'coins',[10,10],[110,70]);
    A(typ(sk,'fix')===4&&refs(sk)===2&&pil(sk)===0&&sain(sk),'1 : sommet → sommet : 2 arêtes projetées, 2 cotes de référence, 0 DDL ('+JSON.stringify(sk.dims.map(d=>[d.value,!!d.ref]))+')');
    A(sk.entities.some(e=>e.proj&&[e.p1,e.p2].indexOf(coin(sk,110,70))>=0),'1 : le 2e coin EST le bout de l’arête projetée');
    // 2. sommet → milieu d'une arête : coïncidence au milieu gardée
    sk=trace(surFace('s2'),'coins',[10,10],[60,70]);
    A(sk.constraints.some(c=>c.type==='midpoint'&&c.p===coin(sk,60,70))&&refs(sk)===2&&sain(sk),'2 : sommet → milieu d’arête : milieu gardé, 2 cotes de référence');
    // 3. sommet → sur une arête : point sur l'arête, une cote reste pilotante
    sk=trace(surFace('s3'),'coins',[10,10],[40,70]);
    A(sk.constraints.some(c=>c.type==='online'&&c.p===coin(sk,40,70))&&refs(sk)===1&&pil(sk)===1&&sain(sk),'3 : sommet → arête : coin sur l’arête, largeur pilotante, hauteur en référence');
    // 4. centre et coin : le coin cliqué sur un sommet est tenu
    sk=trace(surFace('s4'),'centre',[60,40],[110,70]);
    A(typ(sk,'fix')>=2&&refs(sk)>=1&&sain(sk),'4 : centre et coin sur un sommet : coin tenu, cote redondante en référence, 0 DDL');
    // 5. dans l'esquisse : milieu d'un trait → milieu (plus « sur le trait »)
    const L=(id,a,b)=>({id,t:"line",p1:a,p2:b});
    sk=ouvre('s5',{id:'s5',name:'T',plane:'XY',visible:true,points:{O:{x:0,y:0},a:{x:10,y:10},c:{x:0,y:80},d:{x:100,y:80}},
      entities:[{id:'pa',t:'cpoint',p:'a'},L('ln','c','d')],constraints:[{id:'f1',type:'fix',p:'a'},{id:'f3',type:'fix',p:'c'},{id:'f4',type:'fix',p:'d'}],dims:[],seq:20});
    trace(sk,'coins',[10,10],[50,80]);
    A(sk.constraints.some(c=>c.type==='midpoint'&&c.line==='ln'&&c.p===coin(sk,50,80))&&refs(sk)===2&&sain(sk),'5 : point → milieu d’un trait de l’esquisse : milieu gardé, 2 cotes de référence');
    return{OK,KO};})()`,ctx);
  console.log('=== Rectangle : le 2e coin s’accroche comme le 1er ===');
  r.OK.forEach(m=>console.log('  ✓ '+m));r.KO.forEach(m=>console.log('  ✗ '+m));
  console.log(r.KO.length?'\n*** '+r.KO.length+' PROBLEME(S) ***':'\n*** TOUT PASSE ***');
  process.exit(r.KO.length?1:0);
})();
