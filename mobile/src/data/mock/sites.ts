import type { Condition, DownloadedArea, RelocationSite, SavedSite } from "../types";

export const SAVED_SITES: SavedSite[] = [
  { id: "cedar-hill", name: "Cedar Hill Overlook", location: "Cedar Hill, TX", bortle: 5, lastVisited: "Nov 18, 2025", distance: "24 mi" },
  { id: "ray-roberts", name: "Ray Roberts Lake", location: "Pilot Point, TX", bortle: 4, lastVisited: "Oct 27, 2025", distance: "46 mi" },
];

export const SUGGESTED_SITE: SavedSite = {
  id: "copper-breaks",
  name: "Copper Breaks State Park",
  location: "Quanah, TX",
  bortle: 2,
  lastVisited: "Not visited",
  distance: "187 mi",
};

export const RELOCATION_SITES: { primary: RelocationSite; alternative: RelocationSite } = {
  primary: { id: "caddo-grasslands", name: "Caddo National Grasslands", location: "Ladonia, TX", distance: "72 mi", drive: "1 hr 14 min", bortle: 3 },
  alternative: { id: "lbj-grasslands", name: "LBJ National Grasslands", location: "Decatur, TX", distance: "57 mi", drive: "58 min", bortle: 4 },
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
