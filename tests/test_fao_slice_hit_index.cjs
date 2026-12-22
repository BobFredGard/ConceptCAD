// FAO — index de faoSliceHit (Fred, 22/12 : « dans Fusion l'ébauche 3D est faite sur 24 cœurs, comment font-ils ? »).
// La hauteur de matière sous un rapide pose la même question (« le disque touche-t-il la section ? ») des centaines
// de milliers de fois à la même section ; chaque réponse relisait tous ses segments. L'index ne doit RIEN changer :
//  1. sections fermées tirées au hasard (cercles bosselés, îlots, rectangles) : même réponse que la lecture complète
//     (faoSliceHit0), points dedans, dehors, sur les bords, loin de la section, rayons 0 à très grands ;
//  2. section défectueuse (bords qui se rejoignent à 1e-7 près, segments nuls, horizontaux) : même réponse ;
//  3. l'index n'est bâti qu'après quelques questions au même tableau, et refait si le tableau grandit ;
//  4. petite section, valeurs non finies : lecture complète, même réponse ;
//  5. l'index répond bien plus vite sur une grande section (garde-fou large : 5 fois) ;
//  6. V1.35.15 — faoScanIntervals (intervalles de matière d'une ligne) : mêmes intervalles, au nombre près, que
//     la lecture complète (faoScanIntervals0), lignes quelconques, sur un sommet, hors de la section, non finies.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
const r=vm.runInContext(`(function(){
  const ATT=[];const att=(ok,m)=>{if(!ok&&ATT.length<12)ATT.push(m);};
  let g=12345;const rnd=function(){g=(g*1103515245+12345)&0x7fffffff;return g/0x7fffffff;};
  const boucle=function(cx,cy,R,n,bosse){const P=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2,rr=R*(1+bosse*Math.sin(5*a)+bosse*0.5*Math.cos(11*a));P.push([cx+rr*Math.cos(a),cy+rr*Math.sin(a)]);}return P;};
  const segsDe=function(L){const S=[];L.forEach(function(P){for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];S.push([a[0],a[1],b[0],b[1]]);}});return S;};
  const comparer=function(segs,nom,nb,x0,x1,y0,y1){
    let ecarts=0,oui=0;
    for(let k=0;k<nb;k++){
      let x=x0+(x1-x0)*rnd(),y=y0+(y1-y0)*rnd();
      // un point sur quatre : pile sur un sommet ou à un rien d'un bord
      if(k%4===0){const s=segs[Math.floor(rnd()*segs.length)];x=s[0]+(k%8?0:1e-7*(rnd()-0.5));y=s[1]+(k%16?0:1e-7*(rnd()-0.5));}
      const cl=[0,0.01,0.5,3,9,40,5000][k%7];
      const a=faoSliceHit(segs,x,y,cl),b=faoSliceHit0(segs,x,y,cl);
      if(a!==b){ecarts++;if(ecarts<3)att(false,nom+' : écart en ('+x+', '+y+') rayon '+cl+' : index '+a+', lecture complète '+b);}
      if(b)oui++;
    }
    att(oui>nb*0.05&&oui<nb*0.95,nom+' : essai sans intérêt ('+oui+' oui sur '+nb+')');
    return ecarts;
  };
  // 1. sections fermées
  for(let essai=0;essai<6;essai++){
    const L=[boucle(0,0,80+20*rnd(),400+Math.floor(900*rnd()),0.08)];
    for(let k=0;k<5;k++)L.push(boucle(-40+80*rnd(),-40+80*rnd(),3+6*rnd(),60,0.05));
    L.push([[100,-20],[160,-20],[160,20],[100,20]]);
    const segs=segsDe(L);
    comparer(segs,'1 : section '+essai+' ('+segs.length+' segments)',4000,-130,190,-130,130);
  }
  // 2. section défectueuse
  {
    const e1=5+0.5e-7,e2=5+1.5e-7;
    const segs=[[0,0,10,0],[10,0,10,e1],[10,e2,10,10],[10,10,0,10],[0,10,0,e2],[0,e1,0,0]];
    for(let k=0;k<80;k++){const x=20+k,y=3+0.1*k;segs.push([x,y,x,y]);segs.push([x,y,x+0.5,y]);segs.push([x,y,x+0.5,y+0.4]);segs.push([x+0.5,y+0.4,x,y]);}
    for(let k=0;k<8;k++)faoSliceHit(segs,5,5,0.1);
    for(const y of [5,e1,e2,5+1e-7,5-1e-7,0,10,2.5]){
      for(const x of [5,-3,13,0,10,1e-7,10-1e-7,20.25,60.1]){
        for(const cl of [0,0.1,2]){
          const a=faoSliceHit(segs,x,y,cl),b=faoSliceHit0(segs,x,y,cl);
          att(a===b,'2 : section défectueuse ('+x+', '+y+') rayon '+cl+' : index '+a+', lecture complète '+b);
        }
      }
    }
    att(faoSliceHit(segs,5,5,0.1)===true&&faoSliceHit(segs,-3,5,0.1)===false&&faoSliceHit(segs,13,5,0.1)===false,'2 : dedans / dehors à y = 5');
  }
  // 3. index bâti après quelques questions, refait si le tableau grandit
  {
    const segs=segsDe([boucle(0,0,50,300,0)]);
    faoSliceHit(segs,0,0,1);
    att(typeof faoSliceHitCache.get(segs)==='number','3 : index bâti dès la première question');
    for(let k=0;k<10;k++)faoSliceHit(segs,k,0,1);
    const I=faoSliceHitCache.get(segs);
    att(I&&typeof I==='object'&&I.N===segs.length,'3 : index absent après 11 questions');
    att(faoSliceHit(segs,200,0,1)===false,'3 : point loin dehors');
    segsDe([[[190,-10],[210,-10],[210,10],[190,10]]]).forEach(function(s){segs.push(s);});
    att(faoSliceHit(segs,200,0,1)===true,'3 : tableau agrandi, ancien index encore servi');
    for(let k=0;k<10;k++)faoSliceHit(segs,200,0,1);
    att(faoSliceHit(segs,200,0,1)===true&&faoSliceHitCache.get(segs).N===segs.length,'3 : index non refait après agrandissement');
  }
  // 4. petite section, valeurs non finies
  {
    const petit=[[0,0,10,0],[10,0,10,10],[10,10,0,10],[0,10,0,0]];
    for(let k=0;k<10;k++)att(faoSliceHit(petit,5,5,0)===true&&faoSliceHit(petit,15,5,0)===false&&faoSliceHit(petit,10.5,5,1)===true,'4 : petite section');
    att(faoSliceHitCache.get(petit)===undefined,'4 : index bâti pour 4 segments');
    const segs=segsDe([boucle(0,0,50,300,0)]);
    for(let k=0;k<10;k++)faoSliceHit(segs,k,0,1);
    for(const q of [[NaN,0,1],[0,NaN,1],[0,0,NaN],[0,0,1/0],[1/0,0,1],[0,0,-1]])
      att(faoSliceHit(segs,q[0],q[1],q[2])===faoSliceHit0(segs,q[0],q[1],q[2]),'4 : valeurs '+q.join(' / '));
    const mauvais=segsDe([boucle(0,0,50,300,0)]);mauvais[7]=[NaN,0,1,1];
    for(let k=0;k<10;k++)att(faoSliceHit(mauvais,k,0,1)===faoSliceHit0(mauvais,k,0,1),'4 : segment non fini');
  }
  // 5. vitesse sur une grande section
  let gain=0;
  {
    const L=[boucle(0,0,150,12000,0.05)];for(let k=0;k<40;k++)L.push(boucle(-90+180*rnd(),-90+180*rnd(),4,200,0.05));
    const segs=segsDe(L);
    const Q=[];for(let k=0;k<3000;k++)Q.push([-170+340*rnd(),-170+340*rnd()]);
    for(let k=0;k<10;k++)faoSliceHit(segs,0,0,9);
    let t=Date.now(),a=0,b=0;
    for(let k=0;k<Q.length;k++)if(faoSliceHit0(segs,Q[k][0],Q[k][1],9))a++;
    const t0=Date.now()-t;t=Date.now();
    for(let tour=0;tour<20;tour++){b=0;for(let k=0;k<Q.length;k++)if(faoSliceHit(segs,Q[k][0],Q[k][1],9))b++;}
    const t1=(Date.now()-t)/20;
    gain=t0/Math.max(t1,0.01);
    att(a===b,'5 : '+a+' oui en lecture complète, '+b+' avec l’index');
    att(gain>5,'5 : index seulement '+gain.toFixed(1)+' fois plus rapide ('+t0+' ms contre '+t1.toFixed(1)+' ms)');
  }
  // 6. intervalles d'une ligne de balayage
  let gainI=0;
  {
    const memes=function(segs,nom,ys){
      let n=0;
      ys.forEach(function(y){
        const a=JSON.stringify(faoScanIntervals(segs,y)),b=JSON.stringify(faoScanIntervals0(segs,y));
        if(b!=='[]')n++;
        att(a===b,nom+' : ligne y = '+y+' : index '+a.slice(0,80)+', lecture complète '+b.slice(0,80));
      });
      return n;
    };
    for(let essai=0;essai<4;essai++){
      const L=[boucle(0,0,80+20*rnd(),400+Math.floor(900*rnd()),0.08)];
      for(let k=0;k<5;k++)L.push(boucle(-40+80*rnd(),-40+80*rnd(),3+6*rnd(),60,0.05));
      L.push([[100,-20],[160,-20],[160,20],[100,20]]);
      const segs=segsDe(L),ys=[];
      for(let k=0;k<600;k++)ys.push(-130+260*rnd());
      for(let k=0;k<200;k++){const s=segs[Math.floor(rnd()*segs.length)];ys.push(s[1]);ys.push(s[1]+1e-7*(rnd()-0.5));}
      ys.push(-20,20,-500,500,0);
      const n=memes(segs,'6 : section '+essai,ys);
      att(n>300,'6 : essai sans intérêt ('+n+' lignes avec matière)');
      att(typeof faoSliceHitCache.get(segs)==='object','6 : index absent après '+ys.length+' lignes');
    }
    const e1=5+0.5e-7,e2=5+1.5e-7;
    const segs=[[0,0,10,0],[10,0,10,e1],[10,e2,10,10],[10,10,0,10],[0,10,0,e2],[0,e1,0,0]];
    for(let k=0;k<80;k++){const x=20+k,y=3+0.1*k;segs.push([x,y,x,y]);segs.push([x,y,x+0.5,y]);segs.push([x,y,x+0.5,y+0.4]);segs.push([x+0.5,y+0.4,x,y]);}
    memes(segs,'6 : section défectueuse',[5,e1,e2,5+1e-7,5-1e-7,0,10,2.5,3,3.1,3.4,7.05,11.3,-1,NaN,1/0,-1/0]);
    const I=faoScanIntervals(segs,5);
    att(I.length===1&&Math.abs(I[0][0])<1e-6&&Math.abs(I[0][1]-10)<1e-6,'6 : intervalles à y = 5 : '+JSON.stringify(I));
    const G=segsDe([boucle(0,0,150,12000,0.05)]),Q=[];for(let k=0;k<1500;k++)Q.push(-160+320*rnd());
    for(let k=0;k<10;k++)faoScanIntervals(G,0);
    let t=Date.now();for(let k=0;k<Q.length;k++)faoScanIntervals0(G,Q[k]);
    const t0=Date.now()-t;t=Date.now();
    for(let tour=0;tour<20;tour++)for(let k=0;k<Q.length;k++)faoScanIntervals(G,Q[k]);
    const t1=(Date.now()-t)/20;gainI=t0/Math.max(t1,0.01);
    att(gainI>5,'6 : index seulement '+gainI.toFixed(1)+' fois plus rapide ('+t0+' ms contre '+t1.toFixed(1)+' ms)');
  }
  return {ATT:ATT,gain:gain,gainI:gainI};
})()`,ctx);
if(r.ATT.length){console.log('KO :\n - '+r.ATT.join('\n - '));process.exit(1);}
console.log('OK index de faoSliceHit et de faoScanIntervals (mêmes réponses que la lecture complète ; '+Math.round(r.gain)+' et '+Math.round(r.gainI)+' fois plus rapide sur une grande section)');
