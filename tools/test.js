// Exercise the actual simulation without WebGL or audio.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const source=['math','terrain','world','expedition','wildlife','rider','equipment','effects','game'].map(f=>
  fs.readFileSync(path.join(__dirname,'..','src',f+'.js'),'utf8')).join('\n');

function tests(){
  const tick=()=>physics(1/120);
  function begin(track=0){
    phase='ride';course=track;setupMountain();reset();player.speed=5.7;
    return player;
  }
  // Use just the same keys that are available to a human player.
  function complete(track){
    const p=begin(track);
    for(let i=0;i<120*500;i++){
      keys.clear();
      if(p.speed>17)keys.add('KeyS');
      if(p.speed<11)keys.add('KeyW');
      if(p.gap<1.6)keys.add('KeyB');
      let x=route(p.s+17),g=gates.find(o=>o.s>=p.s);
      if(g&&g.s-p.s<31)x=g.x;
      const ob=obstacles.find(o=>o.s>=p.s&&o.s-p.s<32);
      if(ob&&abs(x-ob.x)<4)x=ob.x+4.9*Math.sign(x-ob.x);
      if(p.cliff?.tall&&p.air>.9)deploy();
      if(!p.air||p.canopy){
        let dir=x-p.x-p.angle*p.speed*.26;
        if(abs(dir)>1.3)keys.add(dir<0?'KeyA':'KeyD');
      }
      const old=p.s;
      tick();
      assert.notEqual(phase,'lost',p.reason+' at '+round(p.s));
      assert(Number.isFinite(p.x+p.y+p.speed));
      assert(p.s>=old&&p.s<=run.length);
      assert(p.multi>=1&&p.multi<=5&&p.energy>=0&&p.energy<=100);
      if(p.s>=run.length){
        assert.equal(p.jumps,drops.length);
        assert.equal(p.glides,drops.filter(c=>c.tall).length);
        assert(p.hits>0&&p.longest>150&&score()>run.length*.5);
        console.log(run.name,duration(runTime),p.jumps+' drops',p.glides+' glides',round(p.longest)+' m longest jump');
        return;
      }
    }
    throw Error('Failed to reach finish');
  }
  for(let i=0;i<runs.length;i++)complete(i);
  // Reverse direction mid-jump with either input source. The board and
  // camera should bank continuously, with no accidental trick rotation.
  for(const side of [-1,1]){
    const p=begin(),source=side<0?keys:touchKeys;
    p.speed=15;p.charge=1;releaseJump=true;tick();
    for(const direction of [side,-side]){
      source.clear();source.add(direction<0?'KeyA':'KeyD');
      const start=p.x;
      for(let i=0;i<42;i++){
        const angle=p.angle,cam=p.camYaw;
        tick();
        assert(p.air>0&&abs(p.angle-angle)<.06&&abs(p.camYaw-cam)<.025);
        assert.equal(p.rotation,0);
      }
      assert(direction*p.angle>.3&&direction*(p.x-start)>.45);
    }
    source.clear();
    for(let i=0;i<170&&p.air;i++)tick();
    assert(!p.air&&!p.stun&&!p.bestSpin);
  }
  function fly(tall,chute,direction){
    const p=begin(),lip=drops.find(d=>d.tall===tall);
    p.s=lip.s-.1;p.x=route(p.s);p.y=p.camY=hill(p.x,p.s);p.speed=29;
    for(let i=0;i<30;i++)tick();
    assert.equal(p.cliff,lip);
    if(chute)deploy();
    if(direction)touchKeys.add(direction<0?'KeyA':'KeyD');
    for(let i=0;i<60;i++)tick();
    assert(p.air>0&&p.canopy===chute&&!p.rotation);
    return p.x-route(p.s);
  }
  for(const [tall,chute] of [[false,false],[true,false],[true,true]]){
    const line=fly(tall,chute,0);
    assert(fly(tall,chute,-1)<line-2&&fly(tall,chute,1)>line+2);
  }
  console.log('Smooth air reversals, cliff steering and parachute control passed');
  let p=begin();
  p.speed=12;inputJump=true;
  for(let i=0;i<86;i++)tick();
  assert(p.charge>.98);
  inputJump=false;releaseJump=true;tick();
  assert(p.air>0);
  keys.add('KeyD');keys.add('KeyX');
  for(let i=0;i<59;i++)tick();
  keys.clear();
  for(let i=0;i<360&&p.air;i++)tick();
  assert.equal(p.air,0);assert.equal(p.stance,1);assert.equal(p.bestSpin,180);
  assert(p.score>300&&p.grabTime>.16);
  console.log('Jump, spin, grab and switch landing passed');
  p=begin();keys.add('KeyB');
  for(let i=0;i<100;i++)tick();
  assert(p.speed>16&&p.boost>.95&&p.energy<80);
  const v=p.speed;
  p=begin();
  for(let i=0;i<100;i++)tick();
  assert(p.speed<v);
  p=begin();keys.add('KeyS');
  for(let i=0;i<1200&&phase==='ride';i++)tick();
  assert.equal(p.reason,'Caught by Rimehorn');
  for(let [tree,speed,outcome] of [[true,17,''],[true,24,'Tree impact'],[false,21,''],[false,29,'Rock impact']]){
    p=begin();
    obstacles=[{x:0,s:2,r:1,tree}];
    p.speed=speed;
    for(let i=0;i<20&&phase==='ride';i++)tick();
    assert.equal(p.reason,outcome);
    assert(outcome?phase==='lost':p.stun>0);
  }
  console.log('Boost, pursuit and impact thresholds passed');
  p=begin();
  const peak=drops.find(c=>c.tall);
  p.s=peak.s-.1;p.y=p.camY=hill(p.x,p.s);p.speed=29;
  for(let i=0;i<2000&&!p.canopy;i++)tick();
  assert.equal(p.glides,1);
  assert(p.canopy);
  for(let i=0;i<2000&&p.air;i++)tick();
  assert(!p.air&&!p.canopy);
  console.log('Automatic parachute and touchdown passed');
  p=begin();p.score=16750;let prev=career;bankRun();bankRun();
  assert.equal(career,prev+16750);
  assert.equal(p.unlocks.length,heroes.length+boards.length-2);
  assert.equal(skyState(new Date(2026,6,1,12)),1);
  assert.equal(skyState(new Date(2026,6,1,0)),2);
  assert.equal(skyState(new Date(2026,6,1,19)),0);
  function checkMesh(m){
    assert(m.v.length>0&&m.v.every(Number.isFinite));
    assert(m.i.every(i=>i>=0&&i<m.v.length/11));
  }
  for(let i=0;i<heroes.length;i++){
    settings.hero=i;settings.board=i%boards.length;checkMesh(makeRider());
  }
  checkMesh(creatures());
  console.log('XP accounting, day cycle, avatar, board and dragon meshes passed');
}
vm.runInNewContext(source+'\n('+tests.toString()+')()', {console,assert,innerHeight:900,innerWidth:1400,fx(){},finish(){},show(){}});
