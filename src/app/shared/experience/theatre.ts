import { waltz } from './couple';
import * as T from 'three';

type XYZ = [number, number, number];
// The same particles and light positions are used when seeking or encoding.
function randomSequence() {
  let state = 113;
  return () => (state = Math.imul(1664525, state) + 1013904223 >>> 0) / 4294967296;
}

const tau = Math.PI * 2;
const material = (color: number, shine = 0) => new T.MeshStandardMaterial({
  color, roughness: 0.66 - shine * 0.38, metalness: shine * 0.6, side: T.DoubleSide,
});
const glow = (color: number) => new T.MeshBasicMaterial({color});
function part(parent: T.Object3D, geo: T.BufferGeometry, mat: T.Material, ...pos: XYZ) {
  const mesh = new T.Mesh(geo, mat);
  mesh.position.set(...pos);
  parent.add(mesh);
  return mesh;
}
function oval(root: T.Object3D, mat: T.Material, pos: XYZ, size: XYZ) {
  const m = part(root, new T.SphereGeometry(1, 22, 16), mat, ...pos);
  m.scale.set(...size);
  return m;
}
function link(root: T.Object3D, mat: T.Material, a: XYZ, b: XYZ, r: number, end = r) {
  const delta = new T.Vector3(...b).sub(new T.Vector3(...a));
  const m = part(root, new T.CylinderGeometry(end, r, delta.length(), 14), mat,
    (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
  m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0), delta.normalize());
}
function hoop(root: T.Object3D, radius: number, y: number, mat: T.Material, width = 0.008) {
  part(root, new T.TorusGeometry(radius, width, 8, 80), mat, 0,y,0).rotation.x = Math.PI/2;
}

function celebration(root: T.Group) {
  const icing=material(0xffefdf), gold=material(0xffc66c,0.8);
  for(let i=0;i<3;i++) {
    const radius=0.6-i*0.155, y=i*0.36;
    part(root,new T.CylinderGeometry(radius,radius,0.36,56),icing,0,y+0.18,0);
    hoop(root,radius,y+0.05,gold,0.018);
    for(let j=0;j<20;j++) oval(root,gold,[Math.sin(j*tau/20)*radius,y+0.31,Math.cos(j*tau/20)*radius],[0.018,0.018,0.018]);
  }
  const flames:T.Mesh[]=[];
  for(let j=-1;j<=1;j++) {
    const h=1.55-0.13*Math.abs(j);
    link(root,gold,[j*0.16,1.05,0],[j*0.16,h,0],0.025);
    link(root,material(0x492135),[j*.16,h,0],[j*.16,h+.038,0],.009);
    const flame=oval(root,glow(0xffe4a1),[j*.16,h+.03,0],[1,1,1]);
    flame.geometry.translate(0,1,0);
    flames.push(flame);
  }
  return (t:number)=> {
    // Light the wicks one by one, keeping the base of each flame on the wick.
    flames.forEach((flame,i)=>{
      const lit=T.MathUtils.smoothstep(t,2.5+i*.5,2.85+i*.5);
      const flicker=Math.sin(11*t+3*i)+.45*Math.sin(19*t+i);
      flame.visible=lit>0;
      flame.scale.set(.038*lit,(.089+.012*flicker)*lit,.035*lit);
      flame.rotation.z=.12*flicker;
    });
    root.rotation.y=.36*Math.sin(1.24*t);
  };
}

// A rotating brass orrery framing the couple, or four gift box panels on hinges.
// All transforms use absolute film time so exports and scrubbing agree.
function orrery(scene:T.Scene) {
  const brass=glow(0xffd693);
  const wheels=[0,1,2].map(i=>{
    const pivot=new T.Group();
    pivot.position.set(0,.515,-.68);
    pivot.rotation.z=i*.86;
    scene.add(pivot);
    const radius=.88+i*.113;
    part(pivot,new T.TorusGeometry(radius,.006,6,112),brass,0,0,0);
    for(let j=0;j<12;j++) {
      const a=tau*j/12;
      part(pivot,new T.OctahedronGeometry(j===0?.073:.022),brass,radius*Math.sin(a),radius*Math.cos(a),0);
    }
    return pivot;
  });
  return (t:number)=>wheels.forEach((wheel,i)=>{
    wheel.rotation.x=1.48*(1-T.MathUtils.smoothstep(t,i*.45,3+i*.42))+.24*Math.sin(t+i);
    wheel.rotation.y=.29*Math.cos(t*.67+i);
    wheel.rotation.z=t*(i%2?-.23:.26)+i*1.62;
  });
}

function unwrap(scene:T.Scene) {
  const ribbon=material(0xf6be61,.54);
  const folds=[0,1,2,3].map(i=>{
    const edge=new T.Group(), panel=new T.Group();
    edge.rotation.y=i*tau/4;
    scene.add(edge);
    edge.add(panel);
    panel.position.z=.56;
    part(panel,new T.BoxGeometry(1.12,1.34,.025),material(i%2?0xbc5150:0xdb7371),0,.67,0);
    part(panel,new T.BoxGeometry(.135,1.35,.038),ribbon,0,.67,0);
    part(panel,new T.BoxGeometry(1.13,.09,.04),ribbon,0,1.25,0);
    return panel;
  });
  const floats=[0xf28e80,0xffc55e,0x60b5ac,0xe493a2,0x74c2b9,0xffbe57].map(color=>{
    const balloon=new T.Group();
    scene.add(balloon);
    oval(balloon,material(color,.42),[0,0,0],[.165,.22,.165]);
    link(balloon,ribbon,[0,-.21,0],[0,-.97,0],.003);
    return balloon;
  });
  return (t:number)=>{
    folds.forEach((p,i)=>p.rotation.x=1.68*T.MathUtils.smoothstep(t,.41+i*.29,1.83+i*.29));
    floats.forEach((b,i)=>{
      const f=T.MathUtils.smoothstep(t,1.3+i*.32,4+i*.35);
      b.visible=f>0;
      const side=i%2?-1:1;
      b.position.set(side*(.82+.18*Math.cos(i*4+t)),-.9+f*(2.1+.18*i)+.08*Math.sin(i+t*2),-.58);
      b.rotation.z=side*(.14+.14*Math.sin(t+i));
    });
  };
}

export function makeTheatre(canvas: HTMLCanvasElement, kind:'dance'|'cake', template:string) {
  const midnight = kind === 'dance';
  const candle = template === 'birthday';
  const renderer = new T.WebGLRenderer({ canvas, antialias:true, alpha:false, powerPreference:'low-power' });
  const scene=new T.Scene();
  const random=randomSequence();
  const canvasSky = document.createElement('canvas');
  canvasSky.width=512;
  canvasSky.height=1024;
  const sky=canvasSky.getContext('2d')!;
  const night=sky.createRadialGradient(240,792,10,250,770,490);
  night.addColorStop(0,midnight?'#456dc0':candle?'#d28347':'#b45852');
  night.addColorStop(0.55,midnight?'#132954':candle?'#802747':'#401423');
  night.addColorStop(1,midnight?'#040b26':candle?'#401934':'#10040b');
  sky.fillStyle=night;
  sky.fillRect(0,0,512,1024);
  for (let i=0;i<32;i++) {
    const x=random()*512, y=random()*960;
    const light=sky.createRadialGradient(x,y,0,x,y,random()*38+3);
    light.addColorStop(0,'#ffd2a23d');
    light.addColorStop(1,'#fbc39100');
    sky.fillStyle=light;
    sky.fillRect(0,0,512,1024);
  }
  if (midnight) {
    sky.fillStyle='#fff1cd';
    for(let i=0;i<260;i++) {
      sky.beginPath();
      sky.arc(random()*512,random()*780,random()*1.6,0,tau);
      sky.fill();
    }
    sky.shadowBlur=25;
    sky.shadowColor='#ffe8c9';
    sky.beginPath();
    sky.arc(416,97,54,-1.06,2.9);
    sky.bezierCurveTo(412,130,457,94,443,49);
    sky.fill();
  }
  const skyTexture=new T.CanvasTexture(canvasSky);
  skyTexture.colorSpace=T.SRGBColorSpace;
  scene.background=skyTexture;
  const camera=new T.PerspectiveCamera(42,0.54,0.1,30);
  scene.add(new T.HemisphereLight(0xffead5,0xba6153,1.45));
  const key=new T.DirectionalLight(0xffdfcc,2.2);
  key.position.set(3,4,3);
  scene.add(key);
  const rim=new T.PointLight(midnight?0x9caeff:0xff897a,8,8);
  rim.position.set(-0.8,2.1,-0.9);
  scene.add(rim);
  const light=new T.PointLight(0xffcc95,3,5);
  light.position.set(0.34,1.85,0.15);
  scene.add(light);
  const animate=midnight?orrery(scene):unwrap(scene);
  const base=material(midnight?0x283469:0xab4251,.42);
  if(midnight){
    part(scene,new T.CylinderGeometry(.85,.49,.23,12),base,0,-.115,0);
    hoop(scene,.835,.003,glow(0xffdc98),.009);
    hoop(scene,.54,-.195,glow(0xffdc98));
  } else {
    part(scene,new T.BoxGeometry(1.13,.09,1.13),base,0,-.045,0);
  }
  const figures=new T.Group();
  const pose=midnight ? waltz(figures) : celebration(figures);
  scene.add(figures);
  figures.scale.setScalar(kind==='dance' ? 0.666 : 0.74);
  let size=0;
  const smooth=(x:number)=>T.MathUtils.smoothstep(x,0,1);
  return {
    frame(t:number) {
      const width=canvas.clientWidth ? Math.min(640,Math.round(canvas.clientWidth*Math.min(devicePixelRatio,2))) : canvas.width;
      if(width && size!==width) {
        size=width;
        camera.aspect=canvas.clientHeight ? canvas.clientWidth/canvas.clientHeight : canvas.width/canvas.height;
        camera.updateProjectionMatrix();
        renderer.setSize(size,Math.round(size/camera.aspect),false);
      }
      animate(t);
      const open=smooth((t-.25)/3.6);
      camera.position.set(midnight?1.2*(1-open)+.22*Math.sin(.69*t):1.95*(1-open),midnight?2.35-.53*open:3.55-1.67*open,5.02);
      camera.zoom=midnight?1.17-.17*open:1.14-.14*open;
      camera.updateProjectionMatrix();
      camera.lookAt(0,1.29,0);
      pose(t);
      renderer.render(scene,camera);
    },
    dispose(){
      scene.traverse(object=>{
        if(object instanceof T.Mesh || object instanceof T.Points) {
          object.geometry.dispose();
          object.material.dispose();
          if(object instanceof T.InstancedMesh) object.dispose();
        }
      });
      skyTexture.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
