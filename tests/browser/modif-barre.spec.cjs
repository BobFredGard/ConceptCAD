// Modification d'un paramètre sur une vraie pièce (Barquette), dans un VRAI navigateur : un
// bandeau « calcul en cours » est peint avant le recalcul, sans le ralentir ; le solide obtenu est
// celui du rejeu synchrone et un seul Ctrl+Z ramène la valeur d'origine.
'use strict';
const {test,expect}=require('@playwright/test');
const path=require('path');
const PIECE=path.join(__dirname,'..','fixtures','barquette-guides.conceptcad');

test('modifier un paramètre affiche un bandeau avant le recalcul',async({page})=>{
  test.setTimeout(300000);
  const err=[];
  page.on('pageerror',e=>err.push('pageerror : '+e.message));
  page.on('dialog',d=>{err.push('dialog : '+d.message());d.dismiss().catch(()=>{});});
  await page.goto('/ConceptCAD.html');
  await page.waitForFunction(()=>typeof occtReady!=='undefined'&&(occtReady===true||/échec|indisponible/.test(occBaseMsg)),null,{timeout:200000});
  await page.waitForFunction(()=>!skEdit&&rebuildDepth===0);
  await page.setInputFiles('#fileProj',PIECE);
  // V1.35.5 : attendre la VRAIE fin de l'ouverture (pièce à jour, buildKeyUpToDate). Sous charge, le recalcul d'ouverture n'avait pas
  // commencé après 2 s : l'essai modifiait le paramètre au milieu et ne voyait jamais le bandeau (2 échecs sur 6 à 6 pages à la fois).
  // Pièce vraiment ouverte, la modification part en recalcul de fond (31, rebuildEdit) : l'écran reste vivant, et l'annulation
  // doit rester d'UNE étape (le premier Ctrl+Z n'annulait que les projections réécrites à la fin du calcul).
  await page.waitForFunction(()=>doc.features.length>0&&rebuildDepth===0&&!regenRun&&!regenUi&&typeof buildKeyUpToDate==='function'&&buildKeyUpToDate(),null,{timeout:200000});
  await page.waitForTimeout(2000);
  await page.waitForFunction(()=>rebuildDepth===0&&!regenRun&&!regenUi&&buildKeyUpToDate(),null,{timeout:200000});

  const r=await page.evaluate(async()=>{
    const att=ms=>new Promise(k=>setTimeout(k,ms));
    const P=doc.params.find(p=>p.name==='largeur_barquette');
    const v0=P.expr,pile0=docUndoStack.length;
    const signe=()=>bodies.filter(b=>b.kind==='body'&&b.shape).map(b=>b.id).join('|')+'#'+(doc.features||[]).filter(f=>f.failed||f.err).length;
    const out={v0,neuf:String(+v0+5)};
    // le bandeau doit exister lors d'une image réellement peinte, avant le recalcul
    let images=0,barre=false,vivant=true;
    const tick=()=>{if(!vivant)return;images++;if(document.getElementById('mfRegen'))barre=true;requestAnimationFrame(tick);};
    requestAnimationFrame(tick);
    const set=parSetParam(P,out.neuf);out.set=set;
    const t=performance.now();
    const pr=parAfterChange(true);
    out.fond=typeof fondEnCours==='function'&&fondEnCours();
    out.promesse=!!(pr&&pr.then);
    await pr;
    out.ms=Math.round(performance.now()-t);
    vivant=false;
    out.images=images;out.barre=barre;out.apres=!!document.getElementById('mfRegen');out.voile=!!document.getElementById('mfRegenBlk');
    out.got=signe();
    // même document rejoué de façon synchrone : même résultat
    builtVersion=-1;builtHash=null;rebuild();out.ref=signe();
    // ce rejeu forcé est un contrôle de l'essai, pas un geste : ce qu'il réécrit (projections) ne doit pas compter comme une étape
    try{if(fondEnCours&&out.fond)docBaseSync(docSnap());}catch(e){}
    // une seule étape d'annulation pour ce geste
    await att(600);
    out.pile=docUndoStack.length-pile0;
    await docUndo();
    await att(300);
    out.apresZ=doc.params.find(p=>p.name==='largeur_barquette').expr;
    // référence de temps : le même geste sans bandeau
    await att(600);
    parSetParam(doc.params.find(p=>p.name==='largeur_barquette'),String(+v0+10)); // valeur jamais vue : pas de points de contrôle tout prêts
    const t2=performance.now();parAfterChange();out.msRef=Math.round(performance.now()-t2);
    return out;
  });
  expect(err).toEqual([]);
  expect(r.set).toBe(true);
  expect(r.promesse).toBe(true);
  const dit=JSON.stringify(r);
  expect(r.barre,dit).toBe(true);
  if(r.fond)expect(r.images,dit).toBeGreaterThan(20); // recalcul de fond : plus long, mais l'écran reste vivant
  else expect(r.ms,dit).toBeLessThan(r.msRef*1.5+500);
  expect(r.apres).toBe(false);
  expect(r.voile).toBe(false);
  expect(r.got).toBe(r.ref);
  expect(r.pile,dit).toBe(1);
  expect(r.apresZ,dit).toBe(r.v0);
});
