// Geometry in the same +Z-forward space as world.metal. No sprite or image assets.
#include <cstdint>
#include <array>
constexpr float PI=3.14159265358979f;
struct Vec{
    float x,y,z;
    Vec operator+(Vec b)const{return {x+b.x,y+b.y,z+b.z};}
    Vec operator-(Vec b)const{return {x-b.x,y-b.y,z-b.z};}
    Vec operator*(float a)const{return {x*a,y*a,z*a};}
};
const Vec up={0,1,0},east={1,0,0},north={0,0,1};
inline Vec cross(Vec a,Vec b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
inline float norm(Vec a){return sqrtf(a.x*a.x+a.y*a.y+a.z*a.z);}
inline Vec unit(Vec a){return a*(1.f/max(.0000001f,norm(a)));}
inline float sat(float a){return max(0.f,min(1.f,a));}
inline float stepf(float a,float b,float x){float t=sat((x-a)/(b-a));return t*t*(3-2*t);}
inline float sq(float x){return x*x;}
struct MVert {Vec v; unsigned char r,g,b,kind;};
inline MVert vert(Vec p,Vec c,int k){return {p,(uint8_t)(sat(c.x)*255),(uint8_t)(sat(c.y)*255),(uint8_t)(sat(c.z)*255),(uint8_t)k};}
struct Field {
    float *data=nullptr;
    float read(float x,float z)const{
        x=max(0.f,min(float(TW-1.001f),TW*(x+1.44f)/2.88f-.5f));
        z=max(0.f,min(float(TH-1.001f),TH*(z+.91f)/1.42f-.5f));
        int i=int(x),j=int(z);
        auto b=data+TW*j+i;
        return ((1-(x-i))*b[0]+(x-i)*b[1])*(1-(z-j))+((1-(x-i))*b[TW]+(x-i)*b[TW+1])*(z-j);
    }
};
struct Scene{
    int s;uint32_t state;
    vector<MVert> geo;
    int floors=0;
    Field height[4];
    float fov;
    Scene(int shot):s(shot),state(0x572a6c81u+shot*1301u){
        fov=street()?.59f:s==13?.445f:(s==6||s==7)?.392f:s==11?.28f:.31f;
    }
    bool street()const{return s==5||s==14||s==15||s==16||s==18;}
    float rnd(){state=state*1664525u+1013904223u;return (state>>8)/16777216.f;}
    float rr(float a,float b){return a+rnd()*(b-a);}
    void tri(Vec a,Vec b,Vec c,Vec col,int k=0){
        geo.push_back(vert(a,col,k));geo.push_back(vert(b,col,k));geo.push_back(vert(c,col,k));
    }
    void quad(Vec a,Vec b,Vec c,Vec d,Vec col,int k=0){
        tri(a,b,c,col,k);tri(a,c,d,col,k);
    }
    void box(Vec p,Vec x,Vec y,Vec z,Vec col){
        quad(p,p+x,p+x+y,p+y,col);
        quad(p+z,p+z+x,p+z+x+y,p+z+y,col*.77f);
        quad(p,p+y,p+y+z,p+z,col*.72f);
        quad(p+x,p+x+y,p+x+y+z,p+x+z,col*.88f);
        quad(p+y,p+y+x,p+y+x+z,p+y+z,col*1.05f);
    }
    void twig(Vec a,Vec b,float w,float end,Vec col,int sides=4){
        Vec ax=unit(b-a),X=unit(cross(ax,fabs(ax.z)<.93f?north:east)),Z=cross(ax,X);
        for(int i=0;i<sides;i++){
            float p=i*(2*PI/sides),q=(i+1)*(2*PI/sides);
            Vec d=X*cosf(p)+Z*sinf(p),e=X*cosf(q)+Z*sinf(q);
            quad(a+d*w,b+d*end,b+e*end,a+e*w,col*(.78+.15*d.y+.11*d.x+rr(-.06,.06)));
        }
    }
    Vec ground(int k,float x,float z) const {
        float dist=street()?(k==2?5.45:2.85):(k==2?4.9:2.85);
        float u=dist*fov;
        return Vec{x*u,height[k].read(x,z)*u,dist+z*u};
    }
    float center(float z)const{
        if(s==5)return .019f+.017f*z*z+.055f*sinf(2.1f*z-.94f);
        if(s==14)return .013f+.062f*z-.021f*z*z;
        if(s==15)return -.093f*sinf(1.3f*z-1.8f)-.027f*z;
        if(s==18)return -.10f+.21f*sinf(2.28f*z+.5f)-.063f*z;
        return -.034f*z+.011f*sinf(4.3f*z);
    }
    float roadW(float z)const{return s==18?.29f+.054f*sinf(8*z):s==16?.143f:.166f;}
    float pavement(float x,float z)const{
        float dx=x-center(z),a=fabsf(dx)-roadW(z);
        float jig=.0042f*sinf(x*42+z*14)*sinf(47*z-x*8)+.0025f*sinf(z*134+48*x)+.004f*sinf(33*x-z*11);
        if(s==18)return -.192f+stepf(-.004,.051,a+jig*1.86f)*(.032f+.017f*sinf(x*8+z*3)+jig*.7f);
        float base=-.216f+.010f*sinf(2*z-.5f)+.017f*z-.105f*max(z-3.f,0.f);
        float hill=stepf(-.016f,.064f,a+jig)*((s==16?.065f:.039f)+.009f*sinf(z*9)+jig);
        float far=max(0.f,a-.058f);
        float grade=(s==5?.74f:s==14?.32f:s==16?.67f:.11f)*(dx>0?1.f:(s==15?.42f:-.89f));
        float tracks=(s==5?.009f:.002f)*expf(-sq((fabsf(dx)-.081f)*67));
        if(s==14)grade*=dx>0?stepf(.35,.65,a):stepf(.22,.58,a);
        return base+hill+far*(grade+.029f*sinf(z*14))+.088f*jig-tracks;
    }
    Vec roadPt(float u,float z)const{float x=u+center(z);return {x,pavement(x,z),z};}
    void floor(){
        for(int j=0;j<525;j++){
            float z=.05f+6.f*sq(j/525.f),z2=.05f+6.f*sq((j+1)/525.f);
            const int nx=212;
            auto point=[&](int i,float t){float u=i/float(nx);return roadPt(.79f*u+2.31f*u*u*u*u*u,t);};
            for(int i=-nx;i<nx;i++){
                Vec a=point(i,z),b=point(i+1,z),c=point(i+1,z2),d=point(i,z2);
                quad(a,b,c,d,Vec{.9,.9,.95},1);
            }
        }floors=int(geo.size());
    }
    // Cones of individual boughs with secondary drooping twigs and a cap of snow.
    void fir(Vec b,float H,float frost,int detail=0,float breadth=1.f){
        Vec pine=(s==7||s==1)?Vec{.154,.125,.084}:Vec{.093,.115,.083};
        pine=pine*rr(.6,1.37);
        Vec white={.916,.928,.954},trunk={.26,.184,.131};
        float lean=rr(-.046,.046),phase=rr(0,6.28),W=rr(.139,.212)*H*breadth;
        if(detail>0)twig(b-up*(H*.07),b+Vec{lean,.98,0}*H,H*.014,H*.002,trunk,5);
        int N=detail==0?5:detail==1?11:19;
        if(detail==0){
            for(int j=0;j<5;j++){
                float r=j*.19f;Vec t=b+Vec{r*lean,r,0}*H;
                float w=(1-r)*W*rr(.85,1.26);
                float spin=phase+j*2.7f;
                for(int k=0;k<6;k++){
                    float a=spin+k*1.0472f;
                    Vec l=t+Vec{cosf(a)*w,H*rr(-.028,.086),sinf(a)*w};
                    Vec g=t+Vec{cosf(a+1.048f)*w,H*rr(-.031,.084),sinf(a+1.048f)*w};
                    Vec v=t+Vec{lean*.14f,min(.41f,1.f-r),0}*H;
                    Vec color=pine*(rr(.57,1.14)+.205*cosf(a));
                    tri(l,g,v,color,2);
                    if(rnd()<frost)tri(l+(v-l)*.38f+up*(.014*H),g+(v-g)*.53f+up*(.013*H),v+up*(H*.013f),white*rr(.56,.95),2);
                }
            }
            return;
        }
        for(int j=0;j<N;j++){
            float r=.1f+.873f*j/N;
            Vec p=b+Vec{r*lean,r,0}*H;
            int branches=(detail==1?6:10);
            for(int i=0;i<branches;i++){
                float a=i*2*PI/branches+j*2.401f+phase+rr(-.21,.21);
                Vec dir={cosf(a),0,sinf(a)},side={sinf(a),0,-cosf(a)};
                float len=W*powf(1.05-r,.75f)*rr(.69,1.29);
                float width=len*rr(.155,.294);
                Vec mid=p+dir*(.62f*len)-up*(len*rr(.012,.41));
                Vec tip=mid+dir*(len*.4f)+up*(len*rr(-.48,.19));
                Vec tint=pine*rr(.7,1.73);
                for(int k:{-1,1}){
                    Vec d=side*float(k),m=mid+d*width-up*(width*.87);
                    tri(p,m,tip,tint,2);tri(p,mid,m,tint*1.25f,2);tri(mid,m,tip,tint*.8f,2);
                    if(detail>=2)for(int g=0;g<6;g++){
                        float l=rr(.19,.98);Vec root=p+(tip-p)*l;
                        Vec tail=root+d*(width*rr(.51,1.71))+dir*(.19f*len)-up*(width*rr(.41,2.11));
                        tri(root,tail,root+dir*(len*.25),tint*rr(.74,1.24),2);
                        if(rnd()<frost*.67)tri(root+up*(width*.22f),tail+up*(width*.25f),root+dir*(len*.203)+up*(width*.2f),white*rr(.52,.88),2);
                    }
                    if(rnd()<frost){
                        Vec top=mid+up*(width*.62),base=p+up*(width*.45),rim=tip+up*(width*.42);
                        Vec edge=m+up*(width*.68);
                        Vec col=white*rr(.77,1.05);
                        tri(base,top,edge,col,2);tri(top,rim,edge,col*.93f,2);
                        tri(edge,rim,tip,col*.81f,2);tri(edge,m,tip,col*.64f,2);
                    }
                }
            }
        }
    }
    void crown(Vec p,Vec d,float radius,int depth,float snow){
        Vec b=p+d;
        Vec bark={.238,.182,.149};
        twig(p,b,radius,radius*.59,bark,depth>2?5:3);
        if(snow>0&&rnd()<snow)twig(p+up*radius,b+up*(.67f*radius),radius*.58f,radius*.46f,{.91,.92,.946},3);
        if(depth==0)return;
        for(int i=0;i<3;i++){
            float a=rr(0,6.2832),w=i==0?.27:.85;
            Vec dn=unit(unit(d)+Vec{cosf(a),rr(-.54,.86),sinf(a)}*w);
            crown(i==0?b:b-d*rr(0,.4),dn*(norm(d)*rr(.546,.838)),radius*rr(.47,.693),depth-1,snow);
        }
    }
    void bare(Vec p,float h,int detail=4,float snow=.38f){
        crown(p,{rr(-.047,.057)*h,h*.395f,rr(-.075,.085)*h},h*.018f,detail+1,snow);
        for(int i=0;i<6;i++){
            float a=rr(0,6.28);
            crown(p+up*(.214f*h),Vec{cosf(a)*.132f,rr(.12,.226),sinf(a)*.132f}*h,h*.009,detail,snow);
        }
    }
    void chalet(Vec pos,float w,float angle,bool luxe=false,bool chapel=false){
        Vec x={cosf(angle)*w,0,sinf(angle)*w},z={-sinf(angle)*w,0,cosf(angle)*w},y=up*w;
        Vec wood=Vec{.491,.309,.181}*rr(.62,1.13),wall=rnd()<.45?Vec{.883,.806,.71}:wood;
        Vec snow={.991,.978,.956},glass={.055,.103,.126};
        Vec p=pos-x*.5-z*.51-y*.23;
        float high=chapel?1.573f:rr(.61,.91);
        box(p,x,y*high,z*1.02,wall);
        box(p+y*high*.748f-x*.02f-z*.018f,x*1.04f,y*(high*.255),z*1.06,wood*.8);
        Vec r=p+y*high;
        float cap=chapel?.928:.361;
        Vec top=r+x*.5+y*cap;
        tri(r,r+x,top,wood);
        for(int sign:{-1,1}){
            float off=sign==-1?-.127f:1.127f;
            Vec a=r+x*off-z*.139f-y*.049f,b=top-z*.139f,dx=z*1.30f,dy=y*.068;
            quad(a,b,b+dx,a+dx,wood*.55);
            quad(a+dy,b+dy,b+dy+dx,a+dy+dx,snow*(sign==1?1.f:.82f),3);
            quad(a,a+dy,b+dy,b,snow*.72);
            quad(a,a+dy,a+dy+dx,a+dx,snow*.668);
        }
        box(r+x*.19+z*.69,x*.108,y*.469,z*.13,wood*.638);
        box(r+x*.179+z*.68+y*.461,x*.13,y*.047,z*.15,snow);
        if(chapel){
            twig(top+z*.3,top+z*.3+y*.42,w*.012,w*.012,wood);
            twig(top+z*.3+y*.3-x*.1,top+z*.3+y*.3+x*.1,w*.012,w*.012,wood);
        }
        for(int side=0;side<3;side++){
            Vec along=side==0?x:z;Vec pp=p+(side==2?x*1.005f:side==1?x*-.005f:z*-.005f);
            Vec front=side==0?z*-.012f:x*(side==1?-.012:.012);
            for(int i=0;i<3;i++){
                Vec b=pp+along*(.129f+i*.291f)+y*high*.493f;
                quad(b,b+y*.152,b+y*.152+along*.126,b+along*.126,glass);
                if(luxe){
                    box(b+along*.058+front,along*.012,y*.142,front,wall);
                    box(b+front+y*.086,along*.126,y*.012,front,wall);
                    box(b+front-along*.064,along*.063,y*.15,front,wood*.72);
                    box(b+front+along*.126,along*.063,y*.15,front,wood*.72);
                }
            }
        }
        if(luxe){
            for(int i=0;i<15;i++)box(p+y*(.047*i)-z*.008,x,y*.006,z*.008,wood*.4);
            box(p+x*.407-z*.022,x*.191,y*.558,z*.02,wood*.43);
            box(p-z*.158+y*.462,x,y*.035,z*.16,wood*.57);
            for(int j=0;j<22;j++)box(p-z*.158+y*.47+x*(j*.046),x*.023,y*.148,z*.024,wood);
            box(p-z*.166+y*.602,x,y*.032,z*.04,snow);
        }
    }
    void roadside(){
        floor();
        if(s==14||s==5){
            for(int m:{-1,1})for(int i=0;i<20;i++){
                float z=.42f+i*.189f;
                auto post=[&](float zz){float x=center(zz)+m*(roadW(zz)+.064f);return Vec{x,pavement(x,zz)-.022f,zz};};
                Vec a=post(z),b=post(z+.189);
                Vec wood={.363,.279,.189};
                twig(a,a+up*.136f,.0065,.0062,wood,5);
                for(float t:{.078f,.118f}){
                    Vec v=a+up*t,u=b+up*t;
                    quad(v,u,u+up*.012,v+up*.012,wood*1.2);
                    twig(v+up*.012,u+up*.012,.0036,.0027,{.928,.924,.97});
                }
            }
        }
        if(s==14){
            chalet({-.276f,pavement(-.276,1.57f),1.57f},.26f,-.435f,true);
            chalet({.543f,pavement(.543,2.42f),2.42f},.412f,.32f,true);
            bare({-.503f,pavement(-.503,.851f),.851f},.86f,5,.051f);
            bare({-.556f,pavement(-.556,1.99f),1.99f},.741f,4,.718f);
        }
        if(s==5)chalet({-.262f,pavement(-.262f,2.48f),2.48f},.289f,-.37f,true);
        if(s==18){
            for(int i=0;i<13;i++)chalet({rr(-1.29,1.43),-.156f,rr(2.93,4.05)},rr(.093,.206),rr(-.5,.5),false,i==2);
            for(int i=0;i<137;i++){
                float z=rr(.61,2.26),x=center(z)+roadW(z)*rr(.52,1.03)*(rnd()<.72?-1:1);
                float w=rr(.004,.028);Vec a={x,-.201f,z};
                twig(a,a+up*(.81*w),1.23*w,.71*w,{.161,.127,.116},7);
                twig(a+up*(.8*w),a+up*(1.16*w),.87*w,.69*w,{.909,.928,.96},7);
            }
        }
        int count=s==15?258:s==18?262:s==16?42:132;
        for(int i=0;i<count;i++){
            float z=rr(.51,5.84),m=rnd()<.5?-1:1,delta=rr(.025,s==15?.59:1.46);
            if(s==15&&i<62){z=.42f+.082f*i;m=i%2?-1:1;delta=rr(.04,.134);}
            float x=center(z)+m*(roadW(z)+delta);
            Vec pos={x,pavement(x,z),z};
            if(s==16&&m>0)continue;
            if(s==16&&z<2.3f)continue;
            if(s==14&&((z<2.43&&m<0)||(m>0&&z<1.96)))continue;
            if(s==5&&m<0&&z<2.75&&delta<.4)continue;
            if(s==18&&z<1.76f)continue;
            float h=rr(.296,.846)*(s==18?.59:s==16?.61:1.);
            int level=z<2.16&&fabs(x)<1.26?2:z<3.41?1:0;
            if((s!=15&&rnd()<.19&&level>0)|| (s==18&&m>0&&z<2.39))bare(pos,h,level==2?4:2,.63f);
            else fir(pos,h,s==15?.951:s==5?.422:s==18?.121:.771,level);
        }
        if(s==16){
            bare({.65f,pavement(.65f,2.22f),2.22f},.58f,5,.82f);
            fir({-.49f,pavement(-.49f,2.44f),2.44f},.43f,.652f,2);
        }
        if(s==5)bare({.502f,pavement(.502f,1.68f),1.68f},.796f,5,.77f);
    }
    void make(){
        geo.reserve(2400000);
        if(street()){roadside();return;}
        float u=2.85f*fov;
        if(s==0||s==1||s==3||s==4||s==6||s==7||s==8||s==9||s==10||s==11||s==12||s==13){
            int count=s==13?11528:s==1||s==3?5890:s==8||s==9?3030:s==0?1852:s==11?2547:s==4?1436:631;
            for(int i=0;i<count;i++){
                float x=rr(-1.09,1.09),z=rr(-.716f,s==13?.183:.162);
                Vec v=ground(3,x,z);
                float H=rr(.011,.039)*u,ice=rr(.04,.45);
                int detail=0;
                if(s!=13&&v.y<-.67*u)continue;
                switch(s){
                    case 0:if(x<.46||v.y>-.29*u)continue;H*=.51;break;
                    case 1:H*=1.19f;ice=.04;break;
                    case 4:if(sin(17*x-11*z)<.65||v.y>-.27*u)continue;H*=.72f;break;
                    case 6:if(z<.001)continue;H*=1.9;detail=1;break;
                    case 7:if(sin(13*x-7*z)+cos(7*x+z)<.15||z>-.19)continue;
                            H=rr(.022,.134)*u;ice=.115;detail=z<-.51?1:0;break;
                    case 8:case 9:H*=.62;break;
                    case 10:H*=.83;break;
                    case 11:H*=2.6;ice=.016;break;
                    case 12:if(z<-.181||i>311)continue;H=rr(.18,.56)*u;ice=.85;detail=1;break;
                    case 13:{
                        float edge=.088+.093*sin(10*z)+.021*sin(34*z+14*x);
                        if(x<edge && x>-.389+.066*sin(11*z)&&z<-.024)continue;
                        H=rr(.032,.095)*u;ice=rr(.23,.73);detail=(z<-.24&&x>.18&&x<.74&&i%3==0)?1:0;break;
                    }
                }
                fir(v,H,ice,detail);
            }
        }
        if(s==12){
            for(int i=0;i<17;i++)fir(ground(3,rr(-.96,.97),rr(-.39,-.22)),rr(.39,.789)*u,.88,2);
        }
        if(s==7)for(int i=0;i<24;i++){
            Vec a=ground(3,rr(-.784,.81),rr(-.74,-.51));
            if(rnd()<.16)bare(a,rr(.126,.294)*u,3,.05);else fir(a,rr(.098,.286)*u,.193,2);
        }
        if(s==4){
            Vec a={-.86f*u,-.193f*u,2.57},b={-.151f*u,-.396f*u,2.71};
            for(float m:{-.003f,.003f})twig(a+up*m,b+up*m,.00091,.00082,{.16,.139,.16});
            for(int i=0;i<3;i++){
                Vec q=a+(b-a)*(.31f+i*.21f);
                twig(q,q-up*.025,.0013,.0013,{.173,.159,.159});
                box(q-up*.053-east*.022,east*.037,up*.032,north*.026,{.252,.227,.22});
                box(q-up*.049-east*.019-north*.001,east*.03,up*.021,north*.004,{.117,.196,.252});
            }
        }
        if(s==10){
            crown({-.407f,-.037f,.985f},{.12f,.116f,0},.009f,7,.017);
            crown({-.299f,.073f,.99f},{.067f,.044f,.01f},.0042f,6,.019);
            crown({.373f,-.146f,1.144f},{-.068f,.101f,0},.013f,7,.054);
            fir({.341f,-.226f,1.132f},.569f,.051,2,1.26);
        }
        if(s==11||s==3||s==9||s==10||s==13){
            int total=s==11?132:s==3?824:s==13?689:266;
            for(int i=0;i<total;i++){
                float x=rr(-.956,.95),z=rr(-.8,.38),w=rr(.005,.014);
                if(s==11){x=rr(-.697,.739);z=rr(-.089,.145)+.224*sin(x*3.5f+.43)+.086*sin(x*10.2);w=rr(.026,.054);}
                if(s==3||s==9||s==10){if(sin(x*14.7+z*7.2)+sin(z*16.2-x*8.7)<.35)continue;}
                if(s==13){x=-(.312*z+.071)+(rnd()<.6f?.421f:-.421f)*rr(.81,1.354);if(height[2].read(x,z)<-.322f+.075f*z+.003f)continue;}
                Vec v=ground(2,x,z);
                chalet(v,w*fov*4.9f,rr(-1,1),false,s==11&&i==37);
                if(s==11&&i%3==1)fir(v+east*(w*1.03),w*1.63,.22,1);
            }
        }
        if(s==13){
            for(int i=0;i<22;i++){
                auto p=ground(3,rr(-.388,-.178),rr(-.43,-.168));
                if(i%3)bare(p,rr(.048,.143)*u,3,.686);
                else fir(p,rr(.058,.131)*u,.598,1);
            }
        }
    }
};
