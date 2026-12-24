export default function Hero() {
  return (
    <section
      aria-label="معرفی باشگاه آوا"
      className="relative flex min-h-[calc(100svh-4rem)] w-full items-center justify-center overflow-hidden bg-[#0A192F] px-3 py-16 text-white sm:px-6 sm:py-20"
    >
      {/* عکس روشن کوه و دریاچه - asset محلی از پوشه public/images بدون فیلترشکن */}
      {/* eslint-disable-next-line @next/next/no-img-element -- same-origin asset; <Image> needs width config and adds sharp dep on Pages */}
      <img
        src="/images/hero-nature-bright.jpg"
        alt="منظره روشن کوه و دریاچه اطراف باشگاه آوا"
        width={1344}
        height={756}
        fetchPriority="high"
        decoding="async"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"
      />

      {/* فقط عنوان باشگاه آوا با فونت تمیز - شیشه‌ای سبک و روشن */}
      <div className="relative z-20 mx-4 flex max-w-full flex-col items-center justify-center rounded-3xl border border-white/40 bg-white/20 px-5 py-7 text-center shadow-lg backdrop-blur-md sm:px-10 sm:py-8">
        <span className="mb-3 h-1 w-14 rounded-full bg-gradient-to-r from-[#06B6D4] via-white to-[#0E7490]" />
        <h1 className="font-sans text-3xl font-extrabold tracking-tight text-white drop-shadow-[0_2px_10px_rgba(10,25,47,0.65)] sm:text-6xl">
          باشگاه آوا
        </h1>
      </div>
    </section>
  );
}