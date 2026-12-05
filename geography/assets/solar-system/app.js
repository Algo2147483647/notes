'use strict';
const $=id=>document.getElementById(id), T=THREE, D=Math.PI/180, DAY=86400;
const defaults=[
 {id:'sun',radius:695700,spin:2192832,tilt:7.25,az:345.76,phase:84.18,parent:'',orbit:0,period:1,inc:0,node:0,angle:0},
 {id:'earth',radius:6371,spin:86164.1,tilt:23.4393,az:90,phase:190.147,parent:'sun',orbit:149597870.7,period:31558149.8,inc:0,node:0,angle:100.464},
 {id:'moon',radius:1737.4,spin:2360591.5,tilt:1.543,az:215.08,phase:38.32,parent:'earth',orbit:384400,period:2360591.5,inc:5.145,node:125.08,angle:93.24}
];
// Initial UTC clock converted to TT: TAI-UTC=37 s (IERS Bulletin C 72); TT-TAI=32.184 s.
let bodies=structuredClone(defaults), edit='earth', time=(Date.now()+69184-Date.UTC(2000,0,1,12))/1000, dirty=true;
const colors=[0xff0000,0x00ff00,0x0000ff];
const visibleRegions={sun:true,earth:true,moon:true};
document.querySelectorAll('[data-visible]').forEach(input=>input.onchange=()=>{visibleRegions[input.dataset.visible]=input.checked;dirty=true;});
function validate(bs){
 if(bs.length!==3||bs.some((b,i)=>b.id!==defaults[i].id))throw Error('IDs must be sun, earth, and moon');
 for(const b of bs){for(const k of ['radius','spin','tilt','az','phase','orbit','period','inc','node','angle'])if(!Number.isFinite(b[k]))throw Error('Enter a finite number.');
 if(b.radius<=0||b.radius>1e10||Math.abs(b.spin)<1||Math.abs(b.period)<1)throw Error('Radius must be positive; period magnitude must be at least 1 s.');
 if(b.tilt<0||b.tilt>180||b.inc<0||b.inc>180)throw Error('Inclination must be between 0 and 180 degrees.');
 let seen=new Set([b.id]),c=b;while(c.parent){if(seen.has(c.parent))throw Error('Parent bodies cannot form a cycle.');seen.add(c.parent);c=bs.find(x=>x.id===c.parent);if(!c)throw Error('Parent body does not exist.');}
 if(b.parent){const p=bs.find(x=>x.id===b.parent);if(b.orbit<=b.radius+p.radius||b.orbit>1e12)throw Error('Orbit radius must exceed the sum of both body radii and stay within 10¹² km.');}
 }
}
try{const saved=localStorage.getItem('solar-system-v1');if(saved){const v=JSON.parse(saved);validate(v);bodies=v;}}catch(e){console.info('Using defaults',e);}
function save(){try{localStorage.setItem('solar-system-v1',JSON.stringify(bodies));}catch(e){}}
const flags={orbits:true,spinAxes:true,grid:true};
for(const [key,label]of Object.entries({spinAxes:'Spin axes',grid:'Graticule'})){
 const l=document.createElement('label');l.innerHTML=`<input type="checkbox" ${flags[key]?'checked':''}>${label}`;l.firstChild.onchange=e=>{flags[key]=e.target.checked;dirty=true;};$('toggles').append(l);
}
const fields=[['radius','Radius km'],['spin','Rotation period s'],['tilt','Spin axis tilt °'],['az','Spin axis azimuth °'],['phase','Initial rotation angle °'],['orbit','Orbit radius km'],['period','Orbital period s'],['inc','Orbit inclination °'],['node','Ascending node °'],['angle','Initial orbital angle °']];
function form(){const b=bodies.find(x=>x.id===edit);$('bodyForm').innerHTML='<label>ID <strong>'+b.id+'</strong></label>';
 for(const [k,label]of fields){if(k==='orbit'){
 const l=document.createElement('label');l.textContent='Parent body';const s=document.createElement('select');s.innerHTML='<option value="">None · Fixed origin</option>'+bodies.filter(x=>x.id!==b.id).map(x=>`<option>${x.id}</option>`).join('');s.value=b.parent;s.disabled=b.id==='sun';s.onchange=()=>apply('parent',s.value,s);l.append(s);$('bodyForm').append(l);}
 if(!b.parent&&['orbit','period','inc','node','angle'].includes(k))continue;
 const l=document.createElement('label');l.textContent=label;const n=document.createElement('input');n.type='number';n.step='any';n.value=b[k];n.onchange=()=>apply(k,n.value===''?NaN:Number(n.value),n);l.append(n);$('bodyForm').append(l);
 }document.querySelectorAll('[data-edit]').forEach(x=>x.classList.toggle('active',x.dataset.edit===edit));}
function apply(k,v,input){const next=structuredClone(bodies);next.find(x=>x.id===edit)[k]=v;try{validate(next);bodies=next;$('validation').textContent='';save();dirty=true;if(k==='parent')form();}catch(e){$('validation').textContent=e.message;input.value=bodies.find(x=>x.id===edit)[k];}}
$('bodyForm').onsubmit=e=>e.preventDefault();document.querySelectorAll('[data-edit]').forEach(x=>x.onclick=()=>{edit=x.dataset.edit;form();});form();
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), Z=V(0,0,1), X=V(1,0,0), Y=V(0,1,0);
const rot=(axis,a)=>new T.Quaternion().setFromAxisAngle(axis,a*D);
function spinQ(b,t){return rot(Z,b.az).multiply(rot(Y,b.tilt)).multiply(rot(Z,b.phase+360*((t/b.spin)%1)));}
function orbitQ(b){return rot(Z,b.node).multiply(rot(X,b.inc));}
function positions(t){const result={};function pos(b){if(result[b.id])return result[b.id];const a=(b.angle+360*((t/b.period)%1))*D;return result[b.id]=b.parent?V(Math.cos(a)*b.orbit,Math.sin(a)*b.orbit,0).applyQuaternion(orbitQ(b)).add(pos(bodies.find(x=>x.id===b.parent))):V();}bodies.forEach(pos);return result;}
function reference(t,ps){const b=bodies.find(x=>x.id===$('target').value),mode=$('frame').value;let origin=mode==='global'?V():ps[b.id].clone(),q=new T.Quaternion();
 if(mode==='body'||mode==='surface')q=spinQ(b,t);
 if(mode==='surface'){const lon=Number($('lon').value)*D,lat=Number($('lat').value)*D;const up=V(Math.cos(lat)*Math.cos(lon),Math.cos(lat)*Math.sin(lon),Math.sin(lat));const east=V(-Math.sin(lon),Math.cos(lon),0),north=up.clone().cross(east);origin.add(up.clone().applyQuaternion(q).multiplyScalar(b.radius));q.multiply(new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(east,north,up)));}
 return {origin,q,inv:q.clone().invert()};}
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true,logarithmicDepthBuffer:true});}catch(e){$('error').hidden=false;$('error').textContent='WebGL could not start. Use a browser with hardware acceleration enabled.';throw e;}
renderer.setClearColor(0xffffff,1);
renderer.setPixelRatio(Math.min(devicePixelRatio,2));$('viewport').append(renderer.domElement);
const scene=new T.Scene(),camera=new T.PerspectiveCamera(45,1,.001,1e13);camera.up.set(0,0,1);
const vertex=`varying vec3 point;\n#include <common>\n#include <logdepthbuf_pars_vertex>\nvoid main(){point=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);\n#include <logdepthbuf_vertex>\n}`;
const fragment=`precision highp float;
varying vec3 point;uniform vec3 targetA,targetB,colorA,colorB,base;uniform float radiusA,radiusB,showGrid,visibility;
#include <logdepthbuf_pars_fragment>
bool rayVisible(vec3 n,vec3 ray,vec3 obstacle,float r,float limit){if(dot(n,ray)<0.)return false;float along=dot(obstacle,ray);float d2=dot(cross(obstacle,ray),cross(obstacle,ray));if(along>0.&&d2<r*r){float hit=along-sqrt(max(0.,r*r-d2));if(hit>0.&&hit<limit)return false;}return true;}
float seen(vec3 n,vec3 center,float radius,vec3 block,float br){vec3 d=center-n;float dist=length(d);vec3 w=d/dist;vec3 obstacle=block-n;float a=asin(clamp(radius/dist,0.,1.));if(dot(n,w)<-sin(a))return 0.;if(rayVisible(n,w,obstacle,br,dist-radius))return 1.;vec3 u=normalize(cross(w,abs(w.z)<.9?vec3(0.,0.,1.):vec3(0.,1.,0.)));vec3 v=cross(w,u);for(int i=0;i<48;i++){float f=float(i);float ring=i<24?0.5:0.9999;float theta=6.28318530718*mod(f,24.)/24.;float aa=a*ring;vec3 ray=w*cos(aa)+(u*cos(theta)+v*sin(theta))*sin(aa);float along=dot(d,ray);float hit=along-sqrt(max(0.,radius*radius-dot(cross(d,ray),cross(d,ray))));if(rayVisible(n,ray,obstacle,br,hit))return 1.;}return 0.;}
void main(){
#include <logdepthbuf_fragment>
vec3 n=normalize(point);vec3 c=base;if(visibility>.5){float a=seen(n,targetA,radiusA,targetB,radiusB),b=seen(n,targetB,radiusB,targetA,radiusA);c=clamp(a*colorA+b*colorB,0.,1.);}float lat=asin(n.z),lon=atan(n.y,n.x);if(showGrid>.5){float g=min(abs(sin(lat*12.)),abs(sin(lon*12.)));if(g<.025)c=mix(c,vec3(.8,.88,1.),.45);if(abs(lat)<.009)c=mix(c,vec3(1.),.6);}gl_FragColor=vec4(c,1.);}`;
const geo=new T.SphereGeometry(1,96,64);geo.rotateX(Math.PI/2);
const meshes=[],labels=[],orbitLines=[];
function line(color,opacity=.55){const l=new T.Line(new T.BufferGeometry(),new T.LineBasicMaterial({color,transparent:opacity<1,opacity}));scene.add(l);return l;}
function points(line,ps){line.geometry.dispose();line.geometry=new T.BufferGeometry().setFromPoints(ps);}
for(let i=0;i<3;i++){const m=new T.Mesh(geo,new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms:{targetA:{value:V()},targetB:{value:V()},colorA:{value:new T.Color()},colorB:{value:new T.Color()},base:{value:new T.Color(colors[i])},radiusA:{value:1},radiusB:{value:1},showGrid:{value:1},visibility:{value:1}}}));scene.add(m);meshes.push(m);orbitLines.push(line(colors[i],1));const label=document.createElement('span');label.className='bodyName';label.textContent=bodies[i].id;$('labels').append(label);labels.push(label);}
const spinLines=bodies.map(()=>line(0x64748b));
// Screen-space horizon mask avoids precision loss from a planet-scale ground plane.
const groundScene=new T.Scene(),groundCamera=new T.OrthographicCamera(-1,1,1,-1,0,1);
const skyTarget=new T.WebGLCubeRenderTarget(1024,{generateMipmaps:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
const skyCamera=new T.CubeCamera(.0001,1e14,skyTarget);
const pathCanvas=document.createElement('canvas'),pathContext=pathCanvas.getContext('2d'),pathTexture=new T.CanvasTexture(pathCanvas);
const groundMaterial=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{forward:{value:V()},right:{value:V()},up:{value:V()},halfHeight:{value:1},aspect:{value:1},compression:{value:1},wide:{value:0},sky:{value:skyTarget.texture},paths:{value:pathTexture}},vertexShader:'varying vec2 screen;void main(){screen=position.xy;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`precision highp float;varying vec2 screen;uniform vec3 forward,right,up;uniform float halfHeight,aspect,compression,wide;uniform samplerCube sky;uniform sampler2D paths;void main(){vec2 p=screen*vec2(aspect,1.);float r=length(p);float theta=atan(r*halfHeight)/compression;if(theta>=3.14159265){gl_FragColor=vec4(1.);return;}vec3 side=r>0.000001?(right*p.x+up*p.y)/r:right;vec3 ray=forward*cos(theta)+side*sin(theta);float z=ray.z;float edge=max(fwidth(z),0.000001);vec4 path=texture2D(paths,screen*.5+.5);if(wide<.5&&z>edge&&path.a<.001)discard;vec3 skyColor=wide>.5?textureCube(sky,ray).rgb:vec3(1.);skyColor=mix(skyColor,path.rgb,path.a);vec3 c=z<0.?vec3(.914,.906,.878):skyColor;c=mix(vec3(.68,.67,.63),c,smoothstep(0.,edge,abs(z)));gl_FragColor=vec4(c,1.);}`});
groundScene.add(new T.Mesh(new T.PlaneGeometry(2,2),groundMaterial));
const cardinalLabels=[['N',V(0,1,0)],['E',V(1,0,0)],['S',V(0,-1,0)],['W',V(-1,0,0)]].map(([name,direction])=>{const label=document.createElement('span');label.className='cardinal';label.textContent=name;$('cardinals').append(label);return {label,direction};});
let yaw=-1.1,pitch=.65,distance=4.2e8,pan=V(),fov=45;
let previousFrame='global',groundPose={yaw:Math.PI/2,pitch:10*D,fov:60};
function saveGroundPose(){groundPose={yaw,pitch,fov};}
function changeFrame(){const mode=$('frame').value;if(previousFrame==='surface')saveGroundPose();pan.set(0,0,0);fov=45;$('surfaceFields').hidden=mode!=='surface';distance=mode==='global'?Math.max(...bodies.map(x=>x.orbit))*2.8:bodies.find(x=>x.id===$('target').value).radius*4.5;if(mode==='surface'){({yaw,pitch,fov}=groundPose);}else if(previousFrame==='surface'){yaw=-1.1;pitch=.65;}previousFrame=mode;document.querySelectorAll('[data-frame]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.frame===mode)));dirty=true;}
document.querySelectorAll('[data-frame]').forEach(button=>button.onclick=()=>{if($('frame').value===button.dataset.frame)return;$('frame').value=button.dataset.frame;changeFrame();});$('target').onchange=changeFrame;
for(const id of ['lon','lat'])$(id).onchange=()=>{let n=Number($(id).value);if(!Number.isFinite(n))n=0;$(id).value=Math.max(Number($(id).min),Math.min(Number($(id).max),n));dirty=true;};
// Internal time remains TT; civil calendars convert using the leap-second table.
const epochMilliseconds=Date.UTC(2000,0,1,12);
// IANA leap-seconds.list / IERS C72; NTP epochs, TAI-UTC begins at 10 s.
const leapEpochs=[2272060800,2287785600,2303683200,2335219200,2366755200,2398291200,2429913600,2461449600,2492985600,2524521600,2571782400,2603318400,2634854400,2698012800,2776982400,2840140800,2871676800,2918937600,2950473600,2982009600,3029443200,3076704000,3124137600,3345062400,3439756800,3550089600,3644697600,3692217600].map(n=>(n-2208988800)*1000);
function utcToTT(ms){let i=leapEpochs.length-1;while(i>=0&&ms<leapEpochs[i])i--;if(i<0)throw Error('Use TT for dates before 1972.');return ms+Math.round((42.184+i)*1000);}
function ttToUTC(ms){for(let i=leapEpochs.length-1;i>=0;i--){const utc=ms-Math.round((42.184+i)*1000);if(utc>=leapEpochs[i]){if(i<leapEpochs.length-1&&utc>=leapEpochs[i+1])throw Error('This instant is a leap second. Select TT to display it.');return utc;}}throw Error('Use TT for dates before 1972.');}
function calendarMilliseconds(){const tt=epochMilliseconds+Math.round(time*1000),zone=$('timeZone').value;if(zone==='tt')return tt;const utc=ttToUTC(tt);return utc+Number(zone)*3600000;}
try{let zone=localStorage.getItem('solar-time-zone');zone=zone==='beijing'?'8':zone==='utc'?'0':zone;if([...$('timeZone').options].some(o=>o.value===zone))$('timeZone').value=zone;localStorage.setItem('solar-time-zone',$('timeZone').value);}catch(e){}
$('timeZone').onchange=()=>{try{localStorage.setItem('solar-time-zone',$('timeZone').value);}catch(e){}$('timeError').textContent='';syncTime(true);};

document.querySelectorAll('[data-now]').forEach(button=>button.onclick=()=>{setTime((utcToTT(Date.now())-epochMilliseconds)/1000);syncTime(true);});
function setTime(n){if(Number.isFinite(n)){time=Math.max(-1e12,Math.min(1e12,n));$('timeError').textContent='';dirty=true;}}
$('time').onchange=()=>{if($('time').value===''||!Number.isFinite($('time').valueAsNumber)){$('timeError').textContent='Enter a finite number of seconds.';return;}setTime($('time').valueAsNumber);syncTime(true);};$('scrub').oninput=()=>setTime(Number($('scrub').value));
$('timeFormat').onchange=()=>{$('secondsFields').hidden=$('timeFormat').value!=='seconds';$('calendarFields').hidden=$('timeFormat').value!=='calendar';$('timeError').textContent='';syncTime(true);};
function calendarChanged(){
 const date=$('calendarDate').value,clock=$('calendarClock').value;
 const match=/^(\d{4})-(\d{2})-(\d{2})$/.exec(date),parts=/^(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/.exec(clock);
 if(!match||!parts||Number(match[1])<1){$('timeError').textContent='Enter a valid date and time (years 0001–9999).';return;}
 const d=new Date(0);d.setUTCFullYear(Number(match[1]),Number(match[2])-1,Number(match[3]));d.setUTCHours(Number(parts[1]),Number(parts[2]),Number(parts[3]||0),Number((parts[4]||'').padEnd(3,'0')));
 if(d.toISOString().slice(0,10)!==date||Number(parts[1])>23||Number(parts[2])>59||Number(parts[3]||0)>59){$('timeError').textContent='Enter a valid date and time.';return;}
 try{
  const zone=$('timeZone').value;let ms=d.getTime();
  if(zone!=='tt')ms-=Number(zone)*3600000;
  setTime(((zone==='tt'?ms:utcToTT(ms))-epochMilliseconds)/1000);syncTime(true);
 }catch(e){$('timeError').textContent=e.message;}
}
$('calendarDate').onchange=calendarChanged;$('calendarClock').onchange=calendarChanged;
$('lighting').onchange=()=>dirty=true;
const canvas=renderer.domElement;let drag=null;canvas.oncontextmenu=e=>e.preventDefault();canvas.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,button:e.button};canvas.setPointerCapture(e.pointerId);};canvas.onpointerup=canvas.onpointercancel=()=>drag=null;
canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
 if($('frame').value==='surface'){if(drag.button!==0)return;const gain=fov*D/canvas.clientHeight;yaw=(yaw+dx*gain)%(2*Math.PI);pitch=Math.max(-89.9*D,Math.min(89.9*D,pitch+dy*gain));saveGroundPose();}
 else if(drag.button===2){const right=V(1,0,0).applyQuaternion(camera.quaternion),up=V(0,1,0).applyQuaternion(camera.quaternion);pan.addScaledVector(right,-dx*distance/canvas.clientHeight).addScaledVector(up,dy*distance/canvas.clientHeight);}else{yaw-=dx*.005;pitch=Math.max(-1.55,Math.min(1.55,pitch+dy*.005));}dirty=true;};
canvas.addEventListener('wheel',e=>{e.preventDefault();if($('frame').value==='surface')fov=Math.max(1,Math.min(300,fov*Math.exp(e.deltaY*.001)));else{const min=$('frame').value==='global'?1:bodies.find(x=>x.id===$('target').value).radius*1.01;distance=Math.max(min,Math.min(1e13,distance*Math.exp(e.deltaY*.001)));}dirty=true;},{passive:false});
function syncTime(force=false){
 if(document.activeElement!==$('time')||force)$('time').value=time;
 let ms;try{ms=calendarMilliseconds();}catch(e){if($('timeFormat').value==='calendar')$('timeError').textContent=e.message;ms=NaN;}
 const date=new Date(ms),year=date.getUTCFullYear();
 if(year>=1&&year<=9999){const iso=date.toISOString();if(force||![ $('calendarDate'),$('calendarClock') ].includes(document.activeElement)){$('calendarDate').value=iso.slice(0,10);$('calendarClock').value=iso.slice(11,23);}}
 else{$('calendarDate').value='';$('calendarClock').value='';if(Number.isFinite(ms)&&$('timeFormat').value==='calendar')$('timeError').textContent='Calendar supports years 0001–9999. Use Seconds for this time.';}
 if(document.activeElement!==$('scrub')||force){if(time<Number($('scrub').min)||time>Number($('scrub').max)||force){$('scrub').min=time-31557600;$('scrub').max=time+31557600;}$('scrub').value=time;}$('rangeLabel').textContent=`J2000 ${time>=0?'+':''}${(time/DAY).toFixed(3)} days`;
}
$('collapse').onclick=()=>{const closed=$('layout').classList.toggle('collapsed');$('collapse').textContent=closed?'‹':'›';$('collapse').setAttribute('aria-expanded',String(!closed));$('collapse').title=closed?'Expand configuration':'Collapse configuration';$('configContent').inert=closed;dirty=true;};

let pathKey='',pathData=[[],[],[]],pathTimes=[],pathRevision=0,spanSeconds=DAY;
const orbitSelection=()=>bodies.map(b=>document.querySelector(`[data-orbit="${b.id}"]`).checked);
$('showOrbits').onclick=e=>{e.preventDefault();e.stopPropagation();flags.orbits=!flags.orbits;$('showOrbits').setAttribute('aria-pressed',String(flags.orbits));$('showOrbits').title=flags.orbits?'Hide orbits':'Show orbits';dirty=true;};
document.querySelectorAll('[data-orbit]').forEach(x=>x.onchange=()=>{dirty=true;});
$('orbitSpan').oninput=()=>{spanSeconds=$('orbitSpan').valueAsNumber*Number($('orbitUnit').value);dirty=true;};
$('orbitUnit').onchange=()=>{if(Number.isFinite(spanSeconds))$('orbitSpan').value=spanSeconds/Number($('orbitUnit').value);dirty=true;};
function updateOrbitPaths(){
 if(!flags.orbits)return;
 const mode=$('frame').value,target=$('target').value,surface=mode==='surface';
 const key=JSON.stringify([time,spanSeconds,bodies,mode,target,$('lon').value,$('lat').value]);if(key===pathKey)return;pathKey=key;pathRevision++;
 pathData=[[],[],[]];pathTimes=[];$('orbitStatus').textContent='';
 try{
  if(!Number.isFinite(spanSeconds)||spanSeconds<=0||time+spanSeconds>1e12||time+spanSeconds===time)throw Error('Enter a positive span with an end time within 10¹² s.');
  const periods=bodies.filter(b=>b.parent).map(b=>Math.abs(b.period));
  if(mode==='body'||surface)periods.push(Math.abs(bodies.find(b=>b.id===target).spin));
  const seeds=Math.max(32,Math.ceil(spanSeconds/Math.min(...periods,Infinity)*64));
  if(seeds>8192)throw Error('Time span is too long for these periods. Shorten it to resolve the paths.');
  let evaluations=0;const rows=[];
  function sample(t){if(++evaluations>32768)throw Error('Sampling limit reached. Shorten the time span.');const ps=positions(t),r=reference(t,ps);return {t,p:bodies.map(b=>ps[b.id].clone().sub(r.origin).applyQuaternion(r.inv))};}
  function refine(a,b,depth){
   const t=(a.t+b.t)/2;if(t===a.t||t===b.t){rows.push(b);return;}
   const mid=sample(t);let split=false;
   for(let i=0;i<3;i++){
    if(mode!=='global'&&bodies[i].id===target)continue;
    const pa=a.p[i],pb=b.p[i],pm=mid.p[i];
    if(surface){const na=pa.clone().normalize(),nb=pb.clone().normalize(),nm=pm.clone().normalize(),chord=na.clone().add(nb).normalize();if(na.dot(nb)<.9994||nm.distanceTo(chord)>.00002)split=true;}
    else if(pm.distanceTo(pa.clone().lerp(pb,.5))>Math.max(.000001,Math.max(pa.length(),pb.length(),pm.length())*.00002))split=true;
   }
   if(split){if(depth>=16)throw Error('Path changes too sharply. Shorten the time span.');refine(a,mid,depth+1);refine(mid,b,depth+1);}else rows.push(b);
  }
  let a=sample(time);rows.push(a);for(let j=1;j<=seeds;j++){const b=sample(time+spanSeconds*j/seeds);refine(a,b,0);a=b;}
  pathTimes=rows.map(r=>r.t);
  pathData=bodies.map((b,i)=>{
   if((mode==='global'&&!b.parent)||(mode!=='global'&&b.id===target))return [];
   const path=rows.map(row=>row.p[i]);const epsilon=Math.max(.000001,path[0].length()*1e-12);
   return path.some(p=>p.distanceTo(path[0])>epsilon)?path:[];
  });
 }catch(e){pathData=[[],[],[]];pathTimes=[];$('orbitStatus').textContent=e.message;}
 pathData.forEach((path,i)=>points(orbitLines[i],path));
}
// Draw angular paths at final display resolution, not through the cubemap.
function drawGroundPaths(w,h){
 const ratio=renderer.getPixelRatio();pathCanvas.width=Math.round(w*ratio);pathCanvas.height=Math.round(h*ratio);pathContext.setTransform(ratio,0,0,ratio,0,0);
 if(flags.orbits){
  const selected=orbitSelection();
  pathData.forEach((path,i)=>{if(!selected[i]||path.length<2)return;pathContext.strokeStyle='#'+colors[i].toString(16).padStart(6,'0');pathContext.lineWidth=1.6;pathContext.lineCap='round';pathContext.beginPath();
   function segment(a,b,depth=0){
    if(a.z<0&&b.z<0)return;
    if(a.z<0){a=a.clone().lerp(b,-a.z/(b.z-a.z)).normalize();}else if(b.z<0){b=b.clone().lerp(a,-b.z/(a.z-b.z)).normalize();}
    const pa=projectGround(a),pb=projectGround(b),mid=a.clone().add(b).normalize(),pm=projectGround(mid);
    const valid=p=>p.z>=-1&&p.z<=1&&Number.isFinite(p.x)&&Number.isFinite(p.y);
    const all=valid(pa)&&valid(pb)&&valid(pm),jump=Math.hypot((pa.x-pb.x)*w,(pa.y-pb.y)*h);
    const error=Math.hypot((pm.x-(pa.x+pb.x)/2)*w,(pm.y-(pa.y+pb.y)/2)*h);
    if((!all||jump>Math.max(w,h)||error>1)&&depth<10){if(!all&&!valid(pa)&&!valid(pb)&&!valid(pm))return;segment(a,mid,depth+1);segment(mid,b,depth+1);return;}
    if(!all||jump>Math.max(w,h))return;
    pathContext.moveTo((pa.x+1)*w/2,(1-pa.y)*h/2);pathContext.lineTo((pb.x+1)*w/2,(1-pb.y)*h/2);
   }
   for(let j=1;j<path.length;j++)segment(path[j-1].clone().normalize(),path[j].clone().normalize());pathContext.stroke();
  });
 }
 pathTexture.needsUpdate=true;
}
function projectGround(position){
 if(fov<=110)return position.clone().multiplyScalar(1e6/Math.max(position.length(),1e-9)).project(camera);
 const v=position.clone().normalize().applyQuaternion(camera.quaternion.clone().invert());
 const theta=Math.acos(T.MathUtils.clamp(-v.z,-1,1)),compression=110/fov;
 if(theta*compression>=Math.PI/2)return V(2,2,2);
 const length=Math.hypot(v.x,v.y),r=Math.tan(theta*compression)/Math.tan(fov*D/2*compression);
 return length<1e-10?(v.z<0?V():V(2,2,2)):V(v.x/length*r/camera.aspect,v.y/length*r,0);
}
function draw(){requestAnimationFrame(draw);if(!dirty)return;dirty=false;
 const w=$('viewport').clientWidth,h=$('viewport').clientHeight;if(canvas.width!==Math.round(w*renderer.getPixelRatio())||canvas.height!==Math.round(h*renderer.getPixelRatio()))renderer.setSize(w,h,false);
 const ps=positions(time),ref=reference(time,ps),local=p=>p.clone().sub(ref.origin).applyQuaternion(ref.inv),surface=$('frame').value==='surface';
 $('groundOverlay').hidden=!surface;
 camera.aspect=w/h;camera.fov=surface?Math.min(fov,110):fov;camera.near=surface?.0001:Math.max(.001,distance*1e-7);camera.far=1e14;camera.updateProjectionMatrix();
 const direction=V(Math.cos(pitch)*Math.cos(yaw),Math.cos(pitch)*Math.sin(yaw),Math.sin(pitch));if(surface){camera.position.set(0,0,0);camera.lookAt(direction);}else{camera.position.copy(direction.multiplyScalar(distance).add(pan));camera.lookAt(pan);}camera.updateMatrixWorld();
 for(let i=0;i<3;i++){const b=bodies[i],q=spinQ(b,time),m=meshes[i];m.position.copy(local(ps[b.id]));m.quaternion.copy(ref.inv).multiply(q);m.scale.setScalar(b.radius);m.visible=!(surface&&b.id===$('target').value);const u=m.material.uniforms,others=bodies.map((x,j)=>({x,j})).filter(o=>o.j!==i);for(let j=0;j<2;j++){const {x,j:idx}=others[j],key=j?'B':'A';u['target'+key].value.copy(ps[x.id]).sub(ps[b.id]).applyQuaternion(q.clone().invert()).divideScalar(b.radius);u['radius'+key].value=x.radius/b.radius;u['color'+key].value.setHex(visibleRegions[x.id]?colors[idx]:0);}u.showGrid.value=flags.grid?1:0;u.visibility.value=$('lighting').value==='visibility'?1:0;
 const projected=surface?projectGround(m.position):m.position.clone().project(camera),label=labels[i];label.hidden=!m.visible||(surface&&m.position.z < 0)||projected.z>1||projected.z< -1||Math.abs(projected.x)>1||Math.abs(projected.y)>1;if(!label.hidden){label.style.left=`${(projected.x+1)*w/2+8}px`;label.style.top=`${(1-projected.y)*h/2}px`;}

 const sl=spinLines[i];sl.visible=flags.spinAxes&&m.visible;if(sl.visible){const axis=Z.clone().applyQuaternion(m.quaternion).multiplyScalar(b.radius*1.5);points(sl,[m.position.clone().sub(axis),m.position.clone().add(axis)]);}
 }
 updateOrbitPaths();
 orbitLines.forEach((l,i)=>l.visible=!surface&&flags.orbits&&orbitSelection()[i]&&pathData[i].length>1);
 if(surface)drawGroundPaths(w,h);
 syncTime();if(surface&&fov>110){skyCamera.update(renderer,scene);}else renderer.render(scene,camera);
 if(surface){
  const heading=((90-yaw/D)%360+360)%360;
  const lat=Number($('lat').value),lon=Number($('lon').value);
  $('longitudeDirection').textContent=lon<0?'W':lon>0?'E':'E / W';
  $('latitudeDirection').textContent=lat<0?'S':lat>0?'N':'Equator';
  $('azimuthValue').textContent=heading.toFixed(1)+'°';$('elevationValue').textContent=(pitch/D).toFixed(1)+'°';$('fovValue').textContent=fov.toFixed(1)+'°';
  $('compassNeedle').style.transform=`rotate(${heading}deg)`;
  const u=groundMaterial.uniforms;camera.getWorldDirection(u.forward.value);u.right.value.copy(X).applyQuaternion(camera.quaternion);u.up.value.copy(Y).applyQuaternion(camera.quaternion);u.compression.value=Math.min(1,110/fov);u.halfHeight.value=Math.tan(fov*D/2*u.compression.value);u.aspect.value=camera.aspect;u.wide.value=fov>110?1:0;
  renderer.autoClear=fov>110;renderer.render(groundScene,groundCamera);renderer.autoClear=true;
  cardinalLabels.forEach(({label,direction})=>{const p=projectGround(direction);label.hidden=p.z< -1||p.z>1||Math.abs(p.x)>.96||Math.abs(p.y)>.96;if(!label.hidden){label.style.left=`${(p.x+1)*w/2}px`;label.style.top=`${(1-p.y)*h/2}px`;}});
 }

}
new ResizeObserver(()=>dirty=true).observe($('viewport'));requestAnimationFrame(draw);
window.solarSystem={get view(){return {yaw,pitch,fov,position:camera.position.toArray(),up:V(0,1,0).applyQuaternion(camera.quaternion).toArray()}},positions,spinQ,reference,validate,get bodies(){return structuredClone(bodies)},get time(){return time},setTime,renderer};
