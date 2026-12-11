import Slider from "@react-native-community/slider";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Filter,
  ImagePlus,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  Star,
  Telescope,
  X,
} from "lucide-react-native";
import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ShellScreen } from "@/shell/ShellScreen";
import { useHideTabBar } from "@/shell/tabBarVisibility";
import { useConnectivity } from "@/state/connectivity";
import { getListingCategories, getListings, type Listing } from "@/data";
import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { ListStateBoundary } from "@/ui/ListStateBoundary";
import { Photo } from "@/ui/Photo";
import { AppText, Gradient, Icon, Tap } from "@/ui/primitives";
import {
  InitialsAvatar,
  QueuedSyncLabel,
  SectionLabel,
  SelectField,
  Sheet,
  SubHeader,
  SuccessOrbit,
  TextField,
} from "@/ui/shared";

const LISTINGS = getListings();
const CATEGORIES = getListingCategories();

type MarketView = "browse" | "detail" | "seller" | "sell";

function formatPrice(value: number) {
  return `$${value.toLocaleString("en-US")}`;
}

function ListingCard({ listing, onOpen }: { listing: Listing; onOpen: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <Tap style={s.cardTap} accessibilityLabel={`${listing.title}, ${formatPrice(listing.price)}`} onPress={onOpen}>
      <Gradient colors={colors.surfaceGradient} angle={145} style={s.card}>
        <View style={s.cardPhoto}>
          <Photo uri={listing.image} label={listing.title} style={StyleSheet.absoluteFill} />
          <AppText style={s.condition}>{listing.condition}</AppText>
        </View>
        <View style={s.cardBody}>
          <AppText style={s.cardPrice}>{formatPrice(listing.price)}</AppText>
          <AppText style={s.cardTitle} numberOfLines={2}>
            {listing.title}
          </AppText>
          <View style={s.cardDistance}>
            <Icon icon={MapPin} size={10} color={colors.textMuted} />
            <AppText style={s.tiny}>{listing.distance} away</AppText>
          </View>
        </View>
      </Gradient>
    </Tap>
  );
}

function ChipRow({ options, value, onChange, wrap = false }: { options: string[]; value?: string; onChange?: (value: string) => void; wrap?: boolean }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View style={[s.chipRow, wrap && s.chipRowWrap]}>
      {options.map((option) => {
        const active = option === value;
        return (
          <Tap
            key={option}
            style={[s.filterChip, active && s.chipActive]}
            accessibilityState={{ selected: active }}
            onPress={() => onChange?.(option)}
          >
            <AppText style={[s.chipLabel, active && { color: colors.background }]}>{option}</AppText>
          </Tap>
        );
      })}
    </View>
  );
}

function FilterSheet({ visible, onClose, onApply }: { visible: boolean; onClose: () => void; onApply: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const [price, setPrice] = useState(1200);
  const [condition, setCondition] = useState("Any");
  const [distance, setDistance] = useState("50 mi");
  const [sort, setSort] = useState("Recommended");

  return (
    <Sheet visible={visible} onClose={onClose}>
      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={s.sheetHeading}>
          <View>
            <SectionLabel>MARKET FILTERS</SectionLabel>
            <AppText style={s.sheetTitle}>Refine results</AppText>
          </View>
          <Tap style={s.sheetClose} accessibilityLabel="Close filters" onPress={onClose}>
            <Icon icon={X} size={18} color={colors.textMuted} />
          </Tap>
        </View>

        <View style={s.filterGroup}>
          <AppText style={s.filterLabel}>Category</AppText>
          <ChipRow options={CATEGORIES} wrap />
        </View>

        <View style={s.filterGroup}>
          <View style={s.labelRow}>
            <AppText style={s.filterLabel}>Maximum price</AppText>
            <AppText style={s.priceValue}>{formatPrice(price)}</AppText>
          </View>
          <Slider
            minimumValue={50}
            maximumValue={2500}
            step={50}
            value={price}
            onValueChange={setPrice}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor={alpha(colors.textMuted, 0.3)}
            thumbTintColor={colors.primary}
            accessibilityLabel="Maximum price"
          />
          <View style={s.labelRow}>
            <AppText style={s.tiny}>$50</AppText>
            <AppText style={s.tiny}>$2,500+</AppText>
          </View>
        </View>

        <View style={s.filterGroup}>
          <AppText style={s.filterLabel}>Condition</AppText>
          <ChipRow options={["Any", "Like new", "Excellent", "Good"]} value={condition} onChange={setCondition} />
        </View>

        <View style={s.twoColumn}>
          <SelectField label="Distance" value={distance} options={["10 mi", "25 mi", "50 mi", "100 mi"]} onChange={setDistance} />
          <SelectField label="Sort" value={sort} options={["Recommended", "Nearest", "Price: low", "Newest"]} onChange={setSort} />
        </View>

        <Tap
          style={s.wideButton}
          onPress={() => {
            onApply();
            onClose();
          }}
        >
          <AppText style={s.wideButtonLabel}>Show 24 listings</AppText>
        </Tap>
      </ScrollView>
    </Sheet>
  );
}

function ListingDetail({ listing, onBack, onSeller }: { listing: Listing; onBack: () => void; onSeller: () => void }) {
  const s = useStyles(createStyles);
  const { colors, resolvedTheme } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [saved, setSaved] = useState(false);
  const [image, setImage] = useState(0);
  const carousel = [listing.image, LISTINGS[4].image, LISTINGS[1].image];
  const red = resolvedTheme === "red";
  useHideTabBar();

  const specs: [string, string][] = [
    ["Optical design", "Newtonian reflector"],
    ["Aperture", "203mm · 8″"],
    ["Focal length", "1200mm · f/5.9"],
    ["Included", "Finder + 2 eyepieces"],
  ];

  return (
    <View style={[s.fill, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 86 + insets.bottom }} showsVerticalScrollIndicator={false}>
        <View style={s.detailImage}>
          <Photo uri={carousel[image]} label={`${listing.title} view ${image + 1}`} style={StyleSheet.absoluteFill} />
          <Tap
            style={[s.overlayButton, { top: Math.max(24, insets.top) }, red && s.overlayButtonRed]}
            accessibilityLabel="Back to listings"
            onPress={onBack}
          >
            <Icon icon={ChevronLeft} size={19} color={red ? colors.textPrimary : colors.white} />
          </Tap>
          <View style={s.carouselDots}>
            {carousel.map((uri, index) => (
              <Tap
                key={uri}
                hitSlop={10}
                accessibilityLabel={`View image ${index + 1}`}
                style={[
                  s.carouselDot,
                  { backgroundColor: red ? colors.textMuted : "rgba(255, 255, 255, 0.45)" },
                  image === index && [s.carouselDotActive, { backgroundColor: red ? colors.primary : colors.white }],
                ]}
                onPress={() => setImage(index)}
              />
            ))}
          </View>
        </View>

        <View style={s.detailContent}>
          <View style={s.priceRow}>
            <AppText style={s.detailPrice}>{formatPrice(listing.price)}</AppText>
            <AppText style={s.detailCondition}>{listing.condition}</AppText>
          </View>
          <AppText style={s.detailTitle}>{listing.title}</AppText>
          <View style={s.detailLocation}>
            <Icon icon={MapPin} size={12} color={colors.textMuted} />
            <AppText style={s.detailLocationText}>{listing.distance} away · Local pickup in Plano, TX</AppText>
          </View>

          <View style={s.section}>
            <SectionLabel>SPECIFICATIONS</SectionLabel>
            <View style={s.specs}>
              {specs.map(([label, value], index) => (
                <View key={label} style={[s.specRow, index < specs.length - 1 && s.divider]}>
                  <AppText style={s.specLabel}>{label}</AppText>
                  <AppText style={s.specValue}>{value}</AppText>
                </View>
              ))}
            </View>
          </View>

          <View style={s.section}>
            <SectionLabel>ABOUT THIS ITEM</SectionLabel>
            <AppText style={s.description}>
              Carefully stored and collimated before every session. The mirrors are clean, movement is smooth, and the base
              has only light cosmetic wear. A dependable visual setup for planets and brighter deep-sky objects.
            </AppText>
          </View>

          <Tap onPress={onSeller} accessibilityLabel={`Seller ${listing.seller}`}>
            <Gradient colors={colors.surfaceGradient} angle={145} style={s.sellerCard}>
              <InitialsAvatar initials={listing.initials} />
              <View style={s.flex}>
                <AppText style={s.sellerName}>{listing.seller}</AppText>
                <View style={s.sellerMeta}>
                  <Icon icon={Star} size={10} color={colors.secondary} fill={colors.secondary} />
                  <AppText style={s.tiny}>4.9 transaction rating · 38 sessions</AppText>
                </View>
              </View>
              <Icon icon={ChevronRight} size={18} color={colors.textMuted} />
            </Gradient>
          </Tap>
        </View>
      </ScrollView>

      <View style={[s.detailBar, { paddingBottom: Math.max(15, insets.bottom) }]}>
        <Tap style={s.messageSeller} onPress={() => router.navigate({ pathname: "/messages", params: { thread: String(listing.id) } })}>
          <Icon icon={MessageCircle} size={16} color={colors.background} />
          <AppText style={s.messageSellerLabel}>Message seller</AppText>
        </Tap>
        <Tap
          style={[s.saveListing, saved && { backgroundColor: colors.secondary }]}
          accessibilityLabel={saved ? "Unsave listing" : "Save listing"}
          onPress={() => setSaved((current) => !current)}
        >
          <Icon
            icon={Bookmark}
            size={18}
            color={saved ? colors.background : colors.secondary}
            fill={saved ? colors.background : "none"}
          />
        </Tap>
      </View>
    </View>
  );
}

function SellerProfile({ listing, onBack, onOpenListing }: { listing: Listing; onBack: () => void; onOpenListing: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const history: [string, string][] = [
    ["Orion winter survey", "8 objects · Jan 18"],
    ["Jupiter transit watch", "3 objects · Jan 7"],
    ["Cedar Hill dark-sky night", "12 objects · Dec 22"],
  ];

  return (
    <ShellScreen title="Marketplace" contentStyle={{ paddingTop: 10, paddingBottom: 122 }}>
      <SubHeader eyebrow="MARKET SELLER" title="Profile" onBack={onBack} />
      <Gradient colors={colors.surfaceGradient} angle={145} style={s.sellerHero}>
        <InitialsAvatar initials={listing.initials} size={68} fontSize={16} />
        <AppText style={s.sellerHeroName}>{listing.seller}</AppText>
        <AppText style={s.tinyCenter}>Plano, Texas · Member since 2022</AppText>
        <View style={s.sellerStats}>
          {[
            ["4.9", "Rating"],
            ["27", "Completed sales"],
            ["3", "Active listings"],
          ].map(([value, label]) => (
            <View key={label} style={s.sellerStat}>
              <AppText style={s.sellerStatValue}>{value}</AppText>
              <AppText style={s.tiny}>{label}</AppText>
            </View>
          ))}
        </View>
      </Gradient>

      <View style={s.sellerSection}>
        <View style={s.sellerSectionHeading}>
          <SectionLabel>ACTIVE LISTINGS</SectionLabel>
          <AppText style={s.small}>3 items</AppText>
        </View>
        <Tap onPress={onOpenListing} accessibilityLabel={listing.title}>
          <Gradient colors={colors.surfaceGradient} angle={145} style={s.activeListing}>
            <Photo uri={listing.image} label="" style={s.activeListingImage} />
            <View style={s.flex}>
              <AppText style={s.activeListingTitle}>{listing.title}</AppText>
              <AppText style={s.activeListingPrice}>${listing.price}</AppText>
            </View>
            <Icon icon={ChevronRight} size={17} color={colors.textMuted} />
          </Gradient>
        </Tap>
      </View>

      <View style={[s.sellerSection, s.history]}>
        <SectionLabel>ASTRONOMY SESSION HISTORY</SectionLabel>
        {history.map(([title, meta], index) => (
          <View key={title} style={[s.historyRow, index < history.length - 1 && s.divider]}>
            <Icon icon={Telescope} size={15} color={colors.primary} />
            <View style={s.historyText}>
              <AppText style={s.historyTitle}>{title}</AppText>
              <AppText style={s.tiny}>{meta}</AppText>
            </View>
          </View>
        ))}
      </View>
    </ShellScreen>
  );
}

function SellItem({ onBack }: { onBack: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const { isOnline, queueItem } = useConnectivity();
  const [published, setPublished] = useState(false);
  const [photoName, setPhotoName] = useState("");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState("Excellent");
  const [price, setPrice] = useState("");
  const canPublish = title.trim().length > 0 && price.trim().length > 0;

  const pickPhotos = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        selectionLimit: 8,
      });
      if (!result.canceled) {
        const count = result.assets.length;
        setPhotoName(count === 1 ? (result.assets[0].fileName ?? "1 photo") : `${count} photos`);
      }
    } catch (error) {
      console.warn("Photo picker failed", error);
    }
  };

  if (published) {
    return (
      <ShellScreen title="Marketplace" scroll={false}>
        <View style={s.success}>
          <SuccessOrbit />
          <SectionLabel>LISTING PUBLISHED</SectionLabel>
          <AppText style={s.successTitle}>Your item is live.</AppText>
          <AppText style={s.successCopy}>Nearby astronomers can now discover and message you about it.</AppText>
          <View style={s.successSync}>
            <QueuedSyncLabel />
          </View>
          <Tap style={[s.primaryButton, { marginTop: 22 }]} onPress={onBack}>
            <AppText style={s.primaryButtonLabel}>Back to Market</AppText>
          </Tap>
        </View>
      </ShellScreen>
    );
  }

  return (
    <ShellScreen title="Marketplace" contentStyle={{ paddingTop: 10, paddingBottom: 122 }}>
      <SubHeader eyebrow="NEW LISTING" title="Sell an item" onBack={onBack} />
      <View style={s.form}>
        <Tap style={s.photoUpload} accessibilityLabel="Add photos" onPress={pickPhotos}>
          <Icon icon={photoName ? Check : ImagePlus} size={photoName ? 22 : 23} color={colors.primary} />
          <AppText style={s.photoUploadTitle}>{photoName || "Add photos"}</AppText>
          <AppText style={s.small}>Up to 8 clear photos</AppText>
        </Tap>
        <TextField label="Title" placeholder="What are you selling?" value={title} onChangeText={setTitle} />
        <View style={s.twoColumn}>
          <SelectField label="Category" value={category} options={CATEGORIES} onChange={setCategory} />
          <SelectField label="Condition" value={condition} options={["Like new", "Excellent", "Good", "Fair"]} onChange={setCondition} />
        </View>
        <View style={s.specsBox}>
          <View style={s.specsBoxHeading}>
            <SectionLabel>SPECIFICATIONS</SectionLabel>
            <Tap style={s.addSpec}>
              <Icon icon={Plus} size={13} color={colors.primary} />
              <AppText style={s.addSpecLabel}>Add spec</AppText>
            </Tap>
          </View>
          <View style={s.twoColumn}>
            <TextField placeholder="Aperture" style={s.flex} />
            <TextField placeholder="203mm" style={s.flex} />
          </View>
        </View>
        <TextField label="Description" multiline numberOfLines={5} placeholder="Condition, included accessories, and observing history…" />
        <View style={s.twoColumn}>
          <View style={s.priceField}>
            <AppText style={s.fieldLabel}>Price</AppText>
            <View style={s.priceInput}>
              <AppText style={s.priceSymbol}>$</AppText>
              <TextInput
                value={price}
                onChangeText={setPrice}
                keyboardType="number-pad"
                placeholder="0"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Price"
                style={s.priceInputText}
              />
            </View>
          </View>
          <TextField label="Location" defaultValue="Irving, TX" />
        </View>
        <Tap
          style={[s.wideButton, !canPublish && s.wideButtonDisabled]}
          disabled={!canPublish}
          accessibilityState={{ disabled: !canPublish }}
          accessibilityHint={canPublish ? undefined : "Add a title and price to publish"}
          onPress={() => {
            if (!isOnline) queueItem();
            setPublished(true);
          }}
        >
          <AppText style={s.wideButtonLabel}>Publish listing</AppText>
          <Icon icon={ChevronRight} size={17} color={colors.background} />
        </Tap>
      </View>
    </ShellScreen>
  );
}

export function MarketScreen() {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const [view, setView] = useState<MarketView>("browse");
  const [category, setCategory] = useState("Telescopes");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(LISTINGS[0]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filtersApplied, setFiltersApplied] = useState(false);

  const visibleListings = useMemo(
    () =>
      LISTINGS.filter(
        (listing) => listing.category === category && listing.title.toLowerCase().includes(query.toLowerCase()),
      ),
    [category, query],
  );

  if (view === "detail") {
    return <ListingDetail listing={selected} onBack={() => setView("browse")} onSeller={() => setView("seller")} />;
  }
  if (view === "seller") {
    return <SellerProfile listing={selected} onBack={() => setView("detail")} onOpenListing={() => setView("detail")} />;
  }
  if (view === "sell") {
    return <SellItem onBack={() => setView("browse")} />;
  }

  return (
    <ShellScreen title="Marketplace" contentStyle={{ paddingTop: 10, paddingBottom: 122 }}>
      <View style={s.searchRow}>
        <View style={s.search}>
          <Icon icon={Search} size={16} color={colors.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search astronomy gear"
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            style={s.searchInput}
          />
        </View>
        <Tap
          style={[s.filterButton, filtersApplied && s.chipActive]}
          accessibilityLabel="Open filters"
          onPress={() => setFilterOpen(true)}
        >
          <Icon icon={Filter} size={18} color={filtersApplied ? colors.background : colors.textMuted} />
        </Tap>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.categories} contentContainerStyle={s.categoriesContent}>
        {CATEGORIES.map((item) => {
          const active = category === item;
          return (
            <Tap
              key={item}
              style={[s.category, active && s.chipActive]}
              accessibilityState={{ selected: active }}
              onPress={() => setCategory(item)}
            >
              <AppText style={[s.chipLabel, active && { color: colors.background }]}>{item}</AppText>
            </Tap>
          );
        })}
      </ScrollView>

      <View style={s.marketHeading}>
        <View style={s.marketHeadingText}>
          <SectionLabel>NEAR IRVING</SectionLabel>
          <AppText style={s.small}>{visibleListings.length} listings</AppText>
        </View>
        <Tap style={s.sellButton} onPress={() => setView("sell")}>
          <Icon icon={Plus} size={14} color={colors.secondary} />
          <AppText style={s.sellButtonLabel}>Sell an item</AppText>
        </Tap>
      </View>

      <ListStateBoundary
        count={visibleListings.length}
        skeletons={4}
        emptyTitle="No matching gear nearby"
        emptyMessage="Try another category, a wider distance, or a different search."
      >
        <View style={s.grid}>
          {visibleListings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              onOpen={() => {
                setSelected(listing);
                setView("detail");
              }}
            />
          ))}
        </View>
      </ListStateBoundary>

      <FilterSheet visible={filterOpen} onClose={() => setFilterOpen(false)} onApply={() => setFiltersApplied(true)} />
    </ShellScreen>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    fill: { flex: 1 },
    flex: { flex: 1, minWidth: 0 },
    tiny: { ...font(7), color: c.textMuted },
    tinyCenter: { ...font(8), marginTop: 5, color: c.textMuted, textAlign: "center" },
    small: { ...font(8), color: c.textMuted },
    divider: { borderBottomWidth: 1, borderBottomColor: c.line },
    searchRow: { flexDirection: "row", gap: 8 },
    search: {
      flex: 1,
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      paddingHorizontal: 12,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 14,
      backgroundColor: alpha(c.surface, 0.78),
    },
    searchInput: { ...font(10), flex: 1, minHeight: 44, color: c.textPrimary },
    filterButton: {
      width: 44,
      height: 44,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 14,
      backgroundColor: alpha(c.surface, 0.78),
    },
    chipActive: { borderColor: c.primary, backgroundColor: c.primary },
    categories: { marginTop: 10, marginHorizontal: -20 },
    categoriesContent: { gap: 6, paddingHorizontal: 20 },
    category: {
      minHeight: 30,
      justifyContent: "center",
      paddingHorizontal: 11,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
      backgroundColor: alpha(c.surface, 0.65),
    },
    chipLabel: { ...font(8), color: c.textMuted },
    marketHeading: { marginTop: 20, marginBottom: 11, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
    marketHeadingText: { gap: 4 },
    sellButton: {
      minHeight: 32,
      flexDirection: "row",
      alignItems: "center",
      gap: 5,
      paddingHorizontal: 10,
      borderWidth: 1,
      borderColor: c.secondary,
      borderRadius: 999,
      backgroundColor: alpha(c.secondary, 0.06),
    },
    sellButtonLabel: { ...font(8, 600), color: c.secondary },
    grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
    cardTap: { width: "48.5%" },
    card: { overflow: "hidden", borderWidth: 1, borderColor: c.line, borderRadius: 18 },
    cardPhoto: { height: 145, backgroundColor: c.background },
    condition: {
      ...font(7, 600),
      position: "absolute",
      left: 8,
      bottom: 8,
      paddingVertical: 4,
      paddingHorizontal: 7,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
      color: c.white,
      backgroundColor: alpha(c.black, 0.58),
    },
    cardBody: { minHeight: 100, padding: 11 },
    cardPrice: { ...font(16, 650), color: c.primary },
    cardTitle: { ...font(9, 400, { leading: 1.4 }), marginTop: 6 },
    cardDistance: { marginTop: "auto", paddingTop: 8, flexDirection: "row", alignItems: "center", gap: 4 },
    sheetHeading: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    sheetTitle: { ...font(22, 650), marginTop: 4 },
    sheetClose: {
      width: 36,
      height: 36,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 18,
    },
    filterGroup: { marginTop: 18 },
    filterLabel: { ...font(10, 600), marginBottom: 9 },
    chipRow: { flexDirection: "row", gap: 6 },
    chipRowWrap: { flexWrap: "wrap" },
    filterChip: {
      minHeight: 29,
      justifyContent: "center",
      paddingHorizontal: 9,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
      backgroundColor: alpha(c.background, 0.15),
    },
    labelRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    priceValue: { ...font(11, 700), marginBottom: 9, color: c.primary },
    twoColumn: { flexDirection: "row", gap: 8, marginTop: 4 },
    wideButton: {
      width: "100%",
      minHeight: 46,
      marginTop: 20,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    wideButtonDisabled: { opacity: 0.5 },
    wideButtonLabel: { ...font(11, 650), color: c.background },
    detailImage: { height: 330, overflow: "hidden" },
    overlayButton: {
      position: "absolute",
      left: 17,
      width: 38,
      height: 38,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: "rgba(255, 255, 255, 0.14)",
      borderRadius: 19,
      backgroundColor: "rgba(0, 0, 0, 0.52)",
    },
    overlayButtonRed: { borderColor: c.line, backgroundColor: alpha(c.background, 0.78) },
    carouselDots: { position: "absolute", bottom: 14, alignSelf: "center", flexDirection: "row", gap: 5 },
    carouselDot: { width: 6, height: 6, borderRadius: 999 },
    carouselDotActive: { width: 18 },
    detailContent: { padding: 20 },
    priceRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    detailPrice: { ...font(27, 650), color: c.primary },
    detailCondition: {
      ...font(8),
      paddingVertical: 6,
      paddingHorizontal: 9,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: alpha(c.secondary, 0.36),
      borderRadius: 999,
      color: c.secondary,
    },
    detailTitle: { ...font(20, 650, { tracking: -0.03, leading: 1.25 }), marginTop: 8 },
    detailLocation: { marginTop: 9, flexDirection: "row", alignItems: "center", gap: 5 },
    detailLocationText: { ...font(9), color: c.textMuted },
    section: { marginTop: 24 },
    specs: { marginTop: 10, overflow: "hidden", borderWidth: 1, borderColor: c.line, borderRadius: 16 },
    specRow: { minHeight: 39, flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingHorizontal: 11 },
    specLabel: { ...font(8), color: c.textMuted },
    specValue: { ...font(9, 600), textAlign: "right" },
    description: { ...font(10, 400, { leading: 1.65 }), marginTop: 10, color: c.textMuted },
    sellerCard: {
      minHeight: 70,
      marginTop: 22,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 10,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 18,
    },
    sellerName: { ...font(11, 700) },
    sellerMeta: { marginTop: 5, flexDirection: "row", alignItems: "center", gap: 4 },
    detailBar: {
      position: "absolute",
      left: 0,
      right: 0,
      bottom: 0,
      flexDirection: "row",
      gap: 8,
      paddingTop: 10,
      paddingHorizontal: 15,
      borderTopWidth: 1,
      borderTopColor: c.line,
      backgroundColor: alpha(c.surface, 0.95),
    },
    messageSeller: {
      flex: 1,
      minHeight: 47,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 7,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    messageSellerLabel: { ...font(10, 650), color: c.background },
    saveListing: {
      width: 48,
      height: 48,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.secondary,
      borderRadius: 24,
    },
    sellerHero: { alignItems: "center", padding: 20, borderWidth: 1, borderColor: c.line, borderRadius: 20 },
    sellerHeroName: { ...font(20, 650), marginTop: 10 },
    sellerStats: { alignSelf: "stretch", marginTop: 17, flexDirection: "row", paddingTop: 14, borderTopWidth: 1, borderTopColor: c.line },
    sellerStat: { flex: 1, alignItems: "center", gap: 4 },
    sellerStatValue: { ...font(16, 700), color: c.primary },
    sellerSection: { marginTop: 16 },
    sellerSectionHeading: { marginBottom: 9, flexDirection: "row", justifyContent: "space-between" },
    activeListing: {
      minHeight: 72,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 8,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 16,
    },
    activeListingImage: { width: 56, height: 56, borderRadius: 11 },
    activeListingTitle: { ...font(9, 700) },
    activeListingPrice: { ...font(9), marginTop: 5, color: c.primary },
    history: { padding: 15, borderWidth: 1, borderColor: c.line, borderRadius: 18, backgroundColor: alpha(c.surface, 0.72) },
    historyRow: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 9 },
    historyText: { gap: 3 },
    historyTitle: { ...font(9, 700) },
    form: { gap: 13 },
    photoUpload: {
      minHeight: 115,
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
      borderWidth: 1,
      borderStyle: "dashed",
      borderColor: alpha(c.primary, 0.4),
      borderRadius: 17,
      backgroundColor: alpha(c.primary, 0.05),
    },
    photoUploadTitle: { ...font(10, 700) },
    specsBox: { padding: 12, borderWidth: 1, borderColor: c.line, borderRadius: 15, backgroundColor: alpha(c.surface, 0.68) },
    specsBoxHeading: { marginBottom: 4, flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    addSpec: { minHeight: 32, flexDirection: "row", alignItems: "center", gap: 4 },
    addSpecLabel: { ...font(8), color: c.primary },
    priceField: { flex: 1, gap: 6 },
    fieldLabel: { ...font(8), color: c.textMuted },
    priceInput: {
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 12,
      backgroundColor: alpha(c.background, 0.2),
    },
    priceSymbol: { ...font(9), paddingLeft: 10, color: c.textMuted },
    priceInputText: { ...font(9), flex: 1, minHeight: 44, paddingHorizontal: 6, color: c.textPrimary },
    success: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 30, paddingHorizontal: 30, paddingBottom: 118 },
    successTitle: { ...font(24, 650), marginTop: 10 },
    successCopy: { ...font(10, 400, { leading: 1.6 }), maxWidth: 270, marginTop: 10, color: c.textMuted, textAlign: "center" },
    successSync: { marginTop: 12 },
    primaryButton: { minHeight: 44, justifyContent: "center", paddingHorizontal: 19, borderRadius: 999, backgroundColor: c.primary },
    primaryButtonLabel: { ...font(12, 650), color: c.background },
  });
