import * as T from 'three';

// Landmarks in wedding-portraits.webp. The matching front and side views
// share a scan line at each brow, eyelid, cheek, lip and jaw contour.
type Section = [profileY:number, frontY:number, back:number, temple:number,
  halfWidth:number, face:number, ridge:number, ridgeWidth:number];

const brideSections: Section[] = [
  [11,12,946,946,0,946,946,0],
  [15,16,903,948,47,1001,1001,0],
  [23,23,859,950,87,1032,1032,0],
  [48,50,809,943,132,1083,1083,0],
  [96,99,764,938,168,1128,1128,0],
  [141,147,735,932,191,1140,1140,0],
  [186,195,721,925,202,1145,1145,0],
  [226,236,719,923,204,1153,1153,0],
  [254,266,715,922,201,1158,1158,0],
  [269,281,709,922,199,1156,1156,0],
  [284,296,708,921,191,1143,1154,34],
  [301,313,708,920,181,1134,1157,28],
  [313,326,708,919,177,1138,1164,26],
  [331,344,708,919,172,1147,1181,28],
  [352,364,711,922,169,1150,1195,31],
  [372,384,722,925,163,1151,1206,38],
  [383,395,735,932,158,1151,1208,43],
  [393,406,744,940,154,1150,1203,41],
  [402,414,756,950,151,1150,1190,34],
  [408,424,767,962,148,1150,1174,25],
  [418,434,775,971,144,1155,1168,22],
  [430,445,785,984,139,1160,1173,36],
  [441,453,795,996,134,1162,1170,44],
  [447,461,800,1002,131,1158,1165,41],
  [456,470,807,1011,128,1160,1168,39],
  [466,482,813,1021,124,1159,1167,39],
  [477,493,820,1035,116,1159,1159,0],
  [491,505,831,1049,108,1156,1156,0],
  [509,524,855,1060,94,1160,1160,0],
  [522,539,922,1074,79,1161,1161,0],
  [533,551,1057,1102,57,1156,1156,0],
  [542,560,1090,1116,36,1144,1144,0],
  [545,565,1122,1122,0,1122,1122,0],
];

const groomSections: Section[] = [
  [639,638,934,934,0,934,934,0],
  [646,645,861,951,71,1050,1050,0],
  [661,654,794,957,120,1124,1124,0],
  [680,675,766,952,165,1165,1165,0],
  [712,709,739,940,190,1178,1178,0],
  [748,747,719,929,205,1165,1165,0],
  [777,780,706,926,213,1140,1140,0],
  [798,802,700,918,215,1128,1128,0],
  [828,831,697,910,215,1138,1138,0],
  [853,857,700,906,207,1144,1144,0],
  [881,883,704,904,198,1156,1156,0],
  [898,897,709,906,187,1160,1160,0],
  [910,911,715,908,177,1147,1155,40],
  [925,927,718,908,170,1130,1154,33],
  [939,941,722,910,168,1135,1163,32],
  [958,958,728,912,167,1144,1177,30],
  [978,979,737,916,165,1146,1192,36],
  [995,999,745,918,164,1146,1203,42],
  [1010,1014,752,925,160,1144,1206,45],
  [1021,1026,758,932,158,1143,1200,42],
  [1030,1036,762,942,154,1149,1174,35],
  [1041,1047,766,954,152,1161,1171,33],
  [1055,1063,770,965,151,1165,1175,41],
  [1067,1075,774,974,149,1162,1170,36],
  [1074,1080,777,981,147,1156,1164,44],
  [1087,1093,781,996,144,1155,1161,39],
  [1101,1106,785,1007,139,1155,1157,30],
  [1116,1120,801,1023,134,1153,1153,0],
  [1139,1143,836,1038,121,1157,1157,0],
  [1158,1159,882,1050,102,1158,1158,0],
  [1176,1175,943,1064,79,1152,1152,0],
  [1189,1187,1067,1105,56,1143,1143,0],
  [1196,1195,1120,1120,0,1120,1120,0],
];

const atlasSize=1254;
const unit=.00045;

function anatomy(bride:boolean) {
  const sections=bride?brideSections:groomSections;
  const centreX=bride?930:912, eyeY=bride?301:928;
  const positions:number[]=[], side:number[]=[], front:number[]=[], indices:number[]=[];
  const count=112;
  for (const [row,[y,fy,back,temple,width,base,tip,radius]] of sections.entries()) {
    for(let k=0;k<count;k++) {
      const angle=k*2*Math.PI/count, cos=Math.cos(angle), sin=Math.sin(angle);
      const z=width*sin;
      let x=temple+cos*(cos>0?base-temple:temple-back);
      if(cos>0 && radius) {
        // Taper the nasal bridge into the cheeks, with a wider tip and soft alae.
        const nose=tip-base;
        x+=nose*Math.exp(-((z/radius)**2));
        if(nose>38) x+=9*Math.exp(-(((Math.abs(z)-29)/12)**2));
      }
      const ear=Math.exp(-(((x-centreX)/37)**2+((y-eyeY-57)/56)**2));
      const cheek=Math.exp(-(((Math.abs(z)-87)/46)**2+((y-eyeY-60)/38)**2));
      const depth=x+(cos>0?cheek*11:0);
      const hair=T.MathUtils.smoothstep(eyeY-y,155,257);
      const crown=hair*(Math.sin(3*angle)*3+Math.sin(9*angle)*1.8)*Math.min(1,width/100);
      positions.push((depth-centreX)*unit,(eyeY-y+crown)*unit,(z+sin*ear*16)*unit);

      // Inset texture coordinates at the silhouette to avoid sampling the studio background.
      side.push((x+(temple-x)*(.022+.06*hair))/atlasSize,1-(y+hair*23)/atlasSize);
      front.push(((bride?330:335)+z*.986)/atlasSize,1-(fy+hair*21)/atlasSize,
        T.MathUtils.smoothstep(cos,.22,.68));
      if(!row) continue;
      const j=row*count+k, n=row*count+(k+1)%count;
      indices.push(j-count,n,j,n-count,n,j-count);
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(side,2));
  geo.setAttribute('portraitUV',new T.Float32BufferAttribute(front,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function complexion(atlas:T.Texture) {
  const material=new T.MeshStandardMaterial({map:atlas,roughness:.88});
  material.onBeforeCompile=shader=>{
    // Two calibrated UV sets share one atlas and move with the head in local space.
    shader.vertexShader = `
      attribute vec3 portraitUV;
      varying vec3 faceUV;
    ` + shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 toCamera = normalize(-modelViewMatrix[3].xyz);
      float facing = dot(toCamera,normalize(modelViewMatrix[0].xyz));
      faceUV = vec3(portraitUV.xy,portraitUV.z*smoothstep(.22,.74,facing));
    `);
    shader.fragmentShader = 'varying vec3 faceUV;\n' + shader.fragmentShader.replace('#include <map_fragment>',`
      vec3 skin = mix(texture2D(map,vMapUv).rgb,texture2D(map,faceUV.xy).rgb,faceUV.z);
      diffuseColor.rgb *= skin * .64;
      totalEmissiveRadiance += skin * .45;
    `);
  };
  return material;
}

export function portrait(bride:boolean, atlas:T.Texture, pearl:T.Material, gold:T.Material) {
  const head=new T.Group();
  head.add(new T.Mesh(anatomy(bride),complexion(atlas)));
  if (bride) {
    const bun=new T.SphereGeometry(1,36,24);
    const p=bun.getAttribute('position'), uv=bun.getAttribute('uv');
    for(let i=0;i<p.count;i++) {
      uv.setXY(i,(769+97*p.getX(i))/atlasSize,1-(420-103*p.getY(i))/atlasSize);
    }
    const hair=new T.Mesh(bun,new T.MeshStandardMaterial({map:atlas,roughness:.62}));
    hair.position.set(-.071,-.052,0);
    hair.scale.set(.055,.059,.065);
    head.add(hair);
    // Small pearls follow the chignon instead of covering the hairline.
    const gem=new T.SphereGeometry(.0045,10,8);
    for (let i=-7;i<=7;i++) {
      const jewel=new T.Mesh(gem,i%2?pearl:gold);
      const angle=i*.2;
      jewel.position.set(-.08-.012*Math.cos(angle),-.032+.045*Math.cos(angle),.065*Math.sin(angle));
      head.add(jewel);
    }
  }
  return head;
}
