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
  { // V1.35.5 : chant choisi comme face à plat d'une pièce déjà en tôle — refus dit (avant : pièce prise pour une forme pleine)
    const s=plus(box(0,0,0,100,60,3),box(0,0,0,3,60,40)),f=F(s,{base:face(s,X),thick:3,ray:3,deja:null}),r=occApplyTole(s,f);
    A(!!r.fatal&&/chant/.test((r.warnings||[]).join()),'chant choisi comme face à plat : refusé avec un message — '+(r.fatal?(r.warnings||[]).join():'tôle faite, volume '+vol(r.shape).toFixed(0)));
    // témoins : une boîte pleine posée sur un petit côté reste acceptée, et la grande face de l'équerre aussi
    const b=box(0,0,0,100,100,20),fb=F(b,{base:face(b,x),faces:[face(b,X)]}),rb=occApplyTole(b,fb);A(!rb.fatal,'boîte pleine 100 × 100 × 20 posée sur un côté : toujours acceptée'+(rb.fatal?' — '+rb.warnings.join():''));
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
  { // V1.24.0 (Fred : « 2 pliures ont une arête vive ») : coque PUIS tôlerie ; la coque arrondit d'un seul côté les angles rentrants
    const pr=(P,h)=>{const b=[],q=tolPrisme(P.map((p,i)=>({p:[[p[0],p[1],0],[P[(i+1)%P.length][0],P[(i+1)%P.length][1],0]]})),[0,0,h],b);occDispose(b);return q;};
    const PO=[[0,0],[45,-45],[130,-60],[300,-130],[300,0],[160,40],[110,70],[50,70]],n=PO.map((p,i)=>{const q=PO[(i+1)%PO.length],l=Math.hypot(q[0]-p[0],q[1]-p[1]);return [(q[1]-p[1])/l,-(q[0]-p[0])/l,0];});
    const plein=pr(PO,50),cq=occApplyCoque(occShapeCopy(plein),{type:'xshell',thick:2,faces:[face(plein,Z),face(plein,X)]}).shape;
    // chaque pli : deux cylindres de même axe, R 2 dedans et R 4 dehors
    const rayons=s=>{const C=occSubShapes(s,'TopAbs_FACE').map(h=>{const q=occSurfDesc(h);h.delete();return q;}).filter(q=>q.k==='cy');
      return C.map(q=>C.filter(p=>Math.abs(Math.abs(occDot3(p.a,q.a))-1)<1e-6&&Math.hypot(...occCross3(occSub3(p.p,q.p),q.a))<1e-4).map(p=>p.r.toFixed(2)).sort().join('/'));};
    for(const [nom,nb,zb] of [['par-dessous',z,0],['par le dedans',Z,2]]){
      const s=occShapeCopy(cq),fd=face(s,nb,zb),mur=i=>{const L=occSubShapes(s,'TopAbs_FACE').map(h=>{const r=occFaceRef(h);h.delete();return r;}).filter(r=>r&&occDot3(r.n,n[i])*(zb?-1:1)>0.9999);
        const d=r=>Math.abs(occDot3(occSub3(r.pos,[...PO[i],0]),n[i]));return L.sort((a,b)=>zb?d(b)-d(a):d(a)-d(b)).find(r=>zb?d(r)>1&&d(r)<3:d(r)<0.1);};
      const M=[0,1,2,4,5,6,7].map(mur),f=F(s,{base:fd,deja:null,fendues:M.slice(0,6).map(m=>[fd,m])}),r=go('coque puis tôlerie, '+nom,s,f);
      if(r){const C=rayons(r.s);A(C.length===14&&C.every(t=>t==='2.00/4.00'),'coque puis tôlerie, '+nom+' : 7 plis, R 2 dedans et R 4 dehors partout');
        A(r.d.plis.length===7&&r.d.plis.every(p=>pres(p.rin,2)),'coque puis tôlerie, '+nom+' : 7 plis au déplié');out.flans=(out.flans||[]).concat([[r.d.W,r.d.H,vol(r.s)]]);}
    }
    const [a,b]=out.flans||[];A(a&&b&&pres(a[0],b[0],0.26)&&pres(a[1],b[1],0.26),'même flan par-dessous et par le dedans, au biais du bout ouvert près ('+JSON.stringify(out.flans)+')');
  }
  { // V1.24.0 dents d'assemblage entre parois et fond : mesurées dans le coin de l'arête
    const coin=(s,b)=>{const c=occCommon(s,b),n=occSubShapes(c,'TopAbs_SOLID');const r=[vol(c),n.length];n.forEach(x=>x.delete());c.delete();b.delete();return r;};
    const s=box(0,0,0,100,80,30),fd=face(s,z),o={base:fd,faces:[face(s,Z)],fendues:[x,Y,y].map(n=>[fd,face(s,n)]),dents:1,dentL:15,dentE:18};
    const sans=go('bac sans dents',occShapeCopy(s),F(s,Object.assign({},o,{dents:0}))),r=go('bac à dents',occShapeCopy(s),F(s,o));
    if(r&&sans){
      A(r.d.plis.length===sans.d.plis.length&&r.d.contours.length===1,'dents : mêmes plis, '+r.d.plis.length);
      const b=occCoqueBBox(r.s),b0=occCoqueBBox(sans.s);A(JSON.stringify(b.map?b.map(v=>+v.toFixed(3)):b)===JSON.stringify(b0.map?b0.map(v=>+v.toFixed(3)):b0),'dents : même encombrement, au ras du dehors');
      // arête avant (y = 0), coin de 2 × 2 sur toute la longueur : rien sans dents, dents des deux tôles avec
      const v0=coin(sans.s,box(8,0,0,92,2,2)),v=coin(r.s,box(8,0,0,92,2,2));
      A(v0[0]<1e-6,'sans dents : coin vide');
      // moitié du dehors : les dents de la paroi seules (fond rentré d'une demi-épaisseur) ; moitié du dedans : les deux, 0,2 de jeu entre elles
      const de=coin(r.s,box(8,0,0,92,1,2)),dd=coin(r.s,box(8,1,0,92,2,2));
      A(de[1]===3&&pres(de[0],3*15*1,0.01)&&coin(r.s,box(8,0,0,92,1,1))[0]<1e-6,'dents : 3 de 15 mm ; celles de la paroi et du fond rentrées de 1 mm pour la soudure ('+de[1]+', '+de[0].toFixed(2)+')');
      A(dd[1]===7&&pres(dd[0],3*15+(84-45-6*0.2)*2,0.01),'dents : le fond remplit tout entre elles, 0,2 de jeu sur chaque flanc ('+dd[1]+', '+dd[0].toFixed(2)+')');
      const r0=go('dents sans retrait',occShapeCopy(s),F(s,Object.assign({},o,{dentR:0})));if(r0)A(pres(coin(r0.s,box(8,0,0,92,1,2))[0],(84-1.2)*2,0.01),'retrait 0 : dents du fond au ras du dehors');
      // fond du creux : 0,2 sous la dent
      const g=coin(r.s,box(45,2,0,55,2.2,2)),g1=coin(r.s,box(45,2.2,0,55,2.3,2));A(g[0]<1e-6&&pres(g1[0],10*0.1*2,1e-3),'dents : 0,2 de jeu au bout ('+g[0].toFixed(4)+' / '+g1[0].toFixed(4)+')');
      const t=tolDxf(r.d,'B');A(/ENDSEC/.test(t)&&pres(mepDxfParse(t).bbox.w,r.d.W),'dents : DXF relu');
      const j0=occApplyTole(occShapeCopy(s),F(s,Object.assign({},o,{jeu:0})));A(j0.fatal&&/jeu/.test(j0.warnings.join()),'dents sans jeu : refus ('+j0.warnings+')');
    }
    // toutes les fentes d'une boîte fermée, dents plus longues que l'arête → une seule
    const f2=F(s,{base:fd,dents:2,dentL:20,dentE:20}),r2=go('boîte fermée, dents partout',occShapeCopy(s),f2);
    const f3=F(s,{base:fd,faces:[face(s,Z)],fendues:o.fendues,dents:1,dentL:200,dentE:20}),r3=go('dents plus longues que l’arête',occShapeCopy(s),f3);if(r3)A(coin(r3.s,box(8,0,0,92,2,2))[0]>20,'dent trop longue : ramenée au tiers de l’arête');
    // fond pris par-dessous ou par le dedans d'une coque : même tôle
    const cq=occApplyCoque(occShapeCopy(s),{type:'xshell',thick:2,faces:[face(s,Z)]}).shape,k=(b,w)=>{const q=occShapeCopy(cq);const fo=F(q,Object.assign({},o,{base:b,faces:[],deja:null,fendues:w.map(m=>[b,m])}));return go('coque à dents',q,fo);};
    const e=k(face(cq,z),[face(cq,x),face(cq,Y),face(cq,y)]),i=k(face(cq,Z,2),[face(cq,X,2),face(cq,y,-78),face(cq,Y,2)]);
    if(e&&i&&r)A(pres(vol(e.s),vol(r.s),0.1)&&pres(vol(i.s),vol(r.s),0.1),'dents : même tôle depuis la forme pleine, la coque par-dessous et par le dedans ('+[r,e,i].map(q=>vol(q.s).toFixed(1)).join(' / ')+')');
    // parois penchées : tronc à 60° et 120°
    const pr=(L,v)=>{const b=[],P=L.map((p,i)=>({p:[p,L[(i+1)%L.length]]})),q=tolPrisme(P,v,b);occDispose(b);return q;};
    const t=pr([[0,0,0],[100,0,0],[125,0,43.30127],[25,0,43.30127]],[0,90,0]),ft=face(t,z);
    const LL=occSubShapes(t,'TopAbs_FACE').map(h=>{const r=occFaceRef(h);h.delete();return r;}),ob=LL.filter(r=>Math.abs(r.n[0])>0.5);
    ob.forEach(w=>{const a=ob.find(q=>q!==w),q=go('dents, paroi penchée à '+(w.n[2]>0?120:60)+'°',occShapeCopy(t),F(t,{base:ft,faces:[face(t,Z),a],fendues:[[ft,w]],dents:1}));if(q){const b=occCoqueBBox(q.s);A(b[2]>-1e-3&&b[0]>-1e-3&&b[3]<125.001,'dents, paroi penchée : rien ne dépasse du fond');}});
  }
  { // V1.25.0 : pièce de Fred (coque puis tôlerie, fond par le dedans) : dents tout le long, fond détaché, parois en morceaux
    const pr=(P,h)=>{const b=[],q=tolPrisme(P.map((p,i)=>({p:[[p[0],p[1],0],[P[(i+1)%P.length][0],P[(i+1)%P.length][1],0]]})),[0,0,h],b);occDispose(b);return q;};
    const PO=[[-74,-50],[-24,-50],[60,-28],[132,-28],[132,30],[56,30],[-16,54],[-74,54]],plein=pr(PO,34),cq=occApplyCoque(occShapeCopy(plein),{type:'xshell',thick:2,faces:[face(plein,Z),face(plein,X)]}).shape;
    const nbS=s=>{const L=occSubShapes(s,'TopAbs_SOLID');L.forEach(occFree);return L.length;},tr=occCommon(plein,box(-80,-60,1,140,60,2)),v0=vol(tr),peau=moins(occShapeCopy(tr),pr([[-73,-49],[-24.13,-49],[59.87,-27],[132,-27],[132,29],[55.844,29],[-16.156,53],[-73,53]],3));
    const fait=(nom,b,zb,o)=>{const s=occShapeCopy(cq),f=F(s,Object.assign({base:face(s,b,zb),deja:null,dents:1,dentL:15,dentE:15},o)),r=go(nom,s,f);if(!r)return null;r.f=f;r.n=nbS(r.s);r.p=r.d.pieces||[r.d];r.b=occCoqueBBox(r.s).map(v=>+v.toFixed(2)).join();
      r.dehors=vol(occCut(r.s,plein));r.haut=r.p.slice(1).every(p=>pres(p.H,33,0.01));return r;};
    const a=fait('Fred, attaché',Z,2,{}),d=fait('Fred, fond détaché',Z,2,{detache:1}),e=fait('Fred, parois en 2',Z,2,{detache:1,morceaux:2}),g=fait('Fred, parois en 3, dents partout',z,0,{detache:1,morceaux:3,dents:2});
    if(a&&d&&e&&g){
      A(a.n===1&&d.n===2&&e.n===3&&g.n===4&&[a,d,e,g].every(r=>r.p.length===r.n),'1, 2, 3 et 4 pièces séparées, autant de dépliés');
      A([a,d,e,g].every(r=>r.b==='-74,-50,0,132,54,34'&&r.dehors<0.3),'même encombrement ; au dehors, seul l’arrondi des plis rentrants ('+[a,d,e,g].map(r=>r.b+' +'+r.dehors.toFixed(3)).join(' ; ')+')');
      A(d.p[0].nom==='Fond'&&d.p[0].plis.length===0&&d.p[1].nom==='Parois'&&d.p[1].plis.length===6&&d.haut&&e.haut&&g.haut,'fond sans pli, bandes de parois de 33 mm de haut (34 moins le retrait des dents)');
      A(e.p[1].plis.length+e.p[2].plis.length===5&&Math.max(e.p[1].W,e.p[2].W)<0.62*d.p[1].W,'parois en 2 : coupe équilibrée ('+e.p.slice(1).map(p=>p.W.toFixed(1)).join(' + ')+' mm)');
      // sous les parois : la demi-épaisseur du dedans est pleine tout le long, au jeu près
      const pa=vol(occCommon(d.s,tr)),sansTrou=v0-vol(peau);
      A(pa-vol(occCommon(d.s,peau))>sansTrou*0.985,'fond détaché : plus de manque au droit des plis ('+((pa-vol(occCommon(d.s,peau)))/sansTrou*100).toFixed(2)+' % plein)');
      // coupe choisie : l'arête entre les deux parois du bout
      const D=d.d,t=tolDxf(D,'F'),gx=mepDxfParse(t);A(pres(gx.bbox.h,D.H,0.01)&&D.contours.length===2&&gx.els.filter(u=>u.k==='hidden').length===6,'DXF : les 2 pièces dans un même fichier');
      const u=mepDxfParse(tolDxf(tolPiece(D,2),'F'));A(pres(u.bbox.w,d.p[1].W,0.01)&&pres(u.bbox.h,33,0.01),'DXF : une pièce seule');
      // coupe imposée au clic : la pièce se coupe là, et seulement là
      const c=occShapeCopy(cq),c1=face(c,X,-72),c2=face(c,[0,1,0],-48),ff=F(c,{base:face(c,Z,2),deja:null,dents:1,detache:1,morceaux:2,fendues:[[c1,c2]]}),rr=go('coupe choisie',c,ff);
      if(rr)A(rr.d.pieces.length===3&&Math.min(rr.d.pieces[1].plis.length,rr.d.pieces[2].plis.length)===2&&Math.max(rr.d.pieces[1].plis.length,rr.d.pieces[2].plis.length)===3,'coupe choisie : '+rr.d.pieces.slice(1).map(p=>p.plis.length+' plis').join(' + '));
      // V1.35.1 : coupe choisie dont une des deux faces n'est plus retrouvée : la tôle se fait (plis choisis automatiquement), et la fonction le signale
      { const cp=occShapeCopy(cq),perdue={pos:[500,500,500],dim:[1,1,1],n:[0.6,0,0.8]},fp=F(cp,{base:face(cp,Z,2),deja:null,dents:1,detache:1,morceaux:2,fendues:[[face(cp,X,-72),perdue]],plies:[[perdue,face(cp,[0,1,0],-48)]]}),rp=occApplyTole(cp,fp);
        A(!rp.fatal&&fp._m&&fp._m.t===3&&fp._m.m===1&&rp.warnings.some(w=>/2 arête.*introuvable/.test(w)),'coupe et pli choisis dont une face est perdue : signalés, la tôle est faite ('+JSON.stringify(fp._m)+' ; '+(rp.warnings.join(' | ')||'aucun avertissement')+')');
        A(ff._m&&ff._m.t===2&&ff._m.m===2,'coupe choisie retrouvée : rien à signaler ('+JSON.stringify(ff._m)+')'); }
      // trou percé après dans une paroi : dans le bon déplié
      const h=moins(occShapeCopy(e.s),cyl([100,-40,18],[0,1,0],4,20)),dh=tolDeplier(h,e.f);A(dh.pieces.filter(p=>p.contours.length===2).length===1&&dh.pieces[0].contours.length===1,'trou percé après : sur une seule des parois');
    }
    { // V1.35.1 : tôlerie « déjà en tôle » à fond détaché, validée sur une coque de 2 mm ; la coque passe à 3 mm : le déplié suit la pièce
      const c3=occApplyCoque(occShapeCopy(plein),{type:'xshell',thick:3,faces:[face(plein,Z),face(plein,X)]}).shape,o3={base:face(c3,Z,3),deja:true,dents:1,dentL:15,dentE:15,detache:1};
      const av=go('coque passée à 3 mm sous une tôlerie de 2',occShapeCopy(c3),F(c3,Object.assign({},o3,{thick:2}))),neuf=go('la même tôlerie, recréée à 3 mm',occShapeCopy(c3),F(c3,Object.assign({},o3,{thick:3})));
      if(av&&neuf){const t=d=>(d.pieces||[d]).map(p=>p.W.toFixed(3)+' × '+p.H.toFixed(3)).join(' + ');
        A(pres(vol(av.s),vol(neuf.s),0.01)&&av.d.ep===3&&t(av.d)===t(neuf.d)&&/Ep\. 3 mm/.test(tolDxf(av.d,'F')),'fond détaché, coque passée de 2 à 3 mm : déplié à l’épaisseur de la pièce (ép. '+av.d.ep+', '+t(av.d)+' ; recréée : ép. '+neuf.d.ep+', '+t(neuf.d)+')');}
    }
    const bx=box(0,0,0,100,80,30),fb=face(bx,z);
    for(const n of [1,2,4]){const r=go('bac, fond détaché, parois en '+n,occShapeCopy(bx),F(bx,{base:fb,faces:[face(bx,Z)],detache:1,morceaux:n,dents:2,dentL:15,dentE:15}));if(r)A(r.d.pieces.length===n+1&&r.d.plis.length===4-n,'bac : fond + '+n+' paroi(s), '+r.d.plis.length+' plis');}
  }
  { // V1.35.1 : pièces qui ne sont plus à leur place sur la pièce finie (« Déplacer un corps » après la tôlerie) : jamais un déplié incomplet sans rien dire
    const bx=box(0,0,0,100,80,30),fq=F(bx,{base:face(bx,z),faces:[face(bx,Z)],detache:1,morceaux:2,dents:2,dentL:15,dentE:15}),q=go('bac en 3 pièces',occShapeCopy(bx),fq);
    if(q){const t=d=>(d.pieces||[d]).map(p=>p.W.toFixed(2)+' × '+p.H.toFixed(2)).sort().join(' + '),mv=occApplyBodyMove(occShapeCopy(q.s),{steps:[{k:'t',v:[7,-3,2]}]}).shape;
      let dm=null,em='';try{dm=tolDeplier(mv,fq);}catch(e){em=e.message;}
      A(dm&&dm.pieces&&dm.pieces.length===3&&t(dm)===t(q.d),'corps déplacé après la tôlerie : les 3 pièces sont au déplié ('+(dm?t(dm):em)+' ; avant le déplacement : '+t(q.d)+')');
      // déplacées ET recoupées en plus de pièces que prévu : on ne sait plus laquelle est laquelle → refus dit
      const cp=moins(mv,box(50,-10,-10,50.5,100,40));let d2=null,e2='';try{d2=tolDeplier(cp,fq);}catch(e){e2=e.message;}
      A(!d2&&/retrouv/.test(e2),'pièces déplacées puis recoupées : '+(d2?'déplié à '+(d2.pieces||[d2]).length+' pièce(s), sans rien dire':'refus ('+e2+')'));cp.delete();}
    bx.delete();
  }
  { // V1.35.1 : pli à 180° (U à fond rond déjà en tôle : ép. 2, R int. 8, ailes de 20 et de 30). Les normales des deux ailes sont opposées
    // quel que soit le sens du pli : le sens se jouait sur un arrondi de calcul, selon la place de la pièce. Quatre places, deux ailes de départ.
    const prof=(segs,B,L)=>{const b=[],to=p=>[0,1,2].map(i=>B.o[i]+B.u[i]*p[0]+B.w[i]*p[1]),q=tolPrisme(segs.map(s=>({p:s.p.map(to),arc:!!s.arc})),B.v.map(x=>x*L),b);occDispose(b);return q;};
    const bu=tolNorm([1,1,0]),bw=tolNorm([-1,1,1]),bases={'X-Z':{o:[0,0,0],u:X,w:Z,v:Y},'X-Z retourné':{o:[0,0,0],u:X,w:Z,v:y},'Y-X':{o:[3,5,7],u:Y,w:X,v:Z},'de biais':{o:[1,2,3],u:bu,w:bw,v:tolNorm(occCross3(bu,bw))}};
    // grande face plane d'une aile, vue du dehors (c = -1 : aile de 20, c = 1 : aile de 30)
    const aile=(s,B,c)=>{let b=null,a0=0;occSubShapes(s,'TopAbs_FACE').forEach(h=>{const r=occFaceRef(h),q=occSurfDesc(h);h.delete();if(q.k!=='pl'||!r||occDot3(r.n,B.u.map(x=>x*c))<0.999||(occDot3(occSub3(r.pos,B.o),B.u)<0)!==(c<0))return;const d=r.dim.slice().sort((p,q)=>q-p),a=d[0]*d[1];if(a>a0){a0=a;b=r;}});return b;};
    const dev=Math.PI*(8+0.44*2),fond=[{p:[[-10,30],[-10,10]]},{arc:1,p:[[-10,10],[0,0],[10,10]]}],dedans=[{p:[[8,40],[8,10]]},{arc:1,p:[[8,10],[0,2],[-8,10]]},{p:[[-8,10],[-8,30]]},{p:[[-8,30],[-10,30]]}];
    const U=fond.concat([{p:[[10,10],[10,40]]},{p:[[10,40],[8,40]]}],dedans),UV=fond.concat([{p:[[10,10],[10,38]]},{p:[[10,38],[25,38]]},{p:[[25,38],[25,40]]},{p:[[25,40],[8,40]]}],dedans);
    const bad=[],bad2=[],vu=[],vu2=[];
    for(const k in bases)for(const c of [-1,1]){const B=bases[k],nom=k+', aile de '+(c<0?20:30);
      { // 1) trou Ø 6 percé dans le fond rond, à 45° du côté de l'aile de 20 : à plat, son centre est à 20 + un quart du développé du bout de cette aile
        const s=moins(prof(U,B,50),cyl([0,1,2].map(i=>B.o[i]+B.w[i]*10+B.v[i]*15),tolNorm([0,1,2].map(i=>-B.u[i]-B.w[i])),3,14)),f=F(s,{base:aile(s,B,c),deja:null}),r=occApplyTole(s,f);let t='';
        try{if(r.fatal)t='refus — '+f._err;else{const d=tolDeplier(r.shape,f),long=Math.max(d.W,d.H),iy=d.H>d.W?1:0;
          if(!pres(long,50+dev)||!pres(Math.min(d.W,d.H),50)||d.contours.length!==2)t='flan '+d.W.toFixed(2)+' × '+d.H.toFixed(2)+', '+(d.contours.length-1)+' trou(s)';
          else{let lo=1e9,hi=-1e9;d.contours[1].forEach(e=>(e.p||[e.a,e.b]).forEach(q=>{lo=Math.min(lo,q[iy]);hi=Math.max(hi,q[iy]);}));const m=(lo+hi)/2,bout=Math.min(m,long-m);vu.push(bout.toFixed(2));if(!pres(bout,20+dev/4,0.05))t='trou à '+bout.toFixed(2)+' mm du bout';}}}catch(e){t='erreur — '+e.message;}
        if(t)bad.push(nom+' : '+t);r.shape.delete();
      }
      { // 2) même U avec un retour à angle vif en haut de l'aile de 30 : la pièce est refaite (rayon au pli vif), son pli à 180° avec
        const s=prof(UV,B,50),f=F(s,{base:aile(s,B,c),deja:true}),r=occApplyTole(s,f);let t='';
        try{if(r.fatal)t='refus — '+f._err;else{const v=vol(r.shape),v0=(Math.PI*(100-64)/2+(20+26+13)*2+Math.PI/4*(16-4))*50,d=tolDeplier(r.shape,f),long=Math.max(d.W,d.H),L0=20+dev+26+BA(2,2)+13;vu2.push(v.toFixed(1)+' / '+long.toFixed(3));
          if(!occCoqueValide(r.shape)||!pres(v,v0,0.5)||!pres(long,L0)||d.plis.length!==2)t='volume '+v.toFixed(1)+' (attendu '+v0.toFixed(1)+'), flan de '+long.toFixed(3)+' (attendu '+L0.toFixed(3)+'), '+d.plis.length+' pli(s)';}}catch(e){t='erreur — '+e.message;}
        if(t)bad2.push(nom+' : '+t);r.shape.delete();
      }
    }
    A(!bad.length,'pli à 180° percé, 4 places × 2 ailes de départ : trou à '+(20+dev/4).toFixed(2)+' mm du bout de l’aile de 20 '+(bad.length?'— FAUX pour '+bad.length+' sur 8 : '+bad.join(' | '):'('+vu.join(', ')+')'));
    A(!bad2.length,'pli à 180° d’une pièce refaite, 4 places × 2 ailes de départ : même tôle '+(bad2.length?'— FAUX pour '+bad2.length+' sur 8 : '+bad2.join(' | '):'(volume / flan : '+vu2.join(', ')+')'));
  }
  A(shellName({type:'xshell',kind:'tole',thick:1.5,ray:2})==='Tôlerie · ép. 1,5 mm · R 2','nom : '+shellName({type:'xshell',kind:'tole',thick:1.5,ray:2}));
  { // V1.35.1 : la tôlerie dans un vrai rejeu (points de contrôle, src/20-70) — elle n'est pas refaite sans raison, et ce que son
    // calcul note sur la fonction pour le déplié (_base, _pieces, _ep) reste celui du solide affiché
    let n=0;const calcul=occApplyTole;occApplyTole=function(r,f){n++;return calcul(r,f);}; // compte les vrais calculs de la tôlerie
    const rejeu=()=>{const R=occFinalShape(null);return {R,s:R.shape,v:R.shape?vol(R.shape):0};},fini=o=>{if(o.s)occCleanup(o.R,null);};
    const bac=()=>{mfScriptRun([{op:'new',name:'t'},{op:'sketch',id:'s',plane:'XY',shapes:[{rect:[0,0,100,80]}]},{op:'extrude',sketch:'s',distance:30}]);markDirty();rebuild();return rejeu();};
    const FD=o=>F(null,Object.assign({id:uid('sh'),visible:true},o));
    try{
      { // forme pleine : bac 100 × 80 × 30, dessus ouvert ; trois rejeux de suite sans rien changer
        let o=bac();const f=FD({base:face(o.s,z),faces:[face(o.s,Z)]});fini(o);addFeature(f);markDirty();
        const C=[],V=[];for(let i=0;i<3;i++){n=0;o=rejeu();C.push(n);V.push(Math.round(o.v));fini(o);}
        A(V[0]>30000&&V[0]<40000&&V[1]===V[0]&&V[2]===V[0]&&!f._err,'rejeu : bac en tôle rejoué trois fois, même solide ('+V.join(', ')+')');
        A(C.join()==='1,0,0','rejeu : sans changement, la tôlerie est calculée une seule fois (calculs par rejeu : '+C.join(', ')+')');
      }
      { // coque de 2 mm, puis tôlerie « déjà en tôle » à fond détaché ; l'épaisseur de la coque change, revient, change encore (Ctrl+Z, Ctrl+Y)
        let o=bac();const cq={id:uid('sh'),type:'xshell',visible:true,thick:2,faces:[face(o.s,Z)]};fini(o);addFeature(cq);markDirty();
        o=rejeu();const f=FD({base:face(o.s,Z,2),deja:true,thick:2,detache:1,dents:1,dentL:15,dentE:15});fini(o);addFeature(f);markDirty();
        const tour=ep=>{cq.thick=ep;markDirty();n=0;const o=rejeu();let d=null,e='';try{d=tolDeplier(o.s,f);}catch(x){e=x.message;}
          const r={n,ep:d?d.ep:e,p:d?(d.pieces||[d]).map(p=>p.W.toFixed(2)+' × '+p.H.toFixed(2)).join(' + '):e,np:d&&d.pieces?d.pieces.length:0};fini(o);return r;};
        const a=tour(2),b=tour(3),c=tour(2),d=tour(3),e=tour(3),dit=r=>'ép. '+r.ep+' : '+r.p;
        A(a.ep===2&&a.np===2&&b.ep===3&&b.np===2&&b.p!==a.p,'rejeu : coque de 2 puis de 3 mm, le déplié suit ('+dit(a)+' ; '+dit(b)+')');
        A(c.ep===2&&c.p===a.p&&d.ep===3&&d.p===b.p,'rejeu : épaisseur revenue à 2 puis remise à 3, chaque fois le déplié du solide affiché, fond et parois ('+dit(c)+' ; '+dit(d)+')');
        A(e.n===0&&e.p===b.p,'rejeu : le suivant sans changement n’a rien à refaire ('+e.n+' calcul)');
      }
    }finally{occApplyTole=calcul;}
  }
  return out;`;
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log('=== Tôlerie ===');
  o.log.forEach(m=>console.log('  ✓ '+m));
  o.fails.forEach(m=>console.log('  ✗ '+m));
  console.log(o.fails.length?'ÉCHEC : '+o.fails.length:'*** TOUT PASSE ***');
  process.exit(o.fails.length?1:0);
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
