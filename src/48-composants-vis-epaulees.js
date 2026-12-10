/* ---------- vis épaulées Emile Maurin (V1.7.42) ----------
   Demande de Fred : « Assemblage : Normalisée -> il faudrait ajouter les vis Epaulées d'Emile-Maurin ».
   Onglet « Vis épaulées » de la fenêtre des composants normalisés (48-composants-normalises), cotes,
   longueurs et références des fiches du fabricant :
     · 31-52 : épaulement h8 — 31-520 acier 12.9, 31-525 inox A2 ;
     · 31-53 : épaulement f9 — 31-530 acier 12.9, 31-535 inox A2.
   Référence de commande = série - Ø du filetage - longueur de l'épaulement (31-520-6-30).
   Origine sous la tête, vis vers −Z, comme une CHC. Hors fiche, d'après l'ISO 7379 : profondeur du
   six pans, gorge entre l'épaulement et le filetage (Ø d − 1,4 pas, largeur 2,5 pas).
   « Sur des trous » : trou où l'épaulement passe → la tête se pose sur l'assise ; trou plus petit
   que l'épaulement (taraudage) → c'est l'épaulement qui s'y appuie (stdShoulderOff). */
// [filetage, d2 épaulement, l2 (filetage + gorge), l3 hauteur de tête, s1 clé, t prise de clé]
const STD_EPAUL=[['M3',4,7,3,2,1.5],['M4',5,8,4,2.5,2],['M5',6,9.5,4.5,3,2.4],['M6',8,11,5.5,4,3.3],['M8',10,13,7,5,4.2],
  ['M10',12,16,9,6,4.9],['M12',16,18,11,8,6.6],['M16',20,22,14,10,8.8],['M20',24,27,16,12,10]];
const STD_EPAUL_DK={M3:7,M4:9,M5:10,M6:13,M8:16,M10:18,M12:24,M16:30,M20:36}; // Ø de tête (M4 : 8 en série 31-52)
const STD_EPAUL_L1=[16,20,25,30,35,40,45,50,55,60,65,70,80,90,100];
// longueurs d'épaulement l1 tenues au catalogue, par série et matière
const STD_EPAUL_L=(()=>{
  const s=(a,b)=>[4,5,6,8,10,12,15].concat(STD_EPAUL_L1,[110,120,130,140,150,160,180,200]).filter(v=>v>=a&&v<=b);
  const sans15=(a,b)=>s(a,b).filter(v=>v!==15);
  const large=[16,20,25,30,40,50,60,70,80,90,100]; // longueurs de l'inox f9
  return {
    h8A:{M3:s(6,30),M4:s(6,50),M5:s(6,80),M6:s(8,100),M8:s(10,130),M10:s(10,150),M12:s(25,200),M16:s(30,200),M20:s(40,200)},
    h8I:{M3:s(6,25),M4:s(6,50),M5:s(6,80),M6:s(8,100),M8:s(10,100),M10:s(15,100),M12:s(25,140),M16:s(30,140),M20:s(40,140)},
    f9A:{M3:sans15(4,30),M4:sans15(5,40).filter(v=>v!==35),M5:sans15(10,80),M6:s(16,100),M8:s(16,100),M10:s(16,100),M12:s(25,100),M16:s(30,100),M20:s(50,100)},
    f9I:{M3:sans15(4,16),M4:sans15(5,30),M5:[10,12,16,20,25,30,40,50,60],M6:large.filter(v=>v<=60),M8:large,M10:large,M12:large.filter(v=>v>=30)}
  };
})();
function stdShoulderLens(st){return STD_EPAUL_L[(st.type==='f9'?'f9':'h8')+(st.mat==='inox'?'I':'A')];}
function stdShoulder(st){
  const f9=st.type==='f9',inox=st.mat==='inox',r=STD_EPAUL.find(x=>x[0]===st.size)||STD_EPAUL[3];
  const M=r[0],d=+M.slice(1),d2=r[1],k=r[3],s=r[4],t=r[5],L=+st.len,P=STD_ISO_PAS[M][0],mod=st.fil==='mod';
  const l2=M==='M6'&&f9&&!inox?10:r[2],dk=M==='M4'&&!f9?8:STD_EPAUL_DK[M]; // écarts entre les deux fiches
  const c=Math.min(P,d*0.15),ch=Math.max(0.1,dk*0.04),g=2.5*P,rg=d/2-0.7*P,z=-L-l2;
  const ref='31-5'+(f9?3:2)+(inox?5:0)+'-'+d+'-'+L,tol=f9?'f9':'h8';
  return {seat:'under',sink:0,shoulder:{d:d2,L},key:'EPAUL|'+ref+(mod?'|filet':''),norm:'Emile Maurin '+ref,
    desig:'Ø'+d2+' '+tol+' × '+L+' — '+M+' (réf. '+ref+')',name:'Vis épaulée Ø'+d2+'×'+L+' '+M+' ('+ref+')',
    mat:inox?{name:'Inox',rho:7.93}:null,
    info:'Vis épaulée six pans creux, '+(inox?'inox A2':'acier 12.9')+' · épaulement Ø'+d2+' '+tol+' × '+L+' · filetage '+M+', l2 '+stdF(l2)+
      ' · tête Ø'+stdF(dk)+' × '+stdF(k)+' · clé '+stdF(s),
    prof:[[0,z],[d/2-c,z],[d/2,z+c],[d/2,-L-g],[rg,-L-g],[rg,-L],[d2/2,-L],[d2/2,0],[dk/2,0],[dk/2,k-ch],[dk/2-ch,k],[0,k]],
    ops:[{k:'hex',z:k,s,t}],
    thr:{size:M,p:P,r:d/2,z:z+(l2-g)/2,lenMode:'full',len:l2-g,model:mod}};
}
function stdShoulderOff(sp,h){
  // Pose « Sur des trous » : remontée de la vis quand l'épaulement ne passe pas dans le trou
  return sp.shoulder&&h.r<sp.shoulder.d/2-0.005?sp.shoulder.L:0;
}
function stdShoulderKept(q,was,sp){
  // Pièce modifiée : une vis posée sur son épaulement y reste → décalage, ou null
  return was&&was.shoulder&&sp.shoulder&&q.align&&q.align.off&&Math.abs(q.align.off[2]-was.shoulder.L)<1e-6?sp.shoulder.L:null;
}
function stdShoulderFields(){return [ // fonction : STD_CATS, dans un fichier lu avant, en a besoin dès le chargement
  {k:'type',lab:'Série',opts:()=>[['h8','31-52 — épaulement h8'],['f9','31-53 — épaulement f9']]},
  {k:'mat',lab:'Matière',opts:()=>[['acier','Acier classe 12.9'],['inox','Inox A2']]},
  {k:'size',lab:'Filetage',opts:st=>{const T=stdShoulderLens(st);return STD_EPAUL.filter(r=>T[r[0]]).map(r=>[r[0],r[0]+' — épaulement Ø'+r[1]]);},def:()=>'M6'},
  {k:'len',lab:'Longueur de l’épaulement (mm)',opts:st=>(stdShoulderLens(st)[st.size]||[]).map(v=>[String(v),String(v)]),
    def:st=>{const T=stdShoulderLens(st)[st.size]||[],r=STD_EPAUL.find(x=>x[0]===st.size);return r&&T.length?String(T.find(v=>v>=2.5*r[1])||T[T.length-1]):'';}},
  {k:'fil',lab:'Filet',opts:()=>[['cos','Cosmétique (spirale dessinée)'],['mod','Modélisé (profil ISO, impression 3D)']]}];}
