// V1.7.68 — vue à plat : plan proche avancé (Fred, MERLIN-43-000 : « dès que je me mets à plat dans un plan,
// voilà le rendu » — plaques rayées, pièce du dessous qui passe devant). À 0,3° de champ la caméra recule ~180 fois ;
// le plan proche restait à 0,1 × 180 mm : deux faces à 5 mm l'une de l'autre tombaient sur la même profondeur.
// Le test pose la caméra comme la vue de dessus, puis vérifie avec la vraie matrice de three que deux plaques
// à 5 mm (et à 0,5 mm) ont des profondeurs distinctes dans un tampon 24 bits, à plusieurs reculs (zoom),
// que rien d'affiché n'est coupé, et que la perspective ordinaire garde son réglage.
'use strict';
const vm=require('vm'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..');
const S10=fs.readFileSync(path.join(ROOT,'src','10-scene-3d.js'),'utf8');
const P=[],ATT=[];const p=s=>P.push(String(s)),att=(ok,m)=>{if(!ok)ATT.push(m);};
const cut=(a,b)=>{const i=S10.indexOf(a),j=S10.indexOf(b,i);if(i<0||j<0)throw new Error('introuvable : '+a);return S10.slice(i,j);};
const code=cut('const _vnBox=','\n/* V1.5.16 — TRANSITIONS')+'\n'+cut('function camFovApply(','\n/* V1.5.15');
const c={console,performance};c.window=c;c.self=c;vm.createContext(c);
vm.runInContext(fs.readFileSync(path.join(ROOT,'threejs','three.min.js'),'utf8'),c,{filename:'three.min.js'});
vm.runInContext(`
var viewFov=50,floorMesh=null,mirrorDirty=false,scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,1.6,0.1,5000);
var controls={target:new THREE.Vector3(),update(){}};
var plaque=(z)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(600,300,20),new THREE.MeshBasicMaterial());m.position.z=z-10;scene.add(m);return m;};
plaque(0);plaque(-5);plaque(-60);
floorMesh=new THREE.Mesh(new THREE.PlaneGeometry(1e7,1e7));floorMesh.position.z=-200;scene.add(floorMesh);
`+code,c,{filename:'10-scene-3d (extrait)'});
const r=vm.runInContext(`(()=>{
  const R=[];
  const depth=z=>{const v=new THREE.Vector3(0,0,z).project(camera);return Math.round((v.z*0.5+0.5)*16777215);}; // tampon 24 bits
  const poser=d=>{camera.position.set(0,-d*1e-4,d);camera.up.set(0,1,0);camera.lookAt(0,0,0);camera.updateMatrixWorld();};
  // vue de dessus ordinaire puis à plat (camFovApply garde la taille à l'écran : recul ×k)
  poser(1500);camFovApply(50,false);viewNearFit(scene);
  R.push({cas:'perspective',near:camera.near,far:camera.far});
  camFovApply(0.3,true);camera.position.set(0,-1500*1e-4,1500);
  const k=Math.tan(25*Math.PI/180)/Math.tan(0.15*Math.PI/180);
  for(const d of [1500*k,20000,3000,400]){
    poser(d);
    const n0=camera.near;camFovApply(0.3,false);const avant=camera.near;
    viewNearFit(scene);
    R.push({cas:'plat',d,avant,near:camera.near,far:camera.far,z0:depth(0),z5:depth(-5),z05:depth(-0.5),zAv:(()=>{camera.near=avant;camera.updateProjectionMatrix();const a=[depth(0),depth(-5)];viewNearFit(scene);return a;})()});
  }
  return R;
})()`,c);
r.forEach(x=>p(JSON.stringify(x,(k,v)=>typeof v==='number'?+v.toPrecision(7):v)));
const per=r[0];
att(Math.abs(per.near-0.1)<1e-9&&Math.abs(per.far-5000)<1e-6,'perspective ordinaire : plan proche 0,1 et lointain 5000 inchangés');
r.slice(1).forEach(x=>{
  att(x.near<x.d-0.5,'recul '+Math.round(x.d)+' : la plaque du dessus (z=0) reste devant le plan proche');
  att(x.near>=x.avant-1e-9,'recul '+Math.round(x.d)+' : le plan proche n\'est jamais ramené en deçà du réglage d\'avant');
  att(x.far>x.d+200,'recul '+Math.round(x.d)+' : le sol (z=−200) reste avant le plan lointain');
  att(x.z5-x.z0>=8,'recul '+Math.round(x.d)+' : plaques à 5 mm distinctes ('+(x.z5-x.z0)+' pas de profondeur)');
  att(x.z05-x.z0>=1,'recul '+Math.round(x.d)+' : faces à 0,5 mm distinctes');
});
const loin=r[1];
att(loin.zAv[1]-loin.zAv[0]<=1,'sans la correction, à plat, 5 mm tombaient sur la même profondeur (défaut reproduit)');
if(ATT.length){p('');p('ÉCHECS ('+ATT.length+') :');ATT.forEach(m=>p('  ✗ '+m));console.log(P.join('\n'));process.exit(1);}
p('');p('TOUT EST CONFORME');console.log(P.join('\n'));
