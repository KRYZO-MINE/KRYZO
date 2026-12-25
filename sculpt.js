// Parametric surfaces. The tube follows a closed curve, with occlusion sampled at the vertices.
(()=>{
const root=document.querySelector('.sculpture')
if(!root)return
const canvas=root.querySelector('canvas'),gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:false})
const fallback=()=>root.classList.add('still')
if(!gl){fallback();return}
const vs=`
attribute vec3 point,normal;
attribute vec3 detail;
varying vec3 N,P,D;
uniform vec3 angle;
uniform float fit;
mat2 spin(float v){float s=sin(v),c=cos(v);return mat2(c,s,-s,c);}
vec3 rot(vec3 x){
  x.xy=spin(angle.z)*x.xy;
  x.yz=spin(angle.x)*x.yz;
  x.xz=spin(angle.y)*x.xz;
  return x;
}
void main(){
  P=rot(point);N=rot(normal);D=detail;
  float lens=1.0-.023*P.z;
  gl_Position=vec4(P.xy*fit,-P.z*.133,lens);
}`
const fs=`
precision highp float;
varying vec3 N,P,D;
uniform float clock;
float sq(float a){return a*a;}
float band(float v,float center,float width){return exp(-sq((v-center)/width));}
float soft(vec3 q,vec3 center,float width){return exp(-max(0.,1.-dot(q,normalize(center)))*width);}
void main(){
 vec3 n=normalize(N);
 vec3 view=normalize(vec3(-P.xy,42.0-P.z));
 vec3 r=reflect(-view,n);
 float rim=pow(1.-max(0.,dot(view,n)),2.);
 float phase=.55*sin(clock*.56)+.24;
 float t=D.x+phase;
 float groove=D.y+.34*sin(t*3.+.6)+.36*cos(t*2.);
 float lines=.5+.5*cos(104.*groove);
 float ribs=.5+.5*cos(28.*groove);
 float sheen=.5+.5*cos(13.*groove+0.6);
 float a=r.y*.76-r.x*.47+r.z*.14+.24*sin(3.*r.x+P.y*.53+phase)+.085*cos(4.*r.z+phase);
 float b=r.x*.73+r.z*.36+.31*sin(r.y*3.+.5*P.x);
 float u=band(a,.32,.34),v=band(a,-.48,.24);
 float h=soft(r,vec3(-.2,.82,.7),4.3);
 float dark=soft(r,vec3(.73,-.15,.4),5.);
 vec3 cobalt=vec3(.032,.145,.96);
 vec3 sky=vec3(.22,.55,1.);
 vec3 violet=vec3(.37,.16,1.);
 vec3 c=vec3(.012,.025,.115)+cobalt*(.19+.26*n.y+.12*n.z);
 c+=mix(cobalt,violet,.5+.5*sin(P.y+1.4*r.x))*v*.98;
 c+=mix(cobalt,sky,clamp(.45+.58*r.z,0.,1.))*u;
 c+=vec3(.22,.42,1.)*h;
 c+=vec3(.43,.58,1.)*band(a,.43,.17)*(.75+.24*r.z);
 c+=vec3(.64,.76,1.)*band(a,.45,.047)*(.62+.38*sin(2.5*r.x+1.));
 c+=vec3(.38,.68,1.)*band(a,-.54,.072)*(.54-.43*r.x);
 c+=violet*band(b,.5,.24)*.65;
 c+=vec3(.44,.32,.88)*band(b,.55,.047)*band(a,-.28,.55);
 c*=1.-.77*dark;
 c+=vec3(.48,.7,1.)*soft(r,vec3(-.87,-.3,-.3),12.);
 c*=.86+.13*sheen+.07*ribs;
 c+=lines*lines*vec3(.06,.1,.18)*(.35+.65*u+.4*v);
 c+=vec3(.12,.27,1.)*rim;
 c+=band(dot(view,n),.125,.06)*vec3(.27,.38,.66);
 float ao=clamp(D.z,0.,1.);
 c*=mix(vec3(.085,.095,.24),vec3(1.),ao);
 c+=vec3(.19,.23,.48)*rim*(1.-ao);
 float grain=fract(sin(dot(gl_FragCoord.xy,vec2(13.713,65.834)))*43931.37)-.5;
 gl_FragColor=vec4(c+grain*.024,1.);
}`
function shader(src,type){
 let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s)
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s))
 return s
}
let program
try{
 program=gl.createProgram()
 gl.attachShader(program,shader(vs,gl.VERTEX_SHADER));gl.attachShader(program,shader(fs,gl.FRAGMENT_SHADER))
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
}catch(e){fallback();return}
const sub=(x,y)=>x.map((v,i)=>v-y[i])
const unit=x=>{let l=Math.hypot(...x);return x.map(v=>v/l)}
const cross=([x,y,z],[i,j,k])=>[y*k-z*j,z*i-x*k,x*j-y*i]
const {sin,cos,PI}=Math,tau=2*PI
const curves=[
 t=>[sin(t)+2*sin(2*t),cos(t)-2*cos(2*t),-1.06*sin(3*t)],
 t=>[2.92*sin(t),1.64*sin(2*t),1.19*cos(t)],
 t=>[(2.32+.49*cos(4*t))*cos(t),(2.32+.49*cos(4*t))*sin(t),1.18*sin(4*t)]
]
const settings=[[.8,.239,.28,-.37,.41],[.95,.239,.46,.28,.47],[.92,.242,.74,-.17,-.38]]
const n=300,m=100
function geometry(id){
 const curve=curves[id],radius=settings[id][0]
 const surface=new Float32Array((n+1)*(m+1)*9),samples=Array.from({length:56},(_,j)=>curve(tau*j/56))
 let k=0
 for(let i=0;i<=n;i++){
  let t=i/n*tau,p=curve(t),axis=unit(sub(curve(t+.001),curve(t-.001))),x=unit(cross(axis,[0,0,1])),y=unit(cross(axis,x))
  for(let j=0;j<=m;j++){
   const v=tau*j/m,c=cos(v),s=sin(v)
   const nx=c*x[0]+s*y[0],ny=c*x[1]+s*y[1],nz=c*x[2]+s*y[2]
   const a=p[0]+nx*radius,b=p[1]+ny*radius,h=p[2]+nz*radius
   let occ=0
   for(const q of samples){
    const dx=q[0]-a,dy=q[1]-b,dz=q[2]-h
    const projection=nx*dx+ny*dy+nz*dz
    if(projection>0){
      const ds=dx*dx+dy*dy+dz*dz
      occ+=projection/(ds*ds)
    }
   }
   surface[k++]=a;surface[k++]=b;surface[k++]=h
   surface[k++]=nx;surface[k++]=ny;surface[k++]=nz
   surface[k++]=t;surface[k++]=v;surface[k++]=1/(1+.68*occ)
  }
 }
 gl.bufferData(gl.ARRAY_BUFFER,surface,gl.STATIC_DRAW)
}
const indices=new Uint16Array(n*m*6)
for(let i=0,a=0;i<n;i++)for(let j=0;j<m;j++){
 const k=i*(m+1)+j
 indices.set([k,k+1,k+m+1,k+1,k+m+2,k+m+1],a);a+=6
}
gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
;['point','normal','detail'].forEach((name,i)=>{
 const l=gl.getAttribLocation(program,name)
 gl.enableVertexAttribArray(l)
 gl.vertexAttribPointer(l,3,gl.FLOAT,false,36,i*12)
})
const loc=s=>gl.getUniformLocation(program,s)
const angle=loc('angle'),fit=loc('fit'),clock=loc('clock')
gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let shape=0,time=0,pitch=0,yaw=0,drag,visible=true,last=0,req,playing=!motion.matches,dx=0,dy=0
function draw(){
 const c=settings[shape]
 gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
 gl.uniform3f(angle,c[2]+pitch+.155*sin(time*.42),c[3]+yaw+.32*sin(time*.36),c[4]+.18*sin(time*.28))
 gl.uniform1f(fit,c[1]);gl.uniform1f(clock,time)
 gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0)
}
function resize(){
 const size=Math.min(1400,Math.round(canvas.offsetWidth*Math.min(2,devicePixelRatio)))
 if(size===canvas.width||!size)return
 canvas.width=canvas.height=size
 gl.viewport(0,0,size,size);draw()
}
function frame(now){
 req=0
 if(!visible||document.hidden||!playing||drag)return
 if(now-last>=25){
  time+=Math.min(.07,(now-last)/1000);last=now
  pitch+=dx;yaw+=dy;dx*=.91;dy*=.91;draw()
 }
 req=requestAnimationFrame(frame)
}
function wake(){if(!req&&playing&&visible&&!document.hidden&&!drag)req=requestAnimationFrame(frame)}
geometry(0);resize();draw();root.classList.add('ready')
new ResizeObserver(resize).observe(canvas)
new IntersectionObserver(([e])=>{visible=e.isIntersecting;wake()}).observe(root)
document.addEventListener('visibilitychange',wake)
const pause=root.querySelector('.motion')
function setPlay(value){
 playing=value
 pause.setAttribute('aria-label',playing?'Pause animation':'Play animation')
 pause.title=pause.getAttribute('aria-label')
 pause.classList.toggle('paused',!playing)
 wake()
}
setPlay(playing)
pause.onclick=()=>setPlay(!playing)
motion.addEventListener('change',e=>setPlay(!e.matches))
canvas.onpointerdown=e=>{
 if(e.button!==0)return
 drag=[e.clientX,e.clientY];dx=dy=0;canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 if(!drag)return
 const scale=4/canvas.clientWidth
 pitch+=dx=(e.clientY-drag[1])*scale
 yaw+=dy=(e.clientX-drag[0])*scale
 drag=[e.clientX,e.clientY];draw()
}
canvas.onlostpointercapture=()=>{drag=null;dx=Math.max(-.05,Math.min(.05,dx));dy=Math.max(-.05,Math.min(.05,dy));wake()}
canvas.onkeydown=e=>{
 if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key))return
 e.preventDefault()
 pitch+=e.key==='ArrowUp'?-.16:e.key==='ArrowDown'?.16:0
 yaw+=e.key==='ArrowLeft'?-.16:e.key==='ArrowRight'?.16:0;draw()
}
root.querySelector('.change').onclick=()=>{
 shape=(shape+1)%3;geometry(shape);pitch=yaw=dx=dy=time=0;draw()
 root.querySelector('.caption').textContent=['01 / Trefoil','02 / Infinity','03 / Orbit'][shape]
 if(!motion.matches)canvas.animate([{opacity:.15,transform:'scale(.76) rotate(-14deg)'},{opacity:1,transform:'none'}],{duration:620,easing:'cubic-bezier(.2,.75,.15,1)'})
}
canvas.addEventListener('webglcontextlost',fallback)
})()
