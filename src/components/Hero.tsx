import { Button } from "@/components/ui/button";
import { Sparkles, Shield } from "lucide-react";
import { useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";

const Particle = ({
  left,
  delay,
  duration,
}: {
  left: number;
  delay: number;
  duration: number;
}) => {
  const initialTop = Math.random() * 100;

  return (
    <div
      className="absolute w-1 h-1 bg-teal-glow rounded-full animate-particle-float"
      style={{
        left: `${left}%`,
        top: `${initialTop}%`,
        animationDelay: `${delay}s`,
        animationDuration: `${duration}s`,
      }}
    />
  );
};
const MatrixColumn = ({ left, delay }: { left: number; delay: number }) => (
  <div
    className="absolute w-px h-screen opacity-20 animate-matrix-fall"
    style={{
      left: `${left}%`,
      animationDelay: `${delay}s`,
      background:
        "linear-gradient(transparent, hsl(162 100% 55%), transparent)",
    }}
  />
);
interface HeroSectionProps {
  onEnter: () => void;
}

export const Hero = () => {
  const navigate = useNavigate();
  const particles = useMemo(
    () =>
      Array.from({ length: 50 }, () => ({
        left: Math.random() * 100,
        delay: Math.random() * 5,
        duration: 10 + Math.random() * 10,
      })),
    []
  );

  const streams = useMemo(
    () =>
      Array.from({ length: 15 }, () => ({
        left: Math.random() * 100,
        delay: Math.random() * 5,
      })),
    []
  );

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-navy-dark">
      {/* Particle Network Background */}
      <div className="absolute inset-0 particle-grid opacity-30" />
      {/* Floating Particles */}
      {particles.map((p, i) => (
        <Particle key={i} left={p.left} delay={p.delay} duration={p.duration} />
      ))}

      {/* Matrix Streams */}
      {streams.map((s, i) => (
        <MatrixColumn key={i} left={s.left} delay={s.delay} />
      ))}

      {/* Radial Glow */}
      <div className="absolute inset-0 bg-gradient-radial from-teal-glow/10 via-transparent to-transparent" />

      {/* Content */}
      <div className="relative z-10 container mx-auto px-6 text-center animate-scale-in">
        <div className="flex justify-center mb-8 animate-float">
          <div className="relative">
            <img
              src="/logo.png"
              alt="ZKGate Logo"
              className="w-24 h-24 neon-glow animate-pulse-glow"
            />
            <div className="absolute inset-0 animate-pulse-glow">
              <img
                src="/logo.png"
                alt="ZKGate Logo"
                className="w-24 h-24 neon-glow"
              />
            </div>
          </div>
        </div>

        <h1 className="text-6xl md:text-8xl font-bold mb-6 gradient-text neon-text animate-fade-in">
          ZKGate
        </h1>

        <h2 className="text-3xl md:text-5xl font-bold mb-6 text-foreground">
          The Privacy Hub for the <span className="gradient-text">Layer 2</span>{" "}
          Ecosystem
        </h2>

        <p className="text-xl md:text-2xl text-silver mb-12 max-w-3xl mx-auto">
          ZK infrastructure for multi-chain privacy, liquidity & connectivity
        </p>

        <div className="flex flex-col sm:flex-row gap-6 justify-center items-center">
          <Button
            onClick={() => navigate("/ecosystem")}
            size="lg"
            className="bg-teal-glow hover:bg-teal-bright text-navy-dark font-bold px-8 py-6 text-lg neon-glow transition-all duration-300 hover:scale-105 animate-pulse-glow"
          >
            <Sparkles className="mr-2 h-5 w-5" />
            Enter the Ecosystem
          </Button>
          <Link to="https://zkgate.gitbook.io/zkgate-docs/" target="_blank">
            <Button
              size="lg"
              variant="outline"
              className="neon-border bg-transparent text-teal-glow hover:bg-teal-glow/10 px-8 py-6 text-lg transition-all duration-300 hover:scale-105 hover:text-white"
            >
              Explore Documentation
            </Button>
          </Link>
        </div>
      </div>

      {/* Bottom Gradient Fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-background to-transparent" />
    </section>
  );
};
