import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const seeded = (seed = 739391) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};

// Combines static geometry with matching materials, reducing hundreds of draw calls to a few dozen.
export function mergeStaticMeshes(THREE, root) {
  root.updateMatrixWorld(true);
  const inverseRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  const removed = [];
  const materialSignature = material => [
    material.type, material.color?.getHexString(), material.roughness, material.metalness,
    material.emissive?.getHexString(), material.emissiveIntensity, material.side,
    material.flatShading, material.transparent, material.opacity, material.vertexColors,
    material.map?.uuid, material.emissiveMap?.uuid, material.normalMap?.uuid,
  ].join('|');

  root.traverse(mesh => {
    if (!mesh.isMesh || mesh.isInstancedMesh || mesh.userData.noMerge || !mesh.geometry?.attributes?.position) return;
    if (Array.isArray(mesh.material) || mesh.material.isShaderMaterial || mesh.material.transparent) return;
    const key = `${materialSignature(mesh.material)}|cast:${mesh.castShadow}|receive:${mesh.receiveShadow}`;
    let bucket = buckets.get(key);
    if (!bucket) {
      bucket = { material: mesh.material, castShadow: mesh.castShadow, receiveShadow: mesh.receiveShadow, geometries: [] };
      buckets.set(key, bucket);
    }
    const source = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    if (!source.attributes.normal) source.computeVertexNormals();
    if (!source.attributes.uv) source.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(source.attributes.position.count * 2), 2));
    for (const attribute of Object.keys(source.attributes)) {
      if (!['position', 'normal', 'uv'].includes(attribute)) source.deleteAttribute(attribute);
    }
    source.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverseRoot, mesh.matrixWorld));
    bucket.geometries.push(source);
    removed.push(mesh);
  });

  let drawCalls = 0;
  for (const bucket of buckets.values()) {
    const geometry = mergeGeometries(bucket.geometries, false);
    bucket.geometries.forEach(part => part.dispose());
    if (!geometry) continue;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    const merged = new THREE.Mesh(geometry, bucket.material);
    merged.castShadow = bucket.castShadow;
    merged.receiveShadow = bucket.receiveShadow;
    merged.name = `merged-static-${drawCalls++}`;
    root.add(merged);
  }
  removed.forEach(mesh => mesh.parent?.remove(mesh));
  root.userData.staticDrawCalls = drawCalls;
  return drawCalls;
}

export function createSkyDome(THREE) {
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    vertexShader: `
      varying vec3 vDirection;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vDirection = normalize(worldPosition.xyz - cameraPosition);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vDirection;
      void main() {
        float height = normalize(vDirection).y;
        vec3 horizon = vec3(0.91, 0.80, 0.60);
        vec3 highSky = vec3(0.22, 0.53, 0.71);
        vec3 sky = mix(horizon, highSky, smoothstep(-0.27, 0.06, height));
        float warmHaze = exp(-pow((height + 0.03) * 7.0, 2.0)) * 0.10;
        sky = mix(sky, vec3(0.96, 0.78, 0.56), warmHaze);
        gl_FragColor = vec4(sky, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(110, 32, 18), material);
  sky.name = 'gradient-sky';
  sky.frustumCulled = false;
  sky.renderOrder = -1000;
  return sky;
}

export function createSun(THREE) {
  const sun = new THREE.Group();
  sun.name = 'soft-sun';
  sun.position.set(-20, 8.2, -29);
  const disk = new THREE.Mesh(
    new THREE.SphereGeometry(2.15, 20, 14),
    new THREE.MeshBasicMaterial({ color: '#ffe8a5', toneMapped: false }),
  );
  disk.name = 'sun-disk';
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(3.15, 20, 14),
    new THREE.MeshBasicMaterial({ color: '#ffdc91', transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false }),
  );
  glow.name = 'sun-glow';
  sun.add(glow, disk);
  return sun;
}

export function createDistantHills(THREE) {
  const hills = new THREE.Group();
  hills.name = 'rolling-hills';
  const geometry = new THREE.IcosahedronGeometry(1, 2);
  const material = new THREE.MeshStandardMaterial({ color: '#83ae79', roughness: 1, flatShading: true });
  const positions = [
    [-42, 0.65, -32, 10, 4.6, 7], [-29, 0.35, -37, 9, 3.4, 6], [-14, 0.55, -39, 12, 4.8, 7],
    [5, 0.5, -41, 13, 5, 8], [25, 0.5, -37, 12, 4.7, 8], [42, 0.6, -29, 10, 4.8, 7],
    [-47, 0.6, -13, 8, 3.5, 8], [-47, 0.7, 8, 9, 4.4, 10], [-37, 0.4, 33, 13, 5.2, 9],
    [-18, 0.4, 39, 12, 4.4, 7], [3, 0.6, 41, 11, 3.9, 8], [25, 0.45, 38, 13, 5.2, 9],
    [45, 0.5, 23, 10, 4.2, 10], [47, 0.7, 2, 8, 4.5, 9],
  ];
  const mesh = new THREE.InstancedMesh(geometry, material, positions.length);
  const matrix = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const colors = ['#78a873', '#88b47a', '#719d72', '#96b77b', '#729878'];
  positions.forEach(([x, y, z, sx, sy, sz], i) => {
    position.set(x, y, z);
    scale.set(sx, sy, sz);
    matrix.compose(position, rotation, scale);
    mesh.setMatrixAt(i, matrix);
    mesh.setColorAt(i, new THREE.Color(colors[i % colors.length]));
  });
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.name = 'faceted-meadow-hills';
  hills.add(mesh);
  return hills;
}

export function createClouds(THREE) {
  const clouds = new THREE.Group();
  clouds.name = 'soft-low-poly-clouds';
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const material = new THREE.MeshStandardMaterial({ color: '#fff9e9', roughness: 1, flatShading: true, transparent: true, opacity: 0.86 });
  const shapes = [
    [-28, 8.5, -39, 3.5, 1.05, 1.5], [-24.7, 8.3, -39.3, 2.8, 0.9, 1.4], [-31.1, 8.1, -38.5, 2.5, 0.75, 1.25],
    [-2, 10, -45, 3.8, 1.25, 1.6], [1.7, 9.8, -45.3, 3, 1.0, 1.55], [-5.7, 9.7, -44.8, 2.6, 0.9, 1.4],
    [25, 8.5, -36, 3.6, 1.1, 1.6], [28.6, 8.3, -36.4, 2.8, 0.85, 1.35], [21.7, 8.2, -35.8, 2.6, 0.9, 1.3],
    [-35, 7.8, -5, 3.1, 0.9, 1.5], [-31.8, 7.6, -5.4, 2.5, 0.8, 1.3], [34, 9, 8, 3.4, 1, 1.5], [37, 8.8, 7.5, 2.7, 0.85, 1.3],
  ];
  const mesh = new THREE.InstancedMesh(geo, material, shapes.length);
  const matrix = new THREE.Matrix4();
  const scale = new THREE.Vector3();
  const position = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  shapes.forEach(([x, y, z, sx, sy, sz], i) => {
    position.set(x, y, z);
    scale.set(sx, sy, sz);
    matrix.compose(position, rotation, scale);
    mesh.setMatrixAt(i, matrix);
  });
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  clouds.add(mesh);
  return clouds;
}

export function createGrassTexture(THREE) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  context.fillStyle = '#81b96f';
  context.fillRect(0, 0, 512, 512);
  const random = seeded(41271);
  for (let i = 0; i < 180; i++) {
    const radius = 10 + random() * 48;
    const x = random() * 512;
    const y = random() * 512;
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    const palette = random() > 0.48 ? ['rgba(185,211,113,0.18)', 'rgba(185,211,113,0)'] : ['rgba(46,116,67,0.13)', 'rgba(46,116,67,0)'];
    gradient.addColorStop(0, palette[0]);
    gradient.addColorStop(1, palette[1]);
    context.fillStyle = gradient;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  for (let i = 0; i < 6200; i++) {
    const x = random() * 512;
    const y = random() * 512;
    const length = 1 + random() * 5;
    const hue = random() > 0.5 ? 'rgba(221,230,154,' : 'rgba(39,100,55,';
    context.strokeStyle = `${hue}${0.04 + random() * 0.11})`;
    context.lineWidth = 0.5 + random() * 1.0;
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + (random() - 0.5) * 3, y - length * 0.55, x + (random() - 0.5) * 5, y - length);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(10, 9);
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

export function createMeadowDetails(THREE) {
  const detail = new THREE.Group();
  detail.name = 'instanced-meadow-details';
  const random = seeded(924733);
  const isBlocked = (x, z) => {
    if (Math.abs(z + 8.2) < 2.8) return true;
    if (Math.hypot(x, z - 1.1) < 11.1) return true;
    if (Math.abs(x) < 4.5 && z > -15 && z < -2.8) return true;
    if (x > -10 && x < 0 && z < -13 && z > -22) return true;
    if (x > 13 && x < 21 && z < -11 && z > -17) return true;
    return false;
  };
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const euler = new THREE.Euler();

  const grassGeometry = new THREE.BufferGeometry();
  grassGeometry.setAttribute('position', new THREE.Float32BufferAttribute([
    -0.08, 0, 0, 0.08, 0, 0, -0.13, 0.48, 0.02,
    0, 0, -0.07, 0.09, 0, 0.07, 0.02, 0.56, -0.02,
    -0.08, 0, 0, 0.04, 0, 0.1, -0.03, 0.42, 0.04,
  ], 3));
  grassGeometry.computeVertexNormals();
  const grassMaterial = new THREE.MeshStandardMaterial({ color: '#9dca75', roughness: 1, side: THREE.DoubleSide, flatShading: true });
  const grassMesh = new THREE.InstancedMesh(grassGeometry, grassMaterial, 1700);
  let grassCount = 0;
  const grassColors = ['#8fbd6b', '#a8ca74', '#73a65e', '#bdce7c', '#80b36b'];
  let tries = 0;
  while (grassCount < 1700 && tries++ < 10000) {
    const x = -45 + random() * 90;
    const z = -37 + random() * 74;
    if (isBlocked(x, z) || random() < 0.18) continue;
    position.set(x, -0.06, z);
    euler.set(0, random() * Math.PI * 2, 0);
    rotation.setFromEuler(euler);
    const s = 0.20 + random() * 0.48;
    scale.set(s, s * (0.62 + random() * 0.6), s);
    matrix.compose(position, rotation, scale);
    grassMesh.setMatrixAt(grassCount, matrix);
    grassMesh.setColorAt(grassCount, new THREE.Color(grassColors[Math.floor(random() * grassColors.length)]));
    grassCount++;
  }
  grassMesh.count = grassCount;
  grassMesh.castShadow = false;
  grassMesh.receiveShadow = false;
  detail.add(grassMesh);

  const flowerParts = [];
  const stem = new THREE.CylinderGeometry(0.012, 0.022, 0.34, 5);
  stem.translate(0, 0.17, 0);
  flowerParts.push(stem);
  const leaf = new THREE.ConeGeometry(0.055, 0.2, 5);
  for (const side of [-1, 1]) {
    const leafCopy = leaf.clone();
    leafCopy.rotateZ(side * 0.83);
    leafCopy.translate(side * 0.07, 0.13, 0);
    flowerParts.push(leafCopy);
  }
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * 0.4;
    const petal = new THREE.SphereGeometry(0.068, 6, 5);
    petal.scale(1, 0.72, 0.85);
    petal.translate(Math.cos(angle) * 0.075, 0.365, Math.sin(angle) * 0.075);
    flowerParts.push(petal);
  }
  const center = new THREE.IcosahedronGeometry(0.045, 1);
  center.translate(0, 0.39, 0);
  flowerParts.push(center);
  const expandedFlowerParts = flowerParts.map(geometry => geometry.index ? geometry.toNonIndexed() : geometry.clone());
  const flowerGeometry = mergeGeometries(expandedFlowerParts, false);
  flowerParts.forEach(geometry => geometry.dispose());
  expandedFlowerParts.forEach(geometry => geometry.dispose());
  const flowerMaterial = new THREE.MeshStandardMaterial({ color: '#fff1cd', roughness: 0.88, flatShading: true });
  const flowers = new THREE.InstancedMesh(flowerGeometry, flowerMaterial, 150);
  const flowerPalette = ['#f5e6c5', '#ed9f9b', '#e8c858', '#d7a9d9', '#f5a966'];
  let flowerCount = 0;
  tries = 0;
  while (flowerCount < 150 && tries++ < 3000) {
    const x = -36 + random() * 72;
    const z = -30 + random() * 60;
    if (isBlocked(x, z) || random() < 0.50) continue;
    position.set(x, -0.04, z);
    euler.set(0, random() * Math.PI * 2, 0);
    rotation.setFromEuler(euler);
    const s = 0.58 + random() * 0.75;
    scale.set(s, s, s);
    matrix.compose(position, rotation, scale);
    flowers.setMatrixAt(flowerCount, matrix);
    flowers.setColorAt(flowerCount, new THREE.Color(flowerPalette[Math.floor(random() * flowerPalette.length)]));
    flowerCount++;
  }
  flowers.count = flowerCount;
  flowers.castShadow = false;
  flowers.receiveShadow = false;
  detail.add(flowers);

  const bushGeometry = new THREE.IcosahedronGeometry(1, 1);
  const bushMaterial = new THREE.MeshStandardMaterial({ color: '#4f935b', roughness: 1, flatShading: true });
  const bushes = new THREE.InstancedMesh(bushGeometry, bushMaterial, 70);
  const bushPalette = ['#468457', '#5a9b5f', '#79a85e', '#367a5a'];
  let bushCount = 0;
  tries = 0;
  while (bushCount < 70 && tries++ < 3000) {
    const x = -39 + random() * 78;
    const z = -31 + random() * 62;
    if (isBlocked(x, z) || random() < 0.58) continue;
    position.set(x, 0.12, z);
    euler.set(0, random() * Math.PI * 2, 0);
    rotation.setFromEuler(euler);
    const size = 0.34 + random() * 0.42;
    scale.set(size * 1.45, size * 0.75, size);
    matrix.compose(position, rotation, scale);
    bushes.setMatrixAt(bushCount, matrix);
    bushes.setColorAt(bushCount, new THREE.Color(bushPalette[Math.floor(random() * bushPalette.length)]));
    bushCount++;
  }
  bushes.count = bushCount;
  bushes.castShadow = false;
  bushes.receiveShadow = true;
  detail.add(bushes);

  const rockGeometry = new THREE.IcosahedronGeometry(1, 1);
  const rockMaterial = new THREE.MeshStandardMaterial({ color: '#a99d83', roughness: 1, flatShading: true });
  const rocks = new THREE.InstancedMesh(rockGeometry, rockMaterial, 48);
  const rockPalette = ['#aaa18b', '#8d987f', '#c0ad8e', '#7e8b7c'];
  let rockCount = 0;
  tries = 0;
  while (rockCount < 48 && tries++ < 2000) {
    const x = -40 + random() * 80;
    const z = -32 + random() * 64;
    if (isBlocked(x, z) || random() < 0.72) continue;
    const sx = 0.25 + random() * 0.72;
    position.set(x, -0.02 + sx * 0.32, z);
    euler.set(random() * 0.3, random() * Math.PI, random() * 0.25);
    rotation.setFromEuler(euler);
    scale.set(sx * 1.2, sx * (0.52 + random() * 0.4), sx);
    matrix.compose(position, rotation, scale);
    rocks.setMatrixAt(rockCount, matrix);
    rocks.setColorAt(rockCount, new THREE.Color(rockPalette[Math.floor(random() * rockPalette.length)]));
    rockCount++;
  }
  rocks.count = rockCount;
  rocks.castShadow = false;
  rocks.receiveShadow = true;
  detail.add(rocks);
  detail.userData.instances = { grass: grassCount, flowers: flowerCount, bushes: bushCount, rocks: rockCount };
  return detail;
}

export function createCurvedTrail(THREE, points, width, material) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0.025, z)));
  const samples = curve.getPoints(48);
  const vertices = [];
  const uvs = [];
  const indices = [];
  samples.forEach((point, i) => {
    const tangent = curve.getTangent(i / (samples.length - 1));
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize().multiplyScalar(width / 2);
    const left = point.clone().add(side);
    const right = point.clone().sub(side);
    vertices.push(left.x, left.y, left.z, right.x, right.y, right.z);
    uvs.push(0, i / (samples.length - 1), 1, i / (samples.length - 1));
    if (i < samples.length - 1) {
      const start = i * 2;
      indices.push(start, start + 1, start + 2, start + 1, start + 3, start + 2);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const trail = new THREE.Mesh(geometry, material);
  trail.name = 'meandering-stone-path';
  trail.castShadow = false;
  trail.receiveShadow = true;
  return trail;
}
