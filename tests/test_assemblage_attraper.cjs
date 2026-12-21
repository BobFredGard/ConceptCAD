// V1.7.44 : attraper une pièce au clic gauche en mode Assembler (48-assemblage-attraper), modèle
// seul : pièce libre, pièce tenue par des relations, liaisons et limites, porteur, boucle, refus,
// retour. + matériau d'aspect des composants normalisés insérés.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=`
    const P=[],ATT=[];const att=(ok,msg)=>{if(!ok)ATT.push(msg);else P.push(msg);};
    const ok=(a,b,t)=>a.every((x,i)=>b[i]==null||Math.abs(x-b[i])<(t||1e-3));
    const V=(a,b,msg,t)=>att(ok(a,b,t),msg+' : vu ['+a.map(x=>+x.toFixed(4)).join(', ')+'] attendu ['+b.join(', ')+']');
    const pl=(c,n)=>({k:'plane',c,n}),cy=(c,n,r)=>({k:'cyl',c,n,r});
    docResetEmpty();doc.name='Banc';asmEnsure();const Rt=asmRoot();
    const neuf=n=>{asmNewComp(n);return Rt.occ[Rt.occ.length-1];};
    const FR=o=>({o,x:[1,0,0],y:[0,1,0],z:[0,0,1]});
    // regard vers -Z : l'écran est le plan XY, la profondeur est Z
    const vue={e1:[1,0,0],e2:[0,1,0],d:[0,0,-1]};
    const tire=(o,p,T,pas,v)=>{const D=asmGrabOpen(o.id,p);if(D.non!==undefined)return D;
      const n=pas||10;for(let i=1;i<=n;i++)D.ok=asmGrabTo(D,Object.assign({T:asmV.add(p,asmV.mul(asmV.sub(T,p),i/n))},v||vue));
      D.q=asmApply(o.fr,D.gL);return D;};
    const rel=(t,a,b,occ,x)=>Object.assign({id:uid('rl'),t,a:{path:[],f:a},b:{path:occ?[occ.id]:[],f:b},v:0,inv:false,sg:1},x||{});
    const A=neuf('Bati');A.fixed=true;
    // 1. fixée, libre
    att(/fixée/.test(tire(A,[0,0,0],[5,0,0]).non||''),'1 : pièce fixée refusée');
    const L=neuf('Libre');L.fr=FR([10,0,0]);
    V(tire(L,[12,3,0],[42,-17,0]).q,[42,-17,0],'2 : pièce libre : le point saisi suit la souris');
    V(L.fr.x,[1,0,0],'2b : elle ne tourne pas');V(L.fr.o,[40,-20,0],'2c : sa position');
    // 3. face contre face : glisse dans le plan, sans tourner
    const B=neuf('Patin');B.fr=FR([0,0,10]);B.cons=[rel('coinc',pl([0,0,0],[0,0,-1]),pl([0,0,10],[0,0,1]),A)];asmResolve();
    V(tire(B,[5,5,15],[35,-25,15]).q,[35,-25,15],'3 : face contre face : glisse dans le plan');
    V(B.fr.x,[1,0,0],'3b : sans tourner',1e-6);att(Math.abs(B.fr.o[2]-10)<1e-5&&B.st==='ok','3c : reste posée');
    // 4. + cylindre dans cylindre : ne peut plus que tourner
    B.fr=FR([0,0,10]);B.cons.push(rel('coinc',cy([0,0,0],[0,0,1],5),cy([0,0,0],[0,0,1],5),A));asmResolve();
    let d=tire(B,[20,0,12],[0,30,12],20);
    V(d.q,[0,20,12],'4 : axe et appui : la pièce tourne autour de l’axe',0.05);V(B.fr.o,[0,0,10],'4b : sans quitter l’axe');
    // 5. cylindre seul, vu de côté : coulisse
    const C=neuf('Tige');C.fr=FR([0,0,0]);C.cons=[rel('coinc',cy([0,0,0],[0,0,1],3),cy([0,0,0],[0,0,1],3),A)];asmResolve();
    tire(C,[3,0,5],[3,0,45],10,{e1:[1,0,0],e2:[0,0,1],d:[0,1,0]});
    V(C.fr.o,[0,0,40],'5 : axe dans axe : coulisse le long de l’axe',0.05);
    // 6. glissière, avec limite
    const G=neuf('Coulisseau');G.align=asmAsBuilt(G,'slider','x');G.align.lim={tz:[-10,25]};asmResolve();
    V(tire(G,[0,4,0],[15,40,0]).q,[15,4,0],'6 : glissière : seulement son axe',0.02);
    V(tire(G,[15,4,0],[80,4,0]).q,[25,4,0],'6b : arrêtée à sa limite',1e-6);
    V(tire(G,[25,4,0],[5,4,0]).q,[5,4,0],'6c : repart depuis la butée',0.02);
    // 7. chaîne : pivot sur le coulisseau, les deux suivent
    const H=neuf('Bras');H.fr=FR([5,0,0]);H.align=asmAsBuilt(H,'revolute','z');
    H.align.dst={path:[G.id],cg:null};H.align.rel=asmRound(asmCompose(asmInverse(G.fr),H.fr));asmResolve();
    const g0=G.align.q.tz;d=tire(H,[25,0,0],[14,20,0],30);
    V(d.q,[14,20,0],'7 : bras sur coulisseau : le point arrive sous la souris',0.1);
    att(Math.abs(Math.hypot(d.q[0]-H.fr.o[0],d.q[1]-H.fr.o[1])-20)<1e-5,'7b : le bras garde sa longueur');
    att(Math.abs(G.fr.o[0]-H.fr.o[0])<1e-6&&G.align.q.tz!==g0,'7c : le coulisseau a suivi');
    // 8. vis rigide sur une plaque libre : la plaque suit
    const Q=neuf('Plaque'),S=neuf('Vis');Q.fr=FR([0,0,50]);
    S.align={src:{path:[],cg:null},dst:{path:[Q.id],cg:null},flip:false,rz:0,off:[3,0,0]};asmResolve();
    V(tire(S,[3,0,50],[13,20,50]).q,[13,20,50],'8 : vis rigide : emmène la plaque libre');V(Q.fr.o,[10,20,50],'8b : la plaque a suivi');
    Q.fixed=true;att(/degré de liberté/.test(tire(S,[13,20,50],[0,0,0]).non||''),'8c : plaque fixée : plus de jeu, dit');
    // 9. boucle bielle-manivelle : manivelle (rayon 10), bielle (30), piston sur X
    const ax=(c)=>cy(c,[0,0,1],2);
    const M=neuf('Manivelle'),N=neuf('Bielle'),K=neuf('Piston');
    M.fr=FR([0,0,0]);M.cons=[rel('coinc',ax([0,0,0]),ax([0,0,0]),A),rel('coinc',pl([0,0,0],[0,0,-1]),pl([0,0,0],[0,0,1]),A)];
    N.fr=FR([10,0,0]);N.cons=[rel('coinc',ax([0,0,0]),ax([10,0,0]),M),rel('coinc',pl([0,0,0],[0,0,-1]),pl([0,0,0],[0,0,1]),M)];
    K.fr=FR([40,0,0]);K.cons=[rel('coinc',ax([0,0,0]),ax([30,0,0]),N),rel('coinc',pl([0,0,0],[0,0,-1]),pl([0,0,0],[0,0,1]),N),
      rel('coinc',pl([0,0,0],[0,-1,0]),pl([0,0,0],[0,1,0]),A)];
    asmResolve();att([M,N,K].every(o=>o.st==='ok'),'9 : montage valable');
    d=tire(M,[10,0,0],[0,10,0],20);
    V(d.q||[0,0,0],[0,10,0],'9b : la manivelle tourne',0.1);
    V(K.fr.o,[Math.sqrt(800),0,0],'9c : le piston a suivi par la bielle',0.1);
    att([M,N,K].every(o=>o.st==='ok'),'9d : toutes les relations tenues : '+[M,N,K].map(o=>o.msg).join('|'));
    d=tire(K,[K.fr.o[0],0,0],[K.fr.o[0]+5,0,0],10);
    att(Math.abs(K.fr.o[0]-Math.sqrt(800)-5)<0.1&&M.st==='ok'&&N.st==='ok','9e : tirer le piston entraîne la manivelle : '+K.fr.o[0]);
    // au-delà de la course : s'arrête, rien de cassé
    d=tire(K,K.fr.o.slice(),[70,0,0],30);
    att(K.fr.o[0]<40.01&&K.fr.o[0]>39.5&&[M,N,K].every(o=>o.st==='ok'),'9f : course épuisée : arrêt à 40 (vu '+K.fr.o[0]+')');
    // 10. retour : position et liaisons
    const ph=asmGrabPhoto(Rt);tire(G,[G.fr.o[0],4,0],[0,4,0]);att(asmGrabDiffere(ph),'10 : mouvement vu');asmGrabRetour(ph);asmResolve();
    att(!asmGrabDiffere(ph),'10b : retour à la position d’avant');
    // 11. le clic gauche : mode Assembler seulement, souris seulement
    asmMode='part';att(asmGrabArm({pointerId:1,clientX:0,clientY:0})===false,'11 : en modélisant, la vue tourne au clic gauche');
    asmMode='asm';att(asmGrabArm({pointerId:1,clientX:0,clientY:0,pointerType:'touch'})===false,'11b : au doigt aussi');
    att(asmGrabArm({pointerId:1,clientX:0,clientY:0,pointerType:'mouse'})===true,'11c : en Assembler, le clic gauche attrape');
    asmGrabEnd(false);asmMode='part';
    // 12. matériau des composants normalisés
    const mat=(c,st)=>{const b=stdDoc(stdSpec(c,st||{})).bodies[0];return b.mat;};
    ['iso','ansi','epaul','pin','key','washer'].forEach(c=>{const d=stdDoc(stdSpec(c,{})),b=d.bodies[0];att(b.mat==='acier'&&b.color===matDef('chrome').col&&d.rendu.corps.b1.mat==='chrome','12 : '+c+' : en acier, aspect chrome (vu '+b.mat+')');});
    att(mat('epaul',{mat:'inox'})==='inox','12a : vis épaulée inox : en inox');
    att(mat('insert')==='acier-zingue','12b : douille autotaraudeuse en acier zingué');
    ['plug','oring','gear'].forEach(c=>att(mat(c)===undefined,'12c : '+c+' inchangé'));
    const sp=stdSpec('iso',{}),r1=stdAddOcc(sp,Rt.id),c1=asmComp(r1.occ.comp),b1=c1.doc.bodies[0];
    delete b1.mat;delete b1.color;delete c1.doc.rendu;c1._stale=false;stdAddOcc(sp,Rt.id);
    att(b1.mat==='acier'&&c1.doc.rendu&&c1._stale===true,'12d : vis déjà dans l’assemblage, sans matériau : chromée aussi');
    b1.mat='chrome';delete c1.doc.rendu;stdAddOcc(sp,Rt.id);att(b1.mat==='acier'&&c1.doc.rendu.corps.b1.mat==='chrome','12d2 : vis insérée en V1.7.44 : remise en acier');
    b1.mat=undefined;b1.color=0xff0000;delete c1.doc.rendu;stdAddOcc(sp,Rt.id);att(b1.mat===undefined&&b1.color===0xff0000,'12e : couleur choisie respectée');
    // 13. V1.35.1 : un geste annulé (Échap) ou sans effet laisse ce qu'on pouvait rétablir. Avant : l'étape prise au départ du
    // geste vidait la pile du rétablir, et l'abandon du geste ne retirait que cette étape : Ctrl+Y ne rendait plus rien.
    asmMode='asm';const piles=()=>asmUndoStack.length+' à annuler, '+asmRedoStack.length+' à rétablir',Lo=()=>asmOcc(L.id),DEUX='0 à annuler, 2 à rétablir';
    const depart=()=>{asmUndoStack.length=0;asmRedoStack.length=0;Lo().fr=FR([10,0,0]);asmPush('a');Lo().fr=FR([20,0,0]);asmPush('b');Lo().fr=FR([30,0,0]);asmUndo();asmUndo();}; // deux déplacements, annulés tous les deux
    depart();att(piles()===DEUX&&ok(Lo().fr.o,[10,0,0]),'13 : deux déplacements annulés : '+piles());
    camera.getWorldDirection=v=>{v.x=0;v.y=0;v.z=-1;return v;};controls={enabled:true};asmSelId=L.id; // ce que la vue donne dans la page
    asmGrabHit=()=>({occ:L.id,P:[12,3,0]}); // la pièce sous le clic
    const geste=fin=>{asmGrabArm({pointerId:1,clientX:0,clientY:0,pointerType:'mouse'});const D=asmGrab;D.on=asmGrabStart(D)===true;
      if(fin.T)asmGrabTo(D,Object.assign({T:fin.T},vue));const p=Lo().fr.o.slice();asmGrabEnd(!!fin.echap);return p;};
    const p13=geste({T:[42,-17,0],echap:true});
    att(ok(p13,[40,-20,0])&&ok(Lo().fr.o,[10,0,0])&&piles()===DEUX,'13b : pièce glissée puis Échap : elle revient, et il reste '+piles());
    depart();geste({});att(piles()===DEUX,'13c : pièce attrapée puis lâchée sans avoir bougé : '+piles());
    // simple clic sur une flèche du manipulateur
    depart();const rd0=renderer,rc0=rayc,ry0=asmRay,gz0=asmGz;
    renderer={domElement:{}};rayc={ray:{copy(){}},intersectObjects:h=>h.map(m=>({object:m}))};asmRay=()=>({origin:new THREE.Vector3(0,0,100),direction:new THREE.Vector3(0,0,-1)});
    asmGz={updateMatrixWorld(){},traverse(f){f({isMesh:true,userData:{gz:{kind:'move',ax:0}}});}};
    asmGizmoDown({button:0,target:renderer.domElement,clientX:0,clientY:0,preventDefault(){},stopPropagation(){}});const pris=!!asmDrag;asmGizmoUp();
    renderer=rd0;rayc=rc0;asmRay=ry0;asmGz=gz0;
    att(pris&&piles()===DEUX,'13d : simple clic sur le manipulateur ('+(pris?'pris':'PAS PRIS')+') : '+piles());
    asmRedo();asmRedo();att(ok(Lo().fr.o,[30,0,0])&&piles()==='2 à annuler, 0 à rétablir','13e : Ctrl+Y deux fois : les deux déplacements reviennent (X = '+Lo().fr.o[0]+', '+piles()+')');
    // un geste qui déplace vraiment reste une modification : il vide ce qu'on pouvait rétablir
    asmUndo();geste({T:[42,-17,0]});att(piles()==='2 à annuler, 0 à rétablir'&&ok(Lo().fr.o,[50,-20,0]),'13f : pièce vraiment déplacée : une étape de plus, plus rien à rétablir ('+piles()+')');
    asmMode='part';
    ({P,ATT});
  `;
  const r=await vm.runInContext('(async()=>{'+R.replace('({P,ATT});','return {P,ATT};')+'})()',ctx);
  r.P.forEach(s=>console.log('✓ '+s));r.ATT.forEach(s=>console.log('✗ '+s));
  console.log(r.ATT.length?'ÉCHEC':'OK');process.exit(r.ATT.length?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
