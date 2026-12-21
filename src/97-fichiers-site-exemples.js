/* ---------- V1.34.0 : sur le site GitHub, Ouvrir et Importer proposent d'abord le dossier Exemples ----------
   Fred (21/12/2026) : « Pour la version web de github, pourrait-on faire en sorte que l'ouverture pointe vers
   les fichiers du répertoire Exemples de github en lecture seule ? », puis « pareil pour l'import de step pour
   tester ». Le site (pages.yml) publie le dossier Exemples et sa liste (tools/exemples-liste.cjs →
   Exemples/liste.json, refaite à chaque « livre »).
   • Ouvrir (bouton, menu, Ctrl+O) : fenêtre des pièces .conceptcad ; un clic l'ouvre depuis le site.
   • Importer : fenêtre des STEP / IGES / STL ; un clic suit le chemin habituel de l'import (importFichier).
   • Lecture seule : la pièce ouverte n'a aucun fichier (mffHandle nul) → Ctrl+S demande où l'enregistrer
     sur le PC, jamais sur l'exemple ; le titre dit « exemple, lecture seule » (exOuvert, 97-fichiers-projets).
   • Un bouton de la fenêtre garde l'ouverture / l'import d'un fichier du PC.
   Ailleurs (applications Windows/Mac, fichier autonome, NumPLans, serveur local) rien ne change ; pour essayer
   en local : ajouter ?exemples à l'adresse. */
function exSiteActif(){
  try{
    if(!/^https?:$/.test(location.protocol))return false;
    return /\.github\.io$/i.test(location.hostname)||/[?&]exemples(=|&|$)/i.test(location.search);
  }catch(e){return false;}
}
const EX_OUVRIR=/\.(conceptcad(\.gz)?|minifusion(\.json)?)$/i;
const EX_IMPORT=/\.(step|stp|iges|igs|stl)$/i;
let exListeP=null;
function exListe(){
  // [{nom, octets}] ; null si le site n'a pas de liste (rien n'est gardé : on réessaiera)
  if(!exListeP)exListeP=fetch('Exemples/liste.json',{cache:'no-cache'})
    .then(r=>r.ok?r.json():null).then(l=>Array.isArray(l)?l:null).catch(()=>null)
    .then(l=>{if(!l)exListeP=null;return l;});
  return exListeP;
}
function exTaille(o){
  o=+o||0;const en=typeof langue!=='undefined'&&langue==='en';
  if(o>=1048576){const v=(o/1048576).toFixed(o>=10485760?0:1);return (en?v:v.replace('.',','))+(en?' MB':' Mo');}
  return Math.max(1,Math.round(o/1024))+(en?' KB':' Ko');
}
function exUrl(nom){return 'Exemples/'+encodeURIComponent(nom);}
async function exTelecharger(nom){
  const r=await fetch(exUrl(nom));
  if(!r.ok)throw new Error('le site a répondu '+r.status);
  return await r.blob();
}
async function exFenetre(mode){
  const imp=mode==='import';
  const old=document.getElementById('exFen');if(old)old.remove();
  const bg=document.createElement('div');bg.className='mffDlgBg';bg.id='exFen';
  const d=document.createElement('div');d.className='mffDlg exDlg';
  const t=document.createElement('div');t.className='exTitre';t.textContent=imp?'Importer un exemple':'Ouvrir un exemple';d.appendChild(t);
  const n=document.createElement('div');n.className='mffNote';
  n.textContent=imp?'Fichiers STEP du dossier Exemples de ConceptCAD, pour essayer l’import.'
    :'Pièces du dossier Exemples de ConceptCAD, en lecture seule : vous pouvez les modifier pour essayer, Ctrl+S les enregistre sur votre PC.';
  d.appendChild(n);
  const list=document.createElement('div');list.className='mffList exList';d.appendChild(list);
  const row=document.createElement('div');row.className='mffBtns';
  const fin=()=>{document.removeEventListener('keydown',key,true);bg.remove();};
  const pc=document.createElement('button');pc.className='primary';pc.textContent=imp?'Importer un fichier de mon PC…':'Ouvrir un fichier de mon PC…';
  pc.onclick=()=>{fin();if(imp)document.getElementById('fileImport').click();else mffOpenPC();};
  const no=document.createElement('button');no.textContent='Annuler';no.onclick=fin;
  row.appendChild(pc);row.appendChild(no);d.appendChild(row);
  bg.appendChild(d);bg.addEventListener('mousedown',e=>{if(e.target===bg)fin();});
  document.body.appendChild(bg);
  const key=e=>{if(e.key==='Escape'){e.preventDefault();fin();}};
  document.addEventListener('keydown',key,true);
  const att=document.createElement('div');att.className='mffNote';att.textContent='Lecture de la liste des exemples…';list.appendChild(att);
  const l=await exListe();
  list.innerHTML='';
  const garde=(l||[]).filter(e=>e&&typeof e.nom==='string'&&(imp?EX_IMPORT:EX_OUVRIR).test(e.nom));
  if(!garde.length){
    const v=document.createElement('div');v.className='mffNote';
    v.textContent=l?'Aucun exemple de ce genre sur le site.':'La liste des exemples est introuvable sur le site.';
    list.appendChild(v);return;
  }
  garde.forEach(e=>{
    const r=document.createElement('div');r.className='mffRow';r.tabIndex=0;
    const s=document.createElement('span');s.dataset.langue='non';s.textContent=imp?e.nom:mffBase(e.nom); // un nom de fichier n'est jamais traduit
    const m=document.createElement('em');m.textContent=exTaille(e.octets);
    r.appendChild(s);r.appendChild(m);
    r.title=imp?'Clic : importer':'Clic : ouvrir';
    const go=()=>{fin();(imp?exImporter:exOuvrir)(e.nom);};
    r.onclick=go;r.onkeydown=k=>{if(k.key==='Enter')go();};
    list.appendChild(r);
  });
}
async function exOuvrir(nom){
  if(!(await mffConfirmDiscard()))return false;
  try{
    mffToast('Ouverture de l’exemple « '+mffBase(nom)+' »…','cours');
    const txt=await mffFileText(await exTelecharger(nom));
    await mffLoadText(txt,nom,null);
    exOuvert=true;mffTitle();
    mffToast('Exemple « '+mffBase(nom)+' » ouvert en lecture seule : Ctrl+S l’enregistre sur votre PC.','ok');
    return true;
  }catch(e){mffToast('Ouverture impossible : '+(e&&e.message||e),'err');return false;}
}
async function exImporter(nom){
  try{
    mffToast('Lecture de l’exemple « '+nom+' »…','cours');
    const f=new File([await exTelecharger(nom)],nom);
    try{if(mffToastI){clearInterval(mffToastI);mffToastI=null;}mffToastG='';document.getElementById('mffToast').classList.remove('on');}catch(e){} // l'import a ses propres fenêtres
    await importFichier(f);
    return true;
  }catch(e){mffToast('Import impossible : '+(e&&e.message||e),'err');return false;}
}
(function(){
  try{
    const st=document.createElement('style');st.id='exCss';
    st.textContent='.exDlg{width:min(460px,92vw);max-width:none;display:flex;flex-direction:column;gap:10px}'+
      '.exTitre{font-weight:600;font-size:1rem}'+
      '.exList{max-height:min(55vh,460px);overflow:auto;border:1px solid var(--border);border-radius:9px;padding:4px}'+
      '.exList .mffRow:focus{outline:2px solid var(--primary);outline-offset:-2px}';
    document.head.appendChild(st);
  }catch(e){}
})();
