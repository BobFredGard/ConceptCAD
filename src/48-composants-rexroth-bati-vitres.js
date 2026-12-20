/* ---------- bâti en profilés : ouvertures, portes posées à la souris, vitres (V1.16.0) ----------
   Fred, 20/12 : « un icône "Portes" qui placerait automatiquement des portes dans la zone indiquée à la souris »,
   « choisir si elles sont symétriques ou de largeurs différentes et équipées de vitres aussi », « il faut que les
   vitres prennent en compte les découpes pour le passage de cornières », « Rexroth et Flexlink ».
   Ouverture : rectangle vide bordé de quatre lignes du squelette. Une ouverture équipée est gardée dans
   p.baies : {c, n, type, larg, vit}, c = son centre en fractions de l'encombrement du squelette (elle suit un
   bâti redimensionné), type g | d (charnières à gauche, à droite, vu de l'extérieur) | 2 (deux vantaux) |
   fixe (vitre seule). Elle devient une droite « Charnière » calculée : la suite est celle de batPortes. */
/* vitre logée dans la rainure, profil de bordure : trame → épaisseur → [référence, prise de chaque côté].
   Rexroth : MGE 15.0 p. 7-2 et 7-3 (L2 = L1 + deux prises). FlexLink : épaisseurs cotées, prise estimée d'après la rainure. */
const VIT_J={'6':{2:['3842555272',3.85],3:['3842555272',3.85],4:['3842555278',4.25]},'8':{3:['3842555274',7.2],4:['3842555274',7.2],5:['3842555274',7.2],6:['3842555274',7.2]},
  '10':{3:['3842555276',10.7],4:['3842555276',10.7],5:['3842555276',10.7],6:['3842555276',10.7],8:['3842555282',11]},
  XC:{5:['XCET 3 A',8.5],6:['XCET 3 A',8.5]},XF:{4:['XFET 3 A',6.3],5:['XFET 3 A',6.3]},XD:{3:['XDET 3 A',4.8]}};
const VIT_M={pmma:['Plexiglas (PMMA)','pmma',1.19],pc:['Polycarbonate','pmma',1.2],fume:['Polycarbonate fumé','pc-fume',1.2]};
function vitT(serie){return VIT_J[serie.split('-')[0]];}
function vitCoins(cut){ // « 55x55,12x40;;; » → par coin (bas gauche, bas droite, haut droite, haut gauche), rectangles [l,h] à retirer
  const C=String(cut||'').split(';').map(q=>q.split(',').map(r=>r.split('x').map(Number)).filter(r=>r.length===2&&r[0]>0&&r[1]>0));
  while(C.length<4)C.push([]);
  return C.slice(0,4).map(L=>L.filter((r,i)=>!L.some((s,j)=>j!==i&&s[0]>=r[0]&&s[1]>=r[1]&&(s[0]>r[0]||s[1]>r[1]||j<i))).sort((a,b)=>a[0]-b[0]));
}
function vitContour(W,H,cut){
  const C=vitCoins(cut),out=[];
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([x,y],i)=>{
    const L=C[i],at=(a,b)=>[x*(W/2-a),y*(H/2-b)];let P=[[0,0]];
    if(L.length){P=[[0,L[0][1]]];L.forEach((r,k)=>{P.push([r[0],r[1]]);P.push([r[0],L[k+1]?L[k+1][1]:0]);});} // du côté vertical vers le côté horizontal
    if(x*y<0)P.reverse();P.forEach(q=>out.push(at(q[0],q[1])));
  });
  return out;
}
function vitSpec(st){
  const T=vitT(st.serie),ep=T[st.ep]?+st.ep:+Object.keys(T)[0],M=VIT_M[st.mat]||VIT_M.pmma,W=+st.W,H=+st.H,[ref,e]=T[ep],C=vitCoins(st.cut),flx=batFlx(st.serie);
  let cut=C.map(L=>L.map(r=>r.join('x')).join(',')).join(';');const mx=k=>Math.max(...[[0,1],[3,2],[0,3],[1,2]].slice(k?2:0,k?4:2).map(p=>p.reduce((s,i)=>s+C[i].reduce((m,r)=>Math.max(m,r[k]),0),0)));
  if(mx(0)>W-10||mx(1)>H-10)cut=';;;'; // découpes plus grandes que la vitre
  const P=vitContour(W,H,cut),nb=C.filter(L=>L.length).length&&cut!==';;;'?C.filter(L=>L.length).length:0,ar=Math.abs(P.reduce((s,a,i)=>{const b=P[(i+1)%P.length];return s+a[0]*b[1]-b[0]*a[1];},0))/2;
  const R=flx?ref:prfRef(ref),kg=ar*ep*M[2]/1e6,tx=nb?', '+nb+' coin'+(nb>1?'s découpés':' découpé'):'',nom='Vitre '+M[0]+' '+stdF(W)+' × '+stdF(H)+' × '+ep+tx,ops=[flxZ('Vitre',-ep/2,ep/2,[P])];
  return {key:'PANNEAU|'+st.serie+'|'+(VIT_M[st.mat]?st.mat:'pmma')+'|'+W+'x'+H+'x'+ep+'|'+cut,norm:'à la découpe',desig:nom,name:nom,ref:'à la découpe',mat:{name:M[0],rho:M[2]},mk:M[1],ops,view:flxView(ops),
    vit:{W,H,ep,cut,coins:cut===';;;'?[[],[],[],[]]:C,ref:R,bord:2*(W+H)/1000,kg},
    info:'Découpe hors tout '+stdF(W)+' × '+stdF(H)+' mm, épaisseur '+ep+' · '+stdF(+kg.toFixed(2))+' kg · logée dans la rainure, prise de '+stdF(e)+' mm de chaque côté'+(flx?' (estimée d’après la rainure, absente du catalogue)':'')+
      ' · profil de bordure réf. '+R+' · à mettre en place pendant le montage du cadre'+(nb?' · '+vitTexte(cut):'')};
}
function vitTexte(cut){ // découpes en clair, pour la liste de coupe
  return vitCoins(cut).map((L,i)=>L.length?['bas gauche','bas droite','haut droite','haut gauche'][i]+' '+L.map(r=>stdF(r[0])+' × '+stdF(r[1])).join(' et '):'').filter(Boolean).join(', ');
}
STD_CATS.push({k:'vitre',lab:'Vitres',grp:'prof',fields:[
  {k:'serie',lab:'Rainure et trame',opts:()=>Object.keys(BAT_EQ).map(k=>[k,PRF_SERIES[k].lab]),def:()=>'10-45'},
  {k:'mat',lab:'Matière',opts:()=>Object.keys(VIT_M).map(k=>[k,VIT_M[k][0]]),def:()=>'pmma'},
  {k:'ep',lab:'Épaisseur (mm)',opts:st=>Object.keys(vitT(st.serie)).map(k=>[k,k]),def:st=>vitDef(st.serie)},
  {k:'W',lab:'Largeur hors tout (mm)',num:{min:20,max:6000,step:1},opts:()=>[['500','500']],def:()=>'500'},
  {k:'H',lab:'Hauteur hors tout (mm)',num:{min:20,max:6000,step:1},opts:()=>[['400','400']],def:()=>'400'}],gen:vitSpec});
STD_IC_CAT.vitre='flxClo';
function vitDef(serie){const k=Object.keys(vitT(serie));return k.indexOf('5')>=0?'5':k.indexOf('3')>=0?'3':k[0];}
/* ── réglages ── */
const BAIE_T={g:'Une porte, charnières à gauche',d:'Une porte, charnières à droite',2:'Deux portes',fixe:'Une vitre fixe, sans porte'};
function batVitP(p){
  const n=(v,a,b)=>{const q=parseFloat(String(v).replace(',','.'));return isFinite(q)?Math.min(b,Math.max(a,q)):'';},v3=a=>Array.isArray(a)&&a.length===3&&a.every(x=>isFinite(x)&&x!==null);
  p.vep=vitT(p.serie)[p.vep]?String(p.vep):vitDef(p.serie);if(!VIT_M[p.vmat])p.vmat='pmma';
  p.vjeu=n(p.vjeu,0,50);if(p.vjeu==='')p.vjeu=2;p.vport=!!p.vport;
  p.baies=(Array.isArray(p.baies)?p.baies:[]).filter(b=>b&&v3(b.c)&&v3(b.n)&&BAIE_T[b.type]).map(b=>({c:b.c.map(Number),n:b.n.map(Number),type:String(b.type),larg:b.type==='2'||b.type===2?n(b.larg,0,20000):'',vit:b.type==='fixe'||!!b.vit,o:batOptN(b.o),id:b.id>0?Math.round(b.id):0}));
  p.baies.forEach((b,i)=>{if(!b.id||p.baies.some((x,j)=>j<i&&x.id===b.id)){let k=1;while(p.baies.some(x=>x.id===k))k++;b.id=k;}}); // numéro stable : c'est lui que suit la porte dans l'assemblage
  const po=p.po&&typeof p.po==='object'&&!Array.isArray(p.po)?p.po:{};p.po={};Object.keys(po).forEach(k=>{const o=batOptN(po[k],true);if(Object.keys(o).length)p.po[k]=o;}); // portes tracées : réglages par droite « Charnière »
  return p;
}
/* ── ouvertures du squelette ── */
function batDehors(k,n){return Math.abs(k)>1?k<0:n[1]<-1e-6||(Math.abs(n[1])<1e-6&&n[0]+n[2]>0);} // k : milieu du bâti, depuis le plan ; cadre plat : vers l'avant (−Y)
function batOuvertures(S,n0){
  // S : lignes avec section (batSec) ; n0 : normale imposée (vantail) → [{c centre, u, v, n vers dehors, x:[], y:[] bords vus depuis c, side:[gauche, droite, bas, haut]}]
  const V=asmV,out=[],half=(m,v)=>Math.abs(V.dot(v,m.x))*m.W/2+Math.abs(V.dot(v,m.y))*m.H/2,dirs=[],eq=(a,b)=>Math.abs(a-b)<0.1;
  S.forEach(s=>{if(!dirs.some(d=>Math.abs(V.dot(d,s.d))>1-1e-7))dirs.push(s.d);});
  const mid=S.reduce((m,s)=>[V.add(m[0],V.mul(V.add(s.a,s.b),s.l0/2)),m[1]+s.l0],[[0,0,0],0]),G=V.mul(mid[0],1/(mid[1]||1));
  const uni=L=>L.slice().sort((a,b)=>a-b).filter((x,i,a)=>!i||!eq(x,a[i-1]));
  dirs.forEach(v0=>dirs.forEach(u0=>{
    if(Math.abs(V.dot(u0,v0))>1e-6)return;
    const z=Math.abs(v0[2])-Math.abs(u0[2]);if(z<-1e-6||(z<=1e-6&&Math.abs(v0[1])<Math.abs(u0[1])-1e-9))return; // v : la direction la plus verticale, sinon selon Y
    if(z<=1e-6&&Math.abs(Math.abs(v0[1])-Math.abs(u0[1]))<1e-9&&dirs.indexOf(v0)>dirs.indexOf(u0))return;
    const v=(Math.abs(v0[2])>1e-6?v0[2]:v0[1])<0?V.mul(v0,-1):v0,n=V.cross(u0,v),A=S.map(s=>{const P=[s.a,s.b].map(q=>[V.dot(q,u0),V.dot(q,v),V.dot(q,n)]);
      return {s,w:P[0][2],flat:eq(P[0][2],P[1][2]),k:Math.abs(V.dot(s.d,v))>1-1e-7?'v':Math.abs(V.dot(s.d,u0))>1-1e-7?'u':'',P};});
    uni(A.filter(q=>q.k==='v').map(q=>q.w)).forEach(w=>{
      const L=A.filter(q=>q.flat&&eq(q.w,w)),sg=(q,i,j)=>({s:q.s,at:q.P[0][i],lo:Math.min(q.P[0][j],q.P[1][j]),hi:Math.max(q.P[0][j],q.P[1][j])});
      const VS=L.filter(q=>q.k==='v').map(q=>sg(q,0,1)),US=L.filter(q=>q.k==='u').map(q=>sg(q,1,0)),X=L.filter(q=>!q.k),xs=uni(VS.map(q=>q.at)),ys=uni(US.map(q=>q.at));
      const cov=(T,at,a,b)=>{let x=a;T.filter(q=>eq(q.at,at)).sort((p,q)=>p.lo-q.lo).forEach(q=>{if(q.lo<=x+0.1)x=Math.max(x,q.hi);});return x>=b-0.1;};
      const plein=(T,a,b,c,d)=>T.some(q=>q.at>a+0.1&&q.at<b-0.1&&q.lo<d-0.1&&q.hi>c+0.1);
      for(let i=0;i<xs.length;i++)for(let k=0;k<ys.length;k++)for(let j=i+1;j<xs.length;j++){
        if(!cov(US,ys[k],xs[i],xs[j]))break;
        const l=ys.findIndex((y,q)=>q>k&&cov(US,y,xs[i],xs[j]));if(l<0)continue;
        const a=xs[i],b=xs[j],c=ys[k],d=ys[l];
        if(!cov(VS,a,c,d)||!cov(VS,b,c,d))continue;
        if(plein(VS,a,b,c,d)||plein(US,c,d,a,b))continue;
        if(X.some(q=>{for(let t=0;t<=40;t++){const x=q.P[0][0]+(q.P[1][0]-q.P[0][0])*t/40,y=q.P[0][1]+(q.P[1][1]-q.P[0][1])*t/40;if(x>a+1&&x<b-1&&y>c+1&&y<d-1)return true;}return false;}))continue;
        const o=V.add(V.add(V.mul(u0,(a+b)/2),V.mul(v,(c+d)/2)),V.mul(n,w)),pick=(T,at,m)=>T.find(q=>eq(q.at,at)&&q.lo<=m+0.1&&q.hi>=m-0.1).s;
        let N=n;if(n0){if(V.dot(n,n0)<0)N=V.mul(n,-1);}else if(!batDehors(V.dot(V.sub(G,o),n),n))N=V.mul(n,-1);
        const u=V.cross(v,N),g=V.dot(u,u0)>0,side=[pick(VS,g?a:b,(c+d)/2),pick(VS,g?b:a,(c+d)/2),pick(US,c,(a+b)/2),pick(US,d,(a+b)/2)]; // gauche et droite : vu de l'extérieur
        const O={c:o,u,v,n:N,side,x:[-(b-a)/2+half(side[0],u),(b-a)/2-half(side[1],u)],y:[-(d-c)/2+half(side[2],v),(d-c)/2-half(side[3],v)]};
        if(O.x[1]-O.x[0]>20&&O.y[1]-O.y[0]>20)out.push(O);
      }
    });
  }));
  return out;
}
function batOuvPt(O,x,y,z){const V=asmV;return V.add(O.c,V.add(V.mul(O.u,x),V.add(V.mul(O.v,y),V.mul(O.n,z||0))));}
function batOuvLoc(O,q){const V=asmV,w=V.sub(q,O.c);return [V.dot(w,O.u),V.dot(w,O.v),V.dot(w,O.n)];}
function batOuvCadre(raw,p){
  // ouvertures du cadre, sans les contours de portes tracés à part ; f : centre en fractions de l'encombrement
  let S=batClean(raw.filter(s=>s[2]!=='h'),p,[]);S.forEach(s=>batSec(s,p));
  if(raw.some(s=>s[2]==='h')){
    const id=S.map((s,i)=>i),of=i=>{while(id[i]!==i)i=id[i];return i;},size={};
    S.forEach((s,i)=>S.forEach((t,j)=>{if(j>i&&(s.a===t.a||s.a===t.b||s.b===t.a||s.b===t.b||batCross(s,t)))id[of(j)]=of(i);}));
    S.forEach((s,i)=>{size[of(i)]=(size[of(i)]||0)+s.l0;});const big=Math.max(...Object.values(size));S=S.filter((s,i)=>size[of(i)]===big);
  }
  const P=S.flatMap(s=>[s.a,s.b]);if(!P.length)return [];
  const lo=[0,1,2].map(k=>Math.min(...P.map(q=>q[k]))),hi=[0,1,2].map(k=>Math.max(...P.map(q=>q[k])));
  return batOuvertures(S).map(O=>Object.assign(O,{f:O.c.map((x,k)=>+((x-lo[k])/(hi[k]-lo[k]||1)).toFixed(5))}));
}
function batBaieIci(O,o){return Object.assign({c:O.f.slice(),n:O.n.map(x=>+x.toFixed(5)),type:'g',larg:'',vit:false},o);}
function batHDans(raw,o,R){ // droites « Charnière » tracées dans cette ouverture
  const V=asmV;return raw.filter(h=>{if(h[2]!=='h')return false;const q=batOuvLoc(o,V.mul(V.add(h[0],h[1]),0.5));return q[0]>o.x[0]&&q[0]<o.x[1]&&q[1]>o.y[0]&&q[1]<o.y[1]&&Math.abs(q[2])<3*R;});
}
function batBaies(raw,p,warns){
  // ouvertures équipées → droites « Charnière » calculées, vitres fixes ; les repères c sont remis à jour
  const out={hl:[],fixe:[],O:[],ko:[]};if(!p.baies.length)return out;
  const V=asmV,O=out.O=batOuvCadre(raw,p),L=[];
  p.baies.forEach((b,i)=>O.forEach(o=>{if(Math.abs(V.dot(o.n,b.n))<0.99)return;const d=V.sub(o.f,b.c);L.push([Math.hypot(d[0],d[1],d[2]),i,o]);}));
  L.sort((a,b)=>a[0]-b[0]).forEach(([d,i,o])=>{if(d>0.3||o.i!=null||O.some(q=>q.i===i))return;o.i=i;});
  const R=PRF_SERIES[p.serie].R;
  p.baies.forEach((b,i)=>{
    const o=O.find(q=>q.i===i);
    if(!o){out.ko.push(i);warns.push({lvl:'warn',txt:'Une ouverture équipée avec « Portes » n’existe plus dans ce bâti : sa '+(b.type==='fixe'?'vitre':'porte')+' n’est pas posée.'});return;}
    b.c=o.f.slice();b.n=o.n.map(x=>+x.toFixed(5));
    if(batHDans(raw,o,R).length){
      out.ko.push(i);warns.push({lvl:'warn',txt:'Une ouverture a déjà une droite « Charnière » de l’esquisse 3D : c’est elle qui donne la porte.'});return;}
    const Q=batAvec(p,b.o),k='b'+b.id,J=batCh(Q).jeu,Jc=Q.ecart===''?batFermJeu(Q):Q.ecart;
    if(b.type==='fixe'){out.fixe.push(Object.assign(o,{Q,k}));return;}
    const [x0,x1]=o.x,[y0,y1]=o.y,m={i,k,o:b.o,vit:b.vit},ln=x=>[batOuvPt(o,x,y0),batOuvPt(o,x,y1),'h',m];
    if(b.type==='2'){const T=x1-x0-2*J-Jc,w=b.larg===''?T/2:b.larg;
      if(w<2.5*R||T-w<2.5*R){out.ko.push(i);warns.push({lvl:'warn',txt:'Deux portes ne tiennent pas dans une ouverture de '+stdF(+(x1-x0).toFixed(1))+' mm avec ces largeurs : il faut au moins '+stdF(2.5*R)+' mm par porte.'});return;}
      m.cut=batOuvPt(o,x0+J+w+Jc/2,0);}
    if(b.type!=='d')out.hl.push(ln(x0+J/2));
    if(b.type!=='g')out.hl.push(ln(x1-J/2));
  });
  return out;
}
/* ── vitres : une par ouverture du cadre choisie, et par ouverture d'un vantail vitré ── */
function batVitres(mem,parts,p,PO,warns,cells,openAt){
  const V=asmV,say=t=>{if(!warns.some(w=>w.txt===t))warns.push({lvl:'warn',txt:t});},brk=parts.filter(q=>q.g),todo=[];
  if(PO.fixe.length){const L=batOuvertures(mem.filter(s=>!s.porte));PO.fixe.forEach(o=>{const q=L.find(x=>Math.abs(V.dot(x.n,o.n))>0.99&&Math.hypot(...V.sub(x.c,o.c))<1);if(q)todo.push([q,'Vitre fixe',o.Q,0,o.k]);});}
  PO.vit.forEach(d=>batOuvertures(mem.filter(s=>s.porte===d.no),d.n).forEach(q=>todo.push([q,'Porte '+d.no,d.Q,d.no,''])));
  todo.forEach(([O,qui,Q,no,key])=>{
    const e=vitT(p.serie)[Q.vep][1],ep=+Q.vep;
    const half=(m,v)=>Math.abs(V.dot(v,m.x))*m.W/2+Math.abs(V.dot(v,m.y))*m.H/2,to=[O.u,V.mul(O.u,-1),O.v,V.mul(O.v,-1)]; // de chaque bord vers l'ouverture
    if(O.side.some((s,i)=>!openAt(s,to[i]))){say(qui+' : vitre non posée, un des profilés n’a pas de rainure de ce côté.');return;}
    const C=O.side.map(s=>cells(2*half(s,O.n))),w=C[0].filter(a=>C.every(L=>L.some(b=>Math.abs(a-b)<0.1))).sort((a,b)=>Math.abs(a)-Math.abs(b)||b-a)[0];
    if(w===undefined){say(qui+' : vitre non posée, les rainures des quatre profilés ne sont pas en face.');return;}
    const f=v=>Math.floor(v*10+1e-6)/10,[x0,x1]=O.x,[y0,y1]=O.y,W=f(x1-x0+2*e),H=f(y1-y0+2*e),j=+Q.vjeu,up=v=>Math.ceil(v*10-1e-6)/10;
    const cut=[[0,0],[1,0],[1,1],[0,1]].map(([a,b])=>{
      const sx=a?-1:1,sy=b?-1:1,r=[];
      const bx={c:batOuvPt(O,O.x[a]-sx*e/2,O.y[b]-sy*e/2,w),ax:[O.u,O.v,O.n],h:[e/2,e/2,ep/2]};
      brk.forEach(({g})=>{
        if(g.int&&batFlx(p.serie)&&batBoxHit(bx,{c:V.add(g.o,V.add(V.mul(g.x,-4.85),V.mul(g.z,-19.85))),ax:[g.x,V.cross(g.z,g.x),g.z],h:[1.5,10,16.5]}))r.push([up(e+0.5),up(e+0.5)]); // XMRY 20 B : son aile traverse la traverse jusqu'à la rainure d'en face
        const q=batOuvLoc(O,g.o);if(Math.abs(q[0]-O.x[a])>1||Math.abs(q[1]-O.y[b])>1||Math.abs(q[2]-w)>=g.W/2+ep/2+j)return;
        const iu=V.dot(g.x,O.u)*sx,iv=V.dot(g.x,O.v)*sy,zu=V.dot(g.z,O.u)*sx,zv=V.dot(g.z,O.v)*sy;
        if(iu+zu<0.9||iv+zv<0.9)return; // équerre tournée vers une autre ouverture
        const l=(iu>0.9?g.A:g.B)+j,h=(iv>0.9?g.A:g.B)+j;
        if(g.int){r.push([up(e+l),up(e+0.3)],[up(e+0.3),up(e+h)]);}else r.push([up(e+l),up(e+h)]); // cachée : seul le bord logé dans la rainure est repris
      });
      // un profilé qui passe dans l'angle sans border l'ouverture (montant, au coin d'une vitre à plat) : il n'a pas de rainure là
      if(mem.some(m=>O.side.indexOf(m)<0&&batBoxHit(m.box,bx)))r.push([up(e+0.5),up(e+0.5)]);
      return r.map(x=>x.join('x')).join(',');
    }).join(';');
    const sp=stdSpec('vitre',{serie:p.serie,mat:Q.vmat,ep:String(ep),W:String(W),H:String(H),cut});
    if(cut!==';;;'&&sp.vit.cut===';;;'){say(qui+' : vitre non posée, les équerres prennent toute la place.');return;}
    parts.push({k:'vitre',sp,fr:{o:batOuvPt(O,(x0+x1)/2,(y0+y1)/2,w),x:O.u,y:O.v,z:O.n},O,no,key});
  });
  const n=parts.filter(q=>q.k==='vitre'),c=n.reduce((s,q)=>s+q.sp.vit.coins.filter(L=>L.length).length,0);
  if(n.length)warns.push({lvl:'ok',txt:n.length+' vitre(s) dans les rainures'+(c?', '+c+' coin(s) découpé(s) pour les équerres':'')+'. Elles se mettent en place pendant le montage des cadres.'+(batFlx(p.serie)?' Prise dans la rainure estimée d’après la rainure : à vérifier avant de couper.':'')});
}
