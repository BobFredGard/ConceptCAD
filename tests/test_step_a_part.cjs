// V1.7.54 (Fred, 11/12, Carter Droit : 17 s d'écran figé à la première lecture du STEP) : un gros STEP est lu et maillé
// par un worker. Contrôles, avec le VRAI code du worker : même solide, mêmes maillages (affichage et outillage, au bit
// près), mêmes occurrences et même arborescence que la lecture de la page ; petit fichier, IGES, worker absent ou en
// échec → null (lecture sur la page) ; deux enregistrements ne partagent pas leurs tableaux.
const vm=require('vm'),fs=require('fs'),path=require('path');
const {loadApp}=require('./appvm.cjs');
let ko=0;const ok=(c,m)=>{if(!c)ko++;console.log((c?'ok   ':'ÉCHEC ')+m);};
(async()=>{
  const real=await require('./noyau.cjs').charger();
  let script='';
  fs.readFileSync(process.env.APP_FILE||path.join(__dirname,'..','ConceptCAD.html'),'utf8').replace(/<script[^>]*>([\s\S]*?)<\/script>/g,(m,s)=>{if(s.length>1e5&&s.includes('21-apercu-conge-calcul.js'))script=s;});
  for(const nom of ['MERLIN-37-000.step','Cavité Usinage.step']){
    const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;sandbox.__T=script;
    sandbox.__b=new Uint8Array(fs.readFileSync(path.join(__dirname,'..','Exemples',nom)));
    const src=vm.runInContext('apWkSource(__T)',ctx);
    let recu=null;
    const sb={console,performance,URL,Date,setTimeout,clearTimeout,Math,JSON,WebAssembly,__real:real,postMessage:m=>{recu=m;}};sb.self=sb;
    const cw=vm.createContext(sb);
    vm.runInContext(src+';occt=__real;occtReady=true;self.__wkArme=true;',cw);
    vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
    sandbox.__travail=async m=>{recu=null;await cw.onmessage({data:m});return recu;};
    const r=JSON.parse(await vm.runInContext(`(async()=>{
      const o={},u8=new Uint8Array(__b);
      const G=[];const ot=occTessellate;occTessellate=function(s,l,a){const T=occTriPos(s,l,a,true);const g={attributes:{position:{array:Float32Array.from(T.pos),count:T.pos.length/3,itemSize:3},normal:{array:Float32Array.from(occTriNormals(T)),itemSize:3}},userData:{occGroups:T.groups}};g.clone=()=>g;G.push(g);return g;};
      const e=importStepBuild(u8);occTessellate=ot;
      const aff=G[G.length-1],fao=G[0];
      const m=await __travail({t:'step',n:1,u8:u8.slice()});
      o.t=m&&m.t;o.err=m&&m.err;if(o.t!=='step')return JSON.stringify(o);
      const v=m.v,eq=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
      o.nf=v.nf===occNbSous(e.brep);
      const s=occBinRead(v.bin);const va=occCoqueVolume(e.brep),vb=occCoqueVolume(s);o.dv=vb-va;o.vol=Math.abs(vb-va)<=1e-12*Math.abs(va);o.sous=occNbSous(s)===v.nf;
      o.aff=eq(v.g.at.position.a,aff.attributes.position.array)&&eq(v.g.at.normal.a,aff.attributes.normal.array);
      o.fao=eq(v.f.at.position.a,fao.attributes.position.array)&&eq(v.f.at.normal.a,fao.attributes.normal.array);
      o.gr=JSON.stringify(v.g.ud.occGroups)===JSON.stringify(aff.userData.occGroups);
      const O=importStepOcc(e.brep),W=v.g.ud.impOcc;
      o.occ=JSON.stringify(O)===JSON.stringify(W||null);o.nOcc=O?O.nOcc:1;
      o.sep=v.f.at.position.a.buffer!==v.g.at.position.a.buffer;
      // refus
      o.petit=await importStepAPart(u8.slice(0,1000))===null;
      apWkOff=null;apWkUrl=()=>'x';delWkUsable=()=>true;
      const gros=new Uint8Array(IMPORT_WK_OCTETS+10);gros.set(u8.slice(0,Math.min(u8.length,200)));
      const faux=suite=>{globalThis.Worker=function(){const w=this;this.terminate=()=>{w.fin=1;};this.postMessage=m=>{setTimeout(()=>suite(w,m),0);};};Worker=globalThis.Worker;};
      faux((w,m)=>w.onerror({preventDefault(){},message:'x'}));o.panne=await importStepAPart(gros)===null;
      faux((w,m)=>w.onmessage({data:m.t==='boot'?{t:'pret'}:{t:'non',err:'essai'}}));o.refus=await importStepAPart(gros)===null;
      let range=null;importGeoRanger=(k,v)=>{range=v;return true;};importGeoEntree=v=>({v});
      faux((w,m)=>w.onmessage({data:m.t==='boot'?{t:'pret'}:{t:'step',v}}));
      const x=await importStepAPart(gros,'k');
      o.rendu=!!x&&x.v===v;o.range=!!range&&range.g.at.position.a!==v.g.at.position.a&&eq(range.g.at.position.a,v.g.at.position.a);
      o.octets=gros.length===IMPORT_WK_OCTETS+10;
      apWkOff='x';o.off=await importStepAPart(gros)===null;
      return JSON.stringify(o);})()`,ctx));
    console.log('     '+JSON.stringify(r));
    ok(r.t==='step'&&r.nf&&r.vol&&r.sous,nom+' : même solide');
    ok(r.aff&&r.fao&&r.gr,nom+' : mêmes maillages, au bit près');
    ok(r.occ,nom+' : mêmes occurrences ('+r.nOcc+')');
    ok(r.petit&&r.panne&&r.refus&&r.off,nom+' : petit fichier, panne, refus → lecture sur la page');
    ok(r.rendu&&r.range&&r.sep&&r.octets,nom+' : résultat rendu et rangé à part');
  }
  console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
