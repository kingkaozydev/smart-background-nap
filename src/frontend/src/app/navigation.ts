import { Activity, Gamepad2, Home, Settings, ShieldCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type NavigationItemId = "dashboard" | "games" | "activity" | "system" | "settings";

export type NavigationItem = {
  id: NavigationItemId;
  label: string;
  translationKey: string;
  icon: LucideIcon;
  badgeTone?: "attention" | "none";
};

export const navigationItems: NavigationItem[] = [
  { id: "dashboard", label: "Início", translationKey: "navHome", icon: Home },
  { id: "games", label: "Biblioteca de jogos", translationKey: "navGames", icon: Gamepad2, badgeTone: "attention" },
  { id: "activity", label: "Atividade", translationKey: "navActivity", icon: Activity },
  { id: "system", label: "Sistema", translationKey: "navSystem", icon: ShieldCheck },
  { id: "settings", label: "Configurações", translationKey: "navSettings", icon: Settings }
];
