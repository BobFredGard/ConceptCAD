// V1.17.0 : portes et vitres dans l'arbre, réglages par porte ou pour tout le bâti (src/48-composants-rexroth-bati-options.js).
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};confirm=function(){return true;};',ctx);
  const R=String.raw`
    const out={fails:[],log:[]};const A=(c,m,d)=>{if(!c)out.fails.push(m+(d!==undefined?' — '+JSON.stringify(d).slice(0,700):''));else out.log.push(m);};
    const sans={eq:'non',pieds:false,src:'sk'},pr=(a,b)=>Math.abs(a-b)<1e-6;
    const cadre=(L,H,P)=>{L=L||1000;H=H||800;P=P||600;const s=[],C=[[0,0],[L,0],[L,P],[0,P]];C.forEach(([x,y],i)=>{const n=C[(i+1)%4];s.push([[x,y,0],[x,y,H]],[[x,y,100],[n[0],n[1],100]],[[x,y,H],[n[0],n[1],H]]);});return s;};
    const face=(raw,n,o,p)=>{const L=batOuvCadre(raw,batP(Object.assign({},sans,p))),O=L.filter(q=>asmV.dot(q.n,n)>0.99).sort((a,b)=>a.f[0]-b.f[0])[0];return batBaieIci(O,o);},AV=[0,-1,0];
    const tete=c=>c.doc.porte,portes=c=>c.occ.map(o=>asmComp(o.comp)).filter(x=>x.doc.porte);
    const monde=(id)=>asmInstances(id).filter(i=>{const c=asmComp(i.comp);return c.doc&&c.doc.std;}).map(i=>asmComp(i.comp).doc.std.key+JSON.stringify([i.F.o,i.F.x,i.F.z].map(v=>v.map(x=>Math.round(x*1e4)/1e4||0)))).sort();
    const neuf=(raw)=>{docResetEmpty();asm=null;asmEnsure();const ow=asmComp(asm.root),s=e3New(ow.doc);raw.forEach(l=>e3AddLine(s,l[0],l[1],l[2]));ow.doc.esq3d=[s];return ow;};
    const raw=cadre(1400,900),P={src:'sk',ferm:'comp',poig:'p133',vep:'5'};
    let ow=neuf(raw),p=Object.assign({},P,{baies:[face(raw,AV,{type:'2',vit:true},P),face(raw,[0,1,0],{type:'g'},P),face(raw,[-1,0,0],{type:'fixe'},P),face(raw,[1,0,0],{type:'fixe'},P)]});
    let r=batApply(ow,p,null);const c=r.comp;let D=portes(c);
    A(D.length===3&&D.map(d=>d.name).join()==='Porte 1,Porte 2,Porte 3','1 : trois portes, trois sous-ensembles du bâti',D.map(d=>d.name));
    A(JSON.stringify(monde(c.id))===JSON.stringify(r.calc.parts.map(q=>{const F=asmRound(q.fr);return q.sp.key+JSON.stringify([F.o,F.x,F.z].map(v=>v.map(x=>Math.round(x*1e4)/1e4||0)));}).sort()),'1b : chaque pièce est exactement où le calcul la met');
    const cat=d=>{const k={};d.occ.forEach(o=>{const x=asmComp(o.comp).doc.std.cat;k[x]=(k[x]||0)+1;});return k;};
    A(cat(D[0]).vitre===1&&cat(D[0]).rexHinge===2&&cat(D[0]).rexLock===1&&cat(D[1]).rexHandle===1&&!cat(D[1]).rexLock&&!cat(D[2]).vitre,'1c : charnières, serrure, poignée et vitre dans la bonne porte',D.map(cat));
    A(tete(D[0]).ks.join()===tete(D[1]).ks.join()&&tete(D[0]).k!==tete(D[1]).k&&Object.keys(c.doc.bati.vk).length===2,'1d : deux vantaux réglés ensemble ; deux vitres fixes reconnues',[tete(D[0]).ks,c.doc.bati.vk]);
    // réglages propres
    const rf=id=>batRef(id),oc=(d)=>c.occ.find(o=>asmComp(o.comp)===d),L0=batRows(batTreeList(c.id)).prof.length;
    const idD=D.map(d=>oc(d).id),vt=()=>asmInstances(c.id).map(i=>asmComp(i.comp)).filter(batEstVitre).map(x=>x.doc.std.st.mat+x.doc.std.st.ep).sort().join();
    const R0=rf(idD[0]);A(R0&&R0.c===c&&R0.owner===ow&&!R0.tr&&rf(c.occ[0].id)===null,'2 : une porte retrouve son bâti ; un profilé du cadre n’a pas d’options');
    batChange(R0,q=>R0.ks.forEach(k=>Object.assign(batOptCible(q,k),{vmat:'fume',vep:'8',poig:'p195'})));
    A(vt()==='fume8,fume8,pmma5,pmma5','2b : matière et épaisseur changées pour ces deux portes seulement',vt());
    D=portes(c);A(D.map(d=>oc(d).id).join()===idD.join(),'2c : les portes gardent leur place dans l’arbre');
    const hd=d=>asmComp(d.occ.find(o=>asmComp(o.comp).doc.std.cat==='rexHandle').comp).doc.std.st.type;A(hd(D[0])==='p195'&&hd(D[2])==='p133','2d : poignée propre à la porte',[hd(D[0]),hd(D[2])]);
    const fx=Object.keys(c.doc.bati.vk)[0],R1=rf(fx);A(R1&&R1.vitre&&!R1.porte,'3 : vitre fixe reconnue');
    batChange(R1,q=>Object.assign(batOptCible(q,R1.ks[0]),{vmat:'pc'}));A(vt()==='fume8,fume8,pc5,pmma5','3b : une seule vitre fixe changée',vt());
    const sv=JSON.parse(JSON.stringify(c.doc)),rl=batNorm(sv.bati);A(rl.p.baies[0].o.vmat==='fume'&&rl.p.baies.map(b=>b.id).join()==='1,2,3,4'&&Object.keys(rl.vk).length===2&&JSON.stringify(batPorteNorm(JSON.parse(JSON.stringify(D[0].doc.porte))))===JSON.stringify(D[0].doc.porte),'4 : enregistré et relu');
    batChange(R1,q=>batOptTout(q,{vmat:'pmma'}));A(vt()==='pmma5,pmma5,pmma8,pmma8'&&hd(portes(c)[0])==='p195','5 : « tout le bâti » : la matière partout, la poignée propre à la porte reste',vt());
    // suppression : l'ouverture redevient libre
    batSupprimer(oc(portes(c)[2]).id);A(portes(c).length===2&&c.doc.bati.p.baies.length===3&&batApply(ow,c.doc.bati.p,c.id)&&portes(c).length===2,'6 : porte retirée : elle ne revient pas');
    const gl=portes(c)[0].occ.find(o=>batEstVitre(asmComp(o.comp))).id;batSupprimer(gl);A(vt()==='pmma5,pmma5'&&portes(c).length===2,'6b : vitre d’une porte retirée : la porte reste, sans vitre, comme l’autre vantail',vt());
    asmUndo();A(vt()==='pmma5,pmma5,pmma8,pmma8','6c : Ctrl+Z la remet',vt());
    // pièce ajoutée à la main dans une porte, porte renommée
    {const c2=asmComp(c.id),d=portes(c2)[1],mine=stdAddOcc(stdSpec('rexNut',{}),d.id).occ.id;d.name=d.doc.name='Porte de droite';batApply(asmRoot(),c2.doc.bati.p,c2.id);const e=portes(asmComp(c.id))[1];A(e.occ.some(o=>o.id===mine)&&e.name==='Porte de droite','7 : pièce ajoutée dans une porte et nom choisi : gardés');}
    // droite « Charnière » de l'esquisse 3D
    ow=neuf(raw.concat([[[30,0,150],[30,0,850],'h'],[[1370,0,150],[1370,0,850],'h']]));r=batApply(ow,Object.assign({},P,{vport:true}),null);let b=r.comp;D=portes(b);
    const id=b.occ.find(o=>asmComp(o.comp)===D[0]).id,R2=batRef(id);A(R2&&R2.tr&&R2.ks.length===2,'8 : portes de l’esquisse 3D : les deux vantaux réglés ensemble',R2&&R2.ks);
    batChange(R2,q=>R2.ks.forEach(k=>Object.assign(batOptCible(q,k),{vmat:'fume',ferm:'bat'})));
    const V=asmInstances(b.id).map(i=>asmComp(i.comp)).filter(batEstVitre);A(V.length===2&&V.every(x=>x.doc.std.st.mat==='fume')&&r.calc.mem.length&&batCalc(batSegs(ow,b.doc.bati.p),b.doc.bati.p).warns.some(w=>/2 mm entre les deux vantaux/.test(w.txt)),'8b : matière et serrure propres : l’écartement suit',V.map(x=>x.doc.std.st));
    const n0=portes(b).length;batSupprimer(id);A(portes(b).length===n0,'8c : porte tracée : c’est l’esquisse qui la retire');
    {const n=()=>asmInstances(b.id).filter(i=>batEstVitre(asmComp(i.comp))).length;batChange(R2,q=>batOptVitre(q,R2.ks,false,false));const x=n();batChange(R2,q=>batOptVitre(q,R2.ks,true,false));const y=n();batChange(R2,q=>batOptVitre(q,R2.ks,false,true));const z=n();
     const q=batOptVitre(batP({baies:[{c:[.5,0,.5],n:AV,type:'g'},{c:[.5,1,.5],n:[0,1,0],type:'d'},{c:[0,.5,.5],n:[-1,0,0],type:'fixe'}]}),['b2'],true,false).baies.map(w=>w.vit).join();
     A(x===0&&y===2&&z===0&&q==='false,true,true','10 : vitre ajoutée ou enlevée dans une porte, ou dans toutes',[x,y,z,q]);}
    {const bk=o=>{const c=batCalc(raw,Object.assign({},P,{baies:[face(raw,AV,{type:'g',vit:true},P)]},o)),B=c.parts.filter(q=>q.k==='brk');return [c.parts.filter(q=>q.k==='brk'&&q.no&&q.g.int).length,B.filter(q=>q.no&&!q.g.int).length,B.filter(q=>!q.no&&!q.g.int).length>0,c.warns.filter(w=>/sans équerre/.test(w.txt)).length,c.parts.find(q=>q.k==='vitre').sp.vit.coins.flat().length];};
     const a=bk({}),e=bk({peq:'une'}),n=bk({peq:'non'}),z=bk({eq:'non'});
     A(a[0]>=4&&!a[1]&&a[2]&&!a[3]&&!e[0]&&e[1]===4&&!n[0]&&!n[1]&&!n[3]&&z[0]>=4&&!z[2],'11 : équerres de porte cachées d’office, extérieures ou sans au choix, à part du bâti',[a,e,n,z]);
     A(batP({serie:'XF-30'}).peq==='une'&&batP({serie:'XC-44'}).peq==='int'&&batP({serie:'6-20'}).peq==='int','11b : trame sans équerre intérieure : extérieure');
     batChange(R2,q=>Object.assign(batOptCible(q,R2.ks[0]),{peq:'une'}));const T=portes(b).map(d=>d.occ.filter(o=>asmComp(o.comp).doc.std.cat==='rexBrk').length);A(T[0]===4&&T[1]===0,'11c : une seule porte changée',T);}
    {const q=batAvec(batP({serie:'10-45',poig:'p133'}),{poig:'n’existe pas',vmat:'pc',ecart:'3,5'});A(q.poig==='p133'&&q.vmat==='pc'&&q.ecart===3.5,'9 : choix impossible : celui du bâti reprend',[q.poig,q.vmat,q.ecart]);}
    return out;
  `;
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log('=== V1.17.0 : options par porte ===');
  (o.log||[]).forEach(m=>console.log('  ✓ '+m));
  if(o.fails&&o.fails.length){o.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
