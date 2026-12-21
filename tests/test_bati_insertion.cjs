// V1.35.0 (passe de vérification du 21/12/2026, Fred : « Oui, corrige ») — bâti en profilés (src/48-composants-rexroth-bati.js).
//  1. Bâti inséré depuis un fichier (les identifiants des occurrences sont renouvelés) : il reconnaît encore
//     ses pièces, ses portes et ses vitres. Avant : à la première mise à jour, tout était posé une seconde fois.
//  2. Mise à jour d'un bâti : une relation posée sur une porte qui reste est gardée ; elle tombe seulement
//     si la porte disparaît. Avant : chaque mise à jour effaçait les relations passant par une porte.
//  3. Mise à jour d'un bâti : une pièce qui n'a pas bougé garde son occurrence (donc ce qui est aligné
//     dessus). Avant : les occurrences étaient reprises dans l'ordre, un étage ajouté les décalait.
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
    return out;
  `;
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log('=== V1.35.0 : bâti inséré, relations des portes, occurrences gardées ===');
  (o.log||[]).forEach(m=>console.log('  ✓ '+m));
  if(o.fails&&o.fails.length){o.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
