import React from "react";

const privateAssets = [
  {
    symbol: "USDC",
    name: "USD Coin (Private)",
    balance: "2,430.25",
    chain: "Base",
  },
  {
    symbol: "ETH",
    name: "Ether (Shielded)",
    balance: "0.8431",
    chain: "Ethereum",
  },
  {
    symbol: "ZKP",
    name: "ZKGate Token",
    balance: "18,920.00",
    chain: "ZK Pool L2",
  },
];

const recentActivity = [
  {
    id: 1,
    type: "Deposit",
    asset: "USDC",
    amount: "+1,000.00",
    chain: "Base → ZK Pool L2",
    time: "2h ago",
    status: "Finalized",
  },
  {
    id: 2,
    type: "Private Swap",
    asset: "USDC → ZKP",
    amount: "-500.00 / +4,120.34",
    chain: "ZK Pool L2",
    time: "6h ago",
    status: "Proved",
  },
  {
    id: 3,
    type: "Private Transfer",
    asset: "ZKP",
    amount: "-1,000.00",
    chain: "ZK Pool L2",
    time: "1d ago",
    status: "Settled",
  },
  {
    id: 4,
    type: "Withdraw",
    asset: "USDC",
    amount: "-300.00",
    chain: "ZK Pool L2 → Base",
    time: "3d ago",
    status: "Finalized",
  },
];

export const ZKWalletDemo: React.FC = () => {
  return (
    <section className="w-full bg-[#050509] py-16">
      <div className="mx-auto max-w-[80rem] px-4 md:px-6">
        {/* Header */}
        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.16em] text-[#C0C0C0]">
              <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-r from-[#17FF9A] to-[#00FFA3]" />
              ZK WALLET · DEMO UI
            </p>
            <h2 className="mt-3 text-2xl font-semibold text-white md:text-3xl">
              ZK Wallet —{" "}
              <span className="bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] bg-clip-text text-transparent">
                Privacy-native balance view
              </span>
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[#C0C0C0]">
              A user-facing wallet screen for ZKGate: balances are shielded
              inside ZK Pools, while actions like deposit, private transfer and
              cross-chain withdraw are one click away.
            </p>
          </div>

          {/* Address + network pill */}
          <div className="flex flex-col items-start gap-2 text-xs md:items-end">
            <div className="rounded-2xl border border-white/10 bg-[#0A0A0F] px-4 py-3 text-left">
              <p className="text-[10px] uppercase tracking-[0.16em] text-[#C0C0C0]/70">
                Connected wallet
              </p>
              <p className="mt-1 font-mono text-[11px] text-white">
                0x92f3...a7c1 · shielded
              </p>
              <p className="mt-1 text-[11px] text-[#C0C0C0]">
                All balances are stored inside{" "}
                <span className="text-[#17FF9A] font-medium">ZK Pools</span>,
                not on public chains.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="rounded-full bg-white/5 px-3 py-1 text-[11px] text-[#C0C0C0]">
                Active network:{" "}
                <span className="font-semibold text-white">ZK Pool L2</span>
              </span>
              <span className="rounded-full border border-[#17FF9A]/40 bg-[#0A0A0F] px-3 py-1 text-[11px] text-[#17FF9A]">
                Privacy: Enabled
              </span>
            </div>
          </div>
        </div>

        {/* Main layout */}
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          {/* Left column: summary + assets */}
          <div className="space-y-4">
            {/* Total balance card */}
            <div className="relative overflow-hidden rounded-2xl border border-[#17FF9A]/30 bg-gradient-to-br from-[#0A0A0F] via-[#050509] to-[#020208] p-5">
              <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-gradient-to-br from-[#17FF9A]/20 to-[#00FFA3]/5 blur-3xl" />
              <div className="relative">
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#C0C0C0]/70">
                  Total private value
                </p>
                <p className="mt-2 text-3xl font-semibold text-white">
                  $48,320.12
                </p>
                <p className="mt-1 text-[11px] text-[#C0C0C0]">
                  Aggregated across all shielded positions in{" "}
                  <span className="font-medium text-[#17FF9A]">ZK Pools</span>.
                  Exact breakdown is never published on-chain.
                </p>

                <div className="mt-4 flex flex-wrap gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-[#C0C0C0]">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Proving status:{" "}
                    <span className="font-semibold text-white">Healthy</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-[#C0C0C0]">
                    Last batch:{" "}
                    <span className="font-mono text-[10px] text-[#17FF9A]">
                      5 min ago
                    </span>
                  </span>
                </div>
              </div>
            </div>

            {/* Private assets list */}
            <div className="rounded-2xl border border-white/10 bg-[#07070C] p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#C0C0C0]/70">
                    Private balances
                  </p>
                  <h3 className="mt-1 text-sm font-semibold text-white">
                    Assets inside ZK Wallet
                  </h3>
                </div>
                <button className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[11px] text-[#C0C0C0] hover:border-white/40">
                  View in ZK Terminal
                </button>
              </div>

              <div className="space-y-3">
                {privateAssets.map((asset) => (
                  <div
                    key={asset.symbol}
                    className="flex items-center justify-between rounded-xl border border-white/5 bg-white/5 px-3 py-3 text-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#17FF9A]/20 to-[#00FFA3]/10 text-xs font-semibold text-[#17FF9A]">
                        {asset.symbol}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">
                          {asset.name}
                        </p>
                        <p className="text-[11px] text-[#C0C0C0]">
                          Chain: {asset.chain}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-mono text-sm text-white">
                        {asset.balance}
                      </p>
                      <p className="text-[11px] text-[#C0C0C0]">
                        Shielded balance
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right column: actions + activity */}
          <div className="space-y-4">
            {/* Actions */}
            <div className="rounded-2xl border border-white/10 bg-[#07070C] p-5">
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#C0C0C0]/70">
                Actions
              </p>
              <h3 className="mt-1 text-sm font-semibold text-white">
                Move funds without leaking signal
              </h3>
              <p className="mt-2 text-[11px] text-[#C0C0C0]">
                All actions below are executed via{" "}
                <span className="text-[#17FF9A]">ZK proofs</span> and batched in
                ZK Pools. No public address-level flow tracking.
              </p>

              <div className="mt-4 grid gap-2 md:grid-cols-3">
                <button className="rounded-xl bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] px-3 py-2 text-xs font-semibold text-[#0A0A0F]">
                  Deposit to ZK Pool
                </button>
                <button className="rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-xs text-[#C0C0C0] hover:border-white/40">
                  Private Transfer
                </button>
                <button className="rounded-xl border border-white/20 bg-white/5 px-3 py-2 text-xs text-[#C0C0C0] hover:border-white/40">
                  Cross-chain Withdraw
                </button>
              </div>

              <div className="mt-3 grid gap-2 md:grid-cols-2 text-[11px] text-[#C0C0C0]">
                <div className="rounded-lg bg-white/5 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#C0C0C0]/70">
                    Default spend profile
                  </p>
                  <p className="mt-1 text-xs text-white">
                    Shielded → Public, with minimal metadata.
                  </p>
                </div>
                <div className="rounded-lg bg-white/5 px-3 py-2">
                  <p className="text-[10px] uppercase tracking-[0.16em] text-[#C0C0C0]/70">
                    Compliance mode
                  </p>
                  <p className="mt-1 text-xs">
                    Optional ZK-KYC hooks for institutions. Not enabled on this
                    wallet.
                  </p>
                </div>
              </div>
            </div>

            {/* Activity */}
            <div className="rounded-2xl border border-white/10 bg-[#07070C] p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#C0C0C0]/70">
                    Activity
                  </p>
                  <h3 className="mt-1 text-sm font-semibold text-white">
                    Recent private actions
                  </h3>
                </div>
                <button className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[11px] text-[#C0C0C0] hover:border-white/40">
                  Export anonymized log
                </button>
              </div>

              <div className="space-y-2 text-xs">
                {recentActivity.map((tx) => (
                  <div
                    key={tx.id}
                    className="flex items-start justify-between rounded-xl bg-white/5 px-3 py-2"
                  >
                    <div>
                      <p className="font-medium text-white">{tx.type}</p>
                      <p className="text-[11px] text-[#C0C0C0]">
                        {tx.asset}
                        {" · "}
                        {tx.chain}
                      </p>
                      <p className="mt-1 font-mono text-[11px] text-[#C0C0C0]">
                        {tx.amount}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-[#C0C0C0]">{tx.time}</p>
                      <span className="mt-1 inline-flex items-center justify-end rounded-full border border-emerald-400/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-200">
                        {tx.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <p className="mt-3 text-[10px] text-[#C0C0C0]/70">
                Note: only anonymized metadata is visible in the wallet UI.
                Underlying addresses and flow paths remain hidden inside ZK
                Pools.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
