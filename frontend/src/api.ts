import { ARTICLES, COMMANDS, SCENARIOS, TOOLS, type Article, type Command, type Scenario, type Tool } from "./data/localContent";
import { storage } from "./utils/storage";

export type Achievement = {
  key: string;
  name: string;
  unlocked_at: string;
};

export type UserProgress = {
  user_id: "default";
  total_xp: number;
  level: number;
  completed_scenarios: string[];
  achievements: Achievement[];
  updated_at: string;
};

export type AppSettings = {
  landscape: boolean;
};

export type AiContentType = "lesson" | "quiz";

export type AiHistoryItem = {
  id: string;
  content: string;
  model: string;
  content_type: AiContentType;
  prompt: string;
  created_at: string;
};

export const AI_TOPICS = [
  { id: "networking", label: "Networking fundamentals" },
  { id: "privacy", label: "Account and device privacy" },
  { id: "secure-development", label: "Secure software development" },
  { id: "incident-response", label: "Incident response principles" },
] as const;

export type AiTopicId = (typeof AI_TOPICS)[number]["id"];

type AppState = {
  version: 1;
  progress: UserProgress;
  settings: AppSettings;
  ai_history: AiHistoryItem[];
};

const STATE_KEY = "cyberdeck_local_state_v1";
const API_KEY = "cyberdeck_gemini_key";
const MODEL = "gemini-2.5-flash";
const HISTORY_LIMIT = 100;

function defaultProgress(): UserProgress {
  return {
    user_id: "default",
    total_xp: 0,
    level: 1,
    completed_scenarios: [],
    achievements: [],
    updated_at: new Date().toISOString(),
  };
}

function defaultState(): AppState {
  return {
    version: 1,
    progress: defaultProgress(),
    settings: { landscape: false },
    ai_history: [],
  };
}

async function readState(): Promise<AppState> {
  const saved = await storage.getItem<AppState | null>(STATE_KEY, null);
  if (saved === null) return defaultState();
  if (!saved || saved.version !== 1 || !saved.progress || !saved.settings || !Array.isArray(saved.ai_history)) {
    throw new Error("Local app data is invalid. Restore a valid backup from Settings.");
  }
  return saved;
}

async function writeState(state: AppState): Promise<void> {
  await storage.setItem(STATE_KEY, state);
}

function updateProgress(progress: UserProgress, totalXp: number, completed = progress.completed_scenarios): UserProgress {
  const achievements = [...progress.achievements];
  const existing = new Set(achievements.map((achievement) => achievement.key));
  const milestones = [
    ["first_blood", "First Blood", 1],
    ["script_kiddie", "Script Kiddie", 3],
    ["l33t_hax0r", "l33t hax0r", 6],
  ] as const;

  for (const [key, name, count] of milestones) {
    if (completed.length >= count && !existing.has(key)) {
      achievements.push({ key, name, unlocked_at: new Date().toISOString() });
    }
  }

  return {
    user_id: "default",
    total_xp: totalXp,
    level: 1 + Math.floor(totalXp / 500),
    completed_scenarios: completed,
    achievements,
    updated_at: new Date().toISOString(),
  };
}

function record(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function restoredProgress(value: unknown): UserProgress {
  const candidate = record(value);
  if (
    !candidate ||
    typeof candidate.total_xp !== "number" ||
    !Number.isFinite(candidate.total_xp) ||
    candidate.total_xp < 0 ||
    !Array.isArray(candidate.completed_scenarios) ||
    !candidate.completed_scenarios.every((slug) => typeof slug === "string") ||
    !Array.isArray(candidate.achievements) ||
    !candidate.achievements.every((achievement) => {
      const item = record(achievement);
      return !!item && typeof item.key === "string" && typeof item.name === "string" && typeof item.unlocked_at === "string";
    })
  ) {
    throw new Error("Backup progress data is invalid.");
  }
  return {
    user_id: "default",
    total_xp: candidate.total_xp,
    level: 1 + Math.floor(candidate.total_xp / 500),
    completed_scenarios: candidate.completed_scenarios as string[],
    achievements: candidate.achievements as Achievement[],
    updated_at: typeof candidate.updated_at === "string" ? candidate.updated_at : new Date().toISOString(),
  };
}

function restoredSettings(value: unknown): AppSettings {
  const candidate = record(value);
  if (!candidate || typeof candidate.landscape !== "boolean") {
    throw new Error("Backup settings data is invalid.");
  }
  return { landscape: candidate.landscape };
}

function restoredHistory(value: unknown): AiHistoryItem[] {
  if (!Array.isArray(value)) throw new Error("Backup AI history is invalid.");
  const allowedPrompts = new Set<string>(AI_TOPICS.map((topic) => topic.label));
  return value.slice(0, HISTORY_LIMIT).map((entry) => {
    const item = record(entry);
    if (
      !item ||
      typeof item.id !== "string" ||
      typeof item.content !== "string" ||
      item.content.length > 100_000 ||
      typeof item.model !== "string" ||
      (item.content_type !== "lesson" && item.content_type !== "quiz") ||
      typeof item.prompt !== "string" ||
      !allowedPrompts.has(item.prompt) ||
      typeof item.created_at !== "string"
    ) {
      throw new Error("Backup AI history contains an invalid entry.");
    }
    return item as AiHistoryItem;
  });
}

type GeminiResponse = {
  candidates?: { content?: { parts?: { text?: string }[] } }[];
  error?: { message?: string };
};

function safePrompt(topicId: AiTopicId, contentType: AiContentType): string {
  const topic = AI_TOPICS.find((item) => item.id === topicId);
  if (!topic) throw new Error("Choose one of the available study topics.");
  if (contentType === "quiz") {
    return `Create a short conceptual and defensive cybersecurity quiz about ${topic.label}. Return only a JSON array of 5 questions. Each item must have question, options (4 strings), correct_option (integer 0-3), and explanation. Do not include attack instructions, commands, payloads, or target-specific guidance.`;
  }
  return `Write a beginner-friendly, conceptual lesson about ${topic.label}. Focus on prevention, privacy, and safe response practices. Do not include attack instructions, commands, payloads, or target-specific guidance.`;
}

export async function saveApiKey(key: string): Promise<void> {
  const trimmed = key.trim();
  if (!trimmed) throw new Error("Enter a Gemini API key before saving.");
  await storage.secureSet(API_KEY, trimmed);
}

export async function loadApiKey(): Promise<string> {
  return (await storage.secureGet<string>(API_KEY, "")) ?? "";
}

export async function clearApiKey(): Promise<void> {
  await storage.secureRemove(API_KEY);
}

export const api = {
  async stats() {
    const state = await readState();
    return {
      tools: TOOLS.length,
      library: ARTICLES.length,
      commands: COMMANDS.length,
      scenarios: SCENARIOS.length,
      ai_generated: state.ai_history.length,
      progress: state.progress,
    };
  },

  async tools(query?: string, category?: string): Promise<Tool[]> {
    const normalizedQuery = query?.trim().toLowerCase();
    return TOOLS.filter((tool) =>
      (!category || category === "All" || tool.category === category) &&
      (!normalizedQuery || `${tool.name} ${tool.tagline} ${tool.description}`.toLowerCase().includes(normalizedQuery))
    );
  },

  async tool(slug: string): Promise<Tool> {
    const item = TOOLS.find((tool) => tool.slug === slug);
    if (!item) throw new Error("This tool reference is not included in the safe local edition.");
    return item;
  },

  async library(category?: string): Promise<Article[]> {
    return ARTICLES.filter((article) => !category || category === "All" || article.category === category);
  },

  async article(slug: string): Promise<Article> {
    const item = ARTICLES.find((article) => article.slug === slug);
    if (!item) throw new Error("Article not found in the local library.");
    return item;
  },

  async commands(query?: string, category?: string): Promise<Command[]> {
    const normalizedQuery = query?.trim().toLowerCase();
    return COMMANDS.filter((command) =>
      (!category || category === "All" || command.category === category) &&
      (!normalizedQuery || `${command.cmd} ${command.desc}`.toLowerCase().includes(normalizedQuery))
    );
  },

  async scenarios(difficulty?: string, category?: string): Promise<Scenario[]> {
    return SCENARIOS.filter((scenario) =>
      (!difficulty || difficulty === "All" || scenario.difficulty === difficulty) &&
      (!category || category === "All" || scenario.category === category)
    );
  },

  async scenario(slug: string): Promise<Scenario> {
    const item = SCENARIOS.find((scenario) => scenario.slug === slug);
    if (!item) throw new Error("Interactive labs are not included in the safe local edition.");
    return item;
  },

  async progress(): Promise<UserProgress> {
    return (await readState()).progress;
  },

  async completeScenario(scenarioSlug: string, xpEarned: number): Promise<UserProgress> {
    const scenario = SCENARIOS.find((item) => item.slug === scenarioSlug);
    if (!scenario) throw new Error("This lab is not available in the safe local edition.");
    const state = await readState();
    if (state.progress.completed_scenarios.includes(scenarioSlug)) return state.progress;
    const completed = [...state.progress.completed_scenarios, scenarioSlug];
    const next = updateProgress(state.progress, state.progress.total_xp + Math.max(0, xpEarned), completed);
    await writeState({ ...state, progress: next });
    return next;
  },

  async resetProgress(): Promise<UserProgress> {
    const state = await readState();
    const progress = defaultProgress();
    await writeState({ ...state, progress });
    return progress;
  },

  async awardXp(xp: number): Promise<UserProgress> {
    const state = await readState();
    const progress = updateProgress(state.progress, state.progress.total_xp + Math.max(0, xp));
    await writeState({ ...state, progress });
    return progress;
  },

  async settings(): Promise<AppSettings> {
    return (await readState()).settings;
  },

  async saveSettings(settings: Partial<AppSettings>): Promise<AppSettings> {
    const state = await readState();
    const next = { ...state.settings, ...settings };
    await writeState({ ...state, settings: next });
    return next;
  },

  async generate(apiKey: string, topicId: AiTopicId, contentType: AiContentType): Promise<AiHistoryItem> {
    if (!apiKey || apiKey.trim().length < 10) {
      throw new Error("A valid Gemini API key is required. Add it in Settings.");
    }
    const prompt = safePrompt(topicId, contentType);
    const topic = AI_TOPICS.find((item) => item.id === topicId);
    if (!topic) throw new Error("Choose one of the available study topics.");

    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey.trim(),
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{
            text: "You are a cybersecurity educator. Keep answers conceptual, defensive, and suitable for general study. Do not provide attack procedures, commands, payloads, or instructions targeting real systems.",
          }],
        },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: contentType === "quiz" ? { responseMimeType: "application/json" } : undefined,
      }),
    });

    const responseText = await response.text();
    let result: GeminiResponse;
    try {
      result = JSON.parse(responseText) as GeminiResponse;
    } catch {
      throw new Error(`Gemini returned an unreadable response (HTTP ${response.status}).`);
    }
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error("Gemini rejected the API key. Verify it in Settings.");
      }
      throw new Error(result.error?.message || `Gemini generation failed (HTTP ${response.status}).`);
    }

    const content = result.candidates?.[0]?.content?.parts?.map((part) => part.text ?? "").join("").trim();
    if (!content) throw new Error("Gemini returned no generated content.");

    const generated: AiHistoryItem = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
      content,
      model: MODEL,
      content_type: contentType,
      prompt: topic.label,
      created_at: new Date().toISOString(),
    };
    const state = await readState();
    await writeState({
      ...state,
      ai_history: [generated, ...state.ai_history].slice(0, HISTORY_LIMIT),
    });
    return generated;
  },

  async aiHistory(): Promise<AiHistoryItem[]> {
    return (await readState()).ai_history;
  },

  async deleteAi(id: string): Promise<void> {
    const state = await readState();
    await writeState({ ...state, ai_history: state.ai_history.filter((item) => item.id !== id) });
  },

  async backup() {
    const state = await readState();
    return {
      version: 2,
      exported_at: new Date().toISOString(),
      progress: state.progress,
      settings: state.settings,
      ai_history: state.ai_history,
    };
  },

  async restore(payload: unknown) {
    const backup = record(payload);
    if (!backup || (backup.version !== 1 && backup.version !== 2)) {
      throw new Error("Unsupported backup file.");
    }

    const state = await readState();
    const progress = restoredProgress(backup.progress);
    const settings = backup.version === 2 ? restoredSettings(backup.settings) : state.settings;
    const aiHistory = backup.version === 2 ? restoredHistory(backup.ai_history) : state.ai_history;
    await writeState({ ...state, progress, settings, ai_history: aiHistory });
    return { restored: { progress: 1, settings: backup.version === 2 ? 1 : 0, ai_history: aiHistory.length } };
  },
};

/** Strip markdown fences and parse JSON that an LLM may have wrapped in prose. */
export function parseLooseJson(text: string): unknown | null {
  if (!text) return null;
  let value = text.trim();
  value = value.replace(/```(?:json)?/gi, "```");
  const fence = value.split("```").filter((part) => part.trim().length > 0);
  if (fence.length && (fence[0].trim().startsWith("{") || fence[0].trim().startsWith("["))) {
    value = fence[0];
  }
  const firstObject = value.indexOf("{");
  const firstArray = value.indexOf("[");
  let start = -1;
  if (firstArray !== -1 && (firstArray < firstObject || firstObject === -1)) start = firstArray;
  else start = firstObject;
  if (start === -1) return null;
  const close = value[start] === "[" ? "]" : "}";
  const end = value.lastIndexOf(close);
  if (end === -1) return null;
  try {
    return JSON.parse(value.slice(start, end + 1)) as unknown;
  } catch {
    return null;
  }
}
