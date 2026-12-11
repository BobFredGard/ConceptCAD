// V1.7.47 (Fred, 10/12, Carter Droit : « faire en sorte que ce soit fluide pour l'opérateur ») : sur une grosse pièce,
// l'aperçu d'un congé / chanfrein est calculé dans un worker (21-apercu-conge-calcul). Contrôles, sur des pièces
// d'exemple, avec le VRAI code du worker tiré du script de la page :
//  1. même pièce, mêmes noms, messages et champs que le calcul de la page ;
//  2. dessin de l'aperçu (faces de l'écran reprises + faces neuves) = pièce entière maillée, triangle par triangle ;
//  3. une lecture du document non prévue est refusée (calcul repris sur la page), jamais un autre résultat ;
//  4. recherche d'une face : étendue d'une extrusion « à travers tout » mesurée une fois, pas une fois par candidate.
const vm=require('vm'),fs=require('fs'),path=require('path');
const {loadApp}=require('./appvm.cjs');
let ko=0;const ok=(c,m)=>{if(!c)ko++;console.log((c?'ok   ':'ÉCHEC ')+m);};
(async()=>{
  const real=await require('./noyau.cjs').charger();
  let script='';
  fs.readFileSync(process.env.APP_FILE||path.join(__dirname,'..','ConceptCAD.html'),'utf8').replace(/<script[^>]*>([\s\S]*?)<\/script>/g,(m,s)=>{if(s.length>1e5&&s.includes('21-apercu-conge-calcul.js'))script=s;});
  ok(!!script,'script de la page trouvé');
  for(const nom of ['Cavité Test','Perçages','Support Pédale Déportée R1200RT 2011']){
    const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;sandbox.__T=script;
    sandbox.__J=require('./lire-projet.cjs')(path.join(__dirname,'..','Exemples',nom+'.conceptcad'));
    const src=vm.runInContext('apWkSource(__T)',ctx),out=[];
    const sb={console,performance,URL,Date,setTimeout,clearTimeout,Math,JSON,WebAssembly,__real:real,postMessage:m=>out.push(m)};sb.self=sb;
    const cw=vm.createContext(sb);
    vm.runInContext(src+';occt=__real;occtReady=true;self.__wkArme=true;',cw);
    vm.runInContext('occt=__realOcct;occtReady=true;confirm=()=>true;',ctx);
    const msg=await vm.runInContext(`(async()=>{await bundleRestore(__J,{rebuild:false});resolveAllSketchHosts();
      const i=doc.features.map(f=>f.type).lastIndexOf('xfillet'),f=doc.features[i];doc.features=doc.features.slice(0,i);occCkClear();
      const F=occFinalShape(null),p=F.perBody.find(q=>q.bodyId===f.body)||F.perBody[0];
      const g=JSON.parse(JSON.stringify(f,(k,v)=>k[0]==='_'?undefined:v));
      g.edges.forEach(e=>{delete e.nom;delete e.anchor;}); // comme l'aperçu d'une commande : ancres et noms à retrouver
      const msg={t:'job',n:1,sig:p.sig,fs:occApercuSig(g),f:g,lin:0.5,ang:0.5,doc:apWkDoc(),brep:occBinWrite(occCkGet(p.sig)),noms:nomsDe(occCkGet(p.sig))};
      const R=occApercuCalcule(p.sig,JSON.parse(JSON.stringify(g)));
      globalThis.__cmp=s=>{
        const o={},b=occBinRead(s.brep),J=JSON.stringify;
        o.volume=Math.abs(occCoqueVolume(R.shape)-occCoqueVolume(b))<1e-6&&occNbSous(R.shape)===occNbSous(b);
        o.suite=J(nomsDe(occApercuMemo.shape))===J(s.noms)&&J(occApercuMemo.champs)===J(s.champs)&&J(R.warnings)===J(s.warnings)&&occApercuMemo.cle===s.cle;
        const T0=occTriPos(occShapeCopy(occCkGet(p.sig)),0.5,0.5,true),A=x=>({array:Float32Array.from(x)});
        THREE.BufferGeometry=function(){this.a={};this.userData={};this.setAttribute=(k,v)=>{this.a[k]=v;};};THREE.BufferAttribute=function(x){this.array=x;};
        apWkVue=s.vue?Object.assign({cle:s.cle},s.vue):null;
        const D=apWkDessin(p.sig,g,{userData:{occGroups:T0.groups},getAttribute:k=>k==='position'?A(T0.pos):A(occTriNormals(T0))});
        const c=occShapeCopy(R.shape);occt.BRepTools.Clean(c);const T=occTriPos(c,0.5,0.5,true);
        let d=0;if(D){const a=D.g.a.position.array;for(let i=0;i<T.pos.length;i++)d=Math.max(d,Math.abs(a[i]-T.pos[i]));o.taille=a.length===T.pos.length;}
        o.dessin=!!D&&o.taille&&d<1e-3&&J([...D.neuf])===J(xNewFaces(occCkGet(p.sig),R.shape).map(x=>x?1:0));
        o.repris=s.vue?[...s.vue.rang].filter(x=>x>=0).length:0;
        return J(o);};
      return msg;})()`,ctx);
    await cw.onmessage({data:Object.assign(JSON.parse(JSON.stringify(Object.assign({},msg,{brep:null}))),{brep:msg.brep})});
    const r=out[out.length-1];
    ok(r.t==='fin'&&!!r.brep,nom+' : calculé à part'+(r.t==='fin'?'':' — '+r.err));
    if(r.t!=='fin'||!r.brep)continue;
    sandbox.__R=r;const o=JSON.parse(vm.runInContext('__cmp(__R)',ctx));
    ok(o.volume&&o.suite,nom+' : même pièce, mêmes noms et messages que sur la page');
    ok(o.dessin&&o.repris>0,nom+' : même dessin, '+o.repris+' faces reprises de l’écran');
    const m2=Object.assign({},msg,{n:2,brep:null,doc:{}}); // document vide : toute lecture est un piège
    const f2=JSON.parse(JSON.stringify(msg.f));m2.f=f2;
    await cw.onmessage({data:m2});
    ok(out[out.length-1].t==='non',nom+' : lecture non prévue du document refusée');
    if(nom==='Perçages'){
      const n=vm.runInContext(`(()=>{const sk=doc.sketches[0];doc.features.push({id:'trav',type:'extrude',sketchId:sk.id,through:true,visible:true,distance:10});
        const L=occFinalShape(null).perBody[0].shape;let n=0;const g=throughPartRange;throughPartRange=B=>{n++;return g(B);};
        const pid=Object.keys(sk.points)[0];
        const h=occFindFace0(L,{n:[0,0,1],pos:[0,0,0],dim:[1,1,0],anchor:{t:'p',sk:sk.id,id:pid}});throughPartRange=g;if(h)h.delete();return n;})()`,ctx);
      ok(n===1,'étendue « à travers tout » mesurée une fois par recherche : '+n);
    }
  }
  console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
