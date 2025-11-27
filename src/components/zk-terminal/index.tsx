import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useToast } from "@/hooks/use-toast";
import { Button } from "../ui/button";

import {
  House,
  Terminal,
  User,
  LogOut,
  ScrollText,
  Book,
  Bug,
} from "lucide-react";
import ZkBackgroundGrid from "./ZkBackgroundGrid";
import ZkTerminalShell from "./ZkTerminalShell";
import ZkAiPanel from "./ZkAiPanel";

function ZkTerminal() {
  // Toast
  const { toast } = useToast();

  // Auth

  const user = {
    zkId: "user12345",
  };

  const isAuthenticated = false;
  const isLoggingOut = true;
  const logoutAsync = async () => {
    return new Promise((resolve) => setTimeout(resolve, 1000));
  };
  // State
  const [isAiPanelOpen, setIsAiPanelOpen] = useState(false);
  const [executeCommand, setExecuteCommand] = useState(null);
  const [inputRequest, setInputRequest] = useState(null);

  // Add/remove body terminal class
  useEffect(() => {
    document.body.classList.add("terminal-page");
    return () => document.body.classList.remove("terminal-page");
  }, []);

  // Auto-open AI panel when input is requested
  useEffect(() => {
    if (inputRequest && !isAiPanelOpen) {
      setIsAiPanelOpen(true);
    }
  }, [inputRequest, isAiPanelOpen]);

  // Request input from AI panel (Promise)
  const requestInputFromAiPanel = (
    prompt: string,
    promptType: "text" | "password"
  ): Promise<string> => {
    console.log("[ZkTerminal] Requesting input from AI panel:", {
      prompt,
      promptType,
    });

    return new Promise((resolve, reject) => {
      setInputRequest({
        prompt,
        promptType,
        resolver: resolve,
        rejecter: reject,
      });
    });
  };

  // Handle input submitted from AI panel
  const handleSubmitInput = (value) => {
    console.log("[ZkTerminal] Received input:", {
      value: value ? "[REDACTED]" : "",
    });

    if (inputRequest) {
      inputRequest.resolver(value);
      setInputRequest(null);
    }
  };

  return (
    <div className="h-screen relative overflow-hidden">
      {/* Background */}
      <ZkBackgroundGrid
        colors={["#9ADE8B", "#7bc77c", "#5ab06d", "#4ea05e"]}
        gap={6}
        speed={40}
        autoAnimate={true}
      />

      <div className="relative z-10 flex flex-col h-screen">
        {/* Top Bar */}
        <div className="flex-none bg-black border-b border-primary/30 backdrop-blur-sm p-3 font-mono text-xs text-primary/60 z-50">
          <div className="container mx-auto flex justify-between items-center">
            {/* Left */}
            <div className="flex items-center gap-4">
              <Link to="/">
                <Button variant="ghost" size="icon" data-testid="button-home">
                  <House className="w-5 h-5" />
                </Button>
              </Link>

              <div className="flex items-center gap-2">
                <Terminal className="w-5 h-5 text-chart-1" />
                <span className="text-primary font-bold tracking-wider">
                  ZKGate
                </span>
              </div>
            </div>

            {/* Right Auth */}
            <div className="flex items-center gap-2">
              {isAuthenticated && user ? (
                <>
                  <div
                    className="flex items-center gap-2 px-3 py-1.5 bg-primary/10 border border-primary/30 rounded"
                    data-testid="auth-status"
                  >
                    <User className="w-4 h-4 text-chart-1" />
                    <span className="text-primary text-xs">{user.zkId}</span>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      try {
                        await logoutAsync();
                        toast({
                          title: "Logged out successfully",
                          description: "You can login again with: zk id verify",
                        });
                      } catch (err) {
                        const message =
                          err?.message ||
                          err?.error?.message ||
                          "Network error";
                        toast({
                          title: "Logout failed",
                          description: message,
                          variant: "destructive",
                        });
                      }
                    }}
                    disabled={isLoggingOut}
                    data-testid="button-logout"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    {isLoggingOut ? "..." : "Logout"}
                  </Button>
                </>
              ) : (
                <div
                  className="flex items-center gap-2 px-3 py-1.5 text-muted-foreground text-xs font-mono"
                  data-testid="auth-status"
                >
                  Not Connected
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 p-4 min-h-0">
          <div className="h-full flex items-center justify-center">
            <div className="window-frame w-full max-w-5xl h-full flex flex-col min-h-0 overflow-hidden">
              {/* Title bar */}
              <div className="title-bar flex-none">
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-mono text-primary tracking-wider">
                    zk-gate:~
                  </span>

                  <div className="flex items-center gap-3">
                    <Link
                      to="/terminal/changelog"
                      className="inline-flex items-center gap-1 text-xs text-chart-1 font-mono hover:text-chart-1/80 transition-colors"
                      data-testid="link-changelog"
                    >
                      <ScrollText className="w-3.5 h-3.5" />
                      Changelog
                    </Link>

                    <Link
                      to="/terminal/api-reference"
                      className="inline-flex items-center gap-1 text-xs text-chart-1 font-mono hover:text-chart-1/80 transition-colors"
                      data-testid="link-docs"
                    >
                      <Book className="w-3.5 h-3.5" />
                      Docs
                    </Link>

                    <Link
                      to="/terminal/report"
                      className="inline-flex items-center gap-1 text-xs text-chart-1 font-mono hover:text-chart-1/80 transition-colors"
                      data-testid="link-bug-report"
                    >
                      <Bug className="w-3.5 h-3.5" />
                      Report
                    </Link>
                  </div>
                </div>
              </div>

              {/* Main: terminal + AI panel */}
              <div className="flex-1 min-h-0 overflow-hidden flex flex-row">
                {/* Terminal */}
                <div className="flex-1 h-full p-4 min-w-0">
                  <ZkTerminalShell
                    onTerminalReady={(executor) => {
                      setExecuteCommand(() => executor);
                    }}
                    onRequestInput={requestInputFromAiPanel}
                  />
                </div>

                {/* AI Panel */}
                <ZkAiPanel
                  isOpen={isAiPanelOpen}
                  onToggle={() => setIsAiPanelOpen((prev) => !prev)}
                  onExecuteCommand={(cmd) => {
                    if (!executeCommand) {
                      toast({
                        title: "Terminal not ready",
                        description: "Please wait for terminal to initialize",
                        variant: "destructive",
                      });
                      return;
                    }
                    executeCommand(cmd);
                  }}
                  inputRequest={inputRequest}
                  onSubmitInput={handleSubmitInput}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ZkTerminal;
