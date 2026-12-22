function updateSkyLabel(){
  const name=['Sunset','Day','Night'][lightMode];
  $('#skyLabel').textContent=(settings.sky==='Local'?'Live · ':'')+name;
  $('#sky use').setAttribute('href',lightMode===2?'#moon':'#sun');
  $('#sky').setAttribute('aria-label','Sky lighting · '+$('#skyLabel').textContent+'. Press to change');
}
function cycleSky(){
  settings.sky=skyChoices[(skyChoices.indexOf(settings.sky)+1)%skyChoices.length];
  lightMode=skyState();updateSkyLabel();save();dirty=true;
}
function openLocker(){
  if(phase!=='home')home();
  gearPreview={hero:settings.hero,board:settings.board,angle:3.57,tab:'hero'};
  panel='locker';
  document.body.classList.add('fitting');
  $('#home').hidden=true;$('#gear').hidden=false;
  renderGear();
}
function hideLocker(){
  gearPreview=null;panel='';
  document.body.classList.remove('fitting');
  $('#home').hidden=false;$('#gear').hidden=true;
  dirty=true;
}
const hex=n=>'#'+n.toString(16).padStart(6,'0');
function gearIcon(item,hero){
  const base=hex(hero?item.mask:item.base),c=hex(hero?item.main:item.paint);
  return hero?'<svg viewBox="0 0 36 36"><path fill="'+c+'" d="M4 30v-4l8-5-4-8 3-7 7-3 7 3 3 7-4 8 8 5v4l-14 3Z"/><path fill="'+base+'" d="M9 12h18v6l-9 6-9-6z"/><path fill="'+hex(item.light)+'" d="m10 13 8 2 8-2-2 4H12Z"/></svg>':
    '<svg viewBox="0 0 36 36"><g transform="rotate(39 18 18)"><rect x="11" y="1" width="14" height="34" rx="7" fill="'+c+'"/><path d="M12 10h12v16H12z" fill="'+base+'"/><path fill="white" d="M14 11h8v3h-8zm0 10h8v3h-8z"/></g></svg>';
}
function renderGear(){
  const g=gearPreview,key=g.tab,isHero=key==='hero',items=isHero?heroes:boards;
  const current=items[g[key]],locked=current.xp>career;
  $('#careerXP').textContent=number(career)+' XP';
  for(let tab of $('.tabs').children)tab.setAttribute('aria-pressed',tab.dataset.gear===key);
  $('#itemName').textContent=current.name;$('#info').textContent=current.info;
  $('#rack').innerHTML=items.map((item,i)=>'<button aria-label="'+item.name+'" data-gear="'+i+'" aria-pressed="'+(g[key]===i)+'">'+gearIcon(item,isHero)+
    (item.xp>career?'<svg class="lock"><use href="#locked"/></svg>':settings[key]===i?'<i></i>':'')+'</button>').join('');
  const next=items.find(i=>i.xp>career);
  $('#unlockMsg').textContent=locked?number(current.xp-career)+' XP to unlock · '+number(current.xp)+' XP total':
    next?'Next unlock · '+next.name+' at '+number(next.xp)+' XP':'Collection complete';
  $('#xpBar').style.width=(locked?100*career/current.xp:next?100*career/next.xp:100)+'%';
  const equip=$('[data-gear="equip"]');
  equip.disabled=locked;equip.firstElementChild.textContent=locked?'Locked':settings[key]===g[key]?'Equipped · Done':'Equip '+(isHero?'rider':'board');
  dirty=true;
}
function gearAction(cmd){
  const g=gearPreview,key=g.tab,items=key==='hero'?heroes:boards;
  if(cmd==='close')return hideLocker();
  if(cmd==='turn'){g.angle+=PI*.5;dirty=true;return}
  if(cmd==='hero'||cmd==='board'){
    g.tab=cmd;g.angle=cmd==='hero'?3.57:.27;
  }else if(cmd==='equip'){
    if(items[g[key]].xp>career)return;
    if(settings[key]===g[key])return hideLocker();
    settings[key]=g[key];save();fx('gate');
  }else if(cmd==='prev'||cmd==='next'){
    g[key]=(g[key]+items.length+(cmd==='prev'?-1:1))%items.length;
  }else if(items[+cmd])g[key]=+cmd;
  renderGear();
}
function recap(){
  let p=player;
  return row('Longest jump',round(p.longest)+' m')+row('Locker progress','+'+number(p.earned)+' XP')+
    (p.unlocks?.length?'<p class="newItem">Unlocked · '+p.unlocks.join(' · ')+'</p>':'');
}
function updateChaseHud(){
  const p=player;
  setLabel('#power',(touchScreen?'Boost':'B · Boost')+'  '+round(p.energy)+'%');
  $('#thruster i').style.width=p.energy.toFixed(1)+'%';
  $('#pursuit').classList.toggle('alert',p.gap<1.43);
  setLabel('#gap',(p.look?'Return':(touchScreen?'':'V · ')+'Dragon')+'  '+p.gap.toFixed(1)+' m');
  $('#deploy').hidden=!(p.cliff?.tall&&p.air&&!p.canopy);
  $('#shade').style.setProperty('--danger',(.47*p.danger).toFixed(3));
  $('#shade').style.setProperty('--power',(.2*p.boost).toFixed(3));
  const d=drops.find(c=>c.s>p.s&&c.s-p.s<65);
  let hint='';
  if(p.look)hint='Rear view';
  else if(p.canopy)hint='';
  else if(d)hint=(d.tall?'Summit drop':'Cliff jump')+' · '+round(d.s-p.s)+' m';
  else if(p.gap<1.45)hint='Boost to escape';
  else if(runTime<3)hint='Blue strips fire your thrusters';
  else if(p.s>62&&p.s<91)hint=touchScreen?'Steer in air · Grab + steer to spin':'Steer in air · Hold X and steer to spin';
  setLabel('#hint',hint);
}
