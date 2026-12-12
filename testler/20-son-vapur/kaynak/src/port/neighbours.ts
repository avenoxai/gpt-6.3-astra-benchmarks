import * as T from 'three'

// Four cut-paper studies for backlit rooms. The atlas has margin on all
// sides so filtering and changes in the line of sight cannot join two rooms.
export function silhouettes(){
 const page=document.createElement('canvas')
 page.width=1024;page.height=512
 const q=page.getContext('2d')!
 const draw=(d:string)=>q.fill(new Path2D(d))
 q.fillStyle='#fff'
 q.filter='blur(2px)'
 // A woman with a bun, tending a window box.
 draw('M24 465 L32 387 Q34 327 79 306 L101 294 L107 261 Q80 236 85 194 Q89 149 133 146 Q172 144 180 180 L182 198 L194 219 L183 222 L181 230 L175 234 L179 240 L174 256 Q171 262 145 259 L142 279 Q156 288 162 302 Q207 314 211 386 L226 466 Z')
 draw('M79 199 C30 207 47 139 83 155 Q94 155 100 168 C143 120 197 158 175 190 Q166 161 145 189 Q128 199 125 228 L111 209 L106 266 Q63 234 79 199')
 q.save();q.translate(256,0)
 // A flat cap and a turned-up collar.
 draw('M21 466 L23 376 Q30 321 93 295 L93 263 L110 255 L107 225 Q83 207 84 160 C79 140 116 102 174 132 L184 168 L184 189 L198 211 L186 218 L185 229 Q193 259 161 254 L156 273 L176 272 L177 296 Q223 311 233 393 L237 466 Z')
 draw('M75 169 C63 141 97 103 143 107 Q192 109 201 143 L223 154 L221 161 L159 157 L106 174 L94 224 Q77 213 75 169')
 q.restore();q.save();q.translate(512,0)
 // Short curls, turned to listen.
 draw('M24 466 L35 373 Q40 344 104 317 L104 288 Q83 271 88 246 Q69 220 99 192 Q148 154 175 229 L176 240 L189 253 L177 258 L174 283 Q166 296 140 290 L144 319 Q212 337 214 381 L225 466 Z')
 for(let i=0;i<16;i++){
   q.beginPath()
   const a=i*.16
   q.arc(128+43*Math.sin(a-.93),228-39*Math.cos(a-.93),18+4*Math.cos(4*i),0,2*Math.PI)
   q.fill()
 }
 q.restore();q.save();q.translate(768,0)
 // Newspaper, glasses and shoulders. A narrow slit under the folded page.
 draw('M19 465 L25 390 Q27 332 80 309 L102 288 L101 255 Q72 237 75 204 Q69 141 123 155 Q171 153 171 213 L163 218 L175 242 L162 243 L155 266 Q150 277 122 261 L128 298 L153 322 L165 355 L178 399 L207 464 Z')
 draw('M168 426 L178 372 L194 364 L184 333 L215 286 L233 302 L222 349 L210 398 L197 435 Z')
 draw('M153 209 L185 218 L175 233 L165 227 L159 221 Z')
 q.restore()
 const tex=new T.CanvasTexture(page)
 tex.colorSpace=T.NoColorSpace
 tex.anisotropy=4
 return tex
}
