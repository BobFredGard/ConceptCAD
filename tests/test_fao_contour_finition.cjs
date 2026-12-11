// FAO — CONTOUR : ONGLET FINITION (passe de finition et sa fraise).
//  1. case cochée, même fraise : surépaisseur enlevée en fin d'opération (comme avant) ;
//  2. autre fraise : l'ébauche laisse 0,2 ; l'opération liée, juste après, fait un tour au fond, à la cote ;
//  3. programme : T1 puis T2 ; 4. flèches haut / bas : la paire reste ensemble ; 5. fiche ; case décochée
//     ou même fraise : la liée est retirée ; 6. formule sur la surépaisseur : pas reprise par la liée.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const r=vm.runInContext(`(function(){
    const P=[]; const A=(ok,m)=>P.push((ok?'OK   ':'ECHEC')+' : '+m);
    const mkBox=function(x0,x1,y0,y1,z0,z1){return {v:[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],t:[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[2,3,7],[2,7,6],[0,4,7],[0,7,3],[1,2,6],[1,6,5]]};};
    const merge=function(){const o={v:[],t:[]};for(let a=0;a<arguments.length;a++){const B=arguments[a],off=o.v.length;o.v=o.v.concat(B.v);o.t=o.t.concat(B.t.map(function(t){return [t[0]+off,t[1]+off,t[2]+off];}));}return o;};
    // bossage 30..70 x 20..40, fond 5, dessus 20
    const BOSS=merge(mkBox(0,100,0,60,0,5),mkBox(30,70,20,40,5,20));
    const loopB=[[30,20],[70,20],[70,40],[30,40],[30,20]];
    const keepAM=faoActiveMesh;faoActiveMesh=function(){return {mesh:BOSS,box:{x0:0,y0:0,x1:100,y1:60}};};
    const arr=[];BOSS.t.forEach(function(t){t.forEach(function(k){arr.push(BOSS.v[k][0],BOSS.v[k][1],BOSS.v[k][2]);});});
    bodies.length=0;
    bodies.push({id:'b1',kind:'import',visible:true,mesh:{visible:true,matrixWorld:null,geometry:{attributes:{position:{array:Float32Array.from(arr),count:arr.length/3}},index:null}}});
    try{
      const s=faoDefaultSetup();s.name='FIN';
      s.stock={x0:0,y0:0,z0:0,x1:100,y1:60,z1:20};
      s.tools=[{id:'T1',num:1,name:'D6',kind:'flat',d:6,cornerR:0,flutes:3,vc:250,fz:0.04},
               {id:'T2',num:2,name:'D4',kind:'flat',d:4,cornerR:0,flutes:3,vc:250,fz:0.03}];
      const c=faoOpDefaults('contour');c.id='c1';c.on=true;c.toolId='T1';
      c.limit={mode:'chain',loop:loopB,closed:true,nEdges:4,tangent:true,side:'center',extra:0};
      c.ztop=20;c.zbot=5;c.ap=6;c.nR=1;c.fin=0;c.radial=0;c.axial=0;
      const z={id:'z1',on:true,toolId:'T1',type:'facing',z:20,ae:4,radial:0,axial:0};
      s.ops=[c,z];doc.fao={setups:[s],activeSetupId:s.id};faoSanitiseOps(s);
      const all=function(root){const out=[];(function w(n){out.push(n);(n.children||[]).forEach(w);})(root);return out;};
      // une opération modifiée montre son ancien parcours tant qu’elle n’est pas régénérée : drapeau levé
      const coupes=function(op){op.stale=false;return faoOpMoves(op,s).filter(function(m){return !m.r&&!m.ent;});};
      // distance de la paroi gauche (x = 30) au flanc de la fraise, au droit du milieu de la paroi
      const jeu=function(op,D,zz){let b=1/0;coupes(op).forEach(function(m){if(m.x<30&&m.y>=20&&m.y<=40&&(zz==null||Math.abs(m.z-zz)<1e-6))b=Math.min(b,30-m.x-D/2);});return b;};
      const cotes=function(op){const o={};coupes(op).forEach(function(m){o[m.z.toFixed(2)]=1;});return Object.keys(o);};
      const fiche=function(op){return faoOpCardElement(s,op,s.ops.indexOf(op));};
      const cas=function(){return all(fiche(c)).find(function(n){return n.tagName==='INPUT'&&n.type==='checkbox'&&/Passe de finition/.test(n.title||'');});};
      const sel=function(){return all(fiche(c)).find(function(n){return /select/i.test(n.tagName||'')&&/Fraise de finition/.test(n.title||'');});};
      // --- 1. case et même fraise
      let k=cas();A(!!k&&!k.checked&&!sel(),'sans finition : case décochée, pas de choix de fraise');
      k.checked=true;k.onchange();
      A(c.fin===0.2&&s.ops.length===2,'case cochée : surépaisseur 0,2, pas d’opération en plus');
      A(Math.abs(jeu(c,6,5))<0.01,'même fraise : paroi à la cote au fond ('+jeu(c,6,5).toFixed(3)+')');
      const k1=faoOpMovesKey(c,s);
      // --- 2. autre fraise
      const q=sel();A(!!q&&q.value==='','choix de la fraise : « Même fraise » par défaut');
      q.value='T2';q.onchange();
      const f=s.ops[1];
      A(s.ops.length===3&&f.finDe==='c1'&&f.type==='contour'&&f.toolId==='T2'&&s.ops[2]===z,'fraise T2 : opération liée juste après');
      A(faoOpMovesKey(c,s)!==k1,'choisir la fraise met l’ébauche à régénérer');
      A(Math.abs(jeu(c,6)-0.2)<0.01,'ébauche : laisse 0,2 ('+jeu(c,6).toFixed(3)+')');
      A(Math.abs(jeu(f,4)-0)<0.01,'finition : paroi à la cote ('+jeu(f,4).toFixed(3)+')');
      A(cotes(f).length===1&&cotes(f)[0]==='5.00','finition : un seul tour, au fond ('+cotes(f).join(' ')+')');
      A(cotes(c).length>1,'ébauche : en plusieurs niveaux ('+cotes(c).join(' ')+')');
      // --- 3. programme
      const g=faoPost(s).code,i1=g.indexOf('T1 D1'),i2=g.indexOf('T2 D1'),iF=g.indexOf('Finition du contour');
      A(i1>=0&&i2>i1&&iF>0&&faoToolChanges(faoOpsSeq(s).slice(0,2),s)===2,'programme : T1 puis T2, finition annoncée');
      // --- 4. flèches
      const fl=function(op,t){all(fiche(op)).find(function(n){return n.textContent===t&&typeof n.onclick==='function';}).onclick();faoSanitiseOps(s);};
      const ordre=function(){return s.ops.map(function(o){return o.finDe?'f':o.id;}).join(' ');};
      fl(c,'↓');A(ordre()==='z1 c1 f','contour descendu : la finition suit ('+ordre()+')');
      fl(c,'↑');A(ordre()==='c1 f z1','contour remonté ('+ordre()+')');
      fl(z,'↑');A(ordre()==='z1 c1 f','l’opération suivante passe par-dessus les deux ('+ordre()+')');
      fl(z,'↓');A(ordre()==='c1 f z1','et redescend ('+ordre()+')');
      // --- 6. formule sur la surépaisseur
      c.expr={fin:'a+0.1'};faoSanitiseOps(s);
      A(!(f.expr&&f.expr.fin)&&f.fin===0,'formule de la surépaisseur : pas reprise par la finition');delete c.expr;
      // réglages suivis, fiche courte
      c.zbot=6;faoSanitiseOps(s);A(f.zbot===6&&f.nR===1&&f.fin===0,'le Bas du contour est suivi');c.zbot=5;
      const t=all(fiche(f)).map(function(n){return String(n.textContent||'');}).join('|');
      A(/Finition du contour/.test(t)&&!/Côté et sens/.test(t),'fiche de la finition : courte');
      // --- 5. retraits
      c.finTool='T1';faoSanitiseOps(s);A(s.ops.length===2&&!c.finTool,'même fraise choisie : la liée disparaît');
      c.finTool='T2';faoSanitiseOps(s);A(s.ops.length===3,'remise');
      k=cas();k.checked=false;k.onchange();
      A(c.fin===0&&s.ops.length===2&&!s.ops.some(function(o){return o.finDe;}),'case décochée : la liée est retirée');
      k=cas();k.checked=true;k.onchange();faoSanitiseOps(s);
      A(s.ops.length===3,'recochée : la fraise choisie est retrouvée');
      s.ops.splice(0,1);faoSanitiseOps(s);A(s.ops.length===1&&s.ops[0]===z,'contour supprimé : sa finition aussi');
    }finally{faoActiveMesh=keepAM;}
    return P.join('\\n');
  })()`,ctx);
  console.log(r);
  const ko=(r.match(/ECHEC/g)||[]).length;
  console.log(ko?'ECHECS : '+ko:'TOUT EST CONFORME');
  process.exit(ko?1:0);
})().catch(e=>{console.log('FATAL',e&&e.stack||e);process.exit(1);});
