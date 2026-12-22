/* ---------- tôlerie : déplié (V1.20.0) ----------
   tolDeplier(solide fini, fonction) → {ep,kf,W,H,aire,contours:[[entités]],plis:[{a,b,deg,haut,rin,lon}]}
     entités : {t:'L',a,b} · {t:'A',c,r,a0,a1 (rad, sens direct)} · {t:'C',c,r} · {t:'P',p} ; contours[0] = extérieur ; mm, y vers le haut.
   Lu sur la pièce FINIE : un trou percé après la tôlerie, même en travers d'un pli, y est. Vue du côté de la face à plat.
   Un contour = les bords des faces et des plis déroulés, moins les lignes communes. */
function tolDeplier(shape,f){
  // plusieurs pièces (fond détaché, parois en morceaux) : out.pieces, chacune avec son contour ; l'ensemble les range l'une sous l'autre
  const bin=[],m={};
  try{
    const T=m.T=tolLire(shape,bin);tolMesures(shape,T);
    // la face à plat : même plan que celle choisie, la plus grande ; sinon la plus grande face plane
    const pl=T.F.filter(q=>q.n),aire=q=>Math.abs(occFaceArea(q.f)),grande=L=>L.reduce((a,q)=>!a||aire(q)>aire(a)?q:a,null);
    const surPlan=(b,dp,L)=>b&&grande((L||pl).filter(q=>occDot3(q.n,b.n)>0.9999&&Math.abs(occDot3(occSub3(q.loops[0].segs[0].p[0],b.pos),b.n))<dp));
    const B=surPlan(f._base,0.01)||surPlan(f.base,0.01)||surPlan(f.base,1e9)||grande(pl);
    if(!B)throw tolErr('aucune face plane');
    // V1.35.1 : fond détaché d'une pièce déjà en tôle — l'épaisseur n'est pas relue sur les pièces séparées, et f.thick est celle
    // du jour de la validation : coque d'avant passée de 2 à 3 mm, déplié fait à 2. On prend celle du dernier rejeu (f._ep).
    m.ep=(f.deja&&!f.detache&&tolEpaisseur(T,B))||+f._ep||+f.thick;
    const R=f._pieces||[];
    if(R.length<2)return tolDeplierPiece(m,B.i,f);
    const S=occSubShapes(shape,'TopAbs_SOLID').map(s=>{bin.push(s);const L=occSubShapes(s,'TopAbs_FACE');L.forEach(h=>bin.push(h));return pl.filter(q=>L.some(h=>h.IsSame(q.f)));}).filter(L=>L.length);
    if(S.length<R.length)throw tolErr('des pièces séparées ont été réunies après la tôlerie : dépliez avant de les souder');
    const reste=S.filter(L=>!L.includes(B)),P=[tolDeplierPiece(m,B.i,f)];
    // V1.35.1 : une pièce dont la face repère n'est plus à sa place (corps déplacé, face retaillée après la tôlerie) était laissée
    // de côté sans rien dire. S'il reste juste autant de pièces que de repères perdus, ce sont elles (dépliées depuis leur plus
    // grande face) ; sinon on ne sait plus laquelle est laquelle : refus dit, jamais un déplié incomplet.
    const Q=R.slice(1).map(r=>{let b=null,k=-1;reste.forEach((L,i)=>{const q=surPlan(r,0.01,L);if(q&&(!b||aire(q)>aire(b))){b=q;k=i;}});if(b)reste.splice(k,1);return b;}),perdues=Q.filter(b=>!b).length;
    if(perdues&&reste.length!==perdues)throw tolErr('une pièce n’est plus retrouvée, la tôle a été modifiée après la tôlerie : le déplié serait incomplet');
    Q.forEach(b=>P.push(tolDeplierPiece(m,(b||grande(reste.shift())).i,f)));
    const n=P.length-1;P.forEach((p,i)=>{p.nom=!i?'Fond':n>1?'Parois '+i:'Parois';});
    return tolRanger(P);
  }finally{occDispose(bin);}
}
function tolRanger(P){ // toutes les pièces sur un même dessin, l'une sous l'autre
  const jeu=Math.max(10,Math.max(...P.map(p=>p.W))*0.05),out={ep:P[0].ep,kf:P[0].kf,plis:[],contours:[],pieces:P,W:0,H:0,aire:0};
  P.slice().reverse().forEach((p,i)=>{
    const y=out.H+(i?jeu:0),mv=q=>[q[0],q[1]+y];
    out.contours.push(...p.contours.map(L=>L.map(e=>{const o=Object.assign({},e);['a','b','c'].forEach(k=>{if(Array.isArray(e[k]))o[k]=mv(e[k]);});if(e.p)o.p=e.p.map(mv);return o;})));
    out.plis.push(...p.plis.map(q=>Object.assign({},q,{a:mv(q.a),b:mv(q.b)})));
    p.y0=y;out.H=y+p.H;out.W=Math.max(out.W,p.W);out.aire+=p.aire;
  });
  return out;
}
function tolDeplierPiece(m0,base,f){
  const m={T:m0.T,ep:m0.ep,base},T=m.T;
  const G=m.G=tolGraphe(T,{base,ouvertes:new Set(),ep:m.ep,ronds:true});
  if(G.liens.length!==G.faces.length-1)throw tolErr('la tôle est refermée sur elle-même : fendez une arête');
  const plaques=tolPlaques(m,new Set(G.liens));plaques.forEach(P=>{P.segs=P.brut;});
  const bout=(i,l)=>{const P=plaques.get(i);return tol3(P.R,P.brut.find(s=>s.joint===l).p[0]);};
  const plis=G.liens.map(l=>{
    const a=T.A[l.ea[0]].pts,d=tolNorm(occSub3(a[1],a[0]));
    return l.th<1e-4?{l,d,th:0,seg:[]}:{l,d,th:l.th,rs:l.r,rin:Math.max(0,l.conv?l.r-m.ep:l.r),conv:l.conv,seg:[],pa:bout(l.a,l),pb:bout(l.b,l)};
  });
  const poses=tolPoser(m,plaques,plis,f.kf),S=[],out={ep:m.ep,kf:tolNb(f.kf,TOL_DEF.kf),plis:[]};
  plaques.forEach((P,i)=>{const t=poses.get(i);[P.brut].concat(P.trous).forEach(L=>L.forEach(s=>{if(!s.joint)S.push({p:s.p.map(p=>poses.ap(t,p)),cr:s.cr});}));});
  plis.forEach(p=>{
    if(!p.th)return;
    const c=T.F[p.l.cy],ax=p.d,BA=p.plat.BA,communes=new Set(p.l.ea.concat(p.l.eb)),n0=T.F[p.de].n.map(x=>p.conv?x:-x),n1=T.F[p.vers].n.map(x=>p.conv?x:-x);
    const sg=tolSensPli(T,p.l,n0,n1,ax,p.th),e1=occCross3(ax,n0);
    const pt=q=>{const w=occSub3(q,c.s.p);let a=sg*Math.atan2(occDot3(w,e1),occDot3(w,n0));if(a<-0.01)a+=2*Math.PI;return [occDot3(q,ax),a/p.th*BA];};
    const tours=p.l.cys.flatMap(j=>T.F[j].loops).map(L=>L.segs.map(s=>({e:s.e,p:s.p.map(pt)})));
    tours.forEach(L=>L.forEach(s=>{if(!communes.has(s.e))S.push({p:tolDroit(s.p.map(([u,w])=>tolSurPli(p,u,w)))});}));
    p.seg=p.l.cys.map(j=>{const u=T.F[j].loops[0].segs.flatMap(s=>s.p.map(q=>occDot3(q,ax)));return {lo:Math.min(...u),hi:Math.max(...u)};});
    // ligne de pli au milieu, coupée par les trous
    const us=[],mi=BA/2;tours.forEach(L=>L.forEach(s=>{for(let i=0;i+1<s.p.length;i++){const a=s.p[i],b=s.p[i+1];if((a[1]>mi)!==(b[1]>mi))us.push(a[0]+(b[0]-a[0])*(mi-a[1])/(b[1]-a[1]));}}));
    us.sort((a,b)=>a-b);
    for(let i=0;i+1<us.length;i+=2)if(us[i+1]-us[i]>1e-3)out.plis.push({a:tolSurPli(p,us[i],mi),b:tolSurPli(p,us[i+1],mi),deg:p.th*180/Math.PI,haut:!p.conv,rin:p.rin,lon:us[i+1]-us[i]});
  });
  if(tolRecouvre({plaques,plis,poses}))throw tolErr('une fois à plat, deux morceaux se recouvrent : fendez une autre arête');
  const C=tolChainer(S).map(L=>({L,a:Math.abs(tolAire(tolPoly(L)))})).sort((a,b)=>b.a-a.a);
  if(!C.length)throw tolErr('contour introuvable');
  let x0=1e18,y0=1e18,x1=-1e18,y1=-1e18;C[0].L.forEach(s=>s.p.forEach(p=>{x0=Math.min(x0,p[0]);y0=Math.min(y0,p[1]);x1=Math.max(x1,p[0]);y1=Math.max(y1,p[1]);}));
  const mv=p=>[p[0]-x0,p[1]-y0];
  out.W=x1-x0;out.H=y1-y0;out.aire=C[0].a-C.slice(1).reduce((s,c)=>s+c.a,0);
  out.contours=C.map(c=>tolEntites(c.L.map(s=>({p:s.p.map(mv),cr:s.cr}))));
  out.plis.forEach(q=>{q.a=mv(q.a);q.b=mv(q.b);});
  return out;
}
function tolDroit(p){ // suite de points alignés → ses deux bouts
  const a=p[0],b=p[p.length-1],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
  return p.length>2&&l>1e-9&&p.every(q=>Math.abs((q[0]-a[0])*(b[1]-a[1])-(q[1]-a[1])*(b[0]-a[0]))/l<1e-4)?[a,b]:p;
}
function tolChainer(S){
  const R=S.slice(),out=[],pr=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<2e-3;
  while(R.length){
    const L=[R.shift()],deb=L[0].p[0];let fin=L[0].p[L[0].p.length-1];
    while(!pr(fin,deb)||(L.length===1&&L[0].p.length===2)){
      const k=R.findIndex(s=>pr(s.p[0],fin)||pr(s.p[s.p.length-1],fin));
      if(k<0)throw tolErr('contour du déplié ouvert');
      const s=R.splice(k,1)[0];if(!pr(s.p[0],fin))s.p=s.p.slice().reverse();
      L.push(s);fin=s.p[s.p.length-1];
    }
    out.push(L);
  }
  return out;
}
function tolEntites(L){
  // segments droits alignés réunis, arcs et cercles refaits
  const al=(a,b)=>{if(a.p.length!==2||b.p.length!==2)return false;const u=[a.p[1][0]-a.p[0][0],a.p[1][1]-a.p[0][1]],v=[b.p[1][0]-b.p[0][0],b.p[1][1]-b.p[0][1]],l=Math.hypot(...u)*Math.hypot(...v);return Math.abs(u[0]*v[1]-u[1]*v[0])<1e-5*l&&u[0]*v[0]+u[1]*v[1]>0;};
  L=L.filter(s=>s.p.length>2||Math.hypot(s.p[1][0]-s.p[0][0],s.p[1][1]-s.p[0][1])>1e-5);
  for(let i=0;L.length>3&&i<L.length;){const j=(i+1)%L.length;if(al(L[i],L[j])){L[i]={p:[L[i].p[0],L[j].p[1]]};L.splice(j,1);if(j<i)i--;}else i++;}
  return L.map(s=>{
    const p=s.p,n=p.length;
    if(n===2)return {t:'L',a:p[0],b:p[1]};
    if(s.cr){
      const ferme=Math.hypot(p[0][0]-p[n-1][0],p[0][1]-p[n-1][1])<1e-6,A=p[0],B=p[ferme?Math.round(n/3):n>>1],C=p[ferme?Math.round(2*n/3):n-1];
      const D=2*(A[0]*(B[1]-C[1])+B[0]*(C[1]-A[1])+C[0]*(A[1]-B[1])),q=v=>v[0]*v[0]+v[1]*v[1];
      if(Math.abs(D)>1e-9){
        const c=[(q(A)*(B[1]-C[1])+q(B)*(C[1]-A[1])+q(C)*(A[1]-B[1]))/D,(q(A)*(C[0]-B[0])+q(B)*(A[0]-C[0])+q(C)*(B[0]-A[0]))/D];
        if(ferme)return {t:'C',c,r:s.cr,p};
        const dir=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0])>0,[u,v]=dir?[A,C]:[C,A];let a0=Math.atan2(u[1]-c[1],u[0]-c[0]),a1=Math.atan2(v[1]-c[1],v[0]-c[0]);if(a1<=a0)a1+=2*Math.PI;
        return {t:'A',c,r:s.cr,a0,a1,p};
      }
    }
    return {t:'P',p};
  });
}

/* ── DXF R12 : DECOUPE (contour et trous), PLI_HAUT / PLI_BAS (lignes de pli), INFOS (texte) ── */
function tolDxf(d,nom){
  const out=[],g=(c,v)=>{out.push(String(c));out.push(String(v));},R=v=>String(Math.round(v*1e4)/1e4),D=a=>R(((a*180/Math.PI)%360+360)%360);
  g(0,'SECTION');g(2,'HEADER');g(9,'$ACADVER');g(1,'AC1009');g(9,'$INSUNITS');g(70,4);g(9,'$EXTMIN');g(10,0);g(20,0);g(9,'$EXTMAX');g(10,R(d.W));g(20,R(d.H));g(0,'ENDSEC');
  g(0,'SECTION');g(2,'TABLES');g(0,'TABLE');g(2,'LTYPE');g(70,2);
  g(0,'LTYPE');g(2,'CONTINUOUS');g(70,0);g(3,'Solid line');g(72,65);g(73,0);g(40,0);
  g(0,'LTYPE');g(2,'DASHED');g(70,0);g(3,'__ __ __');g(72,65);g(73,2);g(40,6);g(49,4);g(49,-2);g(0,'ENDTAB');
  const C=[['DECOUPE',7,'CONTINUOUS'],['PLI_HAUT',5,'DASHED'],['PLI_BAS',1,'DASHED'],['INFOS',3,'CONTINUOUS']];
  g(0,'TABLE');g(2,'LAYER');g(70,C.length);C.forEach(([n,c,l])=>{g(0,'LAYER');g(2,n);g(70,0);g(62,c);g(6,l);});g(0,'ENDTAB');g(0,'ENDSEC');
  g(0,'SECTION');g(2,'ENTITIES');
  const line=(L,a,b,lt)=>{g(0,'LINE');g(8,L);if(lt)g(6,lt);g(10,R(a[0]));g(20,R(a[1]));g(11,R(b[0]));g(21,R(b[1]));},txt=(x,y,h,t,a)=>{g(0,'TEXT');g(8,'INFOS');g(10,R(x));g(20,R(y));g(40,R(h));g(1,String(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/°/g,'%%d').replace(/[^\x20-\x7e]/g,' '));if(a)g(50,R(a));};
  d.contours.forEach(L=>L.forEach(e=>{
    if(e.t==='L')line('DECOUPE',e.a,e.b);
    else if(e.t==='P'){g(0,'POLYLINE');g(8,'DECOUPE');g(66,1);g(10,0);g(20,0);g(70,0);e.p.forEach(q=>{g(0,'VERTEX');g(8,'DECOUPE');g(10,R(q[0]));g(20,R(q[1]));});g(0,'SEQEND');g(8,'DECOUPE');}
    else{g(0,e.t==='C'?'CIRCLE':'ARC');g(8,'DECOUPE');g(10,R(e.c[0]));g(20,R(e.c[1]));g(40,R(e.r));if(e.t==='A'){g(50,D(e.a0));g(51,D(e.a1));}}
  }));
  const h=Math.max(2,Math.min(6,Math.max(d.W,d.H)/60));
  (d.pieces||[]).forEach(p=>txt(p.W+2*h,p.y0+p.H/2,h,p.nom));
  d.plis.forEach(p=>{line(p.haut?'PLI_HAUT':'PLI_BAS',p.a,p.b,'DASHED');let a=Math.atan2(p.b[1]-p.a[1],p.b[0]-p.a[0])*180/Math.PI;if(a>90.01)a-=180;if(a<=-89.99)a+=180;const t=a*Math.PI/180,m=[(p.a[0]+p.b[0])/2,(p.a[1]+p.b[1])/2];txt(m[0]-Math.sin(t)*h*0.4,m[1]+Math.cos(t)*h*0.4,h,tolTextePli(p),a);});
  txt(0,-2.5*h,h,(nom?nom+' - ':'')+'Ep. '+tolFr(d.ep)+' mm - flan '+tolFlan(d).replace(/×/g,'x').replace(/ · /g,', ')+' - K '+tolFr(d.kf));
  g(0,'ENDSEC');g(0,'EOF');
  return out.join('\r\n')+'\r\n';
}
const tolTextePli=p=>(Math.round(p.deg*10)/10+'° '+(p.haut?'haut':'bas')+' R'+tolFr(p.rin)).replace('.',',');

/* ── la tôle d'un document : solide fini du corps de la fonction ── */
const tolEst=f=>!!(f&&f.type==='xshell'&&f.kind==='tole');
function tolDeplieDe(f){
  // {d} ou {err} ; gardé tant que le solide n'a pas changé
  const bd=bodies.find(b=>b.kind==='body'&&b.shape&&(b.id===occBodyOfFeat(f)||b.bodyId===occBodyOfFeat(f))),sh=bd?bd.shape:(occLive&&occLive.shape);
  if(!sh)return {err:'solide non calculé : cliquez « Régénérer »'};
  if(f._err)return {err:f._err};
  const c=tolDeplieDe.c,k=tolSig(f)+'|'+tolNb(f.kf,TOL_DEF.kf);
  if(c&&c.sh===sh&&c.k===k&&c.id===f.id)return c.r;
  let r;try{r={d:tolDeplier(sh,f)};}catch(e){r={err:(e&&e.message)||String(e)};}
  tolDeplieDe.c={sh,k,id:f.id,r};
  return r;
}
const tolPiece=(d,pc)=>pc&&d.pieces?d.pieces[pc-1]||null:d; // pc : 0 = tout, 1… = une pièce
const tolTrous=d=>d.contours.length-(d.pieces?d.pieces.length:1),tolFlan=d=>(d.pieces||[d]).map(p=>(p.nom?p.nom+' ':'')+tolFr(p.W)+' × '+tolFr(p.H)).join(' · ')+' mm';
const tolNomFichier=(f,nom,ep)=>((typeof bmBodyName==='function'&&(doc.bodies||[]).length>1?(doc.name||'piece')+'_'+bmBodyName(occBodyOfFeat(f)):doc.name)||'piece').replace(/[^\w.-]+/g,'_')+(nom?'_'+nom.replace(/\s+/g,''):'')+'_deplie_ep'+String(+ep||+f.thick||0).replace('.','_'); // V1.35.1 : ep = épaisseur du déplié
function tolSvg(d){
  const F=v=>String(Math.round(v*1e3)/1e3),Y=y=>d.H-y,mg=Math.max(d.W,d.H)*0.07+2,t=Math.max(d.W,d.H)/48,P=p=>F(p[0])+' '+F(Y(p[1]));
  const ch=d.contours.map(L=>L.map((e,i)=>{const q=e.t==='L'?[e.a,e.b]:e.p;return (i?'':'M'+P(q[0]))+q.slice(1).map(p=>'L'+P(p)).join('');}).join('')+'Z').join('');
  const pl=d.plis.map(p=>{let a=-Math.atan2(p.b[1]-p.a[1],p.b[0]-p.a[0])*180/Math.PI;if(a>90.01)a-=180;if(a<=-89.99)a+=180;const m=[(p.a[0]+p.b[0])/2,Y((p.a[1]+p.b[1])/2)];
    return '<path d="M'+P(p.a)+'L'+P(p.b)+'" class="'+(p.haut?'ph':'pb')+'"/><text transform="translate('+F(m[0])+' '+F(m[1])+') rotate('+F(a)+')" y="'+F(-t*0.35)+'" font-size="'+F(t)+'" text-anchor="middle" class="'+(p.haut?'ph':'pb')+'">'+tolTextePli(p)+'</text>';}).join('');
  return '<svg class="tolSvg" viewBox="'+[-mg,-mg,d.W+2*mg,d.H+2*mg].map(F).join(' ')+'" xmlns="http://www.w3.org/2000/svg"><path class="ct" fill-rule="evenodd" d="'+ch+'"/>'+pl+(d.pieces||[]).map(p=>'<text x="0" y="'+F(Y(p.y0+p.H)-t*0.4)+'" font-size="'+F(t)+'" class="nm">'+p.nom+'</text>').join('')+'</svg>';
}
function tolDeplieChoisie(){ // bouton « Déplié » du PLAN : la tôlerie choisie, sinon la dernière
  const L=(doc.features||[]).filter(tolEst),f=sel&&L.find(x=>x.id===sel.id)||L[L.length-1];
  if(f)tolDeplieDlg(f);else faceEl.textContent='Déplié : la pièce n’a pas de tôlerie. Faites-la d’abord en CAO (Modifier → Tôlerie).';
}
function tolDeplieDlg(f,pc){
  // fenêtre « Déplié » : dessin, dimensions, DXF, mise au plan ; pc = onglet (0 : toutes les pièces, 1… : une seule)
  const old=document.getElementById('tolDlg');if(old)old.remove();
  const r=tolDeplieDe(f),w=document.createElement('div');w.id='tolDlg';w.setAttribute('role','dialog');w.setAttribute('aria-label','Déplié');
  const css='<style>#tolDlg{position:fixed;inset:0;z-index:4000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center}'+
    '#tolDlg .bx{background:var(--surface);color:var(--text);border:1px solid var(--border);border-radius:12px;padding:14px 16px;width:min(920px,94vw);max-height:92vh;display:flex;flex-direction:column;gap:10px;box-sizing:border-box}'+
    '#tolDlg h3{margin:0;font-size:1rem}#tolDlg .tolSvg{width:100%;height:min(58vh,560px);background:var(--bg);border-radius:8px}'+
    '#tolDlg .ct{fill:var(--primary);fill-opacity:.14;stroke:var(--text);stroke-width:1.4px;vector-effect:non-scaling-stroke}'+
    '#tolDlg path.ph,#tolDlg path.pb{stroke-width:1.4px;stroke-dasharray:6 4;vector-effect:non-scaling-stroke}#tolDlg path.ph{stroke:#2f80ed}#tolDlg path.pb{stroke:#e5484d}#tolDlg text.ph{fill:#2f80ed}#tolDlg text.pb{fill:#e5484d}#tolDlg text.nm{fill:var(--text)}#tolDlg .ong{display:flex;flex-wrap:wrap;gap:6px}#tolDlg .ong .on{background:var(--primary);color:#fff}'+
    '#tolDlg .inf{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:.85rem}#tolDlg .bt{display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end}</style>';
  const tout=r.d;if(!tout||!tout.pieces||pc>tout.pieces.length)pc=0;const d=tout&&tolPiece(tout,pc||0),nom=pc?d.nom:'';
  w.innerHTML=css+'<div class="bx"><h3>📐 Déplié <select id="tolQui" aria-label="Tôlerie"></select></h3>'+(d&&tout.pieces?'<div class="ong" role="tablist"></div>':'')+(d?tolSvg(d)+'<div class="inf"><span>'+(d.pieces?'Pièces':'Flan')+' <b>'+tolFlan(Object.assign({},d,{nom:''}))+'</b></span><span>Épaisseur <b>'+tolFr(d.ep)+' mm</b></span><span>Plis <b>'+d.plis.length+'</b></span><span>Trous <b>'+tolTrous(d)+'</b></span><span>Surface <b>'+tolFr(d.aire/1e4)+' dm²</b></span><span>Facteur K <b>'+tolFr(d.kf)+'</b></span></div>'+
    '<div class="note"><span style="color:#2f80ed">Bleu</span> : pli vers vous · <span style="color:#e5484d">rouge</span> : pli vers l’arrière (vu du côté de la face choisie).</div>'
    :'<div class="note">⚠ Déplié impossible : <span class="er"></span></div>')+'<div class="bt"></div></div>';
  if(!d)w.querySelector('.er').textContent=r.err;
  const qui=w.querySelector('#tolQui'),T=(doc.features||[]).filter(tolEst);
  if(T.length<2)qui.remove();
  else{T.forEach((x,i)=>{const o=document.createElement('option');o.value=x.id;o.selected=x===f;o.textContent=(i+1)+' · '+(typeof bmBodyName==='function'&&(doc.bodies||[]).length>1?bmBodyName(occBodyOfFeat(x))+' · ':'')+x.name;qui.appendChild(o);});
    qui.onchange=()=>{const x=T.find(y=>y.id===qui.value);ferme();tolDeplieDlg(x);};}
  const bt=w.querySelector('.bt'),ferme=()=>{w.remove();window.removeEventListener('keydown',ech,true);},ech=e=>{if(e.key==='Escape'){e.stopPropagation();e.preventDefault();ferme();}};
  const on=w.querySelector('.ong');
  if(on)['Ensemble'].concat(tout.pieces.map(p=>p.nom)).forEach((t,i)=>{const b=document.createElement('button');b.textContent=t;b.setAttribute('role','tab');b.setAttribute('aria-selected',i===(pc||0));if(i===(pc||0))b.className='on';b.onclick=()=>{ferme();tolDeplieDlg(f,i);};on.appendChild(b);});
  const B=(t,fn,c)=>{const b=document.createElement('button');b.textContent=t;if(c)b.className=c;b.onclick=fn;bt.appendChild(b);return b;};
  if(d){
    B('⬇ DXF',()=>{
      const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([tolDxf(d,(doc.name||'')+(nom?' '+nom:''))],{type:'application/dxf'}));a.download=tolNomFichier(f,nom,d.ep)+'.dxf';
      document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},400);faceEl.textContent='Déplié exporté : '+a.download+'.';
    },'primary').title='Fichier pour la découpe : contour, trous et lignes de pli sur des calques séparés';
    if(typeof window.mepAddDeplie==='function'){
      B('📄 Plan du déplié seul',()=>{ferme();window.mepAddDeplie(f,true,pc);}).title='Ce dessin uniquement, sur sa propre planche ; il suit la pièce';
      if(d.pieces)B('Un plan par pièce',()=>{ferme();d.pieces.forEach((p,i)=>window.mepAddDeplie(f,true,i+1));}).title='Une planche pour chaque pièce';
      B('Ajouter à la planche',()=>{ferme();window.mepAddDeplie(f,false,pc);}).title='Ajoute le déplié à la planche en cours, avec les autres vues ; il suit la pièce';
    }
  }
  B('Fermer',ferme);
  w.onclick=e=>{if(e.target===w)ferme();};window.addEventListener('keydown',ech,true);
  document.body.appendChild(w);
}
