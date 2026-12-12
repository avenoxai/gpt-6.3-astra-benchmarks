import Foundation
import Metal
import MetalKit
let args=CommandLine.arguments,w=Int(args[1])!,h=w*16/9
let gpu=MTLCreateSystemDefaultDevice()!,queue=gpu.makeCommandQueue()!
let lib=try gpu.makeLibrary(source:String(contentsOfFile:"src/reel.metal",encoding:.utf8),options:nil)
let pipeline=try gpu.makeComputePipelineState(function:lib.makeFunction(name:"film")!)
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
let cuts:[Cut]=[
 talk(0,[868,308,281,304]),
 word(0.87,0,-1.5),word(1.12,1,0.6),word(1.29,3,-1.1),word(1.43,4,0.8),word(1.56,6,-0.3),word(1.66,5,1.2),word(1.76,2,-0.6),
 talk(1.9,[868,296,263,280]),
 talk(2.63,[640,343,858,675],1),talk(3.03,[461,251,514,490],2),talk(3.46,[868,305,283,300]),
 Cut(4.57,black,8),
 live(4.80,"ders",235,743,287,321,28),
 live(5.40,"ders",250,787,231,251,61,1),
 Cut(5.60,mfo,9,[249,125,139,0]),
 live(6.4,"kapi",60,742,287,314,109,2),
 live(7.2,"yazi",74,197,350,388,4),
 live(7.5,"yazi",96,421,425,172,3,1),
 Cut(7.8,chalk,3,[470,857,471,0]),
 roll(8,old[0],1080,1115,1050,-12,1),roll(8.3,old[1],1130,1450,1090,5,1),roll(8.6,old[2],1277,1950,1660,-3,1),
 roll(8.8,book,769,1494,890,4),roll(9.1,old[0],1510,2150,1128,7),roll(9.4,book2,756,1441,1230,-7),roll(9.6,old[2],1434,2152,1409,4),
 word(9.9,0,-1),word(10.0,1,0.5),word(10.10,4,-0.4),
 Cut(10.2,k,1,[661,227,179,68],0),
 Cut(10.4,chalk,3,[470,863,933,0]),
 Cut(10.7,black,5),Cut(11.2,black,5,Vec.zero,1),
 bot(12.0,0,-1.55),bot(12.15,2,0.7),bot(12.28,5,-0.5),bot(12.40,4,1.2),bot(12.5,3,-0.75),bot(12.6,1,0.6),
 Cut(12.8,lean,6,[861,530,1196,-6],1),Cut(13.1,lean,6,[1238,905,1515,5],1),
 Cut(13.6,lean,6,[687,563,835,1],1),Cut(13.9,lean,6,[1560,1257,1440,-3],1),
 Cut(14.2,lean,6,[720,293,1170,2]),
 live(14.4,"yazi",174,246,413,338,77),
 live(15.2,"masa",125,932,292,328,65,2),
 live(15.8,"yazi",101,400,435,210,11,1),
 word(16,1,-0.5),word(16.1,3,0.7),word(16.2,4,-1),
 Cut(16.30,remark,1,[2025,565,468,57],-1.0),
 talk(16.54,[868,305,273,301]),
 Cut(17.36,black,8), Cut(17.60,jersey,7),
 Cut(19.2,"01-kurgu/tip/clay.png",1,[1600,1000,760,147],-0.65),Cut(20,black,8)
]
let caps:[(Float,Float,String)]=[
 (0,0.87,"hayal"),(1.28,1.9,"hip"),(1.9,2.63,"coz"),(3.03,3.55,"ama"),(3.55,4.13,"gor"),(4.13,4.57,"yani"),
 (4.8,5.6,"oniki"),(5.6,7.2,"isim"),(8,8.8,"eski"),(8.8,9.9,"rh"),(10.7,12.0,"yil"),
 (12.8,14.20,"ile"),(14.4,16.0,"yayin"),(16.54,17.36,"tekrar"),(17.6,19.2,"fin")
]
var buf=Data(count:w*h*4);let started=Date()
func frame(_ f:Int){
 let t=Float(f)/60
 let n=cuts.lastIndex(where:{Int(round($0.a*60))<=f})!
 let shot=cuts[n],end=cuts[n+1].a,dt=max(0,t-shot.a)
 let title=caps.first(where:{ $0.0<=t && $0.1>t }) ?? (0,20,"")
 var pic:MTLTexture
 if shot.mode==0 || shot.mode==2 {
  let id=shot.mode==2 ? Int(shot.idx+25*dt) : (t<2.87 ? Int(t*30) : 100+max(0,Int((t>15.0 ? t-16.31:t-3.03)*30)))
  pic=get(String(format:"01-kurgu/%@/%03d.jpg",shot.src,id),false)
 } else {pic=get(shot.src)}
 let label=args.contains("cover") ? "afis":title.2
 let overlay=label.isEmpty ? paper:get("01-kurgu/tip/"+label+".png")
 var u:[Vec]=[[t,dt,dt/(end-shot.a),end-t],[Float(shot.mode),Float(n),shot.fx,Float(f)],shot.m,[t-title.0,title.1-t,label.isEmpty ? 0:1,Float(w)]]
 let cb=queue.makeCommandBuffer()!,encoder=cb.makeComputeCommandEncoder()!
 encoder.setComputePipelineState(pipeline)
 encoder.setBytes(&u,length:MemoryLayout<Vec>.stride*u.count,index:0)
 for (i,tex) in [pic,overlay,paper,mark,curve,output].enumerated(){encoder.setTexture(tex,index:i)}
 encoder.dispatchThreads(grid,threadsPerThreadgroup:block);encoder.endEncoding()
 cb.commit();cb.waitUntilCompleted();if let e=cb.error{fatalError("\(e)")}
 buf.withUnsafeMutableBytes{output.getBytes($0.baseAddress!,bytesPerRow:w*4,from:MTLRegionMake2D(0,0,w,h),mipmapLevel:0)}
 FileHandle.standardOutput.write(buf)
 if f%240==0 {FileHandle.standardError.write(Data("frame \(f)  \(Date().timeIntervalSince(started))s\n".utf8))}
}
for f in stride(from:Int(args[2])!,to:Int(args[3])!,by:Int(args[4])!){autoreleasepool{frame(f)}}
