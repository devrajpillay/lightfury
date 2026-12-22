// Deterministic conifer impostors. Run with node and Playwright to regenerate.
const {chromium}=require('playwright');
const fs=require('node:fs');
(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
  const page=await b.newPage();
  const data=await page.evaluate(()=>{
    const c=document.createElement('canvas'),g=c.getContext('2d');
    c.width=2048;c.height=1024;
    let seed=13157;
    const rand=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
    const line=(x,y,X,Y,w,k)=>{g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=k;g.lineWidth=w;g.stroke()};
    const col=(r,b,d)=>'rgb('+r+','+b+','+d+')';
    g.lineCap='round';
    for(let t=0;t<4;t++){
      g.save();g.translate(256+t*512,19);g.scale(1,.98);
      for(let i=0;i<1000;i++)line(0,8+i,0,i+23,1+.021*i,'#242537');
      const B=[],depth=[.81,.64,.94,.72][t];
      for(let h=868-t*22;h>6;h-=13+rand()*17) {
        let phase=rand()*6;
        for(let j=0;j<9;j++){
          let a=phase+j*2.4+rand()*.4,rad=(.68+.32*rand())*(.23*depth*h+21),z=Math.sin(a);
          B.push({h:h+rand()*22,rad,z,x:rad*Math.cos(a),slope:rand()*.64-.35});
        }
      }
      B.sort((a,b)=>b.h-b.z*51-a.h+a.z*51);
      for(const {h,rad,z,x,slope} of B){
        let y=h+rad*(slope+.23*z),weight=Math.min(1,rad/105);
        let lum=(.65+z*.16+x/rad*.11+rand()*.16);
        line(0,h,x,y,4,'#212a36');
        for(let j=0;j<rad*.37+3;j++){
          const f=rand()*.96,ax=x*f,ay=h+(y-h)*f+Math.sin(f*3)*rad*.14;
          const bx=ax+((rand()-.5)*61+x*.19)*weight,by=ay+(rand()*50-12)*weight;
          let k=lum*(rand()*.6+.62);
          line(ax,ay,bx,by,weight*5,col(21*k,44*k,51*k));
          for(let n=0;n<26;n++){
            let s=rand(),x0=ax+(bx-ax)*s,y0=ay+(by-ay)*s;
            let v=k*(.63+rand());
            line(x0,y0,x0+weight*(rand()*23-12),y0+weight*(rand()*24-8),.9+rand()*1.8,col(29*v,51*v,59*v));
          }
        }
        if(rand()>.12){
          const count=rad*.4+5;
          for(let j=0;j<count;j++){
            const f=rand(),px=x*f,py=h+(y-h)*f+Math.sin(f*3)*rad*.12;
            const sz=(.8+rand()*.4)*(1-f*.42)*(.7+weight*.6)*[1.1,.68,1.16,.79][t];
            const X=px+sz*(rand()-.5)*26, Y=py+sz*(rand()-.77)*25;
            let k=(.44+.56*lum)*(.73+rand()*.26)*(.66+.34*f);
            for(let n=0;n<4;n++) {
              let v=k*(.6+n*.235);
              line(px,py+5*sz-n*sz*3,X,Y+5*sz-n*sz*3,(17-n*2)*sz,col(179*v,201*v,227*v));
            }
          }
        }
      }
      g.restore();
    }
    return c.toDataURL();
  });
  fs.writeFileSync(__dirname+'/../assets/fir.png',Buffer.from(data.split(',')[1],'base64'));
  await b.close();
})();
