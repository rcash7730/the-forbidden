import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { theme, spacing, radius } from "@/src/theme";
import { ChipRow } from "@/src/ChipRow";
import { CodeBlock } from "@/src/CodeBlock";
import { api } from "@/src/api";

const CATS = ["All"];

export default function CommandsScreen() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.commands(query || undefined, cat === "All" ? undefined : cat);
      setItems(data);
    } catch (error: unknown) {
      console.error("Local command references could not be loaded.", error);
    } finally {
      setLoading(false);
    }
  }, [query, cat]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} testID="commands-back"><Ionicons name="arrow-back" size={22} color={theme.brand} /></Pressable>
        <Text style={styles.title}>COMMAND REFERENCE</Text>
        <View style={{ width: 22 }} />
      </View>
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={16} color={theme.textDim} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search local command reference..."
          placeholderTextColor={theme.textDim}
          style={styles.searchInput}
          autoCapitalize="none"
          testID="commands-search-input"
        />
      </View>
      <ChipRow options={CATS} value={cat} onChange={setCat} testIDPrefix="commands-chip" />

      {loading ? (
        <ActivityIndicator color={theme.brand} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}>
          {items.length === 0 && <Text style={styles.empty}>{"// operational command references are not included in this safe local edition"}</Text>}
          {items.map((c, i) => (
            <View key={i} style={styles.card} testID={`command-card-${i}`}>
              <View style={styles.cardHead}>
                <View style={styles.catPill}><Text style={styles.catText}>{c.category}</Text></View>
              </View>
              <CodeBlock code={c.cmd} testID={`command-code-${i}`} />
              <Text style={styles.desc}>{c.desc}</Text>
              {c.example && c.example !== c.cmd && (
                <>
                  <Text style={styles.exLabel}>EXAMPLE</Text>
                  <CodeBlock code={c.example} testID={`command-example-${i}`} />
                </>
              )}
            </View>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomColor: theme.border, borderBottomWidth: 1 },
  title: { color: theme.brand, fontSize: 12, fontWeight: "800", letterSpacing: 2 },
  searchWrap: { flexDirection: "row", alignItems: "center", gap: spacing.sm, margin: spacing.lg, marginBottom: spacing.md, backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, height: 44 },
  searchInput: { flex: 1, color: theme.text, fontSize: 14, fontFamily: "Courier New" },
  empty: { color: theme.textDim, fontFamily: "Courier New", textAlign: "center", marginTop: 40 },
  card: { backgroundColor: theme.surface, borderRadius: radius.md, borderColor: theme.border, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md, gap: 4 },
  cardHead: { flexDirection: "row", justifyContent: "flex-start" },
  catPill: { backgroundColor: theme.brandTint, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.sm },
  catText: { color: theme.brand, fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  desc: { color: theme.textDim, fontSize: 12.5, lineHeight: 19, fontStyle: "italic" },
  exLabel: { color: theme.textDim, fontSize: 9, fontWeight: "800", letterSpacing: 1.5, marginTop: spacing.sm },
});
