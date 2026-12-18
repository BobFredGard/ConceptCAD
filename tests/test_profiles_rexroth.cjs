// V1.9.0 : profilés aluminium Rexroth (48-composants-profiles.js), onglet « Profilés Rexroth » des
// composants normalisés. Modèle : chaque profilé du catalogue a un contour fermé, sans croisement,
// tenant dans sa section, des rainures au bon nombre ; références et masses relues du catalogue
// MGE 15.0. Puis noyau OCCT réel : chaque profilé est rejoué, volume = aire de la section × L.
const vm=require('vm');
const {loadApp}=require('./appvm.cjs');
(async()=>{
  const real=await require('./noyau.cjs').charger();
  const {ctx,sandbox}=loadApp();
  sandbox.__realOcct=real;
  vm.runInContext('occt=__realOcct;occtReady=true;window.alert=function(){};confirm=function(){return true;};',ctx);
  const R=String.raw`
    const out={fails:[],log:[]};const A=(c,m)=>{if(!c)out.fails.push(m);else out.log.push(m);};
    const area=P=>{let s=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];s+=a[0]*b[1]-b[0]*a[1];}return s/2;};
    const cross=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
      return o(a,b,c)*o(a,b,d)<-1e-9&&o(c,d,a)*o(c,d,b)<-1e-9;};
    const secArea=o=>{const P=stdPolyPts(prfOutline(o)),rb=PRF_SERIES[o.s].b/2;return area(P)-prfBores(o).length*Math.PI*rb*rb;};
    // ── 1. modèle : tous les profilés ──
    const bad=[];
    PRF_REXROTH.forEach(r=>{
      const sp=stdSpec('prof',{serie:r[1].replace(/H$/,''),prof:r[0],len:'500'}),o=sp.ops[0],P=stdPolyPts(prfOutline(o)),why=[];
      if(sp.st.prof!==r[0])why.push('choix perdu ('+sp.st.prof+')');
      if(!(area(P)>0))why.push('contour à l envers');
      if(P.some(p=>Math.abs(p[0])>o.W/2+1e-6||Math.abs(p[1])>o.H/2+1e-6))why.push('hors section');
      for(let i=0;i<P.length&&why.length<2;i++)for(let j=i+2;j<P.length;j++){
        if(i===0&&j===P.length-1)continue;
        if(cross(P[i],P[(i+1)%P.length],P[j],P[(j+1)%P.length])){why.push('contour croisé');break;}
      }
      const S=PRF_SERIES[o.s],open=PRF_OPEN[o.v],nSlots=open.reduce((n,i)=>n+(i%2?o.H:o.W)/S.R,0);
      const lips=P.filter(p=>Math.abs(Math.abs(p[0])-o.W/2)>1e-6&&Math.abs(Math.abs(p[1])-o.H/2)>1e-6).filter(p=>Math.abs(Math.abs(p[1])-(o.H/2-S.t))<1e-6||Math.abs(Math.abs(p[0])-(o.W/2-S.t))<1e-6).length;
      if(lips!==4*nSlots)why.push(lips/4+' rainures au lieu de '+nSlots);
      const a=secArea(o)/100,rc=r[5]/2.7*10; // cm² : section simplifiée (pleine) ≥ section réelle
      if(!(a>=rc*0.95))why.push('section '+a.toFixed(1)+' cm² < catalogue '+rc.toFixed(1));
      if(!/^3842\d{6}$/.test(r[4]))why.push('référence '+r[4]);
      if(why.length)bad.push(r[0]+' : '+why.join(', '));
    });
    A(!bad.length,'1 : '+PRF_REXROTH.length+' profilés : contour fermé, sans croisement, rainures au bon nombre'+(bad.length?' — '+bad.slice(0,6).join(' ; '):''));
    const s45=stdSpec('prof',{serie:'10-45',prof:'45x45L',len:'750'});
    A(s45.name==='Profilé 45x45L × 750'&&/3 842 992 425 \/ 750/.test(s45.desig)&&/1,6 kg\/m → 1,2 kg/.test(s45.info),'2 : désignation et référence de commande (« 3 842 992 425 / 750 »), masse catalogue');
    A(stdNormState('prof',{serie:'6-20'}).prof==='20x20'&&stdNormState('prof',{serie:'10-60',prof:'45x45L'}).prof==='60x60L','3 : profilé par défaut de la trame ; un profilé d une autre trame est remplacé');
    A(stdSpec('prof',{serie:'6-20',prof:'20x20',len:'3500'}).checks.some(c=>c.lvl==='warn')&&!s45.checks.length,'4 : plus long que le profilé du catalogue : prévenu');
    const n1=prfOutline({s:'10-40',W:40,H:40,v:'1N'}),n4=prfOutline({s:'10-40',W:40,H:40,v:''});
    A(n4.length-n1.length===30,'5 : 1N : trois faces fermées (30 sommets de moins)');
    const st=stdStateOf(stdDoc(s45).std);
    A(st&&st.cat==='prof'&&st.st.prof==='45x45L'&&st.st.len==='750','6 : « Modifier… » retrouve les réglages');
    // ── 2. noyau réel : chaque profilé rejoué ──
    const vb=[];
    docResetEmpty();asm=null;asmEnsure();
    const root=asm.root,vols=()=>{const FR=occFinalShape(null);const v=FR.perBody.map(b=>occCoqueVolume(b.shape));occCleanup(FR,null);return v;};
    for(const r of PRF_REXROTH){
      const sp=stdSpec('prof',{serie:r[1].replace(/H$/,''),prof:r[0],len:'100'});
      const o=(stdAddOcc(sp,root)||{}).occ;if(!o){vb.push(r[0]+' : insertion refusée');continue;}
      asmActivate(o.comp);
      let v=[];try{v=vols();}catch(e){vb.push(r[0]+' : '+e.message);}
      asmActivate(root);
      const exp=secArea(sp.ops[0])*100;
      if(v.length!==1||Math.abs(v[0]-exp)/exp>0.002)vb.push(r[0]+' : volume '+v.map(x=>x.toFixed(0)).join('+')+' ≠ '+exp.toFixed(0));
    }
    A(!vb.length,'7 : noyau : les '+PRF_REXROTH.length+' profilés rejoués, volume = section × L'+(vb.length?' — '+vb.slice(0,5).join(' ; '):''));
    return out;
  `;
  const o=await vm.runInContext('(async()=>{'+R+'})()',ctx);
  console.log('=== V1.9.0 : profilés Rexroth ===');
  (o.log||[]).forEach(m=>console.log('  ✓ '+m));
  if(o.fails&&o.fails.length){o.fails.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.fails.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1200));process.exit(1);});
