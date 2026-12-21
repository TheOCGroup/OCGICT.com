import { useState } from "react";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { Link } from "wouter";

const image = {
  desktop: "/images/hero/editorial/prairie-residence.webp",
  mobile: "/images/hero/editorial/prairie-residence-mobile.webp",
  fallback: "/images/hero/wichita_hero_street.jpg",
};

export function EditorialHero() {
  const [fallback, setFallback] = useState(false);

  return (
    <section id="editorial-hero" aria-labelledby="editorial-title" className="bg-[#f3efe7] text-[#19211d]">
      <div className="mx-auto grid min-h-[calc(100svh-5rem)] max-w-[1680px] content-center items-center gap-7 px-5 pb-8 pt-8 sm:px-8 md:gap-8 md:py-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12 lg:px-12 lg:py-14 xl:gap-16">
        <div className="mx-auto w-full max-w-[720px] lg:mx-0 lg:max-w-[530px]">
          <p className="mb-3 text-[11px] font-bold uppercase tracking-[.16em] text-[#435347] sm:mb-5">
            Real estate in Wichita and South-Central Kansas
          </p>
          <h1 id="editorial-title" className="max-w-[12ch] text-[clamp(2.65rem,5.4vw,5.6rem)] font-semibold leading-[.98] tracking-[-.047em]" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
            Real estate with a plan.
          </h1>
          <p className="mt-4 max-w-[39ch] text-sm leading-relaxed text-[#465249] sm:mt-5 sm:text-base">
            We help property owners and investors evaluate acquisitions, plan renovations and decide what comes next.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 sm:mt-8">
            <Link href="/sell" className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[#24382f] px-4 py-2 text-sm font-bold text-white hover:bg-[#314b3f] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#24382f]">
              Sell your property <ArrowUpRight aria-hidden="true" size={16} />
            </Link>
            <Link href="/invest" className="inline-flex min-h-11 items-center border-b border-[#79847a] text-sm font-bold hover:border-[#19211d] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#24382f]">
              Investor services
            </Link>
          </div>
        </div>

        <figure className="mx-auto min-w-0 w-full max-w-[960px]">
          <picture className="block overflow-hidden bg-[#ded8ca]">
            {!fallback && <source media="(max-width: 639px)" srcSet={image.mobile} />}
            <img
              src={fallback ? image.fallback : image.desktop}
              alt={fallback ? "A residential street in Wichita" : "A prairie residence concept with limestone walls, timber siding and dark metal roofs"}
              width={1536}
              height={1024}
              fetchPriority="high"
              onError={() => setFallback(true)}
              className="aspect-[1.57] w-full object-cover sm:aspect-[1.5]"
            />
          </picture>
          <figcaption className="flex flex-wrap items-center justify-between gap-x-4 gap-y-0 border-b border-[#c6c7bb] text-xs text-[#465249]">
            <span className="py-2">{fallback ? "Wichita, Kansas" : "Kansas prairie residence · Concept illustration"}</span>
            <a href="#project-evolution" className="flex min-h-11 items-center gap-1.5 font-bold text-[#24382f] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
              Explore Project Evolution <ArrowDown aria-hidden="true" size={14} />
            </a>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
