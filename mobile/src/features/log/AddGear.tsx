import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { addGear, GEAR_CATEGORIES, type NewGear, useEquipmentCatalog } from "@/data";
import { font, type Palette, useStyles } from "@/theme";
import { AppText, Tap } from "@/ui/primitives";
import { SelectField, TextField } from "@/ui/shared";

const MAX_SUGGESTIONS = 4;

/** Saves gear to the user's own list: from the catalog when it matches, otherwise as custom gear. */
export function AddGear({ onAdded }: { onAdded: (id: string) => void }) {
  const s = useStyles(createStyles);
  const { items: catalog } = useEquipmentCatalog();
  const [name, setName] = useState("");
  const [category, setCategory] = useState(GEAR_CATEGORIES[0]);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const query = name.trim().toLowerCase();
  const suggestions =
    query.length < 2
      ? []
      : catalog.filter(({ brand, model }) => `${brand} ${model}`.toLowerCase().includes(query)).slice(0, MAX_SUGGESTIONS);
  const disabled = saving || query === "";

  const save = async (gear: NewGear) => {
    setSaving(true);
    setFailed(false);
    try {
      onAdded(await addGear(gear));
    } catch {
      setFailed(true);
      setSaving(false);
    }
  };

  return (
    <View style={s.container}>
      <TextField label="Name" value={name} onChangeText={setName} placeholder="8″ Dobsonian" autoCorrect={false} />
      {suggestions.map(({ id, brand, model, category: type, aperture }) => (
        <Tap
          key={id}
          style={s.suggestion}
          disabled={saving}
          onPress={() => save({ name: `${brand} ${model}`, category: type, catalogId: id })}
        >
          <AppText style={s.suggestionName} numberOfLines={1}>
            {brand} {model}
          </AppText>
          <AppText style={s.suggestionMeta}>{aperture}</AppText>
        </Tap>
      ))}
      <SelectField label="Type" value={category} options={GEAR_CATEGORIES} onChange={setCategory} />
      {failed && (
        <AppText style={s.error} accessibilityRole="alert">
          Couldn’t save this gear on your device. Try again.
        </AppText>
      )}
      <Tap
        style={[s.button, disabled && s.buttonDisabled]}
        disabled={disabled}
        accessibilityState={{ disabled, busy: saving }}
        onPress={() => save({ name, category, catalogId: null })}
      >
        <AppText style={s.buttonLabel}>{saving ? "Saving…" : "Save to my gear"}</AppText>
      </Tap>
    </View>
  );
}

const createStyles = (c: Palette) =>
  StyleSheet.create({
    container: { marginTop: 12, gap: 8 },
    suggestion: {
      minHeight: 44,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
      paddingHorizontal: 10,
      borderBottomWidth: 1,
      borderBottomColor: c.line,
    },
    suggestionName: { ...font(10, 600), flex: 1 },
    suggestionMeta: { ...font(8), color: c.textMuted },
    error: { ...font(9, 400, { leading: 1.45 }), color: c.secondary },
    button: { minHeight: 44, alignItems: "center", justifyContent: "center", borderRadius: 999, backgroundColor: c.primary },
    buttonDisabled: { opacity: 0.5 },
    buttonLabel: { ...font(11, 650), color: c.background },
  });
