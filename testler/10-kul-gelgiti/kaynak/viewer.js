if(filming){
 window.make=async(i,mode,w=1920,h=1080)=>{
 if(buf.width!==w||buf.height!==h)resize(w,h)
 frame(i/60)
 if(mode==='test')return renderer.domElement.toDataURL('image/jpeg',.947).split(',')[1]
 if(!window.pixels||window.pixels.length!==4*w*h)window.pixels=new Uint8Array(w*h*4)
 const gl=renderer.getContext()
 gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,window.pixels)
 if(gl.isContextLost())throw Error('WebGL context lost')
 let r=await fetch('/frame',{method:'POST',body:window.pixels});if(!r.ok)throw Error('Frame rejected')
 }
 window.engine=()=>{let gl=renderer.getContext();return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}
}else startViewer()

