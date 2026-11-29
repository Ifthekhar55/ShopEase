const ICONS: Record<string, string> = {
  electronics: "💻",
  fashion: "🧥",
  "home-living": "🪑",
  "home-and-living": "🪑",
  gaming: "🎮",
  "beauty-care": "🧴",
  "beauty-and-care": "🧴",
  sports: "⚽",
  books: "📚",
  "toys-games": "🧸",
  "toys-and-games": "🧸",
};

export const categoryIcon = (slug: string): string => ICONS[slug] ?? "🛍️";
