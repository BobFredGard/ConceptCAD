// V1.41.1 : CARTE DE MATIÈRE EN AVANCE (Fred, 23/12 : « Que reste-t-il à faire ? », « Oui, vas-y »).
// Un contour « Rapide dans le vide » lancé avant la fin des opérations précédentes rejoue leurs parcours
// dans sa carte au fur et à mesure (faoRestAvance, src/88-fao-57) ; le vrai calcul reprend cette carte.
//  1. carte avancée en deux fois puis reprise : identique OCTET PAR OCTET à la carte refaite d'un coup ;
//  2. la liste s'arrête à la première précédente sans parcours ; rien de gardé si la première manque ;
//  3. un parcours qui a changé, une autre fraise (autre grille) : la carte gardée ne sert pas ;
//  4. hors worker (page) : rien n'est gardé ; le parcours du contour est le même avec ou sans avance.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const r=vm.runInContext(`(function(){
    const P=[]; const A=(ok,m)=>P.push((ok?'OK   ':'ECHEC')+' : '+m);
    const mkBox=function(x0,x1,y0,y1,z0,z1){return {v:[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],t:[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[2,3,7],[2,7,6],[0,4,7],[0,7,3],[1,2,6],[1,6,5]]};};
    const merge=function(){const o={v:[],t:[]};for(let a=0;a<arguments.length;a++){const B=arguments[a],off=o.v.length;o.v=o.v.concat(B.v);o.t=o.t.concat(B.t.map(function(t){return [t[0]+off,t[1]+off,t[2]+off];}));}return o;};
    const BOSS=merge(mkBox(0,100,0,60,0,5),mkBox(30,70,20,40,5,20));
    const loopB=[[30,20],[70,20],[70,40],[30,40],[30,20]];
    const keepAM=faoActiveMesh;faoActiveMesh=function(){return {mesh:BOSS,box:{x0:0,y0:0,x1:100,y1:60}};};
    const arr=[];BOSS.t.forEach(function(t){t.forEach(function(k){arr.push(BOSS.v[k][0],BOSS.v[k][1],BOSS.v[k][2]);});});
    bodies.length=0;
    bodies.push({id:'b1',kind:'import',visible:true,mesh:{visible:true,matrixWorld:null,geometry:{attributes:{position:{array:Float32Array.from(arr),count:arr.length/3}},index:null}}});
    const keepHit=faoOpMovesHit;
    try{
      const s=faoDefaultSetup();s.name='AVANCE';
      s.stock={x0:0,y0:0,z0:0,x1:100,y1:60,z1:24};
      s.tools=[{id:'T1',num:1,name:'D6',kind:'flat',d:6,cornerR:0,flutes:3,vc:250,fz:0.04},
               {id:'T2',num:2,name:'D8',kind:'flat',d:8,cornerR:0,flutes:3,vc:250,fz:0.04},
               {id:'T3',num:3,name:'D50',kind:'flat',d:50,cornerR:0,flutes:5,vc:250,fz:0.1}];
      const f={id:'f1',on:true,toolId:'T3',type:'facing',z:21,ae:30,radial:0,axial:0};
      const mk=function(id,tool,ztop,zbot){const c=faoOpDefaults('contour');c.id=id;c.on=true;c.toolId=tool;
        c.limit={mode:'chain',loop:loopB,closed:true,nEdges:4,tangent:true,side:'center',extra:0};
        c.ztop=ztop;c.zbot=zbot;c.ap=4;c.nR=2;c.fin=0;c.radial=0;c.axial=0;return c;};
      const c1=mk('c1','T2',24,12),c2=mk('c2','T1',24,5);
      s.ops=[f,c1,c2];doc.fao={setups:[s],activeSetupId:s.id};faoSanitiseOps(s);
      const mF=faoOpMoves(f,s),m1=faoOpMoves(c1,s);
      A(mF&&mF.length>4&&m1&&m1.length>20,'précédentes calculées : surfaçage '+(mF&&mF.length)+' mouvements, contour '+(m1&&m1.length));
      const octets=function(a){return Array.from(new Uint8Array(a.buffer,a.byteOffset,a.byteLength));};
      const pareil=function(a,b){if(a.length!==b.length)return false;const x=octets(a),y=octets(b);for(let i=0;i<x.length;i++)if(x[i]!==y[i])return false;return true;};
      const carte=function(D){faoRestMemo=null;const M=faoRestMap(c2,s,D,0);
        const G=M.grid,T=new Float32Array(G.nx*G.ny);for(let j=0;j<G.ny;j++)for(let i=0;i<G.nx;i++)T[j*G.nx+i]=M.top(G.x0+(i+0.5)*G.p,G.y0+(j+0.5)*G.p);
        return {h:G.h.slice(),top:T,n:M.n};};
      // --- référence : la page, sans avance
      A(faoRestRepriseOn===false&&faoRestPartiel===false,'page : avance éteinte');
      const R6=carte(6),R8=carte(8);
      A(R6.n===2,'référence : deux opérations rejouées ('+R6.n+')');
      faoRestAvance(c2,s);
      A(faoRestReprise===null,'page : faoRestAvance ne garde rien');
      // --- worker : avance en deux fois
      faoRestRepriseOn=true;
      const dispo={};
      faoOpMovesHit=function(o){return (o&&dispo[o.id])?keepHit(o):null;};
      faoRestAvance(c2,s);
      A(faoRestReprise===null,'aucune précédente reçue : rien de gardé');
      dispo.c1=1;faoRestAvance(c2,s);
      A(faoRestReprise===null,'la première manque (surfaçage) : la liste s\\'arrête, rien de gardé');
      delete dispo.c1;dispo.f1=1;faoRestAvance(c2,s);
      A(faoRestReprise&&faoRestReprise.ops.length===1&&faoRestReprise.ops[0].id==='f1','surfaçage reçu : carte gardée avec lui seul');
      const n0=faoRestRepriseNb;
      dispo.c1=1;faoRestAvance(c2,s);
      A(faoRestReprise&&faoRestReprise.ops.length===2&&faoRestRepriseNb===n0+1,'contour reçu : la carte gardée est reprise, lui seul est rejoué');
      const garde=faoRestReprise;
      faoOpMovesHit=keepHit;
      const V6=carte(6);
      A(faoRestRepriseNb===n0+2,'vrai calcul : la carte gardée est reprise');
      A(pareil(V6.h,R6.h),'hauteurs identiques octet par octet ('+R6.h.length+' colonnes)');
      A(pareil(V6.top,R6.top)&&V6.n===R6.n,'carte dilatée et nombre d\\'opérations identiques');
      A(faoRestReprise===null,'carte gardée rendue après usage');
      // --- autre fraise : autre grille
      faoRestReprise=garde;
      const V8=carte(8);
      A(faoRestRepriseNb===n0+2&&pareil(V8.h,R8.h),'autre fraise (Ø8) : la carte gardée ne sert pas, résultat de référence');
      // --- un parcours a changé depuis l'avance
      let iz=-1;for(let i=1;i<m1.length;i++)if(!m1[i].r&&!m1[i-1].r&&!m1[i].arc&&(iz<0||m1[i].z<m1[iz].z))iz=i; // une coupe, la plus basse
      const z0=m1[iz].z;m1[iz].z=z0-2;m1[iz-1].z-=2;
      faoRestRepriseOn=false;const Rm=carte(6);faoRestRepriseOn=true;
      faoRestReprise=garde;
      const Vm=carte(6);
      A(faoRestRepriseNb===n0+2&&pareil(Vm.h,Rm.h),'parcours changé : la carte gardée ne sert pas, résultat de référence');
      A(!pareil(Rm.h,R6.h),'(le changement se voit bien dans la carte)');
      m1[iz].z=z0;m1[iz-1].z+=2;
      // --- le parcours du contour : avec avance, sans avance
      faoRestRepriseOn=false;faoRestReprise=null;faoRestMemo=null;
      const cle=function(m){return JSON.stringify(m.map(function(q){return [q.x,q.y,q.z,q.r?1:0,q.ent||0,q.arc?JSON.stringify(q.arc):0];}));};
      const pA=cle(faoOpMoves(c2,s));
      if(faoOpMovesMap)faoOpMovesMap.delete(c2);faoRestMemo=null;
      faoRestRepriseOn=true;faoRestAvance(c2,s);
      A(faoRestReprise&&faoRestReprise.ops.length===2,'avance complète avant le calcul du contour');
      const n1=faoRestRepriseNb;
      const pB=cle(faoOpMoves(c2,s));
      A(faoRestRepriseNb===n1+1,'calcul du contour : carte reprise');
      A(pA===pB&&pA.length>200,'parcours du contour identique avec et sans avance ('+pA.length+' caractères)');
    }finally{faoActiveMesh=keepAM;faoOpMovesHit=keepHit;faoRestRepriseOn=false;faoRestReprise=null;faoRestPartiel=false;}
    return P.join('\\n');
  })()`,ctx);
  console.log(r);
  const ko=(r.match(/ECHEC/g)||[]).length;
  console.log(ko?'ECHECS : '+ko:'TOUT EST CONFORME');
  process.exit(ko?1:0);
})().catch(e=>{console.log('FATAL',e&&e.stack||e);process.exit(1);});
