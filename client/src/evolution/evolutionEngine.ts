import * as THREE from "@/vendor/three.module.min.js";
import {
  ASSEMBLIES,
  evaluateChoreography,
  type AssemblyId,
} from "./choreography";
import { createResidenceMaterials } from "./pbrMaterials";
import { buildWichitaResidence } from "./wichitaResidenceBuilder";
import nativeDetails from "./wichita-native-details.json?raw";

interface FabricationGroup {
  assembly: AssemblyId;
  material: "blackSteel" | "walnut" | "brass" | "cedarSoffit" | "warmGlow";
  positions: string;
  normals: string;
  indices: string;
}

function decodeBytes(encoded: string) {
  return Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
}

function installFabricationDetails(
  residence: ReturnType<typeof buildWichitaResidence>,
  materials: ReturnType<typeof createResidenceMaterials>
) {
  const { groups } = JSON.parse(nativeDetails) as {
    groups: FabricationGroup[];
  };
  for (const group of groups) {
    const positions = new Int16Array(decodeBytes(group.positions).buffer);
    const normals = new Int8Array(decodeBytes(group.normals).buffer);
    const indices = new Uint16Array(decodeBytes(group.indices).buffer);
    const uv = new Float32Array((positions.length / 3) * 2);
    for (let i = 0, offset = 0; i < positions.length; i += 3) {
      uv[offset++] = positions[i] * 0.00035;
      uv[offset++] = (positions[i + 1] + positions[i + 2]) * 0.00035;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute(
      "position",
      new THREE.BufferAttribute(
        Float32Array.from(positions, value => value / 1000),
        3
      )
    );
    geometry.setAttribute(
      "normal",
      new THREE.BufferAttribute(normals, 3, true)
    );
    geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    geometry.setIndex(new THREE.BufferAttribute(indices, 1));
    const mesh = new THREE.Mesh(geometry, materials[group.material]);
    mesh.name = "Wichita native fabrication detail";
    mesh.receiveShadow = true;
    residence.assemblies[group.assembly].add(mesh);
  }
}

interface EvolutionOptions {
  host: HTMLDivElement;
  section: HTMLElement;
  veil: HTMLDivElement;
  getVisibility: () => Record<AssemblyId, boolean>;
  onStage: (stage: number) => void;
  onProgress: (progress: number) => void;
  onReady: (ready: boolean) => void;
}

export function mountEvolution({
  host,
  section,
  veil,
  getVisibility,
  onStage,
  onProgress,
  onReady,
}: EvolutionOptions) {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  let mobile = host.clientWidth < 768;
  const maxDpr = () =>
    Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.75);
  let pixelRatio = maxDpr();
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(
    host.clientWidth || window.innerWidth,
    host.clientHeight || window.innerHeight
  );
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute("aria-hidden", "true");
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#070A0F");
  scene.fog = new THREE.FogExp2("#141b26", 0.0085);

  const camera = new THREE.PerspectiveCamera(
    mobile ? 46 : 38,
    (host.clientWidth || window.innerWidth) /
      Math.max(1, host.clientHeight || window.innerHeight),
    0.2,
    260
  );

  // Golden-hour lighting rig (12° low Kansas sun + warm/cool hemisphere + subtle architectural rim)
  const hemi = new THREE.HemisphereLight("#ffe4c4", "#1b2838", 0.72);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight("#ffd199", 2.65);
  sun.position.set(-28, 13.5, 24);
  sun.castShadow = true;
  const shadowSize = mobile ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  sun.shadow.camera.near = 4;
  sun.shadow.camera.far = 90;
  const d = 24;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const rim = new THREE.DirectionalLight("#7cb5ff", 0.75);
  rim.position.set(22, 14, -22);
  scene.add(rim);

  // Build PBR materials & modular 11-assembly Wichita Residence
  const mats = createResidenceMaterials(renderer);
  const residence = buildWichitaResidence(mats, mobile, pixelRatio);
  installFabricationDetails(residence, mats);
  scene.add(residence.skyDome);
  scene.add(residence.root);
  scene.add(residence.bangPoints);

  // Reusable scratch vectors (zero per-frame GC churn)
  const camPosVec = new THREE.Vector3();
  const camTargetVec = new THREE.Vector3();
  const forwardVec = new THREE.Vector3();
  const panelTargetPos = new THREE.Vector3();
  const panelWorkPos = new THREE.Vector3();
  const panelWorkQuat = new THREE.Quaternion();

  const applyChoreography = (p: number) => {
    const st = evaluateChoreography(p, mobile, choreography);

    // Camera
    camPosVec.set(st.cameraPos[0], st.cameraPos[1], st.cameraPos[2]);
    camTargetVec.set(
      st.cameraTarget[0],
      st.cameraTarget[1],
      st.cameraTarget[2]
    );
    camera.position.copy(camPosVec);
    camera.lookAt(camTargetVec);
    if (Math.abs(camera.fov - st.cameraFov) > 0.1) {
      camera.fov = st.cameraFov;
      camera.updateProjectionMatrix();
    }

    // 11 modular assemblies: independent animation, visibility & exploded positioning
    const vis = getVisibility();
    for (const meta of ASSEMBLIES) {
      const grp = residence.assemblies[meta.id];
      if (!grp) continue;
      const visible = Boolean(vis[meta.id]);
      const f = st.assemblyFactors[meta.id];
      const x = meta.explodedOffset[0] * f;
      const y = meta.explodedOffset[1] * f;
      const z = meta.explodedOffset[2] * f;
      if (
        grp.visible !== visible ||
        (visible &&
          (grp.position.x !== x ||
            grp.position.y !== y ||
            grp.position.z !== z))
      ) {
        renderer.shadowMap.needsUpdate = true;
      }
      grp.visible = visible;
      grp.position.set(x, y, z);
      grp.rotation.set(
        meta.explodedRot[0] * f,
        meta.explodedRot[1] * f,
        meta.explodedRot[2] * f
      );
    }

    // Warm interior illumination
    for (const l of residence.interiorLights) {
      l.intensity = st.interiorGlow;
    }

    // Hero Kansas limestone panel (Stage 7 acceleration -> Stage 8 BANG)
    const cladding = residence.assemblies.cladding;
    cladding.updateMatrix();
    panelWorkPos.copy(residence.heroPanelHomePos).applyMatrix4(cladding.matrix);

    camera.getWorldDirection(forwardVec);
    panelTargetPos
      .copy(camera.position)
      .addScaledVector(forwardVec, mobile ? 2.8 : 2.15);

    const pull = st.heroPanelPull;
    const pullEase = pull * pull * (3 - 2 * pull);
    residence.heroLimestonePanel.position.lerpVectors(
      panelWorkPos,
      panelTargetPos,
      pullEase
    );
    panelWorkQuat
      .copy(cladding.quaternion)
      .multiply(residence.heroPanelHomeQuat)
      .slerp(camera.quaternion, pullEase);
    residence.heroLimestonePanel.quaternion.copy(panelWorkQuat);
    residence.heroLimestonePanel.visible =
      Boolean(vis.cladding) && st.heroPanelOpacity > 0;
    mats.limestoneHero.opacity = st.heroPanelOpacity;
    mats.heroTrim.opacity = st.heroPanelOpacity;
    const panelCastsShadow = Boolean(vis.cladding) && st.heroPanelPull === 0;
    if (residence.heroLimestonePanel.castShadow !== panelCastsShadow)
      renderer.shadowMap.needsUpdate = true;
    residence.heroLimestonePanel.castShadow = panelCastsShadow;
    mats.limestoneHero.emissiveIntensity = pullEase * 0.48;

    // Controlled Cinematic Particle BANG shader (Stage 8 -> Stage 9)
    residence.bangPoints.visible =
      Boolean(vis.cladding) && st.bangProgress > 0 && st.sceneRevealFade < 0.99;
    residence.bangUniforms.uProgress.value = st.bangProgress;
    residence.bangUniforms.uTime.value = st.bangProgress * 2;
    residence.bangUniforms.uOrigin.value.copy(panelTargetPos);

    // Seamless obsidian transition veil into OCG ICT Stage 9
    veil.style.opacity = String(st.sceneRevealFade);

    // Sync lightweight HUD state only when stage or rounded % changes
    const pct = Math.round(p * 100);
    if (st.stage.index !== lastUiStage) {
      lastUiStage = st.stage.index;
      onStage(st.stage.index);
    }
    if (pct !== lastUiPct) {
      lastUiPct = pct;
      onProgress(pct);
    }
  };

  let lastUiStage = 0;
  let lastUiPct = -1;
  let rafId = 0;
  let lastFrame = 0;
  let slowFrames = 0;
  let target = 0;
  let progress = 0;
  let dirty = true;
  let visible =
    host.getBoundingClientRect().bottom > 0 &&
    host.getBoundingClientRect().top < window.innerHeight;
  let lost = false;
  let disposed = false;
  let ready = false;
  const choreography = evaluateChoreography(0, mobile);
  const canvas: HTMLCanvasElement = renderer.domElement;

  const suspend = () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    rafId = 0;
    lastFrame = 0;
    slowFrames = 0;
  };
  const invalidate = () => {
    if (!rafId && visible && !document.hidden && !lost && !disposed) {
      rafId = window.requestAnimationFrame(renderFrame);
    }
  };
  let stickyTop = parseFloat(getComputedStyle(host.parentElement!).top) || 0;
  const updateScroll = () => {
    const distance = Math.max(1, section.offsetHeight - host.clientHeight);
    target = Math.min(
      1,
      Math.max(0, (stickyTop - section.getBoundingClientRect().top) / distance)
    );
    if (target !== progress) invalidate();
  };
  const redraw = () => {
    dirty = true;
    invalidate();
  };
  function renderFrame(now: number) {
    rafId = 0;
    const interval = lastFrame ? now - lastFrame : 16.7;
    lastFrame = now;
    const delta = target - progress;
    if (Math.abs(delta) < 0.00015) progress = target;
    else progress += delta * (1 - Math.exp(-Math.min(interval, 50) / 89));
    if (dirty || delta !== 0) {
      if (!dirty && interval > 23) slowFrames++;
      else slowFrames = Math.max(0, slowFrames - 1);
      const minDpr = Math.min(maxDpr(), mobile ? 0.8 : 1);
      if (slowFrames >= 10 && pixelRatio > minDpr) {
        pixelRatio = Math.max(minDpr, pixelRatio - 0.15);
        renderer.setPixelRatio(pixelRatio);
        residence.bangUniforms.uPixelRatio.value = pixelRatio;
        slowFrames = 0;
      }
      dirty = false;
      applyChoreography(progress);
      renderer.render(scene, camera);
      if (!ready) {
        ready = true;
        onReady(true);
      }
    }
    if (progress !== target) {
      invalidate();
    } else {
      suspend();
      if (pixelRatio < maxDpr()) {
        pixelRatio = maxDpr();
        renderer.setPixelRatio(pixelRatio);
        residence.bangUniforms.uPixelRatio.value = pixelRatio;
        redraw();
      }
    }
  }
  const resize = new ResizeObserver(() => {
    const width = host.clientWidth;
    const height = host.clientHeight;
    if (!width || !height) return;
    mobile = width < 768;
    stickyTop = parseFloat(getComputedStyle(host.parentElement!).top) || 0;
    pixelRatio = maxDpr();
    residence.bangUniforms.uPixelRatio.value = pixelRatio;
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(width, height);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    updateScroll();
    redraw();
  });
  const intersection = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) {
      updateScroll();
      redraw();
    } else suspend();
  });
  const onVisibility = () => {
    if (document.hidden) suspend();
    else {
      updateScroll();
      redraw();
    }
  };
  const onLost = (event: Event) => {
    event.preventDefault();
    lost = true;
    ready = false;
    suspend();
    onReady(false);
  };
  const onRestored = () => {
    lost = false;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    redraw();
  };
  resize.observe(host);
  intersection.observe(host);
  window.addEventListener("scroll", updateScroll, { passive: true });
  document.addEventListener("visibilitychange", onVisibility);
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  updateScroll();
  progress = target;
  redraw();

  return {
    redraw,
    dispose() {
      disposed = true;
      suspend();
      resize.disconnect();
      intersection.disconnect();
      window.removeEventListener("scroll", updateScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      residence.dispose();
      mats.dispose();
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
