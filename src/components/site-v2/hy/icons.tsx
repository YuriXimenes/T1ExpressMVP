import {
  BadgeCheck,
  Bike,
  CircleX,
  KeyRound,
  Package,
  PackageX,
  Route,
  SearchX,
  Store,
  Truck,
  Wallet,
  Warehouse,
  type LucideIcon,
} from "lucide-react";

// Ícones usados por nome nos dados do protótipo (etapas, ocorrências).
const MAP: Record<string, LucideIcon> = {
  "badge-check": BadgeCheck,
  bike: Bike,
  "circle-x": CircleX,
  "key-round": KeyRound,
  package: Package,
  "package-x": PackageX,
  route: Route,
  "search-x": SearchX,
  store: Store,
  truck: Truck,
  wallet: Wallet,
  warehouse: Warehouse,
};

/** Ícone Lucide pelo nome do protótipo (data-lucide="..."). */
export function HyIcon({ name, className }: { name: string; className?: string }) {
  const Icon = MAP[name] ?? Package;
  return <Icon className={className} aria-hidden="true" />;
}
