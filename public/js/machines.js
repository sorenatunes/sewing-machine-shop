// 3D models of the three machines, including everything that moves while they sew.
// 1 unit is roughly 10 cm; y = 0 is the top of the bed; the visitor stands on the +z side.
import * as THREE from 'three';
import * as P from './parts.js';
import { buildAccessory, button, spool, tapeMeasure } from './accessories.js';
import { decalTexture, dialTexture } from './textures.js';

const TAU = Math.PI * 2;
const STITCH = 0.07; // how far the cloth moves per stitch
const WHEEL = 0.52; // handwheel radius
const THREAD = '#b3202e';

const smoothstep = (value, from, to) => {
  const k = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return k * k * (3 - 2 * k);
};

// Painted decoration that follows the chosen gold, silver or copper.
function decal({ m }, parent, kind, width, position, rotation = [0, 0, 0]) {
  const map = decalTexture(kind);
  const material = m.trim.clone();
  // A little less mirror-like than solid metal, so the gold leaf stays bright from every angle.
  Object.assign(material, {
    map, emissiveMap: map, metalness: 0.65, roughness: 0.42, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
  });
  material.emissive.copy(material.color).multiplyScalar(0.2);
  m.decals.push(material);
  const height = (width * map.image.height) / map.image.width;
  const plane = P.mesh(parent, new THREE.PlaneGeometry(width, height), material, position);
  plane.rotation.set(...rotation);
  plane.castShadow = false;
  return plane;
}

// ---------- the outlines of the two kinds of arm ----------

function classicArm() {
  const s = new THREE.Shape();
  s.moveTo(1.25, 0);
  s.lineTo(2.15, 0);
  s.bezierCurveTo(2.0, 0.5, 2.15, 1.2, 2.15, 1.7);
  s.bezierCurveTo(2.15, 2.25, 1.8, 2.4, 1.35, 2.4);
  s.bezierCurveTo(0.4, 2.4, -0.2, 2.12, -1.0, 2.17);
  s.bezierCurveTo(-1.5, 2.2, -1.6, 2.36, -1.95, 2.32);
  s.bezierCurveTo(-2.36, 2.27, -2.34, 1.9, -2.32, 1.5);
  s.lineTo(-2.28, 0.85);
  s.quadraticCurveTo(-2.25, 0.68, -2.05, 0.68);
  s.lineTo(-1.66, 0.68);
  s.quadraticCurveTo(-1.45, 0.68, -1.45, 0.9);
  s.lineTo(-1.45, 1.33);
  s.bezierCurveTo(-1.4, 1.64, -0.9, 1.64, -0.4, 1.66);
  s.bezierCurveTo(0.6, 1.72, 1.2, 1.7, 1.25, 1.1);
  s.lineTo(1.25, 0);
  return s;
}

function streamlinedArm() {
  const s = new THREE.Shape();
  s.moveTo(1.15, 0);
  s.lineTo(2.2, 0);
  s.bezierCurveTo(2.25, 0.6, 2.32, 1.6, 2.2, 1.95);
  s.bezierCurveTo(2.08, 2.4, 1.7, 2.46, 1.2, 2.46);
  s.lineTo(-1.6, 2.4);
  s.bezierCurveTo(-2.3, 2.38, -2.5, 2.1, -2.45, 1.6);
  s.lineTo(-2.35, 0.95);
  s.quadraticCurveTo(-2.32, 0.68, -2.05, 0.68);
  s.lineTo(-1.6, 0.68);
  s.quadraticCurveTo(-1.35, 0.68, -1.35, 0.95);
  s.lineTo(-1.35, 1.2);
  s.bezierCurveTo(-1.3, 1.52, -1.0, 1.52, -0.6, 1.52);
  s.lineTo(0.7, 1.52);
  s.bezierCurveTo(1.1, 1.52, 1.15, 1.32, 1.15, 0.95);
  s.lineTo(1.15, 0);
  return s;
}

// ---------- the sewing itself: needle, thread, cloth and stitches ----------

// The piece of cloth under the needle. It hangs over the edges of the bed.
function cloth(ctx, { edge, floor }) {
  const { m, body } = ctx;
  const [width, length, centre] = [1.25, 2.5, -1.72];
  const needle = -1.95 - centre;
  const geometry = new THREE.PlaneGeometry(width, length, 40, 100);
  geometry.rotateX(-Math.PI / 2);
  const { position } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const over = Math.max(0, Math.abs(z) - edge);
    const drop = over < 0.14 ? (over * over) / 0.14 : over * 2 - 0.14;
    // Small folds, but flat where the stitches go.
    const fold = 0.011 * (Math.sin(x * 11 + z * 5) + 1) * smoothstep(Math.abs(x - needle), 0.08, 0.35);
    const rest = floor + 0.018 + 0.014 * (Math.sin(x * 13 + z * 3) + 1);
    position.setY(i, Math.max(0.028 - drop + fold, rest));
  }
  geometry.computeVertexNormals();
  m.fabric.map.repeat.set(2, (2 * length) / width);
  P.mesh(body, geometry, m.fabric, [centre, 0, 0]);

  const stitches = Array.from({ length: 13 }, () => P.box(body, m.thread(THREAD), [0.012, 0.008, 0.045], [-1.95, 0.033, 0], 0.003));
  ctx.onAnimate((angle) => {
    // The cloth moves on while the needle is up, and rests while it stitches.
    const cycle = angle / TAU + 0.5;
    const distance = (Math.floor(cycle) + smoothstep(cycle - Math.floor(cycle), 0.25, 0.75)) * STITCH;
    m.fabric.map.offset.y = -((distance / length) * m.fabric.map.repeat.y) % 1;
    stitches.forEach((stitch, i) => {
      stitch.position.z = 0.02 - (distance % STITCH) - i * STITCH;
      stitch.visible = stitch.position.z > -edge + 0.03;
    });
  });
}

// Needle bar, presser foot, thread path, reel and tension: shared by all three machines.
function sewingWorks(ctx, { headZ, top, reelY, edge, floor }) {
  const { m, body } = ctx;

  P.box(body, m.chrome, [0.9, 0.02, 1.0], [-1.95, 0.005, 0], 0.008);
  P.box(body, m.nickel, [0.24, 0.02, 0.6], [-2.45, 0.006, 0], 0.008);
  for (const z of [-0.4, 0.4]) P.screw(body, m, [-2.45, 0.016, z * 0.6], 'y', 0.035);
  cloth(ctx, { edge, floor });

  // Presser foot with its two toes, on a bar behind the needle.
  P.cylinder(body, m.chrome, 0.038, 0.66, [-1.95, 0.42, -0.1]);
  P.cylinder(body, m.chrome, 0.062, 0.05, [-1.95, 0.64, -0.1]);
  const foot = new THREE.Shape();
  foot.moveTo(-0.095, 0.11);
  foot.lineTo(0.095, 0.11);
  foot.lineTo(0.095, -0.13);
  foot.quadraticCurveTo(0.062, -0.2, 0.03, -0.13);
  foot.lineTo(0.03, 0.035);
  foot.lineTo(-0.03, 0.035);
  foot.lineTo(-0.03, -0.13);
  foot.quadraticCurveTo(-0.062, -0.2, -0.095, -0.13);
  foot.closePath();
  const footShape = P.extrude(foot, 0.02, 0.008, { segments: 2 });
  footShape.rotateX(-Math.PI / 2);
  P.mesh(body, footShape, m.chrome, [-1.95, 0.052, 0.05]);
  P.box(body, m.chrome, [0.07, 0.07, 0.09], [-1.95, 0.095, -0.07], 0.015);

  // Needle bar: goes up and down.
  const needleBar = P.group(body, [-1.95, 0, 0.05]);
  P.cylinder(needleBar, m.chrome, 0.05, 0.62, [0, 0.8, 0]);
  P.box(needleBar, m.chrome, [0.11, 0.085, 0.11], [0, 0.46, 0], 0.025);
  P.screw(needleBar, m, [0.058, 0.46, 0], 'x', 0.03);
  P.cylinder(needleBar, m.chrome, 0.012, 0.16, [0, 0.345, 0], 'y', { segments: 10 });
  P.mesh(needleBar, new THREE.ConeGeometry(0.012, 0.04, 10), m.chrome, [0, 0.245, 0]).rotation.x = Math.PI;

  // Thread take-up lever, moving in a slot in the head.
  const pivot = new THREE.Vector3(-1.72, 1.98, headZ + 0.035);
  P.box(body, m.dark, [0.07, 0.46, 0.02], [-2.1, 1.96, headZ - 0.004], 0.008);
  const lever = P.group(body, pivot.toArray());
  const bar = new THREE.Shape();
  bar.moveTo(0.05, -0.05);
  bar.lineTo(0.05, 0.05);
  bar.lineTo(-0.4, 0.075);
  bar.quadraticCurveTo(-0.46, 0.05, -0.4, 0.025);
  bar.closePath();
  P.mesh(lever, P.extrude(bar, 0.02, 0.006, { segments: 2 }), m.chrome);
  P.torus(lever, m.chrome, 0.032, 0.01, [-0.41, 0.05, 0.02]);
  P.cylinder(lever, m.chrome, 0.05, 0.05, [0, 0, 0.015], 'z');

  // Tension discs with spring and knurled nut.
  const [tx, ty] = [-1.9, 1.32];
  P.cylinder(body, m.chrome, 0.03, 0.24, [tx, ty, headZ + 0.11], 'z');
  P.lathe(body, m.chrome, [[0, 0], [0.155, 0], [0.145, 0.022], [0.05, 0.045], [0, 0.045]], [tx, ty, headZ - 0.005], 'z');
  P.lathe(body, m.chrome, [[0, 0], [0.05, 0], [0.13, 0.022], [0.135, 0.045], [0, 0.05]], [tx, ty, headZ + 0.045], 'z');
  const coil = Array.from({ length: 61 }, (_, i) => {
    const angle = (i / 60) * TAU * 5;
    return [tx + Math.cos(angle) * 0.055, ty + Math.sin(angle) * 0.055, headZ + 0.1 + (i / 60) * 0.09];
  });
  P.tube(body, m.nickel, coil, 0.01, { segments: 140, sides: 6 });
  P.cylinder(body, m.trim, 0.078, 0.055, [tx, ty, headZ + 0.22], 'z', { segments: 14 });

  // Thread guides.
  const armGuide = [-1.15, top + 0.075, 0.18];
  P.cylinder(body, m.chrome, 0.015, 0.09, [armGuide[0], top + 0.025, armGuide[2]]);
  P.torus(body, m.chrome, 0.032, 0.01, armGuide, 'x');
  const lowGuide = [-2.08, 0.82, headZ + 0.035];
  P.torus(body, m.chrome, 0.032, 0.01, lowGuide, 'y');
  for (const [x, y] of [[-1.62, 2.02], [1.46, 0.16]]) P.screw(body, m, [x, y, headZ], 'z');
  for (const z of [-0.6, 0.6]) P.screw(body, m, [2.22, 0, z], 'y');

  // Reel of thread on its pin, turning slowly while the thread runs off.
  P.cylinder(body, m.chrome, 0.028, 0.66, [0.35, reelY + 0.28, 0]);
  P.cylinder(body, m.felt, 0.2, 0.025, [0.35, reelY + 0.045, 0]);
  const reel = spool(body, m, THREAD, [0.35, reelY + 0.058, 0], { radius: 0.2, height: 0.42 });

  // Small wheel for winding the bobbin.
  P.cylinder(body, m.chrome, 0.04, 0.2, [1.72, top + 0.22, -0.2]);
  const winder = P.group(body, [1.72, top + 0.34, -0.2]);
  P.cylinder(winder, m.chrome, 0.13, 0.06, [0, 0, 0], 'x');
  P.torus(winder, m.rubber, 0.13, 0.025, [0, 0, 0], 'x');

  // The thread itself, from reel to needle.
  const strand = () => P.rod(body, m.thread(THREAD), 0.006);
  const fixed = [[[0.19, reelY + 0.34, 0.08], armGuide], [armGuide, [tx + 0.03, ty + 0.14, headZ + 0.07]]];
  for (const [from, to] of fixed) P.between(strand(), P.vector(from), P.vector(to));
  const [toEye, toGuide, toNeedle] = [strand(), strand(), strand()];
  const tension = new THREE.Vector3(tx + 0.03, ty + 0.14, headZ + 0.07);
  const guide = P.vector(lowGuide);
  const eye = new THREE.Vector3();
  const needleEye = new THREE.Vector3();
  const axis = new THREE.Vector3(0, 0, 1);

  ctx.onAnimate((angle) => {
    const down = (1 - Math.cos(angle)) / 2; // 0 = needle up, 1 = needle down
    needleBar.position.y = -0.3 * down;
    lever.rotation.z = -0.15 + 0.7 * down;
    eye.set(-0.41, 0.05, 0.02).applyAxisAngle(axis, lever.rotation.z).add(pivot);
    needleEye.set(-1.95, 0.27 - 0.3 * down, 0.062);
    P.between(toEye, tension, eye);
    P.between(toGuide, eye, guide);
    P.between(toNeedle, guide, needleEye);
    reel.rotation.y = -angle * 0.22;
    winder.rotation.x = angle * 1.6;
  });
}

// ---------- wheels and belts ----------

function handWheel(ctx, x, y, rim) {
  const { m, body } = ctx;
  P.cylinder(body, m.chrome, 0.11, x + 0.1 - 2.0, [(x + 2.1) / 2, y, 0], 'x');
  P.cylinder(body, m.chrome, 0.25, 0.07, [2.18, y, 0], 'x');
  const wheel = P.group(body, [x + 0.1, y, 0]);
  P.torus(wheel, rim, WHEEL, 0.088, [0, 0, 0], 'x');
  P.torus(wheel, m.chrome, WHEEL - 0.095, 0.016, [0.02, 0, 0], 'x');
  for (let i = 0; i < 6; i += 1) {
    const base = (i / 6) * TAU;
    const spoke = [[0.1, 0], [0.22, 0.24], [0.36, 0.16], [0.48, 0]]
      .map(([r, bend]) => [0.02, Math.cos(base + bend) * r, Math.sin(base + bend) * r]);
    P.tube(wheel, rim, spoke, 0.033, { segments: 24 });
  }
  P.lathe(wheel, m.chrome, [[0, -0.1], [0.17, -0.1], [0.18, 0.02], [0.15, 0.09], [0.07, 0.13], [0, 0.14]], [0.03, 0, 0], 'x');
  P.sphere(wheel, m.chrome, 0.032, [0.082, WHEEL, 0]);
  ctx.onAnimate((angle) => { wheel.rotation.x = angle; });
}

function handCrank(ctx) {
  const { m, body } = ctx;
  P.tube(body, m.paint, [[2.0, 0.6, 0], [2.34, 0.76, 0], [2.68, 0.95, 0]], 0.12);
  const gear = P.group(body, [2.74, 0.95, 0]);
  P.torus(gear, m.paint, 0.34, 0.045, [0, 0, 0], 'x');
  for (let i = 0; i < 30; i += 1) {
    const a = (i / 30) * TAU;
    P.box(gear, m.iron, [0.07, 0.055, 0.042], [0, Math.cos(a) * 0.39, Math.sin(a) * 0.39], 0.008).rotation.x = a;
  }
  for (let i = 0; i < 4; i += 1) P.cylinder(gear, m.paint, 0.03, 0.68, [0, 0, 0]).rotation.x = (i / 4) * Math.PI;
  P.cylinder(gear, m.chrome, 0.11, 0.18, [0.02, 0, 0], 'x');
  P.tube(gear, m.chrome, [[0.1, 0, 0], [0.16, -0.3, 0], [0.14, -0.6, 0]], 0.055);
  P.cylinder(gear, m.chrome, 0.085, 0.1, [0.16, -0.6, 0], 'x');
  P.lathe(gear, m.mahogany, [[0, 0], [0.07, 0], [0.085, 0.05], [0.12, 0.16], [0.13, 0.3], [0.11, 0.42], [0.07, 0.48], [0, 0.5]], [0.2, -0.6, 0], 'x');
  P.sphere(gear, m.brass, 0.038, [0.71, -0.6, 0]);
  ctx.onAnimate((angle) => { gear.rotation.x = -angle * 0.5; });
}

// A drive belt around two wheels in the plane x.
function belt(ctx, big, small, x, material, thickness) {
  const [dy, dz] = [small.y - big.y, small.z - big.z];
  const base = Math.atan2(dz, dy);
  const spread = Math.acos((big.r - small.r) / Math.hypot(dy, dz));
  const points = [];
  const arc = (c, from, to) => {
    for (let i = 0; i <= 24; i += 1) {
      const a = from + ((to - from) * i) / 24;
      points.push(new THREE.Vector3(x, c.y + Math.cos(a) * c.r, c.z + Math.sin(a) * c.r));
    }
  };
  arc(big, base + spread, base - spread + TAU);
  arc(small, base - spread, base + spread);
  const path = new THREE.CurvePath();
  points.forEach((point, i) => path.add(new THREE.LineCurve3(point, points[(i + 1) % points.length])));
  if (material.map) material.map.repeat.set(Math.round(path.getLength() * 1.6), 1);
  P.mesh(ctx.body, new THREE.TubeGeometry(path, 420, thickness, 8, true), material);
}

// ---------- the classic head (Amalia and Wilhelmina) ----------

function classicHead(ctx) {
  const { m, body } = ctx;
  P.slab(body, m.paint, { x: [-2.6, 2.4], z: [-0.875, 0.875], y: [-0.22, 0], radius: 0.28, bevel: 0.055 });
  P.mesh(body, P.extrude(classicArm(), 0.5, 0.17, { size: 0.11, segments: 12, curves: 48 }), m.paint);

  P.inlay(body, m.trim, { x: [-2.5, 2.3], z: [-0.78, 0.78], y: 0.001, radius: 0.22, thickness: 0.011 });
  P.inlay(body, m.trim, { x: [-2.43, 2.23], z: [-0.715, 0.715], y: 0.001, radius: 0.17, thickness: 0.005 });

  for (const side of [1, -1]) {
    const turn = side > 0 ? [0, 0, 0] : [0, Math.PI, 0];
    decal(ctx, body, 'arm', 2.1, [-0.15, 1.95, side * 0.424], turn);
    decal(ctx, body, 'medallion', 0.56, [1.68, 0.96, side * 0.424], turn);
    decal(ctx, body, 'sprig', 0.54, [1.69, 1.5, side * 0.424], turn);
  }
  decal(ctx, body, 'sprig', 0.54, [1.68, 0.42, 0.424], [0, 0, Math.PI]);
  decal(ctx, body, 'sprig', 0.5, [-1.86, 1.0, 0.424]);
  decal(ctx, body, 'bed', 2.6, [0.35, 0.004, 0.57], [-Math.PI / 2, 0, 0]);

  // Nickel face plate on the end of the head, engraved and screwed on.
  const plate = P.extrude(P.roundedRect(-0.26, -0.6, 0.26, 0.6, 0.16), 0.03, 0.015, { segments: 2 });
  plate.rotateY(-Math.PI / 2);
  P.mesh(body, plate, m.nickel.userData.engraved, [-2.335, 1.45, 0]);
  for (const y of [0.98, 1.92]) P.screw(body, m, [-2.365, y, 0], '-x', 0.05);
}

// ---------- machine 1: Amalia, hand crank ----------

function amalia(ctx) {
  const { m, body, scenery } = ctx;
  classicHead(ctx);
  sewingWorks(ctx, { headZ: 0.42, top: 2.17, reelY: 2.27, edge: 0.88, floor: -0.22 });
  handWheel(ctx, 2.45, 1.7, m.paint);
  handCrank(ctx);

  P.slab(body, m.walnut, { x: [-2.9, 2.8], z: [-1.2, 1.2], y: [-0.8, -0.22], radius: 0.28, bevel: 0.09 });
  P.slab(body, m.mahogany, { x: [-3.05, 2.95], z: [-1.34, 1.34], y: [-0.96, -0.78], radius: 0.34, bevel: 0.05 });
  P.inlay(body, m.brass, { x: [-2.914, 2.814], z: [-1.214, 1.214], y: -0.67, radius: 0.29, thickness: 0.013 });
  P.lathe(body, m.brass, [[0, 0], [0.11, 0], [0.09, 0.025], [0, 0.03]], [-0.05, -0.44, 1.19], 'z');
  P.box(body, m.dark, [0.025, 0.07, 0.01], [-0.05, -0.45, 1.224], 0.003);
  for (const x of [-2.1, 2.0]) {
    P.box(body, m.brass, [0.16, 0.24, 0.03], [x, -0.38, 1.2], 0.01);
    P.screw(body, m, [x, -0.32, 1.214], 'z', 0.028);
  }

  const floor = -0.96;
  buildAccessory(scenery, m, 'pincushion', [3.45, floor, 1.4], { scale: 0.85 });
  spool(scenery, m, '#2f6db5', [-3.55, floor, 0.75], { radius: 0.22, height: 0.55 });
  spool(scenery, m, '#e0ad1c', [-3.85, floor, -0.15], { radius: 0.22, height: 0.55 });
  spool(scenery, m, '#4d7a3c', [-3.25, floor, 1.6], { radius: 0.2, height: 0.5 });
  buildAccessory(scenery, m, 'scissors', [-1.3, floor, 2.05], { scale: 0.85, turn: -0.22 });
  button(scenery, m, '#d4668a', [0.9, floor, 1.85]);
  button(scenery, m, '#2f6db5', [1.3, floor, 2.12], 0.12);
  button(scenery, m, '#e0ad1c', [1.6, floor, 1.75], 0.16);
  tapeMeasure(scenery, m, [2.05, floor, 2.0]);
  return floor;
}

// ---------- machine 2: Wilhelmina, treadle table ----------

// One cast-iron side of the stand.
function ironSide(ctx, x) {
  const { m, body } = ctx;
  const outline = new THREE.Shape();
  outline.moveTo(-1.15, -1.98);
  outline.lineTo(1.15, -1.98);
  outline.bezierCurveTo(1.15, -2.5, 0.82, -2.9, 0.8, -3.7);
  outline.bezierCurveTo(0.78, -4.7, 1.0, -5.65, 1.58, -6.45);
  outline.quadraticCurveTo(1.75, -6.68, 1.45, -6.66);
  outline.lineTo(1.25, -6.66);
  outline.bezierCurveTo(0.95, -6.0, 0.55, -5.72, 0, -5.72);
  outline.bezierCurveTo(-0.55, -5.72, -0.95, -6.0, -1.25, -6.66);
  outline.lineTo(-1.45, -6.66);
  outline.quadraticCurveTo(-1.75, -6.68, -1.58, -6.45);
  outline.bezierCurveTo(-1.0, -5.65, -0.78, -4.7, -0.8, -3.7);
  outline.bezierCurveTo(-0.82, -2.9, -1.15, -2.5, -1.15, -1.98);
  const holes = [[0, -2.75, 0.52, 0.5], [0, -4.25, 0.45, 0.8], [0, -5.37, 0.24, 0.18]];
  for (const [z, y, rz, ry] of holes) outline.holes.push(new THREE.Path().absellipse(z, y, rz, ry, 0, TAU, true));

  const plate = P.extrude(outline, 0.14, 0.04, { size: 0.03, segments: 3 });
  plate.rotateY(Math.PI / 2);
  P.mesh(body, plate, m.iron, [x, 0, 0]);

  // Raised ribs and scrollwork, as on a real casting.
  for (const side of [-0.08, 0.08]) {
    const rim = outline.getSpacedPoints(150).slice(0, -1).map((p) => [x + side, p.y, p.x]);
    P.tube(body, m.iron, rim, 0.05, { closed: true, segments: 260, sides: 8 });
    for (const [z, y, rz, ry] of holes) {
      const ring = Array.from({ length: 40 }, (_, i) => [x + side, y + Math.sin((i / 40) * TAU) * ry, z + Math.cos((i / 40) * TAU) * rz]);
      P.tube(body, m.iron, ring, 0.045, { closed: true, segments: 80, sides: 8 });
    }
  }
  for (let i = 0; i < 4; i += 1) {
    const base = (i / 4) * TAU;
    const curl = [[0.06, 0], [0.22, 0.5], [0.38, 0.4], [0.5, 0]]
      .map(([r, bend]) => [x, -2.75 + Math.sin(base + bend) * r, Math.cos(base + bend) * r]);
    P.tube(body, m.iron, curl, 0.04, { segments: 24 });
  }
  P.torus(body, m.trim, 0.13, 0.028, [x, -2.75, 0], 'x');
  for (const [dy, direction] of [[0.34, 1], [-0.34, -1]]) {
    for (const mirror of [-1, 1]) {
      const scroll = Array.from({ length: 30 }, (_, i) => {
        const t = i / 29;
        const angle = direction * (-Math.PI / 2 + t * Math.PI * 2.6);
        const r = 0.34 * (1 - t * 0.7);
        return [x, -4.25 + dy + Math.sin(angle) * r, mirror * (0.02 + Math.cos(angle) * r)];
      });
      P.tube(body, m.iron, scroll, 0.035, { segments: 60, sides: 8 });
    }
  }
  // Casters under the feet.
  for (const z of [-1.45, 1.45]) {
    P.cylinder(body, m.iron, 0.12, 0.12, [x, -6.76, z], 'x');
    P.cylinder(body, m.brass, 0.04, 0.16, [x, -6.76, z], 'x');
  }
}

function drawers(ctx, x) {
  const { m, body } = ctx;
  P.box(body, m.walnut, [1.55, 1.5, 2.5], [x, -1.27, -0.08], 0.06);
  [-0.9, -1.62].forEach((y) => {
    P.box(body, m.mahogany, [1.34, 0.62, 0.08], [x, y, 1.2], 0.03);
    const frame = P.roundedRect(x - 0.56, y - 0.21, x + 0.56, y + 0.21, 0.08).getSpacedPoints(80).slice(0, -1);
    P.tube(body, m.walnut, frame.map((p) => [p.x, p.y, 1.245]), 0.022, { closed: true, segments: 140, sides: 6 });
    for (const dx of [-0.17, 0.17]) P.sphere(body, m.brass, 0.045, [x + dx, y + 0.04, 1.27]);
    P.torus(body, m.brass, 0.17, 0.022, [x, y + 0.04, 1.29], 'z', Math.PI).rotation.z = Math.PI;
    P.cylinder(body, m.dark, 0.022, 0.012, [x, y + 0.13, 1.245], 'z');
  });
}

function wilhelmina(ctx) {
  const { m, body, scenery } = ctx;
  classicHead(ctx);
  sewingWorks(ctx, { headZ: 0.42, top: 2.17, reelY: 2.27, edge: 0.88, floor: -0.22 });
  handWheel(ctx, 2.45, 1.7, m.paint);

  // Table top with a brass inlay and two slots for the belt.
  P.slab(body, m.walnut, { x: [-4.4, 4.4], z: [-1.5, 1.5], y: [-0.53, -0.22], radius: 0.22, bevel: 0.1 });
  P.inlay(body, m.brass, { x: [-4.2, 4.2], z: [-1.3, 1.3], y: -0.219, radius: 0.15, thickness: 0.008 });
  for (const z of [-0.83, 0.83]) P.box(body, m.dark, [0.13, 0.012, 0.32], [2.53, -0.218, z], 0.004);
  for (const z of [-1.24, 1.24]) P.box(body, m.mahogany, [5.45, 0.28, 0.1], [0, -0.66, z], 0.03);

  for (const side of [-1, 1]) {
    drawers(ctx, side * 3.5);
    ironSide(ctx, side * 3.2);
  }

  // Back brace with the cast name plate, cross braces and axle.
  P.box(body, m.iron, [6.4, 0.55, 0.12], [0, -3.35, -0.62], 0.05);
  decal(ctx, body, 'plate', 2.4, [0, -3.35, -0.555]);
  decal(ctx, body, 'plate', 2.4, [0, -3.35, -0.685], [0, Math.PI, 0]);
  for (const side of [-1, 1]) {
    P.tube(body, m.iron, [[side * -3.2, -2.3, -0.75], [0, -3.5, -0.75], [side * 3.2, -5.0, -0.75]], 0.055);
  }
  P.cylinder(body, m.chrome, 0.07, 6.4, [0, -5.6, 0.25], 'x');

  // Treadle plate.
  const treadle = P.group(body, [-0.3, -5.6, 0.25]);
  const plate = P.roundedRect(-1.5, -0.85, 1.5, 0.85, 0.18);
  for (const [from, to] of [[0.62, 1.36], [-1.36, -0.62]]) {
    for (let row = -2; row <= 2; row += 1) {
      plate.holes.push(P.roundedRect(from, row * 0.29 - 0.085, to, row * 0.29 + 0.085, 0.07, THREE.Path));
    }
  }
  for (const z of [-0.62, 0.62]) plate.holes.push(P.roundedRect(-0.46, z - 0.1, 0.46, z + 0.1, 0.09, THREE.Path));
  const casting = P.extrude(plate, 0.07, 0.02, { segments: 2, curves: 8 });
  casting.rotateX(-Math.PI / 2);
  P.mesh(treadle, casting, m.iron);
  P.inlay(treadle, m.iron, { x: [-1.43, 1.43], z: [-0.78, 0.78], y: 0.045, radius: 0.15, thickness: 0.03 });
  P.torus(treadle, m.iron, 0.37, 0.035, [0, 0.045, 0], 'y');
  decal(ctx, treadle, 'medallion', 0.66, [0, 0.042, 0], [-Math.PI / 2, 0, 0]);

  // Flywheel, leather belt and connecting rod.
  const fly = { x: 2.53, y: -3.9, r: 1.25 };
  const flywheel = P.group(body, [fly.x, fly.y, 0]);
  P.torus(flywheel, m.iron, fly.r, 0.11, [0, 0, 0], 'x');
  P.torus(flywheel, m.trim, fly.r - 0.14, 0.018, [0.06, 0, 0], 'x');
  for (let i = 0; i < 6; i += 1) {
    const base = (i / 6) * TAU;
    const spoke = [[0.15, 0], [0.48, 0.3], [0.85, 0.22], [1.19, 0]]
      .map(([r, bend]) => [0, Math.cos(base + bend) * r, Math.sin(base + bend) * r]);
    P.tube(flywheel, m.iron, spoke, 0.055, { segments: 32 });
  }
  P.cylinder(flywheel, m.iron, 0.24, 0.24, [0, 0, 0], 'x');
  P.cylinder(flywheel, m.chrome, 0.065, 0.42, [-0.2, 0.26, 0], 'x');
  P.cylinder(body, m.chrome, 0.08, 0.75, [2.9, fly.y, 0], 'x');
  belt(ctx, { y: fly.y, z: 0, r: fly.r + 0.07 }, { y: 1.7, z: 0, r: WHEEL + 0.06 }, fly.x, m.leather, 0.038);

  const pitman = P.rod(body, m.oak, 0.07);
  const pin = new THREE.Vector3();
  const heel = new THREE.Vector3();
  ctx.onAnimate((angle) => {
    const turn = angle / (fly.r / WHEEL); // the large wheel turns slower
    const tilt = -0.11 * Math.cos(turn);
    flywheel.rotation.x = turn;
    treadle.rotation.x = tilt;
    pin.set(2.2, fly.y + 0.26 * Math.cos(turn), 0.26 * Math.sin(turn));
    heel.set(1.15, -5.6 + 0.05 * Math.cos(tilt) - 0.6 * Math.sin(tilt), 0.25 + 0.05 * Math.sin(tilt) + 0.6 * Math.cos(tilt));
    P.between(pitman, heel, pin);
    // The belt is built from the flywheel upwards, so its stitching runs with the wheels.
    m.leather.map.offset.x = -(angle * WHEEL * 1.6) % 1;
  });

  const top = -0.22;
  buildAccessory(scenery, m, 'pincushion', [3.75, top, 0.55], { scale: 0.75 });
  spool(scenery, m, '#2f6db5', [-3.85, top, -0.35], { radius: 0.2, height: 0.5 });
  spool(scenery, m, '#e0ad1c', [-3.45, top, -0.9], { radius: 0.2, height: 0.5 });
  buildAccessory(scenery, m, 'scissors', [-3.55, top, 0.75], { scale: 0.65, turn: 0.55 });
  button(scenery, m, '#d4668a', [3.2, top, 1.05], 0.12);
  button(scenery, m, '#2f6db5', [3.55, top, 1.18], 0.09);
  return -6.88;
}

// ---------- machine 3: Marlene, electric ----------

function marlene(ctx) {
  const { m, body, scenery } = ctx;
  P.slab(body, m.paint, { x: [-2.65, 2.45], z: [-0.95, 0.95], y: [-0.34, 0], radius: 0.36, bevel: 0.1 });
  P.inlay(body, m.chrome, { x: [-2.662, 2.462], z: [-0.962, 0.962], y: -0.2, radius: 0.37, thickness: 0.022 });
  P.mesh(body, P.extrude(streamlinedArm(), 0.5, 0.22, { size: 0.18, segments: 14, curves: 48 }), m.paint);
  sewingWorks(ctx, { headZ: 0.47, top: 2.41, reelY: 2.42, edge: 0.95, floor: -0.34 });
  handWheel(ctx, 2.55, 1.75, m.chrome);

  for (const side of [1, -1]) {
    for (const y of [1.73, 1.8]) P.box(body, m.chrome, [2.85, 0.026, 0.02], [-0.15, y, side * 0.47], 0.008);
    decal(ctx, body, 'arm', 2.2, [-0.2, 2.03, side * 0.474], side > 0 ? [0, 0, 0] : [0, Math.PI, 0]);
  }

  // Stitch selector with a numbered dial.
  P.lathe(body, m.chrome, [[0, 0], [0.34, 0], [0.33, 0.05], [0.28, 0.08], [0, 0.08]], [1.67, 1.1, 0.45], 'z');
  const dial = m.own(new THREE.MeshStandardMaterial({ map: dialTexture(), roughness: 0.4 }));
  P.mesh(body, new THREE.CircleGeometry(0.27, 48), dial, [1.67, 1.1, 0.532]);
  P.lathe(body, m.ivory, [[0, 0], [0.11, 0], [0.1, 0.09], [0.07, 0.11], [0, 0.11]], [1.67, 1.1, 0.533], 'z', 24);
  P.box(body, m.felt, [0.025, 0.11, 0.012], [1.67, 1.15, 0.645], 0.006);
  for (const x of [1.45, 1.9]) {
    P.lathe(body, m.chrome, [[0, 0], [0.14, 0], [0.13, 0.04], [0, 0.04]], [x, 0.44, 0.46], 'z');
    P.lathe(body, m.ivory, [[0, 0], [0.11, 0], [0.11, 0.11], [0.08, 0.13], [0, 0.13]], [x, 0.44, 0.5], 'z', 16);
  }
  P.tube(body, m.chrome, [[1.67, 0.72, 0.45], [1.68, 0.69, 0.56], [1.76, 0.6, 0.62]], 0.026);
  P.sphere(body, m.ivory, 0.055, [1.77, 0.59, 0.63]);

  // Chrome end plate with grooves.
  const end = P.extrude(P.roundedRect(-0.3, -0.56, 0.3, 0.56, 0.24), 0.05, 0.02, { segments: 3 });
  end.rotateY(-Math.PI / 2);
  P.mesh(body, end, m.chrome, [-2.47, 1.56, 0]);
  for (const z of [-0.14, 0, 0.14]) P.box(body, m.dark, [0.012, 0.6, 0.025], [-2.516, 1.56, z], 0.004);

  // Sewing lamp: lights up while the machine runs.
  P.lathe(body, m.chrome, [[0, 0], [0.19, 0], [0.18, 0.08], [0.11, 0.16], [0, 0.18]], [-0.95, 1.36, -0.22], 'y');
  P.cylinder(body, m.lamp, 0.14, 0.025, [-0.95, 1.35, -0.22]);
  const light = new THREE.PointLight('#ffd49a', 0, 5, 1.6);
  light.position.set(-1.35, 1.2, 0.1);
  body.add(light);

  // Motor with cooling ribs, pulley and belt.
  const [my, mz] = [0.72, -1.08];
  P.lathe(body, m.paint, [[0, 0], [0.34, 0], [0.45, 0.09], [0.45, 0.95], [0.34, 1.04], [0, 1.04]], [1.23, my, mz], 'x');
  for (let i = 0; i < 6; i += 1) P.torus(body, m.chrome, 0.452, 0.018, [1.46 + i * 0.11, my, mz], 'x');
  P.cylinder(body, m.chrome, 0.2, 0.08, [1.21, my, mz], 'x');
  P.box(body, m.chrome, [0.34, 0.42, 0.3], [1.72, my, -0.6], 0.05);
  P.cylinder(body, m.chrome, 0.05, 0.4, [2.45, my, mz], 'x');
  const pulley = P.group(body, [2.65, my, mz]);
  P.lathe(pulley, m.chrome, [[0, -0.07], [0.17, -0.07], [0.12, 0], [0.17, 0.07], [0, 0.07]], [0, 0, 0], 'x');
  P.box(pulley, m.dark, [0.012, 0.22, 0.045], [0.076, 0, 0], 0.002);
  belt(ctx, { y: 1.75, z: 0, r: 0.6 }, { y: my, z: mz, r: 0.15 }, 2.65, m.rubber, 0.034);

  P.slab(body, m.birch, { x: [-3.3, 4.4], z: [-1.85, 1.85], y: [-0.64, -0.34], radius: 0.3, bevel: 0.08 });

  // Foot pedal and cables.
  const pedal = P.group(body, [3.55, -0.34, 1.0]);
  P.slab(pedal, m.paint, { x: [-0.52, 0.52], z: [-0.56, 0.56], y: [0, 0.3], radius: 0.24, bevel: 0.1 });
  const pad = P.group(pedal, [0, 0.31, 0]);
  P.slab(pad, m.chrome, { x: [-0.37, 0.37], z: [-0.42, 0.42], y: [-0.02, 0.04], radius: 0.13, bevel: 0.018 });
  for (let i = -3; i <= 3; i += 1) P.box(pad, m.rubber, [0.6, 0.035, 0.055], [0, 0.05, i * 0.105], 0.012);
  P.tube(body, m.rubber, [[3.55, -0.18, 0.45], [3.95, -0.29, -0.25], [3.45, -0.29, -1.25], [2.4, -0.28, -1.55], [1.5, -0.05, -1.45], [1.35, 0.5, -1.3]], 0.045, { segments: 120 });
  P.tube(body, m.rubber, [[1.25, 0.55, -1.2], [0.6, -0.25, -1.35], [-0.4, -0.29, -1.6], [-2.2, -0.29, -1.7], [-3.3, -0.4, -1.6]], 0.04, { segments: 100 });

  ctx.onAnimate((angle, speed) => {
    pulley.rotation.x = angle * 3.5;
    pad.rotation.x = 0.09 * speed;
    light.intensity = 0.25 + 3.2 * speed;
    m.lamp.emissiveIntensity = 0.3 + 2.2 * speed;
  });

  const top = -0.34;
  buildAccessory(scenery, m, 'pincushion', [-2.85, top, 1.2], { scale: 0.8 });
  spool(scenery, m, '#2f6db5', [-2.95, top, -1.05], { radius: 0.2, height: 0.5 });
  spool(scenery, m, '#d4668a', [-2.5, top, -1.4], { radius: 0.2, height: 0.5 });
  buildAccessory(scenery, m, 'scissors', [0.0, top, 1.45], { scale: 0.75, turn: 0.12 });
  button(scenery, m, '#e0ad1c', [1.6, top, 1.4], 0.14);
  button(scenery, m, '#4d7a3c', [1.95, top, 1.52], 0.11);
  return -0.64;
}

// Builder and number of stitches per second.
const MACHINES = { amalia: [amalia, 1.4], wilhelmina: [wilhelmina, 1.7], marlene: [marlene, 2.6] };

export function buildMachine(id) {
  const m = P.createMaterials();
  const root = new THREE.Group();
  const body = P.group(root); // the camera frames this
  const scenery = P.group(root); // loose things around it
  const animators = [];
  const [build, rate] = MACHINES[id];
  const floorY = build({ m, body, scenery, onAnimate: (fn) => animators.push(fn) });
  const animate = (angle, speed) => { for (const fn of animators) fn(angle, speed); };
  animate(0, 0);

  return {
    root,
    body,
    floorY,
    rate,
    animate,
    setColors: m.setColors,
    dispose() {
      P.disposeTree(root);
      m.dispose();
    },
  };
}
