/* ---------- accessoires des profilés Rexroth (V1.9.0) ----------
   Demande de Fred (18/12) : « et tous les accessoires, équerres externes et internes, caches, écrous
   etc. » — fenêtre « Profilés et accessoires », un onglet par famille.
   Source : catalogue MGE 15.0, 3 842 540 392 (2025-10) : équerres p. 3-20 à 3-29, équerres intérieures
   p. 3-15 à 3-17, écrous et boulons p. 3-4 à 3-9, caches chapitre 2, couvre-rainures p. 2-93, pieds
   p. 6-2 à 6-4. Références et cotes relues du catalogue ; NON cotés, donc estimés : parois latérales
   des équerres, épaisseur des caches, largeur des écrous pivotants, détails des pieds et des
   couvre-rainures. Ergots de centrage (sécables), ressorts et visserie des kits non modélisés.
   Repères : équerres, faces d'appui x = 0 et z = 0, largeur centrée sur y ; écrous, dessus à z = 0 ;
   boulon, épaulement de la tête à z = 0, tige vers −Z ; cache, plaqué en z = 0 ; pied, sol à z = 0. */
const REX_RAL={gris:['gris signal (RAL 7004)',0x9b9b9b],noir:['noir (RAL 9005)',0x1b1c1e],clair:['gris clair (RAL 7035)',0xc5c7c4],
  rouge:['rouge (RAL 3020)',0xbb1e10],jaune:['jaune (RAL 1023)',0xf0ca00],vert:['vert (RAL 6032)',0x237f52],
  bleu:['bleu (RAL 5010)',0x004f7c],orange:['orange (RAL 2004)',0xe25303],trans:['transparent',0xdfe7ea],alu:['aluminium anodisé naturel',0xcfd3d8]};
const REX_MAT={alu:{name:'Aluminium',rho:2.7},zamak:{name:'Zamak',rho:6.7},acier:{name:'Acier',rho:7.85},inox:{name:'Inox',rho:7.9},
  pp:{name:'Polypropylène',rho:0.9},pvc:{name:'PVC',rho:1.4},pet:{name:'PET',rho:1.38}};
const REX_COL={alu:0xb9bec4,dl:0xa5a8a6,acier:0xc9cdd2,inox:0xb4b9be};
const REX_SLOTS=[['6','Rainure 6'],['8','Rainure 8'],['10','Rainure 10']];
function rexCirc(cx,cy,r){const P=[];for(let i=0;i<32;i++){const a=i/32*2*Math.PI;P.push([cx+r*Math.cos(a),cy+r*Math.sin(a)]);}return P;}
function rexClean(P){ // retire les sommets doubles et les points alignés (contour d'esquisse)
  const Q=P.filter((p,i)=>{const a=P[(i+P.length-1)%P.length];return Math.hypot(p[0]-a[0],p[1]-a[1])>1e-6;});
  return Q.filter((p,i)=>{const a=Q[(i+Q.length-1)%Q.length],b=Q[(i+1)%Q.length];return Math.abs((p[0]-a[0])*(b[1]-a[1])-(p[1]-a[1])*(b[0]-a[0]))>1e-6;});
}
/* ── équerres : [type, jambe x, jambe z, largeur, épaisseur, rayon du dégagement d'angle, lumières x,
   lumières z (null : les mêmes), fournitures par rainure, cache [x, z, réf. gris, réf. noir]]
   lumière : [y, largeur, de, à, largeur de tête] ; [y, Ø, position] = trou rond */
const rexDeux=(ys,w,a,b)=>ys.reduce((o,y)=>o.concat([[y,w].concat(a),[y,w].concat(b)]),[]);
const REX_BRK=[
  ['20x20',18,18,18,3,0,[[0,4.5,7.7,14.7]],null,{6:{kit:'3842523511',dl:'3842551596',solo:'3842523508'}},[20,20,'3842548842','3842548843']],
  ['20x40',38,38,18,3,0,rexDeux([0],4.5,[7.7,14.7],[27.7,34.7]),null,{6:{kit:'3842523520',dl:'3842551597',solo:'3842523517'}},[40,40,'3842548844','3842548845']],
  ['20x28',28,28,20,4.5,0,[[0,6.3,15]],null,{8:{kit:'3842502137',solo:'3842501587'}},null],
  ['30x30',27,27,28,6,0,[[0,6.4,10,20]],null,{8:{kit:'3842523528',dl:'3842551598',k810:'3842523530',dl810:'3842551600',solo:'3842523525'},10:{kit:'3842523532',dl:'3842551599'}},[30,30,'3842548846','3842548847']],
  ['30x60',57,57,28,6,0,rexDeux([0],6.4,[10,20],[38.3,49.3]),null,{8:{kit:'3842523541',dl:'3842551601',solo:'3842523538'}},[60,60,'3842548848','3842548849']],
  ['30x120',57,117,28,6,15.4,[[0,8.7,25.5,45.5]],[[0,8.7,30,50],[0,8.7,60,80],[0,8.7,90,110]],{8:{dl:'3842551602',solo:'3842523587'}},[62.7,122.7,'3842548850','3842548851']],
  ['60x60',57,57,58,6,0,[[0,8.7,21.5,49.3]].concat(rexDeux([-15,15],6.4,[10,20],[39,50])),null,{8:{kit:'3842523549',dl:'3842551609',k810:'3842523551',dl810:'3842551610',solo:'3842523546'},10:{kit:'3842523553',dl:'3842551611'}},[60,60,'3842548852','3842548853']],
  ['40x40',36,36,38,5.5,0,[[0,8.7,9.5,29.5,13.2]],null,{10:{kit:'3842529383',dl:'3842551603',solo:'3842528967'}},[40,40,'3842548854','3842548855']],
  ['40x80',76,76,38,8.5,0,rexDeux([0],8.7,[12,35],[48,68]),null,{10:{kit:'3842529386',dl:'3842551604',solo:'3842529005'}},[80,80,'3842548856','3842548857']],
  ['40x160',75.5,155.5,38,9.5,28,[[0,10,41,64]],[[0,10,45,68],[0,10,84,107],[0,10,123,146]],{10:{dl:'3842551605',solo:'3842529006'}},[82.5,162.5,'3842548858','3842548859']],
  ['80x80',76,76,78,8.5,0,rexDeux([-20,20],8.7,[12,35],[48,68]),null,{10:{kit:'3842530360',dl:'3842551612',solo:'3842530231'}},[80,80,'3842548860','3842548861']],
  ['45x45',41,41,43,9.5,0,[[0,8.7,15.8,34.5,18]],null,{10:{kit:'3842523561',dl:'3842551606',solo:'3842523558'}},[45,45,'3842548862','3842548863']],
  ['45x90',86,86,43,9.5,0,rexDeux([0],8.7,[17,39.5],[57,79.5]),null,{10:{kit:'3842523570',dl:'3842551607',solo:'3842523567'}},[90,90,'3842548864','3842548865']],
  ['45x180',85.5,175.5,43,9.5,30.5,[[0,10,45,74]],[[0,10,45,75],[0,10,90,120],[0,10,133,161.5]],{10:{dl:'3842551608',solo:'3842523583'}},[93.5,183.5,'3842548866','3842548867']],
  ['90x90',86,86,88,9.5,0,rexDeux([-22.5,22.5],8.7,[17,39.5],[57,79.5]),null,{10:{kit:'3842523578',dl:'3842551613',solo:'3842523575'}},[90,90,'3842548868','3842548869']],
  ['43x42',42,42,43,9.5,0,[[0,8.7,20,31]],null,{10:{kit:'3842352009',solo:'3842348526'}},null],
  ['50x50',46,46,48,9.5,0,[[0,8.7,15.8,38.8,18]],null,{10:{kit:'3842530259',solo:'3842530381'}},[50,50,'3842548870','3842548871']],
  ['50x100',96,96,48,9.5,0,rexDeux([0],8.7,[17,44],[56,83]),null,{10:{kit:'3842530260',solo:'3842530382'}},[100,100,'3842548872','3842548873']],
  ['100x100',96,96,98,9.5,0,rexDeux([-25,25],8.7,[17,44],[56,83]),null,{10:{kit:'3842530361',solo:'3842530460'}},[100,100,'3842548874','3842548875']]
];
const REX_FOUR={kit:'Kit avec visserie',dl:'Kit designLINE (peint) avec visserie',k810:'Kit rainure 8 / rainure 10',dl810:'Kit designLINE rainure 8 / rainure 10',solo:'Équerre seule'};
function rexBrkRow(t){return REX_BRK.find(r=>r[0]===t)||REX_BRK[0];}
function rexBrkGeom(r){
  // out : profil plein (jambes et goussets) ; pocket : creux entre les deux parois latérales (estimées)
  const [,A,B,W,t,n]=r,k=n+t;
  return {W,Wi:W-2*(W<20?2:W<30?2.5:3),
    out:n?[[n,0,{c:[0,0],ccw:false}],[A,0],[A,t],[t,B],[0,B],[0,n]]:[[0,0],[A,0],[A,t],[t,B],[0,B]],
    pocket:n?[[k,t],[A+5,t],[A+5,B+5],[t,B+5],[t,k],[k,k]]:[[t,t],[A+5,t],[A+5,B+5],[t,B+5]]};
}
function rexLum(s){
  // contour d'une lumière [y, position le long de la jambe] ; tête élargie (9 mm) du côté du bout ; null : trou rond
  const [y,w,a,b,hw]=s,h=w/2;
  if(b==null)return null;
  if(!hw)return [[y-h,a],[y+h,a],[y+h,b],[y-h,b]];
  const H=hw/2,m=b-9;return [[y-h,a],[y+h,a],[y+h,m],[y+H,m],[y+H,b],[y-H,b],[y-H,m],[y-h,m]];
}
function rexBrk(st){
  const r=rexBrkRow(st.type),[lab,A,B,W,t,n,sx,sz0,four,cap]=r,G=rexBrkGeom(r),sz=sz0||sx,ref=four[st.slot][st.four];
  const ops=[{k:'ext',n:'Équerre',pl:'XZ',off:-W/2,h:W,loops:[G.out]},{k:'ext',n:'Intérieur',pl:'XZ',off:-G.Wi/2,h:G.Wi,loops:[G.pocket],cut:true}];
  const cut=(S,pl)=>{ // jambe x : esquisse (x, y) ; jambe z : esquisse (y, z)
    const x=pl==='XY',o={k:'ext',n:'Lumières',pl,off:-1,h:t+2,loops:[],circ:[],cut:true};
    S.forEach(s=>{const P=rexLum(s);if(P)o.loops.push(x?P.map(p=>[p[1],p[0]]):P);else o.circ.push(x?[s[2],s[0],s[1]/2]:[s[0],s[2],s[1]/2]);});
    ops.push(o);
  };
  cut(sx,'XY');cut(sz,'YZ');
  const x0=A+Math.max(8,A*0.15)+W/2; // aperçu : de côté, puis de face
  const holes=sz.map(s=>{const P=rexLum(s);return P?P.map(p=>[x0+p[0],p[1]]):rexCirc(x0+s[0],s[2],s[1]/2);});
  return {key:'REXACC|BRK|'+ref,norm:'Rexroth MGE 15.0',desig:'Équerre '+lab+' (réf. '+prfRef(ref)+')',name:'Équerre '+lab,reach:A,
    mat:lab==='20x28'?REX_MAT.zamak:REX_MAT.alu,color:/^dl/.test(st.four)?REX_COL.dl:REX_COL.alu,
    info:'Équerre '+lab+', rainure '+(/810$/.test(st.four)?'8 / 10':st.slot)+' · jambes '+stdF(A)+' × '+stdF(B)+', largeur '+stdF(W)+', épaisseur '+stdF(t)+
      ' · '+REX_FOUR[st.four]+' · réf. '+prfRef(ref)+(st.four==='solo'?'':' (visserie du kit non dessinée)')+
      (cap?' · son cache : onglet « Caches »':' · sans cache au catalogue'),
    ops,view:{shapes:[G.out,[[x0-W/2,0],[x0+W/2,0],[x0+W/2,B],[x0-W/2,B]]],holes,
      hid:[n?[[t,B],[t,n+t],[n+t,n+t],[n+t,t],[A,t]]:[[t,B],[t,t],[A,t]]]}};
}
/* ── pièces logées dans une rainure : profondeurs comptées depuis la face du profilé (lèvre lip)
   w largeur du col, tn largeur d'un écrou marteau, hw demi-largeur d'un coulisseau, st flanc droit */
const REX_SLOT={6:{lip:1.5,w:5.8,tn:11.5,hw:5.75,st:1.3},8:{lip:2.2,w:7.8,tn:16.5,hw:8,st:2.4},10:{lip:6,w:9.8,tn:19.4,hw:9.7,st:2.6}};
const REX_TAP={M3:2.5,M4:3.3,M5:4.2,M6:5,M8:6.8};
function rexTee(w,nk,hw,st,h){
  // [transversal, profondeur] : col de largeur w jusqu'à nk, corps de demi-largeur hw, biseau à 45° après st
  const c=Math.max(0,h-nk-st),P=nk>0?[[-w/2,0],[w/2,0],[w/2,nk],[hw,nk]]:[[hw,0]];
  if(c>0)P.push([hw,nk+st],[hw-c,h],[-(hw-c),h],[-hw,nk+st]);else P.push([hw,h],[-hw,h]);
  P.push([-hw,nk]);if(nk>0)P.push([-w/2,nk]);
  return rexClean(P);
}
/* ── équerres intérieures : [type, rainure de la traverse, rainure du montant, longueur, hauteur,
   filetage, perçages depuis l'angle (x, z), référence, modèle R (sous la traverse)] */
const REX_INB=[['6 / 6',6,6,13,13,'M4',8.5,8.5,'3842535574',0],['8 / 8',8,8,30,21,'M6',22,15.4,'3842535578',0],
  ['10 / 10',10,10,38,32,'M8',26,22,'3842535572',0],['R 8 / 8',8,8,30,21,'M6',15.8,15.4,'3842535577',1],
  ['R 8 / 10',8,10,36,34,'M6',25.4,23.7,'3842535576',1],['R 10 / 10',10,10,38,32,'M8',26,22,'3842535571',1]];
function rexInb(st){
  const r=REX_INB.find(x=>x[0]===st.type)||REX_INB[0],[lab,sh,sv,Lx,Lz,M,hx,hz,ref,R]=r,rt=REX_TAP[M]/2;
  const ops=[],view={shapes:[],holes:[],hid:[]};
  if(sh===6){
    // tôle pliée de 2 mm, dans les deux chambres, étranglée au passage de l'ouverture du montant
    ops.push({k:'ext',n:'Aile horizontale',pl:'XY',off:-3.5,h:2,loops:[[[-3.5,-2.9],[0,-2.9],[0,-5.3],[9.5,-5.3],[9.5,5.3],[0,5.3],[0,2.9],[-3.5,2.9]]]},
      {k:'ext',n:'Aile verticale',pl:'YZ',off:-3.5,h:2,loops:[[[-5.3,-1.5-Lz],[5.3,-1.5-Lz],[5.3,-1.5],[-5.3,-1.5]]]},
      {k:'ext',n:'Trou '+M,pl:'XY',off:-4.5,h:4,circ:[[hx-3.5,0,rt]],cut:true},{k:'ext',n:'Trou '+M,pl:'YZ',off:-4.5,h:4,circ:[[0,-1.5-hz,rt]],cut:true});
    view.shapes.push([[-3.5,-1.5],[9.5,-1.5],[9.5,-3.5],[-1.5,-3.5],[-1.5,-1.5-Lz],[-3.5,-1.5-Lz]],[[14,-1.5],[24.6,-1.5],[24.6,-1.5-Lz],[14,-1.5-Lz]]);
    view.holes.push(rexCirc(19.3,-1.5-hz,rt));
  }else{
    const H={8:8.5,10:10.2}[sh],V={8:7.7,10:9}[sv],a=REX_SLOT[sh],b=REX_SLOT[sv],s=R?1:-1,zt=R?H:0,x0=Lx-V+6+b.hw;
    const Th=rexTee(a.w,a.lip,a.hw,a.st,H).map(p=>[p[0],s*p[1]]),Tv=rexTee(b.w,b.lip,b.hw,b.st,V).map(p=>[-p[1],p[0]]);
    ops.push({k:'ext',n:'Aile dans le montant',pl:'XY',off:zt-Lz,h:Lz,loops:[Tv]},{k:'ext',n:'Aile horizontale',pl:'YZ',off:0,h:Lx-V,loops:[Th]},
      {k:'ext',n:'Trou '+M,pl:'XY',off:zt-H-1,h:H+2,circ:[[hx-V,0,rt]],cut:true},{k:'ext',n:'Trou '+M,pl:'YZ',off:-V-1,h:V+2,circ:[[0,zt-hz,rt]],cut:true});
    view.shapes.push([[-V,zt],[Lx-V,zt],[Lx-V,zt-H],[0,zt-H],[0,zt-Lz],[-V,zt-Lz]],[[x0-b.hw,zt],[x0+b.hw,zt],[x0+b.hw,zt-Lz],[x0-b.hw,zt-Lz]]);
    view.holes.push(rexCirc(x0,zt-hz,rt));view.hid.push([[hx-V-rt,zt],[hx-V-rt,zt-H]],[[hx-V+rt,zt],[hx-V+rt,zt-H]]);
  }
  return {key:'REXACC|INB|'+ref,norm:'Rexroth MGE 15.0',desig:'Équerre intérieure '+lab+' (réf. '+prfRef(ref)+')',name:'Équerre intérieure '+lab.replace(/ \/ /,'-'),
    reach:Lx/2,mat:REX_MAT.acier,color:REX_COL.acier,ops,view,
    info:'Se cache dans les rainures : montant rainure '+sv+', traverse rainure '+sh+' · '+Lx+' × '+Lz+' mm · vis de pression '+M+' fournies (non dessinées)'+
      (R?' · modèle R : sous la traverse':sh===6?'':' · au-dessus de la traverse')+' · réf. '+prfRef(ref)};
}
// ── écrous et boulons : dim par rainure [hauteur, col, longueur le long de la rainure] ; références par matière, rainure, filetage
const REX_NUT={
  tnut:{lab:'Écrou marteau (se tourne dans la rainure)',name:'Écrou marteau',dim:{6:[4,1,5.9],8:[6,1.5,8],10:[8.7,3,9.8]},
    acier:{6:{M4:'3842523135'},8:{M4:'3842501751',M5:'3842501752',M6:'3842501753'},10:{M4:'3842530281',M5:'3842530283',M6:'3842530285',M8:'3842530287'}},
    inox:{6:{M4:'3842536599'},8:{M4:'3842536600',M5:'3842536601',M6:'3842536602'},10:{M4:'3842536606',M5:'3842536605',M6:'3842536604',M8:'3842536603'}}},
  slide:{lab:'Écrou coulissant (entre par le bout du profilé)',name:'Écrou coulissant',dim:{6:[4,1,12],8:[6,2,16],10:[10.5,5,20]},
    acier:{6:{M4:'3842542692',M5:'3842542693'},8:{M4:'3842514928',M5:'3842514929',M6:'3842514930',M8:'3842514931'},10:{M5:'3842528741',M6:'3842528738',M8:'3842528735'}},
    inox:{6:{M4:'3842523140',M5:'3842523142'},8:{M4:'3842547817',M5:'3842547816',M6:'3842547815',M8:'3842547814'},10:{M5:'3842547813',M6:'3842547812',M8:'3842547811'}}},
  swiv:{lab:'Écrou pivotant (se pose n’importe où)',name:'Écrou pivotant',dim:{6:[3,0.9,12],8:[4.8,1,16],10:[5.3,1.5,20]},
    acier:{8:{M5:'3842529319',M6:'3842529320',M8:'3842529321'},10:{M6:'3842529323',M8:'3842529324'}},
    inox:{6:{M3:'3842547826',M4:'3842536669',M5:'3842547825'},8:{M6:'3842530321'},10:{M8:'3842530316'}}},
  swivs:{lab:'Écrou pivotant à ressort (tient en place)',name:'Écrou pivotant à ressort',dim:{8:[4.8,1,16],10:[5.3,1.5,20]},
    acier:{8:{M4:'3842529294',M5:'3842529295',M6:'3842529296',M8:'3842529297'},10:{M4:'3842541393',M5:'3842529298',M6:'3842529299',M8:'3842529300'}},
    inox:{8:{M4:'3842547824',M5:'3842547823',M6:'3842547822',M8:'3842547821'},10:{M5:'3842547808',M6:'3842547807',M8:'3842547806'}}},
  tbolt:{lab:'Boulon à tête marteau',name:'Boulon à tête marteau',acier:{8:{M6x16:'3842523920',M6x20:'3842523921',M6x25:'3842523922'},
    10:{M8x20:'3842528715',M8x25:'3842528718',M8x30:'3842528721',M8x40:'3842528724',M8x45:'3842563312',M8x50:'3842528727',M8x60:'3842528730'}}},
  flange:{lab:'Écrou à embase (pour boulon à tête marteau)',name:'Écrou à embase',dim:{8:[6,14,10],10:[8,21,13]},acier:{8:{M6:'3842523925'},10:{M8:'3842345081'}}}};
const REX_BOLT_B={M6x16:10,M6x20:14,M6x25:18,M8x20:14,M8x25:19,M8x30:24,M8x40:22,M8x45:22,M8x50:22,M8x60:22}; // longueur filetée b
function rexNutOpts(st){return Object.keys(REX_NUT[st.type][st.mat][st.slot]||{}).map(k=>[k,k.replace('x',' × ')]);}
function rexNut(st){
  const T=REX_NUT[st.type],ref=T[st.mat][st.slot][st.size],[M,len]=st.size.split('x'),d=+M.slice(1),P=STD_ISO_PAS[M][0],S=REX_SLOT[st.slot];
  const lab=st.size.replace('x',' × '),inox=st.mat==='inox',q=' · réf. '+prfRef(ref);
  const sp={key:'REXACC|NUT|'+ref,norm:'Rexroth MGE 15.0',desig:T.name+' '+lab+', rainure '+st.slot+' (réf. '+prfRef(ref)+')',name:T.name+' '+lab+' R'+st.slot,
    reach:S.hw,mat:inox?REX_MAT.inox:REX_MAT.acier,color:inox?REX_COL.inox:REX_COL.acier};
  const tap=h=>({k:'hole',size:M,p:P,d:tapDrill(M,P),len:h});
  if(st.type==='tbolt'){
    const L=+len,r=d/2,hb={8:4.5,10:5.7}[st.slot],e={8:7.8,10:9.8}[st.slot]/2,nk=S.lip-0.2,head=rexTee(0,0,S.tn/2,S.st,hb);
    sp.prof=[[0,-L],[r-P*0.6,-L],[r,-L+P*0.6],[r,0.5],[0,0.5]];sp.thr=stdThr(M,P,d,L,REX_BOLT_B[st.size],0,false);
    sp.ops=[{k:'ext',n:'Tête marteau',pl:'XZ',off:-e,h:2*e,loops:[head]},{k:'ext',n:'Carré',pl:'XY',off:-nk,h:nk+0.5,loops:[[[-e,-e],[e,-e],[e,e],[-e,e]]]}];
    sp.view={shapes:[head,[[-e,-nk],[e,-nk],[e,0],[-e,0]]],holes:[],hid:[]};
    sp.info='Se glisse et se tourne d’un quart de tour dans la rainure '+st.slot+' · filetée '+REX_BOLT_B[st.size]+' mm · dépasse de '+stdF(+(L-S.lip).toFixed(1))+' mm de la face du profilé'+q;
    return sp;
  }
  if(st.type==='flange'){
    const [h,D,s]=T.dim[st.slot],c=s/Math.sqrt(3);
    sp.prof=[[0,-h],[D/2,-h],[D/2,-h+1],[s/2,-h+2.6],[0,-h+2.6]];
    sp.ops=[{k:'ext',n:'Six pans',pl:'XY',off:-h+1.5,h:h-1.5,loops:[stdHex(s)]},tap(h)];
    sp.view={shapes:[[[-c,-h+1.5],[c,-h+1.5],[c,0],[-c,0]]],holes:[],hid:[]};
    sp.info='Embase Ø'+D+', clé de '+s+', hauteur '+h+q;
    return sp;
  }
  const [h,nk,l]=T.dim[st.slot],turn=st.type==='tnut',sw=/^swiv/.test(st.type),e=turn?Math.min(l,S.w)/2:l/2;
  const hw=sw?{6:4.2,8:5.8,10:7}[st.slot]:turn?S.tn/2:S.hw,wn=sw?Math.min(S.w,2*hw-2):S.w;
  const tee=rexTee(wn,nk,hw,sw?+((h-nk)*0.4).toFixed(2):S.st,h).map(p=>[p[0],-p[1]]);
  // écrou marteau : corps à la longueur de l'ouverture, col rond (il tourne dans la rainure)
  sp.ops=turn?[{k:'ext',n:'Corps',pl:'XZ',off:-e,h:2*e,loops:[rexTee(0,0,hw,S.st,h-nk).map(p=>[p[0],-nk-p[1]])]},{k:'ext',n:'Col',pl:'XY',off:-nk-0.5,h:nk+0.5,circ:[[0,0,e]]}]
    :[{k:'ext',n:'Corps',pl:'XZ',off:-e,h:l,loops:[tee]}];
  sp.ops.push(tap(h));
  const y=-h-Math.max(3,h*0.5)-e;
  sp.view={shapes:[tee,[[-hw,y-e],[hw,y-e],[hw,y+e],[-hw,y+e]]],holes:[rexCirc(0,y,REX_TAP[M]/2)],hid:[]};
  sp.info=T.lab+' · taraudé '+M+' · '+(inox?'inox':'acier zingué')+' · hauteur '+stdF(h)+' dont col '+stdF(nk)+', longueur '+stdF(l)+
    ' · le dessus se place à '+stdF(+(S.lip-nk).toFixed(2))+' mm sous la face du profilé'+q;
  return sp;
}
// ── caches de bout : [section, largeur, hauteur, rayon, gris, noir, avec trou : gris, noir] ; couvre-rainures par couleur
const REX_CAP=[['20x20',20,20,1.5,'3842548742','3842548743'],['20x60',20,60,1.5,'3842548828','3842548829'],
  ['30x30',30,30,2,'3842548744','3842548745','3842548774','3842548775'],['30x60',30,60,2,'3842548780','3842548781'],
  ['40x40',40,40,3,'3842548746','3842548747','3842548782','3842548783'],['40x80',40,80,3,'3842548748','3842548749'],
  ['80x80',80,80,3,'3842548750','3842548751'],['80x120',80,120,3,'3842548792','3842548793'],
  ['45x45',45,45,3,'3842548752','3842548753','3842548796','3842548797'],['45x90',45,90,3,'3842548756','3842548757'],
  ['45x180',45,180,3,'3842548794','3842548795'],['90x90L',90,90,3,'3842548758','3842548759'],['90x90',90,90,3,'3842548760','3842548761'],
  ['50x50',50,50,3,'3842548820','3842548821','3842548822','3842548823'],['50x150',50,150,3,'3842548818','3842548819'],
  ['100x100',100,100,3,'3842548824','3842548825'],['60x60',60,60,3,'3842548808','3842548809','3842548810','3842548811']];
const REX_CAP_E=4; // épaisseur (estimée : non cotée au catalogue)
const REX_STRIP={6:{alu:'3842523254',gris:'3842555268'},
  8:{alu:'3842523256',gris:'3842548878',noir:'3842548879',clair:'3842548898',rouge:'3842549878',jaune:'3842549879',vert:'3842554771',bleu:'3842549880',orange:'3842549881',trans:'3842549877'},
  10:{alu:'3842523258',gris:'3842548876',noir:'3842548877',clair:'3842518367',rouge:'3842518368',jaune:'3842518369',vert:'3842549888',bleu:'3842538955',orange:'3842538957',trans:'3842191182'}};
function rexRect(W,H,r){
  const a=W/2,b=H/2;
  return [[a-r,-b],[a,-b+r,{c:[a-r,-b+r],ccw:true}],[a,b-r],[a-r,b,{c:[a-r,b-r],ccw:true}],[-a+r,b],[-a,b-r,{c:[-a+r,b-r],ccw:true}],[-a,-b+r],[-a+r,-b,{c:[-a+r,-b+r],ccw:true}]];
}
function rexCap(st){
  const [cn,col]=REX_RAL[st.col],norm='Rexroth MGE 15.0';
  if(st.type==='strip'){
    // couvre-rainure : U affleurant, accroché sous les lèvres ; face du profilé à y = 0
    const ref=REX_STRIP[st.slot][st.col],S=REX_SLOT[st.slot],w=S.w/2,D=S.lip+1,L=+st.len,alu=st.col==='alu',max=st.slot==='6'&&!alu?10000:2000;
    const U=[[-w,0],[-w,-D],[-w+1,-D],[-w+1,-1],[w-1,-1],[w-1,-D],[w,-D],[w,0]];
    const sp={norm,key:'REXACC|STRIP|'+ref+'|'+L,desig:'Couvre-rainure '+st.slot+' × '+stdF(L)+', '+cn+' (réf. '+prfRef(ref)+')',name:'Couvre-rainure '+st.slot+' × '+stdF(L)+(alu?' alu':' '+cn.replace(/ \(.*/,'')),
      reach:w,mat:REX_MAT[alu?'alu':st.slot==='8'?(st.col==='trans'?'pet':'pp'):'pvc'],color:col,
      info:'Ferme la rainure '+st.slot+', affleurant · '+cn+' · vendu en longueurs de '+max+' mm, coupé à '+stdF(L)+' · réf. '+prfRef(ref),
      ops:[{k:'ext',n:'Couvre-rainure',pl:'XY',off:0,h:L,loops:[U]}],view:{shapes:[U],holes:[],hid:[]}};
    if(L>max)sp.checks=[{lvl:'warn',txt:'Vendu en longueurs de '+max+' mm : il en faudra plusieurs.'}];
    return sp;
  }
  const n=st.col==='noir'?1:0,nc=n?' noir':'';
  if(st.type==='brk'){
    const r=rexBrkRow(st.brk),[lab,A,B,W,t]=r,[Nx,Nz]=r[9],ref=r[9][2+n],P=[[A,0],[Nx,0],[Nx,t],[t,Nz],[0,Nz],[0,B],[t,B],[A,t]];
    return {norm,key:'REXACC|CAPB|'+ref,desig:'Cache d’équerre '+lab+', '+cn+' (réf. '+prfRef(ref)+')',name:'Cache d’équerre '+lab+nc,reach:Nx,
      mat:REX_MAT.pp,color:col,ops:[{k:'ext',n:'Cache',pl:'XZ',off:-W/2,h:W,loops:[P]}],view:{shapes:[P],holes:[],hid:[[[0,B],[0,0],[A,0]]]},
      info:'Se clipse sur l’équerre '+lab+' (même point d’origine) · hors tout '+stdF(Nx)+' × '+stdF(Nz)+' · '+cn+' · réf. '+prfRef(ref)};
  }
  const r=REX_CAP.find(x=>x[0]===st.sec),[lab,W,H,rr]=r,trou=st.type==='trou',ref=r[(trou?6:4)+n],ph=W===30?9:13,out=rexRect(W,H,rr);
  const ops=[{k:'ext',n:'Cache',pl:'XY',off:0,h:REX_CAP_E,loops:[out]}];
  if(trou)ops.push({k:'ext',n:'Passage',pl:'XY',off:-1,h:REX_CAP_E+2,circ:[[0,0,ph/2]],cut:true});
  return {norm,key:'REXACC|CAP|'+ref,desig:'Cache '+lab+(trou?' avec trou':'')+', '+cn+' (réf. '+prfRef(ref)+')',name:'Cache '+lab+(trou?' avec trou':'')+nc,reach:W/2,
    mat:REX_MAT.pp,color:col,ops,view:{shapes:[out],holes:trou?[rexCirc(0,0,ph/2)]:[],hid:[]},
    info:'Ferme le bout du profilé '+lab+(trou?', passage pour un pied':'')+' · '+cn+' · épaisseur '+REX_CAP_E+' mm (estimée) · réf. '+prfRef(ref)};
}
// ── pieds : tiges [filetage, L, réglage V, acier, inox], semelles [Ø, inox, zamak noir, polyamide], pieds montés [filetage, Ø, L, réf.]
const REX_TIGE=[['M8',75,20,'3842537220','3842536811'],['M12',85,30,'3842537222','3842536812'],['M12',145,80,'3842537224','3842537223'],['M12',200,135,'3842537226','3842537225'],
  ['M16',85,20,'3842537228','3842537227'],['M16',145,80,'3842537230','3842537229'],['M16',200,135,'3842537232','3842537231']];
const REX_SEM=[[29,'3842536694','3842538674','3842538832'],[39,'3842536695','3842538675','3842538833'],[44,'3842536696','3842538676','3842538834'],
  [59,'3842538673','3842538677','3842538835'],[79,'3842537206','3842538678','3842538836']];
const REX_PIED=[['M6',20,41,'3842518743'],['M8',30,65,'3842502257'],['M12',30,72,'3842529025']];
const REX_HEX={M8:[13,4],M12:[19,6],M16:[24,8]}; // clé et épaisseur du contre-écrou (estimées)
function rexFoot(st){
  const inox=st.type==='mod'&&st.mat==='inox',sp={norm:'Rexroth MGE 15.0',view:{shapes:[],holes:[],hid:[]},ops:[],mat:inox?REX_MAT.inox:REX_MAT.acier,color:inox?REX_COL.inox:REX_COL.acier};
  const hexa=(s,z0,h,n)=>{sp.ops.push({k:'ext',n,pl:'XY',off:z0,h,loops:[stdHex(s)]});const c=s/Math.sqrt(3);sp.view.shapes.push([[-c,z0],[c,z0],[c,z0+h],[-c,z0+h]]);};
  if(st.type==='fix'){
    const [M,D,L,ref]=REX_PIED.find(x=>x[0]===st.fix),r=+M.slice(1)/2,top=[[r,L-1],[r-1,L],[0,L]];
    if(M==='M6')sp.prof=[[0,0],[D/2,0],[D/2,6],[r,6]].concat(top);
    else{const [s,m]=REX_HEX[M];sp.prof=[[0,0],[D/2,0],[D/2,3.5],[7,9.4],[r,9.4]].concat(top);hexa(s,9,5.6,'Six pans');hexa(s,(M==='M8'?20:30)-m,m,'Contre-écrou');}
    return Object.assign(sp,{key:'REXACC|FOOT|'+ref,desig:'Pied de réglage '+M+' × '+L+' (réf. '+prfRef(ref)+')',name:'Pied de réglage '+M+' × '+L,reach:D/2,
      info:'Pied monté, base Ø'+D+', hauteur totale '+L+' · se visse dans l’alésage central taraudé '+M+' · réf. '+prfRef(ref)});
  }
  const t=REX_TIGE[+st.tige],[M,L,V]=t,b=REX_SEM.find(x=>String(x[0])===st.D),D=b[0],r=+M.slice(1)/2,[s,m]=REX_HEX[M];
  const r1=t[inox?4:3],r2=b[inox?1:st.mat==='pa'?3:2];
  sp.prof=[[0,0],[D/2,0],[D/2,5],[Math.min(11,D/2-2),18],[r,18],[r,L-1.2],[r-1.2,L],[0,L]];
  hexa(s,17.5,5.5,'Six pans');hexa(s,35-m,m,'Contre-écrou');
  return Object.assign(sp,{key:'REXACC|FOOT|'+r1+'|'+r2,desig:'Pied articulé '+M+' × '+L+', semelle Ø'+D+' (réf. '+prfRef(r1)+' + '+prfRef(r2)+')',name:'Pied articulé '+M+' × '+L+' Ø'+D,reach:D/2,
    info:'Tige '+M+' × '+L+' (réf. '+prfRef(r1)+') et semelle articulée Ø'+D+' en '+(inox?'inox':st.mat==='pa'?'polyamide noir':'zamak noir')+' (réf. '+prfRef(r2)+') · réglage '+V+' mm, articulation 10° · se visse dans l’alésage central taraudé '+M});
}
/* ── raccords articulés (V1.9.1, Fred : « les raccords angulaires, sur axe pour définir un angle ») : catalogue p. 4-2
   à 4-10. Deux étriers identiques, platine et bras arrondis, emboîtés tête-bêche sur un axe. Repère : platine du bas
   en z = 0, axe parallèle à y à la hauteur H ; angle 0 = profilés dans le prolongement, 90 = d'équerre, vers +x.
   [clé, libellé, rainure, largeur W (plan de rotation), profondeur D, hauteur d'axe H, bras e, tête dépassante,
   cran (0 : angle libre), genre, réf., réf. designLINE, matière, levier, préparation du bout du profilé]
   Cotés au catalogue : W, D, H. Relevés sur ses dessins, à l'échelle : bras, têtes. */
const REX_ART=[['20x20','20x20',6,20,20,16,2.7,1.9,0,'std','3842555659','3842555665','alu','',''],
  ['30x30','30x30',8,30,30,25,4.8,0,0,'std','3842502683','3842538683','zamak','','D11'],
  ['30x30v','30x30 verrouillable',8,30,30,29,15,4.5,7.5,'ver','3842562086','','zamak','3842564090',''],
  ['40x40','40x40',10,40,40,34,5,5,0,'std','3842543401','3842538684','alu','',''],
  ['40x40s','40x40 à levier (support)',10,40,40,34,5,5,0,'sup','3842543402','3842538685','alu','3842516847',''],
  ['40x40v','40x40 verrouillable',10,40,40,34,20,5,5,'ver','3842562087','','zamak','3842516847',''],
  ['45x45','45x45',10,45,45,36.5,5.7,5.5,0,'std','3842543403','3842538686','alu','',''],
  ['45x45s','45x45 à levier (support)',10,45,45,36.5,5.7,5.5,0,'sup','3842543404','3842538687','alu','3842538607',''],
  ['45x45v','45x45 verrouillable',10,45,45,36.5,22.5,4.5,5,'ver','3842546564','','zamak','3842538607',''],
  ['45x45z','45x45 zamak, axe à 38 mm',10,45,45,38,5.7,0,0,'std','3842502684','','zamak','3842505144','M12'],
  ['60x45','60x45',10,60,45,45.5,5.9,0,0,'std','3842502688','3842539799','zamak','3842505144','M12'],
  ['60x60','60x60',10,60,60,45.5,5.9,0,0,'std','3842502687','3842539800','zamak','3842505144','M12']];
function rexArtRow(k){return REX_ART.find(r=>r[0]===k)||REX_ART.find(r=>r[0]==='45x45');}
function rexArtGeom(r,a){
  // pièces et aperçu d'un raccord réglé à l'angle a (aussi : FlexLink XCFJ 44)
  const [,,,W,D,H,e,hd,,g]=r,R=W/2,J=0.2,rb=W*0.1,rh=W*0.19;
  // contour tourné de t autour de l'axe ; demi-pièce décrite axe à l'origine, platine en bas
  const rot=(P,t)=>{const c=Math.cos(t*Math.PI/180),s=Math.sin(t*Math.PI/180),f=q=>[+(q[0]*c+q[1]*s).toFixed(6),+(H-q[0]*s+q[1]*c).toFixed(6)];
    return P.map(p=>p[2]?f(p).concat([{c:f(p[2].c),ccw:p[2].ccw}]):f(p));};
  const plat=[[-R,-H],[R,-H],[R,-R-J],[-R,-R-J]],bras=[[-R,-H],[R,-H],[R,0],[0,R,{c:[0,0],ccw:true}],[-R,0,{c:[0,0],ccw:true}]];
  const ops=[],ext=(n,y0,y1,o)=>ops.push(Object.assign({k:'ext',n,pl:'XZ',off:+y0.toFixed(4),h:+(y1-y0).toFixed(4)},o)),d=D/2;
  [[0,1,'fixe'],[180+a,-1,'mobile']].forEach(([t,s,n])=>{
    const arm=(u,v,m)=>ext(m+' '+n,s>0?u:-v,s>0?v:-u,{loops:[rot(bras,t)]});
    ext('Platine '+n,-d,d,{loops:[rot(plat,t)]});
    if(g==='ver')arm(J/2,d,'Bras');else{arm(d-e,d,'Bras extérieur');arm(-(d-e-J),-(d-2*e),'Bras intérieur');}
  });
  const cyl=(n,y0,y1,q)=>ext(n,y0,y1,{circ:[[0,H,q]]});
  if(g==='std')[1,-1].forEach(s=>{cyl('Axe',s>0?d-2*e:-d,s>0?d:-(d-2*e),rb);if(hd)cyl('Tête',s>0?d-0.5:-d-hd,s>0?d+hd:-d+0.5,rh);});
  else{cyl('Axe',-d,d,rb);cyl('Tête',d-0.5,d+hd,rh);}
  const x0=R+W*0.9+D/2,side=(y0,y1,z0,z1)=>[[x0+y0,z0],[x0+y1,z0],[x0+y1,z1],[x0+y0,z1]];
  const view={shapes:[rot(bras,0),rot(bras,180+a),side(-d,d,0,H-R),side(-d,d,H+R,2*H),side(d-e,d,H-R,H+R),side(-d,-d+e,H-R,H+R)],holes:[rexCirc(0,H,rb)],hid:[]};
  return {ops,view};
}
function rexArt(st){
  const r=rexArtRow(st.type),[,lab,slot,W,,H,,,cran,,r1,r2,mat,lev,prep]=r,R=W/2,dl=st.four==='dl'&&!!r2,ref=dl?r2:r1;
  const a=+(cran?st.cran:st.ang)||0,{ops,view}=rexArtGeom(r,a);
  const A=stdF(Math.abs(a)),sg=a<0?'−':'',nm='Raccord articulé '+lab;
  const sp={key:'REXACC|ART|'+ref+'|'+a,norm:'Rexroth MGE 15.0',desig:nm+' à '+sg+A+'° (réf. '+prfRef(ref)+')',name:nm+' à '+sg+A+'°',reach:R,
    mat:REX_MAT[mat],color:dl?REX_COL.dl:REX_COL.alu,ops,view,art:{nom:nm,a,H,prep},
    info:nm+', rainure '+slot+' · réglé à '+sg+A+'° (0 = profilés dans le prolongement, 90 = d’équerre) · '+(cran?'denture par crans de '+stdF(cran)+'°':'angle libre, graduation de 15°')+
      ' · axe à '+stdF(H)+' mm de chaque profilé · '+(prep==='M12'?'tarauder M12 le bout du profilé':prep==='D11'?'percer Ø11 au bout du profilé, connecteur 3 842 555 590 à ajouter':'vis autotaraudeuse au bout du profilé, aucun usinage')+
      ' · visserie fournie (non dessinée)'+(lev?' · levier de serrage en option : réf. '+prfRef(lev):'')+' · réf. '+prfRef(ref)};
  return sp;
}
function rexArtCrans(st){const c=rexArtRow(st.type)[8]||15,o=[];for(let v=-90;v<=90+1e-9;v+=c)o.push([String(v),stdF(v)+'°']);return o;}
// ── onglets de la fenêtre « Profilés et accessoires »
STD_CATS.push(
  {k:'rexBrk',lab:'Équerres',grp:'prof',fields:[
    {k:'slot',lab:'Rainure',opts:()=>REX_SLOTS,def:()=>'10'},
    {k:'type',lab:'Équerre',opts:st=>REX_BRK.filter(r=>r[8][st.slot]).map(r=>[r[0],r[0]]),def:st=>({6:'20x20',8:'30x30',10:'45x45'})[st.slot]},
    {k:'four',lab:'Fourniture',opts:st=>{const f=rexBrkRow(st.type)[8][st.slot];return Object.keys(REX_FOUR).filter(k=>f[k]).map(k=>[k,REX_FOUR[k]]);},def:()=>'kit'}],gen:rexBrk},
  {k:'rexInb',lab:'Équerres intérieures',grp:'prof',fields:[
    {k:'type',lab:'Rainures (traverse / montant)',opts:()=>REX_INB.map(r=>[r[0],r[0]+(r[9]?' — sous la traverse':'')]),def:()=>'10 / 10'}],gen:rexInb},
  {k:'rexArt',lab:'Raccords articulés',grp:'prof',fields:[
    {k:'slot',lab:'Rainure',opts:()=>REX_SLOTS,def:()=>'10'},
    {k:'type',lab:'Raccord',opts:st=>REX_ART.filter(r=>String(r[2])===st.slot).map(r=>[r[0],r[1]]),def:st=>({6:'20x20',8:'30x30',10:'45x45'})[st.slot]},
    {k:'ang',lab:'Angle (°) : 0 = en ligne, 90 = d’équerre',show:st=>!rexArtRow(st.type)[8],num:{min:-90,max:90,step:1},opts:()=>[['45','45']],def:()=>'45'},
    {k:'cran',lab:'Angle, par crans : 0 = en ligne, 90 = d’équerre',show:st=>!!rexArtRow(st.type)[8],opts:rexArtCrans,def:()=>'45'},
    {k:'four',lab:'Finition',opts:st=>[['std','Standard']].concat(rexArtRow(st.type)[11]?[['dl','designLINE (peint)']]:[]),def:()=>'std'}],gen:rexArt},
  {k:'rexNut',lab:'Écrous et boulons',grp:'prof',fields:[
    {k:'type',lab:'Type',opts:()=>Object.keys(REX_NUT).map(k=>[k,REX_NUT[k].lab]),def:()=>'tnut'},
    {k:'mat',lab:'Matière',opts:st=>[['acier','Acier zingué'],['inox','Inox']].filter(m=>REX_NUT[st.type][m[0]]),def:()=>'acier'},
    {k:'slot',lab:'Rainure',opts:st=>REX_SLOTS.filter(s=>REX_NUT[st.type][st.mat][s[0]]),def:()=>'10'},
    {k:'size',lab:'Filetage',opts:rexNutOpts,def:st=>{const o=rexNutOpts(st);return (o.find(x=>/^M8(x25)?$/.test(x[0]))||o[o.length-1])[0];}}],gen:rexNut},
  {k:'rexCap',lab:'Caches',grp:'prof',fields:[
    {k:'type',lab:'Cache',opts:()=>[['bout','De bout de profilé'],['trou','De bout de profilé, avec trou'],['brk','D’équerre'],['strip','Couvre-rainure']],def:()=>'bout'},
    {k:'sec',lab:'Profilé',show:st=>st.type==='bout'||st.type==='trou',opts:st=>REX_CAP.filter(r=>st.type!=='trou'||r[6]).map(r=>[r[0],r[0]]),def:()=>'45x45'},
    {k:'brk',lab:'Équerre',show:st=>st.type==='brk',opts:()=>REX_BRK.filter(r=>r[9]).map(r=>[r[0],r[0]]),def:()=>'45x45'},
    {k:'slot',lab:'Rainure',show:st=>st.type==='strip',opts:()=>REX_SLOTS,def:()=>'10'},
    {k:'col',lab:'Couleur',opts:st=>(st.type==='strip'?Object.keys(REX_STRIP[st.slot]):['gris','noir']).map(k=>[k,REX_RAL[k][0]]),def:()=>'gris'},
    {k:'len',lab:'Longueur coupée L (mm)',show:st=>st.type==='strip',num:{min:10,max:10000,step:1},opts:()=>[['500','500']],def:()=>'500'}],gen:rexCap},
  {k:'rexFoot',lab:'Pieds',grp:'prof',fields:[
    {k:'type',lab:'Pied',opts:()=>[['mod','Articulé : tige + semelle'],['fix','Monté, petit modèle']],def:()=>'mod'},
    {k:'fix',lab:'Modèle',show:st=>st.type==='fix',opts:()=>REX_PIED.map(r=>[r[0],r[0]+' × '+r[2]+', base Ø'+r[1]]),def:()=>'M8'},
    {k:'tige',lab:'Tige',show:st=>st.type==='mod',opts:()=>REX_TIGE.map((r,i)=>[String(i),r[0]+' × '+r[1]+' (réglage '+r[2]+' mm)']),def:()=>'1'},
    {k:'D',lab:'Semelle',show:st=>st.type==='mod',opts:()=>REX_SEM.map(r=>[String(r[0]),'Ø'+r[0]]),def:()=>'44'},
    {k:'mat',lab:'Matière',show:st=>st.type==='mod',opts:()=>[['zn','Tige acier, semelle zamak noir'],['pa','Tige acier, semelle polyamide'],['inox','Tout inox']],def:()=>'zn'}],gen:rexFoot});
Object.assign(STD_IC_CAT,{rexBrk:'rexBrk',rexArt:'rexArt',rexInb:'rexInb',rexNut:'rexNut',rexCap:'rexCap',rexFoot:'rexFoot'});
// Dessin (24 × 24) d'une famille d'accessoires, d'après la clé REXACC|… de la fiche
function rexIcKind(k){const t=k.split('|')[1];return t==='BRK'?'rexBrk':t==='INB'?'rexInb':t==='ART'?'rexArt':t==='NUT'?'rexNut':t==='FOOT'?'rexFoot':t==='HNG'?'rexHinge':t==='HDL'?'rexHandle':t==='LCK'?'rexLock':'rexCap';}
function rexIcBody(kind,S,E,fS,fV,dS){
  const p=(d,f)=>'<path d="'+d+'" fill="'+f+'" '+E+'/>';
  switch(kind){
    case 'rexBrk':return {d:dS,b:p('M3.5 20.5V3.5H6.2L20.5 17.8V20.5Z',fS)+p('M6.2 7.4V17.8H16.6Z','#eef1f4')+p('M9.5 17.8H13V20.5H9.5Z',S.hole)+p('M3.5 11H6.2V14.5H3.5Z',S.hole)};
    case 'rexInb':return {d:dS,b:p('M3 3.5H21V9H9V21H3Z',fS)+'<path d="M6 9V21M9 6.2H21" stroke="#56616e" stroke-width=".7" fill="none"/>'+stdIcEll(16,4.9,1.7,.9,S.hole)+stdIcEll(4.6,15.5,.9,1.7,S.hole)};
    case 'rexArt':return {d:dS,b:p('M3.5 21.5V14.5A4.5 4.5 0 0 1 12.5 14.5V21.5Z',fS)+p('M4.8 11.3L14.6 1.5L21 7.9L11.2 17.7A4.5 4.5 0 0 1 4.8 11.3Z',fV)+stdIcEll(8,14.5,1.8,1.8,S.hole)};
    case 'rexNut':return {d:dS,b:p('M8 5H16V9.5H21V13L17 17.5H7L3 13V9.5H8Z',fS)+'<path d="M10 5V17.5M14 5V17.5" stroke="#56616e" stroke-width=".8" stroke-dasharray="2 1.2" fill="none"/>'};
    case 'rexCap':return {d:'',b:'<rect x="5.5" y="3.5" width="15" height="15" rx="2" fill="#6f747a" '+E+'/><rect x="3.5" y="5.5" width="15" height="15" rx="2" fill="#a9adb2" '+E+'/>'};
    case 'rexHinge':return {d:dS,b:p('M2.5 5H10V19H2.5Z',fS)+p('M14 5H21.5V19H14Z',fS)+p('M9.8 3.5H14.2V20.5H9.8Z',fV)+'<path d="M9.8 9H14.2M9.8 15H14.2" stroke="#56616e" stroke-width=".8"/>'+[8.5,15.5].map(y=>stdIcEll(5.8,y,1.2,1.2,S.hole)+stdIcEll(18.2,y,1.2,1.2,S.hole)).join('')};
    case 'rexHandle':return {d:dS,b:p('M2.5 19V9.5Q2.5 5 7 5H17Q21.5 5 21.5 9.5V19H17V10.5Q17 9.5 16 9.5H8Q7 9.5 7 10.5V19Z','#6f747a')};
    case 'rexLock':return {d:dS,b:p('M3.5 4H13.5V20H3.5Z',fS)+p('M7 8.5H20.5V11.5H10V13H7Z','#4a4f56')+stdIcEll(8.5,16.2,1.4,1.4,S.hole)};
    case 'rexFoot':return {d:dS,b:p('M10.6 2.5H13.4V15H10.6Z',fS)+p('M8.6 8.2H15.4V10.6H8.6Z',fV)+p('M4 21.5V19L9.5 14.2H14.5L20 19V21.5Z','#4a4f56')};
  }
  return null;
}
