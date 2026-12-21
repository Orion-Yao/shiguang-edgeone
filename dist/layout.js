(function(){
'use strict';
const ratios={landscape:[16,9],portrait:[3,4],square:[1,1],social:[4,5],wide:[3,2],print:[4,3],cinema:[21,9],story:[9,16],tall:[2,3]};
const templates=[
 ['classic','城市年鉴','landscape',0],['portrait','年度长卷','portrait',2],
 ['mosaic','旅途光影','wide',1],['focus','主角特写','social',3],
 ['cinema','宽银幕','cinema',4],['diary','全屏日记','story',1],
 ['square','方寸之间','square',0],['print','胶片印记','print',4],['tall','双联画','tall',2]
];
const palettes=[['#ff828e','#ffd566'],['#ed99b1','#bcbcf5'],['#ff574e','#ffae36'],['#9ce9dc','#e6faaf'],['#fff5e2','#fffdf7'],['#7bd6ff','#cbadff']];
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
function scaleBox(s,w,h){
  const x=Math.round(s.x*w),y=Math.round(s.y*h);
  return {x,y,w:Math.round((s.x+s.w)*w)-x,h:Math.round((s.y+s.h)*h)-y,main:s.main,index:s.index};
}
function layout(c,count){
 const [a,b]=ratios[c.ratio], aspect=a/b, t=c.layout;
 const band=clamp(.273*aspect**.67,.17,.405);
 const portrait=aspect<1;
 const n=c.density==='auto'?count:([14,32,42][['airy','balanced','dense'].indexOf(c.density)]||16)+(portrait?({airy:4,balanced:10,dense:18}[c.density]||0):0);
 const boxes=[];
 function put(x,y,w,h,main=false){boxes.push({x,y,w,h,main})}
 function split(x,y,w,h,num,vertical=false,weights=[],main=false){
   let total=0,last=0;
   const sizes=Array.from({length:num},(_,j)=>weights[j%weights.length]||1);
   const sum=sizes.reduce((a,b)=>a+b,0);
   sizes.forEach(v=>{total+=v;const pos=total/sum;
    if(vertical)put(x,y+h*last,w,h*(pos-last),main);
    else put(x+w*last,y,w*(pos-last),h,main);
    last=pos;
   });
 }
 // Split each strip into near-square cells, with shared integer boundaries at render time.
 function strip(y,h,num,style,offset=0){
   if(!num)return;
   const k=clamp(Math.round(Math.sqrt(num*h/(aspect/1.35))),1,num);
   const cols=clamp(Math.round(Math.sqrt(num*aspect/(h*1.26))),1,num);
   if(style==='brick'||style==='diary'){
     for(let j=0;j<cols;j++){
      const ns=Math.round((j+1)*num/cols)-Math.round(j*num/cols);
      split(j/cols,y,1/cols,h,ns,true,(j+offset)%2?[.76,1.24]:[1.14,.86]);
     }
   }else{
     const rows=style==='film'?Math.max(1,k-1):k;
     for(let j=0;j<rows;j++){
      const ns=Math.round((j+1)*num/rows)-Math.round(j*num/rows);
      const weights=style==='stagger'?((j+offset)%2?[1.38,.8,.95]:[.79,1.15,1]):[];
      split(0,y+j*h/rows,1,h/rows,ns,false,weights);
     }
   }
 }
 if(n<=3){
   if(n===1)put(0,0,1,1,true);
   else if(n===2)split(0,0,1,1,2,aspect<1.15,[],true);
   else if(portrait){put(0,0,1,.58,true);split(0,.58,1,.42,2)}
   else{put(0,0,.58,1,true);split(.58,0,.42,1,2,true)}
   return {boxes,band};
 }
 let mains=({classic:4,mosaic:3,portrait:4,cinema:3,diary:1,focus:1,print:2,tall:2,square:2})[t]||3;
 mains=Math.min(mains,Math.max(1,Math.floor(n*band*.78)),portrait&&t!=='portrait'?3:5);
 const hero=t==='focus'||t==='diary';
 const h=hero?(t==='focus'?.53:.41):t==='tall'?.43:t==='square'?.42:t==='print'?.45:Math.max(band,Math.min(.44,1.32*mains/n));
 const y=hero?(t==='focus'?0:.17):(1-h)/2;
 const above=y?clamp(Math.round((n-mains)*y/(1-h)),1,n-mains-1):0;
 const style=({mosaic:'brick',diary:'diary',portrait:'stagger',print:'stagger',cinema:'film',tall:'brick',focus:'stagger'})[t]||'flat';
 strip(0,y,above,style);
 const weights=({mosaic:[.83,1.4,.83],print:[1.55,1],cinema:[1,1.75,1]})[t];
 split(0,y,1,h,mains,false,weights,true);
 strip(y+h,1-y-h,n-mains-above,style,1);
 return {boxes,band};
}
// Minimum total crop cost for a rectangular assignment, one photo per available slot.
function match(cost){
 const n=cost.length;if(!n)return [];
 const m=cost[0].length,u=Array(n+1).fill(0),v=Array(m+1).fill(0),p=Array(m+1).fill(0),way=Array(m+1).fill(0);
 for(let i=1;i<=n;i++){
  p[0]=i;let j=0;
  const min=Array(m+1).fill(Infinity),used=Array(m+1).fill(false);
  do{
   used[j]=true;const row=p[j];let delta=Infinity,k=0;
   for(let a=1;a<=m;a++)if(!used[a]){
    const cur=cost[row-1][a-1]-u[row]-v[a];
    if(cur<min[a]){min[a]=cur;way[a]=j}
    if(min[a]<delta){delta=min[a];k=a}
   }
   for(let a=0;a<=m;a++)if(used[a]){u[p[a]]+=delta;v[a]-=delta}else min[a]-=delta;
   j=k;
  }while(p[j]);
  do{const prev=way[j];p[j]=p[prev];j=prev}while(j)
 }
 const res=[];for(let j=1;j<=m;j++)if(p[j])res[p[j]-1]=j-1;
 return res;
}
function arrange(c,photos,mode='smart',prior=null){
 const {boxes,band}=layout(c,photos.length), [a,b]=ratios[c.ratio];
 const locked={},crops={},assignments={};
 const pins=(prior||[]).filter(p=>photos.includes(p.photo));
 if(pins.length>boxes.length)return false;
 const locations=match(pins.map(p=>boxes.map(s=>
  Math.hypot(s.x+s.w/2-p.x,s.y+s.h/2-p.y)+(s.main!==p.main?2:0))));
 const uses=photos.map(()=>0);
 pins.forEach((p,i)=>{
   const k=locations[i],idx=photos.indexOf(p.photo);
   locked[k]=true;assignments[k]=idx;uses[idx]++;
   if(p.crop)crops[k]={...p.crop};
 });
 let todo=boxes.map((_,i)=>i).filter(i=>!locked[i]);
 let seed=c.seed||1;
 const rnd=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
 while(todo.length){
   const min=Math.min(...uses), ids=uses.map((_,i)=>i).filter(i=>uses[i]===min);
   const batch=todo.splice(0,ids.length);
   const indexes=match(batch.map(k=>{
     const s=boxes[k], ratio=s.w*a/(s.h*b);
     return ids.map(j=>{
       const p=photos[j], r=p.width/p.height;
       const loss=1-Math.min(r/ratio,ratio/r);
       return mode==='random'?rnd():loss*(s.main?1.65:1)+rnd()*.00001;
     })
   }));
   batch.forEach((k,j)=>{const i=ids[indexes[j]];assignments[k]=i;uses[i]++});
 }
 Object.assign(c,{boxes,band,assignments,crops,locked,legacy:false});
 return true;
}
window.Layout={templates,palettes,ratios,layout,arrange,scaleBox,clamp};
})();
