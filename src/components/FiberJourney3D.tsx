import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export type JourneyStage = 'auto' | 'network' | 'home' | 'business';

function makeGlowTexture(inner: string, outer: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.4, outer);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(canvas);
}

export default function FiberJourney3D({
  stage,
  onStageProgress,
}: {
  stage: JourneyStage;
  onStageProgress?: (p: number) => void;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<JourneyStage>(stage);
  stageRef.current = stage;

  useEffect(() => {
    const container = wrapperRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth <= 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const w = container.clientWidth || 720;
    const h = container.clientHeight || 480;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(w, h);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(44, w / h, 0.1, 100);
    camera.position.set(0, 1.3, 11.2);

    const ambient = new THREE.AmbientLight(0x8bc8ff, 1.15);
    const dir = new THREE.DirectionalLight(0xffffff, 1.4);
    dir.position.set(4, 8, 6);
    const cyanGlow = new THREE.PointLight(0x28d7ff, 3.2, 18);
    cyanGlow.position.set(0, 3.5, 2.5);
    scene.add(ambient, dir, cyanGlow);

    const world = new THREE.Group();
    scene.add(world);

    // Ground reflective grid plane
    const grid = new THREE.GridHelper(22, 22, 0x1674c4, 0x0c3159);
    grid.position.y = -2.45;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.45;
    world.add(grid);

    // 1. TOP METROPOLITAN OPTICAL HUB (Réseau SWEcom)
    const hubGroup = new THREE.Group();
    hubGroup.position.set(0, 3.15, -0.4);
    world.add(hubGroup);

    const hubMat = new THREE.MeshStandardMaterial({
      color: 0x0d58a8,
      emissive: 0x087fe0,
      emissiveIntensity: 0.7,
      metalness: 0.65,
      roughness: 0.25,
    });
    const hubCore = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 0.9, 8), hubMat);
    hubGroup.add(hubCore);

    const hubRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.04, 12, 64),
      new THREE.MeshBasicMaterial({ color: 0x38e8ff })
    );
    hubRing.rotation.x = Math.PI / 2;
    hubGroup.add(hubRing);

    const splitterNode = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x38e8ff })
    );
    splitterNode.position.set(0, 0.85, 0.15);
    world.add(splitterNode);

    // 2. HOME 3D MODEL (SWEHome - left bottom)
    const homeGroup = new THREE.Group();
    homeGroup.position.set(-3.15, -1.6, 0.35);
    homeGroup.rotation.y = 0.36;
    world.add(homeGroup);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xdceeff, roughness: 0.35, metalness: 0.1 });
    const homeBase = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.35, 1.85), wallMat);
    homeGroup.add(homeBase);

    const roofMat = new THREE.MeshStandardMaterial({ color: 0x093b7a, roughness: 0.4, metalness: 0.3 });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.0, 4), roofMat);
    roof.position.y = 1.15;
    roof.rotation.y = Math.PI / 4;
    homeGroup.add(roof);

    // Windows that light up when fiber arrives!
    const homeWinMat = new THREE.MeshStandardMaterial({
      color: 0x1e4c78,
      emissive: 0x26d0ff,
      emissiveIntensity: 0.15,
      roughness: 0.15,
    });
    const winPositions: Array<[number, number, number]> = [
      [-0.6, 0.1, 0.94],
      [0.6, 0.1, 0.94],
      [-1.16, 0.1, 0],
      [1.16, 0.1, 0],
    ];
    winPositions.forEach(([x, y, z], idx) => {
      const win = new THREE.Mesh(new THREE.BoxGeometry(idx >= 2 ? 0.06 : 0.45, 0.44, idx >= 2 ? 0.52 : 0.06), homeWinMat);
      win.position.set(x, y, z);
      homeGroup.add(win);
    });

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.72, 0.07),
      new THREE.MeshStandardMaterial({ color: 0xff9436, emissive: 0xff7b1a, emissiveIntensity: 0.25 })
    );
    door.position.set(0, -0.31, 0.94);
    homeGroup.add(door);

    const homeLight = new THREE.PointLight(0x38e8ff, 0, 7);
    homeLight.position.set(0, 0.4, 1.3);
    homeGroup.add(homeLight);

    // Wi-Fi 3D expanding waves above the house
    const wifiRings: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const wr = new THREE.Mesh(
        new THREE.TorusGeometry(0.45 + i * 0.35, 0.022, 10, 48, Math.PI * 1.1),
        new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: 0 })
      );
      wr.position.set(0, 1.85, 0);
      wr.rotation.z = -Math.PI * 0.05;
      wifiRings.push(wr);
      homeGroup.add(wr);
    }

    // 3. BUSINESS 3D BUILDING (SWEBiz - right bottom + satellite interconnected office)
    const bizGroup = new THREE.Group();
    bizGroup.position.set(3.05, -1.05, 0.2);
    bizGroup.rotation.y = -0.35;
    world.add(bizGroup);

    const towerMat = new THREE.MeshStandardMaterial({ color: 0x0b3369, metalness: 0.55, roughness: 0.25 });
    const tower = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.75, 1.75), towerMat);
    bizGroup.add(tower);

    // Glass illuminated floor bands
    const bizGlassMat = new THREE.MeshStandardMaterial({
      color: 0x1b5c96,
      emissive: 0xff9436,
      emissiveIntensity: 0.15,
      metalness: 0.7,
      roughness: 0.15,
    });
    for (let row = 0; row < 4; row++) {
      const band = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.26, 1.8), bizGlassMat);
      band.position.y = -0.82 + row * 0.56;
      bizGroup.add(band);
    }

    // Secondary remote office for SWEBiz interconnection demonstration
    const remoteOffice = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.5, 1.0), towerMat);
    remoteOffice.position.set(1.95, -0.62, -0.7);
    bizGroup.add(remoteOffice);
    for (let r = 0; r < 2; r++) {
      const band2 = new THREE.Mesh(new THREE.BoxGeometry(1.09, 0.2, 1.04), bizGlassMat);
      band2.position.set(1.95, -0.85 + r * 0.48, -0.7);
      bizGroup.add(band2);
    }

    const bizLight = new THREE.PointLight(0xff9a3c, 0, 8);
    bizLight.position.set(0, 0.5, 1.4);
    bizGroup.add(bizLight);

    // 4. OPTICAL FIBER SPLINE CABLES DESCENDING FROM HUB -> SPLITTER -> HOME & BUSINESS
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 3.05, -0.4),
      new THREE.Vector3(0.18, 2.05, 0.1),
      new THREE.Vector3(-0.12, 1.35, 0.25),
      new THREE.Vector3(0, 0.85, 0.15),
    ]);
    const homeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.85, 0.15),
      new THREE.Vector3(-1.05, 0.15, 0.45),
      new THREE.Vector3(-2.15, -0.65, 0.6),
      new THREE.Vector3(-3.05, -1.5, 0.45),
    ]);
    const bizCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.85, 0.15),
      new THREE.Vector3(1.05, 0.25, 0.45),
      new THREE.Vector3(2.05, -0.2, 0.45),
      new THREE.Vector3(2.95, -0.55, 0.35),
    ]);
    const interconnectCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(3.35, -0.45, 0.15),
      new THREE.Vector3(4.15, 0.15, -0.2),
      new THREE.Vector3(4.85, -0.75, -0.55),
    ]);

    const addCable = (curve: THREE.CatmullRomCurve3, color: number, radius = 0.042) => {
      const outer = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 56, radius, 12, false),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.45 })
      );
      const inner = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 56, radius * 0.42, 8, false),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
      );
      world.add(outer, inner);
      return outer;
    };

    const trunkMesh = addCable(trunkCurve, 0x38e8ff, 0.055);
    const homeMesh = addCable(homeCurve, 0x38e8ff, 0.042);
    const bizMesh = addCable(bizCurve, 0xff9436, 0.042);
    const interMesh = addCable(interconnectCurve, 0xffb357, 0.028);

    // Traveling light pulses across all 4 fiber paths
    const pulseTex = makeGlowTexture('rgba(255,255,255,1)', 'rgba(56,232,255,0.75)');
    const pulseCount = isMobile ? 28 : 48;
    const pulsePos = new Float32Array(pulseCount * 3);
    const pulseGeo = new THREE.BufferGeometry();
    pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePos, 3));
    const pulses = new THREE.Points(
      pulseGeo,
      new THREE.PointsMaterial({
        size: 0.32,
        map: pulseTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    world.add(pulses);

    // Scroll listener to compute progress (0 -> 1) when in 'auto' mode
    let scrollProgress = 0.55;
    const updateScrollProgress = () => {
      const rect = container.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const raw = (vh - rect.top) / (vh + rect.height * 0.65);
      scrollProgress = Math.max(0.08, Math.min(1, raw));
    };
    updateScrollProgress();
    window.addEventListener('scroll', updateScrollProgress, { passive: true });

    let mouseX = 0;
    let mouseY = 0;
    const onPointer = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      mouseY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    };
    container.addEventListener('pointermove', onPointer, { passive: true });

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const cw = container.clientWidth || 720;
      const ch = container.clientHeight || 480;
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    });
    ro.observe(container);

    let raf = 0;
    let smoothProgress = 0.5;
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const activeStage = stageRef.current;

      const targetProgress =
        activeStage === 'network'
          ? 0.22
          : activeStage === 'home'
            ? 0.66
            : activeStage === 'business'
              ? 1.0
              : scrollProgress;
      smoothProgress += (targetProgress - smoothProgress) * 0.06;
      onStageProgress?.(smoothProgress);

      // Camera target based on selected stage or scroll descent
      let camX = 0;
      let camY = 1.65 - smoothProgress * 1.45;
      let camZ = 10.6;
      if (activeStage === 'network') {
        camX = 0;
        camY = 2.1;
        camZ = 8.4;
      } else if (activeStage === 'home') {
        camX = -2.0;
        camY = -0.35;
        camZ = 7.6;
      } else if (activeStage === 'business') {
        camX = 2.1;
        camY = -0.25;
        camZ = 7.8;
      }

      camera.position.x += (camX + mouseX * 0.45 - camera.position.x) * 0.05;
      camera.position.y += (camY - mouseY * 0.25 - camera.position.y) * 0.05;
      camera.position.z += (camZ - camera.position.z) * 0.05;
      camera.lookAt(camX * 0.55, camY - 0.35, 0);

      // Signal activation intensities
      const homePower = Math.max(0.15, Math.min(1, (smoothProgress - 0.28) / 0.35));
      const bizPower = Math.max(0.15, Math.min(1, (smoothProgress - 0.48) / 0.38));

      homeWinMat.emissiveIntensity = 0.2 + homePower * 1.65;
      homeLight.intensity = homePower * 3.4;
      bizGlassMat.emissiveIntensity = 0.2 + bizPower * 1.7;
      bizLight.intensity = bizPower * 3.6;

      (trunkMesh.material as THREE.MeshBasicMaterial).opacity = 0.45 + 0.45 * Math.min(1, smoothProgress * 2);
      (homeMesh.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.65 * homePower;
      (bizMesh.material as THREE.MeshBasicMaterial).opacity = 0.2 + 0.65 * bizPower;
      (interMesh.material as THREE.MeshBasicMaterial).opacity = 0.15 + 0.7 * bizPower;

      if (!reducedMotion) {
        hubRing.rotation.z = t * 0.8;
        hubCore.rotation.y = t * 0.35;

        // Expanding Wi-Fi rings above home
        wifiRings.forEach((ring, idx) => {
          const wave = (t * 0.75 + idx * 0.33) % 1;
          ring.scale.setScalar(0.6 + wave * 0.9);
          (ring.material as THREE.MeshBasicMaterial).opacity = (1 - wave) * homePower * 0.85;
        });

        // Animate photons descending trunk -> home -> business -> interconnect
        const attr = pulseGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < pulseCount; i++) {
          const lane = i % 4;
          const speed = lane === 0 ? 0.55 : lane === 3 ? 0.7 : 0.48;
          const u = (t * speed + i / pulseCount) % 1;
          const curve =
            lane === 0 ? trunkCurve : lane === 1 ? homeCurve : lane === 2 ? bizCurve : interconnectCurve;
          const pt = curve.getPointAt(u);
          attr.setXYZ(i, pt.x, pt.y, pt.z);
        }
        attr.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      window.removeEventListener('scroll', updateScrollProgress);
      container.removeEventListener('pointermove', onPointer);
      scene.traverse((obj: any) => {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) obj.material.forEach((m: any) => m.dispose?.());
        else obj.material?.dispose?.();
      });
      pulseTex.dispose();
      renderer.dispose();
    };
  }, []);

  return <div ref={wrapperRef} className="fiber-journey-canvas" aria-hidden="true" />;
}
