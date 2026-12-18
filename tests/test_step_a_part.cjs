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
      // V1.8.34 : le fichier n'est lu qu'UNE fois par le worker (STEP coloré : lecteur à couleurs seul)
      const lus=[],RS=__realOcct.STEPControl_Reader_1,RC=__realOcct.STEPCAFControl_Reader;
      __realOcct.STEPControl_Reader_1=function(...a){lus.push('simple');return new RS(...a);};
      __realOcct.STEPCAFControl_Reader=function(...a){lus.push('couleurs');return new RC(...a);};
      let m;try{m=await __travail({t:'step',n:1,u8:u8.slice()});}finally{__realOcct.STEPControl_Reader_1=RS;__realOcct.STEPCAFControl_Reader=RC;}
      o.lus=lus.join('+');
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
      // V1.8.8 : couleurs, arêtes classées et références d'assemblage faites par le worker = celles de la page
      // (nombres à 1e-6 près : le solide de la page n'est pas passé par le binaire)
      const pres=(A,B)=>{const a=JSON.stringify(A),b=JSON.stringify(B);if(a===b)return true;
        const na=a.match(/-?\\d+(\\.\\d+)?(e-?\\d+)?/g)||[],nb=b.match(/-?\\d+(\\.\\d+)?(e-?\\d+)?/g)||[];
        if(na.length!==nb.length||a.replace(/-?\\d+(\\.\\d+)?(e-?\\d+)?/g,'0')!==b.replace(/-?\\d+(\\.\\d+)?(e-?\\d+)?/g,'0'))return false;
        return na.every((x,i)=>Math.abs(+x-+nb[i])<=1e-6);};
      const C=O?importStepColors(u8,O.nOcc):null;
      o.cols=JSON.stringify(C)===JSON.stringify(v.cols===undefined?'absent':v.cols);o.ncols=C?C.length:0;
      const EP=occSharpEdgesPlein(e.brep);o.edges=Array.isArray(v.edges)&&v.edges.length===EP.length&&pres(EP,v.edges);o.nedges=EP.length;
      const SE=asmSkAretesDe(e.brep,undefined,0),SL=asmSkFacesDe(e.brep,[],4000);
      o.sk=!!v.sk&&pres(SE,v.sk.E)&&JSON.stringify(SE.alias||null)===JSON.stringify(v.sk.alias)&&pres(SL,v.sk.L);o.nsk=[SE.length,SL.length];
      const ent=importGeoEntree(v),mm=ent&&asmSkMemo.get(ent.brep);
      o.entree=!!ent&&ent.edges===v.edges&&ent.stepCol===v.cols&&!!mm&&mm.e&&mm.e.k===0&&mm.e.E===v.sk.E&&mm.f.n0===0&&mm.f.L===v.sk.L;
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
    ok(r.cols,nom+' : couleurs lues par le worker = page ('+r.ncols+')');
    ok(r.lus===(r.ncols?'couleurs':'simple'),nom+' : fichier lu une seule fois par le worker ('+r.lus+')');
    ok(r.edges,nom+' : arêtes classées par le worker = page ('+r.nedges+')');
    ok(r.sk,nom+' : références d’assemblage du worker = page ('+r.nsk+')');
    ok(r.entree,nom+' : reprises sans recalcul à l’arrivée (arêtes, couleurs, références)');
    ok(r.petit&&r.panne&&r.refus&&r.off,nom+' : petit fichier, panne, refus → lecture sur la page');
    ok(r.rendu&&r.range&&r.sep&&r.octets,nom+' : résultat rendu et rangé à part');
  }
  console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
