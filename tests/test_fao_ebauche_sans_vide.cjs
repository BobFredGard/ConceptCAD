// FAO 3D — V1.5.27 : Ébauche 3D sans passe à vide (faoRoughSansVide, Escargot / Contours).
// Fred, 04/12, MERLIN-45-001 : « il y a beaucoup trop de passes qui repassent et repassent au
// même endroit ». Deux fonds à 0,05 mm d'écart refaisaient tout le niveau (tour des parois de
// la grande poche compris) pour enlever 0,05 mm.
// Fixture (colonnes de 10 mm, bloc 100×80×20) : poche x[10,90] y[10,70] fond 10, petite poche
// x[30,70] y[30,50] fond 9,95. Ébauche Escargot D10, ap 7, Fond 0, Parois 0,5, Bas 9,95.
//  1. au niveau 9,95 : aucune coupe loin de la petite poche (centre à plus de r + 1 de son bord) ;
//     sans le tri (sansVide:false), le tour de la grande poche y est (témoin) ;
//  2. le fond de la petite poche est entièrement balayé à 9,95 ;
//  3. la grande poche reste vidée à 10 (balayage complet) ;
//  4. le parcours raccourcit.
const {loadApp}=require('./appvm.cjs');
const vm=require('vm');
(async()=>{
  const {ctx}=loadApp();
  const R=[
    "const ATT=[];const att=(ok,msg)=>{if(!ok)ATT.push(msg);};",
    "const C=10,NX=10,NY=8;",
    "const mkMesh=function(hAt){const V=[],T=[],K={};",
    "  const vid=function(x,y,z){const k=x+','+y+','+z;if(K[k]===undefined){K[k]=V.length;V.push([x,y,z]);}return K[k];};",
    "  const quad=function(a,b,c,d){const A=vid.apply(null,a),B=vid.apply(null,b),Cc=vid.apply(null,c),Dd=vid.apply(null,d);T.push([A,B,Cc],[A,Cc,Dd]);};",
    "  const H=function(i,j){if(i<0||j<0||i>=NX||j>=NY)return 0;return hAt(i*C+5,j*C+5);};",
    "  for(let j=0;j<NY;j++)for(let i=0;i<NX;i++){const h=H(i,j),x0=i*C,y0=j*C,x1=x0+C,y1=y0+C;",
    "    if(h<=0)continue;",
    "    quad([x0,y0,h],[x1,y0,h],[x1,y1,h],[x0,y1,h]);",
    "    quad([x0,y0,0],[x0,y1,0],[x1,y1,0],[x1,y0,0]);",
    "    let hn=H(i+1,j);if(hn<h)quad([x1,y0,hn],[x1,y1,hn],[x1,y1,h],[x1,y0,h]);",
    "    hn=H(i-1,j);if(hn<h)quad([x0,y1,hn],[x0,y0,hn],[x0,y0,h],[x0,y1,h]);",
    "    hn=H(i,j+1);if(hn<h)quad([x1,y1,hn],[x0,y1,hn],[x0,y1,h],[x1,y1,h]);",
    "    hn=H(i,j-1);if(hn<h)quad([x0,y0,hn],[x1,y0,hn],[x1,y0,h],[x0,y0,h]);}",
    "  return {v:V,t:T};};",
    "const M=mkMesh(function(x,y){if(x>30&&x<70&&y>30&&y<50)return 9.95;if(x>10&&x<90&&y>10&&y<70)return 10;return 20;});",
    "const BX={x0:0,y0:0,x1:100,y1:80};",
    "const BASE={ap:7,ae:4,toolD:10,radial:0.5,axial:0,secu:25,minipasses:0,entry:'circ',sens:'avalant',mode:'anneaux',stockBox:{x0:0,y0:0,x1:100,y1:80}};",
    "const gen=function(o){const z={};for(const k in BASE)z[k]=BASE[k];if(o)for(const k in o)z[k]=o[k];return faoGenRough3D(M,BX,20,9.95,z);};",
    "const A=gen(),B=gen({sansVide:false});",
    "const cuts=function(mv,Z){const o=[];for(let i=1;i<mv.length;i++){const a=mv[i-1],b=mv[i];",
    "  if(!b.r&&Math.abs(a.z-Z)<1e-6&&Math.abs(b.z-Z)<1e-6)o.push([a,b]);}return o;};",
    "const len=function(S){let s=0;S.forEach(function(q){s+=Math.hypot(q[1].x-q[0].x,q[1].y-q[0].y);});return s;};",
    "const dRect=function(x,y,x0,y0,x1,y1){const dx=Math.max(x0-x,0,x-x1),dy=Math.max(y0-y,0,y-y1);return Math.hypot(dx,dy);};",
    "const loin=function(S){let n=0;S.forEach(function(q){[q[0],q[1]].forEach(function(p){if(dRect(p.x,p.y,30,30,70,50)>6.5)n++;});});return n;};",
    "const A995=cuts(A,9.95),B995=cuts(B,9.95);",
    "att(A995.length>0,'1 : des coupes à 9,95');",
    "att(loin(B995)>0,'1 témoin : sans le tri, le niveau 9,95 repasse loin de la petite poche');",
    "att(loin(A995)===0,'1 : aucune coupe à 9,95 loin de la petite poche ('+loin(A995)+' points)');",
    // balayage : points d'un fond à au moins 1,5 mm des parois, hors coins, à moins de 5 mm d'une coupe
    "const couvre=function(S,x0,y0,x1,y1,trous){const miss=[];for(let x=x0+1.5;x<=x1-1.5+1e-9;x+=1)for(let y=y0+1.5;y<=y1-1.5+1e-9;y+=1){",
    "  if((Math.min(x-x0,x1-x)<6)&&(Math.min(y-y0,y1-y)<6))continue;if(trous&&trous(x,y))continue;",
    "  let ok=false;for(let k=0;k<S.length&&!ok;k++){const a=S[k][0],b=S[k][1],dx=b.x-a.x,dy=b.y-a.y,l2=dx*dx+dy*dy;",
    "    let t=l2>1e-12?((x-a.x)*dx+(y-a.y)*dy)/l2:0;t=Math.max(0,Math.min(1,t));if(Math.hypot(x-a.x-dx*t,y-a.y-dy*t)<=5.01)ok=true;}",
    "  if(!ok)miss.push(x.toFixed(1)+','+y.toFixed(1));}return miss;};",
    "const m2=couvre(A995,30,30,70,50);att(m2.length===0,'2 : petite poche balayée à 9,95 (manques : '+m2.slice(0,6).join(' ')+')');",
    "const m3=couvre(cuts(A,10),10,10,90,70,function(x,y){return dRect(x,y,30,30,70,50)<0.01;});att(m3.length===0,'3 : grande poche balayée à 10 (manques : '+m3.slice(0,6).join(' ')+')');",
    "const LA=len(cuts(A,9.95)),LB=len(cuts(B,9.95));",
    "att(LA<0.6*LB,'4 : niveau 9,95 raccourci ('+LB.toFixed(0)+' → '+LA.toFixed(0)+' mm)');",
    "({att:ATT,LA:LA,LB:LB});"
  ].join('\n');
  const r=vm.runInContext(R,ctx);
  if(r.att.length){console.log('KO :\n - '+r.att.join('\n - '));process.exit(1);}
  console.log('OK ébauche sans passe à vide — niveau 9,95 : '+r.LB.toFixed(0)+' → '+r.LA.toFixed(0)+' mm');
  process.exit(0);
})().catch(e=>{console.log('KO',e&&e.stack||e);process.exit(1);});
