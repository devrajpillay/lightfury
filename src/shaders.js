const sharedGL=`
precision highp int;
precision highp float;
uniform vec3 eye,right,up,forward,anchor;
uniform vec2 lens;
uniform int mode,weather;
uniform float clockTime,flight;
uniform sampler2D peaks,trees,noiseMap;
uniform highp sampler2DShadow shadows;
vec4 project(vec3 p) {
  vec3 d=p-eye;
  float z=dot(d,forward);
  return vec4(dot(d,right)*lens.x,dot(d,up)*lens.y,z*1.00027-.12,z);
}
vec3 lightSpace(vec3 world){
  vec3 r=world-anchor;
  float h=r.y-.30*r.z;
  return vec3((r.x-.49*h)/32.,(r.z+1.06*h)/35.,-h/35.);
}
vec3 grade(vec3 c){
  if(weather==1) return c*vec3(.93,1.02,1.07);
  if(weather==2) return c*vec3(.59,.60,.84)+vec3(.015,.004,.054);
  return c;
}
`;
const skyVS=`#version 300 es
${sharedGL}
out vec3 direction;
void main(){
  vec2 v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);
  direction=forward+v.x*right/lens.x+v.y*up/lens.y;
  gl_Position=vec4(v,.999999,1.);
}`;
const skyFS=`#version 300 es
${sharedGL}
in vec3 direction;
out vec4 frag;
void main(){
  vec3 r=normalize(direction);
  vec2 plane=vec2(atan(r.x,abs(r.z)),asin(r.y));
  float y=plane.y;
  vec2 uv=vec2(.5+plane.x*.29296875,.41-y*1.103);
  vec3 a=texture(peaks,uv).rgb;
  if(y>.23)a.b=1.;
  a.r*=1.-smoothstep(.28,.36,y);
  vec2 sun=vec2(-.062,weather==1?.213:.105);
  float ds=distance(plane,sun);
  float glow=exp(-ds*4.3);
  float k=smoothstep(-.025,.32,y);
  vec3 blue=vec3(.032,.287,.57), peach=vec3(1.,.575,.438),haze=vec3(.895,.807,.89);
  vec3 sunlight=vec3(1.,.424,.21);
  if(weather==1){
    blue=vec3(.026,.293,.637);peach=vec3(.77,.902,1.);sunlight=vec3(.52,.64,.74);haze=peach;
  }
  if(weather==2){
    blue=vec3(.035,.057,.174);peach=vec3(.36,.219,.54);sunlight=vec3(.19,.45,.71);haze=vec3(.275,.345,.57);
  }
  vec3 sky=mix(peach,blue,pow(k,.68));
  vec3 cloud=mix(peach*1.12,blue*1.45,k*.64);
  cloud*=.87+.25*a.g;
  vec2 st=vec2(plane.x*.103-clockTime*.00095,y*.44+clockTime*.00037);
  vec2 drift=texture(noiseMap,st).gb;
  float wind=texture(noiseMap,st*2.62+drift*.022-vec2(clockTime*.001,0.)).g;
  float cloudMass=smoothstep(.36,.81,drift.x*.6+wind*.4)*smoothstep(.009,.18,y);
  float density=weather==2?.27:.66;
  sky=mix(sky,cloud,clamp(a.r*density+cloudMass*density,0.,.88));
  sky+=sunlight*(glow*.67+.4*exp(-ds*14.));
  if(weather!=2){
    sky+=vec3(1.,.89,.6)*(.54*exp(-ds*29.)+1.-smoothstep(.033,.035,ds));
  }else{
    float arc=y-.216-.058*sin(plane.x*6.1+clockTime*.23)-.027*sin(plane.x*12.-clockTime*.41);
    float veil=exp(-abs(arc)*17.)*smoothstep(.071,.196,y);
    sky+=mix(vec3(.065,.7,.59),vec3(.27,.113,.73),smoothstep(.007,.107,arc))*veil*(.28+.61*drift.y);
    vec2 cell=floor(plane*289.);
    float star=fract(52.982*fract(dot(cell,vec2(.06711,.00583))));
    sky+=step(.987,star)*smoothstep(.064,.217,y)*(.55+.22*sin(clockTime*1.3+cell.x))*(1.-smoothstep(.0,.27,length(fract(plane*289.)-.5)));
    sky=mix(sky,vec3(.85,.92,1.)*(.96+wind*.08),1.-smoothstep(.028,.0295,ds));
  }
  float snow=a.g;
  vec3 rock=mix(vec3(.072,.10,.17),vec3(.565,.67,.86),snow);
  vec3 light=weather==1?vec3(.99,1.,1.):vec3(1.,.77,.61);
  rock=mix(rock,mix(light*.48,light*1.24,snow),a.r);
  rock=mix(grade(rock),haze,a.b*.76);
  rock+=sunlight*glow*.38;
  vec3 valley=weather==0?vec3(.71,.724,.846):haze;
  rock=mix(rock,valley,smoothstep(.037,.261,-y)*.94);
  frag=vec4(mix(rock,sky,smoothstep(.964,.98,a.b)),1.);
}`;
const solidVS=`#version 300 es
${sharedGL}
layout(location=0) in vec3 p;
layout(location=1) in vec3 n;
layout(location=2) in vec3 c;
layout(location=3) in vec2 t;
out vec3 world,normal,tint,sc;
out vec2 uv;
void main(){
  world=p;normal=n;tint=c;uv=t;
  sc=lightSpace(p);
  #ifdef DEPTH
    gl_Position=vec4(sc,1.);
  #else
    gl_Position=project(p);
  #endif
}`;
const depthFS=`#version 300 es
${sharedGL}
in vec2 uv;
void main(){
  if(mode==3 && texture(trees,uv).a<.49)discard;
}`;
const solidFS=`#version 300 es
${sharedGL}
in vec3 world,normal,tint,sc;
in vec2 uv;
out vec4 frag;
float shadow(){
  #ifdef FAST
    return 1.;
  #else
  vec3 tc=sc*.5+.5;
  float edge=1.-smoothstep(.84,.999,max(abs(sc.x),abs(sc.y)));
  if(edge<.01)return 1.;
  tc.z-=mode==2?.00086:.00064;
  vec2 o=vec2(.00049,0.);
  float s=texture(shadows,tc+o.xyy)+texture(shadows,tc-o.xyy)+texture(shadows,tc+o.yxy)+texture(shadows,tc-o.yxy);
  return mix(1.,s*.25,edge);
  #endif
}
void main(){
  vec3 v=eye-world;
  float dist=length(v);
  v/=dist;
  vec3 n=normalize(normal);
  vec3 light=normalize(vec3(.49,.682,-1.06));
  vec3 sun=weather==1?vec3(.97,1.,1.):vec3(1.,.84,.756);
  vec3 c;
  float alpha=1.;
  if(mode==1){
    vec2 p=world.xz;
    #ifdef FAST
    vec3 a=vec3(.5),b=texture(noiseMap,p*.078).rgb,d=b;
    #else
    vec3 a=texture(noiseMap,p*.009).rgb;
    vec3 b=texture(noiseMap,p*vec2(.089,.053)).rgb;
    vec3 d=texture(noiseMap,p*.37).rgb;
    #endif
    float snow=(a.g-.5)*.18+(b.g-.5)*.21+(d.r-.5)*.096;
    vec2 bump=(b.gb-.5)*.145+(d.rg-.5)*.18;
    n=normalize(n+vec3(bump.x,0.,bump.y));
    float sunlit=clamp(dot(n,light)*1.75,0.,1.);
    float sh=shadow();
    float ao=tint.r;
    vec3 blue=vec3(.385,.515,.704)+vec3(.096,.124,.16)*n.y;
    c=mix(blue,vec3(.985,.939,.944),sh*(.30+.70*sunlit));
    c+=snow*.75+.042*sunlit;
    c*=ao;
    c+=vec3(1.,.8,.54)*pow(max(0.,dot(n,normalize(v+light))),24.)*.09*sh;
    c+=max(0.,d.g-.89)*2.4*sh;
    if(ao<.55)c*=.65+texture(noiseMap,(world.xy+world.z)*.084).r*.5;
    if(uv.x>0.)c=mix(c,vec3(.17,.47,.87),uv.x*.8);
  }else if(mode==3){
    if(dist<3.65)discard;
    vec4 t=texture(trees,uv);
    if(t.a<.39)discard;
    c=t.rgb*tint;
    c*=vec3(.88,.974,1.1)+sun*max(0.,t.r-.28)*.65;
  }else if(mode==4){
    c=tint;alpha=uv.x;
  }else if(mode==5){
    c=tint;
  }else{
    float sh=shadow();
    float diff=max(0.,dot(n,light))*sh;
    float rim=pow(1.-abs(dot(n,v)),3.)*max(.0,dot(n,light)+.14);
    float spec=pow(max(dot(n,normalize(light+v)),.0),17.);
    float upLight=n.y*.14;
    c=tint*((.73+upLight)*vec3(.92,.96,1.09)+sun*diff*.62);
    c+=sun*(rim*(mode==2?.56:.12)+spec*.15*sh);
    if(mode==2){
      c+=vec3(.023,.028,.038)*(1.+n.y);
      c+=.18*sun*pow(1.-abs(dot(n,v)),4.);
      c*=.97+.06*texture(noiseMap,world.xy*1.74).r;
    }else c*=.86+texture(noiseMap,(world.xy+world.z*.5)*.05).g*.24;
  }
  if(mode!=5)c=grade(c);
  if(weather==2&&mode==2)c*=1.37;
  dist*=1.-flight*.46;
  float fog=1.-exp(-dist*(weather==2?.008:.0066));
  fog*=smoothstep(3.,50.,dist);
  #ifdef FAST
  fog=max(fog,smoothstep(86.,154.,dist));
  #else
  fog=max(fog,smoothstep(146.,222.,dist));
  #endif
  vec3 haze=weather==0?vec3(.71,.724,.846):(weather==1?vec3(.85,.94,1.):vec3(.275,.345,.57));
  frag=vec4(mix(c,haze,fog),alpha);
}`;
const powderVS=`#version 300 es
${sharedGL}
layout(location=0) in vec3 p;
layout(location=1) in float width;
layout(location=2) in float opacity;
uniform float pixels;
out float alpha;
void main(){
  gl_Position=project(p);
  gl_PointSize=clamp(width*pixels/gl_Position.w,1.,120.);
  alpha=opacity*smoothstep(.4,1.5,gl_Position.w);
}`;
const powderFS=`#version 300 es
precision highp float;
in float alpha;
out vec4 frag;
void main(){
  float d=length(gl_PointCoord-.5);
  frag=vec4(1.,.981,.956,alpha*(1.-smoothstep(.02,.5,d)));
}`;
