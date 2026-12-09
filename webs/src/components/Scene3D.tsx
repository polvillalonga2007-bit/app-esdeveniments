"use client";

import { useEffect, useRef } from "react";
import type * as T from "three";
import { reduced } from "./motion";

type Three = typeof import("three");
type Kind = "cases" | "torre" | "mecanisme";
type Part = { mesh: T.Mesh; edges: T.LineSegments; delay: number; max: number; rise: number; baseY: number };
type Built = { group: T.Group; parts: Part[]; extra?: T.Object3D[]; tick?: (t: number, p: number) => void; radius: number; target: T.Vector3; zoom?: number };

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3);

/** Escena 3D de la portada: un model que es dibuixa en línies (el plànol) i, mentre baixes,
 *  s'omple de volum (l'obra). Tres models: cases (arquitectura), torre (constructora), mecanisme (enginyeria).
 *  Three.js es carrega a part, només quan la portada és a la vista; si el mòbil no té WebGL, queda el vídeo. */
export default function Scene3D({ kind, getP, className = "" }: { kind: Kind; getP: () => number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const getPRef = useRef(getP);
  getPRef.current = getP;

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let stop = () => {};
    let gone = false;
    (async () => {
      let THREE: Three;
      try { THREE = await import("three"); } catch { return; }
      if (gone) return;
      let renderer: T.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
      } catch { return; }
      const css = getComputedStyle(canvas);
      const col = (v: string, d: string) => new THREE.Color((css.getPropertyValue(v) || d).trim() || d);
      const accent = col("--accent", "#e04e1b");
      const ink = col("--ink", "#141518");
      const bg = col("--bg", "#eceae5");
      const dark = bg.getHSL({ h: 0, s: 0, l: 0 }).l < 0.35;
      const solid = dark ? new THREE.Color("#d8d6d0") : new THREE.Color("#f7f6f2");
      const concrete = dark ? new THREE.Color("#8d8b86") : new THREE.Color("#c9c6bf");

      const small = window.innerWidth < 760;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
      renderer.outputColorSpace = THREE.SRGBColorSpace;

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(small ? 38 : 30, 1, 0.1, 400);
      scene.add(new THREE.HemisphereLight(0xffffff, dark ? 0x223040 : 0xb8b2a6, dark ? 1.6 : 1.9));
      const sun = new THREE.DirectionalLight(0xffffff, 2.4);
      sun.position.set(10, 18, 8);
      scene.add(sun);
      const rim = new THREE.DirectionalLight(accent, dark ? 1.4 : 0.6);
      rim.position.set(-12, 6, -10);
      scene.add(rim);

      // Material helpers -------------------------------------------------
      const mats: T.Material[] = [];
      const geos: T.BufferGeometry[] = [];
      const meshMat = (c: T.Color, max = 1, metal = 0.05) => {
        const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.82, metalness: metal, transparent: true, opacity: 0, depthWrite: max >= 1 });
        mats.push(m);
        return { m, max };
      };
      const lineMat = () => {
        const m = new THREE.LineBasicMaterial({ color: accent.clone(), transparent: true, opacity: 0 });
        mats.push(m);
        return m;
      };
      const group = new THREE.Group();
      const parts: Part[] = [];
      const add = (geo: T.BufferGeometry, x: number, y: number, z: number, delay: number, opt: { c?: T.Color; max?: number; metal?: number; rise?: number; ry?: number; parent?: T.Object3D } = {}) => {
        geos.push(geo);
        const { m, max } = meshMat(opt.c ?? solid, opt.max ?? 1, opt.metal);
        const mesh = new THREE.Mesh(geo, m);
        mesh.position.set(x, y, z);
        if (opt.ry) mesh.rotation.y = opt.ry;
        const eg = new THREE.EdgesGeometry(geo, 25);
        geos.push(eg);
        const edges = new THREE.LineSegments(eg, lineMat());
        mesh.add(edges);
        (opt.parent ?? group).add(mesh);
        parts.push({ mesh, edges, delay, max, rise: opt.rise ?? 1.2, baseY: y });
        return mesh;
      };
      const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

      // Models -----------------------------------------------------------
      const glass = new THREE.Color(dark ? "#6f8fa3" : "#9db4c0").lerp(accent, 0.08);
      let built: Built;
      if (kind === "cases") {
        // Casa de volums desplaçats amb voladís, com una maqueta d'estudi
        add(box(12, 0.35, 8), 0, 0.17, 0, 0, { c: concrete, rise: 0.4 });
        add(box(6.2, 2.7, 4.6), -1.6, 1.7, 0.6, 0.08);
        add(box(5.9, 2.2, 0.06), -1.6, 1.6, 2.92, 0.16, { c: glass, max: 0.38, metal: 0.3 });
        add(box(7.6, 2.5, 3.8), 1.4, 4.3, -0.5, 0.24);
        add(box(0.06, 2.0, 3.4), 5.22, 4.25, -0.5, 0.32, { c: glass, max: 0.38, metal: 0.3 });
        add(box(7.2, 1.9, 0.06), 1.4, 4.25, 1.42, 0.32, { c: glass, max: 0.38, metal: 0.3 });
        add(new THREE.CylinderGeometry(0.12, 0.12, 2.9, 10), 4.6, 1.8, 0.9, 0.2, { c: concrete });
        add(box(3, 2.1, 3), -2.8, 6.6, -1, 0.4);
        add(box(2.4, 1.6, 0.06), -2.8, 6.55, 0.53, 0.46, { c: glass, max: 0.38, metal: 0.3 });
        add(box(8.6, 0.16, 4.4), 1.4, 5.63, -0.5, 0.5, { c: concrete });
        add(box(3.6, 0.14, 3.6), -2.8, 7.72, -1, 0.56, { c: concrete });
        // escala exterior
        for (let i = 0; i < 9; i++) add(box(1.2, 0.12, 0.42), -5.3, 0.4 + i * 0.32, 2.4 - i * 0.38, 0.12 + i * 0.012, { c: concrete, rise: 0.6 });
        // arbres de maqueta
        [[-4.8, -2.4, 1.1], [4.6, 2.7, 0.8], [5.4, -2.8, 1.3]].forEach(([x, z, s], i) => {
          add(new THREE.CylinderGeometry(0.06, 0.08, 1.4 * s, 6), x, 0.35 + 0.7 * s, z, 0.6 + i * 0.03, { c: concrete });
          add(new THREE.IcosahedronGeometry(0.9 * s, 0), x, 0.35 + 1.9 * s, z, 0.64 + i * 0.03, { c: dark ? new THREE.Color("#55705a") : new THREE.Color("#a9b99d") });
        });
        built = { group, parts, radius: 26, target: new THREE.Vector3(0, 3.2, 0) };
      } else if (kind === "torre") {
        // Edifici en construcció: plantes que pugen una a una, nucli de formigó i grua torre
        const floors = 11, fh = 0.95;
        add(box(9, 0.3, 9), 0, 0.15, 0, 0, { c: concrete, rise: 0.3 });
        add(box(1.6, floors * fh + 0.8, 1.6), 0, (floors * fh + 0.8) / 2 + 0.3, 0, 0.04, { c: concrete, rise: 2 });
        for (let i = 0; i < floors; i++) {
          const y = 0.3 + (i + 1) * fh;
          const d = 0.06 + (i / floors) * 0.6;
          add(box(6.4, 0.16, 6.4), 0, y, 0, d, { c: solid, rise: 1.6 });
          for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3], [0, 3], [3, 0]]) add(box(0.22, fh - 0.16, 0.22), x, y - fh / 2, z, d - 0.02, { c: concrete, rise: 1 });
          if (i < floors - 4) {
            add(box(6.2, fh - 0.22, 0.05), 0, y - fh / 2, 3.12, d + 0.05, { c: glass, max: 0.42, metal: 0.4, rise: 0.4 });
            add(box(0.05, fh - 0.22, 6.2), 3.12, y - fh / 2, 0, d + 0.05, { c: glass, max: 0.42, metal: 0.4, rise: 0.4 });
          }
        }
        // Grua: màstil de gelosia, ploma i contraploma (gira sola)
        const crane = new THREE.Group();
        crane.position.set(-5.6, 0, -2.4);
        group.add(crane);
        const H = floors * fh + 4.2;
        const lattice: number[] = [];
        const s = 0.32;
        for (let y = 0; y < H; y += 0.6) {
          const n = y + 0.6;
          for (const [a, b] of [[[-s, -s], [s, -s]], [[s, -s], [s, s]], [[s, s], [-s, s]], [[-s, s], [-s, -s]]]) {
            lattice.push(a[0], y, a[1], b[0], n, b[1], a[0], y, a[1], a[0], n, a[1]);
          }
        }
        const lg = new THREE.BufferGeometry();
        lg.setAttribute("position", new THREE.Float32BufferAttribute(lattice, 3));
        geos.push(lg);
        const mast = new THREE.LineSegments(lg, lineMat());
        crane.add(mast);
        const top = new THREE.Group();
        top.position.y = H;
        crane.add(top);
        add(box(13, 0.4, 0.5), 4.2, 0.2, 0, 0.7, { c: accent, parent: top, rise: 0 });
        add(box(4, 0.4, 0.5), -4.6, 0.2, 0, 0.72, { c: accent, parent: top, rise: 0 });
        add(box(1.4, 1, 1), -5.8, -0.4, 0, 0.74, { c: concrete, parent: top, rise: 0 });
        add(box(0.7, 0.9, 0.7), 0, -0.4, 0, 0.7, { c: accent, parent: top, rise: 0 });
        add(new THREE.ConeGeometry(0.5, 2.2, 4), 0, 1.4, 0, 0.72, { c: accent, parent: top, rise: 0 });
        const cable = add(box(0.03, 5, 0.03), 7.5, -2.5, 0, 0.78, { c: ink, parent: top, rise: 0 });
        add(box(0.9, 0.5, 0.9), 7.5, -5.2, 0, 0.8, { c: accent, parent: top, rise: 0 });
        built = {
          group, parts, extra: [mast], radius: 38, zoom: 0.04, target: new THREE.Vector3(0, 7.8, 0),
          tick: (t) => { top.rotation.y = Math.sin(t * 0.18) * 0.9 - 0.4; cable.scale.y = 1 + Math.sin(t * 0.4) * 0.15; },
        };
      } else {
        // Mecanisme: tren d'engranatges sobre una bancada, amb eixos i coixinets
        const gear = (r: number, teeth: number, th: number) => {
          const sh = new THREE.Shape();
          const ri = r * 0.86, step = (Math.PI * 2) / teeth;
          for (let i = 0; i < teeth; i++) {
            const a = i * step;
            const pts: [number, number][] = [[ri, a], [r, a + step * 0.18], [r, a + step * 0.48], [ri, a + step * 0.66]];
            pts.forEach(([rr, aa], k) => (i === 0 && k === 0 ? sh.moveTo : sh.lineTo).call(sh, Math.cos(aa) * rr, Math.sin(aa) * rr));
          }
          sh.closePath();
          const hole = new THREE.Path();
          hole.absarc(0, 0, r * 0.18, 0, Math.PI * 2, true);
          sh.holes.push(hole);
          if (r > 1.2) for (let k = 0; k < 5; k++) {
            const h = new THREE.Path();
            const a = (k / 5) * Math.PI * 2;
            h.absarc(Math.cos(a) * r * 0.52, Math.sin(a) * r * 0.52, r * 0.16, 0, Math.PI * 2, true);
            sh.holes.push(h);
          }
          const g = new THREE.ExtrudeGeometry(sh, { depth: th, bevelEnabled: false, curveSegments: 8 });
          g.translate(0, 0, -th / 2);
          return g;
        };
        add(box(14, 0.5, 5), 0, 0.25, 0, 0, { c: concrete, rise: 0.4 });
        const R1 = 3, R2 = 1.8, R3 = 1.2, y0 = 4.2;
        const x1 = -2.6, x2 = x1 + R1 * 0.93 + R2 * 0.93, x3 = x2 + (R2 + R3) * 0.93 * Math.cos(0.7), y3 = y0 + (R2 + R3) * 0.93 * Math.sin(0.7);
        const metal = dark ? new THREE.Color("#c9ccd1") : new THREE.Color("#e9e9e6");
        const g1 = add(gear(R1, 36, 0.7), x1, y0, 0, 0.1, { c: metal, metal: 0.5, rise: 2 });
        const g2 = add(gear(R2, 22, 0.7), x2, y0, 0, 0.22, { c: accent, metal: 0.3, rise: 2 });
        const g3 = add(gear(R3, 14, 0.7), x3, y3, 0, 0.34, { c: metal, metal: 0.5, rise: 2 });
        for (const [x, y] of [[x1, y0], [x2, y0], [x3, y3]]) {
          const c = new THREE.CylinderGeometry(0.28, 0.28, 3.4, 16);
          c.rotateX(Math.PI / 2);
          add(c, x, y, -0.6, 0.4, { c: concrete, metal: 0.6, rise: 1 });
          add(box(1.1, y - 0.5, 0.9), x, (y - 0.5) / 2 + 0.5, -2, 0.44, { c: solid, rise: 1 });
        }
        // brac articulat amb dues barres
        const arm = new THREE.Group();
        arm.position.set(x3, y3, 1.2);
        group.add(arm);
        add(box(4.6, 0.36, 0.3), 2.3, 0, 0, 0.6, { c: metal, metal: 0.4, parent: arm, rise: 0 });
        add(new THREE.CylinderGeometry(0.35, 0.35, 0.5, 18).rotateX(Math.PI / 2), 4.6, 0, 0, 0.66, { c: accent, parent: arm, rise: 0 });
        built = {
          group, parts, radius: 36, target: new THREE.Vector3(0.6, 3.8, 0),
          tick: (t, p) => {
            const w = t * (0.35 + p * 0.5);
            g1.rotation.z = w;
            g2.rotation.z = -w * (R1 / R2) + 0.08;
            g3.rotation.z = w * (R1 / R3) + 0.1;
            arm.rotation.z = Math.sin(t * 0.6) * 0.5 + 0.3;
          },
        };
      }
      scene.add(built.group);
      scene.fog = new THREE.Fog(bg, built.radius * 0.9, built.radius * 2.2);

      // Terra: retícula de plànol
      const grid = new THREE.GridHelper(80, 80, accent, accent);
      const gm = grid.material as T.Material;
      gm.transparent = true;
      gm.opacity = dark ? 0.16 : 0.12;
      mats.push(gm);
      scene.add(grid);

      // Bucle --------------------------------------------------------------
      const still = reduced();
      const t0 = performance.now();
      let mx = 0, my = 0, tx = 0, ty = 0;
      const onMove = (e: PointerEvent) => { tx = e.clientX / window.innerWidth - 0.5; ty = e.clientY / window.innerHeight - 0.5; };
      window.addEventListener("pointermove", onMove, { passive: true });

      const resize = () => {
        const r = canvas.getBoundingClientRect();
        renderer.setSize(r.width, r.height, false);
        camera.aspect = r.width / Math.max(1, r.height);
        // --shift (CSS): desplaça el model cap a la dreta sense retallar la retícula
        const shift = parseFloat(getComputedStyle(canvas).getPropertyValue("--shift")) || 0;
        if (shift) camera.setViewOffset(r.width, r.height, -shift * r.width, 0, r.width, r.height);
        else camera.clearViewOffset();
        camera.updateProjectionMatrix();
      };
      resize();
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);

      let visible = true, raf = 0;
      const frame = (now: number) => {
        raf = 0;
        const t = (now - t0) / 1000;
        const intro = still ? 1 : ease(t / 2.6);
        const p = still ? 1 : clamp(getPRef.current());
        mx += (tx - mx) * 0.05;
        my += (ty - my) * 0.05;
        for (const pt of built.parts) {
          const a = ease((intro - pt.delay * 0.7) / 0.35); // aparició en línies
          const f = ease((p - pt.delay * 0.75) / 0.28); // s'omple de volum
          (pt.edges.material as T.LineBasicMaterial).opacity = a * (1 - f * 0.55);
          (pt.edges.material as T.LineBasicMaterial).color.copy(accent).lerp(ink, f * 0.6);
          (pt.mesh.material as T.MeshStandardMaterial).opacity = f * pt.max;
          (pt.mesh.material as T.MeshStandardMaterial).depthWrite = f > 0.9 && pt.max >= 1;
          pt.mesh.position.y = pt.baseY - (1 - a) * pt.rise;
        }
        built.extra?.forEach((o) => (((o as T.LineSegments).material as T.LineBasicMaterial).opacity = intro * 0.9));
        built.tick?.(t, p);
        const ang = -0.7 + p * 1.15 + mx * 0.35 + (still ? 0 : Math.sin(t * 0.12) * 0.05);
        const rad = built.radius * (1.08 - p * (built.zoom ?? 0.18)) * (small ? 1.25 : 1);
        const elev = 0.42 - p * 0.18 - my * 0.12;
        camera.position.set(Math.sin(ang) * rad * Math.cos(elev), built.target.y + Math.sin(elev) * rad, Math.cos(ang) * rad * Math.cos(elev));
        camera.lookAt(built.target);
        renderer.render(scene, camera);
        if (visible && !still) raf = requestAnimationFrame(frame);
      };
      const io = new IntersectionObserver(([e]) => {
        visible = e.isIntersecting;
        if (visible && !raf) raf = requestAnimationFrame(frame);
      });
      io.observe(canvas);
      const onScroll = () => { if (still && !raf) raf = requestAnimationFrame(frame); };
      window.addEventListener("scroll", onScroll, { passive: true });
      raf = requestAnimationFrame(frame);
      canvas.classList.add("is-on");

      stop = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("scroll", onScroll);
        geos.forEach((g) => g.dispose());
        mats.forEach((m) => m.dispose());
        renderer.dispose();
      };
    })();
    return () => { gone = true; stop(); };
  }, [kind]);

  return <canvas ref={ref} className={`scene3d ${className}`} aria-hidden />;
}
