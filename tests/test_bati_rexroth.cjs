// V1.9.0 : bâti en profilés (48-composants-rexroth-bati.js) : des lignes aux pièces coupées. Modèle :
// longueurs de coupe, priorités aux angles, croisements, coupes d'onglet, équerres, pieds, liste.
// Puis noyau OCCT réel : chaque bâti est inspecté (interférences exactes), encombrement hors tout tenu.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};confirm=function(){return true;};',ctx);
  const R=String.raw`
    const out={fails:[],log:[]};const A=(c,m,d)=>{if(!c)out.fails.push(m+(d!==undefined?' — '+JSON.stringify(d).slice(0,500):''));else out.log.push(m);};
    const sans={fix:'biais',eq:'non',pieds:false,caps:'non'};
    const Ls=c=>c.parts.filter(q=>q.k==='prof').map(q=>q.sp.prf.L).sort((a,b)=>a-b).join(' ');
    const box=o=>{const p=batP(o);return batCalc(batBoxSegs(p),p);};
    const nb=(c,k)=>c.parts.filter(q=>q.k===k).length;
    const ext=c=>{const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];c.mem.forEach(s=>[0,1,2].forEach(i=>{const r=s.box.ax.reduce((t,a,j)=>t+Math.abs(a[i])*s.box.h[j],0);lo[i]=Math.min(lo[i],s.box.c[i]-r);hi[i]=Math.max(hi[i],s.box.c[i]+r);}));return lo.concat(hi).map(v=>+v.toFixed(3)).join(' ');};
    // ── 1. cadre 1000 × 600 × 800 en 45 : valeurs calculées à la main
    let c=box(Object.assign({L:1000,P:600,H:800,bas:100},sans));
    A(Ls(c)==='510 510 510 510 800 800 800 800 910 910 910 910','1 : montants filants : 4 × 800, 4 × 910 (1000 − 2 × 45), 4 × 510 (600 − 2 × 45)',Ls(c));
    A(ext(c)==='0 0 0 1000 600 800','1b : hors tout exact',ext(c));
    c=box(Object.assign({L:1000,P:600,H:800,bas:0,mode:'traverses'},sans));
    A(Ls(c)==='510 510 510 510 710 710 710 710 1000 1000 1000 1000'&&ext(c)==='0 0 0 1000 600 800','2 : traverses filantes : 4 × 1000, 4 × 510, montants 710 (800 − 2 × 45), même hors tout',[Ls(c),ext(c)]);
    // ── traverse de chant 45x90 : le montant va jusqu'au-dessus
    c=box(Object.assign({traverse:'45x90L',bas:0},sans));
    A(ext(c)==='0 0 0 1000 600 800'&&c.mem.filter(s=>s.role==='montant').every(s=>s.L===800),'3 : traverses 45x90 sur chant : hors tout tenu, montants 800',[Ls(c),ext(c)]);
    // ── 4. montants intermédiaires : la traverse basse est coupée, la haute passe
    c=box(Object.assign({inter:1,bas:100},sans));
    A(Ls(c)==='432.5 432.5 432.5 432.5 510 510 510 510 755 755 800 800 800 800 910 910','4 : montant intermédiaire jusqu’au sol : il coupe la traverse basse et s’arrête sous la haute',Ls(c));
    // ── 5. lignes en double, superposées, croisées
    const H=(a,b,c,d,z)=>[[a,b,z||0],[c,d,z||0]];
    c=batCalc([H(0,0,1000,0),H(1000,0,0,0),H(200,0,600,0)],sans);A(Ls(c)==='1000'&&c.warns.length===1&&c.warns[0].lvl==='ok','5 : lignes en double ou superposées : un seul profilé',Ls(c));
    c=batCalc([H(-500,0,500,0),H(0,-400,0,400)],sans);A(Ls(c)==='377.5 377.5 1000','6 : croix : la plus longue passe, l’autre est coupée en deux',Ls(c));
    c=batCalc([H(0,0,500,0),H(500,0,900,0)],sans);A(Ls(c)==='400 500'&&c.warns.some(w=>/bout à bout/.test(w.txt)),'7 : deux lignes bout à bout : deux profilés, prévenu',Ls(c));
    c=batCalc([H(0,0,500,0),H(0,20,500,20)],sans);A(c.mem.every(s=>s.bad)&&c.warns.some(w=>/chevauchement/.test(w.txt)),'8 : lignes trop proches : signalées');
    c=batCalc([H(0,0,500,0),H(0,0,0.5,0)],sans);A(Ls(c)==='500','9 : trait minuscule ignoré',Ls(c));
    // ── 10. renfort à 45° entre montant et traverse : coupes d'onglet, longueur de pointe à pointe
    const BR=[[[0,0,0],[0,0,1000]],[[0,0,500],[800,0,500]],[[0,0,200],[300,0,500]]];
    c=batCalc(BR,sans);const b=c.mem.find(s=>s.role==='renfort');
    const att=300*Math.SQRT2-2*22.5*Math.SQRT2+45; // axe entre les faces, plus une demi-section de pointe à chaque bout
    A(b&&Math.abs(b.L-att)<0.02&&Math.abs(b.end[0].a)===45&&Math.abs(b.end[1].a)===45&&!c.warns.length,'10 : renfort : 45° / 45°, '+(b&&b.L)+' mm de pointe à pointe',[b&&b.L,att,c.warns]);
    // ── 10b. raccords articulés : coupe d'équerre, axes à 36,5 mm des faces, angle de la ligne
    c=batCalc(BR,Object.assign({},sans,{fix:'art'}));const ba=c.mem.find(s=>s.role==='renfort'),at2=300*Math.SQRT2-2*((22.5+36.5)*Math.SQRT2+36.5),ar=c.parts.filter(q=>q.k==='art');
    A(ba&&Math.abs(ba.L-at2)<0.02&&!ba.end[0].a&&ar.length===2&&ar.every(q=>q.sp.art.a===45)&&!c.warns.length,'10b : deux raccords à 45°, renfort coupé d’équerre à '+(ba&&ba.L),[at2,ar.length,c.warns]);
    const ep=V3=>{const P=asmV.add(V3.fr.o,asmV.mul(V3.fr.z,36.5));return Math.abs(P[2]-200-P[0]*1)<1e-6&&Math.abs(P[1])<1e-6;};
    A(ar.every(ep),'10c : les axes tombent sur la ligne tracée');
    c=batCalc([BR[0],BR[1],[[0,0,500-300*Math.tan(50*Math.PI/180)],[300,0,500]]],Object.assign({},sans,{fix:'ver'}));
    A(c.parts.filter(q=>q.k==='art'&&/verrouillable/.test(q.sp.name)).length===2,'10d : verrouillable à 40° et 50° : dans la denture',c.warns);
    c=batCalc([BR[0],BR[1],[[0,0,500-300*Math.tan(52*Math.PI/180)],[300,0,500]]],Object.assign({},sans,{fix:'ver'}));
    A(c.parts.filter(q=>q.k==='art').every(q=>!/verrouillable/.test(q.sp.name))&&c.warns.some(w=>/denture/.test(w.txt)),'10e : hors denture : raccord simple, prévenu',c.warns);
    c=batCalc(BR,Object.assign({},sans,{fix:'art',serie:'10-50'}));A(c.p.fix==='biais'&&!c.parts.some(q=>q.k==='art'),'10f : trame 50 : pas de raccord au catalogue, coupe en biais');
    A(batNorm({p:{L:900}}).p.fix==='biais','10g : un bâti enregistré en V1.9.0 garde ses coupes en biais');
    // ── 11. équerres, pieds, caches
    c=box({bas:100});
    A(nb(c,'brk')===16&&nb(c,'foot')===4,'11 : une équerre par jonction (8 traverses × 2 bouts), 4 pieds',[nb(c,'brk'),nb(c,'foot'),c.warns]);
    c=box({bas:100,eq:'deux'});A(nb(c,'brk')===24,'12 : deux équerres : dessus et dessous en bas, dessous seulement en haut (rien au-dessus)',[nb(c,'brk')]);
    c=box({bas:100,caps:'noir'});A(nb(c,'cap')===4,'13 : caches en haut des montants (les pieds occupent le bas)',nb(c,'cap'));
    c=box({montant:'45x45L 0N'});A(nb(c,'brk')===0&&c.warns.some(w=>/sans équerre/.test(w.txt)),'14 : pas d’équerre sur une face sans rainure, prévenu');
    let er='';try{box({L:60,P:60,H:60});}catch(e){er=e.message;}A(/trop petit/.test(er),'15 : cadre impossible : refusé clairement',er);
    // ── 16. liste de coupe
    c=box({L:1000,P:600,H:800,bas:100,caps:'gris'});const Rw=batRows(c.parts);
    A(Rw.prof.map(r=>r.L+'x'+r.qty).join(' ')==='910x4 800x4 510x4'&&Math.abs(Rw.m-8.88)<1e-9&&Math.abs(Rw.kg-8.88*1.6)<1e-9&&Rw.notes.length===1&&/M12.*4 montant/.test(Rw.notes[0]),'16 : liste : 4 × 910, 4 × 800, 4 × 510 = 8,88 m, taraudages des pieds',Rw);
    const csv=batCsv(Rw);A(csv.charCodeAt(0)===0xfeff&&/Profilé 45x45L;3 842 992 425 \/ 910;910;d’équerre;4;3,64;/.test(csv)&&csv.split('\r\n').length===1+3+1+Rw.acc.length+1+1,'17 : tableur : virgules, références, accents',csv);
    // ── 18. pose, mise à jour, annulation, enregistrement
    docResetEmpty();asm=null;asmEnsure();
    const root=asmComp(asm.root);
    let r=batApply(root,{bas:100},null);const B=r.comp,n0=B.occ.length;
    A(n0===12+16+4&&doc.sketches.length===4&&new Set(B.occ.map(o=>o.comp)).size===5&&B.occ.every(o=>o.fixed),'18 : posé : 32 pièces, 5 modèles, 4 esquisses de squelette',[n0,doc.sketches.length]);
    const ids=B.occ.map(o=>o.id),sid=doc.sketches.map(s=>s.id).join();
    const own=asmNewOccObj(stdAddOcc(stdSpec('rexNut',{}),B.id).occ.comp,'à moi');B.occ.push(own);const extra=B.occ.length-n0;
    r=batApply(root,{bas:100,L:1200},B.id);
    A(r.comp===B&&B.occ.length===n0+extra&&B.occ.indexOf(own)>=0&&doc.sketches.map(s=>s.id).join()===sid&&B.occ.filter(o=>ids.indexOf(o.id)>=0).length===n0-4,'19 : mise à jour : pièces ajoutées à la main gardées, pièces inchangées reprises',[B.occ.length,n0,extra]);
    A(batRows(batTreeList(B.id)).prof.some(q=>q.L===1110&&q.qty===4)&&batRows(batTreeList(B.id)).acc.some(q=>/marteau/.test(q.name)),'20 : la liste lit ce qui est posé, ajouts compris');
    asmUndo();
    A(B.occ.length===n0+extra&&batRows(batTreeList(B.id)).prof.some(q=>q.L===910)&&B.doc.bati.p.L===1000&&Math.max(...batSkSegs(doc.sketches[0]).flat().map(q=>q[0]))===977.5,'21 : Ctrl+Z : pièces, réglages et esquisses d’avant');
    const J=JSON.parse(JSON.stringify(asmSerial())),T=asmTreeFromSerial(J,doc),Bt=T.comps.find(x=>x.id===B.id);
    A(Bt.doc.bati&&Bt.doc.bati.p.bas===100&&Bt.doc.bati.occ.length===n0,'22 : enregistré et relu avec ses réglages');
    // les lignes dessinées donnent le même bâti que le cadre
    const p2=Object.assign({},B.doc.bati.p,{src:'sk'}),c1=batCalc(batSegs(root,p2),p2);
    A(Ls(c1)===Ls(box({bas:100}))&&c1.parts.length===n0,'23 : « Lignes de mes esquisses » sur ce squelette : même bâti',Ls(c1));
    // une esquisse ajoutée après coup compte d'office ; décochée, elle ne compte plus
    const sn=stdSketch(doc,'Renforts','XZ',-22.5);[[22.5,450,350,777.5],[977.5,450,650,777.5]].forEach(q=>sn.entities.push({id:skNewEid(sn),t:'line',p1:addPoint(sn,q[0],q[1]),p2:addPoint(sn,q[2],q[3])}));
    sn.entities.push({id:skNewEid(sn),t:'line',construction:true,p1:addPoint(sn,0,0),p2:addPoint(sn,300,300)});
    r=batApply(root,p2,B.id);const p3=Object.assign({},p2,{non:[sn.id]});
    A(r.calc.mem.filter(s=>s.role==='renfort').length===2&&batCalc(batSegs(root,batP(p3)),p3).mem.length===12,'23b : esquisse ajoutée après coup : ses 2 renforts sont posés (trait de construction ignoré), décochée elle ne compte plus',Ls(r.calc));
    // ── V1.13.1 : le bâti suit l'esquisse 3D dont il est fait
    {
      docResetEmpty();asm=null;asmEnsure();const ow=asmComp(asm.root),cadre=(o,y)=>{const s=e3New(ow.doc);[[[0,y,0],[0,y,800]],[[1000,y,0],[1000,y,800]],[[0,y,800],[1000,y,800]]].forEach(l=>e3AddLine(s,l[0],l[1]));ow.doc.esq3d=e3List(ow.doc).concat([s]);return s;};
      const s1=cadre(ow,0),b1=batApply(ow,{src:'sk'},null).comp,long=c=>batRows(batTreeList(c.id)).prof.map(q=>q.L+'x'+q.qty).sort().join(' '),L0=long(b1),u=()=>asmUndoStack.length;
      const bouge=(s,x)=>Object.keys(s.pts).forEach(k=>{if(s.pts[k][0]>1)s.pts[k][0]=x;});
      let n=u();A(Object.keys(b1.doc.bati.sk).join()===s1.id&&batSuivre(ow,s1.id,true,false)===''&&u()===n,'23c : esquisse refermée sans changement : rien n’est refait');
      const s2=cadre(ow,700);A(batSuivre(ow,s2.id,true,true)===''&&long(b1)===L0,'23d : une esquisse neuve n’entre pas toute seule dans un bâti existant');
      bouge(s1,1200);n=u();const t=batSuivre(ow,s1.id,true,false);
      A(/suit l’esquisse : 3 profilés/.test(t)&&u()===n+1&&long(b1)!==L0&&b1.doc.bati.p.non.length===0,'23e : ligne allongée : le bâti suit, sans l’autre esquisse, en une étape',[t,L0,long(b1)]);
      asmUndo();A(long(b1)===L0&&e3Get(s1.id,ow.doc).lines.length===3&&Object.values(e3Get(s1.id,ow.doc).pts).some(P=>P[0]===1200),'23f : Ctrl+Z : bâti d’avant, esquisse gardée',long(b1));
      const sv=batNorm(JSON.parse(JSON.stringify(b1.doc.bati)));A(sv.sk&&sv.sk[s1.id]===b1.doc.bati.sk[s1.id]&&!('sk' in batNorm({p:{}})),'23g : lien enregistré et relu ; fichier d’avant inchangé');
      const old=b1.doc.bati.sk;delete b1.doc.bati.sk;b1.doc.bati.p.non=[s2.id];
      A(batSuivre(ow,s1.id,false,false)===''&&/3 profilés/.test(batSuivre(ow,s1.id,true,false))&&b1.doc.bati.sk[s1.id]!==old[s1.id],'23h : bâti d’avant V1.13.1 : il suit dès que l’esquisse change');
    }
    // ── 24. noyau réel : aucune interférence (hors filetage des pieds dans l'alésage)
    const CAS={
      'montants filants, équerres':[null,{L:500,P:400,H:500,bas:100}],
      'traverses filantes, deux équerres':[null,{L:500,P:400,H:500,bas:0,mode:'traverses',eq:'deux'}],
      'étage et montant intermédiaires':[null,{L:700,P:400,H:700,bas:120,etages:1,inter:1,caps:'gris'}],
      'équerres intérieures 10':[null,{L:500,P:400,H:500,bas:100,eq:'int'}],
      'équerres intérieures 8':[null,{L:500,P:400,H:500,bas:100,eq:'int',serie:'8-30'}],
      'équerres intérieures 6':[null,{L:300,P:300,H:300,bas:60,eq:'int',serie:'6-20'}],
      'rainure 6':[null,{L:300,P:300,H:300,bas:60,serie:'6-20'}],
      'traverses 45x90, montants 90x90':[null,{L:700,P:600,H:700,bas:150,montant:'90x90L',traverse:'45x90L'}],
      'trame 60':[null,{L:500,P:400,H:500,bas:100,serie:'10-60'}],
      'renfort en biais à 45°':[BR,{fix:'biais'}],
      'raccords articulés 45':[BR,{}],
      'raccords articulés verrouillables 45':[BR,{fix:'ver'}],
      'raccords articulés 20':[BR,{serie:'6-20'}],
      'raccords articulés 30':[BR,{serie:'8-30'}],
      'raccords articulés 40':[BR,{serie:'10-40'}],
      'raccords articulés 60':[[[[0,0,0],[0,0,1000]],[[0,0,700],[900,0,700]],[[0,0,200],[500,0,700]]],{serie:'10-60'}],
      'renforts en biais dans un cadre':[batBoxSegs(batP({L:1000,P:600,H:800,bas:100})).concat([[[22.5,22.5,450],[350,22.5,777.5]],[[977.5,22.5,450],[650,22.5,777.5]]]),{fix:'biais'}],
      'renforts articulés dans un cadre':[batBoxSegs(batP({L:1000,P:600,H:800,bas:100})).concat([[[22.5,22.5,450],[350,22.5,777.5]],[[977.5,22.5,450],[650,22.5,777.5]]]),{}],
      'renfort à 30° et horizontal':[[[[0,0,0],[0,0,600]],[[0,0,500],[800,0,500]],[[800,0,500],[800,600,500]],[[0,0,500-400/Math.sqrt(3)],[400,0,500]],[[500,0,500],[800,300,500]]],{pieds:false}]
    };
    const kb=[];let pcs=0;
    for(const k in CAS){
      docResetEmpty();asm=null;asmEnsure();const ow=asmComp(asm.root),[segs,o]=CAS[k];
      if(segs){segs.forEach((g,i)=>{const s=stdSketch(doc,'L'+i,Math.abs(g[0][1]-g[1][1])>1e-6?'XY':'XZ',Math.abs(g[0][1]-g[1][1])>1e-6?g[0][2]:-g[0][1]);const f=q=>s.plane==='XY'?[q[0],q[1]]:[q[0],q[2]];
        s.entities.push({id:skNewEid(s),t:'line',p1:addPoint(s,...f(g[0])),p2:addPoint(s,...f(g[1]))});});o.src='sk';}
      const q=batApply(ow,o,null);if(!q){kb.push(k+' : rien posé');continue;}
      const I=asmInspectRun();pcs+=I.items.length;
      if(I.items.length!==q.calc.parts.length)kb.push(k+' : '+I.items.length+' solides pour '+q.calc.parts.length+' pièces');
      I.inter.filter(x=>!/Pied/.test(x.a+x.b)&&x.v>0.01).slice(0,3).forEach(x=>kb.push(k+' : '+x.a.split(' › ').pop()+' / '+x.b.split(' › ').pop()+' '+x.v.toFixed(2)));
      out.log.push('   · '+k+' : '+q.calc.parts.length+' pièces'+(q.calc.warns.length?' ('+q.calc.warns.map(w=>w.txt.slice(0,40)).join(' ; ')+')':''));
      if(segs){const m=q.calc.mem.find(s=>s.role==='renfort'),it=I.items.find(x=>x.body===m.sp.name);
        const full=I.items.find(x=>x.body===q.calc.mem.find(s=>s.role==='montant').sp.name),sec=full.v/q.calc.mem.find(s=>s.role==='montant').L;
        if(Math.abs(it.v-sec*(m.z1-m.z0))/it.v>0.002)kb.push(k+' : volume du renfort '+it.v.toFixed(0)+' ≠ '+(sec*(m.z1-m.z0)).toFixed(0));}
    }
    A(!kb.length,'24 : noyau : '+Object.keys(CAS).length+' bâtis, '+pcs+' pièces, aucune interférence',kb);
    return out;
  `;
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log('=== V1.9.0 : bâti en profilés ===');
  (o.log||[]).forEach(m=>console.log('  ✓ '+m));
  if(o.fails&&o.fails.length){o.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1200));process.exit(1);});
