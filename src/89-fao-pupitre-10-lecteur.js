/* ============ PUPITRE SIMULÉ : la machine, et le lecteur de programme Fagor 8065 (V1.36.0) ============
   Fred : « Simulation pupitre Fagor et Siemens », « Pour simuler l'usinage et voir les soucis ».

   La simulation « Usinage » joue les parcours calculés ; le pupitre joue LE TEXTE du programme : ce que la
   machine recevra, y compris un fichier retouché à la main ou venu de Fusion. Ce fichier lit et exécute ce
   texte, sans écran ni posage (coordonnées du programme, en mm).

   pupLire(texte, opt) → {lignes, P, bl, etats, soucis, fin, arrets}
     P   : points {x, y, z, r (rapide), ln (ligne), t (n° d'outil), f (mm/min), dw (attente sur place, en s)}
           plan incliné (Siemens, V1.38.0) : x y z restent dans le repère de la pièce ; ax = axe de l'outil,
           pl = rang du plan dans R.plans, pv = pivotement du plateau (pas un trajet d'usinage)
     bl  : blocs EXÉCUTÉS, dans l'ordre (une ligne de boucle $WHILE y revient autant de fois) :
           {ln, p (dernier point une fois le bloc fini, −1 = aucun), e (rang de l'état), s (arrêt : 'M0' | 'M1' | 'M30')}
     etats : états affichés à l'écran (T, D, S, sens de broche, F, arrosage, fonctions G, message)
     soucis: {ln, g ('err' | 'att'), k (famille), x (texte), n (combien de fois), p (point)}
   opt.saisies : {rang de l'arrêt : {P150: 0.05}} — paramètres tapés par l'opérateur à cet arrêt.
   Règle : un code que le lecteur ne connaît pas est TOUJOURS signalé, jamais ignoré en silence. */
const PUP_MAX_BLOCS=3000000; // garde-fou d'une boucle qui ne finit pas
// fonctions G sans effet sur le trajet affiché (coins, lissage, accélérations, compensations de longueur…)
const PUP_G_NEUTRES={5:1,7:1,40:1,43:1,44:1,50:1,60:1,61:1,71:1,94:1,97:1,108:1,109:1,115:1,116:1,117:1,130:1,131:1,132:1,133:1,
  134:1,135:1,151:1,152:1,170:1,171:1,192:1,193:1,196:1,197:1,262:1,264:1,265:1,266:1,500:1,501:1};
// fonctions G connues qui changent le trajet et que le pupitre ne sait pas encore jouer
const PUP_G_NON={8:'arc tangent',9:'arc par trois points',10:'miroir',11:'miroir en X',12:'miroir en Y',13:'miroir en Z',14:'miroir',
  30:'origine polaire',33:'filetage',36:'arrondi d’angle',37:'entrée tangente',38:'sortie tangente',39:'chanfrein d’angle',63:'taraudage',
  72:'facteur d’échelle',73:'rotation du repère',74:'recherche des origines',92:'présélection d’origine',93:'avance en temps',
  100:'palpage',136:'transition',137:'transition',138:'activation du correcteur',139:'activation du correcteur',
  86:'cycle d’alésage',87:'cycle de poche rectangulaire',88:'cycle de poche circulaire',89:'cycle d’alésage',
  160:'perçage multiple',161:'perçage multiple',162:'perçage multiple',163:'perçage multiple',164:'perçage multiple',165:'perçage multiple',
  210:'cycle de fraisage de trou',211:'cycle de filetage',212:'cycle de filetage',261:'centre d’arc absolu'};
const PUP_FONCS={ABS:Math.abs,SQRT:Math.sqrt,INT:Math.trunc,ROUND:Math.round,
  SIN:function(a){return Math.sin(a*Math.PI/180);},COS:function(a){return Math.cos(a*Math.PI/180);},TAN:function(a){return Math.tan(a*Math.PI/180);},
  ASIN:function(a){return Math.asin(a)*180/Math.PI;},ACOS:function(a){return Math.acos(a)*180/Math.PI;},ATAN:function(a){return Math.atan(a)*180/Math.PI;}};
function pupCalc(txt,vars){
  // Expression Fagor : nombres, paramètres P…, + − * /, comparaisons, fonctions, [ ] ou ( ). null = pas comprise.
  // Un paramètre jamais écrit vaut 0.
  const T=String(txt).toUpperCase().match(/\d+\.?\d*|\.\d+|<>|==|<=|>=|&&|\|\||[A-Z]+|[-+*/<>()[\]]|\S/g)||[];
  let i=0,faux=false;
  const val=function(){
    const t=T[i++];
    if(t===undefined){ faux=true; return 0; }
    if(t==='-')return -val();
    if(t==='+')return val();
    if(t==='['||t==='('){ const v=ou(); const f=T[i++]; if(f!==(t==='['?']':')'))faux=true; return v; }
    if(/^[\d.]/.test(t))return +t;
    if(t==='P'){
      let n;
      if(T[i]==='['){ i++; n=ou(); if(T[i++]!==']')faux=true; }
      else if(/^\d+$/.test(T[i]||''))n=+T[i++];
      else{ faux=true; return 0; }
      const k='P'+n;
      return isFinite(+vars[k])?+vars[k]:0;
    }
    if(PUP_FONCS[t]&&(T[i]==='['||T[i]==='('))return PUP_FONCS[t](val());
    faux=true; return 0;
  };
  const prod=function(){ let v=val(); while(T[i]==='*'||T[i]==='/'){ const o=T[i++],b=val(); v=o==='*'?v*b:v/b; } return v; };
  const som=function(){ let v=prod(); while(T[i]==='+'||T[i]==='-'){ const o=T[i++],b=prod(); v=o==='+'?v+b:v-b; } return v; };
  const cmp=function(){ let v=som();
    while(/^(<>|==|<=|>=|<|>)$/.test(T[i]||'')){ const o=T[i++],b=som();
      v=(o==='<>'?v!==b:o==='=='?v===b:o==='<='?v<=b:o==='>='?v>=b:o==='<'?v<b:v>b)?1:0; }
    return v; };
  const et=function(){ let v=cmp(); while(T[i]==='&&'){ i++; const b=cmp(); v=(v&&b)?1:0; } return v; };
  const ou=function(){ let v=et(); while(T[i]==='||'){ i++; const b=et(); v=(v||b)?1:0; } return v; };
  const r=ou();
  return (faux||i<T.length||!isFinite(r))?null:r;
}
function pupMots(s){
  // Mots d'un bloc : [[lettre, texte de la valeur]…] ; un reste non lu sort en ['?', texte].
  const M=[],n=s.length; let i=0;
  while(i<n){
    const c=s.charCodeAt(i);
    if(c===32||c===9){ i++; continue; }
    const L=s[i].toUpperCase();
    if(L<'A'||L>'Z'){ M.push(['?',s.slice(i).trim()]); break; }
    let j=i+1; while(j<n&&(s[j]===' '||s[j]==='='))j++;
    if(s[j]==='['){
      let p=0,k=j; for(;k<n;k++){ if(s[k]==='[')p++; else if(s[k]===']'&&--p===0)break; }
      if(k>=n){ M.push(['?',s.slice(i).trim()]); break; }
      M.push([L,s.slice(j,k+1)]); i=k+1; continue;
    }
    let k=j; if(s[k]==='-'||s[k]==='+')k++;
    const d=k; while(k<n&&((s[k]>='0'&&s[k]<='9')||s[k]==='.'))k++;
    if(k===d){ M.push(['?',s.slice(i).trim()]); break; }
    M.push([L,s.slice(j,k)]); i=k;
  }
  return M;
}
function pupNettoie(l){
  // Commentaires retirés : ( … ) et ; … — jamais dans le texte entre guillemets d'un #MSG["…"]
  if(l.indexOf('(')<0&&l.indexOf(';')<0)return l.trim();
  let o='',q=false,p=0;
  for(let i=0;i<l.length;i++){
    const c=l[i];
    if(c==='"'&&!p)q=!q;
    if(!q){
      if(c==='('){ p++; continue; }
      if(c===')'&&p){ p--; continue; }
      if(c===';'&&!p)break;
    }
    if(!p)o+=c;
  }
  return o.trim();
}
function pupCentre(a,b,m){
  // Centre {i, j} d'un arc donné par son rayon R (R négatif : le grand arc) ; null = rayon trop petit
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),R=Math.abs(m.R);
  if(!(d>1e-9)||d/2>R+0.002)return null;
  const h=Math.sqrt(Math.max(0,R*R-d*d/4)),s=((m.cw?1:-1)*(m.R<0?-1:1));
  return {i:dx/2+s*h*dy/d,j:dy/2-s*h*dx/d};
}
function pupPlanVers(F,p){ // cotes du plan incliné → repère de la pièce (F null : à plat)
  return F?{x:F.o[0]+p.x*F.X[0]+p.y*F.Y[0]+p.z*F.Z[0],y:F.o[1]+p.x*F.X[1]+p.y*F.Y[1]+p.z*F.Z[1],z:F.o[2]+p.x*F.X[2]+p.y*F.Y[2]+p.z*F.Z[2]}:p;
}
function pupPlanDe(F,p){ // repère de la pièce → cotes du plan incliné, celles que montre l'écran de la machine
  if(!F)return p;
  const v=[p.x-F.o[0],p.y-F.o[1],p.z-F.o[2]],m=function(A){ return v[0]*A[0]+v[1]*A[1]+v[2]*A[2]; };
  return {x:m(F.X),y:m(F.Y),z:m(F.Z)};
}
function pupMachine(texte,opt){
  // état de la machine et mouvements, communs aux deux langages (Fagor ici, Siemens : 89-fao-pupitre-12-siemens.js)
  const lignes=String(texte||'').replace(/^\uFEFF/,'').split(/\r\n|\n|\r/);
  while(lignes.length&&!lignes[lignes.length-1].trim())lignes.pop();
  const P=[],bl=[],etats=[],soucis=[],vus=new Map(),arrets=[];
  const saisies=opt.saisies||{};
  const vars=Object.create(null);
  const mc={x:null,y:null,z:null,mode:0,abs:true,pouce:1,F:0,fTour:false,S:0,sens:0,T:null,Tpret:null,D:0,arros:false,hsc:false,
    plan:17,wcs:'G54',cyc:null,retour98:true,corr:40,msg:'',fin:null,ln:0,arretN:0,
    hscNom:'HSC',incl:false,d0:false,plan3:0,pivot:false,enHaut:false}; // incl : plan incliné, trajet non montré ; d0 : longueur d'outil annulée (Siemens)
  mc.zHaut=isFinite(+opt.zHaut)?+opt.zHaut:200; // hauteur montrée « tout en haut », au-dessus du brut vu dans le plan courant
  const plans=[null]; // plans inclinés rencontrés : {X, Y, Z (axes), o (origine)} dans le repère de la pièce ; 0 = à plat
  const wcsVus={};
  const note=function(g,k,x2,cle){
    // même souci répété : compté sur sa première ligne, la liste reste lisible
    const c=k+'|'+(cle===undefined?x2:cle),o=vus.get(c);
    if(o){ o.n++; return; }
    const s={ln:mc.ln,g:g,k:k,x:x2,n:1,p:P.length}; vus.set(c,s); soucis.push(s);
  };
  let sigE='',iE=-1;
  const etat=function(){
    const s=[mc.T,mc.D,mc.S,mc.sens,mc.F,mc.arros,mc.hsc,mc.mode,mc.abs,mc.plan,mc.wcs,mc.corr,mc.cyc?mc.cyc.g:0,mc.fTour,mc.plan3,mc.msg].join('|');
    if(s!==sigE){ sigE=s; iE=etats.length;
      etats.push({T:mc.T,D:mc.D,S:mc.S,sens:mc.sens,F:mc.F,arros:mc.arros,hsc:mc.hsc,msg:mc.msg,
        G:['G'+(mc.cyc?mc.cyc.g:mc.mode),'G'+mc.plan,mc.wcs,mc.abs?'G90':'G91'].concat(mc.corr!==40?['G'+mc.corr]:[]).concat(mc.fTour?['G95']:[]).concat(mc.hsc?[mc.hscNom]:[]).concat(mc.plan3?['CYCLE800']:[]),
        M:[mc.sens===1?'M3':mc.sens===-1?'M4':'M5'].concat(mc.arros?['M8']:[])}); }
    return iE;
  };
  let attente=0;
  // a : point ajouté par le pupitre (changement d'outil, G53), pas une cote du programme
  const pt=function(r,f,a){
    if(mc.incl)return;
    const p={x:mc.x,y:mc.y,z:mc.z,r:r?1:0,ln:mc.ln,t:mc.T,f:r?0:f,dw:attente,a:a?1:0}; attente=0;
    if(mc.plan3){ const F=plans[mc.plan3],v=pupPlanVers(F,p); p.x=v.x; p.y=v.y; p.z=v.z; p.pl=mc.plan3; if(F.Z[2]<0.99999)p.ax=F.Z; }
    if(mc.pivot){ mc.pivot=false; pivote(p); }
    P.push(p);
  };
  const pivote=function(p){
    // le plateau tourne : vu de la pièce, c'est la fraise qui tourne autour d'elle, au large du brut
    const q=P[P.length-1]; if(!q)return;
    const a=q.ax||[0,0,1],b=p.ax||[0,0,1],cs=Math.max(-1,Math.min(1,a[0]*b[0]+a[1]*b[1]+a[2]*b[2])),w=Math.acos(cs);
    if(w<1e-4)return;
    p.pv=1; const B=opt.boite; if(!B)return;
    const C=[(B.x0+B.x1)/2,(B.y0+B.y1)/2,(B.z0+B.z1)/2],R=Math.hypot(B.x1-B.x0,B.y1-B.y0,B.z1-B.z0)/2+60;
    let e=[b[0]-cs*a[0],b[1]-cs*a[1],b[2]-cs*a[2]],l=Math.hypot(e[0],e[1],e[2]);
    if(l<1e-6){ e=Math.abs(a[0])<0.9?[0,-a[2],a[1]]:[-a[2],0,a[0]]; l=Math.hypot(e[0],e[1],e[2]); } // demi-tour complet
    e=e.map(function(v){ return v/l; });
    const n=Math.max(3,Math.ceil(w/(Math.PI/24)));
    for(let k=1;k<n;k++){
      const s=k/n,c=Math.cos(w*s),d=Math.sin(w*s),A=[0,1,2].map(function(i){ return a[i]*c+e[i]*d; });
      const g=['x','y','z'].map(function(m,i){ return q[m]+(p[m]-q[m])*s-C[i]; });
      const h=Math.max(0,R*Math.min(1,4*Math.min(s,1-s))-(g[0]*A[0]+g[1]*A[1]+g[2]*A[2])); // au moins hors du brut, le long de l'outil
      P.push({x:g[0]+C[0]+A[0]*h,y:g[1]+C[1]+A[1]*h,z:g[2]+C[2]+A[2]*h,r:1,ln:p.ln,t:p.t,f:0,dw:k===1?p.dw:0,a:1,ax:A,pl:p.pl,pv:1});
    }
    p.dw=0;
  };
  const pause=function(s2){ // attente sur place (temporisation, changement d'outil) ; position encore inconnue : comptée au premier point
    if(!(s2>0)||mc.incl)return;
    if(!P.length||mc.x===null||mc.y===null||mc.z===null){ attente+=s2; return; }
    P.push(Object.assign({},P[P.length-1],{ln:mc.ln,t:mc.T,r:0,dw:s2,a:1,pv:0}));
  };
  const avance=function(){ return mc.fTour?mc.F*mc.S:mc.F; };
  const coupe=function(){
    // contrôles d'un mouvement en avance
    if(!(avance()>0))note('err','avance',mc.fTour&&mc.F>0?'Avance par tour (G95) sans vitesse de broche':'Déplacement en avance sans F : la machine s’arrête en alarme','f');
    if(mc.T===null)note('err','outil','Coupe sans outil appelé (T… M06)','t');
    if(!mc.sens)note('err','broche','Coupe broche arrêtée : il manque M03 (ou M04)','b'+mc.T);
    else if(!(mc.S>0))note('err','broche','Coupe avec une vitesse de broche nulle (S)','s'+mc.T);
    if(mc.corr!==40)note('att','correcteur','Correcteur de rayon G'+mc.corr+' : trajet montré comme programmé, sans la correction de la table d’outils','g');
  };
  const va=function(X,Y,Z,r){
    if(mc.d0)note('err','correcteur','Déplacement avec D0 : la longueur de l’outil n’est pas prise en compte (il manque D1)','d0');
    // déplacement droit ; les axes encore inconnus prennent la cote d'arrivée (aucun trajet inventé)
    const nx=X===null?mc.x:X,ny=Y===null?mc.y:Y; let nz=Z===null?mc.z:Z;
    const pos=mc.x!==null&&mc.y!==null&&mc.z!==null;
    const z0=mc.z; mc.x=nx; mc.y=ny; mc.z=nz; mc.enHaut=false;
    if(mc.x===null||mc.y===null)return;
    if(mc.z===null){ mc.z=mc.zHaut; note('att','position','Déplacement en X Y avant toute cote Z : la hauteur de départ n’est pas connue','z'); }
    if(!pos&&mc.pivot&&z0!==null&&z0>mc.z){ const z=mc.z; mc.z=z0; pt(1,0); mc.z=z; pt(r,avance()); if(!r)coupe(); return; } // après un pivotement : la descente est montrée et contrôlée
    if(!pos){ pt(1,0); if(!r)note('att','position','Le premier déplacement est en avance : point de départ inconnu','d'); if(!r)coupe(); return; }
    if(!r)coupe();
    pt(r,avance());
  };
  const arc=function(cw,X,Y,Z,I,J,R,K){ // K : pas (Fagor), tours en plus (Siemens, TURN)
    if(mc.plan!==17){ note('err','arc','Arc dans le plan G'+mc.plan+' : non simulé, tracé en ligne droite','pl'); va(X,Y,Z,false); return; }
    if(mc.x===null||mc.y===null||mc.z===null){ note('err','arc','Arc sans point de départ connu','dep'); va(X,Y,Z,false); return; }
    const a={x:mc.x,y:mc.y,z:mc.z},b={x:X===null?mc.x:X,y:Y===null?mc.y:Y,z:Z===null?mc.z:Z};
    let c=null;
    if(R!==null){ c=pupCentre(a,b,{R:R,cw:cw}); if(!c)note('err','arc','Arc impossible : le rayon R est trop petit pour rejoindre le point d’arrivée (ou départ et arrivée confondus)','r'); }
    else if(I!==null||J!==null)c={i:I||0,j:J||0};
    else note('err','arc','Arc sans centre I J ni rayon R','c');
    if(K!==null)note('att','arc',mc.siemens?'Hélice à plusieurs tours (TURN) : un seul tour est simulé':'Hélice à plusieurs tours (pas K) : un seul tour est simulé','k');
    if(c){
      const r0=Math.hypot(c.i,c.j),r1=Math.hypot(b.x-a.x-c.i,b.y-a.y-c.j);
      if(!(r0>1e-6)){ note('err','arc','Arc de rayon nul','n'); c=null; }
      else if(Math.abs(r0-r1)>0.01)note('err','arc','Arc faux : '+pupFr(r0)+' mm de rayon au départ, '+pupFr(r1)+' mm à l’arrivée','e');
    }
    if(!c){ va(X,Y,Z,false); return; }
    coupe();
    const q=faoArcSegs(a,{x:b.x,y:b.y,z:b.z,arc:{i:c.i,j:c.j,cw:cw}}),f=avance(),n0=P.length;
    for(let k=0;k<q.length-1;k++){ mc.x=q[k][0]; mc.y=q[k][1]; mc.z=q[k][2]; pt(0,f); }
    mc.x=b.x; mc.y=b.y; mc.z=b.z; pt(0,f); // arrivée exacte
    for(let k=n0;k<P.length;k++)P[k].ar=Math.hypot(c.i,c.j); // temps réel : rayon ralenti
  };
  const origine=function(w){
    mc.wcs=w; wcsVus[w]=1;
    if(Object.keys(wcsVus).length>1)note('att','origine','Plusieurs origines ('+Object.keys(wcsVus).join(', ')+') : toutes montrées sur la même pièce','w');
  };
  const haut=function(){ // la machine monte (changement d'outil, cote machine) : la fraise est montrée au-dessus, X Y gardés
    mc.enHaut=true;
    if(mc.x!==null&&mc.y!==null){ mc.z=Math.max(mc.zHaut,mc.z===null?-1/0:mc.z); pt(1,0,1); return true; }
    return false;
  };
  const sigVars=function(){ return Object.keys(vars).map(function(k){ return k+vars[k]; }).join(); };
  const finBloc=function(arret,fini){
    // bloc exécuté ; à un arrêt, les valeurs tapées par l'opérateur prennent effet
    bl.push({ln:mc.ln,p:P.length-1,e:etat(),s:arret});
    if(arret==='M0'||arret==='M1'){
      const n=mc.arretN++,vs={};
      Object.keys(vars).forEach(function(k){ vs[k]=vars[k]; });
      arrets.push({n:n,b:bl.length-1,ln:mc.ln,m:arret,vars:vs});
      const q=saisies[n]; if(q)Object.keys(q).forEach(function(k){ vars[k]=+q[k]||0; });
    }
    if(fini){ mc.sens=0; mc.arros=false; mc.fin='M30'; }
  };
  const trop=function(){ // garde-fou d'une boucle qui ne finit pas
    if(bl.length<=PUP_MAX_BLOCS)return false;
    note('err','boucle','Programme arrêté : la boucle ne finit pas','m'); mc.fin='boucle'; return true;
  };
  const rend=function(){
    if(mc.fin===null){ mc.ln=Math.max(0,lignes.length-1); if(P.length)note('att','fin','Le programme se termine sans M30','fin'); }
    return {cn:mc.siemens?'siemens':'fagor',lignes:lignes,P:P,bl:bl,etats:etats,soucis:soucis,fin:mc.fin,arrets:arrets,vars:vars,plans:plans};
  };
  return Object.assign(mc,{lignes:lignes,P:P,bl:bl,arrets:arrets,vars:vars,plans:plans,note:note,etat:etat,pt:pt,pause:pause,coupe:coupe,va:va,arc:arc,
    origine:origine,haut:haut,sigVars:sigVars,finBloc:finBloc,trop:trop,rend:rend});
}
function pupLire(texte,opt){
  opt=opt||{};
  const mc=pupMachine(texte,opt),lignes=mc.lignes,vars=mc.vars,zHaut=mc.zHaut;
  const note=mc.note,etat=mc.etat,pause=mc.pause,va=mc.va,arc=mc.arc,sigVars=mc.sigVars;
  const percer=function(X,Y){
    // un trou du cycle modal : approche au plan de départ, plan de référence, course, retour (G98 / G99)
    const C=mc.cyc; if(X===null&&Y===null&&C.fait)return;
    const z0=mc.z===null?zHaut:C.z0;
    C.fait=true;
    va(X,Y,null,true);
    const zr=C.Z===null?z0:C.Z;
    if(C.I===null){ note('err','cycle','Cycle G'+C.g+' sans profondeur I','i'); return; }
    va(null,null,zr,true);
    if(C.g===83){
      const n=Math.max(1,Math.round(C.J===null?1:C.J)),pas=-Math.abs(C.I);
      let zz=zr;
      for(let k=0;k<n;k++){
        if(k){ va(null,null,zr,true); va(null,null,Math.min(zr,zz+1),true); }
        zz+=pas; va(null,null,zz,false);
      }
      pause(C.K);
      va(null,null,zr,true);
    }else{
      va(null,null,mc.abs?C.I:zr+C.I,false);
      pause(C.K);
      const lent=C.g===84||C.g===85;
      if(C.g===84)mc.sens=-mc.sens;
      va(null,null,zr,!lent);
      if(C.g===84)mc.sens=-mc.sens;
    }
    if(mc.retour98&&z0>zr+1e-9)va(null,null,z0,true);
  };
  const boucles=[]; // $WHILE : {deb, tours, sig}
  const fermeture=function(i,ouvre,ferme){ // ligne du $ENDWHILE / $ENDIF (ou $ELSE) qui va avec
    let p=0;
    for(let k=i+1;k<lignes.length;k++){
      const s=lignes[k].toUpperCase();
      if(s.indexOf('$')<0)continue;
      if(ouvre.test(s))p++;
      else if(ferme.test(s)){ if(!p)return k; if(!/\$ELSE/.test(s))p--; }
    }
    return -1;
  };
  let i=0;
  for(;i<lignes.length&&mc.fin===null;i++){
    mc.ln=i;
    if(mc.trop())break;
    let s=pupNettoie(lignes[i]);
    if(!s||s[0]==='%')continue;
    if(s[0]==='/'){ note('att','saut','Bloc optionnel « / » : exécuté ici ; sur la machine, il dépend de la touche de saut de bloc','s'); s=s.replace(/^\/\d*\s*/,''); }
    const N=/^N\s*\d+\s*:?\s*/i.exec(s); if(N)s=s.slice(N[0].length);
    if(!s)continue;
    let arret='',pasFini=false;
    if(s[0]==='#'){
      const m=/^#\s*([A-Z]+)\s*(.*)$/i.exec(s),k=m?m[1].toUpperCase():'';
      if(k==='MSG'){ const t=/"([^"]*)"/.exec(s); mc.msg=t?t[1]:''; }
      else if(k==='HSC')mc.hsc=!/OFF/i.test(m[2]);
      else if(k!=='FLUSH'&&k!=='WARNING'&&k!=='SLOPE')note('att','inconnu','Instruction #'+(k||s.slice(1,12))+' : pas simulée','#'+k);
    }else if(s[0]==='$'){
      const m=/^\$\s*([A-Z]+)\s*(.*)$/i.exec(s),k=m?m[1].toUpperCase():'',reste=m?m[2]:'';
      if(k==='WHILE'||k==='IF'){
        const v=pupCalc(reste,vars);
        if(v===null)note('err','inconnu','Condition pas comprise : '+s.slice(0,60));
        if(k==='WHILE'){
          const f=fermeture(i,/\$\s*WHILE/,/\$\s*ENDWHILE/);
          if(f<0){ note('err','boucle','$WHILE sans $ENDWHILE'); }
          else if(!v){ while(boucles.length&&boucles[boucles.length-1].deb===i)boucles.pop(); i=f; }
          else{
            const B=boucles[boucles.length-1],sig=sigVars();
            if(B&&B.deb===i){
              if(B.sig===sig&&++B.tours>1){ note('att','boucle','La machine attend une correction ici : les valeurs actuelles ne la laissent pas continuer','w'+i); mc.fin='attente'; }
              B.sig=sig;
            }else boucles.push({deb:i,tours:0,sig:sig});
          }
        }else if(!v){
          const f=fermeture(i,/\$\s*IF/,/\$\s*(ENDIF|ELSE)/);
          if(f<0)note('err','boucle','$IF sans $ENDIF'); else i=f;
        }
      }else if(k==='ELSE'){ const f=fermeture(i,/\$\s*IF/,/\$\s*ENDIF/); if(f<0)note('err','boucle','$ELSE sans $ENDIF'); else i=f; }
      else if(k==='ENDWHILE'){ const B=boucles[boucles.length-1]; if(B)i=B.deb-1; }
      else if(k!=='ENDIF')note('err','inconnu','Instruction $'+k+' : pas simulée, la suite peut différer de la machine','$'+k);
    }else if(/^P\s*(\d+|\[)/i.test(s)&&/^P\s*(\d+|\[[^\]]*\])\s*=[^=]/i.test(s)){
      s.split(',').forEach(function(a){
        const m=/^\s*P\s*(\d+|\[[^\]]*\])\s*=(.*)$/i.exec(a),v=m?pupCalc(m[2],vars):null,n=m?pupCalc(m[1],vars):null;
        if(v===null||n===null)note('err','inconnu','Calcul pas compris : '+a.trim().slice(0,60)); else vars['P'+n]=v;
      });
    }else{
      // bloc ISO : tous ses mots sont lus d'abord, puis exécutés dans l'ordre de la machine
      const M=pupMots(s); let A=null,mvt=false,g53=false,tempo=false,nouvCyc=0,m6=false,mAvant=[],mApres=[];
      const V={};
      for(let q=0;q<M.length;q++){
        const L=M[q][0],tx=M[q][1];
        if(L==='?'){ note('err','inconnu','Texte pas compris : '+tx.slice(0,60)); continue; }
        const v=tx[0]==='['?pupCalc(tx,vars):+tx;
        if(v===null||!isFinite(v)){ note('err','inconnu','Valeur pas comprise : '+L+tx.slice(0,60)); continue; }
        if(L==='G'){
          if(v===0||v===1||v===2||v===3){ mc.mode=v; mc.cyc=null; }
          else if(v===4)tempo=true;
          else if(v===17||v===18||v===19)mc.plan=v;
          else if(v===53)g53=true;
          else if((v>=54&&v<=59)||v===159)mc.origine('G'+v);
          else if(v===70){ mc.pouce=25.4; note('att','unite','Programme en pouces (G70)','p'); }
          else if(v===71)mc.pouce=1;
          else if(v===80)mc.cyc=null;
          else if(v===81||v===83||v===84||v===85)nouvCyc=v;
          else if(v===82){ nouvCyc=81; note('att','cycle','G82 : perçage à pas variable sur la 8065, simulé en une seule passe','82'); }
          else if(v===90)mc.abs=true; else if(v===91)mc.abs=false;
          else if(v===94)mc.fTour=false; else if(v===95)mc.fTour=true;
          else if(v===98)mc.retour98=true; else if(v===99)mc.retour98=false;
          else if(v===40||v===41||v===42)mc.corr=v;
          else if(v===500)mc.hsc=false; else if(v===501)mc.hsc=true;
          else if(PUP_G_NON[v])note('err','inconnu','G'+v+' ('+PUP_G_NON[v]+') : pas encore simulé, la suite peut différer de la machine','g'+v);
          else if(!PUP_G_NEUTRES[v])note('att','inconnu','G'+v+' : code inconnu du pupitre','g'+v);
          if(v===501){ V.$hsc=1; }
        }else if(L==='M'){
          if(V.$hsc)continue; // G501 A… E… J… M1 : ce M1 est un réglage du lissage, pas un arrêt
          if(v===6)m6=true;
          else if(v===3||v===4)mAvant.push(v);
          else if(v===0||v===1||v===2||v===30||v===5||v===9)mApres.push(v);
          else if(v===7||v===8)mc.arros=true;
          else if(v===19)mc.sens=0;
          else if(!(v>=41&&v<=44))note('att','machine','M'+v+' : fonction propre à la machine, pas simulée','m'+v);
        }else if(L==='F')mc.F=v*mc.pouce;
        else if(L==='S')mc.S=Math.abs(v);
        else if(L==='T')mc.Tpret=v;
        else if(L==='D')mc.D=v;
        else if(L==='X'||L==='Y'||L==='Z'){ V[L]=v*mc.pouce; mvt=true; }
        else if(L==='I'||L==='J'||L==='R'||L==='K'||L==='Q')V[L]=v;
        else if(L==='A'||L==='B'||L==='C'||L==='U'||L==='V'||L==='W'){ if(!V.$hsc)note('err','axe','Axe '+L+' commandé : cette machine a trois axes, le mouvement n’est pas simulé','a'+L); }
        else if(L==='P')note('err','inconnu','Paramètre pas compris : P'+tx.slice(0,40));
        else if(!(V.$hsc&&(L==='E')))note('att','inconnu','Mot '+L+tx.slice(0,20)+' : inconnu du pupitre','mot'+L);
      }
      mAvant.forEach(function(v){ mc.sens=v===3?1:-1; });
      if(m6){
        if(mc.Tpret===null)note('att','outil','M06 sans numéro d’outil T','m6');
        else mc.T=mc.Tpret;
        mc.sens=0; mc.cyc=null; mAvant.forEach(function(v){ mc.sens=v===3?1:-1; });
        // la machine part changer l'outil : la fraise est montrée au-dessus, X Y gardés
        if(!mc.haut())mc.z=null;
        pause(+opt.chgt);
      }
      if(V.$hsc){ /* A E J : réglages du lissage */ }
      else if(tempo){ const k=V.K!==undefined?V.K:0; if(k>0)pause(k); else note('att','inconnu','G4 sans durée K','g4'); }
      else{
        A=function(l,c){ return V[l]===undefined?null:(mc.abs?V[l]:(c===null?0:c)+V[l]); };
        if((nouvCyc||mc.cyc)&&(V.Q!==undefined||(V.R!==undefined&&(nouvCyc||mc.cyc.g)!==84)))note('att','cycle','Réglage R ou Q du cycle G'+(nouvCyc||mc.cyc.g)+' : pas simulé','rq');
        if(g53){
          note('att','position','Position machine (G53) : la fraise est montrée au-dessus de la pièce','53');
          if(V.Z!==undefined)mc.haut();
        }else if(nouvCyc||mc.cyc){
          if(nouvCyc){
            // plan de départ : hauteur de l'outil au moment où le cycle commence
            const u=function(l){ return V[l]===undefined?null:V[l]; };
            mc.cyc={g:nouvCyc,z0:mc.z===null?zHaut:mc.z,Z:V.Z===undefined?null:A('Z',mc.z),I:u('I')===null?null:u('I')*mc.pouce,J:u('J'),K:u('K')||0,fait:false};
            etat(); percer(A('X',mc.x),A('Y',mc.y));
          }else if(V.X!==undefined||V.Y!==undefined||V.Z!==undefined||V.I!==undefined){
            if(V.Z!==undefined)mc.cyc.Z=A('Z',mc.z); if(V.I!==undefined)mc.cyc.I=V.I*mc.pouce; if(V.J!==undefined)mc.cyc.J=V.J; if(V.K!==undefined)mc.cyc.K=V.K;
            if(V.X!==undefined||V.Y!==undefined)percer(A('X',mc.x),A('Y',mc.y));
          }
        }else if(mvt||V.I!==undefined||V.J!==undefined){
          if(mc.mode<2)['I','J','K','R','Q'].forEach(function(l){ if(V[l]!==undefined)note('att','inconnu','Mot '+l+' sans effet dans un déplacement droit','mot'+l); });
          if(mc.mode===2||mc.mode===3)arc(mc.mode===2,A('X',mc.x),A('Y',mc.y),A('Z',mc.z),
            V.I===undefined?null:V.I*mc.pouce,V.J===undefined?null:V.J*mc.pouce,V.R===undefined?null:V.R*mc.pouce,V.K===undefined?null:V.K*mc.pouce);
          else if(mvt)va(A('X',mc.x),A('Y',mc.y),A('Z',mc.z),mc.mode===0);
        }
      }
      mApres.forEach(function(v){
        if(v===5)mc.sens=0; else if(v===9)mc.arros=false;
        else if(v===0)arret='M0'; else if(v===1)arret='M1';
        else{ arret='M30'; pasFini=true; }
      });
    }
    mc.finBloc(arret,pasFini);
  }
  return mc.rend();
}
function pupFr(v,d){ return String(+(+v).toFixed(d===undefined?3:d)).replace('.',','); }
