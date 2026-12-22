/* ============ PUPITRE SIMULÉ : lecteur de programme Siemens 840D (V1.37.0) ============
   Fred : « Simulation pupitre Fagor et Siemens ». Même machine et mêmes résultats que pupLire (pupMachine) ;
   seul le langage change : paramètres R, adresses « X=10+R50 », cycles CYCLE8x seuls ou répétés par MCALL,
   étiquettes et GOTOF / GOTOB, boucles, SUPA, D0.
   Programmes visés : ceux de ConceptCAD (PostPro/siemens-*.js) et ceux des posts Fusion 630 / 1520.
   Même règle : un mot que le lecteur ne connaît pas est TOUJOURS signalé, jamais ignoré en silence. */
// fonctions G sans effet sur le trajet affiché
const PUPS_G_NEUTRES={9:1,25:1,26:1,60:1,64:1,601:1,602:1,603:1,621:1,641:1,642:1,643:1,644:1,645:1,450:1,451:1,460:1,461:1,462:1,71:1,710:1,80:1,97:1,961:1,971:1};
// mots sans effet sur le trajet affiché (lissage, accélérations, anticipation, préparation, affichage)
const PUPS_NEUTRES={};
('STOPRE FFWON FFWOF SOFT BRISK DRIVE SOFTA BRISKA COMPON COMPCURV COMPCAD COMPSURF COMPOF UPATH SPATH ORIWKS ORIMKS ORIAXES ORIVECT ORICON ORISON ORISOF '
 +'CFC CFTCP CFIN NORM KONT KONTC KONTT CUT2D CUT2DF CUT3DC CDON CDOF CDOF2 WALIMON WALIMOF DIAMOF DIAMON FNORM FLIN FTOCOF FTOCON '
 +'ADIS ADISPOS SF EXTERN PROC SAVE SBLOF SBLON DISPLOF DISPLON ACTBLOCNO GROUP_BEGIN GROUP_END WORKPIECE LIMS ACC VELOLIM JERKLIM '
 +'TRAFOOF CUTMOF TOFRAME PRIO GETT CTOL OTOL RTLION RTLIOF STARTFIFO STOPFIFO DYNNORM DYNPOS DYNROUGH DYNSEMIFIN DYNFINISH DYNPREC '
 +'WAITM WAITE CLEARM INIT').split(' ').forEach(function(k){ PUPS_NEUTRES[k]=1; });
// mots connus qui changent le trajet et que le pupitre ne sait pas encore jouer
const PUPS_NON={ROT:'rotation du repère',AROT:'rotation du repère',ROTS:'rotation du repère',AROTS:'rotation du repère',SCALE:'facteur d’échelle',ASCALE:'facteur d’échelle',
  MIRROR:'miroir',AMIRROR:'miroir',CIP:'arc par un point',CT:'arc tangent',ASPLINE:'courbe',BSPLINE:'courbe',CSPLINE:'courbe',POLY:'courbe',
  RND:'arrondi d’angle',RNDM:'arrondi d’angle',CHR:'chanfrein d’angle',CHF:'chanfrein d’angle',ANG:'angle de droite',AP:'coordonnées polaires',RP:'coordonnées polaires',
  G74:'recherche des origines',G75:'position fixe',G110:'coordonnées polaires',G111:'coordonnées polaires',G112:'coordonnées polaires',
  G33:'filetage',G34:'filetage',G35:'filetage',G63:'taraudage',G331:'taraudage',G332:'taraudage',G58:'décalage programmé',G59:'décalage programmé',G93:'avance en temps',
  G140:'approche douce',G141:'approche douce',G142:'approche douce',G143:'approche douce',G147:'approche douce',G148:'approche douce',G247:'approche douce',G248:'approche douce',G347:'approche douce',G348:'approche douce',
  AR:'arc par son angle',MEAS:'palpage',MEAW:'palpage',CYCLE840:'taraudage avec compensation',CYCLE87:'cycle d’alésage',CYCLE88:'cycle d’alésage'};
const PUPS_PAS={3:0.5,4:0.7,5:0.8,6:1,8:1.25,10:1.5,12:1.75,14:2,16:2,18:2.5,20:2.5,22:2.5,24:3,27:3,30:3.5,33:3.5,36:4,39:4,42:4.5,45:4.5,48:5}; // MPIT du CYCLE84
const PUPS_FONCS={ABS:Math.abs,SQRT:Math.sqrt,TRUNC:Math.trunc,ROUND:Math.round,LN:Math.log,EXP:Math.exp,POT:function(a){return a*a;},
  SIN:PUP_FONCS.SIN,COS:PUP_FONCS.COS,TAN:PUP_FONCS.TAN,ASIN:PUP_FONCS.ASIN,ACOS:PUP_FONCS.ACOS,
  ATAN2:function(a,b){return Math.atan2(a,b)*180/Math.PI;},MINVAL:Math.min,MAXVAL:Math.max};
function pupsExpr(s,i,vars){
  // Expression Siemens lue à partir de s[i] : {v, i (fin)} ou null. S'arrête au premier mot qui ne la continue pas.
  let faux=false;
  const sp=function(){ while(s[i]===' '||s[i]==='\t')i++; };
  const mot=function(w){ sp(); if(s.substr(i,w.length)!==w||/[A-Z0-9_]/.test(s[i+w.length]||''))return false; i+=w.length; return true; };
  const val=function(){
    sp(); const c=s[i];
    if(c==='-'){ i++; return -val(); } if(c==='+'){ i++; return val(); }
    if(c==='('){ i++; const v=ou(); sp(); if(s[i++]!==')')faux=true; return v; }
    let m=/^(?:\d+\.?\d*|\.\d+)(?:EX[-+]?\d+)?/.exec(s.substr(i,40)); if(m){ i+=m[0].length; return +m[0].replace('EX','e'); }
    m=/^(?:R\d+|[A-Z_][A-Z0-9_]*)/.exec(s.slice(i,i+40)); if(!m){ faux=true; return 0; }
    const n=m[0]; i+=n.length;
    if(n==='TRUE')return 1; if(n==='FALSE')return 0; if(n==='NOT')return val()?0:1;
    sp();
    if(n==='R'&&s[i]==='['){ i++; const k=ou(); sp(); if(s[i++]!==']')faux=true; return +vars['R'+k]||0; }
    if(PUPS_FONCS[n]&&s[i]==='('){ i++; const a=[ou()]; sp(); while(s[i]===','){ i++; a.push(ou()); sp(); } if(s[i++]!==')')faux=true; return PUPS_FONCS[n].apply(null,a); }
    if(/^R\d+$/.test(n))return +vars[n]||0;
    if(vars[n]!==undefined)return +vars[n];
    faux=true; return 0;
  };
  const prod=function(){ let v=val(); for(;;){ sp(); if(s[i]==='*'){ i++; v*=val(); } else if(s[i]==='/'){ i++; v/=val(); }
    else if(mot('DIV'))v=Math.trunc(v/val()); else if(mot('MOD'))v=v%val(); else return v; } };
  const som=function(){ let v=prod(); for(;;){ sp(); if(s[i]==='+'){ i++; v+=prod(); } else if(s[i]==='-'){ i++; v-=prod(); } else return v; } };
  const cmp=function(){ let v=som(); for(;;){ sp(); const m=/^(==|<>|<=|>=|<(?!<)|>)/.exec(s.substr(i,2)); if(!m)return v; i+=m[0].length; const b=som(),o=m[0];
    v=(o==='=='?v===b:o==='<>'?v!==b:o==='<='?v<=b:o==='>='?v>=b:o==='<'?v<b:v>b)?1:0; } };
  const et=function(){ let v=cmp(); while(mot('AND')){ const b=cmp(); v=v&&b?1:0; } return v; };
  const ou=function(){ let v=et(); for(;;){ if(mot('XOR')){ const b=et(); v=!v!==!b?1:0; } else if(mot('OR')){ const b=et(); v=v||b?1:0; } else return v; } };
  const v=ou();
  return (faux||!isFinite(v))?null:{v:v,i:i};
}
function pupsNettoie(l){
  // commentaire « ; … » retiré et lettres mises en majuscules, sauf dans les textes entre guillemets
  if(l.indexOf('"')<0){ const k=l.indexOf(';'); return (k<0?l:l.slice(0,k)).trim().toUpperCase(); }
  let o='',q=false;
  for(let i=0;i<l.length;i++){ const c=l[i]; if(c==='"')q=!q; if(c===';'&&!q)break; o+=q?c:c.toUpperCase(); }
  return o.trim();
}
function pupsArgs(s,i){
  // arguments d'un appel dont la parenthèse ouvrante est s[i] : {a:[textes], i (après la parenthèse)} ou null
  const a=[]; let p=0,q=false,d=i+1;
  for(let k=i;k<s.length;k++){
    const c=s[k];
    if(c==='"')q=!q; if(q)continue;
    if(c==='(')p++;
    else if(c===')'){ if(--p===0){ a.push(s.slice(d,k).trim()); return {a:a.length===1&&!a[0]?[]:a,i:k+1}; } }
    else if(c===','&&p===1){ a.push(s.slice(d,k).trim()); d=k+1; }
  }
  return null;
}
function pupsMessage(t,vars){
  // texte d'un MSG( … ) : morceaux "texte" et valeurs assemblés par <<
  const L=[]; let q=false,d=0;
  for(let k=0;k<=t.length;k++){ if(t[k]==='"')q=!q; if(k===t.length||(!q&&t[k]==='<'&&t[k+1]==='<')){ L.push(t.slice(d,k).trim()); k++; d=k+1; } }
  return L.map(function(x){ const m=/^"([^"]*)"$/.exec(x); if(m)return m[1]; if(!x)return ''; const e=pupsExpr(x,0,vars); return e?String(+e.v.toFixed(6)):'?'; }).join('');
}
function pupLireSiemens(texte,opt){
  opt=opt||{};
  const mc=pupMachine(texte,opt),lignes=mc.lignes,vars=mc.vars,note=mc.note,va=mc.va,pause=mc.pause;
  mc.siemens=true; mc.hscNom='CYCLE832';
  let dec=[0,0,0],modal=null,xMach=false,etiq=null,brut=null,struct=null;
  const AX=['X','Y','Z'];
  /* ----- repérage dans le programme : étiquettes, IF … ENDIF ----- */
  const sansNum=function(k){ return pupsNettoie(lignes[k]).replace(/^\/\d*\s*/,'').replace(/^[N:]\s*\d+\s*/,''); };
  const motDe=function(k){ // premier mot de structure de la ligne ('' sinon)
    if(!struct)struct=new Array(lignes.length);
    if(struct[k]===undefined){
      const u=sansNum(k).replace(/^[A-Z_]\w*\s*:(?!=)\s*/,''),m=/^(IF|ELSE|ENDIF|WHILE|ENDWHILE|FOR|ENDFOR|LOOP|ENDLOOP|REPEAT|UNTIL)\b/.exec(u);
      struct[k]=m&&!(m[1]==='IF'&&/\bGOTO[FBC]?\b/.test(u))&&!(m[1]==='REPEAT'&&/^REPEAT\s+\w/.test(u))?m[1]:'';
    }
    return struct[k];
  };
  const cherche=function(k,ouvre,ferme,pas){ // ligne du mot qui va avec, vers le bas (pas 1) ou vers le haut (−1)
    let p=0;
    for(let j=k+pas;j>=0&&j<lignes.length;j+=pas){ const w=motDe(j); if(!w)continue;
      if(w===ouvre)p++; else if(ferme.indexOf(w)>=0){ if(!p)return j; if(w!=='ELSE')p--; } }
    return -1;
  };
  const cible=function(nom,k,sens){ // étiquette ou numéro de bloc ; sens : 'F' plus bas, 'B' plus haut, '' plus bas puis plus haut
    if(!etiq){ etiq=new Map(); lignes.forEach(function(l,j){
      if(l.indexOf(':')<0&&!/^\s*N\d/i.test(l))return;
      const u=pupsNettoie(l),a=/^N\s*(\d+)/.exec(u),b=/^(?:N\s*\d+\s*)?([A-Z_]\w*)\s*:(?!=)/.exec(u);
      [a&&'N'+a[1],b&&b[1]].forEach(function(n){ if(n){ if(!etiq.has(n))etiq.set(n,[]); etiq.get(n).push(j); } }); }); }
    const L=etiq.get(nom)||[],bas=L.filter(function(j){ return j>k; })[0],haut=L.filter(function(j){ return j<=k; }).pop();
    const r=sens==='F'?bas:sens==='B'?haut:(bas===undefined?haut:bas);
    return r===undefined?-1:r;
  };
  const retours=new Map();
  const retour=function(j){ // retour en arrière : mêmes valeurs qu'au passage d'avant = la boucle ne finira pas toute seule
    const sig=mc.sigVars(),o=retours.get(j);
    if(o&&o.sig===sig){
      if(++o.n>1){
        if(mc.arretN>o.ar){ note('att','boucle','La machine attend une correction ici : les valeurs actuelles ne la laissent pas continuer','w'+j); mc.fin='attente'; }
        else{ note('err','boucle','Programme arrêté : la boucle ne finit pas','m'); mc.fin='boucle'; }
      }
      o.ar=mc.arretN;
    }else retours.set(j,{sig:sig,n:0,ar:mc.arretN});
    return j;
  };
  /* ----- mouvements ----- */
  const incline=function(v){ // plan incliné (CYCLE800, axes A B C) : trajet non montré jusqu'au retour à plat
    if(v&&!mc.incl){ mc.incl=true; }
    else if(!v&&mc.incl){ mc.incl=false; const p=mc.P[mc.P.length-1],q=p&&!p.pl&&!mc.plan3; mc.x=q?p.x:null; mc.y=q?p.y:null; mc.z=p?mc.zHaut:null; }
  };
  /* ----- plan incliné du CYCLE800 (V1.38.0) -----
     CYCLE800(FR, TC, ST, MODE, X0, Y0, Z0, A, B, C, X1, Y1, Z1, DIR, …) : décalage X0 Y0 Z0, trois rotations l'une après
     l'autre autour des axes tournés, puis décalage X1 Y1 Z1. MODE dit l'axe de chaque angle, deux bits par angle
     (1 = X, 2 = Y, 3 = Z) : 27 = Z, Y, X (ConceptCAD et posts Fusion), 57 = X, Y, Z. ST = 1 : ajouté au plan courant. */
  let base={X:[1,0,0],Y:[0,1,0],Z:[0,0,1],o:[0,0,0]};
  const zHaut0=mc.zHaut;
  const tourne=function(F,ax,deg){ // F tourné de deg autour de SON axe ax
    const c=PUP_FONCS.COS(deg),s=PUP_FONCS.SIN(deg),L=['X','Y','Z'],u=F[L[(ax+1)%3]],v=F[L[(ax+2)%3]],G={o:F.o};
    G[L[ax]]=F[L[ax]];
    G[L[(ax+1)%3]]=u.map(function(x,k){ return x*c+v[k]*s; }); G[L[(ax+2)%3]]=v.map(function(x,k){ return x*c-u[k]*s; });
    return G;
  };
  const decale=function(F,d){ return {X:F.X,Y:F.Y,Z:F.Z,o:F.o.map(function(v,k){ return v+d[0]*F.X[k]+d[1]*F.Y[k]+d[2]*F.Z[k]; })}; };
  const pareil=function(A,B){ return ['X','Y','Z','o'].every(function(k){ return A[k].every(function(v,i){ return Math.abs(v-B[k][i])<(k==='o'?1e-6:1e-7); }); }); };
  const PLAT={X:[1,0,0],Y:[0,1,0],Z:[0,0,1],o:[0,0,0]};
  const incliner=function(a){
    // rend false si l'écriture n'est pas comprise (signalée par l'appelant)
    const v=function(k){ return num(a,k)||0; };
    let F=PLAT;
    if(a.length){
      const mode=v(3),ang=[v(7),v(8),v(9)];
      if(Math.floor(v(2))%10===1)F=base;
      F=decale(F,[v(4)*mc.pouce,v(5)*mc.pouce,v(6)*mc.pouce]);
      for(let k=0;k<3;k++){ if(Math.abs(ang[k])<1e-9)continue;
        const ax=(mode>>(2*k))&3; if(mode>>6||!ax)return false;
        F=tourne(F,ax-1,ang[k]); }
      F=decale(F,[v(10)*mc.pouce,v(11)*mc.pouce,v(12)*mc.pouce]);
    }
    if(pareil(F,base)){ return true; }
    const axeChange=['X','Z'].some(function(l){ return F[l].some(function(z,k){ return Math.abs(z-base[l][k])>1e-6; }); });
    const ici=!axeChange&&mc.x!==null&&mc.y!==null&&mc.z!==null?pupPlanDe(F,pupPlanVers(base,mc)):null; // seule l'origine change : la fraise ne bouge pas
    if(axeChange){
      if(a[13]!==undefined&&a[13]!==''&&v(13)===0)note('att','plan','CYCLE800 avec _DIR 0 : le plateau ne tourne pas, il manque −1 ou 1','dir');
      // FR (1er argument) de 1 à 5 : le cycle dégage lui-même la fraise avant de tourner
      if(!(v(0)>=1&&v(0)<=5)&&!mc.enHaut&&mc.z!==null&&!mc.incl&&isFinite(+opt.zHaut)&&mc.z<mc.zHaut-1e-6)
        note(mc.z<mc.zHaut-100-1e-6?'err':'att','position','Pivotement du plateau (CYCLE800) sans remonter la fraise : elle est à Z'+pupFr(mc.z)+', la pièce ou le bridage peuvent la toucher','piv');
    }
    base=F;
    let i=pareil(F,PLAT)?0:mc.plans.findIndex(function(p){ return p&&pareil(p,F); });
    if(i<0){ i=mc.plans.length; mc.plans.push(F); }
    mc.plan3=i;
    // tout en haut dans ce plan : 100 mm au-dessus du coin du brut le plus haut le long de l'outil
    const B=opt.boite; mc.zHaut=zHaut0;
    if(i&&B){ let m=-1/0; [B.x0,B.x1].forEach(function(x){ [B.y0,B.y1].forEach(function(y){ [B.z0,B.z1].forEach(function(z){ m=Math.max(m,pupPlanDe(F,{x:x,y:y,z:z}).z); }); }); }); mc.zHaut=m+100; }
    // les cotes X Y de la fraise dans le nouveau plan ne sont pas connues : elles viendront du prochain déplacement
    if(ici){ mc.x=ici.x; mc.y=ici.y; mc.z=ici.z; return true; }
    mc.x=null; mc.y=null; mc.z=mc.zHaut; mc.pivot=axeChange; mc.enHaut=true; xMach=true;
    return true;
  };
  const num=function(a,k){ // argument numérique k d'un cycle : null = laissé vide
    if(a[k]===undefined||a[k]==='')return null;
    const e=pupsExpr(a[k],0,vars);
    if(!e||a[k].slice(e.i).trim()){ note('err','inconnu','Valeur pas comprise : '+a[k].slice(0,60)); return null; }
    return e.v;
  };
  const cycle=function(C){
    // un trou, à la position actuelle X Y : plan de référence + sécurité, course, retour au plan RTP
    if(mc.x===null||mc.y===null){ note('err','cycle','Cycle de perçage sans position X Y connue','xy'); return; }
    const a=C.a,n=function(k){ return num(a,k); },nom='CYCLE'+C.n;
    const rtp=n(0),rfp=n(1),sd=Math.abs(n(2)||0),dp=n(3),dpr=n(4);
    if(rtp===null||rfp===null||(dp===null&&dpr===null)){ note('err','cycle',nom+' : plan de retour, plan de référence ou profondeur absent','p'+C.n); return; }
    const dz=dec[2],Rt=rtp*mc.pouce+dz,Rf=rfp*mc.pouce+dz,Zf=dp!==null?dp*mc.pouce+dz:Rf-Math.abs(dpr)*mc.pouce,Zs=Rf+sd*mc.pouce;
    if(Rt<Rf-1e-9||Zf>=Rf){ note('err','cycle',nom+' : plans dans le mauvais ordre (retour, référence, fond) — la machine s’arrête en alarme','o'+C.n); return; }
    const F0=mc.F,S0=mc.S,sens0=mc.sens,tour0=mc.fTour,dtb=n(5);
    const att=function(v){ // temporisation : secondes, ou tours de broche si la valeur est négative
      if(v>0)pause(v); else if(v<0&&mc.S>0)pause(-v*60/mc.S); };
    const vers=function(z,r){ va(null,null,z,r); };
    if(mc.z===null)vers(Rt,true);
    if(Math.abs(mc.z-Zs)>1e-9)vers(Zs,true);
    if(C.n===83){
      // FDEP / FDPR : 1re profondeur ; DAM : diminution (négatif : facteur) ; _MDEP : passe mini ; VARI 0 : brise-copeaux, 1 : débourrage
      const fdep=n(5),fdpr=n(6),dam=n(7)||0,bas=n(8),dts=n(9),frf=n(10),vari=n(11),mdep=n(13),vrt=n(14),dtd=n(15),dis=n(16);
      let pas=fdep!==null?Rf-(fdep*mc.pouce+dz):fdpr!==null?Math.abs(fdpr)*mc.pouce:Rf-Zf,z=Rf,k=0;
      if(!(pas>1e-6)){ note('err','cycle',nom+' : première profondeur nulle','fd'); pas=Rf-Zf; }
      const mini=mdep>0?mdep*mc.pouce:0;
      while(z>Zf+1e-6&&k++<5000){
        let zz=Math.max(Zf,z-pas);
        if(!mini&&zz>Zf+1e-6&&zz-Zf<pas/2&&dam)zz=(z+Zf)/2; // les deux dernières passes sont égalisées
        if(k===1&&frf>0)mc.F=F0*frf;
        vers(zz,false); mc.F=F0; z=zz;
        if(z<=Zf+1e-6)break;
        att(bas);
        if(vari===1){ vers(Zs,true); att(dts); vers(Math.min(Zs,z+(dis>0?dis*mc.pouce:Math.min(7,Math.max(0.6,(Rf-z)/50)))),true); }
        else vers(z+(vrt>0?vrt*mc.pouce:1),false);
        pas=dam<0?pas*Math.abs(dam):dam>0?pas-dam*mc.pouce:pas;
        if(pas<mini)pas=mini; if(!(pas>0.01))pas=Math.max(0.01,dam>0?dam*mc.pouce:0.01);
      }
      att(dtd?dtd:bas);
      vers(Rt,true);
    }else if(C.n===84){
      // taraudage rigide : le cycle fait tourner la broche ; avance = pas × vitesse
      const sdac=n(6),mpit=n(7),pit=n(8),sst=n(10),sst1=n(11),vari=n(15);
      const pas=pit?Math.abs(pit):mpit?PUPS_PAS[Math.round(Math.abs(mpit))]||0:0,sg=(pit||mpit||1)<0?-1:1;
      if(!(pas>0))note('err','cycle','CYCLE84 sans pas de filetage','pas');
      if(vari>0)note('att','cycle','CYCLE84 avec brise-copeaux : simulé en une seule passe','v84');
      mc.fTour=false; if(sst>0)mc.S=sst; mc.sens=sg; mc.F=pas*mc.S*mc.pouce;
      vers(Zf,false); att(dtb);
      if(sst1>0){ mc.S=sst1; mc.F=pas*sst1*mc.pouce; } mc.sens=-sg;
      vers(Zs,false); vers(Rt,true);
      mc.sens=sdac===null?sens0:sdac===3?1:sdac===4?-1:0; mc.S=S0;
    }else if(C.n===85||C.n===89){
      const ff=C.n===85?n(6):null,rf=C.n===85?n(7):null;
      if(ff>0)mc.F=ff*mc.pouce;
      vers(Zf,false); att(dtb);
      if(rf>0)mc.F=rf*mc.pouce;
      vers(Zs,false); vers(Rt,true);
    }else if(C.n===86){
      const sdir=n(6); if(sdir===3||sdir===4)mc.sens=sdir===3?1:-1;
      vers(Zf,false); att(dtb); mc.sens=0;
      vers(Rt,true);
    }else{ vers(Zf,false); if(C.n===82)att(dtb); vers(Rt,true); }
    mc.F=F0; mc.fTour=tour0;
  };
  /* ----- appel « NOM( … ) » ; rend false si le mot n'est pas un appel connu ----- */
  const appel=function(nom,a,sm){
    const m=/^CYCLE(\d+)$/.exec(nom),n=m?+m[1]:0;
    if(n===81||n===82||n===83||n===84||n===85||n===86||n===89){ if(sm)modal={n:n,a:a}; else cycle({n:n,a:a}); return true; }
    if(n===800){
      if(incliner(a)){ incline(false); return true; }
      note('err','plan','CYCLE800 en mode '+a[3]+' : écriture des angles pas encore simulée, le trajet n’est ni montré ni contrôlé jusqu’au prochain plan','800');
      incline(true); return true;
    }
    if(n===832){ const t=a.length?num(a,0):0; mc.hsc=t>0; return true; }
    if(nom==='MSG'){ mc.msg=pupsMessage(a.join(','),vars); return true; }
    if(nom==='WORKPIECE'){
      if(a[3]==='"BOX"'){ const v=[5,6,8,9,10,11].map(function(k){ return num(a,k); });
        if(v.every(function(x){ return x!==null; }))brut={x0:Math.min(v[2],v[4]),x1:Math.max(v[2],v[4]),y0:Math.min(v[3],v[5]),y1:Math.max(v[3],v[5]),z0:Math.min(v[0],v[1]),z1:Math.max(v[0],v[1])}; }
      return true;
    }
    if(nom==='SETMS')return true;
    return false;
  };
  const sousProg=function(n){ note('err','inconnu','Sous-programme '+n+' : absent de ce fichier, pas simulé — la suite peut différer de la machine','sp'+n); };
  const non=function(k){ note('err','inconnu',k+' ('+PUPS_NON[k]+') : pas encore simulé, la suite peut différer de la machine','non'+k); };
  /* ----- bloc ISO : tous ses mots sont lus d'abord, puis exécutés dans l'ordre de la machine ----- */
  const bloc=function(s){
    const V={},IA={},n=s.length,mAvant=[],mApres=[],appels=[];
    let i=0,g4=false,supa=false,m6=false,sm=false,mvt=false,trans=null,tour=null,f4=null,s4=null,rot=false,cr=null,dNeuf=null;
    const RN=/(?:([GMXYZFSTDHNIJKABCUVWE])\s*([-+]?(?:\d+\.?\d*|\.\d+)))(?![\d.]|\s*=(?!=))/y;
    const adresse=function(L,v,q){ // L : lettre ou nom d'adresse, v : valeur, q : 'AC' | 'IC' | ''
      if(L==='G'){
        const g='G'+v;
        if(v>=0&&v<=3){ mc.mode=v; }
        else if(v===4)g4=true;
        else if(v===17||v===18||v===19)mc.plan=v;
        else if(v===40||v===41||v===42)mc.corr=v;
        else if(v===53||v===153)supa=true;
        else if((v>=54&&v<=57)||(v>=505&&v<=599))mc.origine(g);
        else if(v===500){ mc.origine(g); note('att','origine','G500 : origine pièce annulée, les cotes partent de l’origine de base de la machine','500'); }
        else if(v===70||v===700){ mc.pouce=25.4; note('att','unite','Programme en pouces ('+g+')','p'); }
        else if(v===71||v===710)mc.pouce=1;
        else if(v===90)mc.abs=true; else if(v===91)mc.abs=false;
        else if(v===94)mc.fTour=false; else if(v===95)mc.fTour=true;
        else if(v===96){ note('att','inconnu','G96 : vitesse de coupe constante, pas simulée','g96'); }
        else if(PUPS_NON[g])non(g);
        else if(!PUPS_G_NEUTRES[v])note('att','inconnu',g+' : code inconnu du pupitre','g'+v);
      }else if(L==='M'){
        if(v===6)m6=true;
        else if(v===3||v===4)mAvant.push(v);
        else if(v===0||v===1||v===2||v===30||v===17||v===5||v===9)mApres.push(v);
        else if(v===7||v===8)mc.arros=true;
        else if(v===19)mc.sens=0;
        else if(!(v>=40&&v<=45))note('att','machine','M'+v+' : fonction propre à la machine, pas simulée','m'+v);
      }else if(L==='F'){ if(g4)f4=v; else mc.F=v*mc.pouce; }
      else if(L==='S'){ if(g4)s4=v; else mc.S=Math.abs(v); }
      else if(L==='T')mc.Tpret=v;
      else if(L==='D')dNeuf=v;
      else if(L==='X'||L==='Y'||L==='Z'){ V[L]=v*mc.pouce; IA[L]=q; mvt=true; }
      else if(L==='I'||L==='J'||L==='K'){ V[L]=v*mc.pouce; IA[L]=q; }
      else if(L==='CR')cr=v*mc.pouce;
      else if(L==='TURN')tour=v;
      else if(L==='A'||L==='B'||L==='C'){
        rot=true; V['$'+L]=v;
        if(Math.abs(v)>1e-9){ note('err','axe','Axe '+L+' incliné : pas encore simulé, le trajet n’est ni montré ni contrôlé jusqu’au retour à plat','a'+L); }
      }
      else if(L==='SPOS'||L==='SPOSA')mc.sens=0;
      else if(PUPS_NON[L])non(L);
      else if(L==='H'||PUPS_NEUTRES[L]){ if(L==='H')note('att','machine','H'+v+' : fonction propre à la machine, pas simulée','h'+v); }
      else note('att','inconnu','Mot '+L+' : inconnu du pupitre','mot'+L);
    };
    while(i<n){
      const c=s[i];
      if(c===' '||c==='\t'||c===','){ i++; continue; }
      RN.lastIndex=i; let m=RN.exec(s);
      if(m){ i=RN.lastIndex; if(m[1]!=='N')adresse(m[1],+m[2],''); continue; }
      m=/^R(\d+|\[)/.exec(s.slice(i,i+12));
      if(m){ // R50=…
        let k=i+1,nr=null;
        if(m[1]==='['){ const e=pupsExpr(s,i+2,vars); if(e&&s[e.i]===']'){ nr=e.v; k=e.i+1; } }
        else{ nr=+m[1]; k=i+1+m[1].length; }
        while(s[k]===' ')k++;
        const e=nr!==null&&s[k]==='='&&s[k+1]!=='='?pupsExpr(s,k+1,vars):null;
        if(!e){ note('err','inconnu','Calcul pas compris : '+s.slice(i,i+60)); break; }
        vars['R'+nr]=e.v; i=e.i; continue;
      }
      m=/^\$?[A-Z_][A-Z0-9_$]*/.exec(s.slice(i,i+64));
      if(!m){ note('err','inconnu','Texte pas compris : '+s.slice(i,i+60)); break; }
      const nom=m[0]; let k=i+nom.length; while(s[k]===' '||s[k]==='\t')k++;
      if(s[k]==='='&&s[k+1]!=='='){
        // adresse étendue : X=…, CR=…, S1=…, T="NOM", X=IC( … ) ou variable de l'utilisateur
        k++; while(s[k]===' ')k++;
        const t=/^"([^"]*)"/.exec(s.slice(k,k+80));
        if(t){ if(nom==='T')mc.Tpret=t[1]; else if(vars[nom]===undefined)note('att','inconnu','Mot '+nom+' : inconnu du pupitre','mot'+nom); i=k+t[0].length; continue; }
        const q=/^(AC|IC|DC|ACP|ACN|CAC|CIC)\s*\(/.exec(s.slice(k,k+12)); let e;
        if(q){ const g=pupsArgs(s,k+q[0].length-1),x=g?pupsExpr(g.a[0]||'',0,vars):null; e=x?{v:x.v,i:g.i}:null; }
        else e=pupsExpr(s,k,vars);
        if(!e){ note('err','inconnu','Valeur pas comprise : '+s.slice(i,i+60)); break; }
        i=e.i;
        const x1=/^([SM])(\d)$/.exec(nom);
        if(vars[nom]!==undefined&&!/^[A-Z]$/.test(nom))vars[nom]=e.v;
        else if(x1){ if(x1[2]==='1')adresse(x1[1],e.v,''); else note('att','machine',nom+' : autre broche, pas simulée',nom); }
        else if(/^[XYZ]\d$/.test(nom)||/^[UVW]$/.test(nom))note('err','axe','Axe '+nom+' : pas simulé','a'+nom);
        else adresse(nom,e.v,q?q[1]:'');
        continue;
      }
      const g=s[k]==='('?pupsArgs(s,k):null;
      if(s[k]==='('&&!g){ note('err','inconnu','Parenthèse pas fermée : '+s.slice(i,i+60)); break; }
      i=g?g.i:i+nom.length;
      if(nom==='MCALL'){ sm=true; modal=null; }
      else if(nom==='SUPA')supa=true;
      else if(nom==='TRANS'||nom==='ATRANS')trans=nom;
      else if(nom==='TRAORI')note('att','plan','TRAORI : les mouvements sont montrés outil vertical','traori');
      else if(nom==='RET')mApres.push(17);
      else if(nom==='EXTERN'||nom==='PROC')break;
      else if(PUPS_NON[nom]){ if(!((nom==='ROT'||nom==='SCALE'||nom==='MIRROR')&&i>=n))non(nom); else dec=[0,0,0]; if(/^A?(ROTS?|SCALE|MIRROR)$/.test(nom))break; }
      else if(PUPS_NEUTRES[nom]&&nom!=='WORKPIECE'){ /* sans effet sur le trajet */ }
      else if(/^CYCLE\d+$|^MSG$|^WORKPIECE$|^SETMS$/.test(nom)){ const ici=sm; appels.push(function(){ if(!appel(nom,g?g.a:[],ici))sousProg(nom); }); }
      else if(/^\$/.test(nom))note('err','inconnu','Variable de la machine '+nom+' : inconnue du pupitre',nom);
      else{ sousProg(nom); if(!g)break; } // L100 P2, NOM( … )
    }
    // ----- exécution
    if(trans){ // décalage programmable : absolu (TRANS) ou ajouté (ATRANS)
      const b=trans==='ATRANS'?dec:[0,0,0]; dec=AX.map(function(l,k){ return b[k]+(V[l]===undefined?0:V[l]); });
      if(mvt)note('att','origine','Décalage '+trans+' : pris en compte ; l’écran montre les cotes depuis l’origine pièce','trans');
      return {arret:'',fini:false};
    }
    if(dNeuf!==null){ mc.D=dNeuf; mc.d0=dNeuf===0; }
    mAvant.forEach(function(v){ mc.sens=v===3?1:-1; });
    if(m6){
      if(mc.Tpret===null)note('att','outil','M06 sans numéro d’outil T','m6'); else mc.T=mc.Tpret;
      mc.sens=0; mAvant.forEach(function(v){ mc.sens=v===3?1:-1; });
      if(dNeuf===null)mc.d0=false; // nouvel outil : son arête D1
      if(!mc.haut())mc.z=mc.zHaut; // en haut, X Y pas encore connus
      pause(+opt.chgt);
    }
    appels.forEach(function(f){ if(!sm||!modal)f(); });
    if(rot){ // table ou tête tournée : à plat seulement si tous les axes commandés reviennent à zéro
      ['A','B','C'].forEach(function(l){ if(V['$'+l]!==undefined)angles[l]=V['$'+l]; });
      incline(['A','B','C'].some(function(l){ return Math.abs(angles[l]||0)>1e-9; }));
    }
    if(g4){ const d=f4!==null?f4:s4!==null&&mc.S>0?s4*60/mc.S:0; if(d>0)pause(d); else note('att','inconnu','G4 sans durée (F ou S)','g4'); }
    else if(supa){
      // cote machine : la hauteur de la pièce dans la machine n'est pas connue, la fraise est montrée au-dessus
      if((V.X!==undefined||V.Y!==undefined)&&V.Z===undefined&&mc.z!==null&&!mc.incl&&isFinite(+opt.zHaut)&&mc.z<mc.zHaut-100-1e-6)
        note('err','position','Déplacement machine en X Y (SUPA) sans remontée : la fraise est encore à Z'+pupFr(mc.z)+', sous le dessus du brut','sxy');
      if(V.Z!==undefined&&!mc.incl&&!mc.haut())mc.z=mc.zHaut;
      if(V.X!==undefined||V.Y!==undefined)xMach=true;
    }else if(mvt||((V.I!==undefined||V.J!==undefined)&&(mc.mode===2||mc.mode===3))){
      const A=function(l){ // cote d'arrivée : absolue (G90, AC) ou ajoutée (G91, IC) ; null = axe non écrit
        if(V[l]===undefined)return null;
        const k=AX.indexOf(l),c0=mc[l.toLowerCase()],q=IA[l];
        return (q==='IC'||(!mc.abs&&q!=='AC'))?(c0===null?0:c0)+V[l]:V[l]+dec[k];
      };
      const cen=function(l){ if(V[l]===undefined)return null; const k='IJK'.indexOf(l); return IA[l]==='AC'?V[l]+dec[k]-(mc['xyz'[k]]||0):V[l]; };
      if(mc.mode<2){
        ['I','J','K'].forEach(function(l){ if(V[l]!==undefined)note('att','inconnu','Mot '+l+' sans effet dans un déplacement droit','mot'+l); });
        const X=A('X'),Y=A('Y'),Z=A('Z');
        if(xMach&&(X!==null||Y!==null)){
          if(mc.mode===0&&Z!==null&&mc.z!==null&&Z<mc.z-1e-6&&!mc.incl)
            note('att','position','Descente en Z dans le même bloc que X Y, en revenant d’une position machine (SUPA) : la fraise arrive en biais, attention aux brides et à l’étau','biais');
          else if(mc.mode===0&&Z===null&&mc.z!==null&&mc.z<mc.zHaut-1e-6&&!mc.incl)
            note('att','position','Traversée en X Y après la descente en Z, en revenant d’une position machine (SUPA) : attention aux brides et à l’étau','biais2');
          xMach=false;
        }
        va(X,Y,Z,mc.mode===0);
      }else{
        if(V.K!==undefined&&mc.plan===17)note('att','inconnu','Mot K sans effet dans un arc du plan G17','motKa');
        mc.arc(mc.mode===2,A('X'),A('Y'),A('Z'),cen('I'),cen('J'),cr,tour>0?tour:null);
        xMach=false;
      }
      if(modal&&!sm&&(V.X!==undefined||V.Y!==undefined))cycle(modal);
    }
    let arret='',fini=false;
    mApres.forEach(function(v){
      if(v===5)mc.sens=0; else if(v===9)mc.arros=false;
      else if(v===0)arret='M0'; else if(v===1)arret='M1';
      else{ arret='M30'; fini=true; }
    });
    return {arret:arret,fini:fini};
  };
  const angles={},pour=new Map(); // pour : boucles FOR en cours, ligne du FOR → {n (variable), max}
  const cond=function(s,k){ // condition lue à partir de s[k] : {v, i} ; pas comprise = fausse, et signalée
    const e=pupsExpr(s,k,vars);
    if(!e)note('err','inconnu','Condition pas comprise : '+s.slice(0,60));
    return e||{v:0,i:s.length,faux:true};
  };
  const saut=function(s,i){ // GOTOF / GOTOB / GOTO / GOTOC : ligne visée, −1 = pas un saut, −2 = introuvable
    const m=/^GOTO([FBC]?)\s+([A-Z_]\w*)\s*$/.exec(s); if(!m)return -1;
    const j=cible(m[2],i,m[1]==='C'?'':m[1]);
    if(j<0){ if(m[1]!=='C')note('err','boucle','Saut vers '+m[2]+' : étiquette introuvable','go'+m[2]); return -2; }
    return j<=i?retour(j):j;
  };
  for(let i=0;i<lignes.length&&mc.fin===null;i++){
    mc.ln=i;
    if(mc.trop())break;
    let s=pupsNettoie(lignes[i]);
    if(!s||s[0]==='%')continue;
    if(s[0]==='/'){ note('att','saut','Bloc optionnel « / » : exécuté ici ; sur la machine, il dépend de la touche de saut de bloc','s'); s=s.replace(/^\/\d*\s*/,''); }
    if(s[0]==='N'||s[0]===':')s=s.replace(/^[N:]\s*\d+\s*/,'');
    if(s.indexOf(':')>0)s=s.replace(/^[A-Z_]\w*\s*:(?!=)\s*/,'');
    if(!s)continue;
    let r={arret:'',fini:false};
    const m=/^(IF|ELSE|ENDIF|WHILE|ENDWHILE|FOR|ENDFOR|LOOP|ENDLOOP|REPEAT|UNTIL|GOTO[FBC]?|DEF|CASE|CALL)\b/.exec(s),k=m?m[1]:'';
    if(!k)r=bloc(s);
    else if(/^GOTO/.test(k)){ const j=saut(s,i); if(j===-1)note('err','inconnu','Texte pas compris : '+s.slice(0,60)); else if(j>=0)i=j-1; }
    else if(k==='IF'){
      const e=cond(s,2),suite=s.slice(e.i).trim();
      if(suite){ if(e.v){ const j=saut(suite,i); if(j===-1)note('err','inconnu','Texte pas compris : '+suite.slice(0,60)); else if(j>=0)i=j-1; } }
      else if(!e.v&&!e.faux){ const f=cherche(i,'IF',['ENDIF','ELSE'],1); if(f<0)note('err','boucle','IF sans ENDIF'); else i=f; }
    }else if(k==='ELSE'){ const f=cherche(i,'IF',['ENDIF'],1); if(f<0)note('err','boucle','ELSE sans ENDIF'); else i=f; }
    else if(k==='WHILE'){ if(!cond(s,5).v){ const f=cherche(i,'WHILE',['ENDWHILE'],1); if(f<0)note('err','boucle','WHILE sans ENDWHILE'); else i=f; } }
    else if(k==='ENDWHILE'||k==='ENDLOOP'){ const f=cherche(i,k,[k.slice(3)],-1); if(f>=0)i=retour(f)-1; }
    else if(k==='FOR'){
      const q=/^FOR\s+([A-Z_]\w*)\s*=/.exec(s),a=q?pupsExpr(s,q[0].length,vars):null,t=a?/^\s*TO\b/.exec(s.slice(a.i)):null,b=t?pupsExpr(s,a.i+t[0].length,vars):null;
      const f=cherche(i,'FOR',['ENDFOR'],1);
      if(!b||f<0)note('err','inconnu','Boucle FOR pas comprise : '+s.slice(0,60));
      else{ vars[q[1]]=a.v; pour.set(i,{n:q[1],max:b.v}); if(a.v>b.v)i=f; }
    }else if(k==='ENDFOR'){ const f=cherche(i,'ENDFOR',['FOR'],-1),q=pour.get(f); if(q&&++vars[q.n]<=q.max)i=f; }
    else if(k==='UNTIL'){ const e=cond(s,5); if(!e.v&&!e.faux){ const f=cherche(i,'UNTIL',['REPEAT'],-1); if(f>=0)i=retour(f)-1; } }
    else if(k==='REPEAT'){ if(/^REPEAT\s+\w/.test(s))note('err','boucle','Répétition d’une partie du programme (REPEAT étiquette) : pas simulée','rep'); }
    else if(k==='DEF'){
      const q=/^DEF\s+(?:CHAN\s+|NCK\s+)?(REAL|INT|BOOL|CHAR|AXIS|STRING\s*\[\s*\d+\s*\])\s+(.*)$/.exec(s);
      if(!q||/\[/.test(q[2]))note('att','inconnu','Déclaration DEF pas comprise : '+s.slice(0,60));
      else q[2].split(',').forEach(function(d){ const p=d.split('='),e=p[1]===undefined?{v:0}:pupsExpr(p[1],0,vars); vars[p[0].trim()]=e?e.v:0; });
    }else if(k==='CASE'||k==='CALL')note('err','inconnu',k+' : pas simulé, la suite peut différer de la machine',k);
    mc.finBloc(r.arret,r.fini);
  }
  const R=mc.rend(); R.brut=brut;
  // à l'arrêt, seuls les paramètres R se changent sur la machine
  R.arrets.forEach(function(a){ Object.keys(a.vars).forEach(function(k){ if(!/^R\d+$/.test(k))delete a.vars[k]; }); });
  return R;
}
/* ----- choix du langage ----- */
function pupLangage(texte){
  // 'siemens' | 'fagor' | '' (rien de caractéristique) d'après le début du programme
  const t=String(texte||'').slice(0,60000).split(/\r\n|\n|\r/).slice(0,600);
  let s=0,f=0;
  t.forEach(function(l){
    if(/_N_\w+_(MPF|SPF)|\bCYCLE\d+\s*\(|\bMCALL\b|\bSTOPRE\b|\bSUPA\b|\bTRAORI\b|\bGOTO[FB]\b|\bMSG\s*\(|\bCR\s*=|^\s*(N\d+\s*)?R\d+\s*=|^\s*;/i.test(l))s++;
    if(/#(MSG|HSC|FLUSH|CS|ACS|RTCP)\b|^\s*%[^_]|^\s*(N\d+\s*)?P\d+\s*=|\$(WHILE|IF|GOTO|ENDWHILE)\b|\bG8[1-5]\b.*\bI-?\d|^\s*\(/i.test(l))f++;
  });
  return s>f?'siemens':f>s?'fagor':'';
}
function pupMachineCn(setup){ // langage de la machine du posage (Siemens par défaut, comme faoPost)
  const p=FAO_POSTS[setup&&(setup.machine||setup.post)]||FAO_POSTS.siemens630;
  return p&&p.kind==='fagor'?'fagor':'siemens';
}
function pupLireCn(texte,opt,cn){ return cn==='siemens'?pupLireSiemens(texte,opt):pupLire(texte,opt); }
