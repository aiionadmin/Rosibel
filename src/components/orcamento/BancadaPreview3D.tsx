"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { FormaBancada } from "@/lib/bancada";

export function BancadaPreview3D({
  forma,
  a,
  b,
  c,
  d,
  color,
}: {
  forma: FormaBancada;
  a: number;
  b: number;
  c: number;
  d: number;
  color: string;
}) {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const w = mount.clientWidth || 480;
    const h = 320;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x141a31);
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 50);
    camera.position.set(2.4, 1.8, 2.8);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(w, h);
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.45));
    const dir = new THREE.DirectionalLight(0xffffff, 1);
    dir.position.set(2, 4, 3);
    scene.add(dir);
    scene.add(new THREE.GridHelper(6, 12, 0x3a4265, 0x2a3354));

    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(color),
      roughness: 0.4,
      metalness: 0.15,
    });
    const group = new THREE.Group();
    const thick = 0.04;

    function addBox(x: number, z: number, wBox: number, dBox: number) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(wBox, thick, dBox), mat);
      mesh.position.set(x + wBox / 2, 0.9, z + dBox / 2);
      group.add(mesh);
    }

    if (forma === "RETA") {
      addBox(-a / 2, -b / 2, a, b);
    } else if (forma === "L") {
      addBox(-a / 2, -b / 2, a, b);
      addBox(-a / 2, -b / 2, d, c);
    } else {
      addBox(-a / 2, -b / 2, a, b);
      addBox(-a / 2, -b / 2, d, c);
      addBox(a / 2 - d, -b / 2, d, c);
    }
    scene.add(group);

    let frame = 0;
    let t = 0.4;
    function loop() {
      frame = requestAnimationFrame(loop);
      t += 0.008;
      camera.position.x = Math.sin(t) * 3.2;
      camera.position.z = Math.cos(t) * 3.2;
      camera.lookAt(0, 0.8, 0);
      renderer.render(scene, camera);
    }
    loop();

    return () => {
      cancelAnimationFrame(frame);
      renderer.dispose();
      mount.removeChild(renderer.domElement);
    };
  }, [forma, a, b, c, d, color]);

  return (
    <div>
      <div className="font-mono-label mb-2 text-[var(--quartz)]">Prévia 3D</div>
      <div ref={mountRef} className="w-full overflow-hidden rounded border border-white/10" />
    </div>
  );
}
