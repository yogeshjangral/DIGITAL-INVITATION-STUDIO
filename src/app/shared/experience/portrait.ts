import * as T from 'three';

// Miniature ballroom figurines. Local +X faces the partner, Y is up.
// All features use solid materials and hand-positioned geometry.
export function portrait(bride: boolean, skin: T.Material, pearl: T.Material, gold: T.Material) {
  const head = new T.Group();
  const hair = new T.MeshStandardMaterial({color:bride ? 0x341e24 : 0x211c26,roughness:.56});
  const lips = new T.MeshStandardMaterial({color:bride ? 0xab4856 : 0x834340});
  const sclera = new T.MeshStandardMaterial({color:0xffeee2});
  const eye = new T.MeshStandardMaterial({color:0x281b20});
  function oval(material:T.Material, x:number,y:number,z:number, a:number,b:number,d:number) {
    const part = new T.Mesh(new T.SphereGeometry(1,20,14),material);
    part.position.set(x,y,z);
    part.scale.set(a,b,d);
    head.add(part);
    return part;
  }
  // Rounded forehead, tapered jaw and chin.
  oval(skin,0,.012,0,.102,.119,.089);
  oval(skin,.034,-.034,0,.07,.071,.074);
  oval(skin,.098,-.01,0,.009,.025,.011).rotation.z=.29;
  oval(skin,.107,-.026,0,.011,.01,.013);
  oval(lips,.101,-.049,0,.005,.004,.021);
  oval(lips,.099,-.054,0,.004,.003,.016);
  for(const side of [-1,1]) {
    oval(skin,0,-.014,side*.086,.017,.026,.009);
    oval(sclera,.093,0,side*.035,.005,.009,.016).rotation.y=-side*.42;
    oval(eye,.098,0,side*.034,.005,.009,.008);
    oval(pearl,.102,.003,side*.032,.002,.002,.002);
    oval(hair,.094,.019,side*.036,.004,.003,.018).rotation.y=-side*.42;
    oval(hair,-.008,.037,side*.072,.056,.067,.022).rotation.z=-.55;
    if(bride) {
      oval(gold,.009,-.035,side*.091,.005,.011,.005);
      oval(pearl,.009,-.051,side*.091,.008,.012,.008);
    }
  }
  oval(hair,-.033,.029,0,.084,.112,.094);
  oval(hair,0,.078,0,.102,.062,.085).rotation.z=.18;
  if(bride) {
    oval(hair,-.108,.012,0,.056,.062,.062);
    for(let i=0;i<11;i++) {
      const angle=(i-5)*.245;
      oval(i%2?gold:pearl,.038,.038+.101*Math.cos(angle),.089*Math.sin(angle),.006,.008,.007);
    }
    for(const side of [-1,1]) {
      oval(hair,.047,.071,side*.052,.035,.03,.07).rotation.x=side*.72;
    }
  } else {
    for(let i=0;i<6;i++){
      oval(hair,.051,.1,(i-2.5)*.023,.058,.04,.026).rotation.z=.27;
    }
    oval(hair,.046,-.083,0,.049,.028,.052);
    for(const side of [-1,1]) oval(hair,.043,-.061,side*.056,.052,.012,.01).rotation.z=-.69;
    oval(hair,.102,-.041,0,.006,.004,.027);
  }
  return head;
}
