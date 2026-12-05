/* ----- FAO — V1.6.3 : CHANFREINS AUTO (Fred, 05/12 : « y a-t-il un moyen de reconnaître les
   chanfreins en automatique, de créer l'outil si pas existant et de l'appliquer sur les chanfreins
   issus de ConceptCAD mais aussi des STEP ? […] les chanfreins qui s'arrêtent avant les faces
   verticales » ; « garder l'idée de pouvoir ébavurer toutes les arêtes possibles / visibles suivant
   Z » ; « en automatique ! » ; « avec chemin le plus court et donc par zones »).
   Opération Chanfrein en mode automatique (op.auto) :
   • lecture de la VRAIE pièce (faoHoleShapes : perçages et chanfreins compris, repère de
     l'opération) — seule la forme compte, une pièce ConceptCAD et un STEP se lisent pareil :
       - chanfrein du modèle = face d'inclinaison constante, tournée vers le haut, posée sur une
         paroi verticale (plan, cône autour d'un trou ou d'un bossage, surface quelconque) ; largeur
         et angle lus sur la face ; l'outil doit avoir le même angle ;
       - arête vive (ébavurage, op.chaEb) = arête entre une face du dessus (horizontale, vers le
         haut) et une paroi verticale qui descend : arête saillante vue d'en haut ;
       - fraisures des trous (opération Fraisure des perçages) et bords des trous (le pointage les
         casse déjà) : laissés aux perçages ;
   • arête « vive virtuelle » de chaque chanfrein (bas du chanfrein en XY, haut en Z) : même calcul
     que l'opération Chanfrein manuelle (faoChamferGeom) ;
   • collision de l'outil ENTIER (pointe, cône, corps) avec la pièce au-dessus de l'arête : le
     parcours s'arrête avant une paroi qui monte (chanfrein qui s'arrête contre une face verticale) ;
     le morceau inaccessible est compté ;
   • petits trous (axe de la fraise presque au centre) : plongée au centre ;
   • ordre : chaque trajet part au plus près de la fin du précédent → zone par zone.
   La lecture est refaite à chaque calcul (la clé du cache contient l'empreinte de la pièce). */
const FAO_CHA_EB=0.2;          // largeur d'ébavurage proposée (mm)
const FAO_CHA_WMAX=5;          // au-delà : pas un chanfrein (pente, dépouille)
const FAO_CHA_STD=[3,4,6,8,10,12,16,20];
function faoChaAuto(op){ return !!(op&&op.type==='chamfer'&&op.auto); }
function faoChaCsk(h){
  // trou fraisé : fonction Perçage « fraisé », ou « Fraisure » choisie pour un trou de STEP
  if(h.feat)return h.feat.kind==='csink';
  try{const s=faoSetup(),hi=s&&s.holeInfo&&s.holeInfo[(+h.d).toFixed(2)+'@'+(+h.ztop).toFixed(2)];return !!(hi&&hi.csk);}catch(e){return false;}
}
/* ----- lecture de la pièce ----- */
function faoChaPts(e){
  // points d'une arête (repère de la forme) ; ligne : 2 points, sinon pas ≤ 0,5 mm
  let ad=null;const out=[];
  try{
    ad=new occt.BRepAdaptor_Curve_2(e);
    const t0=ad.FirstParameter(),t1=ad.LastParameter();
    const val=function(t){const p=ad.Value(t);const r=[p.X(),p.Y(),p.Z()];occFree(p);return r;};
    let n=2;
    if(ad.GetType()!==occt.GeomAbs_CurveType.GeomAbs_Line){
      let L=0,a=val(t0);
      for(let k=1;k<=16;k++){const b=val(t0+(t1-t0)*k/16);L+=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);a=b;}
      n=Math.max(4,Math.min(600,Math.ceil(L/0.5)))+1;
    }
    for(let k=0;k<n;k++)out.push(val(t0+(t1-t0)*k/(n-1)));
  }catch(err){}
  try{if(ad)ad.delete();}catch(err){}
  return out;
}
const FAO_CHA_ANG0=60,FAO_CHA_ANG1=120; // angles d'outil (au sommet) reconnus comme chanfreins
function faoChaFace(f){
  // {cls:'up'|'down'|'wall'|'chf'|'other', nz, z0, z1, cone:{x,y}|null}
  const R={cls:'other',nz:0,z0:0,z1:0,cone:null};
  let ad=null,bf=null,gP=null,gV=null,bb=null;const tmp=[];
  try{
    bb=new occt.Bnd_Box_1();occt.BRepBndLib.Add(f,bb,true);
    {const a=bb.CornerMin(),b=bb.CornerMax();R.z0=a.Z();R.z1=b.Z();occDispose([a,b]);}
    ad=new occt.BRepAdaptor_Surface_2(f,true);
    const T=occt.GeomAbs_SurfaceType,ty=ad.GetType();
    if(ty===T.GeomAbs_Cone){
      const c=ad.Cone(),ax=c.Axis(),D=ax.Direction(),L=ax.Location();tmp.push(c,ax,D,L);
      if(Math.abs(D.Z())>0.9999)R.cone={x:L.X(),y:L.Y()};
    }
    const u0=ad.FirstUParameter(),u1=ad.LastUParameter(),v0=ad.FirstVParameter(),v1=ad.LastVParameter();
    if(!(isFinite(u0)&&isFinite(u1)&&isFinite(v0)&&isFinite(v1)))return R;
    bf=new occt.BRepGProp_Face_2(f,false);gP=new occt.gp_Pnt_1();gV=new occt.gp_Vec_1();
    const nzs=[];
    [0.2,0.5,0.8].forEach(function(a){[0.2,0.5,0.8].forEach(function(b){
      bf.Normal(u0+(u1-u0)*a,v0+(v1-v0)*b,gP,gV);
      const l=Math.hypot(gV.X(),gV.Y(),gV.Z());if(l>1e-12)nzs.push(gV.Z()/l);
    });});
    if(!nzs.length)return R;
    const mn=Math.min.apply(null,nzs),mx=Math.max.apply(null,nzs);
    R.nz=nzs.reduce(function(s,v){return s+v;},0)/nzs.length;
    if(Math.max(Math.abs(mn),Math.abs(mx))<0.03)R.cls='wall';
    else if(mn>0.996)R.cls='up';
    else if(mx<-0.996)R.cls='down';
    else if(mn>0.05&&mx<0.996&&mx-mn<0.02)R.cls='chf';
  }catch(err){}
  finally{ // sorties anticipées comprises (bornes infinies, normales nulles) : rien d'oublié dans le noyau
    try{if(bb)bb.delete();}catch(err){}
    try{if(ad)ad.delete();}catch(err){}
    try{if(bf)bf.delete();}catch(err){}
    occDispose(tmp);occFree(gP);occFree(gV);
  }
  return R;
}
function faoChaChainer(items){
  // polylignes de même nature (et même largeur / angle) qui se touchent : un seul trajet
  const tol=0.02,L=items.map(function(it){return Object.assign({},it,{pts:it.pts.slice()});});
  const same=function(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<tol;};
  // largeur lue à quelques centièmes près (bout droit / bout arrondi d'un même chanfrein) : même trajet
  const ok=function(a,b){return a.k===b.k&&Math.abs(a.w-b.w)<0.06&&Math.abs((a.ang||0)-(b.ang||0))<1;};
  let merged=true;
  while(merged){
    merged=false;
    for(let i=0;i<L.length&&!merged;i++){
      const A=L[i];if(A.closed)continue;
      for(let j=i+1;j<L.length;j++){
        const B=L[j];if(B.closed||!ok(A,B))continue;
        const a0=A.pts[0],a1=A.pts[A.pts.length-1],b0=B.pts[0],b1=B.pts[B.pts.length-1];
        let P=null;
        if(same(a1,b0))P=A.pts.concat(B.pts.slice(1));
        else if(same(a1,b1))P=A.pts.concat(B.pts.slice().reverse().slice(1));
        else if(same(a0,b1))P=B.pts.concat(A.pts.slice(1));
        else if(same(a0,b0))P=A.pts.slice().reverse().concat(B.pts.slice(1));
        if(P){A.pts=P;A.w=Math.max(A.w,B.w);L.splice(j,1);merged=true;break;}
      }
    }
  }
  L.forEach(function(it){
    const P=it.pts;
    if(P.length>2&&same(P[0],P[P.length-1])){P[P.length-1]=P[0].slice();it.closed=true;}
  });
  return L;
}
function faoChaCircle(P){
  // trajet fermé presque circulaire -> {x,y,r} sinon null
  if(P.length<8)return null;
  let cx=0,cy=0;const n=P.length-1;
  for(let i=0;i<n;i++){cx+=P[i][0];cy+=P[i][1];}
  cx/=n;cy/=n;
  let r=0;for(let i=0;i<n;i++)r+=Math.hypot(P[i][0]-cx,P[i][1]-cy);r/=n;
  for(let i=0;i<n;i++)if(Math.abs(Math.hypot(P[i][0]-cx,P[i][1]-cy)-r)>Math.max(0.01,r*0.002))return null;
  return {x:cx,y:cy,r:r};
}
function faoChaMat(mesh,x,y,z){
  const segs=faoSliceZCached(mesh,Math.round(z*1000)/1000);
  return !!(segs&&segs.length&&faoSliceHit(segs,x,y,0));
}
function faoChaOrient(mesh,it,zt){
  // matière à DROITE de l'avance (sens avalant, broche M3) ; null = côté introuvable
  const P=it.pts,n=P.length;
  for(const f of [0.5,0.25,0.75,0.1,0.9]){
    const i=Math.max(0,Math.min(n-2,Math.floor((n-1)*f))),A=P[i],B=P[i+1];
    const dx=B[0]-A[0],dy=B[1]-A[1],l=Math.hypot(dx,dy);if(!(l>1e-6))continue;
    const mx=(A[0]+B[0])/2,my=(A[1]+B[1])/2,nx=-dy/l,ny=dx/l,e=Math.min(0.3,Math.max(0.05,it.w/2));
    const z=zt(i);
    const L=faoChaMat(mesh,mx+nx*e,my+ny*e,z),Rr=faoChaMat(mesh,mx-nx*e,my-ny*e,z);
    if(Rr&&!L)return true;
    if(L&&!Rr){it.pts=P.slice().reverse();return true;}
  }
  return false;
}
function faoChaLire(mesh,o){
  // -> {items:[{k:'chf'|'eb', pts:[[x,y,zArête]…] (matière à droite), closed, w, ang}], n:{…}}
  o=o||{};
  const out={items:[],n:{chf:0,eb:0,trous:0,fraisures:0,ignores:0,faces:0}};
  if(typeof occt==='undefined'||!occt||!mesh)return out;
  let shapes=[];try{shapes=faoHoleShapes();}catch(e){shapes=[];}
  let holes=[];try{holes=faoHolesDetect()||[];}catch(e){holes=[];}
  const E=occt.TopAbs_ShapeEnum;
  const raw=[];
  shapes.forEach(function(sh){
    const mF=nomsCarte(sh,E.TopAbs_FACE,E.TopAbs_SHELL),mE=nomsCarte(sh,E.TopAbs_EDGE,E.TopAbs_FACE);
    try{
      if(!mF||!mE)return;
      const F=[null];
      for(let j=1;j<=mF.Size();j++){let f=null;try{f=nomsFaceCle(mF,j);F.push(faoChaFace(f));}catch(e){F.push({cls:'other'});}occFree(f);}
      out.n.faces+=F.length-1;
      const bas={},hautZ={}; // faces chanfrein : arêtes du bas (sur une paroi), haut de la face
      for(let i=1;i<=mE.Size();i++){
        let fl=[];
        try{fl=[...new Set(nomsChaque(mE.FindFromIndex(i),function(fx){return mF.FindIndex(fx);}))].filter(function(j){return j>0;});}catch(e){fl=[];}
        if(fl.length!==2)continue;
        const A=F[fl[0]],B=F[fl[1]];if(!A||!B)continue;
        const has=function(c){return A.cls===c?A:(B.cls===c?B:null);};
        const other=function(x){return x===A?B:A;};
        const wall=has('wall');if(!wall)continue;
        const up=has('up'),ch=has('chf');
        if(!(up&&other(up)===wall)&&!(ch&&other(ch)===wall))continue;
        let e=null,P=[];
        try{e=occCastLibre(mE.FindKey(i),function(c){return occt.TopoDS.Edge_1(c);});
          if(!occt.BRep_Tool.Degenerated(e))P=faoChaPts(e);}catch(err){P=[];}
        occFree(e);
        if(P.length<2)continue;
        // sur place, au milieu de l'arête : la paroi DESCEND (matière d'un seul côté juste dessous) ;
        // arête du dessus : rien juste au-dessus (sinon arête rentrante, pied d'une paroi qui monte)
        {const m=Math.max(0,Math.min(P.length-2,Math.floor((P.length-1)/2))),A0=P[m],B0=P[m+1];
          const dx=B0[0]-A0[0],dy=B0[1]-A0[1],l=Math.hypot(dx,dy);
          if(!(l>1e-6))continue;
          const mx=(A0[0]+B0[0])/2,my=(A0[1]+B0[1])/2,mz=(A0[2]+B0[2])/2,nx=-dy/l*0.3,ny=dx/l*0.3;
          const s=function(dz){return [faoChaMat(mesh,mx+nx,my+ny,mz+dz),faoChaMat(mesh,mx-nx,my-ny,mz+dz)];};
          const dessous=s(-0.3);
          if(dessous[0]===dessous[1])continue;
          if(up&&other(up)===wall){const dessus=s(0.3);if(dessus[0]||dessus[1])continue;}
        }
        if(up&&other(up)===wall){ if(o.eb!==false)raw.push({k:'eb',pts:P,w:+o.wEb>0?+o.wEb:FAO_CHA_EB}); }
        else{ const j=F[fl[0]]===ch?fl[0]:fl[1]; (bas[j]||(bas[j]=[])).push(P); hautZ[j]=ch; }
      }
      Object.keys(bas).forEach(function(j){
        const C=hautZ[j];
        const nz=Math.max(0.05,Math.min(0.996,C.nz)),incl=Math.acos(nz);
        const ang=+(2*(90-incl*180/Math.PI)).toFixed(1);
        bas[j].forEach(function(P){
          const zs=P.map(function(p){return p[2];}),zb=Math.max.apply(null,zs);
          const zl=Math.min.apply(null,zs);
          if(zb-zl>=0.8*(C.z1-zl))return; // bout du chanfrein contre une paroi (arête qui monte) : pas une arête du bas
          if(zb-zl>0.01){out.n.ignores++;out.n.c3d=(out.n.c3d||0)+1;return;} // chanfrein 3D : à la main
          const h=C.z1-zb;
          if(!(h>0.005)){out.n.ignores++;out.n.h0=(out.n.h0||0)+1;return;}
          const w=h*nz/Math.sqrt(1-nz*nz);
          if(w>FAO_CHA_WMAX){out.n.ignores++;out.n.large=(out.n.large||0)+1;return;}
          // face inclinée qui n'est pas un chanfrein de fraise à chanfreiner (dépouille, cône) : angle d'outil hors
          // 60–120° — laissée de côté (une « fraise 11,5° » était créée, puis lue comme une 90° par le calcul)
          if(!(ang>=FAO_CHA_ANG0&&ang<=FAO_CHA_ANG1)){out.n.ignores++;out.n.angle=(out.n.angle||0)+1;return;}
          if(C.cone&&holes.some(function(hh){return hh&&faoChaCsk(hh)&&Math.hypot(+hh.x-C.cone.x,+hh.y-C.cone.y)<0.05;})){out.n.fraisures++;return;}
          raw.push({k:'chf',pts:P.map(function(p){return [p[0],p[1],p[2]+h];}),w:+w.toFixed(4),ang:ang,zb:zb});
        });
      });
    }finally{try{if(mF)mF.delete();}catch(e){}try{if(mE)mE.delete();}catch(e){}}
  });
  faoChaChainer(raw).forEach(function(it){
    const chf=it.k==='chf';
    const zt=function(i){return it.pts[i][2]-(chf?(it.pts[i][2]-(it.zb!=null?it.zb:it.pts[i][2])):0)-0.2;};
    // bords de trous (ébavurage) : le pointage des perçages les casse déjà
    if(!chf&&it.closed){
      const c=faoChaCircle(it.pts);
      if(c&&!faoChaMat(mesh,c.x,c.y,it.pts[0][2]-0.2)&&holes.some(function(hh){return hh&&Math.hypot(+hh.x-c.x,+hh.y-c.y)<0.05&&
        // même rayon que le trou (ou son lamage) : le bord d'une poche ronde autour d'un trou n'est pas un bord de trou
        (Math.abs(c.r-(+hh.d)/2)<0.3||(hh.cb&&Math.abs(c.r-(+hh.cb.d)/2)<0.3));})){out.n.trous++;return;}
    }
    if(!faoChaOrient(mesh,it,zt)){out.n.ignores++;out.n.cote=(out.n.cote||0)+1;(out.n.coteEx||(out.n.coteEx=[])).push(it.k+'@'+it.pts[0].map(function(v){return v.toFixed(1);}).join(','));return;}
    out.items.push(it);
    if(chf)out.n.chf++;else out.n.eb++;
  });
  return out;
}
/* ----- parcours ----- */
function faoChaOffset(P,d,closed){
  // décalage à GAUCHE de d (côté libre) ; coins saillants en arc, rentrants à l'intersection
  const Q=[];
  P.forEach(function(p){const q=Q[Q.length-1];if(!q||Math.hypot(p[0]-q[0],p[1]-q[1])>1e-6)Q.push(p);});
  if(closed&&Q.length>2&&Math.hypot(Q[0][0]-Q[Q.length-1][0],Q[0][1]-Q[Q.length-1][1])<1e-6)Q.pop();
  const n=Q.length;if(n<2)return [];
  const dir=function(a,b){const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l];};
  const out=[];
  for(let i=0;i<n;i++){
    const p=Q[i],hasP=closed||i>0,hasN=closed||i<n-1;
    const tin=hasP?dir(Q[(i-1+n)%n],p):null,tout=hasN?dir(p,Q[(i+1)%n]):null;
    if(!tin||!tout){const t=tin||tout;out.push([p[0]-t[1]*d,p[1]+t[0]*d,p[2]]);continue;}
    const n1=[-tin[1],tin[0]],n2=[-tout[1],tout[0]],cr=tin[0]*tout[1]-tin[1]*tout[0];
    if(cr<-1e-9){ // virage à droite : coin saillant côté libre → arc
      let a1=Math.atan2(n1[1],n1[0]),a2=Math.atan2(n2[1],n2[0]);
      while(a2>a1)a2-=2*Math.PI;
      const k=Math.max(1,Math.ceil((a1-a2)/(Math.PI/12)));
      for(let s=0;s<=k;s++){const a=a1+(a2-a1)*s/k;out.push([p[0]+d*Math.cos(a),p[1]+d*Math.sin(a),p[2]]);}
    }else{
      const c=1+n1[0]*n2[0]+n1[1]*n2[1];
      if(c>0.2){const k=d/c;out.push([p[0]+(n1[0]+n2[0])*k,p[1]+(n1[1]+n2[1])*k,p[2]]);}
      else{out.push([p[0]+n1[0]*d,p[1]+n1[1]*d,p[2]]);out.push([p[0]+n2[0]*d,p[1]+n2[1]*d,p[2]]);}
    }
  }
  if(closed)out.push(out[0].slice());
  return out;
}
function faoChaResample(P,st){
  const out=[P[0].slice()];
  for(let i=1;i<P.length;i++){
    const a=P[i-1],b=P[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.ceil(L/st));
    for(let s=1;s<=k;s++){const t=s/k;out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]);}
  }
  return out;
}
function faoChaCollFn(mesh,T){
  // (x, y, Z de l'arête, Z de pointe) -> vrai si l'outil touche la pièce ailleurs que dans le chanfrein :
  // pointe, cône et corps au-dessus de l'arête (paroi qui monte, surplomb)
  const tn=Math.tan(T.th),coneH=(T.R-T.rt)/Math.max(1e-6,tn);
  const disc=function(z,x,y,r){
    const segs=faoSliceZCached(mesh,Math.round(z*100)/100);
    return !!(segs&&segs.length)&&!faoDiscClear(segs,x,y,0,r);
  };
  return function(x,y,zt,ztip){
    if(!mesh)return false;
    if(disc(ztip+0.02,x,y,T.rt+0.01))return true;
    const z1=zt+0.05,r1=Math.min(T.R,T.rt+(z1-ztip)*tn)+0.02;
    if(disc(z1,x,y,r1))return true;
    const z2=ztip+coneH;
    // le cône s'élargit entre l'arête et son sommet : contrôlé tous les 0,25 mm (une marche basse voisine,
    // 1 mm au-dessus de l'arête, passait entre deux hauteurs contrôlées et était entaillée)
    // (matière vue à la hauteur z, rayon du cône pris en haut de la tranche : une marche qui finit entre deux
    //  hauteurs est comptée avec le plus grand rayon qu'elle peut rencontrer)
    for(let z=z1;z<z2-0.02;z+=0.25)if(disc(z,x,y,Math.min(T.R,T.rt+(Math.min(z+0.25,z2)-ztip)*tn)+0.02))return true;
    if(z2>z1+0.05&&disc(z2,x,y,T.R+0.02))return true;
    const z3=Math.max(z1,z2);
    return disc(z3+3,x,y,T.R+0.02)||disc(z3+10,x,y,T.R+0.02);
  };
}
function faoChaRuns(mesh,op,T,items,diag){
  // -> trajets {pts:[[x,y,zPointe,zArête]…], closed} et plongées {pl:1,x,y,z,zt}
  const off=Math.max(0,isFinite(+op.tipOff)?+op.tipOff:0.3);
  const tn=Math.tan(T.th),coll=faoChaCollFn(mesh,T);
  const runs=[];
  items.forEach(function(it){
    const a=it.w,b=a/tn,d=T.rt+off*tn,rho=d+a;
    if(rho>T.R+1e-9){diag.tropGros++;return;}
    // petit trou : axe presque au centre → plongée (le cône touche le bord + a)
    const c=it.closed?faoChaCircle(it.pts):null;
    if(c&&c.r-d<0.3&&!faoChaMat(mesh,c.x,c.y,it.pts[0][2]-0.2)){
      if(c.r+a>T.R){diag.tropGros++;return;}
      const zt=it.pts[0][2],z=zt-Math.max(0,c.r+a-T.rt)/tn;
      if(coll(c.x,c.y,zt,z)){diag.bloques++;return;}
      runs.push({pl:1,x:c.x,y:c.y,z:z,zt:zt});diag.plongees++;return;
    }
    let P=faoChaOffset(it.pts,d,!!it.closed);
    if(P.length<2)return;
    P=faoChaResample(P,0.5).map(function(p){return [p[0],p[1],p[2]-b-off,p[2]];});
    const ok=P.map(function(p){return !coll(p[0],p[1],p[3],p[2]);});
    const allOk=ok.every(function(v){return v;});
    if(it.closed&&allOk){runs.push({pts:P,closed:true});return;}
    // bornes affinées entre un point libre et un point bloqué
    const edge=function(pa,pb){ // pa libre, pb bloqué -> point libre le plus proche de pb
      let A=pa,B=pb;
      for(let k=0;k<8;k++){const m=[(A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2,(A[3]+B[3])/2];
        if(coll(m[0],m[1],m[3],m[2]))B=m;else A=m;}
      return A;
    };
    // fermé mais coupé : on démarre sur un point bloqué pour ne pas couper un morceau en deux
    let S=P,okS=ok;
    if(it.closed){const i0=ok.indexOf(false);S=P.slice(i0,P.length-1).concat(P.slice(0,i0+1));okS=ok.slice(i0,ok.length-1).concat(ok.slice(0,i0+1));}
    let cur=null,lost=false;
    for(let i=0;i<S.length;i++){
      if(okS[i]){
        if(!cur){cur=[];if(i>0)cur.push(edge(S[i],S[i-1]));}
        cur.push(S[i]);
      }else{
        lost=true;
        if(cur){cur.push(edge(S[i-1],S[i]));if(faoChaLen(cur)>=0.3)runs.push({pts:cur,closed:false});cur=null;}
      }
    }
    if(cur&&faoChaLen(cur)>=0.3)runs.push({pts:cur,closed:false});
    if(lost){diag.arrets++;
      // longueur laissée : sur le trajet, points bloqués
      let r=0;for(let i=1;i<S.length;i++)if(!okS[i]||!okS[i-1])r+=Math.hypot(S[i][0]-S[i-1][0],S[i][1]-S[i-1][1]);
      diag.reste=+((diag.reste||0)+r).toFixed(1);}
  });
  return runs;
}
function faoChaLen(P){let L=0;for(let i=1;i<P.length;i++)L+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return L;}
function faoChaEmit(runs,op,T,mesh,secu,depart){
  // ordre au plus court (zone par zone), entrées / sorties en quart de cercle côté libre
  const mv=[];const coll=faoChaCollFn(mesh,T);
  const opp=op.sens==='opp';
  const rnd=function(v){return Math.round(v*10000)/10000;};
  let cur=depart?{x:+depart.x,y:+depart.y,z:secu}:null;
  const push=function(m){m.x=rnd(m.x);m.y=rnd(m.y);m.z=rnd(m.z);mv.push(m);cur=m;};
  const off=Math.max(0,isFinite(+op.tipOff)?+op.tipOff:0.3);
  const overlap=isFinite(+op.overlap)&&+op.overlap>=0?Math.min(+op.overlap,5):0.5;
  const todo=runs.map(function(r){
    if(r.pl||!opp)return r;
    return {pts:r.pts.slice().reverse(),closed:r.closed};
  });
  const d2=function(p){return cur?(p[0]-cur.x)*(p[0]-cur.x)+(p[1]-cur.y)*(p[1]-cur.y):0;};
  const approach=function(x,y,zt){
    const za=Math.min(secu,zt+2);
    if(!cur)push({r:1,x:x,y:y,z:secu});
    else{ if(cur.z<secu-1e-9)push({r:1,x:cur.x,y:cur.y,z:secu}); push({r:1,x:x,y:y,z:secu}); }
    if(za<secu-1e-9)push({r:1,x:x,y:y,z:za});
  };
  let nZ=0;
  while(todo.length){
    // trajet suivant : le plus proche de la position courante
    let bi=0,bk=0,bd=1/0;
    todo.forEach(function(r,i){
      if(r.pl){const q=d2([r.x,r.y]);if(q<bd){bd=q;bi=i;bk=0;}return;}
      if(r.closed){for(let k=0;k<r.pts.length-1;k++){const q=d2(r.pts[k]);if(q<bd){bd=q;bi=i;bk=k;}}}
      else{const q=d2(r.pts[0]);if(q<bd){bd=q;bi=i;bk=0;}}
    });
    const r=todo.splice(bi,1)[0];nZ++;
    if(r.pl){
      approach(r.x,r.y,r.zt);
      push({r:0,ent:1,x:r.x,y:r.y,z:r.z});
      push({r:1,x:r.x,y:r.y,z:Math.min(secu,r.zt+2)});
      continue;
    }
    let P=r.pts;
    if(r.closed){
      const body=P.slice(bk,P.length-1).concat(P.slice(0,bk));
      P=body.concat([body[0]]);
      // recouvrement
      let acc=0;
      for(let i=1;i<P.length&&acc<overlap;i++){
        const a=P[i-1],b=P[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
        if(acc+l>=overlap){const u=(overlap-acc)/l;P=P.concat([[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u,a[3]+(b[3]-a[3])*u]]);break;}
        P=P.concat([b]);acc+=l;
      }
    }
    if(P.length<2)continue;
    const tan=function(a,b){const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[0]-a[0])/l,(b[1]-a[1])/l];};
    // côté libre : à gauche de l'avance en avalant, à droite en opposition
    const free=function(t){return opp?[t[1],-t[0]]:[-t[1],t[0]];};
    const arc=function(p,t,R,isIn){
      const nf=free(t),C=[p[0]+nf[0]*R,p[1]+nf[1]*R],pts=[];
      for(let k=0;k<=8;k++){const th=k/8*Math.PI/2;
        if(isIn)pts.push([C[0]-R*(t[0]*Math.cos(th)+nf[0]*Math.sin(th)),C[1]-R*(t[1]*Math.cos(th)+nf[1]*Math.sin(th))]);
        else pts.push([C[0]+R*(-nf[0]*Math.cos(th)+t[0]*Math.sin(th)),C[1]+R*(-nf[1]*Math.cos(th)+t[1]*Math.sin(th))]);}
      return pts;
    };
    const arcOk=function(A,p){return A.every(function(q){return !coll(q[0],q[1],p[3],p[2]);});};
    const rho=T.rt+off*Math.tan(T.th)+0.5;
    const lead0=isFinite(+op.leadR)&&+op.leadR>0?+op.leadR:Math.max(1,Math.min(4,rho));
    let lin=null,lout=null;
    const p0=P[0],p1=P[P.length-1],t0=tan(P[0],P[1]),t1=tan(P[P.length-2],P[P.length-1]);
    for(let R=lead0;R>=0.3&&!lin;R*=0.6){const A=arc(p0,t0,R,true);if(arcOk(A,p0))lin=A;}
    for(let R=lead0;R>=0.3&&!lout;R*=0.6){const A=arc(p1,t1,R,false);if(arcOk(A,p1))lout=A;}
    const S=lin?lin[0]:p0;
    approach(S[0],S[1],p0[3]);
    push({r:0,ent:1,x:S[0],y:S[1],z:p0[2]});
    if(lin)for(let k=1;k<lin.length;k++)push({r:0,ent:1,x:lin[k][0],y:lin[k][1],z:p0[2]});
    for(let k=1;k<P.length;k++)push({r:0,x:P[k][0],y:P[k][1],z:P[k][2]});
    if(lout)for(let k=1;k<lout.length;k++)push({r:0,ent:1,x:lout[k][0],y:lout[k][1],z:p1[2]});
    push({r:1,x:cur.x,y:cur.y,z:Math.min(secu,p1[3]+2)});
  }
  if(cur&&cur.z<secu-1e-9)push({r:1,x:cur.x,y:cur.y,z:secu});
  mv.zones=nZ;
  return mv;
}
function faoChaFiltre(L,op,T){
  // éléments de cette opération : chanfreins à l'angle de l'outil, arêtes vives si l'ébavurage est coché
  return L.items.filter(function(it){
    if(it.k==='eb')return op.chaEb!==false;
    return op.chaModele!==false&&Math.abs(it.ang-T.ang)<=1;
  });
}
// V1.6.5 (Fred : « l'option automatique d'ébavurage prend aussi les arêtes des chanfreins déjà réalisés
// par l'opération précédente, pas la peine ! ») : arêtes des AUTRES opérations Chanfrein du posage
// (choisies à la main, visibles) -> segments [x0,y0,z0,x1,y1,z1] ; l'ébavurage les saute.
function faoChaDejaOps(op,setup){
  if(!setup){try{const R=faoRoot();setup=(R.setups||[]).find(function(S){return (S.ops||[]).indexOf(op)>=0;});}catch(e){setup=null;}}
  return ((setup&&setup.ops)||[]).filter(function(o){
    return o&&o!==op&&o.type==='chamfer'&&!faoChaAuto(o)&&o.on!==false&&o.limit&&Array.isArray(o.limit.loop)&&o.limit.loop.length>=2&&isFinite(+o.z);
  });
}
function faoChaDejaSig(op){
  // empreinte pour la clé du cache : le parcours change si une autre opération Chanfrein change
  if(!faoChaAuto(op)||op.chaEb===false)return '';
  try{return JSON.stringify(faoChaDejaOps(op).map(function(o){return [+o.z,o.limit.closed?1:0,o.limit.loop,o.limit.loop3||0];}));}catch(e){return '';}
}
function faoChaDejaSegs(op,setup){
  const S=[];
  faoChaDejaOps(op,setup).forEach(function(o){
    const L=o.limit,lp=L.loop,L3=faoChamferLoop3(L);
    const pt=function(i){const p=lp[i];return [+p[0],+p[1],L3?+L3.pts[i][2]:+o.z];};
    const n=lp.length;
    for(let i=0;i+1<n;i++)S.push(pt(i).concat(pt(i+1)));
    if(n>2)S.push(pt(n-1).concat(pt(0))); // boucle fermée (ou chaîne refermée par la saisie) : le dernier côté aussi
  });
  return S;
}
function faoChaSansDeja(items,segs,tol){
  // retire des arêtes vives les morceaux posés sur une arête déjà chanfreinée (XY à tol près, même Z)
  if(!segs.length)return {items:items,n:0};
  let n=0;
  const pris=function(p){
    for(let k=0;k<segs.length;k++){const s=segs[k],dx=s[3]-s[0],dy=s[4]-s[1],l2=dx*dx+dy*dy;
      let t=l2>1e-12?((p[0]-s[0])*dx+(p[1]-s[1])*dy)/l2:0;if(t<0)t=0;else if(t>1)t=1;
      const qx=s[0]+dx*t-p[0],qy=s[1]+dy*t-p[1],qz=s[2]+(s[5]-s[2])*t-p[2];
      if(qx*qx+qy*qy<=tol*tol&&Math.abs(qz)<=0.3)return true;}
    return false;
  };
  const out=[];
  items.forEach(function(it){
    if(it.k!=='eb'){out.push(it);return;}
    const P=faoChaResample(it.pts,0.5),m=P.map(pris);
    if(!m.some(Boolean)){out.push(it);return;}
    n++;
    if(m.every(Boolean))return;
    // morceaux libres ; une boucle fermée est d'abord tournée pour commencer sur un point pris
    let Q=P,M=m;
    if(it.closed){const i0=m.indexOf(true);Q=P.slice(i0).concat(P.slice(1,i0+1));M=m.slice(i0).concat(m.slice(1,i0+1));}
    let run=[];
    const flush=function(){
      let L=0;for(let i=1;i<run.length;i++)L+=Math.hypot(run[i][0]-run[i-1][0],run[i][1]-run[i-1][1]);
      if(run.length>=2&&L>=1)out.push(Object.assign({},it,{pts:run,closed:false}));
      run=[];
    };
    for(let i=0;i<Q.length;i++){if(M[i])flush();else run.push(Q[i]);}
    flush();
  });
  return {items:out,n:n};
}
function faoGenChamferAuto(mesh,op,job,secu){
  const t=faoToolById(job,op.toolId),T=faoChamferTool(t);
  const diag={auto:{chf:0,eb:0,autreAngle:0,trous:0,fraisures:0,ignores:0,zones:0,plongees:0,arrets:0,bloques:0,tropGros:0}};
  op.geoDiag=diag;
  if(!T||!mesh)return [];
  const wEb=isFinite(+op.wEb)&&+op.wEb>0?+op.wEb:FAO_CHA_EB;
  const L=faoChaLire(mesh,{eb:op.chaEb!==false,wEb:wEb});
  let items=faoChaFiltre(L,op,T);
  const D=diag.auto;
  if(op.chaEb!==false){const r=faoChaSansDeja(items,faoChaDejaSegs(op,job),Math.max(0.3,wEb+0.1));items=r.items;D.deja=r.n;}
  D.chf=items.filter(function(i){return i.k==='chf';}).length;
  D.eb=items.filter(function(i){return i.k==='eb';}).length;
  D.autreAngle=L.items.filter(function(i){return i.k==='chf';}).length-D.chf;
  D.trous=L.n.trous;D.fraisures=L.n.fraisures;D.ignores=L.n.ignores;
  const runs=faoChaRuns(mesh,op,T,items,D);
  const mv=faoChaEmit(runs,op,T,mesh,secu,faoOpDepart(op));
  D.zones=mv.zones||0;
  try{mv.diag=diag;}catch(e){}
  return mv;
}
/* ----- création : bouton « Chanfreins auto » ----- */
function faoChaToolFor(setup,ang,rhoMax,reste){
  // fraise à chanfreiner de l'angle voulu, assez grosse pour le plus large chanfrein. Parmi celles
  // qui vont presque aussi près des parois que la meilleure (0,5 mm de plus laissé au plus), la plus
  // GROSSE (plus rigide) ; reprise de la bibliothèque si elle y est, sinon créée. reste(d, rt) = mm laissés.
  const tools=setup.tools||(setup.tools=[]);
  const lib=tools.filter(function(t){const T=faoChamferTool(t);return t&&t.kind==='chamfer'&&T&&Math.abs(T.ang-ang)<=0.5&&T.R>=rhoMax+0.1;});
  const cand=lib.map(function(t){const T=faoChamferTool(t);return {t:t,d:+t.d,rt:T.rt};});
  FAO_CHA_STD.forEach(function(d){ if(d<=6&&d/2>=rhoMax+0.3&&!cand.some(function(c){return !c.t&&c.d===d;}))cand.push({t:null,d:d,rt:0.25}); });
  if(!cand.some(function(c){return c.d/2>=rhoMax+0.1;})){const d=FAO_CHA_STD.find(function(x){return x/2>=rhoMax+0.5;})||20;cand.push({t:null,d:d,rt:0.25});}
  cand.forEach(function(c){ c.r=typeof reste==='function'?reste(c.d,c.rt):0; });
  const best=Math.min.apply(null,cand.map(function(c){return c.r;}));
  const ok=cand.filter(function(c){return c.r<=best+0.5;});
  // bibliothèque d'abord, puis la plus grosse
  ok.sort(function(x,y){return ((y.t?1:0)-(x.t?1:0))||(y.d-x.d);});
  const c=ok[0];
  if(c.t)return {t:c.t,neuf:false,reste:c.r};
  const n=tools.reduce(function(m,x){return Math.max(m,+x.num||0);},0)+1;
  const a=+(+ang).toFixed(1),d=c.d;
  const t={id:'T'+n+'_'+Date.now().toString(36)+'c'+Math.round(a),num:n,name:'Fraise à chanfreiner D'+d+' '+String(a).replace('.',',')+'°',
    kind:'chamfer',d:d,ang:a,dt:0.5,cornerR:0,flutes:d<6?3:2,vc:150,fz:d<6?0.02:0.03};
  tools.push(t);
  return {t:t,neuf:true,reste:c.r};
}
function faoChaNew(setup){
  setup=setup||faoSetup();
  if(!setup)return null;
  if(typeof tourIs==='function'&&tourIs(setup)){try{faoViewerMsg('Posage tour : les chanfreins auto vont dans un posage de fraisage — choisissez-en un dans l’arbre FAO.');}catch(e){}return null;}
  let am=null;
  try{ am=faoReel(function(){return faoActiveMesh(setup,'mid');}); }catch(e){ am=null; }
  const L=faoChaLire(am&&am.mesh,{eb:true,wEb:FAO_CHA_EB});
  const off=0.3;
  // un groupe par angle d'outil ; les arêtes vives vont avec le 90°
  const grp={};
  L.items.forEach(function(it){const a=it.k==='eb'?90:Math.round(it.ang*2)/2;(grp[a]||(grp[a]=[])).push(it);});
  const angs=Object.keys(grp).map(Number).sort(function(a,b){return Math.abs(a-90)-Math.abs(b-90);});
  const msg=function(s){try{faceEl.textContent=s;}catch(e){}};
  if(!angs.length){
    msg('Chanfreins auto : aucun chanfrein ni arête vive visible d’en haut dans ce posage'+(L.n.trous?' (bords de trous laissés aux perçages)':'')+'.');
    return [];
  }
  faoSnapshot('chanfreins auto');
  const made=[],outils=[];
  angs.forEach(function(a){
    const its=grp[a],th=a*Math.PI/360,tn=Math.tan(th);
    const wMax=its.reduce(function(m,i){return Math.max(m,i.w);},0);
    const rhoMax=0.25+off*tn+wMax;
    const reste=function(d,rt){
      if(!am||!am.mesh)return 0;
      const D={tropGros:0,bloques:0,plongees:0,arrets:0,reste:0};
      faoChaRuns(am.mesh,{tipOff:off},{rt:rt,th:th,R:d/2,ang:a},its,D);
      return (D.reste||0)+1000*(D.tropGros+D.bloques);
    };
    // déjà posée (même angle) : reprise, pas de double
    const deja=(setup.ops||[]).find(function(o){const T=faoChaAuto(o)&&faoChamferTool(faoToolById(setup,o.toolId));return T&&Math.abs(T.ang-a)<=0.5;});
    if(deja){made.push(deja);const tt=faoToolById(setup,deja.toolId);outils.push('T'+tt.num+' '+tt.name+' (opération déjà posée)');return;}
    const r=faoChaToolFor(setup,a,rhoMax,reste);
    const op=faoOpDefaults('chamfer');
    op.auto=true;op.toolId=r.t.id;op.tipOff=off;op.overlap=0.5;
    op.chaModele=true;op.chaEb=a===90;op.wEb=FAO_CHA_EB;
    delete op.limit;delete op.w;delete op.cside;
    setup.ops.push(op);made.push(op);
    outils.push('T'+r.t.num+' '+r.t.name+(r.neuf?' (créée)':''));
  });
  faoChanged();
  try{faoSelectOp(setup.id,made[0].id);}catch(e){}
  const nc=L.items.filter(function(i){return i.k==='chf';}).length,ne=L.items.length-nc;
  msg('Chanfreins auto : '+nc+' chanfrein(s) du modèle, '+ne+' arête(s) vive(s) à ébavurer'+
    (L.n.trous?', '+L.n.trous+' bord(s) de trou laissé(s) aux perçages':'')+(L.n.fraisures?', '+L.n.fraisures+' fraisure(s) laissée(s) aux perçages':'')+
    (L.n.angle?', '+L.n.angle+' face(s) inclinée(s) hors '+FAO_CHA_ANG0+'–'+FAO_CHA_ANG1+'° laissée(s) de côté (dépouille, cône)':'')+
    ' — '+outils.join(', ')+'.');
  return made;
}
/* ----- fiche ----- */
function faoChaModeRow(op){
  // V1.6.3 : même opération Chanfrein, deux façons de choisir les arêtes
  const r=faoRow();
  r.appendChild(faoLab('Arêtes'));
  r.appendChild(faoSel([['main','Choisies à la main','Vous cliquez les arêtes du haut à chanfreiner.'],
    ['auto','Automatique (toute la pièce)','Tous les chanfreins dessinés et, si coché, toutes les arêtes vives visibles d’en haut : trouvés seuls, pièce ConceptCAD ou STEP.']],
    op.auto?'auto':'main',function(v){
      if(v==='auto'){op.auto=true;if(op.chaModele===undefined)op.chaModele=true;if(op.chaEb===undefined)op.chaEb=true;if(!(+op.wEb>0))op.wEb=FAO_CHA_EB;}
      else{delete op.auto;if(!op.limit)op.limit={mode:'chain',loop:[],closed:false,nEdges:0,tangent:true,side:'center',extra:0};if(!(+op.w>0))op.w=0.5;}
    },'Arêtes choisies à la main, ou reconnues automatiquement sur toute la pièce (chanfreins dessinés + ébavurage)'));
  return r;
}
function faoChaRows(d,setup,op){
  const t=faoToolById(setup,op.toolId);
  d.appendChild(faoChaModeRow(op));
  d.appendChild(faoH('Reconnaissance automatique'));
  const gd=(op.geoDiag&&op.geoDiag.auto)||null;
  const info=faoHelp(gd&&!op.stale
    ?gd.chf+' chanfrein(s) du modèle, '+gd.eb+' arête(s) vive(s) ébavurée(s), '+gd.zones+' trajet(s) enchaînés au plus court'+
      (gd.plongees?', '+gd.plongees+' petit(s) trou(s) en plongée':'')+
      (gd.arrets?' · '+gd.arrets+' arrêté(s) avant une paroi : '+String(gd.reste||0).replace('.',',')+' mm que la fraise Ø'+(t?+t.d:'?')+' n’atteint pas (une fraise plus petite irait plus près)':'')+
      (gd.deja?' · '+gd.deja+' arête(s) déjà chanfreinée(s) par une autre opération Chanfrein : sautée(s)':'')+
      (gd.autreAngle?' · '+gd.autreAngle+' chanfrein(s) d’un autre angle : autre opération':'')+
      (gd.trous||gd.fraisures?' · bords de trous et fraisures : laissés aux perçages':'')+
      (gd.tropGros?' · '+gd.tropGros+' trop large(s) pour l’outil':'')+'.'
    :'Chanfreins et arêtes vives relus sur la pièce à chaque calcul (pièce ConceptCAD ou STEP).');
  d.appendChild(info);
  const cb=function(label,key,def,tip){
    const r=faoRow(),c=document.createElement('input');c.type='checkbox';c.checked=def;c.title=tip;
    c.onchange=function(){faoSnapshot(label);op[key]=c.checked;faoChanged();try{renderProps();}catch(e){}};
    r.appendChild(c);r.appendChild(faoLab(label));return r;
  };
  d.appendChild(cb('Chanfreins du modèle','chaModele',op.chaModele!==false,'Usine les chanfreins dessinés sur la pièce (même angle que la fraise), lus sur la forme : pièce ConceptCAD ou STEP.'));
  const rE=cb('Ébavurer les arêtes vives','chaEb',op.chaEb!==false,'Casse toutes les arêtes vives saillantes visibles d’en haut (dessus / paroi verticale), sauf les bords de trous (pointage des perçages).');
  if(op.chaEb!==false){
    rE.appendChild(faoLab('largeur'));
    rE.appendChild(faoNumFx(op,'wEb',isFinite(+op.wEb)&&+op.wEb>0?+op.wEb:FAO_CHA_EB,function(v){op.wEb=Math.max(0.02,v);},48,0.05,'Largeur du chanfrein d’ébavurage (mm).'));
  }
  d.appendChild(rE);
  d.appendChild(faoH('Chanfrein'));
  const r1=faoRow();
  r1.appendChild(faoLab('Décalage de pointe'));
  r1.appendChild(faoNumFx(op,'tipOff',isFinite(+op.tipOff)?+op.tipOff:0.3,function(v){op.tipOff=Math.max(0,v);},48,0.1,'La pointe descend de cette valeur sous le chanfrein : le flanc coupe, pas la pointe (fragile). 0,2 à 0,5 mm.'));
  r1.appendChild(faoLab('Sens'));
  r1.appendChild(faoSel([['avalant','Avalant'],['opp','Opposition']],op.sens==='opp'?'opp':'avalant',function(v){op.sens=v;},'Sens de coupe'));
  d.appendChild(r1);
  if(!faoChamferToolOk(t)){
    const n=document.createElement('div');n.className='fao-alert';
    n.textContent='⚠ L’outil T'+(t?t.num:'?')+' n’a pas de cône : choisissez une fraise à chanfreiner.';
    d.appendChild(n);
  }else{
    const T=faoChamferTool(t);
    d.appendChild(faoHelp('Fraise T'+t.num+' à '+T.ang+'° : chanfreins du modèle à '+T.ang+'° seulement ; les autres angles ont leur opération.'));
  }
}
