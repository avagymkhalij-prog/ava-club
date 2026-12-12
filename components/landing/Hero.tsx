// Hero: clean full-bleed image banner with dark tri-color overlay.
// Only the club name is rendered over the image — no text baked into the image.
// Server component — static content, no interactivity.
import Image from "next/image";

const HERO_IMAGE = "/images/trainers/IMG_5792.jpeg";

export default function Hero() {
  return (
    <section
      className="relative min-h-[70vh] w-full overflow-hidden sm:min-h-[80vh] lg:min-h-[90vh]"
      aria-labelledby="hero-title"
    >
      {/* Full-bleed background image (served locally, unoptimized) */}
      <Image
        src={HERO_IMAGE}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />

      {/* Dark overlay: navy base with turquoise & crimson tints */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[#0A192F]/70"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-tl from-[#0A192F]/85 via-transparent to-[#881337]/25"
      />
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#0A192F] to-transparent"
      />
      {/* Subtle turquoise glow accent */}
      <div
        aria-hidden
        className="absolute -bottom-24 -left-24 hidden h-72 w-72 rounded-full bg-[#06B6D4]/20 blur-3xl sm:block"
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
