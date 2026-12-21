export type AssemblyId =
  | "roofing"
  | "cladding"
  | "glazing"
  | "framing"
  | "mep"
  | "hvac"
  | "interiors"
  | "furnishings"
  | "basement"
  | "foundation"
  | "landscaping";

export interface AssemblyMeta {
  id: AssemblyId;
  label: string;
  shortLabel: string;
  category: "Envelope" | "Structure" | "Systems" | "Interior" | "Substructure" | "Site";
  explodedOffset: [number, number, number];
  explodedRot: [number, number, number];
}

export const ASSEMBLIES: AssemblyMeta[] = [
  { id: "roofing", label: "Roofing & Roof Structure", shortLabel: "Roofing", category: "Envelope", explodedOffset: [0, 5.4, 0], explodedRot: [-0.035, 0, 0.015] },
  { id: "cladding", label: "Exterior Cladding & Insulation", shortLabel: "Cladding", category: "Envelope", explodedOffset: [0, 1.9, 3.6], explodedRot: [0, 0.02, 0] },
  { id: "glazing", label: "Windows & Doors", shortLabel: "Glazing", category: "Envelope", explodedOffset: [0, 1.3, 5.2], explodedRot: [0, 0, 0] },
  { id: "framing", label: "Structural Framing", shortLabel: "Framing", category: "Structure", explodedOffset: [0, 2.8, -1.8], explodedRot: [0, -0.015, 0] },
  { id: "mep", label: "Electrical & Plumbing Systems", shortLabel: "MEP", category: "Systems", explodedOffset: [-3.4, 1.5, -0.4], explodedRot: [0, 0, 0] },
  { id: "hvac", label: "HVAC & Ductwork", shortLabel: "HVAC", category: "Systems", explodedOffset: [3.2, 0.9, -2.4], explodedRot: [0, 0, 0] },
  { id: "interiors", label: "Interior Finishes", shortLabel: "Interiors", category: "Interior", explodedOffset: [0, 0.85, 0], explodedRot: [0, 0, 0] },
  { id: "furnishings", label: "Furnishings & Cabinetry", shortLabel: "Furnishings", category: "Interior", explodedOffset: [0, 0.25, 1.35], explodedRot: [0, 0, 0] },
  { id: "basement", label: "Finished Basement", shortLabel: "Basement", category: "Substructure", explodedOffset: [0, -2.1, 0], explodedRot: [0, 0, 0] },
  { id: "foundation", label: "Concrete Foundation & Footings", shortLabel: "Foundation", category: "Substructure", explodedOffset: [0, -4.4, 0], explodedRot: [0, 0, 0] },
  { id: "landscaping", label: "Landscaping & Exterior Lighting", shortLabel: "Landscaping", category: "Site", explodedOffset: [0, -8.15, 0], explodedRot: [0, 0, 0] },
];

export interface StageDescriptor {
  index: number;
  start: number;
  end: number;
  kicker: string;
  title: string;
  subtitle: string;
  focusLayers: AssemblyId[];
}

export const EVOLUTION_STAGES: StageDescriptor[] = [
  {
    index: 1,
    start: 0.0,
    end: 0.12,
    kicker: "STAGE 01 · GOLDEN HOUR ARRIVAL",
    title: "The Wichita Residence",
    subtitle: "An illustrative 4,200 sq ft prairie home in Kansas limestone, cedar and glass. Five bedrooms, four-and-a-half baths and a three-car garage.",
    focusLayers: ["roofing", "cladding", "glazing", "landscaping"],
  },
  {
    index: 2,
    start: 0.12,
    end: 0.24,
    kicker: "STAGE 02 · ORBITAL RECONNAISSANCE",
    title: "Massing, Overhangs & Proportion",
    subtitle: "Deep cantilevered cedar eaves, grounded limestone piers, and a 3-car garage wing engineered for Midwest climate and curb authority.",
    focusLayers: ["roofing", "cladding", "glazing"],
  },
  {
    index: 3,
    start: 0.24,
    end: 0.38,
    kicker: "STAGE 03 · ENVELOPE DISSECTION",
    title: "Roof Lift & Cladding Separation",
    subtitle: "Standing-seam hipped roof assemblies elevate as limestone masonry, cedar siding, continuous insulation, and architectural glazing separate cleanly.",
    focusLayers: ["roofing", "cladding", "glazing", "framing"],
  },
  {
    index: 4,
    start: 0.38,
    end: 0.54,
    kicker: "STAGE 04 · SYSTEMS & INTERIORS",
    title: "Framing, MEP, HVAC & Furnished Living",
    subtitle: "Hybrid steel-and-timber framing, copper/PEX plumbing, electrical conduit, and galvanized HVAC trunks reveal how value lives behind the drywall.",
    focusLayers: ["framing", "mep", "hvac", "interiors", "furnishings"],
  },
  {
    index: 5,
    start: 0.54,
    end: 0.68,
    kicker: "STAGE 05 · BELOW-GRADE INTELLIGENCE",
    title: "Finished Basement & Concrete Footings",
    subtitle: "The landscape drops away to reveal the lower-level lounge, guest suite, poured concrete walls and strip footings.",
    focusLayers: ["basement", "foundation", "hvac"],
  },
  {
    index: 6,
    start: 0.68,
    end: 0.8,
    kicker: "STAGE 06 · ARCHITECTURAL SYMPHONY",
    title: "Every Layer. Underwritten to the Footing.",
    subtitle: "All eleven residential assemblies suspended in a coherent architectural composition — demonstrating how OCG evaluates real estate from soil to ridge.",
    focusLayers: ["roofing", "cladding", "glazing", "framing", "mep", "hvac", "interiors", "furnishings", "basement", "foundation", "landscaping"],
  },
  {
    index: 7,
    start: 0.8,
    end: 0.89,
    kicker: "STAGE 07 · MATERIAL FOCUS",
    title: "Kansas Limestone — Grounded in Wichita",
    subtitle: "A single split-face Kansas limestone architectural panel detaches and accelerates toward the lens, anchoring craft to market intelligence.",
    focusLayers: ["cladding"],
  },
  {
    index: 8,
    start: 0.89,
    end: 0.96,
    kicker: "STAGE 08 · SURFACE TRANSITION",
    title: "From Physical Matter to Acquisition Intelligence",
    subtitle: "Transitioning through the limestone surface into a controlled mineral & light particle field.",
    focusLayers: ["cladding"],
  },
  {
    index: 9,
    start: 0.96,
    end: 1.0,
    kicker: "STAGE 09 · ENTER OCG ICT",
    title: "Acquire Intelligently. Transform Strategically.",
    subtitle: "Seamlessly entering The OC Group's Wichita real estate investment, acquisition, and property review platform.",
    focusLayers: [],
  },
];

function clamp01(v: number) {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number) {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export interface ChoreographyState {
  stage: StageDescriptor;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  cameraFov: number;
  assemblyFactors: Record<AssemblyId, number>;
  heroPanelPull: number; // 0 = seated in cladding, 1 = filling viewport face-on
  heroPanelOpacity: number;
  bangProgress: number; // 0 = inactive, 0..1 = controlled cinematic particle burst
  sceneRevealFade: number; // 0 = full 3D canvas, 1 = seamless obsidian reveal into next section
  interiorGlow: number;
}

export function evaluateChoreography(rawProgress: number, isMobile: boolean, state?: ChoreographyState): ChoreographyState {
  const p = clamp01(rawProgress);

  let stage = EVOLUTION_STAGES[EVOLUTION_STAGES.length - 1];
  for (const s of EVOLUTION_STAGES) {
    if (p >= s.start && p <= s.end) {
      stage = s;
      break;
    }
  }

  // Camera orbital choreography (deterministic, continuous, reversible)
  const distScale = isMobile ? lerp(1.69, 1.48, smoothstep(0.18, 0.65, p)) : 1;

  // Stage 1: Approach from front-left golden hour angle
  // Stage 2: Smooth 65° orbital reconnaissance to front-right
  // Stage 3-4: Elevate & widen to read lifted roof, framing, MEP, interiors
  // Stage 5: Sweep around to rear-left and dip slightly to expose finished basement & footings
  // Stage 6: Hero axonometric high-angle symphony showing all 11 assemblies
  // Stage 7-9: Lock on front-right limestone pier axis for panel acceleration & BANG
  let angle = lerp(-0.52, -0.34, smoothstep(0.0, 0.12, p));
  angle = lerp(angle, 0.62, smoothstep(0.12, 0.26, p));
  angle = lerp(angle, 1.38, smoothstep(0.26, 0.48, p));
  angle = lerp(angle, 2.18, smoothstep(0.48, 0.60, p));
  angle = lerp(angle, 0.54, smoothstep(0.60, 0.79, p));
  angle = lerp(angle, 0.24, smoothstep(0.8, 0.9, p));

  let radius = lerp(34.0, 26.5, smoothstep(0.0, 0.12, p));
  radius = lerp(radius, 25.0, smoothstep(0.12, 0.26, p));
  radius = lerp(radius, 30.5, smoothstep(0.26, 0.54, p));
  radius = lerp(radius, 45.5, smoothstep(0.47, 0.72, p));
  radius = lerp(radius, 27.0, smoothstep(0.78, 0.89, p));
  radius *= distScale;

  let height = lerp(7.2, 6.4, smoothstep(0.0, 0.12, p));
  height = lerp(height, 8.8, smoothstep(0.12, 0.34, p));
  height = lerp(height, 12.2, smoothstep(0.34, 0.52, p));
  height = lerp(height, 5.2, smoothstep(0.52, 0.66, p));
  height = lerp(height, 15.6, smoothstep(0.60, 0.74, p));
  height = lerp(height, 7.6, smoothstep(0.8, 0.89, p));

  let targetY = lerp(2.6, 2.8, smoothstep(0.0, 0.24, p));
  targetY = lerp(targetY, 3.8, smoothstep(0.24, 0.48, p));
  targetY = lerp(targetY, -0.6, smoothstep(0.48, 0.66, p));
  targetY = lerp(targetY, 4.05, smoothstep(0.60, 0.74, p));
  targetY = lerp(targetY, 2.5, smoothstep(0.8, 0.9, p));

  const cameraPos = state?.cameraPos ?? [0, 0, 0];
  cameraPos[0] = Math.sin(angle) * radius;
  cameraPos[1] = height;
  cameraPos[2] = Math.cos(angle) * radius;
  const cameraTarget = state?.cameraTarget ?? [0, 0, 0];
  cameraTarget[1] = isMobile ? targetY - 2.85 : targetY;
  const cameraFov = isMobile ? 48 : 38;

  // Progressive assembly separation factors (0 = assembled, 1 = exploded symphony)
  const roofLift = smoothstep(0.23, 0.37, p);
  const claddingSep = smoothstep(0.27, 0.41, p);
  const glazingSep = smoothstep(0.26, 0.4, p);
  const framingSep = smoothstep(0.36, 0.51, p);
  const mepSep = smoothstep(0.4, 0.55, p);
  const hvacSep = smoothstep(0.42, 0.56, p);
  const interiorSep = smoothstep(0.44, 0.58, p);
  const furnishSep = smoothstep(0.46, 0.6, p);
  const basementSep = smoothstep(0.54, 0.68, p);
  const foundationSep = smoothstep(0.56, 0.7, p);
  const landscapeDrop = smoothstep(0.47, 0.64, p);

  const assemblyFactors = state?.assemblyFactors ?? {} as Record<AssemblyId, number>;
  assemblyFactors.roofing = roofLift;
  assemblyFactors.cladding = claddingSep;
  assemblyFactors.glazing = glazingSep;
  assemblyFactors.framing = framingSep;
  assemblyFactors.mep = mepSep;
  assemblyFactors.hvac = hvacSep;
  assemblyFactors.interiors = interiorSep;
  assemblyFactors.furnishings = furnishSep;
  assemblyFactors.basement = basementSep;
  assemblyFactors.foundation = foundationSep;
  assemblyFactors.landscaping = landscapeDrop;

  // Stage 7: Hero limestone panel detaches and accelerates toward camera
  const heroPanelPull = smoothstep(0.79, 0.895, p);

  // Stage 8: Panel dissolves into controlled mineral & golden-hour particle BANG
  const bangProgress = smoothstep(0.885, 0.975, p);
  const heroPanelOpacity = 1 - smoothstep(0.885, 0.915, p);

  // Stage 9: Seamless fade to OCG ICT obsidian #070A0F
  const sceneRevealFade = smoothstep(0.955, 1.0, p);

  // Warm interior illumination rises as exterior separates
  const interiorGlow = lerp(1.15, 2.35, smoothstep(0.24, 0.55, p));

  if (state) {
    state.stage = stage;
    state.cameraFov = cameraFov;
    state.heroPanelPull = heroPanelPull;
    state.heroPanelOpacity = heroPanelOpacity;
    state.bangProgress = bangProgress;
    state.sceneRevealFade = sceneRevealFade;
    state.interiorGlow = interiorGlow;
    return state;
  }

  return {
    stage,
    cameraPos,
    cameraTarget,
    cameraFov,
    assemblyFactors,
    heroPanelPull,
    heroPanelOpacity,
    bangProgress,
    sceneRevealFade,
    interiorGlow,
  };
}
