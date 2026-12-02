import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { theme, spacing, radius } from "@/src/theme";
import { ChipRow } from "@/src/ChipRow";
import { api } from "@/src/api";

const CATEGORIES = ["All", "Ethical Hacking", "Hacking", "Command Line", "Termux", "Termux Libs", "Rooted Pixel 7", "LineageOS", "GitHub", "Linux", "Networking", "Python", "Methodology", "Android"];

export default function LibraryScreen() {
  const router = useRouter();
  const [category, setCategory] = useState("All");
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.library(category === "All" ? undefined : category);
      setItems(data);
    } catch (e: any) {
      console.log("library load", e.message);
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => { load(); }, [load]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>KNOWLEDGE LIBRARY</Text>
        <Pressable
          style={styles.cmdBtn}
          onPress={() => router.push("/commands")}
          testID="library-commands-btn"
        >
          <Ionicons name="terminal" size={14} color={theme.brand} />
          <Text style={styles.cmdBtnText}>COMMANDS</Text>
        </Pressable>
      </View>

      <ChipRow options={CATEGORIES} value={category} onChange={setCategory} testIDPrefix="library-chip" />

      {loading ? (
        <ActivityIndicator color={theme.brand} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40, gap: spacing.md }}>
          {items.length === 0 && (
            <Text style={styles.empty}>{"// no articles in this category"}</Text>
          )}
          {items.map((a) => (
            <Pressable
              key={a.slug}
              style={styles.card}
              onPress={() => router.push(`/article/${a.slug}`)}
              testID={`article-card-${a.slug}`}
            >
              <View style={styles.catRow}>
                <View style={styles.catPill}><Text style={styles.catText}>{a.category}</Text></View>
                <Ionicons name="chevron-forward" size={16} color={theme.textDim} />
              </View>
              <Text style={styles.cardTitle}>{a.title}</Text>
              <Text style={styles.cardSummary}>{a.summary}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingVertical: spacing.md },
  title: { color: theme.text, fontSize: 18, fontWeight: "800", letterSpacing: 1.5 },
  cmdBtn: { flexDirection: "row", alignItems: "center", gap: 4, borderWidth: 1, borderColor: theme.brand, paddingHorizontal: spacing.md, paddingVertical: 6, borderRadius: radius.sm },
  cmdBtnText: { color: theme.brand, fontSize: 10, fontWeight: "800", letterSpacing: 1.2 },
  empty: { color: theme.textDim, fontFamily: "Courier New", textAlign: "center", marginTop: 40 },
  card: { backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, padding: spacing.lg, gap: spacing.sm },
  catRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  catPill: { backgroundColor: theme.brandTint, paddingHorizontal: 10, paddingVertical: 3, borderRadius: radius.sm },
  catText: { color: theme.brand, fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  cardTitle: { color: theme.text, fontSize: 16, fontWeight: "700" },
  cardSummary: { color: theme.textDim, fontSize: 12.5, lineHeight: 18 },
});
