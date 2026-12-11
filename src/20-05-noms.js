/* NOMS UNIQUES DES FACES ET DES ARÊTES — socle.
   Retrouver un élément par sa position échoue dès qu'une voisine arrive plus près de l'ancien
   endroit (Barquette, longueur 230 → 237 : l'esquisse sautait sur l'arête intérieure). Le noyau
   sait pourtant dire ce que chaque face devient à chaque opération : on s'en sert.
   - Une FACE reçoit un nom à sa naissance (« ex_3/e6/flanc », « ex_3/haut »), le garde quand une
     opération la modifie ; coupée, chaque morceau reçoit un nom dérivé (#1, #2…) ; un congé naît
     du nom de son arête (« xf_4[ex_3/haut|ex_3/e6/flanc] »).
   - Une ARÊTE n'a pas de nom propre transmis : elle se nomme par les faces qu'elle sépare, ce qui
     évite tout calcul tant que personne ne la demande.
   Ce module OBSERVE : il ne change jamais un solide, et aucune de ses erreurs ne remonte.
   Table d'un solide : {f:[nom par rang], a:{ancien nom → nom gardé}} ; rang = FindIndex de la
   carte des faces, moins 1. Une copie exacte garde l'ordre, donc sa table (points de contrôle). */
const NOMS_TABLES=new WeakMap();
// V1.7.46 : centres des faces déjà mesurés, par table de noms (rang → [x,y,z]) ; repris à l'étape suivante
const NOMS_CENTRES=new WeakMap();
function nomsCentresDe(T){let C=NOMS_CENTRES.get(T);if(!C)NOMS_CENTRES.set(T,C=[]);return C;}
let nomsActif=true;
let NOMS_CARTE=null;
function nomsCarte(s,t,a){
  if(!NOMS_CARTE)NOMS_CARTE=occt.NCollection_IndexedDataMap_TopoDS_Shape_NCollection_List_TopoDS_Shape_TopTools_ShapeMapHasher||null;
  if(!NOMS_CARTE)return null;
  const m=new NOMS_CARTE();
  occt.TopExp.MapShapesAndAncestors(s,t,a,m);
  return m;
}
function nomsCarteFaces(s){const E=occt.TopAbs_ShapeEnum;return nomsCarte(s,E.TopAbs_FACE,E.TopAbs_SHELL);} // coques ouvertes comprises
function nomsListe(l){
  // Le noyau rend une référence vers sa liste interne : copie avant de la consommer
  // La liste reçue est une copie temporaire : consommée ici. Les éléments rendus sont à libérer (nomsChaque).
  const R=[];if(!l)return R;
  const n=l.Size();if(!n){occFree(l);return R;}
  const cp=new occt.TopTools_ListOfShape_1();
  try{occFree(cp.Assign(l));for(let i=0;i<n;i++){R.push(cp.First_1?cp.First_1():cp.First());cp.RemoveFirst();}}
  finally{try{cp.delete();}catch(e){}occFree(l);}
  return R;
}
function nomsChaque(l,fn){const R=nomsListe(l);try{return R.map(fn);}finally{occDispose(R);}} // chaque élément, puis libéré
function nomsFaceCle(m,i){return occCastLibre(m.FindKey(i),c=>occt.TopoDS.Face_1(c));}
function nomsDe(s){return s?(NOMS_TABLES.get(s)||null):null;}
function nomsPartage(src,dst){
  // dst = copie exacte de src, ou src elle-même sous un autre objet
  if(!nomsActif||!src||!dst)return dst;
  const t=NOMS_TABLES.get(src);if(t)NOMS_TABLES.set(dst,t);
  return dst;
}
function nomsCentre(f){
  try{const b=occFaceBox(f);if(b&&b.pos)return b.pos;}catch(e){}
  return[0,0,0];
}
function nomsTransmet(entrees,api,res,opts){
  // entrees : solides d'entrée ; api : builder (Modified, éventuellement Generated, IsDeleted) ;
  // res : solide obtenu. opts.gen(x,nom) : nom d'une face née de la face x.
  if(!nomsActif||!res)return res;
  let mR=null;
  try{
    const avec=(entrees||[]).filter(s=>s&&NOMS_TABLES.get(s));
    if(!avec.length)return res;
    mR=nomsCarteFaces(res);if(!mR)return res;
    const N=mR.Size(),par=Array.from({length:N},()=>[]),seen=new Set();
    avec.forEach(s=>{
      const T=NOMS_TABLES.get(s);let mS=null;
      try{
        mS=nomsCarteFaces(s);if(!mS)return;
        const n=mS.Size();
        for(let i=1;i<=n;i++){
          const nom=T.f[i-1];if(!nom)continue;
          const x=mS.FindKey(i);
          const ici=mR.FindIndex(x);
          if(ici>0)par[ici-1].push({nom,seul:true});
          let L=[];try{ // x et L libérés en fin de tour
          try{L=nomsListe(api.Modified(x));}catch(e){L=[];}
          // Dépouille : ses faces inclinées ne sont données que par ModifiedShape
          if(!L.length&&ici<=0&&api.ModifiedShape){try{const y=api.ModifiedShape(x);if(y&&!y.IsNull())L=[y];else occFree(y);}catch(e){}}
          const pieces=[];
          L.forEach(y=>{const j=mR.FindIndex(y);if(j>0&&pieces.every(p=>p.j!==j))pieces.push({j,y});});
          if(pieces.length===1)par[pieces[0].j-1].push({nom,seul:true});
          else if(pieces.length>1){
            // Morceaux d'une face coupée : ordre géométrique, pas celui du noyau
            pieces.forEach(p=>{p.c=nomsCentre(p.y);});
            pieces.sort((a,b)=>(a.c[0]-b.c[0])||(a.c[1]-b.c[1])||(a.c[2]-b.c[2]));
            pieces.forEach((p,k)=>par[p.j-1].push({nom:nom+'#'+(k+1),seul:false}));
          }
          }finally{occDispose(L);occFree(x);}
        }
        Object.keys(T.a||{}).forEach(k=>seen.add(JSON.stringify([k,T.a[k]])));
      }finally{try{if(mS)mS.delete();}catch(e){}}
    });
    const f=new Array(N).fill(null),a={};
    seen.forEach(j=>{const q=JSON.parse(j);a[q[0]]=q[1];});
    par.forEach((P,i)=>{
      if(!P.length)return;
      // Faces fusionnées (unification) : le plus petit nom reste, les autres y renvoient
      const noms=[...new Set(P.map(p=>p.nom))].sort();
      f[i]=noms[0];
      noms.slice(1).forEach(x=>{a[x]=noms[0];});
    });
    if(opts&&opts.nais)opts.nais(mR,f);
    // Deux faces de même nom (contours d'une même esquisse, chacun son dessus) : #2, #3… dans l'ordre géométrique
    const vus=new Map();
    f.forEach((n,i)=>{if(n){if(!vus.has(n))vus.set(n,[]);vus.get(n).push(i);}});
    vus.forEach((L,n)=>{
      if(L.length<2)return;
      const q=L.map(i=>({i,c:occAvec(mR.FindKey(i+1),nomsCentre)}));
      q.sort((x,y)=>(x.c[0]-y.c[0])||(x.c[1]-y.c[1])||(x.c[2]-y.c[2]));
      q.forEach((x,k)=>{if(k)f[x.i]=n+'#'+(k+1);});
    });
    NOMS_TABLES.set(res,{f,a});
  }catch(e){}
  finally{try{if(mR)mR.delete();}catch(e){}}
  return res;
}
function nomsNomme(res,fn){
  // Naissance : fn(carte des faces, tableau des noms par rang)
  if(!nomsActif||!res)return res;
  let m=null;
  try{
    m=nomsCarteFaces(res);if(!m)return res;
    const f=new Array(m.Size()).fill(null);
    fn(m,f);
    NOMS_TABLES.set(res,{f,a:{}});
  }catch(e){}
  finally{try{if(m)m.delete();}catch(e){}}
  return res;
}
function nomsApresUnify(u,s,r){
  // ShapeUpgrade_UnifySameDomain : l'historique passe par une poignée
  if(!nomsActif||!NOMS_TABLES.get(s))return;
  let h=null;
  try{
    h=u.History();const H=h&&h.get?h.get():h;
    nomsTransmet([s],{Modified:x=>H.Modified(x)},r);
  }catch(e){}
  finally{occFree(h);}
}
function nomsApresConge(mf,base,s,chamfer){
  // Faces gardées : historique. Face née : nom de l'arête dont elle vient (stable d'un rejeu à l'autre)
  if(!nomsActif||!NOMS_TABLES.get(base))return;
  let R=null;
  try{
    R=nomsAretes(base);
    nomsTransmet([base],mf,s,{nais:(m,f)=>{
      if(!R)return;
      const n=R.carte.Size(),pre=chamfer?'chanfrein':'congé';
      for(let i=1;i<=n;i++){
        let k=0;
        occAvec(R.carte.FindKey(i),cle=>nomsChaque(mf.Generated(cle),y=>{
          const j=m.FindIndex(y);
          if(j>0&&!f[j-1]){f[j-1]=pre+'['+R.noms[i-1]+']'+(k?'#'+(k+1):'');k++;}
        }));
      }
    }});
  }catch(e){}
  finally{try{if(R)R.carte.delete();}catch(e){}}
}
function nomsPrefixe(s,pre){
  // Le prisme ne connaît que son esquisse : la fonction ajoute son identifiant
  const T=s&&NOMS_TABLES.get(s);if(!T)return s;
  const a={};Object.keys(T.a||{}).forEach(k=>{a[pre+'/'+k]=pre+'/'+T.a[k];});
  NOMS_TABLES.set(s,{f:T.f.map(n=>n?pre+'/'+n:null),a});
  return s;
}
function nomsBoutsPrisme(pr){
  // Les deux noyaux ne nomment pas pareil cette surcharge
  return[pr.FirstShape_1?pr.FirstShape_1():pr.FirstShape(),pr.LastShape_1?pr.LastShape_1():pr.LastShape()];
}
function nomsPrismeFaces(pr,res,cotes){
  // cotes : [{e:arête du contour,id:entité d'esquisse}]
  // Vaut aussi pour la révolution (pas de bouts sur un tour complet) et le balayage (un côté du
  // profil peut faire plusieurs faces, une par tronçon du chemin : #2, #3…).
  return nomsNomme(res,(m,f)=>{
    const pris=new Set();
    const pose=(x,nom)=>{
      const j=m.FindIndex(x);if(j<=0||f[j-1])return;
      let n=nom;for(let k=2;pris.has(n);k++)n=nom+'#'+k;
      f[j-1]=n;pris.add(n);
    };
    (cotes||[]).forEach(c=>{try{nomsChaque(pr.Generated(c.e),y=>pose(y,c.id+'/flanc'));}catch(e){}});
    let bouts=[];
    try{
      bouts=nomsBoutsPrisme(pr);
      if(bouts[0]&&!bouts[0].IsNull())pose(bouts[0],'bas');
      if(bouts[1]&&!bouts[1].IsNull())pose(bouts[1],'haut');
    }catch(e){}
    finally{occDispose(bouts);}
  });
}
/* ----- arêtes : nom déduit des faces qu'elles séparent ----- */
function nomsAretes(s){
  // → {noms:[nom par rang de la carte des arêtes], carte} ; l'appelant libère la carte
  const T=NOMS_TABLES.get(s);if(!T)return null;
  const E=occt.TopAbs_ShapeEnum;
  const mE=nomsCarte(s,E.TopAbs_EDGE,E.TopAbs_FACE),mF=nomsCarteFaces(s);
  const mV=nomsCarte(s,E.TopAbs_VERTEX,E.TopAbs_FACE);
  try{
    const nomF=x=>{const j=mF.FindIndex(x);return j>0?(T.f[j-1]||'?'):'?';};
    const N=mE.Size(),rows=[];
    for(let i=1;i<=N;i++){
      const paire=[...new Set(nomsChaque(mE.FindFromIndex(i),nomF))].sort();
      rows.push({i,cle:paire.join('|'),paire});
    }
    // Deux arêtes entre les mêmes faces : départagées par les faces qui touchent leurs bouts
    const grp=new Map();rows.forEach(r=>{if(!grp.has(r.cle))grp.set(r.cle,[]);grp.get(r.cle).push(r);});
    grp.forEach(L=>{
      if(L.length<2)return;
      L.forEach(r=>{
        const e=occCastLibre(mE.FindKey(r.i),c=>occt.TopoDS.Edge_1(c)),v=new Set();
        [occt.TopExp.FirstVertex(e,false),occt.TopExp.LastVertex(e,false)].forEach(q=>{
          const j=mV.FindIndex(q);if(j>0)nomsChaque(mV.FindFromIndex(j),fx=>v.add(nomF(fx)));occFree(q);});
        occFree(e);
        r.bouts=[...v].filter(n=>r.paire.indexOf(n)<0).sort().join(',');
      });
      const g2=new Map();L.forEach(r=>{if(!g2.has(r.bouts))g2.set(r.bouts,[]);g2.get(r.bouts).push(r);});
      g2.forEach((M,b)=>{
        // Vraies jumelles : ordre géométrique, pas celui du noyau
        if(M.length>1){
          M.forEach(r=>{
            r.c=[0,0,0];
            try{const eM=occCastLibre(mE.FindKey(r.i),c=>occt.TopoDS.Edge_1(c));const ad=new occt.BRepAdaptor_Curve_2(eM);r.c=occXyz(ad.Value((ad.FirstParameter()+ad.LastParameter())/2));occFree(ad);occFree(eM);}catch(e){}
          });
          M.sort((x,y)=>(x.c[0]-y.c[0])||(x.c[1]-y.c[1])||(x.c[2]-y.c[2]));
        }
        M.forEach((r,k)=>{r.cle+=(b?'<'+b+'>':'')+(M.length>1?'#'+(k+1):'');});
      });
    });
    return{noms:rows.map(r=>r.cle),carte:mE};
  }finally{try{mF.delete();}catch(e){}try{mV.delete();}catch(e){}}
}
function nomsAreteDe(s,x){
  // Nom de l'arête x du solide s, ou null
  let R=null;
  try{R=nomsAretes(s);if(!R)return null;const j=R.carte.FindIndex(x);return j>0?R.noms[j-1]:null;}
  catch(e){return null;}
  finally{try{if(R)R.carte.delete();}catch(e){}}
}
/* ----- composés, morceaux, opérations sans historique ----- */
function nomsCompose(parts,res,ids){
  // res = composé de parts, ou morceau de parts[0] : mêmes faces, donc mêmes noms. Un nom déjà pris
  // dans un autre corps (découpe rejouée dans plusieurs corps, scission) reçoit l'identifiant du corps.
  if(!nomsActif||!res)return res;
  if(parts.length===1&&parts[0]===res)return res;
  let m=null;
  try{
    m=nomsCarteFaces(res);if(!m)return res;
    const f=new Array(m.Size()).fill(null),a={},vus=new Set();
    parts.forEach((p,k)=>{
      const T=p&&NOMS_TABLES.get(p);if(!T)return;
      let mP=null;
      try{
        mP=nomsCarteFaces(p);
        for(let i=1;i<=mP.Size();i++){
          const n=T.f[i-1];if(!n)continue;
          const j=occAvec(mP.FindKey(i),x=>m.FindIndex(x));if(j<=0)continue;
          const q=vus.has(n)?n+'@'+((ids&&ids[k])||k):n;
          vus.add(q);f[j-1]=q;
        }
        Object.assign(a,T.a||{});
      }finally{try{if(mP)mP.delete();}catch(e){}}
    });
    NOMS_TABLES.set(res,{f,a});
  }catch(e){}
  finally{try{if(m)m.delete();}catch(e){}}
  return res;
}
function nomsMemeRangs(src,dst){
  // dst = src transformé (déplacement, échelle) : même structure, donc mêmes rangs
  if(!nomsActif||!src||!dst||!NOMS_TABLES.get(src))return dst;
  let a=null,b=null;
  try{
    a=nomsCarteFaces(src);b=nomsCarteFaces(dst);
    // table à part : la pièce a bougé, ses centres mesurés (NOMS_CENTRES) ne valent plus
    if(a&&b&&a.Size()===b.Size()){const T=NOMS_TABLES.get(src);NOMS_TABLES.set(dst,{f:T.f,a:T.a});}
  }catch(e){}
  finally{try{if(a)a.delete();}catch(e){}try{if(b)b.delete();}catch(e){}}
  return dst;
}
/* V1.7.39 (Fred, 09/12, Carter Droit : « travailler localement, dans la zone de modif et pas dans tout le solide ») :
   le centre d'une face (boîte exacte, 0,3 ms, 2 000 faces, deux fois par opération) ne sert qu'à départager deux
   faces sur la même surface. Il n'est plus calculé que pour elles : la photo garde les faces de l'entrée (carte du
   noyau) et lit le centre à la demande ; une face restée telle quelle (même forme) reprend sa surface sans relecture.
   Les photos jamais consommées (calcul en attente, échec) sont libérées à mesure (NOMS_PHOTOS_MAX). */
const NOMS_PHOTOS=[],NOMS_PHOTOS_MAX=4;
function nomsPhotoLibere(snap){
  if(!snap)return;
  const i=NOMS_PHOTOS.indexOf(snap);if(i>=0)NOMS_PHOTOS.splice(i,1);
  if(snap.m){try{snap.m.delete();}catch(e){}snap.m=null;}
}
function nomsPhotoCentre(snap,q){
  if(!q.c){
    let x=null;
    const C=snap.T&&q.j?nomsCentresDe(snap.T):null;
    if(C&&C[q.j-1])return q.c=C[q.j-1];
    try{if(snap.m&&q.j){x=nomsFaceCle(snap.m,q.j);q.c=nomsCentre(x);if(C)C[q.j-1]=q.c;}}catch(e){}
    finally{try{if(x)x.delete();}catch(e){}}
    if(!q.c)q.c=[0,0,0];
  }
  return q.c;
}
function nomsInstantane(s){
  // Photo de l'entrée d'une opération dont le noyau ne donne pas l'historique : surface + centre par nom
  if(!nomsActif||!s)return null;
  const T=NOMS_TABLES.get(s);if(!T)return null;
  let m=null;
  try{
    m=nomsCarteFaces(s);if(!m)return null;
    const L=[];
    for(let i=1;i<=m.Size();i++){
      const nom=T.f[i-1];if(!nom)continue;
      const x=nomsFaceCle(m,i);
      try{L.push({nom,d:occSurfDesc(x),c:null,j:i,i:L.length});}catch(e){}
      finally{try{x.delete();}catch(e){}}
    }
    const snap={L,m,T,a:Object.assign({},T.a||{})};m=null;
    NOMS_PHOTOS.push(snap);while(NOMS_PHOTOS.length>NOMS_PHOTOS_MAX)nomsPhotoLibere(NOMS_PHOTOS[0]);
    return snap;
  }catch(e){return null;}
  finally{try{if(m)m.delete();}catch(e){}}
}
function nomsCasierCle(d){
  // clé entière d'une surface (null : plan ni cylindre, jamais « la même » pour occSameSurf)
  if(!d)return null;
  if(d.k==='pl'&&d.n&&d.p)return Math.round(Math.abs(d.p[0]*d.n[0]+d.p[1]*d.n[1]+d.p[2]*d.n[2])*1000);
  if(d.k==='cy'&&typeof d.r==='number')return Math.round(d.r*1000);
  return null;
}
function nomsCasier(L){
  const M=new Map();
  L.forEach(q=>{const k=nomsCasierCle(q.d);if(k===null)return;const id=q.d.k+k;let a=M.get(id);if(!a)M.set(id,a=[]);a.push(q);});
  return M;
}
function nomsCasierVoisins(M,d){
  const k=nomsCasierCle(d);if(k===null||!M)return [];
  const R=[];for(let j=k-1;j<=k+1;j++){const a=M.get(d.k+j);if(a)R.push(...a);}
  // ordre d'origine gardé (départage à distance égale comme avant)
  return R.length>1?R.sort((p,q)=>(p.i||0)-(q.i||0)):R;
}
// V1.7.48 : centres d'une pièce importée mesurés d'avance, la main rendue entre deux (rejeu de fond) : nomsCompleter les
// mesurait d'un bloc (Carter Droit : 5 s d'écran figé après chaque ouverture)
const NOMS_AVANCE=new WeakMap();
function* nomsCentresAvance(res){
  // res : solide de l'import ; mesuré sur une copie, comme le fera le rejeu (même boîte)
  if(!nomsActif||!res||NOMS_AVANCE.has(res))return;
  let m=null,cp=null;
  try{
    cp=occShapeCopy(res);m=nomsCarteFaces(cp);if(!m)return;
    const C=[];
    for(let i=0,N=m.Size();i<N;i++){
      const x=nomsFaceCle(m,i+1);try{C[i]=nomsCentre(x);}finally{occFree(x);}
      if(i%4===3)yield;
    }
    NOMS_AVANCE.set(res,C);
  }finally{try{m&&m.delete();}catch(e){}try{cp&&cp.delete();}catch(e){}}
}
function* nomsCentresVides(res){
  // idem pour les faces encore sans nom d'un résultat : nomsCompleter trouvera leur centre mesuré
  const T=nomsActif?NOMS_TABLES.get(res):null;
  if(!T||T.f.indexOf(null)<0)return;
  let m=null;
  try{
    m=nomsCarteFaces(res);const N=m?m.Size():-1;if(T.f.length!==N)return;
    const C=nomsCentresDe(T);let k=0;
    for(let i=0;i<N;i++){
      if(T.f[i]||C[i])continue;
      const x=nomsFaceCle(m,i+1);try{C[i]=nomsCentre(x);}finally{occFree(x);}
      if(++k%4===0)yield;
    }
  }finally{try{m&&m.delete();}catch(e){}}
}
function nomsCompleter(res,fid,snap){return occDrain(nomsCompleterGen(res,fid,snap));}
function* nomsCompleterGen(res,fid,snap){ // V1.7.52 : rend la main de place en place (rejeu de fond)
  // Aucune face sans nom après une opération. 1) snap : une face restée sur la surface d'une face
  // d'entrée reprend son nom. 2) fid : les autres sont nées de la fonction (« fid/~k », dans l'ordre
  // géométrique). Sans fid, elles restent à nommer plus loin.
  if(!nomsActif||!res)return res;
  let T=NOMS_TABLES.get(res);
  if(T&&T.f.length&&T.f.indexOf(null)<0){nomsPhotoLibere(snap);return res;}
  let m=null,tous=[];
  try{
    m=nomsCarteFaces(res);if(!m)return res;
    const N=m.Size();
    if(T&&T.f.length!==N)T=null;
    const f=T?T.f:new Array(N).fill(null);
    const a=T?(T.a=T.a||{}):(snap?Object.assign({},snap.a):{});
    const pris=new Set(f.filter(Boolean));
    const libre=n=>{if(!pris.has(n))return n;for(let k=2;;k++){const q=n+'#'+k;if(!pris.has(q))return q;}};
    let vides=[];
    for(let i=0;i<N;i++)if(!f[i]){const x=nomsFaceCle(m,i+1);tous.push(x);vides.push({i,x,c:null});if(vides.length%100===0)yield;}
    const toutes=vides;
    // V1.7.46 (Fred : « 2/3 secondes MAX ») : une face restée la même que dans l'entrée (v.q) en a le centre ; les
    // centres mesurés servent aussi à l'étape suivante (Carter Droit : 2 400 mesures par suppression, 0,8 s)
    const dejaC=T?nomsCentresDe(T):null;
    const avC=NOMS_AVANCE.get(res);
    const centre=v=>v.c||(v.c=(avC&&avC[v.i])||(dejaC&&dejaC[v.i])||(v.q&&nomsPhotoCentre(snap,v.q))||nomsCentre(v.x));
    const parCentre=function*(L){let k=0;for(const v of L){const neuf=!v.c;centre(v);if(neuf&&++k%8===0)yield;}return L.sort((p,q)=>(p.c[0]-q.c[0])||(p.c[1]-q.c[1])||(p.c[2]-q.c[2])||(p.i-q.i));};
    // V1.7.38 (Fred, 09/12 : « beaucoup trop long ») : faces de l'entrée rangées par surface (plan : distance à
    // l'origine ; cylindre : rayon, au millième, cases voisines comprises) — chaque face neuve ne compare plus que
    // ses voisines possibles (Carter Droit : 3,9 millions de comparaisons, 1,1 s par congé). Même résultat :
    // occSameSurf décide toujours, et seuls plans et cylindres peuvent se ressembler.
    if(snap&&snap.L.length){
      const casier=nomsCasier(snap.L),parJ=new Map(snap.L.map(q=>[q.j,q])),nb=new Map();
      let vus=0;
      for(const v of vides){
        if(++vus%50===0)yield;
        let d=null;
        try{const j=snap.m?snap.m.FindIndex(v.x):0,q=j>0?parJ.get(j):null;v.q=q||null;d=q?q.d:occSurfDesc(v.x);}catch(e){d=null;}
        v.k=d?nomsCasierVoisins(casier,d).filter(q=>{try{return occSameSurf(q.d,d);}catch(e){return false;}}):[];
        v.k.forEach(q=>nb.set(q,(nb.get(q)||0)+1));
      }
      const prend=v=>{
        let q=v.k[0];
        if(v.k.length>1){
          const c=centre(v),dist=z=>{const p=nomsPhotoCentre(snap,z);return Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2]);};
          const L=v.k.map(z=>({z,d:dist(z)})).sort((p,r)=>p.d-r.d).map(o=>o.z);
          q=L.find(z=>!pris.has(z.nom))||L[0];
        }
        const n=libre(q.nom);f[v.i]=n;pris.add(n);return n!==q.nom?n:null;
      };
      // V1.7.39 : une face seule candidate à un seul nom le reçoit sans mesure ; les autres se départagent par
      // leur centre, dans l'ordre géométrique. Nom de rechange (« #2 ») déjà porté par une autre face d'entrée :
      // l'ordre compterait entre groupes, tout est refait dans l'ordre géométrique complet.
      const avec=vides.filter(v=>v.k.length),seules=[],groupes=[];
      avec.forEach(v=>(v.k.length===1&&nb.get(v.k[0])===1?seules:groupes).push(v));
      const entree=new Set(snap.L.map(q=>q.nom)),pris0=new Set(pris);
      let croise=false;
      seules.concat(yield* parCentre(groupes)).forEach(v=>{const n=prend(v);if(n&&entree.has(n))croise=true;});
      if(croise){pris.clear();pris0.forEach(n=>pris.add(n));(yield* parCentre(avec)).forEach(prend);}
      vides=vides.filter(v=>!v.k.length);
    }
    if(fid)yield* parCentre(vides);
    if(fid)vides.forEach((v,k)=>{const n=libre(fid+'/~'+(k+1));f[v.i]=n;pris.add(n);});
    if(!T)NOMS_TABLES.set(res,T={f,a});
    const C=nomsCentresDe(T),C0=snap&&snap.T?nomsCentresDe(snap.T):[];
    toutes.forEach(v=>{const c=v.c||(v.q&&(v.q.c||C0[v.q.j-1]));if(c)C[v.i]=c;});
  }catch(e){}
  finally{occDispose(tous);nomsPhotoLibere(snap);try{if(m)m.delete();}catch(e){}}
  return res;
}
function nomsFaceSurSurface(res,nom,nd){
  // Déplacer une face : la nouvelle face, née de l'outil, garde le nom de celle qu'elle remplace
  if(!nomsActif||!res||!nom)return res;
  const T=NOMS_TABLES.get(res);if(!T)return res;
  let m=null;
  try{
    m=nomsCarteFaces(res);if(!m||T.f.length!==m.Size())return res;
    const pris=new Set(T.f.filter(Boolean));let k=0;
    for(let i=0;i<T.f.length;i++){
      if(T.f[i])continue;
      const x=nomsFaceCle(m,i+1);
      try{
        if(occSameSurf(occSurfDesc(x),nd)){
          let n=nom;while(pris.has(n))n=nom+'#'+(++k+1);
          T.f[i]=n;pris.add(n);
        }
      }catch(e){}
      finally{try{x.delete();}catch(e){}}
    }
  }catch(e){}
  finally{try{if(m)m.delete();}catch(e){}}
  return res;
}
/* ----- retrouver une référence par son nom ----- */
const NOMS_CLES={nom:1,srcNom:1,nomDe:1,srcNomDe:1};
function nomsSansCles(k,v){return NOMS_CLES[k]?undefined:v;} // ni signature, ni empreinte : le nom ne change pas la géométrie
let NOMS_PERTES=[]; // pertes de la fonction en cours de rejeu
const NOMS_PERTES_ESQ=new Map(); // pertes hors rejeu (projections, construction) : affichées tant qu'elles durent
function nomsPerteLue(){const L=NOMS_PERTES;NOMS_PERTES=[];return L;}
function nomsPerteNote(cle,msg){NOMS_PERTES_ESQ.set(cle,msg);}
function nomsPerteOubli(cle){NOMS_PERTES_ESQ.delete(cle);}
function nomsPos(p){return Array.isArray(p)?'('+p.map(v=>(+v).toFixed(1)).join(', ')+')':'';}
function nomsFaceDe(shape,face){
  // Nom de la face (handle sur shape), ou null
  const T=shape&&NOMS_TABLES.get(shape);if(!T||!face)return null;
  let m=null;
  try{m=nomsCarteFaces(shape);if(!m)return null;const j=m.FindIndex(face);return j>0?(T.f[j-1]||null):null;}
  catch(e){return null;}
  finally{try{if(m)m.delete();}catch(e){}}
}
function nomsFacesLecteur(shape){
  // V1.6.18 : nomsFaceDe pour BEAUCOUP de faces du même solide — une seule carte des faces (nomsFaceDe en
  // refait une par appel : 4 000 faces lues sur un solide de 21 800 = 12,7 s). Libérer par .free().
  const T=shape&&NOMS_TABLES.get(shape);let m=null;
  try{if(T)m=nomsCarteFaces(shape);}catch(e){m=null;}
  const f=face=>{if(!T||!m||!face)return null;try{const j=m.FindIndex(face);return j>0?(T.f[j-1]||null):null;}catch(e){return null;}};
  f.free=()=>{try{if(m)m.delete();}catch(e){}m=null;};
  return f;
}
function nomsRefFace(shape,ref){
  // Face désignée par ref.nom, handle neuf à libérer ; null si pas de nom ou nom absent de ce solide
  if(!nomsActif||!ref||!ref.nom||!shape)return null;
  const T=NOMS_TABLES.get(shape);if(!T)return null;
  let m=null;
  try{
    m=nomsCarteFaces(shape);if(!m||T.f.length!==m.Size())return null;
    let nom=ref.nom,g=0,i=T.f.indexOf(nom);
    const a=T.a||{};
    while(i<0&&a[nom]&&g++<8){nom=a[nom];i=T.f.indexOf(nom);}
    const proche=L=>{
      if(L.length<2||!Array.isArray(ref.pos))return L[0];
      let b=L[0],bd=1e18;
      L.forEach(k=>{const c=occAvec(m.FindKey(k+1),nomsCentre),d=Math.hypot(c[0]-ref.pos[0],c[1]-ref.pos[1],c[2]-ref.pos[2]);if(d<bd){bd=d;b=k;}});
      return b;
    };
    if(i<0){
      // Face coupée depuis (#1, #2…) ou nom d'un morceau recollé depuis : le morceau le plus proche
      const base=nom.replace(/(#\d+)+$/,''),L=[];
      T.f.forEach((n,k)=>{if(n&&(n===base||n.indexOf(nom+'#')===0||n.indexOf(base+'#')===0))L.push(k);});
      if(L.length)i=proche(L);
    }
    if(i<0){NOMS_PERTES.push('la face d’origine n’existe plus'+(ref.pos?' près de '+nomsPos(ref.pos):'')+' — recherche par position');return null;}
    return nomsFaceCle(m,i+1);
  }catch(e){return null;}
  finally{try{if(m)m.delete();}catch(e){}}
}
function nomsRefNote(shape,ref,face){
  // Première résolution par la géométrie (document ancien, sélection neuve) : le nom est retenu
  if(!nomsActif||!ref||ref.nom||!face)return;
  const n=nomsFaceDe(shape,face);if(n)ref.nom=n;
}
function nomsDecoupe(nom){
  // Nom d'arête → noms de ses faces (crochets et chevrons respectés)
  let prof=0,cur='';const fa=[];
  for(let i=0;i<nom.length;i++){
    const c=nom[i];
    if(c==='[')prof++;else if(c===']')prof--;
    if(!prof&&c==='<')break;
    if(!prof&&c==='|'){fa.push(cur);cur='';continue;}
    cur+=c;
  }
  fa.push(cur);
  return fa;
}
function nomsBase(n,a){
  // Tous les numéros : une copie de répétition porte « flanc#1#1 », et quand la face n'est plus coupée
  // il ne reste que « flanc » (Barquette, largeur 175 : la copie du congé ne se retrouvait plus)
  n=n.replace(/(#\d+)+$/,'');
  let g=0;while(a&&a[n]&&g++<8)n=a[n].replace(/(#\d+)+$/,'');
  return n;
}
function nomsSurAretes(shape,edges){
  // Pose .nom sur la liste d'occListEdges (src = rang de l'explorateur)
  if(!nomsActif||!shape||!edges||!edges.length)return edges;
  const T=NOMS_TABLES.get(shape);if(!T)return edges;
  let R=null,ex=null;
  try{
    R=nomsAretes(shape);if(!R)return edges;
    const E=occt.TopAbs_ShapeEnum,par=new Map(edges.map(e=>[e.src,e]));
    let dern=-1;edges.forEach(e=>{if(e.src>dern)dern=e.src;}); // V1.6.20 : liste bornée — pas plus loin que sa dernière arête
    ex=new occt.TopExp_Explorer_2(shape,E.TopAbs_EDGE,E.TopAbs_SHAPE);
    for(let k=0;ex.More()&&k<=dern;k++,ex.Next()){
      const e=par.get(k);if(!e)continue;
      const j=occAvec(ex.Current(),x=>R.carte.FindIndex(x));
      if(j>0)e.nom=R.noms[j-1];
    }
    edges.alias=T.a||{};
  }catch(e){}
  finally{try{if(ex)ex.delete();}catch(e){}try{if(R)R.carte.delete();}catch(e){}}
  return edges;
}
// MORCEAUX JUMEAUX (V1.3.45, MERLIN-45-001) : « haut#1 » et « haut#2 » sont deux morceaux d'une même face
// coupée, numérotés dans l'ordre géométrique — un numéro dit OÙ est le morceau, pas QUI il est. L'arête
// « e7/flanc|haut#2 » (bord droit du dessus, Esquisse 6) introuvable dans un autre état de la pièce
// (découpe de 0,05 déjà faite) se raccrochait SANS RIEN DIRE à « e7/flanc|haut#1 », sa jumelle à 39 mm de
// là : nom et milieu réécrits, contour ouvert, découpe vide, et les Esquisses 7, 9 et 11 posées au fond de
// la découpe perdaient leurs arêtes. Une jumelle (numéros qui se contredisent) n'est plus reprise que si
// elle est à l'endroit mémorisé ; sinon -1 : recherche par position, signalée (⚠ Liens perdus).
const NOMS_JUMELLE_TOL=0.5; // mm
function nomsNumeros(part){
  // « ex_3/haut#2#1 » → [2,1]
  const m=/(#\d+)+$/.exec(part);return m?m[0].split('#').slice(1).map(Number):[];
}
function nomsJumelles(n1,n2,a){
  // vrai si n1 et n2 désignent deux morceaux DIFFÉRENTS d'une même face (numéros contradictoires) ;
  // « haut#2 » / « haut#2#1 » (recoupé) ou « haut » (plus coupé) ne se contredisent pas
  const P=n=>{const M=new Map();nomsDecoupe(n).forEach(x=>{const b=nomsBase(x,a);if(!M.has(b))M.set(b,nomsNumeros(x));});return M;};
  const A=P(n1),B=P(n2);
  for(const [b,u] of A){
    const v=B.get(b);if(!v||!u.length||!v.length)continue;
    for(let k=0;k<Math.min(u.length,v.length);k++)if(u[k]!==v[k])return true;
  }
  return false;
}
function nomsJumellesDe(edges,nom){
  // V1.3.49 : rangs des arêtes JUMELLES de nom (mêmes faces, numéros de morceaux contradictoires)
  if(!nom||!edges||!edges.length)return [];
  const a=edges.alias||{},cle=n=>nomsDecoupe(n).map(x=>nomsBase(x,a)).sort().join('|'),c=cle(nom),L=[];
  edges.forEach((e,k)=>{if(e.nom&&e.nom!==nom&&cle(e.nom)===c&&nomsJumelles(nom,e.nom,a))L.push(k);});
  return L;
}
function nomsTrouveArete(edges,nom,pos){
  // Rang dans la liste, ou -1. Nom exact ; sinon mêmes faces (morceaux, fusions), au plus près de pos.
  if(!nom||!edges||!edges.length)return -1;
  const a=edges.alias||{};
  const P=Array.isArray(pos)&&pos.length>=3?pos:null;
  const d=k=>{const m=edges[k].mid;return m?Math.hypot(m[0]-P[0],m[1]-P[1],m[2]-P[2]):1e18;};
  const cle=n=>nomsDecoupe(n).map(x=>nomsBase(x,a)).sort().join('|');
  const c=cle(nom),L=[];
  edges.forEach((e,k)=>{if(e.nom&&cle(e.nom)===c)L.push(k);});
  const i=edges.findIndex(e=>e.nom===nom);
  if(i>=0){
    // Nom exact : il fait foi (la pièce a pu bouger), sauf si une jumelle est restée PILE à l'endroit
    // mémorisé alors que lui en est loin — les morceaux ont été renumérotés
    if(P&&/#\d/.test(nom)&&d(i)>NOMS_JUMELLE_TOL){
      const J=L.filter(k=>k!==i&&d(k)<=1e-2);
      if(J.length===1)return J[0];
    }
    return i;
  }
  if(!L.length)return -1;
  const ok=L.filter(k=>!nomsJumelles(nom,edges[k].nom,a)||(P&&d(k)<=NOMS_JUMELLE_TOL));
  if(!ok.length)return -1;
  if(ok.length===1||!P)return ok[0];
  ok.sort((x,y)=>d(x)-d(y));
  return ok[0];
}
