// V1.22.0 : MAILLAGE (src/75-maillage.js) sur le noyau OCCT réel — forme libre tendue sur une cage.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
let ko=0;const A=(c,m)=>{if(!c)ko++;console.log((c?'  ✓ ':'  ✗ ')+m);};
const pres=(a,b,t)=>Math.abs(a-b)<=(t||1e-6)*Math.abs(b);
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  const o=JSON.parse(vm.runInContext(`(()=>{const out={};
    const vol=s=>{const G=new occt.GProp_GProps_1();occt.BRepGProp.VolumeProperties_1(s,G,false,false,false);const m=G.Mass();G.delete();return m;};
    const val=s=>{const an=new occt.BRepCheck_Analyzer(s,true);try{return an.IsValid_2();}finally{an.delete();}};
    const fin=()=>{markDirty();rebuild();const R=occFinalShape(null),r={v:R.shape?vol(R.shape):null,ok:R.shape?val(R.shape):false,m:R.msgs.slice(0,3)};if(R.shape)occCleanup(R,null);return r;};
    const go=L=>{const r=mfScriptRun([{op:'new',name:'t'}].concat(L));return r.ok?fin():{err:r.error};};
    const volT=f=>{const T=mlTriangles(f,6);let v=0;for(let i=0;i<T.idx.length;i+=3){const a=T.idx[i]*3,b=T.idx[i+1]*3,c=T.idx[i+2]*3,p=T.pos;
      v+=p[a]*(p[b+1]*p[c+2]-p[b+2]*p[c+1])-p[a+1]*(p[b]*p[c+2]-p[b+2]*p[c])+p[a+2]*(p[b]*p[c+1]-p[b+1]*p[c]);}return v/6;};
    const cube={L:20,l:20,h:20,nx:1,ny:1,nz:1};
    const B=mlBoite(cube),ar=[];B.faces.forEach(q=>q.forEach((v,i)=>ar.push([v,q[(i+1)%4]])));
    out.vif=go([{op:'mesh',points:B.pts,faces:B.faces,creases:ar,level:0}]);
    out.doux=go([{op:'mesh',box:cube,level:2}]);const f=doc.features[0];out.douxT=volT(f);out.nom=f.name;
    out.ico=tlbSvgKey({kind:'feature',o:f})[0];out.cut0=occIsCutFeat(f);
    const s0=featSig(f);f.pts[0][0]-=3;out.sig=featSig(f)!==s0;
    out.brut=go([{op:'mesh',box:cube,level:0}]);out.un=go([{op:'mesh',box:cube,level:1}]);
    out.sym=go([{op:'mesh',box:{L:20,l:20,h:20,nx:2,ny:1,nz:2},sym:'XZ',level:1}]);out.symPts=doc.features[0].pts.length;
    out.plein=go([{op:'mesh',box:{L:20,l:20,h:20,nx:2,ny:2,nz:2},level:1}]);
    out.coque=go([{op:'mesh',box:{L:40,l:40,h:40,nx:2,ny:2,nz:2},level:1,thickness:3}]);
    out.pleinG=go([{op:'mesh',box:{L:40,l:40,h:40,nx:2,ny:2,nz:2},level:1}]);
    // V1.35.1 : l'épaisseur de coque est celle demandée, mesurée perpendiculairement à la peau
    out.coqVif=go([{op:'mesh',points:B.pts,faces:B.faces,creases:ar,level:0,thickness:2}]);
    { // L à plis vifs (3 carrés de 20, haut de 20) : une arête rentrante, au creux du L
      const xy=[[0,0],[20,0],[40,0],[0,20],[20,20],[40,20],[0,40],[20,40]],pts=[],faces=[],cr=[],tour=[0,1,2,5,4,7,6,3];[0,20].forEach(z=>xy.forEach(p=>pts.push([p[0],p[1],z])));
      [[0,1,4,3],[1,2,5,4],[3,4,7,6]].forEach(q=>{faces.push(q.slice().reverse());faces.push(q.map(i=>i+8));});
      tour.forEach((a,i)=>{const b=tour[(i+1)%8];faces.push([a,b,b+8,a+8]);cr.push([a,b],[a+8,b+8]);});[0,2,5,4,7,6].forEach(a=>cr.push([a,a+8]));
      out.coqL=go([{op:'mesh',points:pts,faces,creases:cr,level:0,thickness:2}]);
    }
    out.coqTrop=go([{op:'mesh',points:B.pts,faces:B.faces,creases:ar,level:0,thickness:12}]); // paroi de 12 pour un cube de 20 : il ne reste pas de dedans
    const paroi=(f,n)=>{const O=mlTriangles(f,n).pos,I=mlTriangles(f,2,+f.ep).pos;let mn=1e9,mx=0;
      for(let i=0;i<I.length;i+=3){let d=1e9;for(let j=0;j<O.length;j+=3){const x=O[j]-I[i],y=O[j+1]-I[i+1],z=O[j+2]-I[i+2],q=x*x+y*y+z*z;if(q<d)d=q;}d=Math.sqrt(d);if(d<mn)mn=d;if(d>mx)mx=d;}return[mn,mx];};
    out.coqDoux=paroi(Object.assign({niv:2,ep:2},B),32);
    out.coqBoite=paroi(Object.assign({niv:1,ep:2},mlBoite({L:120,l:80,h:50,nx:2,ny:2,nz:1})),40);
    // V1.35.5 : forme allongée et irrégulière, « passe par les points » — la peau touche vraiment chaque point (0,09 mm d'écart avant)
    {const f=mlBoite({L:60,l:40,h:30,nx:6,ny:1,nz:1});let g=7;const rnd=()=>{g=(g*16807)%2147483647;return g/2147483647-.5;};f.pts=f.pts.map(p=>p.map(c=>c+rnd()*10));f.passe=true;
      let M=mlCage(f);if(mlVolume(M.P,M.F)<0)M.F=M.F.map(q=>q.slice().reverse());const R=mlPasse(M),V=mlVoisins(M.P,M.F,M.K),C=mlCoins(R.P,M.F,V.VF,V.VK).C;let e=0;M.P.forEach((t,i)=>{for(let k=0;k<3;k++)e=Math.max(e,Math.abs(t[k]-C[i][k]));});out.passeLong=e;}
    out.coqPasse=paroi(Object.assign({niv:2,ep:2,passe:true},mlBoite({L:60,l:40,h:30,nx:2,ny:2,nz:1})),40);
    out.bloc=go([{op:'sketch',id:'z',plane:'XY',offset:-20,shapes:[{rect:[-30,-30,30,30]}]},{op:'extrude',sketch:'z',distance:40},{op:'mesh',box:cube,level:1,cut:true}]);
    out.cut=occIsCutFeat(doc.features[1]);
    // un pli vif le long d'une arête : la forme n'est plus la même, et reste valide
    out.pli=go([{op:'mesh',box:{L:40,l:20,h:20,nx:2,ny:1,nz:1},level:1,creases:[[0,1]]}]);
    out.sansPli=go([{op:'mesh',box:{L:40,l:20,h:20,nx:2,ny:1,nz:1},level:1}]);
    // affiner la cage garde la forme
    mfScriptRun([{op:'new'},{op:'mesh',box:{L:40,l:30,h:20,nx:2,ny:1,nz:1},sym:'XZ',level:2}]);const g=doc.features[0];const v0=volT(g);
    const C=mlCageAffinee(g);out.aff=[g.faces.length,C.faces.length,v0,volT(Object.assign({},g,{pts:C.pts,faces:C.faces,niv:1}))];
    // V1.35.1 : affiner la cage d'une peau qui PASSE par les points garde la forme aussi (moitié + reflet, puis cube entier)
    mfScriptRun([{op:'new'},{op:'mesh',box:{L:40,l:30,h:20,nx:2,ny:1,nz:1},sym:'XZ',level:2,through:true}]);{const h=doc.features[0],C2=mlCageAffinee(h);out.affP=[h.faces.length,C2.faces.length,volT(h),volT(Object.assign({},h,{pts:C2.pts,faces:C2.faces,niv:1}))];}
    mfScriptRun([{op:'new'},{op:'mesh',box:{L:20,l:20,h:20,nx:2,ny:2,nz:2},level:1,through:true}]);{const h=doc.features[0],C2=mlCageAffinee(h),h2=Object.assign({},h,{pts:C2.pts,faces:C2.faces,niv:0}),T=mlTriangles(h2,4);let d=1e9;for(let i=0;i<T.pos.length;i+=3)d=Math.min(d,Math.hypot(T.pos[i]-10,T.pos[i+1]-10,T.pos[i+2]-10));out.affP.push(volT(h),volT(h2),d);}
    // la peau passe par les points : les coins du cube sont sur la peau
    go([{op:'mesh',box:{L:20,l:20,h:20,nx:2,ny:2,nz:2},level:1,through:true}]);{const h=doc.features[0],T=mlTriangles(h,4);let d=1e9;for(let i=0;i<T.pos.length;i+=3)d=Math.min(d,Math.hypot(T.pos[i]-10,T.pos[i+1]-10,T.pos[i+2]-10));out.passe=[d,occFinalShape(null)];const R0=out.passe[1];out.passe[1]=R0.shape?vol(R0.shape):0;if(R0.shape)occCleanup(R0,null);}
    // symétrie posée puis retirée sur une forme existante : même forme
    mfScriptRun([{op:'new'},{op:'mesh',box:{L:40,l:30,h:20,nx:2,ny:2,nz:1},level:1}]);{const h=doc.features[0],v0=volT(h),a=mlSymChange(h,'XZ'),h2=Object.assign({},h,a),b=mlSymChange(h2,''),h3=Object.assign({},h2,b);delete h3.sym;
      let refus='';try{mlSymChange(Object.assign({},h,mlBoite({L:40,l:30,h:20,nx:1,ny:1,nz:1})),'XZ');}catch(e){refus=e.message;}
      out.symCh=[h.pts.length,a.pts.length,b.pts.length,v0,volT(h2),volT(h3),refus];}
    out.ouvert=go([{op:'mesh',points:B.pts,faces:B.faces.slice(1)}]);
    out.plat=go([{op:'mesh',points:[[0,0,0],[1,0,0],[1,1,0],[0,1,0]],faces:[[0,1,2,3],[3,2,1,0]]}]);
    out.sens=go([{op:'mesh',points:B.pts,faces:B.faces.map((q,i)=>i?q:q.slice().reverse())}]);
    out.repli=legacyMailleGeos(Object.assign({type:'maille',niv:1},B)).length;
    go([{op:'mesh',box:cube}]);const garde=occt;occt=null;occtReady=false;occtAttente=true;markDirty();rebuild();out.attente=occtRejeuRemis;occt=garde;occtReady=true;occtAttente=false;occtRejeuRemis=false;
    return JSON.stringify(out);})()`,ctx));
  A(pres(o.vif.v,8000,1e-6)&&o.vif.ok,'cube dont toutes les arêtes sont vives : 8 000 exactement ('+o.vif.v+') '+(o.vif.m||o.vif.err||''));
  A(o.doux.ok&&o.doux.v>2400&&o.doux.v<2800,'cube lissé (niveau 2) : un galet valide ('+Math.round(o.doux.v)+') '+(o.doux.m||o.doux.err||''));
  A(pres(o.doux.v,o.douxT,2e-3),'solide du noyau = peau calculée ('+Math.round(o.doux.v)+' / '+Math.round(o.douxT)+')');
  A(o.brut.ok&&o.un.ok&&pres(o.brut.v,o.un.v,0.08)&&pres(o.un.v,o.doux.v,0.01),'niveaux 0, 1, 2 : la même forme ('+Math.round(o.brut.v)+', '+Math.round(o.un.v)+', '+Math.round(o.doux.v)+')');
  A(/^Maillage · 8 points/.test(o.nom)&&o.ico==='maille'&&o.cut0===false&&o.sig,'nom, icône, signature qui suit un point déplacé : '+o.nom);
  A(o.sym.ok&&pres(o.sym.v,o.plein.v,1e-6)&&o.symPts===17,'moitié + reflet = forme entière ('+Math.round(o.sym.v)+' / '+Math.round(o.plein.v)+', '+o.symPts+' points)');
  A(o.coque.ok&&o.coque.v<o.pleinG.v*0.5&&o.coque.v>o.pleinG.v*0.2&&!o.coque.m.length,'coque de 3 mm : creuse et valide ('+Math.round(o.coque.v)+' sur '+Math.round(o.pleinG.v)+') '+o.coque.m);
  A(o.coqVif.ok&&pres(o.coqVif.v,8000-16*16*16,1e-6)&&!o.coqVif.m.length,'coque de 2 mm d’un cube à plis vifs : paroi de 2 mm partout (matière '+(o.coqVif.v&&o.coqVif.v.toFixed(1))+' pour 3904) '+(o.coqVif.m||o.coqVif.err||''));
  A(o.coqL.ok&&pres(o.coqL.v,24000-896*16,1e-6)&&!o.coqL.m.length,'coque de 2 mm d’un L à plis vifs : chaque face reculée de 2 mm, creux compris (matière '+(o.coqL.v&&o.coqL.v.toFixed(1))+' pour 9664) '+(o.coqL.m||o.coqL.err||''));
  A(o.coqTrop.ok&&pres(o.coqTrop.v,8000,1e-6)&&(o.coqTrop.m||[]).some(m=>/épaisseur trop forte/.test(m)),'coque de 12 mm d’un cube de 20 : forme laissée pleine et c’est dit (volume '+(o.coqTrop.v&&o.coqTrop.v.toFixed(1))+' ; '+(o.coqTrop.m||o.coqTrop.err||'')+')');
  A(o.coqDoux[0]>1.9&&o.coqDoux[1]<2.1,'coque de 2 mm d’un galet (cube lissé) : paroi de '+o.coqDoux[0].toFixed(2)+' à '+o.coqDoux[1].toFixed(2)+' mm, mesurée de la peau du dedans à celle du dehors');
  A(o.coqBoite[0]>1.85&&o.coqBoite[1]<2.15,'coque de 2 mm de la boîte de départ (120 × 80 × 50) : paroi de '+o.coqBoite[0].toFixed(2)+' à '+o.coqBoite[1].toFixed(2)+' mm');
  A(o.passeLong<1e-3,'« passe par les points », barre fine irrégulière : peau à '+o.passeLong.toFixed(4)+' mm des points');
  A(o.coqPasse[0]>1.85&&o.coqPasse[1]<2.15,'coque de 2 mm, peau qui passe par les points : paroi de '+o.coqPasse[0].toFixed(2)+' à '+o.coqPasse[1].toFixed(2)+' mm');
  A(o.bloc.ok&&o.cut&&pres(o.bloc.v,60*60*40-o.un.v,1e-4),'découpe d’un bloc par un maillage ('+Math.round(o.bloc.v)+')');
  A(o.pli.ok&&o.sansPli.ok&&o.pli.v>o.sansPli.v*1.01,'un pli vif change la forme, qui reste valide ('+Math.round(o.pli.v)+' > '+Math.round(o.sansPli.v)+')');
  A(o.aff[1]===o.aff[0]*4&&pres(o.aff[2],o.aff[3],0.01),'affiner la cage : 4 × plus de faces, même forme ('+Math.round(o.aff[2])+' / '+Math.round(o.aff[3])+')');
  A(o.affP[1]===o.affP[0]*4&&pres(o.affP[2],o.affP[3],0.002)&&pres(o.affP[4],o.affP[5],0.002)&&o.affP[6]<0.01,'affiner la cage d’une peau qui passe par les points : même forme ('+Math.round(o.affP[2])+' / '+Math.round(o.affP[3])+' ; cube '+Math.round(o.affP[4])+' / '+Math.round(o.affP[5])+', coin d’origine à '+o.affP[6].toFixed(3)+' mm de la peau)');
  A(o.passe[0]<0.05&&o.passe[1]>o.plein.v*1.1,'« passe par les points » : la peau touche le coin de la cage (à '+o.passe[0].toFixed(3)+' mm), forme plus pleine ('+Math.round(o.passe[1])+' > '+Math.round(o.plein.v)+')');
  A(o.symCh[1]<o.symCh[0]&&o.symCh[2]===o.symCh[0]&&pres(o.symCh[3],o.symCh[4],1e-9)&&pres(o.symCh[3],o.symCh[5],1e-9)&&/ligne de points/.test(o.symCh[6]),'symétrie posée puis retirée dans le panneau : '+o.symCh[0]+' → '+o.symCh[1]+' → '+o.symCh[2]+' points, même forme ; refus sans ligne de points sur le plan');
  A(/cage ouverte/.test(o.ouvert.err||'')&&/plate|volume/.test(o.plat.err||'')&&/sens contraires/.test(o.sens.err||''),'refus : cage ouverte, plate, faces en sens contraires');
  A(o.repli===1&&o.attente===true,'sans noyau : peau en triangles ; noyau en cours de chargement : la pièce l’attend');
  console.log(ko?'*** '+ko+' ÉCHEC(S) ***':'*** TOUT PASSE ***');process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
