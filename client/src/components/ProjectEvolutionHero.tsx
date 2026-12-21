import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Link } from "wouter";
import {
  ArrowDown,
  ArrowRight,
  Eye,
  EyeOff,
  Layers,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import {
  ASSEMBLIES,
  EVOLUTION_STAGES,
  type AssemblyId,
} from "@/evolution/choreography";

type EvolutionEngine = ReturnType<
  typeof import("@/evolution/evolutionEngine").mountEvolution
>;

const RENDER_ROOT = "/images/hero/wichita/";
const HERO_POSTER = "/images/hero/wichita-residence-poster.jpg";

function handleHeroImageError(event: React.SyntheticEvent<HTMLImageElement>) {
  const image = event.currentTarget;
  if (image.getAttribute("src") !== HERO_POSTER) image.src = HERO_POSTER;
}

const HERO_RENDER = RENDER_ROOT + "golden-hour.webp";
const STAGE_RENDERS = [
  HERO_RENDER,
  HERO_RENDER,
  RENDER_ROOT + "exploded.webp",
  RENDER_ROOT + "great-room.webp",
  RENDER_ROOT + "exploded.webp",
  RENDER_ROOT + "exploded.webp",
  RENDER_ROOT + "limestone.webp",
  RENDER_ROOT + "limestone.webp",
  RENDER_ROOT + "reconstructed.webp",
];

export function ProjectEvolutionHero() {
  const containerRef = useRef<HTMLElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);

  const veilRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<EvolutionEngine | null>(null);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );
  const [forceInteractive, setForceInteractive] = useState(false);
  const [modelMode, setModelMode] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeStageIdx, setActiveStageIdx] = useState(1);
  const [progressPct, setProgressPct] = useState(0);
  const [visibility, setVisibility] = useState<Record<AssemblyId, boolean>>(
    () => {
      const init = {} as Record<AssemblyId, boolean>;
      ASSEMBLIES.forEach(a => {
        init[a.id] = true;
      });
      return init;
    }
  );

  const visibilityRef = useRef(visibility);
  useEffect(() => {
    visibilityRef.current = visibility;
    engineRef.current?.redraw();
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

  const showFallback = failed || (reducedMotion && !forceInteractive);

  useEffect(() => {
    const host = canvasHostRef.current;
    const section = containerRef.current;
    const veil = veilRef.current;
    if (showFallback || !modelMode || !host || !section || !veil) return;
    let cancelled = false;
    setReady(false);
    void import("@/evolution/evolutionEngine")
      .then(({ mountEvolution }) => {
        if (cancelled) return;
        engineRef.current = mountEvolution({
          host,
          section,
          veil,
          getVisibility: () => visibilityRef.current,
          onStage: setActiveStageIdx,
          onProgress: setProgressPct,
          onReady: setReady,
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      engineRef.current?.dispose();
      engineRef.current = null;
    };
  }, [modelMode, showFallback]);

  useEffect(() => {
    const host = canvasHostRef.current;
    const section = containerRef.current;
    const sticky = host?.parentElement;
    if (showFallback || modelMode || !host || !section || !sticky) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const top = parseFloat(getComputedStyle(sticky).top) || 0;
      const distance = Math.max(1, section.offsetHeight - host.clientHeight);
      const progress = Math.max(
        0,
        Math.min(1, (top - section.getBoundingClientRect().top) / distance)
      );
      const stage =
        EVOLUTION_STAGES.find(item => progress <= item.end) ??
        EVOLUTION_STAGES[0];
      setActiveStageIdx(stage.index);
      setProgressPct(Math.round(progress * 100));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [modelMode, showFallback]);

  const openModel = () => {
    setForceInteractive(true);
    setModelMode(true);
  };

  const toggleMode = () => {
    setReady(false);
    setDrawerOpen(false);
    if (modelMode) setModelMode(false);
    else openModel();
  };

  const jumpToStage = (stageStart: number) => {
    const el = containerRef.current;
    const sticky = canvasHostRef.current?.parentElement;
    if (!el || !sticky) return;
    const scrollable = Math.max(
      1,
      el.offsetHeight -
        (canvasHostRef.current?.clientHeight ?? window.innerHeight)
    );
    const targetY =
      el.getBoundingClientRect().top +
      window.scrollY -
      (parseFloat(getComputedStyle(sticky).top) || 0) +
      scrollable * Math.min(0.99, stageStart + 0.03);
    window.scrollTo({
      top: targetY,
      behavior: reducedMotion ? "instant" : "smooth",
    });
  };

  const skipToOverview = () => {
    const nextEl = document.getElementById("ocg-ict-overview");
    if (nextEl) {
      nextEl.focus({ preventScroll: true });
      nextEl.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth" });
    }
  };

  const resetAllAssemblies = () => {
    const allTrue = {} as Record<AssemblyId, boolean>;
    ASSEMBLIES.forEach(a => {
      allTrue[a.id] = true;
    });
    setVisibility(allTrue);
  };

  const activeStage =
    EVOLUTION_STAGES[activeStageIdx - 1] || EVOLUTION_STAGES[0];

  if (showFallback) {
    return (
      <section
        id="project-evolution"
        tabIndex={-1}
        aria-label="Project Evolution — The Wichita Residence"
        className="scroll-mt-20 relative overflow-hidden border-b border-slate-800 bg-[#070A0F] py-16 text-slate-100"
      >
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_.9fr]">
            <div>
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-400/35 bg-amber-950/50 px-3.5 py-1 text-[11px] font-bold uppercase tracking-[0.18em] text-amber-300">
                <Sparkles size={12} />
                <span>Project Evolution · The Wichita Residence</span>
              </div>
              <h2 className="text-4xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl">
                The Wichita Residence
              </h2>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
                An illustrative 4,200-square-foot prairie residence with five
                bedrooms, four-and-a-half baths, a three-car garage and a
                finished basement. Explore eleven assemblies from limestone
                cladding to concrete footings.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {!failed && (
                  <button
                    type="button"
                    onClick={openModel}
                    className="rounded-xl bg-amber-500 px-5 py-3 text-xs font-black uppercase tracking-wider text-slate-950 hover:bg-amber-400"
                  >
                    Explore the interactive model
                  </button>
                )}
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
                src={HERO_RENDER}
                onError={handleHeroImageError}
                loading="lazy"
                alt="Architectural rendering of the Wichita Residence concept"
                className="aspect-[16/10] w-full object-cover"
              />
              <ul
                aria-label="Architectural assemblies"
                className="flex flex-wrap gap-x-4 gap-y-2 border-t border-white/10 px-5 py-4 text-xs text-slate-300"
              >
                {ASSEMBLIES.map(assembly => (
                  <li key={assembly.id}>{assembly.shortLabel}</li>
                ))}
              </ul>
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
        tabIndex={-1}
      aria-label="Project Evolution — The Wichita Residence 3D Architectural Dissection"
      className="scroll-mt-20 relative h-[440svh] w-full bg-[#070A0F] md:h-[560vh]"
    >
      <div className="sticky top-20 h-[calc(100svh-5rem)] w-full overflow-hidden border-b border-slate-800/80 bg-[#070A0F]">
        {/* Three.js WebGL Stage */}
        {(!modelMode || !ready) && (
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden">
            <AnimatePresence initial={false}>
              <motion.img
                key={STAGE_RENDERS[activeStage.index - 1]}
                src={STAGE_RENDERS[activeStage.index - 1]}
                onError={handleHeroImageError}
                loading="lazy"
                alt=""
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.42 }}
                className="absolute inset-x-0 top-[8%] h-[44%] w-full object-cover max-sm:[mask-image:linear-gradient(black_80%,transparent)] sm:inset-0 sm:h-full"
              />
            </AnimatePresence>
          </div>
        )}
        <div
          ref={canvasHostRef}
          className="absolute inset-0 h-full w-full"
          style={{ visibility: modelMode && ready ? "visible" : "hidden" }}
        />

        {/* Protective legibility scrim (stronger on mobile so HUD over limestone stays AAA) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070A0F] via-[#070A0F]/30 via-42% to-[#070A0F]/15 sm:from-[#070A0F]/95 sm:via-[#070A0F]/45 sm:to-[#070A0F]/45 md:via-[#070A0F]/20 md:via-30%"
        />

        {/* Stage 9 seamless obsidian transition veil */}
        <div
          ref={veilRef}
          data-evolution-veil="1"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#070A0F] opacity-0"
        />

        {/* Top Bar HUD: Identity + Layer Explorer + Skip */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-wrap items-center justify-between gap-2 p-3 sm:p-6">
          <div
            className={`pointer-events-auto ${modelMode ? "hidden sm:inline-flex" : "inline-flex"} items-center gap-1.5 rounded-full border border-white/15 bg-[#070A0F]/75 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-amber-300 backdrop-blur-md sm:px-3.5 sm:py-1.5 sm:text-[11px]`}
          >
            <Sparkles size={11} />
            <span className="sm:hidden">Wichita Residence</span>
            <span className="hidden sm:inline">
              Project Evolution · The Wichita Residence
            </span>
            <span className="hidden text-slate-400 md:inline">
              · ~4,200 sq ft · 5 BD · 4.5 BA · 3-Car
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={toggleMode}
              aria-label={
                modelMode
                  ? "Show rendered views"
                  : "Explore the interactive model"
              }
              className="min-h-7 rounded-full border border-amber-300/35 bg-[#070A0F]/90 px-2.5 text-[10px] font-bold uppercase tracking-wider text-amber-200 hover:border-amber-300/70 sm:px-3.5"
            >
              {modelMode ? "Rendered views" : "3D model"}
            </button>
            {modelMode && (
              <button
                type="button"
                onClick={() => setDrawerOpen(v => !v)}
                aria-expanded={drawerOpen}
                aria-controls="evolution-assemblies"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-[#070A0F]/80 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-100 backdrop-blur-md transition-colors hover:border-amber-400/60 hover:text-white sm:px-3.5 sm:py-1.5 sm:text-[11px]"
              >
                <Layers size={12} className="text-amber-400" />
                <span>Layers (11)</span>
              </button>
            )}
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
        <aside
          hidden={!drawerOpen}
          id="evolution-assemblies"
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
          <div className="max-h-[min(18rem,45svh)] space-y-1.5 overflow-y-auto pr-1">
            {ASSEMBLIES.map(a => {
              const isOn = visibility[a.id];
              return (
                <button
                  key={a.id}
                  type="button"
                  onClick={() =>
                    setVisibility(prev => ({ ...prev, [a.id]: !prev[a.id] }))
                  }
                  aria-pressed={isOn}
                  className={`flex w-full items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                    isOn
                      ? "border-slate-700/80 bg-slate-900/90 text-slate-100"
                      : "border-slate-800/60 bg-slate-950/60 text-slate-300"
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
            Architectural concept model. Illustrative construction assemblies;
            not professional engineering certification.
          </p>
        </aside>

        {/* Bottom Cinematic Editorial Overlay + 9-Stage Progress Rail */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 p-4 sm:p-6 lg:p-8">
          <div className="mx-auto max-w-7xl">
            <div className="grid items-end gap-5 lg:grid-cols-[1.25fr_.75fr]">
              <div className="max-w-2xl">
                <div className="text-[11px] font-black uppercase tracking-[0.22em] text-amber-300">
                  {activeStage.kicker}
                </div>
                <h2 className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                  {activeStage.title}
                </h2>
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
                <div
                  className="flex flex-wrap items-center gap-1"
                  role="group"
                  aria-label="Architectural dissection stages"
                >
                  {EVOLUTION_STAGES.map(st => {
                    const isActive = st.index === activeStage.index;
                    return (
                      <button
                        key={st.index}
                        type="button"
                        aria-current={isActive ? "step" : undefined}
                        aria-label={st.title}
                        title={st.title}
                        onClick={() => jumpToStage(st.start)}
                        className={`h-9 min-w-[32px] sm:min-w-9 rounded-full border px-2 text-[10px] font-bold transition-all ${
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
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 via-blue-400 to-white transition-[width] duration-75 motion-reduce:transition-none"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <span className="font-mono text-[11px] text-slate-300">
                    {progressPct}%
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">
                  {modelMode
                    ? "Interactive concept model"
                    : "Architectural renders · Scroll to explore"}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
