import { Button } from "@/components/ui/button";
import { Sparkles, Book } from "lucide-react";
import { Link } from "react-router-dom";

export const FinalCTA = () => {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-navy-dark">
      {/* Animated Background */}
      <div className="absolute inset-0 particle-grid opacity-20" />

      {/* Radial Pulses */}
      <div className="absolute inset-0 flex items-center justify-center">
        {[...Array(3)].map((_, i) => (
          <div
            key={i}
            className="absolute w-96 h-96 border-2 border-teal-glow/20 rounded-full animate-scale-in"
            style={{
              animationDuration: "3s",
              animationDelay: `${i * 0.5}s`,
              animationIterationCount: "infinite",
              width: `${400 + i * 200}px`,
              height: `${400 + i * 200}px`,
            }}
          />
        ))}
      </div>

      <div className="container mx-auto px-6 text-center relative z-10">
        <div className="max-w-4xl mx-auto animate-scale-in">
          <h2 className="text-5xl md:text-7xl font-bold mb-8 gradient-text neon-text">
            Build the Future of Private Web3
          </h2>

          <p className="text-2xl md:text-3xl text-silver mb-12 leading-relaxed">
            Join the zero-knowledge revolution. Start building privacy-first
            applications today with ZKGate's comprehensive infrastructure.
          </p>

          <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
            <Link to="https://x.com/zkgate" target="_blank">
              <Button
                size="lg"
                className="group relative bg-teal-glow hover:bg-teal-bright text-navy-dark font-bold px-12 py-8 text-xl neon-glow transition-all duration-300 hover:scale-110 overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent animate-shimmer" />
                <Sparkles className="mr-3 h-6 w-6 group-hover:rotate-12 transition-transform duration-300" />
                <span className="relative z-10">Follow X</span>
              </Button>
            </Link>
          </div>

          {/* Stats Row */}
          <div className="mt-20 grid grid-cols-3 gap-8 max-w-3xl mx-auto">
            {[
              { value: "1,200+", label: "Encrypted Requests" },
              { value: "35+", label: "Projects & Developers" },
              { value: "100%", label: "Privacy Guaranteed" },
            ].map((stat, index) => (
              <div
                key={index}
                className="group hover:scale-110 transition-transform duration-300 animate-fade-in"
                style={{ animationDelay: `${index * 0.2}s` }}
              >
                <div className="text-4xl md:text-5xl font-bold gradient-text mb-2 group-hover:neon-text">
                  {stat.value}
                </div>
                <div className="text-silver text-sm uppercase tracking-wider">
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-navy-dark to-transparent" />
    </section>
  );
};
