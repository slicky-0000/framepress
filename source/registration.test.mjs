// Run from source with node --test registration.test.mjs. No DOM or image files needed.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const {geometry,mesh}=await import('data:text/javascript;base64,'+fs.readFileSync('registration.js','base64'))
const linear=([[x,y],[r],[,b]])=>(u,v)=>[x+(r-x)*u,y+(b-y)*v]
test('grid fits the two paper sizes and keeps marks outside pictures',()=>{
 for(const letter of [0,1])for(const c of [2,3,4])for(const ratio of [.25,.5625,1,16/9,4]){
 const r=Math.min(10,Math.max(1,Math.floor(((letter?1941:2121)-422)/((1324/c-40)/ratio+60))))
 const {node,cell,dx,dy}=geometry(c,r,letter,ratio)
 for(let i=0;i<c*r;i++){
 const [x,y,w,h]=cell(i),[l,t]=node(i%c,Math.floor(i/c))
 assert.ok(x>=l+19.99&&y>=t+19.99&&x+w<=l+dx-19.99&&y+h<=t+dy-39.99)
 assert.ok(Math.abs(w/h-ratio)<.00001)
 }
 }
})
test('a missing interior registration mark follows neighboring displacements',()=>{
 const page={c:3,r:5,letter:0,ratio:16/9,rings:[]}
 const {node,H,W,cell}=geometry(3,5,0,16/9)
 for(let j=0;j<=5;j++)for(let i=0;i<=3;i++){
 if(j===1&&i===1)continue
 const [x,y]=node(i,j)
 page.rings.push([x+13,y-9,(i%3===0&&j%5===0)?36:26])
 }
 const fit=mesh(page,[[74,74],[W-74,74],[W-74,H-74],[74,H-74]],linear)
 assert.equal(fit.count,23)
 const [x,y,w,h]=cell(0),[a,b]=fit.frame(0)[2]
 assert.ok(Math.abs(x+w+13-a)<.001&&Math.abs(y+h-9-b)<.001)
})
