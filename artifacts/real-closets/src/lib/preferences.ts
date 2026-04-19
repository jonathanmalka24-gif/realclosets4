export type ClosetSize = "XXS" | "XS" | "S" | "M" | "L" | "XL" | "XXL";
export type ShoeSize = "5" | "6" | "7" | "8" | "9" | "10" | "11" | "12" | "13";
export type StyleVibe =
  | "minimal"
  | "vintage"
  | "streetwear"
  | "y2k"
  | "preppy"
  | "workwear"
  | "boho"
  | "grunge"
  | "athleisure"
  | "designer";
export type Category = "tops" | "bottoms" | "outerwear" | "dresses" | "shoes" | "bags" | "accessories";

export interface ClosetPreferences {
  displayName: string;
  age: number | null;
  description: string;
  profilePicture: string;
  favoriteBrands: string[];
  styles: StyleVibe[];
  favoriteCategories: Category[];
  sizes: {
    tops: ClosetSize[];
    bottoms: ClosetSize[];
    shoes: ShoeSize[];
  };
  completedAt: string | null;
}

const STORAGE_KEY = "realclosets-preferences";

export const DEFAULT_PREFERENCES: ClosetPreferences = {
  displayName: "",
  age: null,
  description: "",
  profilePicture: "",
  favoriteBrands: [],
  styles: [],
  favoriteCategories: [],
  sizes: { tops: [], bottoms: [], shoes: [] },
  completedAt: null,
};

export const POPULAR_BRANDS = [
  "Levi's",
  "Carhartt",
  "Nike",
  "Adidas",
  "The North Face",
  "Patagonia",
  "Uniqlo",
  "Zara",
  "COS",
  "Acne Studios",
  "Stüssy",
  "Supreme",
  "Polo Ralph Lauren",
  "Tommy Hilfiger",
  "J.Crew",
  "Madewell",
  "Reformation",
  "Ganni",
  "Toteme",
  "Lemaire",
  "Margiela",
  "Comme des Garçons",
  "Vintage / no label",
];

export const STYLE_OPTIONS: { value: StyleVibe; label: string; emoji: string }[] = [
  { value: "minimal", label: "Minimal", emoji: "◻︎" },
  { value: "vintage", label: "Vintage", emoji: "◐" },
  { value: "streetwear", label: "Streetwear", emoji: "◆" },
  { value: "y2k", label: "Y2K", emoji: "✶" },
  { value: "preppy", label: "Preppy", emoji: "◇" },
  { value: "workwear", label: "Workwear", emoji: "▣" },
  { value: "boho", label: "Boho", emoji: "❀" },
  { value: "grunge", label: "Grunge", emoji: "▼" },
  { value: "athleisure", label: "Athleisure", emoji: "◉" },
  { value: "designer", label: "Designer", emoji: "✦" },
];

export const CATEGORY_OPTIONS: { value: Category; label: string }[] = [
  { value: "tops", label: "Tops" },
  { value: "bottoms", label: "Bottoms" },
  { value: "outerwear", label: "Outerwear" },
  { value: "dresses", label: "Dresses" },
  { value: "shoes", label: "Shoes" },
  { value: "bags", label: "Bags" },
  { value: "accessories", label: "Accessories" },
];

export const TOP_SIZES: ClosetSize[] = ["XXS", "XS", "S", "M", "L", "XL", "XXL"];
export const BOTTOM_SIZES: ClosetSize[] = ["XXS", "XS", "S", "M", "L", "XL", "XXL"];
export const SHOE_SIZES: ShoeSize[] = ["5", "6", "7", "8", "9", "10", "11", "12", "13"];

export function loadPreferences(): ClosetPreferences {
  if (typeof window === "undefined") return DEFAULT_PREFERENCES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<ClosetPreferences>;
    return {
      ...DEFAULT_PREFERENCES,
      ...parsed,
      sizes: { ...DEFAULT_PREFERENCES.sizes, ...(parsed.sizes ?? {}) },
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: ClosetPreferences) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
}

export function hasOnboarded(): boolean {
  return Boolean(loadPreferences().completedAt);
}
