'use strict';
const $=s=>document.querySelector(s);
const {PI,sin,cos,hypot,abs,min,max,floor,sqrt,pow,atan2,exp,round}=Math, tau=2*PI;
const sat=x=>min(1,max(0,x)), clamp=(x,a,b)=>max(a,min(b,x));
const smooth=x=>(x=sat(x),x*x*(3-2*x)), mix=(a,b,t)=>a+t*(b-a);
const follow=(a,b,rate,dt)=>mix(a,b,1-exp(-rate*dt));
function random(seed) {return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const mad=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const lerp=(a,b,t)=>mad(a,sub(b,a),t);
const cross=(a,b)=>[a[1]*b[2]-b[1]*a[2],a[2]*b[0]-b[2]*a[0],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/(hypot(...a)||1));
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],O=[0,0,0];
const color=c=>Array.isArray(c)?c:[(c>>16)/255,((c>>8)&255)/255,(c&255)/255];
function basis(d,ref=abs(d[1])>.86?Z:Y){
  let r=unit(cross(d,ref));
  return [r,unit(cross(r,d))];
}
class Mesh {
  constructor(){this.v=[];this.i=[];this.axes=null}
  setFrame(o,x,y,z){this.offset=o;this.axes=[x,y,z]}
  rot(v){
    let a=this.axes;
    return mad(mad(mul(a[0],v[0]),a[1],v[1]),a[2],v[2]);
  }
  point(p,n,c,u=0,v=0){
    if(this.axes){p=add(this.offset,this.rot(p));n=this.rot(n)}
    this.v.push(p[0],p[1],p[2],n[0],n[1],n[2],c[0],c[1],c[2],u,v);
    return this.v.length/11-1;
  }
  quad(a,b,c,d){this.i.push(a,b,c,a,c,d)}
  face(a,b,c,d,col,normal){
    const n=normal||unit(cross(sub(b,a),sub(d,a))),co=color(col);
    this.quad(this.point(a,n,co,0,1),this.point(b,n,co,1,1),this.point(c,n,co,1,0),this.point(d,n,co,0,0));
  }
  box(p,w,h,d,col,angle=0){
    const a=[cos(angle)*w/2,0,sin(angle)*w/2],b=[0,h/2,0],c=[-sin(angle)*d/2,0,cos(angle)*d/2];
    for(let k of [-1,1])for(const [x,y,z] of [[a,b,c],[b,c,a],[c,a,b]]){
      const q=mad(p,z,k),l=sub(q,x),r=add(q,x);
      this.face(sub(l,y),sub(r,y),add(r,y),add(l,y),col,mul(unit(z),k));
    }
  }
  // Sweep elliptical cross sections between endpoints. The last argument
  // adds small non-uniform folds to the cloth and rock surfaces.
  loft(a,b,profile,col,steps=10,ref,wrinkle=0){
    const d=sub(b,a),ax=unit(d),[x,z]=basis(ax,ref);
    if(this.reduced)steps=max(5,Math.ceil(steps*.53));
    const base=this.v.length/11;
    for(let j=0;j<profile.length;j++){
      let [t,w,h=w,shade=1,shift=0]=profile[j],mid=mad(mad(a,d,t),z,shift);
      let k=profile[max(0,j-1)],l=profile[min(j+1,profile.length-1)];
      let slope=(l[1]-k[1])/(.0001+hypot(...d)*(l[0]-k[0]));
      for(let i=0;i<steps;i++){
        let f=i*tau/steps,dr=sin(3*f+j*1.8)*wrinkle+cos(7*f-.8*j)*wrinkle*.5;
        let r=mad(mul(x,cos(f)*w),z,sin(f)*h);
        let p=mad(mid,r,1+dr);
        if(wrinkle)p=mad(p,ax,wrinkle*(.45*sin(f*2+j)+.8*cos(f-2*j))*w);
        let n=unit(mad(mad(mul(x,cos(f)*h),z,sin(f)*w),ax,-slope*max(w,h)));
        let idx=this.point(p,n,mul(color(col),shade*(1+dr*.72)));
        if(j){let next=(i+1)%steps+idx-i;this.quad(idx-steps,next-steps,next,idx)}
      }
    }
    for(let j=2;j<steps;j++){
      let q=base+(profile.length-1)*steps;
      this.i.push(base,base+j,base+j-1,q,q+j-1,q+j);
    }
  }
  rod(a,b,r,col,r2=r,n=8){this.loft(a,b,[[0,r],[1,r2]],col,n)}
  ball(p,w,h,d,col,n=12){
    const f=[];
    const rings=this.reduced?5:8;
    for(let i=0;i<=rings;i++){
      let v=PI*(i/rings-.5),r=max(.002,cos(v));
      f.push([sin(v)*.5+.5,w*r,d*r]);
    }
    this.loft(mad(p,Y,-h),mad(p,Y,h),f,col,n,Z);
  }
}
