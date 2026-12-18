// V1.8.40 : finition 3D (crêtes constantes) en ÉQUIPE (src/88-fao-58, faoWkEquipe*) — plusieurs
// workers piochent les passes par paquets, le chef assemble. Le parcours doit être identique au bit
// près à celui d'un seul cœur, même si une aide meurt, arrive trop tard ou se prépare autrement.
// Puis la répartition : finition lancée en avance pendant l'ébauche, sans jamais la bloquer.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx,sandbox}=loadApp();
  sandbox.navigator.hardwareConcurrency=25;
  sandbox.copie=x=>structuredClone(x);
  const R=`
    const P=[],ATT=[];const p=s=>P.push(String(s));const att=(ok,m)=>{if(!ok)ATT.push(m);};
    // relief : cuvette en pyramide renversée (passes en V), bosse et nervure
    const N=80,pas=0.6,v=[],t=[];
    for(let j=0;j<=N;j++)for(let i=0;i<=N;i++){const x=i*pas,y=j*pas,a=Math.abs(x-24),b=Math.abs(y-24);
      v.push([x,y,Math.max(a,b*1.4)*0.5+3*Math.exp(-((x-34)*(x-34)+(y-30)*(y-30))/20)+(a<1.5&&y<20?3:0)]);}
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,c=a+N+1,d=c+1;t.push([a,b,d],[a,d,c]);}
    const mesh={v:v,t:t},opt=function(){return {zoneAt:function(x,y){return y>4&&y<4+(x-4)*0.45&&x<44;},step:0.5,toolD:6,kind:'ball',laisse:0,secu:5,ztop:99,zbot:-1};};
    const net=function(m){return JSON.stringify(m);};
    const seul=faoGenScallop(mesh,opt()),ref=net(seul),dg=seul.diag;
    p('seul : '+seul.length+' points, '+dg.loops+' passes, '+(dg.vRonds||0)+' V arrondis, '+(dg.coudes||0)+' coudes');
    att(seul.length>500&&dg.loops>8,'parcours de référence trop court');
    att(dg.vRonds>0,'la pièce doit avoir des V arrondis (passes reprises par le chef)');
    const equipe=function(aides,o){ // coroutines servies par les vraies fonctions de la page
      o=o||{};const E=faoWkEquipe(),tous=[];
      const cree=function(chef){const me={chef:chef,it:faoGenScallopIt(mesh,opt()),n:0,rep:undefined,attend:false,lots:0,vivant:true};
        me.w={postMessage:function(m){me.rep=copie(m);me.attend=false;}};tous.push(me);return me;};
      const chef=cree(true);for(let i=0;i<aides;i++)cree(false);
      let r=null,tour=0;
      while(!r){
        if(++tour>20000)throw new Error('équipe bloquée');
        let bouge=false;
        tous.forEach(function(me,k){
          if(r||!me.vivant||me.attend)return;
          if(!me.chef&&o.tard&&chef.lots<o.tard)return;
          faoScEquipe={chef:me.chef};bouge=true;
          const rep=me.rep;me.rep=undefined;
          const x=me.it.next(rep);faoScEquipe=null;
          if(x.done){if(me.chef)r=x.value;else me.vivant=false;return;}
          const q=x.value&&x.value.faoEquipe;if(!q)return;
          if(!me.chef&&o.autre)q.sig='autre';
          if(q.q==='lot')me.lots++;
          if(!me.chef&&o.meurt&&me.lots>o.meurt){me.vivant=false;E.tenus.delete(me.w);faoWkEquipeVoir(E);return;}
          me.attend=true;faoWkEquipeRecu(E,me.w,copie(q));
        });
        if(!bouge&&!r)throw new Error('équipe bloquée : plus personne ne travaille');
      }
      return {mv:r,lots:tous.map(function(m){return m.lots;})};
    };
    [['chef seul',0],['3 aides',3],['aides perdues en route',3,{meurt:2}],['aides en retard',2,{tard:4}],['aides préparées autrement',2,{autre:1}]].forEach(function(c){
      const r=equipe(c[1],c[2]),d=r.mv.diag;
      const ok=net(r.mv)===ref;p(c[0]+' : '+(ok?'identique':'DIFFÉRENT')+', paquets '+r.lots.join('/'));
      att(ok,c[0]+' : parcours différent');
      att((d.vRonds||0)===(dg.vRonds||0)&&(d.coudes||0)===(dg.coudes||0)&&(d.crayons||0)===(dg.crayons||0)&&(d.tips||0)===(dg.tips||0),c[0]+' : diagnostic différent');
    });
    // ---- répartition : ébauche puis finition en brut restant
    const warn=console.warn;console.warn=function(){};
    faoWkUrl=function(){return 'blob:essai';};faoWkAccepte=function(){return true;};
    faoWkCorps=function(){return [];};faoWkDocData=function(){return {};};faoWkBoites=function(){return null;};
    faoActiveMesh=function(){};faoOpMovesKey=function(o){return 'k:'+o.id;};faoMovesSave=function(){};
    const rangs=new Map();faoOpMovesHit=function(o){return rangs.get(o)||null;};
    faoOpMovesStore=function(o,k,mv){rangs.set(o,{key:k,mv:mv});};
    const eb={id:'r',type:'rough3d',ap:1,ztop:20,zbot:0},fi={id:'f',type:'geofinish',traj:'scallop'},job={id:'s',ops:[eb,fi]};
    faoWkPrecOps=function(o){return o===fi?[eb]:[];};
    let J=[],actifs=0;
    Worker=function(){this.dead=false;};
    Worker.prototype.terminate=function(){if(!this.dead){this.dead=true;actifs--;}};
    Worker.prototype.postMessage=function(m){
      const w=this,dire=function(r,ms){setTimeout(function(){if(!w.dead)w.onmessage({data:r});},ms);};
      if(m.t==='prec'){J.push('prec '+Object.keys(m.prec).join());w.pret=true;if(w.chef)dire({t:'fin',opId:'f',mv:[1],champs:{}},5);return;}
      if(m.t!=='job')return;
      actifs++;w.chef=!!(m.equipe&&m.equipe.chef);
      if(m.opId==='r'){J.push(m.niv?'couche':'ébauche');
        if(m.niv)dire({t:'memo',entries:[]},10+m.niv.i*6);
        else dire(echec?{t:'ko',err:'simulé'}:{t:'fin',opId:'r',mv:[1],champs:{}},40);}
      else{J.push((w.chef?'chef':'aide')+(m.equipe.attend?' en avance':''));
        if(!m.equipe.attend&&w.chef)dire({t:'fin',opId:'f',mv:[1],champs:{}},5);}
    };
    let echec=false;
    const BUD=faoWkBudget;
    const va=async function(b){rangs.clear();J=[];actifs=0;faoWkBudget=function(){return b;};
      const n=await Promise.race([faoWkRemplir0(job,job.ops,function(){return false;},null,null),new Promise(function(r){setTimeout(function(){r('BLOQUÉ');},4000);})]);
      await new Promise(function(r){setTimeout(r,30);});return n;};
    let n=await va(1e9);
    p('place large : '+J.join(', '));
    att(n===2,'les deux opérations rangées ('+n+')');
    att(J.indexOf('chef en avance')>=0&&J.indexOf('chef en avance')<J.indexOf('ébauche'),'finition lancée avant la fin de l’ébauche');
    att(J.indexOf('prec r')>J.indexOf('ébauche'),'parcours de l’ébauche envoyés à la finition en attente');
    att(actifs===0,'aucun worker laissé en vie ('+actifs+')');
    for(const b of [10,650,1300,1800,2400,3000]){n=await va(b);att(n===2&&actifs===0,'budget '+b+' : '+n+' rangées, '+actifs+' workers en vie — '+J.join(', '));}
    p('budgets serrés : jamais bloqué');
    echec=true;n=await va(1e9);att(n===0&&actifs===0,'ébauche ratée : la finition repasse au calcul normal ('+n+', '+actifs+')');
    faoWkBudget=BUD;console.warn=warn;
    return P.join('\\n')+'\\n'+ATT.length+' échec(s)'+(ATT.length?'\\n  - '+ATT.join('\\n  - '):'');
  `;
  const out=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log(out);
  const ko=/^[1-9]\d* échec/m.test(out);
  console.log(ko?'ÉCHEC':'OK');process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
