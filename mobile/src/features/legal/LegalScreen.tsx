import { ExternalLink } from "lucide-react-native";
import { Linking, StyleSheet, View } from "react-native";

import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Icon, Tap } from "@/ui/primitives";
import type { LegalDocument } from "./documents";
import { PageFrame } from "./PageFrame";

/** Highlights [PLACEHOLDERS] so a blank cannot be mistaken for finished text. */
function Paragraph({ text }: { text: string }) {
  const s = useStyles(createStyles);
  return (
    <AppText style={s.body}>
      {text.split(/(\[[^\]]+\])/).map((part, index) =>
        part.startsWith("[") ? (
          <AppText key={index} style={s.placeholder}>
            {part}
          </AppText>
        ) : (
          part
        ),
      )}
    </AppText>
  );
}

export function LegalScreen({ document }: { document: LegalDocument }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <PageFrame eyebrow="ASTROWORLD" title={document.title}>
      {document.draft && (
        <View style={s.draft}>
          <AppText style={s.draftTitle}>Draft, not final</AppText>
          <AppText style={s.body}>
            This text still needs review by AstroWorld’s owners and a lawyer. Highlighted parts in brackets are not filled in yet.
          </AppText>
        </View>
      )}
      {document.sections.map(({ heading, body, link }, index) => (
        <View key={index} style={s.section}>
          {heading && (
            <AppText style={s.heading} accessibilityRole="header">
              {heading}
            </AppText>
          )}
          {body.map((text) => (
            <Paragraph key={text} text={text} />
          ))}
          {link && (
            <Tap
              style={s.link}
              accessibilityRole="link"
              onPress={() => Linking.openURL(link.url).catch(() => console.warn("Could not open a credits link"))}
            >
              <AppText style={s.linkLabel}>{link.label}</AppText>
              <Icon icon={ExternalLink} size={14} color={colors.primary} />
            </Tap>
          )}
        </View>
      ))}
    </PageFrame>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    draft: {
      marginBottom: 6,
      padding: 14,
      gap: 6,
      borderWidth: 1,
      borderColor: alpha(c.secondary, 0.45),
      borderRadius: 16,
      backgroundColor: alpha(c.secondary, 0.08),
    },
    draftTitle: { ...font(13, 600), color: c.secondary },
    section: { marginTop: 16, gap: 8 },
    heading: { ...font(15, 600) },
    body: { ...font(13, 400, { leading: 1.55 }), color: c.textMuted },
    placeholder: { ...font(13, 600, { leading: 1.55 }), color: c.secondary },
    link: { minHeight: 44, flexDirection: "row", alignItems: "center", gap: 6 },
    linkLabel: { ...font(13, 600), color: c.primary },
  });
