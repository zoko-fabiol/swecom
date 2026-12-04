import { useEffect, useRef } from 'react';
import * as THREE from 'three';

export default function FiberNetwork3D() {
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

    const w = container.clientWidth || 440;
    const h = container.clientHeight || 320;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(w, h);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    camera.position.set(0, 0.4, 5.4);

    const group = new THREE.Group();
    scene.add(group);

    // Wireframe optical globe
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(1.75, 22, 16),
      new THREE.MeshBasicMaterial({ color: 0x0b74d4, wireframe: true, transparent: true, opacity: 0.24 })
    );
    group.add(globe);

    // Inner bright core
    const inner = new THREE.Mesh(
      new THREE.SphereGeometry(1.58, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0x062c5e, transparent: true, opacity: 0.65 })
    );
    group.add(inner);

    // 10 city nodes distributed around the front/top hemisphere
    const coords: Array<[number, number]> = [
      [0.1, 0.2],
      [-0.5, 0.4],
      [0.65, 0.45],
      [-0.8, -0.25],
      [0.4, -0.55],
      [-0.25, 0.85],
      [0.85, -0.1],
      [-0.95, 0.2],
      [0.15, -0.9],
      [-0.4, -0.75],
    ];
    const nodePositions = coords.map(([lat, lon]) => {
      const r = 1.78;
      return new THREE.Vector3(
        r * Math.cos(lat) * Math.sin(lon),
        r * Math.sin(lat),
        r * Math.cos(lat) * Math.cos(lon)
      );
    });

    const nodeMat = new THREE.MeshBasicMaterial({ color: 0xff9d42 });
    const hubMat = new THREE.MeshBasicMaterial({ color: 0x38e8ff });
    nodePositions.forEach((pos, idx) => {
      const node = new THREE.Mesh(new THREE.SphereGeometry(idx < 2 ? 0.085 : 0.055, 12, 12), idx < 2 ? hubMat : nodeMat);
      node.position.copy(pos);
      group.add(node);
    });

    // Optical arcs linking hubs to cities
    const curves: THREE.QuadraticBezierCurve3[] = [];
    for (let i = 1; i < nodePositions.length; i++) {
      const a = nodePositions[i % 2 === 0 ? 0 : 1];
      const b = nodePositions[i];
      const mid = a.clone().add(b).multiplyScalar(0.5).normalize().multiplyScalar(2.35);
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      curves.push(curve);
      const lineGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(28));
      const line = new THREE.Line(
        lineGeo,
        new THREE.LineBasicMaterial({ color: i % 2 === 0 ? 0x38e8ff : 0xff9436, transparent: true, opacity: 0.6 })
      );
      group.add(line);
    }

    // Moving signal packets along arcs
    const packets = curves.map((_, idx) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 8, 8),
        new THREE.MeshBasicMaterial({ color: idx % 2 === 0 ? 0xffffff : 0xffb357 })
      );
      group.add(m);
      return m;
    });

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const cw = container.clientWidth || 440;
      const ch = container.clientHeight || 320;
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
        group.rotation.y = Math.sin(t * 0.35) * 0.45;
        group.rotation.x = Math.cos(t * 0.25) * 0.12;
        packets.forEach((pkt, idx) => {
          const u = (t * 0.55 + idx * 0.17) % 1;
          pkt.position.copy(curves[idx].getPointAt(u));
        });
      }
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      scene.traverse((obj: any) => {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) obj.material.forEach((m: any) => m.dispose?.());
        else obj.material?.dispose?.();
      });
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="fiber-network-canvas" aria-hidden="true" />;
}
