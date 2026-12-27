import * as THREE from 'three';
import {box,cyl,sph,makeChibi,animateChibi,setPose} from './models.js';
import {beds,studentSpot} from './school-shift.js';

export function schoolRoom(canvas) {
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
  // Window mullions, bulletin board and the classroom clock.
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
  for(const [x,z] of beds){
    block(2.55,.44,1.58,wood,x,.31,z);
    block(2.65,.24,1.63,'#fffdf9',x,.62,z);
    block(.56,.19,1.16,'#c7e4e4',x-.93,.81,z);
    block(1.31,.12,1.64,'#90c7ca',x+.63,.76,z);
    block(1.3,.02,.1,paint,x+.63,.83,z+.56);
  }
  block(2.82,.07,.06,pine,-3.94,2.1,-.91);
  for(let i=0;i<5;i++) block(.18,1.94,.15,i%2?'#94cbb9':'#c6e9d7',-5.2+i*.15,1.15,-.91-i%2*.06);
  block(3.14,.91,1.25,wood,2.64,.55,-2.7);
  block(3.28,.11,1.36,'#ffe0aa',2.64,1.05,-2.7);
  block(1.14,.76,.11,'#374d54',2.9,1.63,-2.92);
  block(1.02,.64,.1,'#9acfd4',2.9,1.63,-2.89);
  block(.97,.05,.32,'#526069',2.9,1.14,-2.27);
  block(.56,.09,.77,'white',1.67,1.14,-2.62);
  block(.64,.21,.45,pine,3.84,1.24,-2.56);
  block(1.3,1.5,1,paint,4.7,.82,.15);
  for(const [w,h] of [[.65,.17],[.17,.65]])block(w,h,.06,'#e56d61',4.7,.91,.67);
  for(const x of [-.54,4.82]){
    cyl(.33,.22,.6,'#df8750',x,.38,-3.66,scene);
    for(let i=-1;i<=1;i++){
      const leaf=sph(.24,'#55a366',x+i*.21,1.08,-3.66,scene);
      leaf.scale.y=2.1;
      leaf.rotation.z=-i*.56;
    }
  }
  for(const x of [-3.65,-1.25,1.25,3.65]){
    block(1.43,.21,1.03,'#82b9ac',x,.43,3.18);
    block(1.43,.7,.16,pine,x,.77,3.68);
    for(const dx of [-.56,.56]) block(.11,.4,.7,wood,x+dx,.22,3.15);
  }
  function character(top,hair,scale){
    const ch=makeChibi({top,hair,scale,pants:'#385275',shoes:'#fffdfa'});
    scene.add(ch.g);
    return ch;
  }
  const teacher=character('#fefcf3','#533732',1);
  sph(.18,'#533732',0,.15,-.24,teacher.head);
  box(.13,.19,.04,pine,.12,.76,.18,teacher.body);
  cyl(.19,0,.34,'#ffc900',0,1.91,0,teacher.g,5);
  const pupils=['#f7bb30','#ed8574','#699ee7','#9177ce','#87b942','#e8a88d','#409f91','#fb9862','#9878df','#ed7998']
    .map((color,i)=>character(color,i%2?'#362c2d':'#654230',.77));
  const hat=cyl(.31,.33,.13,'#f4bf36',0,.2,0,pupils[0].head);
  hat.scale.z=.97;
  box(.4,.04,.2,'#f7c640',0,.145,.29,pupils[0].head);
  return function draw(s,dt,t,labels,talking){
    const zoom=talking?1.52:1;
    if(camera.zoom!==zoom) {
      camera.zoom=zoom;
      camera.updateProjectionMatrix();
    }
    const [x,z]=s?.teacher||[.15,.55];
    teacher.g.position.set(talking ? .95:x,.07,talking ? .75:z);
    teacher.g.rotation.y=s?.active?.p?.bed>=0 ? -1.45 : .25;
    animateChibi(teacher,dt,s?.active?.elapsed<s?.active?.travel,t);
    pupils.forEach(ch=>ch.g.visible=false);
    if(talking){
      const pupil=pupils[s.students[0].look];
      pupil.g.visible=true;
      setPose(pupil,'stand');
      pupil.g.position.set(-.75,.07,.9);
      pupil.g.rotation.y=1.06;
      teacher.g.rotation.y=-1.03;
      animateChibi(pupil,dt,false,t);
    }
    if(!talking) for(const p of s?.students||[{id:0,slot:1,bed:-1},{id:2,slot:2,bed:-1}]){
      if(p.slot<0)continue;
      const ch=pupils[p.look??p.id];
      const [px,pz]=studentSpot(p);
      const lying=p.bed>=0;
      ch.g.visible=true;
      setPose(ch,lying?'lie':'sit');
      ch.g.position.set(px+(lying ? .58 : 0),lying ? .85 : .24,pz);
      ch.g.rotation.y=lying?Math.PI/2:0;
      animateChibi(ch,dt,false,t);
      const label=labels?.[p.id];
      if(label&&unit){
        const pos=new THREE.Vector3(px,lying ? 1.45 : 1.96,pz).project(camera);
        label.style.left=(pos.x+1)*50+'%';
        label.style.top=(1-pos.y)*50+'%';
      }
    }
    renderer.render(scene,camera);
  };
}
