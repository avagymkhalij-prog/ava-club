"use client";

// Sticky responsive header: logo, nav links, auth actions.
// Mobile-first: hamburger menu on small screens, full nav on md+.
import { useState } from "react";
import Link from "next/link";
import { Menu, X, Dumbbell } from "lucide-react";
import { NAV_LINKS } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-navy-800/80 bg-navy-900/90 backdrop-blur supports-[backdrop-filter]:bg-navy-900/75">
      <div className="container-site flex h-16 items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 text-turquoise">
          <Dumbbell className="h-6 w-6 rotate-90" aria-hidden />
          <span className="text-lg font-bold text-cream">باشگاه آوا</span>
        </Link>

        {/* Desktop nav */}
        <nav className="hidden items-center gap-6 md:flex" aria-label="ناوبری اصلی">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-plum/80 transition-colors hover:text-turquoise"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Auth actions — plain <Link>s, no click handlers. Prefetch warms
            the (static) /login & /register routes in the viewport, so clicks
            swap instantly with zero server round-trip. */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/login"
            prefetch
            className="rounded-full px-4 py-2 text-sm font-medium text-turquoise hover:bg-turquoise/10"
          >
            ورود
          </Link>
          <Link
            href="/register"
            prefetch
            className="rounded-full bg-turquoise px-4 py-2 text-sm font-medium text-navy-900 shadow-soft transition-colors hover:bg-turquoise-light"
          >
            ثبت‌نام
          </Link>
        </div>

        {/* Mobile hamburger — 44px touch target */}
        <button
          type="button"
          className="rounded-md p-2.5 text-turquoise md:hidden"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? "بستن منو" : "باز کردن منو"}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile menu panel */}
      <div
        className={cn(
          "border-t border-navy-800 bg-navy-900 md:hidden",
          mobileOpen ? "block" : "hidden"
        )}
      >
        <nav className="container-site flex flex-col gap-1 py-4" aria-label="ناوبری موبایل">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="flex min-h-11 items-center rounded-lg px-3 py-2.5 text-sm font-medium text-plum/80 hover:bg-navy-800"
            >
              {link.label}
            </Link>
          ))}
          <div className="mt-3 flex gap-3 border-t border-navy-800 pt-3">
            <Link
              href="/login"
              prefetch
              onClick={() => setMobileOpen(false)}
              className="flex flex-1 items-center justify-center rounded-full border border-turquoise/40 px-4 py-3 text-center text-sm font-bold text-turquoise"
            >
              ورود
            </Link>
            <Link
              href="/register"
              prefetch
              onClick={() => setMobileOpen(false)}
              className="flex flex-1 items-center justify-center rounded-full bg-turquoise px-4 py-3 text-center text-sm font-bold text-navy-900"
            >
              ثبت‌نام
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}
