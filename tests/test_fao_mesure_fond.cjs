// FAO — V1.35.14 : MESURE APRÈS LA 1re PASSE, sur les parois et sur le fond, dans toutes les opérations à onglet
// Finition (Fred, 22/12 : « 1 pour la mesure, 1 ou x pour la finition une fois corrigée », « fond et parois »).
// Le programme écrit est REJOUÉ avec des valeurs de correction : Contour, Trochoïdal, Ébauche 3D, Poche adaptative ;
// Siemens et Fagor ; même fraise et autre fraise. Vérifié : arrêt dégagé, aucune correction avant l'arrêt, fond et
// parois à la cote voulue pour 0, + et −, pied des parois au niveau du fond corrigé, arcs cohérents.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;sandbox.__cas=process.argv[2]===undefined?-1:+process.argv[2]; // node … 2 = 3e opération seule
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};window.confirm=function(){return true;};',ctx);
  const r=vm.runInContext(`(function(){
    const P=[]; const A=(ok,m)=>P.push((ok?'OK   ':'ECHEC')+' : '+m);
    const mkBox=function(x0,x1,y0,y1,z0,z1){return {v:[[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0],[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],t:[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[2,3,7],[2,7,6],[0,4,7],[0,7,3],[1,2,6],[1,6,5]]};};
    const merge=function(){const o={v:[],t:[]};for(let a=0;a<arguments.length;a++){const B=arguments[a],off=o.v.length;o.v=o.v.concat(B.v);o.t=o.t.concat(B.t.map(function(t){return [t[0]+off,t[1]+off,t[2]+off];}));}return o;};
    const BOSS=merge(mkBox(0,100,0,60,0,5),mkBox(30,70,20,40,5,20));
    const loopB=[[30,20],[70,20],[70,40],[30,40],[30,20]];
    const POCHE=(function(){ // solide fermé, sans face commune entre blocs
      const v=[],t=[];const O=[[0,0],[100,0],[100,60],[0,60]],I=[[20,15],[80,15],[80,45],[20,45]];
      const ring=function(L,z){const k=v.length;L.forEach(function(p){v.push([p[0],p[1],z]);});return k;};
      const o0=ring(O,0),o1=ring(O,20),i0=ring(I,5),i1=ring(I,20);
      const quad=function(a,b,c,d){t.push([a,b,c],[a,c,d]);};
      quad(o0+3,o0+2,o0+1,o0);quad(i0,i0+1,i0+2,i0+3);
      for(let k=0;k<4;k++){const n=(k+1)%4;quad(o0+k,o0+n,o1+n,o1+k);quad(i0+n,i0+k,i1+k,i1+n);quad(o1+k,o1+n,i1+n,i1+k);}
      return {v:v,t:t};
    })();
    const loopP=[[20,15],[80,15],[80,45],[20,45],[20,15]];
    const box=function(x0,y0,z0,x1,y1,z1){return new occt.BRepPrimAPI_MakeBox_3(new occt.gp_Pnt_3(x0,y0,z0),new occt.gp_Pnt_3(x1,y1,z1)).Shape();};
    const cu=new occt.BRepAlgoAPI_Cut_3(box(0,0,0,100,60,20),box(20,15,5,80,45,21));cu.Build();
    const keepAM=faoActiveMesh;let M=POCHE;faoActiveMesh=function(){return {mesh:M,box:{x0:0,y0:0,x1:100,y1:60}};};
    try{
      const s=faoDefaultSetup();s.name='MES';s.stock={x0:0,y0:0,z0:0,x1:100,y1:60,z1:20};
      s.tools=[{id:'T1',num:1,name:'D6',kind:'flat',d:6,cornerR:0,flutes:3,vc:250,fz:0.04},{id:'T2',num:2,name:'D4',kind:'flat',d:4,cornerR:0,flutes:3,vc:250,fz:0.03}];
      doc.fao={setups:[s],activeSetupId:s.id};
      const dehors=function(x,y){return Math.hypot(Math.max(30-x,0,x-70),Math.max(20-y,0,y-40));};
      const dedans=function(x,y){return Math.min(x-20,80-x,y-15,45-y);};
      // rejoue le programme : V = {R50:…, R51:…} ; arcs échantillonnés
      const rejoue=function(code,V){
        const pos={x:0,y:0,z:99},L=[];let seg=0,arcErr=0;const dep={};
        const val=function(e){e=e.replace(/^=/,'').replace(/[\\[\\]]/g,'');for(const k in V)e=e.split(k).join('('+V[k]+')');return Function('return '+e)();};
        code.split('\\n').forEach(function(l0){
          const l=l0.replace(/^N\\d+\\s*/,'').trim();
          if(/^M0?[01]$/.test(l)){seg++;L.push({stop:seg,z:pos.z});return;}
          const g=/^G([0-3])\\b/.exec(l);if(!g||/SUPA/.test(l))return;
          const w={};l.replace(/([XYZIJ])(\\[[^\\]]*\\]|=?[-+0-9.][-+0-9.*RP]*)/g,function(a,c,e){w[c]=val(e);for(const k in V)if(e.indexOf(k)>=0){dep[k+c]=(dep[k+c]||0)+1;L.push({varVue:k,seg:seg});}return a;});
          const q={x:'X' in w?w.X:pos.x,y:'Y' in w?w.Y:pos.y,z:'Z' in w?w.Z+20:pos.z};
          if(+g[1]>=2){const cx=pos.x+w.I,cy=pos.y+w.J,r=Math.hypot(w.I,w.J);arcErr=Math.max(arcErr,Math.abs(r-Math.hypot(q.x-cx,q.y-cy)));
            let a0=Math.atan2(pos.y-cy,pos.x-cx),sw=Math.atan2(q.y-cy,q.x-cx)-a0;if(g[1]==='2'){while(sw>=-1e-9)sw-=2*Math.PI;}else{while(sw<=1e-9)sw+=2*Math.PI;}
            const n=Math.max(4,Math.ceil(Math.abs(sw)*r/0.5));for(let k=1;k<n;k++)L.push({c:1,x:cx+r*Math.cos(a0+sw*k/n),y:cy+r*Math.sin(a0+sw*k/n),z:pos.z+(q.z-pos.z)*k/n,seg:seg});}
          L.push({c:g[1]==='0'?0:1,x:q.x,y:q.y,z:q.z,seg:seg});pos.x=q.x;pos.y=q.y;pos.z=q.z;
        });
        return {L:L,arcErr:arcErr,dep:dep,stops:L.filter(function(q){return q.stop;})};
      };
      // parcours gardés d'un appel à l'autre (l'écriture du programme les redemande ; pas de cache sans vraie pièce)
      const base=faoOpMoves,garde=new Map();
      faoOpMoves=function(op,job){const k=JSON.stringify(op,function(c,v){return c==='geoDiag'||c==='stale'||c==='garde'?undefined:v;});if(!garde.has(k))garde.set(k,base(op,job));return garde.get(k).map(function(m){return Object.assign({},m);});};
      const cas=[['contour',BOSS,loopB,'center'],['troch',POCHE,loopP,'center'],['rough3d',POCHE,null,null],['pocket',POCHE,loopP,'in']];
      cas.filter(function(K,i){return __cas<0||i===__cas;}).forEach(function(K){
        M=K[1];bodies.length=0;
        if(K[0]==='troch')bodies.push({id:'b1',shape:cu.Shape(),visible:true});
        const dist=K[0]==='contour'?dehors:dedans;
        const op=faoOpDefaults(K[0]);op.id='o_'+K[0];op.on=true;op.toolId='T1';
        op.limit=K[2]?{mode:'chain',loop:K[2],closed:true,nEdges:4,tangent:true,side:K[3],extra:0}:{mode:'rect',x0:18,y0:13,x1:82,y1:47};
        Object.assign(op,{ztop:20,zbot:5,ap:5,radial:0,axial:0});if(K[0]==='contour')Object.assign(op,{nR:2,ae:2});
        faoFinRegle(op,'murs',{on:true,n:1,tot:0.2});faoFinRegle(op,'fond',{on:true,n:1,tot:0.2});
        op.ctrl=true;op.ctrlVar=1;op.ctrlF=true;op.ctrlFVar=2;
        [['T1','siemens630'],['T2','siemens630'],['T1','fagor8065']].forEach(function(o){
          if(faoFin3D(op)){op.finTool=o[0];if(o[0]==='T1')op.finMeme=true;else delete op.finMeme;}else if(o[0]==='T2')op.finTool='T2';else delete op.finTool;
          s.ops=[op];faoSanitiseOps(s);s.ops.forEach(function(q){q.stale=false;faoOpMoves(q,s);});
          const nom=K[0]+' '+o[0]+' '+o[1],R=(o[0]==='T2'?4:6)/2,fag=o[1]==='fagor8065',vM=fag?'P150':'R50',vF=fag?'P151':'R51';
          const post=faoPost(s,o[1]),code=post.code;
          { // V1.36.0, Siemens V1.37.0 : le pupitre simulé comprend ce programme en entier, et la correction du fond tapée à l'arrêt
            const lit=fag?pupLire:pupLireSiemens,s0=lit(code,pupOptions(s)),bas=function(r){return Math.min.apply(null,r.P.filter(function(p){return !p.r;}).map(function(p){return p.z;}));};
            A(!s0.soucis.length&&s0.fin==='M30'&&s0.arrets.length>=2,nom+' : relu par le pupitre, '+s0.arrets.length+' arrêts '+JSON.stringify(s0.soucis.slice(0,3)));
            const s1=lit(code,Object.assign(pupOptions(s),{saisies:{[s0.arrets[0].n]:{[fag?'P151':'R51']:0.1}}}));
            A(!s1.soucis.length&&Math.abs(bas(s0)-bas(s1)-0.1)<1e-6,nom+' : pupitre, '+(fag?'P151':'R51')+' = 0,1 → fond 0,1 plus bas');
          }
          A(!post.warns.length&&(code.match(new RegExp('^(N\\\\d+ )?'+vM+'=0$','mg'))||[]).length===1&&(code.match(new RegExp('^(N\\\\d+ )?'+vF+'=0$','mg'))||[]).length===1,nom+' : deux variables, remises à zéro une fois ('+post.warns.join(' | ')+')');
          const jM=code.indexOf('PAR PAROI)'),jF=code.indexOf('AU FOND)');
          A(jF>0&&jM>jF&&/RESTE 0\\.1 AU FOND/.test(code)&&/RESTE 0\\.1 PAR PAROI/.test(code),nom+' : mesure du fond, puis des parois');
          const essai=function(a,b){
            const V={};V[vM]=a;V[vF]=b;const q=rejoue(code,V);
            // les deux arrêts de mesure sont les deux derniers M1 (avant eux : M1 ébauche / finition) ; hors limite = M0 / M00
            const st=q.L.filter(function(m){return m.stop;});
            const sF=q.L.findIndex(function(m){return m.varVue===vF;}),sM=q.L.findIndex(function(m){return m.varVue===vM;});
            const cuts=q.L.filter(function(m){return m.c===1;}),apM=q.L.slice(sM).filter(function(m){return m.c===1;}),avant=q.L.slice(0,sF).filter(function(m){return m.c===1;});
            const mn=function(L,f){let v=1/0;L.forEach(function(m){v=Math.min(v,f(m));});return v;};
            const zF=mn(cuts,function(m){return m.z;}),dF=mn(cuts,function(m){return m.z<19?dist(m.x,m.y):9;});
            const mur=apM.filter(function(m){return Math.abs(dist(m.x,m.y)-(R-a))<0.004;});
            return {q:q,sF:sF,sM:sM,zF:zF,dF:dF,zAv:mn(avant,function(m){return m.z;}),dAv:mn(avant,function(m){return m.z<19?dist(m.x,m.y):9;}),zMur:mn(mur,function(m){return m.z;}),nMur:mur.length,stops:st.map(function(m){return m.z;}),arc:q.arcErr};
          };
          const e0=essai(0,0),e1=essai(0.05,0.03),e2=essai(-0.04,-0.06);
          const T=function(e){return [e.zF,e.dF,e.zMur,e.nMur,e.arc].map(function(v){return isFinite(v)?+v.toFixed(4):v;}).join(' ');};
          A(Math.abs(e0.zF-5)<0.002&&Math.abs(e0.dF-R)<0.003&&Math.abs(e0.zMur-5)<0.002,nom+' : corrections à 0 = la cote ('+T(e0)+')');
          A(Math.abs(e1.zF-4.97)<0.002&&Math.abs(e1.dF-(R-0.05))<0.004&&Math.abs(e1.zMur-4.97)<0.002,nom+' : +0,05 aux parois, +0,03 au fond ('+T(e1)+')');
          A(Math.abs(e2.zF-5.06)<0.002&&Math.abs(e2.dF-(R+0.04))<0.004&&Math.abs(e2.zMur-5.06)<0.002,nom+' : −0,04 et −0,06, rien ne descend plus bas ni plus près ('+T(e2)+')');
          A(Math.max(e0.arc,e1.arc,e2.arc)<0.004,nom+' : arcs cohérents');
          A(Math.abs(e0.zAv-5.1)<0.002&&e0.dAv>=R+0.2-0.004,nom+' : avant l’arrêt du fond, 0,1 reste au fond et 0,2 aux parois ('+e0.zAv.toFixed(3)+' '+(e0.dAv-R).toFixed(3)+')');
          A(e0.stops.length>=2&&e0.stops.every(function(z){return z>20;}),nom+' : arrêts au-dessus de la pièce ('+e0.stops.join(' ')+')');
          // toute la paroi est parcourue au fond, à la passe de mesure et à la dernière (Poche adaptative : le bord de la
          // limite coupait les deux tiers du dernier tour, V1.35.12)
          if(faoFin3D(op)){const all=faoOpMoves(s.ops[s.ops.length-1],s);[1,2].forEach(function(nn){
            const rr=R+(nn===1?0.1:0),S=[],T=[];
            for(let i=1;i<all.length;i++){const m=all[i],p=all[i-1];if(!m.r&&m.fpp==='m'+nn&&m.z<5.01&&p.z<5.01)S.push([p.x,p.y,m.x,m.y]);}
            for(let x=20+rr;x<=80-rr;x+=0.5)T.push([x,15+rr],[x,45-rr]);for(let y=15+rr;y<=45-rr;y+=0.5)T.push([20+rr,y],[80-rr,y]);
            const tr=T.filter(function(t){return !S.some(function(q){const dx=q[2]-q[0],dy=q[3]-q[1],l=dx*dx+dy*dy,u=l?Math.max(0,Math.min(1,((t[0]-q[0])*dx+(t[1]-q[1])*dy)/l)):0;return Math.hypot(t[0]-q[0]-u*dx,t[1]-q[1]-u*dy)<0.02;});}).length;
            A(T.length>200&&tr===0,nom+' : passe '+nn+' des parois, tout le tour ('+tr+' point(s) oublié(s) sur '+T.length+')');});}
          // pièce touchée par un rapide, quelle que soit la correction ?
          const pire=[e0,e1,e2].some(function(e){return e.q.L.some(function(m){return m.c===0&&m.z<19.9&&(dist(m.x,m.y)<R-0.06||m.z<4.9);});});
          A(!pire,nom+' : aucun rapide dans la pièce');
        });
        if(faoFin3D(op)){ // répétition en miroir : la correction suit la pièce
          const Z=faoOpMoves(s.ops[s.ops.length-1],s),W=faoXfMoves(Z,{a:-1,b:0,c:0,d:1,tx:0,ty:0,e:0,f:0,mir:true}),i=Z.findIndex(function(m){return m.ctk&&Math.abs(m.ctk[0])>0.5;});
          A(i>=0&&Math.abs(W[i].ctk[0]+Z[i].ctk[0])<1e-9&&Math.abs(W[i].ctk[1]-Z[i].ctk[1])<1e-9,K[0]+' : miroir, correction du bon côté');
        }
        // la fiche
        const all=function(root){const out=[];(function w(n){out.push(n);(n.children||[]).forEach(w);})(root);return out;};
        const F=all(faoOpCardElement(s,op,0)),cb=function(re){return F.find(function(n){return n.tagName==='INPUT'&&n.type==='checkbox'&&re.test(n.title||'');});};
        A(cb(/^Contrôle de cote/).checked&&cb(/^Contrôle du fond/).checked&&F.some(function(n){return n.textContent==='Arrêt de mesure';}),K[0]+' : deux cases Mesure et un seul réglage de l’arrêt');
        const b=cb(/^Contrôle du fond/);b.checked=false;b.onchange();faoSanitiseOps(s);
        A(!op.ctrlF&&op.ctrl&&!('ctrlFVar' in op),K[0]+' : décocher la mesure du fond garde celle des parois');
      });
    }catch(err){A(false,'exception '+(err&&err.stack||err));}finally{faoActiveMesh=keepAM;}
    return P.join('\\n');
  })()`,ctx);
  console.log(r);
  const ko=(r.match(/ECHEC/g)||[]).length;
  console.log(ko?'ECHECS : '+ko:'TOUT EST CONFORME');
  process.exit(ko?1:0);
})().catch(e=>{console.log('FATAL',e&&e.stack||e);process.exit(1);});
