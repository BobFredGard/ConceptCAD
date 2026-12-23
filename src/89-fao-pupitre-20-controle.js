/* ============ PUPITRE SIMULÉ (2/3) : le programme lu, au format de la simulation, et ses soucis (V1.36.0) ============
   pupSequence rend les mêmes tableaux que faoViewerBuild (pts, dd, kt, cr, tp, times, lens, T, tl, po) : la
   simulation 3D (faoViewerOpen) et le contrôle des collisions (faoCollisionCheck) les prennent tels quels.
   Coordonnées du programme + origine du posage = repère de la simulation.
   Lecture seule : aucun parcours, aucune clé de cache, aucun programme exporté n'est touché. */
const PUP_REGL_CLE='minifusion_pupitre';
let pupRegl=null; // courses de la machine {x:[min,max], y:[…], z:[…], o:[X,Y] position machine de l'origine pièce}, null = non renseigné
function pupReglages(){
  if(pupRegl)return pupRegl;
  let r=null; try{ r=JSON.parse(localStorage.getItem(PUP_REGL_CLE)||'null'); }catch(e){}
  const n=function(v){ return v===null||v===undefined||v===''||!isFinite(+v)?null:+v; };
  const p=function(a){ return Array.isArray(a)?[n(a[0]),n(a[1])]:[null,null]; };
  r=r||{};
  pupRegl={x:p(r.x),y:p(r.y),z:p(r.z),o:p(r.o)};
  return pupRegl;
}
function pupReglagesGarde(r){ pupRegl=r; try{ localStorage.setItem(PUP_REGL_CLE,JSON.stringify(r)); }catch(e){} }
function pupOutil(setup,num){
  const ts=(setup&&setup.tools)||[];
  for(let i=0;i<ts.length;i++)if(ts[i]&&+ts[i].num===+num)return ts[i];
  if(typeof num==='string'){ // Siemens : T="NOM DE L’OUTIL"
    const n=num.trim().toUpperCase();
    for(let i=0;i<ts.length;i++)if(ts[i]&&n&&String(ts[i].name||'').trim().toUpperCase()===n)return ts[i];
  }
  return null;
}
function pupOptions(setup,saisies){
  // hauteur montrée quand la machine part changer d'outil : 100 mm au-dessus du brut
  const s=faoStock(),O=faoOriginPoint(setup);
  const boite=faoStockValid(s)?{x0:+s.x0-O[0],x1:+s.x1-O[0],y0:+s.y0-O[1],y1:+s.y1-O[1],z0:+s.z0-O[2],z1:+s.z1-O[2]}:null; // brut, dans le repère du programme
  return {boite:boite,zHaut:(faoStockValid(s)?+s.z1-O[2]:0)+100,chgt:isFinite(+setup.toolChg)&&+setup.toolChg>=0?+setup.toolChg:30,saisies:saisies||{}};
}
function pupSequence(R,setup){
  const O=faoOriginPoint(setup),n=R.P.length,vR=faoRapide(setup);
  const q={pts:new Array(n),dd:new Array(n),kt:new Array(n),cr:new Array(n),tp:new Array(n),tl:new Array(n),po:new Array(n),
    times:new Float64Array(n),lens:new Float64Array(n),T:0,ln:new Int32Array(n)};
  q.gr=q.ln; // contrôle de la matière : un contact par ligne du programme
  const fiche=new Map();
  const F=function(t){
    let f=fiche.get(t); if(f)return f;
    const o=pupOutil(setup,t);
    f={o:o,d:o?faoToolBodyD(o):10,k:(o&&o.kind)||'flat',cr:o?faoToolEffCr(o):0,tp:o?(faoToolTipProfile(o)||faoToolSlotTp(o)||faoToolThTp(o)):null};
    fiche.set(t,f); return f;
  };
  let t=0,len=0,i=0,pv=null,sec=null,sCle='';
  const Ls=new Float64Array(n),Vs=new Float64Array(n); // V1.40.0 : temps réel (src/88-fao-63-temps.js)
  R.bl.forEach(function(b){
    const E=R.etats[b.e],cle=E.T+'|'+E.msg;
    if(cle!==sCle){ sCle=cle; sec={type:'pupitre',name:E.msg||(E.T===null?'':'T'+E.T)}; } // une « opération » = même outil, même message
    for(;i<=b.p;i++){
      const p=R.P[i],f=F(p.t),c={x:p.x+O[0],y:p.y+O[1],z:p.z+O[2],r:p.r,ent:0,g0:0,lk:0,tr:0,ax:p.ax||null,pv:p.pv||0,ar:p.ar||0,dw:p.dw||0};
      if(pv){
        const L=Math.hypot(c.x-pv.x,c.y-pv.y,c.z-pv.z),v=p.r?vR:p.f;
        Ls[i]=L; Vs[i]=v>0?v:600; len+=L;
      }
      q.pts[i]=c; q.dd[i]=f.d; q.kt[i]=f.k; q.cr[i]=f.cr; q.tp[i]=f.tp; q.tl[i]=f.o; q.po[i]=sec;
      q.lens[i]=len; q.ln[i]=p.ln; pv=c;
    }
  });
  const dt=faoTempsTrajet(q.pts,Ls,Vs,faoTempsReglage(setup));
  q.vr=new Float64Array(n); // avance réelle moyenne du déplacement (mm/min)
  for(i=0;i<n;i++){ t+=dt[i]+(R.P[i].dw||0); q.times[i]=t; q.vr[i]=dt[i]>0?Ls[i]*60/dt[i]:0; }
  q.T=t;
  // instant de fin de chaque bloc exécuté (jamais avant celui du bloc précédent)
  q.tb=new Float64Array(R.bl.length);
  R.bl.forEach(function(b,k){ q.tb[k]=b.p>=0?q.times[b.p]:0; });
  return q;
}
function pupPointA(q,t){
  // rang du point visé à l'instant t (premier point atteint à t ou après)
  let a=0,b=q.times.length-1;
  while(a<b){ const m=(a+b)>>1; if(q.times[m]<t-1e-9)a=m+1; else b=m; }
  return a;
}
function pupSoucisTrajet(R,q,setup,regl){
  // soucis visibles sans rejouer la matière : outil absent du posage, fond du brut, courses
  const L=[],O=faoOriginPoint(setup),s=faoStock(),vus={};
  const mm=function(v){ return pupFr(v,2); };
  const cnP=pupMachineCn(setup);
  if(R.cn&&R.cn!==cnP)L.push({ln:0,g:'att',k:'langage',n:1,p:0,x:R.cn==='siemens'?'Programme Siemens, mais ce posage est réglé sur une machine Fagor':'Programme Fagor, mais ce posage est réglé sur une machine Siemens'});
  if(!faoStockValid(s))L.push({ln:0,g:'att',k:'brut',x:'Pas de brut dans ce posage : les rapides et les collisions ne sont pas contrôlés',n:1,p:0});
  if(R.brut&&faoStockValid(s)){ // Siemens : brut décrit dans le programme (WORKPIECE), comparé à celui du posage
    let e=0; ['x0','y0','z0','x1','y1','z1'].forEach(function(k){ e=Math.max(e,Math.abs(R.brut[k]+O['xyz'.indexOf(k[0])]-s[k])); });
    if(e>0.1)L.push({ln:Math.max(0,R.lignes.findIndex(function(l){ return /WORKPIECE/i.test(l); })),g:'att',k:'brut',n:1,p:0,
      x:'Le brut écrit dans le programme n’est pas celui du posage (écart '+mm(e)+' mm) : le contrôle prend celui du posage'});
  }
  const fond=new Map();
  R.P.forEach(function(p,i){
    if(p.t!==null&&!vus[p.t]){ vus[p.t]=1;
      if(!pupOutil(setup,p.t))L.push({ln:p.ln,g:'err',k:'outil',x:'Outil T'+p.t+' absent des outils du posage : simulé comme une fraise de 10 mm',n:1,p:i}); }
    if(!p.r&&faoStockValid(s)&&p.z+O[2]<+s.z0-0.01){
      const o=fond.get(q.po[i]),d=+s.z0-p.z-O[2];
      if(!o)fond.set(q.po[i],{ln:p.ln,p:i,d:d,n:1}); else{ o.n++; o.d=Math.max(o.d,d); }
    }
  });
  fond.forEach(function(o){ L.push({ln:o.ln,g:'att',k:'fond',x:'L’outil passe '+mm(o.d)+' mm sous le brut : attention à la table ou à l’étau',n:o.n,p:o.p}); });
  // courses : l'étendue suffit à prouver un dépassement ; avec la position de l'origine pièce, contrôle exact en X et Y
  const G=regl||pupReglages();
  ['x','y','z'].forEach(function(a,ia){
    const m0=G[a][0],m1=G[a][1]; if(m0===null||m1===null||!(m1>m0))return;
    if(R.P.some(function(p){ return p.pl; })&&!L.some(function(o){ return o.k==='course'&&o.g==='att'; }))
      L.push({ln:R.P.filter(function(p){ return p.pl; })[0].ln,g:'att',k:'course',x:'Courses non contrôlées sur les plans inclinés : les axes de la machine n’y suivent plus X Y Z',n:1,p:R.P.findIndex(function(p){ return p.pl; })});
    let lo=-1,hi=-1; const org=ia<2?G.o[ia]:null; let hors=null,nb=0;
    R.P.forEach(function(p,i){ if(p.a||p.pl)return;
      if(lo<0||p[a]<R.P[lo][a])lo=i; if(hi<0||p[a]>R.P[hi][a])hi=i;
      if(org!==null){ const v=org+p[a],d=v<m0?m0-v:v>m1?v-m1:0; if(d>1e-6){ nb++; if(!hors)hors={i:i,d:d}; else hors.d=Math.max(hors.d,d); } }
    });
    if(lo<0)return;
    const et=R.P[hi][a]-R.P[lo][a];
    if(hors)L.push({ln:R.P[hors.i].ln,g:'err',k:'course',x:'Course '+a.toUpperCase()+' dépassée de '+mm(hors.d)+' mm',n:nb,p:hors.i});
    else if(et>m1-m0+1e-6)L.push({ln:R.P[Math.max(lo,hi)].ln,g:'err',k:'course',x:'Course '+a.toUpperCase()+' trop courte : le programme demande '+mm(et)+' mm, la machine en a '+mm(m1-m0),n:1,p:Math.max(lo,hi)});
  });
  return L;
}
function pupSoucisMatiere(q,setup){
  // le programme est rejoué dans la matière : rapides dans le brut, porte-outil et queue
  return q.pts.length<2?[]:pupSoucisContacts(faoCollisionCheck(setup,q).hits,q);
}
function pupSoucisContacts(hits,q){
  // chaque rapide a son souci ; le porte-outil qui frotte sur des lignes qui se suivent n'en fait qu'un
  const L=[],G=[];
  hits.forEach(function(h){
    const i=pupPointA(q,h.t),ln=q.ln[i],g=h.part==='cut'?null:G.filter(function(x){ return x.part===h.part&&ln>=x.ln&&ln<=x.fin+3; })[0];
    if(g){ g.fin=Math.max(g.fin,ln); g.n++; g.d=Math.max(g.d,h.d); return; }
    G.push({part:h.part,d:h.d,n:1,t:h.t,i:i,ln:ln,fin:ln});
  });
  G.forEach(function(h){
    const i=h.i,d=pupFr(h.d,1);
    L.push({ln:q.ln[i],g:'err',k:h.part==='cut'?'rapide':'collision',n:h.n,p:i,t:h.t,
      x:h.part==='cut'?'Rapide dans la matière : la fraise y entre de '+d+' mm en G0'
        :h.part==='holder'?'Collision : le porte-outil entre de '+d+' mm dans la matière'
        :'Collision : la queue de l’outil entre de '+d+' mm dans la matière'});
  });
  return L;
}
function pupTri(L){
  return L.sort(function(a,b){ return a.ln-b.ln||(a.g===b.g?0:a.g==='err'?-1:1); });
}
function pupCoursesConnues(G){
  G=G||pupReglages();
  return ['x','y','z'].filter(function(a){ return G[a][0]!==null&&G[a][1]!==null&&G[a][1]>G[a][0]; });
}
