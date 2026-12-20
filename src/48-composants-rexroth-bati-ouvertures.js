/* ---------- bâti en profilés : commande « Portes » (V1.16.0) ----------
   Fred, 20/12 : « un icône "Portes" qui placerait automatiquement des portes dans la zone indiquée à la souris ».
   Les ouvertures du bâti se dessinent dans la vue ; un clic dans l'une y pose la porte (ou la vitre) réglée dans la
   fenêtre, un clic sur une ouverture équipée la reprend. Calcul : 48-composants-rexroth-bati-vitres. */
let batOuv=null; // commande ouverte : {owner, cid, p, b, sel, ks, tout, hov, L, cle, dirty, draw} ; ks : porte tracée dans l'esquisse 3D, reprise
function batOuvSuit(owner,B){return B.p.src==='box'?[]:B.sk?Object.keys(B.sk):batSketches(owner).map(x=>x.sk.id);} // esquisses du bâti, et elles seules
function batOuvComp(){const s=batOuv,c=s&&s.cid&&asm&&asmComp(s.cid);return c&&c.doc.bati&&batList(s.owner).indexOf(c)>=0?c:null;}
function batOuvListe(){
  // ouvertures du bâti choisi, relues seulement s'il a changé
  const s=batOuv,c=batOuvComp();if(!c)return [];
  const B=c.doc.bati,segs=batSegs(s.owner,B.p,B.p.src==='box'?null:batOuvSuit(s.owner,B)),k=JSON.stringify([B.p,segs]);
  if(s.cle!==k){s.cle=k;const r=batBaies(segs,Object.assign({},B.p,{baies:B.p.baies.map(b=>Object.assign({},b))}),[]);s.L=r.O.length?r.O:batOuvCadre(segs,B.p);s.hov=null;s.L.forEach(O=>{const h=O.i==null?batHDans(segs,O,PRF_SERIES[B.p.serie].R):[];if(h.length&&h[0][3])O.ks=h.map(x=>x[3].k);});if(!s.dirty)s.p=batP(B.p);if(s.sel!=null&&!s.p.baies[s.sel])s.sel=null;}
  return s.L;
}
function batOuvFr(c){const o=batOuv.owner.occ.find(q=>q.comp===c.id);return o?o.fr:asmFr0();}
function batOuvSous(e){
  // ouverture sous le curseur, la plus proche de l'œil
  const c=batOuvComp();if(!c)return null;
  const L=batOuvListe(),I=asmInverse(batOuvFr(c)),R=asmRay(e),V=asmV,o=asmApply(I,[R.origin.x,R.origin.y,R.origin.z]),d=asmRot(I,[R.direction.x,R.direction.y,R.direction.z]);
  let best=null,bt=1e18;
  L.forEach(O=>{const k=V.dot(d,O.n);if(Math.abs(k)<1e-6)return;const t=V.dot(V.sub(O.c,o),O.n)/k;if(t<=0||t>=bt)return;
    const q=batOuvLoc(O,V.add(o,V.mul(d,t)));if(q[0]>O.x[0]&&q[0]<O.x[1]&&q[1]>O.y[0]&&q[1]<O.y[1]){best=O;bt=t;}});
  return best;
}
function batOuvMarques(){
  // contour de chaque ouverture ; pleine si survolée ou choisie
  const S=asmSceneGet(),old=S.getObjectByName('batOuv');if(old){asmClear(old);S.remove(old);}
  const c=batOuvComp();if(!c||asmMode!=='asm')return;
  const G=new THREE.Group();G.name='batOuv';G.matrixAutoUpdate=false;G.matrix.copy(asmMat4(batOuvFr(c)));
  batOuvListe().forEach(O=>{
    const on=O===batOuv.hov,pris=O.i!=null||!!O.ks,sel=O.i!=null?O.i===batOuv.sel:!!(O.ks&&batOuv.ks&&O.ks.some(k=>batOuv.ks.indexOf(k)>=0)),P=[[0,0],[1,0],[1,1],[0,1]].map(([a,b])=>new THREE.Vector3(...batOuvPt(O,O.x[a],O.y[b]))),col=sel?0xff9f0a:pris?0x30d158:0x0a84ff,g=new THREE.BufferGeometry().setFromPoints(P);
    const l=new THREE.LineLoop(g,new THREE.LineBasicMaterial({color:col,transparent:true,opacity:on||sel?1:0.75,depthTest:false}));l.renderOrder=995;l.raycast=()=>{};G.add(l);
    if(on||sel){const f=new THREE.BufferGeometry().setFromPoints(P);f.setIndex([0,1,2,0,2,3]);const m=new THREE.Mesh(f,new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:on?0.35:0.06,side:THREE.DoubleSide,depthTest:false,depthWrite:false}));m.renderOrder=994;m.raycast=()=>{};G.add(m);}
  });
  S.add(G);G.updateMatrixWorld(true);
}
function batOuvSurvol(e){ // → true si la commande est ouverte
  if(!batOuv||asmMode!=='asm')return false;
  if(e.buttons)return true;
  const O=batOuvSous(e);if(O!==batOuv.hov){batOuv.hov=O;batOuvMarques();}
  renderer.domElement.style.cursor=O?'pointer':'';return true;
}
function batOuvFin(){
  if(!batOuv)return;batOuv=null;renderer.domElement.style.cursor='';
  if(asmScene){const G=asmScene.getObjectByName('batOuv');if(G){asmClear(G);asmScene.remove(G);}}
}
function batOuvPose(p,i){
  // refait le bâti avec les réglages p ; i : ouverture qu'on vient d'équiper, refusée si rien ne peut y être posé → message
  const s=batOuv,c=batOuvComp(),B=c.doc.bati,suit=batOuvSuit(s.owner,B);
  const t=batCalc(batSegs(s.owner,batP(p),B.p.src==='box'?null:suit),p);
  if(i!=null&&t.ko.indexOf(i)>=0){const w=t.warns.filter(x=>x.lvl!=='ok').map(x=>x.txt);return {ko:w[0]||'Rien ne peut être posé dans cette ouverture.'};}
  const r=batRefaire(s.owner,c,p);if(!r)return {ko:'Rien à poser.'};
  s.dirty=false;s.cle='';asmNotify();return {r};
}
function batOuvPrend(i,ks){ // reprend une ouverture équipée : i, ou ks pour une porte tracée dans l'esquisse 3D
  const s=batOuv,p=s.p=batP(batOuvComp().doc.bati.p);s.sel=i;s.ks=ks||null;s.tout=false;s.dirty=false;
  if(i!=null){const b=p.baies[i];s.b={type:b.type,larg:b.larg,vit:b.vit,o:Object.assign({},b.o)};}
  else{const o=p.po[ks[0]]||{};s.b={type:'',larg:'',vit:o.vit===undefined?p.vport:o.vit,o:batOptN(o)};}
}
function batOuvClic(e){ // → true si le clic est pour la commande
  const s=batOuv;if(!s||asmMode!=='asm')return false;
  const O=batOuvSous(e);s.hov=null;
  if(!O){s.msg='Cliquez dans une ouverture du bâti (contours bleus).';s.draw();return true;}
  if(O.i!=null||O.ks){batOuvPrend(O.i!=null?O.i:null,O.ks);s.msg='Ouverture reprise : changez ses réglages puis « Mettre à jour ».'+(O.ks?' Cette porte est tracée dans l’esquisse 3D : c’est là qu’elle se déplace ou s’efface.':'');s.draw();return true;}
  if(s.ks||!s.b.type){s.ks=null;s.b.type='g';}
  const p=batP(s.p);p.baies.push(batBaieIci(O,{type:s.b.type,larg:s.b.larg,vit:s.b.vit,o:Object.assign({},s.b.o),id:0}));
  const i=p.baies.length-1,q=batOuvPose(p,i);
  if(q.ko)s.msg='⚠ '+q.ko;else{batOuvPrend(i);s.msg='✓ Posé. Cliquez une autre ouverture, ou changez les réglages de celle-ci.';}
  s.draw();return true;
}
/* réglages communs à toutes les portes et vitres du bâti ; F : {p, set, sel, num, note, lab} de la fenêtre */
function batFormPortes(F,o){
  const {p,set,sel,lab}=F,flx=batFlx(p.serie),R=PRF_SERIES[p.serie].R;
  if(o.porte){
    sel('porte','Profilé des portes',batProfs(p.serie).filter(r=>Math.abs(r[2]-R)<0.1&&Math.abs(r[3]-R)<0.1).map(r=>[r[0],r[0]+' — '+stdF(r[5])+' kg/m']),p.porte);
    sel('peq','Équerres des portes',batPeqL(p.serie),p.peq);
    if(batChTypes(p.serie).length>1)sel('charn','Charnières',batChTypes(p.serie).map(k=>[k,REX_HNG[k].lab]),p.charn);
    sel('nch','Charnières par porte',[['','Automatique (3 au-delà de 1850 mm)'],['2','2'],['3','3'],['4','4']],String(p.nch));
    if(!flx)sel('ferm','Fermeture',[['','Sans']].concat(batFmTypes(p.serie).map(k=>[k,REX_LCK[k].lab+' — jeu '+stdF(BAT_FM[k].jeu)])),p.ferm);
    const e=document.createElement('input');e.type='number';e.min=0;e.max=50;e.step=0.5;e.value=p.ecart;e.placeholder=stdF(batFermJeu(p));e.dataset.k='ecart';e.onchange=()=>set('ecart',e.value);
    lab('Écartement côté fermeture, ou entre deux vantaux (mm ; vide = '+(p.ferm?'celui de la fermeture':'celui des charnières')+')').appendChild(e);
    sel('poig','Poignée',[['','Sans']].concat(batPgTypes(p.serie).map(k=>[k,flx?flxRow(k)[3]+' ('+k+')':REX_HDL[k].lab])),p.poig);
    sel('cote','Charnières et poignées',[['','À l’extérieur du bâti'],['in','À l’intérieur']],p.cote);
  }
  if(o.trace){
    sel('cale','Contour que j’ai tracé',[['cadre','Ajusté au cadre, avec les bons jeux'],['dessin','Gardé comme dessiné, sauf côté charnières']],p.cale);
    sel('vport','Vitre des portes tracées',[['','Sans'],['1','Avec, dans les rainures']],p.vport?'1':'',v=>set('vport',!!v));
  }
  if(o.vitre){
    sel('vmat','Matière des vitres',Object.keys(VIT_M).map(k=>[k,VIT_M[k][0]]),p.vmat);
    sel('vep','Épaisseur des vitres (mm)',Object.keys(vitT(p.serie)).map(k=>[k,k+' — profil de bordure '+(flx?vitT(p.serie)[k][0]:prfRef(vitT(p.serie)[k][0]))]),p.vep);
    if(p.eq!=='non'||p.peq!=='non')F.num('vjeu','Jeu des découpes autour des équerres (mm)',50,0.5);
  }
}
function batOuvDlg(R){ // R (batRef) : porte ou vitre à reprendre tout de suite
  let w=document.getElementById('stdDlg');if(w){const was=w.dataset.grp;w.remove();if(was==='ouv'&&!R)return;}
  if(typeof skEdit!=='undefined'&&skEdit){try{faceEl.textContent='Fermez d’abord l’esquisse.';}catch(e){}return;}
  stdCss();const owner=batOwner();if(!owner)return;
  const L0=batList(owner);
  if(!L0.length){batDlg();const m=document.querySelector('#stdDlg .stdFoot span');if(m)m.textContent='Créez d’abord le bâti, puis « Portes ».';return;}
  if(asmMode!=='asm')asmEnter();
  const c0=(R&&L0.find(c=>c===R.c))||L0.find(c=>batUi&&c.id===batUi.cid)||L0[0];
  batOuv={owner,cid:c0.id,p:batP(c0.doc.bati.p),b:{type:'g',larg:'',vit:false,o:{}},sel:null,ks:null,tout:true,hov:null,L:[],cle:'',dirty:false,msg:'Cliquez dans une ouverture du bâti (contours bleus).'};
  const s=batOuv;
  if(R){const i=s.p.baies.findIndex(b=>R.ks.indexOf('b'+b.id)>=0);if(i>=0||R.tr){batOuvPrend(i>=0?i:null,i>=0?null:R.ks);s.msg='Changez ses réglages puis « Mettre à jour ».';}}
  w=document.createElement('div');w.id='stdDlg';w.dataset.grp='ouv';w.style.cssText='width:330px;left:auto;right:16px;top:150px';
  w.innerHTML='<div class="stdHead"><b>Portes et vitres</b><button title="Fermer (Échap)">✕</button></div><div class="stdInfo ouvMsg" role="status" style="padding:10px 14px 0"></div>'+
    '<div class="stdBody" style="border-top:0"><div class="stdForm" style="max-height:min(52vh,480px);overflow:auto;padding-right:4px"></div></div>'+
    '<div class="stdFoot"><button data-b="sup">🗑 Retirer</button><button class="primary" data-b="go">✔ Mettre à jour</button><button data-b="x">Fermer</button></div>';
  const q=x=>w.querySelector(x),form=q('.stdForm'),btn=k=>q('[data-b='+k+']');
  const close=()=>w.remove();q('.stdHead button').onclick=close;btn('x').onclick=close;
  new MutationObserver((m,o)=>{if(!w.isConnected){o.disconnect();if(batOuv===s)batOuvFin();}}).observe(document.body,{childList:true}); // fermée par une autre fenêtre : la commande s'arrête aussi
  s.draw=()=>{
    if(!batOuvComp()){const l=batList(s.owner)[0];if(!l){close();return;}s.cid=l.id;s.sel=s.ks=null;s.dirty=false;s.cle='';}
    batOuvListe();const p=s.p=batP(s.p),b=s.b,pris=s.sel!=null||!!s.ks,q0=s.tout?p:batAvec(p,b.o),act=form.contains(document.activeElement)?document.activeElement.dataset.k:null,top=form.scrollTop;
    form.innerHTML='';
    const lab=t=>{const l=document.createElement('label');l.textContent=t;form.appendChild(l);return l;};
    const set=(k,v)=>{if(s.tout){batOptTout(p,{[k]:v});delete b.o[k];s.dirty=true;}else{b.o[k]=v;b.o[k]=batAvec(p,b.o)[k];if(pris)s.dirty=true;}s.draw();},setB=(k,v)=>{b[k]=v;if(pris)s.dirty=true;s.draw();};
    const sel=(k,t,op,v,fn)=>{const e=document.createElement('select');e.dataset.k=k;op.forEach(([a,x])=>{const o=document.createElement('option');o.value=a;o.textContent=x;if(a===v)o.selected=true;e.appendChild(o);});e.onchange=()=>fn?fn(e.value):set(k,e.value);lab(t).appendChild(e);};
    const num=(k,t,max,step,v,fn)=>{const e=document.createElement('input');e.type='number';e.min=0;e.max=max;e.step=step;e.value=v!==undefined?v:q0[k];e.dataset.k=k;e.onchange=()=>fn?fn(e.value):set(k,e.value);lab(t).appendChild(e);return e;};
    const note=t=>{const d=document.createElement('div');d.className='stdInfo';d.textContent=t;form.appendChild(d);};
    const batis=batList(s.owner);
    if(batis.length>1)sel('cid','Bâti',batis.map(x=>[x.id,x.name]),s.cid,v=>{s.cid=v;s.sel=s.ks=null;s.b={type:'g',larg:'',vit:false,o:{}};s.tout=true;s.dirty=false;s.cle='';s.draw();});
    if(!s.ks)sel('type',s.sel!=null?'Dans l’ouverture choisie':'À poser dans l’ouverture',Object.keys(BAIE_T).sort((a,c)=>'gd2f'.indexOf(a[0])-'gd2f'.indexOf(c[0])).map(k=>[k,BAIE_T[k]]),b.type,v=>setB('type',v));
    if(b.type==='2'){
      const inegal=b.larg!=='';
      sel('sym','Largeurs',[['1','Égales'],['','Différentes']],inegal?'':'1',v=>{const O=s.L.find(o=>s.sel!=null&&o.i===s.sel);setB('larg',v?'':Math.round((O?O.x[1]-O.x[0]:1000)/3));});
      if(inegal)num('larg','Largeur de la porte de gauche, vue de l’extérieur (mm)',20000,1,b.larg,v=>setB('larg',v===''?'':Math.max(0,+v)));
    }
    if(b.type!=='fixe')sel('vit','Vitre dans la porte',[['','Sans'],['1','Avec, dans les rainures']],b.vit?'1':'',v=>setB('vit',!!v));
    const pt=b.type!=='fixe'||(s.tout&&p.baies.some(x=>x.type!=='fixe')),vt=b.type==='fixe'||b.vit||(s.tout&&p.baies.some(x=>x.vit));
    sel('tout','Les réglages suivants valent pour',[['',b.type==='fixe'?'Cette vitre seulement':b.type==='2'||(s.ks&&s.ks.length>1)?'Ces deux portes seulement':'Cette porte seulement'],['1','Tout le bâti']],s.tout?'1':'',v=>{s.tout=!!v;s.draw();});
    if(!s.tout&&Object.keys(b.o).length){const r=document.createElement('button');r.dataset.b='raz';r.textContent='↩ Reprendre les réglages du bâti';r.onclick=()=>{b.o={};if(pris)s.dirty=true;s.draw();};form.appendChild(r);}
    batFormPortes({p:q0,set,sel,num,note,lab},{porte:pt,vitre:vt});
    if(act){const e=form.querySelector('[data-k="'+act+'"]');if(e)e.focus();}
    form.scrollTop=top;q('.ouvMsg').textContent=s.msg;
    btn('sup').style.display=s.sel!=null?'':'none';btn('go').style.display=p.baies.length||s.ks?'':'none';btn('go').disabled=!s.dirty;
    batOuvMarques();
  };
  const suite=(r,t)=>{const w=r.ko?[]:r.r.calc.warns.filter(x=>x.lvl!=='ok');s.msg=r.ko?'⚠ '+r.ko:t+(w.length?' ⚠ '+w[0].txt:'');s.draw();};
  btn('go').onclick=()=>{const p=batP(s.p);if(s.sel!=null)Object.assign(p.baies[s.sel],{type:s.b.type,larg:s.b.larg,vit:s.b.vit,o:Object.assign({},s.b.o)});else if(s.ks)s.ks.forEach(k=>{p.po[k]=Object.assign({},s.b.o,{vit:s.b.vit});});suite(batOuvPose(p,s.sel),'✓ Mis à jour.');};
  btn('sup').onclick=()=>{const p=batP(batOuvComp().doc.bati.p);p.baies.splice(s.sel,1);s.sel=null;s.tout=true;s.b.o={};suite(batOuvPose(p,null),'✓ Retiré.');};
  const hd=q('.stdHead');
  hd.onmousedown=e=>{
    if(e.target.tagName==='BUTTON')return;const r=w.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;
    const mv=ev=>{w.style.right='auto';w.style.left=Math.max(0,ev.clientX-dx)+'px';w.style.top=Math.max(0,ev.clientY-dy)+'px';},up=()=>{document.removeEventListener('mousemove',mv);document.removeEventListener('mouseup',up);};
    document.addEventListener('mousemove',mv);document.addEventListener('mouseup',up);e.preventDefault();
  };
  w.addEventListener('keydown',e=>{if(e.key==='Escape')close();e.stopPropagation();});
  document.body.appendChild(w);s.draw();
  if(e3m()){ // téléphone : le bâti tient dans la moitié d'écran que la fenêtre laisse libre
    mfmSheetClose();mfmFit();
    const H=renderer.domElement.clientHeight||1,W=renderer.domElement.clientWidth||1,h=w.offsetHeight,tv=Math.tan((camera.fov||50)*Math.PI/360),sn=x=>Math.sin(Math.atan(tv*x));
    const d=camera.position.clone().sub(controls.target).multiplyScalar(Math.max(1,Math.min(sn(Math.max(0.4,(H-110)/H)),sn(W/H))/sn(Math.max(0.2,(H-h-50)/H)))); // mfmFit, pour la hauteur libre
    const up=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion).multiplyScalar(-h/H*d.length()*tv);
    controls.target.add(up);camera.position.copy(controls.target).add(d);controls.update();
  }
}
