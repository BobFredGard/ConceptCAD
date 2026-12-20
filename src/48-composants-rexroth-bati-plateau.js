/* ---------- bâti en profilés : plateau (V1.18.0) ----------
   Fred, 20/12 : « une fonction "Plateau" pour dessiner un plateau automatique sur le dessus d'un bâti complet. Il faut
   juste pouvoir définir son épaisseur et si il déborde ou pas ».
   Réglages du bâti : p.pla (posé ou non), p.plaEp (épaisseur), p.plaDeb (débord tout autour, 0 = au ras du bâti).
   Il est recalculé avec le bâti : contour extérieur des profilés du dessus (rectangle, L, U…), ouvertures bouchées. */
const PLA_MAT={name:'Hêtre',rho:0.72};
const batEstPlateau=c=>!!(c&&c.doc&&c.doc.std&&/^PLATEAU\|/.test(c.doc.std.key||''));
function batPlaP(p){
  const n=(v,a,b,d)=>{const q=parseFloat(String(v).replace(',','.'));return isFinite(q)?Math.min(b,Math.max(a,q)):d;};
  p.pla=!!p.pla;p.plaEp=n(p.plaEp,1,300,30);p.plaDeb=n(p.plaDeb,0,1000,0);return p;
}
function plaAire(P){return Math.abs(P.reduce((s,a,i)=>{const b=P[(i+1)%P.length];return s+a[0]*b[1]-b[0]*a[1];},0))/2;}
function plaSpec(st){
  // pts : contour « x,y;x,y… » centré, vide pour un rectangle
  const ep=+st.ep,W=+st.W,H=+st.H,Q=String(st.pts||'').split(';').map(q=>q.split(',').map(Number)).filter(q=>q.length===2&&q.every(isFinite)),pts=Q.length>2?Q.map(q=>q.join(',')).join(';'):'';
  const P=pts?Q:[[-W/2,-H/2],[W/2,-H/2],[W/2,H/2],[-W/2,H/2]],kg=plaAire(P)*ep*PLA_MAT.rho/1e6,nom='Plateau '+stdF(W)+' × '+stdF(H)+' × '+stdF(ep)+(pts?', découpé':''),ops=[flxZ('Plateau',0,ep,[P])];
  return {key:'PLATEAU|'+W+'x'+H+'x'+ep+'|'+pts,norm:'à la découpe',desig:nom,name:nom,ref:'à la découpe',mat:PLA_MAT,mk:'bois-hetre',ops,view:flxView(ops),pla:{W,H,ep,P,pts,kg},
    info:'Hors tout '+stdF(W)+' × '+stdF(H)+' mm, épaisseur '+stdF(ep)+' · '+stdF(+kg.toFixed(1))+' kg en hêtre · fixation sur le bâti à prévoir'};
}
STD_CATS.push({k:'plateau',lab:'Plateaux',grp:'prof',fields:[
  {k:'W',lab:'Longueur (mm)',num:{min:20,max:20000,step:10},opts:()=>[['1000','1000']],def:()=>'1000'},
  {k:'H',lab:'Largeur (mm)',num:{min:20,max:20000,step:10},opts:()=>[['600','600']],def:()=>'600'},
  {k:'ep',lab:'Épaisseur (mm)',num:{min:1,max:300,step:1},opts:()=>[['30','30']],def:()=>'30'}],gen:plaSpec});
STD_IC_CAT.plateau='flxClo';
/* ── contour : réunion de rectangles alignés, ouvertures bouchées ── */
function plaGrille(R){ // [x0,y0,x1,y1] → cases pleines ; trous : une case vide était entourée
  const uni=L=>L.sort((a,b)=>a-b).filter((x,i,a)=>!i||x-a[i-1]>1e-6),X=uni(R.flatMap(r=>[r[0],r[2]])),Y=uni(R.flatMap(r=>[r[1],r[3]])),w=X.length+1,h=Y.length+1,A=new Uint8Array(w*h); // une case vide tout autour
  const at=(T,v)=>T.findIndex(x=>Math.abs(x-v)<=1e-6);
  R.forEach(r=>{const a=at(X,r[0]),b=at(X,r[2]),c=at(Y,r[1]),d=at(Y,r[3]);for(let j=c;j<d;j++)for(let i=a;i<b;i++)A[(j+1)*w+i+1]=1;});
  const S=[0];A[0]=2;
  while(S.length){const k=S.pop(),i=k%w,j=(k-i)/w;[[i-1,j],[i+1,j],[i,j-1],[i,j+1]].forEach(([a,b])=>{if(a<0||b<0||a>=w||b>=h)return;const q=b*w+a;if(!A[q]){A[q]=2;S.push(q);}});}
  return {X,Y,trous:A.some(v=>!v),plein:(i,j)=>i>=0&&j>=0&&i<X.length-1&&j<Y.length-1&&A[(j+1)*w+i+1]!==2};
}
function plaBandes(G){ // cases pleines → rectangles, une bande par ligne de cases
  const out=[];for(let j=0;j<G.Y.length-1;j++)for(let i=0;i<G.X.length-1;i++)if(G.plein(i,j)){const a=i;while(G.plein(i+1,j))i++;out.push([G.X[a],G.Y[j],G.X[i+1],G.Y[j+1]]);}
  return out;
}
function plaTours(G){ // contours extérieurs, sens direct ; un par morceau
  const E=new Map(),add=(a,b,c,d)=>{const k=a+','+b;if(!E.has(k))E.set(k,[]);E.get(k).push([c,d]);},out=[];
  for(let j=0;j<G.Y.length-1;j++)for(let i=0;i<G.X.length-1;i++){if(!G.plein(i,j))continue;
    if(!G.plein(i,j-1))add(i,j,i+1,j);if(!G.plein(i+1,j))add(i+1,j,i+1,j+1);if(!G.plein(i,j+1))add(i+1,j+1,i,j+1);if(!G.plein(i-1,j))add(i,j+1,i,j);}
  while(E.size){
    const k0=E.keys().next().value,P=[];let c=k0.split(',').map(Number),d=null;
    do{
      const k=c.join(','),L=E.get(k);let n=0;
      if(L.length>1&&d)n=L.findIndex(q=>d[0]*(q[1]-c[1])-d[1]*(q[0]-c[0])>0); // deux morceaux qui se touchent par un coin : on tourne à gauche, chacun garde le sien
      const q=L.splice(Math.max(0,n),1)[0];if(!L.length)E.delete(k);
      const e=[Math.sign(q[0]-c[0]),Math.sign(q[1]-c[1])];if(!d||e[0]!==d[0]||e[1]!==d[1])P.push([G.X[c[0]],G.Y[c[1]]]);
      c=q;d=e;
    }while(c.join(',')!==k0);
    const n=P.length,a=P[n-1],b=P[0],s=P[1];if(Math.abs((b[0]-a[0])*(s[1]-b[1])-(b[1]-a[1])*(s[0]-b[0]))<1e-9)P.shift(); // départ au milieu d'un côté
    out.push(P);
  }
  return out;
}
function plaEnveloppe(L,deb){ // profilés du dessus de biais entre eux : contour convexe, agrandi du débord
  const C=L.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
  const half=T=>{const H=[];T.forEach(q=>{while(H.length>1&&cr(H[H.length-2],H[H.length-1],q)<=1e-3)H.pop();H.push(q);});H.pop();return H;};
  const P=half(C).concat(half(C.reverse())),N=P.map((a,i)=>{const b=P[(i+1)%P.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return [(b[1]-a[1])/l,(a[0]-b[0])/l];});
  return P.map((q,i)=>{const m=N[(i+P.length-1)%P.length],n=N[i],k=deb/(1+m[0]*n[0]+m[1]*n[1]);return [q[0]+(m[0]+n[0])*k,q[1]+(m[1]+n[1])*k];});
}
function batPlateau(mem,parts,p,warns){
  // pose le plateau sur les traverses les plus hautes ; les caches qu'il recouvre sont retirés
  const V=asmV,haut=s=>s.box.c[2]+s.box.ax.reduce((t,a,i)=>t+Math.abs(a[2])*s.box.h[i],0),say=t=>warns.push({lvl:'warn',txt:t}),M=mem.filter(s=>!s.porte),T=M.filter(s=>s.role==='traverse');
  if(!T.length){say('Plateau non posé : aucune traverse horizontale en haut du bâti.');return;}
  const Z=Math.max(...T.map(haut)),L=M.filter(s=>s.role!=='renfort'&&Math.abs(haut(s)-Z)<0.1),lg=L.filter(s=>s.role==='traverse').sort((a,b)=>b.l0-a.l0)[0].d;
  let u=[lg[0],lg[1],0];if(Math.abs(u[1])>Math.abs(u[0])+1e-9)u=[u[1],-u[0],0];if(u[0]<0)u=V.mul(u,-1);u=V.mul(u,1/Math.hypot(u[0],u[1]));
  const v=[-u[1],u[0],0],uv=q=>[V.dot(q,u),V.dot(q,v)],droit=L.every(s=>s.role==='montant'?Math.abs(V.dot(s.x,u))<1e-6||Math.abs(V.dot(s.x,v))<1e-6:Math.abs(V.dot(s.d,u))<1e-6||Math.abs(V.dot(s.d,v))<1e-6);
  const coins=s=>{const {c,ax,h}=s.box,[a,b]=[0,1,2].filter(i=>Math.abs(ax[i][2])<0.5);return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>uv(V.add(c,V.add(V.mul(ax[a],i*h[a]),V.mul(ax[b],j*h[b])))));};
  let C;
  if(droit){
    let R=L.map(s=>{const Q=coins(s),X=Q.map(q=>q[0]),Y=Q.map(q=>q[1]);return [Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)];});
    // montants plus larges que les traverses : le bord va tout droit, au plus loin des deux
    const pas=Math.max(PRF_SERIES[p.serie].R,...L.map(s=>Math.max(s.W,s.H)/2))+0.1;
    [[0,1],[1,1],[2,-1],[3,-1]].forEach(([k,g])=>{const S=[...new Set(R.map(r=>r[k]))].sort((a,b)=>g*(a-b)),to=new Map();let a=null;S.forEach(x=>{if(a===null||g*(x-a)>pas)a=x;to.set(x,a);});R=R.map(r=>{r=r.slice();r[k]=to.get(r[k]);return r;});});
    let G=plaGrille(R);
    if(!G.trous)G=plaGrille([[Math.min(...R.map(r=>r[0])),Math.min(...R.map(r=>r[1])),Math.max(...R.map(r=>r[2])),Math.max(...R.map(r=>r[3]))]]); // dessus ouvert (deux traverses, un U) : rectangle hors tout
    const d=p.plaDeb;if(d)G=plaGrille(plaBandes(G).map(r=>[r[0]-d,r[1]-d,r[2]+d,r[3]+d]));
    C=plaTours(G);
  }else{C=[plaEnveloppe(L.flatMap(coins),p.plaDeb)];warns.push({lvl:'ok',txt:'Dessus du bâti en biais : le plateau suit son contour extérieur, sans creux.'});}
  const r2=x=>Math.round(x*100)/100||0,dans=(P,q)=>P.reduce((s,a,i)=>{const b=P[(i+1)%P.length];return (a[1]>q[1])!==(b[1]>q[1])&&q[0]<(b[0]-a[0])*(q[1]-a[1])/(b[1]-a[1])+a[0]?!s:s;},false);
  let perce=false;
  C.forEach(P=>{
    const X=P.map(q=>q[0]),Y=P.map(q=>q[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y),W=r2(x1-x0),H=r2(y1-y0),cx=(x0+x1)/2,cy=(y0+y1)/2,Q=P.map(q=>[r2(q[0]-cx),r2(q[1]-cy)]);
    const rect=P.length===4&&Math.abs(plaAire(P)-(x1-x0)*(y1-y0))<1;
    const sp=stdSpec('plateau',{ep:String(p.plaEp),W:String(W),H:String(H),pts:rect?'':Q.map(q=>q.join(',')).join(';')}),o=V.add(V.add(V.mul(u,cx),V.mul(v,cy)),[0,0,Z]);
    perce=perce||M.some(s=>haut(s)>Z+0.1&&[s.a,s.b].some(q=>dans(P,uv(q))));
    for(let i=parts.length-1;i>=0;i--){const q=parts[i];if(q.k==='cap'&&q.fr.z[2]>0.99&&Math.abs(q.fr.o[2]-Z)<0.1&&dans(P,uv(q.fr.o)))parts.splice(i,1);}
    if(parts.some(q=>(q.k==='hinge'||q.k==='handle'||q.k==='lock')&&q.fr.o[2]>Z-0.1&&dans(P,uv(q.fr.o))))say('Une porte s’ouvre par le dessus du bâti : le plateau la recouvre.');
    parts.push({k:'plateau',sp,fr:{o,x:u,y:v,z:[0,0,1]},no:0});
  });
  if(perce)say('Des profilés montent plus haut que le plateau : il faut l’entailler autour d’eux.');
}
/* ── réglages : les mêmes dans la fenêtre « Plateau », la fenêtre « Bâti » et le panneau de droite ──
   F : {sel(k, texte, choix, valeur, fn), num(k, texte, valeur, min, max, fn)} ; met(réglages changés) */
function plaChamps(F,p,met){
  F.num('plaEp','Épaisseur (mm)',p.plaEp,1,300,v=>met({plaEp:v}));
  F.sel('plaBord','Bord du plateau',[['','Au ras du bâti, sans débord'],['1','Déborde tout autour']],p.plaDeb>0?'1':'',v=>met({plaDeb:v?20:0}));
  if(p.plaDeb>0)F.num('plaDeb','Débord de chaque côté (mm)',p.plaDeb,0,1000,v=>met({plaDeb:v}));
}
function plaPanneau(p,R,Note,Btns){ // panneau de droite, plateau choisi dans l'arbre ou dans la vue
  const B=batP(R.c.doc.bati.p),row=(k,t,e)=>{const d=document.createElement('div');d.className='skrow';const l=document.createElement('label');l.textContent=t;l.style.flex='1';e.dataset.k=k;e.style.flex='2';e.style.minWidth='0';d.appendChild(l);d.appendChild(e);p.appendChild(d);};
  plaChamps({
    sel:(k,t,op,v,fn)=>{const s=document.createElement('select');op.forEach(([a,b])=>{const e=document.createElement('option');e.value=a;e.textContent=b;e.selected=a===v;s.appendChild(e);});s.onchange=()=>fn(s.value);row(k,t,s);},
    num:(k,t,v,a,b,fn)=>{const i=document.createElement('input');i.type='number';i.min=a;i.max=b;i.step=1;i.value=v;i.onchange=()=>fn(i.value);row(k,t,i);}
  },B,q=>batChange(R,x=>Object.assign(x,q)));
  Btns([['↑ Voir le bâti',()=>{if(asm.path.length)asmShow(asm.path.slice(0,-1),'asm',asm.path[asm.path.length-1]);}],['🗑 Retirer',()=>asmAskDelete(asmSelId),'danger']]);
  Note('Il suit le bâti : si vous le redimensionnez, le plateau suit.');
}
function batPlaDlg(c1){ // commande « Plateau » ; c1 : bâti à prendre
  let w=document.getElementById('stdDlg');if(w){const was=w.dataset.grp;w.remove();if(was==='pla'&&!c1)return;}
  if(typeof skEdit!=='undefined'&&skEdit){try{faceEl.textContent='Fermez d’abord l’esquisse.';}catch(e){}return;}
  stdCss();const owner=batOwner();if(!owner)return;
  const L=batList(owner);
  if(!L.length){batDlg();const m=document.querySelector('#stdDlg .stdFoot span');if(m)m.textContent='Créez d’abord le bâti, puis « Plateau ».';return;}
  if(asmMode!=='asm')asmEnter();
  const so=asmOcc(asmSelId);let c=L.find(x=>x===c1)||L.find(x=>so&&x.id===so.comp)||L.find(x=>batUi&&x.id===batUi.cid)||L[0],p=null,msg='';
  const prend=x=>{c=x;p=batP(c.doc.bati.p);msg=p.pla?'Changez ses réglages, puis « Mettre à jour ».':'Le plateau couvre tout le dessus du bâti.';};prend(c);
  w=document.createElement('div');w.id='stdDlg';w.dataset.grp='pla';w.style.cssText='width:330px;left:auto;right:16px;top:150px';
  w.innerHTML='<div class="stdHead"><b>Plateau</b><button title="Fermer (Échap)">✕</button></div><div class="stdInfo plaMsg" role="status" style="padding:10px 14px 0"></div>'+
    '<div class="stdBody" style="border-top:0"><div class="stdForm"></div></div><div class="stdFoot"><button data-b="sup">🗑 Retirer</button><button class="primary" data-b="go"></button><button data-b="x">Fermer</button></div>';
  const q=x=>w.querySelector(x),form=q('.stdForm'),btn=k=>q('[data-b='+k+']'),close=()=>w.remove();q('.stdHead button').onclick=close;btn('x').onclick=close;
  const draw=()=>{
    const act=form.contains(document.activeElement)?document.activeElement.dataset.k:null;form.innerHTML='';
    const row=(k,t,e)=>{const l=document.createElement('label');l.textContent=t;e.dataset.k=k;l.appendChild(e);form.appendChild(l);};
    const F={sel:(k,t,op,v,fn)=>{const s=document.createElement('select');op.forEach(([a,b])=>{const e=document.createElement('option');e.value=a;e.textContent=b;e.selected=a===v;s.appendChild(e);});s.onchange=()=>fn(s.value);row(k,t,s);},
      num:(k,t,v,a,b,fn)=>{const i=document.createElement('input');i.type='number';i.min=a;i.max=b;i.step=1;i.value=v;i.onchange=()=>fn(i.value);row(k,t,i);}};
    const B=batList(owner);if(B.length>1)F.sel('cid','Bâti',B.map(x=>[x.id,x.name]),c.id,v=>{prend(asmComp(v));draw();});
    plaChamps(F,p,o=>{p=batP(Object.assign({},p,o));draw();});
    const la=!!c.doc.bati.p.pla;btn('sup').style.display=la?'':'none';btn('go').textContent=la?'✔ Mettre à jour':'✔ Poser le plateau';q('.plaMsg').textContent=msg;
    if(act){const e=form.querySelector('[data-k="'+act+'"]');if(e)e.focus();}
  };
  const pose=oui=>{
    const x=asmComp(c.id);if(!x||batList(owner).indexOf(x)<0){close();return;}c=x; // Ctrl+Z entre-temps
    let r=null;try{r=batRefaire(owner,c,Object.assign(batP(c.doc.bati.p),{pla:oui,plaEp:p.plaEp,plaDeb:p.plaDeb}));}catch(e){msg='Impossible : '+(e.message||e);draw();return;}
    if(!r){msg='Rien à poser.';draw();return;}
    const q=r.calc.parts.filter(x=>x.k==='plateau'),a=r.calc.warns.filter(x=>x.lvl!=='ok'&&/plateau/i.test(x.txt));
    const bo=owner.occ.find(o=>o.comp===c.id);if(bo)asmSelId=bo.id;
    asmNotify();p=batP(c.doc.bati.p);msg=oui?(q.length?'✓ '+q.map(x=>x.sp.name).join(' ; ')+'.':'')+(a.length?' ⚠ '+a[0].txt:''):'✓ Plateau retiré.';draw();try{faceEl.textContent=msg+' Ctrl+Z pour annuler.';}catch(e){}
    if(e3m()&&!a.length){close();mfmSheetClose();mfmFit();} // téléphone : place au résultat
  };
  btn('go').onclick=()=>pose(true);btn('sup').onclick=()=>pose(false);
  const hd=q('.stdHead');
  hd.onmousedown=e=>{
    if(e.target.tagName==='BUTTON')return;const r=w.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;
    const mv=ev=>{w.style.right='auto';w.style.left=Math.max(0,ev.clientX-dx)+'px';w.style.top=Math.max(0,ev.clientY-dy)+'px';},up=()=>{document.removeEventListener('mousemove',mv);document.removeEventListener('mouseup',up);};
    document.addEventListener('mousemove',mv);document.addEventListener('mouseup',up);e.preventDefault();
  };
  w.addEventListener('keydown',e=>{if(e.key==='Escape')close();e.stopPropagation();});
  document.body.appendChild(w);draw();
}
