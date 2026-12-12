#include <CommonCrypto/CommonDigest.h>
// Each invocation streams one shot interval. No asset loaders.
#import <Foundation/Foundation.h>
#import <Metal/Metal.h>
#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <cmath>
#include <vector>
#include <string>
#include <unistd.h>
#include <chrono>
#include <thread>
#include <sys/statvfs.h>
using namespace std;
struct P {int shot,frame,start,end;int W,H,k,seed;float time,u,sz,extra;};
static int cut[]={26,302,448,594,890,1042,1186,1344,1636,1786,1932,2084,2228,2376,2970,3120,3268,3424,3574,3600};
static id<MTLDevice> dev;
static id<MTLLibrary> lib;
static id<MTLCommandQueue> deviceQ;
static int ms=4;
static const int TW=4096,TH=1792,NX=1344,NZ=512;
#include "scene.hpp"
static void die(NSError* e){fprintf(stderr,"Metal: %s\n",[[e description] UTF8String]);exit(3);}
static void finish(id<MTLCommandBuffer> b){[b commit];[b waitUntilCompleted];if(b.error)die(b.error);}
static id<MTLTexture> tex(MTLPixelFormat fmt,int w,int h,MTLTextureUsage usage,int levels=1,int samples=1,bool mem=false){
    auto d=[MTLTextureDescriptor texture2DDescriptorWithPixelFormat:fmt width:w height:h mipmapped:NO];
    d.usage=usage;d.storageMode=mem?MTLStorageModeMemoryless:MTLStorageModePrivate;
    d.mipmapLevelCount=levels;
    if(samples>1){d.textureType=MTLTextureType2DMultisample; d.sampleCount=samples;}
    auto t=[dev newTextureWithDescriptor:d];if(!t)die(nil);return t;
}
static id<MTLComputePipelineState> compute(NSString *name){
    NSError *err=nil; auto p=[dev newComputePipelineStateWithFunction:[lib newFunctionWithName:name] error:&err];
    if(!p)die(err);return p;
}
static id<MTLRenderPipelineState> pipe(NSString *vs,NSString *fs,bool blend=false){
    MTLRenderPipelineDescriptor *d=[MTLRenderPipelineDescriptor new];
    d.rasterSampleCount=ms;d.vertexFunction=[lib newFunctionWithName:vs];d.fragmentFunction=[lib newFunctionWithName:fs];
    d.colorAttachments[0].pixelFormat=MTLPixelFormatRGBA8Unorm;
    d.depthAttachmentPixelFormat=MTLPixelFormatDepth32Float;
    if(blend){auto a=d.colorAttachments[0];a.blendingEnabled=YES;a.sourceRGBBlendFactor=MTLBlendFactorSourceAlpha;a.destinationRGBBlendFactor=MTLBlendFactorOneMinusSourceAlpha;}
    NSError*err=nil; auto p=[dev newRenderPipelineStateWithDescriptor:d error:&err];if(!p)die(err);return p;
}
static void dispatch(id<MTLComputeCommandEncoder> enc,id<MTLComputePipelineState> cs,int w,int h){
    [enc setComputePipelineState:cs];
    [enc dispatchThreads:MTLSizeMake(w,h,1) threadsPerThreadgroup:MTLSizeMake(16,8,1)];[enc endEncoding];
}
static void params(id<MTLRenderCommandEncoder> enc,P& p){
    [enc setVertexBytes:&p length:sizeof(p) atIndex:0];[enc setFragmentBytes:&p length:sizeof(p) atIndex:0];
}
static int layerCount(int s){return (s==5||s==14||s==15||s==16||s==17||s==18)?3:4;}
static void checkdisk(){
    struct statvfs v;
    if(!statvfs(".",&v) && v.f_bavail*double(v.f_frsize) < 5.03*1073741824.){fprintf(stderr,"disk pause\n");exit(75);}
}
int main(int argc,char **argv){@autoreleasepool {
    if(argc<6){fprintf(stderr,"alps world.metal first count width height [step]\n");return 1;}
    const int first=atoi(argv[2]),count=atoi(argv[3]),W=atoi(argv[4]),H=atoi(argv[5]),step=argc>6?atoi(argv[6]):1;
    int s=-1;while(s<19 && first>=cut[s+1])++s;
    if(s<0||s>=19||first+(count-1)*step>=cut[s+1])return 2;
    checkdisk();
    dev=MTLCreateSystemDefaultDevice();if(!dev)die(nil); deviceQ=[dev newCommandQueue];
    NSError *err=nil;
    auto src=[NSString stringWithContentsOfFile:[NSString stringWithUTF8String:argv[1]] encoding:NSUTF8StringEncoding error:&err];
    if(!src)die(err);
    MTLCompileOptions *opt=[MTLCompileOptions new];opt.fastMathEnabled=NO;
    lib=[dev newLibraryWithSource:src options:opt error:&err]; if(!lib)die(err);
    auto prep=compute(@"shape"),paint=compute(@"light"),post=compute(@"expose");
    auto land=pipe(@"skyV",@"terrainF"),sky=pipe(@"skyV",@"skyF");
    auto cover=compute(@"cover");
    auto visible=[dev newBufferWithLength:W*H*4*4 options:MTLResourceStorageModePrivate];
    auto rd=MTLTextureUsageShaderRead,wr=MTLTextureUsageShaderWrite,rt=MTLTextureUsageRenderTarget;
    auto refresh=static_cast<MTLTextureUsage>(rd|wr);
    auto zbuf=tex(MTLPixelFormatDepth32Float,W,H,rt,1,ms,true);
    auto msaa=tex(MTLPixelFormatRGBA8Unorm,W,H,rt,1,ms,true);
    auto hdr=tex(MTLPixelFormatRGBA8Unorm,W,H,static_cast<MTLTextureUsage>(rd|rt));
    auto out=[dev newBufferWithLength:W*H*4 options:MTLResourceStorageModeShared];
    MTLDepthStencilDescriptor *ds=[MTLDepthStencilDescriptor new];
    ds.depthCompareFunction=MTLCompareFunctionGreaterEqual;ds.depthWriteEnabled=YES;auto depth=[dev newDepthStencilStateWithDescriptor:ds];
    P p={s,first,cut[s],cut[s+1],W,H,0,240613+s*7919,0,0,0,0};
    int L=layerCount(s); id<MTLTexture> elev[6],albedo[6];
    for(int k=0;k<L;k++){@autoreleasepool{
        p.k=k;
        elev[k]=tex(MTLPixelFormatR32Float,TW,TH,refresh);
        albedo[k]=tex(MTLPixelFormatRGBA8Unorm,TW,TH,refresh,6);
        auto b=[deviceQ commandBuffer];
        for(int pass=0;pass<2;pass++){
            auto e=[b computeCommandEncoder];
            [e setBytes:&p length:sizeof(p) atIndex:0];
            [e setTexture:elev[k] atIndex:0];
            if(pass) [e setTexture:albedo[k] atIndex:1];
            dispatch(e,pass?paint:prep,TW,TH);
        }
        auto bl=[b blitCommandEncoder];[bl generateMipmapsForTexture:albedo[k]];[bl endEncoding];finish(b);
        usleep(14000);
    }}
    Scene scene(s);
    id<MTLBuffer> raw[2];
    if(!scene.street()&&s!=2&&s!=17){
        auto b=[deviceQ commandBuffer];auto cp=[b blitCommandEncoder];
        for(int k=2;k<=3;k++){
            raw[k-2]=[dev newBufferWithLength:TW*TH*4 options:MTLResourceStorageModeShared];
            [cp copyFromTexture:elev[k] sourceSlice:0 sourceLevel:0 sourceOrigin:MTLOriginMake(0,0,0) sourceSize:MTLSizeMake(TW,TH,1) toBuffer:raw[k-2] destinationOffset:0 destinationBytesPerRow:TW*4 destinationBytesPerImage:TW*TH*4];
            scene.height[k].data=(float*)raw[k-2].contents;
        }
        [cp endEncoding];finish(b);
    }
    scene.make();
    size_t verts=scene.geo.size();
    id<MTLBuffer> buf=nil;
    if(verts)buf=[dev newBufferWithBytes:scene.geo.data() length:verts*sizeof(MVert) options:MTLResourceStorageModeShared];
    vector<MVert>().swap(scene.geo);
    auto obj=pipe(@"geoV",@"geoF");
    auto shade=tex(MTLPixelFormatDepth32Float,3072,3072,static_cast<MTLTextureUsage>(rd|rt));
    {
        MTLRenderPipelineDescriptor *d=[MTLRenderPipelineDescriptor new];
        d.vertexFunction=[lib newFunctionWithName:@"shadowV"];
        d.depthAttachmentPixelFormat=MTLPixelFormatDepth32Float;
        auto shadow=[dev newRenderPipelineStateWithDescriptor:d error:&err];if(!shadow)die(err);
        auto b=[deviceQ commandBuffer];
        MTLRenderPassDescriptor *rp=[MTLRenderPassDescriptor renderPassDescriptor];
        rp.depthAttachment.texture=shade;rp.depthAttachment.clearDepth=1;rp.depthAttachment.loadAction=MTLLoadActionClear;rp.depthAttachment.storeAction=MTLStoreActionStore;
        auto r=[b renderCommandEncoderWithDescriptor:rp];
        ds.depthCompareFunction=MTLCompareFunctionLessEqual;
        [r setDepthStencilState:[dev newDepthStencilStateWithDescriptor:ds]];
        [r setRenderPipelineState:shadow];
        [r setVertexBytes:&p length:sizeof(p) atIndex:0];
        if(verts>scene.floors){
            [r setVertexBuffer:buf offset:0 atIndex:1];
            [r drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:scene.floors vertexCount:verts-scene.floors];
        }
        [r endEncoding];finish(b);
    }
    for(int n=0;n<count;++n){@autoreleasepool{
        auto begin=chrono::steady_clock::now();
        if(n%30==0)checkdisk();
        p.frame=first+n*step;p.time=(p.frame-p.start)/60.f;p.u=float(p.frame-p.start)/(p.end-p.start);
        auto b=[deviceQ commandBuffer];
        auto clear=[b blitCommandEncoder];[clear fillBuffer:visible range:NSMakeRange(0,W*H*4*4) value:0];[clear endEncoding];
        for(int k=0;k<L;k++){
            auto c=[b computeCommandEncoder];p.k=k;
            [c setBytes:&p length:sizeof(p) atIndex:0];[c setBuffer:visible offset:0 atIndex:1];
            [c setTexture:elev[k] atIndex:0];dispatch(c,cover,NX,NZ);
        }
        MTLRenderPassDescriptor *rp=[MTLRenderPassDescriptor renderPassDescriptor];
        auto ca=rp.colorAttachments[0];ca.texture=msaa;ca.resolveTexture=hdr;
        ca.loadAction=MTLLoadActionDontCare;ca.storeAction=MTLStoreActionMultisampleResolve;
        rp.depthAttachment.texture=zbuf;rp.depthAttachment.clearDepth=0;rp.depthAttachment.loadAction=MTLLoadActionClear;rp.depthAttachment.storeAction=MTLStoreActionDontCare;
        auto r=[b renderCommandEncoderWithDescriptor:rp];[r setDepthStencilState:depth];
        [r setRenderPipelineState:sky];params(r,p);[r drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:3];
        [r setFragmentTexture:shade atIndex:1];
        if(verts){
            [r setRenderPipelineState:obj];params(r,p);
            [r setVertexBuffer:buf offset:0 atIndex:1];[r drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:verts];
        }
        [r setRenderPipelineState:land];
        for(int k=L-1;k>=0;k--){
            p.k=k;params(r,p);
            [r setFragmentBuffer:visible offset:0 atIndex:1];
            [r setFragmentTexture:elev[k] atIndex:2];[r setFragmentTexture:albedo[k] atIndex:0];
            [r drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:3];
        }
        [r endEncoding];
        auto e=[b computeCommandEncoder];[e setBytes:&p length:sizeof(p) atIndex:0];[e setBuffer:out offset:0 atIndex:1];[e setTexture:hdr atIndex:0];
        dispatch(e,post,W,H); finish(b);
        if(count>1 && W==1920 && H==1080){
            for (int f : {122,648,1471,2111,2689,3185,3523})if(f==p.frame){
                unsigned char digest[CC_SHA256_DIGEST_LENGTH];
                CC_SHA256(out.contents,W*H*4,digest);
                fprintf(stderr,"HASH %d ",f);
                for(unsigned char u:digest)fprintf(stderr,"%02x",u);
                fprintf(stderr,"\n");
            }
        }
        if(fwrite(out.contents,4,W*H,stdout)!=(size_t)(W*H))return 4;
        // leave GPU headroom, never enqueue a second frame while the first is running
        double gpu=b.GPUEndTime-b.GPUStartTime;
        if(count>1)this_thread::sleep_until(begin+chrono::microseconds((int)max(27000.,gpu*1800000.)));
    }}
    fflush(stdout);return 0;
}}
