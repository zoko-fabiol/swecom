import { useEffect, useRef } from 'react';
import * as THREE from 'three';

function makeGlowTexture(inner: string, outer: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    grad.addColorStop(0, inner);
    grad.addColorStop(0.35, outer);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(canvas);
}

export default function FiberHero3D() {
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

    const width = container.clientWidth || 500;
    const height = container.clientHeight || 460;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(0, 0.2, 6.2);

    const ambient = new THREE.AmbientLight(0x88ccff, 1.3);
    const keyLight = new THREE.PointLight(0x00d4ff, 4, 18);
    keyLight.position.set(2.4, 2.8, 3.6);
    const rimLight = new THREE.PointLight(0xff8c32, 3.2, 16);
    rimLight.position.set(-2.8, -1.6, 2.6);
    scene.add(ambient, keyLight, rimLight);

    const root = new THREE.Group();
    scene.add(root);

    // Core glowing optical crystal
    const coreMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5ff,
      emissive: 0x0656b8,
      emissiveIntensity: 0.9,
      roughness: 0.12,
      metalness: 0.25,
      transmission: 0.35,
      transparent: true,
      opacity: 0.94,
    });
    const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.92, 1), coreMat);
    root.add(core);

    const wireCore = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.04, 1),
      new THREE.MeshBasicMaterial({ color: 0x6ce5ff, wireframe: true, transparent: true, opacity: 0.32 })
    );
    root.add(wireCore);

    // Glow halo behind core
    const glowTex = makeGlowTexture('rgba(56, 232, 255, 0.9)', 'rgba(8, 127, 224, 0.25)');
    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    halo.scale.set(4.5, 4.5, 1);
    root.add(halo);

    // 3 gyroscopic optical rings
    const ringColors = [0x38e8ff, 0x087fe0, 0xff9436];
    const rings: THREE.Mesh[] = [];
    [1.45, 1.85, 2.22].forEach((radius, idx) => {
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(radius, idx === 2 ? 0.025 : 0.035, 16, 96),
        new THREE.MeshStandardMaterial({
          color: ringColors[idx],
          emissive: ringColors[idx],
          emissiveIntensity: 0.85,
          roughness: 0.2,
          metalness: 0.7,
        })
      );
      r.rotation.set(idx * 0.7 + 0.4, idx * 0.5, idx * 0.3);
      rings.push(r);
      root.add(r);
    });

    // Plunging 3D optical fiber cables descending from the core toward the next section
    const curves = [
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.45, -1.1, 0.5),
        new THREE.Vector3(-0.35, -2.2, 0.2),
        new THREE.Vector3(0.05, -3.5, 0),
      ]),
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(-0.65, -1.0, -0.3),
        new THREE.Vector3(0.25, -2.15, -0.15),
        new THREE.Vector3(-0.08, -3.5, 0),
      ]),
    ];

    curves.forEach((curve, idx) => {
      const tubeGeo = new THREE.TubeGeometry(curve, 48, idx === 0 ? 0.045 : 0.028, 12, false);
      const tubeMat = new THREE.MeshBasicMaterial({
        color: idx === 0 ? 0x38e8ff : 0xff9436,
        transparent: true,
        opacity: idx === 0 ? 0.75 : 0.55,
      });
      root.add(new THREE.Mesh(tubeGeo, tubeMat));
    });

    // Traveling light pulses along the plunging cables
    const pulseCount = isMobile ? 16 : 28;
    const pulsePos = new Float32Array(pulseCount * 3);
    const pulseGeo = new THREE.BufferGeometry();
    pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePos, 3));
    const pulseTex = makeGlowTexture('rgba(255,255,255,1)', 'rgba(56,232,255,0.65)');
    const pulses = new THREE.Points(
      pulseGeo,
      new THREE.PointsMaterial({
        size: 0.26,
        map: pulseTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    root.add(pulses);

    // Ambient floating data dust
    const starCount = isMobile ? 45 : 95;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      starPos[i * 3] = (Math.random() - 0.5) * 8.5;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 6.5;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 4.5 - 0.5;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({
        size: 0.09,
        map: pulseTex,
        color: 0x9be7ff,
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    scene.add(stars);

    let mouseX = 0;
    let mouseY = 0;
    const onPointer = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      mouseX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      mouseY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointer, { passive: true });

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const w = container.clientWidth || 500;
      const h = container.clientHeight || 460;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(container);

    let raf = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();

      if (!reducedMotion) {
        core.rotation.y = t * 0.42;
        core.rotation.x = Math.sin(t * 0.5) * 0.25;
        wireCore.rotation.y = -t * 0.28;
        wireCore.rotation.z = t * 0.18;

        rings[0].rotation.x += 0.009;
        rings[0].rotation.y += 0.006;
        rings[1].rotation.y -= 0.008;
        rings[1].rotation.z += 0.005;
        rings[2].rotation.x -= 0.006;
        rings[2].rotation.z -= 0.007;

        stars.rotation.y = t * 0.04;

        root.rotation.y += (mouseX * 0.35 - root.rotation.y) * 0.06;
        root.rotation.x += (-mouseY * 0.22 - root.rotation.x) * 0.06;

        const attr = pulseGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < pulseCount; i++) {
          const curve = curves[i % curves.length];
          const progress = (t * 0.45 + i / pulseCount) % 1;
          const pt = curve.getPointAt(progress);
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
      window.removeEventListener('pointermove', onPointer);
      scene.traverse((obj: any) => {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) obj.material.forEach((m: any) => m.dispose?.());
        else obj.material?.dispose?.();
      });
      glowTex.dispose();
      pulseTex.dispose();
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="fiber-hero-canvas" aria-hidden="true" />;
}
