from pathlib import Path
p=Path("draw.mm")
s=p.read_text().replace('#import <Metal/Metal.h>','#import <Metal/Metal.h>\n#import <MetalKit/MetalKit.h>').replace('critical.metal','proof.metal')
s=s.replace(' auto atlas=', ''' auto acc=mk(MTLPixelFormatRGBA16Float,W,H,false,false);
 auto depD=[MTLTextureDescriptor texture2DDescriptorWithPixelFormat:MTLPixelFormatDepth32Float width:W height:H mipmapped:NO];depD.usage=MTLTextureUsageRenderTarget;depD.storageMode=MTLStorageModePrivate;
 auto dep=[dev newTextureWithDescriptor:depD];
 MTLDepthStencilDescriptor *dd=[MTLDepthStencilDescriptor new];dd.depthCompareFunction=MTLCompareFunctionLessEqual;dd.depthWriteEnabled=YES;
 auto dw=[dev newDepthStencilStateWithDescriptor:dd];dd.depthWriteEnabled=NO;auto dr=[dev newDepthStencilStateWithDescriptor:dd];
 MTKTextureLoader *loader=[[MTKTextureLoader alloc] initWithDevice:dev];auto load=[&](NSString*name){auto file=[NSURL fileURLWithPath:[@"../../materyal/arsiv/" stringByAppendingString:name]];return [loader newTextureWithContentsOfURL:file options:@{MTKTextureLoaderOptionSRGB:@NO,MTKTextureLoaderOptionGenerateMipmaps:@YES} error:nil];};
 auto remark=load(@"remark-1.png");auto hist=load(@"print-000.jpg");if(!remark||!hist){NSLog(@"missing scan");return 1;}
 auto atlas=''')
s=s.replace('d.vertexFunction=', 'd.depthAttachmentPixelFormat=MTLPixelFormatDepth32Float;d.vertexFunction=')
s=s.replace('auto finish=', 'auto papers=pipe(@"sheet",@"paper",false);auto sum=[dev newComputePipelineStateWithFunction:[l newFunctionWithName:@"add"] error:nil];auto finish=')
s=s.replace('argv[2]):90','argv[2]):65').replace(' auto cmd=[q commandBuffer];auto d=', ' auto cmd=[q commandBuffer];int samples=argc>4?atoi(argv[4]):7;for(int j=0;j<samples;j++){auto d=')
s=s.replace('  auto e=[cmd renderCommandEncoderWithDescriptor:d];','  d.depthAttachment.texture=dep;d.depthAttachment.loadAction=MTLLoadActionClear;d.depthAttachment.storeAction=MTLStoreActionDontCare;d.depthAttachment.clearDepth=1.;auto e=[cmd renderCommandEncoderWithDescriptor:d];')
s=s.replace('float(i)/89','(float(i)+.44f*((j+.5f)/samples-.5f))/64')
s=s.replace('  [e setRenderPipelineState:fg];','''  [e setDepthStencilState:dw];[e setRenderPipelineState:papers];[e setFragmentTexture:remark atIndex:1];[e setFragmentTexture:hist atIndex:2];[e setVertexBytes:v length:4 atIndex:0];[e drawPrimitives:MTLPrimitiveTypeTriangle vertexStart:0 vertexCount:16*24*6 instanceCount:652];
  [e setDepthStencilState:dr];[e setRenderPipelineState:fg];''')
s=s.replace('420*23*53,38000,1800,76','300*98,39000,1230').replace('k<4;k++','k<3;k++')
s=s.replace('  [blur1 encodeToCommandBuffer:', '''  auto sc=[cmd computeCommandEncoder];[sc setComputePipelineState:sum];[sc setTexture:img atIndex:0];[sc setTexture:acc atIndex:1];float sv[2]={float(j),float(samples)};[sc setBytes:sv length:8 atIndex:0];[sc dispatchThreads:MTLSizeMake(W,H,1) threadsPerThreadgroup:MTLSizeMake(16,16,1)];[sc endEncoding];}
  [blur1 encodeToCommandBuffer:''').replace('sourceTexture:img','sourceTexture:acc').replace('[ce setTexture:img','[ce setTexture:acc')
p.write_text(s)
