require("fs").mkdirSync("site",{recursive:true})
const fs=require('fs'),es=require('esbuild')
const code=es.buildSync({entryPoints:['app.js'],bundle:true,write:false,minify:true,format:'iife',define:{'import.meta.url':'location.href'},legalComments:'inline'}).outputFiles[0].text
fs.writeFileSync('site/index.html',fs.readFileSync('template.html','utf8').replace('/*APP*/',()=>code.replace(/<\/script/gi,'<\\/script')))
const notices=['pdfjs-dist/LICENSE','pdf-lib/LICENSE.md','@pdf-lib/standard-fonts/LICENSE.md','@pdf-lib/upng/LICENSE','qrcode/license','jsqr/LICENSE','mp4-muxer/LICENSE','tslib/LICENSE.txt','pako/LICENSE','dijkstrajs/LICENSE.md'].map(path=>path+'\n'+fs.readFileSync('node_modules/'+path,'utf8')).join('\n\n')
const out='site/index.html'
fs.appendFileSync(out,'\n<!--\n'+notices.replace(/--/g,'- -')+'\n-->')
