import { createCurvedTrail, createGrassTexture, createMeadowDetails, mergeStaticMeshes } from './environment.js';

const mat = (THREE, color, roughness = 0.88) => new THREE.MeshStandardMaterial({ color, roughness, flatShading: true });

export function createVillage(THREE) {
  const group = new THREE.Group();
  const materials = {
    grass: mat(THREE, '#83bd72'), grassLight: mat(THREE, '#a9d67c'), road: mat(THREE, '#686969'), curb: mat(THREE, '#d3c9aa'),
    sand: mat(THREE, '#e9c77d'), stone: mat(THREE, '#dfd0ae'), roof: mat(THREE, '#bf4935'), roofLight: mat(THREE, '#db5940'),
    wall: mat(THREE, '#f2d9a2'), trim: mat(THREE, '#77493d'), wood: mat(THREE, '#92563a'), darkWood: mat(THREE, '#5d443b'),
    leaf1: mat(THREE, '#377d58'), leaf2: mat(THREE, '#4c9560'), leaf3: mat(THREE, '#73aa5e'), leafGold: mat(THREE, '#d1b950'), teal: mat(THREE, '#3d8f8b'),
    petal: mat(THREE, '#f6e6c7'), pink: mat(THREE, '#e9a1a0'), flower: mat(THREE, '#e68f54'), metal: mat(THREE, '#4d8172'),
  };
  const add = (geometry, material, x, y, z, parent = group) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    parent.add(mesh);
    return mesh;
  };
  const box = (x, y, z, sx, sy, sz, material, parent = group) => add(new THREE.BoxGeometry(sx, sy, sz), material, x, y, z, parent);
  const cylinder = (x, y, z, rt, rb, h, material, segments = 12, parent = group) => add(new THREE.CylinderGeometry(rt, rb, h, segments), material, x, y, z, parent);
  const sphere = (x, y, z, sx, sy, sz, material, parent = group, detail = 1) => {
    const mesh = add(new THREE.IcosahedronGeometry(1, detail), material, x, y, z, parent);
    mesh.scale.set(sx, sy, sz);
    return mesh;
  };

  // Broad playable meadow: hand-painted procedural texture plus economical instanced details.
  const groundSlab = box(0, -0.42, 0, 112, 0.65, 96, materials.grass);
  groundSlab.receiveShadow = true;
  const grassTexture = createGrassTexture(THREE);
  if (grassTexture) {
    const grassSurface = new THREE.Mesh(
      new THREE.PlaneGeometry(112, 96),
      new THREE.MeshStandardMaterial({ color: '#ffffff', map: grassTexture, roughness: 1 }),
    );
    grassSurface.rotation.x = -Math.PI / 2;
    grassSurface.position.y = -0.086;
    grassSurface.receiveShadow = true;
    grassSurface.name = 'textured-grass-ground';
    group.add(grassSurface);
  }
  const meadowDetails = createMeadowDetails(THREE);
  group.add(meadowDetails);
  group.userData.meadowInstances = meadowDetails.userData.instances;

  // A neat low-poly green rim suggests the distant edge of the village meadow.
  for (let i = 0; i < 18; i++) {
    const x = -27 + i * 3.2;
    sphere(x, -0.08, -23 + Math.sin(i * 1.4) * 0.45, 2.3, 0.6, 1.8, i % 3 ? materials.grass : materials.grassLight, group, 1);
    sphere(x, -0.1, 23 + Math.cos(i * 1.1) * 0.4, 2.3, 0.55, 1.7, materials.grassLight, group, 1);
  }

  // The village road and its light stone shoulders.
  box(0, -0.025, -8.2, 58, 0.16, 4.4, materials.curb).receiveShadow = true;
  box(0, 0.065, -8.2, 58, 0.10, 3.8, materials.road).receiveShadow = true;
  box(0, 0.025, -10.6, 58, 0.10, 0.32, materials.stone).receiveShadow = true;
  box(0, 0.025, -5.8, 58, 0.10, 0.32, materials.stone).receiveShadow = true;
  // Center lane dashes.
  for (let x = -26; x < 27; x += 5.1) box(x, 0.125, -8.2, 2.15, 0.025, 0.075, mat(THREE, '#d9c9a3'));

  // Sandy, circular commons around the fountain.
  cylinder(0, 0.012, 1.1, 10.7, 10.7, 0.16, materials.stone, 40).receiveShadow = true;
  cylinder(0, 0.105, 1.1, 9.95, 9.95, 0.12, materials.sand, 40).receiveShadow = true;
  // The forecourt and cobbled lane lead toward the large cottage.
  box(0, 0.012, -5.1, 7.0, 0.09, 6.1, materials.sand).receiveShadow = true;
  for (let z = -11; z < -5.2; z += 0.82) {
    for (let x = -1.55; x <= 1.55; x += 0.78) {
      const stone = box(x + Math.sin(z * 1.7 + x) * 0.12, 0.115, z, 0.63, 0.045, 0.57, materials.stone);
      stone.rotation.y = Math.sin(x * 2 + z) * 0.07;
    }
  }
  const trailMaterial = mat(THREE, '#d5bc84');
  group.add(createCurvedTrail(THREE, [[-8.0, 2.7], [-12.5, 5.0], [-17, 5.2], [-21.0, 8.5]], 1.5, trailMaterial));
  group.add(createCurvedTrail(THREE, [[8.0, 2.5], [12, 5.0], [17.0, 5.8], [21.5, 9.2]], 1.6, trailMaterial));

  buildFountain();
  buildHouse(-5.2, -16.8, 1.12, false);
  buildHouse(16.7, -13.7, 0.72, true);
  buildTrees();
  buildBenchesAndLamps();
  buildPlanters();
  buildFence();
  buildWagon();
  mergeStaticMeshes(THREE, group);

  function buildFountain() {
    const fountain = new THREE.Group();
    fountain.position.set(0, 0.15, 1.1);
    group.add(fountain);
    const baseStone = mat(THREE, '#b9a889');
    const blueStone = mat(THREE, '#557995');
    const copper = mat(THREE, '#bd7743');
    // A broad, low basin with alternating blue stone accents.
    cylinder(0, 0.13, 0, 3.55, 3.55, 0.36, baseStone, 32, fountain);
    cylinder(0, 0.34, 0, 3.18, 3.18, 0.24, copper, 32, fountain);
    cylinder(0, 0.48, 0, 2.88, 2.88, 0.12, blueStone, 32, fountain);
    const waterMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `varying vec2 vUv; varying vec3 vPos; void main(){ vUv=uv; vPos=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vPos;
        void main() {
          float r = length(vPos.xy);
          float ripple = sin(r * 8.0 - uTime * 2.4) * 0.035 + sin(r * 15.0 - uTime * 1.4) * 0.018;
          vec3 deep = vec3(0.20, 0.62, 0.73);
          vec3 light = vec3(0.50, 0.86, 0.88);
          float sheen = smoothstep(0.0, 0.85, sin(vUv.x * 9.0 + uTime * .45) * cos(vUv.y * 8.0 - uTime * .35) * .5 + .5);
          vec3 color = mix(deep, light, sheen * .46 + 0.18 + ripple);
          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    });
    const water = new THREE.Mesh(new THREE.CircleGeometry(2.7, 48), waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.59;
    fountain.add(water);
    // Stone lip segments.
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      const block = box(Math.cos(a) * 3.12, 0.51, Math.sin(a) * 3.12, 0.82, 0.27, 0.5, blueStone, fountain);
      block.rotation.y = -a;
    }
    cylinder(0, 0.78, 0, 0.95, 1.15, 0.34, copper, 16, fountain);
    cylinder(0, 1.06, 0, 0.66, 0.78, 0.30, baseStone, 16, fountain);
    // Sculptural heart: a pale, faceted little tree, not an imported game asset.
    cylinder(0, 1.76, 0, 0.22, 0.3, 1.25, mat(THREE, '#d1c4a7'), 9, fountain);
    const crown = sphere(0, 2.58, 0, 0.72, 1.05, 0.66, mat(THREE, '#e7e5d2'), fountain, 2);
    crown.rotation.z = -0.13;
    sphere(-0.28, 2.9, 0.05, 0.28, 0.45, 0.28, mat(THREE, '#f0efdd'), fountain, 1);
    sphere(0.31, 2.86, 0.08, 0.28, 0.42, 0.27, mat(THREE, '#f0efdd'), fountain, 1);
    const arch = new THREE.TorusGeometry(0.67, 0.055, 7, 28, Math.PI * 1.15);
    const halo = add(arch, mat(THREE, '#a9dce0', 0.45), 0, 2.46, 0.02, fountain);
    halo.rotation.z = 0.35;
    const sparkles = [];
    for (let i = 0; i < 5; i++) {
      const angle = i * Math.PI * 0.4;
      const dot = sphere(Math.cos(angle) * 2.25, 0.76, Math.sin(angle) * 2.25, 0.065, 0.08, 0.065, mat(THREE, '#fdf3b2', 0.3), fountain, 1);
      dot.userData.baseY = dot.position.y;
      sparkles.push(dot);
    }
    water.userData.noMerge = true;
    sparkles.forEach(sparkle => { sparkle.userData.noMerge = true; });
    fountain.traverse(object => {
      if (object.isMesh && object !== water && !sparkles.includes(object)) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
    group.userData.waterMaterial = waterMat;
    group.userData.fountainSparkles = sparkles;
  }

  function buildHouse(x, z, scale, small) {
    const house = new THREE.Group();
    house.position.set(x, 0, z);
    house.scale.setScalar(scale);
    group.add(house);
    const width = small ? 5.2 : 7.7;
    const depth = small ? 4.2 : 5.2;
    const wallHeight = small ? 2.8 : 3.5;
    const wall = small ? mat(THREE, '#efcf9b') : materials.wall;
    const roof = small ? mat(THREE, '#c64c39') : materials.roof;
    const roofTile = small ? mat(THREE, '#e16a4a') : materials.roofLight;
    box(0, wallHeight / 2 + 0.2, 0, width, wallHeight, depth, wall, house);
    box(0, 0.2, depth / 2 + 0.075, width + 0.16, 0.24, 0.15, materials.trim, house);
    // Triangular gables front and rear.
    for (const front of [-1, 1]) {
      const geo = new THREE.BufferGeometry();
      const zz = front * (depth / 2 + 0.02);
      geo.setAttribute('position', new THREE.Float32BufferAttribute([-width / 2, wallHeight + 0.2, zz, width / 2, wallHeight + 0.2, zz, 0, wallHeight + 1.8, zz], 3));
      geo.setIndex([0, 1, 2]);
      geo.computeVertexNormals();
      const gable = new THREE.Mesh(geo, wall);
      gable.material.side = THREE.DoubleSide;
      gable.position.y = 0;
      gable.castShadow = true;
      house.add(gable);
    }
    // Two sloping roof halves meet at the ridge running along the width.
    const rise = 1.68;
    const halfDepth = depth * 0.59;
    const roofLength = Math.sqrt(halfDepth * halfDepth + rise * rise);
    const pitch = Math.atan2(rise, halfDepth);
    const leftRoof = box(-width * 0.25, wallHeight + 1.02, 0, width * 0.57, 0.24, roofLength, roof, house);
    leftRoof.rotation.x = -pitch;
    const rightRoof = box(width * 0.25, wallHeight + 1.02, 0, width * 0.57, 0.24, roofLength, roof, house);
    rightRoof.rotation.x = pitch;
    // Warm rows of broad roof tiles make the silhouette read clearly from afar.
    for (let row = 0; row < 4; row++) {
      for (let side = -1; side <= 1; side += 2) {
        const tile = box(side * (0.58 + row * 0.42), wallHeight + 1.16 - row * 0.34, 0, 0.12, 0.12, width * 0.48, roofTile, house);
        tile.rotation.z = side * (0.04 + row * 0.018);
      }
    }
    box(0, wallHeight + 1.93, 0, 0.35, 0.3, 0.38, materials.trim, house);
    // Front door, window frames and softly glowing panes.
    const doorW = small ? 0.9 : 1.25;
    const doorH = small ? 1.72 : 2.15;
    box(0, doorH / 2 + 0.16, depth / 2 + 0.095, doorW, doorH, 0.16, materials.trim, house);
    box(0, doorH / 2 + 0.16, depth / 2 + 0.19, doorW * 0.73, doorH * 0.9, 0.06, mat(THREE, '#513b3a'), house);
    sphere(doorW * 0.25, 0.91, depth / 2 + 0.25, 0.055, 0.055, 0.04, mat(THREE, '#f3cb76'), house, 1);
    const windowMat = new THREE.MeshStandardMaterial({ color: '#bde2dc', emissive: '#44635b', emissiveIntensity: 0.18, roughness: 0.45 });
    const positions = small ? [-1.45, 1.45] : [-2.35, 2.35];
    for (const wx of positions) {
      box(wx, 1.9, depth / 2 + 0.105, 1.08, 0.95, 0.12, materials.trim, house);
      box(wx, 1.9, depth / 2 + 0.18, 0.78, 0.66, 0.04, windowMat, house);
      box(wx, 1.9, depth / 2 + 0.21, 0.07, 0.77, 0.045, materials.trim, house);
      box(wx, 1.9, depth / 2 + 0.21, 0.86, 0.07, 0.045, materials.trim, house);
      box(wx, 1.4, depth / 2 + 0.19, 1.3, 0.1, 0.26, materials.trim, house);
    }
    if (!small) {
      // Round attic window.
      const round = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), windowMat);
      round.position.set(0, wallHeight + 0.83, depth / 2 + 0.07);
      house.add(round);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.09, 8, 20), materials.trim);
      ring.position.set(0, wallHeight + 0.83, depth / 2 + 0.1);
      house.add(ring);
      box(0, wallHeight + 0.83, depth / 2 + 0.13, 0.06, 0.76, 0.06, materials.trim, house);
      box(0, wallHeight + 0.83, depth / 2 + 0.13, 0.76, 0.06, 0.06, materials.trim, house);
    }
    box(0, 0.09, depth / 2 + 0.65, 2.3, 0.17, 1.1, materials.stone, house);
    house.traverse(object => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });
  }

  function buildTree(x, z, type = 0, size = 1) {
    const tree = new THREE.Group();
    tree.position.set(x, 0, z);
    tree.scale.setScalar(size);
    group.add(tree);
    cylinder(0, 1.25, 0, 0.32, 0.5, 2.5, materials.wood, 9, tree);
    const palette = type === 0 ? [materials.leaf1, materials.leaf2, materials.leaf3] : type === 1 ? [materials.leaf2, materials.leaf3, materials.leafGold] : [materials.teal, materials.leaf2, materials.leaf1];
    // Three layered, squashed low-poly crowns.
    sphere(0, 2.72, 0, 1.55, 0.82, 1.4, palette[0], tree, 1);
    sphere(-0.72, 2.95, 0.12, 0.96, 0.72, 0.88, palette[1], tree, 1);
    sphere(0.69, 2.98, -0.06, 0.98, 0.72, 0.91, palette[2], tree, 1);
    sphere(0.03, 3.35, 0.02, 0.92, 0.68, 0.83, palette[type === 1 ? 2 : 1], tree, 1);
    tree.traverse(object => {
      if (object.isMesh) object.castShadow = true;
    });
    return tree;
  }

  function buildTrees() {
    const placements = [
      [-12, -12.4, 2, 1.04], [-9.5, -7.4, 0, 0.82], [4.1, -12.5, 0, 1.12], [8.0, -7.1, 1, 0.82],
      [12.2, -10.2, 2, 0.94], [22.4, -10.6, 0, 1.0], [25.0, -3.2, 1, 0.95], [-20, -11.6, 2, 0.88],
      [-22.7, -3.0, 0, 1.0], [-12.2, 8.2, 1, 0.95], [11.9, 10.5, 0, 1.05], [20.7, 8.5, 2, 0.94],
      [-21.5, 14.7, 0, 1.1], [-16.3, 18.0, 1, 0.85], [-9.7, 14.3, 2, 0.86], [1.8, 15.7, 0, 1.0],
      [8.6, 17.0, 1, 0.91], [17.2, 18.2, 0, 0.92], [24.7, 15.1, 2, 1.08],
    ];
    placements.forEach(([x, z, type, size]) => buildTree(x, z, type, size));
    // A few conical evergreens close the horizon behind the cottages.
    for (const [x, z, h] of [[-25, -19, 5.4], [5.4, -20, 5.8], [10.4, -18.7, 4.6], [21.8, -20, 5.8], [26, 9, 5.4], [-26, 10, 4.7]]) {
      cylinder(x, h * 0.48, z, 0, 1.25, h, materials.leaf1, 7);
      cylinder(x, h * 0.72, z, 0, 0.92, h * 0.62, materials.leaf2, 7);
    }
  }

  function buildBench(x, z, rotation = 0) {
    const bench = new THREE.Group();
    bench.position.set(x, 0.18, z);
    bench.rotation.y = rotation;
    group.add(bench);
    for (let i = 0; i < 4; i++) box(0, 0.3 + i * 0.19, -0.43, 1.8, 0.12, 0.12, i < 2 ? materials.wood : materials.darkWood, bench);
    for (const sx of [-0.68, 0.68]) {
      box(sx, 0.18, 0, 0.13, 0.55, 0.78, materials.darkWood, bench);
      box(sx, 0.9, -0.4, 0.13, 1.0, 0.15, materials.darkWood, bench);
      box(sx, 0.5, -0.42, 0.12, 0.5, 0.12, materials.darkWood, bench);
    }
  }
  function buildLamp(x, z) {
    const lamp = new THREE.Group();
    lamp.position.set(x, 0, z);
    group.add(lamp);
    cylinder(0, 0.22, 0, 0.3, 0.39, 0.4, materials.trim, 10, lamp);
    cylinder(0, 1.47, 0, 0.095, 0.13, 2.3, materials.metal, 9, lamp);
    cylinder(0, 2.55, 0, 0.12, 0.12, 0.18, materials.trim, 10, lamp);
    const arm = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.075, 7, 14, Math.PI), materials.metal);
    arm.position.set(0, 2.75, 0);
    arm.rotation.z = Math.PI;
    lamp.add(arm);
    const glow = new THREE.MeshStandardMaterial({ color: '#ffe4a1', emissive: '#ffbd55', emissiveIntensity: 1.1, roughness: 0.35 });
    sphere(-0.37, 2.46, 0, 0.18, 0.22, 0.18, glow, lamp, 1);
  }
  function buildBenchesAndLamps() {
    buildBench(-6.1, 1.5, Math.PI / 2);
    buildBench(6.0, 3.7, -Math.PI / 2);
    buildBench(0.0, 10.3, Math.PI);
    buildBench(-13.7, 3.1, 0.1);
    buildBench(14.7, 2.9, -0.12);
    buildLamp(-8.1, -1.1);
    buildLamp(8.1, -1.4);
    buildLamp(-15.1, 1.2);
    buildLamp(15.2, 0.9);
  }

  function buildPlanters() {
    for (const [x, z] of [[-5.3, 5.2], [5.3, 5.5], [-10.1, -0.3], [10.4, -0.4], [-3.6, -3.6], [3.6, -3.7]]) {
      cylinder(x, 0.32, z, 0.55, 0.69, 0.55, mat(THREE, '#b57354'), 9);
      cylinder(x, 0.6, z, 0.48, 0.48, 0.06, mat(THREE, '#554b3c'), 10);
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        cylinder(x + Math.cos(a) * 0.22, 0.93, z + Math.sin(a) * 0.22, 0.025, 0.035, 0.72, materials.leaf2, 5).rotation.z = Math.cos(a) * 0.22;
        sphere(x + Math.cos(a) * 0.37, 1.18 + (i % 2) * 0.1, z + Math.sin(a) * 0.37, 0.17, 0.13, 0.14, [materials.petal, materials.pink, materials.flower][i % 3], group, 1);
        sphere(x + Math.cos(a) * 0.37, 1.26 + (i % 2) * 0.1, z + Math.sin(a) * 0.37, 0.06, 0.06, 0.06, mat(THREE, '#edc86f'), group, 1);
      }
    }
  }

  function buildFence() {
    const fenceMat = materials.wood;
    for (const [x, z, len] of [[-14, -6.0, 6.5], [13.3, -5.9, 7.5], [22.6, -4.9, 7.1]]) {
      for (let i = 0; i <= len; i += 1.35) {
        box(x + i - len / 2, 0.65, z, 0.13, 1.3, 0.13, materials.darkWood);
        const cap = sphere(x + i - len / 2, 1.34, z, 0.12, 0.12, 0.12, materials.wood, group, 1);
      }
      box(x, 0.52, z, len, 0.13, 0.13, fenceMat);
      box(x, 1.0, z, len, 0.13, 0.13, fenceMat);
    }
  }

  function buildWagon() {
    const wagon = new THREE.Group();
    wagon.position.set(20, 0, 5.3);
    wagon.rotation.y = -0.35;
    group.add(wagon);
    const red = mat(THREE, '#c54d3d');
    box(0, 0.68, 0, 2.5, 0.98, 1.6, red, wagon);
    box(0, 1.2, 0.05, 2.2, 0.12, 1.5, mat(THREE, '#e26c4a'), wagon);
    box(-0.7, 1.35, 0.04, 0.58, 0.12, 0.68, mat(THREE, '#e1b750'), wagon);
    box(0.38, 1.35, 0.04, 0.6, 0.12, 0.68, mat(THREE, '#e1b750'), wagon);
    for (const x of [-0.85, 0.85]) {
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.43, 0.13, 8, 16), mat(THREE, '#493c38'));
      wheel.position.set(x, 0.46, 0.85);
      wagon.add(wheel);
      const hub = cylinder(x, 0.46, 0.88, 0.16, 0.16, 0.22, mat(THREE, '#af744a'), 10, wagon);
      hub.rotation.x = Math.PI / 2;
    }
    box(0.15, 0.32, -1.2, 0.22, 0.12, 1.9, materials.wood, wagon);
    cylinder(0.1, 1.55, 0.44, 0.23, 0.2, 0.48, mat(THREE, '#eac66b'), 8, wagon);
  }

  return group;
}
