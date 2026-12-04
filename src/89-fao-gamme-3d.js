// FAO — V1.5.7 : GAMME 3D (Fred, 04/12 : « et si tu me créais une gamme pour l'ébauche 3D, la
// finition et les finitions pour finir le côté d'une pièce, sans les perçages qui sont déjà
// automatisés ? À chaque opération, un outil dédié ! » ; « Fenêtre de choix et surtout de
// création d'outil »).
// Bouton « Fraisage auto » (ruban FAO, catégorie Automatique ; « ⚙ Fraisage auto » de la barre + Usinage) : la pièce du posage est lue (faoG3Analyse), des
// outils sont proposés d'après elle (faoG3Propose), la fenêtre « Gamme 3D » (faoG3Dlg) les montre
// opération par opération — outil de la bibliothèque ou outil NEUF à créer (type, Ø, rayon, dents)
// —, puis faoG3Build pose, dans l'ordre d'atelier :
//   1. Ébauche 3D        grosse fraise plate, matière laissée sur parois et fonds ;
//   2. Reprise d'ébauche  (si la grosse fraise laisse trop dans les coins) fraise plus petite,
//                         brut restant : ne repasse que là où il reste de la matière ;
//   3. Finition de l'ébauche (V1.5.9, Fred : « Remplacer » la Finition des parois par ses
//                         réglages de MERLIN-45-001) fraise de finition de la dernière ébauche
//                         (op.finTool → opération liée, faoFinSync) : un tour des parois à chaque
//                         fond, le fond s'il en reste, sans refaire les tours déjà faits plus bas
//                         (V1.5.8) ; anneaux, une seule entrée ;
//   4. Finition 3D        fonds et formes, crêtes constantes : fraise plate (fonds plats),
//                         torique (congés de fond) ou boule (formes gauches) ;
//   5. Parois · manques   (si des coins sont plus serrés que la fraise de finition) petite fraise,
//                         seulement là où il reste de la matière (façon MERLIN-45 : Ø4 puis Ø2).
// Bas des opérations : 2 mm sous la pièce (réglage de Fred), sans descendre sous le brut.
// Chaque opération a son propre outil. Les perçages ne sont pas touchés (gamme de perçage).
const FAO_G3_RC=[0.2,0.5,1,1.5,2,2.5,3,4,5,6]; // rayons de coin des toriques proposées
const FAO_G3_NOMS={eb:'Ébauche 3D',rep:'Reprise d’ébauche',fin:'Finition 3D',par:'Finition des parois',man:'Parois · manques'};
const FAO_G3_KINDS=[['flat','Fraise plate'],['bull','Fraise torique'],['ball','Fraise boule']];
function faoG3StdLE(max){
  // plus grand Ø standard ≤ max (sinon le plus petit)
  const L=(typeof FAO_MILL_STD!=='undefined')?FAO_MILL_STD:[1,2,3,4,5,6,8,10,12,16,20];
  let v=L[0];
  for(let i=0;i<L.length;i++)if(L[i]<=max+1e-9)v=L[i];
  return v;
}
function faoG3Name(t){
  const d=+(+t.d).toFixed(2),r=+(+t.cornerR||0).toFixed(2);
  if(t.kind==='ball')return 'Boule D'+d;
  if(t.kind==='bull')return 'Torique D'+d+' R'+r;
  return 'Fraise D'+d;
}
/* ----- lecture de la pièce, dans le repère du posage actif -----
   rCoin : plus petit rayon de coin intérieur vertical (portion de cylindre concave d'axe Z) ;
   rFond : plus petit rayon concave des formes (congé de fond, torique, sphère) ;
   formes : faces ni horizontales ni verticales (congés, dépouilles, formes) ; gauche : formes
   libres (B-spline, sphère…) ; hParoi : plus haute paroi verticale ; box : boîte du modèle.
   Trous et pions entiers (cylindres et cônes d'axe Z complets) : laissés aux perçages. */
function faoG3Analyse(setup){
  const A={rCoin:1/0,rFond:1/0,formes:false,gauche:false,hParoi:0,box:null,nFaces:0};
  try{A.box=faoModelBox(setup);}catch(e){A.box=null;}
  let shapes=[];
  try{shapes=faoHoleShapes();}catch(e){shapes=[];}
  if(!shapes.length||typeof occt==='undefined'||!occt)return A;
  // boîte exacte de la pièce dans le repère du posage (la boîte d'affichage peut manquer)
  try{
    const bb=new occt.Bnd_Box_1();
    shapes.forEach(function(sh){try{occt.BRepBndLib.AddOptimal(sh,bb,true,false);}catch(e){occt.BRepBndLib.Add(sh,bb,true);}}); // boîte précise (sans la tolérance)
    if(!bb.IsVoid()){const a=bb.CornerMin(),b=bb.CornerMax();A.box={x0:a.X(),y0:a.Y(),z0:a.Z(),x1:b.X(),y1:b.Y(),z1:b.Z()};occDispose([a,b]);}
    bb.delete();
  }catch(e){}
  const T=occt.GeomAbs_SurfaceType,REV=occt.TopAbs_Orientation.TopAbs_REVERSED;
  const full=function(ad){return Math.abs(ad.LastUParameter()-ad.FirstUParameter())>=2*Math.PI-0.01;};
  const zSpan=function(f){
    let bb=null;
    try{bb=new occt.Bnd_Box_1();occt.BRepBndLib.Add(f,bb,true);const a=bb.CornerMin(),b=bb.CornerMax(),h=b.Z()-a.Z();occDispose([a,b]);return h;}
    catch(e){return 0;}finally{try{if(bb)bb.delete();}catch(e){}}
  };
  shapes.forEach(function(sh){
    let ex=null;
    try{ex=new occt.TopExp_Explorer_2(sh,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);}catch(e){return;}
    while(ex.More()){
      let f=null,ad=null;const tmp=[];
      try{
        f=occFaceCur(ex);A.nFaces++;
        ad=new occt.BRepAdaptor_Surface_2(f,true);
        const ty=ad.GetType(),rev=f.Orientation_1()===REV;
        // côté de la matière lu sur la face (cf. faoHolesDetect0) : vrai = creux (concave)
        const creux=function(P3){tmp.push(P3);return P3.Direct()===rev;};
        if(ty===T.GeomAbs_Plane){
          const pl=ad.Plane(),ax=pl.Axis(),D=ax.Direction();tmp.push(pl,ax,D);
          const nz=Math.abs(D.Z());
          if(nz<1e-4)A.hParoi=Math.max(A.hParoi,zSpan(f));
          else if(nz<0.9999)A.formes=true; // plan incliné (dépouille, chanfrein)
        }else if(ty===T.GeomAbs_Cylinder){
          const c=ad.Cylinder(),ax=c.Axis(),D=ax.Direction();tmp.push(c,ax,D);
          const dz=Math.abs(D.Z()),r=c.Radius(),cx=creux(c.Position());
          if(dz>0.9999){
            if(!full(ad)){ if(cx)A.rCoin=Math.min(A.rCoin,r); A.hParoi=Math.max(A.hParoi,zSpan(f)); }
          }else{ A.formes=true; if(cx)A.rFond=Math.min(A.rFond,r); }
        }else if(ty===T.GeomAbs_Cone){
          const c=ad.Cone(),ax=c.Axis(),D=ax.Direction();tmp.push(c,ax,D);
          if(!(Math.abs(D.Z())>0.9999&&full(ad)))A.formes=true;
        }else if(ty===T.GeomAbs_Torus){
          const t=ad.Torus();tmp.push(t);
          A.formes=true; if(creux(t.Position()))A.rFond=Math.min(A.rFond,t.MinorRadius());
        }else if(ty===T.GeomAbs_Sphere){
          const s=ad.Sphere();tmp.push(s);
          A.formes=true;A.gauche=true; if(creux(s.Position()))A.rFond=Math.min(A.rFond,s.Radius());
        }else{ A.formes=true;A.gauche=true; } // B-spline, Bézier, révolution, extrusion…
      }catch(e){}
      try{if(ad)ad.delete();}catch(e){}
      occDispose(tmp);occFree(f);
      ex.Next();
    }
    try{ex.delete();}catch(e){}
  });
  return A;
}
/* ----- outils proposés d'après la pièce ----- */
function faoG3Propose(setup,A){
  const B=A.box,larg=B?Math.min(B.x1-B.x0,B.y1-B.y0):100;
  const rc=A.rCoin,rf=A.rFond;
  const Deb=faoG3StdLE(Math.max(6,Math.min(16,larg/5)));
  const hp=A.hParoi>0?A.hParoi:(B?B.z1-B.z0:10);
  // parois : fraise rigide pour la hauteur des parois (≈ hauteur / 4, entre 3 mm et 0,7 × l'ébauche) ;
  // les coins plus serrés qu'elle sont laissés aux manques (rayon ≤ 0,8 × rayon du coin)
  const Dpar=faoG3StdLE(Math.max(3,Math.min(Deb*0.7,hp/4)));
  // coins plus serrés que la fraise des parois : finition des manques à la petite fraise
  const man=(isFinite(rc)&&rc<Dpar/2-1e-6)?{kind:'flat',d:faoG3StdLE(Math.max(1,1.6*rc)),r:0}:null;
  // reprise : l'ébauche laisse (R − r)(√2 − 1) dans un coin à 90° (r = coin, ou fraise des parois) ;
  // posée au-delà de 0,5 mm, avec une fraise moitié de l'ébauche
  let rep=null;
  const rEff=isFinite(rc)?Math.max(rc,Dpar/2):1/0;
  if(isFinite(rEff)&&(Deb/2-rEff)*(Math.SQRT2-1)>0.5){
    const Dr=Math.max(Dpar,faoG3StdLE(Deb/2));
    if(Dr<Deb)rep={kind:'flat',d:Dr,r:0};
  }
  // finition 3D : plate (fonds plats), torique (congés de fond), boule (formes gauches)
  let fin;
  const Dfin=faoG3StdLE(Deb*0.75);
  if(!A.formes)fin={kind:'flat',d:Dfin,r:0};
  else{
    let R=0;
    if(isFinite(rf))FAO_G3_RC.forEach(function(x){if(x<=rf+1e-9)R=x;});
    if(!A.gauche&&isFinite(rf)&&R>0&&Dfin>=2*R+1)fin={kind:'bull',d:Dfin,r:R};
    else{
      const Db=faoG3StdLE(Math.min(Deb*0.75,10,isFinite(rf)?2*rf:1/0));
      fin={kind:'ball',d:Db,r:Db/2};
    }
  }
  // bas des opérations : 2 mm sous la pièce (bord du bas fini), jamais sous le brut
  return {zbot:B?Math.round(B.z0*100)/100-2:null,man:man,eb:{kind:'flat',d:Deb,r:0},rep:rep,fin:fin,par:{kind:'flat',d:Dpar,r:0},
    laisse:0.25,laisseFond:0,hp:hp,paliers:1,ztopM:B?Math.round(B.z1*1000)/1000:null};
}
// paliers en Z des parois : une passe par 2,5 × Ø de hauteur
function faoG3Paliers(h,D){ return Math.max(1,Math.min(10,Math.ceil(h/(2.5*Math.max(0.5,+D||1))-1e-3))); }
// pas de la finition 3D selon l'outil (crête faible sur les formes)
function faoG3Step(t){
  const D=+t.d||6,R=+t.cornerR||0;
  if(t.kind==='ball')return +Math.max(0.1,Math.min(1,D*0.1)).toFixed(2);
  if(t.kind==='bull')return +Math.max(0.2,Math.min(D*0.25,R*0.6)).toFixed(2);
  return +Math.max(0.5,D*0.5).toFixed(2);
}
/* ----- outil d'une ligne : un de la bibliothèque, ou un neuf ----- */
function faoG3Match(setup,p,taken){
  // outil identique déjà dans la bibliothèque, pas encore pris par une opération (posage ou gamme)
  return (setup.tools||[]).find(function(t){
    if(!t||taken.indexOf(t.id)>=0)return false;
    const k=t.kind||'flat';
    if(k!==p.kind||Math.abs(+t.d-p.d)>0.01)return false;
    return p.kind!=='bull'||Math.abs((+t.cornerR||0)-p.r)<0.01;
  })||null;
}
function faoG3Create(setup,p){
  const tools=setup.tools||(setup.tools=[]);
  const n=tools.reduce(function(m,x){return Math.max(m,+x.num||0);},0)+1;
  faoG3Create.k=(faoG3Create.k||0)+1;
  const d=+p.d,fin=p.role!=='eb'&&p.role!=='rep';
  const t={id:'T'+n+'_'+Date.now().toString(36)+faoG3Create.k.toString(36),num:n,kind:p.kind,d:d,
    cornerR:p.kind==='ball'?d/2:(p.kind==='bull'?+p.r:0),
    flutes:Math.max(1,Math.round(+p.z)||(p.kind==='ball'?2:(fin?4:3))),
    vc:fin?250:200,fz:+(Math.max(0.01,Math.min(0.1,d*(fin?0.004:0.006)))).toFixed(3)};
  t.name=faoG3Name(t);
  // fraise de finition de l'ébauche : coupe sur toute la hauteur des parois (MERLIN : Ø4, lc 25)
  if(p.role==='par'&&+p.hp>0)t.lc=Math.max(Math.round(d*2.5*10)/10,Math.ceil((+p.hp+3)/5)*5);
  tools.push(t);
  return t;
}
/* ----- lignes de la gamme (proposition) ----- */
function faoG3Rows(setup,P){
  const rows=[
    {role:'eb',titre:'Ébauche 3D',aide:'Débourrage de toute la pièce, matière laissée sur parois et fonds',p:P.eb,on:true},
    {role:'rep',titre:'Reprise d’ébauche',aide:'Fraise plus petite, seulement là où l’ébauche a laissé de la matière (coins serrés)',
      p:P.rep||{kind:'flat',d:faoG3StdLE(P.eb.d*0.5),r:0},on:!!P.rep},
    {role:'par',titre:'Finition de l’ébauche',aide:'Juste après l’ébauche : un tour des parois à chaque fond (et le fond s’il en reste), sans refaire les tours déjà faits plus bas',p:P.par,on:true},
    {role:'fin',titre:'Finition 3D',aide:'Fonds et formes, crêtes constantes',p:P.fin,on:true},
    {role:'man',titre:'Parois · manques',aide:'Petite fraise, seulement les coins que la fraise de finition n’atteint pas',
      p:P.man||{kind:'flat',d:faoG3StdLE(Math.max(1,P.par.d/2)),r:0},on:!!P.man}];
  // outil dédié : jamais un outil déjà pris par une opération du posage ni par une autre ligne
  const taken=(setup.ops||[]).map(function(o){return o&&o.toolId;}).filter(Boolean);
  rows.forEach(function(r){
    const m=r.on?faoG3Match(setup,r.p,taken):null;
    r.toolId=m?m.id:'';
    if(m)taken.push(m.id);
    r.make={kind:r.p.kind,d:r.p.d,r:r.p.r,z:0,role:r.role,hp:P.hp};
  });
  return rows;
}
/* ----- pose des opérations ----- */
function faoG3Build(setup,rows,P){
  const made=[];
  const B=faoStock();
  // bas : 2 mm sous la pièce (forme exacte), jamais sous le brut. Cote fixe : la référence « Bas du
  // modèle » retombe sur le bas du brut quand la pièce n'est pas affichée (−2 dans la prise d'étau)
  const zb=(P.zbot!=null&&isFinite(P.zbot))?P.zbot:B.z0;
  // haut : dessus de la pièce si un surfaçage actif la met déjà à cote (MERLIN), sinon dessus du brut
  const surf=(setup.ops||[]).some(function(o){return o&&o.type==='facing'&&o.on!==false;});
  const zt=(surf&&P.ztopM!=null&&isFinite(P.ztopM))?Math.min(B.z1,P.ztopM):B.z1;
  const bas=function(op){ op.ztop=zt; op.zbot=Math.min(zt,Math.max(B.z0,zb)); };
  // finition de l'ébauche posée : matière des fonds réglée à part (0 = fonds à la cote par l'ébauche,
  // la finition ne fait que les parois ; > 0 = la finition fait les parois ET le fond, op.finFond)
  const finOn=rows.some(function(r){return r.on&&r.role==='par';})&&rows.some(function(r){return r.on&&(r.role==='eb'||r.role==='rep');});
  let ebLast=null,finEb=null;
  rows.forEach(function(r){
    if(!r.on)return;
    let t=r.toolId?faoToolById(setup,r.toolId):null;
    if(!t)t=faoG3Create(setup,r.make);
    const D=+t.d||6;
    if(r.role==='par'&&ebLast){ finEb={parent:ebLast,tool:t}; return; } // fraise de finition de l'ébauche
    let op;
    if(r.role==='eb'||r.role==='rep'){
      op=faoOpDefaults('rough3d');
      // réglages de l'ébauche de Fred sur MERLIN-45-001 (Ø6 : prises de 2 mm, 0,25 sur les parois,
      // fonds à 0, une mini-passe, anneaux, une seule entrée)
      const tiers=Math.max(0.5,Math.round(D/3*2)/2);
      op.radial=P.laisse;op.axial=finOn?(+P.laisseFond>0?+P.laisseFond:0):P.laisse;
      op.ae=tiers;op.ap=Math.min(5,tiers);op.minipasses=1;
      op.arrondi=+Math.min(2,D*0.25).toFixed(2);
      op.mode='anneaux';op.uneEntree=true;
      if(r.role==='rep')op.brut='restant';
    }else{
      op=faoOpDefaults('geofinish');
      op.laisse=0;op.radial=0;op.axial=0;
      // sans ébauche cochée : finition des parois classique ; manques : brut restant
      if(r.role==='par'||r.role==='man'){ op.traj='parois'; const n=r.role==='par'?P.paliers:faoG3Paliers(P.hp,D); if(n>1)op.finPaliers=n; if(r.role==='man')op.brut='restant'; }
      else op.step=faoG3Step(t);
    }
    op.toolId=t.id;bas(op);op.g3=r.role;
    setup.ops.push(op);made.push(op);
    if(r.role==='eb'||r.role==='rep')ebLast=op;
  });
  if(finEb){
    // la dernière ébauche (reprise comprise) porte la fraise de finition : opération liée juste après
    finEb.parent.finTool=finEb.tool.id;
    if(P.paliers>1)finEb.parent.finPaliers=P.paliers;
    faoFinSync(setup);
    const C=setup.ops.find(function(o){return o&&o.finDe===finEb.parent.id;});
    if(C)made.push(C);
  }
  return made.sort(function(a,b){return setup.ops.indexOf(a)-setup.ops.indexOf(b);});
}
/* ----- fenêtre « Fraisage auto » ----- */
function faoG3Dlg(setup,A,P,rows,done){
  const mk=function(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;};
  const bg=mk('div','mffDlgBg'),d=mk('div','mffDlg fao-imp fao-g3');
  d.appendChild(mk('div','fao-imp-t','Fraisage auto'));
  const fr=function(v){return (+v.toFixed(2)).toString().replace('.',',');};
  const lu=[];
  lu.push(isFinite(A.rCoin)?('plus petit coin intérieur R'+fr(A.rCoin)):'aucun coin intérieur arrondi');
  if(A.formes)lu.push(A.gauche?'formes gauches':(isFinite(A.rFond)?('congés de fond R'+fr(A.rFond)):'formes inclinées'));
  else lu.push('fonds plats');
  if(A.hParoi>0)lu.push('parois jusqu’à '+fr(A.hParoi)+' mm');
  d.appendChild(mk('div','fao-imp-s','Pièce lue : '+lu.join(', ')+'. Un outil par opération : pris dans la bibliothèque, ou créé avec les cotes ci-dessous. Les perçages ne sont pas touchés.'));
  const L=mk('div','fao-imp-list');d.appendChild(L);
  const num=function(v,w,step,on){const e=mk('input','fao-num');e.type='number';e.step=step;e.min=0;e.value=v;e.style.width=w+'px';e.oninput=function(){on(+e.value);};return e;};
  const opts=(setup.tools||[]).filter(function(t){return t&&(!t.kind||t.kind==='flat'||t.kind==='bull'||t.kind==='ball');});
  rows.forEach(function(r){
    const box=mk('div','fao-g3-row');
    const head=mk('label','fao-imp-it'),tx=mk('div','fao-imp-x');
    const cb=mk('input');cb.type='checkbox';cb.checked=r.on;
    const nm=mk('div','fao-imp-n');nm.appendChild(cb);nm.appendChild(document.createTextNode(' '+r.titre));
    tx.appendChild(nm);tx.appendChild(mk('div','fao-imp-d',r.aide));head.appendChild(tx);
    const sl=mk('select','fao-sel');
    const oNew=mk('option','');oNew.value='';sl.appendChild(oNew);
    opts.forEach(function(t){const o=mk('option','','T'+t.num+' '+(t.name||faoG3Name(t)));o.value=t.id;sl.appendChild(o);});
    sl.value=r.toolId||'';
    head.appendChild(sl);box.appendChild(head);
    // création d'outil : type, Ø, rayon de coin, nombre de dents
    const cr=mk('div','fao-g3-new');
    const sK=mk('select','fao-sel');FAO_G3_KINDS.forEach(function(k){const o=mk('option','',k[1]);o.value=k[0];sK.appendChild(o);});
    sK.value=r.make.kind;
    const lab=function(t){return mk('span','fao-lab',t);};
    const iD=num(r.make.d,58,0.5,function(v){if(v>0)r.make.d=v;sync();});
    const iR=num(r.make.r,48,0.1,function(v){if(v>=0)r.make.r=v;sync();});
    const zDef=r.make.kind==='ball'?2:(r.role==='eb'||r.role==='rep'?3:4);
    const iZ=num(r.make.z||zDef,40,1,function(v){r.make.z=Math.max(1,Math.round(v)||zDef);});
    const lR=lab('R');
    [lab('Créer'),sK,lab('Ø'),iD,lR,iR,lab('dents'),iZ].forEach(function(e){cr.appendChild(e);});
    box.appendChild(cr);
    sK.onchange=function(){r.make.kind=sK.value;if(r.make.kind==='bull'&&!(r.make.r>0))r.make.r=Math.min(1,r.make.d/4);iR.value=r.make.r;sync();};
    const sync=function(){
      if(r.make.kind==='bull'&&r.make.r*2>=r.make.d){r.make.r=+(r.make.d/4).toFixed(2);iR.value=r.make.r;}
      const t={kind:r.make.kind,d:r.make.d,cornerR:r.make.kind==='ball'?r.make.d/2:r.make.r};
      oNew.textContent='Créer : '+faoG3Name(t)+' (neuf)';
      lR.style.display=iR.style.display=r.make.kind==='bull'?'':'none';
      r.toolId=sl.value;
      cr.style.display=(!r.on||sl.value)?'none':'';
      box.style.opacity=r.on?'':'0.55';sl.disabled=!r.on;
    };
    sl.onchange=sync;cb.onchange=function(){r.on=cb.checked;sync();};
    sync();
    L.appendChild(box);
  });
  // réglages communs
  const st=mk('div','fao-imp-list');d.appendChild(st);
  const rowN=function(label,tip,inp){const row=mk('label','fao-imp-it'),tx=mk('div','fao-imp-x');tx.appendChild(mk('div','fao-imp-n',label));tx.appendChild(mk('div','fao-imp-d',tip));row.appendChild(tx);row.appendChild(inp);st.appendChild(row);};
  rowN('Matière laissée par l’ébauche','mm, sur les parois (et sur les fonds si la finition de l’ébauche est décochée)',num(P.laisse,58,0.05,function(v){if(v>=0)P.laisse=Math.min(5,v);}));
  rowN('Matière laissée sur les fonds','mm — 0 : l’ébauche fait les fonds à la cote, la finition de l’ébauche ne fait que les parois ; plus de 0 : elle fait les parois et le fond',num(P.laisseFond,58,0.05,function(v){if(v>=0)P.laisseFond=Math.min(5,v);}));
  rowN('Paliers de la finition','1 = une passe à chaque fond (sans refaire les tours déjà faits plus bas), 2 = deux passes en Z… (la fraise des manques a les siens, selon son Ø)',num(P.paliers,48,1,function(v){P.paliers=Math.max(1,Math.min(50,Math.round(v)||1));}));
  const rowB=mk('div','mffBtns');
  const bC=mk('button','','Annuler'),bOk=mk('button','primary','Créer la gamme'),sp=mk('span','fao-imp-sp');
  const close=function(){try{document.removeEventListener('keydown',key,true);}catch(e){}try{bg.remove();}catch(e){}};
  const ok=function(){close();done();};
  const key=function(e){
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close();}
    else if(e.key==='Enter'&&!(e.target&&(e.target.tagName==='SELECT'||e.target.tagName==='INPUT'))){e.preventDefault();e.stopPropagation();ok();}
  };
  bC.onclick=close;bOk.onclick=ok;
  [sp,bC,bOk].forEach(function(b){rowB.appendChild(b);});
  d.appendChild(rowB);bg.appendChild(d);document.body.appendChild(bg);
  try{document.addEventListener('keydown',key,true);}catch(e){}
  try{bOk.focus();}catch(e){}
  return bg;
}
/* ----- entrée : bouton « Fraisage auto » ----- */
function faoG3New(setup){
  setup=setup||faoSetup();
  if(!setup)return null;
  if(typeof tourIs==='function'&&tourIs(setup)){try{faoViewerMsg('Posage tour : le fraisage auto va dans un posage de fraisage — choisissez-en un dans l’arbre FAO.');}catch(e){}return null;}
  const A=faoG3Analyse(setup),P=faoG3Propose(setup,A),rows=faoG3Rows(setup,P);
  const run=function(){
    faoSnapshot('fraisage auto');
    const made=faoG3Build(setup,rows,P);
    faoChanged();
    try{if(made.length)faoSelectOp(setup.id,made[0].id);}catch(e){}
    try{faceEl.textContent='Fraisage auto créé : '+made.map(function(o){const t=faoToolById(setup,o.toolId);return faoOpShortLabel(o)+' (T'+(t?t.num:'?')+' '+(t?t.name:'')+')';}).join(' → ')+'.';}catch(e){}
    return made;
  };
  if(typeof document==='undefined'||!document.body||faoG3New.off)return run();
  faoG3Dlg(setup,A,P,rows,run);
  try{faceEl.textContent='Fraisage auto : choisissez ou créez l’outil de chaque opération, puis « Créer la gamme ».';}catch(e){}
  return null;
}
