// Mock community data from the Figma design. Swap for real queries when the backend lands.
export type Post = {
  id: number;
  initials: string;
  name: string;
  location: string;
  object: string;
  gear: string;
  time: string;
  image: string;
  imageAlt: string;
  caption: string;
  likes: number;
  comments: number;
  saved: boolean;
  following: boolean;
  region: string;
  photoType: string;
};

const unsplash = (id: string) =>
  `https://images.unsplash.com/photo-${id}?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&h=900&q=82&w=1080`;

export const PHOTOS = {
  milkyWay: unsplash("1530508777238-14544088c3ed"),
  stars: unsplash("1545164027-0d5617cef5fc"),
  cluster: unsplash("1708559831534-44c30eb3ab0e"),
  galaxy: unsplash("1604423477447-70dd36d47c61"),
  violet: unsplash("1624183720151-7396650072a9"),
  nebula: unsplash("1595709578434-1f1aaa2a2c01"),
};

export const POSTS: Post[] = [
  {
    id: 1,
    initials: "AR",
    name: "Amelia Reyes",
    location: "Grapevine, TX",
    object: "The Pleiades",
    gear: "70mm AstroView",
    time: "34m ago",
    image: PHOTOS.cluster,
    imageAlt: "Bright star cluster in a dark sky",
    caption:
      "A beautifully steady window just after the clouds cleared. Six stars were easy naked-eye, and dozens came alive through the refractor.",
    likes: 128,
    comments: 19,
    saved: true,
    following: true,
    region: "DFW",
    photoType: "Tracked",
  },
  {
    id: 2,
    initials: "NK",
    name: "Noah Kim",
    location: "Plano, TX",
    object: "Whirlpool Galaxy",
    gear: "8″ SkyQuest",
    time: "1h ago",
    image: PHOTOS.galaxy,
    imageAlt: "Blue spiral galaxy among stars",
    caption:
      "M51 was subtle from the backyard, but averted vision held the brighter core and its companion. Patience paid off tonight.",
    likes: 84,
    comments: 12,
    saved: false,
    following: true,
    region: "DFW",
    photoType: "Stacked",
  },
  {
    id: 3,
    initials: "JM",
    name: "June Malik",
    location: "Denton, TX",
    object: "Milky Way",
    gear: "Sony A7 III · 20mm",
    time: "3h ago",
    image: PHOTOS.milkyWay,
    imageAlt: "Milky Way stretching across a starry sky",
    caption: "A late drive north found darker skies than expected. Twenty seconds, single exposure, and a very quiet field.",
    likes: 211,
    comments: 31,
    saved: true,
    following: false,
    region: "North Texas",
    photoType: "Wide field",
  },
  {
    id: 4,
    initials: "DS",
    name: "Devon Shah",
    location: "Arlington, TX",
    object: "North America Nebula",
    gear: "RedCat 51 · ASI533",
    time: "5h ago",
    image: PHOTOS.nebula,
    imageAlt: "Blue and red nebula glowing among stars",
    caption: "First narrowband attempt from the city. The data was noisy, but the shape emerged after a careful stretch.",
    likes: 176,
    comments: 24,
    saved: false,
    following: false,
    region: "DFW",
    photoType: "Narrowband",
  },
];

export const REPLIES = [
  { id: 1, initials: "NK", name: "Noah Kim", time: "22m", text: "Excellent focus on Alcyone. Were you using a field flattener?", likes: 6, depth: 0 },
  {
    id: 2,
    initials: "AR",
    name: "Amelia Reyes",
    time: "18m",
    text: "Thank you! No flattener on this one—just a light crop around the soft corners.",
    likes: 4,
    depth: 1,
  },
  {
    id: 3,
    initials: "JM",
    name: "June Malik",
    time: "9m",
    text: "The blue reflection detail is lovely. This is exactly how the cluster felt last night.",
    likes: 3,
    depth: 0,
  },
];

/** The post the Perseids event flow publishes into the feed (Figma `?eventPost=1`). */
export function eventPost(caption?: string): Post {
  return {
    id: 99,
    initials: "MV",
    name: "Mira Vega",
    location: "Irving, TX",
    object: "Perseid Meteor Shower",
    gear: "iPhone · AR guide",
    time: "just now",
    image: PHOTOS.milkyWay,
    imageAlt: "The Milky Way and stars over a dark horizon",
    caption: caption ?? "The Perseid radiant is up over Irving—clear skies and a beautiful night to watch.",
    likes: 0,
    comments: 0,
    saved: false,
    following: false,
    region: "DFW",
    photoType: "Mobile",
  };
}
