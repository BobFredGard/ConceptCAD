// V1.26.0 : COURBES GUIDES du lissage (src/75-lissage-guides.js) sur le noyau OCCT réel.
// Formes au volume connu : tonneau, ellipse, coude de tore ; guide touchée, refus, document, repli.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
let ko=0;const A=(c,m)=>{if(!c)ko++;console.log((c?'  ✓ ':'  ✗ ')+m);};
const pres=(a,b,t)=>Math.abs(a-b)<=(t||1e-5)*Math.abs(b);
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  const o=JSON.parse(vm.runInContext(`(()=>{const out={};
    const vol=s=>{const G=new occt.GProp_GProps_1();occt.BRepGProp.VolumeProperties_1(s,G,false,false,false);const m=G.Mass();G.delete();return m;};
    const fin=()=>{markDirty();rebuild();const R=occFinalShape(null),r={v:R.shape?vol(R.shape):null,m:R.msgs.slice(0,3)};
      if(R.shape){const a=new occt.BRepCheck_Analyzer(R.shape,true);r.ok=a.IsValid_2();a.delete();occCleanup(R,null);}return r;};
    const car=(id,z,c)=>({op:'sketch',id,name:id,plane:'XY',offset:z,shapes:[{rect:[-c/2,-c/2,c/2,c/2]}]});
    const rond=(id,z,r)=>({op:'sketch',id,name:id,plane:'XY',offset:z,shapes:[{circle:[0,0,r]}]});
    // esquisse de guides : arcs donnés par leurs bouts et un point de passage, en coordonnées MONDE
    const guide=(id,plane,arcs)=>{
      const r=mfScriptRun([{op:'sketch',id,name:id,plane,shapes:[{line:[0,0,1,1]}]}]);if(!r.ok)throw new Error(r.error);
      const sk=doc.sketches[doc.sketches.length-1],B=sketchBasis(sk),D=(a,b)=>a[0]*b.x+a[1]*b.y+a[2]*b.z;
      sk.entities=[];sk.points={};sk.constraints=[];sk.dims=[];
      const loc=w=>{const q=[w[0]-B.o.x,w[1]-B.o.y,w[2]-B.o.z];return{x:D(q,B.u),y:D(q,B.v)};};
      arcs.forEach((a,k)=>{
        if(a.length!==3||a.ligne){a.map(loc).forEach((p,i)=>{sk.points['p'+k+'_'+i]=p;if(i)sk.entities.push({id:'l'+k+'_'+i,t:'line',p1:'p'+k+'_'+(i-1),p2:'p'+k+'_'+i});});return;}
        const[p,m,q]=a.map(loc),d=2*(p.x*(m.y-q.y)+m.x*(q.y-p.y)+q.x*(p.y-m.y)),n=z=>z.x*z.x+z.y*z.y;
        const c={x:(n(p)*(m.y-q.y)+n(m)*(q.y-p.y)+n(q)*(p.y-m.y))/d,y:(n(p)*(q.x-m.x)+n(m)*(p.x-q.x)+n(q)*(m.x-p.x))/d};
        const ccw=(m.x-p.x)*(q.y-p.y)-(m.y-p.y)*(q.x-p.x)>0;
        sk.points['c'+k]=c;sk.points['a'+k]=ccw?p:q;sk.points['b'+k]=ccw?q:p;
        sk.entities.push({id:'g'+k,t:'arc',pc:'c'+k,pa:'a'+k,pb:'b'+k,r:Math.hypot(p.x-c.x,p.y-c.y)});});
      return sk;};
    // go(sections, guides, options du lissage) ; guides = [[id, plan, arcs]]
    const go=(S,G,opt)=>{let r=mfScriptRun([{op:'new',name:'t'}].concat(S));if(!r.ok)return{err:r.error};
      G.forEach(g=>guide(...g));
      r=mfScriptRun([Object.assign({op:'loft',id:'l',sketches:S.filter(s=>s.op==='sketch').map(s=>s.id),guides:G.map(g=>g[0])},opt||{})]);
      return r.ok?fin():{err:r.error};};
    const ecart=P=>{const R=occFinalShape(null);let m=0;P.forEach(p=>{
      const g=new occt.gp_Pnt_3(p[0],p[1],p[2]),mv=new occt.BRepBuilderAPI_MakeVertex(g),v=mv.Vertex(),ex=new occt.TopExp_Explorer_2(R.shape,occt.TopAbs_ShapeEnum.TopAbs_SHELL,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
      const d=new occt.BRepExtrema_DistShapeShape_2(v,ex.Current(),occt.Extrema_ExtFlag.Extrema_ExtFlag_MIN,occt.Extrema_ExtAlgo.Extrema_ExtAlgo_Grad);m=Math.max(m,d.Value());});
      occCleanup(R,null);return m;};
    // arc x = ±g(z), de 10 à 10 sur z 0..40, 14 au milieu
    const rr=(16+400)/8,g=z=>14-rr+Math.sqrt(rr*rr-(z-20)*(z-20));
    const som=h=>{let s=0;const N=4000;for(let i=0;i<=N;i++)s+=h(g(40*i/N))*(i&&i<N?(i%2?4:2):1);return s*40/N/3;};
    const X=[[[10,0,0],[14,0,20],[10,0,40]],[[-10,0,0],[-14,0,20],[-10,0,40]]],Y=X.map(a=>a.map(p=>[0,p[0],p[2]]));
    const pts=[];for(let i=1;i<24;i++){const z=40*i/24;pts.push([g(z),0,z],[-g(z),0,z]);}
    const t0=Date.now();
    out.ellipse=go([rond('a',0,10),rond('b',40,10)],[['gx','XZ',X]]);out.ellipse.t=som(x=>Math.PI*10*x);out.ellipse.e=ecart(pts);
    out.tonneau=go([rond('a',0,10),rond('b',40,10)],[['gx','XZ',X],['gy','YZ',Y]]);out.tonneau.t=som(x=>Math.PI*x*x);out.tonneau.e=ecart(pts.concat(pts.map(p=>[0,p[0],p[2]])));
    out.rect=go([car('a',0,20),car('b',40,20)],[['gx','XZ',X]]);out.rect.t=som(x=>40*x);out.rect.e=ecart(pts);
    out.une=go([car('a',0,20),car('b',40,20)],[['gx','XZ',[X[0]]]]);out.une.t=som(x=>20*(10+x));out.une.e=ecart(pts.filter(p=>p[0]>0));
    const f=doc.features[0];out.nom=f.name;out.use=[skUsedBy(f,f.guides[0]),featSketchIds(f).length,loftIds(f).length];
    out.cachee=doc.sketches[2].visible===false;out.hote=tlHostFeatureOfSketch(doc.sketches[2])===f;
    const s0=featSig(f);doc.sketches[2].entities[0].r+=0;Object.values(doc.sketches[2].points)[0].x+=0.5;out.sig=featSig(f)!==s0;Object.values(doc.sketches[2].points)[0].x-=0.5;
    {let p=null;const F0=THREE.Float32BufferAttribute;THREE.Float32BufferAttribute=function(a){p=p||a;};legacyLoftGeos(f);THREE.Float32BufferAttribute=F0;let m=-1e9,n=1e9;for(let i=0;i<p.length;i+=3){m=Math.max(m,p[i]);n=Math.min(n,p[i]);}out.mesh=[m,n];}
    out.droites=go([car('a',0,20),car('b',40,10)],[['gx','XZ',[Object.assign([[10,0,0],[5,0,40]],{ligne:1})]]]);out.droites.t=40/3*(400+200+100);
    // coude : quart de tore, rayon moyen 30, tube 8 ; sections XY et plan x = 30 (YZ décalé)
    const q=Math.SQRT1_2,c=R=>[[30-R,0,0],[30-R*q,0,R*q],[30,0,R]];
    out.coude=go([{op:'sketch',id:'a',name:'a',plane:'XY',shapes:[{circle:[0,0,8]}]},{op:'sketch',id:'b',name:'b',plane:'YZ',offset:30,shapes:[{circle:[0,30,8]}]}],[['gx','XZ',[c(22),c(38)]]]);
    out.coude.t=Math.PI*64*30*Math.PI/2;out.coude.b=sketchBasis(doc.sketches[1]);
    out.tremie=go([car('a',0,20),rond('b',40,10)],[['gx','XZ',X]]);out.tremie.e=ecart(pts);
    out.trois=go([rond('a',0,10),rond('m',20,14),rond('b',40,10)],[['gx','XZ',X],['gy','YZ',Y]]);out.trois.t=out.tonneau.t;out.trois.e=ecart(pts);
    out.ms=Date.now()-t0;
    // 4 guides dont une seule bombe : les trois autres restent suivies
    out.reste=go([rond('a',0,10),rond('b',40,10)],[['gx','XZ',X.slice(0,1).concat([Object.assign([[-10,0,0],[-10,0,40]],{ligne:1})])],['gy','YZ',[1,-1].map(k=>Object.assign([[0,10*k,0],[0,10*k,40]],{ligne:1}))]]);
    out.reste.e=ecart(pts.map(p=>p[0]>0?p:[-10,0,p[2]]).concat(pts.map(p=>[0,10*Math.sign(p[0]),p[2]])));
    // guide spline, tangente au plan de la première section ; contour à coins arrondis (8 traits)
    const spl=(id,L)=>{const sk=guide(id,'XZ',[Object.assign(L.slice(0,2),{ligne:1})]),B=sketchBasis(sk);sk.entities=[{id:'s',t:'spline',pts:L.map((w,i)=>{sk.points['s'+i]={x:w[0]*B.u.x+w[2]*B.u.z,y:w[0]*B.v.x+w[2]*B.v.z};return's'+i;})}];return sk;};
    mfScriptRun([{op:'new',name:'t'},rond('a',0,10),rond('b',40,10)]);const ks=spl('gs',[[10,0,0],[15,0,8],[13,0,25],[10,0,40]]);
    {const r=mfScriptRun([{op:'loft',sketches:['a','b'],guides:['gs']}]);out.spline=r.ok?fin():{err:r.error};const g=lgCourbes(ks.id).L[0],L=[];for(let i=1;i<30;i++)L.push(lgAt(g,g.m*i/30));if(r.ok)out.spline.e=ecart(L);}
    // guide dans une esquisse 3D, sortant de son plan
    mfScriptRun([{op:'new',name:'t'},rond('a',0,10),rond('b',40,10)]);
    {const s={id:'e3t',name:'G3',seq:9,visible:true,pts:{a:[10,0,0],b:[13,3,13],c:[13,-2,27],d:[10,0,40]},lines:[],ents:[],rels:[],dims:[]};doc.esq3d=[s];e3cPush(s,{t:'spline',pts:['a','b','c','d']});
      const o={type:'loft',sketchId:doc.sketches[0].id,secs:[doc.sketches[1].id],guides:['e3t'],op:'add'},ck=loftCheck(o);
      if(ck.ok){loftCreate(o);out.trois3d=fin();const g=lgCourbes('e3t').L[0],L=[];for(let i=1;i<30;i++)L.push(lgAt(g,g.m*i/30));out.trois3d.e=ecart(L);}else out.trois3d={err:ck.msg};}
    // une seule esquisse 3D, quatre splines séparées : deux miroirs d'une même courbe, aux coins (Fred, 20/12)
    mfScriptRun([{op:'new',name:'t'},{op:'sketch',id:'a',name:'a',plane:'XY',offset:0,shapes:[{rect:[-52,-30,52,30]}]},car('b',50,36)]);
    {const s=e3Norm([{id:'e3q',name:'G4',seq:50,visible:true,cao:true,pts:{p1:[18,-18,50],p2:[21,-19.5,33.5],p3:[40,-27,21],p4:[52,-30,0],p6:[52,-30,-12],p8:[18,-18,67]},lines:[{id:'l7',a:'p4',b:'p6',aux:true},{id:'l9',a:'p1',b:'p8',aux:true}],
        ents:[{id:'e5',t:'spline',pts:['p1','p2','p3','p4']}],rels:[],dims:[],reps:[{id:'q16',mode:'mir',src:['e5'],pm:{},pl:'YZ'},{id:'q24',mode:'mir',src:['q16'],pm:{},pl:'XZ'}]}])[0];
      e3rSuit(s);doc.esq3d=[s];const o={type:'loft',sketchId:doc.sketches[0].id,secs:[doc.sketches[1].id],guides:['e3q'],op:'add'},ck=loftCheck(o);
      if(ck.ok){const n=ck.guides.G.length;loftCreate(o);out.quatre=fin();out.quatre.n=n;const L=[];lgCourbes('e3q').L.forEach(g=>{for(let i=1;i<20;i++)L.push(lgAt(g,g.m*i/20));});out.quatre.e=ecart(L);}else out.quatre={err:ck.msg};
      // courbe par courbe : la même forme avec les quatre ; retirer, reprendre, deux fois la même
      const R=lgProposables('e3q').map(g=>g.cle),F=doc.features[0];out.cles=R;F.guides=R.slice();out.une4=fin();out.une4.n=loftCheck(F).guides.G.length;
      out.bascule=[lgBascule({guides:['e3q']},R[1]).join()===[R[0],R[2],R[3]].join(),lgBascule({guides:[R[0]]},R[2]).join()===[R[0],R[2]].join(),lgBascule({guides:[R[0],R[2]]},R[0]).join()===R[2]];
      out.bis=loftCheck(Object.assign({},F,{guides:['e3q',R[0]]})).msg;
      F.guides=[R[0],R[2]];out.deux=fin();out.sigC=(()=>{const a=featSig(F);F.guides=[R[0],R[3]];return a!==featSig(F);})();F.guides=[R[0],R[2]];
      const av=e3cEnts(s).map(e=>e.id).join();e3rSuit(s);out.ids=av===e3cEnts(s).map(e=>e.id).join();
      {const r=mfScriptRun([{op:'pattern',features:[F.id],type:'linear',count:2,distance:200,axis:'X'}]);const k=doc.features.find(x=>x.type==='loft'&&x.repeatId);out.repC=r.ok&&k?[loftCheck(k).ok,k.guides.length,k.guides.every((g,i)=>g!==F.guides[i]&&g.split('#')[1]===F.guides[i].split('#')[1])]:r.error;}
      out.morte=loftCheck(Object.assign({},F,{guides:['e3q#zz']})).msg;
      e3AddLine(s,s.pts.p1,[0,0,80]);e3AddLine(s,s.pts.p1,[0,0,90]);out.branche=lgCourbes('e3q').err;out.seul=lgCourbes('e3q#e5').L.map(g=>g.m).join();}
    // capot : grandes cotes, sections inégales, deux silhouettes et un profil de toit
    const cap=(id,x,l,h)=>({op:'sketch',id,name:id,plane:'XY',offset:x,shapes:[{poly:[[-l,0],[l,0],[l*.9,h*.8],[l*.4,h],[-l*.4,h],[-l*.9,h*.8]]}]});
    out.capot=go([cap('a',0,600,250),cap('b',300,680,330),cap('c',1000,740,400)],[['gz','YZ',[[[0,250,0],[0,330,300],[0,400,1000]]]],['gl','XZ',[[[600,0,0],[680,0,300],[740,0,1000]],[[-600,0,0],[-680,0,300],[-740,0,1000]]]]]);
    out.capot.ms=Date.now()-t0-out.ms;
    // point de spline déplacé : la pièce suit (guide, puis profil d'une extrusion)
    mfScriptRun([{op:'new',name:'t'},rond('a',0,10),rond('b',40,10)]);
    {const k=spl('gs',[[10,0,0],[15,0,8],[13,0,25],[10,0,40]]);mfScriptRun([{op:'loft',sketches:['a','b'],guides:['gs']}]);const a=fin().v;k.points.s1.x*=1.2;out.suitG=[a,fin().v];}
    mfScriptRun([{op:'new',name:'t'},{op:'sketch',id:'a',name:'a',plane:'XY',shapes:[{line:[0,0,40,0]}]}]);
    {const k=doc.sketches[0],l=k.entities[0];k.points.m1={x:30,y:15};k.points.m2={x:10,y:15};k.entities.push({id:'sp',t:'spline',pts:[l.p2,'m1','m2',l.p1]});
      mfScriptRun([{op:'extrude',sketch:k.id,distance:10}]);const a=fin().v;k.points.m1.y=30;out.suitE=[a,fin().v];}
    // découpe guidée dans un bloc
    out.coupe=go([{op:'sketch',id:'z',plane:'XY',name:'z',shapes:[{rect:[-30,-30,30,30]}]},{op:'extrude',sketch:'z',distance:40},rond('a',0,10),rond('b',40,10)],[['gx','XZ',X]],{sketches:['a','b'],cut:true});out.coupe.t=144000-out.ellipse.t;
    // guide supprimée : le lissage reste, l'erreur est dite
    {const L=doc.features.find(x=>x.type==='loft');out.garde=loftIds(L).indexOf(L.guides[0])<0;doc.sketches=doc.sketches.filter(s=>s.id!==L.guides[0]);out.perdue=loftCheck(L).msg;}
    out.mir=go([rond('a',0,10),rond('b',40,10)],[['gx','XZ',X]]);
    {const r=mfScriptRun([{op:'pattern',features:[doc.features[0].id],type:'linear',count:2,distance:60,axis:'X'}]);
      out.rep=r.ok?fin():{err:r.error};const k=doc.features.find(x=>x.type==='loft'&&x.repeatId);out.repG=!!k&&k.guides.length===1&&k.guides[0]!==doc.features[0].guides[0];}
    const S=[car('a',0,20),car('b',40,20)];
    out.loin=go(S,[['gx','XZ',[[[10,0,0],[14,0,20],[10.5,0,40]]]]]).err;
    out.court=go(S,[['gx','XZ',[Object.assign([[10,0,0],[10,0,30]],{ligne:1})]]]).err;
    out.vif=go(S,[['gx','XZ',[[[10,0,0],[14,0,15],[14,0,25],[10,0,40]]]]]).err;
    out.retour=go(S,[['gx','XZ',[[[10,0,0],[60,0,20],[10,0,40]]]]]).err;
    out.droit=go(S,[['gx','XZ',X]],{ruled:true}).err;
    out.double=go(S,[['gx','XZ',X]],{guides:['gx','gx']}).err;
    out.section=go(S,[['gx','XZ',X]],{guides:['a']}).err;
    out.sans=go([rond('a',0,10),rond('m',20,14),rond('b',40,10)],[]);out.sansG='guides' in doc.features[0];
    return JSON.stringify(out);})()`,ctx));
  const V=(k,t)=>A(o[k].v!=null&&pres(o[k].v,o[k].t,t)&&o[k].ok&&!o[k].m.length,k+' : '+o[k].v+' pour '+o[k].t+' '+(o[k].err||o[k].m));
  ['ellipse','tonneau','rect','une','droites','coude','trois'].forEach(k=>V(k,1e-4));
  ['ellipse','tonneau','rect','une','tremie','trois'].forEach(k=>A(o[k].e<0.01,k+' : guide suivie à '+o[k].e+' mm'));
  V('coupe',1e-4);
  ['reste','spline','trois3d','quatre','capot'].forEach(k=>A(o[k].ok&&!o[k].m.length&&!(o[k].e>=0.01),k+' : solide valide, volume '+o[k].v+', guides à '+o[k].e+' mm '+(o[k].err||o[k].m)+(o[k].ms?' '+o[k].ms+' ms':'')));
  A(o.quatre.n===4,'une esquisse 3D à quatre courbes séparées : '+o.quatre.n+' guides');A(/ramifie/.test(o.branche),'embranchement dit : '+o.branche);
  A(o.une4.ok&&o.une4.n===4&&pres(o.une4.v,o.quatre.v,1e-9),'les quatre, une par une : même volume '+o.une4.v+' '+o.une4.m);A(o.bascule.every(x=>x),'prendre, retirer : '+o.bascule);A(/deux fois/.test(o.bis),'esquisse entière et une de ses courbes : '+o.bis);
  A(o.deux.ok&&!o.deux.m.length&&Math.abs(o.deux.v-o.quatre.v)>1,'deux courbes sur quatre : '+o.deux.v+' '+o.deux.m);A(o.sigC&&o.ids,'signature, numéros des copies stables : '+o.sigC+' '+o.ids);
  A(o.repC&&o.repC.join()==='true,2,true','courbes choisies reprises par la répétition : '+o.repC);A(/n’existe plus/.test(o.morte)&&o.seul==='1','courbe disparue ; trait seul d’un tracé ramifié : '+o.morte+' '+o.seul);
  A(o.suitG[1]>o.suitG[0]+100,'point d’une guide spline déplacé : la pièce suit '+o.suitG);
  A(o.suitE[1]>o.suitE[0]+100,'point d’un profil spline déplacé : l’extrusion suit '+o.suitE);
  A(o.garde&&/introuvable/.test(o.perdue),'guide supprimée : '+o.perdue);
  A(o.tremie.ok&&!o.tremie.m.length,'carré → rond guidé : solide valide '+(o.tremie.err||o.tremie.m));
  A(o.nom==='Lissage · 2 sections, guidé'&&o.use.join()==='true,3,2'&&o.cachee&&o.hote,'nom, esquisses utilisées, guide masquée et rattachée : '+o.nom+' '+o.use);
  A(o.sig,'modifier une guide change la signature');
  A(Math.abs(o.mesh[0]-14)<0.05&&Math.abs(o.mesh[1]+10)<0.01,'repli maillage guidé, côté opposé en place : '+o.mesh);
  A(o.rep.v!=null&&pres(o.rep.v,2*o.mir.v,1e-5)&&o.repG,'répétition : guides copiées ('+o.rep.v+') '+(o.rep.err||o.rep.m));
  A(/ne touche pas/.test(o.loin)&&/0,5/.test(o.loin)&&/« b »/.test(o.loin),'guide à côté : '+o.loin);
  A(/ne touche pas/.test(o.court)&&/10/.test(o.court),'guide trop courte : '+o.court);
  A(/angle vif/.test(o.vif),'angle vif : '+o.vif);
  A(/revient en arrière/.test(o.retour),'retour : '+o.retour);
  A(/droit/i.test(o.droit)&&/deux fois/.test(o.double)&&/section/.test(o.section),'refus : '+[o.droit,o.double,o.section].join(' | '));
  A(o.sans.ok&&!o.sansG,'sans guide : lissage d’avant');
  console.log('  durée des 9 lissages : '+o.ms+' ms');
  console.log(ko?'✗ '+ko+' échec(s)':'✓ courbes guides : tout est bon');process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
