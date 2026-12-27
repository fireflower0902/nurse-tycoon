import * as THREE from 'three';
import { makeNurse, makePatientModel, animateChibi, box, cyl, sph } from './models.js';

// The plaza and touch targets share the same orthographic frame.
export const plazaScale=(w,h)=>Math.min(w/12.5,h/15.5);
export const plazaOffset=2.25;

export function plaza(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias:true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-6,6,6,-6,.1,80);
  camera.position.set(0,15,20);
  camera.lookAt(0,0,0);
  const sun = new THREE.DirectionalLight(0xfff0cd,2);
  sun.position.set(-6,9,4);
  const daylight=new THREE.HemisphereLight(0xffffff,0xb3dbef,2);
  scene.add(sun,daylight);
  new ResizeObserver(() => {
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (!w || !h) return;
    const unit=plazaScale(w,h);
    camera.left=-(camera.right=w/unit/2);
    camera.top=h/unit/2+plazaOffset;
    camera.bottom=plazaOffset-h/unit/2;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
  }).observe(canvas);
  const block=(w,h,d,tint,x,y,z)=>box(w,h,d,tint,x,y,z,scene);
  block(50,.2,50,'#bcded4',0,-.4,0);
  function board(label,color,x,y,z,width) {
    const sign=document.createElement('canvas');
    sign.width=384;
    sign.height=96;
    const ctx=sign.getContext('2d');
    ctx.fillStyle=color;
    ctx.fillRect(0,0,384,96);
    ctx.fillStyle='#fff';
    ctx.font='bold 54px sans-serif';
    ctx.textAlign='center';
    ctx.fillText(label,192,68);
    const map=new THREE.CanvasTexture(sign);
    map.colorSpace=THREE.SRGBColorSpace;
    const plaque=new THREE.Sprite(new THREE.SpriteMaterial({map}));
    plaque.scale.set(width,width/4,1);
    plaque.position.set(x,y,z);
    scene.add(plaque);
  }
  block(32,.28,25,'#bbbfc2',0,-.15,-1);
  // Hanul Station: brick wings, arched booking hall and copper dome.
  const cream='#ffe5bd', brick='#a85240', copper='#306565';
  block(24,3,3,brick,0,1.5,-10);
  for(const y of [.25,2.55,3]) block(24,.16,3.16,cream,0,y,-10);
  for(let x=-9;x<=9;x+=1.5) {
    if(Math.abs(x)<1.8) continue;
    block(1.12,1.95,.12,cream,x,1.35,-8.44);
    block(.91,1.76,.14,'#24435b',x,1.35,-8.35);
    block(.08,1.8,.16,cream,x,1.35,-8.29);
    block(.92,.07,.16,cream,x,1.65,-8.29);
  }
  block(4,3.8,3,brick,0,1.9,-9.4);
  block(4.3,.2,3.3,cream,0,3.8,-9.4);
  for(const x of [-1.77,1.77]) block(.26,3.6,.3,cream,x,1.85,-7.8);
  block(2.65,1.85,.12,'#1b3543',0,.93,-7.82);
  for(const x of [-.65,0,.65]) block(.07,1.85,.18,'#f9d59c',x,.93,-7.72);
  function disc(radius,color,x,y,z) {
    const part=cyl(radius,radius,.1,color,x,y,z,scene,32);
    part.rotation.x=Math.PI/2;
  }
  disc(1.35,cream,0,1.85,-7.84);
  disc(1.18,'#26485b',0,1.85,-7.77);
  board('한 울 역', '#183948',0,1.87,-7.35,2.7);
  disc(.56,copper,0,3.23,-7.66);
  disc(.46,'#fff5db',0,3.23,-7.57);
  block(.07,.4,.04,'#293f43',0,3.39,-7.48);
  block(.34,.07,.04,'#293f43',-.14,3.23,-7.48);
  sph(1.74,copper,0,3.86,-9.5,scene).scale.y=.76;
  cyl(.12,.24,.58,cream,0,5.28,-9.5,scene);
  for(const x of [-4.8,4.8]){
    block(2.35,.14,1.3,copper,x,3.18,-9);
    cyl(.48,.7,.58,copper,x,3.47,-9,scene);
  }
  for(const z of [-5.3,6.5]) block(30,.02,.15,'#efc169',0,.01,z);
  for(let i=-7;i<=7;i++) block(.56,.02,2.2,'#f2f4ea',i,.01,9);

  for(let k=-5;k<=5;k++){
    block(12,.01,.018,'#a0aeb6',0,0,k);
    block(.018,.01,12,'#a0aeb6',k,0,0);
  }
  for(const x of [-5.5,5.5]) for(const z of [-5,1,5]){
    cyl(.09,.15,1.2,'#896149',x,.6,z,scene);
    sph(.66,'#50a479',x,1.6,z,scene).scale.y=1.4;
  }
  const colors=['#187d88','#2766aa','#149378'];
  const laneX=i=>(i-1)*3.5;
  colors.forEach((color,i)=>{
    const x=laneX(i);
    for(const side of [-1,1]){
      for(const z of [-3.7,-1.6]) block(.065,2.5,.065,'#faffff',x+side*1.52,1.25,z);
      const roof=block(3.24,.12,1.36,color,x,2.76,-2.65+side*.6);
      roof.rotation.x=side*.42;
    }
    block(3.25,.3,.08,color,x,2.37,-1.4);
    board(['접수','검사 지원','귀가 안내'][i],color,x,3.32,-2.45,3);
    block(2.8,1,.12,'#eaf8fb',x,.52,-3.75);
    block(2.68,.7,.82,'#eaf8fb',x,.35,-.58);
    block(2.74,.11,.9,color,x,.74,-.58);
    block(.56,.09,.36,'#ffffff',x+.72,.84,-.57);
    for(let j=0;j<5;j++){
      cyl(.27,.27,.016,'#faf8db',x,.02,.42+j,scene,24);
      cyl(.2,.2,.02,color,x,.03,.42+j,scene,24);
    }
    for(const z of [1,3,5]){
      cyl(.045,.21,.55,'#ed7842',x-1.32,.28,z,scene);
      cyl(.109,.14,.12,'#fff',x-1.32,.31,z,scene);
    }
  });
  block(2.4,.22,.7,'#b38452',3.4,.45,5.4);
  for(const x of [2.5,4.3]) block(.14,.5,.58,'#48575b',x,.22,5.4);
  function person(model) {
    box(.38,.17,.11,'#ffffff',0,-.105,.235,model.head);
    scene.add(model.g);
    return model;
  }
  const commuters=Array.from({length:18},(_,i)=>{
    const ch=person(makePatientModel(['worker','normal','grandpa','normal'][i%4],i/19));
    ch.g.scale.multiplyScalar(.82);
    if(i%3===0){
      box(.42,.55,.32,i%2?'#e2a138':'#475977',.37,.32,-.35,ch.g);
      box(.04,.32,.04,'#343c41',.37,.71,-.35,ch.g);
    }
    return ch;
  });
  const nurses=['#ffd265','#79bbff'].map((c,i)=>{
    const ch=person(makeNurse({top:'#c6eaff',pants:'#aad8e9',style:'short'}));
    box(.56,.09,.18,c,0,.15,.18,ch.head);
    const arrow=cyl(.2,0,.34,c,0,1.91,0,ch.g,5);
    arrow.material=new THREE.MeshBasicMaterial({color:c,depthTest:false});
    arrow.renderOrder=5;
    ch.g.position.set(laneX(i),0,-1.6);
    return ch;
  });
  const visitors=Array.from({length:16},(_,i)=>person(makePatientModel(i%4?'normal':'grandma',i/17)));
  const drops=new THREE.BufferGeometry();
  const points=Array.from({length:450},()=>Math.random()*16-8);
  drops.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  const rain=new THREE.Points(drops,new THREE.PointsMaterial({color:0xffffff,size:.055}));
  scene.add(rain);
  const lights=new THREE.HemisphereLight(0xb8c8ff,0x325587,1);
  scene.add(lights);
  return function draw(lanes,workers,weather,t,dt,crowded) {
    const night=weather==='late';
    lights.visible=night;
    rain.visible=weather==='rain';
    rain.position.y=4-(t*5)%4;
    daylight.intensity=night?0.45:2;
    sun.color.set(night?'#7795dc':'#fff0cd');
    commuters.forEach((ch,i)=>{
      ch.g.visible=i<10 || crowded;
      if(!ch.g.visible) return;
      const stream=i%4;
      const direction=stream%2===0?1:-1;
      const distance=(t*(1.1+.12*(i%3))+i*5.7)%18;
      ch.g.position.set(direction*(distance-9),0,[-6.96,-5.85,6.94,8.1][stream]);
      ch.g.rotation.y=direction*1.42;
      animateChibi(ch,dt,true,t);
    });
    nurses.forEach((ch,i)=>{
      const lane=workers[i];
      const pos=ch.g.position;
      const x=lane<0?3.4:laneX(lane), z=lane<0?4.9:-1.65;
      const moving=Math.hypot(pos.x-x,pos.z-z)>.08;
      pos.x+=(x-pos.x)*Math.min(1,dt*7);
      pos.z+=(z-pos.z)*Math.min(1,dt*7);
      animateChibi(ch,dt,moving,t);
    });
    let n=0;
    lanes.forEach((count,i)=>{
      for(let j=0;j<Math.min(count,5);j++){
        const ch=visitors[n++];
        ch.g.visible=true;
        ch.g.rotation.y=Math.PI-.35;
        ch.g.position.set(laneX(i),0,.42+j);
        animateChibi(ch,dt,false,t);
      }
    });
    for(;n<visitors.length;n++)visitors[n].g.visible=false;
    renderer.render(scene,camera);
  };
}
