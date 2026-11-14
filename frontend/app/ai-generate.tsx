import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, ActivityIndicator, KeyboardAvoidingView, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { theme, spacing, radius } from "@/src/theme";
import { ChipRow } from "@/src/ChipRow";
import { api, loadApiKey, parseLooseJson } from "@/src/api";
import { renderRich } from "./article/[slug]";
import { QuizView } from "@/src/QuizView";
import { useProgress } from "@/src/progress";

const TYPES = ["lesson", "quiz", "scenario", "tool_doc"];

export default function AIGenerateScreen() {
  const router = useRouter();
  const { refresh } = useProgress();
  const [apiKey, setApiKey] = useState("");
  const [prompt, setPrompt] = useState("");
  const [ctype, setCtype] = useState("lesson");
  const [result, setResult] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<any[]>([]);
  const [savedLab, setSavedLab] = useState(false);

  useEffect(() => {
    loadApiKey().then(setApiKey);
    api.aiHistory().then(setHistory).catch(() => {});
  }, []);

  const onGenerate = async () => {
    if (!apiKey) {
      setError("No Gemini API key. Add one in Settings.");
      return;
    }
    if (!prompt.trim()) {
      setError("Enter a prompt.");
      return;
    }
    setBusy(true);
    setError("");
    setResult(null);
    setSavedLab(false);
    try {
      const r = await api.generate(apiKey, prompt.trim(), ctype);
      setResult(r);
      const h = await api.aiHistory();
      setHistory(h);
    } catch (e: any) {
      setError(e.message || "Generation failed");
    } finally {
      setBusy(false);
    }
  };

  const onQuizFinish = async (correct: number) => {
    try {
      await api.awardXp(correct * 20);
      await refresh();
    } catch {}
  };

  const onSaveLab = async (lab: any) => {
    try {
      await api.saveScenario({
        title: lab.title || "AI Lab",
        objective: lab.objective || "",
        difficulty: ["Easy", "Medium", "Hard"].includes(lab.difficulty) ? lab.difficulty : "Medium",
        xp: Number(lab.estimated_xp) || 200,
        duration: lab.duration || "30 min",
        category: lab.category || "Web",
        steps: Array.isArray(lab.steps) ? lab.steps.map(String) : [],
        hints: Array.isArray(lab.hints) ? lab.hints.map(String) : [],
        success_criteria: lab.success_criteria || "",
      });
      await refresh();
      setSavedLab(true);
    } catch (e: any) {
      setError(e.message || "Save failed");
    }
  };

  const onDelete = async (id: string) => {
    await api.deleteAi(id);
    setHistory(history.filter(h => h.id !== id));
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} testID="ai-back"><Ionicons name="arrow-back" size={22} color={theme.brand} /></Pressable>
        <Text style={styles.title}>AI EXPANSION</Text>
        <View style={{ width: 22 }} />
      </View>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          {!apiKey && (
            <Pressable style={styles.warn} onPress={() => router.push("/(tabs)/settings")} testID="ai-no-key-warn">
              <Ionicons name="warning" size={16} color={theme.warning} />
              <Text style={styles.warnText}>No Gemini key set — tap here to add one</Text>
            </Pressable>
          )}

          <Text style={styles.label}>CONTENT TYPE</Text>
          <View style={{ marginHorizontal: -spacing.lg }}>
            <ChipRow options={TYPES} value={ctype} onChange={setCtype} testIDPrefix="ai-type" />
          </View>

          <Text style={styles.label}>PROMPT</Text>
          <TextInput
            value={prompt}
            onChangeText={setPrompt}
            placeholder={ctype === "quiz" ? "e.g. XSS prevention in React apps"
              : ctype === "scenario" ? "e.g. SSRF discovery in a lab e-commerce app"
              : ctype === "tool_doc" ? "e.g. Nikto - key flags for web scans"
              : "e.g. How TLS 1.3 handshakes work, for beginners"}
            placeholderTextColor={theme.textDim}
            multiline
            style={styles.promptInput}
            testID="ai-prompt-input"
          />

          <Pressable
            style={[styles.genBtn, busy && { opacity: 0.6 }]}
            onPress={onGenerate}
            disabled={busy}
            testID="ai-generate-btn"
          >
            {busy ? <ActivityIndicator color={theme.bg} /> : <Ionicons name="sparkles" size={16} color={theme.bg} />}
            <Text style={styles.genBtnText}>{busy ? "GENERATING..." : "GENERATE"}</Text>
          </Pressable>

          {error ? (
            <View style={styles.errBox} testID="ai-error">
              <Ionicons name="close-circle" size={14} color={theme.error} />
              <Text style={styles.errText}>{error}</Text>
            </View>
          ) : null}

          {result ? (
            <View style={styles.resultBox} testID="ai-result">
              <Text style={styles.resultHead}>{result.model.toUpperCase()} · {result.content_type.toUpperCase()}</Text>
              <ResultBody result={result} onQuizFinish={onQuizFinish} onSaveLab={onSaveLab} savedLab={savedLab} />
            </View>
          ) : null}

          {history.length > 0 && (
            <>
              <Text style={[styles.label, { marginTop: spacing.xl }]}>HISTORY</Text>
              {history.map(h => (
                <View key={h.id} style={styles.histRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.histType}>{h.content_type.toUpperCase()} · {h.model}</Text>
                    <Text style={styles.histPrompt} numberOfLines={2}>{h.prompt}</Text>
                    <Text style={styles.histDate}>{new Date(h.created_at).toLocaleString()}</Text>
                  </View>
                  <Pressable onPress={() => onDelete(h.id)} testID={`ai-del-${h.id}`}>
                    <Ionicons name="trash-outline" size={16} color={theme.error} />
                  </Pressable>
                </View>
              ))}
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function ResultBody({ result, onQuizFinish, onSaveLab, savedLab }: any) {
  if (result.content_type === "quiz") {
    const parsed = parseLooseJson(result.content);
    const questions = Array.isArray(parsed) ? parsed : parsed?.questions;
    if (Array.isArray(questions) && questions.length && questions[0]?.options) {
      return <QuizView questions={questions} onFinish={(c: number) => onQuizFinish(c)} />;
    }
    return <Text style={styles.rawText}>{result.content}</Text>;
  }

  if (result.content_type === "scenario") {
    const lab = parseLooseJson(result.content);
    if (lab && lab.title && Array.isArray(lab.steps)) {
      return (
        <View style={styles.labBox} testID="ai-lab-preview">
          <Text style={styles.labTitle}>{lab.title}</Text>
          <View style={styles.labMeta}>
            {!!lab.difficulty && <View style={styles.labPill}><Text style={styles.labPillText}>{String(lab.difficulty).toUpperCase()}</Text></View>}
            {!!lab.category && <View style={styles.labPill}><Text style={styles.labPillText}>{String(lab.category).toUpperCase()}</Text></View>}
            {!!lab.estimated_xp && <View style={styles.labPill}><Text style={styles.labPillText}>{lab.estimated_xp} XP</Text></View>}
          </View>
          <Text style={styles.labLabel}>OBJECTIVE</Text>
          <Text style={styles.labBody}>{lab.objective}</Text>
          <Text style={styles.labLabel}>STEPS</Text>
          {lab.steps.map((s: string, i: number) => (
            <Text key={i} style={styles.labStep}>{i + 1}. {s}</Text>
          ))}
          <Pressable
            style={[styles.saveBtn, savedLab && styles.saveBtnDone]}
            onPress={() => onSaveLab(lab)}
            disabled={savedLab}
            testID="ai-save-lab"
          >
            <Ionicons name={savedLab ? "checkmark-circle" : "add-circle"} size={16} color={savedLab ? theme.success : theme.bg} />
            <Text style={[styles.saveBtnText, { color: savedLab ? theme.success : theme.bg }]}>
              {savedLab ? "SAVED TO ACADEMY" : "SAVE TO ACADEMY"}
            </Text>
          </Pressable>
        </View>
      );
    }
    return <Text style={styles.rawText}>{result.content}</Text>;
  }

  return <View style={styles.resultBody}>{renderRich(result.content)}</View>;
}


const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomColor: theme.border, borderBottomWidth: 1 },
  title: { color: theme.brand, fontSize: 12, fontWeight: "800", letterSpacing: 2 },
  warn: { flexDirection: "row", alignItems: "center", gap: 8, backgroundColor: "#2A1F00", borderColor: theme.warning, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.md },
  warnText: { color: theme.warning, fontSize: 12, fontWeight: "600" },
  label: { color: theme.textDim, fontSize: 10, fontWeight: "800", letterSpacing: 2, marginBottom: spacing.sm, marginTop: spacing.md },
  promptInput: { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: radius.md, color: theme.text, fontSize: 14, padding: spacing.md, minHeight: 100, textAlignVertical: "top" },
  genBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: theme.brand, borderRadius: radius.md, paddingVertical: spacing.md, marginTop: spacing.md },
  genBtnText: { color: theme.bg, fontWeight: "900", letterSpacing: 1.5, fontSize: 13 },
  errBox: { flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: "#2A0505", borderColor: theme.error, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.md },
  errText: { color: theme.error, fontSize: 12, flex: 1 },
  resultBox: { marginTop: spacing.lg, backgroundColor: theme.surface, borderColor: theme.brand, borderLeftWidth: 3, borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
  resultHead: { color: theme.brand, fontSize: 10, fontWeight: "800", letterSpacing: 1.5, marginBottom: spacing.sm },
  resultBody: {},
  labBox: { gap: 4 },
  labTitle: { color: theme.text, fontSize: 18, fontWeight: "900", marginBottom: 4 },
  labMeta: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.sm, flexWrap: "wrap" },
  labPill: { backgroundColor: theme.surface3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  labPillText: { color: theme.brand, fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  labLabel: { color: theme.textDim, fontSize: 9, fontWeight: "800", letterSpacing: 1.5, marginTop: spacing.md, marginBottom: 4 },
  labBody: { color: theme.text, fontSize: 13, lineHeight: 20 },
  labStep: { color: theme.text, fontSize: 13, lineHeight: 20, marginBottom: 4 },
  saveBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, borderRadius: radius.md, paddingVertical: spacing.md, marginTop: spacing.lg, backgroundColor: theme.brand },
  saveBtnDone: { backgroundColor: theme.surface, borderColor: theme.success, borderWidth: 1 },
  saveBtnText: { fontSize: 12, fontWeight: "900", letterSpacing: 1 },
  rawText: { color: theme.textDim, fontFamily: "Courier New", fontSize: 11, lineHeight: 17 },
  histRow: { flexDirection: "row", gap: spacing.md, alignItems: "center", backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm },
  histType: { color: theme.brand, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  histPrompt: { color: theme.text, fontSize: 13, marginTop: 2 },
  histDate: { color: theme.textDim, fontSize: 10, marginTop: 4, fontFamily: "Courier New" },
});
