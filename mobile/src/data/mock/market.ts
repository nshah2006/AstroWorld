import type { Conversation } from "../types";

export const PINNED_LISTING_IMAGE =
  "https://images.unsplash.com/photo-1509330763532-3d47d138ec25?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&h=400&q=82&w=600";

export const CONVERSATIONS: Conversation[] = [
  { id: "1", initials: "NK", name: "Noah Kim", item: "Orion SkyQuest XT8", preview: "Yes, the base moves smoothly.", time: "4m", unread: true },
  { id: "2", initials: "AR", name: "Amelia Reyes", item: "Advanced VX Mount", preview: "I can meet Saturday afternoon.", time: "2h", unread: false },
  { id: "3", initials: "JM", name: "June Malik", item: "13mm Nagler", preview: "Thanks for the offer.", time: "Yesterday", unread: false },
];
