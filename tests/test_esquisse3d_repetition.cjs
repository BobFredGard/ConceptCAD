// RÉPÉTITION DANS L'ESQUISSE 3D DU MODE CAO (V1.30.0, src/54-esquisse-3d-repetition) : linéaire, grille, circulaire,
// symétrie, motif de motif ; copies exactes (arcs, cercles, splines à poignée, texte), qui suivent l'original et
// entraînent ce qui s'y accroche ; exemplaires enlevés, congé et ajustement repris, formules, relecture d'un fichier.
'use strict';
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
const {ctx}=loadApp();
const R=function(){
  const P=[],ATT=[],att=(ok,m)=>{if(ok)P.push('  ✓ '+m);else ATT.push(m);};
  const neuf=()=>{const s={id:'e3'+P.length+'_'+ATT.length,name:'E',visible:true,at:null,seq:1,pts:{},lines:[],ents:[],rels:[],dims:[],cao:true};doc.esq3d=[s];return s;};
  const prox=(A,B,e)=>e3Len(e3Sub(A,B))<(e||1e-5),cop=(s,r)=>s.lines.concat(s.ents).filter(e=>e.rep===r),suit=s=>{const ok=e3rSuit(s);e3Weld(s);e3RefVals(s);return ok;};
  const rep=(s,o)=>{const r=Object.assign({id:'q'+s.seq++,pm:{}},o);s.reps=(s.reps||[]).concat([r]);suit(s);return r.id;};
  const ecart=(s,e,c,f)=>{const A=e3cCurve(s,e),B=e3cCurve(s,c);let m=0;for(let i=0;i<=24;i++){const Q=f(A.at(i/24));m=Math.max(m,e3Len(e3Sub(Q,B.at(e3cClosest(B,Q)))));}return m;};
  const seg=(s,A,B)=>s.lines.some(l=>(prox(s.pts[l.a],A)&&prox(s.pts[l.b],B))||(prox(s.pts[l.a],B)&&prox(s.pts[l.b],A)));

  // grille : ligne, pas en X et en Z
  let s=neuf(),l=e3AddLine(s,[10,0,0],[10,8,0]);
  let g=rep(s,{mode:'lin',src:[l.id],copies:3,dist:20,dir:'x',lin2:true,copies2:1,dist2:15,dir2:'z'});
  att(cop(s,g).length===7&&seg(s,[70,0,15],[70,8,15])&&seg(s,[10,0,15],[10,8,15]),'grille 4 × 2 en X et Z : 7 copies à leur place');
  const libre=(()=>{const t=neuf();e3AddLine(t,[10,0,0],[10,8,0]);return e3State(t).dof;})();doc.esq3d=[s];
  att(e3State(s).dof===libre,'les copies n’ajoutent aucune liberté ('+e3State(s).dof+' / '+libre+')');
  const id0=cop(s,g).map(e=>e.id).join();att(e3SetLen(s,l.id,12)&&suit(s)&&cop(s,g).every(c=>Math.abs(e3LineLen(s,c)-12)<1e-5)&&cop(s,g).map(e=>e.id).join()===id0,'longueur de l’original changée : toutes les copies suivent et gardent leur identité');

  // motif de motif : la grille tourne autour de Z
  let c=rep(s,{mode:'circ',src:[g],copies:3,angle:360,ax:'z'});
  att(cop(s,c).length===24&&cop(s,c).some(q=>prox(s.pts[q.a],[-s.pts[l.a][0],-s.pts[l.a][1],0])||prox(s.pts[q.b],[-s.pts[l.a][0],-s.pts[l.a][1],0])),'motif répété 4 fois autour de Z : 24 copies');
  e3rGet(s,g).copies=1;suit(s);att(cop(s,g).length===3&&cop(s,c).length===12,'le 1er motif passe à 2 × 2 : le 2ᵉ suit');
  att(Object.keys(s.pts).length===32,'aucun point oublié derrière ('+Object.keys(s.pts).length+')');
  e3rGet(s,g).src=[l.id,c];suit(s);att(e3rGet(s,g).src.length===1,'une répétition ne peut pas se prendre elle-même comme source');
  const q=cop(s,g)[0];att(e3rSuppr(s,[q.id]).length===0&&suit(s)&&cop(s,g).length===2&&cop(s,c).length===9,'effacer une copie : son exemplaire part, ici et dans le motif répété');
  e3rGet(s,g).skip=[];suit(s);
  const t=JSON.parse(JSON.stringify(s));e3rDetache(t,g);suit(t);att(!cop(t,g).length&&cop(t,c).length===12&&t.reps.length===1,'détacher le 1er motif : ses copies restent, le 2ᵉ les suit toujours');
  e3cDel(s,[l.id]);suit(s);att(!s.lines.length&&!s.reps&&!Object.keys(s.pts).length,'original effacé : plus rien ne reste');

  // formes exactes, axe oblique
  s=neuf();const ax=e3AddLine(s,[0,0,0],[10,10,20],true),ci=e3cCircle(s,[30,0,5],[0,1,1],[33,0,5]),ar=e3cArc(s,[40,0,0],[45,5,2],[50,0,0]),sp=e3cSpline(s,[[20,20,0],[30,25,10],[40,20,5],[50,30,0]],{}),sf=e3cSpline(s,[[0,40,0],[10,45,5],[5,55,10]],{closed:true});
  e3cPoignee(s,sp,sp.pts[1]);const SRC=[ci,ar,sp,sf].map(e=>e.id);
  c=rep(s,{mode:'circ',src:SRC,copies:4,angle:360,al:ax.id});
  const F=e3rCells(s,e3rGet(s,c));let m=0;cop(s,c).forEach(k=>{m=Math.max(m,ecart(s,e3cEnt(s,k.rs),k,F.find(x=>x.k===k.rk).f));});
  att(cop(s,c).length===16&&m<1e-4,'cercle, arc, spline à poignée et spline fermée tournés autour d’une ligne oblique : écart '+m.toExponential(1)+' mm');
  const mi=rep(s,{mode:'mir',src:SRC,pl:'XZ'}),M=P=>[P[0],-P[1],P[2]];m=0;cop(s,mi).forEach(k=>{m=Math.max(m,ecart(s,e3cEnt(s,k.rs),k,M));});
  att(cop(s,mi).length===4&&m<1e-4,'les mêmes de l’autre côté du plan de face : écart '+m.toExponential(1)+' mm');
  s.pts[ax.b]=[0,0,20];suit(s);const k1=cop(s,c).find(k=>k.rs===ci.id&&k.rk==='1');att(Math.abs(s.pts[k1.c][2]-s.pts[ci.c][2])<1e-5,'l’axe redressé entraîne le motif');
  // V1.35.1 : fichier relu, puis première retouche : l'empreinte du tracé (celle du document et la clé du balayage la prennent) ne change pas
  const sg=swE3Sig(s),relu=e3Norm(JSON.parse(JSON.stringify([s])))[0],sg1=swE3Sig(relu);suit(relu);const sg2=swE3Sig(relu);
  const cles=x=>x.ents.filter(e=>e.t==='spline'&&e.rep).map(e=>Object.keys(e).join()).filter((v,i,L)=>L.indexOf(v)===i).join(' | ');
  att(sg1===sg&&sg2===sg,'splines répétées : même empreinte une fois le fichier relu ('+(sg1===sg)+'), puis à la première retouche ('+(sg2===sg)+') ; clés avant : '+cles(s)+' ; relues : '+cles(e3Norm(JSON.parse(JSON.stringify([s])))[0]));

  // demi-contour appuyé sur le plan de symétrie : une seule chaîne fermée
  s=neuf();const D=[[0,0,0],[20,0,0],[20,0,10],[0,0,15]];const H=[0,1,2].map(i=>e3AddLine(s,D[i],D[i+1]));
  const y=rep(s,{mode:'mir',src:H.map(x=>x.id),pl:'YZ'});
  const ch=e3cSuiteDe(s,H[0].id);att(cop(s,y).length===3&&ch.closed&&ch.chain.length===6&&Object.keys(s.pts).length===6,'demi-contour + symétrie : un seul contour fermé de 6 lignes');
  // congé et ajustement de l'original
  let av=e3rIds(s);const fi=e3cFillet(s,H[0].id,H[1].id,3);e3rAdopte(s,[H[0].id,H[1].id],av);suit(s);
  att(!fi.err&&cop(s,y).filter(e=>e.t==='arc').length===1&&e3cSuiteDe(s,H[0].id).closed,'congé posé sur l’original : la copie l’a aussi, le contour reste fermé');

  // ce qui s'accroche à une copie la suit
  s=neuf();l=e3AddLine(s,[10,0,0],[20,0,0]);g=rep(s,{mode:'lin',src:[l.id],copies:1,dist:30,dir:'y'});
  const k=cop(s,g)[0],n=e3AddLine(s,s.pts[k.b],[20,30,40]);suit(s);
  s.pts[l.b]=[25,0,0];const ok=suit(s);att(ok&&prox(s.pts[n.a],[25,30,0],1e-4),'une ligne tracée depuis une copie reste accrochée quand l’original change');
  // cote et contrainte entre un original et sa copie
  const d=e3DimNew(s,l.id,k.id);att(d.d&&d.d.ref,'cote entre l’original et sa copie : elle mesure, sans piloter');
  att(!!e3cCon(s,'par',[l.id,k.id]).err,'contrainte entre l’original et sa copie : refusée, avec la raison');
  // ligne indépendante tenue à une copie
  const o=e3AddLine(s,[60,0,0],[70,3,2]);att(e3cCon(s,'par',[k.id,o.id])===true&&suit(s)&&e3Len(e3Cross(e3Sub(s.pts[o.b],s.pts[o.a]),[1,0,0]))<1e-3,'une autre ligne peut se caler sur une copie');
  // glisser un bout de l'original : état repris à chaque pas
  const tout=e3rTout(s);s.pts[l.b]=[99,0,0];suit(s);e3rRemet(s,tout);att(prox(s.pts[l.b],[25,0,0])&&e3rTout(s)===tout,'un glisser abandonné remet tout en place');

  // formule sur le pas et sur la quantité
  doc.params=[{id:'p1',name:'pas',expr:'30',value:30}];const r=e3rGet(s,g);r.expr={dist:'pas*2',qty:'3'};parApplyAll();
  const G=e3rGet(e3Get(s.id),g);att(G.dist===60&&G.copies===2&&cop(s,g).length===2&&seg(s,[10,120,0],[25,120,0]),'pas et quantité par formule : le tracé suit (pas '+G.dist+', '+cop(s,g).length+' copies)');
  // fichier relu
  const tri=o=>JSON.stringify(o,(k,v)=>v&&typeof v==="object"&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort()):v),j=JSON.parse(JSON.stringify(doc.esq3d)),lu=e3Norm(j)[0];att(tri(lu.reps)===tri(s.reps)&&lu.lines.filter(x=>x.rep).length===2,'fichier relu : la répétition est toujours là');
  const ids=cop(lu,g).map(e=>e.id).join();suit(lu);att(cop(lu,g).map(e=>e.id).join()===ids&&lu.seq===s.seq,'et elle retrouve ses copies sans en refaire');
  j[0].reps=[];const sans=e3Norm(j)[0];att(!sans.reps&&!sans.lines.some(x=>x.rep)&&sans.lines.length===s.lines.length,'copies sans leur fiche : elles deviennent des traits ordinaires');
  // l'outil simple de l'assemblage ne garde rien de tout ça
  j[0].cao=false;att(!e3Norm(j)[0].reps,'l’esquisse 3D de l’assemblage ignore les répétitions');
  // centre glissé : le cercle se déplace au même rayon, ses copies aussi
  s=neuf();const ce=e3cCircle(s,[40,0,10],[0,1,0],[45,0,10]);e3AddLine(s,[0,0,0],[0,0,60],true);g=rep(s,{mode:'lin',src:[ce.id],copies:2,dist:20,dir:'x'});
  e3DragPt(s,ce.c,[34,0,14]);suit(s);att(prox(s.pts[ce.c],[34,0,14])&&s.ents.length===3&&s.ents.every(e=>Math.abs(e3cRay(e,s.pts)-5)<1e-4),'centre glissé : le cercle et ses copies se déplacent, rayon inchangé');
  // grosse répétition bornée et rapide
  s=neuf();for(let i=0;i<40;i++)e3AddLine(s,[i,0,0],[i,1,0]);const t0=Date.now();g=rep(s,{mode:'lin',src:s.lines.map(x=>x.id),copies:400,dist:3,dir:'y'});const ms=Date.now()-t0;
  att(cop(s,g).length===2000&&ms<4000,'400 exemplaires de 40 traits demandés : arrêté à 2000 traits ('+cop(s,g).length+'), en '+ms+' ms');
  return {P,ATT};
};
const r=vm.runInContext('('+R.toString()+')()',ctx);
console.log(r.P.join('\n'));
if(r.ATT.length){r.ATT.forEach(m=>console.log('  ✗ '+m));console.log('ÉCHEC ('+r.ATT.length+')');process.exit(1);}
console.log('TOUT EST CONFORME');
