let settings={suit:0,board:0,hero:0,sky:'Local',motion:true,cam:false,sound:true,music:true,quality:'Auto'};
let career=0,lightMode=1,gearPreview=null;
let bests=[0,0,0],player,clock=0,phase='home',panel='',loaded=false,runTime=0;
const keys=new Set(),touchKeys=new Set();
let inputJump=false,releaseJump=false,notice=null;
try{
  const data=JSON.parse(localStorage.getItem('whiteout-v1'));
  if(data){career=max(0,+data.career||0);Object.assign(settings,data.settings);bests=data.bests||bests}
}catch{}
function save(){
  try{localStorage.setItem('whiteout-v1',JSON.stringify({settings,bests,career}))}catch{}
}
function reset(){
  keys.clear();touchKeys.clear();tracks=[];powderBits=[];lastPrint=null;notice=null;runTime=0;
  inputJump=false;releaseJump=false;
  player={...freshRide(),launch:0,air:0,lean:0,stun:0,angle:0,brake:0,rotation:0,x:0,y:hill(0,0),s:0,grab:0,tuck:0,charge:0,compress:0,speed:0,
    camYaw:0,camY:hill(0,0),vy:0,score:0,hits:0,multi:1,spin:0,grabTime:0,invulnerable:0,maxSpeed:0,bigAir:0,bestSpin:0,stance:0,correction:0,flightPose:0};
  for(let g of gates)g.hit=false;
}
const holding=(...names)=>names.some(key=>keys.has(key)||touchKeys.has(key));
const score=()=>round(player.score+player.s*.5);
function shout(name,details,good=true){
  notice={name,details,good,time:runTime};
}
function takeoff(kick){
  const p=player;
  p.air=.001;p.takeoffS=p.s;p.rotation=0;p.spin=0;p.grabTime=0;p.charge=0;inputJump=false;
  p.vy=min(p.vy+kick,10.7-run.grade*p.speed);
  puff(p.x,p.y+.04,p.s,23);
  fx('takeoff');
}
function crash(){
  let p=player;
  if(p.invulnerable>0)return;
  p.gap=max(1.36,p.gap-2.8);p.stun=1;p.invulnerable=1.28;p.speed*=.36;p.angle*=.33;p.multi=1;
  puff(p.x,p.y+.1,p.s,136,2.45);
  shout('WIPEOUT','Streak lost',false);fx('crash');
}
function touchDown(impact){
  const p=player;
  let degrees=round(abs(p.rotation)/PI)*180;
  let error=abs(p.rotation)-degrees/180*PI;
  p.bigAir=max(p.bigAir,p.air);
  p.longest=max(p.longest,p.s-p.takeoffS);
  const cliff=p.cliff,glide=p.canopy;
  p.cliff=null;p.canopy=false;
  // Preserve which foot leads after a half turn. Dampen the small amount
  // of yaw left over when the edge bites into the snow.
  p.stance=(p.stance+degrees/180)%2;
  p.correction=error*Math.sign(p.rotation);
  p.compress=sat(impact*.113);p.rotation=0;p.spin=0;p.air=0;p.vy=0;
  puff(p.x,p.y+.062,p.s,48+5*impact,min(2,.79+impact*.084));
  if(abs(error)>1.16){
    crash();return;
  }
  p.bestSpin=max(p.bestSpin,degrees);
  const grab=p.grabTime>.16;
  let points=round((glide?900:cliff?480:70)+degrees*1.75+p.grabTime*250)*p.multi;
  let trick=degrees?degrees+'°'+(grab?' + GRAB':' SPIN'):(grab?'INDY GRAB':'CLEAN AIR');
  p.score+=points;
  addPower(10+degrees/18);
  shout(glide?'SOFT LANDING':cliff&&!degrees?'CLIFF CLEARED':trick,'+'+number(points)+' PTS'+(p.multi>1?'   ×'+p.multi:''));
  fx('land');
}
// Steer relative to the downhill line. Keep the heading continuous at
// takeoff, including when an automatic launch happens mid-carve.
function steerAir(p,turn,dt){
  const center=route(p.s),offset=p.x-center;
  const span=clamp(p.speed*.23,3,12);
  const bend=Math.atan((route(p.s+span)-center)/span);
  const width=mix(9.5,run.width-1.6,smooth((p.s-30)/14));
  const side=Math.sign(offset);
  // At jet speed, leave room to ease into a turn before the trail edge.
  const outward=max(0,side*(p.angle-bend));
  const margin=clamp(2.8+p.speed*outward*.21,2.8,width*.72);
  const edge=smooth(1-(width-abs(offset))/margin);
  const authority=p.canopy?.54:clamp(12/max(1,p.speed),.26,.49);
  let steering=turn*authority;
  if(side*steering>0)steering*=1-edge;
  const goal=clamp(bend+steering-side*edge*.23,-1.05,1.05);
  const response=p.canopy?4.6:turn?6.9:4.8;
  p.angle=follow(p.angle,goal,response+edge*3,dt);
}
// Fixed step integration. Integrate gravity along the board on snow and in
// world space in flight. Sample ahead of a lip to pick up its launch angle.
function physics(dt){
  const p=player;
  runTime+=dt;
  boostPhysics(dt);
  p.launch=min(1,p.launch+dt*1.32);
  const turn=+holding('KeyD','ArrowRight')-holding('KeyA','ArrowLeft');
  const stop=holding('KeyS','ArrowDown'),fast=holding('KeyW','ArrowUp');
  p.correction=follow(p.correction,0,12,dt);
  p.flightPose=follow(p.flightPose,p.air?1:0,p.air?10:14,dt);
  p.stun=max(0,p.stun-1.92*dt);p.invulnerable=max(0,p.invulnerable-dt);
  p.compress=follow(p.compress,0,7.6,dt);
  p.tuck=follow(p.tuck,+fast*(p.air?0:1),7,dt);
  p.brake=follow(p.brake,+(stop&&!p.air),9,dt);
  const grabbing=holding('KeyX','ShiftLeft','ShiftRight')&&p.air>0&&!p.canopy;
  p.lean=follow(p.lean,turn*(1-p.stun)*(p.air&&!p.canopy?.58:1),7.4,dt);
  p.grab=follow(p.grab,+grabbing,10,dt);
  if(p.air){
    steerAir(p,turn,dt);
    p.air+=dt;
    if(p.grab>.55)p.grabTime+=dt;
    // Tricks rotate the rider around the flight path, never the camera.
    const spin=grabbing?turn:0;
    const target=spin?spin*6.72:clamp((round(p.rotation/PI)*PI-p.rotation)*11,-6,6);
    p.spin=follow(p.spin,target,spin?9:19,dt);
    p.rotation+=p.spin*dt;
  }else{
    const center=route(p.s);
    const margin=abs(p.x-center)/(p.s<36?9.5:run.width);
    let assist=(route(p.s+12)-center)*.036;
    let limit=smooth((margin-.67)*3.05);
    let ride=turn*(.744-.11*p.tuck+.14*p.brake)+assist;
    ride=mix(ride,-Math.sign(p.x-center)*.83,limit);
    p.angle=follow(p.angle,ride,(limit>.4?8:5.7)*currentBoard().grip+p.brake*1.6,dt);
    if(inputJump)p.charge=min(1,p.charge+dt*1.7);
    if(!inputJump&&!releaseJump)p.charge=0;
  }
  let dx=sin(p.angle),ds=cos(p.angle);
  let slope=(hill(p.x-dx*.4,p.s-ds*.4)-hill(p.x+dx*.4,p.s+ds*.4))/.8;
  if(!p.air){
    const gravity=9.81*slope/sqrt(1+slope*slope);
    const drag=(.00475-.0022*p.tuck)*p.speed**2/currentBoard().speed**2;
    const edge=abs(p.lean)*(.9+p.speed*.035);
    let accel=gravity+.87*p.tuck+.75*max(0,9-p.speed)-drag-edge-17*p.brake+14.2*p.boost;
    p.speed=clamp(p.speed+accel*dt,stop?1.25:3,54*currentBoard().speed);
    p.vy=-slope*p.speed;
    if(releaseJump&&p.stun<.01)takeoff(3.65+p.charge*2.64);
  }
  releaseJump=false;
  let px=p.x,prev=p.s;
  p.x+=dx*p.speed*dt;p.s+=ds*p.speed*dt;
  const r=cache[floor(prev/16)];
  if(!p.air&&r&&prev<r.s&&p.s>=r.s&&abs(px-r.x)<r.w-.65){
    p.vy=(hill(px,r.s)-hill(px,r.s-.7))/.7*p.speed;
    takeoff(1.33);
  }
  if(p.s<run.length)chaseStep(dt,prev);
  if(phase==='lost')return;
  const diff=p.x-route(p.s),bound=mix(9.5,run.width-1.6,smooth((p.s-30)/14));
  if(abs(diff)>bound){
    p.x=route(p.s)+Math.sign(diff)*bound;
    if(!p.air)p.angle=-Math.sign(diff)*.31;
    if(!p.air&&p.speed>12&&p.invulnerable<=0)crash();
  }
  const ground=hill(p.x,p.s);
  if(p.air){
    descend(p,dt);
    if(p.y<=ground&&p.vy+slope*p.speed<0){
      p.y=ground;touchDown(-p.vy-slope*p.speed);
    }else p.y=max(ground,p.y);
  }else p.y=ground;
  if(!p.invulnerable)for(let ob of obstacles){
    if(abs(ob.s-p.s)>3)continue;
    const radius=ob.tree?ob.r*.51:ob.r+.18;
    if((ob.s-p.s)**2+(ob.x-p.x)**2<radius**2&&p.y-ground<(ob.tree?10:ob.r)){
      impact(ob);
      if(phase==='lost')return;
      p.angle=.46*(p.x>ob.x?1:-1);
      break;
    }
  }
  for(let g of gates)if(prev<g.s&&p.s>=g.s){
    if(abs(g.x-p.x)<g.w){
      g.hit=true;p.hits++;addPower(20);
      const value=250*p.multi;p.score+=value;
      p.multi=min(5,p.multi+1);
      shout('GATE +'+number(value),'Multiplier ×'+p.multi);
      fx('gate');
    }else p.multi=1;
  }
  p.camYaw=follow(p.camYaw,p.angle*(p.air?.56:.69),4.7,dt);
  // Filter local roughness but follow the overall descent without camera lag.
  const ref=baseHeight(p.x,p.s);
  let lift=max(0,p.y-ref);
  p.camY=follow(p.camY-run.grade*(p.s-prev),ref+lift*(p.cliff?1:.87),11,dt);
  p.maxSpeed=max(p.maxSpeed,p.speed);
  stepSnow(dt);
  if(p.s>=run.length){
    p.s=run.length;
    p.score+=max(0,round((run.length/12-runTime)*13));
    finish();
  }
}
function number(x){return round(x).toLocaleString('en-US')}
function duration(sec){return floor(sec/60)+':'+String(floor(sec%60)).padStart(2,'0')+'.'+floor(sec*10)%10}
let last=0,accumulator=0,slow=0,fastFrames=0,rendered=0,dirty=true;
function frame(now){
  const elapsed=(now-last)*.001;
  const dt=min(.108,elapsed);
  last=now;
  const moving=!panel&&(phase==='ride'||phase==='home');
  if(moving)clock+=dt;
  if(phase==='ride'&&!panel){
    accumulator+=dt;
    while(accumulator>=1/120&&phase==='ride'){physics(1/120);accumulator-=1/120}
    hud();
    if(settings.quality==='Auto'){
      if(elapsed>.026)slow++;else slow=max(0,slow-1);
      fastFrames=elapsed<.019?fastFrames+1:0;
      if(slow>=13){scale=max(software?.39:.55,scale*.84);slow=0}
      if(fastFrames>180){scale=min(coarseTerrain?.60:1,scale+.07);fastFrames=0}
    }
  }
  const lighting=skyState();
  if(lightMode!==lighting){lightMode=lighting;updateSkyLabel();dirty=true}
  audioTick();
  if(dirty||phase==='ride'&&!panel||moving&&!software&&now-rendered>40){
    updateCamera();drawFrame();rendered=now;dirty=false;
  }
  requestAnimationFrame(frame);
}
async function start(){
  let a=new Image(),b=new Image();a.src='ASSET(peaks.jpg)';b.src='ASSET(fir.webp)';
  await Promise.all([a.decode(),b.decode()]);
  texture(0,a);texture(1,b);noiseTexture();makeShadow();setupMountain();reset();
  lightMode=skyState();
  if(!heroes[settings.hero]||heroes[settings.hero].xp>career)settings.hero=0;
  if(!boards[settings.board]||boards[settings.board].xp>career)settings.board=0;
  applySettings();updateCourse();updateCamera();drawFrame();
  loaded=true;window.ready=true;dirty=false;
  $('#loading').hidden=true;
  last=performance.now();
  requestAnimationFrame(frame);
}
