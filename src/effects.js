let powderBits=[],tracks=[],lastPrint,flakes=[];
function puff(x,y,s,amount,force=1){
  const rnd=Math.random;
  for(let i=0;i<amount;i++){
    const dust=i%3===0;
    powderBits.push({x,y,s,vx:(rnd()-.5)*4*force-player.lean*4,vy:rnd()*4.06*force,vz:player.speed*(rnd()*.31-.11),age:0,
      life:.23+rnd()*.54,size:(dust?.5+rnd()*.75:.012+rnd()*.062)*force,dust});
  }
}
function stepSnow(dt){
  let p=player;
  for(let a of powderBits){
    a.age+=dt;a.x+=a.vx*dt;a.y+=a.vy*dt;a.vy-=dt*6;a.s+=a.vz*dt;
  }
  powderBits=powderBits.filter(a=>a.age<a.life).slice(-360);
  if(!p.air){
    if(!lastPrint||hypot(p.s-lastPrint.s,p.x-lastPrint.x)>.26){
      lastPrint={s:p.s,x:p.x,a:p.angle};
      tracks.push(lastPrint);
      if(tracks.length>78)tracks.shift();
      if(p.speed>2)puff(p.x,p.y+.065,p.s-abs(sin(p.angle+1.25))*.51,3+abs(p.lean)*10+p.brake*7,.68+abs(p.lean)*.95+p.brake);
    }
  }else lastPrint=null;
}
function trackMesh(){
  const m=new Mesh();
  let prev;
  function groove(x,s,theta,width,k){
    const start=m.v.length/11;
    for(let [u,alpha,c] of [[-1,0,0xffffff],[-.73,.46,0xffffff],[-.51,.32,0x59668a],[.41,.28,0x627099],[.79,.57,0xfcffff],[1,0,0xffffff]]){
      let dx=x+cos(theta)*width*u,z=s-sin(theta)*width*u;
      m.point([dx,hill(dx,z)+.036,-z],Y,color(c),alpha*k);
    }
    if(prev!==undefined&&abs(s-prev)<1.55)for(let i=start;i<start+5;i++)m.quad(i-6,i-5,i+1,i);
    prev=s;
  }
  for(let p of tracks)groove(p.x,p.s,p.a,.215,.74);
  if(player.launch<1){
    for(let i=0;i<24;i++){
      let d=i/23;
      groove(.24+d*2.92,-d*1.8,-1.1,.165,(1-player.launch)*(1-d));
    }
  }
  // Soft contact occlusion beneath the base
  const p=player;
  let shade=.48*sat(1-(p.y-hill(p.x,p.s))*.5);
  let angle=mix(p.angle+1.29+p.lean*.4,.32,1-p.launch);
  if(coarseTerrain){
    // A soft, foreshortened rider shadow for devices without shadow maps.
    const altitude=p.y-hill(p.x,p.s);
    for(let k=0;k<3;k++){
      let x=p.x-.49*(altitude+.27+.48*k),s=p.s-1.06*(altitude+.27+.48*k);
      let v=m.point([x,hill(x,s)+.078,-s],Y,color(0x344a7a),.37);
      for(let j=0;j<=16;j++){
        let a=j*tau/16,X=x+cos(a)*(.46+k*.055)-.24*sin(a),S=s+.86*sin(a);
        let w=m.point([X,hill(X,S)+.07,-S],Y,color(0x445886),0);
        if(j)m.i.push(v,w-1,w);
      }
    }
  }
  let v=m.point([p.x,hill(p.x,p.s)+.031,-p.s],Y,color(0x13172a),shade);
  for(let j=0;j<=28;j++){
    let u=cos(j*tau/28)*1.18,w=sin(j*tau/28)*.46;
    let x=p.x+cos(angle)*u-sin(angle)*w,s=p.s-sin(angle)*u-cos(angle)*w;
    let i=m.point([x,hill(x,s)+.035,-s],Y,color(0x222539),0);
    if(j)m.i.push(v,i-1,i);
  }
  return m;
}
function particles(){
  const dots=[],p=player;
  for(let a of powderBits){
    let t=a.age/a.life;
    dots.push(a.x,a.y,-a.s,a.size*(a.dust?.36+t*1.21:1),a.dust?.64*(1-t)**2:.89*(1-t*t));
  }
  if(!flakes.length){
    const rand=random(67135);
    for(let i=0;i<1600;i++)flakes.push([rand()*38,rand()*22,rand()*34,rand(),rand()]);
  }
  const wrap=(x,w)=>x-w*floor(x/w);
  for(let i=0;i<(course===1?480:course===2?1530:1130);i++){
    let [x,y,z,k,d]=flakes[i];
    x=wrap(x+clock*(.37+k*.42)-p.x,38)-19;
    z=wrap(z-p.s+clock*.19,34)-5;
    y=wrap(y-clock*(.64+.7*d)-p.y,22)-9;
    dots.push(p.x+x,p.y+y,-p.s-z,.014+.067*k*k,(.32+.59*d)*sat((30-z)/8));
  }
  return dots;
}
function updateCamera(){
  let p=player,aspect=innerWidth/innerHeight,portrait=smooth((1.25-aspect)*1.8);
  let q=smooth(p.launch),sway=sin(clock*.334)*.012*(1-q);
  if(gearPreview){
    if(aspect<.875||innerWidth<740&&aspect<=1)setCamera([0,1.25,4.15],0,-.336,1.25);
    else setCamera([-.14,1.44,3.45],-min(.288,.192*aspect),-.163,1.014);
    return;
  }
  if(p.look){
    setCamera([p.x,p.y+.27,-p.s-4.13],PI,.274,1.13+portrait*.37);
    return;
  }
  const drop=smooth((p.y-hill(p.x,p.s)-2)/12);
  let distance=(settings.cam?3.78:6.14)+p.boost*.44+1.64*drop+2.84*p.chute;
  let pitch=-.335-.032*(run.grade-.3)*10-.03*p.tuck-.282*drop+.123*p.chute;
  let yaw=p.camYaw;
  let eye=[p.x-sin(yaw)*distance,p.camY+distance*(.54+drop*.32)+.51,-p.s+distance*cos(yaw)];
  eye[1]=max(eye[1],hill(eye[0],-eye[2])+1.13);
  let origin=[-.56+portrait*.58,1.52+portrait*.54,3.36+portrait*.58];
  setCamera(lerp(origin,eye,q),mix(-.147+.165*portrait+sway,yaw,q),
    mix(-.127+.03*portrait+sway*.22,pitch-p.compress*.053,q),
    mix(.864+portrait*.28,.951+.109*p.speed/34+portrait*.31+.088*p.boost+.104*p.chute,q),
    q*p.lean*(settings.motion?.053:0));
}
