// V1.16.0 : portes posées à la souris et vitres du bâti (src/48-composants-rexroth-bati-vitres.js).
// Ouvertures trouvées, portes égales ou non, découpes autour des équerres ; puis noyau réel : aucune vitre ne touche une pièce.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};confirm=function(){return true;};',ctx);
  const R=String.raw`
    const out={fails:[],log:[]};const A=(c,m,d)=>{if(!c)out.fails.push(m+(d!==undefined?' — '+JSON.stringify(d).slice(0,700):''));else out.log.push(m);};
    const sans={eq:'non',pieds:false,src:'sk'},pr=(a,b)=>Math.abs(a-b)<1e-6;
    const cadre=(L,H,P)=>{L=L||1000;H=H||800;P=P||600;const s=[],C=[[0,0],[L,0],[L,P],[0,P]];C.forEach(([x,y],i)=>{const n=C[(i+1)%4];s.push([[x,y,0],[x,y,H]],[[x,y,100],[n[0],n[1],100]],[[x,y,H],[n[0],n[1],H]]);});return s;};
    const nb=(c,k)=>c.parts.filter(q=>q.k===k).length,bad=c=>c.warns.filter(w=>w.lvl!=='ok').map(w=>w.txt);
    const px=(c,no)=>{const X=c.mem.filter(s=>s.porte===no).flatMap(s=>[s.a[0],s.b[0]]);return [Math.min(...X),Math.max(...X)];};
    const face=(raw,n,o,p)=>{const L=batOuvCadre(raw,batP(Object.assign({},sans,p))),O=L.filter(q=>asmV.dot(q.n,n)>0.99).sort((a,b)=>a.f[0]-b.f[0])[0];return batBaieIci(O,o);},AV=[0,-1,0];
    let L=batOuvCadre(cadre(),batP(sans));
    A(L.length===6,'1 : un cadre a six ouvertures',L.map(q=>q.n));
    const n=L.map(q=>q.n.map(v=>Math.round(v)||0).join()).sort().join(' ');A(n==='-1,0,0 0,-1,0 0,0,-1 0,0,1 0,1,0 1,0,0','1b : toutes tournées vers l’extérieur',n);
    const av=L.find(q=>q.n[1]<-0.99);A(av.u[0]>0.99&&av.x.join()==='-477.5,477.5'&&av.y.join()==='-327.5,327.5','1c : devant, la gauche est à gauche ; ouverture 955 × 655',[av.u,av.x,av.y]);
    A(batOuvCadre(cadre().concat([[[500,0,100],[500,0,800]]]),batP(sans)).filter(q=>q.n[1]<-0.99).length===2,'1d : un montant au milieu : deux ouvertures devant');
    A(batOuvCadre(cadre().concat([[[0,0,100],[1000,0,800]]]),batP(sans)).filter(q=>q.n[1]<-0.99).length===0,'1e : un renfort en travers : pas d’ouverture');
    A(batOuvCadre([[[0,0,0],[0,0,800]],[[1000,0,0],[1000,0,800]],[[0,0,800],[1000,0,800]]],batP(sans)).length===0,'1f : portique ouvert en bas : pas d’ouverture');
    A(batOuvCadre(cadre().concat([[[0,0,100],[0,0,400]]]),batP(sans)).length===6,'1g : ligne en double : comptée une fois');
    // portes à la souris = droite « Charnière »
    const H=(x,z0,z1)=>[[x,0,z0],[x,0,z1],'h'],sig=c=>JSON.stringify(c.parts.map(q=>[q.k,q.sp.key,asmRound(q.fr)]));
    const B=(raw,o,p)=>batCalc(raw,Object.assign({},sans,p,{baies:[face(raw,AV,o,p)]})),Q={ferm:'comp',poig:'p133'};
    A(sig(B(cadre(),{type:'g'},Q))===sig(batCalc(cadre().concat([H(30,122.5,777.5)]),Object.assign({},sans,Q))),'2 : porte posée à la souris = même porte que la droite « Charnière »');
    A(sig(B(cadre(),{type:'d'},Q))===sig(batCalc(cadre().concat([H(970,122.5,777.5)]),Object.assign({},sans,Q))),'2b : charnières à droite');
    let c=B(cadre(1400),{type:'2'},Q);A(px(c,1).join()==='50,675'&&px(c,2).join()==='725,1350'&&nb(c,'lock')===1&&!bad(c).length,'3 : deux portes égales, 5 mm entre elles',[px(c,1),px(c,2),bad(c)]);
    c=B(cadre(1400),{type:'2',larg:400},Q);A(pr(px(c,1)[0],50)&&pr(px(c,1)[1]-px(c,1)[0]+45,400)&&pr(px(c,2)[0]-px(c,1)[1]-45,5)&&pr(px(c,2)[1],1350),'3b : porte de gauche de 400 mm, l’autre prend le reste',[px(c,1),px(c,2)]);
    c=B(cadre(1400),{type:'2',larg:1300},Q);A(!c.mem.some(s=>s.porte)&&c.ko.join()==='0'&&/au moins/.test(bad(c).join()),'3c : largeur impossible : dit, rien de posé',[c.ko,bad(c)]);
    {const raw=cadre(),b=face(raw,AV,{type:'g'}),q=batCalc(cadre(3000,1200),Object.assign({},sans,{baies:[b]}));A(pr(px(q,1)[1],2950)&&!q.ko.length,'4 : bâti agrandi : la porte reste devant et suit',px(q,1));
     const r=batCalc(cadre().filter(s=>!(s[0][1]===0&&s[1][1]===0&&s[0][2]===s[1][2])),Object.assign({},sans,{baies:[b]}));A(r.ko.length===1&&/n’existe plus/.test(bad(r).join()),'4b : ouverture disparue : dit',bad(r));}
    c=batCalc(cadre().concat([H(30,150,750)]),Object.assign({},sans,{baies:[face(cadre(),AV,{type:'d'})]}));A(c.ko.length===1&&nb(c,'hinge')===2&&/déjà une droite/.test(bad(c).join()),'4c : droite « Charnière » au même endroit : une seule porte',bad(c));
    // vitres
    const G={'6-20':[10,3.85],'8-30':[15,7.2],'10-40':[20,10.7],'10-45':[22.5,10.7],'10-50':[25,10.7],'10-60':[30,10.7],'XC-44':[22,8.5],'XF-30':[15,6.3],'XD-22':[11,4.8]},ko=[];
    Object.keys(G).forEach(k=>{const c=B(cadre(),{type:'fixe'},{serie:k}),v=c.parts.find(q=>q.k==='vitre'),g=G[k];if(!v||bad(c).length||Math.abs(v.sp.vit.W-(1000-2*g[0]+2*g[1]))>0.1||Math.abs(v.sp.vit.H-(700-2*g[0]+2*g[1]))>0.1)ko.push([k,v&&v.sp.vit,bad(c)]);});
    A(!ko.length,'5 : vitre fixe, neuf trames : ouverture + deux prises du catalogue',ko);
    c=B(cadre(),{type:'fixe'},{eq:'une'});let v=c.parts.find(q=>q.k==='vitre').sp;A(v.vit.cut===';;;'||v.vit.coins.some(l=>l.length),'6 : équerres : vitre calculée',v.vit.cut);
    const eq=c.parts.filter(q=>q.k==='brk');A(eq.length>0&&v.vit.coins.filter(l=>l.length).length>=1&&v.vit.coins.every(l=>l.every(r=>pr(r[0],53.7)&&pr(r[1],53.7))),'6b : coin découpé : prise 10,7 + équerre 41 + jeu 2 = 53,7',[v.vit.coins,eq.length]);
    c=B(cadre(),{type:'fixe'},{eq:'une',vjeu:'5'});v=c.parts.find(q=>q.k==='vitre').sp;A(v.vit.coins.some(l=>l.some(r=>pr(r[0],56.7))),'6c : jeu des découpes réglable',v.vit.coins);
    c=B(cadre(1400),{type:'2',vit:true},{eq:'une'});A(nb(c,'vitre')===2&&c.mem.filter(s=>s.porte).length===8,'7 : deux portes vitrées',[nb(c,'vitre'),bad(c)]);
    c=batCalc(cadre().concat([H(30,150,750)]),Object.assign({},sans,{vport:true}));A(nb(c,'vitre')===1,'7b : porte tracée dans l’esquisse 3D, vitrée');
    c=B(cadre(),{type:'fixe'},{montant:'45x90L'});A(!nb(c,'vitre')&&/pas en face/.test(bad(c).join()),'7c : rainures pas en face : dit, pas de vitre fausse',bad(c));
    c=B(cadre(),{type:'fixe',vit:true},{eq:'une',vep:'6',vmat:'pc'});const R0=batRows(c.parts);A(R0.acc.some(r=>/^Vitre Polycarbonate 976,4 × 676,4 × 6/.test(r.name))&&R0.notes.some(t=>/Profil de bordure.*3 842 555 276 : 3,3 m/.test(t))&&R0.notes.some(t=>/Découpes/.test(t)),'8 : liste de coupe : vitre, découpes, longueur de bordure',[R0.acc.map(r=>r.name),R0.notes]);
    {const q=stdStateOf({key:v.key,cat:'vitre',st:v.st});A(q&&stdSpec(q.cat,q.st).key===v.key,'8b : vitre relue d’un fichier : mêmes découpes');const d=stdDoc(v);A(d.bodies[0].mat==='pmma'&&bodyMatOf!=null,'8c : matière transparente',d.bodies[0]);}
    {const p=batP({baies:[{c:[0,0,null],n:AV,type:'g'},{c:[.5,0,.5],n:AV,type:'x'},{c:[.5,0,.5],n:AV,type:2,larg:'300,5'},null],vep:'99',vjeu:'z'});A(p.baies.length===1&&p.baies[0].larg===300.5&&p.baies[0].type==='2'&&p.vep==='5'&&p.vjeu===2&&batP({}).baies!==BAT_DEF.baies,'9 : réglages abîmés : nettoyés',p.baies);}
    // noyau réel
    const kb=[];let pcs=0,nv=0;const D={src:'sk'};
    const CAS={'45 une équerre':[[700,900],{}],'45 deux équerres':[[700,900],{eq:'deux'}],'45 équerres cachées':[[700,900],{eq:'int'}],'40':[[700,900],{serie:'10-40'}],'50 cachées':[[700,900],{serie:'10-50',eq:'int'}],'60':[[700,900],{serie:'10-60'}],'20':[[400,600],{serie:'6-20'}],'20 cachées':[[400,600],{serie:'6-20',eq:'int'}],'30':[[600,700],{serie:'8-30'}],'30 cachées':[[600,700],{serie:'8-30',eq:'int'}],
      'XC':[[700,900],{serie:'XC-44'}],'XC cachées':[[700,900],{serie:'XC-44',eq:'int'}],'XF':[[600,700],{serie:'XF-30'}],'XD':[[500,700],{serie:'XD-22'}]};
    for(const k in CAS){
      const raw=cadre(CAS[k][0][0],CAS[k][0][1],400),p=batP(Object.assign({},D,CAS[k][1])),E=Object.keys(vitT(p.serie));p.vep=E[E.length-1]; // la plus épaisse
      p.baies=[face(raw,AV,{type:'g',vit:true},p),face(raw,[0,1,0],{type:'fixe'},p),face(raw,[1,0,0],{type:'fixe'},p),face(raw,[0,0,1],{type:'fixe'},p)];
      docResetEmpty();asm=null;asmEnsure();const ow=asmComp(asm.root),s=e3New(ow.doc);raw.forEach(l=>e3AddLine(s,l[0],l[1],l[2]));ow.doc.esq3d=[s];
      const r=batApply(ow,p,null),I=asmInspectRun();pcs+=I.items.length;nv+=nb(r.calc,'vitre');
      if(nb(r.calc,'vitre')!==4)kb.push(k+' : '+nb(r.calc,'vitre')+' vitres '+bad(r.calc).join(' / '));
      if(I.items.length!==r.calc.parts.length)kb.push(k+' : '+I.items.length+' solides pour '+r.calc.parts.length);
      I.inter.filter(x=>/Vitre/.test(x.a+x.b)&&x.v>0.5).slice(0,4).forEach(x=>kb.push(k+' : '+x.a.split(' › ').pop()+' / '+x.b.split(' › ').pop()+' '+x.v.toFixed(2)));
    }
    A(!kb.length,'10 : noyau : '+Object.keys(CAS).length+' bâtis, '+nv+' vitres dans '+pcs+' pièces, aucune ne touche une équerre ni un profilé',kb);
    return out;
  `;
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log('=== V1.16.0 : ouvertures et vitres du bâti ===');
  (o.log||[]).forEach(m=>console.log('  ✓ '+m));
  if(o.fails&&o.fails.length){o.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
