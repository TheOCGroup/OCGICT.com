import * as THREE from "@/vendor/three.module.min.js";
import type { AssemblyId } from "./choreography";
import type { ResidenceMaterialLibrary } from "./pbrMaterials";

export interface BuiltWichitaResidence {
  root: any;
  assemblies: Record<AssemblyId, any>;
  heroLimestonePanel: any;
  heroPanelHomePos: any;
  heroPanelHomeQuat: any;
  bangPoints: any;
  bangUniforms: {
    uProgress: { value: number };
    uTime: { value: number };
    uOrigin: { value: any };
    uPixelRatio: { value: number };
  };
  interiorLights: any[];
  skyDome: any;
  dispose: () => void;
}

const geometryLibraries = new WeakMap<object, Map<string, any>>();

function geometryFor(parent: any, key: string, create: () => any) {
  let root = parent;
  while (root.parent) root = root.parent;
  const library = geometryLibraries.get(root)!;
  if (!library.has(key)) library.set(key, create());
  return library.get(key);
}

function batchAssembly(assembly: any) {
  const groups = new Map<string, any[]>();
  assembly.updateMatrixWorld(true);
  assembly.traverse((mesh: any) => {
    // Transparent panes need per-object sorting as the camera orbits.
    if (!mesh.isMesh || mesh.material.transparent) return;
    const key = [mesh.geometry.id, mesh.material.id, mesh.castShadow, mesh.receiveShadow].join(":");
    const group = groups.get(key) ?? [];
    group.push(mesh);
    groups.set(key, group);
  });
  const inverse = new THREE.Matrix4().copy(assembly.matrixWorld).invert();
  const matrix = new THREE.Matrix4();
  for (const meshes of Array.from(groups.values())) {
    if (meshes.length < 2) continue;
    const [first] = meshes;
    const batch = new THREE.InstancedMesh(first.geometry, first.material, meshes.length);
    batch.castShadow = first.castShadow;
    batch.receiveShadow = first.receiveShadow;
    meshes.forEach((mesh, index) => {
      batch.setMatrixAt(index, matrix.multiplyMatrices(inverse, mesh.matrixWorld));
      mesh.removeFromParent();
    });
    batch.instanceMatrix.needsUpdate = true;
    batch.computeBoundingSphere();
    assembly.add(batch);
  }
}

function addBox(
  parent: any,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  mat: any,
  castShadow = true,
  receiveShadow = true
) {
  const mesh = new THREE.Mesh(geometryFor(parent, 'box', () => new THREE.BoxGeometry(1, 1, 1)), mat);
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

function addCyl(
  parent: any,
  rt: number,
  rb: number,
  h: number,
  x: number,
  y: number,
  z: number,
  mat: any,
  seg = 12,
  rotX = 0,
  rotZ = 0
) {
  const taper = Number((rt / rb).toFixed(6));
  const key = 'cylinder-' + seg + '-' + taper;
  const mesh = new THREE.Mesh(geometryFor(parent, key, () => new THREE.CylinderGeometry(taper, 1, 1, seg)), mat);
  mesh.scale.set(rb, h, rb);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rotX, 0, rotZ);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function buildOrganicTree(parent: any, x: number, z: number, scale: number, mats: ResidenceMaterialLibrary, warmTint: boolean, isMobile: boolean) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  parent.add(g);
  // Tapered trunk + primary branches
  addCyl(g, 0.14 * scale, 0.24 * scale, 2.5 * scale, 0, 1.25 * scale, 0, mats.bark, 8);
  addCyl(g, 0.06 * scale, 0.11 * scale, 1.3 * scale, 0.35 * scale, 2.3 * scale, 0.1 * scale, mats.bark, 6, 0, -0.52);
  addCyl(g, 0.06 * scale, 0.11 * scale, 1.2 * scale, -0.32 * scale, 2.2 * scale, -0.15 * scale, mats.bark, 6, 0.2, 0.48);

  // Layered multi-canopy Midwest oak/maple foliage clusters (organic, non-cone)
  const leafMat = warmTint ? mats.foliageWarm : mats.foliageDark;
  const puffs: [number, number, number, number][] = [
    [0, 3.3, 0, 1.55],
    [0.95, 2.85, 0.45, 1.15],
    [-0.9, 2.9, 0.3, 1.2],
    [0.2, 2.95, -0.95, 1.15],
    [-0.45, 3.65, -0.35, 1.05],
    [0.55, 3.55, 0.35, 0.95],
  ];
  for (const [px, py, pz, r] of puffs) {
    const detail = isMobile ? 1 : 2;
    const geo = geometryFor(g, 'foliage-' + detail, () => new THREE.IcosahedronGeometry(1, detail));
    const m = new THREE.Mesh(geo, leafMat);
    m.position.set(px * scale, py * scale, pz * scale);
    m.scale.set(1.15, 0.78, 1.08).multiplyScalar(r * scale);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  }
}

function hipRoof(width: number, depth: number, rise: number) {
  const x = width / 2;
  const z = depth / 2;
  const ridge = Math.max(0.1, x - z);
  const frontLeft = [-x, 0, z];
  const frontRight = [x, 0, z];
  const backLeft = [-x, 0, -z];
  const backRight = [x, 0, -z];
  const ridgeLeft = [-ridge, rise, 0];
  const ridgeRight = [ridge, rise, 0];
  const positions = [
    frontLeft, frontRight, ridgeRight, frontLeft, ridgeRight, ridgeLeft,
    backRight, backLeft, ridgeLeft, backRight, ridgeLeft, ridgeRight,
    backLeft, frontLeft, ridgeLeft, frontRight, backRight, ridgeRight,
  ].flat();
  const uvs = [
    0, 0, 1, 0, .84, 1, 0, 0, .84, 1, .16, 1,
    0, 0, 1, 0, .84, 1, 0, 0, .84, 1, .16, 1,
    0, 0, 1, 0, .5, 1, 0, 0, 1, 0, .5, 1,
  ];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(uvs), 2));
  geometry.computeVertexNormals();
  return geometry;
}

function addSteelHeader(parent: any, span: number, depth: number, x: number, y: number, z: number, material: any) {
  const flange = 0.05;
  addBox(parent, span, depth - flange * 2, 0.065, x, y, z, material);
  for (const sign of [-1, 1]) {
    addBox(parent, span, flange, 0.22, x, y + sign * (depth - flange) / 2, z, material);
  }
}

function createSkyDome() {
  const geo = new THREE.SphereGeometry(160, 32, 24);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color("#0c1829") },
      uMidColor: { value: new THREE.Color("#293d5c") },
      uHorizonColor: { value: new THREE.Color("#efac79") },
      uSunDir: { value: new THREE.Vector3(-0.68, 0.22, 0.7).normalize() },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(wp.xyz);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      varying vec3 vWorldDir;
      void main() {
        float h = clamp(vWorldDir.y, -0.15, 1.0);
        vec3 col = mix(uHorizonColor, uMidColor, smoothstep(-0.10, 0.30, h));
        col = mix(col, uTopColor, smoothstep(0.18, 0.72, h));
        float sunDot = max(dot(normalize(vWorldDir), uSunDir), 0.0);
        col += vec3(1.0, 0.76, 0.45) * pow(sunDot, 14.0) * 0.55;
        col += vec3(1.0, 0.92, 0.78) * pow(sunDot, 160.0) * 0.85;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  return new THREE.Mesh(geo, mat);
}

function createBangParticleSystem(isMobile: boolean, pixelRatio: number) {
  const count = isMobile ? 1200 : 2400;
  const positions = new Float32Array(count * 3);
  const dirs = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);

  const palette = [
    new THREE.Color("#d9ccb8"), // Kansas limestone dust
    new THREE.Color("#b8a890"), // Split-face mineral
    new THREE.Color("#f5b76b"), // Golden-hour amber
    new THREE.Color("#60a5fa"), // OCG architectural blue vector
    new THREE.Color("#ffffff"), // Specular spark
  ];

  let s = 20261127;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    // Seeded on the limestone panel surface plane (2.4 x 3.6m)
    positions[i * 3] = (rand() - 0.5) * 2.8;
    positions[i * 3 + 1] = (rand() - 0.5) * 3.6;
    positions[i * 3 + 2] = (rand() - 0.5) * 0.35;

    // Controlled radial expansion + forward wave
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(2 * rand() - 1);
    const speed = 3.2 + rand() * 14.5;
    dirs[i * 3] = Math.sin(phi) * Math.cos(theta) * speed;
    dirs[i * 3 + 1] = Math.sin(phi) * Math.sin(theta) * speed * 0.85;
    dirs[i * 3 + 2] = (Math.cos(phi) * 0.65 + 0.35) * speed;

    seeds[i * 3] = rand(); // delay / phase
    seeds[i * 3 + 1] = 0.5 + rand() * 2.4; // size
    seeds[i * 3 + 2] = rand() * 6.28; // swirl

    const col = palette[Math.floor(rand() * palette.length)];
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("aDir", new THREE.BufferAttribute(dirs, 3));
  geo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 3));
  geo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));

  const uniforms = {
    uProgress: { value: 0 },
    uTime: { value: 0 },
    uOrigin: { value: new THREE.Vector3(0, 2.5, 10) },
    uPixelRatio: { value: pixelRatio },
  };

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms,
    vertexShader: `
      attribute vec3 aDir;
      attribute vec3 aSeed;
      attribute vec3 aColor;
      uniform float uProgress;
      uniform float uTime;
      uniform vec3 uOrigin;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        float t = clamp((uProgress - aSeed.x * 0.14) / 0.86, 0.0, 1.0);
        // Smooth damped radial expansion (cubic ease-out)
        float ease = 1.0 - pow(1.0 - t, 3.0);
        vec3 swirl = vec3(
          cos(aSeed.z + t * 3.0) * 0.35,
          sin(aSeed.z + t * 2.5) * 0.35,
          0.0
        ) * ease;
        vec3 pos = uOrigin + position + aDir * ease + swirl;
        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        float distScale = 140.0 / max(1.5, -mvPosition.z);
        gl_PointSize = clamp(aSeed.y * distScale * uPixelRatio * (1.0 - t * 0.45), 1.5, 22.0);
        vColor = aColor;
        float fadeIn = smoothstep(0.0, 0.12, uProgress);
        float fadeOut = 1.0 - smoothstep(0.55, 1.0, t);
        vAlpha = fadeIn * fadeOut * 0.92;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        vec2 c = gl_PointCoord - vec2(0.5);
        float r = length(c);
        if (r > 0.5) discard;
        float soft = smoothstep(0.5, 0.05, r);
        gl_FragColor = vec4(vColor, soft * vAlpha);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.visible = false;
  return { points, uniforms };
}

export function buildWichitaResidence(
  mats: ResidenceMaterialLibrary,
  isMobile: boolean,
  pixelRatio: number
): BuiltWichitaResidence {
  const root = new THREE.Group();
  geometryLibraries.set(root, new Map());
  root.name = "TheWichitaResidence";

  const assemblies: Record<AssemblyId, any> = {
    landscaping: new THREE.Group(),
    foundation: new THREE.Group(),
    basement: new THREE.Group(),
    framing: new THREE.Group(),
    mep: new THREE.Group(),
    hvac: new THREE.Group(),
    interiors: new THREE.Group(),
    furnishings: new THREE.Group(),
    glazing: new THREE.Group(),
    cladding: new THREE.Group(),
    roofing: new THREE.Group(),
  };

  (Object.keys(assemblies) as AssemblyId[]).forEach((k) => {
    assemblies[k].name = `assembly_${k}`;
    root.add(assemblies[k]);
  });

  // =========================================================================
  // 1. LANDSCAPING & EXTERIOR LIGHTING (Flint Hills site, pavers, organic trees)
  // =========================================================================
  const site = assemblies.landscaping;
  // Grounded lawn plinth + wide prairie horizon skirt so sky never peeks beneath ground edge
  addBox(site, 54, 0.5, 42, 0, -0.35, 0, mats.grass, false, true);
  addCyl(site, 145, 145, 0.4, 0, -0.78, 0, mats.grass, 40);
  // Architectural paver driveway leading to 3-car garage
  addBox(site, 8.6, 0.12, 13.0, 8.3, -0.04, 10.2, mats.paver, false, true);
  // Limestone front entry terrace & stepping pads
  addBox(site, 6.2, 0.24, 3.6, -1.6, 0.02, 6.6, mats.paver, true, true);
  addBox(site, 2.2, 0.14, 7.0, -1.6, -0.02, 11.4, mats.paver, false, true);
  // Low Kansas limestone landscape retaining walls
  addBox(site, 6.8, 0.72, 0.48, -9.8, 0.26, 6.4, mats.limestone);
  addBox(site, 5.4, 0.65, 0.48, 12.6, 0.22, 6.2, mats.limestone);
  // Rear terrace & reflecting water court
  addBox(site, 11.0, 0.22, 4.4, -2.0, 0.02, -7.2, mats.paver, false, true);
  // Organic multi-canopy Midwest trees
  buildOrganicTree(site, -14.2, 5.8, 1.35, mats, false, isMobile);
  buildOrganicTree(site, -13.0, -6.5, 1.5, mats, true, isMobile);
  buildOrganicTree(site, 16.0, -4.5, 1.25, mats, false, isMobile);
  buildOrganicTree(site, 15.2, 7.6, 1.05, mats, true, isMobile);
  // Ornamental prairie grass & landscape uplights
  for (let i = 0; i < 8; i++) {
    const gx = -11.5 + i * 1.1;
    addBox(site, 0.45, 0.42, 0.45, gx, 0.12, 5.85, mats.foliageWarm, false, true);
  }
  const bollardXs = [-3.0, -0.2, 3.8, 12.4];
  for (const bx of bollardXs) {
    addCyl(site, 0.07, 0.08, 0.65, bx, 0.25, 8.5, mats.blackSteel, 8);
    addBox(site, 0.14, 0.08, 0.14, bx, 0.56, 8.5, mats.warmGlow, false, false);
  }

  // =========================================================================
  // 2. CONCRETE FOUNDATION & FOOTINGS (y = -3.4m to 0.0m)
  // =========================================================================
  const fnd = assemblies.foundation;
  // Reinforced strip footings
  addBox(fnd, 14.0, 0.42, 11.6, -2.0, -3.22, -0.2, mats.concrete);
  // Basement slab-on-grade
  addBox(fnd, 13.0, 0.25, 10.6, -2.0, -2.9, -0.2, mats.concrete);
  // Perimeter poured concrete foundation walls (hollow interior for basement)
  addBox(fnd, 13.2, 2.9, 0.34, -2.0, -1.45, 5.0, mats.concrete);
  addBox(fnd, 13.2, 2.9, 0.34, -2.0, -1.45, -5.4, mats.concrete);
  addBox(fnd, 0.34, 2.9, 10.4, -8.45, -1.45, -0.2, mats.concrete);
  addBox(fnd, 0.34, 2.9, 10.4, 4.45, -1.45, -0.2, mats.concrete);
  // 3-Car Garage slab & frost stem walls
  addBox(fnd, 8.2, 0.35, 8.8, 8.4, -0.18, -0.4, mats.concrete);
  addBox(fnd, 8.4, 1.1, 0.3, 8.4, -0.75, 3.9, mats.concrete);
  addBox(fnd, 8.4, 1.1, 0.3, 8.4, -0.75, -4.7, mats.concrete);

  // =========================================================================
  // 3. FINISHED BASEMENT (y = -2.75m to -0.1m — recreation, wet bar, guest suite #5)
  // =========================================================================
  const bsmt = assemblies.basement;
  // Finished basement hardwood/stone floor
  addBox(bsmt, 12.4, 0.08, 9.8, -2.0, -2.74, -0.2, mats.oakFloor, false, true);
  // Basement interior partition walls (guest suite #5, bath #4.5, media lounge)
  addBox(bsmt, 0.16, 2.55, 5.4, -3.6, -1.45, -2.2, mats.drywall);
  addBox(bsmt, 4.6, 2.55, 0.16, -6.0, -1.45, 0.5, mats.drywall);
  addBox(bsmt, 0.16, 2.55, 4.4, 1.4, -1.45, -2.8, mats.drywall);
  // Basement wet bar with walnut cabinetry & marble counter
  addBox(bsmt, 3.2, 0.95, 0.72, 2.2, -2.22, 1.6, mats.walnut);
  addBox(bsmt, 3.32, 0.08, 0.86, 2.2, -1.72, 1.6, mats.marble);
  // Basement media lounge sectional & rug
  addBox(bsmt, 3.6, 0.52, 1.05, -1.2, -2.44, 2.6, mats.upholstery);
  addBox(bsmt, 1.05, 0.52, 2.1, -2.5, -2.44, 1.4, mats.upholstery);
  addBox(bsmt, 1.4, 0.32, 0.8, -0.9, -2.54, 1.2, mats.walnut);
  // Guest suite #5 platform bed
  addBox(bsmt, 2.0, 0.48, 2.15, -6.2, -2.46, -2.6, mats.upholstery);
  addBox(bsmt, 2.1, 1.05, 0.14, -6.2, -2.18, -3.7, mats.walnut);
  // Basement warm cove strip
  addBox(bsmt, 8.0, 0.08, 0.18, -1.8, -0.35, 3.8, mats.warmGlow, false, false);

  // =========================================================================
  // 4. STRUCTURAL FRAMING (Hybrid steel I-beams + timber studs & floor trusses)
  // =========================================================================
  const frm = assemblies.framing;
  // Main floor structural rim joists & engineered floor trusses (y = 0.0m)
  for (let z = -4.8; z <= 4.8; z += 1.6) {
    addBox(frm, 12.6, 0.24, 0.12, -2.0, 0.05, z, mats.framingWood);
  }
  // Primary steel I-beam spanning double-height great room
  addSteelHeader(frm, 12.8, 0.34, -2.0, 3.52, 0.2, mats.steelBeam);
  addBox(frm, 0.22, 3.55, 0.22, -8.2, 1.78, 0.2, mats.steelBeam);
  addBox(frm, 0.22, 3.55, 0.22, 4.2, 1.78, 0.2, mats.steelBeam);
  // Perimeter wall timber studs (main level)
  for (let x = -8.1; x <= 4.1; x += 1.22) {
    addBox(frm, 0.1, 3.35, 0.14, x, 1.78, -5.05, mats.framingWood);
    if (Math.abs(x + 1.6) > 2.4) {
      addBox(frm, 0.1, 3.35, 0.14, x, 1.78, 4.75, mats.framingWood);
    }
  }
  // Upper prairie pavilion framing (y = 3.6m to 6.5m)
  for (let x = -7.4; x <= 2.4; x += 1.4) {
    addBox(frm, 0.1, 2.85, 0.14, x, 5.05, -4.4, mats.framingWood);
    addBox(frm, 0.1, 2.85, 0.14, x, 5.05, 3.3, mats.framingWood);
  }
  addBox(frm, 10.2, 0.18, 0.18, -2.5, 6.45, -4.4, mats.framingWood);
  addBox(frm, 10.2, 0.18, 0.18, -2.5, 6.45, 3.3, mats.framingWood);
  // Garage steel header over 3 bays
  addSteelHeader(frm, 7.9, 0.32, 8.3, 2.85, 3.55, mats.steelBeam);

  // =========================================================================
  // 5. ELECTRICAL & PLUMBING SYSTEMS (MEP — Copper, PEX, PVC DWV, Conduit)
  // =========================================================================
  const mep = assemblies.mep;
  // Main 400A electrical load panel in garage wall + yellow EMT conduit runs
  addBox(mep, 0.22, 1.15, 0.65, 4.7, 1.65, -2.4, mats.blackSteel);
  addCyl(mep, 0.04, 0.04, 11.4, -1.0, 3.32, -2.4, mats.conduit, 8, 0, Math.PI / 2);
  addCyl(mep, 0.04, 0.04, 7.6, -4.8, 3.32, 1.2, mats.conduit, 8, Math.PI / 2, 0);
  addCyl(mep, 0.04, 0.04, 2.8, -4.8, 4.8, -2.4, mats.conduit, 8);
  // Copper / PEX manifold in basement mechanical bay
  addBox(mep, 0.9, 0.55, 0.18, 2.6, -1.6, -4.4, mats.copper);
  // Hot (red PEX) & Cold (blue PEX) risers serving kitchen + 4.5 baths
  addCyl(mep, 0.045, 0.045, 8.2, 1.8, 1.4, -3.2, mats.pexHot, 8);
  addCyl(mep, 0.045, 0.045, 8.2, 1.6, 1.4, -3.2, mats.pexCold, 8);
  addCyl(mep, 0.045, 0.045, 7.2, -1.8, 0.6, -3.2, mats.pexHot, 8, 0, Math.PI / 2);
  addCyl(mep, 0.045, 0.045, 7.2, -1.8, 0.45, -3.2, mats.pexCold, 8, 0, Math.PI / 2);
  // Primary PVC drain-waste-vent stack rising through roof line
  addCyl(mep, 0.085, 0.085, 9.2, 2.1, 1.7, -3.5, mats.pvcDrain, 10);
  addCyl(mep, 0.085, 0.085, 8.6, -5.6, 1.4, -3.5, mats.pvcDrain, 10);

  // =========================================================================
  // 6. HVAC & DUCTWORK (Basement air handler + galvanized trunks + condenser)
  // =========================================================================
  const hvac = assemblies.hvac;
  // High-efficiency basement furnace / air handler
  addBox(hvac, 1.05, 1.85, 0.9, 3.1, -1.8, -3.8, mats.hvacMetal);
  // Vertical supply plenum into floor truss cavity
  addBox(hvac, 0.52, 2.4, 0.48, 3.1, -0.2, -3.8, mats.hvacMetal);
  // Main horizontal galvanized supply trunk running under main floor
  addBox(hvac, 10.6, 0.36, 0.46, -2.0, -0.25, -3.6, mats.hvacMetal);
  // Branch supply runs to great room, kitchen, and primary suite
  for (const bx of [-6.4, -3.2, 0.0, 2.6]) {
    addBox(hvac, 0.24, 0.22, 6.2, bx, -0.22, -0.6, mats.hvacMetal);
  }
  // Upper level vertical chase + trunk
  addBox(hvac, 0.44, 3.9, 0.4, -3.2, 1.85, -3.6, mats.hvacMetal);
  addBox(hvac, 8.4, 0.3, 0.38, -2.4, 3.62, -3.6, mats.hvacMetal);
  // Exterior side-yard high-efficiency heat pump condenser
  addBox(hvac, 1.05, 1.05, 1.05, -9.8, 0.55, -2.6, mats.blackSteel);

  // =========================================================================
  // 7. INTERIOR FINISHES (White oak floors, limestone hearth wall, floating stairs)
  // =========================================================================
  const intr = assemblies.interiors;
  // Main level wide-plank white oak slab
  addBox(intr, 12.6, 0.14, 10.0, -2.0, 0.18, -0.2, mats.oakFloor, false, true);
  // Upper level loft & bedroom floor slab (cut back on front-left for double-height great room)
  addBox(intr, 9.8, 0.18, 7.6, -2.4, 3.65, -0.6, mats.oakFloor, true, true);
  // Floor-to-ceiling Kansas limestone architectural fireplace hearth wall
  addBox(intr, 2.6, 6.4, 0.72, -6.9, 3.35, -0.2, mats.limestone);
  addBox(intr, 1.6, 0.65, 0.18, -6.9, 1.25, 0.22, mats.warmGlow, false, false);
  // Main-level interior partition walls (primary suite & powder room)
  addBox(intr, 0.16, 3.35, 5.2, 1.1, 1.9, -2.4, mats.drywall);
  addBox(intr, 4.4, 3.35, 0.16, -5.8, 1.9, -2.8, mats.drywall);
  // Floating oak-and-black-steel architectural staircase
  for (let i = 0; i < 12; i++) {
    addBox(intr, 1.35, 0.08, 0.32, 0.3, 0.48 + i * 0.27, 2.4 - i * 0.32, mats.oakFloor);
  }
  addBox(intr, 0.12, 0.12, 4.4, 0.3, 1.9, 0.6, mats.blackSteel);
  // Upper gallery glass balustrade
  addBox(intr, 6.2, 0.95, 0.06, -2.6, 4.2, 3.15, mats.glass, false, false);

  // =========================================================================
  // 8. FURNISHINGS & CABINETRY (Sculpted luxury kitchen, great room, suites)
  // =========================================================================
  const furn = assemblies.furnishings;
  // Chef's kitchen waterfall marble island + walnut base + brass pendants
  addBox(furn, 3.4, 0.92, 1.25, 1.2, 0.72, 1.2, mats.walnut);
  addBox(furn, 3.52, 0.1, 1.34, 1.2, 1.2, 1.2, mats.marble);
  addBox(furn, 0.1, 0.96, 1.34, -0.52, 0.74, 1.2, mats.marble);
  addBox(furn, 0.1, 0.96, 1.34, 2.92, 0.74, 1.2, mats.marble);
  // Rear walnut cabinetry wall
  addBox(furn, 4.2, 2.55, 0.65, 1.8, 1.52, -4.45, mats.walnut);
  // Bar stools along island
  for (let i = 0; i < 4; i++) {
    addCyl(furn, 0.22, 0.18, 0.68, -0.05 + i * 0.82, 0.6, 2.15, mats.upholstery, 10);
  }
  // Great room architectural L-sectional sofa + travertine coffee table
  addBox(furn, 3.8, 0.44, 1.05, -3.4, 0.46, 1.9, mats.upholstery);
  addBox(furn, 3.8, 0.42, 0.22, -3.4, 0.86, 2.32, mats.upholstery);
  addBox(furn, 1.05, 0.44, 2.2, -4.8, 0.46, 0.4, mats.upholstery);
  addBox(furn, 1.55, 0.34, 0.95, -3.0, 0.42, 0.2, mats.marble);
  // Dining table & chairs
  addBox(furn, 2.5, 0.08, 1.15, -2.6, 0.98, -2.5, mats.walnut);
  addBox(furn, 0.14, 0.72, 0.95, -3.5, 0.6, -2.5, mats.blackSteel);
  addBox(furn, 0.14, 0.72, 0.95, -1.7, 0.6, -2.5, mats.blackSteel);
  // Upper primary bedroom platform bed + nightstands + credenza
  addBox(furn, 2.2, 0.48, 2.3, -5.2, 3.98, -1.6, mats.upholstery);
  addBox(furn, 2.4, 1.15, 0.16, -5.2, 4.3, -2.75, mats.walnut);
  addBox(furn, 0.58, 0.48, 0.48, -6.65, 3.98, -2.4, mats.walnut);
  addBox(furn, 0.58, 0.48, 0.48, -3.75, 3.98, -2.4, mats.walnut);
  // Secondary upper bedroom bed
  addBox(furn, 1.85, 0.46, 2.05, 0.6, 3.96, -1.8, mats.upholstery);

  // =========================================================================
  // 9. WINDOWS & DOORS (Blackened-steel curtain walls, pivot door, 3-car garage doors)
  // =========================================================================
  const glaz = assemblies.glazing;
  // Front double-height architectural window wall
  addBox(glaz, 5.2, 3.2, 0.08, -4.5, 1.85, 4.82, mats.glass, false, false);
  for (const mx of [-7.1, -5.4, -3.6, -1.9]) {
    addBox(glaz, 0.1, 3.3, 0.18, mx, 1.85, 4.84, mats.blackSteel);
  }
  addBox(glaz, 5.3, 0.12, 0.18, -4.5, 3.48, 4.84, mats.blackSteel);
  addBox(glaz, 5.3, 0.12, 0.18, -4.5, 0.24, 4.84, mats.blackSteel);

  // Architectural walnut & glass pivot front entry door
  addBox(glaz, 1.45, 2.95, 0.12, -1.1, 1.68, 4.82, mats.walnut);
  addBox(glaz, 0.12, 1.1, 0.18, -0.58, 1.65, 4.9, mats.brass);
  addBox(glaz, 0.9, 2.95, 0.08, 0.15, 1.68, 4.82, mats.glass, false, false);

  // Upper prairie pavilion panoramic ribbon glazing
  addBox(glaz, 7.4, 2.15, 0.08, -2.8, 5.08, 3.38, mats.glass, false, false);
  for (const mx of [-6.5, -4.6, -2.8, -0.9, 0.9]) {
    addBox(glaz, 0.09, 2.25, 0.16, mx, 5.08, 3.4, mats.blackSteel);
  }
  // Rear patio sliding glass wall
  addBox(glaz, 7.6, 3.1, 0.08, -2.4, 1.8, -5.1, mats.glass, false, false);

  // 3-Car Garage natural cedar doors with upper frosted glass lites
  const bayXs = [5.85, 8.35, 10.85];
  for (const bx of bayXs) {
    addBox(glaz, 2.15, 2.42, 0.12, bx, 1.25, 3.68, mats.cedar);
    addBox(glaz, 2.02, 0.36, 0.14, bx, 2.18, 3.7, mats.glass, false, false);
    addBox(glaz, 2.24, 0.1, 0.18, bx, 2.48, 3.72, mats.blackSteel);
  }

  // =========================================================================
  // 10. EXTERIOR CLADDING & INSULATION (Rigid insulation + Kansas limestone + cedar)
  // =========================================================================
  const clad = assemblies.cladding;
  // Continuous exterior rigid insulation board layer (visible on separation!)
  addBox(clad, 0.1, 3.35, 9.7, -8.38, 1.85, -0.2, mats.insulation);
  addBox(clad, 12.2, 3.35, 0.1, -2.1, 1.85, -5.18, mats.insulation);
  addBox(clad, 9.6, 2.8, 0.1, -2.5, 5.05, -4.48, mats.insulation);

  // Main Kansas split-face limestone architectural piers & walls
  addBox(clad, 1.5, 3.55, 10.2, -8.55, 1.9, -0.2, mats.limestone);
  addBox(clad, 3.2, 3.55, 0.42, 2.2, 1.9, 4.92, mats.limestone);
  // Garage limestone end piers & inter-bay pilasters
  addBox(clad, 0.55, 3.35, 0.48, 4.48, 1.72, 3.72, mats.limestone);
  addBox(clad, 0.36, 3.35, 0.44, 7.1, 1.72, 3.72, mats.limestone);
  addBox(clad, 0.36, 3.35, 0.44, 9.6, 1.72, 3.72, mats.limestone);
  addBox(clad, 0.65, 3.35, 8.6, 12.28, 1.72, -0.35, mats.limestone);
  addBox(clad, 8.2, 3.35, 0.38, 8.35, 1.72, -4.65, mats.limestone);
  // Garage upper horizontal cedar fascia band
  addBox(clad, 8.2, 0.72, 0.42, 8.35, 3.05, 3.74, mats.cedar);

  // Upper prairie pavilion natural Western red cedar siding
  addBox(clad, 1.25, 2.95, 7.9, -7.75, 5.08, -0.6, mats.cedar);
  addBox(clad, 1.55, 2.95, 7.9, 2.45, 5.08, -0.6, mats.cedar);
  addBox(clad, 10.6, 2.95, 0.36, -2.6, 5.08, -4.58, mats.cedar);
  addBox(clad, 2.6, 2.95, 0.36, 1.8, 5.08, 3.45, mats.limestone);

  // HERO KANSAS LIMESTONE ARCHITECTURAL PANEL (Independently animated in Stages 7–8!)
  const heroGeo = new THREE.BoxGeometry(2.35, 3.45, 0.28);
  const heroLimestonePanel = new THREE.Mesh(heroGeo, mats.limestoneHero);
  heroLimestonePanel.name = "heroLimestonePanel";
  heroLimestonePanel.position.set(2.2, 1.92, 5.18);
  heroLimestonePanel.renderOrder = 3;
  heroLimestonePanel.castShadow = true;
  heroLimestonePanel.receiveShadow = true;
  // Dark steel edge reveal, dissolved with its own material.
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.41, 3.51, 0.14), mats.heroTrim);
  trim.renderOrder = 2;
  trim.position.set(0, 0, -0.09);
  heroLimestonePanel.add(trim);
  root.add(heroLimestonePanel);

  for (const assembly of Object.values(assemblies)) batchAssembly(assembly);

  const heroPanelHomePos = heroLimestonePanel.position.clone();
  const heroPanelHomeQuat = heroLimestonePanel.quaternion.clone();

  // =========================================================================
  // 11. ROOFING & ROOF STRUCTURE (Deep cantilevered prairie roofs + cedar soffits)
  // =========================================================================
  const roof = assemblies.roofing;
  // Main lower cantilevered entry & porch canopy
  addBox(roof, 15.2, 0.28, 12.2, -2.0, 3.68, 0.2, mats.cedarSoffit);
  addBox(roof, 15.6, 0.26, 12.6, -2.0, 3.92, 0.2, mats.blackSteel);

  // Upper prairie pavilion hipped standing-seam roof with wide 1.15m cantilevered eaves
  addBox(roof, 13.4, 0.24, 10.6, -2.5, 6.58, -0.6, mats.cedarSoffit);
  addBox(roof, 13.8, 0.24, 11.0, -2.5, 6.82, -0.6, mats.blackSteel);
  // Low-slope prairie hipped roof pyramid cap (authentic Midwest prairie silhouette)
  const upperHipGeo = hipRoof(13.76, 10.96, 1.48);
  const upperHip = new THREE.Mesh(upperHipGeo, mats.roofMetal);
  upperHip.position.set(-2.5, 6.936, -0.6);
  upperHip.castShadow = true;
  upperHip.receiveShadow = true;
  roof.add(upperHip);

  // 3-Car Garage wing prairie roof with warm cedar overhang
  addBox(roof, 9.8, 0.22, 10.4, 8.5, 3.48, -0.35, mats.cedarSoffit);
  addBox(roof, 10.2, 0.22, 10.8, 8.5, 3.7, -0.35, mats.blackSteel);
  const garHipGeo = hipRoof(10.16, 10.76, 1.06);
  const garHip = new THREE.Mesh(garHipGeo, mats.roofMetal);
  garHip.position.set(8.5, 3.806, -0.35);
  garHip.castShadow = true;
  garHip.receiveShadow = true;
  roof.add(garHip);

  // Warm interior architectural point lights (great room, kitchen, upper suite, basement)
  const interiorLights = [
    new THREE.PointLight("#ffbe78", 1.8, 16, 1.6),
    new THREE.PointLight("#ffd09b", 1.5, 14, 1.6),
    new THREE.PointLight("#ffbe78", 1.4, 13, 1.6),
    new THREE.PointLight("#ffb366", 1.6, 14, 1.6),
  ];
  interiorLights[0].position.set(-3.4, 2.7, 0.8); // Great room
  interiorLights[1].position.set(1.2, 2.6, 0.6); // Kitchen
  interiorLights[2].position.set(-4.2, 5.4, -0.8); // Upper primary suite
  interiorLights[3].position.set(-1.0, -0.8, 0.4); // Finished basement
  interiorLights.forEach((l) => root.add(l));

  // Sky Dome & Particle BANG system
  const skyDome = createSkyDome();
  const { points: bangPoints, uniforms: bangUniforms } = createBangParticleSystem(isMobile, pixelRatio);

  return {
    root,
    assemblies,
    heroLimestonePanel,
    heroPanelHomePos,
    heroPanelHomeQuat,
    bangPoints,
    bangUniforms,
    interiorLights,
    skyDome,
    dispose() {
      const geometries = new Set(geometryLibraries.get(root)?.values());
      root.traverse((obj: any) => {
        if (obj.isInstancedMesh) obj.dispose();
        if (obj.geometry) geometries.add(obj.geometry);
      });
      geometries.forEach((geometry) => geometry.dispose());
      skyDome.geometry.dispose();
      skyDome.material.dispose();
      bangPoints.geometry.dispose();
      bangPoints.material.dispose();
    },
  };
}
