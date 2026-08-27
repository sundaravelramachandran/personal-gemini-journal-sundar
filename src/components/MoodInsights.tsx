import React, { useState, useMemo } from "react";
import { useAuth } from "../contexts/AuthContext";
import { JournalService } from "../services/journalService";
import { JournalEntry, MoodLog, WeeklyReflection, MoodType } from "../types";
import {
  BarChart3,
  Sparkles,
  TrendingUp,
  Heart,
  Smile,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  Plus,
  Loader2,
  Clock,
  Compass,
  Lightbulb,
  Award,
  BookOpen,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface MoodInsightsProps {
  entries: JournalEntry[];
  moodLogs: MoodLog[];
  weeklyReflections: WeeklyReflection[];
  onOpenChat: () => void;
}

const ALL_MOODS: Array<{ type: MoodType; label: string; emoji: string; bg: string; text: string; barColor: string }> = [
  { type: "Calm", label: "Calm", emoji: "😌", bg: "bg-teal-500/10", text: "text-teal-300", barColor: "bg-indigo-500" },
  { type: "Happy", label: "Happy", emoji: "😊", bg: "bg-amber-500/10", text: "text-amber-300", barColor: "bg-indigo-500" },
  { type: "Grateful", label: "Grateful", emoji: "🙏", bg: "bg-emerald-500/10", text: "text-emerald-300", barColor: "bg-indigo-500" },
  { type: "Reflective", label: "Reflective", emoji: "🌙", bg: "bg-indigo-500/10", text: "text-indigo-300", barColor: "bg-indigo-500" },
  { type: "Stressed", label: "Stressed", emoji: "🤯", bg: "bg-rose-500/10", text: "text-rose-300", barColor: "bg-rose-500" },
  { type: "Anxious", label: "Anxious", emoji: "⚡", bg: "bg-orange-500/10", text: "text-orange-300", barColor: "bg-orange-500" },
  { type: "Sad", label: "Sad", emoji: "😔", bg: "bg-blue-500/10", text: "text-blue-300", barColor: "bg-blue-500" },
  { type: "Excited", label: "Excited", emoji: "✨", bg: "bg-purple-500/10", text: "text-purple-300", barColor: "bg-purple-500" },
];

export const MoodInsights: React.FC<MoodInsightsProps> = ({
  entries,
  moodLogs,
  weeklyReflections,
  onOpenChat,
}) => {
  const { user } = useAuth();

  // Quick check-in state
  const [selectedMood, setSelectedMood] = useState<MoodType>("Calm");
  const [intensity, setIntensity] = useState(3);
  const [moodNote, setMoodNote] = useState("");
  const [isLoggingMood, setIsLoggingMood] = useState(false);
  const [logSuccess, setLogSuccess] = useState(false);

  // Reflection generation state
  const [isGeneratingReflection, setIsGeneratingReflection] = useState(false);
  const [expandedReflectionId, setExpandedReflectionId] = useState<string | null>(null);

  // Combine entries and mood logs to get holistic mood counts
  const moodAnalytics = useMemo(() => {
    const counts: Record<string, number> = {};
    ALL_MOODS.forEach((m) => (counts[m.type] = 0));

    entries.forEach((e) => {
      if (counts[e.mood] !== undefined) counts[e.mood]++;
      else counts[e.mood] = 1;
    });

    moodLogs.forEach((m) => {
      if (counts[m.mood] !== undefined) counts[m.mood]++;
      else counts[m.mood] = 1;
    });

    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    const sorted = Object.entries(counts)
      .map(([mood, count]) => ({
        mood: mood as MoodType,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    const dominant = sorted[0]?.count > 0 ? sorted[0].mood : "Calm";

    return { counts, total, sorted, dominant };
  }, [entries, moodLogs]);

  // Last 7 days timeline events
  const last7DaysData = useMemo(() => {
    const days: Array<{ dateStr: string; dayLabel: string; moods: Array<{ emoji: string; label: string }> }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      const dayLabel = d.toLocaleDateString(undefined, { weekday: "short" });

      const dayEntries = entries.filter((e) => e.createdAt.startsWith(dateStr));
      const dayLogs = moodLogs.filter((m) => m.date === dateStr);

      const moodsList = [
        ...dayEntries.map((e) => ({
          emoji: ALL_MOODS.find((m) => m.type === e.mood)?.emoji || "📝",
          label: e.mood,
        })),
        ...dayLogs.map((m) => ({
          emoji: ALL_MOODS.find((al) => al.type === m.mood)?.emoji || "🌿",
          label: m.mood,
        })),
      ];

      days.push({ dateStr, dayLabel, moods: moodsList });
    }
    return days;
  }, [entries, moodLogs]);

  // Handle Quick Mood Log submission
  const handleLogMood = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.uid) return;

    setIsLoggingMood(true);
    try {
      await JournalService.logMood(user.uid, selectedMood, moodNote, intensity);
      setMoodNote("");
      setLogSuccess(true);
      setTimeout(() => setLogSuccess(false), 3000);
    } catch (err) {
      console.error("Failed to log mood:", err);
    } finally {
      setIsLoggingMood(false);
    }
  };

  // Handle Private Weekly Reflection Generation
  const handleGenerateWeeklyReflection = async () => {
    if (!user?.uid) return;
    if (entries.length === 0 && moodLogs.length === 0) {
      alert("Please log at least one mood check-in or journal entry before generating insights.");
      return;
    }

    setIsGeneratingReflection(true);
    try {
      const insight = await JournalService.generateMoodInsights({
        entries: entries.map((e) => ({
          date: e.createdAt.split("T")[0],
          mood: e.mood,
          title: e.title,
          summary: e.summary?.summary || e.content,
        })),
        moodLogs: moodLogs.map((m) => ({
          date: m.date,
          mood: m.mood,
          note: m.note,
        })),
        timeRange: "Past 7-14 days",
      });

      const refId = await JournalService.saveWeeklyReflection(user.uid, {
        ...insight,
        periodLabel: `Week of ${new Date().toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}`,
      });

      setExpandedReflectionId(refId);
    } catch (err: any) {
      console.error("Weekly reflection error:", err);
      alert(`Could not generate reflection: ${err.message}`);
    } finally {
      setIsGeneratingReflection(false);
    }
  };

  const latestReflection = weeklyReflections[0];

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      {/* Header Banner */}
      <div className="bg-[#0D0D0D] p-5 rounded-xl border border-[#2A2A2A] shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-[#1A1A1A] border border-[#333] rounded-lg text-indigo-400">
              <BarChart3 className="w-5 h-5" />
            </div>
            <h1 className="text-xl sm:text-2xl font-serif italic tracking-tight text-[#F5F5F5]">
              Mood Insights & Weekly Reflections
            </h1>
          </div>
          <p className="text-xs text-[#888] mt-1">
            Private emotional patterns analyzed strictly from your own authorized journal entries.
          </p>
        </div>

        <button
          onClick={handleGenerateWeeklyReflection}
          disabled={isGeneratingReflection}
          className="flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded text-xs font-semibold shadow-md transition-all cursor-pointer shrink-0"
        >
          {isGeneratingReflection ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Analyzing Journal Data...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              <span>Generate Weekly Reflection</span>
            </>
          )}
        </button>
      </div>

      {/* Top Grid: Quick Mood Check-In & 7-Day Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Mood Logger Card */}
        <div className="bg-[#0D0D0D] p-5 rounded-xl border border-[#2A2A2A] shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs uppercase tracking-widest font-bold text-[#AAA] flex items-center gap-1.5">
                <Smile className="w-3.5 h-3.5 text-indigo-400" />
                <span>Daily Mood Check-In</span>
              </h2>
              <span className="text-[10px] text-[#666]">Instant Log</span>
            </div>

            {logSuccess && (
              <div className="p-2.5 mb-3 bg-[#1A1A1A] border border-green-500/40 text-green-400 rounded text-xs flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Check-in saved securely!</span>
              </div>
            )}

            <form onSubmit={handleLogMood} className="space-y-3">
              {/* Mood selection grid */}
              <div className="grid grid-cols-4 gap-1.5">
                {ALL_MOODS.map((m) => {
                  const isSelected = selectedMood === m.type;
                  return (
                    <button
                      type="button"
                      key={m.type}
                      onClick={() => setSelectedMood(m.type)}
                      className={`p-2 rounded border text-center transition-all flex flex-col items-center gap-1 cursor-pointer ${
                        isSelected
                          ? "bg-indigo-500/20 border-indigo-500 text-[#F5F5F5] ring-1 ring-indigo-500 font-semibold"
                          : "bg-[#1A1A1A] border-[#333] text-[#888] hover:text-[#CCC] hover:bg-[#222]"
                      }`}
                    >
                      <span className="text-base">{m.emoji}</span>
                      <span className="text-[10px] leading-tight truncate w-full">{m.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Intensity Slider */}
              <div className="space-y-1 pt-1">
                <div className="flex justify-between text-[11px] text-[#888]">
                  <span>Intensity</span>
                  <span className="text-indigo-400 font-semibold">{intensity} / 5</span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="5"
                  value={intensity}
                  onChange={(e) => setIntensity(Number(e.target.value))}
                  className="w-full accent-indigo-500 h-1.5 bg-[#222] rounded cursor-pointer"
                />
              </div>

              {/* Optional short note */}
              <div>
                <input
                  type="text"
                  value={moodNote}
                  onChange={(e) => setMoodNote(e.target.value)}
                  placeholder="Optional micro-note..."
                  className="w-full px-3 py-2 bg-[#1A1A1A] border border-[#333] rounded text-xs text-[#E0E0E0] placeholder-[#555] focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>

              <button
                type="submit"
                disabled={isLoggingMood}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-xs font-semibold transition-colors shadow-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save Check-In</span>
              </button>
            </form>
          </div>
        </div>

        {/* 7-Day Timeline & Dominant Mood */}
        <div className="lg:col-span-2 bg-[#0D0D0D] p-5 rounded-xl border border-[#2A2A2A] shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs uppercase tracking-widest font-bold text-[#AAA] flex items-center gap-2">
                <Calendar className="w-3.5 h-3.5 text-indigo-400" />
                <span>7-Day Mood Trajectory</span>
              </h2>
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#888]">Dominant:</span>
                <span className="px-2 py-0.5 rounded bg-[#1A1A1A] text-indigo-400 border border-[#333] font-semibold text-[11px]">
                  {moodAnalytics.dominant}
                </span>
              </div>
            </div>

            {/* 7 Day Blocks */}
            <div className="grid grid-cols-7 gap-2">
              {last7DaysData.map((day, idx) => {
                const hasActivity = day.moods.length > 0;
                return (
                  <div
                    key={idx}
                    className={`p-2.5 rounded border flex flex-col items-center justify-between min-h-[96px] text-center transition-all ${
                      hasActivity
                        ? "bg-[#1A1A1A] border-[#333] text-[#F5F5F5]"
                        : "bg-[#111] border-[#222] text-[#555]"
                    }`}
                  >
                    <span className="text-[10px] uppercase font-semibold text-[#888]">{day.dayLabel}</span>

                    <div className="flex flex-wrap justify-center gap-1 my-1">
                      {hasActivity ? (
                        day.moods.slice(0, 3).map((m, mIdx) => (
                          <span key={mIdx} title={m.label} className="text-sm">
                            {m.emoji}
                          </span>
                        ))
                      ) : (
                        <span className="text-[#444] text-xs">—</span>
                      )}
                    </div>

                    <span className="text-[9px] text-[#666]">
                      {hasActivity ? `${day.moods.length} logs` : "Quiet"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Mood Distribution Progress Bars */}
          <div className="pt-2 border-t border-[#2A2A2A] space-y-2">
            <span className="text-[10px] uppercase tracking-widest font-bold text-[#888]">Frequency Breakdown</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {moodAnalytics.sorted.slice(0, 4).map((item) => {
                const moodObj = ALL_MOODS.find((m) => m.type === item.mood);
                return (
                  <div key={item.mood} className="p-2 bg-[#1A1A1A] rounded border border-[#2A2A2A] space-y-1">
                    <div className="flex justify-between items-center text-[11px]">
                      <span className="flex items-center gap-1 text-[#CCC]">
                        <span>{moodObj?.emoji}</span>
                        <span>{item.mood}</span>
                      </span>
                      <span className="font-semibold text-[#F5F5F5]">{item.percentage}%</span>
                    </div>
                    <div className="w-full h-1 bg-[#222] rounded overflow-hidden">
                      <div
                        className="h-full bg-indigo-500 rounded"
                        style={{ width: `${item.percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Featured Weekly Reflection Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-serif italic text-[#F5F5F5] flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400" />
            <span>AI Weekly Reflections</span>
          </h2>
          {weeklyReflections.length > 0 && (
            <span className="text-xs text-[#888]">
              {weeklyReflections.length} reflection{weeklyReflections.length === 1 ? "" : "s"} archived
            </span>
          )}
        </div>

        {weeklyReflections.length === 0 ? (
          <div className="bg-[#0D0D0D] rounded-xl border border-dashed border-[#2A2A2A] p-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-[#1A1A1A] text-indigo-400 border border-[#333] flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6" />
            </div>
            <h3 className="text-base font-serif italic text-[#F5F5F5]">
              No Weekly Reflections Generated Yet
            </h3>
            <p className="text-xs text-[#888] max-w-md mx-auto leading-relaxed">
              Click &quot;Generate Weekly Reflection&quot; above to have Gemini synthesize emotional patterns, highlight uplifting moments, and provide tailored mindfulness exercises from your private entries.
            </p>
            <button
              onClick={handleGenerateWeeklyReflection}
              disabled={isGeneratingReflection}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-xs font-semibold shadow-sm transition-all inline-flex items-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Generate First Reflection</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {weeklyReflections.map((ref) => {
              const isExpanded = expandedReflectionId === ref.id || (expandedReflectionId === null && ref.id === latestReflection?.id);
              const formattedDate = new Date(ref.generatedAt).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                year: "numeric",
              });

              return (
                <div
                  key={ref.id}
                  className="bg-[#0D0D0D] rounded-xl border border-[#2A2A2A] shadow-md overflow-hidden transition-all"
                >
                  {/* Reflection Card Header */}
                  <div
                    onClick={() => setExpandedReflectionId(isExpanded ? "" : ref.id)}
                    className="p-5 flex items-center justify-between gap-4 cursor-pointer hover:bg-[#141414] transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-[#1A1A1A] text-indigo-400 border border-[#333] rounded text-[10px] font-semibold uppercase tracking-wider">
                          {ref.periodLabel || "Weekly Reflection"}
                        </span>
                        <span className="text-xs text-[#888] flex items-center gap-1">
                          <Clock className="w-3 h-3 text-[#666]" />
                          <span>{formattedDate}</span>
                        </span>
                      </div>
                      <h3 className="text-base font-serif italic text-[#F5F5F5]">
                        {ref.weeklyTheme}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="text-right hidden sm:block">
                        <span className="text-[10px] uppercase tracking-wider text-[#666]">Tone</span>
                        <p className="text-xs font-semibold text-indigo-400">{ref.dominantMood}</p>
                      </div>
                      <div className="p-1.5 text-[#888] rounded hover:bg-[#222]">
                        {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                      </div>
                    </div>
                  </div>

                  {/* Expanded Body */}
                  {isExpanded && (
                    <div className="p-5 pt-0 space-y-5 border-t border-[#2A2A2A] text-xs leading-relaxed text-[#CCC] animate-fade-in">
                      {/* Emotional Pattern Summary */}
                      <div className="p-4 bg-[#141414] rounded border border-[#2A2A2A] space-y-1">
                        <span className="font-semibold text-[#F5F5F5] flex items-center gap-1.5 text-xs">
                          <Compass className="w-4 h-4 text-indigo-400" />
                          <span>Emotional Trajectory Summary</span>
                        </span>
                        <p className="text-[#AAA] text-xs leading-relaxed">
                          {ref.emotionalPatternSummary}
                        </p>
                      </div>

                      {/* Key Insights & Uplifting Moments Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Key Psychological Insights */}
                        <div className="p-4 bg-[#141414] rounded border border-[#2A2A2A] space-y-2">
                          <span className="font-semibold text-amber-300 flex items-center gap-1.5 text-xs">
                            <Lightbulb className="w-4 h-4 text-amber-400" />
                            <span>Key Journal Insights</span>
                          </span>
                          <ul className="space-y-1.5">
                            {ref.keyInsights.map((insight, i) => (
                              <li key={i} className="flex items-start gap-2 text-[#AAA]">
                                <span className="text-amber-400 font-bold">•</span>
                                <span>{insight}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Uplifting Moments & Wins */}
                        <div className="p-4 bg-[#141414] rounded border border-[#2A2A2A] space-y-2">
                          <span className="font-semibold text-indigo-300 flex items-center gap-1.5 text-xs">
                            <Award className="w-4 h-4 text-indigo-400" />
                            <span>Bright Spots & Realizations</span>
                          </span>
                          <ul className="space-y-1.5">
                            {ref.upliftingMoments.map((moment, i) => (
                              <li key={i} className="flex items-start gap-2 text-[#AAA]">
                                <span className="text-green-500 font-bold">✓</span>
                                <span>{moment}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      </div>

                      {/* Tailored Mindfulness Practice */}
                      <div className="p-4 bg-[#141414] rounded border border-[#2A2A2A] space-y-1.5">
                        <span className="font-semibold text-indigo-300 flex items-center gap-1.5 text-xs">
                          <Heart className="w-4 h-4 text-indigo-400" />
                          <span>Recommended 3-Minute Mindfulness Practice</span>
                        </span>
                        <p className="text-[#AAA] leading-relaxed">
                          {ref.recommendedMindfulnessPractice}
                        </p>
                      </div>

                      {/* Grounding Positive Affirmation */}
                      <div className="p-4 bg-[#141414] rounded border border-indigo-500/30 text-center space-y-1">
                        <span className="text-[10px] uppercase tracking-widest font-bold text-indigo-400">
                          Personal Grounding Affirmation
                        </span>
                        <p className="text-sm font-serif italic text-[#F5F5F5]">
                          &quot;{ref.positiveAffirmation}&quot;
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
