import * as THREE from './vendor/three.module.js';

const TAU = 2 * Math.PI;
const base = -1.86;
const height = 3.80;
const radius = t => 1.46 * Math.pow(Math.max(0, 1 - t), .84) + .025;
const colors = {
  evergreen: [0x125a3d, 0xffbb4c, 0xe21432],
  champagne: [0x536544, 0xffdf8a, 0xbb6534],
  aurora: [0x196480, 0xb9edff, 0x8755cb],
  noel: [0x803141, 0xffb142, 0xff2431]
};

function texture(size, paint) {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = size;
  paint(sheet.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(sheet);
  tex.anisotropy = 2;
  return tex;
}

// Each branch carries a cutout of dense overlapping needle sprays, baked once.
function paintBranch(ctx, size, random) {
  ctx.scale(size / 300, size / 300);
  ctx.lineCap = 'round';
  function stroke(ax, ay, bx, by, gray, thickness) {
    ctx.strokeStyle = 'rgb(' + gray + ',' + gray + ',' + gray + ')';
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(bx, by);
    ctx.stroke();
  }
  function spray(ax, ay, bx, by, length, bright) {
    stroke(ax, ay, bx, by, 102, 3);
    const angle = Math.atan2(by - ay, bx - ax);
    for (let j = 0; j < 66; j++) {
      const t = random();
      const x = ax + t * (bx - ax);
      const y = ay + t * (by - ay);
      const dir = angle + (j % 2 ? 1 : -1) * (.32 + random() * .98);
      const len = length * (.53 + random() * .6) * (1 - .48 * t);
      const shade = 23 + 110 * random() + bright * 58 + t * 28;
      const frost = t > .73 && random() < .19;
      const value = frost ? 204 + random() * 50 : shade;
      stroke(x, y, x + Math.cos(dir) * len, y + Math.sin(dir) * len, value, 1 + random() * 1.9);
    }
  }
  for (let i = 0; i < 19; i++) {
    const t = i / 19;
    const x = 150 + Math.sin(i * .58) * 5;
    const y = 12 + t * 240;
    const length = (1 - t * .81) * (84 + random() * 40);
    for (const side of [-1, 1]) spray(x, y, x + side * length, y + 37 + length * .37, 22, t * .76);
  }
  spray(150, 40, 150, 283, 28, .9);
}

// The small framed winter scenes are public illustrations. The private album
// never enters the renderer, even after the gift is unlocked.
function paintCharms(ctx, size) {
  const side = size / 4;
  function path(d, color, pen, weight = 1) {
    const shape = new Path2D(d);
    if (color) { ctx.fillStyle = color; ctx.fill(shape); }
    if (pen) { ctx.strokeStyle = pen; ctx.lineWidth = weight; ctx.stroke(shape); }
  }
  function circle(x, y, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  }
  function star(x, y, r, fill) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const theta = i * Math.PI / 5 - Math.PI / 2;
      const length = i % 2 ? r * .47 : r;
      ctx.lineTo(x + Math.cos(theta) * length, y + Math.sin(theta) * length);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }
  function paint(id, draw) {
    ctx.save();
    ctx.translate((id % 4) * side, Math.floor(id / 4) * side);
    ctx.scale(side / 128, side / 128);
    ctx.lineJoin = 'round';
    draw();
    ctx.restore();
  }
  const gold = ctx.createLinearGradient(0, 0, 128, 0);
  gold.addColorStop(0, '#9f4515');
  gold.addColorStop(.27, '#ffeaa6');
  gold.addColorStop(.57, '#f5ab40');
  gold.addColorStop(.78, '#fff4ac');
  gold.addColorStop(1, '#b75825');
  const paints = [['#ff565a','#980727'], ['#ffd566','#b65d18'], ['#fffef7','#9ebec2'], ['#35ded0','#10565c']];
  paints.forEach(([light, dark], id) => paint(id, () => {
    path('M55 23 Q49 4 64 4 Q79 4 73 23', null, '#ffe6aa', 3);
    path('M50 17H78V33H50Z', gold);
    const shade = ctx.createRadialGradient(43, 43, 3, 67, 75, 57);
    shade.addColorStop(0, '#fff9df');
    shade.addColorStop(.18, light);
    shade.addColorStop(.67, dark);
    shade.addColorStop(.87, dark);
    shade.addColorStop(1, light);
    circle(64, 72, 49, shade);
    path('M27 57 Q44 21 83 35 Q44 28 27 57', '#fffffff0');
    path('M27 83 Q52 120 100 95 Q57 131 27 83', '#fff1c78f');
    circle(46, 46, 7, '#fffef8');
    circle(56, 40, 3, '#fff');
    circle(98, 78, 3, '#fff6ddba');
    if (id === 1 || id === 2) {
      for (let i = 0; i < 7; i++) star(22 + i * 14, 75 + 6 * Math.sin(i / 6 * Math.PI), 5, '#fff6ca');
    }
  }));
  paint(4, () => {
    path('M28 112 L28 35 C28 2 87 1 87 37 L87 50', null, '#fff7e4', 22);
    path('M28 112 L28 35 C28 2 87 1 87 37 L87 50', null, '#f52a40', 16);
    for (let i = 0; i < 5; i++) path('M17 ' + (37 + i * 16) + 'l22 9', null, '#fffbed', 8);
    path('M35 9L44 28 M57 6L63 27 M84 13L69 32 M99 35L77 42', null, '#fffbed', 8);
  });
  paint(5, () => {
    path('M61 52L29 110L44 105L55 119L69 56L81 111L94 98L111 106L76 45Z', '#df183b', '#ffb99a', 2);
    path('M66 47 Q10 -5 8 35 Q1 100 64 54 Q123 92 119 34 Q116 -4 66 47Z', '#ec2445', '#ffb9a0', 3);
    path('M62 50Q12 22 17 51Q16 72 62 50 M68 50Q111 21 111 52Q110 70 68 50', '#971023');
    circle(64, 49, 13, gold);
  });
  paint(6, () => {
    circle(64, 103, 12, '#bd661e');
    circle(64, 22, 12, gold);
    path('M15 100C44 83 19 25 64 25C110 25 84 83 113 100Z', gold, '#ffe9af', 3);
    path('M22 94H106', null, '#904f22', 4);
    path('M40 75Q38 39 58 35', null, '#ffffd7', 5);
  });
  paint(7, () => {
    star(64, 65, 60, '#fff6c4');
    star(64, 65, 51, gold);
    star(64, 65, 31, '#ffe89a');
  });
  for (let i = 0; i < 3; i++) paint(i + 8, () => {
    ctx.fillStyle = '#fff7dd';
    ctx.fillRect(5, 12, 118, 102);
    const sky = ctx.createLinearGradient(0, 16, 0, 96);
    sky.addColorStop(0, ['#142750','#693448','#132843'][i]);
    sky.addColorStop(1, ['#88c8d6','#ed9d69','#8bdcb4'][i]);
    ctx.fillStyle = sky;
    ctx.fillRect(11, 18, 106, 80);
    circle(82 - i * 18, 37, 10, '#fff1c5');
    for (let j = 0; j < 21; j++) circle(15 + j * 41 % 98, 22 + j * 27 % 43, 1.25, '#fff4c4');
    path('M11 78L43 38L72 65L98 49L117 73V98H11Z', '#85aabb');
    path('M11 78L43 38L64 58L41 51L30 65Z M75 64L98 49L114 70L97 58Z', '#edf9f5');
    path('M11 83Q44 65 117 80V98H11Z', '#edf8ff');
    for (const [x, y] of [[26,80],[44,91],[97,84]]) {
      for (let k = 0; k < 3; k++) path('M'+x+' '+(y-39+k*8)+'l'+(8+2*k)+' 20h-'+(16+4*k)+'Z', '#133f3f');
    }
    if (i===1) {
      circle(73,79,17,'#f9ffff');
      circle(73,56,12,'#fff');
      path('M58 47H88M64 44H82V32H64Z','#26314c','#26314c',4);
      path('M61 65Q76 69 86 63M82 64L87 83',null,'#df1732',6);
      circle(68,54,2,'#24354b'); circle(77,54,2,'#24354b');
      path('M71 57L62 61L74 61Z','#ff7821');
    } else if(i===2) {
      path('M12 50Q41 10 69 42Q98 60 117 21V38Q93 65 62 45Q38 24 12 63Z','#69ffc489');
      path('M17 42Q38 18 68 39Q102 56 114 25',null,'#c5fee7aa',2);
      for (const x of [48,61,72,80]) for(let k=0;k<3;k++) path('M'+x+' '+(43+x%13+k*9)+'l'+(7+k*2)+' 19h-'+(14+4*k)+'Z','#14534c');
      star(57,32,8,'#fffcc9');
    } else {
    path('M55 89V70L72 58L89 70V89Z', '#8a462e');
    path('M51 72L72 56L93 72', null, '#fff6df', 5);
    ctx.fillStyle = '#ffdf75';
    ctx.fillRect(59, 74, 8, 9);
    ctx.fillRect(76, 74, 8, 9);
    }
    circle(64, 105, 3, '#d79e49');
  });
  paint(11, () => {
    const halo = ctx.createRadialGradient(64,64,1,64,64,60);
    halo.addColorStop(0,'#fffffd');
    halo.addColorStop(.1,'#ffffde');
    halo.addColorStop(.2,'#ffef94d9');
    halo.addColorStop(.5,'#ffad364d');
    halo.addColorStop(1,'#fc9f1800');
    circle(64,64,60,halo);
    path('M64 12Q66 62 113 64Q66 66 64 116Q62 66 13 64Q62 62 64 12','#fffde6d9');
  });
  paint(12, () => {
    ctx.translate(64,64);
    for (let i = 0; i < 6; i++) {
      path('M0 0V-56 M-14 -47L0 -34L14 -47 M-12 -29L0 -19L12 -29', null, '#f4ffff', 4);
      ctx.rotate(TAU / 6);
    }
  });
  for (let i = 0; i < 3; i++) paint(13+i, () => {
    const paper = ctx.createLinearGradient(5,40,95,110);
    paper.addColorStop(0,['#fa4959','#23b596','#fff3bb'][i]);
    paper.addColorStop(1,['#930821','#055152','#db8b34'][i]);
    path('M8 43L96 43L119 35V103L94 120H8Z',paper);
    path('M96 44L119 35V103L94 120Z','#41152455');
    path('M4 43L28 30H122L98 44Z','#fff2ce');
    path('M4 43H98V61H4Z',paper,'#fff1c993',2);
    path('M9 62H94V69H9Z M94 62L119 54V62L94 69Z','#3b131635');
    path('M41 42H60V120H41Z M8 77H94V87H8Z M94 77L119 63V74L94 87Z', i===2?'#b82035':gold);
    path('M8 44H96V119M8 61H96L119 51',null,'#fff5d89c',1.5);
    path('M53 38Q0 3 28 5Q47 3 53 38Q69 -6 88 11Q98 25 53 38',null,i===2?'#ec3340':gold,8);
    path('M48 38L21 51L32 51L27 60L54 38L86 56L81 48L92 46L56 36Z',i===2?'#df2b37':gold);
    circle(54,35,7,i===2?'#b82032':'#fff6cc');
  });
}

function makeNeedles(random) {
  const vertices = [], uv = [], colors = [], indices = [];
  function point(angle, r, y, tangent, u, v, shade) {
    vertices.push(r * Math.cos(angle) - tangent * Math.sin(angle), y, r * Math.sin(angle) + tangent * Math.cos(angle));
    uv.push(u,v);
    colors.push(shade);
  }
  for (let layer = 0; layer < 17; layer++) {
    const h = layer / 17;
    const count = 12 + Math.floor(32 * (1 - h));
    for (let n = 0; n < count; n++) {
      const angle = TAU * (n + .3 * random()) / count + layer * 1.618;
      const reach = radius(h) * (.90 + random() * .135);
      const width = .22 + (1-h) * .36;
      const shade = .64 + random() * .47;
      const y = base + height * h + random() * .155 + .045*Math.sin(5*angle+layer);
      const index = vertices.length / 3;
      const rise = Math.min(.51, .19 + (1-h)*.47) + random() * .07;
      for (let j = 0; j < 3; j++) {
        const v = j / 2;
        const r = reach * (.48 + .54 * v);
        const z = y + rise * (1-v) - .078 * Math.sin(v*Math.PI);
        for (const dir of [-1,1]) point(angle,r,z,dir*width*.49,dir>0?1:0,1-v,shade*(.48+.56*v));
        if (j) {
          const k = index + 2*j;
          indices.push(k-2,k-1,k,k,k-1,k+1);
        }
      }
    }
  }
  const mesh = new THREE.BufferGeometry();
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  mesh.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  mesh.setAttribute('aShade',new THREE.Float32BufferAttribute(colors,1));
  mesh.setIndex(indices);
  return mesh;
}

function makeSilhouette() {
  const layers = [new THREE.Vector2(.015,base-.22)];
  for (let level = 0; level < 16; level++) {
    const h = level/16;
    const r = radius(h);
    layers.push(new THREE.Vector2(.72*r,base+h*height+.09),new THREE.Vector2(.53*r,base+h*height+.31));
  }
  layers.push(new THREE.Vector2(.01,base+height));
  return new THREE.LatheGeometry(layers,48);
}

function makeSatin() {
  const vertices=[], edge=[], tint=[], indices=[], curve=[];
  for (let band = 0; band < 3; band++) {
    for (let i = 0; i <= 320; i++) {
      const t = .052 + i/320*.87;
      const a = TAU*2.94*t-1.76+band*.075;
      const r = radius(t)*1.047+.072+.021*Math.sin(3*a+.1);
      const y = base+height*t+.14+(band-1)*(.142-.066*t)+.047*Math.sin(a*1.75)+.029*Math.sin(a*2.3+band);
      const size = [.018,.054,.037][band]*(1.17-.39*t);
      const idx = vertices.length/3;
      for (const sign of [-1,1]) {
        vertices.push((r+sign*.012)*Math.cos(a),y+sign*size,(r+sign*.012)*Math.sin(a));
        tint.push(band);
        curve.push(t,a);
        edge.push(sign);
      }
      if (i) indices.push(idx-2,idx-1,idx,idx,idx-1,idx+1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('aEdge',new THREE.Float32BufferAttribute(edge,1));
  geo.setAttribute('aCurve',new THREE.Float32BufferAttribute(curve,2));
  geo.setAttribute('aTint',new THREE.Float32BufferAttribute(tint,1));
  geo.setIndex(indices);
  return geo;
}

function makeJewels(random) {
  const positions=[], attributes=[], orbit=[];
  function ornament(x,y,z,id,size,tilt,weight) {
    const angle = id>=13 ? (positions.length/3%6)*TAU/6+.47 : TAU*random();
    positions.push(x,y,z);
    attributes.push(id,size,tilt,weight);
    orbit.push(Math.cos(angle),Math.sin(angle),random());
  }
  for (let j=0;j<105;j++) {
    const t=.033+.915*Math.pow((j+.5)/105,1.3);
    const angle=j*2.39996323;
    const r=radius(t)*1.029+.073;
    const kind = [0,1,2,0,4,1,3,6,0,7,2,1,5,0,12,1,3,0,7,2][j%20];
    const size=(.22+random()*.123)*(1-.26*t);
    const tilt=kind===4 ? .48 : (random()-.5)*.58;
    ornament(Math.cos(angle)*r,base+t*height+.118,Math.sin(angle)*r,kind,size,tilt,1);
  }
  for (let j=0;j<6;j++) {
    const t=.155+.102*j;
    const a=j*2.399+2.1;
    const r=radius(t)+.092;
    ornament(Math.cos(a)*r,base+t*height+.125,Math.sin(a)*r,8+[0,1,2,1,2,0][j],.427,.28*Math.sin(j*2),1.5);
  }
  for (let j=0;j<620;j++) {
    const t=.028+.94*random();
    const angle=random()*TAU;
    const r=radius(t)*(.88+.15*random())+.025;
    ornament(Math.cos(angle)*r,base+t*height+.134,Math.sin(angle)*r,11,.036+.124*random()**3,0,.27);
  }
  for(let j=0;j<186;j++) {
    const t=.042+.89*j/186;
    const a=TAU*2.94*t-1.76;
    const r=radius(t)*1.06+.105;
    ornament(Math.cos(a)*r,base+height*t+.14-.222+.06*t+.044*Math.sin(1.75*a),Math.sin(a)*r,11,j%5===0?.19:.085,0,.27);
  }
  for (const [x,y,k,s] of [[-1.34,-1.94,1,.43],[-.52,-1.99,2,.54],[.69,-1.98,1,.5],[1.29,-1.99,2,.44],[-1.01,-2.07,0,.57],[.06,-2.08,0,.67]]) {
    ornament(x,y,1.74,13+k,s,0,1.25);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('aStyle',new THREE.Float32BufferAttribute(attributes,4));
  geo.setAttribute('aOrbit',new THREE.Float32BufferAttribute(orbit,3));
  return geo;
}

export function createWinterFir(scene) {
  let seed=87251;
  const random=() => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const wood=new THREE.Group();
  const fir=new THREE.Group();
  scene.add(wood);
  wood.add(fir);
  const atlas=texture(1024,paintCharms);
  const needles=texture(384,(ctx,size)=>paintBranch(ctx,size,random));
  const shade=new THREE.Color();
  const uniforms = {
    uNeedles:{value:needles}, uAtlas:{value:atlas}, uTint:{value:new THREE.Vector3()},
    uGold:{value:new THREE.Vector3()},uRed:{value:new THREE.Vector3()},
    uTime:{value:0},uExpand:{value:0},uOpen:{value:0},uScale:{value:1},uWidth:{value:2}
  };
  function add(group, geometry, vertexShader, fragmentShader, options={}) {
    const material=new THREE.ShaderMaterial({ uniforms,vertexShader,fragmentShader,side:THREE.DoubleSide,...options });
    const mesh=geometry.hasAttribute('aStyle') ? new THREE.Points(geometry,material) : new THREE.Mesh(geometry,material);
    mesh.frustumCulled=false;
    group.add(mesh);
    return mesh;
  }
  const vertex='void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}';
  add(fir,makeSilhouette(),vertex,`
    uniform vec3 uTint;
    void main(){gl_FragColor=vec4(uTint*.39,1.0);}
  `);
  add(fir,makeNeedles(random),`
    attribute float aShade;
    varying vec2 tex;
    varying float light;
    void main(){
      tex=uv;
      vec3 offset=normalize(mat3(modelViewMatrix)*vec3(position.x,0.,position.z));
      light=aShade*(.80+max(0.,dot(offset,vec3(-.4,.5,.85)))*.37);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,`
    uniform sampler2D uNeedles;
    uniform vec3 uTint;
    varying vec2 tex;
    varying float light;
    void main(){
      vec4 pine=texture2D(uNeedles,tex);
      if(pine.a<.22)discard;
      float b=pine.r*light;
      float ice = smoothstep(.49,.83,b+max(tex.x-.5,.5-tex.x)*.32);
      vec3 rgb=uTint*(.46+b*2.48)+vec3(.05,.06,.03)*b;
      gl_FragColor=vec4(mix(rgb,vec3(.83,.98,.93),ice*.88),1.);
    }`);
  const ribbons=add(wood,makeSatin(),`
    uniform float uExpand,uWidth,uOpen;
    attribute vec2 aCurve;
    attribute float aTint,aEdge;
    varying vec3 detail;
    void main(){
      float t=aCurve.x;
      float a=aCurve.y+(aTint-1.)*(.31+.6*t);
      float r=(.58+.36*(1.-t)+.095*sin(t*3.14159))*min(3.52,uWidth*.98);
      vec3 arc=vec3(r*cos(a),position.y*.69+.46*sin(a+aTint*1.42),r*sin(a));
      vec3 strip=mix(position,arc,uExpand);
      detail=vec3(aTint,aEdge,aCurve.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(strip*(1.-uOpen),1.);
    }`,`
    uniform vec3 uGold,uRed;
    varying vec3 detail;
    void main(){
      float shine=.87+.17*cos(detail.z*4.)+.18*pow(max(0.,sin(detail.z*7.2)),8.);
      vec3 c=detail.x<.5?vec3(1.,.93,.68):detail.x<1.5?uRed:uGold;
      float rim=smoothstep(.75,1.,abs(detail.y));
      gl_FragColor=vec4(mix(c*(shine+.15*detail.y)+.105*pow(max(0.,1.-abs(detail.y-.35)),5.),vec3(1.,.94,.69),rim*.89),1.);
    }`);
  const jewelry=add(wood,makeJewels(random),`
    attribute vec4 aStyle;
    attribute vec3 aOrbit;
    uniform float uTime,uExpand,uOpen,uScale;
    varying vec3 tile;
    varying float intensity;
    void main(){
      float id=aStyle.x;
      vec4 p=modelViewMatrix*vec4(position,1.);
      if(id>=13.)p=vec4(position.xy, -7.26,1.);
      float front=smoothstep(-.27,.1,p.z+9.);
      float sweep=uTime*.12;
      mat2 rotation=mat2(cos(sweep),sin(sweep),-sin(sweep),cos(sweep));
      vec2 orbit=rotation*aOrbit.xy;
      float width=1./projectionMatrix[0][0];
      float phone=1.-smoothstep(2.,3.5,width);
      vec2 reach=vec2(width-.26,2.28);
      float scatter=uExpand*smoothstep(.4,1.,aStyle.w);
      float ring=.55+.43*aOrbit.z;
      if(id>=13.)ring=.89;
      if(id==11.)p.xyz*=1.-.30*uExpand;
      p.xy=mix(p.xy,orbit*reach*ring,scatter);
      p.z+=scatter*1.65;
      float size=aStyle.y*(.87+.19*front);
      if(id==11.)size*=.84+.29*sin(uTime*2.3+aOrbit.z*36.);
      gl_PointSize=max(1.,size*uScale*(1.+(.16-.49*phone)*scatter));
      gl_Position=projectionMatrix*p;
      tile=vec3(mod(id,4.),floor(id/4.),aStyle.z+scatter*.26*sin(uTime+aOrbit.z*12.));
      intensity=mix(front,1.,scatter)*(1.-smoothstep(.20,.88,uOpen));
    }`,`
    uniform sampler2D uAtlas;
    varying vec3 tile;
    varying float intensity;
    void main(){
      vec2 q=gl_PointCoord-.5;
      q=mat2(cos(tile.z),sin(tile.z),-sin(tile.z),cos(tile.z))*q+.5;
      if(max(abs(q.x-.5),abs(q.y-.5))>.496)discard;
      vec4 tex=texture2D(uAtlas,vec2((tile.x+q.x)*.25,1.-(tile.y+q.y)*.25));
      if(tex.a<.025)discard;
      gl_FragColor=vec4(tex.rgb,tex.a*intensity);
    }`, {transparent:true,depthWrite:false});
  jewelry.renderOrder=4;
  let activeTheme;
  function update({theme,turn,time,spread,expansion,bufferHeight,halfHeight,halfWidth}) {
    if (theme!==activeTheme) {
      const values=colors[theme] || colors.evergreen;
      for (const [i,key] of ['uTint','uGold','uRed'].entries()) {
        shade.setHex(values[i],THREE.LinearSRGBColorSpace);
        uniforms[key].value.set(shade.r,shade.g,shade.b);
      }
      activeTheme=theme;
    }
    wood.rotation.y=turn;
    wood.rotation.x=.098;
    fir.scale.setScalar((1-.30*expansion)*(1.-spread));
    ribbons.visible=spread<.91;
    uniforms.uWidth.value=halfWidth;
    fir.visible=spread<.91;
    jewelry.visible=spread<.88;
    uniforms.uScale.value=bufferHeight/(2*halfHeight);
    uniforms.uTime.value=time;
    uniforms.uOpen.value=spread;
    uniforms.uExpand.value=Math.max(expansion,Math.sin(spread*Math.PI*.78));
  }
  function dispose() {
    wood.traverse(child=>{child.geometry?.dispose();child.material?.dispose();});
    atlas.dispose();
    needles.dispose();
    scene.remove(wood);
  }
  // Match the projected parcel sprites, including their positions mid-flight.
  function hitGift(x,y) {
    if (!jewelry.visible || uniforms.uOpen.value>.2) return false;
    const {position,aOrbit,aStyle}=jewelry.geometry.attributes;
    const t=uniforms.uExpand.value, width=uniforms.uWidth.value;
    const angle=uniforms.uTime.value*.12;
    const c=Math.cos(angle), s=Math.sin(angle);
    const phone=1-THREE.MathUtils.smoothstep(width,2,3.5);
    for (let i=position.count-1;i>=0 && aStyle.getX(i)>=13;i--) {
      const ox=aOrbit.getX(i), oy=aOrbit.getY(i);
      const px=THREE.MathUtils.lerp(position.getX(i),(c*ox-s*oy)*(width-.26)*.89,t);
      const py=THREE.MathUtils.lerp(position.getY(i),(s*ox+c*oy)*2.28*.89,t);
      const reach=.56*aStyle.getY(i)*(1+(.16-.49*phone)*t)+.045;
      if (Math.abs(px-x)<reach && Math.abs(py-y)<reach) return true;
    }
    return false;
  }
  return { update, dispose, hitGift };
}
