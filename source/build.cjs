require("fs").mkdirSync("site",{recursive:true})
const fs=require('fs'),es=require('esbuild')
const css=fs.readFileSync('style.css','utf8').replace(/url[(]([a-z]+[.](woff2|webp))[)]/g,(_,file,type)=>'url(data:'+(type==='woff2'?'font/woff2':'image/webp')+';base64,'+fs.readFileSync('assets/'+file,'base64')+')')
const code=es.buildSync({entryPoints:['app.js'],bundle:true,write:false,minify:true,format:'iife',define:{'import.meta.url':'location.href'},legalComments:'inline'}).outputFiles[0].text
fs.writeFileSync('site/index.html',fs.readFileSync('template.html','utf8').replace('PLATE_FILE',()=> 'data:image/jpeg;base64,'+fs.readFileSync('assets/muybridge.jpg','base64')).replaceAll('PORTRAIT_FILE',()=> 'data:image/png;base64,'+fs.readFileSync('assets/josiah.png','base64')).replace('/*CSS*/',()=>css).replace('/*APP*/',()=>code.replace(/<\/script/gi,'<\\/script')))
const notices=fs.readFileSync('assets/fonts.txt','utf8')+'\n'+['pdfjs-dist/LICENSE','pdf-lib/LICENSE.md','@pdf-lib/standard-fonts/LICENSE.md','@pdf-lib/upng/LICENSE','qrcode/license','jsqr/LICENSE','mp4-muxer/LICENSE','tslib/LICENSE.txt','pako/LICENSE','dijkstrajs/LICENSE.md'].map(path=>path+'\n'+fs.readFileSync('node_modules/'+path,'utf8')).join('\n\n')
const out='site/index.html'
fs.appendFileSync(out,'\n<!--\n'+notices.replace(/--/g,'- -')+'\n-->')
