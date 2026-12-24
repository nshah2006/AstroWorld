import type { Condition, DownloadedArea, NewSite, RelocationSite } from "../types";

// Coordinates are public places, to a tenth of a degree.
export const SUGGESTED_SITE: NewSite = {
  name: "Copper Breaks State Park",
  location: "Quanah, TX",
  latitude: 34.1,
  longitude: -99.7,
  bortle: 2,
};

export const RELOCATION_SITES: { primary: RelocationSite; alternative: RelocationSite } = {
  primary: { id: "caddo-grasslands", name: "Caddo National Grasslands", location: "Ladonia, TX", latitude: 33.4, longitude: -95.9, distance: "72 mi", drive: "1 hr 14 min", bortle: 3 },
  alternative: { id: "lbj-grasslands", name: "LBJ National Grasslands", location: "Decatur, TX", latitude: 33.4, longitude: -97.6, distance: "57 mi", drive: "58 min", bortle: 4 },
};

export const TONIGHT_CONDITIONS: Condition[] = [
  { kind: "clouds", label: "Clouds", value: "14%" },
  { kind: "moon", label: "Moon", value: "Waxing 31%" },
  { kind: "seeing", label: "Seeing", value: "Good · 4/5" },
  { kind: "sky", label: "Sky", value: "Bortle 7" },
];

export const DOWNLOADED_AREAS: DownloadedArea[] = [
  { id: 1, name: "Dallas–Fort Worth", detail: "75 mi radius · Stars to mag 12", size: 128 },
  { id: 2, name: "Caddo Grasslands", detail: "30 mi radius · Deep-sky catalog", size: 56 },
];

export const CURRENT_AREA: DownloadedArea = { id: 3, name: "Current area", detail: "25 mi radius · Full Starmap", size: 42 };
