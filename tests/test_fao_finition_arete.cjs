// V1.8.43 (Fred : « Pourquoi, uniquement ici, la boule se dégage de l'arête? », « Des vagues
// dans le rayon », SIRAP-14-002) : finition 3D en brut restant. La matière vue s'arrêtait un
// peu plus loin de la limite d'un seul côté (maille de la carte du brut) : la zone s'arrêtait
// à 1 mm de l'arête de ce côté et la touchait dans les coins — crochet recopié par les passes.
// Ici : limite rectangle arrondi 60 × 40 R10, matière vue à 1 mm de la limite, sauf à droite (2,2 mm).
const vm = require('vm');
const { loadApp } = require('./appvm.cjs');
let ko = 0; const A = (c, m) => { console.log((c ? '  ✓ ' : '  ✗ ') + m); if (!c) ko++; };
const { ctx } = loadApp();
const r = JSON.parse(vm.runInContext(`(function(){
  const mesh={v:[[-60,-60,0],[60,-60,0],[60,60,0],[-60,60,0]],t:[[0,1,2],[0,2,3]]};
  // distance au bord du rectangle arrondi, positive dedans
  const dIn=function(x,y,hx,hy,R){const a=Math.abs(x)-hx+R,b=Math.abs(y)-hy+R;
    return R-Math.hypot(Math.max(a,0),Math.max(b,0))-Math.min(Math.max(a,b),0);};
  const lim=function(x,y){return dIn(x,y,30,20,10);};
  const run=function(eng){
    const it=faoGenScallopIt(mesh,{step:0.35,toolD:6,kind:'ball',cornerR:3,laisse:0,secu:5,ztop:1,zbot:-1,
      sens:'avalant',zoneAt:function(x,y){return lim(x,y)>=0;},restEng:eng,restMarge:1});
    let s;do{s=it.next();}while(!s.done);
    const c={droite:[],gauche:[],haut:[],bas:[],coins:[]};let n=0,hors=0,ymax=-1/0;const mv=s.value;
    for(let i=1;i<mv.length;i++){const p=mv[i-1],q=mv[i];if(q.r||q.ent||p.r||Math.abs(p.z)>0.01||Math.abs(q.z)>0.01)continue;n++;
      const k=Math.max(1,Math.ceil(Math.hypot(q.x-p.x,q.y-p.y)/0.2));
      for(let j=0;j<=k;j++){const x=p.x+(q.x-p.x)*j/k,y=p.y+(q.y-p.y)*j/k,d=lim(x,y);
        if(d<-0.02)hors++;if(y>ymax)ymax=y;
        const a=Math.abs(x)-20,b=Math.abs(y)-10;
        // une case par 2 mm de côté, ou par 10° dans chaque coin : la passe la plus proche de la limite
        let g,u;if(a>0&&b>0){g='coins';u=(x>0?9:0)+(y>0?18:0)+Math.min(8,Math.floor(Math.atan2(b,a)*18/Math.PI));}
        else if(a>0&&Math.abs(y)<9.9){g=x>0?'droite':'gauche';u=Math.floor((y+10)/2);}
        else if(b>0&&Math.abs(x)<19.9){g=y>0?'haut':'bas';u=Math.floor((x+20)/2);}else continue;
        if(!(c[g][u]<=d))c[g][u]=d;}}
    const o={n:n,hors:hors,ymax:ymax};for(const g in c)o[g]=c[g].length?Math.max.apply(null,Array.from(c[g],function(v){return v===undefined?99:v;})):99;
    return o;};
  return JSON.stringify({
    plein:run(function(x,y){return lim(x,y)>=1&&x<=27.8;}),
    loin:run(function(x,y){return lim(x,y)>=1&&y<=0;}),
    rien:run(function(){return false;})});
})()`, ctx));
console.log('  ', JSON.stringify(r));
for (const c of ['droite', 'gauche', 'haut', 'bas', 'coins']) A(r.plein[c] < 0.1, c + ' : la première passe longe la limite (' + r.plein[c].toFixed(2) + ' mm)');
A(r.plein.hors === 0, 'aucune passe hors de la limite');
A(r.loin.n > 10 && r.loin.ymax < 3, 'matière loin de la limite du haut : la zone ne s\'étend pas (y ' + r.loin.ymax.toFixed(2) + ')');
A(r.rien.n === 0, 'plus de matière : aucune passe');
console.log(ko ? '\nÉCHEC : ' + ko : '\nTOUT VERT'); process.exit(ko ? 1 : 0);
