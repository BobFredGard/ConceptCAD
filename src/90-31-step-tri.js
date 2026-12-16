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
   V1.8.10 avait mis une enveloppe convexe par pièce ; V1.8.14 (Fred : « on distingue mal les pièces, toutes
   déformées… j'aimais bien le nuage de points ») : retour au nuage (avec des points sur les arcs), et les VRAIES
   arêtes (EDGE_CURVE : droites, arcs sur leur seule portion, B-splines par leurs points de contrôle) :
   - stTriFilDeFer : toute la machine, au plus STTRI_SEGS segments (même nombre maximum d'arêtes par pièce) ;
   - stTriDetail : toutes les arêtes des places demandées (survol d'un sous-ensemble).
   La vraie forme ombrée vient du noyau, au clic (stTriForme, 90-33). */
const STTRI_POINTS=1500000;   // points du nuage, toutes les places
const STTRI_SEGS=2500000;     // segments du fil de fer de toute la machine
const STTRI_DETAIL=600000;    // segments au plus pour le détail d'un sous-ensemble
const STTRI_CERCLES=32,STTRI_CPTS=12; // cercles pris par pièce pour le nuage, points par tour
const STTRI_DESCEND=/(SHAPE_REPRESENTATION|BREP|SHELL|FACE|BOUND|LOOP|EDGE|SURFACE_MODEL)/;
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
// Points d'un arc de cercle (repère M du CIRCLE, rayon r) entre les sommets p1 et p2 (cercle entier si confondus ou absents),
// parcouru dans le sens de l'arête (direct = même sens que le cercle) ; n points par tour ; ajoutés à out (x, y, z…)
function stTriArc(M,r,p1,p2,direct,n,out){
  const ang=p=>{const dx=p[0]-M[3],dy=p[1]-M[7],dz=p[2]-M[11];return Math.atan2(dx*M[1]+dy*M[5]+dz*M[9],dx*M[0]+dy*M[4]+dz*M[8]);};
  let a0=0,da=2*Math.PI;
  if(p1&&p2&&Math.hypot(p1[0]-p2[0],p1[1]-p2[1],p1[2]-p2[2])>r*1e-6){
    let a1=ang(p1),a2=ang(p2);if(!direct){const x=a1;a1=a2;a2=x;}
    a0=a1;da=a2-a1;while(da<=0)da+=2*Math.PI;
  }
  const m=Math.max(2,Math.ceil(n*da/(2*Math.PI)));
  for(let i=0;i<=m;i++){const a=a0+da*i/m,u=r*Math.cos(a),w=r*Math.sin(a);
    out.push(M[3]+M[0]*u+M[1]*w,M[7]+M[4]*u+M[5]*w,M[11]+M[8]*u+M[9]*w);}
  return m;
}
// Relit les entités R (rangs) par morceaux, dans l'ordre du fichier : fn(rang, texte)
async function stTriRelire(ix,R,fn,prog){
  R=Int32Array.from(R).sort((a,b)=>ix.deb[a]-ix.deb[b]);
  const L=stTriLecteur(ix.src),Z={dec:(typeof TextDecoder!=='undefined')?new TextDecoder('latin1'):null};
  for(let i=0;i<R.length;){
    const a=ix.deb[R[i]];let b=a+ix.lon[R[i]],j=i;
    while(j+1<R.length){const d=ix.deb[R[j+1]],e=d+ix.lon[R[j+1]];if(e-a>STTRI_MORCEAU||d-b>(1<<20))break;j++;if(e>b)b=e;}
    const u=await L.lire(a,b);
    for(let q=i;q<=j;q++){const k=R[q];fn(k,stTriLatin(Z,u.subarray(ix.deb[k]-a,ix.deb[k]-a+ix.lon[k])));}
    i=j+1;
    if(prog)await prog(i/R.length);
  }
}
// Lecteur de valeurs commun : points, repères, rayons, sens des arêtes (rangs → valeurs)
function stTriValeurs(ix,G){
  const num=new Map(),a2t=new Map(),rayon=new Map(),sens=new Map(),memoA=new Map();
  const lu=(k,t)=>{
    const y=ix.typ[k];
    if(y===G.tA2){a2t.set(k,t);return;}
    if(y===G.tEC){sens.set(k,!/\.F\.\s*\)\s*;?\s*$/.test(t));return;}
    if(y===G.tCI){const z=t.replace(/'(?:[^']|'')*'/g,"''"),q=z.lastIndexOf(','),f=z.lastIndexOf(')');rayon.set(k,parseFloat(z.slice(q+1,f)));return;}
    const p=t.lastIndexOf('('),f=t.indexOf(')',p);if(p<0||f<0)return;
    const v=t.slice(p+1,f).split(',').map(parseFloat);
    num.set(k,[v[0]||0,v[1]||0,v[2]||0]);
  };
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
  return{num,rayon,sens,lu,repere};
}
// Types et accès aux références, communs à la maquette et aux arêtes
function stTriGeo(ix){
  const T=ix.typeNum,ty=nm=>{const v=T.get(nm);return v===undefined?-2:v;};
  const G={tSDR:ty('SHAPE_DEFINITION_REPRESENTATION'),tPDS:ty('PRODUCT_DEFINITION_SHAPE'),tSRR:ty('SHAPE_REPRESENTATION_RELATIONSHIP'),
    tCDSR:ty('CONTEXT_DEPENDENT_SHAPE_REPRESENTATION'),tIDT:ty('ITEM_DEFINED_TRANSFORMATION'),tVP:ty('VERTEX_POINT'),tA2:ty('AXIS2_PLACEMENT_3D'),
    tEC:ty('EDGE_CURVE'),tCI:ty('CIRCLE'),tSC:ty('SURFACE_CURVE'),tSE:ty('SEAM_CURVE'),tCP:ty('CARTESIAN_POINT')};
  const typ=ix.typ,refs=ix.refs,r0=ix.r0;
  G.ref=(k,i)=>{const j=r0[k]+i;return j<r0[k+1]?refs[j]:-1;};
  G.bs=new Uint8Array(ix.types.length);ix.types.forEach((t,i)=>{G.bs[i]=/B_SPLINE_CURVE/.test(t)?1:0;});
  G.courbe=e=>{let c=G.ref(e,2);if(c>=0&&(typ[c]===G.tSC||typ[c]===G.tSE))c=G.ref(c,0);return c;};
  G.cercleDe=e=>{const c=G.courbe(e);return c>=0&&typ[c]===G.tCI?c:-1;};
  G.aj2=(a,S)=>{if(a<0||typ[a]!==G.tA2)return;S.add(a);for(let j=r0[a];j<r0[a+1];j++)if(refs[j]>=0)S.add(refs[j]);};
  return G;
}
async function stTriMaquette(ix,prog,budget){
  budget=budget||STTRI_POINTS;
  const G=stTriGeo(ix),ref=G.ref,cercleDe=G.cercleDe;
  const typ=ix.typ,refs=ix.refs,r0=ix.r0,n=ix.n,A=ix.arbre;
  const desc=new Uint8Array(ix.types.length);ix.types.forEach((t,i)=>{desc[i]=STTRI_DESCEND.test(t)&&!/PLACEMENT/.test(t)?1:0;});
  // 1) représentation de chaque produit, liens entre représentations, placements des NAUO
  const repDe=new Map(),liens=new Map(),cdsr=new Map();
  const lier=(a,b)=>{if(a<0||b<0)return;let l=liens.get(a);if(!l)liens.set(a,l=[]);l.push(b);};
  for(let k=0;k<n;k++){
    const t=typ[k];
    if(t===G.tSDR){const pds=ref(k,0),sr=ref(k,1);if(pds>=0&&sr>=0&&typ[pds]===G.tPDS){const pd=ref(pds,0);if(A.noeuds.has(pd))repDe.set(pd,sr);}}
    else if(t===G.tSRR){const a=ref(k,0),b=ref(k,1);lier(a,b);lier(b,a);}
    else if(t===G.tCDSR){
      const rr=ref(k,0),pds=ref(k,1);if(rr<0||pds<0)continue;
      let r1=-1,r2=-1,idt=-1;
      for(let j=r0[rr];j<r0[rr+1];j++){const x=refs[j];if(x<0)continue;if(typ[x]===G.tIDT)idt=x;else if(r1<0)r1=x;else if(r2<0)r2=x;}
      if(idt>=0)cdsr.set(ref(pds,0),{r1,r2,idt});
    }
    if(prog&&(k&1048575)===0)await prog(0.3*k/n);
  }
  // 2) sommets et arêtes de chaque produit (topologie seulement : ni surfaces ni courbes)
  const srs=new Set(repDe.values()),vu=new Uint8Array(n),sommets=new Map(),cercles=new Map(),aretes=new Map();
  let fait=0;
  for(const [pd,sr] of repDe){
    const reps=[sr];
    for(let q=0;q<reps.length;q++)for(const b of (liens.get(reps[q])||[]))if(reps.indexOf(b)<0&&!srs.has(b))reps.push(b);
    const V=[],C=[],E=[],st=reps.slice();
    while(st.length){
      const k=st.pop();if(vu[k])continue;vu[k]=1;
      if(typ[k]===G.tVP){V.push(k);continue;}
      if(!desc[typ[k]])continue;
      if(typ[k]===G.tEC){E.push(k);if(cercleDe(k)>=0)C.push(k);} // arête (prise une fois : vu)
      for(let j=r0[k];j<r0[k+1];j++){const x=refs[j];if(x>=0&&!vu[x]&&(desc[typ[x]]||typ[x]===G.tVP))st.push(x);}
    }
    if(V.length||C.length){sommets.set(pd,V);if(C.length)cercles.set(pd,C);if(E.length)aretes.set(pd,Int32Array.from(E));}
    if(prog&&(++fait&255)===0)await prog(0.3+0.2*fait/repDe.size);
  }
  // 3) places de chaque pièce dans l'arbre
  const occ=[];
  const marche=(pd,rac,chemin,prof)=>{
    if(prof>64||occ.length>500000)return;
    const nd=A.noeuds.get(pd);
    // un sous-ensemble ne montre que de vraies formes (pas un point, un repère ou un cercle de construction isolé)
    if(sommets.has(pd)&&!(nd&&nd.enfants.length&&sommets.get(pd).length<8))occ.push({pd,rac,chemin});
    if(nd)for(const e of nd.enfants)marche(e.pd,rac,chemin.concat(e.nauo),prof+1);
  };
  for(const r of A.racines)marche(r,r,[],0);
  // 4) même plafond de points pour toutes les pièces : au plus budget points
  const nbOcc=new Map();occ.forEach(o=>nbOcc.set(o.pd,(nbOcc.get(o.pd)||0)+1));
  const PA=STTRI_CPTS+1;
  const nPts=pd=>sommets.get(pd).length+PA*Math.min(STTRI_CERCLES,(cercles.get(pd)||[]).length);
  const total=K=>{let s=0;nbOcc.forEach((c,pd)=>{s+=c*Math.min(K,nPts(pd));});return s;};
  let K=1;{let lo=1,hi=1<<20;while(lo<hi){const m=(lo+hi+1)>>1;if(total(m)<=budget)lo=m;else hi=m-1;}K=lo;}
  const parmi=(L,m)=>{const S=new Int32Array(m);for(let i=0;i<m;i++)S[i]=L[Math.floor(i*L.length/m)];return S;};
  const ech=new Map(),echC=new Map();
  nbOcc.forEach((c,pd)=>{
    const V=sommets.get(pd),Cs=cercles.get(pd)||[];
    const nc=Math.min(Cs.length,STTRI_CERCLES,Math.floor(K/2/PA)),nv=Math.min(V.length,K-nc*PA);
    ech.set(pd,parmi(V,nv));echC.set(pd,parmi(Cs,nc));
  });
  // 5) entités à relire : points des sommets gardés, cercles, repères des placements et leurs points / directions
  const besoin=new Set();
  ech.forEach(S=>{for(const v of S){const p=ref(v,0);if(p>=0)besoin.add(p);}});
  echC.forEach(S=>{for(const e of S){const c=cercleDe(e);besoin.add(e);besoin.add(c);G.aj2(ref(c,0),besoin);
    for(const v of [ref(e,0),ref(e,1)])if(v>=0&&typ[v]===G.tVP){const q=ref(v,0);if(q>=0)besoin.add(q);}}});
  const placements=new Set();occ.forEach(o=>o.chemin.forEach(na=>{if(cdsr.has(na))placements.add(na);}));
  placements.forEach(na=>{const c=cdsr.get(na);G.aj2(ref(c.idt,0),besoin);G.aj2(ref(c.idt,1),besoin);});
  const W=stTriValeurs(ix,G),num=W.num;
  await stTriRelire(ix,besoin,W.lu,prog?f=>prog(0.5+0.45*f):null);
  const ID=[1,0,0,0,0,1,0,0,0,0,1,0];
  const memoP=new Map();
  const place=na=>{ // enfant → parent
    if(memoP.has(na))return memoP.get(na);
    let M=ID;const c=cdsr.get(na);
    if(c){
      const rc=repDe.get(ref(na,1)),i1=ref(c.idt,0),i2=ref(c.idt,1);
      const [ac,ap]=c.r2===rc&&c.r1!==rc?[i2,i1]:[i1,i2];
      const Ac=W.repere(ac),Ap=W.repere(ap);
      if(Ac&&Ap)M=stTriMul(Ap,stTriInv(Ac));
    }
    memoP.set(na,M);return M;
  };
  // 6) points de chaque pièce (dans son repère), recopiés à chacune de ses places
  const formes=new Map();
  for(const pd of nbOcc.keys()){
    const P=[];
    for(const v of ech.get(pd)){const p=num.get(ref(v,0));if(p)P.push(p[0],p[1],p[2]);}
    for(const e of echC.get(pd)){
      const c=cercleDe(e),M=W.repere(ref(c,0)),r=W.rayon.get(c);if(!M||!(r>0))continue;
      const pt=v=>v>=0&&typ[v]===G.tVP?num.get(ref(v,0)):null;
      stTriArc(M,r,pt(ref(e,0)),pt(ref(e,1)),W.sens.get(e)!==false,STTRI_CPTS,P);
    }
    if(P.length)formes.set(pd,P);
  }
  const occF=occ.filter(o=>formes.has(o.pd));
  let nv=0,nch=0;occF.forEach(o=>{nv+=formes.get(o.pd).length/3;nch+=o.chemin.length;});
  const pos=new Float32Array(nv*3),off=new Uint32Array(occF.length+1),mat=new Float64Array(occF.length*12);
  const opd=new Int32Array(occF.length),orac=new Int32Array(occF.length);
  const chOff=new Uint32Array(occF.length+1),ch=new Int32Array(nch);
  let w=0,c0=0;
  occF.forEach((o,i)=>{
    let M=ID;for(const na of o.chemin)M=stTriMul(M,place(na));
    mat.set(M,i*12);
    const V=formes.get(o.pd);
    off[i]=w;opd[i]=o.pd;orac[i]=o.rac;chOff[i]=c0;for(const na of o.chemin)ch[c0++]=na;
    for(let q=0;q<V.length;q+=3){
      const x=V[q],y=V[q+1],z=V[q+2];
      pos[w*3]=M[0]*x+M[1]*y+M[2]*z+M[3];pos[w*3+1]=M[4]*x+M[5]*y+M[6]*z+M[7];pos[w*3+2]=M[8]*x+M[9]*y+M[10]*z+M[11];w++;
    }
  });
  off[occF.length]=w;chOff[occF.length]=c0;
  if(prog)await prog(1);
  // _etat : gardé dans le fil (arêtes à la demande), jamais envoyé à la page
  return{pos,off,pd:opd,rac:orac,chOff,ch,K,_etat:{G,aretes,mat,pd:opd,memo:new Map(),memoN:0}};
}
// Segments (repère de la pièce) des arêtes E[] : droites v1→v2, arcs sur leur portion, B-splines par leurs points de contrôle.
// → Map arête → Float32Array (x1 y1 z1 x2 y2 z2…)
async function stTriSegments(ix,G,E,parTour,prog){
  const typ=ix.typ,ref=G.ref,r0=ix.r0,refs=ix.refs,besoin=new Set();
  const pt=v=>v>=0&&typ[v]===G.tVP?ref(v,0):-1;
  for(const e of E){
    for(const v of [ref(e,0),ref(e,1)]){const q=pt(v);if(q>=0)besoin.add(q);}
    const c=G.courbe(e);if(c<0)continue;
    if(typ[c]===G.tCI){besoin.add(e);besoin.add(c);G.aj2(ref(c,0),besoin);}
    else if(G.bs[typ[c]])for(let j=r0[c];j<r0[c+1];j++){const x=refs[j];if(x>=0&&typ[x]===G.tCP)besoin.add(x);}
  }
  const W=stTriValeurs(ix,G),num=W.num;
  await stTriRelire(ix,besoin,W.lu,prog);
  const S=new Map(),P=[];
  for(const e of E){
    P.length=0;
    const p1=num.get(pt(ref(e,0))),p2=num.get(pt(ref(e,1))),c=G.courbe(e);
    if(c>=0&&typ[c]===G.tCI){const M=W.repere(ref(c,0)),r=W.rayon.get(c);if(M&&r>0)stTriArc(M,r,p1,p2,W.sens.get(e)!==false,parTour,P);}
    else if(c>=0&&G.bs[typ[c]]){for(let j=r0[c];j<r0[c+1];j++){const x=refs[j];if(x>=0&&typ[x]===G.tCP){const p=num.get(x);if(p)P.push(p[0],p[1],p[2]);}}}
    if(!P.length&&p1&&p2&&(p1[0]!==p2[0]||p1[1]!==p2[1]||p1[2]!==p2[2]))P.push(p1[0],p1[1],p1[2],p2[0],p2[1],p2[2]);
    const m=P.length/3-1;if(m<1)continue;
    const f=new Float32Array(m*6);
    for(let i=0;i<m;i++)for(let a=0;a<6;a++)f[i*6+a]=P[i*3+a];
    S.set(e,f);
  }
  return S;
}
// Recopie des segments de chaque pièce à ses places (matrices mat) → {seg (monde), soff (sommets par place)}
function stTriPoser(places,mat,segDe,max){
  let tot=0;const L=[];
  for(const o of places){const s=segDe(o);if(!s)continue;if(L.length&&tot+s.length>max*6)break;L.push([o,s]);tot+=s.length;}
  const seg=new Float32Array(tot),soff=new Uint32Array(places.length+1);let w=0,i=0;
  const pris=new Map(L);
  for(const o of places){
    soff[i++]=w/3;const s=pris.get(o);if(!s)continue;
    const b=o*12,M=mat;
    for(let q=0;q<s.length;q+=3){const x=s[q],y=s[q+1],z=s[q+2];
      seg[w++]=M[b]*x+M[b+1]*y+M[b+2]*z+M[b+3];seg[w++]=M[b+4]*x+M[b+5]*y+M[b+6]*z+M[b+7];seg[w++]=M[b+8]*x+M[b+9]*y+M[b+10]*z+M[b+11];}
  }
  soff[i]=w/3;
  return{seg,soff};
}
// Fil de fer de toute la machine : même nombre maximum d'arêtes par pièce, au plus budget segments
async function stTriFilDeFer(ix,E,prog,budget){
  budget=budget||STTRI_SEGS;
  const nbOcc=new Map();for(const pd of E.pd)nbOcc.set(pd,(nbOcc.get(pd)||0)+1);
  const nE=pd=>{const a=E.aretes.get(pd);return a?a.length:0;};
  const total=K=>{let s=0;nbOcc.forEach((c,pd)=>{s+=c*3*Math.min(K,nE(pd));});return s;}; // ~3 segments par arête (arcs)
  let K=1;{let lo=1,hi=1<<20;while(lo<hi){const m=(lo+hi+1)>>1;if(total(m)<=budget)lo=m;else hi=m-1;}K=lo;}
  const ech=new Map(),tous=[];
  nbOcc.forEach((c,pd)=>{const a=E.aretes.get(pd);if(!a)return;const m=Math.min(K,a.length),S=new Int32Array(m);
    for(let i=0;i<m;i++)S[i]=a[Math.floor(i*a.length/m)];ech.set(pd,S);for(const e of S)tous.push(e);});
  const S=await stTriSegments(ix,E.G,tous,8,prog);
  const parPd=new Map();
  ech.forEach((L,pd)=>{let t=0;for(const e of L){const s=S.get(e);if(s)t+=s.length;}const f=new Float32Array(t);let w=0;
    for(const e of L){const s=S.get(e);if(s){f.set(s,w);w+=s.length;}}parPd.set(pd,f);});
  const places=[];for(let o=0;o<E.pd.length;o++)places.push(o);
  const r=stTriPoser(places,E.mat,o=>parPd.get(E.pd[o]),budget*2);
  r.K=K;return r;
}
// Détail : toutes les arêtes des places demandées (gardées par pièce, au plus ~40 M nombres en mémoire)
async function stTriDetail(ix,E,places,max){
  const manque=[];const vu=new Set();
  for(const o of places){const pd=E.pd[o];if(!vu.has(pd)&&!E.memo.has(pd)){vu.add(pd);manque.push(pd);}}
  // pièces dans l'ordre des places : un gros sous-ensemble se dessine d'abord par ses premières pièces
  let prevu=0;const lot=[];
  for(const pd of manque){const a=E.aretes.get(pd);const n=a?a.length:0;if(prevu&&prevu+n*4>(max||STTRI_DETAIL))break;prevu+=n*4;lot.push(pd);}
  if(lot.length){
    const tous=[];for(const pd of lot){const a=E.aretes.get(pd);if(a)for(const e of a)tous.push(e);}
    const S=await stTriSegments(ix,E.G,tous,24);
    if(E.memoN>4e7){E.memo.clear();E.memoN=0;}
    for(const pd of lot){const a=E.aretes.get(pd)||[];let t=0;for(const e of a){const s=S.get(e);if(s)t+=s.length;}
      const f=new Float32Array(t);let w=0;for(const e of a){const s=S.get(e);if(s){f.set(s,w);w+=s.length;}}
      E.memo.set(pd,f);E.memoN+=t;}
  }
  return stTriPoser(places,E.mat,o=>E.memo.get(E.pd[o]),max||STTRI_DETAIL);
}
