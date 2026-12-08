'use strict';
const el = Object.fromEntries(['canvas','file','filename','sample','headline','size','sizeOut','color','align','stroke','recenter','download','downloadJpeg','status','mode','dimensions'].map(id=>[id,document.getElementById(id)]));
const ctx = el.canvas.getContext('2d',{alpha:false});
const myNum = new Intl.NumberFormat('my-MM',{maximumFractionDigits:1});
const sampleText='ကော်ဖီတစ်ခွက်နဲ့\nနေ့သစ်ကိုစမယ်';
const clamp=(x,min,max)=>Math.max(min,Math.min(max,x));
let image=null, w=1080,h=1080, pos={x:.5,y:.29}, requestId=0, drawId=0, drag=null, loaded=false, saving=false;
let textBox=null, fontReady=false;
const range = (v)=>Number(v)||9;
function message(text){el.status.textContent=text;}
function setBusy(){el.download.disabled=el.downloadJpeg.disabled=!loaded || !fontReady || saving;}
function workSize(width,height) {
 const scale=Math.min(1,4096/Math.max(width,height),Math.sqrt(15e6/(width*height)));
 return {w:Math.max(1,Math.floor(width*scale)),h:Math.max(1,Math.floor(height*scale))};
}
function previewSize(){
 const s=Math.min(1,1440/Math.max(w,h));
 el.canvas.width=Math.max(1,Math.round(w*s));
 el.canvas.height=Math.max(1,Math.round(h*s));
}
function font(size){return '700 '+size+'px Myanmar, sans-serif';}
function scene(c){
 c.fillStyle='#23172f';c.fillRect(0,0,w,h);
 if(image)c.drawImage(image,0,0,w,h);
 const lines=el.headline.value.replace(/\r/g,'').split('\n').slice(0,8);
 if(!lines.some(t=>t.trim()))return null;
 let size=Math.max(.25,Math.min(w,h)*range(el.size.value)/100);
 c.font=font(size);
 const maxWidth=Math.max(1,...lines.map(t=>c.measureText(t).width));
 const scale=Math.min(1,.91*w/maxWidth,.86*h/(size*(lines.length*1.44+.35)));
 size*=scale;c.font=font(size);
 const step=size*1.45;
 const measured=lines.map(t=>c.measureText(t));
 const width=Math.max(.1,...measured.map(v=>Math.max(v.width, v.actualBoundingBoxLeft+v.actualBoundingBoxRight || 0)));
 const above=Math.max(size*.85,...measured.map(v=>v.actualBoundingBoxAscent||0));
 const below=Math.max(size*.42,...measured.map(v=>v.actualBoundingBoxDescent||0));
 const height=above+step*(lines.length-1)+below;
 const pad=Math.min(w,h)*.035;
 const x=clamp(pos.x*w,pad+width/2,Math.max(pad+width/2,w-pad-width/2));
 const y=clamp(pos.y*h,pad+height/2,Math.max(pad+height/2,h-pad-height/2));
 const align=el.align.value;
 const anchor=align==='left'?x-width/2:align==='right'?x+width/2:x;
 c.textBaseline='alphabetic';c.textAlign=align;c.direction='ltr';c.fillStyle=el.color.value;
 c.strokeStyle=el.color.value.toLowerCase()==='#171229'?'#fff5e6':'#21122d';
 c.lineWidth=Math.max(.15,size*.062);c.lineJoin='round';c.miterLimit=1.5;
 lines.forEach((t,k)=>{
   const dy=y-height/2+above+k*step;
   if(el.stroke.checked)c.strokeText(t,anchor,dy);
   c.fillText(t,anchor,dy);
 });
 return {x,y,w:width,h:height};
}
function paint(){
 drawId=0;
 if(!fontReady) return;
 ctx.setTransform(el.canvas.width/w,0,0,el.canvas.height/h,0,0);
 textBox=scene(ctx);
}
function schedule(){if(!drawId) drawId=requestAnimationFrame(paint);}
function imageLoad(src){
 return new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('decode'));i.src=src;});
}
function setPicture(img, label, isSample) {
 const m=workSize(img.naturalWidth,img.naturalHeight);
 image=img;w=m.w;h=m.h;
 loaded=true;drag=null;el.canvas.classList.remove('dragging');
 pos={x:.5,y:isSample?.29:.42};
 el.mode.textContent=isSample?'နမူနာပုံ':'ကိုယ့်ပုံ';
 el.dimensions.textContent=w+' × '+h+' px';
 el.filename.textContent=label;
 message(w!==img.naturalWidth||h!==img.naturalHeight?'ပုံကြီးလို့ သိမ်းမယ့်အရွယ်ကို '+w+' × '+h+' px သတ်မှတ်ထားပါတယ်။':'');
 previewSize();setBusy();schedule();
}
async function sample(reset=false){
 const id=++requestId;
 try {
  const i=await imageLoad('./sample.svg');if(id!==requestId)return;
  if(reset)el.headline.value=sampleText;
  setPicture(i,'JPG၊ PNG၊ WebP',true);
 } catch { if(id===requestId) message('နမူနာပုံ ဖွင့်မရပါ။ ကိုယ့်ပုံရွေးပြီး စမ်းကြည့်ပါ။'); }
}
async function useFile(file){
 if(!file)return;
 if(file.type && !file.type.startsWith('image/')){message('ပုံဖိုင်တစ်ခု ရွေးပေးပါ။');return;}
 if(file.size>35e6){message('ပုံဖိုင် 35 MB အောက် ရွေးပေးပါ။');return;}
 const id=++requestId,url=URL.createObjectURL(file);
 message('ပုံဖွင့်နေပါတယ်…');
 try { const i=await imageLoad(url);if(id!==requestId)return;setPicture(i,file.name,false); }
 catch { if(id===requestId)message('ဒီပုံဖိုင် ဖွင့်မရပါ။ JPG၊ PNG ဒါမှမဟုတ် WebP နဲ့ ပြန်စမ်းပါ။'); }
 finally{URL.revokeObjectURL(url);}
}
el.file.addEventListener('change',()=>{const f=el.file.files[0];el.file.value='';useFile(f);});
el.sample.addEventListener('click',()=>sample(true));
el.headline.addEventListener('input',schedule);
el.size.addEventListener('input',()=>{el.sizeOut.value=myNum.format(range(el.size.value));schedule();});
el.color.addEventListener('input',()=>{updateSwatches();schedule();});
for(const id of ['align','stroke'])el[id].addEventListener('change',schedule);
el.recenter.addEventListener('click',()=>{pos={x:.5,y:.5};schedule();});
function updateSwatches(){
 document.querySelectorAll('[data-color]').forEach(b=>{
  const on=b.dataset.color===el.color.value;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));
 });
}
document.querySelectorAll('[data-color]').forEach(b=>b.addEventListener('click',()=>{el.color.value=b.dataset.color;updateSwatches();schedule();}));
function coordinates(e){const r=el.canvas.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};}
el.canvas.addEventListener('pointerdown',e=>{
 if(!textBox || !loaded || drag || (e.pointerType==='mouse' && e.button!==0))return;
 const q=coordinates(e), box=textBox;
 if(Math.abs(q.x*w-box.x)>box.w/2+w*.06||Math.abs(q.y*h-box.y)>box.h/2+h*.06)return;
 drag={id:e.pointerId,dx:q.x-box.x/w,dy:q.y-box.y/h};
 el.canvas.setPointerCapture(e.pointerId);el.canvas.classList.add('dragging');e.preventDefault();
});
el.canvas.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.id)return;
 const q=coordinates(e);pos={x:clamp(q.x-drag.dx,0,1),y:clamp(q.y-drag.dy,0,1)};schedule();
});
for(const name of ['pointerup','pointercancel','lostpointercapture'])el.canvas.addEventListener(name,e=>{
 if(!drag||e.pointerId!==drag.id)return;
 drag=null;el.canvas.classList.remove('dragging');
});
el.canvas.addEventListener('keydown',e=>{
 const v={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
 if(!v||!textBox)return;e.preventDefault();
 const k=e.shiftKey?.05:.012;
 pos={x:clamp(textBox.x/w+v[0]*k,0,1),y:clamp(textBox.y/h+v[1]*k,0,1)};schedule();
});
function exportImage({mime,extension,label,quality}) {
 if(!loaded||!fontReady||saving)return;
 saving=true;setBusy();message(label+' ထုတ်နေပါတယ်…');
 const out=document.createElement('canvas');out.width=w;out.height=h;
 const c=out.getContext('2d',{alpha:false});
 const dims=w+' × '+h+' px';
 const finish=blob=>{
  out.width=1;out.height=1;saving=false;setBusy();
  if(!blob||blob.type!==mime){message(label+' ထုတ်မရပါ။ ပိုသေးတဲ့ပုံနဲ့ ပြန်စမ်းပါ။');return;}
  const url=URL.createObjectURL(blob), a=document.createElement('a');
  a.href=url;a.download='vibe-prompt-myanmar-'+Date.now()+'.'+extension;document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
  message(label+' ထုတ်ပြီးပါပြီ · '+dims);
 };
 try {if(!c){finish(null);return;} scene(c);out.toBlob(finish,mime,quality);}
 catch{finish(null);}
}
el.download.addEventListener('click',()=>exportImage({mime:'image/png',extension:'png',label:'PNG'}));
el.downloadJpeg.addEventListener('click',()=>exportImage({mime:'image/jpeg',extension:'jpg',label:'JPEG',quality:.94}));
const promptBox=document.getElementById('generalPrompt');
const copyButton=document.getElementById('copyPrompt');
const copyStatus=document.getElementById('copyStatus');
copyButton.addEventListener('click',async()=>{
 try {
  await navigator.clipboard.writeText(promptBox.value);
  copyStatus.textContent='Prompt ကူးပြီးပါပြီ။';
 }catch{
  promptBox.focus();promptBox.select();
  copyStatus.textContent='Prompt ကို ရွေးပေးထားပါတယ်။ Copy နှိပ်ပြီး ကူးယူပါ။';
 }
});
Promise.all([document.fonts.load('700 38px Myanmar','မြန်မာစာ'),document.fonts.load('400 16px Myanmar','မြန်မာစာ')]).then(()=>{
 fontReady=true;setBusy();schedule();
}).catch(()=>message('မြန်မာ font တင်မရပါ။ စာမျက်နှာကို ပြန်ဖွင့်ကြည့်ပါ။'));
sample();
