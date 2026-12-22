// Track coordinates use s in horizontal metres downhill. World Z is -s.
const runs=[
  {name:'Glacier Pass',length:2400,level:'Easy',temp:-6,grade:.30,width:17,turn:1},
  {name:'Timber Ridge',length:3200,level:'Medium',temp:-12,grade:.34,width:14,turn:1.37},
  {name:'Midnight Peak',length:4000,level:'Hard',temp:-18,grade:.38,width:12,turn:1.6}
];
let coarseTerrain=false;
let course=0,run=runs[course],ramps=[],gates=[],obstacles=[],cache={},chunks=new Map();
const lime=0xd9ff32,dark=0x172034,red=0xff4e20;
function route(s){
  let t=s*run.turn;
  return (sin(t*.024)*9+sin(t*.011)*13+sin(t*.043)*2.5)*smooth((s-100)/103);
}
function baseHeight(x,s,offset=x-route(s)){
  let side=abs(offset);
  let rim=max(0,side-run.width+4);
  let b=smooth((s-5)/46);
  const waves=sin(s*.049)*1.52+sin(s*.107+x*.025)*.29+sin(x*.155+s*.06)*.41+cos(x*.21-s*.08)*.17;
  const cliffs=(sin(s*.078+x*.064)+sin(x*.22+s*.095)*.48+cos(s*.27-x*.13)*.22);
  return -run.grade*s-elevationLoss(s)+b*waves+.045*(sin(x*1.1+s*.4)+cos(x*.75-s*.65))+
    min(rim,50)*(.225+.165*cliffs)+.0026*min(1,side/15)*offset*offset;
}
function hill(x,s){
  let h=baseHeight(x,s);
  const r=cache[floor(s/16)];
  if(!r)return h;
  const l=s-r.s;
  if(l< -10||l>3)return h;
  const k=smooth((r.w-abs(x-r.x))*.86);
  return h+k*r.h*(l<0?(1+l/10)**1.75:1-smooth(l/3));
}
function surfaceNormal(x,s){
  return unit([hill(x-.16,s)-hill(x+.16,s),.32,hill(x,s+.16)-hill(x,s-.16)]);
}
function setupMountain(){
  for(const c of chunks.values())for(let k of ['land','props','trees','sign'])c[k].dispose();
  chunks.clear();cache={};gates=[];ramps=[];obstacles=[];run=runs[course];
  planDrops();
  let rand=random(7804+course);
  for(let i=0,s=55;s<run.length-44;s+=95,i++){
    if(nearestDrop(s))continue;
    const x=route(s)+(i===0?0:(rand()-.5)*run.width*.94);
    gates.push({x,s,w:5.35-course*.54,hit:false});
    if((i%2===0||course===2)&&!nearestDrop(s+39)){
      const t=s+39,r={x:route(t)+(x-route(s))*.62,s:t,w:4.2,h:1.63+rand()*.76};
      ramps.push(r);
      for(let j=floor((t-10)/16);j<=floor((t+3)/16);j++)cache[j]=r;
    }
    if(i>0){
      let z=s+(i%2?34:16);
      let sign=rand()<.5?-1:1;
      obstacles.push({s:z,x:route(z)+sign*(3+rand()*7),r:1.35+rand()*.95,tree:rand()<.51});
      if(course>0)obstacles.push({s:s+63,x:route(s+63)-sign*(1+rand()*6),r:1.5,tree:true});
    }
  }
  obstacles=obstacles.filter(o=>!nearestDrop(o.s));
  planFeatures();
}
const chunkLen=48;
function loadChunks(){
  const low=phase==='ride'&&(settings.quality==='Low'||(settings.quality==='Auto'&&(software||scale<=.61)));
  if(coarseTerrain!==low){
    coarseTerrain=low;
    for(let c of chunks.values())for(let k of ['land','props','trees','sign'])c[k].dispose();
    chunks.clear();
  }
  const airborne=!!player.cliff;
  const start=floor((player.s-(player.look?103:12))/chunkLen),end=floor((player.s+(low?152:221)+(airborne?100:0))/chunkLen);
  for(let [key,c] of chunks)if(key<start||key>end){
    for(let k of ['land','props','trees','sign'])c[k].dispose();
    chunks.delete(key);
  }
  for(let i=start;i<=end;i++)if(!chunks.has(i))chunks.set(i,makeChunk(i));
}
function makeChunk(i){
  const s0=i*chunkLen,s1=s0+chunkLen,rand=random(i*57736+course*187+283);
  const land=new Mesh(),trees=new Mesh(),props=new Mesh(),sign=new Mesh();
  const columns=[];
  const lod=coarseTerrain?2:1;
  for(let x=-156;x<=156;x+=lod*(x< -36||x>=36?6:x< -18||x>=18?3:.75))columns.push(x);
  const stride=columns.length;
  for(let j=0;j<=64;j+=lod){
    const s=s0+j*.75,r=cache[floor(s/16)];
    for(let k=0;k<stride;k++){
      const dx=columns[k],x=route(s)+dx,p=[x,hill(x,s),-s];
      let ao=drops.some(c=>s>c.s+.24&&s<c.s+5.78)?.42:1-.21*smooth((abs(dx)-run.width+4)*.12);
      let line=0;
      if(r&&abs(x-r.x)<r.w+.3&&s>r.s-8&&s<=r.s+.45){
        let width=abs(x-r.x);
        line=s>r.s-.5||abs(width-r.w+1)<.39?.91:0;
      }
      const a=land.point(p,abs(dx)>23?Y:surfaceNormal(x,s),[ao,ao,ao],line);
      if(k&&j)land.quad(a-stride-1,a-stride,a,a-1);
    }
  }
  function fir(x,s,h){
    let y=hill(x,s)-.55,side=h*(.212+rand()*.084),n=O,c=mul([1,1,1],.8+rand()*.32);
    let v=floor(rand()*4)/4,w=v+.25;
    if(rand()<.5)[v,w]=[w,v];
    trees.quad(trees.point([x-side,y,-s],n,c,v,1),trees.point([x+side,y,-s],n,c,w,1),
      trees.point([x+side,y+h,-s],n,c,w,0),trees.point([x-side,y+h,-s],n,c,v,0));
  }
  function stone(x,s,r){
    let a=[x,hill(x,s)-.65,-s],b=add(a,[r*.21,r*1.06,0]);
    if(coarseTerrain&&r>2.6)return;
    props.loft(a,b,[[0,r,r],[.6,r*.94,r*.68],[1,r*.38,r*.39]],0x485472,coarseTerrain?6:11,Z,.226);
    props.loft(a,b,[[.72,r*1.026,r*.893],[.99,r*.73,r*.74],[1.12,r*.41,r*.52],[1.14,.01,.01]],0xdce4f6,coarseTerrain?7:15,Z,.095);
  }
  for(let side of [-1,1]){
    for(let j=0;j<(coarseTerrain?62:172);j++){
      const s=s0+chunkLen*rand(),d=run.width+rand()**1.6*69,x=route(s)+side*d;
      if(openSky(s)&&d<run.width+6)continue;
      if(d<run.width+3&&sin(.085*s+side)>0)continue;
      if(s<14&&s>-10&&d<23)continue;
      if(j%15===0&&d<41&&d>run.width+4)stone(x,s,min(d-run.width-.25,2+rand()*4.4));
      else fir(x,s,3.7+rand()**1.7*12.8);
    }
    // Cedar snow fences along exposed turns
    if((i+(side<0?1:0))%3===0||i===0){
      let last;
      for(let j=0;j<11;j++){
        let s=s0+j*3.05+(i===0?6:2),x=route(s)+side*(i===0?11:run.width-1);
        if(openSky(s)){last=null;continue}
        let q=[x,hill(x,s),-s];
        props.box(add(q,[0,.54,0]),.18,1.44,.18,0x694234);
        props.box(add(q,[0,1.27,0]),.21,.074,.21,0xe8edf1);
        if(last)for(let h of [.52,1.04]){
          let a=mad(last,Y,h),b=mad(q,Y,h);
          props.rod(a,b,.094,0x965a3e,.094,6);
          props.rod(mad(a,Y,.079),mad(b,Y,.079),.052,0xe3eefc,.052,5);
        }
        last=q;
      }
    }
  }
  if(i===0){
    for(let [x,s,h] of [[10,9,11],[-11,10,9],[-13,6,14],[-8,17,7],[15,18,14],[-14,20,12],[9,24,5.5],[13,27,11],[-13,35,15]])fir(x,s,h);
    stone(-9,13,1.31);stone(10.2,15,1.7);
  }
  for(let ob of obstacles)if(!ob.existing&&ob.s>=s0&&ob.s<s1){
    if(ob.tree)fir(ob.x,ob.s,ob.r*4.2);else stone(ob.x,ob.s,ob.r);
  }
  for(let g of gates)if(g.s>=s0&&g.s<s1){
    for(let k of [-1,1]){
      let x=g.x+k*g.w,y=hill(x,g.s),z=-g.s;
      props.rod([x,y-.26,z],[x,y+4.2,z],.063,dark);
      props.box([x,y+.46,z],.22,1.2,.21,red);
      let w=.93*k;
      sign.face([x,y+1,z],[x+w,y+1.39,z],[x+w,y+3.98,z],[x,y+4.12,z],lime);
      for(let v of [1.77,2.46,3.15])for(let d of [-1,1]){
        let a=x+w*.18,b=x+w*.51;
        sign.face([a,y+v,z+.015],[b,y+v,z+.015],[b+w*.28,y+v+d*.29,z+.015],[a+w*.28,y+v+d*.29,z+.015],dark);
      }
    }
  }
  for(let r of ramps)if(r.s>=s0&&r.s<s1){
    for(let d of [-1,1]){
      let x=r.x+d*(r.w-.85),y=hill(x,r.s),z=-r.s;
      props.rod([x,y-.45,z],[x,y+.95,z],.046,red);
      sign.box([x,y+.85,z],.12,.21,.12,lime);
    }
  }
  if(s0<=run.length&&s1>run.length){
    const g=run.length,x=route(g),h=hill(x,g),z=-g;
    for(let k of [-1,1]){
      props.box([x+14*k,h+3,z],1,10,1,dark);
      sign.box([x+14*k,h+2,z],1.05,6,1.05,lime);
    }
    props.box([x,h+7.25,z],29,1.6,.91,dark);
    for(let i=0;i<58;i++)for(let j=0;j<3;j++)if((i+j)%2===0)
      sign.box([x+i*.5-14.25,h+6.75+j*.5,z+.46],.50,.50,.01,0xffffff);
  }
  drawFeatures(s0,s1,props,sign);
  // Support pylons and cables. The chairs follow the same piecewise line.
  for(let j=0;j<2;j++){
    if(openSky(s0+j*24)||openSky(s0+j*24+24))continue;
    let a=cable(s0+j*24),b=cable(s0+(j+1)*24);
    for(let x of [-1.65,1.65])props.rod(mad(a,X,x),mad(b,X,x),.047,0x1e2835,.047,5);
    if(i%2===0&&j===1){
      let foot=[a[0],hill(a[0],-a[2])-2,a[2]];
      props.rod(foot,a,.46,0x37475a,.235);
      props.box(a,4.4,.28,.4,dark);
      for(let x of [-1.65,1.65])props.box(mad(a,X,x),.31,.43,1.56,dark);
    }
  }
  return {s:s0,land:new Batch().upload(land),trees:new Batch().upload(trees),props:new Batch().upload(props),sign:new Batch().upload(sign)};
}
function cable(s){return [max(19+sin(s*.012)*6,route(s)+run.width+2),-s*run.grade-elevationLoss(s)+14+(s%48===0?0:1.28),-s]}
function chairs(){
  const m=new Mesh();
  m.reduced=coarseTerrain;
  for(let d of [-1,1])for(let j=0;j<6;j++){
    let s=player.s+((clock*3*d-player.s+1e6)%32)+j*32-8;
    if(coarseTerrain&&j>2||openSky(floor(s/24)*24)||openSky(floor(s/24)*24+24))continue;
    let k=floor(s/24)*24,a=mad(lerp(cable(k),cable(k+24),(s-k)/24),X,1.65*d);
    m.rod(a,mad(a,Y,-1.56),.058,dark);
    let b=mad(a,Y,-2.49);
    m.loft(mad(b,Y,-1.1),mad(b,Y,1),[[0,.82,.6],[.16,1.12,.8],[.82,1.16,.85],[1,.95,.62]],0x192737,10,Z);
    m.loft(mad(b,Y,-1.12),mad(b,Y,-.32),[[0,.7,.51],[.22,1.1,.84],[1,1.19,.88]],red,10,Z);
    m.box(mad(b,Y,.91),1.94,.19,1.49,0xd4ddee);
    for(let x of [-.85,0,.85])m.box(add(b,[x,.21,.85-abs(x)*.16]),.082,1.25,.052,0x0b0c18);
  }
  return m;
}
