import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import GUI from "lil-gui";
import "./style.css";

const canvas = document.getElementById("scene");
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x0a0c12, 0.006);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const camera = new THREE.PerspectiveCamera(
  50,
  window.innerWidth / window.innerHeight,
  0.1,
  2000
);
camera.position.set(40, 50, 80);
scene.add(camera);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.maxDistance = 200;
controls.minDistance = 10;
controls.target.set(0, 30, 0);

scene.add(new THREE.AmbientLight(0xffffff, 0.45));
const keyLight = new THREE.DirectionalLight(0xffffff, 0.65);
keyLight.position.set(40, 80, 40);
scene.add(keyLight);

const slabGeometry = new THREE.CylinderGeometry(1, 1, 1, 40, 1, false);
const slabMaterial = new THREE.MeshStandardMaterial({
  metalness: 0.1,
  roughness: 0.55,
  vertexColors: true
});

const gradientCurves = {
  linear: (t) => t,
  easeIn: (t) => t * t,
  easeOut: (t) => 1 - (1 - t) * (1 - t),
  easeInOut: (t) => (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)),
  smoothstep: (t) => t * t * (3 - 2 * t)
};

const params = {
  floors: 64,
  totalHeight: 120,
  baseRadius: 6,
  slabFill: 0.75,
  twistMin: -20,
  twistMax: 160,
  scaleMin: 0.6,
  scaleMax: 1.25,
  gradientMode: "easeInOut",
  bottomColor: "#1f6feb",
  topColor: "#f2994a",
  autoSpin: true,
  spinSpeed: 0.005
};

const colorBottom = new THREE.Color(params.bottomColor);
const colorTop = new THREE.Color(params.topColor);
const dummy = new THREE.Object3D();
let instancedMesh = null;

function ensureMesh() {
  if (instancedMesh && instancedMesh.count === params.floors) return;
  if (instancedMesh) {
    scene.remove(instancedMesh);
  }
  instancedMesh = new THREE.InstancedMesh(
    slabGeometry,
    slabMaterial,
    Math.max(params.floors, 1)
  );
  instancedMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  instancedMesh.castShadow = true;
  instancedMesh.receiveShadow = true;
  scene.add(instancedMesh);
}

function applyGradient(t) {
  const curve = gradientCurves[params.gradientMode] ?? gradientCurves.linear;
  return THREE.MathUtils.clamp(curve(THREE.MathUtils.clamp(t, 0, 1)), 0, 1);
}

function rebuildTower() {
  ensureMesh();
  if (!instancedMesh) return;

  colorBottom.set(params.bottomColor);
  colorTop.set(params.topColor);

  const levels = instancedMesh.count;
  const heightStep = params.totalHeight / levels;
  const slabHeight = heightStep * params.slabFill;
  const twistRange = params.twistMax - params.twistMin;
  const scaleRange = params.scaleMax - params.scaleMin;

  for (let i = 0; i < levels; i += 1) {
    const t = levels > 1 ? i / (levels - 1) : 0;
    const eased = applyGradient(t);
    const twist = THREE.MathUtils.degToRad(params.twistMin + twistRange * eased);
    const radiusScale = params.scaleMin + scaleRange * eased;
    const radius = params.baseRadius * radiusScale;
    const y = i * heightStep;

    dummy.position.set(0, y, 0);
    dummy.rotation.set(0, twist, 0);
    dummy.scale.set(radius, slabHeight, radius);
    dummy.updateMatrix();
    instancedMesh.setMatrixAt(i, dummy.matrix);

    const color = new THREE.Color().lerpColors(colorBottom, colorTop, t);
    instancedMesh.setColorAt(i, color);
  }

  instancedMesh.instanceMatrix.needsUpdate = true;
  if (instancedMesh.instanceColor) instancedMesh.instanceColor.needsUpdate = true;
}

function buildGui() {
  const gui = new GUI({ title: "Tower Controls" });

  const shape = gui.addFolder("Shape");
  shape.add(params, "floors", 3, 200, 1).name("Floors").onChange(rebuildTower);
  shape.add(params, "totalHeight", 20, 240, 1).name("Height").onChange(rebuildTower);
  shape.add(params, "baseRadius", 2, 20, 0.1).name("Base Radius").onChange(rebuildTower);
  shape.add(params, "slabFill", 0.3, 1, 0.01).name("Slab Fill").onChange(rebuildTower);

  const twist = gui.addFolder("Twist & Scale");
  twist.add(params, "twistMin", -360, 360, 1).name("Twist Min").onChange(rebuildTower);
  twist.add(params, "twistMax", -360, 360, 1).name("Twist Max").onChange(rebuildTower);
  twist.add(params, "scaleMin", 0.2, 2, 0.01).name("Scale Min").onChange(rebuildTower);
  twist.add(params, "scaleMax", 0.2, 2.5, 0.01).name("Scale Max").onChange(rebuildTower);
  twist
    .add(params, "gradientMode", Object.keys(gradientCurves))
    .name("Gradient Curve")
    .onChange(rebuildTower);

  const color = gui.addFolder("Color");
  color.addColor(params, "bottomColor").name("Bottom").onChange(rebuildTower);
  color.addColor(params, "topColor").name("Top").onChange(rebuildTower);

  const motion = gui.addFolder("Motion");
  motion.add(params, "autoSpin").name("Auto Spin");
  motion.add(params, "spinSpeed", -0.05, 0.05, 0.001).name("Spin Speed");
}

function resize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function animate() {
  requestAnimationFrame(animate);
  if (params.autoSpin && instancedMesh) {
    instancedMesh.rotation.y += params.spinSpeed;
  }
  controls.update();
  renderer.render(scene, camera);
}

window.addEventListener("resize", resize);

buildGui();
rebuildTower();
animate();
