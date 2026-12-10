import { AppCta } from "./app-cta";
import { Campaigns } from "./campaigns";
import { Doctors, Technology } from "./doctors";
import { Faq } from "./faq";
import { Footer } from "./footer";
import { Hero } from "./hero";
import { HowWeCanHelp } from "./how-we-can-help";
import { IntroBanner } from "./intro-banner";
import { LoadImagesEarly } from "./load-images-early";
import { Navbar } from "./navbar";
import { PauseOffscreenLoops } from "./pause-offscreen-loops";
import { ScrollToTop } from "./scroll-to-top";
import { PlatformHighlights, Services } from "./services";
import { Steps } from "./steps";
import { Testimonials } from "./testimonials";
import { WhyChoose } from "./why-choose";

export function LandingPageV2() {
  return (
    <div id="home" tabIndex={-1} className="min-h-screen overflow-x-clip bg-white font-inter-tight font-medium text-black-500 outline-none">
      {/* Hidden until a keyboard user tabs to it. */}
      <a
        href="#main-content"
        className="absolute left-4 top-4 rounded-full bg-white px-5 py-3 text-base leading-6 text-primary-500 outline-none not-focus:sr-only focus:z-50 focus-visible:shadow-[0_0_0_3px_#AEB6FB]"
      >
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" tabIndex={-1} className="outline-none">
        <Hero />
        <IntroBanner />
        <PlatformHighlights />
        <WhyChoose />
        <Services />
        <Steps />
        <Technology />
        <Doctors />
        <HowWeCanHelp />
        <Campaigns />
        <Testimonials />
        <Faq />
        <AppCta />
      </main>
      <Footer />
      <ScrollToTop />
      <PauseOffscreenLoops />
      <LoadImagesEarly />
    </div>
  );
}
