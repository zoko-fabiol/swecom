import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  buildRealisticRJ45Plug,
  createAsphaltPlazaTexture,
  createBraidedCableTexture,
  createConcreteTexture,
  createCurtainWallTexture,
  createGrassTexture,
  createStuccoTexture,
  createWoodCladdingTexture,
  setupStudioEnvironment,
} from '../lib/threeTextures';

function buildRealisticTree(x: number, z: number, scale = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.92 });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.14 * scale, 1.35 * scale, 10), barkMat);
  trunk.position.y = 0.67 * scale;
  trunk.castShadow = true;
  tree.add(trunk);

  // Secondary branches for natural silhouette
  [
    { rx: 0.35, rz: 0.4, x: 0.14, y: 1.05, z: 0.08 },
    { rx: -0.3, rz: -0.45, x: -0.15, y: 1.0, z: -0.06 },
  ].forEach((br) => {
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * scale, 0.06 * scale, 0.6 * scale, 8), barkMat);
    branch.position.set(br.x * scale, br.y * scale, br.z * scale);
    branch.rotation.set(br.rx, 0, br.rz);
    branch.castShadow = true;
    tree.add(branch);
  });

  const foliageMats = [
    new THREE.MeshStandardMaterial({ color: 0x1e4d35, roughness: 0.88 }),
    new THREE.MeshStandardMaterial({ color: 0x296344, roughness: 0.85 }),
    new THREE.MeshStandardMaterial({ color: 0x347552, roughness: 0.85 }),
  ];

  // Layered multi-cluster canopy (no cartoon 3-ball look)
  const clusters = [
    { x: 0, y: 1.65, z: 0, r: 0.42 },
    { x: 0.32, y: 1.48, z: 0.18, r: 0.34 },
    { x: -0.3, y: 1.52, z: -0.14, r: 0.35 },
    { x: 0.14, y: 1.45, z: -0.28, r: 0.31 },
    { x: -0.18, y: 1.38, z: 0.28, r: 0.32 },
    { x: 0.05, y: 1.88, z: 0.05, r: 0.3 },
    { x: -0.24, y: 1.72, z: 0.12, r: 0.28 },
    { x: 0.26, y: 1.7, z: -0.1, r: 0.27 },
  ];
  clusters.forEach((c, idx) => {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(c.r * scale, 1), foliageMats[idx % foliageMats.length]);
    puff.position.set(c.x * scale, c.y * scale, c.z * scale);
    puff.rotation.set(idx * 0.6, idx * 0.9, idx * 0.4);
    puff.castShadow = true;
    puff.receiveShadow = true;
    tree.add(puff);
  });
  return tree;
}

interface WifiWaveGroup {
  origin: THREE.Vector3;
  rings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[];
}

function createWifiEmitter(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  colorHex: number,
  maxRadius: number
): WifiWaveGroup {
  const group: WifiWaveGroup = {
    origin: new THREE.Vector3(x, y, z),
    rings: [],
  };

  for (let i = 0; i < 3; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(maxRadius * 0.44, 0.036, 10, 36), mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y, z);
    parent.add(ring);
    group.rings.push({ mesh: ring, mat, phase: i / 3 });
  }
  return group;
}

/**
 * Fixed-position architectural 3D Enterprise & Home Campus with a central Optical/Wi-Fi
 * Splitter. Built without coplanar overlapping faces (zero Z-fighting), realistic
 * framed windows, architectural concrete/wood/grass textures, and clean fiber cables
 * that cut off immediately when the RJ45 plug is unplugged.
 */
export default function RealisticEnterpriseCampus3D({ alwaysLit = false }: { alwaysLit?: boolean }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth <= 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const w = container.clientWidth || 960;
    const h = container.clientHeight || 540;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe6f1fc);
    scene.fog = new THREE.FogExp2(0xe6f1fc, 0.01);
    const disposeEnv = setupStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 140);
    camera.position.set(0, 7.6, isMobile ? 22.0 : 18.0);
    camera.lookAt(0, 1.9, 0);

    // Calibrated architectural daylight so walls show crisp depth and shadows without blowing out white
    const hemi = new THREE.HemisphereLight(0xf6fbff, 0x7b93ab, 0.78);
    const sun = new THREE.DirectionalLight(0xfff4e0, 1.78);
    sun.position.set(13, 19, 11);
    sun.castShadow = true;
    sun.shadow.mapSize.width = isMobile ? 512 : 1024;
    sun.shadow.mapSize.height = isMobile ? 512 : 1024;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 55;
    sun.shadow.camera.left = -16;
    sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 16;
    sun.shadow.camera.bottom = -16;
    sun.shadow.bias = -0.0006;
    scene.add(hemi, sun);

    const concreteTex = createConcreteTexture(3, 3);
    const woodTex = createWoodCladdingTexture(2, 2);
    const plazaTex = createAsphaltPlazaTexture(8, 8);
    const glassTex = createCurtainWallTexture();
    const stuccoTex = createStuccoTexture('#dce4ee');
    const grassTex = createGrassTexture();
    const blueCableTex = createBraidedCableTexture('#05224d', '#114494', 18, 2);

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.82, metalness: 0.08 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const campusGroup = new THREE.Group();
    scene.add(campusGroup);

    const concreteMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.76, metalness: 0.06 });
    const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x334154, roughness: 0.78, metalness: 0.1 });
    const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1a2433, metalness: 0.84, roughness: 0.28 });
    const aluminumMat = new THREE.MeshStandardMaterial({ color: 0xa4b3c4, metalness: 0.9, roughness: 0.22 });
    const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92, metalness: 0.02 });

    // Main architectural concrete platform + landscaped grass lawns & stone walkway
    const plazaDeck = new THREE.Mesh(new THREE.BoxGeometry(20.6, 0.18, 12.8), concreteMat);
    plazaDeck.position.set(0, 0.09, 0);
    plazaDeck.receiveShadow = true;
    campusGroup.add(plazaDeck);

    const villaLawn = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.04, 6.4), grassMat);
    villaLawn.position.set(-5.3, 0.2, 0.4);
    villaLawn.receiveShadow = true;
    const hqLawn = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.04, 6.6), grassMat);
    hqLawn.position.set(4.1, 0.2, -0.4);
    hqLawn.receiveShadow = true;
    const centerWalkway = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.03, 9.2), darkStoneMat);
    centerWalkway.position.set(0, 0.195, 0.6);
    centerWalkway.receiveShadow = true;
    campusGroup.add(villaLawn, hqLawn, centerWalkway);

    // -----------------------------------------------------------------
    // 1. CENTRAL OPTICAL SPLITTER & WI-FI DISTRIBUTION HUB (X=0, Z=0)
    // -----------------------------------------------------------------
    const splitter = new THREE.Group();
    splitter.position.set(0, 0.21, 0);
    campusGroup.add(splitter);

    const splitterBase = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.06, 0.22, 24), darkStoneMat);
    splitterBase.position.y = 0.11;
    splitterBase.receiveShadow = true;
    splitter.add(splitterBase);

    const splitterBody = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.02, 0.92), darkSteelMat);
    splitterBody.position.y = 0.72;
    splitterBody.castShadow = true;
    splitter.add(splitterBody);

    const splitterTrim = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.13, 0.98), aluminumMat);
    splitterTrim.position.y = 1.26;
    splitter.add(splitterTrim);

    const portLip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.44), aluminumMat);
    portLip.position.set(0, 1.38, 0);
    const portCavity = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.18, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x03070c, roughness: 0.9 })
    );
    portCavity.position.set(0, 1.39, 0);
    splitter.add(portLip, portCavity);

    const splitterStatusMat = new THREE.MeshStandardMaterial({
      color: 0x16293d,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.25,
    });
    const statusBand = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.96), splitterStatusMat);
    statusBand.position.y = 0.98;
    splitter.add(statusBand);

    [-0.46, 0.46].forEach((ax) => {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.042, 0.82, 10), darkSteelMat);
      ant.position.set(ax, 1.68, -0.18);
      splitter.add(ant);
      const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), splitterStatusMat);
      antTip.position.set(ax, 2.1, -0.18);
      splitter.add(antTip);
    });

    const splitterLight = new THREE.PointLight(0x1ef59b, alwaysLit ? 4.0 : 0, 7);
    splitterLight.position.set(0, 1.95, 0.6);
    splitter.add(splitterLight);

    // -----------------------------------------------------------------
    // 2. DESCENDING BLUE RJ45 CABLE & MALE PLUG ENTERING THE CENTRAL SPLITTER
    // -----------------------------------------------------------------
    const incomingGroup = new THREE.Group();
    scene.add(incomingGroup);

    const { plug: topPlug, ledMat: topPlugLedMat } = buildRealisticRJ45Plug(1.05);
    incomingGroup.add(topPlug);

    const incomingCableMat = new THREE.MeshPhysicalMaterial({
      map: blueCableTex,
      color: 0x0a387c,
      roughness: 0.34,
      metalness: 0.18,
      clearcoat: 0.78,
    });
    // Unit-height cylinder scaled dynamically on Y (zero per-frame geometry allocation)
    const incomingCableMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 1, 14), incomingCableMat);
    incomingGroup.add(incomingCableMesh);

    // -----------------------------------------------------------------
    // 3. REALISTIC ARCHITECTURAL ENTERPRISE HQ (SWEBiz - right side)
    // -----------------------------------------------------------------
    const hq = new THREE.Group();
    hq.position.set(4.1, 0.22, -0.4);
    campusGroup.add(hq);

    const curtainGlassMat = new THREE.MeshPhysicalMaterial({
      map: glassTex,
      color: 0x4b8ec9,
      emissive: 0x164a85,
      emissiveIntensity: alwaysLit ? 0.65 : 0.02,
      metalness: 0.4,
      roughness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    });

    // Dark stone podium plinth
    const hqPlinth = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.24, 4.9), darkStoneMat);
    hqPlinth.position.set(0, 0.12, 0);
    hqPlinth.receiveShadow = true;
    hq.add(hqPlinth);

    const towerMain = new THREE.Mesh(new THREE.BoxGeometry(5.5, 5.2, 4.2), curtainGlassMat);
    towerMain.position.set(0, 2.84, 0);
    towerMain.castShadow = true;
    towerMain.receiveShadow = true;
    hq.add(towerMain);

    // Architectural concrete floor slabs & aluminum vertical mullions
    for (let floor = 0; floor <= 4; floor++) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(5.88, 0.2, 4.54), concreteMat);
      slab.position.set(0, 0.24 + floor * 1.28 + 0.1, 0);
      slab.castShadow = true;
      slab.receiveShadow = true;
      hq.add(slab);

      if (floor > 0 && floor < 4) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(5.96, 0.06, 0.26), aluminumMat);
        louver.position.set(0, 0.24 + floor * 1.28 - 0.18, 2.28);
        hq.add(louver);
      }
    }

    [-2.1, -0.7, 0.7, 2.1].forEach((mx) => {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 5.18, 0.12), darkSteelMat);
      mullion.position.set(mx, 2.84, 2.12);
      hq.add(mullion);
    });

    const upperWing = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.5, 3.4), curtainGlassMat);
    upperWing.position.set(-2.05, 4.15, 0.45);
    upperWing.castShadow = true;
    hq.add(upperWing);
    const wingRoof = new THREE.Mesh(new THREE.BoxGeometry(3.26, 0.2, 3.68), darkSteelMat);
    wingRoof.position.set(-2.05, 5.45, 0.45);
    wingRoof.castShadow = true;
    hq.add(wingRoof);

    // Solid architectural concrete shear core on right side (clearly offset from glass box)
    const rightShear = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.36, 4.46), concreteMat);
    rightShear.position.set(2.85, 2.9, 0);
    rightShear.castShadow = true;
    hq.add(rightShear);

    // Entrance canopy + columns
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.45), darkSteelMat);
    canopy.position.set(0, 1.56, 2.72);
    canopy.castShadow = true;
    hq.add(canopy);
    [-1.15, 1.15].forEach((cx) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.32, 10), aluminumMat);
      col.position.set(cx, 0.9, 3.25);
      hq.add(col);
    });

    const lobbyLight = new THREE.PointLight(0xffcf8f, alwaysLit ? 3.5 : 0.08, 9);
    lobbyLight.position.set(0, 1.25, 2.35);
    hq.add(lobbyLight);

    // Server Racks inside ground-floor tech room + vertical riser to Roof AP
    const serverLedMats: THREE.MeshStandardMaterial[] = [];
    for (let r = 0; r < 3; r++) {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.96, 0.48), darkSteelMat);
      rack.position.set(-1.35 + r * 0.56, 0.72, 1.55);
      hq.add(rack);
      const sLedMat = new THREE.MeshStandardMaterial({
        color: 0x24f0ff,
        emissive: 0x24f0ff,
        emissiveIntensity: alwaysLit ? 1.8 : 0,
      });
      serverLedMats.push(sLedMat);
      const sLed = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.055, 0.04), sLedMat);
      sLed.position.set(-1.35 + r * 0.56, 1.0, 1.8);
      hq.add(sLed);
    }

    const rackBusMat = new THREE.MeshStandardMaterial({
      color: 0x1a3f5c,
      emissive: 0xff9436,
      emissiveIntensity: alwaysLit ? 1.15 : 0,
    });
    const rackBus = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.08), rackBusMat);
    rackBus.position.set(-0.79, 1.25, 1.65);
    const roofRiser = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.3, 8), rackBusMat);
    roofRiser.position.set(-1.35, 3.4, 1.55);
    hq.add(rackBus, roofRiser);

    const hqApDome = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 0.15, 16), aluminumMat);
    hqApDome.position.set(-1.35, 5.62, 1.15);
    const hqApLed = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 14), splitterStatusMat);
    hqApLed.position.set(-1.35, 5.71, 1.15);
    hq.add(hqApDome, hqApLed);

    const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.62, 1.05), aluminumMat);
    hvac.position.set(1.3, 5.82, -0.7);
    hvac.castShadow = true;
    hq.add(hvac);

    const dishMast = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.95, 10), darkSteelMat);
    dishMast.position.set(-2.2, 6.02, 0.2);
    const dishBowl = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.24, 20), aluminumMat);
    dishBowl.position.set(-2.2, 6.5, 0.2);
    dishBowl.rotation.x = Math.PI * 0.68;
    dishBowl.rotation.z = -0.3;
    hq.add(dishMast, dishBowl);

    const signMat = new THREE.MeshStandardMaterial({
      color: 0x087fe0,
      emissive: 0x28d7ff,
      emissiveIntensity: alwaysLit ? 1.6 : 0.02,
    });
    const signBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.1), signMat);
    signBar.position.set(-2.05, 5.22, 2.25);
    hq.add(signBar);

    // -----------------------------------------------------------------
    // 4. REALISTIC CONTEMPORARY VILLA (SWEHome - left side, ZERO Z-FIGHTING)
    // -----------------------------------------------------------------
    const villa = new THREE.Group();
    villa.position.set(-5.2, 0.22, 0.55);
    villa.rotation.y = 0.2;
    campusGroup.add(villa);

    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.68, metalness: 0.04 });
    const stuccoMat = new THREE.MeshStandardMaterial({ map: stuccoTex, roughness: 0.78, metalness: 0.03 });
    const villaGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x2b5580,
      emissive: 0xffb35c,
      emissiveIntensity: alwaysLit ? 0.72 : 0.02,
      roughness: 0.08,
      metalness: 0.28,
      clearcoat: 1,
    });

    // Raised stone terrace plinth under the entire villa
    const vPlinth = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.16, 3.85), darkStoneMat);
    vPlinth.position.set(-0.1, 0.08, 0.1);
    vPlinth.receiveShadow = true;
    vPlinth.castShadow = true;
    villa.add(vPlinth);

    // Ground floor main stucco volume (strictly non-overlapping with wood wing)
    const vGroundMain = new THREE.Mesh(new THREE.BoxGeometry(2.75, 1.5, 3.1), stuccoMat);
    vGroundMain.position.set(0.75, 0.91, 0);
    vGroundMain.castShadow = true;
    vGroundMain.receiveShadow = true;
    villa.add(vGroundMain);

    // Separate left wood-clad wing (slightly taller + protruding forward by 0.12 so zero coplanar faces!)
    const vWoodWing = new THREE.Mesh(new THREE.BoxGeometry(1.82, 1.56, 3.34), woodMat);
    vWoodWing.position.set(-1.52, 0.94, 0.06);
    vWoodWing.castShadow = true;
    vWoodWing.receiveShadow = true;
    villa.add(vWoodWing);

    // Architectural concrete balcony / mezzanine slab cleanly separating 1st & 2nd floor
    const vMidSlab = new THREE.Mesh(new THREE.BoxGeometry(4.75, 0.16, 3.58), concreteMat);
    vMidSlab.position.set(-0.08, 1.74, 0.08);
    vMidSlab.castShadow = true;
    vMidSlab.receiveShadow = true;
    villa.add(vMidSlab);

    // Framed ground-floor sliding glass doors + vertical black aluminum mullions
    const vSlidingFrame = new THREE.Mesh(new THREE.BoxGeometry(2.16, 1.28, 0.06), darkSteelMat);
    vSlidingFrame.position.set(0.78, 0.84, 1.56);
    const vSlidingGlass = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.18, 0.08), villaGlassMat);
    vSlidingGlass.position.set(0.78, 0.84, 1.57);
    const vCenterMullion = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.24, 0.09), darkSteelMat);
    vCenterMullion.position.set(0.78, 0.84, 1.58);
    villa.add(vSlidingFrame, vSlidingGlass, vCenterMullion);

    // Wood wing modern vertical window + frame
    const vWoodWinFrame = new THREE.Mesh(new THREE.BoxGeometry(0.86, 1.12, 0.06), darkSteelMat);
    vWoodWinFrame.position.set(-1.52, 0.94, 1.74);
    const vWoodWinGlass = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.02, 0.08), villaGlassMat);
    vWoodWinGlass.position.set(-1.52, 0.94, 1.75);
    villa.add(vWoodWinFrame, vWoodWinGlass);

    // Upper floor stucco box resting cleanly ON TOP of vMidSlab (y = 1.82)
    const vUpper = new THREE.Mesh(new THREE.BoxGeometry(3.3, 1.32, 2.72), stuccoMat);
    vUpper.position.set(0.45, 2.48, -0.14);
    vUpper.castShadow = true;
    vUpper.receiveShadow = true;
    villa.add(vUpper);

    // Upper floor framed panoramic window + louvers
    const vUpperFrame = new THREE.Mesh(new THREE.BoxGeometry(2.58, 1.04, 0.06), darkSteelMat);
    vUpperFrame.position.set(0.45, 2.48, 1.23);
    const vUpperGlass = new THREE.Mesh(new THREE.BoxGeometry(2.46, 0.94, 0.08), villaGlassMat);
    vUpperGlass.position.set(0.45, 2.48, 1.24);
    const vUpperMullion = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.0, 0.09), darkSteelMat);
    vUpperMullion.position.set(0.45, 2.48, 1.25);
    villa.add(vUpperFrame, vUpperGlass, vUpperMullion);

    // Overhanging modern dark steel roof + warm wood soffit trim
    const vRoofSoffit = new THREE.Mesh(new THREE.BoxGeometry(3.96, 0.06, 3.24), woodMat);
    vRoofSoffit.position.set(0.45, 3.17, -0.06);
    const vRoof = new THREE.Mesh(new THREE.BoxGeometry(4.12, 0.16, 3.38), darkSteelMat);
    vRoof.position.set(0.45, 3.28, -0.06);
    vRoof.castShadow = true;
    villa.add(vRoofSoffit, vRoof);

    // Glass terrace balcony railing cleanly mounted on vMidSlab (no intersection)
    const balconyGlass = new THREE.Mesh(
      new THREE.BoxGeometry(1.88, 0.42, 0.04),
      new THREE.MeshPhysicalMaterial({ color: 0x8ec8f5, transparent: true, opacity: 0.42, roughness: 0.1 })
    );
    balconyGlass.position.set(-1.45, 2.03, 1.66);
    const balconyTopRail = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.04, 0.06), darkSteelMat);
    balconyTopRail.position.set(-1.45, 2.25, 1.66);
    villa.add(balconyGlass, balconyTopRail);

    // Technical pedestal box next to Villa entrance hosting the Home ONT Optical Router
    const ontStand = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.34, 0.46), darkStoneMat);
    ontStand.position.set(2.35, 0.33, 1.35);
    ontStand.castShadow = true;
    const homeRouter = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.13, 0.3), darkSteelMat);
    homeRouter.position.set(2.35, 0.565, 1.35);
    const homeRouterLedMat = new THREE.MeshStandardMaterial({
      color: 0x24f0ff,
      emissive: 0x24f0ff,
      emissiveIntensity: alwaysLit ? 1.8 : 0,
    });
    const homeRouterLed = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.035, 0.03), homeRouterLedMat);
    homeRouterLed.position.set(2.35, 0.58, 1.51);
    [-0.12, 0.12].forEach((ax) => {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.28, 8), darkSteelMat);
      ant.position.set(2.35 + ax, 0.74, 1.28);
      villa.add(ant);
    });
    villa.add(ontStand, homeRouter, homeRouterLed);

    // Home Roof Wi-Fi Repeater Dome
    const villaApDome = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.13, 14), aluminumMat);
    villaApDome.position.set(0.65, 3.42, 0.2);
    const villaApLed = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 12), homeRouterLedMat);
    villaApLed.position.set(0.65, 3.5, 0.2);
    villa.add(villaApDome, villaApLed);

    const villaLight = new THREE.PointLight(0xffbe73, alwaysLit ? 3.0 : 0.08, 8);
    villaLight.position.set(0.6, 1.25, 2.2);
    villa.add(villaLight);

    // -----------------------------------------------------------------
    // 5. CLEAN FIBER CONDUITS FROM CENTRAL SPLITTER -> VILLA ONT & HQ SERVERS
    // -----------------------------------------------------------------
    const toVillaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.52, 0.52, 0.12),
      new THREE.Vector3(-1.3, 0.28, 0.7),
      new THREE.Vector3(-2.15, 0.28, 1.1),
      new THREE.Vector3(-2.68, 0.48, 1.42),
    ]);
    const toHqCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.52, 0.52, 0.1),
      new THREE.Vector3(1.5, 0.28, 0.65),
      new THREE.Vector3(2.25, 0.28, 1.05),
      new THREE.Vector3(2.75, 0.78, 1.15),
    ]);

    const villaConduitMat = new THREE.MeshPhysicalMaterial({
      color: 0x0b4c73,
      emissive: 0x16a8e8,
      emissiveIntensity: alwaysLit ? 0.85 : 0,
      roughness: 0.28,
      clearcoat: 0.7,
    });
    const hqConduitMat = new THREE.MeshPhysicalMaterial({
      color: 0x5c3714,
      emissive: 0xf27b1d,
      emissiveIntensity: alwaysLit ? 0.85 : 0,
      roughness: 0.28,
      clearcoat: 0.7,
    });
    campusGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(toVillaCurve, 44, 0.062, 12, false), villaConduitMat),
      new THREE.Mesh(new THREE.TubeGeometry(toHqCurve, 44, 0.062, 12, false), hqConduitMat)
    );

    // -----------------------------------------------------------------
    // 6. 3D WI-FI COVERAGE WAVES ABOVE SPLITTER, VILLA, AND ENTERPRISE HQ
    // -----------------------------------------------------------------
    const wifiEmitters: WifiWaveGroup[] = [
      createWifiEmitter(campusGroup, 0, 2.32, -0.18, 0x0ea5e9, 2.1),
      createWifiEmitter(campusGroup, -4.55, 3.72, 0.72, 0x06b6d4, 1.9),
      createWifiEmitter(campusGroup, 2.75, 6.02, 0.75, 0x2563eb, 2.3),
    ];

    // Realistic multi-canopy trees around the landscaped campus
    campusGroup.add(buildRealisticTree(-8.6, -2.5, 1.15));
    campusGroup.add(buildRealisticTree(-8.2, 3.8, 0.98));
    campusGroup.add(buildRealisticTree(8.4, -3.1, 1.22));
    campusGroup.add(buildRealisticTree(8.6, 2.9, 1.02));

    let targetInside = alwaysLit;
    let targetInsertT = alwaysLit ? 1 : 0;
    let isConnected = alwaysLit;

    const onProgress = (e: Event) => {
      if (alwaysLit) return;
      const custom = e as CustomEvent<{ insideCampus: boolean; insertT: number; connected: boolean }>;
      targetInside = Boolean(custom.detail?.insideCampus);
      targetInsertT = custom.detail?.insertT ?? 0;
      isConnected = Boolean(custom.detail?.connected);
    };
    const onConnect = (e: Event) => {
      if (alwaysLit) return;
      const custom = e as CustomEvent<boolean>;
      isConnected = Boolean(custom.detail);
      if (isConnected) {
        targetInside = true;
        targetInsertT = 1;
      }
    };
    window.addEventListener('swecom-rj45-progress', onProgress);
    window.addEventListener('swecom-rj45-connected', onConnect);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const cw = container.clientWidth || 960;
      const ch = container.clientHeight || 540;
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    });
    ro.observe(container);

    let raf = 0;
    let isVisible = false;
    let smoothInsertT = alwaysLit ? 1 : 0;
    let power = alwaysLit ? 1 : 0;
    let lastTime = performance.now();
    const clock = new THREE.Clock();

    const animate = (now: number) => {
      if (!isVisible) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = clock.getElapsedTime();

      if (!reducedMotion) {
        campusGroup.rotation.y += dt * 0.14;
      }

      // 1. Descend the blue RJ45 plug inside Campus 3D ONLY after the external cable enters the top edge
      smoothInsertT += (targetInsertT - smoothInsertT) * 0.2;
      incomingGroup.visible = alwaysLit || targetInside;

      const plugY = 7.4 - smoothInsertT * (7.4 - 1.98);
      topPlug.position.set(0, plugY, 0);
      topPlug.rotation.set(0, 0, 0);

      const cableTopY = 11.5;
      const cableAttachY = plugY + 0.56;
      const cableLen = Math.max(0.1, cableTopY - cableAttachY);
      incomingCableMesh.scale.y = cableLen;
      incomingCableMesh.position.set(0, cableAttachY + cableLen * 0.5, 0);

      // 2. Illuminate when physically locked in; CUT OFF immediately when unplugged!
      const targetPower = isConnected ? 1 : 0;
      power += (targetPower - power) * (isConnected ? 0.14 : 0.28);
      if (power < 0.01 && !isConnected) power = 0;

      curtainGlassMat.emissiveIntensity = 0.02 + power * 0.62;
      villaGlassMat.emissiveIntensity = 0.02 + power * 0.68;
      signMat.emissiveIntensity = 0.02 + power * 1.6;
      lobbyLight.intensity = 0.08 + power * 3.4;
      villaLight.intensity = 0.08 + power * 3.0;
      splitterLight.intensity = power > 0.35 ? 4.0 * power : 0;
      villaConduitMat.emissiveIntensity = power * 0.95;
      hqConduitMat.emissiveIntensity = power * 0.95;
      rackBusMat.emissiveIntensity = power * 1.15;
      homeRouterLedMat.emissiveIntensity = power > 0.35 ? 1.8 * power : 0;

      if (power > 0.55) {
        splitterStatusMat.color.set(0x1ef59b);
        splitterStatusMat.emissive.set(0x1ef59b);
        splitterStatusMat.emissiveIntensity = 1.9 * power;
        topPlugLedMat.color.set(0x1ef59b);
        topPlugLedMat.emissive.set(0x1ef59b);
        topPlugLedMat.emissiveIntensity = 2.0 * power;
      } else {
        splitterStatusMat.color.set(0x16293d);
        splitterStatusMat.emissive.set(0x000000);
        splitterStatusMat.emissiveIntensity = 0;
        topPlugLedMat.color.set(0x16293d);
        topPlugLedMat.emissive.set(0x000000);
        topPlugLedMat.emissiveIntensity = 0;
      }

      // 3. Animate 3D Wi-Fi broadcast rings ONLY when connected
      wifiEmitters.forEach((emitter) => {
        emitter.rings.forEach((r) => {
          if (!isConnected || power <= 0.25) {
            r.mat.opacity = 0;
            return;
          }
          const u = reducedMotion ? r.phase : (t * 0.55 + r.phase) % 1;
          const s = 0.4 + u * 1.25;
          r.mesh.scale.set(s, s, s);
          r.mesh.position.set(emitter.origin.x, emitter.origin.y + u * 0.72, emitter.origin.z);
          r.mat.opacity = Math.sin(u * Math.PI) * 0.65 * power;
        });
      });

      if (!reducedMotion) {
        serverLedMats.forEach((m, i) => {
          m.emissiveIntensity = power > 0.4 ? (1.0 + Math.sin(t * (4.5 + i * 2.1)) * 0.8) * power : 0;
        });
      }

      renderer.render(scene, camera);
    };

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible && !raf) {
          lastTime = performance.now();
          raf = requestAnimationFrame(animate);
        }
      },
      { threshold: 0.02 }
    );
    io.observe(container);
    // Render one initial frame immediately so first paint is never blank
    renderer.render(scene, camera);

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('swecom-rj45-progress', onProgress);
      window.removeEventListener('swecom-rj45-connected', onConnect);
      disposeEnv();
      concreteTex.dispose();
      woodTex.dispose();
      plazaTex.dispose();
      glassTex.dispose();
      stuccoTex.dispose();
      grassTex.dispose();
      blueCableTex.dispose();
      scene.traverse((obj: any) => {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) obj.material.forEach((m: any) => m.dispose?.());
        else obj.material?.dispose?.();
      });
      renderer.dispose();
    };
  }, [alwaysLit]);

  return <div ref={mountRef} className="campus-3d-canvas fixed-3d" id="campus-3d-canvas" />;
}
