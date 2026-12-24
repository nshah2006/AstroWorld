import * as ImagePicker from "expo-image-picker";
import { ChevronRight, ImagePlus, MapPin, X } from "lucide-react-native";
import { useRef, useState } from "react";
import { Linking, StyleSheet, TextInput, View } from "react-native";

import {
  type Coordinates,
  getListingCategories,
  getListingConditions,
  type ListingDraftPhoto,
  newServerId,
  parsePrice,
  type PublishStep,
  usePublishListing,
} from "@/data";
import { ShellScreen } from "@/shell/ShellScreen";
import { useConnectivity } from "@/state/connectivity";
import { alpha, font, type Palette, useStyles, useTheme } from "@/theme";
import { Photo } from "@/ui/Photo";
import { AppText, Icon, Tap } from "@/ui/primitives";
import { SectionLabel, SelectField, SubHeader, SuccessOrbit, TextField } from "@/ui/shared";
import { locate, LOCATION_MESSAGES, type LocateFailure } from "./location";

const MAX_PHOTOS = 8;
// shortcut: photos keep their full pixel size, resize them when an image editing package is installed.
const MAX_PHOTO_MB = 15;

type PickedPhoto = ListingDraftPhoto & { uri: string };

function stepLabel(step: PublishStep | null, photoCount: number) {
  if (step?.name === "photos") return `Uploading photo ${step.photo} of ${photoCount}…`;
  return step?.name === "activating" ? "Publishing…" : "Saving…";
}

function failureMessage(step: PublishStep | null) {
  if (step?.name === "activating") {
    return "Couldn’t confirm that your listing went live. Try again. It won’t be listed twice.";
  }
  const stopped = step?.name === "photos" ? `Photo ${step.photo} didn’t upload.` : "Your listing didn’t save.";
  return `${stopped} Nothing is published yet, and your details are still here. Check your connection and try again.`;
}

export function SellItem({ onBack }: { onBack: () => void }) {
  const s = useStyles(createStyles);
  const { colors } = useTheme();
  const { isOnline } = useConnectivity();
  const { publish, step, publishing, failed, published } = usePublishListing();
  const [listingId] = useState(newServerId);
  const nextPhotoNumber = useRef(1);
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [photoError, setPhotoError] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [condition, setCondition] = useState("");
  const [price, setPrice] = useState("");
  const [location, setLocation] = useState("");
  const [coordinates, setCoordinates] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);
  const [locateFailure, setLocateFailure] = useState<LocateFailure | null>(null);

  const priceCents = parsePrice(price);
  const missing = [
    !title.trim() && "a title",
    !category && "a category",
    !condition && "a condition",
    priceCents === null && "a price",
  ].filter(Boolean);
  const canPublish = !missing.length && isOnline && !publishing && !locating;
  // Photo rows can't be changed once written, so photos are fixed as soon as the listing starts to save.
  const photosLocked = publishing || (step !== null && step.name !== "photos");

  const pickPhotos = async () => {
    setPhotoError("");
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsMultipleSelection: true,
        orderedSelection: true,
        selectionLimit: MAX_PHOTOS - photos.length,
        quality: 0.7,
        // On iOS and Android this is a fresh JPEG made from the pixels, so the photo's GPS position isn't in it. The file
        // at `uri` can still have it (Android copies it over), so only this is uploaded. On web it is the original file.
        base64: true,
      });
      if (result.canceled) return;
      const usable = result.assets.filter(({ base64 }) => base64 && (base64.length * 3) / 4 <= MAX_PHOTO_MB * 1024 * 1024);
      const firstNumber = nextPhotoNumber.current;
      nextPhotoNumber.current += usable.length;
      const added = usable.slice(0, MAX_PHOTOS - photos.length).map(({ uri, base64 }, index) => ({
        id: newServerId(),
        number: firstNumber + index,
        uri,
        base64: base64!,
      }));
      setPhotos((current) => [...current, ...added]);
      if (usable.length < result.assets.length) {
        setPhotoError(`Some photos were left out because they are over ${MAX_PHOTO_MB} MB.`);
      } else if (added.length < usable.length) {
        setPhotoError(`Only the first ${MAX_PHOTOS} photos were added.`);
      }
    } catch {
      setPhotoError("Couldn’t open those photos. Try again or choose others.");
    }
  };

  const toggleCoordinates = async () => {
    setLocateFailure(null);
    if (coordinates) return setCoordinates(null);
    setLocating(true);
    const result = await locate();
    setLocating(false);
    if (typeof result === "string") setLocateFailure(result);
    else setCoordinates(result);
  };

  if (published) {
    return (
      <ShellScreen title="Marketplace" scroll={false}>
        <View style={s.success}>
          <SuccessOrbit />
          <SectionLabel>LISTING PUBLISHED</SectionLabel>
          <AppText style={s.successTitle}>Your item is live.</AppText>
          <AppText style={s.successCopy}>Other members can now find it in Market and message you about it.</AppText>
          <Tap style={s.successButton} onPress={onBack}>
            <AppText style={s.successButtonLabel}>Back to Market</AppText>
          </Tap>
        </View>
      </ShellScreen>
    );
  }

  return (
    <ShellScreen title="Marketplace" contentStyle={{ paddingTop: 10, paddingBottom: 122 }}>
      <SubHeader eyebrow="NEW LISTING" title="Sell an item" onBack={() => !publishing && onBack()} />
      <View style={s.form}>
        {photos.length > 0 && (
          <View style={s.photos}>
            {photos.map((photo, index) => (
              <View key={photo.id}>
                <Photo uri={photo.uri} label={`Photo ${index + 1}${index === 0 ? ", cover" : ""}`} style={s.photo} />
                {!photosLocked && (
                  <Tap
                    style={s.removePhoto}
                    hitSlop={8}
                    accessibilityLabel={`Remove photo ${index + 1}`}
                    onPress={() => setPhotos((current) => current.filter(({ id }) => id !== photo.id))}
                  >
                    <Icon icon={X} size={14} />
                  </Tap>
                )}
              </View>
            ))}
          </View>
        )}
        {photos.length < MAX_PHOTOS && !photosLocked && (
          <Tap style={[s.photoUpload, photos.length > 0 && s.photoUploadSmall]} onPress={pickPhotos}>
            <Icon icon={ImagePlus} size={23} color={colors.primary} />
            <AppText style={s.photoUploadTitle}>{photos.length ? "Add more photos" : "Add photos"}</AppText>
            <AppText style={s.small}>Up to {MAX_PHOTOS}. The first one is the cover.</AppText>
          </Tap>
        )}
        {photoError !== "" && (
          <AppText style={s.note} accessibilityRole="alert">
            {photoError}
          </AppText>
        )}

        <TextField label="Title" placeholder="What are you selling?" value={title} onChangeText={setTitle} maxLength={100} editable={!publishing} />
        <View style={s.twoColumn}>
          <SelectField label="Category" value={category} options={getListingCategories()} onChange={setCategory} />
          <SelectField label="Condition" value={condition} options={getListingConditions()} onChange={setCondition} />
        </View>
        <TextField
          label="Description"
          multiline
          numberOfLines={5}
          placeholder="Aperture, included accessories, wear, and observing history…"
          value={description}
          onChangeText={setDescription}
          maxLength={4000}
          editable={!publishing}
        />
        <View style={s.twoColumn}>
          <View style={s.priceField}>
            <AppText style={s.fieldLabel}>Price (US dollars)</AppText>
            <View style={s.priceInput}>
              <AppText style={s.priceSymbol}>$</AppText>
              <TextInput
                value={price}
                onChangeText={setPrice}
                keyboardType="decimal-pad"
                keyboardAppearance="dark"
                placeholder="0"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Price in US dollars"
                maxLength={13}
                editable={!publishing}
                style={s.priceInputText}
              />
            </View>
          </View>
          <TextField
            label="Location"
            placeholder="City or area"
            value={location}
            onChangeText={setLocation}
            maxLength={60}
            editable={!publishing}
          />
        </View>
        {price.trim() !== "" && priceCents === null && <AppText style={s.note}>Write the price like 425 or 425.50.</AppText>}

        <Tap
          style={s.position}
          disabled={locating || publishing}
          accessibilityRole="switch"
          accessibilityState={{ checked: coordinates !== null, busy: locating }}
          accessibilityLabel="Include my approximate position"
          onPress={toggleCoordinates}
        >
          <Icon icon={MapPin} size={16} color={coordinates ? colors.primary : colors.textMuted} />
          <View style={s.positionText}>
            <AppText style={s.positionTitle}>
              {locating ? "Finding your location…" : coordinates ? "Approximate position added" : "Add approximate position"}
            </AppText>
            <AppText style={s.small}>
              {coordinates
                ? "Tap to remove it."
                : "Optional. Rounded to about half a mile, so buyers can search by distance. Other members can read it."}
            </AppText>
          </View>
        </Tap>
        {locateFailure && (
          <View accessibilityRole="alert">
            <AppText style={s.note}>{LOCATION_MESSAGES[locateFailure]}</AppText>
            {locateFailure === "blocked" && (
              <Tap style={s.textButton} onPress={() => void Linking.openSettings()}>
                <AppText style={s.textButtonLabel}>Open Settings</AppText>
              </Tap>
            )}
          </View>
        )}

        {failed && (
          <AppText style={s.note} accessibilityRole="alert">
            {failureMessage(step)}
          </AppText>
        )}
        {!isOnline && (
          <AppText style={s.note} accessibilityRole="alert">
            You’re offline. Publishing needs a connection. Keep this screen open and your details will stay here.
          </AppText>
        )}
        {isOnline && missing.length > 0 && <AppText style={s.note}>To publish, add {missing.join(", ")}.</AppText>}
        <Tap
          style={[s.publish, !canPublish && s.publishDisabled]}
          disabled={!canPublish}
          accessibilityState={{ disabled: !canPublish, busy: publishing }}
          onPress={() => {
            if (priceCents === null) return;
            const files = photos.map(({ id, number, base64 }) => ({ id, number, base64 }));
            publish({ id: listingId, title, description, category, condition, priceCents, location, coordinates, photos: files });
          }}
        >
          <AppText style={s.publishLabel}>
            {publishing ? stepLabel(step, photos.length) : failed ? "Try again" : "Publish listing"}
          </AppText>
          {!publishing && <Icon icon={ChevronRight} size={17} color={colors.background} />}
        </Tap>
      </View>
    </ShellScreen>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    small: { ...font(8, 400, { leading: 1.4 }), color: c.textMuted },
    note: { ...font(9, 400, { leading: 1.5 }), color: c.secondary },
    form: { gap: 13 },
    photos: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    photo: { width: 74, height: 74, borderRadius: 12 },
    removePhoto: {
      position: "absolute",
      top: 3,
      right: 3,
      width: 28,
      height: 28,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 14,
      backgroundColor: alpha(c.background, 0.8),
    },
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
    photoUploadSmall: { minHeight: 80 },
    photoUploadTitle: { ...font(10, 700) },
    twoColumn: { flexDirection: "row", gap: 8, marginTop: 4 },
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
    priceInputText: { ...font(9), flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 6, color: c.textPrimary },
    position: {
      minHeight: 52,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      padding: 11,
      borderWidth: 1,
      borderColor: c.line,
      borderRadius: 14,
    },
    positionText: { flex: 1, gap: 3 },
    positionTitle: { ...font(9, 650) },
    textButton: { minHeight: 44, alignItems: "center", justifyContent: "center" },
    textButtonLabel: { ...font(9, 650), color: c.primary },
    publish: {
      minHeight: 46,
      marginTop: 7,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      gap: 6,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    publishDisabled: { opacity: 0.5 },
    publishLabel: { ...font(11, 650), color: c.background },
    success: { flex: 1, alignItems: "center", justifyContent: "center", paddingTop: 30, paddingHorizontal: 30, paddingBottom: 118 },
    successTitle: { ...font(24, 650), marginTop: 10 },
    successCopy: { ...font(10, 400, { leading: 1.6 }), maxWidth: 270, marginTop: 10, color: c.textMuted, textAlign: "center" },
    successButton: {
      minHeight: 44,
      marginTop: 22,
      justifyContent: "center",
      paddingHorizontal: 19,
      borderRadius: 999,
      backgroundColor: c.primary,
    },
    successButtonLabel: { ...font(12, 650), color: c.background },
  });
