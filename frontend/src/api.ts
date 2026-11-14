import Constants from "expo-constants";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";

export const API_BASE =
  (process.env.EXPO_PUBLIC_BACKEND_URL as string) ||
  (Constants.expoConfig?.extra as any)?.EXPO_PUBLIC_BACKEND_URL ||
  "";

const KEY_STORE = "cyberdeck_gemini_key";

export async function saveApiKey(key: string) {
  if (Platform.OS === "web") {
    await AsyncStorage.setItem(KEY_STORE, key);
  } else {
    await SecureStore.setItemAsync(KEY_STORE, key);
  }
}

export async function loadApiKey(): Promise<string> {
  try {
    if (Platform.OS === "web") return (await AsyncStorage.getItem(KEY_STORE)) || "";
    return (await SecureStore.getItemAsync(KEY_STORE)) || "";
  } catch {
    return "";
  }
}

export async function clearApiKey() {
  if (Platform.OS === "web") await AsyncStorage.removeItem(KEY_STORE);
  else await SecureStore.deleteItemAsync(KEY_STORE);
}

async function req(path: string, opts: RequestInit = {}) {
  const url = `${API_BASE}/api${path}`;
  const r = await fetch(url, {
    ...opts,
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
  });
  if (!r.ok) {
    let msg = `Request failed (${r.status})`;
    try {
      const j = await r.json();
      if (j.detail) msg = j.detail;
    } catch {}
    throw new Error(msg);
  }
  return r.json();
}

export const api = {
  seed: () => req("/seed", { method: "POST" }),
  stats: () => req("/stats"),
  tools: (q?: string, category?: string) => {
    const p = new URLSearchParams();
    if (q) p.append("q", q);
    if (category) p.append("category", category);
    return req(`/tools?${p.toString()}`);
  },
  tool: (slug: string) => req(`/tools/${slug}`),
  library: (category?: string) => req(`/library${category ? `?category=${category}` : ""}`),
  article: (slug: string) => req(`/library/${slug}`),
  commands: (q?: string, category?: string) => {
    const p = new URLSearchParams();
    if (q) p.append("q", q);
    if (category) p.append("category", category);
    return req(`/commands?${p.toString()}`);
  },
  scenarios: (difficulty?: string, category?: string) => {
    const p = new URLSearchParams();
    if (difficulty) p.append("difficulty", difficulty);
    if (category) p.append("category", category);
    return req(`/scenarios?${p.toString()}`);
  },
  scenario: (slug: string) => req(`/scenarios/${slug}`),
  progress: () => req("/progress"),
  completeScenario: (scenario_slug: string, xp_earned: number) =>
    req("/progress", { method: "POST", body: JSON.stringify({ scenario_slug, completed: true, xp_earned }) }),
  resetProgress: () => req("/progress/reset", { method: "POST" }),
  awardXp: (xp: number) => req("/progress/award", { method: "POST", body: JSON.stringify({ xp }) }),
  saveScenario: (scenario: any) => req("/scenarios/save", { method: "POST", body: JSON.stringify(scenario) }),
  deleteScenario: (slug: string) => req(`/scenarios/${slug}`, { method: "DELETE" }),
  generate: (api_key: string, prompt: string, content_type: string) =>
    req("/generate", { method: "POST", body: JSON.stringify({ api_key, prompt, content_type }) }),
  aiHistory: () => req("/ai/history"),
  deleteAi: (id: string) => req(`/ai/history/${id}`, { method: "DELETE" }),
  backup: () => req("/backup"),
  restore: (data: any) => req("/restore", { method: "POST", body: JSON.stringify(data) }),
};

/** Strip markdown fences and parse JSON that an LLM may have wrapped in prose. */
export function parseLooseJson(text: string): any | null {
  if (!text) return null;
  let t = text.trim();
  // remove ```json ... ``` fences
  t = t.replace(/```(?:json)?/gi, "```");
  const fence = t.split("```").filter((s) => s.trim().length > 0);
  if (fence.length && (fence[0].trim().startsWith("{") || fence[0].trim().startsWith("["))) {
    t = fence[0];
  }
  // grab first {...} or [...] block
  const firstObj = t.indexOf("{");
  const firstArr = t.indexOf("[");
  let start = -1;
  if (firstArr !== -1 && (firstArr < firstObj || firstObj === -1)) start = firstArr;
  else start = firstObj;
  if (start === -1) return null;
  const open = t[start];
  const close = open === "[" ? "]" : "}";
  const end = t.lastIndexOf(close);
  if (end === -1) return null;
  try {
    return JSON.parse(t.slice(start, end + 1));
  } catch {
    return null;
  }
}
