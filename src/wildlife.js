// Build animated animals in a local frame. Forward points down local -Z.
function pose(m,pos,angle,size,pitch=0,roll=0){
  const side=[cos(angle),0,sin(angle)],back=[-sin(angle),0,cos(angle)];
  let z=mad(mul(back,cos(pitch)),Y,-sin(pitch)),up=cross(z,side);
  m.setFrame(pos,mul(mad(mul(side,cos(roll)),up,sin(roll)),size),
    mul(mad(mul(up,cos(roll)),side,-sin(roll)),size),mul(z,size));
}
function limb(m,a,b,r,R,c){
  m.loft(a,b,[[0,r*.83],[.24,r],[.8,R*1.15],[1,R]],c,7);
}
function dart(m,a,b,size,tone){
  m.rod(a,b,size,tone,.001,5);
}
function antlers(m,pos,size,d,c){
  let joints=[[0,0,0],[.16,.24,.1],[.31,.38,.17],[.42,.61,.2],[.39,.78,.26]]
    .map(([x,y,z])=>add(pos,[d*x*size,y*size,z*size]));
  for(let k=0;k<4;k++){
    const a=joints[k],b=joints[k+1];
    m.rod(a,b,(.041-k*.007)*size,c,(.036-k*.009)*size,5);
    if(k)dart(m,a,add(a,[d*(k===2?.21:-.06)*size,size*.24,-size*.19]),.026*size,c);
  }
}
// Rimehorn has a six-limbed silhouette, a crown of branching crystal
// horns, and pleated blue flight membranes supported by four wing digits.
function rimehorn(m,t,fly){
  const ice=0xe2f5ff,shadow=0x819cdc,ink=0x233e71,aqua=0x47f7fe;
  const flap=sin(t),gallop=cos(t),lift=(1-fly)*.126*gallop;
  const center=[0,lift,0];
  m.loft([0,lift,1.02],[0,lift,-.98],[[0,.21,.24],[.28,.39,.39],[.59,.34,.41],[.78,.48,.53],[1,.31,.36]],ice,12,Y);
  for(let i=0;i<6;i++){
    let z=.82-i*.28;
    dart(m,[0,lift+.36,z],[0,lift+.61+i*.024,z+.24],.127,i%2?shadow:aqua);
  }
  let v=[0,lift,.83];
  for(let i=0;i<11;i++){
    let a=(i+1)/11,b=[sin(t*.51+a*4)*.59*a,lift+sin(a*6-t*.39)*a*.4+.23*a,.83+a*2.4];
    limb(m,v,b,.24*(1-a)+.043,.22*(1-a)+.025,ice);
    if(i%2===0)dart(m,add(b,[0,.14*(1-a),0]),add(b,[0,.37*(1-a)+.06,.22]),.08,shadow);
    v=b;
  }
  for(let d of [-1,1])dart(m,v,add(v,[.22*d,.12,.55]),.125,aqua);
  const node=[0,.34+lift+.063*flap,-1.32],head=add(node,[0,.14,-.39]);
  limb(m,add(center,[0,.07,-.62]),node,.415,.302,ice);
  limb(m,node,head,.313,.234,ice);
  m.ball(head,.365,.325,.459,ice,14);
  m.loft(add(head,[0,-.046,-.27]),add(head,[0,-.108,-.784]),[[0,.273,.22],[.72,.24,.135],[1,.17,.09]],ice,10,Y);
  m.rod(add(head,[0,-.179,-.323]),add(head,[0,-.222,-.72]),.155,ink,.096);
  m.rod(add(head,[0,-.236,-.314]),add(head,[0,-.298,-.725]),.149,shadow,.071);
  for(let k=0;k<3;k++)dart(m,add(head,[0,.24,-.16+k*.21]),add(head,[0,.395+k*.076,.09+k*.26]),.119,aqua);
  for(let d of [-1,1]){
    const eye=add(head,[.298*d,.022,-.226]);
    m.ball(eye,.087,.092,.129,ink,9);
    m.ball(add(eye,[.052*d,.009,-.024]),.062,.054,.112,aqua,10);
    m.ball(add(eye,[.108*d,.008,-.047]),.013,.046,.016,ink,7);
    m.rod(add(head,[.28*d,.09,-.38]),add(head,[.347*d,.193,.039]),.06,shadow,.108);
    m.ball(add(head,[.149*d,-.071,-.705]),.042,.028,.052,ink,6);
    for(let j=0;j<3;j++)dart(m,add(head,[d*.25,.013-j*.097,.065]),
      add(head,[d*(.64-.045*j),.193-j*.184,.51-j*.081]),.141,j===1?shadow:ice);
    antlers(m,add(head,[d*.197,.199,.11]),.86,d,shadow);
    dart(m,add(head,[d*.184,.177,.049]),add(head,[.414*d,.64,.61]),.125,ice);
    for(let leg of [-1,1]){
      let a=t+(d===1?.71:0)+(leg>0?PI:0);
      let swing=sin(a)*(1-fly),stride=cos(a)*(1-fly);
      const joint=[d*.312,lift-.03,leg*.615];
      const knee=add(joint,[d*.219,-.374+.122*stride,-leg*.234+.33*swing+.29*fly]);
      const ankle=[d*.482,-.916+max(0,stride)*.364+fly*.5,leg*.62+swing*.637+fly*.59];
      limb(m,joint,knee,.235,.15,ice);limb(m,knee,ankle,.144,.088,shadow);
      m.ball(ankle,.135,.11,.233,ice,7);
      if(!coarseTerrain)for(let j=-1;j<=1;j++)
        dart(m,add(ankle,[j*.075,-.026,-.12]),add(ankle,[j*.094,-.106,-.317]),.047,ink);
    }
    let span=.39+.61*fly;
    const root=[.273*d,.33+lift,-.409];
    const elbow=[1.43*d*span,1.1+flap*.43,fly*-.75+.27];
    const tip=[3.52*d*span,.74+sin(t-.72)*1.22*fly+.61*(1-fly),.32+(1-fly)*1.4];
    limb(m,root,elbow,.154,.109,ice);limb(m,elbow,tip,.114,.024,ice);
    dart(m,elbow,add(elbow,[.13*d,.16,-.34]),.101,shadow);
    let end=tip;
    for(let j=0;j<5;j++){
      const a=(j+1)/5;
      let b=[d*span*(3.48-2.77*a),mix(tip[1],lift+.36,a)-.48*sin(a*PI),tip[2]+1.72*sin(a*2.52)+a*.27];
      const bend=lerp(lerp(end,b,.5),elbow,.215);
      const fold=add(lerp(elbow,b,.54),[0,.074,0]);
      const tone=[0x85dffb,0x4d99ec,0x4178cb,0x4659ac,0x364383][j];
      m.face(elbow,end,bend,fold,tone,Y);
      m.face(fold,bend,b,elbow,tone,unit([0,.86,.32]));
      m.rod(elbow,b,.041,j%2?ice:aqua,.014,4);
      if(j===4)m.face(b,elbow,root,[.247*d,.23+lift,.79],shadow,Y);
      end=b;
    }
  }
}
function chaseDragon(m){
  const p=player,portrait=innerWidth/innerHeight<.82;
  m.reduced=true;
  if(phase==='home'){
    if(gearPreview)return;
    const u=clock*.33;
    pose(m,portrait?[1.79,1.64,-13.5]:[3.56+.67*sin(u),2.98+.21*cos(u),-14.5+sin(u)],-2.23+.15*cos(u),portrait?.57:.84,-.047,.086);
    rimehorn(m,clock*2.74+.7,1);
    return;
  }
  const altitude=max(0,p.y-hill(p.x,p.s));
  if(p.cliff&&altitude>6&&!p.look){
    // Bank out ahead of the rider in the updraft during long flights.
    const f=smooth((altitude-6)/23),a=p.camYaw;
    const lead=mix(-12,6.1+2*cos(clock*.76),f),side=(portrait?3.9:8.2)+1.25*cos(clock*.6);
    const x=p.x-side*cos(a)+lead*sin(a),s=p.s+lead*cos(a)+side*sin(a);
    pose(m,[x,p.y+1.7*sin(clock*.91)-4.3,-s],a+.45*sin(clock*.63),.93*f,-.22,.29*sin(clock*.76));
    rimehorn(m,clock*3.67,1);
    return;
  }
  if(p.gap>5.7&&!p.look)return;
  const a=p.camYaw;
  const near=smooth(p.gap/2);
  const z=p.gap+1.42,offset=(portrait?1.28:2.29)*near;
  const x=p.x-z*sin(a)-offset*cos(a),s=p.s-z*cos(a)+offset*sin(a);
  let h=hill(x,s),lift=max(0,p.y-hill(p.x,p.s));
  let flying=smooth((lift-.35)*.57);
  let size=portrait?.59:.743;
  pose(m,[x,h+1.07*size+lift*.86,-s],a+.19*near,size,-.29+.16*flying,.053*sin(p.steps));
  rimehorn(m,flying>.7?clock*3.4:p.steps,flying);
}
function animal(m,bear,t){
  const fur=bear?0xf3e7cf:0x82523b,patch=bear?0xd5e1eb:0xe1c6a1,hoof=bear?0xb8bcc4:0x302330;
  const roll=sin(t*2)*.053,up=(bear?.99:1.07)+roll;
  const length=bear?.77:.59;
  m.loft([0,up,length+.28],[0,up,-length-.24],[[0,.122,.171],[.12,.302,.347],[.37,.339,.402],[.68,.331,.367],[.86,.369,.421],[1,.215,.271]],fur,9,Y);
  const head=[0,up+(bear?.23:.79)+.061*cos(t),-length-(bear?.674:.385)-.07*sin(t)];
  limb(m,[0,up,-length*.85],head,bear?.351:.24,bear?.228:.17,patch);
  m.ball(head,bear?.255:.168,.225,.238,fur,8);
  m.rod(add(head,[0,-.021,-.069]),add(head,[0,-.111,-.361]),.155,fur,.102);
  m.ball(add(head,[0,-.087,-.371]),.101,.071,.069,0x171b25,8);
  m.ball([0,up+.09,length+.22],.104,.093,.157,patch,7);
  for(let d of [-1,1]){
    m.ball(add(head,[d*(bear?.19:.14),.037,-.132]),.032,.033,.045,0x0b0e10,6);
    m.ball(add(head,[d*.153,.168,.068]),.079,.082,.067,fur,7);
    if(!bear)antlers(m,add(head,[d*.076,.18,.036]),.89,d,0x5f473d);
    for(let l of [-1,1]){
      const a=t+(d>0?.75:0)+(l===1?3.37:0);
      const joint=[d*.197,up,l*length];
      const bend=add(joint,[d*.042,-.51+.14*cos(a),.23*sin(a)-l*.14]);
      const foot=[d*.236,.081+.297*max(0,cos(a)),l*length+.488*sin(a)];
      limb(m,joint,bend,bear?.197:.139,bear?.14:.077,fur);
      limb(m,bend,foot,bear?.12:.062,bear?.079:.042,patch);
      m.ball(foot,bear?.116:.056,.081,bear?.176:.107,hoof,6);
    }
  }
}
function wildlife(m){
  const p=player;
  m.reduced=true;
  for(const k of crossings){
    const ds=k.s-p.s;
    if(ds< -10||ds>72)continue;
    // A herd bounds across the trail and exits before the board reaches it.
    for(let j=0;j<(k.bear?1:3);j++){
      const x=route(k.s)+k.dir*(13-ds*.49-j*3.64),s=k.s+j*2.3;
      if(abs(x-route(s))>run.width+4)continue;
      const yaw=PI*.5*k.dir+.09*cos(clock);
      pose(m,[x,hill(x,s),-s],yaw,k.bear?1.22:1-.09*j);
      animal(m,k.bear,p.steps*.92+j*1.53);
    }
  }
  for(let i=0;i<8;i++){
    const loop=clock*.18;
    const x=p.x+sin(loop+i*.053)*21+(i%2?1:-1)*(3+i*2.05);
    const z=-p.s-57+i*2.22;
    const y=p.y+6.8+sin(clock*.93+i*.631)*.7+i*.55;
    pose(m,[x,y,z],cos(loop)*.44,.96);
    const h=.46*sin(clock*4.05+i*1.51);
    const c=0x1b223a;
    for(let d of [-1,1]){
      m.face([0,0,-.132],[.496*d,h*.52+.14,-.064],[.548*d,h*.52+.14,.138],[0,0,.182],c,Y);
      m.face([.496*d,h*.52+.14,-.064],[1.13*d,h,.16],[1.04*d,h,.197],[.548*d,h*.52+.14,.138],c,Y);
    }
    m.rod([0,0,-.253],[0,0,.277],.076,c,.041,4);
  }
}
function creatures(){
  const m=new Mesh();
  chaseDragon(m);wildlife(m);
  return m;
}
