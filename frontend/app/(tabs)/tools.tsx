import React, { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, TextInput, ActivityIndicator } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { theme, spacing, radius } from "@/src/theme";
import { ChipRow } from "@/src/ChipRow";
import { api } from "@/src/api";

const CATS = ["All", "Recon", "OSINT", "Scanning", "Web App Testing", "Exploitation", "C2", "Password Cracking", "Post-Exploitation", "Wireless", "Network Analysis", "Forensics", "Mobile", "Cloud"];

export default function ToolsScreen() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.tools(query || undefined, category === "All" ? undefined : category);
      setItems(data);
    } catch {}
    setLoading(false);
  }, [query, category]);

  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>TOOL ENCYCLOPEDIA</Text>
      </View>
      <View style={styles.searchWrap}>
        <Ionicons name="search" size={16} color={theme.textDim} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search nmap, hydra, sqlmap..."
          placeholderTextColor={theme.textDim}
          style={styles.searchInput}
          autoCapitalize="none"
          testID="tools-search-input"
        />
        {query.length > 0 && (
          <Pressable onPress={() => setQuery("")} testID="tools-search-clear">
            <Ionicons name="close-circle" size={16} color={theme.textDim} />
          </Pressable>
        )}
      </View>
      <ChipRow options={CATS} value={category} onChange={setCategory} testIDPrefix="tools-chip" />

      {loading ? (
        <ActivityIndicator color={theme.brand} style={{ marginTop: 40 }} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40 }}>
          {items.length === 0 && <Text style={styles.empty}>{"// no tools matched — try 'All'"}</Text>}
          <View style={styles.grid}>
            {items.map((t) => (
              <Pressable
                key={t.slug}
                style={styles.tile}
                onPress={() => router.push(`/tool/${t.slug}`)}
                testID={`tool-tile-${t.slug}`}
              >
                <View style={styles.tileIcon}>
                  <Ionicons name="hardware-chip" size={20} color={theme.brand} />
                </View>
                <Text style={styles.tileName}>{t.name}</Text>
                <View style={styles.catPill}><Text style={styles.catText}>{t.category}</Text></View>
                <Text style={styles.tileTag} numberOfLines={2}>{t.tagline}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.md, paddingBottom: spacing.sm },
  title: { color: theme.text, fontSize: 18, fontWeight: "800", letterSpacing: 1.5 },
  searchWrap: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginHorizontal: spacing.lg, marginBottom: spacing.md, backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, height: 44 },
  searchInput: { flex: 1, color: theme.text, fontSize: 14, fontFamily: "Courier New" },
  empty: { color: theme.textDim, fontFamily: "Courier New", textAlign: "center", marginTop: 40 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.md },
  tile: { flexBasis: "47%", flexGrow: 1, backgroundColor: theme.surface, borderRadius: radius.md, borderColor: theme.border, borderWidth: 1, padding: spacing.md, gap: 6 },
  tileIcon: { width: 40, height: 40, backgroundColor: theme.brandTint, borderRadius: radius.sm, alignItems: "center", justifyContent: "center", marginBottom: 4 },
  tileName: { color: theme.text, fontSize: 16, fontWeight: "800" },
  catPill: { alignSelf: "flex-start", backgroundColor: theme.surface3, paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.sm },
  catText: { color: theme.brand, fontSize: 9, fontWeight: "800", letterSpacing: 1 },
  tileTag: { color: theme.textDim, fontSize: 11, lineHeight: 15 },
});
