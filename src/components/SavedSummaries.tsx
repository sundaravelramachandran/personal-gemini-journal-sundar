import React, { useState, useMemo } from "react";
import { useAuth } from "../contexts/AuthContext";
import { JournalService } from "../services/journalService";
import { JournalEntry, MoodType } from "../types";
import {
  Search,
  Filter,
  Star,
  Trash2,
  Calendar,
  Sparkles,
  CheckSquare,
  Tag,
  Download,
  BookOpen,
  MessageSquare,
  ArrowUpDown,
  Share2,
  Eye,
  Smile,
  Heart,
  ChevronRight,
} from "lucide-react";

interface SavedSummariesProps {
  entries: JournalEntry[];
  onSelectEntryForView: (entry: JournalEntry) => void;
  onOpenNewChat: () => void;
}

const MOOD_COLORS: Record<string, { bg: string; text: string; border: string; emoji: string }> = {
  Happy: { bg: "bg-amber-500/10", text: "text-amber-300", border: "border-amber-500/30", emoji: "😊" },
  Calm: { bg: "bg-teal-500/10", text: "text-teal-300", border: "border-teal-500/30", emoji: "😌" },
  Grateful: { bg: "bg-emerald-500/10", text: "text-emerald-300", border: "border-emerald-500/30", emoji: "🙏" },
  Reflective: { bg: "bg-indigo-500/10", text: "text-indigo-300", border: "border-indigo-500/30", emoji: "🌙" },
  Stressed: { bg: "bg-rose-500/10", text: "text-rose-300", border: "border-rose-500/30", emoji: "🤯" },
  Anxious: { bg: "bg-orange-500/10", text: "text-orange-300", border: "border-orange-500/30", emoji: "⚡" },
  Sad: { bg: "bg-blue-500/10", text: "text-blue-300", border: "border-blue-500/30", emoji: "😔" },
  Excited: { bg: "bg-purple-500/10", text: "text-purple-300", border: "border-purple-500/30", emoji: "✨" },
};

export const SavedSummaries: React.FC<SavedSummariesProps> = ({
  entries,
  onSelectEntryForView,
  onOpenNewChat,
}) => {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMoodFilter, setSelectedMoodFilter] = useState<string>("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [sortBy, setSortBy] = useState<"newest" | "oldest">("newest");

  // Filtering & Sorting
  const filteredEntries = useMemo(() => {
    return entries
      .filter((entry) => {
        // Favorites filter
        if (favoritesOnly && !entry.isFavorite) return false;

        // Mood filter
        if (selectedMoodFilter !== "all" && entry.mood !== selectedMoodFilter) return false;

        // Search keyword filter
        if (searchTerm.trim()) {
          const term = searchTerm.toLowerCase();
          const matchTitle = entry.title?.toLowerCase().includes(term);
          const matchSummary = entry.summary?.summary?.toLowerCase().includes(term);
          const matchContent = entry.content?.toLowerCase().includes(term);
          const matchThemes = entry.tags?.some((t) => t.toLowerCase().includes(term)) ||
            entry.summary?.keyThemes?.some((t) => t.toLowerCase().includes(term));
          return matchTitle || matchSummary || matchContent || matchThemes;
        }

        return true;
      })
      .sort((a, b) => {
        const timeA = new Date(a.createdAt).getTime();
        const timeB = new Date(b.createdAt).getTime();
        return sortBy === "newest" ? timeB - timeA : timeA - timeB;
      });
  }, [entries, searchTerm, selectedMoodFilter, favoritesOnly, sortBy]);

  const handleToggleFavorite = async (e: React.MouseEvent, entry: JournalEntry) => {
    e.stopPropagation();
    if (!user?.uid) return;
    try {
      await JournalService.toggleFavorite(user.uid, entry.id, Boolean(entry.isFavorite));
    } catch (err) {
      console.error("Failed to toggle favorite:", err);
    }
  };

  const handleDeleteEntry = async (e: React.MouseEvent, entryId: string) => {
    e.stopPropagation();
    if (!user?.uid) return;
    if (confirm("Are you sure you want to permanently delete this journal entry and summary?")) {
      try {
        await JournalService.deleteEntry(user.uid, entryId);
      } catch (err) {
        console.error("Failed to delete entry:", err);
      }
    }
  };

  const handleExportMarkdown = () => {
    if (entries.length === 0) return;
    const mdContent = entries
      .map((e) => {
        const dateStr = new Date(e.createdAt).toLocaleString();
        return `# ${e.title || "Journal Entry"}
**Date:** ${dateStr} | **Mood:** ${e.mood}
${e.summary ? `\n### 🤖 AI Summary\n${e.summary.summary}\n\n**Key Themes:** ${e.summary.keyThemes.join(", ")}\n\n**Actionable Takeaways:**\n${e.summary.actionableTakeaways.map((t) => `- ${t}`).join("\n")}` : ""}

${e.content ? `\n### 📝 Content\n${e.content}` : ""}
${e.conversation ? `\n### 💬 Conversation\n${e.conversation.map((c) => `**${c.role === "user" ? "You" : "Gemini"}**: ${c.content}`).join("\n\n")}` : ""}
\n---\n`;
      })
      .join("\n");

    const blob = new Blob([mdContent], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `personal-gemini-journal-${new Date().toISOString().split("T")[0]}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header & Stats Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#0D0D0D] p-5 rounded-xl border border-[#2A2A2A] shadow-md">
        <div>
          <h1 className="text-xl sm:text-2xl font-serif italic tracking-tight text-[#F5F5F5] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" />
            <span>Saved Journal Entries & AI Summaries</span>
          </h1>
          <p className="text-xs text-[#888] mt-1">
            Securely stored in your personal isolated Firestore collection.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExportMarkdown}
            disabled={entries.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-[#1A1A1A] hover:bg-[#222] disabled:opacity-40 text-[#AAA] border border-[#333] rounded text-xs font-medium transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-indigo-400" />
            <span>Export Markdown</span>
          </button>

          <button
            onClick={onOpenNewChat}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-xs font-semibold transition-all shadow-sm cursor-pointer"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>New AI Session</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="bg-[#0D0D0D] p-4 rounded-xl border border-[#2A2A2A] shadow-sm flex flex-col md:flex-row gap-3 items-center justify-between">
        {/* Search input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#666] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search entries, takeaways, themes..."
            className="w-full pl-9 pr-3 py-2 bg-[#1A1A1A] border border-[#333] rounded text-xs text-[#E0E0E0] placeholder-[#555] focus:outline-none focus:border-indigo-500 transition-colors"
          />
        </div>

        {/* Mood filter & toggles */}
        <div className="flex items-center gap-2 w-full md:w-auto flex-wrap">
          {/* Mood filter dropdown */}
          <div className="flex items-center gap-1 bg-[#1A1A1A] border border-[#333] rounded px-2.5 py-1.5 text-xs">
            <Filter className="w-3.5 h-3.5 text-[#888]" />
            <select
              value={selectedMoodFilter}
              onChange={(e) => setSelectedMoodFilter(e.target.value)}
              className="bg-transparent text-[#E0E0E0] text-xs focus:outline-none cursor-pointer pr-1"
            >
              <option value="all" className="bg-[#1A1A1A]">All Moods</option>
              <option value="Calm" className="bg-[#1A1A1A]">😌 Calm</option>
              <option value="Happy" className="bg-[#1A1A1A]">😊 Happy</option>
              <option value="Grateful" className="bg-[#1A1A1A]">🙏 Grateful</option>
              <option value="Reflective" className="bg-[#1A1A1A]">🌙 Reflective</option>
              <option value="Stressed" className="bg-[#1A1A1A]">🤯 Stressed</option>
              <option value="Anxious" className="bg-[#1A1A1A]">⚡ Anxious</option>
              <option value="Sad" className="bg-[#1A1A1A]">😔 Sad</option>
              <option value="Excited" className="bg-[#1A1A1A]">✨ Excited</option>
            </select>
          </div>

          {/* Favorites filter toggle */}
          <button
            onClick={() => setFavoritesOnly(!favoritesOnly)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded border text-xs font-medium transition-colors cursor-pointer ${
              favoritesOnly
                ? "bg-amber-500/20 text-amber-300 border-amber-500/40"
                : "bg-[#1A1A1A] text-[#888] border-[#333] hover:text-[#CCC]"
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${favoritesOnly ? "fill-amber-400 text-amber-400" : ""}`} />
            <span>Favorites</span>
          </button>

          {/* Sort By Toggle */}
          <button
            onClick={() => setSortBy(sortBy === "newest" ? "oldest" : "newest")}
            className="flex items-center gap-1 px-3 py-1.5 rounded bg-[#1A1A1A] text-[#888] hover:text-[#CCC] border border-[#333] text-xs transition-colors cursor-pointer"
          >
            <ArrowUpDown className="w-3.5 h-3.5" />
            <span className="capitalize">{sortBy}</span>
          </button>
        </div>
      </div>

      {/* Entries List */}
      {filteredEntries.length === 0 ? (
        <div className="text-center py-16 px-4 bg-[#0D0D0D] rounded-xl border border-dashed border-[#2A2A2A]">
          <div className="w-12 h-12 rounded-xl bg-[#1A1A1A] text-[#888] flex items-center justify-center mx-auto mb-3">
            <BookOpen className="w-6 h-6" />
          </div>
          <h3 className="text-base font-serif italic text-[#F5F5F5]">No journal entries found</h3>
          <p className="text-xs text-[#888] max-w-sm mx-auto mt-1">
            {searchTerm || selectedMoodFilter !== "all" || favoritesOnly
              ? "Try adjusting your search terms or filters."
              : "Start a conversation with your Gemini Companion or write a journal entry to automatically generate summaries."}
          </p>
          <button
            onClick={onOpenNewChat}
            className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-xs font-semibold transition-colors shadow-sm inline-flex items-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Start Journaling with AI</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredEntries.map((entry) => {
            const moodStyle = MOOD_COLORS[entry.mood] || MOOD_COLORS.Calm;
            const formattedDate = new Date(entry.createdAt).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
            });
            const formattedTime = new Date(entry.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            });

            return (
              <div
                key={entry.id}
                onClick={() => onSelectEntryForView(entry)}
                className="bg-[#1A1A1A] hover:bg-[#151515] rounded-xl border border-[#2A2A2A] hover:border-indigo-500/40 p-5 shadow-sm transition-all flex flex-col justify-between cursor-pointer group space-y-4"
              >
                {/* Card Top: Date, Mood Badge, Favorite & Delete */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs text-[#888]">
                    <Calendar className="w-3.5 h-3.5 text-[#666]" />
                    <span>{formattedDate}</span>
                    <span>•</span>
                    <span className="text-[#666]">{formattedTime}</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Mood tag */}
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-medium border flex items-center gap-1 ${moodStyle.bg} ${moodStyle.text} ${moodStyle.border}`}
                    >
                      <span>{moodStyle.emoji}</span>
                      <span>{entry.mood}</span>
                    </span>

                    {/* Star favorite */}
                    <button
                      onClick={(e) => handleToggleFavorite(e, entry)}
                      className={`p-1.5 rounded transition-colors cursor-pointer ${
                        entry.isFavorite
                          ? "text-amber-400 hover:bg-amber-400/10"
                          : "text-[#666] hover:text-[#AAA] hover:bg-[#222]"
                      }`}
                    >
                      <Star className={`w-4 h-4 ${entry.isFavorite ? "fill-amber-400" : ""}`} />
                    </button>

                    {/* Delete entry */}
                    <button
                      onClick={(e) => handleDeleteEntry(e, entry.id)}
                      className="p-1.5 text-[#666] hover:text-rose-400 hover:bg-rose-950/30 rounded transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Title */}
                <div>
                  <h3 className="text-base font-serif italic text-[#F5F5F5] group-hover:text-indigo-300 transition-colors line-clamp-1">
                    {entry.title || "Reflective Journal Entry"}
                  </h3>
                </div>

                {/* AI Executive Summary Box */}
                {entry.summary?.summary ? (
                  <div className="p-3 bg-[#0D0D0D] rounded-lg border border-[#2A2A2A] text-xs text-[#AAA] space-y-2">
                    <div className="flex items-center gap-1.5 text-indigo-400 font-medium text-[11px]">
                      <Sparkles className="w-3 h-3" />
                      <span>AI Summary</span>
                    </div>
                    <p className="line-clamp-3 leading-relaxed text-[#CCC]">
                      {entry.summary.summary}
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-[#888] line-clamp-3 leading-relaxed">
                    {entry.content || "Multi-turn conversation with Gemini AI companion."}
                  </p>
                )}

                {/* Themes & Takeaways Snippet */}
                {entry.summary?.keyThemes && entry.summary.keyThemes.length > 0 && (
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {entry.summary.keyThemes.slice(0, 3).map((theme, i) => (
                      <span
                        key={i}
                        className="px-2 py-0.5 bg-[#0D0D0D] rounded text-[10px] text-[#888] border border-[#333]"
                      >
                        #{theme}
                      </span>
                    ))}
                    {entry.summary.keyThemes.length > 3 && (
                      <span className="text-[10px] text-[#555]">
                        +{entry.summary.keyThemes.length - 3} more
                      </span>
                    )}
                  </div>
                )}

                {/* Footer action */}
                <div className="pt-2 border-t border-[#2A2A2A] flex items-center justify-between text-xs text-[#888]">
                  <span className="flex items-center gap-1 text-[11px]">
                    {entry.conversation ? (
                      <>
                        <MessageSquare className="w-3.5 h-3.5 text-indigo-400" />
                        <span>{entry.conversation.length} turns</span>
                      </>
                    ) : (
                      <>
                        <BookOpen className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Journal entry</span>
                      </>
                    )}
                  </span>

                  <span className="flex items-center gap-1 text-indigo-400 group-hover:translate-x-0.5 transition-transform font-medium">
                    <span>View details</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
