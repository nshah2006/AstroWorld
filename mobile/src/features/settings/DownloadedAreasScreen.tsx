import { Check, Download, HardDrive, MapPin, Trash2 } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

import { ShellScreen } from "@/shell/ShellScreen";
import { alpha, font, mix, type Palette, useStyles, useTheme } from "@/theme";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";

const INITIAL_AREAS = [
  { id: 1, name: "Dallas–Fort Worth", detail: "75 mi radius · Stars to mag 12", size: 128 },
  { id: 2, name: "Caddo Grasslands", detail: "30 mi radius · Deep-sky catalog", size: 56 },
];
const CURRENT_AREA = { id: 3, name: "Current area", detail: "25 mi radius · Full Starmap", size: 42 };
const RESERVED_MB = 1000;
const MOCK_DOWNLOAD_MS = 900;

export function DownloadedAreasScreen() {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const [areas, setAreas] = useState(INITIAL_AREAS);
  const [downloading, setDownloading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const storage = areas.reduce((total, area) => total + area.size, 0);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const downloadCurrentArea = () => {
    setDownloading(true);
    timer.current = setTimeout(() => {
      setAreas((current) => (current.some((area) => area.id === CURRENT_AREA.id) ? current : [...current, CURRENT_AREA]));
      setDownloading(false);
    }, MOCK_DOWNLOAD_MS);
  };

  return (
    <ShellScreen title="Downloaded Areas" contentStyle={{ paddingTop: 16 }}>
      <View style={s.storageCard}>
        <Gradient
          colors={[alpha(colors.primary, 0.08), alpha(colors.secondary, 0.06)]}
          angle={135}
          style={StyleSheet.absoluteFill}
        />
        <View style={s.storageIcon}>
          <Icon icon={HardDrive} size={20} color={colors.primary} />
        </View>
        <View style={s.storageText}>
          <AppText style={s.sectionLabel}>OFFLINE STARMAP STORAGE</AppText>
          <AppText style={s.storageValue}>{storage} MB</AppText>
          <AppText style={s.small}>of 1 GB reserved for AstroWorld</AppText>
        </View>
      </View>

      <View
        style={s.storageBar}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: RESERVED_MB, now: storage, text: `${storage} MB of 1 GB` }}
      >
        <View style={[s.storageFill, { width: `${Math.min(100, (storage / RESERVED_MB) * 100)}%` }]} />
      </View>

      <View style={s.heading}>
        <View style={s.headingText}>
          <AppText style={s.sectionLabel}>DOWNLOADED AREAS</AppText>
          <AppText style={s.small}>{areas.length} available offline</AppText>
        </View>
        <Tap style={s.downloadButton} disabled={downloading} onPress={downloadCurrentArea}>
          {!downloading && <Icon icon={Download} size={14} color={colors.background} />}
          <AppText style={s.downloadLabel}>{downloading ? "Downloading…" : "Download area"}</AppText>
        </Tap>
      </View>

      <View style={s.list}>
        {areas.map((area) => (
          <Gradient key={area.id} colors={colors.surfaceGradient} angle={145} style={s.area}>
            <View style={s.thumb}>
              <View style={s.thumbDiagonal} />
              <Icon icon={MapPin} size={16} color={colors.primary} />
            </View>
            <View style={s.areaText}>
              <AppText style={s.areaName}>{area.name}</AppText>
              <AppText style={s.areaDetail} numberOfLines={1}>
                {area.detail}
              </AppText>
              <View style={s.areaStatus}>
                <Icon icon={Check} size={11} color={colors.primary} />
                <AppText style={s.areaStatusText}>Available offline · {area.size} MB</AppText>
              </View>
            </View>
            <Tap
              style={s.deleteButton}
              accessibilityLabel={`Delete ${area.name}`}
              onPress={() => setAreas((current) => current.filter((item) => item.id !== area.id))}
            >
              <Icon icon={Trash2} size={16} color={colors.textMuted} />
            </Tap>
          </Gradient>
        ))}
      </View>

      {!areas.length && (
        <View style={s.empty}>
          <Icon icon={Download} size={23} color={colors.primary} />
          <AppText style={s.emptyTitle}>No downloaded areas</AppText>
          <AppText style={s.emptyCopy}>Download your local sky to use Starmap without a connection.</AppText>
        </View>
      )}
      <AppText style={s.help}>
        Downloaded areas include stars, constellation lines, planets, and deep-sky objects. Weather forecasts require a
        connection.
      </AppText>
    </ShellScreen>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    sectionLabel: { ...font(10, 600, { tracking: 0.17, leading: 1.2 }), color: c.textMuted },
    small: { ...font(8), color: c.textMuted },
    storageCard: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      padding: 17,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 20,
      backgroundColor: c.surface,
    },
    storageIcon: {
      width: 45,
      height: 45,
      alignItems: "center",
      justifyContent: "center",
      borderRadius: 14,
      backgroundColor: alpha(c.primary, 0.09),
    },
    storageText: { gap: 4 },
    storageValue: { ...font(24, 650, { leading: 1 }), color: c.primary },
    storageBar: { height: 6, marginTop: 10, overflow: "hidden", borderRadius: 999, backgroundColor: alpha(c.textMuted, 0.13) },
    storageFill: { height: "100%", borderRadius: 999, backgroundColor: c.primary },
    heading: { marginTop: 24, marginBottom: 10, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between", gap: 10 },
    headingText: { gap: 4 },
    downloadButton: {
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 11,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    downloadLabel: { ...font(8, 650), color: c.background },
    list: { gap: 9 },
    area: {
      minHeight: 82,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 10,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 17,
    },
    thumb: {
      width: 50,
      height: 50,
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
      borderRadius: 13,
      backgroundColor: mix(c.tertiary, c.surface, 0.12),
    },
    thumbDiagonal: {
      position: "absolute",
      width: 90,
      height: 2,
      backgroundColor: alpha(c.textMuted, 0.16),
      transform: [{ rotate: "-55deg" }],
    },
    areaText: { flex: 1, minWidth: 0, gap: 4 },
    areaName: { ...font(10, 700) },
    areaDetail: { ...font(7), color: c.textMuted },
    areaStatus: { flexDirection: "row", alignItems: "center", gap: 4 },
    areaStatusText: { ...font(7), color: c.primary },
    deleteButton: { width: 44, height: 44, alignItems: "center", justifyContent: "center", borderRadius: 22 },
    empty: {
      minHeight: 190,
      alignItems: "center",
      justifyContent: "center",
      padding: 24,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 20,
      backgroundColor: alpha(c.surface, 0.62),
    },
    emptyTitle: { ...font(11, 650), marginTop: 10 },
    emptyCopy: { ...font(8, 400, { leading: 1.55 }), maxWidth: 245, marginTop: 6, color: c.textMuted, textAlign: "center" },
    help: { ...font(8, 400, { leading: 1.55 }), marginTop: 13, color: c.textMuted, textAlign: "center" },
  });
