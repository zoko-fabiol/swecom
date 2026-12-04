import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

export function setupStudioEnvironment(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envTarget = pmrem.fromScene(envScene, 0.04);
  scene.environment = envTarget.texture;
  envScene.dispose();
  return () => {
    envTarget.dispose();
    pmrem.dispose();
  };
}

function makeCanvas(w: number, h: number) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return { canvas, ctx: canvas.getContext('2d')! };
}

export function createConcreteTexture(repeatX = 4, repeatY = 4) {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#c8d0da';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const shade = 175 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgba(${shade},${shade + 4},${shade + 10},0.22)`;
    ctx.fillRect(x, y, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }

  ctx.strokeStyle = 'rgba(70,84,102,0.28)';
  ctx.lineWidth = 2;
  for (let y = 0; y <= 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  for (let x = 0; x <= 512; x += 256) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWoodCladdingTexture(repeatX = 2, repeatY = 2) {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#8b5e3c';
  ctx.fillRect(0, 0, 512, 512);
  const plankH = 32;
  for (let y = 0; y < 512; y += plankH) {
    const tone = (Math.random() - 0.5) * 18;
    ctx.fillStyle = `rgb(${139 + tone},${94 + tone * 0.7},${60 + tone * 0.5})`;
    ctx.fillRect(0, y, 512, plankH - 2);
    ctx.fillStyle = 'rgba(38,22,12,0.45)';
    ctx.fillRect(0, y + plankH - 2, 512, 2);
    for (let g = 0; g < 18; g++) {
      ctx.fillStyle = 'rgba(55,32,16,0.12)';
      ctx.fillRect(0, y + Math.random() * (plankH - 3), 512, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAsphaltPlazaTexture(repeatX = 6, repeatY = 6) {
  const { canvas, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = '#1b2636';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 22 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgba(${v},${v + 8},${v + 18},0.35)`;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = 'rgba(130,175,220,0.08)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createCurtainWallTexture() {
  const { canvas, ctx } = makeCanvas(512, 512);
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#0f2c4d');
  grad.addColorStop(0.5, '#194978');
  grad.addColorStop(1, '#0c2340');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Interior subtle room blocks behind glass
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const lit = (row + col) % 2 === 0;
      ctx.fillStyle = lit ? 'rgba(92, 198, 255, 0.20)' : 'rgba(255, 190, 118, 0.14)';
      ctx.fillRect(col * 128 + 8, row * 128 + 18, 112, 92);
    }
  }

  // Aluminum mullions
  ctx.fillStyle = '#2a3748';
  for (let x = 0; x <= 512; x += 64) {
    ctx.fillRect(x - 3, 0, 6, 512);
  }
  for (let y = 0; y <= 512; y += 128) {
    ctx.fillRect(0, y - 5, 512, 10);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGlowSpriteTexture(inner: string, outer: string) {
  const { canvas, ctx } = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.35, outer);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(canvas);
}

/**
 * Builds a realistic 3D RJ45 Cat6A / Fiber-hybrid plug pointing along -Y (downward)
 * with crystal polycarbonate body, 8 gold-plated contacts, locking clip, orange boot, and status LED.
 */
export function buildRealisticRJ45Plug(scale = 1) {
  const plug = new THREE.Group();

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xcce8ff,
    roughness: 0.06,
    metalness: 0.08,
    transmission: 0.65,
    transparent: true,
    opacity: 0.82,
    ior: 1.52,
    clearcoat: 1,
  });

  const shieldMat = new THREE.MeshStandardMaterial({
    color: 0x8ea4ba,
    metalness: 0.92,
    roughness: 0.22,
  });

  const bootMat = new THREE.MeshStandardMaterial({
    color: 0x162336,
    roughness: 0.48,
    metalness: 0.35,
  });

  const accentCollarMat = new THREE.MeshStandardMaterial({
    color: 0xd96e26,
    roughness: 0.32,
    metalness: 0.55,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffc845,
    metalness: 0.98,
    roughness: 0.14,
  });

  // Main smoke-crystal RJ45 housing
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.28), crystalMat);
  body.position.y = -0.08;
  plug.add(body);

  // Metallic STP shielding collar around upper body
  const shield = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.24, 0.3), shieldMat);
  shield.position.y = 0.08;
  plug.add(shield);

  // Tapered plug tip entering straight into port
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.26, 0.23), crystalMat);
  nose.position.y = -0.48;
  plug.add(nose);

  // 8 gold-plated brass contact pins
  for (let i = 0; i < 8; i++) {
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.2, 0.04), goldMat);
    pin.position.set(-0.122 + i * 0.035, -0.48, 0.1);
    plug.add(pin);
  }

  // Locking retention clip on back
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 0.045), crystalMat);
  clip.position.set(0, -0.05, -0.155);
  clip.rotation.x = -0.14;
  plug.add(clip);

  // Sleek dark anodized strain-relief boot + copper-amber ring
  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.21, 0.44, 20), bootMat);
  boot.position.y = 0.4;
  plug.add(boot);

  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.07, 20), accentCollarMat);
  ring.position.y = 0.21;
  plug.add(ring);

  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x1a3552,
    emissive: 0x000000,
    emissiveIntensity: 0,
    roughness: 0.2,
  });
  const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.016, 8, 24), ledMat);
  ledRing.rotation.x = Math.PI / 2;
  ledRing.position.y = 0.56;
  plug.add(ledRing);

  plug.scale.set(scale, scale, scale);
  return { plug, ledMat };
}

export function createBrushedMetalTexture(baseHex = '#1a2636') {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y++) {
    const delta = (Math.random() - 0.5) * 26;
    ctx.fillStyle = delta > 0 ? `rgba(255,255,255,${(delta / 255).toFixed(3)})` : `rgba(0,0,0,${(-delta / 255).toFixed(3)})`;
    ctx.fillRect(0, y, 256, 1);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createServerVentTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#0e1724';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 8; y < 256; y += 16) {
    const offset = ((y / 16) % 2) * 8;
    for (let x = 6 + offset; x < 252; x += 16) {
      ctx.fillStyle = '#03060b';
      ctx.beginPath();
      ctx.arc(x, y, 4.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(180,210,240,0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBraidedCableTexture(colorA = '#062759', colorB = '#124a9c', repeatX = 18, repeatY = 2) {
  const { canvas, ctx } = makeCanvas(128, 128);
  ctx.fillStyle = colorA;
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = colorB;
  ctx.lineWidth = 5;
  for (let i = -128; i < 256; i += 14) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 128, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(i + 128, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  ctx.fillRect(0, 26, 128, 8);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Realistic LC Fiber Optic / SFP+ Transceiver Plug pointing along +Z (inserted in -Z)
 */
export function buildFiberLcPlug(bootColorHex = 0x1aa8f0, scale = 1) {
  const lc = new THREE.Group();
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x162436, roughness: 0.35, metalness: 0.45 });
  const clipMat = new THREE.MeshStandardMaterial({ color: bootColorHex, roughness: 0.35, metalness: 0.2 });
  const ferruleMat = new THREE.MeshStandardMaterial({ color: 0xd9e6f2, metalness: 0.8, roughness: 0.2 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.16), housingMat);
  body.position.z = 0.04;
  const latch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.11), clipMat);
  latch.position.set(0, 0.052, 0.03);
  const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 0.14, 12), clipMat);
  boot.rotation.x = Math.PI / 2;
  boot.position.z = 0.17;
  const collar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.075, 0.04), ferruleMat);
  collar.position.z = -0.04;

  lc.add(body, latch, boot, collar);
  lc.scale.set(scale, scale, scale);
  return lc;
}

export function createStuccoTexture(baseHex = '#dde4ec') {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const dark = Math.random() > 0.5;
    ctx.fillStyle = dark ? 'rgba(30,45,65,0.045)' : 'rgba(255,255,255,0.07)';
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGrassTexture() {
  const { canvas, ctx } = makeCanvas(256, 256);
  ctx.fillStyle = '#3d6b4c';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const shades = ['#2f583d', '#497a58', '#568a64', '#365e44'];
    ctx.fillStyle = shades[i % shades.length];
    ctx.fillRect(x, y, 2, 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
