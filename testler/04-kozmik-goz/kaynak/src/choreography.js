// The same 60 Hz motor drives live and recorded performances. All units are seconds.
const sat=x=>Math.min(1,Math.max(0,x));
export const ease=(a,b,t)=>{const x=sat((t-a)/(b-a));return x*x*(3-2*x)};
const pulse=(t,w)=>Math.exp(-(t*t)/(w*w));
export function performanceAt(t) {
  const reach=ease(11.58,12.06,t), descend=ease(13.28,13.65,t), sweep=ease(14.02,14.94,t), lock=ease(15.8,16.16,t);
  return [
    (-.74+1.56*reach-.10*descend-1.50*sweep+.78*lock),
    (.07+.41*reach-.94*descend+.58*sweep-.12*lock),
    t===954/60
  ];
}
export function initial(){
  return {t:0, frame:-1,gaze:[0,0],v:[0,0],history:[],drift:[0,0],lastTap:-100,threat:0,blink:0};
}
export function advance(s,i,live=null) {
  const t=i/60, [x,y,tap]=live||performanceAt(t);
  if(tap && t>9.5 && t-s.lastTap>.65) s.lastTap=t;
  const age=t-s.lastTap;
  const wake=ease(8.42,10.78,t);
  const notice=ease(11.85,12.26,t);
  s.history.push([x,y]);
  const target=s.history.length>8?s.history.shift():s.history[0];
  const micro=[.003*Math.sin(4.3*t)+.007*(ease(17.44,17.52,t)-ease(17.98,18.11,t)),.002*Math.sin(t*5)+.005*pulse(t-18.65,.13)];
  for(let j=0;j<2;j++){
    let a=target[j]*(j?.263:.40);
    a=((-0.296+.315*j)*(1-notice)+a*notice+micro[j])*wake;
    s.drift[j]+=.115*((j?y:x)-s.drift[j]);
    const f=j?17:21;
    s.v[j]+=(f*f*(a-s.gaze[j])-1.50*f*s.v[j])/60;
    s.gaze[j]+=s.v[j]/60;
  }
  s.threat=Math.max(s.threat*.962,Math.min(1,Math.hypot(...s.v)*.52));
  const blink=ease(0,.115,age)*(1-ease(.135,.405,age));
  const catchLight=ease(11.85,12.21,t);
  const alarm=ease(.02,.23,age)*(1-ease(.32,1.95,age));
  const size=.31-.057*catchLight-.028*s.threat-.063*alarm+.089*ease(.4,2.36,age)*Math.exp(-Math.max(age-5,0)*.4)+.006*Math.sin(t*3.0);
  const open=.77+.25*catchLight-.082*ease(12.34,13.87,t)+.025*Math.sin(t*2.04)+.067*pulse(age-.51,.21)-.065*ease(17.2,20,t);
  // Dolly through the pupil and follow the eye just until its physical scale is clear.
  const h=.023+1.016/(1+Math.exp(-1.34*(t-9.30)))-.044*ease(11.5,15.9,t)-.19*ease(16.17,20.8,t);
  const follow=1-ease(9.05,11.86,t);
  const sense=ease(11.24,11.87,t);
  const center=[.129*sense*s.drift[0]+s.gaze[0]*follow+.027*Math.sin(t*1.2)*(1-follow)-.032*(1-ease(16,19,t))*(1-follow),
    .094*sense*s.drift[1]+s.gaze[1]*follow+.028*Math.sin(t*.87)*(1-follow)];
  Object.assign(s,{frame:i,t,blink,h,center,pupil:size,open:open*(1-.996*blink),wake,age,roll:.043*Math.sin(t*.48)*wake-.08*wake+.057*sense*s.drift[0]});
}
