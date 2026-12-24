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
  Telescope,
  X,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import { Linking, ScrollView, StyleSheet, TextInput, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ShellScreen } from "@/shell/ShellScreen";
import { useHideTabBar } from "@/shell/tabBarVisibility";
import { useConnectivity } from "@/state/connectivity";
import {
  type Coordinates,
  getListingCategories,
  getListingConditions,
  type Listing,
  type ListingFilters,
  NEAREST_LIMIT,
  type PagedResult,
  useListings,
} from "@/data";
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
import { locate, type LocateFailure } from "./location";

const CATEGORIES = getListingCategories();
const ALL = "All";
const ANY = "Any";
const NO_PRICE_LIMIT = 2500;
const SORTS: NonNullable<ListingFilters["sort"]>[] = ["Newest", "Price: low", "Nearest"];
const NO_FILTERS: ListingFilters = { sort: "Newest" };

const LOCATION_MESSAGES: Record<LocateFailure, string> = {
  denied: "Distance needs your location. Choose it again to allow access.",
  blocked: "Location is off for AstroWorld. Turn it on in Settings to use distance.",
  unavailable: "Couldn’t find your location. Check that location services are on, then try again.",
};

type MarketView = "browse" | "detail" | "seller" | "sell";
type LocationState = "idle" | "locating" | LocateFailure;

function formatPrice(value: number) {
  const cents = Number.isInteger(value) ? 0 : 2;
  return `$${value.toLocaleString("en-US", { minimumFractionDigits: cents, maximumFractionDigits: cents })}`;
}

function formatCount({ items, hasMore }: PagedResult<Listing>) {
  return `${items.length}${hasMore ? "+" : ""} ${items.length === 1 && !hasMore ? "listing" : "listings"}`;
}

function NoPhoto() {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View style={s.noPhoto}>
      <Icon icon={Telescope} size={26} color={colors.textMuted} />
      <AppText style={s.small}>No photos</AppText>
    </View>
  );
}

function LoadMore({ list }: { list: PagedResult<Listing> }) {
  const s = useStyles(createStyles);
  const { isOnline } = useConnectivity();
  if (!list.hasMore) return null;
  const disabled = list.loadingMore || !isOnline;
  return (
    <Tap style={s.loadMore} disabled={disabled} accessibilityState={{ disabled, busy: list.loadingMore }} onPress={list.loadMore}>
      <AppText style={s.loadMoreLabel}>
        {!isOnline ? "Reconnect to load more" : list.loadingMore ? "Loading…" : "Load more"}
      </AppText>
    </Tap>
  );
}

function ListingCard({ listing, onOpen }: { listing: Listing; onOpen: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <Tap style={s.cardTap} accessibilityLabel={`${listing.title}, ${formatPrice(listing.price)}`} onPress={onOpen}>
      <Gradient colors={colors.surfaceGradient} angle={145} style={s.card}>
        <View style={s.cardPhoto}>
          {listing.image ? <Photo uri={listing.image} label={listing.title} style={StyleSheet.absoluteFill} /> : <NoPhoto />}
          <AppText style={s.condition}>{listing.condition}</AppText>
        </View>
        <View style={s.cardBody}>
          <AppText style={s.cardPrice}>{formatPrice(listing.price)}</AppText>
          <AppText style={s.cardTitle} numberOfLines={2}>
            {listing.title}
          </AppText>
          {(listing.distance || listing.location) && (
            <View style={s.cardDistance}>
              <Icon icon={MapPin} size={10} color={colors.textMuted} />
              <AppText style={s.tiny} numberOfLines={1}>
                {listing.distance ? `${listing.distance} away` : listing.location}
              </AppText>
            </View>
          )}
        </View>
      </Gradient>
    </Tap>
  );
}

function ChipRow({ options, value, onChange }: { options: string[]; value: string; onChange: (value: string) => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  return (
    <View style={s.chipRow}>
      {options.map((option) => {
        const active = option === value;
        return (
          <Tap
            key={option}
            hitSlop={4}
            style={[s.filterChip, active && s.chipActive]}
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option)}
          >
            <AppText style={[s.chipLabel, active && { color: colors.background }]}>{option}</AppText>
          </Tap>
        );
      })}
    </View>
  );
}

/** Filters apply as they change, so the button can say how many listings match. */
function FilterSheet({
  visible,
  filters,
  location,
  resultLabel,
  onChange,
  onClear,
  onClose,
}: {
  visible: boolean;
  filters: ListingFilters;
  location: LocationState;
  resultLabel: string;
  onChange: (patch: ListingFilters) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const price = filters.maxPrice ?? NO_PRICE_LIMIT;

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
          <ChipRow
            options={[ALL, ...CATEGORIES]}
            value={filters.category ?? ALL}
            onChange={(value) => onChange({ category: value === ALL ? undefined : value })}
          />
        </View>

        <View style={s.filterGroup}>
          <View style={s.labelRow}>
            <AppText style={s.filterLabel}>Maximum price</AppText>
            <AppText style={s.priceValue}>{filters.maxPrice === undefined ? "Any price" : formatPrice(price)}</AppText>
          </View>
          <Slider
            minimumValue={50}
            maximumValue={NO_PRICE_LIMIT}
            step={50}
            value={price}
            onValueChange={(value) => onChange({ maxPrice: value < NO_PRICE_LIMIT ? value : undefined })}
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
          <ChipRow
            options={[ANY, ...getListingConditions()]}
            value={filters.condition ?? ANY}
            onChange={(value) => onChange({ condition: value === ANY ? undefined : value })}
          />
        </View>

        <View style={[s.twoColumn, s.filterGroup]}>
          <SelectField
            label="Distance"
            value={filters.maxDistanceMiles === undefined ? ANY : `${filters.maxDistanceMiles} mi`}
            options={[ANY, "10 mi", "25 mi", "50 mi", "100 mi"]}
            onChange={(value) => onChange({ maxDistanceMiles: value === ANY ? undefined : parseInt(value, 10) })}
          />
          <SelectField
            label="Sort"
            value={filters.sort ?? "Newest"}
            options={SORTS}
            onChange={(value) => onChange({ sort: SORTS.find((sort) => sort === value) })}
          />
        </View>
        {filters.sort === "Nearest" && <AppText style={s.filterNote}>Nearest sorts the {NEAREST_LIMIT} newest matches.</AppText>}
        {location === "locating" && <AppText style={s.filterNote}>Finding your location…</AppText>}
        {location !== "idle" && location !== "locating" && (
          <View accessibilityRole="alert">
            <AppText style={s.filterNote}>{LOCATION_MESSAGES[location]}</AppText>
            {location === "blocked" && (
              <Tap style={s.textButton} onPress={() => void Linking.openSettings()}>
                <AppText style={s.textButtonLabel}>Open Settings</AppText>
              </Tap>
            )}
          </View>
        )}

        <Tap style={s.wideButton} onPress={onClose}>
          <AppText style={s.wideButtonLabel}>{resultLabel}</AppText>
        </Tap>
        <Tap style={s.textButton} onPress={onClear}>
          <AppText style={s.textButtonLabel}>Clear filters</AppText>
        </Tap>
      </ScrollView>
    </Sheet>
  );
}

function PhotoCarousel({ listing }: { listing: Listing }) {
  const s = useStyles(createStyles);
  const { colors, resolvedTheme } = useTheme();
  const { width } = useWindowDimensions();
  const [current, setCurrent] = useState(0);
  const red = resolvedTheme === "red";
  const { photos, title } = listing;
  if (!photos.length) return <NoPhoto />;

  return (
    <>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(event) => setCurrent(Math.round(event.nativeEvent.contentOffset.x / width))}
      >
        {photos.map((uri, index) => (
          <Photo
            key={uri}
            uri={uri}
            label={photos.length > 1 ? `${title}, photo ${index + 1} of ${photos.length}` : title}
            style={{ width, height: "100%" }}
          />
        ))}
      </ScrollView>
      {photos.length > 1 && (
        <View style={s.carouselDots} pointerEvents="none">
          {photos.map((uri, index) => (
            <View
              key={uri}
              style={[
                s.carouselDot,
                { backgroundColor: red ? colors.textMuted : alpha(colors.white, 0.45) },
                index === current && [s.carouselDotActive, { backgroundColor: red ? colors.primary : colors.white }],
              ]}
            />
          ))}
        </View>
      )}
    </>
  );
}

function ListingDetail({ listing, onBack, onSeller }: { listing: Listing; onBack: () => void; onSeller: () => void }) {
  const s = useStyles(createStyles);
  const { colors, resolvedTheme } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [saved, setSaved] = useState(false);
  const red = resolvedTheme === "red";
  useHideTabBar();

  return (
    <View style={[s.fill, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 86 + insets.bottom }} showsVerticalScrollIndicator={false}>
        <View style={s.detailImage}>
          <PhotoCarousel listing={listing} />
          <Tap
            style={[s.overlayButton, { top: Math.max(24, insets.top) }, red && s.overlayButtonRed]}
            accessibilityLabel="Back to listings"
            onPress={onBack}
          >
            <Icon icon={ChevronLeft} size={19} color={red ? colors.textPrimary : colors.white} />
          </Tap>
        </View>

        <View style={s.detailContent}>
          <View style={s.priceRow}>
            <AppText style={s.detailPrice}>{formatPrice(listing.price)}</AppText>
            <AppText style={s.detailCondition}>{listing.condition}</AppText>
          </View>
          <AppText style={s.detailTitle}>{listing.title}</AppText>
          <View style={s.detailLocation}>
            <Icon icon={MapPin} size={12} color={colors.textMuted} />
            <AppText style={s.detailLocationText}>
              {[listing.distance && `${listing.distance} away`, listing.location].filter(Boolean).join(" · ") || "Location not given"}
            </AppText>
          </View>

          <View style={s.section}>
            <SectionLabel>ABOUT THIS ITEM</SectionLabel>
            <AppText style={s.description}>{listing.description || "The seller hasn’t added a description."}</AppText>
          </View>

          <Tap onPress={onSeller} accessibilityLabel={`Seller ${listing.seller}`}>
            <Gradient colors={colors.surfaceGradient} angle={145} style={s.sellerCard}>
              <InitialsAvatar initials={listing.initials} />
              <View style={s.flex}>
                <AppText style={s.sellerName}>{listing.seller}</AppText>
                {listing.memberSince && <AppText style={s.sellerMeta}>Member since {listing.memberSince}</AppText>}
              </View>
              <Icon icon={ChevronRight} size={18} color={colors.textMuted} />
            </Gradient>
          </Tap>
        </View>
      </ScrollView>

      <View style={[s.detailBar, { paddingBottom: Math.max(15, insets.bottom) }]}>
        <Tap style={s.messageSeller} onPress={() => router.navigate({ pathname: "/messages", params: { thread: listing.id } })}>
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

function SellerProfile({
  listing,
  near,
  onBack,
  onOpenListing,
}: {
  listing: Listing;
  near?: Coordinates;
  onBack: () => void;
  onOpenListing: (listing: Listing) => void;
}) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const active = useListings({ sellerId: listing.sellerId, near });

  return (
    <ShellScreen title="Marketplace" contentStyle={{ paddingTop: 10, paddingBottom: 122 }}>
      <SubHeader eyebrow="MARKET SELLER" title="Profile" onBack={onBack} />
      <Gradient colors={colors.surfaceGradient} angle={145} style={s.sellerHero}>
        <InitialsAvatar initials={listing.initials} size={68} fontSize={16} />
        <AppText style={s.sellerHeroName}>{listing.seller}</AppText>
        {listing.memberSince && <AppText style={s.tinyCenter}>Member since {listing.memberSince}</AppText>}
      </Gradient>

      <View style={s.sellerSection}>
        <View style={s.sellerSectionHeading}>
          <SectionLabel>ACTIVE LISTINGS</SectionLabel>
          {active.status === "ready" && <AppText style={s.small}>{formatCount(active)}</AppText>}
        </View>
        <ListStateBoundary
          count={active.items.length}
          status={active.status}
          onRetry={active.retry}
          emptyTitle="No active listings"
          emptyMessage="This seller has nothing for sale right now."
        >
          <View style={s.activeListings}>
            {active.items.map((item) => (
              <Tap key={item.id} onPress={() => onOpenListing(item)} accessibilityLabel={`${item.title}, ${formatPrice(item.price)}`}>
                <Gradient colors={colors.surfaceGradient} angle={145} style={s.activeListing}>
                  <Photo uri={item.image} label="" style={s.activeListingImage} />
                  <View style={s.flex}>
                    <AppText style={s.activeListingTitle}>{item.title}</AppText>
                    <AppText style={s.activeListingPrice}>{formatPrice(item.price)}</AppText>
                  </View>
                  <Icon icon={ChevronRight} size={17} color={colors.textMuted} />
                </Gradient>
              </Tap>
            ))}
          </View>
        </ListStateBoundary>
        <LoadMore list={active} />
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
  const [filters, setFilters] = useState(NO_FILTERS);
  const [query, setQuery] = useState("");
  const [near, setNear] = useState<Coordinates>();
  const [location, setLocation] = useState<LocationState>("idle");
  const [selected, setSelected] = useState<Listing | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);

  // Typing and dragging the price slider change on every step, so the request waits for them to settle.
  const { maxPrice } = filters;
  const [settled, setSettled] = useState<ListingFilters>({ query, maxPrice });
  useEffect(() => {
    const timeout = setTimeout(() => setSettled({ query, maxPrice }), 300);
    return () => clearTimeout(timeout);
  }, [query, maxPrice]);

  const listings = useListings({ ...filters, ...settled, near });

  const changeFilters = async (patch: ListingFilters) => {
    setFilters((current) => ({ ...current, ...patch }));
    if (patch.maxDistanceMiles === undefined && patch.sort !== "Nearest") return;
    setLocation("locating");
    const result = await locate();
    if (typeof result !== "string") {
      setNear(result);
      setLocation("idle");
      return;
    }
    setLocation(result);
    setFilters((current) => ({
      ...current,
      maxDistanceMiles: undefined,
      sort: current.sort === "Nearest" ? "Newest" : current.sort,
    }));
  };

  const clearFilters = () => {
    setFilters(NO_FILTERS);
    setLocation("idle");
  };

  const openListing = (listing: Listing) => {
    setSelected(listing);
    setView("detail");
  };

  if (view === "detail" && selected) {
    return <ListingDetail listing={selected} onBack={() => setView("browse")} onSeller={() => setView("seller")} />;
  }
  if (view === "seller" && selected) {
    return <SellerProfile listing={selected} near={near} onBack={() => setView("detail")} onOpenListing={openListing} />;
  }
  if (view === "sell") {
    return <SellItem onBack={() => setView("browse")} />;
  }

  const { category, condition, maxDistanceMiles, sort } = filters;
  const refined = Boolean(condition || maxPrice !== undefined || maxDistanceMiles !== undefined || sort !== "Newest");
  const narrowed = refined || Boolean(category || query.trim());
  const heading =
    near && maxDistanceMiles !== undefined
      ? `WITHIN ${maxDistanceMiles} MI OF YOU`
      : near && sort === "Nearest"
        ? "NEAREST TO YOU"
        : sort === "Price: low"
          ? "LOWEST PRICE FIRST"
          : "NEWEST LISTINGS";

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
            autoCorrect={false}
            maxLength={80}
            accessibilityLabel="Search astronomy gear"
            style={s.searchInput}
          />
        </View>
        <Tap
          style={[s.filterButton, refined && s.chipActive]}
          accessibilityLabel={refined ? "Open filters, some applied" : "Open filters"}
          onPress={() => setFilterOpen(true)}
        >
          <Icon icon={Filter} size={18} color={refined ? colors.background : colors.textMuted} />
        </Tap>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.categories} contentContainerStyle={s.categoriesContent}>
        {[ALL, ...CATEGORIES].map((item) => {
          const active = (category ?? ALL) === item;
          return (
            <Tap
              key={item}
              hitSlop={{ top: 7, bottom: 7 }}
              style={[s.category, active && s.chipActive]}
              accessibilityState={{ selected: active }}
              onPress={() => changeFilters({ category: item === ALL ? undefined : item })}
            >
              <AppText style={[s.chipLabel, active && { color: colors.background }]}>{item}</AppText>
            </Tap>
          );
        })}
      </ScrollView>

      <View style={s.marketHeading}>
        <View style={s.marketHeadingText}>
          <SectionLabel>{heading}</SectionLabel>
          {listings.status === "ready" && <AppText style={s.small}>{formatCount(listings)}</AppText>}
        </View>
        <Tap style={s.sellButton} onPress={() => setView("sell")}>
          <Icon icon={Plus} size={14} color={colors.secondary} />
          <AppText style={s.sellButtonLabel}>Sell an item</AppText>
        </Tap>
      </View>

      <ListStateBoundary
        count={listings.items.length}
        status={listings.status}
        onRetry={listings.retry}
        skeletons={4}
        emptyTitle={narrowed ? "No matching gear" : "No gear listed yet"}
        emptyMessage={
          narrowed
            ? "Try another category, a wider distance, or a different search."
            : "Telescopes, mounts, and eyepieces show up here when someone lists them."
        }
      >
        <View style={s.grid}>
          {listings.items.map((listing) => (
            <ListingCard key={listing.id} listing={listing} onOpen={() => openListing(listing)} />
          ))}
        </View>
      </ListStateBoundary>
      <LoadMore list={listings} />
      {narrowed && listings.status === "ready" && !listings.items.length && (
        <Tap
          style={s.textButton}
          onPress={() => {
            setQuery("");
            clearFilters();
          }}
        >
          <AppText style={s.textButtonLabel}>Clear search and filters</AppText>
        </Tap>
      )}

      <FilterSheet
        visible={filterOpen}
        filters={filters}
        location={location}
        resultLabel={listings.status === "ready" && location !== "locating" ? `Show ${formatCount(listings)}` : "Show listings"}
        onChange={changeFilters}
        onClear={clearFilters}
        onClose={() => setFilterOpen(false)}
      />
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
    categories: { marginTop: 3, marginHorizontal: -20 },
    // Vertical padding keeps the 44pt hit area inside the scroll view, which clips touches.
    categoriesContent: { gap: 6, paddingHorizontal: 20, paddingVertical: 7 },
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
    marketHeading: { marginTop: 13, marginBottom: 11, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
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
    noPhoto: { flex: 1, alignItems: "center", justifyContent: "center", gap: 6 },
    loadMore: {
      minHeight: 44,
      marginTop: 14,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 999,
    },
    loadMoreLabel: { ...font(9, 650), color: c.primary },
    textButton: { minHeight: 44, alignItems: "center", justifyContent: "center" },
    textButtonLabel: { ...font(9, 650), color: c.primary },
    filterNote: { ...font(8, 400, { leading: 1.5 }), marginTop: 10, color: c.textMuted },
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
    chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    filterChip: {
      minHeight: 36,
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
    sellerMeta: { ...font(7), marginTop: 5, color: c.textMuted },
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
    sellerSection: { marginTop: 16 },
    sellerSectionHeading: { marginBottom: 9, flexDirection: "row", justifyContent: "space-between" },
    activeListings: { gap: 9 },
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
