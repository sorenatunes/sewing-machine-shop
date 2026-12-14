// Shows the 3D models: live views that can be turned and that sew, and still pictures.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildMachine } from './machines.js';
import { buildAccessory } from './accessories.js';
import { createMaterials, disposeTree } from './parts.js';
import { shadowTexture } from './textures.js';

export const prefersStill = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Browsers allow only a few 3D canvases, so they are handed back and reused.
const spare = [];
const live = new Set();

function takeRenderer() {
  if (spare.length) return spare.pop();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  // Keeps the chosen paint colour true to the colour swatch.
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.userData = { environment: studio(renderer) };
  return renderer;
}

// A photo studio to reflect in the lacquer and chrome: soft boxes around the machine.
function studio(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color('#77706a');
  const lamp = (width, height, position, color, strength) => {
    const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    material.color.multiplyScalar(strength);
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
    panel.position.set(...position);
    panel.lookAt(0, 0, 0);
    room.add(panel);
  };
  lamp(9, 7, [-1, 9, 3], '#ffffff', 2.6);
  lamp(2.2, 10, [-9, 2, 4], '#ffefd8', 3.4);
  lamp(1.1, 9, [9, 2, 3], '#dfeaff', 2.6);
  lamp(9, 1.4, [1, 4, -9], '#ffffff', 2.2);
  lamp(3.5, 2.5, [4, 3, 9], '#fff6e8', 1.6);
  lamp(8, 1.6, [-3, 5, 9], '#ffffff', 1.1);
  lamp(30, 30, [0, -8, 0], '#c8a780', 0.55);
  const generator = new THREE.PMREMGenerator(renderer);
  const { texture } = generator.fromScene(room, 0.02);
  generator.dispose();
  disposeTree(room);
  return texture;
}

// Scene with lights, floor shadow and camera around one object.
function createSet(renderer, object, floorY, bounds, shadowSize = 2048) {
  const scene = new THREE.Scene();
  scene.environment = renderer.userData.environment;
  scene.environmentIntensity = 0.85;
  scene.add(object);

  const centre = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const reach = Math.max(size.x, size.y, size.z) * 0.8 + 1;

  const sun = new THREE.DirectionalLight('#fff1dc', 1.7);
  sun.position.set(-0.45, 1, 0.65).normalize().multiplyScalar(reach * 2).add(centre);
  sun.target.position.copy(centre);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.radius = 4;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  Object.assign(sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.1, far: reach * 5 });
  scene.add(sun, sun.target);

  const fill = new THREE.DirectionalLight('#e6eeff', 0.45);
  fill.position.set(1, 0.4, 0.8);
  scene.add(fill);

  const floor = new THREE.Group();
  const catcher = new THREE.Mesh(new THREE.PlaneGeometry(reach * 8, reach * 8), new THREE.ShadowMaterial({ opacity: 0.2 }));
  catcher.receiveShadow = true;
  const soft = new THREE.Mesh(
    new THREE.PlaneGeometry(size.x * 1.35, size.z * 1.9),
    new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false, toneMapped: false }),
  );
  soft.position.set(centre.x, 0.003, centre.z);
  catcher.rotation.x = soft.rotation.x = -Math.PI / 2;
  floor.add(catcher, soft);
  floor.position.y = floorY - 0.004;
  scene.add(floor);

  const dispose = () => {
    sun.shadow.dispose();
    for (const mesh of [catcher, soft]) {
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  };
  return { scene, dispose };
}

const camera = () => new THREE.PerspectiveCamera(28, 4 / 3, 0.1, 300);

// How far away the camera must be for the whole object to fit in a view of this shape.
function fitDistance(cam, sphere, aspect, margin) {
  const vertical = THREE.MathUtils.degToRad(cam.fov) / 2;
  const horizontal = Math.atan(Math.tan(vertical) * aspect);
  return (sphere.radius / Math.sin(Math.min(vertical, horizontal))) * margin;
}

function aim(cam, sphere, aspect, direction, margin) {
  cam.aspect = aspect;
  cam.updateProjectionMatrix();
  cam.position.copy(sphere.center).addScaledVector(direction.clone().normalize(), fitDistance(cam, sphere, aspect, margin));
  cam.lookAt(sphere.center);
}

const MACHINE_VIEW = new THREE.Vector3(-0.3, 0.3, 1);

class MachineView {
  constructor(stage, { model, color, trim, zoom = true, spin = 'turn', sewing = !prefersStill }) {
    this.renderer = takeRenderer();
    this.stage = stage;
    this.machine = buildMachine(model);
    this.machine.setColors(color, trim);
    const bounds = new THREE.Box3().setFromObject(this.machine.body);
    this.sphere = bounds.getBoundingSphere(new THREE.Sphere());
    this.set = createSet(this.renderer, this.machine.root, this.machine.floorY, bounds, zoom ? 2048 : 1024);
    this.camera = camera();

    const canvas = this.renderer.domElement;
    stage.prepend(canvas);
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.enableZoom = zoom;
    this.controls.maxPolarAngle = Math.PI * 0.52;
    // In a long page a finger must still be able to scroll past the picture.
    canvas.style.touchAction = zoom ? 'none' : 'pan-y';
    this.spin = spin; // 'turn' goes all the way round, 'sway' rocks to and fro
    this.autoRotate = !prefersStill;
    this.sewing = sewing;
    this.speed = 0;
    this.angle = 0;
    this.seconds = 0;

    this.framed = false;
    this.visible = false;
    this.resizer = new ResizeObserver(() => this.resize());
    this.resizer.observe(stage);
    this.watcher = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting;
      this.last = undefined;
      this.renderer.setAnimationLoop(this.visible ? (time) => this.frame(time) : null);
    });
    this.watcher.observe(stage);
  }

  frame(time) {
    const delta = Math.min(0.05, (time - (this.last ?? time)) / 1000);
    this.last = time;
    this.seconds += delta;
    // The motor takes a moment to get up to speed and to stop.
    this.speed += ((this.sewing ? 1 : 0) - this.speed) * Math.min(1, delta * 2.5);
    this.angle += delta * this.speed * this.machine.rate * Math.PI * 2;
    this.machine.animate(this.angle, this.speed);
    this.controls.autoRotate = this.autoRotate;
    this.controls.autoRotateSpeed = this.spin === 'sway' ? Math.cos(this.seconds * 0.35) * 1.3 : 1;
    this.controls.update(delta);
    this.renderer.render(this.set.scene, this.camera);
  }

  resize() {
    const { clientWidth: width, clientHeight: height } = this.stage;
    if (!width || !height) return;
    this.renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio, 1), 2));
    this.renderer.setSize(width, height);
    const aspect = width / height;
    if (!this.framed) {
      this.framed = true;
      aim(this.camera, this.sphere, aspect, MACHINE_VIEW, 0.92);
      const distance = this.camera.position.distanceTo(this.sphere.center);
      this.controls.target.copy(this.sphere.center);
      this.controls.minDistance = distance * 0.35;
      this.controls.maxDistance = distance * 1.6;
    } else {
      // Keep the visitor's viewing angle and zoom, adjusted to the new shape.
      const scale = fitDistance(this.camera, this.sphere, aspect, 1) / fitDistance(this.camera, this.sphere, this.camera.aspect, 1);
      this.camera.position.sub(this.controls.target).multiplyScalar(scale).add(this.controls.target);
      this.controls.minDistance *= scale;
      this.controls.maxDistance *= scale;
      this.camera.aspect = aspect;
      this.camera.updateProjectionMatrix();
    }
    this.controls.update();
    this.renderer.render(this.set.scene, this.camera);
  }

  setColors(color, trim) {
    this.machine.setColors(color, trim);
  }

  dispose() {
    this.renderer.setAnimationLoop(null);
    this.resizer.disconnect();
    this.watcher.disconnect();
    this.controls.dispose();
    this.set.dispose();
    this.machine.dispose();
    this.renderer.domElement.remove();
    spare.push(this.renderer);
  }
}

// Returns null when the browser cannot show 3D.
export function createView(stage, options) {
  try {
    const view = new MachineView(stage, options);
    live.add(view);
    return view;
  } catch (error) {
    console.warn('3D view unavailable:', error);
    return null;
  }
}

export function disposeViews() {
  for (const view of live) view.dispose();
  live.clear();
}

// ---------- still pictures ----------

const pictures = new Map();

function photograph(key, width, height, make) {
  if (pictures.has(key)) return pictures.get(key);
  let renderer;
  try {
    renderer = takeRenderer();
    const { object, bounds, floorY, direction, margin, dispose } = make();
    const set = createSet(renderer, object, floorY, bounds, 2048);
    const cam = camera();
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    aim(cam, bounds.getBoundingSphere(new THREE.Sphere()), width / height, direction, margin);
    renderer.render(set.scene, cam);
    const url = renderer.domElement.toDataURL('image/png');
    set.dispose();
    dispose();
    pictures.set(key, url);
    return url;
  } catch (error) {
    console.warn('3D picture unavailable:', error);
    return null;
  } finally {
    if (renderer) spare.push(renderer);
  }
}

export const machinePicture = (model, color, trim = '#d4af37') => photograph(`${model} ${color} ${trim}`, 960, 720, () => {
  const machine = buildMachine(model);
  machine.setColors(color, trim);
  machine.animate(0.7, 0);
  return {
    object: machine.root,
    bounds: new THREE.Box3().setFromObject(machine.body),
    floorY: machine.floorY,
    direction: MACHINE_VIEW,
    margin: 0.9,
    dispose: () => machine.dispose(),
  };
});

export const accessoryPicture = (id) => photograph(`accessory ${id}`, 560, 420, () => {
  const m = createMaterials();
  const object = new THREE.Group();
  buildAccessory(object, m, id);
  return {
    object,
    bounds: new THREE.Box3().setFromObject(object),
    floorY: 0,
    direction: new THREE.Vector3(-0.25, 0.75, 1),
    margin: 0.92,
    dispose: () => {
      disposeTree(object);
      m.dispose();
    },
  };
});
