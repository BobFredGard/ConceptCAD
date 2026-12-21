/* ---------- bâti en profilés : du squelette aux pièces (V1.9.0) ----------
   Demande de Fred (18/12) : « une sorte d'outil de création de structure semi-automatique », mode
   retenu « squelette → bâti » : il trace les lignes, l'outil pose les profilés coupés, les équerres
   aux angles, et donne les longueurs de coupe.
   Squelette : lignes pleines des esquisses du composant actif (axe des profilés), ou cadre donné par
   ses dimensions hors tout — qui crée ces mêmes esquisses. 1 ligne = 1 profilé.
   Règles de coupe, à chaque nœud :
     · une ligne qui PASSE (le nœud est entre ses bouts) arrête celles qui y aboutissent ;
     · entre lignes qui finissent au même nœud, la plus forte passe et affleure, les autres butent sur
       sa face : montants ou traverses (au choix), puis la plus longue, puis celle selon X ;
     · deux lignes qui se croisent : la moins forte est coupée en deux ;
     · ligne inclinée : raccord articulé à l'angle de la ligne et coupe d'équerre (V1.9.1), ou coupe d'onglet le long de la face (longueur hors tout, de pointe à pointe).
   Le bâti est un composant (doc.bati : réglages + occurrences posées par l'outil) : le mettre à jour
   ne touche pas aux pièces ajoutées à la main dedans. Contrôle géométrique seulement, pas la résistance. */
const BAT_EQ={'6-20':'20x20','8-30':'30x30','10-40':'40x40','10-45':'45x45','10-50':'50x50','10-60':'45x45'}; // trame 60 : équerre de 43 de large
const BAT_INB={6:'6 / 6',8:'R 8 / 8',10:'R 10 / 10'};
// raccords articulés des lignes inclinées, par trame : angle libre, à denture (trame 50 : aucun au catalogue)
const BAT_ART={'6-20':{art:'20x20'},'8-30':{art:'30x30',ver:'30x30v'},'10-40':{art:'40x40',ver:'40x40v'},'10-45':{art:'45x45',ver:'45x45v'},'10-60':{art:'60x60'}};
const BAT_DEF={fix:'art',src:'box',L:1000,P:600,H:800,bas:100,etages:0,inter:0,non:[],serie:'10-45',montant:'45x45L',traverse:'45x45L',renfort:'45x45L',
  mode:'montants',turn:false,eq:'une',eqT:'',four:'kit',pieds:true,caps:'non',
  porte:'',peq:'int',charn:'',nch:'',ferm:'',ecart:'',poig:'',cale:'cadre',cote:'', // portes : 48-composants-rexroth-bati-portes
  baies:[],po:{},vep:'',vmat:'pmma',vjeu:2,vport:false,pla:false,plaEp:30,plaDeb:0}; // ouvertures équipées à la souris, vitres : 48-composants-rexroth-bati-vitres
const BAT_TOL=0.05;
let batUi=null;
/* V1.9.2 : ce qui change d'une marque à l'autre (tables FlexLink : 48-composants-rexroth-flexlink) */
function batFlx(serie){return PRF_SERIES[serie].mk==='flx';}
function batProfs(serie){return PRF_ALL.filter(r=>prfGrid(r[1])===serie);}
function batArtInfo(p){ // raccord articulé choisi : hauteur d'axe H, cran, fiche à l'angle t
  const k=(BAT_ART[p.serie]||{})[p.fix];if(!k)return null;
  if(batFlx(p.serie))return {H:33,cran:0,spec:t=>flxSpec(k,{ang:t})};
  const r=rexArtRow(k);return {H:r[5],cran:r[8],spec:t=>stdSpec('rexArt',{slot:p.serie.split('-')[0],type:k,ang:t,cran:t,four:'std'})};
}
function batInt(serie){ // équerre intérieure : {sp, A, B, dans : logée à côté de la traverse, sans place au-delà}
  const slot=serie.split('-')[0];
  if(batFlx(serie))return slot==='XC'?{sp:flxSpec('XMRY 20 B'),A:27,B:37,dans:true}:null;
  const r=REX_INB.find(x=>x[0]===BAT_INB[slot]);return {sp:stdSpec('rexInb',{type:r[0]}),A:r[3],B:r[4],dans:slot==='6'};
}
function batBrk(p){ // équerre extérieure : {sp, A, B, W}
  if(batFlx(p.serie)){const b=flxRow(p.eqT)[6].bat;return {sp:flxSpec(p.eqT),A:b[0],B:b[1],W:b[2]};}
  const r=rexBrkRow(p.eqT);return {sp:stdSpec('rexBrk',{slot:p.serie.split('-')[0],type:p.eqT,four:p.four}),A:r[1],B:r[2],W:r[3]};
}
function batCaps(s,p){ // caches d'un bout : [{sp, dy}] ; null si le catalogue n'en a pas
  if(batFlx(p.serie)){const m=/^(.*?)( \(2\))?$/.exec(s.row[8]),sp=flxSpec(m[1]);return (m[2]?[-s.H/4,s.H/4]:[0]).map(dy=>({sp,dy}));}
  const d=s.row[0].replace(/ .*/,''),c=REX_CAP.find(r=>r[0]===d)||REX_CAP.find(r=>r[0]===d.replace(/S?L$/,''));
  return c?[{sp:stdSpec('rexCap',{type:'bout',sec:c[0],col:p.caps}),dy:0}]:null;
}
/* ── calcul pur : segments → pièces ── */
function batP(o){
  // réglages complétés et bornés (fichier, mémoire de la fenêtre)
  const p=Object.assign({},BAT_DEF,o&&typeof o==='object'?o:{}),num=(k,a,b)=>{const v=parseFloat(String(p[k]).replace(',','.'));p[k]=isFinite(v)?Math.min(b,Math.max(a,v)):BAT_DEF[k];};
  num('L',50,20000);num('P',50,20000);num('H',50,20000);num('bas',0,20000);num('etages',0,20);num('inter',0,20);
  p.etages=Math.round(p.etages);p.inter=Math.round(p.inter);
  if(!BAT_EQ[p.serie])p.serie='10-45';
  const of=d=>{const r=prfRow(d);return r&&prfGrid(r[1])===p.serie;},d0=batProfs(p.serie).find(r=>!r[7])[0],flx=batFlx(p.serie);
  ['montant','traverse','renfort'].forEach(k=>{if(!of(p[k]))p[k]=d0;});
  if(p.src!=='sk')p.src='box';if(p.mode!=='traverses')p.mode='montants';
  if(['non','une','deux','int'].indexOf(p.eq)<0||(p.eq==='int'&&!batInt(p.serie)))p.eq='une';
  if(['non','gris','noir'].indexOf(p.caps)<0)p.caps='non';if(flx&&p.caps==='noir')p.caps='gris';
  if(p.fix!=='biais'&&!(BAT_ART[p.serie]||{})[p.fix])p.fix=(BAT_ART[p.serie]||{}).art?'art':'biais';
  const slot=p.serie.split('-')[0],T=batBrkTypes(p.serie);
  if(T.indexOf(p.eqT)<0)p.eqT=BAT_EQ[p.serie];
  if(!flx){const f=rexBrkRow(p.eqT)[8][slot];if(!f[p.four]||/810$/.test(p.four))p.four=['kit','dl','solo'].find(k=>f[k]);}
  p.turn=!!p.turn;p.pieds=!!p.pieds;
  p.non=Array.isArray(p.non)?p.non.filter(x=>typeof x==='string'):[]; // esquisses écartées : une nouvelle compte d'office
  return batPlaP(batVitP(batPorteP(p)));
}
function batNorm(b){
  // doc.bati relu d'un fichier
  if(!b||typeof b!=='object'||!b.p)return undefined;
  const ids=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'):[];
  const r={v:1,p:batP(Object.assign({fix:'biais'},b.p)),occ:ids(b.occ),box:ids(b.box)};
  // sk : esquisses dont il est fait, et empreinte de leurs lignes à ce moment-là (V1.13.1 ; absent avant)
  if(b.sk&&typeof b.sk==='object'&&!Array.isArray(b.sk)){r.sk={};Object.keys(b.sk).forEach(k=>{if(typeof b.sk[k]==='string')r.sk[k]=b.sk[k];});}
  if(b.vk&&typeof b.vk==='object'&&!Array.isArray(b.vk)){r.vk={};Object.keys(b.vk).forEach(k=>{if(typeof b.vk[k]==='string')r.vk[k]=b.vk[k];});} // vk : vitre fixe → son ouverture (V1.17.0)
  return r;
}
function batOccRemap(d,M){
  // V1.35.0 : identifiants d'occurrences renouvelés (fichier inséré, composant lié) — le bâti et ses portes
  // désignent leurs pièces par ces identifiants (bati.occ, bati.vk, porte.occ) : ils suivent. Avant, ils
  // gardaient ceux du fichier : le bâti ne reconnaissait plus rien et reposait tout à la mise à jour.
  // Objets neufs : le document d'origine n'est pas touché.
  if(!d||typeof M!=='function')return;
  if(d.bati&&typeof d.bati==='object'){const b=Object.assign({},d.bati);if(Array.isArray(b.occ))b.occ=b.occ.map(M);
    if(b.vk&&typeof b.vk==='object'){const v={};Object.keys(b.vk).forEach(k=>{v[M(k)]=b.vk[k];});b.vk=v;}d.bati=b;}
  if(d.porte&&typeof d.porte==='object'&&Array.isArray(d.porte.occ))d.porte=Object.assign({},d.porte,{occ:d.porte.occ.map(M)});
}
function batBrkTypes(serie){ // équerres d'une seule rangée qui tiennent sur la largeur d'une trame
  const [slot,R]=serie.split('-');
  if(batFlx(serie))return FLX.filter(r=>r[0]==='BRK'&&r[1]===slot&&r[6].bat).map(r=>r[2]);
  return REX_BRK.filter(r=>r[8][slot]&&r[3]<=+R&&['kit','dl','solo'].some(k=>r[8][slot][k])).map(r=>r[0]);
}
function batBoxLines(p){
  // cadre hors tout L × P × H, coin à l'origine → esquisses {name, plane, off, lines:[[x1,y1,x2,y2]]}
  const m=prfRow(p.montant),t=prfRow(p.traverse),hx=(p.turn?m[3]:m[2])/2,hy=(p.turn?m[2]:m[3])/2,hz=t[3]/2;
  const x0=hx,x1=p.L-hx,y0=hy,y1=p.P-hy,zt=p.H-hz,zb=Math.min(p.bas+hz,zt),out=[];
  if(x1-x0<2*hx||y1-y0<2*hy||zt-zb<4*hz)throw new Error('Cadre trop petit pour ces profilés.');
  const Z=[zb];for(let i=1;i<=p.etages;i++)Z.push(zb+(zt-zb)*i/(p.etages+1));Z.push(zt);
  Z.forEach((z,i)=>out.push({name:i===0?'Bâti — bas':i===Z.length-1?'Bâti — haut':'Bâti — étage '+i,plane:'XY',off:z,lines:[[x0,y0,x1,y0],[x1,y0,x1,y1],[x1,y1,x0,y1],[x0,y1,x0,y0]]}));
  const X=[x0];for(let i=1;i<=p.inter;i++)X.push(x0+(x1-x0)*i/(p.inter+1));X.push(x1);
  const z0=p.bas>0?0:zb;
  [['avant',y0],['arrière',y1]].forEach(([n,y])=>out.push({name:'Bâti — montants '+n,plane:'XZ',off:-y,lines:X.map(x=>[x,z0,x,zt])})); // normale de XZ = −Y
  return out;
}
function batSkSegs(sk){
  // lignes pleines d'une esquisse, en 3D (ni construction, ni projections)
  if(sk.lines)return e3Segs(sk); // esquisse 3D (54)
  const B=sketchBasis(sk),at=q=>[0,1,2].map(i=>{const k='xyz'[i];return B.o[k]+B.u[k]*q.x+B.v[k]*q.y;}),out=[];
  (sk.entities||[]).forEach(e=>{if(!e||e.t!=='line'||e.construction||e.proj)return;const a=sk.points[e.p1],b=sk.points[e.p2];if(a&&b)out.push([at(a),at(b)]);});
  return out;
}
function batBoxSegs(p){
  const out=[];
  batBoxLines(p).forEach(s=>s.lines.forEach(l=>{const at=(u,v)=>s.plane==='XY'?[u,v,s.off]:[u,-s.off,v];out.push([at(l[0],l[1]),at(l[2],l[3])]);}));
  return out;
}
function batClean(raw,p,warn){
  // doublons et lignes superposées réunis, bouts proches confondus, croisements coupés
  const V=asmV,len=v=>Math.hypot(v[0],v[1],v[2]),sub=(a,b)=>V.sub(a,b),pts=[];
  const snap=q=>{const r=pts.find(x=>len(sub(x,q))<BAT_TOL);if(r)return r;const n=q.map(v=>+(+v).toFixed(6));pts.push(n);return n;};
  let S=raw.map(s=>({a:snap(s[0]),b:snap(s[1]),porte:s[2]||0})).filter(s=>len(sub(s.b,s.a))>1);
  const dir=s=>{const d=sub(s.b,s.a),l=len(d);return d.map(v=>v/l);};
  let dup=0;
  for(let again=true;again;){
    again=false;
    for(let i=0;i<S.length&&!again;i++)for(let j=i+1;j<S.length&&!again;j++){
      const d=dir(S[i]),e=dir(S[j]);if(S[i].porte!==S[j].porte||Math.abs(V.dot(d,e))<1-1e-8)continue;
      const w=sub(S[j].a,S[i].a),k=V.dot(w,d);if(len(sub(w,d.map(v=>v*k)))>BAT_TOL)continue;
      const l=len(sub(S[i].b,S[i].a)),k2=V.dot(sub(S[j].b,S[i].a),d),lo=Math.min(k,k2),hi=Math.max(k,k2);
      if(Math.min(hi,l)-Math.max(lo,0)<=BAT_TOL)continue; // bout à bout : deux profilés
      const P=[[0,S[i].a],[l,S[i].b],[k,S[j].a],[k2,S[j].b]].sort((x,y)=>x[0]-y[0]);
      S[i]={a:P[0][1],b:P[3][1],porte:S[i].porte};S.splice(j,1);dup++;again=true;
    }
  }
  if(dup)warn.push({lvl:'ok',txt:dup+' ligne(s) tracée(s) en double : comptée(s) une seule fois.'});
  const mk=(s,i)=>{
    let a=s.a,b=s.b,d=dir(s);
    const k=[2,0,1].find(q=>Math.abs(d[q])>1e-6&&(q===2?Math.abs(d[2])>1-1e-8:true));
    if(d[k]<0){const t=a;a=b;b=t;d=d.map(v=>-v);}
    const vert=Math.abs(d[2])>1-1e-8,hor=Math.abs(d[2])<1e-4;
    return {a,b,d,i,porte:s.porte,l0:len(sub(b,a)),role:vert?'montant':hor?'traverse':'renfort'};
  };
  S=S.map(mk);
  const rk={montant:p.mode==='montants'?3:2,traverse:p.mode==='montants'?2:3,renfort:1};
  const cmp=(s,t)=>(rk[t.role]-rk[s.role])||(Math.abs(t.l0-s.l0)>0.5?t.l0-s.l0:0)||(Math.abs(Math.abs(t.d[0])-Math.abs(s.d[0]))>1e-6?Math.abs(t.d[0])-Math.abs(s.d[0]):0)||(s.i-t.i);
  for(let again=true,g=0;again&&g<5000;g++){
    again=false;
    for(let i=0;i<S.length&&!again;i++)for(let j=i+1;j<S.length&&!again;j++){
      const X=batCross(S[i],S[j]);if(!X||!X.in1||!X.in2)continue;
      const k=cmp(S[i],S[j])<0?j:i,s=S[k],q=snap(X.p);
      S.splice(k,1,Object.assign({},s,{b:q}),Object.assign({},s,{a:q}));again=true;
    }
  }
  return S.sort(cmp);
}
function batCross(s,t){
  // point commun de deux lignes non parallèles ; in1 / in2 : strictement entre les bouts
  const V=asmV,c=V.dot(s.d,t.d),w=V.sub(t.a,s.a),q=1-c*c;if(q<1e-8)return null;
  const A=V.dot(w,s.d),B=V.dot(w,t.d),u=(A-c*B)/q,v=(c*A-B)/q;
  const p=V.add(s.a,V.mul(s.d,u)),r=V.add(t.a,V.mul(t.d,v)),e=V.sub(p,r);
  if(Math.hypot(e[0],e[1],e[2])>BAT_TOL)return null;
  const ls=V.dot(V.sub(s.b,s.a),s.d),lt=V.dot(V.sub(t.b,t.a),t.d);
  if(u<-BAT_TOL||u>ls+BAT_TOL||v<-BAT_TOL||v>lt+BAT_TOL)return null;
  return {p,u,v,in1:u>BAT_TOL&&u<ls-BAT_TOL,in2:v>BAT_TOL&&v<lt-BAT_TOL};
}
function batBoxHit(A,B){
  // deux pavés orientés {c, ax:[x,y,z], h:[…]} se recouvrent-ils ? (axes séparateurs, 0,1 mm de jeu)
  const V=asmV,D=V.sub(B.c,A.c),T=A.ax.concat(B.ax);
  A.ax.forEach(a=>B.ax.forEach(b=>{const x=V.cross(a,b),l=Math.hypot(x[0],x[1],x[2]);if(l>1e-6)T.push(x.map(v=>v/l));}));
  const r=(O,n)=>O.ax.reduce((s,a,i)=>s+Math.abs(V.dot(a,n))*O.h[i],0);
  return T.every(n=>Math.abs(V.dot(D,n))<r(A,n)+r(B,n)-0.1);
}
function batSec(s,p){ // section d'une ligne : profilé, largeur et hauteur, axes
  const V=asmV,row=prfRow(s.porte?p.porte:p[s.role]);s.row=row;s.W=row[2];s.H=row[3];
  if(s.role==='montant'){s.x=p.turn?[0,1,0]:[1,0,0];s.y=p.turn?[-1,0,0]:[0,1,0];}
  else{const k=s.d[2],y=[-s.d[0]*k,-s.d[1]*k,1-k*k],l=Math.hypot(y[0],y[1],y[2]);s.y=y.map(v=>v/l);s.x=V.cross(s.y,s.d);} // hauteur de la section vers le haut
}
function batCalc(raw,o){
  const V=asmV,p=batP(o),warns=[],PO=batPortes(raw,p,warns),S=batClean(PO.segs,p,PO.did?[]:warns),R=+p.serie.split('-')[1],slot=p.serie.split('-')[0],flx=batFlx(p.serie);
  const half=(m,v)=>Math.abs(V.dot(v,m.x))*m.W/2+Math.abs(V.dot(v,m.y))*m.H/2,once=new Set();
  const say=(k,txt)=>{if(!once.has(k)){once.add(k);warns.push({lvl:'warn',txt});}};
  S.forEach(s=>{
    batSec(s,(s.porte&&PO.Q[s.porte])||p);s.end=[null,null];
  });
  // ── bouts, de la ligne la plus forte à la plus faible
  const cells=E=>prfCells(E,R);
  const openAt=(m,v)=>{const f=V.dot(v,m.y)<-0.99?0:V.dot(v,m.x)>0.99?1:V.dot(v,m.y)>0.99?2:V.dot(v,m.x)<-0.99?3:-1;return (PRF_OPEN[m.row[7]||'']||[]).indexOf(f)>=0;};
  // raccord articulé entre le bout de s et la face de b.t : axe à H de la face, sur la ligne ; null si impossible
  const artAt=(s,N,inn,b)=>{
    if(flx&&s.row[9]==='L'){say('creux','Le raccord articulé se visse dans l’alésage central : choisissez un renfort XCBM 44, le '+s.row[0]+' n’en a pas.');return null;}
    if(Math.abs(s.W-R)>0.1||Math.abs(s.H-R)>0.1||!openAt(b.t,b.n))return null;
    const a=Math.acos(Math.min(1,b.sn))*180/Math.PI,x=V.mul(V.sub(inn,V.mul(b.n,b.sn)),1/b.cs),y=V.cross(b.n,x);
    if(!cells(2*half(b.t,y)).some(c=>Math.abs(c)<0.1))return null;
    let q=batArtInfo(p);const cran=q.cran;
    if(cran&&Math.abs(a/cran-Math.round(a/cran))*cran>0.05){q=batArtInfo(Object.assign({},p,{fix:'art'}));say('cran','Un renfort n’est pas à un angle de la denture (crans de '+stdF(cran)+'°) : raccord articulé simple posé à la place.');}
    const ver=!!q.cran,H=q.H,P=V.add(N,V.mul(inn,(b.h+H)/b.sn)),u=V.dot(V.sub(P,b.t.a),b.t.d),l=V.dot(V.sub(b.t.b,b.t.a),b.t.d),[e0,e1]=b.t.end;
    if(u-R/2<-(e0?e0.off:0)-0.01||u+R/2>l+(e1?e1.off:0)+0.01)return null;
    const t=ver?String(Math.round(a*10)/10):String(+a.toFixed(2)),o=V.sub(P,V.mul(b.n,H));
    return {off:-((b.h+H)/b.sn+H),sp:q.spec(t),fr:{o,x,y,z:b.n},t:b.t,
      box:[{c:V.add(o,V.mul(b.n,H/2)),ax:[x,y,b.n],h:[R/2,R/2,H/2]},{c:V.add(P,V.mul(inn,H/2)),ax:[V.cross(y,inn),y,inn],h:[R/2,R/2,H/2]}]};
  };
  const joints=[];let obl=false;
  S.forEach((s,si)=>[0,1].forEach(e=>{
    const N=e?s.b:s.a,inn=e?s.d.map(v=>-v):s.d,blk=[];let cont=false,ext=0;
    S.forEach((t,ti)=>{
      if(t===s)return;
      const par=Math.abs(V.dot(s.d,t.d))>1-1e-8;
      const at=t.a===N?0:t.b===N?1:-1;
      if(par){if(at>=0)cont=true;return;}
      let inside=false;
      if(at<0){const X=batCross(s,t);if(!X||Math.hypot(...V.sub(X.p,N))>2*BAT_TOL)return;inside=true;}
      const c=V.dot(inn,t.d),perp=Math.abs(c)<1e-6;
      if(!inside&&ti>si){if(perp)ext=Math.max(ext,half(t,s.d));return;} // plus faible : il butera sur celle-ci
      if(!inside&&perp){const E=t.end[at];if(-E.off>=half(s,t.d)-1e-6)return;} // plus forte, mais arrêtée avant : pas de contact
      const q=V.sub(inn,V.mul(t.d,c)),sn=Math.hypot(q[0],q[1],q[2]),n=q.map(v=>v/sn),h=half(t,n);
      blk.push({t,n,h,sn,cs:Math.abs(c),perp,flat:Math.max(Math.abs(V.dot(n,t.x)),Math.abs(V.dot(n,t.y)))>1-1e-6});
    });
    if(!blk.length){s.end[e]={off:cont?0:ext,a:0,free:!cont};if(cont)say('cont','Deux profilés se suivent bout à bout : prévoyez une jonction entre eux, ou tracez une seule ligne.');return;}
    const E={off:0,a:0,free:false};
    if(blk.every(b=>b.perp))E.off=-Math.max(...blk.map(b=>b.h));
    else{
      obl=true;
      const b=blk[0],nz=V.dot(b.n,s.d),nx=V.dot(b.n,s.x),ny=V.dot(b.n,s.y),ax=Math.abs(ny)<1e-6?'x':Math.abs(nx)<1e-6?'y':null;
      const a=ax?Math.atan(-(ax==='x'?nx:ny)/nz)*180/Math.PI:0,other=s.end[1-e];
      const J=p.fix!=='biais'&&blk.length===1&&b.flat&&ax?artAt(s,N,inn,b):null;
      if(p.fix!=='biais'&&blk.length===1&&!J)say('art','Raccord articulé impossible à une extrémité (pas de rainure en face, pas la place, ou section trop grande) : coupe en biais, fixation à ajouter.');
      if(J){E.off=J.off;E.art=J;}
      else if(blk.length===1&&b.flat&&ax&&Math.abs(a)<=60&&!(other&&other.a&&other.ax!==ax)){E.off=-b.h/b.sn;E.a=+a.toFixed(3);E.ax=ax;}
      else{
        E.off=-Math.max(...blk.map(q=>{const w=V.sub(q.n,V.mul(s.d,V.dot(q.n,s.d)));return (q.h+half(s,w))/q.sn;}));
        say('coin','Une ligne inclinée arrive dans un angle (ou sous un angle trop fermé) : elle est coupée d’équerre avant le contact, son raccord reste à faire.');
      }
    }
    s.end[e]=E;
    blk.forEach(b=>{if(b.perp)joints.push({s,e,t:b.t,N,inn,h:b.h});});
  }));
  // ── profilés
  const mem=[];
  S.forEach(s=>{
    const l=V.dot(V.sub(s.b,s.a),s.d),[E0,E1]=s.end,ax=E0.ax||E1.ax||'y',hh=(ax==='x'?s.W:s.H)/2,T=a=>Math.abs(Math.tan(a*Math.PI/180))*hh;
    s.z0=-E0.off;s.z1=l+E1.off; // sur l'axe, depuis s.a
    const lo=s.z0-T(E0.a),L=Math.floor((s.z1+T(E1.a)-lo)*100+1e-4)/100; // au centième, jamais plus long que la place
    if(L<20||L<=2*(T(E0.a)+T(E1.a))+1){say('court','Une ligne est trop courte une fois les profilés coupés : elle est ignorée.');s.ko=true;return;}
    if(L>s.row[6])say('long','Un profilé dépasse la longueur maxi du catalogue ('+s.row[6]+' mm) : il faudra le faire en deux.');
    s.L=L;s.sp=stdSpec(flx?'flxProf':'prof',{serie:p.serie,sys:slot,prof:s.row[0],len:String(L),a1:String(E0.a),a2:String(E1.a),ax});
    s.fr={o:V.add(s.a,V.mul(s.d,lo)),x:s.x,y:s.y,z:s.d};
    s.box={c:V.add(s.a,V.mul(s.d,(s.z0+s.z1)/2)),ax:[s.x,s.y,s.d],h:[s.W/2,s.H/2,(s.z1-s.z0)/2]};
    mem.push(s);
  });
  let hit=0;
  for(let i=0;i<mem.length;i++)for(let j=i+1;j<mem.length;j++){
    const a=mem[i],b=mem[j];if(a.end[0].a||a.end[1].a||b.end[0].a||b.end[1].a)continue;
    if(batBoxHit(a.box,b.box)){hit++;a.bad=b.bad=true;}
  }
  if(hit)warns.push({lvl:'warn',txt:hit+' chevauchement(s) de profilés (en rouge) : des lignes passent trop près l’une de l’autre sans se toucher.'});
  const parts=mem.map(s=>({k:'prof',role:s.role,sp:s.sp,fr:s.fr,s,no:s.porte})).concat(PO.parts);
  // ── raccords articulés, posés avant les équerres (qui les évitent)
  const taken=[];let gene=0;
  mem.forEach(s=>s.end.forEach(E=>{
    const J=E.art;if(!J)return;
    if(J.t.ko)return;
    if(J.box.some(b=>mem.some(m=>m!==s&&m!==J.t&&batBoxHit(m.box,b))||taken.some(q=>batBoxHit(q,b))))gene++;
    taken.push(...J.box);parts.push({k:'art',sp:J.sp,fr:J.fr,no:s.porte});
  }));
  if(gene)warns.push({lvl:'warn',txt:gene+' raccord(s) articulé(s) touchent une autre pièce : éloignez le renfort de l’angle.'});
  // ── équerres
  const eqDe=J=>J.s.porte&&J.s.porte===J.t.porte?PO.Q[J.s.porte].peq:p.eq; // V1.17.2 : les portes ont leur propre choix
  if(joints.some(J=>eqDe(J)!=='non')){
    const kept=taken;let none=0,cach=0;
    const pose=(J,int)=>{ // → nombre de côtés équipés
      const {s,t,N,inn,h}=J,{sp:brk,A,B,W,dans}=int?batInt(p.serie):batBrk(p);
      const w3=V.cross(inn,t.d),cs=cells(2*half(s,w3)),ct=cells(2*half(t,w3)),C=cs.filter(a=>ct.some(b=>Math.abs(a-b)<0.1));
      const pos=V.dot(V.sub(N,t.a),t.d),sides=[1,-1].map(g=>{const z=V.mul(t.d,g);return {z,hs:half(s,z),av:g>0?t.z1-pos:pos-t.z0};});
      const vt=Math.abs(t.d[2])>0.99;sides.sort((a,b)=>vt?a.z[2]-b.z[2]:b.av-a.av); // sous la traverse d'abord
      const want=eqDe(J)==='deux'?2:1;let n=0;
      sides.forEach(q=>{
        if(n>=want||s.L<A||!openAt(s,q.z)||!openAt(t,inn))return;
        if(!dans&&q.av<q.hs+B-(int?10:0)-1e-6)return;
        const O=V.add(N,V.add(V.mul(inn,h),V.mul(q.z,q.hs))),fl=int&&!dans;
        let k=0;
        C.forEach(c=>{
          const z=fl?V.mul(q.z,-1):q.z,o=V.add(O,V.mul(w3,c)),fr={o,x:inn,y:V.cross(z,inn),z};
          if(!int){
            const box={c:V.add(o,V.add(V.mul(inn,A/2),V.mul(q.z,B/2))),ax:[inn,fr.y,z],h:[A/2,W/2,B/2]};
            if(mem.some(m=>batBoxHit(m.box,box))||kept.some(b=>batBoxHit(b,box)))return;
            kept.push(box);
          }
          parts.push({k:'brk',sp:brk,fr,no:s.porte===t.porte?s.porte:0,g:{o:V.add(O,V.mul(w3,c)),x:inn,z:q.z,A,B,W:int?0:W,int}});k++; // g : coin, pour les découpes des vitres
        });
        if(k)n++;
      });
      return n;
    };
    joints.forEach(J=>{
      const m=eqDe(J);if(J.s.ko||J.t.ko||m==='non'||pose(J,m==='int'))return;
      if(PO.did&&m!=='int'&&batInt(p.serie)&&pose(J,true))cach++;else none++; // la porte prend la place de l'équerre : cachée dans la rainure
    });
    if(cach)warns.push({lvl:'ok',txt:cach+' équerre(s) intérieure(s), cachée(s) dans la rainure, là où la porte prend la place.'});
    if(none)warns.push({lvl:'warn',txt:none+' jonction(s) sans équerre : pas la place, ou pas de rainure en face.'+(PO.did?' Autour d’une porte, il faut une fixation qui ne dépasse pas dans l’ouverture.':'')});
  }
  if(PO.vit.length||PO.fixe.length)batVitres(mem,parts,p,PO,warns,cells,openAt);
  // ── pieds : sous les montants qui touchent le bas ; caches : bouts libres restants
  const low=Math.min(...mem.filter(s=>s.role==='montant'&&!s.porte&&s.end[0].free).map(s=>s.a[2]+s.z0)),foot=new Set();
  if(p.pieds){
    const F=flx?null:{6:[{type:'fix',fix:'M6'},26],8:[{type:'mod',tige:'0',D:'29',mat:'zn'},35],10:[{type:'mod',tige:'1',D:'44',mat:'zn'},35]}[slot],un=flx?null:[{sp:stdSpec('rexFoot',F[0]),dz:-F[1]}];let gros=0;
    mem.forEach(s=>{
      if(s.role!=='montant'||s.porte||!s.end[0].free||s.a[2]+s.z0>low+1)return;
      const q=flx?flxFeet(s.row):s.W>R||s.H>R?null:un;if(!q){gros++;return;} // pas d'alésage au centre de la section
      foot.add(s);q.forEach((g,i)=>parts.push({k:i<q.length-1?'plat':'foot',sp:g.sp,fr:{o:[s.a[0],s.a[1],s.a[2]+s.z0+g.dz],x:s.x,y:s.y,z:[0,0,1]}}));
    });
    if(gros)warns.push({lvl:'warn',txt:gros+' montant(s) sans pied : pas d’alésage au centre de cette section, il faut une plaque de base.'});
    else if(!foot.size)warns.push({lvl:'warn',txt:'Aucun pied posé : aucun montant ne descend jusqu’en bas (traverse basse à 0, ou montage « traverses d’un seul tenant »).'});
  }
  if(p.caps!=='non')mem.forEach(s=>[0,1].forEach(e=>{
    if(!s.end[e].free||(!e&&foot.has(s)))return;
    const c=batCaps(s,p);
    if(!c){say('cap','Pas de cache au catalogue pour le profilé '+s.row[0]+'.');return;}
    const z=e?s.d:s.d.map(v=>-v),o=V.add(s.a,V.mul(s.d,e?s.z1:s.z0));
    c.forEach(q=>parts.push({k:'cap',sp:q.sp,no:s.porte,fr:{o:V.add(o,V.mul(s.y,q.dy)),x:s.x,y:V.cross(z,s.x),z}}));
  }));
  if(p.pla)batPlateau(mem,parts,p,warns); // 48-composants-rexroth-bati-plateau
  return {p,parts,warns,mem,obl,ko:PO.ko,doors:PO.doors,renforts:mem.some(s=>s.role==='renfort')};
}
/* ── liste de coupe ── */
function batRows(list){
  // [{sp, qty}] → {prof:[…], acc:[…], notes, m (mètres), kg (profilés)}
  const by=new Map();list.forEach(q=>{const r=by.get(q.sp.key);if(r)r.qty+=q.qty||1;else by.set(q.sp.key,{sp:q.sp,qty:q.qty||1});});
  const prof=[],acc=[],taps={},prep={},vis={},bord={},dec=[];
  by.forEach(({sp,qty})=>{
    const refs=sp.ref||sp.key.split('|').filter(x=>/^3842\d{6}$/.test(x)).map(prfRef).join(' + ');
    Object.keys(sp.mount||{}).forEach(k=>{vis[k]=(vis[k]||0)+sp.mount[k]*qty;});
    if(sp.prf)prof.push({desig:sp.prf.desig,ref:sp.prf.maker==='FlexLink'?prfRow(sp.prf.desig)[4]:prfRef(sp.prf.ref),flx:sp.prf.maker==='FlexLink',L:sp.prf.L,a1:Math.abs(sp.prf.a1),a2:Math.abs(sp.prf.a2),par:sp.prf.a1*sp.prf.a2>0,qty,m:sp.prf.L*qty/1000,kg:sp.prf.kg*sp.prf.L*qty/1000});
    else if(sp.pla){acc.push({name:sp.name,ref:refs,qty});if(sp.pla.pts)dec.push('Contour du plateau '+stdF(sp.pla.W)+' × '+stdF(sp.pla.H)+' (X × Y depuis son centre) : '+sp.pla.P.map(q=>stdF(q[0])+' × '+stdF(q[1])).join(', ')+'.');}
    else if(sp.vit){acc.push({name:sp.name,ref:refs,qty});bord[sp.vit.ref]=(bord[sp.vit.ref]||0)+sp.vit.bord*qty;const t=vitTexte(sp.vit.cut);if(t)dec.push('Découpes (largeur × hauteur, depuis le coin) de la vitre '+stdF(sp.vit.W)+' × '+stdF(sp.vit.H)+' : '+t+'.');}
    else if(sp.art){ // un même raccord réglé à plusieurs angles : une seule ligne
      const r=acc.find(x=>x.ref===refs);if(r)r.qty+=qty;else acc.push({name:sp.art.nom,ref:refs,qty});
      if(sp.art.prep)prep[sp.art.prep]=(prep[sp.art.prep]||0)+qty;
    }else{acc.push({name:sp.name,ref:refs,qty});const M=sp.tap?sp.tap!=='M12'&&[0,sp.tap]:sp.cat==='rexFoot'&&/ (M\d+)/.exec(sp.name);if(M)taps[M[1]]=(taps[M[1]]||0)+qty;}
  });
  prof.sort((a,b)=>a.desig.localeCompare(b.desig)||b.L-a.L);acc.sort((a,b)=>a.name.localeCompare(b.name));
  return {prof,acc,notes:Object.keys(taps).map(M=>'À tarauder '+M+' : un bout (alésage central) de '+taps[M]+' montant(s), pour les pieds.').concat(
      prep.M12?['À tarauder M12 : '+prep.M12+' bout(s) de renfort, pour les raccords articulés.']:[],prep.M8?['À tarauder M8 : '+prep.M8+' bout(s) de renfort, pour les supports articulés.']:[],Object.keys(vis).length?['Visserie FlexLink à commander en plus : '+Object.keys(vis).map(k=>vis[k]+' '+k).join(', ')+'.']:[],prep.D11?['À percer Ø11 : '+prep.D11+' bout(s) de renfort, avec un connecteur 3 842 555 590 chacun (à ajouter à la commande).']:[],Object.keys(bord).map(k=>'Profil de bordure des vitres, réf. '+k+' : '+stdF(+bord[k].toFixed(1))+' m, à couper sur place.'),dec),
    m:prof.reduce((s,r)=>s+r.m,0),kg:prof.reduce((s,r)=>s+r.kg,0)};
}
function batTreeList(cid){
  // profilés et accessoires posés sous un composant (ceux ajoutés à la main compris)
  return asmInstances(cid).filter(i=>i.path.length).map(i=>asmComp(i.comp)).filter(c=>c&&c.doc&&c.doc.std&&STD_PROF_KEY.test(c.doc.std.key)).map(c=>{
    const S=stdStateOf(c.doc.std);return S?{sp:stdSpec(S.cat,S.st),qty:1}:null;}).filter(Boolean);
}
function batCutTxt(r){return !r.a1&&!r.a2?'d’équerre':stdF(+r.a1.toFixed(1))+'° / '+stdF(+r.a2.toFixed(1))+'°'+(r.a1&&r.a2?(r.par?' (parallèles)':' (opposées)'):'');}
function batCsv(R){
  // tableur français : point-virgule, virgule décimale, accents lisibles par Excel (BOM)
  const n=(v,d)=>(+v.toFixed(d)).toString().replace('.',','),q=s=>/[;"\n]/.test(s)?'"'+String(s).replace(/"/g,'""')+'"':s;
  const L=[['Désignation','Référence','Longueur (mm)','Coupes','Quantité','Total (m)','Masse (kg)']];
  R.prof.forEach(r=>L.push(['Profilé '+r.desig,r.ref+(r.flx?'':' / '+n(r.L,2)),n(r.L,2),batCutTxt(r),r.qty,n(r.m,3),n(r.kg,2)]));
  L.push(['Total profilés','','','',R.prof.reduce((s,r)=>s+r.qty,0),n(R.m,3),n(R.kg,2)]);
  R.acc.forEach(r=>L.push([r.name,r.ref,'','',r.qty,'','']));
  R.notes.forEach(t=>L.push([t]));
  return '\ufeff'+L.map(r=>r.map(q).join(';')).join('\r\n')+'\r\n';
}
/* ── pose dans l'assemblage ── */
function batOwner(){
  // composant qui porte le squelette : l'actif, ou son parent si l'on est entré dans un bâti
  asmEnsure();
  for(let c=asmActiveComp();c&&c.doc&&(c.doc.bati||c.doc.porte)&&asm.path.length;c=asmActiveComp())asmActivatePath(asm.path.slice(0,-1)); // porte, bâti → porteur
  return asmActiveComp();
}
function batList(owner){return (owner?owner.occ:[]).map(o=>asmComp(o.comp)).filter((c,i,a)=>c&&c.doc&&c.doc.bati&&a.indexOf(c)===i);}
function batSketches(owner){return (owner.doc.sketches||[]).concat(e3List(owner.doc).filter(s=>!s.rep)).map(s=>({sk:s,n:batSkSegs(s).length})).filter(x=>x.n);}
function batSkSig(sk){return asmHash(JSON.stringify(batSkSegs(sk).map(s=>s.slice(0,3).map(P=>P==='h'?P:P.map(v=>Math.round(v*1e4)/1e4||0)))));}
function batSegs(owner,p,only){ // only : ids des seules esquisses à prendre
  if(p.src==='box')return batBoxSegs(p);
  const all=batSketches(owner).filter(x=>!only||only.indexOf(x.sk.id)>=0);return [].concat(...all.filter(x=>p.non.indexOf(x.sk.id)<0).map(x=>batSkSegs(x.sk)));
}
function batBoxSketch(d,p,old){
  // esquisses du cadre dans le document du porteur ; celles de la fois d'avant sont remplacées sur place
  const ids=[];
  batBoxLines(p).forEach((b,i)=>{
    const s=stdSketch(d,b.name,b.plane,b.off),prev=old&&d.sketches.find(x=>x.id===old[i]);s.visible=true;
    const P=[],pt=(x,y)=>{const q=P.find(r=>Math.hypot(r[0]-x,r[1]-y)<1e-6);if(q)return q[2];const id=addPoint(s,x,y);P.push([x,y,id]);return id;};
    b.lines.forEach(l=>{const id=skNewEid(s);s.entities.push({id,t:'line',p1:pt(l[0],l[1]),p2:pt(l[2],l[3])});
      s.constraints.push({id:skNewEid(s),type:Math.abs(l[1]-l[3])<1e-6?'h':'v',line:id});});
    if(prev){d.sketches.pop();s.id=prev.id;s.visible=prev.visible;d.sketches[d.sketches.indexOf(prev)]=s;}
    ids.push(s.id);
  });
  const extra=(old||[]).filter(id=>ids.indexOf(id)<0&&!(d.features||[]).some(f=>f.sketchId===id));
  d.sketches=d.sketches.filter(s=>extra.indexOf(s.id)<0);
  return ids;
}
function batApply(owner,o,cid,suit){
  // Crée le bâti, ou met à jour celui de cid : une seule annulation ; → {comp, calc, fresh}
  // suit (batSuivre) : ids des esquisses du bâti ; les autres n'y entrent pas
  const calc=batCalc(batSegs(owner,batP(o),suit),o),p=calc.p;if(!calc.mem.length)return null;
  let c=cid&&asmComp(cid);if(c&&!(c.doc&&c.doc.bati))c=null;
  const fresh=!c,box=p.src==='box',L=asmLinkOwner(owner);
  const dOcc=new Map();if(c){const was=new Set(c.doc.bati.occ);c.occ.forEach(q=>{const t=asmComp(q.comp);if(was.has(q.id)&&t&&t.doc&&t.doc.porte&&asmCompOccs(t.id).length===1)dOcc.set(t.doc.porte.k,q);});} // portes déjà là
  asmPush(fresh?'bâti':'mise à jour du bâti',((box&&!suit)||suit?[owner.id]:[]).concat(c?[c.id]:[],[...dOcc.values()].map(q=>q.comp)));
  if(fresh){
    let k=1;while(asm.comps.some(x=>x.name==='Bâti '+k))k++;
    c={id:uid('cp'),kind:'comp',name:'Bâti '+k,doc:asmEmptyDoc('Bâti '+k),occ:[],link:null};if(L)c.of=L.id;
    c.doc.bati={v:1,p,occ:[],box:[]};asm.comps.push(c);
    const oc=asmNewOccObj(c.id,c.name+':1');owner.occ.push(oc);
  }
  const B=c.doc.bati;
  if(box&&!suit){B.box=batBoxSketch(owner.doc,p,B.box);p.non=[];} // suit : les esquisses du cadre ne sont pas redessinées
  // les occurrences d'avant sont reprises (mêmes pièces, mêmes noms) ; celles ajoutées à la main restent
  const ids=[],vk={};
  const byKey=new Map();asm.comps.forEach(x=>{if(x.doc&&x.doc.std&&!byKey.has(x.doc.std.key)&&asmCanPlace(x.id,c.id))byKey.set(x.doc.std.key,x);});
  const pose=(c,ids,was0,parts,I)=>{ // pièces d'un même porteur : le bâti, ou une de ses portes (I : inverse de son repère)
  const mine=new Set(was0),pool=new Map(),keep=c.occ.filter(q=>!mine.has(q.id));
  c.occ.forEach(q=>{if(mine.has(q.id)){if(!pool.has(q.comp))pool.set(q.comp,[]);pool.get(q.comp).push(q);}});
  c.occ=keep;
  const W=parts.map(q=>{
    let t=byKey.get(q.sp.key);
    if(!t){t={id:uid('cp'),kind:'comp',name:q.sp.name,doc:stdDoc(q.sp),occ:[],link:null};if(L)t.of=L.id;asm.comps.push(t);byKey.set(q.sp.key,t);}
    return {q,t,fr:asmRound(I?asmCompose(I,q.fr):q.fr)};
  });
  // V1.35.0 : chaque pièce reprend d'abord l'occurrence qui était DÉJÀ à sa place (ce qui est aligné dessus
  // reste où il est) ; le reste dans l'ordre, comme avant. Reprises dans l'ordre seul, un étage ajouté
  // décalait toutes les occurrences : la traverse du haut devenait celle de l'étage.
  const ou=f=>[f.o,f.x,f.y,f.z].map(v=>v.map(n=>Math.round(n*1e4)/1e4||0).join()).join(';');
  W.forEach(w=>{const a=pool.get(w.t.id);if(!a)return;const s=ou(w.fr),i=a.findIndex(o=>o.fr&&ou(o.fr)===s);if(i>=0)w.oc=a.splice(i,1)[0];});
  W.forEach(w=>{
    const oc=w.oc||(pool.get(w.t.id)||[]).shift()||asmNewOccObj(w.t.id,asmOccName(w.t.id));
    oc.fr=w.fr;oc.fixed=true;c.occ.push(oc);ids.push(oc.id); // fixées : le bâti se déplace en bloc
    if(w.q.key)vk[oc.id]=w.q.key;
  });
  // V1.35.0 : une porte qui reste garde ses relations (elle est remise plus bas) — avant, chaque mise à jour
  // effaçait tout ce qui passait par une porte
  pool.forEach(a=>a.forEach(q=>{if(garde.has(q.id))return;try{if(typeof asmConsOnDelete==='function')asmConsOnDelete(q.id);}catch(e){}}));
  };
  const no=new Set(calc.doors.map(d=>d.no)),garde=new Set(calc.doors.map(d=>dOcc.get(d.k)).filter(Boolean).map(q=>q.id)); // portes qui restent
  pose(c,ids,B.occ,calc.parts.filter(q=>!no.has(q.no)),null);
  // V1.17.0 (Fred, 20/12 : « voir les portes dans l'assemblage ainsi que les vitres ») : un sous-ensemble par porte
  calc.doors.forEach(d=>{
    let oc=dOcc.get(d.k),t=oc&&asmComp(oc.comp);const nom='Porte '+d.no;
    if(!t){
      t={id:uid('cp'),kind:'comp',name:nom,doc:asmEmptyDoc(nom),occ:[],link:null};if(L)t.of=L.id;asm.comps.push(t);oc=asmNewOccObj(t.id,nom+':1');
      t.doc.porte={occ:[]};
    }else if(t.name!==nom&&/^Porte \d+$/.test(t.name)){t.name=t.doc.name=nom;oc.name=nom+':1';} // pas renommée par l'utilisateur : elle suit l'ordre
    const in0=t.doc.porte.occ,li=[];
    oc.fr=asmRound(d.fr);oc.fixed=true;c.occ.push(oc);ids.push(oc.id);
    pose(t,li,in0,calc.parts.filter(q=>q.no===d.no),asmInverse(oc.fr));
    t.doc.porte={k:d.k,ks:d.ks,lg:d.lg,ht:d.ht,occ:li};
  });
  B.p=p;B.occ=ids;delete B.sk;delete B.vk;if(Object.keys(vk).length)B.vk=vk;
  if(!box){B.sk={};batSketches(owner).forEach(x=>{const id=x.sk.id;if(p.non.indexOf(id)<0&&(!suit||suit.indexOf(id)>=0))B.sk[id]=batSkSig(x.sk);});}
  asmPurge();asmResolve();
  return {comp:c,calc,fresh};
}
/* ── V1.13.1 : le bâti suit l'esquisse 3D qu'on ferme (Fred, 20/12 : « il n'y a aucune relation entre
   l'esquisse 3D et le bâti ? ») ──
   Seuls suivent les bâtis faits de cette esquisse (B.sk) et dont les lignes ont changé ; une esquisse neuve
   n'entre jamais toute seule dans un bâti existant. Bâti d'avant V1.13.1, sans B.sk : ses esquisses non
   décochées, si celle-ci a changé depuis son ouverture. → message, '' si rien n'a suivi. */
function batSuivre(owner,id,change,fresh){
  if(!asm||!owner||asm.comps.indexOf(owner)<0)return '';
  const s=e3Get(id,owner.doc);if(!s)return '';
  const sig=batSkSig(s),ok=[],ko=[];
  batList(owner).forEach(c=>{
    const B=c.doc.bati;
    if(B.p.src!=='sk'||B.p.non.indexOf(id)>=0)return;
    if(B.sk?!(id in B.sk)||B.sk[id]===sig:fresh||!change)return;
    const suit=B.sk?Object.keys(B.sk):batSketches(owner).map(x=>x.sk.id);
    let r=null,e='aucun profilé possible';try{r=batApply(owner,B.p,c.id,suit);}catch(x){e=String(x.message||x);}
    if(r)ok.push('« '+c.name+' » suit l’esquisse : '+r.calc.mem.length+' profilé'+(r.calc.mem.length>1?'s':'')+(r.calc.warns.some(w=>w.lvl!=='ok')?', à vérifier dans « Bâti en profilés »':''));
    else ko.push('« '+c.name+' » garde sa forme d’avant : '+e);
  });
  if(ok.length){try{asmBuildSnapshots();}catch(e){}asmNotify();}
  return ok.concat(ko).join('. ')+(ok.length?'. Ctrl+Z pour annuler.':'');
}
/* ── fenêtre ── */
function batSvg(calc){
  // aperçu en perspective isométrique (même côté que la vue 3D) : profilés, équerres, pieds
  const pr=q=>[(q[0]+q[1])*Math.SQRT1_2,-(q[1]-q[0]+2*q[2])/Math.sqrt(6)],dp=q=>q[0]-q[1]+q[2],V=asmV;
  const I=calc.mem.map(s=>({a:pr(V.add(s.a,V.mul(s.d,s.z0))),b:pr(V.add(s.a,V.mul(s.d,s.z1))),z:dp(s.box.c),s}));
  const X=I.flatMap(i=>[i.a[0],i.b[0]]),Y=I.flatMap(i=>[i.a[1],i.b[1]]);if(!X.length)return '';
  const x0=Math.min(...X),y0=Math.min(...Y),w=Math.max(...X)-x0,h=Math.max(...Y)-y0,k=Math.min(212/(w||1),212/(h||1)),f=q=>[(14+(212-w*k)/2+(q[0]-x0)*k).toFixed(1),(14+(212-h*k)/2+(q[1]-y0)*k).toFixed(1)].join(' ');
  const col={montant:'#93c5fd',traverse:'#cbd5e1',renfort:'#fdba74'};
  I.sort((a,b)=>a.z-b.z);
  const bars=I.map(i=>{const e=Math.max(2,Math.min(i.s.W,i.s.H)*k*0.9),d='M'+f(i.a)+'L'+f(i.b);
    return '<path d="'+d+'" stroke="#334155" stroke-width="'+(e+1.2).toFixed(1)+'"/><path d="'+d+'" stroke="'+(i.s.bad?'#ff453a':i.s.porte?'#86efac':col[i.s.role])+'" stroke-width="'+e.toFixed(1)+'"/>';}).join('');
  const vitres=calc.parts.filter(q=>q.k==='vitre').map(q=>'<path d="M'+[[0,0],[1,0],[1,1],[0,1]].map(([a,b])=>f(pr(batOuvPt(q.O,q.O.x[a],q.O.y[b])))).join('L')+'Z" fill="#38bdf8" fill-opacity=".28"/>').join('');
  const plat=calc.parts.filter(q=>q.k==='plateau').map(q=>'<path d="M'+q.sp.pla.P.map(a=>f(pr(V.add(q.fr.o,V.add(V.mul(q.fr.x,a[0]),V.mul(q.fr.y,a[1])))))).join('L')+'Z" fill="#d9b48a" fill-opacity=".45" stroke="#d9b48a"/>').join('');
  const dots=calc.parts.filter(q=>q.k==='brk'||q.k==='art').map(q=>{const c=f(pr(q.fr.o)).split(' ');return '<circle cx="'+c[0]+'" cy="'+c[1]+'" r="1.8" fill="#f97316"/>';}).join('')+
    calc.parts.filter(q=>q.no).map(q=>{const c=f(pr(q.fr.o)).split(' ');return '<circle cx="'+c[0]+'" cy="'+c[1]+'" r="2.6" fill="'+(q.k==='hinge'?'#bf5af2':'#facc15')+'"/>';}).join('');
  return '<svg viewBox="0 0 240 240" width="240" height="240" role="img" aria-label="Aperçu du bâti"><g fill="none" stroke-linecap="butt">'+bars+'</g>'+vitres+plat+dots+'</svg>';
}
function batListHtml(R){
  const E=asmEsc,td=(v,r)=>'<td style="padding:4px 6px;border-bottom:1px solid var(--border);text-align:'+(r?'right':'left')+(r?';white-space:nowrap;font-variant-numeric:tabular-nums':'')+'">'+v+'</td>';
  const head=a=>'<tr>'+a.map(([t,r])=>'<th style="padding:4px 6px;text-align:'+(r?'right':'left')+';color:var(--muted);font-weight:600">'+t+'</th>').join('')+'</tr>',n=(v,d)=>stdF(+v.toFixed(d));
  return '<div class="batList" style="flex:1 1 100%;max-height:52vh;overflow:auto;font-size:.78rem;color:var(--text)"><table style="width:100%;border-collapse:collapse">'+
    head([['Profilé'],['Référence'],['Longueur (mm)',1],['Coupes'],['Qté',1],['Masse (kg)',1]])+
    R.prof.map(r=>'<tr>'+td(E(r.desig))+td(E(r.ref))+td('<b>'+n(r.L,2)+'</b>',1)+td(E(batCutTxt(r)))+td(r.qty,1)+td(n(r.kg,2),1)+'</tr>').join('')+
    '<tr>'+td('<b>Total</b>')+td('')+td(n(R.m,2)+' m',1)+td('')+td(R.prof.reduce((s,r)=>s+r.qty,0),1)+td(n(R.kg,1),1)+'</tr></table>'+
    (R.acc.length?'<table style="width:100%;border-collapse:collapse;margin-top:12px">'+head([['Accessoire'],['Référence'],['Qté',1]])+R.acc.map(r=>'<tr>'+td(E(r.name))+td(E(r.ref))+td(r.qty,1)+'</tr>').join('')+'</table>':'')+
    R.notes.map(t=>'<div class="stdInfo" style="margin-top:8px">'+E(t)+'</div>').join('')+'</div>';
}
function batDlg(){
  // Commande « Bâti » du ruban : même habillage que la fenêtre des composants (48-composants-normalises)
  let w=document.getElementById('stdDlg');if(w){const was=w.dataset.grp;w.remove();if(was==='bati')return;}
  if(typeof skEdit!=='undefined'&&skEdit){try{faceEl.textContent='Fermez d’abord l’esquisse.';}catch(e){}return;}
  stdCss();
  let owner=batOwner();if(!owner)return;
  if(!batUi){batUi={p:null,cid:null};try{batUi.p=JSON.parse(localStorage.getItem('minifusion_bati')||'null');}catch(e){}batUi.p=batP(batUi.p);batUi.p.non=[];batUi.p.baies=[];batUi.p.po={};}
  let view='form',dirty=false,calc=null,err='';
  const load=c=>{batUi.cid=c?c.id:null;if(c){batUi.p=batP(c.doc.bati.p);}else{batUi.p.non=[];batUi.p.baies=[];batUi.p.po={};}dirty=false;};
  const first=batList(owner);load(first.find(c=>c.id===batUi.cid)||first[0]||null);
  if(!batUi.cid&&batSketches(owner).length)batUi.p.src='sk';
  w=document.createElement('div');w.id='stdDlg';w.dataset.grp='bati';
  w.innerHTML='<div class="stdHead"><b>'+prfIcSvg()+' Bâti en profilés</b><button title="Fermer (Échap)">✕</button></div>'+
    '<div class="stdBody" style="border-top:0"><div class="stdForm" style="max-height:60vh;overflow:auto;padding-right:4px"></div><div class="stdPrev"></div></div>'+
    '<div class="stdFoot"><span></span><button data-b="csv">⬇ Tableur (CSV)</button><button data-b="list">📋 Liste de coupe</button><button class="primary" data-b="go"></button><button data-b="x">Fermer</button></div>';
  const q=s=>w.querySelector(s),body=q('.stdBody'),form=q('.stdForm'),prev=q('.stdPrev'),msg=q('.stdFoot span'),btn=k=>q('[data-b='+k+']');
  const close=()=>w.remove();q('.stdHead button').onclick=close;btn('x').onclick=close;
  const save=()=>{try{localStorage.setItem('minifusion_bati',JSON.stringify(batUi.p));}catch(e){}};
  const cur=()=>{const c=batUi.cid&&asmComp(batUi.cid);return c&&batList(owner).indexOf(c)>=0?c:null;};
  const rows=()=>{const c=cur();return batRows(c&&!dirty?batTreeList(c.id):calc?calc.parts:[]);};
  const draw=()=>{
    const ow=batOwner();if(ow!==owner){owner=ow;load(batList(owner)[0]||null);} // le composant actif a changé entre-temps
    if(batUi.cid&&!cur())batUi.cid=null; // bâti supprimé, ou création annulée
    const p=batUi.p=batP(batUi.p),c=cur(),sks=batSketches(owner);
    const act=form.contains(document.activeElement)?document.activeElement.dataset.k:null,top=form.scrollTop;
    calc=null;err='';let segs=null;try{segs=batSegs(owner,p);calc=batCalc(segs,p);if(!calc.mem.length)calc=null;}catch(e){err=String(e.message||e);}
    form.innerHTML='';
    const lab=t=>{const l=document.createElement('label');l.textContent=t;form.appendChild(l);return l;};
    const set=(k,v)=>{p[k]=v;dirty=true;save();draw();};
    const sel=(k,t,op,v,fn)=>{const s=document.createElement('select');s.dataset.k=k;op.forEach(([a,b])=>{const o=document.createElement('option');o.value=a;o.textContent=b;if(a===v)o.selected=true;s.appendChild(o);});
      s.onchange=()=>fn?fn(s.value):set(k,s.value);lab(t).appendChild(s);};
    const num=(k,t,max,step)=>{const i=document.createElement('input');i.type='number';i.min=0;i.max=max;i.step=step;i.value=p[k];i.dataset.k=k;i.onchange=()=>set(k,i.value);lab(t).appendChild(i);};
    const note=(t,cls)=>{const d=document.createElement('div');d.className=cls||'stdInfo';d.textContent=t;form.appendChild(d);return d;};
    const batis=batList(owner);
    if(batis.length)sel('cid','Bâti',batis.map(x=>[x.id,x.name]).concat([['','Nouveau bâti']]),batUi.cid||'',v=>{load(v?asmComp(v):null);draw();});
    sel('src','Squelette',[['box','Cadre donné par ses dimensions'],['sk','Lignes de mes esquisses']],p.src);
    if(p.src==='box'){
      num('L','Longueur hors tout, selon X (mm)',20000,10);num('P','Profondeur hors tout, selon Y (mm)',20000,10);num('H','Hauteur hors tout, sans les pieds (mm)',20000,10);
      num('bas','Dessous de la traverse basse à (mm, 0 = en bas)',20000,10);num('etages','Étages intermédiaires',20,1);num('inter','Montants intermédiaires, avant et arrière',20,1);
      if(c)note('La mise à jour redessine les esquisses de ce cadre. Pour garder vos retouches, choisissez « Lignes de mes esquisses ».');
    }else if(!sks.length)note('Aucune ligne dans ce composant. En mode « Modéliser », tracez l’axe des profilés : « Esquisse 3D » pour tout le bâti d’un coup, ou des esquisses à plat. Puis revenez ici. 1 ligne = 1 profilé.','stdChk warn');
    else{
      sks.forEach(x=>{const l=document.createElement('label');l.style.cssText='flex-direction:row;align-items:center;gap:8px;color:var(--text)';
        const i=document.createElement('input');i.type='checkbox';i.style.cssText='width:auto';i.checked=p.non.indexOf(x.sk.id)<0;i.dataset.k='sk'+x.sk.id;
        i.onchange=()=>{const no=new Set(p.non);if(i.checked)no.delete(x.sk.id);else no.add(x.sk.id);set('non',[...no]);};
        l.appendChild(i);l.appendChild(document.createTextNode(x.sk.name+' — '+x.n+' ligne(s)'));form.appendChild(l);});
    }
    const flx=batFlx(p.serie),op=batProfs(p.serie).map(r=>[r[0],r[0]+' — '+stdF(r[5])+' kg/m']),slot=p.serie.split('-')[0];
    sel('mk','Marque',Object.keys(STD_MK).map(k=>[k,STD_MK[k]]),flx?'flx':'rex',v=>{p.eqT='';set('serie',v==='flx'?'XC-44':BAT_DEF.serie);});
    sel('serie','Rainure et trame',Object.keys(BAT_EQ).filter(k=>batFlx(k)===flx).map(k=>[k,PRF_SERIES[k].lab]),p.serie,v=>{p.eqT='';set('serie',v);});
    sel('montant','Montants',op,p.montant);
    const M=prfRow(p.montant);if(M[2]!==M[3])sel('turn','Grand côté des montants',[['',' Selon Y'],['1','Selon X']],p.turn?'1':'',v=>set('turn',!!v));
    sel('traverse','Traverses',op,p.traverse);
    if(calc&&calc.renforts)sel('renfort','Renforts inclinés',op,p.renfort);
    const fa=BAT_ART[p.serie];
    if(calc&&calc.obl&&fa)sel('fix','Fixation des lignes inclinées',[['art','Raccords articulés, réglés à l’angle de la ligne']].concat(fa.ver?[['ver','Raccords articulés verrouillables (crans de '+stdF(rexArtRow(fa.ver)[8])+'°)']]:[],[['biais','Coupe en biais, fixation à ajouter']]),p.fix);
    const tr=!!segs&&segs.some(s=>s[2]==='h'),bp=p.baies.some(b=>b.type!=='fixe');
    if(tr)note('Portes : une par droite « Charnière » de l’esquisse 3D.');
    if(p.baies.length)note(p.baies.length+' ouverture(s) équipée(s) avec la commande « Portes » : elle les change une à une.');
    batFormPortes({p,set,sel,num,note,lab},{porte:tr||bp,trace:tr,vitre:p.baies.some(b=>b.vit)||(tr&&p.vport)});
    {const n=p.baies.filter(b=>Object.keys(b.o).length).length+Object.keys(p.po).length;if(n)note(n+' ouverture(s) ou porte(s) gardent leurs propres réglages (commande « Portes »).');}
    sel('mode','Aux angles',[['montants','Montants d’un seul tenant'],['traverses','Traverses d’un seul tenant']],p.mode);
    sel('eq','Équerres',[['une','Une par jonction'],['deux','Deux par jonction (dessus et dessous), si la place le permet'],...(batInt(p.serie)?[['int','Intérieures, cachées dans les rainures']]:[]),['non','Sans']],p.eq);
    if(p.eq==='une'||p.eq==='deux'){
      sel('eqT','Modèle d’équerre',batBrkTypes(p.serie).map(t=>[t,flx?t+' — '+flxRow(t)[3]:t]),p.eqT);
      const f=flx?null:rexBrkRow(p.eqT)[8][slot];if(f)sel('four','Fourniture',['kit','dl','solo'].filter(k=>f[k]).map(k=>[k,REX_FOUR[k]]),p.four);
    }
    sel('pieds','Pieds réglables',[['1','Sous les montants'],['','Sans']],p.pieds?'1':'',v=>set('pieds',!!v));
    sel('caps','Caches aux bouts visibles',flx?[['non','Sans'],['gris','Avec']]:[['non','Sans'],['gris','Gris'],['noir','Noirs']],p.caps);
    sel('pla','Plateau sur le dessus',[['','Sans'],['1','Avec']],p.pla?'1':'',v=>set('pla',!!v));
    if(p.pla)plaChamps({sel,num:(k,t,v,a,b,fn)=>num(k,t,b,1)},p,o=>{Object.assign(p,o);dirty=true;save();draw();});
    if(act){const e=form.querySelector('[data-k="'+act+'"]');if(e)e.focus();}
    form.scrollTop=top;
    const list=view==='list'&&(calc||c);if(!list)view='form';
    form.style.display=prev.style.display=list?'none':'';
    const old=body.querySelector('.batList');if(old)old.remove();
    prev.style.flexDirection='column';prev.style.gap='8px';prev.style.alignSelf='flex-start';prev.style.padding='0 0 10px';
    prev.innerHTML=calc?batSvg(calc):'';
    const pn=(t,cls)=>{const d=document.createElement('div');d.className=cls;d.textContent=t;d.style.cssText='padding:0 10px;width:220px;box-sizing:border-box';prev.appendChild(d);};
    if(calc){
      const R=batRows(calc.parts),nb=k=>calc.parts.filter(x=>x.k===k).length,pl=(n,s)=>n?n+' '+s+(n>1?'s':''):'';
      pn([pl(nb('prof'),'profilé'),pl(nb('brk'),'équerre'),nb('art')?nb('art')+(nb('art')>1?' raccords articulés':' raccord articulé'):'',pl(nb('foot'),'pied'),pl(nb('plat'),'platine'),pl(nb('cap'),'cache'),pl(nb('hinge'),'charnière'),pl(nb('lock'),'fermeture'),pl(nb('handle'),'poignée'),pl(nb('vitre'),'vitre'),nb('plateau')?'plateau':''].filter(Boolean).join(', '),'stdName');
      pn(stdF(+R.m.toFixed(2))+' m de profilé · '+stdF(+R.kg.toFixed(1))+' kg de profilé','stdInfo');
      calc.warns.forEach(x=>pn((x.lvl==='ok'?'✓ ':'⚠ ')+x.txt,'stdChk'+(x.lvl==='ok'?'':' warn')));
      pn('Contrôle de la géométrie seulement, pas de la résistance.','stdInfo');
    }else if(err)pn('⛔ '+err,'stdChk err');
    if(list)body.insertAdjacentHTML('beforeend',batListHtml(rows()));
    btn('list').textContent=list?'← Réglages':'📋 Liste de coupe';btn('list').disabled=btn('csv').disabled=!calc&&!c;btn('csv').style.display=list?'':'none';
    btn('go').style.display=list?'none':'';btn('go').textContent=c?'✔ Mettre à jour':'✔ Créer le bâti';btn('go').disabled=!calc;
  };
  btn('list').onclick=()=>{view=view==='list'?'form':'list';msg.textContent='';draw();};
  btn('csv').onclick=()=>{
    const c=cur(),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([batCsv(rows())],{type:'text/csv;charset=utf-8'}));
    a.download='Liste de coupe - '+((c&&c.name)||'Bâti')+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);msg.textContent='✓ Liste enregistrée';
  };
  btn('go').onclick=()=>{
    draw();if(!calc)return;
    if(asmMode!=='asm'){asmEnter();owner=batOwner();}
    let r=null;try{r=batApply(owner,batUi.p,batUi.cid);}catch(e){msg.textContent='Impossible : '+(e.message||e);return;}
    if(!r){msg.textContent='Rien à poser.';return;}
    batUi.cid=r.comp.id;batUi.p=batP(r.comp.doc.bati.p);dirty=false;
    if(batUi.p.src==='box'){try{markDirty();rebuild();}catch(e){}}
    try{asmBuildSnapshots();}catch(e){}
    const oc=owner.occ.find(x=>x.comp===r.comp.id);if(oc)asmSelId=oc.id;
    asmNotify();if(r.fresh){try{asmFit();}catch(e){}}
    draw();msg.textContent=r.fresh?'✓ « '+r.comp.name+' » créé':'✓ « '+r.comp.name+' » à jour';
    try{faceEl.textContent='« '+r.comp.name+' » : '+r.calc.mem.length+' profilés. Modifiez les lignes ou les réglages puis « Mettre à jour ». Ctrl+Z pour annuler.';}catch(e){}
    if(e3m()){close();mfmSheetClose();mfmFit();} // téléphone : la fenêtre couvre la vue, place au résultat
  };
  const hd=q('.stdHead');
  hd.onmousedown=e=>{
    if(e.target.tagName==='BUTTON')return;
    const r=w.getBoundingClientRect(),dx=e.clientX-r.left,dy=e.clientY-r.top;
    const mv=ev=>{w.style.left=Math.max(0,ev.clientX-dx)+'px';w.style.top=Math.max(0,ev.clientY-dy)+'px';};
    const up=()=>{document.removeEventListener('mousemove',mv);document.removeEventListener('mouseup',up);};
    document.addEventListener('mousemove',mv);document.addEventListener('mouseup',up);e.preventDefault();
  };
  w.addEventListener('keydown',e=>{if(e.key==='Escape')close();e.stopPropagation();});
  document.body.appendChild(w);draw();
}
