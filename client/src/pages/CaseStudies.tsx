/* ============================================================
   CASE STUDIES PAGE — Dark Luxury "Investment Grade" Design
   Architectural concepts and development planning
   ============================================================ */
import { Link } from "wouter";


import { ArrowRight } from "lucide-react";

const HERO_BG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663555856344/hx6jrLuwt69Vu5ochy8VJ2/oc-hero-bg-k67M8rLAeDHYt7GGwCTNsM.webp";

const caseStudies = [
  {
    id: "college-hill-flip",
    strategy: "Renovation planning",
    title: "College Hill Craftsman",
    img: "/images/transformations/bungalow-concept-after.jpg",
    description: "A concept for restoring a Wichita bungalow. The scope starts with the roof, foundation and mechanical systems. Finish selections follow the historic character of the house and comparable properties in the neighborhood.",
  },
  {
    id: "wichita-residence",
    strategy: "Development planning",
    title: "The Wichita Residence",
    img: "/images/hero/wichita/exploded.webp",
    description: "Project Evolution uses a prairie-style residence concept to show how structure, glazing, roof systems and finishes fit together. The assembly views help identify decisions that affect scope and construction sequencing.",
  },
];

export default function CaseStudies() {
  return (
    <div className="min-h-screen bg-[#0d0d0d]">
      

      {/* ── PAGE HERO ── */}
      <section className="relative pt-32 pb-20 overflow-hidden">
        <div className="absolute inset-0">
          <img src={HERO_BG} alt="Investment property" className="w-full h-full object-cover opacity-15" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0d0d0d]/50 via-[#0d0d0d]/80 to-[#0d0d0d]" />
        </div>
        <div className="container relative z-10">
          <div className="max-w-3xl">
            <span className="section-eyebrow">Project Portfolio</span>
            <h1
              className="text-5xl md:text-6xl font-bold text-white leading-tight mt-3 mb-6"
              style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
            >
              Case Studies
            </h1>
            <p className="text-white/60 text-lg leading-relaxed max-w-2xl">
              Explore architectural concepts and see how OCG approaches renovation scope and development planning.
            </p>
          </div>
        </div>
      </section>

      {/* ── CASE STUDIES ── */}
      <section className="py-16 bg-[#0d0d0d]">
        <div className="container">
          <div className="flex flex-col gap-10">
            {caseStudies.map((cs) => (
              <article id={cs.id} key={cs.id} className="card-luxury grid scroll-mt-24 overflow-hidden lg:grid-cols-2">
                <img src={cs.img} alt={`Concept illustration of ${cs.title}`} loading="lazy" className="aspect-[16/10] h-full w-full object-cover" />
                <div className="flex flex-col justify-center p-8 sm:p-10">
                  <span className="text-xs font-semibold uppercase tracking-wider text-blue-300">{cs.strategy} · Concept study</span>
                  <h2 className="mt-3 text-3xl font-bold text-white" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}>{cs.title}</h2>
                  <p className="mt-4 max-w-prose text-sm leading-relaxed text-white/65">{cs.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── MORE COMING ── */}
      <section className="py-16 bg-[#111111]">
        <div className="container">
          <div className="text-center max-w-2xl mx-auto">
            <span className="section-eyebrow">Work with OCG</span>
            <h2 className="section-title text-3xl md:text-4xl mt-3 mb-4">
              Discuss Your Property or Investment
            </h2>
            <p className="section-subtitle mb-8">
              Tell us about your property, renovation goals or investment criteria.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <Link href="/contact" className="btn-gold">
                Contact OCG <ArrowRight size={16} />
              </Link>
              <Link href="/marketplace" className="btn-ghost-gold">
                View Current Deals
              </Link>
            </div>
          </div>
        </div>
      </section>

      
    </div>
  );
}
