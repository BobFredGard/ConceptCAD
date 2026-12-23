// FAO — V1.35.12 : ONGLET FINITION UNIQUE (Fred, 22/12 : « Tous les onglets Finition doivent avoir le même
// visage » ; « faire une finition à l'aveugle en définissant le nb de passe et l'épaisseur par passe, fond et parois »).
//  1. même onglet, mêmes libellés, dans le Contour, le Trochoïdal, l'Ébauche 3D et la Poche adaptative ;
//  2. Contour : passes des parois (écarts et ordre), paliers, fond repris sur toute la bande ébauchée ;
//  3. Contour, autre fraise : mêmes cotes dans l'opération liée ; rapide dans le vide : fond de 0,1 gardé ;
//  4. Ébauche 3D : passes du fond puis des parois ; fond laissé jamais entamé ; fond seul ;
//  5. Poche adaptative neuve ; 6. Trochoïdal : fond en deux passes ; 7. réglages d'avant : inchangés.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};window.confirm=function(){return true;};',ctx);
  const r=vm.runInContext(`(function(){
    const P=[]; const A=(ok,m)=>P.push((ok?'OK   ':'ECHEC')+' : '+m);
    const mkBox=function(x0,x1,y0,y1,z0,z1){return {v:[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],t:[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[2,3,7],[2,7,6],[0,4,7],[0,7,3],[1,2,6],[1,6,5]]};};
    const merge=function(){const o={v:[],t:[]};for(let a=0;a<arguments.length;a++){const B=arguments[a],off=o.v.length;o.v=o.v.concat(B.v);o.t=o.t.concat(B.t.map(function(t){return [t[0]+off,t[1]+off,t[2]+off];}));}return o;};
    const BOSS=merge(mkBox(0,100,0,60,0,5),mkBox(30,70,20,40,5,20));
    const loopB=[[30,20],[70,20],[70,40],[30,40],[30,20]];
    // poche 20..80 x 15..45, fond 5, dessus 20
    const POCHE=merge(mkBox(0,100,0,60,0,5),mkBox(0,20,0,60,5,20),mkBox(80,100,0,60,5,20),mkBox(20,80,0,15,5,20),mkBox(20,80,45,60,5,20));
    const loopP=[[20,15],[80,15],[80,45],[20,45],[20,15]];
    const keepAM=faoActiveMesh;let M=BOSS;faoActiveMesh=function(){return {mesh:M,box:{x0:0,y0:0,x1:100,y1:60}};};
    try{
      const s=faoDefaultSetup();s.name='FIN';s.stock={x0:0,y0:0,z0:0,x1:100,y1:60,z1:20};
      s.tools=[{id:'T1',num:1,name:'D6',kind:'flat',d:6,cornerR:0,flutes:3,vc:250,fz:0.04},{id:'T2',num:2,name:'D4',kind:'flat',d:4,cornerR:0,flutes:3,vc:250,fz:0.03}];
      doc.fao={setups:[s],activeSetupId:s.id};
      const pose=function(op){s.ops=[op];faoSanitiseOps(s);return op;};
      const mv=function(op){op.stale=false;return faoOpMoves(op,s)||[];};
      const coupes=function(L){return L.filter(function(m){return !m.r&&!m.ent;});};
      const liee=function(op){return s.ops.find(function(o){return o.finDe===op.id;});};
      const all=function(root){const out=[];(function w(n){out.push(n);(n.children||[]).forEach(w);})(root);return out;};
      const r3=function(v){return Math.round(v*1000)/1000;};
      const texte=function(op){return all(faoOpCardElement(s,op,s.ops.indexOf(op))).map(function(n){return String(n.textContent||'');}).join('|');};
      const limite=function(l,side){return {mode:'chain',loop:l,closed:true,nEdges:4,tangent:true,side:side,extra:0};};
      const neuf=function(type,id,l,side){const o=faoOpDefaults(type);o.id=id;o.on=true;o.toolId='T1';if(l)o.limit=limite(l,side);o.ztop=20;o.zbot=5;return o;};
      // --- 1. même visage
      const vis=[['contour',loopB,'center'],['troch',loopP,'center'],['rough3d',null,null],['pocket',loopP,'in']].map(function(q){
        const op=pose(neuf(q[0],'v_'+q[0],q[1],q[2]));
        faoFinRegle(op,'murs',{on:true,n:2,tot:0.3});faoFinRegle(op,'fond',{on:true,n:1,tot:0.1});faoSanitiseOps(s);
        const c=faoFinCfg(op),t=texte(op);
        A(c.murs.on&&c.murs.n===2&&Math.abs(c.murs.tot-0.3)<1e-9&&c.fond.on&&c.fond.n===1&&Math.abs(c.fond.tot-0.1)<1e-9,q[0]+' : réglages relus ('+JSON.stringify(c)+')');
        const L=['Ébauche puis finition','Ébauche seule','Finition seule','Fraise de finition','Parois','passes de','l’ébauche laisse 0,3','Paliers en Z','Fond','passe de','l’ébauche laisse 0,1'];
        const mq=L.filter(function(x){return t.split('|').indexOf(x)<0;});
        A(!mq.length,q[0]+' : même onglet Finition (manque : '+mq.join(', ')+')');
        faoFinRegle(op,'murs',{on:false});faoFinRegle(op,'fond',{on:false});op.seul=op.seul;faoSanitiseOps(s);
        A(!faoFinCfg(op).murs.on&&!faoFinCfg(op).fond.on&&!liee(op),q[0]+' : tout décoché, plus de finition');
        return 1;
      });
      // --- 2. Contour, même fraise
      const c=pose(neuf('contour','c1',loopB,'center'));
      Object.assign(c,{ap:6,nR:3,ae:2,radial:0,axial:0,fin:0.3,finMurN:3,finPaliers:2,finFondEp:0.2,finFondN:2});faoSanitiseOps(s);
      const jeux=function(L,D){ // [z, écart à la paroi gauche] des traits qui longent x = 30, dans l'ordre
        const o=[];L.forEach(function(m,i){const p=L[i-1];if(m.r||m.ent||!p||Math.abs(m.x-p.x)>1e-6||Math.abs(m.y-p.y)<5||m.x>30)return;const k=r3(m.z)+'/'+r3(30-m.x-D/2);if(o[o.length-1]!==k)o.push(k);});return o;};
      const mc=mv(c),eb=mc.filter(function(m){return !m.fi;}),fi=mc.filter(function(m){return m.fi;});
      const jE=jeux(mc.map(function(m){return m.fi?{r:1,x:m.x,y:m.y,z:m.z}:m;}),6),jF=jeux(mc.map(function(m){return m.fi?m:{r:1,x:m.x,y:m.y,z:m.z};}),6);
      A(Math.abs(Math.min.apply(null,coupes(eb).map(function(m){return m.z;}))-5.2)<1e-6&&jE.every(function(k){return +k.split('/')[1]>=0.3-1e-6;}),'contour : l’ébauche laisse 0,3 aux parois et 0,2 au fond ('+jE.join(' ')+')');
      const murs=jF.slice(-6);
      A(murs.join(' ')==='12.5/0.2 5/0.2 12.5/0.1 5/0.1 12.5/0 5/0','contour : 3 passes des parois × 2 paliers ('+murs.join(' ')+')');
      const fond=jF.slice(0,-6);
      A(fond.some(function(k){return /^5\\.1\\//.test(k);})&&fond.some(function(k){return /^5\\//.test(k);})&&fond.every(function(k){return +k.split('/')[1]>=0.3-1e-6;}),'contour : le fond d’abord, en 2 passes, sans toucher la paroi ('+fond.join(' ')+')');
      const e5=fond.filter(function(k){return /^5\\//.test(k);}).map(function(k){return +k.split('/')[1];}),eMax=Math.max.apply(null,jE.map(function(k){return +k.split('/')[1];}));
      e5.sort(function(a,b){return a-b;});
      A(Math.abs(e5[0]-0.3)<1e-6&&Math.abs(e5[e5.length-1]-eMax)<1e-3&&e5.every(function(v,i){return !i||v-e5[i-1]<=0.6*6+1e-6;}),'contour : fond repris sur toute la largeur ébauchée ('+e5.join(' ')+' ; ébauche jusqu’à '+eMax+')');
      // --- 3. autre fraise
      c.finTool='T2';faoSanitiseOps(s);let f=liee(c);
      const jL=jeux(mv(f),4);
      A(jL.slice(-6).join(' ')==='12.5/0.2 5/0.2 12.5/0.1 5/0.1 12.5/0 5/0','contour, autre fraise : mêmes passes des parois ('+jL.slice(-6).join(' ')+')');
      const l5=jL.slice(0,-6).filter(function(k){return /^5\\//.test(k);}).map(function(k){return +k.split('/')[1];}).sort(function(a,b){return a-b;});
      A(l5[0]===0.3&&l5[l5.length-1]+4>=eMax+6-1e-3&&l5.every(function(v,i){return !i||v-l5[i-1]<=2.4+1e-6;}),'contour, autre fraise : toute la bande ébauchée au fond ('+l5.join(' ')+')');
      const tm=mv(c);A(!tm.some(function(m){return m.fi;})&&Math.abs(Math.min.apply(null,coupes(tm).map(function(m){return m.z;}))-5.2)<1e-6,'contour, autre fraise : l’ébauche s’arrête à 5,2');
      const k0=JSON.stringify(faoOpSig(c,s));c.finMurN=2;c.finPaliers=3;faoSanitiseOps(s);A(JSON.stringify(faoOpSig(c,s))===k0,'autre fraise : changer le nombre de passes ne périme pas l’ébauche');
      delete c.finTool;Object.assign(c,{fin:0.2});delete c.finMurN;delete c.finPaliers;c.finFondEp=0.1;delete c.finFondN;c.vide=true;faoSanitiseOps(s);
      const jV=jeux(mv(c),6);A(jV.indexOf('5/0.2')>=0&&jV[jV.length-1]==='5/0','rapide dans le vide : la passe de fond de 0,1 reste ('+jV.join(' ')+')');
      // --- 4. Ébauche 3D (poche)
      M=POCHE;
      const e=pose(neuf('rough3d','e1'));Object.assign(e,{ap:5,ae:3,radial:0.5,axial:0});faoSanitiseOps(s);
      const inP=function(m){return m.x>20&&m.x<80&&m.y>15&&m.y<45;};
      faoFinRegle(e,'murs',{on:true,n:2,tot:0.4});faoFinRegle(e,'fond',{on:true,n:2,tot:0.2});faoSanitiseOps(s);
      f=liee(e);let L=mv(f).filter(function(m){return !m.r&&!m.ent&&inP(m);});
      const ph=function(k){const q=L.filter(function(m){return m.fpp===k;});return {n:q.length,x:q.length?r3(Math.min.apply(null,q.map(function(m){return m.x;}))-23):null,z:q.length?r3(Math.min.apply(null,q.map(function(m){return m.z;}))):null,mid:q.some(function(m){return m.x>40&&m.x<60&&m.y>27&&m.y<33;})};};
      const R=['f1','f2','m1','m2'].map(ph),T=JSON.stringify(R);
      A(R.every(function(q){return q.n>0;}),'ébauche 3D : 2 passes du fond et 2 des parois ('+T+')');
      A(R[0].z===5.1&&R[1].z===5&&Math.abs(R[0].x-0.4)<0.02&&Math.abs(R[1].x-0.4)<0.02&&R[0].mid&&R[1].mid,'ébauche 3D : fond à 5,1 puis 5, 0,4 laissé aux parois');
      A(Math.abs(R[2].x-0.2)<0.02&&Math.abs(R[3].x)<0.02&&R[2].z===5&&!R[2].mid&&!R[3].mid,'ébauche 3D : parois à 0,2 puis à la cote');
      const mE=mv(e).filter(function(m){return !m.r&&!m.ent&&inP(m);});
      A(Math.abs(Math.min.apply(null,mE.map(function(m){return m.z;}))-5.2)<1e-6&&Math.min.apply(null,mE.map(function(m){return m.x;}))>=23.38,'ébauche 3D : l’ébauche laisse 0,4 et 0,2');
      A(R[2].n<60&&R[3].n<60,'ébauche 3D : pas de points en trop sur les droites ('+R[2].n+', '+R[3].n+')');
      faoFinRegle(e,'murs',{on:false});faoSanitiseOps(s);f=liee(e);L=mv(f).filter(function(m){return !m.r&&!m.ent&&inP(m);});
      A(L.length>0&&L.every(function(m){return m.fpp.charAt(0)==='f';})&&/ fond$| fond /.test(faoOpLabel(f)),'ébauche 3D : fond seul ('+faoOpLabel(f)+')');
      // --- 4 bis. V1.41.0 (Fred, 23/12) : décalage sans finition, et même valeur dans les deux onglets quand elle est active
      {
        const q=pose(neuf('rough3d','d1'));q.ap=5;q.ae=3;faoSanitiseOps(s);
        const champ=function(titre){return all(faoOpCardElement(s,q,s.ops.indexOf(q))).find(function(n){return n.tagName==='INPUT'&&String(n.title||'').indexOf(titre)===0;});};
        const mur=champ('Décalage sur les parois sans passe'),fo=champ('Décalage sur le fond sans passe');
        A(!!mur&&!!fo,'finition décochée : un décalage pour les parois, un pour le fond');
        mur.value='0.4';mur.onchange&&mur.onchange();champ('Décalage sur le fond sans passe').value;const f2=champ('Décalage sur le fond sans passe');f2.value='0.2';f2.onchange&&f2.onchange();
        A(q.radial===0.4&&q.axial===0.2&&!liee(q)&&!faoFinCfg(q).murs.on,'décalages saisis : '+q.radial+' et '+q.axial+', sans opération de finition');
        const mq=mv(q).filter(function(m){return !m.r&&!m.ent&&inP(m);});
        A(mq.length>0&&Math.abs(Math.min.apply(null,mq.map(function(m){return m.z;}))-5.2)<1e-6&&Math.min.apply(null,mq.map(function(m){return m.x;}))>=23.38,'ébauche : 0,4 laissé aux parois, 0,2 au fond');
        faoFinRegle(q,'murs',{on:true});faoSanitiseOps(s);
        A(faoFinCfg(q).murs.tot===0.4,'finition cochée : elle reprend le décalage (0,4)');
        const mm=champ('Même valeur que dans l');
        A(!!mm&&+String(mm.value).replace(',','.')===0.4,'onglet Matière : même valeur affichée ('+(mm&&mm.value)+')');
        mm.value='0.6';mm.onchange&&mm.onchange();
        A(q.radial===0.6&&faoFinCfg(q).murs.on&&faoFinCfg(q).murs.tot===0.6,'changée dans Matière : changée dans Finition');
        A(q.axial===0.2&&!faoFinCfg(q).fond.on,'fond non coché : son décalage reste');
      }
      // --- 5. Poche adaptative neuve : parois finies après l'ébauche, fond laissé (0,2) jamais entamé
      const p=pose(neuf('pocket','p1',loopP,'in'));p.ap=5;faoSanitiseOps(s);f=liee(p);
      A(!!f&&f.type==='pocket'&&f.toolId==='T1'&&s.ops.length===2,'poche neuve : finition liée, même fraise');
      L=mv(f).filter(function(m){return !m.r;});
      A(L.length>0&&Math.abs(Math.min.apply(null,L.map(function(m){return m.z;}))-5.2)<1e-6,'poche neuve : le tour des parois reste au-dessus du fond laissé ('+(L.length?r3(Math.min.apply(null,L.map(function(m){return m.z;}))):'rien')+')');
      A(Math.abs(Math.min.apply(null,L.filter(function(m){return !m.ent;}).map(function(m){return m.x;}))-23)<0.02,'poche neuve : parois à la cote');
      const g=faoPost(s).code.split('\\n').map(function(l){return l.replace(/^N\\d+\\s*/,'').trim();});
      A(g.filter(function(l){return l==='M1';}).length===1,'poche neuve : un M1 entre l’ébauche et la finition');
      p.toolId='T2';faoSanitiseOps(s);A(liee(p).toolId==='T2','même fraise : elle suit celle de l’ébauche');
      // --- 6. Trochoïdal : fond en deux passes, calcul direct
      {
        const box=function(x0,y0,z0,x1,y1,z1){return new occt.BRepPrimAPI_MakeBox_3(new occt.gp_Pnt_3(x0,y0,z0),new occt.gp_Pnt_3(x1,y1,z1)).Shape();};
        const cu=new occt.BRepAlgoAPI_Cut_3(box(0,0,0,100,60,20),box(20,15,5,80,45,21));cu.Build();
        const run=function(cfg){return faoGenTroch(POCHE,{toolD:8,secu:30,ztop:20,zbot:5,radial:0,axial:0,loop:loopP.slice(0,4),side:'center',extra:0,frame:null,shapes:[cu.Shape()],stockBox:{x0:0,y0:0,z0:0,x1:100,y1:60,z1:20},cfg:faoTrCfg(cfg,8,15)});};
        const t2=coupes(run({trFond:0.2,trFondN:2,trFinApres:true})),z=function(v){return t2.filter(function(m){return Math.abs(m.z-v)<1e-6;}).length;};
        A(z(5.2)>0&&z(5.1)>0&&z(5)>0,'trochoïdal : boucles à 5,2, fond à 5,1 puis 5 ('+[z(5.2),z(5.1),z(5)].join(' ')+')');
        const a=run({trFinApres:true}),i1=a.findIndex(function(m){return m.fi;}),der=a.reduce(function(q,m,i){return (m.arc&&m.arc.troch)?i:q;},-1);
        A(i1>der&&der>0,'trochoïdal neuf : la finition vient après toutes les boucles');
      }
      // --- 7. réglages d'avant : gardés tels quels tant qu'on n'y touche pas
      const v={id:'old',on:true,toolId:'T1',type:'rough3d',ztop:20,zbot:5,ap:5,ae:3,radial:0.3,axial:0.2,finitParois:true,finitN:2,finitProf:2,finitFond:true};
      pose(v);const cv=faoFinCfg(v);
      A(s.ops.length===1&&cv.vieux&&cv.murs.n===2&&cv.pal===2&&cv.fond.on&&/version d’avant/.test(texte(v)),'réglage d’avant : gardé, et signalé dans l’onglet');
      faoFinRegle(v,'fond',{tot:0.1});faoSanitiseOps(s);
      A(v.finMeme&&v.finMurN===2&&v.finPaliers===2&&v.axial===0.1&&!('finitParois' in v)&&!('finitFond' in v)&&!!liee(v),'réglage d’avant modifié : même nombre de passes, opération liée');
    }catch(err){A(false,'exception '+(err&&err.stack||err));}finally{faoActiveMesh=keepAM;}
    return P.join('\\n');
  })()`,ctx);
  console.log(r);
  const ko=(r.match(/ECHEC/g)||[]).length;
  console.log(ko?'ECHECS : '+ko:'TOUT EST CONFORME');
  process.exit(ko?1:0);
})().catch(e=>{console.log('FATAL',e&&e.stack||e);process.exit(1);});
