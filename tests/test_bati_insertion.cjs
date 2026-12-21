// V1.35.0 (passe de vérification du 21/12/2026, Fred : « Oui, corrige ») — bâti en profilés (src/48-composants-rexroth-bati.js).
//  1. Bâti inséré depuis un fichier (les identifiants des occurrences sont renouvelés) : il reconnaît encore
//     ses pièces, ses portes et ses vitres. Avant : à la première mise à jour, tout était posé une seconde fois.
//  2. Mise à jour d'un bâti : une relation posée sur une porte qui reste est gardée ; elle tombe seulement
//     si la porte disparaît. Avant : chaque mise à jour effaçait les relations passant par une porte.
//  3. Mise à jour d'un bâti : une pièce qui n'a pas bougé garde son occurrence (donc ce qui est aligné
//     dessus). Avant : les occurrences étaient reprises dans l'ordre, un étage ajouté les décalait.
// V1.35.1 — les deux autres endroits où les identifiants d'occurrences changent (src/47-composants-lies.js) :
//  5. bâti dans un composant LIÉ dont la source est liée une seconde fois (identifiants renouvelés), rechargé
//     quand la source change, mis à jour à réglages égaux, puis réécrit vers sa source ;
//  6. le bâti lui-même extrait vers un fichier (il devient le composant lié), et sa copie liée à côté ;
//  7. porte renumérotée par une mise à jour : Ctrl+Z lui rend son nom, Ctrl+Y le redonne.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};confirm=function(){return true;};',ctx);
  const R=String.raw`
    const out={fails:[],log:[]};const A=(c,m,d)=>{if(!c)out.fails.push(m+(d!==undefined?' — '+JSON.stringify(d).slice(0,700):''));else out.log.push(m);};
    const sans={eq:'non',pieds:false,src:'sk'};
    const cadre=(L,H,P)=>{L=L||1000;H=H||800;P=P||600;const s=[],C=[[0,0],[L,0],[L,P],[0,P]];C.forEach(([x,y],i)=>{const n=C[(i+1)%4];s.push([[x,y,0],[x,y,H]],[[x,y,100],[n[0],n[1],100]],[[x,y,H],[n[0],n[1],H]]);});return s;};
    const face=(raw,n,o,p)=>{const L=batOuvCadre(raw,batP(Object.assign({},sans,p))),O=L.filter(q=>asmV.dot(q.n,n)>0.99).sort((a,b)=>a.f[0]-b.f[0])[0];return batBaieIci(O,o);},AV=[0,-1,0];
    const portes=c=>c.occ.map(o=>asmComp(o.comp)).filter(x=>x.doc.porte);
    const monde=(id)=>asmInstances(id).filter(i=>{const c=asmComp(i.comp);return c.doc&&c.doc.std;}).map(i=>asmComp(i.comp).doc.std.key+JSON.stringify([i.F.o,i.F.x,i.F.z].map(v=>v.map(x=>Math.round(x*1e4)/1e4||0)))).sort();
    const neuf=(raw)=>{docResetEmpty();asm=null;asmEnsure();const ow=asmComp(asm.root),s=e3New(ow.doc);raw.forEach(l=>e3AddLine(s,l[0],l[1],l[2]));ow.doc.esq3d=[s];return ow;};
    const raw=cadre(1400,900),P={src:'sk',ferm:'comp',poig:'p133',vep:'5'};
    const baies=()=>[face(raw,AV,{type:'2',vit:true},P),face(raw,[0,1,0],{type:'g'},P),face(raw,[-1,0,0],{type:'fixe'},P)];
    // ── 1. bâti à portes et vitre fixe, enregistré, puis inséré dans un autre projet
    {
      let ow=neuf(raw),r=batApply(ow,Object.assign({},P,{baies:baies()}),null);const c=r.comp;
      A(portes(c).length===3&&Object.keys(c.doc.bati.vk||{}).length>=1,'0 : bâti de départ : 3 portes, une vitre fixe',[portes(c).length,c.doc.bati.vk]);
      const n0=monde(c.id).length,txt=serialise();
      docResetEmpty();asm=null;doc.name='Atelier';
      let ok=false;try{ok=await asmInsertText(txt,'Bati.conceptcad');}catch(e){out.fails.push('insertion : '+e.message);}
      const b=asm.comps.find(x=>x.doc&&x.doc.bati),porteur=b&&asm.comps.find(x=>x.occ.some(o=>o.comp===b.id));
      A(ok===true&&b&&porteur&&b.id!==c.id,'1 : inséré : le bâti est là, sous un nouvel identifiant');
      const ici=new Set(b.occ.map(o=>o.id)),B=b.doc.bati;
      A(B.occ.length>0&&B.occ.every(id=>ici.has(id)),'1a : inséré : le bâti reconnaît ses pièces',[B.occ.filter(id=>!ici.has(id)).length,B.occ.length]);
      A(Object.keys(B.vk||{}).length>=1&&Object.keys(B.vk).every(id=>ici.has(id)),'1b : inséré : la vitre fixe est encore reliée à son ouverture',B.vk);
      A(portes(b).length===3&&portes(b).every(d=>{const s=new Set(d.occ.map(o=>o.id));return d.doc.porte.occ.length>0&&d.doc.porte.occ.every(id=>s.has(id));}),'1c : inséré : chaque porte reconnaît ses pièces');
      const m0=monde(b.id);
      A(m0.length===n0,'1d : inséré : autant de pièces que dans le fichier',[m0.length,n0]);
      batApply(porteur,B.p,b.id);
      const m1=monde(b.id);
      A(m1.length===n0&&JSON.stringify(m1)===JSON.stringify(m0),'2 : mis à jour après insertion : rien n’est posé en double',[m1.length,n0]);
    }
    { // la règle seule : identifiants suivis, document d'origine intact
      const d={bati:{v:1,p:{},occ:['a','b'],box:[],vk:{b:'b3'}},porte:{k:'k',occ:['c']}},M=id=>({a:'A',b:'B',c:'C'})[id]||id;
      batOccRemap(d,M);const d0={bati:{occ:['a'],vk:{a:'x'}}},g=d0.bati;batOccRemap(d0,M);
      A(d.bati.occ.join()==='A,B'&&JSON.stringify(d.bati.vk)==='{"B":"b3"}'&&d.porte.occ.join()==='C'&&g.occ.join()==='a'&&g.vk.a==='x','2b : identifiants renouvelés : pièces, vitres et portes suivent, sans toucher à l’objet d’origine',[d,g]);
      batOccRemap(null,M);batOccRemap({},M);
    }
    // ── 2. relation posée sur une porte
    {
      let ow=neuf(raw),p=Object.assign({},P,{baies:baies()}),r=batApply(ow,p,null);const c=r.comp,D=portes(c);
      const bOcc=ow.occ.find(o=>o.comp===c.id),dOcc=c.occ.find(o=>asmComp(o.comp)===D[2]),dans=D[2].occ[0]; // D[2] : la porte simple (les deux premières sont les vantaux de la double)
      const x=stdAddOcc(stdSpec('rexNut',{}),ow.id).occ;
      x.cons=[{id:'rl1',t:'coinc',a:{path:[x.id],v:[0,0,0]},b:{path:[bOcc.id,dOcc.id,dans.id],v:[0,0,0]},v:0,inv:false}];
      const rel=()=>{const q=asmOcc(x.id);return (q&&q.cons||[]).length;};
      batApply(ow,c.doc.bati.p,c.id);
      A(portes(c).length===3&&c.occ.indexOf(dOcc)>=0&&rel()===1,'3 : mise à jour : la relation posée sur une porte qui reste est gardée',[rel(),c.occ.indexOf(dOcc)]);
      const p2=Object.assign({},c.doc.bati.p,{baies:c.doc.bati.p.baies.filter(q=>q.type!=='g')});
      batApply(ow,p2,c.id);
      A(portes(c).length===2&&c.occ.indexOf(dOcc)<0&&rel()===0,'3b : porte retirée du bâti : sa relation tombe',[portes(c).length,rel()]);
    }
    // ── 3. un étage ajouté : les pièces qui ne bougent pas gardent leur occurrence
    {
      docResetEmpty();asm=null;asmEnsure();const root=asmComp(asm.root);
      let r=batApply(root,{L:700,P:400,H:700,bas:120},null);const B=r.comp;
      const cle=o=>o.comp+'|'+JSON.stringify(o.fr),avant=new Map(B.occ.map(o=>[o.id,cle(o)]));
      batApply(root,{L:700,P:400,H:700,bas:120,etages:1},B.id);
      const places=new Set(B.occ.map(cle));let gardees=0;const perdues=[];
      B.occ.forEach(o=>{const a=avant.get(o.id);if(!a||!places.has(a))return;if(cle(o)===a)gardees++;else perdues.push(asmComp(o.comp).name);});
      A(B.occ.length>avant.size&&gardees>0&&!perdues.length,'4 : étage ajouté : chaque pièce restée à sa place garde son occurrence ('+gardees+' gardées, '+perdues.length+' déplacées à tort)',perdues.slice(0,8));
    }
    // ── 5 et 6. composants liés : dossier de projets simulé en mémoire (comme test_composants_lies)
    const FS={};
    const mkFile=path=>({kind:'file',name:path.split('/').pop(),_p:path,
      async getFile(){if(!(path in FS))throw new Error('NotFound');return {name:path.split('/').pop(),text:async()=>FS[path]};},
      async createWritable(){let buf='';return {write:async t=>{buf=t;},close:async()=>{FS[path]=buf;}};},
      async queryPermission(){return 'granted';},async requestPermission(){return 'granted';},
      async isSameEntry(o){return !!o&&o._p===path;}});
    const mkDir=prefix=>({kind:'directory',
      async getDirectoryHandle(n){return mkDir(prefix+n+'/');},
      async getFileHandle(n){const q=prefix+n;if(!(q in FS))throw new Error('NotFound');return mkFile(q);},
      async resolve(h){return h&&h._p&&h._p.startsWith(prefix)?h._p.slice(prefix.length).split('/'):null;},
      async queryPermission(){return 'granted';},async requestPermission(){return 'granted';}});
    mffFolder=mkDir('');mffAsk=async()=>'theirs';
    const baies2=()=>[face(raw,[0,1,0],{type:'g'},P),face(raw,[-1,0,0],{type:'fixe'},P)]; // une porte, une vitre fixe
    // ce qu'un bâti reconnaît parmi les occurrences de son composant : [pièces, vitres fixes, portes entières]
    const vu=b=>{const B=b.doc.bati,ici=new Set(b.occ.map(o=>o.id)),D=portes(b);
      return [B.occ.filter(id=>ici.has(id)).length+'/'+B.occ.length+'/'+b.occ.length,Object.keys(B.vk||{}).filter(id=>ici.has(id)).length+'/'+Object.keys(B.vk||{}).length,
        D.filter(d=>{const s=new Set(d.occ.map(o=>o.id));return d.doc.porte.occ.length>0&&d.doc.porte.occ.every(id=>s.has(id))&&asmCompOccs(d.id).length===1;}).length+'/'+D.length].join(' ; ');};
    // le même, lu dans ce qui s'écrit vers la source (asmSubtreeObj) ; bc : le composant du bâti tel qu'écrit, d : son document
    const ecrit=(t,bc,d)=>{const B=d.bati,ici=new Set(bc.occ.map(o=>o.id)),D=t.asm.comps.filter(x=>x.doc&&x.doc.porte);
      return [B.occ.filter(id=>ici.has(id)).length+'/'+B.occ.length+'/'+bc.occ.length,Object.keys(B.vk||{}).filter(id=>ici.has(id)).length+'/'+Object.keys(B.vk||{}).length,
        D.filter(x=>{const s=new Set(x.occ.map(o=>o.id));return x.doc.porte.occ.length>0&&x.doc.porte.occ.every(id=>s.has(id));}).length+'/'+D.length].join(' ; ');};
    const tri=a=>a.slice().sort().join();
    {
      let ow=neuf(raw);doc.name='Cabine';const c0=batApply(ow,Object.assign({},P,{baies:baies2()}),null).comp;
      const BON=vu(c0),n0=monde(c0.id).length,txt=serialise(),ids0=tri(c0.doc.bati.occ);
      A(/^(\d+)\/\1\/\1 ; 1\/1 ; 1\/1$/.test(BON),'5 : bâti de départ : une porte, une vitre fixe, toutes ses pièces ('+BON+')');
      FS['a/Cabine.conceptcad']=txt;FS['b/Cabine.conceptcad']=txt;
      docResetEmpty();asm=null;doc.name='Atelier';asmEnsure();
      const L1=await asmLinkInsert(mkFile('a/Cabine.conceptcad'),FS['a/Cabine.conceptcad'],'Cabine.conceptcad');
      const L2=await asmLinkInsert(mkFile('b/Cabine.conceptcad'),FS['b/Cabine.conceptcad'],'Cabine.conceptcad');
      const bat=L=>asmLinkMembers(L).find(x=>x.doc&&x.doc.bati),b1=bat(L1),b2=bat(L2);
      A(L1&&L2&&L1!==L2&&b1&&b2&&b1!==b2&&Object.keys(L2.link.map).length>0&&tri(b2.doc.bati.occ)!==ids0,'5a : même source liée deux fois : la seconde reçoit des identifiants neufs ('+Object.keys(L2.link.map).length+')');
      A(vu(b1)===BON&&vu(b2)===BON,'5b : lié : chaque bâti reconnaît ses pièces, sa vitre, sa porte',[vu(b1),vu(b2)]);
      const m0=monde(b2.id);batApply(L2,b2.doc.bati.p,b2.id);
      A(vu(b2)===BON&&m0.length===n0&&JSON.stringify(monde(b2.id))===JSON.stringify(m0),'5c : mis à jour à réglages égaux : rien n’est posé en double',[vu(b2),monde(b2.id).length,n0]);
      // la source change ailleurs (un repère de plus) : le composant lié est rechargé
      {const o=JSON.parse(FS['b/Cabine.conceptcad']);o.cgeo=(o.cgeo||[]).concat([{id:'rep9',kind:'frame',how:'zx',name:'Repère',refs:[],p:{},at:null,visible:true,fr:{o:[1,2,3],x:[1,0,0],y:[0,1,0],z:[0,0,1]},st:'ok',msg:''}]);FS['b/Cabine.conceptcad']=JSON.stringify(o);}
      const r=await asmLinksCheck(false);
      A(r.updated.join()==='Cabine'&&L2.doc.cgeo.length===1&&bat(L2)===b2&&vu(b2)===BON,'5d : source changée ailleurs, composant rechargé : le bâti reconnaît toujours tout',[r.updated,vu(b2)]);
      batApply(L2,b2.doc.bati.p,b2.id);
      A(vu(b2)===BON&&JSON.stringify(monde(b2.id))===JSON.stringify(m0)&&!asmLinkDirty(L2),'5e : mis à jour après rechargement : mêmes pièces aux mêmes places, composant lié non modifié',[vu(b2),monde(b2.id).length,asmLinkDirty(L2)]);
      // réécrit vers sa source : identifiants de la source partout, document vivant intact
      const t=asmSubtreeObj(L2),bc=t.asm.comps.find(x=>x.doc&&x.doc.bati);
      A(ecrit(t,bc,bc.doc)===BON&&tri(bc.doc.bati.occ)===ids0,'5f : écrit vers la source : le bâti, sa vitre et sa porte désignent les identifiants de la source',[ecrit(t,bc,bc.doc),tri(bc.doc.bati.occ)===ids0]);
      A(vu(b2)===BON&&tri(b2.doc.bati.occ)!==ids0,'5g : … sans toucher au document vivant',vu(b2));
    }
    {
      let ow=neuf(raw);doc.name='Hall';const C=batApply(ow,Object.assign({},P,{baies:baies2()}),null).comp,BON=vu(C);
      try{asmBuildSnapshots();}catch(e){} // comme dans la page : les composants sont dessinés avant qu'on en extraie un
      const ok=await asmExtractTo(C,mkFile('x/Bati.conceptcad')),F=JSON.parse(FS['x/Bati.conceptcad']||'{}');
      const rac=t=>t.asm.comps.find(x=>x.id===t.asm.root);
      A(ok===true&&!!C.link&&!!F.bati&&ecrit(F,rac(F),F)===BON,'6 : bâti extrait vers un fichier : il s’y reconnaît',[ok,F.bati&&ecrit(F,rac(F),F)]);
      FS['y/Bati.conceptcad']=FS['x/Bati.conceptcad'];
      const L3=await asmLinkInsert(mkFile('y/Bati.conceptcad'),FS['y/Bati.conceptcad'],'Bati.conceptcad');
      A(L3&&L3!==C&&!!L3.doc.bati&&Object.keys(L3.link.map).length>0&&vu(L3)===BON&&vu(C)===BON,'6a : sa copie liée à côté (identifiants neufs) : elle reconnaît ses pièces, sa vitre, sa porte',[L3&&vu(L3),vu(C)]);
      const m0=monde(L3.id);batApply(ow,L3.doc.bati.p,L3.id);
      A(vu(L3)===BON&&JSON.stringify(monde(L3.id))===JSON.stringify(m0)&&!asmLinkDirty(L3)&&!asmLinkDirty(C),'6b : mise à jour à réglages égaux : rien en double, aucun des deux composants liés n’est modifié',[vu(L3),monde(L3.id).length,m0.length,asmLinkDirty(L3),asmLinkDirty(C)]);
      const t=asmSubtreeObj(L3);
      A(ecrit(t,rac(t),t)===BON&&tri(t.bati.occ)===tri(F.bati.occ)&&vu(L3)===BON,'6c : écrit vers la source : identifiants de la source, document vivant intact',[ecrit(t,rac(t),t),vu(L3)]);
    }
    mffFolder=null;
    // ── 7. porte renumérotée : son nom suit l'annulation (le composant n'est pas dans l'instantané, son document si)
    {
      let ow=neuf(raw);const c=batApply(ow,Object.assign({},P,{baies:baies()}),null).comp,g=portes(c)[2],nom=()=>[g.name,g.doc.name,(c.occ.find(o=>o.comp===g.id)||{}).name].join(' | ');
      const n0=nom();asmUndoStack.length=0;asmRedoStack.length=0;
      batApply(ow,Object.assign({},c.doc.bati.p,{baies:c.doc.bati.p.baies.filter(q=>q.type!=='2')}),c.id);const n1=nom();
      asmUndo();const n2=nom();asmRedo();const n3=nom();
      A(n0==='Porte 3 | Porte 3 | Porte 3:1'&&n1==='Porte 1 | Porte 1 | Porte 1:1'&&n2===n0&&n3===n1,'7 : porte renumérotée (3 → 1) : Ctrl+Z lui rend son nom, Ctrl+Y le redonne',[n0,n1,n2,n3]);
    }
    return out;
  `;
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log('=== V1.35.0 : bâti inséré, relations des portes, occurrences gardées ===');
  (o.log||[]).forEach(m=>console.log('  ✓ '+m));
  if(o.fails&&o.fails.length){o.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
