/* ---------- V1.8.32 : image d'assemblage REPEINTE sans rejeu (Fred, 17/12 : « Oui, vas-y ») ----------
   Couleur, matériau ou transparence d'une pièce d'un STEP changés depuis l'assemblage (importFeatEdit, 90-30) :
   le composant était rejoué en entier pour refaire son image (MERLIN-44-000, STEP + Déplacer + Perçage : ~20 s
   figées à chaque clic). Or la forme ne change pas : seules les couleurs par sommet et le découpage en maillages
   (pièces en verre, pièces à matériau) changent. La capture (47-assemblage-interface) note sur chaque maillage
   tiré d'un STEP de quoi le refaire : it.imp = {fid, k, G (triplets début, nombre, n° de pièce de chaque groupe de
   triangles), nOcc, occPart} sur le maillage du corps ; {fid, of: k, L0 (paires début, nombre d'origine)} sur ses
   morceaux à part. On recoud le corps entier, on repeint, on redécoupe : quelques dizaines de millisecondes.
   Pièces masquées ou supprimées, forme du STEP : toujours par le rejeu (triangles aplatis, arêtes à relire). */
let asmImpK=0;
function asmImpMeta(b){
  // {fid, G, nOcc, occPart} du corps affiché b s'il est tiré d'un STEP à plusieurs pièces, sinon null
  try{
    const sg0=b&&b.mesh&&b.mesh.geometry,RG=sg0&&sg0.userData&&sg0.userData.occRigide&&sg0.userData.occRigide.fid?sg0.userData.occRigide:null;
    const IB=!RG&&sg0&&sg0.userData&&sg0.userData.impBody&&sg0.userData.impOcc?sg0.userData.impBody:null;
    if(!RG&&!IB&&b.kind!=='import')return null;
    const fid=RG?RG.fid:IB?IB.fid:(b.ref||b.id),f=fid&&(doc.features||[]).find(x=>x&&x.id===fid);
    const sg=RG?(f&&f._mesh&&f._mesh.geometry):sg0,O=sg&&sg.userData&&sg.userData.impOcc,GR=sg&&sg.userData&&sg.userData.occGroups;
    if(!f||!O||!GR||!O.faceOcc||!(O.nOcc>0))return null;
    const G=new Int32Array(GR.length*3);
    GR.forEach((gr,i)=>{const o=O.faceOcc[gr.f];G[i*3]=gr.start;G[i*3+1]=gr.count;G[i*3+2]=o===undefined?-1:o;});
    return {fid,G,nOcc:O.nOcc,occPart:O.occPart?Int32Array.from(O.occPart):null};
  }catch(e){return null;}
}
function asmImpPairs(L){const a=new Int32Array(L.length*2);L.forEach((gr,i)=>{a[i*2]=gr.start;a[i*2+1]=gr.count;});return a;}
function asmImpNorm(m){
  // métadonnée relue d'un cache : tableaux typés de bonne forme, sinon null (le rejeu reste possible)
  if(!m||typeof m!=='object'||typeof m.fid!=='string')return null;
  const I=a=>a instanceof Int32Array?a:(Array.isArray(a)&&a.every(Number.isInteger)?Int32Array.from(a):null);
  if(m.of!=null){const L0=I(m.L0);return L0&&L0.length%2===0&&Number.isInteger(m.of)?{fid:m.fid,of:m.of,L0}:null;}
  const G=I(m.G);if(!G||G.length%3||!Number.isInteger(m.k)||!(m.nOcc>0))return null;
  return {fid:m.fid,k:m.k,G,nOcc:m.nOcc,occPart:I(m.occPart)};
}
function asmSnapRepeindre(c,fid){
  // Repeint l'image du composant c après une retouche d'APPARENCE des pièces du STEP fid → true, ou false
  // (rien de noté, image d'un ancien cache, tailles qui ne se correspondent plus : l'appelant rejoue)
  try{
    const s=c&&c._snap,R=importFeatFind(fid),f=R&&R.c===c?R.f:null;
    if(!s||!f||!Array.isArray(s.items))return false;
    const bases=s.items.filter(it=>it.imp&&it.imp.fid===fid&&it.imp.of==null);
    if(!bases.length)return false;
    const plans=[];
    for(const B of bases){
      const parts=s.items.filter(it=>it.imp&&it.imp.of===B.imp.k);
      const pb=B.geo&&B.geo.attributes&&B.geo.attributes.position;if(!pb||B.geo.index)return false;
      const n=(pb.array.length/9)|0;
      // le corps entier recousu : positions, normales, couleurs
      const P=Float32Array.from(pb.array),nb=B.geo.getAttribute('normal'),N=nb&&nb.array.length===P.length?Float32Array.from(nb.array):null;
      const cb=B.geo.getAttribute('color'),C=cb&&cb.array.length===P.length?Float32Array.from(cb.array):new Float32Array(P.length);
      for(const S of parts){
        const sp=S.geo&&S.geo.attributes&&S.geo.attributes.position,L0=S.imp.L0;if(!sp||S.geo.index)return false;
        const sn=S.geo.getAttribute('normal'),sc=S.geo.getAttribute('color');let k=0;
        for(let i=0;i<L0.length;i+=2){
          const a=L0[i]*9,z=Math.min(n,L0[i]+L0[i+1])*9;if(z<=a)continue;
          if(k+(z-a)>sp.array.length)return false;
          P.set(sp.array.subarray(k,k+z-a),a);if(N&&sn&&sn.array.length===sp.array.length)N.set(sn.array.subarray(k,k+z-a),a);
          if(sc&&sc.array.length===sp.array.length)C.set(sc.array.subarray(k,k+z-a),a);
          k+=z-a;
        }
        if(k!==sp.array.length)return false;
      }
      plans.push({B,parts,P,N,C,n});
    }
    const d=R.d,base=typeof importDefCoulBase==='function'?importDefCoulBase(d,f):0x0a84ff;
    const out=[];
    for(const {B,parts,P,N,C,n} of plans){
      const m=B.imp,O={nOcc:m.nOcc,occPart:m.occPart||[]};
      if((f.colMode==='piece')&&!m.occPart)return false;
      // couleurs des triangles du STEP (les faces nouvelles — perçage… — gardent la leur)
      const col=new THREE.Color(),memo=new Map();
      for(let i=0;i<m.G.length;i+=3){
        const o=m.G[i+2];if(o<0)continue;
        let h=memo.get(o);if(h==null){h=importDefCoul(f,O,o,base);memo.set(o,h);}col.setHex(h);
        for(let t=m.G[i]*3,z=Math.min(n,m.G[i]+m.G[i+1])*3;t<z;t++){C[t*3]=col.r;C[t*3+1]=col.g;C[t*3+2]=col.b;}
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
      if(N)g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));else g.computeVertexNormals();
      g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));
      if(B.geo.userData&&B.geo.userData.occGroups)g.userData.occGroups=B.geo.userData.occGroups;
      const PP=g.attributes.position.array; // le tableau du maillage (l'attribut a pu copier P)
      // découpage comme à la capture : pièces en verre, puis pièces à matériau (90-30)
      const GR=[],fo=[];for(let i=0;i<m.G.length;i+=3){GR.push({f:GR.length,start:m.G[i],count:m.G[i+1]});fo.push(m.G[i+2]);}
      const OF={faceOcc:fo};
      const H=new Set(f.hidOcc||[]);importDelOf(f).forEach(o=>H.add(o));
      const flat=L=>{L.forEach(gr=>{for(let q=gr.start*9,z=Math.min(n,gr.start+gr.count)*9;q<z;q+=9){PP[q+3]=PP[q+6]=PP[q];PP[q+4]=PP[q+7]=PP[q+1];PP[q+5]=PP[q+8]=PP[q+2];}});g.attributes.position.needsUpdate=true;};
      const GL=importOccGlOf(f,O);
      const glx=GL?importGlassGeos(g,GR,OF,GL,H,PP):[];
      glx.forEach(x=>flat(x.L));
      if(GL)Object.keys(GL).forEach(o=>H.add(+o));
      const M=importOccMatOf(f,O),K={};
      if(M){const CC=importOccColOf(f,O)||{};Object.keys(M).forEach(o=>{K[o]=M[o]+'#'+(CC[o]!=null?CC[o]:matDef(M[o]).col);});}
      const mtx=M?importGlassGeos(g,GR,OF,K,H,PP):[];
      mtx.forEach(x=>flat(x.L));
      const k=++asmImpK;
      const grp=B.grp,fg=B.fg;
      const B2=Object.assign({},B,{geo:g,vc:true,imp:Object.assign({},m,{k})});
      const L=[B2];
      glx.forEach(x=>{const T=asmGlassFaces({geo:x.geo,L:x.L,nt:n},grp,fg);if(T)x.geo.userData.occGroups=T.grp;
        L.push(Object.assign({},B,{geo:x.geo,gl:x.gl,grp:T?T.grp:null,fg:T?T.fg:null,vc:!!x.geo.getAttribute('color'),imp:{fid,of:k,L0:asmImpPairs(x.L)}}));});
      mtx.forEach(x=>{const i=String(x.gl).lastIndexOf('#'),mk=String(x.gl).slice(0,i),cx=+String(x.gl).slice(i+1),dm=matDef(mk);
        const T=asmGlassFaces({geo:x.geo,L:x.L,nt:n},grp,fg);if(T)x.geo.userData.occGroups=T.grp;
        L.push(Object.assign({},B,{geo:x.geo,grp:T?T.grp:null,fg:T?T.fg:null,vc:false,color:cx,gl:Math.min(B.gl||1,dm&&dm.gv?dm.gv:1),cm:mk,rl:{mat:mk,color:cx,rel:null},imp:{fid,of:k,L0:asmImpPairs(x.L)}}));});
      out.push({B,parts,L});
    }
    // remplacement dans l'image : le corps et ses morceaux, à la place du corps
    const old=new Set(),items=[];
    out.forEach(o=>{old.add(o.B);o.parts.forEach(p=>old.add(p));});
    s.items.forEach(it=>{const o=out.find(x=>x.B===it);if(o)items.push(...o.L);else if(!old.has(it))items.push(it);});
    old.forEach(it=>{try{it.geo.dispose();}catch(e){}});
    s.items=items;
    // même forme, même empreinte (docHash ignore les imports) ; la clé d'image suit le document (couleurs comprises)
    try{s.cle=asmCacheKey(c.doc);}catch(e){}
    delete s.cached;delete c._stale;
    try{asmCacheSoon(c);}catch(e){}
    if(!asmBuilding){try{asmCtxDraw();}catch(e){}if(asmMode==='asm'){try{asmDraw();}catch(e){}}}
    return true;
  }catch(e){return false;}
}
function asmApparenceSeule(a,b){
  // Deux états d'un document de composant qui ne diffèrent que par l'apparence des pièces de STEP
  // (f.occCol / occMat / occGl) → [ids des fonctions import touchées] ; sinon null
  try{
    const K=new Set(['occCol','occMat','occGl']);
    const st=d=>JSON.stringify(d,function(k,v){return k&&(k[0]==='_'||(K.has(k)&&this&&this.type==='import'))?undefined:v;});
    if(st(a)!==st(b))return null;
    const fa=new Map((a.features||[]).map(f=>[f.id,f])),ids=[];
    (b.features||[]).forEach(f=>{if(f.type!=='import')return;const g=fa.get(f.id);
      if(!g||[...K].some(k=>JSON.stringify(f[k]||null)!==JSON.stringify(g[k]||null)))ids.push(f.id);});
    return ids;
  }catch(e){return null;}
}
