// V1.7.31 : congé qui finit sur un petit congé existant (Fred, 09/12, Carter Droit, R4,25 sur « Arête 488 » :
// « je n'ai toujours pas de jonction auto » ; « Ça servira partout »). Le noyau d'origine refusait dès que le
// rayon dépassait celui du rebord au bout (R2,5) ; le noyau retouché (occt-build/conges-jonction.cjs) ferme le
// bout par une plaque raccordée au rebord, au second essai seulement (CCFillet.SetJonction).
// Pièce : coin de 16 mm (18 faces, fixtures/conge-jonction-coin.brep) — paroi et fond d'une rainure courbe,
// le fond remonte en douceur vers un rebord arrondi R2,5 ; l'arête paroi/fond finit sur ce rebord.
// V1.7.32 : le coin symétrique de la rainure jumelle (Fred : « celui de droite presque parfaitement mais pas celui
// de gauche » ; « Il faut que la réparation soit universelle ! ») : fixtures/conge-jonction-jumeau.brep (28 faces).
// La courbe de raccord y partait hors de la face (tangence prise dans le sens de l'arête d'origine) et coupait la
// face plane au sommet : plaque plissée, solide invalide.
const vm=require('vm'),fs=require('fs'),path=require('path');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  sandbox.__breps=['conge-jonction-coin.brep','conge-jonction-jumeau.brep'].map(n=>new Uint8Array(fs.readFileSync(path.join(__dirname,'fixtures',n))));
  vm.runInContext('occt=__realOcct;occtReady=true;alert=function(){};',ctx);
  const R=vm.runInContext(`(()=>{
    const P=[],KO=[];const att=(ok,m)=>{P.push((ok?'  ✓ ':'  ✗ ')+m);if(!ok)KO.push(m);};
    const J=occt.CCFillet;
    att(!!(J&&J.SetJonction&&J.Candidats),'noyau avec la jonction des congés (CCFillet)');
    if(!J)return P.join('\\n')+'\\n*** ÉCHECS : 1 ***';
    const CAS=[{nom:'coin',M:[36.1846,31.5,18.7413]},{nom:'coin symétrique',M:[34.4135,31.5,-21.8236]}];
    CAS.forEach((cas,ic)=>{
    P.push(' — '+cas.nom);
    const s=occBrepRead(__breps[ic]);
    att(occCoqueValide(s),'coin d’essai valide');
    const v0=occCoqueVolume(s);
    const E=occListEdges(s),M=cas.M;
    const d=e=>Math.hypot(e.mid[0]-M[0],e.mid[1]-M[1],e.mid[2]-M[2]);
    const e=E.slice().sort((a,b)=>d(a)-d(b))[0];
    att(e&&d(e)<0.01,'arête paroi/fond trouvée');
    // 1) noyau d'origine (jonction éteinte) : refus, avec un bout « prolongé sur une arête » signalé
    {
      const h=occEdgeAt(s,e.src),mf=new occt.BRepFilletAPI_MakeFillet(s,0);
      J.SetJonction(false);J.RazCandidats();mf.Add_2(4.25,h);
      let ok=false;try{mf.Build();ok=mf.IsDone();}catch(x){ok=false;}
      att(!ok,'R4,25 refusé par le calcul d’origine (sinon la pièce d’essai ne teste plus rien)');
      att(J.Candidats()>0,'bout prolongé sur une arête signalé ('+J.Candidats()+')');
      try{mf.delete();}catch(x){}try{h.delete();}catch(x){}
    }
    // 2) par l'appli : second essai avec la jonction
    for(const [r,vMin,vMax] of [[2.4,13,17],[3,19,24],[4.25,30,37]]){
      const w=[];let sh=null;
      try{sh=occFilletRun(s,[{src:e.src,r,mid:e.mid.slice()}],w,false,{});}catch(x){sh=null;}
      const dv=sh?occCoqueVolume(sh)-v0:null;
      att(!!sh,'R'+r+' : congé fait');
      att(sh&&occCoqueValide(sh),'R'+r+' : solide valide');
      att(dv!=null&&dv>vMin&&dv<vMax,'R'+r+' : matière ajoutée '+(dv==null?'?':dv.toFixed(2))+' mm³ (entre '+vMin+' et '+vMax+')');
      att(!J.Jonction(),'R'+r+' : jonction éteinte après le calcul');
      try{sh&&sh.delete();}catch(x){}
    }
    try{s.delete();}catch(x){}
    });
    return P.join('\\n')+(KO.length?'\\n*** ÉCHECS : '+KO.length+' ***':'\\n*** TOUT PASSE ***');
  })()`,ctx);
  console.log(R);
  if(/ÉCHECS/.test(R))process.exit(1);
})().catch(e=>{console.error(e);process.exit(1);});
