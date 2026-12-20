/* ---------- bâti en profilés : portes (V1.15.0) ----------
   Fred, 20/12 : « Je dessine un axe qui veut dire "Charnière" et tout est calculé automatiquement ? »,
   « dessiner la droite charnière entre le montant fixe et celui de la porte », « si j'ai 2 portes en miroir, je
   pourrais aussi définir leur écartement grâce au système de blocage des portes ».
   Entrée : les segments du squelette, [A,B] = profilé, [A,B,'h'] = droite « Charnière » (esquisse 3D, l.hinge).
   Pour chaque droite :
     · montant fixe : la ligne parallèle la plus proche, dans le cadre ;
     · porte : le contour tracé à part (sans toucher le cadre ; il peut s'appuyer sur la droite, son montant est alors
       ajouté), sinon un cadre qui remplit l'ouverture ;
     · côté charnière : jeu imposé par la charnière ; côté fermeture : jeu de la serrure, contre le montant d'en face
       ou contre l'autre vantail ; dessus, dessous : jeu de la charnière.
   La place de la droite n'a pas à être juste : elle dit où et de quel côté. L'esquisse n'est pas retouchée.
   Repère d'une porte : origine sur l'axe du montant fixe, u vers la porte, v le long de la charnière, n vers dehors. */
const BAT_CH={alu:'45/45',pa:'45/45',inox:'20/20'}; // charnières dont la pose ne dépend pas du sens de la porte
const BAT_CH_FLX={'XC-44':['XCAH 110 A',28],'XF-30':['XFAH 110 B',20],'XD-22':['XDAH 110 B',17]}; // kit logé dans le jeu ; axe → rainure
/* fermetures posées toutes seules : jeu du catalogue, trames ; x = 0 au milieu du jeu (multi : sur la rainure de la porte, estimé) */
const BAT_FM={comp:{jeu:5,R:[30,40,45,50],h:100},multi:{jeu:5,R:[30,40,45,50],h:56,rain:true},bat:{jeu:2,R:[40,45,50],h:80},bille:{jeu:2,R:[20,30,40,45,50],h:78},bille2:{jeu:5,R:[40,45,50],h:80}};
function batChP(t,R){const r=REX_HNG[t].refs;return [R+'/'+R].concat(R>=40&&R<=50?['40-50/40-50']:[]).find(k=>r[k])||null;}
function batChTypes(serie){return batFlx(serie)?[]:Object.keys(BAT_CH).filter(t=>batChP(t,PRF_SERIES[serie].R));}
function batFmTypes(serie){return batFlx(serie)?[]:Object.keys(BAT_FM).filter(k=>BAT_FM[k].R.indexOf(PRF_SERIES[serie].R)>=0);}
function batPgTypes(serie){const s=serie.split('-')[0];return batFlx(serie)?['XDEH 160']:s==='6'?['p6']:['p133','p195'].concat(s==='10'?['sec']:[]);}
function batPorteP(p){ // réglages des portes, complétés et bornés
  const R=PRF_SERIES[p.serie].R,L=batProfs(p.serie).filter(r=>Math.abs(r[2]-R)<0.1&&Math.abs(r[3]-R)<0.1),n=(v,a,b)=>{const q=parseFloat(String(v).replace(',','.'));return isFinite(q)?Math.min(b,Math.max(a,q)):'';};
  if(!L.some(r=>r[0]===p.porte))p.porte=(L.find(r=>r[0]===p.traverse)||L.find(r=>!r[7])||L[0])[0];
  if(['non','une','deux','int'].indexOf(p.peq)<0)p.peq='int';if(p.peq==='int'&&!batInt(p.serie))p.peq='une'; // équerres des portes : cachées d'office, si le catalogue en a
  const T=batChTypes(p.serie);if(T.indexOf(p.charn)<0)p.charn=T[0]||'';
  p.nch=[2,3,4].indexOf(+p.nch)>=0?+p.nch:'';
  if(batFmTypes(p.serie).indexOf(p.ferm)<0)p.ferm='';
  if(batPgTypes(p.serie).indexOf(p.poig)<0)p.poig='';
  p.ecart=n(p.ecart,0,50);p.cale=p.cale==='dessin'?'dessin':'cadre';p.cote=p.cote==='in'?'in':'';
  return p;
}
function batCh(p){ // charnière : {sp, jeu, len, fr(H point de l'axe à fleur de la face extérieure, u, v, n)}
  const R=PRF_SERIES[p.serie].R,V=asmV;
  if(batFlx(p.serie)){const [ref,d]=BAT_CH_FLX[p.serie];
    return {sp:flxSpec(ref),jeu:4,len:ref==='XFAH 110 B'?111:114,fr:(H,u,v,n)=>{const y=V.mul(n,-1),z=V.cross(v,y);return {o:V.add(H,V.add(V.mul(n,d-R/2),V.mul(z,-2))),x:v,y,z};}};}
  const T=REX_HNG[p.charn];
  return {sp:stdSpec('rexHinge',{type:p.charn,P:batChP(p.charn,R)}),jeu:T.jeu||REX_JEU,len:T.len,fr:(H,u,v,n)=>({o:H,x:u,y:V.cross(n,u),z:n})};
}
function batPeqL(serie){ // choix des équerres d'une porte
  return (batInt(serie)?[['int','Intérieures, cachées dans les rainures']]:[]).concat([['une','Extérieures, une par angle'],['deux','Extérieures, deux par angle si la place le permet'],['non','Sans']]);
}
function batPgSpec(p){return batFlx(p.serie)?flxSpec(p.poig):stdSpec('rexHandle',{type:p.poig,col:'gris'});}
function batFermJeu(p){return p.ferm?BAT_FM[p.ferm].jeu:batCh(p).jeu;} // écartement proposé côté fermeture
function batPortes(raw,p,warns){
  // → {segs : squelette avec les portes en place ([A,B,n° de porte]), parts : quincaillerie, did}
  const B=batBaies(raw,p,warns),HL=raw.filter(s=>s[2]==='h').concat(B.hl),vit=[];if(!HL.length)return {segs:raw,parts:[],did:false,vit,fixe:B.fixe,ko:B.ko,doors:[],Q:{}}; // B : ouvertures équipées à la souris (48-…-bati-vitres)
  const V=asmV,R=PRF_SERIES[p.serie].R,doors=[],PQ={},len=v=>Math.hypot(v[0],v[1],v[2]),un=v=>V.mul(v,1/len(v));
  const say=txt=>warns.push({lvl:'warn',txt}),ok=txt=>warns.push({lvl:'ok',txt}),mm=v=>stdF(+v.toFixed(1)),PRES=3*R+10;
  const S=batClean(raw.filter(s=>s[2]!=='h'),p,warns);S.forEach(s=>batSec(s,p));
  const half=(m,v)=>Math.abs(V.dot(v,m.x))*m.W/2+Math.abs(V.dot(v,m.y))*m.H/2,perp=(q,v)=>V.sub(q,V.mul(v,V.dot(q,v)));
  // ensembles de lignes qui se touchent
  const id=S.map((s,i)=>i),of=i=>{while(id[i]!==i)i=id[i];return i;};
  S.forEach((s,i)=>S.forEach((t,j)=>{if(j>i&&(s.a===t.a||s.a===t.b||s.b===t.a||s.b===t.b||batCross(s,t)))id[of(j)]=of(i);}));
  const size={};S.forEach((s,i)=>{s.c=of(i);size[s.c]=(size[s.c]||0)+s.l0;});
  const onSeg=(q,a,b)=>{const w=V.sub(b,a),t=Math.max(0,Math.min(1,V.dot(V.sub(q,a),w)/V.dot(w,w)));return len(V.sub(q,V.add(a,V.mul(w,t))))<1;};
  // ── 1. chaque droite : son montant fixe, le contour de sa porte
  const pris=new Set(),D=[];
  HL.forEach(h=>{
    let a=h[0],b=h[1];if(len(V.sub(b,a))<1)return;
    let v=un(V.sub(b,a));const k=[2,0,1].find(i=>Math.abs(v[i])>1e-6);if(v[k]<0){v=V.mul(v,-1);[a,b]=[b,a];}
    const O=V.mul(V.add(a,b),0.5),lh=len(V.sub(b,a)),near=S.filter(s=>Math.abs(V.dot(s.d,v))>1-1e-6).map(s=>{
      const q=[V.dot(V.sub(s.a,a),v),V.dot(V.sub(s.b,a),v)].sort((x,y)=>x-y);return {s,d:len(perp(V.sub(s.a,O),v)),r:Math.min(q[1],lh)-Math.max(q[0],0)};}).filter(q=>q.r>1&&q.d<=PRES).sort((x,y)=>x.d-y.d);
    if(!near.length){say('Une droite « Charnière » n’a aucun profilé parallèle à moins de '+mm(PRES)+' mm : tracez-la le long du montant qui porte la porte.');return;}
    const big=near.reduce((m,q)=>size[q.s.c]>size[m]+0.5?q.s.c:m,near[0].s.c),fx=near.filter(q=>q.s.c===big),F=fx[0].s;
    const cand=[...new Set(S.filter(s=>s.c!==big&&size[s.c]<size[big]&&(near.some(q=>q.s===s)||onSeg(s.a,a,b)||onSeg(s.b,a,b))).map(s=>s.c))].sort((x,y)=>size[y]-size[x]);
    const c=cand.length?cand[0]:null;
    if(c!==null&&pris.has(c))return; // deuxième droite sur la même porte : une seule suffit
    if(c===null&&fx[0].d<1){say('Une droite « Charnière » est posée sur le montant lui-même : tracez-la juste à côté, du côté de la porte.');return;}
    if(c===null&&fx[1]&&Math.abs(fx[1].d-fx[0].d)<1){say('Une droite « Charnière » est au milieu de deux montants du cadre : rapprochez-la de celui qui porte la porte.');return;}
    const m=h[3]||null,bv=!!m&&m.i!=null,own=bv?m.o:m&&p.po[m.k]; // réglages propres à cette porte (48-…-bati-options)
    if(c!==null)pris.add(c);D.push({a,b,O,v,F,c,m,bv,k:m?m.k:'h'+HL.indexOf(h),Q:batAvec(p,own),vit:bv?m.vit:own&&own.vit!==undefined?own.vit:p.vport,L:S.filter(s=>c!==null&&s.c===c)});
  });
  const libre=S.filter(s=>!pris.has(s.c)),parts=[],segs=[],rate=new Set();
  // ── 2. repère de chaque porte
  D.forEach(d=>{
    const {v,F,O}=d,at=q=>perp(V.sub(q,F.a),v);let u;
    if(d.L.length){
      const P=d.L.flatMap(s=>[s.a,s.b]).map(at),nr=P.reduce((m,q)=>len(q)<len(m)?q:m),fr=P.reduce((m,q)=>len(q)>len(m)?q:m),w=V.sub(fr,nr);
      if(len(w)<R){d.ko='Le contour d’une porte n’a pas de largeur.';return;}u=un(w);
      if(P.some(q=>len(V.sub(V.sub(q,nr),V.mul(u,V.dot(V.sub(q,nr),u))))>1)){d.ko='Le contour d’une porte n’est pas dans un seul plan avec sa charnière.';return;}
    }else{
      u=un(at(O)); // dirigé vers le montant d'en face, même si la droite est un peu de travers
      const t=libre.filter(s=>s!==F&&Math.abs(V.dot(s.d,v))>1-1e-6).map(s=>at(s.a)).filter(q=>len(q)>1.5*R&&V.dot(un(q),u)>0.94).sort((x,y)=>len(x)-len(y))[0];
      if(t)u=un(t);
    }
    let n=V.cross(u,v);const m=libre.reduce((s,q)=>{const c=V.dot(V.sub(V.mul(V.add(q.a,q.b),0.5),F.a),n);return [s[0]+c*q.l0,s[1]+q.l0];},[0,0]),c=m[0]/m[1];
    const dehors=batDehors(c,n);
    if(dehors===(d.Q.cote==='in'))n=V.mul(n,-1);
    Object.assign(d,{u,n,loc:q=>{const w=V.sub(q,F.a);return [V.dot(w,u),V.dot(w,v),V.dot(w,n)];},pt:(x,y,z)=>V.add(F.a,V.add(V.mul(u,x),V.add(V.mul(v,y),V.mul(n,z)))),fu:half(F,u),fw:half(F,n)});
    d.P=d.L.flatMap(s=>[d.loc(s.a),d.loc(s.b)]);
  });
  // ── 3. place, jeux, quincaillerie
  let no=0;
  D.forEach((d,i)=>{
    const fin=t=>{say(t);if(d.bv)B.ko.push(d.m.i);if(d.c!==null)rate.add(d.c);};if(d.ko){fin(d.ko);return;}
    const {u,v,n,F,loc,Q}=d,C=batCh(Q),J=C.jeu,u0=d.fu+J+R/2,wD=d.fw-R/2,vo=loc(d.O)[1],x=k=>d.P.map(q=>q[k]),dr=d.P.length?{a:Math.min(...x(0)),b:Math.max(...x(0)),c:Math.min(...x(1)),d:Math.max(...x(1))}:null;
    const vm=dr?(dr.c+dr.d)/2:vo,inW=(t,w)=>Math.abs(w)<=half(t,n)+R/2;
    const far=libre.filter(t=>t!==F&&Math.abs(V.dot(t.d,v))>1-1e-6).map(t=>{const A=loc(t.a),B=loc(t.b);return {t,U:A[0],W:A[2],lo:Math.min(A[1],B[1]),hi:Math.max(A[1],B[1])};})
      .filter(q=>q.U>(dr?(u0+dr.b)/2:u0)&&q.lo<vm&&q.hi>vm&&inW(q.t,q.W)).sort((a,b)=>a.U-b.U)[0]||null;
    // autre vantail : sa droite « Charnière » est près du montant d'en face
    const tw=D.find((e,j)=>{if(j===i||e.ko||Math.abs(V.dot(e.v,v))<1-1e-6||V.dot(e.u,u)>-0.9)return false;const q=loc(e.O);return q[0]>u0&&(!far||q[0]<far.U+1)&&Math.abs(q[2])<=PRES&&Math.abs(q[1]-vo)<(len(V.sub(d.b,d.a))+len(V.sub(e.b,e.a)))/2&&(!far||e.F===far.t||far.U-q[0]<=PRES);})||null;
    const K=tw&&D.indexOf(tw)<i?tw.Q:Q,Jc=K.ecart===''?batFermJeu(K):K.ecart; // deux vantaux : une seule fermeture, un seul écartement
    let face=null; // ce que la porte a en face d'elle, côté fermeture
    if(tw){const e=tw.P.length?Math.min(...tw.L.flatMap(s=>[loc(s.a)[0],loc(s.b)[0]])):null,g=R/2+Jc/2;
      const m=d.bv&&d.m.cut?loc(d.m.cut)[0]:dr&&e!==null?(dr.b+e)/2:dr?dr.b+g:e!==null?e-g:far?(d.fu+far.U-half(far.t,u))/2:null;if(m!==null)face=m+Jc/2;}
    else if(far)face=far.U-half(far.t,u);
    const um=((face===null?dr?dr.b:u0:face)+u0)/2,hor=libre.filter(t=>Math.abs(V.dot(t.d,u))>1-1e-6).map(t=>{const A=loc(t.a),B=loc(t.b);return {t,V:A[1],W:A[2],lo:Math.min(A[0],B[0]),hi:Math.max(A[0],B[0])};}).filter(q=>q.lo<um&&q.hi>um&&inW(q.t,q.W));
    const up=hor.filter(q=>q.V>vm).sort((a,b)=>a.V-b.V)[0],dn=hor.filter(q=>q.V<vm).sort((a,b)=>b.V-a.V)[0],fe=[loc(F.a)[1],loc(F.b)[1]].sort((a,b)=>a-b);
    const cal={b:face===null?null:face-Jc-R/2,d:up?up.V-half(up.t,v)-J-R/2:null,c:dn?dn.V+half(dn.t,v)+J+R/2:null};
    const pose=(k,auto)=>!dr?cal[k]===null?auto:cal[k]:p.cale==='cadre'&&cal[k]!==null&&Math.abs(cal[k]-dr[k])<=(tw&&k==='b'?PRES:R+0.01)?cal[k]:dr[k];
    const u1=pose('b',null),v1=pose('d',fe[1]-R/2),v0=pose('c',fe[0]+R/2);
    if(u1===null){fin('Une porte n’a pas de montant en face de sa charnière : tracez son contour dans l’esquisse 3D.');return;}
    if(u1-u0<1.5*R||v1-v0<1.5*R){fin('L’ouverture d’une porte est trop petite pour ces profilés, ou la droite « Charnière » est du mauvais côté du montant.');return;}
    no++;d.no=no;PQ[no]=Q;if(d.vit)vit.push({no,n,Q});
    const W=(a,b)=>segs.push([d.pt(a[0],a[1],wD),d.pt(b[0],b[1],wD),no]);
    if(!dr){W([u0,v0],[u0,v1]);W([u1,v0],[u1,v1]);W([u0,v1],[u1,v1]);W([u0,v0],[u1,v0]);}
    else{
      const m=q=>[Math.abs(q[0]-dr.a)<1?u0:Math.abs(q[0]-dr.b)<1?u1:q[0],Math.abs(q[1]-dr.c)<1?v0:Math.abs(q[1]-dr.d)<1?v1:q[1]];let cote=false;
      d.L.forEach(s=>{const A=m(loc(s.a)),B=m(loc(s.b));if(A[0]===u0&&B[0]===u0)cote=true;W(A,B);});
      if(!cote)W([u0,v0],[u0,v1]); // contour appuyé sur la droite : le montant qui manque
    }
    // charnières, le long de la droite tracée si elle est assez longue
    const E=[v0-R/2,v1+R/2],ht=E[1]-E[0],lg=u1-u0+R,h=[loc(d.a)[1],loc(d.b)[1]];let lo=Math.max(E[0],h[0]),hi=Math.min(E[1],h[1]);if(hi-lo<Math.max(2.5*C.len,ht/3)){lo=E[0];hi=E[1];}
    const nb=hi-lo<2*C.len+10?1:Math.min(Q.nch||(ht>1850?3:2),Math.floor((hi-lo)/(C.len+5))),mg=Math.max(C.len/2+2,Math.min(150,(hi-lo)/6));
    if(nb===1)say('Porte '+no+' : une seule charnière, pas la place pour deux.');
    for(let q=0;q<nb;q++){const y=nb===1?(lo+hi)/2:lo+mg+(hi-lo-2*mg)*q/(nb-1);parts.push({k:'hinge',sp:C.sp,fr:C.fr(d.pt(d.fu+J/2,y,d.fw),u,v,n),no});}
    // fermeture (un seul vantail la porte), poignée
    const z=n,ym=(v0+v1)/2;let hp=0;
    if(K.ferm&&!(tw&&tw.no)){
      const T=BAT_FM[K.ferm],vis=face===null?null:face-u1-R/2,X=V.mul(u,-1);
      if(vis===null||vis<0||vis>T.jeu+2)say('Porte '+no+' : fermeture non posée, il n’y a rien en face à '+mm(T.jeu)+' mm.');
      else{
        if(!tw&&Math.abs(far.W+half(far.t,n)-d.fw)>0.1)say('Porte '+no+' : le montant en face n’est pas à fleur de la porte, la fermeture est à vérifier.');
        parts.push({k:'lock',sp:stdSpec('rexLock',{type:K.ferm}),fr:{o:d.pt(T.rain?u1:u1+R/2+vis/2,ym,d.fw),x:X,y:V.cross(z,X),z},no});hp=T.h/2;
      }
    }else if(K.ferm&&tw)hp=BAT_FM[K.ferm].h/2;
    if(Q.poig){
      const sp=batPgSpec(Q),r=sp.reach||90,y=hp?ym+hp+20+r:ym;
      if(y+r>E[1]-R)say('Porte '+no+' : pas la place pour la poignée.');
      else parts.push({k:'handle',sp,fr:{o:d.pt(u1,y,d.fw),x:v,y:V.cross(z,v),z},no});
    }
    // sous-ensemble « Porte » de l'assemblage : repère sur l'axe des charnières, en bas, x vers la poignée, z le long de l'axe
    doors.push({no,k:d.k+'#'+doors.filter(q=>q.d.k===d.k).length,ks:[...new Set([d.k].concat(tw?[tw.k]:[]))],d,lg:+lg.toFixed(1),ht:+ht.toFixed(1),fr:{o:d.pt(d.fu+J/2,E[0],d.fw),x:u,y:V.cross(v,u),z:v}});
    ok('Porte '+no+' : '+mm(lg)+' × '+mm(ht)+' mm, '+(dr?'d’après votre contour':'elle remplit l’ouverture')+'. Jeu de '+mm(J)+' mm côté charnières'+(face!==null?', '+mm(face-u1-R/2)+(tw?' mm entre les deux vantaux':' mm côté fermeture'):'')+'.');
  });
  return {segs:libre.concat(S.filter(s=>rate.has(s.c))).map(s=>[s.a,s.b]).concat(segs),parts,did:true,vit,fixe:B.fixe,ko:B.ko,doors,Q:PQ};
}
