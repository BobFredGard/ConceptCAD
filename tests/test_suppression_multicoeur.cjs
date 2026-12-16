// V1.8.15 (Fred, « Fiabiliser le noyau multicœur ») : suppressions de face répétées sur occt/mt, 4 fils, trois programmes
// à la fois. Deux fils écrivaient en même temps dans les textes du chronomètre (CCChrono) et dans la liste des courbes d'une
// arête partagée (trous refermés en parallèle) : mémoire du noyau abîmée, « memory access out of bounds », pièce vide.
// Forme : face déplacée de la Barquette. Avant la correction, environ une suppression sur 1 000 cassait le noyau, PC chargé :
// ce test ne le voyait pas à tous les coups ; un échec ici n'est donc jamais un hasard à rejouer. Le juge complet est
// ThreadSanitizer (occt-build/README.md, « Conflits entre fils »).
const fs=require('fs'),path=require('path'),{fork}=require('child_process');
const MT=path.join(__dirname,'..','occt','mt'),TOURS=80,FACES=[3,19,20,22],VOLUME=1108966.703;
async function enfant(){
  const oc=await require('./noyau.cjs').charger();
  oc.FS.writeFile('/m.bin',fs.readFileSync(path.join(__dirname,'fixtures','multicoeur-face-deplacee.bin')));
  const s=new oc.TopoDS_Shape();oc.BinTools.Read(s,'/m.bin',new oc.Message_ProgressRange_1());
  const E=oc.TopAbs_ShapeEnum,x=new oc.TopExp_Explorer_2(s,E.TopAbs_FACE,E.TopAbs_SHAPE),F=[];
  while(x.More()){F.push(oc.TopoDS.Face_1(x.Current()));x.Next();}
  for(let t=0;t<TOURS;t++){
    const d=new oc.CCDefeaturing();d.SetShape(s);FACES.forEach(i=>d.AddFace(F[i]));d.SetToFillHistory(false);d.SetTimeLimit(60);
    // une fois sur dix avec le relevé des étapes : lui aussi doit supporter plusieurs fils
    if(t%10===9)d.SetDebug(true);
    if(!d.Build())throw new Error('suppression '+t+' refusée : '+d.Message());
    if((d.Trace()!=='')!==(t%10===9))throw new Error('relevé des étapes : seulement sur demande');
    const r=d.Shape(),G=new oc.GProp_GProps_1();oc.BRepGProp.VolumeProperties_1(r,G,false,false,false);const v=G.Mass();
    G.delete();r.delete();d.delete();
    if(Math.abs(v-VOLUME)>0.01)throw new Error('suppression '+t+' : volume '+v+' au lieu de '+VOLUME);
  }
}
if(process.env.SUPPR_MT_ENFANT)enfant().then(()=>process.exit(0)).catch(e=>{console.error(String(e&&e.stack||e).slice(0,600));process.exit(1);});
else(async()=>{
  const r=await Promise.all([1,2,3].map(()=>new Promise(ok=>{
    let err='';const p=fork(__filename,[],{env:{...process.env,SUPPR_MT_ENFANT:'1',OCCT_DIR:MT,OCCT_FILS:'4'},silent:true});
    p.stderr.on('data',b=>err+=b);p.stdout.on('data',b=>err+=b);p.on('exit',c=>ok({c,err}));})));
  let bad=0;r.forEach((o,i)=>{const bon=o.c===0;if(!bon)bad++;console.log((bon?'ok   ':'ÉCHEC ')+'programme '+(i+1)+' : '+TOURS+' suppressions de 4 faces sur 4 fils, même volume'+(bon?'':'\n'+o.err.slice(0,900)));});
  process.exit(bad?1:0);
})();
