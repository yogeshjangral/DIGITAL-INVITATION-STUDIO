import * as T from 'three';

function texture(width:number, height:number, paint:(ctx:CanvasRenderingContext2D)=>void) {
  const canvas = document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  paint(canvas.getContext('2d')!);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

async function artwork(name:string) {
  const image=new Image();
  image.src='assets/images/'+name+'.webp';
  await image.decode();
  return image;
}

// A slightly irregular wax edge catches the light as the book opens.
function waxSeal() {
  const ring = new T.Shape();
  for (let i=0;i<=96;i++) {
    const a=i*Math.PI/48;
    const r=47+1.9*Math.cos(5*a)+Math.sin(9*a)+.8*Math.sin(3*a);
    if (i===0) ring.moveTo(r,0);
    else ring.lineTo(r*Math.cos(a),r*Math.sin(a));
  }
  const seal=new T.Mesh(new T.ExtrudeGeometry(ring,{depth:4,bevelSize:2,bevelThickness:2,bevelSegments:4}),
    new T.MeshStandardMaterial({color:0xbc7058,metalness:.38,roughness:.35}));
  const border=new T.Mesh(new T.TorusGeometry(40,2,10,72),
    new T.MeshStandardMaterial({color:0xffcc93,metalness:.48,roughness:.27}));
  border.position.z=6;
  seal.add(border);
  const stamp=texture(256,256,()=>{});
  const face=new T.Mesh(new T.CircleGeometry(39,72),new T.MeshBasicMaterial({map:stamp}));
  face.position.z=6.2;
  seal.add(face);
  let letters='';
  function engrave(names:string) {
    const initials=names.trim().split(/\s*(?:&|\band\b)\s*/i).filter(Boolean)
      .slice(0,2).map(n=>Array.from(n)[0]).join(' & ').toUpperCase() || '✦';
    if (letters===initials) return;
    letters=initials;
    const ctx=stamp.image.getContext('2d')!;
    const wax=ctx.createLinearGradient(0,0,220,245);
    wax.addColorStop(0,'#a35346');
    wax.addColorStop(.45,'#d99379');
    wax.addColorStop(1,'#984536');
    ctx.fillStyle=wax;
    ctx.fillRect(0,0,256,256);
    ctx.textAlign='center';
    ctx.font='italic 500 88px "Cormorant Garamond"';
    ctx.fillStyle='#813629';
    ctx.fillText(letters,128,155,198);
    ctx.fillStyle='#fff1c9';
    ctx.fillText(letters,126,151,198);
    stamp.needsUpdate=true;
  }
  return {seal,engrave,stamp};
}

export async function rivieraBook(canvas:HTMLCanvasElement, names:string) {
  const [cover,paper]=await Promise.all([artwork('riviera-cover'),artwork('riviera')]);
  const print=texture(1080,1920,ctx=>{
    ctx.drawImage(cover,0,0,1080,1920);
    ctx.textAlign='center';
    ctx.fillStyle='#85503c';
    ctx.font='140px "Great Vibes"';
    ctx.fillText('You’re invited',540,497,840);
    ctx.font='500 36px "Playfair Display"';
    ctx.fillText('✦',540,580);
  });
  const insert=new T.Texture(paper);
  insert.colorSpace=T.SRGBColorSpace;
  insert.needsUpdate=true;
  // Crop only the far edges of the wider stationery to fit a portrait film.
  const span=540/960*paper.height/paper.width;
  insert.repeat.x=span;
  insert.offset.x=(1-span)/2;

  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'});
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(2*Math.atan(480/1450)*180/Math.PI,9/16,1,2300);
  camera.position.z=1450;
  const daylight=new T.DirectionalLight(0xfff4e6,2.4);
  daylight.position.set(-4,6,5);
  scene.add(daylight,new T.HemisphereLight(0xfff6ee,0xffdfd4,1.8));
  const inside=new T.Mesh(new T.PlaneGeometry(546,970),new T.MeshBasicMaterial({map:insert}));
  inside.position.z=-6;
  scene.add(inside);
  const hinge=new T.Group();
  hinge.position.x=-270;
  scene.add(hinge);
  const page=new T.Mesh(new T.PlaneGeometry(540,960),new T.MeshBasicMaterial({map:print}));
  page.position.x=270;
  hinge.add(page);
  const {seal,stamp,engrave}=waxSeal();
  engrave(names);
  seal.position.set(268,-52,3);
  hinge.add(seal);

  const shape=new T.Shape();
  shape.moveTo(0,-7);
  shape.bezierCurveTo(-13,4,-5,10,0,7);
  shape.bezierCurveTo(8,10,10,2,0,-7);
  const petal=new T.ShapeGeometry(shape,6);
  const pos=petal.getAttribute('position');
  for(let i=0;i<pos.count;i++) pos.setZ(i,.075*pos.getX(i)**2);
  petal.computeVertexNormals();
  const shades=[0xf2939d,0xffc5bc,0xf2b5bc].map(color=>new T.MeshStandardMaterial({color,side:T.DoubleSide}));
  const petals=Array.from({length:26},(_,i)=>{
    const flower=new T.Mesh(petal,shades[i%3]);
    flower.scale.setScalar(.45+(i%5)*.18);
    scene.add(flower);
    return flower;
  });

  return {
    engrave,
    frame(t:number) {
      const turn=T.MathUtils.smoothstep(t,1.55,3.85);
      hinge.rotation.y=-1.65*turn;
      hinge.visible=turn<1;
      page.material.color.setScalar(1-.32*turn);
      inside.material.color.setScalar(.62+.38*turn);
      seal.rotation.z=.09*Math.sin(3*t);
      seal.position.z=3+12*T.MathUtils.smoothstep(t,.7,1.65);
      daylight.position.x=-4+6*Math.sin(t*1.7);
      petals.forEach((p,i)=>{
        const phase=t*1.8+i*2.75;
        const fall=(i*197+t*(84+i%7*13))%1100;
        const side=i%2===0?1:-1;
        const x=side*(160+i*37%108)+29*Math.sin(phase*.79);
        p.position.set(x,555-fall,30+(i%4)*33);
        p.rotation.set(phase*.96,i+t*.86,.6*Math.cos(phase)+i);
      });
      renderer.render(scene,camera);
    },
    dispose() {
      scene.traverse(item=>{
        if(item instanceof T.Mesh && item.geometry!==petal) {
          item.geometry.dispose();
          item.material.dispose();
        }
      });
      petal.dispose();
      shades.forEach(m=>m.dispose());
      [insert,print,stamp].forEach(map=>map.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
