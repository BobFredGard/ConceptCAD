// V1.15.0 : portes du bâti, depuis la droite « Charnière » de l'esquisse 3D (src/48-composants-rexroth-bati-portes.js).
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
    const out={fails:[],log:[]};const A=(c,m,d)=>{if(!c)out.fails.push(m+(d!==undefined?' — '+JSON.stringify(d).slice(0,700):''));else out.log.push(m);};
    const sans={eq:'non',pieds:false,src:'sk'},z=v=>[0,0,v];
    // cadre 1000 × 600 × 800 entre axes, traverses basses à 100
    const cadre=(L,H)=>{L=L||1000;H=H||800;const s=[],C=[[0,0],[L,0],[L,600],[0,600]];C.forEach(([x,y],i)=>{const n=C[(i+1)%4];s.push([[x,y,0],[x,y,H]],[[x,y,100],[n[0],n[1],100]],[[x,y,H],[n[0],n[1],H]]);});return s;};
    const rect=(x0,x1,z0,z1,y)=>{y=y||0;return [[[x0,y,z0],[x0,y,z1]],[[x0,y,z1],[x1,y,z1]],[[x1,y,z1],[x1,y,z0]],[[x1,y,z0],[x0,y,z0]]];};
    const H=(x,z0,z1,y)=>[[x,y||0,z0],[x,y||0,z1],'h'];
    const porte=(c,no)=>{const m=c.mem.filter(s=>s.porte===(no||1)),X=m.flatMap(s=>[s.a[0],s.b[0]]),Z=m.flatMap(s=>[s.a[2],s.b[2]]),Y=m.flatMap(s=>[s.a[1],s.b[1]]);
      return m.length?{n:m.length,x:[Math.min(...X),Math.max(...X)],z:[Math.min(...Z),Math.max(...Z)],y:[...new Set(Y.map(v=>+v.toFixed(3)))]}:null;};
    const nb=(c,k)=>c.parts.filter(q=>q.k===k).length,bad=c=>c.warns.filter(w=>w.lvl!=='ok').map(w=>w.txt),pr=(a,b)=>Math.abs(a-b)<1e-6;
    let c=batCalc(cadre().concat([H(30,150,750)]),sans),q=porte(c);
    A(q&&q.n===4&&pr(q.x[0],50)&&pr(q.x[1],950)&&pr(q.z[0],150)&&pr(q.z[1],750)&&q.y.join()==='0'&&!bad(c).length,'1 : droite seule, trame 45 : la porte remplit l’ouverture, 5 mm partout (montant de porte à 50 mm)',[q,c.warns]);
    let h=c.parts.filter(x=>x.k==='hinge');
    A(h.length===2&&h.every(x=>pr(x.fr.o[0],25)&&pr(x.fr.o[1],-22.5)&&x.fr.z[1]===-1&&x.fr.x[0]===1)&&/45\/45/.test(h[0].sp.name),'2 : deux charnières de 45, axe au milieu du jeu, sur la face extérieure',h.map(x=>x.fr));
    const G={'6-20':[10,10,5],'8-30':[15,15,5],'10-40':[20,20,5],'10-45':[22.5,22.5,5],'10-50':[25,25,5],'10-60':[30,30,5],'XC-44':[22,22,4],'XF-30':[15,15,4],'XD-22':[11,11,4]};
    const ko=[];Object.keys(G).forEach(k=>{const c=batCalc(cadre().concat([H(30,150,750)]),Object.assign({},sans,{serie:k})),q=porte(c),g=G[k];if(!q||Math.abs(q.x[0]-(g[0]+g[1]+g[2]))>1e-6||nb(c,'hinge')!==2||bad(c).length)ko.push([k,q,bad(c)]);});
    A(!ko.length,'3 : les neuf trames Rexroth et FlexLink : le montant de porte suit la charnière de la trame',ko);
    c=batCalc(cadre().concat([H(20,150,750)]),Object.assign({},sans,{serie:'6-20',charn:'inox'}));A(pr(porte(c).x[0],24.2),'3b : charnière inox de 20 : jeu de 4,2',porte(c));
    const ref=JSON.stringify(porte(batCalc(cadre().concat([H(30,150,750)]),sans)));
    A([24,60,90].every(x=>JSON.stringify(porte(batCalc(cadre().concat([H(x,150,750)]),sans)))===ref)&&JSON.stringify(porte(batCalc(cadre().concat([[[30,0,750],[30,0,150],'h']]),sans)))===ref,'4 : la droite n’a pas à être à la bonne distance, ni dans un sens donné');
    // contour tracé
    c=batCalc(cadre().concat(rect(60,940,160,740),[H(30,150,750)]),sans);A(JSON.stringify(porte(c))===ref,'5 : contour tracé à peu près : ajusté au cadre',porte(c));
    c=batCalc(cadre().concat(rect(60,940,160,740),[H(30,150,750)]),Object.assign({},sans,{cale:'dessin'}));q=porte(c);A(pr(q.x[0],50)&&q.x[1]===940&&q.z.join()==='160,740','5b : gardé comme dessiné, sauf côté charnière',q);
    c=batCalc(cadre().concat(rect(60,600,160,740),[H(30,150,750)]),sans);q=porte(c);A(pr(q.x[0],50)&&q.x[1]===600&&pr(q.z[1],750),'5c : porte voulue plus étroite : sa largeur est gardée',q);
    c=batCalc(cadre().concat(rect(60,940,160,740),[[[60,0,450],[940,0,450]]],[H(30,150,750)]),sans);A(porte(c).n===5&&c.mem.filter(s=>s.porte).some(s=>s.L===855&&pr(s.a[2],450)),'5d : traverse au milieu de la porte : elle suit',c.mem.filter(s=>s.porte).map(s=>s.L));
    c=batCalc(cadre().concat(rect(30,940,160,740).slice(1),[H(30,160,740)]),sans);A(JSON.stringify(porte(c))===ref,'5e : contour appuyé sur la droite : le montant de la porte est ajouté',porte(c));
    c=batCalc(cadre().concat(rect(60,940,160,740,-20),[H(30,150,750,-10)]),sans);A(JSON.stringify(porte(c))===ref,'5f : contour tracé un peu en avant : ramené à fleur du cadre',porte(c));
    // deux vantaux
    const DV=cadre(1400).concat([H(30,150,750),H(1370,150,750)]);
    c=batCalc(DV,Object.assign({},sans,{ferm:'comp'}));let a=porte(c,1),b=porte(c,2);
    A(a&&b&&pr(a.x[1],675)&&pr(b.x[0],725)&&pr(a.x[0],50)&&pr(b.x[1],1350)&&nb(c,'lock')===1&&nb(c,'hinge')===4&&!bad(c).length,'6 : deux vantaux : 5 mm entre eux avec la serrure Compact, une seule serrure',[a,b,c.warns]);
    const lk=c.parts.find(x=>x.k==='lock');A(pr(lk.fr.o[0],700)&&lk.fr.x[0]===-1&&lk.fr.z[1]===-1,'6b : serrure au milieu du jeu, corps sur le premier vantail',lk.fr);
    c=batCalc(DV,Object.assign({},sans,{ferm:'bat'}));a=porte(c,1);b=porte(c,2);A(pr(b.x[0]-a.x[1]-45,2)&&nb(c,'lock')===1,'6c : serrure de porte battante : l’écartement passe à 2 mm',[a,b]);
    c=batCalc(DV,Object.assign({},sans,{ecart:'12,5'}));a=porte(c,1);b=porte(c,2);A(pr(b.x[0]-a.x[1]-45,12.5),'6d : écartement donné à la main',[a,b]);
    c=batCalc(DV,Object.assign({},sans,{ecart:12,ferm:'comp'}));A(!nb(c,'lock')&&/fermeture non posée/.test(bad(c).join()),'6e : écartement trop grand pour la serrure : elle n’est pas posée, et c’est dit',bad(c));
    c=batCalc(cadre(1400).concat(rect(60,500,160,740),rect(540,1340,160,740),[H(30,150,750),H(1370,150,750)]),sans);a=porte(c,1);b=porte(c,2);A(pr(a.x[1],495)&&pr(b.x[0],545),'6f : vantaux inégaux : la coupure reste où elle est tracée',[a,b]);
    c=batCalc(cadre(1400).concat(rect(60,500,160,740),[H(30,150,750),H(1370,150,750)]),sans);a=porte(c,1);b=porte(c,2);A(a.x[1]===500&&pr(b.x[0],550),'6g : un seul contour tracé : l’autre vantail prend le reste',[a,b]);
    // côtés, orientations
    c=batCalc(cadre().concat([H(970,150,750)]),sans);h=c.parts.find(x=>x.k==='hinge');A(JSON.stringify(porte(c))===ref&&h.fr.x[0]===-1&&pr(h.fr.o[0],975)&&h.fr.z[1]===-1,'7 : charnière à droite',h.fr);
    c=batCalc(cadre().concat([H(30,150,750,600)]),sans);h=c.parts.find(x=>x.k==='hinge');A(h.fr.z[1]===1&&pr(h.fr.o[1],622.5),'7b : porte arrière : charnières dehors',h.fr);
    c=batCalc(cadre().concat([H(30,150,750)]),Object.assign({},sans,{cote:'in'}));h=c.parts.find(x=>x.k==='hinge');A(h.fr.z[1]===1&&pr(h.fr.o[1],22.5),'7c : à l’intérieur',h.fr);
    c=batCalc(cadre().concat([[[100,30,800],[900,30,800],'h']]),sans);q=c.mem.filter(s=>s.porte);h=c.parts.find(x=>x.k==='hinge');A(q.length===4&&q.every(s=>pr(s.a[2],800))&&h.fr.z[2]===1&&!bad(c).length,'7d : capot sur le dessus, charnière couchée',[q.length,h&&h.fr,bad(c)]);
    c=batCalc(cadre().concat([H(30,150,750),H(30,150,750,600)]),sans);A(porte(c,1)&&porte(c,2)&&nb(c,'hinge')===4,'7e : une porte devant et une derrière');
    c=batCalc([[z(0),z(800)]].concat([[500,0],[1000,0]].map(([x])=>[[x,0,0],[x,0,800]]),[[z(100),[1000,0,100]],[z(800),[1000,0,800]]],[H(470,150,750),H(530,150,750)]),sans);a=porte(c,1);b=porte(c,2);A(a&&b&&pr(a.x[1],450)&&pr(a.x[0],50)&&pr(b.x[0],550)&&pr(b.x[1],950),'7f : deux portes sur le même montant, dos à dos',[a,b]);
    c=batCalc(cadre(1000,2200).concat([H(30,150,2150)]),sans);A(nb(c,'hinge')===3,'8 : trois charnières au-delà de 1850 mm');
    c=batCalc(cadre().concat([H(30,150,750)]),Object.assign({},sans,{montant:'45x90L'}));h=c.parts.find(x=>x.k==='hinge');q=porte(c);A(pr(q.y[0],-22.5)&&pr(h.fr.o[1],-45),'9 : montants 45×90 : la porte est à fleur de la face avant',[q,h.fr]);
    c=batCalc(cadre().concat([H(30,150,750)]),Object.assign({},sans,{ferm:'bille',poig:'p133'}));A(nb(c,'lock')===1&&nb(c,'handle')===1&&pr(c.parts.find(x=>x.k==='handle').fr.o[0],953)&&!bad(c).length,'10 : loqueteau et poignée, sur le montant de fermeture',[bad(c),c.parts.filter(x=>x.no).map(x=>[x.k,x.fr.o])]);
    // messages clairs
    const M=(s,re,m)=>{const c=batCalc(s,sans);A(!c.mem.some(x=>x.porte)&&re.test(bad(c).join()),m,bad(c));};
    M(cadre().concat([H(0,150,750)]),/posée sur le montant/,'11 : droite sur le montant : dit');
    M(cadre().concat([H(500,150,750)]),/aucun profilé parallèle/,'11b : droite trop loin : dit');
    M([[z(0),z(800)],[z(800),[0,0,900]],H(30,100,700)],/pas de montant en face/,'11c : rien en face et pas de contour : dit');
    M([H(30,100,700)],/aucun profilé parallèle/,'11d : une droite toute seule : pas d’erreur');
    A(JSON.stringify(batCalc(cadre(),sans).parts.map(x=>x.fr))===JSON.stringify(batCalc(cadre(),Object.assign({},sans,{ferm:'comp',poig:'p133'})).parts.map(x=>x.fr)),'12 : sans droite « Charnière » : le bâti ne change pas');
    // esquisse 3D : droite gardée dans le fichier, comptée dans l'empreinte
    {const s=e3New({});cadre().forEach(l=>e3AddLine(s,l[0],l[1]));const g0=batSkSig(s),l=e3AddLine(s,[30,0,150],[30,0,750],'h');
     A(l.hinge&&!l.aux&&e3Norm(JSON.parse(JSON.stringify([s])))[0].lines.filter(x=>x.hinge).length===1&&batSkSig(s)!==g0&&e3Segs(s).filter(x=>x[2]==='h').length===1,'13 : droite enregistrée, relue, et le bâti la voit changer');}
    const t=batRows(batCalc(cadre().concat([H(30,150,750)]),Object.assign({},sans,{ferm:'comp'})).parts);A(t.acc.some(r=>/Charnière/.test(r.name)&&r.qty===2&&/544 531/.test(r.ref))&&t.acc.some(r=>/Compact/.test(r.name)&&r.qty===1),'14 : liste de coupe : charnières et serrure avec leurs références',t.acc);
    // noyau réel : rien ne se chevauche
    const CAS={'porte 45, équerres, serrure Compact, poignée':[cadre(700,900).concat([H(30,150,850)]),{ferm:'comp',poig:'p133',bas:100}],'deux vantaux 45, porte battante':[cadre(1200,900).concat([H(30,150,850),H(1170,150,850)]),{ferm:'bat',poig:'p195'}],
      'trame 20':[cadre(400,600).concat([H(15,120,580)]),{serie:'6-20',ferm:'bille',poig:'p6'}],'trame 30':[cadre(600,700).concat([H(20,120,650)]),{serie:'8-30',ferm:'multi'}],'trame 60':[cadre(700,900).concat([H(40,150,850)]),{serie:'10-60'}],
      'FlexLink XC':[cadre(700,900).concat([H(30,150,850)]),{serie:'XC-44',poig:'XDEH 160'}],'FlexLink XF':[cadre(600,700).concat([H(20,150,650)]),{serie:'XF-30'}],'FlexLink XD':[cadre(500,700).concat([H(15,150,650)]),{serie:'XD-22'}]};
    const kb=[];let pcs=0;
    for(const k in CAS){
      docResetEmpty();asm=null;asmEnsure();const ow=asmComp(asm.root),s=e3New(ow.doc);CAS[k][0].forEach(l=>e3AddLine(s,l[0],l[1],l[2]));ow.doc.esq3d=[s];
      const r=batApply(ow,Object.assign({src:'sk'},CAS[k][1]),null),I=asmInspectRun();pcs+=I.items.length;
      if(I.items.length!==r.calc.parts.length)kb.push(k+' : '+I.items.length+' solides pour '+r.calc.parts.length);
      const fx=/^(XF|XD)/.test(r.calc.p.serie);bad(r.calc).filter(w=>!(fx&&/^2 jonction/.test(w))).forEach(w=>kb.push(k+' : '+w));
      I.inter.filter(x=>!/Pied/.test(x.a+x.b)&&x.v>0.5).slice(0,4).forEach(x=>kb.push(k+' : '+x.a.split(' › ').pop()+' / '+x.b.split(' › ').pop()+' '+x.v.toFixed(2)));
    }
    A(!kb.length,'15 : noyau : '+Object.keys(CAS).length+' bâtis avec portes, '+pcs+' pièces, aucune interférence',kb);
    return out;
  `;
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log('=== V1.15.0 : portes du bâti ===');
  (o.log||[]).forEach(m=>console.log('  ✓ '+m));
  if(o.fails&&o.fails.length){o.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
