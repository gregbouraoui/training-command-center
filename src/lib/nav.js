import { Activity, CalendarRange, LayoutDashboard, Sparkles, Target } from "lucide-react";

export const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/plan", label: "Training Plan", icon: CalendarRange },
  { to: "/workouts", label: "Workouts", icon: Activity },
  { to: "/goals", label: "Goals", icon: Target },
  { to: "/coach", label: "Ultra Coach", icon: Sparkles },
];

export function isActivePath(pathname, to) {
  if (to === "/") return pathname === "/";
  return pathname === to || pathname.startsWith(`${to}/`);
}