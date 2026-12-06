
/*
=========================================================
 BOY & ANNISA - FISHING SURVIVAL
 PROCEDURAL ISLAND TERRAIN
 Engine: Three.js
 Version: 1.0
=========================================================

FEATURES:
- Large procedural island
- Wide central city area
- Natural hills and terrain
- Forest environment
- Beaches and ocean
- 100 building slots
- PC and mobile optimization

=========================================================
*/

// THREE.JS IMPORT
import * as THREE from "three";

// ======================================================
// 1. TERRAIN CONFIGURATION
// ======================================================

const TERRAIN_CONFIG = {

    // Ukuran dunia
    worldSize: 2400,

    // Detail terrain
    segments: 240,

    // Radius pulau
    islandRadius: 1000,

    // Ukuran area kota
    cityRadius: 0.55,

    // Jumlah objek lingkungan
    treeCount: 180,
    rockCount: 75,
    grassCount: 350,

    // Sistem pembangunan
    buildGrid: 10,
    buildSpacing: 75,

    // Random seed
    seed: 12345,

    // Ketinggian laut
    waterLevel: -2.7,

    // Kualitas terrain
    terrainResolution: 240
};


// ======================================================
// 2. RANDOM GENERATOR
// ======================================================

function createRandom(seed) {

    let value = seed >>> 0;

    return function () {

        value = (
            value * 1664525 + 1013904223
        ) >>> 0;

        return value / 4294967296;

    };

}


// ======================================================
// 3. MATH UTILITIES
// ======================================================

function clamp(value, min, max) {

    return Math.max(
        min,
        Math.min(max, value)
    );

}


function lerp(a, b, t) {

    return a + (b - a) * t;

}


function smoothStep(a, b, value) {

    const t = clamp(
        (value - a) / (b - a),
        0,
        1
    );

    return t * t * (3 - 2 * t);

}


// ======================================================
// 4. TERRAIN NOISE
// ======================================================

function terrainNoise(x, z) {

    const n1 =
        Math.sin(x * 0.012 + z * 0.006) * 0.45;

    const n2 =
        Math.cos(z * 0.018 - x * 0.009) * 0.30;

    const n3 =
        Math.sin((x + z) * 0.025) * 0.15;

    const n4 =
        Math.cos((x - z) * 0.035) * 0.10;

    return n1 + n2 + n3 + n4;

}


// ======================================================
// 5. NATURAL ISLAND SHAPE
// ======================================================

function getIslandBoundary(angle, radius) {

    const variation1 =
        Math.sin(angle * 3 + 0.5) * 0.055;

    const variation2 =
        Math.cos(angle * 5) * 0.035;

    const variation3 =
        Math.sin(angle * 7 + 1.2) * 0.025;

    return radius * (
        1 +
        variation1 +
        variation2 +
        variation3
    );

}


// ======================================================
// 6. TERRAIN COLOR PALETTE
// ======================================================

const TERRAIN_COLORS = {

    grass: new THREE.Color("#78a94b"),

    grassDark: new THREE.Color("#648d3d"),

    grassLight: new THREE.Color("#91b85b"),

    hill: new THREE.Color("#557b39"),

    sand: new THREE.Color("#ddc58b"),

    sandDark: new THREE.Color("#bda16c"),

    rock: new THREE.Color("#77715e"),

    underwater: new THREE.Color("#405f49"),

    water: new THREE.Color("#258da9")

};


// ======================================================
// BLOCK 1 COMPLETE
// Lanjutkan dengan BLOCK 2 tepat di bawah kode ini.
// ======================================================

// ======================================================
// BOY & ANNISA - TERRAIN GENERATOR
// BLOCK 2
// ======================================================


// ======================================================
// 7. TERRAIN HEIGHT GENERATOR
// ======================================================

function getTerrainHeight(x, z, config = TERRAIN_CONFIG) {

    const distance = Math.sqrt(x * x + z * z);

    const angle = Math.atan2(z, x);

    const boundary = getIslandBoundary(
        angle,
        config.islandRadius
    );

    const normalizedDistance = distance / boundary;

    const noise = terrainNoise(x, z);

    // Area di luar pulau
    if (normalizedDistance >= 1.04) {

        return -12;

    }

    // ==============================================
    // CITY AREA
    // ==============================================

    if (normalizedDistance <= config.cityRadius) {

        const gentleVariation = noise * 0.25;

        return 1.5 + gentleVariation;

    }

    // ==============================================
    // CITY BORDER
    // ==============================================

    if (normalizedDistance < 0.66) {

        const variation =
            Math.sin(x * 0.008) * 2 +
            Math.cos(z * 0.009) * 2 +
            noise * 2;

        return 1.5 + variation;

    }

    // ==============================================
    // FOREST AND HILLS
    // ==============================================

    if (normalizedDistance < 0.82) {

        const hillBlend = smoothStep(
            0.66,
            0.82,
            normalizedDistance
        );

        const hills =
            Math.sin(x * 0.008) * 8 +
            Math.cos(z * 0.009) * 7 +
            noise * 10;

        const hillHeight = 7 + hills;

        return lerp(
            3,
            hillHeight,
            hillBlend
        );

    }

    // ==============================================
    // OUTER HILLS
    // ==============================================

    if (normalizedDistance < 0.94) {

        const slopeBlend = smoothStep(
            0.82,
            0.94,
            normalizedDistance
        );

        const height =
            20 + noise * 5;

        return lerp(
            height,
            7,
            slopeBlend
        );

    }

    // ==============================================
    // BEACH
    // ==============================================

    const beachBlend = smoothStep(
        0.94,
        1.04,
        normalizedDistance
    );

    return lerp(
        7,
        -2.5,
        beachBlend
    );

}


// ======================================================
// 8. TERRAIN COLOR GENERATOR
// ======================================================

function getTerrainColor(x, z, height, config = TERRAIN_CONFIG) {

    const distance = Math.sqrt(x * x + z * z);

    const angle = Math.atan2(z, x);

    const boundary = getIslandBoundary(
        angle,
        config.islandRadius
    );

    const d = distance / boundary;

    const color = new THREE.Color();

    // Area kota
    if (d < config.cityRadius) {

        color.copy(TERRAIN_COLORS.grass);

        return color;

    }

    // Transisi kota dan hutan
    if (d < 0.66) {

        color.copy(TERRAIN_COLORS.grass);

        const variation = clamp(
            terrainNoise(x, z) * 0.08,
            -0.08,
            0.08
        );

        color.multiplyScalar(1 + variation);

        return color;

    }

    // Area hutan
    if (d < 0.82) {

        const t = smoothStep(
            0.66,
            0.82,
            d
        );

        color.copy(TERRAIN_COLORS.grass).lerp(
            TERRAIN_COLORS.hill,
            t
        );

        return color;

    }

    // Perbukitan luar
    if (d < 0.94) {

        color.copy(TERRAIN_COLORS.hill);

        return color;

    }

    // Pantai
    if (d < 1.04) {

        color.copy(TERRAIN_COLORS.sand);

        return color;

    }

    color.copy(TERRAIN_COLORS.underwater);

    return color;

}


// ======================================================
// 9. CREATE TERRAIN GEOMETRY
// ======================================================

function createTerrainGeometry(config = TERRAIN_CONFIG) {

    const size = config.worldSize;

    const segments = config.segments;

    const halfSize = size / 2;

    const verticesPerSide = segments + 1;

    const vertexCount =
        verticesPerSide * verticesPerSide;

    const positions = new Float32Array(
        vertexCount * 3
    );

    const colors = new Float32Array(
        vertexCount * 3
    );

    const indices = [];

    const color = new THREE.Color();

    // ==============================================
    // GENERATE VERTICES
    // ==============================================

    for (let z = 0; z <= segments; z++) {

        for (let x = 0; x <= segments; x++) {

            const worldX =
                -halfSize + (x / segments) * size;

            const worldZ =
                -halfSize + (z / segments) * size;

            const index =
                z * verticesPerSide + x;

            const height = getTerrainHeight(
                worldX,
                worldZ,
                config
            );

            positions[index * 3] = worldX;

            positions[index * 3 + 1] = height;

            positions[index * 3 + 2] = worldZ;

            // Terrain colors
            color.copy(
                getTerrainColor(
                    worldX,
                    worldZ,
                    height,
                    config
                )
            );

            colors[index * 3] = color.r;

            colors[index * 3 + 1] = color.g;

            colors[index * 3 + 2] = color.b;

        }

    }

    // ==============================================
    // GENERATE TRIANGLES
    // ==============================================

    for (let z = 0; z < segments; z++) {

        for (let x = 0; x < segments; x++) {

            const a =
                z * verticesPerSide + x;

            const b = a + 1;

            const c =
                (z + 1) * verticesPerSide + x;

            const d = c + 1;

            indices.push(a, c, b);

            indices.push(b, c, d);

        }

    }

    // ==============================================
    // BUILD BUFFER GEOMETRY
    // ==============================================

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(positions, 3)
    );

    geometry.setAttribute(
        "color",
        new THREE.BufferAttribute(colors, 3)
    );

    geometry.setIndex(indices);

    geometry.computeVertexNormals();

    geometry.computeBoundingSphere();

    return geometry;

}


// ======================================================
// 10. CREATE TERRAIN MATERIAL
// ======================================================

function createTerrainMaterial() {

    return new THREE.MeshStandardMaterial({

        vertexColors: true,

        roughness: 0.95,

        metalness: 0,

        flatShading: false

    });

}


// ======================================================
// 11. CREATE ISLAND TERRAIN
// ======================================================

function createIslandMesh(config = TERRAIN_CONFIG) {

    const geometry = createTerrainGeometry(config);

    const material = createTerrainMaterial();

    const terrain = new THREE.Mesh(
        geometry,
        material
    );

    terrain.name = "BoyAnnisa_MainIsland";

    terrain.receiveShadow = true;

    terrain.castShadow = false;

    terrain.frustumCulled = true;

    return terrain;

}


// ======================================================
// BLOCK 2 COMPLETE
// Lanjutkan dengan BLOCK 3.
// ======================================================

// ============================================
// BLOCK 3 - OCEAN, WAVES & COAST DETAILS
// ============================================

// Membuat laut luas yang mengelilingi pulau
function createOcean(config = TERRAIN_CONFIG) {
  const oceanSize = config.worldSize * 3;

  const geometry = new THREE.PlaneGeometry(
    oceanSize,
    oceanSize,
    1,
    1
  );

  const material = new THREE.MeshStandardMaterial({
    color: TERRAIN_COLORS.water,
    roughness: 0.32,
    metalness: 0.08,
    transparent: false
  });

  const ocean = new THREE.Mesh(geometry, material);

  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = config.waterLevel;
  ocean.receiveShadow = true;
  ocean.name = "BoyAnnisa_Ocean";

  return ocean;
}


// Membuat lapisan warna air dangkal dekat pantai
function createShallowWater(config = TERRAIN_CONFIG) {
  const geometry = new THREE.CircleGeometry(
    config.islandRadius * 1.12,
    160
  );

  const material = new THREE.MeshStandardMaterial({
    color: 0x55b7b7,
    roughness: 0.42,
    metalness: 0.02,
    transparent: true,
    opacity: 0.32,
    depthWrite: false
  });

  const shallowWater = new THREE.Mesh(geometry, material);

  shallowWater.rotation.x = -Math.PI / 2;
  shallowWater.position.y = config.waterLevel + 0.035;
  shallowWater.name = "BoyAnnisa_ShallowWater";

  return shallowWater;
}


// Membuat garis busa pantai mengelilingi pulau
function createCoastFoam(config = TERRAIN_CONFIG) {
  const points = [];
  const segments = 240;
  const radius = config.islandRadius;

  for (let i = 0; i <= segments; i++) {
    const angle = (i / segments) * Math.PI * 2;

    const boundaryRadius =
      radius *
      (
        1 +
        Math.sin(angle * 3 + 0.5) * 0.055 +
        Math.cos(angle * 5) * 0.035 +
        Math.sin(angle * 7 + 1.2) * 0.025
      );

    const x = Math.cos(angle) * boundaryRadius;
    const z = Math.sin(angle) * boundaryRadius;

    points.push(
      new THREE.Vector3(
        x,
        config.waterLevel + 0.09,
        z
      )
    );
  }

  const curve = new THREE.CatmullRomCurve3(
    points,
    true,
    "centripetal"
  );

  const geometry = new THREE.TubeGeometry(
    curve,
    segments,
    1.8,
    5,
    true
  );

  const material = new THREE.MeshStandardMaterial({
    color: 0xd9f4e9,
    roughness: 0.8,
    transparent: true,
    opacity: 0.65
  });

  const foam = new THREE.Mesh(geometry, material);

  foam.name = "BoyAnnisa_CoastFoam";

  return foam;
}


// Animasi sederhana untuk air
function animateOcean(ocean, elapsedTime, config = TERRAIN_CONFIG) {
  if (!ocean) return;

  ocean.position.y =
    config.waterLevel +
    Math.sin(elapsedTime * 0.7) * 0.025;
}


// Membuat seluruh elemen laut
function createOceanEnvironment(config = TERRAIN_CONFIG) {
  const group = new THREE.Group();

  const ocean = createOcean(config);
  const shallowWater = createShallowWater(config);
  const foam = createCoastFoam(config);

  group.add(ocean);
  group.add(shallowWater);
  group.add(foam);

  group.name = "BoyAnnisa_OceanEnvironment";

  return {
    group,
    ocean,
    shallowWater,
    foam
  };
}

// BLOCK 3 COMPLETE

// ============================================
// BLOCK 4 - FOREST, TREES, BUSHES & ROCKS
// ============================================


// Membuat pohon dengan beberapa lapisan daun
function createTreeGeometry() {
  const trunkGeometry = new THREE.CylinderGeometry(
    2.2, 3.2, 15, 7
  );

  const leavesGeometry = new THREE.ConeGeometry(
    10, 24, 8
  );

  const trunkMaterial = new THREE.MeshStandardMaterial({
    color: 0x76502f,
    roughness: 1
  });

  const leavesMaterial = new THREE.MeshStandardMaterial({
    color: 0x356b32,
    roughness: 1
  });

  const trunk = new THREE.Mesh(
    trunkGeometry,
    trunkMaterial
  );

  trunk.position.y = 7.5;

  const leaves1 = new THREE.Mesh(
    leavesGeometry,
    leavesMaterial
  );

  leaves1.position.y = 23;

  const leaves2 = new THREE.Mesh(
    leavesGeometry,
    leavesMaterial
  );

  leaves2.scale.set(0.75, 0.8, 0.75);
  leaves2.position.y = 32;

  const tree = new THREE.Group();

  tree.add(trunk);
  tree.add(leaves1);
  tree.add(leaves2);

  tree.name = "BoyAnnisa_Tree";

  return tree;
}


// Membuat semak
function createBushGeometry() {
  const geometry = new THREE.IcosahedronGeometry(
    5,
    1
  );

  const material = new THREE.MeshStandardMaterial({
    color: 0x477b38,
    roughness: 1
  });

  const bush = new THREE.Mesh(
    geometry,
    material
  );

  bush.name = "BoyAnnisa_Bush";

  return bush;
}


// Membuat bebatuan
function createRockGeometry() {
  const geometry = new THREE.DodecahedronGeometry(
    5,
    0
  );

  const material = new THREE.MeshStandardMaterial({
    color: 0x777467,
    roughness: 1
  });

  const rock = new THREE.Mesh(
    geometry,
    material
  );

  rock.name = "BoyAnnisa_Rock";

  return rock;
}


// Posisi acak di area luar kota
function getForestPosition(random, config) {
  const angle = random() * Math.PI * 2;

  // Hutan dimulai setelah area kota
  const minRadius = config.islandRadius * 0.62;
  const maxRadius = config.islandRadius * 0.87;

  const radius =
    minRadius + random() * (maxRadius - minRadius);

  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;

  return { x, z };
}


// Membuat seluruh hutan dan bebatuan
function createForestEnvironment(config = TERRAIN_CONFIG) {
  const group = new THREE.Group();
  const random = createRandom(config.seed + 100);

  const treeTemplate = createTreeGeometry();
  const bushTemplate = createBushGeometry();
  const rockTemplate = createRockGeometry();

  // Pepohonan
  for (let i = 0; i < config.treeCount; i++) {
    const position = getForestPosition(random, config);

    const height = getTerrainHeight(
      position.x,
      position.z,
      config
    );

    // Hindari menaruh pohon di bawah permukaan laut
    if (height <= config.waterLevel + 1) continue;

    const tree = treeTemplate.clone(true);

    const scale = 0.65 + random() * 1.0;

    tree.position.set(
      position.x,
      height,
      position.z
    );

    tree.scale.setScalar(scale);
    tree.rotation.y = random() * Math.PI * 2;

    tree.traverse((object) => {
      if (object.isMesh) {
        object.castShadow = true;
        object.receiveShadow = true;
      }
    });

    group.add(tree);
  }

  // Semak-semak
  for (let i = 0; i < config.grassCount; i++) {
    const position = getForestPosition(random, config);

    const height = getTerrainHeight(
      position.x,
      position.z,
      config
    );

    if (height <= config.waterLevel + 1) continue;

    const bush = bushTemplate.clone();

    bush.position.set(
      position.x,
      height + 2,
      position.z
    );

    const scale = 0.4 + random() * 0.8;

    bush.scale.setScalar(scale);
    bush.rotation.y = random() * Math.PI * 2;

    bush.castShadow = true;
    bush.receiveShadow = true;

    group.add(bush);
  }

  // Bebatuan
  for (let i = 0; i < config.rockCount; i++) {
    const position = getForestPosition(random, config);

    const height = getTerrainHeight(
      position.x,
      position.z,
      config
    );

    if (height <= config.waterLevel + 1) continue;

    const rock = rockTemplate.clone();

    rock.position.set(
      position.x,
      height + 2,
      position.z
    );

    rock.rotation.set(
      random() * 0.5,
      random() * Math.PI * 2,
      random() * 0.5
    );

    const scale = 0.5 + random() * 1.2;

    rock.scale.setScalar(scale);
    rock.castShadow = true;
    rock.receiveShadow = true;

    group.add(rock);
  }

  group.name = "BoyAnnisa_ForestEnvironment";

  return group;
}

// BLOCK 4 COMPLETE

// ============================================
// BLOCK 5 - ISLAND ASSEMBLY & MAIN EXPORT
// ============================================


// Membuat area pembangunan kota
function createCityBuildSlots(config = TERRAIN_CONFIG) {
  const group = new THREE.Group();
  const slots = [];

  const gridSize = config.buildGrid;
  const spacing = config.buildSpacing;

  const start = -((gridSize - 1) * spacing) / 2;

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      const x = start + col * spacing;
      const z = start + row * spacing;

      const height = getTerrainHeight(x, z, config);

      if (height <= config.waterLevel) continue;

      const slot = {
        id: `building_${row}_${col}`,
        x,
        y: height,
        z,
        occupied: false
      };

      slots.push(slot);
    }
  }

  group.name = "BoyAnnisa_CityBuildSlots";

  return {
    group,
    slots
  };
}


// Menambahkan grid pembangunan yang bisa ditampilkan
function createBuildGridVisual(slots) {
  const group = new THREE.Group();

  const material = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.25
  });

  for (const slot of slots) {
    const size = 10;

    const points = [
      new THREE.Vector3(slot.x - size / 2, slot.y + 0.15, slot.z - size / 2),
      new THREE.Vector3(slot.x + size / 2, slot.y + 0.15, slot.z - size / 2),
      new THREE.Vector3(slot.x + size / 2, slot.y + 0.15, slot.z + size / 2),
      new THREE.Vector3(slot.x - size / 2, slot.y + 0.15, slot.z + size / 2),
      new THREE.Vector3(slot.x - size / 2, slot.y + 0.15, slot.z - size / 2)
    ];

    const geometry = new THREE.BufferGeometry().setFromPoints(points);
    const line = new THREE.Line(geometry, material);

    group.add(line);
  }

  group.name = "BoyAnnisa_BuildGridVisual";

  return group;
}


// Fungsi utama untuk membuat pulau
function createBoyAnnisaIsland(scene, options = {}) {
  if (!scene || !scene.isScene) {
    throw new Error(
      "createBoyAnnisaIsland membutuhkan THREE.Scene yang valid."
    );
  }

  const config = {
    ...TERRAIN_CONFIG,
    ...options.config
  };

  const islandGroup = new THREE.Group();
  islandGroup.name = "BoyAnnisa_World";

  // 1. Terrain utama
  const terrain = createIslandMesh(config);
  islandGroup.add(terrain);

  // 2. Laut dan pantai
  const oceanEnvironment = createOceanEnvironment(config);
  islandGroup.add(oceanEnvironment.group);

  // 3. Hutan, semak dan batu
  const forest = createForestEnvironment(config);
  islandGroup.add(forest);

  // 4. Titik pembangunan kota
  const buildSystem = createCityBuildSlots(config);

  // Grid hanya ditampilkan jika diminta
  let buildGrid = null;

  if (options.showBuildGrid === true) {
    buildGrid = createBuildGridVisual(buildSystem.slots);
    islandGroup.add(buildGrid);
  }

  // Masukkan seluruh pulau ke scene
  scene.add(islandGroup);

  // Fungsi membersihkan pulau
  function dispose() {
    islandGroup.traverse((object) => {
      if (object.geometry) {
        object.geometry.dispose();
      }

      if (object.material) {
        const materials = Array.isArray(object.material)
          ? object.material
          : [object.material];

        materials.forEach((material) => {
          material.dispose();
        });
      }
    });

    scene.remove(islandGroup);
  }

  return {
    group: islandGroup,
    terrain,
    ocean: oceanEnvironment.ocean,
    shallowWater: oceanEnvironment.shallowWater,
    coastFoam: oceanEnvironment.foam,
    forest,
    buildSlots: buildSystem.slots,
    buildGrid,
    getTerrainHeight: (x, z) =>
      getTerrainHeight(x, z, config),
    dispose
  };
}


// Export agar bisa dipanggil dari main.js
export {
  TERRAIN_CONFIG,
  getTerrainHeight,
  getTerrainColor,
  createTerrainGeometry,
  createTerrainMaterial,
  createIslandMesh,
  createOcean,
  createOceanEnvironment,
  createForestEnvironment,
  createCityBuildSlots,
  createBoyAnnisaIsland
};

// BLOCK 5 COMPLETE
