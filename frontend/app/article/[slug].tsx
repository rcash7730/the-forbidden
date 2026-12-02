import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Pressable } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";

import { theme, spacing } from "@/src/theme";
import { api } from "@/src/api";
import { CodeBlock } from "@/src/CodeBlock";

export default function ArticleScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const router = useRouter();
  const [article, setArticle] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!slug) return;
    api.article(slug)
      .then(setArticle)
      .catch((error: unknown) => setLoadError(error instanceof Error ? error.message : "Article could not be loaded."))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <SafeAreaView style={styles.safe}><ActivityIndicator color={theme.brand} style={{ marginTop: 40 }} /></SafeAreaView>;
  if (!article) {
    return (
      <SafeAreaView style={styles.safe} edges={["top"]}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} testID="back-btn"><Ionicons name="arrow-back" size={22} color={theme.brand} /></Pressable>
          <Text style={styles.headerTitle}>LOCAL LIBRARY</Text>
          <View style={{ width: 22 }} />
        </View>
        <Text style={styles.summary}>{loadError || "Article not found."}</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} testID="back-btn"><Ionicons name="arrow-back" size={22} color={theme.brand} /></Pressable>
        <Text style={styles.headerTitle} numberOfLines={1}>{article.category}</Text>
        <View style={{ width: 22 }} />
      </View>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 60 }}>
        <Text style={styles.title}>{article.title}</Text>
        <Text style={styles.summary}>{article.summary}</Text>
        <View style={{ height: 1, backgroundColor: theme.border, marginVertical: spacing.lg }} />
        {renderRich(article.body)}
      </ScrollView>
    </SafeAreaView>
  );
}

// naive renderer: split on ``` for code fences, otherwise render markdown-ish paragraphs
export function renderRich(body: string) {
  const parts = body.split(/```/);
  return parts.map((part, i) => {
    if (i % 2 === 1) return <CodeBlock key={i} code={part.replace(/^\w*\n/, "").trim()} />;
    return part.split("\n").map((line, j) => renderLine(line, `${i}-${j}`));
  });
}

function renderLine(raw: string, key: string) {
  const line = raw.trimEnd();
  if (!line.trim()) return <View key={key} style={{ height: 8 }} />;
  // bold **x**
  const parts = line.split(/(\*\*[^*]+\*\*)/g);
  return (
    <Text key={key} style={styles.body}>
      {parts.map((p, i) => {
        if (p.startsWith("**") && p.endsWith("**")) {
          return <Text key={i} style={styles.bold}>{p.slice(2, -2)}</Text>;
        }
        // inline code `x`
        const codeParts = p.split(/(`[^`]+`)/g);
        return codeParts.map((cp, k) => {
          if (cp.startsWith("`") && cp.endsWith("`")) {
            return <Text key={`${i}-${k}`} style={styles.inlineCode}>{cp.slice(1, -1)}</Text>;
          }
          return <Text key={`${i}-${k}`}>{cp}</Text>;
        });
      })}
    </Text>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: spacing.lg, paddingVertical: spacing.md, borderBottomColor: theme.border, borderBottomWidth: 1 },
  headerTitle: { color: theme.brand, fontSize: 11, fontWeight: "800", letterSpacing: 2 },
  title: { color: theme.text, fontSize: 24, fontWeight: "900", marginBottom: spacing.sm },
  summary: { color: theme.textDim, fontSize: 13, fontStyle: "italic" },
  body: { color: theme.text, fontSize: 14, lineHeight: 22, marginVertical: 4 },
  bold: { fontWeight: "800", color: theme.brand },
  inlineCode: { fontFamily: "Courier New", backgroundColor: theme.surface2, color: "#B7FFDD", paddingHorizontal: 4, borderRadius: 3, fontSize: 12.5 },
});
