/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { cn } from "@/lib/utils";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
  AlertDialogAction,
} from "@radix-ui/react-alert-dialog";
import React, { useState, FormEvent, SVGProps } from "react";

import { AlertDialogHeader, AlertDialogFooter } from "../ui/alert-dialog";
import { Button } from "../ui/button";
import {
  Play as IconExecuted,
  Sparkles as IconBot,
  Trash2 as IconClear,
  ArrowUp as IconSend,
} from "lucide-react";
type IconSvgProps = SVGProps<SVGSVGElement>;

const IconSideBotOpen: React.FC<IconSvgProps> = (props) => (
  <svg
    width="19"
    height="15"
    viewBox="0 0 19 15"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <path
      d="M0.5 0.5V14.5"
      stroke="#FF13E7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M18.5 7.5H4.5"
      stroke="#FF13E7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M12.5 13.5L18.5 7.5L12.5 1.5"
      stroke="#FF13E7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IconSideBotClosed: React.FC<IconSvgProps> = (props) => (
  <svg
    width="19"
    height="15"
    viewBox="0 0 19 15"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    {...props}
  >
    <path
      d="M18.5 14.5L18.5 0.5"
      stroke="#FF13E7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M0.5 7.5L14.5 7.5"
      stroke="#FF13E7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6.5 1.5L0.499999 7.5L6.5 13.5"
      stroke="#FF13E7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

// Wrapper dùng trong UI
type IconSideBotProps = IconSvgProps & {
  isOpen: boolean;
};

const IconSideBot: React.FC<IconSideBotProps> = ({ isOpen, ...props }) =>
  isOpen ? <IconSideBotOpen {...props} /> : <IconSideBotClosed {...props} />;
// ===== Types =====

export type AiRole = "user" | "assistant";

export type AiMessage = {
  id: string;
  role: AiRole;
  content: string;
  timestamp: Date;
  suggestedCommand?: string;
};

export type TerminalInputRequest = {
  prompt: string;
  promptType: "text" | "password";
};

export type ZkAiPanelProps = {
  isOpen: boolean;
  onToggle: () => void;
  onExecuteCommand?: (command: string) => void;
  inputRequest?: TerminalInputRequest | null;
  onSubmitInput?: (value: string) => void;
};

function parseAiResponse(r) {
  let t = /```cmd\n([\s\S]*?)\n```/,
    s = r.match(t);
  if (s && s[1]) {
    const n = s[1].trim();
    return {
      cleanedContent: r.replace(t, "").trim(),
      suggestedCommand: n,
    };
  }
  if (((t = /```\n(zk\s+[\s\S]*?)\n```/), (s = r.match(t)), s && s[1])) {
    const n = s[1].trim();
    return {
      cleanedContent: r.replace(t, "").trim(),
      suggestedCommand: n,
    };
  }
  return {
    cleanedContent: r,
    suggestedCommand: void 0,
  };
}
const ZkAiPanel: React.FC<ZkAiPanelProps> = ({
  isOpen,
  onToggle,
  onExecuteCommand,
  inputRequest,
  onSubmitInput,
}) => {
  const [messages, setMessages] = useState<AiMessage[]>([]);
  const [inputValue, setInputValue] = useState<string>("");
  const [isThinking, setIsThinking] = useState<boolean>(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState<boolean>(false);

  const clearChat = () => {
    console.log("[zkAI] Clearing chat history");
    setMessages([]);
    setConfirmClearOpen(false);
  };

  const handleTerminalInputSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const input = form.querySelector("input") as HTMLInputElement | null;
    const value = (input?.value ?? "").trim();
    if (!value || !onSubmitInput || !inputRequest) return;

    onSubmitInput(value);
    if (input) input.value = "";
  };

  const handleSendMessage = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!inputValue.trim() || isThinking) return;

    const userText = inputValue.trim();
    const userMessage: AiMessage = {
      id: Date.now().toString(),
      role: "user",
      content: userText,
      timestamp: new Date(),
    };

    setInputValue("");
    setIsThinking(true);

    const history = [...messages, userMessage];
    setMessages(history);

    console.log("[zkAI] Sending chat request:", {
      message: userText,
      historyLength: history.length,
      timestamp: new Date().toISOString(),
    });

    try {
      const payload = {
        message: userText,
        conversationHistory: history,
      };
      console.log("[zkAI] Request payload:", payload);

      const res = await fetch("/api/ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      console.log("[zkAI] Response status:", res.status, res.statusText);
      const data: any = await res.json();
      console.log("[zkAI] Response data:", data);

      if (!res.ok || !data.success) {
        const errMsg =
          data.error || data.message || "Failed to get AI response";
        console.error("[zkAI] API error:", errMsg);
        throw new Error(errMsg);
      }

      const { cleanedContent, suggestedCommand } = parseAiResponse(
        data.response
      );
      const assistantMessage: AiMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: cleanedContent,
        timestamp: new Date(),
        suggestedCommand: suggestedCommand ?? undefined,
      };

      console.log("[zkAI] AI response received:", {
        responseLength: data.response?.length,
        usage: data.usage,
        hasSuggestedCommand: !!suggestedCommand,
        suggestedCommand,
      });

      setMessages((prev) => [...prev, assistantMessage]);

      if (suggestedCommand && onExecuteCommand) {
        console.log("[zkAI] Auto-executing command:", suggestedCommand);
        onExecuteCommand(suggestedCommand);

        const execMsg: AiMessage = {
          id: (Date.now() + 2).toString(),
          role: "assistant",
          content: `✓ Executed: ${suggestedCommand}`,
          timestamp: new Date(),
        };
        setMessages((prev) => [...prev, execMsg]);
      }
    } catch (err: any) {
      console.error("[zkAI] Chat error details:", {
        error: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined,
        type: err?.constructor?.name,
      });

      let errorText = "Error: Unable to reach AI assistant.";
      if (err instanceof Error) {
        if (err.message.includes("rate limit")) {
          errorText = "Error: Rate limit exceeded. Please wait a moment.";
        } else if (err.message) {
          errorText = `Error: ${err.message}`;
        }
      }

      const errorMsg: AiMessage = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: errorText,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <div
      className={cn(
        "bg-black/60 border-l border-primary/30 transition-all duration-300 ease-in-out h-full flex flex-col overflow-hidden",
        isOpen ? "w-[400px]" : "w-10"
      )}
    >
      {/* Header / Toggle */}
      {isOpen ? (
        <div className="flex-none p-2 flex items-center gap-2 justify-between">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              type="button"
              onClick={onToggle}
              className="h-8 w-8 bg-transparent hover:bg-accent/20 border-0 flex-shrink-0"
              data-testid="button-toggle-ai-panel"
            >
              <IconSideBot isOpen={true} className="h-4 w-4 text-accent" />
            </Button>
            <IconBot className="w-4 h-4 text-accent flex-shrink-0" />
            <span className="text-accent font-mono text-sm tracking-wider">
              Ai Assistant
            </span>
          </div>

          {messages.length > 0 && (
            <Button
              variant="ghost"
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="h-8 w-8 bg-transparent hover:bg-destructive/20 border-0 flex-shrink-0"
              title="Clear chat history"
              data-testid="button-clear-history"
            >
              <IconClear className="w-4 h-4 text-destructive/70" />
            </Button>
          )}
        </div>
      ) : (
        <button
          onClick={onToggle}
          className="flex-1 flex flex-col items-center justify-center gap-3 py-2 cursor-pointer hover:bg-accent/5 transition-colors bg-transparent border-0"
          data-testid="container-toggle-ai-panel"
          aria-label="Toggle AI Assistant panel"
        >
          <div className="h-8 w-8 bg-transparent flex items-center justify-center flex-shrink-0">
            <IconSideBot isOpen={false} className="h-5 w-5 text-accent" />
          </div>
          <span
            className="text-accent font-mono text-xs tracking-wider whitespace-nowrap"
            style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
          >
            AI Assistant
          </span>
          <IconBot className="w-4 h-4 text-accent" />
        </button>
      )}

      {isOpen && (
        <>
          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3 space-y-3 min-h-0">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full">
                <IconBot className="w-12 h-12 text-accent/40 mb-4" />
                <p className="text-accent font-mono text-sm">zkAI Assistant</p>
                <p className="text-muted-foreground/70 font-mono text-xs mt-2 text-center px-4">
                  Ask about ZKAi commands,
                  <br />
                  ZK proofs, or bridging
                </p>
                <p className="text-muted-foreground/50 font-mono text-[10px] mt-3 text-center px-4">
                  Anonymous mode - chat not saved
                </p>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "space-y-2",
                    msg.role === "user" ? "flex justify-end" : ""
                  )}
                >
                  <div
                    className={cn(
                      "space-y-2",
                      msg.role === "user" ? "max-w-[85%]" : "w-full"
                    )}
                  >
                    <div
                      className={cn(
                        "p-2 font-mono text-xs border",
                        msg.role === "user"
                          ? "bg-primary/10 border-primary/30 text-foreground"
                          : "bg-accent/10 border-accent/30 text-foreground/90"
                      )}
                      data-testid={`message-${msg.role}-${msg.id}`}
                    >
                      <div className="text-[10px] text-muted-foreground mb-1">
                        {msg.role === "user" ? "You" : "zkAI"}
                      </div>
                      <div className="whitespace-pre-wrap break-words leading-relaxed">
                        {msg.content}
                      </div>
                    </div>

                    {msg.suggestedCommand && onExecuteCommand && (
                      <div
                        className="bg-primary/5 border border-primary/40 p-2 space-y-2"
                        data-testid={`command-executed-${msg.id}`}
                      >
                        <div className="text-[10px] text-green-500/70 font-mono mb-1 flex items-center gap-1">
                          <IconExecuted className="w-3 h-3" />✓ Executed
                        </div>
                        <div className="bg-black/60 border border-primary/20 p-2 font-mono text-xs text-primary">
                          {msg.suggestedCommand}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}

            {isThinking && (
              <div className="p-2 bg-accent/10 border border-accent/30 font-mono text-xs">
                <div className="text-[10px] text-muted-foreground mb-1">
                  zkAI
                </div>
                <div className="text-accent animate-pulse">Thinking...</div>
              </div>
            )}
          </div>

          {/* Terminal input request area */}
          {inputRequest && (
            <div className="flex-none p-3 border-t border-primary/30 bg-primary/5">
              <div className="space-y-2">
                <div className="text-[10px] text-primary/70 font-mono flex items-center gap-1">
                  <span className="text-yellow-500">⚡</span>
                  Terminal Input Required
                </div>
                <div className="text-xs font-mono text-foreground mb-2">
                  {inputRequest.prompt}
                </div>
                <form
                  onSubmit={handleTerminalInputSubmit}
                  className="flex gap-2"
                >
                  <input
                    type={inputRequest.promptType}
                    placeholder={`Enter ${
                      inputRequest.promptType === "password"
                        ? "password"
                        : "value"
                    }...`}
                    autoFocus
                    className="flex-1 bg-black/40 border border-primary/20 px-2 py-1.5 text-xs font-mono text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/40"
                    data-testid="input-terminal-request"
                  />
                  <Button
                    type="submit"
                    className="h-7 bg-primary/20 hover:bg-primary/30 border border-primary/30"
                    data-testid="button-submit-terminal-input"
                  >
                    Submit
                  </Button>
                </form>
              </div>
            </div>
          )}

          {/* Chat input */}
          <form
            onSubmit={handleSendMessage}
            className="flex-none p-2 border-t border-primary/20"
          >
            <div className="flex gap-2">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Ask zkAI..."
                disabled={isThinking}
                className="flex-1 bg-black/40 border border-primary/20 px-2 py-1.5 text-xs font-mono text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:border-primary/40 disabled:opacity-50"
                data-testid="input-ai-message"
              />
              <Button
                type="submit"
                size="icon"
                disabled={!inputValue.trim() || isThinking}
                className="h-7 w-7 bg-primary/20 hover:bg-primary/30 border border-primary/30 flex-shrink-0"
                data-testid="button-send-ai-message"
              >
                <IconSend className="w-3 h-3 text-primary" />
              </Button>
            </div>
          </form>
        </>
      )}

      {/* Clear dialog */}
      <AlertDialog open={confirmClearOpen} onOpenChange={setConfirmClearOpen}>
        <AlertDialogContent className="bg-black/95 border border-destructive/40 font-mono">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive font-mono">
              Clear Chat?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground font-mono text-xs">
              This will clear all messages in this session.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              className="bg-transparent border border-primary/30 hover:bg-primary/10 text-foreground font-mono"
              data-testid="button-cancel-clear"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={clearChat}
              className="bg-destructive/20 border border-destructive/40 hover:bg-destructive/30 text-destructive font-mono"
              data-testid="button-confirm-clear"
            >
              Clear
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default ZkAiPanel;
