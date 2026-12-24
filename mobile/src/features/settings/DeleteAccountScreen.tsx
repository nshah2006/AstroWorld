import { usePreventRemove } from "expo-router/react-navigation";
import { useState } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { PageFrame } from "@/features/legal/PageFrame";
import { useAuth } from "@/state/auth";
import { useConnectivity } from "@/state/connectivity";
import { useOnboarding } from "@/state/onboarding";
import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Tap } from "@/ui/primitives";
import { TextField } from "@/ui/shared";

const CONFIRM_WORD = "DELETE";

const REMOVED = [
  "Your sign-in, email address, and profile",
  "Your sessions, plans, saved sites, and equipment",
  "Your posts, including the replies others left on them, and your own replies, likes, and follows",
  "Your listings and conversations. Messages disappear for the other person too",
  "All your photos",
  "Everything AstroWorld saved for you on this phone, including entries that have not synced yet",
];

export function DeleteAccountScreen() {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const { user, deleteAccount } = useAuth();
  const { resetOnboarding } = useOnboarding();
  const { isOnline } = useConnectivity();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Leaving midway would hide whether it worked.
  usePreventRemove(busy, () => {});

  const ready = typed.trim().toUpperCase() === CONFIRM_WORD && isOnline && !busy;

  const handleDelete = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await deleteAccount();
      if (result.error) setError(result.error);
      // The account is gone and this screen with it; failing here only leaves the setup flags behind.
      else await resetOnboarding().catch(() => console.warn("Could not reset onboarding"));
    } catch {
      setError("Something went wrong and we couldn’t confirm the deletion. Treat your account as still existing and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageFrame eyebrow="SETTINGS" title="Delete account">
      <AppText style={s.body}>
        {`This permanently deletes ${user?.email ? `the account for ${user.email}` : "your account"}. It cannot be undone, and we cannot bring anything back.`}
      </AppText>
      <View style={s.card}>
        <AppText style={s.heading} accessibilityRole="header">
          What is removed
        </AppText>
        {REMOVED.map((item) => (
          <View key={item} style={s.item}>
            <View style={s.bullet} />
            <AppText style={[s.body, s.itemText]}>{item}</AppText>
          </View>
        ))}
      </View>
      <AppText style={s.body}>Reports other members made about your account or posts are kept.</AppText>

      <AppText style={[s.body, s.prompt]}>{`To confirm, type ${CONFIRM_WORD} below.`}</AppText>
      <TextField
        value={typed}
        onChangeText={setTyped}
        placeholder={CONFIRM_WORD}
        accessibilityLabel={`Type ${CONFIRM_WORD} to confirm`}
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        editable={!busy}
        style={s.input}
      />
      {!isOnline && (
        <AppText style={s.notice} accessibilityRole="alert">
          You’re offline. Deleting your account needs a connection.
        </AppText>
      )}
      {error && (
        <AppText style={s.notice} accessibilityRole="alert">
          {error}
        </AppText>
      )}
      <Tap
        style={[s.button, !ready && s.buttonDisabled]}
        disabled={!ready}
        accessibilityLabel="Delete my account permanently"
        accessibilityState={{ disabled: !ready, busy }}
        onPress={handleDelete}
      >
        {busy ? (
          <ActivityIndicator color={colors.textMuted} />
        ) : (
          <AppText style={[s.buttonLabel, !ready && { color: colors.textMuted }]}>Delete my account permanently</AppText>
        )}
      </Tap>
    </PageFrame>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    body: { ...font(13, 400, { leading: 1.55 }), color: c.textMuted },
    heading: { ...font(14, 600) },
    card: {
      marginVertical: 16,
      padding: 16,
      gap: 10,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 20,
      backgroundColor: alpha(c.surface, 0.6),
    },
    item: { flexDirection: "row", gap: 10 },
    itemText: { flex: 1 },
    bullet: { width: 5, height: 5, marginTop: 8, borderRadius: 3, backgroundColor: c.secondary },
    prompt: { marginTop: 24, marginBottom: 8, color: c.textPrimary },
    input: { ...font(14), minHeight: 48 },
    notice: { ...font(13, 500, { leading: 1.5 }), marginTop: 12, color: c.secondary },
    button: {
      minHeight: 50,
      marginTop: 16,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.secondary,
      borderRadius: 999,
      backgroundColor: c.secondary,
    },
    buttonDisabled: { borderColor: c.line, backgroundColor: c.surface },
    buttonLabel: { ...font(13, 600), color: c.background },
  });
