// Materials and small building blocks shared by the machines and the accessories.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  beltTexture, engravingTexture, floralTexture, grainTexture, ginghamTexture, windingTexture, woodTexture,
} from './textures.js';

// ---------- materials ----------

export function createMaterials() {
  const owned = [];
  const threads = new Map();
  const keep = (material) => { owned.push(material); return material; };
  const standard = (options) => keep(new THREE.MeshStandardMaterial(options));
  const varnished = (kind, size) => {
    const { map, bump } = woodTexture(kind);
    const material = keep(new THREE.MeshPhysicalMaterial({
      map, bumpMap: bump, bumpScale: 0.6, roughness: 0.48, clearcoat: 0.55, clearcoatRoughness: 0.22,
    }));
    material.userData.worldUV = size;
    return material;
  };

  const m = {
    paint: keep(new THREE.MeshPhysicalMaterial({
      color: '#151515', roughness: 0.38, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05,
    })),
    trim: standard({ color: '#d4af37', roughness: 0.3, metalness: 1 }),
    chrome: standard({ color: '#e9ebee', roughness: 0.13, metalness: 1 }),
    nickel: standard({ color: '#d6d2c8', roughness: 0.3, metalness: 1 }),
    brass: standard({ color: '#c9a259', roughness: 0.3, metalness: 1 }),
    iron: standard({ color: '#26262a', roughness: 0.5, metalness: 0.7, bumpMap: grainTexture(), bumpScale: 0.8 }),
    dark: standard({ color: '#0c0c0d', roughness: 0.7, metalness: 0.2 }),
    walnut: varnished('walnut', 0.17),
    mahogany: varnished('mahogany', 0.17),
    oak: varnished('oak', 0.14),
    birch: varnished('birch', 0.12),
    rubber: standard({ color: '#202023', roughness: 0.9, bumpMap: grainTexture(), bumpScale: 1 }),
    ivory: keep(new THREE.MeshPhysicalMaterial({ color: '#efe6ce', roughness: 0.3, clearcoat: 0.6 })),
    leather: standard({ map: beltTexture().clone(), roughness: 0.7 }),
    fabric: standard({ map: ginghamTexture().clone(), roughness: 0.95, side: THREE.DoubleSide }),
    floral: standard({ map: floralTexture(), roughness: 0.95, side: THREE.DoubleSide }),
    felt: standard({ color: '#9c2430', roughness: 1 }),
    leafGreen: standard({ color: '#4d7a3c', roughness: 0.9, side: THREE.DoubleSide }),
    lamp: standard({ color: '#fff6d8', emissive: '#ffd37a', emissiveIntensity: 0.25, roughness: 0.3 }),
    decals: [],
  };
  m.nickel.userData.engraved = keep(new THREE.MeshStandardMaterial({
    color: '#d6d2c8', roughness: 0.28, metalness: 1, bumpMap: engravingTexture(), bumpScale: 3,
  }));

  // Sewing thread in any colour; one material per colour.
  m.thread = (color) => {
    if (!threads.has(color)) threads.set(color, standard({ color, map: windingTexture(), roughness: 0.65 }));
    return threads.get(color);
  };

  m.own = keep; // for one-off materials that should be cleaned up with the rest

  m.setColors = (paint, trim) => {
    m.paint.color.set(paint);
    for (const material of [m.trim, ...m.decals]) material.color.set(trim);
    for (const material of m.decals) material.emissive.copy(material.color).multiplyScalar(0.2);
  };

  m.dispose = () => {
    for (const material of [...owned, ...m.decals]) material.dispose();
    // These two were copied so they can scroll on their own.
    m.leather.map.dispose();
    m.fabric.map.dispose();
  };

  return m;
}

// ---------- shapes ----------

export const vector = (point) => new THREE.Vector3(...point);

export function mesh(parent, geometry, material, position = [0, 0, 0]) {
  const object = new THREE.Mesh(geometry, material);
  object.position.set(...position);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

export function group(parent, position = [0, 0, 0]) {
  const object = new THREE.Group();
  object.position.set(...position);
  parent.add(object);
  return object;
}

// Lays a texture by real size, so wood grain is equally fine on large and small parts.
function worldUV(geometry, scale, [ox, oy, oz]) {
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i += 1) {
    const [x, y, z] = [position.getX(i) + ox, position.getY(i) + oy, position.getZ(i) + oz];
    const [ax, ay, az] = [Math.abs(normal.getX(i)), Math.abs(normal.getY(i)), Math.abs(normal.getZ(i))];
    if (ay >= ax && ay >= az) uv.setXY(i, x * scale, z * scale * 2);
    else if (ax >= az) uv.setXY(i, z * scale, y * scale * 2);
    else uv.setXY(i, x * scale, y * scale * 2);
  }
}

export function box(parent, material, [width, height, depth], position, radius = 0.04) {
  const geometry = new RoundedBoxGeometry(width, height, depth, 4, Math.min(radius, width / 2.01, height / 2.01, depth / 2.01));
  if (material.userData.worldUV) worldUV(geometry, material.userData.worldUV, position);
  return mesh(parent, geometry, material, position);
}

export function cylinder(parent, material, radius, length, position, axis = 'y', { top = radius, segments = 32 } = {}) {
  const geometry = new THREE.CylinderGeometry(top, radius, length, segments);
  if (axis === 'x') geometry.rotateZ(-Math.PI / 2);
  if (axis === 'z') geometry.rotateX(Math.PI / 2);
  return mesh(parent, geometry, material, position);
}

// A turned part, described by [radius, height] points from bottom to top.
export function lathe(parent, material, profile, position, axis = 'y', segments = 40) {
  const points = profile.map(([r, h]) => new THREE.Vector2(r, h));
  const geometry = toCreasedNormals(new THREE.LatheGeometry(points, segments), Math.PI / 5);
  if (axis === 'x') geometry.rotateZ(-Math.PI / 2);
  if (axis === 'z') geometry.rotateX(Math.PI / 2);
  return mesh(parent, geometry, material, position);
}

export function sphere(parent, material, radius, position) {
  return mesh(parent, new THREE.SphereGeometry(radius, 24, 16), material, position);
}

export function torus(parent, material, radius, thickness, position, axis = 'z', arc = Math.PI * 2) {
  const geometry = new THREE.TorusGeometry(radius, thickness, 14, 72, arc);
  if (axis === 'x') geometry.rotateY(Math.PI / 2);
  if (axis === 'y') geometry.rotateX(Math.PI / 2);
  return mesh(parent, geometry, material, position);
}

export function tube(parent, material, points, radius, { closed = false, segments = 64, sides = 10 } = {}) {
  const path = new THREE.CatmullRomCurve3(points.map(vector), closed);
  return mesh(parent, new THREE.TubeGeometry(path, segments, radius, sides, closed), material);
}

// A thin straight piece that can be re-aimed between two points while animating.
const UP = new THREE.Vector3(0, 1, 0);
const direction = new THREE.Vector3();
export function rod(parent, material, radius) {
  return mesh(parent, new THREE.CylinderGeometry(radius, radius, 1, 8), material);
}
export function between(object, a, b) {
  direction.subVectors(b, a);
  const length = direction.length();
  object.position.copy(a).addScaledVector(direction, 0.5);
  object.scale.set(1, length, 1);
  object.quaternion.setFromUnitVectors(UP, direction.normalize());
}

// A flat outline given thickness along z, centred, with rounded edges that stay inside the outline.
export function extrude(shape, depth, bevel = 0.04, { size = bevel, segments = 6, curves = 32 } = {}) {
  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth, bevelThickness: bevel, bevelSize: size, bevelOffset: -size, bevelSegments: segments, curveSegments: curves,
  });
  geometry.translate(0, 0, -depth / 2);
  return toCreasedNormals(geometry, Math.PI / 5);
}

export function roundedRect(x0, y0, x1, y1, r, Type = THREE.Shape) {
  const s = new Type();
  s.moveTo(x0 + r, y0);
  s.lineTo(x1 - r, y0);
  s.quadraticCurveTo(x1, y0, x1, y0 + r);
  s.lineTo(x1, y1 - r);
  s.quadraticCurveTo(x1, y1, x1 - r, y1);
  s.lineTo(x0 + r, y1);
  s.quadraticCurveTo(x0, y1, x0, y1 - r);
  s.lineTo(x0, y0 + r);
  s.quadraticCurveTo(x0, y0, x0 + r, y0);
  return s;
}

// A horizontal board or base with rounded corners.
export function slab(parent, material, { x, z, y, radius = 0.2, bevel = 0.05 }) {
  const height = y[1] - y[0];
  const geometry = extrude(roundedRect(x[0], -z[1], x[1], -z[0], radius), height - bevel * 2, bevel, { curves: 12 });
  geometry.rotateX(-Math.PI / 2);
  const position = [0, (y[0] + y[1]) / 2, 0];
  if (material.userData.worldUV) worldUV(geometry, material.userData.worldUV, position);
  return mesh(parent, geometry, material, position);
}

// A thin raised line following a rounded rectangle, lying flat at height y.
export function inlay(parent, material, { x, z, y, radius = 0.2, thickness = 0.012 }) {
  const points = roundedRect(x[0], z[0], x[1], z[1], radius).getSpacedPoints(160).slice(0, -1)
    .map((p) => [p.x, y, p.y]);
  return tube(parent, material, points, thickness, { closed: true, segments: 240, sides: 6 });
}

export function screw(parent, m, position, axis = 'y', radius = 0.045) {
  const head = group(parent, position);
  lathe(head, m.nickel, [[0, 0], [radius, 0], [radius, radius * 0.25], [radius * 0.75, radius * 0.6], [0, radius * 0.7]], [0, 0, 0], 'y', 20);
  box(head, m.dark, [radius * 1.6, radius * 0.25, radius * 0.28], [0, radius * 0.64, 0], 0.002).rotation.y = (position[0] + position[1]) * 2;
  if (axis === 'z') head.rotation.x = Math.PI / 2;
  if (axis === 'x') head.rotation.z = -Math.PI / 2;
  if (axis === '-x') head.rotation.z = Math.PI / 2;
  return head;
}

export function disposeTree(root) {
  root.traverse((object) => object.geometry?.dispose());
}
