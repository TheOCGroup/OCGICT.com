import React, { useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { ArrowDown, ArrowRight, Eye, EyeOff, Layers, RotateCcw, Sparkles } from "lucide-react";
import * as THREE from "@/vendor/three.module.min.js";
import {
  ASSEMBLIES,
  EVOLUTION_STAGES,
  evaluateChoreography,
  type AssemblyId,
} from "@/evolution/choreography";
import { createResidenceMaterials } from "@/evolution/pbrMaterials";
import { buildWichitaResidence } from "@/evolution/wichitaResidenceBuilder";

declare global {
  interface Window {
    __OCG_EVOLUTION_API?: {
      setProgress: (p: number) => void;
      getProgress: () => number;
      setAssemblyVisible: (id: AssemblyId, visible: boolean) => void;
      getTelemetry: () => {
        webglActive: boolean;
        progress: number;
        stageIndex: number;
        drawCalls: number;
        triangles: number;
        assemblyCount: number;
        visibleAssemblies: number;
        bangProgress: number;
        heroPanelPull: number;
      };
    };
  }
}

export function ProjectEvolutionHero() {
  const containerRef = useRef<HTMLElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);

  const [webglReady, setWebglReady] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined" && Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );
  const [forceInteractive, setForceInteractive] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeStageIdx, setActiveStageIdx] = useState(1);
  const [progressPct, setProgressPct] = useState(0);
  const [visibility, setVisibility] = useState<Record<AssemblyId, boolean>>(() => {
    const init = {} as Record<AssemblyId, boolean>;
    ASSEMBLIES.forEach((a) => {
      init[a.id] = true;
    });
    return init;
  });

  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const manualOverrideRef = useRef(false);
  const dirtyRef = useRef(true);
  const visibilityRef = useRef(visibility);
  visibilityRef.current = visibility;

  useEffect(() => {
    dirtyRef.current = true;
  }, [visibility]);

  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (mq) {
      setReducedMotion(mq.matches);
      const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener?.("change", handler);
      return () => mq.removeEventListener?.("change", handler);
    }
  }, []);

  const showFallback = !webglReady || (reducedMotion && !forceInteractive);

  useEffect(() => {
    if (showFallback) return;
    const host = canvasHostRef.current;
    if (!host) return;

    let renderer: any;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglReady(false);
      return;
    }

    const isMobile = () => window.innerWidth < 768;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, isMobile() ? 1.25 : 1.75);
    renderer.setPixelRatio(pixelRatio);
    renderer.setSize(host.clientWidth || window.innerWidth, host.clientHeight || window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#070A0F");
    scene.fog = new THREE.FogExp2("#141b26", 0.0085);

    const camera = new THREE.PerspectiveCamera(
      isMobile() ? 46 : 38,
      (host.clientWidth || window.innerWidth) / Math.max(1, host.clientHeight || window.innerHeight),
      0.2,
      260
    );

    // Golden-hour lighting rig (12° low Kansas sun + warm/cool hemisphere + subtle architectural rim)
    const hemi = new THREE.HemisphereLight("#ffe4c4", "#1b2838", 0.72);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight("#ffd199", 2.65);
    sun.position.set(-28, 13.5, 24);
    sun.castShadow = true;
    const shadowSize = isMobile() ? 1024 : 2048;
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
    const residence = buildWichitaResidence(mats, isMobile(), pixelRatio);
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

    const updateScrollTarget = () => {
      if (manualOverrideRef.current) return;
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
      const raw = Math.max(0, Math.min(1, -rect.top / scrollable));
      targetProgressRef.current = raw;
    };

    const onResize = () => {
      const w = host.clientWidth || window.innerWidth;
      const h = host.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      dirtyRef.current = true;
    };

    window.addEventListener("scroll", updateScrollTarget, { passive: true });
    window.addEventListener("resize", onResize);
    updateScrollTarget();

    let lastUiStage = 1;
    let lastUiPct = -1;
    let lastState = evaluateChoreography(0, isMobile());
    let rafId = 0;
    const clock = new THREE.Clock();

    const applyChoreography = (p: number, elapsed: number) => {
      const mobile = isMobile();
      const st = evaluateChoreography(p, mobile);
      lastState = st;

      // Camera
      camPosVec.set(st.cameraPos[0], st.cameraPos[1], st.cameraPos[2]);
      camTargetVec.set(st.cameraTarget[0], st.cameraTarget[1], st.cameraTarget[2]);
      camera.position.copy(camPosVec);
      camera.lookAt(camTargetVec);
      if (Math.abs(camera.fov - st.cameraFov) > 0.1) {
        camera.fov = st.cameraFov;
        camera.updateProjectionMatrix();
      }

      // 11 modular assemblies: independent animation, visibility & exploded positioning
      const vis = visibilityRef.current;
      for (const meta of ASSEMBLIES) {
        const grp = residence.assemblies[meta.id];
        if (!grp) continue;
        grp.visible = Boolean(vis[meta.id]);
        const f = st.assemblyFactors[meta.id];
        grp.position.set(
          meta.explodedOffset[0] * f,
          meta.explodedOffset[1] * f,
          meta.explodedOffset[2] * f
        );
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
      const cladFactor = st.assemblyFactors.cladding;
      const cladMeta = ASSEMBLIES.find((a) => a.id === "cladding")!;
      panelWorkPos.set(
        residence.heroPanelHomePos.x + cladMeta.explodedOffset[0] * cladFactor,
        residence.heroPanelHomePos.y + cladMeta.explodedOffset[1] * cladFactor,
        residence.heroPanelHomePos.z + cladMeta.explodedOffset[2] * cladFactor
      );

      camera.getWorldDirection(forwardVec);
      panelTargetPos.copy(camera.position).addScaledVector(forwardVec, mobile ? 2.8 : 2.15);

      const pull = st.heroPanelPull;
      const pullEase = pull * pull * (3 - 2 * pull);
      residence.heroLimestonePanel.position.lerpVectors(panelWorkPos, panelTargetPos, pullEase);
      panelWorkQuat.copy(residence.heroPanelHomeQuat).slerp(camera.quaternion, pullEase);
      residence.heroLimestonePanel.quaternion.copy(panelWorkQuat);
      residence.heroLimestonePanel.visible = Boolean(vis.cladding) && st.heroPanelOpacity > 0.01;
      mats.limestoneHero.opacity = st.heroPanelOpacity;
      mats.limestoneHero.emissiveIntensity = pullEase * 0.48;

      // Controlled Cinematic Particle BANG shader (Stage 8 -> Stage 9)
      residence.bangPoints.visible = st.bangProgress > 0.002 && st.sceneRevealFade < 0.99;
      residence.bangUniforms.uProgress.value = st.bangProgress;
      residence.bangUniforms.uTime.value = elapsed;
      residence.bangUniforms.uOrigin.value.copy(panelTargetPos);

      // Seamless obsidian transition veil into OCG ICT Stage 9
      const veil = host.parentElement?.querySelector<HTMLElement>("[data-evolution-veil]");
      if (veil) {
        veil.style.opacity = String(st.sceneRevealFade);
      }

      // Sync lightweight HUD state only when stage or rounded % changes
      const pct = Math.round(p * 100);
      if (st.stage.index !== lastUiStage) {
        lastUiStage = st.stage.index;
        setActiveStageIdx(st.stage.index);
      }
      if (pct !== lastUiPct) {
        lastUiPct = pct;
        setProgressPct(pct);
      }
    };

    // Expose deterministic QA & interactive jump API
    window.__OCG_EVOLUTION_API = {
      setProgress(p: number) {
        const clamped = Math.max(0, Math.min(1, p));
        manualOverrideRef.current = true;
        targetProgressRef.current = clamped;
        smoothProgressRef.current = clamped;
        applyChoreography(clamped, clock.getElapsedTime());
        renderer.render(scene, camera);
      },
      getProgress() {
        return smoothProgressRef.current;
      },
      setAssemblyVisible(id: AssemblyId, vis: boolean) {
        setVisibility((prev) => ({ ...prev, [id]: vis }));
        visibilityRef.current = { ...visibilityRef.current, [id]: vis };
        applyChoreography(smoothProgressRef.current, clock.getElapsedTime());
        renderer.render(scene, camera);
      },
      getTelemetry() {
        return {
          webglActive: true,
          progress: Number(smoothProgressRef.current.toFixed(4)),
          stageIndex: lastState.stage.index,
          drawCalls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          assemblyCount: ASSEMBLIES.length,
          visibleAssemblies: Object.values(visibilityRef.current).filter(Boolean).length,
          bangProgress: Number(lastState.bangProgress.toFixed(4)),
          heroPanelPull: Number(lastState.heroPanelPull.toFixed(4)),
        };
      },
    };

    const tick = () => {
      rafId = window.requestAnimationFrame(tick);
      if (manualOverrideRef.current && !dirtyRef.current) return;
      const elapsed = clock.getElapsedTime();
      const delta = targetProgressRef.current - smoothProgressRef.current;
      if (dirtyRef.current || Math.abs(delta) > 0.0001 || lastState.bangProgress > 0.002) {
        if (!manualOverrideRef.current) {
          smoothProgressRef.current += delta * 0.12;
        }
        dirtyRef.current = false;
        applyChoreography(smoothProgressRef.current, elapsed);
        renderer.render(scene, camera);
      }
    };
    applyChoreography(0, 0);
    renderer.render(scene, camera);
    tick();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", updateScrollTarget);
      window.removeEventListener("resize", onResize);
      delete window.__OCG_EVOLUTION_API;
      residence.dispose();
      mats.dispose();
      renderer.dispose();
    };
  }, [showFallback]);

  const jumpToStage = (stageStart: number) => {
    manualOverrideRef.current = false;
    const el = containerRef.current;
    if (!el) return;
    const scrollable = Math.max(1, el.offsetHeight - window.innerHeight);
    const targetY = el.offsetTop + scrollable * Math.min(0.99, stageStart + 0.03);
    window.scrollTo({ top: targetY, behavior: "smooth" });
  };

  const skipToOverview = () => {
    manualOverrideRef.current = false;
    const nextEl = document.getElementById("ocg-ict-overview");
    if (nextEl) {
      nextEl.scrollIntoView({ behavior: "smooth" });
    }
  };

  const resetAllAssemblies = () => {
    const allTrue = {} as Record<AssemblyId, boolean>;
    ASSEMBLIES.forEach((a) => {
      allTrue[a.id] = true;
    });
    setVisibility(allTrue);
  };

  const activeStage = EVOLUTION_STAGES[activeStageIdx - 1] || EVOLUTION_STAGES[0];

  if (showFallback) {
    return (
      <section
        id="project-evolution"
        aria-label="Project Evolution — The Wichita Residence"
        className="relative overflow-hidden border-b border-slate-800 bg-[#070A0F] py-16 text-slate-100"
      >
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_.9fr]">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-950/50 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300">
                <Sparkles size={12} />
                <span>Project Evolution · The Wichita Residence</span>
              </div>
              <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
                4,200 sq ft Kansas Prairie Architecture — Underwritten From Footing to Ridge.
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
                Five bedrooms, four-and-a-half baths, a three-car garage, and a finished basement crafted in Kansas limestone, natural cedar, and architectural glass — structured across eleven independently modeled residential assemblies.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setForceInteractive(true)}
                  className="rounded-xl bg-amber-500 px-5 py-3 text-xs font-black uppercase tracking-wider text-slate-950 hover:bg-amber-400"
                >
                  Enable Interactive 3D Dissection
                </button>
                <a
                  href="#ocg-ict-overview"
                  className="rounded-xl border border-slate-700 bg-slate-900 px-5 py-3 text-xs font-bold uppercase tracking-wider text-slate-200 hover:bg-slate-800"
                >
                  Continue to OCG ICT
                </a>
              </div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950">
              <img
                src="/images/hero/wichita_hero_street.jpg"
                alt="Wichita Kansas luxury residential architecture fallback"
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="grid grid-cols-2 gap-2 p-4 text-xs text-slate-300 sm:grid-cols-3">
                {ASSEMBLIES.map((a) => (
                  <div key={a.id} className="rounded-lg border border-slate-800 bg-slate-900/70 px-2.5 py-1.5">
                    <span className="font-semibold text-white">{a.shortLabel}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      ref={containerRef}
      id="project-evolution"
      aria-label="Project Evolution — The Wichita Residence 3D Architectural Dissection"
      className="relative h-[440vh] w-full bg-[#070A0F] md:h-[560vh]"
    >
      <div className="sticky top-0 h-[calc(100vh-5rem)] min-h-[580px] w-full overflow-hidden border-b border-slate-800/80 bg-[#070A0F]">
        {/* Three.js WebGL Stage */}
        <div ref={canvasHostRef} className="absolute inset-0 h-full w-full" />

        {/* Protective legibility scrim (stronger on mobile so HUD over limestone stays AAA) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070A0F]/95 via-[#070A0F]/55 via-45% to-[#070A0F]/45 md:via-[#070A0F]/20 md:via-30%"
        />

        {/* Stage 9 seamless obsidian transition veil */}
        <div
          data-evolution-veil="1"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#070A0F] opacity-0 transition-opacity duration-75"
        />

        {/* Top Bar HUD: Identity + Layer Explorer + Skip */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 p-3 sm:p-6">
          <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#070A0F]/75 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300 backdrop-blur-md sm:px-3.5 sm:py-1.5 sm:text-[11px]">
            <Sparkles size={11} />
            <span className="sm:hidden">Wichita Residence</span>
            <span className="hidden sm:inline">Project Evolution · The Wichita Residence</span>
            <span className="hidden text-slate-400 md:inline">· ~4,200 sq ft · 5 BD · 4.5 BA · 3-Car</span>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-expanded={drawerOpen}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#070A0F]/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-100 backdrop-blur-md transition-colors hover:border-amber-400/60 hover:text-white sm:px-3.5 sm:py-1.5 sm:text-[11px]"
            >
              <Layers size={12} className="text-amber-400" />
              <span>Layers (11)</span>
            </button>
            <button
              type="button"
              onClick={skipToOverview}
              className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-[#070A0F]/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-300 backdrop-blur-md transition-colors hover:border-blue-400/60 hover:text-white sm:px-3.5 sm:py-1.5 sm:text-[11px]"
            >
              <span>Skip</span>
              <ArrowDown size={12} />
            </button>
          </div>
        </div>

        {/* Optional Interactive 11-Assembly Visibility Drawer */}
        {drawerOpen && (
          <aside
            aria-label="Modular Residence Assemblies"
            className="absolute right-4 top-16 z-30 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-white/15 bg-[#070A0F]/92 p-4 shadow-2xl backdrop-blur-xl sm:right-6"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="text-[11px] font-black uppercase tracking-[0.18em] text-amber-300">
                11 Modular Assemblies
              </span>
              <button
                type="button"
                onClick={resetAllAssemblies}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-white"
              >
                <RotateCcw size={11} /> Reset
              </button>
            </div>
            <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {ASSEMBLIES.map((a) => {
                const isOn = visibility[a.id];
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setVisibility((prev) => ({ ...prev, [a.id]: !prev[a.id] }))}
                    aria-pressed={isOn}
                    className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                      isOn
                        ? "border-slate-700/80 bg-slate-900/90 text-slate-100"
                        : "border-slate-800/60 bg-slate-950/60 text-slate-500"
                    }`}
                  >
                    <span className="truncate pr-2 font-medium">{a.label}</span>
                    {isOn ? (
                      <Eye size={13} className="shrink-0 text-blue-400" />
                    ) : (
                      <EyeOff size={13} className="shrink-0 text-slate-600" />
                    )}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[10px] leading-relaxed text-slate-400">
              Architectural concept model. Illustrative construction assemblies; not professional engineering certification.
            </p>
          </aside>
        )}

        {/* Bottom Cinematic Editorial Overlay + 9-Stage Progress Rail */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <div className="grid items-end gap-5 lg:grid-cols-[1.25fr_.75fr]">
              <div className="max-w-2xl">
                <div className="text-[11px] font-black uppercase tracking-[0.22em] text-amber-300">
                  {activeStage.kicker}
                </div>
                <h1 className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                  {activeStage.title}
                </h1>
                <p className="mt-2.5 text-xs leading-relaxed text-slate-200 sm:text-sm lg:text-base">
                  {activeStage.subtitle}
                </p>
                <div className="pointer-events-auto mt-4 flex flex-wrap items-center gap-2.5">
                  <Link
                    href="/sell"
                    className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-[11px] font-black uppercase tracking-wider text-slate-950 shadow-lg transition-colors hover:bg-amber-400"
                  >
                    <span>Get My Preliminary Offer</span>
                    <ArrowRight size={13} />
                  </Link>
                  <Link
                    href="/invest"
                    className="inline-flex items-center gap-2 rounded-xl border border-blue-400/40 bg-blue-950/75 px-4 py-2.5 text-[11px] font-bold uppercase tracking-wider text-blue-100 backdrop-blur-md transition-colors hover:bg-blue-900/80"
                  >
                    <span>Explore Investor Services</span>
                  </Link>
                </div>
              </div>

              {/* 9-Stage Scroll Progress & Direct Stage Jump Rail */}
              <div className="pointer-events-auto flex flex-col items-start gap-2 pb-12 lg:items-end lg:pb-14">
                <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Architectural dissection stages">
                  {EVOLUTION_STAGES.map((st) => {
                    const isActive = st.index === activeStage.index;
                    return (
                      <button
                        key={st.index}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        title={st.title}
                        onClick={() => jumpToStage(st.start)}
                        className={`h-7 min-w-[28px] rounded-full border px-2 text-[10px] font-bold transition-all ${
                          isActive
                            ? "border-amber-400 bg-amber-400 text-slate-950"
                            : "border-white/15 bg-[#070A0F]/70 text-slate-300 hover:border-white/40 hover:text-white"
                        }`}
                      >
                        0{st.index}
                      </button>
                    );
                  })}
                </div>
                <div className="flex w-full max-w-xs items-center gap-3">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 via-blue-400 to-white transition-all duration-75"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] text-slate-300">{progressPct}%</span>
                </div>
                <p className="text-[10px] text-slate-400">
                  Scroll to dissect from golden-hour facade to foundation · Reversible · Concept visualization
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
