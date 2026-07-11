import React from "react";
import { View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { Ionicons } from "@expo/vector-icons";
import { theme, spacing, radius } from "./theme";

export function CodeBlock({ code, testID }: { code: string; testID?: string }) {
  const [copied, setCopied] = React.useState(false);
  const onCopy = async () => {
    await Clipboard.setStringAsync(code);
    try { await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); } catch {}
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };
  return (
    <View style={styles.codeWrap} testID={testID}>
      <Pressable style={styles.copyBtn} onPress={onCopy} testID={`${testID}-copy`}>
        <Ionicons name={copied ? "checkmark" : "copy-outline"} size={14} color={copied ? theme.success : theme.brand} />
        <Text style={styles.copyText}>{copied ? "COPIED" : "COPY"}</Text>
      </Pressable>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 60 }}>
        <Text style={styles.codeText} selectable>{code}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  codeWrap: {
    backgroundColor: "#0A0C0E",
    borderColor: theme.border,
    borderWidth: 1,
    borderLeftColor: theme.brand,
    borderLeftWidth: 3,
    borderRadius: radius.md,
    padding: spacing.md,
    marginVertical: spacing.sm,
    position: "relative",
  },
  copyBtn: {
    position: "absolute",
    top: 6,
    right: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: theme.surface2,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: theme.border,
    zIndex: 2,
  },
  copyText: { color: theme.brand, fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  codeText: { color: "#B7FFDD", fontFamily: "Courier New", fontSize: 12.5, lineHeight: 20 },
});
