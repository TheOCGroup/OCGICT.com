/* ============================================================
   LENDER NETWORK PAGE — Dark Luxury "Investment Grade" Design
   Vetted lender cards: Lending ICT, Wildcat, EquityMax, Easy Street, LendingOne
   Lender partner application form
   ============================================================ */
import { useState } from "react";
import { submitLead } from "@/lib/leadIntake";
import { Link } from "wouter";


import { ArrowRight, X, Send, Shield, DollarSign, Clock, Zap } from "lucide-react";
import { toast } from "sonner";

const financingTypes = [
  { title: "Acquisition and renovation", description: "For properties that need work before resale or refinance. Review purchase terms, construction draws and the expected exit." },
  { title: "Short-term bridge financing", description: "For time-sensitive acquisitions. Review collateral, carrying costs, the repayment deadline and a backup exit." },
  { title: "Rental property financing", description: "For longer holds. Assess rents, operating expenses, reserves and debt service coverage." },
];

const lenderBenefits = [
  { icon: Shield, title: "Financing Fit", desc: "Compare lender requirements against the property condition, timeline and investment strategy." },
  { icon: DollarSign, title: "Structured Deals", desc: "We present deals that are already analyzed and structured — making lender review faster and more efficient." },
  { icon: Clock, title: "Fast Close Support", desc: "We prepare complete deal packages that support lenders' underwriting and enable faster closings." },
  { icon: Zap, title: "Warm Introductions", desc: "No cold outreach. We make warm introductions that come with context, deal analysis, and credibility." },
];

export default function LenderNetwork() {
  const [showPartnerForm, setShowPartnerForm] = useState(false);

  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState(false);

  const handlePartnerSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (sending) return;
    const data = new FormData(e.currentTarget);
    const fields = new URLSearchParams({ "form-name": "ocg-contact", role: "capital" });
    for (const field of ["name", "email", "phone", "message", "bot-field"]) {
      fields.set(field, String(data.get(field) ?? "").trim());
    }
    const details = Object.fromEntries(["company", "lenderType", "minAmount", "maxAmount"]
      .map(field => [field, String(data.get(field) ?? "").trim()]));
    fields.set("details", JSON.stringify(details));
    setSending(true);
    setSubmitError(false);
    try {
      await submitLead(fields);
      toast.success("Your lending partner application was recorded for review.");
      setShowPartnerForm(false);
    } catch {
      setSubmitError(true);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0d0d0d]">
      

      {/* ── PAGE HERO ── */}
      <section className="pt-32 pb-16 bg-[#111111]">
        <div className="container">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <span className="section-eyebrow">Capital Partners</span>
              <h1
                className="text-4xl md:text-5xl font-bold text-white leading-tight mt-3 mb-4"
                style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
              >
                Real Estate Financing
              </h1>
              <p className="text-white/55 text-base leading-relaxed">
                Explore financing for acquisition, renovation and rental investments. OCG can help you define the project scope and prepare for lender conversations.
              </p>
            </div>
            <button
              onClick={() => { setSubmitError(false); setShowPartnerForm(true); }}
              className="btn-ghost-gold flex-shrink-0"
            >
              Become a Lending Partner
            </button>
          </div>
        </div>
      </section>

      {/* ── HOW WE WORK WITH LENDERS ── */}
      <section className="py-16 bg-[#0d0d0d]">
        <div className="container">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-16">
            {lenderBenefits.map((b) => (
              <div key={b.title} className="card-luxury p-6 text-center">
                <div className="w-10 h-10 rounded-sm bg-[#3B3BFF]/10 flex items-center justify-center mx-auto mb-4">
                  <b.icon size={18} className="text-[#3B3BFF]" />
                </div>
                <h4 className="text-white font-semibold text-base mb-2" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
                  {b.title}
                </h4>
                <p className="text-white/45 text-xs leading-relaxed">{b.desc}</p>
              </div>
            ))}
          </div>

          <h2 className="section-title mb-6 text-3xl">Financing options</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {financingTypes.map(type => (
              <article key={type.title} className="card-luxury p-6">
                <h3 className="mb-3 text-xl font-semibold text-white">{type.title}</h3>
                <p className="text-sm leading-relaxed text-slate-300">{type.description}</p>
              </article>
            ))}
          </div>
          <Link href="/contact" className="btn-gold mt-7">Discuss financing with OCG <ArrowRight size={16} /></Link>
        </div>
      </section>

      {/* ── LENDER DISCLAIMER ── */}
      <section className="py-10 bg-[#111111]">
        <div className="container">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-white/25 text-xs leading-relaxed">
              <strong className="text-white/40">Disclaimer:</strong> The OC Group provides introductions to lending partners as a service to our clients. We do not act as a mortgage broker or lender. All lending terms, rates, and conditions are set by the individual lenders and are subject to change. All real estate investments involve risk. Please conduct your own due diligence before entering any financial arrangement.
            </p>
          </div>
        </div>
      </section>

      {/* ── BECOME A LENDER PARTNER CTA ── */}
      <section className="py-20 bg-[#0d0d0d]">
        <div className="container">
          <div className="card-luxury p-10 md:p-14 text-center max-w-3xl mx-auto">
            <span className="section-eyebrow">For Lenders</span>
            <h2 className="section-title text-3xl md:text-4xl mt-3 mb-5">
              Interested in Joining Our Network?
            </h2>
            <p className="section-subtitle max-w-xl mx-auto mb-8">
              We work with lenders who want access to pre-analyzed, well-structured deals in the Wichita market. If you're a private lender, hard money lender, or DSCR lender looking for quality deal flow, let's talk.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <button onClick={() => { setSubmitError(false); setShowPartnerForm(true); }} className="btn-gold">
                Apply as a Lending Partner <ArrowRight size={16} />
              </button>
              <Link href="/contact" className="btn-ghost-gold">
                Schedule a Call
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── LENDER PARTNER FORM MODAL ── */}
      {showPartnerForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto">
          <div className="bg-[#141414] border border-white/10 rounded-sm w-full max-w-lg p-8 relative my-8">
            <button
              type="button"
              aria-label="Close lending partner application"
              onClick={() => setShowPartnerForm(false)}
              className="absolute top-4 right-4 text-white/40 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
            <div className="mb-6">
              <div className="text-[#3B3BFF] text-xs font-semibold tracking-widest uppercase mb-1">Lender Partner Application</div>
              <h3 className="text-white font-bold text-2xl" style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}>
                Join Our Lending Network
              </h3>
              <p className="text-white/40 text-sm mt-1">Tell us about your lending program and we'll evaluate the fit.</p>
            </div>
            <form onSubmit={handlePartnerSubmit} className="flex flex-col gap-4">
              <input type="hidden" name="bot-field" value="" />
              {submitError && <p role="alert" className="text-sm text-amber-300">We couldn't confirm receipt. Try again or <a href="mailto:theocgroupict@gmail.com" className="underline">email OCG</a>.</p>}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="lender-name" className="text-white/50 text-xs mb-1.5 block">Name *</label>
                  <input id="lender-name" name="name" maxLength={180} required className="w-full bg-white/5 border border-white/10 rounded-sm px-4 py-2.5 text-sm text-white placeholder-white/25 focus:outline-none focus:border-[#3B3BFF]/50 transition-colors" placeholder="Your name" />
                </div>
                <div>
                  <label htmlFor="lender-company" className="text-white/50 text-xs mb-1.5 block">Company *</label>
                  <input id="lender-company" name="company" maxLength={200} required className="w-full bg-white/5 border border-white/10 rounded-sm px-4 py-2.5 text-sm text-white placeholder-white/25 focus:outline-none focus:border-[#3B3BFF]/50 transition-colors" placeholder="Lending Co." />
                </div>
              </div>
              <div>
                <label htmlFor="lender-email" className="text-white/50 text-xs mb-1.5 block">Email *</label>
                <input id="lender-email" name="email" maxLength={254} required type="email" className="w-full bg-white/5 border border-white/10 rounded-sm px-4 py-2.5 text-sm text-white placeholder-white/25 focus:outline-none focus:border-[#3B3BFF]/50 transition-colors" placeholder="lender@company.com" />
              </div>
              <div>
                <label htmlFor="lender-phone" className="text-white/50 text-xs mb-1.5 block">Phone *</label>
                <input id="lender-phone" name="phone" maxLength={60} required type="tel" className="w-full bg-white/5 border border-white/10 rounded-sm px-4 py-2.5 text-sm text-white placeholder-white/25 focus:outline-none focus:border-[#3B3BFF]/50 transition-colors" placeholder="720.620.9929" />
              </div>
              <div>
                <label htmlFor="lender-lenderType" className="text-white/50 text-xs mb-1.5 block">Lender Type *</label>
                <select id="lender-lenderType" name="lenderType" required className="w-full bg-white/5 border border-white/10 rounded-sm px-4 py-2.5 text-sm text-white focus:outline-none focus:border-[#3B3BFF]/50 transition-colors">
                  <option value="">Select type</option>
                  <option value="private">Private Lender</option>
                  <option value="hard-money">Hard Money Lender</option>
                  <option value="dscr">DSCR Lender</option>
                  <option value="bridge">Bridge Lender</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="lender-minAmount" className="text-white/50 text-xs mb-1.5 block">Min Loan Amount</label>
                  <input id="lender-minAmount" name="minAmount" maxLength={60} type="text" className="w-full bg-white/5 border border-white/10 rounded-sm px-4 py-2.5 text-sm text-white placeholder-white/25 focus:outline-none focus:border-[#3B3BFF]/50 transition-colors" placeholder="$50,000" />
                </div>
                <div>
                  <label htmlFor="lender-maxAmount" className="text-white/50 text-xs mb-1.5 block">Max Loan Amount</label>
                  <input id="lender-maxAmount" name="maxAmount" maxLength={60} type="text" className="w-full bg-white/5 border border-white/10 rounded-sm px-4 py-2.5 text-sm text-white placeholder-white/25 focus:outline-none focus:border-[#3B3BFF]/50 transition-colors" placeholder="$1,000,000" />
                </div>
              </div>
              <div>
                <label htmlFor="lender-message" className="text-white/50 text-xs mb-1.5 block">Lending Programs / Notes</label>
                <textarea id="lender-message" name="message" maxLength={3500} rows={3} className="w-full bg-white/5 border border-white/10 rounded-sm px-4 py-2.5 text-sm text-white placeholder-white/25 focus:outline-none focus:border-[#3B3BFF]/50 transition-colors resize-none" placeholder="Describe your lending programs, geographic focus, and any other relevant details..." />
              </div>
              <button type="submit" disabled={sending} className="btn-gold justify-center mt-2">
                {sending ? "Sending application…" : "Submit Application"} <Send size={15} />
              </button>
            </form>
          </div>
        </div>
      )}

      
    </div>
  );
}
