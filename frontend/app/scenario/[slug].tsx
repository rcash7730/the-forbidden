import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import * as Haptics from "expo-haptics";

import { theme, spacing, radius } from "@/src/theme";
import { api } from "@/src/api";
import { storage } from "@/src/utils/storage";
import { useProgress } from "@/src/progress";

const diffColor = (d: string) => d === "Easy" ? theme.success : d === "Medium" ? theme.warning : theme.error;

function HintRow({ index, hint }: { index: number; hint: string }) {
  const [shown, setShown] = useState(false);
  return (
    <Pressable style={hintStyles.row} onPress={() => setShown(!shown)} testID={`hint-${index}`}>
      <Ionicons name={shown ? "bulb" : "bulb-outline"} size={16} color={shown ? theme.warning : theme.textDim} />
      {shown ? (
        <Text style={hintStyles.text}>{hint}</Text>
      ) : (
        <Text style={hintStyles.tap}>Tap to reveal hint {index + 1}</Text>
      )}
    </Pressable>
  );
}

const hintStyles = StyleSheet.create({
  row: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start", backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: radius.md, padding: spacing.md, marginBottom: spacing.sm },
  text: { color: theme.text, fontSize: 13, flex: 1, lineHeight: 19 },
  tap: { color: theme.textDim, fontSize: 12, flex: 1, fontStyle: "italic" },
});

export default function ScenarioDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const { progress, completeScenario } = useProgress();
  const [s, setS] = useState<any>(null);
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState<boolean[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      return;
    }
    let active = true;
    api.scenario(slug).then((data) => {
      if (!active) return;
      setS(data);
      const n = data?.steps?.length ?? 0;
      storage.getItem<boolean[]>(`lab-steps-${slug}`, []).then((saved) => {
        if (!active) return;
        const base = Array(n).fill(false);
        if (Array.isArray(saved)) saved.slice(0, n).forEach((v: boolean, i: number) => (base[i] = !!v));
        setChecked(base);
      }).catch((error: unknown) => {
        if (active) setLoadError(error instanceof Error ? error.message : "Saved lab progress could not be loaded.");
      });
    }).catch((error: unknown) => {
      if (active) setLoadError(error instanceof Error ? error.message : "Lab could not be loaded.");
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [slug]);

  if (loading) return <SafeAreaView style={styles.safe}><ActivityIndicator color={theme.brand} style={{ marginTop: 40 }} /></SafeAreaView>;
  if (!s) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}><Ionicons name="arrow-back" size={22} color={theme.brand} /></Pressable>
          <Text style={styles.headerTitle}>ACADEMY</Text>
          <View style={{ width: 22 }} />
        </View>
        <Text style={styles.body}>{loadError || "Interactive labs are not included in this safe local edition."}</Text>
      </SafeAreaView>
    );
  }

  const done = progress?.completed_scenarios?.includes(s.slug);

  const stepsTotal = s.steps?.length ?? 0;
  const stepsDone = checked.filter(Boolean).length;
  const allChecked = stepsTotal > 0 && stepsDone === stepsTotal;

  const toggleStep = (i: number) => {
    setChecked((prev) => {
      const next = [...prev];
      next[i] = !next[i];
      storage.setItem(`lab-steps-${slug}`, next);
      return next;
    });
  };

  const onComplete = async () => {
    if (done || busy) return;
    setBusy(true);
    try {
      await completeScenario(s.slug, s.xp);
      try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
    } finally { setBusy(false); }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}><Ionicons name="arrow-back" size={22} color={theme.brand} /></Pressable>
        <Text style={styles.headerTitle}>SCENARIO</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60 }}>
        <View style={styles.metaRow}>
          <View style={[styles.diffPill, { borderColor: diffColor(s.difficulty) }]}>
            <Text style={[styles.diffText, { color: diffColor(s.difficulty) }]}>{s.difficulty.toUpperCase()}</Text>
          </View>
          <View style={styles.xpTag}>
            <Ionicons name="flash" size={12} color={theme.brand} />
            <Text style={styles.xpText}>{s.xp} XP</Text>
          </View>
          <View style={styles.xpTag}>
            <Ionicons name="time-outline" size={12} color={theme.textDim} />
            <Text style={[styles.xpText, { color: theme.textDim }]}>{s.duration}</Text>
          </View>
          {s.category ? (
            <View style={styles.catPill}><Text style={styles.catPillText}>{s.category.toUpperCase()}</Text></View>
          ) : null}
        </View>
        <Text style={styles.title}>{s.title}</Text>

        <Text style={styles.section}>OBJECTIVE</Text>
        <Text style={styles.body}>{s.objective}</Text>

        <Text style={styles.section}>STEPS</Text>
        <View style={styles.progressWrap}>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressFill, { width: `${stepsTotal ? (stepsDone / stepsTotal) * 100 : 0}%` }]} />
          </View>
          <Text style={styles.progressText}>{stepsDone}/{stepsTotal} done</Text>
        </View>
        {s.steps?.map((step: string, i: number) => (
          <Pressable key={i} style={styles.stepRow} onPress={() => toggleStep(i)} testID={`lab-step-${i}`}>
            <View style={[styles.stepCheck, checked[i] && styles.stepCheckOn]}>
              {checked[i]
                ? <Ionicons name="checkmark" size={16} color={theme.bg} />
                : <Text style={styles.stepNumText}>{i + 1}</Text>}
            </View>
            <Text style={[styles.stepText, checked[i] && styles.stepTextDone]}>{step}</Text>
          </Pressable>
        ))}

        <Text style={styles.section}>SUCCESS CRITERIA</Text>
        <View style={styles.successBox}>
          <Ionicons name="flag" size={14} color={theme.brand} />
          <Text style={styles.successText}>{s.success_criteria}</Text>
        </View>

        {s.hints?.length ? (
          <>
            <Text style={styles.section}>HINTS</Text>
            {s.hints.map((h: string, i: number) => (
              <HintRow key={i} index={i} hint={h} />
            ))}
          </>
        ) : null}

        <Pressable
          style={[styles.completeBtn, done && styles.completeDone, (!allChecked && !done) && styles.completeDim]}
          onPress={onComplete}
          disabled={done || busy || !allChecked}
          testID="scenario-complete-btn"
        >
          {done ? (
            <>
              <Ionicons name="checkmark-circle" size={18} color={theme.success} />
              <Text style={[styles.completeText, { color: theme.success }]}>COMPLETED · +{s.xp} XP</Text>
            </>
          ) : allChecked ? (
            <>
              <Ionicons name="checkmark-done" size={18} color={theme.bg} />
              <Text style={[styles.completeText, { color: theme.bg }]}>MARK COMPLETE · +{s.xp} XP</Text>
            </>
          ) : (
            <>
              <Ionicons name="lock-closed" size={16} color={theme.textDim} />
              <Text style={[styles.completeText, { color: theme.textDim }]}>CHECK ALL STEPS TO FINISH</Text>
            </>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomColor: theme.border, borderBottomWidth: 1 },
  headerTitle: { color: theme.brand, fontSize: 11, fontWeight: "800", letterSpacing: 2 },
  metaRow: { flexDirection: "row", gap: spacing.sm, marginBottom: spacing.md, flexWrap: "wrap" },
  diffPill: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.sm },
  diffText: { fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  catPill: { backgroundColor: theme.surface3, paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.sm, justifyContent: "center" },
  catPillText: { color: theme.textDim, fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  xpTag: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: theme.brandTint, paddingHorizontal: 8, paddingVertical: 4, borderRadius: radius.sm },
  xpText: { color: theme.brand, fontSize: 11, fontWeight: "800" },
  title: { color: theme.text, fontSize: 24, fontWeight: "900" },
  section: { color: theme.textDim, fontSize: 10, fontWeight: "800", letterSpacing: 2, marginTop: spacing.xl, marginBottom: spacing.sm },
  body: { color: theme.text, fontSize: 14, lineHeight: 22 },
  stepRow: { flexDirection: "row", gap: spacing.md, marginBottom: spacing.md, alignItems: "flex-start" },
  stepNum: { width: 28, height: 28, borderRadius: 14, backgroundColor: theme.brandTint, borderColor: theme.brand, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  stepNumText: { color: theme.brand, fontWeight: "900", fontSize: 12 },
  stepCheck: { width: 28, height: 28, borderRadius: 8, backgroundColor: theme.surface2, borderColor: theme.border, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  stepCheckOn: { backgroundColor: theme.brand, borderColor: theme.brand },
  stepText: { color: theme.text, flex: 1, fontSize: 13.5, lineHeight: 20 },
  stepTextDone: { color: theme.textDim, textDecorationLine: "line-through" },
  progressWrap: { marginBottom: spacing.md, gap: 6 },
  progressBarBg: { height: 6, backgroundColor: theme.surface3, borderRadius: 3, overflow: "hidden" },
  progressFill: { height: 6, backgroundColor: theme.brand },
  progressText: { color: theme.textDim, fontSize: 11, fontFamily: "Courier New" },
  completeDim: { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1 },
  successBox: { flexDirection: "row", gap: spacing.sm, backgroundColor: theme.surface, borderColor: theme.brand, borderLeftWidth: 3, borderWidth: 1, borderRadius: radius.md, padding: spacing.md },
  successText: { color: theme.text, fontSize: 13, flex: 1, lineHeight: 20 },
  completeBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: spacing.sm, backgroundColor: theme.brand, borderRadius: radius.md, paddingVertical: spacing.md, marginTop: spacing.xl },
  completeDone: { backgroundColor: theme.surface, borderColor: theme.success, borderWidth: 1 },
  completeText: { fontSize: 13, fontWeight: "900", letterSpacing: 1.5 },
});
