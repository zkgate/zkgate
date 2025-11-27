import React from "react";

const technologies = [
  {
    label: "01",
    title: "ZK Pool L2 – Pooled Privacy Rollup",
    body: "Isolated ZK Pools act as per-project privacy domains with their own state trees, commitments and nullifiers. All transfers, swaps, staking and governance actions execute inside these pools as private state transitions.",
    bullets: [
      "Per-pool Merkle state tree",
      "Note / commitment based balances",
      "Multi-asset, multi-module execution",
    ],
  },
  {
    label: "02",
    title: "STARK-based Prover Cluster",
    body: "A GPU-accelerated proving stack generates batched zk-STARK / hybrid proofs for thousands of actions across pools, then compresses them into a single proof for the settlement chain.",
    bullets: [
      "GPU + parallel proof generation",
      "Recursive / batched proofs",
      "Optimized for high throughput",
    ],
  },
  {
    label: "03",
    title: "MEV-safe Sequencer Layer",
    body: "The sequencer receives encrypted action envelopes from pools, orders them with fair, MEV-resistant policies and builds multi-pool batches for the prover network.",
    bullets: [
      "Encrypted action envelopes",
      "Deterministic, MEV-aware ordering",
      "Multi-pool batch builder",
    ],
  },
  {
    label: "04",
    title: "Cross-chain ZK Message Passing",
    body: "ZK-based message passing and pooled bridge vaults connect ZKGate to Ethereum, Solana, BNB Chain, Base and more, enabling private deposits, withdrawals and inter-chain state proofs.",
    bullets: [
      "Pooled bridge vaults",
      "Cross-chain state attestations",
      "Private deposits / withdrawals",
    ],
  },
  {
    label: "05",
    title: "PoolKey + SDK – Privacy-as-a-Service",
    body: "Projects integrate via PoolKey and the @zkgate/sdk client, calling simple methods like deposit(), executePrivate() and withdraw() instead of writing their own ZK circuits.",
    bullets: [
      "Per-project PoolKey permissions",
      "Typed JS/TS SDK for dApps",
      "Browser & backend friendly",
    ],
  },
  {
    label: "06",
    title: "ZK Compliance Layer (Optional)",
    body: "Zero-knowledge KYC, sanction checks and rate-limit circuits unlock regulated and institutional use cases without compromising user privacy.",
    bullets: [
      "ZK-KYC & sanction proofs",
      "Volume / jurisdiction constraints",
      "Selective disclosure for audits",
    ],
  },
];

export const CoreTechnologySection: React.FC = () => {
  return (
    <section className="w-full bg-[#0A0A0F] py-16 md:py-24">
      <div className="mx-auto flex max-w-[100rem] flex-col gap-10 px-4 md:px-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-[#C0C0C0]">
              <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-[#17FF9A] to-[#00FFA3]" />
              Core Technology
            </p>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-white md:text-4xl">
              The{" "}
              <span className="bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] bg-clip-text text-transparent">
                engine
              </span>{" "}
              behind ZKGate
            </h2>
            <p className="mt-3 max-w-2xl text-sm text-[#C0C0C0] md:text-base">
              ZKGate combines pooled ZK execution, STARK-based proving, MEV-safe
              sequencing and cross-chain ZK messaging into a single,
              programmable privacy layer for any Web3 project.
            </p>
          </div>
        </div>

        {/* Grid */}
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {technologies.map((tech) => (
            <article
              key={tech.label}
              className="group relative overflow-hidden rounded-2xl border border-white/5 bg-gradient-to-b from-white/5 via-white/[0.02] to-transparent p-[1px]"
            >
              {/* inner card */}
              <div className="flex h-full flex-col gap-4 rounded-2xl bg-[#050509] px-4 py-5">
                {/* top accent line */}
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-[#C0C0C0]">
                    {tech.label}
                  </span>
                  <span className="h-[2px] w-16 rounded-full bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] transition-all duration-300 group-hover:w-24" />
                </div>

                <h3 className="text-sm font-semibold leading-snug text-white md:text-base">
                  {tech.title}
                </h3>

                <p className="text-xs leading-relaxed text-[#C0C0C0] md:text-sm">
                  {tech.body}
                </p>

                <ul className="mt-2 space-y-1.5 text-xs text-[#C0C0C0] md:text-[13px]">
                  {tech.bullets.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-[6px] h-1.5 w-1.5 flex-shrink-0 rounded-full bg-gradient-to-r from-[#17FF9A] to-[#00FFA3]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-4 flex items-center justify-between text-[11px] text-[#C0C0C0]/80">
                  <span className="inline-flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-sm bg-[#C0C0C0]" />
                    ZK-native
                  </span>
                  <button
                    type="button"
                    className="rounded-full bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] px-3 py-1 text-[11px] font-semibold text-[#0A0A0F] opacity-0 shadow-sm transition-all duration-300 group-hover:opacity-100"
                  >
                    View details
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};
