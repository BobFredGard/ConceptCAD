/* ================================================================
   FAO — ONGLET FINITION, LE MÊME POUR TOUTES LES OPÉRATIONS (V1.35.12)
   (Fred, 22/12 : « ce n'est pas logique et tous les menus ne se ressemblent pas […] Tous les onglets Finition
   doivent avoir le même visage, donc la même interface » ; maquette validée « Oui, vas-y »).
   Dans l'ordre : ce qu'on usine (ébauche puis finition, l'une ou l'autre), la fraise de finition, les parois
   (nombre de passes × épaisseur par passe), le fond (idem), et la mesure avant les dernières passes. L'ébauche
   laisse d'elle-même le total. Réglages : faoFinCfg / faoFinRegle (src/88-fao-10-etat.js).
   ================================================================ */
function faoFinitionRows(d,setup,op){
  const tool=faoToolById(setup,op.toolId),slot=faoToolIsSlot(tool),ct=faoContourProfil(op),tr=op.type==='troch',t3=faoFin3D(op),pi=faoPocketIsl(op);
  const F=faoFinCfg(op),actif=F.murs.on||F.fond.on,mes=!slot;
  const fr=function(v){ return String(+(+v).toFixed(3)).replace('.',','); };
  const maj=function(){ faoFinSync(setup); faoChanged(); };
  const check=function(row,on,lab,tip,fn,type,nom){
    const l=document.createElement('label'); l.className='fao-check'; l.title=tip;
    const i=document.createElement('input'); i.type=type||'checkbox'; if(nom)i.name=nom; i.checked=!!on; i.title=tip;
    i.onchange=function(){ faoSnapshot(lab); fn(i.checked); maj(); };
    l.appendChild(i); const s=document.createElement('span'); s.textContent=lab; l.appendChild(s); row.appendChild(l); return i;
  };
  const court=function(i,w){ i.style.cssText+=';width:'+w+'px;min-width:0;flex:none;'; return i; }; // la phrase « 2 passes de 0,1 » tient sur une ligne
  const meta=function(row,t){ const s=document.createElement('span'); s.className='fao-meta'; s.textContent=t; row.appendChild(s); };
  d.appendChild(faoH('Finition (mm)'));
  if(actif&&!slot){
    // --- ce que fait le programme
    const su=faoSeul(op),r=faoRow(),nom='fin-usiner-'+op.id;
    const regle=function(v){ return function(){ if(v){ if(t3)faoFinNeuf(op,F); op.seul=v; } else delete op.seul; }; };
    check(r,!su,'Ébauche puis finition','Le programme fait l’ébauche, puis la finition. Un arrêt optionnel M1 les sépare : il n’agit que si « arrêt optionnel » est enclenché au pupitre.',regle(''),'radio',nom);
    check(r,su==='eb','Ébauche seule','Le programme ne fait que l’ébauche : elle laisse l’épaisseur de la finition, qui n’est pas écrite.',regle('eb'),'radio',nom);
    check(r,su==='fin','Finition seule','Le programme ne fait que la finition : l’ébauche a déjà été faite.',regle('fin'),'radio',nom);
    d.appendChild(r);
    // --- la fraise
    const rT=faoRow(); rT.appendChild(faoLab('Fraise de finition'));
    const opts=faoToolOpts(setup).filter(function(q){ return q[0]!==op.toolId&&!faoToolIsSlot(faoToolById(setup,q[0])); });
    rT.appendChild(faoSel([['','Même fraise']].concat(opts),(op.finTool&&op.finTool!==op.toolId&&!op.finMeme)?op.finTool:'',function(v){
      if(t3){ faoFinNeuf(op,F); if(v){ delete op.finMeme; op.finTool=v; } else{ op.finMeme=true; op.finTool=op.toolId; } }
      else if(v)op.finTool=v; else delete op.finTool;
      faoFinSync(setup); },
      'Fraise de finition. Une autre fraise : la finition est l’opération suivante de la liste, avec un changement d’outil. Même fraise : pas de changement d’outil.'));
    d.appendChild(rT);
  }
  // --- parois, fond : passes × épaisseur
  const bloc=function(k,lab,tip,nMin){
    const B=F[k],r=faoRow(),n=slot?1:B.n;
    check(r,B.on,lab,tip,function(v){ faoFinRegle(op,k,{on:v}); });
    if(B.on){
      const ep=B.tot/n;
      if(slot)meta(r,'1 passe de');
      else{
        r.appendChild(court(faoNum(n,function(v){ const m=Math.max(nMin,Math.min(9,Math.round(v)||1)); faoFinRegle(op,k,{n:m,tot:m*ep}); faoFinSync(setup); },34,1,
          'Nombre de passes de finition, toutes de la même épaisseur ; la dernière est à la cote.'),40));
        meta(r,n>1?'passes de':'passe de');
      }
      r.appendChild(court(faoNum(+ep.toFixed(4),function(v){ if(!(v>0))return; faoFinRegle(op,k,{n:n,tot:n*v}); faoFinSync(setup); },48,0.05,
        'Épaisseur enlevée à chaque passe (mm). L’ébauche laisse d’elle-même le total : nombre de passes × épaisseur.'),56));
      meta(r,'l’ébauche laisse '+fr(B.tot));
    }else{
      /* V1.41.0 (Fred, 23/12 : « si pas de finition, je veux quand même pouvoir mettre un décalage sur les parois et sur le
         fond si nécessaire ») : la même valeur que « Matière à laisser ». Cocher la case la reprend comme épaisseur de finition. */
      const c=k==='murs'?'radial':'axial',lm=op.type==='contour'?faoLaisseMinOp(setup,op,'2d'):0;
      meta(r,'laisser');
      r.appendChild(court(faoNumFx(op,c,faoRA(op)[c],function(v){ op[c]=Math.max(lm,v); faoFinSync(setup); },48,0.1,
        k==='murs'?'Décalage sur les parois sans passe de finition (mm) : épaisseur laissée sur la pièce, 0 = à la cote. Même valeur que « Matière à laisser ».'
          :'Décalage sur le fond sans passe de finition (mm) : épaisseur laissée sur la pièce, 0 = à la cote. Même valeur que « Matière à laisser ».'),56));
      meta(r,'mm');
    }
    d.appendChild(r);
  };
  bloc('murs','Parois','Finir les parois : des tours à la cote, après l’ébauche. Décochée : l’ébauche va jusqu’à la cote.',op.ctrl&&mes?2:1); // (mesure : au moins 2 passes)
  if(F.murs.on&&!slot){
    const r=faoRow(); r.appendChild(faoLab('Paliers en Z'));
    r.appendChild(court(faoNum(F.pal,function(v){ v=Math.max(0,Math.min(50,Math.round(v)||0));
      if(t3)faoFinNeuf(op,F);
      if(tr){ op.trFinApres=true; if(v>=1)op.trFinPal=v; else delete op.trFinPal; }
      else if(v>1)op.finPaliers=v; else delete op.finPaliers;
      faoFinSync(setup); },36,1,
      'Chaque passe des parois est faite en autant de hauteurs : 1 = un tour à pleine hauteur, 2 = mi-hauteur puis le fond…'+(tr?' 0 = valeur proposée : comme les boucles ; avec une autre fraise, 2 × son Ø au plus.':'')),40));
    if(tr&&!F.pal)meta(r,op.finTool?'proposé : 2 × Ø au plus':'proposé : comme les boucles');
    if(t3)check(r,faoFinTrous(op),'Ignorer les trous','Les trous ronds sont ignorés : seulement les parois, le contour et les îlots. Décochée : la fraise fait aussi le tour des trous.',
      function(v){ faoFinNeuf(op,F); if(v)delete op.finTrous; else op.finTrous=false; });
    d.appendChild(r);
  }
  if(mes&&F.murs.on)faoCtrlCase(d,setup,op,'murs');
  if(!slot)bloc('fond','Fond',tr||t3||pi?'Finir le fond : il est repris à la cote après l’ébauche, avant les parois. Décochée : l’ébauche va jusqu’au fond.':
    'Finir le fond : la fraise reprend le fond à la cote sur toute la largeur ébauchée le long du profil, avant les parois. Décochée : l’ébauche va jusqu’au Bas.',op.ctrlF?2:1);
  if(tr&&F.fond.on){
    const D=tool&&+tool.d>0?+tool.d:10,C=faoTrCfg(op,D,+op.ztop-+op.zbot),tf=(op.finTool&&faoToolById(setup,op.finTool))||tool,Df=(tf&&+tf.d>0)?+tf.d:D;
    const pl=Math.max(0.2*Df,(tf&&tf.kind==='ball')?0:Df-2*Math.min(Df/2,Math.max(0,(tf&&tf.kind==='bull')?(+tf.cornerR||0):0)));
    const r=faoRow(); r.appendChild(faoLab('Pas du fond'));
    r.appendChild(faoNumFx(op,'trFondPas',C.fondPas>0?Math.min(C.fondPas,+(0.9*pl).toFixed(2)):+(0.6*pl).toFixed(2),function(v){ if(isFinite(v)&&v>0)op.trFondPas=v; else delete op.trFondPas; },44,0.5,
      'Écart entre deux tours de la finition du fond (mm). Proposé : 60 % du plat de la fraise qui fait la finition ; jamais plus de 90 %. 0 ou vide = valeur proposée.'));
    d.appendChild(r);
  }
  if(mes&&F.fond.on)faoCtrlCase(d,setup,op,'fond');
  if(mes)faoCtrlRows(d,setup,op);
  if(F.vieux)d.appendChild(faoHelp('Opération réglée avec une version d’avant : la finition est faite au fil de l’ébauche, sans arrêt M1 entre les deux. Dès que vous changez un réglage ici, elle se fait après toute l’ébauche.'));
}
// Résumé des passes, pour la fiche de l'opération liée
function faoFinResume(P){
  const F=faoFinCfg(P),fr=function(v){ return String(+(+v).toFixed(3)).replace('.',','); };
  const t=function(B){ return B.n+(B.n>1?' passes de ':' passe de ')+fr(B.tot/B.n)+' mm'; };
  const m=F.murs;
  return (F.fond.on?'fond, '+t(F.fond):'')+(F.fond.on&&F.murs.on?' ; ':'')+(F.murs.on?'parois, '+(m.tot>0?t(m):'un tour à la cote'):'');
}
