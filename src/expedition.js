// Unlocks use the player's lifetime score. No currency, purchase or network.
const boards=[
  {name:'Baseline',xp:0,paint:0xd9ff32,base:0x162236,grip:1,speed:1,jet:1,tip:1,info:'All-mountain twin · balanced'},
  {name:'Railcat',xp:350,paint:0xff6b32,base:0x30162b,grip:1.27,speed:.97,jet:1,tip:.87,info:'Skate deck · quick turns'},
  {name:'Ion Blade',xp:1500,paint:0x48f5ff,base:0x1334ac,grip:.98,speed:1.07,jet:1.3,tip:1.06,info:'Twin jets · longer boost'},
  {name:'Wild Orchid',xp:3600,paint:0xff3fad,base:0x491366,grip:1.18,speed:1.06,jet:1.12,tip:1.03,info:'Split tail · high grip'},
  {name:'Night Rail',xp:7400,paint:0xffca51,base:0x0a1421,grip:.92,speed:1.19,jet:1.24,tip:1.14,info:'Race deck · higher top speed'},
  {name:'Icebreaker',xp:14000,paint:0x72ffbb,base:0x155149,grip:1.19,speed:1.18,jet:1.42,tip:1.13,info:'Wing deck · elite thrusters'}
];
const heroes=[
  {name:'Scout',xp:0,main:0xff4513,light:0xd9ff32,mask:0x252c38,info:'Alpine rescue · custom jacket'},
  {name:'Ember Lynx',xp:500,main:0xd33437,light:0xffffb4,mask:0x70223d,info:'Cat ears · ember claws'},
  {name:'Jet Manta',xp:1100,main:0x177ccb,light:0x5affff,mask:0x0f3059,info:'Ocean armor · swept fins'},
  {name:'Solar Knight',xp:2300,main:0xffab1a,light:0xffea93,mask:0x412361,info:'Sunburst helm · bronze pauldrons'},
  {name:'Nightjack',xp:4000,main:0x982ad0,light:0xff84ee,mask:0x35155b,info:'Moon hare · neon exosuit'},
  {name:'Briar',xp:6200,main:0x109455,light:0xc8ff77,mask:0x173834,info:'Stag crown · forest armor'},
  {name:'Tempest',xp:10000,main:0x4836c9,light:0xbffaff,mask:0x1b1d51,info:'Storm crest · crystal wings'},
  {name:'Winter Guard',xp:16500,main:0xe2f5ff,light:0x17edff,mask:0x4860ad,info:'Dragon horns · glacier scales'}
];
const skyChoices=['Local','Day','Sunset','Night'];
const currentBoard=()=>boards[settings.board]||boards[0];
function skyState(date=new Date()){
  if(settings.sky==='Day')return 1;
  if(settings.sky==='Sunset')return 0;
  if(settings.sky==='Night')return 2;
  const time=date.getHours()+date.getMinutes()/60;
  const seasonal=1.25*cos((date.getMonth()-5)*PI/6);
  const dawn=6.5-seasonal,dusk=18.5+seasonal;
  return time<dawn-.85||time>dusk+.88?2:time<dawn+.75||time>dusk-1.32?0:1;
}
function freshRide(){
  return {energy:100,boost:0,jetTime:0,heat:0,cruise:0,gap:1.75,danger:0,steps:0,
    chute:0,canopy:false,cliff:null,glides:0,jumps:0,look:false,reason:'',lastImpact:0,
    airHeight:0,longest:0,takeoffS:0,earned:0,claimed:false,landed:false};
}
function addPower(amount){
  player.energy=min(100,player.energy+amount);
}
function ignite(){
  const p=player;
  if(p.canopy)return;
  if(!p.heat)fx('boost');
  p.heat=1;
}
function boostPhysics(dt){
  const p=player,board=currentBoard();
  let active=holding('KeyB','KeyZ')&&p.energy>0&&!p.canopy;
  if(active)p.energy=max(0,p.energy-28*dt/board.jet);
  else if(!holding('KeyB','KeyZ'))addPower(dt*(p.speed>15?3.2:1.6));
  p.jetTime=max(0,p.jetTime-dt);
  if((active||p.jetTime>0)&&!p.canopy)ignite();
  else p.heat=0;
  p.boost=follow(p.boost,p.heat,active?14:6,dt);
  p.chute=follow(p.chute,+p.canopy,p.canopy?5:12,dt);
  if(p.air){
    p.speed=min(54*board.speed,p.speed+dt*p.boost*7);
    if(p.cliff){
      const centerAhead=route(p.s+26);
      const drift=clamp((centerAhead-p.x)*.03,-.44,.44);
      const turn=+holding('KeyD','ArrowRight')-holding('KeyA','ArrowLeft');
      p.angle=follow(p.angle,drift+(p.canopy?turn*.42:0),2.1,dt);
      if(p.canopy)p.speed=follow(p.speed,15.6,1.7,dt);
    }
  }
}
function crossLip(c){
  const p=player;
  p.cliff=c;
  p.jumps++;
  p.air=max(.001,p.air);
  p.takeoffS=c.s;
  p.angle*=.32;
  p.speed=clamp(p.speed+7,29,c.tall?44:41);
  p.vy=max(p.vy,c.tall?12.4:10.3);
  p.jetTime=1.18;addPower(34);p.charge=0;inputJump=false;
  p.gap=max(6,p.gap);
  fx('boost');
  shout(c.tall?'SUMMIT DROP':'CLIFF LAUNCH',c.h+' M DROP');
}
function deploy(){
  const p=player;
  if(phase!=='ride'||panel||!p.air||!p.cliff?.tall||p.canopy)return;
  p.canopy=true;p.glides++;p.jetTime=0;p.spin=0;
  p.rotation=round(p.rotation/PI)*PI;
  p.vy=min(p.vy,1);p.boost=0;
  shout('GLIDING','Steer to the landing');
  fx('chute');
}
function descend(p,dt){
  let h=p.y-hill(p.x,p.s);
  p.airHeight=max(p.airHeight,h);
  if(p.cliff?.tall&&p.vy< -20&&h<53)deploy();
  if(p.canopy){
    p.vy=follow(p.vy,-9.8-run.grade*p.speed,3.1,dt);
  }else{
    p.vy-=(10.6-1.4*p.boost)*dt;
  }
  p.y+=p.vy*dt;
}
function chaseStep(dt,prev){
  const p=player;
  for(let boost of pads)if(prev<boost.s&&p.s>=boost.s&&abs(boost.x-p.x)<(boost.wide?5:2.45)&&p.y-hill(p.x,p.s)<1.8){
    p.jetTime=1.13;addPower(34);
    shout('TURBO','Boost strip');
  }
  for(let c of drops)if(prev<c.s&&p.s>=c.s)crossLip(c);
  // Let the rider get up to speed, then gain on them during sustained
  // braking. Sprinting opens a gap and the dragon gradually closes it.
  p.steps+=dt*(4.8+min(10,p.speed*.34));
  if(runTime>3&&!p.cliff){
    const chaseSpeed=8.5+course;
    const rate=p.speed<chaseSpeed?-(chaseSpeed-p.speed)*.198-.18:
      clamp((p.speed-12)*.058,-.12,.74)-.19*(p.gap-2);
    if(!p.air||rate>0)p.gap=clamp(p.gap+dt*(rate+p.boost*3.3),0,13);
  }
  p.danger=follow(p.danger,1-smooth(p.gap/2.3),5,dt);
  if(p.gap<=0)lose('Caught by Rimehorn');
}
function impact(ob){
  const p=player,speed=p.speed*3.6;
  p.maxSpeed=max(p.maxSpeed,p.speed);
  if(speed>=(ob.tree?72:87)){
    p.lastImpact=round(speed);
    puff(p.x,p.y,p.s,88,1.45);
    p.stun=1;
    lose(ob.tree?'Tree impact':'Rock impact');
  }else crash();
}
function bankRun(){
  const p=player;
  if(p.claimed)return;
  p.claimed=true;
  p.earned=score();
  const before=career;
  career+=p.earned;
  p.unlocks=[...heroes,...boards].filter(v=>v.xp>before&&v.xp<=career).map(v=>v.name);
  save();
}
function lose(reason){
  if(phase!=='ride')return;
  player.reason=reason;
  phase='lost';bankRun();show('lost');fx('crash');dirty=true;
}
