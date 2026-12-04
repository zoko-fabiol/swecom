import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  buildRealisticRJ45Plug,
  createAsphaltPlazaTexture,
  createConcreteTexture,
  createCurtainWallTexture,
  createGlowSpriteTexture,
  createWoodCladdingTexture,
  setupStudioEnvironment,
} from '../lib/threeTextures';

function buildTree(x: number, z: number, scale = 1) {
  const tree = new THREE.Group();
  tree.position.set(x, 0, z);
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11 * scale, 0.16 * scale, 1.15 * scale, 10),
    new THREE.MeshStandardMaterial({ color: 0x4b3626, roughness: 0.9 })
  );
  trunk.position.y = 0.57 * scale;
  trunk.castShadow = true;
  tree.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: 0x1f5f43, roughness: 0.85 });
  const leafDark = new THREE.MeshStandardMaterial({ color: 0x164933, roughness: 0.85 });
  [
    { y: 1.35, r: 0.65, x: 0, z: 0, m: leafMat },
    { y: 1.65, r: 0.5, x: 0.22, z: 0.12, m: leafDark },
    { y: 1.55, r: 0.48, x: -0.22, z: -0.1, m: leafMat },
  ].forEach((b) => {
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(b.r * scale, 14, 12), b.m);
    sphere.position.set(b.x * scale, b.y * scale, b.z * scale);
    sphere.castShadow = true;
    tree.add(sphere);
  });
  return tree;
}

interface WifiWaveGroup {
  origin: THREE.Vector3;
  rings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[];
}

function createWifiEmitter(parent: THREE.Group, x: number, y: number, z: number, colorHex: number, maxRadius: number): WifiWaveGroup {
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
    const ring = new THREE.Mesh(new THREE.TorusGeometry(maxRadius * 0.45, 0.045, 10, 36), mat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, y, z);
    parent.add(ring);
    group.rings.push({ mesh: ring, mat, phase: i / 3 });
  }
  return group;
}

/**
 * Fixed-position architectural 3D Enterprise & Home Campus with a central Optical/Wi-Fi
 * Splitter. Receives the descending blue RJ45 cable directly into its top port, lights up
 * all interconnected machines (enterprise servers, roof AP, home ONT router, TV), and emits
 * animated 3D Wi-Fi waves to both the Villa and Enterprise once locked in.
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xe6f1fc);
    scene.fog = new THREE.FogExp2(0xe6f1fc, 0.011);
    const disposeEnv = setupStudioEnvironment(renderer, scene);

    // Fixed camera centered on X = 0 so the central splitter port stays vertically aligned with ScrollCableRJ45
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 140);
    camera.position.set(0, 7.6, isMobile ? 22.0 : 18.0);
    camera.lookAt(0, 1.9, 0);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x8ea9c4, 1.05);
    const sun = new THREE.DirectionalLight(0xfff7ea, 2.35);
    sun.position.set(14, 19, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.width = isMobile ? 1024 : 2048;
    sun.shadow.mapSize.height = isMobile ? 1024 : 2048;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 55;
    sun.shadow.camera.left = -16;
    sun.shadow.camera.right = 16;
    sun.shadow.camera.top = 16;
    sun.shadow.camera.bottom = -16;
    sun.shadow.bias = -0.0005;
    scene.add(hemi, sun);

    const concreteTex = createConcreteTexture(3, 3);
    const woodTex = createWoodCladdingTexture(2, 2);
    const plazaTex = createAsphaltPlazaTexture(8, 8);
    const glassTex = createCurtainWallTexture();

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.78, metalness: 0.12 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Whole campus rotates smoothly & linearly around Y at fixed (0, 0, 0) center
    const campusGroup = new THREE.Group();
    scene.add(campusGroup);

    const concreteMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.72, metalness: 0.08 });
    const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1c2838, metalness: 0.85, roughness: 0.28 });
    const aluminumMat = new THREE.MeshStandardMaterial({ color: 0x9aa9ba, metalness: 0.88, roughness: 0.24 });

    const plazaDeck = new THREE.Mesh(new THREE.BoxGeometry(20.5, 0.18, 12.6), concreteMat);
    plazaDeck.position.set(0, 0.09, 0);
    plazaDeck.receiveShadow = true;
    campusGroup.add(plazaDeck);

    // -----------------------------------------------------------------
    // 1. CENTRAL OPTICAL SPLITTER & WI-FI DISTRIBUTION HUB (centered at X=0, Z=0)
    // -----------------------------------------------------------------
    const splitter = new THREE.Group();
    splitter.position.set(0, 0.18, 0);
    campusGroup.add(splitter);

    const splitterBase = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.12, 0.26, 24), concreteMat);
    splitterBase.position.y = 0.13;
    splitterBase.receiveShadow = true;
    splitter.add(splitterBase);

    const splitterBody = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 0.95), darkSteelMat);
    splitterBody.position.y = 0.78;
    splitterBody.castShadow = true;
    splitter.add(splitterBody);

    const splitterTrim = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 1.02), aluminumMat);
    splitterTrim.position.y = 1.3;
    splitter.add(splitterTrim);

    // Recessed female RJ45 entry socket directly at (0, 1.38, 0) on the rotation axis
    const portLip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.44), aluminumMat);
    portLip.position.set(0, 1.42, 0);
    const portCavity = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.18, 0.3),
      new THREE.MeshStandardMaterial({ color: 0x03070c, roughness: 0.9 })
    );
    portCavity.position.set(0, 1.43, 0);
    splitter.add(portLip, portCavity);

    const splitterStatusMat = new THREE.MeshStandardMaterial({
      color: 0x16293d,
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.25,
    });
    const statusBand = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.11, 1.0), splitterStatusMat);
    statusBand.position.y = 1.02;
    splitter.add(statusBand);

    // Twin Wi-Fi antennas flanking the splitter
    [-0.48, 0.48].forEach((ax) => {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.045, 0.85, 10), darkSteelMat);
      ant.position.set(ax, 1.72, -0.18);
      splitter.add(ant);
      const antTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), splitterStatusMat);
      antTip.position.set(ax, 2.16, -0.18);
      splitter.add(antTip);
    });

    const splitterLight = new THREE.PointLight(0x1ef59b, alwaysLit ? 4.2 : 0, 7);
    splitterLight.position.set(0, 2.0, 0.6);
    splitter.add(splitterLight);

    // -----------------------------------------------------------------
    // 2. DESCENDING BLUE RJ45 CABLE & MALE PLUG ENTERING THE CENTRAL SPLITTER
    // Placed in world scene at (0, ..., 0) so vertical drop never wobbles or drifts
    // -----------------------------------------------------------------
    const incomingGroup = new THREE.Group();
    scene.add(incomingGroup);

    const { plug: topPlug, ledMat: topPlugLedMat } = buildRealisticRJ45Plug(1.05);
    incomingGroup.add(topPlug);

    const incomingCableMat = new THREE.MeshPhysicalMaterial({
      color: 0x05224d,
      roughness: 0.32,
      metalness: 0.2,
      clearcoat: 0.8,
    });
    const incomingCableMesh = new THREE.Mesh(new THREE.BufferGeometry(), incomingCableMat);
    incomingGroup.add(incomingCableMesh);

    // -----------------------------------------------------------------
    // 3. REALISTIC ARCHITECTURAL ENTERPRISE HQ (SWEBiz - right side)
    // -----------------------------------------------------------------
    const hq = new THREE.Group();
    hq.position.set(3.9, 0.18, -0.4);
    campusGroup.add(hq);

    const curtainGlassMat = new THREE.MeshPhysicalMaterial({
      map: glassTex,
      color: 0x8cc8ff,
      emissive: 0x164a85,
      emissiveIntensity: alwaysLit ? 0.65 : 0.04,
      metalness: 0.35,
      roughness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    });

    const towerMain = new THREE.Mesh(new THREE.BoxGeometry(5.5, 5.4, 4.2), curtainGlassMat);
    towerMain.position.set(0, 2.7, 0);
    towerMain.castShadow = true;
    towerMain.receiveShadow = true;
    hq.add(towerMain);

    for (let floor = 0; floor <= 4; floor++) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.22, 4.55), concreteMat);
      slab.position.set(0, floor * 1.32 + 0.11, 0);
      slab.castShadow = true;
      slab.receiveShadow = true;
      hq.add(slab);

      if (floor > 0 && floor < 4) {
        const louver = new THREE.Mesh(new THREE.BoxGeometry(5.98, 0.07, 0.28), aluminumMat);
        louver.position.set(0, floor * 1.32 - 0.18, 2.3);
        hq.add(louver);
      }
    }

    const upperWing = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.55, 3.5), curtainGlassMat);
    upperWing.position.set(-2.1, 4.05, 0.45);
    upperWing.castShadow = true;
    hq.add(upperWing);
    const wingRoof = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.22, 3.75), darkSteelMat);
    wingRoof.position.set(-2.1, 5.38, 0.45);
    wingRoof.castShadow = true;
    hq.add(wingRoof);

    const rightShear = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.4, 4.4), concreteMat);
    rightShear.position.set(2.8, 2.7, 0);
    rightShear.castShadow = true;
    hq.add(rightShear);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 1.5), darkSteelMat);
    canopy.position.set(0, 1.38, 2.7);
    canopy.castShadow = true;
    hq.add(canopy);

    const lobbyLight = new THREE.PointLight(0xffcf8f, alwaysLit ? 3.5 : 0.2, 9);
    lobbyLight.position.set(0, 1.1, 2.3);
    hq.add(lobbyLight);

    // Interconnected Server Racks + Core Switch + Vertical Riser up to Roof Wi-Fi & Dish
    const serverLedMats: THREE.MeshStandardMaterial[] = [];
    for (let r = 0; r < 3; r++) {
      const rack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.96, 0.48), darkSteelMat);
      rack.position.set(-1.35 + r * 0.56, 0.62, 1.55);
      hq.add(rack);
      const sLedMat = new THREE.MeshStandardMaterial({
        color: 0x24f0ff,
        emissive: 0x24f0ff,
        emissiveIntensity: alwaysLit ? 1.8 : 0,
      });
      serverLedMats.push(sLedMat);
      const sLed = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.055, 0.04), sLedMat);
      sLed.position.set(-1.35 + r * 0.56, 0.9, 1.8);
      hq.add(sLed);
    }

    // Inter-rack horizontal bridge & vertical fiber riser to roof AP
    const rackBusMat = new THREE.MeshStandardMaterial({
      color: 0x1a3f5c,
      emissive: 0xff9436,
      emissiveIntensity: alwaysLit ? 1.15 : 0,
    });
    const rackBus = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.06, 0.08), rackBusMat);
    rackBus.position.set(-0.79, 1.15, 1.65);
    const roofRiser = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 4.4, 8), rackBusMat);
    roofRiser.position.set(-1.35, 3.3, 1.55);
    hq.add(rackBus, roofRiser);

    // Roof Enterprise Wi-Fi AP & Satellite Dish
    const hqApDome = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.16, 16), aluminumMat);
    hqApDome.position.set(-1.35, 5.56, 1.15);
    const hqApLed = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 14), splitterStatusMat);
    hqApLed.position.set(-1.35, 5.65, 1.15);
    hq.add(hqApDome, hqApLed);

    const hvac = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.65, 1.1), aluminumMat);
    hvac.position.set(1.3, 5.75, -0.7);
    hvac.castShadow = true;
    hq.add(hvac);

    const dishMast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.0, 10), darkSteelMat);
    dishMast.position.set(-2.3, 5.95, 0.2);
    const dishBowl = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.26, 20), aluminumMat);
    dishBowl.position.set(-2.3, 6.45, 0.2);
    dishBowl.rotation.x = Math.PI * 0.68;
    dishBowl.rotation.z = -0.3;
    hq.add(dishMast, dishBowl);

    const signMat = new THREE.MeshStandardMaterial({
      color: 0x087fe0,
      emissive: 0x28d7ff,
      emissiveIntensity: alwaysLit ? 1.6 : 0.05,
    });
    const signBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.1), signMat);
    signBar.position.set(-2.1, 5.15, 2.28);
    hq.add(signBar);

    // -----------------------------------------------------------------
    // 4. CONTEMPORARY VILLA (SWEHome - left side) + HOME ROUTER & TV
    // -----------------------------------------------------------------
    const villa = new THREE.Group();
    villa.position.set(-5.1, 0.18, 0.55);
    villa.rotation.y = 0.2;
    campusGroup.add(villa);

    const woodMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.65, metalness: 0.05 });
    const whiteStuccoMat = new THREE.MeshStandardMaterial({ color: 0xe7eef5, roughness: 0.6, metalness: 0.04 });
    const villaGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xaad9ff,
      emissive: 0xffb86b,
      emissiveIntensity: alwaysLit ? 0.65 : 0.04,
      roughness: 0.06,
      metalness: 0.2,
      clearcoat: 1,
    });

    const vGround = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.55, 3.1), whiteStuccoMat);
    vGround.position.set(0, 0.78, 0);
    vGround.castShadow = true;
    vGround.receiveShadow = true;
    villa.add(vGround);

    const vWoodWing = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.55, 3.3), woodMat);
    vWoodWing.position.set(-1.35, 0.78, 0.05);
    vWoodWing.castShadow = true;
    villa.add(vWoodWing);

    const vSlidingGlass = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.25, 0.08), villaGlassMat);
    vSlidingGlass.position.set(0.8, 0.72, 1.54);
    villa.add(vSlidingGlass);

    // Visible Home Optical Router / ONT Box on the living room terrace edge
    const homeRouter = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.34), darkSteelMat);
    homeRouter.position.set(1.45, 0.22, 1.68);
    const homeRouterLedMat = new THREE.MeshStandardMaterial({
      color: 0x24f0ff,
      emissive: 0x24f0ff,
      emissiveIntensity: alwaysLit ? 1.8 : 0,
    });
    const homeRouterLed = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.03), homeRouterLedMat);
    homeRouterLed.position.set(1.45, 0.24, 1.86);
    const homeAnt1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.32, 8), darkSteelMat);
    homeAnt1.position.set(1.32, 0.42, 1.62);
    const homeAnt2 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.32, 8), darkSteelMat);
    homeAnt2.position.set(1.58, 0.42, 1.62);
    villa.add(homeRouter, homeRouterLed, homeAnt1, homeAnt2);

    const vUpper = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.35, 2.65), whiteStuccoMat);
    vUpper.position.set(0.35, 2.25, -0.15);
    vUpper.castShadow = true;
    villa.add(vUpper);

    const vUpperGlass = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.0, 0.08), villaGlassMat);
    vUpperGlass.position.set(0.35, 2.25, 1.18);
    villa.add(vUpperGlass);

    const vRoof = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.16, 3.25), darkSteelMat);
    vRoof.position.set(0.35, 3.0, -0.05);
    vRoof.castShadow = true;
    villa.add(vRoof);

    // Home Roof Wi-Fi Repeater Dome
    const villaApDome = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.14, 14), aluminumMat);
    villaApDome.position.set(0.65, 3.14, 0.2);
    const villaApLed = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 12), homeRouterLedMat);
    villaApLed.position.set(0.65, 3.22, 0.2);
    villa.add(villaApDome, villaApLed);

    const balconyRail = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.42, 0.04),
      new THREE.MeshPhysicalMaterial({ color: 0x99d6ff, transparent: true, opacity: 0.45, roughness: 0.1 })
    );
    balconyRail.position.set(-1.2, 1.75, 1.45);
    villa.add(balconyRail);

    const villaLight = new THREE.PointLight(0xffbe73, alwaysLit ? 3.2 : 0.15, 8);
    villaLight.position.set(0.5, 1.2, 2.1);
    villa.add(villaLight);

    // -----------------------------------------------------------------
    // 5. FIBER OPTIC INTERCONNECTS FROM CENTRAL SPLITTER -> VILLA ONT & HQ SERVERS
    // -----------------------------------------------------------------
    const toVillaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.55, 0.62, 0.15),
      new THREE.Vector3(-1.45, 0.28, 0.8),
      new THREE.Vector3(-2.65, 0.26, 1.55),
      new THREE.Vector3(-3.38, 0.36, 1.92),
    ]);
    const toHqCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.55, 0.62, 0.1),
      new THREE.Vector3(1.5, 0.28, 0.7),
      new THREE.Vector3(2.2, 0.28, 1.05),
      new THREE.Vector3(2.55, 0.78, 1.15),
    ]);

    const villaConduitMat = new THREE.MeshStandardMaterial({
      color: 0x164a6c,
      emissive: 0x28d7ff,
      emissiveIntensity: alwaysLit ? 1.15 : 0,
      roughness: 0.25,
    });
    const hqConduitMat = new THREE.MeshStandardMaterial({
      color: 0x4f3a25,
      emissive: 0xff9436,
      emissiveIntensity: alwaysLit ? 1.15 : 0,
      roughness: 0.25,
    });
    campusGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(toVillaCurve, 44, 0.068, 12, false), villaConduitMat),
      new THREE.Mesh(new THREE.TubeGeometry(toHqCurve, 44, 0.068, 12, false), hqConduitMat)
    );

    // -----------------------------------------------------------------
    // 6. 3D WI-FI COVERAGE WAVES ABOVE SPLITTER, VILLA, AND ENTERPRISE HQ
    // -----------------------------------------------------------------
    const wifiEmitters: WifiWaveGroup[] = [
      createWifiEmitter(campusGroup, 0, 2.35, -0.18, 0x0ea5e9, 2.2),
      createWifiEmitter(campusGroup, -4.45, 3.5, 0.7, 0x06b6d4, 2.0),
      createWifiEmitter(campusGroup, 2.55, 5.95, 0.75, 0x2563eb, 2.4),
    ];

    campusGroup.add(buildTree(-8.4, -2.5, 1.15));
    campusGroup.add(buildTree(-8.0, 3.7, 0.95));
    campusGroup.add(buildTree(8.2, -3.1, 1.25));
    campusGroup.add(buildTree(8.4, 2.9, 1.0));

    const glowTex = createGlowSpriteTexture('rgba(255,255,255,1)', 'rgba(40,215,255,0.85)');
    const pCount = isMobile ? 16 : 26;
    const pPos = new Float32Array(pCount * 3);
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pulseMat = new THREE.PointsMaterial({
      size: 0.36,
      map: glowTex,
      transparent: true,
      opacity: alwaysLit ? 1 : 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    campusGroup.add(new THREE.Points(pGeo, pulseMat));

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
    let smoothInsertT = alwaysLit ? 1 : 0;
    let power = alwaysLit ? 1 : 0;
    let lastTime = performance.now();
    const clock = new THREE.Clock();

    const animate = (now: number) => {
      raf = requestAnimationFrame(animate);
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const t = clock.getElapsedTime();

      // Smooth linear architectural rotation around center splitter axis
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
      const cableCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, cableTopY, 0),
        new THREE.Vector3(0, (cableTopY + cableAttachY) * 0.5, 0),
        new THREE.Vector3(0, cableAttachY, 0),
      ]);
      incomingCableMesh.geometry.dispose();
      incomingCableMesh.geometry = new THREE.TubeGeometry(cableCurve, 12, 0.21, 14, false);

      // 2. Illuminate when physically locked in; CUT OFF immediately when unplugged!
      const targetPower = isConnected ? 1 : 0;
      power += (targetPower - power) * (isConnected ? 0.14 : 0.28);
      if (power < 0.01 && !isConnected) power = 0;

      curtainGlassMat.emissiveIntensity = 0.02 + power * 0.65;
      villaGlassMat.emissiveIntensity = 0.02 + power * 0.65;
      signMat.emissiveIntensity = 0.02 + power * 1.6;
      lobbyLight.intensity = 0.08 + power * 3.4;
      villaLight.intensity = 0.08 + power * 3.2;
      splitterLight.intensity = power > 0.35 ? 4.0 * power : 0;
      villaConduitMat.emissiveIntensity = power * 1.25;
      hqConduitMat.emissiveIntensity = power * 1.25;
      rackBusMat.emissiveIntensity = power * 1.25;
      homeRouterLedMat.emissiveIntensity = power > 0.35 ? 1.8 * power : 0;
      pulseMat.opacity = isConnected ? power : 0;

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

      // 3. Animate 3D Wi-Fi broadcast rings ONLY when connected (immediately off when unplugged)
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

        const attr = pGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < pCount; i++) {
          const curve = i % 2 === 0 ? toVillaCurve : toHqCurve;
          const u = (t * 0.5 + i / pCount) % 1;
          const pt = curve.getPointAt(u);
          attr.setXYZ(i, pt.x, pt.y + 0.08, pt.z);
        }
        attr.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('swecom-rj45-progress', onProgress);
      window.removeEventListener('swecom-rj45-connected', onConnect);
      disposeEnv();
      concreteTex.dispose();
      woodTex.dispose();
      plazaTex.dispose();
      glassTex.dispose();
      glowTex.dispose();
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
