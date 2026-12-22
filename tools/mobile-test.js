// Optional Chromium integration test. Rebuild index.html before running it.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');

async function test(browser){
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.context().setOffline(true);
  // Keep the real WebGL renderer and DOM. Step physics by hand so that a
  // slow software GPU can't cause the jump to end between touch events.
  const run=expr=>page.evaluate(expr);
  await run(()=>window.requestAnimationFrame=()=>0);
  await page.setContent(fs.readFileSync(path.join(__dirname,'../index.html'),'utf8'));
  await page.waitForFunction(()=>window.ready,null,{polling:100,timeout:30000});
  const cdp=await page.context().newCDPSession(page);
  // Chromium can acknowledge input before dispatching the pointer event,
  // particularly on touchCancel. Step the simulation after it arrives.
  const send=async(type,...touchPoints)=>{
    const event=({touchStart:'pointerdown',touchMove:'pointermove',touchEnd:'pointerup',touchCancel:'pointercancel'})[type];
    await page.evaluate(event=>{
      window.pointerSeen=false;
      document.addEventListener(event,()=>window.pointerSeen=true,{capture:true,once:true});
    },event);
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
    await page.waitForFunction(()=>window.pointerSeen,null,{polling:10,timeout:3000});
  };
  const point=async(selector,id=1)=>{
    const rect=await page.locator(selector).boundingBox();
    assert(rect,selector);
    const x=Math.round(rect.x+rect.width/2),y=Math.round(rect.y+rect.height/2);
    assert(await page.evaluate(({selector,x,y})=>!!document.elementFromPoint(x,y)?.closest(selector),
      {selector,x,y}),selector+' is covered at '+x+','+y);
    return {x,y,id};
  };
  const tap=async selector=>{
    const {x,y}=await point(selector);
    await page.touchscreen.tap(x,y);
  };
  const step=count=>run('for(let i=0;i<'+count+';i++)physics(1/120);hud()');
  const clear=()=>run('!contacts.size&&!touchKeys.size&&!inputJump&&!releaseJump&&!document.querySelector(".pressed")');
  const sizes=[
    [320,568],[568,320],[375,667],[667,375],[390,844,47,34],[844,390,0,21,47],
    [393,852,59,34],[852,393,0,21,59],[412,915],[915,412],[768,1024],[1024,768]
  ];
  for(const [width,height,top=0,bottom=0,side=0] of sizes){
    await page.setViewportSize({width,height});
    await page.evaluate(([top,bottom,side])=>{
      const css=document.documentElement.style;
      css.setProperty('--safeTop',top+'px');
      css.setProperty('--safeBottom',bottom+'px');
      css.setProperty('--safeSide',side+'px');
    },[top,bottom,side]);
    const check=async selector=>{
      const clipped=await page.evaluate(({selector,top,bottom,side})=>{
        return [...document.querySelectorAll(selector)].filter(el=>{
          const r=el.getBoundingClientRect();
          return r.width&&r.height&&getComputedStyle(el).visibility!=='hidden'&&
            (r.left<side-1||r.top<top-1||r.right>innerWidth-side+1||r.bottom>innerHeight-bottom+1||
            !el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)));
        }).map(el=>el.id||el.dataset.key||el.dataset.gear||el.innerText);
      },{selector,top,bottom,side});
      assert.deepEqual(clipped,[],width+'x'+height+' clipped or obscured '+clipped);
    };
    await check('header button,#home button');
    await tap('#openGear');await check('#gear button');await tap('[data-gear="close"]');
    await tap('#drop');await check('header button,#hud button');
    await run('home()');
  }
  console.log(sizes.length+' touch layouts passed, including simulated safe insets');
  for(const [width,height] of [[390,844],[844,390]]){
    await page.setViewportSize({width,height});
    await tap('#drop');
    const left=await point('[data-key="KeyA"]'),right=await point('[data-key="KeyD"]');
    const jump=await point('.jump',2),boost=await point('.boostKey',2);
    await send('touchStart',jump);await step(8);
    assert(await run('inputJump&&player.charge>0'));
    await send('touchCancel');await step(1);
    assert(await clear());assert(await run('!player.air'));
    await run('player.speed=15');
    await send('touchStart',jump);await step(75);await send('touchEnd');await step(1);
    assert(await run('player.air>0&&$(".jump").textContent==="Grab"'));
    await send('touchStart',left);await send('touchStart',left,boost);await step(36);
    assert(await run('player.x<-.7&&player.boost>.9&&contacts.size===2'));
    await send('touchMove',right,boost);await step(44);
    assert(await run('player.angle>.3&&player.boost>.9&&!player.rotation&&contacts.size===2'));
    await send('touchEnd');assert(await clear());
    await send('touchStart',right);await send('touchStart',right,jump);await step(22);
    assert(await run('player.rotation>.4&&player.grab>.5'));
    await send('touchEnd');assert(await clear());
    await run('drop();player.s=drops.find(d=>d.tall).s-.05;player.x=route(player.s);player.y=player.camY=hill(player.x,player.s);player.speed=28');
    await step(33);
    const chute=await point('#deploy',2);
    await send('touchStart',left);await send('touchStart',left,chute);await step(15);
    assert(await run('player.canopy&&holding("KeyA")&&player.glides===1'));
    await send('touchEnd');assert(await clear());
    await send('touchStart',right);
    await run('window.dispatchEvent(new Event("blur"))');
    assert(await clear());assert(await run('panel==="pause"'));
    await send('touchEnd');
    assert(await run('panel==="pause"'),'releasing a held turn dismissed the pause screen');
    await tap('[data-act="close"]');assert(await run('!panel'));
    await run('updateCamera();drawFrame();home()');
    assert.equal(await run('gl.getError()'),0);
    console.log(width+'x'+height+' multi-touch, glide, cancel and resume passed');
  }
  assert.deepEqual(errors,[]);
}
(async()=>{
  const executablePath=process.env.CHROME||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
  const browser=await chromium.launch({executablePath,args:['--enable-unsafe-swiftshader']});
  try{await test(browser)}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
