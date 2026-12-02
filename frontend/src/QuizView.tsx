import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { theme, spacing, radius } from "./theme";

export type QuizQuestion = {
  question: string;
  options: string[];
  correct_option: number;
  explanation?: string;
};

export function QuizView({
  questions,
  onFinish,
}: {
  questions: QuizQuestion[];
  onFinish: (correct: number, total: number) => void;
}) {
  const [idx, setIdx] = useState(0);
  const [selections, setSelections] = useState<(number | null)[]>(
    Array(questions.length).fill(null)
  );
  const [finished, setFinished] = useState(false);

  const q = questions[idx];
  const picked = selections[idx];
  const score = selections.filter(
    (s, i) => s !== null && s === questions[i].correct_option
  ).length;
  const allAnswered = selections.every((s) => s !== null);

  const choose = async (i: number) => {
    if (picked !== null) return;
    const next = [...selections];
    next[idx] = i;
    setSelections(next);
    try {
      await Haptics.notificationAsync(
        i === q.correct_option
          ? Haptics.NotificationFeedbackType.Success
          : Haptics.NotificationFeedbackType.Error
      );
    } catch (error: unknown) {
      console.warn("Quiz haptic feedback is unavailable.", error);
    }
  };

  const go = (dir: number) => {
    const n = idx + dir;
    if (n >= 0 && n < questions.length) setIdx(n);
  };

  if (finished) {
    const pct = Math.round((score / questions.length) * 100);
    return (
      <View style={styles.resultWrap} testID="quiz-result">
        <Ionicons name="trophy" size={40} color={theme.warning} />
        <Text style={styles.resultScore}>
          {score} / {questions.length}
        </Text>
        <Text style={styles.resultPct}>{pct}% correct · +{score * 20} XP</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap} testID="quiz-view">
      <View style={styles.progressRow}>
        <Text style={styles.counter}>
          Q{idx + 1} / {questions.length}
        </Text>
        <Text style={styles.scoreTag}>Score {score}</Text>
      </View>
      <Text style={styles.question}>{q.question}</Text>

      {q.options.map((opt, i) => {
        const isPicked = picked === i;
        const isCorrect = i === q.correct_option;
        let state: "idle" | "correct" | "wrong" = "idle";
        if (picked !== null) {
          if (isCorrect) state = "correct";
          else if (isPicked) state = "wrong";
        }
        return (
          <Pressable
            key={i}
            style={[
              styles.option,
              state === "correct" && styles.optCorrect,
              state === "wrong" && styles.optWrong,
            ]}
            onPress={() => choose(i)}
            testID={`quiz-option-${idx}-${i}`}
          >
            <Text
              style={[
                styles.optText,
                state === "correct" && { color: theme.success },
                state === "wrong" && { color: theme.error },
              ]}
            >
              {opt}
            </Text>
            {state === "correct" && (
              <Ionicons name="checkmark-circle" size={18} color={theme.success} />
            )}
            {state === "wrong" && (
              <Ionicons name="close-circle" size={18} color={theme.error} />
            )}
          </Pressable>
        );
      })}

      {picked !== null && q.explanation ? (
        <View style={styles.explain}>
          <Text style={styles.explainText}>{q.explanation}</Text>
        </View>
      ) : null}

      <View style={styles.nav}>
        <Pressable
          style={[styles.navBtn, idx === 0 && { opacity: 0.4 }]}
          onPress={() => go(-1)}
          disabled={idx === 0}
          testID="quiz-prev"
        >
          <Ionicons name="chevron-back" size={16} color={theme.text} />
          <Text style={styles.navText}>PREV</Text>
        </Pressable>

        {idx < questions.length - 1 ? (
          <Pressable
            style={[styles.navBtn, picked === null && { opacity: 0.4 }]}
            onPress={() => go(1)}
            disabled={picked === null}
            testID="quiz-next"
          >
            <Text style={styles.navText}>NEXT</Text>
            <Ionicons name="chevron-forward" size={16} color={theme.text} />
          </Pressable>
        ) : (
          <Pressable
            style={[styles.finishBtn, !allAnswered && { opacity: 0.4 }]}
            onPress={() => {
              setFinished(true);
              onFinish(score, questions.length);
            }}
            disabled={!allAnswered}
            testID="quiz-finish"
          >
            <Text style={styles.finishText}>FINISH · +{score * 20} XP</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  progressRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  counter: { color: theme.brand, fontSize: 11, fontWeight: "800", letterSpacing: 1.5 },
  scoreTag: { color: theme.textDim, fontSize: 11, fontWeight: "700" },
  question: { color: theme.text, fontSize: 16, fontWeight: "700", lineHeight: 23, marginVertical: spacing.sm },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: theme.bg,
    borderColor: theme.border,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  optCorrect: { borderColor: theme.success, backgroundColor: "#0A2010" },
  optWrong: { borderColor: theme.error, backgroundColor: "#200808" },
  optText: { color: theme.text, fontSize: 14, flex: 1 },
  explain: {
    backgroundColor: theme.surface2,
    borderLeftColor: theme.brand,
    borderLeftWidth: 3,
    borderRadius: radius.sm,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  explainText: { color: theme.textDim, fontSize: 12.5, lineHeight: 19 },
  nav: { flexDirection: "row", justifyContent: "space-between", marginTop: spacing.sm },
  navBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: spacing.lg,
    height: 40,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface,
  },
  navText: { color: theme.text, fontSize: 11, fontWeight: "800", letterSpacing: 1 },
  finishBtn: {
    flex: 1,
    marginLeft: spacing.sm,
    alignItems: "center",
    justifyContent: "center",
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: theme.brand,
  },
  finishText: { color: theme.bg, fontSize: 12, fontWeight: "900", letterSpacing: 1 },
  resultWrap: { alignItems: "center", gap: spacing.sm, paddingVertical: spacing.lg },
  resultScore: { color: theme.text, fontSize: 36, fontWeight: "900" },
  resultPct: { color: theme.brand, fontSize: 14, fontWeight: "700" },
});
