/* ================================================================
   FAO : TEMPS D'USINAGE RÉEL (V1.40.0) et OPÉRATION EN COURS DANS L'ARBRE
   ----------------------------------------------------------------
   Demande de Fred (23/12/2026) : « appliquer une décote à la vitesse réelle dans les rayons et pour
   les accélérations qui n'ont pas le temps de prendre leur vitesse car un nouveau rayon approche […]
   50 % pour la vitesse des rayons et une accélération graduelle sur 30 mm ».
   Un seul calcul pour l'estimation des fiches, la simulation et le pupitre :
   - à l'ENTRÉE d'un rayon (500 mm au plus, G2 / G3 ou petits segments) : avance × 50 % ;
   - un angle vif, un demi-tour, l'entrée et la sortie d'une passe comptent comme une entrée de rayon ;
   - entre deux, l'avance remonte de 50 à 100 % à accélération constante sur 30 mm, et redescend sur
     30 mm avant l'entrée suivante : moins de 60 mm entre deux = pleine avance jamais atteinte ;
   - V1.40.2 (Fred : « lors d'hélices ou spirales continues, on doit garder la vitesse indiquée […]
     juste pour simuler le ralentissement […] à l'approche d'un rayon après une longue courbe ou ligne
     droite ») : une courbe qui continue ne ralentit pas. Entrée de rayon = la courbure devient plus de
     2,5 fois plus serrée que sur les 6 mm d'avant, ou change de côté ; l'avance remonte DANS la courbe ;
   - perçages et plongées droites (le long de l'outil, après ou avant un rapide) : avance programmée ;
   - rapides : d/v + v/A (accélération du posage), triangle quand ils sont trop courts.
   Les parcours et les programmes ne dépendent pas de ces réglages (hors de faoOpMovesKey).
   ================================================================ */
const FAO_TPS_RMAX=500;             // mm — au-delà, une courbe se parcourt comme une droite
const FAO_TPS_VIF=15*Math.PI/180;   // un changement de direction plus fort = angle vif
const FAO_TPS_APP=6;                // mm — approche regardée avant un point : déjà dans la même courbe ?
const FAO_TPS_SERRE=2.5;            // courbure multipliée par plus que cela = nouveau rayon
const FAO_TPS_BASE=1;               // mm — direction mesurée sur cette longueur au moins (points arrondis au µm)
function faoRayonPct(job){ const v=job?+job.rayonPct:NaN; return isFinite(v)&&v>0?Math.max(5,Math.min(100,v)):50; }
function faoAccDist(job){ const v=job&&job.accDist!==null&&job.accDist!==''?+job.accDist:NaN; return isFinite(v)&&v>=0?Math.min(1000,v):30; }
function faoTempsReglage(job){ return {f:faoRayonPct(job)/100,D:faoAccDist(job),A:faoAccel(job)}; }
function faoTempsRapide(L,v,A){
  // secondes ; v en mm/s : trapèze, ou triangle si la pleine vitesse n'est pas atteinte
  return L<=1e-9?0:(L<v*v/A?2*Math.sqrt(L/A):L/v+v/A);
}
function faoTempsSegment(L,v0,v1,V,a){
  // secondes : part à v0, arrive à v1, ne dépasse pas V (mm/s), accélération a (mm/s²)
  const vp=Math.min(V,Math.sqrt(Math.max(0,(v0*v0+v1*v1)/2+a*L)));
  if(vp<Math.max(v0,v1)*(1-1e-9))return 2*L/(v0+v1); // arrondis : jamais atteint par faoTempsTrajet
  return (2*vp-v0-v1)/a+Math.max(0,L-(2*vp*vp-v0*v0-v1*v1)/(2*a))/vp;
}
function faoTempsTrajet(P,L,V,o){
  // P : points {x,y,z, r ou g0 (rapide), ar (rayon de l'arc qui y arrive), ax (axe outil), dw, pv} ;
  // L[i], V[i] : longueur (mm) et avance (mm/min) du segment qui arrive en i ; o : faoTempsReglage.
  // Rend la durée (s) de chaque segment.
  const n=P.length,T=new Float64Array(n),f=o.f,plat=f>=1||!(o.D>0);
  const rap=function(i){ return P[i].r||P[i].g0; };
  for(let i=1;i<n;){
    if(rap(i)){ T[i]=P[i].pv?L[i]/(V[i]/60):faoTempsRapide(L[i],V[i]/60,o.A); i++; continue; }
    // suite de coupes sans rapide ni arrêt ; les points confondus ne comptent pas
    const S=[]; let k=i;
    for(;k<n&&!rap(k)&&!(k>i&&P[k-1].dw>0);k++)if(L[k]>1e-9)S.push(k);
    const m=S.length; let a=0,b=m;
    if(m){
      const D=new Float64Array(3*m);
      for(let j=0;j<m;j++){
        const p=P[S[j]-1],q=P[S[j]],dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z,d=Math.hypot(dx,dy,dz)||1;
        D[3*j]=dx/d; D[3*j+1]=dy/d; D[3*j+2]=dz/d;
      }
      const axial=function(j){ const A=P[S[j]].ax; return !(P[S[j]].ar>0)&&Math.abs(A?D[3*j]*A[0]+D[3*j+1]*A[1]+D[3*j+2]*A[2]:D[3*j+2])>0.99999; };
      while(a<m&&axial(a)){ T[S[a]]=L[S[a]]*60/V[S[a]]; a++; }
      while(b>a&&axial(b-1)){ b--; T[S[b]]=L[S[b]]*60/V[S[b]]; }
      const direction=function(j,pas){ // direction moyenne sur 1 mm au moins, et sa longueur
        let l=0,x=0,y=0,z=0;
        for(;j>=a&&j<b&&l<FAO_TPS_BASE;j+=pas){ const w=L[S[j]]; l+=w; x+=D[3*j]*w; y+=D[3*j+1]*w; z+=D[3*j+2]*w; }
        return [x,y,z,l];
      };
      const nb=b-a,vb=new Float64Array(nb+1),vs=new Float64Array(nb),ac=new Float64Array(nb);
      for(let j=0;j<nb;j++){
        const v=V[S[a+j]]/60;
        vs[j]=v; ac[j]=plat?0:(1-f*f)*v*v/(2*o.D);
      }
      if(plat){ for(let j=0;j<nb;j++)T[S[a+j]]=L[S[a+j]]/vs[j]; }
      else if(nb){
        vb[0]=V[S[a]]/60*f; vb[nb]=V[S[b-1]]/60*f;
        const K=new Float64Array(3*nb+3),kn=new Float64Array(nb+1),entree=new Uint8Array(nb+1); // courbure en chaque point : axe × 1/R, et sa valeur
        for(let j=1;j<nb;j++){
          const A=direction(a+j-1,-1),B=direction(a+j,1);
          const cx=A[1]*B[2]-A[2]*B[1],cy=A[2]*B[0]-A[0]*B[2],cz=A[0]*B[1]-A[1]*B[0];
          const th=Math.atan2(Math.hypot(cx,cy,cz),A[0]*B[0]+A[1]*B[1]+A[2]*B[2]);
          const sn=Math.hypot(cx,cy,cz),kc=th/Math.max(1e-9,Math.min(A[3],B[3]));
          if(sn>0){ K[3*j]=cx/sn*kc; K[3*j+1]=cy/sn*kc; K[3*j+2]=cz/sn*kc; kn[j]=kc; }
          // 0,004 rad : sous ce seuil, ce peut être l'arrondi des points au µm
          let lent=th>FAO_TPS_VIF||(th>4e-3&&kc*FAO_TPS_RMAX>=1);
          if(lent){
            const u=3*(a+j-1),w=3*(a+j),brut=D[u]*D[w]+D[u+1]*D[w+1]+D[u+2]*D[w+2];
            // plus de 30° entre deux segments : un vrai angle. Sinon, même courbe juste avant = rien de nouveau
            // (les points à moins de 3 mm, ou le point juste avant, voient déjà le rayon qui arrive : pas comparés)
            if(brut>0.866)for(let i2=j-1,l=0,vu=false;i2>=0;i2--){
              l+=L[S[a+i2]]; if(l>(vu?FAO_TPS_APP:Math.max(FAO_TPS_APP,2*o.D)))break;
              const pres=i2===j-1||l<3*FAO_TPS_BASE;
              if(!i2||(pres&&entree[i2])){ lent=false; break; } // début de la passe, ou même entrée : déjà ralenti
              if(pres)continue; vu=true;
              if(kn[i2]*FAO_TPS_SERRE>=kc&&K[3*i2]*K[3*j]+K[3*i2+1]*K[3*j+1]+K[3*i2+2]*K[3*j+2]>0){ lent=false; break; }
            }
            if(lent&&brut>0.866)entree[j]=1;
          }
          const v=Math.min(V[S[a+j-1]],V[S[a+j]])/60;
          vb[j]=lent?v*f:v;
        }
        for(let j=0;j<nb;j++)vb[j+1]=Math.min(vb[j+1],Math.sqrt(vb[j]*vb[j]+2*ac[j]*L[S[a+j]]));
        for(let j=nb-1;j>=0;j--)vb[j]=Math.min(vb[j],Math.sqrt(vb[j+1]*vb[j+1]+2*ac[j]*L[S[a+j]]));
        for(let j=0;j<nb;j++)T[S[a+j]]=faoTempsSegment(L[S[a+j]],vb[j],vb[j+1],vs[j],ac[j]);
      }
    }
    i=k;
  }
  return T;
}
function faoTempsMoves(moves,fCut,fLien,fRap,o){
  // minutes d'une opération : arcs développés comme dans la simulation
  const P=[],L=[],V=[]; let pv=null;
  const pt=function(x,y,z,m,l,ar){ P.push({x:x,y:y,z:z,r:m.r?1:0,g0:m.g0?1:0,ar:ar}); L.push(l); V.push(m.r||m.g0?fRap:m.lk?fLien:fCut); };
  (moves||[]).forEach(function(m){
    if(pv&&m.arc&&!m.r){
      const q=faoArcSegs(pv,m),l=faoSegLen(pv,m);
      if(q&&q.length){ const R=Math.hypot(m.arc.i,m.arc.j); q.forEach(function(c){ pt(c[0],c[1],c[2],m,l/q.length,R); }); pv=m; return; }
    }
    pt(+m.x||0,+m.y||0,+m.z||0,m,pv?faoSegLen(pv,m):0,0); pv=m;
  });
  let t=0; faoTempsTrajet(P,L,V,o).forEach(function(d){ t+=d; });
  return t/60;
}
const faoTempsMemo=new WeakMap(); // parcours → dernier temps calculé (300 000 points : une demi-seconde, redemandée à chaque fiche)
function faoTempsOp(op,setup,mv,sf,fRap){
  // estimation d'une opération : {cut, rap, nr, tmin}, temps réel compris
  const e=faoEstimate(mv,sf.f,fRap,faoAccel(setup));
  const fc=isFinite(+sf.f)&&+sf.f>0?+sf.f:1200,fr=isFinite(+fRap)&&+fRap>0?+fRap:5000;
  const fl=op&&op.type==='troch'&&typeof faoTrFLiaison==='function'?faoTrFLiaison(op,setup):fc;
  const o=faoTempsReglage(setup),cle=[mv.length,e.cut,e.rap,fc,fl,fr,o.f,o.D,o.A].join('|');
  let g=faoTempsMemo.get(mv);
  if(!g||g.cle!==cle){ g={cle:cle,t:faoTempsMoves(mv,fc,fl>0?fl:fc,fr,o)}; faoTempsMemo.set(mv,g); }
  e.tmin=g.t;
  return e;
}
/* ----- opération en cours, surlignée dans l'arbre pendant la simulation -----
   Demande de Fred (23/12/2026) : « mettre en surbrillance l'opération qui est en cours dans l'arbre ». */
let faoOpCours=null;
function faoArbreCours(op){
  // op : opération usinée à cet instant, null = aucune. Appelée à chaque image : ne fait rien si elle n'a pas changé.
  op=op&&op.id?op:null;
  if(op===faoOpCours)return;
  faoOpCours=op; faoArbreCoursPose(true);
}
function faoArbreCoursPose(suivre){
  try{
    const tr=document.getElementById('faoTree'); if(!tr)return;
    Array.prototype.forEach.call(tr.children,function(d){
      const on=!!(faoOpCours&&d._faoOp===faoOpCours.id);
      if(d.classList.contains('encours')!==on)d.classList.toggle('encours',on);
      if(on&&suivre)try{ d.scrollIntoView({block:'nearest'}); }catch(e){}
    });
  }catch(e){}
}
function faoViewerOpCours(vw,i){
  // opération du point visé : celle du parcours, ou celle retrouvée dans le programme relu par le pupitre
  const o=vw?(vw.opl?vw.opl[i]:(vw.pup?null:vw.po&&vw.po[i])):null;
  faoArbreCours(o||null);
}
function faoProgOps(texte,setup){
  // programme écrit par ConceptCAD : chaque opération y est annoncée par son commentaire, dans l'ordre.
  // Rend l'opération de chaque ligne (null avant la première, ou si le programme vient d'ailleurs).
  let seq=[]; try{ seq=faoOpsSeq(setup); }catch(e){}
  const net=function(s){ return faoOpAscii(s).replace(/\s+/g,' ').trim(); };
  const noms=new Map(); seq.forEach(function(E){ const c=net(faoOpLabel(E.op,setup)); if(!noms.has(c))noms.set(c,[]); const l=noms.get(c); if(l.indexOf(E.op)<0)l.push(E.op); });
  let cours=null,rang=-1;
  return String(texte||'').split(/\r?\n/).map(function(l){
    const m=/^\s*(?:N\d+\s*)?(?:;\s*(.*)|\(\s*(.*?)\s*\)\s*)$/.exec(l);
    if(m){
      const c=net((m[1]||m[2]||'').replace(/ - copie \d+\/\d+.*$/,'')),L=noms.get(c);
      if(L){ // deux opérations au même libellé : la suivante dans l'ordre d'usinage
        let k=-1; for(let j=rang+1;j<seq.length&&k<0;j++)if(L.indexOf(seq[j].op)>=0)k=j;
        if(k<0)cours=L[0]; else{ rang=k; cours=seq[k].op; }
      }
    }
    return cours;
  });
}
