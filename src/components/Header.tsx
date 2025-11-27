// components/Layout/Header.tsx
"use client";

import LOGO from "@/assets/logo.png";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

const Header = () => {
  const [open, setOpen] = useState(false);

  const navLinks = [
    { label: "Docs", href: "https://zkgate.gitbook.io/zkgate-docs" },
    { label: "Github", href: "https://github.com/zkgate" },
    { label: "X", href: "https://x.com/zkgate" },
    { label: "Telegram", href: "https://t.me/zkgate_official" },
  ];

  return (
    <header className="w-full sticky top-0 z-40 bg-[#05060A]/70 backdrop-blur-xl border-b border-white/10">
      <div className="max-w-7xl mx-auto px-5 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <img src={LOGO} alt="ZKGate" className="w-10 h-10" />
          <span className="text-lg font-black text-primary tracking-wide">
            ZKGate
          </span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-8">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              to={l.href}
              target="_blank"
              className="text-sm text-zinc-300 hover:text-primary transition-colors font-mono"
            >
              {l.label}
            </Link>
          ))}
          <Link
            to="/ecosystem"
            className="px-4 py-2 rounded-lg bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] text-[#0A0A0F] text-sm font-bold shadow-lg shadow-emerald-500/20"
          >
            Launch App
          </Link>
        </nav>

        {/* Mobile menu toggle */}
        <button
          onClick={() => setOpen(!open)}
          className="md:hidden text-zinc-300"
        >
          {open ? <X size={26} /> : <Menu size={26} />}
        </button>
      </div>

      {/* Mobile Menu */}
      {open && (
        <div className="md:hidden bg-[#05060A]/95 border-t border-white/10 px-5 py-4 space-y-4">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              to={l.href}
              onClick={() => setOpen(false)}
              className="block text-sm text-zinc-300 font-mono hover:text-primary"
            >
              {l.label}
            </Link>
          ))}

          <Link
            to="/ecosystem"
            className="block w-full text-center px-4 py-2 rounded-lg bg-gradient-to-r from-[#17FF9A] to-[#00FFA3] text-[#0A0A0F] text-sm font-bold shadow-lg shadow-emerald-500/20"
          >
            Launch App
          </Link>
        </div>
      )}
    </header>
  );
};
export default Header;
