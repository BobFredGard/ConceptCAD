// V1.8.17 (Fred, 16/12 : « prendre un STEP d'un import et créer un sous-composant pour pouvoir y mettre des
// contraintes ») — 90-35. Avec le VRAI noyau, sur Exemples/MERLIN-37-000.step (et un STEP de deux pièces tiré de lui) :
//  1) STEP de deux pièces : l'une devient un sous-composant, rien ne bouge, couleurs gardées, une étape d'annulation ;
//  2) Ctrl+Z puis Ctrl+Y : la pièce revient dans le STEP, puis le sous-composant revient avec sa géométrie ;
//  3) dans un assemblage : les relations des autres pièces suivent la pièce sortie, celles du reste ne bougent pas ;
//  4) noms de faces (rang dans le STEP) traduits : la même face, des deux côtés ;
//  5) sous-ensemble de plusieurs pièces, import déplacé, pièces déjà supprimées ou masquées ;
//  6) suppression définitive d'une des deux pièces (échouait : « nouveau fichier illisible »).
const vm=require('vm'),fs=require('fs'),path=require('path');
const {loadApp}=require('./appvm.cjs');
let ko=0;const ok=(c,m)=>{if(!c)ko++;console.log((c?'ok   ':'ÉCHEC ')+m);};
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();sandbox.__realOcct=real;sandbox.TextDecoder=TextDecoder;sandbox.TextEncoder=TextEncoder;
  sandbox.__b=new Uint8Array(fs.readFileSync(path.join(__dirname,'fixtures','MERLIN-37-000.step')));
  if(sandbox.__b.length<2000){console.log('MERLIN-37-000.step absent (pointeur LFS : git lfs checkout)');process.exit(1);}
  sandbox.__d=process.env.STEP_DEUX?new Uint8Array(fs.readFileSync(process.env.STEP_DEUX)):null; // STEP_DEUX : essai sur un autre STEP de deux pièces
  sandbox.__dire=m=>console.log('     '+m);
  vm.runInContext('occt=__realOcct;occtReady=true;var __al=[];window.alert=alert=function(m){__al.push(String(m));};window.confirm=confirm=function(){return true;};asmDraw=asmFit=function(){};',ctx);
  vm.runInContext(`
    THREE.BufferAttribute=function(a,n){this.array=a;this.itemSize=n;this.count=a.length/n;this.clone=()=>new THREE.BufferAttribute(a.slice(),n);};
    THREE.Float32BufferAttribute=function(a,n){return new THREE.BufferAttribute(Float32Array.from(a),n);};
    THREE.BufferGeometry=function(){this.attributes={};this.userData={};
      this.setAttribute=(k,v)=>{this.attributes[k]=v;return this;};this.getAttribute=k=>this.attributes[k];this.deleteAttribute=k=>{delete this.attributes[k];};
      this.clone=()=>{const g=new THREE.BufferGeometry();for(const k in this.attributes)g.attributes[k]=this.attributes[k].clone();g.userData=Object.assign({},this.userData);return g;};
      this.setFromPoints=()=>this;this.setIndex=()=>this;this.applyMatrix4=()=>this;this.translate=()=>this;this.rotateX=()=>this;
      this.dispose=()=>{};this.computeVertexNormals=()=>{};this.computeBoundingBox=()=>{};this.computeBoundingSphere=()=>{};};
    {const M0=THREE.Mesh;THREE.Mesh=function(g,m){const o=new M0(g,m);o.geometry=g;o.material=m;o.isMesh=true;o.userData={};return o;};}
    // couleurs vraies : une teinte différente par rang
    THREE.Color=function(h){this.h=+h||0;this.r=this.g=this.b=0;this.setHSL=(a,b,c)=>{this.h=1+Math.round(a*1000)*10000+Math.round(b*99)*100+Math.round(c*99);return this;};this.setHex=x=>{this.h=x;return this;};
      this.set=this.setHex;this.getHex=()=>this.h;this.copy=c=>{this.h=c.h;return this;};this.clone=()=>new THREE.Color(this.h);this.lerp=()=>this;this.multiplyScalar=()=>this;this.convertSRGBToLinear=()=>this;this.offsetHSL=()=>this;this.getHSL=()=>({h:0,s:0,l:0});this.getHexString=()=>this.h.toString(16);};`,ctx);
  const r=JSON.parse(await vm.runInContext(`(async()=>{
    const o={},E=occt.TopAbs_ShapeEnum,J=JSON.stringify;
    // V1.35.1 : le poste (IndexedDB) remplacé par une table — avec une copie rangée, les sources que plus rien ne cite quittent la mémoire
    {const mem=new Map();idbGet=async k=>mem.get(k);idbSet=async(k,v)=>{mem.set(k,v);};}
    const boiteDe=sh=>{const b=new occt.Bnd_Box_1();occt.BRepBndLib.Add(sh,b,false);const a=b.CornerMin(),c=b.CornerMax();
      const v=[a.X(),a.Y(),a.Z(),c.X(),c.Y(),c.Z()].map(x=>(Math.round(x*100)/100+0).toFixed(2)).join(',');b.delete();return v;};
    // boîtes des pièces d'un import, dans l'ordre de ses occurrences
    const pieces=fid=>{const e=importGeom.get(fid),O=importStepOcc(e.brep,true);return [...Array(O.nOcc).keys()].map(i=>{const s=importOccShape(e.brep,k=>k===i),b=boiteDe(s);s.delete();return b;});};
    const imp=c=>c.doc.features.find(f=>f.type==='import');
    // boîtes des pièces VUES d'un composant (pièces supprimées non comptées)
    const vues=c=>{const f=imp(c),d=new Set(f.delOcc||[]);return pieces(f.id).filter((b,i)=>!d.has(i));};
    // couleur à l'écran de chaque pièce : boîte → couleur
    const coul=c=>{const f=imp(c),e=importGeom.get(f.id),O=importDefOcc(e),base=importDefCoulBase(c.doc,f),m={};pieces(f.id).forEach((b,i)=>{m[b]=O?importDefCoul(f,O,i,base):base;});return m;};
    // centres des faces d'un import dans l'ordre de leurs noms
    const parNom=br=>{for(const g=nomsCentresAvance(br);!g.next().done;);const X=NOMS_AVANCE.get(br);return X.map((c,i)=>i).sort((a,b)=>(X[a][0]-X[b][0])||(X[a][1]-X[b][1])||(X[a][2]-X[b][2])||(a-b)).map(i=>X[i]);};
    const neuf=async(u8,nom)=>{docResetEmpty();asm=null;asmUndoStack.length=0;asmRedoStack.length=0;asmMode='part';docUndoStack.length=0;docRedoStack.length=0;__al.length=0;
      const e=importStepBuild(u8);importAttach(nom,'step',u8,e,nom+'.step');return doc.features[0];};
    const tout=new Uint8Array(__b);
    // un STEP de deux pièces (un corps percé, une tige), chacune dans son produit, comme l'écrit un logiciel de CAO :
    // deux fichiers du noyau mis bout à bout, plus l'ensemble qui les pose
    const stepDeux=()=>{
      const txt=sh=>new TextDecoder().decode(occWriteStep([sh],'p.step','AP214',false)),ax=new occt.gp_Ax2_3(new occt.gp_Pnt_3(20,15,-5),new occt.gp_Dir_4(0,0,1));
      const bloc=new occt.BRepPrimAPI_MakeBox_2(40,30,20).Shape(),cy=r=>new occt.BRepPrimAPI_MakeCylinder_3(ax,r,40).Shape(),perce=occCut(bloc,cy(6)),tige=cy(5);
      const T=[txt(perce),txt(tige)],R=[];let n=0,data='',tete='';
      T.forEach(t=>{const i=t.indexOf('DATA;')+5,j=t.indexOf('ENDSEC;',i);tete=tete||t.slice(0,i);const dec=n;
        const c=t.slice(i,j).replace(/#(\\d+)/g,(x,k)=>{n=Math.max(n,+k+dec);return'#'+(+k+dec);});data+=c;
        const q=(re)=>{const m=re.exec(c);return m&&m[1];};
        R.push({pd:q(/(#\\d+)\\s*=\\s*PRODUCT_DEFINITION\\(/),sr:q(/SHAPE_DEFINITION_REPRESENTATION\\(\\s*#\\d+\\s*,\\s*(#\\d+)/),ctx:q(/=\\s*(?:ADVANCED_BREP_SHAPE_REPRESENTATION|SHAPE_REPRESENTATION)\\([^;]*,\\s*(#\\d+)\\s*\\)\\s*;/),pc:q(/(#\\d+)\\s*=\\s*PRODUCT_CONTEXT\\(/),dc:q(/(#\\d+)\\s*=\\s*PRODUCT_DEFINITION_CONTEXT\\(/)});});
      const L=[],e=x=>{L.push('#'+(++n)+' = '+x+';');return'#'+n;},[A,B]=R;
      const axe=()=>e("AXIS2_PLACEMENT3D('',"+e("CARTESIAN_POINT('',(0.,0.,0.))")+','+e("DIRECTION('',(0.,0.,1.))")+','+e("DIRECTION('',(1.,0.,0.))")+')');
      const a0=axe(),aA=axe(),aB=axe();
      const pd=e("PRODUCT_DEFINITION('design','',"+e("PRODUCT_DEFINITION_FORMATION('','',"+e("PRODUCT('Verin','Verin','',("+A.pc+'))')+')')+','+A.dc+')');
      const sr=e("SHAPE_REPRESENTATION('',("+[a0,aA,aB].join()+'),'+A.ctx+')');
      e('SHAPE_DEFINITION_REPRESENTATION('+e("PRODUCT_DEFINITION_SHAPE('','',"+pd+')')+','+sr+')');
      [[A,aA,'Corps'],[B,aB,'Tige']].forEach(([X,a,nom],k)=>{
        const na=e("NEXT_ASSEMBLY_USAGE_OCCURRENCE('"+(k+1)+"','"+nom+"','',"+pd+','+X.pd+',$)');
        const rr=e("( REPRESENTATION_RELATIONSHIP('','',"+X.sr+','+sr+') REPRESENTATION_RELATIONSHIP_WITH_TRANSFORMATION('+e("ITEM_DEFINED_TRANSFORMATION('','',"+a0+','+a+')')+') SHAPE_REPRESENTATION_RELATIONSHIP() )');
        e('CONTEXT_DEPENDENT_SHAPE_REPRESENTATION('+rr+','+e("PRODUCT_DEFINITION_SHAPE('','',"+na+')')+')');});
      return new TextEncoder().encode(tete+data+L.join('\\n')+'\\nENDSEC;\\nEND-ISO-10303-21;\\n');
    };
    const deux=__d?new Uint8Array(__d):stepDeux();
    o.deux=!!deux;
    // ── 1. pièce seule
    let f=await neuf(deux,'Vérin');const fid=f.id,cle0=f.src.key;
    const B0=pieces(fid),C0={};{const e=importGeom.get(fid),O=importDefOcc(e),b=importDefCoulBase(doc,f);B0.forEach((x,i)=>{C0[x]=importDefCoul(f,O,i,b);});}
    const mvt=0;
    let R=await importPieceComposant(fid,[1],'Tige:1');
    o.a1=[...__al];
    if(R){
      const P=R.owner,c=R.comp;
      o.un={nom:c.name,comps:asm.comps.length,enfant:P.occ.length===1&&P.occ[0]===R.occ,fr:J(R.occ.fr),mode:asmMode,sel:asmSelId===R.occ.id,
        reste:J(vues(P))===J([B0[0]]),sortie:J(vues(c))===J([B0[1]]),fichiers:imp(P).src.key!==cle0&&imp(c).src.key!==cle0&&imp(c).src.key!==imp(P).src.key,
        coul:J(Object.assign({},coul(P),coul(c)))===J(Object.assign({},C0))||J([coul(P),coul(c),C0]),pile:asmUndoStack.length,corps:c.doc.bodies.map(b=>b.name).join()};
      // image du sous-composant : affichée, et des faces à viser
      o.un.faces=asmSnapGeomOf(c).faces.length;
    }
    // ── 2. annuler / rétablir
    let cles2=[];
    if(R){
      const gid=imp(R.comp).id;cles2=[imp(R.owner).src.key,imp(R.comp).src.key];
      const nPile=()=>{let n=0;importDefPile.forEach(m=>{n+=m.size;});return n;},enMem=()=>cles2.concat(cle0).every(k=>importSrc.has(k));
      asmUndo();importHydrate();
      const f1=doc.features.find(x=>x.id===fid);
      o.z={comps:asm.comps.length,cle:f1&&f1.src.key===cle0,pieces:f1&&J(pieces(fid))===J(B0),occ:asm.comps[0].occ.length,mem:enMem()&&nPile()===2};
      rebuild();importHydrate();
      asmRedo();importHydrate();
      const c=asm.comps.find(x=>x.name==='Tige'),P=asm.comps.find(x=>x!==c);
      o.y={comps:asm.comps.length,geo:!!(c&&importGeom.get(gid)&&importGeom.get(gid).brep),sortie:!!c&&J(vues(c))===J([B0[1]]),reste:J(vues(P))===J([B0[0]]),mem:enMem()&&nPile()===2};
    }
    // ── 3. relations d'un assemblage, 4. noms de faces
    f=await neuf(deux,'Vérin');asmEnsure();
    // V1.35.1 : document remplacé — les tables gardées pour Ctrl+Z / Ctrl+Y et les octets des deux STEP réécrits sont rendus
    importHydrate();o.mem={pile:importDefPile.size,src:cles2.map(k=>importSrc.has(k)),neuf:importSrc.has(f.src.key)};
    {
      const C=asmActiveComp();
      // deux autres composants (blocs vides) : leurs relations visent le vérin, dans un ensemble neuf
      const top={id:uid('cp'),kind:'comp',name:'Ensemble',doc:asmEmptyDoc('Ensemble'),occ:[],link:null};asm.comps.push(top);asm.root=top.id;
      const oc=asmNewOccObj(C.id,'Vérin:1');top.occ.push(oc);
      const bl={id:uid('cp'),kind:'comp',name:'Bloc',doc:asmEmptyDoc('Bloc'),occ:[],link:null};asm.comps.push(bl);
      const ob=asmNewOccObj(bl.id,'Bloc:1');top.occ.push(ob);asm.path=[oc.id];asm.active=C.id;
      const e=importGeom.get(f.id),cote=i=>importCompGeo(e.brep,new Set([i]),[]);
      const A=asmSnapExtract([importOccShape(e.brep,i=>i===0)]),Z=asmSnapExtract([importOccShape(e.brep,i=>i===1)]);
      const seul=(L,M)=>L.find(x=>!M.some(y=>{const q=asmSnapRang(y,x,null);return q&&q.g===0;}));
      const fa=seul(A.faces,Z.faces),fz=seul(Z.faces,A.faces),ez=Z.edges.find(x=>x.k==='line')||Z.edges[0],ea=A.edges.find(x=>x.k==='line')||A.edges[0];
      const face=asmSnapSig;
      const ref=(path,x)=>Object.assign({path},x);
      ob.cons=[{id:'k1',t:'plan',a:ref([],{f:{t:'plane',c:[0,0,0],n:[0,0,1]}}),b:ref([oc.id],{f:face(fz)})},
               {id:'k2',t:'plan',a:ref([],{f:{t:'plane',c:[0,0,0],n:[0,0,1]}}),b:ref([oc.id],{f:face(fa)})},
               {id:'k3',t:'para',a:ref([],{f:{t:'plane',c:[0,0,0],n:[0,0,1]}}),b:ref([oc.id],{e:JSON.parse(J(ez))})}];
      ob.align={src:{path:[],cg:'o'},dst:{path:[oc.id],sn:{f:face(fz),pk:'c'}}};
      oc.cons=[{id:'k4',t:'plan',a:ref([],{f:face(fa)}),b:ref([],{f:{t:'plane',c:[0,0,0],n:[0,0,1]}})},{id:'k5',t:'plan',a:ref([],{f:face(fz)}),b:ref([],{f:{t:'plane',c:[0,0,0],n:[0,0,1]}})}];
      // noms : une projection du bloc sur une face nommée de chaque pièce
      for(const g=nomsCentresAvance(e.brep);!g.next().done;);
      const CT=NOMS_AVANCE.get(e.brep),O=importStepOcc(e.brep,true),ord=CT.map((c,i)=>i).sort((a,b)=>(CT[a][0]-CT[b][0])||(CT[a][1]-CT[b][1])||(CT[a][2]-CT[b][2])||(a-b));
      const rangs=CT.map((c,i)=>i+1);
      C.doc.notesTest=rangs.map(k=>f.id+'/~'+k);
      o.alA=[...__al];
      R=await importPieceComposant(f.id,[1],'Tige:1',[oc.id]);o.a3=[...__al];
      if(R){
        const n=R.occ.id,p=x=>J(x.path);
        const eg=(x,w)=>p(x)===J(w);
        o.rel={k1:eg(ob.cons[0].b,[oc.id,n]),k2:eg(ob.cons[1].b,[oc.id]),k3:eg(ob.cons[2].b,[oc.id,n]),al:eg(ob.align.dst,[oc.id,n]),k4:eg(oc.cons[0].a,[]),k5:eg(oc.cons[1].a,[n]),
          owner:R.owner===C,chemin:J(asm.path)===J([oc.id]),frere:C.occ.length===1};
        // chaque nom désigne toujours la face au même centre
        const gid=imp(R.comp).id,eP=importGeom.get(f.id),eC=importGeom.get(gid);
        const X={[gid]:parNom(eC.brep),[f.id]:parNom(eP.brep)};
        o.noms=C.doc.notesTest.map((t,i)=>{const ct=CT[ord[i]],q=t.split('/~'),x=(X[q[0]]||[])[+q[1]-1];return !!x&&Math.hypot(x[0]-ct[0],x[1]-ct[1],x[2]-ct[2])<1e-6;});
        o.nomsT=[f.id,gid].map(k=>C.doc.notesTest.filter(t=>t.startsWith(k+'/')).length);
        asmUndo();o.relZ={k1:J(asm.comps.find(x=>x.id===top.id).occ[1].cons[0].b.path)===J([oc.id]),noms:J(C.doc.notesTest)===J(rangs.map(k=>f.id+'/~'+k)),occ:C.occ.length};
      }
    }
    // ── 5. sous-ensemble du grand STEP, import déplacé, pièces masquées et supprimées
    f=await neuf(tout,'Ensemble');
    {
      const e=importGeom.get(f.id),O=importDefOcc(e),T=O.tree,n=O.nOcc,B=pieces(f.id);
      const ens=[];const voir=x=>x.k.forEach(c=>{if(c.k.length&&c.o.length>1&&c.o.length<n-4)ens.push(c);voir(c);});voir(T);ens.sort((a,b)=>b.o.length-a.o.length);
      const S=ens[0],hors=[...Array(n).keys()].filter(i=>!S.o.includes(i));
      const b0=importDefCoulBase(doc,f),K={};[...Array(n).keys()].forEach(i=>{K[i]=importDefCoul(f,O,i,b0);});
      f.delOcc=[S.o[0],hors[0]].sort((a,b)=>a-b);f.hidOcc=[S.o[1],hors[1]].sort((a,b)=>a-b);
      doc.features.push({id:uid('bm'),type:'bmove',name:'Déplacer',visible:true,body:f.body,mode:'free',dx:10,dy:0,dz:0,rx:0,ry:0,rz:0});
      R=await importPieceComposant(f.id,S.o,S.n);o.a5=[...__al];
      if(R){
        const fP=imp(R.owner),fC=imp(R.comp),pr=b=>b.slice().sort().join(' ');
        o.cinq={n:S.o.length,nom:R.comp.name,sortie:pr(vues(R.comp))===pr(S.o.slice(1).map(i=>B[i])),reste:pr(vues(R.owner))===pr(hors.slice(1).map(i=>B[i])),
          masC:J((fC.hidOcc||[]).map(i=>pieces(fC.id)[i]))===J([B[S.o[1]]]),masP:J((fP.hidOcc||[]).map(i=>pieces(fP.id)[i]))===J([B[hors[1]]]),
          mvt:R.comp.doc.features.length===2&&R.comp.doc.features[1].type==='bmove'&&R.comp.doc.features[1].dx===10&&R.comp.doc.features[1].body==='b1'&&R.comp.doc.features[1].id!==R.owner.doc.features[1].id,
          taille:[tout.length,fP.src.size,fC.src.size]};
        // même couleur pour chaque pièce (boîtes communes à deux pièces écartées)
        const cP=coul(R.owner),cC=coul(R.comp),un=b=>B.filter(x=>x===b).length===1;
        o.cinq.coul=[...Array(n).keys()].filter(i=>un(B[i])).every(i=>{const v=S.o.includes(i)?cC[B[i]]:cP[B[i]];return v===undefined||v===K[i];});
      }
    }
    // pièce au fond d'un sous-ensemble qu'on ne sait pas forcément séparer : le résultat vu est le même
    {
      const L=[];f=await neuf(tout,'Ensemble');const n=importDefOcc(importGeom.get(f.id)).nOcc,B=pieces(f.id),pr=b=>b.slice().sort().join(' ');
      const cl=importDefCles(tout,importGeom.get(f.id).brep),pp=cl.findIndex(k=>/\\/p\\d+$/.test(k));
      for(const i of [...new Set([0,pp>=0?pp:1,n-1])]){
        f=await neuf(tout,'Ensemble');const CF=parNom(importGeom.get(f.id).brep);doc.notesTest=CF.map((c,k)=>f.id+'/~'+(k+1));
        R=await importPieceComposant(f.id,[i],'P:1');
        if(R){const gid=imp(R.comp).id,X={[gid]:parNom(importGeom.get(gid).brep),[f.id]:parNom(importGeom.get(f.id).brep)},A=R.owner.doc.notesTest;
          // faces de la pièce sortie : à elle ; les autres : à l'import ; et le même centre
          const nC=A.filter(t=>t.startsWith(gid+'/')).length,s1=importOccShape(importGeom.get(gid).brep,k=>!(imp(R.comp).delOcc||[]).includes(k)),m=nomsCarteFaces(s1);
          o.fondNoms=(o.fondNoms||'')+(nC===m.Size()&&A.every((t,k)=>{const q=t.split('/~'),x=(X[q[0]]||[])[+q[1]-1];return !!x&&Math.hypot(x[0]-CF[k][0],x[1]-CF[k][1],x[2]-CF[k][2])<1e-6;})?'✓':'✗');}
        L.push(R?[i,pr(vues(R.comp))===B[i],pr(vues(R.owner))===pr(B.filter((x,k)=>k!==i)),cl[i],(imp(R.owner).delOcc||[]).length,(imp(R.comp).delOcc||[]).length]:[i,false,false,__al.join('|')]);}
      o.fond=L;
      // toutes les pièces (V1.8.19) : rien à partager, tout le STEP devient un composant, fichier entier
      f=await neuf(tout,'Ensemble');const ck=f.src.key;R=await importPieceComposant(f.id,[...Array(n).keys()],'Tout');
      const ct=R&&R.comp,ft=ct&&imp(ct);
      o.tout=!!ft&&!__al.length&&ft.src.key===ck&&asm.comps.length===2&&!doc.features.some(x=>x.type==='import')&&importDefOcc(importGeom.get(ft.id)).nOcc===n;
    }
    // ── 8. V1.8.19 : la dernière pièce (Fred : « où est passé le corps du vérin ? » — « pour que je puisse le transformer en composant aussi »)
    f=await neuf(deux,'Vérin');
    {
      const B=pieces(f.id),S=await importPieceComposant(f.id,[1],'Tige:1');
      if(S){
        const fP=imp(S.owner),fC=imp(S.comp),L=[],LC=[];
        importPieceSeuleRow(L,fP,2,[]);importPieceSeuleRow(LC,fC,2,[S.occ.id]);
        const u8=importSrc.get(fP.src.key);
        o.huit={nomP:fP.piece1||null,nomC:fC.piece1||null,ligne:L.length===1&&L[0].html.indexOf(fP.piece1)>0&&/composant/.test(L[0].title),
          ligneC:LC.length===1&&/déjà un composant/.test(LC[0].title),lu:importStepNomPiece(u8),
          ancien:(()=>{const p=fP.piece1;delete fP.piece1;fP._piece1=undefined;const v=importPieceSeule(fP);fP.piece1=p;return v;})()};
        // la ligne de l'assemblage (mode Assembler, contenu de la racine en lecture seule)
        const pile=asmUndoStack.length,col=importDefCoulBase(doc,fP);
        asmMode='part'; // depuis Modéliser (depuis Assembler, asmOuvrir y passe d'abord : essayé dans le navigateur)
        const m=importStepEnComposant(fP.id,[]);
        const H=m&&m.comp,fH=H&&imp(H);
        const cv=o.huit.cv=fH?{nom:H.name===fP.piece1,corps:H.doc.bodies[0].name===fP.piece1,coul:H.doc.bodies[0].color===col||[H.doc.bodies[0].color,col],occ:m.occ.name===fP.piece1+':1',
          place:J(vues(H))===J([B[0]]),comps:asm.comps.length,sous:asmActiveComp().occ.length,vide:!asmActiveComp().doc.features.some(x=>x.type==='import'),pile:asmUndoStack.length-pile}:{al:[...__al]};
        o.huit.conv=!!fH&&cv.nom&&cv.corps&&cv.coul===true&&cv.occ&&cv.place&&cv.comps===3&&cv.sous===2&&cv.vide&&cv.pile===1;
        asmUndo();importHydrate();
        o.huit.annule=asm.comps.length===2&&asmActiveComp().doc.features.some(x=>x.type==='import'&&x.piece1===fP.piece1);
      }
    }
    // ── 6. suppression définitive : il ne reste qu'une pièce
    f=await neuf(deux,'Vérin');f.delOcc=[1];
    doc.notesTest=parNom(importGeom.get(f.id).brep).map((c,k)=>f.id+'/~'+(k+1));const CD=parNom(importGeom.get(f.id).brep);
    {const b=importDefCoul(f,importDefOcc(importGeom.get(f.id)),0,importDefCoulBase(doc,f));
     const z=await importSupprimerDefinitif(f.id,[1]);const g=doc.features[0];
     o.def={ok:z===true,al:[...__al],un:J(pieces(g.id))===J([B0[0]]),prop:!g.delOcc&&!g.colMode&&!g.occCol,coul:importDefCoulBase(doc,g)===b};
     const X=parNom(importGeom.get(g.id).brep),N=doc.notesTest.map(t=>+t.split('/~')[1]);
     o.def.noms=N.filter(k=>k>0).length===X.length&&N.every((k,i)=>!k||Math.hypot(X[k-1][0]-CD[i][0],X[k-1][1]-CD[i][1],X[k-1][2]-CD[i][2])<1e-6);}
    // ── 7. pièce supprimée temporairement, puis une fonction : elle ne revient pas, les autres faces gardent leur nom
    f=await neuf(deux,'Vérin');
    {doc.features.push({id:uid('bs'),type:'bscale',name:'Échelle',visible:true,body:f.body,f:1});
     const vol=()=>{markDirty();rebuild();const FR=occFinalShape(null),L=FR.perBody.map(p=>({v:occCoqueVolume(p.shape),n:importStepOcc(p.shape,true).nOcc,noms:((nomsDe(p.shape)||{}).f||[]).slice()}));occCleanup(FR,null);return L[0];};
     const a=vol();f.delOcc=[1];const b=vol();delete f.delOcc;const c=vol();
     o.rejeu={n:[a.n,b.n,c.n],v:[a.v,b.v,c.v],noms:b.noms.length>0&&b.noms.length<a.noms.length&&b.noms.every(x=>x&&a.noms.includes(x)),retour:J(a)===J(c)};}
    // ── 9. V1.35.1 : suppression définitive dans un assemblage — un AUTRE composant vise des faces du STEP (plan de
    //    construction, « jusqu'à » : référence « xf », 46, retrouvée par le NOM d'abord). Les rangs changent : avant, seul
    //    le document de l'import était traduit, la référence de l'autre composant partait sur une autre face.
    //    Sur le grand STEP : une petite pièce retirée décale le rang de centaines de faces (sur le STEP de deux pièces,
    //    les rangs décalés tombent tous au-delà de la dernière face : la référence se rattrape par sa place).
    f=await neuf(tout,'Ensemble');asmEnsure();
    {
      const C=asmActiveComp(),fid9=f.id,cle9=f.src.key,n9=pieces(fid9).length;
      const top={id:uid('cp'),kind:'comp',name:'Ensemble',doc:asmEmptyDoc('Ensemble'),occ:[],link:null};asm.comps.push(top);asm.root=top.id;
      const oc=asmNewOccObj(C.id,'Ensemble:1');top.occ.push(oc);
      const bl={id:uid('cp'),kind:'comp',name:'Bloc',doc:asmEmptyDoc('Bloc'),occ:[],link:null};asm.comps.push(bl);
      const ob=asmNewOccObj(bl.id,'Bloc:1');top.occ.push(ob);asm.path=[oc.id];asm.active=C.id;
      // une fonction après l'import : le corps passe par le noyau, ses faces portent leur nom de rang (« im_…/~k »)
      doc.features.push({id:uid('bs'),type:'bscale',name:'Échelle',visible:true,body:f.body,f:1});
      markDirty();rebuild();
      const lieu=F=>J(F.plane?{plane:F.plane}:{axis:F.axis});
      // faces des pièces gardées (toutes sauf la pièce 0), une sur cinq : le bloc les vise, chacune par son nom et sa place
      const lieux=g=>{const s=importOccShape(importGeom.get(fid9).brep,g),L=new Set(asmSkFacesDe(s,[],4000).map(lieu));try{s.delete();}catch(err){}return L;};
      const G0=lieux(i=>i!==0),G1=lieux(i=>i===0);
      const refs=(asmSkCaptureFaces()||[]).filter(F=>F.nom&&G0.has(lieu(F))&&!G1.has(lieu(F))).filter((F,k)=>k%5===0).map(F=>({k:'xf',ctx:[ob.id],path:[oc.id],ref:F.ref,nom:F.nom,loc:JSON.parse(lieu(F)),name:'Face',sig:null}));
      bl.doc.cgeo=[{id:'cgT',name:'Plan',refs}];
      const noms0=refs.map(r=>r.nom),nomsLa=()=>bl.doc.cgeo[0].refs.map(r=>r.nom);
      // chaque référence retrouve-t-elle SA face (même plan, même axe) dans le composant tel qu'il est maintenant ?
      const juste=()=>{const Fs=asmSkCaptureFaces()||[];return nomsLa().map((n,i)=>{const r=bl.doc.cgeo[0].refs[i],x=asmXfFind(Fs,r);return !!x&&lieu(x)===J(r.loc);});};
      const j0=juste();__al.length=0;docCheckpoint();const a0=asmUndoStack.length,d0=docUndoStack.length;
      const z=await importSupprimerDefinitif(fid9,[0]);
      const j1=juste();docCheckpoint(); // fin de geste : le filet de l'annulation (45) ne doit pas ajouter d'étape
      o.autre={ok:z===true,al:[...__al],n:refs.length,noms:noms0.every(n=>n.startsWith(fid9+'/~')),avant:j0.every(Boolean),juste:j1.filter(Boolean).length,bouge:J(nomsLa())!==J(noms0),pieces:pieces(fid9).length===n9-1,etapes:[asmUndoStack.length-a0,docUndoStack.length-d0]};
      // Ctrl+Z : le STEP entier et les noms d'avant, dans les deux documents, en UNE étape ; Ctrl+Y : de nouveau traduits
      docUndo();importHydrate();
      o.autre.z={cle:doc.features[0].src.key===cle9,pieces:pieces(fid9).length===n9,noms:J(nomsLa())===J(noms0),juste:juste().every(Boolean)};
      docRedo();importHydrate();
      o.autre.y={cle:doc.features[0].src.key!==cle9,pieces:pieces(fid9).length===n9-1,juste:juste().every(Boolean)};
    }
    return J(o);})()`,ctx));
  console.log('     '+JSON.stringify(Object.assign({},r,{noms:(r.noms||[]).length})));
  const u=r.un||{},z=r.z||{},y=r.y||{},R=r.rel||{},c=r.cinq||{},d=r.def||{};
  ok(r.deux&&!!r.un,'STEP de deux pièces : une pièce sortie ('+(r.a1||[]).join(' ; ')+')');
  ok(u.nom==='Tige'&&u.corps==='Tige'&&u.comps===2&&u.enfant,'un composant « Tige », enfant de celui qui porte le STEP');
  ok(u.reste&&u.sortie&&u.fr===JSON.stringify({o:[0,0,0],x:[1,0,0],y:[0,1,0],z:[0,0,1]}),'les deux pièces exactement à la même place');
  ok(u.fichiers,'chacune avec son propre STEP');
  ok(u.coul===true,'couleurs à l’écran inchangées');
  ok(u.mode==='asm'&&u.faces>0&&u.sel&&u.pile===1,'mode Assembler, faces à viser ('+u.faces+'), une seule étape d’annulation');
  ok(z.comps===1&&z.cle&&z.pieces&&z.occ===0,'Ctrl+Z : les deux pièces de nouveau dans le STEP');
  ok(y.comps===2&&y.geo&&y.sortie&&y.reste,'Ctrl+Y : le sous-composant revient avec sa géométrie');
  {const m=r.mem||{};ok(z.mem&&y.mem&&m.pile===0&&(m.src||[]).length===2&&m.src.every(x=>x===false)&&m.neuf,'V1.35.1 — mémoire : tout reste tant que Ctrl+Z / Ctrl+Y peuvent le rendre ; document remplacé : tables et octets des STEP réécrits rendus '+JSON.stringify([z.mem,y.mem,m]));}
  ok(R.k1&&R.k3&&R.al&&R.k5,'relations et position posées sur la pièce sortie : elles la suivent');
  ok(R.k2&&R.k4,'relations posées sur le reste : inchangées');
  ok(R.owner&&R.chemin&&R.frere,'on arrive dans l’instance d’où vient la pièce');
  ok((r.noms||[]).length>4&&r.noms.every(Boolean)&&r.nomsT.every(x=>x>0),'noms de faces traduits : toujours la même face ('+(r.nomsT||[]).join(' sur le reste, ')+' sur la pièce sortie)');
  ok(r.relZ&&r.relZ.k1&&r.relZ.noms&&r.relZ.occ===0,'Ctrl+Z : relations et noms revenus');
  ok(c.sortie&&c.reste&&c.mvt,'sous-ensemble de '+c.n+' pièces « '+c.nom+' » : en place, déplacement du corps recopié ('+(c.taille||[]).join(' → ')+' octets) '+(r.a5||[]).join(' ; '));
  ok(c.masC&&c.masP&&c.coul,'pièces masquées, supprimées et couleurs : suivent leur pièce');
  ok((r.fond||[]).length>=2&&r.fond.every(x=>x[1]&&x[2]),'une pièce au fond d’un sous-ensemble : même résultat à l’écran '+JSON.stringify(r.fond));
  ok(r.fondNoms&&/^✓+$/.test(r.fondNoms),'… et les noms de faces, même quand le fichier n’a pas pu être partagé ('+r.fondNoms+')');
  ok(r.tout,'toutes les pièces à la fois : tout le STEP devient un composant, fichier entier');
  const h=r.huit||{};
  ok(h.nomP&&h.nomC&&h.nomP!==h.nomC&&h.ligne&&h.ligneC,'dernière pièce du STEP : une ligne à son nom (« '+h.nomP+' »), la pièce sortie n’en propose rien');
  ok(h.lu===h.nomP&&h.ancien===h.nomP,'nom retrouvé dans le fichier rangé (partage d’avant V1.8.19)');
  ok(h.conv&&h.annule,'dernière pièce → composant : même nom, même couleur, même place, une étape d’annulation');
  ok(d.ok&&d.un&&d.prop&&d.coul&&d.noms,'suppression définitive d’une pièce sur deux : l’autre reste, même couleur, mêmes faces '+(d.al||[]).join(' ; '));
  const j=r.rejeu||{};
  ok(j.n&&j.n.join()==='2,1,2'&&j.v[1]<j.v[0]-1&&j.noms&&j.retour,'pièce supprimée puis une fonction : elle ne revient pas dans le solide, les autres faces gardent leur nom ('+JSON.stringify(j.n)+')');
  {const a=r.autre||{},z9=a.z||{},y9=a.y||{};
    ok(a.ok&&a.n>=20&&a.noms&&a.avant&&a.pieces,'V1.35.1 — suppression définitive dans un assemblage : '+a.n+' faces du STEP visées par un autre composant, la pièce retirée '+(a.al||[]).join(' ; '));
    ok(a.juste===a.n&&a.bouge,'… chaque référence de l’autre composant retrouve SA face (noms traduits là aussi) : '+a.juste+' / '+a.n);
    ok(z9.cle&&z9.pieces&&z9.noms&&z9.juste&&(a.etapes||[]).join()==='1,0','… Ctrl+Z, une seule étape ('+(a.etapes||[]).join(' + ')+') : le STEP entier et les noms d’avant dans les deux documents '+JSON.stringify(z9));
    ok(y9.cle&&y9.pieces&&y9.juste,'… Ctrl+Y : de nouveau retirée, références justes '+JSON.stringify(y9));}
  console.log(ko?'*** ÉCHECS ***':'*** TOUT PASSE ***');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
