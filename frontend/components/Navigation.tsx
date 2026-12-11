"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Image from "next/image";
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Tv,
  X,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import TransparentLogo from "@/public/transparent_logo.png";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function Navigation() {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);

  // Handle scroll effect
  React.useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          setScrolled(window.scrollY > 10);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Lock body scroll when mobile menu is open
  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "unset";
    }
  }, [isOpen]);

  type NavChild = {
    title: string;
    mobileTitle?: string;
    href: string;
    description: string;
  };
  type NavLink = {
    title: string;
    href: string;
    icon?: LucideIcon;
    dropdown?: boolean;
    children?: NavChild[];
  };

  const navLinks: NavLink[] = [
    { title: "Übersicht", href: "/uebersicht", icon: LayoutDashboard },
    {
      title: "Parteien",
      href: "/parteien",
      dropdown: true,
      children: [
        {
          title: "Übersicht",
          mobileTitle: "Parteien-Übersicht",
          href: "/parteien",
          description: "Interaktive Charts & Verteilungen",
        },
        {
          title: "Zeitverlauf",
          href: "/parteien-zeitverlauf",
          description: "Entwicklung der Auftritte",
        },
      ],
    },
    { title: "Themen", href: "/politische-themen", icon: MessageSquare },
    {
      title: "Politiker",
      href: "/politiker",
      dropdown: true,
      children: [
        {
          title: "Datenbank",
          mobileTitle: "Politiker-Datenbank",
          href: "/politiker",
          description: "Detaillierte Tabelle",
        },
        {
          title: "Rankings",
          href: "/politiker-rankings",
          description: "Wer ist am häufigsten zu Gast?",
        },
        {
          title: "Direkt-Vergleich",
          href: "/politiker/vergleich",
          description: "Zwei Politiker direkt gegenüberstellen",
        },
      ],
    },
    { title: "Sendungen", href: "/sendungen", icon: Tv },
    { title: "Einschaltquoten", href: "/einschaltquoten", icon: BarChart3 },
    { title: "Datenbank", href: "/datenbank" },
  ];

  // Mobile: Hauptseiten als Kacheln, Unterseiten gruppiert als Listen
  const mobileTiles = navLinks.filter((link) => link.icon);
  const mobileGroups: { label: string; items: NavChild[] }[] = [
    ...navLinks
      .filter((link) => link.dropdown && link.children)
      .map((link) => ({ label: link.title, items: link.children ?? [] })),
    {
      label: "Daten",
      items: [
        {
          title: "Datenbank",
          mobileTitle: "Auftritts-Datenbank",
          href: "/datenbank",
          description: "Alle Auftritte durchsuchen",
        },
      ],
    },
  ];

  return (
    <>
      <header
        className={cn(
          "sticky top-0 left-0 right-0 z-50 transition-all duration-300 border-b",
          scrolled || isOpen
            ? "bg-white/90 dark:bg-gray-950/90 backdrop-blur-xl border-gray-200 dark:border-gray-800 shadow-sm"
            : "bg-white/80 dark:bg-gray-950/80 backdrop-blur-md border-transparent",
        )}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo */}
            <Link
              href="/"
              className="flex items-center gap-3 group"
              onClick={() => setIsOpen(false)}
            >
              <div className="relative w-10 h-10 transition-transform duration-300 group-hover:scale-110">
                <Image
                  src={TransparentLogo}
                  alt="Polittalk-Watcher Logo"
                  fill
                  className="object-contain"
                  priority
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"

                />
              </div>
              <div className="flex flex-col transform transition-transform duration-300 group-hover:translate-x-1">
                <span className="font-bold text-xl text-gray-900 dark:text-gray-100 leading-none">
                  Polittalk
                </span>
                <span className="text-sm font-medium text-blue-600 dark:text-blue-500 leading-none">
                  Watcher
                </span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            <nav
              className="hidden lg:flex items-center gap-1"
              aria-label="Hauptnavigation"
            >
              {navLinks.map((link) => {
                if (link.dropdown) {
                  return (
                    <div key={link.title} className="relative group px-3 py-2">
                      <button
                        className={cn(
                          "flex items-center gap-1 text-sm font-medium transition-colors hover:text-blue-600 dark:hover:text-blue-400 outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 rounded-lg",
                          pathname.startsWith(link.href)
                            ? "text-blue-600 dark:text-blue-400"
                            : "text-gray-600 dark:text-gray-300",
                        )}
                        aria-expanded={false}
                        aria-haspopup="true"
                      >
                        {link.title}
                        <ChevronDown
                          className="w-4 h-4 transition-transform duration-200 group-hover:rotate-180 text-gray-400 group-hover:text-blue-600"
                          aria-hidden="true"
                        />
                      </button>

                      {/* Dropdown Menu */}
                      <div className="absolute top-full left-1/2 -translate-x-1/2 pt-4 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 transform origin-top translate-y-2 group-hover:translate-y-0 w-80 z-50">
                        <div className="bg-white dark:bg-gray-900 rounded-xl shadow-xl border border-gray-100 dark:border-gray-800 p-2 overflow-hidden ring-1 ring-black/5 dark:ring-white/10">
                          {link.children?.map((child) => (
                            <Link
                              key={child.href + child.title}
                              href={child.href}
                              className={cn(
                                "block p-3 rounded-lg transition-all duration-200 group/item hover:bg-gray-50 dark:hover:bg-gray-800 bg-white dark:bg-gray-900",
                              )}
                            >
                              <div
                                className={cn(
                                  "font-medium mb-0.5",
                                  pathname === child.href
                                    ? "text-blue-700 dark:text-blue-400"
                                    : "text-gray-900 dark:text-gray-100 group-hover/item:text-blue-700 dark:group-hover/item:text-blue-400",
                                )}
                              >
                                {child.title}
                              </div>
                              {child.description && (
                                <div className="text-xs text-gray-500 leading-snug group-hover/item:text-gray-600">
                                  {child.description}
                                </div>
                              )}
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <Link
                    key={link.title}
                    href={link.href}
                    aria-current={pathname === link.href ? "page" : undefined}
                    className={cn(
                      "px-3 py-2 text-sm font-medium transition-all duration-200 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 hover:text-blue-600 dark:hover:text-blue-400 focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2",
                      pathname === link.href
                        ? "text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-900/30"
                        : "text-gray-600 dark:text-gray-300",
                    )}
                  >
                    {link.title}
                  </Link>
                );
              })}
              <div className="ml-2 pl-2 border-l border-gray-200">
                <ThemeToggle />
              </div>
            </nav>

            <div className="flex items-center gap-2 lg:hidden">
              <ThemeToggle />
              <button
                onClick={() => setIsOpen(!isOpen)}
                className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                aria-label={isOpen ? "Menü schließen" : "Menü öffnen"}
                aria-expanded={isOpen}
                aria-controls="mobile-menu"
              >
                {isOpen ? (
                  <X className="w-6 h-6" aria-hidden="true" />
                ) : (
                  <Menu className="w-6 h-6" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Menu Overlay */}
      <nav
        id="mobile-menu"
        aria-label="Mobile Navigation"
        className={cn(
          "fixed inset-0 z-40 bg-gray-50 dark:bg-gray-950 lg:hidden transition-all duration-300 ease-in-out",
          isOpen
            ? "opacity-100 pointer-events-auto translate-y-0"
            : "opacity-0 pointer-events-none -translate-y-4",
        )}
        style={{ top: "64px" }}
      >
        <div className="h-full overflow-y-auto pb-20">
          <div className="p-4 space-y-5">
            {/* Hauptseiten als Kacheln */}
            <div className="grid grid-cols-2 gap-3">
              {mobileTiles.map((link) => {
                const Icon = link.icon!;
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setIsOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-[92px] flex-col justify-between gap-4 rounded-2xl border p-3.5 transition-colors focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 outline-none",
                      active
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-gray-200 bg-white text-gray-900 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800",
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-xl",
                        active
                          ? "bg-white/20 text-white"
                          : "bg-blue-50 text-blue-600 dark:bg-blue-900/40 dark:text-blue-400",
                      )}
                    >
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-[15px] font-semibold">
                      {link.title}
                    </span>
                  </Link>
                );
              })}
            </div>

            {/* Unterseiten gruppiert */}
            {mobileGroups.map((group) => (
              <section key={group.label} className="space-y-1.5">
                <h2 className="px-1 text-xs font-semibold uppercase tracking-wider text-gray-600 dark:text-gray-400">
                  {group.label}
                </h2>
                <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white divide-y divide-gray-100 dark:border-gray-800 dark:bg-gray-900 dark:divide-gray-800">
                  {group.items.map((child) => {
                    const active = pathname === child.href;
                    return (
                      <Link
                        key={child.href + child.title}
                        href={child.href}
                        onClick={() => setIsOpen(false)}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "flex min-h-[52px] items-center gap-3 px-3.5 py-2.5 transition-colors outline-none focus-visible:bg-gray-50 dark:focus-visible:bg-gray-800",
                          active
                            ? "bg-blue-50 dark:bg-blue-900/30"
                            : "hover:bg-gray-50 dark:hover:bg-gray-800",
                        )}
                      >
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span
                            className={cn(
                              "text-[15px]",
                              active
                                ? "font-semibold text-blue-700 dark:text-blue-400"
                                : "font-medium text-gray-900 dark:text-gray-100",
                            )}
                          >
                            {child.mobileTitle ?? child.title}
                          </span>
                          <span className="text-[13px] text-gray-500 dark:text-gray-400">
                            {child.description}
                          </span>
                        </span>
                        <ChevronRight
                          className="h-[18px] w-[18px] shrink-0 text-gray-400"
                          aria-hidden="true"
                        />
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-8 px-6 text-center">
            <p className="text-sm text-gray-500">
              © {new Date().getFullYear()} Polittalk-Watcher
            </p>
          </div>
        </div>
      </nav>
    </>
  );
}
