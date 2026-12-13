import * as T from 'three';

// The paper panels share a curved profile and pick up more light near the opening.
function lantern(halo: T.Texture) {
  const group = new T.Group();
  const profile = [[20,-39],[24,-28],[31,4],[32,19],[30,25],[24,30],[0,32]];
  const shell = new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)), 12);
  const colors = ['#ffdf63','#ffbf31','#ff6814','#e83b09','#cd2608','#fa4c0c','#ffa628'];
  const rgb = [];
  for (let i=0;i<=12;i++) {
    for (const color of colors) {
      const shade = .79 + .2*Math.cos(i*Math.PI/3) + .15*(i%2);
      rgb.push(...new T.Color(color).multiplyScalar(shade).toArray());
    }
  }
  shell.setAttribute('color', new T.Float32BufferAttribute(rgb,3));
  group.add(new T.Mesh(shell,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})));
  const rim = new T.Mesh(new T.TorusGeometry(20,1.1,6,32),new T.MeshBasicMaterial({color:0xbd5815}));
  rim.position.y=-39;
  rim.rotation.x=Math.PI/2;
  group.add(rim);
  const flame=new T.Mesh(new T.SphereGeometry(9,12,10),new T.MeshBasicMaterial({color:0xffffba}));
  flame.position.y=-38;
  group.add(flame);
  const light = new T.Sprite(new T.SpriteMaterial({map:halo, blending:T.AdditiveBlending, depthWrite:false}));
  light.position.set(0,-31,22);
  group.add(light);
  return group;
}

export async function lanternCourt(canvas: HTMLCanvasElement) {
  const sky = await new T.TextureLoader().loadAsync('assets/images/niqah.webp');
  sky.colorSpace=T.SRGBColorSpace;
  const renderer=new T.WebGLRenderer({canvas,antialias:true, powerPreference:'low-power'});
  const scene=new T.Scene();
  scene.background=sky;
  const camera=new T.PerspectiveCamera(2*Math.atan(480/900)*180/Math.PI,9/16,10,2400);
  const glow=document.createElement('canvas');
  glow.width=glow.height=128;
  const brush=glow.getContext('2d')!;
  const light=brush.createRadialGradient(64,64,0,64,64,64);
  light.addColorStop(0,'#ffed91');
  light.addColorStop(.23,'#ffae2777');
  light.addColorStop(1,'#ff950000');
  brush.fillStyle=light;
  brush.fillRect(0,0,128,128);
  const halo = new T.CanvasTexture(glow);
  halo.colorSpace=T.SRGBColorSpace;
  const model=lantern(halo);
  // Initial screen coordinates, distance from the camera and ascent speed.
  // The near lanterns clear the centre first, leaving a slower stream on each side.
  const flights=[
    [156,232,870,265],[360,182,710,320],[233,365,1310,235],[275,534,635,312],
    [79,664,790,300],[459,555,850,286],[292,790,970,320],[249,860,750,344],
    [65,411,1180,143],[495,303,1050,150],[39,807,825,163],[467,864,1160,162],
    [76,1024,1470,139],[510,1110,800,158],[20,1420,775,190],[463,1340,1360,167],
    [52,1650,1180,163],[507,1910,925,218],[24,2240,860,206],[483,2110,1520,180]
  ].map(([x,y,depth,speed])=>{
    const body=model.clone();
    const glow=body.children.find(child=>child instanceof T.Sprite)!;
    scene.add(body);
    return {body,glow,x,y,depth,speed};
  });

  return {
    frame(t:number) {
      flights.forEach(({body,glow,x,y,depth,speed},i)=>{
        const phase = t*1.63+i*2.4;
        const distance=depth+18*t;
        const across=x+17*Math.sin(phase*.76);
        const height=y-speed*t;
        body.visible=height>-140 && height<1100;
        body.position.set((across-270)*distance/900,(480-height)*distance/900,-distance);
        body.rotation.set(-.22+.09*Math.sin(phase),i+.33*t,.18*Math.cos(phase));
        glow.scale.setScalar(176+9*Math.sin(phase*4));
      });
      renderer.render(scene,camera);
    },
    dispose() {
      model.traverse(part=>{
        if(part instanceof T.Mesh || part instanceof T.Sprite) {
          part.geometry.dispose();
          part.material.dispose();
        }
      });
      sky.dispose();
      halo.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
