"use client";

import LOGO from "@/assets/logo.png";
import { Link } from "react-router-dom";
import { Github, Twitter, Send, X } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-[#05060A] border-t border-white/10 mt-20">
      {/* Top section */}
      <div className="max-w-7xl mx-auto px-5 py-12 grid grid-cols-1 md:grid-cols-4 gap-10">
        {/* Logo + description */}
        <div className="col-span-1">
          <Link to="/" className="flex items-center gap-3">
            <img src={LOGO} alt="ZKGate" className="w-12 h-12" />
            <span className="text-xl font-black text-primary tracking-wide">
              ZKGate
            </span>
          </Link>
          <p className="mt-4 text-sm text-zinc-400 font-mono leading-relaxed max-w-xs">
            The privacy-first multi-module architecture powering the next
            generation of zero-knowledge applications.
          </p>

          {/* Social Icons */}
          <div className="flex gap-4 mt-5">
            <a
              href="https://x.com/zkgate"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition"
            >
              <X className="w-4 h-4 text-primary" />
            </a>
            <a
              href="https://github.com/zkgate"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition"
            >
              <Github className="w-4 h-4 text-primary" />
            </a>
            <a
              href="https://t.me/zkgate_official"
              target="_blank"
              rel="noopener noreferrer"
              className="p-2 rounded-lg bg-white/5 hover:bg-white/10 transition"
            >
              <Send className="w-4 h-4 text-primary" />
            </a>
          </div>
        </div>

        {/* Navigation columns */}
        <div>
          <h4 className="text-sm font-semibold text-white mb-3">Navigate</h4>
          <ul className="space-y-2 text-sm text-zinc-400 font-mono">
            <li>
              <Link to="#technology" className="hover:text-primary">
                Technology
              </Link>
            </li>
            <li>
              <Link to="#ecosystem" className="hover:text-primary">
                Ecosystem
              </Link>
            </li>
            <li>
              <Link to="#modules" className="hover:text-primary">
                Core Modules
              </Link>
            </li>
            <li>
              <Link to="/blog" className="hover:text-primary">
                Blog
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-white mb-3">Resources</h4>
          <ul className="space-y-2 text-sm text-zinc-400 font-mono">
            <li>
              <a
                href="https://zkgate.gitbook.io/zkgate-docs"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-primary"
              >
                Documentation
              </a>
            </li>
            <li>
              <Link
                to="/ecosystem"
                rel="noopener noreferrer"
                className="hover:text-primary"
              >
                Launch App
              </Link>
            </li>
            <li>
              <a
                href="https://github.com/zkgate"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-primary"
              >
                GitHub
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-sm font-semibold text-white mb-3">Legal</h4>
          <ul className="space-y-2 text-sm text-zinc-400 font-mono">
            <li>
              <Link to="/terms" className="hover:text-primary">
                Terms of Service
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-primary">
                Privacy Policy
              </Link>
            </li>
          </ul>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10 py-5 text-center text-[12px] text-zinc-500 font-mono">
        © {new Date().getFullYear()} ZKGate — All rights reserved.
      </div>
    </footer>
  );
};

export default Footer;
