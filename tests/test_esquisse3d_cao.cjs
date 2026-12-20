// V1.21.0 : esquisse 3D du mode CAO (src/54-esquisse-3d-courbes) — courbes, contraintes, cotes dans l'espace, calcul pur.
const vm=require('vm');const {loadApp}=require('./appvm.cjs');
let ko=0;const A=(c,m)=>{if(!c){ko++;console.log('  ✗ '+m);}else console.log('  ✓ '+m);};
const {ctx}=loadApp();
const R=JSON.parse(vm.runInContext(`(()=>{
const o={},neuf=()=>{const s=e3New('E');s.cao=true;s.ents=[];s.rels=[];s.dims=[];return s;};
const d=(a,b)=>e3Len(e3Sub(a,b)),ang=(u,v)=>Math.acos(Math.min(1,Math.abs(e3Dot(e3Unit(u),e3Unit(v)))))*180/Math.PI;
{ // cercle : rayon, plan, degrés libres, cote de diamètre
  const s=neuf(),c=e3cCircle(s,[10,0,0],[0,0,1],[15,0,0]);o.cNx=c.nx;o.cRest=e3State(s).dof;
  const r=e3DimNew(s,c.id);o.cDim=r.d&&[r.d.t,r.d.v];o.cSet=e3DimSet(s,r.d.id,16);o.cRay=e3cRay(c,s.pts);o.cFin=e3State(s).dof;}
{ // arc demi-tour par 3 points, dans un plan quelconque
  const s=neuf(),a=e3cArc(s,[0,0,0],[5,5,5],[10,0,0]);const p=e3cPoly(s,a);o.aLen=e3cLen(s,a);o.aTh=e3cRay(a,s.pts)*e3cArcAng(a,s.pts);
  o.aPass=Math.min(...p.map(q=>d(q,[5,5,5])));const D=s.pts[a.c];o.aDemi=!!e3cArc(neuf(),[0,0,0],[0,0,10],[0,0,0]);}
{ const s=neuf(),a=e3cArc(s,[-10,0,0],[0,0,10],[10,0,0]);o.demi=e3cArcAng(a,s.pts)*180/Math.PI;o.demiNx=a.nx;
  o.demiS=e3Solve(s,{});const r=e3DimNew(s,a.id);o.demiD=r.d.t;o.demiSet=e3DimSet(s,r.d.id,12);o.demiR=e3cRay(a,s.pts);o.demiA=e3cArcAng(a,s.pts)*180/Math.PI;}
{ // spline gauche : passe par ses points, tangence avec une ligne d'un autre plan, courbure avec un arc
  const s=neuf(),l=e3AddLine(s,[-20,0,0],[0,0,0]),e=e3cSpline(s,[[0,0,0],[10,10,5],[20,0,20],[30,5,25]]);
  const c=e3cCurve(s,e);o.sPass=Math.max(...e.pts.map(k=>d(c.at(e3cClosest(c,s.pts[k])),s.pts[k])));
  o.tan=e3cCon(s,'tan',[l.id,e.id]);o.tanA=ang(e3cTan(s,e,l.b,s.pts).d,[1,0,0]);o.tanSens=e3cCurve(s,e).at(.01)[0]>0;
  o.tanLigne=d(s.pts[l.b],[0,0,0]);
  const l2=e3AddLine(s,[30,5,25],[30,5,60]);o.tan2=e3cCon(s,'curv',[e.id,l2.id]);o.k2=e3Len(e3cKap(s,e,l2.a,s.pts).k);o.tan2A=ang(e3cTan(s,e,l2.a,s.pts).d,[0,0,1]);}
{ const s=neuf(),a=e3cArc(s,[0,0,0],[10,0,4],[20,0,0]),e=e3cSpline(s,[[20,0,0],[30,10,-10],[45,10,0]]);
  o.g2=e3cCon(s,'curv',[a.id,e.id]);const ka=e3cKap(s,a,a.b,s.pts).k,kb=e3cKap(s,e,a.b,s.pts).k;o.g2d=e3Len(e3Sub(ka,kb));o.g2k=e3Len(ka);o.g2t=ang(e3cTan(s,e,a.b,s.pts).d,e3cTan(s,a,a.b,s.pts).d);}
{ // ligne tangente à un cercle sans point commun, coaxial, symétrie, colinéaire, fixe
  const s=neuf(),c=e3cCircle(s,[0,0,0],[0,0,1],[10,0,0]),l=e3AddLine(s,[-20,12,3],[20,13,3]);
  o.tl=e3cCon(s,'tan',[c.id,l.id]);const u=e3Unit(e3Sub(s.pts[l.b],s.pts[l.a])),w=e3Sub(s.pts[c.c],s.pts[l.a]);o.tlD=e3Len(e3Sub(w,e3Mul(u,e3Dot(w,u))))-e3cRay(c,s.pts);o.tlZ=Math.abs(s.pts[l.a][2]-s.pts[c.c][2]);
  const c2=e3cCircle(s,[3,4,30],[0,.1,1],[8,4,29.5]);delete c2.nx;o.cx=e3cCon(s,'coax',[c.id,c2.id]);o.cxD=Math.hypot(s.pts[c2.c][0]-s.pts[c.c][0],s.pts[c2.c][1]-s.pts[c.c][1]);o.cxA=ang(e3cNor(c2,s.pts),[0,0,1]);
  o.eqr=e3cCon(s,'eq',[c.id,c2.id]);o.eqrD=e3cRay(c,s.pts)-e3cRay(c2,s.pts);
  o.pasMeme=e3cCon(s,'eq',[c.id,c2.id]);}
{ const s=neuf(),ax=e3AddLine(s,[0,0,0],[0,0,50]),a=e3AddLine(s,[5,0,0],[10,0,20]),b=e3AddLine(s,[-6,1,1],[-9,2,22]);
  o.sy=e3cCon(s,'sym',[a.id,b.id,ax.id]);o.syP=[s.pts[a.a],s.pts[b.a],s.pts[a.b],s.pts[b.b]];}
{ const s=neuf(),a=e3AddLine(s,[0,0,0],[10,0,0]),b=e3AddLine(s,[20,3,2],[30,4,1]);delete a.ax;
  o.fx=e3cCon(s,'fix',[a.id]);o.co=e3cCon(s,'col',[b.id,a.id]);o.coP=[s.pts[a.a],s.pts[a.b],s.pts[b.a],s.pts[b.b]];
  o.ci=e3cCon(s,'coinc',[a.b,b.a]);o.ciN=Object.keys(s.pts).length;o.ciA=s.pts[a.b];}
{ // point sur cercle, sur spline ; cotes suivant les axes ; point-ligne
  const s=neuf(),c=e3cCircle(s,[0,0,0],[0,1,0],[10,0,0]),l=e3AddLine(s,[12,5,3],[40,20,10]),e=e3cSpline(s,[[40,30,10],[50,35,25],[70,30,20]]);
  o.onc=e3cCon(s,'coinc',[l.a,c.id]);o.oncD=Math.abs(d(s.pts[l.a],s.pts[c.c])-e3cRay(c,s.pts))+Math.abs(s.pts[l.a][1]-s.pts[c.c][1]);
  o.ons=e3cCon(s,'coinc',[l.b,e.id]);const k=e3cCurve(s,e);o.onsD=d(k.at(e3cClosest(k,s.pts[l.b])),s.pts[l.b]);
  const r=e3DimNew(s,l.a,l.b);o.dx=e3cDimVers(s,r.d.id,'dx');o.dxS=e3DimSet(s,r.d.id,33);o.dxV=Math.abs(s.pts[l.b][0]-s.pts[l.a][0]);
  const p=e3DimNew(s,c.c,l.id);o.pl=p.d&&p.d.t;o.plS=p.d&&e3DimSet(s,p.d.id,6);o.plV=p.d&&e3Meas(s,p.d);}
{ // congé et chanfrein sur un coin dans l'espace
  const s=neuf(),a=e3AddLine(s,[0,0,0],[0,0,50]),b=e3AddLine(s,[0,0,50],[40,30,50]);const r=e3cFillet(s,a.id,b.id,8);
  o.fi=!!r.e;o.fiR=e3cRay(r.e,s.pts);o.fiA=e3cArcAng(r.e,s.pts)*180/Math.PI;o.fiS=e3DimSet(s,r.d.id,12);o.fiR2=e3cRay(r.e,s.pts);o.fiT=ang(e3cTan(s,r.e,r.e.a,s.pts).d,e3Sub(s.pts[a.b],s.pts[a.a]));
  const ch=e3cChaine(s,[40,30,50]);o.chN=ch.n;o.chInv=ch.chain[0].inv;o.chL=ch.len;o.fiTrop=e3cFillet(JSON.parse(JSON.stringify(s)),a.id,b.id,5).err;
  const t=neuf(),c=e3AddLine(t,[0,0,0],[50,0,0]),g=e3AddLine(t,[50,0,0],[50,0,40]),h=e3cChamfer(t,c.id,g.id,5);o.cf=!!h.l;o.cfL=e3LineLen(t,h.l);e3DimSet(t,h.d.id,10);o.cfL2=e3LineLen(t,h.l);}
{ // fichier : aller-retour, éléments cassés écartés ; l'esquisse de l'assemblage n'a pas de courbes
  const s=neuf();e3cSpline(s,[[0,0,0],[10,0,5],[20,5,0]]);e3cPoignee(s,s.ents[0],s.ents[0].pts[1]);e3cCircle(s,[0,0,0],[1,0,0],[0,5,0]);
  const t=JSON.parse(JSON.stringify(s));t.ents.push({id:'z',t:'arc',c:'p99',a:'p1',b:'p2',m:'p3'});const n=e3Norm([t,{id:'x',name:'A',pts:{p1:[0,0,0],p2:[1,0,0]},lines:[{id:'l',a:'p1',b:'p2'}],ents:[{id:'e',t:'pt',a:'p1'}]}]);
  o.io=JSON.stringify(n[0].ents)===JSON.stringify(s.ents);o.ioH=n[0].lines[0].hd===s.ents[0].id;o.ioA=n[1]&&!n[1].ents&&!n[1].cao;
  e3cDel(s,[s.ents[0].id]);o.delH=s.lines.length;o.delP=Object.keys(s.pts).length;}
{ // spline plane : mêmes pôles qu'à plat
  const s=neuf(),Q=[[0,0],[10,8],[25,-3],[40,5]],e=e3cSpline(s,Q.map(q=>[q[0],q[1],0])),f=e3cFit(s,e),g=bsInterpolate(Q,[],false);o.plat=f.P.every((p,i)=>p[0]===g.P[i][0]&&p[1]===g.P[i][1]&&p[2]===0);}
// ── formes toutes faites et retouches ──
const XY={u:[1,0,0],v:[0,1,0],n:[0,0,1]},XZ={u:[1,0,0],v:[0,0,1],n:[0,-1,0]},K=1/Math.sqrt(3),FB={u:e3Unit([1,-1,0]),v:e3Unit([1,1,-2]),n:[K,K,K]};
const F=(s,t,m,Q,N,x)=>e3cForme(s,t,m,Q,N,x),juste=s=>{const R=[];e3Cons(s).forEach(c=>e3Eval(s,c,s.pts,R));return R.reduce((m,q)=>Math.max(m,Math.abs(q.r)),0);};
const P0=[0,0,0],pF=(a,b)=>e3Mad(e3Mad([0,0,30],FB.u,a),FB.v,b);o.F={};
const essai=(k,t,m,Q,N,x)=>{const s=neuf(),r=F(s,t,m,Q,N,x),st=r.err?null:e3State(s);o.F[k]={err:r.err||null,n:r.ids&&r.ids.length,juste:juste(s),dof:st&&st.dof,ferme:e3cTraits(s).length?(c=>c.err||(c.closed?c.len:'ouvert'))(e3cChaine(s)):null};return [s,r];};
essai('c2','circle','2pts',[[0,0,0],[20,0,0]],XY);essai('c3','circle','3pts',[[0,0,0],[10,5,0],[20,0,8]],XY);
{const s=neuf();e3AddLine(s,[0,0,0],[50,0,0]);e3AddLine(s,[0,0,0],[0,0,50]);const r=F(s,'circle','tangent',[[20,0,0],[0,0,20],[12,0,12]],XY),c=e3cEnt(s,r.m);o.F.ct={err:r.err||null,juste:juste(s),r:c&&e3cRay(c,s.pts),cx:c&&s.pts[c.c]};}
{const s=neuf();e3AddLine(s,[0,0,0],[50,0,0]);const r=F(s,'arc','tangent',[[50,0,0],[70,10,20]],XY),a=e3cEnt(s,r.m);o.F.at={err:r.err||null,juste:juste(s),a:a&&ang(e3cTan(s,a,a.a,s.pts).d,[1,0,0])};}
essai('ac','arc','centre',[[0,0,0],[10,0,0],[0,0,7]],XZ);
essai('r2','rect','coins',[P0,[40,0,25]],XZ);essai('rc','rect','centre',[[0,0,0],[20,10,0]],XY);essai('r3','rect','3pts',[P0,[30,10,5],[0,20,20]],XY);essai('rf','rect','coins',[pF(0,0),pF(40,25)],FB);
essai('s1','slot','centres',[P0,[40,0,0],[20,6,0]],XY);essai('s2','slot','bouts',[pF(0,0),pF(60,20),pF(0,9)],FB);essai('s3','slot','milieu',[P0,[0,0,20],[5,0,10]],XZ);
essai('p6','polygon','sommet',[P0,[20,0,0]],XY,{cotes:6});essai('p5','polygon','cote',[pF(0,0),pF(0,18)],FB,{cotes:5});
{const s=neuf();e3AddLine(s,[-30,0,0],[0,0,0]);const r=F(s,'spline','fit',[[0,0,0],[20,1,2],[40,20,30]],XY);o.F.sp={n:s.rels.filter(q=>q.t==='tan').length,juste:juste(s)};}
essai('sf','spline','fit',[[0,0,0],[20,1,2],[40,20,30],[0,20,10]],XY,{closed:true});
{ // ajuster : ligne, cercle, spline
  const s=neuf(),a=e3AddLine(s,[0,0,0],[100,0,0]);e3AddLine(s,[30,-10,0],[30,10,0]);e3AddLine(s,[60,0,-10],[60,0,10]);e3cTrim(s,a.id,[45,0,0]);
  o.T1=s.lines.filter(l=>l.ax==='x').map(l=>e3LineLen(s,l)).sort((x,y)=>x-y);o.T1j=juste(s);o.T1r=s.rels.filter(r=>r.t==='mid'||r.t==='on').length;
  const t=neuf(),c=e3cCircle(t,[0,0,0],[0,0,1],[10,0,0]);e3AddLine(t,[-20,0,0],[20,0,0]);e3cTrim(t,c.id,[0,10,0]);o.T2=[e3cEnt(t,c.id).t,e3cLen(t,c),e3cPoly(t,c).every(p=>p[1]<1e-3)];
  const z=neuf(),e=e3cSpline(z,[[0,0,0],[20,10,10],[40,0,20],[60,10,0]]),cu=e3cCurve(z,e),M=cu.at(.5),L0=e3cLen(z,e);e3AddLine(z,e3cAdd(M,[0,0,-9]),e3cAdd(M,[0,0,9]));e3cTrim(z,e.id,cu.at(.8));const g=z.ents.find(q=>q.t==='spline'),cg=e3cCurve(z,g);
  o.T3=[d(cg.at(1),M),Math.max(...[.1,.3,.5,.7,.9].map(x=>d(cu.at(e3cClosest(cu,cg.at(x))),cg.at(x)))),e3cLen(z,g)/L0];o.T3j=juste(z);
  const y=neuf(),q=e3AddLine(y,[0,0,0],[10,0,0]);e3cTrim(y,q.id,[5,0,0]);o.T4=y.lines.length;}
{ // décalage : oblong vers l'intérieur et l'extérieur, cote qui pilote tout
  const s=neuf(),r=F(s,'slot','centres',[P0,[40,0,0],[20,6,0]],XY),L0=e3cChaine(s).len,id=r.ids[0],x=e3cOffset(s,id,2,[20,20,0],[0,0,1]);o.O1={err:x.err||null,n:x.ids&&x.ids.length,j:juste(s)};
  const N=x.ids.map(i=>e3cGet(s,i));o.O1L=N.reduce((t,e)=>t+e3cLen(s,e),0)-L0;o.O1S=e3DimSet(s,x.d.id,5);o.O1M=N.reduce((t,e)=>t+e3cLen(s,e),0)-s.ents.concat(s.lines).filter(e=>!e.aux&&x.ids.indexOf(e.id)<0).reduce((t,e)=>t+e3cLen(s,e),0);
  o.O2=e3cOffset(JSON.parse(JSON.stringify(s)),id,40,[20,0,0],[0,0,1]).err;
  const t=neuf();F(t,'rect','coins',[P0,[40,0,25]],XZ);const y=e3cOffset(t,t.lines[0].id,3,[20,0,10],[0,0,1]);o.O3=y.err||y.ids.map(i=>e3cLen(t,e3cGet(t,i))).sort((a,b)=>a-b);o.O3j=juste(t);
  const u=neuf(),e=e3cSpline(u,[[0,0,0],[20,10,0],[40,0,0]]),w=e3cOffset(u,e.id,2,[20,20,0],[0,0,1]);const c0=e3cCurve(u,e),c1=e3cCurve(u,e3cEnt(u,w.ids[0]));o.O4=[.05,.2,.45,.7,.95].map(x=>d(c0.at(e3cClosest(c0,c1.at(x))),c1.at(x)));}
return JSON.stringify(o);})()`,ctx));
const z=(v,t,e=1e-4)=>typeof v==='number'&&Math.abs(v-t)<e;
console.log(JSON.stringify(R));
A(R.cNx==='z'&&R.cRest===1,'cercle : un seul mouvement libre (le rayon, centre tenu), plan tenu');
A(R.cDim&&R.cDim[0]==='dia'&&R.cDim[1]===10&&R.cSet===true&&z(R.cRay,8)&&R.cFin===0,'cercle : cote de diamètre');
A(z(R.aLen,R.aTh)&&R.aPass<.2&&R.aDemi===false,'arc par trois points dans un plan quelconque');
A(z(R.demi,180)&&R.demiNx==='y'&&R.demiS&&R.demiD==='rad'&&R.demiSet===true&&z(R.demiR,12)&&R.demiA>90,'demi-tour : plan gardé, cote de rayon');
A(R.sPass<1e-4,'spline dans l’espace : passe par ses points');
A(R.tan===true&&R.tanA<.01&&R.tanSens&&z(R.tanLigne,0),'tangence ligne → spline, la ligne ne bouge pas');
A(R.tan2===true&&R.k2<1e-4&&R.tan2A<.01,'courbure avec une droite d’un autre plan');
A(R.g2===true&&R.g2k>.01&&R.g2d<1e-4&&R.g2t<.01,'courbure (G2) avec un arc');
A(R.tl===true&&z(R.tlD,0)&&z(R.tlZ,0),'ligne tangente à un cercle sans point commun');
A(R.cx===true&&z(R.cxD,0)&&R.cxA<.01&&R.eqr===true&&z(R.eqrD,0)&&!!R.pasMeme.err,'coaxial, rayons égaux');
A(R.sy===true&&z(R.syP[0][0],-R.syP[1][0])&&z(R.syP[0][2],R.syP[1][2])&&z(R.syP[2][1],-R.syP[3][1]),'symétrie par rapport à une ligne');
A(R.fx===true&&R.co===true&&z(R.coP[1][0],10)&&z(R.coP[2][1],0)&&z(R.coP[3][2],0),'fixe et colinéaire');
A(R.ci===true&&R.ciN===3&&z(R.ciA[0],10),'coïncident : un seul point, le fixe ne bouge pas');
A(R.onc===true&&z(R.oncD,0)&&R.ons===true&&R.onsD<1e-3,'point sur un cercle, sur une spline');
A(R.dx&&R.dxS===true&&z(R.dxV,33)&&R.pl==='pl'&&R.plS===true&&z(R.plV,6),'cotes le long de X, et point-ligne');
A(R.fi&&z(R.fiR,8,1e-3)&&z(R.fiA,90)&&R.fiS===true&&z(R.fiR2,12)&&R.fiT<.01&&!!R.fiTrop,'congé tangent, rayon modifiable');
A(R.chN===3&&R.chInv&&z(R.chL,38+38+6*Math.PI,1e-3),'chaîne continue depuis l’autre bout');
A(R.cf&&z(R.cfL,5*Math.SQRT2,1e-3)&&z(R.cfL2,Math.hypot(10,5),1e-3),'chanfrein, distance modifiable');
A(R.io&&R.ioH&&R.ioA,'fichier : aller-retour, cassé écarté, assemblage sans courbes');
A(R.delH===0&&R.delP===3,'spline effacée : sa poignée aussi');
A(R.plat,'spline plane : mêmes pôles qu’à plat');
const J=k=>{const f=R.F[k];return !f.err&&f.juste<1e-3;};
A(J('c2')&&J('c3')&&J('ac'),'cercle par 2 et 3 points, arc par son centre');
A(!R.F.ct.err&&R.F.ct.juste<1e-4&&z(R.F.ct.cx[1],0)&&z(R.F.ct.cx[0],R.F.ct.r),'cercle tangent à deux lignes');
A(!R.F.at.err&&R.F.at.a<.01&&R.F.at.juste<1e-4,'arc dans le prolongement d’une ligne');
A(J('r2')&&z(R.F.r2.ferme,130)&&R.F.r2.dof===2&&J('rc')&&J('r3')&&J('rf')&&z(R.F.rf.ferme,130,1e-2),'rectangles, aussi sur une face inclinée');
A(J('s1')&&z(R.F.s1.ferme,80+12*Math.PI,1e-2)&&J('s2')&&J('s3'),'oblongs');
A(J('p6')&&z(R.F.p6.ferme,120,1e-2)&&J('p5')&&z(R.F.p5.ferme,5*36*Math.tan(Math.PI/5),1e-2),'polygones');
A(R.F.sp.n===1&&R.F.sp.juste<1e-4&&J('sf')&&R.F.sf.ferme>60,'spline partie dans le prolongement : tangente ; spline fermée');
A(R.T1.length===2&&z(R.T1[0],30)&&z(R.T1[1],40)&&R.T1j<1e-4&&R.T1r===2,'ajuster une ligne entre deux autres');
A(R.T2[0]==='arc'&&z(R.T2[1],10*Math.PI)&&R.T2[2],'ajuster un cercle : il devient un arc');
A(R.T3[0]<1e-3&&R.T3[1]<1e-4&&R.T3[2]>.3&&R.T3[2]<.7&&R.T3j<1e-3&&R.T4===0,'ajuster une spline : forme gardée');
A(!R.O1.err&&R.O1.n===4&&R.O1.j<1e-3&&z(R.O1L,4*Math.PI,1e-2)&&R.O1S===true&&z(R.O1M,10*Math.PI,1e-2)&&!!R.O2,'décalage d’un oblong, une cote pour tout');
A(Array.isArray(R.O3)&&z(R.O3[0],19)&&z(R.O3[3],34)&&R.O3j<1e-3&&R.O4.every(v=>z(v,2,.02)),'décalage d’un rectangle et d’une spline');
process.exit(ko?1:0);
