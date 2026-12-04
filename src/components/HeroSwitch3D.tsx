import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import {
  buildFiberLcPlug,
  buildRealisticRJ45Plug,
  createBraidedCableTexture,
  createBrushedMetalTexture,
  createGlowSpriteTexture,
  createServerVentTexture,
  setupStudioEnvironment,
} from '../lib/threeTextures';

/**
 * Fixed-placement realistic 3D Data Center Server Rack cluster for the Hero stage.
 * Uses brushed-metal & perforated-vent PBR textures, realistic seated LC/SFP+ plugs
 * on every inter-server patch cable, and a textured Cat6A RJ45 cable exiting cleanly
 * at the bottom-center to hand off seamlessly to ScrollCableRJ45.
 */
export default function HeroSwitch3D() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth <= 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    const w = container.clientWidth || 540;
    const h = container.clientHeight || 460;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const disposeEnv = setupStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    camera.position.set(0.25, 1.25, 6.2);
    camera.lookAt(0, -0.1, 0);

    const key = new THREE.DirectionalLight(0xfffaf2, 2.2);
    key.position.set(4.2, 6.0, 5.2);
    key.castShadow = true;
    const fill = new THREE.PointLight(0x28d7ff, 2.1, 15);
    fill.position.set(-2.8, 1.5, 3.4);
    const rim = new THREE.PointLight(0xff8c32, 1.6, 14);
    rim.position.set(3.0, -0.8, 2.6);
    const amb = new THREE.AmbientLight(0xd2e5f8, 0.8);
    scene.add(key, fill, rim, amb);

    // Rich hardware textures
    const brushedDarkTex = createBrushedMetalTexture('#141f30');
    const brushedSlateTex = createBrushedMetalTexture('#24344c');
    const ventTex = createServerVentTexture();
    const blueCableTex = createBraidedCableTexture('#052350', '#124b9e', 24, 2);
    const cyanCableTex = createBraidedCableTexture('#096c9e', '#26c8ff', 14, 2);
    const orangeCableTex = createBraidedCableTexture('#a84d12', '#ff8e36', 14, 2);

    const darkSteelMat = new THREE.MeshStandardMaterial({
      map: brushedDarkTex,
      metalness: 0.84,
      roughness: 0.3,
    });
    const slateSteelMat = new THREE.MeshStandardMaterial({
      map: brushedSlateTex,
      metalness: 0.8,
      roughness: 0.28,
    });
    const ventMat = new THREE.MeshStandardMaterial({
      map: ventTex,
      metalness: 0.65,
      roughness: 0.45,
    });
    const aluMat = new THREE.MeshStandardMaterial({ color: 0xb7c7da, metalness: 0.94, roughness: 0.18 });
    const cavityDarkMat = new THREE.MeshStandardMaterial({ color: 0x03070e, roughness: 0.9 });
    const glassDoorMat = new THREE.MeshPhysicalMaterial({
      color: 0xaaddff,
      transparent: true,
      opacity: 0.14,
      roughness: 0.06,
      metalness: 0.12,
      clearcoat: 1,
    });

    // Fixed architectural placement centered cleanly in view
    const root = new THREE.Group();
    root.position.set(0, 0.08, 0);
    root.rotation.set(0.14, -0.32, 0.01);
    scene.add(root);

    const leds: THREE.MeshStandardMaterial[] = [];

    const buildServerCabinet = (
      cx: number,
      cz: number,
      width: number,
      height: number,
      depth: number,
      bladeCount: number,
      portBladeIndex: number
    ) => {
      const cab = new THREE.Group();
      cab.position.set(cx, 0, cz);
      root.add(cab);

      const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), darkSteelMat);
      body.castShadow = true;
      body.receiveShadow = true;
      cab.add(body);

      const topPlinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.1, depth + 0.06), slateSteelMat);
      topPlinth.position.y = height / 2 + 0.04;
      const bottomPlinth = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.12, depth + 0.06), slateSteelMat);
      bottomPlinth.position.y = -height / 2 - 0.05;
      cab.add(topPlinth, bottomPlinth);

      // Perforated top ventilation grille
      const topVent = new THREE.Mesh(new THREE.BoxGeometry(width - 0.18, 0.02, depth - 0.24), ventMat);
      topVent.position.set(0, height / 2 + 0.095, 0);
      cab.add(topVent);

      // Vertical 19" mounting rails with screw notches
      const railOffset = width / 2 - 0.055;
      [-railOffset, railOffset].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.065, height - 0.08, 0.055), aluMat);
        rail.position.set(rx, 0, depth / 2 + 0.015);
        cab.add(rail);
      });

      const telemetryMat = new THREE.MeshStandardMaterial({
        color: 0x28d7ff,
        emissive: 0x28d7ff,
        emissiveIntensity: 1.35,
      });
      const telemetryBar = new THREE.Mesh(new THREE.BoxGeometry(width - 0.24, 0.028, 0.03), telemetryMat);
      telemetryBar.position.set(0, height / 2 - 0.095, depth / 2 + 0.026);
      cab.add(telemetryBar);

      const usableH = height - 0.34;
      const bladeH = (usableH / bladeCount) * 0.8;
      const stepY = usableH / bladeCount;

      const getBladeY = (b: number) => height / 2 - 0.24 - b * stepY - bladeH / 2;

      for (let b = 0; b < bladeCount; b++) {
        const by = getBladeY(b);
        const bladeFront = new THREE.Mesh(new THREE.BoxGeometry(width - 0.17, bladeH, 0.045), slateSteelMat);
        bladeFront.position.set(0, by, depth / 2 + 0.012);
        bladeFront.castShadow = true;
        cab.add(bladeFront);

        // Side rack ears / brushed grab handles
        [-width / 2 + 0.12, width / 2 - 0.12].forEach((hx) => {
          const ear = new THREE.Mesh(new THREE.BoxGeometry(0.032, bladeH * 0.7, 0.05), aluMat);
          ear.position.set(hx, by, depth / 2 + 0.04);
          cab.add(ear);
        });

        if (b === portBladeIndex) {
          // Network Patch / Fiber Switch Module inside the server rack
          const portCount = portBladeIndex === bladeCount - 1 ? 4 : 2;
          const startX = portCount === 4 ? -0.34 : -0.18;
          for (let p = 0; p < portCount; p++) {
            const px = startX + p * 0.2;
            const frame = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.13, 0.04), aluMat);
            frame.position.set(px, by - 0.01, depth / 2 + 0.035);
            const cav = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.09, 0.03), cavityDarkMat);
            cav.position.set(px, by - 0.01, depth / 2 + 0.044);
            cab.add(frame, cav);
          }
          // Twin SFP+ Optical cages
          const sfpBaseX = portCount === 4 ? 0.38 : 0.18;
          for (let s = 0; s < 2; s++) {
            const sx = sfpBaseX + s * 0.19;
            const sfp = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.13, 0.08), aluMat);
            sfp.position.set(sx, by - 0.01, depth / 2 + 0.048);
            const sfpCav = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.04), cavityDarkMat);
            sfpCav.position.set(sx, by - 0.01, depth / 2 + 0.072);
            cab.add(sfp, sfpCav);
          }
        } else {
          // Perforated NVMe / SAS enterprise drive caddies with aluminum ejector latches & micro-LEDs
          const bayCols = Math.max(3, Math.floor((width - 0.34) / 0.25));
          const bayW = (width - 0.36) / bayCols;
          for (let c = 0; c < bayCols; c++) {
            const bx = -((bayCols - 1) * bayW) / 2 + c * bayW;
            const caddyFrame = new THREE.Mesh(new THREE.BoxGeometry(bayW * 0.86, bladeH * 0.72, 0.032), ventMat);
            caddyFrame.position.set(bx, by, depth / 2 + 0.028);
            cab.add(caddyFrame);

            const latchBar = new THREE.Mesh(
              new THREE.BoxGeometry(bayW * 0.15, bladeH * 0.54, 0.04),
              new THREE.MeshStandardMaterial({
                color: c === 0 ? 0xd96e26 : 0x6c8299,
                metalness: 0.7,
                roughness: 0.3,
              })
            );
            latchBar.position.set(bx - bayW * 0.28, by, depth / 2 + 0.036);
            cab.add(latchBar);

            const ledMat = new THREE.MeshStandardMaterial({
              color: c % 3 === 0 ? 0x1ef59b : 0x28d7ff,
              emissive: c % 3 === 0 ? 0x1ef59b : 0x28d7ff,
              emissiveIntensity: 1.4,
            });
            leds.push(ledMat);
            const led = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.022, 0.02), ledMat);
            led.position.set(bx + bayW * 0.24, by + bladeH * 0.18, depth / 2 + 0.046);
            cab.add(led);
          }
        }
      }

      const glassPanel = new THREE.Mesh(new THREE.BoxGeometry(width - 0.15, height - 0.26, 0.016), glassDoorMat);
      glassPanel.position.set(0, -0.02, depth / 2 + 0.058);
      cab.add(glassPanel);

      return { getBladeY, depth };
    };

    // 3 interconnected realistic server racks, each with a real Patch/SFP+ bay so cables plug cleanly into ports
    const mainSpec = buildServerCabinet(0, 0.05, 1.58, 2.38, 1.28, 5, 4); // Core Rack: ports on bottom blade 4
    const leftSpec = buildServerCabinet(-1.38, -0.18, 0.98, 2.02, 1.12, 4, 0); // Left Rack: ports on top blade 0
    const rightSpec = buildServerCabinet(1.38, -0.18, 0.98, 2.02, 1.12, 4, 0); // Right Rack: ports on top blade 0

    // Helper matching root position (0, 0.08, 0) + Euler(0.14, -0.32, 0.01)
    const rotPoint = (x: number, y: number, z: number) => {
      const rx = 0.14;
      const ry = -0.32;
      const rz = 0.01;
      const y1 = y * Math.cos(rx) - z * Math.sin(rx);
      const z1 = y * Math.sin(rx) + z * Math.cos(rx);
      const x2 = x * Math.cos(ry) + z1 * Math.sin(ry);
      const z2 = -x * Math.sin(ry) + z1 * Math.cos(ry);
      const x3 = x2 * Math.cos(rz) - y1 * Math.sin(rz);
      const y3 = x2 * Math.sin(rz) + y1 * Math.cos(rz);
      return new THREE.Vector3(x3, y3 + 0.08, z2);
    };

    const mainY = mainSpec.getBladeY(4) - 0.01;
    const mainZ = 0.05 + mainSpec.depth / 2 + 0.072;
    const leftY = leftSpec.getBladeY(0) - 0.01;
    const leftZ = -0.18 + leftSpec.depth / 2 + 0.072;
    const rightY = rightSpec.getBladeY(0) - 0.01;
    const rightZ = -0.18 + rightSpec.depth / 2 + 0.072;

    // 1. Seated LC Fiber Plugs & Patch Cable: Left Rack SFP+ (x=-1.38+0.18) -> Center Rack SFP+ #1 (x=0.38)
    const leftSrcX = -1.38 + 0.18;
    const leftDstX = 0.38;
    const lcLeftSrc = buildFiberLcPlug(0x1aa8f0, 1.0);
    lcLeftSrc.position.set(leftSrcX, leftY, leftZ);
    const lcLeftDst = buildFiberLcPlug(0x1aa8f0, 1.0);
    lcLeftDst.position.set(leftDstX, mainY, mainZ);
    root.add(lcLeftSrc, lcLeftDst);

    const leftLinkCurve = new THREE.CatmullRomCurve3([
      rotPoint(leftSrcX, leftY, leftZ + 0.22),
      rotPoint(leftSrcX + 0.15, leftY - 0.12, leftZ + 0.56),
      rotPoint(-0.4, (leftY + mainY) * 0.5 - 0.18, mainZ + 0.65),
      rotPoint(leftDstX - 0.05, mainY - 0.06, mainZ + 0.44),
      rotPoint(leftDstX, mainY, mainZ + 0.22),
    ]);
    const leftPatchMesh = new THREE.Mesh(
      new THREE.TubeGeometry(leftLinkCurve, 44, 0.028, 12, false),
      new THREE.MeshPhysicalMaterial({
        map: cyanCableTex,
        color: 0x26bfff,
        roughness: 0.38,
        metalness: 0.15,
        clearcoat: 0.55,
      })
    );
    leftPatchMesh.castShadow = true;
    scene.add(leftPatchMesh);

    // 2. Seated LC Fiber Plugs & Patch Cable: Right Rack SFP+ (x=1.38+0.37) -> Center Rack SFP+ #2 (x=0.57)
    const rightSrcX = 1.38 + 0.37;
    const rightDstX = 0.57;
    const lcRightSrc = buildFiberLcPlug(0xff8e36, 1.0);
    lcRightSrc.position.set(rightSrcX, rightY, rightZ);
    const lcRightDst = buildFiberLcPlug(0xff8e36, 1.0);
    lcRightDst.position.set(rightDstX, mainY, mainZ);
    root.add(lcRightSrc, lcRightDst);

    const rightLinkCurve = new THREE.CatmullRomCurve3([
      rotPoint(rightSrcX, rightY, rightZ + 0.22),
      rotPoint(rightSrcX - 0.12, rightY - 0.18, rightZ + 0.52),
      rotPoint(1.05, (rightY + mainY) * 0.5 - 0.12, mainZ + 0.58),
      rotPoint(rightDstX + 0.05, mainY - 0.05, mainZ + 0.42),
      rotPoint(rightDstX, mainY, mainZ + 0.22),
    ]);
    const rightPatchMesh = new THREE.Mesh(
      new THREE.TubeGeometry(rightLinkCurve, 44, 0.028, 12, false),
      new THREE.MeshPhysicalMaterial({
        map: orangeCableTex,
        color: 0xff9138,
        roughness: 0.38,
        metalness: 0.15,
        clearcoat: 0.55,
      })
    );
    rightPatchMesh.castShadow = true;
    scene.add(rightPatchMesh);

    // 3. Realistic RJ45 Plug inserted in Main Server Port 1 + Textured Cat6A Blue Cable exiting exact bottom-center
    const mainPortX = -0.34;
    const { plug, ledMat: plugLed } = buildRealisticRJ45Plug(0.36);
    plugLed.color.set(0x1ef59b);
    plugLed.emissive.set(0x1ef59b);
    plugLed.emissiveIntensity = 1.6;
    plug.rotation.x = Math.PI / 2;
    plug.position.set(mainPortX, mainY, mainZ + 0.08);
    root.add(plug);

    const p0 = rotPoint(mainPortX, mainY, mainZ + 0.27);
    const p1 = rotPoint(mainPortX + 0.05, mainY - 0.18, mainZ + 0.64);
    const p2 = new THREE.Vector3(-0.18, -1.38, 1.05);
    const p3 = new THREE.Vector3(-0.04, -1.85, 0.72);
    const p4 = new THREE.Vector3(0.019, -2.35, 0.464);

    const fiberCurve = new THREE.CatmullRomCurve3([p0, p1, p2, p3, p4]);
    const mainCableMesh = new THREE.Mesh(
      new THREE.TubeGeometry(fiberCurve, 64, 0.068, 16, false),
      new THREE.MeshPhysicalMaterial({
        map: blueCableTex,
        color: 0x0a387c,
        roughness: 0.36,
        metalness: 0.18,
        clearcoat: 0.75,
      })
    );
    mainCableMesh.castShadow = true;
    scene.add(mainCableMesh);

    // Light data pulses streaming smoothly inside the fiber routes
    const glowTex = createGlowSpriteTexture('rgba(255,255,255,1)', 'rgba(56,232,255,0.75)');
    const pCount = isMobile ? 12 : 20;
    const pPos = new Float32Array(pCount * 3);
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pulses = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        size: 0.18,
        map: glowTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    scene.add(pulses);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const cw = container.clientWidth || 540;
      const ch = container.clientHeight || 460;
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
    });
    ro.observe(container);

    let raf = 0;
    let isVisible = true;
    const clock = new THREE.Clock();

    const animate = () => {
      if (!isVisible) {
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!reducedMotion) {
        leds.forEach((m, idx) => {
          m.emissiveIntensity = 0.65 + Math.sin(t * (3.2 + (idx % 7) * 1.1) + idx) * 0.75;
        });

        const attr = pGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < pCount; i++) {
          const curve = i % 3 === 0 ? leftLinkCurve : i % 3 === 1 ? rightLinkCurve : fiberCurve;
          const u = (t * 0.42 + i / pCount) % 1;
          const pt = curve.getPointAt(u);
          attr.setXYZ(i, pt.x, pt.y, pt.z);
        }
        attr.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible && !raf) animate();
      },
      { threshold: 0.05 }
    );
    io.observe(container);
    animate();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      disposeEnv();
      brushedDarkTex.dispose();
      brushedSlateTex.dispose();
      ventTex.dispose();
      blueCableTex.dispose();
      cyanCableTex.dispose();
      orangeCableTex.dispose();
      glowTex.dispose();
      scene.traverse((obj: any) => {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) obj.material.forEach((m: any) => m.dispose?.());
        else obj.material?.dispose?.();
      });
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="hero-switch-canvas" aria-hidden="true" />;
}
