import {
  Smartphone,
  Laptop,
  Sofa,
  Armchair,
  Lamp,
  Shirt,
  Car,
  HardHat,
  Briefcase,
  UtensilsCrossed,
  BedDouble,
  Compass,
  Store,
  Palette,
  Wine,
  MapPin,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  tech: Smartphone,
  computer: Laptop,
  sofa: Sofa,
  furniture: Armchair,
  lamp: Lamp,
  fashion: Shirt,
  auto: Car,
  build: HardHat,
  briefcase: Briefcase,
  food: UtensilsCrossed,
  relax: BedDouble,
  compass: Compass,
  store: Store,
  palette: Palette,
  bottle: Wine,
  location: MapPin,
};

export function CategoryIcon({
  name,
  className,
}: {
  name?: string | null;
  className?: string;
}) {
  const Icon = (name && ICONS[name]) || Store;
  return <Icon className={className} aria-hidden="true" strokeWidth={1.6} />;
}
