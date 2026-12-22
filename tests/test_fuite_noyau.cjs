// FUITE DU NOYAU : les objets rendus par OCCT sont des COPIES à libérer une par une, et rien ne le fait
// à notre place. Retour utilisateur : RAM à 95 %, de plus en plus chargée à force de travailler sur un
// solide. Mesuré sur Cache Piles avant correction : 2 011 objets perdus par rejeu au repos et 18 600 par
// cote modifiée, dont des copies de formes qui gardent en vie géométrie et maillage des solides supprimés.
// Ici chaque objet du noyau est suivi de sa création à sa libération, sur une pièce réelle.
const fs=require('fs'),vm=require('vm'),path=require('path');
const ROOT=path.join(__dirname,'..');
const vivants=new Map();let actif=false;
class Suivi{
  register(obj,info,jeton){
    if(!actif)return;
    const L=Error.stackTraceLimit;Error.stackTraceLimit=40;const st=new Error().stack;Error.stackTraceLimit=L;
    vivants.set(jeton,st);
  }
  unregister(jeton){vivants.delete(jeton);}
}
globalThis.FinalizationRegistry=Suivi;
const {loadApp}=require('./appvm.cjs');
const lireProjet=require('./lire-projet.cjs');
let ko=0;
const A=(c,m)=>{if(!c){ko++;console.log('  ✗ '+m);}else console.log('  ✓ '+m);};
// Ce que les caches gardent exprès (points de contrôle, outils) passe par occShapeCopy ; les poignées
// nées dans le noyau lui-même n'ont pas de ligne de l'application : le ramasse-miettes s'en charge.
// V0.96.1 : les facettes gardées face par face (20-25) gardent aussi, exprès, la triangulation et les polygones
// d'arêtes de chaque face (occFacePrise) ; occFaceMemoLibere les rend — contrôlé plus bas, cache vidé.
const garde=st=>/occShapeCopy|occFacePrise/.test(st)||!/ConceptCAD\.html/.test(st);
const prises=()=>{let n=0;for(const st of vivants.values())if(/occFacePrise/.test(st))n++;return n;};
const lieux=()=>{const t={};for(const st of vivants.values()){if(garde(st))continue;
  const m=/at (?:new )?(\S*) ?\(?[^\n]*ConceptCAD\.html:(\d+)/.exec(st);const k=m?(m[1]||'?')+':'+m[2]:'?';t[k]=(t[k]||0)+1;}
  return Object.entries(t).sort((a,b)=>b[1]-a[1]).slice(0,8).map(x=>x[1]+' × '+x[0]).join(', ');};
const oublis=()=>{let n=0;for(const st of vivants.values())if(!garde(st))n++;return n;};
(async()=>{
  // La colle d'OCCT 8 n'inscrit que les poignées intelligentes : ici, tous les objets.
  const real=await require('./noyau.cjs').charger({colle:s=>s.replace(/[\w$]+\.Eb&&([\w$]+)\.register\(/,'$1.register(')});
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  sandbox.__compte=()=>oublis();
  // Le mouchard doit voir un objet ordinaire : si la colle change, le test ne passe plus à vide.
  actif=true;const t=new real.gp_Pnt_1();const vu=vivants.size===1;t.delete();const libere=vivants.size===0;actif=false;
  console.log('=== Fuite du noyau (objets créés et jamais libérés) ===');
  A(vu&&libere,'le mouchard suit les objets du noyau ('+(vu?'création vue':'création INVISIBLE')+', '+(libere?'libération vue':'libération INVISIBLE')+')');
  sandbox.__json=lireProjet(path.join(ROOT,'Exemples','Cache Piles.conceptcad'));
  await vm.runInContext(String.raw`(async()=>{
    const raw=JSON.parse(__json);
    if(raw.doc)await bundleRestore(__json,{rebuild:false});else await deserialise(__json,{rebuild:false});
    markDirty();rebuild();markDirty();rebuild();
  })()`,ctx);
  const tours=async code=>{vivants.clear();actif=true;await vm.runInContext('(async()=>{'+code+'})()',ctx);actif=false;};
  await tours('for(let i=0;i<3;i++){markDirty();rebuild();}');
  const repos=oublis();
  A(repos<=3,'rejeu sans changement : '+repos+' objet(s) oublié(s) en 3 tours (2 011 par tour avant)'+' — '+lieux());
  await tours(`const f=doc.features.filter(f=>f.type==='extrude'&&+f.distance&&!f.repeatId)[0];const d=+f.distance;
    for(let i=1;i<=3;i++){f.distance=d+Math.sign(d)*0.01*i;markDirty();rebuild();}f.distance=d;`);
  const modif=oublis();
  A(modif<=9,'cote modifiée : '+modif+' objet(s) oublié(s) en 3 tours (18 600 par tour avant)'+' — '+lieux());
  // V1.20.0 : tôlerie, calcul + déplié, et refus (rayon trop grand)
  await tours(`const p=new occt.gp_Pnt_3(0,0,0),q=new occt.gp_Pnt_3(100,80,30),m=new occt.BRepPrimAPI_MakeBox_3(p,q),s=m.Shape();[m,p,q].forEach(o=>o.delete());
    const L=occSubShapes(s,'TopAbs_FACE').map(h=>{const r=occFaceRef(h);h.delete();return r;}),bas=L.find(r=>r.n[2]<-0.9),haut=L.find(r=>r.n[2]>0.9);
    for(const ray of [2,2,40]){const f={type:'xshell',kind:'tole',base:bas,faces:[haut],plies:[],fendues:[],thick:2,ray,jeu:0.2,kf:0.44,deja:false,dents:2,detache:1,morceaux:2},r=occApplyTole(occShapeCopy(s),f);if(!r.fatal)tolDeplier(r.shape,f);r.shape.delete();}s.delete();`);
  A(oublis()===0,'tôlerie et déplié : '+oublis()+' objet(s) oublié(s)'+' — '+lieux());
  // Le tas du noyau se stabilise : cache plein, plus de montée (128 → 221 Mo avant, en 60 modifications)
  await vm.runInContext(`(async()=>{const f=doc.features.filter(f=>f.type==='extrude'&&+f.distance&&!f.repeatId)[0];const d=+f.distance;
    for(let i=1;i<=8;i++){f.distance=d+Math.sign(d)*0.1*i;markDirty();rebuild();}f.distance=d;globalThis.__h0=occt.HEAP8.length;
    for(let i=1;i<=24;i++){f.distance=d+Math.sign(d)*0.2*i;markDirty();rebuild();}f.distance=d;globalThis.__h1=occt.HEAP8.length;})()`,ctx);
  const h0=vm.runInContext('__h0',ctx)/1048576,h1=vm.runInContext('__h1',ctx)/1048576;
  A(h1<=h0,'tas du noyau stable sur 24 modifications de plus : '+h0.toFixed(0)+' → '+h1.toFixed(0)+' Mo');
  // Barquette : autres fonctions (déplacement de face, dépouille, balayage, scission) ; 2 420 objets par modification avant
  sandbox.__json=lireProjet(path.join(ROOT,'tests','fixtures','barquette-exemple.conceptcad'));
  await vm.runInContext(String.raw`(async()=>{const raw=JSON.parse(__json);
    if(raw.doc)await bundleRestore(__json,{rebuild:false});else await deserialise(__json,{rebuild:false});
    markDirty();rebuild();})()`,ctx);
  await tours("const P=doc.params.find(x=>x.name==='largeur_barquette');for(let i=1;i<=2;i++){parSetParam(P,String(165+0.01*i));markDirty();rebuild();}");
  const barq=oublis();
  {const avant=prises();vm.runInContext('occFaceMemoClear()',ctx);
    A(avant>0&&prises()===0,'facettes gardées : '+avant+' poignées tenues par le cache, '+prises()+' après l’avoir vidé');}
  A(barq<=20,'Barquette, cote modifiée : '+barq+' objet(s) oublié(s) en 2 tours — '+lieux());
  // Chanfrein « sortie de fraise » (occChanfreinSortie, V1.3.50) : boîtes des faces, fraise d'essai, jeu contre la
  // paroi — chaque copie rendue par le noyau est libérée. Bloc + bossage, chanfrein qui bute sur le flanc.
  await tours(String.raw`const P=(x,y,z)=>new occt.gp_Pnt_3(x,y,z);
    const B=(x0,y0,z0,x1,y1,z1)=>{const a=P(x0,y0,z0),b=P(x1,y1,z1),m=new occt.BRepPrimAPI_MakeBox_3(a,b),r=m.Shape();a.delete();b.delete();m.delete();return r;};
    const b1=B(0,0,0,40,30,10),b2=B(20,0,0,40,30,20),fu=occFuse(b1,b2),base=occUnify(fu);
    const E=occListEdges(base),e=E.find(q=>Math.abs(q.mid[0]-10)<1e-6&&Math.abs(q.mid[1])<1e-6&&Math.abs(q.mid[2]-10)<1e-6);
    const js=[{src:e.src,r:1,mid:e.mid.slice(),pts:e.pts}];
    const s=occFilletRun(base,js,[],true,{single:false,cham:null});
    globalThis.__avantCh=__compte();
    const q=occChanfreinSortie(base,s,js,[{chamfer:true}],[]);
    globalThis.__okCh=!!q;if(q&&q!==s)q.delete();
    globalThis.__apresCh=__compte();`);
  {const av=vm.runInContext('__avantCh',ctx),ap=vm.runInContext('__apresCh',ctx);
    A(vm.runInContext('__okCh',ctx)&&ap-av<=2,'chanfrein « sortie de fraise » : '+(ap-av)+' objet(s) oublié(s) par calcul — '+lieux());}
  // V1.35.1 : copie de la pièce « sans perçages » (faoSdBoucher) — la forme rendue par la fusion était copiée
  // puis oubliée : une forme entière restait en vie à chaque reconstruction de la copie. Bloc percé de part en part.
  await tours(String.raw`const p=new occt.gp_Pnt_3(0,0,0),q=new occt.gp_Pnt_3(60,40,20),mb=new occt.BRepPrimAPI_MakeBox_3(p,q),bloc=mb.Shape();
    const o=new occt.gp_Pnt_3(30,20,-5),dz=new occt.gp_Dir_4(0,0,1),ax=new occt.gp_Ax2_3(o,dz),mc=new occt.BRepPrimAPI_MakeCylinder_3(ax,4,30),cy=mc.Shape();
    const cu=new occt.BRepAlgoAPI_Cut_3(bloc,cy),perce=cu.Shape();[mb,p,q,o,dz,ax,mc,cy,bloc,cu].forEach(x=>x.delete());
    globalThis.__avantSd=__compte();
    const B=faoSdBoucher(perce,20,null);
    globalThis.__nSd=B?B.n:-1;globalThis.__volSd=B&&B.shape?occShapeVolume(B.shape):0;
    if(B&&B.shape)B.shape.delete();
    globalThis.__apresSd=__compte();perce.delete();`);
  {const av=vm.runInContext('__avantSd',ctx),ap=vm.runInContext('__apresSd',ctx),n=vm.runInContext('__nSd',ctx),v=vm.runInContext('__volSd',ctx);
    A(n===1&&Math.abs(v-48000)<1,'copie « sans perçages » : le trou est bouché ('+n+' trou, volume '+v.toFixed(0)+' mm³)');
    A(ap-av===0,'copie « sans perçages » : '+(ap-av)+' objet(s) oublié(s) par reconstruction — '+lieux());}
  // Append rend une copie, oubliée partout jusqu'en V0.65 : passer par occAjoute (mémoire mesurée dans test_barquette_120)
  const nus=fs.readdirSync(path.join(ROOT,'src')).filter(f=>/\.js$/.test(f)).flatMap(f=>fs.readFileSync(path.join(ROOT,'src',f),'utf8').split('\n').filter(l=>/\.Append(_\d)?\(/.test(l)&&!/function occAjoute/.test(l)).map(l=>f+' : '+l.trim().slice(0,80)));
  A(!nus.length,'aucun ajout direct à une liste du noyau'+(nus.length?' — '+nus.join(' | '):''));
  console.log(ko?'ÉCHEC : '+ko:'*** TOUT PASSE ***');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
