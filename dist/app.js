(()=>{
'use strict';
const $=id=>document.getElementById(id), all=q=>[...document.querySelectorAll(q)], C=CoverEngine;
const {templates,ratios,palettes,clamp}=C, preview=$('preview'),frame=$('frame'),sel=$('selection');
const paths={
  folder:'M2 7V5a1 1 0 0 1 1-1h6l3 3h9a1 1 0 0 1 1 1v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z M2 10h20',
  photo:'M20 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h8M16 6h6m-3-3v6M3 17l5-5 4 4 2-2 6 5 M11 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0',
  share:'M9 8V6a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3h-2M3 12a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z',
  save:'M3 5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M7 3v6h9V3M7 21v-7h10v7',
  undo:'M4 5v6h6M4 11c3-5 9-6 13-3s4 9 1 12',redo:'M20 5v6h-6m6 0c-3-5-9-6-13-3s-4 9-1 12',
  shuffle:'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3-1 4-3m6-7c1-2 2-2 4-2h2m-3-3 3 3-3 3',
  stars:'M10 4q0 8 8 9-8 1-8 9-1-8-9-9 8-1 9-9z M19 2v6m-3-3h6',expand:'M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6',
  swap:'M3 7h18l-4-4M21 17H3l4 4',crop:'M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14',
  star:'m12 2 3 6.5 7 1-5 5 1.2 7-6.2-3.4-6.2 3.4 1.2-7-5-5 7-1z',
  lock:'M7 10V7a5 5 0 0 1 10 0v3M5 10h14v11H5zM12 14v3',unlock:'M7 10V7a5 5 0 0 1 10 0M5 10h14v11H5zM12 14v3',
  prev:'m15 6-6 6 6 6',next:'m9 6 6 6-6 6',add:'M12 4v16M4 12h16',
  layout:'M3 3h7v7H3z M14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',type:'M4 7V4h16v3m-8-3v16m-4 0h8',
  sliders:'M4 6h6m4 0h6M4 12h11m4 0h1M4 18h1m4 0h11M10 6a2 2 0 1 0 4 0 2 2 0 0 0-4 0m5 6a2 2 0 1 0 4 0 2 2 0 0 0-4 0M5 18a2 2 0 1 0 4 0 2 2 0 0 0-4 0',
  shield:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM9 12l2 2 4-5',close:'M6 6l12 12M18 6 6 18',ok:'M5 12l4 4L19 6'
};
const icon=name=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[name]+'"/></svg>';
all('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const active=(el,v)=>el.setAttribute('aria-pressed',String(!!v));
const make=(tag,cls)=>{const el=document.createElement(tag);if(cls)el.className=cls;return el};
const copy=o=>JSON.parse(JSON.stringify(o));
const zero=()=>({x:.5,y:.5,zoom:1});
const defaults=()=>({layout:'classic',ratio:'landscape',density:'auto',year:String(new Date().getFullYear()),stroke:.266,yearY:.5,yearScale:1,showYear:true,palette:[...palettes[0]],dim:.08,author:'',gap:0,seed:53,locked:{},crops:{},assignments:{},boxes:[]});
let c=defaults(),photos=[],demo=[],example=true,selected=-1,mode='swap',tab='templates',slots=[],drag=null,timer,raf=0,keyboard=-1,busy=true;
const undo=[],redo=[],ratioName=k=>ratios[k].join('∶');
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('on');clearTimeout(timer);timer=setTimeout(()=>$('toast').classList.remove('on'),3000)}
function loading(msg){busy=!!msg;$('loadingIndicator').hidden=!busy;$('loadingIndicator').textContent=msg||'';document.querySelector('main').inert=busy;document.querySelector('header').inert=busy}
const delay=()=>new Promise(r=>setTimeout(r,16));
function dims(edge=1600,key=c.ratio){
 const [a,b]=ratios[key],s=edge/Math.max(a,b);
 return [Math.round(a*s),Math.round(b*s)];
}
function pins(){
 return c.boxes.flatMap((s,k)=>c.locked[k]?[{x:s.x+s.w/2,y:s.y+s.h/2,photo:photos[c.assignments[k]],crop:c.crops[k],main:s.main}]:[]);
}
function snapshot(){return {config:copy(c),photos:photos.slice(),example,selected}}
function record(){
 const last=undo.at(-1);
 if(last&&last.photos.length===photos.length&&last.photos.every((p,i)=>p===photos[i])&&JSON.stringify(c)===JSON.stringify(last.config))return;
 undo.push(snapshot());if(undo.length>30)undo.shift();redo.length=0;historyButtons()
}
function historyButtons(){$('undo').disabled=!undo.length;$('redo').disabled=!redo.length}
function back(from,to){
 if(!from.length||busy)return;
 to.push(snapshot());const old=from.pop();c=old.config;photos=old.photos;example=old.example;selected=old.selected;keyboard=-1;
 refresh(true);
}
$('undo').onclick=()=>back(undo,redo);$('redo').onclick=()=>back(redo,undo);
document.addEventListener('keydown',e=>{
 if(busy||document.querySelector('dialog[open]')||e.target.matches('input,select,textarea'))return;
 if(e.key==='Escape'){clearDrag();selected=keyboard=-1;setMode('swap');if(tab==='edit')openTab('templates');syncSelection()}
 if((e.metaKey||e.ctrlKey)&&['z','y'].includes(e.key.toLowerCase())){e.preventDefault();(e.shiftKey||e.key.toLowerCase()==='y'?$('redo'):$('undo')).click()}
});
function fit(){
 const desk=$('desk'),[w,h]=dims(),s=Math.min((desk.clientWidth-18)/w,(desk.clientHeight-10)/h);
 frame.style.width=Math.round(w*s)+'px';frame.style.height=Math.round(h*s)+'px';
 drawSelection();
}
function drawSelection(){
 const ctx=sel.getContext('2d');ctx.clearRect(0,0,sel.width,sel.height);
 if(!frame.clientWidth)return;
 const u=sel.width/frame.clientWidth;
 slots.forEach((r,i)=>{
   const {x,y,w,h}=r,hot=drag?.over===i;
   if(i===selected||hot||keyboard===i){
     const b=Math.min(2.6*u,w/6,h/6);ctx.lineWidth=b*1.65;ctx.strokeStyle='#fff';ctx.strokeRect(x+b,y+b,w-b*2,h-b*2);
     ctx.lineWidth=b;ctx.strokeStyle=hot?'#ffca57':'#ff5729';ctx.strokeRect(x+b,y+b,w-b*2,h-b*2);
     if(hot){ctx.fillStyle='#fff4';ctx.fillRect(x,y,w,h)}
   }
   if(c.locked[i]){
    const l=Math.min(24*u,w*.55,h*.55);
    ctx.save();ctx.translate(x+4*u,y+4*u);ctx.scale(l/24,l/24);ctx.fillStyle='#191a1fdb';ctx.beginPath();ctx.arc(12,12,12,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='#fff';ctx.lineWidth=1.9;ctx.translate(4,4);ctx.scale(.67,.67);ctx.stroke(new Path2D(paths.lock));ctx.restore()
   }
 });
}
function render(){
 if(raf)cancelAnimationFrame(raf);raf=0;
 if(!photos.length)return;
 const [w,h]=dims();if(preview.width!==w||preview.height!==h||sel.width!==w){for(const el of [preview,sel]){el.width=w;el.height=h}}
 slots=C.render(preview,photos,c);
 $('desk').className='desk '+(w<=h?'portrait':w/h<1.7?'land':'');
 fit();
}
const schedule=()=>{if(!raf)raf=requestAnimationFrame(render)};
new ResizeObserver(fit).observe($('desk'));
function syncSelection(){
 const k=selected,idx=c.assignments[k],pic=photos[idx],locked=!!c.locked[k];
 for(const id of ['pin','lock2']){
  $(id).innerHTML=icon(locked?'lock':'unlock')+(locked?'解除锁定':'锁定此格');active($(id),locked)
 }
 $('tip').textContent=pic?(locked?'已锁定 · 重排时保留构图':mode==='swap'?'拖动换位 · 双击调整构图':'拖动调整位置，滚轮缩放'):(mode==='swap'?'拖动照片交换位置':'点选画面来调整构图');
 all('.thumb').forEach((el,i)=>{
  el.classList.toggle('active',i===idx);
  el.querySelector('.lockIcon').hidden=!Object.keys(c.locked).some(k=>c.assignments[k]===i)
 });
 $('unlockAll').disabled=!Object.keys(c.locked).length;
 if(pic){
   $('cropImg').src=pic.thumb;$('cropName').textContent=pic.name;
   $('cropIndex').textContent='第 '+(k+1)+' 格'+(c.boxes[k].main?' · 主图位':'');
   $('cropHelp').textContent=locked?'此格已锁定。解除锁定后即可修改构图。':'拖动画面或使用滑块调整。放大后可以移动更多距离。';
   for(const id of ['cropZoom','cropX','cropY','resetCrop','replace'])$(id).disabled=locked;
   syncCrop();
 }
 drawSelection()
}
function syncCrop(){
 const p=c.crops[selected]||zero();
 for(const [id,v] of [['cropX',p.x],['cropY',p.y],['cropZoom',p.zoom]]){
  $(id).value=Math.round(v*100);$(id).nextElementSibling.value=id==='cropZoom'?v.toFixed(2)+'×':Math.round(v*100)+'%';
 }
}
function details(){
 const n=new Set(Object.values(c.assignments)).size;
 $('usage').textContent=(photos.length>n?'已用 '+n+' / '+photos.length+' 张':c.boxes.length>n?'循环铺满 '+c.boxes.length+' 格':'已排入 '+n+' 张');
 $('photoCount').textContent=photos.length+' 张';$('demoBadge').hidden=!example;$('clearPhotos').hidden=example;
 $('sizeText').textContent=ratioName(c.ratio)+'　'+dims(+$('resolution').value||3840).join(' × ')+' px';
 $('ratioText').textContent=ratioName(c.ratio);
}
function refresh(lib=false){
 if(selected>=c.boxes.length)selected=-1;
 if(selected<0&&tab==='edit')selected=0;
 if(lib)library();
 all('[data-template]').forEach(e=>active(e,e.dataset.template===c.layout));
 all('[data-ratio]').forEach(e=>active(e,e.dataset.ratio===c.ratio));
 all('[data-density]').forEach(e=>active(e,e.dataset.density===c.density));
 for(const id of ['year','author'])$(id).value=c[id];
 $('showYear').checked=c.showYear;syncColor();syncRanges();details();historyButtons();render();syncSelection();
}
function rearrange(change,policy='smart',reset=false){
 if(busy)return;
 const next={...c,...change,seed:c.seed+1};
 if(!C.arrange(next,photos,policy,pins()))return toast('锁定的照片比新格数多，请先解除部分锁定');
 record();c=next;selected=keyboard=-1;refresh();
 if(reset)toast((policy==='smart'?'已按照片比例匹配画框':'已重新排列')+(Object.keys(c.locked).length?'，锁定位置已保留':''));
}
$('smart').onclick=()=>rearrange({},'smart',true);
$('shuffle').onclick=()=>rearrange({},'random',true);
function setMode(m){
 mode=m;keyboard=-1;active($('swap'),m==='swap');active($('pan'),m==='pan');
}
function openTab(id){
 tab=id;
 all('[data-tab]').forEach(b=>{const on=b.dataset.tab===id;active(b,on);$(b.dataset.tab).hidden=!on});
 $('panels').scrollTop=0;
 if(tab==='edit'){if(selected<0)selected=0;setMode('pan')}
 else setMode('swap');
 syncSelection()
}
all('[data-tab]').forEach(b=>b.onclick=()=>openTab(b.dataset.tab));
$('swap').onclick=()=>openTab(tab==='edit'?'templates':tab);
$('pan').onclick=()=>openTab('edit');
function select(k){selected=k;syncSelection()}
function ensure(){if(selected===-1){toast('先点击画布里的一张照片');return false}return true}
function togglePin(){
 if(!ensure())return;record();
 if(c.locked[selected])delete c.locked[selected];else c.locked[selected]=true;
 syncSelection();toast(c.locked[selected]?'已锁定，重排会保留此格':'已解除锁定')
}
$('pin').onclick=$('lock2').onclick=togglePin;
$('unlockAll').onclick=()=>{record();c.locked={};syncSelection();toast('已解除全部锁定')};
function swapCells(a,b){
 const x=c.assignments,y=c.crops;
 [x[a],x[b]]=[x[b],x[a]];
 [y[a],y[b]]=[y[b]||zero(),y[a]||zero()];
}
function exchange(a,b){
 if(a===b||a<0||b<0)return;
 if(c.locked[a]||c.locked[b])return toast('这张照片已锁定，请先解锁');
 record();swapCells(a,b);selected=b;refresh();
}
function promote(){
 if(!ensure())return;
 const k=selected;
 const targets=c.boxes.map((s,i)=>({...s,i})).filter(s=>s.main&&(!c.locked[s.i]||s.i===k)).sort((a,b)=>(b.w*b.h-a.w*a.h)||Math.abs(a.x+a.w/2-.5)-Math.abs(b.x+b.w/2-.5));
 if(!targets.length)return toast('主图位都已锁定，请先解锁一个主图位');
 const to=c.boxes[k].main&&c.boxes[k].w*c.boxes[k].h>=targets[0].w*targets[0].h-.00001?k:targets[0].i;
 record();delete c.locked[k];swapCells(k,to);c.locked[to]=true;selected=to;
 refresh();toast('已放入主图位并锁定')
}
$('hero').onclick=$('star2').onclick=promote;
function setPic(i,k){
 if(k<0)return;
 const j=c.boxes.findIndex((s,a)=>c.assignments[a]===i&&!c.locked[a]);
 if(c.locked[k])return toast('请先解除此格锁定');
 if(j>=0)return exchange(j,k);
 if(Object.keys(c.locked).some(a=>c.assignments[a]===i))return toast('这张照片已锁定');
 record();c.assignments[k]=i;delete c.crops[k];selected=k;refresh()
}
function locate(e){
 const b=preview.getBoundingClientRect();
 const x=(e.clientX-b.left)*preview.width/b.width,y=(e.clientY-b.top)*preview.height/b.height;
 return slots.findIndex(s=>x>=s.x&&x<s.x+s.w&&y>=s.y&&y<s.y+s.h);
}
function clearDrag(){
 drag=null;$('dragGhost').hidden=true;frame.classList.remove('dragging');drawSelection()
}
function start(e,k,idx){
 if(busy||e.button!==0||!e.isPrimary||k<0&&idx==null)return;
 const fromRail=idx!=null;
 if(!fromRail){keyboard=-1;select(k)}
 drag={x:e.clientX,y:e.clientY,k,idx,fromRail,id:e.pointerId,over:-1,kind:fromRail?'place':mode,moved:false,crop:{...(c.crops[k]||zero())}};
 e.currentTarget.setPointerCapture(e.pointerId);
}
preview.onpointerdown=e=>start(e,locate(e));
preview.ondblclick=e=>{const k=locate(e);if(k>=0){select(k);openTab('edit')}};
document.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const d=drag,dx=e.clientX-d.x,dy=e.clientY-d.y;
 if(!d.moved){
  if(Math.hypot(dx,dy)<5)return;
  if(!d.fromRail&&c.locked[d.k]){clearDrag();return toast('照片已锁定，请先解除锁定')}
  d.moved=true;frame.classList.add('dragging');
  if(d.kind==='pan')record();
  else{
   const g=$('dragGhost');g.style.backgroundImage='url("'+photos[d.idx??c.assignments[d.k]].thumb+'")';g.hidden=false;
  }
 }
 if(d.kind==='pan'){
   const s=slots[d.k],p=photos[s.index],u=preview.width/preview.getBoundingClientRect().width;
   const sc=Math.max(s.w/p.width,s.h/p.height)*d.crop.zoom;
   const rx=p.width*sc-s.w,ry=p.height*sc-s.h;
   c.crops[d.k]={x:rx>1?clamp(d.crop.x-dx*u/rx,0,1):.5,y:ry>1?clamp(d.crop.y-dy*u/ry,0,1):.5,zoom:d.crop.zoom};syncCrop();schedule()
 }else{
   $('dragGhost').style.transform='translate('+e.clientX+'px,'+e.clientY+'px) translate(-50%,-65%) rotate(-4deg)';
   const target=locate(e);
   if(d.over!==target){d.over=target;drawSelection()}
 }
});
document.addEventListener('pointercancel',clearDrag);window.addEventListener('blur',clearDrag);
document.addEventListener('pointerup',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const d=drag,over=locate(e);clearDrag();
 if(d.moved){
  if(d.fromRail){if(over>=0)setPic(d.idx,over)}
  else if(d.kind==='swap')exchange(d.k,over);
 }else if(d.fromRail)useThumb(d.idx);
});
function useThumb(i){
 const k=slots.findIndex(s=>s.index===i);
 if(selected>=0)setPic(i,selected);
 else if(k>=0)select(k);
 else toast('先在画布中选择要替换的格子')
}
preview.onkeydown=e=>{
 if(e.key.startsWith('Arrow')){
   e.preventDefault();const sign=['ArrowUp','ArrowLeft'].includes(e.key)?-1:1;
   select((selected+sign+slots.length)%slots.length)
 }
 if(e.key==='Enter'){
   e.preventDefault();if(selected<0)select(0);
   if(keyboard<0){keyboard=selected;toast('用方向键选择另一格，按回车交换')}
   else{const k=keyboard;keyboard=-1;exchange(k,selected);drawSelection()}
 }
};
let lastScroll=0;
preview.addEventListener('wheel',e=>{
 if(mode!=='pan'||busy)return;const k=locate(e);if(k<0||c.locked[k])return;
 e.preventDefault();
 if(k!==selected||Date.now()-lastScroll>350)record();
 lastScroll=Date.now();selected=k;
 const p=c.crops[k]||zero();p.zoom=clamp(p.zoom-e.deltaY*.002,1,3);c.crops[k]=p;syncSelection();schedule()
},{passive:false});
function library(){
 const grid=$('photoGrid');grid.replaceChildren();
 photos.forEach((p,i)=>{
   const item=make('div','thumb'),b=make('button','pic'),im=new Image();
   b.title=p.name;b.setAttribute('aria-label',p.name);im.alt='';im.src=p.thumb;im.draggable=false;
   b.append(im);b.onpointerdown=e=>start(e,-1,i);b.onclick=e=>{if(!e.detail&&e.pointerType!=='touch')useThumb(i)};
   b.oncontextmenu=e=>e.preventDefault();
   const badge=make('span','lockIcon');badge.innerHTML=icon('lock');b.append(badge);
   item.append(b);
   if(!example){const remove=make('button','remove');remove.innerHTML=icon('close');remove.setAttribute('aria-label','移除 '+p.name);remove.onclick=()=>removePic(i);item.append(remove)}
   grid.append(item)
 })
}
function removePic(i){
 if(Object.keys(c.locked).some(k=>c.assignments[k]===i))return toast('先解锁这张照片再移除');
 if(photos.length===1)return reset();
 const old=pins();record();photos=photos.filter((_,j)=>j!==i);selected=-1;
 if(!C.arrange(c,photos,'smart',old)){c.density='balanced';C.arrange(c,photos,'smart',old)}
 refresh(true)
}
function reset(){
 if(!example&&!confirm('将清空当前照片并恢复示例，是否继续？'))return;
 record();photos=demo.slice();c=defaults();example=true;selected=-1;initial();openTab('templates');refresh(true)
}
$('clearPhotos').onclick=reset;
$('prev').onclick=()=>$('photoGrid').scrollBy({left:-$('photoGrid').clientWidth*.8});
$('next').onclick=()=>$('photoGrid').scrollBy({left:$('photoGrid').clientWidth*.8});
function syncColor(){
 $('colorTop').value=c.palette[0];$('colorBottom').value=c.palette[1];
 all('[data-palette]').forEach(el=>active(el,palettes[el.dataset.palette].join()===c.palette.join()))
}
const fields=['stroke','yearScale','yearY','dim','gap'];
function syncRanges(){
 for(const id of fields){
 const el=$(id),value=Math.round(c[id]*(id==='gap'?1:100));el.value=value;el.nextElementSibling.value=value+(id==='gap'?' px':'%')
 }
}
function listen(id,fn){
 const el=$(id);let pending=false;
 el.addEventListener('input',()=>{if(!pending)record();pending=true;fn(el);schedule()});
 for(const ev of ['change','blur','pointerup'])el.addEventListener(ev,()=>pending=false)
}
for(const id of fields)listen(id,el=>{c[id]=+el.value/(id==='gap'?1:100);syncRanges()});
for(const [id,key] of [['cropZoom','zoom'],['cropX','x'],['cropY','y']])listen(id,el=>{
 if(selected<0||c.locked[selected])return;
 const p=c.crops[selected]||zero();p[key]=+el.value/100;c.crops[selected]=p;syncCrop()
});
$('resetCrop').onclick=()=>{if(selected<0||c.locked[selected])return;record();delete c.crops[selected];syncCrop();render()};
listen('year',el=>{el.value=el.value.replace(/\D/g,'').slice(0,4);if(el.value.length===4)c.year=el.value});
$('year').onblur=()=>{$('year').value=c.year};
$('showYear').onchange=()=>{record();c.showYear=$('showYear').checked;render()};
listen('author',el=>c.author=el.value);
for(const id of ['colorTop','colorBottom'])listen(id,()=>{c.palette=[$('colorTop').value,$('colorBottom').value];syncColor()});
$('invert').onclick=()=>{record();c.palette.reverse();syncColor();render()};
function initUI(){
 const names=['晚霞','樱雾','柿红','薄荷','暖白','星空'];
 palettes.forEach((pair,i)=>{
 const btn=make('button');btn.dataset.palette=i;btn.style.background='linear-gradient(140deg,'+pair.join(',')+')';btn.innerHTML=icon('ok');btn.setAttribute('aria-label',names[i]);btn.title=names[i];btn.onclick=()=>{record();c.palette=pair.slice();syncColor();render()};$('palettes').append(btn)
 });
 for(const k of ['landscape','wide','print','cinema','square','portrait','social','tall','story']){
 const [w,h]=dims(19,k),btn=make('button');
 btn.dataset.ratio=k;btn.innerHTML='<i><b style="width:'+w+'px;height:'+h+'px"></b></i>'+ratioName(k);
 btn.onclick=()=>{if(c.ratio!==k)rearrange({ratio:k})};$('ratios').append(btn)
 }
 for(const [i,[key,name,ratio,pal]] of templates.entries()){
 const btn=make('button','card'),art=make('div','art'),cv=make('canvas'),cap=make('span');
 btn.dataset.template=key;cap.innerHTML=name+'<small>'+ratioName(ratio)+'</small>';art.append(cv);btn.append(art,cap);btn.insertAdjacentHTML('beforeend',icon('ok'));
 const opt={layout:key,ratio,palette:[...palettes[pal]],yearY:key==='focus'?.53:.5};
 btn.onclick=()=>rearrange({...opt,palette:opt.palette.slice()});
 const cfg={...defaults(),...opt,seed:i*11+14};
 C.arrange(cfg,demo);[cv.width,cv.height]=dims(410,ratio);
 C.render(cv,demo,cfg);$('cards').append(btn);
 }
 all('[data-density]').forEach(b=>b.onclick=()=>{if(c.density!==b.dataset.density)rearrange({density:b.dataset.density})});
}
function image(src){
 return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error('无法读取图片'));im.src=src})
}
function raster(im,width,height,edge){
 const scale=Math.min(1,edge/Math.max(width,height)),el=make('canvas');el.width=Math.max(1,Math.round(width*scale));el.height=Math.max(1,Math.round(height*scale));
 const ctx=el.getContext('2d');ctx.imageSmoothingQuality='high';ctx.drawImage(im,0,0,el.width,el.height);return el
}
function photo(cv,name,file=null){
 return {name,width:cv.width,height:cv.height,image:cv,file,thumb:raster(cv,cv.width,cv.height,170).toDataURL('image/jpeg',.84)}
}
async function atlas(){
 const im=await image('atlas.webp'),ns=['浦江暮色','富士山','海浪','云海日出','海岸小镇','落日帆船','冰川','热气球','枫林','远行','灯塔','城市光轨','雨夜','日照金山','极光','维港'];
 for(let i=0;i<16;i++){
   const cv=make('canvas');cv.width=378;cv.height=250;cv.getContext('2d').drawImage(im,(i%4)*384+3,Math.floor(i/4)*256+3,378,250,0,0,378,250);
   demo.push(photo(cv,ns[i]))
 }
}
function initial(){
 C.arrange(c,photos);
 [0,3,1,7,2,15,5,13,14,6,12,4,9,10,8,11].forEach((p,i)=>c.assignments[i]=p)
}
async function decode(file,fn){
 const url=URL.createObjectURL(file);
 try{const im=await image(url);try{return await fn(im)}finally{im.removeAttribute('src')}}finally{URL.revokeObjectURL(url)}
}
async function readPhoto(file,name=file.name){
 if(file.size>80*1024*1024||!/^image\/(jpeg|png|webp|avif|heic|heif)$/i.test(file.type)&&!(!file.type&&/\.(jpe?g|png|webp|avif|heic|heif)$/i.test(name)))throw Error('格式不支持或文件过大');
 return decode(file,im=>photo(raster(im,im.naturalWidth,im.naturalHeight,matchMedia('(max-width:820px)').matches?704:1050),String(name).slice(0,150),file));
}
async function importFiles(files,single=false){
 if(busy||!files.length)return;
 if(single&&(selected<0||c.locked[selected]))return;
 const pending=Array.from(files);
 const room=single?1:80-(example?0:photos.length);
 if(!room)return toast('照片库已满，最多 80 张');
 const batch=pending.slice(0,room),ok=[];
 try{
  for(const [i,f] of batch.entries()){
    loading('正在导入 '+(i+1)+' / '+batch.length);
    try{ok.push(await readPhoto(f))}catch{}
  }
  if(!ok.length)return toast('无法读取这些照片，请尝试 JPG、PNG 或 WebP 格式');
  record();
  if(single&&!example){
    const k=selected,idx=c.assignments[k];
    if(Object.values(c.assignments).filter(x=>x===idx).length>1){
      if(photos.length===80)return toast('请先为新照片腾出一个位置');
      photos.push(ok[0]);c.assignments[k]=photos.length-1
    }else photos[idx]=ok[0];
    delete c.crops[k];
  }else{
    const old=example?[]:pins();
    if(example){photos=[];example=false}
    photos.push(...ok);selected=-1;C.arrange(c,photos,'smart',old);
  }
  refresh(true);
  toast('已导入 '+ok.length+' 张'+(ok.length<batch.length?'，'+(batch.length-ok.length)+' 个文件无法读取':'')+(pending.length>room?'，最多 80 张':''));
 }finally{loading('')}
}
$('add').onclick=$('import').onclick=()=>$('photoInput').click();
$('replace').onclick=()=>example?$('photoInput').click():$('single').click();
for(const id of ['photoInput','single'])$(id).onchange=e=>{importFiles(e.target.files,id==='single');e.target.value=''};
let depth=0;
document.ondragenter=e=>{if(!busy&&e.dataTransfer.types.includes('Files')){depth++;$('overlay').hidden=false}};
document.ondragover=e=>e.preventDefault();
document.ondragleave=()=>{if(--depth<=0){depth=0;$('overlay').hidden=true}};
document.ondrop=e=>{e.preventDefault();depth=0;$('overlay').hidden=true;importFiles(e.dataTransfer.files)};
all('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
$('project').onclick=()=>$('projectDialog').showModal();
$('expand').onclick=()=>{$('big').src=preview.toDataURL('image/jpeg',.97);$('zoomDialog').showModal()};
$('big').onclick=()=>$('zoomDialog').close();
$('share').onclick=()=>{
 if(!/^https?:$/.test(location.protocol)){
   toast('当前为离线版，可把原始 HTML 文件发给朋友。');return;
 }
 // Share only the deployed path. Never copy access tokens, fragments or local state.
 const path=location.pathname.replace(/\/index\.html$/i,'/');
 $('url').value=location.origin+path;
 // EdgeOne removes the preview parameters after validating the browser.
 const gated=location.hostname.endsWith('.edgeone.run');
 $('copy').textContent=gated?'复制站点地址':'复制链接';
 $('shareDialog').querySelector('p').textContent=gated
   ? '下方地址不含预览凭证，新设备无法直接打开。请分享腾讯云「项目概览 → 预览」生成的完整链接，有效期为 3 小时。链接不包含照片。'
   : location.search
     ? '分享链接已移除地址参数。受限预览链接须通过托管平台获取，普通地址可能需要访问权限。'
     : '朋友可以打开链接制作自己的封面。链接不包含你的照片和编辑记录。';
 $('shareDialog').showModal();$('url').select();
};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText($('url').value);$('shareDialog').close();toast('已复制生成器链接')}catch{$('url').select();$('copy').textContent='请手动复制上方链接'}};
function download(blob,name){
 const url=URL.createObjectURL(blob);
 if(blob.type.startsWith('image/')&&matchMedia('(pointer:coarse)').matches){
   $('resultImage').src=url;$('resultLink').href=url;$('resultLink').download=name;$('result').showModal();
   $('result').onclose=()=>{setTimeout(()=>URL.revokeObjectURL(url),20000);$('resultImage').removeAttribute('src')};
 }else{
   const a=make('a');a.download=name;a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000)
 }
}
const blobOf=(cv,type,quality=.96)=>new Promise((resolve,reject)=>cv.toBlob(b=>b?resolve(b):reject(Error('图片生成失败')),type,quality));
$('quickExport').onclick=()=>{
 const sample=$('sample');[sample.width,sample.height]=dims(760);
 C.render(sample,photos,c);
 const edge=+$('resolution').value||3840;$('resolution').replaceChildren();
 for(const [e,title] of [[1920,'标准'],[3840,'高清'],[5760,'超清']]){
   $('resolution').append(new Option(title+' · '+dims(e).join(' × '),e,false,e===edge))
 }
 $('exportHint').textContent=example?'当前为 AI 示例，导入自己的照片即可替换。':'锁定标记与选中框不会出现在成片里。';
 $('exportDialog').showModal()
};
$('resolution').onchange=details;
async function exportImage(yearOnly){
 if(busy)return;
 $('exportDialog').close();loading('正在生成高清图片…');
 const cv=make('canvas');
 try{
   await delay();[cv.width,cv.height]=dims(+$('resolution').value);
   const type=yearOnly?'image/png':$('format').value;
   if(yearOnly||example)C.render(cv,photos,{...c,showYear:yearOnly||c.showYear},{yearOnly});
   else{
     const rects=C.render(cv,photos,c,{baseOnly:true}),ctx=cv.getContext('2d');
     ctx.save();ctx.imageSmoothingQuality='high';
     for(const idx of new Set(rects.map(r=>r.index))){
       const p=photos[idx];if(!p.file)continue;
       const use=rects.map((r,i)=>r.index===idx?i:-1).filter(i=>i>=0);
       if(!use.some(i=>Math.max(rects[i].w/p.width,rects[i].h/p.height)*(c.crops[i]?.zoom||1)>.85))continue;
       await decode(p.file,im=>{
         for(const i of use){
           const r=rects[i];ctx.save();ctx.beginPath();ctx.rect(r.x,r.y,r.w,r.h);ctx.clip();ctx.fillStyle='#102235';ctx.fillRect(r.x,r.y,r.w,r.h);
           C.drawPhoto(ctx,{image:im,width:im.naturalWidth,height:im.naturalHeight},r,c.crops[i]);ctx.restore()
         }
       })
     }
     C.finish(ctx,cv.width,cv.height,c,rects)
   }
   const blob=await blobOf(cv,type);
   download(blob,'拾光-'+c.year+(yearOnly?'-透明年份-':'-摄影封面-')+cv.width+'x'+cv.height+(type==='image/png'?'.png':'.jpg'));
   toast('已生成 '+cv.width+' × '+cv.height+' 图片');
 }catch{toast('导出失败，请选择较小的尺寸或重新导入原图')}finally{cv.width=cv.height=1;loading('')}
}
$('exportCover').onclick=()=>exportImage(false);$('exportYear').onclick=()=>exportImage(true);
const read64=blob=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(blob)});
$('saveProject').onclick=async()=>{
 $('projectDialog').close();loading('正在保存项目…');
 try{
  const data={app:'shiguang-yearbook',version:2,config:c,example,photos:[]};
  if(!example)for(const [i,p] of photos.entries()){
   loading('保存照片副本 '+(i+1)+' / '+photos.length);
   const jpg=await decode(p.file,im=>blobOf(raster(im,im.naturalWidth,im.naturalHeight,2400),'image/jpeg',.93));
   data.photos.push({name:p.name,data:await read64(jpg)})
  }
  download(new Blob([JSON.stringify(data)],{type:'application/json'}),'拾光-'+c.year+'-摄影项目.json');toast('已生成可跨设备打开的项目文件')
 }catch{toast('保存失败，试试减少照片数量')}finally{loading('')}
};
$('restore').onclick=()=>{$('projectDialog').close();reset()};
$('loadProject').onclick=()=>{$('projectDialog').close();$('projectInput').click()};
function safeConfig(data,pics){
 const raw=data.config,v=data.version,next=defaults();
 if(!raw||!templates.some(t=>t[0]===raw.layout)||!Object.hasOwn(ratios,raw.ratio)||!['auto','airy','balanced','dense'].includes(raw.density))throw Error('无效的版式');
 for(const k of ['layout','ratio','density'])next[k]=raw[k];
 if(/^\d{4}$/.test(raw.year))next.year=String(raw.year);
 if(Array.isArray(raw.palette)&&raw.palette.length===2&&raw.palette.every(x=>/^#[\da-f]{6}$/i.test(x)))next.palette=raw.palette;
 next.showYear=raw.showYear!==false;next.author=String(raw.author||'').slice(0,40);
 for(const k of fields){
   const scale=k==='gap'?1:100;
   if(Number.isFinite(raw[k]))next[k]=clamp(raw[k],$(k).min/scale,$(k).max/scale);
 }
 if(Number.isInteger(raw.seed))next.seed=raw.seed;
 C.arrange(next,pics);
 if(v===1){
   next.boxes=window.legacyLayout({...next,width:dims()[0],height:dims()[1]},pics.length);
   next.boxes.forEach((s,i)=>next.assignments[i]=s.index);
   next.band=ratios[next.ratio][0]<ratios[next.ratio][1]?.23:.4;
 }else if(raw.legacy){
   next.boxes=window.legacyLayout(next,pics.length);next.band=ratios[next.ratio][0]<ratios[next.ratio][1]?.23:.4;
 }
 next.legacy=v===1||!!raw.legacy;
 next.boxes.forEach((s,i)=>{
   const idx=raw.assignments?.[i],crop=raw.crops?.[i];
   if(Number.isInteger(idx)&&idx>=0&&idx<pics.length)next.assignments[i]=idx;
   if(crop&&[crop.x,crop.y,crop.zoom].every(Number.isFinite))next.crops[i]={x:clamp(crop.x,0,1),y:clamp(crop.y,0,1),zoom:clamp(crop.zoom,1,3)};
   if(raw.locked?.[i]===true)next.locked[i]=true
 });
 return next
}
$('projectInput').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file||busy)return;
 loading('正在读取项目…');
 try{
  const data=JSON.parse(await file.text());
  if(data.app!=='shiguang-yearbook'||![1,2].includes(data.version)||!Array.isArray(data.photos)||data.photos.length>80)throw Error();
  const isDemo=data.version===2&&data.example===true||data.version===1&&!data.photos.length;
  const restored=isDemo?demo.slice():[];
  if(!isDemo)for(const [i,p] of data.photos.entries()){
    if(typeof p.data!=='string'||!/^data:image\/(jpeg|png|webp);base64,/.test(p.data))throw Error();
    loading('正在恢复 '+(i+1)+' / '+data.photos.length);
    const [head,body]=p.data.split(','),bytes=Uint8Array.from(atob(body),x=>x.charCodeAt(0)),blob=new Blob([bytes],{type:head.slice(5,-7)});
    restored.push(await readPhoto(blob,String(p.name||'照片')))
  }
  if(!restored.length)throw Error();
  const next=safeConfig(data,restored);record();c=next;photos=restored;example=isDemo;selected=-1;openTab('templates');refresh(true);toast('项目已恢复')
 }catch{toast('打开失败，请选择完整的拾光项目文件')}finally{loading('')}
};
async function startApp(){
 await atlas();photos=demo.slice();initial();initUI();refresh(true);loading('')
}
startApp().catch(err=>{console.error(err);loading('画布加载失败，请重新打开页面')});
})();
