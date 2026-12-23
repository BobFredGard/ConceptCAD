/* ============ FAO : perçage — trous reconnus sur le modèle ============
   2026-10-15-011 — retour : « l'opération Perçage ne fait rien, pas d'outil ni
   parcours » (elle créait UN trou au centre du brut, sur toute la hauteur, avec la
   fraise T1, et n'affichait rien avant « Tout régénérer »).
   • RECONNAISSANCE (géométrie exacte OCCT, pas le maillage) : un trou = cylindre
     intérieur (face REVERSED) d'axe vertical, couverture ≥ 270° ; on relève X/Y, Ø,
     Z haut/bas, débouchant (classifieur : sous le fond = hors matière) ou borgne,
     angle de pointe (cône coaxial sous le fond), chanfrein / lamage d'entrée (cône
     ou cylindre coaxial plus large au-dessus).
   • SÉLECTION : par GROUPE (même Ø + même hauteur de départ) — cases dans la fiche
     ou clic sur un trou dans la vue. op.holeSel = [{d,z}] ; les trous sont re-résolus
     sur le modèle à chaque reconstruction (op.holes = instantané → clé de cache).
   • PROFONDEUR : plein Ø au fond du trou (défaut : + longueur de pointe), pointe au
     fond, ou cote manuelle ; débouchant : + débouchage (1 mm) ; pointage : Ø de
     chanfrein voulu → profondeur selon l'angle du foret à centrer.
   • ORDRE : plus court chemin (plus proche voisin + 2-opt) ou zigzag.
   • OUTIL : types « Foret », « Foret à pointer » et « Foret à centrer » DIN 333 A
     (2026-10-22-001 : pilote + cône 60°) (angle de pointe, avance par tour
     F = f × S) ; sélectionner un groupe affecte le foret du même Ø de la
     bibliothèque, ou le CRÉE. */
// V0.99.9 : alésoir (kind 'ream') — outil à avance par tour comme un foret, bout plat à
// chanfrein d'entrée 45° (faoReamLead), cycle « Alésage » (CYCLE85 / G85 : entrée ET sortie en avance).
const FAO_DRILL_KINDS={drill:1,spot:1,center:1,ream:1};
function faoToolIsDrill(t){ return !!(t&&FAO_DRILL_KINDS[t.kind]); }
function faoToolAngle(t){ const a=t&&+t.ang; return (isFinite(a)&&a>20&&a<180)?a:(t&&(t.kind==='spot'||t.kind==='chamfer'||t.kind==='ream')?90:118); }
function faoReamLead(t){ const D=(t&&+t.d>0)?+t.d:6; return +Math.max(0.2,Math.min(1,D*0.05)).toFixed(3); } // chanfrein d'entrée (mm)
function faoToolTipLen(t){ if(t&&t.kind==='ream')return faoReamLead(t); const D=(t&&+t.d>0)?+t.d:6; return (D/2)/Math.tan(faoToolAngle(t)*Math.PI/360); }
function faoToolFr(t){
  // Avance par tour (mm/tr) d'un foret : saisie, sinon règle d'atelier (carbure).
  const v=t&&+t.fr; if(isFinite(v)&&v>0)return v;
  const D=(t&&+t.d>0)?+t.d:6;
  if(t&&t.kind==='ream')return Math.round((0.015*D+0.08)*1000)/1000; // alésoir carbure : 0,1 à 0,4 mm/tr
  return t&&(t.kind==='spot'||t.kind==='center')?0.05:Math.round((0.012*D+0.03)*1000)/1000;
}
// Surépaisseur d'alésage sur le Ø (mm) : règle d'atelier, si la fonction n'en donne pas.
function faoReamAllow(D){ return D<=3?0.1:(D<=6?0.2:(D<=12?0.3:(D<=25?0.4:0.5))); }
/* ----- reconnaissance des trous ----- */
let faoHoleCache={shape:null,list:null};
function faoHoleShapes(){
  // 2026-10-16-019 : solides tournés dans le repère du posage actif (trous « verticaux » = selon SON Z)
  let Fr=null;try{Fr=faoFrameCur||faoFrame(faoSetup());}catch(e){}
  return faoHoleShapesW().map(function(s){return (Fr&&!Fr.id)?faoShapeToF(s,Fr):s;});
}
function faoHoleShapesW(){
  const out=[];
  // V0.21.19 : pièce SANS filets modélisés quand il y en a (le taraud fait le filet ;
  // l'avant-trou y est un vrai cylindre au Ø de perçage)
  try{ if(typeof occLive!=='undefined'&&occLive&&occLive.shape)out.push(occLive.shapeFao||occLive.shape); }catch(e){}
  try{
    (typeof bodies!=='undefined'&&bodies?bodies:[]).forEach(function(b){
      if(!b||b.kind!=='import'||b.visible===false||b.ghost)return;
      const e=(typeof importGeom!=='undefined')?importGeom.get(b.ref||b.id):null;
      if(e&&e.brep)out.push(e.brep);
    });
  }catch(e){}
  return out;
}
// V0.33.3 : axe d'une fonction Perçage vu dans le repère où les trous sont détectés (celui de
// l'opération 3+2 ou du posage, comme faoHoleShapes) — sinon un trou de flanc taraudé perdait
// sa fonction (filet, lamage) dès que l'opération le voyait « vertical ».
function faoHoleAxisF(f,sk){
  const A=holeAxis(f,sk);
  let Fr=null;try{Fr=faoFrameCur||faoFrame(faoSetup());}catch(e){}
  if(!Fr||Fr.id)return A;
  const d=faoRotF(Fr,[A.dir.x,A.dir.y,A.dir.z]);
  return {dir:{x:d[0],y:d[1],z:d[2]},pts:A.pts.map(function(p){const q=faoToF(Fr,[p.x,p.y,p.z]);return {id:p.id,x:q[0],y:q[1],z:q[2]};})};
}
function faoHolesDetect(shapes){
  // V0.99.10 : repère d'une opération 3+2 (faoFrameCur) : trous gardés par repère (faoHoleMemo) — une
  // gamme sur 16 orientations relisait la pièce tournée à chaque appel (SIRAP-14-002 : 30 s)
  if(!shapes&&faoFrameCur&&!faoFrameCur.id){
    const k=faoHoleMemoKey();
    if(k&&faoHoleMemo.has(k))return faoHoleMemo.get(k);
    const l=faoHolesDetect0(faoHoleShapes());
    if(k){if(faoHoleMemo.size>=48)faoHoleMemo.clear();faoHoleMemo.set(k,l);}
    return l;
  }
  return faoHolesDetect0(shapes);
}
function faoHolesDetect0(shapes,diff){
  // Liste des trous verticaux (axe ±Z) des solides donnés. Pur OCCT : testable en Node.
  // diff (V0.99.51, faoDrillReplayWk) : tableau — le test « débouchant » n'est pas fait ici, chaque point
  // à classer y est rangé {h, si, z} (h.through reste false) ; l'appelant le fait faire par les workers.
  shapes=shapes||faoHoleShapes();
  if(!shapes.length||typeof occt==='undefined'||!occt)return [];
  if(!diff&&shapes.length===1&&faoHoleCache.shape===shapes[0]&&faoHoleCache.list)return faoHoleCache.list;
  const groups=new Map(), cones=[];
  const T=occt.GeomAbs_SurfaceType, REV=occt.TopAbs_Orientation.TopAbs_REVERSED;
  shapes.forEach(function(sh,si){
    let ex=null;
    try{ ex=new occt.TopExp_Explorer_2(sh,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE); }catch(e){ return; }
    let k=0;
    while(ex.More()){
      let f=null,ad=null;const tmp=[];
      try{
        f=occFaceCur(ex);
        ad=new occt.BRepAdaptor_Surface_2(f,true);
        const ty=ad.GetType();
        if(ty===T.GeomAbs_Cylinder){
          const c=ad.Cylinder(),ax=c.Axis(),L=ax.Location(),Dd=ax.Direction();tmp.push(c,ax,L,Dd);
          // Orientation de face NON fiable (repère direct/indirect selon la construction :
          // une découpe extrudée en −Z donne des trous « FORWARD ») → tri par la matière
          // autour du cylindre, plus bas (faoHoleIsHole).
          // V0.99.13 : orientation ET sens du repère du cylindre ENSEMBLE donnent le côté de la matière,
          // lu sur la face elle-même (repère direct + face FORWARD = normale vers l'extérieur du cylindre
          // = matière dedans, pion ; chaque inversion retourne le sens) → vote « trou » par face (hv).
          if(Math.abs(Dd.Z())>0.9999){
            const r=c.Radius(),u=Math.abs(ad.LastUParameter()-ad.FirstUParameter());
            const za=L.Z()+Dd.Z()*ad.FirstVParameter(),zb=L.Z()+Dd.Z()*ad.LastVParameter();
            const key=L.X().toFixed(2)+'|'+L.Y().toFixed(2)+'|'+r.toFixed(3);
            let g=groups.get(key);
            if(!g){g={x:+L.X().toFixed(3),y:+L.Y().toFixed(3),r:r,rng:[],shape:si};groups.set(key,g);}
            let hv=null;try{const P3=c.Position();tmp.push(P3);hv=(P3.Direct()===(f.Orientation_1()===REV));}catch(e){hv=null;}
            g.rng.push({lo:Math.min(za,zb),hi:Math.max(za,zb),u:u,f:si+':'+k,hv:hv});
          }
        }else if(ty===T.GeomAbs_Cone){
          const c=ad.Cone(),ax=c.Axis(),Dd=ax.Direction();tmp.push(c,ax,Dd);
          if(Math.abs(Dd.Z())>0.9999){
            const A=c.Apex(),za=ad.FirstVParameter(),zb=ad.LastVParameter();tmp.push(A);
            // v = distance le long de la génératrice depuis la base : z = Lz + v·cos(semi)·dz
            const L=ax.Location(),cs=Math.cos(c.SemiAngle());tmp.push(L);
            const z1=L.Z()+Dd.Z()*za*cs,z2=L.Z()+Dd.Z()*zb*cs;
            cones.push({x:A.X(),y:A.Y(),apex:A.Z(),semi:Math.abs(c.SemiAngle()),zLo:Math.min(z1,z2),zHi:Math.max(z1,z2),rev:f.Orientation_1()===REV});
          }
        }
      }catch(e){}
      try{ if(ad)ad.delete(); }catch(e){}
      occDispose(tmp);occFree(f);
      k++;ex.Next();
    }
    try{ ex.delete(); }catch(e){}
  });
  // V0.21.19 : un filet modélisé est un vide construit d'un bloc (src/76,
  // occHoleThreadVoid) : crête et fût sont des faces réglées, sans cylindre analytique.
  // Le trou est alors repris de la fonction Perçage (axe, Ø de crête, profondeur).
  try{
    (doc.features||[]).forEach(function(f){
      if(!f||f.type!=='hole'||f.visible===false||!f.thread||!f.thread.model)return;
      const sk=doc.sketches.find(function(q){return q.id===f.sketchId;});if(!sk)return;
      const th=(typeof isoHoleThread==='function')?isoHoleThread(f.thread.size,f.thread.p,f.thread.clear):null;if(!th)return;
      const A=faoHoleAxisF(f,sk);if(Math.abs(A.dir.z)<0.9999)return;
      const N=holeNorm(f),rb=Math.max((+f.d)/2,th.D1/2+th.c);
      const off=holeEntryOff(N);
      let zEndAll=null;
      A.pts.forEach(function(P){
        let known=false;
        groups.forEach(function(G){if(Math.abs(G.r-rb)<0.03&&Math.hypot(G.x-P.x,G.y-P.y)<0.03)known=true;});
        if(known)return;
        let depth=N.end==='blind'?N.depth:(N.end==='upto'?holePlaneDist(f.uptoPlane,P,A.dir):null);
        let z2;
        if(depth!=null)z2=P.z+A.dir.z*depth;
        else{ // débouchant : jusqu'à la face de la pièce traversée
          if(zEndAll===null){const bb=new occt.Bnd_Box_1();shapes.forEach(function(s){occt.BRepBndLib.Add(s,bb,true);});
            zEndAll=A.dir.z<0?bb.CornerMin().Z():bb.CornerMax().Z();try{bb.delete();}catch(e){}}
          z2=zEndAll;
        }
        const z1=P.z+A.dir.z*off;
        groups.set('filet|'+P.x.toFixed(2)+'|'+P.y.toFixed(2)+'|'+rb.toFixed(3),
          {x:+P.x.toFixed(3),y:+P.y.toFixed(3),r:rb,rng:[{lo:Math.min(z1,z2),hi:Math.max(z1,z2),u:Math.PI*2,f:'filet:'+f.id}],shape:0});
      });
    });
  }catch(e){}
  // Un même axe peut porter PLUSIEURS tronçons (trou qui traverse une cavité) :
  // chaque intervalle Z contigu est un trou à part.
  const segs=new Map();
  groups.forEach(function(G,key){
    // Filet modélisé : la gorge hélicoïdale découpe la paroi cylindrique en bandes
    // étroites. On les recolle en UN tronçon continu (sinon la FAO perd le trou).
    let mod=false;
    try{
      (doc.features||[]).forEach(function(f){
        if(mod||!f||f.type!=='hole'||!f.thread||!f.thread.model)return;
        const sk=doc.sketches.find(function(q){return q.id===f.sketchId;});if(!sk)return;
        const th=(typeof isoHoleThread==='function')?isoHoleThread(f.thread.size,f.thread.p,f.thread.clear):null;if(!th)return;
        const A=faoHoleAxisF(f,sk),rb=Math.max((+f.d)/2,th.D1/2+th.c);
        A.pts.forEach(function(P){if(Math.abs(G.r-rb)<0.03&&Math.hypot(G.x-P.x,G.y-P.y)<0.03)mod=true;});
      });
    }catch(e){}
    if(mod&&G.rng.length>1){
      const R0=G.rng.slice().sort(function(a,b){return a.lo-b.lo;});
      G.rng=[{lo:R0[0].lo,hi:R0[R0.length-1].hi,u:Math.PI*2,f:R0[0].f}];
    }
    const R=G.rng.slice().sort(function(a,b){return a.lo-b.lo;});
    const out=[];
    R.forEach(function(q){const c=out[out.length-1];
      const vt=function(o){if(q.hv===true)o.vy++;else if(q.hv===false)o.vn++;else o.vx++;return o;};
      if(c&&q.lo<=c.zHi+0.01){c.zHi=Math.max(c.zHi,q.hi);c.cov+=q.u;c.faces.push(q.f);vt(c);}
      else out.push(vt({x:G.x,y:G.y,r:G.r,zLo:q.lo,zHi:q.hi,cov:q.u,faces:[q.f],shape:G.shape,modeled:mod,vy:0,vn:0,vx:0}));});
    out.forEach(function(g,i){segs.set(key+'#'+i,g);});
  });
  groups.clear();segs.forEach(function(v,k){groups.set(k,v);});
  const cls=new Map(); // un classificateur par solide, partagé (libéré en fin de détection)
  const clOf=function(i){let c=cls.get(i);if(!c){c=new occt.BRepClass3d_SolidClassifier_2(shapes[i]);cls.set(i,c);}return c;};
  const holes=[];
  groups.forEach(function(g){
    // filet modélisé : couverture/classification perturbées par la gorge → trou d'office
    if(!g.modeled){
      if(g.cov<Math.PI*1.5)return; // < 270° : congé, rainure, demi-lune — pas un trou
      // pion / bossage : matière DEDANS. V0.99.13 : faces du tronçon d'accord (toutes « trou » ou toutes
      // « pion ») → leur vote suffit (même verdict que la classification sur tous les tronçons des pièces
      // d'essai ; SIRAP-14-002 : 1,9 s → 16 ms) ; désaccord ou face illisible → classification de la matière
      // autour (faoHoleIsHole, 16 points sur le solide entier, ~7 ms par trou) comme avant.
      const vote=faoHoleVoteOff?null:(!g.vx&&g.vy&&!g.vn)?true:(!g.vx&&g.vn&&!g.vy)?false:null;
      if(vote===false||(vote===null&&!faoHoleIsHole(shapes[g.shape],g,clOf(g.shape))))return;
    }
    const h={x:g.x,y:g.y,d:+(2*g.r).toFixed(3),ztop:+g.zHi.toFixed(3),zbot:+g.zLo.toFixed(3),
      through:false,tipAng:0,zSurf:+g.zHi.toFixed(3),chD:0,cb:null,faces:g.faces};
    cones.forEach(function(c){
      if(Math.hypot(c.x-g.x,c.y-g.y)>0.01)return;
      if(c.zHi<=g.zLo+0.01&&c.apex<g.zLo)h.tipAng=+(2*c.semi*180/Math.PI).toFixed(1); // pointe de forage
      if(c.zLo>=g.zHi-0.01){ // chanfrein d'entrée
        h.chD=+(2*Math.abs(c.zHi-c.apex)*Math.tan(c.semi)).toFixed(3);h.chA=+(2*c.semi*180/Math.PI).toFixed(1);
        h.zSurf=+Math.max(h.zSurf,c.zHi).toFixed(3);
      }
    });
    holes.push(h);
  });
  // lamage / trou étagé : cylindre coaxial plus large posé sur le haut du trou
  holes.forEach(function(h){
    holes.forEach(function(o){
      if(o===h||Math.hypot(o.x-h.x,o.y-h.y)>0.01||o.d<=h.d+0.01)return;
      if(Math.abs(o.zbot-h.ztop)<0.02){h.cb={d:o.d,depth:+(o.ztop-o.zbot).toFixed(3)};h.zSurf=Math.max(h.zSurf,o.zSurf);o.step=true;}
      // double perçage (V0.31.0) : avant-trou plus large dont la pointe de foret (cône)
      // descend jusqu'au trou — ce cône n'est pas un chanfrein d'entrée du petit trou
      else if(h.chD>0&&Math.abs(o.d-h.chD)<0.05&&Math.abs(o.zbot-h.zSurf)<0.02){
        h.pre={d:o.d,depth:+(o.ztop-o.zbot).toFixed(3)};h.chD=0;h.zSurf=Math.max(h.ztop,o.zSurf);o.step=true;}
    });
  });
  // débouchant : SOUS la pointe éventuelle (le vide du cône n'est pas « sous la
  // pièce »), hors matière. Un cylindre posé sur un trou plus petit (lamage) a un
  // fond plat annulaire : borgne.
  holes.forEach(function(h,i){
    if(h.step){h.through=false;delete h.step;return;}
    const g=Array.from(groups.values()).find(function(q){return Math.abs(q.x-h.x)<1e-6&&Math.abs(q.y-h.y)<1e-6&&Math.abs(2*q.r-h.d)<1e-6;});
    let zTest=h.zbot-0.3;
    cones.forEach(function(c){ if(Math.hypot(c.x-h.x,c.y-h.y)<=0.01&&c.zHi<=h.zbot+0.01&&c.apex<h.zbot)zTest=Math.min(zTest,c.apex-0.3); });
    if(diff){diff.push({h:h,si:g?g.shape:0,z:zTest});return;}
    try{
      const cl=clOf(g?g.shape:0);
      const P=new occt.gp_Pnt_3(h.x,h.y,zTest);
      cl.Perform(P,1e-6);
      h.through=(cl.State()===occt.TopAbs_State.TopAbs_OUT);
      try{P.delete();}catch(e){}
    }catch(e){}
  });
  // Trous créés par la fonction 3D « Perçage » (src/76) : nature reconnue d'office
  // (taraudé M…, lamage, fraisure) — un STEP n'a pas cette information.
  try{
    (doc.features||[]).forEach(function(f){
      if(!f||f.type!=='hole'||f.visible===false)return;
      const sk=doc.sketches.find(function(q){return q.id===f.sketchId;});if(!sk)return;
      const A=faoHoleAxisF(f,sk);if(Math.abs(A.dir.z)<0.9999)return;
      A.pts.forEach(function(P){
        holes.forEach(function(h){
          if(Math.hypot(h.x-P.x,h.y-P.y)>0.02)return;
          // filet modélisé : le noyau est percé au Ø mineur + jeu, pas au Ø de taraud
          let de=+f.d;
          if(f.thread&&f.thread.model){const th=(typeof isoHoleThread==='function')?isoHoleThread(f.thread.size,f.thread.p,f.thread.clear):null;if(th)de=Math.max(+f.d,th.D1+2*th.c);}
          // alésé (V0.24.0) : l'alésage Ø reamD (tolérance ISO) et son perçage Ø d
          const Nr=f.kind==='ream'?holeNorm(f):null,isReam=!!Nr&&Math.abs(h.d-Nr.reamD)<0.02;
          if(Nr)de=Nr.d;
          // double perçage (V0.31.0) : l'avant-trou Ø stD est un perçage à part (foret, pointe)
          const isPre=f.kind==='step'&&Math.abs(h.d-holeNorm(f).stD)<0.02;
          if(Math.abs(h.d-de)>0.02&&!(f.kind==='cbore'&&Math.abs(h.d-(+f.cbD))<0.02)&&!isReam&&!isPre)return;
          h.feat={id:f.id,name:f.name,kind:f.kind||'simple',thread:(!Nr&&!isPre&&f.thread&&f.thread.size)?Object.assign({size:f.thread.size,p:+f.thread.p,len:+f._thLen||+f.thread.len||0},f.thread.lh?{lh:true}:{}):null,
            role:(f.kind==='cbore'&&Math.abs(h.d-(+f.cbD))<0.02)?'lamage':(isReam?'alesage':(isPre?'avant-trou':'trou'))};
          if(f.kind==='csink')h.feat.csA=+f.csA||90;
          if(isReam){h.feat.tol=f.reamTol||'H7';h.feat.reamOff=(+f.reamOff>0)?+f.reamOff:null;}
        });
      });
    });
  }catch(e){}
  holes.sort(function(a,b){return b.ztop-a.ztop||a.d-b.d||a.x-b.x||a.y-b.y;});
  cls.forEach(function(c){try{c.delete();}catch(e){}});
  if(!diff&&shapes.length===1){faoHoleCache={shape:shapes[0],list:holes};}
  return holes;
}
function faoHoleIsHole(sh,g,clShared){
  // Trou = vide juste à l'intérieur du rayon, matière juste à l'extérieur, à mi-hauteur
  // (8 directions ; majorité — un perçage voisin ou une poche peut en manger une).
  // clShared (V0.21.19) : classificateur du solide partagé par tous les trous — sa
  // construction coûte cher sur une pièce aux filets modélisés (centaines de faces).
  let inOut=0,outIn=0;
  const zm=(g.zLo+g.zHi)/2,e=Math.min(0.3,g.r*0.25);
  try{
    const cl=clShared||new occt.BRepClass3d_SolidClassifier_2(sh);
    const st=function(x,y,z){const P=new occt.gp_Pnt_3(x,y,z);cl.Perform(P,1e-6);const r=cl.State();try{P.delete();}catch(e2){}return r;};
    const IN=occt.TopAbs_State.TopAbs_IN,OUT=occt.TopAbs_State.TopAbs_OUT;
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4,c=Math.cos(a),s=Math.sin(a);
      if(st(g.x+(g.r+e)*c,g.y+(g.r+e)*s,zm)===IN)inOut++;
      if(st(g.x+(g.r-e)*c,g.y+(g.r-e)*s,zm)===OUT)outIn++;
    }
    if(!clShared){try{cl.delete();}catch(e2){}}
  }catch(e){return false;}
  return inOut>=5&&outIn>=5;
}
function faoHoleGroups(holes){
  // Groupes « même Ø + même départ (Z haut) » — l'unité de sélection.
  const m=new Map();
  (holes||[]).forEach(function(h){
    const k=h.d.toFixed(2)+'@'+h.ztop.toFixed(2);
    let g=m.get(k);if(!g){g={d:h.d,z:h.ztop,holes:[]};m.set(k,g);}
    g.holes.push(h);
  });
  return Array.from(m.values());
}
function faoHoleInSel(op,h){
  return (op.holeSel||[]).some(function(s){return Math.abs(s.d-h.d)<0.02&&Math.abs(s.z-h.ztop)<0.05;});
}
function faoSetupOfOp(op){
  try{const r=faoRoot();return ((r&&r.setups)||[]).find(function(s){return (s.ops||[]).indexOf(op)>=0;})||null;}catch(e){return null;}
}
function faoHoleThread(h,setup){
  // Filet d'un trou : fonction Perçage (reconnu) sinon choix STEP du posage.
  // V0.33.3 : lh = filet à gauche (fonction Perçage, ou choix « à gauche » du STEP)
  if(h.feat&&h.feat.thread)return Object.assign({size:h.feat.thread.size,p:+h.feat.thread.p,len:+h.feat.thread.len||0,src:'fonction'},h.feat.thread.lh?{lh:true}:{});
  const key=(+h.d).toFixed(2)+'@'+(+h.ztop).toFixed(2);
  const i=setup&&setup.holeInfo&&setup.holeInfo[key];
  if(i&&i.thread&&i.thread.size)return Object.assign({size:i.thread.size,p:+i.thread.p,len:0,src:'STEP'},i.thread.lh?{lh:true}:{});
  return null;
}
function faoHoleReamInfo(h,setup){
  // Alésage d'un trou : {tol, off} (off = surépaisseur sur le Ø voulue par la fonction, ou null).
  if(h.feat&&h.feat.role==='alesage')return {tol:h.feat.tol||'H7',off:h.feat.reamOff||null};
  if(h.feat)return null;
  const key=(+h.d).toFixed(2)+'@'+(+h.ztop).toFixed(2);
  const i=setup&&setup.holeInfo&&setup.holeInfo[key];
  return (i&&i.ream)?{tol:i.ream.tol||'H7',off:null}:null;
}
function faoReamPilot(h,all,ri){
  // Perçage pilote juste sous l'alésage (fonction « + perçage »), assez proche du Ø pour servir de pré-trou.
  const a=(ri&&ri.off>0)?+ri.off:faoReamAllow(h.d);
  return (all||[]).filter(function(q){return q!==h&&q.d<h.d-0.01&&h.d-q.d<=Math.max(1,2*a)+1e-6&&
    Math.hypot(q.x-h.x,q.y-h.y)<0.02&&Math.abs(q.ztop-h.zbot)<0.05;}).sort(function(x,y){return y.d-x.d;})[0]||null;
}
function faoHoleFilt(hf,o){
  // Trous d'un groupe gardés par une opération de la gamme (V0.99.9) ; sans filtre : tous.
  if(!hf)return true;
  const skip=!!(o.pre&&o.through); // petit trou débouchant d'un double perçage : fait par l'autre côté
  if(hf==='plain')return !o.ream&&!skip;
  if(hf==='ream')return !!o.ream;
  if(hf==='csk')return !!o.csk;
  if(hf==='spot')return !o.pre&&!(o.ream&&o.ream.pil);
  return true;
}
function faoWithOpFrame(op,fn){
  // Exécute fn avec les trous vus dans le repère PROPRE de l'opération (onglet Repère, 3+2) :
  // un perçage sur la tranche voit les trous de la tranche « verticaux ». Sans repère propre :
  // celui du posage. fn(Fr) — Fr = repère de l'opération, ou null.
  let Fr=null;try{const s=faoSetupOfOp(op);Fr=s?faoOpFrame(s,op):null;}catch(e){Fr=null;}
  const k=faoFrameCur;faoFrameCur=Fr||null;
  try{return fn(Fr);}finally{faoFrameCur=k;}
}
// V0.33.3 : clé d'un filet (taille, pas, sens) — un M8 et un M8-LH de même Ø et même départ
// sont dans le même groupe de sélection, mais jamais dans le même taraudage (op.thKey).
function faoThreadKey(th){ return th.size+'|'+(+th.p)+(th.lh?'|lh':''); }
// V0.99.13 : true = ancien tri, toujours par classification de la matière (test_fao_trous_vote ; ?sansvote)
let faoHoleVoteOff=(()=>{try{return /[?&]sansvote\b/.test(location.search);}catch(e){return false;}})();
const faoHoleMemo=new Map(); // clé (pièce + imports + repère) → trous reconnus
const faoHoleBrepNo=new WeakMap();let faoHoleBrepSeq=0; // numéro de chaque forme importée vue
function faoHoleMemoKey(Fr){
  // null : pas de mémoire (pièce sans empreinte, repli maillage). Le repère est celui que faoHoleShapes lit.
  try{
    if(!(typeof occLive!=='undefined'&&occLive&&occLive.shape&&occLive.sig))return null;
    let F=null;try{F=faoFrameCur||faoFrame(faoSetup());}catch(e){F=null;}
    const kF=!F?'-':F.id?'id':F.X.join(',')+'|'+F.Y.join(',')+'|'+F.Z.join(',')+'|'+(F.O||[]).join(',');
    let kI='';
    (typeof bodies!=='undefined'&&bodies?bodies:[]).forEach(function(b){
      if(!b||b.kind!=='import'||b.visible===false||b.ghost)return;
      const e=(typeof importGeom!=='undefined')?importGeom.get(b.ref||b.id):null;
      if(e&&e.brep){let n=faoHoleBrepNo.get(e.brep);if(!n){n=++faoHoleBrepSeq;faoHoleBrepNo.set(e.brep,n);}kI+=(b.ref||b.id)+'#'+n+';';} // forme elle-même : un corps dérivé change de forme sans changer de nom
    });
    return occLive.sig+(occLive.shapeFao?'sansfilets':'')+''+kI+''+kF;
  }catch(e){return null;}
}
function faoDrillResolve(op){
  // Re-résout les trous sélectionnés sur le modèle COURANT (suit les modifications).
  // Retourne true si op.holes a changé. Sans modèle exact : instantané conservé.
  if(!op||op.type!=='drill'||op.src!=='model')return false;
  // trous vus dans le repère de l'opération : ceux qu'on y a choisis s'y retrouvent
  // V0.89.3 : même pièce (empreinte du composé), mêmes imports, même repère → trous déjà reconnus : ni copie
  // tournée de la pièce ni relecture de ses faces (Perçages : 28 ms à chaque reconstruction sans changement).
  const all=faoWithOpFrame(op,function(Fr){
    const k=faoHoleMemoKey(Fr);
    if(k&&faoHoleMemo.has(k))return faoHoleMemo.get(k);
    const shapes=faoHoleShapes();const l=shapes.length?faoHolesDetect(shapes):null;
    if(k&&l){if(faoHoleMemo.size>=48)faoHoleMemo.clear();faoHoleMemo.set(k,l);}
    return l;});
  if(!all)return false;
  const setup=faoSetupOfOp(op);
  const nh=all.filter(function(h){return faoHoleInSel(op,h);}).map(function(h){
    const o={x:h.x,y:h.y,d:h.d,ztop:h.ztop,zbot:h.zbot,zSurf:h.zSurf,through:h.through,tipAng:h.tipAng,chD:h.chD};
    const th=faoHoleThread(h,setup);if(th)o.thread=th;
    if(h.feat&&h.feat.role==='lamage')o.cbore=true;
    // V0.99.9 : alésé (fonction Perçage, ou « Alésé » choisi pour un STEP) ; trou fraisé ;
    // petit trou d'un double perçage (avant-trou plus large au-dessus)
    const ri=faoHoleReamInfo(h,setup);
    if(ri){o.ream=ri;const pq=faoReamPilot(h,all,ri);if(pq)ri.pil=true;}
    if(h.feat&&h.feat.kind==='csink'&&h.feat.role==='trou'&&h.chD>0)o.csk=+h.feat.csA||90; // angle de la fraisure
    if(!h.feat){ // STEP : nature donnée dans la fenêtre de la gamme (faoDrillGammeDlg) ou la fiche
      o.step=true; // V1.3.39 : trou d'un STEP (foret 140° quelle que soit la pointe)
      const hi=setup&&setup.holeInfo&&setup.holeInfo[(+h.d).toFixed(2)+'@'+(+h.ztop).toFixed(2)];
      if(hi&&hi.cbore)o.cbore=true;
      if(hi&&hi.csk&&h.chD>0)o.csk=+h.chA||90;
    }
    if(h.pre)o.pre=true;
    return o;}).filter(function(o){ // taraudage de la gamme : seulement les trous de SON filet
    return !op.thKey||(op.cycle!=='tap'&&op.cycle!=='thmill')||(o.thread&&faoThreadKey(o.thread)===op.thKey);})
    .filter(function(o){return faoHoleFilt(op.hf,o);}); // gamme : même groupe (Ø, départ), trous de natures différentes
  const a=JSON.stringify(op.holes||[]),b=JSON.stringify(nh);
  if(a===b)return false;
  op.holes=nh;return true;
}
/* V0.99.51 : trous débouchants testés sur plusieurs cœurs — demande de Fred : « maximiser les CPU », pour
   la timeline. Mesuré sur SIRAP-14-002 : changer la profondeur d'un perçage figeait l'écran ~4,5 s dans
   cette fonction, quelle que soit la fonction touchée — 144 trous, chacun testé « débouchant ? » par un
   point classé dans la matière (~37 ms par point sur une pièce à 188 faces gauches). La lecture des faces
   reste sur la page (quelques ms) ; seuls ces points partent sur les workers (21-vues-plan-calcul), en
   paquets, le solide envoyé en BRep binaire exact. Tant qu'ils calculent, la FAO attend (faoSolidSettled) :
   aucune génération sur une liste de trous périmée. ?mono, pas de worker, peu de points : comme avant. */
let FAO_TROUS_WK_PTS=60;   // points par cœur, au moins (V1.40.1)
let FAO_TROUS_WK_MIN=24;   // points à tester en dessous desquels la page les teste elle-même (démarrage ~1 s)
let faoTrousAttente=0;     // détections en cours sur les workers
let faoTrousN=0;           // numéro de la dernière détection lancée
let faoTrousDernier=null;  // relevé de la dernière : {pts, paquets, ms, ok}
function faoHoleMemoPut(k,l){
  if(!k||!l)return;
  if(faoHoleMemo.size>=48)faoHoleMemo.clear();
  faoHoleMemo.set(k,l);
}
function faoTrousClasserIci(shapes,L){
  // test « débouchant » sur la page : même code que faoHolesDetect0
  const cls=new Map();
  L.forEach(function(d){
    try{
      let c=cls.get(d.si);if(!c){c=new occt.BRepClass3d_SolidClassifier_2(shapes[d.si]);cls.set(d.si,c);}
      const P=new occt.gp_Pnt_3(d.h.x,d.h.y,d.z);
      c.Perform(P,1e-6);
      d.h.through=(c.State()===occt.TopAbs_State.TopAbs_OUT);
      try{P.delete();}catch(e){}
    }catch(e){}
  });
  cls.forEach(function(c){try{c.delete();}catch(e){}});
}
function faoDrillReplayWk(){
  // true : les tests « débouchant » sont partis sur les workers ; faoDrillReplay0 sera rejoué au retour
  if(typeof occCalcWkUsable!=='function'||!occCalcWkUsable())return false;
  const r=faoRoot(),ops=[];
  ((r&&r.setups)||[]).forEach(function(s){((s&&s.ops)||[]).forEach(function(op){if(op&&op.type==='drill'&&op.src==='model')ops.push(op);});});
  if(!ops.length)return false;
  // trous de chaque repère encore inconnu, lus sur la page sans le test « débouchant »
  const travaux=[],vus=new Set();
  ops.forEach(function(op){faoWithOpFrame(op,function(Fr){
    const k=faoHoleMemoKey(Fr);
    if(!k||faoHoleMemo.has(k)||vus.has(k))return;
    vus.add(k);
    const shapes=faoHoleShapes();if(!shapes.length)return;
    const diff=[],holes=faoHolesDetect0(shapes,diff);
    travaux.push({k:k,shapes:shapes,holes:holes,diff:diff});
  });});
  const nPts=travaux.reduce(function(s,t){return s+t.diff.length;},0);
  if(nPts<FAO_TROUS_WK_MIN){ // peu de points : la page les teste tout de suite
    travaux.forEach(function(t){faoTrousClasserIci(t.shapes,t.diff);faoHoleMemoPut(t.k,t.holes);});
    return false;
  }
  // paquets : un par cœur disponible, au plus, et pas moins de 6 points chacun
  // V1.40.1 : au moins FAO_TROUS_WK_PTS points par cœur. Avant : 6, donc 16 cœurs pour 144 points sur une grande pièce —
  // 16 noyaux chargés (4,8 Go) pour 0,3 s de tests. Mesuré, workers à démarrer compris : 2, 4 ou 8 cœurs 0,8 s ; 16 cœurs 1 à 3 s.
  const nW=Math.max(1,Math.min(hlrWkNb(),Math.ceil(nPts/FAO_TROUS_WK_PTS)));
  const paquets=[];
  travaux.forEach(function(t){
    const parSolide=new Map();
    t.diff.forEach(function(d){let a=parSolide.get(d.si);if(!a){a=[];parSolide.set(d.si,a);}a.push(d);});
    parSolide.forEach(function(L,si){
      let brep=null;try{brep=occBinWrite(t.shapes[si]);}catch(e){brep=null;}
      const nb=Math.max(1,Math.round(nW*L.length/nPts)),taille=Math.ceil(L.length/nb);
      for(let i=0;i<L.length;i+=taille)paquets.push({t:t,part:L.slice(i,i+taille),brep:brep});
    });
  });
  const n0=++faoTrousN,sig=occLive&&occLive.sig,t0=performance.now();
  faoTrousAttente++;
  Promise.all(paquets.map(function(p){
    if(!p.brep)return Promise.resolve(null);
    const pts=new Float64Array(3*p.part.length);
    p.part.forEach(function(d,i){pts[3*i]=d.h.x;pts[3*i+1]=d.h.y;pts[3*i+2]=d.z;});
    return occCalcWk({kind:'cls',brep:p.brep,pts:pts},function(m){return m.cls||null;});
  })).then(function(R){
    // pièce changée entre-temps : solides peut-être libérés, résultats sans objet
    const courant=n0===faoTrousN&&typeof occLive!=='undefined'&&occLive&&occLive.sig===sig;
    let ok=true;
    R.forEach(function(st,i){
      const p=paquets[i];
      if(st&&st.length===p.part.length)p.part.forEach(function(d,q){d.h.through=st[q]===1;});
      else{ok=false;if(courant)faoTrousClasserIci(p.t.shapes,p.part);} // worker indisponible : la page
    });
    if(ok||courant)travaux.forEach(function(t){faoHoleMemoPut(t.k,t.holes);});
    faoTrousDernier={pts:nPts,paquets:paquets.length,ms:Math.round(performance.now()-t0),ok:ok,courant:courant};
  }).catch(function(){}).then(function(){
    faoTrousAttente=Math.max(0,faoTrousAttente-1);
    if(n0!==faoTrousN)return; // une reconstruction plus récente a pris le relais
    try{faoDrillReplay0();}catch(e){}
    try{if(typeof faoRegenFlush==='function')faoRegenFlush();}catch(e){}
  });
  return true;
}
try{if(typeof window!=='undefined')window.faoTrousInfo=function(){return {attente:faoTrousAttente,dernier:faoTrousDernier,coeurs:occCalcWkUsable()?hlrWkNb():0};};}catch(e){}
function faoDrillReplay(){
  // Fin de reconstruction : chaque perçage « trous du modèle » suit la pièce.
  try{faoHoleCache={shape:null,list:null};}catch(e){}
  try{if(faoDrillReplayWk())return;}catch(e){}
  faoDrillReplay0();
}
function faoDrillReplay0(){
  try{
    faoHoleCache={shape:null,list:null};
    const r=faoRoot();let ch=false;
    ((r&&r.setups)||[]).forEach(function(s){((s&&s.ops)||[]).forEach(function(op){if(faoDrillResolve(op))ch=true;});});
    if(ch){try{faoChanged();}catch(e){}}
  }catch(e){}
}
/* ----- profondeur, ordre, mouvements ----- */
function faoDrillDepthVal(op,t,zTop){
  // V1.3.36 (Fred, 03/12 : « nous mesurons toujours / à la pointe la hauteur de l'outil […] on veut
  // pouvoir dire, non je veux 20 mm contre 15 sur le modèle CAO ») : profondeur IMPOSÉE, à la POINTE
  // du foret, depuis le dessus du trou. null = vide → automatique. ('valFull' : essai V1.3.33, plein Ø.)
  const v=op?+op.depthVal:NaN;if(!(isFinite(v)&&v>0)||!isFinite(+zTop))return null;
  return +zTop-v-(op.depthMode==='valFull'?faoToolTipLen(t):0);
}
function faoHoleTipZ(h){
  // Z de la pointe DESSINÉE d'un trou borgne (fond plat : le fond).
  return +h.tipAng>0?h.zbot-(h.d/2)/Math.tan(h.tipAng*Math.PI/360):h.zbot;
}
function faoDrillDepthOf(op,t,h){
  // Z de la POINTE de l'outil au fond, pour un trou.
  const L=faoToolTipLen(t),brk=isFinite(+op.brk)?Math.max(0,+op.brk):1;
  const cyc=op.cycle||'drill';
  const mode0=op.depthMode||'full';
  if(cyc==='helix'){
    // fraisage : fond PLAT au fond du trou (lamage) ; débouchant : + débouchage
    if(mode0==='manual'&&isFinite(+op.zbot))return +op.zbot;
    {const zv=faoDrillDepthVal(op,t,h.zSurf);if(zv!=null)return zv;}
    return h.through?(h.zbot-brk):h.zbot;
  }
  if(cyc==='spot'){
    // Ø de pointage : saisi, sinon chanfrein du modèle, sinon Ø NOMINAL + 0,4 pour un
    // trou taraudé (entrée du taraud), sinon Ø du trou + 0,4.
    const T=(h.thread&&typeof isoThread==='function')?isoThread(h.thread.size):null;
    // V0.99.9 : le pointage d'une gamme ne fait pas la fraisure (opération « Fraisure » à part, après le perçage)
    // V1.6.2 (Fred, 05/12 : trous « à usiner avant les chanfreins dont ils ne sont pas à prendre en compte ») :
    // le cône du modèle ne guide que la fraisure d'un trou fraisé ; un chanfrein (fonction Chanfrein, fait par
    // son opération ensuite) est ignoré : pointage normal, Ø du trou + 0,4
    const mch=(h.chD>0&&h.csk&&op.gRole!=='pointage')?h.chD:0;
    const chD=(+op.chD>0)?+op.chD:(mch>0?mch:(T?(T[1]+0.4):(h.d+0.4)));
    if(t&&t.kind==='center'){ // foret à centrer : pilote puis cône 60° (profil réel)
      // tp = [pointe, bout du cône 118°, haut du pilote, haut du cône 60°] : le chanfrein
      // se lit sur le cône 60° ; plus petit que le pilote → le pilote entier entre
      const tp=faoToolTipProfile(t),r1=tp[2][0],lp=tp[2][1],rr=Math.min(chD/2,tp[3][0]);
      return h.zSurf-(lp+Math.max(0,rr-r1)/Math.tan(Math.PI/6));
    }
    const Dt=(t&&+t.d>0)?+t.d:10;
    const r=Math.min(chD,Dt)/2;
    // fraise à chanfreiner : le cône part du méplat de bout (Ø dt), pas d'une pointe
    const rt=(t&&t.kind==='chamfer')?Math.max(0,Math.min(r,isFinite(+t.dt)&&+t.dt>=0?+t.dt/2:0.25)):0;
    return h.zSurf-(r-rt)/Math.tan(faoToolAngle(t)*Math.PI/360);
  }
  if(cyc==='ream'){
    // Alésoir : tout le Ø jusqu'au fond de l'alésage ; débouchant : chanfrein d'entrée sorti + débouchage
    if(mode0==='manual'&&isFinite(+op.zbot))return +op.zbot;
    {const zv=faoDrillDepthVal(op,t,h.zSurf);if(zv!=null)return zv;}
    return h.through?(h.zbot-brk-L):h.zbot;
  }
  if(cyc==='tap'||cyc==='thmill'){ // V1.3.34 : la fraise à fileter s'arrête où s'arrêterait le taraud
    // Taraud : longueur filetée (fonction) ; STEP borgne : profondeur − 2 pas ; débouchant : traverse.
    const th=h.thread||{};const pz=+th.p||(t&&+t.p)||1;
    if(isFinite(+op.tapLen)&&+op.tapLen>0)return h.zSurf-(+op.tapLen);
    if(th.len>0)return h.zSurf-th.len;
    if(h.through)return h.zbot-Math.max(brk,pz);
    return Math.max(h.zbot+2*pz,h.zSurf-Math.max(pz,(h.zSurf-h.zbot)-2*pz));
  }
  // V1.3.36 : profondeur imposée (à la pointe), sinon automatique : la pointe du foret sur la pointe
  // dessinée (fond plat : sur le fond) ; débouchant : le plein Ø sort de « Débouchage » sous la pièce.
  const zv=faoDrillDepthVal(op,t,h.zSurf);if(zv!=null)return zv;
  if(op.depthMode==='manual'&&isFinite(+op.zbot))return +op.zbot; // fichiers d'avant V1.3.36 (Z saisi)
  return h.through?(h.zbot-brk-L):faoHoleTipZ(h);
}
function faoDrillOrder(pts,mode,start){
  // pts : [{x,y,…}] → ordre. 'auto' : plus proche voisin + 2-opt ; 'zigzag' : rangées en Y.
  // V1.3.35 : start = départ choisi par l'utilisateur (fraise glissée dans la vue) — le 1er trou
  // percé est le plus proche ; 'sel' garde l'ordre choisi en tournant la liste
  const P=pts.slice();
  const dS=function(p){return start?Math.hypot(p.x-start.x,p.y-start.y):0;};
  if(mode==='sel'||P.length<2){
    if(!start||P.length<2)return P;
    let bi=0;for(let i=1;i<P.length;i++)if(dS(P[i])<dS(P[bi]))bi=i;
    return P.slice(bi).concat(P.slice(0,bi));
  }
  if(mode==='zigzag'){
    const ys=P.map(function(p){return p.y;}).sort(function(a,b){return a-b;});
    const tol=Math.max(1,(ys[ys.length-1]-ys[0])/50);
    P.sort(function(a,b){return Math.abs(a.y-b.y)>tol?a.y-b.y:a.x-b.x;});
    const rows=[];P.forEach(function(p){const r=rows[rows.length-1];if(r&&Math.abs(r[0].y-p.y)<=tol)r.push(p);else rows.push([p]);});
    // 4 façons de parcourir les rangées (bas/haut, gauche/droite) : celle qui part au plus près
    let best=null;
    [false,true].forEach(function(revR){[false,true].forEach(function(revX){
      const R=revR?rows.slice().reverse():rows;
      const o=R.reduce(function(acc,r,i){const q=r.slice();if((i%2===1)!==revX)q.reverse();return acc.concat(q);},[]);
      if(!best||dS(o[0])<dS(best[0])-1e-9)best=o;
    });});
    return start?best:rows.reduce(function(o,r,i){return o.concat(i%2?r.reverse():r);},[]);
  }
  if(P.length<3&&!start)return P;
  const s=start||{x:P[0].x,y:P[0].y};
  const out=[];let cx=s.x,cy=s.y;const left=P.slice();
  while(left.length){let bi=0,bd=Infinity;for(let i=0;i<left.length;i++){const d=Math.hypot(left[i].x-cx,left[i].y-cy);if(d<bd){bd=d;bi=i;}}
    const p=left.splice(bi,1)[0];out.push(p);cx=p.x;cy=p.y;}
  const D=function(a,b){return Math.hypot(a.x-b.x,a.y-b.y);};
  for(let pass=0;pass<4;pass++){let imp=false;
    for(let i=0;i<out.length-2;i++)for(let j=i+2;j<out.length;j++){
      const a=out[i],b=out[i+1],c=out[j],d2=out[j+1];
      const before=D(a,b)+(d2?D(c,d2):0),after=D(a,c)+(d2?D(b,d2):0);
      if(after<before-1e-9){out.splice(i+1,j-i,...out.slice(i+1,j+1).reverse());imp=true;}
    }
    if(!imp)break;}
  return out;
}
function faoDrillPlan(op,job){
  // Trous à percer dans l'ordre : [{x,y,rfp,zTip,d}] (Z pièce). Modèle ou saisie XY.
  const t=faoToolById(job,op.toolId);
  let list=[];
  if(op.src==='model'){
    list=(op.holes||[]).map(function(h){const o={x:h.x,y:h.y,rfp:h.zSurf,zTip:faoDrillDepthOf(op,t,h),d:h.d};if(h.thread)o.th=h.thread;return o;}); // V1.3.34 : filet (fraise à fileter)
  }else{
    const D=(t&&+t.d>0)?+t.d:10;
    const zv=faoDrillDepthVal(op,t,+op.ztop);
    list=faoLimitDrillPts(op,D).map(function(p){return {x:+p[0],y:+p[1],rfp:+op.ztop,zTip:zv!=null?zv:+op.zbot,d:D};});
  }
  // V0.23.20 : trou dont la pointe descendrait dans un corps FAO -> retiré
  list=faoWallDrillFilter(list,job,(t&&+t.d>0)?+t.d:10);
  // V1.8.22 : départ sur le brut restant (case de la fiche)
  if(faoDrillRestOn(op))list=faoDrillRestApply(op,job,list,(t&&+t.d>0)?+t.d:10);
  // saisie XY historique : ordre saisi (programmes existants inchangés) sauf choix explicite
  return faoDrillOrder(list,op.order||(op.src==='model'?'auto':'sel'),faoOpDepart(op));
}
/* ----- V1.8.22 : DÉPART DES TROUS SUR LE BRUT RESTANT -----
   Demande de Fred (17/12) : « usiner des trous en fonction du brut restant et non de la pièce
   finie […] commencer l'entrée de l'usinage sur le brut restant et la pièce finie » ; choix :
   départ sur le brut restant, fond sur la pièce finie, pour toute la gamme.
   Case « Brut restant (opérations précédentes) » d'une opération de perçage (op.brut='restant') :
   les opérations actives placées avant elle sont rejouées sur la carte du brut restant
   (faoRestMap, 3+2 compris), SAUF les perçages — un pointage ou un pré-trou ne creuse que
   l'intérieur du trou, le taraud, l'alésoir ou le foret suivant doivent quand même partir du
   dessus du trou. Pour chaque trou, le départ (plan R, p.rfp) devient le plus haut point de
   matière sous le disque de l'outil (Ø de l'outil ou du trou, le plus grand) : plus haut que la
   pièce finie si la face n'est pas encore surfacée, plus bas si une poche l'a déjà vidée. Le fond
   (p.zTip) reste celui de la pièce finie ; le débourrage compte depuis ce départ. Trou où il ne
   reste aucune matière au-dessus de la pointe : retiré. */
function faoDrillRestOn(op){ return !!op&&op.type==='drill'&&op.brut==='restant'; }
function faoDrillRestApply(op,job,list,toolD){
  if(!list.length)return list;
  let R=null;
  try{ R=faoRestMap(op,job,toolD,0); }catch(e){ R=null; }
  if(!R||!R.grid){ try{ op.restDiag={err:1}; }catch(e){} return list; }
  // brut = corps (posage, pas en 3+2) : son dessus borne aussi la matière
  let T=null;
  if(!(job&&job.__opJob)){ try{ T=faoStockTop(faoRestBase(job),1); }catch(e){ T=null; } }
  const G=R.grid,p=G.p;
  let up=0,down=0,skip=0;
  const out=[];
  list.forEach(function(q){
    const r=Math.max(toolD,+q.d||0)/2,rr=r+0.71*p;
    const i0=Math.max(0,Math.floor((q.x-rr-G.x0)/p)),i1=Math.min(G.nx-1,Math.floor((q.x+rr-G.x0)/p));
    const j0=Math.max(0,Math.floor((q.y-rr-G.y0)/p)),j1=Math.min(G.ny-1,Math.floor((q.y+rr-G.y0)/p));
    let top=-1/0;
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const cx=G.x0+(i+0.5)*p,cy=G.y0+(j+0.5)*p;
      if((cx-q.x)*(cx-q.x)+(cy-q.y)*(cy-q.y)>rr*rr)continue;
      let z=G.h[j*G.nx+i];
      if(T){ const zt=T.at(cx,cy); if(zt<z)z=zt; }
      if(z>top)top=z;
    }
    if(!(top>q.zTip+0.01)){ skip++; return; }
    const z=+top.toFixed(3);
    if(z>q.rfp+0.005)up++; else if(z<q.rfp-0.005)down++;
    out.push(Object.assign({},q,{rfp:z,rfpFini:q.rfp}));
  });
  try{ op.restDiag={n:R.n,tilt:R.tilt,ms:R.ms,pas:+p.toFixed(3),up:up,down:down,skip:skip,nb:list.length}; }catch(e){}
  return out;
}
function faoDrillRestSet(setup,op,on){
  // « Toute la gamme » : la case suit sur les perçages du posage qui ont un trou en commun
  // (même Ø et même départ, même repère)
  const keys=function(o){ return (o.holeSel||[]).map(function(s){ return (+s.d).toFixed(2)+'@'+(+s.z).toFixed(2); }); };
  const fk=function(o){ return JSON.stringify(o.frame||null); };
  const mine=keys(op);
  (setup.ops||[]).forEach(function(o){
    if(!o||o.type!=='drill')return;
    if(o!==op&&(o.src!=='model'||op.src!=='model'||fk(o)!==fk(op)||!keys(o).some(function(k){ return mine.indexOf(k)>=0; })))return;
    if(on)o.brut='restant'; else{ delete o.brut; delete o.restDiag; }
  });
}
function faoDrillRestRows(setup,op,d){
  const rB=faoRow();
  const cb=document.createElement('input');cb.type='checkbox';cb.checked=faoDrillRestOn(op);
  cb.title='Brut restant : les opérations actives placées avant celle-ci dans le posage (3+2 compris, perçages exceptés) sont rejouées ; '+
    'chaque trou part du dessus de la matière qui reste à cet endroit (plus haut si la face n’est pas encore surfacée, plus bas si une poche l’a déjà vidée). '+
    'Le fond reste celui de la pièce finie. La case suit sur toute la gamme de ces trous. Case vide : départ sur le dessus du trou de la pièce finie.';
  cb.onchange=function(){ faoSnapshot('brut restant'); faoDrillRestSet(setup,op,cb.checked); faoChanged(); try{renderProps();}catch(e){} };
  rB.appendChild(cb);
  rB.appendChild(faoLab('Brut restant (opérations précédentes)'));
  d.appendChild(rB);
  if(!faoDrillRestOn(op))return;
  const di=op.restDiag;
  let n=0;try{ n=faoRestPrevMat(setup,op).length; }catch(e){ n=0; }
  let txt=n?('Départ des trous sur la matière laissée par '+n+' opération'+(n>1?'s':'')+' précédente'+(n>1?'s':'')+(di&&di.tilt?(' (dont '+di.tilt+' en 3+2)'):'')+' ; fond sur la pièce finie.')
    :'Aucune opération de fraisage avant celle-ci : départ sur le dessus du brut du posage, fond sur la pièce finie.';
  if(di&&isFinite(+di.nb)){
    const pa=[];
    if(di.up)pa.push(di.up+' plus haut que la pièce finie');
    if(di.down)pa.push(di.down+' plus bas (matière déjà enlevée)');
    if(di.skip)pa.push(di.skip+' sans matière, non percé'+(di.skip>1?'s':''));
    if(pa.length)txt+=' Trous : '+pa.join(', ')+'.';
  }
  d.appendChild(faoHelp(txt));
}
function faoGenDrillPlan(plan,secuAbs,op){
  // Taraudage : le taraud RESSORT à la MÊME avance qu'il est entré (F = pas × S),
  // seul le sens de rotation s'inverse — jamais en rapide (aperçu + estimation ;
  // le G-code, lui, laisse CYCLE84 / G84 rigide le faire).
  const tap=!!(op&&(op.cycle==='tap'||op.cycle==='ream')); // alésoir : ressort aussi en avance
  const moves=[];
  plan.forEach(function(p){
    const s=Math.max(+secuAbs||0,p.rfp+2);
    const zr=p.rfp+Math.min(2,Math.max(0.5,s-p.rfp));
    moves.push({r:1,x:p.x,y:p.y,z:s});
    moves.push({r:1,x:p.x,y:p.y,z:zr});
    moves.push({r:0,x:p.x,y:p.y,z:p.zTip});
    if(tap)moves.push({r:0,x:p.x,y:p.y,z:zr,tapOut:1});
    moves.push({r:1,x:p.x,y:p.y,z:s});
  });
  return moves;
}
const FAO_DRILL_ANG=140; // V1.3.39 (Fred, 03/12 : « chez nous le défaut est un foret à pointe à 140° »)
function faoHoleTipAngOf(op,d){
  // Angle de pointe dessiné des trous BORGNES de Ø d de l'opération (0 = fond plat ou aucun).
  // V1.3.39 : trous d'un STEP ignorés — foret 140° « même si les pentes des trous sont autres » (Fred).
  const h=(op&&op.holes||[]).find(function(q){return !q.step&&!q.through&&+q.tipAng>0&&Math.abs(+q.d-d)<0.02;});
  return h?Math.round(+h.tipAng):0;
}
function faoDrillDepthNote(op,t){
  // V1.3.36 : profondeur de la pointe (1er trou borgne), auto ou imposée, comparée au modèle.
  if(!t||(op.cycle||'drill')!=='drill'&&op.cycle!=='peck'&&op.cycle!=='chip')return '';
  const h=(op.holes||[]).find(function(q){return !q.through;});if(!h)return '';
  const z=faoDrillDepthOf(op,t,h),zm=faoHoleTipZ(h),L=faoToolTipLen(t),a=faoToolAngle(t);
  const f=function(v){return (+(+v).toFixed(3)).toLocaleString('fr-FR');};
  let s='Ø'+f(h.d)+' borgne : pointe à '+f(h.zSurf-z)+' mm (modèle CAO : '+f(h.zSurf-zm)+' mm)';
  if(Math.abs(z-zm)>0.001)s+=' · ⚠ '+f(Math.abs(z-zm))+' mm '+(z<zm?'plus profond':'moins profond')+' que le modèle';
  else if(+h.tipAng>0&&Math.abs(a-h.tipAng)>0.5)
    s+=' · ⚠ foret à '+f(a)+'°, pointe dessinée à '+f(h.tipAng)+'° : le plein Ø s’arrête '+f(Math.abs((h.d/2)/Math.tan(h.tipAng*Math.PI/360)-L))+' mm '+(L>(h.d/2)/Math.tan(h.tipAng*Math.PI/360)?'plus haut':'plus bas')+' que le dessin';
  return s;
}
/* ----- outil : affectation automatique ----- */
function faoDrillAutoTool(setup,op,d){
  // Foret du bon Ø dans la bibliothèque, sinon création ; foret à centrer pour un pointage.
  if(op.cycle==='helix')return faoHelixTool(setup,op,d);
  if(op.cycle==='thmill')return faoThMillTool(setup,op); // V1.3.34
  if(op.cycle==='spot'&&op.gRole==='fraisure')return faoCskTool(setup,op);
  if(op.cycle==='cskball')return faoCskBallTool(setup,op); // V1.8.25 : fraisure à la fraise boule
  if(op.cycle==='spot'){const r=faoSpotToolCfg(setup,op);if(r!==undefined)return r;}
  const want=(op.cycle==='spot')?'spot':(op.cycle==='tap'?'tap':(op.cycle==='ream'?'ream':'drill'));
  const cur=faoToolById(setup,op.toolId);
  const tools=setup.tools||(setup.tools=[]);
  if(want==='tap'){
    // taraud : taille et pas du filet du 1er trou fileté sélectionné
    const h0=(op.holes||[]).find(function(h){return h.thread;});
    if(!h0){return null;}
    const th=h0.thread,T=isoThread(th.size);
    // même filet ET même sens (taraud à droite / à gauche)
    const same=function(x){return x&&x.kind==='tap'&&x.size===th.size&&Math.abs(+x.p-th.p)<1e-6&&!!x.lh===!!th.lh;};
    if(same(cur))return null;
    let tt=tools.find(same);
    let mk=false;
    if(!tt){const n=tools.reduce(function(m,x){return Math.max(m,+x.num||0);},0)+1;
      tt={id:'T'+n+'_'+Date.now().toString(36),num:n,name:'Taraud '+holeThreadLabel(th),kind:'tap',d:T?T[1]:+d,size:th.size,p:th.p,cornerR:0,flutes:3,vc:12,fz:0.1};
      if(th.lh)tt.lh=true;
      tools.push(tt);mk=true;}
    op.toolId=tt.id;delete op.cut;return {tool:tt,made:mk};
  }
  // pointage : foret à pointer OU foret à centrer de la bibliothèque
  // V1.3.17 : foret d'un trou borgne à pointe = même ANGLE que la pointe dessinée (Fred, 02/12 : trous
  // taraudés dessinés à 140°, foret créé à 118° → plein Ø au fond, mais la pointe 0,8 mm sous le dessin)
  const ta=want==='drill'?(faoHoleTipAngOf(op,d)||FAO_DRILL_ANG):0; // V1.3.39 : sinon 140°
  const fits=function(x){ return want==='spot'?(x.kind==='spot'||x.kind==='center'):(x.kind===want&&Math.abs(+x.d-d)<0.011&&!(ta&&Math.abs(faoToolAngle(x)-ta)>0.5)); };
  if(cur&&fits(cur))return null;
  let t=tools.find(fits);
  let made=false;
  if(!t){
    const n=tools.reduce(function(m,x){return Math.max(m,+x.num||0);},0)+1;
    const h0=(op.holes||[]).find(function(h){return h.ream;});
    t=want==='ream'
      ?{id:'T'+n+'_'+Date.now().toString(36),num:n,name:'Alésoir D'+(+d.toFixed(3))+(h0?' '+h0.ream.tol:''),kind:'ream',d:+d.toFixed(3),cornerR:0,flutes:6,vc:30,fz:0.03,ang:90}
      :want==='spot'
      ?{id:'T'+n+'_'+Date.now().toString(36),num:n,name:'Foret à pointer D10',kind:'spot',d:10,cornerR:0,flutes:2,vc:60,fz:0.03,ang:90}
      :{id:'T'+n+'_'+Date.now().toString(36),num:n,name:'Foret D'+(+d.toFixed(2))+(ta&&ta!==FAO_DRILL_ANG?' '+ta+'°':''),kind:'drill',d:+d.toFixed(3),cornerR:0,flutes:2,vc:80,fz:0.05,ang:ta||FAO_DRILL_ANG};
    tools.push(t);made=true;
  }
  op.toolId=t.id;delete op.cut;
  return {tool:t,made:made};
}
/* ----- V0.99.9 : réglages de la gamme automatique (posage) -----
   pointage : 'auto' (foret à pointer ou à centrer de la bibliothèque, sinon foret à pointer
   D10 créé), 'spot' (foret à pointer), 'center' (foret à centrer), 'none' (sans pointage),
   ou l'id d'un outil de la bibliothèque. finition des alésages : 'ream' (alésoir) ou 'mill'
   (fraise, interpolation hélicoïdale). Réglés AVANT la gamme : fiche du posage ou d'un Perçage. */
function faoDrillCfg(setup){
  const c=(setup&&setup.drillCfg)||{};
  // V1.3.34 : tap — trous taraudés au taraud ('tap') ou à la fraise à fileter ('mill')
  // V1.8.22 : rest — départ des trous de la gamme sur la pièce finie ('fini') ou le brut restant
  return {spot:c.spot||'auto',ream:c.ream==='mill'?'mill':'ream',csk:(c.csk==='chamfer'||c.csk==='ball')?c.csk:'spot',tap:c.tap==='mill'?'mill':'tap',rest:c.rest==='restant'?'restant':'fini'};
}
function faoDrillCfgRows(setup){
  const c=faoDrillCfg(setup);
  const set=function(k,v){setup.drillCfg=Object.assign({},setup.drillCfg||{});setup.drillCfg[k]=v;};
  const opts=faoDrillSpotOpts(setup);
  const r1=faoRow();
  r1.appendChild(faoLab('Pointage'));
  r1.appendChild(faoSel(opts,opts.some(function(o){return o[0]===c.spot;})?c.spot:'auto',function(v){set('spot',v);},
    'Gamme automatique : outil de pointage (ou aucun) — pris pour tous les trous (lisses, taraudés, lamés, fraisés, alésés)'));
  r1.appendChild(faoLab('Finition alésage'));
  r1.appendChild(faoSel([['ream','Alésoir'],['mill','Fraise (hélicoïdal)']],c.ream,function(v){set('ream',v);},
    'Gamme automatique : un trou alésé est pré-percé puis fini à l’alésoir (cycle d’alésage) ou à la fraise (interpolation hélicoïdale)'));
  const r2=faoRow();
  r2.appendChild(faoLab('Fraisure'));
  r2.appendChild(faoSel([['spot','Foret à pointer'],['chamfer','Fraise à chanfreiner'],['ball','Fraise boule (hélice sur le cône)']],c.csk,function(v){set('csk',v);},
    'Gamme automatique : outil des fraisures (même angle que la fraisure, Ø ≥ Ø de fraisure + 1), passé après le perçage'));
  r2.appendChild(faoLab('Taraudage'));
  r2.appendChild(faoSel([['tap','Taraud'],['mill','Fraise à fileter']],c.tap,function(v){set('tap',v);},
    'Gamme automatique : trous taraudés au taraud (cycle de taraudage rigide) ou à la fraise à fileter (hélice, un tour par pas)'));
  const r3=faoRow();
  r3.appendChild(faoLab('Départ des trous'));
  r3.appendChild(faoSel([['fini','Pièce finie'],['restant','Brut restant']],c.rest,function(v){set('rest',v);},
    'Gamme automatique : chaque trou part du dessus du trou sur la pièce finie, ou du dessus de la matière qui reste après les opérations placées avant (face pas encore surfacée, poche déjà vidée). Le fond reste celui de la pièce finie.'));
  const w=document.createElement('div');w.appendChild(r1);w.appendChild(r2);w.appendChild(r3);
  return w;
}
function faoSpotToolCfg(setup,op){
  // Outil de pointage choisi dans les réglages de la gamme ; undefined = règle automatique.
  const c=faoDrillCfg(setup).spot;
  if(c==='auto'||c==='none')return undefined;
  const tools=setup.tools||(setup.tools=[]);
  const cur=faoToolById(setup,op.toolId);
  if(c!=='spot'&&c!=='center'){
    const t=tools.find(function(x){return x.id===c;});
    if(!t)return undefined; // outil retiré de la bibliothèque : règle automatique
    if(cur===t)return null;
    op.toolId=t.id;delete op.cut;return {tool:t,made:false};
  }
  if(cur&&cur.kind===c)return null;
  let t=tools.find(function(x){return x.kind===c;}),made=false;
  if(!t){
    const n=tools.reduce(function(m,x){return Math.max(m,+x.num||0);},0)+1;
    t=c==='spot'?{id:'T'+n+'_'+Date.now().toString(36),num:n,name:'Foret à pointer D10',kind:'spot',d:10,cornerR:0,flutes:2,vc:60,fz:0.03,ang:90}
      :{id:'T'+n+'_'+Date.now().toString(36),num:n,name:'Foret à centrer A2,5',kind:'center',d:2.5,cornerR:0,flutes:2,vc:25,fz:0.03,ang:118};
    tools.push(t);made=true;
  }
  op.toolId=t.id;delete op.cut;return {tool:t,made:made};
}
function faoCskTool(setup,op){
  // Fraisure : foret à pointer de l'ANGLE de la fraisure, de Ø ≥ Ø de fraisure + 1 (sinon elle serait tronquée).
  const hs=(op.holes||[]).filter(function(h){return h.csk;});
  const csD=hs.reduce(function(m,h){return Math.max(m,+h.chD||0);},0),ang=hs.length?+hs[0].csk:90;
  const tools=setup.tools||(setup.tools=[]);
  const kind=faoDrillCfg(setup).csk; // V0.99.9 : foret à pointer ou fraise à chanfreiner
  const ok=function(t){return t&&t.kind===kind&&Math.abs(faoToolAngle(t)-ang)<0.6&&+t.d>=csD+1-1e-6;};
  if(ok(faoToolById(setup,op.toolId)))return null;
  let t=tools.filter(ok).sort(function(a,b){return +a.d-(+b.d);})[0],made=false;
  if(!t){
    const D=[6,8,10,12,16,20,25,32,40].find(function(x){return x>=csD+1;})||Math.ceil(csD+2);
    const n=tools.reduce(function(m,x){return Math.max(m,+x.num||0);},0)+1;
    t=kind==='chamfer'
      ?{id:'T'+n+'_'+Date.now().toString(36),num:n,name:'Fraise à chanfreiner D'+D+' '+ang+'°',kind:'chamfer',d:D,dt:0.5,cornerR:0,flutes:3,vc:120,fz:0.03,ang:ang}
      :{id:'T'+n+'_'+Date.now().toString(36),num:n,name:'Foret à pointer D'+D+' '+ang+'°',kind:'spot',d:D,cornerR:0,flutes:2,vc:60,fz:0.03,ang:ang};
    tools.push(t);made=true;
  }
  op.toolId=t.id;delete op.cut;return {tool:t,made:made};
}
/* ----- V1.8.25 : FRAISURE À LA FRAISE BOULE (Fred, 17/12 : « faire les fraisures avec une fraise boule,
   donc en m'appuyant sur les surfaces, et en partant d'en bas » ; choix : hélice continue, pas réglé par
   la hauteur de crête, fraisures seulement) -----
   Cycle 'cskball' (gamme : réglage « Fraisure : Fraise boule »). Par trou : descente au centre du trou
   (déjà percé, dans le vide), approche jusqu'au bas du cône, un tour au bas de la fraisure, hélice qui
   remonte en restant tangente au cône (montée par tour = largeur de passe donnée par la crête, le long du
   cône), un tour en haut, recul de 0,5 mm perpendiculaire au cône, remontée. Boule tangente au cône au
   point de contact : centre à ρ du cône sur sa normale côté vide ; Z programmé = bout de la boule. En
   avalant (G3, broche M3). Les tours sont en arcs ; l'hélice, dont le rayon grandit, en petites droites
   (écart de corde ≤ 2 µm). */
const FAO_CSKB_CRETE=0.005;
function faoCskBallCrete(op){ const v=op?+op.crete:NaN; return isFinite(v)&&v>0?Math.min(0.5,v):FAO_CSKB_CRETE; }
function faoCskBallGeom(h,rho,crete){
  // Géométrie d'une fraisure pour une boule de rayon rho : null si impossible (raison dans .err).
  const r=+h.d/2,Rt=+h.chD/2,ang=+h.csk||+h.chA||90,a=ang*Math.PI/360;
  if(!(Rt>r+1e-3)||!(a>0.05&&a<1.52)||!(rho>0))return {err:'pas de fraisure'};
  const zTop=+h.zSurf,zb=zTop-(Rt-r)/Math.tan(a),L=(Rt-r)/Math.sin(a);
  const ca=Math.cos(a),sa=Math.sin(a);
  if(!(r-rho*ca>0.01))return {err:'boule trop grosse pour le trou'};
  const tip0=zb+rho*sa-rho;
  if(!h.through&&isFinite(+h.zbot)&&tip0<+h.zbot-1e-3)return {err:'trou trop peu profond pour la boule'};
  const c=Math.min(crete,rho*0.5),s=Math.min(2*Math.sqrt(c*(2*rho-c)),rho);
  const n=Math.max(1,Math.ceil(L/s-1e-9));
  const at=function(u){return {R:r+u*sa-rho*ca,z:zb+u*ca+rho*sa-rho};}; // centre (rayon) et bout de la boule
  return {r:r,Rt:Rt,ang:ang,a:a,zb:zb,L:L,step:L/n,turns:n,rise:L/n*ca,at:at,ca:ca,sa:sa};
}
function faoCskBallPlan(op,job){
  const list=(op.holes||[]).filter(function(h){return h.csk&&+h.chD>+h.d;}).map(function(h){
    return {x:h.x,y:h.y,rfp:h.zSurf,zSurf:h.zSurf,d:h.d,chD:h.chD,csk:h.csk,chA:h.chA,zbot:h.zbot,through:h.through};});
  return faoDrillOrder(list,op.order||'auto',faoOpDepart(op));
}
function faoGenCskBallPlan(plan,toolD,op,secuAbs){
  const moves=[],rho=toolD/2,crete=faoCskBallCrete(op),TOL=0.002;
  const circle=function(p,R,z){ // tour complet à Z constant depuis l'angle 0, en quarts d'arc
    for(let q=1;q<=4;q++){const a1=q*Math.PI/2,a0=(q-1)*Math.PI/2;
      moves.push({r:0,x:p.x+R*Math.cos(a1),y:p.y+R*Math.sin(a1),z:z,arc:{i:-R*Math.cos(a0),j:-R*Math.sin(a0),cw:false}});}
  };
  plan.forEach(function(p){
    const G=faoCskBallGeom(p,rho,crete);if(!G||G.err)return;
    const s=Math.max(+secuAbs||0,p.rfp+2),A=G.at(0),B=G.at(G.L);
    moves.push({r:1,x:p.x,y:p.y,z:s});
    moves.push({r:1,x:p.x,y:p.y,z:p.rfp+1});
    moves.push({r:0,ent:1,x:p.x,y:p.y,z:A.z});      // descente dans le trou percé
    moves.push({r:0,x:p.x+A.R,y:p.y,z:A.z});        // approche jusqu'au bas du cône
    circle(p,A.R,A.z);                               // tour au bas de la fraisure
    const dth=Math.min(Math.PI/18,2*Math.acos(Math.max(-1,1-TOL/Math.max(B.R,0.01))));
    const N=Math.ceil(G.turns*2*Math.PI/dth);
    for(let k=1;k<=N;k++){const th=G.turns*2*Math.PI*k/N,Q=G.at(G.L*k/N);
      moves.push({r:0,x:p.x+Q.R*Math.cos(th),y:p.y+Q.R*Math.sin(th),z:Q.z});}
    circle(p,B.R,B.z);                               // tour en haut de la fraisure
    const e=0.5;moves.push({r:0,x:p.x+B.R-e*G.ca,y:p.y,z:B.z+e*G.sa}); // recul perpendiculaire au cône
    moves.push({r:1,x:p.x+B.R-e*G.ca,y:p.y,z:s});
  });
  return moves;
}
function faoCskBallTool(setup,op){
  // Plus grande fraise boule de la bibliothèque entre 30 et 85 % du Ø du plus petit trou, sinon création (≤ 70 %).
  const hs=(op.holes||[]).filter(function(h){return h.csk;});
  const dmin=hs.length?hs.reduce(function(m,h){return Math.min(m,+h.d);},Infinity):((op.holes||[])[0]?+op.holes[0].d:6);
  const tools=setup.tools||(setup.tools=[]);
  const ok=function(t){return t&&t.kind==='ball'&&+t.d>=0.3*dmin&&+t.d<=0.85*dmin;};
  if(ok(faoToolById(setup,op.toolId)))return null;
  let t=tools.filter(ok).sort(function(a,b){return +b.d-(+a.d);})[0],made=false;
  if(!t){
    const D=FAO_MILL_STD.filter(function(x){return x<=0.7*dmin;}).pop()||Math.max(0.5,+(0.6*dmin).toFixed(1));
    const n=tools.reduce(function(m,x){return Math.max(m,+x.num||0);},0)+1;
    t={id:'T'+n+'_'+Date.now().toString(36),num:n,name:'Fraise boule D'+D,kind:'ball',d:D,cornerR:D/2,flutes:2,vc:150,fz:0.03};
    tools.push(t);made=true;
  }
  op.toolId=t.id;delete op.cut;return {tool:t,made:made};
}
/* ----- sélection dans la vue ----- */
let faoHolePick=null; // {setupId,opId}
function faoHolePickStart(setupId,opId){
  faoHolePick={setupId:setupId,opId:opId};
  faoHoleMarks();
  try{renderer.domElement.style.cursor='crosshair';}catch(e){}
  try{faceEl.textContent='Perçage : cliquez un trou dans la vue — tous les trous de même Ø et même départ sont pris (re-clic = retirer). Échap pour finir.';}catch(e){}
}
function faoHolePickExit(){
  faoHolePick=null;
  try{const o=faoGet3D('faoHoleMarks');if(o)faoDel3D(o);}catch(e){}
  try{renderer.domElement.style.cursor='default';}catch(e){}
  try{faoRefreshFaoUI();}catch(e){}
}
function faoHolePickAt(e){
  // Clic : trou dont l'axe passe au plus près du point d'impact (≤ Ø/2 + 0,5 mm).
  if(!faoHolePick)return false;
  const setup=faoSetup(faoHolePick.setupId),op=(setup.ops||[]).find(function(o){return o.id===faoHolePick.opId;});
  if(!op){faoHolePickExit();return false;}
  const h0=pick(e);if(!h0)return false;
  const Fr=faoOpFrameOf(setup.id,op.id),hq=Fr.id?[h0.point.x,h0.point.y,h0.point.z]:faoToF(Fr,[h0.point.x,h0.point.y,h0.point.z]);
  const h={point:{x:hq[0],y:hq[1],z:hq[2]}}; // point cliqué en repère de l'opération (sinon du posage)
  const kF=faoFrameCur;faoFrameCur=Fr.id?null:Fr;let holes=[];
  try{holes=faoHolesDetect();}finally{faoFrameCur=kF;}
  let best=null,bd=Infinity;
  holes.forEach(function(H){
    if(h.point.z>H.zSurf+0.5||h.point.z<H.zbot-0.5)return;
    const d=Math.hypot(h.point.x-H.x,h.point.y-H.y);
    if(d<=Math.max(H.d,H.chD||0)/2+0.5&&d<bd){bd=d;best=H;} // V0.99.9 : clic sur le cône d’une fraisure ou d’un chanfrein compris
  });
  if(!best){try{faceEl.textContent='Perçage : ce n’est pas un trou vertical reconnu.';}catch(e){}return true;}
  faoHoleToggle(setup,op,best.d,best.ztop);
  faoHoleMarks();
  return true;
}
function faoDrillInherit(from,to){
  // Opération de perçage née d'une autre (nouveau Ø, gamme) : même repère 3+2 et mêmes
  // hauteurs — les trous choisis l'ont été dans CE repère.
  if(from&&from.frame)to.frame=JSON.parse(JSON.stringify(from.frame));
  ['z','ztop','zbot'].forEach(function(k){if(from&&from[k]!==undefined)to[k]=from[k];});
  return to;
}
function faoHoleToggle(setup,op,d,z){
  faoSnapshot('sélection de trous');
  // UN diamètre par opération de perçage (un foret) : ajouter un autre Ø crée une
  // NOUVELLE opération avec son foret — sinon les trous déjà pris seraient percés au
  // nouveau Ø. Le pointage (foret à centrer) accepte tous les Ø.
  const cyc=op.cycle||'drill';
  const other=(op.holeSel||[]).some(function(s){return Math.abs(s.d-d)>=0.02;});
  const already=(op.holeSel||[]).some(function(s){return Math.abs(s.d-d)<0.02&&Math.abs(s.z-z)<0.05;});
  if(cyc!=='spot'&&other&&!already){
    const no=faoOpDefaults('drill');
    ['cycle','depthMode','depthVal','brk','order','peck','dwell'].forEach(function(k){if(op[k]!==undefined)no[k]=op[k];});
    faoDrillInherit(op,no);
    no.holeSel=[{d:+(+d).toFixed(3),z:+(+z).toFixed(3)}];
    const idx=(setup.ops||[]).indexOf(op);
    setup.ops.splice(idx<0?setup.ops.length:idx+1,0,no);
    faoDrillResolve(no);
    const r=faoDrillAutoTool(setup,no,d);
    faoChanged();
    try{faceEl.textContent='Perçage : Ø'+(+(+d).toFixed(2))+' ≠ Ø de cette opération → nouvelle opération Perçage ('+(no.holes||[]).length+' trou(s), T'+faoToolById(setup,no.toolId).num+' '+faoToolById(setup,no.toolId).name+(r&&r.made?' créé':'')+').';}catch(e){}
    return no;
  }
  op.src='model';
  op.holeSel=op.holeSel||[];
  const i=op.holeSel.findIndex(function(s){return Math.abs(s.d-d)<0.02&&Math.abs(s.z-z)<0.05;});
  if(i>=0)op.holeSel.splice(i,1);else op.holeSel.push({d:+(+d).toFixed(3),z:+(+z).toFixed(3)});
  faoDrillResolve(op);
  let msg='Perçage : '+(op.holes||[]).length+' trou(s) sélectionné(s).';
  if(i<0){const r=faoDrillAutoTool(setup,op,d);if(r)msg+=r.made?(' Outil créé : T'+r.tool.num+' '+r.tool.name+' (bibliothèque).'):(' Outil : T'+r.tool.num+' '+r.tool.name+'.');}
  faoChanged();
  try{faceEl.textContent=msg;}catch(e){}
  return op;
}
function faoHoleMarks(){
  // Anneaux sur les trous reconnus : gris = disponibles, orange = sélectionnés.
  try{
    const old=faoGet3D('faoHoleMarks');if(old)faoDel3D(old);
    if(!faoHolePick)return;
    const setup=faoSetup(faoHolePick.setupId),op=(setup.ops||[]).find(function(o){return o.id===faoHolePick.opId;});
    const grp=new THREE.Group();grp.name='faoHoleMarks';
    const segOf=function(H,r){const a=[];const N=40;for(let k=0;k<N;k++){const t0=k/N*Math.PI*2,t1=(k+1)/N*Math.PI*2;
      a.push(H.x+r*Math.cos(t0),H.y+r*Math.sin(t0),H.zSurf+0.05,H.x+r*Math.cos(t1),H.y+r*Math.sin(t1),H.zSurf+0.05);}return a;};
    const on=[],off=[];
    // trous du repère de l'opération ; anneaux ramenés dans le repère du posage pour le dessin
    faoWithOpFrame(op,function(Fr){
      faoHolesDetect().forEach(function(H){
        let s=segOf(H,H.d/2+0.6);
        if(Fr){const o=[];for(let i=0;i<s.length;i+=3){const w=faoPtOpToPos(Fr,[s[i],s[i+1],s[i+2]]);o.push(w[0],w[1],w[2]);}s=o;}
        (op&&faoHoleInSel(op,H)?on:off).push.apply(op&&faoHoleInSel(op,H)?on:off,s);});
    });
    if(off.length)grp.add(faoThickSegs(off,0x8e8e93,1,2));
    if(on.length)grp.add(faoThickSegs(on,0xff9f0a,1,3));
    faoAdd3D(grp);
  }catch(e){}
}
/* ----- V1.3.47 (Fred, 03/12 : « montrer la résultante de l'outil en rouge transparent quand on
   sélectionne une opération de perçage ») : volume enlevé par l'outil à chaque trou, du dessus du
   trou (plan R) jusqu'à la profondeur finale — corps + pointe réelle (foret, pointage, centrer,
   alésoir) ; taraud : cylindre du Ø ; hélice : Ø du trou, fond plat ; fraise à fileter : Ø nominal.
   Calcul léger (plan des trous, pas de parcours) ; redessiné seulement si quelque chose change. */
const FAO_DRILL_VOL_COL=0xff3b30, FAO_DRILL_VOL_A=0.35;
let faoDrillVolSig=null,faoDrillVolErr=null; // dernière erreur (diagnostic, jamais affichée)
function faoDrillVolProfile(op,t,p){
  // Profil [[ρ, h]] depuis le bas (h = 0 au point le plus bas) ; null = rien à montrer.
  const cyc=op.cycle||'drill';
  if(cyc==='cskball')return null; // V1.8.25 : fraisure à la boule — parcours seul
  if(cyc==='helix'){
    const R=p.d/2+(typeof faoDCorVal==='function'?faoDCorVal(op.coteCor)/2:0);
    const D=(t&&+t.d>0)?+t.d:0;
    if(!(R>0)||(D>0&&!((p.d-D)/2>0.02)))return null;
    return [[0,0],[R,0]];
  }
  if(cyc==='thmill'){
    const g=(p.th&&typeof faoThGeom==='function')?faoThGeom(p.th):null;
    if(!g||g.cone||!(g.D>0))return null;
    return [[0,0],[g.D/2,0]];
  }
  const tp=faoToolTipProfile(t);
  if(tp&&tp.length>1)return tp.map(function(q){return [q[0],q[1]];});
  const D=(t&&+t.d>0)?+t.d:(+p.d>0?+p.d:6);
  return [[0,0],[D/2,0]];
}
function faoDrillVolClear(){
  faoDrillVolSig=null;
  try{const g=faoGet3D('faoDrillVol');if(!g)return;faoDel3D(g);
    g.traverse(function(o){if(o.geometry&&o.geometry.dispose)o.geometry.dispose();if(o.material&&o.material.dispose)o.material.dispose();});}catch(e){}
}
function faoDrillVolOp(){
  // Opération de perçage sélectionnée (fraisage) → {setup, op}, sinon null.
  const s=(typeof sel!=='undefined')?sel:null;
  if(!s||s.kind!=='faoOp')return null;
  const r=faoRoot();
  const setup=(r.setups||[]).filter(function(x){return x.id===(s.setup||r.activeSetupId);})[0]||null;
  const op=setup?(setup.ops||[]).filter(function(o){return o.id===s.id;})[0]||null:null;
  if(!op||op.type!=='drill'||setup.proc==='tour')return null;
  return {setup:setup,op:op};
}
function faoDrillVolItems(setup,op){
  // Volumes à dessiner (repère de l'opération) : [{x, y, z (bas), H, pts:[[ρ, h]…] fermé sur l'axe}].
  const t=faoToolById(setup,op.toolId);
  let plan=[];
  try{ plan=faoWithOpFrame(op,function(){return faoDrillPlan(op,faoOpView(setup,op));})||[]; }catch(e){ plan=[]; }
  const items=[];
  plan.forEach(function(p){
    const H=+p.rfp-(+p.zTip);
    if(!(isFinite(H)&&H>1e-4)||!isFinite(+p.x)||!isFinite(+p.y))return;
    const pr=faoDrillVolProfile(op,t,p);
    if(!pr)return;
    // profil tronqué à la hauteur H, fermé en haut (couvercle au dessus du trou)
    const pts=[];let last=null;
    for(let i=0;i<pr.length;i++){
      const q=pr[i];
      if(q[1]<=H){pts.push([q[0],q[1]]);last=q;continue;}
      if(last&&q[1]>last[1]){const u=(H-last[1])/(q[1]-last[1]);pts.push([last[0]+(q[0]-last[0])*u,H]);}
      break;
    }
    const top=pts[pts.length-1];
    if(top[1]<H-1e-9)pts.push([top[0],H]);
    pts.push([0,H]);
    const u=[];pts.forEach(function(q,i){if(i&&Math.abs(q[0]-pts[i-1][0])<1e-9&&Math.abs(q[1]-pts[i-1][1])<1e-9)return;u.push([Math.max(0,q[0]),q[1]]);});
    if(u.length>=3)items.push({x:+p.x,y:+p.y,z:+p.zTip,H:H,pts:u});
  });
  return items;
}
function faoDrillVolSync(){
  // Appelé à chaque sélection / changement : montre le volume du perçage sélectionné, sinon rien.
  try{
    if(typeof THREE==='undefined'||typeof scene==='undefined'||!scene)return;
    const so=faoDrillVolOp();
    if(!so){ if(faoDrillVolSig!==null||faoGet3D('faoDrillVol'))faoDrillVolClear(); return; }
    const items=faoDrillVolItems(so.setup,so.op);
    const M=faoOpMatrix(so.setup,so.op);
    const sig=JSON.stringify([so.op.id,items,M?M.elements:null]);
    if(sig===faoDrillVolSig&&faoGet3D('faoDrillVol'))return;
    faoDrillVolClear();
    if(!items.length)return;
    faoDrillVolSig=sig;
    const grp=new THREE.Group();grp.name='faoDrillVol';
    if(M){grp.matrixAutoUpdate=false;grp.matrix.copy(M);}
    const mat=new THREE.MeshPhongMaterial({color:FAO_DRILL_VOL_COL,transparent:true,opacity:FAO_DRILL_VOL_A,
      depthWrite:false,side:THREE.DoubleSide,shininess:20});
    // 2e passage, plus pâle, vu À TRAVERS la pièce : toute la profondeur de l'outil se lit
    const matX=new THREE.MeshBasicMaterial({color:FAO_DRILL_VOL_COL,transparent:true,opacity:FAO_DRILL_VOL_A*0.45,
      depthWrite:false,depthTest:false,side:THREE.FrontSide});
    const geos=new Map(); // même profil, même hauteur → une seule géométrie
    items.forEach(function(it){
      const k=it.pts.map(function(q){return q[0].toFixed(4)+','+q[1].toFixed(4);}).join(';');
      let g=geos.get(k);
      if(!g){g=new THREE.LatheGeometry(it.pts.map(function(q){return new THREE.Vector2(q[0],q[1]);}),48);g.rotateX(Math.PI/2);geos.set(k,g);} // axe Y → Z
      const m=new THREE.Mesh(g,mat);
      m.position.set(it.x,it.y,it.z);m.renderOrder=6;m.raycast=function(){};
      const mx=new THREE.Mesh(g,matX);
      mx.position.set(it.x,it.y,it.z);mx.renderOrder=7;mx.raycast=function(){};
      grp.add(m);grp.add(mx);
    });
    faoAdd3D(grp);
    try{ if(typeof viewWake==='function')viewWake(); }catch(e){}
  }catch(e){ faoDrillVolErr=e; }
}
/* ----- fiche : sections Trous + Cycle ----- */
function faoDrillSections(setup,op,d){
  const t=faoToolById(setup,op.toolId);
  // ── cycle (Réglages)
  const rc=faoRow();
  rc.appendChild(faoLab('Cycle'));
  rc.appendChild(faoSel([['spot','Pointage (centrage)'],['drill','Perçage simple'],['peck','Débourrage (dégagement total)'],['chip','Brise-copeaux'],['tap','Taraudage'],['thmill','Filetage à la fraise'],['ream','Alésage (alésoir)'],['helix','Fraisage hélicoïdal (lamage, alésage)'],['cskball','Fraisure à la fraise boule']],op.cycle||'drill',
    function(v){op.cycle=v; if(op.src==='model'&&(op.holes||[]).length){faoDrillAutoTool(setup,op,op.holes[0].d);} },
    'Pointage : G81/CYCLE81 à faible profondeur · Simple : G81 (G82 si temporisation) · Débourrage : G83/CYCLE83 remontée complète · Brise-copeaux : petit recul à chaque passe · Alésage : G85/CYCLE85, entrée et sortie en avance'));
  if(op.cycle==='peck'||op.cycle==='chip'){
    rc.appendChild(faoLab('Q'));
    rc.appendChild(faoNumFx(op,'peck',(+op.peck)||Math.max(1,+(((+t.d)||6)*1).toFixed(1)),function(v){op.peck=Math.max(0.1,v);},48,0.5,'Profondeur de chaque passe (mm)'));
  }
  rc.appendChild(faoLab('Tempo'));
  rc.appendChild(faoNumFx(op,'dwell',(+op.dwell)||0,function(v){op.dwell=Math.max(0,v);},44,0.1,'Temporisation au fond (s) — 0 = aucune'));
  d.appendChild(rc);
  const rd=faoRow();
  if(op.cycle==='helix'){
    // V0.99.96 : Ø de calcul (correction de Ø de l'outil et de l'opération comprise)
    const tH=faoToolById(setup,op.toolId),dT=(typeof faoOpToolD==='function')?faoOpToolD(op,tH):((+tH.d>0)?+tH.d:6);
    rd.appendChild(faoLab('Pas d’hélice'));
    rd.appendChild(faoNumFx(op,'helixP',(+op.helixP>0)?+op.helixP:+faoPasTourAuto(dT).toFixed(2),function(v){if(isFinite(v)&&v>0)op.helixP=v;else delete op.helixP;},48,0.1,
      'Descente par tour (mm). Valeur proposée : 10 % du Ø de la fraise, 0,5 mm au moins ; changez-la à volonté (vide ou 0 = revenir à la valeur proposée).'));
    // V0.99.96 : « Parois » — matière laissée sur la paroi pour la finition de l'alésage
    rd.appendChild(faoLab('Parois'));
    rd.appendChild(faoNumFx(op,'radial',faoHelixWall(op),function(v){op.radial=Math.max(0,v);},44,0.05,
      'Matière laissée sur la paroi du trou (mm, au rayon) pour la finition : alésoir, outil à aléser ou passe de finition. 0 = trou fraisé à la cote.'));
    // V1.3.18 : passe de finition et correcteur d'outil (demande de Fred, 02/12)
    rd.appendChild(faoLab('Finition'));
    rd.appendChild(faoNumFx(op,'helixFin',faoHelixFin(op),function(v){if(isFinite(v)&&v>0)op.helixFin=v;else delete op.helixFin;},44,0.05,
      'Passe de finition : matière (mm, au rayon) laissée par l’ébauche puis enlevée par une dernière hélice, avec entrée et sortie tangentes. 0 = pas de passe de finition.'));
    rd.appendChild(faoLab('Correcteur'));
    rd.appendChild(faoSel([['off','Aucun'],['wear','Usure (G41)'],['control','Machine (G41)']],faoHelixComp(op),
      function(v){if(v==='wear'||v==='control')op.helixComp=v;else delete op.helixComp;},
      'Correcteur d’outil de la dernière hélice (finition) — Aucun : centre de la fraise programmé, sans G41 · Usure : G41, trajectoire au centre de la fraise, la CN ne corrige que l’usure (rayon de la table = écart, 0 au départ) · Machine : G41, trajectoire au Ø du trou, la CN décale du rayon de la table d’outils. Entrée G41 et sortie G40 dans le trou, en ligne droite puis arc tangent.'));
    // V1.3.20 : correction de Ø de l'opération (même valeur que l'onglet Outil) juste à côté du
    // Correcteur (Fred, 02/12 : « on ne veut pas utiliser le correcteur de la machine, mais l'ajouter à
    // l'opération qui verra la fraise plus grande ou plus petite »)
    if(faoToolDCorOk(tH)){
      rd.appendChild(faoLab('Correction Ø'));
      rd.appendChild(faoNumFx(op,'dCor',faoDCorVal(op.dCor),function(v){const c=faoDCorVal(v);if(c)op.dCor=c;else delete op.dCor;},60,0.005,
        'Correction du Ø de la fraise pour CETTE opération (mm, + ou −), sans toucher au correcteur de la machine. + : la fraise est vue plus grosse, l’alésage sort plus petit ; − : vue plus petite, l’alésage sort plus grand. Même valeur que « Correction Ø » de l’onglet Outil, ajoutée à celle de la fiche de l’outil.'));
    }
    const h0=(op.holes||[])[0],wall=faoHelixWall(op);
    const nt=document.createElement('span');nt.className='fao-meta';
    if(h0){const Rr=(h0.d-dT)/2-wall;nt.textContent=Rr>0.02?('fraise Ø'+(+dT.toFixed(4))+' dans Ø'+(+h0.d.toFixed(2))+(wall>0?' · laisse '+(+wall.toFixed(3))+' à la paroi (fraisé à Ø'+(+(h0.d-2*wall).toFixed(3))+')':'')+' · rayon de trajectoire '+Rr.toFixed(3)+(Rr>dT/2*0.9?' · plusieurs anneaux':'')+' · pas '+faoHelixPitch(op,Rr,dT).toFixed(2)+(faoHelixFin(op)>0?' · finition '+(+faoHelixFin(op).toFixed(3))+' au rayon':'')+(faoHelixComp(op)!=='off'?' · '+(faoHelixComp(op)==='control'?'G41 au Ø du trou (rayon dans la table)':'G41 usure (centre de la fraise)'):'')):('⚠ fraise Ø'+(+dT.toFixed(4))+' trop grosse pour Ø'+(+h0.d.toFixed(2))+(wall>0?' avec '+(+wall.toFixed(3))+' laissé à la paroi':''));}
    rd.appendChild(nt);
  }else if(op.cycle==='thmill'){
    faoThMillRows_ui(setup,op,rd,d);
  }else if(op.cycle==='tap'){
    rd.appendChild(faoLab('Longueur filetée'));
    rd.appendChild(faoNumFx(op,'tapLen',(+op.tapLen)||0,function(v){op.tapLen=Math.max(0,v);},52,0.5,'Longueur taraudée depuis le dessus (mm) — 0 = longueur de la fonction Perçage, sinon profondeur du trou − 2 pas'));
    const th0=(op.holes||[]).find(function(h){return h.thread;});
    const tt=faoToolById(setup,op.toolId);
    const nt=document.createElement('span');nt.className='fao-meta';
    nt.textContent=th0?('filet '+holeThreadLabel(th0.thread)+' · F = pas × S'):'⚠ aucun trou fileté sélectionné (fonction Perçage taraudée, ou « Taraudé M… » choisi dans la liste)';
    rd.appendChild(nt);
    if(th0&&tt.kind==='tap'&&(tt.size!==th0.thread.size||Math.abs(+tt.p-th0.thread.p)>1e-6||!!tt.lh!==!!th0.thread.lh)){
      const w=document.createElement('div');w.className='fao-note';w.textContent='⚠ Le taraud T'+tt.num+' ('+holeThreadLabel({size:tt.size,p:tt.p,lh:tt.lh})+') ne correspond pas au filet '+holeThreadLabel(th0.thread)+'.';d.appendChild(w);}
  }else if(op.cycle==='ream'){
    const h0=(op.holes||[]).find(function(h){return h.ream;})||(op.holes||[])[0],tR=faoToolById(setup,op.toolId);
    const nt=document.createElement('span');nt.className='fao-meta';
    nt.textContent=h0?('alésage Ø'+(+h0.d.toFixed(3))+(h0.ream?' '+h0.ream.tol:'')+' · entrée et sortie en avance (G85 / CYCLE85)'+(tR&&tR.kind==='ream'&&Math.abs(+tR.d-h0.d)>0.011?' · ⚠ alésoir Ø'+tR.d:'')):'aucun trou';
    rd.appendChild(nt);
  }else if(op.cycle==='cskball'){ // V1.8.25 : fraisure à la fraise boule
    rd.appendChild(faoLab('Crête'));
    rd.appendChild(faoNumFx(op,'crete',faoCskBallCrete(op),function(v){if(isFinite(v)&&v>0)op.crete=Math.min(0.5,v);else delete op.crete;},52,0.001,
      'Hauteur de crête laissée sur le cône entre deux tours de l’hélice (mm) : la montée par tour en découle, selon le Ø de la boule. Vide ou 0 = '+String(FAO_CSKB_CRETE).replace('.',',')+' mm.'));
    const tB=faoToolById(setup,op.toolId),dB=(tB&&+tB.d>0)?+tB.d:0;
    const hB=(op.holes||[]).find(function(h){return h.csk;});
    const nt=document.createElement('span');nt.className='fao-meta';
    const f=function(v,k){return String(+(+v).toFixed(k)).replace('.',',');};
    if(!hB)nt.textContent='⚠ aucun trou fraisé sélectionné';
    else if(!tB||tB.kind!=='ball')nt.textContent='⚠ l’outil doit être une fraise boule';
    else{const G=faoCskBallGeom(hB,dB/2,faoCskBallCrete(op));
      nt.textContent=(!G||G.err)?('⚠ fraisure Ø'+f(hB.chD,2)+' : '+((G&&G.err)||'impossible')):
        ('boule Ø'+f(dB,3)+' · fraisure Ø'+f(hB.chD,2)+' × '+f(G.ang,1)+'° · du bas vers le haut : '+G.turns+' tours, montée '+f(G.rise,3)+' mm par tour');}
    rd.appendChild(nt);
  }else if(op.cycle==='spot'){
    rd.appendChild(faoLab('Ø pointage'));
    rd.appendChild(faoNumFx(op,'chD',(+op.chD)||0,function(v){op.chD=Math.max(0,v);},52,0.1,'Ø du chanfrein laissé par le foret à pointer / à centrer (0 = chanfrein du modèle, sinon Ø du trou + 0,4)'));
  }else{
    // V1.3.36 : une seule profondeur, à la POINTE du foret depuis le dessus du trou ; vide = automatique
    // (pointe du foret sur la pointe dessinée) ; Débouchage seulement s'il y a un trou traversant.
    const h0=(op.holes||[]).find(function(q){return !q.through;})||(op.holes||[])[0];
    const brk0=isFinite(+op.brk)?Math.max(0,+op.brk):1;
    const autoZ=op.src==='model'?(h0?h0.zSurf-(h0.through?h0.zbot-brk0-faoToolTipLen(t):faoHoleTipZ(h0)):NaN):((+op.ztop)-(+op.zbot));
    // ancien « Cote manuelle » (Z de pointe) : montré comme profondeur imposée
    const legZ=(op.src==='model'&&op.depthMode==='manual'&&!(+op.depthVal>0)&&h0&&isFinite(+op.zbot))?h0.zSurf-(+op.zbot):NaN;
    const imp=+op.depthVal>0||isFinite(legZ);
    rd.appendChild(faoLab('Profondeur pointe'));
    const ttl='Profondeur de la POINTE du foret sous le dessus du trou (mm) — vide = automatique : la pointe du foret sur la pointe du modèle CAO';
    const di=faoNumFx(op,'depthVal',imp?(+op.depthVal>0?+op.depthVal:+legZ.toFixed(3)):'',function(v){
      if(v>0){op.depthVal=v;}else{delete op.depthVal;}
      if(op.depthMode==='manual'||op.depthMode==='valTip'||op.depthMode==='valFull')delete op.depthMode;},52,0.5,ttl);
    if(isFinite(autoZ))di.placeholder=(+autoZ.toFixed(3)).toLocaleString('fr-FR');
    const och=di.onchange;
    di.onchange=function(){
      if(String(di.value).trim()===''){faoSnapshot(ttl);delete op.depthVal;if(op.depthMode==='manual'||op.depthMode==='valTip'||op.depthMode==='valFull')delete op.depthMode;faoChanged();return;}
      return och.apply(this,arguments);};
    rd.appendChild(di);
    const st=document.createElement('span');st.className='fao-meta';
    st.textContent=imp?'imposée':(op.src==='model'?'auto':'');
    if(imp){st.style.cursor='pointer';st.title='Revenir à la profondeur automatique (modèle CAO)';st.textContent='imposée ↺';
      st.onclick=function(){faoSnapshot(ttl);delete op.depthVal;if(op.depthMode==='manual'||op.depthMode==='valTip'||op.depthMode==='valFull')delete op.depthMode;faoChanged();};}
    rd.appendChild(st);
    if((op.holes||[]).some(function(q){return q.through;})){
      rd.appendChild(faoLab('Débouchage'));
      rd.appendChild(faoNumFx(op,'brk',isFinite(+op.brk)?+op.brk:1,function(v){op.brk=Math.max(0,v);},44,0.5,'Trous traversants : le plein Ø sort de cette valeur sous la pièce (mm)'));
    }
    const dn=faoDrillDepthNote(op,t);
    if(dn){const w=document.createElement('div');w.className=dn.indexOf('⚠')>=0?'fao-note':'fao-meta';w.textContent=dn;d.appendChild(w);}
  }
  rd.appendChild(faoLab('Ordre'));
  rd.appendChild(faoSel([['auto','Plus court'],['zigzag','Zigzag']],op.order||'auto',function(v){op.order=v;},'Ordre de passage des trous'));
  d.appendChild(rd);
  faoDrillRestRows(setup,op,d); // V1.8.22
  if(!faoToolIsDrill(t)&&!(op.cycle==='tap'&&t.kind==='tap')&&!(op.cycle==='thmill'&&t.kind==='thmill')&&!(op.cycle==='helix'&&(t.kind==='flat'||t.kind==='bull'))&&!(op.cycle==='spot'&&t.kind==='chamfer')&&!(op.cycle==='cskball'&&t.kind==='ball')){
    const w=document.createElement('div');w.className='fao-note';
    w.textContent='⚠ L’outil T'+t.num+' n’est pas un foret ('+faoKindLabel(t.kind)+') — choisissez des trous : le foret du bon Ø est pris ou créé.';
    d.appendChild(w);
  }
  // ── trous (Zone)
  d.appendChild(faoH('Trous'));
  const rs=faoRow();
  rs.appendChild(faoLab('Source'));
  rs.appendChild(faoSel([['model','Trous du modèle'],['xy','Coordonnées XY']],op.src||'xy',function(v){op.src=v;faoDrillResolve(op);},'Trous reconnus sur la pièce, ou points saisis'));
  if(op.src==='model'&&(op.holeSel||[]).length)rs.appendChild(faoMini('⚙ Gamme',function(){faoDrillGammeAsk(setup,op,true);},
    'Crée la gamme des trous sélectionnés : pointage → perçage (un Ø par opération, débourrage si profond) → taraudage des trous filetés (taraud ou fraise à fileter)'));
  if(op.src==='model')d.appendChild(faoDrillCfgRows(setup)); // V0.99.9 : réglages de la gamme automatique
  if(op.src==='model')rs.appendChild(faoMini(faoHolePick?'✔ Fin':'Choisir dans la vue',function(){
    if(faoHolePick)faoHolePickExit();else faoHolePickStart(setup.id,op.id);},'Cliquer un trou de la pièce : tous les trous de même Ø et même départ'));
  d.appendChild(rs);
  if(op.src==='model'){
    const holes=faoWithOpFrame(op,function(){return faoHolesDetect();}); // repère de l'opération (3+2)
    if(!holes.length){const n=document.createElement('div');n.className='fao-empty';n.textContent='Aucun trou vertical reconnu sur le modèle (noyau exact requis).';d.appendChild(n);}
    faoHoleGroups(holes).forEach(function(g){
      const cb=document.createElement('input');cb.type='checkbox';cb.checked=faoHoleInSel(op,{d:g.d,ztop:g.z});
      cb.onchange=function(){faoHoleToggle(setup,op,g.d,g.z);};
      const h0=g.holes[0];
      // V0.99.78 : une ligne courte « Ø6.6 × 4 · déb. » + nature (M6, H7…) ; le reste dans l'infobulle
      const det='Ø'+(+g.d.toFixed(2))+' × '+g.holes.length+' · Z '+(+g.z.toFixed(2))+' → '+(+h0.zbot.toFixed(2))+' · '+(h0.through?'débouchant':'borgne')+
        (h0.tipAng?(' · pointe '+h0.tipAng+'°'):'')+(h0.chD?(' · chanfrein Ø'+(+h0.chD.toFixed(2))):'')+(h0.cb?(' · lamage Ø'+h0.cb.d):'')+(h0.pre?(' · sous avant-trou Ø'+h0.pre.d):'');
      // nature : reconnue (fonction Perçage) ou choisie (STEP) — trou lisse / taraudé
      const fe=g.holes.find(function(h){return h.feat;});
      let mk='',mkCol='',nat='';
      if(fe&&fe.feat.thread){ mk=holeThreadLabel(fe.feat.thread); mkCol='#ff9f0a'; nat='taraudé '+mk+' (fonction Perçage)'; }
      else if(fe&&fe.feat.role==='lamage'){ mk='lamage'; nat='lamage (fonction Perçage)'; }
      else if(fe&&fe.feat.role==='avant-trou'){ mk='avant-trou'; nat='avant-trou d’un double perçage (fonction Perçage)'; }
      else if(fe&&fe.feat.role==='alesage'){ mk=String(fe.feat.tol||'alésé'); mkCol='#ff9f0a'; nat='alésé '+fe.feat.tol+' (fonction Perçage)'; }
      const r=mfPickRow(cb,'Ø'+(+g.d.toFixed(2))+' × '+g.holes.length+' · '+(h0.through?'déb.':'borgne'),mk,
        {markColor:mkCol,title:det+(nat?' — '+nat:'')});
      if(!fe){
        const key=g.d.toFixed(2)+'@'+g.z.toFixed(2);
        const info=(setup.holeInfo&&setup.holeInfo[key])||{};
        const opts=faoStepHoleOpts(g,holes); // V0.99.9 : + alésé, lamage, fraisure
        r.appendChild(faoSel(opts,faoStepHoleVal(info),function(v){
          faoStepInfoSet(setup,key,v,!!(info.thread&&info.thread.lh));
        },'Pièce importée (STEP) : la nature du trou n’est pas dans la géométrie — indiquez s’il est taraudé (Ø mesuré compatible avec le taraud) ou alésé.'));
        // V0.33.3 : sens du filet (le STEP ne le dit pas non plus)
        if(info.thread)r.appendChild(faoSel([['rh','À droite'],['lh','À gauche (LH)']],info.thread.lh?'lh':'rh',function(v){
          if(v==='lh')info.thread.lh=true;else delete info.thread.lh;
        },'Sens du filet : à gauche (LH) → taraud à gauche, broche inversée pendant le taraudage.'));
      }
      d.appendChild(r);
    });
  }else{
    const pts=(op.pts||[]).map(function(q){return (+q[0])+','+(+q[1]);}).join('; ');
    const rp=faoRow();
    rp.appendChild(faoLab('XY'));
    rp.appendChild(faoTxt(pts,function(v){
      const lst=String(v).split(';').map(function(s){const q=s.split(',').map(function(x){return parseFloat(x);});
        return (q.length>=2&&isFinite(q[0])&&isFinite(q[1]))?[q[0],q[1]]:null;}).filter(function(q){return q;});
      op.pts=lst;},150,'Points X,Y séparés par « ; »'));
    rp.appendChild(faoLab('Haut'));rp.appendChild(faoNum(faoDsp(op,op.ztop,2),function(v){op.ztop=faoInp(op,v,2);},52));
    rp.appendChild(faoLab('Bas'));rp.appendChild(faoNum(faoDsp(op,op.zbot,2),function(v){op.zbot=faoInp(op,v,2);},52));
    d.appendChild(rp);
  }
}

/* ----- Perçage créé sur une sélection : trous retrouvés + gamme posée — V0.33.2 -----
   Faces de trous cliquées dans la vue (selFaces, Ctrl+clic pour plusieurs) ou fonction
   Perçage sélectionnée : chaque face désigne le trou reconnu dont l'axe passe au plus
   près (comme « Choisir dans la vue ») ; un trou issu d'une fonction Perçage entraîne
   TOUS les trous de cette fonction (lamage, avant-trou d'un double perçage…). Les
   groupes trouvés deviennent la sélection de l'opération, puis faoDrillGamme. V0.33.3 :
   trou d'axe autre que le Z du posage → repère 3+2 de l'opération (faoDrillSelAxis). */
function faoDrillSelAxis(setup,op){
  // 3+2 : trou d'axe autre que le Z du posage → repère propre de l'opération, Z = axe du
  // trou SORTANT par son entrée (l'utilisateur règle X ensuite). Sens : celui où le trou
  // cliqué est vu borgne (fond dans la matière, ou lamage posé dessus) ; débouchant des
  // deux côtés : sens de la fonction Perçage, sinon celui le plus proche du Z du posage.
  const P=faoFrame(setup);
  let a=null,pt=null,ac=null,fz=null;
  const f0=(typeof selFaces!=='undefined'&&selFaces||[]).find(function(f){return f&&f.point&&f.geom&&f.geom.kind==='cyl'&&f.geom.axis;});
  if(f0){a=[f0.geom.axis.x,f0.geom.axis.y,f0.geom.axis.z];pt=[f0.point.x,f0.point.y,f0.point.z];
    const c=f0.geom.center;ac=c?[c.x,c.y,c.z]:pt; // point de l'axe
    // V0.99.10 : trou d'un perçage normal : sens connu (de la face vers le trou visé), Z sortant par l'entrée
    if(f0.drillDir)fz=[-f0.drillDir.x,-f0.drillDir.y,-f0.drillDir.z];}
  try{
    // sens de perçage de la fonction : sur l'axe cliqué, ou fonction sélectionnée dans l'arbre
    (doc.features||[]).forEach(function(f){
      if(fz||!f||f.type!=='hole'||f.visible===false)return;
      const sk=doc.sketches.find(function(q){return q.id===f.sketchId;});if(!sk)return;
      const A=holeAxis(f,sk),d=[A.dir.x,A.dir.y,A.dir.z];
      if(!a){if(sel&&sel.kind==='feature'&&sel.id===f.id&&A.pts.length){fz=d.map(function(q){return -q;});
        if(!pt){const p0=A.pts[0];pt=[p0.x,p0.y,p0.z];ac=pt;}}return;} // V1.6.2 : point du trou pour savoir s'il est vu d'en haut
      if(Math.abs(d[0]*a[0]+d[1]*a[1]+d[2]*a[2])<0.9999)return;
      if(A.pts.some(function(p){const w=[p.x-ac[0],p.y-ac[1],p.z-ac[2]],t=w[0]*a[0]+w[1]*a[1]+w[2]*a[2];
        return Math.hypot(w[0]-t*a[0],w[1]-t*a[1],w[2]-t*a[2])<0.05;}))fz=d.map(function(q){return -q;});
    });
  }catch(e){}
  if(!a&&fz)a=fz;
  if(!a)return false;
  const rel=function(w){const r=P.id?w.slice():faoRotF(P,w);return r.map(function(q){return Math.abs(q)<1e-9?0:Math.round(q*1e9)/1e9;});};
  const setZ=function(w){
    const r=rel(w);
    faoOpFrameEdit(setup,op,function(){
      if(r[2]>0.9999){delete op.frame;return;} // axe du posage : rien à changer
      let v=r;for(const k in FAO_AX){const q=FAO_AX[k];if(Math.abs(q[0]-r[0])<1e-7&&Math.abs(q[1]-r[1])<1e-7&&Math.abs(q[2]-r[2])<1e-7){v=k;break;}}
      op.frame=Object.assign({},op.frame||{},{z:v,flipZ:false});delete op.frame.o;faoFrameFixX(op);
      // V0.99.10 (demande de Fred) : trou incliné → X du côté où penche l'outil, vers la poche / la
      // matière (projection horizontale de Z) : le plateau pivote toujours dans le même sens
      const L=Math.hypot(r[0],r[1]);
      if(L>1e-3&&L<0.9999){op.frame.x=[r[0]/L,r[1]/L,0].map(function(q){return Math.abs(q)<1e-9?0:Math.round(q*1e9)/1e9;});op.frame.flipX=false;}
    });
  };
  // trous du même axe vus avec Z = w : l'un d'eux est-il borgne ?
  const blind=function(w){
    setZ(w);
    if(!pt)return null;
    const p=ac||pt,Fr=faoOpFrameOf(setup.id,op.id),q=Fr.id?p:faoToF(Fr,p); // V1.6.2 : point de l'AXE (le clic est sur la paroi)
    const kF=faoFrameCur;faoFrameCur=Fr.id?null:Fr;let hs=[];
    try{hs=faoHolesDetect();}finally{faoFrameCur=kF;}
    hs=hs.filter(function(H){return Math.hypot(q[0]-H.x,q[1]-H.y)<0.05;});
    return hs.length?hs.some(function(H){return !H.through;}):null;
  };
  const n=a.map(function(q){return -q;});
  // V1.6.2 (Fred, 05/12, MERLIN-45-001 posage 2 : « il faut percer en Z- et pas modifier le repère de
  // l'opération ») : trou dans l'axe du posage → repère du posage gardé, perçage en Z-, même si la
  // fonction Perçage entre par l'autre face ; retourné seulement si le trou n'est pas vu d'en haut
  // (borgne qui débouche en dessous)
  if(Math.abs(rel(a)[2])>0.9999){
    const up=rel(a)[2]>0?a:n;
    if(!pt||faoDrillOpenUp(setup,op,ac||pt)!==false){setZ(up);return true;}
  }
  if(fz){setZ(fz);return true;}
  const bp=blind(a),bn=blind(n);
  let w;
  if(bp&&!bn)w=a;else if(bn&&!bp)w=n;
  else w=(rel(a)[2]>=rel(n)[2])?a:n;
  setZ(w);
  return true;
}
function faoDrillOpenUp(setup,op,p){
  // V1.6.2 : trou dont l'axe passe par p (point de la pièce) vu dans le repère de l'opération : true =
  // ouvert vers le haut (rien au-dessus de son entrée, chanfrein ou lamage compris), false = matière
  // au-dessus (borgne qui ne débouche que de l'autre côté), null = pas de trou trouvé là.
  const Fr=faoOpFrameOf(setup.id,op.id),q=Fr.id?p:faoToF(Fr,p);
  const kF=faoFrameCur;faoFrameCur=Fr.id?null:Fr;let hs=[],sh=[];
  try{hs=faoHolesDetect();sh=faoHoleShapes();}finally{faoFrameCur=kF;}
  hs=hs.filter(function(H){return Math.hypot(q[0]-H.x,q[1]-H.y)<0.05;});
  if(!hs.length||!sh.length)return null;
  const H=hs.reduce(function(m,h){return h.zSurf>m.zSurf?h:m;});
  let open=null;
  sh.forEach(function(s){
    if(open===false)return;
    let cl=null,P=null;
    try{cl=new occt.BRepClass3d_SolidClassifier_2(s);P=new occt.gp_Pnt_3(H.x,H.y,H.zSurf+0.3);cl.Perform(P,1e-6);
      open=(cl.State()===occt.TopAbs_State.TopAbs_OUT);}catch(e){}
    try{if(P)P.delete();}catch(e){}try{if(cl)cl.delete();}catch(e){}
  });
  return open;
}
function faoDrillSelHoles(setup,op){
  try{faoDrillSelAxis(setup,op);}catch(e){}
  const Fr=faoOpFrameOf(setup.id,op.id);
  const kF=faoFrameCur;faoFrameCur=Fr.id?null:Fr;let holes=[];
  try{holes=faoHolesDetect();}finally{faoFrameCur=kF;}
  if(!holes.length)return [];
  const hit=[],feats={};
  (typeof selFaces!=='undefined'&&selFaces||[]).forEach(function(f){
    if(!f||!f.point)return;
    const w=[f.point.x,f.point.y,f.point.z],q=Fr.id?w:faoToF(Fr,w);
    let best=null,bd=Infinity;
    holes.forEach(function(H){
      if(q[2]>H.zSurf+0.5||q[2]<H.zbot-0.5)return;
      const d=Math.hypot(q[0]-H.x,q[1]-H.y);
      if(d<=Math.max(H.d,H.chD||0)/2+0.5&&d<bd){bd=d;best=H;} // V0.99.9 : clic sur le cône d’une fraisure ou d’un chanfrein compris
    });
    if(best){hit.push(best);if(best.feat)feats[best.feat.id]=1;}
  });
  try{ if(sel&&sel.kind==='feature'){const f=(doc.features||[]).find(function(x){return x.id===sel.id;});if(f&&f.type==='hole')feats[f.id]=1;} }catch(e){}
  holes.forEach(function(H){if(H.feat&&feats[H.feat.id]&&hit.indexOf(H)<0)hit.push(H);});
  const out=[];
  hit.forEach(function(H){if(!out.some(function(s){return Math.abs(s.d-H.d)<0.02&&Math.abs(s.z-H.ztop)<0.05;}))
    out.push({d:+(+H.d).toFixed(3),z:+(+H.ztop).toFixed(3)});});
  return out;
}
/* ----- V0.99.9 : trous d'un STEP — nature demandée avant la gamme -----
   La géométrie d'un STEP ne dit ni filet ni tolérance : une fenêtre liste les groupes de trous
   sans fonction Perçage, propose Trou / Taraudé M… / Alésé H7 / Lamage / Fraisure (selon ce que
   la forme permet) et range le choix dans setup.holeInfo, comme la liste de la fiche. */
function faoStepHoleOpts(g,all){
  const opts=[['','Trou lisse']];
  if(typeof ALL_THREADS!=='undefined')ALL_THREADS.forEach(function(t){for(let k=2;k<t.length;k++){const td=tapDrill(t[0],t[k]);if(Math.abs(td-g.d)<=0.3)opts.push([t[0]+'|'+t[k],'Taraudé '+holeThreadLabel({size:t[0],p:t[k]})]);}}); // V0.20.3 : + UNC/UNF, gaz
  ['H7','H6','H8'].forEach(function(t){opts.push(['ream|'+t,'Alésé '+t]);});
  const h0=g.holes[0];
  if(faoStepIsUpper(h0,all))opts.push(['cbore','Lamage (fraisé)']);
  if(h0.chD>0){const vis=faoStepFhcOf(h0);opts.push(['csk','Fraisure Ø'+(+h0.chD.toFixed(2))+(h0.chA?(' '+h0.chA+'°'):'')+(vis?(' (vis FHC '+vis+')'):'')]);}
  return opts;
}
function faoStepHoleVal(info){
  info=info||{};
  if(info.ream)return 'ream|'+(info.ream.tol||'H7');
  if(info.cbore)return 'cbore';
  if(info.csk)return 'csk';
  return info.thread?(info.thread.size+'|'+info.thread.p):'';
}
/* V1.8.23 (Fred, 17/12 : « Oui, fais-le ») : trou d'un STEP dont le cône d'entrée a la forme
   d'une fraisure de vis FHC (ISO 10642 à 90°, ASME B18.3 à 82°) → « Fraisure » proposée d'office.
   Un cône ne dit pas s'il est fraisure ou chanfrein : seul un cône à l'angle d'une tête de vis,
   du Ø d'une tête pour ce Ø de passage (passages fin à large, ISO 273), est pris pour une fraisure.
   Rend le nom de la vis ('M6', '1/4"'…) ou ''. */
function faoStepFhcOf(h){
  if(!h||!(+h.chD>0)||typeof ISO_FHC==='undefined')return '';
  const a=+h.chA||0,d=+h.d,cs=+h.chD;
  const c=ISO_FHC.map(function(x){return [x[0],x[1],x[2],90];}).concat(typeof ANSI_FHC!=='undefined'?ANSI_FHC:[])
    .find(function(x){
      return Math.abs(a-x[3])<=1.5&&d>=0.9*x[1]&&d<=1.12*x[1]&&cs>=0.9*x[2]&&cs<=fhcCsD(x)+1;
    });
  return c?c[0]:'';
}
// Nature proposée d'office pour un groupe de trous de STEP sans choix enregistré.
function faoStepHoleDefault(h0,all){
  if(faoStepFhcOf(h0))return 'csk';
  if(faoStepIsUpper(h0,all))return 'cbore'; // étage du dessus : lamage le plus probable
  return '';
}
function faoStepIsUpper(h,all){
  // Étage supérieur d'un trou étagé : un trou plus petit du même axe commence à son fond.
  return (all||[]).some(function(q){return q!==h&&q.d<h.d-0.01&&Math.hypot(q.x-h.x,q.y-h.y)<0.02&&Math.abs(q.ztop-h.zbot)<0.05;});
}
function faoStepUnknown(setup,op){
  // Groupes sélectionnés sans fonction Perçage (pièce importée) : ceux à faire préciser.
  const all=faoWithOpFrame(op,function(){return faoHolesDetect();});
  // V0.99.10 : trous d'un perçage normal (fonction de la pièce, sans esquisse) : pas à demander
  const hnXY=[];
  try{
    if(typeof hnIs==='function'&&typeof hnRun!=='undefined'){
      let F=null;try{const s=faoSetupOfOp(op);F=(s&&faoOpFrame(s,op))||faoFrame(s||faoSetup());}catch(e){F=null;}
      (doc.features||[]).forEach(function(f){
        if(!f||!hnIs(f)||f.visible===false)return;
        const R=hnRun.get(f.id);
        ((R&&R.all)||[]).forEach(function(it){
          if(!it.on)return;
          const p=(F&&!F.id)?faoToF(F,it.P):it.P,c=(F&&!F.id)?faoToF(F,it.C):it.C;
          if(Math.hypot(p[0]-c[0],p[1]-c[1])<0.05)hnXY.push(p); // axe du trou = Z de ce repère
        });
      });
    }
  }catch(e){}
  const isHn=function(h){return hnXY.some(function(p){return Math.hypot(p[0]-h.x,p[1]-h.y)<0.1;});};
  return faoHoleGroups(all).filter(function(g){
    return faoHoleInSel(op,{d:g.d,ztop:g.z})&&!g.holes.some(function(h){return h.feat||isHn(h);})&&!g.holes.every(function(h){return h.pre&&h.through;});
  }).map(function(g){return {g:g,all:all};});
}
function faoStepInfoSet(setup,key,v,lh){
  setup.holeInfo=setup.holeInfo||{};
  if(!v)delete setup.holeInfo[key];
  else if(v.indexOf('ream|')===0)setup.holeInfo[key]={ream:{tol:v.slice(5)}};
  else if(v==='cbore'||v==='csk'){const o={};o[v]=true;setup.holeInfo[key]=o;}
  else{const p=v.split('|');setup.holeInfo[key]={thread:Object.assign({size:p[0],p:+p[1]},lh?{lh:true}:{})};}
}
function faoDrillSpotOpts(setup){
  const opts=[['auto','Automatique (bibliothèque)'],['spot','Foret à pointer'],['center','Foret à centrer'],['none','Sans pointage']];
  (setup.tools||[]).forEach(function(t){if(t.kind==='spot'||t.kind==='center'||t.kind==='drill')opts.push([t.id,'T'+t.num+' '+t.name]);});
  return opts;
}
/* V0.99.9 : fenêtre « Gamme de perçage » — ouverte à la création de la gamme (Perçage sur des
   trous sélectionnés, bouton ⚙ Gamme) : outil de pointage, finition des alésages et outil des
   fraisures (seulement s'il y en a dans la sélection), nature des trous de STEP. Les choix
   restent ceux du posage pour la gamme suivante (setup.drillCfg). Entrée = créer, Échap = annuler. */
function faoDrillGammeDlg(setup,op,list,flags,done){
  const mk=function(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
  const bg=mk('div','mffDlgBg'),d=mk('div','mffDlg fao-imp');
  d.appendChild(mk('div','fao-imp-t','Gamme de perçage'));
  d.appendChild(mk('div','fao-imp-s',(flags.n||0)+' trou(s) sélectionné(s)'+(flags.nFr?(', '+flags.nFr+' orientations du plateau (3+2)'):'')+'. Choisissez les outils, la gamme est créée ensuite (pointage, perçage, fraisure, lamage, alésage, taraudage).'));
  const c=faoDrillCfg(setup);
  const cfgL=mk('div','fao-imp-list');d.appendChild(cfgL);
  const pick=function(label,opts,val,tip){
    const row=mk('label','fao-imp-it'),tx=mk('div','fao-imp-x');
    tx.appendChild(mk('div','fao-imp-n',label));if(tip)tx.appendChild(mk('div','fao-imp-d',tip));
    row.appendChild(tx);
    const sl=mk('select','fao-sel');opts.forEach(function(o){const e=mk('option','',o[1]);e.value=o[0];sl.appendChild(e);});
    sl.value=opts.some(function(o){return o[0]===val;})?val:opts[0][0];
    row.appendChild(sl);cfgL.appendChild(row);return sl;
  };
  const sSpot=pick('Pointage',faoDrillSpotOpts(setup),c.spot,'Outil de pointage de tous les trous (ou aucun)');
  const sReam=flags.ream?pick('Finition des alésages',[['ream','Alésoir'],['mill','Fraise (hélicoïdal)']],c.ream,'Après le pré-trou : alésoir (entrée et sortie en avance) ou fraise en hélice'):null;
  const sCsk=flags.csk?pick('Fraisures',[['spot','Foret à pointer'],['chamfer','Fraise à chanfreiner'],['ball','Fraise boule (hélice sur le cône)']],c.csk,'Foret à pointer ou fraise à chanfreiner du même angle, ou fraise boule qui remonte le cône en hélice, après le perçage'):null;
  const sTap=flags.tap?pick('Taraudages',[['tap','Taraud'],['mill','Fraise à fileter']],c.tap,'Taraud (taraudage rigide) ou fraise à fileter (hélice)'):null; // V1.3.34
  const sels=[];
  if(list.length){
    d.appendChild(mk('div','fao-imp-s','Pièce importée : la forme ne dit pas si un trou est taraudé ou alésé. Indiquez la nature de chaque groupe :'));
    const lst=mk('div','fao-imp-list');d.appendChild(lst);
    list.forEach(function(it){
      const g=it.g,h0=g.holes[0],key=g.d.toFixed(2)+'@'+g.z.toFixed(2);
      const info=(setup.holeInfo&&setup.holeInfo[key])||{};
      const row=mk('label','fao-imp-it');
      const tx=mk('div','fao-imp-x');
      tx.appendChild(mk('div','fao-imp-n','Ø'+(+g.d.toFixed(3))+' × '+g.holes.length));
      tx.appendChild(mk('div','fao-imp-d','Z '+(+g.z.toFixed(2))+' → '+(+h0.zbot.toFixed(2))+' · '+(h0.through?'débouchant':'borgne')+(h0.chD?(' · chanfrein Ø'+(+h0.chD.toFixed(2))):'')+(h0.cb?(' · sous lamage Ø'+h0.cb.d):'')));
      row.appendChild(tx);
      const opts=faoStepHoleOpts(g,it.all);
      const sl=mk('select','fao-sel');
      opts.forEach(function(o){const e=mk('option','',o[1]);e.value=o[0];sl.appendChild(e);});
      let v=faoStepHoleVal(info);
      if(!v)v=faoStepHoleDefault(h0,it.all); // V1.8.23 : fraisure de vis FHC, sinon lamage pour un étage du dessus
      sl.value=opts.some(function(o){return o[0]===v;})?v:'';
      row.appendChild(sl);lst.appendChild(row);sels.push({sl:sl,key:key,info:info});
    });
  }
  const rowB=mk('div','mffBtns');
  const bC=mk('button','','Annuler'),bOk=mk('button','primary','Créer la gamme'),sp=mk('span','fao-imp-sp');
  const close=function(){try{document.removeEventListener('keydown',key,true);}catch(e){}try{bg.remove();}catch(e){}};
  const ok=function(){
    close();
    setup.drillCfg=Object.assign({},setup.drillCfg||{},{spot:sSpot.value});
    if(sReam)setup.drillCfg.ream=sReam.value;
    if(sCsk)setup.drillCfg.csk=sCsk.value;
    if(sTap)setup.drillCfg.tap=sTap.value;
    sels.forEach(function(q){faoStepInfoSet(setup,q.key,q.sl.value,!!(q.info.thread&&q.info.thread.lh));});
    done();
  };
  const key=function(e){
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}
    else if(e.key==='Enter'&&!(e.target&&e.target.tagName==='SELECT')){e.preventDefault();e.stopPropagation();ok();}
  };
  bC.onclick=close;bOk.onclick=ok;
  [sp,bC,bOk].forEach(function(b){rowB.appendChild(b);});
  d.appendChild(rowB);bg.appendChild(d);document.body.appendChild(bg);
  try{document.addEventListener('keydown',key,true);}catch(e){}
  try{bOk.focus();}catch(e){}
  return bg;
}
function faoDrillGammeAsk(setup,op,noSnap){
  // Gamme, après la fenêtre « Gamme de perçage » (outils, nature des trous de STEP).
  // V0.99.10 : op peut être une liste (une opération par orientation 3+2) : une seule fenêtre.
  const ops=Array.isArray(op)?op:[op];
  const run=function(){
    if(ops.length===1)return faoDrillGamme(setup,ops[0],true);
    const m=faoDrillGammeOrder(setup,ops.map(function(o){return faoDrillGamme(setup,o,true,true)||[];}));return m; // rafraichi par l'appelant (fenetre, creation)
  };
  if(typeof document==='undefined'||!document.body||faoDrillGammeAsk.off){
    if(!noSnap)faoSnapshot('gamme de perçage');
    return run();
  }
  let list=[],H=[];
  ops.forEach(function(o){
    try{list=list.concat(faoStepUnknown(setup,o));}catch(e){}
    try{faoDrillResolve(o);}catch(e){}
    H=H.concat(o.holes||[]);
  });
  const flags={n:H.length,
    ream:H.some(function(h){return h.ream;})||list.length>0,
    csk:H.some(function(h){return h.csk;})||list.some(function(it){return it.g.holes[0].chD>0;}),
    tap:H.some(function(h){return h.thread;})||list.length>0};
  if(ops.length>1)flags.nFr=ops.length;
  faoDrillGammeDlg(setup,ops[0],list,flags,function(){
    if(!noSnap)faoSnapshot('gamme de perçage');
    const made=run();
    faoChanged();
    try{if(made&&made.length)faoSelectOp(setup.id,made[0].id);}catch(e){}
  });
  try{faceEl.textContent='Gamme de perçage : choisissez les outils, puis « Créer la gamme ».';}catch(e){}
  return null;
}
/* ----- V0.99.10 : trous d'axes différents → une opération par orientation du plateau (3+2) -----
   Trous cliqués sur plusieurs faces, ou perçage normal (trous dans un congé, chacun perpendiculaire
   à la face) : les faces sont rangées par axe, chaque axe devient une opération Perçage à son repère
   (faoDrillSelHoles). Après la gamme, les opérations sont triées étape par étape (pointage, perçage,
   fraisure, lamage, alésage, taraudage), chaque outil d'un seul tenant, les orientations voisines à la
   suite : moins de changements d'outil et de pivotements. Le post dégage (SUPA Z puis X) à chaque
   pivotement et approche en deux temps. */
function faoDrillSelFaces(){
  // Faces de la sélection + trous des perçages normaux concernés (fonction choisie dans l'arbre, ou
  // un de ses trous cliqué : tous ses trous, comme une fonction Perçage), avec leur sens de perçage.
  const fs=((typeof selFaces!=='undefined'&&selFaces)||[]).filter(function(f){return f&&f.point;});
  const out=fs.slice(),hn=[];
  if(typeof hnIs!=='function'||typeof hnRun==='undefined')return {faces:out,hn:0};
  const un=function(v){const L=Math.hypot(v[0],v[1],v[2])||1;return [v[0]/L,v[1]/L,v[2]/L];};
  const items=function(f){const R=hnRun.get(f.id);return ((R&&R.all)||[]).filter(function(it){return it.on;});};
  const onIt=function(q,it){
    if(!(q.geom&&q.geom.kind==='cyl'&&q.geom.axis))return false;
    const u=un([it.C[0]-it.P[0],it.C[1]-it.P[1],it.C[2]-it.P[2]]),a=q.geom.axis;
    if(Math.abs(u[0]*a.x+u[1]*a.y+u[2]*a.z)<0.9999)return false;
    const w=[q.point.x-it.P[0],q.point.y-it.P[1],q.point.z-it.P[2]],t=w[0]*u[0]+w[1]*u[1]+w[2]*u[2];
    return Math.hypot(w[0]-t*u[0],w[1]-t*u[1],w[2]-t*u[2])<0.1;
  };
  try{
    (doc.features||[]).forEach(function(f){
      if(!f||!hnIs(f)||f.visible===false)return;
      const its=items(f);if(!its.length)return;
      const picked=(typeof sel!=='undefined'&&sel&&sel.kind==='feature'&&sel.id===f.id)||fs.some(function(q){return its.some(function(it){return onIt(q,it);});});
      if(picked)hn.push(its);
    });
  }catch(e){}
  hn.forEach(function(its){its.forEach(function(it){
    const u=un([it.C[0]-it.P[0],it.C[1]-it.P[1],it.C[2]-it.P[2]]),V=function(v){return {x:v[0],y:v[1],z:v[2]};};
    // milieu du chemin : dans le trou, ni sur la face d'entrée ni dans le trou visé
    out.unshift({point:V([(it.P[0]+it.C[0])/2,(it.P[1]+it.C[1])/2,(it.P[2]+it.C[2])/2]),geom:{kind:'cyl',axis:V(u),center:V(it.P)},drillDir:V(u)});
  });});
  return {faces:out,hn:hn.length};
}
function faoDrillAxisGroups(setup,faces){
  // Faces rangées par axe (au signe près) ; faces sans axe : avec l'axe unique s'il n'y en a qu'un.
  const G=[],loose=[];
  faces.forEach(function(f){
    const a=f.geom&&f.geom.kind==='cyl'&&f.geom.axis;
    if(!a){loose.push(f);return;}
    let g=G.find(function(g){return Math.abs(g.a[0]*a.x+g.a[1]*a.y+g.a[2]*a.z)>0.99995;});
    if(!g){g={a:[a.x,a.y,a.z],faces:[]};G.push(g);}
    if(f.drillDir)g.faces.unshift(f);else g.faces.push(f); // le sens connu d'abord (faoDrillSelAxis lit la 1re)
  });
  if(loose.length){if(G.length===1)G[0].faces=G[0].faces.concat(loose);else G.push({a:null,faces:loose});}
  if(G.length<2)return G;
  // ordre : l'axe le plus proche du Z du posage, puis toujours l'orientation la plus proche
  const P=faoFrame(setup),zr=function(a){if(!a)return 1;const r=P.id?a:faoRotF(P,a);return Math.abs(r[2]);};
  const ang=function(p,q){if(!p||!q)return (p===q)?1:0;return Math.abs(p[0]*q[0]+p[1]*q[1]+p[2]*q[2]);};
  const rest=G.slice().sort(function(p,q){return zr(q.a)-zr(p.a);}),out=[rest.shift()];
  while(rest.length){
    const last=out[out.length-1].a;let bi=0,bv=-1;
    rest.forEach(function(g,i){const v=ang(last,g.a);if(v>bv+1e-9){bv=v;bi=i;}});
    out.push(rest.splice(bi,1)[0]);
  }
  return out;
}
function faoDrillGammeOrder(setup,lists){
  // Opérations des gammes de chaque orientation (lists[k] = gamme de l'orientation k) remises dans
  // l'ordre d'atelier : étape, puis outil (dans l'ordre où il apparaît), puis orientation.
  const all=[];lists.forEach(function(L,k){(L||[]).forEach(function(o,i){all.push({o:o,k:k,i:i});});});
  if(!all.length)return [];
  const ph=function(o){
    if(o.gRole==='pointage'||o.cycle==='spot'&&o.gRole!=='fraisure')return 0;
    if(o.gRole==='fraisure')return 2;
    if(o.gRole==='alesage')return 4;
    if(o.cycle==='tap'||o.cycle==='thmill')return 5;
    if(o.cycle==='helix')return 3;
    return 1;
  };
  const rk={};
  all.slice().sort(function(p,q){return ph(p.o)-ph(q.o)||p.k-q.k||p.i-q.i;}).forEach(function(e,n){const t=e.o.toolId||'';if(!(t in rk))rk[t]=n;});
  const pos=Math.min.apply(null,all.map(function(e){return setup.ops.indexOf(e.o);}).filter(function(i){return i>=0;}));
  all.forEach(function(e){const i=setup.ops.indexOf(e.o);if(i>=0)setup.ops.splice(i,1);});
  all.sort(function(p,q){return ph(p.o)-ph(q.o)||rk[p.o.toolId||'']-rk[q.o.toolId||'']||p.k-q.k||p.i-q.i;});
  const at=isFinite(pos)?pos:setup.ops.length;
  setup.ops.splice.apply(setup.ops,[at,0].concat(all.map(function(e){return e.o;})));
  const made=all.map(function(e){return e.o;});
  const nT=Object.keys(rk).length;
  try{faceEl.textContent='Gamme créée sur '+lists.filter(function(L){return L&&L.length;}).length+' orientations du plateau (3+2) : '+made.length+' opérations, '+nT+' outil(s), chaque outil d’un seul tenant — le programme dégage et pivote entre deux orientations.';}catch(e){}
  return made;
}
function faoDrillFromSel(setup,op){
  // Appelé juste après la création d'une opération Perçage (barre « + Usinage », ruban).
  // V0.99.10 : trous de plusieurs axes → une opération par orientation (faoDrillAxisGroups)
  let SF=null;try{SF=faoDrillSelFaces();}catch(e){SF=null;}
  const groups=SF?faoDrillAxisGroups(setup,SF.faces):[];
  if(groups.length>1||(SF&&SF.hn)){
    const keep=selFaces,ops=[];
    try{
      groups.forEach(function(g,k){
        const o=k?faoOpDefaults('drill'):op;
        if(k)setup.ops.splice(setup.ops.indexOf(ops.length?ops[ops.length-1]:op)+1,0,o);
        selFaces=g.faces;
        let gs=[];try{gs=faoDrillSelHoles(setup,o);}catch(e){gs=[];}
        if(!gs.length){if(k)setup.ops.splice(setup.ops.indexOf(o),1);return;}
        o.src='model';o.holeSel=gs;ops.push(o);
      });
    }finally{selFaces=keep;}
    if(ops.length){
      if(ops.indexOf(op)<0){const i=setup.ops.indexOf(op);if(i>=0)setup.ops.splice(i,1);} // 1er axe sans trou
      const made=faoDrillGammeAsk(setup,ops.length>1?ops:ops[0],true);
      try{ if(typeof clearMeasure==='function')clearMeasure(); }catch(e){}
      return made||(ops[0]===op?null:[ops[0]]);
    }
  }
  let gs=[];try{gs=faoDrillSelHoles(setup,op);}catch(e){gs=[];}
  if(!gs.length)return null;
  op.src='model';op.holeSel=gs;
  const made=faoDrillGammeAsk(setup,op,true);
  try{ if(typeof clearMeasure==='function')clearMeasure(); }catch(e){}
  if(made&&op.frame){try{faceEl.textContent+=' Repère 3+2 : Z = axe des trous ('+faoFrameLabel(op.frame.z)+') — réglez X dans l’onglet Repère de chaque opération.';}catch(e){}}
  return made;
}

/* ----- gamme automatique : pointage → perçage → taraudage — 2026-10-15-013 ----- */
function faoDrillGamme(setup,op,noSnap,quiet){
  // À partir des groupes sélectionnés de l'opération : remplace l'opération par la
  // séquence d'atelier. Lamages : signalés (fraisage = interpolation, étape suivante).
  // noSnap : l'appelant a déjà pris l'instantané (création + gamme = un seul Ctrl+Z).
  if(!op||op.type!=='drill')return null;
  if(!noSnap)faoSnapshot('gamme de perçage');
  faoDrillResolve(op);
  const holes=op.holes||[];
  const sel=(op.holeSel||[]).slice();
  if(!sel.length||!holes.length){try{faceEl.textContent='Gamme : sélectionnez d’abord des trous.';}catch(e){}return null;}
  const of=function(s){return holes.filter(function(h){return Math.abs(h.d-s.d)<0.02&&Math.abs(h.ztop-s.z)<0.05;});};
  const cfg=faoDrillCfg(setup);
  // V0.99.9 : tri TROU PAR TROU (un groupe « même Ø, même départ » peut mêler un alésage et
  // des avant-trous de double perçage) ; chaque opération garde ses trous (op.hf, faoHoleFilt)
  const any=function(s,hf){return of(s).some(function(h){return faoHoleFilt(hf,h);});};
  const skipped=sel.filter(function(s){return of(s).some(function(h){return h.pre&&h.through;});});
  const cbores=sel.filter(function(s){return of(s).some(function(h){return h.cbore;});});
  const reams=sel.filter(function(s){return cbores.indexOf(s)<0&&any(s,'ream');});
  // pilote d'un alésage : percé même s'il n'était pas sélectionné
  const key=function(d,z){return (+d).toFixed(2)+'@'+(+z).toFixed(2);};
  reams.forEach(function(s){of(s).forEach(function(h){
    if(!h.ream||!h.ream.pil)return;
    const all=faoWithOpFrame(op,function(){return faoHolesDetect();}),q=faoReamPilot(h,all,h.ream);
    if(q&&!sel.some(function(t){return key(t.d,t.z)===key(q.d,q.ztop);})){
      const g={d:+(+q.d).toFixed(3),z:+(+q.ztop).toFixed(3)};sel.push(g);op.holeSel.push(g);
      faoDrillResolve(op);holes.length=0;Array.prototype.push.apply(holes,op.holes||[]);}
  });});
  const plain=sel.filter(function(s){return cbores.indexOf(s)<0&&any(s,'plain');});
  const base={depthMode:op.depthMode||'full',depthVal:op.depthVal,brk:isFinite(+op.brk)?+op.brk:1,order:op.order||'auto',dwell:0};
  // V1.8.22 : départ sur le brut restant — toute la gamme (case de l'opération, ou réglage de la gamme)
  if(op.brut==='restant'||cfg.rest==='restant')base.brut='restant';
  // profondeur IMPOSÉE (à la pointe du foret) : elle ne vaut que pour le perçage des trous simples — jamais
  // pour un lamage, un alésage, un pré-trou ou une fraisure, dont la profondeur est celle du modèle
  // (sinon un lamage de 6,4 mm était fraisé à la profondeur saisie pour le foret)
  const baseAuto=Object.assign({},base,{depthMode:/^(manual|valTip|valFull)$/.test(base.depthMode)?'full':base.depthMode});delete baseAuto.depthVal;
  const idx=Math.max(0,setup.ops.indexOf(op));
  setup.ops.splice(idx,1);
  const made=[];let at=idx;
  const push=function(o){faoDrillInherit(op,o);setup.ops.splice(at++,0,o);faoDrillResolve(o);if((o.holes||[]).length)made.push(o);else setup.ops.splice(--at,1);return o;};
  const hsel=function(list){return list.map(function(s){return {d:s.d,z:s.z};});};
  // perçages à faire : {s (groupe), d (Ø du foret), mode, hf}
  const drills=[];
  plain.forEach(function(s){drills.push({s:s,d:+s.d,mode:base.depthMode,hf:'plain'});});
  // alésages sans pilote proche : pré-trou Ø alésage − surépaisseur (écart de la fonction, sinon
  // règle d'atelier) ; borgne : pointe au fond (rien sous le fond plat)
  reams.forEach(function(s){
    const hs=of(s).filter(function(h){return h.ream;}),h0=hs[0],D=+s.d;
    if(hs.every(function(h){return h.ream.pil;}))return;
    const a=(h0.ream.off>0)?+h0.ream.off:faoReamAllow(D);
    drills.push({s:s,d:+Math.max(0.2,D-a).toFixed(3),mode:h0.through?'full':'tip',hf:'ream',pre:true});
  });
  // 1. pointage (sauf au fond d'un avant-trou ou au-dessus d'un pilote : déjà centrés)
  const toSpot=sel.filter(function(s){return drills.some(function(q){return q.s===s;})&&any(s,'spot');});
  if(toSpot.length&&cfg.spot!=='none'){
    const sp=Object.assign(faoOpDefaults('drill'),baseAuto,{cycle:'spot',gRole:'pointage',hf:'spot',holeSel:hsel(toSpot)});
    push(sp);faoDrillAutoTool(setup,sp,toSpot[0].d);
  }
  // 2. perçage : un Ø (et une profondeur) par opération, débourrage si profond (> 4 × Ø) ; gros Ø d'abord
  const byD=new Map();
  drills.slice().sort(function(x,y){return y.d-x.d;}).forEach(function(q){const k=q.d.toFixed(2)+'|'+q.mode+'|'+q.hf;if(!byD.has(k))byD.set(k,[]);byD.get(k).push(q);});
  byD.forEach(function(list){
    const hs=[].concat.apply([],list.map(function(q){return of(q.s).filter(function(h){return faoHoleFilt(q.hf,h);});}));
    const d=list[0].d,depth=hs.reduce(function(m,h){return Math.max(m,h.zSurf-h.zbot);},0);
    const deep=depth>4*d;
    const dr=Object.assign(faoOpDefaults('drill'),(list[0].pre||list[0].hf!=='plain')?baseAuto:base,{cycle:deep?'peck':'drill',depthMode:list[0].mode,hf:list[0].hf,peck:deep?+(+d).toFixed(1):0,holeSel:hsel(list.map(function(q){return q.s;}))});
    if(list[0].pre)dr.gRole='pretrou';
    push(dr);faoDrillAutoTool(setup,dr,d);
  });
  // 3. fraisures : foret à pointer de l'angle de la fraisure, après le perçage
  const csks=plain.filter(function(s){return any(s,'csk');});
  if(csks.length){
    const byA=new Map();csks.forEach(function(s){const k=String(of(s).find(function(h){return h.csk;}).csk);if(!byA.has(k))byA.set(k,[]);byA.get(k).push(s);});
    byA.forEach(function(list){
      const fs=Object.assign(faoOpDefaults('drill'),baseAuto,{cycle:cfg.csk==='ball'?'cskball':'spot',gRole:'fraisure',hf:'csk',holeSel:hsel(list)}); // V1.8.25 : ou fraise boule
      push(fs);faoDrillAutoTool(setup,fs,list[0].d);
    });
  }
  // 4. lamages : fraisage hélicoïdal, un Ø par opération
  const byC=new Map();cbores.forEach(function(s){const k=(+s.d).toFixed(2);if(!byC.has(k))byC.set(k,[]);byC.get(k).push(s);});
  byC.forEach(function(list){
    const hl=Object.assign(faoOpDefaults('drill'),baseAuto,{cycle:'helix',holeSel:hsel(list)});
    push(hl);faoHelixTool(setup,hl,list[0].d);
  });
  // 5. finition des alésages : alésoir (cycle d'alésage) ou fraise (hélicoïdal), un Ø par opération
  const byR=new Map();reams.forEach(function(s){const k=(+s.d).toFixed(3);if(!byR.has(k))byR.set(k,[]);byR.get(k).push(s);});
  byR.forEach(function(list){
    const ro=Object.assign(faoOpDefaults('drill'),baseAuto,{cycle:cfg.ream==='mill'?'helix':'ream',gRole:'alesage',hf:'ream',holeSel:hsel(list)});
    push(ro);faoDrillAutoTool(setup,ro,list[0].d);
  });
  // 6. taraudage : un filet par opération — au taraud ou à la fraise à fileter (V1.3.34)
  const byT=new Map();
  plain.forEach(function(s){
    // un groupe (même Ø, même départ) peut mêler filets à droite / à gauche, ou trous lisses
    const ks=[];of(s).forEach(function(x){if(x.thread){const k=faoThreadKey(x.thread);if(ks.indexOf(k)<0)ks.push(k);}});
    ks.forEach(function(k){if(!byT.has(k))byT.set(k,[]);byT.get(k).push(s);});});
  byT.forEach(function(list,k){
    const tp=Object.assign(faoOpDefaults('drill'),baseAuto,{cycle:cfg.tap==='mill'?'thmill':'tap',thKey:k,hf:'plain',holeSel:hsel(list)});
    push(tp);faoDrillAutoTool(setup,tp,list[0].d);
  });
  if(!quiet)faoChanged(); // V0.99.10 : plusieurs orientations → un seul rafraîchissement, à la fin
  const names=made.map(function(o){const t=faoToolById(setup,o.toolId);
    const nm=o.gRole==='fraisure'?'Fraisure':(o.gRole==='alesage'?(o.cycle==='ream'?'Alésage':'Alésage fraisé'):(o.gRole==='pretrou'?'Pré-trou d’alésage':({spot:'Pointage',drill:'Perçage',peck:'Perçage (débourrage)',tap:'Taraudage',thmill:'Filetage à la fraise',helix:'Lamage fraisé',cskball:'Fraisure (boule)'}[o.cycle]||o.cycle)));
    return nm+' T'+t.num+' '+t.name;});
  let msg='Gamme créée : '+names.join(' → ')+'.';
  if(skipped.length)msg+=' Petit trou du double perçage (Ø'+skipped.map(function(s){return +(+s.d).toFixed(2);}).join(', Ø')+') laissé pour l’autre côté.';
  if(!made.length)msg='Gamme : rien à usiner de ce côté.';
  try{faceEl.textContent=msg;}catch(e){}
  return made;
}

/* ----- fraisage hélicoïdal (lamages, gros trous) — 2026-10-15-014 -----
   Fraise cylindrique, descente en hélice EN AVALANT (G3 : sens trigo, broche M3)
   par quarts de tour, tour complet au fond (dressage), sortie au centre, remontée.
   Rayon de trajectoire R = (Ø trou − Ø fraise)/2 ; si R dépasse ~ le rayon de la
   fraise, le noyau central resterait : anneaux concentriques de l'intérieur vers
   l'extérieur, chacun descendu en hélice. */
const FAO_MILL_STD=[1,1.5,2,2.5,3,4,5,6,8,10,12,14,16,20,25,32];
function faoHelixPitch(op,R,toolD){
  const v=+op.helixP;if(isFinite(v)&&v>0)return v;
  // V0.99.88 (« enlever la pente partout, hélices comprises ») : plus de rampe de 2,5° — valeur
  // proposée en mm/tour, la même que partout (10 % du Ø fraise, 0,5 mm au moins)
  return faoPasTourAuto(toolD);
}
function faoHelixWall(op){
  // V0.99.96 : matière laissée sur la paroi du trou (« Parois », demande de Fred : « sur l'opération
  // de perçage/lamage/alésage, il me faut ajouter Parois à Matière pour laisser la finition d'un alésage »)
  const v=op?faoRA(op).radial:0;
  return isFinite(v)&&v>0?v:0;
}
function faoHelixFin(op){
  // V1.3.18 : passe de finition (mm laissés au rayon par l'ébauche, enlevés par une dernière hélice)
  const v=op?+op.helixFin:0;
  return isFinite(v)&&v>0?v:0;
}
function faoHelixComp(op){
  // V1.3.18 : correcteur d'outil de la finition — 'off' (centre outil, sans G41), 'wear' (G41,
  // trajectoire au centre outil : la CN corrige l'usure), 'control' (G41, trajectoire au Ø du trou :
  // la CN décale du rayon de la table d'outils)
  const c=op&&op.helixComp;
  return c==='wear'||c==='control'?c:'off';
}
function faoHelixFinPass(moves,p,R,rt,z0,z1,s,sEnd,op,toolD,comp,rtN){
  // Passe de finition au rayon R (centre outil) : entrée dans le vide (z0) par une droite G41 puis un
  // arc tangent, hélice jusqu'au fond, tour complet, sortie par un arc tangent et une droite G40 vers le
  // centre, remontée. 'control' : chaque mouvement porte le point PROGRAMMÉ (Ø du trou) — pgd (droite :
  // écart au centre outil), pgk (arc : rayon programmé / rayon centre outil, même centre).
  const rc=R/2, lx=p.x+R-rc; // arc d'entrée : centre (lx, y), tangent intérieurement au cercle R
  const ctl=comp==='control', on=comp!=='off';
  // V1.3.20 : point programmé = centre outil + rayon NOMINAL (la CN ajoute le rayon de sa table) : la
  // correction de Ø de l'opération déplace donc aussi le contour programmé
  const rp=isFinite(+rtN)&&+rtN>0?+rtN:rt;
  const kL=ctl?(rc+rp)/rc:0, kW=ctl?(R+rp)/R:0;
  const add=function(m,k,d){ if(ctl){ if(k)m.pgk=k; if(d)m.pgd=d; } moves.push(m); return m; };
  if(s!==null)moves.push({r:1,x:p.x,y:p.y,z:s});
  moves.push({r:1,x:p.x,y:p.y,z:z0});
  const a1=add({r:0,x:lx,y:p.y-rc,z:z0},0,[0,-rp]); if(on)a1.cmp='G41';
  add({r:0,x:p.x+R,y:p.y,z:z0,arc:{i:0,j:rc,cw:false}},kL);
  const pitch=faoHelixPitch(op,R,toolD);
  const nq=Math.ceil(Math.max(0.25,(z0-z1)/pitch)*4);
  let a=0;
  for(let q=1;q<=nq;q++){
    const b=q*Math.PI/2,zq=z0-(z0-z1)*q/nq;
    add({r:0,ent:1,x:p.x+R*Math.cos(b),y:p.y+R*Math.sin(b),z:zq,arc:{i:-R*Math.cos(a),j:-R*Math.sin(a),cw:false}},kW);
    a=b;
  }
  for(let q=1;q<=4;q++){
    const b=a+q*Math.PI/2,b0=a+(q-1)*Math.PI/2;
    add({r:0,x:p.x+R*Math.cos(b),y:p.y+R*Math.sin(b),z:z1,arc:{i:-R*Math.cos(b0),j:-R*Math.sin(b0),cw:false}},kW);
  }
  // fin au même angle que le départ (multiple de 90°) : sortie par un quart d'arc tangent vers l'intérieur
  const ea=a+2*Math.PI, ex=p.x+R*Math.cos(ea), ey=p.y+R*Math.sin(ea);
  const ux=Math.cos(ea), uy=Math.sin(ea); // direction radiale ; tangente (sens trigo) = (-uy, ux)
  const ocx=p.x+(R-rc)*ux, ocy=p.y+(R-rc)*uy;
  add({r:0,x:ocx-rc*uy,y:ocy+rc*ux,z:z1,arc:{i:ocx-ex,j:ocy-ey,cw:false}},kL);
  const d1=add({r:0,x:p.x,y:p.y,z:z1}); if(on)d1.cmp='G40';
  moves.push({r:1,x:p.x,y:p.y,z:sEnd});
}
function faoGenHelixPlan(plan,toolD,op,secuAbs,toolDN){
  const moves=[],rt=toolD/2,wall=faoHelixWall(op),fin=faoHelixFin(op),comp=faoHelixComp(op);
  const cc=faoDCorVal(op&&op.coteCor)/2; // V1.3.19 : + = alésage plus grand (au Ø)
  plan.forEach(function(p){
    const Rf0=(p.d-toolD)/2-wall;
    const Rf=Rf0+cc; // V1.3.19 : correction de cote — rayon de la DERNIÈRE hélice seulement
    if(!(Rf>0.02))return; // fraise trop grosse : rien (signalé dans la fiche)
    const s=Math.max(+secuAbs||0,p.rfp+2);
    // V1.3.18 : finition (ou correcteur) → dernière hélice à part, avec entrée / sortie tangentes
    const finPass=fin>0||comp!=='off';
    const Rr=finPass?Rf0-fin:Rf; // ébauche : rayon extérieur (finition : sans la correction de cote)
    // anneaux : extérieur = Rr, pas radial ≤ 1,6 × rayon fraise, jusqu'à couvrir le centre
    const radii=[Rr];
    const ae=Math.max(0.1,1.6*rt*0.9);
    while(radii[0]>rt*0.9){radii.unshift(Math.max(0,radii[0]-ae));}
    if(radii[0]<=1e-6)radii.shift();
    if(finPass&&fin<=0)radii.pop(); // sans surépaisseur : l'anneau extérieur EST la finition
    let cut=false;
    radii.forEach(function(R,ri){
      if(!(R>0.02))return;
      const pitch=faoHelixPitch(op,R,toolD);
      const z0=p.rfp+0.5,z1=p.zTip;
      moves.push({r:1,x:p.x+R,y:p.y,z:s});
      moves.push({r:1,x:p.x+R,y:p.y,z:z0});
      // hélice : quarts de tour (balayage < 180° → IJK sûr sur les deux CN)
      const turns=Math.max(0.25,(z0-z1)/pitch),nq=Math.ceil(turns*4);
      let a=0;
      for(let q=1;q<=nq;q++){
        const a1=q*Math.PI/2,zq=z0-(z0-z1)*q/nq;
        const sx=p.x+R*Math.cos(a),sy=p.y+R*Math.sin(a);
        moves.push({r:0,ent:1,x:p.x+R*Math.cos(a1),y:p.y+R*Math.sin(a1),z:zq,arc:{i:p.x-sx,j:p.y-sy,cw:false}});
        a=a1;
      }
      // tour complet au fond (dressage du fond)
      for(let q=1;q<=4;q++){
        const a1=a+q*Math.PI/2,a0=a+(q-1)*Math.PI/2;
        moves.push({r:0,x:p.x+R*Math.cos(a1),y:p.y+R*Math.sin(a1),z:z1,arc:{i:-R*Math.cos(a0),j:-R*Math.sin(a0),cw:false}});
      }
      // dégagement : vers le centre (sans marquer la paroi), puis remontée
      moves.push({r:0,x:p.x,y:p.y,z:z1});
      moves.push({r:1,x:p.x,y:p.y,z:(ri<radii.length-1||finPass)?p.rfp+1:s});
      cut=true;
    });
    if(finPass&&Rf>0.02)faoHelixFinPass(moves,p,Rf,rt,p.rfp+0.5,p.zTip,cut?null:s,s,op,toolD,comp,(+toolDN>0?+toolDN:toolD)/2);
  });
  return moves;
}
function faoHelixTool(setup,op,d){
  // Plus grande fraise cylindrique de la bibliothèque entre 40 et 85 % du Ø du trou,
  // sinon création d'une fraise standard (≤ 70 % du Ø).
  const tools=setup.tools||(setup.tools=[]);
  const cur=faoToolById(setup,op.toolId);
  const ok=function(t){return t&&(t.kind==='flat'||t.kind==='bull')&&+t.d>=0.4*d&&+t.d<=0.85*d;};
  if(ok(cur))return null;
  const cands=tools.filter(ok).sort(function(a,b){return +b.d-(+a.d);});
  let t=cands[0],made=false;
  if(!t){
    const D=FAO_MILL_STD.filter(function(x){return x<=0.7*d;}).pop()||Math.max(1,+(0.6*d).toFixed(1));
    const n=tools.reduce(function(m,x){return Math.max(m,+x.num||0);},0)+1;
    t={id:'T'+n+'_'+Date.now().toString(36),num:n,name:'Fraise D'+D,kind:'flat',d:D,cornerR:0,flutes:3,vc:200,fz:0.03};
    tools.push(t);made=true;
  }
  op.toolId=t.id;delete op.cut;
  return {tool:t,made:made};
}

/* ----- V1.3.34 : FILETAGE À LA FRAISE (Fred, 03/12 : « ajouter les taraudages à la fraise » ; trous
   taraudés seuls, pas les filetages extérieurs) -----
   Fraise à fileter (outil kind 'thmill') : t.p = pas de ses dents, t.nr = rangées de dents (1 = mono-dent :
   tous les pas, une hélice continue sur toute la longueur ; ≥ 2 = multi-dents d'un seul pas : un tour par
   tronçon de nr pas). Par trou et par passe radiale : descente au centre du trou (déjà percé au Ø mineur),
   entrée par une droite puis un quart d'arc tangent, hélice en quarts de tour, sortie par un quart d'arc
   tangent et une droite vers le centre. En AVALANT (G3, broche M3) : filet à droite de bas en haut, filet à
   gauche de haut en bas. Rayon de la dernière passe R = (Ø nominal − Ø fraise) / 2 (+ correction de cote / 2) ;
   passes radiales régulières depuis le Ø mineur. Correcteur G41 (Usure / Machine) sur la dernière passe,
   comme l'alésage fraisé (faoHelixFinPass). La pointe de la fraise descend où descendrait le taraud
   (longueur filetée de la fonction Perçage, sinon profondeur − 2 pas). */
function faoThMillRows(t){ const n=Math.round(+(t&&t.nr)); return n>=1?Math.min(200,n):1; }
function faoThMillPasses(op){ const v=Math.round(+(op&&op.thPasses)); return v>=1?Math.min(10,v):1; }
function faoThGeom(th){
  // Filet intérieur : D (Ø nominal, fond du filet), D1 (Ø mineur, crête), p (pas), cône (non fraisable ici)
  if(!th||!th.size||typeof isoThread!=='function')return null;
  const T=isoThread(th.size);if(!T)return null;
  const I=(typeof threadInfo==='function')?threadInfo(th.size):{fam:'M'};
  const D=+T[1],p=+th.p||+T[2];if(!(D>0)||!(p>0))return null;
  const k=(I.fam==='G'||I.fam==='Rc')?1.280654:1.082532; // 55° (Whitworth gaz) / 60° (ISO, UN)
  return {D:D,D1:D-k*p,p:p,cone:!!I.cone};
}
function faoThMillFeedK(op,t){
  // Avance au CENTRE de la fraise = avance à la périphérie × (D − d) / D (interpolation intérieure)
  const h=((op&&op.holes)||[]).find(function(x){return x.thread;});
  const g=h?faoThGeom(h.thread):null,d=(t&&+t.d>0)?+t.d:0;
  if(!g||!(d>0)||d>=g.D)return 1;
  return Math.max(0.05,Math.min(1,(g.D-d)/g.D));
}
function faoThMillSeg(moves,c,R,zA,zB,nq,pit,comp,rp){
  // Un tronçon : entrée (droite + quart d'arc) → nq quarts d'hélice de zA à zB → sortie (quart d'arc + droite).
  // Entrée et sortie suivent l'hélice (± pas/8 sur leur 45° autour du trou). comp : 'off' | 'wear' | 'control'.
  const sg=zB>=zA?1:-1,e8=sg*pit/8,rc=R/2,lx=c.x+R-rc;
  const ctl=comp==='control',on=comp!=='off';
  const kL=ctl?(rc+rp)/rc:0,kW=ctl?(R+rp)/R:0;
  const add=function(m,k,dd){ if(ctl){ if(k)m.pgk=k; if(dd)m.pgd=dd; } moves.push(m); return m; };
  moves.push({r:0,x:c.x,y:c.y,z:zA-e8}); // au centre du trou, à la hauteur d'entrée
  const a1=add({r:0,x:lx,y:c.y-rc,z:zA-e8},0,[0,-rp]); if(on)a1.cmp='G41';
  add({r:0,x:c.x+R,y:c.y,z:zA,arc:{i:0,j:rc,cw:false}},kL);
  let a=0;
  for(let q=1;q<=nq;q++){
    const b=q*Math.PI/2;
    add({r:0,x:c.x+R*Math.cos(b),y:c.y+R*Math.sin(b),z:zA+(zB-zA)*q/nq,arc:{i:-R*Math.cos(a),j:-R*Math.sin(a),cw:false}},kW);
    a=b;
  }
  const ex=c.x+R*Math.cos(a),ey=c.y+R*Math.sin(a),ux=Math.cos(a),uy=Math.sin(a);
  const ocx=c.x+(R-rc)*ux,ocy=c.y+(R-rc)*uy;
  add({r:0,x:ocx-rc*uy,y:ocy+rc*ux,z:zB+e8,arc:{i:ocx-ex,j:ocy-ey,cw:false}},kL);
  const d1=add({r:0,x:c.x,y:c.y,z:zB+e8}); if(on)d1.cmp='G40';
}
function faoThMillSegs(zBot,zTop,pit,rows,lh){
  // Tronçons [zA, zB, nq] dans l'ordre d'usinage. Mono-dent : une hélice continue de zBot (+ pas/8) jusqu'à
  // ce que la dent sorte par le dessus ; multi-dents : un tour (4 quarts) par tronçon, tronçons espacés de
  // (nr − 1) pas — une rangée de recouvrement, départs à un nombre entier de pas (même hélice).
  const z0=zBot+pit/8,out=[];
  if(rows<=1){
    const nq=Math.max(4,Math.ceil((zTop-z0)/pit*4-1e-9)),z1=z0+nq*pit/4;
    out.push(lh?[z1,z0,nq]:[z0,z1,nq]);
    return out;
  }
  const step=(rows-1)*pit;let z=z0,k=0;
  for(;;){ out.push(lh?[z+pit,z,4]:[z,z+pit,4]); if(z+rows*pit>=zTop-1e-6||++k>500)break; z+=step; }
  if(lh)out.reverse();
  return out;
}
function faoGenThMillPlan(plan,toolD,op,secuAbs,tool,toolDN){
  const moves=[],rt=toolD/2,rows=faoThMillRows(tool),nP=faoThMillPasses(op),comp=faoHelixComp(op);
  const cc=faoDCorVal(op&&op.coteCor)/2; // + = filet plus grand (au Ø) : dernière passe seulement
  const rp=(+toolDN>0?+toolDN:toolD)/2;
  const skip=[];
  plan.forEach(function(p){
    const g=p.th?faoThGeom(p.th):null;
    if(!g||g.cone){skip.push(p);return;}
    const pit=g.p; // pas du FILET (une multi-dents d'un autre pas est signalée dans la fiche)
    const Rn=(g.D-toolD)/2,Rmin=(g.D1-toolD)/2;
    if(!(Rmin>0.02)||!(Rn>Rmin)){skip.push(p);return;} // fraise trop grosse pour le Ø mineur
    const s=Math.max(+secuAbs||0,p.rfp+2);
    const segs=faoThMillSegs(p.zTip,p.rfp,pit,rows,!!p.th.lh);
    moves.push({r:1,x:p.x,y:p.y,z:s});
    moves.push({r:1,x:p.x,y:p.y,z:p.rfp+1});
    for(let k=1;k<=nP;k++){
      const last=k===nP,R=Rmin+(Rn-Rmin)*k/nP+(last?cc:0);
      if(!(R>0.02))continue;
      segs.forEach(function(sg){ faoThMillSeg(moves,p,R,sg[0],sg[1],sg[2],pit,last?comp:'off',rp); });
    }
    moves.push({r:1,x:p.x,y:p.y,z:s});
  });
  if(skip.length)moves.thSkip=skip.length;
  return moves;
}
function faoThMillToolD(g){
  // Ø de la fraise créée : 90 % du Ø mineur (M6 → 4,4 ; M8 → 5,9 ; M10 → 7,5 ; M12 → 9,0), 16 au plus
  return Math.max(0.5,Math.min(16,Math.floor(g.D1*0.9*10)/10));
}
function faoThMillTool(setup,op){
  // Fraise à fileter de la bibliothèque qui entre dans le Ø mineur (≥ 45 % du Ø nominal) : multi-dents du
  // pas du filet d'abord, sinon mono-dent ; la plus grosse. Sinon création d'une multi-dents du pas.
  const h0=(op.holes||[]).find(function(h){return h.thread;});
  if(!h0)return null;
  const g=faoThGeom(h0.thread);if(!g)return null;
  const tools=setup.tools||(setup.tools=[]);
  const ok=function(x){return x&&x.kind==='thmill'&&+x.d<g.D1-0.1&&+x.d>=0.45*g.D&&(faoThMillRows(x)===1||Math.abs(+x.p-g.p)<1e-6);};
  const cur=faoToolById(setup,op.toolId);
  if(ok(cur))return null;
  const c=tools.filter(ok).sort(function(a,b){return (faoThMillRows(b)>1)-(faoThMillRows(a)>1)||+b.d-(+a.d);});
  let t=c[0],made=false;
  if(!t){
    const D=faoThMillToolD(g),n=tools.reduce(function(m,x){return Math.max(m,+x.num||0);},0)+1;
    const nr=Math.max(2,Math.ceil(1.5*g.D/g.p));
    t={id:'T'+n+'_'+Date.now().toString(36),num:n,name:'Fraise à fileter D'+D+' pas '+String(g.p).replace('.',','),kind:'thmill',d:D,p:g.p,nr:nr,cornerR:0,flutes:D>=6?4:3,vc:100,fz:0.04,mat:'Carbure'};
    tools.push(t);made=true;
  }
  op.toolId=t.id;delete op.cut;
  return {tool:t,made:made};
}
function faoThMillRows_ui(setup,op,rd,d){
  // Fiche de l'opération « Filetage à la fraise » : longueur filetée, passes radiales, correcteur, résumé
  const t=faoToolById(setup,op.toolId);
  rd.appendChild(faoLab('Longueur filetée'));
  rd.appendChild(faoNumFx(op,'tapLen',(+op.tapLen)||0,function(v){op.tapLen=Math.max(0,v);},52,0.5,'Longueur filetée depuis le dessus (mm) — 0 = longueur de la fonction Perçage, sinon profondeur du trou − 2 pas'));
  rd.appendChild(faoLab('Passes'));
  rd.appendChild(faoNumFx(op,'thPasses',faoThMillPasses(op),function(v){const n=Math.round(v);if(n>1)op.thPasses=Math.min(10,n);else delete op.thPasses;},40,1,
    'Passes radiales : la profondeur du filet est prise en plusieurs fois, régulièrement, du Ø mineur au Ø nominal (2 ou 3 pour un gros pas ou une matière dure). 1 = filet fait en une passe.'));
  rd.appendChild(faoLab('Correcteur'));
  rd.appendChild(faoSel([['off','Aucun'],['wear','Usure (G41)'],['control','Machine (G41)']],faoHelixComp(op),
    function(v){if(v==='wear'||v==='control')op.helixComp=v;else delete op.helixComp;},
    'Correcteur d’outil de la dernière passe — Aucun : centre de la fraise programmé · Usure : G41, trajectoire au centre de la fraise, la CN ne corrige que l’usure (filet trop serré au tampon : rayon négatif dans la table) · Machine : G41, trajectoire au Ø nominal, la CN décale du rayon de la table d’outils. Entrée G41 et sortie G40 dans le trou.'));
  // V1.3.38 : correction de Ø de l'opération, comme l'alésage fraisé (Fred, 03/12 : « correction comme pour les alésages »)
  if(faoToolDCorOk(t)){
    rd.appendChild(faoLab('Correction Ø'));
    rd.appendChild(faoNumFx(op,'dCor',faoDCorVal(op.dCor),function(v){const c=faoDCorVal(v);if(c)op.dCor=c;else delete op.dCor;},60,0.005,
      'Correction du Ø de la fraise à fileter pour CETTE opération (mm, + ou −), sans toucher au correcteur de la machine. + : la fraise est vue plus grosse, le filet sort plus serré ; − : vue plus petite, le filet sort plus grand. Même valeur que « Correction Ø » de l’onglet Outil, ajoutée à celle de la fiche de l’outil.'));
  }
  const h0=(op.holes||[]).find(function(h){return h.thread;}),g=h0?faoThGeom(h0.thread):null;
  const nt=document.createElement('span');nt.className='fao-meta';
  const fr=function(v,n){return String(+(+v).toFixed(n||3)).replace('.',',');};
  if(!h0)nt.textContent='⚠ aucun trou fileté sélectionné (fonction Perçage taraudée, ou « Taraudé M… » choisi dans la liste)';
  else if(!g||g.cone)nt.textContent='⚠ filet '+holeThreadLabel(h0.thread)+' conique : pas de filetage à la fraise (taraud)';
  else if(t.kind!=='thmill')nt.textContent='⚠ T'+t.num+' n’est pas une fraise à fileter';
  else{
    const rows=faoThMillRows(t),D=(typeof faoOpToolD==='function')?faoOpToolD(op,t):+t.d; // Ø de calcul (correction comprise)
    if(!(D<g.D1-0.02))nt.textContent='⚠ fraise Ø'+fr(D)+' trop grosse : elle doit entrer dans le Ø mineur '+fr(g.D1)+' du '+holeThreadLabel(h0.thread);
    else nt.textContent=holeThreadLabel(h0.thread)+' · Ø'+fr(D)+(rows>1?(' · '+rows+' dents'):' mono-dent')+' · G3 '+(h0.thread.lh?'descendant':'montant')+' · F centre × '+fr(faoThMillFeedK(op,t),2);
    nt.title='Fraise Ø'+fr(D)+(rows>1?(', '+rows+' rangées de dents de pas '+fr(t.p)+' : un tour d’hélice par tronçon'):', mono-dent : une hélice continue sur toute la longueur')+
      ' · rayon de trajectoire '+fr((g.D-D)/2)+' · en avalant (G3) '+(h0.thread.lh?'de haut en bas (filet à gauche)':'de bas en haut (filet à droite)')+
      ' · avance de la fiche ramenée au centre de la fraise : × (Ø'+fr(g.D)+' − Ø'+fr(D)+') / Ø'+fr(g.D)+' = × '+fr(faoThMillFeedK(op,t),3);
    if(rows>1&&Math.abs(+t.p-g.p)>1e-6){const w=document.createElement('div');w.className='fao-note';w.textContent='⚠ La fraise T'+t.num+' a des dents de pas '+fr(t.p)+' : le filet '+holeThreadLabel(h0.thread)+' demande le pas '+fr(g.p)+'.';d.appendChild(w);}
  }
  rd.appendChild(nt);
}
