// V1.3.9 : congé tangent à une face CYLINDRIQUE (occCongeSection, 20-20-aretes-et-maillage).
// Fred, 30/11, MERLIN-39-001 : arête de 2 mm entre une face plane et un arrondi R4,2 qui s'y coupent à 66°,
// refusée par le noyau à tout rayon (« aucun rayon testé ne passe ») ; le premier repli posait un congé
// tangent au plan tangent du cylindre (« le retour pointu ») ; « J'attends un congé tangent aux 2 faces ».
// Banc : bloc x ≤ 4,9 moins un trou R4,197 centré (3,228 ; 11,95) — même coin que la pièce de Fred.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
let ko=0;const A=(c,m)=>{if(!c){ko++;console.log('  ✗ '+m);}else console.log('  ✓ '+m);};
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};confirm=function(){return true;};',ctx);
  const o=await vm.runInContext(`(()=>{const out={};
    const P=(x,y,z)=>new occt.gp_Pnt_3(x,y,z);
    const box=new occt.BRepPrimAPI_MakeBox_3(P(-10,0,0),P(4.9,30,2)).Shape();
    const cx=3.228,cy=11.95,R=Math.hypot(4.9-cx,15.8-cy);
    const ax=new occt.gp_Ax2_3(P(cx,cy,-1),new occt.gp_Dir_4(0,0,1));
    const cyl=new occt.BRepPrimAPI_MakeCylinder_3(ax,R,4).Shape();
    const base=occCut(box,cyl);
    const E=occListEdges(base);
    const e=E.find(q=>Math.hypot(q.mid[0]-4.9,q.mid[1]-15.8,q.mid[2]-1)<0.01);
    out.arete=!!e;if(!e)return out;
    const v0=occCoqueVolume(base);
    const essai=r=>{
      const x={r};
      const cl=occClassifier(base);
      const s=occCongeSection(base,e.pts[0],e.pts[e.pts.length-1],[4.9,15.8,1],[0,0,1],[0,1,0],[-0.917,0.399,0].map(v=>v/Math.hypot(0.917,0.399)),
        (()=>{const a=[0,1,0],b=[-0.917/Math.hypot(0.917,0.399),0.399/Math.hypot(0.917,0.399),0];const m=[a[0]+b[0],a[1]+b[1],0],l=Math.hypot(m[0],m[1]);return [m[0]/l,m[1]/l,0];})(),r);
      x.sec=s&&{C:s.C,T1:s.T1,T2:s.T2};
      const tool=occSingleEdgeTool(base,e.pts,r,false,null,null,{cl,strict:true});
      try{cl.delete();}catch(err){}
      if(!tool)return x;
      const sh=occCut(base,tool);try{tool.delete();}catch(err){}
      x.valide=occCoqueValide(sh);
      x.dv=v0-occCoqueVolume(sh);
      // arêtes verticales nées près du coin : lisses (congé tangent), aucune vive
      const E2=occListEdges(sh);
      x.vert=E2.filter(q=>Math.abs(q.pts[0][2]-q.pts[q.pts.length-1][2])>1.5&&q.pts.some(p=>Math.hypot(p[0]-4.9,p[1]-15.8)<r+1)).map(q=>({vive:!!q.sharp,mid:q.mid}));
      // aire attendue : coin (segment M→T1, arc du congé T1→T2, arc du trou T2→M), échantillonnée
      if(s){
        const pts=[];const ang=(p,c)=>Math.atan2(p[1]-c[1],p[0]-c[0]);
        pts.push([4.9,15.8]);pts.push([s.T1[0],s.T1[1]]);
        let a1=ang(s.T1,s.C),a2=ang(s.T2,s.C);let da=a2-a1;while(da>Math.PI)da-=2*Math.PI;while(da<-Math.PI)da+=2*Math.PI;
        for(let i=1;i<=60;i++){const a=a1+da*i/60;pts.push([s.C[0]+r*Math.cos(a),s.C[1]+r*Math.sin(a)]);}
        let b1=ang(s.T2,[cx,cy]),b2=ang([4.9,15.8],[cx,cy]);let db=b2-b1;while(db>Math.PI)db-=2*Math.PI;while(db<-Math.PI)db+=2*Math.PI;
        for(let i=1;i<60;i++){const a=b1+db*i/60;pts.push([cx+R*Math.cos(a),cy+R*Math.sin(a)]);}
        let ar=0;for(let i=0;i<pts.length;i++){const p=pts[i],q=pts[(i+1)%pts.length];ar+=p[0]*q[1]-q[0]*p[1];}
        x.attendu=Math.abs(ar)/2*2;
      }
      return x;
    };
    out.a=essai(0.5);out.b=essai(1);
    return out;})()`,ctx);
  console.log('=== Congé tangent à une face cylindrique (MERLIN-39-001) ===');
  A(o.arete,'arête verticale du coin à 66° trouvée');
  for(const x of [o.a,o.b]){
    if(!x)continue;
    const t1=x.sec&&Math.hypot(x.sec.T2[0]-3.228,x.sec.T2[1]-11.95);
    A(x.sec&&Math.abs(x.sec.T1[0]-4.9)<1e-6&&Math.abs(t1-Math.hypot(4.9-3.228,15.8-11.95))<1e-6,'R'+x.r+' : points de tangence sur le plan et SUR le cercle du trou');
    A(x.sec&&Math.abs(Math.hypot(x.sec.C[0]-3.228,x.sec.C[1]-11.95)-(Math.hypot(4.9-3.228,15.8-11.95)+x.r))<1e-6,'R'+x.r+' : centre à R+r de l’axe du trou (tangent au cylindre)');
    A(x.valide,'R'+x.r+' : solide valide');
    A(x.vert&&x.vert.length===2&&x.vert.every(v=>!v.vive),'R'+x.r+' : les 2 bords du congé sont lisses, pas de retour pointu ('+JSON.stringify(x.vert&&x.vert.map(v=>v.vive?'vive':'lisse'))+')');
    A(x.attendu&&Math.abs(x.dv-x.attendu)<0.02*x.attendu+1e-3,'R'+x.r+' : matière ôtée = coin exact ('+(x.dv||0).toFixed(4)+' mm³, attendu '+(x.attendu||0).toFixed(4)+')');
  }
  console.log(ko?'ÉCHEC : '+ko:'*** TOUT PASSE ***');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
