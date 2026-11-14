import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator, ImageBackground } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";

import { theme, spacing, radius } from "@/src/theme";
import { ChipRow } from "@/src/ChipRow";
import { api } from "@/src/api";
import { useProgress } from "@/src/progress";

const DIFFS = ["All", "Easy", "Medium", "Hard"];
const CATS = ["All", "Recon", "Web", "Network", "Windows", "Cloud", "Wireless", "Password", "Social", "Linux", "Reporting"];
const HERO_IMG = "https://images.unsplash.com/photo-1642345843526-6279c8880a49?crop=entropy&cs=srgb&fm=jpg&ixid=M3w3NTY2Nzd8MHwxfHNlYXJjaHwxfHxjeWJlcnB1bmslMjBzZXJ2ZXIlMjByb29tJTIwZGFya3xlbnwwfHx8fDE3ODM3NDA2Nzh8MA&ixlib=rb-4.1.0&q=85";

const diffColor = (d: string) => d === "Easy" ? theme.success : d === "Medium" ? theme.warning : theme.error;

export default function AcademyScreen() {
  const router = useRouter();
  const { progress } = useProgress();
  const [diff, setDiff] = useState("All");
  const [cat, setCat] = useState("All");
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.scenarios(diff === "All" ? undefined : diff, cat === "All" ? undefined : cat);
      setItems(data);
    } catch {}
    setLoading(false);
  }, [diff, cat]);

  useEffect(() => { load(); }, [load]);

  // refresh when returning to the screen (e.g. after saving an AI lab)
  useFocusEffect(useCallback(() => { load(); }, [load]));

  const completed = new Set(progress?.completed_scenarios ?? []);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <ImageBackground source={{ uri: HERO_IMG }} style={styles.hero} imageStyle={{ borderRadius: radius.md }}>
          <LinearGradient colors={["transparent", "rgba(11,13,15,0.96)"]} style={styles.heroScrim}>
            <Text style={styles.heroKicker}>{"// SCENARIO ACADEMY"}</Text>
            <Text style={styles.heroTitle}>Train. Attack. Report.</Text>
            <Text style={styles.heroSub}>{items.length} labs · earn XP · unlock ranks</Text>
          </LinearGradient>
        </ImageBackground>

        <Text style={styles.filterLabel}>TOPIC</Text>
        <ChipRow options={CATS} value={cat} onChange={setCat} testIDPrefix="academy-cat" />
        <Text style={styles.filterLabel}>DIFFICULTY</Text>
        <ChipRow options={DIFFS} value={diff} onChange={setDiff} testIDPrefix="academy-chip" />

        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          {loading && <ActivityIndicator color={theme.brand} />}
          {!loading && items.length === 0 && <Text style={styles.empty}>{"// no scenarios in this tier"}</Text>}
          {items.map((s) => {
            const isDone = completed.has(s.slug);
            return (
              <Pressable
                key={s.slug}
                style={[styles.card, isDone && styles.cardDone]}
                onPress={() => router.push(`/scenario/${s.slug}`)}
                testID={`scenario-card-${s.slug}`}
              >
                <View style={styles.cardHeaderRow}>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    <View style={[styles.diffPill, { borderColor: diffColor(s.difficulty) }]}>
                      <Text style={[styles.diffText, { color: diffColor(s.difficulty) }]}>{s.difficulty.toUpperCase()}</Text>
                    </View>
                    {s.category ? (
                      <View style={styles.catPill}><Text style={styles.catPillText}>{s.category.toUpperCase()}</Text></View>
                    ) : null}
                    {s.ai_generated ? (
                      <View style={styles.aiPill}>
                        <Ionicons name="sparkles" size={10} color={theme.info} />
                        <Text style={styles.aiPillText}>AI</Text>
                      </View>
                    ) : null}
                  </View>
                  <View style={styles.xpTag}>
                    <Ionicons name="flash" size={12} color={theme.brand} />
                    <Text style={styles.xpText}>{s.xp} XP</Text>
                  </View>
                </View>
                <Text style={styles.cardTitle}>{s.title}</Text>
                <Text style={styles.cardObj} numberOfLines={2}>{s.objective}</Text>
                <View style={styles.cardFooter}>
                  <View style={styles.durRow}>
                    <Ionicons name="time-outline" size={12} color={theme.textDim} />
                    <Text style={styles.durText}>{s.duration}</Text>
                  </View>
                  {isDone ? (
                    <View style={styles.doneRow}>
                      <Ionicons name="checkmark-circle" size={14} color={theme.success} />
                      <Text style={styles.doneText}>COMPLETED</Text>
                    </View>
                  ) : (
                    <Text style={styles.launch}>LAUNCH →</Text>
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  hero: { height: 180, margin: spacing.lg, borderRadius: radius.md, overflow: "hidden", justifyContent: "flex-end" },
  heroScrim: { padding: spacing.lg, borderRadius: radius.md },
  heroKicker: { color: theme.brand, fontFamily: "Courier New", fontSize: 11, letterSpacing: 1.5 },
  heroTitle: { color: theme.text, fontSize: 24, fontWeight: "900", marginTop: 4 },
  heroSub: { color: theme.textDim, fontSize: 12, marginTop: 4 },
  filterLabel: { color: theme.textDim, fontSize: 9, fontWeight: "800", letterSpacing: 1.8, paddingHorizontal: spacing.lg, marginTop: spacing.md, marginBottom: 2 },
  catPill: { backgroundColor: theme.surface3, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm, justifyContent: "center" },
  catPillText: { color: theme.textDim, fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  aiPill: { flexDirection: "row", alignItems: "center", gap: 3, backgroundColor: "#06242A", paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  aiPillText: { color: theme.info, fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  empty: { color: theme.textDim, fontFamily: "Courier New", textAlign: "center", marginTop: 40 },
  card: { backgroundColor: theme.surface, borderRadius: radius.md, borderColor: theme.border, borderWidth: 1, padding: spacing.lg, gap: spacing.sm },
  cardDone: { borderColor: theme.brandDim, borderLeftWidth: 3 },
  cardHeaderRow: { flexDirection: "row", justifyContent: "space-between" },
  diffPill: { borderWidth: 1, paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.sm },
  diffText: { fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  xpTag: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: theme.brandTint, paddingHorizontal: 8, paddingVertical: 3, borderRadius: radius.sm },
  xpText: { color: theme.brand, fontSize: 11, fontWeight: "800" },
  cardTitle: { color: theme.text, fontSize: 16, fontWeight: "700" },
  cardObj: { color: theme.textDim, fontSize: 12.5, lineHeight: 18 },
  cardFooter: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: spacing.sm },
  durRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  durText: { color: theme.textDim, fontSize: 11, fontFamily: "Courier New" },
  doneRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  doneText: { color: theme.success, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  launch: { color: theme.brand, fontSize: 11, fontWeight: "800", letterSpacing: 1.5 },
});
