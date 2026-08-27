import React from "react";
import { JournalEntry } from "../types";
import {
  X,
  Calendar,
  Sparkles,
  CheckSquare,
  MessageSquare,
  BookOpen,
  Star,
  Trash2,
  Tag,
  Heart,
  HelpCircle,
  Clock,
  Download,
} from "lucide-react";
import Markdown from "react-markdown";

interface EntryViewerModalProps {
  entry: JournalEntry | null;
  isOpen: boolean;
  onClose: () => void;
  onToggleFavorite?: (entry: JournalEntry) => void;
  onDelete?: (entryId: string) => void;
}

const MOOD_EMOJIS: Record<string, string> = {
  Happy: "☀️",
  Calm: "🌿",
  Grateful: "🙏",
  Reflective: "🌙",
  Stressed: "🌧️",
  Anxious: "⚡",
  Sad: "💧",
  Excited: "✨",
};

export const EntryViewerModal: React.FC<EntryViewerModalProps> = ({
  entry,
  isOpen,
  onClose,
  onToggleFavorite,
  onDelete,
}) => {
  if (!isOpen || !entry) return null;

  const formattedDate = new Date(entry.createdAt).toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const formattedTime = new Date(entry.createdAt).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  const handleDownload = () => {
    const text = `# ${entry.title || "Journal Entry"}
Date: ${formattedDate} at ${formattedTime}
Mood: ${entry.mood}

${entry.summary ? `## AI Executive Summary\n${entry.summary.summary}\n\n### Key Themes\n${entry.summary.keyThemes.join(", ")}\n\n### Actionable Takeaways\n${entry.summary.actionableTakeaways.map((t) => `- ${t}`).join("\n")}\n\n### Reflection Prompt\n${entry.summary.reflectionPrompt}\n` : ""}

## Journal Content
${entry.content || ""}

${entry.conversation ? `## Conversation Record\n${entry.conversation.map((c) => `**${c.role === "user" ? "You" : "Gemini"}**: ${c.content}`).join("\n\n")}` : ""}
`;

    const blob = new Blob([text], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `journal-entry-${entry.createdAt.split("T")[0]}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-fade-in">
      <div className="bg-[#0D0D0D] rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-[#2A2A2A] flex flex-col">
        {/* Modal Header */}
        <div className="p-5 border-b border-[#2A2A2A] bg-[#0D0D0D]/95 sticky top-0 z-10 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="px-2.5 py-0.5 rounded text-[10px] font-semibold bg-[#1A1A1A] text-indigo-400 border border-[#333] flex items-center gap-1">
                <span>{MOOD_EMOJIS[entry.mood] || "🌿"}</span>
                <span>{entry.mood}</span>
              </span>
              <span className="text-xs text-[#888] flex items-center gap-1">
                <Calendar className="w-3 h-3 text-[#666]" />
                <span>{formattedDate}</span>
                <span>•</span>
                <span>{formattedTime}</span>
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-serif italic text-[#F5F5F5]">{entry.title}</h2>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={handleDownload}
              title="Download Markdown"
              className="p-2 text-[#888] hover:text-[#CCC] hover:bg-[#1A1A1A] rounded transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
            </button>

            {onToggleFavorite && (
              <button
                onClick={() => onToggleFavorite(entry)}
                title="Favorite"
                className={`p-2 rounded transition-colors cursor-pointer ${
                  entry.isFavorite
                    ? "text-amber-400 hover:bg-amber-400/10"
                    : "text-[#888] hover:text-[#CCC] hover:bg-[#1A1A1A]"
                }`}
              >
                <Star className={`w-4 h-4 ${entry.isFavorite ? "fill-amber-400" : ""}`} />
              </button>
            )}

            {onDelete && (
              <button
                onClick={() => {
                  if (confirm("Delete this entry permanently?")) {
                    onDelete(entry.id);
                    onClose();
                  }
                }}
                title="Delete"
                className="p-2 text-[#888] hover:text-red-400 hover:bg-red-950/20 rounded transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={onClose}
              className="p-2 text-[#888] hover:text-[#CCC] hover:bg-[#1A1A1A] rounded transition-colors cursor-pointer ml-1"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 text-sm text-[#CCC]">
          {/* AI Executive Summary Card */}
          {entry.summary && (
            <div className="p-5 bg-[#141414] rounded-xl border border-[#2A2A2A] shadow-xs space-y-4">
              <div className="flex items-center gap-2 text-indigo-400 font-bold text-xs tracking-wider uppercase">
                <Sparkles className="w-4 h-4" />
                <span>Automatic AI Executive Summary</span>
              </div>

              <p className="text-[#E0E0E0] text-sm leading-relaxed font-normal">
                {entry.summary.summary}
              </p>

              {/* Key themes */}
              {entry.summary.keyThemes && entry.summary.keyThemes.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  {entry.summary.keyThemes.map((theme, i) => (
                    <span
                      key={i}
                      className="px-2.5 py-1 bg-[#1A1A1A] rounded text-xs text-[#CCC] border border-[#333] font-medium"
                    >
                      #{theme}
                    </span>
                  ))}
                </div>
              )}

              {/* Actionable Takeaways */}
              {entry.summary.actionableTakeaways && entry.summary.actionableTakeaways.length > 0 && (
                <div className="p-3.5 bg-[#1A1A1A] rounded border border-[#2A2A2A] space-y-2">
                  <span className="text-xs font-semibold text-[#E0E0E0] flex items-center gap-1.5">
                    <CheckSquare className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Actionable Realizations & Habits:</span>
                  </span>
                  <ul className="space-y-1 text-xs text-[#AAA]">
                    {entry.summary.actionableTakeaways.map((takeaway, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-indigo-400 font-bold">•</span>
                        <span>{takeaway}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Gratitude & Reflection Prompt */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {entry.summary.gratitudeNote && (
                  <div className="p-3 bg-[#1A1A1A] rounded border border-[#2A2A2A] text-xs space-y-1">
                    <span className="text-indigo-300 font-medium flex items-center gap-1">
                      <Heart className="w-3 h-3 text-indigo-400" />
                      <span>Gratitude Highlight</span>
                    </span>
                    <p className="text-[#AAA] text-[11px] leading-relaxed">
                      {entry.summary.gratitudeNote}
                    </p>
                  </div>
                )}

                {entry.summary.reflectionPrompt && (
                  <div className="p-3 bg-[#1A1A1A] rounded border border-[#2A2A2A] text-xs space-y-1">
                    <span className="text-indigo-300 font-medium flex items-center gap-1">
                      <HelpCircle className="w-3 h-3 text-indigo-400" />
                      <span>Next Reflection Question</span>
                    </span>
                    <p className="text-[#AAA] text-[11px] leading-relaxed">
                      {entry.summary.reflectionPrompt}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Full Freeform Written Content (if present) */}
          {entry.content && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-[#888] uppercase tracking-wider flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                <span>Journal Text</span>
              </h3>
              <div className="p-4 bg-[#141414] rounded-xl border border-[#2A2A2A] prose prose-invert prose-sm max-w-none text-[#DDD] leading-relaxed whitespace-pre-wrap">
                {entry.content}
              </div>
            </div>
          )}

          {/* Conversation Record (if present) */}
          {entry.conversation && entry.conversation.length > 0 && (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-[#888] uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                <span>Conversation Transcript ({entry.conversation.length} turns)</span>
              </h3>

              <div className="space-y-3">
                {entry.conversation.map((c, idx) => {
                  const isUser = c.role === "user";
                  return (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-lg text-xs space-y-1.5 ${
                        isUser
                          ? "bg-indigo-950/30 border border-indigo-500/30 text-[#EEE] ml-4"
                          : "bg-[#141414] border border-[#2A2A2A] text-[#CCC] mr-4"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] text-[#888] font-medium">
                        <span>{isUser ? "You" : "Gemini Companion"}</span>
                        <span>{c.timestamp ? new Date(c.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : ""}</span>
                      </div>
                      <div className="prose prose-invert prose-sm max-w-none">
                        <Markdown>{c.content}</Markdown>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-[#0D0D0D] border-t border-[#2A2A2A] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-[#1A1A1A] hover:bg-[#222] text-[#E0E0E0] border border-[#333] rounded text-xs font-medium transition-colors cursor-pointer"
          >
            Close Details
          </button>
        </div>
      </div>
    </div>
  );
};
