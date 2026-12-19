// V1.9.2 : catalogue FlexLink (48-composants-rexroth-flexlink.js) : profilés et accessoires XC, XF, XD.
// Modèle : références uniques, fiches et aperçus complets, sections fermées sans croisement, masses
// plausibles. Puis noyau OCCT réel : chaque pièce donne un seul solide ; bâtis FlexLink sans interférence.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};confirm=function(){return true;};',ctx);
  const R=String.raw`
    const out={fails:[],log:[]};const A=(c,m,d)=>{if(!c)out.fails.push(m+(d!==undefined?' — '+JSON.stringify(d).slice(0,1800):''));else out.log.push(m);};
    const area=P=>{let s=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length];s+=p[0]*q[1]-q[0]*p[1];});return s/2;};
    const crossing=P=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
      for(let i=0;i<P.length;i++)for(let j=i+2;j<P.length;j++){if(i===0&&j===P.length-1)continue;
        const a=P[i],b=P[(i+1)%P.length],c=P[j],d=P[(j+1)%P.length];
        if(o(a,b,c)*o(a,b,d)<-1e-9&&o(c,d,a)*o(c,d,b)<-1e-9)return [a,b,c,d].map(p=>p.slice(0,2).map(v=>+v.toFixed(2)).join('/')).join(' ');}return null;};
    const secA=o=>area(stdPolyPts(prfOutline(o)))-(o.hol||0)*(o.hol||0)-prfBores(o).reduce((s,b)=>s+Math.PI*b[2]*b[2],0);
    const prof=(d,len)=>stdSpec('flxProf',{sys:d.slice(0,2),prof:d,len:len||'100'});
    const acc=(r,st)=>stdSpec(FLX_FAM[r[0]][0],Object.assign({sys:r[1],ref:r[2],len:'100'},st||{}));
    // ── 1. références
    const refs=PRF_FLEX.map(r=>r[0]).concat(FLX.map(r=>r[2]));
    A(new Set(refs).size===refs.length&&PRF_FLEX.length===34,'1 : '+PRF_FLEX.length+' profilés et '+FLX.length+' accessoires, chaque référence une seule fois',refs.filter((r,i)=>refs.indexOf(r)!==i).concat(PRF_FLEX.length));
    const lost=FLX.filter(r=>acc(r).st.ref!==r[2]).map(r=>r[2]).concat(PRF_FLEX.filter(r=>prof(r[0]).st.prof!==r[0]).map(r=>r[0]));
    A(!lost.length,'2 : toutes proposées dans la fenêtre',lost);
    // ── 3. sections
    const bad=[];
    PRF_FLEX.forEach(r=>{const sp=prof(r[0]),o=sp.ops[0],P=stdPolyPts(prfOutline(o)),x=crossing(P),rho=sp.mat.rho;
      if(x)bad.push(r[0]+' croisé '+x);if(!(area(P)>0))bad.push(r[0]+' à l envers');
      const X=P.map(p=>p[0]),Y=P.map(p=>p[1]);if(Math.abs(Math.max(...X)-Math.min(...X)-r[2])>1e-6||Math.abs(Math.max(...Y)-Math.min(...Y)-r[3])>1e-6)bad.push(r[0]+' encombrement');
      if(rho<0.5||rho>2.75)bad.push(r[0]+' masse volumique ramenée '+rho);});
    Object.keys(FLX_SEC).forEach(n=>{const P=stdPolyPts(flxSec(n).P),x=crossing(P);if(x)bad.push(n+' croisé '+x);if(!(area(P)>0))bad.push(n+' à l envers');});
    A(!bad.length,'3 : sections fermées, aux cotes, sans croisement ; masse du catalogue compatible avec la section',bad);
    // ── 4. fiches, dossier, icônes, réouverture
    const flat=PRF_FLEX.map(r=>prof(r[0])).concat(FLX.map(r=>acc(r)));
    const nul=flat.filter(s=>{const v=stdSvg(s);return !/<path/.test(v)||/NaN|undefined|Infinity/.test(v)||/undefined|NaN/.test(s.name+s.desig+s.info+s.key)||stdCompGrp({doc:{std:{key:s.key}}})!=='prof'||!stdIcSvg(stdIcKind({key:s.key}));}).map(s=>s.name);
    A(!nul.length,'4 : fiche, aperçu, dossier et dessin de chaque pièce',nul);
    const re=flat.filter(s=>{const t=stdStateOf(stdDoc(s).std);return !t||stdSpec(t.cat,t.st).key!==s.key;}).map(s=>s.name);
    A(!re.length&&new Set(flat.map(s=>s.key)).size===flat.length,'5 : « Modifier… » retrouve les réglages, une clé par pièce',re);
    A(/XCBM 3×44/.test(prof('XCBM 44','3030').desig)&&/XCBM L×44/.test(prof('XCBM 44','900').desig)&&/XCAN 8 Q100/.test(acc(FLX.find(r=>r[2]==='XCAN 8'),{lot:'100'}).desig),'6 : références de commande : barre de 3 m, longueur coupée, conditionnement');
    A(STD_CATS.filter(c=>c.grp==='prof'&&c.mk==='flx').length===9&&stdMkOf('rexBrk')==='rex'&&stdMkOf('flxBrk')==='flx'&&!stdCat('prof').fields[0].opts({}).some(o=>/XC|XF|XD/.test(o[0])),'7 : neuf onglets FlexLink, séparés de ceux de Rexroth');
    // ── 8. noyau : un seul solide partout
    const vb=[];docResetEmpty();asm=null;asmEnsure();const root=asm.root;
    const nSol=sh=>{const x=new occt.TopExp_Explorer_2(sh,occt.TopAbs_ShapeEnum.TopAbs_SOLID,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);let k=0;while(x.More()){k++;x.Next();}x.delete();return k;};
    const vol=sp=>{const o=(stdAddOcc(sp,root)||{}).occ;let v=0;if(!o){vb.push(sp.name+' : insertion refusée');return 0;}
      asmActivate(o.comp);
      try{const FR=occFinalShape(null);if(FR.perBody.length!==1)vb.push(sp.name+' : '+FR.perBody.length+' corps');else{const s=FR.perBody[0].shape,k=nSol(s);v=occCoqueVolume(s);if(k!==1)vb.push(sp.name+' : '+k+' solides');if(!(v>1))vb.push(sp.name+' : volume '+v);}occCleanup(FR,null);}catch(e){vb.push(sp.name+' : '+(e.message||e));}
      const er=(asmComp(o.comp).doc.features||[]).filter(f=>f.error||f.err);if(er.length)vb.push(sp.name+' : '+er.map(f=>f.name).join(', '));
      asmActivate(root);return v;};
    flat.forEach(sp=>{const v=vol(sp),o=sp.ops[0];if(o&&o.k==='prof'&&sp.ops.length===1){const e=secA(o)*o.L;if(Math.abs(v-e)/e>0.004)vb.push(sp.name+' : volume '+v.toFixed(0)+' ≠ '+e.toFixed(0));}});
    FLX.filter(r=>r[0]==='ART').forEach(r=>{const V=[-90,-30,0,90].map(a=>vol(acc(r,{ang:String(a)})));if(V.some(v=>Math.abs(v-V[0])/V[0]>0.01)&&r[2]!=='XCFJ 75 E')vb.push(r[2]+' : volume variable '+V.map(v=>v.toFixed(0)).join(' '));});
    A(!vb.length,'8 : noyau : '+flat.length+' pièces rejouées, un seul solide chacune',vb);
    // ── 9. bâtis
    const box=o=>{const p=batP(o);return batCalc(batBoxSegs(p),p);},nb=(c,k)=>c.parts.filter(q=>q.k===k).length;
    let c=box({L:1000,P:600,H:800,bas:100,serie:'XC-44'});
    A(c.p.montant==='XCBM 44'&&nb(c,'brk')===16&&nb(c,'foot')===4&&!c.warns.length,'9 : cadre XC : 16 équerres, 4 pieds',[nb(c,'brk'),nb(c,'foot'),c.warns]);
    const Rw=batRows(c.parts),csv=batCsv(Rw);
    A(Rw.prof.map(r=>r.L+'x'+r.qty).join(' ')==='912x4 800x4 512x4'&&Rw.prof[0].ref==='XCBM L×44'&&Rw.notes.some(n=>/M8.*4 montant/.test(n))&&Rw.notes.some(n=>/32 XCAN 8/.test(n))&&/Profilé XCBM 44;XCBM L×44;912;/.test(csv),'10 : liste de coupe : 912, 800, 512, références FlexLink, visserie comptée',[Rw,csv.slice(0,300)]);
    c=box({L:1000,P:600,H:800,bas:100,serie:'XC-44',montant:'XCBL 44'});
    A(nb(c,'plat')===4&&nb(c,'foot')===4&&!batRows(c.parts).notes.some(n=>/un bout \(alésage/.test(n)),'11 : montant allégé : platine d’extrémité et pied M12',c.warns);
    A(batP({serie:'XF-30',eq:'int'}).eq==='une'&&batP({serie:'XC-44',caps:'noir'}).caps==='gris'&&batP({serie:'XD-22',eqT:'45x45'}).eqT==='XDFA 22 A'&&batNorm({p:{L:900}}).p.serie==='10-45','12 : réglages d’une marque remplacés quand on passe à l’autre');
    const BR=[[[0,0,0],[0,0,1000]],[[0,0,500],[800,0,500]],[[0,0,200],[300,0,500]]];
    c=batCalc(BR,{serie:'XC-44',renfort:'XCBL 44',eq:'non',pieds:false});
    A(!nb(c,'art')&&c.warns.some(w=>/alésage central/.test(w.txt)),'13 : renfort sans alésage central : coupe en biais, prévenu',c.warns);
    const CAS={
      'XC 44, équerres et caches':[null,{serie:'XC-44',caps:'gris'}],'XC 44, équerres intérieures':[null,{serie:'XC-44',eq:'int'}],
      'XC 44, traverses filantes, deux équerres':[null,{serie:'XC-44',eq:'deux',bas:0,mode:'traverses'}],
      'XC, grandes équerres':[null,{serie:'XC-44',eqT:'XCFA 44 C',L:700,H:700,etages:1,inter:1}],
      'XC allégé, platines':[null,{serie:'XC-44',montant:'XCBL 44',traverse:'XCBL 44'}],
      'XC 64':[null,{serie:'XC-44',montant:'XCBM 64',traverse:'XCBM 64',L:700,P:500,H:700,caps:'gris'}],
      'XC 64 allégé, traverses 44×64':[null,{serie:'XC-44',montant:'XCBL 64',traverse:'XCBL 44×64',L:700,P:500,H:700}],
      'XC 88, traverses 44×88':[null,{serie:'XC-44',montant:'XCBM 88',traverse:'XCBL 44×88',L:800,P:600,H:800,bas:150,caps:'gris'}],
      'XC 88×176, caches doubles':[null,{serie:'XC-44',montant:'XCBM 88×176',traverse:'XCBM 88',L:1000,P:900,H:800,bas:150,caps:'gris'}],
      'XF 30':[null,{serie:'XF-30',caps:'gris'}],'XF cloison 2 rainures':[null,{serie:'XF-30',montant:'XFEB 30 T2'}],'XD 22':[null,{serie:'XD-22',L:300,P:300,H:300,caps:'gris'}],
      'XC, supports articulés':[BR,{serie:'XC-44'}],'XC, renfort en biais':[BR,{serie:'XC-44',fix:'biais'}],'XF, renfort en biais':[BR,{serie:'XF-30'}]};
    const kb=[];let pcs=0;
    for(const k in CAS){
      docResetEmpty();asm=null;asmEnsure();const ow=asmComp(asm.root),[segs,o0]=CAS[k],o=Object.assign({L:500,P:400,H:500,bas:100},o0);
      if(segs){segs.forEach((g,i)=>{const s=stdSketch(doc,'L'+i,'XZ',0);s.entities.push({id:skNewEid(s),t:'line',p1:addPoint(s,g[0][0],g[0][2]),p2:addPoint(s,g[1][0],g[1][2])});});o.src='sk';}
      let q=null;try{q=batApply(ow,o,null);}catch(e){kb.push(k+' : '+e.message);continue;}if(!q){kb.push(k+' : rien posé');continue;}
      const I=asmInspectRun();pcs+=I.items.length;
      if(I.items.length!==q.calc.parts.length)kb.push(k+' : '+I.items.length+' solides pour '+q.calc.parts.length+' pièces');
      I.inter.filter(x=>!/Pied/.test(x.a+x.b)&&x.v>0.01).slice(0,3).forEach(x=>kb.push(k+' : '+x.a.split(' › ').pop()+' / '+x.b.split(' › ').pop()+' '+x.v.toFixed(2)));
      I.inter.filter(x=>/Pied/.test(x.a+x.b)&&x.v>700).slice(0,2).forEach(x=>kb.push(k+' : pied '+x.a.split(' › ').pop()+' / '+x.b.split(' › ').pop()+' '+x.v.toFixed(0)));
      out.log.push('   · '+k+' : '+q.calc.parts.length+' pièces'+(q.calc.warns.length?' ('+q.calc.warns.map(w=>w.txt.slice(0,50)).join(' ; ')+')':''));
    }
    A(!kb.length,'14 : noyau : '+Object.keys(CAS).length+' bâtis FlexLink, '+pcs+' pièces, aucune interférence',kb);
    return out;
  `;
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log('=== V1.9.2 : catalogue FlexLink ===');
  (o.log||[]).forEach(m=>console.log('  ✓ '+m));
  if(o.fails&&o.fails.length){o.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
