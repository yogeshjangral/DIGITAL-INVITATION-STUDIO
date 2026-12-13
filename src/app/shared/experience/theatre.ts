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
  for(let j=-1;j<=1;j++) {
    const h=1.55-0.13*Math.abs(j);
    link(root,gold,[j*0.16,1.05,0],[j*0.16,h,0],0.025);
    oval(root,glow(0xffe4a1),[j*0.16,h+0.082,0],[0.035,0.088,0.035]);
  }
}

function curtains(scene: T.Scene, color: number) {
  const velvet = new T.MeshPhongMaterial({color, specular:0x6a353c, shininess:9, side:T.DoubleSide});
  const panels = [-1,1].map(side => {
    const cloth = new T.PlaneGeometry(1,1,120,24);
    part(scene,cloth,velvet,0,0,1.28);
    return {side,cloth};
  });
  return (open: number, time: number) => {
    for (const {side,cloth} of panels) {
      const uv=cloth.getAttribute('uv'), pos=cloth.getAttribute('position');
      for(let i=0;i<pos.count;i++){
        const u=uv.getX(i), v=uv.getY(i);
        const pull=open*(0.625+0.096*Math.sin(v*Math.PI)+0.064*v);
        const x=T.MathUtils.lerp(pull-0.016,1.32,u);
        const angle=u*51+Math.sin(u*16+v*3)+0.5*Math.sin(time*2+v*5)*open;
        const z=0.057*Math.cos(angle)+0.019*Math.sin(angle*2)+0.03*Math.sin(u*18);
        pos.setXYZ(i,x*side,v*4.4-0.75,z+side*0.007);
      }
      pos.needsUpdate=true;
      cloth.computeVertexNormals();
    }
  };
}

// Instanced crystal drops keep the chandelier to a single draw call.
function chandelier(scene: T.Scene) {
  const brass=material(0x7c4832,0.88);
  const crystal = new T.InstancedMesh(new T.OctahedronGeometry(1),material(0xbd8770,0.48),720);
  const dummy=new T.Object3D();
  let index=0;
  for(let ring=0;ring<3;ring++) {
    const r=1.16-ring*0.31, top=3.53-ring*0.17;
    hoop(scene,r,top,brass,0.018);
    for(let i=0;i<30;i++) {
      const a=tau*i/30;
      for(let j=0;j<8;j++){
        dummy.position.set(Math.sin(a)*r,top-j*(0.089+0.02*Math.sin(5*a)),-0.12+r*Math.cos(a));
        dummy.scale.set(0.013,j===7?0.095:0.049,0.013);
        dummy.updateMatrix();
        crystal.setMatrixAt(index++,dummy.matrix);
      }
    }
  }
  scene.add(crystal);
}

function sparkles(scene:T.Scene, tint: T.Vector3, dancing:boolean) {
  const geometry=new T.BufferGeometry(), seeds=new Float32Array(62000*3);
  const random=randomSequence();
  for(let i=0;i<seeds.length;i++) seeds[i]=random();
  geometry.setAttribute('position',new T.BufferAttribute(seeds,3));
  const uniforms={dancing:{value:dancing?1:0},glitterColor:{value:tint},time:{value:0},spread:{value:0},resolution:{value:1}};
  const glitter=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
    vertexShader:`
      uniform float time,spread,resolution,dancing;
      uniform vec3 glitterColor;
      varying vec3 tint;
      void main() {
        vec3 p=position;
        float star=step(.997,p.z);
        vec2 xy=p.xy*2.-1.;
        float drift = .15*sin(18.*p.x) + .08*sin(42.*p.x+p.y);
        float fall = spread*(.66+1.55*p.z+drift);
        xy.y -= 3.55*fall*fall;
        xy.x += .08*fall*sin(p.y*16.+p.z*19.+time*2.);
        if(star>.5){
          xy=p.xy*2.-1.;
          xy.y=mod(xy.y-time*.075+2.,2.)-1.;
          xy.x+=.065*sin(time+p.x*9.);
        }
        float shimmer=pow(.5+.5*sin(333.*p.x+time*(2.+p.z*4.)),9.);
        float energy = .44+.35*sin(6.*p.y+3.*p.x)+.14*cos(p.x*18.+p.y*12.);
        vec3 base = glitterColor*(.22+energy)*(.19+shimmer);
        tint = mix(base,vec3(1.,.78,.64)*(.17+shimmer),step(.96,p.z));
        if(star>.5) tint=vec3(1.,.75,.58)*(.25+.85*shimmer);
        // Once the curtains open, the glitter settles behind the dancers.
        gl_Position=vec4(xy,0.973*smoothstep(2.1,2.9,time)*dancing,1.);
        gl_PointSize=resolution*(1.5+p.z*1.6+shimmer*(star*4.+1.));
      }`,
    fragmentShader:`
      varying vec3 tint;
      void main(){
        vec2 d=abs(gl_PointCoord-.5);
        float shape=max(0.,1.-length(d)*2.);
        gl_FragColor=vec4(tint,shape*shape+max(0.,1.-d.x*d.y*100.)*shape);
      }`,
  });
  const points=new T.Points(geometry,glitter);
  points.frustumCulled=false;
  points.renderOrder=8;
  scene.add(points);
  return uniforms;
}

export async function loadPortraits() {
  const atlas=await new T.TextureLoader().loadAsync('assets/images/wedding-portraits.webp');
  atlas.colorSpace=T.SRGBColorSpace;
  atlas.anisotropy=4;
  return atlas;
}

export function makeTheatre(canvas: HTMLCanvasElement, kind:'dance'|'cake', template:string, portraits?:T.Texture) {
  const midnight = template === 'midnight-vows';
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
    sky.arc(390,136,60,-1.06,2.9);
    sky.bezierCurveTo(386,173,436,132,420,84);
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
  const stage=material(midnight?0x243666:candle?0xa35442:0x592037,0.36);
  part(scene,new T.CylinderGeometry(1.18,1.24,0.22,80),stage,0,-0.11,0);
  for(const y of [0,-0.056,-0.2]) hoop(scene,1.18-y*0.28,y,glow(0xffce91),0.006);
  hoop(scene,0.87,0.008,glow(0xffe2d9),0.016);
  oval(scene,material(midnight?0x202247:0x441c2a),[0,0.005,0],[0.49,0.002,0.32]);
  const figures=new T.Group();
  const pose=kind==='dance' && portraits?waltz(figures,portraits):null;
  if(!pose) celebration(figures);
  scene.add(figures);
  figures.scale.setScalar(kind==='dance' ? 0.666 : 0.74);
  if (!midnight) chandelier(scene);
  // Moving follow spots behind the figures, scattered by the stage haze.
  const haze=new T.ShaderMaterial({
    uniforms:{time:{value:0},beamColor:{value:midnight?new T.Vector3(.45,.6,1):new T.Vector3(1,.51,.43)}},
    transparent:true, depthWrite:false, blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 v;
      void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
    `,
    fragmentShader:`
      varying vec2 v;
      uniform float time;
      uniform vec3 beamColor;
      float beam(float x) {
        return .34*exp(-abs(x)*256.)+.12*exp(-abs(x)*36.);
      }
      void main(){
        float x=v.x-.5, y=v.y;
        float sweep=.21*cos(.66*time);
        float glow=beam(x-.39+(y-.15)*(.68+sweep))+beam(x+.39-(y-.15)*(.68-sweep));
        float mist=sin(x*24.+time)*sin(y*29.-time*.54)+.4*cos(57.*y+sin(x*36.+time*.45)*3.);
        glow+=exp(-abs(y-.18+.02*mist)*8.)*(.29+.09*mist);
        gl_FragColor=vec4(beamColor,glow);
      }
    `,
  });
  part(scene,new T.PlaneGeometry(3.3,5.5),haze,0,1.72,-1.31);
  const drawCurtains=curtains(scene,midnight?0x102151:candle?0x963243:0x51061a);
  const stars=sparkles(scene,midnight?new T.Vector3(.03,.12,.52):
    candle?new T.Vector3(.51,.26,.06):new T.Vector3(.43,.009,.054),!!pose);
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
        stars.resolution.value=Math.max(1,size/270);
      }
      stars.time.value=t;
      stars.spread.value=smooth((t-0.82)/2.32);
      haze.uniforms['time'].value=t;
      const opened=smooth((t-2.18)/2.8);
      drawCurtains(opened,t);
      camera.position.set(0.18*Math.sin(t*0.73)*opened,1.92,5.35-0.22*opened);
      // Frame the faces as the curtains open, then pull back for the full turn.
      const close=pose ? smooth((t-2.05)/.84)*(1-smooth((t-4.03)/1.42)) : 0;
      camera.zoom=1+1.68*close;
      camera.updateProjectionMatrix();
      camera.lookAt(0,1.45-0.055*opened-.23*close,0);
      if(pose) pose(t);
      else {
        figures.rotation.y=.42*t;
        figures.position.y=.01*Math.sin(t*3);
      }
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
      portraits?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
