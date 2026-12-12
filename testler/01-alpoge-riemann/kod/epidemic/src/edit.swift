import Foundation
import Metal
import MetalKit
let args=CommandLine.arguments,w=Int(args[1])!,h=w*16/9
let gpu=MTLCreateSystemDefaultDevice()!,queue=gpu.makeCommandQueue()!
let lib=try gpu.makeLibrary(source:String(contentsOfFile:"epidemic/src/reel.metal",encoding:.utf8),options:nil)
let backdrop=try gpu.makeComputePipelineState(function:lib.makeFunction(name:"pre")!)
let loader=MTKTextureLoader(device:gpu)
let options:[MTKTextureLoader.Option:Any]=[.SRGB:false,.origin:MTKTextureLoader.Origin.topLeft,.textureUsage:MTLTextureUsage.shaderRead.rawValue]
let desc=MTLTextureDescriptor.texture2DDescriptor(pixelFormat:.rgba8Unorm,width:w,height:h,mipmapped:false)
desc.usage=[.shaderWrite,.shaderRead];desc.storageMode = .shared
let output=gpu.makeTexture(descriptor:desc)!
let grid=MTLSize(width:w,height:h,depth:1),block=MTLSize(width:16,height:16,depth:1)
var cache=[String:MTLTexture]()
func get(_ p:String,_ keep:Bool=true)->MTLTexture{
 if let z=cache[p]{return z}
 do{let z=try loader.newTexture(URL:URL(fileURLWithPath:p),options:options);if keep{cache[p]=z};return z}
 catch{fatalError("texture \(p): \(error)")}
}
let paper=get("02-grafik/paper-kraft.jpg"),mark=get("02-grafik/claude.png"),curve=get("01-kurgu/tip/trace.png")
typealias Vec=SIMD4<Float>
struct Cut {
 var a:Float,src:String,mode:Int,m:Vec,fx:Float,idx:Float
 init(_ a:Float,_ src:String,_ mode:Int,_ m:Vec=Vec.zero,_ fx:Float=0,_ idx:Float=0){
 self.a=a;self.src=src;self.mode=mode;self.m=m;self.fx=fx;self.idx=idx
 }
}
let remark="materyal/arsiv/remark-1.png",j="01-kurgu/journal.png",k="01-kurgu/critical.png",wilk="materyal/arsiv/transcription-02.png"
let black="02-grafik/paper-kraft.jpg",chalk="02-grafik/tebesir.png",jersey="02-grafik/forma.png",mfo="materyal/portre/mfo2024.jpg",lean="01-kurgu/tip/lean.png"
let old=(0...2).map{"materyal/arsiv/scan-00\($0).jpg"}
let book="materyal/arsiv/print-000.jpg",book2="materyal/arsiv/print-001.jpg"
let r:[Vec]=[[936,1015,149,32],[1823,1366,305,78],[1399,697,220,54],[1109,763,221,55],[2163,1626,222,55],[853,2025,222,55],[2542,564,220,55],[963,232,221,55]]
let cl:[Vec]=[[1665,564,177,55],[1763,763,177,55],[2289,1294,177,55],[831,1427,177,55],[2099,1427,177,55],[1519,1759,177,55]]
func word(_ a:Float,_ n:Int,_ tilt:Float=0)->Cut{Cut(a,n==0 ? j:(n==1 ? wilk:remark),1,r[n],tilt)}
func bot(_ a:Float,_ n:Int,_ tilt:Float=0)->Cut{Cut(a,remark,1,cl[n],tilt)}
func talk(_ a:Float,_ data:Vec,_ fx:Float=0)->Cut{Cut(a,"tv",0,data,fx)}
func live(_ a:Float,_ dir:String,_ frame:Float,_ x:Float,_ y:Float,_ width:Float,_ follow:Float=0,_ fx:Float=0)->Cut{
 Cut(a,dir,2,[x,y,width,follow],fx,frame)
}
func roll(_ a:Float,_ file:String,_ x:Float,_ y:Float,_ width:Float,_ angle:Float,_ fx:Float=0)->Cut{
 Cut(a,file,4,[x,y,width,angle],fx)
}

let finish=try gpu.makeComputePipelineState(function:lib.makeFunction(name:"post")!)
desc.pixelFormat = .rgba16Float; desc.usage=[.renderTarget,.shaderWrite,.shaderRead]; desc.storageMode = .private
let canvas=gpu.makeTexture(descriptor:desc)!
let pd=MTLRenderPipelineDescriptor()
pd.vertexFunction=lib.makeFunction(name:"debrisVertex")
pd.fragmentFunction=lib.makeFunction(name:"debrisFrag")
let a = pd.colorAttachments[0]!
a.pixelFormat = .rgba16Float
a.isBlendingEnabled = true
a.sourceRGBBlendFactor = .sourceAlpha
a.destinationRGBBlendFactor = .oneMinusSourceAlpha
a.sourceAlphaBlendFactor = .one
a.destinationAlphaBlendFactor = .oneMinusSourceAlpha
let debris = try gpu.makeRenderPipelineState(descriptor:pd)
let rp=MTLRenderPassDescriptor()
rp.colorAttachments[0].texture=canvas
rp.colorAttachments[0].loadAction = .load
rp.colorAttachments[0].storeAction = .store
let tube=get("v2/art/tv.png"),ms=get(old[0]),room="v2/art/infinite.png",hero="v2/art/eclipse.png",redcard="v2/art/icon.png"
func prop(_ t:Float,_ id:Float)->Cut {Cut(t,"v2/art/glyphs.png",5,Vec.zero,id)}
func seq(_ t:Float,_ s:String,_ x:Float,_ y:Float,_ z:Float=0)->Cut{Cut(t,s,6,[x,y,z,0])}
let cuts:[Cut]=[
 talk(0,[866,279,296,250]),
 word(0.86,0,-2.1),word(1.07,1,0.85),word(1.24,2,-1.3),word(1.36,6,1.6),word(1.47,3,-0.6),word(1.56,4,1.0),word(1.65,5,-1.9),word(1.73,7,0.3),word(1.80,0,-1.3),
 talk(1.88,[866,267,264,221],1),
 roll(2.49,old[0],1080,1115,1050,-12),roll(2.58,old[1],1130,1450,1090,5),roll(2.66,old[2],1277,1950,1660,-3),
 roll(2.73,book,769,1494,890,4),roll(2.79,old[0],1510,2150,1128,7),roll(2.85,book2,756,1441,1230,-7),roll(2.90,old[2],1434,2152,1409,4),
 roll(2.95,old[0],912,1033,825,-15),roll(2.99,old[1],1160,1470,1200,-12),
 talk(3.03,[461,251,514,490],2), talk(3.38,[866,272,279,233],3),
 Cut(4.57,black,8),Cut(4.8,room,3),prop(5.50,2),
 live(5.6,"ders",235,743,287,321,24),live(6.05,"ders",246,761,229,230,46),live(6.32,"ders",253,793,230,238,6,1),
 Cut(6.4,redcard,7),seq(7.05,"B",23,81),prop(7.20,1),prop(7.46,0),roll(7.64,old[1],1130,1450,1090,9),live(7.82,"yazi",96,421,425,172,3),
 Cut(8, chalk,10),seq(8.30,"critical",0,89),seq(9.18,"D",9,80),seq(9.60,"E",0,117),seq(10.60,"H",3,115),
 prop(11.20,3),live(11.50,"yazi",74,197,350,388,5),live(11.82,"yazi",102,425,425,170,1,1),
 bot(12.0,0,-1.55),bot(12.16,2,0.7),bot(12.30,5,-0.5),bot(12.43,4,1.2),bot(12.54,3,-0.75),bot(12.64,1,0.6),bot(12.72,5,1.2),
 Cut(12.80,lean,11,[861,530,1196,-6]),Cut(13.05,lean,11,[1238,905,1515,5]),Cut(13.26,lean,11,[687,563,835,1]),Cut(13.44,lean,11,[1560,1257,1440,-3]),
 seq(13.6,"proof",0,64),
 live(14.40,"yazi",174,246,413,338,77),live(15.2,"masa",125,932,292,328,44,2),live(15.6,"kapi",65,770,287,314,32,0),
 Cut(15.8,mfo,9,[249,125,139,0]),Cut(16,jersey,7),talk(16.2,[461,251,514,490],2),
 talk(16.44,[866,274,284,239],4),Cut(17.36,black,8),
 Cut(17.60,hero,7),Cut(19.8,black,8),Cut(20,black,8)
]
let caps:[(Float,Float,String)]=[
 (0,0.86,"hayal"),(1.28,1.88,"hip"),(1.88,2.49,"coz"),(3.16,3.56,"ama"),(3.56,4.13,"gor"),(4.13,4.5,"yani"),
 (4.84,5.50,"oniki"),(5.64,6.4,"levent"),(6.4,7.05,"isim"),(7.20,7.82,"eski"),(8.24,9.57,"rh"),(9.87,11.18,"yil"),
 (12.8,13.598,"ile"),(14.4,15.8,"yayin"),(16.48,17.31,"tekrar"),(17.60,19.8,"fin")
]
let knots=try String(contentsOfFile:"epidemic/docs/tempo.tsv",encoding:.utf8).split(separator:"\n").map{r in r.split(separator:"\t").map{Float($0)!}}
func convert(_ pos:Float,_ ix:Int)->Float{
 let j=min(knots.count-2,knots.lastIndex(where:{$0[ix]<=pos}) ?? 0)
 let a=knots[j], b=knots[j+1],u=(pos-a[ix])/(b[ix]-a[ix])
 return a[1-ix]+u*(b[1-ix]-a[1-ix])
}
let anchors=[ 0,52,64,74,82,88,94,99,104,108,113,149,155,160,164,167,171,174,177,179,182,203,274,284,325,333,357,378,382,423,431,447,460,468,480,496,545,578,635,676,693,709,717,727,736,744,750,757,761,766,779,791,799,807,873,922,946,959,971,987,1004,1059,1069,1190 ]
let starts=cuts.map{Int(round(60*convert($0.a,0)))}
if args.contains("edl"){
 print("Kare\tSaniye\tGörüntü\tKip")
 for k in cuts.dropLast(){print("\(Int(round(convert(k.a,0)*60)))\t\(convert(k.a,0))\t\(k.src)\t\(k.mode)")}
 exit(0)
}
let prevs:Set<Int>=[51,112,148,181,202,332,381,422,430,479,495,544,577,634,675,692,716,765,806,872,921,945,958,970,986,1003]
let dial=get("v4/plates/dial.png"),zeta=get("v4/plates/zeta.png"),penline=get("v4/plates/line.png")
let bands=try Data(contentsOf:URL(fileURLWithPath:"epidemic/ses/pulse.bin"))
var buf=Data(count:w*h*4);let started=Date()
func frame(_ f:Int){
 let realTime=Float(f)/60
 let n=starts.lastIndex(where:{$0<=f})!
 let t=min(cuts[n+1].a-0.00001,max(cuts[n].a,convert(realTime,1)))
 let shot=cuts[n],end=cuts[n+1].a,dt=max(0,t-shot.a)
 let title=caps.first(where:{ $0.0<=t && $0.1>t }) ?? (0,20,"")
 var pic:MTLTexture
 let pt=min(1,dt/(end-shot.a))
 if shot.mode==0 || shot.mode==2 {
  let id=shot.mode==2 ? Int(shot.idx+25*dt) : (t<2.87 ? Int(t*30) : 100+max(0,Int((t>15.0 ? t-16.255:t-3.03)*30)))
  pic=get(String(format:"01-kurgu/%@/%03d.jpg",shot.src,id),false)
 } else if shot.mode==6{
  let rate=pt+0.053*sin(pt*6.283)
  let id=shot.src=="proof" ? min(64,Int(round(64*pt))):Int(round(shot.m.x+(shot.m.y-shot.m.x)*rate))
  let folder=shot.src=="proof" ? "v4/proof" : shot.src=="critical" ? "v2/raw/critical" : "v2/film/"+shot.src
  pic=get(String(format:"%@/%03d.jpg",folder,id),false)
 } else {pic=get(shot.src)}
 let label=args.contains("cover") ? "afis":title.2
 let overlay=label.isEmpty ? paper:get("v4/plates/"+label+".png")
 let prev=anchors[n]-1
 let before=prevs.contains(prev) ? get("v4/stills/\(prev).png"):paper
 var u:[Vec]=[[t,dt,pt,end-t],[Float(shot.mode),Float(n),shot.fx,Float(f)],shot.m,[t-title.0,title.1-t,label.isEmpty ? 0:1,Float(w)],[realTime,(realTime>17.65 ? 20+(realTime-17.8181818)*1.5 : (realTime-4.7272727)*1.5),Float(anchors[n]),Float(f-starts[n])],[args.contains("cover") ? 1:0,0,0,0]]
 let bytes=MemoryLayout<Vec>.stride*u.count
 let cb=queue.makeCommandBuffer()!
 func apply(_ pipe:MTLComputePipelineState,_ textures:[MTLTexture]){
  let ce=cb.makeComputeCommandEncoder()!
  ce.setComputePipelineState(pipe);bands.withUnsafeBytes{ce.setBytes($0.baseAddress!.advanced(by:f*1040),length:1040,index:1)};ce.setBytes(&u,length:bytes,index:0)
  for (k,v) in textures.enumerated(){ce.setTexture(v,index:k)}
  ce.dispatchThreads(grid,threadsPerThreadgroup:block);ce.endEncoding()
 }
 apply(backdrop,[pic,tube,paper,mark,canvas,ms])
 let re=cb.makeRenderCommandEncoder(descriptor:rp)!
 re.setRenderPipelineState(debris)
 re.setVertexBytes(&u,length:bytes,index:0);re.setFragmentBytes(&u,length:bytes,index:0)
 re.setFragmentTexture(ms,index:0)
 re.drawPrimitives(type:.triangle,vertexStart:0,vertexCount:6*3000)
 re.endEncoding()
 apply(finish,[canvas,overlay,output,mark,before,dial,zeta,penline,get(remark)])
 cb.commit();cb.waitUntilCompleted();if let e=cb.error{fatalError("\(e)")}
 buf.withUnsafeMutableBytes{output.getBytes($0.baseAddress!,bytesPerRow:w*4,from:MTLRegionMake2D(0,0,w,h),mipmapLevel:0)}
 FileHandle.standardOutput.write(buf)
 if f%240==0 {FileHandle.standardError.write(Data("frame \(f)  \(Date().timeIntervalSince(started))s\n".utf8))}
}
for f in stride(from:Int(args[2])!,to:Int(args[3])!,by:Int(args[4])!){autoreleasepool{frame(f)}}
