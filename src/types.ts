export type MoodType =
  | 'Happy'
  | 'Calm'
  | 'Stressed'
  | 'Sad'
  | 'Excited'
  | 'Grateful'
  | 'Reflective'
  | 'Anxious'
  | 'Energized';

export type JournalPersona = 'mindful' | 'socratic' | 'stoic' | 'gratitude';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: string;
  mood?: MoodType;
}

export interface JournalSummary {
  title: string;
  summary: string;
  keyThemes: string[];
  detectedMood: MoodType;
  actionableTakeaways: string[];
  gratitudeNote?: string;
  reflectionPrompt: string;
}

export interface JournalEntry {
  id: string;
  userId: string;
  title: string;
  content?: string;
  conversation?: Array<{
    role: 'user' | 'model';
    content: string;
    timestamp: string;
  }>;
  mood: MoodType;
  tags?: string[];
  summary?: JournalSummary;
  createdAt: string; // ISO string
  updatedAt?: string;
  isFavorite?: boolean;
}

export interface MoodLog {
  id: string;
  userId: string;
  mood: MoodType;
  intensity?: number; // 1-5
  note?: string;
  timestamp: string; // ISO string
  date: string; // YYYY-MM-DD
}

export interface WeeklyReflection {
  id: string;
  userId: string;
  periodLabel: string;
  weeklyTheme: string;
  emotionalPatternSummary: string;
  dominantMood: string;
  keyInsights: string[];
  upliftingMoments: string[];
  growthOpportunities?: string[];
  recommendedMindfulnessPractice: string;
  positiveAffirmation: string;
  generatedAt: string;
}

export interface UserStats {
  totalEntries: number;
  totalConversations: number;
  currentStreak: number;
  topMood: MoodType | 'None';
  lastActive: string;
}
