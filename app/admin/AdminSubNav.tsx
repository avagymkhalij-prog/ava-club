"use client";

// Mobile-first horizontal admin sub-navigation bar, shown below the top bar
// on small screens (lg:hidden — desktop keeps the sidebar). Highlights the
// active route via usePathname, scrollable horizontally without page overflow.
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Dumbbell,
  CalendarCheck,
  ShieldCheck,
  Users,
  CreditCard,
} from "lucide-react";

const ITEMS = [
  { href: "/admin", label: "داشبورد", icon: LayoutDashboard, exact: true },
  { href: "/admin/classes", label: "کلاس‌ها", icon: Dumbbell },
  { href: "/admin/schedule", label: "تایم‌ها", icon: CalendarCheck },
  { href: "/admin/coaches", label: "مربیان", icon: ShieldCheck },
  { href: "/admin/athletes", label: "ورزشکاران", icon: Users },
  { href: "/admin/payments", label: "پرداخت‌ها", icon: CreditCard },
];

export default function AdminSubNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="زیرناوبری مدیریت"
      className="border-b border-navy-800 bg-navy-900/80 lg:hidden"
    >
      <ul className="flex gap-1 overflow-x-auto px-2 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {ITEMS.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-10 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition ${
                  active
                    ? "bg-turquoise text-navy-900 shadow-soft"
                    : "text-plum hover:bg-navy-800 hover:text-cream"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
