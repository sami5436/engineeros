"use client";

import { LogOut, Menu, Monitor, Moon, PanelLeftClose, PanelLeftOpen, Search, Sun } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandShortcut,
} from "@/components/ui/command";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import type { Rank } from "@/lib/core/game";
import { cn } from "@/lib/utils";
import { NAV, NAV_FLAT } from "./nav";

interface Props {
  user: { name: string | null; image: string | null };
  streak: number;
  rank: Rank;
  signOutAction: () => Promise<void>;
  children: React.ReactNode;
}

export function AppShell({ user, streak, rank, signOutAction, children }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const { setTheme, resolvedTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const collapsed = useSyncExternalStore(subscribeSidebar, () => localStorage.getItem(SIDEBAR_KEY) === "collapsed", () => false);
  const toggleSidebar = useCallback(() => {
    localStorage.setItem(SIDEBAR_KEY, localStorage.getItem(SIDEBAR_KEY) === "collapsed" ? "open" : "collapsed");
    window.dispatchEvent(new Event(SIDEBAR_EVENT));
  }, []);

  // Keyboard: Cmd/Ctrl+K palette, [ toggles sidebar, "g" then a key navigates.
  useEffect(() => {
    let gPressed = 0;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing = el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "[") return toggleSidebar();
      if (e.key === "?") return setPaletteOpen(true);
      if (e.key === "g") {
        gPressed = Date.now();
        return;
      }
      if (Date.now() - gPressed < 1000) {
        const item = NAV_FLAT.find((i) => i.shortcut === e.key);
        if (item) {
          e.preventDefault();
          router.push(item.href);
        }
        gPressed = 0;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router, toggleSidebar]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const navList = (compact: boolean, onNavigate?: () => void) => (
    <nav className="flex flex-col gap-4" aria-label="Main">
      {NAV.map((section) => (
        <div key={section.section} className="flex flex-col gap-0.5">
          {!compact && <div className="px-2 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">{section.section}</div>}
          {section.items.map((item) => {
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onNavigate}
                title={compact ? item.label : undefined}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group flex h-8 items-center gap-2.5 rounded-md px-2 text-[13px] text-sidebar-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  active && "bg-sidebar-accent font-medium text-sidebar-accent-foreground",
                  compact && "justify-center px-0",
                )}
              >
                <item.icon className={cn("size-4 shrink-0 opacity-70 group-hover:opacity-100", active && "text-primary opacity-100")} />
                {!compact && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen">
      {/* Desktop sidebar */}
      <aside
        className={cn(
          "sticky top-0 hidden h-screen shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 md:flex",
          collapsed ? "w-14" : "w-56",
        )}
      >
        <div className={cn("flex h-12 items-center gap-2 px-3", collapsed && "justify-center px-0")}>
          <Logo />
          {!collapsed && <span className="text-sm font-semibold tracking-tight">EngineerOS</span>}
        </div>
        <button
          onClick={() => setPaletteOpen(true)}
          className={cn(
            "mx-2 mb-3 flex h-8 items-center gap-2 rounded-md border border-sidebar-border px-2 text-xs text-muted-foreground hover:bg-sidebar-accent",
            collapsed && "justify-center px-0",
          )}
        >
          <Search className="size-3.5" />
          {!collapsed && (
            <>
              <span>Search</span>
              <kbd className="ml-auto font-mono text-[10px]">⌘K</kbd>
            </>
          )}
        </button>
        <div className="flex-1 overflow-y-auto px-2">{navList(collapsed)}</div>
        <Link href="/arcade" title={`Level ${rank.level}, ${rank.title}`} className={cn("flex items-center gap-2.5 border-t border-sidebar-border px-3 py-2.5 hover:bg-sidebar-accent", collapsed && "justify-center px-0")}>
          <span className="grid size-7 shrink-0 place-items-center rounded-md border border-primary/50 text-xs font-semibold text-primary tabular">{rank.level}</span>
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2 text-xs"><span className="truncate">{rank.title}</span><span className="text-[10px] text-muted-foreground tabular">{rank.into}/{rank.span}</span></span>
              <span className="mt-1 block h-1 overflow-hidden rounded-full bg-muted"><span className="block h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${(100 * rank.into) / rank.span}%` }} /></span>
            </span>
          )}
        </Link>
        <div className={cn("flex items-center gap-1 border-t border-sidebar-border p-2", collapsed && "flex-col")}>
          <Button variant="ghost" size="icon-sm" onClick={toggleSidebar} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} title="Toggle sidebar ( [ )">
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </Button>
          <Button variant="ghost" size="icon-sm" onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} aria-label="Toggle theme">
            <Sun className="hidden dark:block" />
            <Moon className="dark:hidden" />
          </Button>
          {!collapsed && <span className="ml-auto truncate text-xs text-muted-foreground">{user.name ?? "Signed in"}</span>}
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b bg-background/90 px-3 backdrop-blur md:hidden">
          <Button variant="ghost" size="icon-sm" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
            <Menu />
          </Button>
          <Logo />
          <span className="text-sm font-semibold">EngineerOS</span>
          <span className="ml-auto text-xs text-muted-foreground tabular">Level {rank.level}{streak > 0 && ` · ${streak} day streak`}</span>
          <Button variant="ghost" size="icon-sm" onClick={() => setPaletteOpen(true)} aria-label="Search">
            <Search />
          </Button>
        </header>
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent side="left" className="w-64 bg-sidebar p-3">
            <SheetTitle className="mb-3 flex items-center gap-2 text-sm">
              <Logo /> EngineerOS
            </SheetTitle>
            {navList(false, () => setMobileOpen(false))}
          </SheetContent>
        </Sheet>
        <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 py-5 md:px-6 md:py-6">{children}</main>
      </div>

      <CommandDialog open={paletteOpen} onOpenChange={setPaletteOpen}>
        <CommandInput placeholder="Go to, or run a command..." />
        <CommandList>
          <CommandEmpty>No results.</CommandEmpty>
          <CommandGroup heading="Start">
            {[
              { label: "Start today's session", href: "/today" },
              { label: "Start morning drill", href: "/drill/session" },
              { label: "Play today's incident", href: "/incidents" },
              { label: "Play today's Ballpark", href: "/ballpark" },
              { label: "Review flashcards", href: "/flashcards/review" },
              { label: "Log a work achievement", href: "/journal?new=1" },
              { label: "Record a productivity experiment", href: "/lab?tab=experiments&new=1" },
            ].map((c) => (
              <CommandItem key={c.href} onSelect={() => { setPaletteOpen(false); router.push(c.href); }}>
                {c.label}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Navigate">
            {NAV_FLAT.map((item) => (
              <CommandItem key={item.href} onSelect={() => { setPaletteOpen(false); router.push(item.href); }}>
                <item.icon />
                {item.label}
                {item.shortcut && <CommandShortcut>G {item.shortcut.toUpperCase()}</CommandShortcut>}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandGroup heading="Theme">
            <CommandItem onSelect={() => { setTheme("light"); setPaletteOpen(false); }}><Sun /> Light</CommandItem>
            <CommandItem onSelect={() => { setTheme("dark"); setPaletteOpen(false); }}><Moon /> Dark</CommandItem>
            <CommandItem onSelect={() => { setTheme("system"); setPaletteOpen(false); }}><Monitor /> System</CommandItem>
          </CommandGroup>
          <CommandGroup heading="Account">
            <CommandItem onSelect={() => { setPaletteOpen(false); void signOutAction(); }}><LogOut /> Sign out</CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </div>
  );
}

const SIDEBAR_KEY = "eos:sidebar";
const SIDEBAR_EVENT = "eos:sidebar";
function subscribeSidebar(cb: () => void) {
  window.addEventListener(SIDEBAR_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(SIDEBAR_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

function Logo() {
  return (
    <span aria-hidden className="grid size-6 place-items-center rounded-md bg-primary font-mono text-[11px] font-bold text-primary-foreground">
      E
    </span>
  );
}
