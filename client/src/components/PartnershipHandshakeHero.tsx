import React, { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Handshake, Play, RotateCcw } from "lucide-react";
import { Link } from "wouter";
import { mountHandshake, type HandshakeEngine } from "@/handshake/handshakeEngine";

const POSTER = "/images/hero/handshake-studio.png";
const POSTER_ALT = "Two hands meeting in a professional handshake in a studio";

export function PartnershipHandshakeHero() {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<HandshakeEngine | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const lastProgressUiRef = useRef(0);
  const [started, setStarted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [stillPreview, setStillPreview] = useState(false);
  const [progress, setProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(
    () =>
      typeof window !== "undefined" &&
      Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
  );

  useEffect(() => {
    const query = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    if (!query) return;
    const update = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    query.addEventListener?.("change", update);
    return () => query.removeEventListener?.("change", update);
  }, []);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      engineRef.current?.dispose();
      engineRef.current = null;
    },
    []
  );

  const explore = useCallback(async () => {
    if (loading || ready) return;
    const host = hostRef.current;
    if (!host) return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStarted(true);
    setLoading(true);
    setFailed(false);
    setStillPreview(false);
    try {
      const engine = await mountHandshake(host, {
        signal: controller.signal,
        onProgress: (value) => {
          const now = performance.now();
          if (now - lastProgressUiRef.current >= 100 || value === 1) {
            lastProgressUiRef.current = now;
            setProgress(value);
          }
        },
      });
      if (controller.signal.aborted) {
        engine.dispose();
        return;
      }
      engineRef.current?.dispose();
      engineRef.current = engine;
      setReady(true);
      setLoading(false);
      if (reducedMotion) {
        engine.setProgress(35 / 72);
        setProgress(35 / 72);
      } else {
        engine.setProgress(0);
      }
    } catch {
      if (!controller.signal.aborted) {
        setFailed(true);
        setLoading(false);
        setReady(false);
      }
    }
  }, [loading, ready, reducedMotion]);

  const play = () => engineRef.current?.play();
  const showGrip = () => {
    engineRef.current?.setProgress(35 / 72);
    setProgress(35 / 72);
    setStillPreview(false);
  };
  const setPosition = (value: string) => {
    const next = Number(value) / 1000;
    engineRef.current?.setProgress(next);
    setProgress(next);
  };

  return (
    <section
      id="partnership-handshake"
      aria-labelledby="partnership-handshake-title"
      className="relative overflow-hidden border-b border-[#d7d4ca] bg-[#f3efe7] text-[#19211d]"
    >
      <div className="pointer-events-none absolute -right-36 -top-40 h-[34rem] w-[34rem] rounded-full bg-[#8da6b7]/15 blur-3xl" />
      <div className="mx-auto grid min-h-[calc(100svh-5rem)] max-w-[1680px] items-center gap-8 px-5 py-9 sm:px-8 md:gap-10 md:py-12 lg:grid-cols-[minmax(0,.86fr)_minmax(0,1.14fr)] lg:px-12 xl:gap-16">
        <div className="relative z-10 mx-auto w-full max-w-[590px] lg:mx-0">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#9aa99d] bg-white/65 px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-[.18em] text-[#435347]">
            <Handshake size={13} aria-hidden="true" />
            <span>Partnership · Intelligence · Execution</span>
          </div>
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[.16em] text-[#435347]">
            OCG · Wichita, Kansas
          </p>
          <h1
            id="partnership-handshake-title"
            className="max-w-[13ch] text-[clamp(2.7rem,5.1vw,5.5rem)] font-semibold leading-[.96] tracking-[-.047em]"
            style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
          >
            ACQUIRE INTELLIGENTLY.
            <span className="mt-1 block text-[#315f8b]">TRANSFORM STRATEGICALLY.</span>
          </h1>
          <p className="mt-5 max-w-[43ch] text-sm leading-relaxed text-[#465249] sm:text-base">
            Strong partnerships begin with trust. OCG combines local property
            intelligence, disciplined underwriting, thoughtful design and
            human judgment to move each opportunity forward.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link
              href="/sell"
              className="inline-flex min-h-12 items-center gap-2 rounded-md bg-[#24382f] px-5 py-3 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[#314b3f] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#24382f]"
            >
              Sell your property <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <Link
              href="/invest"
              className="inline-flex min-h-12 items-center gap-2 border-b border-[#79847a] px-1 text-sm font-bold text-[#24382f] hover:border-[#19211d] focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              Investor services <ArrowDownRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[11px] font-medium text-[#526057]">
            <span>Wichita market knowledge</span>
            <span>Disciplined execution</span>
            <span>Human judgment</span>
          </div>
        </div>

        <figure
          aria-label="Partnership handshake"
          className="relative mx-auto w-full max-w-[920px] overflow-hidden rounded-[1.5rem] border border-[#24313c] bg-[#111923] shadow-[0_28px_80px_rgba(28,39,48,.22)] sm:rounded-[2rem]"
        >
          <div className="relative aspect-[1.18] min-h-[270px] w-full overflow-hidden sm:aspect-[1.42] sm:min-h-[390px] lg:aspect-[1.28] lg:min-h-[470px]">
            <div
              ref={hostRef}
              className="absolute inset-0"
              style={{ display: ready || loading ? "block" : "none" }}
            />
            {(!ready || failed || stillPreview) && (
              <img
                src={POSTER}
                alt={POSTER_ALT}
                width={1200}
                height={900}
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0b121a]/85 to-transparent" />
            <div className="absolute left-4 top-4 flex items-center gap-2 rounded-full border border-white/15 bg-[#0b121a]/65 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[.18em] text-[#e4d7c5] backdrop-blur sm:left-6 sm:top-6">
              <span className="h-1.5 w-1.5 rounded-full bg-[#d6ad78]" />
              A partnership in motion
            </div>
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-3 sm:bottom-6 sm:left-6 sm:right-6">
              <div className="max-w-[22rem] text-white">
                <p className="text-[9px] font-bold uppercase tracking-[.2em] text-[#d6ad78]">The OCG approach</p>
                <p className="mt-1 text-sm font-semibold tracking-wide sm:text-base">Trust. Intelligence. Execution.</p>
              </div>
              {!started && (
                <button
                  type="button"
                  onClick={explore}
                  className="pointer-events-auto inline-flex min-h-11 items-center gap-2 rounded-md bg-[#f1e8d9] px-4 py-2.5 text-[10px] font-black uppercase tracking-wider text-[#17222a] shadow-lg transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  <Play size={13} fill="currentColor" aria-hidden="true" />
                  Explore handshake
                </button>
              )}
              {loading && (
                <span className="rounded-md border border-white/20 bg-[#0b121a]/80 px-4 py-3 text-[10px] font-bold uppercase tracking-wider text-white">
                  Preparing interactive scene…
                </span>
              )}
              {failed && (
                <button
                  type="button"
                  onClick={() => {
                    setStillPreview(true);
                    setStarted(false);
                    setFailed(false);
                    setReady(false);
                    setLoading(false);
                  }}
                  className="pointer-events-auto inline-flex min-h-11 items-center gap-2 rounded-md border border-white/30 bg-[#0b121a]/80 px-4 py-2.5 text-[10px] font-bold uppercase tracking-wider text-white"
                >
                  <RotateCcw size={13} aria-hidden="true" />
                  Still preview
                </button>
              )}
            </div>
          </div>

          {ready && !failed && (
            <div className="flex flex-wrap items-center gap-3 border-t border-white/10 bg-[#0d151e] px-4 py-3 sm:px-6">
              {!reducedMotion ? (
                <button
                  type="button"
                  onClick={play}
                  className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#d6ad78] px-4 py-2 text-[10px] font-black uppercase tracking-wider text-[#18212a] hover:bg-[#e7c493]"
                >
                  <Play size={12} fill="currentColor" aria-hidden="true" />
                  Play handshake
                </button>
              ) : (
                <button
                  type="button"
                  onClick={showGrip}
                  className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#d6ad78] px-4 py-2 text-[10px] font-black uppercase tracking-wider text-[#18212a] hover:bg-[#e7c493]"
                >
                  Show grip
                </button>
              )}
              <label className="min-w-[150px] flex-1 text-[9px] font-bold uppercase tracking-wider text-[#c5cbd1]">
                Handshake position
                <input
                  aria-label="Handshake position"
                  type="range"
                  min="0"
                  max="1000"
                  step="1"
                  value={Math.round(progress * 1000)}
                  onChange={(event) => setPosition(event.target.value)}
                  className="mt-2 block w-full accent-[#d6ad78]"
                />
              </label>
              <span className="min-w-12 text-right font-mono text-[10px] text-[#aeb8c2]">
                {Math.round(progress * 100)}%
              </span>
            </div>
          )}
        </figure>
      </div>
    </section>
  );
}

export default PartnershipHandshakeHero;
