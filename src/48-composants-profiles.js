/* ---------- profilés aluminium Rexroth (V1.9.0) ----------
   Demande de Fred (18/12) : « Assemblage : Catalogue Profilée et accessoires Rexroth et Flexlink […]
   une sorte d'outil de création de structure semi-automatique ». Lot 1 : onglet « Profilés Rexroth »
   de la fenêtre des composants normalisés (48-composants-normalises).
   Source : catalogue Bosch Rexroth « Basic Mechanic Elements » MGE 15.0, 3 842 540 392 (2025-10),
   chapitre 2 (Strut profiles) : désignations, références de commande « 3 842 … / L » (profilé coupé à
   la longueur L), masses linéiques, longueurs maximales et cotes des rainures (pages 2-11, 2-16, 2-24).
   Rexroth n'a pas de rainure 5 : rainures 6 (trame 20), 8 (trame 30), 10 (trames 40, 45, 50, 60).
   Section SIMPLIFIÉE (choix de Fred) : contour extérieur, rainures et alésages centraux aux cotes du
   catalogue ; l'intérieur reste plein. Rainure : ouverture w, lèvre t, chambre c, fond à d de la face
   (d = face → noyau), chambre droite puis biseau jusqu'au fond (comme le profil réel, et pour que les
   chambres de deux faces voisines ne se croisent pas dans un coin). Lèvre des rainures 10 : 6 mm (cote
   « 6 » des dessins, recoupée par les boulons à tête marteau : L − l = 6).
   Variantes nN : n rainures OUVERTES (0N : aucune, 2NVS : deux face à face), les autres fermées.
   Repère : section centrée sur l'origine dans XY, profilé de z = 0 à z = L. */
// w ouverture, t lèvre, c chambre, e bas de la chambre droite, f demi-largeur du fond, d fond,
// b Ø alésage central, r rayon des coins, R trame — e, f relevés sur les dessins vectoriels (à l'échelle)
const PRF_SERIES={
  '6-20':{lab:'Rainure 6 — trame 20',w:6,t:1.5,c:12,e:3,f:3.4,d:5.5,b:5.5,r:1.5,R:20},
  '8-30':{lab:'Rainure 8 — trame 30',w:8,t:2.2,c:16.5,e:4.9,f:4.3,d:9,b:7.3,r:2,R:30},
  '10-40':{lab:'Rainure 10 — trame 40',w:10,t:6,c:20.1,e:8.6,f:6.1,d:12.5,b:10,r:3,R:40},
  '10-45':{lab:'Rainure 10 — trame 45',w:10,t:6,c:20.1,e:10,f:5.9,d:14.5,b:10,r:3,R:45},
  '10-45H':{lab:'Rainure 10 — trame 45 (lourde)',w:10,t:6,c:20.1,e:10,f:7.2,d:12.5,b:10,r:3,R:45},
  '10-50':{lab:'Rainure 10 — trame 50',w:10,t:6,c:20.1,e:10.2,f:7.6,d:12.5,b:10,r:3,R:50},
  '10-60':{lab:'Rainure 10 — trame 60',w:10,t:6,c:20.1,e:10.2,f:7.2,d:13,b:10,r:3,R:60}
};
// [désignation, série, largeur, hauteur, référence (« / L »), kg/m, longueur maxi, variante]
const PRF_REXROTH=[
  ['20x20','6-20',20,20,'3842992888',0.4,3000,''],
  ['20x20 1N','6-20',20,20,'3842993421',0.5,3000,'1N'],
  ['20x20 2N','6-20',20,20,'3842993422',0.5,3000,'2N'],
  ['20x20 2NVS','6-20',20,20,'3842992924',0.5,3000,'2NVS'],
  ['20x20 3N','6-20',20,20,'3842992889',0.5,3000,'3N'],
  ['20x40','6-20',20,40,'3842992891',0.8,3000,''],
  ['20x60','6-20',20,60,'3842992992',0.9,3000,''],
  ['30x30','8-30',30,30,'3842990720',0.9,6070,''],
  ['30x30 1N','8-30',30,30,'3842992397',1.0,6070,'1N'],
  ['30x30 2N','8-30',30,30,'3842992399',1.0,6070,'2N'],
  ['30x30 2NVS','8-30',30,30,'3842992398',1.0,6070,'2NVS'],
  ['30x30 3N','8-30',30,30,'3842992400',0.9,6070,'3N'],
  ['30x60','8-30',30,60,'3842992459',1.5,6000,''],
  ['30x90','8-30',30,90,'3842993618',2.1,6070,''],
  ['30x120','8-30',30,120,'3842993841',2.7,6070,''],
  ['40x40L','10-40',40,40,'3842993120',1.5,6070,''],
  ['40x40L 0N','10-40',40,40,'3842993876',1.7,6070,'0N'],
  ['40x40L 1N','10-40',40,40,'3842993185',1.7,6070,'1N'],
  ['40x40L 2N','10-40',40,40,'3842993187',1.6,6070,'2N'],
  ['40x40L 2NVS','10-40',40,40,'3842993189',1.6,6070,'2NVS'],
  ['40x40L 3N','10-40',40,40,'3842993191',1.6,6070,'3N'],
  ['40x80L','10-40',40,80,'3842993130',2.7,6070,''],
  ['40x120L','10-40',40,120,'3842993139',4.2,6070,''],
  ['40x160L','10-40',40,160,'3842993143',5.5,6070,''],
  ['80x80L','10-40',80,80,'3842993133',4.9,6070,''],
  ['80x120L','10-40',80,120,'3842993201',6.9,6070,''],
  ['80x160L','10-40',80,160,'3842993127',8.9,6070,''],
  ['45x45L','10-45',45,45,'3842992425',1.6,6070,''],
  ['45x45L 0N','10-45',45,45,'3842994174',1.8,6070,'0N'],
  ['45x45L 1N','10-45',45,45,'3842992401',1.8,6070,'1N'],
  ['45x45L 2N','10-45',45,45,'3842992403',1.7,6070,'2N'],
  ['45x45L 2NVS','10-45',45,45,'3842992402',1.7,6070,'2NVS'],
  ['45x45L 3N','10-45',45,45,'3842992404',1.7,6070,'3N'],
  ['45x45','10-45H',45,45,'3842990520',2.0,6070,''],
  ['45x90SL','10-45',45,90,'3842993450',2.4,6070,''],
  ['45x90L','10-45',45,90,'3842992432',3.0,6070,''],
  ['45x135L','10-45',45,135,'3842993528',4.6,6070,''],
  ['45x90','10-45H',45,90,'3842990300',4.2,6070,''],
  ['45x180','10-45H',45,180,'3842990335',6.9,6070,''],
  ['45x270','10-45H',45,270,'3842992927',16.7,6000,''],
  ['90x90SL','10-45',90,90,'3842993449',3.8,6070,''],
  ['90x90L','10-45H',90,90,'3842992415',6.5,6070,''],
  ['90x90','10-45H',90,90,'3842990500',10.4,6070,''],
  ['90x135L','10-45',90,135,'3842996242',8.89,6070,''],
  ['90x180L','10-45H',90,180,'3842992857',11.6,6070,''],
  ['90x180','10-45H',90,180,'3842990416',17.2,6070,''],
  ['50x50L','10-50',50,50,'3842993156',2.5,6070,''],
  ['50x100L','10-50',50,100,'3842993163',4.6,6070,''],
  ['50x150L','10-50',50,150,'3842993196',6.9,6070,''],
  ['100x100L','10-50',100,100,'3842993171',8.1,6070,''],
  ['100x200L','10-50',100,200,'3842993178',14.6,6070,''],
  ['60x60L','10-60',60,60,'3842992443',2.6,6070,''],
  ['60x60','10-60',60,60,'3842990350',3.9,6070,'']
];
// faces ouvertes par variante — côtés dans l'ordre du contour : 0 bas (−Y), 1 droite (+X), 2 haut (+Y), 3 gauche (−X)
const PRF_OPEN={'':[0,1,2,3],'3N':[0,1,2],'2N':[0,1],'2NVS':[0,2],'1N':[0],'0N':[]};
function prfRef(r){return r.replace(/^(\d)(\d{3})(\d{3})(\d{3})$/,'$1 $2 $3 $4');}
function prfGrid(s){return s.replace(/H$/,'');}
const PRF_ALL=PRF_REXROTH.slice(); // toutes marques : FlexLink s'y ajoute (48-composants-rexroth-flexlink)
function prfRow(desig){return PRF_ALL.find(r=>r[0]===desig)||null;}
function prfCells(E,R){const n=Math.max(1,Math.round(E/R)),c=[];for(let i=0;i<n;i++)c.push((i-(n-1)/2)*R);return c;} // rainures d'une face de largeur E, depuis son milieu
function prfOutline(o){
  // Contour extérieur parcouru dans le sens direct, arcs aux coins (format de stdLoop)
  if(o.sec)return flxSec(o.sec).P; // section spéciale
  const S=PRF_SERIES[o.s],W=o.W,H=o.H,r=o.r||S.r,R=S.R,open=PRF_OPEN[o.v||'']||PRF_OPEN[''];
  const sides=[ // coin de départ, sens, normale vers l'intérieur, longueur
    {p:[-W/2,-H/2],u:[1,0],n:[0,1],L:W},{p:[W/2,-H/2],u:[0,1],n:[-1,0],L:H},
    {p:[W/2,H/2],u:[-1,0],n:[0,-1],L:W},{p:[-W/2,H/2],u:[0,-1],n:[1,0],L:H}];
  const pts=[],P=(sd,s,dp)=>[+(sd.p[0]+sd.u[0]*s+sd.n[0]*dp).toFixed(6),+(sd.p[1]+sd.u[1]*s+sd.n[1]*dp).toFixed(6)];
  sides.forEach((sd,i)=>{
    const c=P(sd,r,r),a=P(sd,r,0);a.push({c,ccw:true});pts.push(a); // fin de l'arc du coin
    if(open.indexOf(i)>=0)for(const k of prfCells(sd.L,R)){
      const s=sd.L/2+k,w=S.w/2,cc=S.c/2;
      [[s-w,0],[s-w,S.t],[s-cc,S.t],[s-cc,S.e],[s-S.f,S.d],[s+S.f,S.d],[s+cc,S.e],[s+cc,S.t],[s+w,S.t],[s+w,0]]
        .forEach(q=>pts.push(P(sd,q[0],q[1])));
    }
    pts.push(P(sd,sd.L-r,0));
  });
  return pts;
}
function prfBores(o){
  // Alésages [x, y, rayon] : un par case de la trame, sauf liste propre au profilé (bo)
  if(o.sec)return flxSec(o.sec).b;
  if(o.bo)return o.bo;
  const S=PRF_SERIES[o.s],R=S.R,out=[];
  prfCells(o.W,R).forEach(x=>prfCells(o.H,R).forEach(y=>out.push([x,y,S.b/2])));
  return out;
}
function prfRho(kg,o){
  // masse volumique ramenée à la section simplifiée : la masse affichée est celle du catalogue
  const P=stdPolyPts(prfOutline(o));
  let a=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length];a+=(p[0]*q[1]-q[0]*p[1])/2;});
  return +(kg*1000/(a-(o.hol||0)*(o.hol||0)-prfBores(o).reduce((s,b)=>s+Math.PI*b[2]*b[2],0))).toFixed(4);
}
function prfCut(st,W,H){
  // coupes d'onglet : angle de chaque bout (0 = d'équerre), dans la largeur (x) ou la hauteur (y) de la
  // section. L est la longueur HORS TOUT (pointe à pointe), celle à commander. Le long de l'axe u :
  // on garde z ≥ h·tan|a1| + u·tan a1 en bas, z ≤ L − h·tan|a2| + u·tan a2 en haut.
  const a1=+st.a1||0,a2=+st.a2||0,x=st.ax==='x',h=(x?W:H)/2,L=+st.len,T=a=>Math.tan(a*Math.PI/180),g=h+1,ops=[];
  const add=(n,P)=>ops.push({k:'ext',n,pl:x?'XZ':'YZ',off:-(x?H:W)/2-1,h:(x?H:W)+2,loops:[P],cut:true});
  if(a1){const f=u=>h*Math.abs(T(a1))+u*T(a1),b=Math.min(f(-g),f(g))-1;add('Coupe '+stdF(Math.abs(a1))+'°',[[-g,b],[g,b],[g,f(g)],[-g,f(-g)]]);}
  if(a2){const f=u=>L-h*Math.abs(T(a2))+u*T(a2),b=Math.max(f(-g),f(g))+1;add('Coupe '+stdF(Math.abs(a2))+'°',[[-g,f(-g)],[g,f(g)],[g,b],[-g,b]]);}
  return {a1,a2,ax:x?'x':'y',ops,min:h*(Math.abs(T(a1))+Math.abs(T(a2)))*2};
}
function prfMake(row,st,m){
  // fiche d'un profilé coupé, toutes marques ; m : {maker, pre (clé), norm, op, ref, refs (texte), info, tail}
  const [desig,,W,H,,kg,lmax]=row,L=+st.len,checks=[];
  if(L>lmax)checks.push({lvl:'warn',txt:'Plus long que le profilé du catalogue ('+lmax+' mm) : il faudra deux longueurs.'});
  const C=prfCut(st,W,H),ang=C.a1||C.a2;
  if(ang&&L<=C.min+1)throw new Error('Trop court pour ces coupes d’angle : il faut plus de '+stdF(Math.ceil(C.min))+' mm.');
  const ca=ang?', coupes '+stdF(Math.abs(C.a1))+'° / '+stdF(Math.abs(C.a2))+'°':'';
  const lab=desig+' × '+stdF(L)+(ang?' '+stdF(Math.abs(C.a1))+'°-'+stdF(Math.abs(C.a2))+'°':'');
  return {key:m.pre+'|'+desig+'|'+L+(ang?'|'+C.a1+'|'+C.a2+'|'+C.ax:''),norm:m.norm,desig:desig+' × '+stdF(L)+ca+' (réf. '+(m.refs||m.ref)+')',
    name:'Profilé '+lab,reach:Math.max(W,H)/2,checks,
    info:m.info+(ang?ca+' (longueur hors tout, de pointe à pointe)':'')+m.tail,
    mat:{name:'Aluminium',rho:prfRho(kg,m.op)},prf:{maker:m.maker,desig,ref:m.ref,kg,L,a1:C.a1,a2:C.a2,ax:C.ax},ops:[Object.assign({},m.op,{L})].concat(C.ops)};
}
function prfSpec(st){
  const row=PRF_REXROTH.find(r=>r[0]===st.prof)||PRF_REXROTH[0],[,s,W,H,ref,kg,lmax,v]=row,L=+st.len;
  return prfMake(row,st,{maker:'Rexroth',pre:'REXROTH',norm:'Rexroth MGE 15.0',op:{k:'prof',s,W,H,v},ref,refs:prfRef(ref)+' / '+stdF(L),
    info:PRF_SERIES[s].lab+' · section '+W+' × '+H+' · réf. '+prfRef(ref)+' / L · '+stdF(kg)+' kg/m → '+stdF(+(kg*L/1000).toFixed(2))+' kg · longueur maxi '+lmax+' mm',
    tail:' · section simplifiée (rainures et alésages aux cotes, intérieur plein)'});
}
STD_CATS.push({k:'prof',lab:'Profilés Rexroth',grp:'prof',fields:[
  {k:'serie',lab:'Rainure et trame',opts:()=>Object.keys(PRF_SERIES).filter(k=>!/H$/.test(k)&&!PRF_SERIES[k].mk).map(k=>[k,PRF_SERIES[k].lab.replace(' (lourde)','')]),def:()=>'10-45'},
  {k:'prof',lab:'Profilé',opts:st=>PRF_REXROTH.filter(r=>prfGrid(r[1])===st.serie).map(r=>[r[0],r[0]+' — '+stdF(r[5])+' kg/m']),
    def:st=>{const r=PRF_REXROTH.find(x=>prfGrid(x[1])===st.serie&&!x[7]);return r?r[0]:'';}},
  {k:'len',lab:'Longueur coupée L (mm)',num:{min:10,max:20000,step:1},opts:()=>[['500','500'],['1000','1000']],def:()=>'500'},
  {k:'a1',lab:'Coupe du premier bout (°, 0 = d’équerre)',num:{min:-60,max:60,step:1},opts:()=>[['0','0']],def:()=>'0'},
  {k:'a2',lab:'Coupe de l’autre bout (°, 0 = d’équerre)',num:{min:-60,max:60,step:1},opts:()=>[['0','0']],def:()=>'0'},
  {k:'ax',lab:'Coupes inclinées',show:st=>!!(+st.a1||+st.a2),opts:()=>[['y','Dans la hauteur de la section'],['x','Dans la largeur de la section']],def:()=>'y'}],
  gen:prfSpec});
STD_MATIERE.prof='alu-anod-nat';
STD_IC_CAT.prof='prof';
// Icône (24 × 24) : section carrée à quatre rainures en T et alésage central — ruban, arbre, timeline,
// en-tête de la fenêtre « Profilés et accessoires »
function prfIcD(){
  const T=[[10.5,4],[10.5,5.4],[8.8,5.4],[8.8,6.6],[10.4,8.2],[13.6,8.2],[15.2,6.6],[15.2,5.4],[13.5,5.4],[13.5,4],[20,4]];
  const pts=[];for(let k=0;k<4;k++)T.forEach(p=>{let q=p;for(let i=0;i<k;i++)q=[24-q[1],q[0]];pts.push(q);});
  return 'M'+pts.map(p=>p[0]+' '+p[1]).join('L')+'Z';
}
function prfIcSvg(){
  return '<svg class="stdIc" data-std="prof" viewBox="0 0 24 24" width="1.3em" height="1.3em" style="vertical-align:-.32em;flex:none" aria-hidden="true">'+
    '<path d="'+prfIcD()+'M12 10.3A1.7 1.7 0 1 0 12 13.7A1.7 1.7 0 1 0 12 10.3Z" fill-rule="evenodd" fill="#c9d1da" stroke="#36404c" stroke-width=".7" stroke-linejoin="round"/></svg>';
}
function prfDlg(){stdDlg(null,'prof');} // commande « Profilés » du ruban : sa propre fenêtre
