import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

import { theme, spacing, radius } from "@/src/theme";
import { api } from "@/src/api";
import { CodeBlock } from "@/src/CodeBlock";

export default function ToolDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const [tool, setTool] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!slug) return;
    api.tool(slug)
      .then(setTool)
      .catch((error: unknown) => setLoadError(error instanceof Error ? error.message : "Tool reference could not be loaded."))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <SafeAreaView style={styles.safe}><ActivityIndicator color={theme.brand} style={{ marginTop: 40 }} /></SafeAreaView>;
  if (!tool) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}><Ionicons name="arrow-back" size={22} color={theme.brand} /></Pressable>
          <Text style={styles.headerTitle}>LOCAL REFERENCE</Text>
          <View style={{ width: 22 }} />
        </View>
        <Text style={styles.body}>{loadError || "Tool reference not found."}</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()}><Ionicons name="arrow-back" size={22} color={theme.brand} /></Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>{tool.category}</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60 }}>
        <View style={styles.hero}>
          <View style={styles.iconBig}><Ionicons name="hardware-chip" size={28} color={theme.brand} /></View>
          <Text style={styles.name}>{tool.name}</Text>
          <Text style={styles.tagline}>{tool.tagline}</Text>
        </View>

        <Text style={styles.section}>OVERVIEW</Text>
        <Text style={styles.body}>{tool.description}</Text>

        <Text style={styles.section}>INSTALL</Text>
        <CodeBlock code={tool.install} testID="tool-install-code" />

        <Text style={styles.section}>KEY COMMANDS</Text>
        {tool.commands?.map((c: any, i: number) => (
          <View key={i} style={{ marginBottom: spacing.md }}>
            <CodeBlock code={c.cmd} testID={`tool-cmd-${i}`} />
            <Text style={styles.desc}>{c.desc}</Text>
          </View>
        ))}

        {tool.tips?.length ? (
          <>
            <Text style={styles.section}>PRO TIPS</Text>
            {tool.tips.map((t: string, i: number) => (
              <View key={i} style={styles.tipRow}>
                <Ionicons name="alert-circle" size={14} color={theme.warning} />
                <Text style={styles.tipText}>{t}</Text>
              </View>
            ))}
          </>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomColor: theme.border, borderBottomWidth: 1 },
  headerTitle: { color: theme.brand, fontSize: 11, fontWeight: "800", letterSpacing: 2 },
  hero: { alignItems: "center", paddingVertical: spacing.lg, gap: 4 },
  iconBig: { width: 64, height: 64, borderRadius: radius.md, backgroundColor: theme.brandTint, alignItems: "center", justifyContent: "center", marginBottom: spacing.sm },
  name: { color: theme.text, fontSize: 26, fontWeight: "900", letterSpacing: 1 },
  tagline: { color: theme.textDim, fontSize: 13, fontStyle: "italic" },
  section: { color: theme.textDim, fontSize: 10, fontWeight: "800", letterSpacing: 2, marginTop: spacing.lg, marginBottom: spacing.sm },
  body: { color: theme.text, fontSize: 14, lineHeight: 22 },
  desc: { color: theme.textDim, fontSize: 12, marginTop: 4, fontStyle: "italic", paddingHorizontal: spacing.sm },
  tipRow: { flexDirection: "row", gap: spacing.sm, alignItems: "flex-start", marginBottom: spacing.sm },
  tipText: { color: theme.text, fontSize: 13, flex: 1, lineHeight: 19 },
});
