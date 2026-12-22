// Langue de l'interface (V1.32.0) : le moteur de traduction (02-langue.js) et son dictionnaire (02-langue-en.js),
// sans navigateur. Le comportement dans la page est couvert par tests/browser/langue.spec.cjs.
'use strict';
const fs=require('fs'),path=require('path'),vm=require('vm');
const src=f=>fs.readFileSync(path.join(__dirname,'..','src',f),'utf8');
let n=0,ko=0;const ok=(t,c,d)=>{n++;if(!c){ko++;console.log('KO '+t+(d!==undefined?' : '+d:''));}};
const c=vm.createContext({console});
vm.runInContext(src('02-langue-en.js')+src('02-langue-noms.js')+src('02-langue.js')+`
;this.fr0=langueTxt('Annuler');langueDico=langueDicoLire(LANGUE_EN);langue='en';this.T=langueTxt;this.lignes=LANGUE_EN.split('\\n');`,c);
ok('français par défaut : rien ne change',c.fr0==='Annuler',c.fr0);
const eg=(a,b)=>ok(a,c.T(a)===b,c.T(a));
eg('Rayon :','Radius:');
eg('✓ enregistré','✓ saved');
eg('Esquisse 12','Sketch 12');
eg('Corps 1','Body 1');
eg('12,5 mm','12,5 mm');
eg('Plaque support 7','Plaque support 7'); // nom donné par l'utilisateur
eg('Supprimer « Corps 1 » et ses 3 fonction(s) ? Les autres corps sont conservés.','Delete “Body 1” and its 3 feature(s)? The other bodies are kept.');
eg('⚠ Fichier illisible.','⚠ Unreadable file.');
eg('SVG exporté : plan.svg','SVG exported: plan.svg');
// noms du document (V1.32.2) : ceux de l'application en entier, ceux de l'utilisateur intacts, partout
vm.runInContext(`var doc={name:'Essai',bodies:['Corps 1','Plaque de Base','Levier de vitesses','Tambours de frein avants'].map(name=>({name})),
  features:['Extrusion Esquisse 1 20mm','Perçage Taraudé M6 débouchant tout ×4','Perçage Ø6,6 lamé Ø11 débouchant tout ×1','Découpe Esquisse 4 (face) → Extrusion Esquisse 3 (face) 2.1mm','Balayage Profil Renfort le long de Guide 1','Déplacer « Corps 1 »','Engrenage m2 Z20 × 20 Ø10 rainure 3×1,4'].map(name=>({name})),
  sketches:['Esquisse 1','Esquisse 6 (face) (rép 1) (rép 2)','Profil Renfort','Guide 1'].map(name=>({name}))};langueNomsT=0;`,c);
eg('Extrusion Esquisse 1 20mm','Extrusion Sketch 1 20mm');
eg('Perçage Taraudé M6 débouchant tout ×4','Hole tapped M6 through all ×4');
eg('Perçage Ø6,6 lamé Ø11 débouchant tout ×1','Hole Ø6,6 counterbored Ø11 through all ×1');
eg('Découpe Esquisse 4 (face) → Extrusion Esquisse 3 (face) 2.1mm','Cut Sketch 4 (face) → Extrusion Sketch 3 (face) 2.1mm');
eg('Balayage Profil Renfort le long de Guide 1','Sweep Profil Renfort along Guide 1');
eg('Déplacer « Corps 1 »','Move “Body 1”');
eg('Engrenage m2 Z20 × 20 Ø10 rainure 3×1,4','Gear m2 Z20 × 20 Ø10 keyway 3×1,4');
eg('Esquisse 6 (face) (rép 1) (rép 2)','Sketch 6 (face) (pat 1) (pat 2)');
eg('Plaque de Base','Base Plate');
eg('Plaque de Base · 10 fonction(s)','Base Plate · 10 feature(s)');
eg('Levier de vitesses','Levier de vitesses');
eg('Supprimer « Levier de vitesses » et ses 3 fonction(s) ? Les autres corps sont conservés.','Delete “Levier de vitesses” and its 3 feature(s)? The other bodies are kept.');
eg('Tambours de frein avants · 2 fonction(s)','Tambours de frein avants · 2 feature(s)');
vm.runInContext("doc={name:'Perçages',bodies:[{name:'Couvercle'}]};langueNomsT=0;",c);
eg('Perçages','Perçages'); // nom du fichier
eg('Couvercle','Cover');
vm.runInContext("doc={};langueNomsT=0;",c);
// apostrophe droite ou courbe : même texte
ok('apostrophes',c.T('Régénérer')!=='Régénérer'&&c.T("Vue de l'assemblage")===c.T('Vue de l’assemblage'));
// terminaisons françaises collées à un mot
const R=vm.runInContext('langueRemplir',c);
ok('pluriel',R('{} hole{}',['3','s'],['3','s'])==='3 holes');
ok('pluriel en ies',R('{} copy{}',['3','s'],['3','s'])==='3 copies');
ok('participe invariable',R('{} edge{} selected{}',['3','s','es'],['3','s','es'])==='3 edges selected');
ok('trous numérotés',R('{2} of {1}',['a','b'],['a','b'])==='b of a');
// dictionnaire : même nombre de parties variables des deux côtés, pas de guillemets français dans l'anglais
let mal=[];c.lignes.forEach(l=>{const i=l.indexOf('\t');if(i<1)return;const a=l.slice(0,i),b=l.slice(i+1),h=s=>(s.match(/\{\d*\}/g)||[]).length;
  if(h(a)!==h(b)||!b.trim()||/[«»]/.test(b))mal.push(l);});
ok('dictionnaire bien formé',!mal.length,mal.slice(0,5).join(' | '));
// règle : tout texte affiché a sa traduction (aussi vérifié par npm run ci)
const M=require('../tools/langue-extraire.cjs').manquants();
ok('aucun texte sans traduction',!M.length,M.slice(0,5).map(x=>x.join(' @ ')).join(' | '));
// demande écrite en anglais
const p93=src('93-piece-propose.js'),d0=p93.indexOf('const PP_NB='),d1=p93.indexOf('function ppLayouts(');
vm.runInContext(p93.slice(d0,d1)+';this.P=ppParse;',c);
const q=c.P('4 M6 holes 10 from the edge');ok('demande : trous',q.kind==='holes'&&q.n===4&&q.thread==='M6'&&q.e===10,JSON.stringify(q));
const q2=c.P('2 Ø8 through holes');ok('demande : débouchants',q2.kind==='holes'&&q2.n===2&&q2.d===8&&q2.through===true,JSON.stringify(q2));
const q3=c.P('R2 fillets on the outer edges');ok('demande : congés',q3.kind==='fillet'&&q3.r===2&&q3.target==='out',JSON.stringify(q3));
const q4=c.P('0.5 chamfer on the top');ok('demande : chanfrein',q4.kind==='chamfer'&&q4.target==='top',JSON.stringify(q4));
const q5=c.P('fillets in the inner corners');ok('demande : coins intérieurs',q5.kind==='fillet'&&q5.target==='in',JSON.stringify(q5));
vm.runInContext("langue='fr'",c);
const f=c.P('4 trous M6 à 10 du bord');ok('demande en français inchangée',f.n===4&&f.thread==='M6'&&f.e===10,JSON.stringify(f));
// ── planche, en anglais (V1.35.1) : ce que le dessinateur a tapé reste tel quel (texte libre, valeur du cartouche,
//    libellé d'une vue) ; les intitulés de l'application (titres de cases, COUPE, DÉTAIL) restent traduits.
//    La planche est dessinée par l'application ; chaque <text> posé passe ensuite par le traducteur de la page
//    (langueNoeud), comme dans le navigateur. Résultat : ce qui s'affiche — donc ce qui sort en PDF, SVG et DXF. ──
{
  const {ctx}=require('./appvm.cjs').loadApp();
  vm.runInContext('window.confirm=function(){return true;};window.alert=function(){};rebuild=function(){};showAll=function(){};applyView=function(){};refreshParts=function(){};',ctx);
  const P=vm.runInContext(`(function(){
    const r={};
    try{
      mepSetActive(true);
      const T=window.__mepTest,sh=T.sheet();sh.views.length=0;sh.dims.length=0;T.st().zoom=1;
      const svg={id:'mepSvg'};
      // <text> factice : ce que l'observateur de langue lit de lui (classe, data-langue, texte)
      const pose=f=>{
        const L=[];
        const mk=(tag,a)=>{
          const el={tagName:tag,ownerSVGElement:svg,at:Object.assign({},a),style:{},textContent:'',parentNode:{getAttribute(){return null;}},
            getAttribute(k){return k in el.at?String(el.at[k]):null;},setAttribute(k,v){el.at[k]=v;},hasAttribute(k){return k in el.at;},
            classList:{add(c){el.at.class=(el.at.class||'')+' '+c;},remove(){},contains(){return false;}},
            appendChild(c){return c;},getComputedTextLength(){return 0;},
            closest(s){return s==='#mepSvg'?svg:(s==='[data-langue="non"]'&&el.at['data-langue']==='non'?el:null);}};
          if(tag==='text')L.push(el);
          return el;
        };
        f(mk);
        return L.map(el=>{const n={data:String(el.textContent),parentNode:el};langueNoeud(n);return n.data;});
      };
      // 1. esquisse de la planche : outil Texte
      T.sk.addText(sh,{x:60,y:40}).s='Annulé';
      T.sk.addText(sh,{x:60,y:50}).s='Matière : acier';
      // 2. cartouche dessiné (modèle Standard repris en esquisse) : un texte libre ajouté, deux valeurs saisies
      const tb=T.sk.fromStd(sh),tt=sh.title||(sh.title={});
      tb.sk.pts.zz={x:-50,y:-5};tb.sk.ents.push({id:'zt',t:'text',p:'zz',f:'txt',s:'Annulé',h:5,st:'lab',al:'start'});
      tt.projet='Perçage';tt.matiere='Brut';
      tb.sk.ents.find(e=>e.t==='text'&&e.f==='matiere').st='lab'; // valeur affichée en maigre (réglage « Graisse »)
      // 3. vues : coupe, détail et vue auxiliaire nommées par le dessinateur ; coupe « A » d'origine
      const par=mepAddViewStd('front');par.x=100;par.y=100;par.scale=1;par.axes=[];par.autoAxes=false;par.autoPitch=false;
      const rect=()=>({src:'dxf',els:[{t:'L',x1:0,y1:0,x2:40,y2:0,k:'sharp'},{t:'L',x1:40,y1:0,x2:40,y2:20,k:'sharp'},{t:'L',x1:40,y1:20,x2:0,y2:20,k:'sharp'},{t:'L',x1:0,y1:20,x2:0,y2:0,k:'sharp'}]});
      T.setViewGeo(par,rect());
      const vue=o=>{const v=Object.assign({},par,{vk:'',parent:par.id,axes:[],x:100,y:160},o);sh.views.push(v);T.setViewGeo(v,rect());return v;};
      const coupe=()=>({a:[0,10],b:[40,10],pid:par.id,n:[0,0,1]});
      const sec=vue({id:'vS',kind:'section',label:'Dessus',section:coupe()}),secA=vue({id:'vA',kind:'section',label:'A',section:coupe()});
      const det=vue({id:'vD',kind:'detail',label:'Perçage',detail:{cx:10,cy:10,r:5},scale:2}),aux=vue({id:'vX',kind:'aux',label:'Annulé'});
      langue='en';langueDico=langueDicoLire(LANGUE_EN);langueOrig=new WeakMap();langueCache.clear();langueMemo.clear();
      r.planche=pose(mk=>T.sk.drawSk(mk,sh,{sk:sh.sk,ox:0,oy:0,tb:false},'sheet'));
      r.cartouche=pose(mk=>T.sk.drawSk(mk,sh,{sk:tb.sk,ox:300,oy:200,tb:true},'tb'));
      r.coupe=pose(mk=>T.drawView(mk,sec));r.coupeA=pose(mk=>T.drawView(mk,secA));
      r.detail=pose(mk=>T.drawView(mk,det));r.aux=pose(mk=>T.drawView(mk,aux));
    }catch(e){r.err=String(e&&e.stack||e);}
    langue='fr';langueDico=null;
    return r;
  })()`,ctx);
  ok('planche : dessinée sans erreur',!P.err,P.err);
  const a=k=>P[k]||[],voir=k=>JSON.stringify(a(k));
  ok('planche : le texte libre « Annulé » n’est pas traduit',a('planche').includes('Annulé')&&!a('planche').includes('Undone'),voir('planche'));
  ok('planche : le texte libre « Matière : acier » n’est pas traduit',a('planche').includes('Matière : acier'),voir('planche'));
  ok('cartouche dessiné : les titres de cases de l’application restent traduits',['PROJECT','MATERIAL','DRAWN BY','SCALE'].every(t=>a('cartouche').includes(t)),voir('cartouche'));
  ok('cartouche dessiné : le texte libre ajouté n’est pas traduit',a('cartouche').includes('Annulé')&&!a('cartouche').includes('Undone'),voir('cartouche'));
  ok('cartouche dessiné : les valeurs saisies ne sont pas traduites, même en maigre',a('cartouche').includes('Brut')&&a('cartouche').includes('Perçage')&&!a('cartouche').includes('Raw'),voir('cartouche'));
  ok('coupe nommée « Dessus » : le nom aux deux bouts du trait de coupe n’est pas traduit',a('coupe').filter(t=>t==='Dessus').length===2&&!a('coupe').includes('Top'),voir('coupe'));
  ok('coupe nommée « Dessus » : titre « SECTION Dessus-Dessus » (l’intitulé traduit, le nom non)',a('coupe').includes('SECTION Dessus-Dessus'),voir('coupe'));
  ok('coupe « A » : titre « SECTION A-A », comme avant',a('coupeA').includes('SECTION A-A')&&a('coupeA').filter(t=>t==='A').length===2,voir('coupeA'));
  ok('détail nommé « Perçage » : repère et titre gardent le nom, « DÉTAIL » est traduit',a('detail').includes('Perçage')&&a('detail').some(t=>/^DETAIL Perçage \(/.test(t))&&!a('detail').some(t=>/Hole/.test(t)),voir('detail'));
  ok('vue auxiliaire nommée « Annulé » : titre non traduit',a('aux').includes('Annulé')&&!a('aux').includes('Undone'),voir('aux'));
}
console.log((ko?'KO ':'OK ')+(n-ko)+'/'+n);process.exit(ko?1:0);
