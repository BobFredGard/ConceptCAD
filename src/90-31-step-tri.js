/* ---------- V1.8.7 : très gros STEP — choisir ce que l'on garde avant d'importer ----------
   Fred : « Import STEP de 648 Mo → possible ? » puis « un pré-visualiseur qui me permettrait de
   choisir ce que je veux garder ». Machine Solid Edge de 680 Mo : 12 M d'entités, 4 861 pièces,
   20 578 placements. Le noyau (4 Go) ne peut pas la lire et le .conceptcad ne pourrait pas l'embarquer
   (900 M de caractères en base64, au-delà de la plus longue chaîne du navigateur).
   Ici, SANS le noyau : le fichier est lu par morceaux (jamais en entier en mémoire) et indexé
   (début, longueur, type et références de chaque entité) ; l'arbre des produits vient des
   PRODUCT / PRODUCT_DEFINITION / NEXT_ASSEMBLY_USAGE_OCCURRENCE. On coche des sous-ensembles,
   puis stTriExtraire écrit un STEP réduit : les pièces choisies, leurs ancêtres (positions exactes
   dans la machine), leurs couleurs ; tout le reste est écarté.
   Règles d'écart (sans connaître le schéma en entier) :
   - interdit : PRODUCT_DEFINITION hors sélection, NAUO hors chemin choisi, PDF / PRODUCT sans
     définition gardée, représentation de forme d'une pièce écartée ;
   - « mauvaise » : une entité qui atteint (par ses références) une interdite ;
   - gardé : tout ce qu'atteignent les racines non mauvaises (racine = entité que personne ne cite),
     hors présentation ; puis les styles dont l'objet est gardé ; enfin les listes des racines
     mixtes (présentation, calques, catégories, attributions) sont élaguées. */
const STTRI_SEUIL=100*1048576;   // au-delà : la fenêtre de choix s'ouvre avant l'import
const STTRI_MORCEAU=16*1048576;  // lecture par morceaux de 16 Mo
const STTRI_PRES=/^(MECHANICAL_DESIGN_GEOMETRIC_PRESENTATION_REPRESENTATION|MECHANICAL_DESIGN_GEOMETRIC_PRESENTATION_AREA|DRAUGHTING_MODEL|PRESENTATION_LAYER_ASSIGNMENT|PRESENTATION_SET|PRESENTATION_VIEW|INVISIBILITY)$/;
const STTRI_GARDE_TXT=/^(PRODUCT|PRODUCT_DEFINITION|NEXT_ASSEMBLY_USAGE_OCCURRENCE)$/;

function stTriGrandit(a,n){const b=new a.constructor(Math.max(n,a.length*2));b.set(a);return b;}

// Lecteur d'octets par morceaux : source = File/Blob (navigateur) ou fonction (début, fin) → Uint8Array
function stTriLecteur(src){
  const taille=src.size;
  return{taille,async lire(a,b){
    if(typeof src.lire==='function')return src.lire(a,b);
    return new Uint8Array(await src.slice(a,b).arrayBuffer());
  }};
}

// Index : une passe sur tout le fichier. prog(fraction) peut rendre une promesse (laisser respirer la page).
async function stTriIndexer(src,prog){
  const L=stTriLecteur(src);
  const Z={n:0,nr:0,cap:1<<20,capR:1<<22,maxId:0,finEntete:-1,
    st:0,dansCh:0,id:0,debE:0,h1:0,h2:0,lt:0,prof:0,groupe:0,refVal:-1,haut1:-1,typeCour:'',garde:null,
    pileG:new Int32Array(256),octT:new Uint8Array(64),
    types:[],typeNum:new Map(),typeCle:new Map(),textes:new Map(),
    dec:(typeof TextDecoder!=='undefined')?new TextDecoder('latin1'):null};
  Z.deb=new Uint32Array(Z.cap);Z.lon=new Uint32Array(Z.cap);Z.typ=new Uint16Array(Z.cap);Z.ids=new Int32Array(Z.cap);
  Z.r0=new Uint32Array(Z.cap+1);Z.haut=new Int32Array(Z.cap);Z.refs=new Int32Array(Z.capR);Z.grp=new Uint16Array(Z.capR);
  for(let a=0;a<L.taille;a+=STTRI_MORCEAU){
    const b=Math.min(L.taille,a+STTRI_MORCEAU);
    const u=await L.lire(a,b);
    let i0=0;
    if(Z.finEntete<0){
      // « DATA; » termine l'en-tête (cherché sur le texte : l'en-tête tient dans le 1er morceau)
      const h=u.subarray(0,Math.min(u.length,1<<20));let t='';
      if(Z.dec)t=Z.dec.decode(h);else for(let i=0;i<h.length;i+=0x8000)t+=String.fromCharCode.apply(null,Array.from(h.subarray(i,i+0x8000))); // sans TextDecoder (harnais)
      const m=/(^|[\r\n;])\s*DATA\s*;/.exec(t);
      if(!m)throw new Error('fichier STEP sans section DATA');
      i0=m.index+m[0].length;Z.finEntete=a+i0;
    }
    stTriScan(Z,u,a,i0);
    if(prog)await prog(b/L.taille);
  }
  const n=Z.n,nr=Z.nr,maxId=Z.maxId,ids=Z.ids,refs=Z.refs,haut=Z.haut;
  // id → rang ; références converties en rangs (-1 : cible absente)
  const rang=new Int32Array(maxId+1).fill(-1);
  for(let k=0;k<n;k++)rang[ids[k]]=k;
  for(let k=0;k<nr;k++){const v=refs[k];refs[k]=v<=maxId?rang[v]:-1;}
  for(let k=0;k<n;k++){const v=haut[k];haut[k]=(v>=0&&v<=maxId)?rang[v]:-1;}
  const ix={src,taille:L.taille,n,deb:Z.deb,lon:Z.lon,typ:Z.typ,ids,r0:Z.r0,refs:refs.subarray(0,nr),grp:Z.grp.subarray(0,nr),haut,
    types:Z.types,typeNum:Z.typeNum,rang,finEntete:Z.finEntete};
  ix.arbre=stTriArbre(ix,Z.textes);
  return ix;
}
// Boucle chaude : tout l'état en variables locales (rechargé / rangé à chaque morceau)
function stTriScan(Z,u,a,i0){
  let n=Z.n,nr=Z.nr,st=Z.st,dansCh=Z.dansCh,id=Z.id,debE=Z.debE,h1=Z.h1,h2=Z.h2,lt=Z.lt,prof=Z.prof,groupe=Z.groupe,refVal=Z.refVal,haut1=Z.haut1;
  let deb=Z.deb,lon=Z.lon,typ=Z.typ,ids=Z.ids,r0=Z.r0,haut=Z.haut,refs=Z.refs,grp=Z.grp,maxId=Z.maxId;
  const pileG=Z.pileG,octT=Z.octT,N=u.length;
  let typeCour=Z.typeCour,garde=Z.garde,debGarde=garde?0:-1;
  for(let i=i0;i<N;i++){
    const c=u[i];
    if(dansCh){if(c===39)dansCh=0;continue;}
    if(st===4){
      if(refVal>=0){
        if(c>=48&&c<=57){refVal=refVal*10+c-48;continue;}
        if(nr>=Z.capR){Z.capR*=2;refs=Z.refs=stTriGrandit(refs,Z.capR);grp=Z.grp=stTriGrandit(grp,Z.capR);}
        const g=prof<=1?0:pileG[prof-1];refs[nr]=refVal;grp[nr]=g>65535?65535:g;
        if(prof===1&&haut1<0)haut1=refVal;
        nr++;refVal=-1;
      }
      if(c===35){refVal=0;continue;}
      if(c===40){groupe++;if(prof<256)pileG[prof]=groupe;prof++;continue;}
      if(c===41){prof--;continue;}
      if(c===39){dansCh=1;continue;}
      if(c===59&&prof<=0){
        if(n+1>=Z.cap){Z.cap*=2;const C=Z.cap;deb=Z.deb=stTriGrandit(deb,C);lon=Z.lon=stTriGrandit(lon,C);typ=Z.typ=stTriGrandit(typ,C);
          ids=Z.ids=stTriGrandit(ids,C);r0=Z.r0=stTriGrandit(r0,C+1);haut=Z.haut=stTriGrandit(haut,C);}
        let t=Z.typeNum.get(typeCour);if(t===undefined){t=Z.types.length;Z.types.push(typeCour);Z.typeNum.set(typeCour,t);}
        deb[n]=debE;lon[n]=a+i+1-debE;typ[n]=t;ids[n]=id;haut[n]=haut1;r0[n+1]=nr;
        if(id>maxId)maxId=id;
        if(garde){garde.push(stTriLatin(Z,u.subarray(debGarde<0?0:debGarde,i+1)));Z.textes.set(id,garde.join(''));garde=null;debGarde=-1;}
        n++;st=0;
      }
      continue;
    }
    if(st===0){if(c===35){st=1;id=0;debE=a+i;}else if(c===47)st=5;continue;}
    if(st>=5){ // commentaire /* … */ entre deux entités
      if(st===5)st=(c===42)?6:0;
      else if(st===6){if(c===42)st=7;}
      else st=(c===47)?0:(c===42?7:6);
      continue;
    }
    if(st===1){if(c>=48&&c<=57){id=id*10+c-48;continue;}st=2;}
    if(st===2){if(c===61){st=3;h1=0;h2=5381;lt=0;prof=0;groupe=0;haut1=-1;refVal=-1;r0[n]=nr;}continue;}
    // st 3 : nom du type, retrouvé par empreinte (deux hachages + longueur), construit une seule fois
    if(c===40){
      st=4;prof=1;
      const cle=h1+'_'+h2+'_'+lt;typeCour=Z.typeCle.get(cle);
      if(typeCour===undefined){typeCour=lt?String.fromCharCode.apply(null,Array.from(octT.subarray(0,Math.min(lt,64)))):'COMPLEXE';Z.typeCle.set(cle,typeCour);}
      if(STTRI_GARDE_TXT.test(typeCour)){garde=[];debGarde=i;}else garde=null;
      continue;
    }
    if(c>32){h1=Math.imul(h1^c,16777619);h2=(Math.imul(h2,33)+c)|0;if(lt<64)octT[lt]=c;lt++;}
  }
  if(garde&&st===4)garde.push(stTriLatin(Z,u.subarray(debGarde<0?0:debGarde)));
  Object.assign(Z,{n,nr,st,dansCh,id,debE,h1,h2,lt,prof,groupe,refVal,haut1,maxId,typeCour,garde});
}
function stTriLatin(Z,u){return Z.dec?Z.dec.decode(u):String.fromCharCode.apply(null,Array.from(u));}

function stTriChaines(txt){
  const out=[];const re=/'((?:[^']|'')*)'/g;let m;
  while((m=re.exec(txt)))out.push(m[1].replace(/''/g,"'"));
  return out;
}

// Arbre des produits : nœud = PRODUCT_DEFINITION (rang) ; enfants = NAUO (une par placement)
function stTriArbre(ix,textes){
  const T=ix.typeNum,tPD=T.get('PRODUCT_DEFINITION'),tN=T.get('NEXT_ASSEMBLY_USAGE_OCCURRENCE');
  const nomProd=new Map(); // rang PRODUCT → nom
  const nomDe=k=>{const s=stTriChaines(textes.get(ix.ids[k])||'');return (s[1]||s[0]||'').trim()||('#'+ix.ids[k]);};
  const tP=T.get('PRODUCT');
  const noeuds=new Map(); // rang PD → {pd, nom, enfants:[rang NAUO], parents:[]}
  for(let k=0;k<ix.n;k++){
    if(ix.typ[k]===tP)nomProd.set(k,nomDe(k));
  }
  for(let k=0;k<ix.n;k++){
    if(ix.typ[k]!==tPD)continue;
    let pdf=-1;for(let j=ix.r0[k];j<ix.r0[k+1];j++){if(ix.refs[j]>=0&&/^PRODUCT_DEFINITION_FORMATION/.test(ix.types[ix.typ[ix.refs[j]]])){pdf=ix.refs[j];break;}}
    let prod=-1;if(pdf>=0)for(let j=ix.r0[pdf];j<ix.r0[pdf+1];j++){if(ix.refs[j]>=0&&ix.typ[ix.refs[j]]===tP){prod=ix.refs[j];break;}}
    noeuds.set(k,{pd:k,pdf,prod,nom:prod>=0?nomProd.get(prod):('#'+ix.ids[k]),enfants:[],parents:0});
  }
  const liens=[];
  if(tN!==undefined)for(let k=0;k<ix.n;k++){
    if(ix.typ[k]!==tN)continue;
    // NAUO(id, nom, desc, parent PD, enfant PD, réf.) : les deux premières références
    const a=ix.refs[ix.r0[k]],b=ix.refs[ix.r0[k]+1];
    const p=noeuds.get(a),e=noeuds.get(b);if(!p||!e)continue;
    p.enfants.push({nauo:k,pd:b});e.parents++;liens.push(k);
  }
  // nombre de pièces simples posées sous chaque nœud
  const memo=new Map();
  const compte=pd=>{
    if(memo.has(pd))return memo.get(pd);
    memo.set(pd,0); // garde contre un cycle
    const nd=noeuds.get(pd);let c=nd&&nd.enfants.length?0:1;
    if(nd)for(const e of nd.enfants)c+=compte(e.pd);
    memo.set(pd,c);return c;
  };
  const racines=[];
  noeuds.forEach(nd=>{nd.pieces=compte(nd.pd);if(!nd.parents&&(nd.enfants.length||noeuds.size===1))racines.push(nd.pd);});
  // pièces isolées (aucun parent ni enfant) quand il y a aussi des ensembles : racines elles aussi
  noeuds.forEach(nd=>{if(!nd.parents&&!nd.enfants.length&&noeuds.size>1)racines.push(nd.pd);});
  return{noeuds,racines,nLiens:liens.length};
}

// Drapeaux par type (une fois par fichier) : 1 style, 2 présentation, 4 PRODUCT_DEFINITION_FORMATION*
function stTriDrapeaux(ix){
  if(ix.drap&&ix.drap.length===ix.types.length)return ix.drap;
  const d=new Uint8Array(ix.types.length);
  ix.types.forEach((t,i)=>{d[i]=(/STYLED_ITEM/.test(t)?1:0)|(STTRI_PRES.test(t)?2:0)|(/^PRODUCT_DEFINITION_FORMATION/.test(t)?4:0);});
  return(ix.drap=d);
}
// Pas de pile récursive : 12 M d'entités. Parcours en profondeur itératif.
function stTriMauvais(ix,interdit){
  const n=ix.n,mv=new Uint8Array(n),etat=new Uint8Array(n),pile=new Int32Array(n+1),pos=new Uint32Array(n);
  for(let s=0;s<n;s++){
    if(etat[s])continue;
    let h=0;pile[h++]=s;etat[s]=1;pos[s]=ix.r0[s];if(interdit[s])mv[s]=1;
    while(h){
      const k=pile[h-1];
      if(pos[k]<ix.r0[k+1]){
        const r=ix.refs[pos[k]++];
        if(r<0)continue;
        if(etat[r]===0){etat[r]=1;pos[r]=ix.r0[r];if(interdit[r])mv[r]=1;pile[h++]=r;}
        else if(etat[r]===2&&mv[r])mv[k]=1;
        continue;
      }
      etat[k]=2;h--;
      if(mv[k]&&h)mv[pile[h-1]]=1;
    }
  }
  return mv;
}

function stTriFermer(ix,garde,depart,pile){
  // garde ← garde ∪ tout ce qu'atteint depart
  if(garde[depart])return;
  let h=0;pile[h++]=depart;garde[depart]=1;
  while(h){
    const k=pile[--h];
    for(let j=ix.r0[k];j<ix.r0[k+1];j++){const r=ix.refs[j];if(r>=0&&!garde[r]){garde[r]=1;pile[h++]=r;}}
  }
}

// choix : [{pd, chemin:[rangs NAUO]}] — un sous-ensemble coché À SA PLACE dans l'arbre (chemin depuis
// la racine ; « 2× » = les deux NAUO du même groupe). Le sous-arbre entier du choisi est gardé ; au-dessus,
// seulement les placements du chemin (une vis cochée dans X ne fait pas venir les vis de Y).
// Rend {garde, elague, octets, entites, pieces}
function stTriSelection(ix,choix){
  const A=ix.arbre,n=ix.n,T=ix.typeNum;
  const D=new Set(),K=new Set(),nauoGarde=new Set();
  const tNa=T.get('NEXT_ASSEMBLY_USAGE_OCCURRENCE');
  const descendre=pd=>{if(D.has(pd))return;D.add(pd);const nd=A.noeuds.get(pd);if(nd)nd.enfants.forEach(e=>{nauoGarde.add(e.nauo);descendre(e.pd);});};
  choix.forEach(c=>{
    descendre(c.pd);
    (c.chemin||[]).forEach(na=>{
      if(na<0||ix.typ[na]!==tNa)return;
      nauoGarde.add(na);
      const a=ix.refs[ix.r0[na]],b=ix.refs[ix.r0[na]+1];
      if(a>=0)K.add(a);if(b>=0)K.add(b);
    });
  });
  D.forEach(pd=>K.add(pd));
  const interdit=new Uint8Array(n),DR=stTriDrapeaux(ix),ty=ix.typ;
  const tPD=T.get('PRODUCT_DEFINITION'),tN=T.get('NEXT_ASSEMBLY_USAGE_OCCURRENCE'),tP=T.get('PRODUCT');
  const pdfGarde=new Set(),prodGarde=new Set();
  A.noeuds.forEach(nd=>{if(K.has(nd.pd)){if(nd.pdf>=0)pdfGarde.add(nd.pdf);if(nd.prod>=0)prodGarde.add(nd.prod);}});
  for(let k=0;k<n;k++){
    const t=ix.typ[k];
    if(t===tPD){if(!K.has(k))interdit[k]=1;}
    else if(t===tN){if(!nauoGarde.has(k))interdit[k]=1;}
    else if(t===tP){if(!prodGarde.has(k))interdit[k]=1;}
    else if(DR[t]&4){if(!pdfGarde.has(k))interdit[k]=1;}
  }
  let mv=stTriMauvais(ix,interdit);
  // représentations de forme des pièces écartées : interdites (sauf si une définition gardée les cite)
  const tSDR=T.get('SHAPE_DEFINITION_REPRESENTATION');
  if(tSDR!==undefined){
    const repBonne=new Set(),repMauv=[];
    for(let k=0;k<n;k++){
      if(ix.typ[k]!==tSDR)continue;
      const rep=ix.refs[ix.r0[k]+1];if(rep===undefined||rep<0)continue;
      const pds=ix.refs[ix.r0[k]];
      if(pds>=0&&mv[pds])repMauv.push(rep);else repBonne.add(rep);
    }
    let ajout=0;for(const r of repMauv)if(!repBonne.has(r)&&!interdit[r]){interdit[r]=1;ajout++;}
    if(ajout)mv=stTriMauvais(ix,interdit);
  }
  // qui est cité ?
  if(!ix.cite){ix.cite=new Uint8Array(n);for(let j=0;j<ix.refs.length;j++){const r=ix.refs[j];if(r>=0)ix.cite[r]=1;}}
  const cite=ix.cite;
  const garde=new Uint8Array(n),pile=new Int32Array(n+1),elague=new Map();
  const estStyle=k=>(DR[ty[k]]&1)!==0;
  const estPres=k=>(DR[ty[k]]&2)!==0;
  // 1) structure et formes
  for(let k=0;k<n;k++){
    if(cite[k]||mv[k]||estStyle(k)||estPres(k))continue;
    stTriFermer(ix,garde,k,pile);
  }
  // 2) styles : gardés si leur objet (1re référence hors liste) est gardé, et le style qu'ils remplacent aussi
  const ok=new Int8Array(n); // 0 inconnu, 1 oui, -1 non
  const styleOk=k=>{
    if(ok[k])return ok[k]>0;
    ok[k]=-1;
    if(mv[k])return false;
    const it=ix.haut[k];if(it<0||!garde[it])return false;
    // style remplacé (OVER_RIDING) : 4e argument, autre STYLED_ITEM
    for(let j=ix.r0[k];j<ix.r0[k+1];j++){const r=ix.refs[j];if(r>=0&&r!==it&&estStyle(r)&&!styleOk(r))return false;}
    ok[k]=1;return true;
  };
  const stylesGardes=[];
  for(let k=0;k<n;k++)if(estStyle(k)&&styleOk(k))stylesGardes.push(k);
  stylesGardes.forEach(k=>stTriFermer(ix,garde,k,pile));
  // 3) racines mixtes : listes élaguées (éléments gardés seulement), jamais une liste vide
  const elaguer=(k,accepte)=>{
    const a=ix.r0[k],b=ix.r0[k+1];
    const par=new Map();let rejet=[];
    for(let j=a;j<b;j++){
      const r=ix.refs[j],g=ix.grp[j];
      if(g===0){if(r<0||mv[r])return false;continue;} // référence hors liste : doit être bonne
      if(!par.has(g))par.set(g,0);
      if(r>=0&&accepte(r))par.set(g,par.get(g)+1);else rejet.push(r);
    }
    for(const v of par.values())if(!v)return false;
    for(let j=a;j<b;j++){const r=ix.refs[j];if(r>=0&&ix.grp[j]>0&&!accepte(r))continue;if(r>=0)stTriFermer(ix,garde,r,pile);}
    garde[k]=1;
    if(rejet.length)elague.set(k,new Set(rejet.filter(r=>r>=0).map(r=>ix.ids[r])));
    return true;
  };
  for(let k=0;k<n;k++){
    if(cite[k]||garde[k])continue;
    if(estPres(k))elaguer(k,r=>garde[r]&&(!estStyle(r)||ok[r]>0));
    else if(mv[k]&&!estStyle(k))elaguer(k,r=>!mv[r]);
  }
  // 4) V1.8.10 : repères de pose des liens retirés (ITEM_DEFINED_TRANSFORMATION écarté) — retirés aussi de la liste
  // d'éléments de la représentation qui les cite : le noyau prend sinon ce repère orphelin pour l'origine de la
  // représentation, et les formes propres d'un ensemble se décalent (MERLIN-37-000 : surfaces de la racine, 216 mm)
  const tIDT=T.get('ITEM_DEFINED_TRANSFORMATION');
  if(tIDT!==undefined){
    const orph=new Set(),vus=new Set();
    for(let k=0;k<n;k++){if(ty[k]!==tIDT)continue;for(let j=ix.r0[k];j<ix.r0[k+1];j++){const r=ix.refs[j];if(r<0)continue;if(garde[k])vus.add(r);else orph.add(r);}}
    vus.forEach(r=>orph.delete(r));
    if(orph.size)for(let k=0;k<n;k++){
      if(!garde[k])continue;
      const a=ix.r0[k],b=ix.r0[k+1],par=new Map(),rej=[];
      for(let j=a;j<b;j++){const g=ix.grp[j];if(!g)continue;const r=ix.refs[j];
        if(!par.has(g))par.set(g,0);if(r>=0&&orph.has(r))rej.push(r);else par.set(g,par.get(g)+1);}
      if(!rej.length||[...par.values()].some(v=>!v))continue; // jamais une liste vide
      const el=elague.get(k)||new Set();rej.forEach(r=>el.add(ix.ids[r]));elague.set(k,el);
    }
  }
  let octets=ix.finEntete,nG=0;
  for(let k=0;k<n;k++)if(garde[k]){const el=elague.get(k);octets+=el?Math.round(ix.lon[k]*Math.max(0,1-el.size/Math.max(1,ix.r0[k+1]-ix.r0[k]))):ix.lon[k]+1;nG++;}
  let pieces=0;choix.forEach(c=>{const nd=A.noeuds.get(c.pd);if(nd)pieces+=nd.pieces*(c.mult||1);});
  return{garde,elague,octets,entites:nG,pieces,choix:choix.slice()};
}

// Retire d'un texte d'entité les références #id listées, dans les listes seulement
function stTriElaguerTexte(txt,ret){
  let out='',i=0,prof=0,dansCh=false;
  const L=txt.length;
  while(i<L){
    const c=txt[i];
    if(dansCh){out+=c;if(c==="'")dansCh=false;i++;continue;}
    if(c==="'"){dansCh=true;out+=c;i++;continue;}
    if(c==='('){prof++;out+=c;i++;continue;}
    if(c===')'){prof--;out+=c;i++;continue;}
    if(c==='#'&&prof>=2){
      let j=i+1;while(j<L&&txt.charCodeAt(j)>=48&&txt.charCodeAt(j)<=57)j++;
      const v=+txt.slice(i+1,j);
      if(ret.has(v)){
        // retire aussi la virgule voisine
        let k=j;while(k<L&&/\s/.test(txt[k]))k++;
        if(txt[k]===','){i=k+1;continue;}
        // dernier de la liste : retirer la virgule qui précède dans out
        out=out.replace(/,\s*$/,'');i=j;continue;
      }
      out+=txt.slice(i,j);i=j;continue;
    }
    out+=c;i++;
  }
  return out;
}

// Écrit le STEP réduit : rend un tableau de morceaux (Uint8Array) pour un Blob.
// Seules les plages qui contiennent des entités gardées sont relues, 16 Mo au plus à la fois.
async function stTriExtraire(ix,sel,prog){
  const L=stTriLecteur(ix.src),parts=[];
  const dec=(typeof TextDecoder!=='undefined')?new TextDecoder('latin1'):null;
  const latin=u=>dec?dec.decode(u):String.fromCharCode.apply(null,u);
  const octets=s=>{const u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i)&255;return u;};
  const NL=octets('\n');
  parts.push(await L.lire(0,ix.finEntete));parts.push(NL);
  const n=ix.n,G=sel.garde;
  let e=0;
  while(e<n){
    if(!G[e]){e++;continue;}
    const a=ix.deb[e];let b=a+ix.lon[e],j=e+1;
    while(j<n&&ix.deb[j]+ix.lon[j]-a<=STTRI_MORCEAU){b=ix.deb[j]+ix.lon[j];j++;}
    // ne pas relire une longue traîne d'entités écartées
    while(j-1>e&&!G[j-1]){j--;b=ix.deb[j-1]+ix.lon[j-1];}
    const u=await L.lire(a,b);
    for(let k=e;k<j;k++){
      if(!G[k])continue;
      const s=ix.deb[k]-a,t=s+ix.lon[k];
      if(sel.elague.has(k))parts.push(octets(stTriElaguerTexte(latin(u.subarray(s,t)),sel.elague.get(k))));
      else parts.push(u.slice(s,t));
      parts.push(NL);
    }
    e=j;
    if(prog)await prog(b/L.taille);
  }
  parts.push(octets('ENDSEC;\nEND-ISO-10303-21;\n'));
  return parts;
}

/* V1.8.9 : maquette légère pour la fenêtre de tri (Fred : « une fenêtre de preview 3D pour la sélection »).
   Sans noyau : quelques sommets (VERTEX_POINT) de chaque pièce, posés à chacune de leurs places dans la
   machine (CONTEXT_DEPENDENT_SHAPE_REPRESENTATION → ITEM_DEFINED_TRANSFORMATION, deux AXIS2_PLACEMENT_3D).
   Le fichier est relu seulement autour des entités utiles (points, repères). Au plus `budget` points en
   tout : chaque pièce garde ses sommets répartis régulièrement, même nombre maximum pour toutes.
   V1.8.10 (Fred : « pas facile de voir les pièces réellement ») : chaque pièce devient un VOLUME, l'enveloppe
   convexe de ses sommets et de points pris sur ses arêtes circulaires (sinon un axe n'aurait que 2 sommets) ;
   boîte épaissie si les points sont tous dans un plan ou sur une ligne. `budget` = triangles en tout. */
const STTRI_TRIS=3000000;      // triangles en tout (toutes les places)
const STTRI_HMAX=240;          // points au plus par enveloppe
const STTRI_CERCLES=32,STTRI_CPTS=12; // cercles pris par pièce, points par cercle
const STTRI_DESCEND=/(SHAPE_REPRESENTATION|BREP|SHELL|FACE|BOUND|LOOP|EDGE|SURFACE_MODEL)/;
// Arcs : EDGE_CURVE(nom, sommet 1, sommet 2, CIRCLE ou SURFACE_CURVE(CIRCLE), même sens) ; points pris sur la portion de l'arête seulement
// Enveloppe convexe (ajout point par point) de n points P[3n] → {v:Float64Array, t:Uint32Array}, ou null si plate
function stTriEnveloppe(P){
  const n=P.length/3;if(n<4)return null;
  let e=0;for(let a=0;a<3;a++){let lo=Infinity,hi=-Infinity;for(let i=0;i<n;i++){const v=P[i*3+a];if(v<lo)lo=v;if(v>hi)hi=v;}e=Math.max(e,hi-lo);}
  if(!(e>0))return null;
  const eps=e*1e-7;
  const X=i=>P[i*3],Y=i=>P[i*3+1],Zc=i=>P[i*3+2];
  const d2=(i,j)=>(X(i)-X(j))**2+(Y(i)-Y(j))**2+(Zc(i)-Zc(j))**2;
  let i0=0;for(let i=1;i<n;i++)if(X(i)<X(i0))i0=i;
  let i1=-1,b=0;for(let i=0;i<n;i++){const d=d2(i,i0);if(d>b){b=d;i1=i;}}
  if(i1<0||Math.sqrt(b)<e*1e-4)return null;
  const ux=X(i1)-X(i0),uy=Y(i1)-Y(i0),uz=Zc(i1)-Zc(i0);
  let i2=-1;b=0;
  for(let i=0;i<n;i++){const wx=X(i)-X(i0),wy=Y(i)-Y(i0),wz=Zc(i)-Zc(i0);
    const c=(uy*wz-uz*wy)**2+(uz*wx-ux*wz)**2+(ux*wy-uy*wx)**2;if(c>b){b=c;i2=i;}}
  if(i2<0||Math.sqrt(b)/Math.sqrt(ux*ux+uy*uy+uz*uz)<e*1e-3)return null;
  const F=[];
  const face=(a,bb,c)=>{
    const ax=X(bb)-X(a),ay=Y(bb)-Y(a),az=Zc(bb)-Zc(a),bx=X(c)-X(a),by=Y(c)-Y(a),bz=Zc(c)-Zc(a);
    let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
    return{a,b:bb,c,nx,ny,nz,d:nx*X(a)+ny*Y(a)+nz*Zc(a),vie:true};
  };
  const f0=face(i0,i1,i2);
  let i3=-1;b=0;for(let i=0;i<n;i++){const h=Math.abs(f0.nx*X(i)+f0.ny*Y(i)+f0.nz*Zc(i)-f0.d);if(h>b){b=h;i3=i;}}
  if(i3<0||b<e*1e-3)return null;
  const cx=(X(i0)+X(i1)+X(i2)+X(i3))/4,cy=(Y(i0)+Y(i1)+Y(i2)+Y(i3))/4,cz=(Zc(i0)+Zc(i1)+Zc(i2)+Zc(i3))/4;
  for(const [a,bb,c] of [[i0,i1,i2],[i0,i1,i3],[i0,i2,i3],[i1,i2,i3]]){
    let f=face(a,bb,c);if(f.nx*cx+f.ny*cy+f.nz*cz-f.d>0)f=face(a,c,bb);F.push(f);
  }
  let vivantes=F.slice();
  for(let p=0;p<n;p++){
    if(p===i0||p===i1||p===i2||p===i3)continue;
    const x=X(p),y=Y(p),z=Zc(p),vis=[];
    for(const f of vivantes)if(f.nx*x+f.ny*y+f.nz*z-f.d>eps)vis.push(f);
    if(!vis.length)continue;
    const ar=new Set();
    for(const f of vis){f.vie=false;ar.add(f.a*n+f.b);ar.add(f.b*n+f.c);ar.add(f.c*n+f.a);}
    const neuves=[];
    for(const f of vis)for(const [a,bb] of [[f.a,f.b],[f.b,f.c],[f.c,f.a]])if(!ar.has(bb*n+a))neuves.push(face(a,bb,p));
    vivantes=vivantes.filter(f=>f.vie).concat(neuves);
    if(vivantes.length>8*n)return null; // garde-fou (calcul instable)
  }
  const re=new Int32Array(n).fill(-1),v=[],t=new Uint32Array(vivantes.length*3);let k=0;
  for(const f of vivantes)for(const i of [f.a,f.b,f.c]){if(re[i]<0){re[i]=v.length/3;v.push(X(i),Y(i),Zc(i));}t[k++]=re[i];}
  return{v:Float64Array.from(v),t};
}
// Boîte des points (épaissie si plate) : 8 sommets, 12 triangles vers l'extérieur
function stTriBoite(P){
  const n=P.length/3;if(!n)return null;
  const mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<n;i++)for(let a=0;a<3;a++){const v=P[i*3+a];if(v<mn[a])mn[a]=v;if(v>mx[a])mx[a]=v;}
  const e=Math.max(mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2]),ep=Math.max(e*0.02,1e-3);
  for(let a=0;a<3;a++)if(mx[a]-mn[a]<ep){const c=(mx[a]+mn[a])/2;mn[a]=c-ep/2;mx[a]=c+ep/2;}
  const v=new Float64Array(24);
  for(let i=0;i<8;i++){v[i*3]=i&1?mx[0]:mn[0];v[i*3+1]=i&2?mx[1]:mn[1];v[i*3+2]=i&4?mx[2]:mn[2];}
  const t=Uint32Array.from([0,2,1,1,2,3, 4,5,6,5,7,6, 0,1,4,1,5,4, 2,6,3,3,6,7, 0,4,2,2,4,6, 1,3,5,3,7,5]);
  return{v,t};
}
function stTriRepere(o,z,x){
  // matrice 3×4 (colonnes x, y, z, origine) d'un AXIS2_PLACEMENT_3D
  const nz=Math.hypot(z[0],z[1],z[2])||1;z=[z[0]/nz,z[1]/nz,z[2]/nz];
  let d=x[0]*z[0]+x[1]*z[1]+x[2]*z[2];x=[x[0]-d*z[0],x[1]-d*z[1],x[2]-d*z[2]];
  let nx=Math.hypot(x[0],x[1],x[2]);
  if(nx<1e-9){x=Math.abs(z[0])<0.9?[1,0,0]:[0,1,0];d=x[0]*z[0]+x[1]*z[1]+x[2]*z[2];x=[x[0]-d*z[0],x[1]-d*z[1],x[2]-d*z[2]];nx=Math.hypot(x[0],x[1],x[2]);}
  x=[x[0]/nx,x[1]/nx,x[2]/nx];
  const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]];
  return [x[0],y[0],z[0],o[0], x[1],y[1],z[1],o[1], x[2],y[2],z[2],o[2]];
}
function stTriMul(a,b){ // a·b (3×4, dernière ligne 0 0 0 1)
  const r=new Array(12);
  for(let i=0;i<3;i++){for(let j=0;j<4;j++){let s=a[i*4]*b[j]+a[i*4+1]*b[4+j]+a[i*4+2]*b[8+j];if(j===3)s+=a[i*4+3];r[i*4+j]=s;}}
  return r;
}
function stTriInv(a){ // repère orthonormé : transposée
  const r=[a[0],a[4],a[8],0, a[1],a[5],a[9],0, a[2],a[6],a[10],0];
  for(let i=0;i<3;i++)r[i*4+3]=-(r[i*4]*a[3]+r[i*4+1]*a[7]+r[i*4+2]*a[11]);
  return r;
}
async function stTriMaquette(ix,prog,budget){
  budget=budget||STTRI_TRIS;
  const T=ix.typeNum,ty=nm=>{const v=T.get(nm);return v===undefined?-2:v;};
  const tSDR=ty('SHAPE_DEFINITION_REPRESENTATION'),tPDS=ty('PRODUCT_DEFINITION_SHAPE'),tSRR=ty('SHAPE_REPRESENTATION_RELATIONSHIP'),
    tCDSR=ty('CONTEXT_DEPENDENT_SHAPE_REPRESENTATION'),tIDT=ty('ITEM_DEFINED_TRANSFORMATION'),tVP=ty('VERTEX_POINT'),tA2=ty('AXIS2_PLACEMENT_3D'),
    tEC=ty('EDGE_CURVE'),tCI=ty('CIRCLE'),tSC=ty('SURFACE_CURVE'),tSE=ty('SEAM_CURVE');
  const typ=ix.typ,refs=ix.refs,r0=ix.r0,n=ix.n,A=ix.arbre;
  const ref=(k,i)=>{const j=r0[k]+i;return j<r0[k+1]?refs[j]:-1;};
  const desc=new Uint8Array(ix.types.length);ix.types.forEach((t,i)=>{desc[i]=STTRI_DESCEND.test(t)&&!/PLACEMENT/.test(t)?1:0;});
  // 1) représentation de chaque produit, liens entre représentations, placements des NAUO
  const repDe=new Map(),liens=new Map(),cdsr=new Map();
  const lier=(a,b)=>{if(a<0||b<0)return;let l=liens.get(a);if(!l)liens.set(a,l=[]);l.push(b);};
  for(let k=0;k<n;k++){
    const t=typ[k];
    if(t===tSDR){const pds=ref(k,0),sr=ref(k,1);if(pds>=0&&sr>=0&&typ[pds]===tPDS){const pd=ref(pds,0);if(A.noeuds.has(pd))repDe.set(pd,sr);}}
    else if(t===tSRR){const a=ref(k,0),b=ref(k,1);lier(a,b);lier(b,a);}
    else if(t===tCDSR){
      const rr=ref(k,0),pds=ref(k,1);if(rr<0||pds<0)continue;
      let r1=-1,r2=-1,idt=-1;
      for(let j=r0[rr];j<r0[rr+1];j++){const x=refs[j];if(x<0)continue;if(typ[x]===tIDT)idt=x;else if(r1<0)r1=x;else if(r2<0)r2=x;}
      if(idt>=0)cdsr.set(ref(pds,0),{r1,r2,idt});
    }
    if(prog&&(k&1048575)===0)await prog(0.3*k/n);
  }
  // 2) sommets de chaque produit (topologie seulement : ni surfaces ni courbes), et ses arêtes circulaires
  const srs=new Set(repDe.values()),vu=new Uint8Array(n),sommets=new Map(),cercles=new Map();
  const cercleDe=x=>{if(x<0)return -1;if(typ[x]===tCI)return x;if(typ[x]===tSC||typ[x]===tSE){const c=ref(x,0);return c>=0&&typ[c]===tCI?c:-1;}return -1;};
  let fait=0;
  for(const [pd,sr] of repDe){
    const reps=[sr];
    for(let q=0;q<reps.length;q++)for(const b of (liens.get(reps[q])||[]))if(reps.indexOf(b)<0&&!srs.has(b))reps.push(b);
    const V=[],C=[],st=reps.slice();
    while(st.length){
      const k=st.pop();if(vu[k])continue;vu[k]=1;
      if(typ[k]===tVP){V.push(k);continue;}
      if(!desc[typ[k]])continue;
      if(typ[k]===tEC&&cercleDe(ref(k,2))>=0)C.push(k); // arête en arc de cercle (prise une fois : vu)
      for(let j=r0[k];j<r0[k+1];j++){const x=refs[j];if(x>=0&&!vu[x]&&(desc[typ[x]]||typ[x]===tVP))st.push(x);}
    }
    if(V.length||C.length){sommets.set(pd,V);if(C.length)cercles.set(pd,C);}
    if(prog&&(++fait&255)===0)await prog(0.3+0.2*fait/repDe.size);
  }
  // 3) places de chaque pièce dans l'arbre
  const occ=[];
  const marche=(pd,rac,chemin,prof)=>{
    if(prof>64||occ.length>500000)return;
    const nd=A.noeuds.get(pd);
    // un sous-ensemble ne montre que de vraies formes (pas un point ou un repère isolé)
    if(sommets.has(pd)&&!(nd&&nd.enfants.length&&sommets.get(pd).length<8))occ.push({pd,rac,chemin});
    if(nd)for(const e of nd.enfants)marche(e.pd,rac,chemin.concat(e.nauo),prof+1);
  };
  for(const r of A.racines)marche(r,r,[],0);
  // 4) même plafond de points d'enveloppe pour toutes les pièces : au plus budget triangles (≤ 2 par point)
  const nbOcc=new Map();occ.forEach(o=>nbOcc.set(o.pd,(nbOcc.get(o.pd)||0)+1));
  const nPts=pd=>sommets.get(pd).length+STTRI_CPTS*Math.min(STTRI_CERCLES,(cercles.get(pd)||[]).length);
  const total=K=>{let s=0;nbOcc.forEach((c,pd)=>{s+=c*Math.max(12,2*Math.min(K,nPts(pd)));});return s;};
  let K=4;{let lo=4,hi=STTRI_HMAX;while(lo<hi){const m=(lo+hi+1)>>1;if(total(m)<=budget)lo=m;else hi=m-1;}K=lo;}
  const parmi=(L,m)=>{const S=new Int32Array(m);for(let i=0;i<m;i++)S[i]=L[Math.floor(i*L.length/m)];return S;};
  const ech=new Map(),echC=new Map();
  nbOcc.forEach((c,pd)=>{
    const V=sommets.get(pd),Cs=cercles.get(pd)||[];
    const nc=Math.min(Cs.length,STTRI_CERCLES,Math.floor(K/2/STTRI_CPTS)),nv=Math.min(V.length,K-nc*STTRI_CPTS);
    ech.set(pd,parmi(V,nv));echC.set(pd,parmi(Cs,nc));
  });
  // 5) entités à relire : points des sommets gardés, repères des placements et leurs points / directions
  const besoin=new Set();
  const aj2=a=>{if(a<0||typ[a]!==tA2)return;besoin.add(a);for(let j=r0[a];j<r0[a+1];j++)if(refs[j]>=0)besoin.add(refs[j]);};
  ech.forEach(S=>{for(const v of S){const p=ref(v,0);if(p>=0)besoin.add(p);}});
  echC.forEach(S=>{for(const e of S){const c=cercleDe(ref(e,2));besoin.add(e);besoin.add(c);aj2(ref(c,0));
    for(const v of [ref(e,0),ref(e,1)])if(v>=0&&typ[v]===tVP){const q=ref(v,0);if(q>=0)besoin.add(q);}}});
  const placements=new Set();occ.forEach(o=>o.chemin.forEach(na=>{if(cdsr.has(na))placements.add(na);}));
  placements.forEach(na=>{const c=cdsr.get(na);aj2(ref(c.idt,0));aj2(ref(c.idt,1));});
  const R=Int32Array.from(besoin).sort((a,b)=>ix.deb[a]-ix.deb[b]);
  const L=stTriLecteur(ix.src),Z={dec:(typeof TextDecoder!=='undefined')?new TextDecoder('latin1'):null};
  const num=new Map(),a2t=new Map(),rayon=new Map(),sens=new Map();
  for(let i=0;i<R.length;){
    const a=ix.deb[R[i]];let b=a+ix.lon[R[i]],j=i;
    while(j+1<R.length){const d=ix.deb[R[j+1]],e=d+ix.lon[R[j+1]];if(e-a>STTRI_MORCEAU||d-b>(1<<20))break;j++;if(e>b)b=e;}
    const u=await L.lire(a,b);
    for(let q=i;q<=j;q++){
      const k=R[q],t=stTriLatin(Z,u.subarray(ix.deb[k]-a,ix.deb[k]-a+ix.lon[k]));
      if(typ[k]===tA2){a2t.set(k,t);continue;}
      if(typ[k]===tEC){sens.set(k,!/\.F\.\s*\)\s*;?\s*$/.test(t));continue;}
      if(typ[k]===tCI){const z=t.replace(/'(?:[^']|'')*'/g,"''"),q=z.lastIndexOf(','),f=z.lastIndexOf(')');rayon.set(k,parseFloat(z.slice(q+1,f)));continue;}
      const p=t.lastIndexOf('('),f=t.indexOf(')',p);if(p<0||f<0)continue;
      const v=t.slice(p+1,f).split(',').map(parseFloat);
      num.set(k,[v[0]||0,v[1]||0,v[2]||0]);
    }
    i=j+1;
    if(prog)await prog(0.5+0.45*i/R.length);
  }
  const memoA=new Map();
  const repere=a=>{
    if(memoA.has(a))return memoA.get(a);
    let M=null;const t=a2t.get(a);
    if(t){
      const s=t.replace(/'(?:[^']|'')*'/g,"''"),args=s.slice(s.indexOf('(')+1).split(',').map(x=>x.trim());
      const v=(tok,def)=>{const m=/^#(\d+)/.exec(tok||'');if(!m)return def;const r=+m[1]<ix.rang.length?ix.rang[+m[1]]:-1;return num.get(r)||def;};
      M=stTriRepere(v(args[1],[0,0,0]),v(args[2],[0,0,1]),v(args[3],[1,0,0]));
    }
    memoA.set(a,M);return M;
  };
  const ID=[1,0,0,0,0,1,0,0,0,0,1,0];
  const memoP=new Map();
  const place=na=>{ // enfant → parent
    if(memoP.has(na))return memoP.get(na);
    let M=ID;const c=cdsr.get(na);
    if(c){
      const rc=repDe.get(ref(na,1)),i1=ref(c.idt,0),i2=ref(c.idt,1);
      const [ac,ap]=c.r2===rc&&c.r1!==rc?[i2,i1]:[i1,i2];
      const Ac=repere(ac),Ap=repere(ap);
      if(Ac&&Ap)M=stTriMul(Ap,stTriInv(Ac));
    }
    memoP.set(na,M);return M;
  };
  // 6) une enveloppe par pièce (dans son repère), recopiée à chacune de ses places
  const formes=new Map();let fpd=0;
  for(const pd of nbOcc.keys()){
    const P=[];
    for(const v of ech.get(pd)){const p=num.get(ref(v,0));if(p)P.push(p[0],p[1],p[2]);}
    for(const e of echC.get(pd)){
      const c=cercleDe(ref(e,2)),M=repere(ref(c,0)),r=rayon.get(c);if(!M||!(r>0))continue;
      const pt=v=>v>=0&&typ[v]===tVP?num.get(ref(v,0)):null,p1=pt(ref(e,0)),p2=pt(ref(e,1));
      const ang=p=>{const dx=p[0]-M[3],dy=p[1]-M[7],dz=p[2]-M[11];return Math.atan2(dx*M[1]+dy*M[5]+dz*M[9],dx*M[0]+dy*M[4]+dz*M[8]);};
      let a0=0,da=2*Math.PI;
      if(p1&&p2&&Math.hypot(p1[0]-p2[0],p1[1]-p2[1],p1[2]-p2[2])>r*1e-6){
        let a1=ang(p1),a2=ang(p2);if(sens.get(e)===false){const x=a1;a1=a2;a2=x;}
        a0=a1;da=a2-a1;while(da<=0)da+=2*Math.PI;
      }
      const m=Math.max(2,Math.ceil(STTRI_CPTS*da/(2*Math.PI)));
      for(let i=0;i<=m;i++){const a=a0+da*i/m,u=r*Math.cos(a),w=r*Math.sin(a);
        P.push(M[3]+M[0]*u+M[1]*w,M[7]+M[4]*u+M[5]*w,M[11]+M[8]*u+M[9]*w);}
    }
    let f=null,boite=0;
    if(P.length>=12){try{f=stTriEnveloppe(P);}catch(e){f=null;}}
    if(!f&&P.length>=6){f=stTriBoite(P);boite=1;}
    if(f)formes.set(pd,{v:f.v,t:f.t,boite});
    if(prog&&(++fpd&255)===0)await prog(0.95+0.04*fpd/nbOcc.size);
  }
  const occF=occ.filter(o=>formes.has(o.pd));
  let nv=0,nt=0,nch=0;occF.forEach(o=>{const f=formes.get(o.pd);nv+=f.v.length/3;nt+=f.t.length;nch+=o.chemin.length;});
  const pos=new Float32Array(nv*3),idx=new Uint32Array(nt),off=new Uint32Array(occF.length+1),toff=new Uint32Array(occF.length+1);
  const opd=new Int32Array(occF.length),orac=new Int32Array(occF.length),boite=new Uint8Array(occF.length);
  const chOff=new Uint32Array(occF.length+1),ch=new Int32Array(nch);
  let w=0,ti=0,c0=0;
  occF.forEach((o,i)=>{
    let M=ID;for(const na of o.chemin)M=stTriMul(M,place(na));
    const f=formes.get(o.pd),V=f.v,base=w;
    off[i]=w;toff[i]=ti;opd[i]=o.pd;orac[i]=o.rac;boite[i]=f.boite;chOff[i]=c0;for(const na of o.chemin)ch[c0++]=na;
    for(let q=0;q<V.length;q+=3){
      const x=V[q],y=V[q+1],z=V[q+2];
      pos[w*3]=M[0]*x+M[1]*y+M[2]*z+M[3];pos[w*3+1]=M[4]*x+M[5]*y+M[6]*z+M[7];pos[w*3+2]=M[8]*x+M[9]*y+M[10]*z+M[11];w++;
    }
    for(let q=0;q<f.t.length;q++)idx[ti++]=base+f.t[q];
  });
  off[occF.length]=w;toff[occF.length]=ti;chOff[occF.length]=c0;
  if(prog)await prog(1);
  return{pos,idx,off,toff,pd:opd,rac:orac,boite,chOff,ch,K};
}
