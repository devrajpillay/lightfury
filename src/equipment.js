function deck(m,i,board,light){
  const {paint,base,tip}=board;
  const shape=[[0,.009,.137],[.31,0,.146],[.58,.001,.164],[.72,.015,.173],[.79,.044,.166],[.845,.078,.13],[.875,.104,.063],[.882,.111,.008]];
  if(i===1)shape.splice(3,5,[.72,.017,.16],[.84,.079,.16],[.852,.085,.14]);
  if(i===4)shape.splice(4,4,[.938,.08,.03],[.97,.124,.008]);
  for(let d of [-1,1]){
    let count=i===3&&d===1?4:shape.length;
    for(let j=1;j<count;j++){
      let [x,y,w]=shape[j-1],[u,v,r]=shape[j];
      x*=tip*d;u*=tip*d;
      m.face([x,y,w],[u,v,r],[u,v,-r],[x,y,-w],j>=5?paint:j===4?light:base,Y);
      m.face([x,y-.031,w],[u,v-.031,r],[u,v-.031,-r],[x,y-.031,-w],d===1?paint:base,[0,-1,0]);
      for(let q of [-1,1])m.face([x,y,q*w],[u,v,q*r],[u,v-.032,q*r],[x,y-.032,q*w],paint,[0,0,q]);
    }
    if(i===1){
      m.rod([.51*d,.022,-.167],[.51*d,.022,.167],.031,0x8998b3);
      for(let q of [-1,1])m.rod([.51*d,.035,.14*q],[.51*d,.035,.189*q],.065,paint,.065,12);
    }
    if(i===3||i===5){
      const x=i===3?.73:.56;
      m.face([x,.012,.168*d],[x+.26,.08,(i===5?.344:.162)*d],[x+.16,.06,.098*d],[x,.013,0],paint,Y);
      m.rod([x,.005,.158*d],[x+.26,.075,(i===5?.344:.162)*d],.025,base,.012);
    }
    if(i===2||i===4||i===5){
      m.rod([.37,.061,.133*d],[.743,.085,.148*d],.043,base,.069,10);
      m.rod([.711,.085,.148*d],[.754,.085,.148*d],.074,paint,.055,10);
    }
    for(let j=0;j<3;j++)m.box([(j*.054+.435)*tip*d,.014,0],.031,.008,.255,j===1?light:paint,-.27);
  }
}
function visor(m,i,hero){
  if(!i)return;
  const c=hero.mask,l=hero.light;
  for(let d of [-1,1]){
    const pos=[d*.086,.118,-.004];
    if(i===1){
      dart(m,pos,[d*.157,.309,.028],.08,c);
      dart(m,add(pos,[0,.031,-.054]),[d*.142,.264,-.016],.048,l);
    }
    if(i===2||i===6){
      for(let j=0;j<3;j++)
        dart(m,[d*.128,.064-j*.041,.042],[d*(.248-j*.033),.134-j*.023,.265-j*.021],.056,j===1?l:c);
    }
    if(i===3){
      for(let j=0;j<4;j++){
        const a=j*.44;
        dart(m,[cos(a)*d*.114,.103,sin(a)*.104],[cos(a)*d*.275,.265+j*.031,sin(a)*.23],.052,l);
      }
    }
    if(i===4){
      m.loft(pos,[d*.168,.517,.112],[[0,.042],[.59,.064],[.94,.039],[1,.014]],c,9,Z);
      m.rod(add(pos,[0,.055,-.055]),[d*.169,.498,.068],.026,l,.009);
    }
    if(i===5)antlers(m,pos,.49,d,l);
    if(i===7){
      limb(m,pos,[d*.25,.231,.17],.061,.034,c);
      dart(m,[d*.25,.231,.17],[d*.177,.425,.274],.043,l);
      dart(m,[d*.113,.005,.062],[d*.214,.078,.254],.065,c);
    }
    m.rod([d*.119,.009,.098],[d*.013,.05,.171],.017,l,.013);
    m.rod([d*.107,.038,-.129],[d*.056,-.077,-.184],.021,l,.005);
  }
}
function heroSuit(m,i,hero,at,pack,shoulder,d){
  if(!i)return;
  const tone=hero.mask,light=hero.light;
  let pad=add(shoulder,[d*.044,.024,0]);
  m.ball(pad,.137,.108,.145,tone);
  m.rod(add(pad,[d*.124,.021,-.076]),add(pad,[d*.118,.024,.084]),.014,light);
  m.rod(at(.93,.196*d,-.101),at(.58,0,-.196),.023,light,.012);
  m.rod(pack(.43,0,.14),pack(.705,.133*d,.099),.018,light,.032);
  if([2,6,7].includes(i)){
    for(let j=0;j<4;j++){
      const a=pack(.33+j*.105,.116*d,.06);
      const tip=add(a,[d*(.32+j*.074),.052+.124*j,.186]);
      m.face(a,add(a,[0,.13,0]),tip,add(tip,[-d*.117,-.117,-.036]),j%2?tone:hero.main,Z);
      m.rod(a,tip,.027,light,.004,5);
    }
  }else{
    for(let j=0;j<3;j++)dart(m,add(pad,[0,.05,.075-j*.067]),add(pad,[d*.159,.158+j*.041,.079-j*.051]),.056,j%2?light:tone);
  }
}
function canopy(m){
  const p=player;
  if(p.chute<.02)return;
  const b=currentBoard(),k=smooth(p.chute),x=p.x,s=p.s;
  pose(m,[x,p.y+1,-s],p.angle,1,-.07,-p.lean*.27);
  let last;
  for(let i=0;i<=18;i++){
    let f=i/9-1;
    let side=sin(f*1.12)*3.63*k,y=(2.27+1.24*cos(f*1.79))*k+.3;
    const a=[side,y,-1.16*k],v=[side,y+.14*k,.085*k],w=[side,y-.093*k,1.24*k];
    if(last){
      const color=i%6<2?b.paint:i%6===2?0xf1f6ff:0x264077;
      m.face(last.a,a,v,last.v,color,Y);
      m.face(last.v,v,w,last.w,color,Y);
      m.rod(last.w,w,.065,color,.065,6);
      m.rod(last.a,a,.093,color,.093,6);
    }
    if(i%3===0){
      const target=[f*.245,.16,.073];
      m.rod(target,w,.009,0x213049,.007,4);
      m.rod(target,a,.01,0x273048,.008,4);
    }
    last={a,v,w};
  }
}
function jets(){
  let p=player,m=new Mesh();
  if(p.boost<.035||p.canopy)return m;
  const pos=[p.x,p.y+.114,-p.s];
  pose(m,pos,p.angle,1,p.air?.015:-run.grade,-.055*p.lean);
  for(let d of [-1,1]){
    const z=.532;
    const origin=[.13*d,0,z],edge=[.138*d,.028,z+.23];
    m.rod(origin,edge,.061,0x2c4769,.091);
    m.rod(edge,mad(edge,Z,.079),.082,0x6bf8ff,.108);
    const len=p.boost*(1.37+.284*sin(clock*58+d));
    dart(m,edge,add(edge,[.03*d,.074,len]),.112,0x19beff);
    dart(m,edge,add(edge,[.013*d,.039,len*.68]),.119,0x8cffff);
    dart(m,edge,add(edge,[0,0,len*.51]),.127,0xf4ffff);
    for(let k=0;k<11;k++){
      let t=(clock*2.9+.721*k)%1;
      let v=add(edge,[d*t*(.19+.14*sin(k*4)),t*(.24+.24*cos(k*7)),len*(.52+1.61*t)]);
      dart(m,v,mad(v,Z,.11+.09*sin(k)),.019*(1-t),k%2?0x58ecff:0xffffff);
    }
  }
  return m;
}
