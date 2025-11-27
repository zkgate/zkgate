import React from "react";

const projects = [
  {
    id: "terminal",
    name: "ZK Terminal",
    description:
      "A unified command & control dashboard for developers, enabling real-time monitoring of pools, batches, proofs, relayers, and cross-chain flows. Acts as the operational cockpit of the ZKGate ecosystem.",
    status: "Completed",
    progress: 100,
  },
  {
    id: "pool",
    name: "ZK Pool",
    description:
      "The core pooled privacy execution environment that powers all private actions: transfers, swaps, staking, lending, and governance. Each project receives an isolated privacy pool with its own state tree.",
    status: "In Progress",
    progress: 78,
  },
  {
    id: "wallet",
    name: "ZK Wallet",
    description:
      "A privacy-native wallet allowing users to manage balances, send private transfers, interact with private DEX, and connect seamlessly with all ZKGate modules.",
    status: "In Progress",
    progress: 52,
  },
  {
    id: "launchpad",
    name: "ZK Launchpad",
    description:
      "A fully private fundraising framework with anonymous contributions, hidden vesting schedules, private whitelisting, and anti-sniper protection.",
    status: "Planned",
    progress: 18,
  },
  {
    id: "dex",
    name: "ZK DEX / AMM",
    description:
      "A MEV-resistant private trading system with hidden routes, private LP positions, zero visible orderflow, and programmable AMM logic.",
    status: "In Progress",
    progress: 61,
  },
  {
    id: "sdk",
    name: "ZK SDK / API",
    description:
      "Developer-first SDK & API allowing projects to integrate privacy-as-a-service. Includes PoolKey system, private actions, note management, and cross-chain utilities.",
    status: "Testing",
    progress: 87,
  },
];

const statusColors: Record<string, string> = {
  Planned: "text-[#C0C0C0]/60",
  "In Progress": "text-[#17FF9A]",
  Testing: "text-[#00FFA3]",
  Completed: "text-[#4CC9FF]",
};

export const ZKGateProjectsSection = () => {
  return (
    <section className="w-full bg-[#0A0A0F] py-20">
      <div className="mx-auto max-w-[100rem] px-4 md:px-6">
        {/* Header */}
        <div className="mb-12">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs font-medium uppercase tracking-[0.15em] text-[#C0C0C0]">
            <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-[#17FF9A] to-[#00FFA3]" />
            ZKGATE DEVELOPMENT
          </p>

          <h2 className="mt-4 text-3xl font-semibold text-white md:text-4xl">
            Core Modules <br />
            driving the{" "}
            <span className="bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] bg-clip-text text-transparent">
              ZKGate Ecosystem
            </span>
          </h2>

          <p className="mt-3 max-w-2xl text-base text-[#C0C0C0]">
            Below is the current development status of each foundational
            component powering ZKGate’s privacy-first Layer-2 architecture.
          </p>
        </div>

        {/* Grid */}
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <div
              key={project.id}
              className="group flex flex-col rounded-2xl border border-white/10 bg-[#07070C] p-5 shadow-lg shadow-black/20 transition-all duration-300 hover:scale-[1.02]"
            >
              {/* Name + Status */}
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-white">
                  {project.name}
                </h3>

                <span
                  className={`text-xs font-medium ${
                    statusColors[project.status]
                  }`}
                >
                  {project.status}
                </span>
              </div>

              {/* Description */}
              <p className="mb-4 text-sm leading-relaxed text-[#C0C0C0]">
                {project.description}
              </p>

              {/* Progress Bar */}
              <div className="mt-auto">
                <div className="mb-1 flex justify-between text-xs text-[#C0C0C0]">
                  <span>Progress</span>
                  <span>{project.progress}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-2 rounded-full bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] transition-all duration-500`}
                    style={{ width: `${project.progress}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
