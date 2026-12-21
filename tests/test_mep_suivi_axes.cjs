// V1.8.17 — Fred, 16/12 : « Toujours des cotes qui perdent leurs refs après mise à jour 3D ! »
// Vraie pièce (noyau), vue de côté : une cote entre deux TRAITS D'AXE retrouvait ses axes sans y ramener ses
// points ; un axe vu de côté n'avait pas d'identité (le plus proche était pris) ; une cotation de perçage posée
// un peu à côté de son trait ne suivait rien ; un rayon dont l'arrondi a disparu lisait un autre trait.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;require('./noyau.cjs').brancherFichiers(sandbox,ctx);
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};window.confirm=function(){return true;};showAll=function(){};',ctx);
  const out=await vm.runInContext(`(async()=>{
    const r={fails:[],log:[]};const A=(c,m)=>{(c?r.log:r.fails).push(m);};
    window.__mepSync=true;
    // plaque W × 60 × E, 2 perçages Ø8 en x1, x2 (y = 30) ; 2 cercles extrudés Ø6 en c1, c2 (y = 45), sans fonction Perçage
    const P={W:200,E:20,x1:40,x2:80,c1:120,c2:150,d:8,coin:true};
    const poly=(id,pts,circ)=>{const sk={id,name:id,plane:'XY',origin:[0,0,0],points:{},entities:[],constraints:[],dims:[],visible:false};
      const n=i=>pts[i%pts.length][2]; // chaque côté garde son nom quand un autre disparaît
      pts.forEach((p,i)=>sk.points[id+'p'+n(i)]={x:p[0],y:p[1]});
      pts.forEach((p,i)=>sk.entities.push({id:id+'e'+n(i),t:'line',p1:id+'p'+n(i),p2:id+'p'+n(i+1)}));
      (circ||[]).forEach((c,i)=>{sk.points[id+'c'+i]={x:c[0],y:c[1]};sk.entities.push({id:id+'k'+i,t:'circle',pc:id+'c'+i,r:c[2]});});
      return sk;};
    const trous=(id,x)=>({id,name:id,plane:'XY',origin:[0,0,P.E],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:{h:{x,y:30}},
      entities:[{id:id+'e',t:'cpoint',p:'h',hole:true}],constraints:[],dims:[],seq:30,visible:false});
    let H1=null,H2=null;
    const faire=()=>{
      doc.cgeo=[];doc.bodies=[];delete doc.activeBody;
      const coin=[[0,0,'bas'],[P.W,0,'droite']].concat(P.coin?[[P.W,55,'pan'],[P.W-5,60,'haut']]:[[P.W,60,'haut']],[[0,60,'gauche']]);
      doc.sketches=[poly('s1',coin),trous('t1',P.x1),trous('t2',P.x2),poly('s2',[],[[P.c1,45,3]]),poly('s3',[],[[P.c2,45,3]])];
      doc.features=[{id:'f1',type:'extrude',name:'E1',sketchId:'s1',op:'add',distance:P.E,visible:true}];
      if(!H1){markDirty();rebuild();askHole('t1');H1=doc.features.pop();askHole('t2');H2=doc.features.pop();}
      [H1,H2].forEach(h=>{Object.assign(h,{d:P.d,end:'through',kind:'simple',thread:null});doc.features.push(h);});
      ['s2','s3'].forEach((s,i)=>doc.features.push({id:'f5'+i,type:'extrude',name:'C'+i,sketchId:s,op:'cut',distance:200,mid:true,visible:true}));
      markDirty();rebuild();
    };
    faire();
    mepSetActive(true);
    const T=window.__mepTest,sh=T.sheet();sh.views.length=0;sh.dims.length=0;
    const v=mepAddViewStd('front');Object.assign(v,{scale:1,mode:'dash',autoAxes:true,axes:[]});
    const w=mepAddViewStd('top');Object.assign(w,{scale:1,axes:[]});
    T.geoClear();
    const els=()=>T.geo(v).els;
    const axe=x=>T.axisLines(v).find(p=>p.t==='L'&&Math.abs(p.x1-x)<1e-4&&Math.abs(p.x2-x)<1e-4);
    const paroi=x=>els().findIndex(e=>e.t==='L'&&Math.abs(e.x1-x)<1e-4&&Math.abs(e.x2-x)<1e-4);
    A([40,80,120,150].every(x=>axe(x)),'4 axes vus de côté');
    A(paroi(36)>=0,'paroi du perçage 1 (trait caché)');
    if(r.fails.length)return r;
    const D=(id,o)=>{const d=Object.assign({id,vid:v.id,vid2:null,off:8,tol:null},o);sh.dims.push(d);return d;};
    // cote posée comme à la souris : 2 entités choisies (l'axe, puis l'autre axe ou une arête)
    const deux=(id,e1,e2)=>{T.setEntSel([{vid:v.id,i:e1,lx:0,ly:-P.E/2},{vid:v.id,i:e2,lx:0,ly:-P.E/2}].map(s=>{delete s.lx;delete s.ly;return s;}));
      const d=T.dimDraftFromSel();T.setEntSel([]);delete d.__ghost;delete d.__sel;delete d.__orientLock;return D(id,d);};
    const ax=x=>'ax:'+axe(x).ak;
    deux('E',ax(40),ax(80));      // entraxe de 2 perçages
    deux('C',ax(120),ax(150));    // entraxe de 2 cercles extrudés
    deux('B',ax(40),paroi(0));    // axe ↔ bord
    deux('M',ax(80),ax(120));
    // cotation de perçage : la pointe est à 1 mm de la paroi (posée à main levée), aucune forme gardée
    D('H',{kind:'hole',a:{x:37,y:-P.E/2,hint:{t:'seg',i:paroi(36)}},b:{x:20,y:20},holeFid:H1.id});
    const M=id=>T.dimMeasure(sh.dims.find(d=>d.id===id)),N=(a,b)=>Math.abs(a-b)<1e-4;
    const pt=(id,k)=>sh.dims.find(d=>d.id===id)[k];
    r.hint=JSON.stringify(pt('E','a'));
    const voir=t=>{
      const at={E:Math.abs(P.x2-P.x1),C:Math.abs(P.c2-P.c1),B:P.x1,M:Math.abs(P.c1-P.x2)},ko=[];
      Object.keys(at).forEach(k=>{const m=M(k);if(!N(m,at[k]))ko.push(k+' = '+(+m).toFixed(3)+' au lieu de '+at[k]);});
      [['E','a',P.x1],['E','b',P.x2],['C','a',P.c1],['C','b',P.c2],['M','a',P.x2],['M','b',P.c1]].forEach(q=>{const p=pt(q[0],q[1]);if(!N(p.x,q[2]))ko.push(q[0]+'.'+q[1]+' en x = '+(+p.x).toFixed(3)+' au lieu de '+q[2]);});
      M('H');const h=pt('H','a').x;if(!N(Math.abs(h-P.x1),P.d/2))ko.push('pointe du perçage en x = '+h.toFixed(3)+', axe '+P.x1+' ± '+P.d/2);
      A(!ko.length,t+(ko.length?' : '+ko.join(', '):''));
    };
    const change=(t,o)=>{Object.assign(P,o);faire();T.geoClear();voir(t);};
    voir('au départ');
    change('les 2 perçages avancent de 2 mm (même écart)',{x1:42,x2:82});
    change('les 2 perçages avancent de 40 : le 1er prend la place du 2e',{x1:82,x2:122,c1:160,c2:190});
    change('les cercles extrudés avancent de 30 : le 1er prend la place du 2e',{W:260,c1:190,c2:220});
    change('écarts changés, épaisseur 20 → 35, Ø 8 → 12',{x1:30,x2:100,c1:150,c2:240,E:35,d:12});
    // document enregistré puis rouvert, et pièce changée entre-temps
    sh.dims=JSON.parse(JSON.stringify(sh.dims));
    change('rouvert, retour au départ',{W:200,E:20,x1:40,x2:80,c1:120,c2:150,d:8});
    // plan enregistré par une version d'avant : clé de l'axe à jour, points restés à l'ancienne place
    ['E','C','M'].forEach(id=>['a','b'].forEach(k=>{const p=pt(id,k);p.x-=2;Object.keys(p.hint).forEach(q=>{if(q!=='t'&&q!=='i')delete p.hint[q];});}));
    sh.dims=JSON.parse(JSON.stringify(sh.dims));
    voir('plan d’avant la correction : les points reviennent sur les axes');
    // intersection de 2 traits (axe du perçage 1 × dessous) : l'axe est retrouvé par son identité
    const sol=()=>els().findIndex(e=>e.t==='L'&&Math.abs(e.y1-e.y2)<1e-6&&Math.abs(e.y1)<1e-6);
    const en=e=>({t:'L',x1:e.x1,y1:e.y1,x2:e.x2,y2:e.y2,k:e.k,ak:e.ak});
    D('I',{kind:'dist',orient:'h',a:{x:40,y:0,hint:{t:'int',e:[en(axe(40)),en(els()[sol()])]}},b:{x:80,y:0,hint:{t:'int',e:[en(axe(80)),en(els()[sol()])]}}});
    M('I');Object.assign(P,{x1:80,x2:130,c1:160,c2:185});faire();T.geoClear();
    A(N(M('I'),50)&&N(pt('I','a').x,80),'intersections axe × arête, perçage 1 venu à la place du 2 : '+M('I')+' (attendu 50), x = '+pt('I','a').x);
    voir('même changement, les autres cotes');
    // rayon : l'arrondi disparaît de la pièce → dernière valeur connue, jamais celle d'un autre trait
    const eg=T.geo(w).els.findIndex(e=>e.t==='L'&&Math.abs(Math.hypot(e.x2-e.x1,e.y2-e.y1)-Math.hypot(5,5))<1e-4);
    A(eg>=0,'pan coupé trouvé (vue de dessus)');
    if(eg>=0){const e=T.geo(w).els[eg];
      const d=D('L',{kind:'len',vid:w.id,a:{x:e.x1,y:e.y1,hint:{t:'seg',i:eg}},b:{x:e.x2,y:e.y2}});M('L');
      const l0=M('L');P.coin=false;faire();T.geoClear();const l1=M('L');
      A(N(l0,Math.hypot(5,5))&&N(l1,l0),'arête disparue : la cote garde sa dernière valeur ('+l0.toFixed(3)+' → '+l1.toFixed(3)+')');
      A(T.dimLost&&T.dimLost(d)===true,'et elle est signalée comme perdue');
      A(T.dimLost&&!T.dimLost(sh.dims.find(x=>x.id==='E')),'les cotes suivies ne sont pas signalées');
      P.coin=true;faire();T.geoClear();const l2=M('L');
      A(N(l2,l0)&&T.dimLost&&!T.dimLost(d),'arête revenue : la cote la retrouve ('+l2.toFixed(3)+')');
    }
    // V1.8.19 (Fred : « réattribuer les arêtes perdues des cotes », en glissant le bout) : pan coupé retiré, la
    // longueur perdue est glissée sur le bord du haut ; puis le bout d'une distance passe d'un bord à l'autre
    {const d=sh.dims.find(x=>x.id==='L');
     if(d&&T.gripStart){
      P.coin=false;faire();T.geoClear();M('L');
      const Q=(v0,x,y,k)=>({x:v0.x+x*v0.scale,y:v0.y+y*v0.scale,px:k,py:k});
      T.selDim('L');const g=T.dimGrips(d);
      A(g.length===1&&g[0].lost,'longueur perdue : une pastille orange sur son bout');
      const h0=JSON.stringify(d),gp={x:g[0].x,y:g[0].y,px:0,py:0};
      T.gripStart(gp);T.gripMove(Q(w,P.W/2,-200,40));T.gripUp();
      A(JSON.stringify(d)===h0,'lâchée dans le vide : la cote ne change pas');
      T.selDim('L');T.gripStart(gp);T.gripMove(Q(w,P.W/2,-60,40));T.gripUp();M('L');
      A(N(M('L'),P.W)&&!T.dimLost(d),'glissée sur le bord du haut : longueur '+M('L').toFixed(3)+' (attendu '+P.W+'), plus perdue');
      P.W=230;faire();T.geoClear();M('L');
      A(N(M('L'),230),'et elle le suit ensuite (plaque 200 → 230 : '+M('L').toFixed(3)+')');
      P.W=200;faire();T.geoClear();
     }else A(false,'pastilles des cotes : absentes');
    }
    if(T.dimGrips){const d=sh.dims.find(x=>x.id==='B');T.geoClear();M('B');
     T.selDim('B');const g=T.dimGrips(d),gb=g.find(x=>x.end==='b');
     A(!!gb,'distance : pastille sur ses 2 bouts ('+g.length+')');
     if(gb){const m0=M('B');
      T.gripStart({x:gb.x,y:gb.y,px:0,py:0});T.gripMove({x:v.x+P.W*v.scale,y:v.y+(-P.E/2)*v.scale,px:40,py:40});T.gripUp();
      const m1=M('B');
      A(N(m1,Math.abs(P.W-P.x1))&&N(d.b.x,P.W),'bout glissé du bord gauche au bord droit : '+m0.toFixed(3)+' → '+m1.toFixed(3)+' (attendu '+Math.abs(P.W-P.x1)+')');
      P.x1=50;faire();T.geoClear();M('B');
      A(N(M('B'),P.W-50),'et elle suit ensuite le perçage et ce bord : '+M('B').toFixed(3));
      P.x1=40;faire();T.geoClear();}
    }
    // vue de dessus : cotation du perçage 1 sur son cercle, rayon d'un cercle extrudé ; ils bougent de plus que leur rayon
    Object.assign(P,{x1:40,x2:80,c1:120,c2:150});faire();T.geoClear();
    const cer=(x,y,r)=>T.geo(w).els.findIndex(e=>e.t==='C'&&Math.abs(e.cx-x)<1e-4&&Math.abs(e.cy-y)<1e-4&&Math.abs(e.r-r)<1e-4);
    const kt=cer(40,-30,P.d/2),kc=cer(120,-45,3);
    A(kt>=0&&kc>=0,'cercles du perçage 1 et du cercle extrudé (vue de dessus) '+(kt<0||kc<0?T.geo(w).els.filter(e=>e.t!=='L').map(e=>e.t+' '+e.cx.toFixed(1)+','+e.cy.toFixed(1)+' r'+e.r).join(' ; '):''));
    if(kt>=0&&kc>=0){
      const dt=D('HT',{vid:w.id,kind:'hole',a:{x:40,y:-30,hint:{t:'ctr',i:kt}},b:{x:20,y:80},holeFid:H1.id});
      const dr=D('R',{vid:w.id,kind:'rad',a:{x:120,y:-45,hint:{t:'ctr',i:kc}},b:{x:130,y:80}});
      M('HT');M('R');Object.assign(P,{x1:55,c1:124});faire();T.geoClear();M('HT');M('R');
      A(N(dt.a.x,55)&&N(dt.a.y,-30)&&T.dimLost&&!T.dimLost(dt),'cotation du perçage : suit son trou déplacé de 15 mm ('+dt.a.x+')');
      A(N(dr.a.x,124)&&N(M('R'),3)&&T.dimLost&&!T.dimLost(dr),'rayon : suit le seul cercle de même rayon tout près ('+dr.a.x+')');
    }
    // V1.8.20 (Fred, MERLIN-43-004 : « il ne garde pas si la cote est horizontale ou verticale ») : cote entre
    // deux droites parallèles posée « alignée » ; un bout glissé le long de son trait la penchait (10 H7 → 10,29)
    {const P0=paroi(0),PW=paroi(P.W);
     const n=deux('PAR',P0,PW);
     A(n.orient==='h'&&n.par,'2 traits verticaux : cote horizontale d’office ('+n.orient+')');
     // plan enregistré avant : alignée, un bout qui a glissé sur son trait
     const y0=-P.E/2;
     const L=D('PAR2',{kind:'dist',orient:'a',a:{x:0,y:y0,hint:{t:'seg',i:P0}},b:{x:P.W,y:y0+5,hint:{t:'seg',i:PW}}});
     const m=M('PAR2');
     A(N(m,P.W)&&L.orient==='h','ancienne cote alignée penchée : redevient horizontale, '+m.toFixed(3)+' (attendu '+P.W+')');
     // coin à coin, en diagonale : n'est pas touchée
     const e0=els()[P0],eW=els()[PW];
     const Dg=D('DIAG',{kind:'dist',orient:'a',a:{x:e0.x1,y:e0.y1,hint:{t:'seg',i:P0}},b:{x:eW.x2,y:eW.y2,hint:{t:'seg',i:PW}}});
     const dg=M('DIAG'),att=Math.hypot(eW.x2-e0.x1,eW.y2-e0.y1);
     A(N(dg,att)&&Dg.orient==='a','cote coin à coin en diagonale gardée : '+dg.toFixed(3)+' (attendu '+att.toFixed(3)+')');
    }
    // V1.35.1 : glisser un bout puis le lâcher dans le vide ne change RIEN. Cote oblique, un bout sur l'axe du
    // perçage 1, l'autre à un coin de la plaque ; le bout glissé survole l'axe du perçage 2 (parallèle) : l'aperçu
    // en faisait une cote horizontale (orient, par, décalage) et elle le restait, valeur changée, sans étape d'annulation.
    if(T.gripStart){
      T.geoClear();
      const so=sol(),e=els()[so],xc=Math.max(e.x1,e.x2),y0=-P.E/2;
      const d=D('OBL',{kind:'dist',orient:'a',a:{x:P.x1,y:y0,hint:{t:'seg',i:ax(P.x1)}},b:{x:xc,y:0,hint:{t:'seg',i:so}}});
      const m0=M('OBL');T.selDim('OBL');
      const gb=T.dimGrips(d).find(x=>x.end==='b'),h0=JSON.stringify(d);
      A(!!gb&&N(m0,Math.hypot(xc-P.x1,y0))&&d.orient==='a'&&!d.par,'cote oblique, axe du perçage 1 → coin de la plaque : '+m0.toFixed(3));
      if(gb){
        const S=(x,y,k)=>({x:v.x+x*v.scale,y:v.y+y*v.scale,px:k,py:k});
        T.gripStart({x:gb.x,y:gb.y,px:0,py:0});T.gripMove(S(P.x2,y0+3,40));
        A(d.orient==='h'&&!!d.par,'aperçu au-dessus de l’axe du perçage 2 : cote horizontale entre les deux axes ('+d.orient+')');
        T.gripMove(S(P.W/2,-200,80));T.gripUp();
        const h1=JSON.stringify(d);
        A(h1===h0,'bout lâché dans le vide : la cote est exactement comme avant'+(h1===h0?'':' — '+h1+' au lieu de '+h0));
        A(N(M('OBL'),m0),'bout lâché dans le vide : même valeur ('+M('OBL').toFixed(3)+', avant '+m0.toFixed(3)+')');
      }
    }
    return r;
  })()`,ctx);
  console.log('=== PLAN : les cotes posées sur des traits d’axe suivent la pièce ===');
  out.log.forEach(m=>console.log('  ✓ '+m));
  let ko=0;out.fails.forEach(m=>{ko++;console.log('  ✗ '+m);});
  if(process.argv.includes('-v'))console.log(out.hint);
  console.log(ko?'\n*** '+ko+' PROBLEME(S) ***':'\n*** TOUT PASSE ***');
  process.exit(ko?1:0);
})().catch(e=>{console.log(e);process.exit(1);});
