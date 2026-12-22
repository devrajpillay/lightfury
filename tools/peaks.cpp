// Build the three-channel alpine panorama. Each pixel holds sunlight,
// snow coverage and atmospheric depth. The sky occupies the last depth layer.
#include <cmath>
#include <algorithm>
#include <cstdio>
#include <random>
using namespace std;
const int W=5120,H=1600;
unsigned char pixels[H][W][3];
float n[1024][1024];
float mix(float x,float y,float k){return x+(y-x)*k;}
float sat(float x){return clamp(x,0.f,1.f);}
float smooth(float a){return a*a*(3-2*a);}
float noise(float x,float y) {
 int i=int(floorf(x)),j=int(floorf(y));
 float u=smooth(x-i),v=smooth(y-j);
 i&=1023;j&=1023;int k=(i+1)&1023,l=(j+1)&1023;
 return mix(mix(n[i][j],n[k][j],u),mix(n[i][l],n[k][l],u),v);
}
float fb(float x,float y,int oct) {
 float a=.53f,r=0;
 for(int i=0;i<oct;i++){
   r+=a*noise(x,y); a*=.52f;
   float u=x*1.67-y*1.24+29; y=x*1.24+y*1.67;x=u;
 }
 return r;
}
float ridge(float x,float y) {
 float amp=.51f,r=0,wt=1;
 for(int i=0;i<9;i++){
   float h=1-fabs(noise(x,y));h=h*h;
   r+=amp*h*wt;wt=sat(.54+1.3*h);amp*=.51f;
   float u=x*1.72-y*1.07+135;y=x*1.07+y*1.72;x=u;
 }
 return r;
}
float peak(float x,float y,float cx,float cy,float radius) {
 return radius-sqrtf((x-cx)*(x-cx)+.82*(y-cy)*(y-cy));
}
const int D=1250;
float zbuf[D][W];
int main(){
 mt19937 rand(5267);
 for(auto &row:n)for(auto &v:row)v=(rand()/2147483648.f)-1;
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){
   float u=(i-W*.5f)/1500.f, v=(720-j)/1500.f;
   float x=u*3,y=v*9;
   float cl=fb(x+fb(x,y,3)*.45,y+fb(x+42,y,3)*.74,8);
   float c=smooth(sat((cl+.075f)*3.2f))*smooth(sat((.43f-v)*4))*smooth(sat(v*14+.1));
   pixels[j][i][0]=c*255;
   pixels[j][i][1]=sat(.45f+fb(u*7,v*36,6))*255;
   pixels[j][i][2]=255;
 }
 for(int k=0;k<4;k++){
   for(int d=0;d<D;d++)for(int i=0;i<W;i++) {
     float u=(i-W*.5f)/1500.f, v=(d-D*.54f)/1500.f;
     float x=u+31.f*k,y=v+3.f*k;
     float chain=max({peak(u,v,-.58,.015,.325),peak(u,v,-.37,-.065,.26),peak(u,v,-.28,-.14,.19),peak(u,v,.37,.04,.21),peak(u,v,.56,-.04,.317),peak(u,v,.87,.01,.34),peak(u,v,-1.18,-.07,.34)});
     float base=0;
     float large=fb(x*3+46,y*3,5);
     if(k==0)base=.046+.165*large-abs(v)*.48;
     if(k==1)base=max(.72f*chain,.18f*large-.056f-abs(v)*.45f)-.026f;
     if(k==2)base=-.178+.38*min(.56f,abs(u-.06f))+.18*large-.54*abs(v);
     if(k==3)base=-.285+.37*min(.66f,abs(u+.06f))+.16*large-.4*abs(v);
     float a=x+.055f*fb(x*10,y*8,4),b=y+.05f*fb(x*8-4,y*8,4);
     float m=ridge(a*4.8f,b*3.5f);
     zbuf[d][i]=base-2.8f*max(0.f,v-.21f)+(m-.39f)*(k==1?.24f:(k==3?.079f:.141f))+fb(x*57,y*42,5)*.009f;
   }
   for(int i=0;i<W;i++){
     float u=(i-W*.5f)/1500.f;
     int prev=H;
     for(int d=D-2;d>0;d--){
       float h=zbuf[d][i]; int p=720-int(h*1500);
       if(p>=prev)continue;
       float dx=750*(zbuf[d][min(i+1,W-1)]-zbuf[d][max(i-1,0)]),dy=750*(zbuf[d+1][i]-zbuf[d-1][i]);
       float mag=sqrt(1+dx*dx+dy*dy);
       float sunDir=(u-.06f)*-3;sunDir=clamp(sunDir,-.95f,.95f);
       float light=sat((.32f-dx*sunDir+dy*sqrt(1-sunDir*sunDir))/mag);
       for(int q=4;q<510;q+=4+q/13) {
         int tx=i+roundf(sunDir*q),ty=d-int(sqrt(1-sunDir*sunDir)*q);
         if(tx<0||tx>=W||ty<0)break;
         light=min(light,sat(.63f+(h-zbuf[ty][tx])*11500/q));
       }
       float snow=smooth(sat((1/mag-.53f+.25f*noise(i*.049,d*.018))*5+.13f));
       float albedo=mix(.08f+.36f*sat(.35f+fb(i*.11,d*.033,4)), .58f+.42f/mag,snow);
       if(k==3)albedo*=.6f;
       float air=sat(.56f-k*.144f+max(0.f,-h+.074f)*1.41f+.06f*fb(u*8,h*44,4));
       for(int row=max(0,p);row<prev;row++){
          pixels[row][i][0]=sat(light*1.12f)*255;
          pixels[row][i][1]=sat(albedo)*255;
          pixels[row][i][2]=min(240,int(air*255));
       }
       prev=p;
     }
   }
 }
 printf("P6\n%d %d\n255\n",W,H);
 fwrite(pixels,1,sizeof(pixels),stdout);
}
