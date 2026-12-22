import * as THREE from './vendor/three.module.js';

const TAU = Math.PI * 2;
const FIR_BASE = -2.02;
const FIR_HEIGHT = 3.94;
const STAR_Y = 2.18;
const DEFAULT_COUNT = 14000;
const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const smoothstep = (min, max, value) => {
  const t = clamp((value - min) / (max - min));
  return t * t * (3 - 2 * t);
};

function randomGenerator(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function color(hex) {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

function mixColor(from, to, mix) {
  return from.map((value, index) => THREE.MathUtils.lerp(value, to[index], mix));
}

const evergreen = color(0x1c876b);
const pine = color(0x5ccd9b);
const mint = color(0xbdf0bf);
const amber = color(0xeea94e);
const cream = color(0xffe6aa);
const crimson = color(0xbc472f);
const palette = {
  evergreen: [0x16724e, 0x8be3a5, 0xffc867, 0xf96d64, 0xffffff],
  champagne: [0x63513c, 0xdcd098, 0xffd480, 0xdd9c6f, 0xffdfaa],
  aurora: [0x2353a2, 0x99f5e5, 0xc3b4ff, 0x9caaff, 0xa6c9ff],
  noel: [0x9c1909, 0xffa02c, 0xffcc76, 0xff213e, 0xff987f]
};
const baubleColors = [0xff3514, 0xffd633, 0xff1460, 0x27a9ff, 0xff791c, 0xffe26b, 0xed1024, 0xff54b1].map(color);
const paletteVectors = (name) => palette[name].map((hex) => new THREE.Vector3(...color(hex)));

function treeWidth(t) {
  return 1.77 * (1 - t) ** .79 * (1 - .08 * t);
}

function firPoint(limit, random, index) {
  const jitter = () => random() - 0.5;
  if (index < 48) {
    const height = .065 + .87 * (index / 48) ** 1.40;
    const distance = treeWidth(height) * (.78 + index % 6 * .041);
    const turn = index * 2.39996323 + 1.7;
    return {
      position: [Math.cos(turn) * distance, FIR_BASE + height * FIR_HEIGHT, Math.sin(turn) * distance],
      tint: baubleColors[(index * 5 + Math.floor(index / 8)) % baubleColors.length],
      size: (2.12 + (index % 5) * .75) * (1.05 - height * .32),
      alpha: .99, glint: .3, material: 5
    };
  }

  if (limit > 0.978) {
    const angle = random() * TAU;
    const r = 0.10 * Math.sqrt(random());
    return {
      position: [Math.cos(angle) * r, FIR_BASE - 0.26 + random() * 0.59, Math.sin(angle) * r],
      tint: mixColor(color(0x92603b), amber, random() * 0.38),
      size: 0.9 + random() * 0.95, alpha: 0.35, glint: 0, material: 3
    };
  }

  if (limit > 0.817) {
    const t = .035 + .937 * random() ** 1.18;
    const strand = Math.floor(random() * 8);
    const lane = (strand - 3.5) / 3.5;
    const angle = t * TAU * 4.12 + 0.32 + lane * .19 + jitter() * .031;
    const radius = treeWidth(t) * (1.022 + lane * .078 + jitter() * .047 + Math.sin(angle * 2.36) * .044);
    const flare = random() < .09;
    const edge = Math.abs(lane);
    return {
      position: [Math.cos(angle) * radius, FIR_BASE + t * FIR_HEIGHT + .09 + lane * (.076 - .034 * t) + jitter() * .056, Math.sin(angle) * radius],
      tint: mixColor(amber, cream, .60 + .35 * random()),
      size: flare ? 3.9 + 2.12 * random() : 1.24 + random() * 1.36 - edge * .30,
      alpha: flare ? .96 : .63 - edge * .31 + random() * .21,
      glint: flare ? 0.86 + random() * 0.14 : 0.18,
      material: 4
    };
  }

  if (limit > 0.781) {
    const ornament = Math.floor(random() * 47);
    const t = .075 + .836 * (ornament / 47) ** 1.36;
    const angle = ornament * 2.39996323 + .14;
    const r = treeWidth(t) * (.79 + (ornament % 5) * .040);
    const radius = (.057 + ornament % 5 * .0070) * (1.12 - t * .43);
    const azimuth = random() * TAU;
    const z = jitter() * 2;
    const radial = Math.sqrt(1 - z * z);
    const dx = Math.cos(azimuth) * radial;
    const dy = Math.sin(azimuth) * radial;
    const light = clamp(.48 * dy - .34 * dx + .46 * z + .34);
    const surface = .75 + random() * .24;
    const tint = ornament % 3 !== 2 ? crimson : amber;
    return {
      position: [Math.cos(angle) * r + dx * radius * surface,
        FIR_BASE + t * FIR_HEIGHT + dy * radius * surface, Math.sin(angle) * r + z * radius * surface],
      tint: mixColor(tint, cream, light ** 2 * .96),
      size: 2.00 + random() * 1.17 + light ** 2 * 1.62,
      alpha: .30 + light * .66,
      glint: light ** 4 * .75,
      material: ornament % 3 !== 2 ? 2 : 1
    };
  }

  const layer = Math.min(15, Math.floor(random() ** 1.22 * 16));
  const t = layer / 16;
  const branches = 24 - Math.floor(layer * .91);
  const branch = Math.floor(random() * branches);
  const limb = Math.floor(random() * 7);
  const reach = .23 + .77 * random() ** .70;
  const whorl = branch / branches * TAU + layer * .71 + .073 * Math.sin(branch * 2.77 + layer * .83);
  const scatter = (limb / 6 - .5) * (.35 * Math.sin(Math.PI * reach)) + jitter() * (.14 - reach * .086);
  const angle = whorl + scatter;
  const branchReach = .89 + .08 * Math.sin(branch * 3.51 + layer * 2.19) + .065 * Math.cos(branch * .97 + layer * 1.88);
  const r = treeWidth(t) * reach * branchReach - Math.abs(limb - 3) * .026 * reach;
  const branchRise = .155 + .14 * Math.sin(branch * 4.87 + layer * .89);
  const y = FIR_BASE + FIR_HEIGHT * t + branchRise * (1 - reach ** 2)
    + reach * (.040 + Math.sin(branch * 6.29 + layer * .69) * .139) + jitter() * (.31 - reach * .21);
  const brightness = .10 + reach * .57 + random() * .30;
  const light = limit > .635 && random() > .46;
  if (light) {
    const flare = random() > .78;
    return {
      position: [Math.cos(angle) * r * 1.02, y + .02, Math.sin(angle) * r * 1.02],
      tint: mixColor(amber, cream, .37 + random() * .50),
      size: flare ? 3.62 + random() * 1.55 : 1.12 + random() * 1.55,
      alpha: flare ? .94 : .48 + random() * .34,
      glint: flare ? .92 : .24,
      material: 1
    };
  }
  return {
    position: [Math.cos(angle) * r, y, Math.sin(angle) * r],
    tint: mixColor(evergreen, reach > .72 ? mint : pine, brightness),
    size: 1.59 + random() ** 2 * (reach > .80 ? 1.46 : 1.20),
    alpha: .31 + brightness * .59,
    glint: reach > .79 ? .13 : .026,
    material: 0
  };
}

const whorls = [
  { weight: 0.24, petals: 6, inside: 0.80, reach: 1.56, depth: -0.33, twist: 0.56, width: 0.63, shade: color(0x0c5946), light: color(0x7bddac), vein: color(0xafe8c2), alpha: 0.64 },
  { weight: 0.48, petals: 6, inside: 0.20, reach: 1.87, depth: 0.03, twist: 0.041, width: 0.90, shade: color(0x751a39), light: color(0xff756a), vein: color(0xffa17d), alpha: 0.75 },
  { weight: 0.22, petals: 6, inside: 0.06, reach: 1.14, depth: 0.36, twist: 0.23, width: 0.72, shade: color(0x9c3f27), light: color(0xffbd79), vein: color(0xffe8ad), alpha: 0.70 }
];

function flowerPoint(random) {
  const choice = random();
  const layer = choice < whorls[0].weight ? whorls[0]
    : choice < whorls[0].weight + whorls[1].weight ? whorls[1]
    : choice < whorls[0].weight + whorls[1].weight + whorls[2].weight ? whorls[2] : null;
  if (!layer) {
    const angle = random() * TAU;
    const r = 0.34 * Math.sqrt(random());
    return {
      position: [Math.cos(angle) * r, Math.sin(angle) * r - 0.03, 0.48 + (1 - r) * random() * 0.51],
      tint: mixColor(amber, cream, random() * 0.88),
      size: 1.15 + random() * 1.36, alpha: 0.45, glint: 0.47
    };
  }

  const petal = Math.floor(random() * layer.petals);
  const t = random() ** 0.83;
  // In polar coordinates t selects the radius and this envelope narrows the two petal edges at each tip.
  const width = layer.width * (0.045 + 0.955 * Math.sin(Math.PI * t) ** 0.77) * Math.PI / layer.petals;
  const strand = random();
  const edge = strand < 0.33;
  const vein = strand > 0.925;
  const side = random() < 0.5 ? -1 : 1;
  const strength = random();
  const local = side * width * (edge ? 0.91 + strength * 0.10 : (vein ? strength * 0.11 : strength * 0.89));
  const angle = petal * TAU / layer.petals + layer.twist + 0.12 * Math.sin(t * Math.PI) + local;
  const r = layer.inside + layer.reach * t * (0.98 + 0.02 * Math.cos(petal * 7.39));
  const bowl = layer.depth + 0.43 * t ** 3 + 0.27 * (local / width) ** 2 - 0.19 * Math.sin(t * Math.PI);
  const light = clamp(0.43 * t + 0.22 * Math.abs(local / width) + 0.20 * random() + (edge ? 0.11 : 0));
  const spark = (vein || edge) && random() > 0.94;
  return {
    position: [Math.cos(angle) * r, Math.sin(angle) * r - 0.03, bowl + (random() - 0.5) * (0.085 + 0.075 * t)],
    tint: spark ? mixColor(layer.vein, cream, 0.30)
      : (edge || vein ? mixColor(layer.light, layer.vein, 0.28 + t * 0.44) : mixColor(layer.shade, layer.light, light)),
    size: spark ? 3.5 + random() * 3.0
      : 1.20 + random() ** 1.72 * 1.36 + (edge ? 1.0 : (vein ? 0.30 : 0.12)),
    alpha: Math.min(1, layer.alpha * (0.65 + random() * 0.35) + (edge ? 0.28 : (vein ? 0.10 : 0))),
    glint: spark ? 0.89 : 0.04
  };
}

function makeGeometry(count) {
  const firRandom = randomGenerator(91932);
  const bloomRandom = randomGenerator(42308);
  const styleRandom = randomGenerator(8235);
  const position = new Float32Array(count * 3);
  const bloom = new Float32Array(count * 3);
  const firColor = new Uint8Array(count * 4);
  const bloomColor = new Uint8Array(count * 3);
  const bloomStyle = new Uint8Array(count * 3);
  const style = new Uint8Array(count * 3);
  const phase = new Int8Array(count * 2);

  for (let index = 0; index < count; index++) {
    // Spread all particle kinds evenly through the buffer so reducing the draw range preserves the design.
    const fir = firPoint((index * 0.61803398875) % 1, firRandom, index);
    const flower = flowerPoint(bloomRandom);
    position.set(fir.position, index * 3);
    bloom.set(flower.position, index * 3);
    for (let channel = 0; channel < 3; channel++) {
      firColor[index * 4 + channel] = Math.round(fir.tint[channel] * 255);
      bloomColor[index * 3 + channel] = Math.round(flower.tint[channel] * 255);
    }
    firColor[index * 4 + 3] = fir.material * 51;
    bloomStyle.set([flower.size * 31.875, flower.alpha * 255, flower.glint * 255], index * 3);
    style.set([fir.size * 31.875, fir.alpha * 255, fir.glint * 255], index * 3);
    const angle = styleRandom() * TAU;
    phase.set([Math.round(Math.cos(angle) * 127), Math.round(Math.sin(angle) * 127)], index * 2);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('aBloom', new THREE.BufferAttribute(bloom, 3));
  geometry.setAttribute('aFirColor', new THREE.BufferAttribute(firColor, 4, true));
  geometry.setAttribute('aBloomColor', new THREE.BufferAttribute(bloomColor, 3, true));
  geometry.setAttribute('aBloomStyle', new THREE.BufferAttribute(bloomStyle, 3, true));
  geometry.setAttribute('aStyle', new THREE.BufferAttribute(style, 3, true));
  geometry.setAttribute('aPhase', new THREE.BufferAttribute(phase, 2, true));
  return geometry;
}

const particleVertex = `
  uniform float uSpread, uBloomFit, uPixelRatio, uHand, uSwirl, uDensityGain;
  uniform vec2 uFinger, uFirTurn, uBloomTurn, uBloomTilt, uWind, uShimmer, uClipScale;
  uniform vec3 uNeedleLow, uNeedleHigh, uMetal, uOrnament, uBloomTint;
  uniform float uFestive;
  attribute vec3 aBloom, aBloomColor, aBloomStyle, aStyle;
  attribute vec4 aFirColor;
  attribute vec2 aPhase;
  varying vec3 vColor;
  varying float vAlpha, vGlint, vBauble;

  vec2 turn(vec2 p, vec2 basis) {
    return vec2(basis.x * p.x - basis.y * p.y, basis.y * p.x + basis.x * p.y);
  }

  void main() {
    vec2 fir = turn(position.xz, uFirTurn);
    vec2 flower = turn(aBloom.xy, uBloomTurn);
    flower.y = dot(vec2(flower.y, -aBloom.z), uBloomTilt);
    vec2 p = mix(vec2(fir.x, position.y - fir.y * 0.135), flower * uBloomFit, uSpread);
    p += turn(aPhase, uWind) * uSwirl;
    vec2 delta = p - uFinger;
    float hover = max(0.0, 1.0 - 0.98 * dot(delta, delta));
    hover *= hover * uHand;
    p += delta * hover * (0.34 + 0.16 * uSpread);

    float shimmer = 0.82 + 0.18 * dot(aPhase, uShimmer);
    float front = clamp(0.87 + fir.y * 0.22, 0.47, 1.15);
    float role = aFirColor.w;
    float needle = clamp((aFirColor.g - 0.38) * 1.78, 0.0, 1.0);
    vec3 firTint = mix(uNeedleLow, uNeedleHigh, needle);
    vec3 metalTint = mix(uMetal, vec3(1.0, 0.96, 0.82), aFirColor.b * 0.38);
    vec3 ornamentTint = mix(uOrnament, vec3(1.0, 0.93, 0.79), aFirColor.g * 0.38);
    firTint = mix(firTint, metalTint, step(.10, role));
    firTint = mix(firTint, ornamentTint, step(.30, role));
    firTint = mix(firTint, aFirColor.rgb * (1.0 - uFestive * vec3(0.0, .54, .58)), step(.50, role));
    firTint = mix(firTint, mix(metalTint, vec3(1.0, .96, .89), .82), step(.70, role));
    float heroBauble = step(.90, role) * (1.0 - smoothstep(.16, .64, uSpread));
    firTint = mix(firTint, aFirColor.rgb, heroBauble * (.49 + .51 * uFestive));
    vec3 flowerTint = min(vec3(1.0), aBloomColor * (0.61 + uBloomTint * 0.61));
    vColor = mix(firTint, flowerTint, uSpread) + hover * vec3(0.34, 0.24, 0.13);
    float extraLight = (1.0 - step(.10, role)) * uFestive * .17;
    vAlpha = min(1.0, (mix((aStyle.y + extraLight) * front, aBloomStyle.y, uSpread) * shimmer + hover * 0.10) * uDensityGain);
    vGlint = mix(aStyle.z, aBloomStyle.z, uSpread);
    vBauble = heroBauble;
    float size = mix(aStyle.x, aBloomStyle.x, uSpread) * 8.0 + heroBauble * aStyle.x * (16.0 + 14.0 * uFestive);
    gl_PointSize = max(1.0, (size * (0.96 + shimmer * 0.16 + hover * 0.42) + vGlint * 2.125 * uSwirl) * uPixelRatio);
    gl_Position = vec4(p * uClipScale, 0.0, 1.0);
  }
`;

const pointFragment = `
  uniform sampler2D uPointSprite;
  varying vec3 vColor;
  varying float vAlpha, vGlint, vBauble;
  void main() {
    vec3 stamp = texture2D(uPointSprite, gl_PointCoord).rgb;
    vec3 tint = mix(vColor, vec3(1.0, 0.96, 0.83), stamp.b * vGlint);
    float opacity = stamp.r + stamp.g * vGlint;
    if (vBauble > .15) {
      vec2 uv = gl_PointCoord * 2.0 - 1.0;
      float radius2 = dot(uv, uv);
      float sphere = (1.0 - smoothstep(.68, .87, radius2));
      float highlight = 1.0 - smoothstep(.0, .28, length(uv + vec2(.30, .32)));
      vec3 enamel = vColor * (.74 + .26 * (1.0 - radius2)) + highlight * vec3(.33, .29, .23);
      tint = mix(tint, enamel, vBauble);
      opacity = mix(opacity, sphere * .94 + stamp.r * .13, vBauble);
    }
    gl_FragColor = vec4(tint, vAlpha * opacity);
  }
`;

function makeSnow() {
  const random = randomGenerator(550172);
  const count = 350;
  const position = new Float32Array(count * 3);
  const motion = new Float32Array(count * 3);
  const tint = new Float32Array(count * 3);
  const snowColors = [color(0xd5f0cc), color(0xfde6b8), color(0x9fd4b3)];
  for (let index = 0; index < count; index++) {
    const seed = random();
    const star = index % 17 === 0;
    const foreground = random() > 0.95;
    position.set([random() * 2 - 1, random() * 2 - 1, -2 + random() * 4], index * 3);
    motion.set([star ? -seed : seed, star ? 4.0 + random() * 4.0 : foreground ? 2 + random() * 2.6 : 0.7 + random() * 1.4, star ? .50 : foreground ? 0.23 : 0.15 + random() * 0.39], index * 3);
    tint.set(star ? cream : snowColors[Math.floor(random() * snowColors.length)], index * 3);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(position, 3));
  geometry.setAttribute('aMotion', new THREE.BufferAttribute(motion, 3));
  geometry.setAttribute('aTint', new THREE.BufferAttribute(tint, 3));
  return geometry;
}

const snowVertex = `
  uniform float uTime, uPixelRatio;
  attribute vec3 aMotion, aTint;
  varying vec3 vColor;
  varying float vAlpha, vGlint, vBauble;
  void main() {
    float stars = 1.0 - step(0.0, aMotion.x);
    float y = mix(mod(position.y + 1.0 - uTime * (0.025 + aMotion.x * 0.043), 2.0) - 1.0, position.y, stars);
    float x = position.x + 0.037 * sin(uTime * 0.27 + aMotion.x * 12.0) * (1.0 - stars);
    float edge = 1.0 - smoothstep(0.86, 1.0, max(abs(x), abs(y)));
    gl_PointSize = max(1.0, aMotion.y * uPixelRatio);
    gl_Position = vec4(x, y, 0.0, 1.0);
    vColor = aTint;
    float twinkle = 0.70 + 0.30 * sin(uTime * (0.76 + stars * 0.84) + aMotion.x * 13.0);
    vAlpha = edge * aMotion.z * mix(twinkle, twinkle * twinkle, stars);
    vGlint = stars * 0.85;
    vBauble = 0.0;
  }
`;

function makeRibbon() {
  const positions = [];
  const strand = [];
  const indices = [];
  const segments = 360;
  const ribbons = 7;
  for (let lane = 0; lane < ribbons; lane++) {
    const offset = (lane / (ribbons - 1) - .5) * 2;
    const first = positions.length / 3;
    for (let index = 0; index <= segments; index++) {
      const progress = index / segments;
      const t = .040 + progress * .922;
      const wave = Math.sin(progress * 25 + lane * .64);
      const angle = t * TAU * 4.12 + .32 + offset * .16 + wave * .036;
      const width = treeWidth(t) * (1.043 + offset * .052 + Math.sin(angle * 2.36) * .046 + wave * .020);
      const y = FIR_BASE + t * FIR_HEIGHT + .09 + offset * (.098 - .032 * t) + wave * .030;
      const thickness = (.010 + .012 * Math.abs(offset)) * (1 - .51 * t);
      positions.push(Math.cos(angle) * width, y - thickness, Math.sin(angle) * width);
      positions.push(Math.cos(angle) * width, y + thickness, Math.sin(angle) * width);
      strand.push(-1, progress, offset, 1, progress, offset);
      if (index < segments) {
        const i = first + index * 2;
        indices.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aStrand', new THREE.Float32BufferAttribute(strand, 3));
  geometry.setIndex(indices);
  return geometry;
}

const ribbonVertex = `
  uniform vec2 uFirTurn, uClipScale;
  attribute vec3 aStrand;
  varying vec3 vStrand;
  varying float vFacing;
  void main() {
    float x = uFirTurn.x * position.x - uFirTurn.y * position.z;
    float z = uFirTurn.y * position.x + uFirTurn.x * position.z;
    gl_Position = vec4(vec2(x, position.y - z * .135) * uClipScale, 0.0, 1.0);
    vStrand = aStrand;
    vFacing = clamp(.64 + z * .33, .24, 1.0);
  }
`;

const ribbonFragment = `
  uniform vec3 uMetal;
  uniform float uFestive, uSpread;
  varying vec3 vStrand;
  varying float vFacing;
  void main() {
    float distance = abs(vStrand.x);
    float edge = 1.0 - smoothstep(.02, 1.0, distance);
    float ends = smoothstep(0.0, .04, vStrand.y) * (1.0 - smoothstep(.91, 1.0, vStrand.y));
    float opacity = ((.32 + .49 * uFestive) - abs(vStrand.z) * .16) * edge * ends * vFacing;
    vec3 silk = mix(uMetal, vec3(1.0, .95, .89), .63 + uFestive * .27);
    gl_FragColor = vec4(silk, opacity * (1.0 - smoothstep(.02, .64, uSpread)));
  }
`;

const effectDuration = { fireworks: 3.2, meteor: 3.4, wish: 2.45 };
const effectColors = [color(0xffcc79), color(0xff8d85), color(0xa6f6d3), color(0xbbceff)];

function makeEffectGeometry(name) {
  const random = randomGenerator(13986);
  const positions = [];
  const velocities = [];
  const styles = [];
  const colors = [];
  const add = (x, y, vx, vy, gravity, delay, life, brightness, size, tint) => {
    positions.push(x, y, gravity);
    velocities.push(vx, vy);
    styles.push(delay, life, brightness, size);
    colors.push(...tint);
  };

  if (name === 'fireworks') {
    const anchors = [[-0.44, 0.39], [.43, .25], [.07, .65]];
    for (const [burst, [x, y]] of anchors.entries()) {
      for (let ray = 0; ray < 30; ray++) {
        const angle = TAU * ray / 30 + random() * 0.13;
        const speed = (.29 + .34 * random()) * (1 - burst * .025);
        const tint = mixColor(effectColors[burst], cream, random() * .57);
        const vx = Math.cos(angle) * speed;
        const vy = Math.sin(angle) * speed;
        for (let trail = 0; trail < 3; trail++) {
          add(x, y, vx, vy, 0.16, burst * .50 + trail * .042, 1.15 + random() * .33,
            trail === 0 ? 1 : .35, trail === 0 ? 3.6 + random() * 1.95 : 2.5, tint);
        }
      }
      add(x, y, 0, 0, 0, burst * .50, .46, .78, 20, cream);
    }
  } else if (name === 'meteor') {
    const paths = [[-0.72, .82], [.26, .99], [-.10, .71], [.56, .87], [.15, .95]];
    for (const [index, [x, y]] of paths.entries()) {
      const tint = effectColors[(index + 2) % effectColors.length];
      const vx = .80 + random() * .18;
      const vy = -.66 - random() * .13;
      for (let trail = 0; trail < 22; trail++) {
        const lag = trail * .020;
        const strength = 1 - trail / 23;
        add(x, y, vx, vy, .08, .32 * index + lag, .90, strength * .98,
          trail === 0 ? 10 : 4.8 * strength + 1, trail === 0 ? cream : tint);
      }
    }
  } else {
    for (let point = 0; point < 60; point++) {
      const angle = point * 2.39996323;
      const speed = .15 + random() * .24;
      const distance = .035 + random() * .13;
      const tint = mixColor(amber, cream, random() * .85);
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      add(dx * distance, dy * distance * .54, dx * speed, dy * speed * .42 + .20, -.13,
        random() * .46, .84 + random() * .64, .50 + random() * .46, 2.0 + random() * 4.8, tint);
    }
    add(0, 0, 0, 0, 0, 0, 1.8, .77, 25, cream);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('aVelocity', new THREE.Float32BufferAttribute(velocities, 2));
  geometry.setAttribute('aStyle', new THREE.Float32BufferAttribute(styles, 4));
  geometry.setAttribute('aTint', new THREE.Float32BufferAttribute(colors, 3));
  return geometry;
}

const effectVertex = `
  uniform float uElapsed, uPixelRatio, uMotion, uOriginY, uAspect;
  attribute vec2 aVelocity;
  attribute vec4 aStyle;
  attribute vec3 aTint;
  varying vec3 vColor;
  varying float vAlpha, vGlint, vBauble;

  void main() {
    vBauble = 0.0;
    float time = uElapsed - aStyle.x;
    if (time < 0.0 || time >= aStyle.y) {
      vColor = vec3(0.0);
      vAlpha = 0.0;
      vGlint = 0.0;
      gl_PointSize = 1.0;
      gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
      return;
    }

    float age = time / aStyle.y;
    float fade = smoothstep(0.0, 0.10, age) * (1.0 - smoothstep(0.20, 1.0, age));
    float travel = mix(0.34 + aStyle.x * 0.19, time, uMotion);
    vec2 offset = (aVelocity * travel - vec2(0.0, position.z * travel * travel));
    offset.x *= uAspect;
    vec2 p = position.xy + vec2(0.0, uOriginY) + offset;
    gl_Position = vec4(p, 0.0, 1.0);
    gl_PointSize = max(1.0, aStyle.w * (1.0 - age * 0.24) * uPixelRatio);
    vColor = aTint;
    vAlpha = fade * aStyle.z;
    vGlint = smoothstep(3.0, 9.0, aStyle.w) * (0.50 + aStyle.z * 0.48);
  }
`;

const spriteVertex = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const spriteFragment = `
  varying vec2 vUv;
  uniform sampler2D uSprite;
  uniform float uOpacity;
  uniform vec3 uAccent;
  void main() {
    vec4 stamp = texture2D(uSprite, vUv);
    gl_FragColor = vec4(stamp.rgb * (0.52 + uAccent * 0.48), stamp.a * uOpacity);
  }
`;

function bakeStamp(width, height, sample) {
  const bytes = new Uint8Array(width * height * 4);
  for (let row = 0; row < height; row++) {
    for (let column = 0; column < width; column++) {
      const x = (column + 0.5) / width * 2 - 1;
      const y = (row + 0.5) / height * 2 - 1;
      const pixels = sample(x, y);
      const index = (row * width + column) * 4;
      for (let channel = 0; channel < 4; channel++) {
        bytes[index + channel] = Math.round(clamp(pixels[channel]) * 255);
      }
    }
  }
  const texture = new THREE.DataTexture(bytes, width, height);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function pointStamp(x, y) {
  x = Math.abs(x);
  y = Math.abs(y);
  const radius = Math.hypot(x, y);
  const disk = (0.82 * Math.exp(-3.4 * radius ** 2) + 0.18 * Math.exp(-9 * radius ** 2)) * (1 - smoothstep(0.70, 1, radius));
  const ray = Math.exp(-19 * Math.min(x, y) - 2.5 * Math.max(x, y));
  return [disk, ray * (1 - smoothstep(0.72, 1, radius)) * 0.32, Math.exp(-13 * radius ** 2) * 0.43, 1];
}

const starPoints = Array.from({ length: 10 }, (_, index) => {
  const angle = Math.PI / 2 + index * Math.PI / 5;
  const radius = index % 2 === 0 ? .483 : .204;
  return [Math.cos(angle) * radius, Math.sin(angle) * radius];
});

function starStamp(x, y) {
  const radius = Math.hypot(x, y);
  const ax = Math.abs(x);
  const ay = Math.abs(y);
  let closest = 1;
  let jewel = 1;
  let inside = false;
  for (let index = 0; index < starPoints.length; index++) {
    const [x0, y0] = starPoints[index];
    const [x1, y1] = starPoints[(index + 1) % starPoints.length];
    const dx = x1 - x0;
    const dy = y1 - y0;
    const px = x - x0;
    const py = y - y0;
    if ((y0 > y) !== (y1 > y) && x < x0 + py * dx / dy) inside = !inside;
    const t = clamp((px * dx + py * dy) / (dx * dx + dy * dy));
    const dot = Math.round(t * 7) / 7;
    closest = Math.min(closest, Math.hypot(px - t * dx, py - t * dy));
    jewel = Math.min(jewel, Math.hypot(px - dot * dx, py - dot * dy));
  }
  const halo = Math.exp(-6.9 * radius ** 2) * .28 + Math.exp(-28 * radius ** 2) * .29;
  const line = Math.exp(-157 * closest) * .70;
  const diamonds = Math.exp(-190 * jewel) * 1.15;
  const silhouette = inside ? .09 + .24 * Math.exp(-16 * radius * radius) : 0;
  const rays = Math.max(Math.exp(-104 * ax - 6.4 * ay), Math.exp(-104 * ay - 5.8 * ax)) * .39;
  const light = clamp(line + diamonds + rays * .6 + silhouette);
  const opacity = (halo + line + diamonds + silhouette + rays) * (1 - smoothstep(.72, 1, radius));
  return [1, .58 + .38 * light, .21 + .63 * light, opacity];
}

function groundStamp(x, y) {
  const radius = Math.hypot(x, y);
  const haze = Math.exp(-4.8 * radius ** 2) * 0.23;
  const ringA = Math.exp(-80 * Math.abs(radius - 0.61)) * 0.19;
  const ringB = Math.exp(-115 * Math.abs(radius - 0.78)) * (0.12 + 0.055 * Math.sin(Math.atan2(y, x) * 42));
  const cell = Math.floor((x + 1) * 53) + Math.floor((y + 1) * 42) * 109;
  const random = Math.sin(cell * 87.4531) * 19271.330;
  const dot = Math.max(0, (random - Math.floor(random) - .908) * 6.4);
  const embers = dot * (1 - smoothstep(.21, 1, radius));
  return [0.88 + embers * .15, .41 + embers * .64, .22 + embers * .44, (haze + ringA + ringB + embers) * (1 - smoothstep(0.87, 1, radius))];
}

function shader(options) {
  return new THREE.ShaderMaterial({
    ...options, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false,
    toneMapped: false
  });
}

function softwareRenderer(renderer) {
  const context = renderer.getContext();
  const info = context.getExtension('WEBGL_debug_renderer_info');
  return info && /swiftshader|llvmpipe|softpipe|software|warp/i.test(context.getParameter(info.UNMASKED_RENDERER_WEBGL));
}

function setAngle(vector, angle) {
  vector.set(Math.cos(angle), Math.sin(angle));
}

export class ChristmasParticles {
  constructor({ canvas, stage = canvas, count = DEFAULT_COUNT, onFrame = null }) {
    this.renderer = new THREE.WebGLRenderer({
      canvas, alpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance'
    });
    this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    this.camera = new THREE.OrthographicCamera(-3, 3, 3, -3, 0.1, 30);
    this.camera.position.z = 9;
    this.canvas = canvas;
    this.stage = stage;
    this.onFrame = onFrame;
    this.assets = [];
    this.textures = [bakeStamp(31, 31, pointStamp), bakeStamp(129, 129, starStamp), bakeStamp(193, 81, groundStamp)];
    this.reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    this.control = { tension: 0, detected: false, x: 0.5, y: 0.5 };
    this.pointer = { active: false, x: 0.5, y: 0.5 };
    this.spread = 0;
    this.rotation = -0.42;
    this.speed = 0;
    this.time = 0;
    this.lastTime = 0;
    this.effectTime = 0;
    this.pointerWeight = 0;
    this.finger = new THREE.Vector2();
    this.bounds = new THREE.Vector2();
    this.inputWidth = 0;
    this.width = 0;
    this.height = 0;
    this.software = softwareRenderer(this.renderer);
    this.density = Number.isFinite(count) ? clamp(Math.round(count), 5000, 20000) : DEFAULT_COUNT;
    this.quality = 0;
    this.qualityStart = 0;
    this.qualityFrames = 0;
    this.slowFrames = 0;
    this.fastWindows = 0;
    this.paused = false;
    this.disposed = false;
    this.pendingResize = false;
    this.dirty = true;
    this.currentPalette = paletteVectors('noel');
    this.paletteTarget = paletteVectors('noel');
    this.theme = 'noel';
    this.themeChanging = false;

    const pointSprite = { value: this.textures[0] };
    const pixelRatio = { value: 1 };
    const [needleLow, needleHigh, metal, ornament, bloomTint] = this.currentPalette;
    this.particleUniforms = {
      uPointSprite: pointSprite, uPixelRatio: pixelRatio, uFinger: { value: this.finger },
      uFirTurn: { value: new THREE.Vector2() }, uBloomTurn: { value: new THREE.Vector2() },
      uBloomTilt: { value: new THREE.Vector2() }, uWind: { value: new THREE.Vector2() },
      uShimmer: { value: new THREE.Vector2() }, uClipScale: { value: new THREE.Vector2() },
      uDensityGain: { value: 1 }, uBloomFit: { value: 1 }, uHand: { value: 0 },
      uSpread: { value: 0 }, uSwirl: { value: 0 },
      uNeedleLow: { value: needleLow }, uNeedleHigh: { value: needleHigh },
      uMetal: { value: metal }, uOrnament: { value: ornament }, uBloomTint: { value: bloomTint }, uFestive: { value: 1 }
    };
    this.snowUniforms = { uTime: { value: 0 }, uPixelRatio: pixelRatio, uPointSprite: pointSprite };
    this.groundOpacity = { value: 1 };
    this.starOpacity = { value: 1 };
    this.ground = this.add(new THREE.Mesh(
      new THREE.PlaneGeometry(4.28, 1.06),
      shader({ uniforms: { uSprite: { value: this.textures[2] }, uOpacity: this.groundOpacity, uAccent: { value: metal } }, vertexShader: spriteVertex, fragmentShader: spriteFragment })
    ), 0);
    this.ground.position.set(0, FIR_BASE - 0.28, -0.5);
    this.add(new THREE.Points(
      makeSnow(), shader({ uniforms: this.snowUniforms, vertexShader: snowVertex, fragmentShader: pointFragment })
    ), 1);
    const { uFirTurn, uClipScale, uMetal, uFestive, uSpread } = this.particleUniforms;
    this.ribbon = this.add(new THREE.Mesh(makeRibbon(), shader({
      uniforms: { uFirTurn, uClipScale, uMetal, uFestive, uSpread },
      vertexShader: ribbonVertex, fragmentShader: ribbonFragment, side: THREE.DoubleSide, forceSinglePass: true
    })), 2);
    this.particles = this.add(new THREE.Points(
      makeGeometry(this.density),
      shader({ uniforms: this.particleUniforms, vertexShader: particleVertex, fragmentShader: pointFragment })
    ), 3);
    this.star = this.add(new THREE.Mesh(
      new THREE.PlaneGeometry(1.56, 1.56),
      shader({ uniforms: { uSprite: { value: this.textures[1] }, uOpacity: this.starOpacity, uAccent: { value: metal } }, vertexShader: spriteVertex, fragmentShader: spriteFragment })
    ), 4);
    this.star.position.set(0, STAR_Y, 1.4);
    this.effects = Object.fromEntries(Object.keys(effectDuration).map((name) => {
      const uniforms = {
        uPointSprite: pointSprite, uPixelRatio: pixelRatio, uElapsed: { value: 0 },
        uMotion: { value: 1 }, uOriginY: { value: 0 }, uAspect: { value: 1 }
      };
      const points = this.add(new THREE.Points(makeEffectGeometry(name), shader({
        uniforms, vertexShader: effectVertex, fragmentShader: pointFragment
      })), 5);
      points.visible = false;
      return [name, { points, uniforms, start: 0 }];
    }));
    this.effectList = Object.entries(this.effects);
    this.effectPlaying = false;

    this.frame = 0;
    this.tick = this.tick.bind(this);
    this.resize = this.resize.bind(this);
    this.resizeObserver = new ResizeObserver(this.resize);
    this.resizeObserver.observe(stage);
    this.resize();
    this.frame = requestAnimationFrame(this.tick);
  }

  add(object, order) {
    object.renderOrder = order;
    object.frustumCulled = false;
    this.scene.add(object);
    this.assets.push(object);
    return object;
  }

  resize() {
    if (this.paused) {
      // Keep the last composited frame while a dialog covers the scene.
      this.pendingResize = true;
      return;
    }
    const { width: stageWidth, height } = this.stage.getBoundingClientRect();
    if (!stageWidth || !height) return;
    // The stage may be much wider than the fir or flower. Keep the software
    // renderer from presenting empty transparent margins every frame.
    const crop = this.software && this.stage !== this.canvas;
    const width = crop ? Math.min(stageWidth, height * 0.94) : stageWidth;
    if (crop) {
      this.canvas.style.width = width + 'px';
      this.canvas.style.left = (stageWidth - width) / 2 + 'px';
      this.canvas.style.right = 'auto';
    }
    this.width = width;
    this.height = height;
    const aspect = width / height;
    const halfHeight = Math.max(2.67, 1.89 / (stageWidth / height));
    const halfWidth = halfHeight * aspect;
    this.camera.left = -halfWidth;
    this.camera.right = halfWidth;
    this.camera.top = halfHeight;
    this.camera.bottom = -halfHeight;
    this.camera.updateProjectionMatrix();
    this.bounds.set(halfWidth, halfHeight);
    this.inputWidth = halfHeight * stageWidth / height;
    this.particleUniforms.uClipScale.value.set(1 / halfWidth, 1 / halfHeight);
    this.particleUniforms.uBloomFit.value = Math.min(1, halfWidth * 0.93 / 2.38);
    this.applyQuality();
  }

  applyQuality() {
    if (!this.width || !this.height) return;
    const area = this.width * this.height;
    const pixelBudget = this.software ? 425000 : 1300000;
    const scaleLimit = this.software ? 0.96 : 1.45;
    const nativeScale = Math.min(devicePixelRatio || 1, scaleLimit, Math.sqrt(pixelBudget / area));
    const pixelRatio = Math.max(0.50, nativeScale * 0.84 ** this.quality);
    this.renderer.setDrawingBufferSize(this.width, this.height, pixelRatio);
    this.particleUniforms.uPixelRatio.value = pixelRatio * clamp(this.height / 530, 0.79, 1.14);

    this.visibleCount = Math.max(5000, Math.round(this.density * 0.87 ** this.quality));
    this.particles.geometry.setDrawRange(0, this.visibleCount);
    this.particleUniforms.uDensityGain.value = (this.density / this.visibleCount) ** 0.46;
    this.dirty = true;
  }

  tuneQuality(now, frameMs) {
    if (!this.qualityStart) this.qualityStart = now;
    this.qualityFrames++;
    if (frameMs > 22) this.slowFrames++;
    const elapsed = now - this.qualityStart;
    if (elapsed < 1450) return;

    const average = elapsed / this.qualityFrames;
    const struggling = average > 22 || this.slowFrames > this.qualityFrames * 0.33;
    if (struggling && this.quality < 3) {
      this.quality += 1;
      this.fastWindows = 0;
      this.applyQuality();
    } else if (average < 18 && this.slowFrames < this.qualityFrames * 0.1) {
      this.fastWindows++;
      if (this.quality > 0 && this.fastWindows >= 5) {
        this.quality--;
        this.fastWindows = 0;
        this.applyQuality();
      }
    } else {
      this.fastWindows = 0;
    }
    this.qualityStart = now;
    this.qualityFrames = 0;
    this.slowFrames = 0;
  }

  setControl({ tension = 0, detected = false, x = 0.5, y = 0.5 } = {}) {
    this.control = { tension: clamp(tension), detected, x: clamp(x), y: clamp(y) };
  }

  point({ x = 0.5, y = 0.5, active = true } = {}) {
    this.pointer = { x: clamp(x), y: clamp(y), active };
  }

  setTheme(name) {
    if (!Object.hasOwn(palette, name)) return false;
    if (name !== this.theme) {
      this.theme = name;
      this.paletteTarget = paletteVectors(name);
      this.themeChanging = true;
      this.dirty = true;
    }
    return true;
  }

  playEffect(name) {
    if (!Object.hasOwn(this.effects, name) || this.disposed) return false;
    const effect = this.effects[name];
    effect.start = this.effectTime;
    effect.points.visible = true;
    this.effectPlaying = true;
    this.dirty = true;
    return true;
  }

  advanceTheme(dt, quiet) {
    if (!this.themeChanging) return false;
    this.themeChanging = false;
    const amount = quiet ? 1 : 1 - Math.exp(-dt * 11);
    const festive = this.particleUniforms.uFestive;
    const target = this.theme === 'noel' ? 1 : 0;
    festive.value += (target - festive.value) * amount;
    if (Math.abs(festive.value - target) > .006) this.themeChanging = true;
    else festive.value = target;
    for (const [index, shade] of this.currentPalette.entries()) {
      const goal = this.paletteTarget[index];
      shade.lerp(goal, amount);
      if (shade.distanceToSquared(goal) > 0.00012) this.themeChanging = true;
      else shade.copy(goal);
    }
    return true;
  }

  advanceEffects(dt, quiet) {
    if (!this.effectPlaying) return false;
    this.effectTime += dt;
    this.effectPlaying = false;
    const starY = THREE.MathUtils.lerp(STAR_Y, -0.027, this.spread) / this.bounds.y;
    for (const [name, { points, uniforms, start }] of this.effectList) {
      if (!points.visible) continue;
      const elapsed = this.effectTime - start;
      points.visible = elapsed < effectDuration[name];
      this.effectPlaying ||= points.visible;
      uniforms.uElapsed.value = elapsed;
      uniforms.uMotion.value = quiet ? 0 : 1;
      uniforms.uAspect.value = clamp(this.height / this.width, .75, 1.2);
      uniforms.uOriginY.value = name === 'wish' ? Math.min(.60, starY) : 0;
    }
    return true;
  }

  setPaused(value) {
    const paused = Boolean(value);
    if (this.disposed || this.paused === paused) return;
    this.paused = paused;
    if (paused) {
      cancelAnimationFrame(this.frame);
      this.frame = 0;
      return;
    }
    this.lastTime = 0;
    this.qualityStart = 0;
    this.qualityFrames = 0;
    this.slowFrames = 0;
    if (this.pendingResize) {
      this.pendingResize = false;
      this.resize();
    }
    this.frame = requestAnimationFrame(this.tick);
  }

  tick(now) {
    this.frame = 0;
    if (this.paused || this.disposed) return;
    const frameMs = now - (this.lastTime || now - 16.67);
    const dt = Math.min(0.05, frameMs / 1000);
    this.lastTime = now;
    const quiet = this.reducedMotion.matches;
    if (!quiet) this.tuneQuality(now, frameMs);
    const previousSpread = this.spread;
    const previousWeight = this.pointerWeight;
    const previousFingerX = this.finger.x;
    const previousFingerY = this.finger.y;
    const { tension, detected } = this.control;
    const targetSpread = smoothstep(0.32, 0.66, tension);
    // Standard 0.1 easing per 60 Hz frame, with the same timing on different refresh rates.
    const easing = quiet ? 0.19 : 1 - 0.9 ** (dt * 60);
    this.spread += (targetSpread - this.spread) * easing;
    const fist = detected ? 1 - smoothstep(0.20, 0.36, tension) : 0;
    const speed = quiet ? 0 : 0.19 + fist * 3.40 - this.spread * 0.12;
    this.speed += (speed - this.speed) * (1 - 0.88 ** (dt * 60));
    this.rotation = (this.rotation + this.speed * dt) % (TAU * 1000);
    if (!quiet) this.time += dt;

    const input = detected ? this.control : this.pointer;
    const focus = detected || this.pointer.active ? 1 : 0;
    this.pointerWeight += (focus - this.pointerWeight) * easing;
    this.finger.x += ((input.x * 2 - 1) * this.inputWidth - this.finger.x) * 0.22;
    this.finger.y += ((1 - input.y * 2) * this.bounds.y - this.finger.y) * 0.22;

    const paletteMoving = this.advanceTheme(dt, quiet);
    const effectPlaying = this.advanceEffects(dt, quiet);
    const moving = Math.abs(previousSpread - this.spread) > 0.0002 || Math.abs(previousWeight - this.pointerWeight) > 0.0002
      || this.pointerWeight > 0.002 && Math.hypot(previousFingerX - this.finger.x, previousFingerY - this.finger.y) > 0.0004;
    if (!quiet || this.dirty || moving || paletteMoving || effectPlaying) {
      const uniforms = this.particleUniforms;
      uniforms.uSpread.value = this.spread;
      this.ribbon.visible = this.spread < .64;
      uniforms.uHand.value = this.pointerWeight;
      uniforms.uSwirl.value = Math.sin(Math.PI * this.spread) * 0.16;
      setAngle(uniforms.uFirTurn.value, this.rotation);
      setAngle(uniforms.uBloomTurn.value, this.rotation * 0.073);
      setAngle(uniforms.uBloomTilt.value, -0.14 + 0.07 * Math.sin(this.time * 0.45));
      setAngle(uniforms.uShimmer.value, this.time * 2.0);
      setAngle(uniforms.uWind.value, this.time * 1.78);
      this.snowUniforms.uTime.value = this.time;
      this.groundOpacity.value = 1 - this.spread * 0.74;
      this.starOpacity.value = 1 - this.spread * 0.38;
      this.star.position.y = THREE.MathUtils.lerp(STAR_Y, -0.027, this.spread);
      this.star.scale.setScalar(THREE.MathUtils.lerp(1, 0.91, this.spread) * (0.96 + 0.04 * Math.sin(this.time * 2.4) + 0.10 * fist));
      this.renderer.render(this.scene, this.camera);
      this.dirty = false;
    }
    this.frame = requestAnimationFrame(this.tick);
    this.onFrame?.({ spread: this.spread, tension, handDetected: detected });
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frame);
    this.resizeObserver.disconnect();
    for (const asset of this.assets) {
      asset.geometry.dispose();
      asset.material.dispose();
    }
    for (const texture of this.textures) texture.dispose();
    if (this.software && this.stage !== this.canvas) {
      this.canvas.style.width = '';
      this.canvas.style.left = '';
      this.canvas.style.right = '';
    }
    this.renderer.dispose();
  }
}
