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
    stTriMauvais,stTriFermer,stTriSelection,stTriElaguerTexte,stTriExtraire];
  return [
    'const STTRI_MORCEAU='+STTRI_MORCEAU+';',
    'const STTRI_PRES='+STTRI_PRES.toString()+';',
    'const STTRI_GARDE_TXT='+STTRI_GARDE_TXT.toString()+';',
    fns.map(f=>f.toString()).join('\n'),
    stTriFilCorps.toString(),
    'stTriFilCorps();'
  ].join('\n');
}
// Corps du fil : messages index / sel / extraire
function stTriFilCorps(){
  let ix=null;
  self.onmessage=async ev=>{
    const m=ev.data||{};
    try{
      if(m.t==='index'){
        ix=await stTriIndexer(m.file,f=>{self.postMessage({t:'prog',f});});
        const A=ix.arbre,noeuds=[];
        A.noeuds.forEach(nd=>noeuds.push([nd.pd,nd.nom,nd.pieces,nd.enfants.map(e=>[e.nauo,e.pd])]));
        self.postMessage({t:'arbre',noeuds,racines:A.racines,n:ix.n,taille:ix.taille});
      }else if(m.t==='sel'){
        const s=stTriSelection(ix,m.choix);
        self.postMessage({t:'sel',id:m.id,octets:s.octets,pieces:s.pieces});
      }else if(m.t==='extraire'){
        const s=stTriSelection(ix,m.choix);
        const parts=await stTriExtraire(ix,s,f=>{self.postMessage({t:'prog',f});});
        self.postMessage({t:'fichier',blob:new Blob(parts,{type:'application/step'}),pieces:s.pieces});
      }
    }catch(e){self.postMessage({t:'ko',err:String(e&&e.message||e)});}
  };
}
// Fil de calcul, ou repli sur la page (Worker indisponible)
function stTriFil(){
  let w=null;
  try{w=new Worker(URL.createObjectURL(new Blob([stTriFilSource()],{type:'text/javascript'})));}catch(e){w=null;}
  if(w)return{
    w,attente:null,surProg:null,
    envoyer(msg,fin){return new Promise((ok,ko)=>{
      this.attente={fin,ok,ko};
      this.w.onmessage=ev=>{const d=ev.data||{};
        if(d.t==='prog'){if(this.surProg)this.surProg(d.f);return;}
        if(d.t==='ko'){this.attente=null;ko(new Error(d.err));return;}
        if(d.t===fin){this.attente=null;ok(d);}
      };
      this.w.onerror=ev=>{try{ev.preventDefault();}catch(e){}ko(new Error((ev&&ev.message)||'fil de lecture arrêté'));};
      this.w.postMessage(msg);
    });},
    fermer(){try{this.w.terminate();}catch(e){}}
  };
  // repli : même code sur la page
  let ix=null;
  return{surProg:null,
    async envoyer(m){
      const prog=async f=>{if(this.surProg)this.surProg(f);await new Promise(r=>setTimeout(r,0));};
      if(m.t==='index'){ix=await stTriIndexer(m.file,prog);const A=ix.arbre,noeuds=[];
        A.noeuds.forEach(nd=>noeuds.push([nd.pd,nd.nom,nd.pieces,nd.enfants.map(e=>[e.nauo,e.pd])]));
        return{t:'arbre',noeuds,racines:A.racines,n:ix.n,taille:ix.taille};}
      if(m.t==='sel'){const s=stTriSelection(ix,m.choix);return{t:'sel',id:m.id,octets:s.octets,pieces:s.pieces};}
      if(m.t==='extraire'){const s=stTriSelection(ix,m.choix);const parts=await stTriExtraire(ix,s,prog);return{t:'fichier',blob:new Blob(parts),pieces:s.pieces};}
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
    '.sttri .sttriBilan.lourd{color:#f59e0b}'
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
      +'<div class="sttriOutils" hidden><input type="search" placeholder="Chercher un nom…"><button data-a="tout">Tout cocher</button><button data-a="rien">Tout décocher</button></div>'
      +'<div class="sttriArbre" hidden></div><div class="sttriBilan"></div>'
      +'<div class="mffBtns"><button data-a="annuler">Annuler</button><button class="primary" data-a="ok" disabled>Importer la sélection</button></div>';
    bg.appendChild(d);document.body.appendChild(bg);
    const $q=s=>d.querySelector(s);
    const titre=$q('.mffMsg'),info=$q('.sttriInfo'),barre=$q('.sttriBarre'),barreI=barre.firstChild,outils=$q('.sttriOutils'),
      arbreEl=$q('.sttriArbre'),bilan=$q('.sttriBilan'),bOk=$q('[data-a=ok]'),cherche=$q('input[type=search]');
    titre.textContent='« '+file.name+' » est très gros ('+stTriMo(file.size)+').\nChoisissez les sous-ensembles à importer : seuls ceux-là seront lus, à leur place dans la machine.';
    info.textContent='Lecture de l’arborescence…';
    let fini=false;
    const fermer=v=>{if(fini)return;fini=true;document.removeEventListener('keydown',touche,true);try{fil.fermer();}catch(e){}bg.remove();fin(v);};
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
      const ouvrir=()=>{if(!ens)return;u.ouvert=!u.ouvert;dessiner();};
      f.onclick=ouvrir;nm.onclick=()=>{if(ens)ouvrir();else{c.checked=!c.checked;c.onchange();}};
      c.onchange=()=>{fixer(u,c.checked?1:0);remonter(u);majCases();estimer();};
      return L;
    };
    const majCases=()=>{
      const m=u=>{if(u.el){u.el.c.checked=u.etat===1;u.el.c.indeterminate=u.etat===2;}if(u.ouvert&&u.enfants)u.enfants.forEach(m);};
      m(racine);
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
      dessiner();
    };
    $q('[data-a=tout]').onclick=()=>{fixer(racine,1);majCases();estimer();};
    $q('[data-a=rien]').onclick=()=>{fixer(racine,0);majCases();estimer();};

    // ---- taille de la sélection (calcul dans le fil, le dernier demandé gagne) ----
    let numSel=0,minuterie=null,calcul=false,encore=false,derniere=null;
    const estimer=()=>{
      const ch=choix();
      if(!ch.length){bilan.className='sttriBilan';bilan.textContent='Rien de coché.';bOk.disabled=true;return;}
      bilan.className='sttriBilan';bilan.textContent='Calcul de la taille…';bOk.disabled=true;
      clearTimeout(minuterie);minuterie=setTimeout(lancer,250);
    };
    const lancer=async()=>{
      if(calcul){encore=true;return;}
      calcul=true;encore=false;
      const ch=choix(),id=++numSel;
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
      bOk.disabled=true;outils.hidden=true;arbreEl.hidden=true;barre.hidden=false;barreI.style.width='0';
      info.textContent='Préparation de l’extrait ('+stTriMo(derniere.octets)+')…';
      try{
        const r=await fil.envoyer({t:'extraire',choix:derniere.choix},'fichier');
        const base=file.name.replace(/\.[^.]+$/,'');
        const f=new File([r.blob],base+' (extrait).stp',{type:'application/step'});
        fermer(f);
      }catch(e){info.textContent='Extraction impossible : '+e.message;bOk.disabled=false;arbreEl.hidden=false;outils.hidden=false;}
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
      dessiner();estimer();
    }).catch(e=>{if(fini)return;barre.hidden=true;info.textContent='Lecture impossible : '+e.message;});
  });
}
