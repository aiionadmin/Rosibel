"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

/** Viewer 3D com órbita, textura procedural da pedra, upload GLB e medição entre 2 cliques. */
export function Viewer3D() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState("Bancada demo");
  const [measureLabel, setMeasureLabel] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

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
    scene.add(new THREE.GridHelper(6, 12, 0x3a4265, 0x2a3354));

    // procedural stone texture
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#3a3a3a";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 80; i++) {
      ctx.strokeStyle = `rgba(200,200,200,${0.05 + Math.random() * 0.15})`;
      ctx.beginPath();
      ctx.moveTo(Math.random() * 256, Math.random() * 256);
      ctx.quadraticCurveTo(Math.random() * 256, Math.random() * 256, Math.random() * 256, Math.random() * 256);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 1);

    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.45,
      metalness: 0.1,
    });

    const root = new THREE.Group();
    scene.add(root);

    function setDemo() {
      root.clear();
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 0.65), mat);
      top.position.y = 0.9;
      root.add(top);
      const apron = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.03), mat);
      apron.position.set(0, 0.82, 0.34);
      root.add(apron);
      setStatus("Bancada demo + textura procedural");
    }
    setDemo();

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const picks: THREE.Vector3[] = [];
    const markers: THREE.Mesh[] = [];

    function addMarker(p: THREE.Vector3) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.03),
        new THREE.MeshBasicMaterial({ color: 0xbda77d }),
      );
      m.position.copy(p);
      scene.add(m);
      markers.push(m);
    }

    function onClick(ev: MouseEvent) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(root.children, true);
      if (!hits.length) return;
      const p = hits[0].point.clone();
      picks.push(p);
      addMarker(p);
      if (picks.length >= 2) {
        const d = picks[0].distanceTo(picks[1]);
        setMeasureLabel(`Medição 3D: ${d.toFixed(3)} m`);
        picks.length = 0;
        setTimeout(() => {
          markers.splice(0).forEach((m) => scene.remove(m));
        }, 2500);
      }
    }
    renderer.domElement.addEventListener("click", onClick);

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

    const onFile = async (file: File) => {
      const url = URL.createObjectURL(file);
      const loader = new GLTFLoader();
      try {
        const gltf = await loader.loadAsync(url);
        root.clear();
        root.add(gltf.scene);
        setStatus(`GLB: ${file.name}`);
        setMeasureLabel(null);
      } catch {
        setStatus("Falha ao ler GLB — use .glb/.gltf");
      } finally {
        URL.revokeObjectURL(url);
      }
    };

    const input = fileRef.current;
    const handler = () => {
      const f = input?.files?.[0];
      if (f) void onFile(f);
    };
    input?.addEventListener("change", handler);

    return () => {
      cancelAnimationFrame(frame);
      input?.removeEventListener("change", handler);
      renderer.domElement.removeEventListener("click", onClick);
      renderer.domElement.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono-label text-[var(--quartz)]">Viewer 3D (three.js + GLB)</div>
        <label className="rp-btn rp-btn-ghost cursor-pointer px-3 py-1 text-xs">
          Carregar GLB
          <input ref={fileRef} type="file" accept=".glb,.gltf" className="hidden" />
        </label>
      </div>
      <div ref={mountRef} className="w-full overflow-hidden rounded border border-white/10" />
      <p className="mt-2 text-xs text-[var(--muted)]">{status}</p>
      {measureLabel ? <p className="text-sm text-[var(--quartz)]">{measureLabel}</p> : (
        <p className="text-xs text-[var(--muted)]">Clique dois pontos no modelo para medir. Arraste para orbitar.</p>
      )}
      <p className="mt-1 text-xs text-[var(--muted)]">TODO: STEP/IGES via OpenCascade; textura da chapa real do estoque.</p>
    </div>
  );
}
