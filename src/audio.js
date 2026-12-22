// Original soundscape synthesized in Web Audio. No audio downloads or samples.
let sound,master,wind,edgeNoise,beatTime=0,beat=0,lastRoar=-9;
function unlock(){
  if(sound){if(sound.state==='suspended')sound.resume();return}
  try{
    sound=new AudioContext();
    master=sound.createGain();master.connect(sound.destination);
    master.gain.value=settings.sound?.55:0;
    const buffer=sound.createBuffer(1,sound.sampleRate*3,sound.sampleRate),d=buffer.getChannelData(0);
    for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    function loop(type){
      let src=sound.createBufferSource(),filter=sound.createBiquadFilter(),gain=sound.createGain();
      filter.type=type;gain.gain.value=0;
      src.buffer=buffer;src.loop=true;src.connect(filter).connect(gain).connect(master);src.start();
      return {filter,gain:gain.gain};
    }
    wind=loop('lowpass');edgeNoise=loop('bandpass');
  }catch{sound=null}
}
function tone(f,end,amt,length,type='sine',delay=0){
  if(!sound||!settings.sound)return;
  let t=sound.currentTime+delay;
  let osc=sound.createOscillator(),gain=sound.createGain();
  osc.type=type;osc.frequency.setValueAtTime(f,t);osc.frequency.exponentialRampToValueAtTime(end,t+length);
  gain.gain.setValueAtTime(.0001,t);
  gain.gain.exponentialRampToValueAtTime(amt,t+.012);
  gain.gain.exponentialRampToValueAtTime(.0001,t+length);
  osc.connect(gain).connect(master);osc.start(t);osc.stop(t+length);
}
function fx(event){
  if(!sound||!settings.sound)return;
  if(event==='gate'||event==='finish'){
    const chord=event==='gate'?[660,988]:[330,440,554,660,880];
    chord.forEach((n,i)=>tone(n,n,.14,.52,'sine',i*.077));
  }
  if(event==='boost'){tone(64,550,.16,.72,'triangle');tone(110,640,.084,.48)}
  if(event==='chute')tone(415,79,.31,.67,'triangle');
  if(event==='click')tone(380,760,.1,.1);
  if(event==='takeoff')tone(174,490,.065,.3);
  if(event==='crash'||event==='land'){
    tone(138,34,.44,.46,'triangle');tone(75,34,.28,.37);
    edgeNoise.gain.cancelScheduledValues(sound.currentTime);
    edgeNoise.gain.setValueAtTime(event==='crash'?.88:.6,sound.currentTime);
  }
}
function audioTick(){
  if(!sound)return;
  let ride=phase==='ride'&&!panel,p=player,t=sound.currentTime;
  if(!ride)return;
  if(p.gap<1.42&&t-lastRoar>4.2){
    tone(95,39,.193,1.28,'sawtooth');tone(135,48,.13,1.12,'triangle',.14);lastRoar=t;
  }
  const v=p.speed/38;
  wind.filter.frequency.setTargetAtTime(230+v*620+p.boost*530+p.chute*266,t,.16);
  wind.gain.setTargetAtTime(v*.47+.054+p.chute*.19,t,.18);
  edgeNoise.filter.frequency.setTargetAtTime(1190+v*770,t,.058);
  edgeNoise.gain.setTargetAtTime((p.air?0:(.052+.18*abs(p.lean)+p.brake*.26)*v),t,.055);
  if(settings.music&&settings.sound&&beatTime<t+.074){
    const delay=max(0,beatTime-t),chord=floor(beat/16)%4;
    let root=[55,43.6535,65.406,48.999][chord];
    if(beat%4===0){tone(141,38,.25,.29,'sine',delay);tone(root,root,.158,.59,'triangle',delay)}
    if(beat%2===0){
      const note=[0,7,12,19,24,19,15,12][beat%16/2]+(chord!==0&&beat%16===12?1:0);
      const n=2*root*2**(note/12);
      tone(n,n*.998,.062,.62,'triangle',delay);
      tone(n*2,n*2,.043,.69,'sine',delay+.088);
    }
    if(beat%8===4)tone(229,140,.08,.17,'triangle',delay);
    beat++;beatTime=t+delay+60/432;
  }
}
function mixSound(){
  if(!sound)return;
  master.gain.setTargetAtTime(settings.sound?.55:0,sound.currentTime,.025);
  if(phase!=='ride'||panel)for(let bus of [wind,edgeNoise])bus.gain.setTargetAtTime(0,sound.currentTime,.048);
}
