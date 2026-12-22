// FAO — CONTOUR : CONTRÔLE DE COTE (V1.35.10). Passe de mesure, arrêt du programme, dernière passe
// corrigée par une variable de la CN (R du Siemens, P du Fagor).
//  1. sans la case : rien ne change (aucun arrêt, aucune variable) ;
//  2. case cochée : deux tours au fond (reste la moitié de la surépaisseur, puis la cote), séparés par une remontée ;
//  3. programme Siemens : variable à zéro en tête, broche arrêtée, M0, STOPRE, limite, broche relancée ;
//     la dernière passe suit la variable : 0 = la cote, +0,05 = 0,05 de plus enlevé partout, arcs cohérents ;
//  4. programme Fagor : P150, M00, #FLUSH, $WHILE, coordonnées entre crochets ;
//  5. correction gardée : pas de remise à zéro ; M1 ; 6. autre fraise de finition : le contrôle part dans l'opération liée ;
//  7. miroir d'une répétition : le côté de la matière suit.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const r=vm.runInContext(`(function(){
    const P=[]; const A=(ok,m)=>P.push((ok?'OK   ':'ECHEC')+' : '+m);
    const mkBox=function(x0,x1,y0,y1,z0,z1){return {v:[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],t:[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[2,3,7],[2,7,6],[0,4,7],[0,7,3],[1,2,6],[1,6,5]]};};
    const merge=function(){const o={v:[],t:[]};for(let a=0;a<arguments.length;a++){const B=arguments[a],off=o.v.length;o.v=o.v.concat(B.v);o.t=o.t.concat(B.t.map(function(t){return [t[0]+off,t[1]+off,t[2]+off];}));}return o;};
    const BOSS=merge(mkBox(0,100,0,60,0,5),mkBox(30,70,20,40,5,20));
    const loopB=[[30,20],[70,20],[70,40],[30,40],[30,20]];
    const keepAM=faoActiveMesh;faoActiveMesh=function(){return {mesh:BOSS,box:{x0:0,y0:0,x1:100,y1:60}};};
    const arr=[];BOSS.t.forEach(function(t){t.forEach(function(k){arr.push(BOSS.v[k][0],BOSS.v[k][1],BOSS.v[k][2]);});});
    bodies.length=0;
    bodies.push({id:'b1',kind:'import',visible:true,mesh:{visible:true,matrixWorld:null,geometry:{attributes:{position:{array:Float32Array.from(arr),count:arr.length/3}},index:null}}});
    try{
      const s=faoDefaultSetup();s.name='CTRL';s.machine='siemens630';
      s.stock={x0:0,y0:0,z0:0,x1:100,y1:60,z1:20};
      s.tools=[{id:'T1',num:1,name:'D6',kind:'flat',d:6,cornerR:0,flutes:3,vc:250,fz:0.04},
               {id:'T2',num:2,name:'D4',kind:'flat',d:4,cornerR:0,flutes:3,vc:250,fz:0.03}];
      const c=faoOpDefaults('contour');c.id='c1';c.on=true;c.toolId='T1';
      c.limit={mode:'chain',loop:loopB,closed:true,nEdges:4,tangent:true,side:'center',extra:0};
      c.ztop=20;c.zbot=5;c.ap=6;c.nR=1;c.fin=0.2;c.radial=0;c.axial=0;
      s.ops=[c];doc.fao={setups:[s],activeSetupId:s.id};faoSanitiseOps(s);
      const mv=function(op){op.stale=false;return faoOpMoves(op,s);};
      // distance d'un point au rectangle du bossage (dehors)
      const dRect=function(x,y){const dx=Math.max(30-x,0,x-70),dy=Math.max(20-y,0,y-40);return Math.hypot(dx,dy);};
      const jeu=function(L,D){let b=1/0;L.forEach(function(m){if(!m.ent)b=Math.min(b,dRect(m.x,m.y)-D/2);});return b;};
      // --- 1. sans la case
      const m0=mv(c),g0=faoPost(s).code;
      A(!m0.some(function(m){return m.ctl;})&&!/M0\\b|STOPRE|R50/.test(g0),'sans contrôle : ni arrêt ni variable');
      // --- 2. case cochée
      const all=function(root){const out=[];(function w(n){out.push(n);(n.children||[]).forEach(w);})(root);return out;};
      const fiche=function(op){return faoOpCardElement(s,op,s.ops.indexOf(op));};
      const cas=function(){return all(fiche(c)).find(function(n){return n.tagName==='INPUT'&&n.type==='checkbox'&&/Contrôle de cote/.test(n.title||'');});};
      let k=cas();A(!!k&&!k.checked,'fiche : case « Contrôle de cote » présente, décochée');
      k.checked=true;k.onchange();
      A(c.ctrl===true&&c.ctrlVar===1,'case cochée : contrôle actif, correction n° 1');
      const m1=mv(c);
      const p1=m1.filter(function(m){return m.ctl===1;}),p2=m1.filter(function(m){return m.ctl===2||m.ctl===-2;});
      A(p1.length>4&&p2.length>4,'deux passes repérées ('+p1.length+' et '+p2.length+' mouvements)');
      A(Math.abs(jeu(p1,6)-0.1)<0.005,'passe de mesure : laisse 0,1 ('+jeu(p1,6).toFixed(3)+')');
      A(Math.abs(jeu(p2,6))<0.005,'dernière passe : à la cote ('+jeu(p2,6).toFixed(3)+')');
      A(p1.every(function(m){return Math.abs(m.z-5)<1e-6||m.ent;})&&p2.every(function(m){return Math.abs(m.z-5)<1e-6||m.ent;}),'les deux passes au fond');
      const i1=m1.indexOf(p1[p1.length-1]),i2=m1.indexOf(p2[0]);
      A(i2>i1+1&&m1.slice(i1+1,i2).every(function(m){return m.r;}),'remontée entre les deux passes');
      A(p2[0].ctl===2,'avalant : matière à droite (ctl 2)');
      // --- 3. programme Siemens (case M0 cochée : arrêt à chaque pièce)
      const gd=faoPost(s).code;
      A(/^M1$/m.test(gd)&&!/^M0$/m.test(gd.split('CTRL1:')[0]),'par défaut : arrêt optionnel M1');
      const c0=all(fiche(c)).find(function(n){return n.tagName==='INPUT'&&n.type==='checkbox'&&/M0/.test(n.title||'');});
      A(!!c0&&!c0.checked,'fiche : case M0 présente, décochée');
      c0.checked=true;c0.onchange();
      A(c.ctrlStop==='m0','case M0 cochée');
      const gs=faoPost(s),G=gs.code.split('\\n');
      const at=function(re,from){for(let i=from||0;i<G.length;i++)if(re.test(G[i]))return i;return -1;};
      const iZ=at(/^R50=0$/),iM5=at(/^M5$/),iM0=at(/^M0$/),iSt=at(/^STOPRE$/,iM0),iIf=at(/^IF ABS\\(R50\\)<=0\\.3 GOTOF CTRL1OK$/),iOk=at(/^CTRL1OK:$/),iS=at(/^S\\d+ M3$/,iOk);
      A(iZ>0&&iM5>iZ&&iM0>iM5&&iSt===iM0+1&&iIf>iSt&&iOk>iIf&&iS>iOk,'Siemens : R50=0, M5, M0, STOPRE, limite, broche relancée ('+[iZ,iM5,iM0,iSt,iIf,iOk,iS].join(' ')+')');
      A(/^MSG\\("MESURER \\(RESTE 0\\.1 PAR PAROI\\) - CORRECTION R50="<<R50<<" : \\+ = ENLEVER PLUS"\\)$/.test(G[iM0-1]),'Siemens : message avant l’arrêt ('+G[iM0-1]+')');
      A(/^G0 Z/.test(G[iM5-2])||/^G0 Z/.test(G[iM5-1])||/^M9$/.test(G[iM5-1]),'Siemens : remontée et arrosage coupé avant l’arrêt');
      A(G.slice(0,iM0).every(function(l){return !/[*+-]R50/.test(l);}),'avant l’arrêt : aucune coordonnée ne dépend de la variable');
      A(gs.warns.length===0,'aucun avertissement ('+gs.warns.join(' | ')+')');
      // dernière passe évaluée pour une valeur de la variable
      const passe=function(lines,V,val,fag){
        const ev=function(w,L){
          const re=fag?new RegExp(L+'(\\\\[[^\\\\]]*\\\\]|-?[0-9.]+)'):new RegExp(L+'=?(\\\\S+)');
          const q=re.exec(w);if(!q)return null;
          let e=q[1].replace(/[\\[\\]]/g,'').split(V).join('('+val+')');
          return Function('return '+e)();
        };
        const pts=[];let px=null,py=null,arcErr=0,dep=0;
        lines.forEach(function(l){
          const w=l.replace(/^N\\d+ /,'');
          if(!/^G[0-3] /.test(w))return;
          const x=ev(w,'X'),y=ev(w,'Y');
          if(x===null||y===null)return;
          if(w.indexOf(V)>=0)dep++;
          if(/^G[23] /.test(w)&&px!==null){const ci=ev(w,'I'),cj=ev(w,'J');
            arcErr=Math.max(arcErr,Math.abs(Math.hypot(ci,cj)-Math.hypot(x-(px+ci),y-(py+cj))));}
          if(/^G[123] /.test(w))pts.push([x,y]);
          px=x;py=y;
        });
        let b=1/0;pts.forEach(function(p){b=Math.min(b,dRect(p[0],p[1]));});
        return {min:b,arcErr:arcErr,dep:dep,n:pts.length,ds:pts.map(function(p){return dRect(p[0],p[1]);})};
      };
      const fin=G.slice(iS);
      const e0=passe(fin,'R50',0),eP=passe(fin,'R50',0.05),eM=passe(fin,'R50',-0.1);
      A(e0.dep>6,'dernière passe : '+e0.dep+' blocs suivent la variable');
      A(Math.abs(e0.min-3)<0.003,'R50 = 0 : fraise à la cote (centre à '+e0.min.toFixed(4)+' de la paroi)');
      A(Math.abs(eP.min-2.95)<0.003,'R50 = +0,05 : 0,05 de plus enlevé ('+eP.min.toFixed(4)+')');
      A(Math.abs(eM.min-3.1)<0.003,'R50 = −0,1 : 0,1 laissé ('+eM.min.toFixed(4)+')');
      A(e0.arcErr<0.002&&eP.arcErr<0.003&&eM.arcErr<0.003,'arcs : même rayon aux deux bouts ('+[e0.arcErr,eP.arcErr,eM.arcErr].map(function(v){return v.toFixed(4);}).join(' ')+')');
      // tous les points de la paroi (pas seulement le plus proche) décalés de la même valeur
      let pire=0,nb=0;e0.ds.forEach(function(d,i){ if(d<3.001){ nb++; pire=Math.max(pire,Math.abs(d-eP.ds[i]-0.05)); } });
      A(nb>=8&&pire<0.002,'tout le tour approché de 0,05 ('+nb+' points, écart maxi '+pire.toFixed(4)+')');
      // --- 4. Fagor
      const gf=faoPost(s,'fagor8065').code.split('\\n').map(function(l){return l.replace(/^N\\d+ /,'');});
      const af=function(re,from){for(let i=from||0;i<gf.length;i++)if(re.test(gf[i]))return i;return -1;};
      const fZ=af(/^P150=0$/),f5=af(/^M05$/),f0=af(/^M00$/),fF=af(/^#FLUSH$/,f0),fW=af(/^\\$WHILE ABS\\[P150\\] > 0\\.3$/),fE=af(/^\\$ENDWHILE$/),fS=af(/^S\\d+ M03$/,fE);
      A(fZ>0&&f5>fZ&&f0>f5&&fF===f0+1&&fW>fF&&fE>fW&&fS>fE,'Fagor : P150=0, M05, M00, #FLUSH, $WHILE, broche relancée ('+[fZ,f5,f0,fF,fW,fE,fS].join(' ')+')');
      const ff=gf.slice(fS),h0=passe(ff,'P150',0,true),hP=passe(ff,'P150',0.05,true);
      A(/X\\[-?[0-9.]+[+-][0-9.*]*P150\\]/.test(ff.join('\\n')),'Fagor : coordonnées entre crochets');
      A(Math.abs(h0.min-3)<0.003&&Math.abs(hP.min-2.95)<0.003&&hP.arcErr<0.003,'Fagor : P150 = 0 → cote, +0,05 → 0,05 de plus ('+h0.min.toFixed(4)+' '+hP.min.toFixed(4)+')');
      // --- 5. correction gardée, arrêt optionnel, clé de parcours
      const kA=faoOpMovesKey(c,s);
      c.ctrlKeep=true;delete c.ctrlStop;c.ctrlVar=3;c.ctrlMax=0.5;faoSanitiseOps(s);
      const gk=faoPost(s).code;
      A(!/^R52=0$/m.test(gk)&&/VALEUR GARDEE/.test(gk)&&/^M1$/m.test(gk)&&/IF ABS\\(R52\\)<=0\\.5 GOTOF/.test(gk),'gardée : R52 jamais remise à zéro, M1, limite 0,5');
      A(faoOpMovesKey(c,s)===kA,'arrêt, numéro, limite, « garder » : parcours inchangé (rien à régénérer)');
      delete c.ctrlKeep;c.ctrlStop='m0';delete c.ctrlMax;c.ctrlVar=1;
      // --- 6. autre fraise de finition
      c.finTool='T2';faoFinSync(s);faoSanitiseOps(s);
      const f=s.ops[1];
      A(s.ops.length===2&&f.finDe==='c1'&&f.ctrl===true&&Math.abs(f.ctrlE-0.1)<1e-9,'fraise T2 : opération liée, contrôle repris (reste 0,1)');
      const mp=mv(c),mf=mv(f);
      A(!mp.some(function(m){return m.ctl;}),'ébauche : aucune passe de contrôle');
      const q1=mf.filter(function(m){return m.ctl===1;}),q2=mf.filter(function(m){return m.ctl===2;});
      A(Math.abs(jeu(q1,4)-0.1)<0.005&&Math.abs(jeu(q2,4))<0.005,'finition liée : mesure à 0,1 puis cote ('+jeu(q1,4).toFixed(3)+' '+jeu(q2,4).toFixed(3)+')');
      const gl=faoPost(s).code;
      A(gl.indexOf('T2 D1')<gl.indexOf('\\nM0\\n')&&gl.indexOf('T2 D1')>0&&(gl.match(/^R50=0$/mg)||[]).length===1,'programme : arrêt après le changement de fraise, une seule variable');
      delete c.finTool;faoFinSync(s);faoSanitiseOps(s);
      // --- 7. miroir
      const xm=faoXfMoves(m1,{a:-1,b:0,c:0,d:1,e:0,f:0,tx:0,ty:0,mir:true});
      A(xm.some(function(m){return m.ctl===-2;})&&!xm.some(function(m){return m.ctl===2;}),'miroir : matière passée à gauche (ctl −2)');
      // --- 8. plan de décalage : coin vif rentrant (bissectrice allongée)
      const L=[{r:1,x:0,y:0,z:5},{r:0,ent:1,ctl:2,x:0,y:0,z:0},{r:0,ctl:2,x:10,y:0,z:0},{r:0,ctl:2,x:10,y:-10,z:0},{r:1,x:10,y:-10,z:5}];
      const K=faoCtrlPlan(L,null,0.3),kc=K.get(L[2]).k;
      A(Math.abs(kc[0]+1)<1e-9&&Math.abs(kc[1]+1)<1e-9,'coin à 90° : décalage (−1, −1) par mm ('+kc.join(' ')+')');
      A(K.get(L[0])&&K.get(L[4])&&Math.abs(K.get(L[0]).k[1]+1)<1e-9,'rapides au-dessus du départ et de l’arrivée décalés avec eux');
    }catch(e){ A(false,'exception : '+(e&&e.stack||e)); }
    faoActiveMesh=keepAM;
    return P;
  })()`,ctx);
  let ko=0;r.forEach(l=>{console.log(l);if(/^ECHEC/.test(l))ko++;});
  console.log(ko?('\n'+ko+' ECHEC(S)'):'\nTOUT OK ('+r.length+')');
  process.exit(ko?1:0);
})();
