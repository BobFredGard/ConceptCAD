// V1.8.40 : contact de la boule (faoScDropper) — le contact d'avant essayé en premier et les bornes
// ne doivent RIEN changer : comparé au bit près à un maximum sur tous les éléments, sans aucun
// raccourci, sur un relief tiré au sort (bosses, parois raides, plats), points proches puis sautés.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
const {ctx}=loadApp();
const out=vm.runInContext(`(function(){
  let g=12345;const al=function(){g=(g*1103515245+12345)&0x7fffffff;return g/0x7fffffff;};
  const KO=[];let n=0,pire=0;
  const brut=function(mesh,x,y,r){ // référence : formules d'origine, tous les éléments
    let h=-1/0;const r2=r*r,V=mesh.v,vu=new Set();
    mesh.t.forEach(function(t){
      const A=V[t[0]],B=V[t[1]],C=V[t[2]];
      [A,B,C].forEach(function(p){const dx=x-p[0],dy=y-p[1],d2=dx*dx+dy*dy;if(d2<=r2)h=Math.max(h,p[2]+Math.sqrt(r2-d2));});
      let fx=(B[1]-A[1])*(C[2]-A[2])-(B[2]-A[2])*(C[1]-A[1]),fy=(B[2]-A[2])*(C[0]-A[0])-(B[0]-A[0])*(C[2]-A[2]),fz=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);
      const l=Math.sqrt(fx*fx+fy*fy+fz*fz);fx/=l;fy/=l;fz/=l;
      if(fz>1e-9){const cx=x-fx*r,cy=y-fy*r;
        const d1=(cx-B[0])*(A[1]-B[1])-(A[0]-B[0])*(cy-B[1]),d2=(cx-C[0])*(B[1]-C[1])-(B[0]-C[0])*(cy-C[1]),d3=(cx-A[0])*(C[1]-A[1])-(C[0]-A[0])*(cy-A[1]);
        if(!((d1<0||d2<0||d3<0)&&(d1>0||d2>0||d3>0)))h=Math.max(h,A[2]-(fx*(cx-A[0])+fy*(cy-A[1]))/fz+fz*r);}
      [[A,B],[B,C],[C,A]].forEach(function(e){const P=e[0],Q=e[1],ex=Q[0]-P[0],ey=Q[1]-P[1],ez=Q[2]-P[2],el=Math.sqrt(ex*ex+ey*ey+ez*ez),ux=ex/el,uy=ey/el,uz=ez/el,bb=ux*ux+uy*uy;
        if(bb<1e-12)return;const ax=x-P[0],ay=y-P[1],az=-P[2],Ax=ay*uz-az*uy,Ay=az*ux-ax*uz,Az=ax*uy-ay*ux,ab=-Ax*uy+Ay*ux,di=ab*ab-bb*(Ax*Ax+Ay*Ay+Az*Az-r2);
        if(di<0)return;const hz=(-ab+Math.sqrt(di))/bb,t=ax*ux+ay*uy+(hz+az)*uz;if(t>=0&&t<=el)h=Math.max(h,hz);});
    });return h;};
  for(let c=0;c<3;c++){
    const N=14,p=1.5,v=[],t=[];
    for(let j=0;j<=N;j++)for(let i=0;i<=N;i++)v.push([i*p+(al()-.5)*.6,j*p+(al()-.5)*.6,c===0?al()*2:(c===1?(i>6?12:0)+al()*.3:(i>4&&i<10?0:Math.sin(i)*3))]);
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){const a=j*(N+1)+i,b=a+1,d=a+N+1,e=d+1;t.push([a,b,e],[a,e,d]);}
    const mesh={v:v,t:t};
    [[6,0],[6,0.3],[3,0]].forEach(function(o){
      const D=faoScDropper(mesh,'ball',o[0],o[0]/2,o[1]);let x=5,y=5;
      for(let q=0;q<700;q++){
        if(q%50===0){x=al()*21;y=al()*21;}else{x+=(al()-.5)*.2;y+=(al()-.5)*.2;}
        const r=o[0]/2,z=D.tip(x,y),ref=brut(mesh,x,y,r+o[1])-r;n++;
        if(z===ref)continue;const e=Math.abs(z-ref);
        // seul écart admis : arête partagée parcourue dans l'autre sens par la référence (arrondi)
        if(!(e<1e-9))KO.push('relief '+c+' D'+o[0]+' L'+o[1]+' point '+q+' : '+z+' / '+ref);else pire=Math.max(pire,e);
      }});
  }
  return n+' points, écart au plus '+pire.toExponential(1)+' mm (sens des arêtes), '+KO.length+' faux'+(KO.length?'\\n  KO '+KO.slice(0,5).join('\\n  KO '):'');
})()`,ctx);
console.log(out);const ok=!/KO/.test(out);console.log(ok?'OK':'ÉCHEC');process.exit(ok?0:1);
