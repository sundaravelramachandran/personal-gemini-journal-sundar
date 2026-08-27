import React, { useState, useEffect } from "react";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import { JournalService } from "./services/journalService";
import { JournalEntry, MoodLog, WeeklyReflection } from "./types";
import { Navbar } from "./components/Navbar";
import { LoginPage } from "./components/LoginPage";
import { ChatJournal } from "./components/ChatJournal";
import { SavedSummaries } from "./components/SavedSummaries";
import { MoodInsights } from "./components/MoodInsights";
import { EntryViewerModal } from "./components/EntryViewerModal";
import { ManualEntryModal } from "./components/ManualEntryModal";
import { SecurityArchitectureModal } from "./components/SecurityArchitectureModal";
import { Sparkles, Loader2 } from "lucide-react";

function MainApp() {
  const { user, loading } = useAuth();

  const [activeTab, setActiveTab] = useState<"chat" | "history" | "insights">("chat");
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [moodLogs, setMoodLogs] = useState<MoodLog[]>([]);
  const [weeklyReflections, setWeeklyReflections] = useState<WeeklyReflection[]>([]);

  // Modals state
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);
  const [isNewEntryModalOpen, setIsNewEntryModalOpen] = useState(false);
  const [selectedEntryForView, setSelectedEntryForView] = useState<JournalEntry | null>(null);

  // Subscribe to user's private Firestore subcollections whenever user is authenticated
  useEffect(() => {
    if (!user?.uid) {
      setEntries([]);
      setMoodLogs([]);
      setWeeklyReflections([]);
      return;
    }

    const unsubEntries = JournalService.subscribeEntries(user.uid, setEntries);
    const unsubMoodLogs = JournalService.subscribeMoodLogs(user.uid, setMoodLogs);
    const unsubReflections = JournalService.subscribeWeeklyReflections(user.uid, setWeeklyReflections);

    return () => {
      unsubEntries();
      unsubMoodLogs();
      unsubReflections();
    };
  }, [user?.uid]);

  // Loading screen
  if (loading) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex flex-col items-center justify-center text-[#E0E0E0] gap-3">
        <div className="p-3 bg-[#1A1A1A] border border-[#2A2A2A] rounded-2xl shadow-xl">
          <Loader2 className="w-6 h-6 animate-spin text-indigo-400" />
        </div>
        <p className="text-xs font-medium text-[#888] font-sans tracking-wide">Loading Gemini Journal...</p>
      </div>
    );
  }

  // Not signed in
  if (!user) {
    return (
      <>
        <LoginPage onOpenSecurityModal={() => setIsSecurityModalOpen(true)} />
        <SecurityArchitectureModal
          isOpen={isSecurityModalOpen}
          onClose={() => setIsSecurityModalOpen(false)}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-[#E0E0E0] flex flex-col selection:bg-indigo-600 selection:text-white font-sans">
      {/* Top Navigation */}
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenNewEntryModal={() => setIsNewEntryModalOpen(true)}
        onOpenSecurityModal={() => setIsSecurityModalOpen(true)}
        entriesCount={entries.length}
      />

      {/* Main Content Area */}
      <main className="flex-1 overflow-x-hidden">
        {activeTab === "chat" && (
          <ChatJournal onEntrySaved={() => setActiveTab("history")} />
        )}

        {activeTab === "history" && (
          <SavedSummaries
            entries={entries}
            onSelectEntryForView={(entry) => setSelectedEntryForView(entry)}
            onOpenNewChat={() => setActiveTab("chat")}
          />
        )}

        {activeTab === "insights" && (
          <MoodInsights
            entries={entries}
            moodLogs={moodLogs}
            weeklyReflections={weeklyReflections}
            onOpenChat={() => setActiveTab("chat")}
          />
        )}
      </main>

      {/* Entry Detail Viewer Modal */}
      <EntryViewerModal
        isOpen={Boolean(selectedEntryForView)}
        entry={selectedEntryForView}
        onClose={() => setSelectedEntryForView(null)}
        onToggleFavorite={async (entry) => {
          if (user?.uid) {
            await JournalService.toggleFavorite(user.uid, entry.id, Boolean(entry.isFavorite));
            setSelectedEntryForView((prev) => prev ? { ...prev, isFavorite: !prev.isFavorite } : null);
          }
        }}
        onDelete={async (entryId) => {
          if (user?.uid) {
            await JournalService.deleteEntry(user.uid, entryId);
          }
        }}
      />

      {/* Manual Journal Write Modal */}
      <ManualEntryModal
        isOpen={isNewEntryModalOpen}
        onClose={() => setIsNewEntryModalOpen(false)}
        onSaved={() => {
          setActiveTab("history");
        }}
      />

      {/* Transparent Security Architecture Modal */}
      <SecurityArchitectureModal
        isOpen={isSecurityModalOpen}
        onClose={() => setIsSecurityModalOpen(false)}
        userUid={user.uid}
      />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
