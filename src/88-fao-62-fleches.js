/* ----- V1.38.6 (demande de Fred) : FLÈCHES 3D d'entrée et de sortie sur les parcours -----
   « Je n'arrive pas à faire la différence dans les traits de parcours entre la plongée,
   l'approche rapide et tous les autres […] une flèche 3D vers le bas et en sorties vers le
   haut de la même couleur que leurs traits respectifs. »
   - vers le BAS : approche rapide qui descend (jaune), plongée / rampe / hélice (verte) ;
   - vers le HAUT : remontée rapide (magenta), dégagement en avance (couleur de son trait).
   « Bas » et « haut » suivent l'axe de l'outil (opérations inclinées 3+2 comprises).
   Deux par opération : à la descente du début et à la remontée de la fin (V1.38.8), au milieu du trait. Taille constante à l'écran,
   bornée en mm pour ne pas couvrir la pièce vue de loin. Aperçu, survol de l'arbre et
   simulation (la flèche y suit le bout de trait gardé derrière la fraise).
   Dessin seulement : aucun parcours ni programme n'en dépend. */
const FAO_FLECHE_PX=30;   // longueur à l'écran (px CSS)
const FAO_COL_ENTREE=0x30d158, FAO_COL_COUPE=0x2f80ff;

function faoFlechesPoints(moves){
  // Mouvements -> points, arcs développés (même règle que faoSegSplit).
  const P=[]; let prev=null;
  moves.forEach(function(m){
    if(prev&&m.arc&&!prev.r){
      faoArcSegs(prev,m).forEach(function(q){ P.push({x:q[0],y:q[1],z:q[2],r:m.r,ent:m.ent,g0:m.g0,lk:m.lk,tr:m.tr,stay:m.stay}); });
      // bout exact de l'arc : à un arrondi près, la remontée qui suit ne serait plus « verticale » (couleur du trait)
      const f=P[P.length-1]; f.x=m.x; f.y=m.y; f.z=m.z;
    }else P.push(m);
    prev=m;
  });
  return P;
}
function faoFlechesListe(P,o){
  /* Pur (sans scène). P : points {x,y,z,r,ent,g0,lk,tr,ax?} ; le segment i va de P[i-1] à P[i].
     o : {axe:[x,y,z]|null, clip, sor:couleur des sorties|undefined,
          lens:longueurs cumulées (simulation : une longueur nulle = saut entre opérations)}
     Toutes les descentes et montées, dans l'ordre ; faoFlechesBouts ne garde que les deux bouts.
     -> [{i, j (segments i à j-1), p:[x,y,z], d:[x,y,z] (sens de la flèche), s (1 monte, -1 descend), h (mm montés ou descendus), col, at}] */
  o=o||{};
  const out=[], n=P.length, S=new Array(n), EPS=1e-6;
  for(let i=1;i<n;i++){
    const a=P[i-1], b=P[i], A=b.ax||o.axe||[0,0,1];
    const dx=b.x-a.x, dy=b.y-a.y, dz=b.z-a.z, L=Math.hypot(dx,dy,dz);
    if(o.lens&&L>EPS&&!(o.lens[i]>o.lens[i-1])){ S[i]={k:'saut'}; continue; }
    const dh=dx*A[0]+dy*A[1]+dz*A[2], lat=Math.sqrt(Math.max(0,L*L-dh*dh));
    const droit=lat<1e-5&&Math.abs(dh)>EPS, vz=Math.abs(dx)<1e-9&&Math.abs(dy)<1e-9;
    // couleur : exactement celle du trait (faoSegSplit / faoViewerLineCreate)
    let k, col, s=0;
    if(b.r||b.g0||b.lk){
      k='libre';
      col=(b.r&&vz&&dz>1e-9)?FAO_COL_REMONTEE:((b.r||b.g0)?FAO_COL_RAPIDE:FAO_COL_LIAISON);
      if(Math.abs(dh)>=lat&&Math.abs(dh)>EPS)s=dh>0?1:-1; // rapide franchement montant ou descendant
    }else if(b.ent||(vz&&dz<-1e-9&&!b.tr)){ k='ent'; col=FAO_COL_ENTREE; }
    else if(b.tr||b.stay){ k='lia'; col=FAO_COL_ENTREE; }
    else{ k='cut'; col=FAO_COL_COUPE; if(droit)s=dh>0?1:-1; }
    S[i]={k:k,col:col,s:s,dh:dh,L:L,A:A};
  }
  const libre=function(i){ return i<1||i>=n||S[i].k==='libre'||S[i].k==='saut'; };
  const poser=function(i,j,s,h,col){ // segments i..j-1, sens s
    // à mi-HAUTEUR (pas à mi-longueur : le tour à plat d'une hélice la ferait descendre au fond)
    let r=h/2, q=i; while(q<j-1&&r>S[q].dh*s){ r-=S[q].dh*s; q++; }
    const a=P[q-1], b=P[q], f=S[q].dh*s>0?Math.min(1,Math.max(0,r/(S[q].dh*s))):0, A=S[q].A;
    const p=[a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f,a.z+(b.z-a.z)*f];
    if(o.clip&&S[q].k!=='libre'){ // trait coupé par la zone de l'opération : pas de flèche seule
      let vu=false;
      o.clip(p[0],p[1],p[2],b.x,b.y,b.z,function(){ vu=true; });
      if(!vu)return;
    }
    out.push({i:i,j:j,p:p,d:[A[0]*s,A[1]*s,A[2]*s],s:s,h:h,col:col,at:o.lens?o.lens[q-1]+f*(o.lens[q]-o.lens[q-1]):0});
  };
  for(let i=1;i<n;){
    const T=S[i];
    let j=i+1;
    if(T.k==='ent'){ // plongée, rampe, hélice : la suite entière compte pour une entrée (ou une sortie)
      let h=T.dh;
      while(j<n&&S[j].k==='ent'){ h+=S[j].dh; j++; }
      if(Math.abs(h)>=0.05){
        let q=j; while(q<n&&S[q].k==='cut'&&S[q].s>0)q++;
        const sortie=i>1&&S[i-1].k==='cut'&&(q>=n||S[q].k!=='cut');
        poser(i,j,h>0?1:-1,Math.abs(h),sortie&&o.sor!==undefined?o.sor:T.col);
      }
    }else if(T.s&&(T.k==='libre'||(T.k==='cut'&&T.s>0))){
      let h=T.dh;
      while(j<n&&S[j].k===T.k&&S[j].s===T.s&&S[j].col===T.col){ h+=S[j].dh; j++; }
      // montée en avance : un dégagement seulement si un rapide suit (sinon c'est une passe)
      if(Math.abs(h)>=0.05&&(T.k==='libre'||libre(j)))poser(i,j,T.s,Math.abs(h),T.col);
    }
    i=j;
  }
  out.segs=S;
  return out;
}
function faoFlechesMax(P){
  // Longueur maximale d'une flèche (mm) : 4 % de l'encombrement du parcours, entre 3 et 25 mm.
  let x0=1/0,y0=1/0,z0=1/0,x1=-1/0,y1=-1/0,z1=-1/0;
  P.forEach(function(p){
    if(p.x<x0)x0=p.x; if(p.x>x1)x1=p.x; if(p.y<y0)y0=p.y; if(p.y>y1)y1=p.y; if(p.z<z0)z0=p.z; if(p.z>z1)z1=p.z;
  });
  return isFinite(x0)?Math.max(3,Math.min(25,Math.hypot(x1-x0,y1-y0,z1-z0)*0.04)):8;
}
function faoFlechesBouts(F,opDe){
  /* V1.38.8 (Fred : « juste une flèche quand l'outil descend au début de l'opération et quand il
     quitte l'opération, pas entre ») : par opération, la première descente d'avant la coupe et la
     dernière montée d'après. opDe(i) : opération du point i (simulation, tout le posage à la suite). */
  const S=F.segs, n=S.length, out=[]; let k=0;
  for(let a=1;a<n;){
    let b=a+1; // segments a..b-1 : une exécution d'une opération
    while(b<n&&S[b].k!=='saut'&&(!opDe||opDe(b)===opDe(a)))b++;
    let c0=b, c1=a-1;
    for(let i=a;i<b;i++)if(S[i].k==='cut'){ if(c0===b)c0=i; c1=i; }
    let bas=null, haut=null;
    for(;k<F.length&&F[k].i<b;k++){
      const f=F[k];
      if(f.s<0){ if(!bas&&f.i<=c0)bas=f; haut=null; }       // redescend : ce n'était pas la sortie
      else haut=f.j>c1?f:null;
    }
    if(bas)out.push(bas);
    if(haut)out.push(haut);
    a=b;
  }
  return out;
}
function faoFlecheForme(){
  // Flèche unité le long de +Z, de -0,5 à 0,5 : tige puis pointe -> {pos, nrm} (triangles).
  const pos=[], nrm=[], N=12, R=0.25, r=0.075, zc=0;
  const tri=function(a,b,c,na,nb,nc){ pos.push.apply(pos,a.concat(b,c)); nrm.push.apply(nrm,na.concat(nb,nc)); };
  for(let i=0;i<N;i++){
    const t0=i/N*2*Math.PI, t1=(i+1)/N*2*Math.PI, tm=(t0+t1)/2;
    const c0=Math.cos(t0),s0=Math.sin(t0),c1=Math.cos(t1),s1=Math.sin(t1),B=[0,0,-1];
    const cn=function(t){ const l=Math.hypot(0.5,R); return [Math.cos(t)*0.5/l,Math.sin(t)*0.5/l,R/l]; };
    tri([R*c0,R*s0,zc],[R*c1,R*s1,zc],[0,0,0.5],cn(t0),cn(t1),cn(tm));  // pointe
    tri([0,0,zc],[R*c1,R*s1,zc],[R*c0,R*s0,zc],B,B,B);                  // dessous de la pointe
    tri([r*c0,r*s0,-0.5],[r*c1,r*s1,-0.5],[r*c1,r*s1,zc],[c0,s0,0],[c1,s1,0],[c1,s1,0]); // tige
    tri([r*c0,r*s0,-0.5],[r*c1,r*s1,zc],[r*c0,r*s0,zc],[c0,s0,0],[c1,s1,0],[c0,s0,0]);
    tri([0,0,-0.5],[r*c1,r*s1,-0.5],[r*c0,r*s0,-0.5],B,B,B);            // bout de la tige
  }
  return {pos:pos,nrm:nrm};
}
function faoFlechesMesh(F,col,maxi,alpha){
  // Toutes les flèches d'une couleur en un seul objet (une forme, répétée par la carte graphique).
  const n=F.length, U=faoFlecheForme();
  const g=new THREE.InstancedBufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(U.pos),3));
  g.setAttribute('normal',new THREE.BufferAttribute(new Float32Array(U.nrm),3));
  const c=new Float32Array(n*3), d=new Float32Array(n*3), k=new Float32Array(n*3), box=new THREE.Box3();
  F.forEach(function(f,i){
    c.set(f.p,i*3); d.set(f.d,i*3);
    k[i*3]=Math.min(maxi,Math.max(f.h,maxi*0.45)); k[i*3+1]=f.at; k[i*3+2]=f.h*f.s; // petite plongée : petite flèche
    box.expandByPoint(new THREE.Vector3(f.p[0],f.p[1],f.p[2]));
  });
  g.setAttribute('ctr',new THREE.InstancedBufferAttribute(c,3));
  g.setAttribute('dir',new THREE.InstancedBufferAttribute(d,3));
  g.setAttribute('kat',new THREE.InstancedBufferAttribute(k,3));
  g.instanceCount=n;
  g.boundingBox=box; g.boundingSphere=box.getBoundingSphere(new THREE.Sphere()); // la forme unité, elle, est à l'origine
  const res=new THREE.Vector2(1000,1000), fondu=alpha!==undefined&&alpha<1;
  const mat=new THREE.ShaderMaterial({
    uniforms:{col:{value:new THREE.Color(col)},op:{value:fondu?alpha:1},px:{value:FAO_FLECHE_PX},res:{value:res},
      lo:{value:-1e30},hi:{value:1e30}}, // simulation : longueurs de parcours entre lesquelles la flèche se voit
    vertexShader:[
      'attribute vec3 ctr; attribute vec3 dir; attribute vec3 kat;',
      'uniform vec2 res; uniform float px; uniform float lo; uniform float hi; varying float vL;',
      'void main(){',
      '  vec4 c=modelViewMatrix*vec4(ctr,1.0); vec4 q=projectionMatrix*c;',
      '  float mm=2.0*abs(q.w)/(projectionMatrix[1][1]*res.y);', // mm par pixel à cette distance
      '  float s=min(kat.x,px*mm);',
      '  vec3 w=normalize(dir);',
      '  vec3 o=ctr+w*sign(kat.z)*max(0.0,(s-abs(kat.z))*0.5);', // plus longue que son trait : elle dépasse en haut, jamais dans la matière
      '  vec3 u=normalize(cross(abs(w.x)>0.8?vec3(0.0,1.0,0.0):vec3(1.0,0.0,0.0),w)); vec3 v=cross(w,u);',
      '  mat3 M=mat3(u,v,w);',
      '  vec3 nv=normalize(mat3(modelViewMatrix)*(M*normal));',
      '  vL=0.62+0.38*max(0.0,dot(nv,normalize(vec3(0.35,0.55,0.75))));',
      '  gl_Position=projectionMatrix*modelViewMatrix*vec4(o+M*(position*s),1.0);',
      '  if(kat.y<lo||kat.y>hi)gl_Position=vec4(2.0,2.0,2.0,1.0);', // hors du bout de trait affiché
      '}'].join(String.fromCharCode(10)),
    fragmentShader:'uniform vec3 col; uniform float op; varying float vL; void main(){ gl_FragColor=vec4(col*vL,op); }',
    transparent:fondu,depthWrite:!fondu,side:THREE.DoubleSide
  });
  const m=new THREE.Mesh(g,mat);
  m.name='faoFleches'; m.frustumCulled=false; m.raycast=function(){};
  m.onBeforeRender=function(rd){ try{ rd.getDrawingBufferSize(res); res.divideScalar(rd.getPixelRatio()||1); }catch(e){} };
  return m;
}
function faoFlechesAjoute(group,F,maxi,alphaDe){
  // Un objet par couleur. alphaDe(col) : opacité, ou null pour ne pas dessiner cette couleur.
  const par=new Map(), objs=[];
  F.forEach(function(f){ if(!par.has(f.col))par.set(f.col,[]); par.get(f.col).push(f); });
  par.forEach(function(L,col){
    const a=alphaDe?alphaDe(col):undefined;
    if(a===null)return;
    try{ const m=faoFlechesMesh(L,col,maxi,a); group.add(m); objs.push(m); }catch(e){}
  });
  return objs;
}
function faoFlechesOp(op,job,moves,clip,sor){
  // Flèches d'une opération (aperçu, survol) -> {F, maxi}
  const P=faoFlechesPoints(moves), maxi=faoFlechesMax(P);
  let axe=null; try{ const fr=faoOpFrame(job,op); axe=fr?fr.rel.Z.slice():null; }catch(e){}
  return {F:faoFlechesBouts(faoFlechesListe(P,{axe:axe,clip:clip,sor:sor})),maxi:maxi};
}
function faoPrevFleches(group,op,job,moves,clip){
  // Aperçu : le bouton « Rapides » estompe ou masque aussi les flèches des rapides.
  try{
    const R=faoFlechesOp(op,job,moves,clip);
    return faoFlechesAjoute(group,R.F,R.maxi,function(col){
      if(col!==FAO_COL_RAPIDE&&col!==FAO_COL_REMONTEE)return undefined;
      return faoViewerRap==='masque'?null:(faoViewerRap==='fondu'?0.08:undefined);
    });
  }catch(e){ return []; }
}
function faoViewerFlechesCreate(vw){
  // Simulation : toutes les flèches du posage, montrées au fur et à mesure (faoViewerFlechesSuit).
  try{
    const F=faoFlechesBouts(faoFlechesListe(vw.pts,{lens:vw.lens}),function(i){ return vw.po&&vw.po[i]; });
    if(!F.length)return null;
    const g=new THREE.Group(); g.name='faoViewerFleches';
    faoFlechesAjoute(g,F,faoFlechesMax(vw.pts));
    return g;
  }catch(e){ return null; }
}
function faoViewerFlechesSuit(vw,from,p){
  // Même fenêtre que le trait : du point `from` à la position p de la fraise.
  const g=vw&&vw.fleches; if(!g||!vw.lens||!vw.lens.length)return;
  const n=vw.lens.length, a=vw.lens[p.i], b=vw.lens[Math.min(n-1,p.i+1)], hi=a+(b-a)*(p.f||0), lo=vw.lens[from]||0;
  g.children.forEach(function(m){ const u=m.material&&m.material.uniforms; if(u&&u.lo){ u.lo.value=lo; u.hi.value=hi; } });
}
function faoViewerLineNet(mat){
  // Trait de la simulation : chaque segment d'UNE seule couleur, celle de sa destination. Avant,
  // la couleur était fondue d'un point au suivant : une plongée après un rapide virait du jaune au vert.
  mat.onBeforeCompile=function(sh){
    ['vertex','fragment'].forEach(function(k){
      const c=THREE.ShaderChunk['color_pars_'+k];
      sh[k+'Shader']=sh[k+'Shader'].replace('#include <color_pars_'+k+'>',c.replace(/varying /g,'flat varying '));
    });
  };
  return mat;
}
