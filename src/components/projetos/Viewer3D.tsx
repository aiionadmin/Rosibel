"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

/** Viewer 3D básico (bancada box + órbita). GLB/OBJ reais: TODO upload + GLTFLoader. */
export function Viewer3D() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const w = mount.clientWidth || 640;
    const h = 360;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x141a31);

    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(2.2, 1.6, 2.8);

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    mount.appendChild(renderer.domElement);

    const light = new THREE.DirectionalLight(0xffffff, 1.1);
    light.position.set(3, 5, 2);
    scene.add(light);
    scene.add(new THREE.AmbientLight(0xbda77d, 0.35));

    const mat = new THREE.MeshStandardMaterial({
      color: 0x3a3a3a,
      metalness: 0.2,
      roughness: 0.45,
    });
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 0.65), mat);
    top.position.y = 0.9;
    scene.add(top);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.03), mat);
    apron.position.set(0, 0.82, 0.34);
    scene.add(apron);

    const grid = new THREE.GridHelper(6, 12, 0x3a4265, 0x2a3354);
    scene.add(grid);

    let frame = 0;
    let dragging = false;
    let prevX = 0;
    let theta = 0.6;
    const phi = 0.9;

    function render() {
      camera.position.x = 3.2 * Math.sin(theta) * Math.sin(phi);
      camera.position.z = 3.2 * Math.cos(theta) * Math.sin(phi);
      camera.position.y = 3.2 * Math.cos(phi) + 0.4;
      camera.lookAt(0, 0.7, 0);
      renderer.render(scene, camera);
    }

    function loop() {
      frame = requestAnimationFrame(loop);
      if (!dragging) theta += 0.004;
      render();
    }
    loop();

    function onDown(e: PointerEvent) {
      dragging = true;
      prevX = e.clientX;
    }
    function onMove(e: PointerEvent) {
      if (!dragging) return;
      theta -= (e.clientX - prevX) * 0.01;
      prevX = e.clientX;
    }
    function onUp() {
      dragging = false;
    }

    renderer.domElement.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    return () => {
      cancelAnimationFrame(frame);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div>
      <div className="font-mono-label mb-2 text-[var(--quartz)]">Viewer 3D (three.js)</div>
      <div ref={mountRef} className="w-full overflow-hidden rounded border border-white/10" />
      <p className="mt-2 text-xs text-[var(--muted)]">
        Arraste para orbitar. TODO: GLB/OBJ/STEP, textura da chapa real, medição 3D.
      </p>
    </div>
  );
}
