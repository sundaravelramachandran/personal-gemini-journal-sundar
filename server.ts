import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import { SecretManagerServiceClient } from "@google-cloud/secret-manager";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "5mb" }));

// Secret Manager Client and in-memory caching
const secretClient = new SecretManagerServiceClient();
let aiClient: GoogleGenAI | null = null;
let geminiApiKey: string | null = null;

/**
 * Retrieves the Gemini API key securely from Google Cloud Secret Manager
 * with in-memory caching and safe fallback for local development.
 */
async function getGeminiApiKey(): Promise<string> {
  if (geminiApiKey) {
    return geminiApiKey;
  }

  const projectId = process.env.GOOGLE_CLOUD_PROJECT || process.env.GCP_PROJECT || process.env.GCLOUD_PROJECT;

  if (projectId) {
    try {
      const [version] = await secretClient.accessSecretVersion({
        name: `projects/${projectId}/secrets/GEMINI_API_KEY/versions/latest`,
      });

      const secret = version.payload?.data?.toString();
      if (secret && secret.trim()) {
        geminiApiKey = secret.trim();
        return geminiApiKey;
      }
    } catch (smError: any) {
      console.warn("Secret Manager retrieval note: Unable to access secret version in GCP project. Checking fallback.");
    }
  }

  // Fallback to environment variable if running in local sandbox or preview container
  const envKey = process.env.GEMINI_API_KEY;
  if (envKey && envKey.trim()) {
    geminiApiKey = envKey.trim();
    return geminiApiKey;
  }

  throw new Error("GEMINI_API_KEY could not be retrieved from Google Cloud Secret Manager or environment.");
}

/**
 * Lazy initializer for Google Gen AI client using securely retrieved credentials.
 */
async function getAI(): Promise<GoogleGenAI> {
  if (!aiClient) {
    const key = await getGeminiApiKey();
    aiClient = new GoogleGenAI({ apiKey: key });
  }
  return aiClient;
}

// Health check endpoint (safe, no secrets or internal config exposed)
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// Multi-turn Journal Chat Endpoint
app.post("/api/journal/chat", async (req, res) => {
  try {
    const { messages, currentMessage, mood, persona = "mindful" } = req.body;

    if (!currentMessage && (!messages || messages.length === 0)) {
      return res.status(400).json({ error: "Message content is required" });
    }

    const ai = await getAI();

    // Persona guidance
    let personaPrompt = `You are a warm, supportive, thoughtful, and private AI journaling companion called "Gemini Journal".`;
    if (persona === "socratic") {
      personaPrompt += ` Use gentle Socratic inquiry to help the user uncover deeper insights into their emotions, choices, and thoughts.`;
    } else if (persona === "stoic") {
      personaPrompt += ` Provide grounded, philosophical perspectives focused on what is within the user's control, cultivating emotional resilience.`;
    } else if (persona === "gratitude") {
      personaPrompt += ` Guide the user towards recognizing positive moments, small wins, appreciation, and gratitude without toxic positivity.`;
    } else {
      personaPrompt += ` Provide empathetic active listening, validation of emotions, insightful reflections, and constructive gentle prompts.`;
    }

    const systemInstruction = `${personaPrompt}
User's current declared mood: ${mood || "Not specified"}.

Key Rules:
1. Always maintain a safe, non-judgmental, warm tone.
2. Keep responses focused, concise, and reflective (1-3 conversational paragraphs).
3. Conclude with 1 thoughtful open-ended reflection question to help the user dive deeper into their thoughts if appropriate.
4. If the user mentions feeling stressed, overwhelmed, or sad, offer comforting validation and grounding techniques.`;

    // Convert past messages to Gemini format
    const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];

    if (Array.isArray(messages)) {
      for (const msg of messages) {
        if (msg.role === "user" || msg.role === "model") {
          contents.push({
            role: msg.role,
            parts: [{ text: msg.content || "" }],
          });
        }
      }
    }

    if (currentMessage) {
      contents.push({
        role: "user",
        parts: [{ text: currentMessage }],
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: contents.length > 0 ? contents : [{ role: "user", parts: [{ text: currentMessage || "Hello" }] }],
      config: {
        systemInstruction,
        temperature: 0.7,
        maxOutputTokens: 1000,
      },
    });

    const reply = response.text || "I'm here with you. Please feel free to share what's on your mind.";
    res.json({ reply });
  } catch (error: any) {
    console.error("Error in /api/journal/chat:", error);
    res.status(500).json({
      error: error.message || "Failed to generate journal response",
    });
  }
});

// Automatic Journal Summarization Endpoint
app.post("/api/journal/summarize", async (req, res) => {
  try {
    const { content, conversation, mood } = req.body;

    let textToAnalyze = "";
    if (content) {
      textToAnalyze = content;
    } else if (Array.isArray(conversation)) {
      textToAnalyze = conversation
        .map((m: any) => `${m.role === "user" ? "Journaler" : "Gemini"}: ${m.content}`)
        .join("\n\n");
    }

    if (!textToAnalyze.trim()) {
      return res.status(400).json({ error: "Content or conversation history is required for summarization" });
    }

    const ai = await getAI();

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Please analyze this personal journal entry/conversation and create a meaningful executive summary with takeaways.

User's stated mood: ${mood || "Unknown"}

Journal Content:
"""
${textToAnalyze.slice(0, 12000)}
"""`,
            },
          ],
        },
      ],
      config: {
        systemInstruction:
          "You are an expert psychological journaling assistant. Summarize the user's journal entry clearly, capturing core emotions, themes, key lessons, and a growth-oriented reflection. Output strictly in valid JSON format matching the requested schema.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: "A compelling, concise 3-7 word title reflecting the core essence of the entry",
            },
            summary: {
              type: Type.STRING,
              description: "A clear, empathetic 2-4 sentence summary of what was shared and explored",
            },
            keyThemes: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3-5 key themes or topics (e.g., Work Stress, Personal Growth, Friendship, Creativity)",
            },
            detectedMood: {
              type: Type.STRING,
              description: "Primary mood detected: Happy, Calm, Stressed, Sad, Excited, Grateful, Reflective, or Anxious",
            },
            actionableTakeaways: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "2-3 actionable insights, realizations, or gentle habits to carry forward",
            },
            gratitudeNote: {
              type: Type.STRING,
              description: "A positive realization or element of gratitude highlighted in the thoughts",
            },
            reflectionPrompt: {
              type: Type.STRING,
              description: "One thought-provoking future question for next week's self-reflection",
            },
          },
          required: ["title", "summary", "keyThemes", "detectedMood", "actionableTakeaways", "reflectionPrompt"],
        },
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (error: any) {
    console.error("Error in /api/journal/summarize:", error);
    res.status(500).json({
      error: error.message || "Failed to generate journal summary",
    });
  }
});

// Mood Insights & Weekly Reflection Endpoint
app.post("/api/journal/mood-insights", async (req, res) => {
  try {
    const { entries, moodLogs, timeRange = "7 days" } = req.body;

    if ((!entries || entries.length === 0) && (!moodLogs || moodLogs.length === 0)) {
      return res.status(400).json({
        error: "At least one journal entry or mood log is needed to generate insights",
      });
    }

    const ai = await getAI();

    const formattedEntries = (entries || [])
      .slice(0, 15)
      .map(
        (e: any, idx: number) =>
          `Entry ${idx + 1} (${e.date || "Recent"} | Stated Mood: ${e.mood || "Unspecified"} | Title: ${e.title || "Untitled"}):\n${(e.summary || e.content || "").slice(0, 400)}`
      )
      .join("\n---\n");

    const formattedMoodLogs = (moodLogs || [])
      .slice(0, 30)
      .map((m: any) => `${m.date}: ${m.mood} (Notes: ${m.note || "None"})`)
      .join("\n");

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: `Analyze the user's private journal entries and mood logs over the past ${timeRange}. Provide an empathetic, psychologically sound weekly reflection with patterns and mindfulness recommendations.

Mood Logs:
${formattedMoodLogs || "No standalone mood logs"}

Recent Journal Entries:
${formattedEntries || "No written entries"}`,
            },
          ],
        },
      ],
      config: {
        systemInstruction:
          "You are an empathetic, insightful mental wellness analytics companion. Analyze the user's own private reflections with deep compassion. Identify positive progress, emotional trends, potential triggers, and practical mindfulness exercises. Return strict JSON according to schema.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            weeklyTheme: {
              type: Type.STRING,
              description: "A short, encouraging title for this period (e.g., 'Navigating Transitions with Resilience')",
            },
            emotionalPatternSummary: {
              type: Type.STRING,
              description: "A 2-3 sentence empathetic analysis of their mood trajectory and overarching emotional state",
            },
            dominantMood: {
              type: Type.STRING,
              description: "The prevailing mood state identified across their entries",
            },
            keyInsights: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 personalized psychological or behavioral insights noticed in their writing",
            },
            upliftingMoments: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "2-3 bright spots, accomplishments, or positive reflections from their entries",
            },
            growthOpportunities: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "2 areas where the user can show self-compassion or reframe stress",
            },
            recommendedMindfulnessPractice: {
              type: Type.STRING,
              description: "A specific, actionable 3-minute exercise tailored to their current emotional patterns",
            },
            positiveAffirmation: {
              type: Type.STRING,
              description: "A grounding, empowering affirmation personalized to their recent experiences",
            },
          },
          required: [
            "weeklyTheme",
            "emotionalPatternSummary",
            "dominantMood",
            "keyInsights",
            "upliftingMoments",
            "recommendedMindfulnessPractice",
            "positiveAffirmation",
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text || "{}");
    res.json(parsed);
  } catch (error: any) {
    console.error("Error in /api/journal/mood-insights:", error);
    res.status(500).json({
      error: error.message || "Failed to generate mood insights",
    });
  }
});

// Vite middleware & Static Serving setup
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Personal Gemini Journal server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
