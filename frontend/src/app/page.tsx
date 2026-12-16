import { Navbar } from "@/components/Navbar";
import { ScrollStory } from "@/components/ScrollStory";
import { Footer } from "@/components/Footer";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#dfe3e0]">
      <a
        href="#sol"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[60] focus:rounded-md focus:bg-[#c6f35c] focus:px-4 focus:py-2 focus:font-mono focus:text-xs focus:uppercase focus:tracking-[0.14em] focus:text-[#10291a] focus:shadow-lg"
      >
        Skip to solutions
      </a>
      <Navbar transparentOverHero />
      <main id="main-content">
        <ScrollStory />
      </main>
      <Footer />
    </div>
  );
}
