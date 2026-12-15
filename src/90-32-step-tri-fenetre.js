/* ---------- V1.8.7 : fenêtre « Choisir ce que l'on garde » d'un très gros STEP ----------
   Ouverte par l'import quand le fichier dépasse STTRI_SEUIL. Le fichier est lu dans un fil à part
   (stTriFil : les fonctions de 90-31-step-tri.js recopiées dans un Worker) : l'écran ne fige jamais,
   ni pendant la lecture (~7 s pour 680 Mo), ni pendant le calcul de la taille de la sélection.
   Arbre à cases : un nœud = un sous-ensemble ou une pièce À SA PLACE (« 2× » = deux placements du même
   sous-ensemble sous le même parent, cochés ensemble). Rend une promesse : File réduit, ou null (annulé). */
const STTRI_MAX=380*1048576; // au-delà, l'extrait ne tiendrait ni dans le noyau ni dans le .conceptcad
const STTRI_LOURD=200*1048576; // au-delà : prévenir (lecture longue)

function stTriFilSource(){
  const fns=[stTriGrandit,stTriLecteur,stTriIndexer,stTriScan,stTriLatin,stTriChaines,stTriArbre,stTriDrapeaux,
    stTriMauvais,stTriFermer,stTriSelection,stTriElaguerTexte,stTriExtraire,stTriRepere,stTriMul,stTriInv,stTriEnveloppe,stTriBoite,stTriMaquette];
  return [
    'const STTRI_MORCEAU='+STTRI_MORCEAU+';',
    'const STTRI_PRES='+STTRI_PRES.toString()+';',
    'const STTRI_GARDE_TXT='+STTRI_GARDE_TXT.toString()+';',
    'const STTRI_TRIS='+STTRI_TRIS+',STTRI_HMAX='+STTRI_HMAX+',STTRI_CERCLES='+STTRI_CERCLES+',STTRI_CPTS='+STTRI_CPTS+';',
    'const STTRI_DESCEND='+STTRI_DESCEND.toString()+';',
    fns.map(f=>f.toString()).join('\n'),
    stTriFilCorps.toString(),
    'stTriFilCorps();'
  ].join('\n');
}
// Corps du fil : messages index / sel / extraire / maquette (V1.8.9) ; prog et ko disent pour quelle demande
function stTriFilCorps(){
  let ix=null;
  self.onmessage=async ev=>{
    const m=ev.data||{};
    try{
      if(m.t==='index'){
        ix=await stTriIndexer(m.file,f=>{self.postMessage({t:'prog',pour:'arbre',f});});
        const A=ix.arbre,noeuds=[];
        A.noeuds.forEach(nd=>noeuds.push([nd.pd,nd.nom,nd.pieces,nd.enfants.map(e=>[e.nauo,e.pd])]));
        self.postMessage({t:'arbre',noeuds,racines:A.racines,n:ix.n,taille:ix.taille});
      }else if(m.t==='sel'){
        const s=stTriSelection(ix,m.choix);
        self.postMessage({t:'sel',id:m.id,octets:s.octets,pieces:s.pieces});
      }else if(m.t==='extraire'){
        const s=stTriSelection(ix,m.choix);
        const parts=await stTriExtraire(ix,s,f=>{self.postMessage({t:'prog',pour:'fichier',f});});
        self.postMessage({t:'fichier',blob:new Blob(parts,{type:'application/step'}),pieces:s.pieces});
      }else if(m.t==='maquette'){
        const q=await stTriMaquette(ix,f=>{self.postMessage({t:'prog',pour:'maquette',f});});
        self.postMessage(Object.assign({t:'maquette'},q),[q.pos.buffer,q.idx.buffer,q.off.buffer,q.toff.buffer,q.pd.buffer,q.rac.buffer,q.boite.buffer,q.chOff.buffer,q.ch.buffer]);
      }
    }catch(e){self.postMessage({t:'ko',pour:{index:'arbre',sel:'sel',extraire:'fichier',maquette:'maquette'}[m.t],err:String(e&&e.message||e)});}
  };
}
// Fil de calcul, ou repli sur la page (Worker indisponible)
function stTriFil(){
  let w=null;
  try{w=new Worker(URL.createObjectURL(new Blob([stTriFilSource()],{type:'text/javascript'})));}catch(e){w=null;}
  if(w){
    const F={w,attentes:new Map(),surProg:null,progDe:{},
      envoyer(msg,fin){return new Promise((ok,ko)=>{
        const av=this.attentes.get(fin);if(av)av.ko(new Error('remplacé'));
        this.attentes.set(fin,{ok,ko});this.w.postMessage(msg);
      });},
      fermer(){try{this.w.terminate();}catch(e){}}};
    // V1.8.9 : plusieurs demandes à la fois (taille de la sélection pendant le calcul de la maquette)
    w.onmessage=ev=>{const d=ev.data||{};
      if(d.t==='prog'){const f=F.progDe[d.pour]||F.surProg;if(f)f(d.f);return;}
      const fin=d.t==='ko'?d.pour:d.t,a=F.attentes.get(fin);if(!a)return;F.attentes.delete(fin);
      if(d.t==='ko')a.ko(new Error(d.err));else a.ok(d);};
    w.onerror=ev=>{try{ev.preventDefault();}catch(e){}const er=new Error((ev&&ev.message)||'fil de lecture arrêté');F.attentes.forEach(a=>a.ko(er));F.attentes.clear();};
    return F;
  }
  // repli : même code sur la page
  let ix=null;
  return{surProg:null,progDe:{},
    async envoyer(m){
      const prog=async f=>{if(this.surProg)this.surProg(f);await new Promise(r=>setTimeout(r,0));};
      if(m.t==='index'){ix=await stTriIndexer(m.file,prog);const A=ix.arbre,noeuds=[];
        A.noeuds.forEach(nd=>noeuds.push([nd.pd,nd.nom,nd.pieces,nd.enfants.map(e=>[e.nauo,e.pd])]));
        return{t:'arbre',noeuds,racines:A.racines,n:ix.n,taille:ix.taille};}
      if(m.t==='sel'){const s=stTriSelection(ix,m.choix);return{t:'sel',id:m.id,octets:s.octets,pieces:s.pieces};}
      if(m.t==='extraire'){const s=stTriSelection(ix,m.choix);const parts=await stTriExtraire(ix,s,prog);return{t:'fichier',blob:new Blob(parts),pieces:s.pieces};}
      if(m.t==='maquette'){const q=await stTriMaquette(ix,async f=>{const g=this.progDe.maquette;if(g)g(f);await new Promise(r=>setTimeout(r,0));});return Object.assign({t:'maquette'},q);}
    },
    fermer(){ix=null;}};
}

function stTriMo(o){return o>=1048576*10?Math.round(o/1048576)+' Mo':(o/1048576).toFixed(1).replace('.',',')+' Mo';}
function stTriStyle(){
  if(document.getElementById('stTriCss'))return;
  const s=document.createElement('style');s.id='stTriCss';
  s.textContent=[
    '.mffDlg.sttri{max-width:min(760px,96vw);width:min(760px,96vw);display:flex;flex-direction:column;max-height:90vh}',
    '.sttri [hidden]{display:none!important}',
    '.sttri .sttriInfo{font-size:.85rem;opacity:.8;margin:-8px 0 10px}',
    '.sttri .sttriBarre{height:8px;border-radius:4px;background:var(--border);overflow:hidden;margin:8px 0 14px}',
    '.sttri .sttriBarre>i{display:block;height:100%;width:0;background:var(--accent,#3b82f6);transition:width .15s}',
    '.sttri .sttriOutils{display:flex;gap:8px;align-items:center;margin-bottom:8px}',
    '.sttri .sttriOutils input[type=search]{flex:1;padding:5px 8px;border-radius:6px;border:1px solid var(--border);background:var(--bg);color:var(--text)}',
    '.sttri .sttriArbre{flex:1;min-height:240px;overflow:auto;border:1px solid var(--border);border-radius:8px;padding:6px 4px;font-size:.88rem}',
    '.sttri .sttriL{display:flex;align-items:center;gap:6px;padding:2px 4px;border-radius:5px;white-space:nowrap}',
    '.sttri .sttriL:hover{background:rgba(127,127,127,.12)}',
    '.sttri .sttriF{width:16px;text-align:center;cursor:pointer;opacity:.75;flex:none}',
    '.sttri .sttriN{overflow:hidden;text-overflow:ellipsis;cursor:pointer}',
    '.sttri .sttriC{opacity:.6;font-size:.8rem;margin-left:auto;padding-left:10px;flex:none}',
    '.sttri .sttriM{font-weight:600;opacity:.8;flex:none}',
    '.sttri .sttriTrouve>.sttriN{background:rgba(250,204,21,.35);border-radius:3px}',
    '.sttri .sttriBilan{margin:10px 0 12px;font-size:.92rem;line-height:1.4}',
    '.sttri .sttriBilan.trop{color:#ef4444}',
    '.sttri .sttriBilan.lourd{color:#f59e0b}',
    // V1.8.9 : arbre à gauche, maquette 3D à droite
    '.mffDlg.sttri.avecVue{max-width:min(1280px,97vw);width:min(1280px,97vw)}',
    '.sttri .sttriCorps{display:flex;gap:12px;min-height:0;flex:1}',
    '.sttri .sttriGauche{display:flex;flex-direction:column;min-width:0;flex:1}',
    '.sttri.avecVue .sttriGauche{flex:0 0 42%}',
    '.sttri.avecVue .sttriCorps{height:min(64vh,680px);flex:none}',
    '.sttri.avecVue .sttriArbre{flex:1;min-height:0}',
    '.sttri .sttriVue{position:relative;flex:1;min-width:0;border:1px solid var(--border);border-radius:8px;overflow:hidden;background:var(--bg)}',
    '.sttri .sttriCanvas{display:block;width:100%;height:100%;cursor:grab;touch-action:none}',
    '.sttri .sttriVueNom{position:absolute;left:8px;top:6px;right:8px;font-size:.82rem;pointer-events:none;text-shadow:0 0 3px var(--bg),0 0 3px var(--bg)}',
    '.sttri .sttriVueAide{position:absolute;left:8px;bottom:5px;font-size:.75rem;opacity:.6;pointer-events:none}',
    '.sttri .sttriVueAttente{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-size:.88rem;opacity:.75;text-align:center;padding:20px}',
    '.sttri .sttriL.sttriSurvol{background:rgba(249,115,22,.18)}',
    '.sttri .sttriL.sttriVu{outline:2px solid #f97316;outline-offset:-1px}',
    '@media (max-width:820px){.sttri .sttriCorps{flex-direction:column}.sttri.avecVue .sttriGauche{flex:none}.sttri.avecVue .sttriCorps{height:auto}.sttri .sttriVue{height:40vh;flex:none}.sttri.avecVue .sttriArbre{height:30vh;flex:none}}'
  ].join('\n');
  document.head.appendChild(s);
}

// file : le File choisi. Rend un File réduit, ou null.
function stTriFenetre(file){
  stTriStyle();
  return new Promise(fin=>{
    const fil=stTriFil();
    const bg=document.createElement('div');bg.className='mffDlgBg';
    const d=document.createElement('div');d.className='mffDlg sttri';
    d.innerHTML='<div class="mffMsg"></div><div class="sttriInfo"></div><div class="sttriBarre"><i></i></div>'
      +'<div class="sttriCorps"><div class="sttriGauche">'
      +'<div class="sttriOutils" hidden><input type="search" placeholder="Chercher un nom…"><button data-a="tout">Tout cocher</button><button data-a="rien">Tout décocher</button></div>'
      +'<div class="sttriArbre" hidden></div></div><div class="sttriVue" hidden><div class="sttriVueAttente">Maquette 3D en préparation…</div></div></div><div class="sttriBilan"></div>'
      +'<div class="mffBtns"><button data-a="annuler">Annuler</button><button class="primary" data-a="ok" disabled>Importer la sélection</button></div>';
    bg.appendChild(d);document.body.appendChild(bg);
    const $q=s=>d.querySelector(s);
    const titre=$q('.mffMsg'),info=$q('.sttriInfo'),barre=$q('.sttriBarre'),barreI=barre.firstChild,outils=$q('.sttriOutils'),
      arbreEl=$q('.sttriArbre'),vueEl=$q('.sttriVue'),bilan=$q('.sttriBilan'),bOk=$q('[data-a=ok]'),cherche=$q('input[type=search]');
    titre.textContent='« '+file.name+' » est très gros ('+stTriMo(file.size)+').\nChoisissez les sous-ensembles à importer : seuls ceux-là seront lus, à leur place dans la machine.';
    info.textContent='Lecture de l’arborescence…';
    let fini=false;
    let vue=null; // V1.8.9 : maquette 3D (stTriVue, 90-33)
    const fermer=v=>{if(fini)return;fini=true;try{if(vue)vue.detruire();}catch(e){}document.removeEventListener('keydown',touche,true);try{fil.fermer();}catch(e){}bg.remove();fin(v);};
    const touche=e=>{if(e.key==='Escape'){e.preventDefault();fermer(null);}};
    document.addEventListener('keydown',touche,true);
    $q('[data-a=annuler]').onclick=()=>fermer(null);
    fil.surProg=f=>{barreI.style.width=Math.round(f*100)+'%';};

    // ---- modèle de l'arbre affiché ----
    let N=null; // pd → {nom, pieces, enf:[[nauo,pd]]}
    let racine=null;
    const noeudUi=(pd,nauos,parent)=>({pd,nauos,parent,etat:parent?parent.etat===1?1:0:0,enfants:null,ouvert:false,el:null});
    const enfantsDe=u=>{
      if(u.enfants)return u.enfants;
      const g=new Map();
      (N.get(u.pd).enf||[]).forEach(([na,pd])=>{if(!g.has(pd))g.set(pd,[]);g.get(pd).push(na);});
      u.enfants=[...g].map(([pd,na])=>noeudUi(pd,na,u));
      // ensembles d'abord, puis par nom
      u.enfants.sort((a,b)=>((N.get(b.pd).enf.length?1:0)-(N.get(a.pd).enf.length?1:0))||N.get(a.pd).nom.localeCompare(N.get(b.pd).nom,'fr',{numeric:true}));
      u.enfants.forEach(c=>{c.etat=u.etat===2?0:u.etat;});
      return u.enfants;
    };
    const fixer=(u,v)=>{u.etat=v;if(u.enfants)u.enfants.forEach(c=>fixer(c,v));};
    const remonter=u=>{for(let p=u.parent;p;p=p.parent){const e=p.enfants.map(c=>c.etat);p.etat=e.every(x=>x===1)?1:e.every(x=>x===0)?0:2;}};
    // choix envoyés au calcul : nœuds cochés en entier les plus hauts, avec leur chemin
    const choix=()=>{
      const out=[];
      const marche=(u,chemin,mult)=>{
        if(u.etat===0)return;
        if(u.etat===1&&u.pd>=0){out.push({pd:u.pd,chemin,mult});return;}
        if(u.pd<0){enfantsDe(u).forEach(c=>marche(c,[],c.nauos.length>1?c.nauos.length:1));return;} // racine fictive (plusieurs ensembles)
        (u.enfants||[]).forEach(c=>marche(c,chemin.concat(c.nauos),mult*c.nauos.length));
      };
      marche(racine,[],1);
      return out;
    };
    const ligne=(u,prof)=>{
      const nd=N.get(u.pd),ens=nd.enf.length>0;
      const L=document.createElement('div');L.className='sttriL';L.style.paddingLeft=(4+prof*18)+'px';
      const f=document.createElement('span');f.className='sttriF';f.textContent=ens?(u.ouvert?'▾':'▸'):'';
      const c=document.createElement('input');c.type='checkbox';
      const nm=document.createElement('span');nm.className='sttriN';nm.textContent=nd.nom;nm.title=nd.nom;
      L.append(f,c);
      if(u.nauos&&u.nauos.length>1){const m=document.createElement('span');m.className='sttriM';m.textContent=u.nauos.length+'×';L.appendChild(m);}
      L.appendChild(nm);
      const cpt=document.createElement('span');cpt.className='sttriC';cpt.textContent=ens?nd.pieces+' pièce'+(nd.pieces>1?'s':''):'';L.appendChild(cpt);
      u.el={L,c,f};
      L.onmouseenter=()=>{survolU=u;colorer();};L.onmouseleave=()=>{if(survolU===u){survolU=null;colorer();}};
      const ouvrir=()=>{if(!ens)return;u.ouvert=!u.ouvert;dessiner();};
      f.onclick=ouvrir;nm.onclick=()=>{if(ens)ouvrir();else{c.checked=!c.checked;c.onchange();}cadrerU(u);}; // V1.8.10 : la vue va sur ce nœud
      c.onchange=()=>{fixer(u,c.checked?1:0);remonter(u);majCases();estimer();};
      return L;
    };
    const majCases=()=>{
      const m=u=>{if(u.el){u.el.c.checked=u.etat===1;u.el.c.indeterminate=u.etat===2;}if(u.ouvert&&u.enfants)u.enfants.forEach(m);};
      m(racine);
      colorer();
    };
    let filtre='';
    const correspond=new Set(); // pd dont le sous-arbre contient le texte cherché
    const dessiner=()=>{
      const frag=document.createDocumentFragment();
      const aj=(u,prof)=>{
        if(filtre&&!correspond.has(u.pd))return;
        const L=ligne(u,prof);
        if(filtre&&N.get(u.pd).nom.toLowerCase().includes(filtre))L.classList.add('sttriTrouve');
        frag.appendChild(L);
        if(u.ouvert||(filtre&&N.get(u.pd).enf.length))enfantsDe(u).forEach(c=>aj(c,prof+1));
      };
      aj(racine,0);
      arbreEl.replaceChildren(frag);
      majCases();
    };
    cherche.oninput=()=>{
      filtre=cherche.value.trim().toLowerCase();correspond.clear();
      if(filtre){
        const memo=new Map();
        const t=pd=>{if(memo.has(pd))return memo.get(pd);memo.set(pd,false);const nd=N.get(pd);
          let v=nd.nom.toLowerCase().includes(filtre);for(const [,c] of nd.enf)if(t(c))v=true;memo.set(pd,v);if(v)correspond.add(pd);return v;};
        t(racine.pd);
      }
      dessiner();colorer();
    };
    // ---- maquette 3D : une place (occurrence) ↔ une ligne de l'arbre ----
    let Q=null,occU=null,survolU=null,survolO=-1;
    const feuilleDe=o=>{
      const rac=Q.rac[o];let u=racine;
      if(racine.pd<0)u=enfantsDe(racine).find(c=>c.pd===rac)||null;
      else if(racine.pd!==rac)u=null;
      for(let i=Q.chOff[o];u&&i<Q.chOff[o+1];i++){
        const na=Q.ch[i];
        if(!u.parNa){u.parNa=new Map();enfantsDe(u).forEach(c=>c.nauos.forEach(x=>u.parNa.set(x,c)));}
        u=u.parNa.get(na)||null;
      }
      return u;
    };
    const principal=u=>{let x=u;while(x&&x.parent&&x.parent!==racine&&!(racine.pd<0&&x.parent.parent===racine))x=x.parent;return x;};
    const sous=(u,a)=>{for(let x=u;x;x=x.parent)if(x===a)return true;return false;};
    const cadrerU=u=>{if(!vue||!occU||!u)return;const L=[];for(let o=0;o<occU.length;o++)if(occU[o]&&sous(occU[o],u))L.push(o);if(L.length)vue.cadrerSur(L);};
    const trouve=u=>{for(let x=u;x;x=x.parent)if(x.pd>=0&&N.get(x.pd).nom.toLowerCase().includes(filtre))return true;return false;};
    const colorer=()=>{
      if(!vue||!occU)return;
      const uSurvol=survolO>=0?principal(occU[survolO]):null; // vue survolée : tout le sous-ensemble principal
      vue.colorer(o=>{const u=occU[o];if(!u)return 0;
        if(survolU&&sous(u,survolU))return 2;
        if(uSurvol&&sous(u,uSurvol))return 2;
        if(filtre&&trouve(u))return 3;
        return u.etat?1:0;});
    };
    const nomPlace=o=>{const u=occU[o];if(!u)return '';const t=[];for(let x=u;x;x=x.parent)if(x.pd>=0&&x!==racine)t.unshift(N.get(x.pd).nom);return t.join(' › ');};
    const montrer=o=>{
      const u=occU[o];if(!u)return;
      if(filtre&&!correspond.has(u.pd)){cherche.value='';filtre='';correspond.clear();}
      for(let x=u.parent;x;x=x.parent)x.ouvert=true;
      dessiner();
      if(u.el){u.el.L.scrollIntoView({block:'center'});u.el.L.classList.add('sttriVu');setTimeout(()=>{if(u.el)u.el.L.classList.remove('sttriVu');},1800);}
    };
    const maquette=()=>{
      if(typeof stTriVue!=='function'||typeof THREE==='undefined')return;
      d.classList.add('avecVue');vueEl.hidden=false;
      const att=vueEl.firstChild;
      fil.progDe.maquette=f=>{att.textContent='Maquette 3D en préparation… '+Math.round(f*100)+' %';};
      fil.envoyer({t:'maquette'},'maquette').then(r=>{
        if(fini)return;
        if(!r.pos.length){att.textContent='Pas de forme à montrer dans ce fichier.';return;}
        Q=r;occU=new Array(r.pd.length);for(let o=0;o<occU.length;o++)occU[o]=feuilleDe(o);
        vue=stTriVue(vueEl,{nom:nomPlace,clic:montrer,dbl:o=>cadrerU(principal(occU[o])),survol:o=>{if(o!==survolO){survolO=o;colorer();}}});
        if(!vue){att.textContent='Vue 3D indisponible sur ce poste.';return;}
        att.remove();vue.charger(r);colorer();
      }).catch(e=>{if(!fini)att.textContent='Maquette impossible : '+e.message;});
    };
    $q('[data-a=tout]').onclick=()=>{fixer(racine,1);majCases();estimer();};
    $q('[data-a=rien]').onclick=()=>{fixer(racine,0);majCases();estimer();};

    // ---- taille de la sélection (calcul dans le fil, le dernier demandé gagne) ----
    let numSel=0,minuterie=null,calcul=false,encore=false,derniere=null;
    const estimer=()=>{
      const ch=choix();
      if(!ch.length){clearTimeout(minuterie);numSel++;derniere=null;bilan.className='sttriBilan';bilan.textContent='Rien de coché.';bOk.disabled=true;return;} // V1.8.9 : un calcul encore en route ne rallume pas « Importer »
      bilan.className='sttriBilan';bilan.textContent='Calcul de la taille…';bOk.disabled=true;
      clearTimeout(minuterie);minuterie=setTimeout(lancer,250);
    };
    const lancer=async()=>{
      if(calcul){encore=true;return;}
      calcul=true;encore=false;
      const ch=choix(),id=++numSel;
      if(!ch.length){calcul=false;return;}
      try{
        const r=await fil.envoyer({t:'sel',id,choix:ch},'sel');
        if(!encore&&r.id===numSel){
          derniere={choix:ch,octets:r.octets,pieces:r.pieces};
          const trop=r.octets>STTRI_MAX,lourd=r.octets>STTRI_LOURD;
          bilan.className='sttriBilan'+(trop?' trop':lourd?' lourd':'');
          bilan.textContent=r.pieces+' pièce'+(r.pieces>1?'s':'')+' — extrait d’environ '+stTriMo(r.octets)
            +(trop?' : trop lourd pour être lu, décochez des sous-ensembles.':lourd?' : la lecture sera longue.':'.');
          bOk.disabled=trop;
        }
      }catch(e){bilan.className='sttriBilan trop';bilan.textContent='Calcul impossible : '+e.message;}
      calcul=false;
      if(encore)lancer();
    };

    bOk.onclick=async()=>{
      if(!derniere)return;
      bOk.disabled=true;outils.hidden=true;arbreEl.hidden=true;vueEl.hidden=true;d.classList.remove('avecVue');barre.hidden=false;barreI.style.width='0';
      info.textContent='Préparation de l’extrait ('+stTriMo(derniere.octets)+')…';
      try{
        const r=await fil.envoyer({t:'extraire',choix:derniere.choix},'fichier');
        const base=file.name.replace(/\.[^.]+$/,'');
        const f=new File([r.blob],base+' (extrait).stp',{type:'application/step'});
        fermer(f);
      }catch(e){info.textContent='Extraction impossible : '+e.message;bOk.disabled=false;arbreEl.hidden=false;outils.hidden=false;if(Q){vueEl.hidden=false;d.classList.add('avecVue');}}
    };

    // ---- lecture ----
    fil.envoyer({t:'index',file},'arbre').then(r=>{
      if(fini)return;
      N=new Map(r.noeuds.map(([pd,nom,pieces,enf])=>[pd,{nom,pieces,enf}]));
      if(!r.racines.length)throw new Error('aucun ensemble trouvé dans le fichier');
      // plusieurs racines : nœud fictif au-dessus
      if(r.racines.length===1)racine=noeudUi(r.racines[0],[],null);
      else{N.set(-1,{nom:file.name,pieces:r.racines.reduce((s,p)=>s+N.get(p).pieces,0),enf:r.racines.map(p=>[-1,p])});racine=noeudUi(-1,[],null);}
      racine.ouvert=true;
      const R=N.get(racine.pd);
      info.textContent=R.pieces+' pièces posées, '+N.size+' pièces et sous-ensembles différents. Cochez ce que vous voulez garder.';
      barre.hidden=true;outils.hidden=false;arbreEl.hidden=false;
      dessiner();estimer();maquette();
    }).catch(e=>{if(fini)return;barre.hidden=true;info.textContent='Lecture impossible : '+e.message;});
  });
}
