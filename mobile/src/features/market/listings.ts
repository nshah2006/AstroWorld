// Mock marketplace data from the Figma design. Swap for a real query when the backend lands.
export type Listing = {
  id: number;
  title: string;
  price: number;
  condition: string;
  distance: string;
  category: string;
  image: string;
  seller: string;
  initials: string;
};

export const CATEGORIES = ["Telescopes", "Mounts", "Eyepieces", "Cameras", "Accessories"];

const unsplash = (id: string) =>
  `https://images.unsplash.com/photo-${id}?crop=entropy&cs=tinysrgb&fit=crop&fm=jpg&h=750&q=82&w=900`;

export const LISTINGS: Listing[] = [
  {
    id: 1,
    title: "Orion SkyQuest XT8 Dobsonian",
    price: 425,
    condition: "Excellent",
    distance: "14 mi",
    category: "Telescopes",
    image: unsplash("1509330763532-3d47d138ec25"),
    seller: "Noah Kim",
    initials: "NK",
  },
  {
    id: 2,
    title: "Celestron Advanced VX Mount",
    price: 780,
    condition: "Like new",
    distance: "26 mi",
    category: "Mounts",
    image: unsplash("1684504694698-0641d1a9e4f9"),
    seller: "Amelia Reyes",
    initials: "AR",
  },
  {
    id: 3,
    title: "Tele Vue 13mm Nagler",
    price: 265,
    condition: "Good",
    distance: "8 mi",
    category: "Eyepieces",
    image: unsplash("1605634951428-60c73f321a4d"),
    seller: "June Malik",
    initials: "JM",
  },
  {
    id: 4,
    title: "ZWO ASI533MC Pro",
    price: 720,
    condition: "Excellent",
    distance: "31 mi",
    category: "Cameras",
    image: unsplash("1619207244327-25ed246196f5"),
    seller: "Devon Shah",
    initials: "DS",
  },
  {
    id: 5,
    title: "Sky-Watcher 80ED Refractor",
    price: 540,
    condition: "Good",
    distance: "42 mi",
    category: "Telescopes",
    image: unsplash("1648780693911-90b1b7237e2d"),
    seller: "Maya Chen",
    initials: "MC",
  },
  {
    id: 6,
    title: "Baader UHC-S Filter 2″",
    price: 92,
    condition: "Like new",
    distance: "19 mi",
    category: "Accessories",
    image: unsplash("1603877488061-45db51976507"),
    seller: "Eli Torres",
    initials: "ET",
  },
];
