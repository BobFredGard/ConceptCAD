// V1.8.7 : très gros STEP — choisir les sous-ensembles avant d'importer (src/90-31-step-tri.js).
// Fred : machine Solid Edge de 680 Mo (4 861 pièces, 20 578 placements) illisible par le noyau.
// On vérifie, sur un vrai assemblage (Exemples/MERLIN-37-000.step) lu par le VRAI noyau :
//  1) arbre des produits lu sans le noyau ;
//  2) tout cocher → MÊMES solides au même endroit que le fichier entier (boîtes à 0,01 mm) ;
//  3) chaque sous-ensemble seul → ses solides sont ceux du fichier entier, et leur réunion = le fichier ;
//  4) aucune référence vers une entité écartée (le noyau lirait « Unresolved Reference ») ;
//  5) un nœud coché à sa place (chemin) ne fait pas venir ses copies posées ailleurs ;
//  6) élagage d'une liste : la référence qui suit la liste reste (bogue trouvé en écrivant le module).
//  7) maquette de la fenêtre (V1.8.9, volumes V1.8.10) : chaque sommet dans un solide du noyau, volumes fermés convexes, budget, chemins.
'use strict';
const fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
let ko=0;
const A=(c,m)=>{if(!c){ko++;console.log('  ✗ '+m);}else console.log('  ✓ '+m);};
// le module comme dans la page : même domaine JS (pas de vm : 10× plus lent sur les gros tableaux)
const M=new Function(fs.readFileSync(path.join(ROOT,'src/90-31-step-tri.js'),'utf8')
  +';return{I:stTriIndexer,S:stTriSelection,X:stTriExtraire,E:stTriElaguerTexte,Q:stTriMaquette};')();
const F=path.join(ROOT,'Exemples','MERLIN-37-000.step');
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
  // 7) V1.8.9 / V1.8.10 : maquette (un volume par pièce à chacune de ses places, sans noyau) — chaque sommet d'enveloppe
  //    (sommets du fichier, points de ses arcs) dans un solide lu par le noyau ; enveloppes fermées et convexes ; budget ; chemins
  const Q=await M.Q(ix),no=Q.pd.length;
  const B=plein.map(t=>t.split(',').map(Number)),tol=0.05;
  let hors=0,boites=0;
  for(let o=0;o<no;o++){if(Q.boite[o]){boites++;continue;}
    for(let i=Q.off[o];i<Q.off[o+1];i++){const x=Q.pos[i*3],y=Q.pos[i*3+1],z=Q.pos[i*3+2];
      if(!B.some(b=>x>=b[0]-tol&&y>=b[1]-tol&&z>=b[2]-tol&&x<=b[3]+tol&&y<=b[4]+tol&&z<=b[5]+tol))hors++;}}
  A(no>=plein.length-3&&Q.idx.length>0,'maquette : '+no+' places, '+Q.idx.length/3+' triangles ('+boites+' en boîte)');
  A(hors===0,'maquette : chaque sommet d’enveloppe tombe dans un solide du noyau, à sa place ('+hors+' hors)');
  let ouvertes=0,creuses=0;
  for(let o=0;o<no;o++){
    const ar=new Map();
    for(let k=Q.toff[o];k<Q.toff[o+1];k+=3)for(let j=0;j<3;j++){const u=Q.idx[k+j],v=Q.idx[k+(j+1)%3],c=u<v?u+','+v:v+','+u;ar.set(c,(ar.get(c)||0)+1);}
    if([...ar.values()].some(n=>n!==2))ouvertes++;
    let e=0;for(let i=Q.off[o];i<Q.off[o+1];i++)for(let a=0;a<3;a++)e=Math.max(e,Math.abs(Q.pos[i*3+a]-Q.pos[Q.off[o]*3+a]));
    const V=i=>[Q.pos[i*3],Q.pos[i*3+1],Q.pos[i*3+2]];
    for(let k=Q.toff[o];k<Q.toff[o+1];k+=3){const p0=V(Q.idx[k]),p1=V(Q.idx[k+1]),p2=V(Q.idx[k+2]);
      const u=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]],w=[p2[0]-p0[0],p2[1]-p0[1],p2[2]-p0[2]],nn=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],l=Math.hypot(...nn);
      if(l<e*e*1e-6)continue;
      let dehors=false;for(let i=Q.off[o];i<Q.off[o+1];i++){const q=V(i);if(((q[0]-p0[0])*nn[0]+(q[1]-p0[1])*nn[1]+(q[2]-p0[2])*nn[2])/l>e*1e-4+1e-3)dehors=true;}
      if(dehors){creuses++;break;}}
  }
  A(ouvertes===0,'maquette : chaque volume est fermé (chaque arête entre deux triangles)');
  A(creuses===0,'maquette : chaque enveloppe est convexe, faces tournées vers l’extérieur');
  const Q2=await M.Q(ix,null,600);
  A(Q2.idx.length/3<=600&&Q2.pd.length===no,'maquette : budget de triangles respecté, toutes les places gardées ('+Q2.idx.length/3+' ≤ 600)');
  let chemins=true;for(let o=0;o<no;o++){let pd=Q.rac[o];for(let i=Q.chOff[o];i<Q.chOff[o+1];i++){const e=T.noeuds.get(pd).enfants.find(x=>x.nauo===Q.ch[i]);if(!e){chemins=false;break;}pd=e.pd;}if(pd!==Q.pd[o])chemins=false;}
  A(chemins,'maquette : chaque place retrouvée dans l’arbre par son chemin');
  console.log(ko?'ÉCHEC test_step_tri : '+ko:'OK test_step_tri');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
