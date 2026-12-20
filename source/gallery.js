const el=id=>document.getElementById(id)
const reel=el('reel'),lightbox=el('lightbox')
const works=[
 ['Flight','Paper swallow against a painted orange sun',6],
 ['Nightfall','A full moon above a mountain ridge',0],
 ['In bloom','Red poppy and sweeping ink strokes',2],
 ['Cutaway','Black and white eye through torn blue paper',3],
 ['Freefall','A diver on orange paper',1],
 ['After antiquity','Classical sculpture with a streak of hot pink',5],
 ['Hang time','Skateboarder suspended against turquoise paper',4]
]
const mod=(x,n)=>(x%n+n)%n
function paint(node,index){
 const [name,alt,tile]=works[index]
 node.className='print '+(tile===6?'bird':'')
 node.style.backgroundPosition=tile===6?'66% center':((tile%3)*49.5+.5)+'% '+(tile<3?1:99)+'%'
 node.setAttribute('aria-label',alt)
 return name
}
const cards=works.concat(works).map((_,i)=>{
 const item=document.createElement('div'),art=document.createElement('div')
 item.className='piece';item.dataset.id=i;item.setAttribute('aria-hidden','true')
 paint(art,i%works.length);item.append(art);reel.append(item);return item
})
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let x=0,speed=0,target=null,paused=motion.matches,visible=false,drag=null,opened=0,frame,last=0
let pitch,span
function draw(){
 cards.forEach((item,i)=>{
 const t=mod(i-x+cards.length/2,cards.length)-cards.length/2
 const slope=t*pitch/Math.max(span,520)
 item.style.transform='translate3d(calc(-50% + '+(t*pitch)+'px),calc(-50% - '+(slope*slope*pitch*.32)+'px),0) rotate('+(-slope*12)+'deg)'
 })
}
function measure(){
 span=reel.offsetWidth/2
 pitch=cards[0].offsetWidth+Math.min(24,Math.max(12,span*.026))
 draw()
}
function tick(time){
 frame=null
 const dt=Math.min(.045,(time-last)/1000);last=time
 if(!visible||document.hidden||lightbox.open||drag)return
 if(target!==null){
 x+=(target-x)*(motion.matches?1:1-Math.exp(-dt*12))
 if(Math.abs(target-x)<.001){x=target;target=null}
 }else if(!paused||speed){
 x+=dt*((paused?0:.135)+speed)
 speed*=Math.exp(-dt*4)
 if(Math.abs(speed)<.008)speed=0
 }else return
 draw();schedule()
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
 opened=mod(index,works.length)
 el('artname').textContent=paint(el('artwork'),opened)
 if(!lightbox.open)lightbox.showModal()
}
el('prev').onclick=()=>advance(-1);el('next').onclick=()=>advance(1)
el('play').onclick=()=>playback(!paused)
el('leftArt').onclick=()=>open(opened-1);el('rightArt').onclick=()=>open(opened+1)
lightbox.onclose=schedule
lightbox.onkeydown=e=>{if(e.key==='ArrowLeft')open(opened-1);if(e.key==='ArrowRight')open(opened+1)}
reel.onkeydown=e=>{
 if(e.key==='ArrowLeft')advance(-1)
 if(e.key==='ArrowRight')advance(1)
 if(e.key==='Enter'){e.preventDefault();open(Math.round(target??x))}
 if(e.key===' '){e.preventDefault();playback(!paused)}
}
reel.onpointerdown=e=>{
 if(e.button!==0||drag)return
 reel.setPointerCapture(e.pointerId)
 drag={id:e.pointerId,card:e.target.closest('.piece'),start:e.clientX,last:e.clientX,time:e.timeStamp,moved:false}
 speed=0;target=null
}
reel.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const dx=(drag.last-e.clientX)/pitch
 if(Math.abs(e.clientX-drag.start)>5)drag.moved=true
 speed=Math.max(-5,Math.min(5,dx*1000/Math.max(12,e.timeStamp-drag.time)))
 x+=dx;drag.last=e.clientX;drag.time=e.timeStamp;draw()
}
reel.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 const {card,moved,time}=drag;drag=null
 if(motion.matches||e.timeStamp-time>90||!moved)speed=0
 if(!moved&&card)open(Number(card.dataset.id))
 schedule()
}
reel.onlostpointercapture=()=>{if(drag){drag=null;speed=0;schedule()}}
motion.onchange=()=>playback(motion.matches)
document.addEventListener('visibilitychange',schedule)
new ResizeObserver(measure).observe(reel)
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule()}).observe(reel)
measure();playback(paused)
el('scanStart').onclick=()=>el('scan').click()
