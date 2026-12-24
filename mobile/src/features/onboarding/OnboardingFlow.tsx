import * as Location from "expo-location";
import { Apple, Check, ChevronRight, LocateFixed, Mail, MapPin, Plus, ScrollText, Search, Telescope } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, TextInput, View } from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { getEquipmentCatalog } from "@/data";
import { TermsCheckbox } from "@/features/legal/TermsCheckbox";
import { useAuth } from "@/state/auth";
import { useOnboarding } from "@/state/onboarding";
import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";
import { TextField } from "@/ui/shared";
import { ONBOARDING_GLOWS, SkyBackground } from "@/ui/SkyBackground";
import { AuroraIllustration, type SlideVariant } from "./AuroraIllustration";

type SetupStep = "value" | "auth" | "location" | "equipment";

const VALUE_SLIDES: { eyebrow: string; title: string; copy: string; variant: SlideVariant }[] = [
  {
    eyebrow: "PERSONALIZED STARMAP",
    title: "Know your sky",
    copy: "See what’s overhead, what’s rising, and which objects are worth finding from your exact location.",
    variant: "sky",
  },
  {
    eyebrow: "AI SESSION PLANNER",
    title: "Plan with confidence",
    copy: "Turn tonight’s conditions into a clear observing plan, with better sites and targets ranked for visibility.",
    variant: "plan",
  },
  {
    eyebrow: "A THOUGHTFUL COMMUNITY",
    title: "Share with stargazers",
    copy: "Trade field notes, learn from nearby observers, and find trusted gear without the noise.",
    variant: "community",
  },
];

const EQUIPMENT = getEquipmentCatalog();

const SWIPE_THRESHOLD = 45;

function ValueScreens({ onFinish }: { onFinish: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [slide, setSlide] = useState(0);
  const touchStart = useRef<number | null>(null);
  const current = VALUE_SLIDES[slide];
  const isLast = slide === VALUE_SLIDES.length - 1;

  return (
    <View
      style={[s.value, { paddingTop: Math.max(24, insets.top), paddingBottom: Math.max(24, insets.bottom) }]}
      onTouchStart={(event) => {
        touchStart.current = event.nativeEvent.pageX;
      }}
      onTouchEnd={(event) => {
        if (touchStart.current === null) return;
        const distance = event.nativeEvent.pageX - touchStart.current;
        if (distance < -SWIPE_THRESHOLD && !isLast) setSlide(slide + 1);
        if (distance > SWIPE_THRESHOLD && slide > 0) setSlide(slide - 1);
        touchStart.current = null;
      }}
    >
      <View style={s.topbar}>
        <AppText style={s.wordmark}>ASTROWORLD</AppText>
        <Tap style={s.skip} onPress={onFinish}>
          <AppText style={s.skipLabel}>Skip</AppText>
        </Tap>
      </View>

      <Animated.View key={current.title} entering={FadeIn.duration(280)} style={s.slide}>
        <AuroraIllustration variant={current.variant} />
        <View style={s.valueCopy}>
          <AppText style={[s.sectionLabel, s.center]}>{current.eyebrow}</AppText>
          <AppText style={s.valueTitle}>{current.title}</AppText>
          <AppText style={s.valueDescription}>{current.copy}</AppText>
        </View>
      </Animated.View>

      <View style={s.bottom}>
        <View style={s.dots} accessibilityLabel="Onboarding progress">
          {VALUE_SLIDES.map((item, index) => (
            <Tap
              key={item.title}
              accessibilityLabel={`Go to ${item.title}`}
              hitSlop={12}
              style={[s.dot, slide === index && s.dotActive]}
              onPress={() => setSlide(index)}
            />
          ))}
        </View>
        <Tap style={s.next} onPress={() => (isLast ? onFinish() : setSlide(slide + 1))}>
          <AppText style={s.nextLabel}>{isLast ? "Get started" : "Next"}</AppText>
          <Icon icon={ChevronRight} size={17} color={colors.background} />
        </Tap>
      </View>
    </View>
  );
}

function StepFrame({ children, center = true }: { children: React.ReactNode; center?: boolean }) {
  const s = useStyles(createStyles);
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      contentContainerStyle={[
        s.step,
        center && s.stepCentered,
        { paddingTop: Math.max(48, insets.top), paddingBottom: Math.max(28, insets.bottom) },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}

/** Sign in with Apple needs the paid Apple Developer Program; flip on before TestFlight. */
const APPLE_SIGN_IN_ENABLED = false;
const MIN_PASSWORD_LENGTH = 8;

type EmailMode = "signIn" | "signUp";

function AuthScreen({ onContinue }: { onContinue: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const { session, googleAvailable, signInWithGoogle, signInWithPassword, signUpWithPassword } = useAuth();
  const [showEmail, setShowEmail] = useState(false);
  const [emailMode, setEmailMode] = useState<EmailMode>("signUp");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmationSentTo, setConfirmationSentTo] = useState<string | null>(null);

  // Any successful sign-in (Google, email, or a confirmed link opened later) advances onboarding.
  useEffect(() => {
    if (session) onContinue();
  }, [session, onContinue]);

  const run = async (action: () => Promise<{ error: string | null }>) => {
    setBusy(true);
    setError(null);
    const result = await action();
    setBusy(false);
    if (result.error) setError(result.error);
    return result;
  };

  const submitEmail = async () => {
    const trimmed = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(trimmed)) return setError("Enter a valid email address.");
    if (password.length < MIN_PASSWORD_LENGTH) return setError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    if (emailMode === "signIn") {
      await run(() => signInWithPassword(trimmed, password));
      return;
    }
    if (!agreed) return setError("To create an account, tick the box to accept the terms and privacy policy.");
    const result = await run(() => signUpWithPassword(trimmed, password, new Date().toISOString()));
    if (!result.error && "needsConfirmation" in result && result.needsConfirmation) setConfirmationSentTo(trimmed);
  };

  if (confirmationSentTo) {
    return (
      <StepFrame>
        <View style={s.authOrbit}>
          <View style={s.orbitRing} />
          <View style={s.orbitDot} />
          <Icon icon={Mail} size={32} color={colors.primary} />
        </View>
        <AppText style={s.sectionLabel}>CHECK YOUR EMAIL</AppText>
        <AppText style={s.stepTitle}>Confirm to continue.</AppText>
        <AppText style={s.stepCopy}>
          We sent a confirmation link to {confirmationSentTo}. Open it, then sign in here with the same password.
        </AppText>
        <View style={s.authActions}>
          <Tap
            style={[s.wideButton, s.primaryFill]}
            onPress={() => {
              setConfirmationSentTo(null);
              setEmailMode("signIn");
              setShowEmail(true);
            }}
          >
            <AppText style={[s.wideLabel, { color: colors.background }]}>{"I've confirmed — sign in"}</AppText>
          </Tap>
        </View>
      </StepFrame>
    );
  }

  return (
    <StepFrame>
      <View style={s.authOrbit}>
        <View style={s.orbitRing} />
        <View style={s.orbitDot} />
        <Icon icon={Telescope} size={34} color={colors.primary} />
      </View>
      <AppText style={s.sectionLabel}>WELCOME TO ASTROWORLD</AppText>
      <AppText style={s.stepTitle}>Your nights, remembered.</AppText>
      <AppText style={s.stepCopy}>
        Create an account to keep your plans, sites, and observing history in sync.
      </AppText>
      <View style={s.authActions}>
        {APPLE_SIGN_IN_ENABLED && (
          <Tap style={[s.wideButton, s.primaryFill]} disabled={busy}>
            <Icon icon={Apple} size={18} color={colors.background} fill={colors.background} />
            <AppText style={[s.wideLabel, { color: colors.background }]}>Sign up with Apple</AppText>
          </Tap>
        )}
        {googleAvailable && (
          <Tap
            style={[s.wideButton, s.socialAuth, busy && s.busy]}
            disabled={busy}
            accessibilityLabel="Continue with Google"
            onPress={() => run(signInWithGoogle)}
          >
            <View style={s.googleMark}>
              <AppText style={s.googleMarkLabel}>G</AppText>
            </View>
            <AppText style={s.wideLabel}>Continue with Google</AppText>
          </Tap>
        )}
        {!showEmail ? (
          <Tap style={[s.wideButton, s.emailAuth]} disabled={busy} onPress={() => setShowEmail(true)}>
            <Icon icon={Mail} size={17} color={colors.secondary} />
            <AppText style={[s.wideLabel, { color: colors.secondary }]}>Continue with email</AppText>
          </Tap>
        ) : (
          <View style={s.emailForm}>
            <TextField
              placeholder="Email"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              editable={!busy}
            />
            <TextField
              placeholder={emailMode === "signUp" ? `Password (${MIN_PASSWORD_LENGTH}+ characters)` : "Password"}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete={emailMode === "signUp" ? "new-password" : "current-password"}
              textContentType={emailMode === "signUp" ? "newPassword" : "password"}
              editable={!busy}
              onSubmitEditing={submitEmail}
            />
            {emailMode === "signUp" && <TermsCheckbox checked={agreed} onChange={setAgreed} disabled={busy} />}
            <Tap style={[s.wideButton, s.primaryFill, busy && s.busy]} disabled={busy} onPress={submitEmail}>
              {busy ? (
                <ActivityIndicator color={colors.background} />
              ) : (
                <AppText style={[s.wideLabel, { color: colors.background }]}>
                  {emailMode === "signUp" ? "Create account" : "Sign in"}
                </AppText>
              )}
            </Tap>
            <Tap
              style={s.modeSwitch}
              disabled={busy}
              onPress={() => {
                setError(null);
                setEmailMode(emailMode === "signUp" ? "signIn" : "signUp");
              }}
            >
              <AppText style={s.modeSwitchLabel}>
                {emailMode === "signUp" ? "Already have an account? Sign in" : "New to AstroWorld? Create an account"}
              </AppText>
            </Tap>
          </View>
        )}
        {error && (
          <AppText style={s.authError} accessibilityRole="alert">
            {error}
          </AppText>
        )}
      </View>
    </StepFrame>
  );
}

/** For anyone signed in without a recorded acceptance: Google sign-ins, and accounts older than the terms. */
function TermsStep() {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const { signOut } = useAuth();
  const { acceptTerms, resetOnboarding } = useOnboarding();
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<{ error: string | null }>) => {
    setBusy(true);
    setError(null);
    const result = await action().catch(() => ({ error: "Something went wrong. Try again." }));
    setBusy(false);
    if (result.error) setError(result.error);
    return result;
  };

  return (
    <StepFrame>
      <View style={s.authOrbit}>
        <View style={s.orbitRing} />
        <View style={s.orbitDot} />
        <Icon icon={ScrollText} size={32} color={colors.primary} />
      </View>
      <AppText style={s.sectionLabel}>BEFORE YOU START</AppText>
      <AppText style={s.stepTitle}>Terms and privacy</AppText>
      <AppText style={s.stepCopy}>Please read and accept these to use AstroWorld with your account.</AppText>
      <View style={s.authActions}>
        <TermsCheckbox checked={agreed} onChange={setAgreed} disabled={busy} />
        <Tap
          style={[s.wideButton, s.primaryFill, (busy || !agreed) && s.busy]}
          disabled={busy || !agreed}
          accessibilityState={{ disabled: busy || !agreed }}
          onPress={() => run(acceptTerms)}
        >
          <AppText style={[s.wideLabel, { color: colors.background }]}>Accept and continue</AppText>
        </Tap>
        <Tap
          style={s.modeSwitch}
          disabled={busy}
          onPress={async () => {
            const { error: signOutError } = await run(signOut);
            if (!signOutError) await resetOnboarding().catch(() => console.warn("Could not reset onboarding"));
          }}
        >
          <AppText style={s.modeSwitchLabel}>Not now, sign out</AppText>
        </Tap>
        {error && (
          <AppText style={s.authError} accessibilityRole="alert">
            {error}
          </AppText>
        )}
      </View>
    </StepFrame>
  );
}

function LocationScreen({ onContinue }: { onContinue: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();

  const allowLocation = () => {
    // The answer only matters to later sky calculations; onboarding continues either way.
    Location.requestForegroundPermissionsAsync().catch((error) =>
      console.warn("Location permission request failed", error),
    );
    onContinue();
  };

  return (
    <StepFrame>
      <View style={[s.authOrbit, s.permissionArt]}>
        <View style={[s.permissionRing, { top: 17, left: 17, right: 17, bottom: 17 }]} />
        <View style={[s.permissionRing, s.permissionRingInner]} />
        <Icon icon={MapPin} size={34} color={colors.primary} />
      </View>
      <AppText style={s.sectionLabel}>YOUR LOCAL SKY</AppText>
      <AppText style={s.stepTitle}>Find what’s above you</AppText>
      <AppText style={s.stepCopy}>
        Location lets us calculate accurate rise times, visibility, weather, and nearby dark-sky recommendations.
      </AppText>
      <View style={s.benefits}>
        <View style={s.benefit}>
          <Icon icon={LocateFixed} size={15} color={colors.primary} />
          <AppText style={s.benefitLabel}>Precise sky position</AppText>
        </View>
        <View style={s.benefit}>
          <Icon icon={Telescope} size={15} color={colors.primary} />
          <AppText style={s.benefitLabel}>Better observing suggestions</AppText>
        </View>
      </View>
      <Tap style={[s.wideButton, s.primaryFill, { marginTop: 26 }]} onPress={allowLocation}>
        <Icon icon={MapPin} size={17} color={colors.background} />
        <AppText style={[s.wideLabel, { color: colors.background }]}>Allow location</AppText>
      </Tap>
      <Tap style={[s.wideButton, s.later]} onPress={onContinue}>
        <AppText style={[s.wideLabel, { color: colors.textMuted }]}>Not now</AppText>
      </Tap>
      <AppText style={s.permissionNote}>Your precise location is never shown publicly.</AppText>
    </StepFrame>
  );
}

function EquipmentScreen({ onComplete }: { onComplete: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(() => new Set<string>());
  const filtered = EQUIPMENT.filter((item) =>
    `${item.brand} ${item.model} ${item.aperture}`.toLowerCase().includes(query.toLowerCase()),
  );

  const toggle = (id: string) =>
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <View style={s.fill}>
      <ScrollView
        contentContainerStyle={[s.equipmentStep, { paddingTop: Math.max(34, insets.top) }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={s.equipmentHeading}>
          <View style={s.equipmentHeadingIcon}>
            <Icon icon={Telescope} size={22} color={colors.primary} />
          </View>
          <View>
            <AppText style={s.sectionLabel}>YOUR SETUP</AppText>
            <AppText style={[s.stepTitle, s.equipmentTitle]}>Add your telescope</AppText>
          </View>
        </View>
        <AppText style={[s.stepCopy, s.equipmentCopy]}>
          We’ll tailor object suggestions to what your equipment can reveal.
        </AppText>
        <View style={s.search}>
          <Icon icon={Search} size={16} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search brand or model"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Search equipment database"
            style={s.searchInput}
            returnKeyType="search"
          />
        </View>
        <View style={s.gearList}>
          {filtered.map((item) => {
            const isSelected = selected.has(item.id);
            return (
              <Tap
                key={item.id}
                accessibilityState={{ selected: isSelected }}
                onPress={() => toggle(item.id)}
              >
                <Gradient
                  colors={isSelected ? [alpha(colors.primary, 0.08), colors.surface] : colors.surfaceGradient}
                  angle={isSelected ? 135 : 145}
                  style={[s.gear, isSelected && s.gearSelected]}
                >
                  <View style={s.gearIcon}>
                    <Icon icon={Telescope} size={17} color={colors.primary} />
                  </View>
                  <View style={s.gearText}>
                    <AppText style={s.gearSmall} numberOfLines={1}>{item.brand.toUpperCase()}</AppText>
                    <AppText style={s.gearModel} numberOfLines={1}>{item.model}</AppText>
                    <AppText style={s.gearSmall} numberOfLines={1}>{item.aperture} aperture</AppText>
                  </View>
                  <View style={[s.gearCheck, isSelected && s.gearCheckSelected]}>
                    {isSelected && <Icon icon={Check} size={14} color={colors.background} />}
                  </View>
                </Gradient>
              </Tap>
            );
          })}
        </View>
        <Tap style={s.addAnother} onPress={() => setQuery("")}>
          <Icon icon={Plus} size={15} color={colors.primary} strokeWidth={1.5} />
          <AppText style={s.addAnotherLabel}>Add another</AppText>
        </Tap>
      </ScrollView>
      <View style={[s.footer, { paddingBottom: Math.max(18, insets.bottom) }]}>
        <AppText style={s.footerNote}>
          {selected.size
            ? `${selected.size} item${selected.size > 1 ? "s" : ""} selected`
            : "Select at least one telescope"}
        </AppText>
        <Tap
          style={[s.footerButton, !selected.size && s.footerButtonDisabled]}
          disabled={!selected.size}
          accessibilityState={{ disabled: !selected.size }}
          onPress={onComplete}
        >
          <AppText style={[s.wideLabel, s.bold, { color: selected.size ? colors.background : colors.textMuted }]}>
            Continue
          </AppText>
          <Icon icon={ChevronRight} size={17} color={selected.size ? colors.background : colors.textMuted} />
        </Tap>
      </View>
    </View>
  );
}

export function OnboardingFlow({ onComplete }: { onComplete: () => void }) {
  const [step, setStep] = useState<SetupStep>("value");
  const { session } = useAuth();
  const { terms } = useOnboarding();

  // Stands in front of every step, so no route through setup avoids it.
  if (session && terms !== "accepted") {
    return (
      <View style={{ flex: 1 }}>
        <SkyBackground glows={ONBOARDING_GLOWS} />
        {terms === "needed" && <TermsStep />}
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <SkyBackground glows={ONBOARDING_GLOWS} />
      {step === "value" && <ValueScreens onFinish={() => setStep("auth")} />}
      {step === "auth" && <AuthScreen onContinue={() => setStep("location")} />}
      {step === "location" && <LocationScreen onContinue={() => setStep("equipment")} />}
      {step === "equipment" && <EquipmentScreen onComplete={onComplete} />}
    </View>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    fill: { flex: 1 },
    center: { textAlign: "center" },
    bold: { fontFamily: "Inter_700Bold" },
    sectionLabel: { ...font(10, 600, { tracking: 0.17, leading: 1.2 }), color: c.textMuted, textAlign: "center" },
    value: { flex: 1, paddingHorizontal: 22 },
    topbar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    wordmark: { ...font(15, 700, { tracking: 0.12 }) },
    skip: { minHeight: 44, justifyContent: "center", paddingHorizontal: 10 },
    skipLabel: { ...font(10, 600), color: c.textMuted },
    slide: { flex: 1, justifyContent: "center", alignItems: "center" },
    valueCopy: { marginTop: 19, alignItems: "center" },
    valueTitle: { ...font(34, 650, { tracking: -0.05, leading: 1.08 }), marginTop: 9, textAlign: "center" },
    valueDescription: {
      ...font(13, 400, { leading: 1.65 }),
      maxWidth: 310,
      marginTop: 14,
      color: c.textMuted,
      textAlign: "center",
    },
    bottom: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginTop: 18 },
    dots: { flexDirection: "row", alignItems: "center", gap: 6 },
    dot: { width: 6, height: 6, borderRadius: 999, backgroundColor: alpha(c.textMuted, 0.35) },
    dotActive: { width: 22, backgroundColor: c.primary },
    next: {
      minWidth: 108,
      minHeight: 46,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      paddingHorizontal: 17,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    nextLabel: { ...font(11, 700), color: c.background },
    step: { flexGrow: 1, alignItems: "center", paddingHorizontal: 25 },
    stepCentered: { justifyContent: "center" },
    authOrbit: {
      width: 116,
      height: 116,
      marginBottom: 30,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: alpha(c.primary, 0.28),
      borderRadius: 999,
      backgroundColor: alpha(c.surface, 0.65),
      shadowColor: c.primary,
      shadowOpacity: 0.12,
      shadowRadius: 25,
    },
    orbitRing: {
      position: "absolute",
      top: -11,
      left: -11,
      right: -11,
      bottom: -11,
      borderWidth: 1,
      borderColor: alpha(c.secondary, 0.26),
      borderRadius: 999,
      transform: [{ rotate: "-25deg" }, { scaleY: 0.42 }],
    },
    orbitDot: {
      position: "absolute",
      top: 12,
      right: 10,
      width: 7,
      height: 7,
      borderRadius: 4,
      backgroundColor: c.secondary,
      shadowColor: c.secondary,
      shadowOpacity: 1,
      shadowRadius: 5,
    },
    stepTitle: {
      ...font(30, 650, { tracking: -0.045, leading: 1.12 }),
      maxWidth: 330,
      marginTop: 10,
      textAlign: "center",
    },
    stepCopy: { ...font(12, 400, { leading: 1.65 }), maxWidth: 310, marginTop: 13, color: c.textMuted, textAlign: "center" },
    authActions: { width: "100%", marginTop: 29, gap: 9 },
    wideButton: {
      width: "100%",
      minHeight: 49,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 9,
      borderWidth: 1,
      borderRadius: 999,
    },
    wideLabel: { ...font(11, 650) },
    primaryFill: { borderColor: c.primary, backgroundColor: c.primary },
    socialAuth: { borderColor: c.line, backgroundColor: c.surface },
    emailAuth: { borderColor: c.secondary },
    googleMark: {
      width: 20,
      height: 20,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 10,
      backgroundColor: c.textPrimary,
    },
    googleMarkLabel: { ...font(11, 700), color: c.tertiary },
    busy: { opacity: 0.6 },
    emailForm: { width: "100%", gap: 9 },
    modeSwitch: { minHeight: 44, alignItems: "center", justifyContent: "center" },
    modeSwitchLabel: { ...font(10, 600), color: c.secondary },
    authError: { ...font(10, 500, { leading: 1.5 }), color: c.secondary, textAlign: "center" },
    permissionArt: { width: 130, height: 130 },
    permissionRing: { position: "absolute", borderWidth: 1, borderColor: alpha(c.primary, 0.24), borderRadius: 999 },
    permissionRingInner: { top: 36, left: 36, right: 36, bottom: 36, backgroundColor: alpha(c.primary, 0.08) },
    benefits: { width: "100%", marginTop: 25, flexDirection: "row", gap: 8 },
    benefit: {
      flex: 1,
      minHeight: 68,
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
      padding: 8,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 17,
      backgroundColor: alpha(c.surface, 0.7),
    },
    benefitLabel: { ...font(8), color: c.textMuted, textAlign: "center" },
    later: { marginTop: 8, borderColor: c.line },
    permissionNote: { ...font(8), marginTop: 15, color: c.textMuted },
    equipmentStep: { paddingHorizontal: 20, paddingBottom: 130 },
    equipmentHeading: { flexDirection: "row", alignItems: "center", gap: 12 },
    equipmentHeadingIcon: {
      width: 47,
      height: 47,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: alpha(c.primary, 0.32),
      borderRadius: 15,
      backgroundColor: alpha(c.primary, 0.07),
    },
    equipmentTitle: { marginTop: 4, fontSize: 25, lineHeight: 28, textAlign: "left" },
    equipmentCopy: { marginLeft: 59, textAlign: "left" },
    search: {
      minHeight: 45,
      marginTop: 22,
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 14,
      backgroundColor: alpha(c.surface, 0.75),
    },
    searchInput: { ...font(11), flex: 1, minHeight: 44, color: c.textPrimary },
    gearList: { marginTop: 12, gap: 8 },
    gear: {
      minHeight: 69,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      paddingVertical: 9,
      paddingHorizontal: 11,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 17,
    },
    gearSelected: { borderColor: alpha(c.primary, 0.55) },
    gearIcon: {
      width: 39,
      height: 39,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 13,
      backgroundColor: alpha(c.primary, 0.08),
    },
    gearText: { flex: 1, gap: 3 },
    gearSmall: { ...font(7), color: c.textMuted },
    gearModel: { ...font(10, 600) },
    gearCheck: {
      width: 25,
      height: 25,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 13,
    },
    gearCheckSelected: { borderColor: c.primary, backgroundColor: c.primary },
    addAnother: { minHeight: 44, marginTop: 8, flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 4 },
    addAnotherLabel: { ...font(9, 600), color: c.primary },
    footer: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      paddingTop: 11,
      paddingHorizontal: 20,
      borderTopWidth: 1,
      borderTopColor: c.line,
      backgroundColor: alpha(c.surface, 0.96),
      shadowColor: c.black,
      shadowOpacity: 0.28,
      shadowRadius: 15,
      shadowOffset: { width: 0, height: -12 },
    },
    footerNote: { ...font(8), marginBottom: 7, color: c.textMuted, textAlign: "center" },
    footerButton: {
      width: "100%",
      minHeight: 47,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      borderWidth: 1,
      borderColor: c.primary,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    footerButtonDisabled: { borderColor: c.line, backgroundColor: c.surface },
  });
