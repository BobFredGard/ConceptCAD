// V1.9.0 : accessoires des profilés Rexroth (48-composants-rexroth-accessoires.js) : équerres, équerres
// intérieures, écrous et boulons, caches, pieds. Modèle : toutes les combinaisons des fenêtres, une
// référence par pièce, pièces de rainure qui tiennent dans la chambre du profilé. Puis noyau OCCT réel :
// chaque géométrie est rejouée, un seul solide, encombrement attendu, sans collision avec le profilé.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};confirm=function(){return true;};',ctx);
  const R=String.raw`
    const out={fails:[],log:[]};const A=(c,m)=>{if(!c)out.fails.push(m);else out.log.push(m);};
    const KS=['rexBrk','rexInb','rexArt','rexNut','rexCap','rexFoot','rexHinge','rexHandle','rexLock'];
    // toutes les combinaisons proposées par les listes d un onglet
    const all=k=>{
      const C=stdCat(k),res=[];
      const rec=(i,st)=>{
        if(i===C.fields.length){res.push(stdSpec(k,st));return;}
        const f=C.fields[i];
        if((f.show&&!f.show(st))||f.num){const s=Object.assign({},st);if(f.num)s[f.k]='300';return rec(i+1,s);}
        f.opts(st).forEach(o=>rec(i+1,Object.assign({},st,{[f.k]:o[0]})));
      };
      rec(0,{});return res;
    };
    const specs={};KS.forEach(k=>specs[k]=all(k));
    const flat=[].concat(...KS.map(k=>specs[k]));
    // ── 1. références
    const bad=flat.filter(s=>{const r=s.key.split('|').slice(2).filter(x=>x.length>6);return !r.length||r.some(x=>!/^3842\d{6}$/.test(x));});
    A(!bad.length,'1 : '+flat.length+' combinaisons, chacune avec une référence Rexroth valable'+(bad.length?' — '+bad.slice(0,4).map(s=>s.key).join(' ; '):''));
    const by={};flat.forEach(s=>{(by[s.key]=by[s.key]||new Set()).add(s.desig);});
    const dup=Object.keys(by).filter(k=>by[k].size>1);
    A(!dup.length,'2 : jamais une même référence pour deux pièces différentes'+(dup.length?' — '+dup.slice(0,4).map(k=>k+' : '+[...by[k]].join(' / ')).join(' ; '):''));
    // ── 3. fenêtre, arbre, icônes, réouverture
    A(KS.every(k=>stdGrpOf(k)==='prof')&&flat.every(s=>stdCompGrp({doc:{std:{key:s.key}}})==='prof'&&!!stdIcSvg(stdIcKind({key:s.key}))),'3 : fenêtre, dossier et dessin des profilés');
    const re=flat.filter((s,i)=>i%7===0).filter(s=>{const t=stdStateOf(stdDoc(s).std);return !t||stdSpec(t.cat,t.st).key!==s.key;});
    A(!re.length,'4 : « Modifier… » retrouve les réglages');
    A(flat.every(s=>{const v=stdSvg(s);return /<path/.test(v)&&!/NaN|undefined|Infinity/.test(v);})&&!flat.some(s=>/undefined|NaN/.test(s.info+s.name+s.desig)),'5 : aperçu et fiche complets');
    // ── 6. écrous : le corps tient dans la chambre de chaque trame de sa rainure
    const half=(S,p)=>p<S.t-1e-9?S.w/2:p<=S.e?S.c/2:p<=S.d?S.c/2+(S.f-S.c/2)*(p-S.e)/(S.d-S.e):-1;
    const hit=[];
    specs.rexNut.filter(s=>s.st.type!=='flange').forEach(s=>{
      const t=s.st.type,bolt=t==='tbolt',nk=bolt?0:REX_NUT[t].dim[s.st.slot][1],lip=REX_SLOT[s.st.slot].lip;
      if(nk>lip+1e-9)hit.push(s.name+' : col plus haut que la lèvre');
      const P=s.ops[0].loops[0].map(p=>[Math.abs(p[0]),bolt?lip+p[1]:lip-nk-p[1]]);
      Object.keys(PRF_SERIES).filter(k=>k.split('-')[0]===s.st.slot).forEach(k=>{
        const S=PRF_SERIES[k];if(Math.abs(S.t-lip)>1e-9)hit.push('lèvre '+k);
        P.forEach(p=>{if(p[0]>half(S,p[1]+(Math.abs(p[1]-S.t)<1e-6&&p[0]>S.w/2?1e-6:0))+1e-6)hit.push(s.name+' / '+k+' à '+p[1].toFixed(1));});
      });
    });
    A(!hit.length,'6 : écrous et boulons : logés dans la chambre de chaque trame'+(hit.length?' — '+[...new Set(hit)].slice(0,6).join(' ; '):''));
    // ── 7. masse du profilé = masse du catalogue
    const sp45=stdSpec('prof',{serie:'10-45',prof:'45x45L',len:'1000'});
    A(sp45.mat.name==='Aluminium'&&stdDoc(sp45).mat.rho>0.5&&stdDoc(sp45).mat.rho<2.7,'7 : profilé en aluminium dans la nomenclature, masse ramenée à celle du catalogue');
    // ── 8. noyau réel : une fois chaque géométrie
    docResetEmpty();asm=null;asmEnsure();
    const root=asm.root,vb=[],seen=new Set();let n=0,volBrk={},mass=0;
    const run=(sp,f)=>{
      const o=(stdAddOcc(sp,root)||{}).occ;if(!o)return vb.push(sp.name+' : insertion refusée');
      asmActivate(o.comp);
      try{const FR=occFinalShape(null),ok=FR.perBody.length===1;
        if(!ok)vb.push(sp.name+' : '+FR.perBody.length+' corps');
        else f(FR.perBody[0].shape,sp);
        occCleanup(FR,null);}catch(e){vb.push(sp.name+' : '+(e.message||e));}
      asmActivate(root);
    };
    const nSol=sh=>{const x=new occt.TopExp_Explorer_2(sh,occt.TopAbs_ShapeEnum.TopAbs_SOLID,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);let k=0;while(x.More()){k++;x.Next();}x.delete();return k;};
    const area=P=>{const Q=stdPolyPts(P);let a=0;Q.forEach((p,i)=>{const q=Q[(i+1)%Q.length];a+=(p[0]*q[1]-q[0]*p[1])/2;});return Math.abs(a);};
    for(const sp of flat){
      const g=JSON.stringify([sp.prof||0,sp.ops]);if(seen.has(g))continue;seen.add(g);n++;
      run(sp,(sh,s)=>{
        const v=occCoqueVolume(sh),k=nSol(sh);
        if(k!==1)vb.push(s.name+' : '+k+' solides');
        if(!(v>1))vb.push(s.name+' : volume '+v);
        if(s.cat==='rexBrk'){
          // profil plein − creux − lumières
          const r=rexBrkRow(s.st.type),G=rexBrkGeom(r),[,A0,B0,,t,nn]=r,k0=nn+t;
          const inn=(A0-t)*(B0-t)/2-nn*nn, lum=S=>S.reduce((a,q)=>{const P=rexLum(q);return a+(P?area(P):Math.PI*q[1]*q[1]/4);},0)*t;
          const exp=area(G.out)*G.W-inn*G.Wi-lum(r[6])-lum(r[7]||r[6]);
          if(Math.abs(v-exp)/exp>0.004)vb.push(s.name+' : volume '+v.toFixed(0)+' ≠ '+exp.toFixed(0));
        }
      });
    }
    // ── raccords articulés : à tout angle, les deux étriers ne se touchent que par l'axe → volume constant, un solide
    REX_ART.forEach(r=>{
      const V=[];(r[8]?[-90,-45,0,30,90]:[-90,-37,0,12.5,60,90]).forEach(a=>run(stdSpec('rexArt',{slot:String(r[2]),type:r[0],ang:String(a),cran:String(a)}),sh=>{V.push(occCoqueVolume(sh));const k=nSol(sh);if(k!==1)vb.push(r[1]+' à '+a+' : '+k+' solides');}));
      if(V.some(v=>Math.abs(v-V[0])/V[0]>1e-4))vb.push(r[1]+' : volume variable '+V.map(v=>v.toFixed(0)).join(' '));
    });
    // ── charnières : encombrement du catalogue, axe au milieu du jeu, vis au milieu de chaque profilé (V1.14.0)
    const hb=[];specs.rexHinge.forEach(s=>{const T=REX_HNG[s.st.type];if(!T.W)return;
      const X=s.ops[0].loops[0].map(p=>p[0]),h=s.ops.find(o=>o.n==='Trous'),[a,b]=s.st.P.split('/');
      if(Math.min(...X)!==-T.W[a][0]||Math.max(...X)!==T.W[b][0])hb.push(s.name+' : ailes');
      [[a,-1],[b,1]].forEach(q=>{if(/-/.test(q[0]))return;const at=+q[0]/2+(T.jeu||REX_JEU)/2;if(!h.circ.some(c=>Math.abs(c[0]-q[1]*at)<0.11))hb.push(s.name+' : vis hors de la rainure du '+q[0]);});});
    A(!hb.length,'9 : charnières : les vis tombent dans la rainure des deux profilés au jeu du catalogue'+(hb.length?' — '+hb.join(' ; '):''));
    A(!vb.length,'8 : noyau : '+n+' géométries rejouées, un seul solide chacune'+(vb.length?' — '+vb.slice(0,8).join(' ; '):''));
    return out;
  `;
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log('=== V1.9.0 : accessoires Rexroth ===');
  (o.log||[]).forEach(m=>console.log('  ✓ '+m));
  if(o.fails&&o.fails.length){o.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1200));process.exit(1);});
