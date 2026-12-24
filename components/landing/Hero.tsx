export default function Hero() {
  return (
    <section
      aria-label="معرفی باشگاه آوا"
      className="relative flex min-h-[calc(100svh-4rem)] w-full items-center justify-center overflow-hidden bg-[#0A192F] px-3 py-16 text-white sm:px-6 sm:py-20"
    >
      {/* عکس کوه و طبیعت - asset محلی از پوشه public/images بدون فیلترشکن */}
      {/* eslint-disable-next-line @next/next/no-img-element -- same-origin asset; <Image> needs width config and adds sharp dep on Pages */}
      <img
        src="/images/hero-mountain.jpg"
        alt="منظره کوه و طبیعت اطراف باشگاه آوا"
        width={1344}
        height={756}
        fetchPriority="high"
        decoding="async"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"
      />

      {/* اسکریم گرادیان تیره برای خوانایی بهتر عنوان */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-10 bg-gradient-to-b from-[#0A192F]/60 via-[#0A192F]/35 to-[#0A192F]/75"
      />

      {/* فقط عنوان باشگاه آوا با فونت تمیز */}
      <div className="relative z-20 mx-4 flex max-w-full flex-col items-center justify-center rounded-3xl border border-white/15 bg-[#0A192F]/55 px-5 py-7 text-center shadow-2xl backdrop-blur-sm sm:px-10 sm:py-8">
        <span className="mb-3 h-1 w-14 rounded-full bg-gradient-to-r from-[#06B6D4] via-white/80 to-[#881337]" />
        <h1 className="font-sans text-3xl font-extrabold tracking-tight text-white sm:text-6xl">
          باشگاه آوا
        </h1>
      </div>
    </section>
  );
}