import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160/build/three.module.js';

const canvas=document.getElementById('game');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x91d5ed);scene.fog=new THREE.Fog(0x91d5ed,38,78);
const camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,150);
camera.position.set(13,9,18);

const hemi=new THREE.HemisphereLight(0xcceeff,0x557c55,2.2);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff1c4,2.8);sun.position.set(-25,35,10);sun.castShadow=true;
sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-28;sun.shadow.camera.right=28;sun.shadow.camera.top=28;sun.shadow.camera.bottom=-28;scene.add(sun);

const mats={
 grass:new THREE.MeshStandardMaterial({color:0x67a64d,roughness:.9}),
 dirt:new THREE.MeshStandardMaterial({color:0x7d5638,roughness:1}),
 sand:new THREE.MeshStandardMaterial({color:0xe1c879,roughness:1}),
 stone:new THREE.MeshStandardMaterial({color:0x777f79,roughness:.95}),
 wood:new THREE.MeshStandardMaterial({color:0x725132,roughness:.95}),
 leaves:new THREE.MeshStandardMaterial({color:0x427d3b,roughness:.9}),
 cloud:new THREE.MeshStandardMaterial({color:0xffffff,roughness:.9}),
 water:new THREE.MeshStandardMaterial({color:0x42aaca,transparent:true,opacity:.82,roughness:.25})
};
const boxGeo=new THREE.BoxGeometry(1,1,1);
const blocks=[];
function block(type,x,y,z,scale=1){const m=new THREE.Mesh(boxGeo,mats[type]);m.position.set(x,y,z);m.scale.setScalar(scale);m.castShadow=true;m.receiveShadow=true;m.userData={type,placed:false};scene.add(m);blocks.push(m);return m}

// ocean
const ocean=new THREE.Mesh(new THREE.CylinderGeometry(55,55,.35,64),mats.water);ocean.position.y=-4.1;ocean.receiveShadow=true;scene.add(ocean);

// voxel island, with raised grass and sandy edge
for(let x=-13;x<=13;x++)for(let z=-10;z<=10;z++){
 const d=Math.sqrt((x*.88)**2+(z*.82)**2);
 const noise=Math.sin(x*.67)*Math.sin(z*.53)*.8;
 if(d<10+noise){
  const h=d<8?Math.max(0,Math.round(1.5*Math.sin(x*.18+z*.12)+1.2*Math.cos(z*.25)+1)):0;
  block('sand',x,-3,z);
  for(let y=-2;y<=h;y++) block(y===h?'grass':'dirt',x,y,z);
 }
}
// stepping rocks at shoreline
[[9,-2,3],[11,-2,5],[10,-1,7],[-10,-2,-5],[-12,-2,-7]].forEach(p=>block(p[0]&&'stone',...p));

// pond
for(let x=-2;x<=3;x++)for(let z=-7;z<=-4;z++){
 const y=-1.15;block('water',x,y,z,.96);
}

// trees
function tree(x,z,h=5){
 block('dirt',x,-.1,z);
 for(let y=0;y<h;y++)block('wood',x,y,z);
 for(let yy=h-2;yy<=h+1;yy++){
  const r=yy===h+1?1.5:2.2;
  for(let dx=-2;dx<=2;dx++)for(let dz=-2;dz<=2;dz++)if(Math.abs(dx)+Math.abs(dz)<=r)block('leaves',x+dx,yy,z+dz);
 }
}
tree(-7,3,5);tree(6,4,6);tree(8,-3,4);tree(-3,-2,4);

// rocks, flowers and details
[[10,1,1],[9,1,0],[11,0,1],[-10,0,5],[-11,1,4]].forEach(p=>block('stone',p[0],p[1],p[2]));
const flowerGeo=new THREE.ConeGeometry(.18,.65,5);const flowerM=new THREE.MeshStandardMaterial({color:0xffdf56});
[[-5,2,-1],[5,2,-5],[-8,2,6],[3,2,7],[0,2,4]].forEach(([x,y,z])=>{const f=new THREE.Mesh(flowerGeo,flowerM);f.position.set(x,y+.5,z);f.castShadow=true;scene.add(f)});

// clouds
const clouds=[];
function cloud(x,y,z,s){const g=new THREE.Group();for(let i=0;i<5;i++){const c=new THREE.Mesh(new THREE.BoxGeometry(3+Math.random()*2,1,1.7),mats.cloud);c.position.set(i*2-Math.random(),Math.random()*1.2,Math.random()*1.2);c.castShadow=true;g.add(c)}g.position.set(x,y,z);g.scale.setScalar(s);scene.add(g);clouds.push(g)}
cloud(-18,17,-15,1);cloud(10,19,-24,1.25);cloud(24,15,2,.8);cloud(-30,13,12,.8);

// player marker / low-poly character
const player=new THREE.Group();const shirt=new THREE.Mesh(new THREE.BoxGeometry(.65,.85,.42),new THREE.MeshStandardMaterial({color:0x58a9dd}));shirt.position.y=.65;shirt.castShadow=true;player.add(shirt);
const skin=new THREE.MeshStandardMaterial({color:0xe2ad75});const head=new THREE.Mesh(new THREE.BoxGeometry(.55,.55,.55),skin);head.position.y=1.35;head.castShadow=true;player.add(head);
[-.32,.32].forEach(x=>{const leg=new THREE.Mesh(new THREE.BoxGeometry(.25,.6,.28),new THREE.MeshStandardMaterial({color:0x4b4f58}));leg.position.set(x,.1,0);leg.castShadow=true;player.add(leg)});scene.add(player);player.position.set(1,1.6,10);

const keys={};let vy=0,grounded=true,angle=0,selected='grass';
addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(e.key===' '){e.preventDefault();if(grounded){vy=.26;grounded=false}}});addEventListener('keyup',e=>keys[e.key.toLowerDefault?e.key.toLowerCase():e.key.toLowerCase()]=false);
document.querySelectorAll('.slot').forEach((b,i)=>b.onclick=()=>{document.querySelector('.slot.active')?.classList.remove('active');b.classList.add('active');selected={1:'grass',2:'wood',3:'stone',4:'leaves'}[i+1]});

function toast(t){const el=document.getElementById('toast');el.textContent=t;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),1400)}

const ray=new THREE.Raycaster();
canvas.addEventListener('mousedown',e=>{
 ray.setFromCamera(new THREE.Vector2(0,0),camera);const hits=ray.intersectObjects(blocks,false);if(!hits.length)return;
 if(e.button===0){const h=hits[0];if(h.object.position.y>-2.5&&h.object.userData.type!=='water'){scene.remove(h.object);blocks.splice(blocks.indexOf(h.object),1);toast('Block mined')}}
 else if(e.button===2){const h=hits[0],p=h.object.position.clone().add(h.face.normal.clone());block(selected,p.x,p.y,p.z);toast('Block placed')}
});canvas.addEventListener('contextmenu',e=>e.preventDefault());

let time=0,last=performance.now();
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/16.67,2);last=now;time+=dt*.0011;
 const sin=Math.sin(time*.18),cos=Math.cos(time*.18);
 sun.position.set(-30*cos,28+20*sin,-18+15*cos);const day=THREE.MathUtils.smoothstep(sin,-.25,.25);hemi.intensity=.8+day*1.5;sun.intensity=.2+day*2.8;
 const sky=new THREE.Color();sky.copy(day>.5?new THREE.Color(0x91d5ed):new THREE.Color(0x18264d));sky.lerp(new THREE.Color(0xf0a26d),Math.max(0,1-Math.abs(sin)*3)*.45);scene.background.copy(sky);scene.fog.color.copy(sky);
 sun.color.set(day>.55?0xfff1c4:0xff9d72);
 document.getElementById('sunIcon').textContent=sin>-.15?'☀':'☾';
 const minutes=Math.floor(((time*.18/(Math.PI*2)%1)+1)%1*1440);const hh=String(Math.floor(minutes/60)).padStart(2,'0'),mm=String(minutes%60).padStart(2,'0');document.getElementById('timeText').textContent=`${hh}:${mm}`;

 let mx=(keys.d?1:0)-(keys.a?1:0),mz=(keys.s?1:0)-(keys.w?1:0);if(mx||mz){const l=Math.hypot(mx,mz);mx/=l;mz/=l;angle=Math.atan2(mx,mz);player.rotation.y=angle;player.position.x+=mx*.095*dt;player.position.z+=mz*.095*dt;player.position.x=THREE.MathUtils.clamp(player.position.x,-11,11);player.position.z=THREE.MathUtils.clamp(player.position.z,-8,8)}
 vy-=.018*dt;player.position.y+=vy*dt;if(player.position.y<1.6){player.position.y=1.6;vy=0;grounded=true}

 // orbiting third-person camera
 const target=player.position.clone().add(new THREE.Vector3(0,1.1,0));const desired=target.clone().add(new THREE.Vector3(12,8.5,15));camera.position.lerp(desired,.08);camera.lookAt(target);
 clouds.forEach((c,i)=>{c.position.x+=(.004*(i%2?1:-1))*dt;if(c.position.x>38)c.position.x=-38});
 renderer.render(scene,camera)}
requestAnimationFrame(animate);
addEventListener('resize',()=>{renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()});
