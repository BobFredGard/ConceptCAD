// V1.6.30 (Fred, 07/12/2026, MERLIN-44-000 : « Edition pièce -> je crée une esquisse dans la 002 et en sortant
// de l'esquisse, regarde où l'esquisse part », « le trou se fait du coup à la position de l'esquisse à sa sortie,
// donc décalée »).
// Quand on change de composant, le solide encore affiché est celui du composant QUITTÉ. Les projections relues
// avant le rejeu y cherchaient leurs arêtes : le cercle projeté de l'Esquisse 10 de 002 (Ø12 en 42,5 ; -105)
// partait sur un lamage Ø11 de 004 (0 ; -34,2), la ligne et le centre de perçage avec lui. Le rejeu suivant
// remettait les points, pas le tracé 3D.
// Ici : le solide d'un autre composant ne sert à aucune référence ; le tracé 3D suit une projetée recalée.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
const R=String.raw`
  const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
  const sHas=occHas,sList=occListEdges,sNoms=nomsSurAretes,sReb=rebuild,sUp=updateAllProjections,sRed=sk3dRedessine,sAuto=autosave;
  const cercle=(cx,cy,r,z)=>{const pts=[];for(let i=0;i<=24;i++){const a=i/24*Math.PI*2;pts.push([cx+r*Math.cos(a),cy+r*Math.sin(a),z]);}return {pts,mid:[cx+r,cy,z]};};
  try{
    confirm=function(){return true;};
    docResetEmpty();doc.name='MERLIN-44-000';
    asmEnsure();
    const n2=asmNewComp('MERLIN-44-002'),n4=asmNewComp('MERLIN-44-004');
    asmActivatePath([n2.occ.id]);
    att(doc===n2.comp.doc,'on édite la pièce 002');
    // Esquisse 10 : cercle projeté du trou Ø12, ligne de 113 qui part de son centre
    const sk={id:'sk10',name:'Esquisse 10 (face)',plane:'XY',origin:[0,0,17],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],visible:true,
      points:{O:{x:0,y:0},p1:{x:42.5,y:-105},p5:{x:42.5,y:8}},
      entities:[{id:'e3',t:'circle',pc:'p1',r:6,construction:true,proj:true,srcMid:[48.5,-105,17]},{id:'e6',t:'line',p1:'p1',p2:'p5'}],
      constraints:[{id:'e2',type:'fix',p:'p1'},{id:'e4',type:'fix',ent:'e3'},{id:'e7',type:'v',line:'e6'}],
      dims:[{id:'e14',type:'length',line:'e6',value:113}]};
    doc.sketches.push(sk);
    // deux solides factices : celui de 002 (trou Ø12) et celui de 004 (lamage Ø11)
    const S2={nom:'002',delete(){}},S4={nom:'004',delete(){}};
    occHas=function(){return true;};
    occListEdges=function(sh){return sh===S2?[cercle(42.5,-105,6,17)]:[cercle(0,-34.2,5.5,15.6)];};
    nomsSurAretes=function(sh,L){return L;};
    const p1=()=>[+sk.points.p1.x.toFixed(2),+sk.points.p1.y.toFixed(2)].join(' ; ');

    // 1. le solide affiché est celui de 004 (on en revient) : marqué « autre », rien ne s'y lit
    occLive={shape:S4,sig:'b1-004',autre:true};
    att(occRefShape()===null,'solide d’un autre composant : aucune référence ne s’y lit');
    att(projEdgesFor(sk)===null,'… ni les arêtes des projections');
    att(updateAllProjections()===false&&p1()==='42.5 ; -105','le cercle projeté reste sur son trou Ø12 ('+p1()+')');
    att(Math.abs(sk.entities[0].r-6)<1e-9&&sk.entities[0].srcMid[0]===48.5,'rayon et arête source gardés');
    // 2. son propre solide : la projection suit comme avant
    occLive={shape:S2,sig:'b1-002'};
    att(occRefShape()===S2,'solide du composant actif : lu comme avant');
    occListEdges=function(sh){return sh===S2?[cercle(40,-100,6,17)]:[cercle(0,-34.2,5.5,15.6)];};
    occLive={shape:S2,sig:'b1-002-b'};
    att(updateAllProjections()===true&&p1()==='40 ; -100','trou déplacé dans la pièce : le cercle projeté le suit ('+p1()+')');
    // 3. sans la marque, le solide de 004 emportait le cercle (le défaut) — la marque est ce qui le retient
    occLive={shape:S4,sig:'b1-004-b'};
    att(updateAllProjections()===true&&p1()==='0 ; -34.2','témoin : sans la marque, le cercle part sur le lamage de 004');
    sk.points.p1.x=42.5;sk.points.p1.y=-105;sk.points.p5.x=42.5;sk.points.p5.y=8;sk.entities[0].r=6;sk.entities[0].srcMid=[48.5,-105,17];

    // 4. changer de composant marque le solide affiché, avant le rejeu
    occLive={shape:S2,sig:'b1-002'};
    let vu=null;
    rebuild=function(){vu={autre:!!(occLive&&occLive.autre),ref:occRefShape(),doc};};
    asmActivatePath([n4.occ.id]);
    att(vu&&vu.doc===n4.comp.doc&&vu.autre===true&&vu.ref===null,'passer à 004 : le solide de 002 encore affiché est marqué avant le rejeu');
    occLive={shape:S4,sig:'b1-004'};vu=null;
    asmActivatePath([n2.occ.id]);
    att(vu&&vu.doc===n2.comp.doc&&vu.autre===true&&vu.ref===null,'revenir à 002 : le solide de 004 est marqué à son tour');
    att(updateAllProjections()===false&&p1()==='42.5 ; -105','retour dans 002 : l’esquisse n’a pas bougé ('+p1()+')');
    rebuild=sReb;occLive=null;

    // 5. projetée recalée sans effet sur le solide : le tracé 3D est repris
    let red=0;
    updateAllProjections=function(){return true;};sk3dRedessine=function(){red++;};autosave=function(){};
    att(projRefreshRerun(0)===false&&red===1,'projetée recalée sans rejeu : le tracé 3D des esquisses est redessiné');
  }finally{occHas=sHas;occListEdges=sList;nomsSurAretes=sNoms;rebuild=sReb;updateAllProjections=sUp;sk3dRedessine=sRed;autosave=sAuto;occLive=null;}
  return {ATT,OK};
`;
const o=vm.runInContext('(function(){'+R+'})()',ctx);
console.log('=== V1.6.30 : projections — jamais sur le solide d’un autre composant ===');
o.OK.forEach(m=>console.log('  ✓ '+m));
o.ATT.forEach(m=>console.log('  ✗ '+m));
console.log(o.ATT.length?'ÉCHEC : '+o.ATT.length:'OK');
process.exit(o.ATT.length?1:0);
