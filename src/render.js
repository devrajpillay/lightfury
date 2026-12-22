const canvas=$('#view');
const touchScreen=navigator.maxTouchPoints>0||matchMedia('(any-pointer: coarse)').matches;
document.documentElement.classList.toggle('touchscreen',touchScreen);
function softwareGL(){
  const probe=document.createElement('canvas').getContext('webgl2');
  const ext=probe?.getExtension('WEBGL_debug_renderer_info');
  const sw=ext&&/swiftshader|llvmpipe|software/i.test(probe.getParameter(ext.UNMASKED_RENDERER_WEBGL));
  probe?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!sw;
}
const software=softwareGL();
const gl=canvas.getContext('webgl2',{alpha:false,antialias:!software,powerPreference:'high-performance'});
if(!gl) {
  $('#loading').textContent='Enable WebGL 2 in your browser to ride.';
  throw Error('WebGL 2 unavailable');
}
function program(vs,fs) {
  const p=gl.createProgram();
  for(let [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
    const s=gl.createShader(type);
    gl.shaderSource(s,src); gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
    gl.attachShader(p,s);
  }
  gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const u={};
  for(let name of 'mode eye right up forward lens clockTime flight anchor weather pixels peaks trees noiseMap shadows'.split(' '))u[name]=gl.getUniformLocation(p,name);
  gl.useProgram(p);
  ['peaks','trees','noiseMap','shadows'].forEach((name,i)=>gl.uniform1i(u[name],i));
  return {p,u};
}
const sky=program(skyVS,skyFS),solid=program(solidVS,solidFS),
 depth=program(solidVS.replace('#version 300 es','#version 300 es\n#define DEPTH'),depthFS),
 powder=program(powderVS,powderFS);
const simple=program(solidVS,solidFS.replace('#version 300 es','#version 300 es\n#define FAST'));
function texture(slot,src,tile=false){
  // Some mobile GPUs cannot upload the full 5120 px panorama. Scale the
  // encoded landscape channels together and leave room for the framebuffer.
  const limit=min(gl.getParameter(gl.MAX_TEXTURE_SIZE),touchScreen?3072:Infinity);
  if(max(src.width,src.height)>limit){
    const c=document.createElement('canvas'),k=limit/max(src.width,src.height);
    c.width=round(src.width*k);c.height=round(src.height*k);
    c.getContext('2d').drawImage(src,0,0,c.width,c.height);
    src=c;
  }
  gl.activeTexture(gl.TEXTURE0+slot);
  gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
  gl.generateMipmap(gl.TEXTURE_2D);
  for(let p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
    gl.texParameteri(gl.TEXTURE_2D,p,tile?gl.REPEAT:gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
}
function noiseTexture(){
  const seed=random(84322),size=512;
  let tex=new ImageData(size,size);
  for(let i=0;i<tex.data.length;i+=4){
    tex.data[i]=seed()*255;
    tex.data[i+3]=255;
  }
  for(let ch of [1,2]){
    let vals=new Float32Array(size*size);
    for(let f=2;f<=64;f*=2){
      let n=size/f,field=Float32Array.from({length:n*n},()=>seed()-.5);
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        let a=floor(x/f),b=floor(y/f),i=(a+1)%n,j=(b+1)%n;
        let u=smooth(x/f-a),v=smooth(y/f-b);
        vals[x+y*size]+=mix(mix(field[a+n*b],field[i+n*b],u),mix(field[a+n*j],field[i+n*j],u),v)*.45;
      }
    }
    for(let j=0;j<vals.length;j++)tex.data[4*j+ch]=(vals[j]+.5)*255;
  }
  texture(2,tex,true);
}
const shadowBuffer=gl.createFramebuffer(),res=touchScreen?1024:1536;
function makeShadow(){
  gl.activeTexture(gl.TEXTURE3);
  const map=gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D,map);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,res,res,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  gl.bindFramebuffer(gl.FRAMEBUFFER,shadowBuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,map,0);
  gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);
}
class Batch {
  constructor(layout=[3,3,3,2]){
    this.vao=gl.createVertexArray();this.v=gl.createBuffer();this.i=gl.createBuffer();this.n=0;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.v);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,this.i);
    let off=0,stride=layout.reduce((a,b)=>a+b)*4;
    layout.forEach((n,i)=>{
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride,off);off+=4*n;
    });
  }
  upload(m,dynamic=false){
    gl.bindVertexArray(this.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.v);
    const usage=dynamic?gl.DYNAMIC_DRAW:gl.STATIC_DRAW;
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(m.v),usage);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(m.i),usage);
    this.n=m.i.length;
    return this;
  }
  draw(mode,p=coarseTerrain?simple:solid){
    if(!this.n)return;
    gl.uniform1i(p.u.mode,mode);gl.bindVertexArray(this.vao);
    gl.drawElements(gl.TRIANGLES,this.n,gl.UNSIGNED_INT,0);
  }
  dispose(){
    gl.deleteVertexArray(this.vao);gl.deleteBuffer(this.v);gl.deleteBuffer(this.i);
  }
}
const fauna=new Batch(),flames=new Batch(),avatar=new Batch(),lift=new Batch(),prints=new Batch(),snowflakes=new Batch([3,1,1]);
let scale=1,camera;
function setCamera(p,azimuth,pitch,vfov,roll=0){
  let f=[sin(azimuth)*cos(pitch),sin(pitch),-cos(azimuth)*cos(pitch)];
  let r=unit(cross(f,Y)),u=cross(r,f);
  let w=1/Math.tan(vfov/2);
  camera={p,f,r:mad(mul(r,cos(roll)),u,sin(roll)),u:mad(mul(u,cos(roll)),r,-sin(roll)),w};
}
function bind(prog){
  const {p,u}=prog,{f,r,u:top,w}=camera;
  gl.useProgram(p);
  gl.uniform3fv(u.eye,camera.p);gl.uniform3fv(u.right,r);gl.uniform3fv(u.up,top);gl.uniform3fv(u.forward,f);
  gl.uniform2f(u.lens,w*canvas.height/canvas.width,w);
  gl.uniform1f(u.pixels,canvas.height*w*.5);
  gl.uniform1i(u.weather,lightMode);gl.uniform1f(u.clockTime,clock);
  gl.uniform1f(u.flight,smooth((player.y-hill(player.x,player.s)-6)/83));
  gl.uniform3f(u.anchor,player.x,player.y-3,-player.s-10);
}
function drawFrame(){
  const supersample=software&&phase==='home'?1.18:1;
  const ratio=min(max(devicePixelRatio||1,supersample),touchScreen&&phase==='ride'?1.4:1.65,1820/max(innerWidth,innerHeight))*scale;
  let w=round(innerWidth*ratio),h=round(innerHeight*ratio);
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  loadChunks();
  avatar.upload(makeRider(),true);
  fauna.upload(creatures(),true);flames.upload(jets(),true);
  lift.upload(chairs(),true);
  gl.enable(gl.DEPTH_TEST);
  if(!coarseTerrain){
    gl.bindFramebuffer(gl.FRAMEBUFFER,shadowBuffer);gl.viewport(0,0,res,res);gl.clear(gl.DEPTH_BUFFER_BIT);
    bind(depth);
    for(let c of chunks.values())if(c.s-player.s<51&&c.s-player.s>-76){
      c.props.draw(0,depth);c.trees.draw(3,depth);c.sign.draw(5,depth);
    }
    fauna.draw(0,depth);avatar.draw(2,depth);lift.draw(0,depth);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  gl.viewport(0,0,w,h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.disable(gl.DEPTH_TEST);
  bind(sky);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.enable(gl.DEPTH_TEST);
  bind(coarseTerrain?simple:solid);
  for(let c of chunks.values()){
    c.land.draw(1);c.props.draw(0);c.sign.draw(5);c.trees.draw(3);
  }
  lift.draw(0);fauna.draw(0);avatar.draw(2);flames.draw(5);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
  gl.depthMask(false);
  prints.upload(trackMesh(),true).draw(4);
  const dots=particles();
  gl.bindVertexArray(snowflakes.vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,snowflakes.v);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(dots),gl.DYNAMIC_DRAW);
  bind(powder);
  gl.drawArrays(gl.POINTS,0,dots.length/5);
  gl.depthMask(true);gl.disable(gl.BLEND);
}
