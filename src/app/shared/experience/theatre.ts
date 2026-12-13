import * as T from 'three';

type XYZ = [number, number, number];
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

// Porcelain figures share a turn axis and joined hands, like a wind-up music box.
function dancers(root: T.Group) {
  const satin = material(0xffedd9, 0.24), pearl = material(0xfffbea, 0.48);
  const jacket = material(0x241d2b), hair = material(0x301418), skin = material(0xd69c78);
  const gold = material(0xf3b451, 0.8);
  for (const side of [-1, 1]) {
    const bride = side === -1;
    const x = side * 0.215;
    const height = bride ? 1.55 : 1.68;
    const head = new T.Group();
    head.position.set(x * 0.82, height, 0);
    head.rotation.z = -side * 0.14;
    root.add(head);
    oval(head, skin, [0,0,0], [0.105,0.143,0.098]);
    oval(head, hair, [side * 0.023,0.049,0], [0.115,0.115,0.11]);
    oval(head, hair, [side * 0.071,0,0], [0.059,0.119,0.094]);
    oval(head, skin, [-side * 0.1,-0.021,0], [0.018,0.02,0.018]);
    link(root, skin, [x,height-0.24,0], [x*0.83,height-0.09,0],0.06,0.05);
    if (bride) {
      oval(head, hair, [-0.124,0.008,0], [0.071,0.08,0.085]);
      for (let i=0;i<11;i++) {
        oval(head, pearl, [-0.128,0.054+0.045*Math.sin(i*0.31),0.084*Math.cos(i*0.31)], [0.013,0.014,0.013]);
      }
    }
    for (const z of [-1,1]) {
      oval(head, hair, [-side*0.092,0,z*0.049], [0.004,0.003,0.018]);
      oval(head, skin, [0,-0.024,z*0.097], [0.02,0.027,0.012]);
      if (bride) oval(head, pearl, [0,-0.056,z*0.102], [0.012,0.019,0.012]);
    }
  }

  // Pleats fan out at the hem and trail the rotation of the skirt.
  const profile = [[0.52,0],[0.53,0.035],[0.46,0.19],[0.35,0.5],[0.23,0.81],
    [0.134,1.01],[0.16,1.19],[0.184,1.27],[0.165,1.33],[0.065,1.36]];
  const dress = new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),112);
  const p = dress.getAttribute('position');
  for (let i=0;i<p.count;i++) {
    const y=p.getY(i), a=Math.atan2(p.getX(i),p.getZ(i)), flare=Math.max(0,1-y);
    const fold=1+flare*0.086*Math.sin(a*18+3*y);
    p.setXYZ(i,p.getX(i)*fold*0.83-0.22*flare,p.getY(i)+0.008,p.getZ(i)*fold);
  }
  dress.computeVertexNormals();
  part(root,dress,satin,-0.22,0,0);
  oval(root,skin,[-0.215,1.34,0],[0.094,0.055,0.192]);
  const belt = part(root,new T.TorusGeometry(0.14,0.014,8,48),gold,-0.22,1.016,0);
  belt.rotation.x=Math.PI/2;
  belt.scale.x=0.85;
  for (const z of [-1,1]) {
    const foot: XYZ = [0.22+z*0.055,0.065,z*0.108];
    link(root,jacket,foot,[0.22,0.98,z*0.088],0.066,0.108);
    oval(root,jacket,[foot[0]-0.035,0.046,foot[2]],[0.125,0.047,0.064]);
  }
  const coat=part(root,new T.CylinderGeometry(0.222,0.177,0.62,32),jacket,0.215,1.15,0);
  coat.scale.x=0.68;
  oval(root,jacket,[0.215,1.447,0],[0.141,0.07,0.225]);
  oval(root,pearl,[0.099,1.411,0],[0.045,0.118,0.075]);
  for (const z of [-1,1]) oval(root,jacket,[0.053,1.463,z*0.029],[0.019,0.024,0.032]);
  function arm(a: XYZ, joint: XYZ, hand: XYZ, suit: boolean) {
    const mat=suit?jacket:skin, r=suit?0.068:0.043;
    link(root,mat,a,joint,r*1.12,r*0.9);
    oval(root,mat,joint,[r*0.91,r*0.91,r*0.91]);
    link(root,mat,joint,hand,r*0.92,r*0.68);
    oval(root,skin,hand,[0.042,0.049,0.033]);
  }
  arm([-0.21,1.34,0.16],[-0.19,1.27,0.435],[0,1.48,0.52],false);
  arm([0.205,1.438,0.188],[0.193,1.29,0.46],[0.026,1.49,0.532],true);
  arm([0.215,1.43,-0.178],[-0.014,1.17,-0.246],[-0.318,1.155,-0.081],true);
  arm([-0.21,1.34,-0.16],[-0.056,1.28,-0.296],[0.157,1.484,-0.19],false);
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

function curtains(scene: T.Scene) {
  const velvet = new T.MeshPhongMaterial({color:0x780922, specular:0x9e4041, shininess:22, side:T.DoubleSide});
  const panels = [-1,1].map(side => {
    const cloth = new T.PlaneGeometry(1,1,88,26);
    part(scene,cloth,velvet,0,0,1.28);
    return {side,cloth};
  });
  return (open: number, time: number) => {
    for (const {side,cloth} of panels) {
      const uv=cloth.getAttribute('uv'), pos=cloth.getAttribute('position');
      for(let i=0;i<pos.count;i++){
        const u=uv.getX(i), v=uv.getY(i);
        const pull=open*(0.52+0.21*Math.sin(v*Math.PI)+0.13*v);
        const x=T.MathUtils.lerp(pull-0.016,1.32,u);
        const angle=u*51+Math.sin(u*16+v*3)+0.5*Math.sin(time*2+v*5)*open;
        const z=0.076*Math.cos(angle)+0.019*Math.sin(angle*2)+0.03*Math.sin(u*18);
        pos.setXYZ(i,x*side,v*4.4-0.75,z+side*0.007);
      }
      pos.needsUpdate=true;
      cloth.computeVertexNormals();
    }
  };
}

// Instanced crystal drops keep the chandelier to a single draw call.
function chandelier(scene: T.Scene) {
  const brass=material(0xf0af50,0.88);
  const crystal = new T.InstancedMesh(new T.OctahedronGeometry(1),material(0xffdda0,0.48),720);
  const dummy=new T.Object3D();
  let index=0;
  for(let ring=0;ring<3;ring++) {
    const r=0.7-ring*0.21, top=3.05-ring*0.13;
    hoop(scene,r,top,brass,0.018);
    for(let i=0;i<30;i++) {
      const a=tau*i/30;
      for(let j=0;j<8;j++){
        dummy.position.set(Math.sin(a)*r,top-j*(0.041+0.013*Math.sin(5*a)),-0.12+r*Math.cos(a));
        dummy.scale.set(0.013,j===7?0.068:0.024,0.013);
        dummy.updateMatrix();
        crystal.setMatrixAt(index++,dummy.matrix);
      }
    }
  }
  scene.add(crystal);
}

function sparkles(scene:T.Scene) {
  const geometry=new T.BufferGeometry(), seeds=new Float32Array(14000*3);
  for(let i=0;i<seeds.length;i++) seeds[i]=Math.random();
  geometry.setAttribute('position',new T.BufferAttribute(seeds,3));
  const uniforms={time:{value:0},spread:{value:0},resolution:{value:1}};
  const glitter=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms,
    vertexShader:`
      uniform float time,spread,resolution;
      varying vec3 tint;
      void main() {
        vec3 p=position;
        float star=step(.982,p.z);
        float left=sign(p.x-.5);
        float drift=spread*(.85+1.45*p.z);
        vec2 xy=p.xy*2.-1.;
        xy.x+=left*drift+sin(6.*p.y+time*1.5)*.16*spread;
        xy.y+=spread*(p.z-.42)*1.6;
        if(star>.5){
          xy=p.xy*2.-1.;
          xy.y=mod(xy.y-time*.055+2.,2.)-1.;
          xy.x+=.08*sin(time+p.x*9.);
        }
        float flicker=pow(.5+.5*sin(360.*p.x+time*(2.+p.z*4.)),6.);
        float intensity=mix(.08+.65*flicker,.24+flicker*.66,star);
        tint=mix(vec3(.83,.12,.15),vec3(1.,.82,.54),step(.74,p.z))*intensity;
        gl_Position=vec4(xy,0.,1.);
        gl_PointSize=resolution*(.9+p.z*1.3+star*flicker*6.);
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

export function makeTheatre(canvas: HTMLCanvasElement, kind:'dance'|'cake') {
  const renderer = new T.WebGLRenderer({ canvas, antialias:true, alpha:false, powerPreference:'low-power' });
  const scene=new T.Scene();
  const canvasSky = document.createElement('canvas');
  canvasSky.width=512;
  canvasSky.height=1024;
  const sky=canvasSky.getContext('2d')!;
  const night=sky.createRadialGradient(230,580,10,250,600,520);
  night.addColorStop(0,'#b95e51');
  night.addColorStop(0.55,'#54152c');
  night.addColorStop(1,'#180611');
  sky.fillStyle=night;
  sky.fillRect(0,0,512,1024);
  for (let i=0;i<32;i++) {
    const x=Math.random()*512, y=Math.random()*960;
    const light=sky.createRadialGradient(x,y,0,x,y,Math.random()*38+3);
    light.addColorStop(0,'#ffd2a23d');
    light.addColorStop(1,'#fbc39100');
    sky.fillStyle=light;
    sky.fillRect(0,0,512,1024);
  }
  const skyTexture=new T.CanvasTexture(canvasSky);
  skyTexture.colorSpace=T.SRGBColorSpace;
  scene.background=skyTexture;
  const camera=new T.PerspectiveCamera(42,0.54,0.1,30);
  scene.add(new T.HemisphereLight(0xffead5,0xba6153,1.45));
  const key=new T.DirectionalLight(0xffdfcc,2.2);
  key.position.set(3,4,3);
  scene.add(key);
  const rim=new T.PointLight(0xff9576,10,8);
  rim.position.set(-0.8,2.1,-0.9);
  scene.add(rim);
  const light=new T.PointLight(0xffcc95,3,5);
  light.position.set(0.34,2.6,0.48);
  scene.add(light);
  const stage=material(0x945450,0.52);
  part(scene,new T.CylinderGeometry(1.18,1.24,0.22,80),stage,0,-0.11,0);
  for(const y of [0,-0.056,-0.2]) hoop(scene,1.18-y*0.28,y,glow(0xffce91),0.012);
  hoop(scene,0.9,0.008,glow(0xffd6a6),0.005);
  oval(scene,material(0x4b2025),[0,0.005,0],[0.72,0.002,0.55]);
  const figures=new T.Group();
  if(kind==='dance') dancers(figures); else celebration(figures);
  scene.add(figures);
  chandelier(scene);
  const drawCurtains=curtains(scene);
  const stars=sparkles(scene);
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
      stars.spread.value=smooth((t-0.52)/2.1);
      const opened=smooth((t-1.15)/3.3);
      drawCurtains(opened,t);
      camera.position.set(0.18*Math.sin(t*0.73)*opened,1.58,5.25-0.15*opened);
      camera.lookAt(0,1.29-0.13*opened,0);
      figures.rotation.y=0.32+(t-4)*1.18;
      figures.rotation.z=Math.sin(t*2.2)*0.018;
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
    },
  };
}
