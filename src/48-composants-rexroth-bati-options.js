/* ---------- bâti en profilés : portes et vitres dans l'arbre, réglages par porte (V1.17.0) ----------
   Fred, 20/12 : « voir les portes dans l'assemblage ainsi que les vitres pour changer leur matériau par exemple ou
   les options par porte ou bâti ».
   Une porte est un sous-ensemble du bâti : doc.porte = {k clé, ks ouvertures ou droites réglées ensemble (les deux
   vantaux), lg, ht, occ pièces posées}. Ses réglages propres passent avant ceux du bâti : p.baies[i].o pour une
   ouverture équipée à la souris (clé « b » + numéro), p.po[esquisse:ligne] pour une droite « Charnière ». */
const BAT_OP=['porte','peq','charn','nch','ferm','ecart','poig','cote','vep','vmat','vjeu'];
function batOptN(o,vit){ // réglages propres relus d'un fichier ou de la fenêtre ; vit : vitre oui / non gardée aussi
  const r={};if(!o||typeof o!=='object'||Array.isArray(o))return r;
  BAT_OP.forEach(k=>{const v=o[k];if(typeof v==='string'||(typeof v==='number'&&isFinite(v)))r[k]=v;});
  if(vit&&typeof o.vit==='boolean')r.vit=o.vit;return r;
}
function batAvec(p,o){
  // réglages du bâti, ceux de la porte par-dessus ; un choix devenu impossible (autre trame) rend la main au bâti
  const w=batOptN(o),K=Object.keys(w);if(!K.length)return p;
  const q=batVitP(batPorteP(Object.assign({},p,w,{baies:[],po:{}}))),no=K.filter(k=>['porte','peq','charn','ferm','poig','vep','vmat'].indexOf(k)>=0&&String(q[k])!==String(w[k]));
  if(!no.length)return q;no.forEach(k=>{delete w[k];});return batAvec(p,w);
}
function batPorteNorm(d){
  if(!d||typeof d!=='object'||typeof d.k!=='string')return undefined;
  const t=a=>Array.isArray(a)?a.filter(x=>typeof x==='string'):[];return {k:d.k,ks:t(d.ks),lg:+d.lg||0,ht:+d.ht||0,occ:t(d.occ)};
}
function batOptCible(p,k){ // réglages propres à la clé k, à modifier sur place
  const b=p.baies.find(x=>'b'+x.id===k);if(b)return b.o;
  return k.indexOf(':')>0?(p.po[k]=p.po[k]||{}):null;
}
function batOptTout(p,o){ // pour tout le bâti : les réglages propres qui disent autre chose tombent
  Object.assign(p,o);const K=Object.keys(o);p.baies.map(b=>b.o).concat(Object.values(p.po)).forEach(q=>K.forEach(k=>{delete q[k];}));return p;
}
function batOptVitre(p,ks,v,tout){ // vitre oui / non dans les portes de clés ks, ou dans toutes
  if(tout){p.vport=v;Object.values(p.po).forEach(o=>{delete o.vit;});}
  p.baies.forEach(b=>{if(b.type!=='fixe'&&(tout||ks.indexOf('b'+b.id)>=0))b.vit=v;});
  if(!tout)ks.forEach(k=>{if(k.indexOf(':')>0)batOptCible(p,k).vit=v;});
  return p;
}
function batEstVitre(c){return !!(c&&c.doc&&c.doc.std&&/^PANNEAU\|/.test(c.doc.std.key||''));}
function batSous(path){ // l'instance est-elle à l'intérieur d'un bâti ?
  let c=asmRoot();for(const id of path||[]){if(c&&c.doc&&c.doc.bati)return true;const o=c&&c.occ.find(q=>q.id===id);if(!o)return false;c=asmComp(o.comp);}
  return false;
}
function batRef(id){
  // porte ou vitre d'un bâti → {c bâti, owner, ks, porte occurrence de la porte, vitre, tr : tracée dans l'esquisse 3D}, sinon null
  const o=asmOcc(id),t=o&&asmComp(o.comp);let h=o&&asmOccOwner(id);if(!t||!h||!h.doc)return null;
  const vitre=batEstVitre(t);let ks=null,porte=null;
  if(t.doc&&t.doc.porte)porte=o;else if(h.doc.porte){porte=asmCompOccs(h.id)[0];h=porte&&asmOccOwner(porte.id);}
  if(batEstPlateau(t)&&h.doc.bati&&h.doc.bati.occ.indexOf(id)>=0)ks=['pla']; // V1.18.0
  else if(porte)ks=asmComp(porte.comp).doc.porte.ks;else if(vitre&&h.doc.bati&&h.doc.bati.vk&&h.doc.bati.vk[id])ks=[h.doc.bati.vk[id]];
  if(!ks||!ks.length||!h||!h.doc.bati)return null;
  const u=asmCompOccs(h.id)[0],owner=u&&asmOccOwner(u.id);return owner?{c:h,owner,ks,porte,vitre,pla:ks[0]==='pla',tr:ks[0].indexOf(':')>0}:null;
}
function batRefaire(owner,c,p){ // le bâti, avec les réglages p, ses esquisses et elles seules
  const r=batApply(owner,p,c.id,batOuvSuit(owner,c.doc.bati));if(!r)return null;
  try{asmBuildSnapshots();}catch(e){}
  return r;
}
function batChange(ref,fn){
  // change les réglages et refait le bâti ; la sélection reste sur la porte, ou sur la vitre qui remplace l'ancienne
  const p=batP(ref.c.doc.bati.p),id=asmSelId;fn(p);
  let r=null;try{r=batRefaire(ref.owner,ref.c,p);}catch(e){try{faceEl.textContent='Impossible : '+(e.message||e);}catch(x){}return null;}
  if(!asmOcc(id)){const a=asmActiveComp(),o=a&&a.occ.find(q=>{const w=batRef(q.id);return w&&w.vitre===ref.vitre&&w.ks.join()===ref.ks.join();});asmSelId=o?o.id:null;}
  asmNotify();
  const w=r?r.calc.warns.filter(x=>x.lvl!=='ok'):[];try{faceEl.textContent=r?'✓ « '+ref.c.name+' » à jour. Ctrl+Z pour annuler.'+(w.length?' ⚠ '+w[0].txt:''):'Rien à poser.';}catch(e){}
  return r;
}
function batSupprimer(id){
  // → true si la suppression est traitée ici : sinon la porte reviendrait à la prochaine mise à jour du bâti
  const R=batRef(id),o=asmOcc(id);
  if(R&&R.pla){if(confirm('Retirer le plateau ? Ctrl+Z pour annuler.'))batChange(R,p=>{p.pla=false;});return true;}
  if(!R||!(R.vitre||R.porte===o))return false;
  const dans=R.vitre&&R.porte;
  if(R.tr&&!dans){try{faceEl.textContent='« '+o.name+' » vient d’une droite « Charnière » de l’esquisse 3D : effacez cette droite, le bâti suivra.';}catch(e){}return true;}
  if(!confirm(dans?'Enlever la vitre de « '+R.porte.name+' »'+(batVantaux(R)>1?' (et de l’autre vantail)':'')+' ?':'Retirer « '+o.name+' » ?'+(batVantaux(R)>1?'\nLes deux portes de cette ouverture partent ensemble.':'')+' Ctrl+Z pour annuler.'))return true;
  batChange(R,p=>{
    if(dans)R.ks.forEach(k=>{const b=p.baies.find(x=>'b'+x.id===k);if(b)b.vit=false;else batOptCible(p,k).vit=false;});
    else p.baies=p.baies.filter(b=>R.ks.indexOf('b'+b.id)<0);
  });
  return true;
}
function batVantaux(R){return R.c.occ.filter(q=>{const t=asmComp(q.comp);return t&&t.doc&&t.doc.porte&&t.doc.porte.ks.some(k=>R.ks.indexOf(k)>=0);}).length;}
/* ── panneau de droite : bâti, porte ou vitre choisis dans l'arbre ou dans la vue ── */
let batTout=false; // « s'applique à » : tout le bâti
function batPanneau(p,o,cc,Note,Btns){ // → true si le panneau est complet (pas de boutons généraux)
  if(cc.doc&&cc.doc.bati){
    const L=cc.occ.map(q=>[q,batRef(q.id)]).filter(x=>x[1]);
    Btns([['▦ Modifier le bâti…',()=>batDlgDe(cc),'primary'],['🚪 Portes et vitres…',()=>batOuvDlg()],['▬ Plateau…',()=>batPlaDlg(cc)]]);
    if(L.length){Note('Portes, vitres et plateau : un clic pour voir et changer leurs options.');
      Btns(L.map(([q,R])=>[(R.pla?'▬ ':R.porte?'🚪 ':'🪟 ')+q.name,()=>asmShow(asm.path.concat(o.id),'asm',q.id)]));}
    return false;
  }
  const R=batRef(o.id);if(R&&R.pla){plaPanneau(p,R,Note,Btns);return true;}
  if(!R||!(R.vitre||R.porte===o))return false;
  const B=R.c.doc.bati.p,Q=batAvec(B,batOptCible(batP(B),R.ks[0])),flx=batFlx(Q.serie),nv=batVantaux(R);
  const sel=(k,t,op,v,fn)=>{const d=document.createElement('div');d.className='skrow';const l=document.createElement('label');l.textContent=t;l.style.flex='1';const s=document.createElement('select');s.dataset.k=k;s.style.flex='2';s.style.minWidth='0';
    op.forEach(([a,b])=>{const e=document.createElement('option');e.value=a;e.textContent=b;if(String(a)===String(v))e.selected=true;s.appendChild(e);});s.onchange=()=>fn(s.value);d.appendChild(l);d.appendChild(s);p.appendChild(d);};
  if(R.porte===o){
    const D=cc.doc.porte,n=k=>cc.occ.filter(q=>{const t=asmComp(q.comp);return t.doc.std&&t.doc.std.cat===k;}).length,v=n('vitre');
    Note(stdF(D.lg)+' × '+stdF(D.ht)+' mm, profilé '+Q.porte+(n('rexHinge')?' · '+n('rexHinge')+' charnières':'')+' · '+(Q.ferm?REX_LCK[Q.ferm].lab:'sans fermeture')+' · '+(Q.poig?(flx?'poignée '+Q.poig:REX_HDL[Q.poig].lab):'sans poignée')+' · '+(v?'vitrée':'sans vitre'));
    if(nv>1)Note('Les deux portes de cette ouverture se règlent ensemble.');
  }
  const vit=R.vitre||cc.occ.some(q=>batEstVitre(asmComp(q.comp)));
  const met=q=>batChange(R,p=>{if(batTout)batOptTout(p,q);else R.ks.forEach(k=>Object.assign(batOptCible(p,k),q));});
  if(vit||R.porte===o)sel('tout','S’applique à',[['',R.porte?(nv>1?'Ces deux portes':'Cette porte'):'Cette vitre'],['1','Tout le bâti']],batTout?'1':'',v=>{batTout=!!v;});
  if(R.porte===o){
    sel('vit','Vitre',[['','Sans'],['1','Avec, dans les rainures']],vit?'1':'',v=>batChange(R,p=>batOptVitre(p,R.ks,!!v,batTout)));
    if(!flx)sel('ferm','Fermeture',[['','Sans']].concat(batFmTypes(Q.serie).map(k=>[k,REX_LCK[k].lab])),Q.ferm,v=>met({ferm:v}));
    sel('poig','Poignée',[['','Sans']].concat(batPgTypes(Q.serie).map(k=>[k,flx?flxRow(k)[3]:REX_HDL[k].lab])),Q.poig,v=>met({poig:v}));
    sel('peq','Équerres',batPeqL(Q.serie),Q.peq,v=>met({peq:v}));
  }
  if(vit){
    sel('vmat','Matière de la vitre',Object.keys(VIT_M).map(k=>[k,VIT_M[k][0]]),Q.vmat,v=>met({vmat:v}));
    sel('vep','Épaisseur',Object.keys(vitT(Q.serie)).map(k=>[k,k+' mm']),Q.vep,v=>met({vep:v}));
  }
  const l=[[R.porte?'🚪 Options de la porte…':'🪟 Options de la vitre…',()=>batOuvDlg(R),'primary']];
  if(R.vitre&&R.porte)l.push(['↑ Voir la porte',()=>{const i=asm.path.indexOf(R.porte.id);asmShow(i<0?asm.path:asm.path.slice(0,i),'asm',R.porte.id);}]);
  else l.push(['↑ Voir le bâti',()=>{if(!asm.path.length)return;asmShow(asm.path.slice(0,-1),'asm',asm.path[asm.path.length-1]);}]);
  if(R.porte===o)l.push(['🧩 Ses pièces',()=>asmShow(asm.path.concat(o.id),'asm')]);
  l.push(['🗑 Retirer',()=>asmAskDelete(o.id),'danger']);
  Btns(l);
  return true;
}
function batDlgDe(c){ // fenêtre « Bâti », sur ce bâti-là
  const w=document.getElementById('stdDlg');if(w)w.remove();batDlg();const s=document.querySelector('#stdDlg[data-grp=bati] [data-k=cid]');if(s&&s.value!==c.id&&[...s.options].some(o=>o.value===c.id)){s.value=c.id;s.onchange();}
}
