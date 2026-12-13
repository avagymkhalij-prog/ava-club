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