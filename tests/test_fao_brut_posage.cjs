// V1.6.1 : BRUT DU POSAGE = RÉSULTAT D'UN AUTRE POSAGE (src/89-fao-brut-posage.js).
// Demande de Fred (05/12) : « Brut de Posage -> peut être la résultante d'un posage de son choix ».
// Brut 100×80×20 ; posage 1 : poche x 10..50, y 10..70, fond z 10.
//  1. posage 2 (même position) : dessus de son brut = 10 dans la poche, 20 ailleurs ; boîte = celle du posage 1 ;
//  2. posage 3 (pièce retournée) : la poche est dessous — boîte z −20..0, fond de la poche à z −10 ;
//  3. empreinte : modifier puis recalculer la poche du posage 1 change le brut et la clé des parcours du posage 2 ;
//  4. pas de boucle (le posage 1 ne peut pas prendre le posage 2), ordre de calcul sources d'abord,
//     multicœur écarté, chaîne posage 1 → 2 → 4 ;
//  5. fiche du posage : forme « Résultat d’un posage » et liste des posages ;
//  7. V1.8.28 (Fred : « le rendu du brut restant est dégradé ») : moteur « Lisse » — paroi de poche
//     verticale et nette (avant : rampe d'une maille de 0,5 mm), maillage fermé, champ réutilisé en chaîne.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const r=vm.runInContext(`(function(){
    const P=[]; const A=(ok,m)=>P.push((ok?'OK   ':'ECHEC')+' : '+m);
    bodies.length=0;
    const tools=[{id:'T1',num:1,name:'D10',kind:'flat',d:10,cornerR:0,flutes:3,vc:250,fz:0.06}];
    const mk=function(id,name,extra){const s=faoDefaultSetup();s.id=id;s.name=name;s.stockSrc='manual';
      s.stock={x0:0,y0:0,z0:0,x1:100,y1:80,z1:20};s.tools=JSON.parse(JSON.stringify(tools));s.ops=[];return Object.assign(s,extra||{});};
    const S1=mk('S1','Dessus'),S2=mk('S2','Reprise'),S3=mk('S3','Retourné',{frame:{flipZ:true}});
    S1.ops=[{id:'p1',on:true,toolId:'T1',type:'pocket',x0:10,y0:10,x1:50,y1:70,ztop:20,zbot:10,ap:5,ae:5,radial:0,axial:0}];
    doc.fao={setups:[S1,S2,S3],activeSetupId:S1.id};
    faoSanitiseOps(S1);
    try{faoMovesReset();}catch(e){}
    const mv=faoRegenOn(S1,function(){return faoOpMoves(S1.ops[0],S1);})||[];
    A(mv.length>10,'0 : poche du posage 1 calculée ('+mv.length+' points)');
    // ---- 1. même position
    S2.stockShape='posage';S2.stockFrom='S1';S2.stockSrc='bodies';
    const st2=faoRegenOn(S2,function(){return faoStock();});
    A(st2&&Math.abs(st2.x0)<1e-6&&Math.abs(st2.x1-100)<1e-6&&Math.abs(st2.y1-80)<1e-6&&Math.abs(st2.z0)<1e-6&&Math.abs(st2.z1-20)<1e-6,
      '1a : boîte du brut = celle du posage 1 ('+(st2&&[st2.x0,st2.y0,st2.z0,st2.x1,st2.y1,st2.z1].map(v=>+v.toFixed(2)).join(','))+')');
    A(st2&&st2.solid==='posage:S1'&&st2.posage==='S1'&&!!st2.sig,'1b : brut marqué « résultat du posage S1 », avec son empreinte');
    const T=faoStockTop(S2,0.5);
    const zIn=T&&T.at(30,40),zOut=T&&T.at(80,40),zBord=T&&T.at(30,5);
    A(T&&Math.abs(zIn-10)<0.05,'1c : dessus du brut dans la poche = 10 ('+(zIn!=null?zIn.toFixed(3):'?')+')');
    A(T&&Math.abs(zOut-20)<0.05&&Math.abs(zBord-20)<0.05,'1d : dessus du brut hors de la poche = 20 ('+(zOut!=null?zOut.toFixed(3):'?')+', '+(zBord!=null?zBord.toFixed(3):'?')+')');
    // ---- 2. pièce retournée
    S3.stockShape='posage';S3.stockFrom='S1';S3.stockSrc='bodies';
    const st3=faoRegenOn(S3,function(){return faoStock();});
    A(st3&&Math.abs(st3.z0+20)<1e-6&&Math.abs(st3.z1)<1e-6&&Math.abs(st3.y0+80)<1e-6&&Math.abs(st3.y1)<1e-6,
      '2a : retourné : boîte du brut dans le repère du posage 3 ('+(st3&&[st3.x0,st3.y0,st3.z0,st3.x1,st3.y1,st3.z1].map(v=>+v.toFixed(2)).join(','))+')');
    const m3=faoStockMeshOf(S3);
    const nx=101,ny=81,top=new Float32Array(nx*ny).fill(-1/0),bot=new Float32Array(nx*ny).fill(1/0);
    faoBpRaster(m3,0,-80,1,nx,ny,top,bot,function(i){return i;},function(j){return -80+j;});
    const at=function(x,y){const k=Math.round(y+80)*nx+Math.round(x);return [top[k],bot[k]];};
    const c=at(30,-40),o=at(80,-40);
    A(Math.abs(c[0])<0.05&&Math.abs(o[0])<0.05,'2b : retourné : dessus (ancien dessous) plat à 0 ('+c[0].toFixed(3)+', '+o[0].toFixed(3)+')');
    A(Math.abs(c[1]+10)<0.05&&Math.abs(o[1]+20)<0.05,'2c : retourné : la poche est dessous, fond à −10 ('+c[1].toFixed(3)+' ; ailleurs '+o[1].toFixed(3)+')');
    const T3=faoStockTop(S3,1);
    A(T3&&Math.abs(T3.at(30,-40))<0.05,'2d : dessus du brut vu par le posage 3 = 0 partout ('+(T3&&T3.at(30,-40).toFixed(3))+')');
    // ---- 3. empreinte
    S2.ops=[{id:'f2',on:true,toolId:'T1',type:'facing',z:18,ae:6,np:0,npz:0}];faoSanitiseOps(S2);
    const k1=faoOpMovesKey(S2.ops[0],S2),sig1=S2.stock.sig;
    faoRegenOn(S2,function(){return faoStock();});
    A(S2.stock.sig===sig1&&faoOpMovesKey(S2.ops[0],S2)===k1,'3a : rien de changé : même brut, même clé');
    S1.ops[0].x1=60;
    faoRegenOn(S1,function(){return faoOpMoves(S1.ops[0],S1);});
    faoRegenOn(S2,function(){return faoStock();});
    const k2=faoOpMovesKey(S2.ops[0],S2),T2=faoStockTop(S2,0.5);
    A(S2.stock.sig!==sig1&&k2!==k1,'3b : poche du posage 1 recalculée : brut et clé du posage 2 changés (à régénérer)');
    A(T2&&Math.abs(T2.at(52,40)-10)<0.05,'3c : le brut suit la poche agrandie ('+(T2&&T2.at(52,40).toFixed(3))+' en x 52)');
    S1.ops[0].x1=70; // modifiée, pas recalculée : le brut reste celui du parcours en mémoire
    faoStaleScan();
    A(S2.stock.sig!==sig1&&Math.abs(faoStockTop(S2,0.5).at(65,40)-20)<0.05,'3d : opération modifiée non recalculée : brut tiré du parcours en mémoire');
    // ---- 4. boucles, ordre, multicœur, chaîne
    A(faoBpCandidates(S1).indexOf(S2)<0&&faoBpCandidates(S1).indexOf(S3)<0,'4a : le posage 1 ne peut pas prendre un posage qui dépend de lui');
    A(faoBpCandidates(S2).indexOf(S1)>=0&&faoBpCandidates(S2).indexOf(S3)>=0&&faoBpCandidates(S2).indexOf(S2)<0,'4b : le posage 2 peut prendre le posage 1 ou 3, pas lui-même');
    const ord=faoBpOrder([S3,S2,S1]).map(function(s){return s.id;}).join(',');
    A(ord.indexOf('S1')<ord.indexOf('S2')&&ord.indexOf('S1')<ord.indexOf('S3'),'4c : ordre de calcul : source d’abord ('+ord+')');
    A(!faoWkAccepte({id:'x',on:true,type:'rough3d',toolId:'T1'},S2),'4d : multicœur écarté pour un posage au brut « résultat d’un posage »');
    S2.ops=[{id:'p2',on:true,toolId:'T1',type:'pocket',x0:70,y0:20,x1:90,y1:60,ztop:20,zbot:15,ap:5,ae:5,radial:0,axial:0}];faoSanitiseOps(S2);
    faoRegenOn(S2,function(){return faoOpMoves(S2.ops[0],S2);});
    const S4=mk('S4','Suite',{stockShape:'posage',stockFrom:'S2',stockSrc:'bodies'});doc.fao.setups.push(S4);
    faoRegenOn(S4,function(){return faoStock();});
    const T4=faoStockTop(S4,0.5);
    // V1.8.28 : moteur « Lisse » — un fond peut ressortir d'un cinquième de pas au plus, toujours côté matière
    A(T4&&Math.abs(T4.at(30,40)-10)<0.05&&T4.at(80,40)>15-0.01&&T4.at(80,40)<15+0.1&&Math.abs(T4.at(5,40)-20)<0.05,
      '4e : chaîne 1 → 2 → 4 : poches des posages 1 et 2 dans le brut ('+(T4&&[T4.at(30,40),T4.at(80,40),T4.at(5,40)].map(v=>v.toFixed(2)).join(' / '))+')');
    {const sg=S4.stock.sig,kg=faoOpMovesKey(S2.ops[0],S2);faoBodyGen+=5; // un corps maillé ailleurs (compteur de séance)
     faoRegenOn(S4,function(){return faoStock();});
     A(S4.stock.sig===sg&&faoOpMovesKey(S2.ops[0],S2)===kg,'4e2 : chaîne de posages : l’empreinte du brut ne dépend pas du compteur de séance (rien à régénérer après un maillage ou une réouverture)');}
    A(faoBpCandidates(S1).indexOf(S4)<0,'4f : pas de boucle par la chaîne (le posage 1 ne peut pas prendre le posage 4)');
    // ---- 5. fiche
    doc.fao.activeSetupId='S2';
    const d=document.createElement('div');faoRenderProps(d,{kind:'faoSetup',id:'S2'});
    const t=(function w(n){return (n.textContent||'')+' '+(n.title||'')+' '+(n.children||[]).map(w).join(' ');})(d);
    A(t.indexOf('Résultat d’un posage')>=0&&t.indexOf('résultat de « Dessus »')>=0,'5a : fiche : forme « Résultat d’un posage » et posage source');
    A(t.indexOf('Matière laissée par « Dessus »')>=0,'5b : fiche : ligne de résumé ('+((t.match(/Matière laissée[^.]*\\./)||[''])[0])+')');
    A(t.indexOf('Marge XY')<0,'5c : fiche : pas de marge pour un brut « résultat d’un posage »');
    // ---- 6. opération au repère propre (3+2) dans le posage source : surfaçage incliné de 30° autour de Y.
    //         Son parcours est gardé dans le repère de l'OPÉRATION ; rejoué pour le brut, il doit être
    //         ramené dans celui du posage (plan z = a·x + c, a = tan 30°)
    const th=30*Math.PI/180;
    const S5=mk('S5','Incliné');doc.fao.setups.push(S5);
    S5.ops=[{id:'f30',on:true,toolId:'T1',type:'facing',frame:{z:[-Math.sin(th),0,Math.cos(th)],x:'+X'},z:FZ30,ae:6,arrondi:0}];faoSanitiseOps(S5);
    const mvF=faoRegenOn(S5,function(){return faoOpMoves(S5.ops[0],S5);})||[];
    const cF=mvF.filter(function(m){return m&&!m.r&&isFinite(+m.x);});
    let sx=0,sz=0,sxx=0,sxz=0;cF.forEach(function(m){sx+=m.x;sz+=m.z;sxx+=m.x*m.x;sxz+=m.x*m.z;});
    const nF=cF.length||1,aF=(nF*sxz-sx*sz)/((nF*sxx-sx*sx)||1),cF0=(sz-aF*sx)/nF;
    A(cF.length>4&&Math.abs(aF-Math.tan(th))<0.02,'6a : surfaçage incliné calculé, plan z = '+aF.toFixed(3)+'·x + '+cF0.toFixed(2)+' dans le repère du posage');
    const S6=mk('S6','Après incliné',{stockShape:'posage',stockFrom:'S5',stockSrc:'bodies'});doc.fao.setups.push(S6);
    faoRegenOn(S6,function(){return faoStock();});
    const T6=faoStockTop(S6,0.5);
    const want=function(x){return Math.max(0,Math.min(20,aF*x+cF0));};
    const got=[10,25,40,90].map(function(x){return T6?T6.at(x,40):NaN;}),exp=[10,25,40,90].map(want);
    A(exp[0]<19&&exp[3]>19.99,'6b : le plan coupe le brut (attendu '+exp.map(v=>v.toFixed(2)).join(' / ')+')');
    A(T6&&got.every(function(v,i){return Math.abs(v-exp[i])<0.8;}),
      '6c : brut du posage suivant = matière sous le plan incliné ('+got.map(v=>(+v).toFixed(2)).join(' / ')+' pour '+exp.map(v=>v.toFixed(2)).join(' / ')+')');
    // ---- 7. qualité (V1.8.28)
    {const T7=faoStockTop(S2,0.05),m7=faoStockMeshOf(S2);
     const zA=T7.at(9.75,40),zB=T7.at(10.25,40);
     A(zA>19.5&&zB<10.3,'7a : paroi de la poche nette : 0,25 mm de part et d’autre = '+zA.toFixed(2)+' / '+zB.toFixed(2)+' (avant : 15 / 10, rampe d’une maille)');
     const ed=new Map();m7.t.forEach(function(t){for(let e=0;e<3;e++){const a=t[e],b=t[(e+1)%3],k=a<b?a+'_'+b:b+'_'+a;ed.set(k,(ed.get(k)||0)+1);}});
     let ouv=0;ed.forEach(function(v){if(v!==2)ouv++;});
     A(m7.t.length>1000&&ouv===0,'7b : maillage fermé, sommets partagés ('+m7.t.length+' triangles, '+ouv+' côté(s) ouvert(s))');
     const fl=faoBpFieldFor(S4);
     A(!!fl&&fl(5,40,10)<0&&fl(30,40,15)>0&&fl(80,40,17)>0&&fl(80,40,13)<0,'7c : chaîne : champ du posage source relu dans ce repère (matière / vide aux bons endroits)');
     const R7=faoBpMemo.get('S1');
     A(R7&&R7.gpu===false&&R7.pas>0&&R7.pas<0.5,'7d : sans carte graphique : taille sur le processeur, pas '+(R7&&R7.pas)+' mm');}
    return P;
  })()`.replace('FZ30','-15'),ctx);
  console.log('=== V1.6.1 : brut du posage = résultat d’un autre posage ===');
  r.filter(function(l){return l.trim();}).forEach(l=>console.log(l));
  const bad=r.filter(l=>l.startsWith('ECHEC'));
  console.log(bad.length?('*** '+bad.length+' ECHEC(S) ***'):'TOUT EST CONFORME');
  process.exit(bad.length?1:0);
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
