// PUPITRE SIMULÉ FAGOR (V1.36.0) : le texte du programme est lu et exécuté comme sur la machine.
//  1. lecteur : modes, arcs, cycles, paramètres, boucle du contrôle de cote, arrêts ;
//  2. un code inconnu est toujours signalé ; les programmes de ConceptCAD n'en ont aucun ;
//  3. le programme écrit par ConceptCAD, relu, redonne le parcours calculé ;
//  4. chaque souci introduit à la main est trouvé, à la bonne ligne ;
//  5. 150 000 lignes lues en quelques secondes.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
const r=vm.runInContext(`(function(){
  const out=[];const A=(ok,m)=>out.push((ok?'OK   ':'ECHEC')+' : '+m);
  const L=(...a)=>pupLire(a.join('\\n'));
  const fin=R=>R.P[R.P.length-1],pr=(a,b)=>Math.abs(a-b)<1e-6;
  const sk=R=>R.soucis.map(s=>s.k+'@'+(s.ln+1)).join(' ');
  const T='T1 D1 M06\\nS8000 M03\\n';
  // 1. modes
  let R=L('%ESSAI','(commentaire G1 X999)','N10 G71 G40 G80 G17 G90 G94 G54','N20 T1 D1 M06','N25 S8000 M03','N30 G0 X0 Y0 Z10','N35 G1 Z-2 F500','N40 X50','N45 G91 Y20','N50 G90 G0 Z10','N55 M30');
  A(!R.soucis.length&&R.fin==='M30','programme simple : aucun souci '+sk(R));
  A(R.P.some(p=>p.x===50&&p.y===20&&p.z===-2&&!p.r)&&fin(R).z===10&&fin(R).r===1,'avance modale, G91 puis G90');
  A(R.bl.every((b,k)=>!k||b.p>=R.bl[k-1].p)&&R.lignes[R.bl[0].ln].indexOf('N10')===0,'blocs exécutés dans l’ordre, commentaires sautés');
  const E=R.etats[R.bl[R.bl.length-2].e];
  A(E.T===1&&E.S===8000&&E.F===500&&E.sens===1,'état affiché : T1 S8000 F500 M3');
  // arcs
  R=L(T+'G0 X10 Y0 Z0','G1 F100 X10','G3 X0 Y10 I-10 J0','G2 X10 Y0 R10','G3 X10 Y0 I-10 J0','M30');
  A(!R.soucis.length,'arcs I J, R et cercle complet acceptés '+sk(R));
  A(R.P.filter(p=>p.ln===4).every(p=>Math.abs(Math.hypot(p.x,p.y)-10)<1e-6),'G3 I J : reste sur le cercle');
  A(R.P.filter(p=>p.ln===5).every(p=>Math.abs(Math.hypot(p.x,p.y)-10)<1e-6),'G2 R : même quart de cercle au retour');
  A(R.P.filter(p=>p.ln===6).some(p=>p.x<-9.9),'cercle complet : passe de l’autre côté');
  R=L(T+'G0 X10 Y0 Z0','G1 F100 X10','G3 X0 Y12 I-10 J0','G2 X40 Y0 R5','G3 X50','M30');
  A(R.soucis.filter(s=>s.k==='arc').map(s=>s.ln+1).join()==='5,6,7','trois arcs faux trouvés à leur ligne '+sk(R));
  // cycles
  R=L(T+'G0 X0 Y0 Z20','G98 G81 X10 Y10 Z2 I-15 F100','X20','G80','G0 X30','M30');
  let B=R.P.filter(p=>p.z===-15);
  A(B.length===2&&B[0].x===10&&B[1].x===20&&!B[0].r&&pr(fin(R).z,20)&&fin(R).x===30,'G81 modal : deux trous, retour au plan de départ, G80 l’annule');
  R=L(T+'G0 X0 Y0 Z20','G99 G83 X10 Y10 Z2 I-5 J3 K0.5 F100','G80','M30');
  A(Math.min(...R.P.map(p=>p.z))===-13&&fin(R).z===2&&R.P.filter(p=>!p.r&&!p.dw).length===3&&R.P.some(p=>p.dw===0.5),'G83 : 3 passes de 5 depuis le plan de référence, G99');
  // paramètres et boucle du contrôle de cote
  const C=['P150=0','G0 X0 Y0 Z5','G1 Z0 F100','M05','#MSG["MESURER"]','M01','#FLUSH','$WHILE ABS[P150] > 0.3','M00','$ENDWHILE','S8000 M03','G1 X[10+P150] Y[-5-2*P150]','M30'];
  R=pupLire(T+C.join('\\n'));
  A(R.arrets.length===1&&R.arrets[0].m==='M1'&&fin(R).x===10,'contrôle de cote : un arrêt M1, correction 0');
  A(R.etats[R.bl[R.arrets[0].b].e].msg==='MESURER','message affiché à l’arrêt');
  R=pupLire(T+C.join('\\n'),{saisies:{0:{P150:0.1}}});
  A(pr(fin(R).x,10.1)&&pr(fin(R).y,-5.2)&&!R.soucis.length,'P150 = 0,1 tapé à l’arrêt : la suite est décalée');
  R=pupLire(T+C.join('\\n'),{saisies:{0:{P150:3}}});
  A(R.fin==='attente'&&R.arrets.length>1&&fin(R).x===0,'P150 = 3 : hors limite, la machine attend');
  R=pupLire(T+C.join('\\n'),{saisies:{0:{P150:3},1:{P150:0.2}}});
  A(R.fin==='M30'&&pr(fin(R).x,10.2),'corrigé au second arrêt : le programme repart');
  R=L('P1=2','$IF P1 == 2','G0 X1 Y1 Z1','$ELSE','G0 X2 Y2 Z2','$ENDIF','M30');
  A(fin(R).x===1,'$IF / $ELSE');
  // 2. rien n'est ignoré en silence
  R=L(T+'G0 X0 Y0 Z5','G777 X1','M88','G0 B90','#TRUC ON','$GOTO N10','G92 X0','G0 X5 !!','G1 X[P1+] F100','M30');
  A(R.soucis.length===8&&R.soucis.map(s=>s.ln+1).join()==='4,5,6,7,8,9,10,11','8 codes inconnus : 8 soucis, chacun à sa ligne '+sk(R));
  R=L('G501 A60 E0.12 J100 M1','G500','M30'); A(!R.arrets.length&&!R.soucis.length,'HSC G501 … M1 : pas pris pour un arrêt');
  // alarmes de coupe
  R=L('G0 X0 Y0 Z5','G1 X10','M30');
  A(['avance','outil','broche'].every(k=>R.soucis.some(s=>s.k===k&&s.ln===1)),'coupe sans F, sans outil, broche arrêtée');
  R=L(T+'G0 X0 Y0 Z5'); A(R.soucis.some(s=>s.k==='fin'),'M30 absent');
  // 3. programme de ConceptCAD relu
  const S=faoSetup(),job=faoDefaultJob();
  S.machine='fagor8065';S.stock={x0:0,y0:0,z0:0,x1:100,y1:80,z1:40};S.stockSrc='manual';S.tools=job.tools;S.holders=[];
  S.ops=[{id:'oA',type:'pocket',toolId:'T1',x0:20,y0:20,x1:80,y1:60,ztop:40,zbot:30,ap:5,ae:5},
         {id:'oB',type:'drill',toolId:S.tools[1].id,pts:[[10,10],[90,10]],ztop:40,zbot:25,peck:0}];
  faoSanitiseOps(S);
  const code=faoPost(S).code,O=faoOriginPoint(S);
  R=pupLire(code,pupOptions(S));
  A(!R.soucis.length&&R.fin==='M30','programme ConceptCAD : entièrement compris '+JSON.stringify(R.soucis.slice(0,4)));
  const q=pupSequence(R,S),v=faoViewerBuild(S);
  const coupe=(b,op)=>b.pts.filter((p,i)=>!p.r&&(!op||op(b,i)));
  const proche=(a,b)=>a.every(p=>b.some(k=>Math.hypot(p.x-k.x,p.y-k.y,p.z-k.z)<0.003));
  const poche=v.pts.filter((p,i)=>!p.r&&v.po[i]===S.ops[0]),lus=q.pts.filter((p,i)=>!p.r&&q.tl[i]===S.tools[0]);

  A(poche.length>20&&lus.length>20&&proche(poche,lus)&&proche(lus,poche),'poche : le programme relu redonne le parcours calculé ('+poche.length+' points)');
  A(q.pts.filter(p=>!p.r&&Math.abs(p.x-10)<1e-6&&p.z<=25+1e-6).length>=1&&q.pts.filter(p=>!p.r&&Math.abs(p.x-90)<1e-6&&p.z<=25+1e-6).length>=1,'perçages : les deux fonds sont atteints');
  A(q.T>0&&q.times.every((t,i)=>!i||t>=q.times[i-1]-1e-9),'temps croissant, total '+Math.round(q.T)+' s');
  const vide={x:[null,null],y:[null,null],z:[null,null],o:[null,null]};
  A(!pupSoucisTrajet(R,q,S,vide).length&&!pupSoucisMatiere(q,S).length,'programme sain : aucun souci '+JSON.stringify(pupSoucisMatiere(q,S).concat(pupSoucisTrajet(R,q,S,vide)).slice(0,2)));
  // 4. soucis introduits à la main
  const Li=code.split('\\n'),essai=(f,regl)=>{const M=Li.slice();const k=f(M);const r2=pupLire(M.join('\\n'),pupOptions(S)),q2=pupSequence(r2,S);
    return {k:k,l:r2.soucis.concat(pupSoucisTrajet(r2,q2,S,regl||vide),pupSoucisMatiere(q2,S))};};
  const kG1=Li.findIndex((l,i)=>/ G1 X.* Z-/.test(l)&&i>10);
  let e=essai(M=>{M[kG1]=M[kG1].replace(' G1 ',' G0 ');return kG1;});
  A(kG1>0&&e.l.some(s=>s.k==='rapide'&&s.ln===e.k),'un G1 changé en G0 : rapide dans la matière, à sa ligne');
  e=essai(M=>{const k=M.findIndex(l=>/M03/.test(l));M.splice(k,1);return k;});
  A(e.l.some(s=>s.k==='broche'),'M03 effacé : broche arrêtée');
  e=essai(M=>{const k=M.findIndex(l=>/T1 D1 M06/.test(l));M[k]=M[k].replace('T1','T77');return k;});
  A(e.l.some(s=>s.k==='outil'&&/T77/.test(s.x)),'T77 : outil absent du posage');
  e=essai(M=>{const k=M.findIndex(l=>/M30/.test(l));M.splice(k,0,'G0 X900','G0 Z-200');return k;},{x:[0,800],y:[0,500],z:[0,500],o:[null,null]});
  A(e.l.some(s=>s.k==='course'&&/X/.test(s.x)&&s.ln===e.k),'X900 sur 800 de course : dépassement trouvé à sa ligne');
  e=essai(M=>0,{x:[0,800],y:[0,500],z:[0,500],o:[750,200]});
  A(e.l.some(s=>s.k==='course'&&/dépassée/.test(s.x)),'origine trop près du bout de course : dépassement exact');
  S.ops[0].zbot=-3;faoSanitiseOps(S);
  R=pupLire(faoPost(S).code,pupOptions(S));
  A(pupSoucisTrajet(R,pupSequence(R,S),S,vide).some(s=>s.k==='fond'),'poche à −3 : passe sous le brut');
  // un souci par rapide, à sa ligne, avec sa vraie profondeur (essai du 22/12 : le second passait inaperçu)
  const prog=T=>['T1 D1 M06','S8000 M03'].concat(T,['M30']).join('\\n');
  R=pupLire(prog(['G0 X-20 Y40 Z20','G0 Z-2','G0 X50','G0 Z20','G0 X20 Y20','G0 Z-30']),pupOptions(S));
  const sm=pupSoucisMatiere(pupSequence(R,S),S).filter(s=>s.k==='rapide');
  A(sm.map(s=>s.ln).join()==='4,7','deux rapides dans la matière : deux soucis '+JSON.stringify(sm.map(s=>[s.ln,s.x])));
  A(sm[1]&&/ 30(,0)? mm/.test(sm[1].x),'profondeur du rapide : 30 mm, pas celle du premier contact');
  // marche du pupitre
  const P=pupNouveau(S);
  pupCharger(P,['P150=0','T1 D1 M06','S8000 M03','G0 X-20 Y-20 Z20','G1 X0 F600','M01','G1 Y[P150] F600','M00','G1 X10','M30'].join('\\n'),'x');
  P.vit=1e6; const va=()=>{for(let i=0;i<50&&P.marche;i++)pupAvance(P,1);return P.etat;};
  P.m01=true;A(pupMarche(P)&&va()==='m0'&&P.R.lignes[P.R.bl[P.k-1].ln]==='M01','M01 allumé : arrêt');
  A(pupSaisir(P,'P150','0.2')&&P.etat==='m0'&&P.R.P.some(p=>pr(p.y,0.2))&&pupParams(P).P150===0.2,'P150 = 0,2 à l’arrêt : la suite en tient compte');
  A(pupMarche(P)&&va()==='m0'&&P.R.lignes[P.R.bl[P.k-1].ln]==='M00'&&pr(pupPoint(P,P.t).y,0.2),'repart jusqu’au M00, à Y0,2');
  A(pupMarche(P)&&va()==='fin'&&pr(P.t,P.q.T),'M30 : terminé');
  pupReset(P);P.m01=false;A(P.R.P.some(p=>pr(p.y,0))&&pupMarche(P)&&va()==='m0'&&P.R.lignes[P.R.bl[P.k-1].ln]==='M00','RESET : correction oubliée ; M01 éteint : pas d’arrêt');
  // V1.38.5 : touche M01 éteinte au premier usage, dernier choix gardé, passage signalé
  pupReset(P);pupMarche(P);pupAvance(P,1);A(P.etat==='m0'&&P.saut>0&&!/passé sans arrêt/.test(pupMessage(P)),'au M00, le message de l’arrêt passe devant');
  P.etat='marche';A(/M01 passé sans arrêt \\(ligne 6\\)/.test(pupMessage(P)),'M01 passé sans arrêt : dit, avec sa ligne');
  P.marche=true;P.av=0;for(let i=0;i<9;i++)pupAvance(P,1);A(!/passé sans arrêt/.test(pupMessage(P)),'le message s’efface');P.av=100;
  pupReset(P);P.m01=true;pupMarche(P);va();A(P.saut===0,'M01 allumé : pas de message');P.m01=false;
  {const G=globalThis,av=G.localStorage,M={};G.localStorage={getItem:k=>k in M?M[k]:null,setItem:(k,v)=>{M[k]=String(v);}};
   const n0=pupNouveau(S).m01;pupM01Regle(P,true);const n1=pupNouveau(S).m01;pupM01Regle(P,false);const n2=pupNouveau(S).m01;G.localStorage=av;
   A(n0===false&&n1===true&&n2===false,'M01 éteint au premier usage, puis dernier choix gardé');}
  pupReset(P);P.single=true;P.k=0;pupMarche(P);va();const k1=P.k;pupMarche(P);va();A(k1===1&&P.k===2&&P.etat==='bloc','bloc par bloc');
  pupReset(P);P.single=false;P.vit=1;P.k=4;P.t=P.q.tb[3];P.av=0;P.marche=true;const ta=P.t;pupAvance(P,1);A(P.t===ta,'avance à 0 % : rien ne bouge');
  P.k=4;P.t=P.q.tb[3];P.av=50;pupAvance(P,1);A(pr(P.t-P.q.tb[3],0.5),'avance à 50 % : moitié moins vite');
  pupCharger(P,prog(['G0 X-20 Y40 Z20','G0 Z-2','G0 X50','G1 X60 F500']),'y');P.vit=1e6;P.av=100;
  P.soucis=pupTri(P.soucis.concat(pupSoucisMatiere(P.q,S)));pupPlaces(P);pupMarche(P);
  A(va()==='alarme'&&P.alarme.ln===4&&P.alarme.b===P.k-1,'souci grave : la machine s’arrête sur sa ligne');
  A(pupMarche(P)&&va()==='fin','et repart si on insiste');
  // 5. gros programme
  const G=['T1 D1 M06','S8000 M03','G0 X0 Y0 Z10','G1 Z0 F6000'];
  for(let i=0;i<150000;i++)G.push('N'+(i*5)+' X'+(50+20*Math.cos(i/50)).toFixed(6)+' Y'+(40+20*Math.sin(i/50)).toFixed(6)+' Z'+(-i/15000).toFixed(6));
  G.push('M30');
  const t0=Date.now();R=pupLire(G.join('\\n'),pupOptions(S));const q5=pupSequence(R,S);const ms=Date.now()-t0;
  A(R.P.length>=150000&&!R.soucis.length&&ms<8000,'150 000 lignes lues en '+ms+' ms');
  const t1=Date.now();pupSoucisMatiere(q5,S);A(true,'contrôle dans la matière : '+(Date.now()-t1)+' ms');
  return out;
})()`,ctx);
r.forEach(l=>console.log(l));
const ko=r.filter(l=>l.startsWith('ECHEC')).length;
console.log(ko?ko+' ECHEC(S)':'TOUT OK ('+r.length+')');
process.exit(ko?1:0);
