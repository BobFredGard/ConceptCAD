// Tôlerie (V1.20.0, src/87-tolerie.js et 87-tolerie-deplie.js), sur noyau réel : volumes et longueurs à plat calculés à la main.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  const R=String.raw`
  const out={fails:[],log:[]},A=(c,m)=>{(c?out.log:out.fails).push(m);},pres=(a,b,t)=>Math.abs(a-b)<(t||0.01);
  const vol=s=>Math.abs(occShapeVolume(s));
  const box=(x0,y0,z0,x1,y1,z1)=>{const p=new occt.gp_Pnt_3(x0,y0,z0),q=new occt.gp_Pnt_3(x1,y1,z1),m=new occt.BRepPrimAPI_MakeBox_3(p,q),s=m.Shape();[m,p,q].forEach(o=>o.delete());return s;};
  const moins=(a,b)=>{const n=occCut(a,b);a.delete();b.delete();return n;},plus=(a,b)=>{const n=occFuse(a,b),u=occUnify(n);a.delete();b.delete();return u;};
  const cyl=(p,d,r,h)=>{const P=new occt.gp_Pnt_3(...p),D=new occt.gp_Dir_4(...d),x=new occt.gp_Ax2_3(P,D),m=new occt.BRepPrimAPI_MakeCylinder_3(x,r,h),s=m.Shape();[P,D,x,m].forEach(o=>o.delete());return s;};
  // face plane de normale n, la plus loin dans ce sens (ou la moins loin)
  const face=(s,n,pos)=>{let b=null,d0=-1e9;occSubShapes(s,'TopAbs_FACE').forEach(f=>{const r=occFaceRef(f),q=occSurfDesc(f);f.delete();if(q.k!=='pl'||!r||occDot3(r.n,n)<0.999)return;const d=pos==null?occDot3(r.pos,n):-Math.abs(occDot3(r.pos,n)-pos);if(d>d0){d0=d;b=r;}});return b;};
  const F=(s,o)=>Object.assign({type:'xshell',kind:'tole',faces:[],plies:[],fendues:[],thick:2,ray:2,jeu:0.2,kf:0.44,deja:false},o);
  const BA=(r,t,deg)=>(deg||90)*Math.PI/180*(r+0.44*t);
  const go=(nom,s,f)=>{const r=occApplyTole(s,f);A(!r.fatal&&r.shape,nom+' : '+(r.fatal?r.warnings.join():'tôle faite'));if(r.fatal)return null;A(occCoqueValide(r.shape),nom+' : solide valide');let d=null;try{d=tolDeplier(r.shape,f);}catch(e){A(false,nom+' : déplié — '+e.message);}return d?{s:r.shape,d}:null;};
  const Z=[0,0,1],z=[0,0,-1],X=[1,0,0],x=[-1,0,0],Y=[0,1,0],y=[0,-1,0];

  { // bac plein 100 × 80 × 30, dessus ouvert : 4 plis, 4 fentes
    const s=box(0,0,0,100,80,30),f=F(s,{base:face(s,z),faces:[face(s,Z)]}),r=go('bac',s,f);
    if(r){
      const h=30-4,L=(100-8)+2*(BA(2,2)+h),H=(80-8)+2*(BA(2,2)+h);
      A(r.d.plis.length===4&&r.d.plis.every(p=>pres(p.deg,90)&&!p.haut&&pres(p.rin,2)),'bac : 4 plis à 90° vers l’arrière, R 2');
      A(pres(r.d.W,L)&&pres(r.d.H,H),'bac : flan '+r.d.W.toFixed(3)+' × '+r.d.H.toFixed(3)+' (attendu '+L.toFixed(3)+' × '+H.toFixed(3)+')');
      // volume : fond + 4 plis (longueur 92 ou 72) + 4 volets (retrait 2,1 de chaque côté)
      const sec=Math.PI/4*(16-4),v=92*72*2+2*(92+72)*sec+2*26*2*(100-4.2+80-4.2);
      A(pres(vol(r.s),v,0.5),'bac : volume '+vol(r.s).toFixed(1)+' (attendu '+v.toFixed(1)+')');
      const a=92*72+2*(92+72)*BA(2,2)+2*26*(95.8+75.8);A(pres(r.d.aire,a,0.5),'bac : surface à plat '+r.d.aire.toFixed(1)+' (attendu '+a.toFixed(1)+')');
      const t=tolDxf(r.d,'Bac'),g=mepDxfParse(t);A(pres(g.bbox.w,L)&&pres(g.bbox.h,H)&&g.els.filter(e=>e.k==='hidden').length===4,'bac : DXF relu, '+g.n+' éléments dont 4 plis');
      // trous ajoutés APRÈS : un dans le fond, un en travers d'un pli
      let p=moins(occShapeCopy(r.s),cyl([50,40,-1],Z,5,10));p=moins(p,cyl([50,-1,-1],[0,Math.SQRT1_2,Math.SQRT1_2],3,12));
      const d=tolDeplier(p,f);A(d.contours.length===3,'bac percé après : '+(d.contours.length-1)+' trous au déplié');
      A(d.contours.some(c=>c.length===1&&c[0].t==='C'&&pres(c[0].r,5)),'bac percé : trou rond Ø 10 exact');
      A(d.plis.length===5,'bac percé : la ligne de pli s’interrompt au trou ('+d.plis.length+' traits)');
      A(pres(d.W,r.d.W)&&pres(d.H,r.d.H)&&d.aire<r.d.aire-Math.PI*25,'bac percé : même flan, moins de surface');
    }
  }
  { // boîte fermée : 5 plis, 7 fentes, sans recouvrement ; autre solution
    const s=box(0,0,0,100,80,30),f=F(s,{base:face(s,z)}),cp=occShapeCopy(s),hs=[],m=tolModele(cp,tolOptions(cp,f,hs));
    A(m.arbre.length===5&&m.fentes.length===7&&!m.recouvre&&m.nAlt>1,'boîte fermée : 5 plis, 7 fentes, '+m.nAlt+' solutions');hs.forEach(occFree);occDispose(m.bin);
    const r=go('boîte fermée',s,f);if(r)A(r.d.plis.length===5,'boîte fermée : 5 plis au déplié');
    const f2=F(cp,{base:face(cp,z),alt:1}),r2=go('boîte, autre solution',occShapeCopy(cp),f2);if(r&&r2)A(!pres(r2.d.W,r.d.W)||!pres(r2.d.H,r.d.H),'boîte : l’autre solution donne un autre flan');
    // arête imposée : le couvercle tient au côté X
    const f3=F(cp,{base:face(cp,z),plies:[[face(cp,Z),face(cp,X)]]}),r3=go('boîte, pli imposé',occShapeCopy(cp),f3);if(r3)A(pres(r3.d.W,92+2*(BA(2,2)+26)+0,200)&&r3.d.plis.length===5,'boîte : pli imposé accepté');
    // tout fendre autour d'une face : refus, pièce intacte
    const c=face(cp,Z),f4=F(cp,{base:face(cp,z),fendues:[X,x,Y,y].map(n=>[c,face(cp,n)])}),q=occShapeCopy(cp),r4=occApplyTole(q,f4);
    A(r4.fatal&&r4.shape===q&&/ne tient plus/.test(f4._err),'face détachée : refus, pièce gardée ('+f4._err+')');
    const f5=F(cp,{base:face(cp,z),faces:[c],ray:30}),r5=occApplyTole(occShapeCopy(cp),f5);A(r5.fatal&&/rayon/.test(f5._err),'rayon trop grand : refus ('+f5._err+')');
    const f6=F(cp,{base:face(cp,z),faces:[c],ray:30}),e6=(()=>{try{tolModele(cp,tolOptions(cp,f6,[]));}catch(e){return e;}})();A(e6&&e6.tolFaces.length>0,'refus : la face en cause est donnée');
  }
  { // équerre déjà mince à angles vifs, volet plus étroit que la semelle
    let s=plus(box(0,0,0,100,60,3),box(30,0,0,70,3,40));const f=F(s,{base:face(s,z),thick:3,ray:3,deja:null}),r=go('équerre à volet étroit',s,f);
    if(r){const H=(60-6)+BA(3,3)+(40-6);A(r.d.plis.length===1&&pres(r.d.plis[0].lon,40,0.02),'équerre : un pli de 40 mm ('+(r.d.plis[0]||{}).lon+')');A(pres(r.d.W,100)&&pres(r.d.H,H),'équerre : flan '+r.d.W.toFixed(3)+' × '+r.d.H.toFixed(3)+' (attendu 100 × '+H.toFixed(3)+')');
      const b=occCoqueBBox(r.s);A(pres(vol(r.s),(100*60-46*6)*3+Math.PI/4*(36-9)*40+34*40*3,1),'équerre : volume '+vol(r.s).toFixed(1));}
  }
  { // équerre prise par l'intérieur (pli creux) : même pièce, pli vers soi
    const s=moins(box(0,0,0,50,60,40),box(2,-1,2,60,61,50)),f=F(s,{base:face(s,Z,2),ray:2,deja:null}),r=go('équerre par l’intérieur',s,f);
    if(r){const H=2*0+(50-4)+(40-4)+BA(2,2);A(r.d.plis.length===1&&r.d.plis[0].haut&&pres(Math.max(r.d.W,r.d.H),H),'équerre intérieure : longueur '+Math.max(r.d.W,r.d.H).toFixed(3)+' (attendu '+H.toFixed(3)+'), pli vers soi');
      // la pièce refaite est une tôle à plis arrondis : reprise telle quelle par une 2e tôlerie
      const v=vol(r.s),g=F(r.s,{base:face(r.s,Z,2),deja:null}),r2=occApplyTole(r.s,g);A(!r2.fatal&&r2.shape===r.s&&pres(vol(r2.shape),v),'déjà pliée : solide gardé tel quel');
      const d2=tolDeplier(r2.shape,g);A(pres(d2.W,r.d.W)&&pres(d2.H,r.d.H),'déjà pliée : même déplié');}
  }
  { // pli à 45° : bloc à pan incliné (section trapèze), dessus et côtés ouverts
    const pr=(L,v)=>{const b=[],P=L.map((p,i)=>({p:[p,L[(i+1)%L.length]]})),q=tolPrisme(P,v,b);occDispose(b);return q;};
    const s=pr([[0,0,0],[60,0,0],[90,0,30],[0,0,30]],[0,50,0]),f=F(s,{base:face(s,z),faces:[face(s,Z),face(s,Y),face(s,y),face(s,x)]}),r=go('pli à 45°',s,f);
    if(r){const t=4*Math.tan(Math.PI/8),L=60-t+BA(2,2,45)+30*Math.SQRT2-t;A(r.d.plis.length===1&&pres(r.d.plis[0].deg,45)&&pres(r.d.W,L),'pli à 45° : longueur '+r.d.W.toFixed(3)+' (attendu '+L.toFixed(3)+')');}
  }
  { // bloc en L : deux volets au creux se recouvrent à plat → refus clair si rien d'autre n'est possible
    const s=moins(box(0,0,0,100,100,30),box(50,50,-1,101,101,31)),f=F(s,{base:face(s,z),faces:[face(s,Z)]}),r=occApplyTole(s,f);
    A(!r.fatal||/recouvrent/.test(f._err),'bloc en L : '+(r.fatal?'refus ('+f._err+')':'une solution sans recouvrement'));
  }
  { // trou dans la forme d'origine, coin arrondi, face courbe refusée
    let s=box(0,0,0,100,80,30);s=moins(s,cyl([50,40,-1],Z,8,40));
    const r=go('bac percé avant',occShapeCopy(s),F(s,{base:face(s,z),faces:[face(s,Z)]}));if(r)A(r.d.contours.length===2&&r.d.contours[1].length===1&&pres(r.d.contours[1][0].r,8),'bac percé avant : le trou Ø 16 est gardé');
    const c=cyl([0,0,0],Z,20,30),f=F(c,{base:face(c,z),faces:[face(c,Z)]}),q=occApplyTole(c,f);A(q.fatal&&/courbe/.test(f._err),'cylindre : refus ('+f._err+')');
  }
  { // profils minces à angles vifs, extrudés : Z, U à retours (C), puis la pièce pliée relue comme un STEP
    const pr=(P,L)=>{const b=[],q=tolPrisme(P.map((p,i)=>({p:[[p[0],0,p[1]],[P[(i+1)%P.length][0],0,P[(i+1)%P.length][1]]]})),[0,L,0],b);occDispose(b);return q;};
    const z1=pr([[0,0],[52,0],[52,38],[90,38],[90,40],[50,40],[50,2],[0,2]],70),fz=F(z1,{base:face(z1,z,0),deja:null}),r=go('pli en Z',z1,fz);
    if(r){const L=(52-4)+(40-4-4)+(40-4)+2*BA(2,2);A(r.d.plis.length===2&&r.d.plis[0].haut!==r.d.plis[1].haut,'Z : deux plis de sens contraires');A(pres(Math.max(r.d.W,r.d.H),L)&&pres(Math.min(r.d.W,r.d.H),70),'Z : flan '+r.d.W.toFixed(3)+' × '+r.d.H.toFixed(3)+' (attendu '+L.toFixed(3)+' × 70)');}
    const u=pr([[0,0],[80,0],[80,40],[60,40],[60,38],[78,38],[78,2],[2,2],[2,38],[20,38],[20,40],[0,40]],70),fu=F(u,{base:face(u,z,0),deja:null}),q=go('C à retours',u,fu);
    if(q){const L=(80-8)+2*(40-8)+2*(20-4)+4*BA(2,2);A(q.d.plis.length===4&&pres(Math.max(q.d.W,q.d.H),L),'C : 4 plis, longueur '+Math.max(q.d.W,q.d.H).toFixed(3)+' (attendu '+L.toFixed(3)+')');
      const g=F(q.s,{base:face(q.s,x),deja:null}),w=occApplyTole(q.s,g),d=tolDeplier(w.shape,g);A(!w.fatal&&w.shape===q.s&&pres(d.W*d.H,q.d.W*q.d.H,0.5),'C relu depuis un autre côté : même flan, pièce inchangée');
      // découpe à cheval sur un pli : oblong traversant fond et côté
      const t=moins(occShapeCopy(q.s),box(70,25,-1,90,45,15)),e=tolDeplier(t,fu);A(e.contours.length===2&&e.plis.length===5,'C : découpe à cheval sur un pli, '+(e.contours.length-1)+' ouverture');const av=q.d.aire-e.aire,at=20*((76-70)+BA(2,2)+(15-4));A(pres(av,at,0.1),'C : surface ouverte '+av.toFixed(2)+' (attendu '+at.toFixed(2)+')');}
  }
  A(shellName({type:'xshell',kind:'tole',thick:1.5,ray:2})==='Tôlerie · ép. 1,5 mm · R 2','nom : '+shellName({type:'xshell',kind:'tole',thick:1.5,ray:2}));
  return out;`;
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log('=== Tôlerie ===');
  o.log.forEach(m=>console.log('  ✓ '+m));
  o.fails.forEach(m=>console.log('  ✗ '+m));
  console.log(o.fails.length?'ÉCHEC : '+o.fails.length:'*** TOUT PASSE ***');
  process.exit(o.fails.length?1:0);
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
