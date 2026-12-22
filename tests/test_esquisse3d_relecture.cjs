// V1.35.0 (passe de vérification du 21/12/2026, Fred : « Oui, corrige ») — esquisse 3D du mode CAO, calcul pur.
//  1. Décalage d'une chaîne de traits : après enregistrement et réouverture (e3Norm), la cote de décalage
//     pilote encore TOUS les traits copiés. Avant : les relations de décalage étaient relues avant les cotes
//     auxquelles elles renvoient, donc jetées — la cote ne pilotait plus que le premier trait.
//  2. Un point « Fixe » ne bouge pas quand on le tire ; les bouts d'une arête reprise de la pièce non plus.
//     L'autre bout d'une ligne, lui, reste libre.
const vm=require('vm');const {loadApp}=require('./appvm.cjs');
let ko=0;const A=(c,m)=>{if(!c){ko++;console.log('  ✗ '+m);}else console.log('  ✓ '+m);};
const {ctx}=loadApp();
const R=JSON.parse(vm.runInContext(`(()=>{
const o={},neuf=()=>{const s=e3New('E');s.cao=true;s.ents=[];s.rels=[];s.dims=[];return s;};
const d=(a,b)=>e3Len(e3Sub(a,b));
{ // 1. chaîne de 3 traits décalée de 5, relue, puis cote passée à 10
  const s=neuf(),l1=e3AddLine(s,[0,0,0],[100,0,0]);e3AddLine(s,[100,0,0],[100,60,0]);e3AddLine(s,[100,60,0],[160,90,0]);
  const r=e3cOffset(s,l1.id,5,[50,10,0],[0,0,1]);o.err=r.err||null;
  const off=k=>(k.rels||[]).filter(x=>x.t==='off');
  const paires=[[r.d.a,r.d.b]].concat(off(s).map(x=>[x.a,x.b])); // [trait copié, trait d'origine]
  const ecart=(k,c,g)=>{const C=e3LineById(k,c),G=e3LineById(k,g),P=k.pts[G.a],u=e3Unit(e3Sub(k.pts[G.b],P)),w=e3Sub(k.pts[C.a],P);return e3Len(e3Sub(w,e3Mul(u,e3Dot(w,u))));};
  o.nPaires=paires.length;o.avant=paires.map(p=>ecart(s,p[0],p[1]));o.offAvant=off(s).length;
  const relu=e3Norm(JSON.parse(JSON.stringify([s])))[0];
  o.offRelu=off(relu).length;o.cotesRelu=(relu.dims||[]).filter(x=>x.t==='off').length;
  o.set=e3DimSet(relu,r.d.id,10);o.apres=paires.map(p=>ecart(relu,p[0],p[1]));
  // témoin : sans relecture, la cote pilote bien toute la chaîne
  const tem=JSON.parse(JSON.stringify(s));o.setTem=e3DimSet(tem,r.d.id,10);o.temoin=paires.map(p=>ecart(tem,p[0],p[1]));}
{ // 2. point « Fixe »
  const s=neuf(),q=e3AddLine(s,[10,0,0],[30,20,5]);o.fix=e3cCon(s,'fix',[q.b]);const P0=s.pts[q.b].slice();
  o.tire=e3DragPt(s,q.b,[50,50,5]);o.fixBouge=d(s.pts[q.b],P0);
  o.tireLibre=e3DragPt(s,q.a,[12,3,0]);o.libre=d(s.pts[q.a],[12,3,0]);o.fixBouge2=d(s.pts[q.b],P0);}
{ // arête reprise de la pièce : ses bouts sont tenus
  const s=neuf(),e=e3cFixe(s,{k:'line',a:[10,5,0],b:[40,30,0]},false,{n:['x']});const P0=s.pts[e.b].slice();
  o.repTire=e3DragPt(s,e.b,[60,60,0]);o.repBouge=d(s.pts[e.b],P0);}
{ // 3. V1.35.5 : un trait ou un cercle passé « construction » ou aligné sur un axe APRÈS sa création garde ses clés dans l'ordre de la relecture
  const s=neuf(),l=e3AddLine(s,[0,0,0],[50,0,0]);l.ax=Object.keys(E3_AX)[0];l.aux=true; // ordre de la relecture : aux puis ax
  const p=k=>{const id='p'+s.seq++;s.pts[id]=k;return id;};
  const c=e3cPush(s,{t:'circle',c:p([0,0,0]),a:p([10,0,0]),b:p([0,10,0])});c.nx=Object.keys(E3_AX)[2];c.aux=true; // relecture : aux puis nx
  const sp=e3cPush(s,{t:'spline',mode:'ctrl',pts:[p([0,0,5]),p([5,5,5]),p([9,0,5])]});sp.aux=true; // relecture : pts puis mode
  const J=k=>JSON.stringify([k.lines,k.ents]),relu=()=>e3Norm(JSON.parse(JSON.stringify([s])))[0];
  o.ordAvant=J(s)===J(relu());o.ordFn=typeof e3Ordre==='function';
  if(o.ordFn){e3Ordre(s);o.ordApres=J(s)===J(relu());o.ordGarde=s.lines.length===1&&s.ents.length===2&&s.lines[0].aux===true&&!!s.lines[0].ax&&!!s.ents[0].nx&&s.ents[1].mode==='ctrl';}
  o.ordEdit=String(e3Edit).indexOf('e3Ordre(c)')>=0;o.ordVu=JSON.stringify([s.lines,s.ents]);}
return JSON.stringify(o);})()`,ctx));
const tous=(L,v)=>Array.isArray(L)&&L.length===3&&L.every(x=>Math.abs(x-v)<1e-3);
A(!R.err&&R.nPaires===3&&tous(R.avant,5)&&R.offAvant===2,'décalage d’une chaîne de 3 traits à 5 mm : '+JSON.stringify(R.avant));
A(R.setTem===true&&tous(R.temoin,10),'sans relecture : la cote à 10 pilote les 3 traits '+JSON.stringify(R.temoin));
A(R.cotesRelu===1&&R.offRelu===2,'après réouverture : la cote et les 2 relations de décalage sont gardées ('+R.cotesRelu+' cote, '+R.offRelu+' relations)');
A(R.set===true&&tous(R.apres,10),'après réouverture : la cote à 10 pilote encore les 3 traits '+JSON.stringify(R.apres));
A(R.fix===true||R.fix==='ok'||(R.fix&&!R.fix.err),'relation « Fixe » posée sur un bout de ligne');
A(R.tire===false&&R.fixBouge<1e-9,'point « Fixe » tiré : il ne bouge pas (déplacé de '+R.fixBouge+')');
A(R.tireLibre===true&&R.libre<1e-3&&R.fixBouge2<1e-9,'l’autre bout reste libre, le point « Fixe » ne suit pas');
A(R.repTire===false&&R.repBouge<1e-9,'arête reprise de la pièce : son bout ne bouge pas (déplacé de '+R.repBouge+')');
A(R.ordAvant===false,'témoin : sans remise en ordre, les clés diffèrent de celles du fichier relu');
A(R.ordFn&&R.ordApres===true&&R.ordGarde===true,'construction ou axe posés après coup : mêmes clés que le fichier relu, rien de perdu '+(R.ordVu||''));
A(R.ordEdit===true,'toute modification de l’esquisse 3D passe par la remise en ordre');
console.log(ko?ko+' ÉCHEC(S)':'TOUT EST CONFORME');
process.exit(ko?1:0);
