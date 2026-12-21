import * as THREE from "@/vendor/three.module.min.js";

type Sample = { positions: Float32Array; normals: Float32Array };
type Anchor = { elbow: [number, number, number]; wrist: [number, number, number] };
type HandshakeData = {
  vertexCount: number;
  indicesPerHand: number;
  sampleCount: number;
  frameCount: number;
  frameSpacing: number;
  anchors: [Anchor, Anchor][];
  samples: [Sample[], Sample[]];
  indices: [Uint16Array, Uint16Array];
};

export interface HandshakeEngine {
  setProgress(progress: number): void;
  play(): void;
  dispose(): void;
}

interface MountOptions {
  onProgress?: (progress: number) => void;
  signal?: AbortSignal;
}

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

function createSkinBumpTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Skin texture canvas unavailable");
  const image = ctx.createImageData(256, 256);
  let seed = 912731;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < image.data.length; i += 4) {
    const value = Math.round(116 + (rand() - 0.5) * 34);
    image.data[i] = value;
    image.data[i + 1] = value;
    image.data[i + 2] = value;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

async function loadHandshakeData(signal?: AbortSignal): Promise<HandshakeData> {
  const [response, metaResponse] = await Promise.all([
    fetch("/models/handshake.geom", { signal, cache: "force-cache" }),
    fetch("/models/handshake-meta.json", { signal, cache: "force-cache" }),
  ]);
  if (!response.ok) throw new Error(`Handshake geometry returned HTTP ${response.status}`);
  if (!metaResponse.ok) throw new Error(`Handshake metadata returned HTTP ${metaResponse.status}`);
  const [buffer, meta] = await Promise.all([response.arrayBuffer(), metaResponse.json()]);
  if (buffer.byteLength < 20) throw new Error("Handshake geometry header is truncated");

  const header = new DataView(buffer, 0, 20);
  const vertexCount = header.getUint32(0, true);
  const indicesPerHand = header.getUint32(4, true);
  const sampleCount = header.getUint32(8, true);
  const totalIndexCount = header.getUint32(12, true);
  const positionScale = header.getFloat32(16, true);

  if (
    vertexCount < 500 ||
    vertexCount > 30000 ||
    indicesPerHand < 3000 ||
    sampleCount < 2 ||
    sampleCount > 80 ||
    totalIndexCount !== indicesPerHand * 2 ||
    indicesPerHand % 3 !== 0 ||
    !Number.isFinite(positionScale) ||
    positionScale <= 0
  ) {
    throw new Error("Handshake geometry header failed validation");
  }

  const frameCount = Number(meta.frames?.length);
  const frameSpacing = Number(meta.frameSpacing);
  const anchors = meta.anchors as Anchor[][];
  if (
    !Number.isInteger(frameCount) ||
    frameCount < 2 ||
    !Number.isInteger(frameSpacing) ||
    frameSpacing < 1 ||
    Math.ceil((frameCount - 1) / frameSpacing) + 1 !== sampleCount ||
    !Array.isArray(anchors) ||
    anchors.length !== sampleCount ||
    anchors.some((sample) => !Array.isArray(sample) || sample.length !== 2)
  ) {
    throw new Error("Handshake anchor metadata failed validation");
  }

  const indexOffset = 20;
  const packedOffset = indexOffset + totalIndexCount * 2;
  const scalarCount = sampleCount * 2 * vertexCount * 6;
  if (packedOffset + scalarCount * 2 !== buffer.byteLength) {
    throw new Error("Handshake geometry payload length does not match its header");
  }

  const allIndices = new Uint16Array(buffer, indexOffset, totalIndexCount);
  const indices: [Uint16Array, Uint16Array] = [
    allIndices.slice(0, indicesPerHand),
    allIndices.slice(indicesPerHand, indicesPerHand * 2),
  ];
  const packed = new Int16Array(buffer, packedOffset, scalarCount);
  const samples: [Sample[], Sample[]] = [[], []];
  const valuesPerHand = vertexCount * 6;

  for (let sample = 0; sample < sampleCount; sample++) {
    for (let hand = 0; hand < 2; hand++) {
      const positions = new Float32Array(vertexCount * 3);
      const normals = new Float32Array(vertexCount * 3);
      const start = sample * valuesPerHand * 2 + hand * valuesPerHand;

      for (let vertex = 0; vertex < vertexCount; vertex++) {
        const src = start + vertex * 6;
        const dst = vertex * 3;
        // Blender Z-up to Three.js Y-up; preserve handedness.
        positions[dst] = packed[src] / positionScale;
        positions[dst + 1] = packed[src + 2] / positionScale;
        positions[dst + 2] = -packed[src + 1] / positionScale;
        normals[dst] = packed[src + 3] / 32767;
        normals[dst + 1] = packed[src + 5] / 32767;
        normals[dst + 2] = -packed[src + 4] / 32767;
      }
      samples[hand].push({ positions, normals });
    }
  }

  return {
    vertexCount,
    indicesPerHand,
    sampleCount,
    frameCount,
    frameSpacing,
    anchors: anchors as [Anchor, Anchor][],
    samples,
    indices,
  };
}

export async function mountHandshake(
  host: HTMLDivElement,
  options: MountOptions = {}
): Promise<HandshakeEngine> {
  if (options.signal?.aborted) throw new DOMException("Aborted", "AbortError");

  const mobile = host.clientWidth < 640;
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.65));
  renderer.setSize(host.clientWidth || 640, host.clientHeight || 420, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute("aria-hidden", "true");
  renderer.domElement.setAttribute("data-progress", "0");
  renderer.domElement.style.display = "block";
  renderer.domElement.style.width = "100%";
  renderer.domElement.style.height = "100%";
  renderer.domElement.style.touchAction = "pan-y";
  host.replaceChildren(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#111923");
  const camera = new THREE.PerspectiveCamera(
    mobile ? 42 : 36,
    Math.max(1, host.clientWidth) / Math.max(1, host.clientHeight),
    0.01,
    12
  );
  camera.position.set(mobile ? -0.24 : -0.52, 0.19, mobile ? 0.82 : 0.62);
  camera.lookAt(0, 0.004, 0);

  const hemisphere = new THREE.HemisphereLight("#fff0e2", "#17202b", 1.08);
  scene.add(hemisphere);
  const key = new THREE.DirectionalLight("#ffe1c9", 2.35);
  key.position.set(-0.45, 0.85, 0.8);
  key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 512 : 1024, mobile ? 512 : 1024);
  key.shadow.camera.near = 0.1;
  key.shadow.camera.far = 4;
  key.shadow.bias = -0.0003;
  scene.add(key);
  const fill = new THREE.DirectionalLight("#c7dcf8", 1.05);
  fill.position.set(0.65, 0.28, 0.55);
  scene.add(fill);
  const rim = new THREE.PointLight("#8eb9e8", 0.75, 3.2);
  rim.position.set(-0.12, 0.42, -0.55);
  scene.add(rim);

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.018, 2.0),
    new THREE.MeshStandardMaterial({ color: "#18232e", roughness: 0.88, metalness: 0.04 })
  );
  floor.position.set(0, -0.17, 0);
  floor.receiveShadow = true;
  scene.add(floor);

  const root = new THREE.Group();
  scene.add(root);
  const skinBump = createSkinBumpTexture();
  const materials = [
    new THREE.MeshPhysicalMaterial({
      color: "#c78c70",
      roughness: 0.47,
      metalness: 0,
      bumpMap: skinBump,
      bumpScale: 0.00028,
      clearcoat: 0.025,
      clearcoatRoughness: 0.72,
      sheen: 0.12,
      sheenRoughness: 0.78,
    }),
    new THREE.MeshPhysicalMaterial({
      color: "#986449",
      roughness: 0.49,
      metalness: 0,
      bumpMap: skinBump,
      bumpScale: 0.00028,
      clearcoat: 0.02,
      clearcoatRoughness: 0.75,
      sheen: 0.1,
      sheenRoughness: 0.8,
    }),
  ];

  let data: HandshakeData;
  try {
    data = await loadHandshakeData(options.signal);
  } catch (error) {
    renderer.dispose();
    skinBump.dispose();
    materials.forEach((material) => material.dispose());
    renderer.domElement.remove();
    throw error;
  }

  if (options.signal?.aborted) {
    renderer.dispose();
    skinBump.dispose();
    materials.forEach((material) => material.dispose());
    renderer.domElement.remove();
    throw new DOMException("Aborted", "AbortError");
  }

  const sleeveMaterial = new THREE.MeshPhysicalMaterial({
    color: "#172b40",
    roughness: 0.82,
    metalness: 0,
    sheen: 0.22,
    sheenRoughness: 0.82,
  });
  const cuffMaterial = new THREE.MeshPhysicalMaterial({
    color: "#e7e0d4",
    roughness: 0.7,
    metalness: 0,
    sheen: 0.12,
    sheenRoughness: 0.8,
  });
  const sleeveGeometry = new THREE.CylinderGeometry(0.120, 0.132, 0.24, 40, 1, true);
  const cuffGeometry = new THREE.CylinderGeometry(0.125, 0.125, 0.04, 40, 1, true);
  const sleeveGroups: { group: any; sleeve: any; cuff: any }[] = [];
  for (let hand = 0; hand < 2; hand++) {
    const group = new THREE.Group();
    const sleeve = new THREE.Mesh(sleeveGeometry, sleeveMaterial);
    const cuff = new THREE.Mesh(cuffGeometry, cuffMaterial);
    sleeve.castShadow = true;
    sleeve.receiveShadow = true;
    cuff.castShadow = true;
    cuff.receiveShadow = true;
    group.add(sleeve);
    group.add(cuff);
    root.add(group);
    sleeveGroups.push({ group, sleeve, cuff });
  }

  const geometries: any[] = [];
  for (let hand = 0; hand < 2; hand++) {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(data.vertexCount * 3);
    const normals = new Float32Array(data.vertexCount * 3);
    const uvs = new Float32Array(data.vertexCount * 2);
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
    geometry.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geometry.setIndex(new THREE.BufferAttribute(data.indices[hand], 1));
    const initial = data.samples[hand][0];
    for (let vertex = 0; vertex < data.vertexCount; vertex++) {
      const p = vertex * 3;
      const uv = vertex * 2;
      uvs[uv] = initial.positions[p] * 2.8 + 0.5;
      uvs[uv + 1] = initial.positions[p + 1] * 2.8 + 0.5;
    }
    geometry.attributes.position.array.set(initial.positions);
    geometry.attributes.normal.array.set(initial.normals);
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, materials[hand]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    root.add(mesh);
    geometries.push(geometry);
  }

  let progress = 0;
  let raf = 0;
  let playStart = 0;
  let playFrom = 0;
  let playing = false;
  let disposed = false;

  const renderAt = (value: number) => {
    progress = clamp01(value);
    const samplePosition = (progress * (data.frameCount - 1)) / data.frameSpacing;
    const first = Math.min(data.sampleCount - 1, Math.floor(samplePosition));
    const second = Math.min(data.sampleCount - 1, first + 1);
    const blend = samplePosition - first;

    for (let hand = 0; hand < 2; hand++) {
      const a = data.samples[hand][first];
      const b = data.samples[hand][second];
      const pos = geometries[hand].attributes.position.array as Float32Array;
      const nor = geometries[hand].attributes.normal.array as Float32Array;
      for (let i = 0; i < pos.length; i++) {
        pos[i] = a.positions[i] + (b.positions[i] - a.positions[i]) * blend;
      }
      for (let vertex = 0; vertex < data.vertexCount; vertex++) {
        const i = vertex * 3;
        const nx = a.normals[i] + (b.normals[i] - a.normals[i]) * blend;
        const ny = a.normals[i + 1] + (b.normals[i + 1] - a.normals[i + 1]) * blend;
        const nz = a.normals[i + 2] + (b.normals[i + 2] - a.normals[i + 2]) * blend;
        const length = Math.hypot(nx, ny, nz) || 1;
        nor[i] = nx / length;
        nor[i + 1] = ny / length;
        nor[i + 2] = nz / length;
      }
      geometries[hand].attributes.position.needsUpdate = true;
      geometries[hand].attributes.normal.needsUpdate = true;

      const anchorA = data.anchors[first][hand];
      const anchorB = data.anchors[second][hand];
      const elbow = new THREE.Vector3(
        anchorA.elbow[0] + (anchorB.elbow[0] - anchorA.elbow[0]) * blend,
        anchorA.elbow[1] + (anchorB.elbow[1] - anchorA.elbow[1]) * blend,
        anchorA.elbow[2] + (anchorB.elbow[2] - anchorA.elbow[2]) * blend
      );
      const wrist = new THREE.Vector3(
        anchorA.wrist[0] + (anchorB.wrist[0] - anchorA.wrist[0]) * blend,
        anchorA.wrist[1] + (anchorB.wrist[1] - anchorA.wrist[1]) * blend,
        anchorA.wrist[2] + (anchorB.wrist[2] - anchorA.wrist[2]) * blend
      );
      const direction = new THREE.Vector3().subVectors(wrist, elbow).normalize();
      const length = elbow.distanceTo(wrist);
      const sleeveGroup = sleeveGroups[hand];
      sleeveGroup.group.position.copy(elbow).add(wrist).multiplyScalar(0.5);
      sleeveGroup.group.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
      sleeveGroup.sleeve.scale.y = length / 0.24;
      sleeveGroup.cuff.position.set(0, length / 2 - 0.02, 0);
    }

    renderer.domElement.dataset.progress = String(progress);
    options.onProgress?.(progress);
    renderer.render(scene, camera);
  };

  const stop = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    playing = false;
  };

  const playFrame = (now: number) => {
    if (disposed || !playing) return;
    const t = clamp01((now - playStart) / 1450);
    const eased = t * t * (3 - 2 * t);
    renderAt(playFrom + (1 - playFrom) * eased);
    if (t < 1) raf = requestAnimationFrame(playFrame);
    else stop();
  };

  const play = () => {
    stop();
    playFrom = progress;
    playStart = performance.now();
    playing = true;
    raf = requestAnimationFrame(playFrame);
  };

  const setProgress = (value: number) => {
    stop();
    renderAt(value);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "mouse") return;
    const rect = renderer.domElement.getBoundingClientRect();
    const x = clamp01((event.clientX - rect.left) / Math.max(1, rect.width));
    const y = clamp01((event.clientY - rect.top) / Math.max(1, rect.height));
    root.rotation.y = (x - 0.5) * 0.075;
    root.rotation.x = (0.5 - y) * 0.035;
    renderer.render(scene, camera);
  };
  const onPointerLeave = () => {
    root.rotation.set(0, 0, 0);
    renderer.render(scene, camera);
  };

  renderer.domElement.addEventListener("pointermove", onPointerMove, { passive: true });
  renderer.domElement.addEventListener("pointerleave", onPointerLeave, { passive: true });

  const resize = new ResizeObserver(() => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    const isMobile = width < 640;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.65));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = isMobile ? 42 : 36;
    camera.position.set(isMobile ? -0.24 : -0.52, 0.19, isMobile ? 0.82 : 0.62);
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  });
  resize.observe(host);
  renderAt(0);

  return {
    setProgress,
    play,
    dispose() {
      disposed = true;
      stop();
      resize.disconnect();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      sleeveGeometry.dispose();
      cuffGeometry.dispose();
      sleeveMaterial.dispose();
      cuffMaterial.dispose();
      skinBump.dispose();
      floor.geometry.dispose();
      (floor.material as any).dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
