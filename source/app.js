import "./gallery.js"
import {geometry,printGuides,caption,upright,detect,mesh} from './registration.js'
import {PDFDocument} from 'pdf-lib'
import * as pdfjs from 'pdfjs-dist/build/pdf.mjs'
import * as worker from 'pdfjs-dist/build/pdf.worker.mjs'
import QR from 'qrcode'
import jsQR from 'jsqr'
import {Muxer,ArrayBufferTarget} from 'mp4-muxer'
globalThis.pdfjsWorker=worker
const $=id=>document.getElementById(id), v=$('vid'), say=t=>$('msg').textContent=t
const canvas=(width,height)=>Object.assign(document.createElement('canvas'),{width,height})
const ctx=c=>c.getContext('2d',{willReadFrequently:true})
const pause=()=>new Promise(r=>setTimeout(r,0))
function check(ok,message){if(!ok)throw Error(message)}
function number(id,min=1,max=24){const x=Number($(id).value);check(Number.isInteger(x)&&x>=min&&x<=max,'Check '+id+' (use '+min+' to '+max+').');return x}
function busy(fn){return async(...args)=>{
 if(document.body.inert)return
 document.body.inert=true
 try{await fn(...args)}catch(e){say(e.message);console.error(e)}
 finally{document.body.inert=false;$('progress').hidden=true}
}}
function step(n,total,label){Object.assign($('progress'),{hidden:false,value:n,max:total});say(label+' '+n+' / '+total)}
function jump(id){
 const target=$(id)
 target.tabIndex=-1
 target.focus({preventScroll:true})
 target.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})
}
function tab(scan){
 v.pause();say('')
 jump(scan?'scanning':'printing')
}
$('help').onclick=$('guideLink').onclick=()=>$('guide').showModal()
$('start').onclick=()=>tab(false)
$('phone').onclick=()=>$('phoneDialog').showModal()
let project
function showSheet(entry){
 project=entry;pdf=entry.pdf
 url('pdf',pdf);$('openPdf').href=$('pdf').href
 $('preview').src=entry.cover;$('info').textContent=entry.name
 $('ready').hidden=false;$('round').hidden=false;$('store').hidden=false
}
function records(type,key){
 return new Promise((resolve,reject)=>{
 const req=indexedDB.open('framepress-projects',1)
 req.onupgradeneeded=()=>req.result.createObjectStore('pdfs',{keyPath:'id'})
 req.onerror=()=>reject(Error('Storage unavailable. Download the PDF instead.'))
 req.onsuccess=()=>{
 const db=req.result,tx=db.transaction('pdfs',type==='get'||type==='getAllKeys'?'readonly':'readwrite')
 const op=tx.objectStore('pdfs')[type](key)
 tx.oncomplete=()=>{db.close();resolve(op.result)}
 tx.onabort=()=>{db.close();reject(Error('Could not access saved projects. Keep a downloaded PDF.'))}
 }
 })
}
async function listProjects(){
 const keys=await records('getAllKeys')
 $('saved').replaceChildren(...keys.reverse().map(k=>new Option(k.slice(14),k)))
 $('library').hidden=!keys.length
}
listProjects().catch(()=>{})
$('store').onclick=busy(async()=>{
 await records('put',project);await listProjects()
 $('saved').value=project.id;$('store').hidden=true;say('PDF saved in this browser.')
})
$('restore').onclick=busy(async()=>{
 const item=await records('get',$('saved').value)
 check(item,'Project unavailable. Refresh this tab.')
 invalidate();showSheet(item);$('store').hidden=true;jump('ready')
})
$('forget').onclick=busy(async()=>{
 const key=$('saved').value
 if(!confirm('Remove “'+key.slice(14)+'” from this browser?'))return
 await records('delete',key);await listProjects()
 if(project?.id===key)$('store').hidden=false
 say('Removed from saved projects.')
})
if(location.protocol==='https:'){
 $('phone').hidden=false
 QR.toCanvas($('phoneCode'),location.origin+location.pathname+'#scan',{width:220})
}
if(location.hash==='#scan')window.addEventListener('load',()=>tab(true))
$('make').onclick=()=>tab(false);$('scan').onclick=()=>tab(true)
function pick(id,fn){
 const input=$(id),drop=input.parentNode
 input.onchange=()=>{fn([...input.files]);input.value=''}
 drop.ondragover=e=>{e.preventDefault();drop.classList.add('drag')}
 drop.ondragleave=()=>drop.classList.remove('drag')
 drop.ondrop=e=>{e.preventDefault();drop.classList.remove('drag');fn([...e.dataTransfer.files])}
}
function url(id,blob){let a=$(id);URL.revokeObjectURL(a.href);a.hidden=!blob;if(blob)a.href=URL.createObjectURL(blob);else a.removeAttribute('href')}
let pdf
function invalidate(){project=null;$('ready').hidden=true;pdf=null;url('pdf');$('round').hidden=true}
function layout(c,r,letter,ratio){
 const W=1500,H=letter?1941:2121, dx=(W-146)/c,dy=(H-300)/r,w=Math.min(dx-20,(dy-34)*ratio),h=w/ratio
 return {W,H,cell:i=>[73+i%c*dx+(dx-w)/2,215+Math.floor(i/c)*dy+(dy-h)/2-10,w,h]}
}
function config(sample){
 const fps=number('fps'),c=number('cols',2,4),letter=+($('paper').value==='Letter'),ratio=sample?16/9:v.videoWidth/v.videoHeight
 check(ratio>=0.25&&ratio<=4,'Choose a video with a supported aspect ratio first.')
 const n=Math.ceil((sample?2:v.duration)*fps),r=Math.max(1,Math.min(10,Math.floor(((letter?1941:2121)-422)/((1324/c-40)/ratio+60))))
 return {fps,c,r,n,letter,ratio,pages:Math.ceil(n/(c*r))}
}
function estimate(){
 invalidate()
 if(!v.videoWidth)return
 try{let {n,r,pages}=config(false);$('estimate').textContent=n+' frames · '+r+' rows · '+pages+' pages'}catch(e){say(e.message)}
}
for(let id of ['fps','cols','paper','look'])$(id).oninput=estimate
pick('clip',([f])=>{if(!f)return;$('filename').textContent=f.name;invalidate();URL.revokeObjectURL(v.src);v.src=URL.createObjectURL(f);v.hidden=false;say('Loading video…')})
v.onloadeddata=()=>{say('');estimate()};v.onerror=()=>say('Cannot decode this clip. Try an H.264 MP4.')
async function seek(time){
 if(Math.abs(v.currentTime-time)<0.000001&&v.readyState>=2)return
 await new Promise((resolve,reject)=>{
 const timeout=setTimeout(()=>{v.onseeked=null;reject(Error('Video seek timed out. Try another clip.'))},10000)
 v.onseeked=()=>{clearTimeout(timeout);v.onseeked=null;resolve()};v.currentTime=time
 })
}
const jpeg=(c,q=.94)=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('Image too large')),'image/jpeg',q))
async function generate(sample){
 const {fps,c,r,n,letter,ratio,pages}=config(sample)
 check(n>0&&n<=600&&pages<=40,'Use a shorter video or lower fps (600 frames, 40 pages maximum).')
 invalidate();v.pause()
 let cover;const doc=await PDFDocument.create(),id=crypto.getRandomValues(new Uint32Array(1))[0].toString(16)
 const box=geometry(c,r,letter,ratio),{W,H,cell}=box
 const scale=(letter?2550:2480)/W,sheet=canvas(Math.round(W*scale),letter?3300:3508),g=ctx(sheet)
 g.scale(scale,sheet.height/H)
 const look=$('look').value
 for(let p=0;p<pages;p++){
 g.fillStyle='white';g.fillRect(0,0,W,H);g.fillStyle='black'
 printGuides(g,box,{p,n,c,r,fps,id,pages,letter})
 const code=await QR.toCanvas(JSON.stringify(['FP3',id,p,n,c,r,fps,letter,+ratio.toFixed(5)]),{width:380,margin:4,errorCorrectionLevel:'M'})
 g.drawImage(code,W-350,36,222,222)
 for(let j=0;j<c*r;j++){
 const i=p*c*r+j;if(i>=n)break
 const [x,y,w,h]=cell(j)
 g.save()
 if(look==='trace')g.globalAlpha=.30
 if(look!=='color')g.filter='grayscale(1)'
 if(sample){
 g.fillStyle='#183e35';g.fillRect(x,y,w,h);g.fillStyle='#ffc15d';g.beginPath()
 g.arc(x+w*(.12+.76*i/n),y+h*(.2+.59*Math.abs(Math.cos(i/n*Math.PI*2))),h*.13,0,7);g.fill()
 }else{await seek(i/fps);g.drawImage(v,x,y,w,h)}
 g.restore();caption(g,i,fps,[x,y,w,h])
 step(i+1,n,'Drawing frame')
 }
 if(!p){
 const thumbnail=canvas(640,Math.round(640*H/W))
 ctx(thumbnail).drawImage(sheet,0,0,thumbnail.width,thumbnail.height)
 cover=thumbnail.toDataURL('image/jpeg',.87)
 }
 const img=await doc.embedJpg(await (await jpeg(sheet)).arrayBuffer()),width=letter?612:595.28,height=letter?792:841.89
 doc.addPage([width,height]).drawImage(img,{x:0,y:0,width,height});await pause()
 }
 const name=(sample?'Sample':$('filename').textContent)+' · '+n+' frames · '+pages+(pages===1?' page':' pages')
 showSheet({name,cover,id:Date.now()+' '+name+' · '+id,pdf:new Blob([await doc.save()],{type:'application/pdf'})})
 $('ready').scrollIntoView({block:'nearest'})
 say(n+' frames on '+pages+(pages===1?' page. Download':' pages. Download')+ ' or test your PDF.')
}
$('generate').onclick=busy(()=>generate(false));$('demo').onclick=busy(()=>generate(true))
let pages=[],current,points=[]
function markers(c){
 const w=c.width,h=c.height,data=ctx(c).getImageData(0,0,w,h).data
 const dark=new Uint8Array(w*h)
 for(let i=0;i<dark.length;i++)dark[i]=data[i*4]+data[i*4+1]+data[i*4+2]<265
 const stack=new Int32Array(w*h),found=[]
 for(let i=0;i<dark.length;i++){
 if(!dark[i])continue
 let n=1,left=w,right=0,top=h,bottom=0;stack[0]=i;dark[i]=0
 for(let a=0;a<n;a++){
 const j=stack[a],x=j%w,y=Math.floor(j/w)
 left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
 for(let k of [j-1,j+1,j-w,j+w])if(dark[k]){stack[n++]=k;dark[k]=0}
 }
 const dx=right-left+1,dy=bottom-top+1
 if(dx>w*.014&&dx<w*.06&&dy/dx>.64&&dy/dx<1.5&&n>dx*dy*.64)found.push([(left+right+1)/2,(top+bottom+1)/2])
 }
 const corners=[[0,0],[w,0],[w,h],[0,h]].map(([x,y])=>found.filter(([a,b])=>Math.abs(a-x)<w*.28&&Math.abs(b-y)<h*.28).sort(([a,b],[d,e])=>Math.hypot(a-x,b-y)-Math.hypot(d-x,e-y))[0])
 return corners.every(Boolean)?corners:[]
}
// Map a unit square into a photographed quadrilateral.
function mapQuad([[a,b],[c,d],[e,f],[g,h]]){
 const x=a-c+e-g,y=b-d+f-h,D=(c-e)*(h-f)-(g-e)*(d-f)
 check(Math.abs(D)>50,'Pick four distinct corners in clockwise order.')
 const u=(x*(h-f)-y*(g-e))/D,t=((c-e)*y-(d-f)*x)/D
 return (i,j)=>{let z=1+u*i+t*j;return [(a+((1+u)*c-a)*i+((1+t)*g-a)*j)/z,(b+((1+u)*d-b)*i+((1+t)*h-b)*j)/z]}
}
function grid(page,pts){
 for(let i=0;i<4;i++){
 const [x,y]=pts[i],[a,b]=pts[(i+1)%4],[u,v]=pts[(i+2)%4]
 check((a-x)*(v-b)-(b-y)*(u-a)>50,'Pick four corners clockwise, beginning at top left.')
 }
 if(page.tag==='FP3'){
 const fit=mesh(page,pts,mapQuad)
 return Array.from({length:page.size},(_,i)=>fit.frame(i))
 }
 const map=mapQuad(pts),{c,r,old,letter,ratio}=page,{W,H,cell}=layout(c,r,letter,ratio)
 return Array.from({length:page.size},(_,i)=>{
 let [x,y,w,h]=cell(i)
 if(old){x=i%c;y=Math.floor(i/c);w=1-page.gx;h=1-page.gy}
 const point=(s,t)=>old?map(s/(c-page.gx),t/(r-page.gy)):map((s-50)/(W-100),(t-50)/(H-100))
 return [point(x,y),point(x+w,y),point(x+w,y+h),point(x,y+h)]
 })
}
function readCode(c){
 const g=ctx(c)
 for(let [x,y,w,h] of [[.5,0,.5,.35],[0,0,1,1]]){
 let im=g.getImageData(x*c.width,y*c.height,w*c.width,h*c.height)
 let qr=jsQR(im.data,im.width,im.height,{inversionAttempts:'dontInvert'})
 if(qr)try{
 let [tag,id,p,n,cx,r,fps,letter,ratio]=JSON.parse(qr.data)
 if(['FP2','FP3'].includes(tag)&&typeof id==='string'&&/^[0-9a-f]{1,8}$/.test(id)&&[p,n,cx,r,fps,letter].every(Number.isInteger)&&n>0&&n<=600&&cx>=2&&cx<=4&&r>=1&&r<=10&&fps>=1&&fps<=24&&[0,1].includes(letter)&&typeof ratio==='number'&&ratio>=.25&&ratio<=4&&p>=0&&p*cx*r<n)
 return {tag,turn:Math.round(Math.atan2(qr.location.topRightCorner.y-qr.location.topLeftCorner.y,qr.location.topRightCorner.x-qr.location.topLeftCorner.x)*2/Math.PI),id,p,n,c:cx,r,fps,letter,ratio,size:Math.min(cx*r,n-p*cx*r)}
 }catch{}
 }
 throw Error('No readable Framepress layout code. Retake upright, or select manual setup and add again.')
}
for(let k of ['rate','count','inset'])$(k).oninput=()=>invalidateMovie()
function invalidateMovie(){
 const video=$('output')
 video.pause();video.hidden=true
 if(video.hasAttribute('src')){video.removeAttribute('src');video.load()}
 url('movie')
}
function render(){
 invalidateMovie();$('editor').hidden=true;current=null;proofPixels=null;baseImage?.close();baseImage=null
 $('count').value=pages.reduce((s,p)=>s+p.size,0)||''
 const q=$('queue');q.replaceChildren()
 const a=pages[0]
 const missing=a&&!a.old?Array.from({length:Math.ceil(a.n/(a.c*a.r))},(_,i)=>i+1).filter(n=>!pages.some(p=>p.p+1===n)):[]
 $('missing').textContent=missing.length?'Missing pages: '+missing.join(', '):''
 pages.forEach((p,i)=>{
 let row=document.createElement('div'),img=new Image();img.src=p.thumb;row.append(img,document.createTextNode('Page '+(p.p+1)+(p.points.length?' ✓':' · align')))
 if(p.tag==='FP3'){
 const note=document.createElement('small')
 note.textContent=p.hits+' / '+(p.c+1)*(p.r+1)+' grid marks'+(p.turn?' · rotated':'')
 row.append(note)
 }
 function button(title,fn){let b=document.createElement('button');b.textContent=title;b.onclick=fn;row.append(b)}
 button('Check grid',busy(()=>edit(p)))
 if(p.old&&i)button('↑',()=>{pages.splice(i,1);pages.splice(i-1,0,p);pages.forEach((x,j)=>x.p=j);render()})
 button('Remove',()=>{pages.splice(i,1);if(p.old)pages.forEach((x,j)=>x.p=j);render();say('')})
 q.append(row)
 })
}
async function add(c){
 check(pages.length<40,'Maximum 40 sheets.')
 const old=$('mode').value==='old'
 let p
 if(old){
 let columns=number('mc',1,10),r=number('mr',1,12)
 p={old,c:columns,r,size:columns*r,gx:number('gx',0,50)/100,gy:number('gy',0,50)/100,p:pages.length}
 }else {p=readCode(c);c=upright(c,p.turn)
 const saved=Array.from($('saved').options).find(o=>o.value.endsWith(' · '+p.id))
 if(saved)$('saved').value=saved.value
 }
 if(pages.length){
 let a=pages[0]
 check(['tag','id','c','r','ratio','n','letter','gx','gy','fps'].every(k=>a[k]===p[k]),'Different project or layout. Clear pages before switching.')
 check(!pages.some(x=>x.p===p.p),'Duplicate page '+(p.p+1)+' skipped. Remove it first to replace it.')
 }else if(!old)$('rate').value=p.fps
 p.points=old?[]:p.tag==='FP3'?detect(c,p,mapQuad):markers(c)
 let thumb=canvas(110,Math.round(110*c.height/c.width));ctx(thumb).drawImage(c,0,0,thumb.width,thumb.height)
 p.thumb=thumb.toDataURL('image/jpeg');p.blob=await jpeg(c)
 pages.push(p);pages.sort((a,b)=>a.p-b.p);render()
}
async function load(files){
 for(let f of files){
 say('Reading pages…')
 if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){
 const doc=await pdfjs.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false}).promise
 try{
 check(doc.numPages+pages.length<=40,'Maximum 40 sheets.')
 for(let i=1;i<=doc.numPages;i++){
 const page=await doc.getPage(i),base=page.getViewport({scale:1}),viewport=page.getViewport({scale:Math.min(1500/base.width,2200/base.height)})
 const c=canvas(Math.round(viewport.width),Math.round(viewport.height))
 await page.render({canvasContext:ctx(c),viewport}).promise;await add(c);page.cleanup();step(i,doc.numPages,'Reading PDF')
 }
 }finally{await doc.destroy()}
 }else{
 const im=await createImageBitmap(f),s=Math.min(1,1800/im.width,2500/im.height),c=canvas(im.width*s,im.height*s)
 ctx(c).drawImage(im,0,0,c.width,c.height);im.close();await add(c)
 }
 }
 const missing=pages.find(p=>!p.points.length)
 if(missing)await edit(missing)
 say(missing?'Align the highlighted page.':'Review the grids before rebuilding.')
}
for(let id of ['camera','files'])pick(id,busy(load))
$('round').onclick=busy(async()=>{check(!pages.length,'Clear existing scans in Scan & rebuild before testing.');tab(true);$('mode').value='auto';await load([pdf])})
$('clear').onclick=()=>{pages=[];render();say('')}
let baseImage,proofPixels
async function edit(p){
 current=p;points=[...p.points];$('editor').hidden=false;baseImage?.close();baseImage=await createImageBitmap(p.blob)
 proofPixels=null;$('scrub').max=p.size;$('scrub').value=1
 $('view').width=baseImage.width;$('view').height=baseImage.height;draw();$('view').scrollIntoView({block:'center'})
}
function previewCrop(){
 if(!current||points.length!==4)return
 const i=Number($('scrub').value)-1,quad=grid(current,points)[i],out=$('detail')
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 const ratio=current.ratio||Math.max(.25,Math.min(4,dist(quad[0],quad[1])/dist(quad[0],quad[3])))
 out.width=Math.round(540*Math.min(1,ratio));out.height=Math.round(540/Math.max(1,ratio))
 if(!proofPixels){
 const c=canvas(baseImage.width,baseImage.height)
 ctx(c).drawImage(baseImage,0,0);proofPixels=ctx(c).getImageData(0,0,c.width,c.height)
 }
 crop(proofPixels,quad,out)
 $('number').textContent='Frame '+(current.p*current.r*current.c+i+1)+' · '+$('inset').value+'% trim'
}
$('scrub').oninput=previewCrop
$('inset').addEventListener('input',previewCrop)
function draw(){
 const g=ctx($('view'));g.drawImage(baseImage,0,0);g.fillStyle='#f34';g.strokeStyle='#00ef99';g.lineWidth=4
 for(let [x,y] of points)g.fillRect(x-10,y-10,20,20)
 $('proof').hidden=true;$('save').disabled=true
 $('hint').textContent='Page '+(current.p+1)+' · '+(points.length===4?'Check the green outlines.':'Tap '+['top left','top right','bottom right','bottom left'][points.length]+(current.old?' grid corner.':' marker center.'))
 if(points.length===4){
 if(current.tag==='FP3'){
 const fit=mesh(current,points,mapQuad)
 g.fillStyle='#ffab00'
 for(const [a,b] of fit.matches){g.beginPath();g.arc(a,b,6,0,7);g.fill()}
 $('hint').textContent+=' Orange dots show detected grid marks.'
 }
 for(let quad of grid(current,points)){g.beginPath();for(let [x,y] of quad)g.lineTo(x,y);g.closePath();g.stroke()}
 previewCrop();$('proof').hidden=false;$('save').disabled=false
 }
}
$('reset').onclick=()=>{points=[];draw()}
$('view').onclick=busy(e=>{if(points.length===4)return;const b=e.target.getBoundingClientRect();points.push([(e.clientX-b.left)*baseImage.width/b.width,(e.clientY-b.top)*baseImage.height/b.height]);draw()})
$('save').onclick=busy(async()=>{const n=$('count').value;current.points=points;if(current.tag==='FP3')current.hits=mesh(current,points,mapQuad).count;render();$('count').value=n;let next=pages.find(p=>!p.points.length);if(next)await edit(next);else say('Grids confirmed.')})
function crop(source,quad,target){
 const {width:w,height:h}=target,im=ctx(target).createImageData(w,h),map=mapQuad(quad)
 const src=source.data,dst=im.data,W=source.width,H=source.height,pad=Number($('inset').value)/100
 // Bilinear resampling reduces pixel jitter when successive pages are photographed at different angles.
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
 const [a,b]=map(pad+(x+.5)/w*(1-2*pad),pad+(y+.5)/h*(1-2*pad))
 const u=Math.max(0,Math.min(W-1.001,a-.5)),v=Math.max(0,Math.min(H-1.001,b-.5))
 const l=Math.floor(u),t=Math.floor(v),fu=u-l,fv=v-t
 const idx=4*(t*W+l),out=4*(y*w+x)
 for(let ch=0;ch<3;ch++){
 const i=idx+ch,j=i+4*W
 dst[out+ch]=(1-fv)*((1-fu)*src[i]+fu*src[i+4])+fv*((1-fu)*src[j]+fu*src[j+4])
 }
 dst[out+3]=255
 }
 ctx(target).putImageData(im,0,0)
}
$('exportVideo').onclick=busy(async()=>{
 check(pages.length,'Add pages first.');check(pages.every(p=>p.points.length===4),'Confirm every grid first.')
 const a=pages[0],n=number('count',1,600),fps=number('rate',1,30)
 check(!current,'Confirm the open grid before exporting.');if(!a.old)check(pages.length===Math.ceil(a.n/(a.c*a.r)),'Missing pages. Add every page from this set.')
 check(n<=pages.reduce((s,p)=>s+p.size,0),'Too many frames for these sheets.')
 check(window.VideoEncoder,'MP4 needs WebCodecs. Open in recent desktop Chrome or Edge.')
 invalidateMovie()
 const corners=grid(a,a.points)[0],dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
 const ratio=a.ratio||Math.max(.25,Math.min(4,dist(corners[0],corners[1])/dist(corners[0],corners[3])))
 const width=2*Math.round(360*Math.min(1,ratio)),height=2*Math.round(360/Math.max(1,ratio)),frame=canvas(width,height)
 const mux=new Muxer({target:new ArrayBufferTarget(),video:{codec:'avc',width,height},fastStart:'in-memory'})
 let error
 const enc=new VideoEncoder({output:(chunk,meta)=>mux.addVideoChunk(chunk,meta),error:e=>error=e})
 try{
 const config={codec:'avc1.42001f',width,height,bitrate:2500000,framerate:fps}
 check((await VideoEncoder.isConfigSupported(config)).supported,'H.264 unavailable. Use desktop Chrome or Edge.')
 enc.configure(config)
 let i=0
 for(let p of pages){
 const im=await createImageBitmap(p.blob),c=canvas(im.width,im.height);ctx(c).drawImage(im,0,0);im.close()
 const source=ctx(c).getImageData(0,0,c.width,c.height)
 for(let quad of grid(p,p.points)){
 crop(source,quad,frame)
 const stamp=i=>Math.round(i*1000000/fps)
 let vf=new VideoFrame(frame,{timestamp:stamp(i),duration:stamp(i+1)-stamp(i)})
 enc.encode(vf,{keyFrame:i%fps===0});vf.close()
 step(++i,n,'Rebuilding frame');if(enc.encodeQueueSize>6)await enc.flush();await pause()
 if(error)throw error
 if(i===n)break
 }
 if(i===n)break
 }
 await enc.flush();mux.finalize()
 url('movie',new Blob([mux.target.buffer],{type:'video/mp4'}));$('output').src=$('movie').href;$('output').hidden=false;$('movie').scrollIntoView({block:'nearest'});say(n+' frames ready. Save your MP4.')
 }finally{if(enc.state!=='closed')enc.close()}
})
$('author').onclick=$('credit').onclick=()=>{
 $('portrait').src=$('author').querySelector('img').src
 $('about').showModal()
}
