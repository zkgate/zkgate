/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useState } from "react";
import { Link } from "react-router-dom";
import LOGO from "@/assets/logo.png";
import ZkTerminal from "@/components/zk-terminal";
import useAuth from "@/hooks/useAuth";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

import { useMutation } from "@tanstack/react-query";

const BASE_URL = "";
async function ensureOk(res: Response) {
  if (!res.ok) {
    const raw = (await res.text()) || res.statusText;
    try {
      const json = JSON.parse(raw);
      throw new Error(json.message || raw);
    } catch (err) {
      throw err instanceof SyntaxError ? new Error(raw) : err;
    }
  }
}

async function ns(
  method: string,
  url: string,
  payload?: unknown
): Promise<Response> {
  const res = await fetch(BASE_URL + url, {
    method,
    headers: payload
      ? {
          "Content-Type": "application/json",
        }
      : {},
    body: payload ? JSON.stringify(payload) : undefined,
    credentials: "include",
  });

  await ensureOk(res);
  return res;
}
const walletAssets = [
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

const walletActivity = [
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

const tabs = [
  { id: "tokens", label: "API Tokens" },
  { id: "terminal", label: "ZK Terminal" },
  { id: "pool", label: "ZK Pool" },
  { id: "wallet", label: "ZK Wallet" },
  { id: "launchpad", label: "ZK Launchpad" },
  { id: "dex", label: "ZK DEX / AMM" },
  { id: "sdk", label: "ZK SDK / API" },
];

const modulesMeta = {
  pool: {
    name: "ZK Pool",
    short: "Pooled Privacy L2",
    description:
      "Create and manage privacy pools for your project. Configure assets, fees and allowed private actions.",
  },
  wallet: {
    name: "ZK Wallet",
    short: "User Wallet Layer",
    description:
      "Embed a privacy-native wallet into your app or connect users to the hosted ZK Wallet experience.",
  },
  launchpad: {
    name: "ZK Launchpad",
    short: "Private Fundraising",
    description:
      "Run private token sales, manage whitelists and vesting schedules without exposing on-chain allocations.",
  },
  dex: {
    name: "ZK DEX / AMM",
    short: "Private Trading",
    description:
      "Offer MEV-resistant private swaps and LP positions with hidden orderflow and programmable AMM logic.",
  },
} as const;

type ApiKey = {
  id: string;
  label: string;
  key: string;
  createdAt: string;
};

type SdkEndpoint = {
  id: string;
  method: "GET" | "POST";
  path: string;
  title: string;
  description: string;
  bodyExample?: string;
};
type Wallet = {
  id: string;
  blockchain: string; // "sol" | "zec" | ...
  name: string;
  address: string;
  isActive: boolean;
};
type WalletBackup = {
  blockchain: string;
  name: string;
  address: string;
  privateKey: string;
  seed: string;
};
type ImportType = "privateKey" | "mnemonic";
type ZkIdProfile = {
  zkId: string;
  username: string;
};
type AuthMode = "login" | "register";
type AuthPayload = { username: string; password: string };

type AuthResponse = {
  user: {
    zkId: string;
    username: string;
  };
};

const sdkEndpoints: SdkEndpoint[] = [
  {
    id: "deposit",
    method: "POST",
    path: "/api/v1/pools/{poolId}/deposit",
    title: "Create Private Deposit",
    description:
      "Lock assets into a ZK Pool and mint a private commitment for the user.",
    bodyExample: `{
  "asset": "USDC",
  "amount": "1000",
  "originChainId": 8453,
  "userPublicAddress": "0x...",
  "txHash": "0x..."
}`,
  },
  {
    id: "action",
    method: "POST",
    path: "/api/v1/pools/{poolId}/actions",
    title: "Execute Private Action",
    description:
      "Trigger a private action inside a pool such as a swap, stake or transfer.",
    bodyExample: `{
  "action": "swap",
  "payload": {
    "fromAsset": "USDC",
    "toAsset": "ZKP",
    "amountIn": "500",
    "minAmountOut": "480"
  },
  "proof": "0xZkProofData",
  "publicInputs": []
}`,
  },
  {
    id: "withdraw",
    method: "POST",
    path: "/api/v1/pools/{poolId}/withdraw",
    title: "Withdraw from Pool",
    description:
      "Exit the ZK Pool back to a public address on the origin chain or another chain.",
    bodyExample: `{
  "asset": "USDC",
  "amount": "300",
  "destinationAddress": "0x...",
  "destinationChainId": 8453,
  "proof": "0xWithdrawProof",
  "publicInputs": []
}`,
  },
];

export const DeveloperDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>("tokens");
  const { user, isAuthenticated, logoutAsync } = useAuth();

  const [zkIdProfile, setZkIdProfile] = useState<ZkIdProfile | null>(null);

  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>("login");
  const [authUsername, setAuthUsername] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);

  // API Tokens
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([
    {
      id: "1",
      label: "Default backend key",
      key: "zkgate_live_••••••••••••••••",
      createdAt: "2025-11-20",
    },
  ]);

  // Wallets state
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [walletLoading, setWalletLoading] = useState(false);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [walletChainFilter, setWalletChainFilter] = useState<string>("all");
  const [backupOpen, setBackupOpen] = useState(false);
  const [backupLoading, setBackupLoading] = useState(false);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [backupData, setBackupData] = useState<WalletBackup | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [createChain, setCreateChain] = useState<"sol" | "zec">("sol");
  const [createName, setCreateName] = useState("");
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [importOpen, setImportOpen] = useState(false);
  const [importType, setImportType] = useState<ImportType>("privateKey");
  const [importValue, setImportValue] = useState("");
  const [importName, setImportName] = useState("");
  const [importLoading, setImportLoading] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  // SDK playground
  const [selectedEndpointId, setSelectedEndpointId] =
    useState<string>("deposit");
  const [requestBody, setRequestBody] = useState<string>(
    sdkEndpoints[0].bodyExample ?? ""
  );

  const usageHistory = [
    { label: "Mon", requests: 21000 },
    { label: "Tue", requests: 24500 },
    { label: "Wed", requests: 19300 },
    { label: "Thu", requests: 27000 },
    { label: "Fri", requests: 32500 },
    { label: "Sat", requests: 15400 },
    { label: "Sun", requests: 16600 },
  ];
  const maxRequests = Math.max(...usageHistory.map((u) => u.requests));

  const handleGenerateKey = () => {
    const id = Date.now().toString();
    const newKey: ApiKey = {
      id,
      label: `Auto-generated key #${apiKeys.length + 1}`,
      key: "zkgate_test_" + Math.random().toString(36).substring(2, 18),
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setApiKeys((prev) => [newKey, ...prev]);
  };

  const handleCopy = (key: string) => {
    navigator.clipboard?.writeText(key.replace(/•/g, ""));
  };

  const handleRevoke = (id: string) => {
    setApiKeys((prev) => prev.filter((k) => k.id !== id));
  };

  const activeEndpoint =
    sdkEndpoints.find((e) => e.id === selectedEndpointId) ?? sdkEndpoints[0];

  const handleTryRequest = () => {
    console.log("Try request:", {
      endpoint: activeEndpoint,
      body: requestBody,
    });
    alert("Demo only: check console.log for request payload.");
  };
  // Helper shorten address
  const shortAddr = (z?: string) =>
    !z || z.length < 11 ? z ?? "" : `${z.slice(0, 6)}...${z.slice(-4)}`;

  const handleCreateWallet = (blockchain: "sol" | "zec") => {
    setCreateChain(blockchain);
    setCreateName("");
    setCreateError(null);
    setCreateOpen(true);
  };

  const handleSubmitCreateWallet = async () => {
    try {
      setCreateLoading(true);
      setCreateError(null);

      const name = createName.trim();
      const blockchain = createChain;

      if (!name) {
        setCreateError("Wallet name is required.");
        return;
      }

      if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
        setCreateError(
          "Wallet name must use only letters, numbers, dashes or underscores (no spaces)."
        );
        return;
      }

      const res = await fetch(BASE_URL + "/api/wallets", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ blockchain, name }),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(
          errBody.error || errBody.message || "Failed to create wallet"
        );
      }

      const wallet = (await res.json()) as Wallet;

      setWallets((prev) => [
        { ...wallet, isActive: wallet.isActive ?? false },
        ...prev,
      ]);

      setCreateOpen(false);
    } catch (err: any) {
      console.error("Create wallet error:", err);
      setCreateError(err.message || "Failed to create wallet");
    } finally {
      setCreateLoading(false);
    }
  };

  const handleImportWallet = () => {
    setImportType("privateKey");
    setImportValue("");
    setImportName("");
    setImportError(null);
    setImportOpen(true);
  };
  const handleSubmitImportWallet = async () => {
    try {
      setImportLoading(true);
      setImportError(null);

      const value = importValue.trim();
      const name = importName.trim();

      if (!value) {
        setImportError(
          importType === "privateKey"
            ? "Private key is required."
            : "Mnemonic phrase is required."
        );
        return;
      }

      if (!name) {
        setImportError("Wallet name is required.");
        return;
      }

      if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
        setImportError(
          "Wallet name must use only letters, numbers, dashes or underscores (no spaces)."
        );
        return;
      }

      // (Optional) check mnemonic word count
      if (importType === "mnemonic") {
        const words = value.split(/\s+/).filter(Boolean);
        if (words.length !== 12 && words.length !== 24) {
          setImportError(
            "Mnemonic should usually be 12 or 24 words. Please double-check."
          );
          return;
        }
      }

      const response = await fetch(BASE_URL + "/api/wallets/import", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          blockchain: "sol",
          name,
          importType,
          importValue: value,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          result.error || result.message || "Failed to import wallet"
        );
      }

      const wallet: Wallet = result.wallet;

      setWallets((prev) => [
        { ...wallet, isActive: wallet.isActive ?? false },
        ...prev,
      ]);

      setImportOpen(false);
    } catch (error: any) {
      console.error("Import wallet error:", error);
      setImportError(error.message || "Failed to import wallet");
    } finally {
      setImportLoading(false);
    }
  };

  const handleSwitchWallet = async (id: string) => {
    // TODO: POST /api/wallets/switch
    (async () => {
      const activateRes = await ns(
        "POST",
        `/api/wallets/${id}/activate`,
        undefined
      );

      if (!activateRes.ok) {
        const body = await activateRes.json().catch(() => ({}));
        throw new Error(body.message || "Failed to switch wallet");
      }
    })();
    setWallets((prev) => prev.map((w) => ({ ...w, isActive: w.id === id })));
  };

  const handleDeleteWallet = async (id: string) => {
    const delRes = await ns("DELETE", `/api/wallets/${id}`, undefined);

    if (!delRes.ok) {
      const body = await delRes.json().catch(() => ({}));
      throw new Error(body.message || "Failed to delete wallet");
    }
    setWallets((prev) => prev.filter((w) => w.id !== id));
  };

  const handleBackupWallet = async (id: string) => {
    try {
      setBackupLoading(true);
      setBackupError(null);
      setBackupData(null);
      setBackupOpen(true);

      const backupRes = await fetch(BASE_URL + `/api/wallets/${id}/backup`, {
        credentials: "include",
      });

      if (!backupRes.ok) {
        const body = await backupRes.json().catch(() => ({}));
        throw new Error(body.message || "Failed to fetch backup");
      }

      const backup = (await backupRes.json()) as WalletBackup;
      setBackupData(backup);
    } catch (err: any) {
      console.error("Backup error:", err);
      setBackupError(err.message || "Failed to fetch backup");
    } finally {
      setBackupLoading(false);
    }
  };

  const handleOpenLogin = () => {
    setAuthMode("login");
    setAuthUsername("");
    setAuthPassword("");
    setAuthError(null);
    setAuthOpen(true);
  };

  const handleOpenRegister = () => {
    setAuthMode("register");
    setAuthUsername("");
    setAuthPassword("");
    setAuthError(null);
    setAuthOpen(true);
  };

  const handleOpenLogout = () => {
    setLogoutOpen(true);
  };
  const registerMutation = useMutation({
    mutationFn: async (payload: AuthPayload): Promise<AuthResponse> => {
      const res = await fetch(BASE_URL + "/api/auth/register", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(json.error || json.message || "Registration failed");
      }

      return json as AuthResponse;
    },
  });
  const loginWithAutoVerifyMutation = useMutation({
    mutationFn: async (payload: AuthPayload): Promise<AuthResponse> => {
      const res = await fetch(BASE_URL + "/api/auth/login", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        throw new Error(json.error || json.message || "Login failed");
      }

      return json as AuthResponse;
    },
  });
  const loadWallets = async () => {
    try {
      setWalletLoading(true);
      setWalletError(null);

      const res = await fetch("/api/wallets", {
        credentials: "include",
      });

      if (!res.ok) {
        throw new Error("Failed to fetch wallets");
      }

      const data = await res.json();
      setWallets(data);
    } catch (err: any) {
      console.error("Wallet fetch error:", err);
      setWalletError("Login to use");
    } finally {
      setWalletLoading(false);
    }
  };
  const handleSubmitAuth = () => {
    setAuthError(null);

    const username = authUsername.trim();
    const password = authPassword.trim();

    if (!username || !password) {
      setAuthError("Username and password are required.");
      return;
    }

    setAuthLoading(true);

    if (authMode === "register") {
      registerMutation.mutate(
        { username, password },
        {
          onSuccess: (data) => {
            // sync UI dashboard
            setZkIdProfile({
              zkId: data.user.zkId,
              username: data.user.username,
            });

            setAuthOpen(false);
            setAuthUsername("");
            setAuthPassword("");

            loadWallets();
          },
          onError: (error: any) => {
            setAuthError(error?.message || "Registration failed");
          },
          onSettled: () => {
            setAuthLoading(false);
          },
        }
      );
    } else {
      // LOGIN + auto-verify
      loginWithAutoVerifyMutation.mutate(
        { username, password },
        {
          onSuccess: (data) => {
            setZkIdProfile({
              zkId: data.user.zkId,
              username: data.user.username,
            });

            setAuthOpen(false);
            setAuthUsername("");
            setAuthPassword("");

            loadWallets();
          },
          onError: (error: any) => {
            setAuthError(error?.message || "Login failed");
          },
          onSettled: () => {
            setAuthLoading(false);
          },
        }
      );
    }
  };

  const handleSubmitLogout = async () => {
    try {
      setLogoutLoading(true);

      await logoutAsync();

      setZkIdProfile(null);

      setLogoutOpen(false);
    } catch (err: any) {
      console.error("Logout error:", err);
      alert("Logout failed: " + (err.message || "Unknown error"));
    } finally {
      setLogoutLoading(false);
    }
  };

  const filteredWallets =
    walletChainFilter === "all"
      ? wallets
      : wallets.filter((w) => w.blockchain === walletChainFilter);

  React.useEffect(() => {
    loadWallets();
  }, []);
  return (
    <div className="min-h-screen bg-[#0A0A0F] text-white">
      <Dialog open={backupOpen} onOpenChange={setBackupOpen}>
        <DialogContent className="max-w-lg border border-white/20 bg-[#050509] text-white">
          <DialogHeader>
            <DialogTitle className="text-base">Wallet backup</DialogTitle>
            <DialogDescription className="text-xs text-[#C0C0C0]">
              This information is extremely sensitive. Do not share it, do not
              stream it. Store it offline in a secure place.
            </DialogDescription>
          </DialogHeader>

          {backupLoading && (
            <div className="mt-3 rounded-lg bg-white/5 px-3 py-2 text-xs text-[#C0C0C0]">
              Loading backup data...
            </div>
          )}

          {!backupLoading && backupError && (
            <div className="mt-3 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-100">
              {backupError}
            </div>
          )}

          {!backupLoading && backupData && (
            <div className="mt-3 space-y-3 text-xs">
              <div className="grid grid-cols-[90px,1fr] gap-x-2 gap-y-1">
                <span className="text-[#C0C0C0]">Blockchain</span>
                <span className="font-mono uppercase">
                  {backupData.blockchain}
                </span>

                <span className="text-[#C0C0C0]">Name</span>
                <span>{backupData.name}</span>

                <span className="text-[#C0C0C0]">Address</span>
                <span className="font-mono break-all">
                  {backupData.address}
                </span>

                <span className="text-[#C0C0C0]">Private key</span>
                <span className="font-mono break-all bg-black/40 px-2 py-1 rounded">
                  {backupData.privateKey}
                </span>

                <span className="text-[#C0C0C0]">Seed phrase</span>
                <span className="font-mono break-words bg-black/40 px-2 py-1 rounded">
                  {backupData.seed}
                </span>
              </div>

              <p className="mt-2 text-[10px] text-yellow-300/80">
                Anyone with this private key or seed can take full control of
                this wallet. Treat it like a password to your entire balance.
              </p>
            </div>
          )}

          <DialogFooter className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-between">
            <Button
              variant="outline"
              size="sm"
              className="border-white/30 bg-white/5 text-xs text-[#C0C0C0] hover:bg-white/10"
              onClick={() => setBackupOpen(false)}
            >
              Close
            </Button>
            {backupData && (
              <Button
                size="sm"
                className="bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] text-xs text-[#0A0A0F]"
                onClick={() => {
                  navigator.clipboard?.writeText(
                    JSON.stringify(backupData, null, 2)
                  );
                }}
              >
                Copy JSON to clipboard
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md border border-white/20 bg-[#050509] text-white">
          <DialogHeader>
            <DialogTitle className="text-base">Create new wallet</DialogTitle>
            <DialogDescription className="text-xs text-[#C0C0C0]">
              Choose blockchain and wallet name. This maps to{" "}
              <span className="font-mono text-[#17FF9A]">
                zk wallet create &lt;blockchain&gt; &lt;name&gt;
              </span>{" "}
              in the terminal.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-3 space-y-3 text-xs">
            {/* Select chain */}
            <div className="space-y-1">
              <label className="text-[11px] text-[#C0C0C0]">Blockchain</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setCreateChain("sol")}
                  className={`flex-1 rounded-lg border px-3 py-2 text-xs ${
                    createChain === "sol"
                      ? "border-[#17FF9A] bg-gradient-to-r from-[#17FF9A]/20 to-[#00FFA3]/10 text-white"
                      : "border-white/10 bg-white/5 text-[#C0C0C0]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Solana</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                  </div>
                  <p className="mt-1 text-[10px] text-[#C0C0C0]">
                    SOL + SPL tokens (public + shielded routing).
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setCreateChain("zec")}
                  className={`flex-1 rounded-lg border px-3 py-2 text-xs ${
                    createChain === "zec"
                      ? "border-[#17FF9A] bg-gradient-to-r from-[#17FF9A]/20 to-[#00FFA3]/10 text-white"
                      : "border-white/10 bg-white/5 text-[#C0C0C0]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Zcash</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                  </div>
                  <p className="mt-1 text-[10px] text-[#C0C0C0]">
                    Transparent t-addr today. Shielded (zs1...) coming soon.
                  </p>
                </button>
              </div>
            </div>

            {/* Name input */}
            <div className="space-y-1">
              <label className="text-[11px] text-[#C0C0C0]">Wallet name</label>
              <input
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder={createChain === "sol" ? "mysol" : "my-zec-wallet"}
                className="w-full rounded-lg border border-white/10 bg-[#050509] px-3 py-2 text-xs text-white outline-none focus:border-[#17FF9A]/70"
              />
              <p className="text-[10px] text-[#C0C0C0]/80">
                Use only letters, numbers, dashes or underscores. No spaces.
                <br />
                Example:{" "}
                <span className="font-mono">
                  zk wallet create {createChain} my{createChain}
                </span>
              </p>
            </div>

            {createError && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] text-red-100">
                {createError}
              </div>
            )}

            {createChain === "zec" && !createError && (
              <div className="rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-[10px] text-yellow-100">
                Privacy notice: this is a transparent ZEC address (t-addr).
                Transactions are visible like Bitcoin. Shielded addresses
                (zs1...) are coming soon.
              </div>
            )}
          </div>

          <DialogFooter className="mt-4 flex justify-between">
            <Button
              variant="outline"
              size="sm"
              className="border-white/30 bg-white/5 text-xs text-[#C0C0C0] hover:bg-white/10"
              onClick={() => setCreateOpen(false)}
              disabled={createLoading}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              className="bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] text-xs text-[#0A0A0F]"
              onClick={handleSubmitCreateWallet}
              disabled={createLoading}
            >
              {createLoading
                ? "Creating..."
                : `Create ${createChain.toUpperCase()} wallet`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-md border border-white/20 bg-[#050509] text-white">
          <DialogHeader>
            <DialogTitle className="text-base">Import SOL wallet</DialogTitle>
            <DialogDescription className="text-xs text-[#C0C0C0]">
              Paste your existing Solana private key or mnemonic. This maps to{" "}
              <span className="font-mono text-[#17FF9A]">zk wallet import</span>{" "}
              in the terminal.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-3 space-y-3 text-xs">
            {/* Import type selector */}
            <div className="space-y-1">
              <label className="text-[11px] text-[#C0C0C0]">Import type</label>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setImportType("privateKey")}
                  className={`flex-1 rounded-lg border px-3 py-2 text-xs ${
                    importType === "privateKey"
                      ? "border-[#17FF9A] bg-gradient-to-r from-[#17FF9A]/20 to-[#00FFA3]/10 text-white"
                      : "border-white/10 bg-white/5 text-[#C0C0C0]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Private key</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  </div>
                  <p className="mt-1 text-[10px] text-[#C0C0C0]">
                    Base58-encoded Solana secret key (single string).
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setImportType("mnemonic")}
                  className={`flex-1 rounded-lg border px-3 py-2 text-xs ${
                    importType === "mnemonic"
                      ? "border-[#17FF9A] bg-gradient-to-r from-[#17FF9A]/20 to-[#00FFA3]/10 text-white"
                      : "border-white/10 bg-white/5 text-[#C0C0C0]"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">Mnemonic</span>
                    <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
                  </div>
                  <p className="mt-1 text-[10px] text-[#C0C0C0]">
                    12 or 24-word recovery phrase (space-separated).
                  </p>
                </button>
              </div>
            </div>

            {/* Import value */}
            <div className="space-y-1">
              <label className="text-[11px] text-[#C0C0C0]">
                {importType === "privateKey"
                  ? "Base58 private key"
                  : "Mnemonic phrase"}
              </label>
              <textarea
                value={importValue}
                onChange={(e) => setImportValue(e.target.value)}
                rows={importType === "privateKey" ? 3 : 4}
                className="w-full rounded-lg border border-white/10 bg-[#050509] px-3 py-2 text-xs text-white outline-none focus:border-[#17FF9A]/70"
                placeholder={
                  importType === "privateKey"
                    ? "3o7L7sQWg... (base58 secret key)"
                    : "shift thank video tourist amused skirt circle load shadow clinic hand because"
                }
              />
              <p className="text-[10px] text-[#C0C0C0]/80">
                This data is used only once to derive your wallet and is never
                shared with other users.
              </p>
            </div>

            {/* Wallet name */}
            <div className="space-y-1">
              <label className="text-[11px] text-[#C0C0C0]">Wallet name</label>
              <input
                value={importName}
                onChange={(e) => setImportName(e.target.value)}
                placeholder="mysol-imported"
                className="w-full rounded-lg border border-white/10 bg-[#050509] px-3 py-2 text-xs text-white outline-none focus:border-[#17FF9A]/70"
              />
              <p className="text-[10px] text-[#C0C0C0]/80">
                Use only letters, numbers, dashes or underscores. No spaces.
              </p>
            </div>

            {importError && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] text-red-100">
                {importError}
              </div>
            )}

            <div className="rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-[10px] text-yellow-100">
              Security reminder: anyone with this key or mnemonic can fully
              control your funds. Paste only in trusted environments and store
              it securely offline.
            </div>
          </div>

          <DialogFooter className="mt-4 flex justify-between">
            <Button
              variant="outline"
              size="sm"
              className="border-white/30 bg-white/5 text-xs text-[#C0C0C0] hover:bg-white/10"
              onClick={() => setImportOpen(false)}
              disabled={importLoading}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              className="bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] text-xs text-[#0A0A0F]"
              onClick={handleSubmitImportWallet}
              disabled={importLoading}
            >
              {importLoading ? "Importing..." : "Import wallet"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={authOpen} onOpenChange={setAuthOpen}>
        <DialogContent className="max-w-md border border-white/20 bg-[#050509] text-white">
          <DialogHeader>
            <DialogTitle className="text-base">
              {authMode === "login" ? "Login zkID" : "Register zkID"}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#C0C0C0]">
              {authMode === "login"
                ? "Login with your zkID credentials and verify on-chain."
                : "Create a new zkID identity. Your credentials will be used to encrypt your identity keypair."}
            </DialogDescription>
          </DialogHeader>

          {/* Switch mode */}
          <div className="mt-2 flex gap-2 text-[11px]">
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              className={`flex-1 rounded-full border px-3 py-1 ${
                authMode === "login"
                  ? "border-[#17FF9A] bg-gradient-to-r from-[#17FF9A]/20 to-[#00FFA3]/10 text-white"
                  : "border-white/10 bg-white/5 text-[#C0C0C0]"
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("register")}
              className={`flex-1 rounded-full border px-3 py-1 ${
                authMode === "register"
                  ? "border-[#17FF9A] bg-gradient-to-r from-[#17FF9A]/20 to-[#00FFA3]/10 text-white"
                  : "border-white/10 bg-white/5 text-[#C0C0C0]"
              }`}
            >
              Register
            </button>
          </div>

          <div className="mt-4 space-y-3 text-xs">
            {/* Username */}
            <div className="space-y-1">
              <label className="text-[11px] text-[#C0C0C0]">Username</label>
              <input
                value={authUsername}
                onChange={(e) => setAuthUsername(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#050509] px-3 py-2 text-xs text-white outline-none focus:border-[#17FF9A]/70"
                placeholder="zkbuilder"
              />
            </div>

            {/* Password */}
            <div className="space-y-1">
              <label className="text-[11px] text-[#C0C0C0]">Password</label>
              <input
                type="password"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#050509] px-3 py-2 text-xs text-white outline-none focus:border-[#17FF9A]/70"
                placeholder="••••••••"
              />
              <p className="text-[10px] text-[#C0C0C0]/80">
                {authMode === "register"
                  ? "Used to encrypt your identity keypair locally."
                  : "We never print your password in the terminal or logs."}
              </p>
            </div>

            {authError && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-[11px] text-red-100">
                {authError}
              </div>
            )}
          </div>

          <DialogFooter className="mt-4 flex justify-between">
            <Button
              variant="outline"
              size="sm"
              className="border-white/30 bg-white/5 text-xs text-[#C0C0C0] hover:bg-white/10"
              onClick={() => setAuthOpen(false)}
              disabled={authLoading}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              className="bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] text-xs text-[#0A0A0F]"
              onClick={handleSubmitAuth}
              disabled={authLoading}
            >
              {authLoading
                ? authMode === "login"
                  ? "Logging in..."
                  : "Registering..."
                : authMode === "login"
                ? "Login & verify"
                : "Register zkID"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={logoutOpen} onOpenChange={setLogoutOpen}>
        <DialogContent className="max-w-sm border border-white/20 bg-[#0A0A0F] text-white">
          <DialogHeader>
            <DialogTitle className="text-base">Logout zkID</DialogTitle>
            <DialogDescription className="text-xs text-[#C0C0C0]">
              This will clear your authentication session. You will need to
              login again using your zkID username and password.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 rounded-lg border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-[11px] text-yellow-200">
            Logging out removes your current session but does NOT delete your
            zkID identity.
          </div>

          <DialogFooter className="mt-4 flex justify-between">
            <Button
              variant="outline"
              size="sm"
              className="border-white/30 bg-white/5 text-xs text-[#C0C0C0] hover:bg-white/10"
              onClick={() => setLogoutOpen(false)}
              disabled={logoutLoading}
            >
              Cancel
            </Button>

            <Button
              size="sm"
              className="bg-gradient-to-r from-red-400 to-red-600 text-xs text-white"
              onClick={handleSubmitLogout}
              disabled={logoutLoading}
            >
              {logoutLoading ? "Logging out..." : "Logout"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Top bar */}
      <header className="border-b border-white/10 bg-[#050509]/80 backdrop-blur">
        <div className="mx-auto flex max-w-[100rem] items-center justify-between px-4 py-4 md:px-6">
          <Link to="/">
            <div className="flex items-center gap-3 hover-elevate px-3 py-2 rounded transition-all cursor-pointer">
              <img src={LOGO} alt="ZKEncrypt AI" className="w-10 h-10" />
              <div>
                <h1 className="text-lg md:text-xl font-black text-primary leading-none">
                  ZKGate Developer Portal
                </h1>
                <p className="text-xs text-muted-foreground leading-none mt-0.5">
                  Manage API access & module integrations
                </p>
              </div>
            </div>
          </Link>
          <div className="flex items-center gap-3 text-xs">
            <span className="rounded-full bg-white/5 px-3 py-1 text-[#C0C0C0]">
              Project:{" "}
              <span className="font-semibold text-white">my-zkgate-app</span>
            </span>
            <span className="rounded-full border border-[#17FF9A]/40 bg-[#0A0A0F] px-3 py-1 text-[#17FF9A]">
              Environment: testnet
            </span>
            {user ? (
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-[11px] text-[#C0C0C0]">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  {user.username}
                  <span className="font-mono text-[#17FF9A]">#{user.zkId}</span>
                </span>
                <button
                  onClick={handleOpenLogout}
                  className="rounded-full border border-red-500/40 bg-red-500/10 px-3 py-1 text-[11px] text-red-200 hover:bg-red-500/20"
                >
                  Logout
                </button>
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleOpenLogin}
                  className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[11px] text-[#C0C0C0] hover:border-white/40"
                >
                  Login zkID
                </button>
                <button
                  type="button"
                  onClick={handleOpenRegister}
                  className="rounded-full bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] px-3 py-1 text-[11px] font-semibold text-[#0A0A0F]"
                >
                  Register
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[100rem] px-4 py-6 md:px-6 md:py-10">
        {/* Intro */}
        <section className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-semibold md:text-3xl">Dashboard</h1>
            <p className="mt-1 max-w-xl text-sm text-[#C0C0C0]">
              Use this dashboard to manage API tokens and access ZKGate modules:
              ZK Terminal, Pools, Wallet, Launchpad, DEX and SDK / API tools.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px]">
            {/* ZK Terminal - Live */}
            <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-[#C0C0C0]">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              ZK Terminal:
              <span className="font-semibold text-emerald-300">Live</span>
            </span>

            {/* ZK Pool - In Progress */}
            <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-[#C0C0C0]">
              <span className="h-1.5 w-1.5 rounded-full bg-yellow-400" />
              ZK Pool:
              <span className="font-semibold text-yellow-300">In Progress</span>
            </span>

            {/* ZK Wallet - In Progress */}
            <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-[#C0C0C0]">
              <span className="h-1.5 w-1.5 rounded-full bg-yellow-400" />
              ZK Wallet:
              <span className="font-semibold text-yellow-300">In Progress</span>
            </span>

            {/* ZK Launchpad - Planned */}
            <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-[#C0C0C0]">
              <span className="h-1.5 w-1.5 rounded-full bg-sky-400" />
              ZK Launchpad:
              <span className="font-semibold text-sky-300">Planned</span>
            </span>

            {/* ZK DEX / AMM - In Progress */}
            <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-[#C0C0C0]">
              <span className="h-1.5 w-1.5 rounded-full bg-yellow-400" />
              ZK DEX / AMM:
              <span className="font-semibold text-yellow-300">In Progress</span>
            </span>

            {/* ZK SDK / API - Testing */}
            <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-[#C0C0C0]">
              <span className="h-1.5 w-1.5 rounded-full bg-purple-400" />
              ZK SDK / API:
              <span className="font-semibold text-purple-300">Testing</span>
            </span>

            {/* Color Info */}
            {/* <span className="inline-flex items-center gap-1 rounded-full bg-white/5 px-3 py-1 text-[#C0C0C0]">
              Primary Teal: <span className="text-[#17FF9A]">#17FF9A</span>
            </span> */}
          </div>
        </section>

        {/* Tabs */}
        <section className="mb-8">
          <div className="flex flex-wrap gap-2 rounded-2xl border border-white/10 bg-[#050509] p-2">
            {tabs.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 rounded-xl px-3 py-2 text-xs transition-all ${
                    active
                      ? "bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] text-[#0A0A0F] font-semibold shadow-lg shadow-emerald-500/30"
                      : "bg-transparent text-[#C0C0C0] hover:bg-white/5"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      active ? "bg-black" : "bg-white/40"
                    }`}
                  />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* CONTENT BY TAB */}
        {activeTab === "tokens" && (
          <section className="rounded-2xl border border-white/10 bg-[#07070C] p-5">
            {/* Header */}
            <div className="mb-4 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold">API Tokens</h2>
                <p className="text-[11px] text-[#C0C0C0]">
                  Create, view and revoke API tokens used by your backend
                  services and @zkgate/sdk clients.
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerateKey}
                className="rounded-full bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] px-3 py-1 text-[11px] font-semibold text-[#0A0A0F]"
              >
                Generate new key
              </button>
            </div>
            {/* Token list */}
            <div className="space-y-3">
              {apiKeys.length === 0 ? (
                <p className="text-xs text-[#C0C0C0]">
                  No API tokens yet. Click{" "}
                  <span className="font-semibold text-[#17FF9A]">
                    Generate new key
                  </span>{" "}
                  to get started.
                </p>
              ) : (
                apiKeys.map((k) => (
                  <div
                    key={k.id}
                    className="rounded-t-xl border border-b-0 border-white/10 bg-white/5 px-3 py-3 text-xs"
                  >
                    <div className="mb-1 flex items-center justify-between">
                      <span className="font-medium text-white">{k.label}</span>
                      <span className="text-[10px] text-[#C0C0C0]">
                        Created: {k.createdAt}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-[#C0C0C0]">
                        {k.key}
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopy(k.key)}
                          className="rounded-full bg-[#0A0A0F] px-2 py-1 text-[10px] text-[#C0C0C0] hover:bg-white/10"
                        >
                          Copy
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRevoke(k.id)}
                          className="rounded-full border border-red-500/40 bg-red-500/10 px-2 py-1 text-[10px] text-red-200 hover:bg-red-500/20"
                        >
                          Revoke
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-b-xl border border-t-0 bg-white/5 px-3 py-2 text-[11px] text-[#C0C0C0]">
              <p>
                Best practice: create separate tokens per environment or
                microservice and store them only in{" "}
                <span className="font-semibold text-[#17FF9A]">
                  environment variables
                </span>
                .
              </p>
            </div>
            {/* Metrics + chart layout */}
            <div className="mt-4 mb-6 grid gap-3 md:grid-cols-4">
              <div className="rounded-xl border border-white/10 bg-[#050509] px-3 py-3">
                <p className="text-[11px] text-[#C0C0C0]">Active tokens</p>
                <p className="mt-1 text-xl font-semibold">{apiKeys.length}</p>
                <p className="mt-1 text-[11px] text-[#C0C0C0]/80">
                  Per project / environment
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#050509] px-3 py-3">
                <p className="text-[11px] text-[#C0C0C0]">
                  Requests (last 24h)
                </p>
                <p className="mt-1 text-xl font-semibold">182,940</p>
                <p className="mt-1 text-[11px] text-emerald-300">
                  +12.4% vs previous day
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#050509] px-3 py-3">
                <p className="text-[11px] text-[#C0C0C0]">Usage (last 30d)</p>
                <p className="mt-1 text-xl font-semibold">$132.48</p>
                <p className="mt-1 text-[11px] text-[#C0C0C0]/80">
                  Billed in USDC or stablecoin
                </p>
              </div>

              <div className="rounded-xl border border-white/10 bg-[#050509] px-3 py-3">
                <p className="text-[11px] text-[#C0C0C0]">Rate limit health</p>
                <p className="mt-1 text-xl font-semibold text-emerald-300">
                  OK
                </p>
                <p className="mt-1 text-[11px] text-[#C0C0C0]/80">
                  0 hard throttles in last 24h
                </p>
              </div>
            </div>
            {/* Mock chart */}
            <div className="rounded-xl border border-white/10 bg-[#050509] px-4 py-3">
              <div className="mb-2 flex items-center justify-between text-[11px] text-[#C0C0C0]">
                <span>Traffic (last 7 days)</span>
                <span className="rounded-full bg-white/5 px-2 py-0.5">
                  Requests / day
                </span>
              </div>
              <div className="flex h-[18rem] items-end gap-2">
                {usageHistory.map((u) => (
                  <div
                    key={u.label}
                    className="flex flex-1 flex-col items-center h-full"
                  >
                    <div className="relative flex h-full w-full items-end">
                      <div
                        className="w-full rounded-t-lg bg-gradient-to-t from-emerald-400 to-teal-300"
                        style={{
                          height: `${(u.requests / maxRequests) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="mt-1 text-[10px] text-[#C0C0C0]/80">
                      {u.label}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-2 text-[10px] text-[#C0C0C0]/70">
                Peak day: <span className="text-[#17FF9A]">Fri</span> · Approx.{" "}
                <span className="text-[#17FF9A]">32.5k</span> requests
              </div>
            </div>
          </section>
        )}
        {activeTab === "sdk" && (
          <section className="rounded-2xl border border-white/10 bg-[#07070C] p-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#C0C0C0]/70">
                  ZK SDK / API Playground
                </p>
                <h2 className="mt-1 text-lg font-semibold">
                  Try ZKGate REST APIs
                </h2>
                <p className="text-[11px] text-[#C0C0C0]">
                  Use your API token to call core endpoints like deposit,
                  private actions and withdrawals.
                </p>
              </div>
              <button
                type="button"
                className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[11px] text-[#C0C0C0] hover:border-white/40"
              >
                Full API docs
              </button>
            </div>

            <div className="mb-3 grid gap-3 text-xs md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
              {/* Endpoint list */}
              <div className="space-y-2 rounded-xl bg-white/5 p-2">
                {sdkEndpoints.map((ep) => {
                  const active = ep.id === selectedEndpointId;
                  return (
                    <button
                      key={ep.id}
                      onClick={() => {
                        setSelectedEndpointId(ep.id);
                        setRequestBody(ep.bodyExample ?? "");
                      }}
                      className={`flex w-full flex-col items-start rounded-lg px-3 py-2 text-left transition-colors ${
                        active
                          ? "bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] text-[#0A0A0F]"
                          : "bg-transparent text-[#C0C0C0] hover:bg-white/10"
                      }`}
                    >
                      <span className="flex items-center gap-2 text-[11px]">
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono ${
                            active
                              ? "bg-[#0A0A0F]/40"
                              : "bg-white/10 text-[#17FF9A]"
                          }`}
                        >
                          {ep.method}
                        </span>
                        <span className="font-mono">{ep.path}</span>
                      </span>
                      <span className="mt-1 text-[11px]">{ep.title}</span>
                    </button>
                  );
                })}
              </div>

              {/* Request builder */}
              <div className="flex flex-col rounded-xl bg-white/5 p-3">
                <p className="mb-1 text-[11px] font-medium text-white">
                  {activeEndpoint.title}
                </p>
                <p className="mb-2 text-[11px] text-[#C0C0C0]">
                  {activeEndpoint.description}
                </p>

                <div className="mb-2 flex items-center justify-between text-[11px] text-[#C0C0C0]">
                  <span>
                    {activeEndpoint.method}{" "}
                    <span className="font-mono">{activeEndpoint.path}</span>
                  </span>
                  <span className="rounded-full bg-[#0A0A0F] px-2 py-0.5 text-[10px]">
                    base URL: <span className="text-[#17FF9A]">API_URL</span>
                  </span>
                </div>

                {activeEndpoint.method === "POST" && (
                  <>
                    <label className="mb-1 text-[11px] text-[#C0C0C0]">
                      Request body (JSON)
                    </label>
                    <textarea
                      value={requestBody}
                      onChange={(e) => setRequestBody(e.target.value)}
                      className="mb-2 h-60 w-full rounded-lg border border-white/10 bg-[#050509] p-2 font-mono text-[11px] text-[#C0C0C0] outline-none focus:border-[#17FF9A]/60"
                    />
                  </>
                )}

                <button
                  type="button"
                  onClick={handleTryRequest}
                  className="mt-auto rounded-full bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] px-3 py-2 text-[11px] font-semibold text-[#0A0A0F]"
                >
                  Send test request
                </button>
              </div>
            </div>

            <div className="mt-auto rounded-xl border border-white/10 bg-white/5 px-3 py-3 text-[11px] text-[#C0C0C0]">
              <p>
                The playground is meant for quick experiments. For real
                integrations, use the official{" "}
                <span className="font-mono">@zkgate/sdk</span> client and secure
                your API token via environment variables.
              </p>
            </div>
          </section>
        )}
        {activeTab === "terminal" && (
          <section className="mt-6 rounded-2xl border border-white/10 bg-[#07070C] p-5">
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#C0C0C0]/70">
                  ZK Terminal
                </p>
                <h2 className="mt-1 text-lg font-semibold">
                  Operations Console
                </h2>
                <p className="text-[11px] text-[#C0C0C0]">
                  Interact with zkID, proofs, pools and cross-chain bridge via
                  the live ZKGate shell.
                </p>
              </div>
            </div>

            {/* Shell */}
            <div className="rounded-xl border border-white/10 bg-black/60 p-2">
              <ZkTerminal />
            </div>
          </section>
        )}

        {activeTab === "wallet" && (
          <section className="mt-6 rounded-2xl border border-white/10 bg-[#07070C] p-5">
            {/* Header */}
            <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <p className="text-[11px] uppercase tracking-[0.16em] text-[#C0C0C0]/70">
                  ZK Wallet
                </p>
                <h2 className="mt-1 text-lg font-semibold">
                  Wallet Management
                </h2>
                <p className="text-[11px] text-[#C0C0C0]">
                  Manage ZEC and SOL wallets with a friendly UI instead of
                  terminal commands. All operations still go through the same
                  backend.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <div className="flex items-center gap-2 rounded-full bg-white/5 px-3 py-1">
                  <span className="text-[#C0C0C0]">Filter:</span>
                  <button
                    onClick={() => setWalletChainFilter("all")}
                    className={`rounded-full px-2 py-0.5 ${
                      walletChainFilter === "all"
                        ? "bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] text-[#0A0A0F] font-semibold"
                        : "bg-[#0A0A0F] text-[#C0C0C0]"
                    }`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setWalletChainFilter("sol")}
                    className={`rounded-full px-2 py-0.5 ${
                      walletChainFilter === "sol"
                        ? "bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] text-[#0A0A0F] font-semibold"
                        : "bg-[#0A0A0F] text-[#C0C0C0]"
                    }`}
                  >
                    SOL
                  </button>
                  <button
                    onClick={() => setWalletChainFilter("zec")}
                    className={`rounded-full px-2 py-0.5 ${
                      walletChainFilter === "zec"
                        ? "bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] text-[#0A0A0F] font-semibold"
                        : "bg-[#0A0A0F] text-[#C0C0C0]"
                    }`}
                  >
                    ZEC
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleCreateWallet("sol")}
                    className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[11px] text-[#C0C0C0] hover:border-white/40"
                  >
                    Create wallet
                  </button>
                  <button
                    type="button"
                    onClick={handleImportWallet}
                    className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[11px] text-[#C0C0C0] hover:border-white/40"
                  >
                    Import existing SOL wallet
                  </button>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="space-y-3 text-xs">
              {walletLoading && (
                <div className="rounded-xl bg-white/5 px-3 py-3 text-[#C0C0C0]">
                  Loading wallets...
                </div>
              )}

              {walletError && (
                <div className="rounded-xl border border-yellow-500/40 bg-yellow-500/10 px-3 py-3 text-[11px] text-yellow-100">
                  {walletError}
                </div>
              )}

              {!walletLoading && filteredWallets.length === 0 && (
                <div className="rounded-xl bg-white/5 px-3 py-3 text-[#C0C0C0]">
                  No wallets found for this filter.
                  <br />
                  <span className="text-[11px]">
                    Create your first wallet with{" "}
                    <span className="font-mono text-[#17FF9A]">
                      zk wallet create sol mysol
                    </span>{" "}
                    or use the buttons above.
                  </span>
                </div>
              )}

              {!walletLoading && filteredWallets.length > 0 && (
                <div className="overflow-hidden rounded-2xl border border-white/10 bg-black/40">
                  <div className="grid grid-cols-[1.5fr_1fr_2fr_0.7fr_1.2fr] gap-2 border-b border-white/10 bg-white/5 px-3 py-2 text-[11px] font-medium text-[#C0C0C0]">
                    <span>Name / ID</span>
                    <span>Blockchain</span>
                    <span>Address</span>
                    <span>Active</span>
                    <span className="text-right">Actions</span>
                  </div>

                  {filteredWallets.map((w) => (
                    <div
                      key={w.id}
                      className="grid grid-cols-[1.5fr_1fr_2fr_0.7fr_1.2fr] gap-2 border-t border-white/5 px-3 py-2 text-[11px]"
                    >
                      <div className="flex flex-col">
                        <span className="font-medium text-white">
                          {w.name || "(unnamed)"}
                        </span>
                        <span className="font-mono text-[10px] text-[#C0C0C0]">
                          {w.id}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            w.blockchain === "sol"
                              ? "bg-sky-400"
                              : w.blockchain === "zec"
                              ? "bg-amber-400"
                              : "bg-white/40"
                          }`}
                        />
                        <span className="uppercase">
                          {w.blockchain.toUpperCase()}
                        </span>
                      </div>
                      <div className="font-mono text-[10px] text-[#C0C0C0]">
                        {shortAddr(w.address)}
                      </div>
                      <div className="flex items-center">
                        {w.isActive ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300">
                            ● Active
                          </span>
                        ) : (
                          <span className="text-[10px] text-[#C0C0C0]/70">
                            —
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-end gap-1">
                        {!w.isActive && (
                          <button
                            onClick={() => handleSwitchWallet(w.id)}
                            className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-[#C0C0C0] hover:bg-white/20"
                          >
                            Switch
                          </button>
                        )}
                        <button
                          onClick={() => handleBackupWallet(w.id)}
                          className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] text-[#C0C0C0] hover:bg-white/20"
                        >
                          Backup
                        </button>
                        <button
                          onClick={() => handleDeleteWallet(w.id)}
                          className="rounded-full border border-red-500/40 bg-red-500/10 px-2 py-0.5 text-[10px] text-red-200 hover:bg-red-500/20"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <p className="mt-4 text-[10px] text-[#C0C0C0]/70">
              Tip: this UI maps directly to the terminal commands you already
              have:{" "}
              <span className="font-mono text-[#17FF9A]">
                zk wallet list / create / import / switch / delete / backup
              </span>
              . You can keep both experiences for power users and regular users.
            </p>
          </section>
        )}

        {activeTab !== "tokens" &&
          activeTab !== "sdk" &&
          activeTab !== "terminal" &&
          activeTab !== "wallet" && (
            <section className="rounded-2xl border border-white/10 bg-[#07070C] p-5">
              {(() => {
                const meta = modulesMeta[activeTab];

                return (
                  <>
                    <div className="mb-3 flex items-center justify-between">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.16em] text-[#C0C0C0]/70">
                          Module
                        </p>
                        <h2 className="mt-1 text-lg font-semibold">
                          {meta.name}
                        </h2>
                        <p className="text-[11px] text-[#C0C0C0]">
                          {meta.short}
                        </p>
                      </div>
                      <button
                        type="button"
                        className="rounded-full border border-white/20 bg-white/5 px-3 py-1 text-[11px] text-[#C0C0C0] hover:border-white/40"
                      >
                        View docs
                      </button>
                    </div>

                    <p className="mb-4 text-sm text-[#C0C0C0]">
                      {meta.description}
                    </p>
                  </>
                );
              })()}
            </section>
          )}
      </main>
    </div>
  );
};
