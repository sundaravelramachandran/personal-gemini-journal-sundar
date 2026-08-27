import {
  collection,
  doc,
  addDoc,
  setDoc,
  getDocs,
  deleteDoc,
  updateDoc,
  query,
  orderBy,
  onSnapshot,
  where,
  limit,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../lib/firebase";
import { JournalEntry, MoodLog, WeeklyReflection, MoodType, JournalPersona, JournalSummary } from "../types";

// User-scoped collection references
const getUserEntriesCollection = (userId: string) => collection(db, "users", userId, "entries");
const getUserMoodLogsCollection = (userId: string) => collection(db, "users", userId, "moodLogs");
const getUserReflectionsCollection = (userId: string) => collection(db, "users", userId, "reflections");

export const JournalService = {
  // Save or Update a Journal Entry with Summary
  async saveEntry(
    userId: string,
    entry: {
      id?: string;
      title: string;
      content?: string;
      conversation?: Array<{ role: "user" | "model"; content: string; timestamp: string }>;
      mood: MoodType;
      tags?: string[];
      summary?: JournalSummary;
      isFavorite?: boolean;
    }
  ): Promise<string> {
    if (!userId) throw new Error("User ID is required to save entry");

    const now = new Date().toISOString();
    const entryData = {
      userId,
      title: entry.title || "Reflective Journal Entry",
      content: entry.content || "",
      conversation: entry.conversation || [],
      mood: entry.mood || "Calm",
      tags: entry.tags || [],
      summary: entry.summary || null,
      isFavorite: Boolean(entry.isFavorite),
      updatedAt: now,
    };

    if (entry.id) {
      const docRef = doc(db, "users", userId, "entries", entry.id);
      await updateDoc(docRef, entryData);
      return entry.id;
    } else {
      const docRef = await addDoc(getUserEntriesCollection(userId), {
        ...entryData,
        createdAt: now,
      });
      return docRef.id;
    }
  },

  // Delete a Journal Entry
  async deleteEntry(userId: string, entryId: string): Promise<void> {
    if (!userId || !entryId) return;
    const docRef = doc(db, "users", userId, "entries", entryId);
    await deleteDoc(docRef);
  },

  // Toggle favorite status
  async toggleFavorite(userId: string, entryId: string, currentStatus: boolean): Promise<void> {
    if (!userId || !entryId) return;
    const docRef = doc(db, "users", userId, "entries", entryId);
    await updateDoc(docRef, { isFavorite: !currentStatus });
  },

  // Real-time subscription to User's Journal Entries
  subscribeEntries(userId: string, callback: (entries: JournalEntry[]) => void) {
    if (!userId) {
      callback([]);
      return () => {};
    }

    const q = query(getUserEntriesCollection(userId), orderBy("createdAt", "desc"));
    return onSnapshot(
      q,
      (snapshot) => {
        const entries: JournalEntry[] = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<JournalEntry, "id">),
        }));
        callback(entries);
      },
      (error) => {
        console.error("Error subscribing to entries:", error);
      }
    );
  },

  // Log standalone mood check-in
  async logMood(
    userId: string,
    mood: MoodType,
    note?: string,
    intensity: number = 3
  ): Promise<string> {
    if (!userId) throw new Error("User ID is required to log mood");

    const now = new Date();
    const dateStr = now.toISOString().split("T")[0];

    const moodData = {
      userId,
      mood,
      note: note || "",
      intensity,
      timestamp: now.toISOString(),
      date: dateStr,
    };

    const docRef = await addDoc(getUserMoodLogsCollection(userId), moodData);
    return docRef.id;
  },

  // Real-time subscription to User's Mood Logs
  subscribeMoodLogs(userId: string, callback: (logs: MoodLog[]) => void) {
    if (!userId) {
      callback([]);
      return () => {};
    }

    const q = query(getUserMoodLogsCollection(userId), orderBy("timestamp", "desc"), limit(50));
    return onSnapshot(
      q,
      (snapshot) => {
        const logs: MoodLog[] = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<MoodLog, "id">),
        }));
        callback(logs);
      },
      (error) => {
        console.error("Error subscribing to mood logs:", error);
      }
    );
  },

  // Save generated Weekly Reflection
  async saveWeeklyReflection(
    userId: string,
    reflection: Omit<WeeklyReflection, "id" | "userId" | "generatedAt">
  ): Promise<string> {
    if (!userId) throw new Error("User ID is required to save reflection");

    const docRef = await addDoc(getUserReflectionsCollection(userId), {
      ...reflection,
      userId,
      generatedAt: new Date().toISOString(),
    });
    return docRef.id;
  },

  // Real-time subscription to User's Weekly Reflections
  subscribeWeeklyReflections(userId: string, callback: (reflections: WeeklyReflection[]) => void) {
    if (!userId) {
      callback([]);
      return () => {};
    }

    const q = query(getUserReflectionsCollection(userId), orderBy("generatedAt", "desc"), limit(20));
    return onSnapshot(
      q,
      (snapshot) => {
        const reflections: WeeklyReflection[] = snapshot.docs.map((docSnap) => ({
          id: docSnap.id,
          ...(docSnap.data() as Omit<WeeklyReflection, "id">),
        }));
        callback(reflections);
      },
      (error) => {
        console.error("Error subscribing to reflections:", error);
      }
    );
  },

  // API Call: Multi-turn Chat with Gemini
  async sendChatMessage(payload: {
    messages: Array<{ role: "user" | "model"; content: string }>;
    currentMessage?: string;
    mood?: MoodType;
    persona?: JournalPersona;
  }): Promise<{ reply: string }> {
    const res = await fetch("/api/journal/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: "Failed to connect to AI server" }));
      throw new Error(err.error || `Server responded with ${res.status}`);
    }

    return res.json();
  },

  // API Call: Auto Summarize Journal Entry or Conversation
  async generateSummary(payload: {
    content?: string;
    conversation?: Array<{ role: "user" | "model"; content: string }>;
    mood?: MoodType;
  }): Promise<JournalSummary> {
    const res = await fetch("/api/journal/summarize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: "Failed to summarize entry" }));
      throw new Error(err.error || `Summary request failed (${res.status})`);
    }

    return res.json();
  },

  // API Call: Generate Weekly Mood Insights & Reflection
  async generateMoodInsights(payload: {
    entries: Array<{ date: string; mood: string; title?: string; summary?: string; content?: string }>;
    moodLogs: Array<{ date: string; mood: string; note?: string }>;
    timeRange?: string;
  }): Promise<Omit<WeeklyReflection, "id" | "userId" | "generatedAt">> {
    const res = await fetch("/api/journal/mood-insights", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: "Failed to generate reflection" }));
      throw new Error(err.error || `Mood insight request failed (${res.status})`);
    }

    return res.json();
  },
};
