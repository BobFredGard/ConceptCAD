// Chanfrein qui bute sur une paroi → arrêté où la fraise à chanfreiner se dégage (occChanfreinSortie, 20-60) :
// Fred, 04/12/2026, MERLIN-45-001 : « ces chanfreins qui viennent mourir sur une face verticale. C'est in-usinable
// avec une fraise à chanfreiner. […] et si on sortait la fraise juste avant d'aller toucher la face ? », « Il faut
// aussi que le chanfrein soit comme usiné ». Bloc 40 × 30 × 10 + bossage x 20..40 haut de 20 : chanfrein D1 de l'arête
// avant du dessus bas (y 0, z 10, x 0..20) qui bute sur le flanc x 20 du bossage. Fraise Ø6 pointe Ø0,5 : axe à 0,45 mm
// de la paroi, fût R3 → elle s'arrête à x 17 ; au-delà, matière rendue, empreinte conique de la fraise.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  const o=await vm.runInContext(String.raw`(async()=>{
    const out={fails:[],info:[]};const A=(c,m)=>{(c?out.info:out.fails).push(m);};
    const P=(x,y,z)=>new occt.gp_Pnt_3(x,y,z);
    const B=(x0,y0,z0,x1,y1,z1)=>new occt.BRepPrimAPI_MakeBox_3(P(x0,y0,z0),P(x1,y1,z1)).Shape();
    const mk=()=>occUnify(occFuse(B(0,0,0,40,30,10),B(20,0,0,40,30,20)));
    const S=occt.TopAbs_State;
    const etat=(sh,x,y,z)=>{const c=new occt.BRepClass3d_SolidClassifier_1();c.Load(sh);c.Perform(P(x,y,z),1e-6);const s=c.State();c.delete();return s===S.TopAbs_IN?'IN':s===S.TopAbs_OUT?'OUT':'ON';};
    const base=mk(),E=occListEdges(base);
    const e=E.find(q=>Math.abs(q.mid[0]-10)<1e-6&&Math.abs(q.mid[1])<1e-6&&Math.abs(q.mid[2]-10)<1e-6);
    A(!!e,'arête avant du dessus bas trouvée');
    const js=[{src:e.src,r:1,mid:e.mid.slice(),pts:e.pts}];
    const w=[];const s=occFilletRun(base,js,w,true,{single:false,cham:null});
    A(!!s&&occSolideValide(s),'chanfrein du noyau jusqu’à la paroi');
    const vs=occCoqueVolume(s);
    const warns=[],xf={chamfer:true};
    const q=occChanfreinSortie(base,s,js,[xf],warns);
    A(!!q,'sortie de fraise calculée');
    if(q){
      A(occSolideValide(q),'pièce valide');
      const vq=occCoqueVolume(q);
      A(vq>vs+0.5&&vq<vs+3,'matière rendue près de la paroi : +'+(vq-vs).toFixed(3)+' mm³');
      A(etat(q,10,0.2,9.9)==='OUT','chanfrein toujours là au milieu (x 10)');
      A(etat(q,16.5,0.2,9.9)==='OUT','chanfrein jusqu’à x 16,5');
      A(etat(q,19.5,0.2,9.9)==='IN','arête vive contre la paroi (x 19,5)');
      A(etat(q,0.3,0.2,9.9)==='OUT','bout libre (x 0) : chanfrein jusqu’au bout');
      A(etat(q,25,0.2,19.9)==='IN','paroi intacte');
      A(xf.outilSortie&&xf.outilSortie.d===6&&xf.outilSortie.dt===0.5,'fraise retenue avec la fonction : Ø6 pointe Ø0,5');
      A(warns.some(m=>/arrêté avant la paroi/.test(m)),'message « arrêté avant la paroi »');
    }
    // « Jusqu'à la face » et deux distances : inchangé
    A(occChanfreinSortie(base,s,js,[{chamfer:true,fin:'face'}],[])===null,'« Jusqu’à la face » : chanfrein du noyau gardé');
    A(occChanfreinSortie(base,s,js,[{chamfer:true,cmode:'d2',cd2:2}],[])===null,'deux distances : chanfrein du noyau gardé');
    // fraise plus petite (Ø4) : s'arrête plus près de la paroi
    {const q4=occChanfreinSortie(base,s,js,[{chamfer:true,outilSortie:{d:4,dt:0.5}}],[]);
     A(!!q4&&etat(q4,18,0.2,9.9)==='OUT'&&etat(q4,19.7,0.2,9.9)==='IN','fraise Ø4 : chanfrein jusqu’à x 18, arête vive à 19,7');}
    // fraise trop petite pour D1 (Ø3 : cône de Ø0,5 à Ø3, il faut au moins Ø2,9 + 0,1) : chanfrein du noyau gardé
    A(occChanfreinSortie(base,s,js,[{chamfer:true,outilSortie:{d:2.8,dt:0.5}}],[])===null,'fraise trop petite : chanfrein du noyau gardé');
    // arête sans paroi au bout : rien à faire
    {const b2=B(0,0,0,40,30,10),E2=occListEdges(b2),e2=E2.find(q=>Math.abs(q.mid[0]-20)<1e-6&&Math.abs(q.mid[1])<1e-6&&Math.abs(q.mid[2]-10)<1e-6);
     const j2=[{src:e2.src,r:1,mid:e2.mid.slice(),pts:e2.pts}],s2=occFilletRun(b2,j2,[],true,{single:false,cham:null});
     A(occChanfreinSortie(b2,s2,j2,[{chamfer:true}],[])===null,'pas de paroi : chanfrein du noyau gardé');}
    return out;})()`,ctx);
  o.info.forEach(m=>console.log('  ✓ '+m));
  if(o.fails.length){console.log('ECHECS :');o.fails.forEach(m=>console.log('  x '+m));process.exit(1);}
  console.log('TOUT EST CONFORME');
  process.exit(0);
})().catch(e=>{console.log('FATAL/FAIL',String((e&&e.stack)||e).slice(0,900));process.exit(1);});
