export default function Hero() {
  return (
    <section
      aria-label="معرفی باشگاه آوا"
      className="relative flex min-h-[calc(100vh-4rem)] w-full items-center justify-center overflow-hidden bg-[#0A192F] px-6 py-20 text-white"
    >
      {/* عکس واقعی از پوشه public/images بدون فیلترشکن */}
      <img
        src="/images/my-hero.jpg"
        alt="باشگاه آوا"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover"
      />

      {/* لایه تیره و هاله‌های سرمه‌ای، فیروزه‌ای و زرشکی برای خوانایی عنوان */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[#0A192F]/70 via-[#0A192F]/55 to-[#0A192F]/80"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/4 z-10 h-72 w-72 rounded-full bg-[#06B6D4]/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/4 z-10 h-72 w-72 rounded-full bg-[#881337]/25 blur-3xl"
      />

      {/* فقط عنوان باشگاه آوا با فونت تمیز */}
      <div className="relative z-20 flex flex-col items-center justify-center rounded-3xl border border-white/15 bg-[#0A192F]/55 px-10 py-8 shadow-2xl backdrop-blur-sm">
        <span className="mb-3 h-1 w-14 rounded-full bg-gradient-to-r from-[#06B6D4] via-white/80 to-[#881337]" />
        <h1 className="font-sans text-4xl font-extrabold tracking-tight text-white sm:text-6xl">
          باشگاه آوا
        </h1>
      </div>
    </section>
  );
}