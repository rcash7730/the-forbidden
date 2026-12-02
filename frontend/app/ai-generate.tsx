import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { theme, spacing, radius } from "@/src/theme";
import { ChipRow } from "@/src/ChipRow";
import { OFFLINE_QUIZ } from "@/src/data/localContent";
import {
  AI_TOPICS,
  api,
  loadApiKey,
  parseLooseJson,
  type AiContentType,
  type AiHistoryItem,
  type AiTopicId,
} from "@/src/api";
import { renderRich } from "./article/[slug]";
import { QuizView, type QuizQuestion } from "@/src/QuizView";
import { useProgress } from "@/src/progress";

const TYPES: AiContentType[] = ["lesson", "quiz"];

export default function AIGenerateScreen() {
  const router = useRouter();
  const { refresh } = useProgress();
  const [apiKey, setApiKey] = useState("");
  const [topic, setTopic] = useState<AiTopicId>(AI_TOPICS[0].id);
  const [contentType, setContentType] = useState<AiContentType>("lesson");
  const [result, setResult] = useState<AiHistoryItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<AiHistoryItem[]>([]);
  const [offlineQuizStarted, setOfflineQuizStarted] = useState(false);
  const [offlineQuizCompleted, setOfflineQuizCompleted] = useState(false);
  const [offlineQuizRun, setOfflineQuizRun] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([loadApiKey(), api.aiHistory()])
      .then(([key, savedHistory]) => {
        if (!active) return;
        setApiKey(key);
        setHistory(savedHistory);
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : "Local AI settings could not be loaded.");
      });
    return () => { active = false; };
  }, []);

  const onGenerate = async () => {
    if (!apiKey) {
      setError("No Gemini API key. Add one in Settings.");
      return;
    }
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const generated = await api.generate(apiKey, topic, contentType);
      setResult(generated);
      setHistory(await api.aiHistory());
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Generation failed.");
    } finally {
      setBusy(false);
    }
  };

  const onQuizFinish = async (correct: number) => {
    try {
      await api.awardXp(correct * 20);
      await refresh();
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Quiz progress could not be saved.");
    }
  };

  const onDelete = async (id: string) => {
    try {
      await api.deleteAi(id);
      setHistory(await api.aiHistory());
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "AI history could not be deleted.");
    }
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
          <View style={styles.offlineCard}>
            <Text style={styles.offlineTitle}>OFFLINE STUDY</Text>
            <Text style={styles.safeNote}>A built-in knowledge check works without a key or network connection.</Text>
            {offlineQuizStarted ? (
              <>
                <QuizView
                  key={offlineQuizRun}
                  questions={OFFLINE_QUIZ}
                  onFinish={(correct) => {
                    setOfflineQuizCompleted(true);
                    onQuizFinish(correct);
                  }}
                />
                {offlineQuizCompleted && (
                  <Pressable
                    style={styles.offlineBtn}
                    onPress={() => {
                      setOfflineQuizCompleted(false);
                      setOfflineQuizRun((run) => run + 1);
                    }}
                  >
                    <Text style={styles.offlineBtnText}>RETAKE OFFLINE QUIZ</Text>
                  </Pressable>
                )}
              </>
            ) : (
              <Pressable
                style={styles.offlineBtn}
                onPress={() => setOfflineQuizStarted(true)}
                testID="ai-offline-quiz"
              >
                <Ionicons name="book" size={15} color={theme.brand} />
                <Text style={styles.offlineBtnText}>START OFFLINE QUIZ</Text>
              </Pressable>
            )}
          </View>

          {!apiKey && (
            <Pressable style={styles.warn} onPress={() => router.push("/(tabs)/settings")} testID="ai-no-key-warn">
              <Ionicons name="warning" size={16} color={theme.warning} />
              <Text style={styles.warnText}>No Gemini key set — tap here to add one</Text>
            </Pressable>
          )}

          <Text style={styles.safeNote}>
            Choose a fixed general-study topic. Generation needs internet; the rest of the app works offline.
          </Text>

          <Text style={styles.label}>CONTENT TYPE</Text>
          <View style={{ marginHorizontal: -spacing.lg }}>
            <ChipRow
              options={TYPES}
              value={contentType}
              onChange={(value) => setContentType(value === "quiz" ? "quiz" : "lesson")}
              testIDPrefix="ai-type"
            />
          </View>

          <Text style={styles.label}>GENERAL STUDY TOPIC</Text>
          <View style={{ marginHorizontal: -spacing.lg }}>
            <ChipRow
              options={AI_TOPICS.map((item) => item.label)}
              value={AI_TOPICS.find((item) => item.id === topic)?.label ?? AI_TOPICS[0].label}
              onChange={(label) => {
                const selected = AI_TOPICS.find((item) => item.label === label);
                if (selected) setTopic(selected.id);
              }}
              testIDPrefix="ai-topic"
            />
          </View>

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
              <ResultBody result={result} onQuizFinish={onQuizFinish} />
            </View>
          ) : null}

          {history.length > 0 && (
            <>
              <Text style={[styles.label, { marginTop: spacing.xl }]}>HISTORY</Text>
              {history.map((item) => (
                <View key={item.id} style={styles.histRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.histType}>{item.content_type.toUpperCase()} · {item.model}</Text>
                    <Text style={styles.histPrompt} numberOfLines={2}>{item.prompt}</Text>
                    <Text style={styles.histDate}>{new Date(item.created_at).toLocaleString()}</Text>
                  </View>
                  <Pressable onPress={() => onDelete(item.id)} testID={`ai-del-${item.id}`}>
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

function isQuizQuestion(value: unknown): value is QuizQuestion {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const question = value as Record<string, unknown>;
  return (
    typeof question.question === "string" &&
    Array.isArray(question.options) &&
    question.options.length === 4 &&
    question.options.every((option) => typeof option === "string") &&
    typeof question.correct_option === "number" &&
    Number.isInteger(question.correct_option) &&
    question.correct_option >= 0 &&
    question.correct_option <= 3 &&
    (question.explanation === undefined || typeof question.explanation === "string")
  );
}

function ResultBody({
  result,
  onQuizFinish,
}: {
  result: AiHistoryItem;
  onQuizFinish: (correct: number) => void;
}) {
  if (result.content_type === "quiz") {
    const parsed = parseLooseJson(result.content);
    const parsedRecord = parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed as Record<string, unknown>
      : null;
    const rawQuestions = Array.isArray(parsed) ? parsed : parsedRecord?.questions;
    const questions = Array.isArray(rawQuestions) ? rawQuestions.filter(isQuizQuestion) : [];
    if (questions.length > 0) {
      return <QuizView questions={questions} onFinish={(correct) => onQuizFinish(correct)} />;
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
  safeNote: { color: theme.textDim, fontSize: 12, lineHeight: 18, marginBottom: spacing.md },
  offlineCard: { backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, padding: spacing.md, marginBottom: spacing.md, gap: spacing.sm },
  offlineTitle: { color: theme.brand, fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  offlineBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, backgroundColor: theme.bg, borderColor: theme.brand, borderWidth: 1, borderRadius: radius.sm, paddingVertical: spacing.sm },
  offlineBtnText: { color: theme.brand, fontSize: 11, fontWeight: "800", letterSpacing: 1 },
  label: { color: theme.textDim, fontSize: 10, fontWeight: "800", letterSpacing: 2, marginBottom: spacing.sm, marginTop: spacing.md },
  genBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: theme.brand, borderRadius: radius.md, paddingVertical: spacing.md, marginTop: spacing.md },
  genBtnText: { color: theme.bg, fontWeight: "900", letterSpacing: 1.5, fontSize: 13 },
  errBox: { flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: "#2A0505", borderColor: theme.error, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginTop: spacing.md },
  errText: { color: theme.error, fontSize: 12, flex: 1 },
  resultBox: { marginTop: spacing.lg, backgroundColor: theme.surface, borderColor: theme.brand, borderLeftWidth: 3, borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
  resultHead: { color: theme.brand, fontSize: 10, fontWeight: "800", letterSpacing: 1.5, marginBottom: spacing.sm },
  resultBody: {},
  rawText: { color: theme.textDim, fontFamily: "Courier New", fontSize: 11, lineHeight: 17 },
  histRow: { flexDirection: "row", gap: spacing.md, alignItems: "center", backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm },
  histType: { color: theme.brand, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  histPrompt: { color: theme.text, fontSize: 13, marginTop: 2 },
  histDate: { color: theme.textDim, fontSize: 10, marginTop: 4, fontFamily: "Courier New" },
});
