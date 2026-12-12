// Contact light and sky visibility for this one repeated room. Build natively on macOS.
#include <algorithm>
#include <vector>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <dispatch/dispatch.h>
using namespace std;
using V=float __attribute__((ext_vector_type(3)));
static V lo(V a,V b){return __builtin_elementwise_min(a,b);}
static V hi(V a,V b){return __builtin_elementwise_max(a,b);}
static float dot(V a,V b){V c=a*b;return c.x+c.y+c.z;}
static V cross(V a,V b){return a.yzx*b.zxy-a.zxy*b.yzx;}
static V unit(V a){return a*(1.f/sqrtf(dot(a,a)+1e-20f));}
struct Tri {V v,a,b,mid;};
struct Node {V l,h;int start,n,c1,c2;};
vector<Tri> tris;vector<Node> nodes;
int build(int start,int n){
 V l={1e6,1e6,1e6},h=-l,lm=l,hm=h;
 for(int i=start;i<start+n;i++){auto&t=tris[i];l=lo(l,lo(t.v,lo(t.v+t.a,t.v+t.b)));h=hi(h,hi(t.v,hi(t.v+t.a,t.v+t.b)));lm=lo(lm,t.mid);hm=hi(hm,t.mid);}
 int id=nodes.size();nodes.push_back({l-.00001f,h+.00001f,start,n,0,0});
 if(n<=7)return id;
 auto d=hm-lm;int k=(d.y>d.x?1:0);if(d.z>d[k])k=2;
 float split=(lm[k]+hm[k])*.5f;
 int m=partition(tris.begin()+start,tris.begin()+start+n,[=](const Tri& t){return t.mid[k]<split;})-tris.begin()-start;
 if(m==0||m==n)m=n/2;
 int a=build(start,m),b=build(start+m,n-m);
 nodes[id].n=0;nodes[id].c1=a;nodes[id].c2=b;return id;
}
float hit(V p,V dir,float dist){
 V inv=1.f/(dir+1.e-14f);int st[96]={0},s=1;
 while(s){
 auto &q=nodes[st[--s]];
 V t1=(q.l-p)*inv,t2=(q.h-p)*inv, mn=lo(t1,t2),mx=hi(t1,t2);
 if(max(max(0.f,mn.x),max(mn.y,mn.z))>min(min(dist,mx.x),min(mx.y,mx.z)))continue;
 if(!q.n){st[s++]=q.c1;st[s++]=q.c2; continue;}
 for(int j=q.start;j<q.start+q.n;j++){
 const auto&t=tris[j];V a=cross(dir,t.b),b=p-t.v;
 float det=dot(t.a,a);if(fabsf(det)<1e-11f)continue;
 float k=1.f/det,u=dot(b,a)*k;if(u<0||u>1)continue;
 V w=cross(b,t.a);float v=dot(dir,w)*k;if(v<0||v+u>1)continue;
 float z=dot(t.b,w)*k;if(z>.0001f&&z<dist)dist=z;
 }
 }return dist;
}
struct Vertex{float v[12]; V p(){return {v[0],v[1],v[2]};}V n(){return {v[3],v[4],v[5]};}};
struct Irr{float ao,sky,front;};
vector<Vertex> vs;vector<Irr> result;
int rays;
void shade(size_t chunk){
 for(int i=chunk*64;i<min((int)vs.size(),(int)chunk*64+64);i++){
 auto v=vs[i];V n=unit(v.n()),p=v.p()+n*.004f;
 V a=unit(cross(n,fabsf(n.y)<.92?V{0,1,0}:V{1,0,0})),b=cross(n,a);
 float occ=0,sky=0,front=0;
 for(int j=0;j<rays;j++){
 float u=(j+.5f)/rays,phi=2.39996323f*j;
 V d=(a*cosf(phi)+b*sinf(phi))*sqrtf(u)+n*sqrtf(1-u);
 float t=hit(p,d,18.f);
 occ+=.52f*expf(-t*6.f)+.48f*expf(-t*1.35f);
 if(t>17.9f){
 if(d.x<0&&(-5-p.x)/d.x<(4-p.z)/max(.0001f,d.z))sky+=1;
 else front+=1;
 }
 }
 result[i]={1-occ/rays,sky/rays,front/rays};
 }
}
int main(int argc,char**argv){
 rays=atoi(argv[1]);int nv,ni,nb;FILE*f=fopen("tmp/mesh","rb");fread(&nv,4,1,f);fread(&ni,4,1,f);fread(&nb,4,1,f);vs.resize(nv);result.resize(nv);fread(vs.data(),sizeof(Vertex),nv,f);
 vector<unsigned> ix(ni);fread(ix.data(),4,ni,f);fclose(f);
 for(int i=0;i<nb;i+=3){
 auto v=vs[ix[i]],w=vs[ix[i+1]],q=vs[ix[i+2]];if(v.v[11]>=7&&v.v[11]<=9)continue;
 V x=v.p(),a=w.p()-x,b=q.p()-x;
 tris.push_back({x,a,b,x+(a+b)*(1.f/3.f)});
 }
 build(0,tris.size());
 dispatch_apply((nv+63)/64,dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0),^(size_t i){shade(i);});
 f=fopen("assets/light.bin","wb");fwrite(result.data(),sizeof(Irr),nv,f);fclose(f);
}
