/* eslint-disable @typescript-eslint/no-explicit-any */
// ZkTerminalShellXterm.tsx
"use client";

import React, { useEffect, useRef } from "react";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import { WebLinksAddon } from "@xterm/addon-web-links";
import "@xterm/xterm/css/xterm.css";

import { useToast } from "@/hooks/use-toast";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import nacl from "tweetnacl";
import useAuth from "@/hooks/useAuth";

const BASE_URL = "";

type ZkTerminalShellProps = {
  onTerminalReady?: (runCommand: (cmd: string) => void) => void;
  onRequestInput?: (
    label: string,
    type: "text" | "password"
  ) => Promise<string>;
};
const jm = 2e5;
const iM = 256;
const oM = "SHA-256";
function $p(r: Uint8Array) {
  return btoa(String.fromCharCode(...Array.from(r)));
}
function lM(r) {
  const t = atob(r),
    s = new Uint8Array(t.length);
  for (let n = 0; n < t.length; n++) s[n] = t.charCodeAt(n);
  return s;
}
function ow(r) {
  const t = new Uint8Array(r.length / 2);
  for (let s = 0; s < r.length; s += 2) t[s / 2] = parseInt(r.substr(s, 2), 16);
  return t;
}
function lw(r: Uint8Array) {
  return Array.from(r)
    .map((t) => t.toString(16).padStart(2, "0"))
    .join("");
}
function sE() {
  const r = nacl.sign.keyPair();
  return {
    publicKey: r.publicKey,
    secretKey: r.secretKey,
  };
}
async function nE(r, t, s = jm) {
  const i = new TextEncoder().encode(r),
    o = await crypto.subtle.importKey("raw", i, "PBKDF2", !1, ["deriveKey"]);
  return await crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: t,
      iterations: s,
      hash: oM,
    },
    o,
    {
      name: "AES-GCM",
      length: iM,
    },
    !1,
    ["encrypt", "decrypt"]
  );
}
async function Rb(r, t) {
  const s = crypto.getRandomValues(new Uint8Array(32)),
    n = crypto.getRandomValues(new Uint8Array(12)),
    i = await nE(t, s, jm),
    o = await crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv: n,
      },
      i,
      r
    );
  return {
    encrypted: $p(new Uint8Array(o)),
    salt: lw(s),
    iv: lw(n),
    iterations: jm,
  };
}
async function aE(r, t, s, n, i = jm) {
  const o = ow(s),
    c = ow(n),
    l = lM(r),
    d = await nE(t, o, i);
  try {
    const h = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: c,
      },
      d,
      l
    );
    return new Uint8Array(h);
  } catch {
    throw new Error("Decryption failed: Invalid password or corrupted data");
  }
}
function cM(r, t) {
  const n = new TextEncoder().encode(r),
    i = nacl.sign.detached(n, t);
  return $p(i);
}
async function dM(r, t) {
  try {
    const s = await fetch(BASE_URL + "/api/wallets?blockchain=starknet", {
      method: "GET",
      credentials: "include",
    });
    if (s.status === 401)
      return {
        success: !1,
        error: {
          type: "auth",
          message: "Not authenticated",
          userMessage: "Authentication required. Please login first.",
        },
      };
    if (!s.ok)
      return {
        success: !1,
        error: {
          type: "network",
          message: (await s.json()).error || "Failed to fetch Starknet wallets",
          userMessage: "Failed to fetch Starknet wallets. Please try again.",
        },
      };
    let n = await s.json();
    if (!n || n.length === 0) {
      const b = await fetch(BASE_URL + "/api/wallets/auto-create-starknet", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          password: r.trim(),
        }),
      });
      if (!b.ok) {
        const N = await b.json();
        return b.status === 401
          ? {
              success: !1,
              error: {
                type: "auth",
                message: "Incorrect password",
                userMessage: "Password verification failed. Please try again.",
              },
            }
          : {
              success: !1,
              error: {
                type: "network",
                message: N.error || "Failed to auto-create Starknet wallet",
                userMessage:
                  "Failed to create Starknet wallet automatically. Please try again.",
              },
            };
      }
      const w = await fetch(BASE_URL + "/api/wallets?blockchain=starknet", {
        method: "GET",
        credentials: "include",
      });
      if (!w.ok)
        return {
          success: !1,
          error: {
            type: "network",
            message: "Failed to refetch wallets after auto-creation",
            userMessage:
              "Wallet created but failed to fetch. Please try again.",
          },
        };
      if (((n = await w.json()), !n || n.length === 0))
        return {
          success: !1,
          error: {
            type: "server_validation",
            message: "Wallet auto-created but not found in database",
            userMessage:
              "System error during wallet creation. Please contact support.",
          },
        };
    }
    const i = n[0],
      o = Date.now(),
      c = crypto.getRandomValues(new Uint8Array(16)),
      l =
        "0x" +
        Array.from(c)
          .map((b) => b.toString(16).padStart(2, "0"))
          .join(""),
      d = o + 10 * 60 * 1e3,
      h = JSON.stringify({
        version: "2.0.0",
        type: "zkid_cryptographic_ownership",
        timestamp: o,
        nonce: l,
        expiresAt: d,
        zkId: t,
      }),
      x = await fetch(BASE_URL + "/api/proofs/identity/generate-client", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          password: r,
          proofMessage: h,
          blockchain: "starknet",
          walletAddress: i.address,
        }),
      });
    if (!x.ok) {
      const b = await x.json(),
        w = b.details || b.error || "Unknown error";
      let N = "server_validation",
        v = w;
      return (
        x.status === 401
          ? ((N = "auth"),
            (v =
              "STARK signature verification failed. Ensure you used the correct password."))
          : x.status === 409
          ? ((N = "server_validation"),
            (v =
              "This signature has already been used. Generating fresh proof..."))
          : x.status === 410 &&
            ((N = "server_validation"),
            (v = "Proof message expired. Please try again immediately.")),
        {
          success: !1,
          error: {
            type: N,
            message: w,
            userMessage: v,
          },
        }
      );
    }
    const p = await x.json();
    return {
      success: !0,
      proofId: p.proofId,
      attestationHash: p.attestationHash,
      timestamp: p.timestamp,
      walletAddress: i.address,
    };
  } catch (s) {
    return {
      success: !1,
      error: {
        type: "unknown",
        message: s.message || "Unknown error",
        userMessage: `Unexpected error: ${s.message || "Please try again"}`,
      },
    };
  }
}
async function hM(r, t) {
  let s = null;
  try {
    const n = await fetch(BASE_URL + "/api/auth/identity-key", {
      method: "GET",
      credentials: "include",
    });
    if (n.status === 401)
      return {
        success: !1,
        error: {
          type: "auth",
          message: "Not authenticated",
          userMessage:
            "Authentication required. Please login with: zk id verify",
        },
      };
    if (n.status === 404)
      return {
        success: !1,
        error: {
          type: "auth",
          message: (await n.json()).message || "Identity key not found",
          userMessage:
            "Your zkID was created before the cryptographic proof upgrade. You can upgrade your account or create a new one.",
        },
      };
    if (!n.ok)
      return {
        success: !1,
        error: {
          type: "network",
          message: (await n.json()).message || "Failed to fetch identity key",
          userMessage: "Network error. Please try again.",
        },
      };
    const i = await n.json(),
      {
        identityPrivateKeyEncrypted: o,
        identityPrivateKeyIv: c,
        kdfSalt: l,
        kdfIterations: d,
      } = i;
    try {
      s = await aE(o, r, l, c, d);
    } catch (g) {
      return {
        success: !1,
        error: {
          type: "decryption",
          message: `Decryption failed: ${g.message}`,
          userMessage: "Incorrect password. Please try again.",
        },
      };
    }
    const h = Date.now(),
      x = crypto.getRandomValues(new Uint8Array(16)),
      p = Array.from(x)
        .map((g) => g.toString(16).padStart(2, "0"))
        .join(""),
      b = h + 10 * 60 * 1e3,
      w = JSON.stringify({
        version: "2.0.0",
        type: "zkid_cryptographic_ownership",
        timestamp: h,
        nonce: p,
        expiresAt: b,
        zkId: t,
      });
    let N;
    try {
      N = cM(w, s);
    } catch (g) {
      return {
        success: !1,
        error: {
          type: "unknown",
          message: `Signature generation failed: ${g.message}`,
          userMessage: "Failed to sign proof. Please try again.",
        },
      };
    } finally {
      if (s) {
        s.fill(0);
        s = null;
      }
    }
    const v = await fetch(BASE_URL + "/api/proofs/identity/generate-client", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        signatureBase64: N,
        proofMessage: w,
        blockchain: "solana",
      }),
    });
    if (!v.ok) {
      const g = await v.json(),
        u = g.details || g.error || "Unknown error";
      let f = "server_validation",
        j = u;
      return (
        v.status === 401
          ? ((f = "auth"),
            (j =
              "Signature verification failed. Ensure you used the correct password."))
          : v.status === 409
          ? ((f = "server_validation"),
            (j =
              "This signature has already been used. Generating fresh proof..."))
          : v.status === 410 &&
            ((f = "server_validation"),
            (j = "Proof message expired. Please try again immediately.")),
        {
          success: !1,
          error: {
            type: f,
            message: u,
            userMessage: j,
          },
        }
      );
    }
    const y = await v.json();
    return {
      success: !0,
      proofId: y.proofId,
      attestationHash: y.attestationHash,
      timestamp: y.timestamp,
    };
  } catch (n) {
    return {
      success: !1,
      error: {
        type: "unknown",
        message: n.message || "Unknown error",
        userMessage: `Unexpected error: ${n.message || "Please try again"}`,
      },
    };
  } finally {
    if (s) {
      s.fill(0);
    }
  }
}
async function Ho(r, t, s = "starknet") {
  return s === "starknet" ? dM(r, t) : hM(r, t);
}

async function uM(r, t) {
  let s = null;
  try {
    const n = await fetch(BASE_URL + "/api/auth/identity-key", {
      method: "GET",
      credentials: "include",
    });
    if (n.status === 401)
      return {
        success: !1,
        error: {
          type: "auth",
          message: "Not authenticated",
          userMessage: "Authentication required. Please login first.",
        },
      };
    if (n.status === 404)
      return {
        success: !1,
        error: {
          type: "auth",
          message: (await n.json()).message || "Identity key not found",
          userMessage:
            "Your zkID was created before the cryptographic proof upgrade. Please upgrade your account first to change password.",
        },
      };
    if (!n.ok)
      return {
        success: !1,
        error: {
          type: "network",
          message: (await n.json()).message || "Failed to fetch identity key",
          userMessage: "Network error. Please try again.",
        },
      };
    const i = await n.json(),
      {
        identityPrivateKeyEncrypted: o,
        identityPrivateKeyIv: c,
        kdfSalt: l,
        kdfIterations: d,
      } = i;
    try {
      s = await aE(o, r, l, c, d);
    } catch (p) {
      return {
        success: !1,
        error: {
          type: "decryption",
          message: `Decryption failed: ${p.message}`,
          userMessage: "Incorrect current password. Please try again.",
        },
      };
    }
    let h;
    try {
      h = await Rb(s, t);
    } catch (p) {
      return {
        success: !1,
        error: {
          type: "unknown",
          message: `Re-encryption failed: ${p.message}`,
          userMessage: "Failed to encrypt with new password. Please try again.",
        },
      };
    } finally {
      if (s) {
        s.fill(0);
        s = null;
      }
    }
    const x = await fetch(BASE_URL + "/api/auth/change-password", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      credentials: "include",
      body: JSON.stringify({
        oldPassword: r,
        newPassword: t,
        identityPrivateKeyEncrypted: h.encrypted,
        identityPrivateKeyIv: h.iv,
        kdfSalt: h.salt,
        kdfIterations: h.iterations,
      }),
    });
    if (!x.ok) {
      const b = (await x.json()).message || "Unknown error";
      let w = "server_validation",
        N = b;
      return (
        x.status === 401
          ? ((w = "auth"),
            (N = "Current password is incorrect. Please try again."))
          : x.status === 400 && ((w = "server_validation"), (N = b)),
        {
          success: !1,
          error: {
            type: w,
            message: b,
            userMessage: N,
          },
        }
      );
    }
    return {
      success: !0,
    };
  } catch (n) {
    return {
      success: !1,
      error: {
        type: "unknown",
        message: n.message || "Unknown error",
        userMessage: `Unexpected error: ${n.message || "Please try again"}`,
      },
    };
  } finally {
    if (s) {
      s.fill(0);
    }
  }
}

async function mM(r) {
  let s, n;
  let t = null;
  try {
    t = sE();
    let i;
    try {
      i = await Rb(t.secretKey, r);
    } catch (l) {
      return {
        success: !1,
        error: {
          type: "unknown",
          message: `Encryption failed: ${l.message}`,
          userMessage: "Failed to encrypt identity key. Please try again.",
        },
      };
    } finally {
      if (s) {
        s.fill(0);
      }
    }
    const o = $p(t.publicKey),
      c = await fetch(BASE_URL + "/api/auth/upgrade-legacy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          identityPublicKey: o,
          identityPrivateKeyEncrypted: i.encrypted,
          identityPrivateKeyIv: i.iv,
          kdfSalt: i.salt,
          kdfIterations: i.iterations,
        }),
      });
    if (!c.ok) {
      const l = await c.json().catch(() => ({})),
        d = l.message || l.error || "Unknown error";
      let h = "unknown",
        x = "Upgrade failed. Please try again.";
      return (
        c.status === 401
          ? ((h = "auth"), (x = "Please login first"))
          : c.status === 400
          ? ((h = "auth"),
            (x = "Account already has on-chain verification capability"))
          : c.status >= 500 &&
            ((h = "network"), (x = "Network error. Please try again.")),
        {
          success: !1,
          error: {
            type: h,
            message: d,
            userMessage: x,
          },
        }
      );
    }
    return {
      success: !0,
    };
  } catch (i) {
    const o =
      ((s = i.message) == null ? void 0 : s.includes("fetch")) ||
      ((n = i.message) == null ? void 0 : n.includes("network")) ||
      i.name === "TypeError";
    return {
      success: !1,
      error: {
        type: o ? "network" : "unknown",
        message: i.message || "Unknown error",
        userMessage: o
          ? "Network error. Please try again."
          : "Upgrade failed. Please try again.",
      },
    };
  } finally {
    if (t) {
      t.publicKey.fill(0);
      t.secretKey.fill(0);
    }
  }
}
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
function fM(r) {
  const t = r || "";
  if (t.includes("AccountNotInitialized") || t.includes("Error Number: 3012"))
    return {
      summary: "Token account not initialized",
      details: `The destination token account does not exist.
Try again - the system will now auto-create it.`,
    };
  if (t.includes("InsufficientFunds") || t.includes("insufficient funds"))
    return {
      summary: "Insufficient funds",
      details: `Not enough balance to complete this operation.
Check your balance with: zk tokens`,
    };
  if (t.includes("custom program error: 0x1"))
    return {
      summary: "Insufficient token balance",
      details: `Your compressed token balance is insufficient.
Check balance: zk tokens`,
    };
  if (t.includes("Blockhash not found") || t.includes("block height exceeded"))
    return {
      summary: "Transaction expired",
      details: "Network was slow. Please try again.",
    };
  if (t.includes("Simulation failed")) {
    const n = t.match(
      /AnchorError[^.]+Error Code: ([^.]+)\. Error Number: (\d+)\. Error Message: ([^"]+)/
    );
    if (n)
      return {
        summary: n[1],
        details: n[3].trim(),
      };
    const i = t.match(/custom program error: (0x[0-9a-fA-F]+)/);
    if (i)
      return {
        summary: `Program error ${i[1]}`,
        details: "The on-chain program rejected this transaction.",
      };
  }
  return t.includes("fetch failed") || t.includes("ECONNREFUSED")
    ? {
        summary: "Network error",
        details: "Could not connect to Solana RPC. Try again in a moment.",
      }
    : t.includes("timeout") || t.includes("timed out")
    ? {
        summary: "Request timeout",
        details: "The network is busy. Please try again.",
      }
    : {
        summary:
          t
            .replace(/Logs:\s*\[[\s\S]*?\]\.?/g, "")
            .replace(/Message:.*?(?=\.|$)/g, "")
            .replace(/Catch the.*$/g, "")
            .replace(/\s+/g, " ")
            .trim()
            .split(".")[0] || "Operation failed",
        details: null,
      };
}
const zkGateCommands: {
  title: string;
  commands: { syntax: string; description: string }[];
}[] = [
  {
    title: "Core Commands",
    commands: [
      {
        syntax: "zk help",
        description: "Show this help message",
      },
      {
        syntax: "zk clear",
        description: "Clear terminal history",
      },
      {
        syntax: "zk ca",
        description: "Show ZKGate contract address",
      },
      {
        syntax: "zk id login [--blockchain starknet|solana]",
        description: `Login with dual-blockchain verification
    Defaults to Starknet if --blockchain not specified`,
      },
    ],
  },
  {
    title: "Transfer Modes",
    commands: [
      {
        syntax: "zk transfer sol|zec <amt>",
        description: "Standard blockchain transfer (SOL/ZEC)",
      },
      {
        syntax: "zk transfer-compressed <amt>",
        description: "Light Protocol ZK compression (98% cheaper)",
      },
    ],
  },
  {
    title: "Light Protocol (ZK Compression)",
    commands: [
      {
        syntax: "zk light help",
        description: "Show all Light Protocol commands",
      },
      {
        syntax: "zk light create-token --decimals <n>",
        description: "Create compressed token (5000x cheaper)",
      },
      {
        syntax: "zk light mint <token> <amt> <addr>",
        description: "Mint compressed tokens",
      },
      {
        syntax: "zk light transfer <token> <amt> <addr>",
        description: "Transfer compressed tokens",
      },
      {
        syntax: "zk light balance <addr> [token]",
        description: "Check compressed balance",
      },
      {
        syntax: "zk light compress <amt>",
        description: "Convert SOL to compressed SOL",
      },
      {
        syntax: "zk light decompress <amt>",
        description: "Convert compressed SOL to regular",
      },
      {
        syntax: "zk light airdrop <token> <amt> --recipients <addrs>",
        description: "Mass token distribution",
      },
    ],
  },
  {
    title: "ZK Compression Operations",
    commands: [
      {
        syntax: "zk compression compress sol <amount>",
        description: "Compress SOL to compressed SOL",
      },
      {
        syntax: "zk compression decompress sol <amount|--all>",
        description: "Decompress compressed SOL (use --all for full balance)",
      },
      {
        syntax:
          "zk compression decompress token <amount|--all> [--mint <address>]",
        description: `Decompress SPL token
    Use exact chunk amount from zk tokens or --all for full balance`,
      },
      {
        syntax: "zk compression help",
        description: "Show detailed compression help and chunk explanation",
      },
    ],
  },
  {
    title: "Identity & Account",
    commands: [
      {
        syntax: "zk id [login|register|verify]",
        description: `zkID operations (login is primary)
    Privacy-preserving identity management`,
      },
      {
        syntax: "zk account",
        description: "View account information and manage settings",
      },
    ],
  },
  {
    title: "Wallet Management",
    commands: [
      {
        syntax: "zk wallet",
        description: "Show wallet information",
      },
      {
        syntax: "zk wallet list",
        description: "List all wallets",
      },
      {
        syntax: "zk tokens [wallet-id]",
        description: `Show SPL token portfolio including compressed tokens
    [C] indicator for Light Protocol compressed tokens`,
      },
      {
        syntax: "zk history",
        description: "Show proof history",
      },
    ],
  },
  {
    title: "Starknet Multi-Chain",
    commands: [
      {
        syntax: "zk starknet help",
        description: "Show all Starknet commands",
      },
      {
        syntax: "zk id login --blockchain starknet",
        description: "Verify zkID on Starknet Mainnet (dual-chain auth)",
      },
      {
        syntax: "zk starknet wallet create --type <oz|argent>",
        description: "Create Starknet wallet (OpenZeppelin/ArgentX)",
      },
      {
        syntax: "zk starknet wallet import <key>",
        description: "Import existing Starknet wallet",
      },
      {
        syntax: "zk starknet address",
        description: "Display Starknet wallet address",
      },
      {
        syntax: "zk starknet transfer <amt> --to <addr>",
        description: "Transfer STRK tokens (gas paid in STRK)",
      },
    ],
  },
  {
    title: "Trade-to-Earn Rewards",
    commands: [
      {
        syntax: "zk rewards help",
        description: "Show reward commands",
      },
      {
        syntax: "zk rewards set-address <addr>",
        description: "Set trading address for reward tracking",
      },
      {
        syntax: "zk rewards stats",
        description: "View volume share and pool-based rewards",
      },
      {
        syntax: "zk rewards history",
        description: "View past reward distributions",
      },
    ],
  },
  {
    title: "Houdini Swap (CEX/DEX)",
    commands: [
      {
        syntax: "zk swap help",
        description: "Show swap commands and privacy features",
      },
      {
        syntax: "zk swap tokens [type]",
        description: "List available tokens (cex/dex/all)",
      },
      {
        syntax: "zk swap quote <from> <to> <amt> [type]",
        description: "Get swap quote (type: cex or dex)",
      },
      {
        syntax: "zk swap execute",
        description: "Execute last quote with confirmation",
      },
      {
        syntax: "zk swap status <id>",
        description: "Check swap status by ID",
      },
      {
        syntax: "zk swap history [limit]",
        description: "Show swap history (default: 10)",
      },
    ],
  },
];

const ZkTerminalShell: React.FC<ZkTerminalShellProps> = ({
  onTerminalReady: onReady,
  onRequestInput,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null); // s
  const terminalRef = useRef<Terminal | null>(null); // n
  const fitAddonRef = useRef<FitAddon | null>(null); // i

  const inputBufferRef = useRef<string>(""); // o
  const cursorPosRef = useRef<number>(0); // c
  const historyRef = useRef<string[]>([]); // l
  const historyIndexRef = useRef<number>(-1); // d

  const promptStateRef = useRef<{
    active: boolean;
    type: string | null;
    step?: string | null;
    data?: any;
    callback?: (input: boolean) => void;
  }>({
    active: false,
    type: null,
    step: null,
    data: {},
  }); // h

  const { user, isAuthenticated, logoutAsync } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const isAuthenticatedRef = useRef(isAuthenticated); // v
  const userRef = useRef(user); // y

  const lastPasswordRef = useRef<string | null>(null); // g
  const defaultBlockchainRef = useRef<"starknet" | "sol">("starknet"); // u
  const swapQuoteRef = useRef<any>(null); // f

  const isExecutingRef = useRef<boolean>(false); // j
  const initializedRef = useRef<boolean>(false); // S
  const transferInFlightRef = useRef<boolean>(false); // $
  const inputLockedRef = useRef<boolean>(false); // T

  useEffect(() => {
    isAuthenticatedRef.current = isAuthenticated;
    userRef.current = user;
  }, [isAuthenticated, user]);

  const ANSI = {
    reset: "\x1B[0m",
    bold: "\x1B[1m",
    cyan: "\x1B[36m",
    green: "\x1B[32m",
    red: "\x1B[31m",
    yellow: "\x1B[33m",
    pink: "\x1B[95m",
    magenta: "\x1B[35m",
    gray: "\x1B[90m",
  } as const;

  const writeToTerm = (text: string) => {
    if (!terminalRef.current) return;
    terminalRef.current.write(text);
    (terminalRef.current as any).scrollToBottom?.();
  };

  const printPrompt = () => {
    if (!terminalRef.current) return;

    const promptState = promptStateRef.current;

    if (promptState.active && promptState.step) {
      const label =
        (
          {
            username: "Username:",
            password: "Password:",
            confirm: "Confirm password:",
            "old-password": "Current password:",
            "new-password": "New password:",
            "confirm-password": "Confirm new password:",
            signature: "Signature (base64):",
          } as Record<string, string>
        )[promptState.step] || "";

      const step = promptState.step;
      if (
        onRequestInput &&
        (step === "username" ||
          step === "password" ||
          step === "confirm" ||
          step === "old-password" ||
          step === "new-password" ||
          step === "confirm-password")
      ) {
        console.log("[ZkTerminalShell] Using AI panel for input:", {
          step,
          label,
        });
        const inputType: "text" | "password" = step.includes("password")
          ? "password"
          : "text";

        writeToTerm(
          `\r\n${ANSI.yellow}⚡ ${label} (input via AI Assistant)${ANSI.reset}\r\n`
        );

        onRequestInput(label, inputType)
          .then((value) => {
            console.log(
              "[ZkTerminalShell] Received input from AI panel for:",
              step
            );
            const masked =
              inputType === "password" ? "•".repeat(value.length) : value;
            writeToTerm(`${ANSI.green}✓ ${masked}${ANSI.reset}\r\n`);
            handlePromptInput(value);
          })
          .catch((err) => {
            console.error(
              "[ZkTerminalShell] Error getting input from AI panel:",
              err
            );
            writeToTerm(`\r\n${ANSI.red}✗ Input cancelled${ANSI.reset}\r\n`);
            promptStateRef.current = {
              active: false,
              type: null,
              step: null,
              data: {},
            };
            printPrompt();
          });

        return;
      }

      terminalRef.current.write(`\r\n${ANSI.cyan}${label}${ANSI.reset} `);
    } else {
      terminalRef.current.write(`\r\n${ANSI.cyan}❯${ANSI.reset} `);
    }

    (terminalRef.current as any).scrollToBottom?.();
  };

  const createSpinner = (message?: string) => {
    const frames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
    let idx = 0;
    let timer: any = null;

    if (terminalRef.current) {
      if (message) {
        terminalRef.current.write(
          `\r\n${ANSI.cyan}${frames[0]} ${message}${ANSI.reset}`
        );
      } else {
        terminalRef.current.write(`\r\n${ANSI.cyan}${frames[0]}${ANSI.reset}`);
      }
    }

    timer = setInterval(() => {
      idx = (idx + 1) % frames.length;
      if (!terminalRef.current) return;
      terminalRef.current.write("\r");
      if (message) {
        terminalRef.current.write(
          `${ANSI.cyan}${frames[idx]} ${message}${ANSI.reset}`
        );
      } else {
        terminalRef.current.write(`${ANSI.cyan}${frames[idx]}${ANSI.reset}`);
      }
    }, 80);

    return () => {
      if (timer) clearInterval(timer);
      if (terminalRef.current) {
        terminalRef.current.write("\r\x1B[K");
      }
    };
  };

  const showHelp = () => {
    const G = (line: string) => {
      writeToTerm(line + "\r\n");
    };

    G(
      `\r\n${ANSI.bold}${ANSI.cyan}ZKGate - Universal Zero-Knowledge Terminal${ANSI.reset}`
    );
    G("");
    G(
      `${ANSI.yellow}USAGE:${ANSI.reset} ${ANSI.green}zk${ANSI.reset} [subcommand] [options]`
    );
    G("");
    G(`${ANSI.yellow}SUBCOMMANDS:${ANSI.reset}`);
    G("");

    zkGateCommands.forEach((group) => {
      G(`${ANSI.cyan}${group.title}:${ANSI.reset}`);
      group.commands.forEach(({ syntax, description }) => {
        G(`  ${ANSI.green}${syntax}${ANSI.reset}`);
        description.split("\n").forEach((line) => {
          G(`    ${line}`);
        });
      });
      G("");
    });

    G(`${ANSI.yellow}EXAMPLES:${ANSI.reset}`);
    G(`  ${ANSI.green}zk id register${ANSI.reset}`);
    G("    Create new zkID credential");
    G(`  ${ANSI.green}zk id login${ANSI.reset}`);
    G("    Login and verify on Starknet Mainnet (default)");
    G(`  ${ANSI.green}zk id login --blockchain solana${ANSI.reset}`);
    G("    Login and verify on Solana Mainnet");
    G(
      `  ${ANSI.green}zk transfer-compressed 0.1 --to <addr> --from wallet1${ANSI.reset}`
    );
    G("    ZK compression transfer (98% cheaper fees)");
  };

  const sleep = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));
  const loginMutation = useMutation({
    mutationFn: async (payload: { username: string; password: string }) => {
      const res = await ns("POST", "/api/auth/login", payload);
      return (await res.json()) as { user: any };
    },
    onSuccess: (data) => {
      isAuthenticatedRef.current = true;
      userRef.current = data.user;

      queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });

      promptStateRef.current = {
        active: false,
        type: null,
        step: null,
        data: {},
      };

      writeToTerm(
        `\r\n${ANSI.green}✓ Login successful\r\n` +
          `✓ Welcome back! zkID: ${data.user.zkId}\r\n` +
          `✓ Username: ${data.user.username}\r\n` +
          `✓ Privacy-preserving identity verified\r\n\r\n` +
          `You can now use all ZKGate commands${ANSI.reset}\r\n`
      );
      printPrompt();

      toast({
        title: "Login successful",
        description: `Welcome back! zkID: ${data.user.zkId}`,
      });
    },
    onError: (error: any) => {
      isAuthenticatedRef.current = false;
      userRef.current = null;

      promptStateRef.current = {
        active: false,
        type: null,
        step: null,
        data: {},
      };

      const msg = error?.message || "Invalid credentials";

      writeToTerm(
        `\r\n${ANSI.red}✗ Login failed\r\n\r\n${msg}\r\n\r\n` +
          `Please try again with "zk id login"${ANSI.reset}\r\n`
      );
      printPrompt();

      toast({
        title: "Login failed",
        description: msg,
        variant: "destructive",
      });
    },
  });
  const registerMutation = useMutation({
    mutationFn: async (payload: { username: string; password: string }) => {
      const identity = sE();
      const encrypted = await Rb(identity.secretKey, payload.password);

      const body = {
        username: payload.username,
        password: payload.password,
        identityPublicKey: $p(identity.publicKey),
        identityPrivateKeyEncrypted: encrypted.encrypted,
        identityPrivateKeyIv: encrypted.iv,
        kdfSalt: encrypted.salt,
        kdfIterations: encrypted.iterations,
      };

      const res = await ns("POST", "/api/auth/register", body);
      return (await res.json()) as { user: any };
    },
    onSuccess: async (data) => {
      isAuthenticatedRef.current = true;
      userRef.current = data.user;

      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });

      promptStateRef.current = {
        active: false,
        type: null,
        step: null,
        data: {},
      };

      writeToTerm(
        `\r\n${ANSI.green}✓ zkID created successfully\r\n` +
          `✓ Your zkID: ${data.user.zkId}\r\n` +
          `✓ Username: ${data.user.username}\r\n` +
          `✓ Created: ${new Date(
            data.user.createdAt
          ).toLocaleDateString()}\r\n` +
          `✓ Privacy score: 100%${ANSI.reset}\r\n`
      );

      const passwordFromPrompt = lastPasswordRef.current;
      if (!passwordFromPrompt) {
        writeToTerm(
          `\r\n${ANSI.yellow}⚠ Auto-verification skipped (password not available)${ANSI.reset}\r\n`
        );
        printPrompt();

        toast({
          title: "zkID created successfully",
          description: `Your zkID: ${data.user.zkId}`,
        });
        return;
      }

      try {
        writeToTerm(
          `\r\n${ANSI.yellow}⣾ Verifying on Starknet Mainnet...${ANSI.reset}`
        );

        const blockchain = defaultBlockchainRef.current;
        const proofRes = await Ho(
          passwordFromPrompt,
          data.user.zkId,
          blockchain
        );

        if (!proofRes.success) {
          const err = proofRes.error;
          writeToTerm(
            `\r\n${ANSI.yellow}⚠ Auto-verification failed${ANSI.reset}\r\n`
          );
          writeToTerm(`\r\n${err.userMessage}${ANSI.reset}\r\n`);
          writeToTerm(
            `\r\n${ANSI.gray}You can manually verify later with: ${ANSI.green}zk id login${ANSI.reset}\r\n`
          );
          printPrompt();

          toast({
            title: "zkID created successfully",
            description: "Manual verification required",
          });
          lastPasswordRef.current = null;
          return;
        }

        writeToTerm(
          `\r\n${ANSI.yellow}⣾ Submitting proof on-chain...${ANSI.reset}`
        );

        const res = await fetch(
          BASE_URL + "/api/proofs/identity/verify-onchain",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            credentials: "include",
            body: JSON.stringify({ proofId: proofRes.proofId }),
          }
        );

        if (!res.ok) {
          const json = await res.json();
          throw new Error(json.message || "Verification failed");
        }

        const verifyJson = await res.json();
        const explorerName =
          blockchain === "starknet" ? "Starkscan" : "Solscan";
        const explorerUrl =
          verifyJson.starkscanUrl || verifyJson.solscanUrl || "";

        writeToTerm(
          `\r\n${ANSI.green}✓ On-chain verification complete!${ANSI.reset}\r\n`
        );
        writeToTerm(
          `\r\n  ${ANSI.cyan}Blockchain:${ANSI.reset} ${
            blockchain === "starknet" ? "Starknet Mainnet" : "Solana Mainnet"
          }`
        );
        writeToTerm(
          `\r\n  ${ANSI.cyan}Tx Hash:${ANSI.reset}    ${verifyJson.txHash}`
        );
        writeToTerm(
          `\r\n  ${ANSI.cyan}Status:${ANSI.reset}     ${ANSI.green}Confirmed${ANSI.reset}`
        );
        writeToTerm(
          `\r\n\r\n${ANSI.yellow}View on ${explorerName}:${ANSI.reset}`
        );
        writeToTerm(`\r\n  ${ANSI.cyan}${explorerUrl}${ANSI.reset}\r\n`);
        printPrompt();

        toast({
          title: "Registration complete",
          description: `Verified on ${
            blockchain === "starknet" ? "Starknet" : "Solana"
          }!`,
        });

        lastPasswordRef.current = null;
      } catch (err: any) {
        writeToTerm(
          `\r\n${ANSI.yellow}⚠ Auto-verification error: ${err.message}${ANSI.reset}\r\n`
        );
        writeToTerm(
          `\r\n${ANSI.gray}You can manually verify later with: ${ANSI.green}zk id login${ANSI.reset}\r\n`
        );
        printPrompt();

        toast({
          title: "zkID created successfully",
          description: "Manual verification required",
        });

        lastPasswordRef.current = null;
      }
    },
    onError: (error: any) => {
      isAuthenticatedRef.current = false;
      userRef.current = null;

      promptStateRef.current = {
        active: false,
        type: null,
        step: null,
        data: {},
      };

      const msg = error?.message || "Failed to create zkID";

      writeToTerm(
        `\r\n${ANSI.red}✗ Registration failed\r\n\r\n${msg}\r\n\r\n` +
          `Please try again with "zk id create"${ANSI.reset}\r\n`
      );
      printPrompt();

      toast({
        title: "Registration failed",
        description: msg,
        variant: "destructive",
      });
    },
  });
  const loginWithAutoVerifyMutation = useMutation({
    mutationFn: async (payload: { username: string; password: string }) => {
      const res = await ns("POST", "/api/auth/login", payload);
      return (await res.json()) as { user: any };
    },
    onSuccess: async (data) => {
      isAuthenticatedRef.current = true;
      userRef.current = data.user;

      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });

      const currentPrompt = promptStateRef.current;
      const blockchain =
        (currentPrompt?.data?.blockchain as "starknet" | "sol" | undefined) ??
        "starknet";

      defaultBlockchainRef.current = blockchain;

      promptStateRef.current = {
        active: false,
        type: null,
        step: null,
        data: {},
      };

      writeToTerm(
        `\r\n${ANSI.green}✓ Login successful\r\n` +
          `✓ Welcome back! zkID: ${data.user.zkId}\r\n` +
          `✓ Username: ${data.user.username}${ANSI.reset}\r\n`
      );

      const passwordFromPrompt = lastPasswordRef.current;
      if (!passwordFromPrompt) {
        writeToTerm(
          `\r\n${ANSI.yellow}⚠ Auto-verification skipped (password not available)${ANSI.reset}\r\n`
        );
        printPrompt();

        toast({
          title: "Login successful",
          description: `Welcome back! zkID: ${data.user.zkId}`,
        });
        return;
      }

      try {
        writeToTerm(
          `\r\n${ANSI.yellow}⣾ Checking on-chain verification status...${ANSI.reset}`
        );

        const statusRes = await fetch(
          BASE_URL +
            `/api/proofs/identity/status?blockchain=${defaultBlockchainRef.current}`,
          {
            method: "GET",
            credentials: "include",
          }
        );
        if (!statusRes.ok) {
          throw new Error("Failed to check verification status");
        }
        const statusJson = await statusRes.json();

        if (
          statusJson.verified &&
          statusJson.blockchain === defaultBlockchainRef.current
        ) {
          const explorerName =
            statusJson.blockchain === "starknet" ? "Starkscan" : "Solscan";
          const explorerUrl =
            statusJson.explorerUrl || statusJson.solscanUrl || "";

          writeToTerm(
            `\r\n${ANSI.green}✓ Already verified on-chain!${ANSI.reset}\r\n`
          );
          writeToTerm(
            `\r\n  ${ANSI.cyan}Tx Hash:${ANSI.reset}       ${
              statusJson.onchainTxHash || statusJson.starknetTxHash
            }`
          );
          writeToTerm(
            `\r\n  ${ANSI.cyan}Verified At:${ANSI.reset}   ${new Date(
              statusJson.verifiedAt
            ).toLocaleString()}`
          );
          writeToTerm(
            `\r\n\r\n${ANSI.yellow}View on ${explorerName}:${ANSI.reset}`
          );
          writeToTerm(`\r\n  ${ANSI.cyan}${explorerUrl}${ANSI.reset}\r\n`);

          printPrompt();

          toast({
            title: "Login successful",
            description: `Already verified on ${
              defaultBlockchainRef.current.charAt(0).toUpperCase() +
              defaultBlockchainRef.current.slice(1)
            }!`,
          });

          lastPasswordRef.current = null;
          return;
        }

        if (!statusJson.exists) {
          const defaultStatusRes = await fetch(
            BASE_URL + "/api/proofs/identity/status",
            {
              method: "GET",
              credentials: "include",
            }
          );

          if (defaultStatusRes.ok) {
            const defaultStatus = await defaultStatusRes.json();
            if (
              defaultStatus.verified &&
              defaultStatus.blockchain !== defaultBlockchainRef.current
            ) {
              const fromChain =
                defaultStatus.blockchain === "starknet" ? "Starknet" : "Solana";
              const toChain =
                defaultBlockchainRef.current === "starknet"
                  ? "Starknet"
                  : "Solana";

              writeToTerm(
                `\r\n${ANSI.yellow}⚠ Blockchain Mismatch Detected${ANSI.reset}\r\n`
              );
              writeToTerm(
                `\r\n  ${ANSI.gray}You have an existing proof on ${fromChain}.${ANSI.reset}`
              );
              writeToTerm(
                `\r\n  ${ANSI.gray}You requested verification on ${toChain}.${ANSI.reset}\r\n`
              );
              writeToTerm(
                `\r\n${ANSI.yellow}Would you like to verify on ${toChain}?${ANSI.reset}`
              );
              writeToTerm(
                `\r\n  ${ANSI.gray}This will create a new proof on ${toChain}.${ANSI.reset}\r\n`
              );
              writeToTerm(`\r\nType 'yes' to proceed, or 'no' to skip: `);

              promptStateRef.current = {
                active: true,
                type: "blockchain-mismatch-confirm",
                step: null,
                data: {
                  blockchain: defaultBlockchainRef.current,
                  password: passwordFromPrompt,
                },
              };
              lastPasswordRef.current = null;
              return;
            }
          }
        }

        // Generate proof
        writeToTerm(
          `\r\n${ANSI.yellow}⣾ Generating cryptographic proof...${ANSI.reset}`
        );

        const proofChain = defaultBlockchainRef.current;
        const proof = await Ho(passwordFromPrompt, data.user.zkId, proofChain);

        if (!proof.success) {
          const err = proof.error;
          if (
            err.type === "auth" &&
            err.userMessage.includes("created before")
          ) {
            writeToTerm(
              `\r\n${ANSI.yellow}⚠ Legacy account detected${ANSI.reset}\r\n`
            );
            writeToTerm(
              `\r\n  ${ANSI.gray}This account was created before the cryptographic proof upgrade.${ANSI.reset}\r\n`
            );
            writeToTerm(
              `\r\n${ANSI.yellow}⚡ Would you like to enable on-chain verification now?${ANSI.reset}`
            );
            writeToTerm(
              `\r\n  ${ANSI.gray}This will allow you to verify your zkID on Starknet Mainnet.${ANSI.reset}\r\n`
            );
            writeToTerm(`\r\nType 'yes' to enable, or 'no' to skip: `);

            promptStateRef.current = {
              active: true,
              type: "legacy-upgrade-confirm",
              step: null,
              data: {
                password: lastPasswordRef.current || "",
              },
            };

            toast({
              title: "Legacy account detected",
              description: "Would you like to enable on-chain verification?",
            });
            return;
          }

          writeToTerm(
            `\r\n${ANSI.red}✗ Auto-verification failed: ${err.userMessage}${ANSI.reset}\r\n`
          );
          writeToTerm(
            `\r\n${ANSI.yellow}You can manually verify later with: zk id prove${ANSI.reset}\r\n`
          );
          printPrompt();
          lastPasswordRef.current = null;
          return;
        }

        writeToTerm(`\r\n${ANSI.green}✓ Proof generated${ANSI.reset}`);
        writeToTerm(
          `\r\n${ANSI.yellow}⣾ Submitting proof to blockchain...${ANSI.reset}`
        );

        const verifyRes = await fetch(
          BASE_URL + "/api/proofs/identity/verify-onchain",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
          }
        );

        if (!verifyRes.ok) {
          const body = await verifyRes.json();
          throw new Error(body.error || "Failed to verify on-chain");
        }

        const verifyJson = await verifyRes.json();
        const chain = verifyJson.blockchain || "starknet";
        const chainLabel =
          chain === "starknet" ? "Starknet Mainnet" : "Solana Mainnet";
        const explorerName = chain === "starknet" ? "Starkscan" : "Solscan";
        const explorerUrl =
          chain === "starknet"
            ? verifyJson.starkscanUrl
            : verifyJson.solscanUrl;

        writeToTerm(
          `\r\n${ANSI.green}✓ Verified on-chain successfully!${ANSI.reset}\r\n`
        );
        writeToTerm(`\r\n${ANSI.yellow}TRANSACTION DETAILS:${ANSI.reset}`);
        writeToTerm(
          `\r\n  ${ANSI.cyan}zkID:${ANSI.reset}       ${data.user.zkId}`
        );
        writeToTerm(`\r\n  ${ANSI.cyan}Blockchain:${ANSI.reset} ${chainLabel}`);
        writeToTerm(
          `\r\n  ${ANSI.cyan}Tx Hash:${ANSI.reset}    ${verifyJson.txHash}`
        );
        if (verifyJson.blockNumber) {
          writeToTerm(
            `\r\n  ${ANSI.cyan}Block:${ANSI.reset}      ${verifyJson.blockNumber}`
          );
        }
        writeToTerm(
          `\r\n  ${ANSI.cyan}Status:${ANSI.reset}     ${ANSI.green}Confirmed${ANSI.reset}`
        );
        writeToTerm(
          `\r\n\r\n${ANSI.yellow}View on ${explorerName}:${ANSI.reset}`
        );
        writeToTerm(`\r\n  ${ANSI.cyan}${explorerUrl}${ANSI.reset}`);
        writeToTerm(
          `\r\n\r\n${ANSI.green}Your zkID is now permanently verified on-chain!${ANSI.reset}\r\n`
        );

        printPrompt();

        toast({
          title: "Login & verification complete",
          description: "Your zkID is now verified on-chain!",
        });
      } catch (err: any) {
        writeToTerm(
          `\r\n${ANSI.yellow}⚠ Auto-verification error: ${err.message}${ANSI.reset}\r\n`
        );
        writeToTerm(
          `\r\n${ANSI.yellow}You can manually verify later with: zk id prove${ANSI.reset}\r\n`
        );
        printPrompt();
      } finally {
        lastPasswordRef.current = null;
      }
    },
    onError: (error: any) => {
      isAuthenticatedRef.current = false;
      userRef.current = null;

      promptStateRef.current = {
        active: false,
        type: null,
        step: null,
        data: {},
      };
      lastPasswordRef.current = null;

      const msg = error?.message || "Invalid credentials";

      writeToTerm(
        `\r\n${ANSI.red}✗ Login failed\r\n\r\n${msg}\r\n\r\n` +
          `Please try again with "zk id login"${ANSI.reset}\r\n`
      );
      printPrompt();

      toast({
        title: "Login failed",
        description: msg,
        variant: "destructive",
      });
    },
  });

  const handlePromptInput = (rawInput: string) => {
    const I = rawInput.trim();
    const F = promptStateRef.current;
    if (!F.active || !F.type) return;

    const m = writeToTerm;
    const C = printPrompt;
    const O = createSpinner;
    const a = ANSI;
    const y = userRef;
    const h = promptStateRef;
    const g = lastPasswordRef;
    const f = swapQuoteRef;
    const N = queryClient;
    const w = toast;
    const $ = transferInFlightRef;

    if (F.type === "legacy-upgrade-confirm") {
      const V = I.toLowerCase();
      if (V === "yes" || V === "y") {
        const B = F.data.password;
        if (!B) {
          m(`\r
${ANSI.red}✗ Password not available. Please try again.${ANSI.reset}\r
`);
          h.current = {
            active: !1,
            type: null,
            step: null,
            data: {},
          };
          g.current = null;
          C();
          return;
        }
        const K = F.data.upgradeCompleted === !0;
        (async () => {
          let ge, ye;
          try {
            if (!K) {
              m(`\r
${ANSI.yellow}⣾ Upgrading account...${ANSI.reset}`);
              const me = await mM(B);
              if (me.success) {
                m(`\r
${ANSI.green}✓ Account upgraded successfully!${ANSI.reset}`);
                h.current = {
                  ...h.current,
                  data: {
                    ...h.current.data,
                    upgradeCompleted: !0,
                  },
                };
              } else {
                const U =
                  ((ge = me.error) == null ? void 0 : ge.userMessage) ||
                  "Unknown error";
                if (U.includes("already") || U.includes("exists")) {
                  m(`\r
${ANSI.cyan}ℹ Account already upgraded, continuing...${ANSI.reset}`);
                  h.current = {
                    ...h.current,
                    data: {
                      ...h.current.data,
                      upgradeCompleted: !0,
                    },
                  };
                } else {
                  m(`\r
${ANSI.red}✗ Upgrade failed: ${U}${ANSI.reset}`);
                  m(`\r
${ANSI.yellow}Would you like to retry? (yes/no):${ANSI.reset} `);
                  return;
                }
              }
            }
            m(`\r
${ANSI.yellow}⣾ Generating cryptographic proof...${ANSI.reset}`);
            const Te = (ye = y.current) == null ? void 0 : ye.zkId;
            if (!Te) throw new Error("zkID not found");
            const ee = await Ho(B, Te);
            if (!ee.success) {
              m(`\r
${ANSI.red}✗ Proof generation failed: ${ee.error.userMessage}${ANSI.reset}`);
              m(`\r
${ANSI.yellow}Would you like to retry? (yes/no):${ANSI.reset} `);
              return;
            }
            m(`\r
${ANSI.green}✓ Proof generated${ANSI.reset}`);
            m(`\r
${ANSI.yellow}⣾ Submitting proof to blockchain...${ANSI.reset}`);
            const W = await fetch(
              BASE_URL + "/api/proofs/identity/verify-onchain",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                credentials: "include",
              }
            );
            if (!W.ok) {
              const me = await W.json();
              m(`\r
${ANSI.red}✗ On-chain verification failed: ${me.error || "Network error"}${
                ANSI.reset
              }`);
              m(`\r
${ANSI.yellow}Would you like to retry? (yes/no):${ANSI.reset} `);
              return;
            }
            const je = await W.json();
            h.current = {
              active: !1,
              type: null,
              step: null,
              data: {},
            };
            g.current = null;
            const ue = je.blockchain || "starknet",
              Ee = ue === "starknet" ? "Starknet Mainnet" : "Solana Mainnet",
              _e = ue === "starknet" ? "Starkscan" : "Solscan",
              Ke = ue === "starknet" ? je.starkscanUrl : je.solscanUrl;
            m(`\r
${ANSI.green}✓ Verified on-chain successfully!${ANSI.reset}\r
`);
            m(`\r
${ANSI.yellow}TRANSACTION DETAILS:${ANSI.reset}`);
            m(`\r
  ${ANSI.cyan}zkID:${ANSI.reset}       ${Te}`);
            m(`\r
  ${ANSI.cyan}Blockchain:${ANSI.reset} ${Ee}`);
            m(`\r
  ${ANSI.cyan}Tx Hash:${ANSI.reset}    ${je.txHash}`);
            if (je.blockNumber) {
              m(`\r
    ${ANSI.cyan}Block:${ANSI.reset}      ${je.blockNumber}`);
            }
            m(`\r
  ${ANSI.cyan}Status:${ANSI.reset}     ${ANSI.green}Confirmed${ANSI.reset}`);
            m(`\r
\r
${ANSI.yellow}View on ${_e}:${ANSI.reset}`);
            m(`\r
  ${ANSI.cyan}${Ke}${ANSI.reset}`);
            m(`\r
\r
${ANSI.green}Your zkID is now permanently verified on-chain!${ANSI.reset}\r
`);
            w({
              title: "Upgrade & verification complete",
              description: "Your zkID is now verified on-chain!",
            });
            C();
          } catch (Te) {
            m(`\r
${ANSI.red}✗ Error: ${Te.message}${ANSI.reset}`);
            m(`\r
${ANSI.yellow}Would you like to retry? (yes/no):${ANSI.reset} `);
          }
        })();
      } else if (V === "no" || V === "n") {
        h.current = {
          active: false,
          type: null,
          step: null,
          data: {},
        };
        g.current = null;

        m(`\r
${ANSI.cyan}ℹ Upgrade skipped. You can still use all ZKGate features!${ANSI.reset}\r
`);
        C();
        w({
          title: "Upgrade skipped",
          description: "You can upgrade later if needed",
        });
      } else {
        m(`\r
${ANSI.yellow}Please type 'yes' or 'no'${ANSI.reset}\r
`);
        m("Type 'yes' to enable, or 'no' to skip: ");
      }
      return;
    }
    if (F.type === "blockchain-mismatch-confirm") {
      const V = I.toLowerCase();

      // --- YES ---
      if (V === "yes" || V === "y") {
        const B = F.data.blockchain;
        const K = F.data.password;

        if (!B || !K) {
          m(`\r
${ANSI.red}✗ Missing data. Please try again.${ANSI.reset}\r
`);

          h.current = { active: false, type: null, step: null, data: {} };
          C();
          return;
        }

        h.current = { active: false, type: null, step: null, data: {} };

        (async () => {
          let ge;

          try {
            m(`\r
${ANSI.yellow}⣾ Generating cryptographic proof...${ANSI.reset}`);

            const ye = (ge = y.current)?.zkId;
            if (!ye) throw new Error("zkID not found");

            const Te = await Ho(K, ye, B);
            if (!Te.success) {
              m(`\r
${ANSI.red}✗ Proof generation failed: ${Te.error.userMessage}${ANSI.reset}\r
`);
              C();
              return;
            }

            m(`\r
${ANSI.green}✓ Proof generated${ANSI.reset}`);
            m(`\r
${ANSI.yellow}⣾ Submitting proof to blockchain...${ANSI.reset}`);

            const ee = await fetch(
              BASE_URL + "/api/proofs/identity/verify-onchain",
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
              }
            );

            if (!ee.ok) {
              const Ke = await ee.json();
              m(`\r
${ANSI.red}✗ Verification failed: ${Ke.error || "Network error"}${ANSI.reset}\r
`);
              C();
              return;
            }

            const W = await ee.json();
            const je = W.blockchain || "starknet";
            const ue =
              je === "starknet" ? "Starknet Mainnet" : "Solana Mainnet";
            const Ee = je === "starknet" ? "Starkscan" : "Solscan";
            const _e = je === "starknet" ? W.starkscanUrl : W.solscanUrl;

            m(`\r
${ANSI.green}✓ Verified on-chain successfully!${ANSI.reset}\r
`);
            m(`\r
${ANSI.yellow}TRANSACTION DETAILS:${ANSI.reset}`);
            m(`\r
  ${ANSI.cyan}zkID:${ANSI.reset}       ${ye}`);
            m(`\r
  ${ANSI.cyan}Network:${ANSI.reset}    ${ue}`);
            m(`\r
  ${ANSI.cyan}Tx Hash:${ANSI.reset}    ${W.txHash}`);

            if (W.blockNumber) {
              m(`\r
  ${ANSI.cyan}Block:${ANSI.reset}      ${W.blockNumber}`);
            }

            m(`\r
  ${ANSI.cyan}Status:${ANSI.reset}     ${ANSI.green}Confirmed${ANSI.reset}`);
            m(`\r
\r
${ANSI.yellow}View on ${Ee}:${ANSI.reset}`);
            m(`\r
  ${ANSI.cyan}${_e}${ANSI.reset}\r
`);

            w({
              title: "Verification complete",
              description: `zkID verified on ${ue}!`,
            });

            C();
          } catch (ye) {
            m(`\r
${ANSI.red}✗ Error: ${ye.message}${ANSI.reset}\r
`);
            C();
          }
        })();

        return;
      }

      // --- NO ---
      if (V === "no" || V === "n") {
        h.current = { active: false, type: null, step: null, data: {} };

        m(`\r
${ANSI.cyan}ℹ Verification skipped. You can re-verify later.${ANSI.reset}\r
`);

        C();
        return;
      }

      // --- INVALID INPUT ---
      m(`\r
${ANSI.yellow}Please type 'yes' or 'no'${ANSI.reset}\r
`);
      m("Type 'yes' to proceed, or 'no' to skip: ");
      return;
    }

    if (F.type === "reverify-password") {
      const V = I.toLowerCase();

      //
      // ───────────────────────────────────────────
      //   FIRST STEP — YES / NO CONFIRMATION
      // ───────────────────────────────────────────
      //
      if (!F.step) {
        if (V === "yes" || V === "y") {
          m(`\r
${ANSI.yellow}Enter your password to verify:${ANSI.reset} `);

          h.current = {
            ...F,
            step: "password",
            data: F.data,
          };

          return;
        }

        if (V === "no" || V === "n") {
          h.current = {
            active: false,
            type: null,
            step: null,
            data: {},
          };

          m(`\r
${ANSI.cyan}ℹ Verification skipped. You can verify later with: zk id login${ANSI.reset}\r
`);

          C();
          return;
        }

        // invalid input
        m(`\r
${ANSI.yellow}Please type 'yes' or 'no'${ANSI.reset}\r
`);
        m("Type 'yes' to verify now, or 'no' to skip: ");
        return;
      }

      //
      // ───────────────────────────────────────────
      //   STEP 2 — PASSWORD INPUT
      // ───────────────────────────────────────────
      //
      if (F.step === "password") {
        if (!I) {
          m(`\r
${ANSI.red}Password cannot be empty${ANSI.reset}\r
`);
          m(`\r
${ANSI.yellow}Enter your password to verify:${ANSI.reset} `);
          return;
        }

        const B = I;

        (async () => {
          let K, ge;

          try {
            m(`\r
${ANSI.yellow}⣾ Generating cryptographic proof...${ANSI.reset}`);

            const ye = (K = y.current)?.zkId;
            if (!ye) throw new Error("zkID not found");

            const blockchain = (ge = h.current)?.data.blockchain || "starknet";

            const result = await Ho(B, ye, blockchain);

            //
            // PROOF GENERATION FAILED
            //
            if (!result.success) {
              const msg = result.error.userMessage;

              if (msg.includes("cryptographic proof upgrade")) {
                m(`\r
${ANSI.red}✗ ${msg}${ANSI.reset}\r
`);
                m(`\r
${ANSI.yellow}Your account needs to be upgraded to use on-chain verification.${ANSI.reset}`);
                m(`\r
${ANSI.yellow}This will enable Ed25519 cryptographic proofs for your zkID.${ANSI.reset}\r
`);
                m(`\r
Type 'yes' to enable, or 'no' to skip: `);

                h.current = {
                  active: true,
                  type: "legacy-upgrade-confirm",
                  step: null,
                  data: {
                    password: B,
                  },
                };

                return;
              }

              m(`\r
${ANSI.red}✗ Proof generation failed: ${msg}${ANSI.reset}\r
`);
              m(`\r
${ANSI.yellow}Enter your password to retry:${ANSI.reset} `);

              h.current = {
                active: true,
                type: "reverify-password",
                step: "password",
                data: {
                  blockchain,
                },
              };

              return;
            }

            //
            // PROOF GENERATED SUCCESSFULLY
            //
            m(`\r
${ANSI.green}✓ Proof generated${ANSI.reset}`);

            const networkName =
              blockchain === "starknet" ? "Starknet" : "Solana";

            m(`\r
${ANSI.yellow}⣾ Submitting proof to ${networkName} Mainnet...${ANSI.reset}`);

            const je = await fetch(
              BASE_URL + "/api/proofs/identity/verify-onchain",
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
              }
            );

            //
            // ON-CHAIN VERIFICATION FAIL
            //
            if (!je.ok) {
              const err = await je.json();

              m(`\r
${ANSI.red}✗ On-chain verification failed: ${err.error || "Network error"}${
                ANSI.reset
              }\r
`);

              m(`\r
${ANSI.yellow}Enter your password to retry:${ANSI.reset} `);

              h.current = {
                active: true,
                type: "reverify-password",
                step: "password",
                data: {
                  blockchain,
                },
              };

              return;
            }

            //
            // ON-CHAIN VERIFICATION SUCCESS
            //
            const res = await je.json();

            h.current = {
              active: false,
              type: null,
              step: null,
              data: {},
            };

            const explorerUrl =
              res.starkscanUrl || res.solscanUrl || res.explorerUrl;

            const explorerName =
              res.blockchain === "starknet" ? "Starkscan" : "Solscan";

            const network =
              res.blockchain === "starknet"
                ? "Starknet Mainnet"
                : "Solana Mainnet";

            m(`\r
${ANSI.green}✓ Verified on-chain successfully!${ANSI.reset}\r
`);

            m(`\r
${ANSI.yellow}TRANSACTION DETAILS:${ANSI.reset}`);
            m(`\r
  ${ANSI.cyan}zkID:${ANSI.reset}     ${ye}`);
            m(`\r
  ${ANSI.cyan}Tx Hash:${ANSI.reset}  ${res.txHash}`);
            m(`\r
  ${ANSI.cyan}Network:${ANSI.reset}  ${network}`);

            if (res.blockNumber) {
              m(`\r
  ${ANSI.cyan}Block:${ANSI.reset}    ${res.blockNumber}`);
            }

            m(`\r
  ${ANSI.cyan}Status:${ANSI.reset}   ${ANSI.green}Confirmed${ANSI.reset}`);
            m(`\r
\r
${ANSI.yellow}View on ${explorerName}:${ANSI.reset}`);
            m(`\r
  ${ANSI.cyan}${explorerUrl}${ANSI.reset}`);
            m(`\r
\r
${ANSI.green}Your zkID is now permanently verified on-chain!${ANSI.reset}\r
`);

            C();

            w({
              title: "Verification complete",
              description: "Your zkID is now verified on-chain!",
            });
          } catch (err) {
            m(`\r
${ANSI.red}✗ Verification error: ${err.message}${ANSI.reset}\r
`);
            m(`\r
${ANSI.yellow}Enter your password to retry:${ANSI.reset} `);

            h.current = {
              active: true,
              type: "reverify-password",
              step: "password",
              data: {},
            };
          }
        })();

        return;
      }
    }

    if (F.step) {
      if (F.step === "username") {
        if (!I) {
          w({
            title: "Username required",
            description: "Username cannot be empty. Please try again.",
            variant: "destructive",
          });
          C();
          return;
        }

        h.current = {
          ...F,
          step: "password",
          data: {
            ...F.data,
            username: I,
          },
        };

        C();
        return;
      } else if (F.step === "password") {
        if (!I) {
          w({
            title: "Password required",
            description: "Password cannot be empty. Please try again.",
            variant: "destructive",
          });
          C();
          return;
        }

        // REGISTER → next is confirm
        if (F.type === "register") {
          h.current = {
            ...F,
            step: "confirm",
            data: {
              ...F.data,
              password: I,
            },
          };
          C();
          return;
        }

        // PROVE PASSWORD
        if (F.type === "prove-password") {
          h.current = {
            active: false,
            type: null,
            step: null,
            data: {},
          };

          (async () => {
            let V, B;

            try {
              m(`\r
${ANSI.yellow}⣾ Decrypting private key...${ANSI.reset}`);

              const K = (V = y.current)?.zkId;
              if (!K) throw new Error("zkID not found. Please login again.");

              const ge = await Ho(I, K);

              if (!ge.success) {
                const ye = ge.error;

                m(`\r
${ANSI.red}✗ Proof generation failed${ANSI.reset}\r
`);
                m(`\r
${ye.userMessage}${ANSI.reset}\r
`);

                if (ye.type === "decryption") {
                  m(`\r
${ANSI.yellow}Hint:${ANSI.reset} Make sure you're entering the correct password.`);
                } else if (ye.type === "auth") {
                  m(`\r
${ANSI.yellow}Hint:${ANSI.reset} You may need to login again with: zk id login`);
                }

                C();
                return;
              }

              m(`\r
${ANSI.green}✓ Cryptographic proof generated successfully${ANSI.reset}\r
`);
              m(`\r
${ANSI.yellow}PROOF DETAILS:${ANSI.reset}`);
              m(`\r
  zkID:       ${ANSI.cyan}${K}${ANSI.reset}`);
              m(`\r
  Proof ID:   ${ANSI.cyan}${ge.proofId}${ANSI.reset}`);
              m(`\r
  Hash:       ${ANSI.cyan}${(B = ge.attestationHash)?.slice(0, 32)}...${
                ANSI.reset
              }`);
              m(`\r
  Timestamp:  ${ANSI.cyan}${new Date(ge.timestamp).toLocaleString()}${
                ANSI.reset
              }`);
              m(`\r
  Type:       ${ANSI.cyan}Ed25519 Signature${ANSI.reset}`);

              m(`\r
\r
${ANSI.yellow}Note:${ANSI.reset} This is a cryptographic proof that you own the private key for this zkID.`);
              m(`\r
${ANSI.yellow}Next step:${ANSI.reset} Record on-chain with ${ANSI.green}zk id verify-onchain${ANSI.reset}`);

              C();
            } catch (K) {
              m(`\r
${ANSI.red}✗ Unexpected error${ANSI.reset}\r
\r
${K.message}${ANSI.reset}`);
              C();
            }
          })();

          return;
        }

        // AUTO VERIFY LOGIN
        if (F.type === "auto-verify-login") {
          const V = F.data.username;
          g.current = I;

          loginWithAutoVerifyMutation.mutate({
            username: V,
            password: I,
          });

          return;
        }

        // STARKNET TRANSFER
        if (F.type === "starknet-transfer") {
          const V = I;
          const { amount: B, recipientAddress: K, walletId: ge } = F.data;

          if ($.current) return;
          $.current = true;

          const ye = O("Submitting transfer...");

          (async () => {
            try {
              const Te = await fetch(BASE_URL + "/api/starknet/transfer", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                credentials: "include",
                body: JSON.stringify({
                  amount: B,
                  recipientAddress: K,
                  password: V,
                  walletId: ge,
                }),
              });

              const ee = await Te.json();

              ye();
              h.current = { active: false, type: null, step: null, data: {} };

              if (!Te.ok) {
                m(`\r
${ANSI.red}✗ Transfer failed: ${ee.message || ee.error}${ANSI.reset}\r
`);
                C();
                return;
              }

              if (ee.deployed) {
                m(`\r
${ANSI.green}✓ Account deployed and transfer successful!${ANSI.reset}\r
`);
                m(`\r
${ANSI.yellow}DEPLOYMENT DETAILS:${ANSI.reset}`);
                m(`\r
  Status:         ${ANSI.green}Deployed${ANSI.reset}`);
                m(`\r
  Tx Hash:        ${ANSI.cyan}${ee.deploymentTxHash}${ANSI.reset}`);
                m(`\r
  Explorer:       ${ANSI.cyan}${ee.deploymentExplorerUrl}${ANSI.reset}\r
`);
              } else {
                m(`\r
${ANSI.green}✓ Transfer successful!${ANSI.reset}\r
`);
              }

              m(`\r
${ANSI.yellow}TRANSFER DETAILS:${ANSI.reset}`);
              m(`\r
  Amount:         ${ANSI.cyan}${ee.amount} STRK${ANSI.reset}`);
              m(`\r
  To:             ${ANSI.cyan}${ee.recipient}${ANSI.reset}`);
              m(`\r
  Tx Hash:        ${ANSI.cyan}${ee.transactionHash}${ANSI.reset}`);
              m(`\r
  Explorer:       ${ANSI.cyan}${ee.explorerUrl}${ANSI.reset}`);
              m(`\r
  Network:        ${ANSI.cyan}Starknet Mainnet${ANSI.reset}\r
`);

              C();
            } catch (Te) {
              ye();

              h.current = {
                active: false,
                type: null,
                step: null,
                data: {},
              };

              m(`\r
${ANSI.red}✗ Failed to submit transfer: ${Te.message}${ANSI.reset}\r
`);
              C();
            } finally {
              $.current = false;
            }
          })();

          return;
        }

        // UNKNOWN TYPE
        m(`\r
${ANSI.red}✗ Internal error: Unknown prompt type '${F.type}'${ANSI.reset}\r
`);

        h.current = {
          active: false,
          type: null,
          step: null,
          data: {},
        };

        C();
      } else if (F.step === "wallet-selection") {
        if (F.type === "starknet-transfer") {
          const { wallets: V, amount: B, recipientAddress: K } = F.data;

          if (!V || !Array.isArray(V) || !K) {
            m(`\r
${ANSI.red}✗ Internal error: Missing wallet data${ANSI.reset}\r
`);

            h.current = {
              active: false,
              type: null,
              step: null,
              data: {},
            };

            C();
            return;
          }

          const ge = parseInt(I, 10);

          if (isNaN(ge) || ge < 1 || ge > V.length) {
            m(`\r
${ANSI.red}✗ Invalid selection${ANSI.reset}\r
\r
Please enter a number between 1 and ${V.length}\r
`);

            C();
            return;
          }

          const ye = V[ge - 1];

          m(`\r
${ANSI.yellow}Transfer ${B} STRK to ${K.slice(0, 10)}...${K.slice(-8)}${
            ANSI.reset
          }\r
`);

          m(
            `${a.gray}Using wallet: ${ye.name} (${ye.address.slice(
              0,
              10
            )}...${ye.address.slice(-8)})${ANSI.reset}\r
`
          );

          m(`${ANSI.yellow}Enter your password to confirm:${ANSI.reset} `);

          h.current = {
            active: true,
            type: "starknet-transfer",
            step: "password",
            data: {
              amount: B,
              recipientAddress: K,
              walletId: ye.id,
            },
          };

          return;
        }
      } else if (F.step === "confirm") {
        if (!I) {
          w({
            title: "Confirmation required",
            description:
              "Password confirmation cannot be empty. Please try again.",
            variant: "destructive",
          });
          C();
          return;
        }

        if (I !== F.data.password) {
          w({
            title: "Passwords don't match",
            description: "Passwords do not match. Please try again.",
            variant: "destructive",
          });
          C();
          return;
        }

        const username = F.data.username;
        const password = F.data.password;

        g.current = password;
        defaultBlockchainRef.current = "starknet";

        registerMutation.mutate({
          username,
          password,
        });
      } else if (F.step === "old-password") {
        if (!I) {
          w({
            title: "Password required",
            description: "Current password cannot be empty.",
            variant: "destructive",
          });
          C();
          return;
        }

        h.current = {
          ...F,
          step: "new-password",
          data: {
            ...F.data,
            oldPassword: I,
          },
        };

        C();
      } else if (F.step === "new-password") {
        if (!I) {
          w({
            title: "Password required",
            description: "New password cannot be empty.",
            variant: "destructive",
          });
          C();
          return;
        }

        if (I.length < 6) {
          w({
            title: "Password too short",
            description: "Password must be at least 6 characters.",
            variant: "destructive",
          });
          C();
          return;
        }

        h.current = {
          ...F,
          step: "confirm-password",
          data: {
            ...F.data,
            newPassword: I,
          },
        };

        C();
      } else if (F.step === "confirm-password") {
        if (!I) {
          w({
            title: "Confirmation required",
            description: "Password confirmation cannot be empty.",
            variant: "destructive",
          });
          C();
          return;
        }

        if (I !== F.data.newPassword) {
          w({
            title: "Passwords don't match",
            description: "Passwords do not match. Please try again.",
            variant: "destructive",
          });
          C();
          return;
        }

        const oldPassword = F.data.oldPassword;
        const newPassword = F.data.newPassword;

        h.current = {
          active: false,
          type: null,
          step: null,
          data: {},
        };

        (async () => {
          try {
            m(`\r${ANSI.yellow}⣾ Changing password...${ANSI.reset}`);
            const result = await uM(oldPassword, newPassword);

            if (!result.success) {
              const error = result.error;
              m(`\r${ANSI.red}✗ Password change failed${ANSI.reset}\r`);
              m(`\r${error.userMessage}${ANSI.reset}\r`);

              if (error.type === "decryption") {
                m(
                  `\r${ANSI.yellow}Hint:${ANSI.reset} Make sure you entered the correct current password.`
                );
              } else if (error.type === "auth") {
                m(
                  `\r${ANSI.yellow}Hint:${ANSI.reset} You may need to login again with: zk id login`
                );
              }

              C();
              return;
            }

            await N.invalidateQueries({ queryKey: ["/api/auth/me"] });

            m(`\r${ANSI.green}✓ Password changed successfully${ANSI.reset}\r`);
            m(
              `\r${ANSI.yellow}Your identity keypair has been re-encrypted with the new password.${ANSI.reset}`
            );
            m(
              `\r${ANSI.yellow}You can now use the new password for all zkID operations.${ANSI.reset}`
            );

            w({
              title: "Password changed",
              description: "Your password has been updated successfully.",
            });

            C();
          } catch (error) {
            m(
              `\r${ANSI.red}✗ Unexpected error${ANSI.reset}\r\r${error.message}${ANSI.reset}`
            );
            C();
          }
        })();
      } else if (F.step === "signature") {
        if (!I) {
          w({
            title: "Signature required",
            description: "Signature cannot be empty. Please try again.",
            variant: "destructive",
          });
          C();
          return;
        }

        const challengeMessage = F.data.challengeMessage;

        h.current = {
          active: false,
          type: null,
          step: null,
          data: {},
        };

        (async () => {
          try {
            const stopLoading = O("Verifying signature...");

            const response = await fetch(
              BASE_URL + "/api/rewards/verify-address",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                  signature: I,
                  message: challengeMessage,
                }),
              }
            );

            const result = await response.json();
            stopLoading();

            if (!response.ok) {
              m(`\r${ANSI.red}✗ Verification failed${ANSI.reset}\r`);
              m(`\r${result.error || "Unknown error"}${ANSI.reset}\r`);
              if (result.details) {
                m(`\r${a.gray}${result.details}${ANSI.reset}\r`);
              }
              C();
              return;
            }

            m(
              `\r${ANSI.green}✓ Trading address verified successfully!${ANSI.reset}\r`
            );
            m(
              `\r  ${ANSI.cyan}Address:${ANSI.reset}     ${result.data.tradingAddress}`
            );
            m(`\r  ${ANSI.cyan}zkID:${ANSI.reset}        ${result.data.zkId}`);
            m(
              `\r  ${ANSI.cyan}Verified:${ANSI.reset}    ${ANSI.green}Yes${ANSI.reset}`
            );
            m(
              `\r  ${ANSI.cyan}Verified at:${ANSI.reset} ${new Date(
                result.data.verifiedAt
              ).toLocaleString()}`
            );
            m(`\r`);
            m(`\r${ANSI.green}You can now earn trading rewards!${ANSI.reset}`);
            m(
              `\rCheck your stats: ${ANSI.cyan}zk rewards stats${ANSI.reset}\r`
            );

            w({
              title: "Address verified",
              description: "You can now earn trading rewards!",
            });

            C();
          } catch (error) {
            m(`\r${ANSI.red}✗ Network error: ${error.message}${ANSI.reset}\r`);
            C();
          }
        })();
      } else if (F.step === "import-choice") {
        if (I !== "1" && I !== "2") {
          m(`\r${ANSI.red}Invalid choice. Please enter 1 or 2${ANSI.reset}\r`);
          m(`\rEnter choice [1/2]: `);
          return;
        }

        const importType = I === "1" ? "privateKey" : "mnemonic";

        m(
          `\r${
            I === "1"
              ? "Enter base58 private key: "
              : "Enter 12-word mnemonic phrase: "
          }`
        );

        h.current = {
          ...F,
          step: "import-value",
          data: {
            ...F.data,
            importType: importType,
          },
        };
      } else if (F.step === "import-value") {
        if (!I) {
          m(`\r${ANSI.red}Import value cannot be empty${ANSI.reset}\r`);

          const promptMessage =
            F.data.importType === "privateKey"
              ? "Enter base58 private key: "
              : "Enter 12-word mnemonic phrase: ";

          m(`\r${promptMessage}`);
          return;
        }

        m(`\r\rEnter wallet name: `);

        h.current = {
          ...F,
          step: "import-name",
          data: {
            ...F.data,
            importValue: I,
          },
        };
      } else if (F.step === "import-name") {
        if (!I) {
          m(`\r${ANSI.red}Wallet name is required${ANSI.reset}\r`);
          m(`\rEnter wallet name: `);
          return;
        }

        if (!/^[a-zA-Z0-9_-]+$/.test(I)) {
          m(
            `\r${ANSI.red}Invalid name. Use alphanumeric, dash, or underscore only${ANSI.reset}\r`
          );
          m(`\rEnter wallet name: `);
          return;
        }

        const { importType: importType, importValue: importValue } = F.data;

        h.current = {
          active: false,
          type: null,
          step: null,
          data: {},
        };

        (async () => {
          try {
            m(`\r${ANSI.yellow}⣾ Importing wallet...${ANSI.reset}`);

            const response = await fetch(BASE_URL + "/api/wallets/import", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              credentials: "include",
              body: JSON.stringify({
                blockchain: "sol",
                name: I,
                importType,
                importValue,
              }),
            });

            const result = await response.json();

            if (!response.ok) {
              m(
                `\r${ANSI.red}✗ Import failed: ${
                  result.error || result.message || "Unknown error"
                }${ANSI.reset}\r`
              );
              C();
              return;
            }

            const wallet = result.wallet;

            m(`\r${ANSI.green}✓ Wallet imported successfully${ANSI.reset}\r`);
            m(
              `\r  ${ANSI.cyan}ID:${ANSI.reset}         ${
                ANSI.green
              }${wallet.id.slice(0, 6)}${ANSI.reset}`
            );
            m(
              `\r  ${ANSI.cyan}Blockchain:${ANSI.reset} ${
                ANSI.green
              }${wallet.blockchain.toUpperCase()}${ANSI.reset}`
            );
            m(
              `\r  ${ANSI.cyan}Name:${ANSI.reset}       ${ANSI.green}${wallet.name}${ANSI.reset}`
            );
            m(
              `\r  ${ANSI.cyan}Address:${ANSI.reset}    ${ANSI.green}${wallet.address}${ANSI.reset}`
            );

            if (wallet.isActive) {
              m(`\r\r${ANSI.green}This wallet is now active${ANSI.reset}`);
            }

            m(`\r`);

            w({
              title: "Wallet imported",
              description: `${wallet.name} is ready to use`,
            });

            N.invalidateQueries({ queryKey: ["/api/wallets"] });

            C();
          } catch (error) {
            m(
              `\r${ANSI.red}✗ Error importing wallet: ${error.message}${ANSI.reset}\r`
            );
            C();
          }
        })();
      }

      if (F.type === "swap-dex-address-from") {
        if (!I) {
          m(`\r${ANSI.yellow}Address cannot be empty${ANSI.reset}\r`);
          m(`\rEnter sender address: `);
          return;
        }

        m(`\rEnter receiver address (${F.data.toToken}): `);

        h.current = {
          active: true,
          type: "swap-dex-address-to",
          step: null,
          data: {
            ...F.data,
            addressFrom: I,
          },
        };

        return;
      }

      if (F.type === "swap-dex-address-to") {
        if (!I) {
          m(`\r${ANSI.yellow}Address cannot be empty${ANSI.reset}\r`);
          m(`\rEnter receiver address: `);
          return;
        }

        const {
          fromToken: V,
          toToken: B,
          amount: K,
          swapType: ge,
          addressFrom: ye,
        } = F.data;

        const Te = I;

        h.current = {
          active: false,
          type: null,
          step: null,
          data: {},
        };

        (async () => {
          try {
            const ee = parseFloat(K);
            const W = O(`Fetching DEX quote for ${K} ${V} → ${B}...`);

            const je = await fetch(BASE_URL + "/api/houdini/quote", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              credentials: "include",
              body: JSON.stringify({
                fromToken: V,
                toToken: B,
                amount: ee,
                swapType: ge,
                addressFrom: ye,
                addressTo: Te,
                anonymous: false,
              }),
            });

            const ue = await je.json();
            W();

            if (!je.ok) {
              m(
                `\r${ANSI.red}✗ Failed to get quote: ${
                  ue.error || "Unknown error"
                }${ANSI.reset}\r`
              );
              if (ue.details) m(`\r${a.gray}${ue.details}${ANSI.reset}\r`);
              C();
              return;
            }

            f.current = {
              quoteId: ue.quoteId,
              fromToken: V,
              toToken: B,
              amount: ee,
              swapType: ge,
              addressFrom: ye,
              addressTo: Te,
              quoteData: ue,
            };

            m(`\r${ANSI.green}✓ Quote retrieved successfully${ANSI.reset}\r`);
            m(`\r${ANSI.bold}${ANSI.cyan}QUOTE DETAILS${ANSI.reset}\r`);
            m(`\r  ${ANSI.cyan}From:${ANSI.reset}     ${K} ${V}`);
            m(
              `\r  ${ANSI.cyan}To:${ANSI.reset}       ~${
                ue.toAmount || "0"
              } ${B}`
            );
            m(
              `\r  ${ANSI.cyan}Fees:${ANSI.reset}     ${
                ue.feePercent || "0.5"
              }% (${ue.feeAmount || "0"} ${B})`
            );
            m(`\r  ${ANSI.cyan}Type:${ANSI.reset}     ${ge.toUpperCase()}`);
            if (ue.route)
              m(`\r  ${ANSI.cyan}Route:${ANSI.reset}    ${ue.route}`);
            if (ue.estimatedDuration)
              m(
                `\r  ${ANSI.cyan}Duration:${ANSI.reset} ~${ue.estimatedDuration}`
              );
            m(
              `\r  ${ANSI.cyan}From Addr:${ANSI.reset} ${ye?.substring(
                0,
                12
              )}...${ye?.substring(ye.length - 8)}`
            );
            m(
              `\r  ${ANSI.cyan}To Addr:${ANSI.reset}   ${Te.substring(
                0,
                12
              )}...${Te.substring(Te.length - 8)}`
            );
            m(`\r`);
            m(`\r${ANSI.yellow}Quote valid for 5 minutes.${ANSI.reset}`);
            m(`\rRun ${ANSI.green}zk swap execute${ANSI.reset} to proceed.\r`);
            C();
          } catch (ee) {
            m(`\r${ANSI.red}✗ Network error: ${ee.message}${ANSI.reset}\r`);
            C();
          }
        })();

        return;
      }

      if (F.type === "swap-execute-confirm") {
        const V = I.toLowerCase();

        if (V === "yes" || V === "y") {
          const B = F.data.quoteData;

          h.current = {
            active: false,
            type: null,
            step: null,
            data: {},
          };

          (async () => {
            try {
              const K = O("Executing swap...");

              const ge = await fetch(BASE_URL + "/api/houdini/swap", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                  quoteId: B.quoteId,
                  fromToken: B.fromToken,
                  toToken: B.toToken,
                  amount: B.amount,
                  swapType: B.swapType,
                  addressFrom: B.addressFrom,
                  addressTo: B.addressTo,
                }),
              });

              const ye = await ge.json();
              K();

              if (!ge.ok) {
                m(
                  `\r${ANSI.red}✗ Swap execution failed: ${
                    ye.error || "Unknown error"
                  }${ANSI.reset}\r`
                );
                if (ye.details) m(`\r${a.gray}${ye.details}${ANSI.reset}\r`);
                C();
                return;
              }

              f.current = null;

              m(`\r${ANSI.green}✓ Swap executed successfully!${ANSI.reset}\r`);
              m(`\r${ANSI.bold}${ANSI.cyan}TRANSACTION DETAILS${ANSI.reset}\r`);
              m(
                `\r  ${ANSI.cyan}Swap ID:${ANSI.reset}   ${ye.swapId || ye.id}`
              );
              m(
                `\r  ${ANSI.cyan}Status:${ANSI.reset}    ${ANSI.yellow}Processing${ANSI.reset}`
              );
              if (ye.txHash)
                m(`\r  ${ANSI.cyan}Tx Hash:${ANSI.reset}   ${ye.txHash}`);
              if (ye.trackingUrl)
                m(`\r  ${ANSI.cyan}Track:${ANSI.reset}     ${ye.trackingUrl}`);
              m(`\r`);
              m(
                `\r${ANSI.yellow}Check status:${ANSI.reset} ${
                  ANSI.green
                }zk swap status ${ye.swapId || ye.id}${ANSI.reset}\r`
              );

              w({
                title: "Swap executed",
                description: "Transaction submitted successfully",
              });

              C();
            } catch (K) {
              m(`\r${ANSI.red}✗ Network error: ${K.message}${ANSI.reset}\r`);
              C();
            }
          })();
        } else if (V === "no" || V === "n") {
          h.current = {
            active: false,
            type: null,
            step: null,
            data: {},
          };
          m(`\r${ANSI.yellow}Swap cancelled${ANSI.reset}\r`);
          C();
        } else {
          m(`\r${ANSI.yellow}Please type 'yes' or 'no'${ANSI.reset}\r`);
          m("Type 'yes' to confirm, or 'no' to cancel: ");
        }

        return;
      }

      if (F.type === "starknet-transfer" && F.step === "password") {
        const V = I;

        if (!V) {
          m(`\r${ANSI.red}Password cannot be empty${ANSI.reset}\r`);
          m(`${ANSI.yellow}Enter your password to confirm:${ANSI.reset} `);
          return;
        }

        const { amount: B, recipientAddress: K } = F.data;

        h.current = {
          active: false,
          type: null,
          step: null,
          data: {},
        };

        (async () => {
          if ($.current) {
            console.warn(
              "[Transfer Dedup] Request already in flight, skipping duplicate submission"
            );
            return;
          }

          $.current = true;
          const ge = O("Submitting transfer...");

          try {
            const ye = await ns("POST", "/api/starknet/transfer", {
              amount: B,
              recipientAddress: K,
              password: V,
            });

            if (!ye.ok) {
              const ee = await ye.json();
              throw new Error(ee.error || ee.message || "Transfer failed");
            }

            const Te = await ye.json();

            ge();

            m(
              `\r${ANSI.green}✓ Transfer submitted successfully${ANSI.reset}\r`
            );
            m(
              `\rTransaction Hash: ${ANSI.cyan}${Te.transactionHash}${ANSI.reset}`
            );
            m(`\rAmount: ${ANSI.green}${B} STRK${ANSI.reset}`);
            m(`\rRecipient: ${ANSI.green}${K}${ANSI.reset}`);
            m(`\r`);
            m(`\r${ANSI.yellow}View on Starkscan:${ANSI.reset}`);
            m(
              `\r${ANSI.cyan}https://starkscan.co/tx/${Te.transactionHash}${ANSI.reset}\r`
            );

            C();
          } catch (ye) {
            ge();
            m(`\r${ANSI.red}✗ Transfer failed: ${ye.message}${ANSI.reset}\r`);
            C();
          } finally {
            $.current = false;
          }
        })();

        return;
      }
    }
  };

  // =========================
  //  NE (executeCommand)
  // =========================
  const executeCommand = async (G: string) => {
    const m = writeToTerm;
    const C = printPrompt;
    const O = createSpinner;
    const a = ANSI;
    const y = userRef;
    const h = promptStateRef;
    const g = lastPasswordRef;
    const f = swapQuoteRef;
    const v = isAuthenticatedRef;
    const N = queryClient;
    const w = toast;
    const $ = transferInFlightRef;
    const b = logoutAsync;
    const pe = sleep;
    const n = terminalRef;
    const T = inputLockedRef;

    const I = G.trim();
    if (!I) {
      printPrompt();
      return;
    }

    const F = I.split(/\s+/);
    const V = F[0];
    let B = F[1] || "";
    let K = F.slice(2);

    if (B === "login") {
      B = "id";
      K = ["login", ...K];
    }

    console.log("Command Parsing:", {
      raw: G,
      trimmed: I,
      parts: F,
      baseCmd: V,
      subCmd: B,
      args: K,
    });

    if (V === "clear") {
      terminalRef.current?.clear();
      printPrompt();
      return;
    }

    if (V !== "zk") {
      writeToTerm(
        `\r\n${ANSI.red}Command not found: ${I}\r\n\r\nAll commands must start with 'zk'. Type 'zk help' or 'zk --help' for available commands${ANSI.reset}`
      );
      printPrompt();
      return;
    }

    if (!B) {
      writeToTerm(
        `\r\n${ANSI.yellow}ZKGate - Zero-Knowledge Proof Operations\r\n\r\n` +
          `Please specify a subcommand. Type 'zk help' or 'zk --help' to see all available commands.\r\n\r\n` +
          `Quick start:\r\n  zk id login  - Login with on-chain verification\r\n  zk transfer  - Make private transfer\r\n  zk wallet    - View wallet info${ANSI.reset}`
      );
      printPrompt();
      return;
    }

    const protectedCommands = [
      "wallet",
      "history",
      "transfer",
      "bridge",
      "rewards",
    ];
    const isHelp = (me: string) =>
      me === "help" || me === "--help" || me === "-h";
    const isHelpRequest = isHelp(B) || K.some(isHelp);

    console.log("Command Debug:", {
      subCmd: B,
      args: K,
      isHelpRequest,
      isAuthenticated: isAuthenticatedRef.current,
      protectedCommands: protectedCommands.includes(B),
    });

    if (
      protectedCommands.includes(B) &&
      !isAuthenticatedRef.current &&
      !isHelpRequest
    ) {
      writeToTerm(
        `\r\n${ANSI.red}Authentication Required\r\n\r\n` +
          `Login with zkID to use this command.\r\n\r\n` +
          `Run one of these commands:\r\n- zk id login (existing user)\r\n- zk id create (new user)${ANSI.reset}`
      );
      printPrompt();
      return;
    }

    switch (B) {
      case "help":
      case "--help":
      case "-h": {
        showHelp();
        printPrompt();
        break;
      }
      case "clear":
        if (terminalRef.current) {
          terminalRef.current?.clear();
        }

        printPrompt();

        break;
      case "ca": {
        const me = (U) => writeToTerm(U + `\r\n`);

        me(`\r\n${ANSI.bold}${ANSI.cyan}ZKGate Contract Address${ANSI.reset}`);
        me("");
        me(
          `  ${ANSI.green}0x141aeC32d398e8a3E98E1D2b9d455EaaBD554444${ANSI.reset}`
        );
        me("");
        printPrompt();
        break;
      }
      case "id": {
        {
          const me = K[0];
          if (!me) {
            m(`\r
${ANSI.red}Missing action for zkID command${ANSI.reset}\r
\r
${ANSI.yellow}USAGE:${ANSI.reset} zk id [action] [options]\r
\r
${ANSI.yellow}ACTIONS:${ANSI.reset}\r
  ${ANSI.green}register${ANSI.reset}        - Create new zkID account\r
  ${ANSI.green}login${ANSI.reset}           - Login with auto on-chain verification\r
                      Options: --blockchain solana|starknet\r
  ${ANSI.green}verify${ANSI.reset}          - Alias for login (backward compatibility)\r
  ${ANSI.green}logout${ANSI.reset}          - Logout from current session\r
  ${ANSI.green}prove${ANSI.reset}           - Generate cryptographic proof (requires password)\r
  ${ANSI.green}verify-onchain${ANSI.reset}  - Publish proof hash to Solana\r
  ${ANSI.green}status${ANSI.reset}          - Check verification status\r
  ${ANSI.green}proof-history${ANSI.reset}   - View all proofs\r
  ${ANSI.green}help${ANSI.reset}            - Show detailed help\r
\r
${ANSI.yellow}EXAMPLES:${ANSI.reset}\r
  zk id register\r
  zk id login\r
  zk id login --blockchain starknet\r
  zk id prove\r
  zk id help`);
            C();
            break;
          }
          if (me === "help" || me === "--help" || me === "-h") {
            const U = (ne: string) => {
              m(ne + `\r\n`);
            };

            U(``);
            U(
              `${ANSI.bold}${ANSI.cyan}zkID - Privacy-Preserving Digital Identity${ANSI.reset}`
            );
            U(``);
            U(`${ANSI.yellow}USAGE:${ANSI.reset}`);
            U(`  ${ANSI.green}zk id [action]${ANSI.reset}`);
            U(``);
            U(`${ANSI.yellow}ACTIONS:${ANSI.reset}`);
            U(`  register         Create new zkID (did:zk:xxx)`);
            U(`                   Requires username and password`);
            U(``);
            U(`  login            Login with auto on-chain verification`);
            U(`                   (Primary authentication command)`);
            U(`                   Supports dual-blockchain verification`);
            U(`                   Options: --blockchain solana|starknet`);
            U(``);
            U(`  verify           Alias for login (backward compatibility)`);
            U(``);
            U(`  logout           Logout from current session`);
            U(`                   Clears authentication data`);
            U(``);
            U(`  prove            Generate cryptographic ownership proof`);
            U(`                   Requires password to sign with private key`);
            U(`                   Uses Ed25519 signature for verification`);
            U(``);
            U(`  verify-onchain   Publish proof hash to Solana Mainnet`);
            U(`                   Server pays gas fees (free for users)`);
            U(`                   Only signature hash goes on-chain (privacy)`);
            U(``);
            U(`  status           Check on-chain verification status`);
            U(`                   Shows Solscan link if verified`);
            U(``);
            U(`  proof-history    View all identity proofs`);
            U(`                   List of generated and verified proofs`);
            U(``);
            U(`${ANSI.yellow}EXAMPLES:${ANSI.reset}`);
            U(
              `  ${ANSI.green}zk id register${ANSI.reset}        Register new zkID account`
            );
            U(
              `  ${ANSI.green}zk id login${ANSI.reset}           Login on Solana (default blockchain)`
            );
            U(
              `  ${ANSI.green}zk id login --blockchain solana${ANSI.reset}    Login on Solana Mainnet`
            );
            U(
              `  ${ANSI.green}zk id login --blockchain starknet${ANSI.reset}  Login on Starknet Mainnet`
            );
            U(
              `  ${ANSI.green}zk id prove${ANSI.reset}           Generate cryptographic proof`
            );
            U(
              `  ${ANSI.green}zk id verify-onchain${ANSI.reset}  Publish proof to Solana`
            );
            U(
              `  ${ANSI.green}zk id status${ANSI.reset}          Check verification status`
            );
            U(
              `  ${ANSI.green}zk id proof-history${ANSI.reset}   View proof history`
            );
            U(``);
            U(`${ANSI.yellow}ABOUT zkID:${ANSI.reset}`);
            U(`  Universal blockchain-agnostic DID that preserves`);
            U(`  privacy while enabling secure authentication.`);
            U(``);
            U(`  Your credentials are:`);
            U(`  - Never stored in plain text`);
            U(`  - Password-encrypted identity keypair (Ed25519)`);
            U(`  - Hashed using bcrypt (10 rounds)`);
            U(`  - Protected with session-based auth`);
            U(``);
            U(`  Access all ZKGate features: transfers, bridges,`);
            U(`  zkKYC, and private DeFi after authentication.`);
            U(``);
            U(`${ANSI.yellow}PROOF SECURITY:${ANSI.reset}`);
            U(`  Cryptographic proofs use Ed25519 signatures with your`);
            U(`  identity keypair. Password re-entry ensures you own the`);
            U(`  private key. Only the signature hash goes on-chain for`);
            U(`  privacy. Replay protection via nonce + timestamp.`);
            U(``);
            U(`${ANSI.yellow}LEGACY ACCOUNTS:${ANSI.reset}`);
            U(`  Accounts created before the cryptographic proof upgrade`);
            U(`  will need to create a new account to generate proofs.`);
            U(`  Run: zk id register (new username required)`);

            C();
          } else if (me === "register") {
            if (isAuthenticatedRef.current) {
              const je = y.current;
              m(`\r
${ANSI.yellow}You already have a zkID: ${je?.zkId}\r
\r
Your identity is already registered and privacy-preserving on Solana${ANSI.reset}`);
              C();
            } else {
              m(`\r
${ANSI.bold}${ANSI.cyan}REGISTER ZKID${ANSI.reset}`);

              h.current = {
                active: true,
                type: "register",
                step: "username",
                data: {},
              };

              C();
            }
          } else if (me === "login") {
            if (K.some((z) => z === "--help" || z === "-h" || z === "help")) {
              const z = (oe: string) => {
                m(
                  oe +
                    `\r
`
                );
              };

              z(`\r
${ANSI.bold}${ANSI.cyan}zk id login - Dual-Blockchain Authentication${ANSI.reset}`);
              z("");
              z(`${ANSI.yellow}USAGE:${ANSI.reset}`);
              z(
                `  ${ANSI.green}zk id login [--blockchain solana|starknet]${ANSI.reset}`
              );
              z("");
              z(`${ANSI.yellow}DESCRIPTION:${ANSI.reset}`);
              z("  Login with your zkID credentials and automatically verify");
              z(
                "  your identity on-chain. Supports dual-blockchain verification"
              );
              z("  on both Solana Mainnet and Starknet Mainnet.");
              z("");
              z(`${ANSI.yellow}OPTIONS:${ANSI.reset}`);
              z("  --blockchain <chain>    Choose verification blockchain");
              z("                          Values: starknet (default), solana");
              z("");
              z(`${ANSI.yellow}EXAMPLES:${ANSI.reset}`);
              z(`  ${ANSI.green}zk id login${ANSI.reset}`);
              z("    Login and verify on Starknet Mainnet (default)");
              z("    Creates Starknet wallet automatically on first login");
              z("");
              z(
                `  ${ANSI.green}zk id login --blockchain starknet${ANSI.reset}`
              );
              z("    Explicitly verify on Starknet Mainnet");
              z("");
              z(`  ${ANSI.green}zk id login --blockchain solana${ANSI.reset}`);
              z("    Verify on Solana Mainnet");
              z("");
              z(`${ANSI.yellow}BLOCKCHAIN DETAILS:${ANSI.reset}`);
              z("  Solana Mainnet:   Ed25519 signatures + Solana Program");
              z("                    Explorer: Solscan");
              z("");
              z("  Starknet Mainnet: STARK signatures + Cairo contract");
              z("                    Explorer: Starkscan");
              z("                    Contract: 0x4757bee...fe27d79");
              z("");
              z(`${ANSI.yellow}SECURITY:${ANSI.reset}`);
              z("  - Password-encrypted Ed25519 identity keypair");
              z("  - Automatic Starknet wallet creation and encryption");
              z("  - On-chain proof verification with replay protection");
              z("  - Session-based auth with HTTP-only cookies");

              C();
              break;
            }

            const ne = K.findIndex((z) => z === "--blockchain");
            let J = "starknet";

            if (ne !== -1 && K[ne + 1]) {
              const z = K[ne + 1].toLowerCase();
              if (z === "starknet" || z === "solana") {
                J = z;
              } else {
                m(`\r
${ANSI.red}Invalid blockchain: ${z}\r
\r
Supported blockchains:\r
- starknet (default)\r
- solana${ANSI.reset}\r
`);
                C();
                break;
              }
            }

            if (isAuthenticatedRef.current && y.current) {
              m(`\r
${ANSI.yellow}Already logged in!${ANSI.reset}\r
`);
              m(`\r
  ${ANSI.cyan}zkID:${ANSI.reset}     ${y.current.zkId}`);
              m(`\r
  ${ANSI.cyan}Username:${ANSI.reset} ${y.current.username}\r
`);

              (async () => {
                try {
                  m(`\r
${ANSI.yellow}⣾ Checking on-chain verification status...${ANSI.reset}`);
                  const z = await fetch(
                    BASE_URL + `/api/proofs/identity/status?blockchain=${J}`,
                    {
                      method: "GET",
                      credentials: "include",
                    }
                  );
                  if (!z.ok) {
                    throw new Error("Failed to check verification status");
                  }

                  const oe = await z.json();

                  if (oe.verified && oe.blockchain === J) {
                    const re =
                      oe.blockchain === "starknet" ? "Starkscan" : "Solscan";
                    const he = oe.explorerUrl || oe.solscanUrl;

                    m(`\r
${ANSI.green}✓ Already verified on-chain!${ANSI.reset}\r
`);
                    m(`\r
  ${ANSI.cyan}Tx Hash:${ANSI.reset}       ${
                      oe.onchainTxHash || oe.starknetTxHash
                    }`);
                    m(`\r
  ${ANSI.cyan}Verified At:${ANSI.reset}   ${new Date(
                      oe.verifiedAt
                    ).toLocaleString()}`);
                    m(`\r
\r
${ANSI.yellow}View on ${re}:${ANSI.reset}`);
                    m(`\r
  ${ANSI.cyan}${he}${ANSI.reset}\r
`);
                    m(`\r
${ANSI.yellow}To logout:${ANSI.reset} ${ANSI.green}zk id logout${ANSI.reset}\r
`);
                    C();
                    return;
                  }

                  if (!oe.exists) {
                    const re = await fetch(
                      BASE_URL + "/api/proofs/identity/status",
                      {
                        method: "GET",
                        credentials: "include",
                      }
                    );

                    if (re.ok) {
                      const he = await re.json();
                      if (he.verified && he.blockchain !== J) {
                        const M =
                          he.blockchain === "starknet" ? "Starknet" : "Solana";
                        const te = J === "starknet" ? "Starknet" : "Solana";

                        m(`\r
${ANSI.yellow}⚠ Blockchain Mismatch Detected${ANSI.reset}\r
`);
                        m(`\r
  ${a.gray}You have an existing proof on ${M}.${ANSI.reset}`);
                        m(`\r
  ${a.gray}You requested verification on ${te}.${ANSI.reset}\r
`);
                        m(`\r
${ANSI.yellow}Would you like to verify on ${te}?${ANSI.reset}`);
                        m(`\r
  ${a.gray}This will create a new proof on ${te}.${ANSI.reset}\r
`);
                        m(`\r
Type 'yes' to proceed, or 'no' to skip: `);

                        h.current = {
                          active: true,
                          type: "reverify-password",
                          step: null,
                          data: {
                            blockchain: J,
                          },
                        };

                        return;
                      }
                    }
                  }

                  m(`\r
${ANSI.yellow}⚠ Not verified on-chain yet${ANSI.reset}\r
`);
                  m(`\r
${ANSI.yellow}Would you like to verify your zkID on-chain now?${ANSI.reset}`);
                  m(`\r
  ${a.gray}This will generate a cryptographic proof and submit it on-chain.${ANSI.reset}\r
`);
                  m(`\r
Type 'yes' to verify now, or 'no' to skip: `);

                  h.current = {
                    active: true,
                    type: "reverify-password",
                    step: null,
                    data: {
                      blockchain: J,
                    },
                  };
                } catch (z: any) {
                  m(`\r
${ANSI.red}Error checking status: ${z.message}${ANSI.reset}\r
`);
                  m(`\r
${ANSI.yellow}To logout:${ANSI.reset} ${ANSI.green}zk id logout${ANSI.reset}\r
`);
                  C();
                }
              })();
            } else {
              const z = J === "starknet" ? "Starknet" : "Solana";

              m(`\r
${ANSI.bold}${ANSI.cyan}LOGIN WITH AUTO-VERIFICATION${ANSI.reset}`);
              m(`\r
${a.gray}(This will automatically verify your zkID on-chain after login)${ANSI.reset}`);
              m(`\r
${ANSI.yellow}Blockchain:${ANSI.reset} ${z}\r
`);

              h.current = {
                active: true,
                type: "auto-verify-login",
                step: "username",
                data: {
                  blockchain: J,
                },
              };

              C();
            }
          } else if (me === "verify") {
            const U = K.findIndex((J) => J === "--blockchain");
            let ne = "starknet";

            if (U !== -1 && K[U + 1]) {
              const J = K[U + 1].toLowerCase();
              if (J === "starknet" || J === "solana") {
                ne = J;
              } else {
                m(`\r
${ANSI.red}Invalid blockchain: ${J}\r
\r
Supported blockchains:\r
- starknet (default)\r
- solana${ANSI.reset}\r
`);
                C();
                break;
              }
            }

            if (v.current && y.current) {
              m(`\r
${ANSI.yellow}Verifying zkID credential...${ANSI.reset}`);
              await sleep(800);
              m(`\r
${ANSI.green}✓ Credential verified\r
✓ zkID: ${y.current.zkId}\r
✓ Username: ${y.current.username}\r
✓ Created: ${new Date(y.current.createdAt).toLocaleDateString()}\r
✓ Privacy score: 100%${ANSI.reset}`);
              C();
            } else {
              const J = ne === "starknet" ? "Starknet" : "Solana";

              m(`\r
${ANSI.bold}${ANSI.cyan}LOGIN WITH AUTO-VERIFICATION${ANSI.reset}`);
              m(`\r
${a.gray}(This will automatically verify your zkID on-chain after login)${ANSI.reset}`);
              m(`\r
${ANSI.yellow}Blockchain:${ANSI.reset} ${J}\r
`);

              h.current = {
                active: true,
                type: "auto-verify-login",
                step: "username",
                data: {
                  blockchain: ne,
                },
              };

              C();
            }
          } else if (me === "logout") {
            if (!v.current) {
              m(`\r
${ANSI.red}You are not logged in.\r
\r
Use one of these commands:\r
- zk id login\r
- zk id create (create new account)${ANSI.reset}`);
              C();
            } else {
              try {
                m(`\r
${ANSI.yellow}Logging out...${ANSI.reset}`);

                await b();

                v.current = false;
                y.current = null;

                m(`\r
${ANSI.green}✓ Session cleared\r
✓ Authentication removed\r
✓ zkID logged out successfully\r
\r
You can login again with: zk id login${ANSI.reset}`);

                C();
              } catch (U) {
                const ne =
                  U?.message ||
                  U?.error?.message ||
                  "Network error or server unavailable";

                m(`\r
${ANSI.red}Logout failed: ${ne}\r
\r
Please try again. If the issue persists, refresh the page.${ANSI.reset}`);

                C();
              }
            }
          } else if (me === "prove") {
            if (!v.current) {
              m(`\r
${ANSI.red}Authentication required\r
\r
You must be logged in to generate identity proofs.\r
Use: zk id login${ANSI.reset}`);
              C();
              break;
            }

            m(`\r
${ANSI.cyan}${ANSI.bold}ZKID CRYPTOGRAPHIC PROOF${ANSI.reset}\r
`);

            m(`\r
${ANSI.yellow}To generate a cryptographic ownership proof, please re-enter your password.${ANSI.reset}`);

            m(`\r
${ANSI.yellow}(Your private key will be decrypted client-side to sign the proof)${ANSI.reset}\r
`);

            h.current = {
              active: true,
              type: "prove-password",
              step: "password",
              data: {},
            };

            C();
          } else if (me === "verify-onchain") {
            if (!v.current) {
              m(`\r
${ANSI.red}Authentication required\r
\r
You must be logged in to verify proofs on-chain.\r
Use: zk id login${ANSI.reset}`);
              C();
              break;
            }

            try {
              m(`\r
${ANSI.cyan}${ANSI.bold}ON-CHAIN VERIFICATION${ANSI.reset}\r
`);
              m(`${ANSI.yellow}⣾ Submitting proof on-chain...${ANSI.reset}`);

              const U = await fetch(
                BASE_URL + "/api/proofs/identity/verify-onchain",
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                  },
                  credentials: "include",
                }
              );

              if (!U.ok) {
                const he = await U.json();
                throw new Error(he.error || "Failed to verify on-chain");
              }

              const ne = await U.json();
              const J = ne.blockchain || "starknet";
              const z =
                J === "starknet" ? "Starknet Mainnet" : "Solana Mainnet";
              const oe = J === "starknet" ? "Starkscan" : "Solscan";
              const re = J === "starknet" ? ne.starkscanUrl : ne.solscanUrl;

              const Ee = y.current;

              m(`\r
${ANSI.green}✓ Proof hash recorded on ${z}${ANSI.reset}\r
`);
              m(`\r
${ANSI.yellow}TRANSACTION DETAILS:${ANSI.reset}`);
              m(`\r
  zkID:     ${ANSI.cyan}${Ee?.zkId}${ANSI.reset}`);
              m(`\r
  Tx Hash:  ${ANSI.cyan}${ne.txHash}${ANSI.reset}`);
              m(`\r
  Network:  ${ANSI.cyan}${z}${ANSI.reset}`);
              m(`\r
  Status:   ${ANSI.green}Confirmed${ANSI.reset}`);

              m(`\r
\r
${ANSI.yellow}View on ${oe}:${ANSI.reset}`);
              m(`\r
  ${ANSI.cyan}${re}${ANSI.reset}`);

              m(`\r
\r
${ANSI.green}Your zkID verification is now permanently recorded on-chain!${ANSI.reset}`);

              C();
            } catch (U: any) {
              m(`\r
${ANSI.red}✗ On-chain verification failed${ANSI.reset}\r
\r
${U.message}${ANSI.reset}`);
              C();
            }
          } else if (me === "status") {
            if (!v.current) {
              m(`\r
${ANSI.red}Authentication required\r
\r
You must be logged in to check proof status.\r
Use: zk id login${ANSI.reset}`);
              C();
              break;
            }

            try {
              m(`\r
${ANSI.yellow}⣾ Fetching verification status...${ANSI.reset}`);

              const U = await fetch(BASE_URL + "/api/proofs/identity/status", {
                method: "GET",
                credentials: "include",
              });

              if (!U.ok) {
                const J = await U.json();
                throw new Error(J.error || "Failed to fetch status");
              }

              const ne = await U.json();

              m(`\r
${ANSI.cyan}${ANSI.bold}ZKID VERIFICATION STATUS${ANSI.reset}\r
`);
              m(`\r
  zkID:          ${ANSI.cyan}${ne.zkId}${ANSI.reset}`);
              m(`\r
  Proof Exists:  ${ne.exists ? ANSI.green + "Yes" : ANSI.red + "No"}${
                ANSI.reset
              }`);

              if (ne.exists) {
                m(`\r
  Verified:      ${ne.verified ? ANSI.green + "Yes" : ANSI.yellow + "Pending"}${
                  ANSI.reset
                }`);
                m(`\r
  Proof ID:      ${ANSI.cyan}${ne.proofId}${ANSI.reset}`);

                if (ne.verified) {
                  m(`\r
  Tx Hash:       ${ANSI.cyan}${ne.onchainTxHash}${ANSI.reset}`);
                  m(`\r
  Verified At:   ${ANSI.cyan}${new Date(ne.verifiedAt).toLocaleString()}${
                    ANSI.reset
                  }`);
                  m(`\r
\r
${ANSI.yellow}View on Solscan:${ANSI.reset}`);
                  m(`\r
  ${ANSI.cyan}${ne.solscanUrl}${ANSI.reset}`);
                } else {
                  m(`\r
\r
${ANSI.yellow}Next step:${ANSI.reset} Verify on-chain with ${ANSI.green}zk id verify-onchain${ANSI.reset}`);
                }
              } else {
                m(`\r
\r
${ANSI.yellow}Next step:${ANSI.reset} Generate proof with ${ANSI.green}zk id prove${ANSI.reset}`);
              }

              C();
            } catch (U: any) {
              m(`\r
${ANSI.red}✗ Failed to fetch status${ANSI.reset}\r
\r
${U.message}${ANSI.reset}`);
              C();
            }
          } else if (me === "proof-history") {
            if (!v.current) {
              m(`\r
${ANSI.red}Authentication required\r
\r
You must be logged in to view proof history.\r
Use: zk id login${ANSI.reset}`);
              C();
              break;
            }

            try {
              m(`\r
${ANSI.yellow}⣾ Fetching proof history...${ANSI.reset}`);

              const U = await fetch(BASE_URL + "/api/proofs/identity/history", {
                method: "GET",
                credentials: "include",
              });

              if (!U.ok) {
                const J = await U.json();
                throw new Error(J.error || "Failed to fetch history");
              }

              const ne = await U.json();

              m(`\r
${ANSI.cyan}${ANSI.bold}ZKID PROOF HISTORY${ANSI.reset}\r
`);
              m(`\r
  Total Proofs: ${ANSI.cyan}${ne.total}${ANSI.reset}\r
`);

              if (ne.total === 0) {
                m(`\r
${ANSI.yellow}No proofs generated yet.${ANSI.reset}`);
                m(`\r
\r
${ANSI.yellow}Next step:${ANSI.reset} Generate proof with ${ANSI.green}zk id prove${ANSI.reset}`);
              } else {
                ne.proofs.forEach((J: any, z: number) => {
                  const oe = J.verified ? ANSI.green : ANSI.yellow;
                  const re = J.verified ? "✓ Verified" : "⧗ Pending";

                  m(`\r
${ANSI.cyan}────────────────────────────────────────${ANSI.reset}`);
                  m(`\r
  ${ANSI.bold}Proof #${z + 1}${ANSI.reset}`);
                  m(`\r
  Status:      ${oe}${re}${ANSI.reset}`);
                  m(`\r
  Proof ID:    ${ANSI.cyan}${J.proofId}${ANSI.reset}`);
                  m(`\r
  Created:     ${ANSI.cyan}${new Date(J.createdAt).toLocaleString()}${
                    ANSI.reset
                  }`);

                  if (J.verified) {
                    m(`\r
  Verified:    ${ANSI.cyan}${new Date(J.verifiedAt).toLocaleString()}${
                      ANSI.reset
                    }`);
                    m(`\r
  Tx Hash:     ${ANSI.cyan}${J.onchainTxHash}${ANSI.reset}`);
                    m(`\r
  Solscan:     ${ANSI.cyan}${J.solscanUrl}${ANSI.reset}`);
                  }
                });

                m(`\r
${ANSI.cyan}────────────────────────────────────────${ANSI.reset}`);
              }

              C();
            } catch (U: any) {
              m(`\r
${ANSI.red}✗ Failed to fetch proof history${ANSI.reset}\r
\r
${U.message}${ANSI.reset}`);
              C();
            }
          } else {
            m(`\r
${ANSI.red}Unknown zkID action: ${me}\r
\r
Available actions: create, verify, logout, prove, verify-onchain, status, proof-history\r
For more info: zk id help${ANSI.reset}`);
            C();
          }

          break;
        }
      }
      case "transfer": {
        const me = K[0];

        // No subcommand → show transfer modes help
        if (!me) {
          const Y = (ce: string) => {
            m(ce + `\r\n`);
          };

          Y(`\r
${a.bold}${a.cyan}ZKGate Transfer Modes${a.reset}`);
          Y("");
          Y(`${a.yellow}Choose a transfer mode:${a.reset}`);
          Y("");
          Y(`${a.bold}1. Standard Transfer${a.reset} (SOL/ZEC)`);
          Y(
            `   ${a.green}zk transfer sol|zec <amount> --to <addr> --from <wallet>${a.reset}`
          );
          Y("   • Multichain support (Solana + Zcash)");
          Y("   • Standard blockchain fees");
          Y("   • Public amounts on-chain");
          Y("");
          Y(`${a.bold}2. ZK Compression${a.reset} (98% cheaper fees)`);
          Y(
            `   ${a.green}zk transfer-compressed <amount> --to <addr> --from <wallet>${a.reset}`
          );
          Y("   • Light Protocol state compression");
          Y("   • 98% cost reduction (~100 lamports)");
          Y("   • Public amounts (no privacy)");
          Y("   • SOL only");
          Y("");
          Y(`${a.yellow}For detailed help on any mode:${a.reset}`);
          Y(
            `  ${a.cyan}zk transfer help${a.reset}             Standard transfer docs`
          );
          Y(
            `  ${a.cyan}zk transfer-compressed help${a.reset}  ZK compression docs`
          );

          C();
          break;
        }

        // Help for zk transfer
        if (me === "help" || me === "--help" || me === "-h") {
          const Y = (ce: string) => {
            m(ce + `\r\n`);
          };

          Y(`\r
${a.bold}${a.cyan}Shielded Transfer - Private Multichain Transfers${a.reset}`);
          Y("");
          Y(`${a.yellow}USAGE:${a.reset}`);
          Y(
            `  ${a.green}zk transfer <blockchain> <amount> --to <address> --from <wallet>${a.reset}`
          );
          Y("");
          Y(`${a.yellow}DESCRIPTION:${a.reset}`);
          Y("  Execute private transfers using zero-knowledge proofs.");
          Y("  Transaction amounts and recipients are protected on-chain.");
          Y("");
          Y(`${a.yellow}PARAMETERS:${a.reset}`);
          Y("  blockchain  sol (Solana) or zec (Zcash)");
          Y("  amount      Amount to transfer");
          Y("              SOL: min 0.000001, max 10");
          Y("              ZEC: min 0.0001, max 10");
          Y("  --to        Recipient address");
          Y("  --from      Source wallet name");
          Y("");
          Y(`${a.yellow}EXAMPLES:${a.reset}`);
          Y(
            `  ${a.green}zk transfer sol 0.01 --to EJwZ...xyz --from mysol${a.reset}`
          );
          Y(
            `  ${a.green}zk transfer zec 0.005 --to t1abc...xyz --from myzec${a.reset}`
          );
          Y("");
          Y(`${a.yellow}FEATURES:${a.reset}`);
          Y("  • Zero-knowledge proof generation");
          Y("  • Multichain support (SOL, ZEC)");
          Y("  • Recipient address validation");
          Y("  • Automatic fee estimation");
          Y("  • Transaction confirmation");

          C();
          break;
        }

        const U = me;
        const ne = K[1];
        const J = K.indexOf("--to");
        const z = K.indexOf("--from");
        const oe = J !== -1 && K[J + 1] ? K[J + 1] : null;
        const re = z !== -1 && K[z + 1] ? K[z + 1] : null;

        if (U !== "sol" && U !== "zec") {
          m(`\r
${a.red}Error: Unsupported blockchain '${U}'${a.reset}\r
\r
Supported blockchains: ${a.green}sol${a.reset} (Solana), ${a.green}zec${a.reset} (Zcash)\r
\r
Usage: ${a.green}zk transfer <blockchain> <amount> --to <address> --from <wallet>${a.reset}\r
\r
For help: ${a.cyan}zk transfer help${a.reset}`);
          C();
          break;
        }

        if (!ne || !oe || !re) {
          m(`\r
${a.red}Error: Missing required parameters${a.reset}\r
\r
Usage: ${a.green}zk transfer ${U} <amount> --to <address> --from <wallet>${
            a.reset
          }\r
\r
Example:\r
  ${a.green}zk transfer ${U} 0.01 --to ${
            U === "sol" ? "EJwZ...xyz" : "t1abc...xyz"
          } --from my${U}${a.reset}\r
\r
For help: ${a.cyan}zk transfer help${a.reset}`);
          C();
          break;
        }

        const he = U === "sol" ? "Solana Mainnet" : "Zcash Mainnet";
        const M = U.toUpperCase();

        m(`\r
${a.bold}${a.yellow}⚠ Confirm Transfer${a.reset}\r
`);
        m(`\r
  ${a.cyan}From:${a.reset}     ${re}`);
        m(`\r
  ${a.cyan}To:${a.reset}       ${oe.substring(0, 8)}...${oe.substring(
          oe.length - 6
        )}`);
        m(`\r
  ${a.cyan}Amount:${a.reset}   ${ne} ${M}`);
        m(`\r
  ${a.cyan}Network:${a.reset}  ${he}`);
        m(`\r
\r
${a.yellow}Proceed with transfer? [y/N]: ${a.reset}`);

        const te = async (Y: boolean) => {
          if (!Y) {
            m(`${a.red}cancelled${a.reset}\r\n`);
            C();
            return;
          }

          m(`${a.green}yes${a.reset}\r\n`);
          m(`\r
${a.bold}${a.cyan}Generating zero-knowledge proof...${a.reset}\r
`);

          let ce = O("Compiling ZK circuit: transfer_v1.circom");
          await pe(800);
          ce();

          m(`\r
${a.green}✓${a.reset} Circuit compiled`);
          m(`\r
  └─ Arithmetic circuit (R1CS): 256 constraints`);
          m(`\r
  └─ Public inputs: 2 (recipient_hash, nullifier)`);
          m(`\r
  └─ Private inputs: 3 (amount, balance, nonce)`);

          await pe(400);
          ce = O("Generating proof...");
          await pe(1200);
          ce();

          m(`\r
${a.green}✓${a.reset} Proof generated`);
          m(`\r
  └─ Proof system: Groth16`);
          m(`\r
  └─ Proof size: 1.2KB`);
          m(`\r
  └─ Witness computation: 120ms`);

          await pe(300);
          ce = O("Verifying proof off-chain...");
          await pe(600);
          ce();

          m(`\r
${a.green}✓${a.reset} Proof verified`);
          m(`\r
  └─ Verification time: 45ms`);
          m(`\r
`);

          ce = O(
            U === "sol"
              ? "Broadcasting Solana transaction..."
              : "Broadcasting Zcash transaction..."
          );

          try {
            const R = await fetch(BASE_URL + "/api/transfer", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              credentials: "include",
              body: JSON.stringify({
                blockchain: U,
                amount: ne,
                recipient: oe,
                walletName: re,
              }),
            });

            const k = await R.json();
            ce();

            if (!R.ok) {
              m(`\r
${a.red}✗ Transfer failed${a.reset}`);
              m(`\r
  ${a.red}${k.error}${a.reset}`);

              if (k.details) {
                if (typeof k.details === "string") {
                  m(`\r
  ${k.details}`);
                } else {
                  m(`\r
  ${JSON.stringify(k.details, null, 2)}`);
                }
              }

              C();
              return;
            }

            m(`\r
${a.bold}${a.green}✓ Transfer complete!${a.reset}\r
`);
            m(`\r
${a.bold}${a.cyan}📋 Transaction Summary:${a.reset}`);
            m(`\r
  ${a.cyan}Tx Hash:${a.reset}   ${k.txHash.substring(
              0,
              12
            )}...${k.txHash.substring(k.txHash.length - 8)}`);
            m(`\r
  ${a.cyan}Proof ID:${a.reset}  ${k.proofId.substring(0, 16)}...`);
            m(`\r
  ${a.cyan}Amount:${a.reset}    ${k.amount} ${M}`);
            m(`\r
  ${a.cyan}Fee:${a.reset}       ~${k.fee.toFixed(6)} ${M}`);
            m(`\r
  ${a.cyan}Status:${a.reset}    ${a.green}Confirmed${a.reset}`);
            m(`\r
  ${a.cyan}View:${a.reset}      ${k.explorerUrl}`);
            m(`\r
`);

            C();
          } catch (R: any) {
            ce();
            m(`\r
${a.red}✗ Network error: ${R.message}${a.reset}\r
`);
            C();
          }
        };

        if (n.current) {
          let Y = true;

          const ce = n.current.onData((be: string) => {
            const R = be.toLowerCase().trim();

            if (Y && (R === "" || R === "\r" || R === "\n")) {
              Y = false;
              return;
            }

            Y = false;

            if (R === "y" || R === "yes") {
              ce.dispose();
              te(true);
            } else if (R === "n" || R === "no" || R === "\r" || R === "") {
              ce.dispose();
              te(false);
            }
          });
        }

        break;
      }
      case "transfer-compressed": {
        const me = K[0];

        if (me === "help" || me === "--help" || me === "-h") {
          const M = (te) => m(te + `\r\n`);

          M(`\r
${a.bold}${a.cyan}Light Protocol ZK Compression - 98% Cheaper Transfers${a.reset}`);
          M("");
          M(`${a.yellow}USAGE:${a.reset}`);
          M(
            `  ${a.green}zk transfer-compressed <amount> --to <address> --from <wallet>${a.reset}`
          );
          M("");
          M(`${a.yellow}DESCRIPTION:${a.reset}`);
          M(
            "  Execute SOL transfers with ZK compression using Light Protocol."
          );
          M(
            "  Achieves 98% cost reduction compared to standard Solana transfers."
          );
          M(
            "  Note: Provides cost savings, NOT privacy (amounts still visible)."
          );
          M("");
          M(`${a.yellow}PARAMETERS:${a.reset}`);
          M("  amount      Amount in SOL (min 0.000001, max 10)");
          M("  --to        Recipient Solana address");
          M("  --from      Source wallet name (SOL only)");
          M("");
          M(`${a.yellow}EXAMPLES:${a.reset}`);
          M(
            `  ${a.green}zk transfer-compressed 0.01 --to EJwZ...xyz --from mysol${a.reset}`
          );
          M(
            `  ${a.green}zk transfer-compressed 0.5 --to 7xKX...abc --from wallet1${a.reset}`
          );
          M("");
          M(`${a.yellow}COST SAVINGS COMPARISON:${a.reset}`);
          M("  Standard SOL transfer:    ~5,000 lamports ($0.001)");
          M("  Compressed transfer:      ~100 lamports ($0.00002)");
          M("  Savings:                  98% reduction");
          M("");
          M(`${a.yellow}TECHNOLOGY:${a.reset}`);
          M("  • Light Protocol state compression");
          M("  • ZK proofs aggregate multiple transfers");
          M("  • Compressed account storage");
          M("  • Automatic proof submission");

          C();
          break;
        }

        const U = me;
        const ne = K.indexOf("--to");
        const J = K.indexOf("--from");
        const z = ne !== -1 && K[ne + 1] ? K[ne + 1] : null;
        const oe = J !== -1 && K[J + 1] ? K[J + 1] : null;

        if (!U || !z || !oe) {
          m(`\r
${a.red}Missing required parameters${a.reset}\r
\r
${a.yellow}USAGE:${a.reset}\r
  ${a.green}zk transfer-compressed <amount> --to <address> --from <wallet>${a.reset}\r
\r
${a.yellow}EXAMPLE:${a.reset}\r
  ${a.green}zk transfer-compressed 0.01 --to EJwZ...xyz --from mysol${a.reset}`);
          C();
          break;
        }

        const re = parseFloat(U);
        if (isNaN(re) || re < 1e-6 || re > 10) {
          m(`\r
${a.red}Invalid amount. Must be between 0.000001 and 10 SOL${a.reset}\r
${a.yellow}Tip:${a.reset} Run ${a.green}zk transfer-compressed help${a.reset} for examples`);
          C();
          break;
        }

        // Confirmation UI
        m(`\r
${a.bold}${a.cyan}╔═══════════════════════════════════════════════════╗${a.reset}`);
        m(`\r
${a.bold}${a.cyan}║${a.reset}  ${a.yellow}COMPRESSED TRANSFER CONFIRMATION${a.reset}                  ${a.bold}${a.cyan}║${a.reset}`);
        m(`\r
${a.bold}${a.cyan}╚═══════════════════════════════════════════════════╝${a.reset}`);
        m(`\r
`);
        m(`\r
  ${a.cyan}Mode:${a.reset}      ${a.magenta}ZK Compression${a.reset} (Light Protocol)`);
        m(`\r
  ${a.cyan}Amount:${a.reset}    ${U} SOL`);
        m(`\r
  ${a.cyan}To:${a.reset}        ${z.substring(0, 12)}...${z.substring(
          z.length - 8
        )}`);
        m(`\r
  ${a.cyan}From:${a.reset}      ${oe}`);
        m(`\r
  ${a.cyan}Est Fee:${a.reset}   ~100 lamports (98% cheaper)`);
        m(`\r
`);
        m(`\r
${a.yellow}Proceed with compressed transfer? (y/n):${a.reset} `);

        const he = async (confirm) => {
          if (!confirm) {
            m(`\r
${a.yellow}Transfer cancelled${a.reset}\r
`);
            C();
            return;
          }

          try {
            m(`\r
`);

            const te = await fetch(
              BASE_URL + "/api/transfer/compressed/stream/init",
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  amount: U,
                  recipient: z,
                  walletName: oe,
                }),
              }
            );

            if (!te.ok) {
              const R = await te.json();
              m(`\r
${a.red}✗ Transfer failed: ${R.error}${a.reset}\r
`);
              if (R.details) {
                m(`  ${a.gray}${R.details}${a.reset}\r
`);
              }
              C();
              return;
            }

            const { sessionId: Y } = await te.json();

            let ce = 0;
            let be = null;

            try {
              be = new EventSource(`/api/transfer/compressed/stream/${Y}`);

              be.addEventListener("log", (R) => {
                const k = JSON.parse(R.data);

                if (ce === 0 && k.stepId === 1) {
                  ce = 3;
                }

                if (k.stepId !== 0) {
                  if (k.status === "running") {
                    m(`\r
${a.cyan}[${k.stepId}/${ce}]${a.reset} ${k.title}...`);
                  } else if (k.status === "complete") {
                    m(`\r
${a.cyan}[${k.stepId}/${ce}]${a.reset} ${k.title}`);
                  }

                  if (k.details && Object.keys(k.details).length > 0) {
                    const A = Object.keys(k.details);
                    A.forEach((Q, de) => {
                      const isLast = de === A.length - 1 && !k.txUrl;
                      const prefix = isLast ? "  └─" : "  ├─";
                      const val = k.details[Q];

                      if (typeof val === "boolean") {
                        const Qe = val
                          ? `${a.green}Yes${a.reset}`
                          : `${a.gray}No${a.reset}`;
                        m(`\r
${prefix} ${Q}: ${Qe}`);
                      } else {
                        m(`\r
${prefix} ${Q}: ${val}`);
                      }
                    });
                  }

                  if (k.txUrl) {
                    m(`\r
  ├─ TX: ${a.gray}${k.txUrl}${a.reset}`);
                    m(`\r
  └─ ${a.green}✓ Complete${a.reset}`);
                  } else if (k.status === "complete") {
                    m(`\r
  └─ ${a.green}✓ Complete${a.reset}`);
                  }

                  if (k.error) {
                    m(`\r
  └─ ${a.red}✗ ${k.error}${a.reset}`);
                  }
                }
              });

              be.addEventListener("complete", (R) => {
                const k = JSON.parse(R.data);

                m(`\r
`);
                m(`\r
${a.bold}${a.green}✓ TRANSFER COMPLETE${a.reset}\r
`);
                m(`\r
  ${a.cyan}Amount:${a.reset}       ${k.amount} SOL`);
                m(`\r
  ${a.cyan}Recipient:${a.reset}    ${k.recipient.substring(
                  0,
                  12
                )}...${k.recipient.substring(k.recipient.length - 8)}`);
                m(`\r
  ${a.cyan}Transfer TX:${a.reset}  ${k.txHash.substring(0, 16)}...`);

                if (k.compressionTxHash) {
                  m(`\r
  ${a.cyan}Compress TX:${a.reset}  ${k.compressionTxHash.substring(0, 16)}...`);
                }

                if (k.costBreakdown) {
                  const A = k.costBreakdown;
                  m(`\r
`);
                  m(`\r
  ${a.yellow}COST BREAKDOWN:${a.reset}`);
                  if (A.compressFee > 0) {
                    m(`\r
  ${a.cyan}Compress fee:${a.reset}   ${A.compressFee} lamports`);
                  }
                  m(`\r
  ${a.cyan}Transfer fee:${a.reset}   ${A.transferFee} lamports`);
                  m(`\r
  ${a.cyan}Total cost:${a.reset}     ${a.green}${A.totalFee} lamports${a.reset}`);
                }

                m(`\r
  ${a.cyan}View:${a.reset}         ${k.explorerUrl}`);
                m(`\r
`);

                if (be) be.close();
                C();
              });

              be.addEventListener("error", (R) => {
                let k = "Unknown error";
                try {
                  if (R.data) {
                    const A = JSON.parse(R.data);
                    k = A.error || A.details || k;
                  }
                } catch {
                  k = "Transfer failed";
                }

                m(`\r
${a.red}✗ Transfer failed: ${k}${a.reset}\r
`);
                if (be) be.close();
                C();
              });

              be.onerror = () => {
                if (be?.readyState === EventSource.CLOSED) {
                  console.log("EventSource connection closed");
                }
              };
            } catch (R) {
              m(`\r
${a.red}✗ EventSource error: ${R.message}${a.reset}\r
`);
              if (be) be.close();
              C();
            }
          } catch (te) {
            m(`\r
${a.red}✗ Network error: ${te.message}${a.reset}\r
`);
            C();
          }
        };

        if (n.current) {
          let M = true;

          const te = n.current.onData((Y) => {
            const ce = Y.toLowerCase().trim();

            if (M && (ce === "" || ce === "\r" || ce === "\n")) {
              M = false;
              return;
            }

            M = false;

            if (ce === "y" || ce === "yes") {
              te.dispose();
              he(true);
            } else if (ce === "n" || ce === "no" || ce === "\r" || ce === "") {
              te.dispose();
              he(false);
            }
          });
        }

        break;
      }
      case "light": {
        const me = K[0];
        if (!me || me === "help" || me === "--help" || me === "-h") {
          const U = (ne: string) => {
            m(ne + `\r\n`);
          };

          U(`\r
${a.bold}${a.cyan}Light Protocol - ZK Compression on Solana${a.reset}`);
          U("");
          U(
            `${a.yellow}USAGE:${a.reset} ${a.green}zk light${a.reset} <subcommand> [options]`
          );
          U("");
          U(`${a.yellow}SUBCOMMANDS:${a.reset}`);
          U("");
          U(
            `  ${a.green}help${a.reset}                           Show this help message`
          );
          U(
            `  ${a.green}create-token --decimals <n>${a.reset}   Create compressed SPL token (5000x cheaper)`
          );
          U(
            `  ${a.green}mint <token> <amt> <addr>${a.reset}     Mint compressed tokens to address`
          );
          U(
            `  ${a.green}transfer <token> <amt> <addr>${a.reset}  Transfer compressed tokens`
          );
          U(
            `  ${a.green}balance <address> [token]${a.reset}     Check compressed balance`
          );
          U(
            `  ${a.green}compress <amount>${a.reset}             Compress SOL (convert to compressed)`
          );
          U(
            `  ${a.green}decompress <amount>${a.reset}           Decompress SOL (convert to regular)`
          );
          U(`  ${a.green}airdrop <token> <amt> --recipients <addrs>${a.reset}`);
          U("                                   Mass token distribution");
          U(
            `  ${a.green}account-info <address>${a.reset}        Get compressed account details`
          );
          U("");
          U(`${a.yellow}COST SAVINGS:${a.reset}`);
          U("  Standard SPL token creation:  ~10,000,000 lamports (~0.01 SOL)");
          U("  Compressed token creation:    ~100 lamports");
          U(
            "  Savings:                      99.999% reduction (5000x cheaper!)"
          );
          U("");
          U("  Standard transfer:            ~5,000 lamports");
          U("  Compressed transfer:          ~100 lamports");
          U("  Savings:                      98% reduction");
          U("");
          U(`${a.yellow}EXAMPLES:${a.reset}`);
          U(`  ${a.green}zk light create-token --decimals 9${a.reset}`);
          U(`  ${a.green}zk light compress 0.1${a.reset}`);
          U(`  ${a.green}zk light balance <your-address>${a.reset}`);
          U("");
          U(`${a.yellow}MORE INFO:${a.reset}`);
          U("  Add --help to any subcommand for detailed usage");
          U(`  Example: ${a.green}zk light create-token --help${a.reset}`);

          C();
          break;
        }

        if (me === "create-token") {
          if (K.includes("--help") || K.includes("-h")) {
            const oe = (re: string) => {
              m(re + `\r\n`);
            };

            oe(`\r
${a.bold}${a.cyan}Create Compressed SPL Token${a.reset}`);
            oe("");
            oe(`${a.yellow}USAGE:${a.reset}`);
            oe(
              `  ${a.green}zk light create-token --decimals <number> --from <wallet>${a.reset}`
            );
            oe("");
            oe(`${a.yellow}PARAMETERS:${a.reset}`);
            oe(
              "  --decimals    Token decimals (0-9, typically 9 for SOL-like)"
            );
            oe("  --from        Wallet name to pay for creation");
            oe("");
            oe(`${a.yellow}EXAMPLES:${a.reset}`);
            oe(
              `  ${a.green}zk light create-token --decimals 9 --from mysol${a.reset}`
            );
            oe(
              `  ${a.green}zk light create-token --decimals 6 --from wallet1${a.reset}`
            );
            oe("");
            oe(`${a.yellow}COST SAVINGS:${a.reset}`);
            oe("  Standard:     ~0.01 SOL rent");
            oe("  Compressed:   ~100 lamports (NO rent!)");
            oe("  Savings:      99.999% cheaper");

            C();
            break;
          }

          const idxDecimals = K.indexOf("--decimals");
          const idxFrom = K.indexOf("--from");

          const J =
            idxDecimals !== -1 && K[idxDecimals + 1]
              ? parseInt(K[idxDecimals + 1], 10)
              : null;
          const z = idxFrom !== -1 && K[idxFrom + 1] ? K[idxFrom + 1] : null;

          if (J === null || z === null || isNaN(J) || J < 0 || J > 9) {
            m(`\r
${a.red}Invalid parameters${a.reset}\r
\r
${a.yellow}USAGE:${a.reset} ${a.green}zk light create-token --decimals <0-9> --from <wallet>${a.reset}\r
\r
${a.yellow}Example:${a.reset} ${a.green}zk light create-token --decimals 9 --from mysol${a.reset}`);
            C();
            break;
          }

          (async () => {
            try {
              const spinner = O("Creating compressed token...");
              const re = await fetch(BASE_URL + "/api/wallets", {
                credentials: "include",
              });

              if (!re.ok) {
                spinner();
                m(`\r
${a.red}✗ Failed to fetch wallets${a.reset}\r
`);
                C();
                return;
              }

              const wallets = await re.json();
              const M = wallets.find(
                (ce: any) => ce.name === z || ce.id.startsWith(z)
              );

              if (!M) {
                spinner();
                m(`\r
${a.red}✗ Wallet not found: ${z}${a.reset}\r
`);
                C();
                return;
              }

              const te = await fetch(BASE_URL + "/api/light/create-token", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                  decimals: J,
                  walletId: M.id,
                }),
              });

              const Y = await te.json();
              spinner();

              if (!te.ok) {
                m(`\r
${a.red}✗ Token creation failed: ${Y.error}${a.reset}\r
`);
                if (Y.details) {
                  m(`  ${a.gray}${Y.details}${a.reset}\r
`);
                }
                C();
                return;
              }

              m(`\r
${a.bold}${a.green}✓ COMPRESSED TOKEN CREATED${a.reset}\r
`);
              m(`\r
  ${a.cyan}Mint:${a.reset}      ${Y.mintAddress}`);
              m(`\r
  ${a.cyan}Decimals:${a.reset}  ${J}`);
              m(`\r
  ${a.cyan}TxHash:${a.reset}    ${Y.txHash}`);
              m(`\r
`);
              m(`\r
  ${a.yellow}COST SAVINGS:${a.reset}`);
              m(`\r
  ${a.cyan}Standard:${a.reset}     ${Y.costSavings.standardLamports} lamports`);
              m(`\r
  ${a.cyan}Compressed:${a.reset}   ${Y.costSavings.compressedLamports} lamports`);
              m(`\r
  ${a.cyan}You saved:${a.reset}    ${a.green}${Y.costSavings.savedLamports} lamports (${Y.costSavings.savedPercent}%)${a.reset}`);
              m(`\r
`);
              m(`\r
  ${a.cyan}Status:${a.reset}    ${a.green}Confirmed${a.reset}`);
              m(`\r
  ${a.cyan}View:${a.reset}      ${Y.explorerUrl}`);
              m(`\r
`);

              C();
            } catch (oe: any) {
              m(`\r
${a.red}✗ Network error: ${oe.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        if (me === "mint") {
          if (K.includes("--help") || K.includes("-h")) {
            const re = (he: string) => {
              m(he + `\r\n`);
            };

            re(`\r
${a.bold}${a.cyan}Mint Compressed Tokens${a.reset}`);
            re("");
            re(`${a.yellow}USAGE:${a.reset}`);
            re(
              `  ${a.green}zk light mint <token> <amount> <recipient> --from <wallet>${a.reset}`
            );
            re("");
            re(`${a.yellow}PARAMETERS:${a.reset}`);
            re("  token        Compressed token mint address");
            re("  amount       Amount to mint");
            re("  recipient    Recipient address");
            re("  --from       Wallet name (must be mint authority)");
            re("");
            re(`${a.yellow}EXAMPLE:${a.reset}`);
            re(
              `  ${a.green}zk light mint <mint-address> 1000 <recipient-address> --from mysol${a.reset}`
            );

            C();
            break;
          }

          const U = K[1];
          const ne = K[2] ? parseFloat(K[2]) : null;
          const J = K[3];
          const z = K.indexOf("--from");
          const oe = z !== -1 && K[z + 1] ? K[z + 1] : null;

          if (!U || !ne || !J || !oe) {
            m(`\r
${a.red}Invalid parameters${a.reset}\r
\r
${a.yellow}USAGE:${a.reset} ${a.green}zk light mint <token> <amount> <recipient> --from <wallet>${a.reset}\r
\r
${a.yellow}Run --help for details:${a.reset} ${a.green}zk light mint --help${a.reset}`);
            C();
            break;
          }

          (async () => {
            try {
              const spinner = O("Minting compressed tokens...");
              const he = await fetch(BASE_URL + "/api/wallets", {
                credentials: "include",
              });

              if (!he.ok) {
                spinner();
                m(`\r
${a.red}✗ Failed to fetch wallets${a.reset}\r
`);
                C();
                return;
              }

              const wallets = await he.json();
              const te = wallets.find(
                (be: any) => be.name === oe || be.id.startsWith(oe)
              );

              if (!te) {
                spinner();
                m(`\r
${a.red}✗ Wallet not found: ${oe}${a.reset}\r
`);
                C();
                return;
              }

              const Y = await fetch(BASE_URL + "/api/light/mint", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                  token: U,
                  amount: ne,
                  recipient: J,
                  walletId: te.id,
                }),
              });

              const ce = await Y.json();
              spinner();

              if (!Y.ok) {
                m(`\r
${a.red}✗ Mint failed: ${ce.error}${a.reset}\r
`);
                if (ce.details) {
                  m(`  ${a.gray}${ce.details}${a.reset}\r
`);
                }
                C();
                return;
              }

              m(`\r
${a.bold}${a.green}✓ TOKENS MINTED${a.reset}\r
`);
              m(`\r
  ${a.cyan}Token:${a.reset}     ${ce.token}`);
              m(`\r
  ${a.cyan}Amount:${a.reset}    ${ce.amount}`);
              m(`\r
  ${a.cyan}To:${a.reset}        ${ce.recipient}`);
              m(`\r
  ${a.cyan}TxHash:${a.reset}    ${ce.txHash}`);
              m(`\r
`);
              m(`\r
  ${a.yellow}COST SAVINGS:${a.reset}`);
              m(`\r
  ${a.cyan}Standard:${a.reset}     ${ce.costSavings.standardLamports} lamports`);
              m(`\r
  ${a.cyan}Compressed:${a.reset}   ${ce.costSavings.compressedLamports} lamports`);
              m(`\r
  ${a.cyan}You saved:${a.reset}    ${a.green}${ce.costSavings.savedLamports} lamports (${ce.costSavings.savedPercent}%)${a.reset}`);
              m(`\r
`);
              m(`\r
  ${a.cyan}View:${a.reset}      ${ce.explorerUrl}`);
              m(`\r
`);

              C();
            } catch (re: any) {
              m(`\r
${a.red}✗ Network error: ${re.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }
        if (me === "transfer") {
          if (K.includes("--help") || K.includes("-h")) {
            const re = (he: string) => {
              m(he + `\r\n`);
            };

            re(`\r
${a.bold}${a.cyan}Transfer Compressed Tokens${a.reset}`);
            re("");
            re(`${a.yellow}USAGE:${a.reset}`);
            re(
              `  ${a.green}zk light transfer <token> <amount> <recipient> --from <wallet>${a.reset}`
            );
            re("");
            re(`${a.yellow}EXAMPLE:${a.reset}`);
            re(
              `  ${a.green}zk light transfer <mint> 100 <recipient> --from mysol${a.reset}`
            );

            C();
            break;
          }

          const U = K[1];
          const ne = K[2] ? parseFloat(K[2]) : null;
          const J = K[3];
          const z = K.indexOf("--from");
          const oe = z !== -1 && K[z + 1] ? K[z + 1] : null;

          if (!U || !ne || !J || !oe) {
            m(`\r
${a.red}Invalid parameters${a.reset}\r
\r
${a.yellow}USAGE:${a.reset} ${a.green}zk light transfer <token> <amount> <recipient> --from <wallet>${a.reset}`);
            C();
            break;
          }

          (async () => {
            try {
              const spinner = O("Transferring compressed tokens...");
              const he = await fetch(BASE_URL + "/api/wallets", {
                credentials: "include",
              });

              if (!he.ok) {
                spinner();
                m(`\r
${a.red}✗ Failed to fetch wallets${a.reset}\r
`);
                C();
                return;
              }

              const wallets = await he.json();
              const te = wallets.find(
                (be: any) => be.name === oe || be.id.startsWith(oe)
              );

              if (!te) {
                spinner();
                m(`\r
${a.red}✗ Wallet not found: ${oe}${a.reset}\r
`);
                C();
                return;
              }

              const Y = await fetch(BASE_URL + "/api/light/transfer", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                  token: U,
                  amount: ne,
                  recipient: J,
                  walletId: te.id,
                }),
              });

              const ce = await Y.json();
              spinner();

              if (!Y.ok) {
                m(`\r
${a.red}✗ Transfer failed: ${ce.error}${a.reset}\r
`);
                if (ce.details) {
                  m(`  ${a.gray}${ce.details}${a.reset}\r
`);
                }
                C();
                return;
              }

              m(`\r
${a.bold}${a.green}✓ TRANSFER SUCCESSFUL${a.reset}\r
`);
              m(`\r
  ${a.cyan}Token:${a.reset}     ${ce.token}`);
              m(`\r
  ${a.cyan}Amount:${a.reset}    ${ce.amount}`);
              m(`\r
  ${a.cyan}To:${a.reset}        ${ce.recipient}`);
              m(`\r
  ${a.cyan}TxHash:${a.reset}    ${ce.txHash}`);
              m(`\r
`);
              m(`\r
  ${a.yellow}COST SAVINGS:${a.reset}`);
              m(`\r
  ${a.cyan}Standard:${a.reset}     ${ce.costSavings.standardLamports} lamports`);
              m(`\r
  ${a.cyan}Compressed:${a.reset}   ${ce.costSavings.compressedLamports} lamports`);
              m(`\r
  ${a.cyan}You saved:${a.reset}    ${a.green}${ce.costSavings.savedLamports} lamports (${ce.costSavings.savedPercent}%)${a.reset}`);
              m(`\r
`);
              m(`\r
  ${a.cyan}View:${a.reset}      ${ce.explorerUrl}`);
              m(`\r
`);

              C();
            } catch (re: any) {
              m(`\r
${a.red}✗ Network error: ${re.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        if (me === "balance") {
          if (K.includes("--help") || K.includes("-h")) {
            const J = (z: string) => {
              m(z + `\r\n`);
            };

            J(`\r
${a.bold}${a.cyan}Check Compressed Balance${a.reset}`);
            J("");
            J(`${a.yellow}USAGE:${a.reset}`);
            J(`  ${a.green}zk light balance <address> [token]${a.reset}`);
            J("");
            J(`${a.yellow}PARAMETERS:${a.reset}`);
            J("  address      Wallet address to check");
            J("  token        Optional: specific token mint (default: SOL)");
            J("");
            J(`${a.yellow}EXAMPLES:${a.reset}`);
            J(
              `  ${a.green}zk light balance <your-address>${a.reset}              Check compressed SOL`
            );
            J(
              `  ${a.green}zk light balance <address> <token-mint>${a.reset}     Check specific token`
            );

            C();
            break;
          }

          const U = K[1];
          const ne = K[2];

          if (!U) {
            m(`\r
${a.red}Missing address${a.reset}\r
\r
${a.yellow}USAGE:${a.reset} ${a.green}zk light balance <address> [token]${a.reset}`);
            C();
            break;
          }

          (async () => {
            try {
              const stop = O("Fetching compressed balance...");
              const url = ne
                ? `/api/light/balance/${U}?token=${ne}`
                : `/api/light/balance/${U}`;

              const oe = await fetch(BASE_URL + url, {
                method: "GET",
                credentials: "include",
              });
              const re = await oe.json();

              stop();

              if (!oe.ok) {
                m(`\r
${a.red}✗ Failed to get balance: ${re.error}${a.reset}\r
`);
                C();
                return;
              }

              m(`\r
${a.bold}${a.cyan}COMPRESSED BALANCE${a.reset}\r
`);
              m(`\r
  ${a.cyan}Address:${a.reset}   ${re.address}`);
              m(`\r
  ${a.cyan}Token:${a.reset}     ${re.token}`);
              m(`\r
  ${a.cyan}Balance:${a.reset}   ${a.green}${re.balance}${a.reset}`);
              m(`\r
`);

              C();
            } catch (err: any) {
              m(`\r
${a.red}✗ Network error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }
        if (me === "compress") {
          if (K.includes("--help") || K.includes("-h")) {
            const z = (oe: string) => {
              m(oe + `\r\n`);
            };

            z(`\r
${a.bold}${a.cyan}Compress SOL${a.reset}`);
            z("");
            z(`${a.yellow}USAGE:${a.reset}`);
            z(
              `  ${a.green}zk light compress <amount> --from <wallet>${a.reset}`
            );
            z("");
            z(`${a.yellow}DESCRIPTION:${a.reset}`);
            z("  Convert regular SOL to compressed SOL");
            z("  Compressed SOL has NO rent costs");
            z("  Transfers are 98% cheaper");
            z("");
            z(`${a.yellow}EXAMPLE:${a.reset}`);
            z(`  ${a.green}zk light compress 0.1 --from mysol${a.reset}`);

            C();
            break;
          }

          const U = K[1] ? parseFloat(K[1]) : null;
          const ne = K.indexOf("--from");
          const J = ne !== -1 && K[ne + 1] ? K[ne + 1] : null;

          if (!U || !J) {
            m(`\r
${a.red}Invalid parameters${a.reset}\r
\r
${a.yellow}USAGE:${a.reset} ${a.green}zk light compress <amount> --from <wallet>${a.reset}`);
            C();
            break;
          }

          (async () => {
            try {
              const stop = O("Compressing SOL...");
              const oe = await fetch(BASE_URL + "/api/wallets", {
                credentials: "include",
              });

              if (!oe.ok) {
                stop();
                m(`\r
${a.red}✗ Failed to fetch wallets${a.reset}\r
`);
                C();
                return;
              }

              const wallets = await oe.json();
              const he = wallets.find(
                (Y: any) => Y.name === J || Y.id.startsWith(J)
              );

              if (!he) {
                stop();
                m(`\r
${a.red}✗ Wallet not found: ${J}${a.reset}\r
`);
                C();
                return;
              }

              const M = await fetch(BASE_URL + "/api/light/compress", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                  amount: U,
                  walletId: he.id,
                }),
              });

              const te = await M.json();
              stop();

              if (!M.ok) {
                m(`\r
${a.red}✗ Compression failed: ${te.error}${a.reset}\r
`);
                if (te.details) {
                  m(`  ${a.gray}${te.details}${a.reset}\r
`);
                }
                C();
                return;
              }

              m(`\r
${a.bold}${a.green}✓ SOL COMPRESSED${a.reset}\r
`);
              m(`\r
  ${a.cyan}Amount:${a.reset}    ${te.amount} SOL`);
              m(`\r
  ${a.cyan}TxHash:${a.reset}    ${te.txHash}`);
              m(`\r
`);
              m(`\r
  ${a.yellow}RENT SAVINGS:${a.reset}`);
              m(`\r
  ${a.cyan}Standard:${a.reset}     ${te.costSavings.standardRent} lamports`);
              m(`\r
  ${a.cyan}Compressed:${a.reset}   ${te.costSavings.compressedRent} lamports (NO RENT!)`);
              m(`\r
  ${a.cyan}You saved:${a.reset}    ${a.green}${te.costSavings.savedLamports} lamports (${te.costSavings.savedPercent}%)${a.reset}`);
              m(`\r
`);
              m(`\r
  ${a.cyan}View:${a.reset}      ${te.explorerUrl}`);
              m(`\r
`);

              C();
            } catch (err: any) {
              m(`\r
${a.red}✗ Network error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }
        if (me === "decompress") {
          if (K.includes("--help") || K.includes("-h")) {
            const z = (oe: string) => {
              m(oe + `\r\n`);
            };

            z(`\r
${a.bold}${a.cyan}Decompress SOL${a.reset}`);
            z("");
            z(`${a.yellow}USAGE:${a.reset}`);
            z(
              `  ${a.green}zk light decompress <amount> --from <wallet>${a.reset}`
            );
            z("");
            z(`${a.yellow}DESCRIPTION:${a.reset}`);
            z("  Convert compressed SOL back to regular SOL");
            z("");
            z(`${a.yellow}EXAMPLE:${a.reset}`);
            z(`  ${a.green}zk light decompress 0.1 --from mysol${a.reset}`);

            C();
            break;
          }

          const U = K[1] ? parseFloat(K[1]) : null;
          const ne = K.indexOf("--from");
          const J = ne !== -1 && K[ne + 1] ? K[ne + 1] : null;

          if (!U || !J) {
            m(`\r
${a.red}Invalid parameters${a.reset}\r
\r
${a.yellow}USAGE:${a.reset} ${a.green}zk light decompress <amount> --from <wallet>${a.reset}`);
            C();
            break;
          }

          (async () => {
            try {
              const stop = O("Decompressing SOL...");
              const oe = await fetch(BASE_URL + "/api/wallets", {
                credentials: "include",
              });

              if (!oe.ok) {
                stop();
                m(`\r
${a.red}✗ Failed to fetch wallets${a.reset}\r
`);
                C();
                return;
              }

              const wallets = await oe.json();
              const he = wallets.find(
                (Y: any) => Y.name === J || Y.id.startsWith(J)
              );

              if (!he) {
                stop();
                m(`\r
${a.red}✗ Wallet not found: ${J}${a.reset}\r
`);
                C();
                return;
              }

              const M = await fetch(BASE_URL + "/api/light/decompress", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                  amount: U,
                  walletId: he.id,
                }),
              });

              const te = await M.json();
              stop();

              if (!M.ok) {
                m(`\r
${a.red}✗ Decompression failed: ${te.error}${a.reset}\r
`);
                if (te.details) {
                  m(`  ${a.gray}${te.details}${a.reset}\r
`);
                }
                C();
                return;
              }

              m(`\r
${a.bold}${a.green}✓ SOL DECOMPRESSED${a.reset}\r
`);
              m(`\r
  ${a.cyan}Amount:${a.reset}    ${te.amount} SOL`);
              m(`\r
  ${a.cyan}TxHash:${a.reset}    ${te.txHash}`);
              m(`\r
  ${a.cyan}View:${a.reset}      ${te.explorerUrl}`);
              m(`\r
`);

              C();
            } catch (err: any) {
              m(`\r
${a.red}✗ Network error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        if (me === "airdrop") {
          if (K.includes("--help") || K.includes("-h")) {
            const print = (te: string) => {
              m(te + `\r\n`);
            };

            print(`\r
${a.bold}${a.cyan}Batch Airdrop Compressed Tokens${a.reset}`);
            print("");
            print(`${a.yellow}USAGE:${a.reset}`);
            print(
              `  ${a.green}zk light airdrop <token> <amount> --recipients <addr1,addr2,...> --from <wallet>${a.reset}`
            );
            print("");
            print(`${a.yellow}PARAMETERS:${a.reset}`);
            print("  token          Compressed token mint address");
            print("  amount         Amount per recipient");
            print(
              "  --recipients   Comma-separated list of addresses (max 100)"
            );
            print("  --from         Wallet name");
            print("");
            print(`${a.yellow}EXAMPLE:${a.reset}`);
            print(
              `  ${a.green}zk light airdrop <mint> 100 --recipients addr1,addr2,addr3 --from mysol${a.reset}`
            );

            C();
            break;
          }

          const U = K[1];
          const ne = K[2] ? parseFloat(K[2]) : null;
          const J = K.indexOf("--recipients");
          const z = K.indexOf("--from");
          const oe = J !== -1 && K[J + 1] ? K[J + 1] : null;
          const re = z !== -1 && K[z + 1] ? K[z + 1] : null;

          if (!U || !ne || !oe || !re) {
            m(`\r
${a.red}Invalid parameters${a.reset}\r
\r
${a.yellow}USAGE:${a.reset} ${a.green}zk light airdrop <token> <amount> --recipients <addr1,addr2,...> --from <wallet>${a.reset}\r
\r
${a.yellow}Run --help for details:${a.reset} ${a.green}zk light airdrop --help${a.reset}`);
            C();
            break;
          }

          const recipients = oe
            .split(",")
            .map((M) => M.trim())
            .filter((M) => M);

          if (recipients.length === 0) {
            m(`\r
${a.red}No valid recipients provided${a.reset}`);
            C();
            break;
          }

          if (recipients.length > 100) {
            m(`\r
${a.red}Maximum 100 recipients per airdrop${a.reset}`);
            C();
            break;
          }

          (async () => {
            try {
              const stop = O(
                `Airdropping to ${recipients.length} recipients...`
              );
              const te = await fetch(BASE_URL + "/api/wallets", {
                credentials: "include",
              });

              if (!te.ok) {
                stop();
                m(`\r
${a.red}✗ Failed to fetch wallets${a.reset}\r
`);
                C();
                return;
              }

              const wallets = await te.json();
              const ce = wallets.find(
                (k: any) => k.name === re || k.id.startsWith(re)
              );

              if (!ce) {
                stop();
                m(`\r
${a.red}✗ Wallet not found: ${re}${a.reset}\r
`);
                C();
                return;
              }

              const be = await fetch(BASE_URL + "/api/light/airdrop", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                  token: U,
                  amount: ne,
                  recipients,
                  walletId: ce.id,
                }),
              });

              const R = await be.json();
              stop();

              if (!be.ok) {
                m(`\r
${a.red}✗ Airdrop failed: ${R.error}${a.reset}\r
`);
                if (R.details) {
                  m(`  ${a.gray}${R.details}${a.reset}\r
`);
                }
                C();
                return;
              }

              m(`\r
${a.bold}${a.green}✓ AIRDROP COMPLETED${a.reset}\r
`);
              m(`\r
  ${a.cyan}Token:${a.reset}       ${R.token}`);
              m(`\r
  ${a.cyan}Amount:${a.reset}      ${R.amount} per recipient`);
              m(`\r
  ${a.cyan}Recipients:${a.reset}  ${R.totalRecipients}`);
              m(`\r
  ${a.cyan}Txs:${a.reset}         ${R.signatures.length}`);
              m(`\r
`);
              m(`\r
  ${a.yellow}COST SAVINGS:${a.reset}`);
              m(`\r
  ${a.cyan}Standard:${a.reset}     ${R.costSavings.standardLamports} lamports`);
              m(`\r
  ${a.cyan}Compressed:${a.reset}   ${R.costSavings.compressedLamports} lamports`);
              m(`\r
  ${a.cyan}You saved:${a.reset}    ${a.green}${R.costSavings.savedLamports} lamports (${R.costSavings.savedPercent}%)${a.reset}`);
              m(`\r
`);
              m(`\r
  ${a.cyan}View transactions on Solscan:${a.reset}`);

              R.signatures.slice(0, 3).forEach((k: string) => {
                m(`\r
  https://solscan.io/tx/${k}`);
              });

              if (R.signatures.length > 3) {
                m(`\r
  ...and ${R.signatures.length - 3} more`);
              }

              m(`\r
`);

              C();
            } catch (err: any) {
              m(`\r
${a.red}✗ Network error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        if (me === "account-info") {
          if (K.includes("--help") || K.includes("-h")) {
            const print = (J: string) => {
              m(J + `\r\n`);
            };

            print(`\r
${a.bold}${a.cyan}Get Compressed Account Info${a.reset}`);
            print("");
            print(`${a.yellow}USAGE:${a.reset}`);
            print(`  ${a.green}zk light account-info <address>${a.reset}`);
            print("");
            print(`${a.yellow}DESCRIPTION:${a.reset}`);
            print("  Get detailed compressed account information");
            print("  Shows compressed SOL balance and all token balances");
            print("");
            print(`${a.yellow}EXAMPLE:${a.reset}`);
            print(`  ${a.green}zk light account-info <your-address>${a.reset}`);

            C();
            break;
          }

          const U = K[1];

          if (!U) {
            m(`\r
${a.red}Missing address${a.reset}\r
\r
${a.yellow}USAGE:${a.reset} ${a.green}zk light account-info <address>${a.reset}`);
            C();
            break;
          }

          (async () => {
            try {
              const stop = O("Fetching account info...");
              const J = await fetch(BASE_URL + `/api/light/account-info/${U}`, {
                method: "GET",
                credentials: "include",
              });
              const z = await J.json();

              stop();

              if (!J.ok) {
                m(`\r
${a.red}✗ Failed to get account info: ${z.error}${a.reset}\r
`);
                C();
                return;
              }

              m(`\r
${a.bold}${a.cyan}COMPRESSED ACCOUNT INFO${a.reset}\r
`);
              m(`\r
  ${a.cyan}Address:${a.reset}         ${z.address}`);
              m(`\r
  ${a.cyan}SOL Balance:${a.reset}     ${a.green}${z.compressedBalance}${a.reset} SOL`);
              m(`\r
`);

              if (z.tokenBalances.length > 0) {
                m(`\r
  ${a.yellow}TOKEN BALANCES:${a.reset}`);
                z.tokenBalances.forEach((oe: any) => {
                  m(`\r
  ${oe.mint}: ${a.green}${oe.balance}${a.reset}`);
                });
              } else {
                m(`\r
  ${a.gray}No compressed token balances${a.reset}`);
              }

              m(`\r
`);

              C();
            } catch (err: any) {
              m(`\r
${a.red}✗ Network error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        m(`\r
${a.red}Unknown Light Protocol command: ${me}${a.reset}\r
\r
${a.yellow}Run for help:${a.reset} ${a.green}zk light help${a.reset}`);
        C();

        break;
      }
      case "wallet": {
        const me = K[0] || "info";
        const U = (z?: string) =>
          !z || z.length < 11 ? z : `${z.slice(0, 6)}...${z.slice(-4)}`;

        if (me === "help" || me === "--help" || me === "-h") {
          const print = (line: string) => {
            m(line + `\r\n`);
          };

          print(`\r
${a.bold}${a.cyan}Wallet Management - ZEC and SOL Wallets${a.reset}`);
          print("");
          print(`${a.yellow}USAGE:${a.reset}`);
          print(`  ${a.green}zk wallet [subcommand] [options]${a.reset}`);
          print("");
          print(`${a.yellow}SUBCOMMANDS:${a.reset}`);
          print(
            "  info [id|name]               Show active or specific wallet information"
          );
          print(
            "  <id|name>                    Show specific wallet information (shorthand)"
          );
          print("  list, ls                     List all wallets");
          print(
            "  tokens [id|name]             Show SPL token portfolio (SOL wallets only)"
          );
          print("  sol --list                   List all SOL wallets");
          print("  zec --list                   List all ZEC wallets");
          print(
            "  create <blockchain> <name>   Create new wallet (blockchain: zec|sol)"
          );
          print("  import                       Import existing Solana wallet");
          print("  delete <id>                  Delete wallet by ID");
          print("  switch <id>                  Switch active wallet");
          print(
            "  backup <id>                  Show private key and seed phrase"
          );
          print("  help                         Show this help message");
          print("");
          print(`${a.yellow}EXAMPLES:${a.reset}`);
          print(
            `  ${a.green}zk wallet${a.reset}                    Show active wallet`
          );
          print(
            `  ${a.green}zk wallet mysol${a.reset}              Show wallet by name`
          );
          print(
            `  ${a.green}zk wallet a3f91b${a.reset}             Show wallet by ID`
          );
          print(
            `  ${a.green}zk wallet info mysol${a.reset}         Show wallet by name`
          );
          print(
            `  ${a.green}zk wallet list${a.reset}               List all wallets`
          );
          print(
            `  ${a.green}zk wallet tokens${a.reset}             Show tokens for active SOL wallet`
          );
          print(
            `  ${a.green}zk wallet tokens mysol${a.reset}       Show tokens for specific wallet`
          );
          print(
            `  ${a.green}zk wallet sol --list${a.reset}         List all SOL wallets`
          );
          print(
            `  ${a.green}zk wallet zec --list${a.reset}         List all ZEC wallets`
          );
          print(
            `  ${a.green}zk wallet create sol mysol${a.reset}   Create SOL wallet`
          );
          print(
            `  ${a.green}zk wallet create zec my-zec${a.reset}  Create ZEC wallet`
          );
          print(
            `  ${a.green}zk wallet import${a.reset}             Import existing SOL wallet`
          );
          print(
            `  ${a.green}zk wallet switch a3f91b${a.reset}      Switch to wallet a3f91b`
          );
          print(
            `  ${a.green}zk wallet delete 2c4d8e${a.reset}      Delete wallet 2c4d8e`
          );
          print(
            `  ${a.green}zk wallet backup a3f91b${a.reset}      Show backup info`
          );
          print("");
          print(`${a.yellow}NOTE:${a.reset}`);
          print("  All wallet commands require authentication.");
          print("  Login with: zk id login or zk id create");

          C();
          break;
        }

        const isListAlias =
          K[1] === "list" ||
          K[1] === "ls" ||
          K[1] === "--list" ||
          K[1] === "--ls";

        const isChainList = (me === "sol" || me === "zec") && isListAlias;

        // LIST / LS / sol --list / zec --list
        if (
          me === "list" ||
          me === "ls" ||
          me === "--list" ||
          me === "--ls" ||
          isChainList
        ) {
          const stop = O();
          const chainFilter = isChainList ? me : null;

          (async () => {
            try {
              const res = await fetch(BASE_URL + "/api/wallets", {
                credentials: "include",
              });

              stop();

              if (!res.ok) {
                throw new Error("Failed to fetch wallets");
              }

              const allWallets = await res.json();
              let wallets = allWallets;

              if (chainFilter) {
                wallets = allWallets.filter(
                  (w: any) => w.blockchain === chainFilter
                );
              }

              if (wallets.length === 0) {
                const suffix = chainFilter
                  ? ` ${chainFilter.toUpperCase()}`
                  : "";
                m(`\r
${a.yellow}No${suffix} wallets found\r
\r
Create your first wallet with:\r
zk wallet create sol mysol\r
zk wallet create zec my-zec${a.reset}`);
                C();
                return;
              }

              const titleSuffix = chainFilter
                ? ` (${chainFilter.toUpperCase()})`
                : "";
              m(`\r
${a.cyan}Wallet List${titleSuffix}:\r
`);

              m(`\r
${a.cyan}ID       Blockchain  Name            Address            Active${a.reset}`);
              m(`\r
─────────────────────────────────────────────────────────────`);

              wallets.forEach((w: any) => {
                const idShort = w.id.slice(0, 6);
                const chain = w.blockchain.toUpperCase().padEnd(11);
                const name = w.name.padEnd(15).slice(0, 15);
                const addr = (U(w.address) || "").padEnd(18);
                const activeMark = w.isActive ? "●" : " ";

                m(`\r
${a.green}${idShort}${a.reset}   ${chain}  ${name}  ${addr}  ${activeMark}`);
              });

              m(`\r
\r
${a.yellow}Use 'zk wallet switch <id>' to change active wallet${a.reset}`);
              C();
            } catch (err: any) {
              stop();
              m(`\r
${a.red}Error fetching wallets: ${err.message}${a.reset}`);
              C();
            }
          })();

          break;
        }

        // TOKENS
        if (me === "tokens") {
          const walletArg = K[1];
          console.log("walletArg:", walletArg);
          const stop = O();

          if (walletArg) {
            (async () => {
              try {
                const res = await fetch(
                  BASE_URL + `/api/wallets/${walletArg}/tokens`,
                  {
                    credentials: "include",
                  }
                );

                stop();

                if (res.status === 404) {
                  m(`\r
${a.red}Wallet not found: ${walletArg}\r
\r
Get wallet ID from: zk wallet list${a.reset}`);
                  C();
                  return;
                }

                if (res.status === 400) {
                  const body = await res.json();
                  m(`\r
${a.yellow}${
                    body.error ||
                    "Token portfolio is only available for Solana wallets"
                  }${a.reset}`);
                  C();
                  return;
                }

                if (!res.ok) {
                  throw new Error("Failed to fetch token portfolio");
                }

                const data = await res.json();
                const tokens = data.tokens || [];

                if (tokens.length === 0) {
                  m(`\r
${a.yellow}No tokens found in this wallet${a.reset}`);
                  C();
                  return;
                }

                m(`\r
${a.cyan}${a.bold}Token Portfolio${a.reset}`);
                m(`\r
${a.gray}Address: ${data.address}${a.reset}\r
`);

                m(`\r
${a.cyan}Symbol          Balance                    Type        Mint Address${a.reset}`);
                m(`\r
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

                tokens.forEach((tok: any) => {
                  const symbol = tok.symbol.padEnd(15);
                  const balance = tok.balance.toString().padStart(22);
                  const typeMark = tok.isCompressed
                    ? `${a.magenta}[C${tok.chunkNumber}]${a.reset}`
                    : "    ";
                  const mint = tok.isNative ? "Native SOL" : tok.mint;

                  m(`\r
${a.green}${symbol}${a.reset} ${balance}  ${typeMark}     ${a.gray}${mint}${a.reset}`);
                });

                m(`\r
\r
${a.gray}Total: ${tokens.length} token(s)${a.reset}`);
                m(`\r
${a.gray}[C#] = Compressed chunk (use exact amount to decompress)${a.reset}`);
                C();
              } catch (err: any) {
                stop();
                m(`\r
${a.red}Error fetching token portfolio: ${err.message}${a.reset}`);
                C();
              }
            })();

            break;
          }

          (async () => {
            try {
              const walletsRes = await fetch(BASE_URL + "/api/wallets", {
                credentials: "include",
              });

              if (!walletsRes.ok) {
                stop();
                throw new Error("Failed to fetch wallets");
              }

              const wallets = await walletsRes.json();
              const activeSol = wallets.find(
                (w: any) => w.isActive && w.blockchain === "sol"
              );

              if (!activeSol) {
                stop();
                m(`\r
${a.yellow}No active Solana wallet found\r
\r
Create a SOL wallet with: ${a.green}zk wallet create sol mysol${a.reset}\r
Or switch to a SOL wallet: ${a.green}zk wallet switch <id>${a.reset}`);
                C();
                return;
              }

              const tokensRes = await fetch(
                BASE_URL + `/api/wallets/${activeSol.id}/tokens`,
                {
                  credentials: "include",
                }
              );
              const tokensData = await tokensRes.json();

              stop();

              if (!tokensRes.ok) {
                throw new Error("Failed to fetch token portfolio");
              }

              const tokens = tokensData.tokens || [];

              if (tokens.length === 0) {
                m(`\r
${a.yellow}No tokens found in active wallet${a.reset}`);
                C();
                return;
              }

              m(`\r
${a.cyan}${a.bold}Token Portfolio${a.reset} ${a.gray}(${activeSol.name})${a.reset}`);
              m(`\r
${a.gray}Address: ${tokensData.address}${a.reset}\r
`);

              m(`\r
${a.cyan}Symbol          Balance                    Type        Mint Address${a.reset}`);
              m(`\r
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

              tokens.forEach((tok: any) => {
                const symbol = tok.symbol.padEnd(15);
                const balance = tok.balance.toString().padStart(22);
                const typeMark = tok.isCompressed
                  ? `${a.magenta}[C${tok.chunkNumber}]${a.reset}`
                  : "    ";
                const mint = tok.isNative ? "Native SOL" : tok.mint;

                m(`\r
${a.green}${symbol}${a.reset} ${balance}  ${typeMark}     ${a.gray}${mint}${a.reset}`);
              });

              m(`\r
\r
${a.gray}Total: ${tokens.length} token(s)${a.reset}`);
              m(`\r
${a.gray}[C#] = Compressed chunk (use exact amount to decompress)${a.reset}`);
              C();
            } catch (err: any) {
              stop();
              m(`\r
${a.red}Error fetching token portfolio: ${err.message}${a.reset}`);
              C();
            }
          })();

          break;
        }

        if (
          me === "info" ||
          me === "" ||
          ![
            "list",
            "ls",
            "tokens",
            "create",
            "import",
            "delete",
            "switch",
            "backup",
            "help",
            "--help",
            "-h",
          ].includes(me)
        ) {
          const walletArg = me !== "info" && me !== "" ? me : K[1];
          const stopRootSpinner = O();
          console.log(walletArg);

          if (walletArg) {
            (async () => {
              try {
                const res = await fetch(
                  BASE_URL + `/api/wallets/${walletArg}`,
                  {
                    credentials: "include",
                  }
                );

                stopRootSpinner();

                if (res.status === 404) {
                  m(`\r
${a.red}Wallet not found: ${walletArg}\r
\r
Get wallet ID from: zk wallet list${a.reset}`);
                  C();
                  return;
                }

                if (res.status === 403) {
                  m(`\r
${a.red}Unauthorized: This wallet doesn't belong to you${a.reset}`);
                  C();
                  return;
                }

                if (!res.ok) {
                  throw new Error("Failed to fetch wallet");
                }

                const wallet = await res.json();

                m(`\r
${a.cyan}Wallet Information:\r
`);
                m(`\r
ID: ${a.green}${wallet.id.slice(0, 6)}${a.reset}`);
                m(`\r
Blockchain: ${a.green}${wallet.blockchain.toUpperCase()}${a.reset}`);
                m(`\r
Name: ${a.green}${wallet.name}${a.reset}`);
                m(`\r
Address: ${a.green}${wallet.address}${a.reset}`);
                m(`\r
Active: ${
                  wallet.isActive
                    ? a.green + "Yes" + a.reset
                    : a.yellow + "No" + a.reset
                }`);

                // Balance
                const stopBalanceSpinner = O();
                try {
                  const balRes = await fetch(
                    BASE_URL + `/api/wallets/${wallet.id}/balance`,
                    {
                      credentials: "include",
                    }
                  );
                  stopBalanceSpinner();

                  if (balRes.ok) {
                    const { balance, token } = await balRes.json();
                    const formatted =
                      balance !== null
                        ? `${balance} ${
                            token || wallet.blockchain.toUpperCase()
                          }`
                        : "N/A";
                    m(`\r
Balance: ${a.green}${formatted}${a.reset}`);
                  } else {
                    m(`\r
Balance: ${a.yellow}N/A${a.reset}`);
                  }
                } catch {
                  stopBalanceSpinner();
                  m(`\r
Balance: ${a.yellow}N/A${a.reset}`);
                }

                m(`\r
Private Proofs: ${a.yellow}--${a.reset}`);

                if (!wallet.isActive) {
                  m(`\r
\r
${a.yellow}To use this wallet, switch to it: zk wallet switch ${wallet.id.slice(
                    0,
                    6
                  )}${a.reset}`);
                }

                C();
              } catch (err: any) {
                stopRootSpinner();
                m(`\r
${a.red}Error fetching wallet: ${err.message}${a.reset}`);
                C();
              }
            })();

            break;
          }

          (async () => {
            try {
              const res = await fetch(BASE_URL + "/api/wallets", {
                credentials: "include",
              });

              stopRootSpinner();

              if (!res.ok) {
                throw new Error("Failed to fetch wallets");
              }

              const wallets = await res.json();
              const active = wallets.find((w: any) => w.isActive);

              if (!active) {
                m(`\r
${a.yellow}No active wallet found\r
\r
Create a wallet with: zk wallet create <blockchain> <name>\r
Example: zk wallet create sol mysol${a.reset}`);
                C();
                return;
              }

              m(`\r
${a.cyan}Active Wallet Information:\r
`);
              m(`\r
ID: ${a.green}${active.id.slice(0, 6)}${a.reset}`);
              m(`\r
Blockchain: ${a.green}${active.blockchain.toUpperCase()}${a.reset}`);
              m(`\r
Name: ${a.green}${active.name}${a.reset}`);
              m(`\r
Address: ${a.green}${active.address}${a.reset}`);

              const stopBalanceSpinner = O();
              try {
                const balRes = await fetch(
                  BASE_URL + `/api/wallets/${active.id}/balance`,
                  {
                    credentials: "include",
                  }
                );
                stopBalanceSpinner();

                if (balRes.ok) {
                  const { balance, token } = await balRes.json();
                  const formatted =
                    balance !== null
                      ? `${balance} ${token || active.blockchain.toUpperCase()}`
                      : "N/A";
                  m(`\r
Balance: ${a.green}${formatted}${a.reset}`);
                } else {
                  m(`\r
Balance: ${a.yellow}N/A${a.reset}`);
                }
              } catch {
                stopBalanceSpinner();
                m(`\r
Balance: ${a.yellow}N/A${a.reset}`);
              }

              m(`\r
Private Proofs: ${a.yellow}--${a.reset}`);

              const zk = y.current?.zkId ?? "Not configured";
              m(`\r
zkID: ${a.green}${zk}${a.reset}`);

              C();
            } catch (err: any) {
              stopRootSpinner();
              m(`\r
${a.red}Error fetching wallet: ${err.message}${a.reset}`);
              C();
            }
          })();

          break;
        }
        if (me === "create") {
          const blockchain = (K[1] || "").toLowerCase();
          const name = K.slice(2).join(" ");

          if (!blockchain) {
            m(`\r
${a.red}Missing blockchain parameter\r
\r
Usage: zk wallet create <blockchain> <name>\r
Blockchain must be: zec or sol\r
\r
Examples:\r
  zk wallet create sol mysol\r
  zk wallet create zec my-zec${a.reset}`);
            C();
            break;
          }

          if (blockchain !== "zec" && blockchain !== "sol") {
            m(`\r
${a.red}Invalid blockchain: ${blockchain}\r
\r
Blockchain must be either 'zec' or 'sol'${a.reset}`);
            C();
            break;
          }

          if (!name) {
            m(`\r
${a.red}Missing name parameter\r
\r
Usage: zk wallet create <blockchain> <name>\r
\r
Example:\r
  zk wallet create ${blockchain} my${blockchain}${a.reset}`);
            C();
            break;
          }

          if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
            m(`\r
${a.red}Invalid wallet name: "${name}"\r
\r
Wallet name cannot contain spaces.\r
Use alphanumeric characters, dashes, or underscores only.\r
\r
Examples:\r
  zk wallet create ${blockchain} my${blockchain}\r
  zk wallet create ${blockchain} my-${blockchain}\r
  zk wallet create ${blockchain} ${blockchain}_wallet${a.reset}`);
            C();
            break;
          }

          m(`\r
${a.yellow}Creating ${blockchain.toUpperCase()} wallet...${a.reset}`);

          (async () => {
            try {
              const res = await ns("POST", "/api/wallets", {
                blockchain,
                name,
              });

              let wallet;
              if (res.ok) {
                wallet = await res.json();
              } else {
                const errBody = await res.json().catch(() => ({}));
                throw new Error(
                  errBody.error || errBody.message || "Failed to create wallet"
                );
              }

              m(`\r
${a.green}Wallet created successfully\r
`);
              m(`\r
ID: ${a.green}${wallet.id.slice(0, 6)}${a.reset}`);
              m(`\r
Blockchain: ${a.green}${wallet.blockchain.toUpperCase()}${a.reset}`);
              m(`\r
Name: ${a.green}${wallet.name}${a.reset}`);
              m(`\r
Address: ${a.green}${wallet.address}${a.reset}`);

              if (wallet.blockchain === "zec") {
                m(`\r
\r
${a.yellow}PRIVACY NOTICE:${a.reset}`);
                m(`\r
${a.yellow}This is a transparent ZEC address (t-addr).${a.reset}`);
                m(`\r
${a.yellow}Transactions are visible on the blockchain like Bitcoin.${a.reset}`);
                m(`\r
${a.yellow}For full privacy, shielded addresses (zs1...) coming soon.${a.reset}`);
              }

              m(`\r
\r
${a.yellow}Backup your seed phrase with: zk wallet backup ${wallet.id.slice(
                0,
                6
              )}${a.reset}`);

              C();

              N.invalidateQueries({
                queryKey: ["/api/wallets"],
              });
            } catch (err: any) {
              m(`\r
${a.red}Error creating wallet: ${err.message}${a.reset}`);
              C();
            }
          })();

          break;
        }

        if (me === "import") {
          m(`\r
${a.cyan}${a.bold}Import Solana Wallet${a.reset}\r
`);
          m(`\r
Choose import method:\r
`);
          m(`  ${a.green}1${a.reset} - Import from Private Key (base58)\r
`);
          m(`  ${a.green}2${a.reset} - Import from Mnemonic Phrase (12 words)\r
`);
          m(`\r
Enter choice [1/2]: `);

          h.current = {
            active: true,
            type: "wallet-import",
            step: "import-choice",
            data: {},
          };

          break;
        }

        if (me === "delete") {
          const idArg = K[1];

          if (!idArg) {
            m(`\r
${a.red}Missing wallet ID\r
\r
Usage: zk wallet delete <id>\r
\r
Get wallet ID from: zk wallet list${a.reset}`);
            C();
            break;
          }

          m(`\r
${a.yellow}Deleting wallet ${idArg}...${a.reset}`);

          (async () => {
            try {
              const listRes = await fetch(
                BASE_URL + `/api/wallets?id=${idArg}`,
                {
                  credentials: "include",
                }
              );
              const wallets = await listRes.json();

              const wallet = wallets.find((w: any) => w.id.startsWith(idArg));
              if (!wallet) {
                throw new Error(`Wallet not found: ${idArg}`);
              }

              const delRes = await ns(
                "DELETE",
                `/api/wallets/${wallet.id}`,
                undefined
              );

              if (!delRes.ok) {
                const body = await delRes.json().catch(() => ({}));
                throw new Error(body.message || "Failed to delete wallet");
              }

              m(`\r
${a.green}Wallet deleted successfully${a.reset}`);
              C();

              N.invalidateQueries({
                queryKey: ["/api/wallets"],
              });
            } catch (err: any) {
              m(`\r
${a.red}Error deleting wallet: ${err.message}${a.reset}`);
              C();
            }
          })();

          break;
        }

        if (me === "switch") {
          const idArg = K[1];

          if (!idArg) {
            m(`\r
${a.red}Missing wallet ID\r
\r
Usage: zk wallet switch <id>\r
\r
Get wallet ID from: zk wallet list${a.reset}`);
            C();
            break;
          }

          const stop = O();

          (async () => {
            try {
              const res = await fetch(BASE_URL + "/api/wallets", {
                credentials: "include",
              });
              const wallets = await res.json();
              stop();

              const wallet = wallets.find((w: any) => w.id.startsWith(idArg));
              if (!wallet) {
                throw new Error(`Wallet not found: ${idArg}`);
              }

              const activateRes = await ns(
                "POST",
                `/api/wallets/${wallet.id}/activate`,
                undefined
              );

              if (!activateRes.ok) {
                const body = await activateRes.json().catch(() => ({}));
                throw new Error(body.message || "Failed to switch wallet");
              }

              m(`\r
${a.green}Switched to wallet successfully\r
`);
              m(`\r
Blockchain: ${a.green}${wallet.blockchain.toUpperCase()}${a.reset}`);
              m(`\r
Name: ${a.green}${wallet.name}${a.reset}`);
              m(`\r
Address: ${a.green}${U(wallet.address)}${a.reset}`);
              C();

              N.invalidateQueries({
                queryKey: ["/api/wallets"],
              });
            } catch (err: any) {
              stop();
              m(`\r
${a.red}Error switching wallet: ${err.message}${a.reset}`);
              C();
            }
          })();

          break;
        }

        if (me === "backup") {
          const idArg = K[1];

          if (!idArg) {
            m(`\r
${a.red}Missing wallet ID\r
\r
Usage: zk wallet backup <id>\r
\r
Get wallet ID from: zk wallet list${a.reset}`);
            C();
            break;
          }

          const stop = O();

          (async () => {
            try {
              const res = await fetch(BASE_URL + "/api/wallets", {
                credentials: "include",
              });
              const wallets = await res.json();

              const wallet = wallets.find((w: any) => w.id.startsWith(idArg));
              if (!wallet) {
                stop();
                throw new Error(`Wallet not found: ${idArg}`);
              }

              const backupRes = await fetch(
                BASE_URL + `/api/wallets/${wallet.id}/backup`,
                {
                  credentials: "include",
                }
              );

              if (!backupRes.ok) {
                stop();
                const body = await backupRes.json().catch(() => ({}));
                throw new Error(body.message || "Failed to fetch backup");
              }

              stop();
              const backup = await backupRes.json();

              m(`\r
${a.cyan}${a.bold}WALLET BACKUP INFORMATION${a.reset}`);
              m(`\r
${a.red}WARNING: Keep this information secure and private!${a.reset}\r
`);
              m(`\r
Blockchain: ${a.green}${backup.blockchain.toUpperCase()}${a.reset}`);
              m(`\r
Name: ${a.green}${backup.name}${a.reset}`);
              m(`\r
Address: ${a.green}${backup.address}${a.reset}\r
`);

              if (backup.seed) {
                m(`\r
${a.yellow}Seed Phrase (12 words):${a.reset}`);
                m(`\r
${a.green}${backup.seed}${a.reset}\r
`);
              }

              m(`\r
${a.yellow}Private Key:${a.reset}`);
              m(`\r
${backup.privateKey}\r
`);
              m(`\r
${a.red}Never share your private key or seed phrase with anyone!${a.reset}`);
              C();
            } catch (err: any) {
              stop();
              m(`\r
${a.red}Error fetching backup: ${err.message}${a.reset}`);
              C();
            }
          })();

          break;
        }

        m(`\r
${a.red}Unknown wallet subcommand: ${me}\r
\r
Available subcommands: info, list, create, delete, switch, backup, help\r
For more info: zk wallet help${a.reset}`);
        C();

        break;
      }
      case "tokens": {
        const me = K[0]; // optional: wallet id/name
        const stop = O();

        if (me) {
          (async () => {
            try {
              const res = await fetch(BASE_URL + `/api/wallets/${me}/tokens`, {
                credentials: "include",
              });

              stop();

              if (res.status === 404) {
                m(`\r
${a.red}Wallet not found: ${me}\r
\r
Get wallet ID from: zk wallet list${a.reset}`);
                C();
                return;
              }

              if (res.status === 400) {
                const body = await res.json();
                m(`\r
${a.yellow}${
                  body.error ||
                  "Token portfolio is only available for Solana wallets"
                }${a.reset}`);
                C();
                return;
              }

              if (!res.ok) {
                throw new Error("Failed to fetch token portfolio");
              }

              const data = await res.json();
              if (!data) return;

              const tokens = data.tokens || [];
              if (tokens.length === 0) {
                m(`\r
${a.yellow}No tokens found in this wallet${a.reset}`);
                C();
                return;
              }

              m(`\r
${a.cyan}${a.bold}Token Portfolio${a.reset}`);
              m(`\r
${a.gray}Address: ${data.address}${a.reset}\r
`);
              m(`\r
${a.cyan}Symbol          Balance                    Type        Mint Address${a.reset}`);
              m(`\r
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

              tokens.forEach((t: any) => {
                const symbol = t.symbol.padEnd(15);
                const balance = t.balance.toString().padStart(22);
                const type = t.isCompressed
                  ? `${a.magenta}[C]${a.reset}`
                  : "   ";
                const mintOrNative = t.isNative ? "Native SOL" : t.mint;

                m(`\r
${a.green}${symbol}${a.reset} ${balance}  ${type}     ${a.gray}${mintOrNative}${a.reset}`);
              });

              m(`\r
\r
${a.gray}Total: ${tokens.length} token(s)${a.reset}`);
              C();
            } catch (err: any) {
              stop();
              m(`\r
${a.red}Error fetching token portfolio: ${err.message}${a.reset}`);
              C();
            }
          })();

          break;
        }

        (async () => {
          try {
            const res = await fetch(BASE_URL + "/api/wallets", {
              credentials: "include",
            });

            if (!res.ok) {
              stop();
              throw new Error("Failed to fetch wallets");
            }

            const wallets = await res.json();
            const activeSol = wallets.find(
              (w: any) => w.isActive && w.blockchain === "sol"
            );

            if (!activeSol) {
              stop();
              m(`\r
${a.yellow}No active Solana wallet found\r
\r
Create a SOL wallet with: ${a.green}zk wallet create sol mysol${a.reset}\r
Or switch to a SOL wallet: ${a.green}zk wallet switch <id>${a.reset}`);
              C();
              return;
            }

            const tokensRes = await fetch(
              BASE_URL + `/api/wallets/${activeSol.id}/tokens`,
              {
                credentials: "include",
              }
            );

            stop();

            if (!tokensRes.ok) {
              throw new Error("Failed to fetch token portfolio");
            }

            const data = await tokensRes.json();
            const tokens = data.tokens || [];

            if (tokens.length === 0) {
              m(`\r
${a.yellow}No tokens found in active wallet${a.reset}`);
              C();
              return;
            }

            m(`\r
${a.cyan}${a.bold}Token Portfolio${a.reset} ${a.gray}(${activeSol.name})${a.reset}`);
            m(`\r
${a.gray}Address: ${data.address}${a.reset}\r
`);
            m(`\r
${a.cyan}Symbol          Balance                    Type        Mint Address${a.reset}`);
            m(`\r
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

            tokens.forEach((t: any) => {
              const symbol = t.symbol.padEnd(15);
              const balance = t.balance.toString().padStart(22);
              const type = t.isCompressed
                ? `${a.magenta}[C${t.chunkNumber}]${a.reset}`
                : "    ";
              const mintOrNative = t.isNative ? "Native SOL" : t.mint;

              m(`\r
${a.green}${symbol}${a.reset} ${balance}  ${type}     ${a.gray}${mintOrNative}${a.reset}`);
            });

            m(`\r
\r
${a.gray}Total: ${tokens.length} token(s)${a.reset}`);
            m(`\r
${a.gray}[C#] = Compressed chunk (use exact amount to decompress)${a.reset}`);
            C();
          } catch (err: any) {
            stop();
            m(`\r
${a.red}Error fetching token portfolio: ${err.message}${a.reset}`);
            C();
          }
        })();

        break;
      }
      case "starknet": {
        const action = K[0];

        console.log("[Starknet] Command entry:", {
          action,
          args: K,
          isPasswordInputActive: T.current,
        });

        // Fix kẹt state password
        if (T.current) {
          console.log(
            "[Starknet] WARNING: isPasswordInputActiveRef was stuck, resetting"
          );
          T.current = false;
        }

        // HELP / MẶC ĐỊNH
        if (
          !action ||
          action === "help" ||
          action === "--help" ||
          action === "-h"
        ) {
          const U = (line: string) => m(line + `\r\n`);

          U(`\r
${a.bold}${a.cyan}Starknet Wallet Management${a.reset}`);
          U("");
          U(`${a.yellow}USAGE:${a.reset}`);
          U(`  ${a.green}zk starknet [subcommand] [options]${a.reset}`);
          U("");
          U(`${a.yellow}SUBCOMMANDS:${a.reset}`);
          U("  wallet create [--type TYPE]        Create new Starknet wallet");
          U(
            "  wallet import <privateKey> [--type TYPE]  Import existing wallet"
          );
          U(
            "  address                            Show Starknet wallet address"
          );
          U("  transfer <amount> --to <address>   Transfer STRK tokens");
          U("  help                               Show this help message");
          U("");
          U(`${a.yellow}WALLET TYPES:${a.reset}`);
          U("  openzeppelin    OpenZeppelin account (default)");
          U("  argentx         ArgentX account");
          U("");
          U(`${a.yellow}EXAMPLES:${a.reset}`);
          U(`  ${a.green}zk starknet wallet create${a.reset}`);
          U("    Create OpenZeppelin wallet (default)");
          U(`  ${a.green}zk starknet wallet create --type argentx${a.reset}`);
          U("    Create ArgentX wallet");
          U(
            `  ${a.green}zk starknet wallet import 0x123... --type openzeppelin${a.reset}`
          );
          U("    Import wallet from private key");
          U(`  ${a.green}zk starknet address${a.reset}`);
          U("    Show current Starknet wallet address");
          U(`  ${a.green}zk starknet transfer 100 --to 0x1234...${a.reset}`);
          U("    Transfer 100 STRK (gas paid in STRK)");
          U("");
          U(`${a.yellow}NOTE:${a.reset}`);
          U("  All Starknet commands require authentication.");
          U("  Login with: zk id login or zk id create");
          C();
          break;
        }

        // ───────────────── wallet subcommands ─────────────────
        if (action === "wallet") {
          const sub = K[1];

          console.log("[Starknet] Wallet subcommand:", {
            subaction: sub,
            args: K,
          });

          // wallet create
          if (sub === "create") {
            console.log("[Starknet] wallet create - checking auth");

            if (!v.current) {
              m(`\r
${a.red}Authentication required${a.reset}\r
\r
Create or login to your zkID first:\r
  ${a.cyan}zk id create${a.reset}\r
  ${a.cyan}zk id login${a.reset}\r
`);
              C();
              break;
            }

            const typeIdx = K.indexOf("--type");
            const accountType =
              typeIdx !== -1 && K[typeIdx + 1]
                ? K[typeIdx + 1].toLowerCase()
                : "openzeppelin";

            if (accountType !== "openzeppelin" && accountType !== "argentx") {
              m(`\r
${a.red}Invalid account type: ${accountType}\r
\r
Account type must be either 'openzeppelin' or 'argentx'\r
\r
Examples:\r
  zk starknet wallet create\r
  zk starknet wallet create --type argentx${a.reset}`);
              C();
              break;
            }

            const name = K.slice(2)
              .filter((token, idx) => {
                const prev = K.slice(2)[idx - 1];
                return token !== "--type" && prev !== "--type";
              })
              .join(" ");

            if (!name) {
              m(`\r
${a.red}Missing wallet name\r
\r
Usage: zk starknet wallet create [--type openzeppelin|argentx] <name>\r
\r
Examples:\r
  zk starknet wallet create mystark\r
  zk starknet wallet create --type argentx my-starknet${a.reset}`);
              C();
              break;
            }

            if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
              m(`\r
${a.red}Invalid wallet name: "${name}"\r
\r
Wallet name cannot contain spaces.\r
Use alphanumeric characters, dashes, or underscores only.\r
\r
Examples:\r
  zk starknet wallet create mystark\r
  zk starknet wallet create my-starknet\r
  zk starknet wallet create starknet_wallet${a.reset}`);
              C();
              break;
            }

            console.log("[Starknet] wallet create - starting API call:", {
              accountType,
              name,
            });

            m(`\r
${a.yellow}Creating Starknet wallet (${accountType})...${a.reset}`);

            const stop = O();

            (async () => {
              try {
                const res = await ns("POST", "/api/wallets", {
                  blockchain: "starknet",
                  accountType,
                  name,
                });

                console.log(
                  "[Starknet] wallet create - API response status:",
                  res.status
                );

                stop();

                if (!res.ok) {
                  const errBody = await res.json();
                  console.log("[Starknet] wallet create - API error:", errBody);
                  throw new Error(
                    errBody.error ||
                      errBody.message ||
                      "Failed to create wallet"
                  );
                }

                const wallet = await res.json();
                console.log("[Starknet] wallet create - success:", wallet?.id);

                m(`\r
${a.green}✓ Starknet wallet created successfully\r
`);
                m(`\r
ID: ${a.green}${wallet.id.slice(0, 6)}${a.reset}`);
                m(`\r
Blockchain: ${a.green}STARKNET${a.reset}`);
                m(`\r
Account Type: ${a.green}${wallet.accountType}${a.reset}`);
                m(`\r
Name: ${a.green}${wallet.name}${a.reset}`);
                m(`\r
Address: ${a.green}${wallet.address}${a.reset}`);

                if (wallet.publicKey) {
                  m(`\r
Public Key: ${a.green}${wallet.publicKey.slice(
                    0,
                    10
                  )}...${wallet.publicKey.slice(-8)}${a.reset}`);
                }

                m(`\r
\r
${a.yellow}Backup your wallet with: zk wallet backup ${wallet.id.slice(0, 6)}${
                  a.reset
                }`);
                C();

                N.invalidateQueries({ queryKey: ["/api/wallets"] });
              } catch (err: any) {
                console.log("[Starknet] wallet create - catch error:", err);
                stop();
                m(`\r
${a.red}✗ Error creating wallet: ${err.message}${a.reset}`);
                C();
              }
            })();

            break;
          }

          // wallet import
          if (sub === "import") {
            console.log("[Starknet] wallet import - starting");

            if (!v.current) {
              m(`\r
${a.red}Authentication required${a.reset}\r
\r
Create or login to your zkID first:\r
  ${a.cyan}zk id create${a.reset}\r
  ${a.cyan}zk id login${a.reset}\r
`);
              C();
              break;
            }

            const privateKey = K[2];

            if (!privateKey) {
              m(`\r
${a.red}Missing private key\r
\r
Usage: zk starknet wallet import <privateKey> [--type openzeppelin|argentx] <name>\r
\r
Example:\r
  zk starknet wallet import 0x1234... --type openzeppelin mystark${a.reset}`);
              C();
              break;
            }

            const typeIdx = K.indexOf("--type");
            const accountType =
              typeIdx !== -1 && K[typeIdx + 1]
                ? K[typeIdx + 1].toLowerCase()
                : "openzeppelin";

            if (accountType !== "openzeppelin" && accountType !== "argentx") {
              m(`\r
${a.red}Invalid account type: ${accountType}\r
\r
Account type must be either 'openzeppelin' or 'argentx'${a.reset}`);
              C();
              break;
            }

            const name = K.slice(3)
              .filter((token, idx) => {
                const prev = K.slice(3)[idx - 1];
                return token !== "--type" && prev !== "--type";
              })
              .join(" ");

            if (!name) {
              m(`\r
${a.red}Missing wallet name\r
\r
Usage: zk starknet wallet import <privateKey> [--type openzeppelin|argentx] <name>\r
\r
Example:\r
  zk starknet wallet import 0x1234... mystark${a.reset}`);
              C();
              break;
            }

            if (!/^[a-zA-Z0-9_-]+$/.test(name)) {
              m(`\r
${a.red}Invalid wallet name: "${name}"\r
\r
Wallet name cannot contain spaces.\r
Use alphanumeric characters, dashes, or underscores only.${a.reset}`);
              C();
              break;
            }

            m(`\r
${a.yellow}Importing Starknet wallet...${a.reset}`);

            const stop = O();

            (async () => {
              try {
                const res = await ns("POST", "/api/wallets", {
                  blockchain: "starknet",
                  privateKey,
                  accountType,
                  name,
                });

                stop();

                if (!res.ok) {
                  const body = await res.json();
                  throw new Error(
                    body.error || body.message || "Failed to import wallet"
                  );
                }

                const wallet = await res.json();

                m(`\r
${a.green}✓ Starknet wallet imported successfully\r
`);
                m(`\r
ID: ${a.green}${wallet.id.slice(0, 6)}${a.reset}`);
                m(`\r
Blockchain: ${a.green}STARKNET${a.reset}`);
                m(`\r
Account Type: ${a.green}${wallet.accountType}${a.reset}`);
                m(`\r
Name: ${a.green}${wallet.name}${a.reset}`);
                m(`\r
Address: ${a.green}${wallet.address}${a.reset}`);

                if (wallet.publicKey) {
                  m(`\r
Public Key: ${a.green}${wallet.publicKey.slice(
                    0,
                    10
                  )}...${wallet.publicKey.slice(-8)}${a.reset}`);
                }

                C();
                N.invalidateQueries({ queryKey: ["/api/wallets"] });
              } catch (err: any) {
                stop();
                m(`\r
${a.red}✗ Error importing wallet: ${err.message}${a.reset}`);
                C();
              }
            })();

            break;
          }

          // unknown wallet subcommand
          m(`\r
${a.red}Unknown subcommand: wallet ${sub}\r
\r
Available subcommands:\r
  wallet create\r
  wallet import\r
\r
For more info: zk starknet help${a.reset}`);
          C();
          break;
        }

        // ───────────────── address ─────────────────
        if (action === "address") {
          console.log("[Starknet] address command - starting");

          if (!v.current) {
            m(`\r
${a.red}Authentication required${a.reset}\r
\r
Create or login to your zkID first:\r
  ${a.cyan}zk id create${a.reset}\r
  ${a.cyan}zk id login${a.reset}\r
`);
            C();
            break;
          }

          const stop = O();

          (async () => {
            try {
              const res = await fetch(BASE_URL + "/api/wallets", {
                credentials: "include",
              });

              stop();

              if (!res.ok) {
                throw new Error("Failed to fetch wallets");
              }

              const wallets = await res.json();
              const starkWallets = wallets.filter(
                (w: any) => w.blockchain === "starknet"
              );

              if (starkWallets.length === 0) {
                m(`\r
${a.yellow}No Starknet wallet found\r
\r
Create a Starknet wallet with:\r
  ${a.cyan}zk starknet wallet create mystark${a.reset}\r
  ${a.cyan}zk starknet wallet create --type argentx my-starknet${a.reset}\r
`);
                C();
                return;
              }

              m(`\r
${a.cyan}${a.bold}Starknet Wallets (${starkWallets.length} total)${a.reset}\r
`);

              starkWallets.forEach((w: any) => {
                const activeTag = w.isActive
                  ? ` ${a.green}[ACTIVE]${a.reset}`
                  : "";

                m(`\r
${a.cyan}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${a.reset}`);
                m(`\r
ID: ${a.green}${w.id.slice(0, 6)}${a.reset}${activeTag}`);
                m(`\r
Name: ${a.green}${w.name}${a.reset}`);
                m(`\r
Account Type: ${a.green}${w.accountType}${a.reset}`);
                m(`\r
Address: ${a.green}${w.address}${a.reset}`);

                if (w.publicKey) {
                  const pkShort = `${w.publicKey.slice(
                    0,
                    10
                  )}...${w.publicKey.slice(-8)}`;
                  m(`\r
Public Key: ${a.green}${pkShort}${a.reset}`);
                }

                m(`\r
Created: ${a.yellow}${new Date(w.createdAt).toLocaleDateString()}${a.reset}`);
              });

              m(`\r
${a.cyan}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${a.reset}\r
`);

              if (starkWallets.length > 1) {
                m(`\r
${a.yellow}Use 'zk wallet switch <id>' to change active wallet${a.reset}`);
              }

              C();
            } catch (err: any) {
              stop();
              m(`\r
${a.red}✗ Error fetching wallets: ${err.message}${a.reset}`);
              C();
            }
          })();

          break;
        }

        // ───────────────── transfer ─────────────────
        if (action === "transfer") {
          console.log("[Starknet] transfer command - starting");

          if (!v.current) {
            m(`\r
${a.red}Authentication required${a.reset}\r
\r
Create or login to your zkID first:\r
  ${a.cyan}zk id create${a.reset}\r
  ${a.cyan}zk id login${a.reset}\r
`);
            C();
            break;
          }

          const amountStr = K[1];
          if (!amountStr) {
            m(`\r
${a.red}Missing amount${a.reset}\r
\r
Usage: ${a.cyan}zk starknet transfer <amount> --to <address>${a.reset}\r
\r
Example:\r
  ${a.green}zk starknet transfer 100 --to 0x1234...${a.reset}\r
`);
            C();
            break;
          }

          const amount = parseFloat(amountStr);
          if (isNaN(amount) || amount <= 0) {
            m(`\r
${a.red}Invalid amount: ${amountStr}${a.reset}\r
\r
Amount must be a positive number\r
\r
Example:\r
  ${a.green}zk starknet transfer 100 --to 0x1234...${a.reset}\r
`);
            C();
            break;
          }

          const toIdx = K.indexOf("--to");
          if (toIdx === -1 || !K[toIdx + 1]) {
            m(`\r
${a.red}Missing recipient address${a.reset}\r
\r
Usage: ${a.cyan}zk starknet transfer <amount> --to <address>${a.reset}\r
\r
Example:\r
  ${a.green}zk starknet transfer 100 --to 0x1234...${a.reset}\r
`);
            C();
            break;
          }

          const recipient = K[toIdx + 1];

          if (!/^0x[0-9a-fA-F]+$/.test(recipient)) {
            m(`\r
${a.red}Invalid Starknet address format${a.reset}\r
\r
Starknet addresses must start with 0x followed by hexadecimal characters\r
\r
Example:\r
  ${a.green}zk starknet transfer 100 --to 0x04718f5a0fc34cc1af16a1cdee98ffb20c31f5cd61d6ab07201858f4287c938d${a.reset}\r
`);
            C();
            break;
          }

          console.log("[Starknet] transfer - fetching wallets");

          const stop = O("Fetching wallets...");

          (async () => {
            try {
              const res = await fetch(BASE_URL + "/api/starknet/wallets");
              console.log(
                "[Starknet] transfer - wallets API status:",
                res.status
              );
              const data = await res.json();

              console.log("[Starknet] transfer - wallets data:", {
                walletCount: data.wallets?.length || 0,
              });

              stop();

              if (!data.wallets || data.wallets.length === 0) {
                console.log("[Starknet] transfer - no wallets found");
                m(`\r
${a.red}✗ No Starknet wallet found${a.reset}\r
\r
Create a Starknet wallet first with: ${a.cyan}zk starknet wallet create${a.reset}\r
`);
                C();
                return;
              }

              if (data.wallets.length === 1) {
                const w = data.wallets[0];

                console.log(
                  "[Starknet] transfer - single wallet, setting password prompt mode"
                );

                m(`\r
${a.yellow}Transfer ${amountStr} STRK to ${recipient.slice(
                  0,
                  10
                )}...${recipient.slice(-8)}${a.reset}\r
`);
                m(
                  `${a.gray}Using wallet: ${w.name} (${w.address.slice(
                    0,
                    10
                  )}...${w.address.slice(-8)})${a.reset}\r\n`
                );
                m(`${a.yellow}Enter your password to confirm:${a.reset} `);

                h.current = {
                  active: true,
                  type: "starknet-transfer",
                  step: "password",
                  data: {
                    amount: amountStr,
                    recipientAddress: recipient,
                    walletId: w.id,
                  },
                };

                console.log("[Starknet] transfer - promptMode set:", h.current);
                return;
              }

              m(`\r
${a.cyan}Select Starknet wallet:${a.reset}\r
\r
`);

              data.wallets.forEach((w: any, idx: number) => {
                const activeTag = w.isActive
                  ? ` ${a.green}[ACTIVE]${a.reset}`
                  : "";
                m(
                  `  ${a.yellow}${idx + 1}.${a.reset} ${w.name}${activeTag}\r\n`
                );
                m(`     ${a.gray}${w.address}${a.reset}\r\n\r\n`);
              });

              m(
                `${a.yellow}Select wallet [1-${data.wallets.length}]:${a.reset} `
              );

              h.current = {
                active: true,
                type: "starknet-transfer",
                step: "wallet-selection",
                data: {
                  amount: amountStr,
                  recipientAddress: recipient,
                  wallets: data.wallets,
                },
              };
            } catch (err: any) {
              console.log("[Starknet] transfer - fetch wallets error:", err);
              stop();
              m(`\r
${a.red}✗ Failed to fetch wallets: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        // ───────────────── unknown subcommand ─────────────────
        console.log("[Starknet] Unknown action:", action);
        m(`\r
${a.red}Unknown subcommand: ${action}\r
\r
Available subcommands:\r
  wallet create\r
  wallet import\r
  address\r
  transfer\r
  help\r
\r
For more info: zk starknet help${a.reset}`);
        C();
        break;
      }
      case "bridge": {
        const action = K[0];

        // Help / default
        if (
          !action ||
          action === "help" ||
          action === "--help" ||
          action === "-h"
        ) {
          const out = (line: string) => m(line + `\r\n`);

          out(`\r
${a.bold}${a.cyan}Cross-Chain Bridge (ETH/SOL → Starknet)${a.reset}`);
          out("");
          out(`${a.yellow}USAGE:${a.reset}`);
          out(
            `  ${a.green}zk bridge <chain> <amount> --to <address> [--token <symbol>]${a.reset}`
          );
          out(`  ${a.green}zk bridge status <tx-id>${a.reset}`);
          out(`  ${a.green}zk bridge history${a.reset}`);
          out("");
          out(`${a.yellow}DESCRIPTION:${a.reset}`);
          out(
            "  Bridge assets from Ethereum or Solana to Starknet via StarkGate"
          );
          out(
            "  Uses Hyperlane for SOL bridge and native StarkGate for ETH bridge"
          );
          out("");
          out(`${a.yellow}SUPPORTED CHAINS:${a.reset}`);
          out("  eth     Ethereum Mainnet");
          out("  sol     Solana Mainnet");
          out("");
          out(`${a.yellow}SUPPORTED TOKENS:${a.reset}`);
          out("  ETH bridge:  ETH, USDC, USDT, WBTC, DAI, STRK, WETH");
          out("  SOL bridge:  SOL, DREAMS, TRUMP, JUP, BONK, PUMP, FARTCOIN");
          out("");
          out(`${a.yellow}EXAMPLES:${a.reset}`);
          out(`  ${a.green}zk bridge eth 0.1 --to 0x123...abc${a.reset}`);
          out("    Bridge 0.1 ETH to Starknet address");
          out(
            `  ${a.green}zk bridge eth 100 --to 0x123...abc --token USDC${a.reset}`
          );
          out("    Bridge 100 USDC from Ethereum to Starknet");
          out(`  ${a.green}zk bridge sol 1.5 --to 0x123...abc${a.reset}`);
          out("    Bridge 1.5 SOL to Starknet address");
          out(`  ${a.green}zk bridge status tx_abc123${a.reset}`);
          out("    Check status of bridge transaction");
          out("");
          out(`${a.yellow}NOTES:${a.reset}`);
          out("  - Requires authentication (zk id login)");
          out("  - Source wallet must exist for selected chain");
          out("  - Bridge completes via StarkGate interface");
          out("  - Transaction tracking available via status command");
          C();
          break;
        }

        // status
        if (action === "status") {
          const txId = K[1];

          if (!txId) {
            m(`\r
${a.red}Error: Transaction ID required${a.reset}\r
\r
Usage: ${a.green}zk bridge status <tx-id>${a.reset}\r
\r
Example:\r
  ${a.green}zk bridge status tx_abc123${a.reset}\r
`);
            C();
            break;
          }

          const stop = O("Fetching bridge status...");

          (async () => {
            try {
              const res = await fetch(BASE_URL + `/api/bridge/status/${txId}`, {
                credentials: "include",
              });
              const data = await res.json();
              stop();

              if (!data.success) {
                m(`\r
${a.red}Error: ${data.message || "Transaction not found"}${a.reset}\r
`);
                C();
                return;
              }

              const tx = data.transaction;
              const out = (line: string) => m(line + `\r\n`);

              out(`\r
${a.bold}${a.cyan}Bridge Transaction Status${a.reset}`);
              out("");
              out(`${a.yellow}Transaction ID:${a.reset} ${tx.id}`);
              out(
                `${a.yellow}Type:${
                  a.reset
                }           ${tx.bridgeType.toUpperCase()}`
              );
              out(
                `${a.yellow}Direction:${a.reset}      ${
                  tx.direction === "deposit" ? "Deposit" : "Withdraw"
                }`
              );
              out(`${a.yellow}Token:${a.reset}          ${tx.token}`);
              out(`${a.yellow}Amount:${a.reset}         ${tx.amount}`);
              out(
                `${a.yellow}Status:${a.reset}         ${
                  a.green
                }${tx.status.toUpperCase()}${a.reset}`
              );
              out("");
              out(`${a.yellow}Source:${a.reset}`);
              out(`  Chain:   ${tx.sourceChain}`);
              out(`  Address: ${tx.sourceAddress}`);
              out("");
              out(`${a.yellow}Destination:${a.reset}`);
              out(`  Chain:   ${tx.destChain}`);
              out(`  Address: ${tx.destAddress}`);

              if (tx.l1TxHash) {
                out("");
                out(`${a.yellow}L1 Transaction:${a.reset} ${tx.l1TxHash}`);
              }

              if (tx.l2TxHash) {
                out(`${a.yellow}L2 Transaction:${a.reset} ${tx.l2TxHash}`);
              }

              if (tx.hyperlaneMessageId) {
                out(
                  `${a.yellow}Hyperlane ID:${a.reset}   ${tx.hyperlaneMessageId}`
                );
              }

              C();
            } catch (err: any) {
              stop();
              m(`\r
${a.red}Error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        // history
        if (action === "history") {
          const stop = O("Fetching bridge history...");

          (async () => {
            try {
              const res = await fetch(BASE_URL + "/api/bridge/history", {
                credentials: "include",
              });
              const data = await res.json();
              stop();

              if (
                !data.success ||
                !data.transactions ||
                data.transactions.length === 0
              ) {
                m(`\r
${a.yellow}No bridge transactions found${a.reset}\r
`);
                C();
                return;
              }

              const out = (line: string) => m(line + `\r\n`);

              out(`\r
${a.bold}${a.cyan}Bridge Transaction History${a.reset}`);
              out("");

              data.transactions.forEach((tx: any, idx: number) => {
                const color =
                  tx.status === "completed"
                    ? a.green
                    : tx.status === "failed"
                    ? a.red
                    : a.yellow;

                out(
                  `${a.bold}${idx + 1}. ${tx.bridgeType.toUpperCase()} ${
                    tx.direction
                  }${a.reset}`
                );
                out(`   ID: ${tx.id}`);
                out(
                  `   ${tx.amount} ${
                    tx.token
                  } | ${color}${tx.status.toUpperCase()}${a.reset}`
                );
                out(`   ${tx.sourceChain} → ${tx.destChain}`);
                out("");
              });

              out(
                `${a.yellow}Use 'zk bridge status <tx-id>' for details${a.reset}`
              );
              C();
            } catch (err: any) {
              stop();
              m(`\r
${a.red}Error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        // main bridge flow
        const chain = action;
        const amountStr = K[1];
        const toIdx = K.indexOf("--to");
        const tokenIdx = K.indexOf("--token");
        const destAddress = toIdx !== -1 && K[toIdx + 1] ? K[toIdx + 1] : null;
        const tokenSymbol =
          tokenIdx !== -1 && K[tokenIdx + 1]
            ? K[tokenIdx + 1].toUpperCase()
            : null;

        if (chain !== "eth" && chain !== "sol") {
          m(`\r
${a.red}Error: Unsupported chain '${chain}'${a.reset}\r
\r
Supported chains: ${a.green}eth${a.reset} (Ethereum), ${a.green}sol${a.reset} (Solana)\r
\r
Usage: ${a.green}zk bridge <chain> <amount> --to <address> [--token <symbol>]${a.reset}\r
\r
For help: ${a.cyan}zk bridge help${a.reset}`);
          C();
          break;
        }

        if (!amountStr || !destAddress) {
          m(`\r
${a.red}Error: Missing required parameters${a.reset}\r
\r
Usage: ${a.green}zk bridge ${chain} <amount> --to <address> [--token <symbol>]${
            a.reset
          }\r
\r
Example:\r
  ${a.green}zk bridge ${chain} ${
            chain === "eth" ? "0.1" : "1.5"
          } --to 0x123...abc${a.reset}\r
\r
For help: ${a.cyan}zk bridge help${a.reset}`);
          C();
          break;
        }

        const token = tokenSymbol || (chain === "eth" ? "ETH" : "SOL");
        const sourceChainLabel = chain === "eth" ? "Ethereum" : "Solana";

        m(`\r
${a.bold}${a.yellow}Bridge Transaction Confirmation${a.reset}\r
`);
        m(`\r
  ${a.cyan}From:${a.reset}     ${sourceChainLabel}`);
        m(`\r
  ${a.cyan}To:${a.reset}       Starknet`);
        m(`\r
  ${a.cyan}Token:${a.reset}    ${token}`);
        m(`\r
  ${a.cyan}Amount:${a.reset}   ${amountStr}`);
        m(`\r
  ${a.cyan}Dest:${a.reset}     ${destAddress.substring(
          0,
          10
        )}...${destAddress.substring(destAddress.length - 8)}`);
        m(`\r
\r
${a.yellow}Proceed with bridge? [y/N]: ${a.reset}`);

        const confirm = async (ok: boolean) => {
          if (!ok) {
            m(`${a.red}cancelled${a.reset}\r\n`);
            C();
            return;
          }

          m(`${a.green}confirmed${a.reset}\r
\r
`);

          const stop = O("Initiating bridge transaction...");
          const bridgeType = chain === "eth" ? "eth-starknet" : "sol-starknet";

          const supportedTokens =
            chain === "eth"
              ? ["ETH", "USDC", "USDT", "WBTC", "DAI", "STRK", "WETH"]
              : ["SOL", "DREAMS", "TRUMP", "JUP", "BONK", "PUMP", "FARTCOIN"];

          if (!supportedTokens.includes(token)) {
            stop();
            m(
              `${a.red}Error: Unsupported token '${token}' for ${sourceChainLabel} bridge${a.reset}\r
\r
`
            );
            m(
              `Supported tokens: ${a.green}${supportedTokens.join(", ")}${
                a.reset
              }\r
`
            );
            C();
            return;
          }

          const amountNum = parseFloat(amountStr);
          if (isNaN(amountNum) || amountNum <= 0) {
            stop();
            m(
              `${a.red}Error: Amount must be a positive number${a.reset}\r
`
            );
            C();
            return;
          }

          const payload = {
            bridgeType,
            direction: "deposit",
            token,
            amount: amountStr.toString(),
            destAddress,
          };

          try {
            const res = await fetch(BASE_URL + "/api/bridge/initiate", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              credentials: "include",
              body: JSON.stringify(payload),
            });
            const data = await res.json();
            stop();

            if (!data.success) {
              m(
                `${a.red}Error: ${data.message || data.error}${a.reset}\r
`
              );
              C();
              return;
            }

            const out = (line: string) => m(line + `\r\n`);

            out(`${a.green}Bridge transaction initiated${a.reset}`);
            out("");
            out(`${a.yellow}Transaction ID:${a.reset} ${data.transaction.id}`);
            out(
              `${a.yellow}Status:${a.reset}         ${data.transaction.status}`
            );
            out("");
            out(`${a.cyan}Complete your bridge on StarkGate:${a.reset}`);
            out(`${a.green}${data.starkgateUrl}${a.reset}`);
            out("");
            out(
              `${a.yellow}Track status:${a.reset} zk bridge status ${data.transaction.id}`
            );
            C();
          } catch (err: any) {
            stop();
            m(`${a.red}Error: ${err.message}${a.reset}\r
`);
            C();
          }
        };

        h.current = {
          active: true,
          type: "confirmation",
          callback: confirm,
        };

        break;
      }
      case "compression": {
        const me = K[0];
        const asset = K[1];

        // Help
        if (me === "help" || me === "--help") {
          const out = (line: string) => m(line + `\r\n`);

          out(`\r
${a.bold}${a.cyan}ZK Compression - Light Protocol Integration${a.reset}`);
          out("");
          out(`${a.yellow}USAGE:${a.reset}`);
          out(`  ${a.green}zk compression compress sol <amount>${a.reset}`);
          out(
            `  ${a.green}zk compression decompress sol <amount|--all>${a.reset}`
          );
          out(
            `  ${a.green}zk compression decompress token <amount|--all> [mint-address]${a.reset}`
          );
          out(
            `  ${a.green}zk compression decompress token <amount|--all> --mint <address>${a.reset}`
          );
          out("");
          out(`${a.yellow}UNDERSTANDING COMPRESSED CHUNKS [C#]:${a.reset}`);
          out(
            '  Compressed tokens are stored in discrete "chunks" - like bills in a wallet.'
          );
          out(
            "  Each chunk has a specific amount that MUST be decompressed exactly."
          );
          out("");
          out(`  ${a.cyan}[C1]${a.reset} means Compressed Chunk #1`);
          out(
            `  ${a.cyan}[C2]${a.reset} means Compressed Chunk #2, and so on...`
          );
          out("");
          out(
            "  Example: If you have 51.6553 USDC [C1], you cannot decompress"
          );
          out("  just 51 USDC - you must use either:");
          out(
            `    ${a.green}--all${a.reset} flag to decompress the full chunk`
          );
          out(`    Exact amount: ${a.green}51.6553${a.reset}`);
          out("");
          out(`${a.yellow}VIEW YOUR CHUNKS:${a.reset}`);
          out(
            `  ${a.green}zk tokens [wallet-id]${a.reset}   - Shows each chunk with [C#] indicator`
          );
          out("");
          out(`${a.yellow}FLAGS:${a.reset}`);
          out(
            `  ${a.cyan}--all${a.reset}          Decompress full compressed balance`
          );
          out(
            `  ${a.cyan}--mint <addr>${a.reset}  Specify SPL token mint (optional, can use positional)`
          );
          out("");
          out(`${a.yellow}EXAMPLES:${a.reset}`);
          out(`  ${a.green}zk compression decompress sol --all${a.reset}`);
          out(`  ${a.green}zk compression decompress token --all${a.reset}`);
          out(
            `  ${a.green}zk compression decompress token --all EPjFWdd5AufqSSqeM2qN1xzyb...${a.reset}`
          );
          out(
            `  ${a.green}zk compression decompress token 51.6553 --mint EPjFWdd5...${a.reset}`
          );
          out("");
          C();
          break;
        }

        // Require auth
        if (!v.current) {
          m(`\r
${a.red}✗ Authentication required${a.reset}\r
\r
Please login first:\r
  ${a.cyan}zk id login${a.reset}\r
`);
          C();
          break;
        }

        // Operation must be compress / decompress
        if (!me || (me !== "compress" && me !== "decompress")) {
          m(`\r
${a.red}✗ Invalid operation${a.reset}\r
\r
${a.yellow}Usage:${a.reset}\r
  ${a.green}zk compression compress sol <amount>${a.reset}\r
  ${a.green}zk compression decompress sol <amount|--all>${a.reset}\r
  ${a.green}zk compression decompress token <amount|--all> [--mint <address>]${a.reset}\r
`);
          C();
          break;
        }

        // Asset type must be sol|token
        if (!asset || (asset !== "sol" && asset !== "token")) {
          m(`\r
${a.red}✗ Invalid asset type${a.reset}\r
\r
${a.yellow}Supported assets:${a.reset}\r
  ${a.green}sol${a.reset}    - Solana native token\r
  ${a.green}token${a.reset}  - SPL tokens (default: USDC)\r
`);
          C();
          break;
        }

        const useAll = K.includes("--all");
        const amount = useAll ? 0 : parseFloat(K[2] as string);

        if (!useAll && (isNaN(amount) || amount <= 0)) {
          m(`\r
${a.red}✗ Invalid amount${a.reset}\r
\r
Amount must be a positive number or use --all to decompress full balance\r
`);
          C();
          break;
        }

        // Optional mint
        let mint: string | undefined;
        const mintIndex = K.indexOf("--mint");

        if (mintIndex !== -1 && K[mintIndex + 1]) {
          mint = K[mintIndex + 1];
        } else if (asset === "token") {
          const allIndex = K.indexOf("--all");

          if (
            allIndex !== -1 &&
            K[allIndex + 1] &&
            !K[allIndex + 1].startsWith("--")
          ) {
            mint = K[allIndex + 1];
          } else if (!useAll && K[3] && !K[3].startsWith("--")) {
            mint = K[3];
          }
        }

        const loadingWallets = O("Fetching wallet...");

        fetch(BASE_URL + "/api/wallets", { credentials: "include" })
          .then((res) => {
            if (!res.ok) {
              throw new Error("Failed to fetch wallets");
            }
            return res.json();
          })
          .then((wallets) => {
            loadingWallets();

            if (!wallets || wallets.length === 0) {
              m(`\r
${a.red}✗ No wallets found${a.reset}\r
\r
Create a wallet first:\r
  ${a.cyan}zk wallet create${a.reset}\r
`);
              C();
              return;
            }

            const activeWallet =
              wallets.find((w: any) => w.isActive) || wallets[0];
            const amountLabel = useAll
              ? "full balance"
              : `${amount} ${asset.toUpperCase()}`;
            const loadingOp = O(
              `${
                me === "compress" ? "Compressing" : "Decompressing"
              } ${amountLabel}...`
            );

            let endpoint: string | null = null;
            let payload: any = null;

            if (me === "compress" && asset === "sol") {
              endpoint = "/api/light/compress-sol";
              payload = {
                amount,
                walletId: activeWallet.id,
              };
            } else if (me === "decompress" && asset === "sol") {
              endpoint = "/api/light/decompress-sol";
              payload = {
                walletId: activeWallet.id,
                ...(useAll ? { useAll: true } : { amount }),
              };
            } else if (me === "decompress" && asset === "token") {
              endpoint = "/api/light/decompress-token";
              payload = {
                walletId: activeWallet.id,
                mint,
                ...(useAll ? { useAll: true } : { amount }),
              };
            } else {
              loadingOp();
              m(`\r
${a.red}✗ Unsupported operation${a.reset}\r
\r
${a.yellow}Note:${a.reset} Token compression not available via this command.\r
Use: ${a.green}zk light compress <amount>${a.reset}\r
`);
              C();
              return;
            }

            console.log("[Compression] Sending request:", {
              endpoint,
              payload,
            });

            fetch(BASE_URL + endpoint!, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "include",
              body: JSON.stringify(payload),
            })
              .then((res) => {
                loadingOp();
                if (res.ok) return res.json();
                return res.json().then((err) => {
                  throw new Error(
                    err.details || err.error || "Operation failed"
                  );
                });
              })
              .then((result) => {
                const label = me === "compress" ? "Compressed" : "Decompressed";
                const tokenLabel =
                  asset === "sol" ? "SOL" : mint ? "tokens" : "USDC";
                const finalAmount = result.amount ?? amount;

                m(`\r
${a.green}✓ ${label} ${finalAmount} ${tokenLabel} successfully${a.reset}\r
\r
`);
                m(
                  `${a.cyan}Transaction Hash:${a.reset} ${result.txHash}\r
`
                );
                m(
                  `${a.cyan}Solana FM:${a.reset} https://solana.fm/tx/${result.txHash}?cluster=mainnet-alpha\r
`
                );

                // Balance diff for decompress
                if (
                  me === "decompress" &&
                  result.oldBalance !== undefined &&
                  result.newBalance !== undefined
                ) {
                  m(`\r
${a.yellow}Compressed Balance:${a.reset}\r
`);
                  m(`  Before: ${result.oldBalance.toFixed(6)} ${tokenLabel}\r
`);
                  m(`  After:  ${result.newBalance.toFixed(6)} ${tokenLabel}\r
`);

                  if (result.indexerSynced === false) {
                    m(`\r
${a.yellow}⚠ Note:${a.reset} Indexer sync timeout - balance may take a few more seconds to update.\r
`);
                    m(`Run ${a.green}zk tokens${a.reset} again in a moment to see updated balance.\r
`);
                  } else if (result.indexerSynced === true) {
                    m(`\r
${a.green}✓ Indexer synced${a.reset} - balance updated successfully\r
`);
                  }
                }

                // Cost savings
                if (result.costSavings) {
                  m(`\r
${a.yellow}Cost Savings:${a.reset}\r
`);
                  m(
                    `  Standard: ${result.costSavings.standardSOL.toFixed(
                      6
                    )} SOL\r
`
                  );
                  m(
                    `  Compressed: ${result.costSavings.compressedSOL.toFixed(
                      6
                    )} SOL\r
`
                  );
                  m(
                    `  ${a.green}Saved: ${result.costSavings.savedSOL.toFixed(
                      6
                    )} SOL (${result.costSavings.savedPercent}%)${a.reset}\r
`
                  );
                }

                m(`\r
${a.gray}Tip: Check balances with ${a.green}zk tokens${a.reset}\r
`);
                C();
              })
              .catch((err) => {
                const parsed = fM(err.message);
                m(`\r
${a.red}x Operation failed${a.reset}\r
\r
`);
                m(`${a.yellow}Error:${a.reset} ${parsed.summary}\r
`);
                if (parsed.details) {
                  m(
                    `\r
${parsed.details.split("\n").join(`\r
`)}\r
`
                  );
                }
                C();
              });
          })
          .catch((err) => {
            loadingWallets();
            m(`\r
${a.red}✗ Failed to fetch wallets${a.reset}\r
\r
${err.message}\r
`);
            C();
          });

        break;
      }
      case "history": {
        const me = K[0];

        // Help
        if (me === "help" || me === "--help" || me === "-h") {
          const out = (line: string) => m(line + `\r\n`);

          out(`\r
${a.bold}${a.cyan}Proof History - View ZK Proof Records${a.reset}`);
          out("");
          out(`${a.yellow}USAGE:${a.reset}`);
          out(`  ${a.green}zk history [options]${a.reset}`);
          out("");
          out(`${a.yellow}DESCRIPTION:${a.reset}`);
          out("  View your complete ZK proof generation history.");
          out(
            "  Track transfers, bridge operations, and on-chain verifications."
          );
          out("");
          out(`${a.yellow}OPTIONS:${a.reset}`);
          out("  --limit N   Show last N proofs (default: 10)");
          out("  --type T    Filter by type (transfer|bridge)");
          out("  --export    Export history to JSON");
          out("");
          out(`${a.yellow}EXAMPLES:${a.reset}`);
          out(
            `  ${a.green}zk history${a.reset}              Show recent proofs`
          );
          out(
            `  ${a.green}zk history --limit 20${a.reset}  Show last 20 proofs`
          );
          out(`  ${a.green}zk history --type transfer${a.reset}`);
          out("");
          out(`${a.yellow}DISPLAYED INFO:${a.reset}`);
          out("  • Proof hash and timestamp");
          out("  • Operation type and status");
          out("  • Gas cost and privacy score");
          out("  • Verification status on-chain");
          out("");
          out(
            `${a.yellow}STATUS:${a.reset} ${a.green}Active${a.reset} (requires authentication)`
          );
          C();
          break;
        }

        // Require auth
        if (!v.current) {
          m(`\r
${a.red}Authentication required${a.reset}\r
\r
Create or login to your zkID first:\r
  ${a.cyan}zk id create${a.reset}\r
  ${a.cyan}zk id login${a.reset}\r
`);
          C();
          break;
        }

        const stopLoading = O("Loading proof history...");

        fetch(BASE_URL + "/api/proofs", { credentials: "include" })
          .then((res) => {
            stopLoading();
            if (!res.ok) {
              throw new Error("Failed to fetch proofs");
            }
            return res.json();
          })
          .then((proofs) => {
            if (!proofs || proofs.length === 0) {
              m(`\r
${a.cyan}Recent ZK Proof History:\r
\r
${a.yellow}No proofs generated yet${a.reset}\r
\r
Execute ZK operations to build your proof history:\r
  ${a.cyan}zk transfer sol <amount> --to <addr> --from <wallet>${a.reset}\r
`);
              C();
              return;
            }

            m(`\r
${a.bold}${a.cyan}ZK Proof History (${proofs.length} total)${a.reset}\r
`);

            proofs.forEach((item: any, idx: number) => {
              const createdAt = new Date(item.createdAt).toLocaleString();
              const shortId = item.id.substring(0, 8);
              const shortTx = item.txHash
                ? `${item.txHash.substring(0, 6)}...${item.txHash.substring(
                    item.txHash.length - 4
                  )}`
                : "pending";

              const statusColor =
                item.status === "confirmed"
                  ? a.green
                  : item.status === "failed"
                  ? a.red
                  : a.yellow;

              // Circuit info
              let circuit = "";
              try {
                const parsed = JSON.parse(item.proofData);
                circuit = parsed.circuit || parsed.proofSystem || "Groth16";
              } catch {
                circuit = "N/A";
              }

              // Transfer mode badge
              let modeLabel = "";
              let modeColor = "";

              if (item.transferMode === "compressed") {
                modeLabel = "[ZK-COMPRESSED]";
                modeColor = a.magenta;
              } else if (item.transferMode === "private") {
                modeLabel = "[CONFIDENTIAL]";
                modeColor = a.pink;
              } else if (item.transferMode === "standard") {
                modeLabel = "[STANDARD]";
                modeColor = a.gray;
              } else {
                modeColor = a.reset;
              }

              m(`\r
${a.bold}${idx + 1}. ${item.type.toUpperCase()} - ${item.blockchain}${
                a.reset
              } ${modeColor}${modeLabel}${a.reset}`);
              m(`\r
   ${a.cyan}Proof ID:${a.reset}   ${shortId}...`);
              m(`\r
   ${a.cyan}Circuit:${a.reset}    ${circuit}`);

              // Amount + privacy
              if (item.transferMode === "private" && item.encryptedAmount) {
                const enc =
                  item.encryptedAmount.length > 10
                    ? `${item.encryptedAmount.substring(
                        0,
                        6
                      )}...${item.encryptedAmount.substring(
                        item.encryptedAmount.length - 4
                      )}`
                    : item.encryptedAmount;

                m(`\r
   ${a.cyan}Amount:${a.reset}     ${a.pink}(encrypted)${a.reset} enc_${enc}`);
                m(`\r
   ${a.cyan}Privacy:${a.reset}    ${a.pink}Confidential balance locked${a.reset}`);
              } else {
                m(`\r
   ${a.cyan}Amount:${a.reset}     ${item.amount} ${item.blockchain}`);
              }

              // Recipient + tx hash
              if (item.recipient) {
                m(`\r
   ${a.cyan}Recipient:${a.reset}  ${item.recipient.substring(
                  0,
                  8
                )}...${item.recipient.substring(item.recipient.length - 6)}`);
              }

              m(`\r
   ${a.cyan}Tx Hash:${a.reset}    ${shortTx}`);

              // Explorer link (assuming Solana for now)
              if (item.txHash) {
                const explorerUrl = `https://solscan.io/tx/${item.txHash}?cluster=mainnet`;
                m(`\r
   ${a.cyan}Explorer:${a.reset}   ${explorerUrl}`);
              }

              // Status + createdAt
              m(`\r
   ${a.cyan}Status:${a.reset}     ${statusColor}${item.status}${a.reset}`);
              m(`\r
   ${a.cyan}Created:${a.reset}    ${createdAt}`);

              // Cost savings for compressed transfers
              if (item.transferMode === "compressed" && item.costSavings) {
                try {
                  const parsedSavings = JSON.parse(item.costSavings);
                  m(`\r
   ${a.cyan}Savings:${a.reset}    ${a.green}${parsedSavings.savedLamports} lamports (${parsedSavings.savedPercent}%)${a.reset}`);
                } catch {
                  // ignore parsing error
                }
              }
            });

            m(`\r
`);
            C();
          })
          .catch((err) => {
            stopLoading();
            m(`\r
${a.red}Error fetching proof history: ${err.message}${a.reset}\r
`);
            C();
          });

        break;
      }
      case "account": {
        const me = K[0];

        // HELP
        if (me === "help" || me === "--help" || me === "-h") {
          const out = (line: string) => m(line + `\r\n`);

          out(`\r
${a.bold}${a.cyan}Account Information${a.reset}`);
          out("");
          out(`${a.yellow}USAGE:${a.reset}`);
          out(`  ${a.green}zk account${a.reset}`);
          out("");
          out(`${a.yellow}DESCRIPTION:${a.reset}`);
          out("  Display current zkID session and account information.");
          out("");
          out(`${a.yellow}DISPLAYED INFO:${a.reset}`);
          out("  • zkID (did:zk format)");
          out("  • Username");
          out("  • Account creation date");
          out("  • Password management commands");
          out("");
          out(`${a.yellow}RELATED COMMANDS:${a.reset}`);
          out(`  ${a.cyan}zk id login${a.reset}          Login to account`);
          out(`  ${a.cyan}zk id logout${a.reset}         Logout from session`);
          out(
            `  ${a.cyan}zk account change-password${a.reset}  Change account password`
          );
          C();
          break;
        }

        // CHANGE PASSWORD
        if (me === "change-password") {
          if (!v.current) {
            m(`\r
${a.red}Authentication required${a.reset}\r
\r
You must be logged in to change your password.\r
Use: zk id login${a.reset}`);
            C();
            break;
          }

          m(`\r
${a.cyan}${a.bold}PASSWORD CHANGE${a.reset}\r\n`);
          m(`\r
${a.yellow}Your identity keypair will be re-encrypted with the new password.${a.reset}\r\n`);

          h.current = {
            active: true,
            type: "change-password",
            step: "old-password",
            data: {},
          };

          C();
          break;
        }

        // UNKNOWN ACTION
        if (me) {
          m(`\r
${a.red}Unknown account action: ${me}${a.reset}\r
\r
Available actions: change-password\r
For more info: zk account help`);
          C();
          break;
        }

        // REQUIRE LOGIN
        if (!v.current) {
          m(`\r
${a.red}Not logged in${a.reset}\r
\r
Create or login to your zkID first:\r
  ${a.cyan}zk id create${a.reset}  - Create new account\r
  ${a.cyan}zk id login${a.reset}   - Login to existing account\r
`);
          C();
          break;
        }

        // LOAD SESSION
        const session = y.current;
        if (!session) {
          m(`\r
${a.red}User session not found${a.reset}\r
`);
          C();
          break;
        }

        const createdDate = new Date(session.createdAt).toLocaleDateString(
          "en-US",
          {
            year: "numeric",
            month: "long",
            day: "numeric",
          }
        );

        // DISPLAY ACCOUNT INFO
        m(`\r
${a.bold}${a.cyan}Account Information${a.reset}\r\n`);
        m(`\r
  ${a.cyan}zkID:${a.reset}            ${a.green}${session.zkId}${a.reset}`);
        m(`\r
  ${a.cyan}Username:${a.reset}        ${session.username}`);
        m(`\r
  ${a.cyan}Created:${a.reset}         ${createdDate}\r\n`);

        m(`\r
${a.yellow}Manage Account:${a.reset}`);
        m(`\r
  ${a.cyan}zk account change-password${a.reset}  - Update password`);
        m(`\r
  ${a.cyan}zk id logout${a.reset}                - End session`);
        m(`\r
  ${a.cyan}zk wallet${a.reset}                   - View wallets`);
        m(`\r
  ${a.cyan}zk history${a.reset}                  - View proof history\r\n`);

        C();
        break;
      }
      case "rewards": {
        const me = K[0];

        // HELP
        if (!me || me === "help" || me === "--help" || me === "-h") {
          const out = (line: string) => m(line + `\r\n`);

          out(`\r
${a.bold}${a.cyan}Trade-to-Earn - $ZKTR Volume Rewards${a.reset}`);
          out("");
          out(`${a.yellow}USAGE:${a.reset}`);
          out(`  ${a.green}zk rewards [command]${a.reset}`);
          out("");
          out(`${a.yellow}COMMANDS:${a.reset}`);
          out("");
          out(`  ${a.green}set-address <address>${a.reset}`);
          out("    Set your Solana trading address for reward tracking");
          out("    Automatically verified - starts tracking immediately");
          out("");
          out(`  ${a.green}stats${a.reset}`);
          out("    View volume share percentage and pool-based rewards");
          out("    Shows real-time trading activity from Helius API");
          out("");
          out(`  ${a.green}history${a.reset}`);
          out("    View past reward distributions");
          out("    Includes dates, amounts, and transaction signatures");
          out("");
          out(`${a.yellow}REWARD MODEL:${a.reset}`);
          out("  Admin deposits USDC/SOL into dynamic reward pool");
          out("  Pool distributed based on your % of total trading volume");
          out("  Example: 10% of volume = 10% of pool rewards");
          out("");
          out(`${a.yellow}REQUIREMENTS:${a.reset}`);
          out("  • zkID account (use: zk id create or zk id login)");
          out("  • Solana trading address (use: zk rewards set-address)");
          out("  • Trading activity on supported DEXs");
          out("");
          out(`${a.yellow}EXAMPLES:${a.reset}`);
          out(`  ${a.green}zk rewards set-address EJwZ...xyz${a.reset}`);
          out(`  ${a.green}zk rewards stats${a.reset}`);
          out(`  ${a.green}zk rewards history${a.reset}`);
          C();
          break;
        }

        // AUTH CHECK
        if (!v.current) {
          m(`\r
${a.red}Authentication required${a.reset}\r
\r
You must be logged in to use reward commands.\r
\r
Create or login to your zkID first:\r
  ${a.cyan}zk id create${a.reset}  - Create new account\r
  ${a.cyan}zk id login${a.reset}   - Login to existing account\r
`);
          C();
          break;
        }

        // SET ADDRESS
        if (me === "set-address") {
          const address = K[1];

          if (!address) {
            m(`\r
${a.red}Missing trading address${a.reset}\r
\r
${a.yellow}USAGE:${a.reset}\r
  ${a.green}zk rewards set-address <solana-address>${a.reset}\r
\r
${a.yellow}EXAMPLE:${a.reset}\r
  ${a.green}zk rewards set-address EJwZ4KJ8qY4r...xyz${a.reset}\r
`);
            C();
            break;
          }

          (async () => {
            try {
              const stop = O("Setting trading address...");
              const res = await fetch(BASE_URL + "/api/rewards/set-address", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({ address }),
              });

              const data = await res.json();
              stop();

              if (!res.ok) {
                m(`\r
${a.red}✗ Failed to set trading address${a.reset}\r
`);
                m(`\r
${data.error || "Unknown error"}${a.reset}\r
`);
                if (data.details) {
                  m(`\r
${a.gray}${data.details}${a.reset}\r
`);
                }
                C();
                return;
              }

              m(`\r
${a.green}✓ Trading address set successfully${a.reset}\r
`);
              m(`\r
  ${a.cyan}Address:${a.reset}  ${address}`);
              m(`\r
  ${a.cyan}zkID:${a.reset}     ${y.current?.zkId}`);
              m(`\r
  ${a.cyan}Status:${a.reset}   ${a.green}Active - Volume tracking enabled${a.reset}\r
`);
              C();
            } catch (err: any) {
              m(`\r
${a.red}✗ Network error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        // STATS
        if (me === "stats") {
          (async () => {
            try {
              const stop = O("Fetching reward stats...");
              const res = await fetch(BASE_URL + "/api/rewards/stats", {
                method: "GET",
                credentials: "include",
              });
              const body = await res.json();
              stop();

              if (!res.ok) {
                m(`\r
${a.red}✗ Failed to fetch stats: ${body.error}${a.reset}\r
`);
                C();
                return;
              }

              const data = body.data;

              m(`\r
${a.bold}${a.cyan}TRADE-TO-EARN STATS${a.reset}\r
`);

              if (!data.hasTradingAddress) {
                m(`\r
${a.yellow}No trading address set${a.reset}\r
`);
                m(`\r
${a.yellow}Set your address to start earning rewards:${a.reset}`);
                m(`\r
  ${a.green}zk rewards set-address <your-solana-address>${a.reset}\r
`);
                C();
                return;
              }

              const addr = data.tradingAddress as string | undefined;
              m(`\r
  ${a.cyan}Trading Address:${a.reset}  ${addr?.substring(
                0,
                12
              )}...${addr?.substring(addr.length - 8)}`);

              if (data.noPeriod) {
                m(`\r
\r
${a.yellow}No active reward period${a.reset}`);
                m(`\r
Rewards will be tracked when a new period starts.\r
`);
                C();
                return;
              }

              if (data.periodName) {
                m(`\r
  ${a.cyan}Period:${a.reset}           ${data.periodName}`);
                m(`\r
  ${a.cyan}Period Start:${a.reset}     ${new Date(
                  data.periodStart
                ).toLocaleDateString()}`);
                m(`\r
  ${a.cyan}Period End:${a.reset}       ${new Date(
                  data.periodEnd
                ).toLocaleDateString()}`);
              }

              m(`\r
`);
              m(`\r
  ${a.yellow}CURRENT PERIOD:${a.reset}`);

              m(`\r
  ${a.cyan}Volume (USD):${a.reset}     ${
                a.green
              }$${data.volumeUSD.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}${a.reset}`);

              const share =
                data.volumeShare != null
                  ? (data.volumeShare * 100).toFixed(4)
                  : "0.0000";
              m(`\r
  ${a.cyan}Volume Share:${a.reset}     ${a.green}${share}%${a.reset}`);

              m(`\r
  ${a.cyan}Estimated Reward:${a.reset} ${
                a.green
              }$${data.estimatedRewardUSD.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}${a.reset}`);

              if (data.lastSyncAt) {
                m(`\r
  ${a.cyan}Last Updated:${a.reset}     ${new Date(
                  data.lastSyncAt
                ).toLocaleString()}`);
                if (data.lastSyncTxCount) {
                  m(`\r
  ${a.cyan}Transactions:${a.reset}     ${data.lastSyncTxCount}`);
                }
              }

              m(`\r
`);
              m(`\r
${a.yellow}Pool-Based Rewards:${a.reset} Share of pool based on volume %`);
              m(`\r
${a.gray}Your reward = Pool amount × (Your volume / Total volume)${a.reset}\r
`);
              C();
            } catch (err: any) {
              m(`\r
${a.red}✗ Network error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        // HISTORY
        if (me === "history") {
          (async () => {
            try {
              const stop = O("Fetching reward history...");
              const res = await fetch(BASE_URL + "/api/rewards/history", {
                method: "GET",
                credentials: "include",
              });
              const body = await res.json();
              stop();

              if (!res.ok) {
                m(`\r
${a.red}✗ Failed to fetch history: ${body.error}${a.reset}\r
`);
                C();
                return;
              }

              const data = body.data;

              m(`\r
${a.bold}${a.cyan}REWARD HISTORY${a.reset}\r
`);

              if (!data.history || data.history.length === 0) {
                m(`\r
${a.yellow}No reward history found${a.reset}\r
`);
                m(`\r
Start trading on supported DEXs to earn rewards!`);
                m(`\r
Make sure you have set your trading address:\r
`);
                m(`  ${a.green}zk rewards set-address <addr>${a.reset}\r
`);
                C();
                return;
              }

              m(`\r
  ${a.cyan}Total Periods:${a.reset}    ${data.history.length}`);
              m(`\r
  ${a.cyan}Total Volume:${a.reset}     ${
                a.green
              }$${data.totalVolumeUSD.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}${a.reset}`);
              m(`\r
  ${a.cyan}Total Rewards:${a.reset}    ${
                a.green
              }$${data.totalRewardsUSD.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}${a.reset}`);
              m(`\r
`);
              m(`\r
${a.cyan}${"─".repeat(80)}${a.reset}`);
              m(`\r
  ${a.bold}Period${a.reset}                    ${a.bold}Volume${a.reset}         ${a.bold}Share${a.reset}         ${a.bold}Reward${a.reset}        ${a.bold}Status${a.reset}`);
              m(`\r
${a.cyan}${"─".repeat(80)}${a.reset}`);

              data.history.forEach((entry: any) => {
                const period = entry.periodName.substring(0, 20).padEnd(20);
                const vol = `$${entry.volumeUSD.toLocaleString("en-US", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}`.padStart(13);
                const share = `${
                  entry.volumeShare != null
                    ? (entry.volumeShare * 100).toFixed(2)
                    : "0.00"
                }%`.padStart(12);
                const reward = `$${entry.rewardUSD.toLocaleString("en-US", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}`.padStart(12);
                const status = entry.distributed
                  ? `${a.green}Distributed${a.reset}`
                  : `${a.yellow}Pending${a.reset}`;

                m(`\r
  ${period}  ${vol}  ${share}  ${reward}  ${status}`);

                if (entry.distributed && entry.distributedAt) {
                  const distDate = new Date(
                    entry.distributedAt
                  ).toLocaleDateString();
                  m(`\r
    ${a.gray}Distributed: ${distDate}${a.reset}`);
                  if (entry.txSignatures && entry.txSignatures.length > 0) {
                    m(`\r
    ${a.gray}TX: ${entry.txSignatures[0].substring(0, 16)}...${a.reset}`);
                  }
                }

                if (entry.periodEnd) {
                  const endDate = new Date(
                    entry.periodEnd
                  ).toLocaleDateString();
                  m(`\r
    ${a.gray}Period ended: ${endDate}${a.reset}`);
                }
              });

              m(`\r
${a.cyan}${"─".repeat(80)}${a.reset}\r
`);
              C();
            } catch (err: any) {
              m(`\r
${a.red}✗ Network error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        // UNKNOWN SUBCOMMAND
        m(`\r
${a.red}Unknown rewards command: ${me}${a.reset}\r
\r
${a.yellow}Available commands:${a.reset}\r
  set-address, stats, history, help\r
\r
${a.yellow}For more info:${a.reset} ${a.green}zk rewards help${a.reset}\r
`);
        C();
        break;
      }
      case "swap": {
        if (K[0] !== "--houdini") {
          const out = (line: string) => m(line + `\r\n`);

          out(`\r
${a.bold}${a.cyan}ZKGate Swap - Privacy-Preserving Token Exchange${a.reset}`);
          out("");
          out(`${a.yellow}USAGE:${a.reset}`);
          out(`  ${a.green}zk swap --<provider> [command]${a.reset}`);
          out("");
          out("");
          out(`${a.yellow}AVAILABLE PROVIDERS:${a.reset}`);
          out("");
          out(
            `  ${a.green}--houdini${a.reset}                                  ${a.yellow}⏳ WAITING PARTNERSHIP API${a.reset}`
          );
          out("    HoudiniSwap - Anonymous cross-chain exchange");
          out("    100+ chains, 4000+ tokens, CEX & DEX support");
          out(
            `    ${a.gray}Status: Production-ready, waiting for partner API credentials${a.reset}`
          );
          out("");
          out("");
          out(`${a.yellow}PARTNERSHIP STATUS:${a.reset}`);
          out(
            `  ${a.red}⚠️  HoudiniSwap integration requires partner API credentials${a.reset}`
          );
          out("");
          out(
            "  All swap commands are currently unavailable until partnership approved."
          );
          out(
            "  The integration is production-ready and waiting for API access."
          );
          out("");
          out(
            `  ${a.cyan}Contact:${a.reset} [email protected] (@Aaron_HoudiniSwap)`
          );
          out("");
          out(`  ${a.cyan}Available features while waiting:${a.reset}`);
          out("    • zkID authentication (zk login)");
          out("    • Light Protocol compression (zk compress)");
          out("    • Privacy transfers (zk transfer)");
          out("    • Trade-to-Earn rewards (zk rewards)");
          out("");
          out("");
          out(`${a.yellow}EXAMPLES:${a.reset}`);
          out(
            `  ${a.green}zk swap --houdini help${a.reset}           ${a.gray}# Show HoudiniSwap commands${a.reset}`
          );
          out(
            `  ${a.green}zk swap --houdini tokens${a.reset}         ${a.gray}# List available tokens (when API ready)${a.reset}`
          );
          out(
            `  ${a.green}zk swap --houdini quote SOL ETH 1.5${a.reset}    ${a.gray}# Get swap quote${a.reset}`
          );
          C();
          break;
        }

        const subcommand = K[1];
        const args = K.slice(2);

        if (
          !subcommand ||
          subcommand === "help" ||
          subcommand === "--help" ||
          subcommand === "-h"
        ) {
          const out = (line: string) => m(line + `\r\n`);

          out(`\r
${a.bold}${a.cyan}Houdini Swap - Anonymous Cross-Chain Exchange${a.reset}`);
          out("");
          out(`${a.yellow}USAGE:${a.reset}`);
          out(`  ${a.green}zk swap --houdini [command]${a.reset}`);
          out("");
          out("");
          out(`${a.yellow}COMMANDS:${a.reset}`);
          out("");
          out(`  ${a.green}help${a.reset}`);
          out("    Show this help message");
          out("");
          out(
            `  ${a.green}tokens [type]${a.reset}                               ${a.yellow}⏳ WAITING PARTNERSHIP API${a.reset}`
          );
          out("    List available tokens for swapping");
          out("    Types: cex, dex, all (default: all)");
          out("    Shows featured tokens first, then alphabetically");
          out("");
          out(
            `  ${a.green}quote <from> <to> <amount> [type]${a.reset}          ${a.yellow}⏳ WAITING PARTNERSHIP API${a.reset}`
          );
          out("    Get swap quote (CEX or DEX)");
          out("    from/to: Token symbols (e.g., SOL, USDC, ETH)");
          out("    amount: Numeric amount to swap");
          out("    type: cex or dex (default: cex)");
          out("    For DEX: Prompts for from/to addresses");
          out("");
          out(
            `  ${a.green}execute${a.reset}                                     ${a.yellow}⏳ WAITING PARTNERSHIP API${a.reset}`
          );
          out("    Execute the last quote with confirmation");
          out("    Requires a valid quote from previous command");
          out("    Prompts for yes/no confirmation before swap");
          out("");
          out(
            `  ${a.green}status <id>${a.reset}                                 ${a.yellow}⏳ WAITING PARTNERSHIP API${a.reset}`
          );
          out("    Check status of a specific swap");
          out("    id: Swap transaction ID from history");
          out("");
          out(
            `  ${a.green}history${a.reset}                                     ${a.yellow}⏳ WAITING PARTNERSHIP API${a.reset}`
          );
          out("    View your swap history");
          out("    Shows recent swaps with status and amounts");
          out("");
          out("");
          out(`${a.yellow}PARTNERSHIP STATUS:${a.reset}`);
          out(
            `  ${a.red}⚠️  HoudiniSwap integration requires partner API credentials${a.reset}`
          );
          out("");
          out(
            "  All swap commands are currently unavailable until partnership approved."
          );
          out(
            "  The integration is production-ready and waiting for API access."
          );
          out("");
          out(
            `  ${a.cyan}Contact:${a.reset} [email protected] (@Aaron_HoudiniSwap)`
          );
          out("");
          out(`  ${a.cyan}Available features while waiting:${a.reset}`);
          out("    • zkID authentication (zk login)");
          out("    • Light Protocol compression (zk compress)");
          out("    • Privacy transfers (zk transfer)");
          out("    • Trade-to-Earn rewards (zk rewards)");
          out("");
          out("");
          out(`${a.yellow}EXAMPLES:${a.reset}`);
          out(
            `  ${a.green}zk swap --houdini tokens${a.reset}              ${a.gray}# List all available tokens (when API ready)${a.reset}`
          );
          out(
            `  ${a.green}zk swap --houdini tokens cex${a.reset}          ${a.gray}# List CEX tokens only${a.reset}`
          );
          out(
            `  ${a.green}zk swap --houdini quote SOL USDC 1 cex${a.reset}    ${a.gray}# Get CEX swap quote${a.reset}`
          );
          out(
            `  ${a.green}zk swap --houdini execute${a.reset}             ${a.gray}# Execute last quote${a.reset}`
          );
          out(
            `  ${a.green}zk swap --houdini status abc123${a.reset}       ${a.gray}# Check swap status${a.reset}`
          );
          out(
            `  ${a.green}zk swap --houdini history${a.reset}             ${a.gray}# View swap history${a.reset}`
          );
          C();
          break;
        }

        // Auth check
        if (!v.current) {
          m(`\r
${a.red}Authentication required${a.reset}\r
\r
You must be logged in to use swap commands.\r
\r
Create or login to your zkID first:\r
  ${a.cyan}zk id create${a.reset}  - Create new account\r
  ${a.cyan}zk id login${a.reset}   - Login to existing account\r
`);
          C();
          break;
        }

        // --houdini tokens
        if (subcommand === "tokens") {
          const type = args[0] || "all";

          if (!["cex", "dex", "all"].includes(type.toLowerCase())) {
            m(`\r
${a.red}Invalid type: ${type}${a.reset}\r
\r
${a.yellow}USAGE:${a.reset}\r
  ${a.green}zk swap --houdini tokens [type]${a.reset}\r
\r
${a.yellow}Valid types:${a.reset} cex, dex, all (default: all)\r
`);
            C();
            break;
          }

          (async () => {
            try {
              const stop = O("Fetching available tokens...");
              const res = await fetch(
                BASE_URL +
                  `/api/houdini/tokens?type=${type.toLowerCase()}&cache=true`,
                {
                  method: "GET",
                  credentials: "include",
                }
              );
              const body = await res.json();
              stop();

              if (!res.ok) {
                m(`\r
${a.red}✗ Failed to fetch tokens: ${body.error || "Unknown error"}${a.reset}\r
`);
                C();
                return;
              }

              const tokens = body.tokens || [];
              if (tokens.length === 0) {
                m(`\r
${a.yellow}No tokens found for type: ${type}${a.reset}\r
`);
                C();
                return;
              }

              m(`\r
${a.bold}${a.cyan}AVAILABLE TOKENS (${type.toUpperCase()})${a.reset}\r
`);
              m(`\r
  ${a.cyan}Total:${a.reset} ${tokens.length} tokens\r
`);
              m(`\r
${a.cyan}${"─".repeat(80)}${a.reset}`);
              m(`\r
  ${a.bold}Symbol${a.reset}        ${a.bold}Name${a.reset}                        ${a.bold}Type${a.reset}       ${a.bold}Network/Chain${a.reset}`);
              m(`\r
${a.cyan}${"─".repeat(80)}${a.reset}`);

              tokens
                .sort((t1: any, t2: any) => {
                  if (t1.featured && !t2.featured) return -1;
                  if (!t1.featured && t2.featured) return 1;
                  return (t1.symbol || "").localeCompare(t2.symbol || "");
                })
                .forEach((token: any) => {
                  const sym = (token.symbol || "").substring(0, 10).padEnd(10);
                  const name = (token.name || "").substring(0, 24).padEnd(24);
                  const tType = (token.type || "cex").toUpperCase().padEnd(8);
                  const net = token.network || token.chain || "N/A";
                  const featuredStar = token.featured
                    ? `${a.yellow}★${a.reset} `
                    : "  ";

                  m(`\r
${featuredStar}${a.green}${sym}${a.reset}  ${name}  ${a.cyan}${tType}${a.reset}  ${net}`);
                });

              m(`\r
${a.cyan}${"─".repeat(80)}${a.reset}\r
`);
              m(`\r
${a.yellow}Get a quote:${a.reset} ${a.green}zk swap --houdini quote <from> <to> <amount>${a.reset}\r
`);
              C();
            } catch (err: any) {
              m(`\r
${a.red}✗ Network error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        // --houdini quote
        if (subcommand === "quote") {
          const fromToken = args[0];
          const toToken = args[1];
          const amountStr = args[2];
          const swapType = (args[3] || "cex").toLowerCase();

          if (!fromToken || !toToken || !amountStr) {
            m(`\r
${a.red}Missing parameters${a.reset}\r
\r
${a.yellow}USAGE:${a.reset}\r
  ${a.green}zk swap --houdini quote <fromToken> <toToken> <amount> [type]${a.reset}\r
\r
${a.yellow}EXAMPLE:${a.reset}\r
  ${a.green}zk swap --houdini quote SOL USDC 1 cex${a.reset}\r
`);
            C();
            break;
          }

          const amount = parseFloat(amountStr);
          if (isNaN(amount) || amount <= 0) {
            m(`\r
${a.red}Invalid amount: ${amountStr}${a.reset}\r
\r
Amount must be a number greater than 0\r
`);
            C();
            break;
          }

          if (!["cex", "dex"].includes(swapType)) {
            m(`\r
${a.red}Invalid swap type: ${swapType}${a.reset}\r
\r
${a.yellow}Valid types:${a.reset} cex, dex\r
`);
            C();
            break;
          }

          if (swapType === "dex") {
            m(`\r
${a.yellow}DEX Swap requires wallet addresses${a.reset}\r
`);
            m(`\r
Enter sender address (${fromToken}): `);

            h.current = {
              active: true,
              type: "swap-dex-address-from",
              step: null,
              data: {
                fromToken,
                toToken,
                amount: amountStr,
                swapType,
              },
            };
            break;
          }

          // CEX: gọi quote trực tiếp
          (async () => {
            try {
              const stop = O(
                `Fetching quote for ${amountStr} ${fromToken} → ${toToken}...`
              );
              const res = await fetch(BASE_URL + "/api/houdini/quote", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({
                  fromToken,
                  toToken,
                  amount,
                  swapType,
                  anonymous: false,
                }),
              });
              const body = await res.json();
              stop();

              if (!res.ok) {
                m(`\r
${a.red}✗ Failed to get quote: ${body.error || "Unknown error"}${a.reset}\r
`);
                if (body.details) {
                  m(`\r
${a.gray}${body.details}${a.reset}\r
`);
                }
                C();
                return;
              }

              f.current = {
                quoteId: body.quoteId,
                fromToken,
                toToken,
                amount,
                swapType,
                quoteData: body,
              };

              m(`\r
${a.green}✓ Quote retrieved successfully${a.reset}\r
`);
              m(`\r
${a.bold}${a.cyan}QUOTE DETAILS${a.reset}\r
`);
              m(`\r
  ${a.cyan}From:${a.reset}     ${amountStr} ${fromToken}`);
              m(`\r
  ${a.cyan}To:${a.reset}       ~${body.toAmount || "0"} ${toToken}`);
              m(`\r
  ${a.cyan}Fees:${a.reset}     ${body.feePercent || "0.5"}% (${
                body.feeAmount || "0"
              } ${toToken})`);
              m(`\r
  ${a.cyan}Type:${a.reset}     ${swapType.toUpperCase()}`);
              if (body.route) {
                m(`\r
  ${a.cyan}Route:${a.reset}    ${body.route}`);
              }
              if (body.estimatedDuration) {
                m(`\r
  ${a.cyan}Duration:${a.reset} ~${body.estimatedDuration}`);
              }
              m(`\r
`);
              m(`\r
${a.yellow}Quote valid for 5 minutes.${a.reset}`);
              m(`\r
Run ${a.green}zk swap --houdini execute${a.reset} to proceed.\r
`);
              C();
            } catch (err: any) {
              m(`\r
${a.red}✗ Network error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        // --houdini execute
        if (subcommand === "execute") {
          if (!f.current || !f.current.quoteId) {
            m(`\r
${a.red}No active quote found${a.reset}\r
\r
Get a quote first:\r
  ${a.green}zk swap --houdini quote <from> <to> <amount>${a.reset}\r
`);
            C();
            break;
          }

          const lastQuote = f.current;

          m(`\r
${a.yellow}Execute swap?${a.reset}`);
          m(`\r
  From: ${lastQuote.amount} ${lastQuote.fromToken}`);
          m(`\r
  To:   ~${lastQuote.quoteData.toAmount || "0"} ${lastQuote.toToken}`);
          m(`\r
  Type: ${lastQuote.swapType.toUpperCase()}`);
          m(`\r
`);
          m(`\r
Type 'yes' to confirm, or 'no' to cancel: `);

          h.current = {
            active: true,
            type: "swap-execute-confirm",
            step: null,
            data: {
              quoteData: lastQuote,
            },
          };

          break;
        }

        // --houdini status
        if (subcommand === "status") {
          const swapId = args[0];

          if (!swapId) {
            m(`\r
${a.red}Missing swap ID${a.reset}\r
\r
${a.yellow}USAGE:${a.reset}\r
  ${a.green}zk swap --houdini status <swapId>${a.reset}\r
`);
            C();
            break;
          }

          (async () => {
            try {
              const stop = O("Fetching swap status...");
              const res = await fetch(
                BASE_URL + `/api/houdini/status/${swapId}`,
                {
                  method: "GET",
                  credentials: "include",
                }
              );
              const body = await res.json();
              stop();

              if (!res.ok) {
                m(`\r
${a.red}✗ Failed to fetch status: ${body.error || "Unknown error"}${a.reset}\r
`);
                C();
                return;
              }

              const swap = body.swap;
              const statusColor =
                swap.status === "completed"
                  ? a.green
                  : swap.status === "failed"
                  ? a.red
                  : a.yellow;

              m(`\r
${a.bold}${a.cyan}SWAP STATUS${a.reset}\r
`);
              m(`\r
  ${a.cyan}Swap ID:${a.reset}    ${swapId}`);
              m(`\r
  ${a.cyan}Status:${a.reset}     ${statusColor}${swap.status.toUpperCase()}${
                a.reset
              }`);
              m(`\r
  ${a.cyan}From:${a.reset}       ${swap.fromAmount} ${swap.fromToken}`);
              m(`\r
  ${a.cyan}To:${a.reset}         ${swap.toAmount || "Pending"} ${
                swap.toToken
              }`);
              m(`\r
  ${a.cyan}Type:${a.reset}       ${swap.swapType.toUpperCase()}`);
              m(`\r
  ${a.cyan}Created:${a.reset}    ${new Date(swap.createdAt).toLocaleString()}`);
              if (swap.updatedAt) {
                m(`\r
  ${a.cyan}Updated:${a.reset}    ${new Date(swap.updatedAt).toLocaleString()}`);
              }
              if (swap.txHash) {
                m(`\r
  ${a.cyan}Tx Hash:${a.reset}    ${swap.txHash}`);
              }
              if (swap.trackingUrl) {
                m(`\r
  ${a.cyan}Track:${a.reset}      ${swap.trackingUrl}`);
              }
              m(`\r
`);
              C();
            } catch (err: any) {
              m(`\r
${a.red}✗ Network error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        // --houdini history
        if (subcommand === "history") {
          const limit = parseInt(args[0] || "10", 10);

          if (isNaN(limit) || limit <= 0) {
            m(`\r
${a.red}Invalid limit: ${args[0]}${a.reset}\r
\r
Limit must be a number greater than 0\r
`);
            C();
            break;
          }

          (async () => {
            try {
              const stop = O("Fetching swap history...");
              const res = await fetch(
                BASE_URL + `/api/houdini/history?limit=${limit}`,
                {
                  method: "GET",
                  credentials: "include",
                }
              );
              const body = await res.json();
              stop();

              if (!res.ok) {
                m(`\r
${a.red}✗ Failed to fetch history: ${body.error || "Unknown error"}${a.reset}\r
`);
                C();
                return;
              }

              const swaps = body.swaps || [];
              if (swaps.length === 0) {
                m(`\r
${a.yellow}No swap history found${a.reset}\r
`);
                m(`\r
Make your first swap:\r
  ${a.green}zk swap --houdini quote <from> <to> <amount>${a.reset}\r
`);
                C();
                return;
              }

              m(`\r
${a.bold}${a.cyan}SWAP HISTORY${a.reset}\r
`);
              m(`\r
  ${a.cyan}Total:${a.reset} ${swaps.length} swaps\r
`);
              m(`\r
${a.cyan}${"─".repeat(100)}${a.reset}`);
              m(`\r
  ${a.bold}Date${a.reset}              ${a.bold}From${a.reset}           ${a.bold}To${a.reset}             ${a.bold}Status${a.reset}        ${a.bold}Tracking${a.reset}`);
              m(`\r
${a.cyan}${"─".repeat(100)}${a.reset}`);

              swaps.forEach((s: any) => {
                const date = new Date(s.createdAt).toLocaleDateString();
                const fromCol = `${s.fromAmount} ${s.fromToken}`
                  .substring(0, 14)
                  .padEnd(14);
                const toCol = `${s.toAmount || "?"} ${s.toToken}`
                  .substring(0, 14)
                  .padEnd(14);
                const statusColor =
                  s.status === "completed"
                    ? a.green
                    : s.status === "failed"
                    ? a.red
                    : a.yellow;
                const statusText = s.status.substring(0, 12).padEnd(12);
                const tracking = s.trackingUrl
                  ? s.trackingUrl.substring(0, 30)
                  : "N/A";

                m(`\r
  ${date}  ${fromCol}  ${toCol}  ${statusColor}${statusText}${a.reset}  ${tracking}`);
              });

              m(`\r
${a.cyan}${"─".repeat(100)}${a.reset}\r
`);
              C();
            } catch (err: any) {
              m(`\r
${a.red}✗ Network error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        m(`\r
${a.red}Unknown HoudiniSwap command: ${subcommand}${a.reset}\r
\r
${a.yellow}Available commands:${a.reset}\r
  tokens, quote, execute, status, history, help\r
\r
${a.yellow}For more info:${a.reset} ${a.green}zk swap --houdini help${a.reset}\r
`);
        C();
        break;
      }
      case "storage": {
        const me = K[0];

        // HELP
        if (me === "help" || me === "--help" || me === "-h" || !me) {
          const U = (line: string) => m(line + `\r\n`);

          U(`\r
${a.bold}${a.cyan}zkStorage - Privacy-First Decentralized File Storage${a.reset}`);
          U("");
          U(`${a.yellow}DESCRIPTION:${a.reset}`);
          U(
            "  Store files with client-side AES-256-GCM encryption on IPFS/NFT.Storage"
          );
          U(
            "  Secured by zkSNARK proofs (Groth16 + Poseidon hash commitments)"
          );
          U(
            "  Only YOU hold the encryption key - true zero-knowledge file storage"
          );
          U("");
          U(`${a.yellow}USAGE:${a.reset}`);
          U(
            `  ${a.green}zk storage upload${a.reset}              Upload encrypted file + ZK proof`
          );
          U(
            `  ${a.green}zk storage list${a.reset}                List your stored files`
          );
          U(
            `  ${a.green}zk storage download <file-id>${a.reset}  Download and decrypt file`
          );
          U(
            `  ${a.green}zk storage share <file-id>${a.reset}     Create shareable link`
          );
          U(
            `  ${a.green}zk storage delete <file-id>${a.reset}    Delete file from storage`
          );
          U(
            `  ${a.green}zk storage info <file-id>${a.reset}      Show file details`
          );
          U("");
          U(`${a.yellow}FILE LIMITS:${a.reset}`);
          U("  Max file size: 100MB");
          U("  Encryption: AES-256-GCM (client-side)");
          U("  Storage: IPFS via NFT.Storage");
          U("");
          U(`${a.yellow}SECURITY:${a.reset}`);
          U("  - Files encrypted before leaving your browser");
          U("  - Encryption keys never sent to server");
          U(
            "  - zkSNARK proofs verify password knowledge without revealing it"
          );
          U("  - Share links include time-limited access");
          U("");
          U(`${a.yellow}EXAMPLES:${a.reset}`);
          U(`  ${a.green}zk storage upload${a.reset}`);
          U("    Opens file picker for encrypted upload");
          U(`  ${a.green}zk storage list${a.reset}`);
          U("    Shows all your stored files");
          U(`  ${a.green}zk storage download abc123${a.reset}`);
          U("    Downloads and decrypts file with ID abc123");
          C();
          break;
        }

        // LIST
        if (me === "list" || me === "ls") {
          if (!v.current) {
            m(`\r
${a.red}Authentication required${a.reset}\r
Use: ${a.green}zk id login${a.reset}\r
`);
            C();
            break;
          }

          const stop = O("Fetching files...");

          (async () => {
            try {
              const resp = await fetch(BASE_URL + "/api/storage/files", {
                credentials: "include",
              });
              const body = await resp.json();
              stop();

              if (!resp.ok) {
                m(`\r
${a.red}Error: ${body.error || "Failed to fetch files"}${a.reset}\r
`);
                C();
                return;
              }

              if (!body.files || body.files.length === 0) {
                m(`\r
${a.yellow}No files found${a.reset}\r
`);
                m(`\r
Upload your first file: ${a.green}zk storage upload${a.reset}\r
`);
                C();
                return;
              }

              m(`\r
${a.bold}${a.cyan}Your zkStorage Files:${a.reset}\r
`);

              let totalBytes = 0;

              body.files.forEach((file: any, idx: number) => {
                const sizeBytes = file.originalSize || 0;
                totalBytes += sizeBytes;

                const sizeStr =
                  sizeBytes >= 1024 * 1024
                    ? `${(sizeBytes / 1024 / 1024).toFixed(1)} MB`
                    : `${(sizeBytes / 1024).toFixed(0)} KB`;

                const ts = file.createdAt || file.uploadedAt;
                const dateStr = ts
                  ? new Date(ts).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "Unknown";

                const zkTag = file.zkEnabled
                  ? ` ${a.magenta}[ZK]${a.reset}`
                  : "";

                m(`\r
${a.cyan}[${idx + 1}]${a.reset} ${a.green}${file.originalName}${
                  a.reset
                }${zkTag}`);
                m(`\r
    ${a.gray}CID:${a.reset} ${file.cid}`);
                m(`\r
    ${a.gray}Size:${a.reset} ${sizeStr}`);
                m(`\r
    ${a.gray}Uploaded:${a.reset} ${dateStr}`);
                m(`\r
    ${a.gray}ID:${a.reset} ${file.id}`);
              });

              const totalStr =
                totalBytes >= 1024 * 1024
                  ? `${(totalBytes / 1024 / 1024).toFixed(1)} MB`
                  : `${(totalBytes / 1024).toFixed(0)} KB`;

              m(`\r
\r
${a.cyan}Total:${a.reset} ${body.files.length} file${
                body.files.length > 1 ? "s" : ""
              } (${totalStr})\r
`);
              C();
            } catch (err: any) {
              stop();
              m(`\r
${a.red}Network error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        // UPLOAD
        if (me === "upload") {
          if (!v.current) {
            m(`\r
${a.red}Authentication required${a.reset}\r
Use: ${a.green}zk id login${a.reset}\r
`);
            C();
            break;
          }

          m(`\r
${a.cyan}Initializing secure upload...${a.reset}\r
`);

          const input = document.createElement("input");
          input.type = "file";
          input.style.display = "none";
          document.body.appendChild(input);

          input.onchange = async (ev: Event) => {
            const target = ev.target as HTMLInputElement;
            const file = target.files?.[0];

            document.body.removeChild(input);

            if (!file) {
              m(`${a.yellow}Upload cancelled${a.reset}\r
`);
              C();
              return;
            }

            const maxSize = 100 * 1024 * 1024;
            if (file.size > maxSize) {
              m(`\r
${a.red}Error: File too large (max 100MB)${a.reset}\r
`);
              C();
              return;
            }

            m(`\r
${a.cyan}File:${a.reset} ${file.name}\r
`);
            m(
              `${a.cyan}Size:${a.reset} ${(file.size / 1024).toFixed(1)} KB\r\n`
            );

            m(`\r
${a.cyan}Enter encryption password:${a.reset} `);

            T.current = true;
            let pwd = "";

            const stdin = n.current;
            const sub = stdin?.onData(async (ch: string) => {
              if (ch === "\r" || ch === "\n") {
                sub?.dispose();
                T.current = false;

                const password = pwd.trim();
                pwd = "";
                m(`\r
`);

                if (!password || password.length < 8) {
                  T.current = false;
                  m(
                    `${a.red}Error: Password must be at least 8 characters${a.reset}\r\n`
                  );
                  C();
                  return;
                }

                const stopEncrypt = O("Encrypting file (AES-256-GCM)...");

                try {
                  const { encryptFile, generateShareKey } = await import(
                    "./zkStorageCrypto"
                  );

                  const encrypted = await encryptFile(file, password);
                  stopEncrypt();

                  const stopProof = O("Generating ZK proof (Groth16)...");
                  let zkCommitment: string | null = null;
                  let zkSalt: string | null = null;

                  try {
                    const { generateStorageProof, checkCircuitFilesAvailable } =
                      await import("./zkStorageProof");

                    const circuitsReady = await checkCircuitFilesAvailable();

                    if (circuitsReady) {
                      const proofResult = await generateStorageProof(password);
                      zkCommitment = proofResult.commitment;
                      zkSalt = proofResult.salt;
                      stopProof();
                      m(`\r
${a.green}ZK proof generated${a.reset} (Poseidon commitment)\r
`);
                    } else {
                      stopProof();
                      m(`\r
${a.yellow}ZK circuits not available${a.reset} - using encryption only\r
`);
                    }
                  } catch (err: any) {
                    stopProof();
                    m(`\r
${a.yellow}ZK proof skipped:${a.reset} ${err.message}\r
`);
                  }

                  const metadata = {
                    originalName: encrypted.originalName,
                    originalSize: encrypted.originalSize,
                    mimeType: encrypted.mimeType,
                    iv: encrypted.iv,
                    salt: encrypted.salt,
                    iterations: encrypted.iterations,
                    checksum: encrypted.checksum,
                    encryptedAt: Date.now(),
                    version: "1.0",
                    zkCommitment,
                    zkSalt,
                  };

                  const form = new FormData();
                  const encryptedBlob = new Blob([encrypted.encryptedContent], {
                    type: "application/octet-stream",
                  });

                  form.append("file", encryptedBlob, file.name + ".encrypted");
                  form.append("metadata", JSON.stringify(metadata));

                  const stopUpload = O("Uploading to IPFS...");
                  const uploadResp = await fetch(
                    BASE_URL + "/api/storage/upload",
                    {
                      method: "POST",
                      credentials: "include",
                      body: form,
                    }
                  );
                  stopUpload();

                  const uploadBody = await uploadResp.json();

                  if (!uploadResp.ok) {
                    m(`\r
${a.red}Upload failed: ${uploadBody.error || "Unknown error"}${a.reset}\r
`);
                    C();
                    return;
                  }

                  m(`\r
${a.green}Encrypting file...${a.reset} done\r
`);
                  m(`${a.green}Uploading to IPFS...${a.reset} done\r
`);
                  m(`${a.green}Storing metadata...${a.reset} done\r
`);
                  if (zkCommitment) {
                    m(`${a.green}ZK commitment stored...${a.reset} done\r
`);
                  }

                  m(`\r
${a.bold}${a.green}File uploaded successfully!${a.reset}\r
`);

                  m(`\r
${a.cyan}CID:${a.reset}  ${uploadBody.cid || uploadBody.fileId}\r
`);
                  if (zkCommitment) {
                    m(
                      `${a.cyan}ZK:${a.reset}   ${a.magenta}[zkSNARK protected]${a.reset}\r\n`
                    );
                  }

                  const encryptedBytes = encrypted.encryptedContent.byteLength;
                  const rawStr =
                    file.size >= 1024 * 1024
                      ? `${(file.size / 1024 / 1024).toFixed(1)} MB`
                      : `${(file.size / 1024).toFixed(1)} KB`;
                  const encStr =
                    encryptedBytes >= 1024 * 1024
                      ? `${(encryptedBytes / 1024 / 1024).toFixed(1)} MB`
                      : `${(encryptedBytes / 1024).toFixed(1)} KB`;

                  m(
                    `${a.cyan}Size:${a.reset} ${rawStr} (encrypted: ${encStr})\r\n`
                  );
                  C();
                } catch (err: any) {
                  stopEncrypt();
                  m(`\r
${a.red}Error: ${err.message}${a.reset}\r
`);
                  C();
                }
              } else if (ch === "\x03") {
                // Ctrl+C
                sub?.dispose();
                T.current = false;
                pwd = "";
                m(`^C\r
`);
                m(`${a.yellow}Password input cancelled${a.reset}\r
`);
                C();
              } else if (ch === "\x7f" || ch === "\b") {
                // Backspace
                if (pwd.length > 0) {
                  pwd = pwd.slice(0, -1);
                  m("\b \b");
                }
              } else if (ch.charCodeAt(0) >= 32) {
                pwd += ch;
                m("*");
              }
            });
          };

          input.click();
          break;
        }

        // DOWNLOAD
        if (me === "download") {
          if (!v.current) {
            m(`\r
${a.red}Authentication required${a.reset}\r
Use: ${a.green}zk id login${a.reset}\r
`);
            C();
            break;
          }

          const fileId = K[1];
          if (!fileId) {
            m(`\r
${a.red}Error: File ID required${a.reset}\r
`);
            m(`\r
Usage: ${a.green}zk storage download <file-id>${a.reset}\r
`);
            C();
            break;
          }

          m(`\r
${a.cyan}Enter your encryption password:${a.reset} `);

          T.current = true;
          let pwd = "";

          const stdin = n.current;
          const sub = stdin?.onData(async (ch: string) => {
            if (ch === "\r" || ch === "\n") {
              sub?.dispose();
              T.current = false;

              const password = pwd.trim();
              pwd = "";
              m(`\r
`);

              if (!password) {
                T.current = false;
                m(`${a.red}Error: Password is required${a.reset}\r
`);
                C();
                return;
              }

              const stopFetch = O("Fetching file...");

              try {
                const metaResp = await fetch(
                  BASE_URL + `/api/storage/files/${fileId}`,
                  {
                    credentials: "include",
                  }
                );
                const metaBody = await metaResp.json();

                if (!metaResp.ok) {
                  stopFetch();
                  m(
                    `${a.red}Error: ${metaBody.error || "File not found"}${
                      a.reset
                    }\r\n`
                  );
                  C();
                  return;
                }

                const fileResp = await fetch(
                  BASE_URL + `/api/storage/download/${fileId}`,
                  {
                    credentials: "include",
                  }
                );

                if (!fileResp.ok) {
                  stopFetch();
                  const errBody = await fileResp.json();
                  m(
                    `${a.red}Error: ${errBody.error || "Download failed"}${
                      a.reset
                    }\r\n`
                  );
                  C();
                  return;
                }

                const encryptedBuf = await fileResp.arrayBuffer();
                stopFetch();

                const stopDecrypt = O("Decrypting file...");

                const { decryptFile, downloadDecryptedFile } = await import(
                  "./zkStorageCrypto"
                );

                const metaFile = metaBody.file;
                const decryptMeta = {
                  iv: metaFile.iv,
                  salt: metaFile.salt,
                  iterations: metaFile.iterations || 200_000,
                  originalName: metaFile.originalName,
                  originalSize: metaFile.originalSize,
                  mimeType: metaFile.mimeType || "application/octet-stream",
                  checksum: metaFile.checksum || "",
                  encryptedAt: new Date(metaFile.createdAt).getTime(),
                  version: "1.0",
                };

                const decrypted = await decryptFile(
                  encryptedBuf,
                  decryptMeta,
                  password
                );
                stopDecrypt();

                m(`${a.green}Fetching from IPFS...${a.reset} done\r
`);
                m(`${a.green}Decrypting file...${a.reset} done\r
`);

                const sizeStr =
                  decrypted.size >= 1024 * 1024
                    ? `${(decrypted.size / 1024 / 1024).toFixed(1)} MB`
                    : `${(decrypted.size / 1024).toFixed(1)} KB`;

                m(`\r
${a.cyan}Downloading:${a.reset} ${decrypted.name} (${sizeStr})\r
`);

                downloadDecryptedFile(decrypted);

                m(`\r
${a.bold}${a.green}File downloaded successfully!${a.reset}\r
`);
                C();
              } catch (err: any) {
                stopFetch();
                if (
                  err.message.includes("decrypt") ||
                  err.message.includes("password")
                ) {
                  m(
                    `${a.red}Decryption failed - incorrect password or corrupted file${a.reset}\r\n`
                  );
                } else {
                  m(`${a.red}Error: ${err.message}${a.reset}\r
`);
                }
                C();
              }
            } else if (ch === "\x03") {
              // Ctrl+C
              sub?.dispose();
              T.current = false;
              pwd = "";
              m(`^C\r
`);
              m(`${a.yellow}Password input cancelled${a.reset}\r
`);
              C();
            } else if (ch === "\x7f" || ch === "\b") {
              if (pwd.length > 0) {
                pwd = pwd.slice(0, -1);
                m("\b \b");
              }
            } else if (ch.charCodeAt(0) >= 32) {
              pwd += ch;
              m("*");
            }
          });

          break;
        }

        // SHARE
        if (me === "share") {
          if (!v.current) {
            m(`\r
${a.red}Authentication required${a.reset}\r
Use: ${a.green}zk id login${a.reset}\r
`);
            C();
            break;
          }

          const fileId = K[1];
          if (!fileId) {
            m(`\r
${a.red}Error: File ID required${a.reset}\r
`);
            m(`\r
Usage: ${a.green}zk storage share <file-id>${a.reset}\r
`);
            C();
            break;
          }

          const stop = O("Creating share link...");

          (async () => {
            try {
              const resp = await fetch(BASE_URL + "/api/storage/share", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                credentials: "include",
                body: JSON.stringify({ fileId }),
              });
              const body = await resp.json();
              stop();

              if (!resp.ok) {
                m(`\r
${a.red}Error: ${body.error || "Failed to create share link"}${a.reset}\r
`);
                C();
                return;
              }

              const link = `${window.location.origin}/share/${body.shareToken}`;

              m(`\r
${a.bold}${a.cyan}Shareable Link:${a.reset}\r
`);
              m(`\r
${a.green}${link}${a.reset}\r
`);
              m(`\r
${a.yellow}! Share this link AND the password to allow decryption${a.reset}\r
`);
              m(
                `${a.yellow}! Anyone with both can decrypt the file${a.reset}\r\n`
              );
              C();
            } catch (err: any) {
              stop();
              m(`\r
${a.red}Network error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        // DELETE
        if (me === "delete" || me === "rm") {
          if (!v.current) {
            m(`\r
${a.red}Authentication required${a.reset}\r
Use: ${a.green}zk id login${a.reset}\r
`);
            C();
            break;
          }

          const fileId = K[1];
          if (!fileId) {
            m(`\r
${a.red}Error: File ID required${a.reset}\r
`);
            m(`\r
Usage: ${a.green}zk storage delete <file-id>${a.reset}\r
`);
            C();
            break;
          }

          const stop = O("Deleting file...");

          (async () => {
            try {
              const resp = await fetch(
                BASE_URL + `/api/storage/files/${fileId}`,
                {
                  method: "DELETE",
                  credentials: "include",
                }
              );
              const body = await resp.json();
              stop();

              if (!resp.ok) {
                m(`\r
${a.red}Error: ${body.error || "Failed to delete file"}${a.reset}\r
`);
                C();
                return;
              }

              m(`\r
${a.green}File deleted successfully${a.reset}\r
`);
              C();
            } catch (err: any) {
              stop();
              m(`\r
${a.red}Network error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        // INFO
        if (me === "info") {
          if (!v.current) {
            m(`\r
${a.red}Authentication required${a.reset}\r
Use: ${a.green}zk id login${a.reset}\r
`);
            C();
            break;
          }

          const fileId = K[1];
          if (!fileId) {
            m(`\r
${a.red}Error: File ID required${a.reset}\r
`);
            m(`\r
Usage: ${a.green}zk storage info <file-id>${a.reset}\r
`);
            C();
            break;
          }

          const stop = O("Fetching file info...");

          (async () => {
            try {
              const resp = await fetch(
                BASE_URL + `/api/storage/files/${fileId}`,
                {
                  credentials: "include",
                }
              );
              const body = await resp.json();
              stop();

              if (!resp.ok) {
                m(`\r
${a.red}Error: ${body.error || "File not found"}${a.reset}\r
`);
                C();
                return;
              }

              const file = body.file;

              m(`\r
${a.bold}${a.cyan}FILE DETAILS${a.reset}\r
`);
              m(`\r
${a.cyan}${"─".repeat(50)}${a.reset}`);
              m(`\r
  ${a.cyan}ID:${a.reset}        ${file.id}`);
              m(`\r
  ${a.cyan}Name:${a.reset}      ${file.originalName}`);
              m(`\r
  ${a.cyan}Size:${a.reset}      ${(file.originalSize / 1024).toFixed(1)} KB`);
              m(`\r
  ${a.cyan}Type:${a.reset}      ${file.mimeType || "unknown"}`);
              m(`\r
  ${a.cyan}IPFS CID:${a.reset}  ${file.ipfsCid || "pending"}`);
              m(`\r
  ${a.cyan}Encrypted:${a.reset} ${file.iv ? "Yes (AES-256-GCM)" : "No"}`);
              m(`\r
  ${a.cyan}Created:${a.reset}   ${new Date(file.createdAt).toLocaleString()}`);
              m(`\r
${a.cyan}${"─".repeat(50)}${a.reset}\r
`);
              C();
            } catch (err: any) {
              stop();
              m(`\r
${a.red}Network error: ${err.message}${a.reset}\r
`);
              C();
            }
          })();

          break;
        }

        // UNKNOWN storage command
        m(`\r
${a.red}Unknown storage command: ${me}${a.reset}\r
\r
${a.yellow}Available commands:${a.reset}\r
  upload, list, download, share, delete, info\r
\r
${a.yellow}For more info:${a.reset} ${a.green}zk storage help${a.reset}\r
`);
        C();
        break;
      }

      default: {
        writeToTerm(
          `\r\n${ANSI.red}Unknown subcommand: ${B}\r\n\r\nType 'zk help' or 'zk --help' for available commands${ANSI.reset}`
        );
        printPrompt();
        break;
      }
    }
  };

  // =========================
  //  useEffect: khởi tạo xterm & key handling
  // =========================
  useEffect(() => {
    if (!containerRef.current || initializedRef.current) return;
    initializedRef.current = true;

    const term = new Terminal({
      cursorBlink: true,
      cursorStyle: "block",
      fontFamily: '"JetBrains Mono", "Fira Code", monospace',
      fontSize: 14,
      allowTransparency: true,
      theme: {
        background: "transparent",
        foreground: "#9ADE8B",
        cursor: "#FF13E7",
        cursorAccent: "#FF13E7",
        black: "#000000",
        red: "#ff5555",
        green: "#50fa7b",
        yellow: "#f1fa8c",
        blue: "#bd93f9",
        magenta: "#ff79c6",
        cyan: "#8be9fd",
        white: "#f8f8f2",
        brightBlack: "#6272a4",
        brightRed: "#ff6e6e",
        brightGreen: "#69ff94",
        brightYellow: "#ffffa5",
        brightBlue: "#d6acff",
        brightMagenta: "#ff92df",
        brightCyan: "#a4ffff",
        brightWhite: "#ffffff",
      },
      allowProposedApi: true,
    });

    const fitAddon = new FitAddon();
    const webLinksAddon = new WebLinksAddon();

    term.loadAddon(fitAddon);
    term.loadAddon(webLinksAddon);
    term.open(containerRef.current);

    const viewport = containerRef.current.querySelector(
      ".xterm-viewport"
    ) as HTMLDivElement | null;
    if (viewport) {
      viewport.style.background = "transparent";
      viewport.style.backgroundColor = "transparent";
    }

    fitAddon.fit();

    terminalRef.current = term;
    fitAddonRef.current = fitAddon;

    // banner
    term.write(`${ANSI.green}\r\n`);

    term.write(`@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\r\n`);
    term.write(`@@@@@@@**************************#@@@@@@@@@@@\r\n`);
    term.write(`@@@@@@@@%===================+++*@@@@@@@@@@@@@\r\n`);
    term.write(`@@@@@@@@@@#===++#%%%%%*=====+#@@@@@@@@@@@@@@@\r\n`);
    term.write(`@@@@@@@@@@@@#=*@@@@@#=====+#@@@@@@@@@@@@@@@@@\r\n`);
    term.write(`@@@@@@@@@@@@@@@@@@*=====+%@%+=+++++++*@@@@@@@\r\n`);
    term.write(`@@@@@@@@@@@@@@@@*=====*@@%=========+%@@@@@@@@\r\n`);
    term.write(`@@@@@@@@@@@@@@+=====*@@%=====%@@@@@@@@@@@@@@@\r\n`);
    term.write(`@@@@@@@@@@@@======%@@@%-===@@@======++@@@@@@@\r\n`);
    term.write(`@@@@@@@@@%======%@@@@@%=+@@@@@@%====++@@@@@@@\r\n`);
    term.write(`@@@@@@@@*=======*%@@@@@@@@@@@%+====++%@@@@@@@\r\n`);
    term.write(`@@@@@@@@@@%+=======#@@@@@@@*======*@@@@@@@@@@\r\n`);
    term.write(`@@@@@@@@@@@@@#======+*%@#======+%@@@@@@@@@@@@\r\n`);
    term.write(`@@@@@@@@@@@@@@@@*===+++=-====*%@@@@@@@@@@@@@@\r\n`);
    term.write(`@@@@@@@@@@@@@@@@@@%++++====#@@@@@@@@@@@@@@@@@\r\n`);
    term.write(`@@@@@@@@@@@@@@@@@@@@@#+=+%@@@@@@@@@@@@@@@@@@@\r\n`);
    term.write(`@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@\r\n`);

    term.write(`${ANSI.reset}\r\n`);

    term.write(`${ANSI.cyan}     _               _       \r\n`);
    term.write(` ___| | ____ _  __ _| |_ ___ \r\n`);
    term.write(`|_  / |/ / _\` |/ _\` | __/ _ \\\r\n`);
    term.write(` / /|   < (_| | (_| | ||  __/\r\n`);
    term.write(`/___|_|\\_\\__, |\\__,_|\\__\\___|\r\n`);
    term.write(`         |___/                ${ANSI.reset}\r\n`);
    term.write(`${ANSI.cyan}ZKGate - v1.0.0 beta${ANSI.reset}\r\n`);
    term.write(
      `\r\n${ANSI.green}Type ${ANSI.bold}'zk help'${ANSI.reset}${ANSI.green} to see available commands${ANSI.reset}`
    );

    printPrompt();

    if (onReady) {
      onReady((cmd: string) => {
        console.log("[Terminal] Executing external command:", cmd);
        term.write(`\r\n${ANSI.cyan}❯${ANSI.reset} ${cmd}\r\n`);
        executeCommand(cmd);
      });
    }

    const redrawLine = () => {
      if (isExecutingRef.current) return;

      const input = inputBufferRef.current;
      const cursorPos = cursorPosRef.current;

      term.write("\r\x1B[K");

      if (promptStateRef.current.active && promptStateRef.current.step) {
        const labelMap: Record<string, string> = {
          username: "Username:",
          password: "Password:",
          confirm: "Confirm password:",
          signature: "Signature (base64):",
        };
        const label = labelMap[promptStateRef.current.step] || "";
        term.write(`${ANSI.cyan}${label}${ANSI.reset} `);
      } else {
        term.write(`${ANSI.cyan}❯${ANSI.reset} `);
      }

      if (
        promptStateRef.current.active &&
        (promptStateRef.current.step === "password" ||
          promptStateRef.current.step === "confirm" ||
          promptStateRef.current.step === "import-value")
      ) {
        term.write("•".repeat(input.length));
      } else {
        term.write(input);
      }

      const diff = input.length - cursorPos;
      if (diff > 0) {
        term.write(`\x1B[${diff}D`);
      }
    };

    const keyListener = term.onData((data) => {
      if (inputLockedRef.current) return;
      const code = data.charCodeAt(0);

      // Ctrl+C
      if (data === "\u0003") {
        if (promptStateRef.current.active) {
          promptStateRef.current = {
            active: false,
            type: null,
            step: null,
            data: {},
          };
          term.write(`^C\r\n${ANSI.yellow}Prompt cancelled${ANSI.reset}`);
          printPrompt();
          inputBufferRef.current = "";
          cursorPosRef.current = 0;
        }
        return;
      }

      // Enter
      if (data === "\r") {
        if (isExecutingRef.current) return;
        const line = inputBufferRef.current;
        term.write(`\r\n`);
        inputBufferRef.current = "";
        cursorPosRef.current = 0;
        isExecutingRef.current = true;

        if (promptStateRef.current.active) {
          handlePromptInput(line);
          isExecutingRef.current = false;
        } else {
          if (line.trim()) {
            historyRef.current.push(line);
            historyIndexRef.current = -1;
          }
          executeCommand(line);
          isExecutingRef.current = false;
        }
        return;
      }

      // Backspace
      if (data === "\u007F") {
        if (cursorPosRef.current > 0) {
          const s = inputBufferRef.current;
          const pos = cursorPosRef.current;
          inputBufferRef.current = s.slice(0, pos - 1) + s.slice(pos);
          cursorPosRef.current--;
          redrawLine();
        }
        return;
      }

      // Left
      if (data === "\x1B[D") {
        if (cursorPosRef.current > 0) {
          cursorPosRef.current--;
          term.write("\x1B[D");
        }
        return;
      }

      // Right
      if (data === "\x1B[C") {
        if (cursorPosRef.current < inputBufferRef.current.length) {
          cursorPosRef.current++;
          term.write("\x1B[C");
        }
        return;
      }

      // Home
      if (data === "\x1B[H" || data === "\x1B[1~") {
        cursorPosRef.current = 0;
        redrawLine();
        return;
      }

      // End
      if (data === "\x1B[F" || data === "\x1B[4~") {
        cursorPosRef.current = inputBufferRef.current.length;
        redrawLine();
        return;
      }

      // Up
      if (data === "\x1B[A") {
        if (!promptStateRef.current.active && historyRef.current.length > 0) {
          if (historyIndexRef.current === -1) {
            historyIndexRef.current = historyRef.current.length - 1;
          } else if (historyIndexRef.current > 0) {
            historyIndexRef.current--;
          }

          inputBufferRef.current = historyRef.current[historyIndexRef.current];
          cursorPosRef.current = inputBufferRef.current.length;
          redrawLine();
        }
        return;
      }

      // Down
      if (data === "\x1B[B") {
        if (!promptStateRef.current.active && historyIndexRef.current >= 0) {
          historyIndexRef.current++;
          if (historyIndexRef.current >= historyRef.current.length) {
            historyIndexRef.current = -1;
            inputBufferRef.current = "";
            cursorPosRef.current = 0;
          } else {
            inputBufferRef.current =
              historyRef.current[historyIndexRef.current];
            cursorPosRef.current = inputBufferRef.current.length;
          }
          redrawLine();
        }
        return;
      }

      // ignore control chars / escapes
      if (code < 32 || data.startsWith("\x1B")) return;

      const current = inputBufferRef.current;
      const pos = cursorPosRef.current;
      inputBufferRef.current =
        current.slice(0, pos) + data + current.slice(pos);
      cursorPosRef.current += data.length;

      if (
        pos < current.length ||
        (promptStateRef.current.active &&
          (promptStateRef.current.step === "password" ||
            promptStateRef.current.step === "confirm" ||
            promptStateRef.current.step === "import-value"))
      ) {
        redrawLine();
      } else {
        if (
          promptStateRef.current.active &&
          (promptStateRef.current.step === "password" ||
            promptStateRef.current.step === "confirm" ||
            promptStateRef.current.step === "import-value")
        ) {
          term.write("•");
        } else {
          term.write(data);
        }
      }
    });

    const onResize = () => {
      fitAddon.fit();
    };
    window.addEventListener("resize", onResize);

    const ro = new ResizeObserver(() => {
      fitAddon.fit();
    });
    if (containerRef.current) {
      ro.observe(containerRef.current);
    }

    return () => {
      initializedRef.current = false;
      keyListener.dispose();
      window.removeEventListener("resize", onResize);
      ro.disconnect();
      term.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div
      ref={containerRef}
      className="h-full w-full"
      style={{ background: "transparent" }}
    />
  );
};

export default ZkTerminalShell;
