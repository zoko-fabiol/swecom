import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { buildRealisticRJ45Plug, createGlowSpriteTexture, setupStudioEnvironment } from '../lib/threeTextures';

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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(w, h);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const disposeEnv = setupStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 100);
    camera.position.set(0.25, 1.25, 6.2);
    camera.lookAt(0, -0.1, 0);

    const key = new THREE.DirectionalLight(0xeef7ff, 1.9);
    key.position.set(3.5, 5, 4);
    const fill = new THREE.PointLight(0x28d7ff, 2.6, 15);
    fill.position.set(-2.6, 1.4, 3.2);
    const rim = new THREE.PointLight(0xff8c32, 2.0, 14);
    rim.position.set(2.8, -1.2, 2.5);
    scene.add(key, fill, rim);

    // Fixed non-interactive architectural placement (zero mouse movement)
    const root = new THREE.Group();
    root.rotation.set(0.18, -0.32, 0.02);
    scene.add(root);

    // 1U Brushed anodized chassis
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.72, 1.9),
      new THREE.MeshStandardMaterial({ color: 0x101c2e, metalness: 0.86, roughness: 0.26 })
    );
    root.add(chassis);

    const faceplate = new THREE.Mesh(
      new THREE.BoxGeometry(3.72, 0.64, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x22364f, metalness: 0.9, roughness: 0.22 })
    );
    faceplate.position.z = 0.96;
    root.add(faceplate);

    const accentBar = new THREE.Mesh(
      new THREE.BoxGeometry(3.5, 0.025, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x28d7ff, emissive: 0x28d7ff, emissiveIntensity: 1.4 })
    );
    accentBar.position.set(0, 0.27, 0.99);
    root.add(accentBar);

    const portMetalMat = new THREE.MeshStandardMaterial({ color: 0xb6c7d9, metalness: 0.95, roughness: 0.18 });
    const portDarkMat = new THREE.MeshStandardMaterial({ color: 0x050b14, roughness: 0.7 });
    const leds: THREE.MeshStandardMaterial[] = [];

    for (let i = 0; i < 6; i++) {
      const x = -1.28 + i * 0.36;
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.05), portMetalMat);
      frame.position.set(x, -0.02, 0.985);
      const cavity = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.16, 0.04), portDarkMat);
      cavity.position.set(x, -0.02, 0.995);
      root.add(frame, cavity);

      const ledMat = new THREE.MeshStandardMaterial({
        color: i === 0 ? 0x1ef59b : 0x28d7ff,
        emissive: i === 0 ? 0x1ef59b : 0x28d7ff,
        emissiveIntensity: i < 4 ? 1.6 : 0.35,
      });
      leds.push(ledMat);
      const led = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.02), ledMat);
      led.position.set(x + 0.06, 0.13, 1.0);
      root.add(led);
    }

    for (let s = 0; s < 2; s++) {
      const sx = 1.05 + s * 0.42;
      const sfp = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.22, 0.14), portMetalMat);
      sfp.position.set(sx, -0.02, 1.02);
      const latch = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.04, 0.06),
        new THREE.MeshStandardMaterial({ color: s === 0 ? 0x28d7ff : 0xff8c32, roughness: 0.35 })
      );
      latch.position.set(sx, -0.1, 1.08);
      root.add(sfp, latch);
    }

    // Transform helper matching root Euler(0.18, -0.32, 0.02) so the blue cable lands cleanly at canvas bottom-center
    const rotPoint = (x: number, y: number, z: number) => {
      const rx = 0.18;
      const ry = -0.32;
      const rz = 0.02;
      // Three.js default XYZ order: Rx -> Ry -> Rz
      const y1 = y * Math.cos(rx) - z * Math.sin(rx);
      const z1 = y * Math.sin(rx) + z * Math.cos(rx);
      const x2 = x * Math.cos(ry) + z1 * Math.sin(ry);
      const z2 = -x * Math.sin(ry) + z1 * Math.cos(ry);
      const x3 = x2 * Math.cos(rz) - y1 * Math.sin(rz);
      const y3 = x2 * Math.sin(rz) + y1 * Math.cos(rz);
      return new THREE.Vector3(x3, y3, z2);
    };

    // Fixed RJ45 plug inserted in Port 1 + continuous blue RJ45 cable exiting exact bottom-center of stage
    const { plug, ledMat: plugLed } = buildRealisticRJ45Plug(0.42);
    plugLed.color.set(0x1ef59b);
    plugLed.emissive.set(0x1ef59b);
    plugLed.emissiveIntensity = 1.6;
    plug.rotation.x = Math.PI / 2;
    plug.position.set(-1.28, -0.02, 1.15);
    root.add(plug);

    const p0 = rotPoint(-1.28, -0.02, 1.38);
    const p1 = rotPoint(-1.18, -0.22, 1.88);
    const p2 = new THREE.Vector3(-0.45, -0.92, 1.45);
    const p3 = new THREE.Vector3(-0.08, -1.55, 0.95);
    const p4 = new THREE.Vector3(0.019, -2.35, 0.464);

    const fiberCurve = new THREE.CatmullRomCurve3([p0, p1, p2, p3, p4]);
    scene.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(fiberCurve, 64, 0.068, 14, false),
        new THREE.MeshPhysicalMaterial({ color: 0x05224d, roughness: 0.3, metalness: 0.2, clearcoat: 0.85 })
      )
    );

    const sfpStart = rotPoint(1.05, -0.02, 1.1);
    const sfpMid1 = rotPoint(1.25, -0.28, 1.55);
    const sfpCurve = new THREE.CatmullRomCurve3([
      sfpStart,
      sfpMid1,
      new THREE.Vector3(0.95, -1.1, 1.1),
      new THREE.Vector3(0.55, -2.35, 0.35),
    ]);
    scene.add(
      new THREE.Mesh(
        new THREE.TubeGeometry(sfpCurve, 48, 0.032, 10, false),
        new THREE.MeshStandardMaterial({ color: 0xd96e26, emissive: 0xff6a00, emissiveIntensity: 0.35, roughness: 0.3 })
      )
    );

    const glowTex = createGlowSpriteTexture('rgba(255,255,255,1)', 'rgba(56,232,255,0.7)');
    const pCount = isMobile ? 10 : 18;
    const pPos = new Float32Array(pCount * 3);
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pulses = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({
        size: 0.22,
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
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!reducedMotion) {
        leds.forEach((m, idx) => {
          if (idx < 4) {
            m.emissiveIntensity = 1.0 + Math.sin(t * (4 + idx * 1.6)) * 0.7;
          }
        });

        const attr = pGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < pCount; i++) {
          const curve = i % 2 === 0 ? fiberCurve : sfpCurve;
          const u = (t * 0.4 + i / pCount) % 1;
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
      disposeEnv();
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
