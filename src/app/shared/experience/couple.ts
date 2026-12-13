import * as T from 'three';
import { portrait } from './portrait';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Point = [number,number,number];
type Ring = [height:number, front:number, back:number, width:number];
const tau = 2 * Math.PI;
const vec = (p:Point) => new T.Vector3(...p);
const finish = (color:number, roughness=.65) => new T.MeshStandardMaterial({color,roughness});
function mesh(parent:T.Object3D, geo:T.BufferGeometry, material:T.Material) {
  const body = new T.Mesh(geo, material);
  parent.add(body);
  return body;
}
function shape(parent:T.Object3D, material:T.Material, at:Point, radii:Point) {
  const obj=mesh(parent,new T.SphereGeometry(1,16,12),material);
  obj.position.set(...at);
  obj.scale.set(...radii);
  return obj;
}
function strand(parent:T.Object3D, material:T.Material, radius:number, ...points:Point[]) {
  const path=new T.CatmullRomCurve3(points.map(vec));
  return mesh(parent,new T.TubeGeometry(path,16,radius,6,false),material);
}

// Each horizontal cross section has independent front, back and lateral contours.
function sculpt(parent:T.Object3D, material:T.Material, rings:Ring[], count=40) {
  const positions:number[]=[], indices:number[]=[];
  for (const [i,[height,front,back,width]] of rings.entries()) {
    for (let k=0;k<count;k++) {
      const a=tau*k/count;
      const x=Math.cos(a);
      positions.push(x*(x>0?front:back),height,width*Math.sin(a));
      if (i===0) continue;
      const j=i*count+k, n=i*count+(k+1)%count;
      indices.push(j-count,j,n,n,n-count,j-count);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return mesh(parent,geo,material);
}

// Bake local, rigid details together. The head, torso and limbs can still move independently.
function batch(group:T.Group) {
  const parts=new Map<T.Material,T.BufferGeometry[]>();
  for(const child of [...group.children]) {
    if (!(child instanceof T.Mesh)) continue;
    child.updateMatrix();
    const list=parts.get(child.material) ?? [];
    list.push(child.geometry.applyMatrix4(child.matrix));
    parts.set(child.material,list);
    group.remove(child);
  }
  for(const [material,geos] of parts) {
    geos.forEach(g=>g.deleteAttribute('uv'));
    mesh(group,mergeGeometries(geos)!,material);
    geos.forEach(g=>g.dispose());
  }
}

// The hem trails a turn more than the waist. The second layer catches rim light.
function skirt(root:T.Group, satin:T.Material, pearl:T.Material) {
  const rings:Ring[]=[];
  for(let i=0;i<=32;i++){
    const y=i/32, flare=Math.pow(1-y,.83);
    const radius=.125+.592*flare;
    rings.push([y,radius*.78,radius,radius]);
  }
  const gown=sculpt(root,satin,rings,192);
  const pos=gown.geometry.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i), a=tau*(i%192)/192, f=1-y;
    const folds=1+f*(.072*Math.sin(17*a+2*y)+.028*Math.sin(29*a-3*y));
    pos.setXYZ(i,pos.getX(i)*folds-.285*f*f,y,pos.getZ(i)*folds);
  }
  gown.geometry.computeVertexNormals();
  const lace=mesh(root,gown.geometry.clone(),new T.MeshStandardMaterial({
    color:0xffe9e2,roughness:.46,transparent:true,opacity:.24,depthWrite:false,side:T.DoubleSide,
  }));
  lace.scale.set(1.045,1,1.042);
  lace.rotation.y=.085;
  const seeds=new Float32Array(3900*3);
  for(let i=0;i<seeds.length;i+=3){
    const k=(i*367)%192, j=k+192*Math.floor((i*.73671%1)*32);
    const f=i*.39833%1;
    seeds[i]=T.MathUtils.lerp(pos.getX(j),pos.getX(j+192),f)*1.012;
    seeds[i+1]=T.MathUtils.lerp(pos.getY(j),pos.getY(j+192),f);
    seeds[i+2]=T.MathUtils.lerp(pos.getZ(j),pos.getZ(j+192),f)*1.012;
  }
  const beads=new T.BufferGeometry();
  beads.setAttribute('position',new T.BufferAttribute(seeds,3));
  gown.add(new T.Points(beads,new T.PointsMaterial({color:0xfff5e1,size:.008,transparent:true,opacity:.58,depthWrite:false})));
  const hem:Point[]=[];
  for(let k=0;k<=192;k++) hem.push([pos.getX(k%192),.012,pos.getZ(k%192)]);
  mesh(gown,new T.TubeGeometry(new T.CatmullRomCurve3(hem.map(vec)),288,.006,5,false),pearl);
  return (rise:number, lag:number)=>{
    gown.scale.y=lace.scale.y=rise;
    gown.rotation.y=lag;
    lace.rotation.y=lag*1.34+.085;
  };
}

// Fade the throat into the shadow underneath the jaw.
function neck(root:T.Group, skin:T.MeshStandardMaterial, rings:Ring[]) {
  const material=skin.clone();
  material.vertexColors=true;
  const geo=sculpt(root,material,rings).geometry;
  const pos=geo.getAttribute('position');
  const colors=new Float32Array(pos.count*3);
  for (let i=0;i<pos.count;i++) {
    const shade=T.MathUtils.smoothstep(pos.getY(i),rings.at(-3)![0],rings.at(-1)![0]);
    const light=1-.74*shade;
    colors.set([light,light,light],i*3);
  }
  geo.setAttribute('color',new T.BufferAttribute(colors,3));
}

function limb(root:T.Group, material:T.Material, wide:number, narrow:number) {
  const bone=mesh(root,new T.CylinderGeometry(narrow,wide,1,16),material);
  const delta=new T.Vector3(), up=new T.Vector3(0,1,0);
  return (a:T.Vector3,b:T.Vector3)=>{
    delta.subVectors(b,a);
    bone.position.lerpVectors(a,b,.5);
    bone.scale.y=delta.length()+.012;
    bone.quaternion.setFromUnitVectors(up,delta.normalize());
  };
}

function arm(root:T.Group, skin:T.Material, cloth:T.Material, pearl:T.Material, suit:boolean) {
  const material=suit?cloth:skin;
  const r=suit?.064:.043;
  const upper=limb(root,material,r*1.18,r*.86);
  const lower=limb(root,material,r*.88,r*.64);
  const sleeve=suit?null:limb(root,cloth,r*1.21,r*1.12);
  const cuff=limb(root,pearl,r*.69,r*.66);
  const shoulder=shape(root,material,[0,0,0],[r*1.18,r*1.18,r*1.18]);
  const elbow=shape(root,material,[0,0,0],[r*.88,r*.88,r*.88]);
  const hand=new T.Group();
  root.add(hand);
  shape(hand,skin,[0,.018,0],[.029,.042,.021]);
  for(let i=0;i<4;i++) shape(hand,skin,[(i-1.5)*.013,.055,.004],[.007,.025,.008]);
  shape(hand,skin,[.022,.026,.012],[.011,.021,.011]).rotation.z=-.53;
  batch(hand);
  const mid=new T.Vector3(), axis=new T.Vector3(), wrist=new T.Vector3(), temp=new T.Vector3();
  return (a:T.Vector3,target:T.Vector3,pole:Point)=>{
    shoulder.position.copy(a);
    const reach=axis.subVectors(target,a).length();
    axis.normalize();
    const bend=vec(pole);
    bend.addScaledVector(axis,-axis.dot(bend)).normalize();
    mid.lerpVectors(a,target,.51).addScaledVector(bend,Math.sqrt(Math.max(.001,.301**2-(reach*.5)**2)));
    wrist.lerpVectors(target,mid,.155);
    elbow.position.copy(mid);
    upper(a,mid);
    lower(mid,wrist);
    sleeve?.(a,temp.lerpVectors(a,mid,.28));
    cuff(temp.lerpVectors(mid,wrist,suit?.89:.97),wrist);
    hand.position.copy(wrist);
    hand.scale.setScalar(suit?.925:.86);
    hand.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),temp.subVectors(target,wrist).normalize());
  };
}

export function waltz(root:T.Group, atlas:T.Texture) {
  const satin=finish(0xffe8e1,.4), pearl=finish(0xfffbef,.28), gold=finish(0xf6c569,.32);
  const jacket=finish(0x161422), lapel=finish(0x2e2434,.31), shoes=finish(0x100d15,.26);
  const blush=finish(0xc69077,.91), tan=finish(0xab7862,.92);
  const bride=new T.Group(), groom=new T.Group(), train=new T.Group();
  root.add(bride,groom,train);
  const silk=skirt(train,satin,pearl);
  neck(bride,blush,[[.17,.09,.08,.13],[.306,.11,.095,.177],[.34,.096,.087,.183],
    [.364,.079,.07,.115],[.382,.063,.057,.071],[.401,.048,.051,.05],[.461,.048,.053,.049],[.519,.055,.052,.054]]);
  sculpt(bride,satin,[[-.04,.12,.148,.154],[.032,.101,.112,.127],[.106,.105,.121,.136],
    [.194,.137,.12,.158],[.252,.157,.113,.168],[.298,.124,.108,.167],[.308,.102,.091,.16]]);
  sculpt(bride,gold,[[.016,.108,.126,.143],[.035,.108,.122,.137]]);
  for(const s of [-1,1]) {
    strand(bride,pearl,.009,[.134,.282,0],[.128,.308,s*.09],[.051,.315,s*.171],[0,.291,s*.201]);
    strand(bride,pearl,.004,[.098,.346,0],[.077,.366,s*.055],[0,.389,s*.063]);
  }
  shape(bride,gold,[.103,.337,0],[.008,.014,.009]);
  sculpt(groom,jacket,[[-.207,.123,.142,.19],[-.08,.119,.139,.17],[.07,.125,.128,.168],
    [.225,.134,.145,.191],[.395,.144,.138,.224],[.448,.115,.111,.22],[.482,.068,.08,.105],[.49,0,0,0]]);
  neck(groom,tan,[[.42,.068,.065,.066],[.513,.062,.064,.063],[.562,.052,.06,.062],[.61,.059,.043,.055]]);
  sculpt(groom,pearl,[[.463,.099,.091,.083],[.524,.076,.073,.074]]);
  shape(groom,pearl,[.13,.368,0],[.023,.12,.081]);
  for (const s of [-1,1]) {
    shape(groom,lapel,[.137,.326,s*.064],[.019,.176,.039]).rotation.x=s*.39;
    shape(groom,shoes,[.143,.457,s*.034],[.017,.028,.034]);
    shape(groom,pearl,[.112,.384,s*.148],[.021,.016,.033]).rotation.x=s*.3;
  }
  for(let i=0;i<3;i++) shape(groom,lapel,[.129,.174-i*.071,0],[.011,.012,.012]);
  batch(bride);
  batch(groom);
  const lady=portrait(true,atlas,pearl,gold), man=portrait(false,atlas,pearl,gold);
  bride.add(lady);
  groom.add(man);
  lady.position.set(.017,.548,0);
  man.position.set(.017,.646,0);

  const tulle=new T.PlaneGeometry(1,1,20,30);
  const veil=mesh(bride,tulle,new T.MeshStandardMaterial({
    side:T.DoubleSide,color:0xffede1,transparent:true,opacity:.32,depthWrite:false,
  }));
  veil.frustumCulled=false;
  const fabric=tulle.getAttribute('position');
  const front=arm(root,blush,satin,pearl,false), back=arm(root,blush,satin,pearl,false);
  const lead=arm(root,tan,jacket,pearl,true), hold=arm(root,tan,jacket,pearl,true);
  const legs=[-1,1].map(s=>{
    const thigh=limb(root,jacket,.103,.077), shin=limb(root,jacket,.08,.069);
    const knee=shape(root,jacket,[0,0,0],[.08,.08,.08]);
    const shoe=shape(root,shoes,[0,0,0],[.138,.049,.068]);
    return (phase:number,y:number)=>{
      const step=Math.sin(phase)*s, lift=Math.max(0,s*Math.cos(phase));
      const ankle=vec([.194+.093*step,.073+.047*lift,.112*s]);
      const hip=vec([.189,y-.009,.089*s]);
      knee.position.lerpVectors(hip,ankle,.49);
      knee.position.x-=Math.sqrt(Math.max(.001,.478**2-(hip.distanceTo(ankle)*.5)**2))*.62;
      thigh(hip,knee.position);
      shin(knee.position,ankle);
      shoe.position.copy(ankle).add(vec([-.042,-.024,0]));
      shoe.rotation.z=.16*lift;
    };
  });

  const on=(body:T.Group,p:Point)=>vec(p).applyQuaternion(body.quaternion).add(body.position);
  return (time:number)=>{
    const phase=(time-3)*tau/3;
    const turn=T.MathUtils.smoothstep(time,4.25,7.55);
    const dip=Math.sin(Math.PI*T.MathUtils.smoothstep(time,7.15,9.88));
    const rise=.992-.014*Math.cos(2*phase)-.034*dip;
    const sway=.043*Math.sin(phase);
    root.rotation.y=-.21+.36*Math.sin(phase*.83)+turn*tau+.21*dip;
    root.position.x=.065*Math.sin(phase)+.065*Math.cos(phase*.5);
    bride.position.set(-.179,rise,.012);
    groom.position.set(.183,rise,0);
    bride.rotation.z=.01+sway+.23*dip;
    groom.rotation.set(0,Math.PI,-.072-sway-.19*dip,'YXZ');
    lady.rotation.set(.04,.095,.25+.055*Math.cos(phase)-.09*dip);
    man.rotation.set(-.04,-.065,-.26+.041*Math.cos(phase));
    train.position.set(-.179,0,.012);
    silk(rise,.12*Math.sin(phase-.4)-.4*Math.sin(Math.PI*turn));
    for(const step of legs) step(phase,rise);
    const hands=vec([-.055-.06*dip,1.414+.082*Math.sin(phase+.4)-.056*dip,.504+.045*Math.sin(phase)]);
    front(on(bride,[0,.32,.167]),hands,[-1,-1,1]);
    lead(on(groom,[0,.417,-.197]),hands.clone().add(vec([.013,.01,.003])),[1,-1,1]);
    back(on(bride,[0,.32,-.167]),on(groom,[.026,.456,.172]),[0,-1,-1]);
    hold(on(groom,[0,.417,.197]),on(bride,[-.077,.142,-.096]),[0,-1,-1]);
    for(let j=0;j<=30;j++) for(let i=0;i<=20;i++){
      const f=j/30, u=i/10-1, flutter=Math.sin(4*u+phase-5*f);
      fabric.setXYZ(j*21+i,-.104-f*(.43+.074*flutter)+.027*Math.cos(u*14),
        .557-f*.92+.053*u*u*f+.035*f*flutter,u*(.066+.23*f)-f*.18*Math.sin(phase-1.8*f));
    }
    fabric.needsUpdate=true;
    tulle.computeVertexNormals();
  };
}
