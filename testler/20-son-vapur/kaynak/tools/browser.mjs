import {chromium} from 'playwright-core'
export async function chrome(extra={}) {
 return chromium.launch({channel:'chrome',headless:true,args:['--enable-gpu','--use-angle=metal','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--autoplay-policy=no-user-gesture-required'],...extra})
}
export async function gpu(page){
 return page.evaluate(()=>{const gl=document.createElement('canvas').getContext('webgl2');const e=gl?.getExtension('WEBGL_debug_renderer_info')
 return {ua:navigator.userAgent,webgl2:!!gl,renderer:e&&gl.getParameter(e.UNMASKED_RENDERER_WEBGL),maxTex:gl?.getParameter(gl.MAX_TEXTURE_SIZE),float:!!gl?.getExtension('EXT_color_buffer_float')}})
}
