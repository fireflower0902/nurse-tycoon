import * as THREE from 'three';
import {box,cyl,sph,makeNurse,makePatientModel,glasses,makeChibi,animateChibi,setPose} from './models.js';


export function careRoom(canvas) {
  const scene=new THREE.Scene();
  const camera=new THREE.OrthographicCamera(-6,6,6,-6,.1,70);
  camera.position.set(0,18,16);
  camera.lookAt(0,0,0);
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  const light=new THREE.DirectionalLight(0xfff2cf,2.2);
  light.position.set(-4,12,5);
  light.castShadow=true;
  light.shadow.mapSize.set(1024,1024);
  Object.assign(light.shadow.camera,{left:-8,right:8,top:8,bottom:-8});
  light.shadow.normalBias=.025;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  scene.add(light,new THREE.HemisphereLight(0xfffdfa,0xb7d0cd,1.95));
  let unit;
  new ResizeObserver(()=>{
    const {clientWidth:w,clientHeight:h}=canvas;
    if(!w||!h) return;
    unit=Math.min(w/11.8,h/10.4);
    camera.left=-(camera.right=w/unit/2);
    camera.top=h/unit/2+.7;
    camera.bottom=.7-h/unit/2;
    camera.updateProjectionMatrix();
    renderer.setSize(w,h,false);
  }).observe(canvas);
  const block=(w,h,d,c,x,y,z)=>box(w,h,d,c,x,y,z,scene);
  const wood='#c68e55', pine='#317975', paint='#fffbdf';
  block(50,.1,50,'#b5d9cd',0,-.65,0);
  block(11.4,.44,9.9,'#976b47',0,-.27,0);
  for(let j=0;j<15;j++) block(11,.12,.632,j%2?'#f4d6a2':'#ecc995',0,0,(j-7)*.64);
  block(11.45,3.45,.22,paint,0,1.7,-4.79);
  block(11.46,.86,.24,'#86bcab',0,.46,-4.75);
  for(const side of [-1,1]){
    block(.22,1.1,9.65,paint,5.6*side,.55,0);
    block(.24,.1,9.65,wood,5.6*side,1.14,0);
  }
  // Window mullions, bulletin board and the ward clock.
  for(const x of [-3.8,-1.3]){
    block(2.36,1.92,.15,'#9edbec',x,2.12,-4.62);
    for(const dx of [-1.18,0,1.18])block(.08,2,.19,'white',x+dx,2.12,-4.53);
    for(const y of [1.16,2.42,3.08])block(2.48,.07,.19,'white',x,y,-4.49);
    block(2.55,.12,.47,wood,x,1.1,-4.41);
  }
  block(2.9,1.85,.2,wood,1.68,2.13,-4.56);
  block(2.74,1.7,.22,pine,1.68,2.13,-4.53);
  for(let j=0;j<3;j++){
    const x=.92+j*.75;
    block(.6,.86,.05,['#ffe595','#ffb9a2',paint][j],x,2.1,-4.37).rotation.z=j*.13-.1;
    sph(.055,'#da5140',x,2.46,-4.31,scene);
  }
  for(const [r,c,z] of [[.63,pine,-4.5],[.53,paint,-4.38]]) cyl(r,r,.12,c,4.24,2.24,z,scene,36).rotation.x=Math.PI/2;
  block(.05,.39,.04,pine,4.24,2.42,-4.29);
  block(.34,.06,.04,pine,4.1,2.24,-4.29);
  const xs=[-3.55,0,3.55];
  const patients=[makePatientModel('grandma'),makePatientModel('grandpa'),
    makeChibi({hair:'#746465',top:'#609ea6',pants:'#466283',scale:.96}),
    makeChibi({hair:'#a79c99',top:'#52748d',pants:'#303957',scale:1})];
  glasses(patients[2].head); glasses(patients[3].head);
  patients.forEach((p,i)=>{
    scene.add(p.g);
    p.g.position.set(xs[i===3?1:i],.65,-1.5);
    setPose(p,'sit');
  });
  const flowers=[];
  const blossoms=['#effbff','#ffacbc','#afd960','#ff9f53'].map(color=>new THREE.MeshStandardMaterial({color}));
  xs.forEach((x,i)=>{
    const tint=['#ceabca','#9cbfd6','#83c4b6'][i];
    block(2.05,.46,3.28,wood,x,.4,-1.6);
    block(2.08,.26,3.3,'white',x,.74,-1.6);
    block(2.16,1.28,.16,tint,x,.86,-3.2);
    block(1.56,.24,.86,paint,x,1,-2.5);
    block(2.12,.2,1.22,tint,x,.99,-.5);
    block(2.14,.025,.1,paint,x,1.1,-.95);
    for(const dx of [-1,1]){
      block(.08,.47,.1,'white',x+dx,1.08,-1.1);
      block(.09,.09,1.28,'white',x+dx,1.32,-1.64);
    }
    block(.77,1.1,.88,paint,x+1.47,.61,-2.7);
    block(.8,.1,.91,wood,x+1.47,1.2,-2.7);
    cyl(.19,.14,.35,pine,x+1.47,1.4,-2.7,scene);
    for(let j=-1;j<=1;j++)flowers.push(sph(.14,'#ffa590',x+1.47+j*.13,1.72-Math.abs(j)*.1,-2.7,scene));
  });
  // Nurses' station, phone and chart rack
  block(4.6,1.15,1.25,pine,0,.64,3.62);
  block(4.8,.13,1.45,wood,0,1.26,3.62);
  for(const [w,h] of [[.71,.2],[.2,.71]])block(w,h,.05,paint,0,.67,4.27);
  block(1.26,.8,.13,'#375161',-.8,1.8,3.7);
  block(.87,.08,.4,paint,-.8,1.38,3.23);
  for(let i=0;i<5;i++)block(.17,.57,.59,i%2?'#ffb457':paint,.7+i*.2,1.62,3.5);
  for(const x of [-4,4]){
    block(1.5,.48,1.1,'#668e9e',x,.38,3.36);
    block(1.5,.84,.16,'#779fae',x,.87,3.85);
    block(1.17,.16,.84,'#e7c897',x,.7,3.36);
  }
  const staff=[makeNurse({top:'#fff9eb',hair:'#482d25'}),makeNurse({top:'#79b2e8',hair:'#62443e'})];
  staff.forEach((p,i)=>{
    scene.add(p.g);
    cyl(.25,0,.43,i?'#2480ff':'#ffc400',0,2,0,p.g,6);
    p.g.position.set(i?2:-2,.07,1.88);
  });
  let season=-1;
  return (s,d,dt,time,talk)=>{
    if(season!==d.month){
      season=d.month;
      const material=blossoms[Math.floor(d.month%12/3)];
      flowers.forEach(f=>f.material=material);
      light.color.set(season<3||season===12?'#e6f2ff':'#ffefcf');
    }
    patients.forEach((p,i)=>{
      p.g.visible=i===3?d.number===30:i!==1||d.number!==30;
      animateChibi(p,dt,false,time);
    });
    staff.forEach((p,i)=>{
      const job=s?.workers[i];
      const dest=talk&&!i?d.person:job?.i;
      const x=dest==null?(i?2:-2):xs[dest]+(i ? .52 : -.52);
      const z=dest==null?1.93:.83;
      const pos=p.g.position,dx=x-pos.x,dz=z-pos.z;
      const distance=Math.hypot(dx,dz);
      const k=Math.min(1,dt*8/(distance||1));
      pos.x+=dx*k;pos.z+=dz*k;
      p.g.rotation.y=distance>.1?Math.atan2(dx,dz):dest==null?0:Math.PI;
      animateChibi(p,dt,distance>.1,time);
    });
    const target=talk?xs[d.person]:0;
    camera.position.x+=(target-camera.position.x)*Math.min(1,dt*6);
    camera.zoom+=((talk?1.85:1)-camera.zoom)*Math.min(1,dt*6);
    camera.updateProjectionMatrix();
    const tags=document.getElementById('labels').children;
    for(let i=0;i<tags.length;i++){
      const pos=new THREE.Vector3(xs[i],3.07,-2.07).project(camera);
      tags[i].style.left=(pos.x+1)*50+'%';
      tags[i].style.top=(1-pos.y)*50+'%';
    }
    renderer.render(scene,camera);
  };
}
