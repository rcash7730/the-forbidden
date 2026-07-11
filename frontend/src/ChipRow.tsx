import React from "react";
import { View, Text, ScrollView, Pressable, StyleSheet } from "react-native";
import { theme, spacing, radius } from "./theme";

export function ChipRow({
  options,
  value,
  onChange,
  testIDPrefix,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  testIDPrefix?: string;
}) {
  return (
    <View style={styles.rowWrap}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {options.map((opt) => {
          const active = opt === value;
          return (
            <Pressable
              key={opt}
              onPress={() => onChange(opt)}
              style={[styles.chip, active && styles.chipActive]}
              testID={testIDPrefix ? `${testIDPrefix}-${opt}` : undefined}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  rowWrap: { height: 56, justifyContent: "center", borderBottomColor: theme.border, borderBottomWidth: 1, backgroundColor: theme.bg },
  row: { gap: spacing.sm, paddingHorizontal: spacing.lg, alignItems: "center" },
  chip: {
    height: 36,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: theme.border,
    backgroundColor: theme.surface2,
    justifyContent: "center",
    flexShrink: 0,
  },
  chipActive: { borderColor: theme.brand, backgroundColor: theme.brandTint },
  chipText: { color: theme.textDim, fontSize: 12, fontWeight: "600", letterSpacing: 0.5 },
  chipTextActive: { color: theme.brand },
});
