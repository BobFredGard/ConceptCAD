// V1.7.71 (Fred, 14/12, MERLIN-43-004) : « faire un congé sur l'arête de gauche, plus grand que 3.5mm, qu'il soit
// tangent à la face de gauche et vienne finir sur l'arête de droite ». Marche de 3,5 mm entre deux blocs : un congé
// R5 sur l'arête vive du haut de la marche ne tient pas sur la bande de 3,5 mm (le noyau refusait, l'appli posait
// R3,5). Il est maintenant tangent à la grande face et finit sur l'arête d'en face de la bande (20-63).
// Lancé seul : node tests/test_conge_fini_arete.cjs
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};showAll=function(){};applyView=function(){};',ctx);
  const R=String.raw`
    const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
    docResetEmpty();
    const boite=(x,y,z,dx,dy,dz)=>{const p=new occt.gp_Pnt_3(x,y,z);const m=new occt.BRepPrimAPI_MakeBox_3(p,dx,dy,dz);const s=m.Shape();m.delete();p.delete();return s;};
    // bloc gauche x −40…−6, y 0…15,5 ; bloc droit x −6…10, y 0…12 ; hauteur 41 : bande x = −6 de 3,5 mm
    const piece=()=>occUnify(occFuse(boite(-40,0,0,34,15.5,41),boite(-6,0,0,16,12,41)));
    const V=s=>occShapeVolume(s);
    const faces=s=>{const F=occSubShapes(s,'TopAbs_FACE'),d=F.map(f=>{const k=occSurfDesc(f);return k;});occDispose(F);return d;};
    const conge=(r,y)=>{
      const b=piece(),v0=V(b);
      const xf={id:'xf1',type:'xfillet',name:'Congé',tangent:true,droit:true,edges:[{pos:[-6,y==null?15.5:y,20.5],r,len:41}]};
      const res=occApplyXFillets(b,[xf]);
      return{v0,v1:V(res.shape),s:res.shape,w:res.warnings,xf};
    };
    // R5 : arc tangent à y = 15,5, passant par (−6 ; 12) — t = √(2Rw − w²), aire = triangle − segment
    {
      const r=5,w=3.5,t=Math.sqrt(2*r*w-w*w);
      const C=[-6-t,15.5-r],cT=[0,1],cQ=[(-6-C[0])/r,(12-C[1])/r],ang=Math.acos(cT[0]*cQ[0]+cT[1]*cQ[1]);
      const aire=0.5*t*w-r*r/2*(ang-Math.sin(ang)),att0=aire*41;
      const o=conge(r),dv=o.v0-o.v1;
      att(Math.abs(dv-att0)<0.05,'1 : R5 posé, volume ôté '+dv.toFixed(2)+' mm³ (attendu '+att0.toFixed(2)+')');
      const F=faces(o.s);
      att(F.some(f=>f.k==='cy'&&Math.abs(f.r-5)<1e-6),'2 : face cylindrique R5 présente');
      att(!F.some(f=>f.k==='pl'&&Math.abs(Math.abs(f.n[0])-1)<1e-9&&Math.abs(f.p[0]+6)<1e-6),'3 : la bande x = −6 a disparu');
      att(!o.xf._err&&!o.xf._adj&&!o.xf._rate,'4 : fonction sans erreur ni rayon réduit ('+(o.xf._err||o.xf._adj||JSON.stringify(o.xf._rate)||'')+')');
      att(o.w.some(m=>/fini sur l’arête/.test(m)),'5 : le journal dit que le congé finit sur l’arête');
      att(occSolideValide(o.s),'6 : solide valide');
    }
    // R2 : tient sur la bande — congé ordinaire, tangent aux deux faces (la bande reste, plus étroite)
    {
      const o=conge(2),F=faces(o.s);
      att(F.some(f=>f.k==='pl'&&Math.abs(Math.abs(f.n[0])-1)<1e-9&&Math.abs(f.p[0]+6)<1e-6),'7 : R2 ordinaire, la bande reste');
      att(Math.abs((o.v0-o.v1)-(4-Math.PI)*41)<0.05,'8 : R2 ôte (4 − π)·41 mm³');
    }
    // DANS L'ANGLE (Fred : « on part de l'autre arête, dans l'angle » ; « on peut faire les 2 ») : arête rentrante
    // (−6 ; 12), matière ajoutée, arc tangent à y = 12 qui remonte jusqu'à l'arête du haut de la marche (−6 ; 15,5)
    const aireAngle=r=>{const w=3.5,t=Math.sqrt(2*r*w-w*w),ang=Math.acos((r-w)/r);return(0.5*t*w-r*r/2*(ang-Math.sin(ang)))*41;};
    [5,4].forEach((r,k)=>{
      const o=conge(r,12),dv=o.v1-o.v0,F=faces(o.s),n=9+k*4;
      att(Math.abs(dv-aireAngle(r))<0.05,n+' : angle R'+r+' rempli, '+dv.toFixed(2)+' mm³ ajoutés (attendu '+aireAngle(r).toFixed(2)+' ; le noyau seul débordait sur le dessus de la marche)');
      att(F.some(f=>f.k==='cy'&&Math.abs(f.r-r)<1e-6)&&!F.some(f=>f.k==='pl'&&Math.abs(Math.abs(f.n[0])-1)<1e-9&&Math.abs(f.p[0]+6)<1e-6),(n+1)+' : face R'+r+' à la place de la bande');
      att(F.filter(f=>f.k==='pl'&&Math.abs(Math.abs(f.n[2])-1)<1e-9).length===2&&F.length===8,(n+2)+' : dessus et dessous restent chacun une seule face (8 faces)');
      att(occSolideValide(o.s)&&!o.xf._err&&!o.xf._adj,(n+3)+' : solide valide, sans erreur');
    });
    ({ok:OK,ko:ATT});
  `;
  let r;try{r=vm.runInContext(R,ctx);}catch(e){console.log('  ✗ banc : '+(e&&e.stack||e));process.exit(1);}
  console.log('=== congé plus large que la face, fini sur l’arête (MERLIN-43-004) ===');
  r.ok.forEach(m=>console.log('  ✓ '+m));r.ko.forEach(m=>console.log('  ✗ '+m));
  console.log(r.ko.length?'  ÉCHEC : '+r.ko.length:'  OK ('+r.ok.length+')');
  process.exit(r.ko.length?1:0);
})();
