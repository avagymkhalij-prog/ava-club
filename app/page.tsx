import Hero from "@/components/landing/Hero";
import Classes from "@/components/landing/Classes";
import Schedule from "@/components/landing/Schedule";
import Trainers from "@/components/landing/Trainers";

export const dynamic = "force-dynamic";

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
