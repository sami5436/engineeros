import {
  BarChart3,
  BookMarked,
  Briefcase,
  Building2,
  CalendarDays,
  FlaskConical,
  FolderKanban,
  Gamepad2,
  Gauge,
  GitBranch,
  Layers,
  LayoutDashboard,
  Map,
  NotebookPen,
  Settings,
  Siren,
  Sun,
  Zap,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  shortcut?: string; // "g" + key
}

export const NAV: { section: string; items: NavItem[] }[] = [
  {
    section: "Daily",
    items: [
      { href: "/", label: "Dashboard", icon: LayoutDashboard, shortcut: "d" },
      { href: "/today", label: "Today", icon: Sun, shortcut: "t" },
      { href: "/drill", label: "Morning Drill", icon: Zap, shortcut: "m" },
      { href: "/flashcards", label: "Flashcards", icon: Layers, shortcut: "f" },
    ],
  },
  {
    section: "Play",
    items: [
      { href: "/arcade", label: "Arcade", icon: Gamepad2, shortcut: "y" },
      { href: "/incidents", label: "Incident Room", icon: Siren, shortcut: "i" },
      { href: "/ballpark", label: "Ballpark", icon: Gauge, shortcut: "b" },
    ],
  },
  {
    section: "Plan",
    items: [
      { href: "/planner", label: "Weekly Planner", icon: CalendarDays, shortcut: "w" },
      { href: "/roadmap", label: "Roadmap", icon: Map, shortcut: "r" },
      { href: "/skills", label: "Skill Tree", icon: GitBranch, shortcut: "s" },
      { href: "/projects", label: "Projects", icon: FolderKanban, shortcut: "p" },
    ],
  },
  {
    section: "Work",
    items: [
      { href: "/lab", label: "Poolside Lab", icon: FlaskConical, shortcut: "l" },
      { href: "/journal", label: "Work Journal", icon: NotebookPen, shortcut: "j" },
      { href: "/career", label: "Career Paths", icon: Briefcase, shortcut: "c" },
      { href: "/industry", label: "Industry", icon: Building2, shortcut: "n" },
    ],
  },
  {
    section: "More",
    items: [
      { href: "/resources", label: "Resources", icon: BookMarked, shortcut: "o" },
      { href: "/analytics", label: "Analytics", icon: BarChart3, shortcut: "a" },
      { href: "/settings", label: "Settings", icon: Settings, shortcut: "," },
    ],
  },
];

export const NAV_FLAT = NAV.flatMap((s) => s.items);
