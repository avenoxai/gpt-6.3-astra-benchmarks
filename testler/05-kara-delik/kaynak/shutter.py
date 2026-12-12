s=open('v3/scene.js').read().replace('canvas,w,h,scale=1','canvas,w,h,scale=1,shutter=false')
s=s.replace('const pyramid=stage','''const samples=shutter?Array.from({length:4},rt):[]
 const combine=shutter?stage(`varying vec2 v;uniform sampler2D t0,t1,t2,t3;
 void main(){
 gl_FragColor=.25*(texture2D(t0,v)+texture2D(t1,v)+texture2D(t2,v)+texture2D(t3,v));
 }`,Object.fromEntries(samples.map((s,i)=>['t'+i,value(s.texture)]))):null
 const pyramid=stage''')
s=s.replace('function draw(t,offsetA=0,offsetE=0,zoom=1){','function exposure(t,offsetA,offsetE,zoom,tx,ty,target){')
s=s.replace('renderer.setRenderTarget(source);renderer.render(scene,camera)','''uniforms.shift.value.x+=tx*2*vf/h
  uniforms.shift.value.y+=ty*2*vf/h
  renderer.setRenderTarget(target);renderer.render(scene,camera)
  return {az,el}
 }
 function draw(t,offsetA=0,offsetE=0,zoom=1){
  let state
  if(shutter){
   const jitter=[[-.375,-.125],[.125,-.375],[-.125,.375],[.375,.125]]
   for(let i=0;i<4;i++){
     state=exposure(t+(i+.5)*.105/60,offsetA,offsetE,zoom,...jitter[i],samples[i])
   }
   renderer.setRenderTarget(source);renderer.render(combine,camera)
  }else state=exposure(t,offsetA,offsetE,zoom,0,0,source)''')
s=s.replace('return {az,el}\n }\n await','return state\n }\n await')
open('scene.js','w').write(s)
s=open('v3/app.js').read().replace("+params.get('scale')||1)","+params.get('scale')||1,params.has('shutter'))")
open('app.js','w').write(s)
s=open('v3/test.mjs').read()
s="import {WebSocketServer} from 'ws'\n"+s
s=s[:s.index(" if(req.method")]+" if(pathname==='/favicon.ico'){res.writeHead(204);return res.end()}\n"+s[s.index(" const name=pathname"):]
s=s.replace(" }\n }catch(e){if(req.method==='POST')console.error(e);"," }catch(e){")
s=s.replace("server.listen(0,", """const ws=new WebSocketServer({server,perMessageDeflate:false,maxPayload:w*h*4})
ws.on('connection',(socket,req)=>{
 if(req.headers.origin!==base){socket.close();return}
 socket.on('message',async ch=>{
   if(!writer||ch.length!==w*h*4){socket.close();return}
   if(!writer.stdin.write(ch))await once(writer.stdin,'drain')
   socket.send(String(expected++))
 })
})
server.listen(0,""")
s=s.replace("+'&scale='+sc)","+'&scale='+sc+(process.env.SHUTTER?'&shutter':''))")
s=s.replace('const gl=sim.gl','''const sock=new WebSocket(location.origin.replace('http','ws'))
    await new Promise((r,j)=>{sock.onopen=r;sock.onerror=j})
    const gl=sim.gl''')
s=s.replace("if((await (await fetch('/'+i,{method:'POST',body:buf})).text())!=='ok')throw Error('pipe error')","""await new Promise((ok,fail)=>{
        sock.onmessage=e=>+e.data===i?ok():fail(Error('frame mismatch'))
        sock.onclose=()=>fail(Error('pipe closed'))
        sock.send(buf)
      })""")
s=s.replace('},n,fps,+(process','sock.close()\n   },n,fps,+(process')
open('test.mjs','w').write(s)
