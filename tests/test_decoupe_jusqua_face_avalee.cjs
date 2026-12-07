// V1.6.28 : découpe « jusqu'à une face » dont la face cible est avalée par la découpe elle-même (Fred, 07/12,
// MERLIN-44-003 : « à la fin, j'ai cette forme en orange venue de nulle part »). Une rainure arrêtée sur le
// fond d'un lamage et qui recouvre ce fond : dans la pièce finie, fond de rainure et fond de lamage ne font
// qu'une face, au nom de la rainure. La cible, cherchée dans la pièce affichée, n'y était plus : le triangle
// mémorisé tombait sur le dessous (normale opposée acceptée) → rainure traversante un rejeu sur deux.
// Attendu : profondeur stable d'un rejeu à l'autre, cible déplacée suivie dans le même rejeu, profondeur
// fausse enregistrée corrigée, aucun message de perte laissé à la fonction suivante.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;',ctx);
  const o=await vm.runInContext(String.raw`(async()=>{
    const out={fails:[],info:[]};const A=(c,m)=>{(c?out.info:out.fails).push(m);};
    confirm=function(){return true;};alert=function(){};
    docResetEmpty();doc.name='Banc';
    const rect=(id,x0,y0,x1,y1,z,host)=>{
      const sk={id,name:id,plane:host?'FACE':'XY',visible:false,origin:[0,0,z],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:{},entities:[],constraints:[],dims:[],seq:1};
      if(host)sk.host={feat:host,tag:'TOP',x:0,y:0,name:'Face 1'};
      const P=(x,y)=>addPoint(sk,x,y),p=[P(x0,y0),P(x1,y0),P(x1,y1),P(x0,y1)];
      for(let i=0;i<4;i++)sk.entities.push({id:'l'+i,t:'line',p1:p[i],p2:p[(i+1)%4]});
      doc.sketches.push(sk);return sk;};
    rect('sk1',-8,-25.5,8,25.5,0,null);rect('sk3',2.55,-12.5,4.75,17.5,12,'E1');
    // lamage Ø9,5 de 5 de profond (fond à Z7) + Ø6,15 débouchant, centre (0 ; 17,5) : la rainure, tangente au lamage, le recouvre
    {const sk={id:'sk2',name:'sk2',plane:'FACE',visible:false,origin:[0,0,12],axU:[1,0,0],axV:[0,1,0],axN:[0,0,1],points:{},entities:[],constraints:[],dims:[],seq:1,host:{feat:'E1',tag:'TOP',x:0,y:0,name:'Face 1'}};
     const c=addPoint(sk,0,17.5);sk.entities.push({id:'c0',t:'cpoint',p:c,hole:true});doc.sketches.push(sk);}
    doc.features.push({id:'E1',type:'extrude',name:'Bloc',sketchId:'sk1',distance:12,op:'add',visible:true,mid:false,upto:null,body:'b1'});
    doc.features.push({id:'H2',type:'hole',name:'Alésé',sketchId:'sk2',kind:'ream',d:6.15,thread:null,cbD:11,cbH:6.4,csD:13,csA:90,end:'through',depth:15,tip:140,flip:false,op:'cut',visible:true,body:'b1',reamD:9.5,reamH:5,reamTol:'H9',reamOff:null,pilot:'through'});
    const tour=()=>{markDirty();rebuild();};
    const F=id=>doc.features.find(f=>f.id===id);
    const corps=()=>bodies.find(b=>b&&!b.ghost&&b.shape);
    const vol=()=>occCoqueVolume(occLive.shape);
    tour();
    A(!!(occLive&&occLive.shape)&&!!corps(),'bloc et lamage construits par le noyau');
    // nom du fond du lamage (plan Z7), lu sur la pièce avant la rainure
    let nom=null;
    {const sh=corps().shape,x=new occt.TopExp_Explorer_2(sh,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
     while(x.More()){const fa=occFaceCur(x);try{const d=occSurfDesc(fa);if(d&&d.k==='pl'&&Math.abs(d.p[2]-7)<1e-6&&Math.abs(Math.abs(d.n?d.n[2]:1)-1)<1e-6)nom=nomsFaceDe(sh,fa);}catch(e){}x.Next();}x.delete();}
    A(!!nom,'fond du lamage nommé : '+nom);
    // rainure jusqu'à ce fond, enregistrée avec une profondeur fausse (traversante, comme dans le fichier de Fred)
    const E3={id:'E3',type:'extrude',name:'',sketchId:'sk3',distance:-12,op:'cut',visible:true,mid:false,through:false,body:'b1',
      upto:{ex:'H2',side:-1,faceId:{fi:0,bid:corps().id},nom}};
    E3.name=extName(E3);doc.features.push(E3);
    // bout de la rainure arrondi (congé 3 faces, comme sur la pièce de Fred) : c'est lui qui prenait toute la hauteur
    doc.features.push({id:'XF',type:'xfillet',mode3f:true,f3:[{pos:[3.65,-12.5,9.5],dim:[2.2,0,5],n:[0,1,0],st:'Plane'}],edges:[],visible:true,tangent:false,droit:true,name:'Congé 3 faces (1 face(s))',body:'b1'});
    let v5=null;const vAtt=()=>v5;
    // volume de référence : la même rainure à profondeur fixe −5
    {const u=E3.upto;E3.upto=null;E3.distance=-5;tour();v5=vol();E3.upto=u;E3.distance=-12;}
    tour();
    A(Math.abs(F('E3').distance+5)<1e-6,'1 : profondeur relue sur le fond du lamage : −5 ('+F('E3').distance+')');
    A(Math.abs(vol()-vAtt(5))<1e-3,'2 : même pièce qu’avec une rainure de 5 de profond ('+vol().toFixed(3)+' pour '+vAtt(5).toFixed(3)+')');
    nomsPerteLue();resolveExtrudeUpto(F('E3'));
    A(nomsPerteLue().length===0,'3 : aucun message de perte laissé à la première fonction du rejeu suivant');
    // la cible est bien avalée : son nom n'existe plus dans la pièce finie
    {let h=null;try{h=nomsRefFace(corps().shape,{nom});}catch(e){h=null;}
     const L=[],sh=corps().shape,x=new occt.TopExp_Explorer_2(sh,occt.TopAbs_ShapeEnum.TopAbs_FACE,occt.TopAbs_ShapeEnum.TopAbs_SHAPE);
     while(x.More()){const fa=occFaceCur(x);try{const d=occSurfDesc(fa);const n=occFaceOutNormal(fa);if(d&&d.k==='pl'&&n&&n[2]>0.999&&Math.abs(d.p[2]-7)<1e-6)L.push(nomsFaceDe(sh,fa));}catch(e){}x.Next();}x.delete();
     A(!h&&L.length===1,'4 : le fond du lamage ne fait plus qu’une face avec celui de la rainure, nom cible absent ('+L.join(', ')+')');try{if(h)h.delete();}catch(e){}nomsPerteLue();}
    // rejeux répétés : la profondeur ne bouge plus
    const vus=[];
    for(let k=0;k<5;k++){F('E1').distance=12+(k%2?0:1e-9);tour();vus.push(F('E3').distance+'/'+vol().toFixed(1));}
    A(vus.every(v=>v===vus[0])&&Math.abs(F('E3').distance+5)<1e-6,'5 : cinq rejeux de suite, même rainure ('+vus.join(' ')+')');
    A(resolveExtrudeUpto(F('E3'))===false&&Math.abs(F('E3').distance+5)<1e-6,'6 : cible avalée : la profondeur gardée reste');
    // la cible bouge (lamage de 6) : la rainure suit dans le même rejeu
    F('H2').reamH=6;tour();
    A(Math.abs(F('E3').distance+6)<1e-6,'7 : lamage approfondi à 6 : rainure à −6 sans second rejeu ('+F('E3').distance+')');
    F('H2').reamH=5;tour();
    A(Math.abs(F('E3').distance+5)<1e-6&&Math.abs(vol()-vAtt(5))<1e-3,'8 : lamage revenu à 5 : rainure à −5 ('+F('E3').distance+')');
    // document sans nom (ancien) : la recherche par le triangle mémorisé reste en place
    {const g=F('E3'),n0=g.upto.nom;delete g.upto.nom;let ok=true;try{resolveExtrudeUpto(g);}catch(e){ok=false;}
     A(ok,'9 : cible sans nom : ancien chemin toujours suivi');g.upto.nom=n0;g.distance=-5;}
    return out;})()`,ctx);
  o.info.forEach(m=>console.log('  ✓ '+m));
  if(o.fails.length){console.log('ECHECS :');o.fails.forEach(m=>console.log('  x '+m));process.exit(1);}
  console.log('TOUT EST CONFORME');
  process.exit(0);
})().catch(e=>{console.log('FATAL/FAIL',String((e&&e.stack)||e).slice(0,900));process.exit(1);});
