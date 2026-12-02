import { BookOpen, Car, Code2, Globe, Layers, Rocket, Server, ShoppingCart, Smartphone, User } from "lucide-react";
import type { ProjectHealth, ProjectType } from "@/backend/services/projects/types";

export const PROJECT_TYPE_LABELS: Record<ProjectType, string> = {
  web_app: "Web App",
  api: "API",
  full_stack: "Full Stack",
  website: "Website",
  mobile: "Mobile App",
  other: "Other",
};

export const PROJECT_ICONS = {
  code: Code2,
  server: Server,
  layers: Layers,
  rocket: Rocket,
  globe: Globe,
  car: Car,
  user: User,
  smartphone: Smartphone,
  cart: ShoppingCart,
  book: BookOpen,
} as const;

export type ProjectIconKey = keyof typeof PROJECT_ICONS;

export function projectIcon(key: string) {
  return PROJECT_ICONS[key as ProjectIconKey] ?? Code2;
}

export const HEALTH_STYLES: Record<ProjectHealth, { label: string; chip: string; dot: string }> = {
  healthy: { label: "Healthy", chip: "bg-success/10 text-success", dot: "bg-success" },
  degraded: { label: "Degraded", chip: "bg-accent-2/10 text-accent-2", dot: "bg-accent-2" },
  down: { label: "Down", chip: "bg-danger/10 text-danger", dot: "bg-danger" },
  paused: { label: "Paused", chip: "bg-info/10 text-info", dot: "bg-info" },
  pending: { label: "Checking", chip: "bg-white/10 text-text/80", dot: "bg-text-muted" },
};
