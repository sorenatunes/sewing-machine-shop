// 3D models of the accessories. They are sold on their own and also lie around the machines.
// Every model stands on y = 0.
import * as THREE from 'three';
import * as P from './parts.js';
import { tapeTexture } from './textures.js';

export function spool(parent, m, color, position = [0, 0, 0], { radius = 0.2, height = 0.4 } = {}) {
  const reel = P.group(parent, position);
  const rim = radius * 1.32;
  const flange = height * 0.13;
  P.lathe(reel, m.birch, [[0, 0], [rim * 0.93, 0], [rim, flange * 0.4], [rim * 0.9, flange], [radius * 0.5, flange * 1.2], [0, flange * 1.2]], [0, 0, 0]);
  P.lathe(reel, m.birch, [[0, 0], [radius * 0.5, 0], [rim * 0.9, flange * 0.2], [rim, flange * 0.8], [rim * 0.93, flange * 1.2], [0, flange * 1.2]], [0, height - flange * 1.2, 0]);
  P.lathe(reel, m.thread(color), [[radius * 0.85, 0], [radius, height * 0.1], [radius * 1.04, height * 0.37], [radius, height * 0.64], [radius * 0.85, height * 0.74]], [0, height * 0.13, 0]);
  P.cylinder(reel, m.dark, radius * 0.22, 0.01, [0, height + 0.001, 0]);
  return reel;
}

function threads(parent, m) {
  const colors = ['#b3202e', '#d8641f', '#e0ad1c', '#4d7a3c', '#1d8a82', '#2f6db5', '#1d3461', '#6b3f8c', '#d4668a', '#f0ead8', '#6b4327', '#232325'];
  P.slab(parent, m.walnut, { x: [-1.55, 1.55], z: [-0.6, 0.6], y: [0, 0.14], radius: 0.12, bevel: 0.03 });
  colors.forEach((color, i) => {
    const x = -1.25 + (i % 6) * 0.5;
    const z = i < 6 ? -0.27 : 0.27;
    spool(parent, m, color, [x, 0.14, z], { radius: 0.15, height: 0.42 });
  });
}

function needles(parent, m) {
  P.slab(parent, m.nickel, { x: [-0.8, 0.8], z: [-0.45, 0.45], y: [0, 0.16], radius: 0.14, bevel: 0.035 });
  P.box(parent, m.felt, [1.4, 0.05, 0.7], [0, 0.17, 0], 0.02);
  for (let i = 0; i < 6; i += 1) {
    const z = -0.24 + i * 0.096;
    P.cylinder(parent, m.chrome, 0.014, 0.82, [-0.04, 0.215, z], 'x', { segments: 8 });
    P.cylinder(parent, m.chrome, 0.026, 0.22, [-0.53, 0.215, z], 'x', { segments: 10 });
    P.cylinder(parent, m.chrome, 0.014, 0.12, [0.43, 0.215, z], 'x', { top: 0.001, segments: 8 });
  }
  const lid = P.group(parent, [0, 0.14, -0.46]);
  lid.rotation.x = -1.95;
  P.box(lid, m.nickel, [1.6, 0.07, 0.9], [0, 0, 0.45], 0.03);
  P.box(lid, m.floral, [1.4, 0.02, 0.72], [0, -0.04, 0.45], 0.005);
}

function oil(parent, m) {
  P.lathe(parent, m.brass, [[0, 0], [0.5, 0], [0.54, 0.05], [0.52, 0.09], [0.52, 0.6], [0.55, 0.64], [0.46, 0.72], [0.18, 0.88], [0.15, 0.98], [0.2, 1.0], [0.2, 1.08], [0, 1.1]], [0, 0, 0]);
  P.tube(parent, m.brass, [[0, 1.08, 0], [0.12, 1.4, 0], [0.38, 1.66, 0], [0.82, 1.88, 0]], 0.045);
  P.cylinder(parent, m.chrome, 0.03, 0.2, [0.9, 1.92, 0], 'x', { top: 0.012 }).rotation.z = 0.45;
  P.cylinder(parent, m.felt, 0.528, 0.3, [0, 0.34, 0]);
  for (const y of [0.19, 0.49]) P.torus(parent, m.brass, 0.53, 0.014, [0, y, 0], 'y');
}

function scissors(parent, m) {
  for (const side of [-1, 1]) {
    const half = P.group(parent, [0, side > 0 ? 0.075 : 0.035, 0]);
    half.rotation.y = -side * 0.17; // open, so blades and handles cross
    // Blade, lying flat.
    const blade = new THREE.Shape();
    blade.moveTo(-0.1, 0);
    blade.lineTo(1.35, 0);
    blade.quadraticCurveTo(0.75, side * 0.17, 0, side * 0.16);
    blade.closePath();
    const steel = P.extrude(blade, 0.014, 0.012);
    steel.rotateX(-Math.PI / 2);
    P.mesh(half, steel, m.chrome);
    P.tube(half, m.brass, [[0, 0, -side * 0.06], [-0.35, 0, -side * 0.09], [-0.6, 0, -side * 0.2]], 0.045);
    P.torus(half, m.brass, 0.2, 0.05, [-0.79, 0, -side * 0.27], 'y').scale.set(1.25, 1, 1);
  }
  P.screw(parent, m, [0, 0.09, 0], 'y', 0.06);
}

function pincushion(parent, m) {
  P.sphere(parent, m.felt, 0.52, [0, 0.36, 0]).scale.set(1, 0.7, 1);
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * Math.PI * 2;
    const points = [];
    for (let k = 0; k <= 10; k += 1) {
      const t = -Math.PI / 2 + (k / 10) * Math.PI;
      points.push([Math.cos(angle) * Math.cos(t) * 0.522, 0.36 + Math.sin(t) * 0.366, Math.sin(angle) * Math.cos(t) * 0.522]);
    }
    P.tube(parent, m.thread('#5e121b'), points, 0.011, { sides: 6 });
  }
  for (let i = 0; i < 6; i += 1) {
    const sepal = P.sphere(parent, m.leafGreen, 0.16, [Math.cos(i) * 0.13, 0.72, Math.sin(i) * 0.13]);
    sepal.scale.set(1.25, 0.14, 0.45);
    sepal.rotation.y = -i;
  }
  const heads = ['#f0ead8', '#2f6db5', '#e0ad1c', '#b3202e', '#4d7a3c', '#d4668a', '#232325'];
  heads.forEach((color, i) => {
    const angle = i * 2.4;
    const lean = 0.35 + (i % 3) * 0.28;
    const from = new THREE.Vector3(Math.cos(angle) * Math.sin(lean) * 0.45, 0.36 + Math.cos(lean) * 0.32, Math.sin(angle) * Math.sin(lean) * 0.45);
    const to = new THREE.Vector3(Math.cos(angle) * Math.sin(lean) * 0.8, 0.36 + Math.cos(lean) * 0.68, Math.sin(angle) * Math.sin(lean) * 0.8);
    P.between(P.rod(parent, m.chrome, 0.009), from, to);
    P.sphere(parent, m.thread(color), 0.052, to.toArray());
  });
}

function cover(parent, m) {
  // A quilted hood in the shape of a machine.
  const outline = new THREE.Shape();
  outline.moveTo(-1.35, 0);
  outline.lineTo(1.35, 0);
  outline.bezierCurveTo(1.35, 0.8, 1.45, 1.55, 0.95, 1.62);
  outline.bezierCurveTo(0.3, 1.72, -0.5, 1.42, -1.0, 1.52);
  outline.bezierCurveTo(-1.45, 1.58, -1.35, 0.8, -1.35, 0);
  const hood = P.extrude(outline, 0.55, 0.22, { size: 0.16, segments: 10 });
  const { uv, position } = hood.attributes;
  for (let i = 0; i < uv.count; i += 1) uv.setXY(i, (position.getX(i) + position.getZ(i)) * 0.55, position.getY(i) * 0.55);
  P.mesh(parent, hood, m.floral);
  const edge = outline.getSpacedPoints(120).map((p) => [p.x, p.y]);
  for (const z of [-0.45, 0.45]) {
    P.tube(parent, m.ivory, edge.slice(8, -8).map(([x, y]) => [x * 0.985, y * 0.985, z]), 0.028, { segments: 160 });
  }
  P.slab(parent, m.ivory, { x: [-1.36, 1.36], z: [-0.52, 0.52], y: [0, 0.09], radius: 0.2, bevel: 0.03 });
}

export function tapeMeasure(parent, m, position) {
  const tape = P.group(parent, position);
  const material = m.own(new THREE.MeshStandardMaterial({ map: tapeTexture(), roughness: 0.6 }));
  const coil = [];
  for (let i = 0; i <= 90; i += 1) {
    const angle = (i / 90) * Math.PI * 6;
    const r = 0.1 + (i / 90) * 0.26;
    coil.push([Math.cos(angle) * r, 0.09, Math.sin(angle) * r]);
  }
  P.tube(tape, m.thread('#e8c440'), coil, 0.02, { segments: 200, sides: 6 });
  P.box(tape, material, [1.3, 0.012, 0.17], [0.95, 0.008, 0.36], 0.002);
  P.box(tape, m.nickel, [0.09, 0.03, 0.19], [1.62, 0.012, 0.36], 0.005);
}

export function button(parent, m, color, position, radius = 0.14) {
  const b = P.group(parent, position);
  P.lathe(b, m.thread(color), [[0, 0], [radius, 0], [radius * 1.04, 0.035], [radius * 0.82, 0.06], [radius * 0.66, 0.04], [0, 0.04]], [0, 0, 0], 'y', 24);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    P.cylinder(b, m.dark, radius * 0.11, 0.01, [x * radius * 0.22, 0.043, z * radius * 0.22], 'y', { segments: 8 });
  }
}

const BUILDERS = { threads, needles, oil, scissors, cover, pincushion };

export function buildAccessory(parent, m, id, position = [0, 0, 0], { scale = 1, turn = 0 } = {}) {
  const object = P.group(parent, position);
  object.scale.setScalar(scale);
  object.rotation.y = turn;
  BUILDERS[id](object, m);
  return object;
}
