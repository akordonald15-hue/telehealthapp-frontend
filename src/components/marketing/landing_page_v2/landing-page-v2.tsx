import { AppCta } from "./app-cta";
import { Campaigns } from "./campaigns";
import { Faq } from "./faq";
import { Footer } from "./footer";
import { Hero } from "./hero";
import { HowWeCanHelp } from "./how-we-can-help";
import { IntroBanner } from "./intro-banner";
import { Navbar } from "./navbar";
import { Steps } from "./steps";
import { Testimonials } from "./testimonials";
import { WhyChoose } from "./why-choose";

export function LandingPageV2() {
  return (
    <div id="home" className="min-h-screen overflow-x-clip bg-white font-inter-tight font-medium text-black-500">
      <Navbar />
      <main>
        <Hero />
        <IntroBanner />
        <WhyChoose />
        <Steps />
        <HowWeCanHelp />
        <Campaigns />
        <Testimonials />
        <Faq />
        <AppCta />
      </main>
      <Footer />
    </div>
  );
}
