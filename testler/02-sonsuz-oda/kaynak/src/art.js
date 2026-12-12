import * as T from 'three';
const {PI,sin,cos}=Math,TW=2*PI;
function art(n,paint,srgb=true){
 const c=document.createElement('canvas');c.width=c.height=n;
 const g=c.getContext('2d');g.scale(n/1024,n/1024);
 paint(g,n);
 const t=new T.CanvasTexture(c);
 if(srgb)t.colorSpace=T.SRGBColorSpace;
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;return t;
}
const gold='#edb563',cream='#ffdf9a',navy='#0e2c40',wine='#7f1820',rust='#b8351c',blue='#2c7a77';
function circ(g,x,y,r,c,w=0){g.beginPath();g.arc(x,y,r,0,TW);if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke()}else{g.fillStyle=c;g.fill()}}
function poly(g,coords,c,edge,w=2){g.beginPath();coords.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x,y));g.closePath();g.fillStyle=c;g.fill();if(edge){g.lineWidth=w;g.strokeStyle=edge;g.stroke()}}
function radial(g,x,y,r,n,c,f=.425,edge,w){let p=[];for(let i=0;i<n*2;i++){const a=i*PI/n,d=r*(i%2?f:1);p.push([x+d*sin(a),y+d*cos(a)])}poly(g,p,c,edge,w)}
function flower(g,x,y,r,n=8,rev=false){
 radial(g,x,y,r,n,rev?rust:blue,.596,cream,r*.055);radial(g,x,y,r*.775,n,rev?navy:wine,.39,gold,r*.049);
 radial(g,x,y,r*.39,n,gold,.648);circ(g,x,y,r*.217,rev?rust:navy);circ(g,x,y,r*.1,cream);
}
export function carpet(){return art(2048,g=>{
 g.fillStyle=wine;g.fillRect(0,0,1024,1024);
 for(let [w,c] of [[4,navy],[11,gold],[15,navy],[29,cream],[32,rust],[40,gold],[44,navy],[105,gold],[108,wine],[114,cream],[117,navy],[132,gold],[136,rust],[146,wine]]){
 g.fillStyle=c;g.fillRect(w,w,1024-w*2,1024-w*2)}
 g.translate(512,512);
 for(let j=0;j<4;j++){
  for(let i=-16;i<=16;i++)radial(g,i*29.96,490,7.8,4,gold,.466);
  for(let i=-7;i<=7;i++){flower(g,i*62.5,438,28,8,i%2===0);if(i<7)radial(g,i*62.5+31.25,438,14,4,rust,.43,cream)}
  for(let i=-13;i<=13;i++)radial(g,i*28,387,6,4,cream);
  g.rotate(PI/2)
 }
 for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
 let x=i*65,y=j*65;flower(g,x,y,((j+i)%2?13:24),6,(i+j)%2===0);
 if(i<5&&j<5)radial(g,x+32.5,y+32.5,9,4,gold);
 }
 for(let i=0;i<4;i++){
 poly(g,[[-365,-365],[-151,-365],[-232,-315],[-252,-278],[-278,-252],[-315,-232],[-365,-151]],navy,gold,5);
 flower(g,-305,-305,54,8,true);flower(g,-331,-218,20,6);flower(g,-218,-331,20,6);g.rotate(PI/2);
 }
 radial(g,0,0,339,8,navy,.539,cream,6);
 radial(g,0,0,284,8,blue,.549,gold,4);radial(g,0,0,239,8,wine,.55,cream,6);
 for(let i=0;i<8;i++){
 flower(g,0,208,24,6);flower(g,0,139,24,6,true);g.rotate(PI/4)
 }
 flower(g,0,0,119,12);flower(g,0,0,57,8,true)
})}
export function clockface(){return art(1024,g=>{
 const grad=g.createRadialGradient(460,370,47,512,512,512);grad.addColorStop(0,'#28727d');grad.addColorStop(.6,'#0c354b');grad.addColorStop(.78,'#101f33');grad.addColorStop(1,'#173b46');
 g.fillStyle=grad;g.fillRect(0,0,1024,1024);g.translate(512,512);
 for(let i=0;i<72;i++){
 radial(g,0,335, i%3?7:15,4,gold);
 poly(g,[[-5,365],[0,390],[5,365]],cream);
 g.rotate(TW/72)
 }
 for(let i=0;i<24;i++){g.strokeStyle=gold;g.lineWidth=1.9;g.beginPath();g.ellipse(0,0,54,275,0,0,TW);g.stroke();g.rotate(PI/24)}
 for(let i of [112,286,302,379,413,485])circ(g,0,0,i,gold,4);
 circ(g,0,0,98,gold);radial(g,0,0,139,12,cream,.585);circ(g,0,0,65,'#ec7737');
})}
export function noise(){return art(512,(g,n)=>{
 let rand=sfc(1916),p=g.createImageData(n,n),v=new Float32Array(n*n);
 for(let octave=0;octave<=7;octave++){
  let m=4<<octave,arr=Float32Array.from({length:m*m},()=>2*rand()-1);
  const at=(x,y)=>arr[(x%m)+(y%m)*m],ease=a=>a*a*(3-2*a);
  for(let i=0;i<n*n;i++){
   let x=i%n*m/n,y=Math.floor(i/n)*m/n,a=x|0,b=y|0,s=ease(x-a),t=ease(y-b);
   v[i]+=Math.pow(.63,octave)*((at(a,b)*(1-s)+at(a+1,b)*s)*(1-t)+(at(a,b+1)*(1-s)+at(a+1,b+1)*s)*t);
  }
 }
 for(let i=0;i<n*n;i++){p.data[i*4]=127+68*v[i];p.data[i*4+1]=rand()*255;p.data[i*4+2]=127+120*sin(i%n*.666+v[i]*5);p.data[i*4+3]=255} g.putImageData(p,0,0)
},false)}
export function sfc(x){return ()=>((x=Math.imul(x,1664525)+1013904223>>>0)/4294967296)}
// Right wing viewed from above. Each of the major cells has a different contour.
export function wing(){return art(1536,g=>{
 const charcoal='#200f19',black='#100e1a';
 function path(s,c,stroke,w=2){let p=new Path2D(s);g.fillStyle=c;g.fill(p);if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}}
 const grad=g.createRadialGradient(142,484,10,173,498,866);
 grad.addColorStop(0,'#ffde60');grad.addColorStop(.23,'#ff9317');grad.addColorStop(.622,'#ff4305');grad.addColorStop(.94,'#ad180c');
 path('M48 480 Q300 382 660 547 C807 654 800 753 702 807 Q674 868 606 869 Q567 921 490 904 Q410 948 346 904 Q226 943 194 860 C118 846 89 730 48 480Z',black,'#d68a40',5);
 const cells=[
 'M80 532 Q334 562 664 693 Q719 745 619 762 Q288 634 80 532Z',
 'M95 555 Q329 667 585 778 Q613 821 529 827 Q360 755 95 555Z',
 'M101 581 Q339 763 488 837 Q465 880 387 863 Q268 763 101 581Z',
 'M97 604 Q236 759 354 856 Q316 892 258 843 Q160 716 97 604Z',
 'M99 637 Q166 771 223 818 Q146 831 99 637Z',
 'M146 521 Q452 500 652 600 Q712 657 687 681 Q440 584 146 521Z'];
 for(let d of cells)path(d,grad,charcoal,7);
 for(let i=0;i<=18;i++){let a=.49+i*.119;circ(g,421+321*cos(a),670+219*sin(a),i%2?7:13,'#ffefac')}
 path('M40 536 Q213 216 795 73 Q998 12 989 169 Q957 227 964 282 Q919 359 900 420 Q847 458 811 502 Q742 525 679 588 Q547 601 401 557 Q192 505 40 536Z',black,'#de934b',6);
 for(let d of [
 'M84 486 Q278 229 687 155 L596 249 Q293 332 84 486Z',
 'M102 488 Q410 297 587 277 Q644 303 552 347 Q376 381 102 488Z',
 'M113 498 Q448 394 570 369 Q656 363 664 413 Q418 430 113 498Z',
 'M134 506 Q449 450 645 438 Q683 467 671 497 Q359 478 134 506Z',
 'M222 510 Q492 484 656 517 Q658 574 547 551Z',
 'M619 257 Q668 203 738 174 Q799 180 784 218 L683 292 Q627 308 619 257Z',
 'M632 339 Q718 269 801 247 Q853 252 812 306 L709 371Z',
 'M711 392 Q826 319 855 334 Q865 371 749 431Z',
 'M745 451 Q809 417 808 438 L754 478Z'])path(d,grad,charcoal,5);
 let dots=[[812,134,19],[865,126,23],[920,126,12],[935,169,18],[887,203,24],[838,213,11],[908,249,24],[888,301,15],[859,409,10],[795,473,9],[708,521,16],[683,552,8],[757,491,8],[672,208,7],[779,125,9]];
 for(let [x,y,r] of dots)circ(g,x,y,r,'#ffeebc');
 for(let i=0;i<10;i++)circ(g,551+i*35,143-7*i,5,'#ffd675');
})}
