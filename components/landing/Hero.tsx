// Hero: clean full-bleed photo banner with a semi-transparent tri-color overlay.
// The photo stays clearly visible behind the "باشگاه آوا" title.
// Server component — static content, no interactivity.
import Image from "next/image";

// Served locally from /public/images — no external URLs (loads fine in Iran).
const HERO_IMAGE = "/images/hero-ava.jpeg";

export default function Hero() {
  return (
    <section
      className="relative min-h-[70vh] w-full overflow-hidden sm:min-h-[80vh] lg:min-h-[90vh]"
      aria-labelledby="hero-title"
    >
      {/* Full-bleed background photo (locally served, unoptimized) */}
      <Image
        src={HERO_IMAGE}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />

      {/* Semi-transparent overlay — the photo stays clearly visible:
          navy tint with turquoise & crimson accents */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[#0A192F]/40"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-tl from-[#0A192F]/50 via-transparent to-[#881337]/20"
      />
      {/* Soft radial vignette to lift the title area without hiding the photo */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(10,25,47,0.35)_0%,transparent_65%)]"
      />
      {/* Subtle turquoise glow accent */}
      <div
        aria-hidden
        className="absolute -bottom-24 -left-24 hidden h-72 w-72 rounded-full bg-[#06B6D4]/15 blur-3xl sm:block"
      />

      {/* Content */}
      <div className="relative z-10 flex min-h-[70vh] flex-col items-center justify-center px-6 text-center sm:min-h-[80vh] lg:min-h-[90vh]">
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
