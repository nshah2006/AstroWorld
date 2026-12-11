import type { RegionalPostPreview, UserStat } from "../types";

export const REGIONAL_POSTS: RegionalPostPreview[] = [
  {
    initials: "NK",
    name: "Noah Kim",
    details: "M51 · 8″ Dobsonian · 42m ago",
    text: "The Whirlpool Galaxy was faint but unmistakable just after midnight.",
    image:
      "https://images.unsplash.com/photo-1604423477447-70dd36d47c61?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
    imageAlt: "Blue spiral galaxy surrounded by stars",
    likes: 84,
    comments: 12,
  },
  {
    initials: "AR",
    name: "Amelia Reyes",
    details: "Pleiades · 70mm Refractor · 2h ago",
    text: "A calm, clear view from the edge of Lake Grapevine tonight.",
    image:
      "https://images.unsplash.com/photo-1708559831534-44c30eb3ab0e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1080",
    imageAlt: "A bright star cluster against the dark sky",
    likes: 57,
    comments: 8,
  },
];

export const USER_STATS: UserStat[] = [
  { value: "12", label: "Sessions" },
  { value: "248", label: "Following" },
  { value: "37", label: "Objects" },
];
