const contacts=new Map();
function titleTexture(){
  const c=document.createElement('canvas'),ctx=c.getContext('2d'),rand=random(273);
  c.width=920;c.height=460;
  for(let j=0;j<7000;j++){
    const x=rand()*920,y=rand()*460,r=rand()**5*4+.52;
    ctx.fillStyle='rgba(10,26,45,'+((.14+rand()*.52)*(.2+.8*y/460))+')';
    ctx.fillRect(x,y,r,rand()*r);
  }
  document.documentElement.style.setProperty('--grit','url('+c.toDataURL()+')');
}
function applySettings(){
  let b=$('#sound');
  b.title=(settings.sound?'Mute':'Unmute')+' (M)';
  b.setAttribute('aria-label',b.title);
  b.querySelector('use').setAttribute('href',settings.sound?'#audio':'#mute');
  scale=settings.quality==='Low'?.59:1;
  if(software&&phase==='ride'&&settings.quality!=='High')scale=.42;
  dirty=true;mixSound();save();
}
function updateCourse(){
  updateSkyLabel();
  $('#runName').textContent=run.name;
  $('#difficulty').textContent=run.level;
  $('#difficulty').className='lv'+course;
  $('#length').textContent=(run.length/1000).toFixed(1)+' km';
  $('#temp').textContent=run.temp+'°C';
  $('#best').textContent=number(bests[course])+' PTS';
  $('#slopeTitle').textContent=run.name;
  dirty=true;
}
function changeRun(by){
  if(!loaded||panel||phase!=='home')return;
  course=(course+by+3)%3;
  setupMountain();reset();updateCourse();
}
function clearInput(){
  if(player)player.look=false;
  contacts.clear();touchKeys.clear();keys.clear();inputJump=releaseJump=false;
  document.querySelectorAll('.pressed').forEach(b=>b.classList.remove('pressed'));
}
function closePanel(){
  panel='';$('#overlay').hidden=true;
  $('#home').inert=$('header').inert=$('#hud').inert=false;
  document.activeElement.blur();clearInput();last=performance.now();mixSound();
}
function home(){
  phase='home';closePanel();applySettings();reset();updateCourse();
  $('#home').hidden=false;$('#hud').hidden=true;
  document.body.classList.remove('playing');
}
function drop(){
  if(!loaded)return;
  phase='ride';closePanel();applySettings();reset();player.speed=5.7;
  accumulator=0;slow=fastFrames=0;
  $('#home').hidden=true;$('#hud').hidden=false;
  document.body.classList.add('playing');
  $('#hint').textContent='Ride between the green flags';
  hud();unlock();fx('click');
}
let record=false;
function finish(){
  phase='finished';record=score()>bests[course];
  bests[course]=max(bests[course],score());bankRun();show('finish');fx('finish');
}
function action(text,cmd,primary=false,sub=false){
  return '<button class="block '+(primary?'primary':'')+(sub?' muted':'')+'" data-act="'+cmd+'"><span>'+text+'</span></button>';
}
const row=(name,val)=>'<div class="row"><span>'+name+'</span><span>'+val+'</span></div>';
function show(name){
  clearInput();panel=name;mixSound();
  const prev=phase==='ride'?'pause':'close';
  let title='',text='';
  if(name==='controls'){
    title='Controls';
    const cap=(...keys)=>keys.map(k=>'<kbd>'+k+'</kbd>').join(' ');
    text='<p>Outrun Rimehorn. Green gates refill boost and raise your multiplier. Blue strips fire the jets. Cliff launches are automatic.</p>';
    text+=touchScreen?row('Steer on snow or in air','Hold or slide across arrows')+row('Charge a jump','Hold, then release Jump')+row('Grab in the air','Hold Grab')+row('Air spin','Grab + steer')+row('Gain speed / slow down','Tuck / Brake')+row('Boost / look back','Bolt / Dragon')+row('High drops','Tap Open chute'):
      row('Steer on snow or in air',cap('A','D')+' or '+cap('←','→'))+
      row('Tuck / brake',cap('W','S')+' or '+cap('↑','↓'))+
      row('Hold and release to jump',cap('Space'))+row('Grab in the air',cap('X')+' or '+cap('Shift'))+
      row('Air spin','Grab + steer')+
      row('Boost / parachute / look back',cap('B','E','V'))+row('Camera / restart / pause',cap('C','R','Esc'));
    text+='<p>Release Grab to line up your landing. Hitting a tree at 72 km/h or a rock at 87 km/h ends the run. Slow down too long and the dragon catches you. Finish or lose to earn locker XP.</p>'+action('Got it',prev,true);
  }else if(name==='settings'){
    title='Settings';
    const toggle=(name,key,value)=>row(name,'<button data-act="'+key+'">'+value+'</button>');
    text=row('Scout jacket','<div class="swatches">'+shellColors.map((c,i)=>'<button aria-label="'+['Orange','Lime','Teal','White','Pink'][i]+' jacket" data-act="suit'+i+'" aria-pressed="'+(settings.suit===i)+'" class="swatch" style="background:#'+c.toString(16)+'"></button>').join('')+'</div>');
    text+=toggle('Sky lighting','sky',settings.sky)+toggle('Audio','sound',settings.sound?'On':'Off')+toggle('Synth soundtrack','music',settings.music?'On':'Off')+
      toggle('Chase camera','cam',settings.cam?'Close':'Wide')+toggle('Camera tilt','motion',settings.motion?'On':'Off')+
      toggle('Resolution','quality',settings.quality)+action('Done',prev,true);
  }else if(name==='pause'){
    title='Paused';
    text='<p>'+run.name+' &nbsp; / &nbsp; '+duration(runTime)+' &nbsp; / &nbsp; '+number(score())+' PTS</p>';
    text+=action('Resume','close',true)+action('Restart run','drop')+action('Controls','controls')+action('Settings','settings')+action('Exit to menu','home',false,true);
  }else if(name==='lost'){
    title='Run over';
    const p=player;
    text='<div class="label">'+p.reason+(p.lastImpact?' · '+p.lastImpact+' KM/H':'')+'</div><div class="bigscore">'+number(score())+' PTS</div>'+
      row('Distance',number(p.s)+' m')+row('Top speed',round(p.maxSpeed*3.6)+' km/h')+recap()+
      action('Try again','drop',true)+action('Locker','openGear')+action('Exit to menu','home',false,true);
  }else if(name==='finish'){
    title='Run complete';
    text='<div class="label">'+(record?'New personal best':run.name)+'</div><div class="bigscore">'+number(score())+' PTS</div>'+
      row('Time',duration(runTime))+row('Gates',player.hits+' / '+gates.length)+row('Top speed',round(player.maxSpeed*3.6)+' km/h')+
      row('Longest air',player.bigAir.toFixed(2)+' s')+row('Biggest spin',player.bestSpin+'°')+recap()+action('Ride again','drop',true)+action('Locker','openGear')+action('Exit to menu','home');
  }
  $('#modalTitle').textContent=title;
  $('#inside').innerHTML=text;
  $('#overlay').hidden=false;
  $('#home').inert=$('header').inert=$('#hud').inert=true;
  $('#modal').scrollTop=0;
  $('#closeModal').hidden=name==='finish'||name==='lost';
}
function back(){
  if(gearPreview)return hideLocker();
  if(phase==='finished'||phase==='lost')home();
  else if(panel&&phase==='ride'&&panel!=='pause')show('pause');
  else if(panel)closePanel();
  else if(phase==='ride')show('pause');
}
function press(key,down,source=keys,cancelled=false){
  if(key==='KeyV')player.look=down;
  const wasHeld=holding(key);
  if(down)source.add(key);else source.delete(key);
  if(key==='Space'){
    if(down&&!wasHeld&&!player.air)inputJump=true;
    if(!down&&!holding(key)&&inputJump){releaseJump=!cancelled;inputJump=false}
  }
}
// Keep stable labels and speed bars in place between frames.
function setLabel(selector,value){
  const label=$(selector);
  if(label.textContent!==value)label.textContent=value;
}
let litBars=-1;
function hud(){
  const p=player;
  setLabel('#speed',String(round(p.speed*3.6)));
  setLabel('#points',number(score()));
  setLabel('#streak',p.multi>1?'×'+p.multi:'');
  setLabel('#hits',p.hits+' / '+gates.length);
  setLabel('#remaining',number(max(0,run.length-p.s))+' M TO FINISH');
  $('#fill').style.width=(p.s/run.length*100).toFixed(2)+'%';
  setLabel('#elapsed',duration(runTime));
  const bars=min(22,round(p.speed*.61));
  if(bars!==litBars){
    $('#bars').childNodes.forEach((v,i)=>v.classList.toggle('on',i<bars));
    litBars=bars;
  }
  $('.charge').hidden=!inputJump;
  $('.charge div').style.width=(p.charge*100)+'%';
  if(touchScreen){
    const label=p.canopy?'Glide':p.air?'Grab':'Jump';
    if($('.jump').textContent!==label){
      $('.jump').textContent=label;
      $('.jump').disabled=p.canopy;
      $('.boostKey').disabled=p.canopy;
      if(!p.air||p.canopy)cancelGrab();
    }
  }
  let name='',details='',bad=false;
  if(p.canopy){
    name='PARACHUTE';details=round(p.y-hill(p.x,p.s))+' m above snow';
  }else if(p.cliff&&p.air<.88){
    name=p.cliff.tall?'SUMMIT DROP':'CLIFF JUMP';details=p.cliff.h+' m drop';
  }else if(p.air>.08){
    name=(round(abs(p.rotation)/PI)*180||'')+(abs(p.rotation)>PI*.5?'° ':'')+(p.grab>.4?'GRAB':'AIR');
    details=p.air.toFixed(2)+' s';
  }else if(notice&&runTime-notice.time<1.45){
    name=notice.name;details=notice.details;bad=!notice.good;
  }
  $('#status').hidden=!name;
  setLabel('#callout',name);setLabel('#detail',details);$('#status').classList.toggle('bad',bad);
  updateChaseHud();
}
function setting(key){
  if(key.startsWith('suit'))settings.suit=+key.slice(-1);
  else if(key==='quality')settings.quality=({Auto:'High',High:'Low',Low:'Auto'})[settings.quality];
  else settings[key]=!settings[key];
  applySettings();
}
function full(){
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  else document.documentElement.requestFullscreen?.().catch(()=>{$('#fullscreen').hidden=true});
}
document.addEventListener('fullscreenchange',()=>{
  $('#fullscreen use').setAttribute('href',document.fullscreenElement?'#shrink':'#expand');
  $('#fullscreen').title=document.fullscreenElement?'Exit fullscreen':'Fullscreen (F)';
});
if(!document.fullscreenEnabled)$('#fullscreen').hidden=true;
document.addEventListener('click',e=>{
  if(!loaded)return;
  if(e.target===$('#overlay'))return back();
  const item=e.target.closest('button');
  if(!item||item.dataset.key)return;
  if(e.detail)item.blur();
  unlock();fx('click');
  const cmd=item.dataset.act||item.id;
  if(item.dataset.gear)return gearAction(item.dataset.gear);
  switch(cmd){
    case 'openGear':return openLocker();
    case 'pursuit':player.look=!player.look;return;
    case 'deploy':return deploy();
    case 'sky':cycleSky();if(panel==='settings')show('settings');return;
    case 'drop':return drop();
    case 'previous':return changeRun(-1);
    case 'nextRun':return changeRun(1);
    case 'sound':case 'music':case 'cam':case 'motion':case 'quality':
      setting(cmd);if(panel==='settings')show('settings');break;
    case 'camera':return setting('cam');
    case 'fullscreen':return full();
    case 'options':case 'settings':return show('settings');
    case 'how':case 'controls':return show('controls');
    case 'pauseGame':case 'pause':return show('pause');
    case 'home':return home();
    case 'closeModal':return back();
    case 'close':return closePanel();
    default:if(cmd.startsWith('suit')){setting(cmd);show('settings')}
  }
});
document.addEventListener('keydown',e=>{
  if(!loaded||e.repeat||e.altKey||e.ctrlKey||e.metaKey)return;
  let code=e.code;
  if((code==='Space'||code==='Enter')&&e.target.closest('button')&&(phase!=='ride'||panel))return;
  if(code==='Tab')return;
  e.preventDefault();unlock();
  if(code==='Escape'||code==='KeyP')return back();
  if(code==='KeyM'){setting('sound');if(panel==='settings')show('settings');return}
  if(code==='KeyF')return full();
  if(gearPreview){
    if(code==='ArrowLeft'||code==='ArrowRight')gearAction(code==='ArrowLeft'?'prev':'next');
    if(code==='Enter')gearAction('equip');
    return;
  }
  if(panel){
    if(code==='Enter'){
      if(phase==='finished'||phase==='lost')drop();else back();
    }
    return;
  }
  if(phase==='home'){
    if(code==='Enter'||code==='Space')drop();
    if(code==='ArrowLeft'||code==='ArrowRight')changeRun(code==='ArrowLeft'?-1:1);
    return;
  }
  if(code==='KeyE')return deploy();
  if(code==='KeyR')drop();
  else if(code==='KeyC')setting('cam');
  else press(code,true);
});
document.addEventListener('keyup',e=>{if(loaded)press(e.code,false)});
// Each thumb owns a separate contact. Moving across the steering pad can
// change direction without releasing a jump, grab or boost on the other side.
const pad=$('.touch'),steerPad=$('.steerPad');
// A second finger doesn't reliably generate a click while steering. Keep
// the click handler for keyboard activation and use contact for touch.
$('#deploy').addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'){
    e.preventDefault();
    deploy();
  }
});
function setContact(id,button,cancelled=false){
  const old=contacts.get(id);
  if(old?.button===button)return;
  contacts.delete(id);
  if(old&&![...contacts.values()].some(c=>c.key===old.key)){
    old.button.classList.remove('pressed');
    press(old.key,false,touchKeys,cancelled);
  }
  if(!button)return;
  const code=button.dataset.key;
  const key=code==='Space'&&player.air?'KeyX':code;
  contacts.set(id,{key,button});
  button.classList.add('pressed');
  press(key,true,touchKeys);
}
function cancelGrab(){
  for(const [id,c] of contacts)if(c.key==='KeyX')setContact(id,null,true);
}
pad.addEventListener('pointerdown',e=>{
  let button=e.target.closest('button[data-key]');
  if(e.target===steerPad){
    const rect=steerPad.getBoundingClientRect();
    button=steerPad.children[e.clientX<rect.left+rect.width/2?0:1];
  }
  if(phase!=='ride'||panel||!button||button.disabled||e.button!==0)return;
  e.preventDefault();
  pad.setPointerCapture(e.pointerId);
  setContact(e.pointerId,button);
});
pad.addEventListener('pointermove',e=>{
  const c=contacts.get(e.pointerId);
  if(!c||!steerPad.contains(c.button))return;
  const rect=steerPad.getBoundingClientRect();
  const dx=e.clientX-rect.left-rect.width/2;
  if(abs(dx)>3)setContact(e.pointerId,steerPad.children[dx<0?0:1]);
});
for(const event of ['pointerup','pointercancel','lostpointercapture']){
  pad.addEventListener(event,e=>setContact(e.pointerId,null,event!=='pointerup'));
}
pad.addEventListener('contextmenu',e=>e.preventDefault());
// Don't synthesize a tap on a menu that opened under a held thumb
// (automatic pause, finish or crash). Pointer events handle the pad.
pad.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
function interruptRide(){
  clearInput();
  if(phase==='ride'&&!panel)show('pause');
}
window.addEventListener('blur',interruptRide);
window.addEventListener('pagehide',interruptRide);
document.addEventListener('visibilitychange',()=>{if(document.hidden)interruptRide()});
window.addEventListener('orientationchange',clearInput);
window.addEventListener('resize',()=>{dirty=true});
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();$('#loading').textContent='Restoring mountain';$('#loading').hidden=false});
canvas.addEventListener('webglcontextrestored',()=>location.reload());
$('#bars').innerHTML='<b></b>'.repeat(22);
titleTexture();
start().catch(e=>{
  console.error(e);$('#loading').textContent='Mountain failed to load. Reload to retry.';
});
