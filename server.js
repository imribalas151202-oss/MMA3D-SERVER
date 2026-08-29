const http=require('http'),fs=require('fs'),path=require('path'),WebSocket=require('ws');
const rooms=new Map();
const server=http.createServer((req,res)=>{let p=req.url==='/'?'/index.html':req.url;let f=path.join(__dirname,'public',p);if(!f.startsWith(path.join(__dirname,'public')))return res.writeHead(403).end();fs.readFile(f,(e,d)=>{if(e)return res.writeHead(404).end('Not found');let ext=path.extname(f);let ct=ext==='.js'?'text/javascript':ext==='.css'?'text/css':'text/html';res.writeHead(200,{'Content-Type':ct});res.end(d)})});
const wss=new WebSocket.Server({server});
function code(){let s='';do{s=Math.random().toString(36).slice(2,7).toUpperCase()}while(rooms.has(s));return s}
wss.on('connection',ws=>{ws.on('message',raw=>{let m;try{m=JSON.parse(raw)}catch{return}
 if(m.type==='create'){let c=code();rooms.set(c,[ws]);ws.room=c;ws.id=0;ws.send(JSON.stringify({type:'room',code:c,id:0,players:1}));}
 if(m.type==='join'){let r=rooms.get(m.code?.toUpperCase());if(!r||r.length>=2)return ws.send(JSON.stringify({type:'error',msg:'Room not found or full'}));r.push(ws);ws.room=m.code.toUpperCase();ws.id=1;r.forEach((p,i)=>p.send(JSON.stringify({type:'room',code:ws.room,id:p.id??i,players:r.length})))}
 if(m.type==='state'&&ws.room){let r=rooms.get(ws.room)||[];r.forEach(p=>{if(p!==ws&&p.readyState===1)p.send(JSON.stringify({...m,type:'remote',from:ws.id}))})}
 if(m.type==='ready'&&ws.room){let r=rooms.get(ws.room)||[];ws.ready=true;if(r.length===2&&r.every(x=>x.ready))r.forEach(p=>p.send(JSON.stringify({type:'start'})))}
 });ws.on('close',()=>{if(ws.room){let r=rooms.get(ws.room)||[];let nr=r.filter(x=>x!==ws);if(nr.length)nr.forEach(p=>p.send(JSON.stringify({type:'left'})));if(nr.length)rooms.set(ws.room,nr);else rooms.delete(ws.room)}})});
server.listen(process.env.PORT||3000,()=>console.log('MMA 3D running'));
