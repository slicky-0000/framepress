const el=id=>document.getElementById(id)
const reel=el('reel'),lightbox=el('lightbox')
// Frame 12 is the separate standing portrait on the 1878 plate.
const works=Array.from({length:11},(_,i)=>'Frame '+String(i+1).padStart(2,'0'))
const mod=(x,n)=>(x%n+n)%n
const originals=[]
let flipTimer
function paint(node,index){
 if(!tiles.length)return works[index]
 const g=node.getContext('2d')
 g.clearRect(0,0,node.width,node.height)
 g.drawImage(tiles[index],0,0)
 node.setAttribute('aria-label','Sallie Gardner galloping, '+works[index])
 return works[index]
}
function show(index){
 opened=mod(index,works.length)
 el('artname').textContent=paint(el('artwork'),opened)
}
function flip(on){
 clearInterval(flipTimer)
 flipTimer=on?setInterval(()=>show(opened+1),200):null
 el('animate').textContent=on?'Pause sequence':'Play sequence'
}
el('animate').onclick=()=>flip(!flipTimer)
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let x=0,speed=0,target=null,paused=motion.matches,visible=false,drag=null,opened=0,frame,last=0
const paper=document.createElement('canvas'),ctx=paper.getContext('2d')
paper.setAttribute('aria-hidden','true')
reel.append(paper)
const cut=document.createElement('canvas'),mask=cut.getContext('2d')
let width,height,pitch,rise,scale,printW,printH,current=-1,tiles=[],pieces=[]
let pointer=null,trail=[],lastMark=0
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))

// Cache the edges in print coordinates so the paper fibres travel with the art.
function random(seed){
 return ()=>{seed=Math.imul(1664525,seed)+1013904223|0;return (seed>>>0)/4294967296}
}
function rough(rand,n,amount){
 const offsets=Array(n+1).fill(0)
 function divide(a,b,s){
   if(b-a<2)return
   const mid=(a+b)>>1
   offsets[mid]=(offsets[a]+offsets[b])/2+(rand()-.5)*s
   divide(a,mid,s*.68);divide(mid,b,s*.68)
 }
 divide(0,n,amount)
 return offsets
}
// Printed plate coordinates in the Library of Congress 1024px reference.
const starts=[[45,50],[279,49],[512,47],[746,45],[47,202],[280,201],[512,200],[747,197],[47,355],[281,353],[513,351]]
const inks=['#2551eb','#ff5526','#e5e153','#f44288','#2958de','#ff522e','#2257ea','#ef4782','#d7dc26','#ff5120','#2442bd']
function makePrint(img,id){
 const [u,v]=starts[id],rand=random(997*id+781)
 const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true})
 c.width=720;c.height=540
 const naked=document.createElement('canvas')
 naked.width=c.width;naked.height=c.height
 const n=naked.getContext('2d')
 n.fillStyle='#e7c994';n.fillRect(0,0,720,540)
 n.drawImage(img,u*3,v*3,665,421,13,50,670,426)
 originals[id]=naked
 const scan=n.getImageData(0,0,720,540).data
 const ink=inks[id],white='#faf4e0',dark='#191710'
 g.fillStyle=white;g.fillRect(0,0,720,540)
 // A dry marker line is a bundle of irregular, partly transparent strokes.
 function stroke(points,color,size,opacity=1){
   g.save()
   g.lineJoin='round'
   g.lineCap=size>40?'butt':'round'
   const p=new Path2D()
   for(let j=0;j<points.length-1;j++){
     const [ax,ay]=points[j],[bx,by]=points[j+1]
     const len=Math.max(2,Math.ceil(Math.hypot(ax-bx,ay-by)/6))
     for(let k=0;k<len;k++){
       const t=k/len
       p.lineTo(ax+(bx-ax)*t+rand()*3,ay+(by-ay)*t+rand()*3)
     }
   }
   p.lineTo(...points.at(-1))
   g.strokeStyle=color
   g.lineWidth=size*.89;g.globalAlpha=opacity*.8;g.stroke(p)
   for(let i=0;i<14;i++){
     g.save()
     g.translate((rand()-.5)*size*.74,(rand()-.5)*size)
     g.lineWidth=Math.max(1,size*.105*rand())
     g.globalAlpha=opacity*(.15+.6*rand());g.stroke(p)
     g.restore()
   }
   g.restore()
 }
 function loop(cx,cy,rx,ry,color,pen){
   const offset=rand()*4
   stroke(Array.from({length:61},(_,j)=>{
     const a=j*.115+offset
     return [cx+Math.cos(a)*rx*(1+.03*Math.cos(5*a))+j*.22,cy+Math.sin(a)*ry+j*.15+Math.cos(a)*10]
   }),color,pen)
 }
 const head=[385,399,420,425,405,414,424,411,417,414,420][id]
 const kind=id%6
 if(kind===0){
   for(let i=0;i<6;i++)stroke([[-32,438-i*50],[214,343-i*47],[512,237-i*44],[742,153-i*54]],ink,64,.85)
 }else if(kind===1){
   g.fillStyle=ink;g.fillRect(0,0,720,540)
   g.fillStyle=white;g.beginPath();g.arc(head,132,119,0,Math.PI*2);g.fill()
   loop(head,132,121,119,white,14)
 }else if(kind===2){
   for(let i=0;i<13;i++)stroke([[-40+i*55,485+35*rand()],[i*58+75,205+78*rand()]],ink,63)
   loop(320,290,287,120,dark,3)
 }else if(kind===3){
   for(let i=0;i<7;i++)stroke([[60+rand()*70,117+i*39],[300,134+i*34],[617+rand()*48,105+i*35]],ink,47)
   stroke([[55,445],[300,400],[638,379]],'#ff6033',22)
 }else if(kind===4){
   g.fillStyle=ink;g.fillRect(0,0,720,540)
   for(let j=0;j<26;j++){
     const a=j*Math.PI/13
     stroke([[368,263],[368+Math.cos(a)*(210+rand()*210),263+Math.sin(a)*(235+rand()*166)]],white,7+rand()*20)
   }
 }else{
   for(let i=0;i<10;i++)stroke([[186+i*32,493],[286+i*32,40+rand()*60]],ink,53)
   loop(head,150,99,105,dark,4)
 }
 // Preserve the emulsion, fine measurement grid and grain in the scan.
 const print=g.getImageData(0,0,720,540),buf=print.data
 for(let y=0;y<540;y++)for(let x=0;x<720;x++){
   const k=(y*720+x)*4
   let tone=clamp((scan[k+1]-88)/111,0,1)
   if(x<14||x>681||y<50||y>475)tone=.995
   const fleck=rand()
   const grain=(rand()+rand()-1)*36+(fleck<.012?-65:fleck>.99?57:0)
   for(let j=0;j<3;j++)buf[k+j]=17+tone*(buf[k+j]-17)+grain
 }
 g.putImageData(print,0,0)
 const chalk=kind===0?'#ffed52':kind===2?'#f04820':white
 if(kind===3||kind===0){
   loop(head,122,55,59,chalk,6)
   loop(head-8,130,63,63,chalk,3)
 }else if(kind===1||kind===4){
   stroke([[72,218],[157,190],[125,214],[302,184]],chalk,7)
   stroke([[56,259],[179,237],[128,266],[308,229]],chalk,4)
   stroke([[180,311],[348,261]],chalk,7)
 }else{
   stroke([[head-45,91],[head-76,44],[head-31,68],[head-11,23],[head+5,68],[head+59,38],[head+31,94]],chalk,9)
 }
 for(let i=0;i<4;i++)stroke([[55+rand()*130,425+i*10],[258,422+i*10],[420+rand()*210,415+i*12]],id%2?white:dark,2+rand()*3,.84)
 g.fillStyle=kind===4?white:dark;g.font='bold 19px Consolas,monospace'
 g.fillText('FP  /  '+String(id+1).padStart(2,'0'),50,38)
 // Frayed print margins.
 g.globalCompositeOperation='destination-in'
 const path=new Path2D(),corners=[[12,14],[708,12],[709,526],[13,528]]
 for(let i=0;i<4;i++){
   const [a,b]=corners[i],[u,v]=corners[(i+1)%4],edge=rough(rand,512,18)
   for(let k=0;k<=512;k++){
     const f=k/512,noise=clamp(edge[k]+(rand()-.5)*4,-10,10)
     path.lineTo(a+(u-a)*f+(i%2?noise:0),b+(v-b)*f+(i%2?0:noise))
   }
 }
 path.closePath();g.fill(path)
 return c
}
async function loadPrints(){
 const img=el('plate')
 await img.decode()
 tiles=works.map((_,id)=>makePrint(img,id))
 draw()
 if(lightbox.open)show(opened)
}
function measure(){
 width=reel.clientWidth;height=reel.clientHeight
 if(!width||!height)return
 scale=Math.min(2,devicePixelRatio||1,3600/width)
 paper.width=Math.round(width*scale);paper.height=Math.round(height*scale)
 const narrow=width<=680
 printH=height*(narrow ? .81:.775)
 printW=printH*4/3
 rise=height*(narrow ? .037 : width<970 ? .095 : .175)
 pitch=printW*(narrow ? .85 : .89)
 pointer=null;trail=[]
 draw()
}
function draw(){
 const index=mod(Math.round(x),works.length)
 if(current!==index){
   current=index
   el('number').textContent=String(index+1).padStart(2,'0')
 }
 if(!tiles.length||!width)return
 ctx.setTransform(scale,0,0,scale,0,0)
 ctx.clearRect(0,0,width,height)
 pieces=[]
 const span=width/2
 const count=Math.ceil(span/pitch)+2
 for(let i=Math.floor(x)-count;i<=Math.floor(x)+count;i++){
   const dx=(i-x)*pitch
   if(Math.abs(dx)>span+printW)continue
   const slope=-2*rise*dx/(span*span)
   const angle=Math.atan(slope)
   const cx=span+dx+printW*.05,cy=height-printH*.545-rise*(dx/span)**2
   const id=mod(i,works.length)
   const w=printW/Math.cos(angle)
   pieces.push({cx,cy,angle,id,w})
   drawTile(ctx,pieces[pieces.length-1])
 }
 if(pointer||trail.length)reveal(performance.now())
}
function drawTile(context,{cx,cy,angle,id,w}){
 context.save()
 context.translate(cx,cy)
 context.rotate(angle)
 context.drawImage((context===mask?originals:tiles)[id],-w/2,-printH/2,w,printH)
 context.restore()
}
function hit(px,py){
 for(let i=pieces.length-1;i>=0;i--){
   const {cx,cy,angle,id,w}=pieces[i],co=Math.cos(angle),si=Math.sin(angle)
   if(Math.abs((px-cx)*co+(py-cy)*si)<w*.47&&Math.abs((py-cy)*co-(px-cx)*si)<printH*.485)return id
 }
 return null
}
function localPoint(e){
 const b=reel.getBoundingClientRect()
 return {u:e.clientX-b.left,v:e.clientY-b.top}
}

// Grow and heal small, overlapping tears. Use the print already on screen
// as the source for the enlarged layer, keeping it in sync during playback.
function hole(seed){
 const rand=random(seed)
 const path=new Path2D(),edge=rough(rand,256,.44)
 for(let j=0;j<=256;j++){
   const a=j*Math.PI/128,r=1+edge[j]+(rand()-.5)*.046
   path.lineTo(Math.cos(a)*r,Math.sin(a)*r*.88)
 }
 path.closePath()
 return path
}
const shapes=Array.from({length:9},(_,i)=>hole(17+i*31))
let serial=0
function follow(e){
 if(motion.matches||drag||e.pointerType==='touch'||lightbox.open)return
 const p=localPoint(e)
 if(hit(p.u,p.v)===null){leave();return}
 const now=performance.now()
 if(!pointer)pointer={...p,start:now}
 if(Math.hypot(pointer.u-p.u,pointer.v-p.v)>6&&now-lastMark>22){
   trail.push({...pointer,birth:now,shape:shapes[++serial%shapes.length]})
   lastMark=now
 }
 Object.assign(pointer,p)
 drawSoon()
}
function leave(){
 if(!pointer)return
 trail.push({...pointer,birth:performance.now(),shape:shapes[0]})
 pointer=null
 drawSoon()
}
let effectDirty=false
function drawSoon(){effectDirty=true;schedule()}
function reveal(now){
 trail=trail.filter(p=>now-p.birth<520)
 if(!pointer&&!trail.length)return
 const radius=clamp(printH*.34,46,119)
 const marks=trail.map(p=>({...p,r:radius*(1-(now-p.birth)/520)**1.6*Math.min(1,(p.birth-p.start)/130)}))
 if(pointer)marks.push({...pointer,shape:shapes[0],r:radius*(1-(1-clamp((now-pointer.start)/155,0,1))**3)})
 const focus=pointer||marks[marks.length-1]
 const margin=radius*1.6
 const left=Math.max(0,Math.min(...marks.map(p=>p.u))-margin)
 const top=Math.max(0,Math.min(...marks.map(p=>p.v))-margin)
 const right=Math.min(width,Math.max(...marks.map(p=>p.u))+margin)
 const bottom=Math.min(height,Math.max(...marks.map(p=>p.v))+margin)
 const cw=Math.ceil((right-left)*scale/128)*128,ch=Math.ceil((bottom-top)*scale/128)*128
 if(cut.width!==cw||cut.height!==ch){cut.width=cw;cut.height=ch}
 mask.setTransform(1,0,0,1,0,0);mask.clearRect(0,0,cw,ch)
 const border=new Path2D()
 for(const m of marks){
   if(m.r<1)continue
   border.addPath(m.shape,new DOMMatrix([m.r,0,0,m.r,m.u,m.v]))
 }
 mask.setTransform(scale,0,0,scale,-left*scale,-top*scale)
 mask.save()
 mask.clip(border)
 const zoom=1.12
 mask.translate(focus.u*(1-zoom),focus.v*(1-zoom))
 mask.scale(zoom,zoom)
 for(const piece of pieces){
   if(piece.cx+piece.w>left&&piece.cx-piece.w<right)drawTile(mask,piece)
 }
 mask.restore()
 ctx.save()
 ctx.globalCompositeOperation='source-atop'
 ctx.lineJoin='round'
 ctx.lineWidth=clamp(radius*.085,4,9)
 ctx.fillStyle=ctx.strokeStyle='#f9efde'
 ctx.fill(border)
 ctx.stroke(border)
 ctx.drawImage(cut,left,top,cw/scale,ch/scale)
 ctx.restore()
 if(trail.length||(pointer&&now-pointer.start<155))effectDirty=true
}

function tick(time){
 frame=null
 const dt=Math.min(.045,(time-last)/1000);last=time
 if(!visible||document.hidden||lightbox.open||drag)return
 const moving=target!==null||!paused||speed
 if(target!==null){
 x+=(target-x)*(motion.matches?1:1-Math.exp(-dt*12))
 if(Math.abs(target-x)<.001){x=target;target=null}
 }else if(!paused||speed){
 x+=dt*((paused?0:.105)+speed)
 speed*=Math.exp(-dt*4)
 if(Math.abs(speed)<.008)speed=0
  }else if(!effectDirty)return
 effectDirty=false
 draw()
 if(moving||effectDirty)schedule()
}
function schedule(){if(!frame)frame=requestAnimationFrame(tick)}
function playback(stop){
 paused=stop;speed=0
 el('play').setAttribute('aria-label',paused?'Play gallery':'Pause gallery')
 el('play').querySelector('path').setAttribute('d',paused?'M7 5L19 12 7 19Z':'M9 6v12m6-12v12')
 schedule()
}
function advance(by){playback(true);target=Math.round(target??x)+by;schedule()}
function open(index){
 pointer=null;trail=[];draw()
 flip(false);show(index)
 if(!lightbox.open)lightbox.showModal()
}
el('study').onclick=()=>{open(Math.round(x));flip(true)}
el('prev').onclick=()=>advance(-1);el('next').onclick=()=>advance(1)
el('play').onclick=()=>playback(!paused)
el('leftArt').onclick=()=>open(opened-1);el('rightArt').onclick=()=>open(opened+1)
lightbox.onclose=()=>{flip(false);schedule()}
lightbox.onkeydown=e=>{if(e.key==='ArrowLeft')open(opened-1);if(e.key==='ArrowRight')open(opened+1)}
reel.onkeydown=e=>{
 if(e.key==='ArrowLeft')advance(-1)
 if(e.key==='ArrowRight')advance(1)
 if(e.key==='Enter'){e.preventDefault();open(Math.round(target??x))}
 if(e.key===' '){e.preventDefault();playback(!paused)}
}
reel.onpointerdown=e=>{
 if(e.button!==0||drag)return
 pointer=null;trail=[];draw()
 const {u,v}=localPoint(e)
 reel.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,card:hit(u,v),start:e.clientX,last:e.clientX,time:e.timeStamp,moved:false}
 speed=0;target=null
}
reel.onpointerleave=leave
reel.onpointermove=e=>{
 if(!drag){follow(e);return}
 if(drag.id!==e.pointerId)return
 const dx=(drag.last-e.clientX)/pitch
 if(Math.abs(e.clientX-drag.start)>5)drag.moved=true
 speed=Math.max(-5,Math.min(5,dx*1000/Math.max(12,e.timeStamp-drag.time)))
 x+=dx;drag.last=e.clientX;drag.time=e.timeStamp;draw()
}
reel.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const {card,moved,time}=drag;drag=null
 if(motion.matches||e.timeStamp-time>90||!moved)speed=0
 if(!moved&&card!==null)open(card)
 schedule()
}
reel.onlostpointercapture=()=>{if(drag){drag=null;speed=0;schedule()}}
motion.onchange=()=>{pointer=null;trail=[];draw();playback(motion.matches)}
document.addEventListener('visibilitychange',schedule)
new ResizeObserver(measure).observe(reel)
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(reel)
measure();loadPrints();playback(paused)
el('scanStart').onclick=()=>el('scan').click()
