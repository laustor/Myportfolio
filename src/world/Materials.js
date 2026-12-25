import * as THREE from 'three';
import { configureCanvasTexture } from './TextAndCanvas.js';

/**
 * Shared warm desert/sunset low-poly palette, procedural matcap textures,
 * subtle sand grain canvas textures, and zero-crash external asset helpers.
 */

export const PALETTE = {
  skyTop: 0x3b2c52,
  skyMid: 0xe68462,
  skyBottom: 0xf9c996,
  fog: 0xefb485,

  sandLight: 0xedb88b,
  sandBase: 0xe39e6e,
  sandDark: 0xc97b4b,
  terracotta: 0xb95f3f,
  mesaDark: 0x8f4638,
  mesaLight: 0xcd714c,

  roadBase: 0x342f34,
  roadEdge: 0xf5e9da,
  roadCenter: 0xffbe0b,

  charcoal: 0x262226,
  slate: 0x3d3840,
  cream: 0xfaf2e8,

  carBody: 0xf25c3b,
  carAccent: 0xffbe0b,
  carDark: 0x232026,
  carGlass: 0x80d8f7,

  cactus: 0x4b8f64,
  cactusDark: 0x356948,
  bush: 0x769f54,
  rock: 0x9c8270,
  wood: 0x7a4e36,
  woodLight: 0xa46c48,

  teal: 0x2ec4b6,
  gold: 0xffbe0b,
  coral: 0xef476f,
  purple: 0x7c5cff,
};

/**
 * Generate a stylized low-poly warm matcap texture procedurally.
 * Keeps bundle size tiny and guarantees zero broken external textures.
 */
export function createMatcapTexture(highlightHex, midHex, shadowHex) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Base fill
  ctx.fillStyle = shadowHex;
  ctx.fillRect(0, 0, size, size);

  // Soft sphere shading offset toward upper-left warm sun
  const grad = ctx.createRadialGradient(
    size * 0.36,
    size * 0.3,
    size * 0.04,
    size * 0.5,
    size * 0.52,
    size * 0.56
  );
  grad.addColorStop(0, highlightHex);
  grad.addColorStop(0.45, midHex);
  grad.addColorStop(1, shadowHex);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();

  // Subtle warm rim bounce from sand ground at the bottom
  const rimGrad = ctx.createRadialGradient(
    size * 0.5,
    size * 0.92,
    size * 0.02,
    size * 0.5,
    size * 0.92,
    size * 0.35
  );
  rimGrad.addColorStop(0, 'rgba(255, 200, 145, 0.35)');
  rimGrad.addColorStop(1, 'rgba(255, 200, 145, 0.0)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Tileable warm desert sand texture with gentle ripple lines & speckles.
 */
export function createSandTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e5a474';
  ctx.fillRect(0, 0, size, size);

  // Gentle wind ripples
  for (let y = 0; y < size; y += 16) {
    const grad = ctx.createLinearGradient(0, y, 0, y + 16);
    grad.addColorStop(0, 'rgba(255, 224, 188, 0.08)');
    grad.addColorStop(0.5, 'rgba(170, 92, 52, 0.09)');
    grad.addColorStop(1, 'rgba(255, 224, 188, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= size; x += 32) {
      const wave = Math.sin((x / size) * Math.PI * 2 + y * 0.05) * 4;
      ctx.lineTo(x, y + wave);
    }
    ctx.lineTo(size, y + 16);
    ctx.lineTo(0, y + 16);
    ctx.closePath();
    ctx.fill();
  }

  // Subtle mineral speckles
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 1.6 + 0.4;
    ctx.fillStyle =
      Math.random() > 0.48
        ? 'rgba(255, 238, 210, 0.16)'
        : 'rgba(140, 72, 42, 0.12)';
    ctx.fillRect(x, y, r, r);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  return configureCanvasTexture(tex);
}

/**
 * Striped stunt ramp texture with bold directional chevrons.
 */
export function createRampTexture() {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#2d2830';
  ctx.fillRect(0, 0, w, h);

  // Side safety stripes
  ctx.fillStyle = '#ffbe0b';
  ctx.fillRect(0, 0, 22, h);
  ctx.fillRect(w - 22, 0, 22, h);

  // Chevrons pointing upward (forward)
  ctx.strokeStyle = '#ff8c42';
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let y = 70; y < h; y += 92) {
    ctx.beginPath();
    ctx.moveTo(54, y + 36);
    ctx.lineTo(w / 2, y - 14);
    ctx.lineTo(w - 54, y + 36);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return configureCanvasTexture(tex);
}

/**
 * Soft radial sprite texture for dust puffs and turbo flames.
 */
export function createSoftParticleTexture() {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    2,
    size / 2,
    size / 2,
    size / 2
  );
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.65)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/**
 * Crate / wood panel texture for playground destructible stack.
 */
export function createCrateTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#c88753';
  ctx.fillRect(0, 0, size, size);

  // Outer frame
  ctx.strokeStyle = '#7c4824';
  ctx.lineWidth = 22;
  ctx.strokeRect(11, 11, size - 22, size - 22);

  // Diagonal brace
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.moveTo(22, 22);
  ctx.lineTo(size - 22, size - 22);
  ctx.stroke();

  // Horizontal slat lines
  ctx.strokeStyle = 'rgba(90, 48, 20, 0.35)';
  ctx.lineWidth = 3;
  for (let y = 64; y < size; y += 64) {
    ctx.beginPath();
    ctx.moveTo(22, y);
    ctx.lineTo(size - 22, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureCanvasTexture(tex);
}

/**
 * Wooden bowling lane texture.
 */
export function createBowlingLaneTexture() {
  const w = 256;
  const h = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e5be91';
  ctx.fillRect(0, 0, w, h);

  // Alternating plank strips
  const plankCount = 12;
  const pw = w / plankCount;
  for (let i = 0; i < plankCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,235,205,0.22)' : 'rgba(165,105,60,0.12)';
    ctx.fillRect(i * pw, 0, pw, h);
  }

  // Gutters
  ctx.fillStyle = '#3a3235';
  ctx.fillRect(0, 0, 18, h);
  ctx.fillRect(w - 18, 0, 18, h);

  // Foul line
  ctx.fillStyle = '#ef476f';
  ctx.fillRect(18, h - 180, w - 36, 12);

  // Guide arrows
  ctx.fillStyle = '#262226';
  for (let i = 0; i < 5; i++) {
    const cx = 48 + i * 40;
    const cy = h - 320 - Math.abs(i - 2) * 18;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22);
    ctx.lineTo(cx - 8, cy + 12);
    ctx.lineTo(cx + 8, cy + 12);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  return configureCanvasTexture(tex);
}

/**
 * Sky dome vertical gradient shader for warm desert sunset atmosphere.
 */
export function createSunsetSkyDome() {
  const geo = new THREE.SphereGeometry(260, 28, 18);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x2e2348) },
      midColor: { value: new THREE.Color(0xe07652) },
      bottomColor: { value: new THREE.Color(0xfcd098) },
      sunDir: { value: new THREE.Vector3(-0.56, 0.25, -0.78).normalize() },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 bottomColor;
      uniform vec3 sunDir;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y, 0.0, 1.0);
        vec3 col = mix(bottomColor, midColor, smoothstep(0.0, 0.28, h));
        col = mix(col, topColor, smoothstep(0.24, 0.85, h));
        // Soft glowing sunset disc
        float sunAmt = max(dot(dir, sunDir), 0.0);
        col += vec3(1.0, 0.84, 0.55) * pow(sunAmt, 24.0) * 0.55;
        col += vec3(1.0, 0.96, 0.85) * smoothstep(0.9965, 0.999, sunAmt) * 0.95;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * Shared library of reusable stylized materials.
 */
export function createMaterialLibrary() {
  const carMatcap = createMatcapTexture('#ff9c78', '#f25c3b', '#872518');
  const sandTex = createSandTexture();
  const rampTex = createRampTexture();

  return {
    sand: new THREE.MeshStandardMaterial({
      map: sandTex,
      roughness: 0.95,
      metalness: 0.0,
    }),
    road: new THREE.MeshStandardMaterial({
      color: PALETTE.roadBase,
      roughness: 0.88,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    carPaint: new THREE.MeshMatcapMaterial({
      matcap: carMatcap,
    }),
    carGold: new THREE.MeshStandardMaterial({
      color: PALETTE.carAccent,
      roughness: 0.35,
      metalness: 0.45,
      flatShading: true,
    }),
    carDark: new THREE.MeshStandardMaterial({
      color: PALETTE.carDark,
      roughness: 0.72,
      metalness: 0.2,
      flatShading: true,
    }),
    carGlass: new THREE.MeshStandardMaterial({
      color: PALETTE.carGlass,
      roughness: 0.15,
      metalness: 0.5,
      transparent: true,
      opacity: 0.78,
      flatShading: true,
    }),
    charcoal: new THREE.MeshStandardMaterial({
      color: PALETTE.charcoal,
      roughness: 0.78,
      metalness: 0.15,
      flatShading: true,
    }),
    cream: new THREE.MeshStandardMaterial({
      color: PALETTE.cream,
      roughness: 0.7,
      metalness: 0.05,
      flatShading: true,
    }),
    wood: new THREE.MeshStandardMaterial({
      color: PALETTE.wood,
      roughness: 0.88,
      flatShading: true,
    }),
    woodLight: new THREE.MeshStandardMaterial({
      color: PALETTE.woodLight,
      roughness: 0.82,
      flatShading: true,
    }),
    mesa: new THREE.MeshStandardMaterial({
      color: PALETTE.mesaLight,
      roughness: 0.92,
      flatShading: true,
    }),
    mesaDark: new THREE.MeshStandardMaterial({
      color: PALETTE.mesaDark,
      roughness: 0.95,
      flatShading: true,
    }),
    cactus: new THREE.MeshStandardMaterial({
      color: PALETTE.cactus,
      roughness: 0.85,
      flatShading: true,
    }),
    rock: new THREE.MeshStandardMaterial({
      color: PALETTE.rock,
      roughness: 0.92,
      flatShading: true,
    }),
    crate: new THREE.MeshStandardMaterial({
      map: createCrateTexture(),
      roughness: 0.85,
    }),
    ramp: new THREE.MeshStandardMaterial({
      map: rampTex,
      emissive: 0xff8c42,
      emissiveMap: rampTex,
      emissiveIntensity: 0.48,
      roughness: 0.42,
      metalness: 0.16,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
    lane: new THREE.MeshStandardMaterial({
      map: createBowlingLaneTexture(),
      roughness: 0.5,
      metalness: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  };
}
