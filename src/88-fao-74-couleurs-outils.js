/* ---------- Simulation : une couleur par outil (V1.8.26) ----------
   Demande de Fred (17/12) : « Pourrait-on ajouter une couleur par outil, comme le fait Fusion360 ? »,
   choix : sur la matière simulée. Chaque surface taillée prend la couleur de l'outil qui l'a taillée
   en dernier ; la matière jamais touchée garde l'aspect choisi (beige, aluminium).
   L'outil de chaque coupe voyage avec la coupe jusqu'à la carte graphique :
     · moteur « cartes » (src/88-fao-79) : la 3e texture de chaque carte (direction radiale, RG)
       passe en RGBA ; la coupe qui gagne le test de profondeur (la plus basse) y écrit son outil en B.
       Le dessus d'une colonne prend l'outil de la colonne, une paroi celui de la colonne basse d'où
       on la voit (celle qui a été creusée) — src/88-fao-76 (colonnes), src/88-fao-77 (lancer de rayons) ;
     · moteur « lisse » (src/88-fao-78) : une 2e cible 3D (un octet par échantillon) reçoit, pour
       chaque pas d'outil, son numéro dans tout le vide que l'outil occupe ; le rendu lit ce numéro
       juste au-dessus de la surface touchée (côté vide).
   Numéros : 1, 2, 3… dans l'ordre où les outils entrent en jeu dans le posage (0 = jamais taillé),
   12 couleurs qui tournent. Taille en JavaScript (sans WebGL2) : pas de couleurs.
   Rien ne change dans les parcours, le cache ni le G-code. */
const FAO_TC_PALETTE=['#2f80ed','#f2994a','#27ae60','#d6409f','#00b8d4','#f2c94c','#eb5757','#9b51e0','#8bc34a','#ff7eb6','#16a085','#a0522d'];
const FAO_TC_MAX=32; // numéros gardés (un octet suffit ; au-delà, les couleurs tournent déjà)
let faoTcOn=true;
try{const k=localStorage.getItem('minifusion_faoCouleurOutil');if(k==='0')faoTcOn=false;}catch(e){}
let faoTcU=null,faoVwTcChk=null,faoVwTcLeg=null;
function faoTcColor(i){ return FAO_TC_PALETTE[(Math.max(1,i|0)-1)%FAO_TC_PALETTE.length]; }
function faoTcUniforms(){
  // uniforms PARTAGÉS par les trois matériaux de matière (mêmes objets : un changement vaut partout)
  if(faoTcU)return faoTcU;
  const cols=[];for(let i=0;i<=FAO_TC_MAX;i++)cols.push(typeof THREE!=='undefined'?new THREE.Color(i?faoTcColor(i):'#000000'):null);
  faoTcU={fsTc:{value:cols},fsTcOn:{value:faoTcOn?1:0}};
  return faoTcU;
}
// GLSL commun : couleur du numéro id, ou x < 0 = garder l'aspect de la matière
const FAO_TC_GLSL=[
  'uniform vec3 fsTc['+(FAO_TC_MAX+1)+']; uniform float fsTcOn;',
  'vec3 faoTcCol(float id){ int i=int(id+0.5); if(fsTcOn<0.5||i<=0||i>'+FAO_TC_MAX+')return vec3(-1.0); return fsTc[i]; }'].join('\n');
const FAO_TC_APPLY=' { vec3 tcC=faoTcCol(faoTcId); if(tcC.x>=0.0)diffuseColor.rgb=tcC; }';
function faoTcKey(t){ return t?String(t.id!=null?t.id:(t.num!=null?'T'+t.num:(t.name||''))):''; }
function faoTcLabel(t){
  if(!t)return 'outil';
  const num=(t.num!=null&&t.num!=='')?'T'+t.num:'',d=(+t.d>0)?'Ø'+String(+t.d).replace('.',','):'';
  return [num,t.name||'',(t.name&&String(t.name).indexOf(d)>=0)?'':d].filter(Boolean).join(' ')||'outil';
}
function faoTcIndex(vw){
  // numéro de l'outil de chaque point (celui du segment qui y arrive), dans l'ordre d'entrée en jeu
  const n=(vw&&vw.pts)?vw.pts.length:0,tc=new Uint8Array(n),list=[],seen=new Map();
  for(let i=0;i<n;i++){
    const t=vw.tl&&vw.tl[i];if(!t)continue;
    const k=faoTcKey(t);let id=seen.get(k);
    if(id==null){id=Math.min(FAO_TC_MAX,list.length+1);seen.set(k,id);list.push({id,tool:t,label:faoTcLabel(t),color:faoTcColor(id)});}
    tc[i]=id;
  }
  vw.tc=tc;vw.tcList=list;
  return list;
}
function faoTcAt(vw,i){ return (vw&&vw.tc&&i>=0&&i<vw.tc.length)?vw.tc[i]:0; }
function faoTcSet(on){
  faoTcOn=!!on;
  try{localStorage.setItem('minifusion_faoCouleurOutil',faoTcOn?'1':'0');}catch(e){}
  if(faoTcU)faoTcU.fsTcOn.value=faoTcOn?1:0;
  try{ if(faoVwTcChk&&faoVwTcChk.checked!==faoTcOn)faoVwTcChk.checked=faoTcOn; }catch(e){}
  faoTcLegendUpdate();
}
function faoTcLegendUpdate(){
  // légende outil → couleur, au-dessus de la barre de lecture, à gauche
  try{
    if(typeof document==='undefined')return;
    const vw=(typeof faoVw!=='undefined')?faoVw:null,list=(vw&&vw.tcList)||[];
    if(!vw||!faoTcOn||!list.length){ if(faoVwTcLeg)faoVwTcLeg.style.display='none'; return; }
    if(!faoVwTcLeg){
      const d=document.createElement('div');d.id='faoTcLegend';
      d.style.cssText='position:absolute;left:12px;bottom:64px;z-index:30;background:rgba(18,20,24,.9);border:1px solid rgba(255,255,255,.16);'
        +'border-radius:8px;padding:6px 9px;color:#fff;font-size:.75rem;line-height:1.5;max-height:45%;overflow:auto;pointer-events:auto;box-shadow:0 4px 14px rgba(0,0,0,.4);';
      (document.getElementById('vpwrap')||document.body).appendChild(d);faoVwTcLeg=d;
    }
    const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    faoVwTcLeg.innerHTML='<div style="opacity:.7;margin-bottom:2px">Couleur par outil</div>'+list.map(e=>
      '<div style="display:flex;gap:6px;align-items:center;white-space:nowrap"><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:'+e.color+'"></span>'+esc(e.label)+'</div>').join('');
    faoVwTcLeg.style.display='block';
  }catch(e){}
}
function faoTcLegendHide(){ try{ if(faoVwTcLeg)faoVwTcLeg.style.display='none'; }catch(e){} }
