import {
  Cake,
  CalendarHeart,
  Coffee,
  Feather,
  HandHeart,
  Heart,
  Home,
  Sparkles,
  Sun,
} from "lucide-react";
import { OCCASION_CATEGORIES } from "@/lib/occasions";

interface OccasionIconProps {
  slugOrName: string;
  className?: string;
  color?: string;
}

function resolveOccasionSlug(slugOrName: string): string {
  const normalized = slugOrName.trim().toLowerCase();
  const matched = OCCASION_CATEGORIES.find(
    (category) =>
      category.slug === normalized ||
      category.name.toLowerCase() === normalized ||
      category.filName.toLowerCase() === normalized
  );
  return matched ? matched.slug : normalized;
}

export function OccasionIcon({
  slugOrName,
  className = "h-4 w-4",
  color,
}: OccasionIconProps) {
  const slug = resolveOccasionSlug(slugOrName);
  const style = color ? { color } : undefined;

  switch (slug) {
    case "romantic-love":
      return <Heart className={className} style={style} aria-hidden="true" />;
    case "best-friends":
      return <Coffee className={className} style={style} aria-hidden="true" />;
    case "birthday-greetings":
      return <Cake className={className} style={style} aria-hidden="true" />;
    case "anniversary-monthsary":
      return (
        <CalendarHeart className={className} style={style} aria-hidden="true" />
      );
    case "apology-appreciation":
      return (
        <HandHeart className={className} style={style} aria-hidden="true" />
      );
    case "just-because":
      return <Sun className={className} style={style} aria-hidden="true" />;
    case "friendship-family":
      return <Home className={className} style={style} aria-hidden="true" />;
    case "minimalist-vintage":
      return <Feather className={className} style={style} aria-hidden="true" />;
    default:
      return (
        <Sparkles className={className} style={style} aria-hidden="true" />
      );
  }
}
