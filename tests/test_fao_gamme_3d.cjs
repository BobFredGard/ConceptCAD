// FAO — V1.5.7 : FRAISAGE AUTO (gamme 3D) (Fred, 04/12 : « une gamme pour l'ébauche 3D, la finition et les
// finitions pour finir le côté d'une pièce, sans les perçages […] À chaque opération, un outil
// dédié ! » ; « Fenêtre de choix et surtout de création d'outil »).
// (1) lecture d'une vraie pièce (bloc + rainure oblongue R8) ; (2) outils proposés ;
// (3) propositions sur des pièces types (coins serrés, congés de fond, formes gauches) ;
// (4) gamme posée : ordre, un outil neuf par opération, réglages ; V1.5.9 : finition de l'ébauche
// liée (réglages de Fred sur MERLIN-45-001), bas à 2 mm sous la pièce ; (5) outil de la bibliothèque
// repris s'il est identique, jamais deux fois ; (6) fenêtre : outil modifié avant création ;
// (7) bouton de la barre + Usinage, libellés de l'arbre, perçages intacts.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};',ctx);
  const out=vm.runInContext(`(function(){
    const P=[];const A=(ok,m)=>P.push((ok?'OK   ':'ECHEC')+' : '+m);
    // --- pièce : bloc 100 × 60 × 20, rainure oblongue x 30→70, largeur 16 (bouts R8), 12 de profondeur
    const pts=function(o){const r={};for(const k in o)r[k]={x:o[k][0],y:o[k][1]};return r;};
    doc.sketches=[
      {id:'skA',name:'Bloc',plane:'XY',origin:[0,0,0],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:pts({a:[0,0],b:[100,0],c:[100,60],d:[0,60]}),
        entities:[{id:'l1',t:'line',p1:'a',p2:'b'},{id:'l2',t:'line',p1:'b',p2:'c'},{id:'l3',t:'line',p1:'c',p2:'d'},{id:'l4',t:'line',p1:'d',p2:'a'}],constraints:[],dims:[],seq:20,visible:false},
      {id:'skR',name:'Rainure',plane:'XY',origin:[0,0,20],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],
        points:pts({c1:[30,30],c2:[70,30],p1:[30,22],p2:[70,22],p3:[70,38],p4:[30,38]}),
        entities:[{id:'m1',t:'line',p1:'p1',p2:'p2'},{id:'k2',t:'arc',pc:'c2',pa:'p2',pb:'p3',r:8},
          {id:'m2',t:'line',p1:'p3',p2:'p4'},{id:'k1',t:'arc',pc:'c1',pa:'p4',pb:'p1',r:8}],constraints:[],dims:[],seq:30,visible:false}];
    doc.features=[{id:'F1',type:'extrude',name:'Bloc',sketchId:'skA',distance:20,op:'add',visible:true},
      {id:'F2',type:'extrude',name:'Rainure',sketchId:'skR',distance:12,flip:true,op:'cut',visible:true}];
    doc.bodies=[];delete doc.activeBody;markDirty();rebuild();
    A(builtEngine==='exact'&&!doc.features.some(f=>f._err),'0 : pièce exacte (bloc + rainure)');
    const S=faoSetup();S.name='G3';S.stock={x0:0,y0:0,z0:0,x1:100,y1:60,z1:20};
    const dr=faoOpDefaults('drill');dr.id='drill1';
    S.ops=[dr];
    S.tools=[{id:'T1',num:1,name:'Foret D5',kind:'drill',d:5,cornerR:0,flutes:2,vc:80,fz:0.08}];
    // --- 1. lecture
    const an=faoG3Analyse(S);
    P.push('       lu : '+JSON.stringify(an,(k,v)=>v===Infinity?'∞':(typeof v==='number'?+v.toFixed(3):v)));
    A(Math.abs(an.rCoin-8)<0.01,'1a : plus petit coin intérieur R8 (bouts de la rainure) : '+an.rCoin);
    A(!an.formes&&!an.gauche,'1b : fonds plats, ni formes ni formes gauches');
    A(Math.abs(an.hParoi-20)<0.05,'1c : plus haute paroi 20 (côtés du bloc) : '+an.hParoi);
    A(an.box&&Math.abs(an.box.x1-an.box.x0-100)<0.1&&Math.abs(an.box.y1-an.box.y0-60)<0.1,'1d : boîte exacte 100 × 60');
    // --- 2. outils proposés pour cette pièce
    const Pr=faoG3Propose(S,an);
    A(Pr.eb.kind==='flat'&&Pr.eb.d===12,'2a : ébauche fraise plate D12 (60 / 5) : '+Pr.eb.d);
    A(Pr.par.kind==='flat'&&Pr.par.d===5,'2b : parois D5 (20 de haut / 4) : '+Pr.par.d);
    A(!Pr.rep&&!Pr.man,'2c : ni reprise ni manques (coins R8 assez larges)');
    A(Pr.fin.kind==='flat'&&Pr.fin.d===8,'2d : finition des fonds plats : fraise plate D8 : '+Pr.fin.kind+' D'+Pr.fin.d);
    A(Pr.paliers===1&&Pr.zbot===-2,'2e : finition en 1 palier, bas à 2 mm sous la pièce (réglages de Fred) : '+Pr.paliers+', '+Pr.zbot);
    // --- 3. pièces types
    const box={x0:0,y0:0,z0:0,x1:200,y1:100,z1:30};
    const q=faoG3Propose(S,{rCoin:1,rFond:2,formes:true,gauche:false,hParoi:30,box:box});
    A(q.eb.d===16,'3a : grande pièce : ébauche D16 : '+q.eb.d);
    A(q.par.d===6,'3b : parois de 30 : D6 : '+q.par.d);
    A(q.man&&q.man.d===1.5,'3c : coins R1 plus serrés que la D6 : manques à la D1,5 : '+(q.man&&q.man.d));
    A(q.rep&&q.rep.d===8,'3d : la D16 laisse trop dans les coins : reprise à la D8 : '+(q.rep&&q.rep.d));
    A(q.fin.kind==='bull'&&q.fin.d===12&&q.fin.r===2,'3e : congés de fond R2 : torique D12 R2 : '+q.fin.kind+' D'+q.fin.d+' R'+q.fin.r);
    const g=faoG3Propose(S,{rCoin:1/0,rFond:2,formes:true,gauche:true,hParoi:30,box:box});
    A(g.fin.kind==='ball'&&g.fin.d===4,'3f : formes gauches, rayon creux R2 : boule D4 : '+g.fin.kind+' D'+g.fin.d);
    A(!g.man&&!g.rep,'3g : sans coin intérieur : ni manques ni reprise');
    // --- 4. gamme posée (sans fenêtre)
    faoG3New.off=true;
    const nT=S.tools.length;
    const made=faoG3New(S);
    faoG3New.off=false;
    const lab=made.map(o=>faoOpShortLabel(o));
    P.push('       gamme : '+S.ops.map(o=>faoOpShortLabel(o)+' T'+((faoToolById(S,o.toolId)||{}).num)).join(' → '));
    A(lab.join('|')==='Ébauche 3D|Finition de l’ébauche|Finition 3D','4a : ébauche, finition de l’ébauche, finition 3D (dans l’ordre) : '+lab.join(', '));
    A(S.ops[0]===dr&&dr.type==='drill','4b : le perçage est laissé tel quel, en tête');
    A(String(faceEl.textContent).indexOf('Fraisage auto créé : Ébauche 3D (T2 Fraise D12)')===0,'4b2 : message : '+faceEl.textContent);
    const ids=made.map(o=>o.toolId);
    A(new Set(ids).size===ids.length&&S.tools.length===nT+3,'4c : un outil neuf et dédié par opération ('+(S.tools.length-nT)+' créés)');
    const tEb=faoToolById(S,made[0].toolId),tPa=faoToolById(S,made[1].toolId);
    A(tEb.kind==='flat'&&tEb.d===12&&tEb.name==='Fraise D12'&&tEb.flutes===3,'4d : outil d’ébauche créé : '+tEb.name+', '+tEb.flutes+' dents');
    A(tPa.d===5&&tPa.flutes===4&&tPa.lc===25,'4e : fraise de finition créée D5, 4 dents, coupe 25 (parois de 20) : lc '+tPa.lc);
    A(made[0].radial===0.25&&made[0].axial===0&&made[0].ae===4&&made[0].ap===4&&made[0].minipasses===1&&made[0].ztop===20,'4f : ébauche : 0,25 sur les parois, fonds à 0, prises de D/3, une mini-passe, haut = brut (pas de surfaçage)');
    A(made[2].type==='geofinish'&&made[2].traj==='scallop'&&made[2].laisse===0,'4g : finition 3D en crêtes constantes, rien laissé');
    A(made[0].finTool===made[1].toolId&&made[1].finDe===made[0].id&&made[1].type==='rough3d','4h : finition de l’ébauche = opération liée à l’ébauche (fraise de finition)');
    A(made[0].mode==='anneaux'&&made[0].uneEntree===true&&made[1].uneEntree===true&&made[1].radial===0&&made[1].arrondi===0&&!made[1].finPaliers,'4h2 : anneaux, une seule entrée, rien laissé, sans arrondi, 1 palier (réglages de Fred)');
    // brut plus bas que la pièce (partie prise dans l'étau) : les opérations s'arrêtent au dessous de la pièce
    S.stock.z0=-10;
    const low=faoG3Build(S,faoG3Rows(S,Pr),Pr);
    A(low.length===3&&low.every(o=>Math.abs(o.zbot+2)<0.02&&!o.hts),'4i : brut plus bas : bas = 2 mm sous la pièce (−2, cote fixe), pas le bas du brut (−10) : '+low.map(o=>o.zbot).join(','));
    A(made.every(o=>Math.abs(o.zbot)<0.02&&!o.hts),'4j : brut qui s’arrête à la pièce : jamais sous le brut (0)');
    S.ops=S.ops.filter(o=>low.indexOf(o)<0);S.stock.z0=0;
    // --- 5. bibliothèque : outil identique repris, une seule fois
    S.ops=[];S.tools=[{id:'L12',num:1,name:'Ma D12',kind:'flat',d:12,cornerR:0,flutes:3,vc:200,fz:0.05},
      {id:'L8',num:2,name:'Ma D8',kind:'flat',d:8,cornerR:0,flutes:4,vc:250,fz:0.03}];
    const rows=faoG3Rows(S,Pr);
    A(rows[0].toolId==='L12','5a : ébauche : la D12 de la bibliothèque est reprise');
    A(rows[3].toolId==='L8','5b : finition des fonds : la D8 de la bibliothèque est reprise');
    A(rows[2].toolId==='','5c : finition de l’ébauche : rien d’identique, outil à créer');
    const Pr2=JSON.parse(JSON.stringify(Pr));Pr2.par={kind:'flat',d:12,r:0};
    const rows2=faoG3Rows(S,Pr2);
    A(rows2[0].toolId==='L12'&&rows2[2].toolId==='','5d : la même D12 n’est jamais donnée à deux opérations');
    S.ops=[{id:'x',type:'contour',toolId:'L12'}];
    A(faoG3Rows(S,Pr)[0].toolId==='','5e : D12 déjà prise par une opération du posage : outil neuf proposé');
    S.ops=[];
    // --- 6. fenêtre : choix et création d'outils
    let seen=null;
    const dlg0=faoG3Dlg;
    faoG3Dlg=function(st,an2,P2,rw,done){
      seen=rw.map(r=>r.role+':'+(r.on?'1':'0'));
      rw[1].on=true;                                    // reprise cochée à la main
      rw[1].toolId='';rw[1].make.kind='flat';rw[1].make.d=6;
      rw[3].toolId='';rw[3].make.kind='bull';rw[3].make.d=10;rw[3].make.r=1;rw[3].make.z=3; // torique neuve
      rw[2].toolId='L8';                                // finition de l'ébauche : outil de la bibliothèque
      P2.laisse=0.2;P2.paliers=3;
      done();
    };
    let m2;
    try{m2=faoG3New(S);}finally{faoG3Dlg=dlg0;}
    A(seen&&seen.join(',')==='eb:1,rep:0,par:1,fin:1,man:0','6a : fenêtre : 5 lignes, reprise et manques décochées par défaut ici ('+seen+')');
    const sm=S.ops.map(o=>faoOpShortLabel(o)+' '+(faoToolById(S,o.toolId)||{}).name);
    P.push('       fenêtre : '+sm.join(' → '));
    A(S.ops.length===4&&S.ops[1].brut==='restant'&&faoOpShortLabel(S.ops[1])==='Reprise d’ébauche','6b : reprise posée, sur le brut restant');
    const tb=faoToolById(S,S.ops[3].toolId);
    A(tb&&tb.kind==='bull'&&tb.d===10&&tb.cornerR===1&&tb.flutes===3&&tb.name==='Torique D10 R1','6c : torique créée comme saisie : '+(tb&&tb.name));
    A(S.ops[2].finDe===S.ops[1].id&&S.ops[1].finTool==='L8'&&!S.ops[0].finTool&&S.ops[2].toolId==='L8'&&S.ops[2].finPaliers===3,'6d : avec une reprise, c’est elle qui porte la finition (outil choisi, 3 paliers)');
    A(S.ops[0].radial===0.2&&S.ops[1].radial===0.2&&S.ops[1].axial===0,'6e : matière laissée 0,2 reprise par l’ébauche et la reprise (parois)');
    // sans finition de l'ébauche : la matière est laissée aussi sur les fonds ; surfaçage présent : haut = dessus de la pièce
    S.ops=[{id:'fa',type:'facing',on:true,toolId:'L12'}];S.stock.z1=25;
    const r9=faoG3Rows(S,Pr);r9.forEach(r=>{if(r.role==='par')r.on=false;});
    const m9=faoG3Build(S,r9,Pr);
    A(m9[0].axial===0.25&&!m9[0].finTool&&Math.abs(m9[0].ztop-20)<0.02,'6g : sans finition de l’ébauche : 0,25 aussi sur les fonds ; surfaçage : haut = dessus de la pièce (20) : '+m9[0].ztop);
    S.stock.z1=20;
    // matière laissée sur les fonds : la finition de l'ébauche fait les parois ET le fond (finFond)
    S.ops=[];const Pf=JSON.parse(JSON.stringify(Pr));Pf.laisseFond=0.2;
    const mf=faoG3Build(S,faoG3Rows(S,Pf),Pf);
    A(mf[0].axial===0.2&&mf[1].finDe===mf[0].id&&mf[1].finFond===true,'6h : fonds laissés (0,2) : la finition de l’ébauche fait parois + fond');
    A(made[1].finFond===undefined,'6i : fonds à la cote (défaut) : la finition ne fait que les parois');
    // la vraie fenêtre se construit sans erreur
    let okDlg=true;
    try{const an3=faoG3Analyse(S),p3=faoG3Propose(S,an3),bg=faoG3Dlg(S,an3,p3,faoG3Rows(S,p3),function(){});if(bg&&bg.remove)bg.remove();}catch(e){okDlg=false;P.push('       '+e);}
    A(okDlg,'6f : la fenêtre « Fraisage auto » se construit');
    // --- 7. bouton et libellés
    const sp=faoAddOpsSpec();
    A(sp.length===14&&sp[12][0]==='gamme3d'&&/Fraisage auto/.test(sp[12][1]),'7a : bouton « ⚙ Fraisage auto » en fin de barre + Usinage');
    const lone=faoOpDefaults('geofinish');lone.g3='par';
    A(faoOpShortLabel(lone)==='Finition des parois','7b : libellé de l’arbre gardé avec l’opération');
    lone.g3='eb';
    A(faoOpShortLabel(lone)==='Finition 3D','7c : étiquette sans rapport avec le type : libellé ordinaire');
    return P;
  })()`,ctx);
  out.forEach(l=>console.log(l));
  const ko=out.filter(l=>/^ECHEC/.test(l)).length;
  console.log(ko?('✗ '+ko+' échec(s)'):'✓ gamme 3D : '+out.filter(l=>/^OK/.test(l)).length+' contrôles');
  process.exit(ko?1:0);
})().catch(e=>{console.error(e);process.exit(1);});
