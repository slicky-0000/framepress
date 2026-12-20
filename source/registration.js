// FP3 print coordinates are expressed in 1500-unit page widths, independent of DPI.
export function geometry(c,r,letter,ratio){
 const W=1500,H=letter?1941:2121,left=88,top=282,dx=(W-2*left)/c,dy=(H-top-140)/r
 const w=Math.min(dx-40,(dy-60)*ratio),h=w/ratio
 const node=(x,y)=>[left+dx*x,top+dy*y]
 const cell=i=>[left+i%c*dx+(dx-w)/2,top+Math.floor(i/c)*dy+(dy-h)/2-10,w,h]
 return {W,H,dx,dy,node,cell,left,top}
}
export function printGuides(g,box,job){
 const {W,H,node}=box,{p,n,c,r,fps,id,pages,letter}=job
 const black='#101010',first=p*c*r+1,last=Math.min(n,first+c*r-1)
 g.save();g.fillStyle=black
 for(const x of [74,W-74])for(const y of [74,H-74])g.fillRect(x-24,y-24,48,48)
 g.font='bold 63px sans-serif';g.fillText('Framepress',135,117)
 g.font='bold 24px monospace';g.fillText('SHEET  '+String(p+1).padStart(2,'0')+' / '+String(pages).padStart(2,'0'),650,81)
 g.font='24px monospace';g.fillText('FRAMES '+first+'–'+last+' / '+n,650,118)
 g.font='25px sans-serif';g.fillText((letter?'US LETTER':'A4')+'    /    '+c+' × '+r+' grid    /    '+fps+' fps    /    Set '+id,137,173)
 g.fillRect(137,201,978,3)
 g.font='bold 19px monospace';g.fillText('01   DRAW INSIDE THE FRAMES      02   KEEP ALL MARKS CLEAR      03   SCAN FULL PAGE',138,238)
 g.font='bold 22px sans-serif';g.fillText('Framepress  /  FP3',136,H-65)
 g.font='22px sans-serif';g.textAlign='right';g.fillText('Scan & rebuild   •   slicky-0000.github.io/framepress',W-136,H-65)
 for(let y=0;y<=r;y++)for(let x=0;x<=c;x++){
 const [a,b]=node(x,y),size=(x===0||x===c)&&(y===0||y===r)?36:26
 g.fillStyle=black;g.fillRect(a-size/2,b-size/2,size,size)
 g.fillStyle='white';g.fillRect(a-size*.25,b-size*.25,size/2,size/2)
 }
 g.restore()
}
export function caption(g,i,fps,[x,y,w,h]){
 g.save();g.font='bold 18px monospace';g.fillStyle='#151515'
 g.fillText('#'+String(i+1).padStart(3,'0'),x,y+h+24)
 g.font='17px monospace';g.textAlign='right';g.fillText((i/fps).toFixed(2)+' s',x+w,y+h+24)
 g.strokeStyle='#666';g.lineWidth=1
 for(const a of [-1,1])for(const b of [-1,1]){
 const X=x+(a>0?w:0)+a*4,Y=y+(b>0?h:0)+b*4
 g.beginPath();g.moveTo(X-a*11,Y);g.lineTo(X,Y);g.lineTo(X,Y-b*8);g.stroke()
 }
 g.restore()
}
// Use the QR finder orientation before identifying the page and grid corners.
export function upright(c,turn){
 if(!turn)return c
 const out=document.createElement('canvas')
 out.width=turn%2?c.height:c.width;out.height=turn%2?c.width:c.height
 const g=out.getContext('2d')
 g.translate(out.width/2,out.height/2);g.rotate(-turn*Math.PI/2);g.drawImage(c,-c.width/2,-c.height/2)
 return out
}
export function detect(c,page,mapQuad){
 const w=c.width,h=c.height,g=c.getContext('2d'),data=g.getImageData(0,0,w,h).data
 const {W,H,left,top,dx,dy}=geometry(page.c,page.r,page.letter,page.ratio)
 const unit=Math.min(w/W,h/H),dark=new Uint8Array(w*h)
 for(let j=0;j<dark.length;j++)dark[j]=data[j*4]+data[j*4+1]+data[j*4+2]<375
 const stack=new Int32Array(w*h),solid=[],rings=[]
 for(let i=0;i<dark.length;i++){
 if(!dark[i])continue
 let n=1,l=w,r=0,t=h,b=0;stack[0]=i;dark[i]=0
 for(let a=0;a<n;a++){
 const j=stack[a],x=j%w,y=Math.floor(j/w)
 l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
 for(let k of [j-1,j+1,j-w,j+w])if(dark[k]){stack[n++]=k;dark[k]=0}
 }
 const width=r-l+1,height=b-t+1,s=Math.sqrt(width*height),fill=n/(width*height)
 if(s<12*unit||s>83*unit||width/height<.53||width/height>1.88||fill<.34)continue
 const X=(l+r+1)/2,Y=(t+b+1)/2
 const bright=(a,b)=>{let k=4*(Math.floor(b)*w+Math.floor(a));return data[k]+data[k+1]+data[k+2]>420}
 if(!bright(X,Y)){
 if(fill>.58&&s>=30*unit)solid.push([X,Y,s])
 }else if(s<=57*unit&&fill<.89){
 const checks=[[1,0],[-1,0],[0,1],[0,-1]]
 if(checks.every(([a,b])=>!bright(X+a*width*.34,Y+b*height*.34)&&bright(X+a*width*.58,Y+b*height*.58)))rings.push([X,Y,s])
 }
 }
 const ends=[[0,0],[1,0],[1,1],[0,1]]
 function extremes(pool,min){
 return ends.map(([i,j])=>pool.filter(([x,y,s])=>s>min*unit&&Math.abs(x/w-i)<.32&&Math.abs(y/h-j)<.35)
 .sort(([a,b],[d,e])=>Math.hypot(a-i*w,b-j*h)-Math.hypot(d-i*w,e-j*h))[0])
 }
 const candidates=[]
 const outside=extremes(solid,0),inside=extremes(rings,20)
 if(outside.every(Boolean))candidates.push(outside.map(([x,y])=>[x,y]))
 if(inside.every(Boolean)){
 const m=mapQuad(inside)
 candidates.push(ends.map(([i,j])=>m(((i?W-74:74)-left)/(dx*page.c),((j?H-74:74)-top)/(dy*page.r))))
 }
 page.rings=rings
 let best=[],score=-1
 for(const pts of candidates){
 const fit=mesh(page,pts,mapQuad)
 if(fit.count>score){score=fit.count;best=pts}
 }
 page.hits=Math.max(0,score)
 return score>=Math.ceil((page.c+1)*(page.r+1)*.55)?best:[]
}
export function mesh(page,points,mapQuad){
 const {c,r,letter,ratio,rings}=page,box=geometry(c,r,letter,ratio)
 const {W,H,node,dx,dy,cell}=box
 const map=mapQuad(points),base=(x,y)=>map((x-74)/(W-148),(y-74)/(H-148))
 const nodes=[],matches=[],offsets=[]
 for(let j=0;j<=r;j++)for(let i=0;i<=c;i++){
 const [x,y]=node(i,j),[a,b]=base(x,y),[m,k]=base(x+1,y),[u,v]=base(x,y+1)
 const scale=Math.sqrt(Math.abs((m-a)*(v-b)-(k-b)*(u-a)))
 const nominal=(i===0||i===c)&&(j===0||j===r)?36:26
 let winner,dist=Math.min(75,dx*.35,dy*.4)*scale
 for(const [X,Y,s] of rings){
 const size=s/(nominal*scale),d=Math.hypot(X-a,Y-b)
 if(d<dist&&size>.63&&size<1.62){dist=d;winner=[X,Y]}
 }
 offsets.push(winner?[winner[0]-a,winner[1]-b]:null)
 nodes.push(winner||[a,b])
 if(winner)matches.push(winner)
 }
 // Interpolate missing displacements from neighbors on the same row or column.
 // If no pair brackets a missing mark, retain the page-level perspective estimate.
 for(let n=0;n<nodes.length;n++){
 if(offsets[n])continue
 const pairs=[],i=n%(c+1),j=Math.floor(n/(c+1))
 if(i>0&&i<c)pairs.push([offsets[n-1],offsets[n+1]])
 if(j>0&&j<r)pairs.push([offsets[n-c-1],offsets[n+c+1]])
 const neighbors=pairs.filter(([a,b])=>a&&b).flat()
 if(neighbors.length)for(let axis of [0,1])nodes[n][axis]+=neighbors.reduce((s,d)=>s+d[axis],0)/neighbors.length
 }
 function frame(i){
 const j=Math.floor(i/c),k=i%c,index=j*(c+1)+k
 const local=mapQuad([nodes[index],nodes[index+1],nodes[index+c+2],nodes[index+c+1]])
 const [x,y,w,h]=cell(i),[a,b]=node(k,j)
 return [[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(([s,t])=>local((s-a)/dx,(t-b)/dy))
 }
 return {frame,count:matches.length,matches}
}
