import * as T from 'three'
import {Block,PI,arch,ink,mahogany,wood,stone,porcelain,gold,teal,ash} from '../blocks'
import {plantedTree,stonecrop} from './garden'
import {S} from '../surfaces'
import {random} from '../../route'
import {cupola,tower} from './tower'

const mint=0x246663,limestone=0xc9b69d
const lattice=new T.PlaneGeometry()
const cup=new T.LatheGeometry([[.01,-.49],[.404,-.31],[.5,.319],[.5,.493],[.418,.493],[.15,-.012],[.002,-.012]].map(([x,y])=>new T.Vector2(x,y)),10)
const spout=new T.CylinderGeometry(.5,.44,1,7).rotateX(PI*.5)

// Octagonal neighbourhood fountain. Each face has a brass grille, tap and basin.
function fountain(a:Block,x:number,z:number){
 const saved=a.frame.clone()
 const band=(y:number,w:number,h:number,c:number,kind:number,top=1)=>
   a.frustum(c,x,y,z,w,h,w,top,8,kind)
 band(2.973,7.21,.267,0x987c60,S.keystone)
 band(3.186,6.72,.225,limestone,S.keystone)
 band(3.917,5.76,1.27,stone,S.ashlar)
 band(4.632,5.99,.189,porcelain,S.keystone)
 band(5.733,5.28,2.152,mint,S.china)
 band(6.795,5.94,.328,mahogany,S.siding)
 band(7.063,6.229,.243,0xb45431,S.cloth)
 band(7.206,8.323,.176,mahogany,S.plank)
 band(7.325,8.449,.103,gold,S.brass)
 band(7.711,8.593,.714,0x345551,S.copper,.596)
 band(8.205,5.332,.282,0x795232,S.ashlar)
 cupola(a,x,8.32,z,4.726,2.64)
 for(let j=0;j<8;j++){
   const b=j*PI/4
   a.frame.copy(saved).multiply(new T.Matrix4().makeTranslation(x,0,z)).multiply(new T.Matrix4().makeRotationY(b))
   a.box(mahogany,1.052,5.753,2.539,.24,2.272,.24,0,S.plank)
   a.box(gold,1.052,6.53,2.539,.391,.19,.394,0,S.brass)
   a.rail(mahogany,[1.079,6.098,2.52],[1.394,7.142,3.453],.154)
   a.stamp(lattice,0xffc778,0,5.642,2.474,1.79,1.73,1,0,.939,S.pane+.372)
   for(let i=-1;i<=1;i++)a.box(0x816236,i*.476,5.662,2.553,.072,1.826,.103,0,S.brass)
   a.stamp(cup,porcelain,0,3.612,2.771,1.493,.619,1.036,0,0,S.keystone)
   if(j>2&&j<6)continue
   a.nearby=true
   a.box(teal,0,4.115,2.714,.563,.701,.119,0,S.china)
   a.stamp(spout,gold,0,4.211,2.89,.151,.156,.495,0,0,S.brass)
   a.rod(0,4.163,3.061,.141,.181,gold,S.brass)
   a.rod(0,4.371,2.896,.06,.181,gold,S.brass)
   a.box(gold,0,4.477,2.897,.258,.068,.076,0,S.brass)
   a.box(0xbd8547,0,5.554,2.567,1.879,.086,.124,0,S.brass)
   a.nearby=false
 }
 a.frame.copy(saved)
}

// The cut exposes party walls that were formerly buried in their neighbours.
// Stone plinths, paired windows and short drains wrap the corners.
function returns(a:Block,side:number,extent:number,h:number,depth:number){
 const x=extent*side
 a.box(0x896151,x,h*.5+1.57,-10.121,.74,h,13.05,0,S.plaster)
 a.box(0x795a49,x,3.327,-10.097,.866,3.816,13.265,0,S.ashlar)
 a.box(ash,x,5.194,-10.113,.993,.24,13.383,0,S.keystone)
 a.box(mahogany,x,h+1.57,-10.241,1.11,.24,13.619,0,S.plank)
 for(let j=0;j<depth;j++)for(let k=0;k<4;k++){
   const z=-5.46-k*3.01,y=3.72+j*3.31
   a.box(mahogany,x-.46*side,y,z,.192,2.63,1.679,0,S.plank)
   a.stamp(lattice,0xffc890,x-.567*side,y,z,1.42,2.373,1,-side*PI/2,(j+k)%3===1?.478:.026,S.pane+.68)
   a.box(ash,x-.569*side,y-1.29,z,.417,.124,1.88,0,S.keystone)
 }
 a.rod(x-.512*side,h*.5+1.52,-3.768,.159,h,ink,S.iron)
}

function bench(a:Block,x:number,y:number,z:number){
 for(const side of [-1,1]){
   a.box(ink,x+1.28*side,y+.479,z-.212,.144,.968,.122,0,S.iron)
   a.box(ink,x+1.28*side,y+.228,z+.202,.136,.461,.143,0,S.iron)
 }
 a.box(wood,x,y+.469,z,3.36,.119,.61,0,S.plank)
 a.box(wood,x,y+.907,z-.211,3.36,.292,.119,0,S.siding)
}

function cove(a:Block,x:number,y:number,z:number,h:number,broad:boolean,r:()=>number){
 const pad=broad?2.61:1.749
 a.box(0x8e6756,x,y+.303,z,pad,.638,pad,0,S.ashlar)
 a.box(stone,x,y+.695,z,pad+.349,.188,pad+.349,0,S.keystone)
 a.box(0x543731,x,y+.793,z,pad-.176,.065,pad-.176,0,S.plaster)
 plantedTree(a,x,y+.764,z,h,broad,Math.floor(r()*9432))
 if(z> -14){
   a.nearby=true
   stonecrop(a,x,y+.83,z,pad)
   a.nearby=false
 }
}

// Gentle flights rise away from the old kerb. The gap behind the fountain
// opens onto a covered lane, giving the water frontage a second depth plane.
function square(a:Block){
 const r=random(550793)
 const floor=2.844
 a.box(0xac957d,0,2.103,-12.334,28.06,1.292,16.607,0,S.ashlar)
 a.box(0xe3c39f,0,2.723,-12.274,27.91,.242,16.566,0,S.paving)
 for(let i=0;i<6;i++){
   const y=1.692+(i+1)*.192,z=-1.814-.424*i
   a.box(i%2?limestone:stone,0,y-.123,z,17.783,.242,.446,0,S.keystone)
 }
 for(const p of [-1,1]){
   a.box(0x966850,p*11.364,2.141,-3.08,4.959,1.188,3.93,0,S.ashlar)
   a.box(porcelain,p*11.34,2.829,-3.063,5.04,.19,4.108,0,S.keystone)
   a.box(mint,p*11.39,2.255,-1.071,4.33,.57,.122,0,S.china)
   a.box(stone,p*8.85,2.62,-2.902,.728,1.98,.749,0,S.keystone)
   a.lantern(p*8.85,6.727,-2.902,3.42,1.01)
   a.box(ash,p*8.85,3.461,-2.902,.966,.297,.96,0,S.keystone)
   bench(a,p*5.53,floor,-5.452)
   // Low wall protects the garden to the rear and frames the open street.
   a.box(0x856359,p*10,.83,-20.112,9.13,5.92,1.47,0,S.granite)
   a.box(ash,p*10,3.817,-20.082,9.36,.224,1.84,0,S.keystone)
 }
 returns(a,1,13.9,10.44,3)
 returns(a,-1,13.931,10.447,3)
 a.box(0x8b6148,0,2.21,-22.03,13.32,.963,4.056,0,S.ashlar)
 a.box(stone,0,2.734,-22.04,13.45,.236,4.074,0,S.paving)
 a.box(0x947360,0,3.25,-23.72,12.97,.854,.462,0,S.ashlar)
 a.box(stone,0,3.634,-23.72,13.218,.206,.635,0,S.keystone)
 for(let k=-2;k<=2;k++){
   a.stamp(arch,k%2?ash:limestone,4.822*k,6.137,-17.44,2.448,2.21,1.827,0,0,S.ashlar)
   if(k!==0){
     a.box(0x664037,k*4.82,5.352,-19.294,4.984,5.465,.761,0,S.siding)
     for(const q of [-1,1])a.stamp(lattice,0xf0a856,k*4.82+q*.946,5.575,-18.898,1.524,2.574,1,0,k<0?.131:.59,S.pane+.353)
     a.box(0x74442f,k*4.82,4.053,-18.652,3.864,.431,.854,0,S.plank)
   }
 }
 for(let k=0;k<=5;k++){
   const x=(k-2.5)*4.822
   a.box(0x866553,x,4.633,-17.412,.76,3.78,1.794,0,S.ashlar)
   a.box(stone,x,6.072,-17.412,.969,.297,2.063,0,S.keystone)
 }
 a.box(mahogany,0,8.956,-18.43,25.61,.19,4.96,0,S.plank)
 a.frustum(0x8a422e,0,9.43,-18.46,26.12,.896,5.216,.74,4,S.tile)
 fountain(a,-1.669,-9.652)
 cove(a,-10.531,floor,-7.912,14.99,false,r)
 cove(a,-8.68,floor,-12.343,10.11,false,r)
 cove(a,8.231,floor,-9.006,11.36,true,r)
 cove(a,4.231,floor,-14.174,13.6,false,r)
 a.string([-13.619,9.863,-4.196],[13.619,9.414,-5.691],1.948,19,.978)
}

function loggia(a:Block){
 const r=random(65595)
 returns(a,-1,11.231,17.855,5)
 for(let i=-1;i<=1;i++){
   const x=-3+i*4.547
   a.stamp(arch,0xb68164,x,5.843,-6.492,2.291,2.613,4.179,0,0,S.ashlar)
   if(i!==0)a.box(0x634031,x,4.14,-11.037,4.507,5.338,.824,0,S.siding)
   if(i!==0)for(const u of [-1,1]){
     a.stamp(lattice,0xffba6e,x+u*.944,4.159,-10.602,1.534,2.841,1,0,.571,S.pane+.62)
   }
   a.rod(x,7.381,-5.716,.071,1.75,ink)
   a.lamp(x,6.287,-5.716,.826)
 }
 for(let i=0;i<=3;i++){
   const x=-3+(i-1.5)*4.547
   a.box(0x97775d,x,3.81,-6.493,.814,4.594,4.088,0,S.ashlar)
   a.box(stone,x,5.899,-6.431,1.095,.335,4.392,0,S.keystone)
   a.box(teal,x,3.826,-4.398,.526,2.776,.176,0,S.china)
 }
 a.box(mahogany,-3,9.19,-8.683,14.878,.335,9.736,0,S.siding)
 a.frustum(0x944329,-3,10.094,-8.812,15.211,1.513,10.205,.513,4,S.tile)
 a.box(0x714c3b,-3,2.527,-19.997,22.43,2.13,.852,0,S.granite)
 a.box(stone,-3,3.604,-19.997,22.68,.24,1.065,0,S.keystone)
 cove(a,-7.332,1.694,-16.692,13.88,false,r)
 cove(a,1.37,1.694,-15.26,17.77,false,r)
 bench(a,.164,1.694,-3.16)
 a.lantern(-9.24,5.811,-1.492,1.694,.904)
}

export function publicWalk(a:Block){
 const saved=a.frame.clone()
 // All placements are in the bridge frame, so the two sides agree on the skew.
 a.frame.multiply(new T.Matrix4().makeTranslation(19.457,0,35.823)).multiply(new T.Matrix4().makeRotationY(-PI/2))
 square(a)
 a.frame.copy(saved).multiply(new T.Matrix4().makeTranslation(-18.71,0,15.45)).multiply(new T.Matrix4().makeRotationY(PI/2))
 loggia(a)
 a.frame.copy(saved)
 tower(a)
}
