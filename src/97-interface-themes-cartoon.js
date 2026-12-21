/* ---------- Thèmes « cartoon » (V1.35, 21/12/2026) ----------
   Fred : « un environnement de type cartoon […] comme ces voitures que l'on peint puis où l'on dessine
   au feutre noir », puis, devant les trois essais sur le Support Pédale : « 1 et 3 ».
     • Feutre noir     : papier crème, tout cerné d'un trait noir épais, ombres « décalées » dessinées,
                         écriture à la main pour les titres, orange ConceptCAD pour ce qui est choisi.
     • Bande dessinée  : jaune BD, trame de points, cases cernées de noir, titres en capitales,
                         rouge pour ce qui est choisi, menus en bulles.
   Puis « il faudra les mêmes mais en rendu sombre » : feutreN (papier noir, trait à la craie) et bdN
   (nuit de BD, encre blanche, titres jaunes) — bâtis sur le thème Nuit.
   Un thème cartoon EST le thème Clair, ou Nuit pour les sombres (body data-theme="clair" : toutes ses règles valent, esquisse,
   FAO, mobile…) habillé par-dessus (body data-cartoon="…", mfTheme, 97-interface-moderne). La vue 3D
   suit : même style dans 98-rendu-vue3-cartoon (toonChoose). Polices du système seulement (fichier
   autonome hors ligne) : Segoe Print / Comic Sans MS sous Windows, Chalkboard sur Mac. */
function mfCartoonCss(){
  if(document.getElementById('mfCartoonCss'))return;
  const st=document.createElement('style');st.id='mfCartoonCss';
  const B=(t,sel,decl)=>sel.split(',').map(s=>'html body[data-cartoon="'+t+'"]'+(s.trim()?' '+s.trim():'')).join(',')+'{'+decl+'}';
  const P='#treeOverlay,#treeToggle,#propsToggle,#propsWrap>.right>.panel,#viewbar,#setMenu,#skSetMenu,#faoTreeWrap .fao-cnt,#faoToggle,#faoAddBar,#faoViewerBar,#mfBrTabs,#mfTl';
  const M='.mfPop,.ddMenu,#ctxMenu,#ctxMenu3D,#skCtxMenu,#ctxPiece,.fao-ctx';
  const BTN='.mfRb,.mfWs button,#mfBrTabs button,#viewbar button,.mfQuick button,#mfThemeBtn,#mfTl button,#mfTl .tlbS';
  const MAIN='"Comic Sans MS","Chalkboard SE","Comic Neue",system-ui,sans-serif';
  const R=[];
  /* ═══ Feutre noir : clair (papier crème, encre noire) et sombre (papier noir, craie) ═══ */
  const feutre=(F,c)=>R.push(
    B(F,'','--bg:'+c.bg+';--surface:'+c.su+';--primary:#ff8a00;--glow:rgba(255,138,0,.12);--accent:'+c.ac+';--warn:#e0a000;--text:'+c.k+';--muted:'+c.mu+';--border:'+c.k+';--topbar:'+c.top+';font-family:'+MAIN),
    // papier : fins points de trame, comme un carnet
    B(F,'','background-color:'+c.bg+';background-image:radial-gradient('+c.pt+' 1px,transparent 1.4px);background-size:14px 14px'),
    B(F,'.topbar','background:'+c.top+'!important;border-bottom:3px solid '+c.k+'!important'),
    B(F,'.topbar .brand,.ovlTitle,.panel-title,.mfGrpT','font-family:"Segoe Print","Chalkboard SE","Comic Sans MS",cursive'),
    B(F,'.ovlTitle,.panel-title','color:'+c.k+'!important;border-bottom:2px solid '+c.k+';padding-bottom:3px'),
    B(F,'.mfGrpT','color:'+c.mu+';letter-spacing:.02em;text-transform:none;font-size:.68rem'),
    B(F,BTN,'border:2px solid transparent;border-radius:9px!important;color:'+c.k),
    B(F,'.mfRb i,.mfQuick button,#viewbar button','color:'+c.k+'!important'),
    B(F,'.mfRb:hover,#viewbar button:hover,.mfQuick button:hover','background:'+c.hv+'!important;border-color:'+c.k+'!important'),
    B(F,'.mfRb:hover i','color:'+c.k+'!important'),
    B(F,'.mfRb.mfOn,.mfWs button.on,#mfBrTabs button.on,#viewbar button.on,#mfTl .tlbS.sel',
      'background:#ff8a00!important;color:#151515!important;border:2px solid '+c.k+'!important;box-shadow:2px 2px 0 '+c.sh),
    B(F,'.mfRb.mfOn i','color:#151515!important'),
    B(F,'.mfWs','background:'+c.su+';border:2.5px solid '+c.k+';border-radius:12px;box-shadow:3px 3px 0 '+c.sh),
    B(F,'#mfRibbon','background:'+c.su+';border:3px solid '+c.k+';border-radius:14px;box-shadow:4px 4px 0 '+c.sh),
    B(F,'.mfGrp','border-right:2px dashed '+c.pt),
    B(F,P,'background:'+c.su+'!important;border:2.5px solid '+c.k+'!important;border-radius:12px!important;box-shadow:4px 4px 0 '+c.sh+'!important;color:'+c.k),
    B(F,M,'background:'+c.su+'!important;color:'+c.k+'!important;border:2.5px solid '+c.k+'!important;border-radius:12px!important;box-shadow:5px 5px 0 '+c.sh+'!important'),
    B(F,'.mfPop button:hover,.mfPop button.on','background:#ff8a00;color:#151515'),
    B(F,'button,select,input','border-color:'+c.k),
    B(F,'button.primary','background:#ff8a00!important;color:#151515!important;border:2px solid '+c.k+'!important;box-shadow:2px 2px 0 '+c.sh),
    B(F,'#vpwrap','border:3px solid '+c.k+';border-radius:14px;box-shadow:5px 5px 0 '+c.sh+';overflow:hidden'),
    B(F,'kbd','border:1.5px solid '+c.k+';border-radius:5px;background:'+c.su)
  );
  feutre('feutre',{bg:'#fbf3df',su:'#fffdf6',top:'#fff4d9',k:'#151515',mu:'#5d554a',ac:'#1f9d4c',hv:'#ffe2b8',sh:'#151515',pt:'rgba(21,21,21,.07)'});
  feutre('feutreN',{bg:'#1d1c22',su:'#26252d',top:'#17161b',k:'#f4ead2',mu:'#b9b09e',ac:'#4ade80',hv:'#3a342a',sh:'#000',pt:'rgba(244,234,210,.08)'});
  /* ═══ Bande dessinée : clair (jaune BD) et sombre (nuit de BD, encre blanche, titres jaunes) ═══ */
  const bd=(D,c)=>{const TR='radial-gradient('+c.pt+' 1.1px,transparent 1.5px)';R.push(
    B(D,'','--bg:'+c.bg+';--surface:'+c.su+';--primary:#e63946;--glow:rgba(230,57,70,.12);--accent:'+c.ac+';--warn:#f59e0b;--text:'+c.k+';--muted:'+c.mu+';--border:'+c.k+';--topbar:'+c.top+';font-family:'+MAIN),
    B(D,'','background-color:'+c.bg+';background-image:'+TR+';background-size:8px 8px'),
    // bandeau : tramé, gros trait
    B(D,'.topbar','background-color:'+c.top+'!important;background-image:'+TR+'!important;background-size:6px 6px!important;border-bottom:4px solid '+c.ln+'!important'),
    B(D,'.topbar .brand','font-family:Impact,"Arial Black",sans-serif;letter-spacing:.06em;text-transform:uppercase'),
    B(D,'.ovlTitle,.panel-title,.mfGrpT','font-family:Impact,"Arial Black",sans-serif;text-transform:uppercase;letter-spacing:.08em'),
    B(D,'.ovlTitle,.panel-title','color:'+c.ti+'!important;border-bottom:3px solid '+c.k+';padding-bottom:3px'),
    B(D,'.mfGrpT','color:'+c.ti+';font-size:.62rem'),
    B(D,BTN,'border:2.5px solid transparent;border-radius:4px!important;color:'+c.k),
    B(D,'.mfRb i,.mfQuick button,#viewbar button','color:'+c.k+'!important'),
    B(D,'.mfRb:hover,#viewbar button:hover,.mfQuick button:hover','background:'+c.hv+'!important;border-color:'+c.k+'!important'),
    B(D,'.mfRb:hover i','color:'+c.k+'!important'),
    B(D,'.mfRb.mfOn,.mfWs button.on,#mfBrTabs button.on,#viewbar button.on,#mfTl .tlbS.sel',
      'background:#e63946!important;color:#fff!important;border:2.5px solid '+c.k+'!important;box-shadow:3px 3px 0 '+c.sh),
    B(D,'.mfRb.mfOn i','color:#fff!important'),
    B(D,'.mfWs','background:'+c.su+';border:3px solid '+c.k+';border-radius:4px;box-shadow:3px 3px 0 '+c.sh),
    B(D,'#mfRibbon','background:'+c.su+';border:3.5px solid '+c.k+';border-radius:4px;box-shadow:5px 5px 0 '+c.sh),
    B(D,'.mfGrp','border-right:3px solid '+c.k),
    // panneaux = cases de BD
    B(D,P,'background:'+c.su+'!important;border:3px solid '+c.k+'!important;border-radius:4px!important;box-shadow:5px 5px 0 '+c.sh+'!important;color:'+c.k),
    // menus = bulles
    B(D,M,'background:'+c.bu+'!important;color:'+c.k+'!important;border:3px solid '+c.k+'!important;border-radius:18px!important;box-shadow:4px 4px 0 '+c.sh+'!important'),
    B(D,'.mfPop button:hover,.mfPop button.on','background:#e63946;color:#fff'),
    B(D,'button,select,input','border-color:'+c.k),
    B(D,'button.primary','background:#e63946!important;color:#fff!important;border:2.5px solid '+c.k+'!important;box-shadow:3px 3px 0 '+c.sh),
    B(D,'#vpwrap','border:4px solid '+c.k+';border-radius:3px;box-shadow:6px 6px 0 '+c.sh+';overflow:hidden'),
    B(D,'kbd','border:2px solid '+c.k+';border-radius:3px;background:'+c.bu)
  );};
  bd('bd',{bg:'#fff3b0',su:'#fffef5',bu:'#fff',top:'#ffd60a',k:'#111',ln:'#111',ti:'#111',mu:'#4b4536',ac:'#1d6fd8',hv:'#fff176',sh:'#111',pt:'rgba(17,17,17,.16)'});
  R.push(B('bdN','.topbar .brand .cad','color:#ffd60a!important')); // « CAD » du logo : le bleu ne se lisait pas sur la nuit de BD
  bd('bdN',{bg:'#141a30',su:'#1d2340',bu:'#232a4a',top:'#1f2747',k:'#f5f5f5',ln:'#ffd60a',ti:'#ffd60a',mu:'#aab3d0',ac:'#60a5fa',hv:'#2e3866',sh:'#000',pt:'rgba(255,255,255,.07)'});
  st.textContent=R.join('\n');
  document.head.appendChild(st);
}
// thème cartoon gardé d'une séance à l'autre : ses règles, dès que ce fichier est chargé
try{if(document.body&&document.body.getAttribute('data-cartoon'))mfCartoonCss();}catch(e){}
