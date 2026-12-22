// V1.38.9 — les quatre points relevés par la vérification du 22/12/2026 (Fred : « Maintenant, on règle les 4 points plus haut ») :
//  1. Siemens en plan incliné (CYCLE800) : plus de descente en Z seul au début du programme, avant le premier outil ;
//  2. contrôle de cote d'un contour fermé qui démarre dans un angle : le point de départ et le point d'arrivée
//     suivent les DEUX parois de l'angle (bissectrice), comme les autres angles ;
//  3. ancienne Ébauche 3D avec fraise de finition ET finition des parois par la fraise d'ébauche : « Ébauche uniquement »
//     change la clé du parcours ; l'onglet Finition, dès qu'on y touche, retire l'ancien réglage qu'il ne montre pas ;
//  4. correction maxi : la changer périme la finition 3D dont elle sert à repérer les pieds de paroi.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
const out=vm.runInContext(`(function(){
  const KO=[];let n=0;const A=function(c,m){n++;if(!c)KO.push(m);};
  // ---- 1
  {
    const s=faoDefaultSetup();s.name='C800';s.stock={x0:-10,y0:-20,z0:-5,x1:30,y1:40,z1:15};
    s.tools=[{id:'T1',num:1,name:'Fraise',kind:'flat',d:10,cornerR:0,flutes:2,vc:250,fz:0.06}];
    const op=faoOpDefaults('facing');op.toolId='T1';s.ops=[op];
    const tete=function(g){const i=g.indexOf('T1 D1');return i>0?g.slice(0,i).split('\\n'):null;};
    const gP=faoPost(s,'siemens1520').code,tP=tete(gP);
    A(tP&&!tP.some(function(l){return /^(N\\d+ )?G0 Z/.test(l);}),'1a : à plat sur une machine CYCLE800 : descente en Z seul avant le premier outil ('+(tP||[]).filter(function(l){return /G0 Z/.test(l);}).join('|')+')');
    const ap=gP.slice(gP.indexOf('T1 D1')).split('\\n').filter(function(l){return /^G0 /.test(l)&&!/SUPA/.test(l);});
    A(ap.length>=2&&/^G0 X[-0-9.]+ Y[-0-9.]+$/.test(ap[0])&&/^G0 Z[-0-9.]+$/.test(ap[1]),'1b : première approche en deux temps, X Y puis Z ('+ap.slice(0,2).join('|')+')');
    op.frame={z:'+X',x:'+Y'};delete op.z;
    const tI=tete(faoPost(s,'siemens1520').code);
    A(tI&&!tI.some(function(l){return /^(N\\d+ )?G0 Z/.test(l);}),'1c : plan incliné : descente en Z seul avant le premier outil');
    delete op.frame;
    faoMachine({id:'tst3ax',kind:'siemens',label:'Essai sans CYCLE800',swivel:'traori'});
    const g3=faoPost(s,'tst3ax').code,i3=g3.search(/\\nT1/);
    A(i3>0&&/\\nG0 Z/.test(g3.slice(0,i3)),'1d : machine sans plan incliné : la ligne de sécurité du début reste');
  }
  // ---- 2
  {
    const mk=function(x,y,o){return Object.assign({x:x,y:y,z:-5,ctl:2},o||{});};
    // carré 0..10 parcouru dans le sens trigonométrique, matière à droite (ctl > 0) : normales vers l'extérieur
    const P0={x:0,y:0,z:5,r:1};
    const mv=[mk(0,0),mk(10,0),mk(10,10),mk(0,10),mk(0,0)];
    const K=faoCtrlPlan(mv,P0,0.3);
    const k1=K.get(mv[1]),kD=K.get(mv[0]),kF=K.get(mv[4]);
    A(k1&&Math.abs(Math.abs(k1.k[0])-1)<1e-9&&Math.abs(Math.abs(k1.k[1])-1)<1e-9,'2 : angle ordinaire : bissectrice attendue ('+JSON.stringify(k1&&k1.k)+')');
    const sx=k1?-k1.k[0]:0,sy=k1?k1.k[1]:0; // angle (10,0) : +x et −y vers l'extérieur → angle (0,0) : −x et −y
    A(kD&&Math.abs(kD.k[0]-sx)<1e-9&&Math.abs(kD.k[1]-sy)<1e-9,'2a : plongée dans l’angle de départ : corrigée selon une seule paroi ('+JSON.stringify(kD&&kD.k)+', attendu '+JSON.stringify([sx,sy])+')');
    A(kF&&Math.abs(kF.k[0]-sx)<1e-9&&Math.abs(kF.k[1]-sy)<1e-9,'2b : fin du tour dans l’angle de départ : corrigée selon une seule paroi ('+JSON.stringify(kF&&kF.k)+')');
    // contour ouvert : rien ne change aux deux bouts
    const mo=[mk(0,0),mk(10,0),mk(10,10)],Ko=faoCtrlPlan(mo,P0,0.3),ko=Ko.get(mo[0]),kb=Ko.get(mo[2]);
    A(ko&&Math.abs(ko.k[0])<1e-9&&Math.abs(Math.abs(ko.k[1])-1)<1e-9&&kb&&Math.abs(Math.abs(kb.k[0])-1)<1e-9&&Math.abs(kb.k[1])<1e-9,'2c : contour ouvert : bouts corrigés selon leur seule paroi ('+JSON.stringify([ko&&ko.k,kb&&kb.k])+')');
    // départ au milieu d'un côté : inchangé (normale du côté)
    const mm=[mk(5,0),mk(10,0),mk(10,10),mk(0,10),mk(0,0),mk(5,0)],Km=faoCtrlPlan(mm,{x:5,y:0,z:5,r:1},0.3),km=Km.get(mm[0]);
    A(km&&Math.abs(km.k[0])<1e-9&&Math.abs(Math.abs(km.k[1])-1)<1e-9,'2d : départ au milieu d’un côté : normale du côté ('+JSON.stringify(km&&km.k)+')');
  }
  // ---- 3
  {
    const s=faoDefaultSetup();s.stock={x0:0,y0:0,z0:0,x1:100,y1:60,z1:20};
    s.tools=[{id:'T1',num:1,name:'E',kind:'flat',d:10,cornerR:0,flutes:2,vc:250,fz:0.06},{id:'T2',num:2,name:'F',kind:'flat',d:8,cornerR:0,flutes:2,vc:250,fz:0.06}];
    const op=faoOpDefaults('rough3d');op.toolId='T1';op.radial=0.3;op.axial=0.2;op.finTool='T2';op.finitParois=true;op.finitN=2;s.ops=[op];
    const k0=JSON.stringify(faoOpSig(op,s));op.seul='eb';const k1=JSON.stringify(faoOpSig(op,s));delete op.seul;
    A(k0!==k1,'3a : ancienne ébauche (fraise de finition + parois par la fraise d’ébauche) : « Ébauche uniquement » ne change pas la clé');
    const neuf=faoOpDefaults('rough3d');neuf.toolId='T1';neuf.radial=0.3;neuf.axial=0.2;neuf.finTool='T2';
    const n0=JSON.stringify(faoOpSig(neuf,s));neuf.seul='eb';const n1=JSON.stringify(faoOpSig(neuf,s));
    A(n0===n1,'3b : ébauche d’aujourd’hui avec fraise de finition : « uniquement » ne périme toujours pas l’ébauche');
    faoFinRegle(op,'murs',{n:2});
    A(!('finitParois' in op)&&!('finitN' in op)&&op.finTool==='T2','3c : onglet Finition touché : l’ancien réglage caché reste ('+JSON.stringify({p:op.finitParois,n:op.finitN,t:op.finTool})+')');
  }
  // ---- 4
  {
    const s=faoDefaultSetup();s.stock={x0:0,y0:0,z0:0,x1:100,y1:60,z1:20};
    s.tools=[{id:'T1',num:1,name:'E',kind:'flat',d:10,cornerR:0,flutes:2,vc:250,fz:0.06}];
    const op=faoOpDefaults('rough3d');op.toolId='T1';op.radial=0.3;op.axial=0.2;op.finMeme=true;op.finFondN=2;op.ctrlF=true;s.ops=[op];
    faoFinSync(s);const C=s.ops.find(function(o){return o.finDe;});
    A(!!C&&faoCtrlFOn(C),'4 : finition liée avec mesure du fond attendue');
    if(C){
      const a=JSON.stringify(faoOpSig(C,s));op.ctrlMax=0.6;faoFinSync(s);const C2=s.ops.find(function(o){return o.finDe;}),b=JSON.stringify(faoOpSig(C2,s));
      A(a!==b,'4a : mesure du fond : changer la correction maxi ne périme pas la finition 3D');
      op.ctrlStop='x';faoFinSync(s);A(JSON.stringify(faoOpSig(s.ops.find(function(o){return o.finDe;}),s))===b,'4b : le texte de l’arrêt ne périme rien');
      delete op.ctrlF;delete op.ctrlMax;faoFinSync(s);const c0=JSON.stringify(faoOpSig(s.ops.find(function(o){return o.finDe;}),s));
      op.ctrlMax=0.6;faoFinSync(s);A(JSON.stringify(faoOpSig(s.ops.find(function(o){return o.finDe;}),s))===c0,'4c : sans mesure du fond, la correction maxi ne périme rien');
    }
  }
  return (n-KO.length)+'/'+n+(KO.length?'\\n  KO '+KO.join('\\n  KO '):'');
})()`,ctx);
console.log(out);const ok=!/KO/.test(out);console.log(ok?'OK':'ÉCHEC');process.exit(ok?0:1);
