import http from 'node:http'
import {createReadStream,statSync} from 'node:fs'
import {extname} from 'node:path'
import duel from './api/duel.js'
const types={'.webp':'image/webp','.html':'text/html; charset=utf-8','.js':'text/javascript','.png':'image/png','.mp3':'audio/mpeg'}
const server=http.createServer((req,res)=>{
 const path=req.url.split('?')[0]
 const file=path==='/'?'dist/index.html':'dist'+path
 const type=types[extname(file)]
 if(!['GET','HEAD'].includes(req.method)||!type||!(path==='/'||/^\/media\/[a-zA-Z0-9_.-]+$/.test(path))){
 res.writeHead(404);return res.end()
 }
 const info=statSync(file,{throwIfNoEntry:false})
 if(!info?.isFile()){res.writeHead(404);return res.end()}
 const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
 const start=range?Number(range[1]):0,end=range?.[2]?Math.min(info.size-1,Number(range[2])):info.size-1
 if(start>end){res.writeHead(416,{'Content-Range':'bytes */'+info.size});return res.end()}
 const headers={'Content-Type':type,'Content-Length':end-start+1,'Accept-Ranges':'bytes','Cache-Control':path==='/'?'no-cache':'public, max-age=31536000, immutable'}
 if(range)headers['Content-Range']='bytes '+start+'-'+end+'/'+info.size
 res.writeHead(range?206:200,headers)
 if(req.method==='HEAD')return res.end()
 const stream=createReadStream(file,{start,end})
 res.on('close',()=>stream.destroy());stream.on('error',()=>res.destroy());stream.pipe(res)
})
server.on('upgrade',(req,socket,head)=>{
 if(!['/api/duel','/duel'].includes(req.url))return socket.destroy()
 duel.emit('upgrade',req,socket,head)
})
const port=Number(process.env.PORT||8766),host=process.env.HOST||'127.0.0.1'
server.listen(port,host,()=>console.log('BOLT http://'+host+':'+port))
