import { BookOpen,Gamepad2,Gift,Star } from 'lucide-react';

// Explicit classes keep each original section colour available to Tailwind.
export const CATALOG_APPEARANCE = {
 products: { Icon: Star, card: 'border-teal-400/15 hover:border-teal-400/40', wash: 'from-teal-500/15', accent: 'text-teal-300', icon: 'bg-teal-500/20 text-teal-300', watermark: 'text-teal-400', badge: 'bg-teal-500/10 border-teal-400/20 text-teal-200' },
 toys: { Icon: Gamepad2, card: 'border-purple-400/15 hover:border-purple-400/40', wash: 'from-purple-500/15', accent: 'text-purple-300', icon: 'bg-purple-500/20 text-purple-300', watermark: 'text-purple-400', badge: 'bg-purple-500/10 border-purple-400/20 text-purple-200' },
 books: { Icon: BookOpen, card: 'border-blue-400/15 hover:border-blue-400/40', wash: 'from-blue-500/15', accent: 'text-blue-300', icon: 'bg-blue-500/20 text-blue-300', watermark: 'text-blue-400', badge: 'bg-blue-500/10 border-blue-400/20 text-blue-200' },
 registry: { Icon: Gift, card: 'border-orange-400/15 hover:border-orange-400/40', wash: 'from-orange-500/15', accent: 'text-orange-300', icon: 'bg-orange-500/20 text-orange-300', watermark: 'text-orange-400', badge: 'bg-orange-500/10 border-orange-400/20 text-orange-200' },
};

export function productAppearance(category: string) {
 return CATALOG_APPEARANCE[category === 'toys' || category === 'books' ? category : 'products'];
}
