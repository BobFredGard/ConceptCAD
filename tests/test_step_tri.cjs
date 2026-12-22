// V1.8.7 : très gros STEP — choisir les sous-ensembles avant d'importer (src/90-31-step-tri.js).
// Fred : machine Solid Edge de 680 Mo (4 861 pièces, 20 578 placements) illisible par le noyau.
// On vérifie, sur un vrai assemblage (Exemples/MERLIN-37-000.step) lu par le VRAI noyau :
//  1) arbre des produits lu sans le noyau ;
//  2) tout cocher → MÊMES solides au même endroit que le fichier entier (boîtes à 0,01 mm) ;
//  3) chaque sous-ensemble seul → ses solides sont ceux du fichier entier, et leur réunion = le fichier ;
//  4) aucune référence vers une entité écartée (le noyau lirait « Unresolved Reference ») ;
//  5) un nœud coché à sa place (chemin) ne fait pas venir ses copies posées ailleurs ;
//  6) élagage d'une liste : la référence qui suit la liste reste (bogue trouvé en écrivant le module).
//  7) maquette de la fenêtre (V1.8.9, arêtes V1.8.14) : points, fil de fer et détail SUR la vraie forme du noyau, budgets, chemins, extrait d'un nœud.
//  8) la fenêtre elle-même (90-32, V1.35.1), sur une page de façade : arborescence non reconnue → le fichier entier reste importable ;
//     noyau de la « vraie forme » tombé en panne → son fil est arrêté.
'use strict';
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
let ko=0;
const A=(c,m)=>{if(!c){ko++;console.log('  ✗ '+m);}else console.log('  ✓ '+m);};
// le module comme dans la page : même domaine JS (pas de vm : 10× plus lent sur les gros tableaux)
const M=new Function(fs.readFileSync(path.join(ROOT,'src/90-31-step-tri.js'),'utf8')
  +';return{I:stTriIndexer,S:stTriSelection,X:stTriExtraire,E:stTriElaguerTexte,Q:stTriMaquette,F:stTriFilDeFer,D:stTriDetail};')();
const F=path.join(ROOT,'tests','fixtures','MERLIN-37-000.step');
(async()=>{
  const buf=fs.readFileSync(F);
  if(buf.length<2000||/^version https:\/\/git-lfs/.test(buf.slice(0,100).toString())){console.log('  (MERLIN-37-000.step absent : pointeur LFS — git lfs checkout)');process.exit(1);}
  const src={size:buf.length,lire:async(a,b)=>new Uint8Array(buf.buffer,buf.byteOffset+a,b-a)};
  const ix=await M.I(src);
  const T=ix.arbre;
  A(T.racines.length===1,'une seule racine ('+T.racines.map(r=>T.noeuds.get(r).nom).join(', ')+')');
  const R=T.noeuds.get(T.racines[0]);
  A(R.pieces>=20,'pièces posées comptées : '+R.pieces);
  const grp=pd=>{const g=new Map();T.noeuds.get(pd).enfants.forEach(e=>{if(!g.has(e.pd))g.set(e.pd,[]);g.get(e.pd).push(e.nauo);});return [...g];};
  const enfants=grp(T.racines[0]);
  A(enfants.length>=2,enfants.length+' groupes sous la racine');

  const oc=await require('./noyau.cjs').charger();
  const E=oc.TopAbs_ShapeEnum;
  const lire=u8=>{
    try{oc.FS.unlink('/t.stp');}catch(e){}
    oc.FS.writeFile('/t.stp',u8);
    const r=new oc.STEPControl_Reader_1();r.ReadFile('/t.stp');r.TransferRoots();const sh=r.OneShape();
    const out=[];const ex=new oc.TopExp_Explorer_2(sh,E.TopAbs_SOLID,E.TopAbs_SHAPE);
    for(;ex.More();ex.Next()){const b=new oc.Bnd_Box_1();oc.BRepBndLib.Add(ex.Current(),b,false);const a=b.CornerMin(),c=b.CornerMax();
      out.push([a.X(),a.Y(),a.Z(),c.X(),c.Y(),c.Z()].map(v=>v.toFixed(2)).join(','));b.delete();}
    ex.delete();r.delete();return out.sort();
  };
  const versU8=parts=>{const n=parts.reduce((s,p)=>s+p.length,0),u=new Uint8Array(n);let o=0;for(const p of parts){u.set(p,o);o+=p.length;}return u;};
  const manquantes=u8=>{
    const t=Buffer.from(u8).toString('latin1'),d=t.indexOf('DATA;'),body=t.slice(d);
    const defs=new Set();let m;const re=/^#(\d+)\s*=/gm;while((m=re.exec(body)))defs.add(m[1]);
    let n=0;for(const s of body.split(/;\r?\n/)){const b=s.replace(/'(?:[^']|'')*'/g,'');const i=b.indexOf('=');if(i<0)continue;
      for(const x of (b.slice(i).match(/#\d+/g)||[]))if(!defs.has(x.slice(1)))n++;}
    return n;
  };
  const extraire=async choix=>{const s=M.S(ix,choix);const u8=versU8(await M.X(ix,s));return{s,u8,b:lire(u8)};};
  const egal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);

  const plein=lire(new Uint8Array(buf));
  A(plein.length>=2,'fichier entier : '+plein.length+' solides');
  const tout=await extraire(enfants.map(([pd,na])=>({pd,chemin:na})));
  A(egal(plein,tout.b),'tout cocher : mêmes solides, mêmes places ('+tout.b.length+')');
  A(manquantes(tout.u8)===0,'tout cocher : aucune référence manquante');
  A(tout.u8.length<=buf.length+64,'tout cocher : pas plus gros que l’original ('+tout.u8.length+' / '+buf.length+')');
  const reunion=[];let toutesPropres=true,sousEnsemble=true;
  const ref=new Set(plein);
  for(const [pd,na] of enfants){
    const x=await extraire([{pd,chemin:na}]);
    reunion.push(...x.b);
    if(manquantes(x.u8))toutesPropres=false;
    if(!x.b.every(b=>ref.has(b)))sousEnsemble=false;
  }
  A(sousEnsemble,'chaque groupe seul : ses solides sont ceux du fichier entier, à la même place');
  A(egal(plein,reunion.sort()),'réunion des groupes = fichier entier');
  A(toutesPropres,'chaque groupe seul : aucune référence manquante');

  // 5) nœud coché à sa place : un enfant d'un sous-ensemble, par son chemin
  const ens=enfants.find(([pd])=>T.noeuds.get(pd).enfants.length>1);
  if(ens){
    const sous=grp(ens[0]);
    const [pd2,na2]=sous[0];
    const x=await extraire([{pd:pd2,chemin:ens[1].concat(na2),mult:ens[1].length*na2.length}]);
    const parEns=(await extraire([{pd:ens[0],chemin:ens[1]}])).b;
    const dans=new Set(parEns);
    A(x.b.length>0&&x.b.every(b=>dans.has(b)),'nœud à sa place : solides pris dans son sous-ensemble seulement ('+x.b.length+')');
    A(x.b.length<parEns.length,'nœud à sa place : moins que le sous-ensemble entier ('+x.b.length+' < '+parEns.length+')');
  }else A(false,'aucun sous-ensemble à plusieurs enfants dans l’exemple');

  // 6) élagage de liste
  const t=M.E("#10=MDGPR('',(#1,#2,#3),#9);",new Set([2]));
  A(t==="#10=MDGPR('',(#1,#3),#9);",'élagage au milieu : '+t);
  const t2=M.E("#10=MDGPR('',(#1,#2),#9);",new Set([2]));
  A(t2==="#10=MDGPR('',(#1),#9);",'élagage en fin de liste, référence suivante gardée : '+t2);
  // 7) V1.8.9 → V1.8.14 : maquette de la fenêtre (sans noyau) — nuage de points, fil de fer de toute la machine,
  //    détail d'un sous-ensemble : chaque point posé SUR la vraie forme lue par le noyau (sommets, arcs, B-splines),
  //    budgets, chemins ; extrait d'un seul nœud (vraie forme au clic) au même endroit que ses points
  const Q=await M.Q(ix),no=Q.pd.length,ET=Q._etat,tol=0.05;
  A(no>=plein.length-3&&Q.pos.length>0,'maquette : '+no+' places, '+Q.pos.length/3+' points');
  try{oc.FS.unlink('/t.stp');}catch(e){}
  oc.FS.writeFile('/t.stp',buf);
  const rd=new oc.STEPControl_Reader_1();rd.ReadFile('/t.stp');rd.TransferRoots();const SH=rd.OneShape();
  // distance au bord des solides (un point de sommet, d'arc ou d'arête est SUR la forme)
  const ecart=(P,n)=>{let pire=0,pas=Math.max(1,Math.floor(P.length/3/n));
    for(let i=0;i<P.length/3;i+=pas){
      const pt=new oc.gp_Pnt_3(P[i*3],P[i*3+1],P[i*3+2]),mv=new oc.BRepBuilderAPI_MakeVertex(pt),v=mv.Vertex();
      const x=new oc.BRepExtrema_DistShapeShape_2(v,SH,oc.Extrema_ExtFlag.Extrema_ExtFlag_MIN,oc.Extrema_ExtAlgo.Extrema_ExtAlgo_Grad,new oc.Message_ProgressRange_1());
      const d=x.IsDone()?x.Value():1e9;if(d>pire)pire=d;
      [x,v,mv,pt].forEach(o=>{try{o.delete();}catch(e){}});
    }
    return pire;};
  const e1=ecart(Q.pos,300);
  A(e1<0.01,'nuage : chaque point est sur la vraie forme (écart maxi '+e1.toFixed(4)+' mm)');
  const Q2=await M.Q(ix,null,200);
  A(Q2.pos.length/3<=200&&Q2.pd.length<=no,'nuage : budget de points respecté ('+Q2.pos.length/3+' ≤ 200)');
  let chemins=true;for(let o=0;o<no;o++){let pd=Q.rac[o];for(let i=Q.chOff[o];i<Q.chOff[o+1];i++){const e=T.noeuds.get(pd).enfants.find(x=>x.nauo===Q.ch[i]);if(!e){chemins=false;break;}pd=e.pd;}if(pd!==Q.pd[o])chemins=false;}
  A(chemins,'maquette : chaque place retrouvée dans l’arbre par son chemin');
  const FF=await M.F(ix,ET);
  A(FF.seg.length>0&&FF.soff.length===no+1&&FF.soff[no]*3===FF.seg.length,'fil de fer : '+FF.seg.length/6+' segments, rangés par place');
  const e2=ecart(FF.seg,300);
  A(e2<0.1,'fil de fer : chaque point est sur la vraie forme, à 0,1 mm (B-splines par leurs points de contrôle) (écart maxi '+e2.toFixed(4)+' mm)');
  const FF2=await M.F(ix,ET,null,500);
  A(FF2.seg.length/6<=1000,'fil de fer : budget de segments tenu ('+FF2.seg.length/6+')');
  const tous=[];for(let o=0;o<no;o++)tous.push(o);
  const DT=await M.D(ix,ET,tous,1e7);
  const e3=ecart(DT.seg,400);
  A(DT.seg.length>=FF.seg.length,'détail : toutes les arêtes ('+DT.seg.length/6+' segments ≥ '+FF.seg.length/6+')');
  A(e3<0.1,'détail : chaque point est sur la vraie forme à 0,1 mm, arcs sur leur seule portion (écart maxi '+e3.toFixed(4)+' mm)');
  // vraie forme d'un nœud : son extrait lu par le noyau contient les points de ses places (même repère que la maquette)
  const g0=enfants.find(([pd])=>T.noeuds.get(pd).enfants.length)||enfants[0],na0=g0[1][0];
  const b0=(await extraire([{pd:g0[0],chemin:[na0],mult:1}])).b.map(t=>t.split(',').map(Number));
  let hors0=0,n0=0;
  for(let o=0;o<no;o++){if(Q.ch[Q.chOff[o]]!==na0)continue;
    for(let i=Q.off[o];i<Q.off[o+1];i++){n0++;const x=Q.pos[i*3],y=Q.pos[i*3+1],z=Q.pos[i*3+2];
      if(!b0.some(b=>x>=b[0]-tol&&y>=b[1]-tol&&z>=b[2]-tol&&x<=b[3]+tol&&y<=b[4]+tol&&z<=b[5]+tol))hors0++;}}
  A(n0>0&&hors0===0,'vraie forme au clic : l’extrait de « '+T.noeuds.get(g0[0]).nom+' » tombe sur ses '+n0+' points ('+hors0+' hors)');
  // ── 8) V1.35.1 : la fenêtre (90-32). Page de façade : chaque nœud accepte tout (appendChild, classList…) ; le fil de
  //    calcul se replie sur la page (pas de Worker pour lui), le noyau de la vraie forme est un faux Worker qu'on fait tomber.
  {
    const noeud=()=>{const o={hidden:false,disabled:false,textContent:'',className:'',innerHTML:'',value:'',_q:new Map()};
      return new Proxy(o,{get(t,k){
        if(k in t)return t[k];
        if(k==='querySelector')return s=>{if(!t._q.has(s)){const n=noeud();t._q.set(s,n);
          // bouton écrit « disabled » dans le HTML de la fenêtre : il l'est
          const m=/^\[data-a=(\w+)\]$/.exec(s);if(m&&new RegExp('data-a="'+m[1]+'"[^>]*\\bdisabled').test(t.innerHTML))n.disabled=true;}
          return t._q.get(s);};
        if(k==='querySelectorAll')return()=>[];
        if(k==='classList')return t.classList={add(){},remove(){},toggle(){},contains(){return false;}};
        if(k==='style'||k==='dataset')return t[k]={};
        if(k==='firstChild')return t.firstChild=noeud();
        if(typeof k==='symbol'||k==='then')return undefined;
        return function(){};
      },set(t,k,v){t[k]=v;return true;}});};
    const crees=[],noyaux=[],dialogue=()=>crees.filter(n=>n.className==='mffDlg sttri').pop();
    class FauxWorker{constructor(url){if(url!=='noyau:')throw new Error('pas de fil ici');this.arrete=0;noyaux.push(this);}postMessage(){}terminate(){this.arrete++;}}
    const page={body:noeud(),head:noeud(),getElementById:()=>null,createElement:()=>{const n=noeud();crees.push(n);return n;},createDocumentFragment:()=>noeud(),addEventListener(){},removeEventListener(){}};
    const vueFacade=()=>new Proxy({},{get:(t,k)=>k==='then'?undefined:function(){}});
    const srcF=['src/90-31-step-tri.js','src/90-32-step-tri-fenetre.js'].map(x=>fs.readFileSync(path.join(ROOT,x),'utf8')).join('\n');
    const fen=new Function('document','Worker','URL','Blob','File','localStorage','stTriVue','THREE','apWkUrl','apWkBoot',srcF+';return stTriFenetre;')
      (page,FauxWorker,{createObjectURL:()=>'blob:fil'},Blob,class{},{getItem:()=>null,setItem(){}},vueFacade,{},()=>'noyau:',()=>({t:'boot'}));
    const jusqua=async(c,ms)=>{const t0=Date.now();while(!c()&&Date.now()-t0<ms)await new Promise(r=>setTimeout(r,25));return !!c();};
    const fichier=(b,nom)=>({name:nom,size:b.length,lire:async(a,z)=>new Uint8Array(b.buffer,b.byteOffset+a,z-a)});
    const pannes=[];process.on('unhandledRejection',e=>{pannes.push(String(e&&e.message||e));}); // promesse du noyau rejetée sans lecteur : la page l'ignore aussi
    // a) arborescence non reconnue : mêmes pièces, mais des PRODUCT_DEFINITION_WITH_ASSOCIATED_DOCUMENTS (AP214) — le noyau les lit
    const b2=Buffer.from(buf.toString('latin1').replace(/=(\s*)PRODUCT_DEFINITION(\s*)\(([^;]*)\)\s*;/g,(x,a,b,c)=>'='+a+'PRODUCT_DEFINITION_WITH_ASSOCIATED_DOCUMENTS'+b+'('+c+',());'),'latin1');
    const f2=fichier(b2,'machine.step');
    A((await M.I(f2)).arbre.racines.length===0&&egal(lire(new Uint8Array(b2)),plein),'fenêtre : STEP à l’arborescence non reconnue (0 racine), que le noyau lit pourtant en entier ('+plein.length+' solides, mêmes places)');let rendu='(en attente)';fen(f2).then(v=>{rendu=v;});
    await jusqua(()=>{const d=dialogue();return d&&/impossible/i.test(d.querySelector('.sttriInfo').textContent);},20000);
    {const d=dialogue(),bOk=d.querySelector('[data-a=ok]');
      if(!bOk.disabled&&typeof bOk.onclick==='function')bOk.onclick();
      await jusqua(()=>rendu!=='(en attente)',300);
      A(rendu===f2,'fenêtre : arborescence non reconnue → le fichier entier reste importable (bouton « '+bOk.textContent+' » '+(bOk.disabled?'éteint':'allumé')+' ; « '+d.querySelector('.sttriInfo').textContent+' »)');
      if(rendu==='(en attente)')d.querySelector('[data-a=annuler]').onclick();}
    // b) fichier reconnu : la maquette, puis le noyau de la vraie forme (mis en route 1,5 s après) — il tombe en panne
    const f1=fichier(buf,'MERLIN-37-000.step');let rendu1='(en attente)';fen(f1).then(v=>{rendu1=v;});
    const lance=await jusqua(()=>noyaux.length>0,30000);
    if(lance){try{noyaux[0].onerror({preventDefault(){},message:'panne'});}catch(e){}await new Promise(r=>setTimeout(r,30));}
    dialogue().querySelector('[data-a=annuler]').onclick();await jusqua(()=>rendu1!=='(en attente)',300);
    A(lance&&noyaux[0].arrete>=1&&rendu1===null,'fenêtre : noyau de la vraie forme tombé en panne → son fil est arrêté (terminate : '+(lance?noyaux[0].arrete:'noyau jamais lancé')+' fois, fenêtre fermée comprise)');
  }
  console.log(ko?'ÉCHEC test_step_tri : '+ko:'OK test_step_tri');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
