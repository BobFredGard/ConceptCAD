/* ---------- profilés et accessoires FlexLink (V1.9.2) ----------
   Demandes de Fred (18/12) : « Assemblage : Catalogue Profilée et accessoires Rexroth et Flexlink »,
   « Il y a un peu plus de référence chez Flexlink, fait les toutes ».
   Source : fiches FlexLink 2026 « Structural system XC » (p. 469-490), « XF » (p. 491-496), « XD »
   (p. 497-500) : références, cotes, masses linéiques. Trames 44 (XC), 30 (XF) et 22 (XD).
   Référence : « 3 » = barre de 3 m (3030 ± 5), « L » = coupé à la demande (30 à 3000 mm).
   Section simplifiée comme chez Rexroth : contour, rainures, alésages et trous d'angle justes.
   NON cotés dans les fiches, donc relevés sur les dessins ou estimés : rainure XD, parois des équerres,
   joints et bandes de cloison, roulettes, détails des pieds ; la fiche de chaque pièce le dit (est).
   Visserie et ergots non dessinés. Fichier chargé après les trois fichiers Rexroth, qu'il complète.
   Repères : comme Rexroth. Platine d'extrémité : plaquée sous le profilé, dessus à z = 0. */
Object.assign(PRF_SERIES,{
  'XC-44':{mk:'flx',lab:'XC — rainure 11, trame 44',w:11,t:3.35,c:20.25,e:9.1,f:8.4,d:10.85,b:7.5,r:2,R:44},
  'XF-30':{mk:'flx',lab:'XF — rainure 7,2, trame 30',w:7.2,t:2.2,c:12.4,e:7.3,f:5.3,d:8.2,b:5.4,r:2,R:30},
  'XD-22':{mk:'flx',lab:'XD — rainure 5,6, trame 22',w:5.6,t:1.8,c:9.4,e:4.85,f:3.1,d:6.45,b:4.6,r:1.2,R:22}
});
/* [désignation, série, largeur, hauteur, référence, kg/m, longueur maxi, variante, cache, genre]
   genre : M alésages M8 + angles, L angles seulement, A angles + alésage central, C alésage central, S section spéciale */
const PRF_FLEX=[
  ['XCBM 44','XC-44',44,44,2.07,'','XCBE 44','M'],['XCBL 44','XC-44',44,44,1.59,'','XCBE 44','L'],
  ['XCBM 44×64','XC-44',44,64,2.84,'','XCBE 44×64','M'],['XCBL 44×64','XC-44',44,64,1.96,'','XCBE 44×64','L'],
  ['XCBM 64','XC-44',64,64,4.27,'','XCBE 64','M'],['XCBL 64','XC-44',64,64,2.29,'','XCBE 64','L'],
  ['XCBM 44×88','XC-44',44,88,3.54,'','XCBE 44×88','M'],['XCBL 44×88','XC-44',44,88,2.39,'','XCBE 44×88','L'],
  ['XCBM 88','XC-44',88,88,5.27,'','XCBE 88','M'],['XCBL 88','XC-44',88,88,3.18,'','XCBE 88','L'],
  ['XCBM 44×132','XC-44',44,132,5.34,'','XCBE 44×132 A','M'],['XCBM 88×132','XC-44',88,132,8.01,'','XCBE 88×132 A','M'],
  ['XCBM 44×176','XC-44',44,176,7.11,'','XCBE 44×88 (2)','M'],['XCBM 88×176','XC-44',88,176,10.7,'','XCBE 88 (2)','M'],
  ['XCBL 44 T3','XC-44',44,44,1.76,'3N','XCBE 44','A'],['XCBL 44 T2','XC-44',44,44,1.66,'2N','XCBE 44','A'],['XCBL 44 T2A','XC-44',44,44,1.61,'2NVS','XCBE 44','A'],
  ['XCBL 15×44','XC-s',15,44,0.88,'','XCBE 15×44','S'],['XCBB 24','XC-s',24,24,0.64,'','XCBE 24','S'],
  ['XCBB 24×34','XC-s',24,34,0.83,'','XCBE 24×34','S'],['XCBB 24×44','XC-s',24,44,1.02,'','XCBE 24×44','S'],
  ['XCBA 44','XC-s',44,44,1.55,'','XCBE 44 A','S'],['XCBR 44','XC-s',44,44,1.91,'','XCBE 44 R','S'],
  ['XCBR 49','XC-s',49,49,1.77,'','XCBE 49 R','S'],['XCBR 88','XC-s',88,88,3.6,'','','S'],
  ['XFBM 30','XF-30',30,30,0.93,'','XFBE 30','C'],['XFBM 30×60','XF-30',30,60,1.57,'','XFBE 30×60','C'],
  ['XFEB 30','XF-30',30,30,0.92,'','XFEE 30','C'],['XFEB 30 T3','XF-30',30,30,0.91,'3N','XFEE 30','C'],['XFEB 30 T2','XF-30',30,30,0.91,'2N','XFEE 30','C'],
  ['XDBM 22','XD-22',22,22,0.6,'','XDBE 22 L','C'],['XDEB 22','XD-22',22,22,0.6,'','XDEE 22','C'],['XDEB 22 T3','XD-22',22,22,0.6,'3N','XDEE 22','C'],['XDEB 22 T2','XD-22',22,22,0.6,'2N','XDEE 22','C']
].map(r=>[r[0],r[1],r[2],r[3],r[0].replace(' ',' L×'),r[4],3030,r[5],r[6],r[7]]);
PRF_ALL.push(...PRF_FLEX);
const FLX_NORM='FlexLink 2026';
const FLX_PRF_LAB={'XCBL 15×44':'petit profilé','XCBB 24':'petit profilé','XCBB 24×34':'petit profilé','XCBB 24×44':'petit profilé','XCBA 44':'à 45°','XCBR 44':'d’angle arrondi','XCBR 49':'d’angle, rainure de panneau 2 mm','XCBR 88':'d’angle arrondi',
  'XCBL 44 T3':'3 rainures','XCBL 44 T2':'2 rainures voisines','XCBL 44 T2A':'2 rainures opposées','XFEB 30':'de cloison, arrondi','XFEB 30 T3':'de cloison, 3 rainures','XFEB 30 T2':'de cloison, 2 rainures',
  'XDEB 22':'de cloison, arrondi','XDEB 22 T3':'de cloison, 3 rainures','XDEB 22 T2':'de cloison, 2 rainures'};
/* ── sections spéciales : contour direct, rainures XC posées sur une arête p → q à la distance s */
function flxSl(p,q,s,small){
  const S=PRF_SERIES['XC-44'],l=Math.hypot(q[0]-p[0],q[1]-p[1]),u=[(q[0]-p[0])/l,(q[1]-p[1])/l],n=[-u[1],u[0]],w=S.w/2,c=S.c/2;
  const e=small?9.6:S.e,f=small?c:S.f,d=small?9.6:S.d;
  return rexClean([[s-w,0],[s-w,S.t],[s-c,S.t],[s-c,e],[s-f,d],[s+f,d],[s+c,e],[s+c,S.t],[s+w,S.t],[s+w,0]].map(k=>[p[0]+u[0]*k[0]+n[0]*k[1],p[1]+u[1]*k[0]+n[1]*k[1]]));
}
function flxCover(W,t,w,lip){ // couvre-rainure : face W × t sur le profilé (y = 0), crochets sous les lèvres
  const h=w/2,a=W/2;return rexClean([[-a,t],[-a,0],[-h,0],[-h,-lip],[-h-0.5,-lip-0.6],[-h+0.9,-lip-1.6],[-h+0.9,0],[h-0.9,0],[h-0.9,-lip-1.6],[h+0.5,-lip-0.6],[h,-lip],[h,0],[a,0],[a,t]]);
}
function flxLid(W,H){ // couvercle de goulotte
  const r=[[W,0],[W-2.7,0.4],[W-2.7,1.5],[W-1.5,2.2],[W-1.5,H-1.5]];
  return [[0,H],[0,0],[2.7,0.4],[2.7,1.5],[1.5,2.2],[1.5,H-1.5]].concat(r.reverse(),[[W,H]]);
}
function flxDuct(H,div){ // goulotte de 88 de large : une rainure XC sur chaque côté, à 22 du dessous
  const R=H===88?[[88,79.5],[81.5,79.5],[81.5,86],[79.5,86],[79.5,78],[86.5,78],[86.5,34],[79.6,34],[75.4,31],[75.4,1.5]]:[[88,35.5],[81.5,35.5],[81.5,42],[79.5,42],[79.5,34],[75.4,31],[75.4,1.5]];
  const r=flxSl([88,0],[88,88],22).concat(R),m=r.map(p=>[88-p[0],p[1]]).reverse();
  return [[0,0],[88,0]].concat(r,div?[[44.75,1.5],[44.75,86],[43.25,86],[43.25,1.5]]:[],m);
}
function flxRim(h,D){return [[-1,-D],[0.2,-D],[0.2,0],[6,0],[6,1.2],[1.6,1.2],[-1.8,h],[-3,h],[-1,0.6]];}
function flxNet(b,a,h,D){return rexClean([[-a,-D],[a,-D],[a,0],[b,0],[b,h],[b-1.2,h],[b-1.2,1.2],[a-1.2,1.2],[a-1.2,1.2-D],[1.2-a,1.2-D],[1.2-a,1.2],[1.2-b,1.2],[1.2-b,h],[-b,h],[-b,0],[-a,0]]);}
function flxSlide(W,h,t,w,D){const a=W/2,g=w/2;return [[-a,0],[-g,0],[-g,-D],[1.1-g,-D],[1.1-g,0],[g-1.1,0],[g-1.1,-D],[g,-D],[g,0],[a,0],[a,h],[a-1.2,h],[a-1.2,t],[0.6,t],[0.6,h],[-0.6,h],[-0.6,t],[1.2-a,t],[1.2-a,h],[-a,h]];}
const FLX_SEC={
  'XCBL 15×44':()=>({P:[[0,0],[15,0]].concat(flxSl([15,0],[15,44],22),[[15,44],[0,44]])}),
  'XCBB 24':()=>({P:[[0,0],[24,0]].concat(flxSl([24,0],[24,24],12,1),[[24,24],[0,24]],flxSl([0,24],[0,0],12,1))}),
  'XCBB 24×34':()=>({P:[[0,0],[24,0]].concat(flxSl([24,0],[24,34],12,1),[[24,34]],flxSl([24,34],[0,34],12,1),[[0,34]],flxSl([0,34],[0,0],22,1))}),
  'XCBB 24×44':()=>({P:[[0,0]].concat(flxSl([0,0],[24,0],12,1),[[24,0]],flxSl([24,0],[24,44],22,1),[[24,44]],flxSl([24,44],[0,44],12,1),[[0,44]],flxSl([0,44],[0,0],22,1))}),
  'XCBA 44':()=>({P:[[0,0]].concat(flxSl([0,0],[44,0],22),[[44,0],[44,12]],flxSl([44,12],[12,44],16*Math.SQRT2),[[12,44],[0,44]],flxSl([0,44],[0,0],22)),b:[[5.2,5.2,2.7]]}),
  'XCBR 44':()=>({P:[[0,0]].concat(flxSl([0,0],[44,0],22),[[44,0],[0,44,{c:[0,0],ccw:true}]],flxSl([0,44],[0,0],22)),b:[[22,22,3.75]]}),
  'XCBR 49':()=>({P:[[0,0]].concat(flxSl([0,0],[49,0],22),[[44,0],[44,7.5],[46.5,7.5],[46.5,0],[49,0],[49,8],[8,49,{c:[8,8],ccw:true}],[0,49],[0,46.5],[7.5,46.5],[7.5,44],[0,44]],flxSl([0,49],[0,0],27)),b:[[39,5,2.75],[5,39,2.75]]}),
  'XCBR 88':()=>({P:[[0,44]].concat(flxSl([0,44],[44,44],22),[[44,44]],flxSl([44,44],[44,0],22),[[44,0]],flxSl([44,0],[88,0],22),[[88,0],[88,5],[5,88,{c:[5,5],ccw:true}],[0,88]],flxSl([0,88],[0,44],22)),b:[[52.4,52.4,5.1]]}),
  'XCCD 22':()=>({P:[[0,0],[5.5,0],[5.5,-3.6],[4.4,-4.6],[6,-7.3],[6.8,-7.3],[6.8,1.4],[1.4,1.4],[1.4,20.6],[20.6,20.6],[20.6,1.4],[15.2,1.4],[15.2,-7.3],[16,-7.3],[17.6,-4.6],[16.5,-3.6],[16.5,0],[22,0],[22,22],[0,22]]}),
  'XCCD 44':()=>({P:[[0,0]].concat(flxSl([0,0],[44,0],22),[[44,0],[44,31],[40.5,31],[40.5,35.5],[35.5,35.5],[35.5,34.2],[39,34.2],[39,29.5],[42.5,29.5],[42.5,8],[36,8],[31,12.6],[13,12.6],[8,8],[1.5,8],[1.5,29.5],[5,29.5],[5,34.2],[8.5,34.2],[8.5,35.5],[3.5,35.5],[3.5,31],[0,31]])}),
  'XCCD 44×88':()=>({P:flxDuct(44)}),'XCCD 88':()=>({P:flxDuct(88)}),'XCCD 88 D':()=>({P:flxDuct(88,true)}),
  'XCCC 44':()=>({P:flxLid(44,13)}),'XCCC 88':()=>({P:flxLid(86,8.5)}),
  'XCEP 10×44':()=>({P:[[0,6],[40,6],[40,0],[44,0],[44,10],[0,10]]}),'XCEP 5×44':()=>({P:[[0,0],[44,0],[44,4],[0,4]]}),
  'XCEP 6×44':()=>({P:[[0,0],[44,0],[44,2.8],[36.5,2.8],[36.5,5],[7.5,5],[7.5,2.8],[0,2.8]]}),
  'XLFL':()=>{const B=[[0,0]];[7.95,21.8,35.85].forEach((c,i)=>{const [a,b]=[[2,13.9],[15.9,27.7],[29.7,42]][i];B.push([c-4.5,0],[c-4.5,2],[a,2],[a,9],[b,9],[b,2],[c+4.5,2],[c+4.5,0]);});
    return {P:B.concat([[44,0],[44,31],[42,31],[42,11],[29.7,11],[29.7,31],[27.7,31],[27.7,11],[15.9,11],[15.9,31],[13.9,31],[13.9,11],[2,11],[2,31],[0,31]])};},
  'XCLP 44':()=>({P:[[0,0],[43.5,0],[43.5,20.5],[33.5,20.5],[39.9,12.5],[32.3,4.4],[11.2,4.4],[3.6,12.5],[10,20.5],[0,20.5]],b:[[4.5,4.5,2.1],[39,4.5,2.1]]}),
  'XCLY 88':()=>({P:[[0,0]].concat(flxSl([0,0],[88,0],22),[[73.2,0],[73.2,-12.5],[77.5,-12.5],[77.5,-3],[85.5,-3],[85.5,-12.5],[88,-12.5],[88,12.1],[70.8,15.25],[70.8,72.75],[88,75.9],[88,100.5],[85.5,100.5],[85.5,91],[77.5,91],[77.5,100.5],[73.2,100.5],[73.2,88]],flxSl([88,88],[0,88],66),[[0,88]],flxSl([0,88],[0,0],22),flxSl([0,88],[0,0],66)),b:[[5.2,5.2,2.7],[5.2,82.8,2.7],[82,5.2,2.7],[82,82.8,2.7]]}),
  'XCLY 88×68':()=>({P:[[0,0]].concat(flxSl([0,0],[44,0],22),[[44,0],[44,21.3],[58.2,21.3],[58.2,14],[61,14],[61,20],[65.5,20],[65.5,14],[67.9,14],[67.9,23.6],[59,26.25],[59,61.75],[67.9,64.4],[67.9,74],[65.5,74],[65.5,68],[61,68],[61,74],[58.2,74],[58.2,66.7],[44,66.7],[44,88]],flxSl([44,88],[0,88],22),[[0,88]],flxSl([0,88],[0,0],22),flxSl([0,88],[0,0],66)),b:[[5.2,5.2,2.7],[5.2,82.8,2.7],[38.8,5.2,2.7],[38.8,82.8,2.7]]}),
  'XCLY 88×15':()=>{const u=[[0,38],[4.4,41.5],[4.4,46],[0,50],[0,56.5],[4.2,56.5],[4.2,49],[12,49],[12,56.5],[14.9,56.5],[14.9,38],[9,32]];return {P:u.map(p=>[p[0],-p[1]]).concat(u.slice().reverse())};},
  'XCAC 2':()=>({P:flxCover(11.8,0.9,10.8,3.35),k:1}),'XCAC 3 P':()=>({P:flxCover(10.3,0.5,10.3,3.35),k:1}),'XCAC 25 P':()=>({P:flxCover(16,2.1,10.6,3.35),k:1}),
  'XFAC 3 T':()=>({P:flxCover(7.8,0.7,7,2.2),k:1}),'XDAC 3 P':()=>({P:flxCover(8.7,0.8,5.4,1.8),k:1}),
  'XCET 3 A':()=>({P:flxRim(15,5.5),k:1}),'XCET 3 C':()=>({P:flxNet(8,5.2,20,8),k:1}),'XCET 3 D':()=>({P:flxSlide(20,16,1.2,10.6,6),k:1}),
  'XCET 25':()=>({P:flxNet(7,5.2,7,5),k:1}),'XFET 3 A':()=>({P:flxRim(12.5,4.2),k:1}),'XFET 3 C':()=>({P:flxNet(5.25,3.4,12,6),k:1}),'XFET 3 D':()=>({P:flxSlide(15,14,1,6.9,4.5),k:1}),
  'XDET 3 A':()=>({P:flxRim(10,3.6),k:1}),'XDET 3 C':()=>({P:flxNet(3.8,2.6,10,5),k:1}),
  'XLFR 3':()=>({P:[[-6,0],[-3,0],[-3,6.5],[3,6.5],[3,0],[6,0],[6,20],[3,20],[3,9],[-3,9],[-3,20],[-6,20]],k:1})
};
const flxSecC={};
function flxSec(n){
  // section centrée sur son encombrement ; k : gardée telle quelle (face du profilé à y = 0)
  if(flxSecC[n])return flxSecC[n];
  const q=FLX_SEC[n](),X=q.P.map(p=>p[0]),Y=q.P.map(p=>p[1]),x=q.k?0:(Math.min(...X)+Math.max(...X))/2,y=q.k?0:(Math.min(...Y)+Math.max(...Y))/2,f=(u,v)=>[+(u-x).toFixed(6),+(v-y).toFixed(6)];
  return flxSecC[n]={P:q.P.map(p=>p[2]?f(p[0],p[1]).concat([{c:f(...p[2].c),ccw:p[2].ccw}]):f(p[0],p[1])),b:(q.b||[]).map(b=>f(b[0],b[1]).concat([b[2]])),W:Math.max(...X)-Math.min(...X),H:Math.max(...Y)-Math.min(...Y)};
}
function flxPrfOp(row){
  // opération « profilé » (48-composants-normalises, stdDoc) d'une ligne FlexLink
  const [d,s,W,H]=row,g=row[9],o={k:'prof',s,W,H,v:row[7]};
  if(g==='S'){o.sec=d;return o;}
  const S=PRF_SERIES[s],b=S.b/2,n=E=>Math.max(1,Math.round(E/S.R)),at=E=>{const a=[];for(let i=0;i<n(E);i++)a.push((i-(n(E)-1)/2)*S.R);return a;},bo=[];
  if(g!=='L'){
    if(d==='XCBM 64')[-15,15].forEach(x=>[-15,15].forEach(y=>bo.push([x,y,b])));
    else if(d==='XCBM 44×64')[-14,14].forEach(x=>[-17.5,17.5].forEach(y=>bo.push([x,y,b])));
    else at(W).forEach(x=>at(H).forEach(y=>bo.push([x,y,b])));
  }
  if(s==='XC-44')[-1,1].forEach(i=>[-1,1].forEach(j=>bo.push([i*(W/2-5.2),j*(H/2-5.2),2.7])));
  o.bo=bo;
  if(d==='XCBL 44')o.hol=18.5;else if(s==='XC-44'&&(W>44||H>44)&&H<=88)o.hol=16; // creux central (réel plus grand)
  if(/^XFEB/.test(d))o.r=4;else if(/^XDEB/.test(d))o.r=3;
  return o;
}
function flxRef(pat,L){return pat.replace(' L×',L===3030?' 3×':' L×').replace(/^XLFL$/,L===3030?'XLFL 3':'XLFL L');}
function flxProf(st){
  const row=PRF_FLEX.find(r=>r[0]===st.prof)||PRF_FLEX[0],[d,s,W,H,ref,kg]=row,lab=FLX_PRF_LAB[d],xd=/^XD/.test(d);
  return prfMake(row,st,{maker:'FlexLink',pre:'FLEXLINK',norm:FLX_NORM,op:flxPrfOp(row),ref:flxRef(ref,+st.len),
    info:(s==='XC-s'?'Système XC, rainure 11':PRF_SERIES[s].lab)+(lab?' · '+lab:'')+' · section '+W+' × '+H+' · réf. '+flxRef(ref,+st.len)+(+st.len===3030?' (barre de 3 m)':' (L = longueur ; barre de 3 m : réf. '+flxRef(ref,3030)+', longueur 3030)')+
      ' · '+stdF(kg)+' kg/m'+(xd?' (estimée : absente du catalogue)':'')+' → '+stdF(+(kg*st.len/1000).toFixed(2))+' kg'+(row[8]?' · cache : '+row[8]:''),
    tail:' · section simplifiée : contour, rainures et alésages'+(xd?' relevés sur le dessin':' aux cotes')});
}
STD_CATS.push({k:'flxProf',lab:'Profilés FlexLink',grp:'prof',mk:'flx',fields:[
  {k:'sys',lab:'Système',opts:()=>[['XC','XC — trame 44'],['XF','XF — trame 30'],['XD','XD — trame 22']],def:()=>'XC'},
  {k:'prof',lab:'Profilé',opts:st=>PRF_FLEX.filter(r=>r[0].slice(0,2)===st.sys).map(r=>[r[0],r[0]+(FLX_PRF_LAB[r[0]]?' ('+FLX_PRF_LAB[r[0]]+')':'')+' — '+stdF(r[5])+' kg/m']),def:st=>PRF_FLEX.find(r=>r[0].slice(0,2)===st.sys)[0]},
  {k:'len',lab:'Longueur coupée L (mm)',num:{min:10,max:20000,step:1},opts:()=>[['500','500'],['1000','1000']],def:()=>'500'},
  {k:'a1',lab:'Coupe du premier bout (°, 0 = d’équerre)',num:{min:-60,max:60,step:1},opts:()=>[['0','0']],def:()=>'0'},
  {k:'a2',lab:'Coupe de l’autre bout (°, 0 = d’équerre)',num:{min:-60,max:60,step:1},opts:()=>[['0','0']],def:()=>'0'},
  {k:'ax',lab:'Coupes inclinées',show:st=>!!(+st.a1||+st.a2),opts:()=>[['y','Dans la hauteur de la section'],['x','Dans la largeur de la section']],def:()=>'y'}],gen:flxProf});
/* ── accessoires : une ligne par référence. ops : X / Y / Z = extrusion le long de l'axe, entre deux cotes */
const FLX_MAT={alu:REX_MAT.alu,zamak:REX_MAT.zamak,acier:REX_MAT.acier,inox:REX_MAT.inox,pvc:REX_MAT.pvc,pa:{name:'Polyamide',rho:1.14},pe:{name:'Polyéthylène UHMW',rho:0.94},epdm:{name:'Caoutchouc EPDM',rho:1.2},tpe:{name:'Polyester thermoplastique',rho:1.2}};
const FLX_COL={alu:REX_COL.alu,zamak:0xa9adb2,acier:REX_COL.acier,inox:REX_COL.inox,pvc:0x9b9b9b,pa:0x8b9095,pe:0xe9ebe6,epdm:0x1f2022,tpe:0x2c2e31};
const flxE=(pl,n,a,b,P,C,cut)=>({k:'ext',n,pl,off:pl==='XZ'?-b:a,h:+(b-a).toFixed(6),loops:P||[],circ:C||[],cut:!!cut}); // normale de XZ = −Y
const flxX=(n,a,b,P,C,c)=>flxE('YZ',n,a,b,P,C,c),flxY=(n,a,b,P,C,c)=>flxE('XZ',n,a,b,P,C,c),flxZ=(n,a,b,P,C,c)=>flxE('XY',n,a,b,P,C,c);
const flxR=(a,b,c,d)=>[[a,b],[c,b],[c,d],[a,d]];
function flxObl(u,v,w,cc,vert){ // lumière : centre, largeur, entraxe, le long de la 2e coordonnée si vert
  const r=w/2,h=cc/2;
  return vert?[[u-r,v-h],[u+r,v-h,{c:[u,v-h],ccw:true}],[u+r,v+h],[u-r,v+h,{c:[u,v+h],ccw:true}]]:[[u+h,v-r],[u+h,v+r,{c:[u+h,v],ccw:true}],[u-h,v+r],[u-h,v-r,{c:[u-h,v],ccw:true}]];
}
function flxBend(L,M,w,b){ // bande coudée de b° : ailes L et M (hors tout), largeur w vers l'intérieur
  const c=Math.cos(b*Math.PI/180),s=Math.sin(b*Math.PI/180),B=[M*c,M*s];
  return [[-L,0],[0,0],B,[B[0]-s*w,B[1]+c*w],[-w*Math.tan(b*Math.PI/360),w],[-L,w]].map(p=>p.map(v=>+v.toFixed(6)));
}
function flxCastB(A,B,W,t,w,hx,hz){ // équerre de fonderie : trous [y, position, entraxe de la lumière (0 : rond)]
  const G=rexBrkGeom(['',A,B,W,t,0]),ops=[flxY('Équerre',-W/2,W/2,[G.out]),flxY('Intérieur',-G.Wi/2,G.Wi/2,[G.pocket],[],true)];
  const ho=(H,f,f2)=>[H.filter(h=>h[2]).map(h=>f(h)),H.filter(h=>!h[2]).map(h=>f2(h))];
  const a=ho(hx,h=>flxObl(h[1],h[0],w,h[2]),h=>[h[1],h[0],w/2]),b=ho(hz,h=>flxObl(h[0],h[1],w,h[2],true),h=>[h[0],h[1],w/2]);
  ops.push(flxZ('Lumières',-1,t+1,a[0],a[1],true),flxX('Lumières',-1,t+1,b[0],b[1],true));
  ops.vue=[[t,B],[t,t],[A,t]];return ops; // aperçu : fond du creux
}
function flxLBr(A,B,W,t,hx,hz){ // équerre pliée ou filée : ailes A (selon x) et B (selon z)
  return [flxY('Équerre',-W/2,W/2,[[[0,0],[A,0],[A,t],[t,t],[t,B],[0,B]]]),flxZ('Trous',-1,t+1,hx[0],hx[1],true),flxX('Trous',-1,t+1,hz[0],hz[1],true)].filter((o,i)=>!i||o.loops.length||o.circ.length);
}
function flxPlate(L,W,t,C,R){ // platine plane, chants longs chanfreinés ; trous [x, y, r]
  return [flxY('Platine',-W/2,W/2,[[[-L/2,0],[L/2,0],[L/2,t-3],[L/2-3,t],[3-L/2,t],[-L/2,t-3]]]),flxZ('Trous',-1,t+1,[],C,true)];
}
const flxPM=(x,y,r)=>[[x,y,r]].concat(x?[[-x,y,r]]:[]).reduce((a,c)=>a.concat([c],c[1]?[[c[0],-c[1],r]]:[]),[]); // symétries
function flxEnd(W,H,t,tab,M,boss){ // platine d'extrémité : contact en z = 0, vissée aux quatre angles
  const d=REX_TAP[M]||{M12:10.2,M16:14}[M],a=W/2,b=H/2,ops=[flxZ('Platine',-t,0,[rexRect(W,H,1.5)])];
  if(boss)ops.push(flxZ('Bossage',0,boss,[],[[0,0,9]]));
  ops.push(flxZ('Dégagements',-t-1,-tab,[flxR(-a-1,-b-1,11-a,11-b),flxR(a-11,-b-1,a+1,11-b),flxR(a-11,b-11,a+1,b+1),flxR(-a-1,b-11,11-a,b+1)],[],true),
    flxZ('Passages vis M6',-t-1,1,[],flxPM(a-5.2,b-5.2,3.25),true),flxZ('Trou '+M,-t-1,(boss||0)+1,[],[[0,0,d/2]],true));return ops;
}
function flxPied(M,D,L,thr,nut,o){ // pied réglable : base Ø D, hauteur totale L, tige filetée thr, écrou nut
  const r=+M.slice(1)/2,h=L-thr,s={M5:8,M6:10,M8:13,M12:19,M16:24,M20:30}[M],z=h+Math.min(6,thr*0.15),o2=o||{};
  const p=o2.oval?[[0,h*0.4],[22,h*0.4],[12,h],[r,h]]:[[0,0],[D/2,0],[D/2,Math.min(6,h*0.3)],[Math.max(r+1.5,s/2),h],[r,h]];
  return {prof:p.concat([[r,L-1],[r-1,L],[0,L]]),ops:[flxZ('Écrou',z,z+nut,[stdHex(s)])].concat(o2.ops||[]),drop:z+nut,tap:M};
}
function flxSocle(B,In,Ou,H,b,d,e){ // pied de fonderie : semelle carrée B, fourreau, goussets
  const g=[[-B/2+6,b-1],[B/2-6,b-1],[Ou/2,H*0.42],[-Ou/2,H*0.42]];
  return [flxZ('Semelle',0,b,[rexRect(B,B,12)]),flxZ('Fourreau',b-1,H,[rexRect(Ou,Ou,5)]),flxY('Goussets',-6,6,[g]),flxX('Goussets',-6,6,[g]),
    flxZ('Logement du profilé',b,H+1,[rexRect(In,In,1)],[],true),flxZ('Trous de scellement',-1,b+1,[],flxPM(e/2,e/2,d/2),true)];
}
function flxPattes(D,deux){ // pied à branches : volume de révolution conique, évidé entre les branches
  const a=D/2+10,R=212,ax=deux?[90,270]:[90,210,330],T=q=>q*Math.PI/180;
  const leg=t=>{const c=Math.cos(T(t)),s=Math.sin(T(t)),k=a/Math.max(Math.abs(c),Math.abs(s)),e=[];
    [[-1],[1]].forEach(([g])=>{const n=[-s*g*12,c*g*12],h=Math.abs(c)>Math.abs(s)?(Math.sign(c)*a-n[0])/c:(Math.sign(s)*a-n[1])/s;e.push([[c*h+n[0],s*h+n[1]],[c*200-s*g*8,s*200+c*g*8]]);});
    return [e[0][0],e[0][1],e[1][1],e[1][0]];};
  const coins=[[a,a],[-a,a],[-a,-a],[a,-a]],ang=p=>(Math.atan2(p[1],p[0])*180/Math.PI+360)%360;
  // évidements : un polygone par intervalle entre deux branches
  const L=ax.map(leg),ops=[];
  ax.forEach((t,i)=>{const u=ax[(i+1)%ax.length]+(i===ax.length-1?360:0),A=L[i],B=L[(i+1)%ax.length],P=[A[2],[R*Math.cos(T(t+4)),R*Math.sin(T(t+4))]];
    for(let q=t+4;q<u-4;q+=30)if(q>t+10&&q<u-10)P.push([R*1.2*Math.cos(T(q)),R*1.2*Math.sin(T(q))]);
    P.push([R*Math.cos(T(u-4)),R*Math.sin(T(u-4))],B[1],B[0]);
    coins.map(p=>{let g=ang(p);while(g<t)g+=360;return [g,p];}).filter(x=>x[0]>t&&x[0]<u).sort((x,y)=>y[0]-x[0]).forEach(x=>P.push(x[1]));P.push(A[3]);
    ops.push(flxZ('Entre les branches',-1,141,[P.map(p=>p.map(v=>+v.toFixed(5)))],[],true));});
  const cot=[[-200,0],[-195,0],[-a*1.1,60],[a*1.1,60],[195,0],[200,0],[200,34],[a*1.45,140],[-a*1.45,140],[-200,34]].map(p=>[p[0]+430,p[1]-70]);
  return {view:{shapes:L.map(P=>P.map(p=>p.slice())).concat([flxR(-a,-a,a,a),cot]),holes:[flxR(-D/2,-D/2,D/2,D/2)],hid:[]},prof:[[0,60],[a*1.1,60],[195,0],[200,0],[200,34],[a*1.45,140],[0,140]],ops:ops.concat([flxZ('Logement',-1,141,[flxR(-D/2,-D/2,D/2,D/2)],[],true)])};
}
function flxNut(hw,st,h,l,M){return [flxY('Écrou',-l/2,l/2,[rexTee(0,0,hw,st,h).map(p=>[p[0],-p[1]])]),{k:'hole',size:M,p:STD_ISO_PAS[M][0],d:tapDrill(M,STD_ISO_PAS[M][0]),len:h}];}
function flxYoke(L,D,e,hw,st,h,r){ // étrier : cylindre transversal, deux vis, barrette de rainure
  const z=D/2+8;return [flxX('Cylindre',-L/2,L/2,[],[[0,0,D/2]]),flxZ('Vis',-D/4,z+h-1,[],[[e-L/2,0,r],[L/2-e,0,r]]),flxX('Barrette',-L/2,L/2,[rexTee(0,0,hw,st,h).map(p=>[p[0],z+h-p[1]])])];
}
function flxHinge(a,b,T){ // kit de charnière fermé : deux ailes de 55 côte à côte, axe Ø6 de longueur T
  const x=T/2,f=(n,p,q,d)=>[flxZ(n,0,4,[flxR(p,0,q,d+9)]),flxZ('Trous',-1,5,[],[[(p+q)/2-14.5,d,3.25],[(p+q)/2+14.5,d,3.25]],true)];
  return [flxX('Charnons',-x,-x+55,[],[[0,2,6]]),flxX('Charnons',x-55,x,[],[[0,2,6]]),flxX('Axe Ø6',-x,x,[],[[0,2,3]])].concat(f('Aile',-x,-x+55,a),f('Aile',x-55,x,b));
}
function flxBride(A,B,d35,m5){ // équerre de verrou ou d'interrupteur, largeur 60, tôle de 4
  return flxLBr(A,B,60,4,[[],m5?[[A-12,-20,2.1],[A-12,20,2.1]]:[[A-6,-20,2.1],[A-6,20,2.1]]],[[flxObl(-17.5,B-15,6.5,5,true),flxObl(17.5,B-15,6.5,5,true)],[]]);
}
function flxCorner(a,t,h){ // trièdre : trois faces de a, épaisseur t ; h : passages des vis
  const o=[flxZ('Trièdre',0,a,[flxR(0,0,a,a)]),flxZ('Intérieur',t,a+1,[flxR(t,t,a+1,a+1)],[],true)];
  if(h)o.push(flxZ('Passage',-1,t+1,[],[[15,15,h]],true),flxX('Passage',-1,t+1,[],[[15,15,h]],true),flxY('Passage',-1,t+1,[],[[15,15,h]],true));return o;
}
const flxCapP=(W,H,e)=>()=>({ops:[flxZ('Cache',0,e,[rexRect(W,H,2)])]}),flxCapS=(n,e)=>()=>({ops:[flxZ('Cache',0,e,[flxHull(n)])]});
function flxHull(n){ // contour extérieur d'un profilé spécial, sans ses rainures
  return {'XCBA 44':[[-22,-22],[22,-22],[22,-10],[-10,22],[-22,22]],'XCBR 44':[[-22,-22],[22,-22],[-22,22,{c:[-22,-22],ccw:true}]],
    'XCBR 49':[[-24.5,-24.5],[24.5,-24.5],[24.5,-16.5],[-16.5,24.5,{c:[-16.5,-16.5],ccw:true}],[-24.5,24.5]]}[n];
}
const V8='M6S 8×16',R8='BRB 8.4×16',flxM8=n=>({[V8]:n,[R8]:n,'XCAN 8':n}),flxP8=(a,b)=>({'M6S 8×18':a,[R8]:a,'XCAN 8':a,['MF6S 8×30']:b}),TT4={'MC6S-TT 6×30':4};
/* [famille, système, référence, nom, matière, fabrication, options] — options : i texte, mt visserie (catalogue),
   est ce qui n'est pas coté, len longueur maxi vendue, lot pièces par lot, lots conditionnements, ang articulé */
const FLX=[
  // équerres et platines
  ['BRK','XC','XCFA 44 B','Équerre 42×42×38','alu',()=>({ops:flxCastB(42,42,38,4.5,8.7,[[0,26,12]],[[0,26,12]])}),{mt:flxM8(2),bat:[42,42,38]}],
  ['BRK','XC','XCFA 44 A','Équerre 80×80×38','alu',()=>({ops:flxCastB(80,80,38,5,8.7,[[0,22,4],[0,66,0]],[[0,22,4],[0,66,0]])}),{mt:flxM8(4),bat:[80,80,38]}],
  ['BRK','XC','XCFA 44 C','Équerre 80×42×38','alu',()=>({ops:flxCastB(80,42,38,4.5,8.7,[[0,22,4],[0,66,2]],[[0,22,4]])}),{mt:flxM8(3),bat:[80,42,38]}],
  ['BRK','XC','XCFA 44 D','Équerre 124×80×38','alu',()=>({ops:flxCastB(124,80,38,5,8.7,[[0,22,5],[0,66,2],[0,110,3]],[[0,22,5],[0,66,0]])}),{mt:flxM8(5),bat:[124,80,38]}],
  ['BRK','XC','XCFA 88 B','Équerre 42×42×82','alu',()=>({ops:flxCastB(42,42,82,4.5,8.7,[[-22,22,4],[22,22,4]],[[-22,22,4],[22,22,4]])}),{mt:flxM8(4)}],
  ['BRK','XC','XCFA 88 A','Équerre 80×80×82','alu',()=>{const h=[[-22,20,6],[22,20,6],[-22,64,2],[22,64,2]];return {ops:flxCastB(80,80,82,5,8.7,h,h)};},{mt:flxM8(8)}],
  ['BRK','XC','XCFA 24','Équerre 24×33×22','alu',()=>({ops:flxCastB(24,33,22,3,6.5,[[0,14,3]],[[0,22,0]])}),{mt:{'MC6S 6×14':2,'BRB 6.4×12':2,'XCAN 6':2}}],
  ['BRK','XC','XCFA 84','Équerre filée 90×40×80','alu',()=>({ops:flxLBr(90,40,80,5,[[],[[37,-22,4.5],[37,22,4.5],[81,-22,4.5],[81,22,4.5]]],[[flxObl(-22,20,9,2,true),flxObl(22,20,9,2,true)],[]])}),{mt:flxM8(6)}],
  ['BRK','XC','XCFA 44','Équerre filée 80×40×40','alu',()=>({ops:flxLBr(80,40,40,5,[[flxObl(42,0,9,44)],[]],[[flxObl(0,20,9,2,true)],[]])}),{mt:flxM8(2)}],
  ['BRK','XC','XCAB 44','Support fixe à 45°','alu',()=>({ops:[flxZ('Support',0,44,[flxSec('XCBA 44').P]),flxZ('Trou',-1,45,[],[[-16.8,-16.8,2.7]],true)]}),{i:'Tronçon de 44 mm du profilé à 45° ; ses trous de vis ne sont pas cotés, ni dessinés'}],
  ['BRK','XC','XCFB 44','Platine de liaison 44×100','alu',()=>({ops:flxPlate(100,44,8,flxPM(37,0,4.5).concat([[0,0,4.5]]))}),{mt:flxP8(2,1),i:'Profilé de 44 × 44, sauf XCBL 44'}],
  ['BRK','XC','XCFB 44×64 A','Platine de liaison 44×120','alu',()=>({ops:flxPlate(120,44,8,flxPM(47,0,4.5).concat(flxPM(17.5,14,4.5)))}),{mt:flxP8(2,4),i:'Profilé XCBM 44×64'}],
  ['BRK','XC','XCFB 44×64 B','Platine de liaison 64×100','alu',()=>({ops:flxPlate(100,64,8,flxPM(37,0,4.5).concat(flxPM(14,17.5,4.5)))}),{mt:flxP8(2,4),i:'Profilé XCBM 44×64'}],
  ['BRK','XC','XCFB 64 A','Platine de liaison 64×120','alu',()=>({ops:flxPlate(120,64,8,flxPM(47,0,4.5).concat(flxPM(15,15,4.5)))}),{mt:flxP8(2,4),i:'Profilé XCBM 64'}],
  ['BRK','XC','XCFB 44×88 A','Platine de liaison 44×145','alu',()=>({ops:flxPlate(145,44,8,flxPM(60,0,4.5).concat(flxPM(22,0,4.5)))}),{mt:flxP8(2,2),i:'Profilé XCBM 44×88'}],
  ['BRK','XC','XCFB 44×88 B','Platine de liaison 88×100','alu',()=>({ops:flxPlate(100,88,8,flxPM(37,22,4.5).concat([[0,22,4.5],[0,-22,4.5]]))}),{mt:flxP8(4,2),i:'Profilé XCBM 44×88'}],
  ['BRK','XC','XCFB 88','Platine de liaison 88×145','alu',()=>({ops:flxPlate(145,88,8,flxPM(60,22,4.5).concat(flxPM(22,22,4.5)))}),{mt:flxP8(4,4),i:'Profilé XCBM 88'}],
  ['BRK','XF','XFFA 30 A','Équerre 28×28×26','alu',()=>({ops:flxCastB(28,28,26,3,6.5,[[0,15,4]],[[0,15,4]])}),{mt:{'MLC6S 6×12':2,'BRB 6.4×12':2,'XFAN 6':2},bat:[28,28,26]}],
  ['BRK','XF','XFFA 30 C','Équerre de coin à trois directions','zamak',()=>({ops:flxCorner(27,4,3.2)}),{mt:{'MC6S-TT 6×30':3},est:'épaisseur'}],
  ['BRK','XF','5053010','Équerre de coin plate 70×70','alu',()=>({ops:[flxZ('Équerre',0,4,[[[5,5],[5,0],[70,0],[70,20],[20,20],[20,70],[0,70],[0,5]]]),flxZ('Trous',-1,5,[],[[38,10,3.25],[60,10,3.25],[10,38,3.25],[10,60,3.25],[10,10,2.5]],true)]}),{lot:4,i:'Visserie fournie ; taraudage M6 à l’angle'}],
  ['BRK','XF','XFEF 30','Connecteur de cloison 30×30×35','zamak',()=>({ops:[flxZ('Connecteur',0,35,[prfOutline({s:'XF-30',W:30,H:30,v:'2NVS',r:3})]),flxZ('Trou M6',-1,36,[],[[0,0,2.5]],true),flxX('Trou latéral',4,16,[],[[0,17.5,4]],true)]}),{est:'perçages',i:'Visserie fournie'}],
  ['BRK','XF','XFFB 30','Platine de liaison 30×70','alu',()=>({ops:flxPlate(70,30,6,flxPM(25,0,3.25).concat([[0,0,3.25]]))}),{mt:{'MC6S 6×14':2,'BRB 6.4×12':2,'XFAN 6':2,'MF6S 6×30':1}}],
  ['BRK','XD','XDFA 22 A','Équerre 20×20×20','alu',()=>({ops:flxCastB(20,20,20,2.5,5.5,[[0,11,3]],[[0,11,3]])}),{mt:{'MLC6S 5×8':2,'BRB 5.3×10':2,'XDAN 5 A':2},est:'lumières',bat:[20,20,20]}],
  ['BRK','XD','XDEF 22','Connecteur de cloison 22×22×25','alu',()=>({ops:[flxZ('Connecteur',0,25,[prfOutline({s:'XD-22',W:22,H:22,v:'2NVS',r:2})]),flxZ('Trou M5',-1,26,[],[[0,0,2.1]],true),flxX('Trou latéral',3,12,[],[[0,12.5,3]],true)]}),{est:'perçages',i:'Visserie fournie'}],
  // liaisons logées dans les rainures
  ['INB','XC','XMRY 20 B','Équerre intérieure 90° à collet, 33×33','acier',()=>({ops:[flxZ('Aile',-6.35,-3.35,[[[-6.35,-4],[0,-4],[0,-10],[26.65,-10],[26.65,10],[0,10],[0,4],[-6.35,4]]]),flxX('Aile',-6.35,-3.35,[[[-10,-36.35],[10,-36.35],[10,-3.35],[-10,-3.35]]]),
    flxZ('Trou M8',-7.35,-2.35,[],[[17.65,0,3.4]],true),flxX('Trou M8',-7.35,-2.35,[],[[0,-27.35,3.4]],true)]}),{lot:10,est:'collet de 8',i:'Cachée dans les rainures, vis de pression fournies'}],
  ['INB','XC','XMRY 20','Équerre intérieure 90° double','acier',()=>({ops:[flxY('Équerre',-10,10,[flxBend(33,33,6,90)]),flxZ('Trou',-1,7,[],[[-24,0,4.2]],true),flxX('Trou',-7,1,[],[[0,24,4.2]],true)]}),{lot:10,i:'Deux tôles de 3, visserie fournie'}],
  ['INB','XC','XMRY 20 A','Équerre intérieure 90° 28×28','acier',()=>({ops:[flxY('Équerre',-10,10,[flxBend(28,28,3,90)]),flxZ('Lumière',-1,4,[flxObl(-19,0,8.4,3)],[],true),flxX('Lumière',-4,1,[flxObl(0,19,8.4,3,true)],[],true)]}),{lot:10,mt:{'M6S 8×14':2,[R8]:2,'XCAN 8':2}}],
  ['INB','XC','XMRY 20×45 A','Équerre intérieure 45°','acier',()=>({ops:[flxY('Équerre',-10,10,[flxBend(28,28,3,45)]),flxZ('Lumière',-1,4,[flxObl(-19,0,8.4,3)],[],true)]}),{lot:10,mt:{'M6S 8×14':2,[R8]:2,'XCAN 8':2},i:'Trou de l’aile inclinée non dessiné'}],
  ['INB','XC','XMRX 20 A','Équerre intérieure 90° 39×26','acier',()=>({ops:[flxZ('Semelle',0,4,[flxR(-12,0,12,26)]),flxY('Collet',22,26,[flxR(-5,3,5,12)]),flxY('Aile',22,26,[flxR(-10,9,10,43)]),flxZ('Trou',-1,5,[],[[0,8,4.2]],true),flxY('Trou M8',21,27,[],[[0,35,3.4]],true)]}),{lot:10,mt:{'M6S 8×14':1,[R8]:1,'XCAN 8':1},i:'Vis de pression fournie'}],
  ['INB','XC','XMRW 20','Éclisse d’angle 90° 40×40','acier',()=>({ops:[flxZ('Éclisse',0,4,[flxBend(40,40,20,90)]),flxZ('Trous M8',-1,5,[],[[-30,10,3.4],[-10,30,3.4]],true)]}),{lot:10,i:'Vis de pression fournies'}],
  ['INB','XC','XMRW 20×45','Éclisse d’angle 45°','acier',()=>{const q=Math.SQRT1_2;return {ops:[flxZ('Éclisse',0,4,[flxBend(40,40,20,45)]),flxZ('Trous M8',-1,5,[],[[-30,10,3.4],[30*q-10*q,30*q+10*q,3.4]],true)]};},{lot:10,i:'Vis de pression fournies'}],
  ['INB','XC','XLCJ 5×76','Éclisse droite 76','acier',()=>({ops:[flxZ('Éclisse',0,5,[flxR(-38,-10,38,10)]),flxZ('Trous M8',-1,6,[],flxPM(22,0,3.4),true)]}),{lot:10}],
  ['INB','XC','XLCJ 5×140','Éclisse droite 140','acier',()=>({ops:[flxZ('Éclisse',0,5,[flxR(-70,-10,70,10)]),flxZ('Trous M8',-1,6,[],flxPM(22,0,3.4).concat(flxPM(57,0,3.4)),true)]}),{lot:10,i:'Vis de pression M8 fournies'}],
  ['INB','XC','XCFP 75','Connecteur parallèle 75','alu',()=>{const c=[[0,-12.5],[6.5,-12.5],[9,-9.8],[9,-7],[5.2,-7],[5.2,7],[9,7],[9,9.8],[6.5,12.5],[0,12.5]],f=s=>c.map(p=>[s*(p[0]+1.5),p[1]]);
    return {ops:[flxZ('Mors',0,75,[f(1)]),flxZ('Mors',0,75,[f(-1)]),flxX('Vis',-6,14,[],[[0,15.5,3],[0,59.5,3]])]};},{est:'forme des mors',i:'Lie deux profilés rainure contre rainure'}],
  ['INB','XC','XCEC 12','Connecteur de rainure Ø12','acier',()=>({ops:[flxZ('Cylindre',-23.5,0,[],[[0,0,6]]),flxX('Vis',-9,36,[],[[0,-11.75,3]]),flxX('Écrou',28,33,[flxR(-8,-18,8,-5.5)]),flxZ('Trou M8',-7,1,[],[[0,0,3.4]],true)]}),{est:'vis et écrou'}],
  ['INB','XC','XCAF 44','Étrier de fixation 44','zamak',()=>({ops:flxYoke(44,18,6,9,1.5,6,4).concat([flxY('Trou',-10,10,[],[[0,0,3.4]],true)])}),{est:'barrette',i:'Perçage du profilé Ø18,25 (gabarit XCAD 10/18)'}],
  ['INB','XC','XCAF 64','Étrier de fixation 64','zamak',()=>({ops:flxYoke(64,18,6,9,1.5,6,4).concat([flxY('Trou',-10,10,[],[[0,0,3.4]],true)])}),{est:'barrette',i:'Perçage du profilé Ø18,25 (gabarit XCAD 10/18)'}],
  ['INB','XC','XCAF 88','Étrier de fixation 88','zamak',()=>({ops:flxYoke(88,18,6,9,1.5,6,4).concat([flxY('Trous',-10,10,[],[[-22,0,3.4],[22,0,3.4]],true)])}),{est:'barrette',i:'Perçage du profilé Ø18,25 (gabarit XCAD 10/18)'}],
  ['INB','XF','XFAF 30','Étrier de fixation 30','acier',()=>({ops:flxYoke(30,12,5.3,5.8,1.3,4.5,2.5)}),{est:'barrette',i:'Perçage du profilé Ø12,2 (gabarit XFAD 12)'}],
  ['INB','XF','XFAF 60','Étrier de fixation 60','acier',()=>({ops:flxYoke(60,12,5.3,5.8,1.3,4.5,2.5)}),{est:'barrette',i:'Perçage du profilé Ø12,2 (gabarit XFAD 12)'}],
  ['INB','XD','XDFW 9','Éclisse d’angle 90° 20×20','acier',()=>({ops:[flxZ('Éclisse',0,3,[flxBend(20,20,9,90)]),flxZ('Trous',-1,4,[],[[-15.5,4.5,1.65],[-4.5,15.5,1.65]],true)]}),{est:'épaisseur et filetage',i:'Vis de pression fournies'}],
  ['INB','XD','XDFW 9x45','Éclisse d’angle 45°','acier',()=>{const q=Math.SQRT1_2;return {ops:[flxZ('Éclisse',0,3,[flxBend(20,20,9,45)]),flxZ('Trous',-1,4,[],[[-15.5,4.5,1.65],[11*q,20*q,1.65]],true)]};},{est:'épaisseur et filetage',i:'Vis de pression fournies'}],
  ['INB','XD','XDFC 9x40','Éclisse droite 40','acier',()=>({ops:[flxZ('Éclisse',0,3,[flxR(-20,-4.5,20,4.5)]),flxZ('Trous',-1,4,[],flxPM(14,0,1.65),true)]}),{est:'épaisseur et filetage',i:'Vis de pression fournies'}],
  // articulations
  ['ART','XC','XCFJ 44 F','Support articulé réglable 44','zamak',a=>rexArtGeom(['','','XC',44,44,33,6,0,0,'std'],a),{ang:33,i:'Se bloque à l’angle voulu · côté rainure : 2 MLC6S 8×14 et 2 XCAN 8 ; en bout : MLC6S 8×30'}],
  ['ART','XC','XCFJ 44','Articulation 44','zamak',a=>rexArtGeom(['','','XC',44,44,33,6,0,0,'std'],a),{ang:33,i:'Tourne librement · côté rainure : 2 MLC6S 8×14 et 2 XCAN 8 ; en bout : MLC6S 8×30'}],
  ['ART','XC','XCFJ 75 E','Articulation filée 75, rainure contre rainure','alu',a=>{const R=(P,t)=>{const c=Math.cos(t*Math.PI/180),s=Math.sin(t*Math.PI/180);return P.map(p=>[+(p[0]*c-p[1]*s).toFixed(6),+(p[0]*s+p[1]*c).toFixed(6)]);},b=flxR(-37.5,-12,37.5,12),h=[[-22,0],[22,0]];
    return {ops:[flxZ('Moitié basse',0,10.8,[b]),flxZ('Moitié haute',11.2,22,[R(b,a)]),flxZ('Axe',5,17,[],[[0,0,10]]),flxZ('Trous',-1,11,[],h.map(p=>p.concat([4.5])),true),flxZ('Trous',11,23,[],R(h,a).map(p=>p.concat([4.5])),true)]};},{ang:0,mt:{'MLC6S 8×14':4,'XCAN 8':4},est:'axe et perçages'}],
  // écrous, barrettes, rondelles, gabarits
  ['NUT','XC','XCAN 8','Écrou de rainure M8','acier',()=>({ops:flxNut(9,1.5,6.3,25,'M8')}),{lots:1}],
  ['NUT','XC','XCAN 6','Écrou de rainure M6','acier',()=>({ops:flxNut(9,1.5,6.3,25,'M6')}),{lots:1}],
  ['NUT','XC','XCAN 5','Écrou de rainure M5','acier',()=>({ops:flxNut(9,1.5,6.3,25,'M5')}),{lots:1}],
  ['NUT','XC','XCAP 500','Barrette de rainure 500','acier',()=>({ops:[flxY('Barrette',-250,250,[rexTee(0,0,9,1.5,6.3).map(p=>[p[0],-p[1]])])]}),{i:'À percer et tarauder où l’on veut'}],
  ['NUT','XC','XCAQ 20 CA','Rondelle de rainure 20×20','acier',()=>({ops:[flxZ('Rondelle',-5,0,[rexRect(20,20,1)]),flxZ('Trou',-6,1,[],[[0,0,4.2]],true)]}),{lot:10,i:'Kit avec un bouchon pour trou Ø10'}],
  ['NUT','XC','XCAQ 20×64 CA','Barrette-rondelle 20×64','acier',()=>({ops:[flxZ('Barrette',-5,0,[rexRect(64,20,1)]),flxZ('Trous',-6,1,[],flxPM(22,0,4.2),true)]}),{i:'Kit avec deux bouchons pour trou Ø10'}],
  ['NUT','XC','XLAQ 6','Écrou carré 20 M6','acier',()=>({ops:[flxZ('Écrou',-5,0,[flxR(-10,-10,10,10)]),{k:'hole',size:'M6',p:1,d:5,len:5}]}),{lot:50}],
  ['NUT','XC','XLAQ 8','Écrou carré 20 M8','acier',()=>({ops:[flxZ('Écrou',-5,0,[flxR(-10,-10,10,10)]),{k:'hole',size:'M8',p:1.25,d:6.8,len:5}]}),{lot:50}],
  ['NUT','XC','XCAD 10/18','Gabarit de perçage Ø10 et Ø18','acier',()=>({ops:[flxZ('Corps',0,16,[flxR(-33,-20,33,20)]),flxZ('Guide',15,24,[],[[-11,0,14]]),flxZ('Passage',-1,25,[],[[-11,0,9.125]],true)]}),{est:'détails',i:'Pour les étriers XCAF (Ø18,25) et les rondelles XCAQ (Ø10)'}],
  ['NUT','XC','18×16 12.2','Canon de perçage Ø12,2','acier',()=>({ops:[flxZ('Canon',0,16,[],[[0,0,9]]),flxZ('Alésage',-1,17,[],[[0,0,6.1]],true)]}),{i:'Se monte dans le gabarit XCAD 10/18'}],
  ['NUT','XF','XFAN 6','Écrou de rainure M6','acier',()=>({ops:flxNut(5.8,1.5,4.8,20,'M6')}),{lots:1,est:'largeur et hauteur'}],
  ['NUT','XF','XFAN 5','Écrou de rainure M5','acier',()=>({ops:flxNut(5.8,1.5,4.8,20,'M5')}),{lots:1,est:'largeur et hauteur'}],
  ['NUT','XF','XFAD 12','Gabarit de perçage Ø12,2','acier',()=>({ops:[flxZ('Corps',0,15,[flxR(-27,-12.5,27,12.5)]),flxZ('Passage',-1,16,[],[[7,0,6.1]],true)]}),{est:'détails',i:'Pour les étriers XFAF'}],
  ['NUT','XD','XDAN 5 A','Écrou de rainure M5','acier',()=>({ops:flxNut(4.4,1.4,4,15,'M5')}),{est:'largeur et hauteur'}],
  // caches et couvre-rainures
  ['CAP','XC','XCBE 44','Cache 44×44','pa',flxCapP(44,44,5),{lot:10}],['CAP','XC','XCBE 44×64','Cache 44×64','pa',flxCapP(44,64,5),{lot:10}],['CAP','XC','XCBE 64','Cache 64×64','pa',flxCapP(64,64,5),{lot:10}],
  ['CAP','XC','XCBE 44×88','Cache 44×88','pa',flxCapP(44,88,5),{lot:10}],['CAP','XC','XCBE 88','Cache 88×88','pa',flxCapP(88,88,5),{lot:10}],['CAP','XC','XCBE 44×132 A','Cache 44×132','pa',flxCapP(44,132,5),{lot:10}],
  ['CAP','XC','XCBE 88×132 A','Cache 88×132','pa',flxCapP(88,132,5),{lot:10}],['CAP','XC','XCBE 15×44','Cache 15×44','pa',flxCapP(15,44,3),{lot:10}],['CAP','XC','XCBE 24','Cache 24×24','pa',flxCapP(24,24,3),{lot:10}],
  ['CAP','XC','XCBE 24×34','Cache 24×34','pa',flxCapP(24,34,3),{lot:10}],['CAP','XC','XCBE 24×44','Cache 24×44','pa',flxCapP(24,44,3),{lot:10}],['CAP','XC','XCBE 44 A','Cache à 45°','pa',flxCapS('XCBA 44',5),{lot:10}],
  ['CAP','XC','XCBE 44 R','Cache d’angle arrondi 44','pa',flxCapS('XCBR 44',5),{lot:10}],['CAP','XC','XCBE 49 R','Cache d’angle arrondi 49','pa',flxCapS('XCBR 49',5),{lot:10,est:'épaisseur'}],
  ['CAP','XC','XCBE 20×44','Cache de profilé de guidage','pa',()=>({ops:[flxZ('Cache',0,6.5,[flxR(-22,-10,22,10)]),flxZ('Trous',-1,8,[],flxPM(17.25,-6,2.75).slice(0,1).concat([[-17.25,-6,2.75]]),true)]}),{lot:10,mt:{'MLC6S 5×10':2}}],
  ['CAP','XC','XCAC 2','Couvre-rainure alu','alu',{len:2000},{}],['CAP','XC','XCAC 3 P','Couvre-rainure PVC','pvc',{len:3000},{}],['CAP','XC','XCAC 25 P','Couvre-rainure PVC gris, en rouleau','pvc',{len:25000},{}],
  ['CAP','XF','XFBE 30','Cache 30×30','pa',flxCapP(30,30,3),{lot:10}],['CAP','XF','XFBE 30×60','Cache 30×60','pa',flxCapP(30,60,3),{lot:10}],['CAP','XF','XFEE 30','Cache 30×30 de cloison','pa',()=>({ops:[flxZ('Cache',0,3,[rexRect(30,30,4)])]}),{lot:10}],
  ['CAP','XF','XFBE 30 C','Cache d’équerre de coin','pa',()=>({ops:flxCorner(30,2,0)}),{lot:10,est:'cotes',i:'Pour l’équerre XFFA 30 C'}],['CAP','XF','XFEE 30 C','Cache d’équerre de coin, cloison','pa',()=>({ops:flxCorner(30,2,0)}),{lot:10,est:'cotes',i:'Pour l’équerre XFFA 30 C avec des profilés XFEB'}],
  ['CAP','XF','XFAC 3 T','Couvre-rainure PVC gris','pvc',{len:3000},{}],
  ['CAP','XD','XDBE 22 L','Cache 22×22','pa',()=>({ops:[flxZ('Cache',0,3,[rexRect(22,22,1.2)])]}),{}],['CAP','XD','XDEE 22','Cache 22×22 de cloison','pa',()=>({ops:[flxZ('Cache',0,3,[rexRect(22,22,3)])]}),{lot:10}],['CAP','XD','XDAC 3 P','Couvre-rainure PVC','pvc',{len:3000},{}],
  // pieds, platines d'extrémité, roulettes
  ['FOOT','XC','XCFS 8×40×43','Pied réglable M8 Ø40','pa',()=>flxPied('M8',40,74,43,6.5),{i:'Charge maxi 12 000 N',est:'forme de la base'}],
  ['FOOT','XC','XLFS 8','Pied réglable M8 Ø47','acier',()=>flxPied('M8',47,56,40,6),{i:'Charge maxi 400 N'}],
  ['FOOT','XC','XCFS 12×68','Pied réglable M12 Ø68','acier',()=>flxPied('M12',68,125,100,10),{i:'Charge maxi 2 500 N'}],
  ['FOOT','XC','XCFS 12×60×71','Pied réglable M12 à patte 95×60','pa',()=>flxPied('M12',60,106,71,10,{oval:1,ops:[flxZ('Base',0,20,[[[0,-30],[0,30,{c:[0,0],ccw:true}],[-52,13],[-52,-13,{c:[-52,0],ccw:true}]]]),flxZ('Trou Ø9',-1,21,[],[[-48,0,4.5]],true)]}),{i:'Charge maxi 15 000 N',est:'forme de la base'}],
  ['FOOT','XC','XCFS 16×60×115','Pied réglable M16 Ø60','inox',()=>flxPied('M16',60,150,115,13),{i:'Charge maxi 12 000 N'}],
  ['FOOT','XC','XLFS 20 P','Pied à rotule M20 pour pied à branches','pa',()=>flxPied('M20',60,103,54,13),{i:'Pour XEFG 64 et 70 · charge maxi 500 N',est:'diamètre de la base'}],
  ['FOOT','XC','XLFJ 69','Semelle antivibratoire Ø79','tpe',()=>({ops:[flxZ('Semelle',0,10,[],[[0,0,39.5]]),flxZ('Logement',4,11,[],[[0,0,34.5]],true)]}),{i:'Pour le pied XLFS 20 P',est:'hauteur'}],
  ['FOOT','XC','XCFE 44 M8','Platine d’extrémité 44×44 M8','zamak',()=>({ops:flxEnd(44,44,12,6,'M8',6)}),{mt:TT4,i:'Pour XCBL 44',est:'diamètre du bossage'}],
  ['FOOT','XC','XCFE 44 M12','Platine d’extrémité 44×44 M12','zamak',()=>({ops:flxEnd(44,44,12,6,'M12',6)}),{mt:TT4,i:'Pour XCBL 44',est:'diamètre du bossage'}],
  ['FOOT','XC','XCFE 44×64 M12A','Platine d’extrémité 44×64 M12','zamak',()=>({ops:flxEnd(44,64,15,8,'M12')}),{mt:TT4}],['FOOT','XC','XCFE 64 M12A','Platine d’extrémité 64×64 M12','zamak',()=>({ops:flxEnd(64,64,15,8,'M12')}),{mt:TT4}],
  ['FOOT','XC','XCFE 44×88 M12A','Platine d’extrémité 44×88 M12','zamak',()=>({ops:flxEnd(44,88,15,8,'M12')}),{mt:TT4}],['FOOT','XC','XCFE 88 M12A','Platine d’extrémité 88×88 M12','zamak',()=>({ops:flxEnd(88,88,15,8,'M12')}),{mt:TT4}],
  ['FOOT','XC','XCFE 49 R M16','Platine d’extrémité d’angle 49 M16','zamak',()=>({ops:[flxZ('Platine',-9,0,[flxHull('XCBR 49')]),flxZ('Bossage',-18,-8,[],[[0.5,0.5,10.5]]),flxZ('Trou M16',-19,1,[],[[0.5,0.5,7]],true),flxZ('Passages',-10,1,[],[[14.5,-19.5,3.25],[-19.5,14.5,3.25]],true)]}),{mt:{'MC6S-TT 6×30':2},i:'Pour XCBR 49'}],
  ['FOOT','XC','XCFB 44 F','Plaque de pied 100×100 pour 44×44','alu',()=>({ops:flxPlate(100,100,8,flxPM(37,37,4.5).concat(flxPM(16.8,16.8,3.25),[[0,0,4.5]]))}),{i:'Moment maxi 50 N·m · vissée par 1 MF6S 8×30 ou 4 MF6S 6×30'}],
  ['FOOT','XC','XCFB 88 F','Plaque de pied 145×145 pour 88×88','alu',()=>({ops:flxPlate(145,145,8,flxPM(60,60,4.5).concat(flxPM(22,22,4.5),flxPM(38.8,38.8,3.25)))}),{i:'Moment maxi 200 N·m · vissée par 4 MF6S 8×30 ou 4 MF6S 6×30'}],
  ['FOOT','XC','XCFF 44×130','Pied à sceller 130×130 pour 44×44','alu',()=>({ops:flxSocle(130,44.6,56,120,15,9,100)}),{i:'Moment maxi 250 N·m · fixation fournie',est:'parois et goussets'}],
  ['FOOT','XC','XCFF 64×210','Pied à sceller 210×210 pour 64×64','alu',()=>({ops:flxSocle(210,64.6,78,150,15,11,180)}),{i:'Moment maxi 750 N·m · fixation fournie',est:'parois et goussets'}],
  ['FOOT','XC','XCFF 88×260','Pied à sceller 260×260 pour 88×88','alu',()=>({ops:flxSocle(260,88.6,104,170,12,13.5,220)}),{i:'Moment maxi 1 500 N·m · fixation fournie',est:'parois et goussets'}],
  ['FOOT','XC','XEFG 64 T','Pied à trois branches pour 64×64','pa',()=>flxPattes(64),{i:'Charge maxi 800 N · rayon 200 mm · vis et brides fournies',est:'forme des branches'}],
  ['FOOT','XC','XEFG 64 D','Pied à deux branches pour 64×64','pa',()=>flxPattes(64,true),{i:'Charge maxi 800 N · envergure 400 mm · vis et brides fournies',est:'forme des branches'}],
  ['FOOT','XC','XEFG 70 T','Pied à trois branches pour tube XEFU 500','pa',()=>flxPattes(70),{i:'Charge maxi 800 N · rayon 200 mm · vis et brides fournies',est:'forme des branches'}],
  ['FOOT','XC','XEFU 500','Tube de réglage en hauteur 500','alu',()=>({ops:[flxZ('Tube',0,500,[rexRect(69.6,69.6,2)]),flxZ('Intérieur',-1,501,[rexRect(64.5,64.5,1)],[],true)]}),{i:'Pour XEFG 70 T ; un profilé de 64 coulisse dedans · manettes fournies, non dessinées',est:'épaisseur du tube'}],
  ['FOOT','XC','XCFA 170 S','Patte de fixation au sol 170','inox',()=>({ops:[flxY('Patte',-20,20,[[[0,46],[21,0],[57,0],[57,6],[25,6],[6,47.3],[6,170],[0,170]]]),flxX('Trous Ø9',-1,7,[],[[0,155,4.5],[0,128,4.5],[0,106,4.5]],true),flxZ('Trou Ø11',-1,7,[],[[42,0,5.5]],true)]}),{i:'Visserie côté profilé fournie',est:'épaisseur'}],
  ['FOOT','XC','XCAG 80 A','Roulette pivotante Ø80','acier',()=>({ops:flxCaster(0)}),{i:'Charge maxi 600 N · écrou XCAN 8 ou platine M12 · fixation fournie',est:'toutes les cotes sauf le diamètre 80'}],
  ['FOOT','XC','XCAG 80 BA','Roulette pivotante à frein Ø80','acier',()=>({ops:flxCaster(1)}),{i:'Charge maxi 600 N · écrou XCAN 8 ou platine M12 · fixation fournie',est:'toutes les cotes sauf le diamètre 80'}],
  ['FOOT','XF','XFFS 6×30','Pied réglable M6 Ø30','acier',()=>flxPied('M6',30,50,30,5),{i:'Hauteur sous profilé 28 à 36 mm · charge maxi 400 N'}],
  ['FOOT','XF','XFFA 100 S','Patte de fixation au sol 95','inox',()=>({ops:[flxY('Patte',-10,10,[[[0,40],[20,0],[46,0],[46,4],[22.6,4],[4,41],[4,95],[0,95]]]),flxX('Trous Ø7',-1,5,[],[[0,85,3.5],[0,55,3.5]],true),flxZ('Trou Ø7',-1,5,[],[[36,0,3.5]],true)]}),{i:'Visserie fournie',est:'épaisseur'}],
  ['FOOT','XD','XDFS 5x30','Pied réglable M5 Ø40','acier',()=>flxPied('M5',40,42,30,4),{i:'Hauteur sous profilé 21 à 30 mm · charge maxi 250 N',est:'diamètre de la base'}],
  // cloisons, portes, goulottes
  ['CLO','XC','XCEP L×10×44','Profilé de rive pour panneau de 6','alu',{len:3030},{i:'À percer Ø6,5 tous les 150 à 300 mm · MF6S 6×16 et XCAN 6',est:'forme intérieure'}],['CLO','XC','XCEP L×5×44','Profilé intermédiaire pour panneau','alu',{len:3030},{i:'À percer Ø6,5 tous les 150 à 300 mm · MF6S 6×16 et XCAN 6'}],
  ['CLO','XC','XCEP L×6×44','Profilé pour panneau de 2','alu',{len:3030},{i:'À percer Ø6,5 · MF6S 6×14 et XCAN 6'}],['CLO','XC','XLFL','Profilé de porte coulissante','alu',{len:3030},{i:'MLC6S 6×12 et XCAN 6',est:'parois'}],
  ['CLO','XC','XLFR 3','Bande de glissement de porte coulissante','pvc',{len:3000},{}],['CLO','XC','XCET 3 D','Joint de porte coulissante, panneaux de 4 à 5','pvc',{len:3000},{est:'section'}],['CLO','XC','XCET 3 A','Joint de bordure, panneau de 5 à 6','pvc',{len:3000},{est:'section'}],
  ['CLO','XC','XCET 3 C','Joint de grillage de 4 à 5','pvc',{len:3000},{est:'section'}],['CLO','XC','XCET 25','Joint caoutchouc, panneau de 4 à 6','epdm',{len:25000},{est:'section'}],
  ['CLO','XC','XCAM 14 A','Multibloc de panneau','pa',()=>({ops:[flxY('Bloc',-12.5,12.5,[[[0,0],[24,0],[24,21],[6,21],[0,15]]]),flxZ('Trou',-1,22,[],[[14,0,2.75]],true),flxX('Trou',-1,10,[],[[0,9,2.75]],true)]}),{lot:10,i:'Bride et vis fournies',est:'forme'}],
  ['CLO','XC','XCAH 50','Charnière polyamide 88×38','pa',()=>({ops:[flxZ('Ailes',0,8,[rexRect(88,38,3)]),flxY('Charnon',-19,19,[],[[0,8,6]]),flxZ('Trous',-1,9,[],flxPM(25,0,3.25),true)]}),{mt:{'MLC6S 6×12':2,'XCAN 6':2}}],
  ['CLO','XC','XCAH 110 A','Kit de charnière XC sur XC','alu',()=>({ops:flxHinge(28,28,114)}),{i:'Jeu de 4 mm entre profilés · visserie fournie'}],
  ['CLO','XC','XDEH 160','Poignée 160','pa',()=>({ops:[flxY('Poignée',-8,8,[[[-80,0],[-54,0],[-50,29],[50,29],[54,0],[80,0],[80,12],[60,45],[-60,45],[-80,12]]]),flxZ('Trous',-1,46,[],flxPM(64,0,2.75),true)]}),{i:'Entraxe 128 · convient aussi aux systèmes XF et XD · plaque d’adaptation XC fournie, non dessinée',mt:{'MC6S 5×20':2,'XCAN 5':2},est:'forme'}],
  ['CLO','XC','XCEL 60 B','Kit verrou à bille XC sur XC','alu',()=>({ops:flxBride(17,51)}),{i:'Verrou à bille et visserie fournis, non dessinés',est:'épaisseur'}],['CLO','XC','XCEL 60 BA','Kit verrou à bille XC sur XC, large','alu',()=>({ops:flxBride(43,51)}),{i:'Verrou à bille et visserie fournis, non dessinés',est:'épaisseur'}],
  ['CLO','XC','XCEL 60 WA','Support d’interrupteur XC sur XC','alu',()=>({ops:flxBride(43,51,0,1)}),{i:'Pour Schmersal AZ 15/16-B1 ou Guardmaster Trojan 5 (non fournis)',est:'épaisseur'}],['CLO','XC','XFEL 60 WA','Support d’interrupteur XC ou XF sur XC','alu',()=>({ops:flxBride(50,51,0,1)}),{i:'Pour Schmersal AZ 15/16-B1 ou Guardmaster Trojan 5 (non fournis)',est:'épaisseur'}],
  ['CLO','XC','XCCD L×22','Goulotte 22×22','alu',{len:3030},{i:'Se clipse dans une rainure XC',est:'parois'}],['CLO','XC','XCCD L×44','Goulotte 44×44','alu',{len:3030},{i:'Couvercle : XCCC 44',est:'parois'}],['CLO','XC','XCCD L×44×88','Goulotte 44×88','alu',{len:3030},{i:'Couvercle : XCCC 88',est:'parois'}],
  ['CLO','XC','XCCD L×88','Goulotte 88×88','alu',{len:3030},{i:'Couvercle : XCCC 88',est:'parois'}],['CLO','XC','XCCD L×88 D','Goulotte 88×88 cloisonnée','alu',{len:3030},{i:'Couvercle : XCCC 88',est:'parois'}],['CLO','XC','XCCC L×44','Couvercle de goulotte 44','alu',{len:3030},{est:'parois'}],['CLO','XC','XCCC L×88','Couvercle de goulotte 88','alu',{len:3030},{est:'parois'}],
  ['CLO','XC','5116127','Coude de goulotte 88×88 à 45°','alu',()=>flxElbow(45),{i:'Avec 2 adaptateurs 5116441, non dessinés',est:'épaisseur'}],['CLO','XC','5116125','Coude de goulotte 88×88 à 90°','alu',()=>flxElbow(90),{i:'Avec 2 adaptateurs 5116441, non dessinés',est:'épaisseur'}],['CLO','XC','5120361','Té de goulotte 88×88','alu',()=>flxTee(),{i:'Avec 3 adaptateurs 5116441, non dessinés',est:'épaisseur'}],
  ['CLO','XF','XFET 3 A','Joint de bordure, panneau de 4 à 5','pvc',{len:3000},{est:'section'}],['CLO','XF','XFET 3 C','Joint de grillage de 2 à 3','pvc',{len:3000},{est:'section'}],['CLO','XF','XFET 3 D','Joint de porte coulissante, panneaux de 4 à 5','pvc',{len:3000},{est:'section'}],
  ['CLO','XF','XFAM 6','Multibloc de panneau M6','pa',()=>({ops:flxMulti(16,17,22,7,2.2,12,5)}),{i:'Écrou carré M6 fourni',est:'forme'}],['CLO','XF','XFAH 110 B','Kit de charnière XF sur XF','alu',()=>({ops:flxHinge(20,20,111)}),{i:'Jeu de 4 mm entre profilés · visserie fournie'}],['CLO','XF','XFAH 110 A','Kit de charnière XF sur XC','alu',()=>({ops:flxHinge(20,28,111)}),{i:'Jeu de 4 mm entre profilés · visserie fournie'}],
  ['CLO','XF','XFEL 60 B','Kit verrou à bille XF sur XF','alu',()=>({ops:flxBride(17.5,38)}),{i:'Verrou à bille et visserie fournis, non dessinés',est:'épaisseur'}],
  ['CLO','XF','XFEL 60 BA','Kit verrou à bille XF sur XC','alu',()=>({ops:[flxY('Support',-30,30,[[[0,0],[4,0],[4,41],[9,41],[9,45],[-4.5,45],[-4.5,41],[0,41]]]),flxX('Lumières',-1,5,[flxObl(-17.5,14,6.5,5,true),flxObl(17.5,14,6.5,5,true)],[],true),flxZ('Trous',40,46,[],[[6.2,-20,2.1],[6.2,20,2.1]],true)]}),{i:'Verrou à bille et visserie fournis, non dessinés',est:'épaisseur'}],
  ['CLO','XF','XFEL 60 W','Support d’interrupteur XF sur XF','alu',()=>({ops:flxBride(50,35,0,1)}),{i:'Pour Schmersal AZ 15/16-B1 ou Guardmaster Trojan 5 (non fournis)',est:'épaisseur'}],
  ['CLO','XD','XDET 3 A','Joint de bordure, panneau de 3','pvc',{len:3000},{est:'section'}],['CLO','XD','XDET 3 C','Joint de grillage de 3 à 4','pvc',{len:3000},{est:'section'}],['CLO','XD','XDAM 2','Multibloc de panneau M5','pa',()=>({ops:flxMulti(15,14,16,5.4,1.8,9,4.2)}),{i:'Écrou carré M5 fourni · hauteur totale 22',est:'forme'}],['CLO','XD','XDAH 110 B','Kit de charnière XD sur XD','alu',()=>({ops:flxHinge(17,17,114)}),{i:'Jeu de 4 mm entre profilés · visserie fournie'}],
  // guidages
  ['LIN','XC','XCLP L×44','Profilé de guidage','alu',{len:3030},{i:'MF6S 6×12 et XCAN 6',est:'forme intérieure'}],['LIN','XC','XCLE 34×52','Patin de profilé de guidage 52','pe',()=>({ops:flxPatin(52)}),{mt:{'MC6S 8×14':1,'XCAN 8':1},i:'Pour XCLP',est:'forme'}],['LIN','XC','XCLE 34×80 A','Patin réglable de profilé de guidage 80','alu',()=>({ops:flxPatin(80,1)}),{i:'Pour XCLP · garnitures polyéthylène',est:'forme'}],
  ['LIN','XC','XCLB 20×30','Coulisseau de rainure','pe',()=>({ops:[flxY('Coulisseau',-15,15,[[[-10,0],[10,0],[10,4.9],[5.2,4.9],[5.2,8.5],[12,8.5],[12,13.5],[5.2,13.5],[5.2,17.1],[10,17.1],[10,22],[-10,22],[-10,17.1],[-5.2,17.1],[-5.2,13.5],[-12,13.5],[-12,8.5],[-5.2,8.5],[-5.2,4.9],[-10,4.9]]])]}),{i:'Glisse entre deux rainures XC · vis de pression fournie',est:'gorges'}],
  ['LIN','XC','XCAW 48','Galet Ø48','pa',()=>({prof:[[4.2,0],[10,0],[10,1],[24,1],[24,29],[10,29],[10,30],[4.2,30]],ops:[]}),{mt:{'M6S 8×30':1,[R8]:1,'XCAN 8':1},i:'Roulement et entretoise compris'}],
  ['LIN','XC','XCAW 48 G','Galet à joue Ø48 / Ø58','pa',()=>({prof:[[4.2,0],[10,0],[10,1],[24,1],[24,18.5],[29,18.5],[29,29],[10,29],[10,30],[4.2,30]],ops:[]}),{mt:{'M6S 8×30':1,[R8]:1,'XCAN 8':1},i:'Roulement et entretoise compris'}],
  ['LIN','XC','XCAY 44','Chape de galet 44','zamak',()=>({ops:[flxY('Chape',-22,22,[[[-22,0],[-22,-42],[22,-42,{c:[0,-42],ccw:true}],[22,0]]]),flxY('Passage du galet',-15.2,15.2,[flxR(-23,-70,23,-8)],[],true),flxY('Axe Ø8',-23,23,[],[[0,-42,4.2]],true),flxZ('Trou',-10,1,[],[[0,0,4.5]],true)]}),{i:'Axe à 42 mm, galet à 71 mm sous le profilé · MC6S 8×14 et XCAN 8, ou MC6S 8×30 en bout',est:'joues'}],
  ['LIN','XC','XCLZ 250×132','Chariot de poutre linéaire 250','alu',()=>({ops:flxSaddle(132,42,256,41.3,24)}),{i:'Embouts à ressorts, feutres et huile fournis',est:'gorges des arbres'}],['LIN','XC','XCLZ 300×220','Chariot de poutre linéaire 300','alu',()=>({ops:flxSaddle(220,51,306,63.5,30)}),{i:'Embouts à ressorts, feutres et huile fournis',est:'gorges des arbres'}],
  ['LIN','XC','XCLY L×88','Poutre linéaire 88×88','alu',{len:3030},{i:'Pour arbres XCLJ 10×3 · caches : 2 XCBE 88',est:'détails de la section'}],['LIN','XC','XCLY L×88×68','Poutre linéaire 68×88','alu',{len:3030},{i:'Pour arbres XDLJ 6×3 · caches : 2 XCBE 44×88 et 2 XCBE 15×44',est:'détails de la section'}],['LIN','XC','XCLY L×88×15','Adaptateur de poutre linéaire','alu',{len:3030},{i:'Pour profilé XC de 64 ou 88 et arbres XCLJ 10×3',est:'détails de la section'}],
  ['LIN','XC','XCLJ 10×3','Arbre acier Ø10','acier',{len:3000,d:10},{}],['LIN','XC','XDLJ 6×3','Arbre acier Ø6','acier',{len:3000,d:6},{}],
  ['LIN','XF','XFLB 25×50','Coulisseau de rainure','pe',()=>({ops:[flxZ('Plaque',-2.5,2.5,[flxR(-25,-12.5,25,12.5)]),flxZ('Guide',-5.5,5.5,[flxR(-12.5,-3.5,12.5,3.5)]),flxZ('Trous',-6,6,[],flxPM(18.5,0,2.75),true)]}),{i:'Glisse entre deux rainures XF · vis et écrous fournis',est:'guides'}]
];
function flxCaster(brake){ // sol à z = 0
  const o=[flxY('Roue Ø80',-12,12,[],[[0,40,40]]),flxY('Chape',-18,18,[[[-8,34],[8,34],[46,86],[46,98],[14,98]]]),flxY('Passage de la roue',-13,13,[[[-60,-1],[60,-1],[60,92],[-60,92]]],[],true),flxY('Roue Ø80',-12,12,[],[[0,40,40]]),
    flxY('Axe',-18,18,[],[[0,40,5]]),flxZ('Pivot',97,118,[],[[30,0,16]]),flxZ('Trou M12',100,119,[],[[30,0,5.1]],true)];
  if(brake)o.push(flxY('Pédale de frein',-15,15,[[[34,78],[38,70],[78,64],[78,70],[44,88]]]));return o.slice(1);
}
function flxElbow(a){
  const ri=a===90?88:72,ro=ri+88,T=q=>[Math.cos(q*Math.PI/180),Math.sin(q*Math.PI/180)],[c,s]=T(a),sec=(r0,r1,e)=>{const n=[-s*e,c*e];
    return [[r0,-e],[r1,-e],[r1,0],[r1*c,r1*s,{c:[0,0],ccw:true}],[r1*c+n[0],r1*s+n[1]],[r0*c+n[0],r0*s+n[1]],[r0*c,r0*s],[r0,0,{c:[0,0],ccw:false}]].map(p=>p[2]?p:[+p[0].toFixed(6),+p[1].toFixed(6)]);};
  const f=P=>P.filter((p,i)=>i===0||Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1])>1e-6),out=f(sec(ri,ro,0)).slice(0);
  if(Math.hypot(out[0][0]-out[out.length-1][0],out[0][1]-out[out.length-1][1])<1e-6)out[0]=out.pop();
  return {ops:[flxZ('Coude',0,88,[out]),flxZ('Intérieur',1.5,86.5,[sec(ri+1.5,ro-1.5,3)],[],true)]};
}
function flxTee(){
  const P=(w,e)=>{const r=88+w;return [[-132-e,w],[132+e,w],[132+e,88-w],[132,88-w],[44-w,176,{c:[132,176],ccw:false}],[44-w,176+e],[w-44,176+e],[w-44,176],[-132,88-w,{c:[-132,176],ccw:false}],[-132-e,88-w]].filter((p,i,a)=>{const q=a[(i+a.length-1)%a.length];return Math.hypot(p[0]-q[0],p[1]-q[1])>1e-6;});};
  return {ops:[flxZ('Té',0,88,[P(0,0)]),flxZ('Intérieur',1.5,86.5,[P(1.5,3)],[],true)]};
}
function flxMulti(W,D,H,w,lip,cw,th){ // bloc sur le profilé (z = 0), tête dans la rainure (le long de x), vis à travers
  const g=w/2-0.2;return [flxX('Bloc',-W/2,W/2,[[[-D/2,0],[D/2,0],[D/2-1,H],[1-D/2,H]]]),flxX('Col',-W/2+3,W/2-3,[[[-g,-lip-0.3],[g,-lip-0.3],[g,1],[-g,1]]]),flxX('Tête',-W/2+3,W/2-3,[[[-cw/2+0.8,-lip-0.2],[-cw/2+2.6,-lip-2.6],[cw/2-2.6,-lip-2.6],[cw/2-0.8,-lip-0.2]]]),
    flxX('Lumière',-W,W,[flxObl(0,H*0.52,th+0.6,H*0.22,true)],[],true)];
}
function flxPatin(L,a){
  const o=[flxY('Patin',-L/2,L/2,[[[-8.5,0],[8.5,0],[17.25,9.2],[17.25,10.8],[9.5,16.5],[9.5,18],[-9.5,18],[-9.5,16.5],[-17.25,10.8],[-17.25,9.2]]]),flxZ('Trous',-1,19,[],a?[[0,-26,3.4],[0,26,3.4]]:[[0,0,4.2]],true)];return o;
}
function flxSaddle(H,D,L,g,dp){ // dos rainuré XC tous les 44 (x = 0), creux recevant la poutre
  const P=[[0,0]];for(let y=H-22;y>0;y-=44)P.splice(1,0,...flxSl([0,H],[0,0],H-y).reverse());
  const back=[];for(let s=22;s<H;s+=44)back.push(...flxSl([0,H],[0,0],s));
  return [flxZ('Chariot',0,L,[[[0,0],[D,0],[D,g],[D-dp+8,g],[D-dp+8,g-5],[D-dp,g-5],[D-dp,H-g+5],[D-dp+8,H-g+5],[D-dp+8,H-g],[D,H-g],[D,H],[0,H]].concat(back)])];
}
/* ── fiche et aperçu d'un accessoire */
function flxView(ops,prof){
  // deux vues côte à côte : celle du plus grand contour, puis une perpendiculaire
  const big={XY:0,XZ:0,YZ:0},bb=P=>P.reduce((b,p)=>[Math.min(b[0],p[0]),Math.min(b[1],p[1]),Math.max(b[2],p[0]),Math.max(b[3],p[1])],[1e9,1e9,-1e9,-1e9]);
  const cir=c=>rexCirc(c[0],c[1],c[2]),E=ops.filter(o=>o.k==='ext'),pol=o=>(o.loops||[]).map(stdPolyPts).concat((o.circ||[]).map(cir));
  E.filter(o=>!o.cut).forEach(o=>pol(o).forEach(P=>{const b=bb(P);big[o.pl]+=(b[2]-b[0])*(b[3]-b[1]);}));
  const ax={XY:[0,1],XZ:[0,2],YZ:[1,2]},nrm={XY:2,XZ:1,YZ:0},rg=o=>o.pl==='XZ'?[-o.off-o.h,-o.off]:[o.off,o.off+o.h];
  const one=pl=>{const v={shapes:[],holes:[]};E.forEach(o=>{
    if(o.pl===pl)(o.cut?v.holes:v.shapes).push(...pol(o));
    else if(!o.cut)pol(o).forEach(P=>{const b=bb(P),B=[[0,0],[0,0],[0,0]];B[ax[o.pl][0]]=[b[0],b[2]];B[ax[o.pl][1]]=[b[1],b[3]];B[nrm[o.pl]]=rg(o);const u=B[ax[pl][0]],w=B[ax[pl][1]];v.shapes.push(flxR(u[0],w[0],u[1],w[1]));});});
    if(pl==='XY')ops.filter(o=>o.k==='hole').forEach(o=>v.holes.push(rexCirc(0,0,o.d/2)));
    const B=bb([].concat(...v.shapes));v.holes=v.holes.filter(P=>{const b=bb(P);return b[0]>=B[0]-1e-6&&b[1]>=B[1]-1e-6&&b[2]<=B[2]+1e-6&&b[3]<=B[3]+1e-6;}); // un creux qui déborde de la pièce la cacherait
    return v;};
  if(prof){const v=one('XZ');return {shapes:v.shapes,holes:v.holes,hid:[]};}
  const o1=Object.keys(big).sort((a,b)=>big[b]-big[a])[0],a=one(o1),b=one({XY:'XZ',XZ:'XY',YZ:'XZ'}[o1]);
  const A=bb([].concat(...a.shapes)),C=bb([].concat(...b.shapes)),dx=A[2]-C[0]+Math.max(6,(A[2]-A[0])*0.15),mv=P=>P.map(p=>[p[0]+dx,p[1]+(A[1]+A[3]-C[1]-C[3])/2]);
  if(Math.max(C[2]-C[0],C[3]-C[1])>8*Math.max(A[2]-A[0],A[3]-A[1]))return {shapes:a.shapes,holes:a.holes,hid:[]};
  return {shapes:a.shapes.concat(b.shapes.map(mv)),holes:a.holes.concat(b.holes.map(mv)),hid:[]};
}
const FLX_FAM={BRK:['flxBrk','Équerres et platines','rexBrk'],INB:['flxInb','Liaisons cachées','rexInb'],ART:['flxArt','Articulations','rexArt'],NUT:['flxNut','Écrous','rexNut'],
  CAP:['flxCap','Caches','rexCap'],FOOT:['flxFoot','Pieds','rexFoot'],CLO:['flxClo','Cloisons et portes','flxClo'],LIN:['flxLin','Guidages','flxLin']};
const FLX_LOTS=['10','100','250'];
function flxRow(ref){return FLX.find(r=>r[2]===ref)||null;}
function flxAcc(st){
  const r=flxRow(st.ref),[fam,sys,pat,nom,mat,g,o]=r,ext=typeof g==='object',L=ext?+st.len:0,a=o.ang!=null?+st.ang||0:0;
  const ref=ext?flxRef(pat,L):pat+(o.lots?' Q'+st.lot:''),sg=a<0?'−':'',A=sg+stdF(Math.abs(a))+'°';
  let G;
  if(ext)G=g.d?{ops:[flxZ('Arbre',0,L,[],[[0,0,g.d/2]])]}:{ops:[{k:'prof',sec:pat.replace(' L×',' '),W:0,H:0,L}]};
  else G=g(a);
  const name=nom+(ext?' × '+stdF(L):'')+(o.ang!=null?' à '+A:'')+' '+pat.replace(' L×',' ');
  const sp={key:'FLXACC|'+fam+'|'+ref+(ext?'|'+L:o.ang!=null?'|'+a:''),ref,norm:FLX_NORM,name,desig:nom+(ext?' × '+stdF(L):'')+(o.ang!=null?' à '+A:'')+' (réf. '+ref+')',
    mat:FLX_MAT[mat],color:FLX_COL[mat],ops:G.ops,reach:40,mount:o.mt||null,
    info:'Système '+sys+(ext?' · '+(g.len>=3030?'barre de 3 m (longueur 3030) ou coupé de 30 à 3000 mm':'vendu en longueur de '+g.len+' mm'):'')+(o.i?' · '+o.i:'')+(o.mt?' · visserie à part : '+Object.keys(o.mt).map(k=>o.mt[k]+' '+k).join(', '):'')+
      (o.lot?' · vendu par '+o.lot:o.lots?' · lot de '+st.lot:'')+(o.est?' · non coté au catalogue, estimé d’après le dessin : '+o.est:'')+' · réf. '+ref};
  if(G.prof)sp.prof=G.prof;
  if(!ext||g.d)sp.view=G.view||flxView(sp.ops,G.prof);
  if(G.ops.vue)sp.view.hid.push(G.ops.vue);
  if(G.tap){sp.tap=G.tap;sp.drop=G.drop;}
  if(o.ang)sp.art={nom:nom+' '+pat,a,H:o.ang,prep:'M8'};
  if(ext&&L>g.len)sp.checks=[{lvl:'warn',txt:'Vendu en longueurs de '+g.len+' mm : il en faudra plusieurs.'}];
  return sp;
}
Object.keys(FLX_FAM).forEach(f=>{
  const mine=FLX.filter(r=>r[0]===f),sys=['XC','XF','XD'].filter(s=>mine.some(r=>r[1]===s)),row=st=>flxRow(st.ref)||mine[0],ext=st=>typeof row(st)[5]==='object';
  const F=[{k:'sys',lab:'Système',show:()=>sys.length>1,opts:()=>sys.map(s=>[s,{XC:'XC — trame 44',XF:'XF — trame 30',XD:'XD — trame 22'}[s]]),def:()=>sys[0]},
    {k:'ref',lab:'Référence',opts:st=>mine.filter(r=>r[1]===st.sys).map(r=>[r[2],r[2].replace(' L×',' ')+' — '+r[3]]),def:st=>mine.find(r=>r[1]===st.sys)[2]}];
  if(mine.some(r=>typeof r[5]==='object'))F.push({k:'len',lab:'Longueur coupée L (mm)',show:ext,num:{min:10,max:25000,step:1},opts:()=>[['500','500']],def:()=>'500'});
  if(f==='ART')F.push({k:'ang',lab:'Angle (°) : 0 = en ligne, 90 = d’équerre',num:{min:-90,max:90,step:1},opts:()=>[['45','45']],def:()=>'45'});
  if(f==='NUT')F.push({k:'lot',lab:'Conditionnement',show:st=>!!row(st)[6].lots,opts:()=>FLX_LOTS.map(n=>[n,'Lot de '+n]),def:()=>'10'});
  STD_CATS.push({k:FLX_FAM[f][0],lab:FLX_FAM[f][1],grp:'prof',mk:'flx',fields:F,gen:flxAcc});
  STD_IC_CAT[FLX_FAM[f][0]]=FLX_FAM[f][2];
});
STD_IC_CAT.flxProf='prof';STD_MATIERE.flxProf='alu-anod-nat';
function flxIcKind(k){const t=FLX_FAM[k.split('|')[1]];return t?t[2]:'rexBrk';}
function flxIcBody(kind,S,E,fS,fV,dS){
  const p=(d,f)=>'<path d="'+d+'" fill="'+f+'" '+E+'/>';
  if(kind==='flxClo')return {d:dS,b:p('M3.5 2.5H20.5V21.5H3.5Z',fS)+p('M6 5H18V19H6Z','#dfe7ea')+p('M14.6 10H16.4V14.5H14.6Z','#4a4f56')};
  return {d:dS,b:p('M2.5 14.5H21.5V19.5H2.5Z',fS)+'<circle cx="7.5" cy="10" r="4.2" fill="#4a4f56" '+E+'/><circle cx="16.5" cy="10" r="4.2" fill="#4a4f56" '+E+'/>'+stdIcEll(7.5,10,1.3,1.3,S.hole)+stdIcEll(16.5,10,1.3,1.3,S.hole)};
}
/* ── outil Bâti (48-composants-rexroth-bati) : ce que chaque système propose */
Object.assign(BAT_EQ,{'XC-44':'XCFA 44 B','XF-30':'XFFA 30 A','XD-22':'XDFA 22 A'});
BAT_ART['XC-44']={art:'XCFJ 44 F'};
const FLX_PLAT={'XCBL 44':'XCFE 44 M12','XCBM 44×64':'XCFE 44×64 M12A','XCBL 44×64':'XCFE 44×64 M12A','XCBM 64':'XCFE 64 M12A','XCBL 64':'XCFE 64 M12A','XCBM 44×88':'XCFE 44×88 M12A','XCBL 44×88':'XCFE 44×88 M12A','XCBM 88':'XCFE 88 M12A','XCBL 88':'XCFE 88 M12A'};
function flxSpec(ref,st){const r=flxRow(ref);return stdSpec(FLX_FAM[r[0]][0],Object.assign({sys:r[1],ref},st||{}));}
function flxFeet(row){
  // pied sous un montant : [{sp, dz}] depuis le bas du profilé ; null si le catalogue n'a rien pour cette section
  const d=row[0],p=FLX_PLAT[d];
  if(p){const t=/^XCFE 44 M/.test(p)?12:15;return [{sp:flxSpec(p),dz:0},{sp:flxSpec('XCFS 12×68'),dz:-t-55}];}
  if(row[2]!==row[3]||row[9]==='S')return null;
  if(/^XC/.test(d))return [{sp:flxSpec('XCFS 8×40×43'),dz:-46}];
  return [{sp:flxSpec(/^XF/.test(d)?'XFFS 6×30':'XDFS 5x30'),dz:/^XF/.test(d)?-32:-26}];
}
