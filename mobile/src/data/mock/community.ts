import type { Post } from "../types";

export const EVENT_POST_ID = "event-post";

/** The post the Perseids event flow publishes into the feed (Figma `?eventPost=1`). */
export function eventPost(caption?: string): Post {
  return {
    id: EVENT_POST_ID,
    authorId: "mira",
    initials: "MV",
    name: "Mira Vega",
    location: "Irving, TX",
    object: "Perseid Meteor Shower",
    gear: "iPhone · AR guide",
    time: "just now",
    image: "https://images.unsplash.com/photo-1530508777238-14544088c3ed?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&h=900&q=82&w=1080",
    imageAlt: "The Milky Way and stars over a dark horizon",
    caption: caption ?? "The Perseid radiant is up over Irving—clear skies and a beautiful night to watch.",
    likes: 0,
    liked: false,
    comments: 0,
    saved: false,
    following: false,
    region: "DFW",
    photoType: "Mobile",
  };
}
