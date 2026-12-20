// V1.18.0 : plateau sur le dessus d'un bâti (src/48-composants-rexroth-bati-plateau.js).
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};confirm=function(){return true;};',ctx);
  const R=String.raw`
    const out={fails:[],log:[]};const A=(c,m,d)=>{if(!c)out.fails.push(m+(d!==undefined?' — '+JSON.stringify(d).slice(0,700):''));else out.log.push(m);};
    const sk={src:'sk',pla:true,pieds:false},pl=c=>c.parts.filter(q=>q.k==='plateau'),ok=(a,b)=>Math.abs(a-b)<0.02;
    const prisme=(C,H)=>{const s=[];C.forEach(([x,y],i)=>{const n=C[(i+1)%C.length];s.push([[x,y,0],[x,y,H]],[[x,y,H],[n[0],n[1],H]],[[x,y,100],[n[0],n[1],100]]);});return s;};
    const bas=c=>pl(c).map(q=>q.fr.o[2]);
    const monde=q=>q.sp.pla.P.map(a=>{const v=asmV.add(q.fr.o,asmV.add(asmV.mul(q.fr.x,a[0]),asmV.mul(q.fr.y,a[1])));return v.map(x=>Math.round(x*10)/10||0);}),bb=q=>{const M=monde(q);return [0,1].flatMap(k=>[Math.min(...M.map(m=>m[k])),Math.max(...M.map(m=>m[k]))]);};
    // cadre par dimensions : exactement son dessus
    let c=batCalc(batBoxSegs(batP({L:1200,P:700,H:800,bas:100})),{L:1200,P:700,H:800,bas:100,pla:true}),q=pl(c)[0];
    A(pl(c).length===1&&q.sp.pla.W===1200&&q.sp.pla.H===700&&q.sp.pla.ep===30&&ok(q.fr.o[2],800)&&bb(q).join()==='0,1200,0,700'&&q.sp.pla.P.length===4,'1 : au ras du bâti, 1200 × 700 × 30, posé sur le dessus',[q&&q.sp.pla,q&&q.fr.o]);
    c=batCalc(batBoxSegs(batP({L:1200,P:700,H:800})),{L:1200,P:700,H:800,pla:true,plaEp:'18',plaDeb:'25'});q=pl(c)[0];
    A(q.sp.pla.W===1250&&q.sp.pla.H===750&&q.sp.pla.ep===18&&bb(q).join()==='-25,1225,-25,725','1b : débord de 25 mm de chaque côté',q.sp.pla);
    A(!pl(batCalc(batBoxSegs(batP({})),{})).length,'1c : sans plateau par défaut');
    // montants, étages, montants larges, deux modes d'angle, FlexLink
    const K=[{serie:'10-45',montant:'45x90L'},{serie:'10-45',montant:'45x90L',turn:true},{mode:'traverses'},{serie:'8-30'},{serie:'6-20'},{serie:'XC-44'},{inter:2,etages:1},{caps:'gris'},{caps:'gris',mode:'traverses'}].map(o=>{
      const w=batP(Object.assign({L:1300,P:800,H:900,pla:true,plaDeb:10},o)),c=batCalc(batBoxSegs(w),w),q=pl(c);return [q.length,q[0]&&q[0].sp.pla.W,q[0]&&q[0].sp.pla.H,q[0]&&q[0].sp.pla.P.length,q[0]&&ok(q[0].fr.o[2],900),c.parts.filter(x=>x.k==='cap'&&x.fr.z[2]>0.9&&x.fr.o[2]>890).length,c.warns.filter(x=>/plateau/i.test(x.txt)).length];});
    A(K.every(k=>k.join()==='1,1320,820,4,true,0,0'),'2 : montants larges, étages, traverses d’un seul tenant, caches, FlexLink : toujours un rectangle',K);
    // L, U, deux îlots, dessus ouvert
    const Lp=[[0,0],[1500,0],[1500,600],[600,600],[600,1400],[0,1400]];
    c=batCalc(prisme(Lp,850),Object.assign({},sk,{plaDeb:20}));q=pl(c)[0];
    const ar=(1500+45+40)*(600+45+40)+(600+45+40)*(1400+45+40)-(600+45+40)*(600+45+40);
    A(pl(c).length===1&&q.sp.pla.P.length===6&&Math.abs(plaAire(q.sp.pla.P)-ar)<2,'3 : bâti en L : plateau en L, débord compris',[q.sp.pla.P,plaAire(q.sp.pla.P),ar]);
    {const s=stdStateOf({key:q.sp.key,cat:'plateau',st:q.sp.st});A(s&&stdSpec(s.cat,s.st).key===q.sp.key,'3b : plateau en L relu d’un fichier : même contour');
     A(batRows(c.parts).notes.some(t=>/Contour du plateau/.test(t))&&batRows(c.parts).acc.some(a=>/^Plateau/.test(a.name)),'3c : dans la liste de coupe, avec son contour');}
    const ilots=prisme([[0,0],[500,0],[500,500],[0,500]],700).concat(prisme([[900,0],[1400,0],[1400,500],[900,500]],700)).concat([[[500,0,100],[900,0,100]]]);
    A(pl(batCalc(ilots,sk)).length===2&&pl(batCalc(ilots,Object.assign({},sk,{plaDeb:200}))).length===1,'4 : deux dessus séparés : deux plateaux ; un seul si les débords se rejoignent',pl(batCalc(ilots,sk)).map(x=>x.sp.name));
    const deux=[[[0,0,0],[0,0,700]],[[1000,0,0],[1000,0,700]],[[0,600,0],[0,600,700]],[[1000,600,0],[1000,600,700]],[[0,0,700],[1000,0,700]],[[0,600,700],[1000,600,700]],[[0,0,200],[0,600,200]],[[1000,0,200],[1000,600,200]]];
    q=pl(batCalc(deux,sk));A(q.length===1&&q[0].sp.pla.W===1045&&q[0].sp.pla.H===645,'4b : dessus fait de deux traverses : plateau entier',q.map(x=>x.sp.name));
    // tourné, hexagone, montants qui dépassent, rien en haut
    const t=30*Math.PI/180,rot=raw=>raw.map(s=>s.map(a=>[a[0]*Math.cos(t)-a[1]*Math.sin(t),a[0]*Math.sin(t)+a[1]*Math.cos(t),a[2]]));
    q=pl(batCalc(rot(prisme([[0,0],[1000,0],[1000,600],[0,600]],800)),Object.assign({},sk,{plaDeb:5})));A(q.length===1&&Math.abs(q[0].sp.pla.W*q[0].sp.pla.H)>0&&q[0].sp.pla.P.length>=4&&bas({parts:q}).every(z=>ok(z,822.5)),'5 : bâti tourné de 30°',q.map(x=>x.sp.pla));
    const hx=[0,1,2,3,4,5].map(i=>[600*Math.cos(i*Math.PI/3),600*Math.sin(i*Math.PI/3)]);c=batCalc(prisme(hx,700),Object.assign({},sk,{plaDeb:30}));q=pl(c);
    A(q.length===1&&q[0].sp.pla.P.every(a=>a.every(isFinite))&&q[0].sp.pla.W>1200&&q[0].sp.pla.W<1400&&!c.warns.some(w=>w.lvl!=='ok'&&/lateau/.test(w.txt)),'5b : dessus hexagonal',q.map(x=>x.sp.pla));
    const haut=prisme([[0,0],[1000,0],[1000,600],[0,600]],800);haut.push([[0,0,800],[0,0,1200]]);c=batCalc(haut,sk);A(pl(c).length===1&&c.warns.some(w=>/entailler/.test(w.txt)),'6 : un montant plus haut que le plateau est signalé',c.warns.map(w=>w.txt));
    c=batCalc([[[0,0,0],[0,0,500]]],sk);A(!pl(c).length&&c.warns.some(w=>/Plateau non posé/.test(w.txt)),'6b : pas de traverse : message');
    // dans l'assemblage : pose, réglage, suite du bâti, retrait, Ctrl+Z
    docResetEmpty();asm=null;asmEnsure();const ow=asmComp(asm.root);let r=batApply(ow,{L:1000,P:600,H:800},null);const B=()=>asmComp(r.comp.id),oc=()=>B().occ.find(o=>batEstPlateau(asmComp(o.comp))),nm=()=>{const o=oc();return o?asmComp(o.comp).name:'';};
    const n0=B().occ.length;batRefaire(ow,B(),Object.assign(batP(B().doc.bati.p),{pla:true}));const id=oc().id,f=batRef(id);
    A(B().occ.length===n0+1&&nm()==='Plateau 1000 × 600 × 30'&&f&&f.pla&&f.c===B()&&!f.vitre,'7 : une pièce de plus dans le bâti, reconnue',[nm(),B().occ.length-n0]);
    batChange(f,p=>{p.plaEp=40;p.plaDeb=15;});A(nm()==='Plateau 1030 × 630 × 40','7b : épaisseur et débord changés',nm());
    batRefaire(ow,B(),Object.assign(batP(B().doc.bati.p),{L:1500}));A(nm()==='Plateau 1530 × 630 × 40','7c : le bâti s’allonge, le plateau suit',nm());
    A(batNorm(JSON.parse(JSON.stringify(B().doc.bati))).p.plaDeb===15&&batNorm({p:{L:900}}).p.pla===false,'7d : enregistré ; un bâti d’avant n’en a pas');
    batSupprimer(oc().id);A(!oc()&&B().occ.length===n0&&!B().doc.bati.p.pla,'7e : retiré, il ne revient pas');asmUndo();A(nm()==='Plateau 1530 × 630 × 40','7f : Ctrl+Z le remet',nm());
    // solide
    {const S=plaSpec({W:'300',H:'200',ep:'20',pts:'-150,-100;150,-100;150,0;0,0;0,100;-150,100'}),d=stdDoc(S);A(d.bodies[0].mat==='bois-hetre'&&Math.abs(S.pla.kg-(300*100+150*100)*20*0.72/1e6)<1e-9,'8 : matière et masse',[d.bodies[0],S.pla.kg]);
    }
    // noyau : un seul solide par pièce, au bon volume, posé sans entrer dans une autre pièce
    const kb=[],CAS={cadre:[null,{L:1000,P:600,H:800,caps:'gris'}],large:[null,{L:1000,P:600,H:800,montant:'45x90L',caps:'gris',plaDeb:30}],L:[prisme(Lp,850),Object.assign({},sk,{plaDeb:20})],FlexLink:[null,{L:900,P:600,H:800,serie:'XC-44',caps:'gris',plaDeb:10}]};
    for(const k in CAS){
      docResetEmpty();asm=null;asmEnsure();const w=asmComp(asm.root),raw=CAS[k][0];if(raw){const s=e3New(w.doc);raw.forEach(l=>e3AddLine(s,l[0],l[1],l[2]));w.doc.esq3d=[s];}
      const r=batApply(w,Object.assign({pla:true},CAS[k][1]),null),I=asmInspectRun(),q=pl(r.calc)[0],it=I.items.filter(x=>/Plateau/.test(x.name||x.n||x.lab||''));
      if(I.items.length!==r.calc.parts.length)kb.push(k+' : '+I.items.length+' solides pour '+r.calc.parts.length+' pièces');
      const v=plaAire(q.sp.pla.P)*q.sp.pla.ep;if(!I.items.some(x=>Math.abs(x.v-v)/v<1e-6))kb.push(k+' : aucun solide au volume du plateau');
      I.inter.filter(x=>/Plateau/.test(x.a+x.b)&&x.v>0.5).slice(0,4).forEach(x=>kb.push(k+' : '+x.a+' / '+x.b+' '+x.v.toFixed(2)));
    }
    A(!kb.length,'9 : noyau : plateaux au bon volume, aucune pièce traversée',kb);
    out;`;
  const o=vm.runInContext('(()=>{'+R.replace(/out;\s*$/,'return out;')+'})()',ctx);
  o.log.forEach(m=>console.log('  ✓ '+m));o.fails.forEach(m=>console.log('  ✗ '+m));
  console.log(o.fails.length?'\n*** '+o.fails.length+' ÉCHEC(S) ***':'\n*** TOUT PASSE ***');process.exit(o.fails.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
