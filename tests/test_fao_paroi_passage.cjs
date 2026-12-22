// FAO 3D — V1.33.0 : Trochoïdal « paroi finie au passage » (op.paroiPassage, Fred 21/12 :
// « Dans Fusion, la 1ère passe, la plus profonde, celle qui débourre la matière, vient finir la
// paroi directement, elle ne fait pas le tour complet avant de remonter d'un pas »).
// Chaque demi-anneau qui touche une paroi la longe aussitôt, à la surépaisseur Parois ; plus de
// tour complet à la fin du niveau. Contrôles sur la poche de test_fao_escargot (60×40, Ø10) :
//  1. sans la case : parcours identique au Trochoïdal habituel ;
//  2. jamais plus près des parois que la surépaisseur (aucune entaille) ;
//  3. même matière enlevée que le Trochoïdal habituel (carte 0,1 mm, fraise Ø10) ;
//  4. la paroi est faite PENDANT le niveau : les passes collées à la paroi ne sont plus toutes
//     à la fin (le Trochoïdal habituel les fait toutes dans le dernier quart) ;
//  5. bidirectionnel : moins de remontées que le Trochoïdal habituel (glissement le long de la paroi) ;
//  6. fiche : le choix « paroi » pose op.paroiPassage, le nettoyage le retire hors Trochoïdal ;
//  7. V1.35.4 (Fred : « attaquer l'usinage par la paroi puis le trochoïdal, puis la paroi […] tu pars à
//     l'envers puis tu attaques le trochoïdal. Il faudrait que tout se fasse dans le même mouvement ! ») :
//     en avalant, la fraise entre au bout de la paroi et la longe vers l'arc — plus d'aller-retour sur la
//     paroi d'entrée (demi-tours sur place : 182 avant, 39 après ; il reste les coins), et jamais de
//     descente en coupe le long de la paroi.
//  8. V1.35.7 (Fred : « Traite les coins ») : la paroi du coin remplace l'arc (plus de retour au départ
//     du coin), et la fraise ne traverse plus le coin à l'envers pour rejoindre le morceau suivant :
//     plus aucun demi-tour sur place en avalant (39 avant, 0 après).
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=[
    "const P=[];const p=s=>P.push(String(s));",
    "const ATT=[];const att=(ok,msg)=>{if(!ok)ATT.push(msg);};",
    "const FV=[[0,0,0],[80,0,0],[80,60,0],[0,60,0],[0,0,18],[80,0,18],[80,60,18],[0,60,18],",
    " [10,10,4],[70,10,4],[70,50,4],[10,50,4],[10,10,18],[70,10,18],[70,50,18],[10,50,18],",
    " [0,10,18],[80,10,18],[80,50,18],[0,50,18]];",
    "const FT=[[0,2,1],[0,3,2],[0,1,5],[0,5,4],[2,3,7],[2,7,6],[0,4,16],[0,16,19],[0,19,7],[0,7,3],",
    " [1,2,6],[1,6,18],[1,18,17],[1,17,5],[4,5,17],[4,17,13],[4,13,12],[4,12,16],[6,7,19],[6,19,15],[6,15,14],[6,14,18],",
    " [16,12,15],[16,15,19],[13,17,18],[13,18,14],[8,9,10],[8,10,11],[8,13,9],[8,12,13],[10,15,11],[10,14,15],",
    " [8,11,15],[8,15,12],[9,13,14],[9,14,10]];",
    "const FR={v:FV,t:FT},BX={x0:-5,y0:-5,x1:85,y1:65};",
    "const gen=function(o){const z={ap:4,ae:2.5,toolD:10,radial:0.5,axial:0.5,secu:23,minipasses:0,mode:'escargot'};for(const k in o)z[k]=o[k];return faoGenRough3D(FR,BX,18,4,z);};",
    // centre de l'outil dans la poche (x 10..70, y 10..50) : distance à la paroi la plus proche
    "const inP=m=>m.x>10&&m.x<70&&m.y>10&&m.y<50;",
    "const dW=m=>Math.min(m.x-10,70-m.x,m.y-10,50-m.y);",
    // carte de la matière enlevée dans la poche au niveau z (cases 0,1 mm, fraise Ø10, arcs subdivisés)
    "const manque=function(mv,z){const g=0.1,nx=600,ny=400,cov=new Uint8Array(nx*ny);",
    " const st=function(x,y){const R=5,i0=Math.max(0,Math.floor((x-R-10)/g)),i1=Math.min(nx-1,Math.ceil((x+R-10)/g)),j0=Math.max(0,Math.floor((y-R-10)/g)),j1=Math.min(ny-1,Math.ceil((y+R-10)/g));",
    "  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const px=10+i*g,py=10+j*g;if((px-x)*(px-x)+(py-y)*(py-y)<=R*R)cov[j*nx+i]=1;}};",
    " for(let i=1;i<mv.length;i++){const a=mv[i-1],b=mv[i];if(b.r||Math.abs(b.z-z)>1e-6||Math.abs(a.z-z)>1e-6)continue;",
    "  let pts=[[a.x,a.y],[b.x,b.y]];",
    "  if(b.arc){const cx=a.x+b.arc.i,cy=a.y+b.arc.j,r0=Math.hypot(a.x-cx,a.y-cy);let t0=Math.atan2(a.y-cy,a.x-cx),t1=Math.atan2(b.y-cy,b.x-cx);",
    "   if(b.arc.cw){while(t1>t0)t1-=2*Math.PI;}else{while(t1<t0)t1+=2*Math.PI;}pts=[];for(let q=0;q<=32;q++){const t=t0+(t1-t0)*q/32;pts.push([cx+r0*Math.cos(t),cy+r0*Math.sin(t)]);}}",
    "  for(let q=1;q<pts.length;q++){const A=pts[q-1],B=pts[q],n=Math.ceil(Math.hypot(B[0]-A[0],B[1]-A[1])/0.1)+1;for(let s=0;s<=n;s++)st(A[0]+(B[0]-A[0])*s/n,A[1]+(B[1]-A[1])*s/n);}}",
    " let miss=0;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const px=10+i*g,py=10+j*g;if(Math.min(px-10,70-px,py-10,50-py)>0.55&&!cov[j*nx+i])miss++;}",
    " return miss;};",
    // demi-tours sur place à plat (deux traits droits de sens opposés) ; descentes en coupe collées à la paroi
    "const demi=mv=>{let n=0;for(let i=2;i<mv.length;i++){const a=mv[i-2],b=mv[i-1],c=mv[i];if(b.r||c.r||b.arc||c.arc||a.z!==b.z||b.z!==c.z)continue;",
    " const ux=b.x-a.x,uy=b.y-a.y,vx=c.x-b.x,vy=c.y-b.y,lu=Math.hypot(ux,uy),lv=Math.hypot(vx,vy);if(lu<0.2||lv<0.2)continue;if((ux*vx+uy*vy)/(lu*lv)<-0.98)n++;}return n;};",
    "const rampe=mv=>{let n=0;for(let i=1;i<mv.length;i++){const a=mv[i-1],b=mv[i];if(!b.r&&b.z<a.z-1e-6&&Math.hypot(b.x-a.x,b.y-a.y)>0.2&&inP(b)&&dW(b)<=5.6&&inP(a)&&dW(a)<=5.6)n++;}return n;};",
    "const rem=mv=>{let n=0;for(let i=1;i<mv.length;i++)if(mv[i].r&&mv[i].z>mv[i-1].z+0.5)n++;return n;};",
    // part des passes collées à la paroi (≤ laisse + 0,1) faites dans le dernier quart du niveau z
    "const fin=function(mv,z){const L=mv.filter(m=>!m.r&&Math.abs(m.z-z)<1e-6&&inP(m));const w=[];L.forEach((m,k)=>{if(dW(m)<=5.6)w.push(k);});",
    " return w.length?w.filter(k=>k>=0.75*L.length).length/w.length:0;};",
    "for(const sens of ['avalant','bidir']){",
    "  const A=gen({sens:sens}),B=gen({sens:sens,paroiDirecte:false}),C=gen({sens:sens,paroiDirecte:true});",
    "  att(JSON.stringify(A)===JSON.stringify(B),sens+' : sans la case, parcours identique au Trochoïdal');",
    "  att(JSON.stringify(A)!==JSON.stringify(C),sens+' : avec la case, parcours différent');",
    "  let wMin=1/0;C.forEach(m=>{if(!m.r&&inP(m)&&m.z<17.99)wMin=Math.min(wMin,dW(m));});",
    "  att(wMin>=5.49,sens+' : jamais sous la surépaisseur ('+wMin.toFixed(3)+' >= 5,49)');",
    "  [14,10,6,4.5].forEach(function(z){const mA=manque(A,z),mC=manque(C,z);",
    "    att(mC<=mA,sens+' z='+z+' : matière laissée '+mC+' cases (Trochoïdal : '+mA+')');});",
    "  const fA=fin(A,14),fC=fin(C,14);",
    "  att(fA>0.9,sens+' : Trochoïdal habituel, paroi faite à la fin ('+Math.round(fA*100)+' % dans le dernier quart)');",
    "  att(fC<0.5,sens+' : paroi faite pendant le niveau ('+Math.round(fC*100)+' % dans le dernier quart, < 50 %)');",
    "  if(sens==='avalant'){att(demi(C)<=5,'avalant : entrée par la paroi et coins d’un seul trait, sans aller-retour ('+demi(C)+' demi-tours sur place, <= 5)');p('avalant : demi-tours sur place '+demi(C));}",
    "  att(rampe(C)===0,sens+' : aucune descente en coupe le long d’une paroi ('+rampe(C)+')');",
    "  if(sens==='bidir')att(rem(C)<rem(A),'bidir : moins de remontées ('+rem(C)+' < '+rem(A)+')');",
    "  p(sens+' : remontées '+rem(A)+' -> '+rem(C)+' | paroi dans le dernier quart '+Math.round(fA*100)+' % -> '+Math.round(fC*100)+' % | laisse '+wMin.toFixed(3));",
    "}",
    // nettoyage du document : la case ne survit qu'en Trochoïdal
    "const job={id:'s',ops:[{id:'a',type:'rough3d',mode:'escargot',paroiPassage:true},{id:'b',type:'rough3d',mode:'anneaux',paroiPassage:true},{id:'c',type:'rough3d',mode:'escargot',paroiPassage:1}]};",
    "faoSanitiseOps(job);",
    "att(job.ops[0].paroiPassage===true,'nettoyage : gardée en Trochoïdal');",
    "att(!('paroiPassage' in job.ops[1]),'nettoyage : retirée en Escargot');",
    "att(job.ops[2].paroiPassage===true,'nettoyage : valeur ramenée à vrai');",
    "if(ATT.length){p('');p('ECHECS ('+ATT.length+') :');ATT.forEach(function(m){p('  x '+m);});}",
    "else p('TOUT EST CONFORME');",
    "return P.join(String.fromCharCode(10));"
  ].join('\n');
  const r=await vm.runInContext('(async()=>{'+R+'})()',ctx,{filename:'fao_paroi_passage.js'});
  console.log(r);
  process.exit(/ECHECS/.test(r)?1:0);
})().catch(e=>{console.error('ECHEC',String((e&&e.message)||e).slice(0,500));process.exit(1);});
