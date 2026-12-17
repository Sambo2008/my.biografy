import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createVillage } from './scene/village.js';
import { createClouds, createDistantHills, createSkyDome, createSun } from './scene/environment.js';
import './style.css';

const canvas = document.querySelector('#world');
const loading = document.querySelector('#loading');
const scene = new THREE.Scene();
scene.background = new THREE.Color('#bfd9d5');
scene.fog = new THREE.Fog('#bfd9d5', 48, 102);
scene.add(createSkyDome(THREE), createSun(THREE), createDistantHills(THREE), createClouds(THREE));

const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 150);
const homePosition = new THREE.Vector3(16, 10.5, 22);
camera.position.copy(homePosition);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;

scene.add(new THREE.HemisphereLight('#effff5', '#8c795b', 2.05));
const sun = new THREE.DirectionalLight('#fff1cb', 3.0);
sun.position.set(-18, 27, 12);
sun.castShadow = true;
sun.shadow.mapSize.set(512, 512);
sun.shadow.radius = 2;
sun.shadow.camera.left = -26;
sun.shadow.camera.right = 26;
sun.shadow.camera.top = 26;
sun.shadow.camera.bottom = -26;
sun.shadow.normalBias = 0.035;
sun.shadow.bias = -0.0002;
scene.add(sun);

const world = createVillage(THREE);
scene.add(world);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.4, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.065;
controls.minDistance = 13;
controls.maxDistance = 39;
controls.minPolarAngle = 0.25;
controls.maxPolarAngle = Math.PI * 0.47;
controls.minAzimuthAngle = -Math.PI * 0.47;
controls.maxAzimuthAngle = Math.PI * 0.47;
controls.update();

function resize() {
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2_000_000 / (width * height)));
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
const resizeObserver = new ResizeObserver(resize);
resizeObserver.observe(canvas);
window.addEventListener('resize', resize, { passive: true });
resize();

let resetTarget = new THREE.Vector3(0, 1.4, 0);
document.querySelector('#reset-camera').addEventListener('click', () => {
  camera.position.copy(homePosition);
  controls.target.copy(resetTarget);
  controls.update();
});

const timer = new THREE.Timer();
timer.connect(document);
function animate() {
  requestAnimationFrame(animate);
  timer.update();
  const elapsed = timer.getElapsed();
  world.userData.waterMaterial.uniforms.uTime.value = elapsed;
  world.userData.fountainSparkles.forEach((sparkle, index) => {
    sparkle.position.y = sparkle.userData.baseY + Math.sin(elapsed * 1.8 + index * 1.7) * 0.035;
  });
  controls.update();
  renderer.render(scene, camera);
}
loading.classList.add('is-hidden');
animate();
