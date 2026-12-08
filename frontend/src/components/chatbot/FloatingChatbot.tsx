"use client";

import React, { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  Sparkles,
  MessageSquare,
  X,
  Send,
  Loader2,
  Trash2,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Bot,
  User as UserIcon,
  RefreshCw,
  AlertCircle,
  FileText,
  CheckCircle2,
  Cpu,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import {
  queryChatbotApi,
  ChatMessageItem,
  SourceCitationItem,
} from "@/lib/api/chatbot";
import { ChatMessageContent } from "./ChatMessageContent";

interface MessageWithSources extends ChatMessageItem {
  sources?: SourceCitationItem[];
  model_used?: string | null;
  is_live_llm?: boolean;
  failed?: boolean;
}

export const FloatingChatbot: React.FC = () => {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [inputMessage, setInputMessage] = useState("");
  const [messages, setMessages] = useState<MessageWithSources[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorState, setErrorState] = useState<string | null>(null);
  const [expandedSources, setExpandedSources] = useState<Record<number, boolean>>({});

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Derive current criterion context from URL pathname
  const currentCriterion = pathname?.includes("/criteria/c3")
    ? "C3"
    : pathname?.includes("/criteria/c4")
    ? "C4"
    : pathname?.includes("/criteria/c5")
    ? "C5"
    : pathname?.includes("/criteria/c6")
    ? "C6"
    : undefined;

  const criterionLabel = currentCriterion
    ? currentCriterion === "C3"
      ? "Criterion 3: Course Outcomes & Program Outcomes (120M)"
      : currentCriterion === "C4"
      ? "Criterion 4: Students' Performance (150M)"
      : currentCriterion === "C5"
      ? "Criterion 5: Faculty Information & Contributions (200M)"
      : "Criterion 6: Facilities & Technical Support (80M)"
    : "Institutional Digital Twin (550 Statutory Marks)";

  // Starter questions from Phase 4 specification
  const suggestedQuestions = [
    "Explain NBA Criterion C3.",
    "Analyze our department's readiness.",
    "What are our major gaps?",
    "What evidence is missing?",
    "How should we prepare for the NBA inspection?",
    "Analyze our C5 readiness.",
    "What corrective actions should we prioritize?",
  ];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen, isLoading]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = textToSend || inputMessage.trim();
    if (!text || isLoading) return;

    setErrorState(null);
    const userMsg: MessageWithSources = { role: "user", content: text };
    setMessages((prev) => [...prev, userMsg]);
    setInputMessage("");
    setIsLoading(true);

    try {
      const historyPayload = messages
        .filter((m) => !m.failed)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      const res = await queryChatbotApi({
        message: text,
        criterion_context: currentCriterion,
        history: historyPayload,
      });

      const assistantMsg: MessageWithSources = {
        role: "assistant",
        content: res.answer,
        sources: res.sources,
        model_used: res.model_used,
        is_live_llm: res.is_live_llm,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      const errorMsg =
        err instanceof Error
          ? err.message
          : "Unable to retrieve response from accreditation assistant.";
      setErrorState(errorMsg);
      const assistantMsg: MessageWithSources = {
        role: "assistant",
        content: `Error: ${errorMsg}. Please ensure your network connection and session are active.`,
        failed: true,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRetryLast = () => {
    const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
    if (lastUserMsg) {
      // Remove failed assistant message
      setMessages((prev) => prev.filter((m) => !m.failed));
      handleSendMessage(lastUserMsg.content);
    }
  };

  const toggleSources = (index: number) => {
    setExpandedSources((prev) => ({ ...prev, [index]: !prev[index] }));
  };

  const handleClearChat = () => {
    setMessages([]);
    setErrorState(null);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {/* Floating Trigger Button */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="group flex items-center gap-2.5 rounded-full bg-[#185C4A] px-4 py-3 text-white shadow-xl hover:bg-[#124739] transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95 border border-[#21735D]"
          aria-label="Open NBA Accreditation Assistant"
        >
          <Sparkles className="h-5 w-5 text-[#88D0C0] group-hover:rotate-12 transition-transform" />
          <span className="text-xs font-bold tracking-wide">NBA Assistant</span>
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-300"></span>
          </span>
        </button>
      )}

      {/* Floating Chat Drawer Window */}
      {isOpen && (
        <div className="flex flex-col w-[390px] sm:w-[440px] h-[600px] max-h-[85vh] rounded-2xl border border-[#E3E7DE] bg-[#F7F8F4] shadow-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-[#185C4A] text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 backdrop-blur-xs">
                <Bot className="h-4.5 w-4.5 text-[#88D0C0]" />
              </div>
              <div>
                <h3 className="text-xs font-bold tracking-wide flex items-center gap-1.5">
                  NBA Accreditation Assistant
                  <span className="rounded bg-[#21735D] px-1.5 py-0.2 text-[9px] font-semibold text-emerald-200 uppercase">
                    Tier-II
                  </span>
                </h3>
                <p className="text-[10px] text-[#A3D9CE]">January 2025 Manual • Groq & RAG Grounded</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearChat}
                  title="Clear conversation"
                  className="rounded-md p-1.5 text-[#A3D9CE] hover:text-white hover:bg-white/10 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close assistant"
                className="rounded-md p-1.5 text-[#A3D9CE] hover:text-white hover:bg-white/10 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Active Context Banner */}
          <div className="px-4 py-2 bg-[#EAF3EF] border-b border-[#C2DFD7] flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#185C4A] truncate max-w-[280px]">
              {criterionLabel}
            </span>
            <span className="rounded-full bg-white px-2 py-0.5 font-bold text-[9px] text-[#185C4A] border border-[#C2DFD7] shrink-0">
              550 Marks
            </span>
          </div>

          {/* Messages Container */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
            {messages.length === 0 ? (
              <div className="space-y-4 pt-1">
                {/* Introduction Card */}
                <div className="rounded-xl border border-[#E3E7DE] bg-white p-4 shadow-2xs">
                  <div className="flex items-center gap-2 text-[#185C4A] font-bold text-xs mb-1.5">
                    <Sparkles className="h-4 w-4 text-[#438F83]" />
                    <span>Accreditation Intelligence Assistant</span>
                  </div>
                  <p className="text-xs text-[#26332F] leading-relaxed">
                    I am grounded in the <strong>January 2025 NBA UG Engineering Tier-II SAR Manual</strong> and your department's live accreditation database.
                  </p>
                  <div className="mt-2 text-[11px] text-[#78847F] space-y-1">
                    <div>• <strong>Criteria 3, 4, 5, 6:</strong> 550 total statutory marks</div>
                    <div>• <strong>Deterministic Safety:</strong> Official numbers originate strictly from the Python calculation engine</div>
                    <div>• <strong>Evidence & Gaps:</strong> Live tracking of vault documents, audit gaps, and corrective actions</div>
                  </div>
                </div>

                {/* Suggested Questions */}
                <div className="space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#78847F]">
                    Suggested Inquiries
                  </span>
                  <div className="space-y-1.5">
                    {suggestedQuestions.map((q, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleSendMessage(q)}
                        className="w-full text-left rounded-lg border border-[#E3E7DE] bg-white px-3 py-2 text-xs text-[#26332F] hover:border-[#185C4A] hover:bg-[#EAF3EF] hover:text-[#185C4A] transition-colors shadow-2xs font-medium"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isUser = msg.role === "user";
                return (
                  <div
                    key={idx}
                    className={cn("flex flex-col space-y-1", isUser ? "items-end" : "items-start")}
                  >
                    <div
                      className={cn(
                        "max-w-[90%] rounded-xl px-3.5 py-2.5 shadow-2xs text-xs leading-relaxed",
                        isUser
                          ? "bg-[#185C4A] text-white rounded-br-none"
                          : msg.failed
                          ? "bg-[#FFF6F6] text-[#C65D55] border border-[#F2C7C4] rounded-bl-none"
                          : "bg-white text-[#26332F] border border-[#E3E7DE] rounded-bl-none"
                      )}
                    >
                      {/* Engine Badge on Assistant Messages */}
                      {!isUser && !msg.failed && (
                        <div className="flex items-center gap-1.5 mb-1.5 pb-1 border-b border-[#F0F2ED] text-[10px] text-[#78847F]">
                          {msg.is_live_llm ? (
                            <>
                              <Cpu className="h-3 w-3 text-emerald-600" />
                              <span className="font-semibold text-emerald-700">Groq LLM ({msg.model_used || "llama-3.3-70b"})</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="h-3 w-3 text-[#185C4A]" />
                              <span className="font-semibold text-[#185C4A]">Verified Deterministic Engine</span>
                            </>
                          )}
                        </div>
                      )}

                      <ChatMessageContent content={msg.content} isUser={isUser} />

                      {/* Error Retry Option */}
                      {msg.failed && (
                        <div className="mt-2 pt-2 border-t border-[#F2C7C4] flex items-center justify-between">
                          <span className="text-[10px] font-semibold">Query failed</span>
                          <button
                            type="button"
                            onClick={handleRetryLast}
                            className="flex items-center gap-1 text-[10px] font-bold text-[#C65D55] hover:underline cursor-pointer"
                          >
                            <RefreshCw className="h-3 w-3" />
                            <span>Retry</span>
                          </button>
                        </div>
                      )}

                      {/* Sources / Citations */}
                      {msg.sources && msg.sources.length > 0 && (
                        <div className="mt-2.5 pt-2 border-t border-[#E3E7DE] text-[11px]">
                          <button
                            type="button"
                            onClick={() => toggleSources(idx)}
                            className="flex items-center gap-1 font-semibold text-[#185C4A] hover:underline cursor-pointer"
                          >
                            <BookOpen className="h-3 w-3 text-[#438F83]" />
                            <span>
                              {msg.sources.length} Verified Citation
                              {msg.sources.length > 1 ? "s" : ""}
                            </span>
                            {expandedSources[idx] ? (
                              <ChevronUp className="h-3 w-3 ml-0.5" />
                            ) : (
                              <ChevronDown className="h-3 w-3 ml-0.5" />
                            )}
                          </button>

                          {expandedSources[idx] && (
                            <div className="mt-1.5 space-y-1.5 pl-0.5">
                              {msg.sources.map((src, sIdx) => (
                                <div
                                  key={sIdx}
                                  className="rounded-lg bg-[#F7F8F4] p-2 border border-[#E3E7DE] text-[10px]"
                                >
                                  <div className="font-bold text-[#185C4A] flex items-center gap-1">
                                    <FileText className="h-3 w-3 text-[#438F83]" />
                                    <span>{src.title}</span>
                                  </div>
                                  {src.section && (
                                    <div className="text-[#78847F] font-medium">{src.section}</div>
                                  )}
                                  <div className="mt-1 text-[#26332F] italic bg-white p-1.5 rounded border border-[#EBEFE8]">
                                    "{src.snippet}"
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {isLoading && (
              <div className="flex items-center gap-2 text-xs text-[#78847F] bg-white border border-[#E3E7DE] rounded-xl px-3.5 py-2.5 w-max shadow-2xs">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#185C4A]" />
                <span>Consulting Tier-II manual & live department records...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 bg-white border-t border-[#E3E7DE] flex items-center gap-2"
          >
            <input
              type="text"
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              placeholder="Ask about Tier-II readiness, gaps, formulas..."
              className="flex-1 rounded-lg border border-[#D1D8CD] px-3 py-2 text-xs focus:border-[#185C4A] focus:outline-hidden bg-[#FBFDFB]"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !inputMessage.trim()}
              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#185C4A] text-white hover:bg-[#124739] disabled:opacity-40 transition-colors shrink-0 cursor-pointer"
              title="Send message"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
