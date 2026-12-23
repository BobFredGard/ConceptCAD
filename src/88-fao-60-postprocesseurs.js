/* ================= post-processeurs ================= */
// Table des machines : UN FICHIER PAR MACHINE dans PostPro/*.js (2026-10-23), intégré au
// livrable par build.js juste après ce fichier ; chacun appelle faoMachine({…}).
// `kind` porte le dialecte (en-tête, commentaires, cycles) — le corps du programme est
// commun ; le reste (axes, numérotation, codes M, changement d'outil, fin) vient du fichier.
const FAO_POSTS={};
const FAO_POST_DEF={
  siemens:{ext:'mpf',axes:5,numbers:null,coolant:{flood:'M7',through:'M8',off:'M9'},
    toolChange:['T{T} D1','M6'],spindle:'S{S} M3',spindleStop:'M5',ctrlVar0:50,end:['G0 SUPA Z600 D0','M30'],
    swivel:'cycle800',swivelData:'TABLE',swivelRetract:['G0 SUPA Z600 D0','D1']},
  fagor:{ext:'nc',axes:3,numbers:{start:10,step:5},coolant:{flood:'M08',through:'M08',off:'M09'},
    toolChange:['T{T} D1 M06'],spindle:'S{S} M03',spindleStop:'M05',ctrlVar0:150,end:['G0 Z{ZRETR}','#MSG[""]','M30']}
};
function faoMachine(def){
  if(!def||!def.id)return;
  const kind=def.kind==='fagor'?'fagor':'siemens',D=FAO_POST_DEF[kind];
  FAO_POSTS[def.id]=Object.assign({},D,def,{kind:kind,label:def.label||def.id,
    coolant:Object.assign({},D.coolant,def.coolant||{})});
}
// lignes d'un modèle de la fiche machine : {T}, {S}, {ZRETR}, {NAME}
function faoPostLines(tpl,v){
  return (Array.isArray(tpl)?tpl:(tpl?[tpl]:[])).map(function(l){
    return String(l).replace(/\{(\w+)\}/g,function(m,k){return v[k]!==undefined?String(v[k]):m;});
  });
}
/* ----- 3+2 en CYCLE800 (V0.9.1) -----
   Comme les posts Fusion fournis (PostPro/1520-5axes.cps, 630-5axes.cps) : pivotement du PLAN
   de travail (le « cube » de l'écran Siemens), jeu de données « TABLE », rotations successives
   autour de Z, puis Y, puis X (mode 27). La CN calcule elle-même les angles B/C de la table ;
   X Y Z sont ensuite écrits DANS le plan incliné (arcs G2/G3 et cycles de perçage gardés). */
function faoSwivelZYX(X,Y,Z){
  // R = Rz(C)·Ry(B)·Rx(A), colonnes = axes du repère incliné exprimés dans le posage
  const d=function(v){const r=Math.round(v*180/Math.PI*1000)/1000;return r===0?0:r;};
  const B=Math.asin(Math.max(-1,Math.min(1,-X[2])));
  if(Math.abs(Math.cos(B))>1e-9)return {a:d(Math.atan2(Y[2],Z[2])),b:d(B),c:d(Math.atan2(X[1],X[0]))};
  return {a:0,b:d(B),c:d(Math.atan2(-Y[0],Y[1]))}; // outil couché : A et C confondus, A = 0
}
function faoCycle800(post,S,dir){
  return 'CYCLE800(1,"'+(post.swivelData||'TABLE')+'",0,27,0,0,0,'+faoFmtXYZ(S.c)+','+faoFmtXYZ(S.b)+','+
    faoFmtXYZ(S.a)+',0,0,0,'+dir+',,1)';
}
// V0.89.0 : brut décrit à la CN (« box » de la simulation Siemens), comme les posts Fusion 630/1520 :
// WORKPIECE(,"C",,"BOX",112,Zhaut,Zbas,80,Xmax,Ymax,Xmin,Ymin), cotes dans le repère du programme (G54).
function faoWorkpieceBox(job,ox,oy,oz){
  const s=job&&job.stock;
  if(!s)return null;
  const v=[s.x0,s.y0,s.z0,s.x1,s.y1,s.z1].map(Number);
  if(!v.every(isFinite)||v[3]-v[0]<=0||v[4]-v[1]<=0||v[5]-v[2]<=0)return null;
  return 'WORKPIECE(,"C",,"BOX",112,'+faoFmtXYZ(v[5]-oz)+','+faoFmtXYZ(v[2]-oz)+',80,'+
    faoFmtXYZ(v[3]-ox)+','+faoFmtXYZ(v[4]-oy)+','+faoFmtXYZ(v[0]-ox)+','+faoFmtXYZ(v[1]-oy)+')';
}
function faoToday(){ try{ return new Date().toISOString().slice(0,10); }catch(e){ return ''; } }
/* ----- V0.99.92 : usinage grande vitesse HSC du Fagor (G501 / G500) -----
   Comme le post Fusion fagor 8065 (« Use HSC high speed machining » Automatique / Arrêt et
   « Smoothing contouring acceleration ») : réglages du posage (hsc, hscAccel), défaut de la fiche
   machine (hsc, hscAccel), sinon Automatique et 60 %. Chaque opération de fraisage commence par
   G501 A<accélération %> E<tolérance × 1,2> J100 M1 ; G500 avant un changement d'outil, un perçage
   (jamais de HSC dans un cycle) et la fin du programme. Tolérance des défauts Fusion : ébauches
   (Ébauche 3D, poche adaptative) 0,1 mm, autres opérations 0,01 mm. */
function faoHscReglage(job,post){
  if(!post||post.kind!=='fagor')return {on:false,accel:60};
  const m=(job&&(job.hsc==='auto'||job.hsc==='off'))?job.hsc:(post.hsc==='off'?'off':'auto');
  const a=(job&&+job.hscAccel>0)?+job.hscAccel:(+post.hscAccel>0?+post.hscAccel:60);
  return {on:m==='auto',accel:Math.max(30,Math.min(200,a))};
}
function faoHscTol(op){
  if(op&&(op.type==='rough3d'||faoPocketAdapt(op)))return 0.1;
  return 0.01;
}
function faoHscBloc(R,op){
  // ligne G501 de l'opération, ou null : pas de HSC (réglage Arrêt, perçage en cycle)
  if(!R||!R.on||!op||(op.type==='drill'&&op.cycle!=='helix'&&op.cycle!=='thmill'&&op.cycle!=='cskball'))return null;
  const f=function(v,d){ return String(+(+v).toFixed(d)); };
  return 'G501 A'+f(R.accel,2)+' E'+f(faoHscTol(op)*1.2,5)+' J100 M1';
}

function faoArcWords(m,ox,oy,oz){
  // Bloc G2/G3 complet, IJK incrémental (centre relatif au départ).
  return (m.arc.cw?'G2 ':'G3 ')+'X'+faoFmtXYZ(m.x-ox)+' Y'+faoFmtXYZ(m.y-oy)+
    ' Z'+faoFmtXYZ(m.z-oz)+' I'+faoFmtXYZ(m.arc.i)+' J'+faoFmtXYZ(m.arc.j);
}
function faoCompProg(m,prev){
  // V1.3.18 : correcteur « Machine » — point PROGRAMMÉ d'un mouvement (centre outil + écart) :
  // droite : pgd = écart [dx, dy] ; arc : pgk = rayon programmé / rayon centre outil, même centre.
  // Sans écart : le mouvement tel quel.
  if(m&&m.pgk&&m.arc&&prev){
    const cx=+prev.x+(+m.arc.i||0), cy=+prev.y+(+m.arc.j||0), k=+m.pgk;
    return Object.assign({},m,{x:cx+(+m.x-cx)*k,y:cy+(+m.y-cy)*k,arc:Object.assign({},m.arc,{i:(+m.arc.i||0)*k,j:(+m.arc.j||0)*k})});
  }
  if(m&&m.pgd)return Object.assign({},m,{x:+m.x+(+m.pgd[0]||0),y:+m.y+(+m.pgd[1]||0)});
  return m;
}
/* ----- V1.35.10 : CONTRÔLE DE COTE — arrêt du programme et dernière passe corrigée par une variable -----
   Fred : « je fais une ébauche et à la fin, je lance une finition, une 1ère passe, j'arrête le cycle,
   je mesure la cote, j'ajoute ou retranche une valeur dans une variable qui impactera la dernière
   passe » ; « je vais prendre l'option Variable ».
   Le contour sort sa finition en deux tours (89-fao-contour.js) : passe de mesure (m.ctl = 1), remontée,
   dernière passe (m.ctl = ±2). Ici, à la remontée : arrosage et broche arrêtés, message, arrêt (M0 ou
   M1), relecture forcée de la variable, puis la dernière passe écrite avec la variable DANS ses
   coordonnées : chaque point est décalé vers la matière de « variable × k » (k = normale à la paroi ;
   à un angle, la bissectrice allongée ; entrée et sortie déplacées d'un bloc). Aucun correcteur de rayon
   (G41) : le rayon de la table d'outils ne joue pas, la variable seule décide.
   Variable : paramètre R du Siemens, paramètre P du Fagor ; numéro = base de la fiche machine (ctrlVar0)
   + rang de l'opération (op.ctrlVar). + = enlever plus de matière (mm par paroi). Hors de ± la limite
   (op.ctrlMax, 0,3 mm), le programme s'arrête de nouveau et redemande : jamais de passe lancée avec
   une valeur aberrante. op.ctrlKeep : la variable n'est PAS remise à zéro en tête de programme (série). */
function faoCtrlVarNom(post,op,bloc){
  const fag=post&&post.kind==='fagor';
  const b=Math.round(+(post&&post.ctrlVar0));
  return (fag?'P':'R')+((isFinite(b)&&b>=0?b:(fag?150:50))+faoCtrlIdx(op,bloc)-1);
}
function faoCtrlMot(lettre,val,coef,V,fag){
  // mot d'axe « valeur + coefficient × variable » ; coefficient nul : mot ordinaire
  const a=faoFmtXYZ(val), c=Math.round((+coef||0)*10000)/10000;
  if(!c)return lettre+a;
  const t=(c<0?'-':'+')+(Math.abs(c)===1?'':Math.abs(c)+'*')+V;
  return fag?(lettre+'['+a+t+']'):(lettre+'='+a+t);
}
function faoCtrlPlan(moves,prev0,lim){
  // Map mouvement → {k:[kx,ky] décalage de son point d'arrivée par mm de correction,
  //                  ks:[kx,ky] décalage de son point de départ, kc : décalage du centre d'un arc,
  //                  lin:[{x,y,z,k}] arc rendu en cordes (ses deux bouts ne restent pas sur un même cercle)}
  const K=new Map();
  if(!Array.isArray(moves))return K;
  const est=function(m){ return !!m&&!m.r&&(m.ctl===2||m.ctl===-2); };
  const paroi=function(m){ return !m.ent&&!m.ctn&&!m.lk&&!m.tr&&!m.g0; }; // (V1.35.14 : ni entrée, ni liaison, ni accostage)
  let i=0;
  while(i<moves.length){
    if(!est(moves[i])){ i++; continue; }
    let j=i; while(j<moves.length&&est(moves[j]))j++;
    const P0=i>0?moves[i-1]:prev0;
    if(!P0){ i=j; continue; }
    const s=moves[i].ctl>0?1:-1, n=j-i;
    const pts=[P0]; for(let q=i;q<j;q++)pts.push(moves[q]);
    const nrm=function(t){ return s>0?[t[1],-t[0]]:[-t[1],t[0]]; }; // vers la matière
    // segments 1..n : normales au départ (nA) et à l'arrivée (nB) ; null = sans longueur dans le plan
    const seg=[null];
    for(let q=1;q<=n;q++){
      const A=pts[q-1],B=pts[q],m=B;
      if(m.arc){
        const cx=+A.x+(+m.arc.i||0),cy=+A.y+(+m.arc.j||0);
        const tg=function(p){ const rx=+p.x-cx,ry=+p.y-cy,l=Math.hypot(rx,ry)||1; return m.arc.cw?[ry/l,-rx/l]:[-ry/l,rx/l]; };
        seg.push({nA:nrm(tg(A)),nB:nrm(tg(B)),body:paroi(m),arc:{cx:cx,cy:cy}});
      }else{
        const dx=+B.x-A.x,dy=+B.y-A.y,l=Math.hypot(dx,dy);
        if(l<1e-7){ seg.push(null); continue; }
        const nn=nrm([dx/l,dy/l]);
        seg.push({nA:nn,nB:nn,body:paroi(m)});
      }
    }
    const kv=new Array(n+1).fill(null);
    for(let v=0;v<=n;v++){
      let a=null,b=null;
      for(let q=v;q>=1&&!a;q--)if(seg[q])a=seg[q];
      for(let q=v+1;q<=n&&!b;q++)if(seg[q])b=seg[q];
      const na=a&&a.body?a.nB:null, nb=b&&b.body?b.nA:null;
      if(na&&nb){
        const d=1+na[0]*nb[0]+na[1]*nb[1];
        if(d<0.08)kv[v]=na; // demi-tour : pas de bissectrice
        else kv[v]=[(na[0]+nb[0])/d,(na[1]+nb[1])/d];
      }else if(nb)kv[v]=nb; else if(na)kv[v]=na;
    }
    // V1.38.9 : tour FERMÉ qui démarre dans un angle — le départ et l'arrivée sont le même point, entre la dernière
    // paroi et la première : bissectrice des deux, comme tout autre angle (avant : départ corrigé selon la première
    // paroi seulement → plongée à la cote nominale de la paroi voisine, marque de la valeur d'une correction négative)
    {
      let qa=0,qb=0;
      for(let q=1;q<=n&&!qa;q++)if(seg[q]&&seg[q].body)qa=q;
      for(let q=n;q>=1&&!qb;q--)if(seg[q]&&seg[q].body)qb=q;
      const libre=function(a,b){ for(let q=a;q<=b;q++)if(seg[q])return false; return true; }; // aucun déplacement dans le plan
      if(qa&&qb>qa&&libre(1,qa-1)&&libre(qb+1,n)&&Math.hypot(+pts[qa-1].x-pts[qb].x,+pts[qa-1].y-pts[qb].y)<1e-6){
        const na=seg[qb].nB,nb=seg[qa].nA,d=1+na[0]*nb[0]+na[1]*nb[1];
        if(d>=0.08){
          const bis=[(na[0]+nb[0])/d,(na[1]+nb[1])/d];
          for(let q=0;q<qa;q++)kv[q]=bis;
          for(let q=qb;q<=n;q++)kv[q]=bis;
        }
      }
    }
    // entrées et sorties : déplacées d'un bloc avec le bout de paroi qu'elles touchent
    let v=0;
    while(v<=n){
      if(kv[v]){ v++; continue; }
      let e=v; while(e<=n&&!kv[e])e++;
      const kA=v>0?kv[v-1]:null, kB=e<=n?kv[e]:null;
      let f=e; // premier sommet rattaché au morceau suivant
      if(kA&&kB){ f=e; for(let q=v;q<=e;q++){ const m=pts[q]; if(m&&m.stay){ f=q; break; } } }
      else if(!kA)f=v;
      for(let q=v;q<e;q++)kv[q]=(q>=f?kB:kA)||[0,0];
      v=e;
    }
    // V1.35.14 : Ébauche 3D, Poche adaptative — correction déjà lue sur la géométrie (faoCtrlCotes3D)
    for(let q=1;q<=n;q++)if(pts[q].ctk){ kv[q]=pts[q].ctk; if(pts[q].cts&&!(q>1&&pts[q-1].ctk))kv[q-1]=pts[q].cts; }
    for(let q=1;q<=n;q++){
      const m=pts[q],E={k:kv[q],ks:kv[q-1]};
      if(m.arc&&seg[q]&&seg[q].arc){
        const cx=seg[q].arc.cx,cy=seg[q].arc.cy,A=pts[q-1];
        let bad=false;
        // paroi : centre de l'arc inchangé (le rayon suit la correction) ; entrée ou sortie déplacée d'un bloc : centre déplacé avec elle
        const kc=(!seg[q].body&&Math.hypot(E.k[0]-E.ks[0],E.k[1]-E.ks[1])<1e-9)?E.k:[0,0];
        E.kc=kc;
        [lim,-lim].forEach(function(d){
          const rs=Math.hypot(+A.x+d*E.ks[0]-cx-d*kc[0],+A.y+d*E.ks[1]-cy-d*kc[1]), re=Math.hypot(+m.x+d*E.k[0]-cx-d*kc[0],+m.y+d*E.k[1]-cy-d*kc[1]);
          if(Math.abs(rs-re)>0.002)bad=true;
        });
        if(bad){
          const r=Math.hypot(+A.x-cx,+A.y-cy);
          const a0=Math.atan2(+A.y-cy,+A.x-cx); let sw=Math.atan2(+m.y-cy,+m.x-cx)-a0;
          if(m.arc.cw){ while(sw>=-1e-9)sw-=2*Math.PI; } else { while(sw<=1e-9)sw+=2*Math.PI; }
          const pas=2*Math.acos(Math.max(-1,Math.min(1,1-0.002/Math.max(r,0.01))));
          const nc=Math.max(2,Math.min(180,Math.ceil(Math.abs(sw)/Math.max(pas,1e-3))));
          const lin=[];
          for(let c=1;c<=nc;c++){
            const t=c/nc,a=a0+sw*t;
            let k;
            if(c===nc)k=E.k;
            else if(seg[q].body){ const rx=Math.cos(a),ry=Math.sin(a); k=nrm(m.arc.cw?[ry,-rx]:[-ry,rx]); }
            else k=[E.ks[0]+(E.k[0]-E.ks[0])*t,E.ks[1]+(E.k[1]-E.ks[1])*t];
            lin.push(c===nc?{x:+m.x,y:+m.y,z:+m.z,k:k}:{x:cx+r*Math.cos(a),y:cy+r*Math.sin(a),z:+A.z+(+m.z-A.z)*t,k:k});
          }
          E.lin=lin;
        }
      }
      K.set(m,E);
    }
    // rapides au-dessus du départ (avant) et de l'arrivée (après) : même décalage
    for(let q=i-1;q>=0&&moves[q].r&&Math.hypot(moves[q].x-P0.x,moves[q].y-P0.y)<1e-6;q--)K.set(moves[q],{k:kv[0],ks:kv[0]});
    const PN=pts[n];
    for(let q=j;q<moves.length&&moves[q].r&&Math.hypot(moves[q].x-PN.x,moves[q].y-PN.y)<1e-6;q++)K.set(moves[q],{k:kv[n],ks:kv[n]});
    i=j;
  }
  return K;
}
function faoCtrlArret(post,V,lim,stop,op,job,n,bloc){
  // lignes de l'arrêt : message, arrêt, relecture de la variable, limite (arrêt redemandé hors limite)
  const fag=post.kind==='fagor', L=String(+(+lim).toFixed(3)), e=String(+faoCtrlEB(op,bloc||'murs').toFixed(3))+(bloc==='fond'?' AU FOND':' PAR PAROI');
  const m1=stop!=='m0'; // V1.35.11 : M1 (arrêt optionnel) par défaut, M0 sur demande
  if(fag){
    return ['#MSG["MESURER (RESTE '+e+') - CORRECTION '+V+' : + = ENLEVER PLUS"]',
      m1?'M01':'M00',
      '#FLUSH',
      '$WHILE ABS['+V+'] > '+L,
      '#MSG["'+V+' HORS LIMITE (MAXI '+L+') - CORRIGER PUIS DEPART CYCLE"]',
      'M00',
      '#FLUSH',
      '$ENDWHILE',
      '#MSG["'+faoOpAscii(faoOpLabel(op,job))+'"]'];
  }
  return ['MSG("MESURER (RESTE '+e+') - CORRECTION '+V+'="<<'+V+'<<" : + = ENLEVER PLUS")',
    m1?'M1':'M0',
    'STOPRE',
    'CTRL'+n+':',
    'IF ABS('+V+')<='+L+' GOTOF CTRL'+n+'OK',
    'MSG("'+V+' HORS LIMITE (MAXI '+L+') - CORRIGER PUIS DEPART CYCLE")',
    'M0',
    'STOPRE',
    'GOTOB CTRL'+n,
    'CTRL'+n+'OK:',
    'MSG()'];
}
/* ----- cycle de perçage dialecte (P1-a) -----
   Mêmes valeurs que le déroulé G0/G1 (retrait = plan d'usinage de l'opération
   depuis 2026-10-08-002, plan de référence = ztop, profondeur = zbot) : la
   prévisualisation, l'estimation et le garde-fou « sous le brut » restent
   calés sur le déroulé.
   Siemens 840D : CYCLE81(RTP,RFP,SDIS,DP) / CYCLE83 (broche à va-et-vient,
   paramètres alignés sur PostPro/630-5axes.cps).
   Fagor 8065    : `G98 G81 X Y Z I F` / `G98 G83 X Y Z I J F` (aligné sur
   PostPro/fagor-8065.cps) + annulation `G80` (cycles modaux). */
function faoDrillCycle(op,job,oz,inFrame){
  if(!op||op.type!=='drill')return null;
  // repère d'opération incliné : déroulé G0/G1, sauf en CYCLE800 (job = posage vu par l'opération)
  if(!inFrame&&faoOpFrame(job,op))return null;
  if(op.cycle==='helix')return null; // fraisage hélicoïdal : émis en G1/G2/G3 comme un parcours
  if(op.cycle==='thmill')return null; // V1.3.34 : filetage à la fraise, idem
  if(op.cycle==='cskball')return null; // V1.8.25 : fraisure à la fraise boule, idem
  // 2026-10-15-011 : un plan PAR TROU (départ et fond propres — trous du modèle à
  // des hauteurs différentes), dans l'ordre optimisé. Saisie XY : comme avant.
  const plan=faoDrillPlan(op,job);
  if(!plan.length)return null;
  // retrait du cycle = plan d'usinage de l'opération, jamais sous un départ de trou
  const secuAbs=faoZoneSecu(op,job);
  const zTopMax=plan.reduce(function(m,p){return Math.max(m,p.rfp);},-Infinity);
  const RTP=Math.max(secuAbs,zTopMax+2)-oz;
  const cyc=op.cycle||'drill';
  const dwell=isFinite(+op.dwell)&&+op.dwell>0?+op.dwell:0;
  const holes=plan.map(function(p){
    const RFP=p.rfp-oz, DP=p.zTip-oz, span=p.rfp-p.zTip;
    let peck=(cyc==='peck'||cyc==='chip'||(!op.cycle&&+op.peck>0))?(isFinite(+op.peck)&&+op.peck>0?+op.peck:0):0;
    if(!(peck>0&&span>peck))peck=0;
    return {x:p.x,y:p.y,RFP:RFP,SDIS:Math.max(0,RTP-RFP),DP:DP,span:span,peck:peck};
  });
  const h0=holes[0];
  // compat : pts / RFP / DP / peck / span du 1er trou (anciens appelants, tests)
  const tT=faoToolById(job,op.toolId);
  return {holes:holes,pts:plan.map(function(p){return [p.x,p.y];}),RTP:RTP,RFP:h0.RFP,SDIS:h0.SDIS,DP:h0.DP,
    peck:h0.peck,span:h0.span,chip:cyc==='chip',dwell:dwell,
    ream:cyc==='ream', // V0.99.9 : alésage — CYCLE85 / G85, entrée et sortie en avance
    tap:cyc==='tap'?{p:(tT&&+tT.p>0)?+tT.p:1,lh:!!(tT&&tT.lh)}:null}; // lh : taraud à gauche (V0.33.3)
}
// Post unifié : un seul corps de programme, dialecte réduit à la tête/pied + style de ligne.
//  - Siemens 840D : lignes brutes, commentaires `;`, fin SUPA Z600 + parc machine
//  - Fagor 8065    : lignes numérotées `N##` (+5), commentaires `( … )`, retrait Z classique
// Plongée : le F de plongée ne s'applique qu'à la première plongée Z après un rapide —
// un pur déplacement XY garde l'avance de coupe (correctif du bug Fagor).
function faoPost(job,postId){
  if(job&&job.proc==='tour'&&typeof tourPost==='function')return tourPost(job);
  const id=postId||(job&&(job.machine||job.post))||'siemens630';
  const post=FAO_POSTS[id]||FAO_POSTS.siemens630||FAO_POSTS[Object.keys(FAO_POSTS)[0]];
  const fag=post.kind==='fagor';
  const ax3=post.axes===3; // machine sans axe rotatif : 3+2 jamais commandé
  const c800=!fag&&!ax3&&post.swivel!=='traori'; // 3+2 par CYCLE800 (défaut Siemens) ou TRAORI
  const name=faoProgName(job.name);
  const wcs=job.wcs||'G54';
  const OG=faoOriginPoint(job), OX=OG[0], OY=OG[1], OZ=OG[2], ox=OX, oy=OY, oz=OZ;
  // Repli : plan de dégagement du posage (aucune op ON -> groupe sans bloc).
  const retr=faoSafeZ(job);
  let retrPrev=retr; // V0.61.0 : plan de DÉGAGEMENT du groupe précédent (changement d'outil, fin de programme)
  // Indexation 3+2 (table C + B) : {0,0} = 3 axes strictement inchangé.
  const ORI=faoOrient(job), ori32=(ORI.b!==0||ORI.c!==0);
  const groups=faoJobMoves(job);
  const SEQ=faoSeqSafe(job); // rapids normalisés au plan de sécurité
  const safe=faoSafeZ(job);
  // Garde-fou : aucun move de coupe (G1/G2/G3) sous le fond du brut — signalé en
  // tête de programme (le opérateur le voit) et remonté dans le résultat (warns).
  const z0=(job&&job.stock&&isFinite(+job.stock.z0))?+job.stock.z0:0;
  let sousBrut=0, zMin=Infinity;
  groups.forEach(function(g){ g.blocks.forEach(function(b){ b.moves.forEach(function(m){
    if(!m.r&&isFinite(+m.z)&&+m.z<z0-1e-6){ sousBrut++; if(+m.z<zMin)zMin=+m.z; }
  });}); });
  const warns=[];
  if(sousBrut)warns.push(sousBrut+' move(s) de coupe sous le brut (Zmin '+
    faoFmtXYZ(zMin)+' < fond du brut '+faoFmtXYZ(z0)+')');
  if(ori32&&ax3)warns.push('3+2 (B'+ORI.b+' C'+ORI.c+') : '+post.label+' = machine 3 axes — indexation '+
    'IGNORÉE : B/C non commandés, programme émis en 3 axes (la pièce ne sera PAS inclinée). '+
    'Remettre 3 axes ou exporter sur Siemens.');
  // V1.5.31 : contrôle final — liaisons, rapides et copies de répétition du programme tel qu'il part
  try{ const GS=faoGardeSeq(job,SEQ); if(GS.length)warns.push('CONTRÔLE DE LA PIÈCE — la fraise entre dans la pièce : '+faoGardeSeqText(GS)); }catch(e){}
  const staleCh=(job.ops||[]).filter(function(o){
    return o&&o.on!==false&&((o.limit&&(o.limit.mode==='chain'||o.limit.mode==='sketch')&&o.limit.stale)||
      (o.limit2&&(o.limit2.mode==='chain'||o.limit2.mode==='sketch')&&o.limit2.stale)||(o.zlim&&o.zlim.stale));
  }).length;
  if(staleCh)warns.push(staleCh+' opération(s) : limite « chaîne »/« esquisse »/îlot/Z obsolète (arêtes du modèle '+
    'non retrouvées ou esquisse modifiée) — re-sélectionner / re-choisir avant export');
  const L=[], NUM=post.numbers; let n=NUM?+NUM.start||10:0;
  const nc=function(s){ if(NUM){ L.push('N'+n+' '+s); n+=+NUM.step||5; } else L.push(s); };
  const cmt=function(s){ L.push(fag?('( '+s+' )'):('; '+s)); };
  // avance MODALE : le mot F n'est écrit que lorsqu'il change (et après chaque changement d'outil)
  let fCur=null;
  const fw=function(v){ v=String(v); if(v===fCur)return ''; fCur=v; return ' F'+v; };
  const CO=post.coolant;
  const cool=(job.coolant==='off')?null:(job.coolant==='through'?CO.through:CO.flood);
  const HSC=faoHscReglage(job,post); // V0.99.92 : G501 / G500 du Fagor
  let hscCur=null; // ligne G501 en vigueur, null = G500
  // G40 (annule la compensation d'outil) + G80 (annule les cycles en canneau) en
  // entête : programme démarré proprement, jamais laissé d'un usage précédent.
  if(fag){
    L.push('('+name+' - ConceptCAD FAO '+FAO_VER+' - '+post.label+' - '+faoToday()+')');
    L.push('('+faoOriginLabel(job)+' - origine '+wcs+')');
    if(warns.length)cmt('ATTENTION : '+warns.join(' ; '));
    nc('G71 G40 G80 G17 G90 G94 '+wcs);
  }else{
    L.push('; %_N_'+name+'_MPF');
    L.push('; ConceptCAD FAO '+FAO_VER+' — '+post.label+' — '+faoToday());
    L.push('; Origine '+wcs+' : '+faoOriginLabel(job)+
      ' ('+faoFmtXYZ(ox)+','+faoFmtXYZ(oy)+','+faoFmtXYZ(oz)+')');
    if(warns.length)cmt('ATTENTION : '+warns.join(' ; '));
    if(post.workpiece!==false){ const wp=faoWorkpieceBox(job,ox,oy,oz); if(wp)nc(wp); }
    nc('G71');
    nc('G40 G80 G17 G90 G94 '+wcs);
  }
  // 3+2 : indexation de table AVANT tout usinage. Siemens : TRAORI(1) — le
  // contrôleur transforme XYZ (arcs et cycles restent dans le repère pièce).
  // Fagor 8065 = machine 3 AXES uniquement : aucun axe rotatif — ne JAMAIS
  // commander B/C (alarme CN) ni laisser croire à une inclinaison : à plat.
  if(ori32&&!c800){ // CYCLE800 : pivotement après le changement d'outil (comme le post Fusion)
    if(ax3){
      cmt('3+2 : B'+faoFmtXYZ(ORI.b)+' C'+faoFmtXYZ(ORI.c)+
        ' demandé — machine 3 axes : B/C NON commandés, usinage à plat (voir avertissement)');
    }else{
      nc('TRAORI(1)');
      nc('G0 B'+faoFmtXYZ(ORI.b)+' C'+faoFmtXYZ(ORI.c));
    }
  }
  // V0.89.0 : comme le post Fusion (onSection, 1re opération) : plan de travail remis à plat en début de
  // programme (_DIR 0), la table ne reste jamais inclinée d'un programme précédent
  if(c800){ faoPostLines(post.swivelRetract,{}).forEach(nc); nc(faoCycle800(post,{a:0,b:0,c:0},0)); }
  // V1.35.10 : contrôle de cote — variables de correction annoncées en tête ; remises à zéro, sauf
  // « correction gardée » (série de pièces identiques : la valeur de la pièce précédente sert encore)
  let ctrlN=0, ctrlIncl=false;
  {
    const vus={};
    (job.ops||[]).forEach(function(o){
      if(!o||o.on===false||faoFinPere(o)||faoSeul(o)==='eb'||faoSeulSaute(job,o))return;
     ['murs','fond'].forEach(function(bloc){ // V1.35.14 : une variable pour les parois, une pour le fond
      if(!faoCtrlOnB(o,bloc))return;
      const V=faoCtrlVarNom(post,o,bloc),cle=(o.id||1)+bloc;
      if(vus[V]){ if(vus[V]!==cle)warns.push('Contrôle de cote : la variable '+V+' sert deux fois — donnez un numéro différent à chaque correction'); return; }
      vus[V]=cle;
      cmt('CONTROLE DE COTE : '+V+' = correction '+(bloc==='fond'?'du fond, en mm en Z':'de la derniere passe, en mm par paroi')+', + = enlever plus, maxi '+String(+faoCtrlMax(o).toFixed(3))+
        ' - '+faoOpAscii(faoOpLabel(o,job))+(o.ctrlKeep?' - VALEUR GARDEE, non remise a zero':''));
      if(!o.ctrlKeep)nc(V+'=0');
     });
    });
  }
  // V1.38.9 (vérification du 22/12, Fred : « on règle les 4 points ») : en CYCLE800 la broche vient d'être dégagée en haut
  // (retrait machine de la fiche) ; cette ligne la faisait REDESCENDRE en Z seul au plan de sécurité, à l'endroit du
  // dégagement, avec l'outil encore en broche, avant le premier changement d'outil. La première approche de chaque
  // outil se fait déjà en deux temps (X Y en haut, puis Z).
  if(!c800)nc('G0 Z'+faoFmtXYZ(safe-oz)); // plan de sécurité : Z seul avant tout déplacement XY
  let qi=0, prev=null, wcsCur=wcs;
  // 2026-10-16-020 : orientation 3+2 PAR OPÉRATION (repère propre de l'opération) ;
  // l'ancien 3+2 du posage reste l'orientation par défaut.
  let oriCur={b:ORI.b,c:ORI.c}, traOn=ori32&&!ax3&&!c800, fagWarn=false;
  // CYCLE800 : plan courant ('0,0,0' = à plat) ; null = à recommander (après un changement d'outil)
  let swCur=c800?null:'0,0,0', swUsed=false; // V0.89.0 : null = plan de la 1re opération toujours commandé
  // _DIR de CYCLE800 : solution choisie par la CN parmi les deux possibles (fiche machine swivelDir, +1 par défaut comme le post Fusion)
  const swDir=post.swivelDir===-1?-1:1;
  // V0.99.9 : après un pivotement (retrait SUPA Z puis X de la fiche machine, CYCLE800), le premier
  // rapide se fait en DEUX temps : X Y à la hauteur du retrait, puis Z — jamais en diagonale vers la pièce
  // V0.99.10 : juste après un pivotement du plateau (dégagement SUPA Z puis X, CYCLE800), la 1re
  // approche se fait en deux temps : G0 X Y au-dessus, puis G0 Z (jamais en diagonale vers la pièce)
  let swJust=false;
  const swOut=function(S,dir){ faoPostLines(post.swivelRetract,{}).forEach(nc); nc(faoCycle800(post,S,dir===undefined?swDir:dir)); swJust=true; };
  const g0=function(X,Y,Z,ex){ if(swJust){ swJust=false; nc('G0 '+X+' '+Y+(ex||'')); nc('G0 '+Z); } else nc('G0 '+X+' '+Y+' '+Z+(ex||'')); };
  groups.forEach(function(g,gi){
    const t=g.tool;
    const S=faoFmtS(t.s), F=faoFmtF(t.f), FP=faoFmtF(t.plunge);
    // Plan de dégagement du groupe en cours = plan de sa 1re opération (hérité
    // du posage sinon) — 2026-10-08-002, plans par opération.
    let retrCur=retr;
    for(let bi=0;bi<(g.blocks||[]).length;bi++){
      const qb=g.blocks[bi]&&g.blocks[bi].op;
      if(qb&&qb.on!==false){ retrCur=faoClearAbs(qb,job); break; }
    }
    if(gi>0){ nc(CO.off);
      if(hscCur){ nc('G500'); hscCur=null; } // post Fusion : HSC coupé avant le dégagement du changement d'outil
      if(c800&&swUsed&&swCur!=='0,0,0')faoPostLines(post.swivelRetract,{}).forEach(nc); // plan incliné : retrait machine
      else nc('G0 Z'+faoFmtXYZ(retrPrev-oz));
      // V1.35.11 : arrêt optionnel M1 entre l'ébauche et sa finition à la fraise de finition (avant le changement d'outil)
      const q0=(g.blocks[0]||{}).op;
      if(q0&&q0.finDe){ cmt('ARRET OPTIONNEL AVANT LA FINITION'); faoPostLines(post.spindleStop||(fag?'M05':'M5'),{}).forEach(nc); nc(fag?'M01':'M1'); }
    }
    if(c800)swCur=null; // V0.89.0 : plan recommandé après CHAQUE changement d'outil, à plat compris (post Fusion)
    fCur=null;
    retrPrev=retrCur;
    const toolF=faoToolById(job,t.id)||{};
    cmt('OUTIL T'+(t.num||1)+' '+faoKindLabel(toolF.kind)+
      ' D'+faoFmtXYZ(t.d)+' S'+S+' F'+F);
    faoPostLines(post.toolChange,{T:t.num||1,NAME:name}).forEach(nc);
    faoPostLines(post.spindle,{S:S}).forEach(nc);
    if(cool)nc(cool);
    let sCur=S, bInG=0;
    g.blocks.forEach(function(b){
      // 2026-10-15-010 : conditions de coupe de CETTE opération (fiche outil ou
      // surcharge de l'opération). Par défaut identiques au groupe → sortie inchangée.
      const CB=b.cut||faoOpCutting(b.op,job);
      const SB=faoFmtS(CB.s), F=faoFmtF(CB.f), FP=faoFmtF(CB.plunge), FE=faoFmtF(CB.entry), FR=faoFmtF(CB.retract);
      // V1.7.4 : retours dans le vide du Trochoïdal — à l'avance de liaison (m.lk) ou en G0 au fond (m.g0)
      const FL=(b.op&&b.op.type==='troch'&&typeof faoTrFLiaison==='function')?faoFmtF(faoTrFLiaison(b.op,job)):F;
      if(SB!==sCur){ nc('S'+SB); sCur=SB; }
      // V0.95.3 : copie d'une répétition — origine propre (G55…) et libellé
      if(b.xf&&b.xf.wcs&&b.xf.wcs!==wcsCur){ nc('G0 Z'+faoFmtXYZ(safe-OZ)); nc(b.xf.wcs); wcsCur=b.xf.wcs; if(prev)prev={x:prev.x,y:prev.y,z:safe}; }
      else if(!(b.xf&&b.xf.wcs)&&wcsCur!==wcs){ nc('G0 Z'+faoFmtXYZ(safe-OZ)); nc(wcs); wcsCur=wcs; if(prev)prev={x:prev.x,y:prev.y,z:safe}; }
      // V0.99.92 : HSC Fagor de l'opération. Changement avec le même outil : dégagement d'abord
      // (le post Fusion remonte avant G500 / G501), puis G500 et le nouveau G501.
      if(fag){
        const hW=faoHscBloc(HSC,b.op);
        if(hW!==hscCur){
          if(bInG>0&&prev){
            const zr=Math.max(b.op?faoClearAbs(b.op,job):retr,+prev.z);
            nc('G0 Z'+faoFmtXYZ(zr-OZ)); prev={x:prev.x,y:prev.y,z:zr};
          }
          if(hscCur)nc('G500');
          if(hW)nc(hW);
          hscCur=hW;
        }
      }
      // V1.35.11 : finition liée faite avec la même fraise que ce qui précède — arrêt optionnel M1 avant elle
      if(bInG>0&&b.op&&b.op.finDe&&!(b.k>0)){
        cmt('ARRET OPTIONNEL AVANT LA FINITION');
        const zr=Math.max(faoClearAbs(b.op,job),prev?+prev.z:-1/0);
        if(prev&&+prev.z<zr-1e-9){ nc('G0 Z'+faoFmtXYZ(zr-OZ)); prev={x:prev.x,y:prev.y,z:zr}; }
        if(cool)nc(CO.off);
        faoPostLines(post.spindleStop||(fag?'M05':'M5'),{}).forEach(nc);
        nc(fag?'M01':'M1');
        faoPostLines(post.spindle,{S:sCur}).forEach(nc);
        if(cool)nc(cool);
        fCur=null;
      }
      bInG++;
      cmt(faoOpLabel(b.op,job)+(b.n>1?(' - copie '+(b.k+1)+'/'+b.n+(b.xf?' ('+b.xf.lab+')':'')):''));
      // 2026-10-13-007 : #MSG par opération sur Fagor (rétro-ingénierie
      // cav.txt : N60 #MSG["OPT1: Paroies"]) — l'opérateur voit l'opération
      // en cours sur la CN. Sanitisé ASCII, sans G1 ni F (parité post intacte).
      if(fag){ try{ nc('#MSG["'+faoOpAscii(faoOpLabel(b.op,job))+'"]'); }catch(e){} }
      const frB=(c800&&b.op)?faoOpFrame(job,b.op):null; // CYCLE800 : coordonnées dans le plan de l'opération
      let ox=OX, oy=OY, oz=OZ, toB=null, joB=job;
      if(c800){
        const SW=frB?faoSwivelZYX(frB.rel.X,frB.rel.Y,frB.rel.Z):(ori32?{a:0,b:0-ORI.b,c:0-ORI.c}:{a:0,b:0,c:0});
        const key=SW.a+','+SW.b+','+SW.c;
        if(key!==swCur){
          swOut(SW); swUsed=true;
          swCur=key;
        }
        if(frB){
          const X=frB.rel.X,Y=frB.rel.Y,Z=frB.rel.Z;
          toB=function(m){ const d0=+m.x-OX,d1=+m.y-OY,d2=+m.z-OZ;
            return {x:X[0]*d0+X[1]*d1+X[2]*d2,y:Y[0]*d0+Y[1]*d1+Y[2]*d2,z:Z[0]*d0+Z[1]*d1+Z[2]*d2}; };
          ox=0;oy=0;oz=0;joB=faoOpJob(job,b.op,frB);
        }
      }
      const OB=c800?oriCur:(faoOpBC(job,b.op)||{b:ORI.b,c:ORI.c});
      if(OB.b!==oriCur.b||OB.c!==oriCur.c){
        if(ax3){
          cmt('3+2 : B'+faoFmtXYZ(OB.b)+' C'+faoFmtXYZ(OB.c)+' demandé — machine 3 axes : B/C NON commandés');
          if(!fagWarn){ fagWarn=true; warns.push('Repère d’opération incliné : '+post.label+' = machine 3 axes — orientation B/C ignorée à l’export.'); }
        }else{
          const zr=Math.max(safe,prev?+prev.z:safe); // déjà au-dessus après un 3+2 : ne pas redescendre
          nc('G0 Z'+faoFmtXYZ(zr-oz)); // dégagement AVANT de réorienter l'outil
          if(prev)prev={x:prev.x,y:prev.y,z:zr};
          if(OB.b!==0||OB.c!==0){
            if(!traOn){ nc('TRAORI(1)'); traOn=true; }
            nc('G0 B'+faoFmtXYZ(OB.b)+' C'+faoFmtXYZ(OB.c));
          }else{
            nc('G0 B0 C0');
            if(traOn){ nc('TRAFOOF'); traOn=false; }
          }
        }
        oriCur={b:OB.b,c:OB.c};
      }
      const sq=SEQ[qi++]||{moves:b.moves};
      // P1-a : perçage émis en cycle dialecte — le déroulé G0/G1 reste la
      // source prévisualisation/estimation/garde-fou mais n'est pas écrit ici.
      let DC=faoDrillCycle(b.op,joB,oz,!!toB);
      if(DC&&faoXfGeo(b.xf)){ // copie déplacée d'un perçage : trous transformés (V0.99.73 : aussi dans une autre origine)
        const X=b.xf;
        DC=Object.assign({},DC,{
          holes:(DC.holes||[]).map(function(H){ const p=faoXfPt(X,+H.x,+H.y); return Object.assign({},H,{x:p[0],y:p[1]}); }),
          pts:(DC.pts||[]).map(function(q){ const p=faoXfPt(X,+q[0],+q[1]); return [p[0],p[1]].concat(q.slice(2)); })});
      }
      if(DC){
        // 2026-10-15-011 : départ (RFP) et fond (DP) PAR TROU ; temporisation (G82 /
        // CYCLE82, CYCLE83 DTB) ; brise-copeaux : CYCLE83 VARI=0 (Siemens), passes
        // explicites G1/G0 sur Fagor (syntaxe G73 8065 à confirmer en atelier).
        // V0.33.3 : taraud à gauche — Fagor : broche en sens inverse (M04) le temps du cycle, le
        // G84 inverse à son tour au fond pour ressortir ; Siemens : pas négatif dans CYCLE84.
        const tapLH=!!(DC.tap&&DC.tap.lh);
        // V0.61.0 : approche du premier trou par le dégagement, comme toute opération
        if(prev&&!toB&&DC.holes&&DC.holes.length){
          const zA=faoClearAbs(b.op,job);
          const zD='Z'+faoFmtXYZ(Math.max(zA,+prev.z)-oz),xD='X'+faoFmtXYZ(+DC.holes[0].x-ox),yD='Y'+faoFmtXYZ(+DC.holes[0].y-oy);
          if(swJust)g0(xD,yD,zD); // V1.37.1 : après le dégagement machine, X Y en haut puis Z, jamais de traversée au plan de sécurité
          else{ nc('G0 '+zD); nc('G0 '+xD+' '+yD); }
        }
        if(fag&&tapLH)nc('M04');
        (DC.holes||[]).forEach(function(H){
          const X='X'+faoFmtXYZ(+H.x-ox), Y='Y'+faoFmtXYZ(+H.y-oy);
          const DTB=DC.dwell>0?faoFmtXYZ(DC.dwell):'';
          if(DC.tap){
            // 2026-10-15-013 : TARAUDAGE RIGIDE (F = pas × S). Siemens : CYCLE84 avec
            // PIT = pas (positif = filet à droite, NÉGATIF = à gauche), SDAC=3 (M3 après cycle), SST = SST1 = S.
            // Fagor 8065 : G84 rigide (R1) — syntaxe à valider sur la machine.
            if(fag){
              nc('G98 G84 '+X+' '+Y+' Z'+faoFmtXYZ(DC.RTP)+' I'+faoFmtXYZ(H.DP)+' K0 R1'+fw(F));
            }else{
              g0(X,Y,'Z'+faoFmtXYZ(DC.RTP));
              nc('CYCLE84('+faoFmtXYZ(DC.RTP)+', '+faoFmtXYZ(H.RFP)+', '+faoFmtXYZ(H.SDIS)+', '+faoFmtXYZ(H.DP)+', , '+DTB+', 3, , '+(tapLH?'-':'')+faoFmtXYZ(DC.tap.p)+', 0, '+SB+', '+SB+')');
            }
            return;
          }
          if(DC.ream){
            // V0.99.9 : ALÉSAGE — Fagor 8065 : G85 (entrée en avance, temporisation K, sortie en avance).
            // Siemens 840D : CYCLE85(RTP, RFP, SDIS, DP, DPR, DTB, FFR, RFF) — FFR = RFF = F d'alésage.
            if(fag){
              nc('G98 G85 '+X+' '+Y+' Z'+faoFmtXYZ(DC.RTP)+' I'+faoFmtXYZ(H.DP)+(DC.dwell>0?' K'+faoFmtXYZ(DC.dwell):'')+fw(F));
            }else{
              g0(X,Y,'Z'+faoFmtXYZ(DC.RTP),fw(F));
              nc('CYCLE85('+faoFmtXYZ(DC.RTP)+', '+faoFmtXYZ(H.RFP)+', '+faoFmtXYZ(H.SDIS)+', '+faoFmtXYZ(H.DP)+', , '+DTB+', '+F+', '+F+')');
            }
            return;
          }
          if(fag){
            if(H.peck&&DC.chip){
              nc('G0 '+X+' '+Y+' Z'+faoFmtXYZ(DC.RTP));
              nc('G0 Z'+faoFmtXYZ(H.RFP+Math.min(2,H.SDIS)));
              let z=H.RFP;
              while(z>H.DP+1e-6){
                z=Math.max(H.DP,z-H.peck);
                nc('G1 Z'+faoFmtXYZ(z)+fw(FP));
                if(z>H.DP+1e-6)nc('G0 Z'+faoFmtXYZ(z+0.5));
              }
              if(DC.dwell>0)nc('G4 K'+faoFmtXYZ(DC.dwell));
              nc('G0 Z'+faoFmtXYZ(DC.RTP));
            }else if(H.peck){
              // V0.45.2 : le 8065 perce J passes de I DEPUIS le plan de référence Z (manuel
              // cycles fixes ·M·, G83) — la course part de RTP, pas du dessus du trou (trous
              // trop courts de RTP − RFP avant) ; passes jamais plus longues que le pas demandé.
              const run=DC.RTP-H.DP;
              const pl=Math.max(Math.ceil(run/H.peck-1e-9),1);
              const inc=-(run/pl);
              nc('G98 G83 '+X+' '+Y+' Z'+faoFmtXYZ(DC.RTP)+
                ' I'+faoFmtXYZ(inc)+' J'+pl+(DC.dwell>0?' K'+faoFmtXYZ(DC.dwell):'')+fw(FP));
            }else if(DC.dwell>0){
              // V0.45.2 : sur le 8065, G82 = perçage à pas VARIABLE ; la temporisation au
              // fond est le K du G81 (manuel cycles fixes ·M·, comme le post Fusion).
              nc('G98 G81 '+X+' '+Y+' Z'+faoFmtXYZ(DC.RTP)+
                ' I'+faoFmtXYZ(H.DP)+' K'+faoFmtXYZ(DC.dwell)+fw(FP));
            }else{
              nc('G98 G81 '+X+' '+Y+' Z'+faoFmtXYZ(DC.RTP)+
                ' I'+faoFmtXYZ(H.DP)+fw(FP));
            }
          }else{
            // F de plongée sur chaque G0 : séquence d'avances identique au Fagor.
            g0(X,Y,'Z'+faoFmtXYZ(DC.RTP),fw(FP));
            nc(H.peck
              ? 'CYCLE83('+faoFmtXYZ(DC.RTP)+', '+faoFmtXYZ(H.RFP)+', '+
                faoFmtXYZ(H.SDIS)+', '+faoFmtXYZ(H.DP)+', , '+
                faoFmtXYZ(H.RFP-H.peck)+', , 0, '+DTB+', , 1, '+(DC.chip?'0':'1')+', , '+
                faoFmtXYZ(H.peck)+', 0, 0, 0)'
              : (DC.dwell>0
                ? 'CYCLE82('+faoFmtXYZ(DC.RTP)+', '+faoFmtXYZ(H.RFP)+', '+
                  faoFmtXYZ(H.SDIS)+', '+faoFmtXYZ(H.DP)+', , '+DTB+')'
                : 'CYCLE81('+faoFmtXYZ(DC.RTP)+', '+faoFmtXYZ(H.RFP)+', '+
                  faoFmtXYZ(H.SDIS)+', '+faoFmtXYZ(H.DP)+', )'));
          }
        });
        if(fag)nc('G80'); // Fagor : les cycles sont modaux, annulation obligatoire
        if(fag&&tapLH)nc('M03'); // broche rendue à droite pour la suite
        // La machine repose au plan du cycle (dessus + sortie) sur le dernier trou.
        if(DC.pts.length){
          const lp=DC.pts[DC.pts.length-1];
          prev={x:+lp[0],y:+lp[1],z:faoZoneSecu(b.op,joB)};
          if(toB){ const w=faoPtOpToPos(frB,[prev.x,prev.y,prev.z]); prev={x:w[0],y:w[1],z:w[2]}; }
        }
        return;
      }
      // V1.38.1 : après un pivotement ou un changement d'outil (dégagement machine, swJust), l'approche va droit
      // au-dessus de l'entrée. La séquence repasse par la fin de l'opération précédente, au dégagement du POSAGE :
      // vue du plan incliné, cette hauteur peut être dans la pièce. Départ = dernier des premiers rapides
      // au-dessus du plan de retrait de l'opération, selon SON Z ; aucun assez haut : rien n'est sauté.
      let iDeb=0;
      if(swJust&&b.op){
        const zH=toB?Math.max(faoClearAbs(b.op,joB),faoRetractAbs(b.op,joB)):faoClearAbs(b.op,job);
        for(let i=0;i<sq.moves.length&&sq.moves[i]&&sq.moves[i].r;i++){
          const q=sq.moves[i],z=toB?faoToF(frB,faoToW(frB.P,[+q.x,+q.y,+q.z]))[2]:+q.z;
          if(z>=zH-1e-6)iDeb=i;
        }
      }
      let first=true;
      if(toB&&!ctrlIncl&&b.op&&(faoCtrlOn(b.op)||faoCtrlFOn(b.op))&&sq.moves.some(function(m){ return m.ctl===2||m.ctl===-2||m.ctz===2; })){
        ctrlIncl=true;
        warns.push('Contrôle de cote : pas écrit pour une opération en plan incliné — les passes de finition s’enchaînent sans arrêt ni variable');
      }
      if(toB){
        // CYCLE800 : mouvements ramenés dans le plan incliné ; un arc de l'opération (linéarisé
        // dans le posage) redevient un seul G2/G3 quand tous ses segments sont là, dans l'ordre
        const emit=function(m){
          const mm=toB(m);
          // V1.3.18 : correcteur « Machine » — écart du point programmé (plan XY de l'opération)
          const Aq=(typeof faoArcOf!=='undefined')?faoArcOf.get(m):null;
          if(Aq&&Aq.src&&Aq.src.pgk&&Aq.src.arc){
            const cx=Aq.from.x+(+Aq.src.arc.i||0), cy=Aq.from.y+(+Aq.src.arc.j||0), k=+Aq.src.pgk;
            mm.x=cx+(mm.x-cx)*k; mm.y=cy+(mm.y-cy)*k;
          }else if(m.pgd&&!m.arc){ mm.x+=+m.pgd[0]||0; mm.y+=+m.pgd[1]||0; }
          const X='X'+faoFmtXYZ(mm.x), Y='Y'+faoFmtXYZ(mm.y), Z='Z'+faoFmtXYZ(mm.z);
          if(m.r){ g0(X,Y,Z); first=true; }
          else if(m.g0){ nc('G0 '+X+' '+Y+' '+Z); first=false; } // (au fond, dans le vidé : pas de plongée après)
          else if(m.lk){ swJust=false; nc('G1 '+X+' '+Y+' '+Z+fw(FL)); first=false; }
          else if(m.cmp){ swJust=false; nc(m.cmp+' G1 '+X+' '+Y+' '+Z+fw(F)); first=false; }
          else{
            const plunge=first&&/Z/.test(Z);
            const up=!plunge&&prev&&Math.abs(m.x-prev.x)<1e-6&&Math.abs(m.y-prev.y)<1e-6&&m.z>prev.z+1e-6;
            swJust=false; nc('G1 '+X+' '+Y+' '+Z+fw(plunge?FP:(m.ent?FE:(up?FR:F))));
            first=false;
          }
          prev=m;
        };
        let buf=null;
        const flush=function(){ if(buf){ const q=buf; buf=null; q.forEach(emit); } };
        sq.moves.forEach(function(m,mi){
          if(mi<iDeb)return;
          const A=(typeof faoArcOf!=='undefined')?faoArcOf.get(m):null;
          if(!A||(buf&&buf.src!==A.src))flush();
          if(!A){ emit(m); return; }
          if(!buf){ buf=[]; buf.src=A.src; buf.from=prev; }
          buf.push(m);
          if(!A.last)return;
          const q=buf; buf=null;
          const p0=q.from?toB(q.from):null, s0=A.from;
          if(p0&&q.length===A.n&&Math.hypot(p0.x-s0.x,p0.y-s0.y,p0.z-s0.z)<1e-4){
            nc(faoArcWords(faoCompProg(A.src,A.from),0,0,0)+fw(A.src.ent?FE:F)); first=false; prev=m;
          }else q.forEach(emit);
        });
        flush();
        return;
      }
      // V1.35.10 : contrôle de cote — décalage de chaque point de la dernière passe, et place de l'arrêt
      // (au premier rapide qui mène à la dernière passe : la fraise remonte d'abord au dégagement)
      const CT=(b.op&&faoCtrlOn(b.op))?faoCtrlPlan(sq.moves,prev,faoCtrlMax(b.op)):null;
      const CV=(CT&&CT.size)?faoCtrlVarNom(post,b.op):null;
      const CF=(b.op&&faoCtrlFOn(b.op)&&sq.moves.some(function(q){ return q.ctz===2; }))?faoCtrlVarNom(post,b.op,'fond'):null; // V1.35.14 : fond, correction en Z
      let ctStop=-1,czStop=-1;
      if(CF){
        czStop=sq.moves.findIndex(function(q){ return !q.r&&q.ctz===2; });
        while(czStop>0&&sq.moves[czStop-1].r)czStop--;
      }
      if(CV){
        ctStop=sq.moves.findIndex(function(q){ return !q.r&&(q.ctl===2||q.ctl===-2); });
        while(ctStop>0&&sq.moves[ctStop-1].r)ctStop--;
      }
      // pause : remontée au dégagement, arrosage et broche arrêtés, lignes de l'arrêt, puis tout repart
      const pause=function(lignes){
        const zr=Math.max(faoClearAbs(b.op,job),prev?+prev.z:-1/0);
        if(prev&&+prev.z<zr-1e-9){ nc('G0 Z'+faoFmtXYZ(zr-oz)); prev={x:prev.x,y:prev.y,z:zr}; }
        if(hscCur)nc('G500');
        if(cool)nc(CO.off);
        faoPostLines(post.spindleStop||(fag?'M05':'M5'),{}).forEach(nc);
        lignes.forEach(nc);
        faoPostLines(post.spindle,{S:sCur}).forEach(nc);
        if(cool)nc(cool);
        if(hscCur)nc(hscCur);
        fCur=null;
      };
      // V1.35.11 : arrêt optionnel M1 entre l'ébauche et la finition faite par la même fraise (mouvements m.fi :
      // tour de finition du contour, finition à part du trochoïdal) — pas avec le contrôle de cote, qui a son arrêt
      let m1Stop=-1;
      if(!CV&&!CF&&b.op&&!b.op.finDe){
        const jf=sq.moves.findIndex(function(q){ return !q.r&&q.fi; });
        if(jf>0&&sq.moves.slice(0,jf).some(function(q){ return !q.r; })){ m1Stop=jf; while(m1Stop>0&&sq.moves[m1Stop-1].r)m1Stop--; }
      }
      sq.moves.forEach(function(m0,mi){
        if(mi===czStop)pause(faoCtrlArret(post,CF,faoCtrlMax(b.op),b.op.ctrlStop,b.op,job,++ctrlN,'fond'));
        if(mi===ctStop)pause(faoCtrlArret(post,CV,faoCtrlMax(b.op),b.op.ctrlStop,b.op,job,++ctrlN));
        if(mi===m1Stop){
          const p0=prev;
          cmt('ARRET OPTIONNEL AVANT LA FINITION');
          pause([fag?'M01':'M1']);
          if(!m0.r&&p0&&prev&&+p0.z<+prev.z-1e-9){ // finition enchaînée sans rapide : retour au point quitté, la fin en avance
            if(+p0.z+1<+prev.z-1e-9)nc('G0 Z'+faoFmtXYZ(+p0.z+1-oz));
            nc('G1 Z'+faoFmtXYZ(+p0.z-oz)+fw(FP));
            prev=p0;
          }
        }
        if(mi<iDeb)return;
        // V1.3.18 : correcteur d'outil (alésage fraisé) — G41 / G40 et point programmé
        const m=faoCompProg(m0,prev), CW=m0.cmp?m0.cmp+' ':'';
        const KE=CV?CT.get(m0):null;
        // V0.61.0 : rapides déjà normalisés par faoSeqSafe (dégagement + liaisons).
        const X=KE?faoCtrlMot('X',m.x-ox,KE.k[0],CV,fag):'X'+faoFmtXYZ(m.x-ox), Y=KE?faoCtrlMot('Y',m.y-oy,KE.k[1],CV,fag):'Y'+faoFmtXYZ(m.y-oy);
        const Zv=function(z){ return (CF&&m0.ctz===2)?faoCtrlMot('Z',z-oz,-1,CF,fag):'Z'+faoFmtXYZ(z-oz); }, Z=Zv(m.z); // + = plus profond
        if(!m.r)swJust=false;
        if(m.r){ g0(X,Y,Z); first=true; } // V1.37.1 : après le dégagement machine, X Y en haut puis Z (Fred : « Oui en 2 temps alors ! »)
        else if(m.g0){ nc('G0 '+X+' '+Y+' '+Z); first=false; } // V1.7.4 : retour en rapide au fond (pas de plongée après)
        else if(m.lk){ nc('G1 '+X+' '+Y+' '+Z+fw(FL)); first=false; }
        else if(m.arc&&KE&&KE.lin){ // arc dont les bouts ne restent pas sur un même cercle une fois décalés : en cordes
          KE.lin.forEach(function(q){ nc('G1 '+faoCtrlMot('X',q.x-ox,q.k[0],CV,fag)+' '+faoCtrlMot('Y',q.y-oy,q.k[1],CV,fag)+' '+Zv(q.z)+fw(m.ent?FE:F)); });
          first=false;
        }
        else if(m.arc&&KE){ // centre inchangé : I J suivent le départ décalé
          nc((m.arc.cw?'G2 ':'G3 ')+X+' '+Y+' '+Z+' '+faoCtrlMot('I',m.arc.i,KE.kc[0]-KE.ks[0],CV,fag)+' '+faoCtrlMot('J',m.arc.j,KE.kc[1]-KE.ks[1],CV,fag)+fw(m.ent?FE:F));
          first=false;
        }
        else if(m.arc&&CF&&m0.ctz===2){ nc((m.arc.cw?'G2 ':'G3 ')+X+' '+Y+' '+Z+' I'+faoFmtXYZ(m.arc.i)+' J'+faoFmtXYZ(m.arc.j)+fw(m.ent?FE:F)); first=false; }
        else if(m.arc){ nc(faoArcWords(m,ox,oy,oz)+fw(m.ent?FE:F)); first=false; }
        else if(CW){ nc(CW+'G1 '+X+' '+Y+' '+Z+fw(F)); first=false; }
        else{
          // première plongée après un rapide : avance de plongée ; mouvement d'entrée
          // (rampe, hélice, approche) : F entrée ; remontée verticale : F remontée ;
          // sinon avance de coupe.
          const plunge=first&&/Z/.test(Z);
          const up=!plunge&&prev&&Math.abs(m.x-prev.x)<1e-6&&Math.abs(m.y-prev.y)<1e-6&&m.z>prev.z+1e-6;
          nc('G1 '+X+' '+Y+' '+Z+fw(plunge?FP:(m.ent?FE:(up?FR:F))));
          first=false;
        }
        prev=m0; // centre outil : base des arcs programmés suivants
      });
    });
  });
  // 3+2 : annuler la transformation AVANT les coordonnées machine de fin (SUPA/park).
  if(traOn)nc('TRAFOOF');
  if(hscCur)nc('G500'); // V0.99.92 : HSC coupé en fin de programme (post Fusion : onClose)
  nc(CO.off);
  if(c800&&swCur!=='0,0,0')swOut({a:0,b:0,c:0}); // table remise à plat (post Fusion : onClose)
  // fin de la fiche machine (Fagor : retrait + #MSG[""] qui efface le message op — cav.txt N243150 ;
  // Siemens : SUPA Z600 + parc machine)
  faoPostLines(post.end,{ZRETR:faoFmtXYZ(retrPrev-oz),NAME:name}).forEach(nc);
  return {code:L.join('\n')+'\n', ext:post.ext, warns:warns};
}

function faoOpAscii(s){
  // 2026-10-13-007 : libellé sanitisé ASCII pour #MSG Fagor (rétro-ingénierie
  // cav.txt : #MSG["OPT1: Paroies"]) — la CN n'aime ni les accents ni les
  // guillemets dans les messages.
  try{
    return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[#"\r\n]/g,' ').slice(0,64);
  }catch(e){ return String(s||'').replace(/[^\x20-\x7e]/g,' ').slice(0,64); }
}
function faoOpLabel(op,job){
  if(!op)return '?';
  const t=op.type;
  const tool=job?faoToolById(job,op.toolId):null;
  // V0.99.96 : correction de Ø (outil + opération) rappelée dans le libellé et le programme
  const dc=(tool&&typeof faoOpDCor==='function')?faoOpDCor(op,tool):0;
  const tag=tool?(' [T'+tool.num+' D'+tool.d+(dc?(' corr '+(dc>0?'+':'')+dc):'')+']'):'';
  const off=(op&&op.on===false)?' (désactivée)':'';
  const RA=faoRA(op||{});
  if(typeof op.name==='string'&&op.name.trim())return op.name.trim()+tag+off; // V1.5.20 : nom choisi par l'utilisateur
  const ra=((op&&(op.type==='pocket'||op.type==='contour'||op.type==='rough3d'||op.type==='facing'))&&(RA.radial>0||RA.axial>0))?(' R'+RA.radial+' A'+RA.axial):'';
  const lim=((op&&op.limit&&(op.limit.mode==='rect'||((op.limit.mode==='chain'||op.limit.mode==='sketch')&&(op.limit.loop||[]).length>=3)))
    ?' [limite]'+(op.limit.stale?'⚠':''):'')
    +((op&&op.limit2&&(op.limit2.mode==='rect'||((op.limit2.mode==='chain'||op.limit2.mode==='sketch')&&(op.limit2.loop||[]).length>=3)))
    ?' [îlot]'+(op.limit2.stale?'⚠':''):'')
    +((op&&op.zlim)?' [Z]'+(op.zlim.stale?'⚠':''):'')
    +((op&&Array.isArray(op.protect)&&op.protect.length)?' ['+op.protect.length+' intouchable'+(op.protect.length>1?'s':'')+']':'')
    +((op&&op.type==='geofinish'&&Array.isArray(op.faces)&&op.faces.length)?' ['+op.faces.length+' usinable'+(op.faces.length>1?'s':'')+']':'');
  if(t==='facing')return 'Surfaçage Z='+op.z+tag+off+ra+lim;
  if(t==='pocket'&&faoPocketAdapt(op)&&op.finDe)return 'Finition de la poche '+op.ztop+' -> '+op.zbot+(op.finFond?(op.finMurs===false?' fond':' parois + fond'):' parois')+tag+off+lim;
  if(t==='pocket'&&faoPocketAdapt(op))return 'Poche adaptative '+((op.limit&&op.limit.nEdges)?op.limit.nEdges+' arêtes ':'(bord à sélectionner) ')+op.ztop+' -> '+op.zbot+ra+tag+off;
  if(t==='pocket')return 'Poche ['+op.x0+','+op.y0+' -> '+op.x1+','+op.y1+'] '+op.ztop+' -> '+op.zbot+ra+tag+off+lim;
  if(t==='pocketisl')return faoPocketIslLabel(op)+tag+off; // V1.3.21
  if(t==='troch')return faoTrochLabel(op)+tag+off; // V1.6.34
  if(t==='slotcut')return faoSlotCutLabel(op,job)+tag+off; // V0.99.86
  if(t==='chamfer'&&op.auto)return faoOpAutoLabel(op)+(op.chaEb!==false&&op.chaModele!==false?' + ébavurage':'')+tag+off; // V1.6.3
  if(t==='chamfer')return 'Chanfrein '+((op.limit&&op.limit.nEdges)?op.limit.nEdges+' arêtes ':'(arêtes à sélectionner) ')+(+op.w||0.5)+' mm'+tag+off;
  if(t==='contour'&&faoContourProfil(op)&&faoToolIsSlot(tool)){ // rainure : du Bas (+ décalage) sur sa hauteur, Haut non utilisé
    const sg=faoSlotGeom(op,tool),fz=function(z){return +(+z).toFixed(3);};
    return 'Contour 3 tailles '+((op.limit&&op.limit.nEdges)?op.limit.nEdges+' arêtes ':'(profil à sélectionner) ')+'rainure '+fz(sg.z0)+' -> '+fz(sg.z1)+ra+tag+off;
  }
  if(t==='contour'&&faoContourProfil(op))return (op.finDe?'Finition du contour ':'Contour ')+((op.limit&&op.limit.nEdges)?op.limit.nEdges+' arêtes ':'(profil à sélectionner) ')+op.ztop+' -> '+op.zbot+ra+tag+off;
  if(t==='contour')return 'Contour ['+op.x0+','+op.y0+' -> '+op.x1+','+op.y1+'] '+op.ztop+' -> '+op.zbot+ra+tag+off+lim;
  if(t==='drill')return 'Perçage '+((op.src==='model'&&op.holes)?op.holes:(op.pts||[])).length+' trou(s) '+op.ztop+' -> '+op.zbot+((+op.peck)>0?' Q'+op.peck:'')+tag+off+lim;
  if(faoFin3D(op)&&op.finDe)return "Finition de l'ébauche 3D "+op.ztop+' -> '+op.zbot+(op.finFond?(op.finMurs===false?' fond':' parois + fond'):' parois')+tag+off+lim; // V1.5.1
  if(t==='rough3d')return 'Ébauche 3D '+op.ztop+' -> '+op.zbot+' ap '+op.ap+ra+tag+off+lim;
  if(t==='geofinish')return 'Finition pas '+op.step+tag+off+lim;
  if(t==='geodesic')return 'Géodésique pas '+op.step+' ('+((op.faces||[]).length?(op.faces.length+' face'+(op.faces.length>1?'s':'')):'faces à choisir')+')'+tag+off;
  return t;
}

/* ================= prévisualisation 3D (décor, jamais de rejeu) ================= */
let faoPrevGroup=null, faoPrevOn=true;
let faoPrevStale=false; // « calculer puis valider » : vrai = aperçu/programme périmé
let faoPrevWanted=false; // 'full'/'lecture' : travail reporte jusqu'a la fin de la lecture du cache
let faoGenBtnEl=null;   // refs RÉELLES des boutons (lecture par id ambiguë sous stub)
let faoExportBtnEl=null;
function faoClearPreview(){
  try{ if(typeof faoSurvolOublie==='function')faoSurvolOublie(); }catch(e){} // V0.99.86 : survol de l'arbre
  try{
    if(faoPrevGroup&&typeof scene!=='undefined'&&scene){
      faoDel3D(faoPrevGroup);
      // V0.99.46 : matériaux libérés aussi (un par trait épais — ils s'accumulaient à chaque redessin)
      try{ faoPrevGroup.traverse(function(o){
        if(o.geometry&&o.geometry.dispose)o.geometry.dispose();
        if(o.material&&o.material.dispose)o.material.dispose();
      }); }catch(e){}
    }
  }catch(e){}
  faoPrevGroup=null;
  faoPrevOps=null; faoPrevSig=null; faoPrevStreamG=null;
}
/* ----- V0.99.46 : afficher / masquer UNE opération sans tout redessiner -----
   Avant, chaque clic sur « Masquer / Afficher » refaisait toute la séquence du
   posage (carte de la matière restante 1500 × 1500, liaisons entre passes,
   découpage et envoi à la carte graphique de TOUTES les opérations) : plusieurs
   secondes sur une grosse pièce. Les liaisons d'une opération ne dépendent pas
   de ce qui est masqué (une opération masquée reste dans la séquence) : chaque
   opération a donc son propre sous-groupe dans l'aperçu, et le clic ne fait que
   l'allumer ou l'éteindre. Une opération masquée au moment du dessin garde ses
   mouvements de côté ; son sous-groupe est construit au premier « Afficher ».
   faoPrevSig dit si le dessin vaut encore (mêmes opérations, mêmes parcours en
   mémoire, même posage) ; sinon on redessine tout, comme avant. */
let faoPrevOps=null;  // Map op -> {g:THREE.Group|null, parts:[{mv,clip}], n:nb de mouvements}
let faoPrevSig=null;  // empreinte de ce que le dessin représente (faoPrevSigNow)
let faoPrevStreamG=null; // aperçu en cours de dessin progressif (traits provisoires par opération)
function faoPrevSigNow(job){
  const L=[job, job&&job.ops, faoPrevOn, faoViewerRap, (typeof faoVw!=='undefined'&&faoVw)?1:0, faoBodyGen,
    (typeof faoFrameCur!=='undefined')?faoFrameCur:null];
  try{
    faoOpsSeq(job).forEach(function(E){
      const op=E.op;
      L.push(op, op&&op.on, op&&op.stale, faoOpMovesHit(op), E.xf?JSON.stringify(E.xf):null); // xf : recréé à chaque appel
    });
  }catch(e){ return null; }
  return L;
}
function faoPrevSigSame(a,b){
  if(!a||!b||a.length!==b.length)return false;
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return false;
  return true;
}
function faoPrevOpEntry(op){
  if(!faoPrevOps)faoPrevOps=new Map();
  let e=faoPrevOps.get(op);
  // src : mouvements de l'opération (séquence de l'aperçu, rapides et zone compris), relus
  // par le survol de l'arbre (src/88-fao-61) — des références, rien n'est copié
  if(!e){ e={g:null,parts:[],n:0,src:[]}; faoPrevOps.set(op,e); }
  return e;
}
function faoPrevOpGroup(op,group){
  // Sous-groupe de l'opération dans l'aperçu `group` (créé à la demande).
  const e=faoPrevOpEntry(op);
  if(!e.g){
    e.g=new THREE.Group(); e.g.name='faoPreviewOp';
    try{ e.g.userData.opId=op&&op.id; }catch(err){}
    group.add(e.g);
  }
  e.g.visible=!(op&&op.hidden===true);
  return e.g;
}
function faoPrevOpBuild(op,group){
  // Construit les traits mis de côté d'une opération (masquée lors du dessin).
  const e=faoPrevOpEntry(op);
  const g=faoPrevOpGroup(op,group);
  const parts=e.parts; e.parts=[];
  for(let i=0;i<parts.length;i++){
    try{ faoPrevAdd(g,faoSegSplit(parts[i].mv,parts[i].clip)); }catch(err){}
    faoPrevFleches(g,op,faoDoc(),parts[i].mv,parts[i].clip); // V1.38.6 : flèches d'entrée / sortie
  }
  return g;
}
function faoPrevToggleFast(){
  // Afficher / masquer sans redessin. Renvoie le nombre de mouvements affichés,
  // ou -1 si le dessin en place ne vaut plus (il faut tout redessiner).
  try{
    if(!faoPrevGroup||!faoPrevOps||!faoPrevOn)return -1;
    if(typeof THREE==='undefined'||typeof scene==='undefined'||!scene)return -1;
    if(faoPrevStreamG&&faoPrevStreamG===faoPrevGroup){
      // génération en cours : on allume / éteint les traits déjà là, le rendu final suivra
      faoPrevOps.forEach(function(e,op){ if(e.g)e.g.visible=!(op&&op.hidden===true); });
      return 0;
    }
    const job=faoDoc();
    if(!faoPrevSigSame(faoPrevSig,faoPrevSigNow(job)))return -1;
    let total=0, manque=0;
    faoPrevOps.forEach(function(e,op){
      const vis=!(op&&op.hidden===true);
      if(vis&&e.parts.length)faoPrevOpBuild(op,faoPrevGroup);
      if(e.g)e.g.visible=vis;
      if(vis){ total+=e.n; if(e.absent)manque++; }
    });
    faoPrevMissing=manque;
    return total;
  }catch(e){ return -1; }
}
let faoPrevMissing=0; // ops sans parcours en memoire lors du dernier redraw en LECTURE
const FAO_COL_RAPIDE=0xffd60a, FAO_COL_REMONTEE=0xff2d92; // mêmes couleurs dans l'aperçu et la simulation
// V1.7.4 (Fred, 08/12 : « une couleur par type, du moins ceux qui n'existent pas encore ») : retour dans le vide à l'avance
// de liaison (G1 rapide) — violet ; les retours à l'avance de coupe et en G0 gardent les couleurs des liaisons et des rapides
const FAO_COL_LIAISON=0xbf5af2;
function faoSegSplit(moves,clip,prev0){
  // Segments par PAIRE CONSECUTIVE de la séquence réelle : coupe->coupe en
  // vert, tout passage par un rapide en rouge. Aucune liaison fantôme.
  // `clip` (zone de l'opération) ne borne QUE la coupe : la zone est une
  // frontière inviolable pendant le travail, mais un G0 a le droit de la
  // traverser — retour chercher un outil, liaison entre opérations.
  // 2026-10-08-004 : PLOONGÉES en bleu — un G1 strictement vertical qui
  // descend (plongée d'outil) sort du vert coupe ; les G0 restent rouges.
  // `prev0` (2026-10-09-005) : move précédent fourni par l'appelant — le
  // premier segment d'un découpage incrémental n'est jamais fantôme. Le
  // dernier move est renvoyé (`out.prev`) pour enchaîner le fragment suivant.
  // REMONTÉES (`ret`) = G0 strictement vertical qui monte, séparé des autres
  // rapides pour être reconnaissable à l'écran.
  // -> {cut:[x,y,z,...], rap:[...], ret:[...], plg:[...], prev:move|null}
  const out={cut:[],rap:[],ret:[],plg:[],lk:[],prev:null};
  if(!moves||!moves.length){ out.prev=(prev0===undefined)?null:prev0; return out; }
  let prev=(prev0===undefined)?null:prev0;
  const seg=function(arr,ax,ay,az,bx,by,bz,coupe){
    if(!clip||!coupe){ arr.push(ax,ay,az,bx,by,bz); return; }
    clip(ax,ay,az,bx,by,bz,function(x1,y1,z1,x2,y2,z2){ arr.push(x1,y1,z1,x2,y2,z2); });
  };
  moves.forEach(function(m){
    if(prev!==null){
      // plongée = G1 vertical descendant (mêmes XY, Z qui baisse) — bleu.
      const plg=!m.r&&!m.arc&&Math.abs(m.x-prev.x)<1e-9&&Math.abs(m.y-prev.y)<1e-9&&m.z<prev.z-1e-9;
      // 2026-10-08-005 : les moves étiquetés ent (hélice, rampe, arc circ,
      // descente d'entrée) sont regroupés en « plongée » pour le tracé bleu.
      // 2026-10-14-006 : TRANSITIONS entre traces (m.tr : liaisons au contact)
      // en vert avec les plongées (demande : « transitions en vert, comme pour
      // la plongée »).
      const ret=!!m.r&&Math.abs(m.x-prev.x)<1e-9&&Math.abs(m.y-prev.y)<1e-9&&m.z>prev.z+1e-9;
      const arr=ret?out.ret:((m.r||m.g0)?out.rap:(m.lk?out.lk:((plg||m.ent||m.tr)?out.plg:out.cut))); // le segment prend la commande de SA destination
      const coupe=!m.r&&!m.g0&&!m.lk; // (V1.7.4 : retours dans le vide hors coupe, non bornés par la zone)
      if(m.arc&&!prev.r){
        let pp={x:prev.x,y:prev.y,z:prev.z};
        faoArcSegs(prev,m).forEach(function(q){
          seg(arr,pp.x,pp.y,pp.z,q[0],q[1],q[2],coupe); pp={x:q[0],y:q[1],z:q[2]};
        });
      }else{
        seg(arr,prev.x,prev.y,prev.z,m.x,m.y,m.z,coupe);
      }
    }
    prev=m;
  });
  out.prev=prev;
  return out;
}
// 2026-10-14-006 : TRAITS ÉPAIS (rapides, plongées, transitions — demande :
// « changer leur épaisseur, un poil plus que l'actuel ») — WebGL trace
// toujours les LineSegments à 1 px : chaque segment devient un quad étiré
// à l'écran par le shader (largeur constante en pixels, quel que soit le
// zoom). arr = [ax,ay,az,bx,by,bz,...].
function faoThickSegs(arr,color,alpha,px){
  const n=arr.length/6;
  const pos=new Float32Array(n*12),oth=new Float32Array(n*12),side=new Float32Array(n*4),idx=new Uint32Array(n*6);
  for(let i=0;i<n;i++){
    const a=i*6,v=i*12,k=i*4;
    // sommets : A(+n), A(−n), B(+n), B(−n) — vu de B la direction s'inverse,
    // d'où les signes (+1,−1,−1,+1)
    for(let q=0;q<4;q++){
      const atA=q<2,o=v+q*3;
      pos[o]=arr[a+(atA?0:3)];pos[o+1]=arr[a+(atA?1:4)];pos[o+2]=arr[a+(atA?2:5)];
      oth[o]=arr[a+(atA?3:0)];oth[o+1]=arr[a+(atA?4:1)];oth[o+2]=arr[a+(atA?5:2)];
    }
    side[k]=1;side[k+1]=-1;side[k+2]=-1;side[k+3]=1;
    const t=i*6;idx[t]=k;idx[t+1]=k+1;idx[t+2]=k+2;idx[t+3]=k+1;idx[t+4]=k+3;idx[t+5]=k+2;
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  g.setAttribute('other',new THREE.BufferAttribute(oth,3));
  g.setAttribute('side',new THREE.BufferAttribute(side,1));
  g.setIndex(new THREE.BufferAttribute(idx,1));
  const res=new THREE.Vector2(1000,1000);
  const mat=new THREE.ShaderMaterial({
    uniforms:{col:{value:new THREE.Color(color)},op:{value:alpha===undefined?1:alpha},w:{value:px||2},res:{value:res}},
    vertexShader:[
      'attribute vec3 other; attribute float side; uniform vec2 res; uniform float w;',
      'void main(){',
      '  vec4 a=projectionMatrix*modelViewMatrix*vec4(position,1.0);',
      '  vec4 b=projectionMatrix*modelViewMatrix*vec4(other,1.0);',
      '  vec2 d=(b.xy/b.w-a.xy/a.w)*res;',
      '  float l=length(d);',
      '  vec2 u=l>1e-6?d/l:vec2(1.0,0.0);',
      '  vec2 nrm=vec2(-u.y,u.x);',
      '  a.xy+=nrm*side*w/res*a.w;',
      '  gl_Position=a;',
      '}'].join(String.fromCharCode(10)),
    fragmentShader:'uniform vec3 col; uniform float op; void main(){ gl_FragColor=vec4(col,op); }',
    transparent:alpha!==undefined&&alpha<1,depthWrite:!(alpha!==undefined&&alpha<1),side:THREE.DoubleSide
  });
  const mesh=new THREE.Mesh(g,mat);
  mesh.frustumCulled=false;
  mesh.onBeforeRender=function(rd){ try{ rd.getDrawingBufferSize(res); res.divideScalar(rd.getPixelRatio()||1); }catch(e){} }; // épaisseur en px CSS (pixelRatio 1,25)
  return mesh;
}
function faoPrevAdd(group,sp){
  // Ajoute le résultat d'un faoSegSplit au groupe de l'aperçu. Renvoie les objets
  // créés (pour retrait provisoire — 2026-10-09-005, dessin progressif) ; échec
  // silencieux (stubs/tests).
  const objs=[];
  if(!group||!sp)return objs;
  const add=function(arr,color,alpha,px){
    if(arr.length<6)return;
    if(px>1){ try{ const ms=faoThickSegs(arr,color,alpha,px); group.add(ms); objs.push(ms); return; }catch(e){} }
    try{
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(arr),3));
      const mat=new THREE.LineBasicMaterial({color:color});
      // Rapides en transparence : ils ne doivent pas masquer le parcours vert.
      if(alpha!==undefined&&alpha<1){ mat.transparent=true; mat.opacity=alpha; mat.depthWrite=false; }
      const ls=new THREE.LineSegments(g,mat);
      group.add(ls); objs.push(ls);
    }catch(e){}
  };
  // Palette : coupe BLEUE, transitions/plongées VERTES, rapides JAUNES,
  // remontées MAGENTA. Rapides et remontées ont le même trait plein et épais
  // que les transitions ; le bouton « Rapides » (faoViewerRap) les estompe à
  // 8 % ou les masque pour dégager la coupe.
  add(sp.cut,0x2f80ff);
  if(faoViewerRap!=='masque'){
    const a=faoViewerRap==='fondu'?0.08:undefined;
    add(sp.rap,FAO_COL_RAPIDE,a,2);
    add(sp.ret||[],FAO_COL_REMONTEE,a,2);
  }
  add(sp.lk||[],FAO_COL_LIAISON,undefined,2);
  add(sp.plg||[],0x30d158,undefined,2);
  return objs;
}
function faoPrevDrop(objs){
  // Retire et libère les objets dessinés (traits provisoires remplacés par le
  // rendu canonique final). Silencieux sur les stubs/tests.
  if(!objs||!objs.length)return;
  for(let i=0;i<objs.length;i++){
    const o=objs[i];
    try{ if(o&&o.parent)o.parent.remove(o); }catch(e){}
    try{ if(o&&o.geometry&&o.geometry.dispose)o.geometry.dispose(); }catch(e){}
    try{ if(o&&o.material&&o.material.dispose)o.material.dispose(); }catch(e){}
  }
}
function faoRefreshPreview(mode){
  // mode='calcule' : SEUL cas ou l'on PRODUIT les parcours absents — réservé à
  // « Tout régénérer ». Défaut (et mode=true) : LECTURE SEULE — on dessine ce
  // qui existe déjà en mémoire. Un affichage (ouverture, œil Masquer, repli de
  // l'arbre, modification, annuler/rétablir) ne doit jamais régénérer : sans
  // entrée en base, il laisserait simplement un trou (faoPrevMissing).
  const seule=(mode!=='calcule');
  faoClearPreview();
  const job=faoDoc(); let total=0; faoPrevMissing=0;
  if(job&&job.proc==='tour'){ // V1.2.7 : parcours de tour, calculés tout de suite (quelques ms), même aperçu coupé
    try{
      if(typeof THREE==='undefined'||typeof scene==='undefined'||!scene)return 0;
      faoPrevGroup=new THREE.Group(); faoPrevGroup.name='faoPreview'; faoPrevOps=new Map();
      total=tourPreviewDraw(faoPrevGroup,job);
      faoAdd3D(faoPrevGroup);
      if((typeof tourSim!=='undefined'&&tourSim)||(typeof faoVw!=='undefined'&&faoVw))faoPrevGroup.visible=false;
    }catch(e){}
    return total;
  }
  if(!faoPrevOn)return 0;
  try{
    if(typeof THREE==='undefined'||typeof scene==='undefined'||!scene)return 0;
    faoPrevGroup=new THREE.Group(); faoPrevGroup.name='faoPreview';
    faoPrevOps=new Map();
    faoSeqSafe(job,seule).forEach(function(b){
      const op=b.op;
      if(b.absent){ faoPrevOpEntry(op).absent=true; if(!(op&&op.hidden===true))faoPrevMissing++; return; } // pas de parcours en memoire : on n'invente rien
      const mv=b.tail?b.moves.concat(b.tail):b.moves; // tail : remontée avant un changement d'outil
      const clip=b.xf?null:faoSegClipper(op,job); // copie d'une répétition : la zone de la source ne la borne pas
      if(!mv||!mv.length)return;
      const e=faoPrevOpEntry(op); e.n+=b.moves.length; e.src.push({b:b,clip:clip});
      // traces masquées dans la vue (op.hidden) — le G-code, lui, les garde : mises de côté,
      // dessinées au premier « Afficher » (faoPrevToggleFast)
      if(op&&op.hidden===true){ e.parts.push({mv:mv,clip:clip}); return; }
      total+=b.moves.length;
      // faoSegSplit borne la coupe à la zone et laisse les G0 traverser librement.
      try{ faoPrevAdd(faoPrevOpGroup(op,faoPrevGroup),faoSegSplit(mv,clip)); }catch(e2){}
      faoPrevFleches(faoPrevOpGroup(op,faoPrevGroup),op,job,mv,clip); // V1.38.6 : flèches d'entrée / sortie
    });
    faoPrevSig=faoPrevSigNow(job); // après la séquence : elle a pu mailler un corps (faoBodyGen)
    faoAdd3D(faoPrevGroup);
    if(typeof faoVw!=='undefined'&&faoVw)faoPrevGroup.visible=false; // viewer : traces restent cachées
  }catch(e){}
  return total;
}
/* ----- V0.96.6 (demande de Fred) : « Régénérer » = les posages ACTIFS seulement,
   c'est-à-dire non gelés (comme l'export G-code), opérations activées. Les posages
   gelés et les opérations désactivées gardent leurs parcours en mémoire : avant,
   tout le cache était jeté, et seul le posage affiché était recalculé. */
function faoRegenSetups(){
  return faoRoot().setups.filter(function(s){
    return s&&!(typeof faoSetupStruck==='function'&&faoSetupStruck(s))&&faoRegenOpsOf(s).length>0;
  });
}
function faoRegenOpsOf(s){
  if(s&&s.proc==='tour')return [];
  return ((s&&s.ops)||[]).filter(function(op){ return op&&op.on!==false&&!faoIsPattern(op); });
}
/* V0.99.46 (demande de Fred) : pendant « Tout régénérer », chaque opération à
   recalculer garde son triangle ⚠ jusqu'à ce que SON parcours soit fini — avant,
   la purge les retirait tous d'emblée, alors que le calcul durait encore ~2 min.
   Cache vidé : stale=true ne fait plus servir l'ancien tracé (faoOpMovesIt). */
let faoRegenAttente=null; // Set des opérations en attente de calcul (Tout régénérer)
function faoRegenPurge(){
  // Jette les parcours en mémoire des seules opérations à régénérer.
  faoRegenAttente=new Set();
  faoRegenSetups().forEach(function(s){
    faoRegenOpsOf(s).forEach(function(op){
      try{ if(faoOpMovesMap)faoOpMovesMap.delete(op); }catch(e){}
      op.stale=true; faoRegenAttente.add(op);
    });
  });
  faoRegenTick();
}
/* V1.5.2 (Fred, 04/12 : « Ajouter une horloge à la place du triangle rouge sur l'opération en
   cours de régénération ») : opérations dont le parcours se calcule EN CE MOMENT (triangle ⚠ d'une
   ligne, « Tout régénérer » : boucle du fil principal ou cœurs de calcul). L'arbre et la fiche y
   montrent une horloge qui tourne (faoHorlogeEl) au lieu du triangle. */
let faoRegenCours=new Set();
function faoEnCours(op){ return !!op&&faoRegenCours.has(op); }
function faoCoursDebut(op){ if(op&&!faoRegenCours.has(op)){ faoRegenCours.add(op); faoRegenTick(); } }
function faoCoursFaits(job){
  // Retire celles dont le parcours en mémoire est maintenant à jour (fini sur un autre cœur).
  let n=0;
  faoRegenCours.forEach(function(op){
    try{ const h=faoOpMovesHit(op),k=faoOpMovesKey(op,job); if(h&&k!==null&&h.key===k){ faoRegenCours.delete(op); n++; } }catch(e){}
  });
  return n;
}
function faoCoursVider(){ if(faoRegenCours.size){ faoRegenCours.clear(); faoRegenTick(); } }
let faoHorlogeTimer=null;
function faoHorlogeEl(title){
  // Horloge qui tourne (12 cadrans, un pas toutes les 250 ms tant qu'il en reste une à l'écran).
  const sk=document.createElement('span');
  sk.className='stalei fao-horloge';
  sk.textContent=String.fromCodePoint(0x1F550);
  sk.title=title||'Parcours en cours de calcul…';
  sk.style.cursor='default';
  sk.onclick=function(ev){ try{ if(ev&&ev.stopPropagation)ev.stopPropagation(); }catch(e){} };
  try{
    if(!faoHorlogeTimer&&typeof setInterval==='function'&&document.querySelectorAll){
      let k=0;
      faoHorlogeTimer=setInterval(function(){
        let L=null; try{ L=document.querySelectorAll('.fao-horloge'); }catch(e){ L=null; }
        if(!L||!L.length){ clearInterval(faoHorlogeTimer); faoHorlogeTimer=null; return; }
        k=(k+1)%12; const c=String.fromCodePoint(0x1F550+k);
        for(let i=0;i<L.length;i++)L[i].textContent=c;
      },250);
    }
  }catch(e){}
  return sk;
}
function faoRegenTick(){
  // Une opération vient de finir : l'arbre retire son triangle.
  try{ if(typeof faoRenderTree==='function')faoRenderTree(); }catch(e){}
}
function faoRegenEnd(){
  faoRegenAttente=null;
  faoRegenCours.clear();
  faoRegenTick();
}
function faoRegenOn(s,fn){
  // Calcul d'un posage qui n'est pas celui affiché : il devient le posage de
  // travail le temps de l'appel (brut, repère et plans lus comme à l'écran, comme
  // l'export), puis on rend la main au posage affiché.
  const r=faoRoot(), keep=r.activeSetupId;
  r.activeSetupId=s.id;
  try{ return fn(); }catch(e){ return null; }
  finally{ r.activeSetupId=keep; }
}
function faoPreviewGenerate(){
  // « Tout régénérer » = tous les posages ACTIFS (non gelés), à la demande : on
  // purge leur cache (chaque opération activée est recalculée, même celles à jour),
  // puis on ré-affiche TOUTES les traces du posage affiché.
  // Les traces masquées à la main (op.hidden) le RESTENT : le masquage se fait
  // ligne par ligne, jamais remis à zéro en cachette. Le triangle ⚠ d'une ligne,
  // lui, ne régénère QUE son opération.
  faoPrevOn=true;
  if(!faoSolidSettled()){
    // Generer maintenant produirait une trajectoire (et une cle) sur le MAILLAGE DE
    // REPLI : elle serait rejetee des la fin du rejeu. On diffère, on le dit.
    faoRegenWhenSettled=true;
    try{ if(typeof faceEl!=='undefined'&&faceEl)faceEl.textContent='FAO : le solide exact n\'est pas encore en place (rejeu en cours) — régénération automatique à la fin du rejeu.'; }catch(e){}
    return 0;
  }
  faoRegenPurge();
  const cur=faoDoc();
  // V1.6.1 : un posage dont le brut est le résultat d'un autre est calculé APRÈS lui (faoBpOrder),
  // brut remis à jour juste avant ; le posage affiché aussi quand un autre dépend de lui
  const bp=faoRegenSetups().some(function(s){ return s.stockShape==='posage'; });
  faoBpOrder(faoRegenSetups()).forEach(function(s){
    if(s===cur&&!bp)return; // le posage affiché est calculé par le rendu ci-dessous
    if(s.stockShape==='posage')faoRegenOn(s,function(){ return faoStock(); });
    faoRegenOpsOf(s).forEach(function(op){ faoRegenOn(s,function(){ faoOpMoves(op,s); }); });
  });
  const n=faoRefreshPreview('calcule');
  faoRegenEnd();
  faoTouch();
  faoPrevStale=faoStaleCount()>0; faoStaleUI();
  try{ if(typeof faceEl!=='undefined'&&faceEl)faceEl.textContent='FAO : '+n+' points de parcours.'+(n?'':' Aucune trajectoire.'); }catch(e){}
  return n;
}

/* V1.41.2 (demande de Fred : « ajouter un chronomètre à chaque déclenchement de régénération,
   globale ou unitaire ») : durée écrite dans la ligne d'état, du clic au tracé final à l'écran. */
let faoChronoDernier=null; // {quoi:'tout'|id d'opération, s:secondes} : dernière régénération mesurée
function faoChronoTxt(ms){
  const s=Math.max(0,ms)/1000;
  if(s<60)return (s<10?s.toFixed(2):s.toFixed(1)).replace('.',',')+' s';
  const m=Math.floor(s/60),r=Math.floor(s-m*60);
  return m+' min '+(r<10?'0':'')+r+' s';
}

/* ----- dessin PROGRESSIF (2026-10-09-005) : les courbes apparaissent pendant
   la génération au lieu d'un écran figé de ~60 s. Même séquence que
   faoPreviewGenerate (purge -> calcul -> rendu canonique final), mais chaque
   niveau de l'ébauche 3D rend la main au navigateur et dessine ses courbes
   (traits provisoires bruts, remplacés in fine par le rendu CANONIQUE
   faoRefreshPreview('calcule') — source unique de vérité, strictement
   identique à l'ancien flux synchrone). Un rafraîchissement concurrent
   (ouverture, modification, ⚠) prend la main via le jeton faoStreamTok. */
let faoStreamTok=0;
async function faoRefreshPreviewStream(){
  faoClearPreview();
  if(!faoPrevOn)return 0;
  const job=faoDoc();
  if(typeof THREE==='undefined'||typeof scene==='undefined'||!scene)return 0;
  const tok=++faoStreamTok;
  faoPrevGroup=new THREE.Group(); faoPrevGroup.name='faoPreview';
  const g=faoPrevGroup; faoPrevOps=new Map(); faoPrevStreamG=g;
  faoAdd3D(faoPrevGroup);
  if(typeof faoVw!=='undefined'&&faoVw)faoPrevGroup.visible=false; // viewer : traces restent cachées
  const ops=((job&&job.ops)||[]).filter(function(op){ return op&&op.on!==false&&!faoIsPattern(op); });
  // Opérations longues : calculées sur plusieurs cœurs (src/88-fao-58-multicoeur.js) et rangées
  // au cache ; la boucle ci-dessous les relit et calcule normalement tout ce qui manque.
  const fluxOp=new Map();
  await faoWkRemplir(job,ops,function(){ return tok!==faoStreamTok; },function(op,delta){
    if(g!==faoPrevGroup)return; // un autre dessin a pris la place
    if(!faoRegenCours.has(op)){ faoRegenCours.add(op); faoRegenTick(); } // V1.5.2 : horloge
    const sp=faoSegSplit(delta,faoSegClipper(op,job),fluxOp.get(op)||null);
    fluxOp.set(op,sp.prev);
    faoPrevAdd(faoPrevOpGroup(op,g),sp); // opération masquée : sous-groupe éteint, « Afficher » l'allume
  },function(n,total,coeurs){
    if(n>0){ faoCoursFaits(job); faoRegenTick(); } // une opération finie sur un cœur : son horloge s'en va
    if(typeof faceEl!=='undefined'&&faceEl)faceEl.textContent='FAO : génération sur '+coeurs+' cœur'+(coeurs>1?'s':'')+', '+n+'/'+total+' opération'+(total>1?'s':'')+' terminée'+(n>1?'s':'')+'…';
  });
  faoCoursFaits(job);
  for(let i=0;i<ops.length;i++){
    if(tok!==faoStreamTok){ faoCoursVider(); return -1; } // un autre rafraîchissement a pris la main
    const op=ops[i];
    // V1.5.2 : horloge sur la ligne tant que son parcours se calcule (rien si déjà en mémoire)
    try{ const h=faoOpMovesHit(op),k=faoOpMovesKey(op,job); if(!(h&&k!==null&&h.key===k))faoCoursDebut(op); }catch(e){}
    try{ if(typeof faceEl!=='undefined'&&faceEl)faceEl.textContent='FAO : génération '+(i+1)+'/'+ops.length+'…'; }catch(e){}
    try{
      if(faoMeshOp(op)){
        // Long : les yields (un par niveau / mini-passe / finition) déposent
        // les fragments au fur et à mesure — traits PROVISOIRES (bruts, sans
        // arrondi/zone/sécurité rapide) qui seront tous remplacés par le rendu
        // canonique final.
        const st={n:0,prev:null};
        await faoOpMovesStream(op,job,function(marr){
          if(tok!==faoStreamTok||g!==faoPrevGroup||!marr||marr.length<=st.n)return;
          const delta=marr.slice(st.n);
          st.n=marr.length;
          try{
            const sp=faoSegSplit(delta,faoSegClipper(op,job),st.prev);
            st.prev=sp.prev;
            faoPrevAdd(faoPrevOpGroup(op,g),sp);
          }catch(e){}
        });
      }else{
        // Opérations 2.5D : calcul (coups de cache = instantané) + dessin.
        const mv=faoOpMoves(op,job);
        if(mv&&mv.length&&g===faoPrevGroup)
          try{ faoPrevAdd(faoPrevOpGroup(op,g),faoSegSplit(mv,faoSegClipper(op,job))); }catch(e){}
      }
    }catch(e){}
    faoRegenCours.delete(op);
    faoRegenTick();
    await faoYieldUI();
  }
  // V0.96.6 : puis les autres posages actifs (non gelés), rangés en mémoire sans
  // être dessinés : ils s'affichent quand on les sélectionne, et l'export les sert.
  const autres=faoBpOrder(faoRegenSetups()).filter(function(s){ return s!==job; }); // V1.6.1 : sources d'abord
  for(let a=0;a<autres.length;a++){
    const s=autres[a], sops=faoRegenOpsOf(s);
    const dit=function(t){ try{ if(typeof faceEl!=='undefined'&&faceEl)faceEl.textContent='FAO : posage « '+s.name+' » ('+(a+2)+'/'+(autres.length+1)+'), '+t; }catch(e){} };
    let pr=null;
    if(s.stockShape==='posage')faoRegenOn(s,function(){ return faoStock(); }); // V1.6.1 : brut = résultat d'un posage, à jour
    faoRegenOn(s,function(){
      pr=faoWkRemplir(s,sops,function(){ return tok!==faoStreamTok; },null,function(n,total,coeurs){
        if(n>0)faoRegenTick();
        dit(n+'/'+total+' opération'+(total>1?'s':'')+' sur '+coeurs+' cœur'+(coeurs>1?'s':'')+'…');
      });
    });
    try{ await pr; }catch(e){}
    for(let i=0;i<sops.length;i++){
      if(tok!==faoStreamTok)return -1;
      dit('génération '+(i+1)+'/'+sops.length+'…');
      faoRegenOn(s,function(){ faoOpMoves(sops[i],s); });
      faoRegenTick();
      await faoYieldUI();
    }
  }
  if(tok!==faoStreamTok)return -1;
  // Rendu CANONIQUE : tout est en mémoire (coups de cache) — c'est exactement
  // ce que le bouton faisait en un bloc : rapides sécurisés, arrondis, zones,
  // op. masquées, faoPrevMissing… strictement identique au flux synchrone.
  try{ if(typeof faceEl!=='undefined'&&faceEl)faceEl.textContent='FAO : affichage…'; }catch(e){}
  // V0.99.48 : séquence du posage (liaisons) faite par un worker, l'écran reste libre
  let pre=null;
  try{ pre=await faoWkSeq(job,function(){ return tok!==faoStreamTok; }); }catch(e){ pre=null; }
  if(tok!==faoStreamTok)return -1;
  faoSeqPre=pre?{job:job,res:pre}:null;
  try{ return faoRefreshPreview('calcule'); }finally{ faoSeqPre=null; }
}
async function faoPreviewGenerateAsync(){
  // Version FLUX de faoPreviewGenerate() : même séquence, mais les courbes
  // apparaissent au fur et à mesure. Utilisée UNIQUEMENT par le bouton
  // « Tout régénérer » (l'ancien chemin synchrone reste en place pour
  // faoRegenFlush, l'ouverture de document et les tests).
  const tChrono=performance.now();
  faoPrevOn=true;
  if(!faoSolidSettled()){
    // Generer maintenant produirait une trajectoire (et une cle) sur le MAILLAGE DE
    // REPLI : elle serait rejetee des la fin du rejeu. On diffère, on le dit.
    faoRegenWhenSettled=true;
    try{ if(typeof faceEl!=='undefined'&&faceEl)faceEl.textContent='FAO : le solide exact n\'est pas encore en place (rejeu en cours) — régénération automatique à la fin du rejeu.'; }catch(e){}
    return 0;
  }
  faoRegenPurge();
  let n=0;
  try{ await faoBpSourcesFirst(faoDoc()); }catch(e){} // V1.6.1 : posages sources du brut du posage affiché, d'abord
  try{ n=await faoRefreshPreviewStream(); }catch(e){
    n=-1;
    try{ if(typeof console!=='undefined'&&console&&console.log)console.log('faoPreviewGenerateAsync',e); }catch(e2){}
  }
  faoRegenEnd();
  if(n<0)return 0; // supersede : un autre rafraîchissement a déjà peint
  faoTouch();
  faoPrevStale=faoStaleCount()>0; faoStaleUI();
  const dChrono=performance.now()-tChrono; faoChronoDernier={quoi:'tout',s:dChrono/1000};
  try{ if(typeof faceEl!=='undefined'&&faceEl)faceEl.textContent=n?('FAO : tout régénéré en '+faoChronoTxt(dChrono)+', '+n+' points de parcours.'):('FAO : '+n+' points de parcours.'+(n?'':' Aucune trajectoire.')); }catch(e){}
  return n;
}
