const shellColors=[0xff4513,0xc6fb16,0x32ded5,0xebedff,0xfc3275];
function makeRider(){
  const m=new Mesh(),p=player,t=clock;
  m.reduced=coarseTerrain;
  const heroID=gearPreview?.hero??settings.hero,hero=heroes[heroID];
  const boardID=gearPreview?.board??settings.board,board=boards[boardID],lime=board.paint;
  const coal=0x121721,black=0x070b12,graphite=0x22293a,light=0xfaf4e8,steel=0x8893a2,
    shell=color(heroID?hero.main:shellColors[settings.suit]),trim=mul(shell,.64);
  const ready=1-p.launch,air=p.flightPose,carve=p.lean*(p.stance?-1:1),fall=p.stun;
  let heading=p.angle+PI*.5-.244+p.lean*.38+p.brake*.94;
  const angle=mix(heading,(gearPreview?.angle??.218),ready)+p.rotation+p.correction+p.stance*PI;
  let n=unit(lerp(surfaceNormal(p.x,p.s),Y,smooth(p.air*6)*.9+ready*(gearPreview?0:.54)));
  let long=unit([cos(angle),-(n[0]*cos(angle)+n[2]*sin(angle))/n[1],sin(angle)]);
  let back=unit(cross(long,n));
  const edge=-.42*carve+(1-p.chute)*air*(.24+.42*p.grab)-fall*.78;
  n=unit(mad(n,back,edge));
  long=unit(mad(long,n,(.21*air*sin(p.air*4.6)-.24*p.grab*air)));
  n=unit(cross(back,long));
  back=unit(cross(long,n));
  n=unit(mad(n,back,edge));
  back=unit(cross(long,n));
  const origin=[p.x,p.y+(gearPreview?.059:.049),-p.s];
  const frame=(yaw=0)=>m.setFrame(origin,mad(mul(long,cos(yaw)),back,sin(yaw)),n,mad(mul(back,cos(yaw)),long,-sin(yaw)));
  frame();
  // Laminated base, sidecut, metal edge and curved nose and tail
  deck(m,boardID,board,light);
  const crouch=.018*sin(t*2.44)+.12*p.tuck+.13*p.charge+.167*p.compress+.12*air+.1*p.grab+.27*fall;
  const height=.844-crouch-.087*abs(carve);
  let hips=[-.026-.046*ready-.096*p.tuck,height,.088+.095*crouch+.13*carve];
  for(let d of [-1,1]){
    let x=.312*d;
    let toe=.068*d;
    m.loft([x,.026,.01],[x,.067,.012],[[0,.088,.165],[.27,.107,.18],[.82,.098,.163],[1,.086,.157]],graphite,14,Z);
    m.box([x,.071,-.019],.152,.061,.332,black,-d*.25);
    m.ball([x+toe*.5,.11,-.082],.079,.064,.124,coal);
    m.rod([x,.092,.05],[x,.236,.04],.085,black,.092);
    m.loft([x,.074,.134],[x,.259,.092],[[0,.076,.023],[.27,.087,.034],[.76,.071,.042],[.94,.077,.034],[1,.055,.027]],graphite,14,Z);
    m.box([x,.156,.156],.076,.014,.011,light);
    for(let k of [-1,1]){
      m.rod([x+.067*k,.071,.138],[x+.054*k,.237,.129],.009,coal);
      m.ball([x+k*.079,.113,.105],.018,.026,.025,lime);
    }
    m.box([x,.154,-.042],.177,.044,.12,steel);
    for(let h of [.079,.149])m.box([x,.068+h,.061],.192,.026,.14,h<.1?lime:coal,d*.12);
    m.ball([x+d*.088,.104,.078],.022,.022,.022,steel);
    const knee=[d*.35-.08*p.tuck-.046,height*.5+.039,-.168-.56*crouch+.124*carve];
    const thigh=add(hips,[.132*d,0,0]),ankle=[x,.162,.025];
    m.loft(ankle,knee,[[-.047,.109,.118,.5],[.014,.113,.125],[.18,.103,.1,.8],[.23,.113,.124,1.16],[.36,.104,.117],[.45,.102,.102,.75],[.66,.099,.107],[.72,.104,.105,.76],[.84,.107,.114],[1.07,.094,.108]],coal,14,Z,.069);
    m.loft(knee,thigh,[[-.12,.06,.083,.7],[.02,.108,.113],[.13,.119,.122,1.1],[.22,.112,.11,.86],[.36,.123,.138],[.61,.132,.144,1.1],[.78,.128,.136,.75],[1,.148,.155]],coal,14,Z,.061);
    const pouch=lerp(knee,thigh,.52);
    m.ball(add(pouch,[.107*d,0,0]),.045,.113,.102,graphite);
    m.box(add(pouch,[.149*d,.061,0]),.009,.021,.169,black,.05);
    m.box(add(pouch,[.153*d,.023,.026]),.011,.012,.044,steel,.05);
  }
  m.ball(hips,.244,.162,.184,coal);
  // Upper body faces into the turn separately from the board.
  const twist=(p.stance?.49:-.49)*p.launch-.267*ready-.087*carve;
  frame(twist);
  hips=[hips[0]+twist*hips[2],hips[1],hips[2]-twist*hips[0]];
  const drop=.091*p.tuck+.07*p.grab+.19*fall;
  const spine=add(hips,[-.074-.092*ready-.091*p.tuck-.048*air,.515-drop,-.117-.116*crouch-.103*p.tuck-.16*fall]);
  const chest=lerp(hips,spine,.81);
  const at=(h,x,z)=>add(lerp(hips,spine,h),[x,0,z]);
  m.loft(hips,spine,[[-.135,.242,.194,.58],[-.087,.264,.205,.83],[.007,.246,.187],[.066,.223,.169,.77],[.118,.234,.184],[.236,.212,.162,.91],[.37,.217,.164],[.44,.206,.152,.84],[.63,.237,.18],[.82,.249,.168,1.07],[.92,.223,.136],[1.01,.128,.119]],shell,22,Z,.046);
  if(heroID){
    m.loft(at(-.09,0,0),at(.20,0,0),[[0,.255,.219],[.26,.267,.215],[.94,.253,.202],[1,.239,.194]],hero.mask,18,Z);
    m.box(at(.024,0,-.219),.12,.06,.022,hero.light);
  }
  for(let d of [-1,1]){
    let shoulder=add(chest,[.231*d,-d*.018,0]);
    let elbow=add(shoulder,[d*(.122+.056*ready+.133*air+.07*abs(carve)),-.247+.056*ready+.093*air+d*.099*carve,d*.097+.098]);
    let hand=add(elbow,[d*(.058+.096*ready+.122*air),-.208+.057*ready+.143*air-.042*d,-.15-.082*p.tuck]);
    hand=lerp(hand,add(shoulder,[.143*d,.225,-.134]),p.chute);
    elbow=lerp(elbow,add(shoulder,[.244*d,.041,.01]),p.chute);
    if(d<0){
      hand=lerp(hand,[-.19,.07,-.142],p.grab);
      elbow=lerp(elbow,[-.396,.54,-.31],p.grab);
    }
    m.loft(shoulder,elbow,[[-.29,.052,.064,.96],[-.17,.097,.092],[.02,.107,.12],[.34,.106,.116],[.44,.087,.094,.84],[.56,.097,.108],[.72,.098,.093],[.8,.084,.089,.85],[1.12,.081,.084]],shell,14,Z,.074);
    m.loft(elbow,hand,[[-.18,.063,.084,.86],[0,.083,.105],[.18,.088,.099,1.1],[.32,.083,.09,.9],[.48,.088,.087],[.56,.077,.079,.84],[.69,.081,.084],[.87,.067,.074],[.93,.074,.077]],shell,14,Z,.062);
    for(let j of [.365,.455])m.rod(lerp(shoulder,elbow,j),lerp(shoulder,elbow,j+.045),.114,light,.111,14);
    m.rod(lerp(elbow,hand,.847),hand,.076,black,.054,12);
    m.rod(lerp(elbow,hand,.88),lerp(elbow,hand,.92),.078,steel,.074,12);
    let end=add(hand,[-.009*d,-.119,-.059]);
    m.loft(hand,end,[[-.24,.05,.052],[.3,.057,.071],[.89,.046,.058],[1.19,.024,.035]],coal,10,Z);
    m.ball(add(hand,[-d*.047,-.046,-.057]),.027,.047,.034,black);
    // Shoulder harness
    m.rod(at(.88,d*.143,.139),at(.99,d*.126,-.095),.038,coal,.046);
    m.rod(at(.71,d*.162,.103),at(.38,d*.188,.053),.021,black,.019);
  }
  // Alpine day pack with buckles, contrast piping and a mountain emblem
  const pack=(h,x,z)=>at(h,x,z+.206);
  m.loft(pack(.09,0,0),pack(.941,0,0),[[0,.102,.062],[.094,.153,.093],[.29,.167,.089],[.74,.174,.093],[.922,.158,.087],[1,.125,.056]],coal,18,Z,.022);
  m.loft(pack(.138,0,.06),pack(.68,0,.079),[[0,.076,.041],[.09,.137,.054],[.86,.144,.041],[1,.104,.024]],graphite,14,Z);
  for(let d of [-1,1]){
    heroSuit(m,heroID,hero,at,pack,add(chest,[.231*d,-d*.018,0]),d);
    m.rod(pack(.18,.121*d,.087),pack(.61,.131*d,.094),.005,steel);
    m.rod(pack(.35,d*.122,.082),pack(.36,d*.185,-.106),.016,black);
    m.rod(pack(.29,d*.14,.076),pack(.4,d*.134,.08),.012,steel);
    m.rod(pack(.15,d*.106,.097),pack(.012,d*.148,.104),.011,black);
  }
  for(let [a,b,c,e] of [[-.082,.43,-.019,.575],[-.022,.571,.026,.457],[.012,.474,.042,.543],[.041,.545,.084,.43]]){
    m.rod(pack(b,a,.125),pack(e,c,.125),.009,light,.009,6);
  }
  m.rod(pack(.258,-.064,.127),pack(.258,.057,.127),.007,black);
  m.rod(pack(.258,.053,.129),pack(.193,.071,.129),.004,lime);
  // Insulated hood and balaclava
  m.ball(at(.97,0,.042),.19,.112,.171,trim,18);
  m.loft(at(.814,0,.041),at(1.087,0,.034),[[0,.11,.124,.74],[.26,.177,.173],[.59,.195,.183],[.66,.183,.17,.82],[.91,.183,.169],[1,.145,.146,1.12]],shell,22,Z,.064);
  const head=m.rot(add(spine,[-.045,.123,-.055]));
  let yaw=twist+(p.stance?1.123:-1.123)+carve*.33;
  const hx=mad(mul(long,cos(yaw)),back,sin(yaw)),hz=mad(mul(back,cos(yaw)),long,-sin(yaw));
  m.setFrame(add(head,origin),hx,n,hz);
  m.ball([0,-.019,-.021],.114,.162,.123,black,18);
  m.loft([0,-.047,0],[0,.169,0],[[0,.126,.133,.66],[.19,.138,.151],[.44,.14,.162],[.72,.121,.141],[.89,.084,.09],[.98,.046,.051],[1,.006,.007]],hero.mask,28,Z);
  m.loft([0,-.022,0],[0,.022,0],[[0,.142,.157],[1,.145,.17]],black,24);
  for(let d of [-1,1]){
    m.ball([d*.116,-.061,.006],.027,.066,.062,coal);
    m.box([d*.143,.002,-.015],.015,.027,.062,light);
    m.box([d*.153,.002,-.015],.005,.012,.041,coal);
    m.rod([d*.056,.144,.063],[d*.035,.159,.016],.008,black);
    m.rod([d*.122,.116,.018],[d*.112,.115,.076],.007,black);
    m.rod([d*.082,.085,.139],[d*.066,.112,.131],.006,steel);
    m.rod([d*.097,.083,.124],[d*.083,.103,.119],.005,steel);
  }
  m.box([0,0,.167],.055,.066,.011,coal);
  m.box([0,.007,.174],.031,.009,.004,steel);
  m.ball([0,-.013,-.118],.142,.072,.071,black,18);
  m.ball([0,-.012,-.128],.136,.057,.068,0xff6206,20);
  m.ball([0,.007,-.134],.13,.03,.065,0xffbe38,20);
  m.ball([0,.04,-.121],.142,.016,.076,coal,20);
  visor(m,heroID,hero);
  canopy(m);
  return m;
}
