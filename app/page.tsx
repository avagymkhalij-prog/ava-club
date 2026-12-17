import Hero from "@/components/landing/Hero";
import Classes from "@/components/landing/Classes";
import Schedule from "@/components/landing/Schedule";
import Trainers from "@/components/landing/Trainers";

// Static landing page — instant server render + full CDN caching on Pages.
// (Previously force-dynamic, which made every homepage render and its
// prefetched /login,/register navigations slow server round-trips.)

export default function HomePage() {
  return (
    <main>
      <Hero />
      <Classes />
      <Schedule />
      <Trainers />
    </main>
  );
}
