// PUPITRE SIMULÉ SIEMENS (V1.37.0) : le texte du programme 840D est lu et exécuté comme sur la machine.
//  1. lecteur : adresses, paramètres R, arcs, cycles seuls et MCALL, étiquettes, boucles, contrôle de cote ;
//  2. un mot inconnu est toujours signalé ; pièges propres au Siemens (D0, SUPA sans remontée) ;
//  3. le programme écrit par ConceptCAD, relu, redonne le même trajet que le programme Fagor du même posage ;
//  4. le langage est reconnu tout seul ; 5. 150 000 lignes lues en quelques secondes.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
const r=vm.runInContext(`(function(){
  const out=[];const A=(ok,m)=>out.push((ok?'OK   ':'ECHEC')+' : '+m);
  const L=(...a)=>pupLireSiemens(a.join('\\n'),{zHaut:140});
  const fin=R=>R.P[R.P.length-1],pr=(a,b)=>Math.abs(a-b)<1e-6;
  const sk=R=>R.soucis.map(s=>s.k+'@'+(s.ln+1)+' '+s.x).join(' | ');
  const T='T1 D1\\nM6\\nS8000 M3\\n',ks=(R,k)=>R.soucis.filter(s=>s.k===k).map(s=>s.ln+1).join();
  // 1. adresses et modes
  let R=L('%_N_ESSAI_MPF',';$PATH=/_N_WKS_DIR','; G1 X999','N10 G71 G40 G17 G90 G94 G54','T1 D1','M6','S8000 M3','G0X0Y0Z10','G1 Z-2 F500','X50','G91 Y20','G90 G0 Z10','X=IC(-5) Y=AC(7)','M30');
  A(!R.soucis.length&&R.fin==='M30','programme simple, mots collés : aucun souci '+sk(R));
  A(R.P.some(p=>p.x===50&&p.y===20&&p.z===-2&&!p.r)&&fin(R).x===45&&fin(R).y===7,'G91, IC( ) et AC( )');
  const E=R.etats[R.bl[R.bl.length-2].e];
  A(E.T===1&&E.D===1&&E.S===8000&&E.F===500&&E.sens===1,'état affiché : T1 D1 S8000 F500 M3');
  R=L(T+'R1=5 R2=R1*2+1','DEF REAL _A=3, _B','_B=SQRT(16)','G0 X=R2 Y=_A+_B Z=-R1','R[R1]=8','G1 X=R5Y=2 F=R2*10','M30');
  A(!R.soucis.length&&R.P.some(p=>p.x===11&&p.y===7&&p.z===-5)&&fin(R).x===8&&fin(R).y===2&&fin(R).f===110,'paramètres R, variables, calculs '+sk(R));
  // arcs
  R=L(T+'G0 X10 Y0 Z0','G1 F100 X10','G3 X0 Y10 I-10 J0','G2 X10 Y0 CR=10','G3 X10 Y0 I=AC(0) J=AC(0)','M30');
  A(!R.soucis.length&&[6,7,8].every(l=>R.P.filter(p=>p.ln===l-1).every(p=>pr(Math.hypot(p.x,p.y),10)||p.ln===5)),'arcs I J, CR=, centre absolu '+sk(R));
  A(R.P.some(p=>p.x<-9.9),'cercle complet');
  R=L(T+'G0 X10 Y0 Z0','G1 F100 X10','G3 X0 Y12 I-10 J0','G2 X40 Y0 CR=5','G3 X50','M30');
  A(ks(R,'arc')==='6,7,8','trois arcs faux trouvés à leur ligne '+sk(R));
  // cycles
  R=L(T+'F100','G0 X0 Y0 Z20','CYCLE81(20, 0, 2, -15, )','G0 X9','MCALL CYCLE82(20, 0, 2, -8, , 0.5)','X10 Y10','X20','MCALL','G0 X30','M30');
  let B=R.P.filter(p=>!p.r&&!p.dw);
  A(!R.soucis.length&&B.length===3&&B[0].z===-15&&B[0].x===0&&B[1].x===10&&B[2].x===20&&B[2].z===-8&&fin(R).x===30&&fin(R).z===20,'CYCLE81 seul, MCALL CYCLE82 répété puis annulé '+sk(R));
  A(R.P.filter(p=>p.dw===0.5).length===2,'temporisation au fond');
  R=L(T+'F100','G0 X0 Y0 Z20','CYCLE83(20, 0, 2, -15, , -5, , 0, , , 1, 1, , 5, 0, 0, 0)','M30');
  A(R.P.filter(p=>!p.r).map(p=>p.z).join()==='-5,-10,-15'&&R.P.filter(p=>p.r&&p.z===2).length===3,'CYCLE83 débourrage : trois passes de 5, dégagées entre elles '+JSON.stringify(R.P.map(p=>p.z)));
  R=L(T+'F100','G0 X0 Y0 Z20','CYCLE83(20, 0, 2, -15, , , 5, 0, , , 1, 0, , 5, 0, 0, 0)','M30');
  A(!R.P.some(p=>p.r&&p.z===2&&p.ln===5&&R.P.indexOf(p)>2)&&Math.min(...R.P.map(p=>p.z))===-15&&R.P.some(p=>pr(p.z,-4)),'CYCLE83 brise-copeaux : recul de 1 mm');
  R=L('T1 D1','M6','G0 X0 Y0 Z20','CYCLE84(20, 0, 2, -15, , , 3, , 1.5, 0, 400, 800)','G1 Z19 F9 S10','M30');
  B=R.P.filter(p=>!p.r);
  A(!R.soucis.length&&B[0].f===600&&B[0].z===-15&&B[1].f===1200&&R.etats[R.bl[3].e].sens===1,'CYCLE84 : avance = pas × vitesse, broche rendue à M3 '+sk(R));
  R=L(T+'F50','G0 X0 Y0 Z20','CYCLE85(20, 0, 2, -9, , , 80, 160)','CYCLE81(20, 0, 2, , 7)','CYCLE81(-5, 0, 2, -9)','CYCLE81(20, 0, 2)','M30');
  A(R.P.some(p=>p.f===80&&p.z===-9)&&R.P.some(p=>p.f===160&&p.z===2)&&R.P.some(p=>p.z===-7&&p.f===50)&&ks(R,'cycle')==='8,9','CYCLE85, profondeur relative, plans faux et profondeur absente signalés '+sk(R));
  // contrôle de cote de ConceptCAD
  const C=['R50=0','G0 X0 Y0 Z5','G1 Z0 F100','M5','MSG("MESURER - CORRECTION R50="<<R50<<" : + = PLUS")','M1','STOPRE','CTRL1:','IF ABS(R50)<=0.3 GOTOF CTRL1OK','MSG("HORS LIMITE")','M0','STOPRE','GOTOB CTRL1','CTRL1OK:','MSG()','S8000 M3','G1 X=10+R50 Y=-5-2*R50','M30'].join('\\n');
  R=pupLireSiemens(T+C); A(!R.soucis.length&&R.arrets.length===1&&R.arrets[0].m==='M1'&&fin(R).x===10,'contrôle de cote : un arrêt M1, correction 0 '+sk(R));
  A(R.etats[R.bl[R.arrets[0].b].e].msg==='MESURER - CORRECTION R50=0 : + = PLUS'&&R.arrets[0].vars.R50===0,'message assemblé par <<, R50 modifiable');
  R=pupLireSiemens(T+C,{saisies:{0:{R50:0.1}}}); A(pr(fin(R).x,10.1)&&pr(fin(R).y,-5.2)&&!R.soucis.length,'R50 = 0,1 : la suite est décalée');
  R=pupLireSiemens(T+C,{saisies:{0:{R50:3}}}); A(R.fin==='attente'&&R.arrets.length>1&&fin(R).x===0,'R50 = 3 : la machine attend');
  R=pupLireSiemens(T+C,{saisies:{0:{R50:3},1:{R50:0.2}}}); A(R.fin==='M30'&&pr(fin(R).x,10.2),'corrigé au second arrêt : le programme repart');
  // structures
  R=L('R1=2','IF R1==2','IF R1>5 GOTOF FAUX','G0 X1 Y1 Z1','ELSE','G0 X2 Y2 Z2','ENDIF','FAUX: G0 X=IC(1)','WHILE R1<5','R1=R1+1','G0 X=IC(1)','ENDWHILE','DEF INT K','FOR K=1 TO 3','G0 Y=IC(1)','ENDFOR','REPEAT','R1=R1-1','UNTIL R1<=2 AND NOT (R1>7)','G0 Z=R1','M30');
  A(!R.soucis.length&&fin(R).x===5&&fin(R).y===4&&fin(R).z===2,'IF ELSE, WHILE, FOR, REPEAT UNTIL, étiquettes '+sk(R)+JSON.stringify(fin(R)));
  R=L('A1:','G0 X1','GOTOB A1'); A(R.fin==='boucle','boucle sans fin arrêtée');
  R=L('GOTOF NULLEPART','M30'); A(ks(R,'boucle')==='1','étiquette introuvable');
  R=L(T+'TRANS X10 Z5','G0 X1 Y1 Z1','ATRANS X1','X1','TRANS','X1','M30'); A(R.P.filter(p=>!p.a).map(p=>p.x).join()==='11,12,1'&&R.P[0].z===6,'TRANS, ATRANS, remise à zéro '+JSON.stringify(R.P.map(p=>p.x)));
  // 2. rien n'est ignoré en silence
  R=L(T+'G0 X0 Y0 Z5','G777 X1','M88','MONPROG(1,2)','L100','G0 X5 !!','X=R1+ Y3','TRUC=5','ROT Z45','G2 X9 RND=2 CR=99','POCKET3(1,2)','M30');
  A([5,6,7,8,9,10,11,12,13,14].every(l=>R.soucis.some(s=>s.ln===l-1)),'dix lignes inconnues : toutes signalées '+sk(R));
  R=L('G0 X0 Y0 Z5','G1 X10','M30'); A(['avance','outil','broche'].every(k=>ks(R,k)==='2'),'coupe sans F, sans outil, broche arrêtée');
  R=L('G0 SUPA Z600 D0','G0 SUPA X-200','D1','G0 Z100',T+'G0 X0 Y0','G0 Z5','G1 Z-3 F100','G0 SUPA Z600 D0','G0 SUPA X-200','M30');
  A(!R.soucis.length,'SUPA et D0 comme ConceptCAD : aucun souci '+sk(R));
  R=L(T+'G0 X0 Y0 Z100','G0 SUPA Z600 D0','G0 X5 Y5 Z2','M30'); A(ks(R,'correcteur')==='6','D1 oublié après SUPA … D0 '+sk(R));
  R=L(T+'G0 X0 Y0 Z100','G1 Z-3 F100','G0 SUPA X-200','M30'); A(ks(R,'position')==='6','SUPA X sans remonter '+sk(R));
  R=L(T+'G0 X0 Y0 Z100','G0 SUPA Z600','G0 SUPA X-200','G0 X5 Y5 Z2','M30'); A(ks(R,'position')==='7','retour en biais depuis une position machine '+sk(R));
  R=L(T+'G0 X0 Y0 Z100','G0 SUPA Z600','G0 SUPA X-200','G0 Z2','G0 X5 Y5','M30'); A(ks(R,'position')==='8','traversée en bas depuis une position machine '+sk(R));
  R=L(T+'G0 X0 Y0 Z100','CYCLE800(1,"TABLE",0,27,0,0,0,0,30,0,0,0,0,1,,1)','G0 X50 Y50 Z-40','CYCLE800(1,"TABLE",0,27,0,0,0,0,0,0,0,0,0,1,,1)','G0 X1','M30');
  A(ks(R,'plan')===''&&R.plans.length===2&&!R.P.some(p=>p.x===50),'plan incliné : compris, cotes tournées dans le repère de la pièce '+sk(R));
  R=L(T+'G0 X0 Y0 Z100','CYCLE800(1,"TABLE",0,192,0,0,0,10,20,0,0,0,0,1,,1)','G0 X50 Y50 Z-40','CYCLE800()','G0 X1 Y1','M30');
  A(ks(R,'plan')==='5'&&!R.P.some(p=>p.x===50)&&fin(R).x===1,'CYCLE800 en angles machine directs : dit, et trajet non inventé '+sk(R));
  // 3b. plans inclinés (V1.38.0)
  const p3=(R,x,y,z)=>R.P.some(p=>Math.hypot(p.x-x,p.y-y,p.z-z)<1e-6);
  const cy=(m,a,b,c,o,o2,st)=>'CYCLE800(0,"TABLE",'+(st||0)+','+m+','+(o||'0,0,0')+','+[a,b,c].join()+','+(o2||'0,0,0')+',1,,1)';
  R=L(T+'G0 X0 Y0 Z140',cy(57,0,90,0),'G0 X1 Y2 Z3','M30'); A(p3(R,3,2,-1)&&fin(R).ax.map(v=>Math.round(v*1e6)/1e6).join()==='1,0,0','MODE 57, B 90 : l’outil vient de +X '+JSON.stringify(fin(R)));
  R=L(T+'G0 X0 Y0 Z140',cy(27,90,0,90),'G0 X1 Y2 Z3','M30'); A(p3(R,3,1,2),'MODE 27, C 90 puis A 90 : face +X '+JSON.stringify(fin(R)));
  R=L(T+'G0 X0 Y0 Z140',cy(57,90,0,0,'10,20,30','1,0,0'),'G0 X1 Y2 Z3','M30'); A(p3(R,12,17,32),'décalages avant et après rotation '+JSON.stringify(fin(R)));
  R=L(T+'G0 X0 Y0 Z140',cy(57,30,0,0),cy(57,60,0,0,'','',1),'G0 X1 Y2 Z3','M30'); A(p3(R,1,-3,2),'plan ajouté au précédent (ST 1) : 30° + 60°');
  R=L(T+'G0 X0 Y0 Z100','G1 Z-3 F100',cy(57,0,30,0),'M30'); A(ks(R,'position')==='6','plateau tourné, fraise encore en bas '+sk(R));
  R=L(T+'G0 X0 Y0 Z100','G1 Z-3 F100','G0 SUPA Z600',cy(57,0,30,0),'G0 X5 Y5 Z2','M30'); A(ks(R,'position')==='8','retour en biais après un pivotement '+sk(R));
  // 3. programme de ConceptCAD relu, contre le programme Fagor du même posage
  const S=faoSetup(),job=faoDefaultJob(); const vide={x:[null,null],y:[null,null],z:[null,null],o:[null,null]};
  S.stock={x0:0,y0:0,z0:0,x1:100,y1:80,z1:40};S.stockSrc='manual';S.tools=job.tools;S.holders=[];
  S.ops=[{id:'oA',type:'pocket',toolId:'T1',x0:20,y0:20,x1:80,y1:60,ztop:40,zbot:30,ap:5,ae:5},
         {id:'oB',type:'drill',toolId:S.tools[1].id,pts:[[10,10],[90,10]],ztop:40,zbot:25,peck:4},
         {id:'oC',type:'drill',toolId:S.tools[1].id,pts:[[10,70]],ztop:40,zbot:30,peck:0,dwell:0.5}];
  faoSanitiseOps(S);
  S.machine='fagor8065'; const Rf=pupLire(faoPost(S).code,pupOptions(S)),coupe=R=>R.P.filter(p=>!p.r&&!p.dw);
  const proche=(a,b)=>a.every(p=>b.some(k=>Math.hypot(p.x-k.x,p.y-k.y,p.z-k.z)<0.003));
  ['siemens630','siemens1520'].forEach(m=>{
    S.machine=m; const code=faoPost(S).code; R=pupLireSiemens(code,pupOptions(S)); const q=pupSequence(R,S);
    A(!R.soucis.length&&R.fin==='M30'&&R.cn==='siemens',m+' : programme ConceptCAD entièrement compris '+sk(R));
    // V1.37.1 : après chaque dégagement machine + CYCLE800, X Y d'abord (en haut), puis Z seul
    const Lc=code.split('\\n'),iC=Lc.map((l,i)=>/^CYCLE800/.test(l)&&i>12&&!/^(G0 SUPA|M)/.test(Lc[i+1]||'M')?i:-1).filter(i=>i>=0); // (après chaque outil)
    A(iC.length>=2&&iC.every(i=>/^G0 X\\S+ Y\\S+( F\\S+)?$/.test(Lc[i+1])&&/^G0 Z\\S+$/.test(Lc[i+2])),m+' : approche en deux temps après chaque changement d’outil, '+iC.length+' fois');
    const po=R=>coupe(R).filter(p=>p.t===S.tools[0].num);
    A(po(R).length>20&&proche(po(R),po(Rf))&&proche(po(Rf),po(R)),m+' : poche identique au programme Fagor ('+po(R).length+' points)');
    A([[10,10,25],[90,10,25],[10,70,30]].every(h=>pr(Math.min(...coupe(R).filter(p=>pr(p.x+faoOriginPoint(S)[0],h[0])&&pr(p.y+faoOriginPoint(S)[1],h[1])).map(p=>p.z)),Math.min(...coupe(Rf).filter(p=>pr(p.x+faoOriginPoint(S)[0],h[0])&&pr(p.y+faoOriginPoint(S)[1],h[1])).map(p=>p.z)))),m+' : perçages au même fond que le Fagor');
    const so=pupSoucisTrajet(R,q,S,vide).concat(pupSoucisMatiere(q,S)); A(!so.length,m+' : programme sain, aucun souci '+JSON.stringify(so.slice(0,2)));
    const M=code.split('\\n'),k=M.findIndex((l,i)=>/^G1 X.* Z-/.test(l)&&i>10); M[k]=M[k].replace('G1 ','G0 ');
    const r2=pupLireSiemens(M.join('\\n'),pupOptions(S)); A(k>0&&pupSoucisMatiere(pupSequence(r2,S),S).some(s=>s.k==='rapide'&&s.ln===k),m+' : un G1 changé en G0, rapide dans la matière à sa ligne');
  });
  const code=faoPost(S).code;
  S.stock.z1=45; A(pupSoucisTrajet(pupLireSiemens(code,pupOptions(S)),pupSequence(pupLireSiemens(code,pupOptions(S)),S),S,vide).some(s=>s.k==='brut'),'brut du programme différent de celui du posage : dit'); S.stock.z1=40;
  // 3c. programme 3+2 de ConceptCAD : cinq faces, relu dans le repère de la pièce, contre les parcours eux-mêmes
  { const V={x0:0,y0:0,z0:0,x1:100,y1:80,z1:40}; S.stock=Object.assign({},V); S.machine='siemens630';
    const poche=(id,fr)=>{ const o=faoOpDefaults('facing'); o.id=id; o.toolId='T1'; if(fr){ o.frame=fr; delete o.z; } return o; };
    S.ops=[poche('f0',null),poche('f1',{z:'+X',x:'+Y'}),poche('f2',{z:'-Y',x:'+X'}),poche('f3',{z:'-X',x:'-Y'}),poche('f4',{z:'+Y',x:'-X'})]; S.ops[0].z=38;
    S.tools[0].cutLen=30;
    const cd=faoPost(S).code; R=pupLireSiemens(cd,pupOptions(S)); const q=pupSequence(R,S),V0=faoViewerBuild(S);
    A(!R.soucis.length&&R.plans.length===5,'3+2 : cinq orientations comprises '+R.plans.length+' '+sk(R));
    const cle=p=>(p.ax||[0,0,1]).map(v=>Math.round(v*1000)).join(),cp=(b)=>b.pts.filter((p,i)=>!p.r&&!(b===q&&R.P[i].a));
    const pres=(a,b)=>{ const M={}; b.forEach(p=>(M[cle(p)]=M[cle(p)]||[]).push(p)); return a.reduce((m,p)=>Math.max(m,Math.min(...(M[cle(p)]||[{x:1e9,y:0,z:0}]).map(k=>Math.hypot(p.x-k.x,p.y-k.y,p.z-k.z)))),0); };
    const e1=pres(cp(q),cp(V0)),e2=pres(cp(V0),cp(q)); A(cp(q).length>20&&e1<0.003&&e2<0.003,'3+2 : trajet et axe d’outil identiques aux parcours (écarts '+e1.toFixed(4)+' et '+e2.toFixed(4)+' mm, '+cp(q).length+' points)');
    const so=pupSoucisTrajet(R,q,S,vide).concat(pupSoucisMatiere(q,S)); A(!so.length,'3+2 : programme sain, aucun souci '+JSON.stringify(so.slice(0,4)));
    const hors=q.pts.filter((p,i)=>p.pv&&i&&p.x>1&&p.x<99&&p.y>1&&p.y<79&&p.z>1&&p.z<39).length; A(q.pts.some(p=>p.pv)&&!hors,'pivotement montré autour de la pièce, jamais au travers');
    const M=cd.split('\\n'),i1=M.findIndex(l=>/CYCLE800.*,90\\.000,0\\.000,90\\.000/.test(l)),k=M.findIndex((l,i)=>i>i1&&/^G1 /.test(l))-1;
    const M2=M.slice(); M2[k]='G0 X40.000 Y-20.000 Z70.000'; const s2=pupSoucisMatiere(pupSequence(pupLireSiemens(M2.join('\\n'),pupOptions(S)),S),S);
    A(i1>0&&s2.some(s=>s.k==='rapide'&&s.ln===k)&&s2.every(s=>s.ln>=k),'3+2 : descente rapide trop basse sur la face +X, trouvée à sa ligne '+JSON.stringify([M.slice(i1,k+4),s2.slice(0,3)]));
    // la matière déjà enlevée par une autre orientation n'est plus là
    const F=(z,fin)=>['T1 D1','M6','S8000 M3','G0 X0 Y0 Z100'].concat(z,['G0 SUPA Z600',cy(27,90,0,90),'G0 X40 Y-7'],fin,['M30']).join('\\n'),O=faoOriginPoint(S);
    const res=t=>pupSoucisMatiere(pupSequence(pupLireSiemens(t,pupOptions(S)),S),S),surf=[]; for(let y=-4;y<=84;y+=4)surf.push('G0 X60 Y'+y+' Z20','G1 Z-20 F500','G1 X110','G0 Z20');
    const vid=res(F(surf,['G0 Z80'])),ple=res(F([],['G0 Z80'])); A(O.join()==='0,0,40'&&!vid.some(s=>s.k==='rapide')&&ple.some(s=>s.k==='rapide'),'matière enlevée par le dessus : le rapide de côté n’y touche plus '+JSON.stringify([O,vid.slice(0,2),ple.slice(0,2)]));
    const pq=pupNouveau(S); pupCharger(pq,cd,'c.mpf'); const j=pq.R.P.findIndex(p=>p.pl&&!p.r),b=pupPoint(pq,pq.q.times[j]),pj=pupPlanDe(pq.R.plans[pq.R.P[j].pl],pq.R.P[j]);
    A(Math.hypot(b.x-pj.x,b.y-pj.y,b.z-pj.z)<1e-6&&new RegExp('X'+pj.x.toFixed(3)).test(pq.R.lignes[pq.R.P[j].ln]),'écran : cotes du plan incliné, celles du programme');
  }
  // 3d. V1.38.1 : après un pivotement, la fraise va droit au-dessus de l'entrée, jamais par la fin de l'opération précédente
  { const fc=(id,fr,z)=>{ const o=faoOpDefaults('facing'); o.id=id; o.toolId='T1'; if(fr){ o.frame=fr; delete o.z; } else o.z=z; return o; };
    S.tools[0].d=20; S.tools[0].cutLen=60; S.ops=[{id:'p',type:'pocket',toolId:'T1',x0:20,y0:20,x1:80,y1:60,ztop:40,zbot:30,ap:5,ae:8},fc('b',{z:'+X',x:'+Y'}),fc('g',null,36),fc('c',{z:'-Y',x:'+X'}),fc('h',{z:'+Z',x:'+X',rx:45})]; faoSanitiseOps(S);
    const src=faoPost.toString(),avant=eval('('+src.replace('iDeb=i;',';')+')'),G=x=>x.split('\\n').filter(l=>/^(G[123]|CYCLE8[1-5]\\()/.test(l)).join();
    const so=x=>{ const R=pupLireSiemens(x,pupOptions(S)); return R.soucis.concat(pupSoucisMatiere(pupSequence(R,S),S)); };
    A(src.split('iDeb=i;').length===2,'3+2 : approche directe repérée dans le post');
    [3,8,100].forEach(c=>{ S.planes={clear:{ref:'brutHaut',dz:c},retr:{ref:'brutHaut',dz:Math.min(c,5)}}; const a=avant(S).code,b=faoPost(S).code,L=b.split('\\n'),s=so(b);
      const iC=L.map((l,i)=>/^CYCLE800/.test(l)&&/^G0 X/.test(L[i+1])?i:-1).filter(i=>i>=0),xy=l=>(l.match(/X\\S+ Y\\S+/)||[''])[0];
      A(iC.length===5&&iC.every(i=>{ const g=L.findIndex((l,j)=>j>i&&/^G1 /.test(l)); return L.slice(i+1,g).every(l=>/^G0 Z/.test(l)||xy(l)===xy(L[g])); }),'3+2, dégagement '+c+' mm : après chaque pivotement, droit au-dessus de l’entrée ('+iC.length+' fois)');
      A(a!==b&&G(a)===G(b)&&!s.length,'3+2, dégagement '+c+' mm : coupes inchangées, aucun souci '+JSON.stringify(s.slice(0,2)));
      if(c===8)A(so(a).some(x=>x.k==='rapide'),'3+2, dégagement 8 mm : l’ancien passage entrait bien dans la pièce en rapide'); });
    S.ops=[fc('a',null,38),S.ops[0]]; faoSanitiseOps(S); A(avant(S).code===faoPost(S).code,'à plat : programme inchangé'); delete S.planes;
  }
  // 4. langage reconnu, pupitre qui suit
  A(pupLangage(code)==='siemens'&&pupLangage('N10 G71 G90\\nN15 #MSG["A"]\\nN20 G98 G81 X1 Y1 Z2 I-5')==='fagor'&&pupLangage('G0 X1')==='','langage reconnu');
  const P=pupNouveau(S); A(P.cn==='siemens','posage Siemens : pupitre Siemens');
  pupCharger(P,T+C,'a.mpf'); P.vit=1e6; const va=()=>{for(let i=0;i<50&&P.marche;i++)pupAvance(P,1);return P.etat;};
  A(P.m01===false&&pupMarche(P)&&va()==='fin'&&/M01 passé sans arrêt/.test(pupMessage(P)),'touche M01 éteinte au départ : M1 passé sans arrêt, et dit');
  pupReset(P); P.m01=true;
  A(pupMarche(P)&&va()==='m0'&&pupSaisir(P,'R50','0.2')&&pupParams(P).R50===0.2&&pupMarche(P)&&va()==='fin'&&pr(pupPoint(P,P.t).x,10.2),'pupitre : arrêt M1, R50 = 0,2, reprise jusqu’à la fin');
  P.av=100; pupCharger(P,'T1 D1 M06\\n#MSG["A"]\\nP150=0\\nG0 X0 Y0 Z5\\nM30','b.nc');
  A(P.cn==='fagor'&&P.soucis.some(s=>s.k==='langage'),'programme Fagor sur un posage Siemens : lu, et dit');
  A(pupOutil({tools:[{num:4,name:'Fraise 12'}]},'FRAISE 12').num===4,'outil appelé par son nom');
  // 5. gros programme
  const G=['T1 D1','M6','S8000 M3','G0 X0 Y0 Z10','G1 Z0 F6000'];
  for(let i=0;i<150000;i++)G.push('G1 X'+(50+20*Math.cos(i/50)).toFixed(4)+' Y'+(40+20*Math.sin(i/50)).toFixed(4)+' Z'+(-i/15000).toFixed(4));
  G.push('M30'); const t0=Date.now(); R=pupLireSiemens(G.join('\\n'),pupOptions(S)); const ms=Date.now()-t0;
  A(R.P.length>=150000&&!R.soucis.length&&ms<8000,'150 000 lignes lues en '+ms+' ms');
  return out;
})()`,ctx);
r.forEach(l=>console.log(l));
const ko=r.filter(l=>l.startsWith('ECHEC')).length;
console.log(ko?ko+' ECHEC(S)':'TOUT OK ('+r.length+')');
process.exit(ko?1:0);
