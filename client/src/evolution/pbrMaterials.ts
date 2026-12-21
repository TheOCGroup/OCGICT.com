import * as THREE from "@/vendor/three.module.min.js";

export interface ResidenceMaterialLibrary {
  limestone: any;
  limestoneHero: any;
  heroTrim: any;
  cedar: any;
  cedarSoffit: any;
  roofMetal: any;
  concrete: any;
  insulation: any;
  framingWood: any;
  steelBeam: any;
  blackSteel: any;
  glass: any;
  oakFloor: any;
  drywall: any;
  marble: any;
  walnut: any;
  upholstery: any;
  copper: any;
  pexHot: any;
  pexCold: any;
  pvcDrain: any;
  conduit: any;
  hvacMetal: any;
  brass: any;
  warmGlow: any;
  grass: any;
  paver: any;
  foliageDark: any;
  foliageWarm: any;
  bark: any;
  textures: any[];
  dispose: () => void;
}

function makeSeededRand(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createLimestoneTextures(maxAniso: number) {
  const w = 512;
  const h = 512;
  const diffCanvas = document.createElement("canvas");
  diffCanvas.width = w;
  diffCanvas.height = h;
  const dCtx = diffCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = w;
  bumpCanvas.height = h;
  const bCtx = bumpCanvas.getContext("2d")!;

  // Mortar base
  dCtx.fillStyle = "#8a8275";
  dCtx.fillRect(0, 0, w, h);
  bCtx.fillStyle = "#222222";
  bCtx.fillRect(0, 0, w, h);

  const rand = makeSeededRand(4207);
  const rows = 10;
  const rowH = h / rows;

  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    let x = (r % 2) * -44;
    while (x < w) {
      const bw = 72 + rand() * 88;
      const tone = Math.floor(194 + (rand() - 0.5) * 34);
      const warmR = Math.min(242, tone + 16);
      const warmG = Math.min(234, tone + 7);
      const warmB = Math.max(145, tone - 14);

      // Block diffuse
      dCtx.fillStyle = `rgb(${warmR},${warmG},${warmB})`;
      dCtx.fillRect(x + 2, y + 2, bw - 4, rowH - 4);

      // Subtle mineral strata inside stone
      for (let s = 0; s < 5; s++) {
        const sy = y + 4 + rand() * (rowH - 8);
        dCtx.fillStyle = rand() > 0.5 ? "rgba(120,104,84,0.14)" : "rgba(255,250,240,0.16)";
        dCtx.fillRect(x + 3, sy, bw - 6, 1.5 + rand() * 2.5);
      }

      // Bump height
      const bVal = Math.floor(165 + rand() * 75);
      bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
      bCtx.fillRect(x + 3, y + 3, bw - 6, rowH - 6);

      x += bw;
    }
  }

  // Fine mineral grain
  for (let i = 0; i < 4500; i++) {
    const gx = rand() * w;
    const gy = rand() * h;
    const alpha = 0.04 + rand() * 0.08;
    dCtx.fillStyle = rand() > 0.5 ? `rgba(60,52,40,${alpha})` : `rgba(255,248,236,${alpha})`;
    dCtx.fillRect(gx, gy, 2, 2);
  }

  const map = new THREE.CanvasTexture(diffCanvas);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function createCedarTextures(maxAniso: number) {
  const w = 512;
  const h = 512;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;

  const b = document.createElement("canvas");
  b.width = w;
  b.height = h;
  const bCtx = b.getContext("2d")!;

  const rand = makeSeededRand(9913);
  const planks = 12;
  const ph = h / planks;

  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    const baseR = 148 + Math.floor((rand() - 0.5) * 28);
    const baseG = 92 + Math.floor((rand() - 0.5) * 20);
    const baseB = 54 + Math.floor((rand() - 0.5) * 14);
    ctx.fillStyle = `rgb(${baseR},${baseG},${baseB})`;
    ctx.fillRect(0, y, w, ph);

    // Longitudinal grain lines
    for (let g = 0; g < 18; g++) {
      const gy = y + (g / 18) * ph;
      ctx.strokeStyle = rand() > 0.45 ? "rgba(72,38,18,0.18)" : "rgba(210,152,102,0.14)";
      ctx.lineWidth = 1 + rand() * 1.4;
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.bezierCurveTo(w * 0.33, gy + (rand() - 0.5) * 3, w * 0.66, gy + (rand() - 0.5) * 3, w, gy);
      ctx.stroke();
    }

    // Plank shadow seam
    ctx.fillStyle = "rgba(32,16,8,0.55)";
    ctx.fillRect(0, y, w, 2);

    bCtx.fillStyle = `rgb(${180 + Math.floor(rand() * 40)},${180 + Math.floor(rand() * 40)},${180 + Math.floor(rand() * 40)})`;
    bCtx.fillRect(0, y + 2, w, ph - 2);
    bCtx.fillStyle = "#181818";
    bCtx.fillRect(0, y, w, 2);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAniso;
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(b);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAniso;

  return { map, bumpMap };
}

function createStandingSeamTexture(maxAniso: number) {
  const w = 256;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#22272f";
  ctx.fillRect(0, 0, w, h);

  const ribs = 8;
  const rw = w / ribs;
  for (let i = 0; i < ribs; i++) {
    const x = i * rw;
    const grad = ctx.createLinearGradient(x, 0, x + rw, 0);
    grad.addColorStop(0, "#14181e");
    grad.addColorStop(0.08, "#353d49");
    grad.addColorStop(0.2, "#242932");
    grad.addColorStop(0.88, "#1f242c");
    grad.addColorStop(1, "#12161c");
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, rw, h);
  }

  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(4, 2);
  map.anisotropy = maxAniso;
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function createConcreteTexture(maxAniso: number) {
  const w = 256;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#7d8287";
  ctx.fillRect(0, 0, w, h);
  const rand = makeSeededRand(1337);
  for (let i = 0; i < 3200; i++) {
    const v = 105 + Math.floor(rand() * 48);
    ctx.fillStyle = `rgba(${v},${v},${v + 2},0.25)`;
    ctx.fillRect(rand() * w, rand() * h, 2 + rand() * 3, 2 + rand() * 3);
  }
  ctx.strokeStyle = "rgba(55,60,66,0.35)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, w - 2, h - 2);
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 2);
  map.anisotropy = maxAniso;
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

function createGrassTexture(maxAniso: number) {
  const w = 256;
  const h = 256;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#3b4c30";
  ctx.fillRect(0, 0, w, h);
  const rand = makeSeededRand(7721);
  for (let i = 0; i < 5000; i++) {
    const r = 46 + Math.floor(rand() * 36);
    const g = 66 + Math.floor(rand() * 42);
    const b = 32 + Math.floor(rand() * 24);
    ctx.fillStyle = `rgba(${r},${g},${b},0.42)`;
    ctx.fillRect(rand() * w, rand() * h, 2, 4);
  }
  const map = new THREE.CanvasTexture(c);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(8, 8);
  map.anisotropy = maxAniso;
  map.colorSpace = THREE.SRGBColorSpace;
  return map;
}

export function createResidenceMaterials(renderer: any): ResidenceMaterialLibrary {
  const maxAniso = Math.min(8, renderer.capabilities?.getMaxAnisotropy?.() || 4);
  const limestoneTex = createLimestoneTextures(maxAniso);
  const cedarTex = createCedarTextures(maxAniso);
  const roofMap = createStandingSeamTexture(maxAniso);
  const concreteMap = createConcreteTexture(maxAniso);
  const grassMap = createGrassTexture(maxAniso);

  const limestoneHeroMap = limestoneTex.map.clone();
  limestoneHeroMap.needsUpdate = true;
  limestoneHeroMap.repeat.set(1.2, 1.4);

  const limestoneHeroBump = limestoneTex.bumpMap.clone();
  limestoneHeroBump.needsUpdate = true;
  limestoneHeroBump.repeat.set(1.2, 1.4);

  limestoneTex.map.repeat.set(2.4, 1.5);
  limestoneTex.bumpMap.repeat.set(2.4, 1.5);
  cedarTex.map.repeat.set(2.2, 1.6);
  cedarTex.bumpMap.repeat.set(2.2, 1.6);

  const textures = [
    limestoneTex.map,
    limestoneTex.bumpMap,
    limestoneHeroMap,
    limestoneHeroBump,
    cedarTex.map,
    cedarTex.bumpMap,
    roofMap,
    concreteMap,
    grassMap,
  ];

  const materials: any = {
    limestone: new THREE.MeshStandardMaterial({
      map: limestoneTex.map,
      bumpMap: limestoneTex.bumpMap,
      bumpScale: 0.06,
      roughness: 0.86,
      metalness: 0.03,
    }),
    limestoneHero: new THREE.MeshStandardMaterial({
      map: limestoneHeroMap,
      bumpMap: limestoneHeroBump,
      bumpScale: 0.09,
      roughness: 0.82,
      metalness: 0.05,
      emissive: new THREE.Color("#2a2015"),
      emissiveIntensity: 0.0,
      transparent: true,
      depthWrite: false,
      opacity: 1,
    }),
    cedar: new THREE.MeshStandardMaterial({
      map: cedarTex.map,
      bumpMap: cedarTex.bumpMap,
      bumpScale: 0.035,
      roughness: 0.72,
      metalness: 0.04,
    }),
    cedarSoffit: new THREE.MeshStandardMaterial({
      map: cedarTex.map,
      color: new THREE.Color("#d49c6a"),
      roughness: 0.65,
      metalness: 0.05,
    }),
    roofMetal: new THREE.MeshStandardMaterial({
      map: roofMap,
      roughness: 0.42,
      metalness: 0.62,
    }),
    concrete: new THREE.MeshStandardMaterial({
      map: concreteMap,
      roughness: 0.92,
      metalness: 0.04,
    }),
    insulation: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d9984a"),
      roughness: 0.9,
      metalness: 0.02,
    }),
    framingWood: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#cfa570"),
      roughness: 0.82,
      metalness: 0.02,
    }),
    steelBeam: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#3b4b5e"),
      roughness: 0.38,
      metalness: 0.82,
    }),
    blackSteel: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#181d24"),
      roughness: 0.34,
      metalness: 0.78,
    }),
    heroTrim: new THREE.MeshStandardMaterial({
      color: "#181d24",
      metalness: 0.78,
      roughness: 0.34,
      transparent: true,
      depthWrite: false,
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#9ec5de"),
      roughness: 0.06,
      metalness: 0.14,
      transparent: true,
      opacity: 0.44,
      reflectivity: 0.95,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    }),
    oakFloor: new THREE.MeshStandardMaterial({
      map: cedarTex.map,
      color: new THREE.Color("#caa882"),
      roughness: 0.48,
      metalness: 0.05,
    }),
    drywall: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#ebe6dc"),
      roughness: 0.88,
      metalness: 0.0,
    }),
    marble: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#f3efe8"),
      roughness: 0.22,
      metalness: 0.08,
    }),
    walnut: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#4f3524"),
      roughness: 0.44,
      metalness: 0.06,
    }),
    upholstery: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#cfc7bc"),
      roughness: 0.92,
      metalness: 0.0,
    }),
    copper: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d47a4c"),
      roughness: 0.26,
      metalness: 0.92,
    }),
    pexHot: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#dc4a38"),
      roughness: 0.4,
      metalness: 0.1,
    }),
    pexCold: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#2b82d9"),
      roughness: 0.4,
      metalness: 0.1,
    }),
    pvcDrain: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#d8dde2"),
      roughness: 0.45,
      metalness: 0.05,
    }),
    conduit: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#eab308"),
      roughness: 0.35,
      metalness: 0.72,
    }),
    hvacMetal: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#9aa7b5"),
      roughness: 0.3,
      metalness: 0.86,
    }),
    brass: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#cfa556"),
      roughness: 0.28,
      metalness: 0.88,
    }),
    warmGlow: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#ffdfad"),
      emissive: new THREE.Color("#ffb65c"),
      emissiveIntensity: 2.2,
      roughness: 0.2,
    }),
    grass: new THREE.MeshStandardMaterial({
      map: grassMap,
      roughness: 0.96,
      metalness: 0.0,
    }),
    paver: new THREE.MeshStandardMaterial({
      map: concreteMap,
      color: new THREE.Color("#b8b2a6"),
      roughness: 0.82,
      metalness: 0.04,
    }),
    foliageDark: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#2e4429"),
      roughness: 0.88,
      metalness: 0.0,
    }),
    foliageWarm: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#6b5c2c"),
      roughness: 0.86,
      metalness: 0.0,
    }),
    bark: new THREE.MeshStandardMaterial({
      color: new THREE.Color("#4a3a2c"),
      roughness: 0.94,
      metalness: 0.0,
    }),
    textures,
    dispose() {
      textures.forEach((t) => t.dispose());
      Object.values(materials).forEach((m: any) => {
        if (m && typeof m.dispose === "function") m.dispose();
      });
    },
  };

  return materials;
}
