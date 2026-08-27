import React, { useState, useRef, useEffect } from "react";
import { useAuth } from "../contexts/AuthContext";
import { JournalService } from "../services/journalService";
import { ChatMessage, MoodType, JournalPersona, JournalSummary } from "../types";
import {
  Send,
  Sparkles,
  BookmarkPlus,
  RotateCcw,
  Bot,
  User,
  HeartHandshake,
  Lightbulb,
  Compass,
  Smile,
  Check,
  Loader2,
  ChevronRight,
  HelpCircle,
  Clock,
  CheckCircle2,
} from "lucide-react";
import Markdown from "react-markdown";

const MOODS: Array<{ type: MoodType; label: string; emoji: string; color: string; ring: string }> = [
  { type: "Calm", label: "Calm", emoji: "😌", color: "bg-teal-500/10 text-teal-300 border-teal-500/30", ring: "ring-teal-500" },
  { type: "Happy", label: "Happy", emoji: "😊", color: "bg-amber-500/10 text-amber-300 border-amber-500/30", ring: "ring-amber-500" },
  { type: "Grateful", label: "Grateful", emoji: "🙏", color: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30", ring: "ring-emerald-500" },
  { type: "Reflective", label: "Reflective", emoji: "🌙", color: "bg-indigo-500/10 text-indigo-300 border-indigo-500/30", ring: "ring-indigo-500" },
  { type: "Stressed", label: "Stressed", emoji: "🤯", color: "bg-rose-500/10 text-rose-300 border-rose-500/30", ring: "ring-rose-500" },
  { type: "Anxious", label: "Anxious", emoji: "⚡", color: "bg-orange-500/10 text-orange-300 border-orange-500/30", ring: "ring-orange-500" },
  { type: "Sad", label: "Sad", emoji: "😔", color: "bg-blue-500/10 text-blue-300 border-blue-500/30", ring: "ring-blue-500" },
  { type: "Excited", label: "Excited", emoji: "✨", color: "bg-purple-500/10 text-purple-300 border-purple-500/30", ring: "ring-purple-500" },
];

const STARTER_PROMPTS = [
  "What is weighing most on my mind today, and how can I reframe it?",
  "What was a small moment of joy or peace I experienced recently?",
  "I'm feeling a bit overwhelmed by work and decisions. Can you help me untangle my thoughts?",
  "What is one healthy boundary I want to set for myself this week?",
  "I want to celebrate a win I had today, no matter how small.",
];

interface ChatJournalProps {
  onEntrySaved?: () => void;
}

export const ChatJournal: React.FC<ChatJournalProps> = ({ onEntrySaved }) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [currentMood, setCurrentMood] = useState<MoodType>("Calm");
  const [persona, setPersona] = useState<JournalPersona>("mindful");
  const [isTyping, setIsTyping] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [lastSavedSummary, setLastSavedSummary] = useState<JournalSummary | null>(null);
  const [showSavedSuccess, setShowSavedSuccess] = useState(false);
  const [entryTitle, setEntryTitle] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Initial welcome greeting from Gemini companion
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: "welcome-1",
          role: "model",
          content: `Welcome to your private journaling sanctuary. I'm your Gemini companion. Everything we discuss stays strictly in your isolated personal space.\n\nHow are you feeling right now, and what's on your heart or mind today?`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          mood: "Calm",
        },
      ]);
    }
  }, []);

  const handleSendMessage = async (customText?: string) => {
    const textToSend = (customText || input).trim();
    if (!textToSend || isTyping) return;

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}`,
      role: "user",
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      mood: currentMood,
    };

    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setIsTyping(true);

    // Auto log mood check-in quietly if user is logged in
    if (user?.uid) {
      JournalService.logMood(user.uid, currentMood, textToSend.slice(0, 100)).catch(console.warn);
    }

    try {
      // Send conversation context to backend
      const historyPayload = newMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await JournalService.sendChatMessage({
        messages: historyPayload.slice(0, -1),
        currentMessage: textToSend,
        mood: currentMood,
        persona,
      });

      const aiReply: ChatMessage = {
        id: `reply-${Date.now()}`,
        role: "model",
        content: res.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        mood: currentMood,
      };

      setMessages((prev) => [...prev, aiReply]);
    } catch (err: any) {
      console.error("Chat error:", err);
      const errorReply: ChatMessage = {
        id: `err-${Date.now()}`,
        role: "model",
        content: `*I had trouble processing that thought. (${err.message || "Network issue"}). Please try sending again.*`,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages((prev) => [...prev, errorReply]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Generate Automatic Summary & Save to Firestore
  const handleSaveAndSummarize = async () => {
    if (!user?.uid) return;
    if (messages.filter((m) => m.role === "user").length === 0) {
      alert("Please write at least one journal thought before saving.");
      return;
    }

    setIsSummarizing(true);
    try {
      const convData = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const summaryResult = await JournalService.generateSummary({
        conversation: convData,
        mood: currentMood,
      });

      setLastSavedSummary(summaryResult);

      const titleToUse = entryTitle.trim() || summaryResult.title || "Reflective Journal Session";

      await JournalService.saveEntry(user.uid, {
        title: titleToUse,
        conversation: convData.map((c) => ({
          ...c,
          timestamp: new Date().toISOString(),
        })),
        mood: currentMood,
        tags: summaryResult.keyThemes || [],
        summary: summaryResult,
      });

      setShowSavedSuccess(true);
      if (onEntrySaved) onEntrySaved();
      setTimeout(() => setShowSavedSuccess(false), 5000);
    } catch (err: any) {
      console.error("Save & summarize failed:", err);
      alert(`Could not save summary: ${err.message}`);
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleClearSession = () => {
    if (confirm("Clear this conversation and start a new reflective session?")) {
      setMessages([
        {
          id: `welcome-${Date.now()}`,
          role: "model",
          content: `New fresh page. I'm here whenever you're ready. What would you like to reflect on?`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          mood: currentMood,
        },
      ]);
      setLastSavedSummary(null);
      setEntryTitle("");
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-5xl mx-auto p-2 sm:p-4 gap-3">
      {/* Top Controls Bar: Mood Selector & Persona Filter */}
      <div className="bg-[#0D0D0D] rounded-xl p-3 border border-[#2A2A2A] shadow-md flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Mood Pill Selector */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <span className="text-[10px] uppercase tracking-widest text-[#555] font-bold shrink-0 mr-1 flex items-center gap-1">
            <Smile className="w-3.5 h-3.5 text-indigo-400" />
            Mood:
          </span>
          {MOODS.map((m) => {
            const isSelected = currentMood === m.type;
            return (
              <button
                key={m.type}
                onClick={() => setCurrentMood(m.type)}
                className={`px-2.5 py-1 rounded text-xs font-medium border flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                  isSelected
                    ? "bg-indigo-500/20 border-indigo-500 text-[#F5F5F5] ring-1 ring-indigo-500 font-semibold"
                    : "bg-[#1A1A1A] text-[#888] border-[#333] hover:text-[#CCC] hover:bg-[#222]"
                }`}
              >
                <span>{m.emoji}</span>
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Persona & Actions */}
        <div className="flex items-center gap-2 justify-between md:justify-end">
          {/* Persona selector */}
          <div className="flex items-center gap-1 bg-[#1A1A1A] p-1 rounded border border-[#333] text-xs">
            <button
              onClick={() => setPersona("mindful")}
              title="Mindful Companion"
              className={`px-2.5 py-1 rounded text-xs transition-all cursor-pointer ${
                persona === "mindful"
                  ? "bg-indigo-600 text-white font-medium shadow-xs"
                  : "text-[#666] hover:text-[#AAA]"
              }`}
            >
              Mindful
            </button>
            <button
              onClick={() => setPersona("socratic")}
              title="Socratic Inquiry"
              className={`px-2.5 py-1 rounded text-xs transition-all cursor-pointer ${
                persona === "socratic"
                  ? "bg-indigo-600 text-white font-medium shadow-xs"
                  : "text-[#666] hover:text-[#AAA]"
              }`}
            >
              Socratic
            </button>
            <button
              onClick={() => setPersona("stoic")}
              title="Stoic Resilience"
              className={`px-2.5 py-1 rounded text-xs transition-all cursor-pointer ${
                persona === "stoic"
                  ? "bg-indigo-600 text-white font-medium shadow-xs"
                  : "text-[#666] hover:text-[#AAA]"
              }`}
            >
              Stoic
            </button>
            <button
              onClick={() => setPersona("gratitude")}
              title="Gratitude & Wins"
              className={`px-2.5 py-1 rounded text-xs transition-all cursor-pointer ${
                persona === "gratitude"
                  ? "bg-indigo-600 text-white font-medium shadow-xs"
                  : "text-[#666] hover:text-[#AAA]"
              }`}
            >
              Gratitude
            </button>
          </div>

          {/* Action: Save & Summarize */}
          <button
            onClick={handleSaveAndSummarize}
            disabled={isSummarizing || isTyping}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold shadow-sm transition-all disabled:opacity-50 cursor-pointer"
          >
            {isSummarizing ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Summarizing...</span>
              </>
            ) : (
              <>
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>Save & Summarize</span>
              </>
            )}
          </button>

          {/* Action: Clear Session */}
          <button
            onClick={handleClearSession}
            title="Reset conversation"
            className="p-1.5 text-[#888] hover:text-[#CCC] bg-[#1A1A1A] hover:bg-[#222] border border-[#333] rounded transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Success Banner when Saved */}
      {showSavedSuccess && (
        <div className="bg-[#1A1A1A] border border-green-500/40 text-[#E0E0E0] p-3 rounded-xl text-xs flex items-center justify-between shadow-lg animate-fade-in gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
            <span>
              Journal conversation successfully summarized and saved to your private Firestore database!
            </span>
          </div>
          {onEntrySaved && (
            <button
              onClick={onEntrySaved}
              className="font-semibold text-green-400 hover:text-green-300 text-xs shrink-0 underline cursor-pointer"
            >
              View Summaries →
            </button>
          )}
        </div>
      )}

      {/* Main Conversation Stream */}
      <div className="flex-1 bg-[#111] rounded-xl border border-[#2A2A2A] p-4 sm:p-6 overflow-y-auto space-y-6 shadow-inner">
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          return (
            <div
              key={msg.id}
              className={`flex justify-${isUser ? "end" : "start"}`}
            >
              {/* Message Bubble adhering strictly to Sophisticated Dark layout */}
              <div
                className={`max-w-[85%] sm:max-w-[80%] p-4 text-sm leading-relaxed ${
                  isUser
                    ? "bg-indigo-900/20 rounded-tl-2xl rounded-bl-2xl rounded-br-2xl border border-indigo-500/30 text-[#E0E0E0]"
                    : "bg-[#1A1A1A] rounded-tr-2xl rounded-bl-2xl rounded-br-2xl border border-[#2A2A2A] text-[#E0E0E0]"
                }`}
              >
                {/* Content */}
                <div className="prose prose-invert prose-sm max-w-none space-y-2">
                  <Markdown>{msg.content}</Markdown>
                </div>

                {/* Author + Timestamp */}
                <div
                  className={`text-[10px] mt-2.5 flex items-center gap-1.5 ${
                    isUser ? "text-indigo-400/70 justify-end" : "text-[#555]"
                  }`}
                >
                  <span className="font-medium">{isUser ? "You" : "Gemini AI"}</span>
                  <span>•</span>
                  <span>{msg.timestamp}</span>
                  {msg.mood && (
                    <span className="px-1.5 py-0.2 rounded bg-black/40 text-[9px] text-[#888]">
                      {msg.mood}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-[#1A1A1A] border border-[#2A2A2A] text-[#888] rounded-tr-2xl rounded-bl-2xl rounded-br-2xl px-4 py-3 text-xs flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400 animate-spin" />
              <span>Gemini is reflecting thoughtfully...</span>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Starter Prompts Carousel (when conversation is short) */}
      {messages.length <= 2 && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-[#555] font-bold px-1">
            <Lightbulb className="w-3.5 h-3.5 text-indigo-400" />
            <span>Reflective inspiration:</span>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {STARTER_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(prompt)}
                className="px-3.5 py-1.5 rounded-full bg-[#1A1A1A] hover:bg-[#222] border border-[#333] text-[#AAA] hover:text-[#F5F5F5] text-xs whitespace-nowrap transition-all shrink-0 cursor-pointer"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Bar */}
      <div className="bg-[#0D0D0D] rounded-xl p-3 sm:p-4 border border-[#2A2A2A] shadow-xl space-y-2">
        <div className="relative flex items-center">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            placeholder="Share your thoughts with Gemini..."
            className="w-full bg-[#1A1A1A] border border-[#333] rounded-full py-3 pl-5 pr-24 text-sm focus:outline-none focus:border-indigo-500 text-[#E0E0E0] placeholder-[#555] transition-colors"
          />

          <button
            onClick={() => handleSendMessage()}
            disabled={!input.trim() || isTyping}
            className="absolute right-2 top-1.5 bottom-1.5 px-6 bg-indigo-600 rounded-full text-xs font-bold text-white hover:bg-indigo-500 transition-colors disabled:opacity-40 cursor-pointer flex items-center gap-1.5"
          >
            <span>Send</span>
            <Send className="w-3 h-3" />
          </button>
        </div>

        <div className="flex items-center justify-between text-[10px] text-[#555] px-2">
          <span>
            Mode: <strong className="text-indigo-400 capitalize">{persona}</strong> • Encrypted & Isolated
          </span>
          <span className="hidden sm:inline">Press Enter to send</span>
        </div>
      </div>
    </div>
  );
};
