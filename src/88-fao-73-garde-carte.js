/* ============ FAO : contrôle de la pièce sur la CARTE GRAPHIQUE (essai WebGPU, 18/12) ============
   Demande de Fred (18/12) : « Réécris la finition », « Et l'ébauche 3D aussi ? ». Mesure sur
   SIRAP-14-002 : le contrôle de la pièce (src/88-fao-72) prend la moitié du temps de la finition
   à crêtes constantes et de l'ébauche 3D — chaque déplacement y est confronté aux triangles de
   la pièce, indépendamment des autres : un calcul fait pour la carte.
   MÊME RÉSULTAT QUE LE PROCESSEUR — la carte ne décide jamais seule d'un défaut :
     · elle rend, pour chaque tronçon (mêmes tronçons que faoGardeMove : faoGardePts), le plus
       petit jeu « distance au polygone − rayon de la tranche » sur tous les triangles et toutes
       les tranches, en prenant les coupes des triangles 1 µm plus bas (polygones plus grands :
       jeu plus petit, jamais plus grand) ;
     · un déplacement dont tous les tronçons gardent plus de FAO_GARDE_GPU_JEU de jeu est sûr
       (le calcul exact y trouve 0 : l'écart des flottants 32 bits est cent fois plus petit) ;
     · les autres sont refaits par faoGardeMove, en double précision, comme avant.
   Sans carte (Node, ?nogpu, erreur) : faoGardePiece habituel. */
const FAO_GARDE_GPU_JEU=0.005; // mm — jeu au-dessus duquel la carte suffit
const FAO_GARDE_GPU_DZ=0.001;  // mm — coupes des triangles abaissées (polygones agrandis)
const FAO_GPU_WGSL_GARDE=`
struct U { nSeg:u32, off:u32, nS:u32, gnx:u32, gny:u32, wx:u32, p0:u32, p1:u32,
           gx0:f32, gy0:f32, gc:f32, tol:f32, dz:f32, jeu:f32, q0:f32, q1:f32 };
@group(0) @binding(0) var<uniform> u:U;
@group(0) @binding(1) var<storage,read> SG:array<f32>;
@group(0) @binding(2) var<storage,read> TR:array<f32>;
@group(0) @binding(3) var<storage,read> CS:array<u32>;
@group(0) @binding(4) var<storage,read> CT:array<u32>;
@group(0) @binding(5) var<storage,read> SL:array<f32>;
@group(0) @binding(6) var<storage,read_write> OUT:array<f32>;
fn dPS(p:vec2<f32>,a:vec2<f32>,b:vec2<f32>)->f32{
  let d=b-a; let l2=dot(d,d); var t=0.0;
  if(l2>1e-12){ t=clamp(dot(p-a,d)/l2,0.0,1.0); }
  return length(p-a-d*t);
}
fn orient(p:vec2<f32>,q:vec2<f32>,r:vec2<f32>)->f32{ return (q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x); }
fn dSS(a:vec2<f32>,b:vec2<f32>,c:vec2<f32>,d:vec2<f32>)->f32{
  let d1=orient(a,b,c); let d2=orient(a,b,d); let d3=orient(c,d,a); let d4=orient(c,d,b);
  if(((d1>0.0&&d2<0.0)||(d1<0.0&&d2>0.0))&&((d3>0.0&&d4<0.0)||(d3<0.0&&d4>0.0))){ return 0.0; }
  return min(min(dPS(a,c,d),dPS(b,c,d)),min(dPS(c,a,b),dPS(d,a,b)));
}
@compute @workgroup_size(64)
fn main(@builtin(global_invocation_id) gid:vec3<u32>){
  let i=u.off+gid.x+gid.y*u.wx*64u;
  if(i>=u.nSeg){ return; }
  let a=vec2<f32>(SG[i*5u],SG[i*5u+1u]); let b=vec2<f32>(SG[i*5u+2u],SG[i*5u+3u]); let zc=SG[i*5u+4u];
  let Rm=SL[(u.nS-1u)*2u+1u];
  let x0=min(a.x,b.x)-Rm; let x1=max(a.x,b.x)+Rm; let y0=min(a.y,b.y)-Rm; let y1=max(a.y,b.y)+Rm;
  let zLow=zc+SL[0]+u.tol-u.dz;
  var best=1e30;
  let gw=f32(u.gnx)*u.gc; let gh=f32(u.gny)*u.gc;
  if(x1<u.gx0||y1<u.gy0||x0>u.gx0+gw||y0>u.gy0+gh){ OUT[i]=best; return; }
  let ci0=u32(clamp(floor((x0-u.gx0)/u.gc),0.0,f32(u.gnx-1u))); let ci1=u32(clamp(floor((x1-u.gx0)/u.gc),0.0,f32(u.gnx-1u)));
  let cj0=u32(clamp(floor((y0-u.gy0)/u.gc),0.0,f32(u.gny-1u))); let cj1=u32(clamp(floor((y1-u.gy0)/u.gc),0.0,f32(u.gny-1u)));
  for(var cj=cj0;cj<=cj1;cj++){ for(var ci=ci0;ci<=ci1;ci++){
    let cell=cj*u.gnx+ci;
    for(var k=CS[cell];k<CS[cell+1u];k++){
      let t=CT[k]*14u; let zmax=TR[t+9u];
      if(zmax<zLow){ continue; }
      if(TR[t+10u]>x1||TR[t+12u]<x0||TR[t+11u]>y1||TR[t+13u]<y0){ continue; }
      let P0=vec3<f32>(TR[t],TR[t+1u],TR[t+2u]); let P1=vec3<f32>(TR[t+3u],TR[t+4u],TR[t+5u]); let P2=vec3<f32>(TR[t+6u],TR[t+7u],TR[t+8u]);
      for(var s=0u;s<u.nS;s++){
        let r=SL[s*2u+1u]-u.tol; if(r<=0.0){ continue; }
        let zs=zc+SL[s*2u]+u.tol-u.dz; if(zmax<zs){ break; }
        // partie du triangle au-dessus de zs (4 sommets au plus)
        var Q:array<vec2<f32>,4>; var n=0u;
        for(var e=0u;e<3u;e++){
          var p=P0; var q=P1;
          if(e==1u){ p=P1; q=P2; } else if(e==2u){ p=P2; q=P0; }
          let ip=p.z>=zs; let iq=q.z>=zs;
          if(ip){ Q[n]=p.xy; n++; }
          if(ip!=iq){ let tt=(zs-p.z)/(q.z-p.z); Q[n]=p.xy+(q.xy-p.xy)*tt; n++; }
        }
        if(n==0u){ break; }
        var d=1e30;
        if(n==1u){ d=dPS(Q[0],a,b); }
        else{
          var ar=0.0; for(var j=0u;j<n;j++){ let p=Q[j]; let q=Q[(j+1u)%n]; ar+=p.x*q.y-q.x*p.y; }
          var inside=false;
          if(n>=3u&&abs(ar)>1e-8){ var sg=0.0; var ok=true;
            for(var j=0u;j<n;j++){ let cr=orient(Q[j],Q[(j+1u)%n],a); if(abs(cr)<1e-12){ continue; }
              let sgn=select(-1.0,1.0,cr>0.0); if(sg==0.0){ sg=sgn; } else if(sgn!=sg){ ok=false; } }
            inside=ok&&sg!=0.0; }
          if(inside){ d=0.0; }
          else{ for(var j=0u;j<n;j++){ d=min(d,dSS(a,b,Q[j],Q[(j+1u)%n])); } }
        }
        best=min(best,d-r);
        if(best<=u.jeu){ OUT[i]=best; return; } // assez : refait par le processeur
      }
    }
  }}
  OUT[i]=best;
}`;
let faoGardeGpuMemo=null; // WeakMap maillage -> {c, données de la pièce}
function faoGardeGpuPrep(mesh,c){
  if(!faoGardeGpuMemo)faoGardeGpuMemo=new WeakMap();
  let M=faoGardeGpuMemo.get(mesh);if(M&&M.c===c)return M;
  const V=mesh.v,T=mesh.t,n=T.length;
  let x0=1/0,y0=1/0,z0=1/0,x1=-1/0,y1=-1/0,z1=-1/0;
  for(let i=0;i<V.length;i++){const p=V[i];if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0];if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1];if(p[2]<z0)z0=p[2];if(p[2]>z1)z1=p[2];}
  const cx=(x0+x1)/2,cy=(y0+y1)/2,cz=(z0+z1)/2;
  const gx0=x0-cx-c,gy0=y0-cy-c,gnx=Math.max(1,Math.ceil((x1-x0+2*c)/c)),gny=Math.max(1,Math.ceil((y1-y0+2*c)/c));
  const TRf=new Float32Array(n*14),cnt=new Uint32Array(gnx*gny+1);
  const rng=new Int32Array(n*4);
  for(let i=0;i<n;i++){const A=V[T[i][0]],B=V[T[i][1]],C=V[T[i][2]],o=i*14;
    TRf[o]=A[0]-cx;TRf[o+1]=A[1]-cy;TRf[o+2]=A[2]-cz;TRf[o+3]=B[0]-cx;TRf[o+4]=B[1]-cy;TRf[o+5]=B[2]-cz;TRf[o+6]=C[0]-cx;TRf[o+7]=C[1]-cy;TRf[o+8]=C[2]-cz;
    const tx0=Math.min(A[0],B[0],C[0])-cx,tx1=Math.max(A[0],B[0],C[0])-cx,ty0=Math.min(A[1],B[1],C[1])-cy,ty1=Math.max(A[1],B[1],C[1])-cy;
    // boîte et cote haute arrondies vers l'extérieur (jamais un triangle écarté à tort)
    TRf[o+9]=Math.max(A[2],B[2],C[2])-cz+1e-4;TRf[o+10]=tx0-1e-4;TRf[o+11]=ty0-1e-4;TRf[o+12]=tx1+1e-4;TRf[o+13]=ty1+1e-4;
    const i0=Math.max(0,Math.floor((tx0-gx0)/c)),i1=Math.min(gnx-1,Math.floor((tx1-gx0)/c)),j0=Math.max(0,Math.floor((ty0-gy0)/c)),j1=Math.min(gny-1,Math.floor((ty1-gy0)/c));
    rng[i*4]=i0;rng[i*4+1]=i1;rng[i*4+2]=j0;rng[i*4+3]=j1;
    for(let j=j0;j<=j1;j++)for(let k=i0;k<=i1;k++)cnt[j*gnx+k+1]++;}
  for(let k=0;k<gnx*gny;k++)cnt[k+1]+=cnt[k];
  const CT=new Uint32Array(cnt[gnx*gny]),pos=cnt.slice(0,gnx*gny);
  for(let i=0;i<n;i++)for(let j=rng[i*4+2];j<=rng[i*4+3];j++)for(let k=rng[i*4];k<=rng[i*4+1];k++)CT[pos[j*gnx+k]++]=i;
  M={c:c,cx:cx,cy:cy,cz:cz,gx0:gx0,gy0:gy0,gnx:gnx,gny:gny,TR:TRf,CS:cnt,CT:CT,gb:null};
  faoGardeGpuMemo.set(mesh,M);
  return M;
}
/* req = {kind:'garde', mesh, segs:Float64Array (ax,ay,bx,by,zc…), tr:[[h,r]…], tol, c}
   → Float32Array : jeu le plus petit de chaque tronçon (≤ jeu : à refaire au processeur) */
async function faoGpuGardeRun(d,req){
  if(!d.__pGarde)d.__pGarde=d.createComputePipeline({layout:'auto',compute:{module:d.createShaderModule({code:FAO_GPU_WGSL_GARDE}),entryPoint:'main'}});
  const M=faoGardeGpuPrep(req.mesh,req.c),S=req.segs,n=S.length/5;
  if(!n)return new Float32Array(0);
  const U=GPUBufferUsage;
  const mk=function(arr){const b=d.createBuffer({size:Math.max(16,(arr.byteLength+3)&~3),usage:U.STORAGE|U.COPY_DST});d.queue.writeBuffer(b,0,arr);return b;};
  if(!M.gb||M.gb.d!==d)M.gb={d:d,TR:mk(M.TR),CS:mk(M.CS),CT:mk(M.CT)};
  const SG=new Float32Array(n*5);
  for(let k=0;k<n;k++){SG[5*k]=S[5*k]-M.cx;SG[5*k+1]=S[5*k+1]-M.cy;SG[5*k+2]=S[5*k+2]-M.cx;SG[5*k+3]=S[5*k+3]-M.cy;SG[5*k+4]=S[5*k+4]-M.cz;}
  const SLf=new Float32Array(req.tr.length*2);req.tr.forEach(function(t,k){SLf[2*k]=t[0];SLf[2*k+1]=t[1];});
  const bufs=[];
  const bSG=mk(SG),bSL=mk(SLf);bufs.push(bSG,bSL);
  const bOut=d.createBuffer({size:n*4,usage:U.STORAGE|U.COPY_SRC});bufs.push(bOut);
  try{
    // par paquets : un envoi trop long serait coupé par Windows (≈ 2 s)
    const PAQ=1<<16;
    for(let off=0;off<n;off+=PAQ){
      const cnt=Math.min(PAQ,n-off),wg=Math.ceil(cnt/64),wx=Math.min(wg,65535),wy=Math.ceil(wg/wx);
      const ub=new ArrayBuffer(64),uu=new Uint32Array(ub),uf=new Float32Array(ub);
      uu[0]=Math.min(n,off+cnt);uu[1]=off;uu[2]=req.tr.length;uu[3]=M.gnx;uu[4]=M.gny;uu[5]=wx;
      uf[8]=M.gx0;uf[9]=M.gy0;uf[10]=M.c;uf[11]=req.tol;uf[12]=FAO_GARDE_GPU_DZ;uf[13]=FAO_GARDE_GPU_JEU;
      const bU=d.createBuffer({size:64,usage:U.UNIFORM|U.COPY_DST});d.queue.writeBuffer(bU,0,ub);bufs.push(bU);
      const bg=d.createBindGroup({layout:d.__pGarde.getBindGroupLayout(0),entries:[
        {binding:0,resource:{buffer:bU}},{binding:1,resource:{buffer:bSG}},{binding:2,resource:{buffer:M.gb.TR}},
        {binding:3,resource:{buffer:M.gb.CS}},{binding:4,resource:{buffer:M.gb.CT}},{binding:5,resource:{buffer:bSL}},
        {binding:6,resource:{buffer:bOut}}]});
      const enc=d.createCommandEncoder();const ps=enc.beginComputePass();
      ps.setPipeline(d.__pGarde);ps.setBindGroup(0,bg);ps.dispatchWorkgroups(wx,wy);ps.end();
      d.queue.submit([enc.finish()]);
      await d.queue.onSubmittedWorkDone();
    }
    const rb=d.createBuffer({size:n*4,usage:U.MAP_READ|U.COPY_DST});bufs.push(rb);
    const e=d.createCommandEncoder();e.copyBufferToBuffer(bOut,0,rb,0,n*4);d.queue.submit([e.finish()]);
    await rb.mapAsync(GPUMapMode.READ);const out=new Float32Array(rb.getMappedRange().slice(0));rb.unmap();
    return out;
  }finally{ bufs.forEach(function(b){try{b.destroy();}catch(x){}}); }
}
