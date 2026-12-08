// V1.7.5 : mesure (Ctrl+clic, Maj+clic, entraxe, axe↔face) d'une face cylindrique : congé ou arrondi
// (portion de cylindre) → son RAYON ; cylindre complet (trou, arbre) → son Ø (90-10 mesCylOuverture,
// mesCylTexte, faceSelect, measurePair, shiftMeasure). Demande de Fred (08/12) : « quand on mesure un
// rayon d'un congé, merci de faire apparaître le rayon et pas le diamètre ! ».
// Banc sans noyau : faces faites de triangles three.js, géométrie exacte donnée à part.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=`
    const ATT=[],OK=[];const att=(ok,msg)=>{(ok?OK:ATT).push(msg);};
    const V=(x,y,z)=>new THREE.Vector3(x,y,z);
    const _clear=clearMeasure;clearMeasure=()=>{measureGroup=null;selGroup=null;_clear();};
    // face cylindrique d'axe Z, centre (cx,cy), rayon r, de a0 à a1 degrés, hauteur 0..h
    const cylMesh=(cx,cy,r,a0,a1,h,n)=>{
      const P=[];
      for(let i=0;i<n;i++){
        const t0=(a0+(a1-a0)*i/n)*Math.PI/180,t1=(a0+(a1-a0)*(i+1)/n)*Math.PI/180;
        const p=(t,z)=>[cx+r*Math.cos(t),cy+r*Math.sin(t),z];
        P.push(...p(t0,0),...p(t1,0),...p(t1,h),...p(t0,0),...p(t1,h),...p(t0,h));
      }
      // three.js du banc factice : maillage décrit à la main (mêmes champs que BufferGeometry)
      return {geometry:{attributes:{position:{array:new Float32Array(P),itemSize:3,count:P.length/3}},index:null,
        userData:{occGroups:[{start:0,count:2*n,f:0}]}},matrixWorld:null};
    };
    const G=(cx,cy,r)=>({kind:'cyl',axis:V(0,0,1),center:V(cx,cy,0),r});
    // 1. quart de cylindre (congé R4,9) → R
    const mq=cylMesh(10,20,4.9,90,180,30,12);
    const oq=mesCylOuverture(mq,0,G(10,20,4.9));
    att(Math.abs(oq-90)<0.5,'1 : congé : ouverture 90° (lue '+oq.toFixed(2)+'°)');
    const tq=mesCylTexte(mq,0,G(10,20,4.9));
    att(tq.partiel&&tq.tag==='R 4.90'&&tq.txt==='CYLINDRE R4.90','2 : congé : « '+tq.txt+' » (R, pas Ø9.80)');
    // 2. arrondi de poche à cheval sur ±180° (couture de l'angle) → R
    const mh=cylMesh(0,0,6,135,225,10,8);
    att(mesCylTexte(mh,0,G(0,0,6)).tag==='R 6.00','3 : arrondi à cheval sur 180° : R 6.00');
    // 3. demi-cylindre → R
    att(mesCylTexte(cylMesh(0,0,3,0,180,5,16),0,G(0,0,3)).partiel,'4 : demi-cylindre : R');
    // 4. trou complet → Ø
    const mt=cylMesh(0,0,5,0,360,8,24);
    const tt=mesCylTexte(mt,0,G(0,0,5));
    att(!tt.partiel&&tt.tag==='Ø 10.00'&&tt.txt==='CYLINDRE Ø10.00','5 : trou complet : « '+tt.txt+' »');
    att(!mesCylTexte(cylMesh(0,0,20,0,360,8,96),0,G(0,0,20)).partiel,'5b : grand trou finement maillé : Ø');
    att(mesCylTexte(cylMesh(0,0,20,0,300,8,96),0,G(0,0,20)).partiel,'5c : portion de 300° : R');
    // 5. sans triangles connus (assemblage, banc) → Ø comme avant
    att(mesCylTexte(null,0,G(0,0,5)).tag==='Ø 10.00','6 : face inconnue : Ø');
    // 6. entraxe congé ↔ trou : R pour le congé, Ø pour le trou
    clearMeasure();
    const A={mesh:mq,faceIndex:0,point:V(5,20,5),geom:G(10,20,4.9)},B={mesh:mt,faceIndex:0,point:V(5,0,4),geom:G(0,0,5)};
    const ok=measurePair(A,B);
    att(ok&&/R1=4\\.90/.test(faceEl.textContent)&&/Ø2=10\\.00/.test(faceEl.textContent),'7 : entraxe : « '+faceEl.textContent.replace(/\\n/g,' · ')+' »');
    // 7. axe du congé ↔ face plane : R
    clearMeasure();
    const F={mesh:null,faceIndex:0,point:V(0,0,0),geom:{kind:'plan',n:V(1,0,0),p:V(0,0,0)}};
    att(measurePair(A,F)&&/R=4\\.90/.test(faceEl.textContent)&&!/Ø/.test(faceEl.textContent),'8 : axe du congé ↔ face : « '+faceEl.textContent.replace(/\\n/g,' · ')+' »');
    // 8. trou fait de deux demi-cylindres (STEP) : Ø ; deux congés voisins de même rayon, axes différents : R
    {
      const h1=cylMesh(0,0,5,0,180,8,12),h2=cylMesh(0,0,5,180,360,8,12);
      const P=Array.from(h1.geometry.attributes.position.array).concat(Array.from(h2.geometry.attributes.position.array));
      const m={geometry:{attributes:{position:{array:new Float32Array(P),itemSize:3,count:P.length/3}},index:null,
        userData:{occGroups:[{start:0,count:24,f:0},{start:24,count:24,f:1},{start:48,count:24,f:2}]}},matrixWorld:null};
      // 3e face : un congé de même rayon mais d'un autre axe (ne doit pas compter)
      const c=cylMesh(30,0,5,0,90,8,12).geometry.attributes.position.array;
      const P3=new Float32Array(P.length+c.length);P3.set(P);P3.set(c,P.length);m.geometry.attributes.position={array:P3,itemSize:3,count:P3.length/3};
      const _ofg=occFaceGeom,_amg=asmMeasGeom;
      const geo=(mm,fi)=>fi<48?G(0,0,5):G(30,0,5);
      occFaceGeom=geo;asmMeasGeom=geo;
      att(!mesCylTexte(m,3,G(0,0,5)).partiel,'9 : trou en deux demi-cylindres : Ø');
      att(mesCylTexte(m,50,G(30,0,5)).partiel,'10 : congé de même rayon, autre axe : R');
      occFaceGeom=_ofg;asmMeasGeom=_amg;
    }
    return {ATT,OK};
  `;
  const o=await vm.runInContext('(async function(){'+R+'})()',ctx);
  console.log('=== V1.7.5 : mesure d’un congé = rayon, d’un trou = Ø ===');
  o.OK.forEach(m=>console.log('  ✓ '+m));
  if(o.ATT.length){o.ATT.forEach(m=>console.log('  ✗ '+m));console.log('\n*** '+o.ATT.length+' PROBLEME(S) ***');process.exit(1);}
  console.log('\n*** TOUT PASSE ***');
  process.exit(0);
})().catch(e=>{console.log('FATAL',String((e&&e.stack)||e).slice(0,1500));process.exit(1);});
