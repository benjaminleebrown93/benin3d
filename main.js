import * as THREE from "https://unpkg.com/three@0.159.0/build/three.module.js";
import { OrbitControls } from "https://unpkg.com/three@0.159.0/examples/jsm/controls/OrbitControls.js";

const canvas = document.querySelector("#scene");
const progressFill = document.querySelector(".progress-fill");
const progressValue = document.querySelector("#progress-value");
const sections = Array.from(document.querySelectorAll(".scene-section"));

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x06080f, 10, 60);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 1.2, 14);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.enablePan = false;
controls.minDistance = 7;
controls.maxDistance = 28;
controls.enableRotate = false;

scene.add(new THREE.AmbientLight(0xffffff, 0.6));

const keyLight = new THREE.DirectionalLight(0xffffff, 0.9);
keyLight.position.set(6, 12, 10);
scene.add(keyLight);

const rimLight = new THREE.PointLight(0x3c8ce7, 1.2, 50);
rimLight.position.set(-8, -6, -10);
scene.add(rimLight);

const group = new THREE.Group();
scene.add(group);

const clusters = [];
const rings = [];

function createRibbon(depth) {
  const points = [];
  const steps = 18;
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const x = Math.sin(t * Math.PI * 4) * 2.4;
    const y = Math.cos(t * Math.PI * 3) * 1.3;
    const z = -t * depth;
    points.push(new THREE.Vector3(x, y, z));
  }
  const curve = new THREE.CatmullRomCurve3(points);
  const geometry = new THREE.TubeGeometry(curve, 300, 0.08, 12, false);
  const material = new THREE.MeshStandardMaterial({
    color: 0x1f2a44,
    emissive: 0xff6b35,
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.4,
    transparent: true,
    opacity: 0.9
  });
  const tube = new THREE.Mesh(geometry, material);
  group.add(tube);
}

function createStarField() {
  const geometry = new THREE.BufferGeometry();
  const count = 1400;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const radius = 40 + Math.random() * 60;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = radius * Math.cos(phi);
  }
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0x8ab4ff,
    size: 0.55,
    sizeAttenuation: true,
    opacity: 0.8,
    transparent: true
  });
  const stars = new THREE.Points(geometry, material);
  scene.add(stars);
}

function createCluster({ color, z, variant }) {
  const cluster = new THREE.Group();
  cluster.position.z = z;

  const core = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.6, 1),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.4
    })
  );
  cluster.add(core);

  const shell = new THREE.Mesh(
    new THREE.TorusKnotGeometry(2.4, 0.12, 120, 14),
    new THREE.MeshStandardMaterial({
      color: 0x0b1323,
      emissive: color,
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.6,
      transparent: true,
      opacity: 0.85
    })
  );
  shell.rotation.set(0.6, 0.3, 0.2);
  cluster.add(shell);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.2, 0.05, 16, 140),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.4,
      roughness: 0.3,
      metalness: 0.6
    })
  );
  ring.rotation.set(0.2, 0.4, 0.1);
  cluster.add(ring);
  rings.push(ring);

  const count = 160;
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    const radius = 2.5 + Math.random() * 3;
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
    positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
    positions[i * 3 + 2] = radius * Math.cos(phi);
  }
  const points = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(positions, 3)),
    new THREE.PointsMaterial({
      color,
      size: 0.12,
      opacity: 0.85,
      transparent: true
    })
  );
  cluster.add(points);

  cluster.userData = {
    core,
    shell,
    ring,
    speed: 0.002 + variant * 0.0008
  };

  group.add(cluster);
  clusters.push(cluster);
}

const depth = (sections.length - 1) * 12;

createRibbon(depth + 8);
createStarField();

sections.forEach((section, index) => {
  const color = new THREE.Color(section.dataset.color || "#ff6b35");
  const z = -index * 12;
  createCluster({ color, z, variant: index });
});

let targetZ = 0;
let accent = "#ff6b35";
const pointer = { x: 0, y: 0 };

function setActiveSection() {
  const scrollTop = window.scrollY;
  const viewHeight = window.innerHeight;
  const index = Math.min(
    sections.length - 1,
    Math.max(0, Math.floor((scrollTop + viewHeight * 0.5) / viewHeight))
  );

  sections.forEach((section, idx) => {
    section.classList.toggle("active", idx === index);
  });

  accent = sections[index].dataset.color || "#ff6b35";
  document.documentElement.style.setProperty("--accent", accent);
}

function onScroll() {
  const scrollMax = document.body.scrollHeight - window.innerHeight;
  const progress = scrollMax > 0 ? window.scrollY / scrollMax : 0;
  targetZ = -progress * depth;

  progressFill.style.height = `${Math.round(progress * 100)}%`;
  progressValue.textContent = `${String(Math.round(progress * 100)).padStart(2, "0")}%`;

  setActiveSection();
}

function onPointerMove(event) {
  pointer.x = (event.clientX / window.innerWidth) * 2 - 1;
  pointer.y = (event.clientY / window.innerHeight) * 2 - 1;
}

window.addEventListener("scroll", onScroll);
window.addEventListener("pointermove", onPointerMove);

onScroll();

function animate() {
  requestAnimationFrame(animate);
  const time = Date.now() * 0.0015;

  camera.position.z += (targetZ + 14 - camera.position.z) * 0.06;
  camera.position.x += (pointer.x * 1.2 - camera.position.x) * 0.05;
  camera.position.y += (pointer.y * -0.6 + 1.1 - camera.position.y) * 0.04;
  camera.lookAt(0, 0.3, targetZ);

  clusters.forEach((cluster) => {
    cluster.rotation.y += cluster.userData.speed;
    cluster.rotation.x += cluster.userData.speed * 0.4;
    cluster.userData.core.material.emissiveIntensity = 0.3 + Math.sin(time) * 0.1;
  });

  rings.forEach((ring, index) => {
    ring.rotation.z += 0.002 + index * 0.0004;
  });

  controls.update();
  renderer.render(scene, camera);
}

animate();

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});
