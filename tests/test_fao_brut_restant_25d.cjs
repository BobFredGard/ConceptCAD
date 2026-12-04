// V1.5.14 : BRUT RESTANT du surfaçage, de la poche, du contour et du chanfrein.
// Demande de Fred (04/12) : « Le brut restant est important dans pas mal d'opérations » ;
// « Toutes les quatre ». Le parcours est calculé normalement, puis seules les passes qui
// enlèvent encore de la matière laissée par les opérations précédentes sont gardées.
// Pièce : bloc 100×80, dessus z 15 ; brut jusqu'à z 20.
//  1. surfaçage z 18 puis surfaçage z 19 « brut restant » : plus rien à couper ;
//     surfaçage z 17 « brut restant » : toutes les passes gardées ;
//  2. poche x 10..50 puis poche x 10..90 « brut restant » : aucune coupe dans la partie déjà
//     vidée, la partie neuve est vidée ;
//  3. même contour deux fois : le second, « brut restant », ne coupe plus ;
//  4. clé : modifier une opération précédente change la clé ; sans la case, clé inchangée ;
//  5. fraise à chanfreiner : enveloppe de pointe (cône) ; défauts, nettoyage, fiche.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const r=vm.runInContext(`(function(){
    const P=[]; const A=(ok,m)=>P.push((ok?'OK   ':'ECHEC')+' : '+m);
    const V=[[0,0,0],[100,0,0],[100,80,0],[0,80,0],[0,0,15],[100,0,15],[100,80,15],[0,80,15]];
    const T=[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[1,2,6],[1,6,5],[2,3,7],[2,7,6],[3,0,4],[3,4,7]];
    const arr=[];T.forEach(function(t){t.forEach(function(k){arr.push(V[k][0],V[k][1],V[k][2]);});});
    bodies.length=0;
    bodies.push({id:'b1',kind:'import',visible:true,mesh:{visible:true,matrixWorld:null,geometry:{attributes:{position:{array:Float32Array.from(arr),count:arr.length/3}},index:null}}});
    const s=faoDefaultSetup(); s.name='REPRISE 2D';
    s.stock={x0:0,y0:0,z0:0,x1:100,y1:80,z1:20};
    s.tools=[{id:'T1',num:1,name:'D10',kind:'flat',d:10,cornerR:0,flutes:3,vc:250,fz:0.06},
             {id:'T3',num:3,name:'Surfaçage D50',kind:'flat',d:50,cornerR:0,flutes:5,vc:250,fz:0.1},
             {id:'T4',num:4,name:'Chanfrein',kind:'chamfer',d:10,dt:0,angle:90,flutes:2,vc:100,fz:0.03}];
    doc.fao={setups:[s],activeSetupId:s.id};
    const cutLen=function(mv,f){let L=0;for(let i=1;i<mv.length;i++){const a=mv[i-1],b=mv[i];if(b.r||a.r)continue;if(f&&!f(a,b))continue;L+=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z);}return L;};
    const run=function(ops,i){s.ops=ops;faoSanitiseOps(s);try{faoMovesReset();}catch(e){}return faoOpMoves(s.ops[i],s)||[];};
    // ---- 1. surfaçage
    const fc=function(id,z,extra){return Object.assign({id:id,on:true,toolId:'T3',type:'facing',z:z,ae:30,np:0,npz:0},extra||{});};
    const mF0=run([fc('f1',18),fc('f2',19)],1);
    const mF1=run([fc('f1',18),fc('f2',19,{brut:'restant'})],1);
    const mF2=run([fc('f1',18),fc('f3',17,{brut:'restant'})],1);
    const mF3=run([fc('f1',18),fc('f3',17)],1);
    P.push('  · surfaçage : z19 seul '+cutLen(mF0).toFixed(0)+' mm, z19 brut restant '+cutLen(mF1).toFixed(0)+' mm ; z17 '+cutLen(mF3).toFixed(0)+' / '+cutLen(mF2).toFixed(0)+' mm');
    A(faoRestOn({type:'facing',brut:'restant'})&&cutLen(mF0)>100,'surfaçage : case brut restant prise, parcours de référence non vide');
    A(cutLen(mF1)<1,'surfaçage z19 après z18 : plus rien à couper ('+cutLen(mF1).toFixed(1)+' mm)');
    A(Math.abs(cutLen(mF2)-cutLen(mF3))<0.02*cutLen(mF3),'surfaçage z17 après z18 : toutes les passes gardées');
    // ---- 2. poche rectangle
    const pk=function(id,x1,extra){return Object.assign({id:id,on:true,toolId:'T1',type:'pocket',x0:10,y0:10,x1:x1,y1:70,ztop:15,zbot:10,ap:5,ae:5,radial:0,axial:0},extra||{});};
    const mP0=run([pk('p1',50),pk('p2',90)],1);
    const mP1=run([pk('p1',50),pk('p2',90,{brut:'restant'})],1);
    const old=cutLen(mP1,function(a,b){return a.z<14.9&&b.z<14.9&&Math.max(a.x,b.x)<40;});
    const neu=cutLen(mP1,function(a,b){return a.z<14.9&&Math.min(a.x,b.x)>56;});
    const neu0=cutLen(mP0,function(a,b){return a.z<14.9&&Math.min(a.x,b.x)>56;});
    P.push('  · poche : '+cutLen(mP0).toFixed(0)+' → '+cutLen(mP1).toFixed(0)+' mm ; partie vidée '+old.toFixed(1)+' mm ; partie neuve '+neu.toFixed(0)+' / '+neu0.toFixed(0)+' mm');
    A(old<1,'poche : aucune coupe dans la partie déjà vidée ('+old.toFixed(1)+' mm)');
    A(neu>0.95*neu0,'poche : la partie neuve est vidée ('+neu.toFixed(0)+' / '+neu0.toFixed(0)+' mm)');
    A(cutLen(mP1)<0.75*cutLen(mP0),'poche : parcours plus court');
    // ---- 3. contour rectangle
    const ct=function(id,extra){return Object.assign({id:id,on:true,toolId:'T1',type:'contour',x0:0,y0:0,x1:100,y1:80,ztop:20,zbot:10,ap:5,radial:0,axial:0},extra||{});};
    const mC0=run([ct('c1'),ct('c2')],1),mC1=run([ct('c1'),ct('c2',{brut:'restant'})],1);
    P.push('  · contour : '+cutLen(mC0).toFixed(0)+' → '+cutLen(mC1).toFixed(0)+' mm');
    A(cutLen(mC0)>300&&cutLen(mC1)<0.05*cutLen(mC0),'contour refait : le second ne coupe plus ('+cutLen(mC1).toFixed(0)+' mm)');
    // ---- 4. clé
    s.ops=[pk('p1',50),pk('p2',90,{brut:'restant'})];faoSanitiseOps(s);
    const k1=faoOpMovesKey(s.ops[1],s);s.ops[0].x1=55;const k2=faoOpMovesKey(s.ops[1],s);
    A(k1&&k2&&k1!==k2,'clé : modifier la poche précédente met la reprise à régénérer');
    delete s.ops[1].brut;const k3=faoOpMovesKey(s.ops[1],s);s.ops[0].x1=50;const k4=faoOpMovesKey(s.ops[1],s);
    A(k3===k4,'clé sans brut restant : indépendante des opérations précédentes');
    // ---- 5. chanfrein, défauts, nettoyage, fiche
    const env=faoRestEnvFn(s.tools[2],10);
    A(Math.abs(env(0))<1e-9&&Math.abs(env(2)-2)<1e-6&&Math.abs(env(4)-4)<1e-6,'fraise à chanfreiner 90° : enveloppe en cône ('+env(2).toFixed(3)+')');
    A(faoRestOn({type:'chamfer',brut:'restant'})&&faoRestOn({type:'contour',brut:'restant'})&&faoRestOn({type:'pocket',brut:'restant'})&&!faoRestOn({type:'chamfer'}),'brut restant : chanfrein, contour et poche ; case vide = non');
    A(faoRestIgnore({type:'facing'})===0.05&&faoRestIgnore({type:'chamfer'})===0.05&&faoRestIgnore({type:'rough3d'})===0.25,'Ignorer moins de : 0,05 par défaut (0,25 en ébauche 3D)');
    s.ops=[fc('f1',18),fc('f2',19,{brut:'restant'})];faoSanitiseOps(s);
    A(s.ops[1].brut==='restant','nettoyage : la case reste cochée');
    let txt='';
    ['facing','pocket','contour','chamfer'].forEach(function(ty){
      const op=ty==='facing'?s.ops[1]:Object.assign({id:'x'+ty,on:true,toolId:ty==='chamfer'?'T4':'T1',type:ty,x0:0,y0:0,x1:10,y1:10,ztop:20,zbot:10,ap:5},{});
      if(ty!=='facing')s.ops.push(op);
      const d=document.createElement('div');faoRenderProps(d,{kind:'faoOp',setupId:s.id,id:op.id});
      const t=(function w(n){return (n.textContent||'')+' '+(n.title||'')+' '+(n.children||[]).map(w).join(' ');})(d);
      if(t.indexOf('Brut restant (opérations précédentes)')<0)txt+=ty+' ';
    });
    A(!txt,'fiche : case « Brut restant » dans le surfaçage, la poche, le contour et le chanfrein'+(txt?' (manque : '+txt+')':''));
    return P;
  })()`,ctx);
  console.log('=== V1.5.14 : brut restant — surfaçage, poche, contour, chanfrein ===');
  r.filter(function(l){return l.trim();}).forEach(l=>console.log(l));
  const bad=r.filter(l=>l.startsWith('ECHEC'));
  console.log(bad.length?('*** '+bad.length+' ECHEC(S) ***'):'TOUT EST CONFORME');
  process.exit(bad.length?1:0);
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
