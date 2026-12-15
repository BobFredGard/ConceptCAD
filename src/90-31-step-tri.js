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
      const t=(Z.dec?Z.dec.decode(u.subarray(0,Math.min(u.length,1<<20))):'');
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
