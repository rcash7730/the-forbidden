import React, { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView, StyleSheet, RefreshControl, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import Animated, { useSharedValue, useAnimatedStyle, withRepeat, withTiming, Easing } from "react-native-reanimated";

import { theme, spacing, radius } from "@/src/theme";
import { api } from "@/src/api";
import { useProgress } from "@/src/progress";

export default function HomeScreen() {
  const router = useRouter();
  const { progress, refresh } = useProgress();
  const [stats, setStats] = useState<any>(null);
  const [refreshing, setRefreshing] = useState(false);

  const pulse = useSharedValue(0);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.inOut(Easing.ease) }), -1, true);
  }, [pulse]);
  const pulseStyle = useAnimatedStyle(() => ({ opacity: 0.4 + pulse.value * 0.6 }));

  const load = useCallback(async () => {
    try {
      const s = await api.stats();
      setStats(s);
    } catch (error: unknown) {
      console.error("Local dashboard stats could not be loaded.", error);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([load(), refresh()]);
    setRefreshing(false);
  };

  const xp = progress?.total_xp ?? 0;
  const level = progress?.level ?? 1;
  const xpInLevel = xp % 500;
  const xpPct = Math.min(100, (xpInLevel / 500) * 100);
  const completed = progress?.completed_scenarios?.length ?? 0;
  const achievements = progress?.achievements ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.brand} />}
        testID="home-scroll"
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <Animated.View style={[styles.dot, pulseStyle]} />
            <Text style={styles.brand}>CYBERDECK</Text>
          </View>
          <Text style={styles.subBrand}>{"// operator dashboard"}</Text>
        </View>

        {/* Hero XP card */}
        <LinearGradient
          colors={["#0F2A20", "#0B0D0F"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.heroRow}>
            <View>
              <Text style={styles.heroLabel}>OPERATOR LEVEL</Text>
              <Text style={styles.heroLevel} testID="home-level">LVL {level}</Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text style={styles.heroLabel}>TOTAL XP</Text>
              <Text style={styles.heroXp} testID="home-xp">{xp}</Text>
            </View>
          </View>
          <View style={styles.xpBar}>
            <View style={[styles.xpFill, { width: `${xpPct}%` }]} />
          </View>
          <Text style={styles.heroHint}>{500 - xpInLevel} XP to level {level + 1}</Text>
        </LinearGradient>

        {/* Live stats grid */}
        <Text style={styles.section}>LIVE STATS</Text>
        <View style={styles.statsGrid}>
          <StatCard icon="hardware-chip" label="TOOLS" value={stats?.tools ?? "—"} color={theme.brand} />
          <StatCard icon="book" label="ARTICLES" value={stats?.library ?? "—"} color={theme.info} />
          <StatCard icon="terminal" label="COMMANDS" value={stats?.commands ?? "—"} color={theme.warning} />
          <StatCard icon="flag" label="LABS" value={stats?.scenarios ?? "—"} color={theme.success} />
        </View>

        {/* Active scenario progress */}
        <Text style={styles.section}>PROGRESS</Text>
        <View style={styles.card}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: spacing.md }}>
            <Text style={styles.cardTitle}>Labs Completed</Text>
            <Text style={styles.cardValue}>{completed} / {stats?.scenarios ?? "—"}</Text>
          </View>
          <View style={styles.xpBar}>
            <View style={[styles.xpFill, { width: `${Math.min(100, (completed / Math.max(1, stats?.scenarios ?? 1)) * 100)}%` }]} />
          </View>
          <Pressable
            style={styles.cta}
            onPress={() => router.push("/(tabs)/academy")}
            testID="cta-open-academy"
          >
            <Text style={styles.ctaText}>OPEN ACADEMY</Text>
            <Ionicons name="arrow-forward" size={14} color={theme.brand} />
          </Pressable>
        </View>

        {/* Achievements */}
        <Text style={styles.section}>ACHIEVEMENTS</Text>
        {achievements.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.dim}>{"// no unlocks yet — take an offline study quiz to earn XP"}</Text>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md, paddingHorizontal: spacing.lg }}>
            {achievements.map((a) => (
              <View key={a.key} style={styles.badge} testID={`achievement-${a.key}`}>
                <Ionicons name="trophy" size={22} color={theme.warning} />
                <Text style={styles.badgeText}>{a.name}</Text>
              </View>
            ))}
          </ScrollView>
        )}

        {/* Quick actions */}
        <Text style={styles.section}>QUICK ACCESS</Text>
        <View style={styles.quickGrid}>
          <QuickBtn icon="book" label="Knowledge Library" onPress={() => router.push("/(tabs)/library")} testID="quick-library" />
          <QuickBtn icon="hardware-chip" label="Tool Encyclopedia" onPress={() => router.push("/(tabs)/tools")} testID="quick-tools" />
          <QuickBtn icon="terminal" label="Command Reference" onPress={() => router.push("/commands")} testID="quick-commands" />
          <QuickBtn icon="sparkles" label="AI Expansion" onPress={() => router.push("/ai-generate")} testID="quick-ai" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({ icon, label, value, color }: any) {
  return (
    <View style={[styles.statCard, { borderLeftColor: color }]}>
      <Ionicons name={icon} size={18} color={color} />
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function QuickBtn({ icon, label, onPress, testID }: any) {
  return (
    <Pressable style={styles.quickBtn} onPress={onPress} testID={testID}>
      <View style={styles.quickIconBox}>
        <Ionicons name={icon} size={18} color={theme.brand} />
      </View>
      <Text style={styles.quickLabel}>{label}</Text>
      <Ionicons name="chevron-forward" size={16} color={theme.textDim} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.brand },
  brand: { color: theme.text, fontSize: 22, fontWeight: "800", letterSpacing: 2 },
  subBrand: { color: theme.textDim, fontFamily: "Courier New", fontSize: 11, marginTop: 2 },
  hero: { marginHorizontal: spacing.lg, marginTop: spacing.md, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, padding: spacing.lg },
  heroRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: spacing.md },
  heroLabel: { color: theme.textDim, fontSize: 10, letterSpacing: 1.5, fontWeight: "700" },
  heroLevel: { color: theme.brand, fontSize: 32, fontWeight: "900", letterSpacing: 1 },
  heroXp: { color: theme.text, fontSize: 32, fontWeight: "900", letterSpacing: 1 },
  xpBar: { height: 6, backgroundColor: theme.surface3, borderRadius: 3, overflow: "hidden" },
  xpFill: { height: 6, backgroundColor: theme.brand },
  heroHint: { color: theme.textDim, fontSize: 11, marginTop: spacing.sm, fontFamily: "Courier New" },
  section: { color: theme.textDim, fontSize: 11, fontWeight: "700", letterSpacing: 2, paddingHorizontal: spacing.lg, marginTop: spacing.xl, marginBottom: spacing.sm },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", paddingHorizontal: spacing.lg, gap: spacing.md },
  statCard: { flexBasis: "47%", flexGrow: 1, backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, borderLeftWidth: 3, padding: spacing.md, gap: 4 },
  statValue: { color: theme.text, fontSize: 22, fontWeight: "800" },
  statLabel: { color: theme.textDim, fontSize: 10, fontWeight: "700", letterSpacing: 1.2 },
  card: { marginHorizontal: spacing.lg, backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, padding: spacing.lg },
  cardTitle: { color: theme.text, fontSize: 14, fontWeight: "700" },
  cardValue: { color: theme.brand, fontSize: 14, fontWeight: "800" },
  dim: { color: theme.textDim, fontSize: 12, fontFamily: "Courier New" },
  cta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: spacing.md, alignSelf: "flex-start" },
  ctaText: { color: theme.brand, fontSize: 11, fontWeight: "800", letterSpacing: 1.5 },
  badge: { backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, minWidth: 120, alignItems: "center", gap: 4 },
  badgeText: { color: theme.text, fontSize: 12, fontWeight: "700" },
  quickGrid: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  quickBtn: { flexDirection: "row", alignItems: "center", gap: spacing.md, backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, padding: spacing.md },
  quickIconBox: { width: 36, height: 36, borderRadius: radius.sm, backgroundColor: theme.brandTint, alignItems: "center", justifyContent: "center" },
  quickLabel: { flex: 1, color: theme.text, fontSize: 14, fontWeight: "600" },
});
