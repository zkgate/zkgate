import { Wallet, Shield, Layers } from "lucide-react";

export const ZKWallet = () => {
  return (
    <section className="relative min-h-screen py-32 overflow-hidden bg-navy-dark">
      {/* Holographic Rings Background */}
      <div className="absolute inset-0 flex items-center justify-center opacity-10">
        <div className="absolute w-96 h-96 border border-teal-glow/30 rounded-full animate-rotate-3d" />
        <div className="absolute w-64 h-64 border border-teal-glow/20 rounded-full animate-rotate-3d" style={{ animationDelay: "1s" }} />
        <div className="absolute w-32 h-32 border border-teal-glow/10 rounded-full animate-rotate-3d" style={{ animationDelay: "2s" }} />
      </div>
      
      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center mb-20 animate-fade-in">
          <h2 className="text-5xl md:text-6xl font-bold gradient-text mb-6">
            ZK Wallet
          </h2>
          <p className="text-xl text-silver max-w-2xl mx-auto">
            Private Multi-Chain Wallet Experience
          </p>
        </div>
        
        <div className="grid md:grid-cols-2 gap-12 max-w-5xl mx-auto items-center">
          <div className="space-y-8 animate-slide-up">
            {[
              {
                icon: Wallet,
                title: "Universal Privacy",
                description: "Manage assets across multiple chains with complete privacy protection"
              },
              {
                icon: Shield,
                title: "Zero-Knowledge Security",
                description: "Your transactions remain completely private with cryptographic guarantees"
              },
              {
                icon: Layers,
                title: "Cross-Chain Native",
                description: "Seamlessly interact with any blockchain while maintaining anonymity"
              }
            ].map((item, index) => (
              <div
                key={index}
                className="flex gap-6 items-start group hover:translate-x-2 transition-transform duration-300"
                style={{ animationDelay: `${index * 0.2}s` }}
              >
                <div className="p-3 bg-teal-glow/10 rounded-lg neon-border group-hover:neon-glow transition-all duration-300">
                  <item.icon className="w-6 h-6 text-teal-glow" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-foreground mb-2">
                    {item.title}
                  </h3>
                  <p className="text-silver">
                    {item.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
          
          <div className="relative animate-float">
            <div className="glass-card p-12 neon-border neon-glow">
              <div className="space-y-6">
                <div className="h-24 bg-gradient-to-r from-teal-glow/20 to-teal-bright/20 rounded-lg neon-border animate-shimmer" style={{ backgroundSize: "200% 100%" }} />
                <div className="grid grid-cols-2 gap-4">
                  <div className="h-16 bg-muted/50 rounded-lg neon-border" />
                  <div className="h-16 bg-muted/50 rounded-lg neon-border" />
                </div>
                <div className="h-32 bg-gradient-to-br from-teal-glow/10 via-transparent to-teal-bright/10 rounded-lg neon-border" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
