// V1.3.31 : mesure (Ctrl+clic) entre un PLAN DE CONSTRUCTION (doc.cgeo : plan, ou un des 3 plans
// d'un repère) et une face plane ou un cylindre (90-10 mesPlanAt / mesCgPlanAt / mesCgPlanDe /
// measurePair, 90-15 choix3dListe). Demande de Fred (03/12) : « Je ne peux pas mesurer entre un
// plan créé et une face ou un cylindre ». Avant : seuls les 3 petits plans du repère d'origine
// entraient dans la mesure ; un plan créé était ignoré (le clic tombait sur la pièce derrière).
// Banc sans noyau : les faces sont décrites par leur géométrie exacte ({kind:'plan'|'cyl'}).
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=`
    const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
    confirm=function(){return true;};alert=function(){};
    const V=(x,y,z)=>new THREE.Vector3(x,y,z);
    const _clear=clearMeasure;clearMeasure=()=>{measureGroup=null;selGroup=null;_clear();}; // banc : objets three factices
    docResetEmpty();
    const P1=cgNew('plane','offset',[{k:'o',id:'XY'}],{d:15});           // plan créé à z=15, normale +Z
    const P2=cgNew('plane','angle',[{k:'o',id:'XY'},{k:'o',id:'X'}],{a:30}); // plan à 30° autour de X
    const Rp=cgNew('frame','zx',[{k:'o',id:'O'},{k:'o',id:'Z'}],{});                 // repère créé (3 plans)
    // ── 1. le plan créé devient un plan de mesure ──
    const pl=mesCgPlanDe(P1.id,null,null);
    att(pl&&pl.cg===P1.id&&pl.geom.kind==='plan'&&Math.abs(pl.geom.p.z-15)<1e-9&&Math.abs(pl.geom.n.z-1)<1e-9,'1 : plan créé → plan de mesure (origine z=15, normale Z)');
    att(mesLib(pl)==='Plan « '+P1.name+' » (construction)','2 : libellé « '+mesLib(pl)+' »');
    const sx=mesCgPlanDe(Rp.id,'YZ',null);
    att(sx&&Math.abs(Math.abs(sx.geom.n.x)-1)<1e-9&&sx.plane===Rp.name+' · YZ','3 : plan YZ d’un repère créé : normale X, nom « '+(sx&&sx.plane)+' »');
    att(mesCgPlanDe(Rp.id,null,null)===null,'4 : le repère entier (sans plan précis) n’est pas un plan de mesure');
    const ax=cgNew('axis','ref',[{k:'o',id:'X'}],{});att(!ax||mesCgPlanDe(ax.id,null,null)===null,'5 : un axe n’est pas un plan de mesure');
    // ── 2. plan créé ↔ face plane ──
    const face=(n,p,pt)=>({mesh:null,faceIndex:0,point:pt||p.clone(),geom:{kind:'plan',n,p}});
    clearMeasure();
    let ok=measurePair(pl,face(V(0,0,1),V(0,0,40),V(3,4,40)));
    att(ok&&/Face parallèle au plan « Plan 1 » : 25\\.00 mm/.test(faceEl.textContent),'6 : face parallèle : distance exacte (« '+faceEl.textContent+' »)');
    clearMeasure();
    ok=measurePair(face(V(0,0,-1),V(0,0,-5),V(1,1,-5)),pl);
    att(ok&&/: 20\\.00 mm/.test(faceEl.textContent),'7 : face d’abord, plan ensuite, normales opposées : 20 mm (« '+faceEl.textContent+' »)');
    clearMeasure();
    ok=measurePair(pl,face(V(1,0,0),V(10,0,0),V(10,0,25)));
    att(ok&&/angle=90\\.00°/.test(faceEl.textContent)&&/plan « Plan 1 »/.test(faceEl.textContent),'8 : face perpendiculaire : angle 90° (« '+faceEl.textContent+' »)');
    const pl2=mesCgPlanDe(P2.id,null,null);clearMeasure();
    ok=measurePair(pl2,face(V(0,0,1),V(0,0,7)));
    att(ok&&/angle=30\\.00°/.test(faceEl.textContent),'9 : plan à 30° ↔ face du dessus : angle 30° (« '+faceEl.textContent+' »)');
    // ── 3. plan créé ↔ cylindre ──
    const cyl=(axis,center,r)=>({mesh:null,faceIndex:0,point:center.clone(),geom:{kind:'cyl',axis,center,r}});
    clearMeasure();
    ok=measurePair(pl,cyl(V(1,0,0),V(0,0,27),4));
    att(ok&&/Axe ↔ plan « Plan 1 » : 12\\.00 mm \\(axe parallèle au plan\\)/.test(faceEl.textContent)&&/Ø=8\\.00/.test(faceEl.textContent),'10 : cylindre d’axe parallèle : axe à 12 mm du plan (« '+faceEl.textContent.replace(/\\n/g,' · ')+' »)');
    clearMeasure();
    ok=measurePair(cyl(V(0,0,1),V(5,5,0),3),pl);
    att(ok&&/axe ⊥ plan/.test(faceEl.textContent),'11 : cylindre d’axe perpendiculaire : « axe ⊥ plan » (« '+faceEl.textContent.replace(/\\n/g,' · ')+' »)');
    clearMeasure();
    ok=measurePair(pl,cyl(V(0,Math.cos(Math.PI/6),Math.sin(Math.PI/6)),V(0,0,15),2));
    att(ok&&/angle axe\\/plan=30\\.0°/.test(faceEl.textContent),'12 : cylindre incliné : angle 30° (« '+faceEl.textContent.replace(/\\n/g,' · ')+' »)');
    // ── 4. le clic : un plan créé sous le curseur est pris par la mesure ──
    const _cgPickAt=cgPickAt,_mesPick=mesPick;
    const ev={clientX:100,clientY:100,ctrlKey:true};
    cgPickAt=()=>({id:P1.id,sub:null,dist:50,plane:true});
    mesPick=()=>null;
    let q=mesPlanAt(ev);
    att(q&&q.cg===P1.id,'13 : Ctrl+clic sur le plan créé (rien devant) : le plan est pris');
    mesPick=()=>({distance:30});
    att(mesPlanAt(ev)===null,'14 : une face de la pièce DEVANT le grand plan : la face passe d’abord');
    mesPick=()=>({distance:80});
    att(!!mesPlanAt(ev),'15 : la pièce DERRIÈRE le plan : le plan est pris');
    mesPlanPose(q);
    att(mesPlanAt(ev)===null,'16 : plan déjà pris : le 2ᵉ clic au même endroit va à la face vue à travers');
    att(cgSelSig().indexOf('#'+P1.id)>=0,'17 : le plan pris dans la mesure est surligné (signature de dessin)');
    clearMeasure();
    att(mesPlan===null&&cgSelSig()==='','18 : mesure effacée : plus de plan, plus de surlignage');
    cgPickAt=()=>({id:ax?ax.id:'?',sub:null,dist:50,plane:false});
    att(mesPlanAt(ev)===null,'19 : un axe de construction sous le clic : pas un plan de mesure');
    cgPickAt=_cgPickAt;mesPick=_mesPick;
    // ── 5. choisi dans la liste du clic long ──
    mfPickForce={cgPlan:pl};
    att(mesPlanAt(ev)===pl,'20 : plan choisi dans la liste du clic long : pris tel quel');
    mfPickForce=null;
    // ── 6. face puis plan créé (mesPlanClic) ──
    clearMeasure();
    mesEtrangere=face(V(0,0,1),V(0,0,40),V(3,4,40));
    mesPlanClic(pl,false);
    att(mesPlan===pl&&/Plan « Plan 1 » \\(construction\\)/.test(faceEl.textContent)&&/25\\.00 mm/.test(faceEl.textContent),'21 : face puis plan créé : 25 mm, les deux noms affichés (« '+faceEl.textContent.replace(/\\n/g,' · ')+' »)');
    clearMeasure();
    mesPlanClic(pl,false);
    att(mesPlan===pl&&/^Plan « Plan 1 » \\(construction\\)\\nCtrl\\+clic/.test(faceEl.textContent),'22 : plan créé seul : invitation à cliquer une face (« '+faceEl.textContent.replace(/\\n/g,' · ')+' »)');
    clearMeasure();
    // ── 7. V1.3.32 : plans créés des AUTRES pièces (vue Assembler, ou autour de la pièce) ──
    const E={key:'oc1#cgX|',nom:'Plan 1 — Capot:1',O:V(0,0,30),N:V(0,0,1),U:V(1,0,0),V:V(0,1,0),h:20,ctr:null};
    const pa=asmMesCgPl(E,V(2,2,30));
    att(pa.cg==='oc1#cgX|'&&pa.geom.kind==='plan'&&Math.abs(pa.geom.p.z-30)<1e-9&&mesLib(pa)==='Plan « Plan 1 — Capot:1 » (construction)','23 : plan d’une autre pièce → plan de mesure (« '+mesLib(pa)+' »)');
    clearMeasure();
    ok=measurePair(pa,cyl(V(1,0,0),V(0,0,18),5));
    att(ok&&/Axe ↔ plan « Plan 1 — Capot:1 » : 12\\.00 mm \\(axe parallèle au plan\\)/.test(faceEl.textContent),'24 : plan d’une autre pièce ↔ cylindre : 12 mm (« '+faceEl.textContent.replace(/\\n/g,' · ')+' »)');
    const _am=asmMode,_aat=asmMesCgPlanAt;let vu=0;
    asmMesCgPlanAt=()=>{vu++;return pa;};
    asmMode='asm';
    att(mesPlanAt(ev)===pa&&vu===1,'25 : vue Assembler : le Ctrl+clic cherche les plans créés des pièces');
    asmMode='part';cgPickAt=()=>null;vu=0;
    att(mesPlanAt(ev)===pa&&vu===1,'26 : Modéliser : rien de la pièce sous le clic → plans des pièces autour');
    cgPickAt=_cgPickAt;asmMesCgPlanAt=_aat;asmMode=_am;
    // ── 8. V1.3.32 : touche A = retour en Assembler ──
    {
      docResetEmpty();asmEnsure();
      const Rt=asmRoot();asmNewComp('Socle');asmNewComp('Capot');
      const oB=Rt.occ[1];
      const _show=asmShow;let appel=null;asmShow=(p,m,s)=>{appel=[p.join('/'),m,s||null];return true;};
      asmActivatePath([oB.id]);asmMode='part';
      att(asmVersAssembler()===true&&appel&&appel[0]===''&&appel[1]==='asm'&&appel[2]===oB.id,'27 : depuis une pièce de l’assemblage : retour en Assembler, la pièce sélectionnée ('+JSON.stringify(appel)+')');
      appel=null;asmMode='asm';
      att(asmVersAssembler()===false&&appel===null,'28 : déjà en Assembler : rien');
      asmShow=_show;asmMode=_am;
    }
    return {ATT,OK};
  `;
  const o=await vm.runInContext('(async function(){'+R+'})()',ctx);
  console.log('=== V1.3.31-32 : mesure plan de construction ↔ face / cylindre (pièce et assemblage), touche A ===');
  o.OK.forEach(m=>console.log('  ✓ '+m));
  if(o.ATT.length){o.ATT.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.ATT.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
  process.exit(0);
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
