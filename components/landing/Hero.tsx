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

      {/* Semi-transparent overlay — light enough that the photo is clearly visible:
          navy base with subtle turquoise & crimson accents */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[#0A192F]/45"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-tl from-[#0A192F]/55 via-transparent to-[#881337]/20"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0A192F]/60 to-transparent"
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
          className="text-5xl font-bold leading-tight text-white drop-shadow-lg sm:text-6xl lg:text-7xl"
        >
          باشگاه آوا
        </h1>
      </div>
    </section>
  );
}
