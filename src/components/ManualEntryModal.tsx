import React, { useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { JournalService } from "../services/journalService";
import { MoodType, JournalSummary } from "../types";
import {
  X,
  Sparkles,
  Smile,
  Save,
  Loader2,
  BookOpen,
  Tag,
  CheckCircle2,
} from "lucide-react";

interface ManualEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaved?: () => void;
}

const MOOD_OPTIONS: Array<{ type: MoodType; emoji: string; label: string }> = [
  { type: "Calm", emoji: "😌", label: "Calm" },
  { type: "Happy", emoji: "😊", label: "Happy" },
  { type: "Grateful", emoji: "🙏", label: "Grateful" },
  { type: "Reflective", emoji: "🌙", label: "Reflective" },
  { type: "Stressed", emoji: "🤯", label: "Stressed" },
  { type: "Anxious", emoji: "⚡", label: "Anxious" },
  { type: "Sad", emoji: "😔", label: "Sad" },
  { type: "Excited", emoji: "✨", label: "Excited" },
];

export const ManualEntryModal: React.FC<ManualEntryModalProps> = ({
  isOpen,
  onClose,
  onSaved,
}) => {
  const { user } = useAuth();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [mood, setMood] = useState<MoodType>("Calm");
  const [autoSummarize, setAutoSummarize] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;
    if (!content.trim()) {
      setError("Please write some journal content.");
      return;
    }

    setIsSaving(true);
    setError(null);

    try {
      let generatedSummary: JournalSummary | undefined = undefined;

      if (autoSummarize) {
        try {
          generatedSummary = await JournalService.generateSummary({
            content,
            mood,
          });
        } catch (sumErr) {
          console.warn("Auto-summarize warning: AI summary generation skipped due to error, proceeding with entry save.", sumErr);
        }
      }

      const finalTitle = title.trim() || generatedSummary?.title || "Journal Reflection";

      await JournalService.saveEntry(user.uid, {
        title: finalTitle,
        content: content.trim(),
        mood,
        tags: generatedSummary?.keyThemes || [],
        summary: generatedSummary,
      });

      // Quietly log mood check-in as well
      JournalService.logMood(user.uid, mood, content.slice(0, 100)).catch(console.warn);

      setTitle("");
      setContent("");
      if (onSaved) onSaved();
      onClose();
    } catch (err: any) {
      console.error("Failed to save manual entry:", err);
      setError(err.message || "Failed to save journal entry.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-fade-in">
      <div className="bg-[#0D0D0D] rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-[#2A2A2A]">
        {/* Header */}
        <div className="p-5 border-b border-[#2A2A2A] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-[#1A1A1A] border border-[#333] rounded-lg text-indigo-400">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-serif italic text-[#F5F5F5]">Write Journal Entry</h2>
              <p className="text-xs text-[#888]">
                Free-form private reflection with automatic AI summarization
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-[#888] hover:text-[#CCC] hover:bg-[#1A1A1A] rounded transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 bg-red-950/40 border border-red-800/60 rounded text-red-300 text-xs">
              {error}
            </div>
          )}

          {/* Title Input */}
          <div>
            <label className="block text-xs uppercase tracking-wider font-bold text-[#888] mb-1">
              Title (Optional — Gemini will auto-generate if blank)
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Navigating change at work..."
              className="w-full px-3.5 py-2.5 bg-[#1A1A1A] border border-[#333] rounded text-xs text-[#E0E0E0] placeholder-[#555] focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>

          {/* Mood Selector */}
          <div>
            <label className="block text-xs uppercase tracking-wider font-bold text-[#888] mb-1.5 flex items-center gap-1">
              <Smile className="w-3.5 h-3.5 text-indigo-400" />
              <span>How are you feeling?</span>
            </label>
            <div className="flex items-center gap-1.5 flex-wrap">
              {MOOD_OPTIONS.map((m) => (
                <button
                  type="button"
                  key={m.type}
                  onClick={() => setMood(m.type)}
                  className={`px-3 py-1.5 rounded text-xs font-medium border flex items-center gap-1.5 transition-all cursor-pointer ${
                    mood === m.type
                      ? "bg-indigo-500/20 text-[#F5F5F5] border-indigo-500 ring-1 ring-indigo-500 font-semibold"
                      : "bg-[#1A1A1A] text-[#888] border-[#333] hover:text-[#CCC] hover:bg-[#222]"
                  }`}
                >
                  <span>{m.emoji}</span>
                  <span>{m.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Journal Content */}
          <div>
            <label className="block text-xs uppercase tracking-wider font-bold text-[#888] mb-1">
              Your Thoughts & Reflections
            </label>
            <textarea
              rows={8}
              required
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write freely here. Share what happened, how you felt, what you're learning, or what you hope for..."
              className="w-full px-3.5 py-2.5 bg-[#1A1A1A] border border-[#333] rounded text-xs text-[#E0E0E0] placeholder-[#555] focus:outline-none focus:border-indigo-500 resize-none leading-relaxed transition-colors"
            />
          </div>

          {/* Auto summarize toggle */}
          <div className="flex items-center justify-between p-3.5 bg-[#141414] rounded border border-[#2A2A2A]">
            <div className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <div className="text-xs">
                <p className="font-semibold text-[#E0E0E0]">Automatically Generate AI Summary</p>
                <p className="text-[11px] text-[#888]">
                  Extracts core themes, emotional tone, and growth takeaways
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={autoSummarize}
              onChange={(e) => setAutoSummarize(e.target.checked)}
              className="w-4 h-4 accent-indigo-500 cursor-pointer rounded"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-[#2A2A2A] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-[#888] hover:text-[#CCC] rounded transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isSaving || !content.trim()}
              className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-xs font-semibold shadow-md transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Processing & Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Journal Entry</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
