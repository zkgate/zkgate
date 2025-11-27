import { Hero } from "@/components/Hero";

import { FinalCTA } from "@/components/FinalCTA";

import { CoreTechnologySection } from "@/components/CoreTechnologySection";
import { ZKGateProjectsSection } from "@/components/ZKGateProjectsSection";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-navy-dark">
      <Header />
      <Hero />
      <CoreTechnologySection />
      <ZKGateProjectsSection />
      <FinalCTA />
      <Footer />
    </div>
  );
};

export default Index;
