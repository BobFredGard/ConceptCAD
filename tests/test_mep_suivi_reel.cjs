// V1.7.51 — Fred, 11/12 : « Mise en plan, les cotes ne suivent pas tout le temps les changements du 3D ! »
// Vraie pièce (noyau), vraie vue : plaque 100 × 60 percée Ø8, marche à gauche ; la pièce change beaucoup
// (le suivi par la forme perdait l'arête, ou en prenait une voisine). Valeurs attendues à la main.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;require('./noyau.cjs').brancherFichiers(sandbox,ctx);
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};window.confirm=function(){return true;};',ctx);
  const out=await vm.runInContext(`(async()=>{
    const r={fails:[],log:[]};const A=(c,m)=>{(c?r.log:r.fails).push(m);};
    window.__mepSync=true;
    const P={W:100,H:60,M:30,T:20,cx:60,cy:30,E:10};
    // profil en L vu de face : marche de largeur M et de hauteur T à gauche, corps W × H ; trou en (cx,cy)
    const poly=(id,pts,circ)=>{const sk={id,name:id,plane:'XY',origin:[0,0,0],points:{},entities:[],constraints:[],dims:[]};
      pts.forEach((p,i)=>sk.points[id+'p'+i]={x:p[0],y:p[1]});
      pts.forEach((p,i)=>sk.entities.push({id:id+'e'+i,t:'line',p1:id+'p'+i,p2:id+'p'+((i+1)%pts.length)}));
      if(circ){sk.points[id+'c']={x:circ[0],y:circ[1]};sk.entities.push({id:id+'k',t:'circle',pc:id+'c',r:circ[2]});}
      return sk;};
    const faire=()=>{
      const pts=[[0,0],[P.W,0],[P.W,P.H],[P.M,P.H],[P.M,P.T],[0,P.T]];
      doc.cgeo=[];doc.sketches=[poly('s1',pts)].concat([poly('s2',[],[P.cx,P.cy,4])]);
      doc.features=[{id:'f1',type:'extrude',name:'E1',sketchId:'s1',op:'add',distance:P.E,visible:true}];
      doc.features.push({id:'f2',type:'extrude',name:'E2',sketchId:'s2',op:'cut',distance:200,mid:true,visible:true});
      markDirty();rebuild();
    };
    faire();
    const corps=(bodies||[]).filter(b=>b&&b.shape);
    if(!corps.length){A(false,'pièce construite');return r;}
    mepSetActive(true);
    const T=window.__mepTest,sh=T.sheet();sh.views.length=0;sh.dims.length=0;
    const v=mepAddViewStd('top');v.scale=1;v.axes=[];
    const els=()=>T.geo(v).els;
    const L=(h,c)=>els().findIndex(e=>e.t==='L'&&(h?Math.abs(e.y1-e.y2)<1e-6&&Math.abs(Math.abs(e.y1)-c)<1e-4:Math.abs(e.x1-e.x2)<1e-6&&Math.abs(e.x1-c)<1e-4));
    const pt=(i,f)=>{const e=els()[i];return{x:e.x1+(e.x2-e.x1)*f,y:e.y1+(e.y2-e.y1)*f,hint:{t:'seg',i}};};
    const C=els().findIndex(e=>(e.t==='C'||e.t==='A')&&Math.abs(e.r-4)<1e-4);
    r.info=T.geo(v).src+' '+els().length+' '+[L(0,0),L(0,30),L(0,100),L(1,60),L(1,20),C].join(',');
    A([L(0,0),L(0,30),L(0,100),L(1,60),L(1,20),C].every(i=>i>=0),'arêtes trouvées dans la vue : '+r.info);
    if(r.fails.length)return r;
    const D=(id,o)=>sh.dims.push(Object.assign({id,vid:v.id,vid2:null,off:8,tol:null},o));
    D('W',{kind:'dist',orient:'h',a:pt(L(0,0),.5),b:pt(L(0,100),.5)});
    D('M',{kind:'dist',orient:'h',a:pt(L(0,0),.5),b:pt(L(0,30),.5)});
    D('H',{kind:'len',a:pt(L(0,100),0),b:pt(L(0,100),1)});
    D('T',{kind:'dist',orient:'v',a:pt(L(1,0),.5),b:pt(L(1,20),.5)});
    D('X',{kind:'dist',orient:'h',a:pt(L(0,0),.5),b:{x:els()[C].cx,y:els()[C].cy,hint:{t:'ctr',i:C}}});
    D('R',{kind:'dia',a:{x:els()[C].cx,y:els()[C].cy,hint:{t:'ctr',i:C}},b:{x:0,y:0}});
    // point SUR une arête (migration « eln ») et intersection
    const el=e=>({t:'eln',l:{x1:e.x1,y1:e.y1,x2:e.x2,y2:e.y2,k:e.k},f:.5}),mid=(i)=>{const e=els()[i];return{x:(e.x1+e.x2)/2,y:(e.y1+e.y2)/2,hint:el(e)};};
    D('Me',{kind:'dist',orient:'h',a:mid(L(0,0)),b:mid(L(0,30))});
    // axe posé à la main : symétrie entre les 2 bords, croix sur le trou ; cotes sur ces axes
    const ln=e=>({x1:e.x1,y1:e.y1,x2:e.x2,y2:e.y2,k:e.k});
    v.axes.push({id:'sy',kind:'sym',l1:ln(els()[L(0,0)]),l2:ln(els()[L(0,30)])});
    T.geoClear();
    const M=id=>T.dimMeasure(sh.dims.find(d=>d.id===id)),N=(a,b)=>Math.abs(a-b)<1e-4;
    const voir=(t,at)=>{const g=Object.keys(at).map(k=>[k,M(k),at[k]]);const ko=g.filter(x=>!N(x[1],x[2]));
      A(!ko.length,t+(ko.length?' : '+ko.map(x=>x[0]+' = '+(+x[1]).toFixed(3)+' au lieu de '+x[2]).join(', '):''));};
    const att=()=>({W:P.W,M:P.M,H:P.H,T:P.T,X:P.cx,R:8,Me:P.M});
    const symX=()=>{const q={x:0,y:0,hint:{t:'axp',ak:'msy.0',f:.5}};sh.dims=sh.dims.filter(d=>d.id!=='S');D('S',{kind:'dist',orient:'h',a:pt(L(0,0),.5),b:q});return M('S');};
    voir('au départ',att());A(N(symX(),P.M/2),'axe de symétrie au départ ('+M('S')+')');
    r.hint=JSON.stringify(sh.dims.find(d=>d.id==='M').b);
    const change=(t,o)=>{Object.assign(P,o);faire();voir(t,att());const s=symX();A(N(s,P.M/2),t+' : axe de symétrie '+s+' (attendu '+P.M/2+')');};
    change('largeur 100 → 220',{W:220});
    change('marche 30 → 90 (le trou est dépassé)',{M:90,cx:150});
    change('marche 90 → 40, trou 150 → 190, hauteur 60 → 140',{M:40,cx:190,H:140});
    change('marche 20 → 100 et épaisseur 10 → 45',{T:100,E:45,cy:120});
    change('retour au départ',{W:100,H:60,M:30,T:20,cx:60,cy:30,E:10});
    // un élément en plus (2 trous) ET une grande modification : le rang ne suffit plus, le nom oui
    const f0=faire;
    const plus=o=>{Object.assign(P,o);f0();doc.sketches.push(poly('s3',[],[P.W-10,P.H-10,3]));doc.sketches.push(poly('s4',[[-1,-1],[6,-1],[6,6],[-1,6]]));
      doc.features.push({id:'f3',type:'extrude',name:'E3',sketchId:'s3',op:'cut',distance:200,mid:true,visible:true});
      doc.features.push({id:'f4',type:'extrude',name:'E4',sketchId:'s4',op:'cut',distance:200,mid:true,visible:true});markDirty();rebuild();};
    plus({W:300,M:120,cx:250,H:150,T:75});
    const a2=att();voir('trou et encoche ajoutés, tout agrandi',a2);
    // document enregistré puis rouvert entre-temps : l'identité est dans le document
    const j=JSON.parse(JSON.stringify(sh.dims));sh.dims=j;
    Object.assign(P,{W:180,M:50,cx:100,H:80,T:30});faire();voir('rouvert, encoche retirée, tout réduit',att());
    // ── V1.35.1 : plaque à 4 rainures identiques, cotes du bord gauche aux 2 flancs de la rainure 3. La
    //    rainure 3 est supprimée : le noyau donne ses numéros de traits à la rainure 4. Les cotes gardent
    //    leur valeur et passent « perdues » — avant, celle du flanc droit lisait la rainure 4 (108, en noir) ──
    sh.dims.length=0;v.axes=[];
    const plaque=sans=>{
      doc.cgeo=[];doc.sketches=[poly('q0',[[0,0],[130,0],[130,30],[0,30]])];
      doc.features=[{id:'g0',type:'extrude',name:'Plaque',sketchId:'q0',op:'add',distance:5,visible:true}];
      [10,40,70,100].forEach((x,i)=>{
        if(i===sans)return;
        doc.sketches.push(poly('q'+(i+1),[[x,5],[x+8,5],[x+8,25],[x,25]]));
        doc.features.push({id:'g'+(i+1),type:'extrude',name:'Rainure '+(i+1),sketchId:'q'+(i+1),op:'cut',distance:200,mid:true,visible:true});
      });
      markDirty();rebuild();
    };
    plaque(-1);
    const Lx=c=>els().findIndex(e=>e.t==='L'&&Math.abs(e.x1-e.x2)<1e-6&&Math.abs(e.x1-c)<1e-4);
    A([0,70,78].every(c=>Lx(c)>=0),'4 rainures : bord gauche et flancs de la rainure 3 dans la vue');
    if(r.fails.length)return r;
    D('G',{kind:'dist',orient:'h',a:pt(Lx(0),.5),b:pt(Lx(70),.5)});
    D('Dr',{kind:'dist',orient:'h',a:pt(Lx(0),.5),b:pt(Lx(78),.5)});
    const perdue=id=>T.dimLost(sh.dims.find(d=>d.id===id));
    A(N(M('G'),70)&&N(M('Dr'),78)&&!perdue('G')&&!perdue('Dr'),'4 rainures : bord → flancs de la rainure 3 = 70 et 78, accrochées');
    plaque(2);
    A(N(M('G'),70)&&N(M('Dr'),78),'rainure 3 supprimée : les cotes gardent 70 et 78, pas la rainure 4 ('+M('G')+', '+M('Dr')+')');
    A(perdue('G')&&perdue('Dr'),'rainure 3 supprimée : les 2 cotes sont « perdues » (orange)');
    return r;
  })()`,ctx);
  console.log('=== PLAN : les cotes suivent une vraie pièce ===');
  out.log.forEach(m=>console.log('  ✓ '+m));
  let ko=0;out.fails.forEach(m=>{ko++;console.log('  ✗ '+m);});
  if(process.argv.includes('-v'))console.log(out.info,out.hint);
  console.log(ko?'\n*** '+ko+' PROBLEME(S) ***':'\n*** TOUT PASSE ***');
  process.exit(ko?1:0);
})().catch(e=>{console.log(e);process.exit(1);});
