import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { buildRealisticRJ45Plug, createBraidedCableTexture } from '../lib/threeTextures';

/**
 * Continuous 3D blue RJ45 Ethernet cable anchored strictly between the Hero
 * Server's blue cable exit (top) and the Campus 3D Splitter entry (bottom).
 * Optimized: renders on demand on scroll/resize (0% idle CPU/GPU when stationary)
 * and avoids heavy PMREM environment generation.
 */
export default function ScrollCableRJ45({ targetId = 'campus-3d' }: { targetId?: string }) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isMobile = window.innerWidth <= 768;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: !isMobile, alpha: true, powerPreference: 'high-performance' });
    } catch {
      return;
    }

    let cw = container.clientWidth || window.innerWidth;
    let ch = container.clientHeight || window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.setSize(cw, ch);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const fov = 34;
    const camZ = 14;
    const camera = new THREE.PerspectiveCamera(fov, cw / ch, 0.1, 60);
    camera.position.set(0, 0, camZ);
    camera.lookAt(0, 0, 0);

    // Lightweight directional + hemisphere lighting (no expensive PMREM cubemap)
    const hemi = new THREE.HemisphereLight(0xf6fbff, 0x3b638c, 1.15);
    const key = new THREE.DirectionalLight(0xffffff, 2.0);
    key.position.set(2.5, 4, 6);
    const rim = new THREE.DirectionalLight(0x88ccff, 0.9);
    rim.position.set(-3, -2, 3);
    scene.add(hemi, key, rim);

    const assembly = new THREE.Group();
    scene.add(assembly);

    const { plug, ledMat: plugLedMat } = buildRealisticRJ45Plug(0.76);
    plugLedMat.color.set(0x16293d);
    plugLedMat.emissive.set(0x000000);
    plugLedMat.emissiveIntensity = 0;
    assembly.add(plug);

    const cableTex = createBraidedCableTexture('#05224d', '#114494', 36, 2);
    const cableMat = new THREE.MeshPhysicalMaterial({
      map: cableTex,
      color: 0x0a387c,
      roughness: 0.36,
      metalness: 0.18,
      clearcoat: 0.78,
    });
    const cableMesh = new THREE.Mesh(new THREE.BufferGeometry(), cableMat);
    assembly.add(cableMesh);

    let prevConnected = false;
    let lastCssCx = '';
    let lastCssTop = '';
    let lastCssBottom = '';
    let lastCssHalfW = '';
    let scheduledRaf = 0;

    const updateScene = () => {
      scheduledRaf = 0;

      const worldHalfH = camZ * Math.tan((fov * Math.PI) / 360);
      const worldHalfW = worldHalfH * (cw / ch);
      const sxToX = (sx: number) => ((sx - cw * 0.5) / (cw * 0.5)) * worldHalfW;
      const syToY = (sy: number) => ((ch * 0.5 - sy) / (ch * 0.5)) * worldHalfH;
      const yToSy = (wy: number) => ((worldHalfH - wy) / (2 * worldHalfH)) * ch;

      const heroEl = document.getElementById('hero-switch-stage');
      const campusCanvas = document.getElementById('campus-3d-canvas') || document.getElementById('campus-viewport');
      const campusEl = document.getElementById('campus-viewport') || document.getElementById(targetId);
      const heroRect = heroEl?.getBoundingClientRect();
      const campusRect = campusEl?.getBoundingClientRect();
      const canvasRect = campusCanvas?.getBoundingClientRect();

      const startSX = heroRect ? heroRect.left + heroRect.width * 0.5 : cw * 0.5;
      const startSY = heroRect ? heroRect.bottom - 2 : -40;

      const destSX = canvasRect
        ? canvasRect.left + canvasRect.width * 0.5
        : campusRect
          ? campusRect.left + campusRect.width * 0.5
          : cw * 0.5;
      const centerSX = cw * 0.5;
      const approachingCampus = Boolean(campusRect && campusRect.top < ch * 0.92);
      const targetCenterSX = approachingCampus ? destSX : centerSX;

      const scrollPastRouter = Math.max(0, ch * 0.58 - startSY);
      const leaveRouterT = Math.min(1, scrollPastRouter / Math.max(220, ch * 0.38));
      const easedLeave = leaveRouterT * leaveRouterT * (3 - 2 * leaveRouterT);
      const plugSX = startSX + (targetCenterSX - startSX) * easedLeave;

      const cruisingSY = Math.min(ch * 0.76, startSY + 52 + scrollPastRouter * 1.18);
      const minBelowRouterSY = startSY + 24;
      const desiredPlugSY = Math.max(minBelowRouterSY, cruisingSY);

      const handoffTopSY = canvasRect ? canvasRect.top : campusRect ? campusRect.top : ch + 200;
      const splitterPortSY = canvasRect
        ? canvasRect.top + canvasRect.height * 0.54
        : campusRect
          ? campusRect.top + campusRect.height * 0.52
          : ch + 300;

      const insideCampus = Boolean(campusRect && desiredPlugSY >= handoffTopSY + 6 && handoffTopSY < ch);
      const insideT = insideCampus
        ? Math.max(0, Math.min(1, (desiredPlugSY - (handoffTopSY + 6)) / Math.max(70, splitterPortSY - (handoffTopSY + 6))))
        : 0;

      const isNowConnected = insideCampus && insideT >= 0.94 && handoffTopSY > -splitterPortSY;
      if (isNowConnected !== prevConnected) {
        prevConnected = isNowConnected;
        window.dispatchEvent(new CustomEvent('swecom-rj45-connected', { detail: isNowConnected }));
      }
      window.dispatchEvent(
        new CustomEvent('swecom-rj45-progress', {
          detail: { insideCampus, insertT: insideT, connected: isNowConnected },
        })
      );

      const plugSY = insideCampus ? handoffTopSY + 4 : desiredPlugSY;
      const plugWorldX = sxToX(plugSX);
      const plugWorldY = syToY(plugSY);

      const cableHasSpan = plugSY - startSY > 8 && startSY < ch + 20 && (!campusRect || handoffTopSY > 0);

      assembly.visible = cableHasSpan;
      plug.visible = cableHasSpan && !insideCampus;
      plug.position.set(plugWorldX, plugWorldY, 0);
      plug.rotation.set(0, 0, 0);

      const endCableSX = insideCampus ? destSX : plugSX;
      const startWorldX = sxToX(startSX);
      const startWorldY = syToY(startSY);
      const endCableX = sxToX(endCableSX);
      const endCableSY = insideCampus ? handoffTopSY + 2 : plugSY;
      const endCableY = Math.min(startWorldY - 0.05, syToY(endCableSY));

      const spanY = Math.max(0.1, startWorldY - endCableY);
      const dropY = Math.max(endCableY + 0.05, startWorldY - Math.min(0.6, spanY * 0.22));
      const verticalEntryY = Math.max(endCableY + 0.06, dropY - Math.min(1.6, spanY * 0.45));
      const midX = startWorldX + (endCableX - startWorldX) * 0.55;
      const midY = (dropY + verticalEntryY) * 0.5;

      if (cableHasSpan) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(startWorldX, startWorldY, 0),
          new THREE.Vector3(startWorldX, dropY, 0),
          new THREE.Vector3(midX, midY, 0),
          new THREE.Vector3(endCableX, verticalEntryY, 0),
          new THREE.Vector3(endCableX, endCableY, 0),
        ]);
        cableMesh.geometry.dispose();
        cableMesh.geometry = new THREE.TubeGeometry(curve, 28, 0.112, 10, false);
      }

      const halfPx = Math.max(7, (0.105 / worldHalfH) * (ch * 0.5));
      const isCenteredVertical = Math.abs(startSX - endCableSX) < 24 || startSY < 0;
      const bandTopRawSY = isCenteredVertical ? startSY : yToSy(verticalEntryY);
      const bandTopSY = Math.max(0, bandTopRawSY);
      const plugAttachSY = ((worldHalfH - (plugWorldY + 0.44)) / (2 * worldHalfH)) * ch;
      const rawBottomSY = insideCampus ? handoffTopSY : plugAttachSY;
      const bandBottomSY = cableHasSpan ? Math.max(bandTopSY, Math.min(ch, rawBottomSY)) : bandTopSY;

      const nextCx = `${endCableSX.toFixed(0)}px`;
      const nextTop = `${bandTopSY.toFixed(0)}px`;
      const nextBottom = `${bandBottomSY.toFixed(0)}px`;
      const nextHalfW = `${halfPx.toFixed(0)}px`;

      const rootStyle = document.documentElement.style;
      if (nextCx !== lastCssCx) {
        lastCssCx = nextCx;
        rootStyle.setProperty('--rj45-cx', nextCx);
      }
      if (nextTop !== lastCssTop) {
        lastCssTop = nextTop;
        rootStyle.setProperty('--rj45-top', nextTop);
      }
      if (nextBottom !== lastCssBottom) {
        lastCssBottom = nextBottom;
        rootStyle.setProperty('--rj45-bottom', nextBottom);
      }
      if (nextHalfW !== lastCssHalfW) {
        lastCssHalfW = nextHalfW;
        rootStyle.setProperty('--rj45-half-w', nextHalfW);
      }

      renderer.render(scene, camera);
    };

    const scheduleRender = () => {
      if (!scheduledRaf) {
        scheduledRaf = requestAnimationFrame(updateScene);
      }
    };

    scheduleRender();
    window.addEventListener('scroll', scheduleRender, { passive: true });

    const ro = new ResizeObserver(() => {
      if (!container) return;
      cw = container.clientWidth || window.innerWidth;
      ch = container.clientHeight || window.innerHeight;
      camera.aspect = cw / ch;
      camera.updateProjectionMatrix();
      renderer.setSize(cw, ch);
      scheduleRender();
    });
    ro.observe(container);

    return () => {
      if (scheduledRaf) cancelAnimationFrame(scheduledRaf);
      ro.disconnect();
      window.removeEventListener('scroll', scheduleRender);
      cableTex.dispose();
      scene.traverse((obj: any) => {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) obj.material.forEach((m: any) => m.dispose?.());
        else obj.material?.dispose?.();
      });
      renderer.dispose();
    };
  }, [targetId]);

  return (
    <div className="rj45-scroll-backdrop" aria-hidden="true">
      <div ref={mountRef} className="rj45-rail-canvas" />
    </div>
  );
}
