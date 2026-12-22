// Espace PLAN — suite de la fonction englobante ouverte dans 98-mep-00-modele.js (état privé partagé, fermée dans 98-mep-95-export-init.js) : réattribuer le bout d'une cote.
  /* ═══════════════ O5. réattribuer le bout d'une cote ═══════════════ */
  /* V1.8.19 — Fred, 16/12 : « Peut-on ajouter une option pour réattribuer les arêtes perdues des cotes ? »
     (choix : glisser le bout, pour toutes les cotes). Cote sélectionnée : une pastille sur chaque bout, là où
     elle touche la pièce (orange si l'élément a disparu). On attrape la pastille et on la dépose sur une arête,
     un cercle ou un axe de la même vue : la cote s'y raccroche et garde sa place, son texte, sa tolérance.
     Lâchée dans le vide, ou sur un élément qui ne convient pas : rien ne change. */
  const MEP_GRIP_KINDS={dist:1,len:1,ang:1,rad:1,dia:1,hole:1,ord:1};
  // pastilles d'une cote : [{end : 'a' | 'b' | 'o' | rang du point d'ordonnée, x, y (mm papier), lost}]
  function mepDimGrips(sh,d){
    if(!d||!MEP_GRIP_KINDS[d.kind]||d.c3||(d.kind==='ang'&&d.o3))return[];
    const w=mepDimWorld(sh,d);if(!w)return[];
    const out=[],add=(end,q,v)=>{if(!q||!v)return;const S=mepToSheet(v,q.x,q.y);out.push({end,x:S.x,y:S.y,lost:mepPtLost(q)});};
    if(d.kind==='ord'){add('o',d.o,w.v1);(d.pts||[]).forEach((q,i)=>add(i,q,w.v1));return out;}
    if(d.kind==='rad'||d.kind==='dia'||d.kind==='hole'){
      // le bout de la flèche, sur le cercle, du côté du texte
      const e=mepEntByHint(w.v1,d.a.hint);let x=w.a.x,y=w.a.y;
      if(e&&(e.t==='C'||e.t==='A')){
        const c=mepToSheet(w.v1,e.cx,e.cy),rr=e.r*w.v1.scale,dx=w.b.x-c.x,dy=w.b.y-c.y,l=Math.hypot(dx,dy)||1;
        x=c.x+rr*dx/l;y=c.y+rr*dy/l;
      }
      out.push({end:'a',x,y,lost:mepDimLost(d)});
      return out;
    }
    add('a',d.a,w.v1);
    if(d.b&&d.kind!=='len')add('b',d.b,w.v2||w.v1);
    return out;
  }
  function mepDimGripAt(sh,P){
    const d=mepSt.selDim&&sh.dims.find(x=>x.id===mepSt.selDim);if(!d)return null;
    const tol=2.6/(mepSt.zoom||1);
    let best=null,bd=tol;
    mepDimGrips(sh,d).forEach(g=>{const k=Math.hypot(g.x-P.x,g.y-P.y);if(k<=bd){bd=k;best=g;}});
    return best?{d,g:best}:null;
  }
  function mepDrawDimGrips(mk,sh){
    const d=mepSt.selDim&&sh.dims.find(x=>x.id===mepSt.selDim);if(!d)return;
    const r=1.8/(mepSt.zoom||1);
    mepDimGrips(sh,d).forEach(g=>mk('circle',{cx:g.x,cy:g.y,r,fill:'#fff',stroke:g.lost?'#ff9500':'#ff3b30','stroke-width':0.6/(mepSt.zoom||1),class:'mepDimGrip'}));
  }
  // clic sur une pastille de la cote sélectionnée : début du glisser
  function mepDimGripStart(sh,P){
    const G=mepDimGripAt(sh,P);if(!G)return false;
    const d=G.d,end=G.g.end;
    // V1.35.1 : orient, par, off et la place des deux bouts sont gardés aussi. L'aperçu pose le bout sur la vraie cote
    // et le dessin en fait une cote entre parallèles (mepDistParallele) : lâchée dans le vide, elle le restait
    mepSt.pick={kind:'dimEnd',id:d.id,end,px0:P.px,py0:P.py,moved:false,
      orig:{a:d.a,b:d.b,o:d.o,pts:d.pts&&d.pts.slice(),holeFid:d.holeFid, // les objets eux-mêmes (ordonnées : a = b = o)
        orient:d.orient,par:d.par,off:d.off,xy:[d.a,d.b].map(q=>q&&[q,q.x,q.y])}};
    mepStatus('Glissez ce bout sur une arête, un cercle ou un axe : la cote s’y raccroche. Lâché ailleurs : rien ne change.');
    mepRender();
    return true;
  }
  function mepDimGripRestore(d,o){
    ['a','b','o','pts','holeFid','orient','par','off'].forEach(k=>{if(o[k]===undefined)delete d[k];else d[k]=k==='pts'?o.pts.slice():o[k];});
    o.xy.forEach(c=>{if(c){c[0].x=c[1];c[0].y=c[2];}});
  }
  /* le point visé convient-il à ce bout ? {apply(d)} ou {err} */
  function mepDimGripCible(sh,d,end,P){
    const rond=d.kind==='rad'||d.kind==='dia'||d.kind==='hole';
    const S=mepSnapLocal(sh,P,rond?{ctr:true}:null);
    if(!S||!S.q.hint)return{err:'Déposez le bout sur une arête, un cercle ou un axe.'};
    const vid=end==='b'&&d.vid2?d.vid2:d.vid;
    if(S.v.id!==vid)return{err:'Le bout reste dans sa vue : déposez-le sur un élément de la même vue.'};
    const q=S.q,h=q.hint,e=mepEntByHint(S.v,h);
    if(rond){
      if(!e||(e.t!=='C'&&e.t!=='A')){
        if(d.kind!=='hole'||!e||e.t!=='L')return{err:d.kind==='hole'?'Déposez la cotation sur un cercle ou un trait de perçage.':'Déposez la cote sur un cercle ou un arc.'};
      }
      let fid=d.holeFid;
      if(d.kind==='hole'){
        let m=null;const i=typeof h.i==='number'?h.i:-1;
        try{m=e.t==='L'?mepHoleAtLine(sh,S.v.id,e,i):mepHoleAt(sh,S.v.id,e,i);}catch(x){m=null;}
        if(!m||!m.f)return{err:'Ce n’est pas un perçage : la cotation de perçage reste où elle était.'};
        fid=m.f.id;
      }
      const ctr=e.t==='L'?{x:q.x,y:q.y}:{x:e.cx,y:e.cy};
      return{apply(D){D.a={x:ctr.x,y:ctr.y,hint:h};if(D.kind==='hole')D.holeFid=fid;}};
    }
    if(d.kind==='len'){ // l'arête visée, où qu'on la pointe (bout, milieu, n'importe où dessus)
      const sn=mepSnapPt(P.x,P.y,sh,null),k=sn.hit&&sn.hit.vid===S.v.id&&isFinite(sn.hit.i)?sn.hit.i:-1,x=k>=0?mepGeoOf(S.v).els[k]:null;
      if(!x||x.t!=='L')return{err:'Une longueur se pose sur une arête droite.'};
      return{apply(D){D.a={x:x.x1,y:x.y1,hint:{t:'seg',i:k}};D.b={x:x.x2,y:x.y2};}};
    }
    if(d.kind==='ang'&&(!e||e.t!=='L'))return{err:'Un angle se pose sur une arête droite ou un axe.'};
    return{apply(D){
      if(end==='o'){D.o=q;D.a=q;D.b=q;}
      else if(typeof end==='number'){const k=D.pts[end];if(k&&k.ref)q.ref=true;if(k&&k.tol)q.tol=k.tol;if(k&&k.jog)q.jog=k.jog;D.pts[end]=q;}
      else D[end]=q;
    }};
  }
  function mepDimGripMove(sh,P){
    const pk=mepSt.pick,d=sh.dims.find(x=>x.id===pk.id);if(!d)return;
    if(!pk.dragStarted){if(Math.hypot(P.px-pk.px0,P.py-pk.py0)<3)return;pk.dragStarted=true;}
    mepDimGripRestore(d,pk.orig);
    const C=mepDimGripCible(sh,d,pk.end,P);
    pk.cible=C;
    if(C.apply){try{C.apply(d);}catch(e){}mepStatus('Relâchez : la cote se raccroche ici.');}
    else mepStatus(C.err);
    mepRender();
  }
  function mepDimGripUp(sh){
    const pk=mepSt.pick,d=sh.dims.find(x=>x.id===pk.id);mepSt.pick=null;
    if(!d){mepRender();return;}
    mepDimGripRestore(d,pk.orig);
    const C=pk.cible;
    if(pk.dragStarted&&C&&C.apply){
      mepEdit('cote réattribuée',()=>{C.apply(d);});
      try{mepDimPtsRefresh(sh,d);}catch(e){}
      mepStatus('Cote raccrochée'+(mepDimLost(d)?' (un autre bout vise encore un élément disparu).':'.'));
    }else if(pk.dragStarted)mepStatus((C&&C.err)||'Rien n’a changé.');
    mepSideShow();mepRender();
  }
