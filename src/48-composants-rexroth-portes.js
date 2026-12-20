// ===================== COMPOSANTS : PORTES REXROTH (charnières, poignées, fermetures) =====================
/* V1.14.0 (Fred : « Oui, il faut ajouter celles de Rexroth », « idem pour les poignées de porte et autre
   bloquage de porte »). Catalogue MGE 15.0, p. 8-3 à 8-25 et 9-6 à 9-8. Trois onglets de plus dans
   « Profilés et accessoires », même patron que 48-composants-rexroth-accessoires ; tracé : aides flxX, flxY, flxZ
   (48-composants-rexroth-flexlink). Repères :
   - charnière : posée sur la face des deux profilés (z = 0), axe de rotation parallèle à y à x = 0, au milieu du jeu ;
     petit profilé (P1) du côté −x ;
   - poignée : pieds sur la face du profilé (z = 0), longueur selon x ;
   - fermeture : hauteur selon y (le long du montant), z = 0 sur la face du profilé, x = 0 au milieu du jeu ou sur
     l'axe de la poignée. Chaque fiche dit ce qui n'est pas coté au catalogue. */
const REX_JEU=5; // jeu entre les deux profilés, le même pour toutes les charnières Rexroth à cote fixe
/* types : t épaisseur d'aile, H hauteur hors tout, len longueur selon y, N charge par charnière, feuille
   P → [largeur d'aile depuis l'axe, entraxe axe-vis ou bornes de la lumière] */
const REX_HNG={
  alu:{lab:'Aluminium',name:'Charnière alu',t:5,H:12,len:45,N:300,mat:'alu',col:0xc4c3bd,W:{20:[20,12.5],30:[28,17.5],40:[37,22.5],45:[40,25]},ys:[-11.5,11.5],d:{20:4.5,0:6.6},
    refs:{'20/20':'3842544525','20/30':'3842544526','30/30':'3842544527','30/40':'3842544528','30/45':'3842544529','40/40':'3842544530','45/45':'3842544531'}},
  lift:{lab:'Dégondable LIFTOFF',name:'Charnière dégondable',t:5,H:12,len:45,N:300,mat:'alu',col:REX_COL.dl,W:{20:[20,12.5],30:[28,17.5],40:[37,22.5],45:[40,25]},ys:[0],d:{20:4.5,0:6.5},
    refs:{'20/20':['3842543334','3842543327'],'20/30':['3842543333','3842543326'],'30/30':['3842543332','3842543325'],'30/40':['3842543331','3842543324'],'30/45':['3842543330','3842543323'],'40/40':['3842543329','3842543322'],'45/45':['3842543328','3842543321']}},
  pa:{lab:'Polyamide',name:'Charnière polyamide',t:8.4,H:18,len:40,N:150,mat:'pa',col:REX_RAL.gris[1],W:{30:[30,17.5],'40-50':[39,[22.5,27.5]],45:[45,25],60:[60,32.5]},ys:[0],d:{0:6.6},
    refs:{'30/30':'3842554458','30/40-50':'3842554460','30/45':'3842554462','30/60':'3842554464','40-50/40-50':'3842554466','45/45':'3842554468','45/60':'3842554470','60/60':'3842554472'}},
  inox:{lab:'Inox, profilé de 20',name:'Charnière inox',t:2,H:8.2,len:40,N:300,mat:'inox',col:REX_COL.inox,W:{20:[20,12]},ys:[-12,12],d:{0:4.1},jeu:4.2,refs:{'20/20':'3842535684'}},
  dbl:{lab:'Double, polyamide (deux portes sur un montant)',name:'Charnière double',N:150,mat:'pa',col:REX_RAL.gris[1],refs:{'30/30':'3842564133','45/45':'3842564130'}},
  gros:{lab:'Porte lourde, dégondable',name:'Charnière porte lourde',N:300,mat:'zamak',col:0xa9adb2,refs:{'30/30':'3842555572','30/45-60':'3842555574','45-60/45-60':'3842555576'}},
  regl:{lab:'Porte lourde, réglable',name:'Charnière réglable',N:300,mat:'alu',col:REX_COL.alu,refs:{'30 à 50':'3842544562'}}};
function rexCharnon(A,B,t,r,x0){
  // section d'une charnière en une pièce : deux ailes et le charnon, rond de rayon r tangent à la face
  const x=x0||0,k=+Math.sqrt(r*r-(t-r)*(t-r)).toFixed(6),a=[[x-A,0],[x+B,0],[x+B,t],[x+k,t],[x-k,t,{c:[x,r],ccw:true}],[x-A,t]];return a;
}
function rexJoints(r,t,ys,len,x){ // traits entre les charnons : gorges de 0,4 mm, au-dessus des ailes
  const q=r-0.8,z=t+0.3,k=+Math.sqrt(q*q-(z-r)*(z-r)).toFixed(6),c=x||0;
  return ys.map(y=>flxY('Joint de charnon',y*len-0.2,y*len+0.2,[[[c-r-1,z],[c-k,z],[c+k,z,{c:[c,r],ccw:false}],[c+r+1,z],[c+r+1,2*r+1],[c-r-1,2*r+1]]],[],true));
}
function rexHinge(st){
  const T=REX_HNG[st.type],P=st.P,g=st.type==='lift',R=T.refs[P],ref=g?R[st.side==='g'?1:0]:R,[p1,p2]=P.split('/'),ops=[],est=[];
  let reach=30,more='';
  if(T.W){
    const a=T.W[p1],b=T.W[p2],r=T.H/2;reach=b[0];
    ops.push(flxY('Charnière',-T.len/2,T.len/2,[rexCharnon(a[0],b[0],T.t,r)]),...rexJoints(r,T.t,g?[0]:[-1/6,1/6],T.len));
    const C=[],L=[];[[p1,a[1],-1],[p2,b[1],1]].forEach(([p,c,s])=>{const d=T.d[p]||T.d[0];T.ys.forEach(y=>Array.isArray(c)?L.push(flxObl(s*(c[0]+c[1])/2,y,d,c[1]-c[0])):C.push([s*c,y,d/2]));});
    ops.push(flxZ('Trous',-1,T.t+1,L,C,true));
    if(g)more=' · se dégonde vers le haut, modèle '+(st.side==='g'?'gauche':'droite');
  }else if(st.type==='dbl'){
    const [A,B,c]=p1==='30'?[30,35,17.5]:[45,50,25],m=B/2,k=+Math.sqrt(81-0.36).toFixed(6);reach=m+A;
    ops.push(flxY('Charnière',-20,20,[[[-m-A,0],[m+A,0],[m+A,8.4],[m+k,8.4],[m-k,8.4,{c:[m,9],ccw:true}],[-m+k,8.4],[-m-k,8.4,{c:[-m,9],ccw:true}],[-m-A,8.4]]]),
      ...rexJoints(9,8.4,[-1/6,1/6],40,-m),...rexJoints(9,8.4,[-1/6,1/6],40,m),flxZ('Trous',-1,10,[],[[-m-c,0,3.3],[0,0,3.3],[m+c,0,3.3]],true));
    more=' · montant fixe au milieu (x = 0), une porte de chaque côté';
  }else if(st.type==='gros'){
    const a=p1==='30'?32.5:45,b=p2==='30'?32.5:45,t=5.5,k=+Math.sqrt(81-12.25).toFixed(6);reach=b;est.push('épaisseur des ailes, diamètre du charnon');
    ops.push(flxY('Aile basse',-53,0,[[[-a,0],[0,0],[-k,t,{c:[0,9],ccw:true}],[-a,t]]]),flxY('Aile haute',0,53,[[[b,0],[b,t],[k,t],[0,0,{c:[0,9],ccw:true}]]]),...rexJoints(9,t,[0],1));
    more=' · se dégonde vers le haut · vis cachées sous un capot';
  }else{
    const t=5.7,g0=[[-42.5,0],[0,0],[9,9,{c:[0,9],ccw:true}],[9,11],[-9,11,{c:[0,11],ccw:true}],[-9,t],[-42.5,t]],d0=[[42.5,0],[42.5,t],[9,t],[9,11],[-9,11,{c:[0,11],ccw:true}],[-9,9],[0,0,{c:[0,9],ccw:true}]];
    est.push('épaisseur des ailes');reach=42.5;
    ops.push(flxY('Aile à lumières',-51,0,[g0]),flxY('Aile',0,51,[d0]),flxZ('Trous',-1,t+1,[],[[32.5,11,4.05],[32.5,41,4.05]],true),flxZ('Lumières',-1,t+1,[flxObl(-32.5,-11,8.1,14),flxObl(-32.5,-41,8.1,14)],[],true));
  }
  const reg=st.type==='regl',lab=P.replace('-',' ou '),nm=T.name+' '+(st.type==='dbl'?p1+'/'+p1+'/'+p1:P)+(g?st.side==='g'?' gauche':' droite':''),jeu=T.jeu||REX_JEU;
  return {key:'REXACC|HNG|'+ref,norm:'Rexroth MGE 15.0',desig:nm+' (réf. '+prfRef(ref)+')',name:nm,reach,mat:T.mat==='pa'?FLX_MAT.pa:REX_MAT[T.mat],color:T.col,ops,view:flxView(ops),
    info:(reg?'Profilés de 30 à 50':'Profilés de '+lab.replace('/',' et '))+' · jeu '+(reg?'réglable de 6 à 20':'de '+stdF(jeu))+' mm entre les profilés'+(reg?'':', axe au milieu')+' · '+T.N+' N par charnière'+more+
      ' · visserie fournie (non dessinée)'+(est.length?' · non coté au catalogue, estimé d’après le dessin : '+est.join(', '):'')+' · réf. '+prfRef(ref)};
}
// ── poignées
const REX_HDL={
  p6:{lab:'Étrier 112 mm, rainure 6',name:'Poignée étrier 112',refs:{gris:'3842554716'},i:'entraxe 89,9 · à commander : 2 coulisseaux M3 et 2 vis M3×8'},
  p133:{lab:'Étrier 133 mm, rainure 8 ou 10',name:'Poignée étrier 133',refs:{gris:'3842554718',noir:'3842525481'},L:133,H:50},
  p195:{lab:'Étrier 195 mm, rainure 8 ou 10',name:'Poignée étrier 195',refs:{gris:'3842554720',noir:'3842525767'},L:195,H:58},
  sec:{lab:'Poignée de sécurité, tube Ø28, rainure 10',name:'Poignée de sécurité',refs:{gris:'3842555564'},i:'évite de se coincer les doigts · entraxe 200, longueur 235 · visserie fournie (non dessinée)',est:'forme des supports'}};
function rexHandle(st){
  const T=REX_HDL[st.type],ref=T.refs[st.col]||T.refs.gris,c=REX_RAL[T.refs[st.col]?st.col:'gris'],noir=st.col==='noir'&&T.refs.noir,ops=[];let i=T.i,est=T.est||'section de la barre',reach=66;
  if(st.type==='sec'){
    const S=[[-18,0],[18,0],[18,28],[32,45],[62,45],[62,80],[20,80],[-18,40]];reach=118;
    ops.push(flxX('Support',-117.5,-82.5,[S]),flxX('Support',82.5,117.5,[S]),flxX('Tube',-84,84,[],[[44,62.5,14]]));
  }else if(st.type==='p6'){
    reach=56;est='forme de l’arche';
    ops.push(flxY('Poignée',-9.3,9.3,[[[-56.25,0],[-35,0],[-31,20],[31,20],[35,0],[56.25,0],[56.25,2.6],[40,25.2],[-40,25.2],[-56.25,2.6]]]),
      flxZ('Trous',-1,3,[],[[-44.95,0,1.6],[44.95,0,1.6]],true),flxZ('Logements de vis',2.6,30,[],[[-44.95,0,3.2],[44.95,0,3.2]],true));
  }else{
    const a=T.L/2,H=T.H,r=14,q=6,b=10,w=17,e=noir&&T.L===133?58:(T.L===133?117:179)/2;reach=a;
    ops.push(flxY('Poignée',-13,13,[[[-a,0],[-a+w,0],[-a+w,H-b-q],[-a+w+q,H-b,{c:[-a+w+q,H-b-q],ccw:false}],[a-w-q,H-b],[a-w,H-b-q,{c:[a-w-q,H-b-q],ccw:false}],[a-w,0],[a,0],[a,H-r],[a-r,H,{c:[a-r,H-r],ccw:true}],[-a+r,H],[-a,H-r,{c:[-a+r,H-r],ccw:true}]]]),
      flxZ('Trous',-1,H+1,[],[[-e,0,3.2],[e,0,3.2]],true),flxZ('Logements de vis',9,H+1,[],[[-e,0,5.5],[e,0,5.5]],true));
    i='entraxe '+stdF(2*e)+', hauteur '+H+' · à commander : 2 écrous marteau M6 et 2 vis M6'+(noir?' · version antistatique':'');
  }
  return {key:'REXACC|HDL|'+ref,norm:'Rexroth MGE 15.0',desig:T.name+', '+c[0]+' (réf. '+prfRef(ref)+')',name:T.name+(noir?' noire':''),reach,mat:st.type==='sec'?REX_MAT.alu:FLX_MAT.pa,color:c[1],ops,view:flxView(ops),
    info:T.lab+' · '+i+' · non coté au catalogue, estimé d’après le dessin : '+est+' · réf. '+prfRef(ref)};
}
// ── serrures, loqueteaux
function rexBequille(x,y,z0,z1,L,s){
  // béquille : col rond puis levier de longueur L vers +x ; s = −1 : de l'autre côté de la porte
  const q=s||1,u=P=>q>0?P:P.map(p=>[p[0],-p[1]]).reverse(),a=Math.min(q*(z0-1),q*(z1-6)),b=Math.max(q*(z0-1),q*(z1-6));
  return [flxZ('Col de poignée',a,b,[],[[x,y,9]]),flxY('Poignée',y-8,y+8,[u([[x-11,z1-13],[x+L-14,z1-9],[x+L,z1-18],[x+L,z1-9],[x+L-11,z1],[x-11,z1]])])];
}
const REX_LCK={
  std:{lab:'Serrure à béquille, profilés 30 et 45',name:'Serrure à béquille',v:{std:'3842525821',meme:'3842525822'},mat:'alu',jeu:5,porte:'battante ou coulissante',reach:60,
    g:()=>[flxZ('Boîtier',0,29,[rexRect(95,65,4).map(p=>rexMv(p,0.8,0))]),...rexBequille(0,0,29,72,105.7)],est:'forme de la béquille'},
  carre:{lab:'Serrure à clé double panneton, profilés 30 et 45',name:'Serrure à clé double panneton',v:{cle:'3842525823'},mat:'alu',jeu:5,porte:'battante ou coulissante',reach:48,
    g:()=>[flxZ('Boîtier',0,29,[rexRect(95,65,4).map(p=>rexMv(p,0.8,0))]),flxZ('Barillet',28,36,[],[[0,0,14]])],est:'diamètre du barillet'},
  wg:{lab:'Serrure à loquet 30×90, cadre 30x30WG',name:'Serrure à loquet 30x90',v:{std:'3842522479',meme:'3842571998'},mat:'zamak',porte:'battante',reach:45,i:'se visse contre le flanc du profilé',
    g:()=>[flxZ('Boîtier',0,30,[rexRect(22,90,3)]),flxZ('Barillet',29,36,[],[[0,0,10.5]]),flxZ('Loquet',7,10,[[[0,-7.75],[0,7.75],[-17.25,7.75],[-17.25,-7.75,{c:[-17.25,0],ccw:true}]]]),
      flxX('Trous',-12,12,[],[[-33,10,3.2],[33,10,3.2]],true)]},
  eco:{lab:'Serrure pour porte coulissante EcoSafe',name:'Serrure de porte coulissante',v:{std:'3842525946',meme:'3842525947'},mat:'alu',porte:'coulissante',reach:55,
    g:()=>[flxZ('Gâche',0,35,[flxR(-45,-55,0,55)]),flxZ('Serrure',5,35,[flxR(-1,-55,20,55)]),...rexBequille(10,0,35,77,95)],est:'partage entre gâche et serrure, forme de la béquille'},
  bat:{lab:'Serrure pour porte battante, entraxe 40, 45 ou 50',name:'Serrure de porte battante',v:{std:'3842530353',meme:'3842530352'},mat:'zamak',col:0x232427,jeu:'1 à 3',porte:'battante',reach:45,i:'se verrouille en claquant · percer les profilés à Ø6,4',
    g:()=>[flxY('Gâche',-40,40,[[[-36,0],[-1,0],[-1,20],[-24,20],[-36,12]]]),flxY('Serrure',-37.5,37.5,[[[1,0],[40,0],[40,21],[52,24],[52,28],[40,31],[8,31],[-16,24],[-16,19],[1,19]]]),flxZ('Barillet',30,33,[],[[22,0,9]])],est:'forme du capot'},
  multi:{lab:'Serrure « Multi Use » à béquille',name:'Serrure Multi Use',v:{std:'3842548971',meme:'3842548970'},mat:'zamak',jeu:5,porte:'battante ou coulissante',reach:60,i:'sans usinage des profilés',
    g:()=>[flxZ('Boîtier',0,33,[flxR(-33,-27.5,52,27.5)]),...rexBequille(0,0,33,73,104.5)],est:'forme de la béquille'},
  multic:{lab:'Serrure « Multi Use » à clé double panneton',name:'Serrure Multi Use à clé double panneton',v:{cle:'3842548965'},mat:'zamak',jeu:5,porte:'battante ou coulissante',reach:45,i:'sans usinage des profilés',
    g:()=>[flxZ('Boîtier',0,33,[flxR(-33,-27.5,52,27.5)]),flxZ('Empreinte',25,34,[],[[0,0,5.5]],true)],est:'diamètre de l’empreinte'},
  comp:{lab:'Serrure « Compact » pour porte battante',name:'Serrure Compact',v:{std:'3842553640',meme:'3842553639'},mat:'alu',jeu:5,porte:'battante',reach:55,i:'sans usinage des profilés · ouverture de secours de l’intérieur en option',
    g:()=>[flxY('Gâche',-49.75,49.75,[[[-29,0],[1,0],[1,44],[-29,36]]]),flxY('Serrure',-49.75,49.75,[[[0,0],[57.5,0],[57.5,38],[77,42],[77,46],[57.5,46],[0,46]]]),flxZ('Barillet',45,48.5,[],[[25,0,9]])],est:'forme du capot'},
  sec:{lab:'Ouverture de secours pour serrure « Compact »',name:'Ouverture de secours',v:{sec:'3842554134'},mat:'pa',col:REX_RAL.rouge[1],reach:28,i:'bouton poussoir rouge, déverrouille de l’intérieur',
    g:()=>[flxZ('Platine',0,6,[rexRect(56,42,8)]),flxZ('Bouton',5,51,[rexRect(50,38,10)])],est:'diamètre du bouton'},
  coffre:{lab:'Serrure en coffre, béquille des deux côtés',name:'Serrure en coffre',v:{batt:'3842554150',coul:'3842554151'},mat:'pa',col:REX_RAL.gris[1],jeu:5,reach:130,i:'prévue pour un cylindre du commerce 27,5/27,5 (non fourni)',
    g:()=>[flxZ('Coffre',-16,16,[[[-32,-130],[28,-130],[45,-101],[131,-101],[131,101],[45,101],[28,130],[-32,130]]]),...rexBequille(70,17,16,97,120),...rexBequille(70,17,16,85,120,-1),flxZ('Passage de cylindre',-17,17,[],[[70,-60,8.5]],true)],est:'contour du coffre, place de la béquille et du cylindre'},
  mort:{lab:'Serrure à larder, profilé de 45 et plus',name:'Serrure à larder',v:{mort:'3842538241'},mat:'acier',jeu:7,porte:'battante',reach:135,i:'profilé à fraiser · prévue pour un cylindre du commerce 35/35 (non fourni) · béquilles à part',
    g:()=>[flxZ('Têtière',-12,12,[flxR(0,-153,3,117)]),flxZ('Coffre',-8,8,[flxR(2,-122,40,77)]),flxZ('Pêne demi-tour',-6,6,[[[-7,28],[-4,28],[1,28],[1,46],[-4,46]]]),flxZ('Pêne dormant',-4,4,[flxR(-7,-74,1,-38)]),
      flxZ('Carré de béquille',-9,9,[flxR(19.5,-4,27.5,4)],[],true),flxZ('Passage de cylindre',-9,9,[],[[23.5,-92,8.5]],true),flxX('Trous',-1,4,[],[[-146,0,2.75],[110,0,2.75]],true)],est:'contour du coffre, place des pênes'},
  beq:{lab:'Béquilles pour serrure à larder',name:'Béquilles',v:{bb:'3842553631',bp:'3842553630'},mat:'alu',reach:60,i:'dessinées pour un profilé de 45 ; rosaces de cylindre fournies, non dessinées',
    g:v=>[flxZ('Carré',-30,30,[flxR(-4,-4,4,4)]),flxZ('Rosace',22.5,32.5,[flxR(-15,-33.5,15,33.5)]),flxZ('Rosace',-32.5,-22.5,[flxR(-15,-33.5,15,33.5)]),...rexBequille(0,0,32.5,77.5,105,-1),
      ...(v==='bb'?rexBequille(0,0,32.5,77.5,105):[flxY('Bras',-8,8,[[[-9,31],[9,31],[9,44],[65,82],[54,94],[-9,52]]]),flxY('Pommeau',-25,25,[],[[58,85,25]])])],est:'forme des béquilles'},
  bille:{lab:'Loqueteau à bille',name:'Loqueteau à bille',v:{gris:'3842555570',noir:'3842524986'},mat:'pa',col:REX_RAL.gris[1],jeu:2,porte:'battante ou coulissante',reach:38,i:'retient la porte avec 40 N · toutes rainures · vis et écrous à commander',
    g:()=>{const L=(s,n)=>[flxZ(n,0,7,[flxObl(s*19.5,28.5,17,20)]),flxZ(n,0,7,[flxObl(s*19.5,-28.5,17,20)]),flxZ(n,0,7,[s<0?flxR(-18,-28,-1,28):flxR(1,-28,18,28)])];
      return [...L(-1,'Platine gauche'),flxY('Bras',-19.5,19.5,[[[-17,6],[-2,6],[-2,9],[9,9],[9,20],[2,20]]],[]),flxY('Rouleau',-19.5,19.5,[],[[9,15,7]]),...L(1,'Platine droite'),flxY('Fourche',15,19.5,[flxR(4,6,14,15)]),flxY('Fourche',-19.5,-15,[flxR(4,6,14,15)]),
        flxZ('Lumières',-1,8,[[-1,1],[1,1],[-1,-1],[1,-1]].map(q=>flxObl(q[0]*19.5,q[1]*28.5,5.5,19)),[],true)];},est:'forme du bras'},
  bille2:{lab:'Loqueteau à double bille avec capot, rainure 10',name:'Loqueteau à double bille',v:{b2:'3842558570'},mat:'zamak',col:REX_COL.dl,porte:'battante',reach:40,i:'retient la porte avec 40 N · entraxe des montants 30 à 55 · loqueteau caché sous le capot, non dessiné',
    g:()=>[flxY('Capot',-40,40,[[[-40,0],[40,0],[40,5],[24,5],[10,18],[-34,18]]]),flxZ('Trous',-1,6,[],[[30,-30,2.75],[30,30,2.75]],true)]},
  mag:{lab:'Loqueteau magnétique, rainure 8 ou 10',name:'Loqueteau magnétique 8/10',v:{m:'3842555568'},mat:'pa',col:REX_RAL.gris[1],reach:24,i:'retient la porte avec 40 N · contreplaque 14×41×2 fournie, non dessinée · vis et écrous à commander',
    g:()=>[flxZ('Platine',0,8,[flxR(-14.25,-24,14.25,24)]),flxZ('Aimant',7,21,[flxR(-5,-12,14.25,12)]),flxZ('Lumières',-1,9,[flxObl(0,17.5,5.3,10.5),flxObl(0,-17.5,5.3,10.5)],[],true)],est:'épaisseur de la platine, largeur de l’aimant'},
  mag6:{lab:'Loqueteau magnétique, rainure 6',name:'Loqueteau magnétique 6',v:{m:'3842558323'},mat:'pp',col:0xeceeec,reach:23,i:'retient la porte avec 20 N · contreplaque, équerre et visserie fournies, non dessinées',
    g:()=>[flxZ('Platine',0,4,[flxR(-7.4,-22.65,7.4,22.65)]),flxZ('Aimant',3,13,[flxR(-7.4,-14,7.4,14)]),flxZ('Lumières',-1,5,[flxObl(0,18.375,3.2,4),flxObl(0,-18.375,3.2,4)],[],true)],est:'épaisseur de la platine, lumières'}};
function rexMv(p,x,y){return p[2]?[p[0]+x,p[1]+y,{c:[p[2].c[0]+x,p[2].c[1]+y],ccw:p[2].ccw}]:[p[0]+x,p[1]+y];}
const REX_LCK_V={std:'Clés différentes d’une serrure à l’autre',meme:'Toutes les serrures avec la même clé',cle:'Clé double panneton',sec:'Bouton rouge',batt:'Porte battante',coul:'Porte coulissante',mort:'Sans cylindre ni béquilles',
  bb:'Béquille des deux côtés',bp:'Béquille et pommeau',gris:'Gris signal (RAL 7004)',noir:'Noir, antistatique',b2:'Avec capot',m:'Avec contreplaque'};
function rexLock(st){
  const T=REX_LCK[st.type],ref=T.v[st.v],ops=T.g(st.v),V=Object.keys(T.v).length>1?{meme:' même clé',coul:' porte coulissante',batt:' porte battante',bb:' des deux côtés',bp:' et pommeau',noir:' noir'}[st.v]||'':'';
  return {key:'REXACC|LCK|'+ref,norm:'Rexroth MGE 15.0',desig:T.name+V+' (réf. '+prfRef(ref)+')',name:T.name+V,reach:T.reach,mat:T.mat==='pa'?FLX_MAT.pa:REX_MAT[T.mat],color:st.v==='noir'?REX_RAL.noir[1]:T.col!=null?T.col:REX_COL.alu,ops,view:flxView(ops),
    info:T.lab+' · '+REX_LCK_V[st.v].replace(/^./,c=>c.toLowerCase())+(T.porte?' · porte '+T.porte:'')+(T.jeu?' · jeu de '+T.jeu+' mm entre les profilés':'')+(T.i?' · '+T.i:' · visserie fournie (non dessinée)')+
      (T.est?' · non coté au catalogue, estimé d’après le dessin : '+T.est:'')+' · réf. '+prfRef(ref)};
}
STD_CATS.push(
  {k:'rexHinge',lab:'Charnières',grp:'prof',fields:[
    {k:'type',lab:'Charnière',opts:()=>Object.keys(REX_HNG).map(k=>[k,REX_HNG[k].lab]),def:()=>'alu'},
    {k:'P',lab:'Profilés (côté fixe / porte, ou l’inverse)',opts:st=>Object.keys(REX_HNG[st.type].refs).map(k=>[k,k.replace(/(\d)-(\d)/g,'$1 ou $2').replace('/',' / ')]),def:st=>{const r=REX_HNG[st.type].refs;return r['45/45']?'45/45':Object.keys(r)[0];}},
    {k:'side',lab:'Sens',show:st=>st.type==='lift',opts:()=>[['d','Droite'],['g','Gauche']],def:()=>'d'}],gen:rexHinge},
  {k:'rexHandle',lab:'Poignées',grp:'prof',fields:[
    {k:'type',lab:'Poignée',opts:()=>Object.keys(REX_HDL).map(k=>[k,REX_HDL[k].lab]),def:()=>'p133'},
    {k:'col',lab:'Couleur',opts:st=>Object.keys(REX_HDL[st.type].refs).map(k=>[k,REX_RAL[k][0]]),def:()=>'gris'}],gen:rexHandle},
  {k:'rexLock',lab:'Serrures et loqueteaux',grp:'prof',fields:[
    {k:'type',lab:'Fermeture',opts:()=>Object.keys(REX_LCK).map(k=>[k,REX_LCK[k].lab]),def:()=>'multi'},
    {k:'v',lab:'Version',show:st=>Object.keys(REX_LCK[st.type].v).length>1,opts:st=>Object.keys(REX_LCK[st.type].v).map(k=>[k,REX_LCK_V[k]]),def:st=>Object.keys(REX_LCK[st.type].v)[0]}],gen:rexLock});
Object.assign(STD_IC_CAT,{rexHinge:'rexHinge',rexHandle:'rexHandle',rexLock:'rexLock'});
