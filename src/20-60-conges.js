function distSeg2(px,py,ax,ay,bx,by){const dx=bx-ax,dy=by-ay,L2=dx*dx+dy*dy||1e-18;let t=((px-ax)*dx+(py-ay)*dy)/L2;t=Math.max(0,Math.min(1,t));return Math.hypot(px-(ax+t*dx),py-(ay+t*dy));}
function rotP(Q,Cx,Cy,a){const dx=Q.x-Cx,dy=Q.y-Cy,c=Math.cos(a),s=Math.sin(a);Q.x=Cx+dx*c-dy*s;Q.y=Cy+dx*s+dy*c;}
function pairKey(a,b){return a<b?a+'_'+b:b+'_'+a;}
// Écart 2D d'une arête à son entité d'esquisse, corrigé de la DÉPOUILLE : une extrusion à
// dépouille pivote sur le plan d'esquisse, ses arêtes à la hauteur z sont décalées de
// |z|·tan(angle) de l'entité qui les a produites (Barquette : fond à 35 mm, 15° → 9,4 mm).
// Sans correction, l'arête du fond n'avait jamais d'ancre (hors des 8 mm) et retombait sur
// le repli position+hauteur figées : changer calibre ou angle lui faisait perdre son arête.
function xDraftDist(skId,z2,d){
  let best=d;
  (doc.features||[]).forEach(f=>{
    if(f.type!=='extrude'||f.sketchId!==skId||f.visible===false)return;
    const a=Math.abs(+f.draft||0);if(!(a>1e-9&&a<89))return;
    best=Math.min(best,Math.abs(d-Math.abs(z2)*Math.tan(a*Math.PI/180)));
  });
  return best;
}
function xAnchorFor(m){
  // Nommage persistant d'une arête : ancre sketch (point ou entité) qui suit les éditions.
  // Le recalage se fait en 2D esquisse (insensible aux découpes qui scindent en hauteur).
  // m = milieu monde [x,y,z]. Retourne {t:'p'|'e',sk,id,z,side,far} ou null. side: 0=bas,1=haut (suit l'épaisseur).
  // Toutes les esquisses comptent (masquées = consommées : ce sont LEURS profils qui ont produit
  // les arêtes) et on garde la MEILLEURE candidature (2D d'abord, plan ensuite) — le premier
  // sketch trouvé revenait à ancrer une arête de découpe sur le profil de la plaque (ligne 2D
  // identique, autre plan) : l'ancre dérivait sur de mauvaises arêtes.
  // DEUXIÈME PASSE (RAD=8, ancre marquée far:1) : une arête née d'un CONGÉ/CHANFREIN n'est pas
  // sur l'esquisse — l'arc d'un rayon remplace le coin et se trouve à ~6 mm de toute entité 2D.
  // La passe stricte à 1 mm ne trouvait donc RIEN et l'ancre revenait null : l'arête retombait
  // sur le repli fragile position+longueur d'occApplyXFillets, puis perdait sa référence (⚠ dans
  // l'arbre) dès que le solide bougeait. Élargir seul confondait l'arc et son segment
  // colinéaire (8 sélections → 4 arêtes) : xAnchorMatch lève donc la tolérance 2D pour far:1
  // ET départage sur la position d'origine (pos0), qui est l'arête réellement cliquée.
  const scan=(RAD,far)=>{
    let best=null;
    const consider=(res,d2,w)=>{
      const sc=d2+0.25*Math.abs(w)+(res.t==='p'?-0.001:0); // plan proche avant, point avant ligne à égalité
      if(!best||sc<best.sc)best={sc,res};
    };
    for(const s of (doc.sketches||[])){
      if(!s)continue;
      let B;try{B=sketchBasis(s);}catch(e){continue;}
      const dx=m[0]-B.o.x,dy=m[1]-B.o.y,dz=m[2]-B.o.z;
      const x2=dx*B.u.x+dy*B.u.y+dz*B.u.z,y2=dx*B.v.x+dy*B.v.y+dz*B.v.z,z2=dx*B.n.x+dy*B.n.y+dz*B.n.z;
      let bestP=null,bdP=RAD;
      Object.keys(s.points||{}).forEach(pid=>{const p=s.points[pid];if(!p)return;const d=Math.hypot(p.x-x2,p.y-y2);if(d<bdP){bdP=d;bestP=pid;}});
      // z = NIVEAU du clic (repère de l'esquisse, voyage avec l'origine) : sans lui une
      // ancre point n'a AUCUNE information de hauteur — xAnchorMatch ne peut pas distinguer
      // le fond, le rebord et la couture d'une poche qui projetent tous sur ce point.
      if(bestP)consider({t:'p',sk:s.id,id:bestP,z:+z2.toFixed(3),far:far?1:0},bdP,z2);
      let bestE=null,bdE=RAD;
      (s.entities||[]).forEach(e=>{
        if(e.construction||e.ref)return; // ancre = géométrie de profil uniquement
        if(e.t==='line'){
          const A0=s.points[e.p1],B0=s.points[e.p2];if(!A0||!B0)return;
          const d=xDraftDist(s.id,z2,distSeg2(x2,y2,A0.x,A0.y,B0.x,B0.y));
          if(d<bdE){bdE=d;bestE=e;}
        }else if(e.t==='circle'||e.t==='arc'){
          const C=s.points[e.pc];if(!C||!(e.r>0))return;
          if(e.t==='arc'){
            const an=arcAngles(s,e);if(!an)return;
            const TAU=Math.PI*2;
            const rel=((Math.atan2(y2-C.y,x2-C.x)-an.a1)%TAU+TAU)%TAU;
            if(rel>an.a2-an.a1+0.05)return; // hors du span : pas cette entité
          }
          const d=xDraftDist(s.id,z2,Math.abs(Math.hypot(x2-C.x,y2-C.y)-e.r));
          if(d<bdE){bdE=d;bestE=e;}
        }
      });
      if(bestE){
        // side suit l'épaisseur : bas≈0, haut≈distance
        const dists=(doc.features||[]).filter(f=>f.type==='extrude'&&f.sketchId===s.id&&f.visible!==false).map(f=>extrudeSpan(f));
        let side=0; // 0=bas,1=haut
        if(dists.length){
          // Une découpe « à travers tout » a une étendue SENTINELLE (±5000) : ni lo ni hi ne
          // décrit un niveau réel, isBottom ET isTop sont donc FAUX, et le repli
          // « isBottom?0:1 » tombait toujours sur 1 (HAUT). Conséquence mesurée : les arcs du
          // BAS d'une poche se voyaient ancrer sur son échelle HAUT, le bas n'était jamais
          // adouci et les 4 sélections se regroupaient sur les mêmes arêtes. Sans étendue
          // exploitable, le seul repère restant est le plan de l'esquisse : au-dessus (ou
          // dessus) = haut, en dessous = bas.
          const sentinelle=dists.every(d=>!isFinite(d.lo)||!isFinite(d.hi)||Math.abs(d.lo)>1000||Math.abs(d.hi)>1000);
          if(sentinelle){
            side=(z2>=-0.5)?1:0;
          }else{
            const isBottom=dists.some(d=>Math.abs(z2 - d.lo)<1.0);
            const isTop=dists.some(d=>Math.abs(z2 - d.hi)<1.0);
            side=isBottom?0:1;
            if(isBottom&&isTop)side=Math.abs(z2)<1.0?0:1;
          }
        } else side=Math.abs(z2)<1.0?0:1;
        consider({t:'e',sk:s.id,id:bestE.id,z:+z2.toFixed(3),side,dist:dists[0]?dists[0].hi:0,far:far?1:0},bdE,z2);
      }
    }
    return best?best.res:null;
  };
  return scan(1.0,false)||scan(8.0,true);
}
function xAnchorMatch(se,edges){
  // Arêtes du solide courant correspondant à l'ancre (test géométrique en 2D esquisse).
  // 'p' : verticales passant par le point. 'e' : milieux sur l'entité courante, à même hauteur.
  // Règle : UNE sélection = UNE arête. On ne retient jamais plusieurs candidates, sinon le
  // chanfrein se disperse sur plusieurs arêtes (une échoue) et la position mémorisée part
  // sur l'arête voisine : la référence est perdue à jamais dès que le solide change.
  const out=[];
  if(!se||!se.anchor)return out;
  const a=se.anchor,s=doc.sketches.find(k=>k.id===a.sk);
  if(!s)return out;
  let B;try{B=sketchBasis(s);}catch(e){return out;}
  const proj=m=>{
    const dx=m[0]-B.o.x,dy=m[1]-B.o.y,dz=m[2]-B.o.z;
    return[dx*B.u.x+dy*B.u.y+dz*B.u.z,dx*B.v.x+dy*B.v.y+dz*B.v.z,dx*B.n.x+dy*B.n.y+dz*B.n.z];
  };
  // Hauteur de référence : le NIVEAU ENREGISTRÉ À LA CRÉATION (ancre z, repère local qui
  // suit l'origine de l'esquisse) plutôt que la position courante. ⚠ pos0 est figé en
  // coordonnées MONDE : une poche qui suit la face porteuse glisse de 20 mm et
  // proj(se.pos0) devient périmé (−32 au lieu de −12, mesuré) — l'ancre, elle, reste juste.
  // repli (anciens documents sans z) : projeter pos0 comme un point (q[2] est RELATIF au
  // plan ; comparer tel quels inversait haut et bas) — corrigé pour 'p' par a.z (B).
  const zRef=(a.z!==undefined&&a.z!==null&&isFinite(+a.z))?+a.z
    :((se.pos0&&se.pos0.length===3)?proj(se.pos0)[2]:(a.z||0));
  if(a.t==='p'){
    const p=s.points[a.id];if(!p)return out;
    // Hauteurs « naturelles » du solide pour cette esquisse (bas/haut des volumes qu'elle
    // a produits) : un coin empilé a une verticale par niveau — on prend celle du bon niveau.
    const spans=(doc.features||[]).filter(f=>f.type==='extrude'&&f.sketchId===a.sk&&f.visible!==false).map(f=>extrudeSpan(f));
    const dzPref=q2=>{
      if(!spans.length)return Math.abs(q2-zRef);
      let m=1e9;for(const d of spans){m=Math.min(m,Math.abs(q2-d.lo),Math.abs(q2-d.hi));}
      return Math.min(m,Math.abs(q2-zRef)+2); // à défaut, la position d'origine
    };
    // CANDIDATURES UNIFIÉES (toutes orientations) + NIVEAU + POS0. Les trois arêtes d'une
    // poche //XZ (fond, rebord, couture verticale) projetent au MÊME point d'esquisse et
    // dzPref les égalise (lo/hi du même prisme) : sans niveau ni distance au clic elles se
    // départageaient au PREMIER RENCONTRÉ — le premier loop n'acceptait que les verticales
    // et rendait aussitôt (la couture gagnait quoi que soit l'ordre), le repli sans pos0
    // prenait tout autre chose au hasard. L'ordre d'énumération d'OCCT, bouleversé par
    // toute édition amont, faisait donc basculer le congé sur l'arête extérieure (retour
    // utilisateur). On reprend la mécanique de la branche 'e' : buckets de NIVEAU (zRef =
    // niveau du clic), score avec distance au clic (pos0, plafonnée 60 mm), départage par
    // pos0 à score équivalent — sans orientation forcée, sans dépendance à l'ordre.
    const rows=[];
    edges.forEach((e,i)=>{
      const q=proj(e.mid);
      const d2=Math.hypot(q[0]-p.x,q[1]-p.y);
      if(d2>5.0)return;
      const P0=e.pts[0],P1=e.pts[e.pts.length-1],L=Math.hypot(P1[0]-P0[0],P1[1]-P0[1],P1[2]-P0[2]);
      if(L<1e-9)return;
      const d0=(se.pos0&&se.pos0.length===3)
        ?Math.hypot(e.mid[0]-se.pos0[0],e.mid[1]-se.pos0[1],e.mid[2]-se.pos0[2]):0;
      const lvl=Math.abs(q[2]-zRef);
      const sc=d2+0.3*dzPref(q[2])+0.6*Math.min(d0,60);
      rows.push({i,sc,lvl,d0});
    });
    const pick=bk=>{
      if(!bk.length)return null;
      bk.sort((x,y)=>x.sc-y.sc);
      const g0=bk[0].sc;
      const near=bk.filter(c=>c.sc<=g0+6);
      if(near.length<2)return near[0].i;
      near.sort((x,y)=>x.d0-y.d0); // à score équivalent : l'arête du CLIQUE l'emporte
      return near[0].i;
    };
    let c=pick(rows.filter(r=>r.lvl<=2.0));
    if(c===null)c=pick(rows.filter(r=>r.lvl<=8.0));
    if(c===null)c=pick(rows);
    if(c!==null)out.push(c);
    return out;
  }
  const e=(s.entities||[]).find(k=>k.id===a.id);if(!e)return out;
  if(e.construction||e.ref)return out;
  // épaisseur courante pour recaler haut/bas (le z absolu change avec distance)
  const curDists=(doc.features||[]).filter(f=>f.type==='extrude'&&f.sketchId===a.sk&&f.visible!==false).map(f=>extrudeSpan(f));
  const curSideZ=(side)=>{
    if(!curDists.length)return side===0?0:(a.dist||a.z||10);
    if(side===0)return curDists[0].lo;
    return curDists[0].hi;
  };
  // Une découpe « à travers tout » a une étendue SENTINELLE (±5000) : l'attendue vaut alors
  // 5000, son terme de hauteur noie tous les autres critères (0.2×5000 = 1000) et une arête
  // voisine à 6 mm passe devant l'arête visée. On retombe sur la position d'origine.
  const rawZ=(a.side!==undefined)?curSideZ(a.side):(Math.abs(a.z)<0.6?curSideZ(0):curSideZ(1));
  const expectedZ=(!isFinite(rawZ)||Math.abs(rawZ)>1000)?zRef:rawZ;
  // Trois niveaux de tolérance, du plus strict au plus large : la hauteur
  // tolérances emboîtées, de la plus stricte à la plus large : la hauteur
  // attendue d'abord ; sinon la candidate la plus proche en hauteur ; sinon la plus proche
  // en 2D (le solide a bougé en Z parce qu'une AUTRE fonction a changé de hauteur).
  let bA=[],bB=[],bC=[];
  edges.forEach((ed,i)=>{
    const q=proj(ed.mid);
    const P0=ed.pts[0],P1=ed.pts[ed.pts.length-1];
    const dz2=Math.abs(P1[2]-P0[2]),dxy2=Math.hypot(P1[0]-P0[0],P1[1]-P0[1]);
    const vert=dz2>dxy2;
    const ldiff=Math.abs((ed.len||0)-(se.len||0));
    let d2=null;
    if(e.t==='line'){
      const A0=s.points[e.p1],B0=s.points[e.p2];if(!A0||!B0)return;
      d2=distSeg2(q[0],q[1],A0.x,A0.y,B0.x,B0.y);
    }else if(e.t==='circle'||e.t==='arc'){
      const C=s.points[e.pc];if(!C||!(e.r>0))return;
      if(e.t==='arc'){
        const an=arcAngles(s,e);if(!an)return;
        const TAU=Math.PI*2;
        const rel=((Math.atan2(q[1]-C.y,q[0]-C.x)-an.a1)%TAU+TAU)%TAU;
        if(rel>an.a2-an.a1+0.05)return; // hors du span : pas cette entité
      }
      d2=Math.abs(Math.hypot(q[0]-C.x,q[1]-C.y)-e.r);
    } else return;
    d2=xDraftDist(a.sk,q[2],d2); // dépouille : l'arête suit l'angle et la hauteur courants
    // Ancre « far » (arête née d'un congé/chanfrein) : l'arc est à quelques mm de l'entité 2D
    // qui l'a produit → tolérance élargie, sinon plus aucune candidate et référence perdue.
    if(d2>(a.far?8.0:2.5))return;
    // Buckets : le niveau ATTENDU (épaisseur courante) OU le niveau du CLIQUE (zRef, figé
    // à la création) — le min ne peut qu'AJOUTER la candidate au niveau du clic, jamais
    // écarter celle attendue : une ancre de côté faux ne peut plus faire partir le clic.
    const zErr=Math.min(Math.abs(q[2]-expectedZ),Math.abs(q[2]-zRef));
    // DISTANCE À LA POSITION D'ORIGINE — terme UNIFORME, présent dans les deux branches.
    // pos0 est la donnée la plus durable qui soit (elle ne bouge jamais). Sans elle, deux
    // arêtes très proches en 2D se départagent au hasard, le mauvais choix est écrit dans
    // se.pos/se.len par take() et le treuil s'enclenche : à chaque rejeu l'erreur s'aggrave
    // (constaté : un congé R2 sur le bord d'une poche « à travers tout » dérivait sur la bande
    // de coin, puis le document devenait illisible). Plafonné à 60 mm : après un déplacement
    // volontaire du modèle le terme sature et la géométrie de l'esquisse reprend la main.
    const d0=(se.pos0&&se.pos0.length===3)
      ?Math.hypot(ed.mid[0]-se.pos0[0],ed.mid[1]-se.pos0[1],ed.mid[2]-se.pos0[2]):0;
    const p0t=0.6*Math.min(d0,60);
    const sc=vert?(d2+0.3*Math.min(ldiff,20)+0.2*Math.abs(q[2]-zRef)+p0t):(d2+0.3*Math.min(ldiff,30)+0.2*zErr+p0t);
    const row={i,sc,d0};
    if(zErr<=1.0)bA.push(row);
    else if(zErr<=8.0)bB.push(row);
    else bC.push(row);
  });
  // Une seule arête par sélection. Deux départages successifs, tous deux fondés sur pos0 :
  //  1) le score ci-dessus (qui punit l'écart à la position d'origine) ;
  //  2) à score géométrique équivalent (fenêtre de 6 mm) — c'est le cas de l'arc d'un congé
  //     et de son segment collinéaire, tous deux à moins de 8 mm de la MÊME entité 2D et dont
  //     le 2D ne peut pas les distinguer (le segment a même un d2 nul). Sans ce second
  //     départage, l'arc et le segment se rejoignent sur une arête et l'une des deux
  //     sélections est perdue. La fenêtre borne l'effet : au-delà de 6 mm, c'est la géométrie
  //     de l'esquisse qui fait foi (un déplacement volontaire d'esquisse reste suivi).
  const pick=(bk)=>{
    if(!bk.length)return null;
    bk.sort((x,y)=>x.sc-y.sc);
    const g0=bk[0].sc;
    const near=bk.filter(c=>c.sc<=g0+6);
    if(near.length<2)return bk[0].i;
    near.sort((x,y)=>x.d0-y.d0);
    return near[0].i;
  };
  const chosen=pick(bA);
  if(chosen!==null){out.push(chosen);return out;}
  const c2=pick(bB);
  if(c2!==null){out.push(c2);return out;}
  const c3=pick(bC);
  if(c3!==null)out.push(c3);
  return out;
}
function xAnchorStill(se){
  // Le point CLIQUÉ (pos0, monde, figé) est-il encore là où l'ancre le décrit — sur son
  // entité d'esquisse, au niveau mémorisé ? true : l'esquisse n'a pas bougé sous le clic,
  // une ancre qui vise ailleurs a donc divergé. false : l'esquisse a emporté l'arête (plan
  // porteur décalé, origine ou entité déplacée) et l'ancre fait foi, même loin du clic.
  // null : indécidable (sans ancre, sans pos0, esquisse ou entité absente) → règle historique.
  // V0.11.22, Cavité Test : Plan 1 (porteur de l'Esquisse 3) décalé de 25 à 20 mm — l'arête
  // du flanc BAS de la nervure (ancre côté 0) est à 9 mm du clic, mais le flanc HAUT (x = 24)
  // passe à 1 mm du clic d'origine (x = 25) : la garde « divergente » prenait cette jumelle,
  // les deux entrées du congé visaient la même arête et la passe « doublons » en effaçait une
  // pour toujours (retour à 25 : une seule arête restait).
  try{
    const a=se&&se.anchor,P0=se&&se.pos0;
    if(!a||!P0||P0.length!==3)return null;
    const s=(doc.sketches||[]).find(k=>k.id===a.sk);if(!s)return null;
    const B=sketchBasis(s);
    const dx=P0[0]-B.o.x,dy=P0[1]-B.o.y,dz=P0[2]-B.o.z;
    const q=[dx*B.u.x+dy*B.u.y+dz*B.u.z,dx*B.v.x+dy*B.v.y+dz*B.v.z,dx*B.n.x+dy*B.n.y+dz*B.n.z];
    if(a.t==='p'){
      const p=s.points[a.id];if(!p)return null;
      return Math.hypot(q[0]-p.x,q[1]-p.y)<=2.5;
    }
    const e=(s.entities||[]).find(k=>k.id===a.id);if(!e)return null;
    let d2;
    if(e.t==='line'){const A0=s.points[e.p1],B0=s.points[e.p2];if(!A0||!B0)return null;d2=distSeg2(q[0],q[1],A0.x,A0.y,B0.x,B0.y);}
    else if(e.t==='circle'||e.t==='arc'){const C=s.points[e.pc];if(!C||!(e.r>0))return null;d2=Math.abs(Math.hypot(q[0]-C.x,q[1]-C.y)-e.r);}
    else return null;
    d2=xDraftDist(a.sk,q[2],d2);
    if(d2>(a.far?8.0:2.5))return false; // l'entité n'est plus sous le clic : elle a été déplacée
    // Niveau : celui mémorisé au clic (a.z) OU le niveau courant du côté (l'épaisseur a pu
    // changer légitimement, comme dans xAnchorMatch) ; hors des deux, l'esquisse a bougé.
    const zs=[];
    if(a.z!==undefined&&a.z!==null&&isFinite(+a.z))zs.push(+a.z);
    if(a.side!==undefined){
      const sp=(doc.features||[]).filter(f=>f.type==='extrude'&&f.sketchId===a.sk&&f.visible!==false).map(f=>extrudeSpan(f));
      if(sp.length){const z=a.side===0?sp[0].lo:sp[0].hi;if(isFinite(z)&&Math.abs(z)<=1000)zs.push(z);}
    }
    if(!zs.length)return true;
    return zs.some(z=>Math.abs(q[2]-z)<=1.5);
  }catch(err){return null;}
}

function occApplyXFillets(base,xfils){
  {const f3=(xfils||[]).find(x=>x&&x.mode3f);if(f3)return occApply3F(base,f3);} // V1.3.10 : congé 3 faces
  // Congés/chanfreins exacts : 1) ancre esquisse recalculée (suit les éditions), 2) repli position+longueur.
  // Add_2 par arête, échec isolé (jamais de crash app).
  const warns=[];
  const chamfer=(xfils||[]).some(x=>x&&x.chamfer);
  const lab=xLabelLow(chamfer?'chamfer':'fillet');
  const dp=chamfer?'D':'R';
  const edges=nomsSurAretes(base,occListEdges(base));
  if((xfils||[]).some(x=>x&&x.tangent&&x.droit))occAretesFaces(base,edges); // chaîne tangente : faces voisines (V0.70.2)
  if(!edges.length){warns.push(lab+' : aucune arête détectée');return{shape:base,warnings:warns};}
  // 2026-10-16-015 : migration — les entrées « tangente » ajoutées par d'anciens rejeux sont
  // retirées (la chaîne se re-déduit au calcul) dès qu'il reste au moins une arête CLIQUÉE.
  (xfils||[]).forEach(xf=>{if(xf&&Array.isArray(xf.edges)&&xf.edges.some(e=>e&&e.name!=='tangente'))xf.edges=xf.edges.filter(e=>!e||e.name!=='tangente');});
  // Anciennes sélections corrompues (anciennes passes multi-candidats) : positions en double →
  // fusion des jumeaux AVANT le réappariement. ATTENTION : trois arêtes distinctes d'une bande
  // de coin (coincidence de deux congé/chanfrein) ont le MÊME milieu — les fusionner sur la
  // seule position détruit la sélection (constaté : « 8 doublon(s) fusionné(s) », 4 arêtes
  // perdues). On exige donc aussi la même longueur : deux vraies arêtes jumelles se
  // ressemblent jusque dans leur longueur ; deux arêtes d'un coin, non. La fusion exacte est
  // garantie plus bas, sur l'index d'arête réellement résolu.
  // V0.11.22 : deux entrées d'ANCRES différentes (autre côté, autre entité) ou de CLICS
  // différents (pos0 à plus de 2 mm) sont deux sélections distinctes, même si un rejeu les a
  // momentanément appariées sur la même arête (se.pos identiques) : on ne les fusionne jamais,
  // le rejeu suivant les sépare. Les vrais doublons anciens (même position, ancre recalée sur
  // cette position, pos0 figé sur elle) sont fusionnés comme avant.
  const ancKey=e=>e.anchor?[e.anchor.t,e.anchor.sk,e.anchor.id,e.anchor.side,Math.round((+e.anchor.z||0)*10)].join('|'):'';
  const sameSel=(u,se)=>(!u.anchor||!se.anchor||ancKey(u)===ancKey(se))
    &&(!u.pos0||!se.pos0||u.pos0.length!==3||se.pos0.length!==3||Math.hypot(u.pos0[0]-se.pos0[0],u.pos0[1]-se.pos0[1],u.pos0[2]-se.pos0[2])<=2.0);
  xfils.forEach(xf=>{
    const uniq=[];let nd=0;
    (xf.edges||[]).forEach(se=>{
      if(uniq.some(u=>Math.abs((u.r||0)-(se.r||0))<1e-9
        &&Math.abs((u.len||0)-(se.len||0))<=Math.max(0.01,0.02*(se.len||0))
        &&Math.hypot(u.pos[0]-se.pos[0],u.pos[1]-se.pos[1],u.pos[2]-se.pos[2])<=0.75
        &&sameSel(u,se))){nd++;return;}
      uniq.push(se);
    });
    if(nd){xf.edges=uniq;warns.push(`${xf.name||lab} : ${nd} doublon(s) fusionné(s)`);}
  });
  const near=(a,b,tol)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<tol;
  const xNum=v=>String(+(+v).toFixed(2)).replace('.',','); // rayon/longueur : 16 et non 16,0
  const jobs=[],matchedSe=new Set(),seBi=new Map();
  const take=(bi,r,se,fnChain)=>{
    if(se){matchedSe.add(se);seBi.set(se,bi);if(!se.pos0)se.pos0=se.pos.slice(); // POSITION D'ORIGINE figée : c'est elle la référence durable
      se.pos=edges[bi].mid.slice();se.len=+edges[bi].len.toFixed(3); // snapshot rafraîchi (repli plus tard)
      if(!se.nom&&edges[bi].nom)se.nom=edges[bi].nom;} // référence neuve ou document ancien : le nom est retenu
    const dup=jobs.find(j=>j.bi===bi);
    // fn (V0.11.19) : normale de la première face d'un chanfrein asymétrique, portée par
    // l'entrée (ou par le germe pour une arête de chaîne)
    const fn=(se&&Array.isArray(se.fn))?se.fn:(fnChain||null);
    const rv=(se&&se.rv&&!chamfer)?se.rv:null; // V0.99.69 : congé variable (départ / arrivée)
    if(dup){dup.r=Math.max(dup.r,r);if(!dup.fn&&fn)dup.fn=fn;if(!dup.rv&&rv)dup.rv=rv;}else jobs.push({bi,r,fn,rv});
  };
  xfils.forEach(xf=>{
    (xf.edges||[]).forEach(se=>{
      if(!(se.r>0))return;
      // Le NOM d'abord (20-05) : l'arête est celle qui sépare les mêmes faces, où qu'elle soit partie.
      // Nom absent du solide : recherche géométrique ci-dessous, avec alerte (le nom est gardé : si
      // l'édition est annulée ou inversée, l'arête revient).
      if(se.nom){
        const iN=nomsTrouveArete(edges,se.nom,se.pos);
        if(iN>=0){se.nom=edges[iN].nom;take(iN,se.r,se);return;}
        warns.push(`${chamfer?'chanfrein':'congé'} ${dp}${xNum(se.r)} : l’arête d’origine n’existe plus près de ${nomsPos(se.pos)} — recherche par position`);
      }
      // Passe 0 : ancre absente (anciens projets avant persistance anchor) → recalée sur se.pos.
      // XY inchangé (changement de hauteur) : retrouve point/entité → passe 1 suit la cote/distance.
      if(!se.anchor){try{const a0=xAnchorFor(se.pos);if(a0)se.anchor=a0;}catch(e){}}
      // Passe 1 : ancre esquisse (test géométrique en 2D : suit points/lignes/cercles
      // déplacés + arêtes scindées en hauteur par les découpes).
      // La POSITION D'ORIGINE (pos0 = point cliqué) est la référence la plus fiable : une
      // sélection d'arête se fait d'un clic, donc à 0,75 mm près. On s'en sert pour RECADRER
      // les candidats de l'ancre : sans ce contrôle, une ancre d'esquisse qui dérive (mauvaise
      // entité, sketch rejoué sur un autre corps) fait Applying un congé sur une arête à
      // 15+ mm du clic, en silence (constaté : arête de 20 mm sélectionnée → arrondi tenté
      // sur une arête de 28,9 mm à 17,6 mm, le R demandé refusé à tort). On garde
      // l'ANCRAGE quand même (une arête peut légitimement s'être déplacée avec son sketch :
      // c'est tout l'intérêt de l'ancre), mais on refuse un candidat d'ancre qui est à plus de
      // 2 mm du clic ET dont la longueur s'écarte — sauf si c'est le SEUL candidat.
      const anchored=xAnchorMatch(se,edges);
      if(anchored.length){
        const ref=se.pos0&&se.pos0.length===3?se.pos0:se.pos;
        const dRef=i=>{const e=edges[i];return Math.hypot(e.mid[0]-ref[0],e.mid[1]-ref[1],e.mid[2]-ref[2]);};
        let best=-1,bd=1e9;
        anchored.forEach(i=>{const d=dRef(i);if(d<bd){bd=d;best=i;}});
        // Ancre « saine » : le meilleur candidat est au droit du clic.
        if(bd<=2.0){anchored.forEach(i=>take(i,se.r,se));return;}
        // Ancre « divergente » : l'arête est-elle encore là où l'utilisateur a cliqué ?
        // (On ne se fie PAS à se.len : ce champ est réécrit à chaque réappariement, il a donc
        //  pu hériter de la longueur d'une mauvaise arête — le critère fiable est la distance
        //  au clic, une sélection d'arête se fait à 0,75 mm près.)
        const born=[];
        edges.forEach((e,i)=>{if(dRef(i)<=2.0)born.push(i);});
        // … sauf si le CLIC lui-même n'est plus là où l'ancre le décrit (plan porteur de
        // l'esquisse décalé, entité déplacée) : c'est l'esquisse qui a emporté l'arête, l'ancre
        // fait foi, et l'arête « au droit du clic » est une étrangère — la jumelle de l'autre
        // flanc d'une nervure (Cavité Test, Plan 1 → 20 mm). Voir xAnchorStill (V0.11.22).
        if(born.length&&xAnchorStill(se)!==false){ // l'arête sélectionnée existe toujours → l'ancre a divergé, on l'ignore
          born.sort((a,b)=>dRef(a)-dRef(b));
          take(born[0],se.r,se);
          // Une seule ligne par divergence (le rejeu passe à chaque édition : inutile de
          // répéter le même avertissement 20 fois dans le journal).
          const clef=+bd.toFixed(1);
          if(se._div!==clef){se._div=clef;
            warns.push(`congé ${dp}${xNum(se.r)} : ancre d'esquisse divergente ignorée (pointait ${xNum(bd)} mm du clic) — arête sélectionnée rétablie`);}
          return;
        }
        anchored.forEach(bi=>take(bi,se.r,se));return;
      }
      // V0.99.24 : ancre POINT qui ne mène à aucune arête — posée sur l'axe d'une révolution (« Pièce pour
      // fenêtre » : cercle du bout du tube, ancré au point de l'axe à 6,7 mm) : un cercle autour de l'axe n'a
      // pas de « verticale » par ce point, et la passe 2 ignore les ancres point. L'arête encore exactement
      // là où elle a été cliquée, de même longueur, est la bonne.
      if(se.anchor&&se.anchor.t==='p'){
        const ref=se.pos0&&se.pos0.length===3?se.pos0:se.pos;
        let bi=-1,bd=0.75;
        edges.forEach((e,i)=>{
          const d=Math.hypot(e.mid[0]-ref[0],e.mid[1]-ref[1],e.mid[2]-ref[2]);
          if(d<bd&&(!(se.len>0)||Math.abs(e.len-se.len)<=Math.max(0.5,0.05*se.len))){bd=d;bi=i;}
        });
        if(bi>=0){take(bi,se.r,se);return;}
      }
      // Passe 2 : MEILLEUR candidat unique (une sélection = UNE arête ; hit multiples →
      // positions réécrites en doublons + arêtes étrangères dans le lot d'arrondi).
      // Verticale : MÊME coin en XY (tol 3 mm — ignore Z/longueur : suit épaisseur).
      // Horizontale : plan Z de référence + longueur proche (avant : 10 mm XY + Z optionnel
      // acceptait les arêtes latérales du canal — cas « Sans titre »).
      const cands=[];
      edges.forEach((e,i)=>{
        const xyd=Math.hypot(e.mid[0]-se.pos[0],e.mid[1]-se.pos[1]);
        if(xyd>10.0)return; // préfilter local
        const p0=e.pts[0],p1=e.pts[e.pts.length-1];
        const dz=Math.abs(p1[2]-p0[2]),dxy=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);
        if(dz>dxy){
          if(xyd>3.0)return;
          cands.push({i,s:xyd+0.2*Math.min(Math.abs(e.mid[2]-se.pos[2]),10)+0.15*Math.min(Math.abs(e.len-se.len),20)});
          return;
        }
        let zref=se.pos[2];
        if(se.anchor&&se.anchor.t==='e'){
          const curDists=(doc.features||[]).filter(f=>f.type==='extrude'&&f.sketchId===se.anchor.sk&&f.visible!==false).map(f=>extrudeSpan(f));
          const zr=(se.anchor.z!==undefined&&se.anchor.z!==null)?se.anchor.z:se.pos[2];
          const cd=curDists[0]||{lo:0,hi:0};
          zref=(se.anchor.side!==undefined)?(se.anchor.side===0?cd.lo:cd.hi):(Math.abs(zr)<0.6?cd.lo:cd.hi);
        } else if(se.anchor&&se.anchor.t==='p'){
          return; // ancre point = verticales (passée 1)
        }
        if(Math.abs(e.mid[2]-zref)>1.5)return;
        if(se.len>0&&Math.abs(e.len-se.len)>Math.max(1.5,0.25*se.len))return;
        cands.push({i,s:xyd+0.2*Math.abs(e.mid[2]-zref)+0.15*Math.abs(e.len-se.len)});
      });
      if(cands.length){cands.sort((a,b)=>a.s-b.s);take(cands[0].i,se.r,se);}
    });
  });
  // Passe 2b : congé à TANGENCE PERSISTÉE (f.tangent) — UNE arête germe suffit : à chaque
  // rejeu la chaîne tangente est recalculée sur les arêtes du solide ACTUEL, exactement
  // comme xSelSync le fait à la création, mais rejouée. Une entrée déduite perdue se
  // rattache à la chaîne (par sa position d'origine), une arête APPARUE après édition amont
  // rejoint la bande avec le RAYON DU GERME : « tangence cochée sur une seule arête = toute
  // la chaîne, à chaque fois ». Les entrées sans drapeau seed (documents antérieurs) ne
  // déduisent rien : passe 1/2/3 se comportent comme avant.
  xfils.forEach(xf=>{
    if(!xf.tangent)return;
    const es=(xf.edges||[]).filter(se=>se.r>0);
    if(!es.length)return;
    const seeded=es.filter(se=>se.seed);
    const roots=(seeded.length?seeded:es).filter(se=>matchedSe.has(se)); // rétrocompat sans drapeau
    if(!roots.length)return;
    const chain=new Set();
    roots.forEach(se=>{const bi=seBi.get(se);if(bi==null)return;
      xTangentChainOf(edges,bi,!xf.droit).forEach(j=>chain.add(j));});
    if(!chain.size)return;
    const hasJob=j=>jobs.some(job=>job.bi===j);
    // 1) entrées PERDUES se rattachent à la chaîne (ancre pos0, tol 60 mm — comme p0t)
    es.forEach(se=>{
      if(matchedSe.has(se))return;
      const ref=se.pos0&&se.pos0.length===3?se.pos0:se.pos;
      let best=-1,bd=60;
      chain.forEach(j=>{
        if(hasJob(j))return;
        const m=edges[j].mid;
        const d=Math.hypot(m[0]-ref[0],m[1]-ref[1],m[2]-ref[2]);
        if(d<bd){bd=d;best=j;}
      });
      if(best>=0)take(best,se.r,se);
    });
    // 2) arêtes de la chaîne SANS entrée → ajoutées AU CALCUL seulement, avec le rayon du germe
    //    le plus proche. 2026-10-16-015 : plus jamais enregistrées dans la fonction (avant :
    //    entrées « tangente » qui gonflaient la liste — une arête cliquée suffit).
    chain.forEach(j=>{
      if(hasJob(j))return;
      const m=edges[j].mid;
      const at=ref=>Math.hypot(ref[0]-m[0],ref[1]-m[1],ref[2]-m[2]);
      if(es.some(se=>at(se.pos0&&se.pos0.length===3?se.pos0:se.pos)<0.75))return; // doublon d'une entrée
      let bs=null,bd=1e9;
      roots.forEach(se=>{const d=at(se.pos0&&se.pos0.length===3?se.pos0:se.pos);if(d<bd){bd=d;bs=se;}});
      if(!bs)return;
      if(bs.rv&&!chamfer)return; // congé variable : le noyau prend la chaîne avec la loi du germe
      take(j,bs.r,null,Array.isArray(bs.fn)?bs.fn:null);
    });
  });
  // Passe 3 : signature de groupe pour orphelins (anciennes sélections déplacées).
  // Sûr : applique seulement si #candidats == #orphelins du groupe (bijection, même R).
  const orphans=[];
  xfils.forEach(xf=>(xf.edges||[]).forEach(se=>{if(se.r>0&&!matchedSe.has(se))orphans.push({se,xf});}));
  const groups=new Map();
  orphans.forEach(o=>{
    const k=Math.round(o.se.pos[2]*2)/2+'|'+o.se.r;
    if(!groups.has(k))groups.set(k,[]);
    groups.get(k).push(o);
  });
  groups.forEach(list=>{
    if(!list.length)return;
    const zref=list[0].se.pos[2],rr=list[0].se.r;
    const taken=new Set(jobs.map(j=>j.bi));
    const cands=[];
    // z tol large pour suivre l'épaisseur (haut/bas déplacés)
    const zTol=25;
    edges.forEach((e,i)=>{
      if(taken.has(i))return;
      if(Math.abs(e.mid[2]-zref)>zTol+10)return;
      cands.push(i);
    });
    if(cands.length===list.length&&cands.length>0){
      cands.forEach((bi,k)=>take(bi,list[k].se.r,list[k].se));
      warns.push(`boucle de ${cands.length} arête(s) retrouvée par signature (z≈${zref.toFixed(1)}, ${dp}${rr})`);
    }else{
      list.forEach(o=>warns.push(`${chamfer?'chanfrein':'congé'} ${dp}${o.se.r} : arête introuvable près de (${o.se.pos.map(v=>v.toFixed(1)).join(', ')}) — géométrie modifiée ? (re-sélectionnez la boucle)`));
    }
  });
  xfils.forEach(xf=>{
    const es=(xf.edges||[]).filter(se=>se.r>0);
    xf._m={m:es.filter(se=>matchedSe.has(se)).length,t:es.length};
    // position des arêtes PERDUES (non retrouvées dans la géométrie actuelle) : sans
    //elles, le panneau ne pouvait dire que « 6/8 » sans indiquer lesquelles.
    const manque=es.filter(se=>!matchedSe.has(se));
    if(manque.length)xf._miss=manque.map(se=>se.pos.map(v=>+v.toFixed(2)));
    else delete xf._miss;
  });
  if(!jobs.length)return{shape:base,warnings:warns};
  const js=jobs.map(j=>({src:edges[j.bi].src,r:j.r,mid:edges[j.bi].mid.slice(),pts:edges[j.bi].pts,fn:j.fn||null,rv:j.rv||null}));
  // case décochée : arête seule ; 'droit' (V0.70.2) : congé sans tangence, prolongé tout droit à ses bouts
  // jusqu'aux faces voisines, coin intérieur compris — seulement pour les congés créés ou modifiés depuis,
  // les anciens documents gardent la chaîne que le noyau leur donnait
  const single=(xfils||[]).length>0&&(xfils||[]).every(x=>x&&x.tangent===false)?((xfils||[]).every(x=>x.droit)?'droit':true):false;
  const cham=chamfer?xChamOpts((xfils||[]).find(x=>x&&x.chamfer)):null; // V0.11.19 : une fonction par appel
  const wA=[];
  // reprise déjà calculée sur ce même solide (rejeu puis affichage) : le calcul exact, qui
  // échouerait encore, n'est pas retenté (~0,3 s par congé)
  let rN=occNurbsMemoGet(occNurbsMemoKey(js,chamfer,single,edges,cham));
  // RÉSULTAT INVALIDE REFUSÉ (2026-10-27) : MakeFillet peut rendre « IsDone » un solide déchiré
  // (Cavité Test, nervure dépouillée de 25°, congé R3 d'une arête : faces et contours invalides,
  // −1 220 mm³, éclats triangulaires à l'écran). Contrôle LOCAL, faces dont la boîte touche la
  // zone des arêtes (~10 ms ; le corps entier coûtait 30 à 80 ms par congé et par rejeu).
  const zone=occFilletZone(jobs.map(j=>edges[j.bi]),Math.max.apply(null,js.map(j=>j.r)));
  // Zone DÉJÀ invalide avant le congé (corps hérité d'une reprise NURBS sur le corps entier,
  // Cavité Test à la longueur 70) : ce congé n'y est pour rien et n'est pas refusé.
  let invalide=false,baseSaine=null;
  const refuse=sh=>{
    if(!sh||occFacesValides(sh,zone))return false;
    if(baseSaine===null)baseSaine=occFacesValides(base,zone);
    if(!baseSaine)return false;
    invalide=true;try{sh.delete();}catch(e){}return true;
  };
  // V1.7.29 (Fred, 09/12, Carter Droit : « je n'ai toujours pas de jonction auto ») : un congé qui finit sur un
  // congé existant du STEP était refusé « déchiré » alors que le noyau l'avait construit juste. Seul le contour
  // d'une grande face voisine (plan de joint) était mal rangé : la réparation du noyau (ShapeFix) le rend valide
  // SANS changer le volume (Carter, R2 sur les 13 arêtes refusées : 10 passent, écart de volume 0,00 mm³).
  // Acceptée seulement si le solide réparé est valide et garde le volume du résultat brut.
  let repares=0;
  const repare=sh=>{
    if(!sh||occFacesValides(sh,zone))return sh;
    if(baseSaine===null)baseSaine=occFacesValides(base,zone);
    if(!baseSaine)return sh;
    const fx=occCoqueRepare(sh);
    if(!fx)return sh;
    let bon=false;
    // V1.7.38 : validité d’abord (0,35 s), volumes seulement si elle passe (2 × 0,8 s sur Carter Droit) — même décision
    try{if(occCoqueValide(fx)){const vb=occCoqueVolume(sh),vr=occCoqueVolume(fx);bon=vb!=null&&vr!=null&&Math.abs(vr-vb)<=1e-3+1e-6*Math.abs(vb);}}catch(e){bon=false;}
    // noms des faces et arêtes (rangés dans l'ordre du solide) repris seulement si la réparation n'a rien
    // ajouté ni retiré ; sinon refus, l'ancien chemin décide
    try{if(bon&&occNbSous(fx)===occNbSous(sh))nomsPartage(sh,fx);else bon=false;}catch(e){bon=false;}
    if(!bon){try{fx.delete();}catch(e){}return sh;}
    try{sh.delete();}catch(e){}
    repares++;return fx;
  };
  const bilan={};
  // V1.7.39 : aperçu d'une grosse pièce — la reprise NURBS (10 à 26 s sur Carter Droit) n'est tentée qu'à la
  // validation ; une chaîne de plus de 2 arêtes n'est essayée qu'en une passe (7 à 25 s arête par arête)
  let grosse=false;if(occApercuEnCours&&!rN){const F=occSubShapes(base,'TopAbs_FACE');grosse=F.length>OCC_LOCAL_FACES;occDispose(F);}
  // V1.35.1 : pas de passe unique quand le résultat est destiné au rejeu (rejeu de fond, occApercuPourRejeu) : elle
  // peut garder une plaque de jonction que le rejeu direct remplace par des bouts nets — deux solides pour un document
  const court=grosse&&js.length>2&&!single&&!occApercuPourRejeu;
  // V1.7.71 (Fred, MERLIN-43-004) : rayon plus large que la face voisine (bande) — tangent à l'autre face, fini sur
  // l'arête d'en face de la bande (20-63), arête vive ou dans l'angle. Essayé AVANT le noyau : au-dessus de la largeur
  // de la bande, le congé du noyau déborde sur la face suivante (R4 dans l'angle de MERLIN : +142 mm³ au lieu de 136).
  // Arêtes droites seulement, 4 au plus (la recherche des faces voisines parcourt la pièce).
  let s=null;
  if(!rN&&!chamfer&&js.length<=4&&!js.some(j=>j.rv)&&js.every(j=>{const a=j.pts[0],b=j.pts[j.pts.length-1],L=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    return L>1e-4&&j.pts.every(p=>{const q=[p[0]-a[0],p[1]-a[1],p[2]-a[2]],t=(q[0]*(b[0]-a[0])+q[1]*(b[1]-a[1])+q[2]*(b[2]-a[2]))/(L*L);
      return Math.hypot(q[0]-t*(b[0]-a[0]),q[1]-t*(b[1]-a[1]),q[2]-t*(b[2]-a[2]))<1e-5;});})){
    let fa=null;try{fa=occCongeFiniArete(base,js);}catch(e){fa=null;}
    if(fa&&!refuse(fa.shape)){s=fa.shape;wA.push(...fa.notes);}
  }
  if(!s&&!rN)s=repare(occFilletRun(base,js,wA,chamfer,court?{single,cham,bilan,lot:true}:{single,cham,bilan}));
  if(refuse(s))s=null;
  if(!s&&!rN&&js.length>1&&!court){ // V1.3.49 : chaînes l'une après l'autre, avant la reprise NURBS
    let q=null;try{q=repare(occFilletSeq(base,js,chamfer,single,cham));}catch(e){q=null;}
    if(q&&!refuse(q)){s=q;wA.length=0;}
  }
  // V1.7.35 (Fred, 09/12, Carter Droit : 2e congé « avec tangence » refusé déchiré une fois le 1er nettoyé) : avant
  // la reprise NURBS, le même congé posé tout droit, bouts en saillie retirés (occCongeBoutsNets) — sur une copie,
  // gardé seulement si ses bouts ont été nettoyés, toutes arêtes faites et faces saines
  if(!s&&!rN&&!court&&!chamfer&&!single&&!js.some(j=>j.rv)){
    let bc=null,q=null;const bq={},wq=[];
    try{bc=occShapeCopy(base);q=occFilletRun(bc,js,wq,false,{single:'droit',bilan:bq,bouts:true});}catch(e){q=null;}
    if(q===bc)q=null;
    try{if(bc)bc.delete();}catch(e){}
    if(q&&bq.boutsNets&&!bq.boutsRestants&&!(bq.rates||[]).length&&occCoqueValide(q)&&!refuse(q)){s=q;wA.length=0;wA.push(...wq);}
    else if(q&&q!==s){try{q.delete();}catch(e){}}
  }
  if(!s&&!rN&&!grosse)rN=occFilletNurbs(base,js,chamfer,single,edges,cham);
  if(rN&&refuse(rN.shape))rN=null;
  if(rN){
    s=rN.shape;
    // les refus « isolé impossible » de la voie analytique ne concernent plus le résultat
    const qui=`${xfils.map(x=>x.name||lab).join(', ')} : ${lab} ${dp}${xNum(Math.min.apply(null,js.map(j=>j.r)))} refusé par le noyau sur les surfaces exactes — calculé en NURBS`;
    warns.push(rN.local
      ?`${qui} dans un bloc autour des arêtes, recollé au corps (faces de ce bloc en NURBS et scindées à son bord : esquisse sur ces faces et reconnaissance FAO peuvent en souffrir)`
      :`${qui} sur une copie du corps entier (faces de ce corps en NURBS à partir d'ici : esquisse sur face plane, reconnaissance FAO et cotes de cercles en aval peuvent ne plus fonctionner)`);
  }else warns.push(...wA);
  // V1.7.39 : aperçu — le refus est dit tout de suite ; le plus grand rayon qui passe (jusqu'à 26 s sur Carter
  // Droit) n'est cherché qu'à la validation
  if(!s&&occApercuEnCours){if(grosse)warns.push('refusé par le calcul rapide : OK tentera les reprises longues');return{shape:base,warnings:warns};}
  if(!s){
    // ÉCHEC : l'appli ne peut pas appliquer la fonction, mais « rouge + refus muet » est le
    // pire des messages. On cherche le plus grand rayon qui MARCHE (échelle descendante, chemin
    // d'échec rare) pour proposer une correction VÉRIFIÉE au lieu d'un « rayon trop grand ? ».
    const rMax=Math.min.apply(null,js.map(j=>j.r));
    const lMin=Math.min.apply(null,jobs.map(j=>edges[j.bi].len||0));
    const dl=lMin>0?` sur une arête de ${xNum(lMin)} mm`:'';
    // PAROI MINCE (2026-10-27) : l'arête la plus courte de la chaîne n'est souvent pas la cause.
    // Cavité Test après une dépouille trop forte : « arête de 0,73 mm trop courte » alors que la
    // nervure ne faisait plus que 1,2 mm d'épaisseur. Une paroi plus mince que 2 × R est nommée.
    let mince=null;
    if(!invalide){try{const w=occWallAt(base,jobs.map(j=>edges[j.bi]));if(w&&w.t<2*rMax)mince=w;}catch(e){mince=null;}}
    const pMince=mince?`paroi de ${xNum(+mince.t.toFixed(2))} mm seulement près de (${mince.p.map(v=>xNum(+v.toFixed(1))).join(' ; ')}) — une opération précédente l’a-t-elle amincie (dépouille…) ?`:null;
    let ok=null,okSh=null,kOk=0,kKo=1,ref=null,v0=null;
    try{v0=occCoqueVolume(base);}catch(e){v0=null;}
    const essai=k=>{
      const r2=Math.max(0.5,+(rMax*k).toFixed(2));
      const w2=[];
      const cham2=cham?Object.assign({},cham,{d2:+(cham.d2*k).toFixed(2)}):null; // D2 réduit dans le même rapport
      const t=occFilletRun(occShapeCopy(base),js.map(j=>({src:j.src,r:r2,mid:j.mid.slice(),pts:j.pts,fn:j.fn||null,rv:j.rv?Object.assign({},j.rv,{a:j.rv.a*r2/j.r,b:j.rv.b*r2/j.r}):null})),w2,chamfer,{single,cham:cham2});
      let bon=t&&(occFacesValides(t,zone)||baseSaine===false); // un rayon « vérifié » doit aussi donner un solide valide
      // VOLUME PLAUSIBLE (V0.44.1) : un congé « valide » peut être faux (slot de 12 mm, R6 :
      // +1 866 mm³ au lieu d'en retirer). La matière ôtée ou ajoutée croît comme r² : même sens
      // et pas plus de 1,5 × (r / r_réf)² fois l'écart du petit rayon de référence.
      if(bon&&v0!=null){
        let dv=null;try{dv=occCoqueVolume(t)-v0;}catch(e){dv=null;}
        if(dv!=null){
          if(!ref)ref={r:r2,dv};
          else if(Math.abs(ref.dv)>1e-6&&(dv*ref.dv<0&&Math.abs(dv)>1e-3*Math.abs(v0)||Math.abs(dv)>1.5*Math.abs(ref.dv)*(r2/ref.r)*(r2/ref.r)))bon=false;
        }
      }
      if(!bon){try{if(t)t.delete();}catch(e){}return false;}
      try{if(okSh)okSh.delete();}catch(e){}
      ok=r2;okSh=t;kOk=k;return true;
    };
    // V0.44.1 (OCCT 8 refuse les congés trop grands) : le plus
    // grand rayon qui passe est cherché (petit rayon de référence d'abord, puis échelle et 3
    // dichotomies) puis APPLIQUÉ, avec un ⚠ — la pièce se construit au lieu de rester bloquée.
    // Le rayon demandé reste enregistré : si la géométrie s'agrandit, il revient tout seul.
    if(essai(0.2)){
      const sh0=okSh,ok0=ok;okSh=null; // la référence reste la solution si rien de plus grand ne passe
      for(const k of [0.7,0.5,0.4,0.3]){if(essai(k))break;kKo=k;}
      if(okSh){try{sh0.delete();}catch(e){}for(let i=0;i<3;i++){const k=(kOk+kKo)/2;if(!essai(k))kKo=k;}}
      else{okSh=sh0;ok=ok0;}
    }
    if(okSh){
      const adj=`${dp}${xNum(rMax)} impossible ici${invalide?' (le noyau rend un solide déchiré)':''}${mince?' — '+pMince:''} — appliqué ${dp}${xNum(ok)}, le plus grand qui passe`;
      warns.push(`${lab} ${adj}`);
      xfils.forEach(xf=>{delete xf._err;xf._adj=adj;});
      try{base.delete();}catch(e){}
      return{shape:okSh,warnings:warns};
    }
    const why=chamfer?'distance trop grande':'rayon trop grand';
    const dechire=invalide?' : le noyau rend un solide déchiré (faces invalides), refusé':'';
    warns.push(`${lab} ${dp}${xNum(rMax)} impossible sur ${js.length} arête(s)${mince?'':dl}${dechire} — `+(mince?pMince:`${why} ou faces déjà consommées par un autre congé ?`)
      +(ok?` ESSAYEZ ${dp}${xNum(ok)} (vérifié)`:(mince?' Aucun rayon testé ne passe.':' — arête trop courte, aucun rayon testé ne passe')));
    const conseil=ok?`${dp}${xNum(rMax)} impossible${mince?' — '+pMince:dl}${dechire} — essayez ${dp}${xNum(ok)} (vérifié)`
      :mince?`${dp}${xNum(rMax)} impossible — ${pMince}`
      :`${dp}${xNum(rMax)} impossible${dl}${dechire} — arête trop courte ou faces déjà consommées par un autre congé`;
    xfils.forEach(xf=>{xf._err=conseil;delete xf._adj;});
    return{shape:base,warnings:warns};
  }
  xfils.forEach(xf=>{delete xf._err;delete xf._adj;}); // plus d'erreur : le rayon courant passe
  // BILAN VÉRIFIÉ : refusées pendant le calcul, ou ignorées sans rien dire par le noyau (« réussi »
  // mais l'arête est toujours là). La fonction n'est plus montrée comme réussie.
  const manque=(bilan.rates||[]).slice();
  try{
    const apres=occListEdges(s);
    js.forEach(j=>{
      if(manque.some(m=>Math.hypot(m[0]-j.mid[0],m[1]-j.mid[1],m[2]-j.mid[2])<1e-6))return;
      const e=occAreteSuivie(apres,{pts:j.pts,mid:j.mid},false),l=(edges.find(x=>x.src===j.src)||{}).len||0;
      if(e&&e.len>Math.max(0.05,0.5*l))manque.push(j.mid.slice());
    });
  }catch(e){}
  xfils.forEach(xf=>{if(manque.length)xf._rate={n:manque.length,t:js.length,pos:manque.map(q=>q.map(v=>+v.toFixed(1)))};else delete xf._rate;});
  // V0.89.2 : la raison, quand elle se mesure — une arête seule recevait « paroi de 6 mm seulement », la
  // même arête dans un groupe n'avait que « non fait ». Paroi plus mince que 2 × R près d'une arête refusée :
  // c'est dit (2 arêtes au plus : la mesure coûte, et ce chemin est celui de l'échec).
  let pourquoi='';
  if(manque.length&&!chamfer){
    try{
      const vus=[];
      manque.slice(0,2).forEach(m=>{
        const j=jobs.find(q=>{const c=edges[q.bi].mid;return Math.hypot(c[0]-m[0],c[1]-m[1],c[2]-m[2])<1e-6;});
        if(!j)return;
        const w=occWallAt(base,[edges[j.bi]]);
        if(w&&w.t<2*j.r)vus.push(`paroi de ${xNum(+w.t.toFixed(2))} mm seulement près de ${nomsPos(m)} pour un rayon de ${xNum(j.r)}`);
      });
      if(vus.length)pourquoi=' — '+vus.join(' ; ')+' : rayon trop grand pour cette épaisseur';
    }catch(e){pourquoi='';}
  }
  if(manque.length)warns.push(`${lab} NON FAIT sur ${manque.length}/${js.length} arête(s), près de `+manque.slice(0,4).map(nomsPos).join(' ; ')+pourquoi);
  if(chamfer){let q=null;try{q=occChanfreinSortie(base,s,js,xfils,warns);}catch(e){q=null;}if(q&&q!==s){try{s.delete();}catch(e){}s=q;}}
  try{base.delete();}catch(e){}
  // V1.35.1 : aperçu rapide resté sur la plaque de jonction (bouts nets non essayés) → rapide : bon à montrer,
  // jamais repris à la validation (20-70), qui refait le calcul complet
  return court&&bilan.plaque?{shape:s,warnings:warns,rapide:true}:{shape:s,warnings:warns};
}
// V1.3.50 : CHANFREIN QUI BUTE SUR UNE PAROI → SORTIE DE FRAISE (Fred, 04/12, MERLIN-45-001 : « ces chanfreins qui
// viennent mourir sur une face verticale. C'est in-usinable avec une fraise à chanfreiner. Du coup, et si on sortait
// la fraise juste avant d'aller toucher la face ? »). Le noyau raccordait le bout du chanfrein à la paroi par une petite
// B-spline vrillée (trou noir à l'écran). Ici, chaîne par chaîne, quand le bout d'une chaîne est bouché par de la
// matière AU-DESSUS du dessus (une paroi) : la fraise (axe = normale du dessus, cône 90°, Ø de la plus petite fraise
// à chanfreiner de la FAO, sinon Ø6 pointe Ø0,5) recule le long de l'arête jusqu'à ne plus toucher la paroi ; au-delà
// de ce point, la matière d'avant le chanfrein est rendue et l'empreinte de la fraise arrêtée y est creusée.
// Seulement : chanfrein à distances égales, dessus plan, autre face parallèle à l'axe (paroi droite, plane ou
// cylindrique), arête vive convexe. Sinon, ou si le résultat n'est pas valide : chanfrein du noyau inchangé.
// f.fin === 'face' : « Jusqu'à la face », comme avant.
function occChanfreinOutilDoc(){
  // plus petite fraise à chanfreiner des posages FAO → {d, dt} ; sinon Ø6 pointe Ø0,5 (celle que la FAO crée)
  let best=null;
  try{(((typeof doc!=='undefined'&&doc&&doc.fao&&doc.fao.setups)||[])).forEach(s=>(s&&s.tools||[]).forEach(t=>{
    if(t&&t.kind==='chamfer'&&+t.d>0&&(!best||+t.d<best.d))best={d:+t.d,dt:+t.dt>=0?+t.dt:0.5};}));}catch(e){}
  return best||{d:6,dt:0.5};
}
const OCC_SORTIE_MEMO=new WeakMap(); // solide d'avant → arrêts de fraise déjà trouvés
function occChanfreinSortie(base,s,js,xfils,warns){
  const xf=(xfils||[]).find(x=>x&&x.chamfer);
  if(!xf||xf.fin==='face'||xChamOpts(xf)||!s||!js||!js.length)return null;
  if(!xf.outilSortie){const o=occChanfreinOutilDoc();xf.outilSortie={d:o.d,dt:o.dt};} // retenue avec la fonction
  const R=Math.max(0.5,+xf.outilSortie.d/2),rt=Math.max(0,Math.min(R-0.1,+xf.outilSortie.dt/2||0));
  const V=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],A=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cr=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const nz=a=>{const l=Math.hypot(a[0],a[1],a[2]);return l>1e-12?[a[0]/l,a[1]/l,a[2]/l]:null;};
  const P=p=>new occt.gp_Pnt_3(p[0],p[1],p[2]),Dr=d=>new occt.gp_Dir_4(d[0],d[1],d[2]);
  const del=(...l)=>l.forEach(h=>{try{if(h)h.delete();}catch(e){}});
  const S=occt.TopAbs_State;
  const etat=(sh,p)=>{const q=P(p),c=new occt.BRepClass3d_SolidClassifier_1();try{c.Load(sh);c.Perform(q,1e-6);return c.State();}finally{del(c,q);}};
  const vol=sh=>{try{return occCoqueVolume(sh);}catch(e){return 0;}};
  // chaînes tangentes (comme occFilletSeq)
  const E0=occListEdges(base),idx=new Map(E0.map((e,i)=>[e.src,i]));
  const pris=new Set(),C=[];
  js.forEach(j=>{
    if(pris.has(j))return;
    let ch=null;try{ch=new Set(xTangentChainOf(E0,idx.get(j.src)).map(i=>E0[i].src));}catch(e){ch=null;}
    const g=js.filter(x=>!pris.has(x)&&(x===j||(ch&&ch.has(x.src))));g.forEach(x=>pris.add(x));C.push(g);
  });
  // hauteur de la pièce le long d'un axe : pour le fût de la fraise
  const bb=new occt.Bnd_Box_1();occt.BRepBndLib.Add(base,bb,false);
  const lo=bb.CornerMin(),hi=bb.CornerMax(),diag=Math.hypot(hi.X()-lo.X(),hi.Y()-lo.Y(),hi.Z()-lo.Z());del(lo,hi,bb);
  let cur=s,n=0;
  const obstacles=new Map(); // matière au-dessus d'un dessus, par (axe, hauteur)
  // V1.3.50 (allègement) : boîtes des faces, pour ne chercher la paroi qu'aux bouts où une face monte au-dessus du dessus
  const boites=[];
  {const ex=new occt.TopExp_Explorer_2(base,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
   try{for(;ex.More();ex.Next()){const b=new occt.Bnd_Box_1();occAvec(ex.Current(),fc=>occt.BRepBndLib.Add(fc,b,false));const l=b.CornerMin(),h=b.CornerMax();
     boites.push([l.X(),l.Y(),l.Z(),h.X(),h.Y(),h.Z()]);del(l,h,b);}}finally{del(ex);}}
  const paroiPres=(p,n0,h0,r)=>boites.some(b=>{
    // une face dont la boîte monte au-dessus du dessus ET touche la boule de rayon r autour du bout
    let up=-Infinity;for(const x of [b[0],b[3]])for(const y of [b[1],b[4]])for(const z of [b[2],b[5]])up=Math.max(up,x*n0[0]+y*n0[1]+z*n0[2]);
    if(up<=h0+0.02)return false;
    const dx=Math.max(b[0]-p[0],0,p[0]-b[3]),dy=Math.max(b[1]-p[1],0,p[1]-b[4]),dz=Math.max(b[2]-p[2],0,p[2]-b[5]);
    return Math.hypot(dx,dy,dz)<=r;});
  const bouts=[],ou=[];
  for(const g of C){
    const D=Math.max.apply(null,g.map(j=>+j.r||0));if(!(D>0))continue;
    // polyligne ordonnée de la chaîne
    const segs=g.map(j=>(j.pts||[]).map(p=>p.slice())).filter(p=>p.length>1);if(!segs.length)continue;
    let L=segs.shift();
    for(let k=0;k<200&&segs.length;k++){
      const t=L[L.length-1],h=L[0],near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])<1e-3;
      const i=segs.findIndex(q=>near(q[0],t)||near(q[q.length-1],t)||near(q[0],h)||near(q[q.length-1],h));
      if(i<0)break;const q=segs.splice(i,1)[0];
      if(near(q[0],t))L=L.concat(q.slice(1));else if(near(q[q.length-1],t))L=L.concat(q.slice(0,-1).reverse());
      else if(near(q[q.length-1],h))L=q.slice(0,-1).concat(L);else L=q.slice(1).reverse().concat(L);
    }
    if(segs.length||L.length<2)continue;
    // axe de la fraise : normale du plan qui contient la chaîne (ou, pour une droite, celle qu'on trouve ci-dessous)
    const t0=nz(V(L[L.length-1],L[0]))||nz(V(L[1],L[0]));if(!t0)continue;
    let nrm=null;
    for(let i=1;i<L.length-1&&!nrm;i++){const c=nz(cr(V(L[i],L[0]),V(L[L.length-1],L[0])));if(c&&Math.hypot(...cr(V(L[i],L[0]),V(L[L.length-1],L[0])))>1e-4)nrm=c;}
    const cands=nrm?[nrm]:[[1,0,0],[0,1,0],[0,0,1]].map(a=>nz(V(a,A([0,0,0],t0,dot(a,t0))))).filter(Boolean);
    // quadrant matière à mi-chaîne : un seul des 4 (arête vive convexe) ; il donne le haut (n) et le côté air (m)
    const im=Math.floor(L.length/2),Pm=L[im],tm=nz(V(L[Math.min(im+1,L.length-1)],L[Math.max(im-1,0)]));if(!tm)continue;
    // orientations possibles (dessus n0, côté air) : pour une arête droite, deux lectures (laquelle des deux faces est le
    // dessus) ; on garde la première dont un bout est bouché par une paroi
    const ori=[];
    for(const c of cands){
      if(Math.abs(dot(c,tm))>1e-3)continue;
      const m=nz(cr(tm,c));if(!m)continue;
      const IN=[];for(const a of [1,-1])for(const b of [1,-1])if(etat(base,A(A(Pm,c,0.05*a),m,0.05*b))===S.TopAbs_IN)IN.push([a,b]);
      if(IN.length!==1)continue;
      for(const sw of [false,true]){ // sw : les rôles des deux faces échangés
        const up=sw?m:c,si=sw?IN[0][1]:IN[0][0],lat=sw?c:m,sl=sw?IN[0][0]:IN[0][1];
        const n0=[-si*up[0],-si*up[1],-si*up[2]],air=[-sl*lat[0],-sl*lat[1],-sl*lat[2]];
        // le dessus doit être plan perpendiculaire à n et la paroi parallèle à n : contrôle à mi-chaîne
        const ok1=etat(base,A(A(Pm,n0,-0.02),air,-0.3))!==S.TopAbs_OUT&&etat(base,A(A(Pm,n0,0.02),air,-0.3))===S.TopAbs_OUT;
        const ok2=etat(base,A(A(Pm,air,-0.02),n0,-0.3))!==S.TopAbs_OUT&&etat(base,A(A(Pm,air,0.02),n0,-0.3))===S.TopAbs_OUT;
        if(ok1&&ok2)ori.push({n0,sm:air});
      }
    }
    let lu=false; // une paroi touchée à un bout : c'est la bonne lecture, les autres ne sont pas essayées
    for(const {n0,sm} of ori){
    const nb0=bouts.length;
    const h0=dot(Pm,n0);
    if(L.some(p=>Math.abs(dot(p,n0)-h0)>1e-3))continue; // chaîne pas à plat sous la fraise
    // côté air en chaque point de la polyligne (continu)
    const T=L.map((p,i)=>nz(V(L[Math.min(i+1,L.length-1)],L[Math.max(i-1,0)])));if(T.some(x=>!x))continue;
    const M=T.map(t=>{const m=nz(cr(t,n0));return dot(m,sm)>=0?m:[-m[0],-m[1],-m[2]];});
    for(let i=1;i<M.length;i++)if(dot(M[i],M[i-1])<0)M[i]=M[i].map(v=>-v);
    const a=rt+0.2; // pointe 0,2 mm sous le fond du chanfrein
    if(a+D>R-0.05)continue; // fraise trop petite pour ce chanfrein
    const H=diag+1;
    // fraise posée à l'abscisse u (longueur le long de la polyligne)
    const cum=[0];for(let i=1;i<L.length;i++)cum.push(cum[i-1]+Math.hypot(...V(L[i],L[i-1])));
    const Ltot=cum[cum.length-1];
    const at=u=>{u=Math.max(0,Math.min(Ltot,u));let i=1;while(i<L.length-1&&cum[i]<u)i++;const k=(u-cum[i-1])/Math.max(1e-12,cum[i]-cum[i-1]);
      const p=A(L[i-1],V(L[i],L[i-1]),k),m=nz(A(M[i-1],V(M[i],M[i-1]),k))||M[i];return{p,m,t:nz(V(L[i],L[i-1]))};};
    const fraise=(u,haut)=>{ // haut : partie au-dessus du dessus seulement (test de collision)
      const {p,m}=at(u),ax=A(p,m,a);const bin=[];
      try{
        const z1=haut?0.02:-D,r1=a+D+z1,zc=-D+(R-a);
        const pa=P(A(ax,n0,z1)),da=Dr(n0),ax2=new occt.gp_Ax2_3(pa,da);bin.push(pa,da,ax2);
        let sh=null;
        if(zc>z1){const mk=new occt.BRepPrimAPI_MakeCone_3(ax2,r1,R,zc-z1);sh=mk.Shape();bin.push(mk);
          const pc=P(A(ax,n0,zc)),ax3=new occt.gp_Ax2_3(pc,da);bin.push(pc,ax3);
          const cy=new occt.BRepPrimAPI_MakeCylinder_3(ax3,R,H);bin.push(cy);
          // test de collision : composé cône + fût, sans fusion (une fusion par essai coûtait ~2 ms)
          const s2=cy.Shape(),c2=occCompoundOf([sh,s2]);bin.push(sh,s2);sh=c2;} // composé cône + fût, sans fusion : les booléens en liste s'en chargent
        else{const cy=new occt.BRepPrimAPI_MakeCylinder_3(ax2,R,H);bin.push(cy);sh=cy.Shape();}
        return sh;
      }finally{del(...bin);}
    };
    const dMax=Math.min(Ltot,3*R+a+D+5); // la fraise se dégage en moins de ~3 R
    for(const bout of [0,1]){
      const uEnd=bout?Ltot:0,sg=bout?-1:1,pe=at(uEnd).p;
      if(!paroiPres(pe,n0,h0,R+a+D+0.5))continue; // rien ne monte au-dessus du dessus près du bout
      // déjà calculé sur ce même solide (aperçu : chaque clic recalcule tout le chanfrein) → repris tel quel
      const cle=[pe,L[bout?0:L.length-1]].map(p=>p.map(v=>v.toFixed(4)).join(',')).join('|')+'|'+[n0.map(v=>v.toFixed(4)),Ltot.toFixed(4),D,R,rt].join('|');
      let memo=OCC_SORTIE_MEMO.get(base);if(!memo){memo=new Map();OCC_SORTIE_MEMO.set(base,memo);}
      if(memo.has(cle)){const v=memo.get(cle);if(v.lu)lu=true;if(v.u!=null)bouts.push({u:v.u,uEnd,sg,D,at,fraise,n0,h0});continue;}
      const note=(u,l)=>{memo.set(cle,{u,lu:l});};
      // obstacle : la matière AU-DESSUS du dessus autour du bout (petit morceau : tests de collision rapides)
      // obstacle : la matière AU-DESSUS du dessus — calculée une fois par hauteur (et non par bout), toute la pièce
      const kO=n0.map(v=>v.toFixed(5)).join(',')+'@'+h0.toFixed(4);
      if(!obstacles.has(kO)){
        let o=null;const x=nz(cr(n0,Math.abs(n0[0])<0.9?[1,0,0]:[0,1,0])),y=nz(cr(n0,x)),c=A(A(A(pe,x,-diag-1),y,-diag-1),n0,0.02);
        const po=P(c),dn=Dr(n0),dx=Dr(x),ax=new occt.gp_Ax2_2(po,dn,dx),bx=new occt.BRepPrimAPI_MakeBox_4(ax,2*diag+2,2*diag+2,H+diag);
        try{o=occCommon(base,bx.Shape());if(!(vol(o)>1e-5)){del(o);o=null;}}catch(e){o=null;}finally{del(po,dn,dx,ax,bx);}
        obstacles.set(kO,o);
      }
      const obs=obstacles.get(kO);
      if(!obs){note(null,false);continue;}
      try{
        // JEU entre le fût de la fraise et la paroi : distance de l'axe (au-dessus du dessus) à la matière d'au-dessus,
        // moins R. Le fût couvre le cône : test prudent (ne touche jamais la paroi), ~1 ms au lieu d'un booléen (~8 ms).
        // V1.4.1 : moins encore JEU_MIN — arrêtée pile au contact (jeu 0,000 contre une paroi plane), la fraise creusée
        // effleurait la paroi et coupait ses arêtes en deux (MERLIN-45-001 : le chanfrein suivant ne passait plus).
        const JEU_MIN=0.05;
        const jeu=u=>{const {p,m}=at(u),ax=A(p,m,a),bin=[];
          try{const p1=P(A(ax,n0,0.02)),p2=P(A(ax,n0,H));bin.push(p1,p2);const me=new occt.BRepBuilderAPI_MakeEdge_3(p1,p2);bin.push(me);
            const pr=new occt.Message_ProgressRange_1();bin.push(pr);
            const ed=me.Edge();bin.push(ed);
            const x=new occt.BRepExtrema_DistShapeShape_2(obs,ed,occt.Extrema_ExtFlag.Extrema_ExtFlag_MIN,occt.Extrema_ExtAlgo.Extrema_ExtAlgo_Grad,pr);bin.push(x);
            return x.IsDone()?x.Value()-R-JEU_MIN:-R;}catch(e){return -R;}finally{del(...bin);}};
        const f0=jeu(uEnd);
        if(f0+JEU_MIN>=-1e-4){note(null,false);continue;}
        lu=true;
        // 1er essai où une paroi droite libère la fraise (R + a), puis pas qui double ; puis fausse position (Illinois) :
        // jeu linéaire contre une paroi plane → 1 ou 2 essais
        let x0=0,x1=null,g0=f0,g1=0;
        for(let d=R+a;;d*=2){const dd=Math.min(d,dMax),g=jeu(uEnd+sg*dd);if(g>=0){x1=dd;g1=g;break;}x0=dd;g0=g;if(dd>=dMax)break;}
        if(x1==null){note(null,true);continue;} // bouchée jusqu'au bout de la recherche : laissée au noyau
        let cote=0;
        for(let k=0;k<12&&x1-x0>0.01&&g1>0.005;k++){
          let xm=(g1-g0)!==0?x1-g1*(x1-x0)/(g1-g0):(x0+x1)/2;if(!(xm>x0&&xm<x1))xm=(x0+x1)/2;
          const g=jeu(uEnd+sg*xm);
          if(g>=0){x1=xm;g1=g;if(cote===1)g0/=2;cote=1;}else{x0=xm;g0=g;if(cote===-1)g1/=2;cote=-1;}
        }
        note(uEnd+sg*x1,true);
      bouts.push({u:uEnd+sg*x1,uEnd,sg,D,at,fraise,n0,h0});
      }finally{}
    }
    if(bouts.length>nb0||lu)break;
    }
  }
  obstacles.forEach(o=>del(o));
  if(!bouts.length)return null;
  // par bout : la matière d'avant le chanfrein au-delà de l'arrêt (R), et la fraise arrêtée (T)
  const morceaux=bouts.map(b=>{
    const st=b.at(b.u),pe=b.at(b.uEnd).p,tt=b.sg>0?st.t.map(v=>-v):st.t; // tt : vers le bout bouché
    const Lk=Math.hypot(...V(pe,st.p))+R+b.D+1;
    const y=nz(cr(b.n0,tt));
    const o=A(A(st.p,y,-Lk),b.n0,-b.D-0.3);
    const po=P(o),dn=Dr(b.n0),dx=Dr(tt),ax=new occt.gp_Ax2_2(po,dn,dx);
    const bx=new occt.BRepPrimAPI_MakeBox_4(ax,Lk,2*Lk,2*b.D+0.6);
    let rend=null,T=null,bs=null;
    try{bs=bx.Shape();rend=occCommon(base,bs);T=b.fraise(b.u,false);}catch(e){del(rend,T,bs);rend=T=bs=null;}
    finally{del(po,dn,dx,ax,bx);}
    return{pe,rend,T,bs};
  }).filter(m=>{if(m.rend&&m.T)return true;del(m.bs);return false;});
  // tous les bouts EN UNE FOIS : une fusion et une découpe EN LISTE (les morceaux peuvent se chevaucher : un composé
  // qui se chevauche rendait 7 mm³ au lieu de la pièce), un contrôle ; sinon l'un après l'autre
  const enfants=sh=>{const o=[];if(sh.ShapeType()!==occt.TopAbs_ShapeEnum.TopAbs_COMPOUND)return[sh];const it=new occt.TopoDS_Iterator_2(sh,true,true);try{for(;it.More();it.Next())o.push(it.Value());}finally{del(it);}return o;};
  const bopListe=(mk,a,outils)=>{const la=new occt.TopTools_ListOfShape_1(),lt=new occt.TopTools_ListOfShape_1(),c=mk();
    try{occAjoute(la,a);outils.forEach(k=>occAjoute(lt,k));c.SetArguments(la);c.SetTools(lt);c.Build();
      const r=c.IsDone()?c.Shape():null;if(!r||r.IsNull())throw new Error('booléen impossible');return r;}
    finally{del(c,la,lt);}};
  if(morceaux.length){
    let f1=null,f2=null;const kT=[];
    try{
      morceaux.forEach(m=>kT.push(...enfants(m.T)));
      f1=bopListe(()=>new occt.BRepAlgoAPI_Fuse_1(),cur,morceaux.map(m=>m.rend));
      f2=bopListe(()=>new occt.BRepAlgoAPI_Cut_1(),f1,kT);
      if(occSolideValide(f2)&&vol(f2)>=vol(s)-1e-6){cur=f2;f2=null;n=morceaux.length;morceaux.forEach(m=>ou.push(m.pe));}
    }catch(e){}
    finally{del(f1,f2);kT.forEach(k=>{if(!morceaux.some(m=>m.T===k))del(k);});}
  }
  if(!n){
    for(const m of morceaux){
      let f1=null,f2=null;const kE=enfants(m.T);
      try{
        f1=occFuse(cur,m.rend);f2=bopListe(()=>new occt.BRepAlgoAPI_Cut_1(),f1,kE);
        if(!occSolideValide(f2))throw new Error('invalide');
        if(cur!==s)del(cur);cur=f2;f2=null;n++;ou.push(m.pe);
      }catch(e){del(f2);}
      finally{del(f1);kE.forEach(k=>{if(k!==m.T)del(k);});}
    }
  }
  // V1.4.1 : le chanfrein du noyau peut finir contre la paroi par une surface que les booléens ne savent plus couper
  // (Fred, 04/12, MERLIN-45-001 : « l'avant dernier chanfrein fait un trou » — chaîne droite + arc de congé R1 qui
  // bute sur un flanc : la fusion avec la matière rendue rendait 105 mm³, le chanfrein du noyau restait, encoche creusée
  // dans la paroi). Alors on recommence sans le bout bouché : pièce d'avant SANS les zones rendues, chanfrein du noyau
  // sur ce qui reste des arêtes (bout libre, coupé net), puis matière rendue et empreinte de la fraise, comme ci-dessus.
  if(!n&&morceaux.length){
    let bC=null,sC=null,f1=null,f2=null;const kT=[];
    try{
      bC=bopListe(()=>new occt.BRepAlgoAPI_Cut_1(),base,morceaux.map(m=>m.bs));
      const E=occListEdges(bC),sub=[];
      js.forEach(j=>{if(!j.pts||j.pts.length<2)return;
        E.forEach(e=>{if(e.pts&&e.pts.length&&!sub.some(x=>x.src===e.src)&&e.pts.every(q=>occDistPoly(q,j.pts)<0.01))
          sub.push(Object.assign({},j,{src:e.src,mid:e.mid.slice(),pts:e.pts}));});});
      if(sub.length){
        sC=occFilletRun(bC,sub,[],true,{single:false,cham:null});
        if((!sC||!occSolideValide(sC))&&sub.length>1){if(sC!==bC)del(sC);sC=occFilletSeq(bC,sub,true,false,null);}
        if(sC&&sC!==bC&&occSolideValide(sC)){
          morceaux.forEach(m=>kT.push(...enfants(m.T)));
          f1=bopListe(()=>new occt.BRepAlgoAPI_Fuse_1(),sC,morceaux.map(m=>m.rend));
          f2=bopListe(()=>new occt.BRepAlgoAPI_Cut_1(),f1,kT);
          const v2=vol(f2);
          if(occSolideValide(f2)&&v2>=vol(s)-1e-6&&v2<vol(base)-1e-6){cur=f2;f2=null;n=morceaux.length;morceaux.forEach(m=>ou.push(m.pe));}
        }
      }
    }catch(e){}
    finally{if(sC!==bC)del(sC);del(bC,f1,f2);kT.forEach(k=>{if(!morceaux.some(m=>m.T===k))del(k);});}
  }
  morceaux.forEach(m=>del(m.rend,m.T,m.bs));
  if(!n||cur===s)return null;
  try{cur=occSansMiettes(cur);}catch(e){}
  if(!occSolideValide(cur)){del(cur);return null;}
  const vs=vol(s),vc=vol(cur);
  if(!(vc>=vs-1e-6)){del(cur);return null;} // on ne fait que RENDRE de la matière près des bouts
  warns.push(`chanfrein arrêté avant la paroi (sortie de fraise Ø${String(+(2*R).toFixed(2)).replace('.',',')}) près de `+ou.slice(0,6).map(nomsPos).join(' ; '));
  return cur;
}
function occWallAt(shape,eds){
  // Épaisseur de matière mesurée DEPUIS des arêtes (2026-10-27) : de quelques points de chaque
  // arête, un rayon part vers l'intérieur de chaque face plane qui la borde (−normale sortante)
  // et la première sortie du solide donne l'épaisseur dans cette direction. Au pied d'une
  // nervure, le flanc donne l'épaisseur de la nervure, le fond celle du fond : on garde la plus
  // petite. → {t, p} ou null. Faces non planes ignorées (normale variable).
  const bin=[];let best=null;
  try{
    const P=[];
    const ex=occBinPush(bin,new occt.TopExp_Explorer_2(shape,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE));
    for(;ex.More();ex.Next()){
      const f=occBinPush(bin,occFaceCur(ex));
      const ad=occBinPush(bin,new occt.BRepAdaptor_Surface_2(f,true));
      if(ad.GetType()!==occt.GeomAbs_SurfaceType.GeomAbs_Plane)continue;
      const n=occFaceOutNormal(f);if(!n)continue;
      const L=occBinPush(bin,occBinPush(bin,ad.Plane()).Location()),b=occFaceBox(f);
      P.push({f,n,o:[L.X(),L.Y(),L.Z()],c:b?b.pos:null});
    }
    const I=occBinPush(bin,new occt.IntCurvesFace_ShapeIntersector());I.Load(shape,1e-6);
    for(const e of eds){
      const pts=(e&&e.pts)||[];if(!pts.length)continue;
      const pick=pts.length<=3?pts:[0.2,0.5,0.8].map(k=>pts[Math.round(k*(pts.length-1))]);
      for(const p of pick){
        let vx=null;
        for(const F of P){
          // sur le plan de la face, puis DANS la face (distance au sommet) : face qui borde l'arête
          if(Math.abs((p[0]-F.o[0])*F.n[0]+(p[1]-F.o[1])*F.n[1]+(p[2]-F.o[2])*F.n[2])>1e-3)continue;
          if(!vx){const mv=occBinPush(bin,new occt.BRepBuilderAPI_MakeVertex(occBinPush(bin,new occt.gp_Pnt_3(p[0],p[1],p[2]))));vx=mv.Vertex();bin.push(vx);}
          const dd=occFaceDist(vx,F.f);if(!dd||dd.d>1e-3||!F.c)continue;
          // départ décalé de 0,05 mm DANS la face, vers son centre : lancé depuis l'arête même, le
          // rayon longerait la face voisine (intersections dégénérées)
          const v=[F.c[0]-p[0],F.c[1]-p[1],F.c[2]-p[2]],vn=v[0]*F.n[0]+v[1]*F.n[1]+v[2]*F.n[2];
          for(let k=0;k<3;k++)v[k]-=vn*F.n[k];
          const lv=Math.hypot(v[0],v[1],v[2]);if(!(lv>1e-6))continue;
          const s=Math.min(0.05,lv)/lv,q=[p[0]+v[0]*s,p[1]+v[1]*s,p[2]+v[2]*s];
          const lin=occBinPush(bin,new occt.gp_Lin_3(occBinPush(bin,new occt.gp_Pnt_3(q[0],q[1],q[2])),occBinPush(bin,new occt.gp_Dir_4(-F.n[0],-F.n[1],-F.n[2]))));
          I.Perform_1(lin,1e-3,1e4);
          if(!I.IsDone())continue;
          let t=Infinity;for(let k=1;k<=I.NbPnt();k++){const w=I.WParameter(k);if(w>1e-3&&w<t)t=w;}
          if(isFinite(t)&&(!best||t<best.t))best={t,p:p.slice()};
        }
      }
    }
  }catch(e){best=null;}finally{occDispose(bin);}
  return best;
}
function occFilletZone(eds,r){
  // Boîte des arêtes d'un congé (points échantillonnés) gonflée de R + 1 mm → {lo, hi}
  const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9],m=(+r||0)+1;
  (eds||[]).forEach(e=>((e&&e.pts&&e.pts.length)?e.pts:(e&&e.mid?[e.mid]:[])).forEach(q=>{
    for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],q[k]-m);hi[k]=Math.max(hi[k],q[k]+m);}}));
  return{lo,hi};
}
function occFacesValides(sh,zone){
  // Faces du solide dont la boîte touche la zone : chacune passe BRepCheck seule (contours,
  // arêtes, sommets). Les grandes faces voisines modifiées par l'arrondi la touchent aussi.
  // Doute (exception, zone vide) → valide : ce contrôle ne doit jamais refuser à tort.
  if(!sh||!zone||!(zone.hi[0]>=zone.lo[0]))return true;
  const bin=[];
  try{
    const ex=occBinPush(bin,new occt.TopExp_Explorer_2(sh,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE));
    for(;ex.More();ex.Next()){
      const f=occBinPush(bin,occFaceCur(ex));
      const b=occBinPush(bin,new occt.Bnd_Box_1());occt.BRepBndLib.Add(f,b,false);
      const a=occBinPush(bin,b.CornerMin()),z=occBinPush(bin,b.CornerMax());
      const A=[a.X(),a.Y(),a.Z()],Z=[z.X(),z.Y(),z.Z()];
      if(![0,1,2].every(k=>Z[k]>=zone.lo[k]&&A[k]<=zone.hi[k]))continue;
      const C=occBinPush(bin,new occt.BRepCheck_Analyzer(f,true));
      if(!C.IsValid_2())return false;
    }
    return true;
  }catch(e){return true;}finally{occDispose(bin);}
}
// V1.3.49 : CHAÎNES L'UNE APRÈS L'AUTRE (Fred, 04/12, MERLIN-45-001 : « Chanfrein exact (8 arêtes) » D0,5).
// Chaque chaîne tangente passe seule sur les surfaces exactes ; toutes dans le MÊME MakeChamfer, le noyau rend
// des faces déchirées (−34,6 mm³ au lieu de −15,2, faces invalides jusque loin des arêtes) → reprise NURBS du
// corps entier : 104 faces sur 105 en B-spline, mesures, esquisses sur face et FAO aveugles en aval. Chaque
// chaîne est faite sur la pièce à jour, ses arêtes retrouvées par leur milieu. Toute la pièce doit rester valide.
// Même deux chaînes qui se touchent (coin de poche, MERLIN-45-001 au fond à z 7,25) sont faites séparément : ensemble,
// le noyau rendait un solide VALIDE mais faux (−4,0 mm³ pour 14,4 mm d'arêtes à D0,5, au plus ~1,8 possible ;
// séparées : −1,72). D'où aussi, pour un chanfrein, un contrôle de volume : un chanfrein D1 × D2 sur L mm d'arêtes
// n'enlève ni n'ajoute plus de ~½·D1·D2·L (+ 30 %, + les bouts). Une chaîne refusée est retentée une fois à la fin
// (l'ordre compte) ; encore refusée → null, reprise NURBS comme avant.
function occDistPoly(q,P){
  let m=Infinity;
  for(let i=1;i<P.length;i++){const a=P[i-1],b=P[i],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],L2=u[0]*u[0]+u[1]*u[1]+u[2]*u[2];
    let t=L2>0?((q[0]-a[0])*u[0]+(q[1]-a[1])*u[1]+(q[2]-a[2])*u[2])/L2:0;t=Math.max(0,Math.min(1,t));
    m=Math.min(m,Math.hypot(q[0]-a[0]-t*u[0],q[1]-a[1]-t*u[1],q[2]-a[2]-t*u[2]));}
  return m;
}
function occFilletSeq(base,js,chamfer,single,cham){
  if(!js||js.length<2)return null;
  const E0=occListEdges(base),idx=new Map(E0.map((e,i)=>[e.src,i]));
  const pris=new Set(),C=[];
  js.forEach(j=>{
    if(pris.has(j))return;
    let ch=null;try{ch=new Set(xTangentChainOf(E0,idx.get(j.src)).map(i=>E0[i].src));}catch(e){ch=null;}
    const g=js.filter(x=>!pris.has(x)&&(x===j||(ch&&ch.has(x.src))));
    g.forEach(x=>pris.add(x));C.push(g);
  });
  if(C.length<2)return null;
  const longueur=j=>{const p=(j.pts&&j.pts.length>1)?j.pts:null;if(!p)return 0;let L=0;for(let i=1;i<p.length;i++)L+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1],p[i][2]-p[i-1][2]);return L;};
  const controleVol=chamfer&&!(cham&&cham.mode==='da');
  const vol=s=>{try{return occCoqueVolume(s);}catch(e){return null;}};
  let cur=base,vCur=controleVol?vol(base):null;
  const lache=s=>{if(s&&s!==base){try{s.delete();}catch(e){}}};
  const fais=g=>{ // → true si la chaîne est faite (cur avancé)
    const E=cur===base?null:occListEdges(cur),sub=[];
    for(const j of g){
      if(!E){sub.push(j);continue;}
      let b=null,bd=0.3;
      E.forEach(e=>{const d=Math.hypot(e.mid[0]-j.mid[0],e.mid[1]-j.mid[1],e.mid[2]-j.mid[2]);if(d<bd){bd=d;b=e;}});
      // arête raccourcie par la chaîne voisine (son bout chanfreiné) : son milieu a bougé, mais elle reste
      // SUR l'arête d'origine → la plus longue dont tous les points sont sur la polyligne d'origine
      if(!b&&j.pts&&j.pts.length>1){let bl=0;
        E.forEach(e=>{if(!e.pts||!e.pts.length||!e.pts.every(q=>occDistPoly(q,j.pts)<0.01))return;const l=+e.len||0;if(l>bl){bl=l;b=e;}});}
      if(!b)return false;
      sub.push(Object.assign({},j,{src:b.src,mid:b.mid.slice(),pts:b.pts}));
    }
    const w=[];
    let s=null;try{s=occFilletRun(cur,sub,w,chamfer,{single,cham});}catch(e){s=null;}
    if(!s||s===cur)return false;
    if(w.some(m=>/partiel|impossible|introuvable/.test(m))||!occFacesValides(s,{lo:[-1e9,-1e9,-1e9],hi:[1e9,1e9,1e9]})){lache(s);return false;}
    if(controleVol){
      const v=vol(s),d1=Math.max.apply(null,sub.map(j=>+j.r||0)),d2=cham&&cham.d2>0?+cham.d2:d1;
      const L=sub.reduce((a,j)=>a+longueur(j),0),max=0.5*d1*d2*L*1.3+d1*d2*Math.max(d1,d2);
      if(v==null||vCur==null||!(L>0)||Math.abs(v-vCur)>max){lache(s);return false;}
      vCur=v;
    }
    lache(cur);cur=s;return true;
  };
  try{
    const reste=C.filter(g=>!fais(g));
    if(reste.some(g=>!fais(g))){lache(cur);return null;}
    return cur===base?null:cur;
  }catch(e){lache(cur);return null;}
}
function occFilletNurbs(base,js,chamfer,single,edges,cham){
  // REPRISE DE DERNIER RECOURS (2026-10-26) : le même arrondi sur des surfaces converties en
  // NURBS (BRepBuilderAPI_NurbsConvert). Cavité Test : le congé R3,3 au pied de la nervure
  // ne passait qu'à la longueur 80 du bloc — 70, 79, 81, 100, même RETOUR à 80 : exception dans
  // BRepFilletAPI_MakeFillet. Les deux solides découpés autour de la nervure étaient identiques
  // à 1e-8 mm (sommets, arêtes, tolérances) : seul le PARAMÉTRAGE des surfaces analytiques
  // diffère (origine du cylindre R10 qui suit le bout de poche). ShapeFix, UnifySameDomain,
  // tolérances, régularité, forme de congé, SetParams, germe, rayon ±1e-5..0,6 : rien n'y fait ;
  // en NURBS l'arrondi passe partout.
  // 1) LOCALE : seul un bloc autour de la chaîne (boîte des arêtes + R + 1 mm) est converti et
  //    arrondi, puis recollé au reste du corps resté analytique (fusion en mode collage). Le corps
  //    entier en NURBS coûtait 6,8 s de conversion par congé (rejeu Cavité Test 2,9 → 12..20 s) ;
  //    ici ~0,8 s, volume ajouté 38,58 mm³ contre 38,66 pour le congé exact à 80. Garde-fous :
  //    les faces de coupe du bloc doivent sortir intactes de l'arrondi (sinon il a débordé du
  //    bloc), le recollage doit rendre un solide valide, de même nombre de solides, au bilan de
  //    faces exact (voir plus bas).
  // 2) CORPS ENTIER si la reprise locale échoue (lent, tout le corps reste NURBS en aval) —
  //    Cavité Test à 70 : le bloc englobe les raccords BSpline des coins de poche et le découpage
  //    échoue quelle que soit la marge (r+1, r+1,37, r+2,13 essayées).
  // Mesures Cavité Test (rejeu après la cote) : exact à 80 ≈ 3 s ; reprise locale ≈ 7 s puis
  // 2,5 s (mémoire) ; corps entier ≈ 18 s.
  // → {shape,local} ou null. Arêtes relocalisées par leur milieu (index changés par la conversion).
  const nSol=sh=>{let n=0;try{const x=new occt.TopExp_Explorer_2(sh,occt.TopAbs_ShapeEnum.TopAbs_SOLID,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);while(x.More()){n++;x.Next();}x.delete();}catch(e){}return n;};
  const del=(...l)=>l.forEach(h=>{try{if(h)h.delete();}catch(e){}});
  const filletNurbs=sh=>{
    let nb=null;
    try{
      const nc=new occt.BRepBuilderAPI_NurbsConvert_2(sh,false);
      try{nb=occAvec(nc.Shape(),occShapeCopy);}finally{del(nc);}
      if(!nb||nb.IsNull())return null;
      const E=occListEdges(nb),js2=[];
      for(const j of js){
        let b=null,bd=1e-3;
        E.forEach(e=>{const d=Math.hypot(e.mid[0]-j.mid[0],e.mid[1]-j.mid[1],e.mid[2]-j.mid[2]);if(d<bd){bd=d;b=e;}});
        if(!b){del(nb);return null;}
        js2.push({src:b.src,r:j.r,mid:j.mid.slice(),fn:j.fn||null,rv:j.rv||null});
      }
      const w=[];
      // LOT SEUL (2026-10-27) : la passe arête par arête sur des surfaces NURBS peut FIGER le
      // noyau (Cavité Test, congé voisin R10 → R8 : un MakeFillet.Build sur la chaîne R3,3 ne
      // rend jamais la main) ; et un résultat partiel serait refusé juste après de toute façon.
      const s=occFilletRun(nb,js2,w,chamfer,{single,cham,lot:true});
      // résultat PARTIEL (arête par arête) refusé : la reprise doit rendre la fonction entière
      if(!s||w.some(m=>/partiel|impossible|introuvable/.test(m))){if(s&&s!==nb)del(s);del(nb);return null;}
      if(s!==nb)del(nb);
      return s;
    }catch(e){del(nb);return null;}
  };
  const local=()=>{
    const bin=[];
    try{
      const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
      js.forEach(j=>{const e=(edges||[]).find(x=>x.src===j.src);(e?e.pts:[j.mid]).forEach(q=>{for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],q[k]);hi[k]=Math.max(hi[k],q[k]);}});});
      const m=Math.max.apply(null,js.map(j=>j.r))+1;
      for(let k=0;k<3;k++){lo[k]-=m;hi[k]+=m;}
      const bx=occBinPush(bin,occBinPush(bin,new occt.BRepPrimAPI_MakeBox_3(occBinPush(bin,new occt.gp_Pnt_3(lo[0],lo[1],lo[2])),occBinPush(bin,new occt.gp_Pnt_3(hi[0],hi[1],hi[2])))).Shape());
      // UNE passe (Splitter : corps coupé par le bloc, solides triés dedans / dehors) au lieu de
      // Common + Cut — deux booléens sur le corps entier, ~0,6 s chacun
      let loc=null,rest=null;const tri=Math.min(0.5,m/4);
      try{
        const L1=occBinPush(bin,new occt.TopTools_ListOfShape_1());occAjoute(L1,base);
        const L2=occBinPush(bin,new occt.TopTools_ListOfShape_1());occAjoute(L2,bx);
        const SP=occBinPush(bin,new occt.BRepAlgoAPI_Splitter_1());SP.SetArguments(L1);SP.SetTools(L2);
        try{SP.Build();}catch(e){SP.Build(new occt.Message_ProgressRange());}
        if(SP.IsDone()){
          const ins=[],out=[];
          const x=occBinPush(bin,new occt.TopExp_Explorer_2(occBinPush(bin,SP.Shape()),occt.TopAbs_ShapeEnum.TopAbs_SOLID,occt.TopAbs_ShapeEnum.TopAbs_SHAPE));
          while(x.More()){const so=x.Current();const bb=new occt.Bnd_Box_1();occt.BRepBndLib.Add(so,bb,false);
            const A=occXyz(bb.CornerMin()),Z=occXyz(bb.CornerMax());bb.delete();
            // boîte OCCT gonflée (tolérances, pôles des BSplines) : marge de tri m/4 — un solide
            // du dehors déborde du bloc de toute la taille du corps, pas de quelques dixièmes
            ([0,1,2].every(k=>A[k]>=lo[k]-tri&&Z[k]<=hi[k]+tri)?ins:out).push(occBinPush(bin,occShapeCopy(so)));occFree(so);x.Next();}
          if(ins.length&&out.length){loc=occCompoundOf(ins);rest=occCompoundOf(out);if(ins.length>1)bin.push(loc);if(out.length>1)bin.push(rest);}
        }
      }catch(e){loc=rest=null;}
      if(!loc||!rest){loc=occBinPush(bin,occCommon(base,bx));rest=occBinPush(bin,occCut(base,bx));}
      // aire des faces posées sur les plans du bloc (faces de coupe) : l'arrondi ne doit pas les toucher
      const coupe=sh=>{let a=0;const x=new occt.TopExp_Explorer_2(sh,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
        while(x.More()){const f=occFaceCur(x);const G=new occt.GProp_GProps_1();occt.BRepGProp.SurfaceProperties_1(f,G,false,false);
          const c=G.CentreOfMass(),q=[c.X(),c.Y(),c.Z()];
          if([0,1,2].some(k=>Math.abs(q[k]-lo[k])<1e-6||Math.abs(q[k]-hi[k])<1e-6))a+=G.Mass();
          G.delete();x.Next();}
        x.delete();return a;};
      const f=filletNurbs(loc);if(!f){refusNurbs=true;return null;}bin.push(f);
      const a0=coupe(loc),a1=coupe(f);
      if(!(Math.abs(a1-a0)<=1e-6*Math.max(1,a0)))return null; // l'arrondi a débordé du bloc
      let g=null;
      try{
        const L1=occBinPush(bin,new occt.TopTools_ListOfShape_1());occAjoute(L1,rest);
        const L2=occBinPush(bin,new occt.TopTools_ListOfShape_1());occAjoute(L2,f);
        const F=occBinPush(bin,new occt.BRepAlgoAPI_Fuse_1());F.SetArguments(L1);F.SetTools(L2);
        F.SetGlue(occt.BOPAlgo_GlueEnum.BOPAlgo_GlueShift); // le bloc et le reste ne se touchent que par les faces de coupe
        try{F.Build();}catch(e){F.Build(new occt.Message_ProgressRange());}
        if(F.IsDone())g=occAvec(F.Shape(),occShapeCopy);
      }catch(e){g=null;}
      // BILAN DE FACES : en collage, recollé = reste + bloc − faces de coupe (des deux côtés).
      // Marge large mesurée : 49 faces au lieu de 53 et +2 375 mm³ d'un solide pourtant « valide ».
      // Pas de bilan de volume (intégrer le corps entier coûtait 7 s par rejeu) ni d'unification
      // (UnifySameDomain a déformé un recollage : +1,19 mm³) — faces scindées au bord du bloc.
      const nF=sh=>{let n=0;const x=new occt.TopExp_Explorer_2(sh,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);while(x.More()){n++;x.Next();}x.delete();return n;};
      const nCaps=sh=>{let n=0;const x=new occt.TopExp_Explorer_2(sh,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
        while(x.More()){const bb=new occt.Bnd_Box_1();occAvec(x.Current(),c=>occt.BRepBndLib.Add(c,bb,false));const A=occXyz(bb.CornerMin()),Z=occXyz(bb.CornerMax());
          if([0,1,2].some(k=>[lo[k],hi[k]].some(c=>Math.abs(A[k]-c)<1e-4&&Math.abs(Z[k]-c)<1e-4)))n++;
          bb.delete();x.Next();}
        x.delete();return n;};
      const sain=sh=>!!sh&&nF(sh)===nF(rest)+nF(f)-nCaps(rest)-nCaps(f)&&nSol(sh)===nSol(base)&&occCoqueValide(sh);
      if(sain(g))return g;
      // collage refusé (Cavité Test à 70 : 2 solides, invalide) → fusion ordinaire
      del(g);g=null;try{g=occFuse(rest,f);}catch(e){g=null;}
      if(sain(g))return g;
      del(g);return null;
    }catch(e){return null;}finally{occDispose(bin);}
  };
  // MÉMOIRE : le rejeu puis l'affichage (occFinalShape) rejouent le même congé sur le même
  // solide — chaque reprise (~1,5 s) était payée deux fois. Clé : arêtes demandées (milieu,
  // rayon), nombre d'arêtes du corps et somme de leurs longueurs ; résultat rendu en copie.
  const key=occNurbsMemoKey(js,chamfer,single,edges,cham);
  const hit=occNurbsMemoGet(key);if(hit)return hit;
  // PAS DE CORPS ENTIER quand l'arrondi NURBS a déjà échoué sur le bloc (2026-10-27) : la cause
  // est l'arrondi lui-même, pas le découpage, et le corps entier ne fait pas mieux — pire, Cavité
  // Test avec le congé voisin passé de R10 à R8 : la chaîne R3,3 y FIGE le noyau (un
  // MakeFillet.Build arête par arête ne rend jamais la main, onglet bloqué). La fonction
  // reçoit alors son _err « impossible » comme tout congé refusé.
  let refusNurbs=false;
  const g=local();
  const r=g?{shape:g,local:true}:refusNurbs?null:(()=>{const s=filletNurbs(base);return s?{shape:s,local:false}:null;})();
  if(r){const c=occShapeCopy(r.shape);if(c){OCC_NURBS_MEMO.unshift({key,shape:c,local:r.local});
    while(OCC_NURBS_MEMO.length>8){const o=OCC_NURBS_MEMO.pop();try{o.shape.delete();}catch(e){}}}}
  return r;
}
const OCC_NURBS_MEMO=[]; // reprises NURBS récentes {key, shape, local} (voir occFilletNurbs)
function occNurbsMemoKey(js,chamfer,single,edges,cham){
  return (chamfer?'C':'F')+(single==='droit'?'2':single?'1':'t')+(cham?'|'+xChamKey(cham):'')+'|'+(edges||[]).length+'|'+(edges||[]).reduce((a,e)=>a+e.len,0).toFixed(6)
    +'|'+js.map(j=>j.mid.map(v=>v.toFixed(5)).join(',')+'@'+j.r+(j.rv?'~'+j.rv.a+'>'+j.rv.b+'@'+(j.rv.p0||[]).map(v=>(+v).toFixed(3)).join(','):'')).join(';');
}
function occNurbsMemoGet(key){
  const hit=OCC_NURBS_MEMO.find(o=>o.key===key);if(!hit)return null;
  const c=occShapeCopy(hit.shape);return c?{shape:c,local:hit.local}:null;
}
function occXDefl(){
  // Finesse adaptative : les petits rayons exigent une déflection fine pour un aspect lisse.
  let mr=1e9;
  doc.features.filter(x=>x.type==='xfillet'&&x.visible!==false).forEach(xf=>(xf.edges||[]).forEach(se=>{if(se.r>0&&se.r<mr)mr=se.r;}));
  if(!(mr<1e9))return{lin:0.5,ang:0.5};
  return{lin:Math.min(0.5,Math.max(0.04,mr/10)),ang:0.25};
}
const OCC_DISPLAY_TRIS=400000; // budget de triangles d'AFFICHAGE (la FAO a les siens)
function occDisplayDefl(shape){
  // Déflection d'AFFICHAGE, commune au natif et aux imports : même maillage ⇒ même
  // normales lissées (smoothNormals 35°) ⇒ même ombrage faces/surfaces des deux côtés.
  // • linéaire proportionnel à la taille de la pièce (0,05 à 0,35 mm) : la finesse ne
  //   dépend plus de la présence d'un congé, elle suit l'objet réel ;
  // • angulaire 0,2 rad (~11°) au lieu de 0,5 rad (~29°) : les cercles/cylindres
  //   cessent d'être des polygones visibles.
  // CALIBRÉ sur le banc d'attente (bench_phase5, three.js réel, pièce 10 fonctions) :
  //   0,3/0,25 (avant) 5 300 tris / 176 ms  ·  0,1/0,2 8 500 tris / 242 ms
  //   0,04/0,2 12 100 tris / 300 ms  →  dg/1600 plafonne le surcoût de rejeu à ~+60 ms
  //   (+12 % de l'attente après modification) pour un gain net : cercles lisses et
  //   congés 3× plus fins qu'auparavant. Plus fin que dg/1600 coûte le double pour
  //   presque plus rien à l'écran.
  // NE PAS UTILISER pour l'outillage : occXDefl() reste la référence FAO (inchangée).
  let dg=100;
  try{const b=occSolidBox(shape);if(b&&b.dg>0)dg=b.dg;}catch(e){}
  return{lin:Math.min(0.35,Math.max(0.05,dg/1600)),ang:0.2};
}
function occTessellateBudget(shape,D,maxTris,countFn){
  // Tessellation d'affichage BORNÉE : si la définition voulue sortir trop de triangles,
  // on repasse en grossier (au plus deux paliers, D muté pour la suite du rejeu) - le
  // temps d'attente après modification reste prévisible quel que soit le fichier.
  // countFn : sonde optionnelle de comptage (le harnais Node n'a pas de compteurs
  // d'attributs THREE) ; par défaut on lit g.attributes.position.count.
  let g=null;
  for(let k=0;k<3;k++){
    try{g=occTessellate(shape,D.lin,D.ang);}catch(e){return null;}
    let n=0;
    if(typeof countFn==='function'){try{n=+countFn(g)||0;}catch(e){n=0;}}
    else{try{n=(g&&g.attributes&&g.attributes.position)?(Number(g.attributes.position.count)||0):0;}catch(e){n=0;}}
    if(!maxTris||n/3<=maxTris)return g;
    try{if(g&&g.dispose)g.dispose();}catch(e){}
    g=null;
    D.lin=Math.min(0.5,D.lin*4);D.ang=Math.min(0.6,D.ang*2);
    if(D.lin>=0.5&&D.ang>=0.6)break;
  }
  return g;
}
