import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, TextInput, Pressable, Switch, Share, Platform } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";

import { theme, spacing, radius } from "@/src/theme";
import { api, loadApiKey, saveApiKey, clearApiKey } from "@/src/api";
import { useProgress } from "@/src/progress";

export default function SettingsScreen() {
  const router = useRouter();
  const { reset, refresh } = useProgress();
  const [apiKey, setApiKey] = useState("");
  const [visible, setVisible] = useState(false);
  const [saved, setSaved] = useState(false);
  const [landscape, setLandscape] = useState(false);
  const [status, setStatus] = useState<string>("");

  useEffect(() => {
    let active = true;
    Promise.all([loadApiKey(), api.settings()])
      .then(([key, settings]) => {
        if (!active) return;
        setApiKey(key);
        setLandscape(settings.landscape);
      })
      .catch((error: unknown) => {
        if (active) setStatus(error instanceof Error ? error.message : "Local settings could not be loaded.");
      });
    return () => { active = false; };
  }, []);

  const onSave = async () => {
    try {
      await saveApiKey(apiKey);
      try {
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } catch (error: unknown) {
        console.warn("Haptic feedback is unavailable.", error);
      }
      setSaved(true);
      setStatus("Gemini API key saved securely on this device.");
      setTimeout(() => setSaved(false), 1400);
    } catch (error: unknown) {
      setStatus(error instanceof Error ? error.message : "API key could not be saved.");
    }
  };

  const onClear = async () => {
    try {
      await clearApiKey();
      setApiKey("");
      setStatus("API key removed.");
    } catch (error: unknown) {
      setStatus(error instanceof Error ? error.message : "API key could not be removed.");
    }
  };

  const onBackup = async () => {
    setStatus("Preparing backup...");
    try {
      const data = await api.backup();
      const json = JSON.stringify(data, null, 2);
      await Clipboard.setStringAsync(json);
      let message = `Backup copied to clipboard (${(json.length / 1024).toFixed(1)} KB).`;
      if (Platform.OS !== "web") {
        try {
          await Share.share({ message: json });
        } catch (error: unknown) {
          message += ` Android sharing failed: ${error instanceof Error ? error.message : "unavailable"}`;
        }
      }
      setStatus(message);
    } catch (error: unknown) {
      setStatus(`Backup failed: ${error instanceof Error ? error.message : "Unable to export local data."}`);
    }
  };

  const onRestore = async () => {
    setStatus("Reading clipboard...");
    try {
      const raw = await Clipboard.getStringAsync();
      if (!raw.trim()) throw new Error("Clipboard is empty.");
      const data: unknown = JSON.parse(raw);
      const res = await api.restore(data);
      await refresh();
      const settings = await api.settings();
      setLandscape(settings.landscape);
      setStatus(`Restored: ${JSON.stringify(res.restored)}`);
    } catch (error: unknown) {
      setStatus(`Restore failed: ${error instanceof Error ? error.message : "Unable to restore local data."}`);
    }
  };

  const onResetProgress = async () => {
    try {
      await reset();
      setStatus("Progress reset. XP = 0.");
    } catch (error: unknown) {
      setStatus(error instanceof Error ? error.message : "Progress could not be reset.");
    }
  };

  const onReseed = async () => {
    try {
      const stats = await api.stats();
      setStatus(`Bundled content is available offline: ${stats.library} articles.`);
    } catch (error: unknown) {
      setStatus(error instanceof Error ? error.message : "Bundled content could not be checked.");
    }
  };

  const onLandscapeChange = async (value: boolean) => {
    const previous = landscape;
    setLandscape(value);
    try {
      const settings = await api.saveSettings({ landscape: value });
      setLandscape(settings.landscape);
    } catch (error: unknown) {
      setLandscape(previous);
      setStatus(error instanceof Error ? error.message : "Interface settings could not be saved.");
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={["top"]}>
      <ScrollView contentContainerStyle={{ padding: spacing.lg, paddingBottom: 40, gap: spacing.lg }}>
        <Text style={styles.title}>SETTINGS</Text>

        {/* AI */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>AI EXPANSION ENGINE</Text>

          <View style={styles.row}>
            <View style={styles.iconBox}><Ionicons name="key" size={16} color={theme.brand} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Gemini API Key</Text>
              <Text style={styles.rowSub}>Optional Gemini key; stored securely and excluded from backups</Text>
            </View>
          </View>

          <View style={styles.keyRow}>
            <TextInput
              value={apiKey}
              onChangeText={setApiKey}
              placeholder="AIza..."
              placeholderTextColor={theme.textDim}
              secureTextEntry={!visible}
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.keyInput}
              testID="settings-gemini-key-input"
            />
            <Pressable onPress={() => setVisible(!visible)} style={styles.eyeBtn} testID="settings-toggle-visibility">
              <Ionicons name={visible ? "eye-off" : "eye"} size={16} color={theme.textDim} />
            </Pressable>
          </View>
          <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.sm }}>
            <Pressable style={[styles.btn, styles.btnPrimary]} onPress={onSave} testID="settings-save-key">
              <Ionicons name={saved ? "checkmark" : "save"} size={14} color={theme.bg} />
              <Text style={styles.btnPrimaryText}>{saved ? "SAVED" : "SAVE KEY"}</Text>
            </Pressable>
            <Pressable style={styles.btn} onPress={onClear} testID="settings-clear-key">
              <Ionicons name="trash-outline" size={14} color={theme.error} />
              <Text style={[styles.btnText, { color: theme.error }]}>CLEAR</Text>
            </Pressable>
          </View>

          <Pressable style={styles.aiCta} onPress={() => router.push("/ai-generate")} testID="settings-open-ai">
            <Ionicons name="sparkles" size={14} color={theme.brand} />
            <Text style={styles.aiCtaText}>OPEN AI GENERATOR</Text>
          </Pressable>
        </View>

        {/* UI */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>INTERFACE</Text>
          <View style={styles.row}>
            <View style={styles.iconBox}><Ionicons name="moon" size={16} color={theme.brand} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Dark Theme</Text>
              <Text style={styles.rowSub}>Cyberpunk terminal aesthetic (locked)</Text>
            </View>
            <Switch value={true} disabled trackColor={{ true: theme.brandDim, false: theme.surface3 }} thumbColor={theme.brand} />
          </View>
          <View style={styles.row}>
            <View style={styles.iconBox}><Ionicons name="phone-landscape" size={16} color={theme.brand} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Landscape Mode</Text>
              <Text style={styles.rowSub}>Save this interface preference on-device</Text>
            </View>
            <Switch
              value={landscape}
              onValueChange={onLandscapeChange}
              trackColor={{ true: theme.brandDim, false: theme.surface3 }}
              thumbColor={landscape ? theme.brand : theme.textDim}
              testID="settings-landscape-toggle"
            />
          </View>
        </View>

        {/* Data */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>DATA</Text>
          <Pressable style={styles.row} onPress={onBackup} testID="settings-backup">
            <View style={styles.iconBox}><Ionicons name="download-outline" size={16} color={theme.brand} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Backup / Export</Text>
              <Text style={styles.rowSub}>Copy full JSON to clipboard</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={theme.textDim} />
          </Pressable>
          <Pressable style={styles.row} onPress={onRestore} testID="settings-restore">
            <View style={styles.iconBox}><Ionicons name="push-outline" size={16} color={theme.brand} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Restore / Import</Text>
              <Text style={styles.rowSub}>Paste backup JSON from clipboard</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={theme.textDim} />
          </Pressable>
          <Pressable style={styles.row} onPress={onReseed} testID="settings-reseed">
            <View style={styles.iconBox}><Ionicons name="refresh" size={16} color={theme.brand} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>Check Bundled Content</Text>
              <Text style={styles.rowSub}>Built-in educational content works offline</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={theme.textDim} />
          </Pressable>
          <Pressable style={styles.row} onPress={onResetProgress} testID="settings-reset-progress">
            <View style={[styles.iconBox, { backgroundColor: "#3a1010" }]}><Ionicons name="warning" size={16} color={theme.error} /></View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.rowTitle, { color: theme.error }]}>Reset Progress</Text>
              <Text style={styles.rowSub}>Wipe XP, level & achievements</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color={theme.textDim} />
          </Pressable>
        </View>

        {status ? (
          <View style={styles.statusBox} testID="settings-status">
            <Text style={styles.statusText}>{status}</Text>
          </View>
        ) : null}

        <Text style={styles.footer}>CyberDeck v1.0 · Practice on authorized systems only.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  title: { color: theme.text, fontSize: 22, fontWeight: "900", letterSpacing: 2 },
  section: { backgroundColor: theme.surface, borderRadius: radius.md, borderWidth: 1, borderColor: theme.border, padding: spacing.md, gap: spacing.sm },
  sectionTitle: { color: theme.textDim, fontSize: 10, fontWeight: "800", letterSpacing: 1.8, paddingHorizontal: 4, paddingVertical: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: spacing.md, paddingVertical: spacing.sm, borderTopColor: theme.divider, borderTopWidth: StyleSheet.hairlineWidth },
  iconBox: { width: 32, height: 32, borderRadius: radius.sm, backgroundColor: theme.brandTint, alignItems: "center", justifyContent: "center" },
  rowTitle: { color: theme.text, fontSize: 14, fontWeight: "700" },
  rowSub: { color: theme.textDim, fontSize: 11, marginTop: 1 },
  keyRow: { flexDirection: "row", alignItems: "center", backgroundColor: theme.bg, borderColor: theme.border, borderWidth: 1, borderRadius: radius.md, paddingHorizontal: spacing.md, height: 44, marginTop: spacing.sm },
  keyInput: { flex: 1, color: theme.text, fontSize: 13, fontFamily: "Courier New" },
  eyeBtn: { padding: 4 },
  btn: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: spacing.md, height: 38, borderRadius: radius.sm, borderWidth: 1, borderColor: theme.border, backgroundColor: theme.bg },
  btnText: { fontSize: 11, fontWeight: "800", letterSpacing: 1 },
  btnPrimary: { backgroundColor: theme.brand, borderColor: theme.brand },
  btnPrimaryText: { color: theme.bg, fontSize: 11, fontWeight: "900", letterSpacing: 1 },
  aiCta: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: spacing.md, borderTopColor: theme.divider, borderTopWidth: StyleSheet.hairlineWidth, paddingTop: spacing.md },
  aiCtaText: { color: theme.brand, fontSize: 11, fontWeight: "800", letterSpacing: 1.5 },
  statusBox: { backgroundColor: "#0A0C0E", borderColor: theme.brand, borderWidth: 1, borderLeftWidth: 3, borderRadius: radius.md, padding: spacing.md },
  statusText: { color: theme.brand, fontFamily: "Courier New", fontSize: 12 },
  footer: { color: theme.textDim, fontSize: 11, textAlign: "center", fontFamily: "Courier New", marginTop: spacing.md },
});
