// Hero: clean full-bleed photo banner with a semi-transparent tri-color overlay.
// Plain <img> (not next/image) — nothing can intercept or transform the src,
// and Cloudflare Pages serves it directly as a static asset.
// Server component — static content, no interactivity.

// Served locally from /public/images — no external URLs (loads fine in Iran).
const HERO_IMAGE = "/images/hero-ava.jpeg";

export default function Hero() {
  return (
    <section
      className="relative min-h-[70vh] w-full overflow-hidden sm:min-h-[80vh] lg:min-h-[90vh]"
      aria-labelledby="hero-title"
    >
      {/* Full-bleed background photo — z-0, absolutely positioned, covers the section */}
      <img
        src={HERO_IMAGE}
        alt="باشگاه آوا"
        className="absolute inset-0 z-0 h-full w-full object-cover object-center"
      />

      {/* Semi-transparent overlays — the photo stays clearly visible:
          navy tint + turquoise & crimson accents, all above the photo (z-[1]) */}
      <div
        aria-hidden
        className="absolute inset-0 z-[1] bg-[#0A192F]/40"
      />
      <div
        aria-hidden
        className="absolute inset-0 z-[1] bg-gradient-to-tl from-[#0A192F]/50 via-transparent to-[#881337]/20"
      />
      {/* Soft radial vignette to lift the title area without hiding the photo */}
      <div
        aria-hidden
        className="absolute inset-0 z-[1] bg-[radial-gradient(ellipse_at_center,rgba(10,25,47,0.35)_0%,transparent_65%)]"
      />
      {/* Subtle turquoise glow accent */}
      <div
        aria-hidden
        className="absolute -bottom-24 -left-24 z-[1] hidden h-72 w-72 rounded-full bg-[#06B6D4]/15 blur-3xl sm:block"
      />

      {/* Content — z-20, clearly above the photo and overlays */}
      <div className="relative z-20 flex min-h-[70vh] flex-col items-center justify-center px-6 text-center sm:min-h-[80vh] lg:min-h-[90vh]">
        <h1
          id="hero-title"
          className="font-bold leading-tight tracking-tight text-white [text-shadow:0_2px_12px_rgba(10,25,47,0.75),0_1px_3px_rgba(10,25,47,0.9)] text-5xl sm:text-6xl lg:text-7xl"
        >
          باشگاه آوا
        </h1>
      </div>
    </section>
  );
}
