// The whole visible hierarchy is a homothety about the shelf's vanishing point.
export const S=.355, Y=1.164, Z=-2.36, DEPTH=4, WIDTH=5, HEIGHT=6;
export const center=[0,Y/(1-S),Z/(1-S)];
export const offset=level=>center.map(x=>x*(1-S**level));
export const place=(xyz,level=1)=>xyz.map((x,i)=>offset(level)[i]+x*S**level);
