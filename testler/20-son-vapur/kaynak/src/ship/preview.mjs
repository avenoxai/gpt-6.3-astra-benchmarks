// Run from the project root with the installed Chrome. Does not touch the running game.
import { chromium } from 'playwright-core'
import {createServer} from 'vite'
import {writeFileSync, mkdirSync} from 'node:fs'
const port=5941
const out=process.argv[2]??'/tmp/sonv-ship'
const source=process.argv[3]??'/src/ferry.ts'
const width=Number(process.env.WIDTH)||1280
const shots=(process.env.SHOTS||'').split(',').filter(Boolean).map(Number)
mkdirSync(out,{recursive:true})
const app=await createServer({cacheDir:'node_modules/.vite-ship',server:{port,host:'127.0.0.1',strictPort:true},optimizeDeps:{noDiscovery:true,include:[]}})
await app.listen()
let browser
try{
  browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal']})
  const page=await browser.newPage({viewport:{width,height:width*9/16}})
  page.on('console',m=>console.log(m.text()))
  page.on('pageerror',console.error)
  await page.route('**/favicon.ico',r=>r.fulfill({status:204}))
  await page.goto('http://127.0.0.1:'+port+'/BRIEF.md')
  const pts=[
    [24.6,6,6,0,4,0,35],
    [0,12.8,31,0,3.1,-6,42],
    [0,6.14,-3.86,0,5.978,-4.86,63],
    [4.15,1.28,-1.32,3,1.28,-1.32,40],
    [-6,6,-25,0,4,0,38],
    [4.9,5,15,0,2.83,9.6,49],
    [4.5,2,6.7,2.81,1.26,4.23,43],
    [.16,5.92,-4.3,.62,5.768,-5.14,39],
    [-5,8.25,11,0,5.8,5.4,42],
    [-.84,5.89,-4.9,-1.36,5.54,-5.365,35],
    [-3.6,3.4,13.7,0,1.74,10.31,56],
    [1.7,6.5,6.9,0,6.36,3.5,58],
    [-4.8,.3,8.8,-1,3.4,6.3,64],
    [2.4,3.15,9.92,1.94,3.2,5.64,68],
    [-4.88,1.47,-9.19,-.94,1.47,-8.324,43],
    [.47,1.42,17.42,0,1.51,11.404,37],
    [7.6,11.7,31.6,1.33,3.6,-6.5,50],
    [0,6.14,-3.86,0,5.96,-2.4,63]
  ]
  await page.evaluate(async({width,source})=>{
    const T=await import('/node_modules/three/build/three.module.js')
    const {createFerry}=await import(source)
    const {lighting}=await import('/src/light.ts')
    const {atmosphere}=await import('/src/dome.ts')
    const {state}=await import('/src/sim.ts')
    const t0=performance.now()
    const ferry=createFerry()
    console.log('build',Math.round(performance.now()-t0)+'ms')
    const scene=new T.Scene(),g=state()
    g.n=111
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    renderer.setSize(width,width*9/16)
    const rig=lighting(renderer,scene,new T.Group(),ferry.root,new URLSearchParams('cinema'))
    const env=atmosphere(scene,rig)
    scene.add(ferry.root)
    window.getFrame=([x,y,z,a,b,c,fov],t=1.85,speed=10,rudder=.57,heading=-.62,wx=-1.62,wz=-6.4,dock=0)=>{
      const camera=new T.PerspectiveCamera(fov,16/9,.015,1700)
      camera.position.set(x,y,z)
      camera.lookAt(a,b,c)
      g.n=Math.round(t*60)
      ferry.update(t,speed,rudder,heading,wx,wz,dock)
      rig.update(g)
      env(g,camera)
      renderer.render(scene,camera)
      console.log(JSON.stringify(renderer.info.render))
      return renderer.domElement.toDataURL('image/jpeg',.969)
    }
  },{width,source})
  for(const [i,p] of pts.entries()){
    if(shots.length&&!shots.includes(i))continue
    const frame=await page.evaluate(p=>window.getFrame(p),p)
    writeFileSync(out+'/'+String(i).padStart(2,'0')+'.jpg',Buffer.from(frame.split(',')[1],'base64'))
  }
  if(process.env.MOTION){
    for(let i=0;i<96;i++){
      const frame=await page.evaluate(({pts,i})=>{
        const t=i/24,q=i<32?pts[5].slice():i<64?pts[2].slice():pts[6].slice()
        q[0]+=i<32?-3*t:.09*Math.sin(t*4)
        return window.getFrame(q,t,6+5*Math.sin(t*2),Math.sin(t*2),Math.PI*.5*Math.cos(t*1.1),.5+3*Math.sin(t*2),-6.7,Math.max(0,Math.sin(t*2.2)))
      },{pts,i})
      writeFileSync(out+'/turn-'+String(i).padStart(3,'0')+'.jpg',Buffer.from(frame.split(',')[1],'base64'))
    }
  }
}finally{
  await browser?.close()
  await app.close()
}
