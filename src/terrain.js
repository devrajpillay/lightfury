// Each drop has a clear takeoff, an open gliding corridor and a runout.
let drops=[],pads=[],crossings=[];
function planDrops(){
  drops=[];pads=[];crossings=[];
  for(let i=0,s=193;s<run.length-290;i++,s+=570){
    const tall=i%3===1||s+570>=run.length-290;
    drops.push({s,h:tall?88+7*course:30+course*3,tall,clear:tall?290:185});
  }
}
function nearestDrop(s){
  return drops.find(d=>s<d.s+d.clear&&s>d.s-43);
}
function elevationLoss(s){
  let loss=0;
  for(const d of drops){
    if(s<=d.s)break;
    loss+=d.h*smooth((s-d.s)/6);
  }
  return loss;
}
function openSky(s){
  const c=nearestDrop(s);
  return !!c&&s>c.s-5&&s<c.s+c.clear-20;
}
function planFeatures(){
  for(let i=0;i<gates.length;i++){
    const g=gates[i];
    if(i%2===0)pads.push({s:g.s-19,x:i?route(g.s-19)+(g.x-route(g.s))*.55:0});
  }
  for(const d of drops)pads.push({s:d.s-18,x:route(d.s-18),wide:true});
  for(let s of [46,133])crossings.push({s,bear:s>100,dir:s>100?-1:1});
  for(let i=0,s=425;s<run.length-40;s+=138,i++){
    if(!nearestDrop(s))crossings.push({s,bear:i%2===0,dir:i%2?1:-1});
  }
  for(const [x,s,r,tree] of [[10,9,1.7,true],[-8,17,1.7,true],[9,24,1.45,true],[-9,13,1.31,false]])
    obstacles.push({x,s,r,tree,existing:true});
}
// Chevron strips are fitted to the terrain at each of their corners.
function groundQuad(m,s,x,points,col){
  let corners=points.map(([dx,ds])=>[x+dx,hill(x+dx,s+ds)+(col===0x18f3ff?.15:.103),-s-ds]);
  m.face(...corners,col,Y);
}
function drawFeatures(s0,s1,props,sign){
  for(let pad of pads){
    if(pad.s<s0||pad.s>=s1)continue;
    const w=pad.wide?4.7:2.05;
    for(let d of [-1,1]){
      for(let t=-3;t<3;t+=1.5)groundQuad(sign,pad.s+t,pad.x,[[d*w,0],[d*(w+.12),0],[d*(w+.12),1.5],[d*w,1.5]],0x12639c);
      for(let v of [-2.35,-.6,1.15]){
        groundQuad(sign,pad.s+v,pad.x,[[0,.54],[d*w,-.38],[d*w,.54],[0,1.46]],0x0d74a6);
        groundQuad(sign,pad.s+v,pad.x,[[0,.68],[d*w,-.24],[d*w,.42],[0,1.34]].map(([a,b])=>[a,b+.01]),0x18f3ff);
      }
    }
  }
  for(const c of drops){
    if(c.s<s0||c.s>=s1)continue;
    for(let d of [-1,1]){
      for(let j=0;j<5;j++){
        let s=c.s-j*7-1,x=route(s)+d*(8.9-.37*(4-j)),y=hill(x,s),z=-s;
        props.rod([x,y-.3,z],[x,y+3,z],.093,0x192642);
        sign.box([x,y+2.54,z],.18,1.33,.18,c.tall?0x58f4ff:0xff9354);
        sign.box([x,y+1.61,z],.19,.22,.19,0xf9ffff);
      }
      for(let k=0;k<15;k++){
        let s=c.s-.3,x=route(s)+d*(k+.5);
        groundQuad(sign,s,x,[[-.5,-.34],[.5,-.34],[.5,0],[-.5,0]],k%2?0xff7132:0x202536);
      }
    }
  }
}
